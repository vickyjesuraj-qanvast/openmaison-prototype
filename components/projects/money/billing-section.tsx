'use client'

import type { MouseEvent, ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, Tag } from '@/components/ds'
import { ShowPill } from '@/components/projects/overview/show-pill'   // (the consistency round 2026-11-25, R9)
import { ApprovalMark } from '@/components/om/approval-mark'
import { Tooltip } from '@/components/om/tooltip'
import { MetaChip } from '@/components/om/meta-chip'
import { CreditsTable } from '@/components/company/plan/credits-table'
import { RowMenu, keepNumbersWhole, verbFirst, type Next } from '@/components/finance/cost-tables'
import { FinanceCards, cardLine, type FinanceCard } from '@/components/finance/finance-cards'
import { fitNext, tabletSet, useMoneyForm } from '@/components/finance/money-form'
import fin from '@/components/finance/finance.module.css'
import textLink from '@/components/om/text-link.module.css'
import type { TableColumnDef } from '@/components/om/table-columns'
import { withFrom } from '@/lib/nav'
import { EMPTY, displayDateNear, moneyCard as moneyCardSpaced } from '@/lib/format'
/** (the consistency round 2026-11-25, R3) the record cards' shape with a no-break space — a figure never splits across two lines */
const moneyCard = (minor: number) => moneyCardSpaced(minor).replace(' ', '\u00a0')
import { money2 } from '@/lib/quotes/math'
import { ago as agoFull } from '@/lib/templates/ago'
/** (the consistency round 2026-11-25, R1) "3 days ago" within the week, then the day without this year's year */
const ago = (at: number | null | undefined, now: number) => (at && now - at >= 7 * 86_400_000 ? displayDateNear(new Date(at), now) : agoFull(at, now))
import { variationLabel, variationTone, viaLabel, type InvoiceView, type StageView, type VariationView } from '@/lib/projects/money'
import { dueIn, dueModeWords, itemiseGap, itemiseWords, kindWords, remindedWords, sentAgo } from '@/lib/projects/invoices-kinds'
import type { MoneyData, useInvoices } from './use-invoices'
import type { usePayments } from './payments-section'
import type { useCreditNotes } from '@/components/finance/books/credit-notes'
import { invoiceTag } from './invoice-panel'
import { isAccounting } from '@/lib/settings/roles'   // (parity map, MI-007) a VO or a quote opens read-only for Accounting
import styles from './money.module.css'

/** (Q-05) The admin's views of Billing: the stages (All) · every invoice sent · the payments · the credit notes — one table, four views. */
export type BillingView = 'all' | 'invoices' | 'payments' | 'credits'
/* (the calm UI build 2026-10-27, T-01 · §2 "money received → Collected" — the orchestrator's consistency pass) the region is "Client payments"
   inside the "Payments" tab, so its view of the money that came in says "Collected", not a third "Payments"; the key stays `payments` */
const VIEWS: { value: BillingView; label: string }[] = [{ value: 'all', label: 'All' }, { value: 'invoices', label: 'Invoices' }, { value: 'payments', label: 'Collected' }, { value: 'credits', label: 'Credit notes' }]

/* (S-07) Stage · Amount · Invoice · Paid · Next step — the milestone and the GST are sub-lines, so at 768 the step stays inside the width */
/* (the calm UI build 2026-10-27, 3-04 · W-381) "Stage" is a project's lifecycle alone — a payment part's column is "Payment" (the key stays) */
const BILL_DEFS: readonly TableColumnDef[] = [
  { key: 'stage', label: 'Payment', track: 'minmax(170px, 190fr)', locked: true },
  { key: 'amount', label: 'Amount', track: 'minmax(124px, 190fr)' },   // its GST sub-line reads whole at 1440
  { key: 'invoice', label: 'Invoice', track: 'minmax(190px, 330fr)' },   // "INV-… · sent … · due … · n days overdue"
  { key: 'paid', label: 'Paid', track: 'minmax(124px, 200fr)' },
  { key: 'next', label: 'Next step', track: 'minmax(160px, 150fr)' },
]
/* (Q-05) the Invoices view keeps today's *Invoices sent* columns */
/* (the Projects polish 2026-11-26 — REG-6795, D2) the view's default columns fit a 1280 desk with its verb ("Record a payment" + ⋮): GST rests in Column
   settings with a mouse below 1440 (lane S's `deskHiddenBelow`; a tablet already rests it), and the floors give 20 each — the table ran 16 past its
   frame at 1280 */
const INVOICE_DEFS: readonly TableColumnDef[] = [
  { key: 'invoice', label: 'Invoice', track: 'minmax(150px, 170fr)', locked: true },
  { key: 'stage', label: 'Payment', track: 'minmax(150px, 150fr)', tabletHidden: true },
  { key: 'amount', label: 'Amount', track: 'minmax(130px, 140fr)' },
  { key: 'gst', label: 'GST', track: 'minmax(110px, 110fr)', tabletHidden: true, deskHiddenBelow: 1440 },
  { key: 'sent', label: 'Sent', track: 'minmax(120px, 120fr)', tabletHidden: true },
  { key: 'due', label: 'Due', track: 'minmax(120px, 120fr)' },
  { key: 'status', label: 'Status', track: 'minmax(178px, 178fr)' },   // (Cut 9 2026-11-07, f1 — REG-5374) "Waiting for approval" whole: 16 · the pill 138 · 24
  { key: 'next', label: 'Next step', track: 'minmax(110px, 110fr)' },
]
const VO_DEFS: readonly TableColumnDef[] = [
  { key: 'vo', label: 'Variation order', track: 'minmax(220px, 260fr)', locked: true },
  { key: 'change', label: 'Change', track: 'minmax(130px, 150fr)' },
  { key: 'status', label: 'Status', track: 'minmax(200px, 260fr)' },
  { key: 'next', label: 'Next step', track: 'minmax(150px, 170fr)' },
]
/* (Projects on the move 2026-11-02, P-18 — PM-27) a touch tablet's floors: the desk's were drawn for 1440, and at 768 the payment schedule ran
   768 wide in a 570 frame — Payment · Amount · Invoice · Paid (the schedule keeps all four), Invoice · Amount · Due · Status (the Invoices view),
   and the variation orders' three, each with the row's verb and ⋮ frozen at the right (finance.module.css `.endFrozen`) */
