'use client'

import { useState, type ReactNode } from 'react'
import { Checkbox } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt } from '@/components/leads/tasks/use-run'
import { REACH_LABEL, type PermissionRow, type Reach, type StudioRules } from '@/lib/settings/permissions'
import { EMPTY_ROLE_TABLE, type RoleTable } from '@/lib/settings/role-resolve'
import { builtinRows, cellWords, columnReach, grantsOf, isRoute, isTicked, nextGrant, restReason, roleColumns, savedFor, type RoleColumnDef } from '@/lib/settings/role-editor'
import { MENU_ROLE_ROWS } from '@/lib/menu/model'
import { setRoleTick } from './actions'
import styles from './settings.module.css'
import own from './studio-settings.module.css'   // the roles table's own tracks and cells — this is two of its rows
import { MENU_ROLES, ROLE_PLURAL, type MenuRole } from '@/lib/menu/model'
/** (the consistency round 2026-11-25 — REG-6398, A4-32) one word per role on Settings › Menu: a built-in role's column is its plural ("Owners ·
    1"), as The menu's and Tabs' heads are; a studio's own role keeps its own name */
const headOf = (c: { key: string; label: string }): string => ((MENU_ROLES as readonly string[]).includes(c.key) ? ROLE_PLURAL[c.key as MenuRole] : c.label)

/**
 * (the menu, REG-5471 — Vicky 19 Nov: "two rows in What each role can do are about places rather than actions; they move to Settings › Menu, so
 * each rule has one home") Company › Reports › Leads, and Projects' Workload view with Company › Reports › Projects — the same rows, the same
 * columns (the studio's own roles too), the same ticks and the same rule as Roles & access drew them: an Owner changes them (the roles editor's
 * rule), everyone else reads them. Nothing about what the app enforces moved — only where the rows are kept.
 */
export function MenuRoleRows({ roleTable = EMPTY_ROLE_TABLE, team, rules, editsRoles }: {
  roleTable?: RoleTable; team: { id: string; role: string; isActive?: boolean | null }[]; rules: StudioRules; editsRoles: boolean
}) {
  const snackbar = useSnackbar()
  const [table, setTable] = useState(roleTable)
  const [seen, setSeen] = useState(roleTable)
  if (seen !== roleTable) { setSeen(roleTable); setTable(roleTable) }
  const builtin = builtinRows(rules)
  const byKey = new Map(builtin.map((r) => [r.key, r]))
  const rows = MENU_ROLE_ROWS.map((k) => byKey.get(k)).filter((r): r is PermissionRow => !!r)
  const cols = roleColumns(table, team)
  const shownBy = new Map(cols.map((c) => [c.key, columnReach(rules, c.base, grantsOf(table, c))]))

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

  return (
    <div className={own.scroll}>
      <div className={`${styles.eventTable} ${styles.roleTable} ${own.roles}`} role="table" aria-label="Reports and the Workload view" data-card-table=""
           style={{ ['--role-cols' as string]: String(cols.length) }} data-many={cols.length > 6 || undefined} data-testid="menu-role-rows">
        <div className={styles.eventHead} role="row">
          <span role="columnheader">Page</span>
          {cols.map((c) => <span key={c.key} role="columnheader" className={`${styles.eventCol} ${own.colHead}`} data-col={c.key}><span>{headOf(c)}{c.count ? ` · ${c.count}` : ''}</span></span>)}
        </div>
        <div role="rowgroup">
          {rows.map((row) => (
            <div key={row.key} className={styles.eventRow} role="row" data-testid={`may-${row.key}`}>
              <span role="cell" className={styles.eventName}><span><span>{row.action}</span></span></span>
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
      </div>
    </div>
  )
}

/** Today's mark for a cell, as Roles & access draws it: ✓ · — · its words. */
function mark(reach: Reach): ReactNode {
  return reach === 'yes' ? <><Icon name="check" size={20} weight={400} className={styles.reachYes} /><span className={styles.srOnly}>{REACH_LABEL.yes}</span></>
    : reach === 'no' ? <><span aria-hidden className={styles.reachNo}>—</span><span className={styles.srOnly}>{REACH_LABEL.no}</span></>
    : <span className={styles.reachText}>{REACH_LABEL[reach]}</span>
}
