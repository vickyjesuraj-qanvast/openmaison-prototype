import { toNumber } from './clipboard'
import { cleanLink } from './items-model'
import { COST_GST_MODES, costGstLabel, type CostGst } from './internal-figures'

/**
 * (Cut 8 — c4, Yash's INV-122 on the Cut 7 page, built on Vicky's word 2026-11-05; the audit's C4) **A block pasted onto a selected range of its
 * exact shape writes in place** — a sheet's paste: each cell of the block into the cell under it, the range staying selected. REG-476 holds for
 * every other block (the Paste lines dialog maps it to new lines). Pure: what one pasted cell means for its column, and what the snackbar says.
 *
 *   · Figures read as the Paste lines dialog reads them ("S$1,200.50", "1,200", "12.5%", "−3"): Qty, Cost, Markup, Unit price, Rebate in dollars;
 *     Discount and GST in % (a Discount on a line that takes S$ off stays in S$ unless the cell says "%"); a Markup that says "%" is that share of
 *     the cost, as everywhere a markup is typed.
 *   · Words go in as they are (Unit, Room, Trade, Print group, Vendor, Client qty); a Website link must be a web address; GST on cost reads its
 *     own words (None · 9% · Included).
 *   · An empty cell empties its target — a figure to 0, words to none — as a sheet's paste does.
 *   · What can't be read is skipped and counted, never guessed.
 */
export type PasteRead = { kind: 'number'; value: number; pct: boolean } | { kind: 'text'; value: string | null } | { kind: 'costGst'; value: CostGst }

const NUMBER = new Set(['qty', 'cost', 'markup', 'unitPrice', 'rebate', 'discount', 'gst', /* (Cut 9 2026-11-07) */ 'total', 'profit', 'optional'])
const TEXT = new Set(['unit', 'room', 'category', 'section', 'vendor', 'clientQty'])
/** The columns whose figures are money (dollars on the clipboard, cents on the line). */
export const MONEY_COLUMNS = new Set(['cost', 'markup', 'unitPrice', 'rebate', 'total', 'profit', 'optional'])

/** One pasted cell for its column — null when it can't be read there. */
export function readPasted(col: string, text: string, gstRate = 9): PasteRead | null {
  const t = text.trim()
  if (NUMBER.has(col)) {
    if (!t) return { kind: 'number', value: 0, pct: false }
    const v = toNumber(t)
    return v === null ? null : { kind: 'number', value: v, pct: /%\s*$/.test(t) }
  }
  if (TEXT.has(col)) return { kind: 'text', value: t || null }
  if (col === 'website') { if (!t) return { kind: 'text', value: null }; const l = cleanLink(t); return l ? { kind: 'text', value: l } : null }
  if (col === 'costGst') {
    const n = t.toLowerCase()
    const m = COST_GST_MODES.find((x) => costGstLabel(x, gstRate).toLowerCase() === n || n.startsWith(`${costGstLabel(x, gstRate).toLowerCase()} `))
    return m ? { kind: 'costGst', value: m } : n === 'gst' ? { kind: 'costGst', value: 'gst' } : null
  }
  return null
}

/** Why a cell of the range took nothing. */
export type PasteSkip = 'section' | 'parts' | 'unread' | 'costs' | 'other'
const SKIP_WORDS: Record<PasteSkip, (n: number) => string> = {
  section: (n) => `${n} in a section’s row`,
  parts: (n) => `${n} on a line built from parts`,
  unread: (n) => `${n} couldn’t be read`,
  costs: (n) => `${n} cost${n === 1 ? '' : 's'} — your role doesn’t see costs`,
  other: (n) => `${n} with nowhere to go`,
}
/** "12 cells pasted" · "10 of 12 cells pasted — skipped: 1 in a section’s row · 1 couldn’t be read" · "Nothing pasted — skipped: …". */
export function pastedWords(pasted: number, skipped: Partial<Record<PasteSkip, number>>): string {
  const parts = (Object.keys(SKIP_WORDS) as PasteSkip[]).filter((k) => (skipped[k] ?? 0) > 0).map((k) => SKIP_WORDS[k](skipped[k]!))
  const total = pasted + (Object.values(skipped) as number[]).reduce((a, b) => a + b, 0)
  if (!parts.length) return `${pasted} ${pasted === 1 ? 'cell' : 'cells'} pasted`
  return pasted ? `${pasted} of ${total} cells pasted — skipped: ${parts.join(' · ')}` : `Nothing pasted — skipped: ${parts.join(' · ')}`
}

/** (Cut 9 2026-11-07 — f2, REG-5379) What a fill says, on the paste's words: "4 cells filled" · "4 cells filled — counting up by 2" · "3 of 4 cells filled — skipped: 1 on a
    line built from parts" · "Nothing filled — skipped: …". `counting`: a series' step, as words. */
export function filledWords(filled: number, skipped: Partial<Record<PasteSkip, number>>, counting?: string | null): string {
  const parts = (Object.keys(SKIP_WORDS) as PasteSkip[]).filter((k) => (skipped[k] ?? 0) > 0).map((k) => SKIP_WORDS[k](skipped[k]!))
  const total = filled + (Object.values(skipped) as number[]).reduce((a, b) => a + b, 0)
  const how = counting ? ` — ${counting}` : ''
  if (!parts.length) return `${filled} ${filled === 1 ? 'cell' : 'cells'} filled${how}`
  return filled ? `${filled} of ${total} cells filled${how} — skipped: ${parts.join(' · ')}` : `Nothing filled — skipped: ${parts.join(' · ')}`
}
/** (Cut 9 — f2, REG-5380) What Set a value says, on the same words: "4 items updated" · "3 of 4 items updated — skipped: 1 on a line built from parts" · "Nothing updated — skipped: …". */
export function updatedWords(updated: number, onParts: number): string {
  if (!onParts) return `${updated} ${updated === 1 ? 'item' : 'items'} updated`
  const why = SKIP_WORDS.parts(onParts)
  return updated ? `${updated} of ${updated + onParts} items updated — skipped: ${why}` : `Nothing updated — skipped: ${why}`
}
