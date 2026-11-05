import type { QuoteItem } from '@/lib/db/schema'
import { lineTotalMinor, PART, printsWord, unitPriceMinor } from './math'

/**
 * (Cut 8 — c1, Yash's INV-105 on the Cut 7 page, built on Vicky's word 2026-11-05) **Costs that look like line totals, not unit costs.**
 * 2.0's Cost is per unit — a line's cost is Cost × Qty. A studio that types the line's whole cost into Cost (1.0's Todz'Terior did it on 76 rows
 * of two templates) sees the line sell far below cost, and nothing says why. The 15 Oct sweep left it out because the Paste lines dialog maps a
 * sheet's columns — but a typed line, Upload a quote and an older quote never pass that dialog, so the rule reads every line, however it came in.
 *
 * 1.0's rule (`src/lib/quote-line-total-cost.ts`, Yash's port `cost-repair.ts`), deliberately narrow — a wrong guess would quietly turn a real
 * loss into a healthy-looking line, worse than leaving the red that at least looks wrong. Every condition must hold:
 *   1. the cost is more than the unit price — else it is a sane unit cost already;
 *   2. it is no more than the line's revenue (unit price × qty) — above that no reading works, so nothing is offered (an "impossible" line);
 *   3. the quantity is more than 1 — at 1 both readings are the same;
 *   4. cost ÷ qty is exact to the cent — a real unit cost above the price has no reason to divide evenly;
 *   5. the margin it would leave is 0–70 %, a believable trade margin.
 * Read from a line's own figures: a section, a part and a line built from parts (its cost is its parts') never; nor a line the client passed on
 * (or under a section they passed on), nor one that prints a word (FOC, Inclusive …) — 1.0's non-amount rows. An optional line is read: the client
 * may pick it. The first grade's figures (a graded line's second cost is its own). Pure, client-safe — the editor's banner, its review and Maison
 * AI read it; the fix holds the client's price and re-reads the markup from the new cost (`divideByQtyPatch`).
 */
export const MAX_PLAUSIBLE_MARGIN = 70

type CostLine = Pick<QuoteItem, 'id' | 'parentId' | 'kind' | 'status' | 'name' | 'qty' | 'costMinor' | 'markupMinor' | 'discountPct' | 'printAs'>
export type LineTotalFix = { id: string; name: string; qty: number; fromMinor: number; toMinor: number; priceMinor: number; marginPct: number }
export type LineTotalOdd = { id: string; name: string; qty: number; costMinor: number; sellsMinor: number }
export type LineTotalCosts = { fixable: LineTotalFix[]; impossible: LineTotalOdd[] }

const nameOf = (l: Pick<QuoteItem, 'name'>) => l.name.trim() || 'Untitled line'

/** One line's reading: what Divide by quantity would make its cost, or that no reading works, or nothing. */
export function readLineTotalCost(l: Pick<QuoteItem, 'qty' | 'costMinor' | 'markupMinor'>): { kind: 'fix'; toMinor: number; marginPct: number } | { kind: 'impossible' } | null {
  const cost = l.costMinor, price = unitPriceMinor(l), qty = l.qty
  if (!(cost > 0) || !(price > 0) || !(qty > 0)) return null
  if (cost > price * qty) return { kind: 'impossible' }   // (2) loses money under every reading
  if (cost <= price) return null   // (1) a sane unit cost
  if (qty <= 1) return null   // (3) both readings are the same
  const per = cost / qty
  if (Math.abs(per - Math.round(per)) > 1e-9) return null   // (4) exact to the cent (the figures are in cents)
  const to = Math.round(per)
  const margin = ((price - to) / price) * 100
  if (margin < 0 || margin > MAX_PLAUSIBLE_MARGIN) return null   // (5) a believable margin
  return { kind: 'fix', toMinor: to, marginPct: Math.round(margin * 10) / 10 }
}

/** Every line of the quote read so, in the order given (the table's). */
export function lineTotalCosts(items: readonly (CostLine & { position?: number })[]): LineTotalCosts {
  const passed = new Set(items.filter((i) => i.kind === 'group' && i.status === 'Declined').map((i) => i.id))
  const byId = new Map(items.map((i) => [i.id, i]))
  const under = (i: CostLine) => { let p = i.parentId; const seen = new Set<string>(); while (p && !seen.has(p)) { if (passed.has(p)) return true; seen.add(p); p = byId.get(p)?.parentId ?? null } return false }
  const built = new Set(items.filter((i) => i.kind === PART && i.parentId).map((i) => i.parentId!))
  const out: LineTotalCosts = { fixable: [], impossible: [] }
  for (const i of items) {
    if (i.kind !== 'item' || built.has(i.id) || i.status === 'Declined' || printsWord(i) || under(i)) continue
    const r = readLineTotalCost(i)
    if (!r) continue
    if (r.kind === 'fix') out.fixable.push({ id: i.id, name: nameOf(i), qty: i.qty, fromMinor: i.costMinor, toMinor: r.toMinor, priceMinor: unitPriceMinor(i), marginPct: r.marginPct })
    else out.impossible.push({ id: i.id, name: nameOf(i), qty: i.qty, costMinor: i.costMinor, sellsMinor: lineTotalMinor(i) })
  }
  return out
}

/** The write for one line: the cost divided by its quantity, the unit price held — the markup is the rest, the line's own amount. */
export const divideByQtyPatch = (f: Pick<LineTotalFix, 'toMinor' | 'priceMinor'>) => ({ costMinor: f.toMinor, markupMinor: f.priceMinor - f.toMinor, markupPct: null, markupFrom: 'own' as const })

/* ── the words (Yash's INV-105 in 2.0's: "Divide by quantity", the house plural) ── */
const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
/** The Items card's note and Maison AI's row: "3 costs look like line totals, not unit costs." */
export const lineTotalNote = (k: number) => (k === 1 ? '1 cost looks like a line total, not a unit cost.' : `${k} costs look like line totals, not unit costs.`)
/** The review's caption (Yash's, as he wrote it, with 2.0's last line). */
export const LINE_TOTAL_CAPTION = 'Cost is per unit — a line’s cost is its cost × its quantity. These costs divide evenly by their quantity, which is what a line total looks like. Your client’s price stays as it is.'
/** "S$1,200.00 → S$300.00 · ÷ 4" is drawn by the dialog; the snackbar after the write: */
export const dividedWords = (k: number) => `${n(k, 'cost', 'costs')} divided by ${k === 1 ? 'its' : 'their'} quantity`
/** The lines no reading saves (cost above the whole line's price): named, never changed. */
export const impossibleWords = (k: number) => `${n(k, 'line costs', 'lines cost')} more than ${k === 1 ? 'it sells' : 'they sell'} for the whole line. Nothing safe to divide — worth a look.`
