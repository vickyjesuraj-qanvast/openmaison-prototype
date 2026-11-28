/**
 * (the pending calls build 2026-11-03, card p1-b1 — his "As recommended" on "A studio’s own roles, and one member’s exceptions"; REVERSES
 * REG-1824, the roles editor his Q-40 held) THE ONE RESOLVER. Every rule that decides whether a member may do one of Settings › Roles & access'
 * actions reads it: the studio's tick for that member's role, or the member's own exception, wins over the app's own rule — and with nothing
 * customised every rule answers exactly as it always has (no rows = the built-in roles as the app ships them).
 *
 * 1.0's PLG matrix (src/lib/access-control.ts `resolveCanPerformAction` · `resolveEffectivePermissions`): a role's grants, then a member's
 * override, most specific wins, a missing key falls through to the built-in rule. 2.0 keeps that shape, and keeps only DELTAS: a role's tick is
 * stored only where it differs from the app's rule, a member's only where it differs from their role's.
 *
 *   override(who, key)  the member's exception → their own role's tick (a studio role's, else the built-in role's) → undefined (the app's rule)
 *   allows(who, key, b) override ?? b — `b` is the rule's own answer for this member and this record
 *
 * The Owner keeps everything: nothing is ever read for an Owner. A rule passes `who` as the member it is about — an object with the member's
 * `id` (the viewer, a member row) reaches their studio role and their exceptions; a bare role string reaches only the built-in role's ticks.
 *
 * The table is the studio's (small: its roles, their ticks, the members' exceptions). The server installs it once a request
 * (lib/settings/role-table.ts `loadRoleTable`, from `sessionMemberId` — every gate asks who the member is first); the browser installs it from
 * the shell (lib/settings/role-install.tsx). Pure, client-safe; one import (the slot it is kept in, itself pure), so every rule file may read it.
 */
import { studioSlot } from '@/lib/studios/scope'

/** The roles the app ships, in Company › Members' order. */
export const BUILTIN_ROLES = ['Owner', 'Admin', 'Manager', 'Designer', 'Marketing', 'Accounting'] as const
export type BuiltinRole = (typeof BUILTIN_ROLES)[number]
export const isBuiltinRole = (v: unknown): v is BuiltinRole => typeof v === 'string' && (BUILTIN_ROLES as readonly string[]).includes(v)

/** A role the studio made: its name, the built-in role it stands on (every rule that reads a role as the app ships it), what it was copied from. */
export type CustomRole = { id: string; name: string; base: BuiltinRole; copiedFrom: string | null }

export type RoleTable = {
  roles: CustomRole[]
  /** role key (a built-in name or a studio role's id) → action key → allowed — only where it differs from the app's rule */
  grants: Record<string, Record<string, boolean>>
  /** member id → action key → allowed — only where it differs from their role's */
  exceptions: Record<string, Record<string, boolean>>
  /** member id → the studio role they hold */
  memberRole: Record<string, string>
}
export const EMPTY_ROLE_TABLE: RoleTable = Object.freeze({ roles: [], grants: {}, exceptions: {}, memberRole: {} }) as RoleTable

/* (the studio switch 2026-11-24 — lane PU) one table per studio on the server, as each browser holds its own studio (lib/studios/scope.ts) */
const slot = studioSlot<RoleTable>(EMPTY_ROLE_TABLE)
const current = (): RoleTable => slot.get()
/** Put the studio's table in place — the server once a request, the browser from the shell. */
export function installRoleTable(t: RoleTable | null | undefined): void { slot.set(t ?? EMPTY_ROLE_TABLE) }
export const currentRoleTable = (): RoleTable => current()
/** Run `fn` against `t` and put the installed table back — synchronous, so nothing else runs in between (the roles table's columns, each
    worked out as its own role would be). */
export function withRoleTable<T>(t: RoleTable, fn: () => T): T {
  const was = current()
  slot.set(t)
  try { return fn() } finally { slot.set(was) }
}

/** Who a rule is about: a member (their `id` and built-in `role`), or a bare role. */
export type Who = string | null | undefined | { readonly id?: string | null; readonly role?: string | null }
export const roleOf = (w: Who): string | null => (typeof w === 'object' && w !== null ? w.role ?? null : w ?? null)
export const idOf = (w: Who): string | null => (typeof w === 'object' && w !== null ? w.id ?? null : null)

/** The role a member's ticks are read under: the studio role they hold, else their built-in role. */
export function roleKeyOf(w: Who, t: RoleTable = current()): string | null {
  const id = idOf(w)
  const custom = id ? t.memberRole[id] : undefined
  if (custom && t.roles.some((r) => r.id === custom)) return custom
  return roleOf(w)
}

/** The studio's tick for this member and action, where it differs from the app's rule — undefined = the app's rule. Never the Owner's. */
export function override(w: Who, key: string, t: RoleTable = current()): boolean | undefined {
  if (roleOf(w) === 'Owner') return undefined   // the Owner keeps everything
  const id = idOf(w)
  if (id) { const e = t.exceptions[id]?.[key]; if (e !== undefined) return e }
  const rk = roleKeyOf(w, t)
  return rk ? t.grants[rk]?.[key] : undefined
}

/** Whether `who` may: the studio's tick where it set one, else the rule's own answer `builtin`. */
export const allows = (w: Who, key: string, builtin: boolean, t: RoleTable = current()): boolean => override(w, key, t) ?? builtin

/** A refusal as the rules give it (null = allowed): the studio's tick decides first — allowed, or refused with `rule`. */
export function blocks(w: Who, key: string, builtin: string | null, rule: string, t: RoleTable = current()): string | null {
  const o = override(w, key, t)
  return o === undefined ? builtin : o ? null : (builtin ?? rule)
}

/** The name a member's role reads under — their studio role's, else the built-in role. */
export function roleNameOf(w: Who, t: RoleTable = current()): string {
  const rk = roleKeyOf(w, t)
  return t.roles.find((r) => r.id === rk)?.name ?? roleOf(w) ?? ''
}

/**
 * (the Cut 3 follow-ups 2026-11-03, ro2 · ro3) What a refusal says when it is the studio's tick — not the app's own rule — that said no: a
 * member's own exception, or their role's box in Settings › Roles & access. null = no tick refused it (the rule's own words stand).
 * *(invented copy)*
 */
export const ROLE_TICK_RULE = 'An Owner turned this off for your role in Settings › Roles & access'
export const MEMBER_TICK_RULE = 'An Owner turned this off for you on Settings › Members'
export function tickRefusal(w: Who, key: string, t: RoleTable = current()): string | null {
  if (roleOf(w) === 'Owner') return null
  const id = idOf(w)
  const e = id ? t.exceptions[id]?.[key] : undefined
  if (e !== undefined) return e ? null : MEMBER_TICK_RULE
  const rk = roleKeyOf(w, t)
  return rk && t.grants[rk]?.[key] === false ? ROLE_TICK_RULE : null
}
