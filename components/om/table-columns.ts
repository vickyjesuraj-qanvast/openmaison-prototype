'use client'

import { createContext, useContext, useLayoutEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type RefObject } from 'react'
import { resetColumnPrefs, saveColumnPrefs, useColumnPrefs } from '@/lib/column-prefs'
import { clearColumnWidths, type ColumnWidths } from '@/lib/table-widths'
import type { ColumnItem } from './column-settings'
import { reorderColumns } from './column-drag'

/**
 * One column model for every table that offers Column settings (REG-454): a table declares its columns once (`TableColumnDef`,
 * the identity column `locked`), the user's order / visibility / pins come from lib/column-prefs, and `useColumnLayout` turns
 * the result into what each cell needs — its grid position (or flex `order`), `display: none` when hidden, and the sticky
 * `left` of a pinned column measured from the head row (the fluid title has no width in CSS). Dragged widths (REG-430) still
 * live in lib/table-widths and are read here only to build the grid template.
 */
/** (Quotes on the move, K4 — P-11) `tabletHidden`: off by default on a touch tablet, where the first screen must carry the amount and the
    actions — the table's tablet default set is every column without it (Column settings keeps the rest, remembered per breakpoint). */
/** (Vicky's fixes 2026-11-26, F1 — round 12's "your call" 2, his "fix these": "fewer default columns so they fit 1440") `deskHidden`: off by
    default with a mouse (a desk, a window from 768 up) so the table's default set fits a 1440 page's frame with no sideways scroll and no band at
    rest — one press away in Column settings, as every off column; a phone's cards and a touch tablet's set read it as before (it is not
    `hidden`). A browser that saved its own set keeps it. */
/** (the Projects polish 2026-11-26, round 14 — D2: "a table fits its frame at a desk", at 1280 as at 1440) `deskHiddenBelow`: `deskHidden` up to
    a width — off by default with a mouse while the window is narrower than this many px (the lowest-priority column a narrower desk can't hold
    without the parked band cutting its head), on from that width; read on the client the way the defaults are (the server and a wide window
    draw it), a saved set still wins, a phone's cards and a touch tablet's set never read it, one tick in Column settings brings it back. A
    table's ghost hides the same column at the same width by CSS. */
export type TableColumnDef = { key: string; label: string; track: string; locked?: boolean; hidden?: boolean; tabletHidden?: boolean; deskHidden?: boolean; deskHiddenBelow?: number }
export type TableColumn = TableColumnDef & { visible: boolean; pinned: boolean }

export function defaultColumns(defs: readonly TableColumnDef[]): TableColumn[] {
  return defs.map((d) => ({ ...d, visible: !d.hidden, pinned: !!d.locked }))
}
/** (Vicky's fixes 2026-11-26, F1) The desk's default set: the defaults less the columns marked `deskHidden`. */
export function deskDefaultColumns(defs: readonly TableColumnDef[], below: readonly number[] = []): TableColumn[] {
  return defs.map((d) => ({ ...d, visible: !d.hidden && !d.deskHidden && !(d.deskHiddenBelow && below.includes(d.deskHiddenBelow)), pinned: !!d.locked }))
}
/** (One Settings 2026-11-28, fx13-f — Vicky: "go with your recommendations") What a pane beside the page takes from a table's window, as drawn:
    Settings' list beside its open row (settings-list.tsx `SettingsCounts` provides it over every Settings page). A `deskHiddenBelow` width says
    the window a table fits with nothing beside the page, so beside the pane it is read against the window less the pane — a table rests the same
    column in the same frame, list or not. Null: nothing beside the page. */
export const DeskInset = createContext<(() => number) | null>(null)

/** (round 14, D2) The `deskHiddenBelow` widths the window is narrower than right now — '' on the server, and with no such column.
    (One Settings 2026-11-28, fx13-f) the window less the pane beside the page, where one is (`DeskInset`). */
function useDeskBelow(defs: readonly TableColumnDef[]): number[] {
  const inset = useContext(DeskInset)
  const marks = useMemo(() => [...new Set(defs.flatMap((d) => (d.deskHiddenBelow ? [d.deskHiddenBelow] : [])))], [defs])
  const key = useSyncExternalStore(
    (cb) => { if (!marks.length) return () => {}; window.addEventListener('resize', cb); return () => window.removeEventListener('resize', cb) },
    () => { const w = window.innerWidth - (inset?.() ?? 0); return marks.filter((m) => w < m).join(',') },
    () => '',
  )
  return useMemo(() => (key ? key.split(',').map(Number) : []), [key])
}
/** (P-11) The tablet default set: the desktop defaults less the columns marked `tabletHidden`. */
export function tabletDefaultColumns(defs: readonly TableColumnDef[]): TableColumn[] {
  return defs.map((d) => ({ ...d, visible: !d.hidden && !d.tabletHidden, pinned: !!d.locked }))
}

/** The table's columns as the user left them (the defaults on a phone, where the cards place every cell themselves).
    (P-11) `tablet` — a touch tablet: its own defaults (`tabletHidden` off) and its own remembered set, `om.columns.<table>.tablet`, so a
    column shown on the desk stays shown there and the tablet's first screen keeps the amount and the actions. */
