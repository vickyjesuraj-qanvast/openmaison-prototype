/**
 * (REG-916, Q-20 · Q-23 · F-17) Who may do what on a project — pure rule functions the server actions call and the pages read, so a
 * refusal on screen and on the server is one sentence. Who SEES a project is its lead's rule (`canOpenLead` / `visibleLeadIds`, Settings ›
 * Who sees leads); these decide what the viewer may do once they see it. Round 7 adds Delete / Restore / Complete and their *Who may do
 * what* rows (`lib/settings/permissions.ts`) on the same shape.
 */
import { runsStudio, type Viewer } from '@/lib/leads/assign-policy'
import { isAccounting, isMarketing, seesBooks } from '@/lib/settings/roles'
import { allows, override, tickRefusal } from '@/lib/settings/role-resolve'   // (the pending calls build 2026-11-03, card p1-b1) the one resolver

type Who = Pick<Viewer, 'id' | 'role' | 'teamIds'>

/** On the project's team: one of the lead's members, or the Manager of one. Owners and Admins run every project. (parity map, FB-114) A
    member in Accounting is on no team — even one still listed on a lead from before their role changed — so nothing that follows the team
    (changing the project, its schedule, its client pages) reaches them. */
export function worksOn(viewer: Who, teamIds: readonly string[]): boolean {
  if (runsStudio(viewer.role)) return true
  if (isAccounting(viewer.role) || isMarketing(viewer.role)) return false   // (S44O — call C6) nor Marketing: never a project
  if (teamIds.includes(viewer.id)) return true
  return viewer.role === 'Manager' && teamIds.some((id) => viewer.teamIds.includes(id))
}

/** (F-17) Contract value and the payment schedule: the project's team, Owners and Admins — (parity map, MI-007) and Accounting, who keeps
    every project's books. */
export const seesMoney = (viewer: Who, teamIds: readonly string[]) => onProject(viewer, 'project-money', teamIds, seesBooks(viewer.role) || worksOn(viewer, teamIds))   // (ro2) the row "See a project’s payments"
/** (ro2) A project's costs — its POs, bills and expenses — are its money (F-17), on their own row: "See a project’s costs". */
export const seesCosts = (viewer: Who, teamIds: readonly string[]) => onProject(viewer, 'cost-see', teamIds, seesBooks(viewer.role) || worksOn(viewer, teamIds))
/** (Q-06) The listing's money — the Contract value column and the total — is the Owners' and Admins' (parity map, MI-007: and Accounting's). */
export const seesStudioMoney = (viewer: Pick<Viewer, 'role'>) => seesBooks(viewer.role)

export const CHANGE_RULE = 'Only the project’s team, their Managers, Owners and Admins change a project'   // (fix-B, B-47) Managers named, as worksOn lets them (REG-1059's way)
/** (Dane's Tickets review, 2026-10-26 — Vicky's call) Who may be given a ticket: whoever may work on its project, read as `worksOn` reads a
    viewer — `reports` are the members they manage. Assigned to offers only them, and `createTicket` / `assignTicket` refuse anyone else, so a
    ticket never lands with someone who can't answer it. */
export const mayTakeTicket = (m: { id: string; role: string; reports: readonly string[] }, teamIds: readonly string[]) =>
  onProject({ id: m.id, role: m.role, teamIds: [...m.reports] }, 'project-tickets', teamIds)   // (ro2) whoever may answer its issues
/**
 * (the Cut 3 follow-ups 2026-11-03, his "As recommended" on ro2 · ro3 — card p1-b1's next round) The rows of Settings › Roles & access that
 * follow who works on the project (and Client payments' three), each a box an Owner ticks. Every gate that asks one of them reads `onProject`
 * with its row's key — the server action and the page's verb alike — so a role's tick or a member's exception changes what the server allows.
 */
export const TEAM_ROWS = [
  'project-change', 'project-schedule', 'project-update', 'project-choices', 'project-vo', 'project-handover', 'project-handover-anyway',
  'project-handover-withdraw', 'project-hold', 'project-client', 'project-milestone-done', 'project-schedule-share', 'project-milestone-more',
  'project-floor-plan', 'project-tickets', 'project-messages', 'project-compliance', 'layout-project', 'crew-assign', 'portal-access',
  'project-money', 'invoice-send', 'cost-see', 'po-prepare', 'po-send', 'bill-record', 'bill-check', 'expense-log', 'commission-ask',
  /* ro3 — Client payments */ 'payment-record', 'payment-confirm', 'payment-reverse',
] as const
export type TeamRow = (typeof TEAM_ROWS)[number]

