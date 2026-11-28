/**
 * (the pending calls build 2026-11-03, cards p1-b1 · c02-pages — his "As recommended") Settings › Roles & access › What each role can do as
 * the editor: which cells an Owner may tick, what a tick means, why a resting box rests, and how a column reads once the studio's ticks apply.
 * Pure, client-safe.
 *
 * A cell's box:
 *   ticked    the role does it — Yes, or within its reach (Their own · Their team’s · A lead’s …). Untick = No.
 *   unticked  the role doesn't — No, or only by a route the studio set elsewhere, said beside the box (Submits for approval · If the backup
 *             approver · When sent to them). Tick = does it itself, as an Admin does.
 * Only a difference from the app's own rule is kept (lib/settings/role-resolve.ts); a tick put back removes it.
 *
 * A box rests — not a box at all, today's mark, its reason on a tap — where the studio can't change it here: the Owner's column (the Owner keeps
 * everything), the Owner-only rules, the studio's rules and its team, rows set by Who sees leads / Who sees costs and margins, rows that follow
 * another row, rows every member has, rows whose page reads the books' role (ro4), and an area closed to Accounting or Marketing. Every other row is ROUTED: its
 * server gates read the resolver (the list below — and the outcome's ledger names each gate).
 */
import { moduleLabel } from '@/lib/settings/modules'   // (One Settings 2026-11-28) the row's name in the studio's word (Quote rules · Quotation rules)
import { AREA_LABEL, permissionRows, REACH_LABEL, RULE_PLACES, type PermissionArea, type PermissionRow, type Reach, type StudioRules } from '@/lib/settings/permissions'
import { BUILTIN_ROLES, EMPTY_ROLE_TABLE, withRoleTable, type BuiltinRole, type CustomRole, type RoleTable } from '@/lib/settings/role-resolve'
import { roleScope } from '@/lib/settings/roles'
import { TEAM_ROWS } from '@/lib/projects/policy'   // (the Cut 3 follow-ups, ro2 · ro3)

/** The rows whose every server gate reads the resolver — the boxes an Owner ticks. Each names the rule it routes. */
export const ROUTED_KEYS: ReadonlySet<string> = new Set([
  /* Studio */ 'sent-messages',
  /* Leads */ 'delete-lead', 'insights',
  /* Quotes and contracts */ 'approve', 'payments', 'delete-quote', 'delete-contract', 'unsign', 'countersign', 'delete-xray',
  /* Templates and the price book */ 'publish', 'price-book', 'folders', 'file-template',
  /* Design tools */ 'viz-design', 'viz-room', 'viz-folder', 'materials',
  /* Client portal */ 'portal-setup',
  /* Projects */ 'project-create', 'project-update-approve', 'project-handover-review', 'project-reopen', 'project-delete', 'project-schedule-answer', 'crew-check', 'crew-see',
  /* Money in */ 'invoice-void', 'vo-approved',
  /* Money out */ 'cost-figures', 'po-approve', 'expense-approve', 'pay-out', 'vendor-change',
  /* Profit and commission */ 'commission-run',
  /* (the Cut 3 follow-ups 2026-11-03, his "As recommended" on ro2 · ro3) the rows that follow who works on the project, and Client payments'
     record · confirm · reverse — every gate reads `onProject` (lib/projects/policy.ts) with its row's key */
  ...TEAM_ROWS,
])

/** Rows read by the same rule as another row — they move with it. */
export const FOLLOWS: Readonly<Record<string, string>> = {
  'price-book-approve': 'price-book', 'price-book-sections': 'price-book', 'project-remake': 'project-delete', 'crew-mark': 'vendor-change',
  'bill-approve': 'po-approve', 'payments-approve': 'payments',
}
const OWNER_ONLY = new Set(['owner', 'ai-buy', 'ai-amounts', 'ai-plan'])
const STUDIO_RULES = new Set(['settings', 'members', 'member-details', 'member-paynow', 'lead-setup', 'studio-compliance', 'qanvast-listing', 'client-messages', 'about-page'])
const WHO_SEES = new Set(['see', 'assign', 'project-see', 'project-members', 'files-change', 'cost-line', 'profit-see'])
const EVERYONE = new Set(['payments-pick', 'price-book-personal', 'ai-use', 'layout-start', 'vendor-add'])
/** (lib/settings/roles.ts) the areas Accounting and Marketing work in — every other area stays closed to them, whatever is ticked */
const OPEN_AREAS: Partial<Record<BuiltinRole, readonly PermissionArea[]>> = {
  Accounting: ['Studio', 'Money in', 'Money out', 'Profit and commission'], Marketing: ['Studio', 'Leads'],
}

