'use client'

import { moduleLabel } from '@/lib/settings/modules'   // (One Settings 2026-11-28) the row's name in the studio's word (Quote rules · Quotation rules)
import { useRef, useState, type ReactNode } from 'react'
import { Button, Checkbox } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem } from '@/components/leads/dropdown'
import { Tooltip } from '@/components/om/tooltip'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt } from '@/components/leads/tasks/use-run'
import { AREA_LABEL, PERMISSION_AREAS, permissionGroups, REACH_LABEL, RULE_PLACES, type PermissionArea, type PermissionRow, type Reach, type StudioRules } from '@/lib/settings/permissions'
import { EMPTY_ROLE_TABLE, type CustomRole, type RoleTable } from '@/lib/settings/role-resolve'
import { NEW_ROLE, ROLES_EDIT_HELP, builtinRows, cellWords, columnReach, grantsOf, isRoute, isTicked, nextGrant, restReason, roleColumns, savedFor, type RoleColumnDef } from '@/lib/settings/role-editor'
import { moduleLinks, settingsHref } from '@/lib/settings/modules'
import { MENU_DOOR, ROLES_TITLE, WHO_MAY_HELP, studioHelp } from '@/lib/settings/copy'
import { MENU_ROLE_ROWS } from '@/lib/menu/model'   // (the menu, REG-5471)   // (pending modules S17) the words the ghost reads too
import { ModuleHead } from './module-head'
import { HelpLink } from '@/components/company/help-link'
import { resetRoleTicks, restoreRoleTicks, setRoleTick } from './actions'
import { NewRoleDialog, RenameRoleDialog, useDeleteRole } from './role-dialogs'
import styles from './settings.module.css'
import own from './studio-settings.module.css'   // (parity P-38) the groups' captions


export type TeamMember = { id: string; name: string; role: string; color: string; isYou: boolean; managerId: string | null; isActive: boolean }

/** (the pending calls build 2026-11-03, c02-pages) "Projects · 31 actions" — an area's fold says how many it holds. *(invented copy)* */
export const actionsWord = (n: number) => `${n} action${n === 1 ? '' : 's'}`
export const areaSlug = (a: PermissionArea) => a.toLowerCase().replace(/[^a-z]+/g, '-')

/**
 * (REG-645, settings parity Q-03 · Q-04) Settings › Studio — 1.0's Accounts › Studio group on 2.0's pieces: **Who may do what** — the four
 * roles against every action the app checks, computed from the rules themselves (`permissionRows`). (parity map, FB-114) Five, with Accounting.
 * Studio Health stays out (the platform's telemetry, Q-16).
 * (one-home N-06) The read-only Team and Issuing entities cards are gone — they copied Company › Members and Company › Profile, which hold
 * those records; the module head's *Kept in Company:* links open them, with the way back here.
 * (pending modules S14 — card held:settings-company, as recommended) **Roles & access**: the module is named for what it holds, and **Who sees
 * leads** moved in from Lead management — it decides who sees a lead and everything on it (its project, quotes, contracts, files, X-Ray
 * readings, Qanvast Ops), so it sits beside the table whose rows it changes: a pick shows at once in *See a lead* / *See a project*.
 * (the restore 2026-10-31, R-290 · R-293) the table is on the page again, every role side by side, and the head's *Kept in Company:* doors are
 * back — the calm build's one row (*See the list*) and its drawer went with it. Its words stay the calm build's: the title *What each role can
 * do* (the table keeps its accessible name "Who may do what"), the areas' captions by `AREA_LABEL` (Client payments · Costs).
 * (the pending calls build 2026-11-03, card p1-b1 — his "As recommended"; REVERSES REG-1824) **The table is the editor, for Owners**: each
 * role's column takes a tick box per action the app checks through the one resolver (lib/settings/role-editor.ts `ROUTED_KEYS`); a tick saves
 * at once with Undo and changes it for every member with that role; a box the app can't allow rests as today's mark and says why on a tap.
 * **New role** makes a role from a copy of another, with its own name — its column joins the table. Everyone else reads the table as the app
 * enforces it, the studio's ticks included. (card c02-pages) **The areas fold**: each caption is a fold with its count, Studio open (and any
 * area holding a change), *Open all* in the card's head.
 */
