'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Checkbox } from '@/components/ds'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { Dialog } from '@/components/om/dialog'
import { Icon } from '@/components/om/icon'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt } from '@/components/leads/tasks/use-run'
import { AREA_LABEL, permissionGroups, type PermissionArea, type PermissionRow, type Reach } from '@/lib/settings/permissions'
import { isBuiltinRole, type BuiltinRole, type RoleTable } from '@/lib/settings/role-resolve'
import { builtinRows, cellWords, columnReach, exceptionLine, isTicked, restReason, roleBoxWords, savedForMember } from '@/lib/settings/role-editor'
import type { MemberRolesData } from '@/lib/settings/role-data'
import { setMemberException, setMemberStudioRole } from '@/app/settings/actions'
import styles from './member-role.module.css'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

type Who = { id: string; name: string; role: string; customRoleId?: string | null; isActive?: boolean | null }

/** A member's role as the studio reads it: their studio role's name (else the built-in role), the ticks they follow, their own exceptions — and
    every exception said as the Role box says it. Pure. */
export function memberRoleFacts(m: Who, data: Pick<MemberRolesData, 'table' | 'rules'>) {
  const base: BuiltinRole = isBuiltinRole(m.role) ? m.role : 'Designer'
  const custom = m.customRoleId ? data.table.roles.find((r) => r.id === m.customRoleId) ?? null : null
  const roleKey = custom?.id ?? base
  const roleName = custom?.name ?? base
  const roleGrants = data.table.grants[roleKey] ?? {}
  const mine = base === 'Owner' ? {} : data.table.exceptions[m.id] ?? {}
  const rows = builtinRows(data.rules)
  const roleReach = columnReach(data.rules, base, roleGrants)
  const memberReach = columnReach(data.rules, base, { ...roleGrants, ...mine })
  const lines = rows.filter((r) => r.key in mine && roleReach.get(r.key) !== memberReach.get(r.key))
    .map((r) => exceptionLine(r.key, r.action, isTicked(memberReach.get(r.key) ?? 'no'), roleName))
  return { base, custom, roleKey, roleName, rows, roleReach, memberReach, mine, lines }
}

/**
 * (the pending calls build 2026-11-03, card p1-b1 — his "As recommended") Company › Members' Role box: it reads "Designer · 1 exception" when a
 * member has exceptions of their own (a hover or a tap says each — "Also approves quotes — beyond a Designer"), lists the studio's own roles
 * beside the six the app ships, and its menu's last row opens the member's exceptions (an Owner's to set). The built-in roles keep Company ›
 * Members' own change (`onBuiltin`); a studio role, or leaving one, goes through `setMemberStudioRole`.
 */
export function MemberRoleField({ member, block, options, roles, onBuiltin, refuse }: {
  member: Who
  /** why the viewer may not change this member's role — the field rests, as today */
  block: string | null
  /** the built-in roles the viewer may give (Owner only for an Owner) */
  options: readonly string[]
  roles?: MemberRolesData
  onBuiltin: (role: string) => void
  /** (REG-4965) asked before a studio role is given, with the built-in role it rests on — true when the page refused it and said why (the
      plan's seats); a built-in role goes through `onBuiltin`, which asks it itself */
  refuse?: (base: string) => boolean
}) {
  const router = useRouter()
  const snackbar = useSnackbar()
  const [editing, setEditing] = useState(false)
  if (!roles) {
    return block ? <Tooltip label={block}><span><TextField label="Role" mode="select" size="s" options={[...options]} value={member.role} disabled onChange={() => {}} /></span></Tooltip>
      : <TextField label="Role" mode="select" size="s" options={options} value={member.role} onChange={onBuiltin} />
  }
  const f = memberRoleFacts(member, roles)
  const shown = roleBoxWords(f.roleName, f.lines.length)
  const studioRoles = roles.table.roles.filter((r) => r.base !== 'Owner')
  const all = [...options, ...studioRoles.map((r) => r.name)]
  const pick = async (v: string) => {
    if (v === shown || v === f.roleName) return   // the role it already holds
    const custom = studioRoles.find((r) => r.name === v) ?? null
    if (!custom && !f.custom) { onBuiltin(v); return }   // no studio role on either side — Company › Members' own change, its own words
    if (refuse?.(custom ? custom.base : v)) return   // (REG-4965) into a seat with none free: said by the page, never sent
    try {
      const r = await setMemberStudioRole(member.id, custom ? custom.id : v)
      if ('error' in r) { snackbar({ message: r.error }); return }
      snackbar({ message: `${member.name} is now ${/^[AEIOU]/.test(v) ? 'an' : 'a'} ${v}` })   // Company › Members' own words for a role change
      router.refresh()
    } catch { snackbar({ message: couldnt('change the role') }) }
  }
  const action = member.role === 'Owner' ? undefined
    : { label: 'Exceptions…', onSelect: () => setEditing(true), disabled: !roles.owner, help: roles.owner ? undefined : 'Only an Owner sets a member’s exceptions', testId: 'member-exceptions' }   // invented copy
  const field = block
    ? <Tooltip label={block}><span><TextField label="Role" mode="select" size="s" options={all} value={shown} disabled onChange={() => {}} /></span></Tooltip>
    : <TextField label="Role" mode="select" size="s" options={all} value={shown} onChange={(v) => { void pick(v) }} action={action} />
  return (
    <>
      {f.lines.length && !block ? <Tooltip label={f.lines.join(' · ')} side="top"><span data-testid="member-exception-words">{field}</span></Tooltip> : field}
      {editing ? <MemberExceptionsDialog member={member} roles={roles} onClose={() => { setEditing(false); router.refresh() }} /> : null}
    </>
  )
}

