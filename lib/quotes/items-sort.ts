import type { QuoteItem } from '@/lib/db/schema'
import type { ItemsView } from './items-model'
import { lineTotalMinor, unitPriceMinor } from './math'

/**
 * (Cut 8 — c3, Yash's INV-118 on the Cut 7 page, built on Vicky's word 2026-11-05 — "studio asked for … sorting the items") **The Items sorted
 * as a VIEW, never a head press** (REG-483 stands: the heads stay plain labels — his "rows rearranging confuse" was about a press that rewrote
 * the order). The member picks View by › Sort by ›; the saved order — what prints, what the client reads, what a drag moves — never changes,
 * and None (or the chip's ✕) brings it back. Pure: the table hands its rows (built-up lines rolled up) and gets them back in the view's order.
 *
 *   · The fields: Item · Trade · Room (A to Z first) and Qty · Cost · Unit price · Total (high to low first) — the columns that mean something
 *     in an order. Cost only for a member who sees costs (`Viewer.costs`); Room not under View by: Room (every line in a bucket shares it).
 *   · (Cut 9 2026-11-07 — 1.0's "sort by category"; v1-check's D2) Under View by: Trade, Trade sorts the trades themselves: their blocks A to Z or Z to A, "No trade" last
 *     either way (1.0's "Others"), on screen only — `sortBuckets`.
 *   · Sections stay as groups: a section never moves. Inside every parent (the quote's top, a section, a line's parts or sub-lines) the lines
 *     between two sections sort among themselves — 1.0's Digitizer sorted inside each run of a category the same way.
 *   · A line with no value (no name, no trade, no room) comes last either way; equal values keep their saved order.
 *   · Each line keeps its own number — the one it prints with.
 */
export const SORT_KEYS = ['name', 'category', 'room', 'qty', 'cost', 'unitPrice', 'total'] as const
export type SortKey = (typeof SORT_KEYS)[number]
export type SortDir = 'asc' | 'desc'
export type ItemsSort = { key: SortKey; dir: SortDir }
export const SORT_LABEL: Record<SortKey, string> = { name: 'Item', category: 'Trade', room: 'Room', qty: 'Qty', cost: 'Cost', unitPrice: 'Unit price', total: 'Total' }   // the column heads' own words (COLUMN_LABEL)
export const isSortKey = (s: unknown): s is SortKey => typeof s === 'string' && (SORT_KEYS as readonly string[]).includes(s)
const TEXT: readonly SortKey[] = ['name', 'category', 'room']
export const isWordSort = (k: SortKey) => TEXT.includes(k)
/** Words sort A to Z first, figures high to low first (the biggest line is the one you look for). */
export const naturalDir = (k: SortKey): SortDir => (isWordSort(k) ? 'asc' : 'desc')
export const dirWords = (k: SortKey, d: SortDir) => (isWordSort(k) ? (d === 'asc' ? 'A to Z' : 'Z to A') : (d === 'desc' ? 'High to low' : 'Low to high'))
/** The two ways, the natural one first. */
export const dirsOf = (k: SortKey): SortDir[] => (naturalDir(k) === 'asc' ? ['asc', 'desc'] : ['desc', 'asc'])

/** What Sort by offers here. */
export function sortKeysFor(o: { costs: boolean; view: ItemsView }): SortKey[] {
  return SORT_KEYS.filter((k) => !(k === 'cost' && !o.costs) && !(k === 'room' && o.view === 'room'))
}
/** A sort that no longer applies here (a member who doesn't see costs, a View by on its own field) reads as none. */
export const sortHere = (s: ItemsSort | null, o: { costs: boolean; view: ItemsView }): ItemsSort | null => (s && sortKeysFor(o).includes(s.key) ? s : null)

export type SortValue = string | number | null
type SortRow = Pick<QuoteItem, 'id' | 'parentId' | 'kind' | 'name' | 'qty' | 'costMinor' | 'markupMinor' | 'discountPct' | 'category' | 'room'> & { position: number; pricedAfter?: boolean | null }

