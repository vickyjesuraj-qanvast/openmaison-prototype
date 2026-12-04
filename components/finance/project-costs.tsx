'use client'

import { useState, type ReactNode } from 'react'
import { repeatLabel } from '@/lib/finance/repeats'   // (pending modules S06) a repeat says how often
import { Button } from '@/components/ds'
import { ShowPill } from '@/components/projects/overview/show-pill'   // (the consistency round 2026-11-25, R9)
import { CreditsTable } from '@/components/company/plan/credits-table'
import type { TableColumnDef } from '@/components/om/table-columns'
import { displayDateNear, moneyCard as moneyCardSpaced, possessive } from '@/lib/format'
/** (the consistency round 2026-11-25, R3) the record cards' shape with a no-break space — a figure never splits across two lines */
const moneyCard = (minor: number) => moneyCardSpaced(minor).replace(' ', '\u00a0')
import type { BillView, ExpenseView, PoView } from '@/lib/finance/costs'
import { BILL_STATE_LABEL, BILL_STATE_TONE, EXPENSE_STATE_LABEL, EXPENSE_STATE_TONE, PO_STATE_LABEL, PO_STATE_TONE } from '@/lib/finance/model'
import type { ProjectCostsData } from '@/lib/finance/queries'
import { RowMenu, poStatusWords, recordLink, tagOf, verbFirst, waitsOf, type Next, type RowAction } from './cost-tables'
import { FinanceCards, cardLine, type FinanceCard } from './finance-cards'
import { fitNext, tabletSet, useMoneyForm } from './money-form'
import fin from './finance.module.css'
import { useCosts } from './use-costs'
import { WhereCostsGo } from './where-costs-go'
import money from '@/components/projects/money/money.module.css'

/**
 * (gaps build F1 — F1-Q1 · Q2 · Q13) The project's Money tab, its money out: **Costs** — what the project costs the studio, beside what comes in.
 * Every figure is `costsOf`'s (lib/finance/costs.ts). `?open=<id>` lands on a PO, a bill or an expense (the bell, Activity, the search).
 * (simplify S-07 · P3 §6.2 Region 5) ONE list in one grammar with Billing: POs, bills not on a PO and expenses, newest first, a **Kind** column
 * and a Kind filter (All · Purchase orders · Bills · Expenses); a bill on a PO is its PO's money — the PO row's sub-line, never a second row.
 * Pressing a row opens today's `CostPanel` (use-costs.tsx, unchanged). The New cost ▾ moved into the tab's one New ▾ (its Costs group); the
 * three cost tiles became the To pay tile; the four cost bands became Needs you rows (lib/projects/money-needs.ts). Empty: one line with its
 * three ways in (REG-735). The tab owns the orchestrator (`useProjectCosts`) so New ▾, Needs you and `?open=…&do=` reach the same steps.
 */
export function useProjectCosts(data: ProjectCostsData) {
  const c = useCosts({ summary: data.summary, vendors: data.vendors, projects: [data.project], fixed: { project: data.project, context: data.context }, rules: data.rules, viewer: data.viewer, people: data.people, trades: data.trades, gstRate: data.context.gstRate, now: data.now, studio: data.studio, entities: data.entities, categories: data.categories })
  const locked = data.project.locked
  const can = { po: data.viewer.prepares && !locked, bill: data.viewer.recordsBill, expense: data.viewer.logs, /** (parity map, MO-098) a PO made elsewhere — Accounting too */ external: data.viewer.records && !locked }
  /** (Q-10) Order from the quote — only with a signed quote whose lines carry a cost */
  /* (pending modules S41b-1) it prices each Draft at the quote's costs — never offered to a member who doesn't see costs (they raise a PO and
     Add from the quote, entering the vendor's prices); the server refuses it to them too */
  const fromQuote = can.po && data.context.quoteLines.length > 0 && data.viewer.costs !== false
  return { c, data, summary: data.summary, can, fromQuote }
}