/** "{Name}’s exceptions" — the member's own boxes, one per action an Owner may tick for their role; a box that differs from the role's says so. */
function MemberExceptionsDialog({ member, roles, onClose }: { member: Who; roles: MemberRolesData; onClose: () => void }) {
  const snackbar = useSnackbar()
  const [table, setTable] = useState<RoleTable>(roles.table)
  const f = memberRoleFacts(member, { table, rules: roles.rules })
  const byKey = new Map(f.rows.map((r) => [r.key, r]))
  const editable = f.rows.filter((r) => restReason(r, f.base, roles.rules, byKey) === null)
  const groups = permissionGroups(editable)
  const [open, setOpen] = useState<Set<PermissionArea>>(() => new Set(groups.filter((g, i) => i === 0 || g.rows.some((r) => r.key in f.mine)).map((g) => g.area)))
  const first = member.name.split(/\s+/)[0] || member.name
  const putMine = (key: string, v: boolean | null) => setTable((t) => {
    const e = { ...(t.exceptions[member.id] ?? {}) }
    if (v === null) delete e[key]; else e[key] = v
    return { ...t, exceptions: { ...t.exceptions, [member.id]: e } }
  })
  const toggle = async (row: PermissionRow) => {
    const role: Reach = f.roleReach.get(row.key) ?? 'no'
    const now: Reach = f.memberReach.get(row.key) ?? 'no'
    const next = isTicked(now) ? (isTicked(role) ? false : null) : (isTicked(role) ? null : true)
    const prev = f.mine[row.key] ?? null
    putMine(row.key, next)
    try {
      const r = await setMemberException({ memberId: member.id, key: row.key, allowed: next })
      if ('error' in r) { putMine(row.key, prev); snackbar({ message: r.error }); return }
      snackbar({ message: savedForMember(first), actionLabel: 'Undo', onAction: () => { putMine(row.key, prev); void setMemberException({ memberId: member.id, key: row.key, allowed: prev }).then((u) => { if ('error' in u) { putMine(row.key, next); snackbar({ message: u.error }) } }, () => { putMine(row.key, next); snackbar({ message: couldnt('put the box back') }) }) } })
    } catch { putMine(row.key, prev); snackbar({ message: couldnt('save the box') }) }
  }
  return (
    <Dialog open onClose={onClose} title={`${possessive(first)} exceptions`} size="modal" width={600} portal
            subtitle={`A tick here changes it for ${first} alone — everything else follows ${f.roleName}.`}
            footer={<Button onPress={onClose} data-testid="member-exceptions-done">Done</Button>}>
      <div className={styles.list} data-testid="member-exceptions-dialog">
        {groups.map((g) => {
          const isOpen = open.has(g.area)
          return (
            <section key={g.area} className={styles.area}>
              <button type="button" className={styles.fold} aria-expanded={isOpen} onClick={() => setOpen((s) => { const n = new Set(s); if (n.has(g.area)) n.delete(g.area); else n.add(g.area); return n })}>
                <Icon name={isOpen ? 'expand_less' : 'expand_more'} size={20} /><span>{AREA_LABEL[g.area]}</span><span className={styles.count}>· {g.rows.length} action{g.rows.length === 1 ? '' : 's'}</span>
              </button>
              {isOpen ? g.rows.map((row) => {
                const role = f.roleReach.get(row.key) ?? 'no', now = f.memberReach.get(row.key) ?? 'no'
                const differs = role !== now
                const words = differs ? (isTicked(now) ? `Beyond ${an(f.roleName)}` : `Unlike ${an(f.roleName)}`) : cellWords(now)
                return (
                  <div key={row.key} className={styles.row} data-testid={`exception-${row.key}`} data-differs={differs || undefined}>
                    <Checkbox isSelected={isTicked(now)} onChange={() => { void toggle(row) }}>{row.action}</Checkbox>
                    {words ? <span className={differs ? styles.differs : styles.words}>{words}</span> : null}
                  </div>
                )
              }) : null}
            </section>
          )
        })}
      </div>
    </Dialog>
  )
}
const an = (role: string) => (/^[AEIOU]/.test(role) ? `an ${role}` : `a ${role}`)
