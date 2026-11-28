/**
 * (parity map, PR-022 · MI-007 · MO-098 · FB-114 · FR-040 — his "build everything that's in 1.0" 2026-10-10; F-16 · F2-Q14 · REG-1310 lifted)
 * The studio's five roles, and the ONE place that splits *running the studio* from *keeping its books*. 1.0 tagged a bookkeeper
 * `accounting` (src/lib/access-control.ts): finance pages only, never leads or projects (PR-022), landing on Finance (FR-040). 2.0's
 * Accounting keeps that job in 2.0's shape:
 *
 *   runsStudio   Owner · Admin            — approvals (invoices, POs, expenses, handovers), what was agreed (a project's value, its payment
 *                                           split, a variation order), commission rates and asks, every Settings rule. Unchanged.
 *   seesBooks    Owner · Admin · Accounting — every project's money, profit and margin, cost totals, vendors' balances and bank details,
 *                                           everyone's commission, Company › Reports › Finance.
 *   runsMoney    Owner · Admin · Accounting — what a money row offers that is neither an approval nor a change to what was agreed: record,
 *                                           confirm and reverse a client's payment, invoices and reminders, voids, credit notes and refunds,
 *                                           bills, expenses, paying out, a PO's delivery, a PO made elsewhere, vendors, Xero, exports.
 *
 * Accounting is on no lead and no project (`onLeads`): the house pickers leave them out and `worksOn` never counts them, so nothing that
 * follows a project's team reaches them. What they open is `opensPath` — the shell's gate and the pages read the same list. Pure,
 * client-safe; no imports, so every rule file may read it.
 *
 * (S44O — call C6 · UAT row 313, IDL's "a marketing person sees only lead things"; as recommended — his UAT ask 2026-10-15) A SIXTH fixed role,
 * **Marketing**, on Accounting's pattern — the studio's lead desk: the Leads pipeline (every lead — the leads they hand out, so Who sees leads'
 * "only their own" never narrows it, as for Owners and Admins), putting any member on a lead, Company › Reports › Leads, Settings › Lead
 * management and Company › Integrations' lead capture (`runsLeadSetup`). Never a quote's or a contract's money, a project or Finance; no cost
 * sight (lib/settings/cost-visibility.ts knows no Marketing switch); never put on a lead or a project themselves (`onLeads`). No roles editor
 * (REG-645 holds). What they open is `opensPath` too.
 *
 * (the pending calls build 2026-11-03, card p1-b1 — REVERSES REG-1824) The roles editor came: an Owner ticks what each role may do and gives a
 * member an exception (Settings › Roles & access, Company › Members). The predicates above stay the app's own rules for a role as it ships; the
 * actions a studio may change read them THROUGH the one resolver (lib/settings/role-resolve.ts `allows`) — the keyed rules at the end of this
 * file, and the domain rules that call `allows` with their own row's key. A studio role stands on a built-in role (`members.role` keeps it), so
 * every place that reads a role as the app ships it reads the same.
 */

import { allows, roleOf, type Who } from '@/lib/settings/role-resolve'   // (the pending calls build 2026-11-03, card p1-b1)
import { menuHome, menuOpens, menuRoleOf, placeShows, placeOfPath, currentMenu, projectViewShows, PLACES, ROLE_PLURAL, type MenuState } from '@/lib/menu/model'   // (the menu, 2026-11-19 — REG-5460…)

export const ACCOUNTING = 'Accounting'
/** A member in Accounting — the studio's bookkeeper. */
export const isAccounting = (role: string | null | undefined): boolean => role === 'Accounting'
/** (S44O — call C6) A member in Marketing — the studio's lead desk. */
export const MARKETING = 'Marketing'
export const isMarketing = (role: string | null | undefined): boolean => role === 'Marketing'
/** (S44O — call C6) Whose work is the whole pipeline: they see every lead under either Who sees leads rule and put any member on one —
    Owners, Admins and Marketing. */
