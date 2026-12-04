'use client'

import { useRef, useState, type ReactNode } from 'react'
import { Button, Tag } from '@/components/ds'
import { ApprovalMark, type ApprovalWho } from '@/components/om/approval-mark'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { Tooltip } from '@/components/om/tooltip'
import { MetaChip } from '@/components/om/meta-chip'
import { InfoTip } from '@/components/om/info-tip'   // (UAT round 4, row 409)
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { CreditsTable } from '@/components/company/plan/credits-table'
import { MOBILE, useMediaQuery } from '@/lib/breakpoint'
import type { ListDivider } from '@/lib/listing-divider'
import { fitNext, tabletSet, useMoneyForm } from './money-form'
import type { TableColumnDef } from '@/components/om/table-columns'
import { displayDate, displayDateNear, phoneLocal } from '@/lib/format'
import { money2s as money2 } from '@/lib/finance/money-voice'   // (round 19, ST-19) one money voice on the lists
import {
  BILL_STATE_LABEL, BILL_STATE_TONE, EXPENSE_STATE_LABEL, EXPENSE_STATE_TONE, EXTERNAL_PO_WORDS, PO_STATE_LABEL, PO_STATE_TONE, lateDeliveryWords, methodLabel, viaWords, type PayoutRecord, type Tone, type VendorRecord,
} from '@/lib/finance/model'
import type { BillView, ExpenseView, PoView } from '@/lib/finance/costs'
import { repeatLabel, repeatWords } from '@/lib/finance/repeats'
import { FinanceCards, cardLine } from './finance-cards'
import money from '@/components/projects/money/money.module.css'
import fin from './finance.module.css'

/*
 * (gaps build F1 — money out) The lists of money out — POs, supplier bills, expenses, payments out, vendors — each on the house table (CreditsTable,
 * the listing's model: the first column frozen, heads resizable and draggable, Column settings, a card per row on a phone), each row with its one
 * word, the next step as its button and the rest in its ⋮ (the house PortalMenu). The Money tab's Costs half and Finance's pages draw the same
 * tables; Finance adds the Project column.
 * (the calm UI build 2026-10-27 — 5-12 · 5-25 · 5-26 · 5-10 · 5-43 · T-08) one grammar for every Finance list: the record's name in the page's ink
 * (the row opens it), at most ONE text verb when a next step exists, the ⋮ always; the facts a row is about wrap to a second line instead of "…";
 * one Project cell (the client, then "P-2025-001 · BTO 4-Room"); a phone draws each row as a card (finance-cards.tsx); an empty cell is "—".
 */
/** (round 15 2026-11-27, call 21 — Vicky's "as you recommend" on round 14's call 21, the fixes a project's Payments got, REG-6786) A list's day
    without this year's year ("15 Oct", "15 Oct ’25" another year) on the host's clock (`now`, never Date.now() in render) — Finance's own lists
    printed "15 Oct ’26". Without a clock (a caller that passes none), the full date as before. */
const dayOf = (now?: number) => (ms: number | null | undefined) => (ms ? (now === undefined ? displayDate(new Date(ms)) : displayDateNear(new Date(ms), now)) : '—')
/** (round 19, lane F's ask — REG-8335) A cost waiting for approval is the house `ApprovalMark`: pass `waits` ('you' when the viewer can approve it, else null); the stored state words and the status filter's values are unchanged. */
export const tagOf = (label: string, tone: Tone, waits?: ApprovalWho) => (waits !== undefined ? <ApprovalMark who={waits} /> : tone === 'default' ? <Tag appearance="outlined">{label}</Tag> : <Tag appearance="outlined" color={tone}>{label}</Tag>)
export const waitsOf = (waiting: boolean, n: { act?: string } | null): ApprovalWho | undefined => (waiting ? (n?.act === 'approve' ? 'you' : null) : undefined)
/** `act` names what the step does (pay · approve · edit · accept · bill · send · submit) — the record's panel keeps its ⋮ from repeating its primary
    (simplify S-10 · F1 §6.9.2). */
export type RowAction = { label: string; run: () => void; tone?: 'danger'; help?: string; disabled?: boolean; testId?: string; act?: string }
export type Next = { label: string; run: () => void; testId?: string; act?: string } | null

/** (the Projects polish 2026-11-26 — REG-6783) A record's number never breaks at its hyphens — "Stone & Tile Masonry Pte Ltd · PO-2026-" / "008" at
    768: the words wrap before it. Every number the money rows name — PO-2026-008, INV-2026-006, RCT-2026-004, VO-1, OM-10005, EL-2207. */
const RECORD_NUMBER = /\b[A-Z]{1,4}(?:-\d+)+\b/g
export function keepNumbersWhole(text: string): ReactNode {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(RECORD_NUMBER)) {
    const at = m.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    out.push(<span key={at} className={money.nowrap}>{m[0]}</span>)
    last = at + m[0].length
  }
  if (!out.length) return text
  if (last < text.length) out.push(text.slice(last))
  return out
}
/** (the Projects polish 2026-11-26 — REG-6790, a bug fix) A row's verb resting at the top of its ⋮ (Needs your attention holds it) is the menu's one
    copy of it — the ⋮ listed "Record a payment" twice, its rested verb and the menu's own row. The menu's own row goes (the rested one keeps the
    step's handle). */
export function verbFirst(verb: RowAction, items: RowAction[]): RowAction[] {
  return [verb, ...items.filter((a) => a.label !== verb.label)]
}
/** A row's ⋮ — the house PortalMenu anchored to its button, a sheet on a phone. (the calm UI build 2026-10-27) A row that carries a testid keeps it
    on its menu row — a control moved into the ⋮ keeps its handle. */
