import { printAsWord } from './items-model'
import { discountsAmount, lineTotalMinor, printsWord, sectionWordOf, ancestorIds, type Line } from './math'
import { lineInternal, type VendorGst } from './internal-figures'

/**
 * (Cut 9 2026-11-07 — 1.0's 26ac2fb6d · 386f3fa28 · 2678f344e, Spaces' Items grid; the words are 2.0's "Total", never "SGD") **Type the Total or the Profit
 * in the Items table.** Each moves the unit price and the markup absorbs the change, exactly as a typed Unit price does (REG-417): the cost stays,
 * the quantity and the line's discount are held, a held % lets go, it counts as a typed price against volume tiers (`movesPrice`), and the studio's rounding step lands it
 * (REG-584). Pure, client-safe: `unitPriceForTotal` is 1.0's `unitPriceForLineTotal` / `unitPriceForLineNet` — 2.0's line Total is already before GST.
 *
 * A line prices in cents (only a part prices past the cent, card v1x-part-cents), so S$100.00 over 3 lands on S$33.33 × 3 = S$99.99 and the editor says so.
 * Clearing either box sets the Total to nothing (1.0's 2678f344e), and a Total never goes below nothing ("a loss is allowed, but SGD never goes below 0").
 */
type Priced = Pick<Line, 'qty' | 'discountPct' | 'discountMode' | 'discountMinor'>

/** The unit price, in cents and unrounded, that makes a line's Total `targetMinor`; null when no price can (no quantity, a 100% discount). A variation
    order's omission (a minus quantity) reads the figure by its size: its Total keeps its minus. */
export function unitPriceForTotal(l: Priced, targetMinor: number): number | null {
  if (!Number.isFinite(targetMinor)) return null
  const q = Math.abs(l.qty)
  if (!q) return null
  const pct = Math.min(100, Math.max(0, Number.isFinite(l.discountPct) ? l.discountPct : 0))
  if (!discountsAmount(l) && pct >= 100) return null
  const t = l.qty < 0 ? Math.abs(targetMinor) : Math.max(0, targetMinor)
  if (t === 0) return 0
  return (discountsAmount(l) ? t + Math.max(0, l.discountMinor ?? 0) : t / (1 - pct / 100)) / q
}

/** What a typed Total writes on a line: the markup that makes the unit price — on a part, its rate past the cent as well, as typing its Unit price does.
    `costs` false: the member's projected cost is 0, and the server keeps the stored cost and moves the markup (lib/quotes/cost-sight.ts). */
export function totalPatch(l: Priced & { kind: string; costMinor: number }, targetMinor: number, o: { costs: boolean }): { markupMinor: number; rateE4?: number | null; markupPct?: null; markupFrom?: string } | null {
  const u = unitPriceForTotal(l, targetMinor)
  if (u === null) return null
  if (l.kind === 'part' && o.costs) { const e4 = Math.round(u * 100); return { markupMinor: Math.max(-l.costMinor, Math.round(e4 / 100) - l.costMinor), rateE4: e4 % 100 === 0 ? null : e4, markupPct: null, markupFrom: 'own' } }
  return { markupMinor: Math.max(-l.costMinor, Math.round(u) - l.costMinor) }
}

/** What a line's Profit is taken off: its cost before GST, as the Profit column works it (an "Included" cost backs its GST out). */
export const costBeforeGst = (l: Parameters<typeof lineInternal>[0] & Line, rate: number, vendorGst?: VendorGst) => lineTotalMinor(l) - lineInternal(l, rate, vendorGst).profitMinor
/** The Total a typed Profit asks for: the line's cost + the profit (1.0's "SGD = cost + profit"); a loss is allowed, a Total below nothing is not. */
export const totalForProfit = (l: Parameters<typeof lineInternal>[0] & Line, profitMinor: number, rate: number, vendorGst?: VendorGst) => Math.max(0, costBeforeGst(l, rate, vendorGst) + profitMinor)

/* ── why a Total or a Profit can't be typed — said in the house tooltip on the figure, and the same rules the fill and the paste skip by (invented copy) ── */
export const PARTS_RULE = 'The parts add up to the line’s total — its quantity never multiplies it again'
export const NO_QTY_RULE = 'Give the line a quantity first — no price makes a total from nothing'
export const FULL_DISCOUNT_RULE = 'A 100% discount leaves nothing to price — change the discount first'
export const PASSED_ON_RULE = 'The client passed on this line — it’s out of the totals'

type Row = Pick<Line, 'id' | 'parentId' | 'kind' | 'status' | 'printAs' | 'qty' | 'discountPct' | 'discountMode' | 'discountMinor'> & { name: string; printAsText?: string | null }
/**
 * Why this row's Total and Profit read only, or null when they take typing: a section's are its lines', and the quote's lock (`lock`, the lock's own rule), a
 * line built from parts (`built`), a line that prints a word or sits under a section that does, a line the client passed on, a line with no quantity
 * or a 100% discount stand as they are. "On behalf" and a package print their amounts, so they take it.
 */
export function figureBlock<T extends Row>(row: T, all: readonly T[], o: { built: boolean; lock?: string | null }): string | null {
  if (row.kind === 'group') return 'A section’s figures are its lines’'
  if (o.lock) return o.lock
  if (o.built) return PARTS_RULE
  if (printsWord(row)) return `Prints “${printAsWord(row)}” in place of its amount`
  const sw = sectionWordOf(all as T[], row)
  if (sw) return `In “${sw.name}”, which prints “${printAsWord(sw)}”`
  if (row.status === 'Declined' || ancestorIds(all as T[], row.id).some((id) => all.find((x) => x.id === id)?.status === 'Declined')) return PASSED_ON_RULE
  if (!row.qty) return NO_QTY_RULE
  if (unitPriceForTotal(row, 100) === null) return FULL_DISCOUNT_RULE
  return null
}
