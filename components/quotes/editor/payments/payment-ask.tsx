'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { decimalTyped } from '@/lib/format'
import { MSG } from '@/lib/forms'
import { ago } from '@/lib/templates/ago'
import { money2 } from '@/lib/quotes/math'
import { dueLabel, paymentAmounts } from '@/lib/quotes/payments'
import { ASK_NOTE, askShares, askSplitWord, type ChangeRow, type PaymentAsk } from '@/lib/quotes/payment-changes'
import { dismissPaymentAnswer, usePaymentAsk } from './payment-ask-store'
import type { PaymentAskView } from '@/lib/quotes/payment-changes'
import bar from '../template-bar.module.css'
import styles from './payments-section.module.css'

/*
 * (UAT round 2026-11-01, rows 554 · 642 — Style ID: "a formal change request workflow requiring admin or management approval before any payment
 * schedule modifications can be applied"; Urban Home: "ID shouldn’t be allowed to change the payment terms. Only admin and owners can change")
 * An ask to change a quote's locked payment schedule, on the house's approval patterns: the bar under the editor's tabs (the quote's approval
 * bar, REG-624) says it waits and opens the section; the section shows what was asked against what stands, with Send back… · Approve for an
 * Owner or an Admin (the Price book's proposal bar, REG-652) and Withdraw · Change your ask for whoever asked; the answer reaches the asker on
 * the same bar until they dismiss it. All words here are invented copy.
 */

const fmtPct = (p: number) => `${Number.isInteger(p) ? p : Number(p.toFixed(2))}%`

/** The bar under the editor's tabs (the desk's): a waiting ask, or the asker's answer. `onReview` opens the Payment schedule section. */
export function PaymentAskBar({ quoteId, seed, now, onReview }: { quoteId: string; seed?: PaymentAskView; now: number; onReview: () => void }) {
  const s = usePaymentAsk(quoteId, seed)
  const ask = s.ask
  if (!ask) return null
  const mine = !!s.meId && ask.byId === s.meId
  if (ask.status === 'pending') {
    return (
      <div className={bar.banner} role="status" data-testid="payment-ask-bar" data-tone="await">
        <span className={bar.bannerIcon}><Icon name="approval" size={20} weight={300} /></span>
        <span className={bar.bannerText}><b>{mine ? 'You' : ask.by ?? 'A designer'}</b> {mine ? 'asked' : 'asks'} to change the payment schedule to <b>{askSplitWord(ask.rows)}</b> {ago(ask.at, now)}{ask.note ? <> — <i>“{ask.note}”</i></> : null}
          {s.canAnswer ? null : <span className={bar.bannerHint}> Waiting for an Owner or an Admin.</span>}</span>
        <span className={bar.bannerActions}><Button variant="secondary" appearance="outlined" onPress={onReview} data-testid="payment-ask-review">{s.canAnswer ? 'Review the change' : 'See the ask'}</Button></span>
      </div>
    )
  }
  if (!mine || s.dismissed === ask.id || (ask.status !== 'approved' && ask.status !== 'sent_back')) return null
  const approved = ask.status === 'approved'
  return (
    <div className={bar.banner} role="status" data-testid="payment-ask-answer" data-tone={approved ? undefined : 'changes'}>
      <span className={bar.bannerIcon}><Icon name={approved ? 'verified' : 'edit'} size={20} weight={300} /></span>
      <span className={bar.bannerText}>{approved
        ? <><b>{ask.answeredBy ?? 'An Owner'}</b> approved your change {ask.answeredAt ? ago(ask.answeredAt, now) : ''} — the payment schedule is now <b>{askSplitWord(ask.rows)}</b>.</>
        : <><b>{ask.answeredBy ?? 'An Owner'}</b> sent back your change to the payment schedule {ask.answeredAt ? ago(ask.answeredAt, now) : ''}{ask.answerNote ? <> — <i>“{ask.answerNote}”</i></> : null} <span className={bar.bannerHint}>The schedule stays as it was.</span></>}</span>
      <Tooltip label="Dismiss"><IconButton icon="close" label="Dismiss" size={24} variant="bare" iconSize={20} onClick={() => dismissPaymentAnswer(quoteId, ask.id)} /></Tooltip>
    </div>
  )
}

/**
 * The ask inside the Payment schedule section: who asked, why, and the schedule asked for — each payment with its share, its amount at
 * today's total and what it was — then the answer's buttons for whoever may press them. On a phone and a tablet it is the section screen's
 * own first block (the bar under the tabs is the desk's).
 */
