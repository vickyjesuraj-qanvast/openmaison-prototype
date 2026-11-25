/**
 * (REG-911, the build record §2) A project's tabs — ONE list every round adds its own entry to when it lands: Overview · Tasks (parity
 * P-06) · Schedule · Updates · Money · Choices · … · Files · Activity. A tab not built yet is not in the list (never a coming-soon tab). The route
 * `app/projects/[id]/[tab]` serves every slug here but Overview, which is `app/projects/[id]/(overview)`. Client-safe.
 *
 * `lead` names the lead tab whose component and records the project tab carries on (Tasks, Files and Activity are the lead's own, given
 * the project's base path for their links) — a link built for the lead's tab is mapped onto the project's through `projectTabHref`.
 */
import { projectPageOf, wordsFor, type ProjectPage } from '@/lib/menu/model'   // (Call it…, REG-5469) a tab follows its place's word — (the standard page 2026-11-25) and the strip the studio's page

export type ProjectTab = { slug: string; label: string; lead?: 'tasks' | 'files' | 'activity' | 'notes' | 'questionnaire' | 'meetings' }   // (gaps build, package A) + notes · questionnaire

/** Round 1's tabs. Rounds 2 (Schedule), 3 (Updates), 5 (Money) and 8 (Choices) insert theirs in the order above.
    (parity P-06, the owner's pick 2026-10-08) Tasks second, as on a lead (Overview · Tasks · Quotes …): the work a studio does every day sits
    where a lead's page keeps it — and inside the number keys (REG-713).
    (simplify S-03) The strip no longer draws this list: it draws `PROJECT_TAB_GROUPS` below. This list keeps every slug — its address, the
    route's check, its label for the page title and a Back that names it. */
export const PROJECT_TABS: readonly ProjectTab[] = [
  /* (the project page 2026-11-24, P1 — Vicky: "go with your recommendations and build it") no Overview: `/projects/<id>` opens the tab the role
     opens on (Schedule by default), so no slug here is '' any more */
  { slug: 'tasks', get label() { return wordsFor('todo').place }, lead: 'tasks' },   // (the menu, 2026-11-19 — REG-5460 · Call it…) the studio's word for the place   // (parity P-06) second, as the lead's
  { slug: 'schedule', label: 'Schedule' },   // (Projects round 2) the list that is also the timeline
  { slug: 'updates', label: 'Updates' },   // (REG-951, round 3) after Schedule (round 2) when it lands
  { slug: 'money', label: 'Payments' },   // (the calm UI build 2026-10-27, 3-02 · T-01) on screen “Payments” — the slug stays `money`. (Projects round 5, F-01) where money lives — the project's team, Owners and Admins see it (F-17)
  { slug: 'choices', label: 'Choices' },   // (Projects round 8) the client's choices — after Money (round 5) when it lands
  { slug: 'floor-plan', label: 'Floor plan' },   // (gaps build G, G-Q1) the plan marked up with the client — after Choices
  { slug: 'designs', label: 'Designs' },   // (simplify S-03, the Design group's third view) the renders and 3D layouts the client sees
  { slug: 'messages', label: 'Messages' },   // (gaps build H, H-Q11) the one conversation with the client's side
  { slug: 'tickets', get label() { return wordsFor('issues').Many } },   // (Call it…, REG-5469) the studio's word —   // (the calm UI build 2026-10-27, 3-37 · T-01) “Issues” on screen, as the client says — the slug stays `tickets`. (gaps build H, H-Q2) the problems the client reports — and the studio raises for them
  /* (pending modules S23) the lead's own Meetings carried on — a site meeting with the client, the co-pilot and its brief; the Client group's view */
  { slug: 'meetings', label: 'Meetings', lead: 'meetings' },
  { slug: 'compliance', label: 'Compliance' },   // (gaps build I, I-Q9) Singapore's checklist for the kind of home — after Floor plan
  { slug: 'files', label: 'Files', lead: 'files' },
  /* (gaps build, package A — M-02) the lead's own Notes & Logs and Questionnaire carried on, as Tasks and Files are: a Won project's are its
     lead's records; a direct project, whose client has no lead page, gets them here at last */
  { slug: 'notes', label: 'Notes & logs', lead: 'notes' },   // (the calm UI build 2026-10-27, T-13 — B2's request) the lead's tab says it so
  { slug: 'questionnaire', label: 'Questionnaire', lead: 'questionnaire' },
  { slug: 'activity', label: 'Activity', lead: 'activity' },
]