/* ── the words (invented copy, his now — card p1-b1's `copy` and the drawing) ── */
export const ROLES_EDIT_HELP = { lead: 'What each role may do, as the app checks it. Tick a box to change it for every member with that role — the Owner keeps everything. A member’s own exceptions are on ', link: 'Settings › Members', end: '.' }
export const NEW_ROLE = 'New role'
const REST = {
  owner: 'The Owner keeps everything.',
  ownerOnly: 'Only an Owner does this — the app keeps it to the Owner.',
  studio: 'The studio’s rules and its team stay with Owners and Admins.',
  everyone: 'Every member does this.',
  own: 'The app’s own rule decides this one.',
}
/** Why a box rests — null = an Owner may tick it. */
export function restReason(row: Pick<PermissionRow, 'key' | 'area'>, base: BuiltinRole, rules: Pick<StudioRules, 'paymentLock'>, rowsByKey?: ReadonlyMap<string, Pick<PermissionRow, 'action'>>): string | null {
  if (base === 'Owner') return REST.owner
  const open = OPEN_AREAS[base]
  if (open && !open.includes(row.area)) return `${roleScope(base)} — this area stays closed to them.`
  if (OWNER_ONLY.has(row.key)) return REST.ownerOnly
  if (STUDIO_RULES.has(row.key)) return REST.studio
  if (WHO_SEES.has(row.key)) { const place = RULE_PLACES[row.key]; return place ? `Set under ${place.label}.` : 'Follows Who sees leads, above.' }
  const followed = FOLLOWS[row.key]
  if (followed) { const f = rowsByKey?.get(followed); return f ? `Follows “${f.action}”.` : REST.own }
  if (EVERYONE.has(row.key)) return REST.everyone
  if (row.key === 'payments' && !rules.paymentLock) return `Set under ${RULE_PLACES.payments?.label ?? moduleLabel('quotes')} — every member changes it while it isn’t locked.`
  if (ROUTED_KEYS.has(row.key)) return null
  /* (ro2 · ro3) every project-team row is a box now; what rests here is a rule whose page reads the books' role, not the row (pay commission,
     credit notes, Xero, see commission, Workload and Reports › Projects, project capacity, AI usage — his ro4: "when a studio asks") */
  return REST.own
}

/* ── what a box means ── */
const ON: ReadonlySet<Reach> = new Set<Reach>(['yes', 'own', 'team', 'money', 'project', 'lead'])
/** The routes the studio set elsewhere — the box reads unticked, its route said beside it. */
const ROUTE: ReadonlySet<Reach> = new Set<Reach>(['submit', 'submit-team', 'submit-own', 'backup', 'peer'])
export const isTicked = (r: Reach): boolean => ON.has(r)
export const isRoute = (r: Reach): boolean => ROUTE.has(r)
/** The tick an Owner's press stores — true · false · null (put back the app's rule) — for a box that reads `shown`, whose rule says `builtin`. */
export function nextGrant(builtin: Reach, shown: Reach): boolean | null {
  const on = isTicked(shown)
  if (on) return isTicked(builtin) ? false : null
  return isTicked(builtin) ? null : true
}

/* ── the columns ── */
export type RoleColumnDef = { key: string; label: string; base: BuiltinRole; custom: boolean; count: number; copiedFrom: string | null }
/** The table's columns: the six roles the app ships, then the studio's own, each with how many active members hold it. */
export function roleColumns(table: RoleTable, team: readonly { id: string; role: string; isActive?: boolean | null }[]): RoleColumnDef[] {
  const live = team.filter((m) => m.isActive !== false)
  const heldBy = (id: string) => table.memberRole[id] ?? null
  const builtins = BUILTIN_ROLES.map((r) => ({ key: r, label: r, base: r, custom: false, copiedFrom: null, count: live.filter((m) => m.role === r && !heldBy(m.id)).length }))
  const own = table.roles.map((r) => ({ key: r.id, label: r.name, base: r.base, custom: true, copiedFrom: r.copiedFrom, count: live.filter((m) => heldBy(m.id) === r.id).length }))
  return [...builtins, ...own]
}