export const runsLeads = (role: string | null | undefined): boolean => runsStudio(role) || isMarketing(role)
/** (S44O — call C6) Who changes the lead set-up — Settings › Lead management and Company › Integrations' lead capture — and reads Company ›
    Reports › Leads: Owners, Admins and Marketing. */
export const runsLeadSetup = (role: string | null | undefined): boolean => runsStudio(role) || isMarketing(role)
/** Owners and Admins: the approvals, the rules and what was agreed (the rule every gate read before the role came). */
export const runsStudio = (role: string | null | undefined): boolean => role === 'Owner' || role === 'Admin'
/** Seeing the books — every project's money, profit and margin, the cost totals, the finance reports. */
export const seesBooks = (role: string | null | undefined): boolean => runsStudio(role) || isAccounting(role)
/** Running the money — recording, paying, sending and correcting; never approving and never changing what was agreed. */
export const runsMoney = (role: string | null | undefined): boolean => runsStudio(role) || isAccounting(role)
/** Whether a member may be put on a lead or a project (and so be its owner) — Accounting never is; (S44O — C6) nor Marketing, who hands
    leads to the members who work them. */
export const onLeads = (role: string | null | undefined): boolean => !isAccounting(role) && !isMarketing(role)
/** Whether a member opens the studio's workspace — the Leads pipeline, Projects, Messages, the Tools, Qanvast Ops and Company's other
    sections. Accounting opens the books only (`opensPath`); (S44O — C6) Marketing the leads only — so neither takes an AI tools seat. */
export const opensWorkspace = (role: string | null | undefined): boolean => !isAccounting(role) && !isMarketing(role)

/** Accounting's own place — Company › Finance › To do (1.0 landed them on Finance, FR-040): the house gate's door, a project's crumb for them.
    (the Dashboard redesigned, Q-08) Their front door is the Dashboard now (`homeOfRole`); this stays the books' home. */
export const ACCOUNTING_HOME = '/company/finance'
/** (S44O — C6) Where a member lands when an address isn't theirs, and where View as takes them: every role's Dashboard (Marketing's is the
    leads' own). (the Dashboard redesigned, 2026-10-26 — his Q-08: "Accounting's front door: the Dashboard, in its money layout") Accounting's
    too now — its page is the books' (Owed to you · Coming in · You owe · GST, Finance's To do as Needs you, the week's money in and out); the
    Finance › To do door stays in their rail (Company › Finance). */
export const homeOfRole = (role: string | null | undefined, s: MenuState = currentMenu()): string =>
  /* (the menu, 2026-11-19 — REG-5460…) the role's home page from Settings › Menu: a studio's own choice, else the Dashboard for Owners and Admins
     while it's on (it comes in with the first project), else Leads. Accounting keeps its books' front door: the Dashboard while it's on, else
     Finance › To do (lib/menu/model.ts `menuHome`). */
  isAccounting(role) ? (placeShows(s, 'dashboard', role) ? '/dashboard' : ACCOUNTING_HOME) : menuHome(role, s)
/** (the consistency round 2026-11-25 — REG-6380) A home page's name for a gate's press — "Go to Leads", "Go to Dashboard", "Go to To-dos". */
export function homeName(href: string): string {
  if (href === ACCOUNTING_HOME) return 'Finance'
  const k = placeOfPath(href)
  return k ? PLACES[k].label : 'your home page'
}
/** (S44O — C6) What the house gate says of a role that may not open an address — its sentence and its one press. *(invented copy)*
    (the consistency round 2026-11-25 — REG-6380, A2-01 · A4-02) Given the address, a place the studio's MENU closes (Settings › Menu — the role
    itself reaches it) says so in the menu's words: "{Studio} keeps {Place} off the menu for {Role plural} — an Owner or an Admin changes it in
    Settings › Menu", its one press the role's home. Accounting's and Marketing's own sentences stay theirs; any other role refused for another
    reason reads the roles' own rule, never Accounting's words (a Designer met "Accounting keeps the studio's books" on Issues). */