export function AskPanel({ ask, canAnswer, mine, totalMinor, now, busy, onApprove, onSendBack, onWithdraw, onChange }: {
  ask: PaymentAsk; canAnswer: boolean; mine: boolean; totalMinor: number; now: number; busy: boolean
  onApprove: () => void; onSendBack: () => void; onWithdraw: () => void; onChange: () => void
}) {
  const amounts = paymentAmounts(ask.rows, totalMinor)
  /* what each payment was, by its name — a payment with a new name is new, one whose name is gone was taken out */
  const key = (n: string) => n.trim().toLowerCase()
  const was = (r: ChangeRow) => { const p = ask.prev.find((x) => key(x.name) === key(r.name)); return !p ? 'new' : Math.abs(p.pct - r.pct) > 0.004 && !r.fixedMinor ? `was ${fmtPct(p.pct)}` : null }
  const dropped = ask.prev.filter((p) => !ask.rows.some((r) => key(r.name) === key(p.name)))
  const dueOf = (r: ChangeRow) => { const d = dueLabel({ dueKind: r.dueKind, dueAt: r.dueAt ? new Date(r.dueAt) : null }); return d === '–' ? '' : ` · ${d}` }
  return (
    <section className={styles.ask} aria-label="The change asked for" data-testid="payment-ask-panel">
      <div className={styles.askHead}>
        <span className={styles.askIcon}><Icon name="approval" size={20} weight={300} /></span>
        <span className={styles.askWho}><b>{mine ? 'You' : ask.by ?? 'A designer'}</b> {mine ? 'asked' : 'asks'} for {askSplitWord(ask.rows)} · {ago(ask.at, now)}</span>
      </div>
      {ask.note ? <p className={styles.askNote}>“{ask.note}”</p> : null}
      <ol className={styles.askRows} data-testid="payment-ask-rows">
        {ask.rows.map((r, i) => (
          <li key={i} className={styles.askRow}>
            <span className={styles.askName}>{r.name}<span className={styles.askDesc}>{r.description ? ` · ${r.description}` : ''}{dueOf(r)}</span></span>
            <span className={styles.askPct}>{r.fixedMinor ? r.fixedLabel ?? 'Fixed fee' : fmtPct(r.pct)}</span>
            <span className={styles.askAmount}>{money2(amounts[i] ?? 0)}</span>
            {was(r) ? <span className={styles.askWas}>{was(r)}</span> : <span />}
          </li>
        ))}
        {dropped.map((p, i) => (
          <li key={`gone-${i}`} className={styles.askRow} data-gone="">
            <span className={styles.askName} data-struck="">{p.name}</span><span className={styles.askPct} data-struck="">{fmtPct(p.pct)}</span><span className={styles.askAmount} /><span className={styles.askWas}>taken out</span>
          </li>
        ))}
      </ol>
      <div className={styles.askFoot}>
        {canAnswer ? (
          <>
            <Button variant="secondary" appearance="text" onPress={onSendBack} isDisabled={busy} data-testid="payment-ask-send-back">Send back…</Button>
            <Button onPress={onApprove} isDisabled={busy} data-testid="payment-ask-approve">Approve</Button>
          </>
        ) : mine ? (
          <>
            <span className={styles.askWait}>Waiting for an Owner or an Admin</span>
            <Button variant="secondary" appearance="text" onPress={onWithdraw} isDisabled={busy} data-testid="payment-ask-withdraw">Withdraw</Button>
            <Button variant="secondary" appearance="outlined" onPress={onChange} isDisabled={busy} data-testid="payment-ask-change">Change your ask</Button>
          </>
        ) : <span className={styles.askWait}>Waiting for an Owner or an Admin</span>}
      </div>
    </section>
  )
}

/** One payment as the ask dialog edits it — the share typed as text, so "12." survives the box. */
type DraftRow = { name: string; description: string; pct: string; base: ChangeRow | null }
const draftsOf = (rows: ChangeRow[]): DraftRow[] => rows.map((r) => ({ name: r.name, description: r.description ?? '', pct: r.fixedMinor ? '' : String(Number(r.pct.toFixed(2))), base: r }))

/**
 * Ask to change the schedule: the payments as the member wants them (a fixed fee first stays as it is — a template holds shares only, MI-021),
 * the shares adding up to 100%, and why. Nothing changes on the quote until an Owner or an Admin approves. A phone takes it as the house sheet.
 */
