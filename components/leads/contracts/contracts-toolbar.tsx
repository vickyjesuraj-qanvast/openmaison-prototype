'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@/components/ds'
import { Dropdown, DropdownDivider, DropdownItem, DropdownLabel, MENU_WIDTH } from '@/components/leads/dropdown'
import type { ContractHeadSort, ContractSortKey } from '@/lib/leads/contract-filters'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { ToolbarSearch } from '@/components/om/toolbar-search'
import { ScopePill } from '@/components/om/scope-pill'
import { useSheetLayout } from '@/components/om/sheet'
import { TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import styles from './contracts-toolbar.module.css'
import { useOpens } from '@/components/shell/access-gate'   // (the consistency round 2026-11-25 — REG-6382) a door only where it opens

export type ContractsToolbarProps = {
  /** (REG-735) The list is empty (not filtered): only the title and ⋮ — the empty card carries the ways in, and search, Filters and
      the columns have nothing to act on yet. The first record brings them back. */
  bare?: boolean
  query: string
  onQuery: (q: string) => void
  /** New Contract menu — not mocked; the Quotes New Quote menu (910:36664) copied: From Blank · From Template · Import from File. (pending modules
   *  S03, as the card recommends) Create with AI is gone — 1.0 had none, and nothing behind it would write a contract. */
  onNew: (kind: 'blank' | 'template' | 'import') => void
  /** (Contracts on the move, C4 — P-09 · A-10) Tools › Contracts on a phone: the + asks "Who is it for?" first (the Create Quote step), then
      the kind — given, the phone's + opens that instead of the three-row menu. */
  onWho?: () => void
  onFilter: () => void
  /** Column settings (REG-454) — omitted on a phone, where the cards place every cell themselves. */
  onColumns?: () => void
  /** Number of active filter groups — badge on the filter button (listing pattern). */
  filterCount: number
  /** Header kebab — not mocked; the Quotes kebab (910:36729) copied: Manage Templates · Contracts Settings · Deleted Contracts. */
  onMenu: (action: 'templates' | 'settings' | 'archived' | 'deleted' | 'bundle') => void
  /** (REG-591) How many documents could go together — the item is inert below two. (UX audit C4) `bundleBlock` names why instead —
      "Variation Order 2 has nowhere to sign" — and wins over the count. */
  bundleCount?: number
  bundleBlock?: string | null
  /** (UX audit C5) The to-do chip "Awaiting signature (n)" — shown only while something is out for signature; a press narrows the list to
      it, a second press lets go (REG-666's to-do twin). */
  awaiting?: { count: number; on: boolean; onToggle: () => void }
  /** (the consistency round 2026-11-25 — A4-08 · A-09, REG-6344; additive) Apps › Contracts at a desk carries "+ New contract ▾" filled in its page
      header, as Apps › Quotes does (QuotesToolbar `createInHeader`): the toolbar then draws no New. A lead's tab passes none — unchanged. */
  createInHeader?: boolean
  /** (round 15 2026-11-27, call 9 — Vicky's "as you recommend" on round 14's call 9) A lead's tab ends with its create, as a project's views and the
      lead's To-dos tab do (R8): search · Filters · the columns · "+ New contract ▾" · ⋮ — one grammar on both record pages (the mock, 931:38682, drew
      New Contract first); its menu opens to the left from the row's end. Apps › Contracts keeps its create in the page header and its phone + first. */
  newLast?: boolean
  /** (the phone pass 2026-11-29 — B13, REG-7276) A phone's home for the desk's sort heads: the ⋮'s first group, "Sort by" — the order Filters
      holds, then each head's two orders. The host's head sort. */
  sort?: { value: ContractHeadSort; onChange: (s: ContractHeadSort) => void; base: string }
}

/**
 * Lead Details › Contracts — toolbar row (931:38682 "Section items" 1244×36 H g16, spec design-source/context/lead-contracts/
 * 01-listing-empty.txt): "All Contracts" 16/Bold · New Contract (931:38686 primary outlined, trailing keyboard_arrow_down 20) ·
 * Search 280 (931:38687) · filter_list (931:38688) · more_vert (931:38689).
 * Copied from components/leads/quotes/quotes-toolbar.tsx — same geometry, the contracts' copy.
 * Menus toggle on their own trigger (REG-153); every icon-only control carries a Tooltip (REG-75).
 */
/** (the phone pass 2026-11-29 — B13, REG-7276) The heads a phone sorts by from the ⋮ (the desk's Status · Created · Sent), each order in words —
    the quotes' `headOrderWords` way: the journey for the status, the days for a date. */
const PHONE_SORTS: readonly [ContractSortKey, string][] = [['status', 'Status'], ['created', 'Created'], ['sent', 'Sent']]
const orderWords = (key: ContractSortKey, dir: 'asc' | 'desc'): string => (key === 'status' ? (dir === 'asc' ? 'Draft first' : 'Signed first') : dir === 'asc' ? 'oldest first' : 'newest first')

export function ContractsToolbar({ query, onQuery, onNew, onWho, onFilter, onColumns, filterCount, onMenu, bundleCount = 0, bundleBlock, awaiting, bare = false, createInHeader = false, newLast = false, sort }: ContractsToolbarProps) {
  const noBundle = bundleBlock !== undefined ? bundleBlock : bundleCount < 2 ? 'needs two documents ready to go' : null
  const [menu, setMenu] = useState<'new' | 'more' | null>(null)
  const opens = useOpens()
  const sheet = useSheetLayout({ sideways: false })   // (REG-354) the mobile canvas' one-row toolbar
  /* (Contracts on the move, C4 — A-07 · P-08; the Quotes toolbar's rule, K4 — A-04) A touch tablet folds New Contract into its glyph as the
     phone does (the row is one line there, and the labelled button alone cost the to-do chip its words at 768); the chip keeps its words. */
  const touchTablet = useMediaQuery(TOUCH_TABLET)
  const folded = sheet || touchTablet
  const pick = (fn: () => void) => () => { setMenu(null); fn() }
  /* (A-07) The to-do chip keeps its words at every width; only when the row measures that the title, the chip and the tools don't fit side by
     side (the Tasks page's rule, S46C · H4) does it say its glyph and count — its words stay its name and its tooltip — and the words come back
     once the row has room. Never on a phone, where the chip takes a line of its own (REG-354). Measured, never guessed. */
  const barRef = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(false)
  const compactRef = useRef(false)
  const needRef = useRef(0)
  const todoKey = awaiting && awaiting.count > 0 ? `awaiting:${awaiting.count}` : ''
  useLayoutEffect(() => {
    const el = barRef.current
    if (!el || !todoKey || sheet) { if (compactRef.current) { compactRef.current = false; setCompact(false) } return }
    const fit = () => {
      const kids = Array.from(el.children) as HTMLElement[]
      const gap = 16 * Math.max(0, kids.length - 1)
      const needOf = (k: HTMLElement) => { if (k.tagName === 'H2') { const r = document.createRange(); r.selectNodeContents(k); return r.getBoundingClientRect().width } return Math.max(k.scrollWidth, k.getBoundingClientRect().width) }
      const need = kids.reduce((n, k) => n + needOf(k), 0) + gap
      if (!compactRef.current) {
        if (need > el.clientWidth + 1) { needRef.current = need; compactRef.current = true; setCompact(true) }
      } else if (el.clientWidth >= needRef.current) { compactRef.current = false; setCompact(false) }
    }
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [todoKey, sheet])

  /* (round 15, call 9) the create — first on Apps › Contracts' phone row, last on a lead's ("+ New contract ▾") */
  const create = createInHeader ? null : (
    <span className={styles.menuWrap}>
      {/* (REG-354) ≤767 the canvas' toolbar is one row of glyphs, so the labelled primary is its icon — (C4) and on a touch tablet;
          the menu, its title and every action behind it are the same. (P-09) Tools' phone + asks who it is for first. */}
      {folded ? (
        <Tooltip shortcut="create" label="New contract">
          <IconButton icon="add" label="New contract" variant="primary"
                      aria-haspopup={sheet && onWho ? 'dialog' : 'menu'} aria-expanded={sheet && onWho ? undefined : menu === 'new'} data-kb="create" data-kb-label="New contract"
                      onClick={() => { if (sheet && onWho) onWho(); else setMenu((m) => (m === 'new' ? null : 'new')) }} />
        </Tooltip>
      ) : (
        <Button
          variant="primary" appearance="outlined" iconStart={newLast ? <Icon name="add" size={20} /> : undefined}
          iconEnd={<span className={styles.chev} data-open={menu === 'new' || undefined}><Icon name="keyboard_arrow_down" size={20} /></span>}
          aria-haspopup="menu" aria-expanded={menu === 'new'} data-kb="create" data-kb-label="New contract"
          onPress={() => setMenu((m) => (m === 'new' ? null : 'new'))}
        >
          New contract
        </Button>
      )}
      <Dropdown open={menu === 'new'} onClose={() => setMenu(null)} align={newLast ? 'right' : 'left'} sheetTitle="New contract">
        <DropdownItem onSelect={pick(() => onNew('blank'))}>From the studio agreement</DropdownItem>   {/* (sweep S2 #20) what it makes — the full agreement, as the picker says; "From Blank" made no blank */}
        <DropdownItem onSelect={pick(() => onNew('template'))}>From a template</DropdownItem>   {/* (the calm UI build 2026-10-27, W-199 · T-13) sentence case, parallel */}
        <DropdownItem onSelect={pick(() => onNew('import'))}>Import a file</DropdownItem>
      </Dropdown>
    </span>
  )
  return (
    <div className={styles.bar} ref={barRef}>
      <h2 className={styles.title}>All contracts</h2>
      {/* (UX audit C5) What waits today, before the tools — on a phone its own line under the row (A-07: its words, never a pencil and a number) */}
      {!bare && awaiting && awaiting.count > 0 ? (
        <span className={styles.todo} data-testid="contracts-awaiting" data-compact={compact || undefined}>
          <Tooltip label={`Waiting for signature · ${awaiting.count}`} disabled={!compact}>
            <ScopePill tone="attention" icon="draw" menu={false} label={`Waiting for signature · ${awaiting.count}`} short={compact ? String(awaiting.count) : undefined} compact={compact} selected={awaiting.on} onClick={awaiting.onToggle} />
          </Tooltip>
        </span>
      ) : null}
      <div className={styles.actions}>
        {bare ? null : (<>
        {newLast ? null : create}
        <ToolbarSearch query={query} onQuery={onQuery} placeholder="Search contracts" label="Search contracts" />   {/* (Round 19, DOC-19 — REG-8104) the old placeholder ("Search client, title, quote number…") was cut mid-word at 1440; the field finds by all three still */}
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
          {/* (REG-728) 240: Send together's row carries its reason as a second line (UX audit C4 names the document) */}
          <Dropdown open={menu === 'more'} onClose={() => setMenu(null)} align="right" width={MENU_WIDTH.wide} sheetTitle="All contracts">
            {sheet && sort && !bare ? (
              <>
                <DropdownLabel>Sort by</DropdownLabel>
                <div role="group" aria-label="Sort by" data-testid="contracts-sort-menu">
                  <DropdownItem role="menuitemradio" checked={!sort.value} onSelect={pick(() => sort.onChange(null))} testId="contracts-sort-base">{sort.base}</DropdownItem>
                  {PHONE_SORTS.flatMap(([key, label]) => (['asc', 'desc'] as const).map((dir) => (
                    <DropdownItem key={`${key}-${dir}`} role="menuitemradio" checked={sort.value?.key === key && sort.value.dir === dir} onSelect={pick(() => sort.onChange({ key, dir }))} testId={`contracts-sort-${key}-${dir}`}>{`${label} · ${orderWords(key, dir)}`}</DropdownItem>
                  )))}
                </div>
                <DropdownDivider />
              </>
            ) : null}
            {/* Quotes kebab 910:36729 with "Quotes Settings" → "Contracts Settings", "Deleted Quotes" → "Deleted Contracts". */}
            {/* (REG-591) Send together: every unsigned document of the lead under one signing link. */}
            {/* (sweep S2 #23) greyed with its reason — (REG-728) in the row's own reason line, under its words */}
            {/* (UX audit C4) the reason names the document that holds it back */}
            <DropdownItem disabled={!!noBundle} title={noBundle ?? undefined} onSelect={pick(() => onMenu('bundle'))}>Send together for signature</DropdownItem>
            {opens('/company/templates/contracts') ? <DropdownItem onSelect={pick(() => onMenu('templates'))}>Manage templates</DropdownItem> : null}   {/* (the consistency round 2026-11-25 — REG-6382) only where it opens */}
            {/* (pending modules S03, as the card recommends) Settings › Quote rules › Contracts — the signing links' window. (One Settings
                2026-11-27, REG-7153) every member who opens it (read only where they can't change it — C11), only where it opens (REG-6382);
                `settings-door` is its handle. (the landing's review, REG-7167) its name stays **Contract settings**: C12 named the four doors it
                drew, not this one, and it lands on the contracts' own card — someone in Contracts shouldn't need to know they sit in Quote rules */}
            {opens('/settings?section=quotes') ? <DropdownItem testId="settings-door" onSelect={pick(() => onMenu('settings'))}>Contract settings</DropdownItem> : null}
            <DropdownItem onSelect={pick(() => onMenu('archived'))}>Archived contracts</DropdownItem>   {/* (sweep S2 · U-07) */}
            <DropdownItem onSelect={pick(() => onMenu('deleted'))}>Deleted contracts</DropdownItem>
          </Dropdown>
        </span>
      </div>
    </div>
  )
}
