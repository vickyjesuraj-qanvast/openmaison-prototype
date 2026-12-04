'use client'

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { useReadOnly } from '@/components/om/read-only'
import { usePlatform } from '@/components/om/keys'
import { keysPlain } from '@/lib/keys/spec'
import { useMediaQuery } from '@/lib/breakpoint'
import { CONTACT_ACCEPT } from '@/lib/leads/contact-fill'
import styles from './fields.module.css'

export { PortalMenu } from '@/components/om/portal-menu'
export { TextField } from '@/components/om/text-field'
export { DateField, DateTimeField } from '@/components/om/date-field'

export function ChoiceChips({
  options, value, onChange, label, error, required = false, render, autoFocus = false,
}: { options: readonly string[]; value: string | null; onChange: (v: string) => void; label: string; error?: string; required?: boolean
  /** (the calm UI build 2026-10-27 — 2-08) a chip's words when they differ from its stored value ("In person" shows "Visit") */
  render?: (o: string) => string
  /** (REG-294) the group takes the caret on arrival — its chosen chip, else its first — when the user came here to enter data */
  autoFocus?: boolean }) {
  const ro = useReadOnly()
  const group = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!autoFocus || ro) return
    group.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]:not(:disabled), button:not(:disabled)')?.focus()
  }, [autoFocus, ro])
  return (
    <div className={styles.chipGroup} data-error={error || undefined}>
      <span className={styles.mutedLabel} data-error={error || undefined}>{required ? `${label}*` : label}</span>
      <div ref={group} className={styles.chips} role="radiogroup" aria-label={label} aria-invalid={!!error || undefined} aria-disabled={ro || undefined}>
        {options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={o === value}
                  className={styles.chip} data-selected={o === value || undefined} disabled={ro}
                  onClick={() => onChange(o)}>
            {render ? render(o) : o}
          </button>
        ))}
      </div>
      <FieldError message={error} />
    </div>
  )
}

/** Inline message for controls that are not text fields (chip groups, attach rows, milestone tables). DS error text: 12/16 red. */
export function FieldError({ message }: { message?: string }) {
  return message ? <span className={styles.fieldError} role="alert">{message}</span> : null
}

/** (S43B · F1-01) What Auto Fill read, under the log it filled — what filled, what was kept, what wasn't found, or why a file couldn't be read
    (lib/leads/contact-fill.ts `fillWords`). The log's own callout look (REG-320), so it reads as the log's, in the Move stage window and Notes. */
export function AutoFillNote({ text }: { text: string }) {
  return (
    <p className={styles.callout} role="status" data-testid="auto-fill-note">
      <Icon name="info" size={16} weight={300} />
      <span>{text}</span>
    </p>
  )
}

/** `required` (UX audit 2026-09-30, L2) marks a mandatory attach row the way ChoiceChips marks its label — "…*". */
export function SectionRow({ label, action, required = false }: { label: string; action?: ReactNode; required?: boolean }) {
  return (
    <div className={styles.rowBetween}>
      <span className={styles.sectionLabel}>{required ? `${label}*` : label}</span>
      {action}
    </div>
  )
}

/** DS Link text (780:92851): 14 Semi Bold primary, optional 20px leading icon (or any `leading` glyph — the 17px sparkle), H g4; hover on-primary-variant. */
export function LinkButton({ icon, leading, children, onClick, ariaLabel }: {
  icon?: string; leading?: ReactNode; children: ReactNode; onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  /** (pending modules S05) the press's full name, where the words alone don't say what it opens */
  ariaLabel?: string
}) {
  const ro = useReadOnly()
  if (ro) return null   // read-only stage: no Attach / Add / Reset affordances
  return (
    <button type="button" className={styles.link} onClick={onClick} aria-label={ariaLabel}>
      {leading ?? (icon ? <Icon name={icon} size={20} /> : null)}
      {children}
    </button>
  )
}

export function Divider() {
  return <div className={styles.divider} />
}

