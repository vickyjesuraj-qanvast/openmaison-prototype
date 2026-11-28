/**
 * Company (REG-484): no Company page — the rail's item opens a panel of sections beside the rail, and each section is a
 * page with its peers as a tab strip (REG-498). Templates' tabs are the kinds — no "All templates" (owner 2026-09-18: it only
 * repeated the tabs) — and Templates lands on Quotes; every kind is live (REG-485 · 534 · 538). Client-safe.
 */
import { isAccounting, isMarketing, opensPath } from '@/lib/settings/roles'   // (parity map, PR-022)
import { wordsFor } from '@/lib/menu/model'
import { moduleLabel, parseSettingsModule, settingsHref, type SettingsModule } from '@/lib/settings/modules'   // (One Settings 2026-11-27)

/** `help` is the section's one line — ⌘K's sub line and, under its name, the Company panel's row (the restore 2026-10-31, R-240: the calm build
    had made it the row's tooltip, which a finger never opened). */
export type CompanySection = { key: string; icon: string; label: string; help: string; href?: string }
export type CompanyGroup = { title: string; items: CompanySection[] }

export const COMPANY_GROUPS: CompanyGroup[] = [
  { title: 'Studio', items: [
    { key: 'profile', icon: 'store', label: 'Profile', help: 'Company details', href: '/company/profile' },   /* (REG-554) the kit moved to Templates › Brand kit */
    { key: 'members', icon: 'group', label: 'Members', help: 'People, roles and who reports to whom', href: '/company/members' },   /* (REG-601) live */
    { key: 'questionnaire', icon: 'quiz', label: 'Questionnaire', help: 'The questions every lead starts with', href: '/company/questionnaire' },   /* (REG-612) live */
    { key: 'templates', icon: 'style', label: 'Templates', help: 'Brand kit, quotes, contracts and more', href: '/company/templates/quotes' },
    { key: 'price-book', icon: 'list_alt', label: 'Price book', help: 'The items and sections quotes start from', href: '/company/price-book' },   /* (W-267) not "My Items and My Sections" */   /* (REG-653, Q-18) the quote's Create strip wears list_alt for My Items and menu_book for Brand Catalog (the mock) — one glyph per meaning · (REG-594) */
    { key: 'materials', icon: 'texture', label: 'Materials', help: 'Your own finishes for the AI Visualizer', href: '/company/materials' },   /* (REG-677, AI Visualizer Q-18) 1.0's studio library, now managed */
    { key: 'plan', icon: 'diamond', label: 'Plan & AI credits', help: 'Your plan, the AI credits the team uses, invoices', href: '/company/plan' },   /* (REG-704, AI credits Q-22) 1.0's Usage & credits, on Company's frame */
    { key: 'portal', icon: 'home', label: 'Client portal', help: 'The page your clients sign in to — its address, Live or Paused, who has access', href: '/company/portal' },   /* (Projects r4a, Q-44 · board 9) */
    { key: 'integrations', icon: 'link', label: 'Integrations', help: 'Qanvast, the website form, Meta Lead Ads, webhooks and Gmail', href: '/company/integrations' },   /* (REG-602) live · (the calm UI build 2026-10-27 — W-147) with the studio's set-up, so the money group holds money */
  ] },
  /* (the calm UI build 2026-10-27 — W-147) "Operations" was vague: the group is the studio's money and its reports */
  { title: 'Money & reports', items: [
    { key: 'finance', icon: 'finance', label: 'Finance', help: 'Purchase orders, bills, expenses, vendors and commission', href: '/company/finance' },   /* (REG-1360, owner 2026-10-08) the money pages live here — the rail's own Finance item is gone · (REG-1361) its reports went to Reports, so the help no longer names them */
    { key: 'reports', icon: 'analytics', label: 'Reports', help: 'Leads, projects and money, for the whole studio', href: '/company/reports' },   /* (REG-1361, owner 2026-10-08) every report in one place — Leads · Projects · Finance */
  ] },
]

/** (parity map, PR-022 · FB-114) The Company panel's sections this member opens — all of them, but for Accounting only Finance and Reports
    (lib/settings/roles.ts `opensPath`, the rule the shell's gate reads); a group with none left is not drawn. */
export const companyGroupsFor = (role: string | null | undefined): CompanyGroup[] =>
  COMPANY_GROUPS.map((g) => ({ ...g, items: g.items.filter((s) => !s.href || opensPath(role, s.href)) })).filter((g) => g.items.length > 0)