/** Every row's reach for a member of `base` whose ticks are `grants` — worked out by the same rules the app enforces, with only those ticks in
    place (so a row that reads another row's rule moves with it). */
export function columnReach(rules: StudioRules, base: BuiltinRole, grants: Readonly<Record<string, boolean>> | undefined): Map<string, Reach> {
  const t: RoleTable = { roles: [], grants: grants ? { [base]: { ...grants } } : {}, exceptions: {}, memberRole: {} }
  const rows = withRoleTable(t, () => permissionRows(rules))
  return new Map(rows.map((r) => [r.key, r.reach[base]]))
}
/** The rows as the app ships them — no tick anywhere. */
export const builtinRows = (rules: StudioRules): PermissionRow[] => withRoleTable(EMPTY_ROLE_TABLE, () => permissionRows(rules))

/** A column's ticks: a studio role's own, else the built-in role's. */
export const grantsOf = (table: RoleTable, col: Pick<RoleColumnDef, 'key'>): Readonly<Record<string, boolean>> => table.grants[col.key] ?? {}

/** What a box says beside it: the reach's words (Their own …), its route (Submits for approval …), nothing for Yes / No. */
export const cellWords = (r: Reach): string | null => (r === 'yes' || r === 'no' ? null : REACH_LABEL[r])

/* ── a member's exceptions (Company › Members) ── */
/** "approves quotes" for "Approve a quote": the action in a member's words — the first verb takes its s. */
const OWN_WORDS: Readonly<Record<string, string>> = { approve: 'approves quotes', publish: 'publishes quote templates' }
export function doesWords(key: string, action: string): string {
  if (OWN_WORDS[key]) return OWN_WORDS[key]!
  const [first = '', ...rest] = action.split(' ')
  const w = first.toLowerCase().replace(/,$/, '')
  const s = /(s|sh|ch|x|z)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`
  return [s + (first.endsWith(',') ? ',' : ''), ...rest].join(' ')
}
/** The verb's own form — "delete a lead" — for a member's exception that takes something away. */
const doWords = (key: string, action: string) => (key === 'approve' ? 'approve quotes' : key === 'publish' ? 'publish quote templates' : action.charAt(0).toLowerCase() + action.slice(1))
const an = (role: string) => (/^[AEIOU]/.test(role) ? `an ${role}` : `a ${role}`)
/** One exception as Company › Members' Role box says it: "Also approves quotes — beyond a Designer" · "Doesn’t delete a lead — unlike a Designer". */
export const exceptionLine = (key: string, action: string, allowed: boolean, roleName: string): string =>
  allowed ? `Also ${doesWords(key, action)} — beyond ${an(roleName)}` : `Doesn’t ${doWords(key, action)} — unlike ${an(roleName)}`
/** "Designer · 1 exception". */
export const roleBoxWords = (roleName: string, exceptions: number): string => (exceptions ? `${roleName} · ${exceptions} exception${exceptions === 1 ? '' : 's'}` : roleName)
export const savedFor = (who: string): string => `Saved for every ${who}`
export const savedForMember = (name: string): string => `Saved for ${name}`

/** The custom roles a member's Role menu offers, by name; a built-in name is never taken by one. */
export const ROLE_NAME_MAX = 30
export function roleNameProblem(name: string, roles: readonly CustomRole[], except?: string): string | null {
  const n = name.trim()
  if (!n) return null
  if (n.length > ROLE_NAME_MAX) return `Up to ${ROLE_NAME_MAX} characters`
  const clash = [...BUILTIN_ROLES, ...roles.filter((r) => r.id !== except).map((r) => r.name)].find((x) => x.toLowerCase() === n.toLowerCase())
  return clash ? `There’s already a role called “${clash}”` : null
}

export { AREA_LABEL }
