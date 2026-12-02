/**
 * (the menu, 2026-11-19 — REG-5460…, Urban Home's feedback: report https://claude.ai/artifact/Wa2PSFALJcUKSJ3Z7Y2XLw, tab "1 · The menu", Vicky's
 * calls of 18–19 Nov) **The menu, one model for every place that draws or obeys it** — the rail, the phone's dock and More sheet, the shell's
 * gate (`opensPath`), the app's front door (`homeOfRole`), ⌘K and the G then … keys. Pure and client-safe; the studio's own choices are one
 * settings value (`MENU_KEY`) read once a request (lib/menu/queries.ts) and installed for the browser too (components/shell/menu-install.tsx),
 * as the roles table is.
 *
 * Decided (the report's "The menu, as decided"):
 *   · B2 — the work first (Leads · Quotes · Projects · To-do), a line, keeping an eye on it (Dashboard · Contractors · Issues), a line, running the
 *     studio (Company › · Marketplace · Qanvast Ops); the foot as today (AI credits · Tools › · Messages · Notifications · Settings); OpenMaison's
 *     logo on top and the studio block at the foot, as today; 2.0's red dots; groups split by lines, a line only between groups a role sees.
 *   · Leads first; the Dashboard off by default and in with the studio's first project; Contractors a place a studio turns on (a door to Projects ›
 *     Workload › Contractors), its dot only when something there waits on the member.
 *   · Settings › Menu (Owners and Admins): who sees each place (Owners see everything; Marketing and Accounting keep the app's own reach), the order
 *     and the lines, each role's home page, a place's dot, hide for everyone. Hiding a place closes its page for that role, never its records.
 *   · No AI credits slot for Designers by default.
 * Defaults keep today's reach for every role but the Designer's (Vicky's B2) — and keep Company and Messages for Designers, whose own work lives
 * there (Price book proposals and personal items, their commission; a lead's client conversation): Urban Home turns those off for themselves.
 *
 * (the menu default, 2026-11-23 — REG-6110…, Vicky: "let our old menu be for the new studio by default" · "let the quotes be inside the tool …
 * change the Tools to Apps") **OpenMaison's own menu is the rail as it was before the menu round** — Dashboard · To-dos · Issues · Projects · Leads
 * · Marketplace · Company › · Qanvast Ops, no lines; the foot AI credits · Apps › · Chat · Notifications — with the round's words (To-dos, Chat),
 * its red dots and Settings in the studio menu kept. The Dashboard is there from the first day and is every role's home page again; Quotes lives in
 * Apps (off the menu until a studio turns it on, as Contractors); "Tools" reads "Apps". B2's Leads-first menu is a studio's own choice now (the
 * demo's, saved by repair R202; Urban Home's on their Settings › Menu). The roles' defaults are B2's, unchanged.
 * (the studio switch 2026-11-24 — lane PU, Vicky: "Demo Studio = OpenMaison's default; Urban Home Design = their settings") The demo studio shows
 * OpenMaison's menu again (repair R203 takes R202's row away); the Leads-first menu is Urban Home Design's, the prototype's second studio
 * (lib/studios/personas.ts).
 */
import { studioSlot } from '@/lib/studios/scope'
import { knobValue, type KnobKey, type KnobValue, type StudioKnobs } from '@/lib/studios/knobs'

export const MENU_KEY = 'menu'

export const MENU_ROLES = ['Owner', 'Admin', 'Manager', 'Designer', 'Marketing', 'Accounting'] as const
export type MenuRole = (typeof MENU_ROLES)[number]
/** The roles a studio ticks; Owners see everything that's on, Marketing and Accounting keep the app's own reach. */
export const TICKED_ROLES = ['Admin', 'Manager', 'Designer'] as const
export type TickedRole = (typeof TICKED_ROLES)[number]
export const isTicked = (r: MenuRole): r is TickedRole => (TICKED_ROLES as readonly string[]).includes(r)
/** A member's role as the menu reads it — a studio role stands on its built-in one; anything unknown reads as a Designer (the narrowest ticked). */
export const menuRoleOf = (role: string | null | undefined): MenuRole => ((MENU_ROLES as readonly string[]).includes(role ?? '') ? (role as MenuRole) : 'Designer')

/* (One Settings 2026-11-27 — Vicky's marks C1 · C2 · C10, "as recommended") `finance` and `reports` are places of their own; `company` is the menu's
   Settings — its key stays (stored menus, badge keys, `data-*`) */
export const PLACE_KEYS = ['leads', 'quotes', 'projects', 'todo', 'dashboard', 'contractors', 'issues', 'finance', 'reports', 'company', 'marketplace', 'qanvast-ops', 'credits', 'tools', 'messages', 'notifications', 'settings'] as const
export type PlaceKey = (typeof PLACE_KEYS)[number]
export const isPlaceKey = (v: unknown): v is PlaceKey => typeof v === 'string' && (PLACE_KEYS as readonly string[]).includes(v)

export type Place = {
  key: PlaceKey
  label: string
  icon: string
  /** Where it goes; Apps opens its panel instead, Settings its door */
  href?: string
  panel?: 'tools'
  /** (One Settings 2026-11-27, C3) a place whose address is decided at the press — Settings: the row this browser last opened, else Profile; on a
      phone the list (lib/settings/door.ts). It has no `href` of its own, so it is never a home page or a dock's page, as Company's panel wasn't. */
  door?: 'settings'
  /** Top of the menu, or its foot */
  zone: 'top' | 'foot'
  /** Always there for every role (the bell, Settings) */
  fixed?: boolean
  /** The ticked roles' defaults (Owners: always) */
  defaults: Record<TickedRole, boolean>
  /** Off for the whole studio until it's turned on (Contractors) — the Dashboard follows its own switch */
  offByDefault?: boolean
  /** The badge key in `railBadges` its dot reads */
  badge?: string
  /** A plain line under its name on Settings › Menu */
  help?: string
}

/* ── Call it… (Vicky 19 Nov: names from a short list written everywhere — no free-text rename, tabs follow their place) ── */

/** A place's name in every form the app writes it in. */
export type Noun = {
  key: string
  /** the menu's name, the page's title */
  place: string
  one: string; many: string; One: string; Many: string
  /** with its article: "a to-do", "an issue" */
  a: string; A: string
}
const noun = (key: string, place: string, one: string, many: string, a: string): Noun =>
  ({ key, place, one, many, One: one[0]!.toUpperCase() + one.slice(1), Many: many[0]!.toUpperCase() + many.slice(1), a, A: a[0]!.toUpperCase() + a.slice(1) })
/** The places a studio may call by another of OpenMaison's words, the first being OpenMaison's own. *(invented copy: the pairs are the words
    2.0 and 1.0 have used — Quotations is Urban Home's, Tasks 2.0's until 19 Nov, Tickets 2.0's until the calm build)* */
export const NAME_CHOICES = {
  quotes: [noun('quote', 'Quotes', 'quote', 'quotes', 'a quote'), noun('quotation', 'Quotations', 'quotation', 'quotations', 'a quotation')],
  todo: [noun('todo', 'To-dos', 'to-do', 'to-dos', 'a to-do'), noun('task', 'Tasks', 'task', 'tasks', 'a task')],   // (REG-5478, Vicky 19 Nov) the place is "To-dos"
  issues: [noun('issue', 'Issues', 'issue', 'issues', 'an issue'), noun('ticket', 'Tickets', 'ticket', 'tickets', 'a ticket')],
} as const satisfies Record<string, readonly Noun[]>
export type NamedPlace = keyof typeof NAME_CHOICES
export const isNamed = (k: string): k is NamedPlace => k in NAME_CHOICES
/** Every word a place has gone by — ⌘K finds a place by any of them. */
export const allWords = (k: NamedPlace): string => NAME_CHOICES[k].flatMap((n) => [n.one, n.many, n.place]).join(' ')