export type TemplateKind = { key: string; icon: string; label: string; title: string; help: string; href: string; live: boolean }
/* (REG-535, owner 2026-09-18) Contracts sits beside Quotes — the two live kinds first. (REG-508) No Notes kind — owner 2026-09-18: a quote's Additional Notes are free text with their own My Templates in the quote editor. */
export const TEMPLATE_KINDS: TemplateKind[] = [
  /* (REG-554, owner 2026-09-23: "inside the template is better") The kit every template starts from is the strip's first tab; Templates still lands on Quotes (REG-500). */
  { key: 'brand', icon: 'palette', label: 'Brand kit', title: 'Brand kit', help: 'The logo, stamp, badges, colours and type every template starts from.', href: '/company/templates/brand', live: true },
  { key: 'quotes', icon: 'request_quote', label: 'Quotes', title: 'Quote templates', help: 'How your quotes look and what they start with.', href: '/company/templates/quotes', live: true },
  { key: 'contracts', icon: 'contract', label: 'Contracts', title: 'Contract templates', help: 'The agreement a signed quote becomes.', href: '/company/templates/contracts', live: true },   /* (REG-534) live */
  { key: 'tasks', icon: 'task', get label() { return wordsFor('todo').Many }, get title() { return `${wordsFor('todo').One} templates` }, help: 'Checklists the team adds to a lead in one go.', href: '/company/templates/tasks', live: true },   /* (REG-538) live · (Call it…, REG-5469) the studio's word, read when the label is */
  { key: 'terms', icon: 'gavel', label: 'T&Cs & Notes', title: 'Terms and Notes templates', help: 'The clauses and the notes a quote can carry.', href: '/company/templates/terms', live: true },   /* (REG-538) one page, a Terms · Notes segment — the owner kept Notes off the strip (REG-508) */
  { key: 'payments', icon: 'payments', label: 'Payment schedules', title: 'Payment schedule templates', help: 'The payment splits the studio offers.', href: '/company/templates/payments', live: true },   /* (REG-538) live · (one-home N-14) "Payments" also named Finance's Payments out and Settings › Projects' client payments */
  { key: 'schedules', icon: 'calendar_month', label: 'Project schedules', title: 'Project schedule templates',   /* (the calm UI build 2026-10-27 — 4-06 · W-355) beside Payment schedules, the works' own noun; the key and address stay */ help: 'The milestones a project’s schedule can start from.', href: '/company/templates/schedules', live: true },   /* (Projects round 2, Q-12) */
]
export const templateKind = (key: string) => TEMPLATE_KINDS.find((k) => k.key === key)

/** (REG-721) The Company section a path is in — '/company/plan/billing' → 'Plan & AI credits', '/company/templates/brand' → 'Templates'.
    What a Company page's crumb calls the Company page it was opened from, so the crumb never reads "Company / Company". */
export function companySectionOf(path: string): string | undefined {
  const seg = path.split('?')[0]!.split('/')[2]
  if (!seg) return undefined
  for (const g of COMPANY_GROUPS) for (const s of g.items) if (s.href?.split('/')[2] === seg) return s.label
  return undefined
}

/** (REG-594) Company › Price book: the two libraries a quote line can start from, as the section's tab strip. */
/* (the calm UI build 2026-10-27 — 4-39 · W-268) "My" read personal; the book is the whole studio's: Items · Sections (the addresses stay) */
export const PRICE_BOOK_TABS = [{ label: 'Items', href: '/company/price-book' }, { label: 'Sections', href: '/company/price-book/sections' }] as const
export const PRICE_BOOK_KINDS: Record<'items' | 'sections', TemplateKind> = {
  items: { key: 'items', icon: 'list_alt', label: 'Items', title: 'Items', help: 'Every product and service the studio prices, ready to drop into a quote.', href: '/company/price-book', live: true },
  sections: { key: 'sections', icon: 'format_list_bulleted', label: 'Sections', title: 'Sections', help: 'Whole sections saved from quotes — a room or a trade with its lines.', href: '/company/price-book/sections', live: true },
}

/** (sweep S4 #26) One ghost bone per tab, as wide as its label reads — the route's loading.tsx (a server component) and CompanyShell's reveal
    draw the same strip. Here, not in the client shell: a server component cannot call a function from a 'use client' module. */
export const tabBones = (labels: string[]) => labels.map((l) => Math.max(32, Math.round(l.length * 7.4)))

/** (REG-704, AI credits Q-22) Company › Plan & AI credits: Usage · Plan & billing. */
export const PLAN_TABS = [{ label: 'Usage', href: '/company/plan' }, { label: 'Plan & billing', href: '/company/plan/billing' }] as const

/** (REG-1361, owner 2026-10-08: "All the reports related should be under the company reports right?") Company › Reports — the studio's
    reports in one place: Leads (what Leads › Insights was), Projects (Projects › Insights), (pending modules S23) Meetings (1.0's Meeting
    Insights), Finance (Finance › Reports), (pending modules S39) Studio health (1.0's Accounts › Studio Health — how the team and its clients
    use OpenMaison, from the studio's own records). Every viewer sees the tabs; a tab they may not read shows its gate. `reads` = who reads it:
    Owners and Admins, and for Projects Managers too (their team). */
