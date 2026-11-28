'use client'

import type { ReactNode } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { GhostSheet } from '@/components/shell/skeleton'
import { GhostHead, GhostHead2, GhostTabs, type Action } from '@/components/shell/ghost-kit'
import { useSignedInRole } from '@/components/shell/access-gate'
import { SETTINGS_ROWS, settingsGroupsFor, settingsRowOf } from '@/lib/company/sections'
import { SettingsListGhost } from './settings-list'
import pageStyles from '@/app/leads/leads.module.css'
import shell from './company-shell.module.css'
import list from './settings-list.module.css'

/**
 * (REG-708) The frame of every Company page's ghost, as CompanyShell draws the page: the L1 header — or, when the page was opened from
 * somewhere (`?from=`, an editor's Manage Templates), the L2 one with its Back — the section's tab strip, then the content. It reads
 * `from` itself, so the route's `loading.tsx` and the page's PageReveal draw the same header and the hand-over between them is invisible.
 * (One Settings 2026-11-27) On a row of Settings' list it draws the list's ghost beside the row, as CompanyShell draws the list — the same piece
 * on every row — and the row's header as the width draws it: the L1 one at a desk, the L2 one with Back to the list on a phone (both drawn, the
 * stylesheet picks, so even the server's loader stands right); a phone's row is a level-2 page, so the ghost carries no level-1 marker there.
 */
export function CompanyGhostFrame({ title, actions = [], after = [], tabs, active, label = 'Loading company', row: rowKey, phonePage, crumb = 112, children }: {
  /** The title's width. */
  title: number
  actions?: Action[]
  /** (Members calm 2026-11-22 — additive) what stands beside the title, as CompanyShell's `after` (an ⓘ: 'icon') */
  after?: Action[]
  tabs?: readonly string[]
  /** (S42 audit A-10) the open tab's place in `tabs` — the strip starts scrolled to it, as the page's does */
  active?: number
  label?: string
  /** (One Settings) the row of Settings' list, as CompanyShell's `row`: default the address's; `null` for no row */
  row?: string | null
  /** (One Settings — C3) what a phone draws instead of the row: Settings' list as a page (`/settings` with no module) — both are drawn, the
      width picks; the page is level 1 there, so the ghost carries the marker */
  phonePage?: ReactNode
  /** the L2 crumb's width when opened from somewhere — "Quotes / Settings /"; (One Settings) Reports' is the origin alone */
  crumb?: number
  children: ReactNode
}) {
  const scoped = !!useSearchParams().get('from')
  const pathname = usePathname()
  const role = useSignedInRole()
  const row = rowKey === undefined ? settingsRowOf(pathname) : rowKey ? SETTINGS_ROWS.find((r) => r.key === rowKey) ?? null : null
  const mine = settingsGroupsFor(role).flatMap((g) => g.rows)
  const framed = !!row && mine.length > 1 && mine.some((r) => r.key === row.key)
  if (framed) {
    const frame = (
      <div className={shell.framedGhost}>
        <SettingsListGhost current={row!.key} />
        <div className={shell.main}>
          {scoped ? <GhostHead2 crumb={crumb} title={title} actions={actions} /> : (
            <>
              <div className={list.ghostDesk}><GhostHead title={title} actions={actions} after={after} /></div>
              <div className={list.ghostPhone}><GhostHead2 crumb={SETTINGS_CRUMB_W} title={title} actions={actions} /></div>
            </>
          )}
          {tabs ? <GhostTabs labels={tabs} active={active} /> : null}
          <div className={pageStyles.content} aria-hidden>{children}</div>
        </div>
      </div>
    )
    return phonePage ? (
      <GhostSheet label={label} l1={!scoped}><div className={list.ghostDesk}>{frame}</div><div className={list.ghostPhone}>{phonePage}</div></GhostSheet>
    ) : <GhostSheet label={label} l1={false}>{frame}</GhostSheet>
  }
  return (
    /* a level-1 page unless opened from somewhere (the L2 header): the phone's bar and dock stay while it loads (wave E, gallery-5) */
    <GhostSheet label={label} l1={!scoped}>
      {scoped ? <GhostHead2 crumb={crumb} title={title} actions={actions} /> : <GhostHead title={title} actions={actions} after={after} />}
      {tabs ? <GhostTabs labels={tabs} active={active} /> : null}
      <div className={pageStyles.content} aria-hidden>{children}</div>
    </GhostSheet>
  )
}
/** The L2 crumb "Settings /" a phone's row draws over its title — its bar's width. */
const SETTINGS_CRUMB_W = 57