const ALL: Record<TickedRole, boolean> = { Admin: true, Manager: true, Designer: true }
/* (the studio knobs 2026-11-27, call 6 "All as recommended" — REG-7012) **What Designers see by default is the rail before 19 Nov again.** The menu
   round's B2 hid Issues, Marketplace, Qanvast Ops and the AI credits slot from Designers in EVERY studio — one studio's ask (Urban Home's) in the
   standard. At the 17 Nov handoff (`31ca1c68` components/shell/app-rail.tsx) a Designer's rail was every item the workspace opens: Dashboard · Tasks
   · Issues · Projects · Leads · Marketplace · Company · Qanvast Ops, and the foot's AI credits · Tools · Messages · Notifications · Settings. Those
   four places are ALL's again. Contractors did not exist then: it keeps its own rule (a studio turns it on; Designers unticked). Urban Home Design
   keeps the reach it has today — its saved menu stores `Designer: false` for the four (lib/studios/personas.ts; repair R207 for an older file). */
const NOT_DESIGNER: Record<TickedRole, boolean> = { Admin: true, Manager: true, Designer: false }

export const CONTRACTORS_HREF = '/projects?view=workload&of=contractors'

export const PLACES: Record<PlaceKey, Place> = {
  leads: { key: 'leads', label: 'Leads', icon: 'people_alt', href: '/leads', zone: 'top', defaults: ALL, badge: '/leads' },
  quotes: { key: 'quotes', get label() { return wordsFor('quotes').place }, icon: 'request_quote', href: '/quotes', zone: 'top', defaults: ALL, badge: 'tools', get help() { return `Every ${wordsFor('quotes').one} on the leads a member sees` } },
  projects: { key: 'projects', label: 'Projects', icon: 'business_center', href: '/projects', zone: 'top', defaults: ALL, badge: '/projects' },
  todo: { key: 'todo', get label() { return wordsFor('todo').place }, icon: 'task_alt', href: '/tasks', zone: 'top', defaults: ALL, badge: '/tasks' },
  dashboard: { key: 'dashboard', label: 'Dashboard', icon: 'dashboard', href: '/dashboard', zone: 'top', defaults: ALL },
  contractors: { key: 'contractors', label: 'Contractors', icon: 'home_repair_service', href: CONTRACTORS_HREF, zone: 'top', defaults: NOT_DESIGNER, offByDefault: true, badge: 'contractors', help: 'Projects › Workload › Contractors, on the menu' },
  issues: { key: 'issues', get label() { return wordsFor('issues').place }, icon: 'handyman', href: '/tickets', zone: 'top', defaults: ALL, badge: '/tickets' },   // (the studio knobs 2026-11-27, call 6 — REG-7012) Designers see it again, as before 19 Nov
  /* (One Settings 2026-11-27 — C10) Finance and Reports, the daily money work, are places of their own — Company's sections until now (REG-1360 ·
     1361). Their defaults are Company's; a saved menu that predates them gives them Company's place and ticks at read time (`parseMenu`). Finance's
     dot is the money waiting on an Owner's or an Admin's OK (`company:finance`, the Company panel's Finance row's count) *(invented copy: Finance's
     line)* */
  finance: { key: 'finance', label: 'Finance', icon: 'finance', href: '/company/finance', zone: 'top', defaults: ALL, badge: 'company:finance', help: 'Own commission always opens' },   // (One Settings 2026-11-27) one line at a desk, two at most on a tablet
  reports: { key: 'reports', label: 'Reports', icon: 'analytics', href: '/company/reports', zone: 'top', defaults: ALL },
  /* (One Settings 2026-11-27 — C1 · C2 · C3) **Company's item is Settings**: the studio's settings in one place (Company's pages and Settings'
     modules, one list). No panel: a press opens its door (`door`). Who sees it, its ticks and its page reach are Company's, as they were; its dot
     is Company's approvals but the money's (templates, the Price book, AI credits asks). *(invented copy: its line)* */
  company: { key: 'company', label: 'Settings', icon: 'settings', door: 'settings', zone: 'top', defaults: ALL, badge: '/company', help: 'Ticks: who opens its pages' }   /* (REG-7169) its ⓘ on Settings › Menu names them */,   // (One Settings 2026-11-27) its name says the rest; one line at a desk, two at most on a tablet
  marketplace: { key: 'marketplace', label: 'Marketplace', icon: 'storefront', href: '/marketplace', zone: 'top', defaults: ALL },   // (REG-7012)
  'qanvast-ops': { key: 'qanvast-ops', label: 'Qanvast Ops', icon: 'account_balance', href: '/qanvast-ops', zone: 'top', defaults: ALL },   // (REG-7012)
  credits: { key: 'credits', label: 'AI credits', icon: 'diamond', zone: 'foot', defaults: ALL },   // (REG-7012) its "Hidden for Designers by default" line went with the default
  tools: { key: 'tools', label: 'Apps', icon: 'apps', panel: 'tools', zone: 'foot', defaults: ALL,   // (the menu default, 2026-11-23 — REG-6112, Vicky: "change the Tools to Apps") the key, the panel and every address stay
           /* (Vicky's pending calls 2026-11-25, R10-16 — REG-6600) unticking Apps for a role hides the panel only: Quote X-Ray, the AI Visualizer,
              the 3D Space Planner, Floorplan to 3D and Meeting Copilot still open from a lead's or a project's links and from their address — the
              row says so *(invented copy)* */
           help: 'Its tools still open from a lead or a project' },
  messages: { key: 'messages', label: 'Chat', icon: 'chat',   // (the menu, 2026-11-19 — REG-5477, Vicky: "change this to Chat")
                href: '/chat', zone: 'foot', defaults: ALL, badge: '/chat', help: 'Designers keep it: a lead’s client conversation' },
  notifications: { key: 'notifications', label: 'Notifications', icon: 'notifications', zone: 'foot', fixed: true, defaults: ALL, badge: 'notifications', help: 'Always there' },
  /* (REG-5476) · (One Settings 2026-11-27, C2) the same Settings as the menu's — its line says which is which on Settings › Menu *(invented copy)* */
  settings: { key: 'settings', label: 'Settings', icon: 'settings', href: '/settings', zone: 'foot', fixed: true, defaults: ALL, help: 'The same page, above Sign out' },
}

/** A line between groups, in the top zone's order. */
export type LineKey = `line:${string}`
export const isLineKey = (v: unknown): v is LineKey => typeof v === 'string' && /^line:[a-z0-9-]{1,24}$/.test(v)
export type Slot = PlaceKey | LineKey

/* (the menu default, 2026-11-23 — REG-6110) the rail before the menu round (REG-466 · REG-2524 · REG-919 · S22 · S24 · REG-484), no lines; the two
   places it never had wait where they'd come in — Contractors after Projects (it opens Projects › Workload), Quotes after Leads — both off */
/* (One Settings 2026-11-27 — C10) …Marketplace · Finance · Reports · Settings (Company's key, in its place) · Qanvast Ops */
export const DEFAULT_TOP: readonly Slot[] = ['dashboard', 'todo', 'issues', 'projects', 'contractors', 'leads', 'quotes', 'marketplace', 'finance', 'reports', 'company', 'qanvast-ops']
/** (One Settings 2026-11-27 — C10) The places that left Company: a saved menu that predates them gives each Company's place (just before it) and
    Company's ticks — on/off, roles, dot — when it is read, so nobody sees more or less than they did (`parseMenu`; nothing is written). */