export function AskChangeDialog({ open, start, editing, totalMinor, busy, onClose, onSend }: {
  open: boolean; start: ChangeRow[]; editing: boolean; totalMinor: number; busy: boolean
  onClose: () => void; onSend: (rows: ChangeRow[], note: string) => void
}) {
  const [rows, setRows] = useState<DraftRow[]>(() => draftsOf(start))
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) { setWasOpen(open); if (open) { setRows(draftsOf(start)); setNote(''); setTried(false) } }   // every opening starts from the schedule as it stands (render-phase adjust)
  const fee = rows[0]?.base?.fixedMinor ? rows[0] : null
  const out: ChangeRow[] = rows.map((r, i) => ({
    name: r.name.trim() || 'Payment', description: r.description.trim() || null, pct: fee && i === 0 ? 0 : Number(r.pct) || 0,
    dueKind: r.base?.dueKind ?? (i === 0 ? 'approval' : 'estimate'), dueAt: r.base?.dueAt ?? null,
    fixedMinor: fee && i === 0 ? r.base!.fixedMinor : null, fixedLabel: fee && i === 0 ? r.base!.fixedLabel : null,
  }))
  const total = askShares(out)
  const off = Math.abs(total - 100) > 0.01
  const namesOk = rows.every((r) => r.name.trim())
  const send = () => { setTried(true); if (off || !note.trim() || !namesOk || !rows.length) return; onSend(out, note.trim()) }
  const set = (i: number, p: Partial<DraftRow>) => setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...p } : r)))
  const amounts = paymentAmounts(out, totalMinor)
  return (
    <Dialog open={open} onClose={onClose} title={editing ? 'Change your ask' : 'Ask to change the payment schedule'} size="form" width={600} portal closeOnScrim={false}
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose} isDisabled={busy}>Cancel</Button><Button onPress={send} isDisabled={busy} data-testid="payment-ask-send">{busy ? 'Sending…' : editing ? 'Update the ask' : 'Send for approval'}</Button></>}>
      <div className={styles.askForm} data-testid="payment-ask-dialog">
        <p className={styles.sheetHint}>The schedule you want for this quote. An Owner or an Admin approves it or sends it back — until then the quote keeps its schedule.</p>
        <div className={styles.askGrid} role="table" aria-label="The schedule asked for">
          <span className={styles.askGridHead} role="columnheader">Payment</span><span className={styles.askGridHead} role="columnheader">When</span><span className={styles.askGridHead} role="columnheader">Share</span><span className={styles.askGridHead} aria-hidden />
          {rows.map((r, i) => (
            <div key={i} className={styles.askGridRow} role="row" data-testid="payment-ask-row">
              <TextField label="Payment" hideLabel size="s" value={r.name} maxLength={120} onChange={(v) => set(i, { name: v })} error={tried && !r.name.trim() ? MSG.required : undefined} />
              <TextField label="When" hideLabel size="s" value={r.description} maxLength={300} onChange={(v) => set(i, { description: v })} />
              {fee && i === 0
                ? <span className={styles.askFixed}>{r.base?.fixedLabel ?? 'Fixed fee'} · {money2(r.base?.fixedMinor ?? 0)}</span>
                : <TextField label={`Share of ${r.name || 'this payment'} (%)`} hideLabel size="s" inputMode="decimal" maxLength={6} value={r.pct} onChange={(v) => set(i, { pct: decimalTyped(v, 2) })} helper={totalMinor > 0 ? money2(amounts[i] ?? 0) : undefined} />}
              {fee && i === 0 ? <span /> : <Tooltip label="Remove"><IconButton icon="delete" label={`Remove ${r.name || 'this payment'}`} iconSize={20} onClick={() => setRows((rs) => rs.filter((_, k) => k !== i))} /></Tooltip>}
            </div>
          ))}
        </div>
        <div className={styles.askTotal} data-off={off || undefined}>
          <span>Total {fmtPct(total)}</span>
          <span>{off ? (total > 100 ? `${fmtPct(Number((total - 100).toFixed(2)))} over — change the shares so they add up to 100%` : `${fmtPct(Number((100 - total).toFixed(2)))} short — change the shares so they add up to 100%`) : fee ? 'Adds up to what the fixed fee leaves' : 'Adds up to the quote'}</span>
        </div>
        <Button variant="secondary" appearance="text" iconStart={<Icon name="add" size={20} />} onPress={() => setRows((rs) => [...rs, { name: 'New payment', description: '', pct: '0', base: null }])} isDisabled={rows.length >= 12}>Add a payment</Button>
        <TextField label="Why" required value={note} maxLength={300} onChange={setNote} helper="The Owner or Admin who answers reads it" error={tried && !note.trim() ? ASK_NOTE : undefined} />
      </div>
    </Dialog>
  )
}