const BILL_TABLET = { stage: 'minmax(156px, 170fr)' /* (REG-6781) "Commencement" whole — the room the fitted Next step gave back */, amount: 'minmax(112px, 150fr)', invoice: 'minmax(194px, 260fr)' /* (Cut 9 f1, REG-5374) its pill says "Waiting for approval" whole — (r19 regression 2026-12-03, bug fix) the ApprovalMark's glyph: 16 · 154 · 24 (was 138) */, paid: 'minmax(104px, 170fr)', next: 'minmax(176px, 190fr)' }
const INVOICE_TABLET = { invoice: 'minmax(140px, 170fr)', amount: 'minmax(112px, 140fr)', due: 'minmax(112px, 120fr)', status: 'minmax(178px, 150fr)' /* (r19 regression 2026-12-03, bug fix) the ApprovalMark whole: 16 · 154 · 8 */, next: 'minmax(160px, 170fr)' }
const VO_TABLET = { vo: 'minmax(150px, 260fr)', change: 'minmax(104px, 150fr)', status: 'minmax(172px, 260fr)', next: 'minmax(150px, 170fr)' }   // (Cut 9 f1) "Approved by the client", the longest, whole: 16 · 148 · 8 (finance.module.css `.endFrozen`)

type Row =
  | { kind: 'stage'; key: string; s: StageView; i: InvoiceView | null }
  | { kind: 'void'; key: string; i: InvoiceView }
  | { kind: 'group'; key: string }
  | { kind: 'extra'; key: string; i: InvoiceView }

