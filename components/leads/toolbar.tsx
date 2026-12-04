'use client'

import { type ReactNode } from 'react'
import { IconButton } from '@/components/om/icon-button'
import { ScopePill } from '@/components/om/scope-pill'
import { NeedsStrip, type NeedPill } from '@/components/leads/needs-strip'
import { SegmentedIconToggle } from '@/components/om/segmented'
import { Tooltip } from '@/components/om/tooltip'
import { ToolbarSearch } from '@/components/om/toolbar-search'
import styles from './toolbar.module.css'

export function LeadsToolbar({
  chipLabel,
  onChipClick,
  chipOpen = false,
  chipScoped = false,
  query,
  onQueryChange,
  onFilterClick,
  filterCount = 0,
  view,
  onViewChange,
  chipMenu, onColumnsClick, bare = false, needs = [], chipShort, chipHint }: {
  /** (round 19 · LD-35) why the scope isn't the one the list opens on — the Kanban's: "The board shows every stage" — on the pill's tooltip */
  chipHint?: string
  /** (round 19 · LD-M1 — replaces Leads on the move's phone-only "to call today" chip, L3 · P-05) The "needs me" strip under the header, at every
   *  width: "To review · n" · "Overdue follow-ups · n" · "Not opened yet · n" (a phone's "To call today · n" first) — the caller lists the pills
   *  that have something to show; none, no strip. */
  needs?: readonly NeedPill[]
  chipLabel: string
  /** (Vicky's pending calls 2026-11-25, R9-31 — REG-6603) What the pill says where the bar is narrow (≤1024, the house pill's `short`) — the
      Dashboard's Since door names its moment in fewer words there; absent, the pill says `chipLabel` at every width, as before. */
  chipShort?: string
  onChipClick: () => void
  /** The pill's menu is open — chevron points up. */
  chipOpen?: boolean
  /** (REG-295) The pill stands off its default (a stage, not All Leads) — it wears the applied dot. */
  chipScoped?: boolean
  query: string
  onQueryChange: (q: string) => void
  onFilterClick: () => void
  /** Column settings (REG-454): the one entry point every table shares, after Filters. */
  onColumnsClick?: () => void
  /** A2: number of active filter groups — badge on the filter button. */
  filterCount?: number
  view: 'table' | 'kanban'
  onViewChange: (v: 'table' | 'kanban') => void
  /** Anchored menu rendered under the stage pill. */
  chipMenu?: ReactNode
  /** (REG-735) The studio has no lead yet: the row says "All Leads" and nothing else — the empty card carries Create and Import, and the
      stage pill, search, Filters, the columns and the views have nothing to act on. The first lead brings them back. */
  bare?: boolean
}) {
  const filterLabel = filterCount ? `Filters (${filterCount} active)` : 'Filters'   // one accessible name for the control and its tooltip (page-checklist › Tooltips)
  return (
    <div className={styles.wrap}>
    {bare ? null : <NeedsStrip pills={needs} />}
    <div className={styles.bar}>
      <div className={styles.left}>
        {/* (REG-729) The house scope pill (components/om/scope-pill.tsx) — the listing's own pill, now written once: the chevron turns
            while its menu is open, the applied dot off "All Leads" (REG-295). */}
        {bare ? <h2 className={styles.title}>All leads</h2> : (<>
        {chipHint ? (
          <Tooltip label={chipHint} disabled={chipOpen}><ScopePill label={chipLabel} short={chipShort} onClick={onChipClick} open={chipOpen} scoped={chipScoped} /></Tooltip>
        ) : <ScopePill label={chipLabel} short={chipShort} onClick={onChipClick} open={chipOpen} scoped={chipScoped} />}
        {chipMenu}
        {/* (REG-5658, Vicky 2026-11-21) No "View all" beside the pill (Dane's UAT 1.05 reversed): the pill's own menu opens on All leads, its first
            row, which does the same — the scope only; search and Filters stay. The applied dot still says the list is narrowed. */}
        </>)}
      </div>
      {bare ? null : (
      <div className={styles.right}>
        {/* (REG-276) The DS SearchBar, as every other list in the app uses (owner 2026-09-01: "make it like its in the DS SearchBar"), drawing
            its focus ring INSIDE the box (REG-241's lesson) and owning its clear. The placeholder names what the box matches (REG-274/275); the
            aria-label stays the plain name.
            (parity P-19, B-08 — a deliberate change of REG-298's phone rule) Through the house ToolbarSearch now, as Projects and the tab
            toolbars: on a phone the search glyph sits in the row between the pill and Filters and opens the box in that row — since ⌘K took
            the top bar's glyph (REG-709) nothing reached the listing's own box by touch. The rail's search tile and "/" still find it (the
            house piece is the page's search target). (Q-08) From 768 up the 280 box stays in the row, Leads' way. */}
        <span className={styles.searchSlot}>
          <ToolbarSearch query={query} onQuery={onQueryChange} placeholder="Search name, phone, email…" label="Search leads" />
        </span>
        <span className={styles.filterWrap}>
          <Tooltip label={filterLabel} shortcut="filters">
            <IconButton icon="filter_list" label={filterLabel} onClick={onFilterClick} selected={filterCount > 0} data-kb="filters" data-kb-label="Filters" />
          </Tooltip>
          {filterCount > 0 ? <span className={styles.filterBadge} aria-hidden>{filterCount}</span> : null}
        </span>
        {onColumnsClick ? (
          /* Column settings (REG-454): its own item in the row — inside the filter wrapper it touched Filters (owner 2026-09-16). */
          <Tooltip label="Column settings">
            <IconButton icon="tune" label="Column settings" onClick={onColumnsClick} />
          </Tooltip>
        ) : null}
        {/* (REG-299) ≤767 there is one view — the mock's cards — so the toggle leaves the row. */}
        <span className={styles.viewWrap} data-kb="view">   {/* (REG-713) V presses the view you are not on */}
          <SegmentedIconToggle
            label="View"
            value={view}
            onChange={(v) => onViewChange(v as 'table' | 'kanban')}
            options={[
              { value: 'table', icon: 'view_list', label: 'Table view' },
              { value: 'kanban', icon: 'view_kanban', label: 'Kanban view' },
            ]}
          />
        </span>
      </div>
      )}
    </div>
    </div>
  )
}
