import type { LeadRow } from '@/lib/leads/queries'
import { daysFromToday, daysSince, displayDayTimeNear, isOverdue, studioDate, studioDayBegan } from '@/lib/format'
import { QUIET_DAYS } from '@/lib/leads/sales'   // (the sales demo 2026-11-30) the one "going quiet" rule the Dashboard counts by
import { sinceWordsOf } from '@/lib/dashboard/since'   // (REG-6603) the Dashboard's own words for its mark, on a narrow bar
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word

/** Filters modal model (780:94580) — Sort · Property type · Source · Assignees · Date. */
export type DatePreset = 'today' | '7d' | '30d' | 'month' | 'custom'   // (REG-610, parity L-27) 'month' = 1.0's "This month"
/** (REG-608, parity L-22) 1.0's quick filters, minus Hot (no temperature, Q-10) and Needs attention (no 2.0 meaning); every ticked one must hold. */
export type QuickFilter = 'overdue' | 'unassigned' | 'unseen' | 'untouched'
export const QUICK_FILTERS: { key: QuickFilter; label: string; help: string }[] = [
  { key: 'overdue', label: 'Overdue follow-ups', get help() { return `An open ${wordsFor('todo').one} past its due date (not On hold or Lost, and not yet a project)` } },
  { key: 'unassigned', label: 'Unassigned', help: 'No member yet (not Lost)' },
  { key: 'unseen', label: 'Not opened yet', help: 'Nobody has opened it' },   // (the calm UI build 2026-10-27 — W-418) not software's "Unseen"
  /* (UAT round 2026-11-02 — row 458, Urban Home: "all 2000+ leads are appearing under New") a migrated backlog in one press, for the bulk bar's
     Put on hold · Mark as lost: the bell's own untouched rule (`isUntouchedLead`) at 90 days. A Filters chip only — not a morning to-do. */
  { key: 'untouched', label: 'Untouched for 90 days', help: 'Still New, never contacted, added 90 or more days ago' },
]
/** (row 458) The quick filter's age — 90 days, in the minutes `isUntouchedLead` takes. */
export const UNTOUCHED_DAYS = 90

/**
 * (UX audit L3, supersedes the pane-only reach of REG-608) Morning triage where the eye is: the scope pill's menu carries these beside the
 * stages — "Mine", then the To do group (the three quick filters with their counts; it was "Needs attention" — a project's word, REG-914). One of them, or a stage, scopes the listing;
 * the pill names it ("Overdue follow-ups (4)") and wears the applied dot.
 */
export type AttentionScope = QuickFilter | 'mine' | 'today' | 'quiet'   // (the sales demo 2026-11-30) 'quiet' = the Dashboard's "n going quiet"   // (round 19 · LD-M1) 'untouched' — Filters' last quick filter moved into the pill's menu (row 458's backlog, 90 days)
/* (Overdue again 2026-11-25, REG-6511 — reverses the consistency round's R2 "Late follow-ups") the scope's words are "Overdue follow-ups"; its key
   `overdue`, `?scope=overdue`, the quick filter's stored value and ⌘K's words stay */
export const ATTENTION_LABEL: Record<AttentionScope, string> = { mine: 'Mine', overdue: 'Overdue follow-ups', unassigned: 'Unassigned', unseen: 'Not opened yet', today: 'To call today', quiet: 'Going quiet', untouched: 'Untouched for 90 days' }

/**
 * (the calm Leads follow-ups 2026-11-21 — Vicky: "go with your recommendations and land them", lane L's question 9) The pill's two whole-list
 * rows: **Open leads** — every lead still being worked: on the studio's journey before Won (New → Quote Sent and the studio's own stages in
 * between — lib/leads/journey.ts, never `STAGES`), so not Won, not On Hold, not Lost (a deleted lead is never in the rows) — and **All leads**.
 * The address spells them `?scope=open` · `?scope=all` (lib/leads/listing-url.ts); an address with neither lands on the default.
 * *(invented copy: "Open leads", after Projects' "Open projects")*
 * (round 9 2026-11-24 — lane PL, P17; reverses the 21 Nov default) **All leads** is the default of every view now, for every studio — the List
 * view and the phone's cards open on it, open leads first and the closed ones after a quiet divider (`CLOSED_LEADS_WORDS`, lib/listing-divider.ts);
 * Open leads is the menu's second row, one press away, and narrows a search like every other scope.
 */