export function RowMenu({ label, title, items }: { label: string; title: string; items: RowAction[] }) {
  const anchor = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  if (!items.length) return null
  return (
    /* (the consistency round 2026-11-25, R5 · A4-07 · A1-14) the neutral ⋮ (never the primary box), waiting for its row's pointer at a desk — shown
       on hover, on keyboard focus and while its menu is open (finance.module.css `.rowKebab`); under a finger it stays at rest */
    <span ref={anchor} className={fin.rowKebab} data-open={open || undefined} data-testid="row-kebab">
      <Tooltip label="More actions" disabled={open}><IconButton icon="more_vert" variant="bare" label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} /></Tooltip>
      <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="right" width={MENU_WIDTH.wide} role="menu" sheetTitle={title}>
        {items.map((a) => {
          const item = <DropdownItem key={a.label} onSelect={() => { setOpen(false); a.run() }} tone={a.tone} help={a.help} disabled={a.disabled} title={a.disabled ? a.help : undefined}>{a.label}</DropdownItem>
          return a.testId ? <span key={a.label} className={fin.menuRow} data-testid={a.testId}>{item}</span> : item
        })}
      </PortalMenu>
    </span>
  )
}
/** (parity map, MO-079 · FB-105) The "Issued by" column — only on a studio with two or more issuing entities (the host passes `entityOf` then). */
export const ENTITY_COL: TableColumnDef = { key: 'entity', label: 'Issued by', track: 'minmax(170px, 170fr)', tabletHidden: true }
export const entityCell = (name: string | null | undefined) => (name ? <MetaChip>{name}</MetaChip> : <span className={money.none}>—</span>)

/** (the calm UI build 2026-10-27 — 5-26) What one Project cell shows: the client (the part people recognise), then the number and the project's
    own words — "Shalini Menon" over "P-2025-001 · BTO 4-Room". A project named some other way keeps its whole name on the second line. */
export type ProjectFacts = { number: string; name: string; client: string | null }
export function projectLines(p: ProjectFacts | null | undefined): { first: string; second: string | null } {
  if (!p) return { first: 'Studio overhead', second: null }
  const client = (p.client ?? '').trim()
  const tail = client ? ` — ${client}` : ''
  const kind = tail && p.name.toLowerCase().endsWith(tail.toLowerCase()) ? p.name.slice(0, -tail.length).trim() : p.name
  return client ? { first: client, second: [p.number, kind].filter(Boolean).join(' · ') } : { first: p.name, second: p.number || null }
}
/** One Project cell everywhere in Finance (5-26) — Money in, Money out, Commission. */
export function ProjectCell({ project }: { project: ProjectFacts | null | undefined }) {
  const l = projectLines(project)
  return <span className={money.stack}><span className={`${money.text} ${fin.wrapLine}`}>{l.first}</span>{l.second ? <span className={`${money.sub} ${fin.wrapLine}`}>{keepNumbersWhole(l.second)}</span> : null}</span>   /* (round 15, call 21) "P-2026-004" never breaks at its hyphen */
}
/** The record's name in the page's ink (the listing's rule — primary on the row's hover), opening it (5-12). */
export const recordLink = `${money.nameLink} ${fin.ink}`
/** (parity map, MO-038 · MO-094) A PO's status sub-line: a PO made elsewhere says so; an overdue delivery says how overdue (neutral — the vendor's). */
export function poStatusWords(p: PoView, day: (ms: number | null | undefined) => string): string | null {
  if (p.deliveryLateDays > 0) return lateDeliveryWords(p.deliveryLateDays)
  if (p.external && (p.state === 'accepted' || p.state === 'part_paid')) return EXTERNAL_PO_WORDS
  if (p.state === 'awaiting') return 'An Owner or an Admin approves it'
  if (p.state === 'sent_back') return p.reviewNote ? `“${p.reviewNote}”` : null
  if (p.state === 'changes' || p.state === 'declined') return p.vendorAnswerNote ? `“${p.vendorAnswerNote}”` : null
  if (p.state === 'accepted') return `Accepted ${viaWords(p.answerVia)}${p.vendorAnsweredAt ? ` · ${day(p.vendorAnsweredAt)}` : ''}`
  if (p.state === 'sent') return p.vendorViewedAt ? `Viewed ${day(p.vendorViewedAt)}` : `Sent ${day(p.sentAt)}`
  if (p.state === 'cancelled') return p.cancelReason ? `“${p.cancelReason}”` : null
  if (p.state === 'closed') return p.closeNote ? `Closed short — “${p.closeNote}”` : 'Paid in full'
  return null
}
/** (round 19, ST-06 — REG-8331) The tracks a cost table tightens to on a touch tablet (its desk floors were drawn for 1440): the first screen holds the record,
    its facts, the status and — frozen at the right edge, `.endFrozen` — the row's verb and ⋮ (Client payments' set, REG-5376). */
const TABLET: Readonly<Record<string, string>> = { po: 'minmax(176px, 176fr)', bill: 'minmax(176px, 176fr)', expense: 'minmax(190px, 190fr)', to: 'minmax(190px, 190fr)', project: 'minmax(160px, 160fr)', vendor: 'minmax(150px, 150fr)', amount: 'minmax(112px, 112fr)', due: 'minmax(104px, 104fr)', status: 'minmax(178px, 178fr)' }   // (r19 regression 2026-12-03, bug fix) Status holds the ApprovalMark whole: 16 · 154 · 8 (the glyph made it 154; 176 squeezed it 2)
/** A fact a row is about wraps to a second line (5-25) — never "…". */
const wrap = `${money.sub} ${fin.wrapLine}`
const nextCell = (next: Next, menu: ReactNode) => (
  <span className={money.rowActions}>
    {next ? <Button appearance="text" onPress={next.run} data-testid={next.testId}>{next.label}</Button> : null}
    {menu}
  </span>
)

