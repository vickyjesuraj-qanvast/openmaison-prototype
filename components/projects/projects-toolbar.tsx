'use client'

import { useRef, useState } from 'react'
import { IconButton } from '@/components/om/icon-button'
import { ScopePill } from '@/components/om/scope-pill'
import { Tooltip } from '@/components/om/tooltip'
import { ToolbarSearch } from '@/components/om/toolbar-search'
import { PortalMenu } from '@/components/om/portal-menu'
import { SegmentedIconToggle } from '@/components/om/segmented'   // (gaps build I) the Leads listing's view toggle
import { DropdownDivider, DropdownItem, DropdownLabel, MENU_WIDTH } from '@/components/leads/dropdown'
import { SCOPES, defaultScope, topScopesFirst, type ProjectScope, type ScopeGroup } from './scopes'

/** (round 6 2026-11-22, U-37) The listing's three views — the address's `?view=`. */
export type ProjectsView = 'list' | 'timeline' | 'workload'
import styles from './projects-toolbar.module.css'

/**
 * (REG-924) The Projects listing's toolbar — the Leads listing's row (components/leads/toolbar.module.css): the scope pill at the left
 * (REG-295/297: one dominant single choice → a pill naming the value and its count, the applied dot off its default — (round 9 2026-11-24, P16)
 * All projects, the completed ones after a divider; REG-5658: no "View all" after it — the menu's first row is the way back); search, Filters with its count and Column settings at the right. The tiles
 * above press the same scopes. `bare` (REG-735): the first run's card carries the way in, so nothing that can't act shows.
 * (parity P-20 · Q-07) The menu is the Leads listing's: All projects · Open projects · Mine (round 9: the default first), then the "To do" group, then the stages under the
 * lead's Active / Inactive labels; the phone sheet names the dimension ("Project status"); the pill counts the rows the list shows (`shown`,
 * after search and Filters, as "All Leads (n)" does) while each menu row keeps its scope's own count. (parity P-24) "Table view".
 */
export function ProjectsToolbar({ scope, counts, shown, onScope, query, onQuery, onFilter, filterCount, onColumns, bare = false, reviews = true, view }: {
  scope: ProjectScope
  counts: Record<ProjectScope, number>
  /** (parity P-20) The rows the list shows — the pill's count. */
  shown: number
  onScope: (s: ProjectScope) => void
  query: string
  onQuery: (q: string) => void
  onFilter: () => void
  filterCount: number
  onColumns?: () => void
  bare?: boolean
  /** (fix-A, A-29) Needs my review is an Owner's or an Admin's — or whoever has something in it (Q-48: a payment the designer confirms). */
  reviews?: boolean
  /** (gaps build I, I-Q1) List · Workload — the Leads listing's view toggle, for Owners, Admins and Managers — (round 6 2026-11-22, U-37) List ·
      Timeline · Workload: the Timeline is everyone's who sees the listing, Workload whoever sees it (`workload`) */
  view?: { value: ProjectsView; onChange: (v: ProjectsView) => void; workload: boolean }
}) {
  const [open, setOpen] = useState(false)
  const pill = useRef<HTMLButtonElement>(null)
  const anchor = useRef<HTMLSpanElement>(null)
  const current = SCOPES.find((s) => s.key === scope) ?? SCOPES[0]!
  const filterLabel = filterCount ? `Filters (${filterCount} active)` : 'Filters'
  const pick = (s: ProjectScope) => { setOpen(false); onScope(s) }
  const group = (g: ScopeGroup) => (g === 'top' ? topScopesFirst(SCOPES.filter((s) => s.group === g)) : SCOPES.filter((s) => s.group === g))   // (the standard page 2026-11-25) the default first
  const inactive = group('inactive').filter((s) => s.key !== 'on_hold' || counts.on_hold > 0 || scope === 'on_hold')
  /* (the restore 2026-10-31, R-105) every reason a scope counts on the row's second line again — no tooltip (a finger never opened it) */
  const item = (s: (typeof SCOPES)[number]) => (
    <DropdownItem key={s.key} role="menuitemradio" checked={scope === s.key} meta={String(counts[s.key])} help={s.help} onSelect={() => pick(s.key)}>{s.label}</DropdownItem>
  )
  return (
    <div className={styles.bar}>
      <div className={styles.left}>
        {bare ? <h2 className={styles.title}>All projects</h2> : (<>
          <span ref={anchor} className={styles.pillWrap}>
            {/* (round 9 2026-11-24, P16) the dot off All projects — (the consistency round 2026-11-25 — A3-20, REG-6362) the pill keeps its count at every
                width, as the Leads listing's ("All projects · 7"): it no longer folds to its words alone at ≤1024 */}
            <ScopePill ref={pill} label={`${current.label} · ${shown}`} onClick={() => setOpen((o) => !o)} open={open} scoped={scope !== defaultScope()} />
            <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="left" width={MENU_WIDTH.wide} role="menu" sheetTitle="Project status">
              {group('top').map(item)}
              <DropdownDivider />
              <DropdownLabel>To do</DropdownLabel>
              {group('todo').filter((s) => s.key !== 'review' || reviews || counts.review > 0 || scope === 'review').map(item)}
              <DropdownDivider />
              <DropdownLabel tone="green" dot>Active</DropdownLabel>
              {group('active').map(item)}
              {inactive.length ? (   /* (gaps build, package A) On hold only when a project is */
                <>
                  <DropdownDivider />
                  <DropdownLabel tone="orange" dot>Inactive</DropdownLabel>
                  {inactive.map(item)}
                </>
              ) : null}
            </PortalMenu>
          </span>
          {/* (REG-5658, Vicky 2026-11-21) no "View all" after the pill: its menu's first row — (round 9, P16) All projects — does the same */}
        </>)}
      </div>
      {bare ? null : (
        <div className={styles.right}>
          {/* (parity Q-08) the Leads listing's slot on the house search: from 768 up the 280 box stays in the row (no info column beside a listing),
              the glyph only on a phone — one rule for both listings (components/leads/toolbar.module.css `.searchSlot`) */}
          <span className={styles.searchSlot}><ToolbarSearch query={query} onQuery={onQuery} placeholder="Search project, client, number…" label="Search projects" /></span>
          <span className={styles.filterWrap}>
            <Tooltip label={filterLabel} shortcut="filters">
              <IconButton icon="filter_list" label={filterLabel} onClick={onFilter} selected={filterCount > 0} data-kb="filters" data-kb-label="Filters" />
            </Tooltip>
            {filterCount > 0 ? <span className={styles.filterBadge} aria-hidden>{filterCount}</span> : null}
          </span>
          {onColumns ? (
            <Tooltip label="Column settings">
              <IconButton icon="tune" label="Column settings" onClick={onColumns} />
            </Tooltip>
          ) : null}
          {view ? <ProjectsViewSwitch view={view} /> : null}
        </div>
      )}
    </div>
  )
}