export function StudioSettings({ studioName, team, rules, backupName, setup = null, visibility = null, costs = null, readOnly = false, roleTable = EMPTY_ROLE_TABLE, editsRoles = false }: {
  studioName: string
  /** (pending modules S08) Set up your studio — above Who may do what while it shows for this member */
  setup?: ReactNode
  /** (pending modules S14) Who sees leads — the card (settings-view.tsx holds its state), above Who may do what */
  visibility?: ReactNode
  /** (pending modules S41b-1) Who sees costs and margins — the card (settings-view.tsx holds its state), after Who sees leads */
  costs?: ReactNode
  /** (REG-645, Q-08) the one read-only look: the line under the title for whoever may only read the module */
  readOnly?: boolean
  team: TeamMember[]
  rules: StudioRules
  backupName: string | null
  /** (p1-b1) the studio's roles, their ticks and the members' exceptions (lib/settings/role-table.ts) */
  roleTable?: RoleTable
  /** (p1-b1) the viewer is an Owner — the table is the editor */
  editsRoles?: boolean
}) {
  const snackbar = useSnackbar()
  const from = settingsHref('studio')
  /* the page's own copy of the roles table — a tick shows at once and is put back if the server refuses; a newer one from the server replaces it */
  const [table, setTable] = useState(roleTable)
  const [seen, setSeen] = useState(roleTable)
  if (seen !== roleTable) { setSeen(roleTable); setTable(roleTable) }
  const builtin = builtinRows(rules)   // the rows as the app ships them — what a box means
  /* (the menu, REG-5471) the two rows about places live on Settings › Menu now — one home each; the rest stay here */
  const groups = permissionGroups(builtin.filter((r) => !(MENU_ROLE_ROWS as readonly string[]).includes(r.key)))   // (parity P-38) grouped by area, in Settings' module order
  const byKey = new Map(builtin.map((r) => [r.key, r]))
  const cols = roleColumns(table, team)
  const shownBy = new Map(cols.map((c) => [c.key, columnReach(rules, c.base, grantsOf(table, c))]))
  /* (c02-pages) Studio opens, and an area holding a change from the app's rules — the rest fold */
  const [open, setOpen] = useState<Set<PermissionArea>>(() => new Set<PermissionArea>(['Studio', ...builtin.filter((r) => cols.some((c) => grantsOf(roleTable, c)[r.key] !== undefined)).map((r) => r.area)]))
  const allOpen = groups.every((g) => open.has(g.area))
  const flip = (a: PermissionArea) => setOpen((s) => { const n = new Set(s); if (n.has(a)) n.delete(a); else n.add(a); return n })

  const putGrant = (col: string, key: string, v: boolean | null) => setTable((t) => {
    const g = { ...(t.grants[col] ?? {}) }
    if (v === null) delete g[key]; else g[key] = v
    return { ...t, grants: { ...t.grants, [col]: g } }
  })
  const tick = async (col: RoleColumnDef, row: PermissionRow, shown: Reach) => {
    const next = nextGrant(row.reach[col.base], shown)
    const prev = table.grants[col.key]?.[row.key] ?? null
    putGrant(col.key, row.key, next)
    try {
      const r = await setRoleTick({ role: col.key, key: row.key, allowed: next })
      if ('error' in r) { putGrant(col.key, row.key, prev); snackbar({ message: r.error }); return }
      snackbar({
        message: savedFor(col.label), actionLabel: 'Undo',
        onAction: () => {
          putGrant(col.key, row.key, prev)
          void setRoleTick({ role: col.key, key: row.key, allowed: prev }).then((u) => { if ('error' in u) { putGrant(col.key, row.key, next); snackbar({ message: u.error }) } }, () => { putGrant(col.key, row.key, next); snackbar({ message: couldnt('put the box back') }) })
        },
      })
    } catch { putGrant(col.key, row.key, prev); snackbar({ message: couldnt('save the box') }) }
  }
  const resetColumn = async (col: RoleColumnDef) => {
    const before = table.grants[col.key] ?? {}
    setTable((t) => ({ ...t, grants: { ...t.grants, [col.key]: {} } }))
    try {
      const r = await resetRoleTicks(col.key)
      if ('error' in r) { setTable((t) => ({ ...t, grants: { ...t.grants, [col.key]: before } })); snackbar({ message: r.error }); return }
      snackbar({
        message: savedFor(col.label), actionLabel: 'Undo',
        onAction: () => { setTable((t) => ({ ...t, grants: { ...t.grants, [col.key]: r.previous } })); void restoreRoleTicks(col.key, r.previous).catch(() => snackbar({ message: couldnt('put the boxes back') })) },
      })
    } catch { setTable((t) => ({ ...t, grants: { ...t.grants, [col.key]: before } })); snackbar({ message: couldnt('put back the app’s rules') }) }
  }
  /* New role · Rename · Delete — the studio's own roles */
  const [making, setMaking] = useState<{ from: string | null } | null>(null)
  const [renaming, setRenaming] = useState<CustomRole | null>(null)
  const removeRole = useDeleteRole(
    (id) => setTable((t) => ({ ...t, roles: t.roles.filter((r) => r.id !== id), grants: Object.fromEntries(Object.entries(t.grants).filter(([k]) => k !== id)) })),
    (role, ticks) => setTable((t) => ({ ...t, roles: [...t.roles.filter((r) => r.id !== role.id), role].sort((a, b) => a.name.localeCompare(b.name)), grants: { ...t.grants, [role.id]: ticks } })),
  )
  const roleNamed = (key: string) => table.roles.find((r) => r.id === key) ?? null
  const menuFor = (col: RoleColumnDef, where = '') => (editsRoles && col.base !== 'Owner' ? (
    <RoleColumnMenu col={col} where={where} changed={Object.keys(table.grants[col.key] ?? {}).length > 0}
                    onCopy={() => setMaking({ from: col.key })} onReset={() => { void resetColumn(col) }}
                    onRename={col.custom ? () => setRenaming(roleNamed(col.key)) : undefined}
                    onDelete={col.custom ? () => { const r = roleNamed(col.key); if (r) void removeRole(r) } : undefined} />
  ) : null)

  return (
    <section className={styles.panel} aria-labelledby="settings-studio-title" data-testid="settings-studio">
      <ModuleHead id="settings-studio-title" title="Roles & access" help={studioHelp(studioName)} readOnly={readOnly}
                  links={moduleLinks('studio', from)}
                  after={<span className={styles.settingHelp} data-testid="menu-door">{MENU_DOOR.lead}<HelpLink href={settingsHref('menu')} testId="menu-door-link">{MENU_DOOR.link}</HelpLink>{MENU_DOOR.end}</span>} />   {/* (the menu, 2026-11-19 — REG-5460…) which places each role sees lives on Settings › Menu */}   {/* (one-home N-06) · (pending modules S14) */}
      {setup}
      {visibility}
      {costs}

      <div className={styles.setting} id="studio-roles" data-testid="studio-roles">
        <div className={styles.settingHead}>
          <span className={styles.settingTitle}>{ROLES_TITLE}</span>
          {editsRoles
            ? <span className={styles.settingHelp} data-testid="roles-help">{ROLES_EDIT_HELP.lead}<HelpLink href="/company/members">{ROLES_EDIT_HELP.link}</HelpLink>{ROLES_EDIT_HELP.end}</span>
            : <span className={styles.settingHelp}>{WHO_MAY_HELP.lead}<HelpLink href="/company/members">{WHO_MAY_HELP.link}</HelpLink>{WHO_MAY_HELP.end}</span>}
        </div>
        {editsRoles || !allOpen ? (
          <div className={own.bar}>
            {editsRoles ? <Button variant="primary" appearance="text" iconStart={<Icon name="add" size={20} />} onPress={() => setMaking({ from: null })} data-testid="new-role">{NEW_ROLE}</Button> : <span />}
            {/* (c02-pages) the areas fold — one press opens them all */}
            {allOpen ? null : <Button variant="primary" appearance="text" onPress={() => setOpen(new Set(PERMISSION_AREAS))} data-testid="roles-open-all">Open all</Button>}
          </div>
        ) : null}
        {/* a phone stacks the table and drops its head — a studio role's menu stays one press away under the card's head */}
        {editsRoles && cols.some((c) => c.custom) ? (
          <div className={own.phoneRoles} data-testid="roles-phone-menus">
            {cols.filter((c) => c.custom).map((c) => <span key={c.key} className={own.phoneRole}><span>{c.label}</span>{menuFor(c, '-phone')}</span>)}
          </div>
        ) : null}
        <div className={own.scroll}>
          <div className={`${styles.eventTable} ${styles.roleTable} ${own.roles}`} role="table" aria-label="Who may do what" data-card-table=""
               style={{ ['--role-cols' as string]: String(cols.length) }} data-many={cols.length > 6 || undefined}>   {/* (parity map, FB-114) five roles · (p1-b1) and the studio's own */}
            <div className={styles.eventHead} role="row">
              <span role="columnheader">Action</span>
              {cols.map((c) => (
                <span key={c.key} role="columnheader" className={`${styles.eventCol} ${own.colHead}`} data-col={c.key}>
                  <span>{c.label}{c.count ? ` · ${c.count}` : ''}</span>{menuFor(c)}
                </span>
              ))}
            </div>
            {groups.map((g) => {
              const isOpen = open.has(g.area)
              return (
                /* (parity P-38) one group per area, opened by its caption — the card table's head band across the row; (c02-pages) the caption folds */
                <div key={g.area} role="rowgroup" aria-label={AREA_LABEL[g.area]} data-testid={`may-group-${areaSlug(g.area)}`} data-open={isOpen || undefined}>
                  <div className={own.group} role="row" data-card-caption="">{/* (REG-5080) an area's caption, not a row — the anatomy check reads it so */}
                    <span role="cell" aria-colspan={cols.length + 1}>
                      <button type="button" className={own.fold} aria-expanded={isOpen} onClick={() => flip(g.area)} data-testid={`may-fold-${areaSlug(g.area)}`}>
                        <Icon name={isOpen ? 'expand_less' : 'expand_more'} size={20} />
                        <span>{AREA_LABEL[g.area]}</span><span className={own.count}>· {actionsWord(g.rows.length)}</span>
                      </button>
                    </span>
                  </div>
                  {g.rows.map((row) => (
                    <div key={row.key} className={styles.eventRow} role="row" data-testid={`may-${row.key}`} hidden={!isOpen}>
                      {/* (Dane UAT 2.23 · 10.08) A rule the studio can change says where, as a link that lands on it (with Back here, REG-465). */}
                      <span role="cell" className={styles.eventName}><span><span>{row.action}</span>{RULE_PLACES[row.key] ? <span className={styles.eventHelp}>Set under <HelpLink href={RULE_PLACES[row.key]!.href} testId={`may-link-${row.key}`}>{RULE_PLACES[row.key]!.label}</HelpLink></span> : null}</span></span>
                      {cols.map((c) => {
                        const shown = shownBy.get(c.key)?.get(row.key) ?? 'no'
                        const rest = editsRoles ? restReason(row, c.base, rules, byKey) : null
                        return (
                          <span key={c.key} role="cell" className={styles.eventCol} data-label={c.label} data-reach={shown} data-col={c.key}>
                            {editsRoles && !rest ? (
                              <span className={own.tick}>
                                <Checkbox isSelected={isTicked(shown)} onChange={() => { void tick(c, row, shown) }} aria-label={`${c.label}: ${row.action}`} data-testid={`tick-${row.key}-${c.key}`} />
                                {cellWords(shown) ? <span className={isRoute(shown) ? own.route : own.reach}>{cellWords(shown)}</span> : <span className={styles.srOnly}>{REACH_LABEL[shown]}</span>}
                              </span>
                            ) : rest ? <Tooltip label={rest}><span className={own.rest} data-rest="">{mark(shown)}</span></Tooltip> : mark(shown)}
                          </span>
                        )
                      })}
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
        {backupName ? <span className={styles.settingHelp} data-testid="backup-line">{backupName.includes(' and ') ? `${backupName} are the backup approvers: they approve quotes and publish templates as an Owner or an Admin does` : `${backupName} is the backup approver: approves quotes and publishes templates as an Owner or an Admin does`} (<HelpLink href="/settings?section=quotes#backup-approver">Settings › {moduleLabel('quotes')}</HelpLink>).</span> : null}
      </div>
      <NewRoleDialog open={!!making} roles={table.roles} copyFrom={making?.from ?? null} onClose={() => setMaking(null)}
                     onMade={(role) => { setMaking(null); setTable((t) => ({ ...t, roles: [...t.roles, role].sort((a, b) => a.name.localeCompare(b.name)), grants: { ...t.grants, [role.id]: { ...(t.grants[role.copiedFrom ?? ''] ?? {}) } } })) }} />
      <RenameRoleDialog role={renaming} roles={table.roles} onClose={() => setRenaming(null)}
                        onRenamed={(id, name) => { setRenaming(null); setTable((t) => ({ ...t, roles: t.roles.map((r) => (r.id === id ? { ...r, name } : r)) })) }} />
    </section>
  )
}

/** Today's mark for a cell: ✓ · — · its words. */
function mark(reach: Reach): ReactNode {
  return reach === 'yes' ? <><Icon name="check" size={20} weight={400} className={styles.reachYes} /><span className={styles.srOnly}>{REACH_LABEL.yes}</span></>
    : reach === 'no' ? <><span aria-hidden className={styles.reachNo}>—</span><span className={styles.srOnly}>{REACH_LABEL.no}</span></>
    : <span className={styles.reachText}>{REACH_LABEL[reach]}</span>
}

/** A role column's menu — the pencil by its name (the drawing): copy it as a new role, put back the app's rules, and a studio role's rename and
    delete. *(invented copy)* */
function RoleColumnMenu({ col, where, changed, onCopy, onReset, onRename, onDelete }: { col: RoleColumnDef; /** the phone's strip names its own */ where: string; changed: boolean; onCopy: () => void; onReset: () => void; onRename?: () => void; onDelete?: () => void }) {
  const anchor = useRef<HTMLSpanElement | null>(null)
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const held = col.count > 0
  return (
    <span ref={anchor} className={own.colEdit}>
      <IconButton icon="edit" label={`${col.label} — change this role`} size={24} variant="bare" iconSize={16}
                  onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid={`role-menu-${col.key}${where}`} />
      <PortalMenu open={open} anchor={anchor} onClose={close} align="right" width={240} role="menu" sheetTitle={col.label}>
        {onRename ? <DropdownItem onSelect={() => { close(); onRename() }} testId={`role-rename-${col.key}`}>Rename</DropdownItem> : null}
        <DropdownItem onSelect={() => { close(); onCopy() }} testId={`role-copy-${col.key}`}>Copy as a new role</DropdownItem>
        <DropdownItem disabled={!changed} help={changed ? undefined : 'Its boxes are the app’s own'} onSelect={() => { close(); onReset() }} testId={`role-reset-${col.key}`}>Put back the app’s rules</DropdownItem>
        {onDelete ? <DropdownItem tone="danger" disabled={held} help={held ? 'Give its members another role first' : undefined} onSelect={() => { close(); onDelete() }} testId={`role-delete-${col.key}`}>Delete role</DropdownItem> : null}
      </PortalMenu>
    </span>
  )
}