/* ── Purchase orders ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */

export function PoTable({ pos, vendors, projectName, projectOf, studio, open, next, menu, focus, empty, actions, title = 'Purchase orders', help, table, billRef, entityOf, now, divider = null }: {
  pos: PoView[]; vendors: VendorRecord[]; projectName?: (id: string) => string; studio: boolean
  /** (the calm UI build, 5-26) the project's facts for the one Project cell — without it the cell says the project's name */ projectOf?: (id: string | null) => ProjectFacts | null
  open: (po: PoView) => void; next: (po: PoView) => Next; menu: (po: PoView) => RowAction[]
  focus: string | null; empty: ReactNode; actions?: ReactNode; title?: string; help?: ReactNode; table: string
  /** (simplify S-10 · F1 §6.9.8) a bill's reference by its id — a PO whose bill carries the overdue debt points at the bill instead of being
      flagged overdue a second time. Without it the cell still says "Billed — see its bill". */
  billRef?: (id: string) => string | undefined
  /** (parity map, MO-079) the row's issuing entity — given only with two or more (adds the Issued by column) */ entityOf?: (po: PoView) => string | null
  /** (round 15, call 21) the host's clock — its days without this year's year */ now?: number
  /** (round 19, ST-05 — REG-8330) the quiet divider before the closed records (`openFirst`) */ divider?: ListDivider | null
}) {
  const day = dayOf(now)
  const defs: TableColumnDef[] = [
    { key: 'po', label: 'Purchase order', track: 'minmax(220px, 220fr)', locked: true },
    ...(studio ? [{ key: 'project', label: 'Project', track: 'minmax(200px, 200fr)' }] : []),
    ...(entityOf ? [ENTITY_COL] : []),
    { key: 'vendor', label: 'Vendor', track: 'minmax(190px, 190fr)' },
    { key: 'amount', label: 'Amount', track: 'minmax(130px, 130fr)' },
    { key: 'paid', label: 'Paid', track: 'minmax(150px, 150fr)', tabletHidden: true },
    { key: 'status', label: 'Status', track: 'minmax(210px, 210fr)' },
    { key: 'next', label: 'Next step', track: 'minmax(170px, 170fr)' },
  ]
  const vendor = (id: string) => vendors.find((v) => v.id === id)?.name ?? 'Vendor'
  const statusSub = (p: PoView) => poStatusWords(p, day)
  /* (simplify S-10 · F1 §6.9.8) one debt, one overdue flag: the bill on the PO carries it (its own row says overdue) — the PO says where */
  const billedWords = (p: PoView) => { const refs = p.billIds.map((id) => billRef?.(id)).filter(Boolean); return `Billed — see ${refs.length ? refs.join(', ') : p.billIds.length === 1 ? 'its bill' : 'its bills'}` }
  const owedWords = (p: PoView) => (p.overdueMinor && p.billIds.length ? billedWords(p) : p.overdueMinor ? `${money2(p.overdueMinor)} overdue` : p.balanceMinor ? `${money2(p.balanceMinor)} to pay` : 'Nothing to pay')
  const owedSub = (p: PoView) => <span className={wrap} data-tone={p.overdueMinor && !p.billIds.length ? 'alert' : undefined}>{keepNumbersWhole(owedWords(p))}</span>   /* (round 15, call 21) "Billed — see" / "WC-2391", never "WC-" / "2391" */
  const amountSub = (p: PoView) => (p.advanceMinor ? `${money2(p.advanceMinor)} advance` : p.gstMinor ? `incl. ${money2(p.gstMinor)} GST` : null)
  const projectCell = (id: string) => (projectOf ? <ProjectCell project={projectOf(id)} /> : <span className={`${money.text} ${fin.wrapLine}`}>{projectName?.(id) ?? ''}</span>)
  const cell = (p: PoView, key: string): ReactNode => {
    switch (key) {
      case 'po': return <span className={money.stack}><button type="button" className={recordLink} onClick={() => open(p)} data-testid="po-open">{p.number}</button>{p.title ? <span className={wrap}>{p.title}</span> : null}</span>
      case 'project': return projectCell(p.projectId)
      case 'entity': return entityCell(entityOf?.(p))
      case 'vendor': return <span className={`${money.text} ${fin.wrapLine}`}>{vendor(p.vendorId)}</span>
      case 'amount': { const sub = amountSub(p); return <span className={money.stack}><span className={money.num}>{money2(p.totalMinor)}</span>{sub ? <span className={wrap}>{sub}</span> : null}</span> }
      case 'paid': return p.paidMinor ? <span className={money.stack}><span className={money.num}>{money2(p.paidMinor)}</span>{owedSub(p)}</span>
        : p.overdueMinor ? <span className={money.stack}><span className={money.none}>—</span>{owedSub(p)}</span> : <span className={money.none}>—</span>
      case 'status': { const s = statusSub(p); return <span className={money.tagStack}>{tagOf(PO_STATE_LABEL[p.state], PO_STATE_TONE[p.state], waitsOf(p.state==='awaiting', next(p)))}{s ? <span className={wrap} data-tone={p.state === 'declined' ? 'alert' : undefined}>{keepNumbersWhole(s)}</span> : null}</span> }
      case 'next': return nextCell(next(p), <RowMenu label={`More actions for ${p.number}`} title={p.number} items={menu(p)} />)
      default: return null
    }
  }
  const attrs = (p: PoView) => ({ 'data-po': p.id, 'data-focus': focus === p.id ? '' : undefined })
  const phone = useMediaQuery(MOBILE)
  const form = useMoneyForm()
  if (phone) {
    const where = (p: PoView) => (studio ? projectLines(projectOf?.(p.projectId) ?? (projectName ? { number: '', name: projectName(p.projectId), client: null } : null)).first : null)
    return <FinanceCards divider={divider} title={title} testId="costs-pos" rows={pos} rowKey={(p) => p.id} actions={actions} help={help} empty={empty} rowAttrs={attrs}
                         card={(p) => {
                           const s = statusSub(p)
                           return {
                             title: p.number, open: () => open(p), openTestId: 'po-open', sub: p.title || null, amount: money2(p.totalMinor),
                             line: cardLine(vendor(p.vendorId), where(p), entityOf?.(p), amountSub(p), p.paidMinor ? `${money2(p.paidMinor)} paid` : null,
                               p.paidMinor || p.overdueMinor ? <span key="o" className={p.overdueMinor && !p.billIds.length ? fin.late : undefined}>{keepNumbersWhole(owedWords(p))}</span> : null),
                             status: <>{tagOf(PO_STATE_LABEL[p.state], PO_STATE_TONE[p.state], waitsOf(p.state==='awaiting', next(p)))}{s ? <span className={p.state === 'declined' ? fin.late : undefined}>{keepNumbersWhole(s)}</span> : null}</>,
                             next: next(p), menu: <RowMenu label={`More actions for ${p.number}`} title={p.number} items={menu(p)} />,
                           }
                         }} />
  }
  const T = tabletSet(table, defs, form.tablet, TABLET)
  return <div className={`${money.contents} ${fin.endFrozen}`}><CreditsTable table={T.table} title={title} testId="costs-pos" defs={form.tablet ? fitNext(T.defs) : defs} rows={pos} rowKey={(p) => p.id} cell={cell} actions={actions} help={help} empty={empty} rowAttrs={attrs} divider={divider} /></div>
}

