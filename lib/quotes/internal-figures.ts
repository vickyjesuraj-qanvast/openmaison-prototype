/**
 * (UAT round 2026-11-01 — item 6a, rows 498 · 575 · Urban Home's Q-N1; as recommended on the proposal page) The internal workspace's worked
 * figures — never printed, never sent to a client page, left out for a member who doesn't see costs (`Viewer.costs`). Pure, client-safe.
 *
 *   Total cost            Qty × Cost (the cost per unit as typed — the editable cell, 1.0's "Total cost before GST" per unit)
 *   GST on cost           the supplier's GST on that cost: None · 9% on top · Included — the line's own choice, else its vendor's
 *                         (Finance › Vendors: charges GST → on top, else none)
 *   Total cost after GST  what leaves the studio: the total cost, with the supplier's GST on top when it is charged on top
 *   Profit                the line's total (after its discount, before the client's GST) − its cost before GST (1.0's PROFIT = TOTAL SELL −
 *                         TOTAL COST BEFORE GST: a GST-registered studio claims the supplier's GST back; an "Included" cost backs it out)
 *   Profit %              Profit ÷ the line's total
 *
 * A section sums the lines its own figures sum (`groupTotals`' lines: counted, not optional, not printing a word) — and (Cut 9 2026-11-07, 1.0's 2678f344e) the
 * work the studio still pays for: a FOC · Inclusive · Packaged line (`bearsCost`) earns nothing, so its Profit is −cost, and the section and the Sum row
 * count that cost as the totals' margin does (REG-555).
 */
import { bearsCost, descendantIds, lineTotalMinor, printsWord, sectionWordOf, withSectionWords } from './math'

export const COST_GST_MODES = ['none', 'gst', 'included'] as const
export type CostGst = (typeof COST_GST_MODES)[number]
export const isCostGst = (s: unknown): s is CostGst => typeof s === 'string' && (COST_GST_MODES as readonly string[]).includes(s)
/** The words a mode reads (the drawing's None · 9% · Included); `rate` names the % — the studio's GST rate. */
export const costGstLabel = (m: CostGst, rate: number) => (m === 'none' ? 'None' : m === 'gst' ? `${Number.isInteger(rate) ? rate : Number(rate.toFixed(2))}%` : 'Included')
export const COST_GST_HELP: Record<CostGst, string> = { none: 'The supplier charges no GST', gst: 'The supplier adds GST on top of the cost', included: 'The cost already includes the supplier’s GST' }

/** A vendor's GST as the directory has it: names compared as `findVendor` does (case and spaces aside). */
export type VendorGst = (vendor: string | null | undefined) => boolean | null

/** The line's mode and whether it came from its vendor (the cell then reads "9% · vendor"). */
export function costGstOf(l: { costGst?: string | null; vendor?: string | null }, vendorGst?: VendorGst): { mode: CostGst; fromVendor: boolean } {
  if (isCostGst(l.costGst)) return { mode: l.costGst, fromVendor: false }
  const v = l.vendor && vendorGst ? vendorGst(l.vendor) : null
  return v === null ? { mode: 'none', fromVendor: false } : { mode: v ? 'gst' : 'none', fromVendor: true }
}

export type InternalFigures = { totalCostMinor: number; costGstMinor: number; costAfterGstMinor: number; profitMinor: number; profitPct: number | null }
type Fig = { qty: number; costMinor: number; markupMinor: number; discountPct: number; costGst?: string | null; vendor?: string | null
  /** (Cut 9) what `bearsCost` reads: a no-charge line sells for nothing */ kind?: string; status?: string; optional?: boolean; printAs?: string | null }
/** (Cut 9 — 1.0's 2678f344e) What the line sells for in these figures: a line priced 100 and printing "FOC" earns nothing. */
const noCharge = (l: Fig) => l.kind !== 'part' && bearsCost({ kind: 'item', status: l.status ?? 'Pending', optional: !!l.optional, printAs: l.printAs ?? null })
const soldFor = (l: Fig) => (noCharge(l) ? 0 : lineTotalMinor(l))

/** One line's internal figures; `rate` is the studio's GST rate (%). (UAT round 2026-11-01 — item 3) `parts`: a line built from parts — its cost
    figures are its parts' added up, its profit its own total less what they cost before GST. */
