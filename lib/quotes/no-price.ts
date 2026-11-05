import { descendantIds, printsWord, rollUp, withSectionWords, type Line } from './math'
import { printAsWord } from './items-model'
import { sendChecks, type CheckLine, type SendCheck } from './send-checks'
import type { GradeNo } from './grades'

/**
 * (RBI2 — Yash's INV-120, built in 2.0 on Vicky's word 2026-11-05; REG-5190…) Items without a price, while working — ONE rule with the checks at
 * send (lib/quotes/send-checks.ts `no-price`: a line priced S$0, never one that prints a word, sits in a one-line section, a section priced after
 * the contract or a declined one, a revision's struck line or a build-up's parts' line). Yash's open question "one rule, two surfaces?" — yes. Pure.
 */

/** The check as the toolbar's chip reads it — "3 without a price" and its lines — or null when every item has one. Two grades are read as at send. */
export function noPriceCheck<T extends CheckLine>(items: T[], o: { grades?: [string, string] | null; pick?: GradeNo | null } = {}): SendCheck | null {
  const c = sendChecks(items, { costs: false, floorPct: 0, grades: o.grades ?? null, pick: o.pick ?? null }).checks.find((x) => x.key === 'no-price')
  return c && c.tone !== 'ok' && c.ids.length ? c : null
}

/** The next line without a price from `at` (`dir` 1 forward, −1 back), wrapping round; the first (or last) when `at` isn't one of them. */
export function stepNoPrice(order: readonly string[], at: string | null, dir: 1 | -1): string | null {
  if (!order.length) return null
  const k = at ? order.indexOf(at) : -1
  if (k < 0) return dir > 0 ? order[0]! : order[order.length - 1]!
  return order[(k + dir + order.length) % order.length]!
}

/**
 * The totals card's note beside Subtotal (Yash's "n of m rows have no monetary value"): the lines that print a word in place of their amount —
 * their own or their section's (FOC, Inclusive, Packaged, KIV, By client, the studio's own) — counted beside the subtotal's items. Null with none.
 * `counted` = the subtotal's own count (`quoteTotals().itemCount`). "4 of 24 items have no amount. They print a word (FOC, Inclusive) and stay out of
 * the subtotal."
 */
export function wordedNote<T extends Line & { printAsText?: string | null }>(items: T[], counted: number): string | null {
  const all = withSectionWords(rollUp(items))
  const out = descendantIds(all, all.filter((g) => g.kind === 'group' && (g.status === 'Declined' || g.pricedAfter)).map((g) => g.id))
  const worded = all.filter((l) => l.kind === 'item' && l.status !== 'Declined' && !l.optional && !out.has(l.id) && printsWord(l))
  if (!worded.length) return null
  const words = [...new Set(worded.map((l) => printAsWord(l)).filter(Boolean))]
  const named = words.length > 3 ? `${words.slice(0, 3).join(', ')} …` : words.join(', ')
  const n = worded.length, m = counted + n
  return `${n} of ${m} ${m === 1 ? 'item' : 'items'} ${n === 1 ? 'has' : 'have'} no amount. ${n === 1 ? 'It prints a word' : 'They print a word'}${named ? ` (${named})` : ''} and ${n === 1 ? 'stays' : 'stay'} out of the subtotal.`
}