/* ── Supplier bills ──────────────────────────────────────────────────────────────────────────────────────────────────────────── */

export function BillTable({ bills, vendors, pos, projectName, projectOf, studio, open, next, menu, focus, empty, actions, title = 'Supplier bills', help, table, entityOf, checkWords, now, divider = null }: {
  bills: BillView[]; vendors: VendorRecord[]; pos: PoView[]; projectName?: (id: string | null) => string; studio: boolean
  /** (the calm UI build, 5-26) the project's facts for the one Project cell */ projectOf?: (id: string | null) => ProjectFacts | null
  open: (b: BillView) => void; next: (b: BillView) => Next; menu: (b: BillView) => RowAction[]
  focus: string | null; empty: ReactNode; actions?: ReactNode; title?: string; help?: ReactNode; table: string
  /** (parity map, MO-079) the row's issuing entity — given only with two or more */ entityOf?: (b: BillView) => string | null
  /** (UAT round 4, rows 561 · 361) its check in words, under its status — "Waiting on Germaine’s check" · "Checked by Germaine" */ checkWords?: (b: BillView) => string | null
  /** (round 15, call 21) the host's clock — Issued and Due without this year's year */ now?: number
  /** (round 19, ST-05 — REG-8330) the quiet divider before the closed records (`openFirst`) */ divider?: ListDivider | null
}) {
  const day = dayOf(now)
  const defs: TableColumnDef[] = [
    { key: 'bill', label: 'Bill', track: 'minmax(220px, 220fr)', locked: true },
    ...(studio ? [{ key: 'project', label: 'Project', track: 'minmax(190px, 190fr)' }] : []),
    ...(entityOf ? [ENTITY_COL] : []),
    { key: 'po', label: 'PO', track: 'minmax(150px, 150fr)', tabletHidden: true },   /* (the calm UI build, 5-25) a floor that holds "PO-2026-001" — the number itself was cut */
    { key: 'issued', label: 'Issued', track: 'minmax(110px, 110fr)', tabletHidden: true },
    { key: 'due', label: 'Due', track: 'minmax(120px, 120fr)' },
    { key: 'amount', label: 'Amount', track: 'minmax(130px, 130fr)' },
    { key: 'status', label: 'Status', track: 'minmax(178px, 178fr)' },   // (Cut 9 2026-11-07, f1 — REG-5373) "Waiting for approval" whole: 16 · the pill 138 · 24 (it ran 4 past a 150 cell, and a bill with a check's words squeezed it inside its words)
    { key: 'next', label: 'Next step', track: 'minmax(150px, 150fr)' },
  ]
  const vendor = (id: string) => vendors.find((v) => v.id === id)?.name ?? 'Vendor'
  const poNumber = (b: BillView) => (b.poId ? pos.find((p) => p.id === b.poId)?.number ?? '—' : null)
  const cell = (b: BillView, key: string): ReactNode => {
    switch (key) {
      case 'bill': return <span className={money.stack}><button type="button" className={`${recordLink} ${fin.wrapLine}`} onClick={() => open(b)} data-testid="bill-open">{vendor(b.vendorId)}</button><span className={wrap}>{keepNumbersWhole(b.reference)}{b.docId ? ' · with its file' : ''}</span></span>
      case 'project': return projectOf ? <ProjectCell project={projectOf(b.projectId)} /> : <span className={`${money.text} ${fin.wrapLine}`}>{projectName?.(b.projectId) ?? ''}</span>
      case 'entity': return entityCell(entityOf?.(b))
      case 'po': return b.poId ? <span className={money.text}>{keepNumbersWhole(poNumber(b) ?? '—')}</span> : <span className={money.none}>On its own</span>
      case 'issued': return <span className={money.num}>{day(b.issuedOn)}</span>
      case 'due': return <span className={money.stack}><span className={money.num}>{day(b.dueOn)}</span>{b.overdueMinor ? <span className={wrap} data-tone="alert">{money2(b.overdueMinor)} overdue</span> : null}</span>
      case 'amount': return <span className={money.stack}><span className={money.num}>{money2(b.totalMinor)}</span>{b.paidMinor && b.balanceMinor ? <span className={wrap}>{money2(b.balanceMinor)} to pay</span> : null}</span>
      case 'status': { const w = checkWords?.(b)   // (UAT round 4, row 561) on whom its check waits
        return w ? <span className={money.tagStack}>{tagOf(BILL_STATE_LABEL[b.state], BILL_STATE_TONE[b.state], waitsOf(b.state==='awaiting', next(b)))}<span className={wrap} data-testid="bill-check-words">{w}</span></span> : tagOf(BILL_STATE_LABEL[b.state], BILL_STATE_TONE[b.state], waitsOf(b.state==='awaiting', next(b))) }
      case 'next': return nextCell(next(b), <RowMenu label={`More actions for bill ${b.reference}`} title={`Bill ${b.reference}`} items={menu(b)} />)
      default: return null
    }
  }
  const attrs = (b: BillView) => ({ 'data-bill': b.id, 'data-focus': focus === b.id ? '' : undefined })
  const phone = useMediaQuery(MOBILE)
  const form = useMoneyForm()
  if (phone) {
    return <FinanceCards divider={divider} title={title} testId="costs-bills" rows={bills} rowKey={(b) => b.id} actions={actions} help={help} empty={empty} rowAttrs={attrs}
                         card={(b) => ({
                           title: vendor(b.vendorId), open: () => open(b), openTestId: 'bill-open', sub: keepNumbersWhole(`${b.reference}${poNumber(b) ? ` · ${poNumber(b)}` : ' · on its own'}${b.docId ? ' · with its file' : ''}`),
                           amount: money2(b.totalMinor),
                           /* (the restore 2026-10-31 — R-278) the day the bill was issued, as the row's Issued column says it */
                           line: cardLine(studio ? projectLines(projectOf?.(b.projectId) ?? (b.projectId ? { number: '', name: projectName?.(b.projectId) ?? '', client: null } : null)).first : null, entityOf?.(b),
                             b.issuedOn ? `issued ${day(b.issuedOn)}` : null,
                             b.dueOn ? <span key="d" className={b.overdueMinor ? fin.late : undefined}>{`due ${day(b.dueOn)}${b.overdueMinor ? ` · ${money2(b.overdueMinor)} overdue` : ''}`}</span> : null,
                             b.paidMinor && b.balanceMinor ? `${money2(b.balanceMinor)} to pay` : null),
                           status: <>{tagOf(BILL_STATE_LABEL[b.state], BILL_STATE_TONE[b.state], waitsOf(b.state==='awaiting', next(b)))}{checkWords?.(b) ? <span data-testid="bill-check-words">{checkWords(b)}</span> : null}</>,   // (UAT round 4, row 561)
                           next: next(b), menu: <RowMenu label={`More actions for bill ${b.reference}`} title={`Bill ${b.reference}`} items={menu(b)} />,
                         })} />
  }
  const T = tabletSet(table, defs, form.tablet, TABLET)
  return <div className={`${money.contents} ${fin.endFrozen}`}><CreditsTable table={T.table} title={title} testId="costs-bills" defs={form.tablet ? fitNext(T.defs) : defs} rows={bills} rowKey={(b) => b.id} cell={cell} actions={actions} help={help} empty={empty} rowAttrs={attrs} divider={divider} /></div>
}