export function lineInternal(l: Fig, rate: number, vendorGst?: VendorGst, parts?: readonly Fig[]): InternalFigures {
  if (parts?.length) {
    let totalCostMinor = 0, costGstMinor = 0, costAfterGstMinor = 0, beforeGst = 0
    for (const p of parts) { const f = lineInternal(p, rate, vendorGst); totalCostMinor += f.totalCostMinor; costGstMinor += f.costGstMinor; costAfterGstMinor += f.costAfterGstMinor; beforeGst += lineTotalMinor(p) - f.profitMinor }
    const total = soldFor(l)
    const profitMinor = total - beforeGst
    return { totalCostMinor, costGstMinor, costAfterGstMinor, profitMinor, profitPct: total !== 0 ? (profitMinor / Math.abs(total)) * 100 : null }
  }
  const totalCostMinor = Math.round(l.qty * l.costMinor)
  const { mode } = costGstOf(l, vendorGst)
  const r = Math.max(0, rate) / 100
  const costGstMinor = mode === 'gst' ? Math.round(totalCostMinor * r) : mode === 'included' ? totalCostMinor - Math.round(totalCostMinor / (1 + r)) : 0
  const costAfterGstMinor = mode === 'gst' ? totalCostMinor + costGstMinor : totalCostMinor
  const beforeGst = mode === 'included' ? totalCostMinor - costGstMinor : totalCostMinor
  const total = soldFor(l)
  const profitMinor = total - beforeGst
  return { totalCostMinor, costGstMinor, costAfterGstMinor, profitMinor, profitPct: total !== 0 ? (profitMinor / Math.abs(total)) * 100 : null }
}

type Row = Fig & { id: string; parentId: string | null; kind: string; status: string; optional?: boolean; printAs?: string | null }
/** A section's internal figures: the sums of the lines its sums count (a Declined section shows what the client passed on, as `groupTotals`). */
export function groupInternal<T extends Row>(items: readonly T[], groupId: string, rate: number, vendorGst?: VendorGst): InternalFigures {
  const group = items.find((i) => i.id === groupId)
  /* (Cut 9 — 1.0's 2678f344e) a line under a section's word counts as that word does, this section's own too — its figures agree with the totals' margin */
  const worded = withSectionWords(items as T[])
  const under = descendantIds(worded, [groupId])
  const kids = worded.filter((i) => i.id !== groupId && under.has(i.id) && i.kind === 'item' && !i.optional && (!printsWord(i) || noCharge(i)) && (group?.status === 'Declined' || i.status !== 'Declined'))
  return sumInternal(kids, rate, vendorGst, items)
}
/** (Cut 9) One row's figures in the table: its parts', and the word of the section it sits under, counted. */
export function rowInternal<T extends Row>(l: T, all: readonly T[], rate: number, vendorGst?: VendorGst): InternalFigures {
  const sw = l.kind === 'item' ? sectionWordOf(all as T[], l) : null
  const parts = partsIn(all, l)
  return lineInternal(sw ? { ...l, printAs: sw.printAs } : l, rate, vendorGst, parts?.length ? parts : undefined)
}
/**
 * (Cut 9 — 1.0's 2678f344e, "Profit shows blank while SGD is empty instead of −cost") Whether a line's Profit cell reads nothing: no price yet (a Total of
 * nothing that isn't a no-charge line's), or a word whose line the totals leave out whole (KIV · By client · the studio's own word, an optional line's word): no
 * figure counts it, so no figure is shown for it. A no-charge line reads −cost. The section and the Sum row keep counting an unpriced line's cost, as the margin does.
 */
export const profitBlank = (l: Fig, total: number) => (noCharge(l) ? false : printsWord({ printAs: l.printAs ?? null }) || total === 0)
/** (item 3) A line's parts in a list, when the list holds them. */
export const partsIn = <T extends Fig & { parentId?: string | null; kind?: string }>(all: readonly T[] | undefined, l: Fig & { id?: string }): T[] | undefined => (all && l.id ? all.filter((x) => x.parentId === l.id && x.kind === 'part') : undefined)
/** The figures of a set of lines added up — the Sum row, a view bucket. (item 3) `all`: the quote's rows, so a built-up line counts its parts. */
export function sumInternal(lines: readonly (Fig & { id?: string })[], rate: number, vendorGst?: VendorGst, all?: readonly (Fig & { parentId?: string | null; kind?: string })[]): InternalFigures {
  let totalCostMinor = 0, costGstMinor = 0, costAfterGstMinor = 0, profitMinor = 0, total = 0
  for (const l of lines) {
    const f = lineInternal(l, rate, vendorGst, partsIn(all, l))
    totalCostMinor += f.totalCostMinor; costGstMinor += f.costGstMinor; costAfterGstMinor += f.costAfterGstMinor; profitMinor += f.profitMinor; total += soldFor(l)   // (Cut 9) a no-charge line sells for nothing
  }
  return { totalCostMinor, costGstMinor, costAfterGstMinor, profitMinor, profitPct: total !== 0 ? (profitMinor / Math.abs(total)) * 100 : null }
}
/** "24.8" — Profit % as the drawing prints it under its "%" head: one decimal, the house minus. */
export const profitPctText = (p: number | null) => (p === null ? '–' : `${p < 0 ? '−' : ''}${Math.abs(p).toFixed(1)}`)