type Kind = 'all' | 'po' | 'bill' | 'expense'
type Row = { kind: 'po'; id: string; at: number; p: PoView } | { kind: 'bill'; id: string; at: number; b: BillView } | { kind: 'expense'; id: string; at: number; e: ExpenseView }
const DEFS: readonly TableColumnDef[] = [
  { key: 'what', label: 'What', track: 'minmax(220px, 260fr)', locked: true },
  { key: 'kind', label: 'Kind', track: 'minmax(96px, 100fr)', tabletHidden: true },
  { key: 'amount', label: 'Amount', track: 'minmax(130px, 140fr)' },
  { key: 'paid', label: 'Paid', track: 'minmax(130px, 150fr)', tabletHidden: true },
  { key: 'status', label: 'Status', track: 'minmax(178px, 200fr)' },   // (Cut 9 2026-11-07, f1 — REG-5375) "Waiting for approval" whole at the floor: 16 · the pill 138 · 24
  { key: 'next', label: 'Next step', track: 'minmax(160px, 170fr)' },
]
/* (Projects on the move 2026-11-02, P-18 — PM-27) a touch tablet's set: What · Amount · Status, the verb and ⋮ frozen right (the list ran 906 wide
   in a 570 frame at 768) */
const TABLET = { what: 'minmax(180px, 260fr)', amount: 'minmax(112px, 140fr)', status: 'minmax(162px, 200fr)', next: 'minmax(160px, 170fr)' }
const KINDS = [{ value: 'all', label: 'All' }, { value: 'po', label: 'Purchase orders' }, { value: 'bill', label: 'Bills' }, { value: 'expense', label: 'Expenses' }]
/* (the consistency round 2026-11-25, R1) a day without this year's year, on the record's clock */
const dayAt = (now: number) => (ms: number | null | undefined) => (ms ? displayDateNear(new Date(ms), now) : '—')
/* (the calm UI build 2026-10-27 — 5-12 · 5-25 · T-08) Finance's one grammar here too: the record's name in the page's ink, the facts wrap instead of
   "…", an empty cell is "—" */
const wrap = `${money.sub} ${fin.wrapLine}`

