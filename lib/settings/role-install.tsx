'use client'

import { installRoleTable, type RoleTable } from '@/lib/settings/role-resolve'

/**
 * (the pending calls build 2026-11-03, card p1-b1) The studio's roles table, put in place for this browser's rules — the shell and the editors'
 * frame render it first, so every page that asks a rule (a Delete in a row's menu, a folder's rename) answers as the server will. It draws
 * nothing. Installing while rendering keeps the server's render and the browser's first render on the same table (no flash, no mismatch).
 */
export function RoleTableInstall({ table }: { table: RoleTable | null }) {
  installRoleTable(table)
  return null
}
