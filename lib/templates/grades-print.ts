/**
 * (UAT round 2026-11-01, wave C — item 1: rows 412 · 614 · 580, Urban Home's Q-N5; his option B) Two grades on the printed page — pure,
 * client-safe; the renderer (components/templates/render/slices.tsx) and the client's phone cards read it.
 *
 * The print before the pick (the proposal's drawing): only a graded band carries the two names over its price columns; a graded line prints each
 * grade's figure in its own column; a shared line, a shared section and every sum of a shared section print one figure across both columns. The
 * Totals, the Summary and the Payments print a column per grade. Once the client chooses, the lines ARE that grade and the paper prints it alone.
 */
import type { DocItem } from './data'

/** The price columns a template prints that stand twice while two grades are offered — the Rate, the Amount and the Optional price. */
export const GRADE_SPLIT: ReadonlySet<string> = new Set(['unitPrice', 'total', 'optional'])

/** The rows that print per grade: every line with a second price, and every section above one (a section folded into one line — REG-585 — and a
    band over graded lines read their grades through it). */
export function gradedRowIds(items: readonly DocItem[]): Set<string> {
  const byId = new Map(items.map((i) => [i.id, i]))
  const out = new Set<string>()
  for (const i of items) {
    if (!i.g2) continue
    out.add(i.id)
    let p = i.parentId
    const seen = new Set<string>()
    while (p && !seen.has(p)) { seen.add(p); out.add(p); p = byId.get(p)?.parentId ?? null }
  }
  return out
}