/* ── Expenses ────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

export function ExpenseTable({ expenses, people, projectName, projectOf, studio, open, next, menu, focus, empty, actions, title = 'Expenses', help, table, entityOf, now, divider = null }: {
  expenses: ExpenseView[]; people: { id: string; name: string }[]; projectName?: (id: string | null) => string; studio: boolean
  /** (the calm UI build, 5-26) the project's facts for the one Project cell */ projectOf?: (id: string | null) => ProjectFacts | null
  open: (e: ExpenseView) => void; next: (e: ExpenseView) => Next; menu: (e: ExpenseView) => RowAction[]
  focus: string | null; empty: ReactNode; actions?: ReactNode; title?: string; help?: ReactNode; table: string
  /** (parity map, MO-079 · MO-058) the row's issuing entity — given only with two or more */ entityOf?: (e: ExpenseView) => string | null
  /** (round 15, call 21) the host's clock — Paid on without this year's year */ now?: number
  /** (round 19, ST-05 — REG-8330) the quiet divider before the closed records (`openFirst`) */ divider?: ListDivider | null
}) {
  const day = dayOf(now)
  const defs: TableColumnDef[] = [
    { key: 'expense', label: 'Expense', track: 'minmax(240px, 240fr)', locked: true },
    ...(studio ? [{ key: 'project', label: 'Project', track: 'minmax(190px, 190fr)' }] : []),
    ...(entityOf ? [ENTITY_COL] : []),
    { key: 'paidOn', label: 'Paid on', track: 'minmax(110px, 110fr)', tabletHidden: true },
    { key: 'amount', label: 'Amount', track: 'minmax(130px, 130fr)' },
    { key: 'who', label: 'Who paid', track: 'minmax(170px, 170fr)', tabletHidden: true },
    { key: 'status', label: 'Status', track: 'minmax(200px, 200fr)' },
    { key: 'next', label: 'Next step', track: 'minmax(150px, 150fr)' },
  ]
  const name = (id: string | null) => (id ? people.find((p) => p.id === id)?.name ?? 'Someone' : 'Someone')
  const categoryLine = (e: ExpenseView): ReactNode => <>{e.category}{e.series?.live && e.series.every ? <span data-testid="expense-repeat-words">{` · ${repeatLabel(e.series.every)}`}</span> : null}{e.receipts.length ? ` · ${e.receipts.length} receipt${e.receipts.length === 1 ? '' : 's'}` : ''}</>
  /* (the calm UI build 2026-10-27, W-543) an expense its repeat logged says how often — "Repeats every month", never "Logged by its repeat" */
  const loggedBy = (e: ExpenseView) => (e.paidBy === 'member' ? 'A claim' : e.repeatOf ? (e.series?.every ? `Repeats ${repeatWords(e.series.every)}` : 'A repeating expense') : `Logged by ${name(e.createdBy)}`)
  const statusWords = (e: ExpenseView) => (e.state === 'sent_back' && e.reviewNote ? `“${e.reviewNote}”` : e.state === 'pending' ? 'An Owner or an Admin approves it' : null)
  const cell = (e: ExpenseView, key: string): ReactNode => {
    switch (key) {
      /* (pending modules S06) an expense of a live repeat says how often — the first one and every one it logged */
      case 'expense': return <span className={money.stack}><button type="button" className={`${recordLink} ${fin.wrapLine}`} onClick={() => open(e)} data-testid="expense-open">{e.description}</button><span className={wrap}>{categoryLine(e)}</span></span>
      case 'project': return projectOf ? <ProjectCell project={projectOf(e.projectId)} /> : <span className={`${money.text} ${fin.wrapLine}`}>{projectName?.(e.projectId) ?? ''}</span>
      case 'entity': return entityCell(entityOf?.(e))
      case 'paidOn': return <span className={money.num}>{day(e.spentOn)}</span>
      case 'amount': return <span className={money.stack}><span className={money.num}>{money2(e.amountMinor)}</span>{e.gstMinor ? <span className={wrap}>incl. {money2(e.gstMinor)} GST</span> : null}</span>
      case 'who': return <span className={money.stack}><span className={money.text}>{e.paidBy === 'member' ? name(e.claimantId) : 'The studio'}</span><span className={wrap}>{loggedBy(e)}</span></span>
      case 'status': { const s = statusWords(e)
        return <span className={money.tagStack}>{tagOf(EXPENSE_STATE_LABEL[e.state], EXPENSE_STATE_TONE[e.state], waitsOf(e.state==='pending', next(e)))}{s ? <span className={wrap}>{s}</span> : null}</span> }
      case 'next': return nextCell(next(e), <RowMenu label={`More actions for ${e.description}`} title={e.description} items={menu(e)} />)
      default: return null
    }
  }
  const attrs = (e: ExpenseView) => ({ 'data-expense': e.id, 'data-focus': focus === e.id ? '' : undefined })
  const phone = useMediaQuery(MOBILE)
  const form = useMoneyForm()
  if (phone) {
    return <FinanceCards divider={divider} title={title} testId="costs-expenses" rows={expenses} rowKey={(e) => e.id} actions={actions} help={help} empty={empty} rowAttrs={attrs}
                         card={(e) => {
                           const s = statusWords(e)
                           return {
                             title: e.description, open: () => open(e), openTestId: 'expense-open', sub: categoryLine(e), amount: money2(e.amountMinor),
                             line: cardLine(studio ? projectLines(projectOf?.(e.projectId) ?? (e.projectId ? { number: '', name: projectName?.(e.projectId) ?? '', client: null } : null)).first : null, entityOf?.(e),
                               `${e.paidBy === 'member' ? name(e.claimantId) : 'The studio'} · ${day(e.spentOn)}`, loggedBy(e)),
                             status: <>{tagOf(EXPENSE_STATE_LABEL[e.state], EXPENSE_STATE_TONE[e.state], waitsOf(e.state==='pending', next(e)))}{s ? <span>{s}</span> : null}</>,
                             next: next(e), menu: <RowMenu label={`More actions for ${e.description}`} title={e.description} items={menu(e)} />,
                           }
                         }} />
  }
  const T = tabletSet(table, defs, form.tablet, TABLET)
  return <div className={`${money.contents} ${fin.endFrozen}`}><CreditsTable table={T.table} title={title} testId="costs-expenses" defs={form.tablet ? fitNext(T.defs) : defs} rows={expenses} rowKey={(e) => e.id} cell={cell} actions={actions} help={help} empty={empty} rowAttrs={attrs} divider={divider} /></div>
}