/**
 * Attached-file tile (781:58405): 146w, 4px pad, a 138×105 preview, then the kind glyph (filled, red) · name · delete.
 * `thumb` / `kind` come from the caller's real file row where it has one (Tasks › Attachments): the preview is that
 * file's thumbnail and the glyph follows its kind — picture_as_pdf for a PDF, image otherwise, both red, the rule
 * components/leads/files/files-grid.tsx already uses. The Move stage window simulates its uploads and passes neither,
 * so it keeps the mock's own screenshot and picture_as_pdf (REG-151), as does any file with no thumbnail.
 */
export function FileTile({ name, onDelete, thumb, kind = 'pdf' }: { name: string; onDelete: () => void; thumb?: string | null; kind?: string }) {
  const ro = useReadOnly()
  return (
    <div className={styles.tile}>
      {/* (pending modules S05) a real file with no picture (a PDF before its first page is drawn) wears its kind's glyph in the box — the
          mock's screenshot stays for a tile that names no file (`thumb` absent) */}
      {thumb === null
        ? <span className={styles.tileBox} aria-hidden><Icon name={kind === 'pdf' ? 'picture_as_pdf' : kind === 'image' ? 'image' : 'draft'} size={24} /></span>
        // eslint-disable-next-line @next/next/no-img-element
        : <img className={styles.tileImg} src={thumb ?? '/figma-assets/chat-screenshot-thumb.png'} alt="" />}
      <div className={styles.tileRow}>
        <span className={styles.tilePdf}><Icon name={kind === 'pdf' ? 'picture_as_pdf' : kind === 'doc' ? 'draft' : 'image'} size={20} fill /></span>
        <span className={styles.tileName}>{name}</span>
        {ro ? null : (
          <Tooltip label="Remove file">
            <IconButton icon="delete" label={`Remove ${name}`} size={24} variant="bare" iconSize={24} iconWeight={300} onClick={onDelete} />
          </Tooltip>
        )}
      </div>
    </div>
  )
}

export function NotesArea({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ro = useReadOnly()
  return (
    <textarea
      className={styles.notes} disabled={ro}
      placeholder="Enter your remarks…"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Remarks"
    />
  )
}

/**
 * Upload target (780:90940 · 780:91263 · 780:92744 / 780:92808): 2px dashed on-surface/border, p40, 14 Semi Bold title with
 * "browse" underlined in the same ink, 12 helper. The file the user picks or drops goes to the host, which reads it and keeps it
 * (pending modules S05). (S43E, F3-02 W2-01) A drop that carries no file (a link, a bit of text) or an empty pick reaches no host:
 * it used to arrive as `undefined`, and the Won step's signed contract took that for an upload of the mock's file.
 * `accept` is unset by default (Auto Fill takes a screenshot from any app); the quote / contract dropzones pass PDF.
 * `variant="notes"` = Notes › Auto Fill (931:45344, spec 02): 552×168, the helper 237 wide and centred.
 * Keyboard: the box is a real tab stop; Enter / Space open the file picker (audit 2026-08-30).
 */
export function Dropzone({ title, helper, onPick, onPickMany, uploading, accept, variant, onBrowse, label = 'Upload file', busyTitle, busyHelper, testId }: {
  title: ReactNode; helper?: string; onPick: (file?: File) => void; uploading?: boolean; accept?: string
  /** (UAT round 2026-11-02, row 369) what the box says while `uploading` when it is busy with something else — reading a picture */
  busyTitle?: ReactNode; busyHelper?: string
  testId?: string
  /** (UX audit 2026-09-30, T2) Several files per pick and per drop — given, the picker takes many and every file goes here (not `onPick`). */
  onPickMany?: (files: File[]) => void
  /** (sweep S3) What the box uploads, for a screen reader — two dropzones side by side must not both be "Upload file". */
  label?: string
  /** notes = the Auto Fill box (168 tall) · compact = the quote editor's 68px strip (1267:36650, REG-419). */
  variant?: 'notes' | 'compact'
  /** A click / Enter opens THIS (the quote editor's Attach files modal) instead of the native picker; a drop still uploads. */
  onBrowse?: () => void
}) {
  const [over, setOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const ro = useReadOnly()
  if (ro) return null
  if (uploading) {
    return (
      <div className={styles.dropzone} data-uploading="true" data-variant={variant} role="status" aria-live="polite" data-testid={testId}>
        <span className={styles.dropTitle}>{busyTitle ?? 'Uploading…'}</span>
        <span className={styles.dropHelper}>{busyHelper ?? 'Please wait as your file is being uploaded!'}</span>
      </div>
    )
  }
  return (
    <div
      className={styles.dropzone}
      data-variant={variant}
      data-over={over || undefined}
      onClick={() => (onBrowse ? onBrowse() : inputRef.current?.click())}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (onBrowse) onBrowse(); else inputRef.current?.click() } }}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const files = [...e.dataTransfer.files]; if (!files.length) return; if (onPickMany) onPickMany(files); else onPick(files[0]) }}
      role="button"
      tabIndex={0}
      aria-label={label}
      data-testid={testId}
    >
      <span className={styles.dropTitle}>{title}</span>
      {helper ? <span className={styles.dropHelper}>{helper}</span> : null}
      <input ref={inputRef} type="file" accept={accept} className={styles.fileInput} tabIndex={-1} aria-hidden multiple={!!onPickMany}
             onChange={(e) => { const list = [...(e.target.files ?? [])]; e.target.value = ''; if (!list.length) return; if (onPickMany) onPickMany(list); else onPick(list[0]) }} />
    </div>
  )
}