/**
 * (simplify S-03 · Q-01 · Q-02, the owner's "build everything" 2026-10-09 — the build's contract A) The strip's tabs, each a group of the views
 * above. A slug keeps its address and lights its group's tab; a group's tab opens its first view the viewer may see; inside a group of more than
 * one view, the body's title line is the view switch (house SegmentedButton, components/projects/project-views.tsx). Keys 1–9 reach them
 * (REG-713, the house Tabs).
 * (the project page 2026-11-24, P1 · P2 · P3 · P4 — Vicky: "go with your recommendations and build it") FIVE tabs, one order for everyone:
 * **Schedule** [Timeline · To-dos · Compliance] · **Client** [Updates · Messages · Issues · Meetings · Questionnaire] · **Design** [Choices · Floor
 * plan · Designs] · **Payments** · **Files**. The Overview went (each of its pieces has one home); the To-dos tab is Schedule's second view and
 * Compliance its third; "Files & notes" is Files alone — Notes & logs and Activity open as popups from the tab row's right (components/projects/
 * record-popups.tsx), so `notes` and `activity` are in no group: their addresses land on the Schedule with the popup open (`?panel=`). A view may
 * carry its own tick in Settings › Menu (`tick`): the To-dos view keeps today's `tasks` key, so a studio that unticked To-dos for a role still
 * hides Schedule › To-dos (lib/menu/model.ts `PROJECT_VIEW_TAB`).
 */
export type ProjectTabGroupKey = 'overview' | 'tasks' | 'schedule' | 'client' | 'design' | 'money' | 'files' | 'notes'
export type ProjectView = { slug: string; label: string; /** (the project page 2026-11-24) the Settings › Menu tick this view follows when it isn't its group's */ tick?: 'tasks' }
export type ProjectTabGroup = { key: ProjectTabGroupKey; label: string; views: readonly ProjectView[] }
/* the groups both pages share — what is said with the client, what gets built, where money lives */
/* (Q-01) everything said with the client: what we tell them, what they ask, what they report, what we asked them */
const CLIENT_GROUP: ProjectTabGroup = { key: 'client', label: 'Client', views: [{ slug: 'updates', label: 'Updates' }, { slug: 'messages', label: 'Messages' }, { slug: 'tickets', get label() { return wordsFor('issues').Many } }, { slug: 'meetings', label: 'Meetings' }, { slug: 'questionnaire', label: 'Questionnaire' }] }   // (pending modules S23) Meetings — said with the client, face to face
/* what gets built, decided with the client — Designs is a view on records that already exist (lib/projects/designs.ts) */
const DESIGN_GROUP: ProjectTabGroup = { key: 'design', label: 'Design', views: [{ slug: 'choices', label: 'Choices' }, { slug: 'floor-plan', label: 'Floor plan' }, { slug: 'designs', label: 'Designs' }] }
/* (the calm UI build 2026-10-27, 3-02) the tab reads Payments — Client payments · Costs · Variation orders inside; the key and slug stay `money` */
const MONEY_GROUP: ProjectTabGroup = { key: 'money', label: 'Payments', views: [{ slug: 'money', label: 'Payments' }] }

/**
 * (the standard page 2026-11-25 — REG-6454, Vicky: "our default should have default what we had earlier" — his pick "Demo back to earlier")
 * **OpenMaison's standard page** — the default studio's and every new studio's, as the project page was before 24 Nov (simplify S-03): SEVEN
 * tabs, Overview · To-dos [All to-dos · Compliance] · Schedule · Client · Design · Payments · Files & notes [Files · Notes & logs] — Activity is the
 * header ⋮'s popup on both pages (REG-6490). Today's names stay (To-dos and Issues in the studio's words, Payments).
 */