export const FROM_COMPANY: readonly PlaceKey[] = ['finance', 'reports']
export const DEFAULT_FOOT: readonly PlaceKey[] = ['credits', 'tools', 'messages', 'notifications', 'settings']

/** The studio's choices — only what differs from OpenMaison's menu is stored. */
export type MenuConfig = {
  top: Slot[]
  foot: PlaceKey[]
  /** who sees a place, per ticked role, where it differs from the default */
  roles: Partial<Record<PlaceKey, Partial<Record<TickedRole, boolean>>>>
  /** a place turned on or off for the whole studio (unset = the default: on; Contractors off; the Dashboard by its switch) */
  on: Partial<Record<PlaceKey, boolean>>
  /** the Dashboard comes in with the studio's first project */
  dashboardAuto: boolean
  /** each role's home page, where it differs from the default */
  homes: Partial<Record<MenuRole, PlaceKey>>
  /** places whose dot the studio turned off */
  noDot: PlaceKey[]
  /** what the studio calls a place, where it chose another of OpenMaison's words (Call it…) */
  names: Partial<Record<NamedPlace, string>>
  /** a lead's and a project's tabs: who sees each, where it differs from the default (every role sees every tab) */
  tabs: { lead: Partial<Record<LeadTabKey, Partial<Record<TickedRole, boolean>>>>; project: Partial<Record<ProjectTabKey, Partial<Record<TickedRole, boolean>>>> }
  /** the tab a lead and a project open on for a role, where it isn't the Overview */
  opensOn: { lead: Partial<Record<MenuRole, LeadTabKey>>; project: Partial<Record<MenuRole, ProjectTabKey>> }
  /** (the standard page 2026-11-25 — REG-6454) a project's page: OpenMaison's standard (the Overview first, seven tabs) or Schedule first (Urban
      Home's ask: no Overview, five tabs, the tab row's popups, each tab's top) */
  projectPage: ProjectPage
  /** (the standard page 2026-11-25 — REG-6455) where the Leads and Projects listings open: on the open ones (OpenMaison's standard) or on all of them */
  listsOpenOn: ListsOpenOn
}

/* ── (the standard page 2026-11-25 — REG-6453 · 6454 · 6455, Vicky: "our default should have default what we had earlier" — his pick "Demo back to
   earlier") Two studio settings, kept in the menu's value (no migration). The default studio — and every new one — shows OpenMaison's standard: a
   project opens on its Overview with the seven tabs (Overview · To-dos · Schedule · Client · Design · Payments · Files & notes), Notes & logs and
   Activity are views, and the Leads and Projects listings open on the open ones. Urban Home Design's ask is an option behind them: Schedule first
   (round 9's page, REG-6130…6254) and the listings on All. Missing reads as the standard. ── */
export type ProjectPage = 'standard' | 'schedule'
export type ListsOpenOn = 'open' | 'all'

/* ── A lead's and a project's tabs per role (Vicky 19 Nov, way A: Settings › Menu holds which places AND which tabs each role sees) ── */

/** A lead's tabs after its Overview, by slug (lib/leads/stage-policy.ts DETAIL_TABS) — the Overview is always there. */
export const LEAD_TAB_KEYS = ['tasks', 'quotes', 'contracts', 'files', 'notes', 'meetings', 'questionnaire', 'activity'] as const
export type LeadTabKey = (typeof LEAD_TAB_KEYS)[number]
/** A project's tabs, by group (lib/projects/tabs.ts PROJECT_TAB_GROUPS) — a group's views follow it. (the project page 2026-11-24, P1 · P2) The
    stored keys are unchanged: `schedule` is the project's home now (always there, as the Overview was), and `tasks` is the tick of Schedule's
    To-dos view (and the to-dos column beside the timeline); `files` also governs Notes & logs on the standard page — (Vicky's pending calls
    2026-11-25, STD-5) never Activity, which follows the project's reach. */
export const PROJECT_TAB_KEYS = ['tasks', 'schedule', 'client', 'design', 'money', 'files', 'notes'] as const   // (the standard page 2026-11-25 — REG-6493) + Schedule first's Notes & logs tab
export type ProjectTabKey = (typeof PROJECT_TAB_KEYS)[number]
/** Each project view's tab (the strip's groups) — kept in step with PROJECT_TAB_GROUPS (lib/menu/tabs.ts checks it). */
export const PROJECT_VIEW_TAB: Record<string, ProjectTabKey> = {
  /* Compliance follows the To-dos tick on both pages: the To-dos tab's second view on OpenMaison's standard page (simplify S-06), and on Schedule
     first (the standard page 2026-11-25 — Vicky's addition) the full To-dos' second view, opened from the Schedule's Open to-dos card (it followed
     the Schedule's tick in round 9, P3) */
  tasks: 'tasks', compliance: 'tasks', schedule: 'schedule', updates: 'client', messages: 'client', tickets: 'client', meetings: 'client', questionnaire: 'client',
  choices: 'design', 'floor-plan': 'design', designs: 'design', money: 'money', files: 'files', notes: 'files',
  /* (Vicky's pending calls 2026-11-25, STD-5) Activity is no tab's: it follows the project's own reach on both pages (`projectViewTab`) */
}
/** (the standard page 2026-11-25) A project view's tab on the studio's page. On Schedule first Notes & logs is a tab of its own with its own tick
    (REG-6493); on OpenMaison's standard page it follows Files & notes' tick, as before. (Vicky's pending calls 2026-11-25, STD-5 — as recommended)
    Activity — the header ⋮'s popup, read-only history — follows the project's own reach on BOTH pages: no tab's tick (undefined), so every role
    that opens the project reads it (Accounting keeps their reach of a project, `ACCOUNTING_PROJECT_SLUGS`). The ⋮'s row, `/activity`,
    `?panel=activity`, every door and the server's read (app/projects/panel-actions.ts) ask this one answer. */
export const projectViewTab = (slug: string, s: MenuState = installed()): ProjectTabKey | undefined =>
  slug === 'activity' ? undefined : projectPageOf(s) === 'schedule' && slug === 'notes' ? 'notes' : PROJECT_VIEW_TAB[slug]
export type TabKind = 'lead' | 'project'
/** (REG-5471) The two rows of Roles & access' What each role can do that are about places — kept on Settings › Menu now, enforced as before. */
export const MENU_ROLE_ROWS = ['insights', 'project-workload'] as const
const isLeadTab = (v: unknown): v is LeadTabKey => typeof v === 'string' && (LEAD_TAB_KEYS as readonly string[]).includes(v)
const isProjectTab = (v: unknown): v is ProjectTabKey => typeof v === 'string' && (PROJECT_TAB_KEYS as readonly string[]).includes(v)

/* (the menu default, 2026-11-23) OpenMaison's menu turns two places on and off for the studio: **the Dashboard on from the first day** (REG-6113 —
   not waiting for the studio's first project; a studio that wants it to wait turns Bring in the Dashboard with the first project on) and **Quotes
   off — it lives in Apps** (REG-6111; one press in Settings › Menu puts it on the menu). Both are the default's own `on`, not the places' own
   defaults, so a menu a studio has already saved (it carries its own `on`, saveMenu writes the whole of it) keeps Quotes where it was. */