/**
 * (UAT round 2026-11-02 — Urban Home's row 369, his pick: "Put the screenshot capture at the very top of the contact log as the easiest way to log
 * a contact") The first thing in an open log: a screenshot or a photo dropped here (or picked, or pasted with ⌘V — 1.0's own three ways) is READ
 * and fills what it plainly says (lib/leads/contact-fill.ts through the picture reader), and is attached to the log; Auto fill in the log's head
 * stays the way for a chat export, an email or call notes. The house drop box at its compact height; while it reads it says so. A log that is
 * read-only shows none (the box hides itself there). *(invented copy: the title, the helper, "Reading … — a few seconds")*
 */
export function ReadPictureBox({ onPick, reading = null, kind = 'contact', testId = 'log-read-box' }: {
  onPick: (file: File) => void
  /** the file being read, while it is */
  reading?: string | null
  kind?: 'contact' | 'meeting'
  testId?: string
}) {
  const platform = usePlatform()
  const finger = useMediaQuery('(hover: none)')   // no ⌘V to offer under a finger
  const paste = finger ? '' : ` — or paste one with ${keysPlain('mod+v', platform)}`
  return (
    <Dropzone variant="compact" accept={CONTACT_ACCEPT} label="Read a screenshot or photo into the log" testId={testId}
              uploading={!!reading} busyTitle={<>Reading <b>{reading}</b>…</>} busyHelper="A few seconds — it fills the log when it’s done."
              title={<>Drop a screenshot or photo, or <b>browse</b></>}
              helper={`We’ll read it, fill the ${kind === 'meeting' ? 'meeting log' : 'log'} and keep it attached${paste}.`}   /* (round 19, LD-14) one drop: it fills the log AND stays with it — the row below is only for more */
              onPick={(f) => { if (f) onPick(f) }} />
  )
}

/** The simulated upload (REG-149: any picked file → ~1.4 s "Uploading…" → the file row). Shared by the Move stage window and the contract dialogs (REG-534). */
export function useUploadSim(ms = 1400) {
  const [uploading, setUploading] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  const start = (onDone: () => void) => {
    if (timer.current) clearTimeout(timer.current)
    setUploading(true)
    timer.current = setTimeout(() => { timer.current = null; setUploading(false); onDone() }, ms)
  }
  return { uploading, start }
}
