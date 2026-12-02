'use client'

import { ProTag } from '@/components/credits/pro-tag'
import { usePlanLock } from '@/components/credits/credits-client'
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ClipboardEvent, type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { Button, Checkbox } from '@/components/ds'
import { useQuoteLock } from './lock-context'   // (Cut 9 2026-11-07 — G1)
import { useColumnDrag } from '@/components/om/column-drag'
import { useStuck } from '@/components/om/use-stuck'
import { ColumnResizer, useColumnWidths } from '@/components/om/column-resize'
import { Icon } from '@/components/om/icon'
import { PortalMenu } from '@/components/om/portal-menu'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { useComingSoon } from '@/components/om/snackbar'
import { isBlock, parseBlock, sumLines, toTsv, type SheetCell } from '@/lib/quotes/clipboard'
import { copyText } from '@/lib/clipboard'
import { sourceWord } from '@/lib/quotes/line-source'   // (RBI2 — Yash's INV-119)
import { BookBlock, BookFootStart } from './line-book'   // (RBI2 — Yash's INV-112)
import { FootStart } from '@/components/om/surface-parts'
import type { PriceBookItem, QuoteItem } from '@/lib/db/schema'
import { COLUMN_LABEL, ITEM_KIND_ICON, ITEM_KIND_LABEL, isItemKind, shortLink, TOTAL_COL, UNLABELLED, type ColumnKey, type ColumnSettings, type ColumnTints, type ItemsDensity, type ItemsView } from '@/lib/quotes/items-model'
import { costGstLabel, costGstOf, groupInternal, profitPctText, rowInternal, sumInternal, type VendorGst } from '@/lib/quotes/internal-figures'   // (UAT round 2026-11-01 — item 6a)
import { BucketMenu, BucketNoteMark } from './trade-bucket'   // (RBI1 — Yash's bucket kebab)
import { useItemsCost } from './cost-context'
import { gradeHead, SameCell, splitsByGrade, useItemsGrades, type ItemsGrades } from './grades-context'   // (UAT round 2026-11-01, wave C — item 1)
import { afterContractIds, ancestorIds, countedLines, marginLines, depthOf, descendantIds, flattenItems, groupTotals, isPart, isUnderLine, lineCostMinor, lineGrossMinor, lineMarkupMinor, lineTotalMinor, markupPct, money2, money4, numberItems, pct, pricedPastCents, rollUp, unitPriceE4, unitPriceMinor, discountsAmount } from '@/lib/quotes/math'
import type { PriceBookSection } from '@/lib/db/schema'
import { parseSavedSection, parseSavedUnder, parseSectionTags, savedSectionCount, savedUnderWords } from '@/lib/quotes/items-model'
import { ItemRow, COL_CLASS, Guides, decoProps, decoStyle, type ColWidths, type Layout, type RowHandlers, type RowLabels, type Split } from './item-row'
import { linesOfRevision, type LineChanges } from './line-change'
import { RevisionCell, RevisionGridContext, RevisionHead, type RevisionGrid } from './revision-marks'   // (UAT round 2026-11-01, wave A — item 5, row 570)
import { atEdge, focusCell, nextAcross, nextDown, rowOf, type Target } from './grid-keys'
import { useRowDrag, type DragRow, type DropSlot } from './row-drag'
import { ItemCards, LineFields, LinePane, type OpenLine } from './item-cards'
import { useItemsLayout } from './items-layout'   // (Quotes on the move — P-03 · P-07) phone · cards · grid · desktop
import { Drawer } from '@/components/om/drawer'
import { SideScrollbar } from '@/components/om/side-scrollbar'   // (REG-570) moved to the house pieces — the Schedule's timeline scrolls on it too (fix-B, B-31)
import styles from './items-table.module.css'
import { VendorMenu } from './vendor-menu'   // (the pending calls build 2026-11-03 — card v1-contractor-per-category) the trade's own Vendor cell
import { tradeVendorOf } from '@/lib/quotes/trade-vendors'
import { inSortedOrder, sortBuckets, sortValueOf, type ItemsSort, type SortValue } from '@/lib/quotes/items-sort'   // (Cut 8 — c3, Yash's INV-118) the sort as a view
import { useSortRule } from './items-sort'

/** The table's key in the user's stored column widths (lib/table-widths.ts). */
export const ITEMS_TABLE = 'quote-items'
/** A resized column never goes under this; ITEM keeps room for the thumb and a word. */
const MIN_COL = 56
const MIN_ITEM = 200

/* ── Content-fit (owner 2026-09-15: "columns width be content width (except the name and description)"): every column but
   ITEM is as wide as its widest text — the head's label or any row's value, measured in the cell's own font — plus the cell's
   32 of padding, so nothing wraps to a second line and the active row's boxes change nothing about the height. The strings
   are the ones the cells render (item-row.tsx), so the fit follows every edit. A width the user dragged wins over the fit. */
const fmtNum = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, ''))
let canvas: CanvasRenderingContext2D | null = null
function measure(text: string, font: string): number {
  if (!canvas) canvas = document.createElement('canvas').getContext('2d')
  if (!canvas) return text.length * 8
  canvas.font = font
  return canvas.measureText(text).width
}
/** The sum row's figure for a column (REG-477): quantities add up, the money columns sum the lines that price. (The restore 2026-10-31, R-182 —
    the calm UI build's 4-44 had blanked Qty and Unit price unless every line shared one unit) the sums at rest again, as the Excel benchmark had them. */
function sumText(key: ColumnKey, sums: ReturnType<typeof sumLines>, inner?: ReturnType<typeof sumInternal>): string {
  if (inner) { if (key === 'totalCost') return money2(inner.totalCostMinor); if (key === 'costAfterGst') return money2(inner.costAfterGstMinor); if (key === 'profit') return money2(inner.profitMinor); if (key === 'profitPct') return profitPctText(inner.profitPct) }   // (UAT round 2026-11-01 — item 6a)
  return key === 'qty' ? fmtNum(sums.qty) : key === 'cost' ? money2(sums.costMinor) : key === 'markup' ? money2(sums.markupMinor) : key === 'unitPrice' ? money2(sums.unitPriceMinor) : ''
}
/** What a column shows on every display row, as [text, extra px] — the extra is a glyph / chevron / chip chrome beside the text. */
function columnTexts(key: ColumnKey, display: Display[], items: QuoteItem[], rate = 9, vendorGst?: VendorGst, tradeVendors?: Record<string, string>): [string, number][] {
  const out: [string, number][] = []
  /* (UAT round 2026-11-01 — item 6a) the internal workspace's figures, as the cells print them */
  if (key === 'totalCost' || key === 'costAfterGst' || key === 'profit' || key === 'profitPct' || key === 'costGst' || key === 'clientQty') {
    for (const d of display) {
      if (d.kind !== 'row') continue
      const i = d.item, g = i.kind === 'group'
      const f = g ? groupInternal(items, i.id, rate, vendorGst) : rowInternal(i, items, rate, vendorGst)   // (Cut 9) as the cells print them
      if (key === 'totalCost') out.push([money2(f.totalCostMinor), 0]); else if (key === 'costAfterGst') out.push([money2(f.costAfterGstMinor), 0])
      else if (key === 'profit') out.push([money2(f.profitMinor), 0]); else if (key === 'profitPct') out.push([profitPctText(f.profitPct), 0])
      else if (key === 'costGst' && !g) { const c = costGstOf(i, vendorGst); out.push([`${costGstLabel(c.mode, rate)}${c.fromVendor ? ' · vendor' : ''}`, 24]) }
      else if (key === 'clientQty' && !g) out.push([i.qtyText ?? fmtNum(i.qty), 0])
    }
    return out
  }
  const counted = new Set(countedLines(items).map((l) => l.id))
  for (const d of display) {
    if (d.kind === 'foot' || d.kind === 'divider') continue   // (S44I) a foot and the divider hold no figures
    if (d.kind === 'bucket') {
      const lines = d.lines.filter((l) => counted.has(l.id))
      const cost = lines.reduce((s, l) => s + lineCostMinor(l), 0), markup = lines.reduce((s, l) => s + lineMarkupMinor(l), 0), price = lines.reduce((s, l) => s + lineGrossMinor(l), 0)   // (item 3)
      if (key === 'cost') out.push([money2(cost), 0]); else if (key === 'markup') out.push([money2(markup), 0]); else if (key === 'unitPrice') out.push([money2(price), 0])
      else if (key === 'vendor' && tradeVendors && d.key !== UNLABELLED.category) out.push([tradeVendorOf(tradeVendors, d.key) ?? 'Add vendor', 24])   // (the pending calls build 2026-11-03 — card v1-contractor-per-category)
      continue
    }
    const i = d.item
    const isGroup = i.kind === 'group'
    const sums = isGroup ? groupTotals(items, i.id) : null
    switch (key) {
      case 'qty': if (!isGroup) out.push([fmtNum(i.qty), i.qtyRef ? 20 : 0]); break   // (UAT round 2026-11-01, wave B — item 2) a quantity from the home's areas wears its link mark (16 + 4)
      case 'unit': if (!isGroup) out.push([i.unit ?? 'Unit · e.g. sqft', 24]); break   // + the select's chevron 16 and gap (REG-560: the empty cell's hint)
      case 'cost': out.push([money2(isGroup ? sums!.costMinor : i.costMinor), 0]); break
      case 'markup': {
        const m = isGroup ? sums!.markupMinor : i.markupMinor
        const p = isGroup ? (sums!.costMinor > 0 ? (sums!.markupMinor / sums!.costMinor) * 100 : 0) : markupPct(i)
        out.push([`${!isGroup && pricedPastCents(i) ? money4(unitPriceE4(i) - i.costMinor * 100) : money2(m)} (${pct(Number(p.toFixed(2)))})`, 0]); break   // (card v1x-part-cents) a part past the cent
      }
      case 'unitPrice': out.push([!isGroup && pricedPastCents(i) ? money4(unitPriceE4(i)) : money2(isGroup ? sums!.unitPriceMinor : unitPriceMinor(i)), 0]); break
      case 'discount': if (!isGroup) out.push([discountsAmount(i) ? (i.discountMinor / 100).toFixed(2) : `${fmtNum(i.discountPct)}%`, 80]); break   // (the pending calls build 2026-11-03 — card p1-c1) + the % ▾ / S$ ▾ select (50), its gap and the box's padding
      case 'gst': if (!isGroup) out.push([fmtNum(i.gstPct), 0]); break
      case 'room': out.push([i.room ?? 'Add room', 24]); break   // (the calm UI build) the cells' own words (item-row.tsx)
      case 'category': out.push([i.category ?? 'Add trade', 24]); break
      case 'section': out.push([i.section ?? 'Add label', 24]); break
      case 'type': if (!isGroup) out.push([isItemKind(i.icon) ? ITEM_KIND_LABEL[i.icon] : '–', 0]); break
      case 'source': out.push([sourceWord(i), 0]); break   // (RBI2 — Yash's INV-119)
      case 'optional': if (!isGroup && i.kind !== 'part') { const f = i.optionalMinor ?? (i.optional ? lineTotalMinor(i) : null); if (f !== null) out.push([money2(f), 0]) } break   // (Cut 9)
      case 'rebate': if (!isGroup) out.push([money2(i.rebateMinor), 0]); break   // (REG-596)
      case 'vendor': if (!isGroup) out.push([i.vendor ?? 'Add vendor', 24]); break   // (REG-623) + the select's chevron
      case 'website': if (!isGroup) out.push([i.link ? shortLink(i.link) : 'Add link', i.link ? 24 : 0]); break   // + the Open glyph
      case 'margin': { const price = isGroup ? sums!.unitPriceMinor : unitPriceMinor(i); const cost = isGroup ? sums!.costMinor : i.costMinor; out.push([price > 0 ? pct(Number((((price - cost) / price) * 100).toFixed(1))) : '–', 0]); break }
      default: out.push(['–', 0])
    }
  }
  return out
}
import sec from './items-section.module.css'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/** A drag-fill in progress: its column, the cell it copies, the row the pointer is over; (S45C) a run's cells; (RBI2) a range's — each column's. */
type FillState = { col: ColumnKey; from: string; to: string | null; run?: string[]; rect?: Map<ColumnKey, string[]> }
/** (RBI2 — Yash's INV-122) Where a range's fill reaches in each column: that column's rows past the range — below it top-down, above it nearest
    first — up to the row under the pointer. `rows` = every row as shown; `fillRows` = a column's rows that take a fill. */
function reachOfRange(f: FillState | null, rows: string[], fillRows: (col: string) => string[]): Map<ColumnKey, { below: string[]; above: string[] }> {
  const out = new Map<ColumnKey, { below: string[]; above: string[] }>()
  if (!f?.rect || !f.to) return out
  const at = rows.indexOf(f.to)
  if (at < 0) return out
  for (const [c, list] of f.rect) {
    if (!list.length) continue
    const top = rows.indexOf(list[0]!), bottom = rows.indexOf(list[list.length - 1]!)
    const ids = fillRows(c).filter((id) => !list.includes(id))
    out.set(c, { below: at > bottom ? ids.filter((id) => { const k = rows.indexOf(id); return k > bottom && k <= at }) : [], above: at < top ? ids.filter((id) => { const k = rows.indexOf(id); return k >= at && k < top }).reverse() : [] })
  }
  return out
}

/** (RBI2 — Yash's INV-122, REG-5196) A cell's value as a copied range carries it into a sheet: numbers as numbers (money in dollars, four decimals
    where a part prices past the cent), words as the cell shows them; nothing for a cell the line doesn't have. */
function rangeValue(key: ColumnKey, i: QuoteItem, all: QuoteItem[], rate: number, vendorGst?: VendorGst): SheetCell {
  const g = i.kind === 'group'
  const dollars = (minor: number) => Math.round(minor) / 100
  if (key === 'room' || key === 'category' || key === 'section') return i[key] ?? ''
  if (key === 'source') return sourceWord(i)
  if (g) { const s = groupTotals(all, i.id); if (key === TOTAL_COL) return dollars(s.totalMinor); return key === 'cost' ? dollars(s.costMinor) : key === 'markup' ? dollars(s.markupMinor) : key === 'unitPrice' ? dollars(s.unitPriceMinor) : '' }
  const fine = pricedPastCents(i)
  switch (key) {
    case 'qty': return i.qty
    case 'unit': return i.unit ?? ''
    case 'clientQty': return i.qtyText ?? i.qty
    case 'cost': return dollars(i.costMinor)
    case 'markup': return fine ? (unitPriceE4(i) - i.costMinor * 100) / 10000 : dollars(i.markupMinor)
    case 'unitPrice': return fine ? unitPriceE4(i) / 10000 : dollars(unitPriceMinor(i))
    case 'discount': return discountsAmount(i) ? dollars(i.discountMinor) : i.discountPct
    case 'gst': return i.gstPct
    case 'vendor': return i.vendor ?? ''
    case 'website': return i.link ?? ''
    case 'rebate': return dollars(i.rebateMinor)
    case 'type': return isItemKind(i.icon) ? ITEM_KIND_LABEL[i.icon] : ''
    case 'margin': { const p = unitPriceMinor(i); return p > 0 ? Number((((p - i.costMinor) / p) * 100).toFixed(1)) : '' }
    case 'costGst': { const c = costGstOf(i, vendorGst); return `${costGstLabel(c.mode, rate)}${c.fromVendor ? ' · vendor' : ''}` }
    case 'totalCost': case 'costAfterGst': case 'profit': case 'profitPct': {
      const f = rowInternal(i, all, rate, vendorGst)   // (Cut 9) a no-charge line's Profit is −cost
      return key === 'totalCost' ? dollars(f.totalCostMinor) : key === 'costAfterGst' ? dollars(f.costAfterGstMinor) : key === 'profit' ? dollars(f.profitMinor) : f.profitPct ?? ''
    }
    /* (Cut 9) the two figures a range now holds */
    case 'optional': return i.kind === 'item' && typeof i.optionalMinor === 'number' ? dollars(i.optionalMinor) : ''
    case TOTAL_COL: return dollars(lineTotalMinor(i))
    default: return ''
  }
}

/** (S44I, B11 — the team's sections prototype, Branches) The tree a child row draws in its ITEM cell: per level above its own, whether that
    ancestor's branch runs on below the row; its own branch (a tee, or the last child's elbow); a section's stem under its open row. */