const pctWords = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`
/* (the Projects polish 2026-11-26 — REG-6782) Costs' grammar under it on the same tab (the calm UI build's 5-25): a row's facts wrap to a second line
   instead of "…" — "INV-2026-006 · sent 7 Nov · due 14 Nov · reminded 2× · las…", "Handover & defect chec…" were cut at 1280 */
const wrap = `${styles.sub} ${fin.wrapLine}`
/* (the consistency round 2026-11-25, R1) a day without this year's year — another year keeps it */
/** (R3) a variation order's change in the record cards' shape: "+S$ 3,455" */
const signedCard = (n: number) => `${n < 0 ? '−' : '+'}${moneyCard(Math.abs(n))}`

/**
 * (simplify S-07 · Q-05, P3 §6.2 Region 4) **Billing** — one table on the listing's model in place of five: the payment stages in order (the
 * spine), each stage's voided invoices as faint sub-rows ("INV-… · Void — reason"), then *Outside the stages* (a VO billed on its own, one-offs,
 * invoices recorded from elsewhere). Each row folds in what used to sit in *Invoices sent*, *Payments* and *Credit notes*: the Invoice cell's
 * sub-line is its number · sent · due · how late · how often chased; the Paid cell's its receipts and what was credited. Pressing a row (or its
 * name) opens the invoice's panel (S-08); the ⋮ is today's menu. Under it, **Changes to the contract** — the variation orders as a short
 * sub-list (hidden with none and none deleted). For Owners and Admins who reconcile, the head's chips switch the one table to today's
 * Invoices · Payments · Credit notes columns (Q-05), so those lists stay as views, never as separate tables.
 */
export function BillingSection({ data, inv, payments, cn, view, onView, admin, focus, onOpen, listed = new Set<string>() }: {
  data: MoneyData
  inv: ReturnType<typeof useInvoices>
  payments: ReturnType<typeof usePayments>
  cn: ReturnType<typeof useCreditNotes>
  view: BillingView
  onView: (v: BillingView) => void
  admin: boolean
  focus: string | null
  onOpen: (id: string) => void
  /** (the consistency round 2026-11-25, A1-05 · A4-04) the invoices Needs your attention lists — their row keeps its status and rests its verb at the
      top of its ⋮; the overdue words are the Needs row's */
  listed?: ReadonlySet<string>
}) {
  const { money: m, client, viewer, rules, now } = data
  const day = (ms: number | null) => (ms ? displayDateNear(new Date(ms), now) : EMPTY)
  const shortDay = day
  const nameOf = inv.nameOf
  const router = useRouter()
  /* (Projects on the move 2026-11-02, P-16 · P-18) a phone's cards (Finance's FinanceCards — one grammar for one invoice wherever it shows), a
     touch tablet's own sets; the desk as drawn */
  const { cards, tablet } = useMoneyForm()
  const billT0 = tabletSet('project-money-billing', BILL_DEFS, tablet, BILL_TABLET)
  const invoiceT0 = tabletSet('project-money-invoices', INVOICE_DEFS, tablet, INVOICE_TABLET)
  const voT0 = tabletSet('project-money-variations', VO_DEFS, tablet, VO_TABLET)
  /* (the consistency round 2026-11-25, R9 · A1-11 · A3-13) which records the list shows is the house "Show: All ▾" pill — Costs' too, one look on the
     page (was a SegmentedButton here and chips on Costs; at 320 "Credit notes" ran off the screen) */
  const chips = admin ? (
    <ShowPill testId="money-billing-view" value={view} sheetTitle="Client payments" onChange={(v) => { if (VIEWS.some((x) => x.value === v)) onView(v as BillingView) }}
              options={VIEWS.map((x) => ({ value: x.value, label: x.label }))} />
  ) : null
  const split = data.split && inv.splitEditable ? <button type="button" className={textLink.link} onClick={inv.openSplit} data-testid="money-change-split">Change the split</button> : null
  const tools = split || chips ? <>{split}{chips}</> : undefined
  const source = m.source === 'quote' && data.quote ? `From ${data.quote.number}’s payment schedule` : 'The split agreed when the project began'
  const sub = `${source} — each payment bills its share of the contract value${m.stages.some((st) => st.fixedMinor != null) ? ' (a fixed fee first)' : ''}, GST included.`
  /* (the restore 2026-10-31, R-122 · R-123) the regions' explanations are lines under their titles again, at every width — the calm build's
     "How client payments work" / "How variation orders work" tooltips said the same words (and a finger never opened them), so they go */

  /* ── the cells ── */
  const step = (i: InvoiceView) => {
    const s = inv.nextStep(i, (x) => onOpen(x.id))
    /* (the consistency round 2026-11-25, A1-05 · A4-04) listed in Needs your attention: the Needs row is the verb's home — here it is the ⋮'s first row */
    const rests = !!s && listed.has(i.id)
    return (
      <span className={styles.rowActions}>
        {s && !rests ? <Button appearance="text" onPress={s.run} isDisabled={inv.busy === i.id} data-testid={s.testId}>{s.label}</Button> : null}
        <RowMenu label={`More actions for the ${i.stageName} invoice`} title={i.number ?? `${i.stageName} invoice`} items={rests ? verbFirst({ label: s.label, run: s.run, testId: s.testId }, inv.menuItems(i)) : inv.menuItems(i)} />
      </span>
    )
  }
  const amountCell = (amount: number, gst: number, i: InvoiceView | null, share: string | null) => (
    <span className={styles.stack}>
      <span className={styles.amountLine}>
        <span className={styles.num}>{moneyCard(amount)}</span>
        {/* (fix-D, D-34) an edit someone made, with its reason — a Draft off the schedule without a reason is out of step (Needs you), never "Differs" */}
        {i?.differsMinor ? <Tooltip label={`Differs from the schedule by ${money2(Math.abs(i.differsMinor))} — ${i.varianceReason ?? ''}`}><span data-testid="invoice-differs" tabIndex={0}><MetaChip>Differs</MetaChip></span></Tooltip> : null}
      </span>
      <span className={wrap}>{[share, m.gstRate ? (gst ? `GST ${moneyCard(gst)} inside` : null) : 'No GST'].filter(Boolean).join(' · ')}</span>
    </span>
  )
  /** The merged facts of *Invoices sent*: "INV-2026-006 · sent 25 Sep · due 2 Oct · 7 days overdue · reminded 2×".
      The invoice's facts as parts — the Invoice cell's sub-line at a desk, a phone card's facts line (`card`: the overdue words in the one red) */
  const invoiceParts = (i: InvoiceView, s: StageView | null, _card = false): ReactNode[] => {
    const voided = i.status === 'void'
    const owes = !voided && i.balanceMinor - i.toConfirmMinor > 0
    const age = owes && i.status === 'sent' ? dueIn(i.dueAt, now) : null
    const chased = !voided && !i.paidOn && i.status === 'sent' ? remindedWords(i.remindedCount, i.lastRemindedAt) : null
    const parts: ReactNode[] = []
    if (i.status === 'sent') {
      if (i.label) parts.push(<span key="n" className={styles.nowrap}>{i.label}</span>)
      if (i.sentAt) parts.push(<Tooltip key="s" label={`${nameOf(i.sentBy)}${owes ? ` · ${sentAgo(i.sentAt, now)}` : ''}`} whenCut><span className={styles.nowrap} data-testid="invoice-sent-age">sent {shortDay(i.sentAt)}</span></Tooltip>)
      /* (the Projects polish 2026-11-26 — REG-6782) a day never breaks from its word ("paid 9" / "Sep" on a phone's card) — the line wraps between the parts */
      if (i.paidOn) parts.push(<span key="p" className={styles.nowrap}>paid {shortDay(i.paidOn)}</span>)
      /* (Round 19, PRJ-33 — paymentWords' story) the due said once: "due 8 Dec, in 5 days"; a past-due one keeps its red "n days overdue" apart */
      else if (i.dueAt) parts.push(age && !age.late ? <span key="d" className={styles.nowrap} data-testid="invoice-age">due {shortDay(i.dueAt)}, {age.words.replace(/^due /, '')}</span> : <span key="d" className={styles.nowrap}>due {shortDay(i.dueAt)}</span>)
      /* (the consistency round 2026-11-25, A4-04) the status says Overdue — its words are plain, and the days overdue are the Needs row's when it lists it */
      if (age && (age.late ? !listed.has(i.id) : !i.dueAt || i.paidOn)) parts.push(<span key="a" className={styles.nowrap} data-testid="invoice-age">{age.words}</span>)
      if (chased) parts.push(<span key="r" data-testid="invoice-reminded">{chased.replace(/^Reminded/, 'reminded')}</span>)
    } else if (i.state === 'awaiting') parts.push(<span key="w">{i.submittedBy === viewer.id ? 'You' : nameOf(i.submittedBy)} · {ago(i.submittedAt, now)}</span>)
    else if (i.status === 'draft' && i.reviewNote && i.reviewedAt) parts.push(<span key="b">Sent back by {nameOf(i.reviewedBy)}</span>)
    /* (parity map, MI-031) an itemised Draft whose amount moved since: its lines no longer add up — said here, before Send is pressed */
    else if (i.status === 'draft' && (i.kind ?? 'stage') === 'stage' && i.lines?.length && itemiseGap(i.lines, i.amountMinor, m.contractGstRate)) parts.push(<span key="l" data-testid="invoice-itemise-gap">{itemiseWords(itemiseGap(i.lines, i.amountMinor, m.contractGstRate))}</span>)   /* (S43D, F2-04) the contract's own GST share */
    else if (i.status === 'draft' && s?.voided.length) parts.push(<span key="v">Replaces {s.voided[0]!.number}</span>)
    else if (i.status === 'draft') parts.push(<span key="f">{i.milestone && i.state !== 'ready' ? `Sent when ${i.milestone.title} is ${i.milestone.due === 'start' ? 'under way' : 'done'}` : dueModeWords(i, { termsDays: rules.termsDays, handoverDay: data.handoverDay ?? null })}</span>)
    return parts
  }
  const invoiceCell = (i: InvoiceView | null, s: StageView | null) => {
    if (!i) return <span className={styles.none}>{EMPTY}</span>
    const parts = invoiceParts(i, s)
    return (
      <span className={styles.tagStack}>
        {invoiceTag(i.state)}
        {parts.length ? <span className={`${wrap} ${styles.dots}`}>{parts}</span> : null}
      </span>
    )
  }
  /** The merged facts of *Payments* and *Credit notes*: what was paid, its receipts, what was credited. */
  const paidBits = (i: InvoiceView): string[] => {
    const receipts = payments.list.filter((p) => p.invoiceId === i.id && p.receiptNumber && p.status === 'confirmed').map((p) => p.receiptNumber!)
    /* (pending modules S07 — D-14) what came beyond it, held as the client's credit, is said on the invoice it came with */
    const extra = (m.held ?? []).filter((h) => h.invoiceId === i.id).reduce((s, h) => s + h.amountMinor, 0)
    return [...receipts, ...(i.creditedMinor ? [`${moneyCard(i.creditedMinor)} credited`] : []), ...(extra ? [`${moneyCard(extra)} kept as credit`] : []), ...(i.toConfirmMinor ? [`${moneyCard(i.toConfirmMinor)} to confirm`] : [])]
  }
  const paidCell = (i: InvoiceView | null) => {
    if (!i || i.status === 'draft') return <span className={styles.none}>{EMPTY}</span>
    const bits = paidBits(i)
    return (
      <span className={styles.stack}>
        {i.paidMinor ? <span className={styles.num}>{moneyCard(i.paidMinor)}</span> : <span className={styles.none}>{EMPTY}</span>}
        {/* (pending modules S07) a cut line shows whole on hover — the house rule for a cut sub-line (REG-820) */}
        {bits.length ? <Tooltip label={bits.join(' · ')} whenCut><span className={wrap} data-testid={i.creditedMinor ? 'invoice-credited' : undefined}>{keepNumbersWhole(bits.join(' · '))}</span></Tooltip> : null}
      </span>
    )
  }
  /* (the calm UI build 2026-10-27, 3-05) an invoice whose only step was "Open" is opened by its name and its row — the name keeps that step's mark */
  const opensOnly = (i: InvoiceView) => !inv.nextStep(i) && ['sent', 'to_confirm', 'overdue', 'part_paid', 'paid', 'void', 'credited'].includes(i.state)
  const nameButton = (label: string, i: InvoiceView | null, sub: ReactNode, faint = false) => (
    <span className={styles.stack}>
      {i ? ((b) => (opensOnly(i) ? <span className={styles.menuRow} data-testid="invoice-open">{b}</span> : b))(<button type="button" className={`${styles.nameLink} ${fin.wrapLine}${faint ? ` ${styles.void}` : ''}`} onClick={() => onOpen(i.id)} data-testid="invoice-row-open">{label}</button>) : <span className={`${styles.name} ${fin.wrapLine}`}>{label}</span>}
      {sub ? (typeof sub === 'string' ? <Tooltip label={sub} whenCut><span className={wrap}>{sub}</span></Tooltip> : <span className={wrap}>{sub}</span>) : null}   {/* (the consistency round 2026-11-25, A1-33) a cut cell says itself whole */}
    </span>
  )
  const milestoneWords = (s: StageView) => (s.milestone
    ? `${s.milestone.title} · ${s.milestone.status === 'done' ? 'done' : s.milestone.status === 'not_started' ? 'not started' : s.milestone.status === 'blocked' ? 'blocked' : 'in progress'}`
    : s.onSigning ? 'On signing' : s.due)
  const cell = (r: Row, key: string): ReactNode => {
    if (r.kind === 'group') return key === 'stage' ? <span className={styles.groupLabel} data-testid="money-extras">Outside the stages</span> : null
    if (r.kind === 'void') {
      const i = r.i
      if (key === 'stage') return nameButton(`${i.label ?? 'Invoice'} · Void`, i, i.voidReason ?? null, true)
      if (key === 'amount') return <span className={`${styles.num} ${styles.void}`}>{moneyCard(i.amountMinor)}</span>
      if (key === 'invoice') return <span className={styles.sub}>{nameOf(i.voidedBy)} · {day(i.voidedAt)}</span>
      if (key === 'paid') return <span className={styles.none}>{EMPTY}</span>
      if (key === 'next') return <span className={styles.rowActions}><RowMenu label={`More actions for ${i.label ?? 'the void invoice'}`} title={i.label ?? 'Void invoice'} items={inv.menuItems(i)} /></span>
      return null
    }
    if (r.kind === 'extra') {
      const i = r.i
      if (key === 'stage') return nameButton(i.stageName, i, `${kindWords(i)}${i.kind === 'one_off' && i.lines?.length ? ` · ${i.lines.length} line${i.lines.length === 1 ? '' : 's'}` : ''}`)
      if (key === 'amount') return amountCell(i.amountMinor, i.gstMinor, i, i.outside ? 'Outside the contract' : 'In the contract')
      if (key === 'invoice') return invoiceCell(i, null)
      if (key === 'paid') return paidCell(i)
      if (key === 'next') return step(i)
      return null
    }
    const { s, i } = r
    if (key === 'stage') return nameButton(s.name, i, [milestoneWords(s), i?.lines?.length ? `${i.lines.length} line${i.lines.length === 1 ? '' : 's'}` : null].filter(Boolean).join(' · '))   // (parity map, MI-031) itemised
    if (key === 'amount') return amountCell(i ? i.amountMinor : s.nominalMinor, i ? i.gstMinor : s.gstMinor, i, s.fixedMinor != null ? 'A fixed fee' : pctWords(s.pct))
    if (key === 'invoice') return invoiceCell(i, s)
    if (key === 'paid') return paidCell(i)
    if (key === 'next') return i ? step(i) : <span className={styles.none}>{EMPTY}</span>
    return null
  }

  /* ── the rows: the stages in order (their voided ones under them), then everything outside them ── */
  const rows: Row[] = []
  for (const s of m.stages) {
    rows.push({ kind: 'stage', key: `stage:${s.ref}`, s, i: s.invoice })
    for (const v of s.voided) rows.push({ kind: 'void', key: `void:${v.id}`, i: v })
  }
  const outside = [...m.extras, ...m.invoices.filter((i) => i.status === 'void' && (i.outside || i.kind === 'variation'))]
  if (outside.length) {
    rows.push({ kind: 'group', key: 'group:outside' })
    for (const i of outside) rows.push(i.status === 'void' ? { kind: 'void', key: `void:${i.id}`, i } : { kind: 'extra', key: `extra:${i.id}`, i })
  }
  /* (REG-6781) which lists show a verb at rest — the row's own step, unless Needs your attention lists it (its verb rests in the ⋮) */
  const verbAtRest = (i: InvoiceView | null) => !!i && i.status !== 'void' && !!inv.nextStep(i) && !listed.has(i.id)
  const billQuiet = !rows.some((r) => r.kind !== 'group' && verbAtRest(r.i))
  const billT = { table: billT0.table, defs: fitNext(billT0.defs) }
  const invoiceQuiet = !m.invoices.filter((i) => i.label && i.status !== 'draft').some((i) => verbAtRest(i))
  const invoiceT = { table: invoiceT0.table, defs: fitNext(invoiceT0.defs) }
  const voQuiet = !m.variations.some((v) => !!inv.voNext(v))
  const voT = { table: voT0.table, defs: fitNext(voT0.defs) }
  const rowAttrs = (r: Row): Record<string, string | undefined> => {
    const i = r.kind === 'group' ? null : r.i
    return {
      'data-invoice': i?.id, 'data-stage': r.kind === 'stage' ? r.s.ref : undefined, 'data-kind': r.kind === 'stage' ? undefined : r.kind,
      'data-open-invoice': i?.id, 'data-focus': i && focus === i.id ? '' : undefined,
    }
  }
  /* a press anywhere on a row opens its panel; its own buttons, links and menus keep theirs */
  const onRow = (e: MouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement
    if (t.closest('button, a, input, label, [role="menu"], [role="menuitem"], [role="dialog"]')) return
    const id = t.closest<HTMLElement>('[data-open-invoice]')?.dataset.openInvoice
    if (id) onOpen(id)
  }

  /* ── (Projects on the move 2026-11-02, P-16 — PM-26) a phone's cards: Finance's card (finance-cards.tsx) — line 1 the payment's name (a tap opens
     its invoice) and its amount, under it the milestone; the invoice's facts ("INV-2026-002 · sent 27 Aug · due 3 Sep"); its share and GST; the
     status chip with what was paid; ONE text verb and the ⋮. Every value the row's cells showed is on its card; a card keeps its row's marks
     (`data-invoice` · `data-open-invoice` · …) and the cells' testids. ── */
  const amountWords = (gst: number, share: string | null) => [share, m.gstRate ? (gst ? `GST ${moneyCard(gst)} inside` : null) : 'No GST'].filter(Boolean).join(' · ')
  const differs = (i: InvoiceView | null) => (i?.differsMinor ? <Tooltip label={`Differs from the schedule by ${money2(Math.abs(i.differsMinor))} — ${i.varianceReason ?? ''}`}><span data-testid="invoice-differs" tabIndex={0}><MetaChip>Differs</MetaChip></span></Tooltip> : null)
  const paidStatus = (i: InvoiceView) => {
    if (i.status === 'draft') return null
    const bits = [...(i.paidMinor ? [`${moneyCard(i.paidMinor)} paid`] : []), ...paidBits(i)]
    return bits.length ? <span data-testid={i.creditedMinor ? 'invoice-credited' : undefined}>{keepNumbersWhole(bits.join(' · '))}</span> : null
  }
  const factsLine = (i: InvoiceView, s: StageView | null) => {
    const parts = invoiceParts(i, s, true)
    return parts.length ? <span className={styles.dots}>{parts}</span> : undefined
  }
  /* the row's step — and, on a payment the client says they sent, Confirm: the step its Needs row and its panel already run (P-16's card) */
  const cardStep = (i: InvoiceView): Next => {
    const st = inv.nextStep(i, (x) => onOpen(x.id))
    if (st) return { label: st.label, run: st.run, testId: st.testId }
    const p = payments.viewer.confirms && i.status !== 'void' ? payments.list.find((x) => x.invoiceId === i.id && x.status === 'to_confirm') : undefined
    return p ? { label: 'Confirm', run: () => payments.confirm(p), testId: 'invoice-card-confirm' } : null
  }
  /* (the consistency round 2026-11-25, A1-05) a card Needs your attention lists rests its verb — the Needs row's — at the top of its ⋮ */
  const cardVerb = (i: InvoiceView): Next => (listed.has(i.id) ? null : cardStep(i))
  const cardMenu = (i: InvoiceView, title: string) => { const st = listed.has(i.id) ? cardStep(i) : null
    return <RowMenu label={`More actions for ${title}`} title={i.number ?? title} items={st ? verbFirst({ label: st.label, run: st.run, testId: st.testId }, inv.menuItems(i)) : inv.menuItems(i)} /> }
  const opensName = (i: InvoiceView, label: string) => (opensOnly(i) ? <span data-testid="invoice-open">{label}</span> : label)
  const cardOf = (r: Row): FinanceCard => {
    if (r.kind === 'void') {
      const i = r.i
      return { title: opensName(i, `${i.label ?? 'Invoice'} · Void`), open: () => onOpen(i.id), openTestId: 'invoice-row-open', sub: i.voidReason ?? undefined, amount: moneyCard(i.amountMinor), faint: true,
        line: `${nameOf(i.voidedBy)} · ${day(i.voidedAt)}`, menu: cardMenu(i, i.label ?? 'the void invoice') }
    }
    if (r.kind === 'extra') {
      const i = r.i
      return { title: opensName(i, i.stageName), open: () => onOpen(i.id), openTestId: 'invoice-row-open', sub: `${kindWords(i)}${i.kind === 'one_off' && i.lines?.length ? ` · ${i.lines.length} line${i.lines.length === 1 ? '' : 's'}` : ''}`,
        amount: moneyCard(i.amountMinor), line: factsLine(i, null), note: amountWords(i.gstMinor, i.outside ? 'Outside the contract' : 'In the contract'),
        status: <>{invoiceTag(i.state)}{differs(i)}{paidStatus(i)}</>, next: cardVerb(i), busy: inv.busy === i.id, menu: cardMenu(i, `the ${i.stageName} invoice`) }
    }
    if (r.kind === 'group') return { title: '' }
    const { s, i } = r
    return { title: i ? opensName(i, s.name) : s.name, open: i ? () => onOpen(i.id) : undefined, openTestId: 'invoice-row-open',
      sub: [milestoneWords(s), i?.lines?.length ? `${i.lines.length} line${i.lines.length === 1 ? '' : 's'}` : null].filter(Boolean).join(' · '),   // (parity map, MI-031) itemised
      amount: moneyCard(i ? i.amountMinor : s.nominalMinor), line: i ? factsLine(i, s) : undefined,
      note: amountWords(i ? i.gstMinor : s.gstMinor, s.fixedMinor != null ? 'A fixed fee' : pctWords(s.pct)),
      status: i ? <>{invoiceTag(i.state)}{differs(i)}{paidStatus(i)}</> : undefined,
      next: i ? cardVerb(i) : null, busy: !!i && inv.busy === i.id, menu: i ? cardMenu(i, `the ${i.stageName} invoice`) : undefined }
  }
  /* the Invoices view's card — today's *Invoices sent* row */
  const sentCard = (i: InvoiceView): FinanceCard => {
    const voided = i.status === 'void'
    const age = !voided && i.balanceMinor - i.toConfirmMinor > 0 ? dueIn(i.dueAt, now) : null
    return { title: i.label ?? `${i.stageName} invoice`, open: () => onOpen(i.id), faint: voided, amount: moneyCard(i.amountMinor),
      sub: [voided ? i.voidReason : i.kind === 'external' ? 'Recorded' : null, i.stageName, i.outside || i.kind === 'variation' ? kindWords(i) : i.fixedMinor != null ? 'A fixed fee' : `${pctWords(i.pct)} of ${i.basis.issued ? moneyCard(i.basis.contractMinor) : 'the contract'}`].filter(Boolean).join(' · '),
      line: cardLine(i.sentAt ? `sent ${day(i.sentAt)} by ${nameOf(i.sentBy)}` : null, voided ? null : i.dueAt ? `due ${day(i.dueAt)}` : null, age ? <span key="a" className={age.late ? fin.late : undefined}>{age.words}</span> : null),
      note: i.gstMinor ? `GST ${moneyCard(i.gstMinor)}` : undefined,
      status: <>{invoiceTag(i.state)}{i.paidOn ? <span>Paid {day(i.paidOn)}</span> : null}{!voided && i.creditedMinor ? <span>{moneyCard(i.creditedMinor)} credited</span> : null}</>,
      next: (() => { const st = inv.nextStep(i, (x) => onOpen(x.id)); return st ? { label: st.label, run: st.run, testId: st.testId } : null })(), busy: inv.busy === i.id, menu: cardMenu(i, `the ${i.stageName} invoice`) }
  }

  /* ── the variation orders: Changes to the contract ── */
  const voTag = (v: VariationView) => { if (v.status === 'Sent for Approval') return <ApprovalMark who={null}>{variationLabel(v)}</ApprovalMark>; const t = variationTone(v); return t === 'default' ? <Tag appearance="outlined">{variationLabel(v)}</Tag> : <Tag appearance="outlined" color={t}>{variationLabel(v)}</Tag> }
  /* (fix-D, D-33) the client asked for a change; (gaps build B, item 1) billed on its own; (gaps build D, item 2) declined — who and when, their words on hover */
  const voWords = (v: VariationView, className?: string) => {
    const line = v.approved && v.billedBy ? `Billed · ${v.billedBy.label ?? 'its own invoice, a Draft'}` : v.approved ? `${v.confirmedBy ?? client.name} · ${day(v.confirmedAt)} · ${viaLabel(v.confirmedVia)}` : v.declined && v.declinedAt ? `Declined · ${ago(v.declinedAt, now)}` : v.changeAsked && v.changeAskedAt ? `Change asked · ${ago(v.changeAskedAt, now)}` : v.withClient && v.clientSentAt ? `Sent ${ago(v.clientSentAt, now)}` : `Started ${day(v.createdAt)}`
    const hover = v.declined ? `${v.declinedBy ?? client.firstName} declined it${v.declinedNote ? `: “${v.declinedNote}”` : ''}` : v.changeAsked ? `${client.firstName} asked for a change${v.changeAskedNote ? `: “${v.changeAskedNote}”` : ' — they will say what on WhatsApp'}` : line
    return <Tooltip label={hover} whenCut={!v.changeAsked && !v.declined}><span className={className} data-testid={v.declined ? 'vo-declined' : v.changeAsked ? 'vo-change-asked' : undefined}>{line}</span></Tooltip>
  }
  const voHref = (v: VariationView) => withFrom(`/quotes/${v.id}${isAccounting(viewer.role) ? '/preview' : ''}`, inv.here)
  /* (P-16) a phone's card: "VO-1 · +S$3,455.30" / its change / its status and who answered / its step and ⋮ */
  const voCard = (v: VariationView): FinanceCard => {
    const st = inv.voNext(v)
    return { title: st ? v.number : <span data-testid="vo-open">{v.number}</span>, open: () => router.push(voHref(v)), sub: v.title,
      amount: <span className={v.amountMinor < 0 ? styles.neg : undefined}>{signedCard(v.amountMinor)}</span>,
      status: <>{voTag(v)}{voWords(v)}</>, next: st ? { label: st.label, run: st.run, testId: st.testId } : null, busy: inv.busy === v.id,
      menu: <RowMenu label={`More actions for ${v.number}`} title={v.number} items={inv.voMenu(v)} /> }
  }
  const voCell = (v: VariationView, key: string): ReactNode => {
    if (key === 'vo') {
      const link = <Link href={voHref(v)} className={styles.nameLink}>{v.number}</Link>
      return <span className={styles.stack}>{inv.voNext(v) ? link : <span className={styles.menuRow} data-testid="vo-open">{link}</span>}<span className={wrap}>{v.title}</span></span>
    }
    if (key === 'change') return <span className={`${styles.num}${v.amountMinor < 0 ? ` ${styles.neg}` : ''}`}>{signedCard(v.amountMinor)}</span>
    if (key === 'status') return <span className={styles.tagStack}>{voTag(v)}{voWords(v, wrap)}</span>

    if (key === 'next') {
      const s = inv.voNext(v)
      return <span className={styles.rowActions}>{s ? <Button appearance="text" onPress={s.run} isDisabled={inv.busy === v.id} data-testid={s.testId}>{s.label}</Button> : null}<RowMenu label={`More actions for ${v.number}`} title={v.number} items={inv.voMenu(v)} /></span>
    }
    return null
  }
  const showVos = m.variations.length > 0 || (data.deletedVariations ?? 0) > 0
  const voAttrs = (v: VariationView) => ({ 'data-vo': v.number, 'data-vo-id': v.id, 'data-focus': focus === v.id ? '' : undefined })
  const voHelp = `${client.firstName} approves each on its link; once approved, the contract moves and the unsent invoices follow.`   /* (the restore 2026-10-31, R-123) the old line, less its "Variation orders —" lead-in: the title above now says those words */
  const voEmpty = inv.locked ? 'No variation orders were made on this project.' : 'No variation orders now — New ▾ starts one.'
  /* (the consistency round 2026-11-25, A4-28) a door to the deleted lives in its section's ⋮, as every other Deleted … does */
  const deletedVos = <RowMenu label="More for variation orders" title="Variation orders" items={[{ label: 'Deleted variation orders', run: inv.openDeletedVos, testId: 'money-deleted-vos' }]} />
  const sentRows = m.invoices.filter((i) => i.label && i.status !== 'draft')
  const sentAttrs = (i: InvoiceView) => ({ 'data-invoice': i.id, 'data-focus': focus === i.id ? '' : undefined })
  const sentHelp = `Every invoice sent — numbered when sent, due ${rules.termsDays === 0 ? 'on receipt' : `${rules.termsDays} day${rules.termsDays === 1 ? '' : 's'} after`}.`
  const sentEmpty = 'Nothing sent yet — each stage’s invoice is sent from All.'
  /* (P-16) a phone's two lists: the stages (their voided invoices under them), then what is outside them */
  const groupAt = rows.findIndex((r) => r.kind === 'group')
  const stageRows = groupAt < 0 ? rows : rows.slice(0, groupAt)
  const outsideRows = groupAt < 0 ? [] : rows.slice(groupAt + 1)

  return (
    /* (the calm UI build 2026-10-27, 3-02 · W-122 · T-01) the region is "Client payments" — the stages, invoices, receipts and credit notes */
    <section id="billing" className={styles.list} aria-label="Client payments" data-list="billing">
      {view === 'payments' ? payments.table(tools)
        : view === 'credits' ? cn.table(tools)
          : view === 'invoices' ? (
            /* (Projects on the move 2026-11-02, P-16 · P-18) a phone's cards; a touch tablet's set with the verb frozen right; the desk as drawn */
            cards ? <FinanceCards title="Invoices" testId="money-invoices" rows={sentRows} rowKey={(i) => i.id} card={sentCard} actions={tools} rowAttrs={sentAttrs} help={sentHelp} empty={sentEmpty} /> : (
            <div className={`${styles.contents} ${fin.endFrozen} ${fin.grows}`} data-quiet-next={invoiceQuiet || undefined}>
              <CreditsTable table={invoiceT.table} title="Invoices" testId="money-invoices" defs={invoiceT.defs} rows={sentRows} rowKey={(i) => i.id}
                            cell={(i, key) => sentCell(i, key)} actions={tools} rowAttrs={sentAttrs} help={sentHelp} empty={sentEmpty} />
            </div>)
          ) : cards ? (
            /* (P-16) the stages' cards, then those outside the stages under their own head — the table's group row, as a phone's list says it */
            <div onClick={onRow} className={styles.billing}>
              <FinanceCards title="Client payments" testId="money-stages" rows={stageRows} rowKey={(r) => r.key} card={cardOf} actions={tools} rowAttrs={rowAttrs} help={sub} empty="No payments in the schedule." />
              {outsideRows.length ? <FinanceCards title="Outside the stages" testId="money-extras" rows={outsideRows} rowKey={(r) => r.key} card={cardOf} rowAttrs={rowAttrs} empty="" /> : null}
            </div>
          ) : (
            <div onClick={onRow} className={`${styles.billing} ${fin.endFrozen} ${fin.grows}`} data-quiet-next={billQuiet || undefined}>
              <CreditsTable table={billT.table} title="Client payments" testId="money-stages" defs={billT.defs} rows={rows} rowKey={(r) => r.key} cell={cell} actions={tools} rowAttrs={rowAttrs}
                            help={sub} empty="No payments in the schedule." />
            </div>
          )}
      {view === 'all' && showVos ? (
        <div id="changes" className={`${fin.endFrozen} ${fin.grows}`} data-quiet-next={voQuiet || undefined}>
          {/* (the calm UI build 2026-10-27, 3-02 · W-134) "Variation orders" — the head and the link already said it */}
          {cards ? <FinanceCards title="Variation orders" testId="money-variations" rows={m.variations} rowKey={(v) => v.id} card={voCard} rowAttrs={voAttrs} help={voHelp} empty={voEmpty} actions={deletedVos} />
            : <CreditsTable table={voT.table} title="Variation orders" testId="money-variations" defs={voT.defs} rows={m.variations} rowKey={(v) => v.id} cell={voCell}
                            rowAttrs={voAttrs} help={voHelp} empty={voEmpty} actions={deletedVos} />}
        </div>
      ) : null}
    </section>
  )

  /* today's *Invoices sent* row, for the Invoices view */
  function sentCell(i: InvoiceView, key: string): ReactNode {
    const voided = i.status === 'void'
    if (key === 'invoice') return <span className={styles.stack}><button type="button" className={`${styles.nameLink}${voided ? ` ${styles.void}` : ''}`} onClick={() => onOpen(i.id)}>{i.label}</button>{voided ? <span className={styles.sub}>{i.voidReason}</span> : i.kind === 'external' ? <span className={styles.sub}>Recorded</span> : null}</span>
    if (key === 'stage') return <span className={styles.stack}><span>{i.stageName}</span><span className={styles.sub}>{i.outside || i.kind === 'variation' ? kindWords(i) : i.fixedMinor != null ? 'A fixed fee' : `${pctWords(i.pct)} of ${i.basis.issued ? moneyCard(i.basis.contractMinor) : 'the contract'}`}</span></span>
    if (key === 'amount') return <span className={`${styles.num}${voided ? ` ${styles.void}` : ''}`}>{moneyCard(i.amountMinor)}</span>
    if (key === 'gst') return <span className={styles.num}>{i.gstMinor ? moneyCard(i.gstMinor) : EMPTY}</span>
    if (key === 'sent') return <span className={styles.stack}><span className={styles.num}>{day(i.sentAt)}</span><span className={styles.sub}>{nameOf(i.sentBy)}</span></span>
    if (key === 'due') { const age = !voided && i.balanceMinor - i.toConfirmMinor > 0 ? dueIn(i.dueAt, now) : null; return <span className={styles.stack}><span className={styles.num}>{voided ? EMPTY : day(i.dueAt)}</span>{age ? <span className={styles.sub} data-tone={age.late ? 'alert' : undefined}>{age.words}</span> : null}</span> }
    if (key === 'status') return <span className={styles.tagStack}>{invoiceTag(i.state)}{i.paidOn ? <span className={styles.sub}>Paid {day(i.paidOn)}</span> : null}{!voided && i.creditedMinor ? <span className={styles.sub}>{moneyCard(i.creditedMinor)} credited</span> : null}</span>
    if (key === 'next') return step(i)
    return null
  }
}
