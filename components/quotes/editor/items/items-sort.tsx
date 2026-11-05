'use client'

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react'
import { Chips } from '@/components/om/chips'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { dirWords, isSortKey, sortedByWords, type ItemsSort } from '@/lib/quotes/items-sort'
import styles from './items-sort.module.css'

/**
 * (Cut 8 — c3, Yash's INV-118 on the Cut 7 page, built on Vicky's word 2026-11-05) The Items' sort as a view — kept for this browser tab's
 * session, per quote (sessionStorage, guarded): Preview and back, or a reload, keep it; a new visit opens in the saved order, so nobody meets a
 * sorted quote they didn't sort. The server and the first client render read none, so nothing mismatches (use-open-rows.ts's pattern).
 * Never a record: the saved order, the print and the client's pages never read it.
 */
const KEY = 'om.quote.itemsSort'
let memo: string | null = null
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
const read = (): string => {
  if (memo === null) { try { memo = window.sessionStorage.getItem(KEY) ?? '{}' } catch { memo = '{}' } }
  return memo
}
const parse = (raw: string): Record<string, ItemsSort> => {
  try {
    const v: unknown = JSON.parse(raw)
    if (!v || typeof v !== 'object') return {}
    const out: Record<string, ItemsSort> = {}
    for (const [q, s] of Object.entries(v as Record<string, unknown>)) {
      const o = s as { key?: unknown; dir?: unknown } | null
      if (o && isSortKey(o.key) && (o.dir === 'asc' || o.dir === 'desc')) out[q] = { key: o.key, dir: o.dir }
    }
    return out
  } catch { return {} }
}

export function useItemsSort(quoteId: string): [ItemsSort | null, (s: ItemsSort | null) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => '{}')
  const sort = useMemo(() => parse(raw)[quoteId] ?? null, [raw, quoteId])
  const set = useCallback((s: ItemsSort | null) => {
    const all = parse(read())
    if (s) all[quoteId] = s; else delete all[quoteId]
    memo = JSON.stringify(all)
    try { window.sessionStorage.setItem(KEY, memo) } catch { /* this page only */ }
    listeners.forEach((l) => l())
  }, [quoteId])
  return [sort, set]
}

/** While the Items are sorted, the rule every reorder rests with ("Clear the sort to reorder"); null in the saved order. */
export const ItemsSortContext = createContext<string | null>(null)
export const useSortRule = () => useContext(ItemsSortContext)

/**
 * The chip over the table while sorted: "Sorted by Total" with its ✕ (the house chip with an action inside it — the Visualizer rooms' piece), then
 * which way and that the paper keeps the saved order. A press on the chip opens Sort by again; ✕ clears it. Every width.
 */
export function SortedRow({ sort, onClear, onOpen, compact = false }: { sort: ItemsSort; onClear: () => void; onOpen: () => void; compact?: boolean }) {
  return (
    <div className={styles.row} data-testid="items-sorted" data-compact={compact || undefined}>
      <Chips label="The Items’ sort" value="on" options={[{ value: 'on', label: sortedByWords(sort) }]} onChange={onOpen} testId="items-sort-chip"
             trail={() => (
               <Tooltip label="Clear the sort">
                 <IconButton icon="close" label="Clear the sort" size={24} variant="bare" iconSize={18} className={styles.clear} onClick={onClear} data-testid="items-sort-clear" />
               </Tooltip>
             )} />
      <span className={styles.words} data-testid="items-sort-words">{dirWords(sort.key, sort.dir)} · prints in the saved order</span>
    </div>
  )
}
