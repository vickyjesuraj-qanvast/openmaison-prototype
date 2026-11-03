import 'server-only'
import { cache } from 'react'
import { isNotNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { memberPermissionExceptions, members, rolePermissions, studioRoles } from '@/lib/db/schema'
import { EMPTY_ROLE_TABLE, installRoleTable, isBuiltinRole, type RoleTable } from '@/lib/settings/role-resolve'

/**
 * (the pending calls build 2026-11-03, card p1-b1) The studio's roles table, read once a request and put in place for every rule
 * (lib/settings/role-resolve.ts). `sessionMemberId` asks for it, so any gate that asks who the member is has it before it decides. A database
 * that predates the tables (a script against an old copy) reads as no customising — the app's own rules.
 */
export async function readRoleTable(): Promise<RoleTable> {
  try {
    const [roles, grants, exceptions, held] = await Promise.all([
      db.select().from(studioRoles),
      db.select({ roleKey: rolePermissions.roleKey, permKey: rolePermissions.permKey, allowed: rolePermissions.allowed }).from(rolePermissions),
      db.select({ memberId: memberPermissionExceptions.memberId, permKey: memberPermissionExceptions.permKey, allowed: memberPermissionExceptions.allowed }).from(memberPermissionExceptions),
      db.select({ id: members.id, customRoleId: members.customRoleId }).from(members).where(isNotNull(members.customRoleId)),
    ])
    const t: RoleTable = { roles: [], grants: {}, exceptions: {}, memberRole: {} }
    for (const r of roles) if (isBuiltinRole(r.baseRole) && r.baseRole !== 'Owner') t.roles.push({ id: r.id, name: r.name, base: r.baseRole, copiedFrom: r.copiedFrom })
    t.roles.sort((a, b) => a.name.localeCompare(b.name))
    for (const g of grants) (t.grants[g.roleKey] ??= {})[g.permKey] = g.allowed
    for (const e of exceptions) (t.exceptions[e.memberId] ??= {})[e.permKey] = e.allowed
    const known = new Set(t.roles.map((r) => r.id))
    for (const m of held) if (m.customRoleId && known.has(m.customRoleId)) t.memberRole[m.id] = m.customRoleId
    return t
  } catch {
    return EMPTY_ROLE_TABLE
  }
}

/* the request's own copy — a holder, so an action that changes the table puts the fresh one in place for the page it then draws */
const requestBox = cache((): { t: RoleTable | null } => ({ t: null }))

/** Read and install — once a request (React's `cache`); outside a request every call reads afresh. */
export async function loadRoleTable(): Promise<RoleTable> {
  const box = requestBox()
  box.t ??= await readRoleTable()
  installRoleTable(box.t)
  return box.t
}

/** After a change: read the table again and put it in place for the rest of this request. */
export async function refreshRoleTable(): Promise<RoleTable> {
  const box = requestBox()
  box.t = await readRoleTable()
  installRoleTable(box.t)
  return box.t
}