export function roleGate(role: string | null | undefined, at?: { path: string; place?: string; studio?: string }): { help: string; label: string; href: string; kind: 'menu' | 'role' } {
  if (at && reachesPath(role, at.path) && !menuOpens(role, at.path)) {
    const r = menuRoleOf(role)
    const home = homeOfRole(role)
    const k = placeOfPath(at.path)   // the menu's own name for the place (Company, not the section in it)
    const who = r === 'Owner' ? 'everyone' : ROLE_PLURAL[r]
    /* (One Settings 2026-11-27, REG-7160) Company's pages are Settings' rows now, and Settings stays in the studio menu for every role (REG-5476):
       a row the menu's Settings tick closes is named and said closed, never "off the menu" (Urban Home's Settings sits in their studio menu) */
    if (k === 'company') return { kind: 'menu', help: `${at.studio ?? 'The studio'} keeps ${at.place && at.place !== 'this page' ? at.place : 'this page of Settings'} closed to ${who} — an Owner or an Admin changes it in Settings › Menu.`, label: `Go to ${homeName(home)}`, href: home }
    const place = k ? PLACES[k].label : at.place ?? 'this page'
    return { kind: 'menu', help: `${at.studio ?? 'The studio'} keeps ${place} off the menu for ${who} — an Owner or an Admin changes it in Settings › Menu.`, label: `Go to ${homeName(home)}`, href: home }
  }
  if (isMarketing(role)) return { kind: 'role', help: 'Marketing looks after the studio’s leads — Leads, Reports › Leads, Settings › Lead management and Integrations. An Owner or an Admin sets roles in Settings › Members.', label: 'Go to Leads', href: '/leads' }
  if (isAccounting(role)) return { kind: 'role', help: 'Accounting keeps the studio’s books — Finance, Reports › Finance and each project’s Money and Files. An Owner or an Admin sets roles in Settings › Members.', label: 'Go to Finance', href: ACCOUNTING_HOME }
  const home = homeOfRole(role)
  return { kind: 'role', help: 'An Owner or an Admin sets what each role opens in Settings › Roles & access.', label: `Go to ${homeName(home)}`, href: home }
}
/** (S44O — call C6) What Maison AI tells a Marketing member of the quotes, the projects and the books. *(invented copy)* */
export const ON_DESK = 'Quotes, projects and the books are the designers’, the approvers’ and Accounting’s — Marketing looks after the leads.'
/** (S44O — C6) The words a refused action of the workspace's ends on — "… — Accounting keeps the books". *(invented copy)* */
export const roleScope = (role: string | null | undefined): string => (isMarketing(role) ? 'Marketing looks after the leads' : 'Accounting keeps the books')
/** (pending modules S07 — the steps' note after S06) Where a project's crumb and Back lead when nothing else is named: the Projects listing —
    or, for Accounting, who opens no listing (it is the house gate for them), Finance, their home. */
export const projectsHome = (role: string | null | undefined): { label: string; href: string } =>
  isAccounting(role) ? { label: 'Finance', href: ACCOUNTING_HOME } : { label: 'Projects', href: '/projects' }
/** (parity map, PR-022) A project's views an Accounting member opens: its Money, and its Files for a payment's proof, an invoice, a bill. */
export const ACCOUNTING_PROJECT_SLUGS: readonly string[] = ['money', 'files']

/* The addresses an Accounting member opens. Everything else in the studio's app lands on the house gate (components/shell/access-gate.tsx).
   Public links (/invoice, /receipt, /po, /f, /sign, /my …) never pass through the shell, so they are not listed. */