export const DEFAULT_MENU: MenuConfig = { top: [...DEFAULT_TOP], foot: [...DEFAULT_FOOT], roles: {}, on: { dashboard: true, quotes: false }, dashboardAuto: false, homes: {}, noDot: [], names: {}, tabs: { lead: {}, project: {} }, opensOn: { lead: {}, project: {} }, projectPage: 'standard', listsOpenOn: 'open' }

/** Facts about the studio the menu reads: whether it has a project yet (the Dashboard's switch). */
export type MenuFacts = { hasProject: boolean }
/** (the studio knobs 2026-11-27) `knobs` — the studio's per-studio knobs (lib/studios/knobs.ts), read and installed with its menu; absent = every knob
    at OpenMaison's standard. */
export type MenuState = { config: MenuConfig; facts: MenuFacts; knobs?: StudioKnobs }
export const DEFAULT_STATE: MenuState = { config: DEFAULT_MENU, facts: { hasProject: true }, knobs: {} }

/** A place can move between the top and the foot — not the AI credits slot (it is drawn for the foot) and not the bell or Settings. */
export const movable = (k: PlaceKey): boolean => !PLACES[k].fixed && k !== 'credits'
/** At most this many lines on the menu. */
export const MAX_LINES = 6

/** Read a stored value: anything unknown is dropped, every place appears exactly once (a missing one returns at its default spot), the bell and
    Settings close the foot in their own order. */
export function parseMenu(v: unknown): MenuConfig {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
  const seen = new Set<string>()
  const top: Slot[] = []
  for (const s of Array.isArray(o.top) ? o.top : DEFAULT_TOP) {   // nothing stored yet: OpenMaison's order, its lines included
    if (((isPlaceKey(s) && (PLACES[s].zone === 'top' || movable(s))) || (isLineKey(s) && top.filter(isLineKey).length < MAX_LINES)) && !seen.has(s)) { seen.add(s); top.push(s) }
  }
  const foot: PlaceKey[] = []
  for (const s of Array.isArray(o.foot) ? o.foot : DEFAULT_FOOT) if (isPlaceKey(s) && !PLACES[s].fixed && (PLACES[s].zone === 'foot' || movable(s)) && !seen.has(s)) { seen.add(s); foot.push(s) }
  /* (One Settings 2026-11-27 — C10) the places a stored value doesn't list yet: Finance and Reports left Company after it was saved */
  const listed = new Set<unknown>([...(Array.isArray(o.top) ? o.top : []), ...(Array.isArray(o.foot) ? o.foot : [])])
  const predates = FROM_COMPANY.filter((k) => !listed.has(k))
  for (const k of DEFAULT_TOP) if (isPlaceKey(k) && !FROM_COMPANY.includes(k) && !seen.has(k)) { top.splice(Math.min(DEFAULT_TOP.indexOf(k), top.length), 0, k); seen.add(k) }
  /* …each goes just before Company, wherever the studio keeps it (the top, or the foot), in OpenMaison's order */
  const fresh = FROM_COMPANY.filter((k) => !seen.has(k))
  if (fresh.length) {
    const zone = !top.includes('company') && foot.includes('company') ? foot : top
    const at = zone.indexOf('company')
    zone.splice(at < 0 ? zone.length : at, 0, ...fresh)
    for (const k of fresh) seen.add(k)
  }
  for (const k of DEFAULT_FOOT) if (!seen.has(k) && !PLACES[k].fixed) { foot.splice(Math.min(DEFAULT_FOOT.indexOf(k), foot.length), 0, k); seen.add(k) }
  for (const k of DEFAULT_FOOT) if (PLACES[k].fixed) foot.push(k)
  const roles: MenuConfig['roles'] = {}
  const ro = (o.roles && typeof o.roles === 'object' ? o.roles : {}) as Record<string, unknown>
  for (const [k, r] of Object.entries(ro)) {
    if (!isPlaceKey(k) || PLACES[k].fixed || !r || typeof r !== 'object' || predates.includes(k)) continue
    for (const t of TICKED_ROLES) { const b = (r as Record<string, unknown>)[t]; if (typeof b === 'boolean' && b !== PLACES[k].defaults[t]) (roles[k] ??= {})[t] = b }
  }
  /* (One Settings 2026-11-27 — C10) …and Company's ticks: who sees it (its roles), whether it is on for the studio, its dot — read, never written;
     a Settings › Menu save then stores them like any other place's */
  for (const k of predates) {
    const r = ro.company
    if (!r || typeof r !== 'object') continue
    for (const t of TICKED_ROLES) { const b = (r as Record<string, unknown>)[t]; if (typeof b === 'boolean' && b !== PLACES[k].defaults[t]) (roles[k] ??= {})[t] = b }
  }
  const on: MenuConfig['on'] = {}
  /* nothing stored yet: OpenMaison's (the Dashboard on) — a stored menu always carries its own (saveMenu writes the whole of it) */
  const oo = (o.on && typeof o.on === 'object' ? o.on : 'on' in o ? {} : DEFAULT_MENU.on) as Record<string, unknown>
  for (const [k, b] of Object.entries(oo)) if (isPlaceKey(k) && !PLACES[k].fixed && typeof b === 'boolean' && !predates.includes(k)) on[k] = b
  for (const k of predates) if (typeof oo.company === 'boolean') on[k] = oo.company
  /* nothing stored for the Dashboard (no switch, no choice): OpenMaison's — on from the first day (REG-6113) */
  if (typeof o.dashboardAuto !== 'boolean' && on.dashboard === undefined) on.dashboard = DEFAULT_MENU.on.dashboard
  const homes: MenuConfig['homes'] = {}
  const ho = (o.homes && typeof o.homes === 'object' ? o.homes : {}) as Record<string, unknown>
  /* (the bug-hunt 2026-11-21, R3-4) Accounting's home is OpenMaison's (the books — `homeOfRole`), never the studio's to set */
  for (const [r, k] of Object.entries(ho)) if ((MENU_ROLES as readonly string[]).includes(r) && r !== 'Accounting' && isPlaceKey(k) && homeable(k)) homes[r as MenuRole] = k
  const storedNoDot = Array.isArray(o.noDot) ? o.noDot : []
  const noDot = [...storedNoDot.filter((k) => !predates.includes(k as PlaceKey)), ...(storedNoDot.includes('company') ? predates : [])].filter((k): k is PlaceKey => isPlaceKey(k) && !!PLACES[k].badge)   // (One Settings, C10) Company's dot off: Finance's too
  const names: MenuConfig['names'] = {}
  const no = (o.names && typeof o.names === 'object' ? o.names : {}) as Record<string, unknown>
  for (const [k, v] of Object.entries(no)) if (isNamed(k) && typeof v === 'string' && v !== NAME_CHOICES[k][0].key && NAME_CHOICES[k].some((n) => n.key === v)) names[k] = v
  const tabs: MenuConfig['tabs'] = { lead: {}, project: {} }
  const to = (o.tabs && typeof o.tabs === 'object' ? o.tabs : {}) as Record<string, unknown>
  for (const kind of ['lead', 'project'] as const) {
    const t = (to[kind] && typeof to[kind] === 'object' ? to[kind] : {}) as Record<string, unknown>
    for (const [k, r] of Object.entries(t)) {
      if (!(kind === 'lead' ? isLeadTab(k) : isProjectTab(k)) || !r || typeof r !== 'object') continue
      for (const role of TICKED_ROLES) { const b = (r as Record<string, unknown>)[role]; if (b === false) ((tabs[kind] as Record<string, Partial<Record<TickedRole, boolean>>>)[k] ??= {})[role] = false }
    }
  }
  const opensOn: MenuConfig['opensOn'] = { lead: {}, project: {} }
  const oo2 = (o.opensOn && typeof o.opensOn === 'object' ? o.opensOn : {}) as Record<string, unknown>
  for (const kind of ['lead', 'project'] as const) {
    const t = (oo2[kind] && typeof oo2[kind] === 'object' ? oo2[kind] : {}) as Record<string, unknown>
    /* (the bug-hunt 2026-11-21, R3-4) …nor where Accounting opens a record (Payments), nor a project for Marketing, who never opens one — the
       page shows those as OpenMaison's; only a crafted save could send them */
    for (const [r, k] of Object.entries(t)) if ((MENU_ROLES as readonly string[]).includes(r) && r !== 'Accounting' && !(kind === 'project' && r === 'Marketing') && (kind === 'lead' ? isLeadTab(k) : isProjectTab(k))) (opensOn[kind] as Record<string, string>)[r] = k as string
  }
  /* (the standard page 2026-11-25) anything but Urban Home's option reads as OpenMaison's standard */
  const projectPage: ProjectPage = o.projectPage === 'schedule' ? 'schedule' : 'standard'
  const listsOpenOn: ListsOpenOn = o.listsOpenOn === 'all' ? 'all' : 'open'
  return { top, foot, roles, on, dashboardAuto: typeof o.dashboardAuto === 'boolean' ? o.dashboardAuto : DEFAULT_MENU.dashboardAuto, homes, noDot: [...new Set(noDot)], names, tabs, opensOn, projectPage, listsOpenOn }
}