export function useTableColumns(table: string, defs: readonly TableColumnDef[], phone = false, tablet = false) {
  const key = tablet ? `${table}.tablet` : table
  const below = useDeskBelow(defs)   // (round 14, D2) the narrower desk's own defaults
  const defaults = useMemo(() => (tablet ? tabletDefaultColumns(defs) : deskDefaultColumns(defs, below)), [defs, tablet, below])
  const phoneSet = useMemo(() => defaultColumns(defs), [defs])   // (Vicky's fixes 2026-11-26, F1) a phone's cards read every column but `hidden`, as before
  const prefs = useColumnPrefs<TableColumn>(key, defaults)
  const source = phone ? phoneSet : prefs
  const columns = useMemo(() => source.filter((c) => c.visible), [source])
  const all = useMemo<ColumnItem[]>(() => prefs.map((c) => ({ key: c.key, label: c.label, visible: c.visible, pinned: c.pinned, locked: c.locked })), [prefs])
  const save = (next: ColumnItem[]) => saveColumnPrefs(key, next)
  const reset = (): ColumnItem[] => { clearColumnWidths(table); resetColumnPrefs(key); return defaults.map((c) => ({ key: c.key, label: c.label, visible: c.visible, pinned: c.pinned, locked: c.locked })) }
  /** A head dragged on the table (REG-462): the visible order it lands in, the hidden columns kept after. */
  const reorder = (keys: string[]) => saveColumnPrefs(key, reorderColumns(prefs, keys).map((c) => ({ key: c.key, label: c.label, visible: c.visible, pinned: c.pinned, locked: c.locked })))
  return { columns, all, save, reset, reorder }
}

/** The grid template of the visible columns — a dragged width replaces the mocked track — after an optional leading track (the selection column). */
/**
 * (REG-733, owner 2026-09-29: "the buttons are hovering over the cell data … i like the way you have done in the quote editor >
 * items table total") `trail` = an empty last track as wide as the row's parked actions need, so at rest and scrolled to the end
 * they float over it, never over the last column's value (the Items table's Total, REG-446). `ACTIONS_TRAIL` has the two sizes.
 */
/** (REG-733) 24 inset + the controls + 12 clear − the last cell's own 24 padding: a button + kebab pair, or the kebab alone. */
export const ACTIONS_TRAIL = { pair: 128, kebab: 48 } as const

export function gridTemplateFor(columns: readonly TableColumn[], widths: ColumnWidths, leading?: string, trail?: number): string {
  return [leading, ...columns.map((c) => (widths[c.key] ? `${widths[c.key]}px` : c.track)), trail ? `${trail}px` : undefined].filter(Boolean).join(' ')
}

/**
 * Per-cell layout for one table: `style(key)` is the inline style every cell of that column wears (head and rows alike),
 * `pinned(key)` whether it carries the sticky class, `edge(key)` whether it is the last pinned column (the 1px edge and the
 * scroll shadow). Offsets are measured on the head row's `[data-col]` cells and follow every resize.
 */
export function useColumnLayout(columns: readonly TableColumn[], headRef: RefObject<HTMLElement | null>, { leading = 0, flex = false }: { leading?: number; flex?: boolean } = {}) {
  const pinnedKeys = useMemo(() => columns.filter((c) => c.pinned).map((c) => c.key), [columns])
  const [offsets, setOffsets] = useState<Record<string, number>>({})
  useLayoutEffect(() => {
    const head = headRef.current
    if (!head || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      const next: Record<string, number> = {}
      let acc = 0
      for (const key of ['sel', ...pinnedKeys]) {
        const cell = head.querySelector<HTMLElement>(`[data-col="${key}"]`)
        if (!cell) continue
        next[key] = acc
        acc += cell.getBoundingClientRect().width
      }
      setOffsets((cur) => (Object.keys(next).every((k) => cur[k] === next[k]) && Object.keys(cur).length === Object.keys(next).length ? cur : next))
    }
    const ro = new ResizeObserver(measure)
    for (const key of ['sel', ...pinnedKeys]) { const cell = head.querySelector<HTMLElement>(`[data-col="${key}"]`); if (cell) ro.observe(cell) }
    return () => ro.disconnect()
  }, [headRef, pinnedKeys, columns])
  const index = useMemo(() => new Map(columns.map((c, i) => [c.key, i])), [columns])
  const edgeKey = pinnedKeys[pinnedKeys.length - 1] ?? (leading ? 'sel' : undefined)
  const style = (key: string): CSSProperties | undefined => {
    if (key === 'sel') return { left: 0 }
    const i = index.get(key)
    if (i === undefined) return { display: 'none' }
    /* A flex table reads the order from a variable (`.cell { order: var(--col-order) }`), so a phone stylesheet can place the cells its own way. */
    const pos: CSSProperties = flex ? ({ '--col-order': i + 1 } as CSSProperties) : { gridColumn: i + 1 + (leading ? 1 : 0), gridRow: 1 }
    return pinnedKeys.includes(key) ? { ...pos, left: offsets[key] ?? (leading || 0) } : pos
  }
  return { style, pinned: (key: string) => key === 'sel' ? leading > 0 : pinnedKeys.includes(key), edge: (key: string) => key === edgeKey, hidden: (key: string) => !index.has(key) }
}