const ACCOUNTING_PATHS: readonly RegExp[] = [
  /^\/company\/finance(\/|$)/,   // every Finance tab, Xero included
  /^\/company\/reports(\/|$)/,   // Reports lands them on Finance; the Leads and Projects tabs keep their own gate
  /^\/finance(\/|$)/,   // Finance's old addresses (each redirects) and a document's file
  /* a project's address and each of its views: the page itself lands Accounting on Money and keeps the frame over any other view with its own
     gate (app/projects/[id]/[tab] — ProjectViewGate), so the shell's net lets them through */
  /* (S44 closing regression, 2026-10-15) `tickets` and `insights` are the studio's pages, not a project's id — the pattern let Accounting
     past Tickets' gate once S44Z moved that page onto refusesPath */
  /^\/projects\/(?!(tickets|insights)(\/|$))[^/]+(\/[^/]+)?\/?$/,
  /^\/projects\/[^/]+\/(money|files)(\/|$)/,
  /^\/projects\/[^/]+\/media\//,   // a file's picture
  /^\/projects\/[^/]+\/(invoices|receipts|credit-notes|purchase-orders|selection-receipts)\//,   // the papers a money row opens — (pending modules S07) and a selection receipt, a paper in the project's Files they read
  /^\/quotes\/[^/]+\/preview\/?$/,   // a quote or a variation order a money row links to — read-only
  /^\/tasks\/?$/,   // their own tasks
  /^\/settings\/?$/,   // Settings, read-only (it opens on Finance for them)
  /^\/files\//,   // a file's bytes and thumbnails
  /^\/profile\/?$/,   // (pending modules S01) Your profile — everyone's own
  /^\/dashboard\/?$/,   // (pending modules S22) the Dashboard — theirs is the books: To do's count, their tasks, what is owed and the month's profit
]

/* (S44O — call C6) The addresses a Marketing member opens: the Leads pipeline — every lead's Overview and its own tabs, but its Quotes, Contracts
   and Meetings (a quote's money and the designer's meeting brief) — Reports › Leads, Settings (it opens on Lead management for them) and Company
   › Integrations (lead capture). Never a quote, a contract, a project, Finance or a Tool. */
const MARKETING_PATHS: readonly RegExp[] = [
  /^\/leads\/?$/,   // the listing
  /^\/leads\/imports(\/|$)/,   // the imports and their skipped rows
  /^\/leads\/insights\/?$/,   // (REG-1361) a redirect to Reports › Leads
  /^\/leads\/(?!imports\/?$|insights\/?$)[^/]+\/?$/,   // a lead's Overview
  /^\/leads\/[^/]+\/(tasks|files|notes|questionnaire|activity)(\/|$)/,   // its own tabs (a file's viewer among them)
  /^\/company\/reports(\/leads)?\/?$/,   // Reports opens on Leads for them; its other tabs keep their own gate
  /^\/company\/integrations\/?$/,   // lead capture
  /^\/tasks\/?$/,   // their own tasks
  /^\/settings\/?$/,   // Settings — Lead management, theirs to change
  /^\/files\//,   // a file's bytes and thumbnails
  /^\/profile\/?$/,   // Your profile — everyone's own
  /^\/dashboard\/?$/,   // the Dashboard — theirs is the leads': what waits, their tasks, the pipeline's figure
]

/** Whether `role` opens `pathname` (an address without its query). Every role but Accounting and Marketing opens everything the shell offers;
    their own page rules (Who sees leads, the money rule) still decide what they find there. */
export function opensPath(role: string | null | undefined, pathname: string): boolean {
  const path = pathname.split('?')[0]!.split('#')[0]!
  /* (the menu, 2026-11-19 — REG-5460…) a place the studio's menu hides from this role is closed — its own page, never a record opened from it
     (lib/menu/model.ts `menuOpens`); a place turned off for the studio is closed to every role */
  if (!menuOpens(role, path)) return false
  /* (One Settings 2026-11-27, REG-7165) Reports is a place of its own now, so it opens only for a role that reads at least one of its tabs — a door
     that lands on gates alone is a dead end (the menu, the phone, G then R and ⌘K all ask here) */
  if (closesReports(role, path)) return false
  return reachesPath(role, path)
}
/** (One Settings 2026-11-27, REG-7165) Reports' own reach: an address under Reports is closed to a role that reads none of its tabs. One rule for
    `opensPath` and the rail's items (`railItemOpens`, which opens everything else to the studio's roles without asking `opensPath`). */
export const closesReports = (role: string | null | undefined, pathname: string): boolean =>
  /^\/company\/reports(\/|$)/.test(pathname.split('?')[0]!.split('#')[0]!) && !readsAnyReport(role)
