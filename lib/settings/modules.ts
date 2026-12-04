import { wordsFor } from '@/lib/menu/model'
import { isSettingsRow } from '@/lib/settings/door'   // (REG-7168) a Related row of the same list   // (One Settings 2026-11-27) Quote rules in the studio's word
/**
 * (REG-645, settings parity Q-01 · Q-02) Settings' modules — 1.0's Accounts groups as 2.0 names them: Studio · Lead management ·
 * Quotes & pricing, with Notifications beside them; Projects and Finance come with their modules. The open module is in the address
 * (`?section=`) and each tab of the strip is a link to it. Client-safe.
 */
/* (Dane UAT 2.14) The modules in the order a studio's work runs — leads, then projects, then quotes and pricing, then finance — with
   Notifications last; Projects and Finance keep their places as inert tabs until their modules come. One list drives the strip, the ghost
   and ⌘K's Go to. */
export const SETTINGS_MODULES = [
  /* (pending modules S14 — card held:settings-company, "'Studio' names both a Settings module and a Company group", one-home N-06; as
     recommended, his "build all of them" 2026-10-11) the module is named for what it holds — who sees which leads and what each role may do
     (and, while a studio is new, Set up your studio). "Studio" stays the Company panel's group (REG-484, his pick) and the plan's name. The
     key and the address stay `studio`, so every link to it keeps working. */
  { key: 'studio', label: 'Roles & access', live: true },
  /* (the menu, 2026-11-19 — REG-5460…, Vicky's call on Urban Home's feedback) the menu each role sees, its order and lines, each role's home page —
     its own tab after Roles & access, which keeps who sees leads and costs and what each role may do */
  { key: 'menu', label: 'Menu', live: true },
  { key: 'leads', label: 'Lead management', live: true },
  /* (pending modules S23 — Meetings and the Meeting Co-Pilot, his "build all of them" 2026-10-11) the co-pilot's playbook — 1.0's Accounts ›
     AI & Copilot group (Copilot Tuning · Objection Responses · Meeting Checklists · Competitor List) and its session switches — right after the
     leads, whose meetings it runs in */
  { key: 'meetings', label: 'Meetings', live: true },
  /* (One Settings 2026-11-27 — one name per thing) the module's one name is the one Settings' list gives it: Project rules · Quote rules (in the
     studio's word for quotes, Call it…) · Finance rules — was Projects · Quotes & pricing · Finance (MODULE_OLD_NAMES); keys and `?section=` stay */
  { key: 'projects', label: 'Project rules', live: true },   // (REG-921, Projects round 1) live with the project numbers; round 7 grows it
  { key: 'quotes', get label() { return `${wordsFor('quotes').One} rules` }, live: true },
  { key: 'finance', label: 'Finance rules', live: true },   // (gaps build F1) live with money out: Settings › Finance › Costs · (simplify S-15) every money rule's one home
  { key: 'notifications', label: 'Studio notifications', live: true },   // (the calm UI build 2026-10-27 — B1's request, 1-41) the studio's, apart from Your profile › Your notifications; the key and `?section=notifications` stay
] as const
export type SettingsModule = 'studio' | 'menu' | 'leads' | 'meetings' | 'projects' | 'quotes' | 'notifications' | 'finance'
export const settingsHref = (key: string) => `/settings?section=${key}`
/** A module's one name, as every screen says it. */
export const moduleLabel = (key: SettingsModule): string => SETTINGS_MODULES.find((m) => m.key === key)!.label
/** (One Settings 2026-11-27) The names the renamed modules went by — display words only: ⌘K and Settings' search still find a module by them, and a
    head handed one of them (a module's own component) says the module's name. */
export const MODULE_OLD_NAMES: Partial<Record<SettingsModule, string>> = { projects: 'Projects', quotes: 'Quotes & pricing', finance: 'Finance' }
/** The module a name stands for — today's or the one it went by. */
export const moduleOfName = (name: string): SettingsModule | undefined =>
  SETTINGS_MODULES.find((m) => m.label === name)?.key ?? (Object.entries(MODULE_OLD_NAMES).find(([, v]) => v === name)?.[0] as SettingsModule | undefined)