/** A place can be a home page when it is a page (not a panel, not the bell or the credits slot). */
export const homeable = (k: PlaceKey): boolean => !!PLACES[k].href && k !== 'contractors'

/** Whether a place is on for the whole studio. */
export function placeOn(s: MenuState, k: PlaceKey): boolean {
  const p = PLACES[k]
  if (p.fixed) return true
  if (k === 'qanvast-ops' && knobOf('qanvastPartner', s) === 'off') return false   // (the sales demo 2026-11-30, W-01) a studio that isn't a Qanvast partner never meets the place
  const set = s.config.on[k]
  if (typeof set === 'boolean') return set
  if (k === 'dashboard') return s.config.dashboardAuto && s.facts.hasProject
  return !p.offByDefault
}

/** The ticked roles' answer for a place, before the studio's on/off (Owners: always yes). */
export function roleTick(s: MenuState, k: PlaceKey, r: TickedRole): boolean {
  const set = s.config.roles[k]?.[r]
  return typeof set === 'boolean' ? set : PLACES[k].defaults[r]
}

/**
 * Whether the menu lets this role see a place. Marketing and Accounting are answered by the app's own reach (lib/settings/roles.ts `opensPath`)
 * on top of this — here they only lose what the studio turned off for everyone.
 */
export function placeShows(s: MenuState, k: PlaceKey, role: string | null | undefined): boolean {
  const p = PLACES[k]
  if (p.fixed) return true
  if (!placeOn(s, k)) return false
  const r = menuRoleOf(role)
  if (r === 'Owner' || r === 'Marketing' || r === 'Accounting') return true
  return roleTick(s, k, r)
}

/** A row of the drawn menu: a place, or a line between two groups that both have something for this role. */
export type MenuRow = { kind: 'place'; place: Place } | { kind: 'line'; key: LineKey }

/** The top zone as a role sees it: its places in order, a line only between two groups the role sees something in. */
export function menuRows(s: MenuState, role: string | null | undefined, opens: (p: Place) => boolean = () => true): MenuRow[] {
  const out: MenuRow[] = []
  let pendingLine: LineKey | null = null
  for (const slot of s.config.top) {
    if (isLineKey(slot)) { if (out.length) pendingLine = slot; continue }
    const p = PLACES[slot]
    if (inStudioMenu(s, slot)) continue   // (REG-7084) a place the studio keeps in the studio menu: drawn there, its line goes with it
    if (!placeShows(s, slot, role) || !opens(p)) continue
    if (pendingLine) { out.push({ kind: 'line', key: pendingLine }); pendingLine = null }
    out.push({ kind: 'place', place: p })
  }
  return out
}
/** (REG-5476, Vicky 19 Nov: "move Settings inside the studio just above the sign out") places drawn in the studio block's menu, not the rail's foot */
export const IN_STUDIO_MENU: readonly PlaceKey[] = ['settings']
/** (REG-7084, Vicky 2026-11-27 — "for urban home the company tab can be inside the studio pop over window, just above the setting tab" · "also
    for urban home move the marketplace tab within the studio popover window") What the studio block's menu holds, in its order: Settings alone
    (OpenMaison's standard until 28 Nov), or — the studio's knob `menu.studio_menu`, retired 28 Nov (below) — Marketplace and Company above it. A place there leaves the rail and the
    phone's dock and More; who sees it (`placeShows`), its page (`menuOpens`), its keys and ⌘K are untouched.
    (One Settings 2026-11-27 — C14) Company is the menu's Settings now: the knob keeps it off the menu, and the studio menu draws Marketplace, then
    its one Settings row (the keys stay — `company` is listed here, so `menuRows` leaves it out). */
/* (the studio menu 2026-11-28 — REG-7194, Vicky: "there are two settings: one outside and one inside the studio popover. I just want one and that
   should be inside the popover as it is today and remove from the sidebar. Also, move the marketplace and report inside the popover window")
   **OpenMaison's standard for every studio**: the studio menu holds Marketplace, Reports, then its one Settings row (the menu's Settings, Company's
   key) — they leave the rail, the phone's dock and More. Urban Home's knob (REG-7084) asked for Marketplace and Settings there; the standard now
   holds both, and Reports, so the knob is retired (lib/studios/knobs.ts) and its stored value is no longer read. Who sees each (`placeShows`), its
   page (`menuOpens`), its keys (G R, G S) and ⌘K are untouched. */
export const STUDIO_MENU_KEYS: readonly PlaceKey[] = ['marketplace', 'reports', 'company', ...IN_STUDIO_MENU]
export function studioMenuKeys(): readonly PlaceKey[] {
  return STUDIO_MENU_KEYS
}
export const inStudioMenu = (_s: MenuState, k: PlaceKey): boolean => STUDIO_MENU_KEYS.includes(k)
/** (REG-7084) The places the studio menu draws above Settings for this role, in order — the ones it sees and opens (Settings draws itself).
    (One Settings 2026-11-27 — C14) never the menu's Settings (`company`): where the studio keeps it in the studio menu, it IS that menu's one
    Settings row, which carries its count (`settingsInStudioMenu`) — never two "Settings" rows in one menu. */
export function studioMenuPlaces(s: MenuState, role: string | null | undefined, opens: (p: Place) => boolean = () => true): Place[] {
  return STUDIO_MENU_KEYS.filter((k) => !IN_STUDIO_MENU.includes(k) && k !== 'company' && placeShows(s, k, role)).map((k) => PLACES[k]).filter(opens)
}
/** (One Settings 2026-11-27 — C14) Whether the studio keeps the menu's Settings in the studio menu (Urban Home's knob; every studio since 28 Nov,
    REG-7194) — then the studio menu's Settings row wears what waits there, and the studio block its dot. */