export type WholeScope = 'open' | 'all'
export const WHOLE_LABEL: Record<WholeScope, string> = { open: 'Open leads', all: 'All leads' }
/** (Vicky's pending calls 2026-11-25, R9-31 — REG-6603) The Dashboard's Since door (`?since=<moment>`, lib/leads/listing-url.ts): the leads added
 *  AFTER that exact moment — the rule its "3 new leads" counted by (lib/dashboard/since-queries.ts, `createdAt > from`), so the list holds exactly
 *  what the chip said; the Date filter's custom period counts whole days and listed a lead added earlier that day too. */
export const addedSince = <T extends Pick<LeadRow, 'createdAt'>>(rows: T[], since: number): T[] => rows.filter((r) => r.createdAt.getTime() > since)
/** …and the pill's words while it narrows All leads, on the studio's clock as the Dashboard counted it *(invented copy)*: at a desk the exact
 *  moment, "Added since Mon 23 Nov · 6:12 PM" (the house day-and-time, no year this year); where the bar is narrow (≤1024, the pill's `short`)
 *  the Dashboard's own words for its mark, "Added since Monday" · "Added since 6:12 PM" · "Added since yesterday" · "Added this week". */
export const sinceScopeLabel = (since: number, now: number): { long: string; short: string } => ({
  long: `Added since ${displayDayTimeNear(new Date(since), now)}`,   // (Vicky's fixes 2026-11-26 — one clock) the real moment: the helper reads Singapore's wall itself (was pre-moved, which would now count twice)
  short: `Added ${sinceWordsOf(since, now)}`,
})
/** (round 9 2026-11-24 — lane PL, P17) The divider's words before the closed leads in All leads' default order: "Won, on hold and lost · 31"
 *  — every lead past the studio's journey or parked (not `isOpenLead`). *(the drawing's words, P17)* */
export const CLOSED_LEADS_WORDS = 'Won, on hold and lost'
export const isOpenLead = (r: Pick<LeadRow, 'stage'>, journey: readonly string[]): boolean => {
  const at = journey.indexOf(r.stage)
  return at >= 0 && at < journey.indexOf('Won')
}

/** (UX audit L3) ONE rule for an overdue lead — the pill's count, its list and the Filters modal's quick filter: an open task due before
 *  today (the red Overdue tag's own rule, `isOverdue`) on a lead still being worked. Parked (On Hold) and Lost leads are left out.
 *  (the Dashboard redesigned, 2026-10-26 — P-13 "one fact, one number", his Build mark) …and so is a lead that has handed over to its project
 *  (S42 D-11 · REG-1360's one home: a Won lead's tasks carry on as its project's, REG-920 — counted on the project, never as a lead's
 *  follow-up). Maison AI kept that rule alone, so the Dashboard said "3 leads have an overdue follow-up" beside its "2". */
export const handedOver = (r: Pick<LeadRow, 'project'>): boolean => !!r.project
export const isOverdueLead = (r: LeadRow, now: number): boolean =>
  r.stage !== 'On Hold' && r.stage !== 'Lost' && !handedOver(r) && r.tasks.some((t) => isOverdue(t.dueAt, now))

/** (leads on the move, P-05 — his marks 2026-10-23) "To call today": an open task due by the end of today — overdue or due today — on a lead
 *  still being worked (On Hold, Lost and — the Dashboard redesigned, P-13 — one handed over to its project left out, as `isOverdueLead`). The
 *  phone listing's chip and the pill's To do row on a phone. */