/** The listing's Table · Timeline · Workload switch — in the toolbar's right end at a desk and a tablet; (the Projects polish 2026-11-26) on a phone
    it leads the line of at-a-glance chips under the toolbar (projects-workspace.tsx), where it stood alone at the right of a line of its own. */
export function ProjectsViewSwitch({ view, className, pill = false }: { view: NonNullable<Parameters<typeof ProjectsToolbar>[0]['view']>; className?: string
  /** (Round 19, PRJ-20 · M4 — REG-7817's pill) a phone says the view alone, "Table ▾", and its menu lists the others — three bare icons had no words */
  pill?: boolean }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const ref = useRef<HTMLButtonElement>(null)
  const options = [{ value: 'list', icon: 'view_list', label: 'Table view', word: 'Table' },   /* (parity P-24) the lead's word for the table */
    { value: 'timeline', icon: 'calendar_month', label: 'Timeline view', word: 'Timeline' },   /* (round 6 2026-11-22, U-37) between the list and Workload, as drawn */
    ...(view.workload ? [{ value: 'workload', icon: 'group', label: 'Workload view', word: 'Workload' }] : [])]
  const wrap = className ? `${styles.viewWrap} ${className}` : styles.viewWrap
  if (pill) {
    const here = options.find((o) => o.value === view.value) ?? options[0]!
    return (
      <span ref={anchor} className={wrap} data-kb="view" data-testid="projects-view" data-pill="">
        <ScopePill ref={ref} label={here.word} open={open} onClick={() => setOpen((o) => !o)} testId="projects-view-pill" />
        <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="left" role="menu" sheetTitle="Show projects as">
          {options.map((o) => (
            <DropdownItem key={o.value} role="menuitemradio" checked={o.value === view.value} testId={`projects-view-${o.value}`}
                          onSelect={() => { setOpen(false); view.onChange(o.value === 'workload' ? 'workload' : o.value === 'timeline' ? 'timeline' : 'list') }}>{o.word}</DropdownItem>
          ))}
        </PortalMenu>
      </span>
    )
  }
  return (
    <span className={wrap} data-kb="view" data-testid="projects-view">   {/* (REG-713) V presses the view you are not on */}
      <SegmentedIconToggle label="View" value={view.value} onChange={(v) => view.onChange(v === 'workload' ? 'workload' : v === 'timeline' ? 'timeline' : 'list')}
                           options={options.map(({ value, icon, label }) => ({ value, icon, label }))} />
    </span>
  )
}
