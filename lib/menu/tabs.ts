import { DETAIL_TABS } from '@/lib/leads/stage-policy'
import { STANDARD_TAB_GROUPS, SCHEDULE_TAB_GROUPS, carriesLeadTab, projectTabGroups } from '@/lib/projects/tabs'
import { isAccounting, opensProjectView } from '@/lib/settings/roles'
import { PROJECT_HOME, currentMenu, opensOnFor, wordsFor, projectPageOf, projectViewTab, tabShows, type LeadTabKey, type MenuState, type ProjectPage, type ProjectTabKey } from '@/lib/menu/model'

/**
 * (the menu's tabs, REG-5470 — Vicky 19 Nov: Settings › Menu holds which tabs each role sees; a project opens on the role's tab; a closed tab's
 * address never ends in a refusal) The tab lists as Settings › Menu draws them, and where a record opens for a role. Client-safe.
 */

/* the menu's map of a project's views must be the strip's own — a view added to PROJECT_TAB_GROUPS without a line in PROJECT_VIEW_TAB would
   never close (the probe asserts it too) */
/* (the standard page 2026-11-25) …on both pages: OpenMaison's standard and Schedule first */
for (const [page, groups] of [['standard', STANDARD_TAB_GROUPS], ['schedule', SCHEDULE_TAB_GROUPS]] as const) {
  const st: MenuState = { ...currentMenu(), config: { ...currentMenu().config, projectPage: page } }
  for (const g of groups) for (const v of g.views) if (v.slug && projectViewTab(v.slug, st) !== (v.tick ?? g.key) && process.env.NODE_ENV !== 'production') console.error(`lib/menu/model.ts PROJECT_VIEW_TAB lacks the view ${v.slug} (tab ${v.tick ?? g.key}, ${page} page)`)   // (the project page 2026-11-24) a view with its own tick (To-dos) maps to it
}

/** A lead's tabs after its Overview, as its strip names them (the studio's words). */
export const leadTabRows = (): { key: LeadTabKey; label: string; help?: string }[] =>
  DETAIL_TABS.filter((t) => t.slug).map((t) => ({ key: t.slug as LeadTabKey, label: t.label, help: carriesLeadTab(t.slug) ? 'Moves to the project once the lead is Won' : undefined }))
/**
 * A project's tabs, each with the views inside it. (the project page 2026-11-24, P1 · P2 — Vicky: "go with your recommendations and build it")
 * Schedule · To-dos · Client · Design · Payments · Files: Schedule is the project's home and always there (`always`, as the Overview row was); its
 * To-dos view keeps the To-dos tab's own tick (`tasks`) as a row of its own under it (`view`) — unticked, a role has no Schedule › To-dos view —
 * (REG-6399) the to-dos column beside the timeline stays (the to-do doors, REG-6100, still lead a member to the To-dos place). (Vicky's pending calls
 * 2026-11-25, STD-5) Activity follows the project's own reach on both pages — no row's tick governs it. *(invented copy: the help lines)*
 */
export type ProjectTabRow = { key: ProjectTabKey; label: string; help?: string; /** shown as its tab's view, indented */ view?: boolean; /** never ticked off */ always?: boolean }
/** (the standard page 2026-11-25) …on the studio's page: OpenMaison's standard has its Overview (always there, drawn by the page as the lead's is)
    and six tabs after it — To-dos · Schedule · Client · Design · Payments · Files & notes, each with its views as the help line, as before 24 Nov;
    Schedule first has the rows above. */
export const projectTabRows = (page: ProjectPage = projectPageOf()): ProjectTabRow[] => page === 'standard'
  ? STANDARD_TAB_GROUPS.filter((g) => g.key !== 'overview').map((g): ProjectTabRow => ({ key: g.key as ProjectTabKey, label: g.label,
      /* (Vicky's pending calls 2026-11-25, STD-5) Activity, the header ⋮'s popup, follows the project's own reach — no tick governs it, so the
         Files & notes row names its two views only (it said "— and Activity, in the ⋮", REG-6490) */
      help: g.views.length > 1 ? g.views.map((v) => v.label).join(' · ') : undefined }))
  : SCHEDULE_TAB_GROUPS.flatMap((g): ProjectTabRow[] => {
    /* (the standard page 2026-11-25 — REG-6493) Notes & logs is a tab of its own with its own tick; Activity (the header's ⋮) and Client details (the
       header's client name) follow the project's own reach — no row */
    const row: ProjectTabRow = { key: g.key as ProjectTabKey, label: g.label, always: g.key === PROJECT_HOME || undefined,
      help: g.views.length > 1 ? g.views.map((v) => v.label).join(' · ') : undefined }
    /* (the standard page 2026-11-25 — REG-6471, Vicky's addition) Schedule first has no To-dos view: the To-dos row, set in under the Schedule, says
       what its tick governs — the Open to-dos card beside the timeline and the full To-dos it opens, Compliance with them *(invented copy)* */
    if (g.key !== PROJECT_HOME) return [row]
    const T = wordsFor('todo')
    return [row, { key: 'tasks', label: T.place, view: true, help: `The Open ${T.many} card beside the timeline and the full ${T.many} it opens — Compliance with them` }]
  })

/** The tab a lead opens on for a role ('' = its Overview) — a lead whose project carries that tab on opens on its Overview. */
export function leadOpenSlug(role: string | null | undefined, onProject = false, s: MenuState = currentMenu()): string {
  const k = opensOnFor(s, 'lead', role)
  return k && !(onProject && carriesLeadTab(k)) ? k : ''
}
/** The view a project opens on for a role: the first view of the role's tab it may open — (the project page 2026-11-24, P1) the Schedule's
    Timeline by default and whenever the chosen tab has no view the role opens (a project has no Overview to fall back on); Accounting's
    Payments (`opensProjectView` keeps their reach). */
export function projectOpenSlug(role: string | null | undefined, s: MenuState = currentMenu()): string {
  if (isAccounting(role)) return 'money'
  const k = opensOnFor(s, 'project', role)
  const groups = projectTabGroups(projectPageOf(s))
  const first = (key: string) => groups.find((g) => g.key === key)?.views.find((v) => v.slug && !v.tick && opensProjectView(role, v.slug) && tabShows(s, 'project', key, role))?.slug
  /* (the standard page 2026-11-25) OpenMaison's standard page opens on the Overview ('') unless the studio chose a tab for the role — as before 24 Nov */
  if (projectPageOf(s) === 'standard') return k ? first(k) ?? '' : ''
  return first(k) ?? first(PROJECT_HOME) ?? 'schedule'
}

/** An Overview address opens on the role's tab only when nothing else is asked of the page (`?from=` alone) — a `?move=`, `?edit=1` or
    `?created=1` stays on the Overview, which answers it. */
export const opensPlainly = (sp: Record<string, string | string[] | undefined>): boolean => Object.keys(sp).every((k) => k === 'from')