/** The module a `?section=` opens; Studio when none (1.0's Accounts opened on its Studio group). */
export const parseSettingsModule = (v: string | undefined): SettingsModule => (v === 'menu' || v === 'leads' || v === 'meetings' || v === 'projects' || v === 'quotes' || v === 'notifications' || v === 'finance' ? v : 'studio')

/**
 * (pending modules S17 — consistency leftovers) Each module's *Kept in Company:* links — the Company pages that hold the module's records
 * (REG-645 Q-08). The module head and its ghost read this one list, so the ghost's buttons are the page's own and can't drift from them.
 * (One Settings 2026-11-27 — Vicky's mark C9, "as recommended") the head draws them as *Related:* — Company's pages are rows of Settings' list now,
 * beside these modules (lib/company/sections.ts `SETTINGS_GROUPS`); the same doors, each with the way back here. Finance rules' Vendors and
 * Commission open Finance's own tabs (a place of its own).
 */
export type ModuleLink = { label: string; icon: string; path: string; hash?: string
  /** (round 19, ST-17 — REG-8360) what the door holds, one hover away (the house Tooltip) — Finance rules' paragraph about Profile and Payment schedules, said where the doors are */
  tip?: string }
export const MODULE_LINKS: Record<SettingsModule, readonly ModuleLink[]> = {
  studio: [{ label: 'Members', icon: 'group', path: '/company/members' }, { label: 'Profile', icon: 'store', path: '/company/profile' }],   // (one-home N-06)
  leads: [{ label: 'Integrations', icon: 'link', path: '/company/integrations' }, { label: 'Questionnaire', icon: 'quiz', path: '/company/questionnaire' }, { label: 'Members', icon: 'group', path: '/company/members' }],
  projects: [{ label: 'Templates', icon: 'style', path: '/company/templates/schedules' }, { label: 'Client portal', icon: 'home', path: '/company/portal' }, { label: 'Members', icon: 'group', path: '/company/members' }],
  quotes: [{ label: 'Templates', icon: 'style', path: '/company/templates/quotes' }, { label: 'Price book', icon: 'list_alt', path: '/company/price-book' }],
  /* (REG-1360) Finance is a Company section — its records are kept in Company · (simplify S-15) Profile and Payment schedules join them */
  finance: [{ label: 'Profile', icon: 'store', path: '/company/profile', hash: 'entities', tip: 'How a client pays — the bank and PayNow — the issuing entities and the GST switch' }, { label: 'Payment schedules', icon: 'payments', path: '/company/templates/payments', tip: 'The payment schedules a quote offers, in Templates' },
    { label: 'Vendors', icon: 'storefront', path: '/company/finance/vendors' }, { label: 'Commission', icon: 'workspace_premium', path: '/company/finance/commissions' }],
  menu: [{ label: 'Members', icon: 'group', path: '/company/members' }],   // (the menu, 2026-11-19) who holds which role
  meetings: [],   // (pending modules S23) its records are the module's own — no Company page holds them
  notifications: [],
}
/** The module's links as the head draws them: each with `from` (the module, so Company's Back returns here) and its anchor. */
export const moduleLinks = (key: SettingsModule, from: string) => MODULE_LINKS[key].map((l) => {
  /* (One Settings landing 2026-11-28, REG-7168) a Related row of the same list opens as the list opens it — its own plain header, the list beside
     it, no Back: `from` only for a door that leaves Settings (Finance rules' Vendors and Commission open Finance) */
  const inSettings: boolean = isSettingsRow(l.path)
  const href = inSettings ? l.path : `${l.path}${l.path.includes('?') ? '&' : '?'}from=${encodeURIComponent(from)}`
  return { label: l.label, icon: l.icon, href: l.hash ? `${href}#${l.hash}` : href, tip: l.tip }
})