export const settingsInStudioMenu = (s: MenuState = installed()): boolean => inStudioMenu(s, 'company')
/** The foot as a role sees it, in order — Settings sits in the studio menu instead. */
export function footPlaces(s: MenuState, role: string | null | undefined, opens: (p: Place) => boolean = () => true): Place[] {
  return s.config.foot.filter((k) => !inStudioMenu(s, k) && placeShows(s, k, role)).map((k) => PLACES[k]).filter(opens)
}

/** The place a page belongs to — only a place's own page: a list or a hub, never a record opened from it. */
export function placeOfPath(path: string): PlaceKey | null {
  const p = path.split('?')[0]!.split('#')[0]!.replace(/\/+$/, '') || '/'
  if (p === '/leads') return 'leads'
  if (p === '/quotes') return 'quotes'
  if (p === '/projects') return 'projects'
  if (p === '/tasks') return 'todo'
  if (p === '/dashboard') return 'dashboard'
  if (p === '/tickets') return 'issues'
  if (p === '/chat' || p.startsWith('/chat/')) return 'messages'
  if (p === '/marketplace' || p.startsWith('/marketplace/')) return 'marketplace'
  /* a Hangout's own page is a record — the designers at its tables work their chats there, and the Dashboard's day opens it (a bug fix: hiding
     Qanvast Ops closed it for them); its page keeps its own role rules */
  if (/^\/qanvast-ops\/hangouts\/[^/]+/.test(p)) return null
  if (p === '/qanvast-ops' || p.startsWith('/qanvast-ops/')) return 'qanvast-ops'
  /* Company's sections — but a member's own commission, which is theirs whatever the menu shows (the consistency round 2026-11-25 — REG-6385, a
     bug fix: the page is `/company/finance/commissions`, which the rule's `commission(/|$)` never matched, so a studio that hides Company from
     Designers closed their own commission too) */
  if (/^\/company\/finance\/commissions?(\/|$)/.test(p)) return null
  /* (One Settings 2026-11-27 — C10) Finance and Reports are places of their own; every other Company page is a row of Settings (`company`) */
  if (p === '/company/finance' || p.startsWith('/company/finance/')) return 'finance'
  if (p === '/company/reports' || p.startsWith('/company/reports/')) return 'reports'
  if (p === '/company' || p.startsWith('/company/')) return 'company'
  return null
}

/** The address a place's own page lives at (a panel has none). */
export const placeHref = (k: PlaceKey): string | null => PLACES[k].href ?? null

/* ── installed state: the server puts the studio's menu in place for each request (lib/menu/queries.ts), the browser at the shell's render ── */
/* (the studio switch 2026-11-24 — lane PU) one menu per studio on the server, as each browser holds its own studio (lib/studios/scope.ts) */
const slot = studioSlot<MenuState>(DEFAULT_STATE)
const installed = (): MenuState => slot.get()
export function installMenu(s: MenuState | null | undefined): void { slot.set(s ?? DEFAULT_STATE) }
export const currentMenu = (): MenuState => installed()

/** (the standard page 2026-11-25 — REG-6454) The studio's project page — read wherever a project's page, its ghost, its doors or Settings › Menu
    draw it: OpenMaison's standard unless the studio chose Schedule first. */
/** (the studio knobs 2026-11-27) A studio knob's value for the installed studio — its stored value, else OpenMaison's standard. The one way a page,
    a ghost or a rule reads a knob (lib/studios/knobs.ts `knobValue`). */
export const knobOf = <K extends KnobKey>(key: K, s: MenuState = installed()): KnobValue<K> => knobValue(s.knobs, key)
/* (the studio knobs 2026-11-27) the two settings that became knobs keep their old home as a fallback while a studio's row predates the knob */
const storedKnob = (s: MenuState, key: KnobKey): boolean => !!s.knobs && Object.prototype.hasOwnProperty.call(s.knobs, key)
export const projectPageOf = (s: MenuState = installed()): ProjectPage =>
  storedKnob(s, 'projects.page') ? (knobOf('projects.page', s) === 'schedule_first' ? 'schedule' : 'standard') : s.config.projectPage === 'schedule' ? 'schedule' : 'standard'
/** (the standard page 2026-11-25 — REG-6455) Where the Leads and Projects listings open — on the open ones unless the studio chose All. */
export const listsOpenOnOf = (s: MenuState = installed()): ListsOpenOn =>
  storedKnob(s, 'lists.open_on') ? knobOf('lists.open_on', s) : s.config.listsOpenOn === 'all' ? 'all' : 'open'
/* (the studio knobs 2026-11-27 — REG-7004) Settings › Menu no longer writes these two into the menu (a project's page is OpenMaison's to set, the
   lists' choice is the knob `lists.open_on`); the fields stay readable, and these stay for a stored menu that still carries them */
export const withProjectPage = (c: MenuConfig, v: ProjectPage): MenuConfig => ({ ...c, projectPage: v })
export const withListsOpenOn = (c: MenuConfig, v: ListsOpenOn): MenuConfig => ({ ...c, listsOpenOn: v })

/** What the studio calls a place, in every form — read wherever the place is named: the menu, its page, a lead's and a project's tab, buttons,
    ⌘K and the bell. OpenMaison's own word until the studio chooses another. */
export function wordsFor(k: NamedPlace, s: MenuState = installed()): Noun {
  const set = s.config.names?.[k]
  return NAME_CHOICES[k].find((n) => n.key === set) ?? NAME_CHOICES[k][0]
}
/** "1 to-do" · "3 to-dos" — in the studio's word. */
export const countOf = (n: number, k: NamedPlace, s: MenuState = installed()): string => { const w = wordsFor(k, s); return `${n} ${n === 1 ? w.one : w.many}` }

/** Whether the studio's menu lets this role open an address — a hidden place's own page is closed (Owners: only what's off for everyone).
    (the menu default, 2026-11-23 — REG-6111) A place that lives in Apps too (`IN_APPS`) keeps its page off the menu: its tile is its door, so only
    a role the studio unticked loses it. */
export function menuOpens(role: string | null | undefined, path: string, s: MenuState = installed()): boolean {
  const k = placeOfPath(path)
  if (k) return placeShows(s, k, role) || (inApps(s, k) && appsShows(s, k, role))
  const t = tabOfPath(path, s)   // a lead's or a project's tab the studio's menu closes for the role
  return t ? tabShows(s, t.kind, t.key, role) : true
}

/** Where a role lands: the studio's choice if the role sees it, else the Dashboard for Owners and Admins when it's on, else Leads, else the first place it sees.
    (the menu default, 2026-11-23 — REG-6114) …and the Dashboard for every role that sees it while it sits above Leads on the menu — OpenMaison's
    menu, as before the menu round, when the Dashboard was every role's front door (`homeOfRole`); a Leads-first menu lands the team on Leads. */
export function menuHome(role: string | null | undefined, s: MenuState = installed()): string {
  const r = menuRoleOf(role)
  const set = s.config.homes[r]
  if (set && homeable(set) && placeShows(s, set, role)) return PLACES[set].href!
  if ((r === 'Owner' || r === 'Admin') && placeShows(s, 'dashboard', role)) return '/dashboard'
  if (placeShows(s, 'dashboard', role) && dashboardFirst(s)) return '/dashboard'
  if (placeShows(s, 'leads', role)) return '/leads'
  const first = s.config.top.find((k): k is PlaceKey => isPlaceKey(k) && homeable(k) && placeShows(s, k, role))
  return first ? PLACES[first].href! : '/tasks'
}