/** A line's value for the sort: its words lowercased (its own trade or room, else its section's), its figures in cents. */
export function sortValueOf<T extends SortRow>(key: SortKey, i: T, all: readonly T[]): SortValue {
  switch (key) {
    case 'name': return i.name.trim().toLowerCase() || null
    case 'category': case 'room': {
      let cur: T | undefined = i
      const seen = new Set<string>()
      while (cur && !seen.has(cur.id)) { seen.add(cur.id); const own = cur[key]; if (own && own.trim()) return own.trim().toLowerCase(); cur = cur.parentId ? all.find((x) => x.id === cur!.parentId) : undefined }
      return null
    }
    case 'qty': return i.qty
    case 'cost': return i.costMinor
    case 'unitPrice': return unitPriceMinor(i)
    case 'total': return lineTotalMinor(i)
  }
}

const rowOrder = (a: SortRow, b: SortRow) => (!a.parentId && !b.parentId ? Number(!!a.pricedAfter) - Number(!!b.pricedAfter) : 0) || a.position - b.position
const compare = (a: SortValue, b: SortValue, dir: SortDir): number => {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1   // nothing to sort by: last, either way
  const c = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
  return dir === 'asc' ? c : -c
}

/**
 * The rows with their `position` re-dealt for the view: inside each parent, each run of lines between two sections takes the run's own
 * positions in the sorted order, so a section keeps its place and nothing crosses one. `valueOf` reads a row's value (the table holds the
 * values while a cell is being edited, so a row never moves under the caret). Rows that don't move come back as they were.
 */
export function inSortedOrder<T extends SortRow>(items: readonly T[], sort: ItemsSort, valueOf: (i: T) => SortValue): T[] {
  const byParent = new Map<string | null, T[]>()
  for (const i of items) { const k = i.parentId ?? null; const l = byParent.get(k); if (l) l.push(i); else byParent.set(k, [i]) }
  const next = new Map<string, number>()
  for (const list of byParent.values()) {
    const sib = [...list].sort(rowOrder)
    let run: T[] = []
    const flush = () => {
      if (run.length > 1) {
        const slots = run.map((r) => r.position)   // ascending — the run is in saved order
        const saved = new Map(run.map((r, k) => [r.id, k]))
        const value = new Map(run.map((r) => [r.id, valueOf(r)]))   // each row read once
        const sorted = [...run].sort((a, b) => compare(value.get(a.id) ?? null, value.get(b.id) ?? null, sort.dir) || saved.get(a.id)! - saved.get(b.id)!)
        /* the run's own slots, strictly rising (two rows that share a saved position still keep the sorted order between them) */
        sorted.forEach((r, k) => { const at = slots[k]! + k * 1e-6; if (r.position !== at) next.set(r.id, at) })
      }
      run = []
    }
    for (const s of sib) { if (s.kind === 'group') flush(); else run.push(s) }
    flush()
  }
  if (!next.size) return items as T[]
  return items.map((i) => (next.has(i.id) ? { ...i, position: next.get(i.id)! } : i))
}

/** (Cut 9) A view's bucket names in the sort's order: A to Z or Z to A by their words, a name equal to `last` (No trade) at the end either way; equal words keep their place. */
export function sortBuckets(names: readonly string[], dir: SortDir, last: string): string[] {
  const at = new Map(names.map((n, k) => [n, k]))
  return [...names].sort((a, b) => (a === last ? 1 : b === last ? -1 : compare(a.trim().toLowerCase(), b.trim().toLowerCase(), dir) || at.get(a)! - at.get(b)!))
}

/* ── the words ── */
/** The chip: "Sorted by Total". */
export const sortedByWords = (s: ItemsSort) => `Sorted by ${SORT_LABEL[s.key]}`
/** The Sort by row's value: "Sort by: Total" · "Sort by: None". */
export const sortByWords = (s: ItemsSort | null) => `Sort by: ${s ? SORT_LABEL[s.key] : 'None'}`
/** A drag, Up or Down while sorted — the saved order is what they'd move. */
export const SORT_MOVE_RULE = 'Clear the sort to reorder'