export const STANDARD_TAB_GROUPS: readonly ProjectTabGroup[] = [
  { key: 'overview', label: 'Overview', views: [{ slug: '', label: 'Overview' }] },
  /* (simplify S-06) Compliance is To-dos' second view — one record, one tick */
  { key: 'tasks', get label() { return wordsFor('todo').place }, views: [{ slug: 'tasks', get label() { return `All ${wordsFor('todo').many}` } }, { slug: 'compliance', label: 'Compliance' }] },   // (the menu, 2026-11-19 — REG-5460 · Call it…) the studio's word; key and slugs stay
  { key: 'schedule', label: 'Schedule', views: [{ slug: 'schedule', label: 'Schedule' }] },
  CLIENT_GROUP, DESIGN_GROUP, MONEY_GROUP,
  /* (Q-02) the record: Files · Notes & logs — (the standard page 2026-11-25 — REG-6490, Vicky: "activity is the least thing anyone will check … under
     the contextual menu in the three dots in the header") Activity left the switch for the header's ⋮ on both pages: its popup, `?panel=activity` */
  { key: 'files', label: 'Files & notes', views: [{ slug: 'files', label: 'Files' }, { slug: 'notes', label: 'Notes & logs' }] },
]
/**
 * (the project page 2026-11-24 — round 9, Urban Home's ask; since 2026-11-25 their studio's option **Schedule first**) No Overview (each of its
 * pieces has one home). (the standard page 2026-11-25 — REG-6491, Vicky: "I want the tabs order to be: Schedule · Payments · Files · Design · Client
 * · Notes & logs") SIX tabs in that order, keys 1–6: **Schedule** · **Payments** · **Files** · **Design** [Choices · Floor plan · Designs] · **Client**
 * [Updates · Messages · Issues · Meetings · Questionnaire] · **Notes & logs** (a tab again, REG-6492 — round 9 had made it a popup). Activity is the
 * header ⋮'s popup and Client details the header's client name, on both pages (REG-6490 · 6480): `activity` is in no group, its address lands on
 * the project's own tab with the popup open (`?panel=activity`).
 * (the standard page 2026-11-25 — REG-6470, Vicky: "the urban home don't want this as a separate tab — that's the reason they wanted it on the side
 * … just give an expand or open in a modal icon … and same for the compliance tab too") The Schedule is ONE view again — its to-dos are the Open
 * to-dos card beside the timeline, and the full To-dos (with Compliance as its second view) open in a large modal from that card's head
 * (`?todos=1` · `?todos=compliance`, components/projects/schedule/todos-modal.tsx); `tasks` and `compliance` are in no group here either — their
 * addresses land on the Schedule with the modal open. The To-dos tick (Settings › Menu) governs the card, the modal and Compliance.
 */
export const SCHEDULE_TAB_GROUPS: readonly ProjectTabGroup[] = [
  { key: 'schedule', label: 'Schedule', views: [{ slug: 'schedule', label: 'Schedule' }] },
  MONEY_GROUP,
  /* (the project page 2026-11-24, P6 · P7) the record's files */
  { key: 'files', label: 'Files', views: [{ slug: 'files', label: 'Files' }] },
  DESIGN_GROUP, CLIENT_GROUP,
  /* (the standard page 2026-11-25 — REG-6492, Vicky: "this can be a tab now since there are editors and it's a bit complex to edit in a small window")
     Notes & logs is a tab again, the lead's own body at the tab's width — last, as Urban Home first asked */
  { key: 'notes', label: 'Notes & logs', views: [{ slug: 'notes', label: 'Notes & logs' }] },
]
/** (the standard page 2026-11-25 — REG-6470) Schedule first's views that open in the Schedule's To-dos modal rather than as a view: their
    addresses land on the Schedule with `?todos=` (To-dos → `1`, Compliance → `compliance`). */
export const PROJECT_MODAL_VIEWS = ['tasks', 'compliance'] as const
export const todosModalKey = (slug: string): '1' | 'compliance' => (slug === 'compliance' ? 'compliance' : '1')
/** (the standard page 2026-11-25) The strip's groups for the studio's project page — the installed menu's choice unless one is given. Every slug in
    `PROJECT_TABS` is in exactly one group of the standard page; Schedule first leaves `notes` and `activity` to its popups. */
export const projectTabGroups = (page: ProjectPage = projectPageOf()): readonly ProjectTabGroup[] => (page === 'schedule' ? SCHEDULE_TAB_GROUPS : STANDARD_TAB_GROUPS)
/** (the project page 2026-11-24, P6 · P7) The views that left the strip for a popup — their addresses open it on the project's own tab (`?panel=`):
    (the standard page 2026-11-25 — REG-6490 · 6492) Activity alone, on both pages — Notes & logs is a view again everywhere (Files & notes' on the
    standard page, its own tab on Schedule first). */