export type ReportsTab = { key: 'leads' | 'projects' | 'meetings' | 'finance' | 'health'; label: string; href: string; managers?: boolean }
export const REPORTS_TABS: ReportsTab[] = [
  { key: 'leads', label: 'Leads', href: '/company/reports/leads' },
  { key: 'projects', label: 'Projects', href: '/company/reports/projects', managers: true },
  /* (pending modules S23) 1.0's Meeting Insights › Analytics (with coaching) and its Objections report — Owners and Admins */
  { key: 'meetings', label: 'Meetings', href: '/company/reports/meetings' },
  { key: 'finance', label: 'Finance', href: '/company/reports/finance' },
  /* (pending modules S39) 1.0's Studio Health, its right form — Owners and Admins, last: the business reports first, then how the app is used */
  { key: 'health', label: 'Studio health', href: '/company/reports/health' },
]
/** Where Company › Reports lands — the first tab this viewer reads (a Manager: Projects); someone who reads none lands on the first and its gate. */
export const reportsHome = (runsStudio: boolean, isManager: boolean, /** (parity map, FB-114) Accounting reads Finance's tab only */ books = false) =>
  books && !runsStudio ? REPORTS_TABS.find((t) => t.key === 'finance')!.href : (REPORTS_TABS.find((t) => runsStudio || (t.managers && isManager)) ?? REPORTS_TABS[0]!).href

/* (the restore 2026-10-31, R-259) Company › Profile is one page again — the calm build's four tabs (Details · Bank & entities · Registrations ·
   About page) went; their `?tab=` addresses land on their card (profile-view.tsx `TAB_CARD`). */

/** (Projects r4a, board 9) Company › Client portal: Set-up · Clients. */
/* (the calm UI build 2026-10-27 — 5-37 · W-366) "Set up", not the hyphenated noun */
export const CLIENT_PORTAL_TABS = [{ label: 'Set up', href: '/company/portal' }, { label: 'Clients', href: '/company/portal/clients' }] as const

/* ── (One Settings 2026-11-27 — Vicky's marks C1 · C5–C8 · C11 · C15 and the seven groups, all "as recommended") ──────────────────────────────
   Company and Settings are ONE place, **Settings**: one grouped list (the frame's left column, a phone's own page) and the open row beside it.
   Every row is a page that exists today, at the address it has today — Company's pages (`/company/*`) and Settings' modules
   (`/settings?section=*`) — so nothing a link, a bookmark or a probe points at moves. A row's own tabs stay its own (Templates' kinds, the Price
   book's Items · Sections, Plan's Usage · Plan & billing, the Client portal's Set up · Clients). Finance and Reports are places of their own (the
   menu's), never rows. A module's row is named by the module (`moduleLabel` — one name per thing: "Quote rules", "Project rules", "Finance rules"
   since this round; their `section` keys stay). `help` is the row's one line, read by ⌘K and the list's search (lib/global-search/model.ts). */
export type SettingsRow = {
  key: string
  label: string
  icon: string
  /** the row's own address (unchanged) — a Settings module's is `/settings?section=<module>` */
  href: string
  /** the Settings module the row opens (`?section=`), for the module rows */
  module?: SettingsModule
  help: string
  /** a Company row's addresses — its own page and its own tabs (a member's public card under `/company/members/<id>` is not the row) */
  paths?: RegExp
}
export type SettingsGroup = { key: string; title: string; rows: SettingsRow[] }

const companyHelp = (key: string) => COMPANY_GROUPS.flatMap((g) => g.items).find((s) => s.key === key)?.help ?? ''
/* (One Settings, the module rows' one lines — *invented copy*, the "What's inside" column of the page he marked "as drawn") */
const moduleRow = (key: string, module: SettingsModule, icon: string, help: string): SettingsRow => ({ key, get label() { return moduleLabel(module) }, icon, href: settingsHref(module), module, help })
const companyRow = (key: string, label: string, icon: string, href: string, paths: RegExp): SettingsRow => ({ key, label, icon, href, help: companyHelp(key), paths })

