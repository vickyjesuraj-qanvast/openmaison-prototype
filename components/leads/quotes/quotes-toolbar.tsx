'use client'

import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the place in the studio's word
import { useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@/components/ds'
import { Dropdown, DropdownDivider, DropdownItem, DropdownLabel } from '@/components/leads/dropdown'
import { headOrderWords, type QuoteHeadSort, type QuoteSortKey } from '@/lib/leads/quote-filters'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { ToolbarSearch } from '@/components/om/toolbar-search'
import { useSheetLayout } from '@/components/om/sheet'
import { TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import { ScopePill } from '@/components/om/scope-pill'
import styles from './quotes-toolbar.module.css'
import { useOpens } from '@/components/shell/access-gate'   // (the consistency round 2026-11-25 — REG-6382) a door only where it opens

export type QuotesToolbarProps = {
  /** (REG-735) The list is empty (not filtered): only the title and ⋮ — the empty card carries the ways in, and search, Filters and
      the columns have nothing to act on yet. The first record brings them back. */
  bare?: boolean
  query: string
  onQuery: (q: string) => void
  /** The tab's box reads "Search" (910:36319); the studio list names what it matches (REG-422). */
  searchPlaceholder?: string
  /** Create Quote (owner 2026-09-11, REG-405): one button, no menu — it opens the Create Quote modal, then the editor. */
  onCreate: () => void
  onFilter: () => void
  /** Column settings (REG-454) — omitted on a phone, where the cards place every cell themselves. */
  onColumns?: () => void
  /** Number of active filter groups — badge on the filter button (listing pattern). */
  filterCount: number
  /** Header kebab (910:36729): Manage Templates · Quotes Settings · Deleted Quotes; (sweep S1 · U-07) Archived Quotes before Deleted. */
  onMenu: (action: 'templates' | 'settings' | 'archived' | 'deleted') => void
  /** (UX audit Q4 · Q5) The to-do chips — "Waiting for my approval · 2", "Waiting on client · 3", "Expiring this week · 1" — each shown only
      while something waits on it (REG-666's attention pill); a press narrows the list, a second press lets go. */
  todos?: { key: string; label: string; count: number; icon: string; selected: boolean; onClick: () => void }[]
  /** (the calm UI build 2026-10-27, 1-11) Tools › Quotes: the page header carries "New quote" (its one filled button) — the toolbar keeps its create
      only on a phone, where the header has no room for it. The lead's tab keeps it (the mock's). (The restore 2026-10-31, R-199) both lists keep
      the toolbar's "All quotes" title. */
  createInHeader?: boolean
  /** (round 15 2026-11-27, call 9 — Vicky's "as you recommend" on round 14's call 9) A lead's tab ends with its create, as a project's views and the
      lead's To-dos tab do (R8): search · Filters · the columns · "+ New quote" · ⋮ — one grammar on both record pages (the mock, 910:36314, drew
      Create Quote first). No ▾: the one button opens the Create Quote modal (REG-405). Apps › Quotes keeps its create in the page header
      (`createInHeader`) and its phone glyph where it stood. */
  newLast?: boolean
  /** (the phone pass 2026-11-29 — B13, REG-7276) A phone's home for the desk's sort heads (Status · Total · Follow up · Valid until): the ⋮'s
      first group, "Sort by" — the order Filters holds, then each head's two orders in its own words (`headOrderWords`). The host's head sort. */
  sort?: { value: QuoteHeadSort; onChange: (s: QuoteHeadSort) => void; base: string }
}

/** The heads a phone sorts by from the ⋮ — the desk list's sortable columns at rest. */
const PHONE_SORTS: readonly [QuoteSortKey, string][] = [['status', 'Status'], ['total', 'Total'], ['due', 'Follow up'], ['valid', 'Valid until']]

/**
 * Lead Details › Quotes — toolbar row (910:36314 "Section items", spec design-source/context/lead-quotes/01-listing-table.txt):
 * "All Quotes" · Create Quote (primary outlined; was "New Quote ▾" with a four-item menu — the quote editor's Create
 * Quote modal now holds those ways to start, owner 2026-09-11, REG-405) · Search 280 · Filters · kebab.
 * Copied from components/leads/tasks/tasks-toolbar.tsx — same geometry, the quotes' copy and menus.
 * Menus toggle on their own trigger (REG-153); every icon-only control carries a Tooltip (REG-75).
 */
export function QuotesToolbar({ query, onQuery, searchPlaceholder = 'Search', onCreate, onFilter, onColumns, filterCount, onMenu, bare = false, todos = [], createInHeader = false, newLast = false, sort }: QuotesToolbarProps) {
  const [menu, setMenu] = useState<'more' | null>(null)
  const opens = useOpens()
  const sheet = useSheetLayout({ sideways: false })   // (REG-354) the mobile canvas' one-row toolbar
  /* (Quotes on the move, K4 — A-04 · P-11) A touch tablet folds Create Quote into its glyph as the phone does (the row is one line there, and the
     labelled button alone cost the to-do chips their words at 768); the chips keep their words. */
  const touchTablet = useMediaQuery(TOUCH_TABLET)
  const folded = sheet || touchTablet
  const pick = (fn: () => void) => () => { setMenu(null); fn() }
  /* (Quotes on the move, K4 — A-04) The to-do chips keep their words at every width; only when the row measures that the title, the chips
     and the tools don't fit side by side (the Tasks page's rule, S46C · H4) does each chip say its glyph and count — its words stay its name
     and its tooltip — and the words come back once the row has room. Never on a phone, where the chips take a line of their own (REG-354).
     Measured, never guessed: the children's own widths (the title's full text, the chips' full words) against the row. */
  const barRef = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(false)
  const compactRef = useRef(false)
  const needRef = useRef(0)
  const todoKey = todos.filter((t) => t.count > 0).map((t) => t.label).join('|')
  useLayoutEffect(() => {
    const el = barRef.current
    if (!el || !todoKey || sheet) { if (compactRef.current) { compactRef.current = false; setCompact(false) } return }
    const fit = () => {
      const kids = Array.from(el.children) as HTMLElement[]
      const gap = 16 * Math.max(0, kids.length - 1)
      /* the title grows to fill (flex: 1), so its need is its words' own width; the chips and the tools are content-sized */
      const needOf = (k: HTMLElement) => { if (k.hasAttribute('data-spacer')) return 0; if (k.tagName === 'H2') { const r = document.createRange(); r.selectNodeContents(k); return r.getBoundingClientRect().width } return Math.max(k.scrollWidth, k.getBoundingClientRect().width) }
      const need = kids.reduce((n, k) => n + needOf(k), 0) + gap
      if (!compactRef.current) {
        if (need > el.clientWidth + 1) { needRef.current = need; compactRef.current = true; setCompact(true) }
      } else if (el.clientWidth >= needRef.current) { compactRef.current = false; setCompact(false) }
    }
    const ro = new ResizeObserver(fit)   // delivers once on observe, then on every change of the row's width
    ro.observe(el)
    return () => ro.disconnect()
  }, [todoKey, sheet])

  /* (REG-354) ≤767 the canvas' toolbar is one row of glyphs, so the labelled primary is its icon — (K4) and on a touch tablet. (the calm UI build
     2026-10-27, 1-11 · W-011) one create verb: New quote — (round 15, call 9) "+ New quote" where it ends a lead's row */
  const create = createInHeader && !sheet ? null : folded ? (
    <Tooltip label={`New ${wordsFor('quotes').one}`} shortcut="create">
      <IconButton icon="add" label={`New ${wordsFor('quotes').one}`} variant="primary" onClick={onCreate} data-kb="create" />
    </Tooltip>
  ) : (
    <Button variant="primary" appearance="outlined" iconStart={newLast ? <Icon name="add" size={20} /> : undefined} onPress={onCreate} data-kb="create">{`New ${wordsFor('quotes').one}`}</Button>
  )
  return (
    <div className={styles.bar} ref={barRef}>
      <h2 className={styles.title}>All quotes</h2>   {/* (the restore 2026-10-31, R-199 — the calm UI build's 1-30 had left a spacer on Tools › Quotes) the list's title on both lists again, sentence case */}
      {/* (UX audit Q4 · Q5) What waits today, before the tools — REG-666's to-do pills, the libraries' way; on a phone their own line under the row. */}
      {!bare && todos.some((t) => t.count > 0) ? (
        /* (Round 19, DOC-18 — REG-8087) the chips rest outlined, as Filters does; the purple tint is a pressed chip's alone */
        <span className={styles.todos} data-testid="quote-todos" data-compact={compact || undefined}>
          {todos.filter((t) => t.count > 0).map((t) => (
            <Tooltip key={t.key} label={t.label} disabled={!compact}>
              <ScopePill tone={t.selected ? 'attention' : 'default'} icon={t.icon} menu={false} label={t.label} short={compact ? String(t.count) : undefined} compact={compact} selected={t.selected} onClick={t.onClick} />
            </Tooltip>
          ))}
        </span>
      ) : null}
      <div className={styles.actions}>
        {bare ? null : (<>
        {newLast ? null : create}
        <ToolbarSearch query={query} onQuery={onQuery} placeholder={searchPlaceholder} label="Search quotes" />
        <span className={styles.filterWrap}>
          <Tooltip label="Filters" shortcut="filters">
            <IconButton icon="filter_list" data-kb="filters" data-kb-label="Filters" label={filterCount ? `Filters (${filterCount} active)` : 'Filters'} onClick={onFilter} selected={filterCount > 0} />
          </Tooltip>
          {filterCount > 0 ? <span className={styles.filterBadge} aria-hidden>{filterCount}</span> : null}
        </span>
        {onColumns ? (
          /* Column settings (REG-454): the same drawer as the leads listing, after Filters — hidden ≤767 where the cards place every cell. */
          <Tooltip label="Column settings">
            <IconButton icon="tune" label="Column settings" onClick={onColumns} />
          </Tooltip>
        ) : null}
        {newLast ? create : null}   {/* (round 15, call 9) a lead's tab: the create at the right end, before ⋮ */}
        </>)}
        <span className={styles.menuWrap}>
          <Tooltip label="More options" disabled={menu === 'more'}>
            <IconButton
              icon="more_vert" label="More options"
              aria-haspopup="menu" aria-expanded={menu === 'more'}
              onClick={() => setMenu((m) => (m === 'more' ? null : 'more'))}
            />
          </Tooltip>
          <Dropdown open={menu === 'more'} onClose={() => setMenu(null)} align="right" sheetTitle="All quotes">
            {sheet && sort && !bare ? (
              <>
                <DropdownLabel>Sort by</DropdownLabel>
                <div role="group" aria-label="Sort by" data-testid="quotes-sort-menu">
                  <DropdownItem role="menuitemradio" checked={!sort.value} onSelect={pick(() => sort.onChange(null))} testId="quotes-sort-base">{sort.base}</DropdownItem>
                  {PHONE_SORTS.flatMap(([key, label]) => (['asc', 'desc'] as const).map((dir) => (
                    <DropdownItem key={`${key}-${dir}`} role="menuitemradio" checked={sort.value?.key === key && sort.value.dir === dir} onSelect={pick(() => sort.onChange({ key, dir }))} testId={`quotes-sort-${key}-${dir}`}>{`${label} · ${headOrderWords(key, dir)}`}</DropdownItem>
                  )))}
                </div>
                <DropdownDivider />
              </>
            ) : null}
            {/* (the calm UI build 2026-10-27, W-250 · T-13) sentence case */}
            {opens('/company/templates') ? <DropdownItem onSelect={pick(() => onMenu('templates'))}>Manage templates</DropdownItem> : null}   {/* (the consistency round 2026-11-25 — REG-6382) only where it opens */}
            {/* (One Settings 2026-11-27 — Vicky's mark C12 "as recommended", REG-7154) the list's one door to its settings, Settings › Quote rules
                (`?section=quotes`), where the mock draws it (910:36729, after Manage templates); every member who opens it (read only where they can't
                change it — C11), only where it opens (REG-6382); `settings-door` is its handle */}
            {opens('/settings?section=quotes') ? <DropdownItem testId="settings-door" onSelect={pick(() => onMenu('settings'))}>Quote settings</DropdownItem> : null}
            <DropdownItem onSelect={pick(() => onMenu('archived'))}>Archived quotes</DropdownItem>
            <DropdownItem onSelect={pick(() => onMenu('deleted'))}>Deleted quotes</DropdownItem>
          </Dropdown>
        </span>
      </div>
    </div>
  )
}