/* ── Payments out (Finance) ──────────────────────────────────────────────────────────────────────────────────────────────────── */

export function PayoutTable({ payouts, label, to, projectName, projectOf, menu, focus, empty, help, table, entityOf, now, divider = null }: {
  payouts: PayoutRecord[]; label: (p: PayoutRecord) => string; to: (p: PayoutRecord) => string; projectName: (id: string | null) => string
  /** (the calm UI build, 5-26) the project's facts for the one Project cell */ projectOf?: (id: string | null) => ProjectFacts | null
  menu: (p: PayoutRecord) => RowAction[]; focus: string | null; empty: ReactNode; help?: ReactNode; table: string
  /** (parity map, MO-079) the row's issuing entity — given only with two or more */ entityOf?: (p: PayoutRecord) => string | null
  /** (round 15, call 21) the host's clock — Paid on without this year's year */ now?: number
  /** (round 19, ST-05 — REG-8330) the quiet divider before the closed records (`openFirst`) */ divider?: ListDivider | null
}) {
  const day = dayOf(now)
  const defs: TableColumnDef[] = [
    { key: 'to', label: 'Paid to', track: 'minmax(220px, 220fr)', locked: true },
    { key: 'for', label: 'For', track: 'minmax(200px, 200fr)', tabletHidden: true },
    { key: 'project', label: 'Project', track: 'minmax(190px, 190fr)' },
    ...(entityOf ? [ENTITY_COL] : []),
    { key: 'paidOn', label: 'Paid on', track: 'minmax(110px, 110fr)' },
    { key: 'amount', label: 'Amount', track: 'minmax(130px, 130fr)' },
    { key: 'how', label: 'How', track: 'minmax(170px, 170fr)', tabletHidden: true },
    { key: 'next', label: '', track: 'minmax(72px, 72fr)' },
  ]
  const whom = (p: PayoutRecord) => (p.kind === 'claim' ? 'A claim paid back' : p.advance ? 'The advance' : 'A vendor')
  const cell = (p: PayoutRecord, key: string): ReactNode => {
    switch (key) {
      case 'to': return <span className={money.stack}><span className={`${money.name} ${fin.wrapLine}`}>{to(p)}</span><span className={wrap}>{whom(p)}</span></span>
      case 'for': return <span className={`${money.text} ${fin.wrapLine}`}>{keepNumbersWhole(label(p))}</span>   /* (round 15, call 21) "Bill AF-7781 · PO-2026-005" whole */
      case 'project': return projectOf ? <ProjectCell project={projectOf(p.projectId)} /> : <span className={`${money.text} ${fin.wrapLine}`}>{projectName(p.projectId)}</span>
      case 'entity': return entityCell(entityOf?.(p))
      case 'paidOn': return <span className={money.num}>{day(p.paidOn)}</span>
      case 'amount': return <span className={money.stack}><span className={`${money.num}${p.reversedAt ? ` ${money.void}` : ''}`}>{money2(p.amountMinor)}</span>{p.reversedAt ? <span className={wrap} data-tone="alert">Reversed{p.reverseReason ? ` — “${p.reverseReason}”` : ''}</span> : null}</span>
      case 'how': return <span className={money.stack}><span className={money.text}>{methodLabel(p.method)}</span>{p.reference ? <span className={money.sub}>{keepNumbersWhole(p.reference)}</span> : null}</span>
      case 'next': return <span className={money.rowActions}><RowMenu label={`More actions for the payment to ${to(p)}`} title="Payment" items={menu(p)} /></span>
      default: return null
    }
  }
  const attrs = (p: PayoutRecord) => ({ 'data-payout': p.id, 'data-focus': focus === p.id ? '' : undefined })
  /* (the calm UI build 2026-10-27, §2 · W-305) the studio's own payments list is "Payments made" — its chip says the same */
  const phone = useMediaQuery(MOBILE)
  const form = useMoneyForm()
  if (phone) {
    return <FinanceCards divider={divider} title="Payments made" testId="costs-payouts" rows={payouts} rowKey={(p) => p.id} help={help} empty={empty} rowAttrs={attrs}
                         card={(p) => ({
                           title: to(p), sub: keepNumbersWhole(`${whom(p)} · ${label(p)}`), amount: money2(p.amountMinor), faint: !!p.reversedAt,
                           line: cardLine(projectLines(projectOf?.(p.projectId) ?? (p.projectId ? { number: '', name: projectName(p.projectId), client: null } : null)).first, entityOf?.(p), day(p.paidOn),
                             `${methodLabel(p.method)}${p.reference ? ` · ${p.reference}` : ''}`),
                           status: p.reversedAt ? <span className={fin.late}>Reversed{p.reverseReason ? ` — “${p.reverseReason}”` : ''}</span> : undefined,
                           menu: <RowMenu label={`More actions for the payment to ${to(p)}`} title="Payment" items={menu(p)} />,
                         })} />
  }
  const T = tabletSet(table, defs, form.tablet, TABLET)
  return <div className={`${money.contents} ${fin.endFrozen}`}><CreditsTable table={T.table} title="Payments made" testId="costs-payouts" defs={form.tablet ? fitNext(T.defs) : defs} rows={payouts} rowKey={(p) => p.id} cell={cell} help={help} empty={empty} rowAttrs={attrs} divider={divider} /></div>
}