/**
 * A project-team row's answer for this member on this project. The studio's tick decides first (lib/settings/role-resolve.ts — the member's
 * own exception, then their role's): unticked = never; ticked where the row's own rule says no or waits = they do it themselves, ON THE
 * PROJECTS THEY WORK ON — a tick never reaches a project the member isn't on (Accounting, on no project's team, on every project, as their
 * other money rows are). With nothing ticked, `builtin` — the row's own rule (the team, `worksOn`, unless the row says otherwise) — exactly as
 * before. The Owner keeps everything.
 */
export function onProject(viewer: Who, key: TeamRow, teamIds: readonly string[], builtin: boolean = worksOn(viewer, teamIds)): boolean {
  const o = override(viewer, key)
  if (o === undefined) return builtin
  if (!o) return false
  return builtin || worksOn(viewer, teamIds) || isAccounting(viewer.role)
}
/** A row's wait (an approval) that its tick lifts: ticked = at once, as an Owner or an Admin does it; else the rule's own answer. */
export const atOnceFor = (who: Parameters<typeof override>[0], key: TeamRow, builtin: boolean): boolean => override(who, key) === true || builtin
/** What a refusal of a project-team row says: the studio's tick when it is the tick that said no, else the row's own rule. */
export const projectRule = (viewer: Who, key: TeamRow, rule: string = CHANGE_RULE): string => tickRefusal(viewer, key) ?? rule
/** Whether `viewer` may do a project-team row's action on this project (`key` names the row — "Start a project, rename it and set its dates
    and value" is 'project-change'), read through `onProject`. */
export const mayChangeProject = (viewer: Who, teamIds: readonly string[], key: TeamRow) => onProject(viewer, key, teamIds)
/** The refusal for a project-team row on this project, or null when the viewer may. */
export const projectRefusal = (viewer: Who, teamIds: readonly string[], key: TeamRow, rule: string = CHANGE_RULE): string | null =>
  onProject(viewer, key, teamIds) ? null : projectRule(viewer, key, rule)
/** (Q-04) Any member may add a direct project; a Designer's is theirs (the lead form's rule, REG-609). (parity map, PR-022) Accounting never
    does — the Projects listing is not theirs, and they are on no project. */
export const mayCreateProject = (viewer: Pick<Viewer, 'role'> & { id?: string | null }) => allows(viewer, 'project-create', !isAccounting(viewer.role) && !isMarketing(viewer.role))   // (p1-b1) through the resolver   // (S44O — C6) nor Marketing
/** (ro2) A client's portal access — invite, resend, withdraw, see it as them: whoever works on the lead, through the row "Invite a client to the
    portal or withdraw their access". */
export const mayAccessPortal = (viewer: Who, teamIds: readonly string[]) => onProject(viewer, 'portal-access', teamIds)
/** (ro2) Asking for another commission rate on a project — a member on its team (the ask is for their own commission), through the row "Ask for
    another commission rate on a project". */
export const asksCommissionRate = (viewer: Who, teamIds: readonly string[]) => onProject(viewer, 'commission-ask', teamIds, teamIds.includes(viewer.id))
/** (ro2) The project page's verbs that follow the team, one answer per row — what the frame, its Overview and Needs you offer, read as the server
    reads it (`onProject`). */
export const PAGE_ROWS = ['project-change', 'project-hold', 'project-client', 'project-schedule', 'project-schedule-share', 'project-milestone-done',
  'project-update', 'project-messages', 'project-choices', 'project-floor-plan', 'project-tickets', 'project-compliance', 'crew-assign', 'project-vo', 'portal-access'] as const satisfies readonly TeamRow[]
export type PageRow = (typeof PAGE_ROWS)[number]
export const teamMay = (viewer: Who, teamIds: readonly string[]): Record<PageRow, boolean> =>
  Object.fromEntries(PAGE_ROWS.map((k) => [k, onProject(viewer, k, teamIds)])) as Record<PageRow, boolean>