export type Tree = { guides: boolean[]; branch: 'tee' | 'elbow' | null; stem: boolean }
/** One display row: a line, or a view bucket's header (Category / Room / Section). (S44I, B3) An open section's foot after its last row —
    its adds — and (S44T — call C1, S44I) the divider above the sections priced after the contract. */
export type Display =
  | { kind: 'row'; item: QuoteItem; number: string; bucket: string | null; tree?: Tree }
  | { kind: 'bucket'; key: string; name: string; number: string; ids: string[]; lines: QuoteItem[] }
  | { kind: 'foot'; section: QuoteItem; depth: number; empty: boolean; top: boolean; bucket: string | null; tree?: Tree
      /** (UAT round 2026-11-01 — item 3, REG-3914) the foot after a built-up line's parts: "+ Add a part · Price book" — `section` is the line */
      parts?: boolean }
  | { kind: 'divider'; count: number }

/** (S44I, B3) Each open section (a sub-section too) ends with its foot row: right after the last row shown under it, before whatever follows. */
function withFeet(display: Display[], items: QuoteItem[]): Display[] {
  const byId = new Map(items.map((i) => [i.id, i]))
  const under = (sectionId: string, row: QuoteItem) => { let p = row.parentId; const seen = new Set<string>(); while (p && !seen.has(p)) { if (p === sectionId) return true; seen.add(p); p = byId.get(p)?.parentId ?? null } return false }
  const out: Display[] = []
  const open: { g: QuoteItem; bucket: string | null }[] = []
  const close = () => { const s = open.pop()!; out.push({ kind: 'foot', section: s.g, depth: depthOf(items, s.g.id) + 1, empty: !items.some((c) => c.parentId === s.g.id), top: !s.g.parentId, bucket: s.bucket, ...(s.g.kind === 'group' ? {} : { parts: true }) }) }
  for (const d of display) {
    if (d.kind === 'row') { while (open.length && !under(open[open.length - 1]!.g.id, d.item)) close() } else while (open.length) close()
    out.push(d)
    if (d.kind === 'row' && d.item.kind === 'group' && !d.item.collapsed) open.push({ g: d.item, bucket: d.bucket })
    /* (item 3) an open built-up line ends with its parts' foot (a line with sub-lines only has none — its + adds them) */
    else if (d.kind === 'row' && d.item.kind === 'item' && !d.item.collapsed && items.some((c) => c.parentId === d.item.id && isPart(c))) open.push({ g: d.item, bucket: d.bucket })
  }
  while (open.length) close()
  return out
}
/** (S44I, B11) The guides each child row and foot draws, from the rows as shown (Find's filter included): a foot is its section's last child. */
export function withTree(display: Display[], items: QuoteItem[]): Display[] {
  const parentKey = (d: Display) => (d.kind === 'row' ? d.item.parentId ?? null : d.kind === 'foot' ? d.section.id : null)
  const last = new Map<string, number>()
  display.forEach((d, i) => { const p = parentKey(d); if (p) last.set(p, i) })
  return display.map((d, i) => {
    if (d.kind !== 'row' && d.kind !== 'foot') return d
    const stem = d.kind === 'row' && (d.item.kind === 'group' || d.item.kind === 'item') && !d.item.collapsed && last.has(d.item.id)   // (items 3 · 4) a line's parts and sub-lines hang from its stem too
    const p = parentKey(d)
    if (!p) return stem ? { ...d, tree: { guides: [], branch: null, stem } } : d
    const chain = d.kind === 'row' ? ancestorIds(items, d.item.id) : [d.section.id, ...ancestorIds(items, d.section.id)]   // nearest first
    const depth = chain.length
    const guides: boolean[] = []
    for (let k = 1; k < depth; k++) guides.push((last.get(chain[depth - k]!) ?? -1) > i)
    return { ...d, tree: { guides, branch: last.get(p) === i ? 'elbow' : 'tee', stem } }
  })
}

/** Group the quote's lines the way "View by" asks: every top-level line (and a group's children with it) under its label. (Cut 8 — c3, Yash's
    INV-118) With a sort, the same rows in the view's order (lib/quotes/items-sort.ts): sections stay where they are, the lines between them
    sort among themselves, the buckets keep their order and every line keeps the number it prints with. */
export function buildDisplay(items: QuoteItem[], view: ItemsView, labels: string[], collapsedBuckets: Set<string>, sorted: { sort: ItemsSort; valueOf: (i: QuoteItem) => SortValue } | null = null): Display[] {
  const saved = displayIn(items, view, labels, collapsedBuckets)
  if (!sorted) return saved
  /* (Cut 9 2026-11-07 — v1-check's D2, 1.0's "sort by category") Under View by: Trade, Trade sorts the trades' own blocks; each block moves whole, with the numbers its lines print with */
  if (view === 'category' && sorted.sort.key === 'category') {
    const blocks = new Map<string, Display[]>()
    let cur: Display[] = []
    for (const d of saved) { if (d.kind === 'bucket') { cur = []; blocks.set(d.key, cur) } cur.push(d) }
    return sortBuckets([...blocks.keys()], sorted.sort.dir, UNLABELLED.category).flatMap((k) => blocks.get(k)!)
  }
  const viewItems = inSortedOrder(items, sorted.sort, sorted.valueOf)
  if (viewItems === items) return saved
  const number = new Map<string, string>()
  for (const d of saved) if (d.kind === 'row') number.set(d.item.id, d.number)
  const buckets = saved.flatMap((d) => (d.kind === 'bucket' ? [d.key] : []))
  const byId = new Map(items.map((i) => [i.id, i]))
  const real = (i: QuoteItem) => byId.get(i.id) ?? i   // the rows as they are — only their order is the view's
  return displayIn(viewItems, view, [...buckets, ...labels], collapsedBuckets).map((d): Display => (
    d.kind === 'row' ? { ...d, item: real(d.item), number: number.get(d.item.id) ?? d.number }
      : d.kind === 'foot' ? { ...d, section: real(d.section) }
      : d.kind === 'bucket' ? { ...d, lines: d.lines.map(real) } : d))
}
function displayIn(items: QuoteItem[], view: ItemsView, labels: string[], collapsedBuckets: Set<string>): Display[] {
  const flat = flattenItems(items)
  /* (items 3 · 4) a line folds its parts and sub-lines as a section folds its lines */
  const folded = new Set(items.filter((i) => i.collapsed && (i.kind === 'group' || items.some((c) => c.parentId === i.id))).map((i) => i.id))
  /* (REG-558) A folded section hides everything under it, sub-sections included; the numbers are the maths' (1 · 1.1 · 1.1.1, a
     "no number" line blank). */
  const hidden = descendantIds(items, folded)
  for (const id of folded) hidden.delete(id)
  if (view === 'none') {
    const num = numberItems(items)
    const rows = withFeet(flat.filter((i) => !hidden.has(i.id)).map((i): Display => ({ kind: 'row', item: i, number: num.get(i.id) ?? '', bucket: null })), items)
    /* (S44T — call C1, S44I) the sections priced after the contract stand last (flattenItems' order) under their divider */
    const at = rows.findIndex((d) => d.kind === 'row' && !d.item.parentId && !!d.item.pricedAfter)
    if (at >= 0) rows.splice(at, 0, { kind: 'divider', count: items.filter((i) => !i.parentId && i.pricedAfter).length })
    return rows
  }
  const field = view
  const labelOf = (i: QuoteItem): string => {
    let cur: QuoteItem | undefined = i
    while (cur) { const own = cur[field]; if (own) return own; cur = cur.parentId ? items.find((x) => x.id === cur!.parentId) : undefined }
    return UNLABELLED[field]
  }
  const top = flat.filter((i) => !i.parentId)
  const order: string[] = []
  for (const l of labels) if (!order.includes(l)) order.push(l)
  for (const i of top) { const l = labelOf(i); if (!order.includes(l)) order.push(l) }
  const un = UNLABELLED[field]
  if (order.includes(un)) { order.splice(order.indexOf(un), 1); order.push(un) }
  const out: Display[] = []
  order.forEach((label, bi) => {
    const rows = top.filter((i) => labelOf(i) === label)
    const lines: QuoteItem[] = []
    for (const r of rows) { if (r.kind === 'group') { const under = descendantIds(items, [r.id]); lines.push(...items.filter((c) => c.id !== r.id && under.has(c.id) && c.kind === 'item')) } else lines.push(r) }
    if (rows.length === 0 && !labels.includes(label)) return
    const bn = String(bi + 1)
    out.push({ kind: 'bucket', key: label, name: label, number: bn, ids: rows.map((r) => r.id), lines })
    if (collapsedBuckets.has(label)) return
    rows.forEach((r, ri) => {
      const rn = `${bn}.${ri + 1}`
      out.push({ kind: 'row', item: r, number: rn, bucket: label })
      if (r.kind !== 'group') { for (const c of flat.filter((x) => x.parentId === r.id)) if (!hidden.has(c.id)) out.push({ kind: 'row', item: c, number: '', bucket: label }); return }   // (items 3 · 4) a line's parts and sub-lines come with it
      // The section's own numbering under the bucket's: its lines and sub-sections in row order, a folded one hiding its rows.
      const inner = numberItems(items, r.id, `${rn}.`)
      for (const c of flat.filter((x) => x.id !== r.id && descendantIds(items, [r.id]).has(x.id))) if (!hidden.has(c.id)) out.push({ kind: 'row', item: c, number: inner.get(c.id) ?? '', bucket: label })
    })
  })
  return withFeet(out, items)
}