export const isCallTodayLead = (r: LeadRow, now: number): boolean =>
  r.stage !== 'On Hold' && r.stage !== 'Lost' && !handedOver(r) && r.tasks.some((t) => !!t.dueAt && daysFromToday(t.dueAt, now) <= 0)   /* (Vicky's pending calls 2026-11-25, R10-7) */

/** (the Dashboard redesigned, 2026-10-26 — P-13 "one fact, one number"; B's ST-12, "no member yet" three ways) ONE rule for a lead with no member
 *  yet — the listing's Unassigned scope and quick filter, the Dashboard's row, Maison AI: nobody on it, and not Lost (a lost lead is no one's to
 *  pick up — Maison AI already left it out; the listing and the Dashboard asked to assign it). A Won lead always has its owner (REG-334). */
export const isUnassignedLead = (r: Pick<LeadRow, 'assignees' | 'stage'>): boolean => r.assignees.length === 0 && r.stage !== 'Lost'

/** (the Dashboard redesigned, 2026-10-26 — P-13 "one 'not contacted'"; B's ST-13) ONE rule for a new lead nobody has contacted in time — the
 *  bell's "{name} has had no contact yet" (lib/notifications/queries.ts `derivedDue`) and the Dashboard's row: still New, no contact by the
 *  listing's own rule (`lastContactOf` — a log, a Contacted entry, a meeting held), and older than the studio's delay (Settings › Notifications,
 *  `NotificationRules.untouchedMinutes`). */
export const isUntouchedLead = (r: { stage: string; createdAt: Date; contacted: boolean }, now: number, minutes: number): boolean =>
  r.stage === 'New' && !r.contacted && r.createdAt.getTime() <= now - minutes * 60_000

/** (the Dashboard redesigned, 2026-10-26 — P-13) "Added in the last 7 days" — the listing's own Last 7 days (today and the six days before it,
 *  by calendar day: the Date filter's preset), the ONE week every count of new leads reads: the Dashboard, Maison AI, the Leads listing. Maison
 *  AI counted a rolling 7 × 24 hours, so it said 5 where the page said 4. */
export const addedInLast7Days = <T extends Pick<LeadRow, 'createdAt'>>(rows: T[], now: number): T[] => {
  const today = studioDayBegan(now)   // (Vicky's pending calls 2026-11-25, R10-7) the moment the studio's day began
  return rows.filter((r) => { const t = r.createdAt.getTime(); return t >= today - 6 * 86_400_000 && t < today + 86_400_000 })
}

/** (the sales demo 2026-11-30 — the Dashboard's "12 going quiet", A1-11) ONE rule for a lead going quiet — Sales' own (`quietDays`, `QUIET_DAYS`) and the
 *  Dashboard Pipeline's: still being worked (not Won, not On Hold, not Lost) and no contact (or, with none, no news since it was added) for more
 *  than QUIET_DAYS days. The listing's `?scope=quiet` lists exactly the leads that count counted. */
export const isQuietLead = (r: Pick<LeadRow, 'stage' | 'createdAt' | 'lastContact'>, now: number): boolean =>
  r.stage !== 'Won' && r.stage !== 'Lost' && r.stage !== 'On Hold' && daysSince(r.lastContact?.at ?? r.createdAt, now) > QUIET_DAYS

