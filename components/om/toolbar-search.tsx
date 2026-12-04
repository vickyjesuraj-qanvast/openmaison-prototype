'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { SearchBar, type SearchBarProps } from '@/components/ds'
import { IconButton } from './icon-button'
import { Tooltip } from './tooltip'
import { useSearchTarget } from '@/components/shell/search-focus'
import { SlashSlot } from '@/components/om/slash-slot'
import styles from './toolbar-search.module.css'

/**
 * The tab toolbars' search box (Tasks · Quotes · Contracts · Files · Notes), with the mobile canvas' collapse
 * (REG-354): ≥768 it is the DS SearchBar the mocks draw, 280 wide in the toolbar row; ≤767 the row has no space
 * for it, so it is a search glyph that opens the box on its own full-width row and folds back when it is left
 * empty — exactly what the listing toolbar does (REG-298). The rail's search tile and the "/" key still reach
 * it: they focus the input, and open it first when it is folded away.
 */
export function ToolbarSearch({
  query, onQuery, placeholder, label, fold, target = 'page', fieldProps,
}: {
  query: string
  onQuery: (q: string) => void
  placeholder: string
  /** Accessible name for the box and its glyph ("Search tasks"). */
  label: string
  /** (round 19, ASK-B — REG-8310) `always`: the box is a glyph at every width and grows in place from it, however wide the room — Settings' head, where
      the glyph is the one door. Bare glyph; Esc clears the words first, then folds the box back and returns the focus to the glyph. Unset: as before. */
  fold?: 'always'
  /** (REG-8311) What "/" and the phone bar's glyph do here: `page` (the page's search, as before), `fallback` (only where no other search is on screen —
      useSearchTarget's option) or `off` (not registered). */
  target?: 'page' | 'fallback' | 'off'
  /** (REG-8310) The box's own handles, for a list that walks results from it (Settings' list): Enter, arrows, the combobox's aria, a test id. */
  fieldProps?: Omit<SearchBarProps, 'value' | 'onChange' | 'className' | 'size' | 'appearance' | 'placeholder' | 'aria-label'> & { 'data-testid'?: string }
}) {
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement | null>(null)
  const wrap = useRef<HTMLSpanElement | null>(null)
  const refocus = useRef(false)
  const reveal = useCallback(() => setOpen(true), [])
  useSearchTarget(input, reveal, { fallback: target === 'fallback', off: target === 'off' })
  useEffect(() => { if (open) input.current?.focus() }, [open])
  /* the folded glyph is a new element: after an Esc fold the focus goes back to it, so the keyboard stays where it was */
  useEffect(() => {
    if (open || query !== '' || !refocus.current) return
    refocus.current = false
    wrap.current?.parentElement?.querySelector<HTMLElement>('[data-om-search-glyph]')?.focus()
  })
  const always = fold === 'always'
  return (
    <>
      {/* (REG-375) The glyph is the box, folded — it leaves when the box arrives, instead of sitting lit beside
          its own open field and pushing the row onto a third line. */}
      {open || query !== '' ? null : (
        <Tooltip label={label} shortcut={always ? 'find' : undefined}>
          <IconButton icon="search" label={label} className={styles.btn} onClick={() => setOpen(true)}
                      {...(always ? { variant: 'bare' as const, 'data-fold': 'always', 'data-om-search-glyph': '' } : {})} />
        </Tooltip>
      )}
      {/* `data-om-search-open` is the toolbars' hook: while the box has the row, the section title steps aside. */}
      <span ref={(el) => { wrap.current = el; input.current = el?.querySelector('input') ?? null }} className={styles.wrap}
            data-fold={always ? 'always' : undefined}
            data-open={open || query !== '' || undefined}
            onKeyDownCapture={always ? (e) => { if (e.key === 'Escape' && query === '') { refocus.current = true; setOpen(false) } } : undefined}
            data-om-search-open={open || query !== '' || undefined}
            onBlurCapture={(e) => { if (query === '' && !e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false) }}>
        <SlashSlot empty={query === ''}><SearchBar appearance="outlined" size="md" placeholder={placeholder} aria-label={label}
                   value={query} onChange={onQuery} className={styles.field} {...fieldProps} /></SlashSlot>
      </span>
    </>
  )
}