/** (the menu default, 2026-11-23 — REG-6111, Vicky: "let the quotes be inside the tool") The places that have a tile in Apps too — Quotes, the
    studio's list of every quote. Off the menu (OpenMaison's menu leaves Quotes off) such a place sits in Apps: its page still opens for the roles
    the studio ticks, and Settings › Menu says "In Apps" rather than "Off for the studio". */
export const IN_APPS: readonly PlaceKey[] = ['quotes']
/** Whether a place sits in Apps rather than on the menu: one with a tile there, off the menu for the studio. */
export const inApps = (s: MenuState, k: PlaceKey): boolean => IN_APPS.includes(k) && !placeOn(s, k)
/** Whether a role opens a place from its tile in Apps: the role's tick (Owners, Marketing and Accounting as `placeShows` answers them). */
export function appsShows(s: MenuState, k: PlaceKey, role: string | null | undefined): boolean {
  const r = menuRoleOf(role)
  return r === 'Owner' || r === 'Marketing' || r === 'Accounting' || roleTick(s, k, r)
}

/** Whether a place wears its dot (the studio may turn a place's dot off). */
export const dotOn = (s: MenuState, k: PlaceKey): boolean => !s.config.noDot.includes(k)

/** Whether a role sees a lead's or a project's tab. Owners see every tab; Marketing and Accounting keep the app's own reach (`opensPath`,
    `opensProjectView`); the Overview is always there. */
export function tabShows(s: MenuState, kind: TabKind, key: string, role: string | null | undefined): boolean {
  const r = menuRoleOf(role)
  if (!key || r === 'Owner' || r === 'Marketing' || r === 'Accounting') return true
  if (kind === 'project' && key === projectHomeKey(s)) return true   // (the project page 2026-11-24, P1) Schedule first: the project's home is always there, as the Overview was
  const set = (s.config.tabs?.[kind] as Record<string, Partial<Record<TickedRole, boolean>>> | undefined)?.[key]?.[r]
  return set !== false
}
/** Whether a role sees a project's view (by its slug — '' is the Overview): its tab's answer. */
export const projectViewShows = (s: MenuState, slug: string, role: string | null | undefined): boolean => tabShows(s, 'project', projectViewTab(slug, s) ?? '', role)
/** (the project page 2026-11-24, P1) A project's home on Schedule first — the tab it opens on unless the studio chose another for the role. */
export const PROJECT_HOME: ProjectTabKey = 'schedule'
/** (the standard page 2026-11-25) The tab a project opens on when the studio chose none for the role: its Overview ('') on OpenMaison's standard
    page, the Schedule on Schedule first. */
export const projectHomeKey = (s: MenuState = installed()): '' | ProjectTabKey => (projectPageOf(s) === 'schedule' ? PROJECT_HOME : '')
/** The tab a role opens a lead or a project on: the studio's choice while the role sees it, else a lead's Overview ('') — and a project's home
    (`projectHomeKey`: its Overview on OpenMaison's standard page; on Schedule first — the project page 2026-11-24, P1 — the Schedule, where a
    stored `'tasks'`, the To-dos tab, reads as the Schedule it is a view of there). */
export function opensOnFor(s: MenuState, kind: TabKind, role: string | null | undefined): string {
  const k = (s.config.opensOn?.[kind] as Record<string, string> | undefined)?.[menuRoleOf(role)]
  if (kind === 'project' && projectPageOf(s) === 'schedule') return k && k !== 'tasks' && tabShows(s, kind, k, role) ? k : PROJECT_HOME
  return k && tabShows(s, kind, k, role) ? k : ''
}
/** A record's tab address the menu closes for a role — a lead's `/leads/<id>/<tab>` or a project's `/projects/<id>/<view>` page itself, never
    a record inside it (a file, a meeting). Null when the address is not a tab page. */
export function tabOfPath(path: string, s: MenuState = installed()): { kind: TabKind; key: string } | null {
  const p = path.split('?')[0]!.split('#')[0]!.replace(/\/+$/, '')
  const lead = /^\/leads\/[^/]+\/([^/]+)$/.exec(p)
  if (lead && isLeadTab(lead[1])) return { kind: 'lead', key: lead[1] }
  const proj = /^\/projects\/[^/]+\/([^/]+)$/.exec(p)
  const projTab = proj ? projectViewTab(proj[1]!, s) : undefined   // (the standard page 2026-11-25) the studio's page reads Notes & logs' and Activity's
  if (projTab) return { kind: 'project', key: projTab }
  return null
}

export function withTab(c: MenuConfig, kind: TabKind, key: string, r: TickedRole, v: boolean): MenuConfig {
  const t = { ...(c.tabs[kind] as Record<string, Partial<Record<TickedRole, boolean>>>) }
  const row = { ...(t[key] ?? {}) }
  if (v) delete row[r]; else row[r] = false
  if (Object.keys(row).length) t[key] = row; else delete t[key]
  return { ...c, tabs: { ...c.tabs, [kind]: t } }
}
export function withOpensOn(c: MenuConfig, kind: TabKind, r: MenuRole, key: string | null): MenuConfig {
  const o = { ...(c.opensOn[kind] as Record<string, string>) }
  if (key) o[r] = key; else delete o[r]
  return { ...c, opensOn: { ...c.opensOn, [kind]: o } }
}

/* ── Settings › Menu: one change at a time, each a new config (pure) — the page shows it at once and the server checks it again ── */

export const ROLE_PLURAL: Record<MenuRole, string> = { Owner: 'Owners', Admin: 'Admins', Manager: 'Managers', Designer: 'Designers', Marketing: 'Marketing', Accounting: 'Accounting' }

/** Tick or untick a place for a role — only what differs from OpenMaison's menu is kept. */
export function withTick(c: MenuConfig, k: PlaceKey, r: TickedRole, v: boolean): MenuConfig {
  const roles = { ...c.roles, [k]: { ...(c.roles[k] ?? {}) } }
  if (v === PLACES[k].defaults[r]) delete roles[k]![r]; else roles[k]![r] = v
  if (!Object.keys(roles[k]!).length) delete roles[k]
  return { ...c, roles }
}
/** Turn a place on or off for the whole studio. The Dashboard's "on" overrides its switch; a place back at its default keeps nothing. */
export function withOn(c: MenuConfig, k: PlaceKey, v: boolean): MenuConfig {
  const on = { ...c.on }
  if (k !== 'dashboard' && v === !PLACES[k].offByDefault) delete on[k]; else on[k] = v
  return { ...c, on }
}
/** The Dashboard's switch: it comes in with the studio's first project — and a choice already made for it gives way to the switch.
    (the menu default, 2026-11-23 — REG-6120) Off, the Dashboard is there from the first day (OpenMaison's menu); it hides only through its row's
    *Hide for everyone* (`withOn`) — the switch's off no longer turned it off for the studio. */