export const SETTINGS_GROUPS: SettingsGroup[] = [
  { key: 'studio', title: 'Your studio', rows: [
    companyRow('profile', 'Profile', 'store', '/company/profile', /^\/company\/profile\/?$/),
    companyRow('plan', 'Plan & AI credits', 'diamond', '/company/plan', /^\/company\/plan(\/|$)/),
    companyRow('portal', 'Client portal', 'home', '/company/portal', /^\/company\/portal(\/|$)/),
    companyRow('integrations', 'Integrations', 'link', '/company/integrations', /^\/company\/integrations\/?$/),
  ] },
  /* (C8) Members and Roles & access: two rows, each the other's Related */
  { key: 'team', title: 'Team', rows: [
    companyRow('members', 'Members', 'group', '/company/members', /^\/company\/members\/?$/),
    moduleRow('roles', 'studio', 'verified_user', 'Who sees leads, costs and margins, and what each role can do'),
    moduleRow('menu', 'menu', 'menu', 'The menu each role sees, its home page and its tabs'),
  ] },
  /* (C7) Meetings under Leads — the co-pilot runs in a lead's meetings */
  { key: 'leads', title: 'Leads', rows: [
    moduleRow('leads', 'leads', 'view_kanban', 'Lead stages, sources, property types, custom fields and reasons'),
    companyRow('questionnaire', 'Questionnaire', 'quiz', '/company/questionnaire', /^\/company\/questionnaire\/?$/),
    moduleRow('meetings', 'meetings', 'event', 'Meeting Copilot’s parts, the deal score, checklists and answers to concerns'),
  ] },
  /* (C5) Brand kit stays Templates' first tab — no row of its own. (C6) Materials beside the Price book. */
  { key: 'quotes', get title() { return `${wordsFor('quotes').Many} & contracts` }, rows: [
    moduleRow('quotes', 'quotes', 'request_quote', 'Approval, checks before sending, numbers, trades, units, GST and prices'),   // (Call it…, REG-5469) the studio's word, through the module's name
    companyRow('templates', 'Templates', 'style', '/company/templates/quotes', /^\/company\/templates(\/|$)/),
    companyRow('price-book', 'Price book', 'list_alt', '/company/price-book', /^\/company\/price-book(\/|$)/),
    companyRow('materials', 'Materials', 'texture', '/company/materials', /^\/company\/materials(\/|$)/),
  ] },
  { key: 'projects', title: 'Projects', rows: [
    moduleRow('projects', 'projects', 'business_center', 'Approvals, numbers, when a project starts, stages, schedule, issue categories and workload'),
  ] },
  { key: 'money', title: 'Money', rows: [
    moduleRow('finance', 'finance', 'finance', 'Document numbers, invoices, client payments, credit notes, costs and commission'),
  ] },
  { key: 'notifications', title: 'Notifications', rows: [
    moduleRow('notifications', 'notifications', 'notifications', 'What reaches whom by email or WhatsApp, and the words they send'),
  ] },
]
export const SETTINGS_ROWS: SettingsRow[] = SETTINGS_GROUPS.flatMap((g) => g.rows)
/** The row a Settings module opens in — `quotes` → Quote rules. */
export const settingsRowOfModule = (m: SettingsModule): SettingsRow => SETTINGS_ROWS.find((r) => r.module === m)!

/**
 * The row an address opens in, or null for a page that is no row (Finance, Reports, an editor, a member's public card, Your profile). `/settings`
 * with no `section` is Roles & access (what a desk opens there, as today; a phone's list is drawn by the page, not the row).
 */
export function settingsRowOf(pathname: string, search?: string | URLSearchParams | null): SettingsRow | null {
  const [p = '', q] = pathname.split('#')[0]!.split('?')
  const path = p.replace(/\/+$/, '') || '/'
  if (path === '/settings') return settingsRowOfModule(parseSettingsModule(new URLSearchParams(search ?? q ?? '').get('section') ?? undefined))
  return SETTINGS_ROWS.find((r) => r.paths?.test(path)) ?? null
}

/**
 * (C11 · C15) The rows this member's list shows — every row they open today: a Company row where the studio's menu and the role's reach open it
 * (`opensPath`, the shell's own gate), every Settings module as today (each read only where they can't change it). Accounting: Finance rules
 * alone (the module their Settings is forced to); Marketing: Lead management and Integrations. A group with no row left is not drawn.
 */
export function settingsGroupsFor(role: string | null | undefined): SettingsGroup[] {
  const keeps = (r: SettingsRow) => {
    if (!opensPath(role, r.href)) return false
    if (isAccounting(role)) return r.module === 'finance'
    if (isMarketing(role)) return r.module === 'leads' || r.key === 'integrations'
    return true
  }
  return SETTINGS_GROUPS.map((g) => ({ key: g.key, title: g.title, rows: g.rows.filter(keeps) })).filter((g) => g.rows.length > 0)
}
/** How many rows a member's list holds — one (Accounting's Finance rules) draws no list, as today's forced module drew no strip. */
export const settingsRowCount = (role: string | null | undefined): number => settingsGroupsFor(role).reduce((n, g) => n + g.rows.length, 0)