export function ItemsTable({
  items: rawItems, priceBook, priceBookSections, brandColors, view, density, columns, onReorder, details, labels, selected, collapsedBuckets, showFull, nextNumber, h, onDropRow, fresh,
  onSelectAll, onToggleBucket, onToggleAllBuckets, onCreate, onPickPriceBook, onPickSection, onViewPriceBook, onExport, addInputRef, addOpenTick, matchCount = 0, onMatch,
  query, only = null, onPasteBlock, clientColumns, onAddColumn, propertyType = null, commentCounts = {}, changes, onAddToBucket, onMoveBucket, onDropMany, sectionsFold = null, chainId = null,
  openLine = null, showCost, showMarkup, revision = null, tints,
  locked = false, costs = true, tradeVendors = {}, onTradeVendor, noPrice = null, sort = null, onSortedMove, onPasteRange,
}: {
  /** (Cut 8 — c3, Yash's INV-118) the Items sorted as a view (View by › Sort by ›) — the saved order untouched; null = the saved order */
  sort?: ItemsSort | null
  /** (c3) a drag pressed while sorted: nothing moves, the section says why */
  onSortedMove?: () => void
  /** (Cut 8 — c4, Yash's INV-122) a block pasted onto a selected range of its exact shape: each cell it writes (row, column, the pasted words)
      and the range's cells that row has none of (a section's figure, a built-up line's price) */
  onPasteRange?: (cells: { id: string; col: ColumnKey; text: string }[], gaps: { id: string; col: ColumnKey }[]) => void
  /** (the pending calls build 2026-11-03 — card c06) a confirmed or signed quote's lines read only: no feet, no Add Item box, no handles or adders */
  locked?: boolean
  /** (card v1x-book-cost) the viewer sees costs (Viewer.costs) — the Add Item list says each item's cost */
  costs?: boolean
  /** (card v1-contractor-per-category) the quote's vendor per trade, and the trade's row's pick */
  tradeVendors?: Record<string, string>
  onTradeVendor?: (trade: string, vendor: string | null) => void
  /** (UAT round 2026-11-01, wave A — item 5, row 570) The All · R1 · R2 chips' pick: only that revision's lines, each under its section. */
  revision?: number | null
  /** (UAT round 2026-11-01 — item 6a, row 502) the columns the studio tints, with the kit's Light or Band */
  tints?: ColumnTints
  /** (Quotes on the move — P-03 · P-07) The line to open now — an add press, the foot's Add item, ⋮ › Edit…: the phone's card opens its
   *  sheet, a tablet opens its pane (beside the cards, or the drawer over the grid). Once per `n`. */
  openLine?: OpenLine | null
  /** The quote's Cost and Markup columns are on (Dane UAT 12.08): the sheet and the pane show those boxes only then. Defaults to the
   *  visible columns — the tablet's grid keeps its own set, so the section says it outright. */
  showCost?: boolean
  showMarkup?: boolean
  /** (Dane UAT, Figma 1549:34 pt 1) View by › Category: the "+" on a bucket's row adds a line in that category. */
  onAddToBucket?: (key: string) => void
  /** (Dane UAT, Figma 1549:34 pt 4) View by › Category: a bucket dragged by its handle lands before another, or after one's lines. */
  onMoveBucket?: (key: string, anchorKey: string, where: 'before' | 'after') => void
  /** (REG-627, parity Q-30) Each line's comment count, by id. */
  commentCounts?: Record<string, number>
  /** (UX audit Q10) On a revision: the lines new or changed since the kept version. */
  changes?: LineChanges
  /** (REG-619, parity Q-27) The quote's property type — the Add Item popover's My Sections filter. */
  propertyType?: string | null
  /** The head's + opens the Column settings drawer (its catalogue is where a column is added). */
  onAddColumn?: () => void
  items: QuoteItem[]
  priceBook: PriceBookItem[]
  /** (REG-566) The studio's saved sections — the popover's "My Sections". */
  priceBookSections: PriceBookSection[]
  onPickSection: (id: string) => void
  /** (REG-556) The brand kit's colours by key, for the Highlight bar and swatches. */
  brandColors: Record<string, string>
  view: ItemsView
  density: ItemsDensity
  columns: ColumnKey[]
  /** (REG-497) The columns the quote's template prints for the client: an eye on their heads, "internal" on the others' tooltips. */
  clientColumns?: Set<string> | null
  /** A head dragged to a new place (REG-462): the visible keys in their new order. */
  onReorder: (keys: ColumnKey[]) => void
  details: ColumnSettings['details']
  labels: RowLabels
  selected: Set<string>
  collapsedBuckets: Set<string>
  showFull: Set<string>
  nextNumber: number
  h: Omit<RowHandlers, 'onDragPointerDown'>
  /** (REG-571) A row dropped by the pointer drag: where it goes (row-drag.ts). */
  onDropRow: (id: string, slot: DropSlot) => void
  /** (REG-573) Rows that just arrived — they pulse once. */
  fresh: Set<string>
  onSelectAll: (on: boolean) => void
  onToggleBucket: (key: string) => void
  onToggleAllBuckets: () => void
  onCreate: (name: string) => void
  onPickPriceBook: (id: string) => void
  onViewPriceBook: () => void
  /** (pending modules S12) how many lines match an item in My Items, and the review that matches them — the link shows only with a count */
  matchCount?: number
  onMatch?: () => void
  /** Export As → the house Export dialog (REG-478). */
  onExport: () => void
  addInputRef: React.RefObject<HTMLInputElement | null>
  /** Bumped by Create › From My Items: the popover opens without a keystroke. */
  addOpenTick: number
  /** Find (REG-477): only the rows whose name or description carry this text. */
  query: string
  /** (UAT round 2026-11-01, item 7) a check's Show lines: only these lines, under their sections — Find's own narrowing, by id */
  only?: Set<string> | null
  /** A block copied from a spreadsheet was pasted (REG-476): the text and the row it landed on. */
  onPasteBlock: (text: string, anchorId: string | null) => void
  /** (S44I, B4) Several ticked rows dropped together: every id (the pressed row first), and where. */
  onDropMany?: (ids: string[], slot: DropSlot) => void
  /** (S44I, B2) View by: None with sections — the head's one toggle folds every top section, or opens every section. */
  sectionsFold?: { anyOpen: boolean; onToggle: () => void } | null
  /** (S44I, B10) The line an add press just made, its name holding the caret (Enter adds another there). */
  chainId?: string | null
  /** (RBI2 — Yash's INV-120) the lines without a price — the cards say "Add a price" */
  noPrice?: ReadonlySet<string> | null
}) {
  const comingSoon = useComingSoon()
  /* (UAT round 2026-11-01 — item 3, REG-3911) the rows as the table shows them: each built-up line with its parts' sums (its cost, markup and unit
     price per unit for show, its total theirs) — the parts stay rows of their own under it */
  const items = useMemo(() => rollUp(rawItems), [rawItems])
  const cost = useItemsCost()   // (UAT round 2026-11-01 — item 6a) the internal figures' rates
  const grades = useItemsGrades()   // (UAT round 2026-11-01, wave C — item 1) two grades: the price columns and the Total split per grade
  /* (REG-597 · Quotes on the move — P-03 · P-07 · Q-03) ≤767 the lines are cards with a sheet each; a tablet held upright the cards with a pane
     beside them; a tablet held sideways the working grid with the rest of a line in a drawer; the desktop keeps the mocked grid. */
  const layout = useItemsLayout()
  const phone = layout === 'phone', cards = layout === 'cards', touchGrid = layout === 'grid', desk = layout === 'desktop'
  const autonumber = details.autonumber && !touchGrid   // the touch grid has no # column: the number rides in the Item cell
  /* (UAT round 2026-11-01 — item 6a, rows 498 · 574 · 609; the proposal's drawing) Two blocks: what the quote's template prints first, under "Your
     client sees", the Total ending it; then "Internal · never printed" on the light grey after a rule. What prints is the template's, so the split is
     always true; with no template known — and on the touch tablet's client-first grid — the table is one run as before, Total frozen right. */
  const split: Split | null = useMemo(() => (clientColumns && !touchGrid ? { client: columns.filter((c) => clientColumns.has(c) || c === 'optional'), internal: columns.filter((c) => !clientColumns.has(c) && c !== 'optional') } : null), [clientColumns, touchGrid, columns])   // (Cut 9) the Optional figure is the client's to read: its column stands in their block, its head says so while the template doesn't print it
  const blocks: Layout | undefined = useMemo(() => {
    const tintOf = (k: string) => { const t = tints?.[k as keyof ColumnTints]; return t ? brandColors[t] : undefined }
    if (!split && !tints) return undefined
    return { split, deco: (k) => ({ internal: !!split && (k === 'add' ? split.internal.length > 0 : k !== 'total' && !split.client.includes(k)), split: !!split && k !== 'add' && k !== 'total' && split.internal[0] === k, tint: k === 'add' ? undefined : tintOf(k) }) }
  }, [split, tints, brandColors])
  const ordered = useMemo(() => (split ? [...split.client, ...split.internal] : columns), [split, columns])   // (RBI2) held, so a range's columns read it in a memo
  /* (Cut 9 2026-11-07) the keyboard's and a range's columns, left to right — the Total now stands among them; the head's drag keeps `ordered` */
  const gridOrder = useMemo(() => (split ? [...split.client, TOTAL_COL, ...split.internal] : touchGrid ? columns : [...columns, TOTAL_COL]), [split, columns, touchGrid])
  const costOn = showCost ?? columns.includes('cost'), markupOn = showMarkup ?? columns.includes('markup')
  /* the line the pane holds (a tablet) — it closes with its line, and follows the next tap */
  const [paneId, setPaneId] = useState<string | null>(null)
  const [paneFocus, setPaneFocus] = useState(false)
  const paneItem = paneId ? items.find((i) => i.id === paneId) ?? null : null
  if (paneId && !paneItem) setPaneId(null)   // render-phase adjust: the line went
  const [seenOpen, setSeenOpen] = useState<number | null>(null)
  if (openLine && openLine.n !== seenOpen) { setSeenOpen(openLine.n); if (cards || touchGrid) { setPaneId(openLine.id); setPaneFocus(!!openLine.focusName) } }
  const openInPane = (it: QuoteItem) => { setPaneId(it.id); setPaneFocus(false) }
  const wrap = useRef<HTMLDivElement>(null)
  /* (P-07) the pane stands beside the cards only where the cards keep 320 (the section screen's 736 at 768); narrower — today's editor column
     at 768 is 646 — it is the house drawer over the list's right edge, non-modal, the cards still live beside it */
  const [wrapW, setWrapW] = useState(0)
  useEffect(() => {
    if (!cards) return
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setWrapW(Math.round(el.getBoundingClientRect().width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [cards])
  const inlinePane = cards && wrapW >= 736
  const scroller = useRef<HTMLDivElement>(null)
  const headBar = useRef<HTMLDivElement>(null)
  const sentinel = useRef<HTMLDivElement>(null)
  const headRef = useRef<HTMLDivElement>(null)
  const headStuck = useStuck(headBar, sentinel)   // (REG-570) the held head casts its rule + shadow
  const [more, setMore] = useState(true)
  const [scrolled, setScrolled] = useState(false)
  const stored = useColumnWidths(ITEMS_TABLE)   // the widths the user dragged (REG-427)
  const [fit, setFit] = useState<Partial<Record<ColumnKey | 'total', number>>>({})
  // The fit is measured in the cells' font: once the webfont has landed the measure runs again (first paint can be the fallback face).
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => { let on = true; document.fonts?.ready.then(() => { if (on) setFontsReady(true) }); return () => { on = false } }, [])
  // The frozen TOTAL's sideways shadow shows only while columns are still hidden under it (the frozen-column rule, mirrored);
  // the frozen ITEM block (≤1024) casts its own only once the table has been panned.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const update = () => { setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1); setScrolled(el.scrollLeft > 0) }
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update); ro.observe(el)
    return () => { el.removeEventListener('scroll', update); ro.disconnect() }
  }, [items.length, columns.length])
  /* (REG-570) The head bar and the body scroll sideways as one: each follows the other's scrollLeft. A value one side set on the other
     comes back as that side's own scroll event a frame later — that echo is recognised and dropped, otherwise it would write a stale
     offset back into a body that is mid-way through a smooth pan and stop it. */
  useEffect(() => {
    const body = scroller.current, head = headBar.current
    if (!body || !head) return
    let setHead = -1, setBody = -1
    const fromBody = () => {
      if (body.scrollLeft === setBody) { setBody = -1; return }
      if (head.scrollLeft !== body.scrollLeft) { setHead = body.scrollLeft; head.scrollLeft = body.scrollLeft }
    }
    const fromHead = () => {
      if (head.scrollLeft === setHead) { setHead = -1; return }
      if (body.scrollLeft !== head.scrollLeft) { setBody = head.scrollLeft; body.scrollLeft = head.scrollLeft }
    }
    body.addEventListener('scroll', fromBody, { passive: true }); head.addEventListener('scroll', fromHead, { passive: true })
    fromBody()
    return () => { body.removeEventListener('scroll', fromBody); head.removeEventListener('scroll', fromHead) }
  }, [])

  const viewLabels = useMemo(() => (view === 'room' ? labels.rooms : view === 'category' ? labels.categories : view === 'section' ? labels.sections : []), [view, labels])
  /* (Cut 8 — c3, Yash's INV-118) The sort as a view. While the focus is in the table the values it sorted by are HELD — a line being typed
     into never moves under the caret, Enter walks down the column it shows, a pasted or filled block stays where it was written; a line that
     arrives meanwhile (an add press) takes its place by the value it arrived with. Once the focus leaves the table the order catches up. */
  const sortSig = sort ? `${sort.key}:${sort.dir}` : ''
  const [held, setHeld] = useState<{ sig: string; values: Map<string, SortValue> } | null>(null)
  if (held && held.sig !== sortSig) setHeld(null)   // render-phase adjust: a hold made for another sort
  else if (held && sort && items.some((i) => !held.values.has(i.id))) {   // …a line it doesn't know yet joins at the value it has now
    const values = new Map(held.values)
    for (const i of items) if (!values.has(i.id)) values.set(i.id, sortValueOf(sort.key, i, items))
    setHeld({ sig: held.sig, values })
  }
  const sorted = useMemo(() => {
    if (!sort) return null
    const hold = held && held.sig === sortSig ? held.values : null
    return { sort, valueOf: (i: QuoteItem) => (hold?.has(i.id) ? hold.get(i.id)! : sortValueOf(sort.key, i, items)) }
  }, [sort, sortSig, held, items])
  /* (Cut 8 — c4) a pasted range's own box is written too: it lets go of the words it held and takes the pasted value — a blur and a focus a
     frame later, through which the range (and a sort's held order) stay */
  const reseat = useRef(false)
  const holdSort = () => { if (sort && !held) setHeld({ sig: sortSig, values: new Map(items.map((i) => [i.id, sortValueOf(sort.key, i, items)])) }) }
  const releaseSort = (e: FocusEvent<HTMLDivElement>) => { const to = e.relatedTarget; if (held && !reseat.current && !(to instanceof Node && e.currentTarget.contains(to))) setHeld(null) }
  const display = useMemo(() => buildDisplay(items, view, viewLabels, collapsedBuckets, sorted), [items, view, viewLabels, collapsedBuckets, sorted])
  /* The fit is measured over EVERY line — groups unfolded, no bucket collapsed — so folding anything never changes a column's
     width (owner 2026-09-16: "expanded and collapsed width looks different because of this there is jerk", REG-447). */
  const fullDisplay = useMemo(() => buildDisplay(items.map((i) => (i.kind === 'group' && i.collapsed ? { ...i, collapsed: false } : i)), view, viewLabels, new Set()), [items, view, viewLabels])
  /* Find (REG-477): the rows whose name or description carry the text, each under its group (the band its number needs) and its bucket. */
  const q = query.trim().toLowerCase()
  const foundQ = useMemo(() => {
    if (only) {   // (item 7) the lines a check found, each under every section above it
      const byId = new Map(items.map((i) => [i.id, i]))
      const keep = new Set<string>()
      for (const id of only) { let cur = byId.get(id); const seen = new Set<string>(); while (cur && !seen.has(cur.id)) { keep.add(cur.id); seen.add(cur.id); cur = cur.parentId ? byId.get(cur.parentId) : undefined } }
      return keep
    }
    if (!q) return null
    const hit = (i: QuoteItem) => i.name.toLowerCase().includes(q) || (i.description ?? '').toLowerCase().includes(q)
    const keep = new Set<string>()
    for (const i of items) if (hit(i)) { keep.add(i.id); if (i.parentId) keep.add(i.parentId); if (isUnderLine(items, i)) { const up = items.find((x) => x.id === i.parentId)?.parentId; if (up) keep.add(up) } }   // (items 3 · 4) a part or a sub-line, under its line and that line's section
    return keep
  }, [items, q, only])
  /* (UAT round 2026-11-01, wave A — item 5, row 570) one revision's lines, under their sections — Find narrows them further, as it narrows the
     table; the sections keep their full sums and say how many of their lines show */
  const revKeep = useMemo(() => (revision ? linesOfRevision(changes, revision, items) : null), [changes, revision, items])
  const found = useMemo(() => (foundQ && revKeep ? new Set([...foundQ].filter((id) => revKeep.has(id))) : foundQ ?? revKeep), [foundQ, revKeep])
  const revGrid = useMemo<RevisionGrid>(() => {
    const shownOf = revKeep ? new Map<string, number>() : null
    const lineIds = new Set(items.filter((i) => i.kind === 'item').map((i) => i.id))
    if (shownOf && found) for (const g of items) if (g.kind === 'group') shownOf.set(g.id, [...descendantIds(items, [g.id])].filter((id) => lineIds.has(id) && found.has(id)).length)
    return { changes: changes ?? null, filter: revision, shownOf, column: !!changes?.revision && !touchGrid }
  }, [changes, revision, revKeep, found, items, touchGrid])
  const shown = useMemo(() => {
    if (!found) return withTree(locked ? display.filter((d) => d.kind !== 'foot') : display, items)   // (card c06) a locked quote's sections have no adds at their end
    /* while Find is on there are no feet and no divider — only what matches, under its section and its bucket */
    const buckets = new Set(display.flatMap((d) => (d.kind === 'row' && found.has(d.item.id) ? [d.bucket] : [])))
    return withTree(display.filter((d) => (d.kind === 'row' ? found.has(d.item.id) : d.kind === 'bucket' ? buckets.has(d.key) : false)), items)
  }, [display, found, items, locked])
  /* (sweep S1) while Find is on, the Sum row adds up what it shows — never every line beside two rows · (wave B landing, REG-4038) a built-up line
     is summed as ALL its parts make it, whichever of them Find, Show lines or "Used by" kept: rolled up first, the parts then left out */
  const foundRows = useMemo(() => (found ? rollUp(items).filter((i) => found.has(i.id) && !isPart(i)) : items), [items, found])
  const sums = useMemo(() => sumLines(foundRows), [foundRows])
  const unitTally = useMemo(() => unitSums(countedLines(foundRows)), [foundRows])   // (the pending calls build 2026-11-03 — card c02-r182)
  /* (wave C — item 1) the same lines summed in the second grade */
  const sums2 = useMemo(() => { if (!grades.offer) return null; const ids = new Set(foundRows.map((r) => r.id)); return sumLines(grades.all2.filter((l) => ids.has(l.id))) }, [grades, foundRows])
  const inner2 = useMemo(() => { if (!grades.offer) return undefined; const ids = new Set(foundRows.map((r) => r.id)); return sumInternal(marginLines(grades.all2).filter((l) => ids.has(l.id)), cost.gstRate, cost.vendorGst, grades.all2) }, [grades, foundRows, cost.gstRate, cost.vendorGst])
  /* (UAT round 2026-11-01 — item 6a) the internal figures' sums over the lines the Sum row adds up (the counted ones) · (item 3) a built-up line's
     from its parts, as its section's (`groupInternal`) */
  const innerSums = useMemo(() => sumInternal(marginLines(foundRows), cost.gstRate, cost.vendorGst, items), [foundRows, items, cost.gstRate, cost.vendorGst])   // (Cut 9 — 1.0's 2678f344e) the no-charge lines' cost too, as the totals' margin counts it
  /* (wave E, desktop-6) "priced" means a line with a price: a counted line still at S$0 (a finish the Price book couldn't price, a floor
     waiting for its measured quantity) is counted but not priced — the row said "2 priced items" over a S$0.00 total. */
  const priced = useMemo(() => { const lines = countedLines(foundRows); return { n: lines.filter((l) => lineTotalMinor(l) !== 0).length, of: lines.length } }, [foundRows])
  /* (the wave B landing, REG-4040) The frozen blocks of a row — # · Item on the left, the Total (or the ⋮ alone when the table splits what the
     client sees from the internal block, wave A item 6) on the right — sit over whatever column scrolls under them. A cell brought into view by
     a press, a focus or the keys stops clear of both: the scroller's scroll-padding is their width (none where nothing is frozen, a phone),
     and a box keeps its cell's padding as scroll-margin (the stylesheet) — so a run's fill corner is never under the ⋮, whichever column
     sits next to it, and a box is never typed into under the Item. Measured again when the card's width moves the fluid Item column. */
  const fitFrozen = useCallback(() => {
    const s = scroller.current, itemCls = styles.colItem, totalCls = styles.colTotal
    if (!s || !itemCls || !totalCls) return
    const row = s.querySelector<HTMLElement>('[role="row"][data-item-id]')
    const item = row?.querySelector<HTMLElement>(`.${CSS.escape(itemCls)}`) ?? null, end = row?.querySelector<HTMLElement>(`.${CSS.escape(totalCls)}`) ?? null
    const stuck = (el: HTMLElement | null): el is HTMLElement => !!el && getComputedStyle(el).position === 'sticky'
    const left = stuck(item) ? `${Math.max(0, Math.round(item.getBoundingClientRect().right - s.getBoundingClientRect().left))}px` : ''
    const right = stuck(end) ? `${end.offsetWidth}px` : ''
    if (s.style.scrollPaddingLeft !== left) s.style.scrollPaddingLeft = left
    if (s.style.scrollPaddingRight !== right) s.style.scrollPaddingRight = right
  }, [])
  useLayoutEffect(() => { fitFrozen() })
  useEffect(() => {
    const s = scroller.current
    if (!s || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => fitFrozen())
    ro.observe(s)
    return () => ro.disconnect()
  }, [fitFrozen])
  // Content-fit, measured after layout in the cells' own fonts (the head's caption, the body's 14/400) — see columnTexts.
  useLayoutEffect(() => {
    const head = headRef.current
    if (!head || touchGrid) return   // (P-07) the touch grid lays its five columns out by the stylesheet, the Item column fluid — nothing to fit
    const headCell = head.querySelector<HTMLElement>('[role="columnheader"]:last-child')
    const bodyCell = scroller.current?.querySelector<HTMLElement>('[role="row"][data-item-id] [role="cell"]') ?? null
    const fontOf = (el: HTMLElement | null, fallback: string) => { if (!el) return fallback; const cs = getComputedStyle(el); return `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}` }
    const headFont = fontOf(headCell, '500 12px Inter'), bodyFont = fontOf(bodyCell, '400 14px Inter')
    const next: Partial<Record<ColumnKey | 'total', number>> = {}
    for (const c of columns) {
      let w = measure(COLUMN_LABEL[c].toUpperCase(), headFont)
      for (const [text, extra] of columnTexts(c, fullDisplay, items, cost.gstRate, cost.vendorGst, tradeVendors)) w = Math.max(w, measure(text, bodyFont) + extra)
      w = Math.max(w, measure(sumText(c, sums, innerSums), bodyFont))   // the sum row's figure (REG-477)
      if (c === 'unit' && unitTally.mixed) w = Math.max(w, measure('Mixed units', bodyFont))   // (card c02-r182)
      next[c] = Math.max(MIN_COL, Math.ceil(w) + 36)   // the cell's 32 of padding + the input's 2 of border + 2 of slack (the box rounds up past the canvas measure)
    }
    /* (UAT round 2026-11-01 — item 6a) split: the Total is a column of the client's block — as wide as its widest amount or its head */
    if (split) {
      let w = measure('TOTAL', headFont)
      for (const d of fullDisplay) if (d.kind === 'row') w = Math.max(w, measure(money2(d.item.kind === 'group' ? groupTotals(items, d.item.id).totalMinor : lineTotalMinor(d.item)), bodyFont))
      w = Math.max(w, measure(money2(sums.totalMinor), bodyFont))
      next.total = Math.max(MIN_COL, Math.ceil(w) + 36)
    }
    const keys = Object.keys(next) as (ColumnKey | 'total')[]
    setFit((cur) => (keys.every((c) => cur[c] === next[c]) && Object.keys(cur).length === keys.length ? cur : next))
  }, [columns, fullDisplay, items, sums, innerSums, fontsReady, touchGrid, split, cost.gstRate, cost.vendorGst, tradeVendors, unitTally])
  // What every row lays its cells to: the user's width, else the fit, else the stylesheet's mocked width (item-row.tsx COL_CLASS).
  const colW: ColWidths = useMemo(() => {
    const w: ColWidths = {}
    if (touchGrid) return w   // (P-07) the stylesheet's tight widths; a dragged desktop width never reaches the tablet
    for (const c of columns) { const px = stored[c] ?? fit[c]; if (px) w[c] = px }
    if (stored.item) w.item = stored.item
    if (split) { const px = stored.total ?? fit.total; if (px) w.total = px }   // (item 6a)
    return w
  }, [columns, stored, fit, touchGrid, split])
  const itemStyle: CSSProperties | undefined = colW.item ? { width: colW.item } : undefined
  const groups = items.filter((i) => i.kind === 'group')
  const D = useColumnDrag(ordered.map((key) => ({ key, pinned: split ? split.internal.includes(key) : undefined })), (keys) => onReorder(keys as ColumnKey[]))   /* drag a head to reorder (REG-462); the frozen blocks and Total are not in the list · (item 6a) a head moves inside its own block */
  const allIds = items.map((i) => i.id)
  const allOn = allIds.length > 0 && allIds.every((id) => selected.has(id))
  /* (REG-571) The pointer drag over the rows as shown — what the slot rules need per row, refreshed after every render. */
  const dragRows = useRef<DragRow[]>([])
  /* (Dane UAT, Figma 1549:34 pts 3 · 4) View by › Category takes its bucket rows into the drag: a line may land in another category, and a
     bucket moves with its lines. Room and Section label keep a line in its own bucket, as before. */
  const byCategory = view === 'category'
  /* (S44T — call C1, S44I) the rows that belong to a section priced after the contract */
  const afterIds = useMemo(() => afterContractIds(items), [items])
  useEffect(() => {
    dragRows.current = shown.flatMap((d): DragRow[] => (d.kind === 'row' ? [{ id: d.item.id, parentId: d.item.parentId ?? null, kind: d.item.kind === 'group' ? 'group' as const : 'item' as const, bucket: d.bucket, open: d.item.kind === 'group' && !d.item.collapsed, hasSubs: d.item.kind === 'group' && items.some((x) => x.parentId === d.item.id && x.kind === 'group'), after: afterIds.has(d.item.id), ...(isUnderLine(items, d.item) ? { under: true } : {}) }]   // (items 3 · 4)
      : d.kind === 'foot' ? [{ id: `foot:${d.section.id}`, parentId: d.section.id, kind: 'foot' as const, bucket: d.bucket, open: false, hasSubs: false, after: afterIds.has(d.section.id), ...(d.parts ? { under: true } : {}) }]   // (S44I, B4) a drop on a foot = the end of its section · (item 3) a parts' foot = the end of its line's parts
      : d.kind === 'bucket' && byCategory ? [{ id: `bucket:${d.key}`, parentId: null, kind: 'bucket' as const, bucket: d.key, open: !collapsedBuckets.has(d.key), hasSubs: false, fixed: d.key === UNLABELLED.category }] : []))
  })
  const R = useRowDrag({ root: wrap, rowsRef: dragRows, crossBucket: byCategory, onDrop: (id, slot, carriedIds) => {
    if (id.startsWith('bucket:')) { if (slot.anchorId?.startsWith('bucket:')) onMoveBucket?.(id.slice(7), slot.anchorId.slice(7), slot.where === 'after' ? 'after' : 'before'); return }
    if (carriedIds.length && onDropMany) { onDropMany([id, ...carriedIds], slot); return }
    onDropRow(id, slot)
  } })
  const lastTouched = useRef<string | null>(null)
  const rowH: RowHandlers = {
    ...h,
    /* Shift-click selects the run between the last row touched and this one over the rows as shown (a folded group's children
       are not in it); it only ever adds, so a run across a partly-ticked list fills the gaps (REG-475, the Tasks table's rule). */
    onSelect: (id, on, range) => {
      const ids = shown.flatMap((d) => (d.kind === 'row' ? [d.item.id] : []))
      const a = lastTouched.current ? ids.indexOf(lastTouched.current) : -1, b = ids.indexOf(id)
      if (range && a >= 0 && b >= 0) h.onSelectRun(ids.slice(Math.min(a, b), Math.max(a, b) + 1)); else h.onSelect(id, on)
      lastTouched.current = id
    },
    /* (S44I, B4 — the team's sections prototype) a ticked row drags every ticked row with it (View by: None; one write, one ⌘Z) */
    onDragPointerDown: (id, e) => {
      if (sort) { e.preventDefault(); onSortedMove?.(); return }   // (Cut 8 — c3) the saved order is what a drag moves: "Clear the sort to reorder"
      R.start(id, e, view === 'none' && !found && selected.has(id) && selected.size > 1 ? [...selected].filter((x) => x !== id) : [])
    },
    /* (P-07) the touch grid: a tap on a line's Total (or ⋮ › Edit…) opens the rest of it in the drawer */
    onOpenLine: touchGrid ? openInPane : undefined,
    /* (RBI2 — Yash's INV-112, REG-5180) the desk: ⋮ › Edit all details opens the same drawer — never Enter, which walks the column (REG-475) */
    onEditAll: desk ? openInPane : undefined,
    /* (RBI2 — Yash's INV-122) a range's fill: several columns' fills, one Undo step */
    onFillMany: h.onFillMany,
  }
  const bucketNames = display.flatMap((d) => (d.kind === 'bucket' ? [d.key] : []))
  const foldedAll = view !== 'none' ? bucketNames.length > 0 && bucketNames.every((k) => collapsedBuckets.has(k)) : !!sectionsFold && !sectionsFold.anyOpen

  /* Drag-fill (REG-477): from the handle's press to the pointer's release the rows under the pointer join the range; on release the
     source cell's value goes into every row in it (the section applies it under one snapshot). A group joins only for a label column. */
  const fillRows = useMemo(() => {
    const lines = shown.flatMap((d) => (d.kind === 'row' && (d.item.kind === 'item' || isPart(d.item)) ? [d.item.id] : []))   // (item 3) a part takes a fill as a line does
    const all = shown.flatMap((d) => (d.kind === 'row' ? [d.item.id] : []))
    return (col: string) => (col === 'room' || col === 'category' || col === 'section' ? all : lines)
  }, [shown])
  /* (S45C — S43D's NB-07 (c); as recommended — his ask 2026-10-17) A RUN: cells selected down one column — Shift+click a cell of the column
     the focus is in, or Shift+↓ / Shift+↑ from it (Excel's own two ways). The run wears the selected tint; its corner square sits on its last
     cell, and dragging it continues the run's series (numbers by their step, anything else in turn — lib/quotes/fill-series.ts); one cell
     still copies. ⌘D fills the run's first cell into the rest, as Excel's Ctrl+D does. Any other press, key or a move out of the table lets
     the run go. The phone's cards keep their own way (no run there).
     (RBI2 — Yash's INV-122, REG-5195…5199) A RANGE across columns: Shift+click a cell in another column, or Shift+← / Shift+→ from a box at its
     edge, grows the run sideways into a rectangle — every cell in it wears the run's tint and hairline, its corner square sits on its last cell
     (the bottom row's, in the last column). ⌘C copies it as a sheet's rows (toTsv: "6 cells copied — paste them into a sheet"); ⌘D fills each
     column's first cell down; the corner square continues each column's series below or above it. Esc lets the range go first — a second Esc is
     the cell's own (REG-2599). Mouse and keyboard only; touch keeps hold to select. A one-column run works as it did. */
  const [run, setRun] = useState<{ col: ColumnKey; anchor: string; end: string; /** (RBI2) the range's other column; none = the run's own */ endCol?: ColumnKey } | null>(null)
  const allRowIds = useMemo(() => shown.flatMap((d) => (d.kind === 'row' ? [d.item.id] : [])), [shown])
  /* the range's columns, as the table shows them (a column between two picked ones is in it) */
  const runColList = useMemo(() => {
    if (!run) return [] as ColumnKey[]
    const a = gridOrder.indexOf(run.col), b = gridOrder.indexOf(run.endCol ?? run.col)
    return a < 0 || b < 0 ? [run.col] : gridOrder.slice(Math.min(a, b), Math.max(a, b) + 1)
  }, [run, gridOrder])
  /* each column's cells in the range — the rows between its two ends that have the cell (a section only its labels: fillRows' rule) */
  const runByCol = useMemo(() => {
    const m = new Map<ColumnKey, string[]>()
    if (!run) return m
    const a = allRowIds.indexOf(run.anchor), b = allRowIds.indexOf(run.end)
    if (a < 0 || b < 0) return m
    const rows = new Set(allRowIds.slice(Math.min(a, b), Math.max(a, b) + 1))
    for (const c of runColList) m.set(c, fillRows(c).filter((id) => rows.has(id)))
    return m
  }, [run, allRowIds, runColList, fillRows])
  const runCells = useMemo(() => [...runByCol.values()].reduce((n, l) => n + l.length, 0), [runByCol])
  const wideRun = runColList.length > 1 && runCells >= 2
  /** a one-column run's cells, top to bottom (today's); none while the range spans columns or holds one cell */
  const runIds = useMemo(() => (!run || runColList.length > 1 || runCells < 2 ? [] as string[] : runByCol.get(run.col) ?? []), [run, runColList, runCells, runByCol])
  const runLast = runIds[runIds.length - 1] ?? null
  /* (RBI2) the range's last cell — its corner square — and the columns of it each row holds */
  const cornerCol = runCells >= 2 ? [...runColList].reverse().find((c) => (runByCol.get(c) ?? []).length > 0) ?? null : null
  const cornerIds = cornerCol ? runByCol.get(cornerCol) ?? [] : []
  const runCorner = cornerCol && cornerIds.length ? { col: cornerCol, id: cornerIds[cornerIds.length - 1]! } : null
  const runOfRow = useMemo(() => {
    const m = new Map<string, Set<ColumnKey>>()
    if (runCells < 2) return m
    for (const [c, ids] of runByCol) for (const id of ids) { const x = m.get(id) ?? new Set<ColumnKey>(); x.add(c); m.set(id, x) }
    return m
  }, [runCells, runByCol])
  const [fill, setFill] = useState<FillState | null>(null)
  const rectReach = (f: FillState | null) => reachOfRange(f, allRowIds, fillRows)
  const fillIds = useMemo(() => {
    if (!fill || !fill.to || fill.to === fill.from) return new Set<string>()
    if (fill.rect) { const r = reachOfRange(fill, allRowIds, fillRows); return new Set([...r.values()].flatMap((x) => [...x.below, ...x.above])) }
    const ids = fillRows(fill.col)
    const b = ids.indexOf(fill.to)
    if (b < 0) return new Set<string>()
    if (fill.run && fill.run.length >= 2) {   // (S45C) from a run: the rows past it, below or above — never the run itself
      const top = ids.indexOf(fill.run[0]!), bottom = ids.indexOf(fill.run[fill.run.length - 1]!)
      if (top < 0 || bottom < 0) return new Set<string>()
      return new Set(b > bottom ? ids.slice(bottom + 1, b + 1) : b < top ? ids.slice(b, top) : [])
    }
    const a = ids.indexOf(fill.from)
    if (a < 0) return new Set<string>()
    return new Set(ids.slice(Math.min(a, b), Math.max(a, b) + 1).filter((id) => id !== fill.from))
  }, [fill, fillRows, allRowIds])
  /* (RBI2) the columns a range's fill marks on each row it reaches */
  const fillColsOf = useMemo(() => {
    const m = new Map<string, Set<ColumnKey>>()
    if (!fill?.rect) return m
    for (const [c, r] of reachOfRange(fill, allRowIds, fillRows)) for (const id of [...r.below, ...r.above]) { const x = m.get(id) ?? new Set<ColumnKey>(); x.add(c); m.set(id, x) }
    return m
  }, [fill, allRowIds, fillRows])
  const fillRef = useRef({ fill, fillIds, h, fillRows, rectReach })
  useEffect(() => { fillRef.current = { fill, fillIds, h, fillRows, rectReach } })
  const filling = fill !== null
  useEffect(() => {
    if (!filling) return
    const prev = document.body.style.userSelect
    document.body.style.userSelect = 'none'
    const move = (e: PointerEvent) => {
      const row = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[role="row"][data-item-id]')
      const id = row?.dataset.itemId
      if (id) setFill((f) => (f && f.to !== id ? { ...f, to: id } : f))
    }
    const up = () => {
      const { fill: f, fillIds: ids, h: handlers, fillRows: rowsOf, rectReach: reachOf } = fillRef.current
      if (f?.rect && ids.size && handlers.onFillMany) {
        /* (RBI2) a range's fill: each column continues its own cells' series (one cell copies), one Undo step */
        const fills = [...reachOf(f)].flatMap(([c, r]) => {
          const list = f.rect!.get(c) ?? [], reached = [...r.below, ...r.above]
          if (!list.length || !reached.length) return []
          return [list.length >= 2 ? { col: c, sourceId: list[0]!, targetIds: reached, series: { run: list, below: r.below, above: r.above } } : { col: c, sourceId: list[0]!, targetIds: reached }]
        })
        if (fills.length) handlers.onFillMany(fills)
        setRun(null)
      } else if (f && ids.size && f.run && f.run.length >= 2) {
        /* (S45C) a run's series: the rows reached below it top-down, above it nearest first — in the order the table shows them */
        const order = rowsOf(f.col), top = order.indexOf(f.run[0]!)
        const reached = order.filter((id) => ids.has(id))
        handlers.onFill(f.col, f.from, reached, { run: f.run, below: reached.filter((id) => order.indexOf(id) > top), above: reached.filter((id) => order.indexOf(id) < top).reverse() })
        setRun(null)
      } else if (f && ids.size) handlers.onFill(f.col, f.from, [...ids])
      setFill(null)
    }
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up)
    return () => { document.body.style.userSelect = prev; document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up) }
  }, [filling])
  /* (S45C) the corner square of a run's last cell drags the run's series; any other square copies its own cell, as before · (RBI2) a range's
     corner square drags every column's */
  const startFill = (col: ColumnKey, id: string) => {
    if (wideRun && runCorner && runCorner.col === col && runCorner.id === id) { setFill({ col, from: id, to: null, rect: new Map(runByCol) }); return }
    setFill({ col, from: id, to: null, ...(run && run.col === col && runLast === id && runIds.length >= 2 ? { run: runIds } : {}) })
  }
  /** The fillable cell (a cell with its corner square) a box or a press sits in: its row and column — none outside the table's rows. */
  const cellAt = (el: Element | null): { id: string; col: ColumnKey } | null => {
    const cell = el?.closest<HTMLElement>('[role="row"][data-item-id] [data-col]')
    const col = cell?.dataset.col as ColumnKey | undefined
    const id = cell ? rowOf(cell)?.dataset.itemId : undefined
    return cell && col && id && cell.querySelector('[data-fill-handle]') && wrap.current?.contains(cell) ? { id, col } : null
  }
  /* (S45C) Shift+click: a cell of the column the focus is in (or the run is in) becomes the run's other end; the focus stays where it was.
     (RBI2) A cell in another column makes the run a range across the columns between. */
  const swallowClick = useRef(false)
  const onRunPress = (e: MouseEvent<HTMLDivElement>) => {
    const t = e.target instanceof Element ? e.target : null
    if (e.button !== 0 || !e.shiftKey || !t || t.closest('[data-fill-handle]')) return
    const hit = cellAt(t)
    if (!hit) return
    const focus = document.activeElement
    const from = run ? { id: run.anchor, col: run.col } : focus instanceof HTMLElement && focus.hasAttribute('data-edit') ? cellAt(focus) : null
    if (!from) return
    e.preventDefault()
    swallowClick.current = true
    setRun(from.id === hit.id && from.col === hit.col ? null : { col: from.col, anchor: from.id, end: hit.id, ...(hit.col !== from.col ? { endCol: hit.col } : {}) })
  }
  const onRunClick = (e: MouseEvent<HTMLDivElement>) => { if (!swallowClick.current) return; swallowClick.current = false; e.preventDefault(); e.stopPropagation() }
  /* (S45C) the run lets go on a press anywhere else (Shift held keeps it; its corner square uses it) and when the focus leaves the table */
  const hasRun = runCells >= 2
  useEffect(() => {
    if (!hasRun) return
    const w = wrap.current
    const down = (e: PointerEvent) => { const t = e.target instanceof Element ? e.target : null; if (e.shiftKey || t?.closest('[data-fill-handle]')) return; setRun(null) }
    const out = (e: globalThis.FocusEvent) => { if (reseat.current) return; const to = e.relatedTarget; if (!(to instanceof Node) || !w?.contains(to)) setRun(null) }   // (Cut 8 — c4) a paste re-seating its box keeps the range
    document.addEventListener('pointerdown', down, true)
    w?.addEventListener('focusout', out)
    return () => { document.removeEventListener('pointerdown', down, true); w?.removeEventListener('focusout', out) }
  }, [hasRun])
  const reveal = (id: string, col: ColumnKey) => requestAnimationFrame(() => wrap.current?.querySelector<HTMLElement>(`[role="row"][data-item-id="${CSS.escape(id)}"] [data-col="${col}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
  /** (S45C) Shift+↓ / Shift+↑ from a box: the run grows (or shrinks) by one cell that way, and the cell it reaches scrolls into view. (RBI2) A range
      steps over the rows that hold a cell in any of its columns. */
  const stepRun = (t: HTMLElement, dir: 1 | -1): boolean => {
    const here = cellAt(t)
    if (!here) return false
    const same = !!run && runCells > 0 && runColList.includes(here.col)
    const cols = same ? runColList : [here.col]
    const lists = cols.map((c) => new Set(fillRows(c)))
    const ids = allRowIds.filter((id) => lists.some((l) => l.has(id)))
    const anchor = same ? run.anchor : here.id, end = same ? run.end : here.id
    const next = ids[ids.indexOf(end) + dir]
    if (!next) return true
    const col = same ? run.col : here.col, endCol = same ? run.endCol : undefined
    setRun(next === anchor && !endCol ? null : { col, anchor, end: next, ...(endCol ? { endCol } : {}) })
    reveal(next, endCol ?? col)
    return true
  }
  /** (RBI2 — Yash's INV-122) Shift+← / Shift+→ from a box at its edge (or a picker): the range takes the next column that way — the next with a
      cell to fill in the range's last row. False when there is none (the key is the box's own). */
  const stepRunSide = (t: HTMLElement, dir: 1 | -1): boolean => {
    const here = cellAt(t)
    if (!here) return false
    const same = !!run && runCells > 0 && runColList.includes(here.col)
    const anchor = same ? run.anchor : here.id, end = same ? run.end : here.id
    const col = same ? run.col : here.col
    const from = same ? run.endCol ?? run.col : here.col
    const row = wrap.current?.querySelector<HTMLElement>(`[role="row"][data-item-id="${CSS.escape(end)}"]`)
    for (let k = gridOrder.indexOf(from) + dir; k >= 0 && k < gridOrder.length; k += dir) {
      const c = gridOrder[k]!
      if (!row?.querySelector(`[data-col="${c}"] [data-fill-handle]`)) continue
      setRun(c === col && anchor === end ? null : { col, anchor, end, ...(c !== col ? { endCol: c } : {}) })
      reveal(end, c)
      return true
    }
    return false
  }
  /** (RBI2) A range's cells as a sheet's rows: each row it holds, each of its columns — a value as the cell shows it, empty where the row has none. */
  const rangeRows = (): SheetCell[][] => {
    const byId = new Map(items.map((i) => [i.id, i]))
    const sets = runColList.map((c) => new Set(runByCol.get(c) ?? []))
    return allRowIds.filter((id) => sets.some((x) => x.has(id))).map((id) => runColList.map((c, k) => { const i = byId.get(id); return i && sets[k]!.has(id) ? rangeValue(c, i, items, cost.gstRate, cost.vendorGst) : '' }))
  }
  const copyRange = () => {
    const n = runCells
    void copyText(toTsv(rangeRows())).then(() => h.onNote(`${n} ${n === 1 ? 'cell' : 'cells'} copied — paste them into a sheet`), () => h.onNote('Couldn’t copy the cells — please try again'))
  }
  /** (RBI2) ⌘D on a range across columns: each column's first cell into the rest of it, one Undo step. */
  const fillRangeDown = () => {
    const fills = runColList.flatMap((c) => { const l = runByCol.get(c) ?? []; return l.length >= 2 ? [{ col: c, sourceId: l[0]!, targetIds: l.slice(1) }] : [] })
    if (fills.length && h.onFillMany) h.onFillMany(fills)
  }

  /* Paste (REG-476): a block from a spreadsheet — tabs between cells, a line per row — goes to the mapping dialog instead of one box;
     the Add Item field also takes a plain list of names. A single value pastes into its box as ever. */
  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    const text = e.clipboardData.getData('text/plain')
    const t = e.target instanceof HTMLElement ? e.target : null
    /* (Cut 8 — c4, Yash's INV-122; the audit's C4 — REG-476 kept for every other block) A block pasted onto a selected range of EXACTLY its
       shape — as many rows as the range holds rows, as many columns as it spans — writes in place, cell for cell; the section skips what a row
       can't take and says so, one Undo step. Any other block opens Paste lines as before; one value pastes into its box. The range stays. */
    if (hasRun && onPasteRange && text) {
      const block = parseBlock(text)
      const sets = runColList.map((c) => new Set(runByCol.get(c) ?? []))
      const rows = allRowIds.filter((id) => sets.some((x) => x.has(id)))
      if (block.length === rows.length && (block[0]?.length ?? 0) === runColList.length) {
        e.preventDefault()
        const cells: { id: string; col: ColumnKey; text: string }[] = [], gaps: { id: string; col: ColumnKey }[] = []
        rows.forEach((id, r) => runColList.forEach((c, k) => { if (sets[k]!.has(id)) cells.push({ id, col: c, text: block[r]![k] ?? '' }); else gaps.push({ id, col: c }) }))
        onPasteRange(cells, gaps)
        if (t?.hasAttribute('data-edit')) { reseat.current = true; t.blur(); requestAnimationFrame(() => requestAnimationFrame(() => { t.focus({ preventScroll: true }); if (t instanceof HTMLInputElement) t.select(); reseat.current = false })) }
        return
      }
    }
    if (!isBlock(text, t?.closest('[data-add-item]') ? 'add' : 'cell')) return
    e.preventDefault()
    onPasteBlock(text, t ? rowOf(t)?.dataset.itemId ?? null : null)
  }

  /* The keyboard grid (REG-475, grid-keys.ts): Tab / Shift+Tab step across the cells, Enter / Shift+Enter and ↑ ↓ walk the column,
     ← → leave a box from its edge, F2 drops the caret at the end of a selected value; past the last row is the Add Item field.
     An open select menu keeps its own keys, and so does anything that is not a cell control. */
  /* (RBI2 — Yash's INV-122) Esc lets a range go first, before the cell sees it — the box keeps its words and the caret; a second Esc is the cell's */
  const onGridKeyCapture = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Escape' || !hasRun || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
    e.preventDefault(); e.stopPropagation(); setRun(null)
  }
  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = e.target
    /* (S45C) a run's keys: ⌘D fills its first cell into the rest (Excel's Ctrl+D over a selection), Shift+↓ / Shift+↑ grow it; any other
       key lets it go (typing edits the box the focus is in, as before) */
    if (hasRun && run && t instanceof HTMLElement && t.hasAttribute('data-edit')) {
      const mod = (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey
      if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); if (runColList.length > 1) fillRangeDown(); else h.onFill(run.col, runIds[0]!, runIds.slice(1)); setRun(null); return }
      if (mod && e.key.toLowerCase() === 'c') { e.preventDefault(); copyRange(); return }   // (RBI2 — Yash's INV-122) the range stays, as a sheet's does
      if (mod && e.key.toLowerCase() === 'v') return   // (Cut 8 — c4) ⌘V keeps the range for the paste that follows (onPaste writes into it)
      if (!(e.shiftKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) && !['Shift', 'Meta', 'Control', 'Alt', 'CapsLock'].includes(e.key)) setRun(null)
    }
    if (t instanceof HTMLElement && t.hasAttribute('data-edit') && t.getAttribute('aria-expanded') !== 'true' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      if (stepRun(t, e.key === 'ArrowDown' ? 1 : -1)) { e.preventDefault(); return }
    }
    /* (RBI2 — Yash's INV-122) Shift+← / Shift+→ from a box's edge (a picker always) grows the range sideways; inside the words it selects them */
    if (t instanceof HTMLElement && t.hasAttribute('data-edit') && t.getAttribute('aria-expanded') !== 'true' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const dir = e.key === 'ArrowRight' ? 1 : -1
      if ((!(t instanceof HTMLInputElement) || atEdge(t, dir)) && stepRunSide(t, dir)) { e.preventDefault(); return }
    }
    if (!(t instanceof HTMLElement) || !t.hasAttribute('data-edit') || t.getAttribute('aria-expanded') === 'true' || e.metaKey || e.ctrlKey || e.altKey) return
    const table = e.currentTarget
    const input = t instanceof HTMLInputElement ? t : null
    const go = (n: Target) => { if (n === 'add') addInputRef.current?.focus(); else if (n) focusCell(n, scroller.current); else t.blur() }
    /* (S44I, B10 — call C4) Enter in the name of the line an add press just made adds another (items-section.tsx); everywhere else it walks */
    if (e.key === 'Enter' && !e.shiftKey && chainId && input?.hasAttribute('data-name')) {
      const row = rowOf(t)
      const it = row?.dataset.itemId === chainId ? items.find((i) => i.id === chainId) : undefined
      if (it) { e.preventDefault(); h.onChainKey(it, 'enter', input.value); return }
    }
    switch (e.key) {
      case 'Tab': { const n = nextAcross(table, t, e.shiftKey ? -1 : 1); if (!n) return; e.preventDefault(); go(n); return }
      case 'Enter': e.preventDefault(); go(nextDown(table, t, e.shiftKey ? -1 : 1)); return
      case 'ArrowDown': case 'ArrowUp': { const n = nextDown(table, t, e.key === 'ArrowDown' ? 1 : -1); if (!n) return; e.preventDefault(); go(n); return }
      case 'ArrowLeft': case 'ArrowRight': { const dir = e.key === 'ArrowRight' ? 1 : -1; if (input && !atEdge(input, dir)) return; const n = nextAcross(table, t, dir); if (!n) return; e.preventDefault(); go(n); return }
      case 'F2': if (input) { e.preventDefault(); const L = input.value.length; input.setSelectionRange(L, L) } return
    }
  }

  /* the fields of the line a tablet's pane holds — the same handlers the cards and the grid write through */
  const paneFields = paneItem ? {
    labels, brandColors, showCost: costOn, showMarkup: markupOn, all: items,   // (UAT round 2026-11-01 — item 6b) a line's default comes from its section or trade
    onPatch: (p: Parameters<typeof h.onPatch>[1]) => h.onPatch(paneItem.id, p), onAddLabel: h.onAddLabel, onNote: h.onNote, onUploadImage: () => h.onUploadImage(paneItem), onRemoveImage: () => h.onRemoveImage(paneItem),
    total: paneItem.kind === 'group' ? groupTotals(items, paneItem.id).totalMinor : lineTotalMinor(paneItem),
  } : null
  /* (P-07) the rest of a line in the house 400 drawer — non-modal at a tablet, so the grid or the cards stay live beside it. (RBI2 — Yash's INV-112,
     REG-5180 · 5181) The desk opens the same drawer from ⋮ › Edit all details — every field (`all`), the grid live beside it — with the line's Price book
     block above its fields, and for a line not from the book, Save to Price book (or Propose) at the foot's start; a tablet held sideways takes the
     block and the foot too (the same drawer). */
  const bookDrawer = touchGrid || desk
  const paneDrawer = touchGrid || (cards && !inlinePane) || desk ? (
    <Drawer open={!!paneItem} title={paneItem?.name || (paneItem?.kind === 'group' ? 'Section' : 'Item')} width="standard" onClose={() => setPaneId(null)} label={paneItem ? `Edit ${paneItem.name || 'item'}` : 'Edit item'}
            footer={paneItem ? <>{bookDrawer ? <FootStart><BookFootStart item={paneItem} /></FootStart> : null}{locked ? null : <Button variant="secondary" appearance="outlined" onPress={() => h.onMenu(paneItem, 'remove')} data-testid="line-delete">{paneItem.kind === 'group' ? 'Remove' : 'Delete'}</Button>}<Button onPress={() => setPaneId(null)}>Done</Button></> : null}>
      {paneItem && paneFields ? <div className={styles.drawerFields} data-testid="line-pane" data-desk={desk || undefined}>{bookDrawer ? <BookBlock item={paneItem} all={items} /> : null}<LineFields key={paneItem.id} item={paneItem} {...paneFields} mode={touchGrid ? 'rest' : 'all'} nested focusName={paneFocus} /></div> : null}
    </Drawer>
  ) : null
  if (phone || cards) {
    /* (P-03 · P-07) the cards; the adds live in the section's pinned foot (items-touch-foot.tsx), so the Add Item box and its links are gone here */
    return (
      <RevisionGridContext.Provider value={revGrid}>
      <div ref={wrap} className={styles.cardsWrap} data-testid="items-cards" data-pane={paneItem && inlinePane ? '' : undefined} onPaste={onPaste} onFocusCapture={holdSort} onBlurCapture={releaseSort}>
        <ItemCards rows={shown.map((d) => (d.kind === 'row' ? { kind: 'row' as const, item: d.item, number: details.autonumber ? d.number : '' } : d.kind === 'bucket' ? { kind: 'bucket' as const, key: d.key, name: d.name, number: d.number, lines: d.lines }
          : d.kind === 'foot' ? { kind: 'foot' as const, section: d.section, empty: d.empty, top: d.top, ...(d.parts ? { parts: true } : {}) } : { kind: 'divider' as const, count: d.count }))}
                   items={items} selected={selected} groups={groups} labels={labels} brandColors={brandColors} h={h} collapsedBuckets={collapsedBuckets} onToggleBucket={onToggleBucket} showCost={costOn} showMarkup={markupOn} commentCounts={commentCounts} changes={changes}
                   openLine={openLine} openId={cards ? paneId : null} onOpenLine={cards ? openInPane : undefined} showSource={columns.includes('source')} noPrice={noPrice ?? undefined} />
        {/* (the phone pass 2026-11-29 — REG-7397, a bug fix) Find on the cards says when nothing matches, as the grid's row does (sweep S1) — the
            cards drew nothing at all */}
        {q && found && !shown.some((d) => d.kind === 'row') ? <p className={styles.findEmptyCards} role="status" data-testid="find-empty">No items match “{query.trim()}”</p> : null}
        {inlinePane && paneItem && paneFields ? (
          <LinePane key={paneItem.id} item={paneItem} {...paneFields} focusName={paneFocus} onClose={() => setPaneId(null)} onDelete={() => h.onMenu(paneItem, 'remove')} />
        ) : null}
        {paneDrawer}
      </div>
      </RevisionGridContext.Provider>
    )
  }
  /* a column's head: its name, the eye where it prints (no band), its resize handle and its drag — (item 6a) its block's marks and tint */
  const headCell = (c: ColumnKey) => {
    const g2 = splitsByGrade(grades, c) && grades.offer ? grades.offer : null   // (UAT round 2026-11-01, wave C — item 1) "Cost E1 · Cost E0"
    const one = (
      <div key={c} role="columnheader" className={`${styles.cell} ${COL_CLASS[c]}`} data-col={c} data-grade={g2 ? '1' : undefined} data-client={clientColumns ? (clientColumns.has(c) ? 'yes' : 'no') : undefined} title={clientColumns && !clientColumns.has(c) ? (c === 'optional' ? 'Not printed yet — turn on the Optional column in this quote’s template' : 'Internal — never printed for the client') : undefined} style={decoStyle(blocks?.deco(c), { ...(colW[c] ? { width: colW[c] } : {}), ...D.style(c) })} {...decoProps(blocks?.deco(c))} {...(touchGrid ? {} : D.head(c))}>
        {g2 ? gradeHead(COLUMN_LABEL[c], g2, 1) : COLUMN_LABEL[c]}{clientColumns?.has(c) && !split ? <ClientEye /> : null}{touchGrid ? null : <ColumnResizer table={ITEMS_TABLE} column={c} label={COLUMN_LABEL[c]} min={MIN_COL} />}
      </div>
    )
    if (!g2) return one
    return [one, <div key={`${c}2`} role="columnheader" className={`${styles.cell} ${COL_CLASS[c]}`} data-col={`${c}2`} data-grade="2" data-client={clientColumns ? (clientColumns.has(c) ? 'yes' : 'no') : undefined} style={decoStyle(blocks?.deco(c), { ...(colW[c] ? { width: colW[c] } : {}), ...D.style(c) })} {...decoProps(noSplit(blocks?.deco(c)))}>{gradeHead(COLUMN_LABEL[c], g2, 2)}</div>]
  }
  /* (wave C — item 1) a band cell for a column, and its grade twin */
  const bandCell = (c: ColumnKey, children?: ReactNode) => {
    const one = <div key={c} className={`${styles.cell} ${COL_CLASS[c]}`} style={decoStyle(blocks?.deco(c), { ...(colW[c] ? { width: colW[c] } : {}), ...D.style(c) })} {...decoProps(blocks?.deco(c))}>{children}</div>
    return splitsByGrade(grades, c) ? [one, <div key={`${c}2`} className={`${styles.cell} ${COL_CLASS[c]}`} style={decoStyle(blocks?.deco(c), { ...(colW[c] ? { width: colW[c] } : {}), ...D.style(c) })} {...decoProps(noSplit(blocks?.deco(c)))} />] : one
  }
  const totalHead = (n: 1 | 2) => grades.offer ? gradeHead('Total', grades.offer, n) : 'Total'
  /* (P-07, C-15) the touch grid says which of the columns on screen never print for the client — the head's eye said it only in a native title */
  const internal = touchGrid && clientColumns ? columns.filter((c) => !clientColumns.has(c)).map((c) => COLUMN_LABEL[c]) : []
  return (
    <RevisionGridContext.Provider value={revGrid}>
    <div ref={wrap} className={styles.wrap} role="table" aria-label="Quote items" data-kb-own data-rev={revGrid.column || undefined} data-nonum={autonumber ? undefined : ''} data-cols={ITEMS_TABLE} data-drag-root="" data-touch-grid={touchGrid || undefined}
         data-more={more || undefined} data-scrolled={scrolled || undefined} data-internal-block={split && split.internal.length ? '' : undefined} data-range={wideRun || undefined} onKeyDown={onGridKey} onKeyDownCapture={onGridKeyCapture} onPaste={onPaste} onMouseDownCapture={onRunPress} onClickCapture={onRunClick} onFocusCapture={holdSort} onBlurCapture={releaseSort}>
      <div ref={sentinel} className={styles.sentinel} aria-hidden />
      {/* (REG-570) The column heads: a sticky bar above the body's scroller, scrolled sideways in step with it. */}
      <div ref={headBar} className={styles.headBar} role="rowgroup" data-head-bar="" data-stuck={headStuck || undefined}>
          {/* (UAT round 2026-11-01 — item 6a, the proposal's drawing) the two blocks named over their heads: what the client's quote prints, and the
              studio's working — the same cells as the heads under them, so the names stand over their own columns at any width and pan */}
          {split ? (
            <div className={styles.band} data-testid="items-band" aria-hidden>
              <div className={`${styles.cell} ${styles.colSel}`}><span className={styles.bandName} data-testid="band-client">Your client sees</span></div>
              {autonumber ? <div className={`${styles.cell} ${styles.colNum}`} /> : null}
              <RevisionCell />   {/* (item 5 with item 6a) the band keeps the Revision column's place, so its names stand over their own columns */}
              <div className={`${styles.cell} ${styles.colItem}`} style={itemStyle} />
              {split.client.map((c) => bandCell(c))}
              <div className={`${styles.cell} ${styles.colTotalIn}`} style={decoStyle(blocks?.deco('total'), colW.total ? { width: colW.total } : undefined)} {...decoProps(blocks?.deco('total'))} />
              {grades.offer ? <div className={`${styles.cell} ${styles.colTotalIn}`} style={decoStyle(blocks?.deco('total'), colW.total ? { width: colW.total } : undefined)} {...decoProps(blocks?.deco('total'))} /> : null}   {/* (wave C — item 1) the second grade's Total */}
              {split.internal.map((c, k) => bandCell(c, k === 0 ? <span className={styles.bandName} data-testid="band-internal">Internal · never printed</span> : null))}
              <div className={`${styles.cell} ${styles.colAdd}`} {...decoProps(blocks?.deco('add'))} />
              <div className={`${styles.cell} ${styles.colTotal}`} data-actions="" />
            </div>
          ) : null}
          <div ref={headRef} className={styles.head} role="row">
            <div role="columnheader" className={`${styles.cell} ${styles.colSel}`}>
              {/* (S44I, B2 — the team's sections prototype) one toggle whose words and glyph follow the state: Collapse all while anything is
                  open, Expand all once everything is folded — the View-by buckets, or (View by: None) the quote's sections */}
              {view !== 'none' || sectionsFold ? (
                <Tooltip label={foldedAll ? 'Expand all' : 'Collapse all'}>
                  <button type="button" className={styles.foldAll} aria-label={foldedAll ? 'Expand all' : 'Collapse all'} data-testid="fold-all" onClick={view !== 'none' ? onToggleAllBuckets : sectionsFold?.onToggle}>
                    <Icon name={foldedAll ? 'expand_all' : 'collapse_all'} size={20} weight={300} />
                  </button>
                </Tooltip>
              ) : null}
              <span className={styles.check}><Checkbox isSelected={allOn} isIndeterminate={!allOn && allIds.some((id) => selected.has(id))} isDisabled={allIds.length === 0} onChange={(on: boolean) => onSelectAll(on)} aria-label="Select all items" /></span>
            </div>
            {autonumber ? <div role="columnheader" className={`${styles.cell} ${styles.colNum}`}>#</div> : null}
            <RevisionHead />
            {/* (P-07) on the touch grid the resize handles and the head drag — mouse affordances a finger starts by accident — are not drawn */}
            {/* (item 6a) with the two blocks named over the heads, the eye on each client head steps back — the band says it once */}
            <div role="columnheader" className={`${styles.cell} ${styles.colItem}`} style={itemStyle}>Item{clientColumns && !split ? <ClientEye /> : null}{touchGrid ? null : <ColumnResizer table={ITEMS_TABLE} column="item" label="Item" min={MIN_ITEM} />}</div>
            {(split ? split.client : columns).map((c) => headCell(c))}
            {split ? <div role="columnheader" className={`${styles.cell} ${styles.colTotalIn}`} data-col="total" data-client="yes" data-grade={grades.offer ? '1' : undefined} style={decoStyle(blocks?.deco('total'), colW.total ? { width: colW.total } : undefined)} {...decoProps(blocks?.deco('total'))}>{totalHead(1)}<ColumnResizer table={ITEMS_TABLE} column="total" label="Total" min={MIN_COL} /></div> : null}
            {split && grades.offer ? <div role="columnheader" className={`${styles.cell} ${styles.colTotalIn}`} data-col="total2" data-client="yes" data-grade="2" style={decoStyle(blocks?.deco('total'), colW.total ? { width: colW.total } : undefined)} {...decoProps(blocks?.deco('total'))}>{totalHead(2)}</div> : null}   {/* (wave C — item 1) */}
            {split ? split.internal.map((c) => headCell(c)) : null}
            <div role="columnheader" className={`${styles.cell} ${styles.colAdd}`} {...decoProps(blocks?.deco('add'))}>
              <Tooltip label="Add column">
                <button type="button" className={styles.foldAll} aria-label="Add column" onClick={onAddColumn ?? comingSoon}><Icon name="add_box" size={20} weight={300} /></button>
              </Tooltip>
            </div>
            {split ? <div role="columnheader" className={`${styles.cell} ${styles.colTotal}`} data-actions="" /> : <div role="columnheader" className={`${styles.cell} ${styles.colTotal}`} data-grades={grades.offer ? '' : undefined}>{grades.offer ? <span className={styles.gradeTotals}><span>{totalHead(1)}</span><span>{totalHead(2)}</span></span> : 'Total'}{clientColumns ? <ClientEye /> : null}</div>}
          </div>
          {/* (P-07, C-15) inside the held head bar, so it stays with the heads it explains; sticky left, so a pan never carries it off */}
          {internal.length ? <div className={sec.internalNote} data-testid="internal-note"><Icon name="visibility_off" size={16} weight={300} /><span>{internal.join(' · ')} — internal, never printed for the client</span></div> : null}
      </div>
      <div ref={scroller} className={styles.scroller}>
        <div className={styles.table} role="rowgroup">
          {shown.map((d) => d.kind === 'bucket' ? (
            <BucketRow key={`b-${d.key}`} d={d} all={items} columns={columns} layout={blocks} colW={colW} colStyle={D.style} autonumber={autonumber} folded={collapsedBuckets.has(d.key)} onToggle={() => onToggleBucket(d.key)}
                       fresh={fresh.has(`bucket:${d.key}`)} drag={byCategory ? R.rowProps(`bucket:${d.key}`) : undefined}
                       onAdd={byCategory && onAddToBucket && !locked ? () => onAddToBucket(d.key) : undefined}
                       onDragPointerDown={byCategory && onMoveBucket && d.key !== UNLABELLED.category && !found && !locked ? (e) => { if (sort) { e.preventDefault(); onSortedMove?.(); return } R.start(`bucket:${d.key}`, e) } : undefined}
                       menu={byCategory && d.key !== UNLABELLED.category}
                       trade={byCategory && d.key !== UNLABELLED.category && costs ? { vendor: tradeVendorOf(tradeVendors, d.key), onPick: locked || !onTradeVendor ? undefined : (v) => onTradeVendor(d.key, v), onAdd: (name) => h.onAddLabel('vendor', undefined, name) } : undefined} />
          ) : d.kind === 'foot' ? (
            <SectionFoot key={`f-${d.section.id}`} d={d} columns={columns} layout={blocks} colW={colW} colStyle={D.style} autonumber={autonumber} itemStyle={itemStyle} onFoot={h.onFoot} drag={R.rowProps(`foot:${d.section.id}`)} />
          ) : d.kind === 'divider' ? (
            <DividerRow key="priced-after" count={d.count} columns={columns} layout={blocks} colW={colW} colStyle={D.style} autonumber={autonumber} itemStyle={itemStyle} />
          ) : (
            <ItemRow key={d.item.id} item={d.item} all={items} number={d.number} columns={columns} layout={blocks} colW={colW} colStyle={D.style} details={details} density={density}
                     selected={selected.has(d.item.id)} groups={groups} selectedCount={selected.size} labels={labels} tree={d.tree} chained={chainId === d.item.id}
                     {...R.rowProps(d.item.id)} fresh={fresh.has(d.item.id)} touchGrid={touchGrid}
                     showFull={showFull.has(d.item.id)} fillCol={fill?.col ?? null} inFill={fillIds.has(d.item.id)} fillCols={fill?.rect ? fillColsOf.get(d.item.id) ?? null : null} onFillStart={startFill} h={rowH}
                     runCols={runOfRow.get(d.item.id) ?? null} runEnd={runCorner?.id === d.item.id ? runCorner.col : null} brandColors={brandColors} comments={commentCounts[d.item.id] ?? 0} change={changes?.get(d.item.id) ?? null} />
          ))}
          {q && found && !shown.some((d) => d.kind === 'row') ? <div className={styles.findEmpty} role="row" data-testid="find-empty"><span role="cell">No items match “{query.trim()}”</span></div> : null}   {/* (sweep S1) */}
          <SumRow sums={sums} sums2={sums2} inner2={inner2} inner={innerSums} priced={priced} columns={columns} layout={blocks} colW={colW} colStyle={D.style} autonumber={autonumber} itemStyle={itemStyle} units={unitTally} />
          <AddItemRow number={nextNumber} autonumber={autonumber} priceBook={priceBook} sections={priceBookSections} propertyType={propertyType} onCreate={onCreate} onPick={onPickPriceBook} onPickSection={onPickSection} onViewPriceBook={onViewPriceBook} onExport={onExport} inputRef={addInputRef} openTick={addOpenTick} matchCount={matchCount} onMatch={onMatch}
                      locked={locked} costs={costs} />   {/* (the pending calls build 2026-11-03 — cards c06 · v1x-book-cost) */}
        </div>
      </div>
      <SideScrollbar scroller={scroller} />
      {paneDrawer}
    </div>
    </RevisionGridContext.Provider>
  )
}

/** (UAT round 2026-11-01, wave C — item 1) a grade's twin cell keeps its block and tint but never the block's 2px rule — that stands before the pair */
const noSplit = <T extends { split?: boolean } | undefined>(d: T): T => (d ? { ...d, split: false } : d)
/** (UAT round 2026-11-01 — item 6a) A row's cells after its Item cell, laid out as every row is: the columns (split: the client's block, its Total,
    then the internal block on the grey), the add column's slot and the frozen end (the Total, or — split — the row's actions). */
function RestCells({ columns, layout, colW, colStyle, body, total, totalClass, body2, total2, actions }: { columns: ColumnKey[]; layout?: Layout; colW: ColWidths; colStyle: (key: ColumnKey) => CSSProperties | undefined
  body: (c: ColumnKey) => ReactNode; total: ReactNode; /** the frozen Total's own class (the sum row's) */ totalClass?: string
  /** (RBI1 — Yash's bucket kebab) the row's ⋮ on the frozen Total, where a line's sits */ actions?: ReactNode
  /** (UAT round 2026-11-01, wave C — item 1) the second grade's cell for a column that splits per grade, and its Total — empty when not given */
  body2?: (c: ColumnKey) => ReactNode; total2?: ReactNode }) {
  const g = useItemsGrades()
  const one = (c: ColumnKey) => {
    const d = layout?.deco(c)
    const cell = <div key={c} role="cell" className={`${styles.cell} ${COL_CLASS[c]}`} style={decoStyle(d, { ...(colW[c] ? { width: colW[c] } : {}), ...colStyle(c) })} {...decoProps(d)}>{body(c)}</div>
    return splitsByGrade(g, c) ? [cell, <div key={`${c}2`} role="cell" className={`${styles.cell} ${COL_CLASS[c]}`} data-col={`${c}2`} style={decoStyle(d, { ...(colW[c] ? { width: colW[c] } : {}), ...colStyle(c) })} {...decoProps(noSplit(d))}>{body2?.(c) ?? null}</div>] : cell
  }
  const split = layout?.split
  return (
    <>
      {(split ? split.client : columns).map(one)}
      {split ? <div role="cell" className={`${styles.cell} ${styles.colTotalIn}`} style={decoStyle(layout.deco('total'), colW.total ? { width: colW.total } : undefined)} {...decoProps(layout.deco('total'))}>{total}</div> : null}
      {split && g.offer ? <div role="cell" className={`${styles.cell} ${styles.colTotalIn}`} data-col="total2" style={decoStyle(layout.deco('total'), colW.total ? { width: colW.total } : undefined)} {...decoProps(layout.deco('total'))}>{total2 ?? null}</div> : null}
      {split ? split.internal.map(one) : null}
      <div role="cell" className={`${styles.cell} ${styles.colAdd}`} {...decoProps(layout?.deco('add'))} />
      <div role="cell" className={`${styles.cell} ${styles.colTotal}${totalClass ? ` ${totalClass}` : ''}`} data-actions={split ? '' : undefined} data-grades={!split && g.offer ? '' : undefined}>{split ? null : g.offer ? <span className={styles.gradeTotals}><span>{total}</span><span>{total2 ?? null}</span></span> : total}{actions}</div>
    </>
  )
}

/* ── (the pending calls build 2026-11-03 — card c02-r182; the restore's R-182 kept, REG-3211's one-unit rule back as a sum per unit) Qty adds up only
   what shares a unit: one unit — "1,055 sqft"; units that mix — Qty blank, "Mixed units" in grey with each unit's sum in the house tooltip. The
   Unit price sum says what it is: Qty × Unit price added up, "before discounts". ── */
const fmtQty = (v: number) => new Intl.NumberFormat('en-SG', { maximumFractionDigits: 2 }).format(v)
export type UnitSums = { one: string | null; mixed: boolean; parts: { unit: string | null; qty: number }[] }
/** The counted lines' quantities by unit — biggest first. */
export function unitSums(lines: readonly { qty: number; unit: string | null }[]): UnitSums {
  const by = new Map<string, { unit: string | null; qty: number }>()
  for (const l of lines) { const k = (l.unit ?? '').trim().toLowerCase(); const cur = by.get(k) ?? { unit: l.unit?.trim() || null, qty: 0 }; cur.qty += l.qty; by.set(k, cur) }
  const parts = [...by.values()].sort((a, b) => b.qty - a.qty)
  return { one: parts.length === 1 ? parts[0]!.unit : null, mixed: parts.length > 1, parts }
}
/** "2,356 sqft · 102 ft run · 46 point · 7 Pieces · 5 Lot" (invented copy, the card's tooltip) — a line with no unit says so. */
export const unitSumsWords = (u: UnitSums) => u.parts.map((p) => (p.unit ? `${fmtQty(p.qty)} ${p.unit}` : `${fmtQty(p.qty)} without a unit`)).join(' · ')

/** The sum row (REG-477): the number columns' totals over the lines that price — a spreadsheet's SUM line under the table. */
function SumRow({ sums, sums2 = null, inner2, inner, priced, columns, layout, colW, colStyle, autonumber, itemStyle, units }: { sums: ReturnType<typeof sumLines>; /** (wave C — item 1) the second grade's */ sums2?: ReturnType<typeof sumLines> | null; inner2?: ReturnType<typeof sumInternal>; inner?: ReturnType<typeof sumInternal>; priced: { n: number; of: number }; columns: ColumnKey[]; layout?: Layout; colW: ColWidths; colStyle: (key: ColumnKey) => CSSProperties | undefined; autonumber: boolean; itemStyle?: CSSProperties
  /** (card c02-r182) the counted lines' quantities by unit */ units: UnitSums }) {
  /* (card c02-r182) Qty · Unit · Unit price say what each sum is; every other column as before */
  const cell = (c: ColumnKey, s: ReturnType<typeof sumLines>, inn?: ReturnType<typeof sumInternal>): ReactNode => {
    if (c === 'qty') return units.mixed ? null : <span className={styles.sum} data-testid="sum-qty">{fmtQty(s.qty)}</span>
    if (c === 'unit') return units.mixed
      ? <Tooltip label={unitSumsWords(units)}><span className={styles.sumMixed} tabIndex={0} data-testid="sum-mixed-units">Mixed units</span></Tooltip>
      : units.one ? <span className={styles.sum} data-testid="sum-unit">{units.one}</span> : null
    if (c === 'unitPrice') return <span className={styles.sumStack}><span className={styles.sum}>{sumText(c, s, inn)}</span><span className={styles.sumCaption} data-testid="sum-before-discounts">before discounts</span></span>
    return <span className={styles.sum}>{sumText(c, s, inn)}</span>
  }
  return (
    <div className={styles.sumRow} role="row" aria-label="Sum">
      <div role="cell" className={`${styles.cell} ${styles.colSel}`} />
      {autonumber ? <div role="cell" className={`${styles.cell} ${styles.colNum}`} /> : null}
      <RevisionCell />
      <div role="cell" className={`${styles.cell} ${styles.colItem}`} style={itemStyle} data-testid="sum-label">Sum · {priced.n === priced.of ? `${priced.n} ${priced.n === 1 ? 'item' : 'items'}` : `${priced.n} of ${priced.of} items priced`}</div>   {/* (REG-576) "priced": the title's count is every line; this one is the lines that carry a price — (wave E, desktop-6) "0 of 2 priced" while lines wait at S$0 */}
      <RestCells columns={columns} layout={layout} colW={colW} colStyle={colStyle} body={(c) => cell(c, sums, inner)} total={<span className={styles.sum}>{money2(sums.totalMinor)}</span>}
                 body2={sums2 ? (c) => cell(c, sums2, inner2) : undefined} total2={sums2 ? <span className={styles.sum} data-grade-total="2">{money2(sums2.totalMinor)}</span> : undefined} />
    </div>
  )
}

/** (S44I, B3 — the team's sections prototype) An open section's foot: the adds at its end — a line, a sub-section (a top section only), the
    Price book and pasted lines, each landing LAST in the section — and, while the section is empty, the words that say so. On the sum row's
    cell skeleton, so the frozen block and the columns stay where they are; the keyboard grid passes over it (no `data-item-id`). Each button's
    spoken name starts with its words and names its section (several feet stand in one table). */
function SectionFoot({ d, columns, layout, colW, colStyle, autonumber, itemStyle, onFoot, drag }: { d: Extract<Display, { kind: 'foot' }>; columns: ColumnKey[]; layout?: Layout; colW: ColWidths; colStyle: (key: ColumnKey) => CSSProperties | undefined; autonumber: boolean; itemStyle?: CSSProperties
  onFoot: RowHandlers['onFoot']; drag?: { dragStyle?: CSSProperties } }) {
  const name = d.section.name.trim() || (d.parts ? 'the line' : d.top ? 'New section' : 'New sub-section')
  return (
    <div className={styles.footRow} role="row" aria-label={d.parts ? `The end of ${possessive(name)} parts` : `The end of ${name}`} data-section-foot={d.section.id} data-parts-foot={d.parts ? d.section.id : undefined} data-drag-id={`foot:${d.section.id}`} data-depth={d.depth} style={drag?.dragStyle}>
      <div role="cell" className={`${styles.cell} ${styles.colSel}`} />
      {autonumber ? <div role="cell" className={`${styles.cell} ${styles.colNum}`} /> : null}
      <RevisionCell />
      <div role="cell" className={`${styles.cell} ${styles.colItem}`} style={itemStyle}>
        {d.tree ? <Guides tree={d.tree} /> : null}
        {d.parts ? (
          /* (UAT round 2026-11-01 — item 3, REG-3914; the proposal's drawing) after a built-up line's parts: another part, or one from the Price book */
          <span className={styles.footBody}>
            <button type="button" className={styles.footLink} onClick={() => onFoot(d.section, 'part')} aria-label={`Add a part to ${name}`} data-testid="foot-add-part"><Icon name="add" size={16} />Add a part</button>
            <button type="button" className={styles.footLink} data-quiet="" onClick={() => onFoot(d.section, 'partBook')} aria-label={`Price book — add a part to ${name}`} data-testid="foot-part-book"><Icon name="list_alt" size={16} weight={300} />Price book</button>
          </span>
        ) : <span className={styles.footBody}>
          {d.empty ? <span className={styles.footEmpty} data-testid="foot-empty">Nothing in {name} yet —</span> : null}
          <button type="button" className={styles.footLink} onClick={() => onFoot(d.section, 'item')} aria-label={`Add item to the end of ${name}`} data-testid="foot-add-item"><Icon name="add" size={16} />Add item</button>
          {d.top ? <button type="button" className={styles.footLink} onClick={() => onFoot(d.section, 'sub')} aria-label={`Add sub-section to ${name}`} data-testid="foot-add-sub"><Icon name="add" size={16} />Add sub-section</button> : null}
          <span className={styles.footRule} aria-hidden />
          <button type="button" className={styles.footLink} data-quiet="" onClick={() => onFoot(d.section, 'book')} aria-label={`Price book — add to the end of ${name}`} data-testid="foot-book"><Icon name="list_alt" size={16} weight={300} />Price book</button>
          <button type="button" className={styles.footLink} data-quiet="" onClick={() => onFoot(d.section, 'paste')} aria-label={`Paste lines at the end of ${name}`} data-testid="foot-paste"><Icon name="notes" size={16} weight={300} />Paste lines</button>
        </span>}
      </div>
      <RestCells columns={columns} layout={layout} colW={colW} colStyle={colStyle} body={() => null} total={null} />
    </div>
  )
}

/** (S44T — call C1, S44I) The divider over the sections priced after the contract, gathered at the table's end: their work is estimated now,
    out of the quote's total and its payment split. */
function DividerRow({ count, columns, layout, colW, colStyle, autonumber, itemStyle }: { count: number; columns: ColumnKey[]; layout?: Layout; colW: ColWidths; colStyle: (key: ColumnKey) => CSSProperties | undefined; autonumber: boolean; itemStyle?: CSSProperties }) {
  return (
    <div className={styles.dividerRow} role="row" data-testid="priced-after-divider">
      <div role="cell" className={`${styles.cell} ${styles.colSel}`} />
      {autonumber ? <div role="cell" className={`${styles.cell} ${styles.colNum}`} /> : null}
      <RevisionCell />
      <div role="cell" className={`${styles.cell} ${styles.colItem}`} style={itemStyle}>
        <span className={styles.dividerText}><span className={styles.dividerName}>Priced after the contract</span><span className={styles.dividerHelp}>{count === 1 ? 'An estimate' : `${count} estimates`} — out of the total and the payment split</span></span>
      </div>
      <RestCells columns={columns} layout={layout} colW={colW} colStyle={colStyle} body={() => null} total={null} />
    </div>
  )
}

/** A view bucket's header row (reference "1 · Design Time"): name, fold chevron and the sums of its lines. (Dane UAT, Figma 1549:34) In
 *  View by › Category its selection cell holds the drag handle (Uncategorized stays last, so it has none) and the "+" that adds a line in it. */
function BucketRow({ d, all, columns, layout, colW, colStyle, autonumber, folded, onToggle, onAdd, onDragPointerDown, drag, fresh = false, trade, menu = false }: { d: Extract<Display, { kind: 'bucket' }>; all: QuoteItem[]; columns: ColumnKey[]; layout?: Layout; colW: ColWidths; colStyle: (key: ColumnKey) => CSSProperties | undefined; autonumber: boolean; folded: boolean; onToggle: () => void
  onAdd?: () => void; onDragPointerDown?: (e: React.PointerEvent<HTMLButtonElement>) => void; drag?: { dragging: boolean; dragStyle?: CSSProperties }; fresh?: boolean
  /** (the pending calls build 2026-11-03 — card v1-contractor-per-category) View by: Trade — the trade's own vendor on this quote, and its pick (none = read only) */
  trade?: { vendor: string | null; onPick?: (vendor: string | null) => void; /** a name typed that the directory doesn't hold: into Finance › Vendors */ onAdd?: (name: string) => void }
  /** (RBI1 — Yash's bucket kebab, REG-5140) View by: Trade — the trade's ⋮ (not on No trade) */
  menu?: boolean }) {
  const sortRule = useSortRule()   // (Cut 8 — c3, Yash's INV-118)
  const here = new Set(d.lines.map((l) => l.id))
  const lines = countedLines(all).filter((l) => here.has(l.id))   // (wave B landing) the counted lines as rolled up — a built-up line's figures its parts' exactly
  const cost = lines.reduce((s, l) => s + lineCostMinor(l), 0)
  const markup = lines.reduce((s, l) => s + lineMarkupMinor(l), 0)   // (item 3) a built-up line's: its parts'
  const price = lines.reduce((s, l) => s + lineGrossMinor(l), 0)
  const total = lines.reduce((s, l) => s + lineTotalMinor(l), 0)
  const costCtx = useItemsCost()
  const inner = sumInternal(marginLines(all).filter((l) => here.has(l.id)), costCtx.gstRate, costCtx.vendorGst, all)   // (UAT round 2026-11-01 — item 6a) · (item 3) a built-up line's from its parts · (Cut 9) a no-charge line's cost counts
  const sum = (key: ColumnKey) => (key === 'cost' ? money2(cost) : key === 'markup' ? money2(markup) : key === 'unitPrice' ? money2(price)
    : key === 'totalCost' ? money2(inner.totalCostMinor) : key === 'costAfterGst' ? money2(inner.costAfterGstMinor) : key === 'profit' ? money2(inner.profitMinor) : key === 'profitPct' ? profitPctText(inner.profitPct) : '')
  /* (UAT round 2026-11-01, wave C — item 1, the drawing's View by: Trade) the bucket's sums in the second grade — "Same" for a bucket with no graded line */
  const g = useItemsGrades()
  const g2 = bucketSecond(g, d.lines.map((l) => l.id))
  const inner2 = g2 ? sumInternal(marginLines(g.all2).filter((l) => here.has(l.id)), costCtx.gstRate, costCtx.vendorGst, g.all2) : null
  /* (card v1-contractor-per-category, the drawing) the trade's Vendor cell, as a line's: "Add vendor ▾", the trade's vendors first; its GST on cost
     reads from that vendor ("9% · vendor"). Internal — never printed. */
  const [vendorOpen, setVendorOpen] = useState(false)
  const vendorRef = useRef<HTMLButtonElement>(null)
  const tradeCell = (c: ColumnKey): ReactNode | undefined => {
    if (!trade) return undefined
    if (c === 'vendor') return trade.onPick ? (
      <>
        <button ref={vendorRef} type="button" className={styles.pick} data-edit="" data-empty={trade.vendor ? undefined : ''} data-testid="trade-vendor" aria-haspopup="menu" aria-expanded={vendorOpen}
                aria-label={trade.vendor ? `Vendor for every ${d.name} line: ${trade.vendor}` : `Add a vendor for every ${d.name} line`} onClick={() => setVendorOpen((o) => !o)}>
          <span className={trade.vendor ? styles.sum : undefined}>{trade.vendor ?? 'Add vendor'}</span><span className={styles.pickChev}><Icon name="expand_more" size={16} /></span>
        </button>
        <VendorMenu open={vendorOpen} anchor={vendorRef} value={trade.vendor} first={d.name} onClose={() => setVendorOpen(false)} onPick={(v) => trade.onPick?.(v)} onAddNamed={(name) => { trade.onAdd?.(name); trade.onPick?.(name) }} />
      </>
    ) : trade.vendor ? <span className={styles.sum} data-testid="trade-vendor">{trade.vendor}</span> : null
    if (c === 'costGst' && trade.vendor) { const g = costGstOf({ costGst: null, vendor: trade.vendor }, costCtx.vendorGst); return g.fromVendor ? <span className={styles.sum} data-testid="trade-cost-gst">{`${costGstLabel(g.mode, costCtx.gstRate)} · vendor`}</span> : null }
    return undefined
  }
  const sum2 = (key: ColumnKey): ReactNode => (!g2 ? <SameCell /> : <span className={styles.sum}>{key === 'cost' ? money2(g2.cost) : key === 'markup' ? money2(g2.markup) : key === 'unitPrice' ? money2(g2.price) : inner2 ? (key === 'totalCost' ? money2(inner2.totalCostMinor) : key === 'costAfterGst' ? money2(inner2.costAfterGstMinor) : key === 'profit' ? money2(inner2.profitMinor) : key === 'profitPct' ? profitPctText(inner2.profitPct) : '') : ''}</span>)
  return (
    <div className={styles.bucket} role="row" data-bucket={d.key} data-drag-id={`bucket:${d.key}`} data-dragging={drag?.dragging || undefined} data-fresh={fresh || undefined} style={drag?.dragStyle}>
      <div role="cell" className={`${styles.cell} ${styles.colSel}`}>
        {onDragPointerDown ? (
          <Tooltip label={sortRule ?? 'Drag to reorder'}>   {/* (Cut 8 — c3) while sorted it says why nothing moves */}
            <button type="button" className={styles.handle} aria-label={sortRule ? `${sortRule} — ${d.name}` : `Drag to reorder ${d.name}`} data-sorted={sortRule ? '' : undefined} onPointerDown={onDragPointerDown}><Icon name="drag_indicator" size={20} weight={300} /></button>
          </Tooltip>
        ) : onAdd ? <span className={styles.handleGap} aria-hidden /> : null}
        {onAdd ? (
          <Tooltip label="Add item">
            <button type="button" className={styles.bucketAdd} aria-label={`Add item to ${d.name}`} onClick={onAdd}><Icon name="add" size={20} weight={300} /></button>
          </Tooltip>
        ) : null}
      </div>
      {autonumber ? <div role="cell" className={`${styles.cell} ${styles.colNum}`}>{d.number}</div> : null}
      <RevisionCell />
      <div role="cell" className={`${styles.cell} ${styles.colItem}`} style={colW.item ? { width: colW.item } : undefined}>
        <span className={styles.bucketName}>{d.name}</span>
        {menu ? <BucketNoteMark trade={d.key} /> : null}   {/* (RBI1, REG-5149) the trade band's note, said */}
        <Tooltip label={folded ? 'Expand' : 'Collapse'}>
          <button type="button" className={styles.fold} aria-label={folded ? `Expand ${d.name}` : `Collapse ${d.name}`} aria-expanded={!folded} onClick={onToggle}>
            <Icon name={folded ? 'keyboard_arrow_down' : 'keyboard_arrow_up'} size={20} />
          </button>
        </Tooltip>
      </div>
      <RestCells columns={columns} layout={layout} colW={colW} colStyle={colStyle} body={(c) => tradeCell(c) ?? <span className={styles.sum}>{sum(c)}</span>} total={<span className={styles.sum}>{money2(total)}</span>}
                 body2={g.offer ? sum2 : undefined} total2={g.offer ? (g2 ? <span className={styles.sum} data-grade-total="2">{money2(g2.total)}</span> : <SameCell />) : undefined}
                 actions={menu ? <BucketMenu trade={d.key} /> : undefined} />
    </div>
  )
}
/** (wave C — item 1) A View-by bucket's sums in the second grade over its counted lines; null when none of them is priced per grade ("Same"). */
function bucketSecond(g: ItemsGrades, ids: string[]): { cost: number; markup: number; price: number; total: number } | null {
  if (!g.offer) return null
  const here = new Set(ids)
  const lines = countedLines(g.all2).filter((l) => here.has(l.id))
  const raw = g.all2.filter((l) => here.has(l.id))
  if (!raw.some((l) => typeof l.cost2Minor === 'number' || (l.kind === 'item' && g.all2.some((p) => p.parentId === l.id && p.kind === 'part' && typeof p.cost2Minor === 'number')))) return null
  return { cost: lines.reduce((s, l) => s + lineCostMinor(l), 0), markup: lines.reduce((s, l) => s + lineMarkupMinor(l), 0), price: lines.reduce((s, l) => s + lineGrossMinor(l), 0), total: lines.reduce((s, l) => s + lineTotalMinor(l), 0) }
}

/**
 * The Add Item row (1262:35728) with the My Items popover (1271:40932): a 36px TextField that is a combobox — typing opens
 * the popover and filters the studio's price book (spec 03: "Typing opens the Add item popover"); ArrowUp / Down walk the
 * matches, Enter adds the active one — or, with nothing active, a blank line named as typed ("Item" when nothing is typed,
 * like Create ▾ › New Item). "Create New Item" is always live (spec 04 draws it enabled). The field keeps focus for the next line.
 */
function AddItemRow({ number, autonumber, priceBook, sections, propertyType, onCreate, onPick, onPickSection, onViewPriceBook, onExport, inputRef, openTick, matchCount = 0, onMatch, locked = false, costs = true }: {
  number: number; autonumber: boolean; priceBook: PriceBookItem[]; sections: PriceBookSection[]; propertyType: string | null; onCreate: (name: string) => void; onPick: (id: string) => void; onPickSection: (id: string) => void; onViewPriceBook: () => void; onExport: () => void
  matchCount?: number; onMatch?: () => void
  /** (the pending calls build 2026-11-03 — card c06) a confirmed or signed quote: no Add Item box, no Price book, no Match — Export stays */
  locked?: boolean
  /** (card v1x-book-cost) the viewer sees costs: each item says its cost, "· Cost S$8.50" */
  costs?: boolean
  inputRef: React.RefObject<HTMLInputElement | null>
  openTick: number
}) {
  /* (S44I, B6) A row's ⋮ › Add Item › From Price book… opens the Price book modal with its place now (REG-662's surface, REG-653's rule): this
     box's type-ahead adds at the end, as it always did, and no longer carries a place line. */
  const reviewLock = !!useQuoteLock()?.review
  const listId = useId()
  const sectionsLocked = usePlanLock('package_creation').locked   // (pending modules S19) My Sections are Pro — a pick opens the lock
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [seenTick, setSeenTick] = useState(openTick)
  if (openTick !== seenTick) { setSeenTick(openTick); setOpen(true) }   // Create › From My Items opens it outright (render-phase adjust)
  /* (sweep S5 #12) …and the field keeps the focus: the row menu, closing, handed it back to its kebab after the press had put it here. */
  const mountTick = useRef(openTick)   // a remount (the section expanded again) is not a press
  useEffect(() => { if (seenTick !== mountTick.current) { const r = requestAnimationFrame(() => inputRef.current?.focus()); return () => cancelAnimationFrame(r) } }, [seenTick, inputRef])
  const anchor = useRef<HTMLDivElement>(null)
  /* (REG-653, price book parity Q-12 · E-74) Every item that matches — the list scrolls and counts them all — found by its name, description,
     vendor, category or kind, as the Company page's search finds them. */
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase()
    return s ? priceBook.filter((p) => [p.name, p.description ?? '', p.vendor ?? '', p.category ?? '', p.sku ?? '', ITEM_KIND_LABEL[isItemKind(p.kind) ? p.kind : 'purchase']]   /* (card p1-c8) by SKU too */.some((f) => f.toLowerCase().includes(s))) : priceBook
  }, [q, priceBook])
  /* (REG-566) The saved sections that match, with their line counts; a pick inserts the whole section at the end of the table.
     (REG-619, parity Q-27) A section made for another property type waits under "Show all" — 1.0's "the lead's type, or none" — and a tag finds it. */
  const [allTypes, setAllTypes] = useState(false)
  const { sectionMatches, otherTypes } = useMemo(() => {
    const s = q.trim().toLowerCase()
    const found = sections.map((x) => ({ x, tags: parseSectionTags(x.tags) }))
      .filter(({ x, tags }) => !s || x.name.toLowerCase().includes(s) || tags.some((t) => t.toLowerCase().includes(s)))
    const fits = (x: PriceBookSection) => !propertyType || !x.propertyType || x.propertyType === propertyType
    const shown = allTypes ? found : found.filter(({ x }) => fits(x))
    return {
      otherTypes: found.length - found.filter(({ x }) => fits(x)).length,
      sectionMatches: shown.map(({ x, tags }) => { const body = parseSavedSection(x.linesJson); return { id: x.id, name: x.name, count: body ? savedSectionCount(body) : 0, propertyType: x.propertyType, tags } }),
    }
  }, [q, sections, propertyType, allTypes])
  /* (REG-653, Q-12) One keyboard walk over the items and then the sections. (sweep S5 #12) "Show all" is in the walk too. */
  const typeToggle = !!(otherTypes && propertyType)
  const options = useMemo(() => [
    ...matches.map((m) => ({ kind: 'item' as const, id: m.id })),
    ...(typeToggle ? [{ kind: 'allTypes' as const, id: 'all-types' }] : []),
    ...sectionMatches.map((x) => ({ kind: 'section' as const, id: x.id })),
  ], [matches, typeToggle, sectionMatches])
  const idx = (kind: string, id: string) => options.findIndex((o) => o.kind === kind && o.id === id)
  const close = () => { setOpen(false); setActive(-1) }
  const shut = () => { setOpen(false); setActive(-1) }
  const create = () => { onCreate(q.trim()); setQ(''); setActive(-1); setOpen(false) }
  const pick = (id: string) => { onPick(id); setQ(''); setActive(-1); setOpen(false) }
  const pickSection = (id: string) => { onPickSection(id); setQ(''); setActive(-1); setOpen(false) }
  const optId = (i: number) => `${listId}-opt-${i}`
  const walk = (dir: 1 | -1) => setActive((a) => {
    const n = options.length ? (a < 0 ? (dir === 1 ? 0 : options.length - 1) : (a + dir + options.length) % options.length) : -1
    if (n >= 0) requestAnimationFrame(() => document.getElementById(optId(n))?.scrollIntoView({ block: 'nearest' }))
    return n
  })
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) setOpen(true); walk(1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (!open) setOpen(true); walk(-1) }
    else if (e.key === 'Enter') { e.preventDefault(); const o = active >= 0 ? options[active] : undefined; if (o?.kind === 'item') pick(o.id); else if (o?.kind === 'section') pickSection(o.id); else if (o?.kind === 'allTypes') { setAllTypes((v) => !v); setActive(-1) } else create() }
    else if (e.key === 'Escape') { close(); (e.target as HTMLInputElement).blur() }
  }
  // Focus leaving the field closes the popover — unless it went INTO the popover (a row or Create New Item press).
  const onBlur = (e: FocusEvent<HTMLInputElement>) => { const t = e.relatedTarget; if (!(t instanceof Element && t.closest('[data-om-menu]'))) shut() }
  if (reviewLock) return null   // (Cut 9 2026-11-07 — G1) a member reading it only to answer it: the row has nothing for them (the ⋮ keeps the print)
  if (locked) return (
    /* (card c06) nothing is added to a confirmed or signed quote: the row keeps only Export… (read-only) */
    <div className={styles.addRow} role="row" data-add-item="" data-locked="">
      <div className={styles.addInner} role="cell">
        <button type="button" className={styles.link} onClick={onExport}>Export…</button>
      </div>
    </div>
  )
  return (
    <div className={styles.addRow} role="row" data-add-item="">
      <div className={styles.addInner} role="cell">
        {autonumber ? <span className={styles.addNum}>{number}</span> : null}
        <div ref={anchor} className={styles.addField}>
          <TextField label="Add item" value={q} size="s" inputRef={inputRef} onChange={(v) => { setQ(v); setActive(-1); if (!open) setOpen(true) }} onKeyDown={onKey}
                     inputProps={{ role: 'combobox', 'aria-expanded': open, 'aria-controls': open ? listId : undefined, 'aria-autocomplete': 'list', 'aria-activedescendant': open && active >= 0 ? optId(active) : undefined, autoComplete: 'off', onBlur }} />
          <PortalMenu open={open} anchor={anchor} onClose={close} role="listbox" width={360} id={listId} className={sec.popoverMenu} autoFocus={false}>
            <div className={sec.popover}>
              <div className={sec.popCreate}><Button variant="primary" appearance="outlined" onPress={create}>New item</Button></div>
              <div className={sec.popList} data-testid="add-item-list">
                <div className={sec.popHead}>Price book items ({matches.length})</div>
                {matches.length === 0 ? <div className={sec.popEmpty}>{q.trim() ? `No items match “${q.trim()}”` : 'No items yet'}</div> : matches.map((p) => { const i = idx('item', p.id); return (
                  <button key={p.id} id={optId(i)} type="button" role="option" aria-selected={i === active} data-active={i === active || undefined} className={sec.popRow} onClick={() => pick(p.id)}>
                    <span className={sec.popThumb}>
                      {p.thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.thumb} alt="" />
                      ) : <Icon name={ITEM_KIND_ICON[isItemKind(p.kind) ? p.kind : 'purchase']} size={24} weight={300} />}
                    </span>
                    <span className={sec.popText}>
                      <span className={sec.popName}>{p.name}</span>
                      <span className={sec.popMeta}>{money2(p.costMinor + p.markupMinor)} / {p.unit}{p.vendor ? ` · by ${p.vendor}` : ''}{savedUnderWords(parseSavedUnder(p.linesJson)) ? ` · ${savedUnderWords(parseSavedUnder(p.linesJson))}` : ''}{p.status === 'proposed' ? ' · Waiting for approval' : p.status === 'personal' ? ' · Personal' : ''}{costs ? <span data-testid="add-item-cost">{` · Cost ${money2(p.costMinor)}`}</span> : null}</span>   {/* (REG-594; REG-652 a proposal of your own says so — the calm UI build: T-01's word for it) · (the pending calls build 2026-11-03 — card v1x-book-cost) its cost, for a member who sees costs */}
                    </span>
                  </button>
                ) })}
                {sectionMatches.length || otherTypes ? (
                  <>
                    <div className={sec.popHead}>
                      <span>Price book sections ({sectionMatches.length}){sectionsLocked ? <> <ProTag /></> : null}</span>
                      {typeToggle ? <button type="button" id={optId(idx('allTypes', 'all-types'))} role="option" aria-selected={active === idx('allTypes', 'all-types')} data-active={active === idx('allTypes', 'all-types') || undefined} className={sec.popToggle} data-testid="sections-all-types" onMouseDown={(e) => e.preventDefault()} onClick={() => setAllTypes((v) => !v)}>{allTypes ? `For ${propertyType} only` : `Show all · ${otherTypes} more`}</button> : null}
                    </div>
                    {sectionMatches.map((x) => {
                      const i = idx('section', x.id)
                      return (
                        <button key={x.id} id={optId(i)} type="button" role="option" aria-selected={i === active} data-active={i === active || undefined} className={sec.popRow} data-testid="my-section" onClick={() => pickSection(x.id)}>
                          <span className={sec.popThumb}><Icon name="format_list_bulleted" size={24} weight={300} /></span>
                          <span className={sec.popText}>
                            <span className={sec.popName}>{x.name}</span>
                            <span className={sec.popMeta}>Section · {x.count} {x.count === 1 ? 'item' : 'items'}{x.propertyType ? ` · ${x.propertyType}` : ''}{x.tags.length ? ` · ${x.tags.join(', ')}` : ''}</span>
                          </span>
                        </button>
                      )
                    })}
                  </>
                ) : null}
              </div>
            </div>
          </PortalMenu>
        </div>
        <button type="button" className={styles.link} onClick={onViewPriceBook}>Price book</button>   {/* (REG-662, owner 2026-09-25) one name — the modal, Company's page and this link · (the restore 2026-10-31, R-171) back under the table */}
        {/* (pending modules S12) shown only while a line not taken from My Items reads like an item in it — the review fills their costs */}
        {matchCount > 0 && onMatch ? <button type="button" className={styles.link} onClick={onMatch} data-testid="match-link" aria-label={`Match ${matchCount} ${matchCount === 1 ? 'line' : 'lines'} to the Price book`}>{`Match ${matchCount} ${matchCount === 1 ? 'line' : 'lines'}`}</button> : null}
        <button type="button" className={styles.link} onClick={onExport}>Export…</button>   {/* (the calm UI build 2026-10-27, W-185) */}
      </div>
    </div>
  )
}

/** (REG-497) The small eye on a head whose column prints for the client under the quote's template. */
function ClientEye() {
  return (
    <Tooltip label="Prints for the client">
      <span className={styles.clientEye} aria-label="Prints for the client" role="img"><Icon name="visibility" size={14} weight={300} /></span>
    </Tooltip>
  )
}
