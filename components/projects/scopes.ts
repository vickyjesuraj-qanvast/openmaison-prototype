import type { ProjectRow } from '@/lib/projects/model'
import { listsOpenOnOf, wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the studio's word for its to-dos
import { studioParts, wallOf } from '@/lib/format'

/**
 * (REG-924 · REG-926) The listing's scopes — what the scope pill picks and the tiles press, kept in the address (`?scope=`). The stage scopes
 * (Open: Setting up and In progress) and the to-do scopes the tiles name (Needs attention · Waiting on client · Completing this month).
 * Client-safe and pure.
 * (round 9 2026-11-24 — lane PL, P16; reverses Q-25's "Completed hidden until asked") **All projects** is the default for every studio: the
 * open projects first, then a quiet "Completed · n" divider and the completed ones (lib/listing-divider.ts); Open projects is the menu's
 * second row, one press away (`?scope=open`). The menu's first row is the way back (REG-5658), so it is the default's.
 *
 * (parity P-20, Q-07) The Leads listing's menu order and its groups: the default · All projects · Mine · the "To do" group · the stages under
 * the lead's Active / Inactive labels (Completed is the journey's last stage, as Won is the lead's; On hold is the inactive one, as On Hold).
 */
export type ProjectScope = 'open' | 'setting_up' | 'in_progress' | 'completed' | 'all' | 'attention' | 'waiting' | 'month'
  | 'review'   // (REG-956, round 3) updates waiting for this Owner's or Admin's approval
  | 'on_hold'   // (gaps build, package A — M-01) the projects on hold
  | 'mine'   // (parity P-20) the projects whose members include the viewer — the lead's Mine
/** What a scope's test reads besides the row: the day, and who is looking (Mine). */
export type ScopeContext = { now: number; me?: string }
export type ScopeGroup = 'top' | 'todo' | 'active' | 'inactive'
/* (the calm UI build 2026-10-27, 1-02 · T-01) "Needs your attention" and "Approvals" as everywhere else (the keys, the address and the tests are as
   they were) — (the restore 2026-10-31, R-105) the row's second line says every reason it counts again (3-24 had shortened it to a line, the
   full list in a tooltip that a finger never opens) */
export const SCOPES: { key: ProjectScope; label: string; group: ScopeGroup; help?: string; test: (r: ProjectRow, ctx: ScopeContext) => boolean }[] = [
  { key: 'all', label: 'All projects', group: 'top', test: () => true },   // (round 9 2026-11-24, P16) the default, first
  { key: 'open', label: 'Open projects', group: 'top', test: (r) => r.stage !== 'completed' },
  /* (parity P-20) the lead's Mine: a project the viewer is a member of (its lead's members, `lead_assignees`) */
  { key: 'mine', label: 'Mine', group: 'top', test: (r, { me }) => !!me && r.team.some((m) => m.id === me) },
  { key: 'attention', label: 'Needs your attention', group: 'todo', get help() { return `Overdue ${wordsFor('todo').many}, milestones, choices or payments; a client who says something is not right; a long wait; no recent update; a set-up that stalled` },   /* (REG-1058) every reason it counts (lib/projects/attention.ts) */ test: (r) => r.attention.length > 0 },
  { key: 'waiting', label: 'Waiting on client', group: 'todo', help: 'A quote, contract, variation order, invoice, payment or choice for them to answer; questions, designs or the portal invite not opened; a milestone that waits on them',   /* (REG-1058) every line it counts */ test: (r) => r.waitingOn.length > 0 },
  { key: 'month', label: 'Completing this month', group: 'todo', help: 'The target end falls this month', test: (r, { now }) => completingThisMonth(r, now) },
  /* (REG-956 · Projects rounds 5 · 6 · 7) · (simplify S-20, a deliberate change) every kind an Owner or an Admin approves on a project — the
     schedule's asks (Done, more time, a share) and the POs and expenses waiting join the updates, invoices, payments and handovers */
  { key: 'review', label: 'Approvals', group: 'todo', help: 'Updates, invoices, handovers, schedule asks, purchase orders and expenses waiting for your approval, and payments to confirm', test: (r) => reviewCount(r) > 0 },
  { key: 'setting_up', label: 'Setting up', group: 'active', test: (r) => r.stage === 'setting_up' },
  { key: 'in_progress', label: 'In progress', group: 'active', test: (r) => r.stage === 'in_progress' },
  { key: 'completed', label: 'Completed', group: 'active', test: (r) => r.stage === 'completed' },
  /* (gaps build, package A — M-01) a mark, not a stage: Open projects keeps them; this scope shows them alone */
  { key: 'on_hold', label: 'On hold', group: 'inactive', test: (r) => !!r.hold && r.stage !== 'completed' },
]
export const isScope = (v: string | null | undefined): v is ProjectScope => !!v && SCOPES.some((s) => s.key === v)
/** (round 9 2026-11-24 — lane PL, P16) The listing's default scope — what `/projects` with no `?scope=` opens on, and where a tile pressed twice,
    Clear all and the menu's first row come back to. (the standard page 2026-11-25 — REG-6465) A studio setting (Settings › Menu › Leads and Projects
    open on): **Open projects** on OpenMaison's standard, as before 24 Nov (Q-25: Completed one press away); **All projects** on a studio that chose
    All (Urban Home's option, round 9). */
export const defaultScope = (): ProjectScope => (listsOpenOnOf() === 'open' ? 'open' : 'all')
/** The menu's top group with the default first — its first row is the way back (REG-5658). */
export const topScopesFirst = <T extends { key: ProjectScope }>(list: readonly T[]): T[] => { const d = defaultScope(); return [...list.filter((s) => s.key === d), ...list.filter((s) => s.key !== d)] }
/** (round 9 2026-11-24, P16) A project still being worked — before the divider in All projects' own order (Open projects' own test). */
export const isOpenProject = (r: Pick<ProjectRow, 'stage'>) => r.stage !== 'completed'
export function completingThisMonth(r: ProjectRow, now: number): boolean {
  if (r.stage === 'completed' || !r.targetEndDate) return false
  const d = studioParts(now), t = wallOf(r.targetEndDate)   // (Vicky's fixes 2026-11-26 — one clock) the studio's month
  return t.year === d.year && t.month === d.month
}
export const inScope = (r: ProjectRow, s: ProjectScope, ctx: ScopeContext) => (SCOPES.find((x) => x.key === s)?.test(r, ctx) ?? true)

/** (simplify S-20) How many things wait for this viewer's OK on the row — every kind Needs my review counts. */
export function reviewCount(r: ProjectRow): number {
  const a = r.approvals
  return r.updatesToReview + (r.invoicesToReview ?? 0) + (r.paymentsToConfirm ?? 0) + (r.ends?.runs && r.ends.requested ? 1 : 0)
    + (a ? a.more.length + a.done.length + (a.share ? 1 : 0) + a.pos + a.expenses : 0)
}

/** (fix-E, E-21) Why a row is in Needs my review — its line names what waits for this viewer, where it showed only the attention reason
    ("No update for 14 days") of a project whose handover was waiting. (simplify S-20) Every kind, the schedule's asks and the costs too. */
export function reviewLine(r: ProjectRow): string | null {
  const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`
  const a = r.approvals
  const parts = [
    r.ends?.runs && r.ends.requested ? `Handover to review${r.ends.requestedBy ? ` — ${r.ends.requestedBy} asked` : ''}` : null,
    a?.done.length ? (a.done.length === 1 ? `${a.done[0]} to approve as done` : `${a.done.length} milestones to approve as done`) : null,
    a?.more.length ? (a.more.length === 1 ? `More time asked on ${a.more[0]}` : `More time asked on ${a.more.length} milestones`) : null,
    a?.share ? 'Schedule changes to share' : null,
    r.updatesToReview ? `${n(r.updatesToReview, 'update')} to review` : null,
    r.invoicesToReview ? `${n(r.invoicesToReview, 'invoice')} to approve` : null,
    r.paymentsToConfirm ? `${n(r.paymentsToConfirm, 'payment')} to confirm` : null,
    a?.pos ? `${n(a.pos, 'purchase order')} to approve` : null,
    a?.expenses ? `${n(a.expenses, 'expense')} to approve` : null,
  ].filter((x): x is string => !!x)
  return parts.length ? parts.join(' · ') : null
}