export const PROJECT_PANEL_VIEWS = ['activity'] as const
export type ProjectPanel = 'client' | 'notes' | 'activity'
export const isProjectPanel = (v: unknown): v is ProjectPanel => v === 'client' || v === 'notes' || v === 'activity'
/** (the standard page 2026-11-25) Where a popup's address lands: Notes & logs is a view on both pages ('notes' — round 9's `?panel=notes` links
    land there); Client details (the header's client name, REG-6480) and Activity (the header's ⋮, REG-6490) stay popups (''). */
export const panelViewOf = (panel: ProjectPanel): string => (panel === 'notes' ? 'notes' : '')
/** The group a slug lives in on the studio's page; an unknown slug answers the page's first — the Overview on OpenMaison's standard page, the
    Schedule on Schedule first (where '' — the address that opens the role's tab — and the popups' `notes` · `activity` land). */
export function groupOf(slug: string, page: ProjectPage = projectPageOf()): ProjectTabGroup {
  const groups = projectTabGroups(page)
  return groups.find((g) => g.views.some((v) => v.slug === slug)) ?? groups[0]!
}
/** (simplify S-04 · S-06) A view whose count never reaches the strip: Compliance says "n to do this phase" in its own view instead.
    (the project page 2026-11-24, P9) Schedule's count is what waits in its views — Timeline and To-dos; Compliance still counts nothing. */
export const UNCOUNTED_VIEWS: readonly string[] = ['compliance']
/** (the project page 2026-11-24, P9) What a tab's count counts, said on a pointer or a tap — S-04's one rule: what waits on you there. *(invented copy)* */
export const countWords = (n: number): string => `${n} ${n === 1 ? 'needs' : 'need'} your attention`

export const projectBase = (projectId: string) => `/projects/${projectId}`
export const projectHref = (projectId: string, slug = '') => (slug ? `${projectBase(projectId)}/${slug}` : projectBase(projectId))
export const isProjectTab = (slug: string): boolean => PROJECT_TABS.some((t) => t.slug === slug && t.slug !== '')

/** (one-home N-10) Whether a project carries this lead tab on (Tasks · Files · Notes & Logs · Questionnaire · Activity) — once the lead has a
    live project, that tab is the project's alone. */
export const carriesLeadTab = (leadTab: string): boolean => PROJECT_TABS.some((t) => t.lead === leadTab)

/** A lead tab's address on the project, when the project carries that tab on; else null (the lead's own page keeps it). */
export function projectTabHref(projectId: string, leadTab: string): string | null {
  if (leadTab === '' || leadTab === 'overview') return projectBase(projectId)   // (the project page 2026-11-24) the role's own tab — Schedule by default
  const t = PROJECT_TABS.find((x) => x.lead === leadTab)
  return t ? projectHref(projectId, t.slug) : null
}

/** (fix-A, A-16 · C-20) The project's Activity chips: its schedule, updates, money and choices beside the tasks and files it carries on, and the
    stage lines (lib/leads/activity.ts gives each line its group). Money is shown only to whoever sees money (F-17). */
export const PROJECT_ACTIVITY_CHIPS: readonly { value: string; label: string }[] = [
  { value: 'all', label: 'All' }, { value: 'schedule', label: 'Schedule' }, { value: 'updates', label: 'Updates' }, { value: 'money', label: 'Payments' },
  { value: 'choices', label: 'Choices' }, { value: 'tasks', get label() { return wordsFor('todo').Many } }, { value: 'files', label: 'Files' },
  { value: 'notes', label: 'Notes' },   // (gaps build, package A — M-02) the notes and logs the project now carries
  { value: 'quotes', label: 'Quotes' },   // (the calm UI build 2026-10-27, 2-50 — B2's request) the quotes', contracts' and Quote X-Ray's lines, as the lead's chip
  { value: 'floorplan', label: 'Floor plan' },   // (gaps build G) plans added, marks resolved, tasks and orders raised, the client's confirmation
  { value: 'layouts', label: '3D layouts' },   // (gaps build J) layouts started, shared, opened by the client
  { value: 'tickets', label: 'Issues' }, { value: 'messages', label: 'Messages' },   // (gaps build H, H-Q24)
  { value: 'compliance', label: 'Compliance' },   // (gaps build I) checklist items answered, the starter tasks
  { value: 'stage', label: 'Stage' },
]