/** (One Settings 2026-11-27, REG-7165) Whether a member reads at least one Reports tab: Owners and Admins (every tab), a Manager (Projects),
    Accounting (Finance), and whoever the studio's roles let read Leads (Marketing, and a role ticked on Roles & access) or Projects. */
export function readsAnyReport(who: Who): boolean {
  const r = roleOf(who)
  return runsStudio(r) || r === 'Manager' || isAccounting(r) || readsLeadReports(who) || allows(who, 'project-workload', false)
}
/** (the bug-hunt 2026-11-21, R3-4) The app's own reach alone — Accounting's books, Marketing's leads — whatever the studio's menu says: what
    Settings › Menu's server holds a Marketing home page and opening tab to (`menuRefusal`), as the page offers them. */
export function reachesPath(role: string | null | undefined, pathname: string): boolean {
  const list = isAccounting(role) ? ACCOUNTING_PATHS : isMarketing(role) ? MARKETING_PATHS : null
  if (!list) return true
  const path = pathname.split('?')[0]!.split('#')[0]!
  return list.some((re) => re.test(path))
}

/** (parity map, PR-022) Whether `role` opens this view of a project ('' = its Overview, which lands an Accounting member on Money). */
export const opensProjectView = (role: string | null | undefined, slug: string): boolean =>
  (!isAccounting(role) || ACCOUNTING_PROJECT_SLUGS.includes(slug)) && projectViewShows(currentMenu(), slug, role)   // (the menu's tabs, REG-5470) a tab the studio's menu closes for the role

/* ── (the pending calls build 2026-11-03, card p1-b1) The keyed rules: one row of Settings › Roles & access each, read through the one resolver.
   `who` is the member the rule is about — the viewer, a member row — so their studio role and their own exceptions count; with nothing
   customised each answers exactly as the built-in rule beside it. ── */
/** Delete a lead (and restore or delete forever from Deleted Leads) — the app's rule: Owners and Admins. */
export const deletesLeads = (who: Who): boolean => allows(who, 'delete-lead', runsStudio(roleOf(who)))
/** Company › Reports › Leads — the app's rule: Owners, Admins and Marketing. */
export const readsLeadReports = (who: Who): boolean => allows(who, 'insights', runsLeadSetup(roleOf(who)))
/** Every email and WhatsApp the studio sent (else the member's own) — the app's rule: Owners and Admins. */
export const readsStudioMessages = (who: Who): boolean => allows(who, 'sent-messages', runsStudio(roleOf(who)))
/** The studio's own compliance steps and their certificates — the app's rule: Owners and Admins. */
export const runsStudioCompliance = (who: Who): boolean => allows(who, 'studio-compliance', runsStudio(roleOf(who)))
/** The issue categories and the messages clients get by themselves — the app's rule: Owners and Admins. */
export const changesClientMessages = (who: Who): boolean => allows(who, 'client-messages', runsStudio(roleOf(who)))
/** The About page clients read — the story, photos, awards and who is shown — the app's rule: Owners and Admins. */
export const changesAboutPage = (who: Who): boolean => allows(who, 'about-page', runsStudio(roleOf(who)))
/** Commission rates and shares, and answering rate requests — the app's rule: Owners and Admins. */
export const runsCommission = (who: Who): boolean => allows(who, 'commission-run', runsStudio(roleOf(who)))
/** Paying commission — the app's rule: whoever runs the money (Owners, Admins, Accounting). */
export const paysCommission = (who: Who): boolean => allows(who, 'commission-pay', runsMoney(roleOf(who)))
/** Issuing, voiding or refunding a credit note — the app's rule: whoever runs the money. */
export const issuesCredit = (who: Who): boolean => allows(who, 'credit-issue', runsMoney(roleOf(who)))
/** Connecting Xero and pushing the books — the app's rule: whoever runs the money. */
export const runsXero = (who: Who): boolean => allows(who, 'xero', runsMoney(roleOf(who)))