/* ── Vendors (Finance) ───────────────────────────────────────────────────────────────────────────────────────────────────────── */

export function VendorTable({ vendors, counts, figures, open, menu, focus, empty, help, table, actions, status = true }: {
  vendors: VendorRecord[]; counts: (id: string) => { pos: number; committed: number; owed: number; overdue: number } | null; figures: boolean
  open: (v: VendorRecord) => void; menu: (v: VendorRecord) => RowAction[]; focus: string | null; empty: ReactNode; help?: ReactNode; table: string; actions?: ReactNode
  /** (the calm UI build 2026-10-27, 5-43) the Status column — left out while the chips already narrow the list to the active vendors */ status?: boolean
}) {
  /* (the calm UI build 2026-10-27, 5-43 · W-317 · W-303) "Purchase orders" (uppercased, "POs" read "POS"), "To pay" (one word for what the studio
     still owes — "Owed" meant the opposite on Client payments) */
  const defs: TableColumnDef[] = [
    { key: 'vendor', label: 'Vendor', track: 'minmax(240px, 240fr)', locked: true },
    { key: 'contact', label: 'Contact', track: 'minmax(190px, 190fr)' },
    { key: 'gst', label: 'GST', track: 'minmax(110px, 110fr)' },
    { key: 'pos', label: 'Purchase orders', track: 'minmax(150px, 150fr)' },
    ...(figures ? [{ key: 'committed', label: 'Committed', track: 'minmax(130px, 130fr)' }, { key: 'owed', label: 'To pay', track: 'minmax(130px, 130fr)' }] : []),
    ...(status ? [{ key: 'status', label: 'Status', track: 'minmax(130px, 130fr)' }] : []),
    { key: 'next', label: '', track: 'minmax(72px, 72fr)' },
  ]
  /* (the restore 2026-10-31 — R-279) a contractor's row says it works on site, and the studio's code for it, as it did — the calm UI build (5-43 ·
     W-316) had left only "… · Contractor" and moved the rest to the vendor's panel, which keeps it too */
  /* (UAT round 4, rows 409 · 383) the studio's own code says it is one — "code 7:1:2:3", never the bare numbers */
  const what = (v: VendorRecord) => (v.contractor ? `${v.contractor.trades.join(' · ') || 'No trade set'} · works on site${v.contractor.code ? ` · ${codeWords(v.contractor.code)}` : ''}` : v.trade ?? 'No trade set')
  const stateTag = (v: VendorRecord) => (v.mergedInto ? tagOf('Merged', 'default') : v.isActive ? tagOf('Active', 'green') : tagOf('Inactive', 'default'))
  const cell = (v: VendorRecord, key: string): ReactNode => {
    const c = counts(v.id)
    switch (key) {
      case 'vendor': return <span className={money.stack}><button type="button" className={`${recordLink} ${fin.wrapLine}`} onClick={() => open(v)} data-testid="vendor-open">{v.name}</button><span className={wrap}>{what(v)}</span></span>
      case 'contact': return <span className={money.stack}><span className={money.text}>{v.contactName ?? '—'}</span>{v.phone ? <span className={money.sub}>{phoneLocal(v.phone)}</span> : null}</span>
      case 'gst': return v.chargesGst ? <span className={money.text}>Charges GST</span> : <span className={money.none}>—</span>
      case 'pos': return <span className={money.num}>{c?.pos ?? 0}</span>
      case 'committed': return c?.committed ? <span className={money.num}>{money2(c.committed)}</span> : <span className={money.none}>—</span>
      case 'owed': return c?.owed ? <span className={money.stack}><span className={money.num}>{money2(c.owed)}</span>{c.overdue ? <span className={wrap} data-tone="alert">{money2(c.overdue)} overdue</span> : null}</span> : <span className={money.none}>—</span>
      case 'status': return stateTag(v)
      case 'next': return <span className={money.rowActions}><RowMenu label={`More actions for ${v.name}`} title={v.name} items={menu(v)} /></span>
      default: return null
    }
  }
  const attrs = (v: VendorRecord) => ({ 'data-vendor': v.id, 'data-focus': focus === v.id ? '' : undefined })
  /* (UAT round 4, row 409 — Urban Home: "clarify the … calculation logic on the Vendors screen") what Committed and To pay count, on their heads */
  const tips = figures ? { committed: <InfoTip size={24} label="What Committed counts" text={VENDOR_COMMITTED_TIP} testId="vendor-committed-tip" />, owed: <InfoTip size={24} label="What To pay counts" text={VENDOR_TO_PAY_TIP} testId="vendor-to-pay-tip" /> } : undefined
  const phone = useMediaQuery(MOBILE)
  if (phone) {
    /* a phone has no heads: the two figures' words ride one InfoTip at the list's head (the card's line says "S$… committed", its amount is to pay) */
    const phoneTip = figures ? <InfoTip label="What the figures count" text={`${VENDOR_COMMITTED_TIP} ${VENDOR_TO_PAY_TIP}`} testId="vendor-figures-tip" /> : null
    return <FinanceCards title="Vendors" testId="costs-vendors" rows={vendors} rowKey={(v) => v.id} help={help} empty={empty} actions={<>{phoneTip}{actions}</>} rowAttrs={attrs}
                         card={(v) => {
                           const c = counts(v.id)
                           return {
                             title: v.name, open: () => open(v), openTestId: 'vendor-open', sub: what(v),
                             amount: figures && c?.owed ? money2(c.owed) : undefined,
                             line: cardLine(v.contactName, v.phone ? phoneLocal(v.phone) : null, v.chargesGst ? 'Charges GST' : null, c?.pos ? `${c.pos} purchase order${c.pos === 1 ? '' : 's'}` : null,
                               figures && c?.committed ? `${money2(c.committed)} committed` : null, figures && c?.overdue ? <span key="o" className={fin.late}>{`${money2(c.overdue)} overdue`}</span> : null),
                             status: status || v.mergedInto || !v.isActive ? stateTag(v) : undefined,
                             menu: <RowMenu label={`More actions for ${v.name}`} title={v.name} items={menu(v)} />,
                           }
                         }} />
  }
  return <CreditsTable table={table} title="Vendors" testId="costs-vendors" defs={defs} rows={vendors} rowKey={(v) => v.id} cell={cell} help={help} empty={empty} actions={actions} rowAttrs={attrs} headTips={tips} />
}
/* region FN — (UAT round 4, rows 409 · 383 · 455) the Vendors screen's figures and chips in words — what `costsOf` counts (lib/finance/costs.ts:
   `byVendor`), said where the figure stands. Invented copy. */
export const VENDOR_COMMITTED_TIP = 'Committed: what the studio has agreed to pay this vendor, with GST — purchase orders from the day they’re sent (their bills’ total when the bills come to more; a PO closed short, what was paid), supplier bills on no PO once they can be paid, and approved expenses bought from them. Drafts, POs waiting for approval and cancelled ones count for nothing.'
export const VENDOR_TO_PAY_TIP = 'To pay: what the studio still owes them, with GST — committed less what was paid: the open purchase orders’ balances and the supplier bills on no PO not paid in full. A bill waiting for an Owner’s or an Admin’s OK counts once it’s approved; the red part is past its due day.'
export const VENDOR_CHIPS_TIP = 'Active: the vendors you use. Contractors: the ones who work on site, with their trades — a vendor marked “Works on site”; they’re active vendors too, so they show under both. Inactive: the ones you don’t use any more — their records stay. All: every vendor.'
/** (row 383) A vendor's code, said as one: "code 7:1:2:3" — the studio's own short name for them, set on the vendor. */
export const codeWords = (code: string) => `code ${code}`
/* end FN */
