/**
 * (the pending calls build 2026-11-03 — card c24-4, REG-4896; FROM-1.0-TO-2.0.md §9 #4, as recommended) THE PORT OF 1.0's MEMBERS' ROLES. Pure:
 * no database, no clock — a port script reads 1.0's `studio_members` rows, calls this, and writes what it answers into `members.role` ·
 * `members.is_active` (map 12 §2's landing order: members first, then the studio, then the rest).
 *
 * 1.0 (`studio_members.tags`, `deployment/qanvast` and `deployment/plg`): a member carries tags — `owner`, `admin`, `manager` (Dyel's lead
 * managers), `id` (an interior designer) and `accounting` (the studio's bookkeeper: Finance only, src/lib/access-control.ts). Where 1.0 needs one
 * role it picks by `TAG_PRIORITY` = owner > admin > accounting > id, and an untagged member reads as `id` (e.g.
 * src/app/api/leads/mutations/[id]/archive/route.ts).
 *
 * 2.0 (map 12, design-source/context/parity/12-accounts-setup-migration-map-2026-09-25.md §2): tags → ONE role by priority owner > admin >
 * manager > id (D-140). Map 12 was written before 2.0 had an Accounting role (parity map P-I, 2026-10-10 — lib/settings/roles.ts), so it landed an
 * accounting-only member inactive, and only when a ported record named them. Now:
 *   · a member tagged ONLY `accounting` lands as 2.0's **Accounting**, active as 1.0 had them — they see what the demo's Priya Tan sees (the
 *     Dashboard's money tiles, Company › Finance; Leads and Projects refuse them and point to Finance). Landing them inactive would lock out the
 *     person who keeps the books on day one; an Owner can still change the role in Company › Members;
 *   · a member with `accounting` AND another role tag keeps that role's mapping, as map 12 says ({id, accounting} → Designer);
 *   · every other tag maps as map 12 says; an untagged member is a Designer (1.0's own `?? "id"`);
 *   · an inactive 1.0 member lands only when a ported record names them, inactive (map 12, unchanged — `land: false` otherwise).
 * Nothing on screen changes: the role and the switch are the ones Company › Members already shows.
 */

/** 2.0's roles a port can land a 1.0 member in (`members.role`; Marketing has no 1.0 tag). */
export type PortRole = 'Owner' | 'Admin' | 'Manager' | 'Designer' | 'Accounting'

/** A 1.0 member as this step reads it. */
export type V1Member = {
  id: string
  /** `studio_members.tags` — 1.0's role tags, any case; null / empty = untagged */
  tags: readonly string[] | null | undefined
  /** `studio_members.is_active` */
  is_active: boolean
  /** a ported record (a lead's member, a quote's creator, an activity line …) names this member — what lands an inactive one */
  named?: boolean
}

/** What the port writes for one 1.0 member — or that it lands nobody (an inactive member no record names). */
export type PortedMember =
  | { land: true; role: PortRole; active: boolean; why: 'role-tag' | 'accounting-only' | 'untagged' }
  | { land: false; why: 'inactive-unnamed' }

/** Map 12's priority — the first tag a member carries decides (D-140). `accounting` is not in it: it decides only alone. */
const PRIORITY: readonly [string, PortRole][] = [['owner', 'Owner'], ['admin', 'Admin'], ['manager', 'Manager'], ['id', 'Designer']]

/** One 1.0 member's 2.0 role and switch. */
export function portMemberRole(m: V1Member): PortedMember {
  if (!m.is_active && !m.named) return { land: false, why: 'inactive-unnamed' }
  const tags = new Set((m.tags ?? []).map((t) => String(t).trim().toLowerCase()).filter(Boolean))
  const ranked = PRIORITY.find(([tag]) => tags.has(tag))
  if (ranked) return { land: true, role: ranked[1], active: m.is_active, why: 'role-tag' }
  /* (card c24-4) accounting and nothing else: the bookkeeper — Accounting, as active as 1.0 had them */
  if (tags.has('accounting')) return { land: true, role: 'Accounting', active: m.is_active, why: 'accounting-only' }
  return { land: true, role: 'Designer', active: m.is_active, why: 'untagged' }
}
