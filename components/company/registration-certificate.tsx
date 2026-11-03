'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { Tooltip } from '@/components/om/tooltip'
import { useSnackbar } from '@/components/om/snackbar'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { addRegistrationFile, removeRegistrationFile, undoRegistrationFile } from '@/app/company/registration-files-actions'
import { CERTIFICATE_TYPES, CERTIFICATE_WORDS, certificateKind, type RegistrationCertificate } from '@/lib/compliance/certificates'
import { FILE_UPLOAD_MAX, tooBigLine } from '@/lib/leads/file-model'
import { looksHeic, normalizePicture } from '@/lib/heic'
import { readFileAsDataUrl } from '@/lib/templates/files'
import { displayDate } from '@/lib/format'
import styles from './registration-certificate.module.css'

/** The bytes a data URL carries (its base64 length, less the padding) — what the server measures against 8 MB. */
const sizeOf = (u: string) => { const b64 = u.slice(u.indexOf(',') + 1); return Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0) }

/** A certificate's name as a link that opens it (a new tab — a PDF in the browser's own viewer, a photo as it is), with who added it and when on
    a hover or a tap. The Navigator's record shows the same. */
export function CertificateLink({ certificate: c, testId = 'registration-certificate' }: { certificate: RegistrationCertificate; testId?: string }) {
  return (
    <Tooltip label={CERTIFICATE_WORDS.addedBy(c.byName, displayDate(new Date(c.addedAt)))}>
      <a className={styles.link} href={c.href} target="_blank" rel="noopener noreferrer" data-testid={testId} aria-label={`${CERTIFICATE_WORDS.view} ${c.name} — ${certificateKind(c.mime)}`}>
        <Icon name={c.mime === 'application/pdf' ? 'picture_as_pdf' : 'image'} size={18} weight={300} />
        <span className={styles.name}>{c.name}</span>
      </a>
    </Tooltip>
  )
}

/**
 * (the pending pass 2026-11-03 — PL item 3, B-P2) Company › Profile › Registrations & accreditations' Certificate cell: **Add certificate** (a PDF
 * or a photo) while none is on record; the certificate's name (View) and, for Owners and Admins, a ⋮ with View · Replace · Remove. Every change
 * answers with the snackbar's Undo; a refusal says why. The page reads the record again as each lands (the action revalidates it).
 */
export function CertificateCell({ registration, title, certificate, canRun }: { registration: string; title: string; certificate: RegistrationCertificate | null; canRun: boolean }) {
  const snackbar = useSnackbar()
  const input = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLButtonElement | null>(null)
  const [menu, setMenu] = useState(false)
  const [busy, setBusy] = useState(false)
  const undo = (u: { added?: string | null; restore?: string | null }) => {
    void undoRegistrationFile(u).then((r) => { if ('error' in r) snackbar({ message: couldnt('put it back', refusalOf(r.error)) }); else snackbar({ key: 'registration-certificate', message: CERTIFICATE_WORDS.undone }) },
      (e) => snackbar({ message: couldnt('put it back', refusalOf(e)) }))
  }
  const add = async (picked: File | undefined) => {
    if (!picked || busy) return
    let f = picked
    if (looksHeic(f)) { const n = await normalizePicture(f); if ('error' in n) { snackbar({ message: n.error }); return } f = n.file }   // a phone's HEIC photo, as a JPG
    if (!CERTIFICATE_TYPES.test(f.type)) { snackbar({ message: CERTIFICATE_WORDS.pdfOrPhoto(picked.name) }); return }
    if (f.type === 'application/pdf' && f.size > FILE_UPLOAD_MAX) { snackbar({ message: tooBigLine(picked.name) }); return }
    setBusy(true)
    try {
      const url = await readFileAsDataUrl(f, 2000).catch(() => null)   // a photo is shrunk to 2000 px on its long side; a PDF goes as it is
      if (!url) { snackbar({ message: couldnt(`add ${picked.name}`, CERTIFICATE_WORDS.unread) }); return }
      if (sizeOf(url) > FILE_UPLOAD_MAX) { snackbar({ message: tooBigLine(picked.name) }); return }
      const r = await addRegistrationFile({ registration, name: picked.name, dataUrl: url })
      if ('error' in r) { snackbar({ message: couldnt(`add ${picked.name}`, refusalOf(r.error)) }); return }
      snackbar({ key: 'registration-certificate', message: r.replaced ? CERTIFICATE_WORDS.replaced(title) : CERTIFICATE_WORDS.added(title), actionLabel: 'Undo', onAction: () => undo({ added: r.id, restore: r.replaced }) })
    } catch (e) { snackbar({ message: couldnt(`add ${picked.name}`, refusalOf(e)) }) }
    finally { setBusy(false) }
  }
  const remove = async () => {
    if (!certificate || busy) return
    setBusy(true)
    try {
      const r = await removeRegistrationFile(certificate.id)
      if ('error' in r) { snackbar({ message: couldnt('remove the certificate', refusalOf(r.error)) }); return }
      snackbar({ key: 'registration-certificate', message: CERTIFICATE_WORDS.removed(title), actionLabel: 'Undo', onAction: () => undo({ restore: certificate.id }) })
    } catch (e) { snackbar({ message: couldnt('remove the certificate', refusalOf(e)) }) }
    finally { setBusy(false) }
  }
  const picker = (
    <input ref={input} type="file" hidden accept="application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" data-testid="registration-certificate-input"
           onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void add(f) }} />
  )
  if (!certificate) {
    return canRun ? (
      <>
        {picker}
        <Button appearance="text" iconStart={<Icon name="upload_file" size={20} />} isDisabled={busy} onPress={() => input.current?.click()} data-testid="registration-certificate-add" aria-label={`${CERTIFICATE_WORDS.add} — ${title}`}>
          {busy ? 'Adding…' : CERTIFICATE_WORDS.add}
        </Button>
      </>
    ) : <span className={styles.none}>—</span>
  }
  return (
    <span className={styles.cell}>
      <CertificateLink certificate={certificate} />
      {canRun ? (
        <>
          {picker}
          <Tooltip label="More actions" disabled={menu}>
            <IconButton icon="more_vert" label={`More actions for the certificate — ${title}`} variant="bare" iconSize={20} iconWeight={300} aria-haspopup="menu" aria-expanded={menu} disabled={busy}
                        onClick={(e) => { menuRef.current = e.currentTarget; setMenu((m) => !m) }} data-testid="registration-certificate-menu" />
          </Tooltip>
          <PortalMenu open={menu} anchor={menuRef} onClose={() => setMenu(false)} role="menu" align="right" width={MENU_WIDTH.wide} sheetTitle={CERTIFICATE_WORDS.menuTitle(title)}>
            <DropdownItem onSelect={() => { setMenu(false); window.open(certificate.href, '_blank', 'noopener') }} testId="registration-certificate-view">{CERTIFICATE_WORDS.view}</DropdownItem>
            <DropdownItem onSelect={() => { setMenu(false); input.current?.click() }} testId="registration-certificate-replace">{CERTIFICATE_WORDS.replace}</DropdownItem>
            <DropdownItem tone="danger" onSelect={() => { setMenu(false); void remove() }} testId="registration-certificate-remove">{CERTIFICATE_WORDS.remove}</DropdownItem>
          </PortalMenu>
        </>
      ) : null}
    </span>
  )
}
