'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { Chips } from '@/components/om/chips'
import { Icon } from '@/components/om/icon'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { displayDate, displayTime, possessive } from '@/lib/format'
import type { CountersignView } from '@/lib/contracts/countersign-server'
import type { PaperMark } from '@/lib/contracts/countersign'
import { countersignDocument } from '@/app/contracts/countersign-actions'
import paper from '@/components/contracts/render/contract-paper.module.css'   // the paper's signature face, used as the paper uses it
import styles from './countersign.module.css'

/**
 * (UAT round 2026-11-01, rows 621 · 623 — the proposal's item 8, drawn as "Countersign and send") One dialog that shows exactly what goes on the
 * paper — the client's signature and yours on one line (row 621), your saved signature beside the company's stamp, the time — and how the
 * signed copy goes out (WhatsApp, email). One press: Countersign and send. A press the rule refuses, or one with no saved signature, says why
 * in the dialog, with the way to fix it. Quotes, contracts and sets share it. *(invented copy — the proposal's drawing)*
 */
export function CountersignDialog({ open, onClose, view, kind, id, now, onDone }: {
  open: boolean; onClose: () => void; view: CountersignView; kind: 'quote' | 'contract'; id: string; now: number
  /** after the press lands — the page refreshes its records */ onDone: () => void
}) {
  const snackbar = useSnackbar()
  const [busy, setBusy] = useState(false)
  const offered = [...(view.phone ? ['whatsapp'] : []), ...(view.email ? ['email'] : [])]
  const [send, setSend] = useState<string[]>(offered)
  const why = view.me.why
  const today = new Date(now)
  const covers = view.covers.length > 1 ? view.covers : []
  const go = async () => {
    if (busy || why) return
    setBusy(true)
    try {
      const r = await countersignDocument({ kind, id, whatsapp: send.includes('whatsapp'), email: send.includes('email') })
      if ('error' in r) { snackbar({ message: couldnt('countersign it', r.error) }); return }
      onClose(); onDone()
      const went = r.sent.filter((s) => s.status === 'sent' || s.status === 'held').map((s) => (s.channel === 'whatsapp' ? 'WhatsApp' : 'email'))
      const held = r.sent.find((s) => s.status === 'not_in_plan' || s.status === 'blocked' || s.status === 'no_address' || s.status === 'failed')
      snackbar({ message: went.length ? `Countersigned — the signed copy went to ${r.clientFirst} by ${went.join(' and ')}` : held ? `Countersigned — the signed copy couldn’t go by ${held.channel === 'whatsapp' ? 'WhatsApp' : 'email'}; it’s on ${possessive(r.clientFirst)} link` : `Countersigned — the signed copy is on ${possessive(r.clientFirst)} link` })
    } catch (e) { snackbar({ message: couldnt('countersign it', refusalOf(e)) }) }
    finally { setBusy(false) }
  }
  return (
    <Dialog open={open} onClose={onClose} title="Countersign and send" size="form" width={600} closeOnScrim={false}
            footer={<>
              <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button>
              {why === null ? <Button onPress={() => { void go() }} isDisabled={busy} data-testid="countersign-confirm">{busy ? 'Countersigning…' : send.length ? 'Countersign and send' : 'Countersign'}</Button> : null}
            </>}>
      <div className={styles.body} data-testid="countersign-dialog">
        {/* the two signatures on one line (row 621): the client's, as they signed; yours with the company's stamp */}
        <div className={styles.pair}>
          <div className={styles.box} data-testid="countersign-client">
            <span className={styles.mark}><span className={`${paper.typed} ${styles.typedBox}`}>{view.client.name}</span></span>
            <span className={styles.name}>{view.client.name}</span>
            <span className={styles.caption}>Client · {view.client.word} {view.client.at ? `${displayDate(new Date(view.client.at))}, ${displayTime(new Date(view.client.at))}` : ''}</span>
          </div>
          <div className={styles.box} data-testid="countersign-studio">
            <span className={styles.mark}>
              {view.me.signature ? <Mark sig={view.me.signature} /> : <span className={styles.empty}>No signature saved</span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.stamp} src={view.issuer.stamp} alt={`${possessive(view.issuer.name)} stamp`} data-testid="countersign-stamp" />
            </span>
            <span className={styles.name}>For {view.issuer.name}</span>
            <span className={styles.caption}>{view.me.name} · countersigned {displayDate(today)}</span>
          </div>
        </div>
        <p className={styles.line}>
          Signs as {view.me.name}{view.me.preparer ? ', who prepared it,' : ''} with {view.issuer.name}’s stamp {view.issuer.own ? <>from <Link href="/company/profile#entities">Settings › Profile</Link></> : <>— the brand kit’s, until {view.issuer.name} has its own on <Link href="/company/profile#entities">Settings › Profile</Link></>}.
          {covers.length ? <> It covers {covers.join(' · ')}.</> : null}
        </p>
        {why ? (
          <p className={styles.why} role="note" data-testid="countersign-why"><Icon name="info" size={20} weight={300} />
            <span>{why}{why.startsWith('Save your signature') ? <> — <Link href="/profile#signature">open Your profile</Link></> : null}</span></p>
        ) : null}
        <div className={styles.send}>
          <span className={styles.sendLabel}>Send the signed copy</span>
          <Chips multiple label="Send the signed copy" value={send} onChange={setSend} disabled={!!why} testId="countersign-send"
                 options={[{ value: 'whatsapp', label: 'WhatsApp', disabled: !view.phone }, { value: 'email', label: 'Email', disabled: !view.email }]} />
          <span className={styles.caption}>{!view.phone && !view.email ? `There’s no mobile number or email for ${view.client.first} — the signed copy waits on their link.` : !view.email ? `There’s no email for ${view.client.first}.` : !view.phone ? `There’s no mobile number for ${view.client.first}.` : `${view.client.first} gets the link to the signed copy.`}</span>
        </div>
      </div>
    </Dialog>
  )
}

/** A saved signature, drawn as the paper draws it. */
export function Mark({ sig }: { sig: PaperMark }) {
  if (sig.kind === 'draw' && sig.data) return <svg className={styles.drawn} viewBox="0 0 752 140" aria-label={sig.name}><path d={sig.data} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
  // eslint-disable-next-line @next/next/no-img-element
  if (sig.kind === 'image' && sig.data) return <img className={styles.drawn} src={sig.data} alt={sig.name} />
  return <span className={`${paper.typed} ${styles.typedBox}`}>{sig.name}</span>
}