/** (S-07) The Costs list — the tab's second list, under Billing at a desk; one of the two behind the phone's switch (Q-06). */
export function CostsSection({ h, onOrder, listed = new Set<string>() }: { h: ReturnType<typeof useProjectCosts>; onOrder: () => void
  /** (the consistency round 2026-11-25, A1-05) the records Needs your attention lists — their row rests its verb at the top of its ⋮ */
  listed?: ReadonlySet<string> }) {
  const { c, summary: s, can, data } = h
  const day = dayAt(data.now)
  const [kind, setKind] = useState<Kind>('all')
  const { cards, tablet } = useMoneyForm()   // (Projects on the move 2026-11-02, P-16 · P-18)
  const vendor = (id: string | null) => c.vendorOf(id)?.name ?? 'Vendor'
  const byNew = (a: Row, z: Row) => z.at - a.at
  const all: Row[] = [
    ...s.pos.map((p): Row => ({ kind: 'po', id: p.id, at: p.createdAt, p })),
    ...s.bills.filter((b) => !b.poId).map((b): Row => ({ kind: 'bill', id: b.id, at: b.createdAt, b })),
    ...s.expenses.map((e): Row => ({ kind: 'expense', id: e.id, at: e.createdAt, e })),
  ].sort(byNew)
  /* the Bills filter lists every bill — a bill on a PO too (with All it is its PO's sub-line, never a second row) */
  const rows = kind === 'all' ? all : kind === 'bill' ? s.bills.map((b): Row => ({ kind: 'bill', id: b.id, at: b.createdAt, b })).sort(byNew) : all.filter((r) => r.kind === kind)
  /** A PO's sub-line: its bills, each opening its own panel (its file, Edit, Pay, Remove), else its title. */
  const poSub = (p: PoView): ReactNode => {
    const bills = p.billIds.map((id) => s.bills.find((b) => b.id === id)).filter((b): b is BillView => !!b)
    if (bills.length) return <>{bills.map((b, k) => <span key={b.id}>{k ? ' · ' : ''}<button type="button" className={money.inlineLink} onClick={() => c.openBill(b)} data-testid="bill-open">Bill {b.reference} · {moneyCard(b.totalMinor)}{b.docId ? ' · with its file' : ''}</button></span>)}</>
    return p.title
  }
  /* (parity map, MO-038 · MO-094) one set of words with Finance's lists — a PO made elsewhere and an overdue delivery say so */
  const poStatus = (p: PoView) => poStatusWords(p, day)
  /* (the consistency round 2026-11-25, A1-05 · A4-04) a row Needs your attention lists keeps its status; its verb is the Needs row's — here, the ⋮'s first */
  /* a PO whose bill Needs your attention lists (its Pay is the bill's) rests its verb as the bill's own row does */
  const poListed = (p: PoView) => listed.has(p.id) || p.billIds.some((id) => listed.has(id))
  const nextCell = (next: Next, menu: RowAction[], label: string, title: string, isListed: boolean) => {
    const rests = !!next && isListed
    return (
      <span className={money.rowActions}>
        {next && !rests ? <Button appearance="text" onPress={next.run} data-testid={next.testId}>{next.label}</Button> : null}
        <RowMenu label={label} title={title} items={rests && next ? verbFirst({ label: next.label, run: next.run, testId: next.testId }, menu) : menu} />
      </span>
    )
  }
  const paidCell = (paid: number, overdue: number, balance: number) => (paid
    ? <span className={money.stack}><span className={money.num}>{moneyCard(paid)}</span><span className={money.sub} data-tone={overdue ? 'alert' : undefined}>{overdue ? `${moneyCard(overdue)} overdue` : balance ? `${moneyCard(balance)} to pay` : 'Nothing to pay'}</span></span>
    : overdue ? <span className={money.stack}><span className={money.none}>—</span><span className={money.sub} data-tone="alert">{moneyCard(overdue)} overdue</span></span> : <span className={money.none}>—</span>)
  const cell = (r: Row, key: string): ReactNode => {
    if (r.kind === 'po') {
      const p = r.p
      switch (key) {
        /* (the Projects polish 2026-11-26 — REG-6783) the PO's number never breaks at its hyphens ("PO-" / "2026-008") — the name wraps before it */
        case 'what': { const sub = poSub(p); return <span className={money.stack}><button type="button" className={`${recordLink} ${fin.wrapLine}`} onClick={() => c.openPo(p)} data-testid="po-open">{vendor(p.vendorId)} · <span className={money.nowrap}>{p.number}</span></button>{sub ? <span className={wrap}>{sub}</span> : null}</span> }
        case 'kind': return <span className={money.text}>PO</span>
        case 'amount': return <span className={money.stack}><span className={money.num}>{moneyCard(p.totalMinor)}</span>{p.advanceMinor ? <span className={wrap}>{moneyCard(p.advanceMinor)} advance</span> : p.gstMinor ? <span className={wrap}>incl. {moneyCard(p.gstMinor)} GST</span> : null}</span>
        case 'paid': return paidCell(p.paidMinor, p.overdueMinor, p.balanceMinor)
        case 'status': { const sub = poStatus(p); return <span className={money.tagStack}>{tagOf(PO_STATE_LABEL[p.state], PO_STATE_TONE[p.state], waitsOf(p.state === 'awaiting', c.poNext(p)))}{sub ? <span className={wrap} data-tone={p.state === 'declined' ? 'alert' : undefined}>{sub}</span> : null}</span> }
        case 'next': return nextCell(c.poNext(p), c.poMenu(p), `More actions for ${p.number}`, p.number, poListed(p))
        default: return null
      }
    }
    if (r.kind === 'bill') {
      const b = r.b
      switch (key) {
        case 'what': return <span className={money.stack}><button type="button" className={`${recordLink} ${fin.wrapLine}`} onClick={() => c.openBill(b)} data-testid="bill-open">{vendor(b.vendorId)}</button><span className={wrap}>Bill {b.reference}{b.poId ? ` · on ${s.pos.find((p) => p.id === b.poId)?.number ?? 'its PO'}` : ''}{b.docId ? ' · with its file' : ''}</span></span>
        case 'kind': return <span className={money.text}>Bill</span>
        case 'amount': return <span className={money.stack}><span className={money.num}>{moneyCard(b.totalMinor)}</span><span className={wrap}>Due {day(b.dueOn)}</span></span>
        case 'paid': return paidCell(b.paidMinor, b.overdueMinor, b.balanceMinor)
        case 'status': { const w = c.checkWords(b)   // (UAT round 4, row 561) on whom its check waits
          return w ? <span className={money.tagStack}>{tagOf(BILL_STATE_LABEL[b.state], BILL_STATE_TONE[b.state], waitsOf(b.state === 'awaiting', c.billNext(b)))}<span className={wrap} data-testid="bill-check-words">{w}</span></span> : tagOf(BILL_STATE_LABEL[b.state], BILL_STATE_TONE[b.state], waitsOf(b.state === 'awaiting', c.billNext(b))) }
        case 'next': return nextCell(c.billNext(b), c.billMenu(b), `More actions for bill ${b.reference}`, `Bill ${b.reference}`, listed.has(b.id))
        default: return null
      }
    }
    const e = r.e
    switch (key) {
      case 'what': return <span className={money.stack}><button type="button" className={`${recordLink} ${fin.wrapLine}`} onClick={() => c.openExpense(e)} data-testid="expense-open">{e.description}</button><span className={wrap}>{e.category}{e.series?.live && e.series.every ? <span data-testid="expense-repeat-words">{` · ${repeatLabel(e.series.every)}`}</span> : null}{e.paidBy === 'member' ? ` · ${possessive(c.personName(e.claimantId))} claim` : ''}{e.receipts.length ? ` · ${e.receipts.length} receipt${e.receipts.length === 1 ? '' : 's'}` : ''}</span></span>
      case 'kind': return <span className={money.text}>Expense</span>
      case 'amount': return <span className={money.stack}><span className={money.num}>{moneyCard(e.amountMinor)}</span><span className={wrap}>{day(e.spentOn)}{e.gstMinor ? ` · incl. ${moneyCard(e.gstMinor)} GST` : ''}</span></span>
      case 'paid': return e.paidBy === 'member' ? paidCell(e.paidBackMinor, 0, e.owedMinor) : <span className={money.stack}><span className={money.text}>The studio</span><span className={money.sub}>Logged by {c.personName(e.createdBy)}</span></span>
      case 'status': { const sub = e.state === 'sent_back' && e.reviewNote ? `“${e.reviewNote}”` : e.state === 'pending' ? 'An Owner or an Admin approves it' : null
        return <span className={money.tagStack}>{tagOf(EXPENSE_STATE_LABEL[e.state], EXPENSE_STATE_TONE[e.state], waitsOf(e.state === 'pending', c.expenseNext(e)))}{sub ? <span className={wrap}>{sub}</span> : null}</span> }
      case 'next': return nextCell(c.expenseNext(e), c.expenseMenu(e), `More actions for ${e.description}`, e.description, listed.has(e.id))
      default: return null
    }
  }
  /* (Projects on the move 2026-11-02, P-16 — PM-26) a phone's card: Finance › Costs' cards exactly (cost-tables.tsx — they are the same records):
     the record's name (a tap opens its panel) and its amount, what it is on, its facts, its status with its words, ONE verb and the ⋮; the Kind
     column's word is the name's own (PO-…, "Bill …") — an expense's facts start with it */
  const withVerb = (id: string, next: Next, menu: RowAction[], force = false): RowAction[] => (next && (force || listed.has(id)) ? verbFirst({ label: next.label, run: next.run, testId: next.testId }, menu) : menu)
  const cardOf = (r: Row): FinanceCard => {
    if (r.kind === 'po') {
      const p = r.p
      const owed = p.overdueMinor && p.billIds.length ? `Billed — see ${p.billIds.length === 1 ? 'its bill' : 'its bills'}` : p.overdueMinor ? `${moneyCard(p.overdueMinor)} overdue` : p.balanceMinor ? `${moneyCard(p.balanceMinor)} to pay` : null
      const st = poStatus(p)
      return { title: p.number, open: () => c.openPo(p), openTestId: 'po-open', sub: poSub(p) || undefined, amount: moneyCard(p.totalMinor),
        line: cardLine(vendor(p.vendorId), p.advanceMinor ? `${moneyCard(p.advanceMinor)} advance` : p.gstMinor ? `incl. ${moneyCard(p.gstMinor)} GST` : null, p.paidMinor ? `${moneyCard(p.paidMinor)} paid` : null,
          p.paidMinor || p.overdueMinor ? <span key="o" className={p.overdueMinor && !p.billIds.length ? fin.late : undefined}>{owed}</span> : null),
        status: <>{tagOf(PO_STATE_LABEL[p.state], PO_STATE_TONE[p.state], waitsOf(p.state === 'awaiting', c.poNext(p)))}{st ? <span className={p.state === 'declined' ? fin.late : undefined}>{st}</span> : null}</>,
        next: poListed(p) ? null : c.poNext(p), menu: <RowMenu label={`More actions for ${p.number}`} title={p.number} items={poListed(p) ? withVerb(p.id, c.poNext(p), c.poMenu(p), true) : c.poMenu(p)} /> }
    }
    if (r.kind === 'bill') {
      const b = r.b
      return { title: vendor(b.vendorId), open: () => c.openBill(b), openTestId: 'bill-open', sub: `Bill ${b.reference}${b.poId ? ` · on ${s.pos.find((p) => p.id === b.poId)?.number ?? 'its PO'}` : ''}${b.docId ? ' · with its file' : ''}`, amount: moneyCard(b.totalMinor),
        line: cardLine(`due ${day(b.dueOn)}`, b.paidMinor ? `${moneyCard(b.paidMinor)} paid` : null, b.overdueMinor ? <span key="o" className={fin.late}>{`${moneyCard(b.overdueMinor)} overdue`}</span> : b.paidMinor && b.balanceMinor ? `${moneyCard(b.balanceMinor)} to pay` : null),
        status: <>{tagOf(BILL_STATE_LABEL[b.state], BILL_STATE_TONE[b.state], waitsOf(b.state === 'awaiting', c.billNext(b)))}{c.checkWords(b) ? <span data-testid="bill-check-words">{c.checkWords(b)}</span> : null}</>,   // (UAT round 4, row 561)
        next: listed.has(b.id) ? null : c.billNext(b), menu: <RowMenu label={`More actions for bill ${b.reference}`} title={`Bill ${b.reference}`} items={withVerb(b.id, c.billNext(b), c.billMenu(b))} /> }
    }
    const e = r.e
    const st = e.state === 'sent_back' && e.reviewNote ? `“${e.reviewNote}”` : e.state === 'pending' ? 'An Owner or an Admin approves it' : null
    return { title: e.description, open: () => c.openExpense(e), openTestId: 'expense-open',
      sub: <>{e.category}{e.series?.live && e.series.every ? <span data-testid="expense-repeat-words">{` · ${repeatLabel(e.series.every)}`}</span> : null}{e.paidBy === 'member' ? ` · ${possessive(c.personName(e.claimantId))} claim` : ''}{e.receipts.length ? ` · ${e.receipts.length} receipt${e.receipts.length === 1 ? '' : 's'}` : ''}</>,
      amount: moneyCard(e.amountMinor),
      line: cardLine('Expense', day(e.spentOn), e.gstMinor ? `incl. ${moneyCard(e.gstMinor)} GST` : null,
        e.paidBy === 'member' ? (e.paidBackMinor ? `${moneyCard(e.paidBackMinor)} paid back` : e.owedMinor ? `${moneyCard(e.owedMinor)} to pay` : null) : `the studio paid · logged by ${c.personName(e.createdBy)}`),
      status: <>{tagOf(EXPENSE_STATE_LABEL[e.state], EXPENSE_STATE_TONE[e.state], waitsOf(e.state === 'pending', c.expenseNext(e)))}{st ? <span>{st}</span> : null}</>,
      next: listed.has(e.id) ? null : c.expenseNext(e), menu: <RowMenu label={`More actions for ${e.description}`} title={e.description} items={withVerb(e.id, c.expenseNext(e), c.expenseMenu(e))} /> }
  }
  /* (REG-735) empty: one line, its three ways in — (the consistency round 2026-11-25, R7) on a record page the first outlined primary: the page's one
     filled button stays the header's */
  const ways = [
    ...(h.fromQuote ? [{ label: 'Order from the quote', run: onOrder, testId: 'costs-empty-order' }] : can.po ? [{ label: 'Raise a purchase order', run: () => c.newPo(), testId: 'costs-empty-po' }] : []),
    ...(can.bill ? [{ label: 'Record a bill', run: () => c.newBill(), testId: 'costs-empty-bill' }] : []),
    ...(can.expense ? [{ label: 'Log an expense', run: () => c.newExpense(), testId: 'costs-empty-expense' }] : []),
  ]
  const empty = all.length ? `No ${KINDS.find((k) => k.value === kind)?.label.toLowerCase() ?? 'costs'} on this project.` : (
    <span className={money.emptyLine}>
      <span>No costs yet{ways.length ? ' — order from the quote, record a bill or log an expense.' : ' on this project.'}</span>
      {ways.length ? <span className={money.emptyActions}>{ways.map((w, k) => <Button key={w.label} appearance="outlined" variant={k === 0 ? 'primary' : 'secondary'} onPress={w.run} data-testid={w.testId}>{w.label}</Button>)}</span> : null}
    </span>
  )
  const costsHelp = `What the project costs the studio — purchase orders, bills and the team’s expenses.${data.viewer.seesFigures ? '' : ' The totals are for Owners and Admins.'}${data.rules.poApproval ? ` Over ${moneyCard(data.rules.poLimitMinor)}, or with an advance, a PO waits for an Owner or an Admin.` : ''}`
  /* (the consistency round 2026-11-25, R9 · A1-11) which records the list shows: the house "Show: All ▾" pill, Client payments' look */
  const kindChips = all.length ? <ShowPill testId="costs-kind" value={kind} sheetTitle="Costs" onChange={(v) => setKind(v as Kind)}
                                           options={KINDS.map((k) => ({ ...k, count: k.value === 'all' ? all.length : k.value === 'bill' ? s.bills.length : all.filter((r) => r.kind === k.value).length }))} /> : undefined
  const costAttrs = (r: Row) => ({ [`data-${r.kind}`]: r.id, 'data-focus': c.focus === r.id ? '' : undefined })
  /* (REG-6781, D2) the Next step column fits its value at rest: where no row shows its verb (Needs your attention holds them, or there are none) it is the ⋮'s */
  const verbAtRest = (r: Row) => (r.kind === 'po' ? !!c.poNext(r.p) && !poListed(r.p) : r.kind === 'bill' ? !!c.billNext(r.b) && !listed.has(r.b.id) : !!c.expenseNext(r.e) && !listed.has(r.e.id))
  const quiet = !rows.some(verbAtRest)
  const costsT0 = tabletSet('project-costs-list', DEFS, tablet, TABLET)
  const costsT = { table: costsT0.table, defs: fitNext(costsT0.defs) }
  return (
    <section id="costs" className={money.list} aria-label="Costs" data-testid="project-costs" data-list="costs">
      {/* (parity map, MO-087 · FB-031) the Costs half opens with where the committed money goes — for whoever sees the figures; none with no costs */}
      {data.viewer.seesFigures ? <WhereCostsGo rows={s.byCategory} /> : null}
      {/* (the restore 2026-10-31, R-124) the help says what the list holds and the PO rule in full, as before the calm build (W-644 had put the
          rule behind a "How this works" tooltip, which would now only repeat it); the row that waits still says so */}
      {cards ? (
        /* (P-16) a phone's cards; the Kind chips ride the list's head as they do the table's */
        <FinanceCards title="Costs" testId="costs-list" rows={rows} rowKey={(r) => r.id} card={cardOf} help={costsHelp} actions={kindChips} rowAttrs={costAttrs} empty={empty} />
      ) : (
        <div className={`${fin.grows} ${fin.endFrozen}`} data-quiet-next={quiet || undefined}><CreditsTable table={costsT.table} title="Costs" testId="costs-list" defs={costsT.defs} rows={rows} rowKey={(r) => r.id} cell={cell}
                    help={costsHelp} actions={kindChips} rowAttrs={costAttrs} empty={empty} /></div>
      )}
      {/* (the Projects polish 2026-11-26 — REG-6802, a bug fix) the cost dialogs and panels are the tab's (project-money.tsx): on a phone this list hides
          behind the Client payments · Costs switch, and a dialog opened from New ▾ or a Needs row while Client payments showed opened inside a hidden
          section — nothing appeared */}
    </section>
  )
}