/** Does the row belong to the attention scope? `unseen` is the caller's (the listing's band: nobody has opened it, here or on the server). */
export function inAttention(r: LeadRow, key: AttentionScope, ctx: { now: number; viewerId: string; unseen: (r: LeadRow) => boolean }): boolean {
  switch (key) {
    case 'mine': return r.assignees.some((m) => m.id === ctx.viewerId)
    case 'overdue': return isOverdueLead(r, ctx.now)
    case 'unassigned': return isUnassignedLead(r)
    case 'unseen': return ctx.unseen(r)
    case 'today': return isCallTodayLead(r, ctx.now)
    case 'quiet': return isQuietLead(r, ctx.now)
    case 'untouched': return isUntouchedLead({ stage: r.stage, createdAt: r.createdAt, contacted: !!r.lastContact }, ctx.now, UNTOUCHED_DAYS * 24 * 60)   // (round 19 · LD-M1) the Filters chip's rule, row 458
  }
}
export type LeadFilters = {
  sort: 'newest' | 'oldest'
  quick: QuickFilter[]
  propertyTypes: string[]
  sources: string[]
  assignees: string[]      // member ids
  datePreset: DatePreset | null
  from: string             // d/m/yyyy (custom)
  to: string               // d/m/yyyy (custom)
}

export const EMPTY_FILTERS: LeadFilters = {
  sort: 'newest', quick: [], propertyTypes: [], sources: [], assignees: [], datePreset: null, from: '', to: '',
}

export function parseDMY(s: string): Date | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim())
  if (!m) return null
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
  return d.getDate() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 ? d : null
}

/** Which filter groups carry a selection (drives the rail dots and the toolbar badge). */
export function activeGroups(f: LeadFilters): { sort: boolean; quick: boolean; propertyTypes: boolean; sources: boolean; assignees: boolean; date: boolean } {
  return {
    sort: f.sort !== 'newest',
    quick: f.quick.length > 0,
    propertyTypes: f.propertyTypes.length > 0,
    sources: f.sources.length > 0,
    assignees: f.assignees.length > 0,
    date: f.datePreset === 'custom' ? !!(parseDMY(f.from) || parseDMY(f.to)) : f.datePreset !== null,
  }
}
export const activeFilterCount = (f: LeadFilters) => Object.values(activeGroups(f)).filter(Boolean).length

export function applyFilters(rows: LeadRow[], f: LeadFilters, now: number): LeadRow[] {
  let out = rows
  /* (REG-608) Quick filters AND together, as 1.0's do. */
  if (f.quick.includes('overdue')) out = out.filter((r) => isOverdueLead(r, now))   /* (UX audit L3) the one rule — parked and Lost leads out */
  if (f.quick.includes('unassigned')) out = out.filter(isUnassignedLead)
  if (f.quick.includes('untouched')) out = out.filter((r) => isUntouchedLead({ stage: r.stage, createdAt: r.createdAt, contacted: !!r.lastContact }, now, UNTOUCHED_DAYS * 24 * 60))   // (row 458)
  if (f.quick.includes('unseen')) out = out.filter((r) => r.seenAt === null)
  if (f.propertyTypes.length) out = out.filter((r) => f.propertyTypes.includes(r.propertyType))
  if (f.sources.length) out = out.filter((r) => f.sources.includes(r.source))
  if (f.assignees.length) out = out.filter((r) => r.assignees.some((m) => f.assignees.includes(m.id)))
  if (f.datePreset) {
    const day = 86_400_000
    const today = studioDayBegan(now)   // (Vicky's pending calls 2026-11-25, R10-7) the moment the studio's day began
    let from: number | null = null, to: number | null = null
    if (f.datePreset === 'today') { from = today; to = today + day }
    else if (f.datePreset === '7d') { from = today - 6 * day; to = today + day }
    else if (f.datePreset === '30d') { from = today - 29 * day; to = today + day }
    else if (f.datePreset === 'month') { from = studioDayBegan(now, 1 - studioDate(now).getDate()); to = today + day }   /* (REG-610) the 1st … today */
    else {
      const a = parseDMY(f.from), b = parseDMY(f.to)
      from = a ? a.getTime() : null
      to = b ? b.getTime() + day : null
    }
    out = out.filter((r) => {
      const t = r.createdAt.getTime()
      return (from === null || t >= from) && (to === null || t < to)
    })
  }
  if (f.sort === 'oldest') out = [...out].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
  return out
}