export function withDashboardAuto(c: MenuConfig, v: boolean): MenuConfig {
  const on = { ...c.on }
  if (v) delete on.dashboard; else on.dashboard = true
  return { ...c, on, dashboardAuto: v }
}
export function withHome(c: MenuConfig, r: MenuRole, k: PlaceKey | null): MenuConfig {
  const homes = { ...c.homes }
  if (k) homes[r] = k; else delete homes[r]
  return { ...c, homes }
}
export function withDot(c: MenuConfig, k: PlaceKey, v: boolean): MenuConfig {
  return { ...c, noDot: v ? c.noDot.filter((x) => x !== k) : [...new Set([...c.noDot, k])] }
}
/** A zone's new order (a drag): the slots given, in that order — the bell and Settings stay last at the foot. */
export function withOrder(c: MenuConfig, zone: 'top' | 'foot', slots: readonly Slot[]): MenuConfig {
  if (zone === 'top') return { ...c, top: slots.filter((s) => c.top.includes(s)) }
  const moved = slots.filter((s): s is PlaceKey => isPlaceKey(s) && c.foot.includes(s) && !PLACES[s].fixed)
  return { ...c, foot: [...moved, ...c.foot.filter((k) => PLACES[k].fixed)] }
}
/** Move a place to the other zone — to the end of the top, or to the foot just above the bell. */
export function withZone(c: MenuConfig, k: PlaceKey, zone: 'top' | 'foot'): MenuConfig {
  if (!movable(k)) return c
  const top = c.top.filter((s) => s !== k)
  const foot = c.foot.filter((s) => s !== k)
  if (zone === 'top') return { ...c, top: [...top, k], foot }
  const at = foot.findIndex((s) => PLACES[s].fixed)
  return { ...c, top, foot: at < 0 ? [...foot, k] : [...foot.slice(0, at), k, ...foot.slice(at)] }
}
export const lineCount = (c: MenuConfig): number => c.top.filter(isLineKey).length
/** A new line at the end of the top, ready to be dragged into place. */
export function withLine(c: MenuConfig): MenuConfig {
  if (lineCount(c) >= MAX_LINES) return c
  let n = 1
  while (c.top.includes(`line:${n}`)) n++
  return { ...c, top: [...c.top, `line:${n}` as LineKey] }
}
export const withoutLine = (c: MenuConfig, key: LineKey): MenuConfig => ({ ...c, top: c.top.filter((s) => s !== key) })
/** Call it…: one of OpenMaison's words for a place — its first is OpenMaison's own, and keeps nothing. */
export function withName(c: MenuConfig, k: NamedPlace, key: string): MenuConfig {
  const names = { ...c.names }
  if (key === NAME_CHOICES[k][0].key || !NAME_CHOICES[k].some((n) => n.key === key)) delete names[k]; else names[k] = key
  return { ...c, names }
}

/** Whether the studio's menu is OpenMaison's own. */
export const isDefaultMenu = (c: MenuConfig): boolean => JSON.stringify(parseMenu(c)) === JSON.stringify(parseMenu(DEFAULT_MENU))

/** The places a role may land on: pages it sees. `opens` answers the app's own reach (Marketing's and Accounting's). */
export function homeChoices(s: MenuState, role: MenuRole, opens: (path: string) => boolean = () => true): PlaceKey[] {
  return [...s.config.top, ...s.config.foot].filter((k): k is PlaceKey => isPlaceKey(k) && homeable(k) && placeShows(s, k, role) && opens(PLACES[k].href!))
}

/**
 * Why a new menu can't be saved, or null: a home page chosen for a role is one it no longer sees ("a role can't lose its home page"), or a role
 * would have no page at all. Owners always see everything that's on, so the studio can't turn off every page either.
 */
export function menuRefusal(c: MenuConfig, facts: MenuFacts, reaches?: (role: MenuRole, path: string) => boolean, knobs?: StudioKnobs): string | null {
  const s: MenuState = { config: c, facts, knobs }   // (the studio knobs 2026-11-27) the studio's project page is a knob — the rule reads the same page the studio shows
  /* (the bug-hunt 2026-11-21, R3-4) Marketing keeps the app's own reach (lib/settings/roles.ts): its home page and the tab its leads open on must be
     pages it opens — the page offers only those; the server, given the reach, holds the same rule (a place the studio turns off later still falls
     back to Leads, as before) *(invented copy)* */
  if (reaches) {
    const home = c.homes.Marketing
    if (home && placeShows(s, home, 'Marketing') && !reaches('Marketing', PLACES[home].href!)) return `${ROLE_PLURAL.Marketing} can’t open ${PLACES[home].label} — choose another home page for them`
    const lead = c.opensOn.lead.Marketing
    if (lead && !reaches('Marketing', `/leads/_/${lead}`)) return `${ROLE_PLURAL.Marketing} can’t open a lead on that tab — choose another tab for them to open on`
  }
  for (const r of ['Owner', ...TICKED_ROLES] as MenuRole[]) {
    const home = c.homes[r]
    if (home && !placeShows(s, home, r)) return `${PLACES[home].label} is the ${ROLE_PLURAL[r]}’ home page — choose another home page for them first`
    if (!homeChoices(s, r).length) return r === 'Owner' ? 'The menu needs at least one page' : `${ROLE_PLURAL[r]} would have no page on the menu — keep one for them`
    for (const kind of ['lead', 'project'] as const) {
      const on = (c.opensOn[kind] as Record<string, string>)[r]
      if (kind === 'project' && on === 'tasks' && projectPageOf(s) === 'schedule') continue   // (the project page 2026-11-24) Schedule first: a stored To-dos reads as the Schedule — always there
      if (on && !tabShows(s, kind, on, r)) return `${ROLE_PLURAL[r]}’ ${kind === 'lead' ? 'leads' : 'projects'} open on that tab — choose another tab for them to open on first`
    }
  }
  return null
}

/* ── (the menu default, 2026-11-23 — REG-6110 · 6114 · 6115) the Dashboard above Leads, and the phone's dock on OpenMaison's menu ── */

/** Whether the menu puts the Dashboard above Leads (OpenMaison's menu does; a Leads-first menu doesn't). */
export const dashboardFirst = (s: MenuState): boolean => { const d = s.config.top.indexOf('dashboard'), l = s.config.top.indexOf('leads'); return d >= 0 && (l < 0 || d < l) }
/** The phone's dock on OpenMaison's own order — the mock's (1082:24937), as before the menu round: Dashboard · Leads · Apps · Projects. */
export const PHONE_DOCK: readonly PlaceKey[] = ['dashboard', 'leads', 'tools', 'projects']
/** Whether the studio keeps OpenMaison's order of places (its lines, its ticks and what's on aside). */
export const keepsDefaultOrder = (c: MenuConfig): boolean =>
  JSON.stringify([...c.top, ...c.foot].filter(isPlaceKey)) === JSON.stringify([...DEFAULT_TOP, ...DEFAULT_FOOT].filter(isPlaceKey))
/**
 * The phone's dock: the places a role sees, at most four (pages, and Apps). On OpenMaison's order it is the mock's dock — the ones of
 * Dashboard · Leads · Apps · Projects the role sees, the rest of its pages in the menu's order after them — so a new studio's phone reads as it did
 * before the menu round; a studio that orders its own menu gets its first four pages (the menu round's rule, REG-5463).
 */
export function phoneDock(s: MenuState, shown: readonly Place[], home?: string): Place[] {
  const pages = shown.filter((p) => !!p.href || p.key === 'tools')
  const dock = !keepsDefaultOrder(s.config) ? pages.filter((p) => !!p.href).slice(0, 4)
    : (() => { const first = PHONE_DOCK.flatMap((k) => pages.filter((p) => p.key === k)); return [...first, ...pages.filter((p) => !!p.href && !first.includes(p))].slice(0, 4) })()
  /* (the consistency round 2026-11-25 — REG-6396, A2-13 · A3-16) the role's home is always on the dock, first when the menu's first four miss it —
     Urban Home's Owner lands on the Dashboard, fifth on their Leads-first menu: Dashboard · Leads · Quotes · Projects */
  const own = home ? pages.find((p) => p.href === home) : undefined
  return own && !dock.includes(own) ? [own, ...dock.slice(0, 3)] : dock
}
