'use client'

import { MOBILE, TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import type { TableColumnDef } from '@/components/om/table-columns'

/**
 * (Projects on the move 2026-11-02, P-16 · P-18 — Urban Home's rows 604 · 627, his "build the recommendations") Which form a money list takes at
 * this width: **cards** on a phone (≤767, the house `MOBILE` — Finance's `FinanceCards`, the one phone grammar for one invoice wherever it
 * shows), the **tablet's own set** under a finger at 768–1024 (a phone held sideways too — the house `TOUCH_TABLET`), else the desk's table,
 * exactly as drawn. The server answers the desk (lib/breakpoint.ts), so the markup hydrates against the mock's own.
 */
export function useMoneyForm(): { cards: boolean; tablet: boolean } {
  const cards = useMediaQuery(MOBILE)
  const touch = useMediaQuery(TOUCH_TABLET)
  return { cards, tablet: touch && !cards }
}

/**
 * (P-18) A table's set on a touch tablet: the columns marked `tabletHidden` start hidden (Column settings brings any back), the tracks may
 * tighten (`tracks`, a key's own floor — the desk's floors were drawn for 1440), and the set is remembered on its own, `om.columns.<table>.tablet`
 * (the house rule since Quotes on the move, K4 P-11), so a column shown on the desk stays shown there. Off a touch tablet the table and its
 * columns are returned untouched.
 */
export function tabletSet(table: string, defs: readonly TableColumnDef[], tablet: boolean, tracks?: Readonly<Record<string, string>>): { table: string; defs: readonly TableColumnDef[] } {
  if (!tablet) return { table, defs }
  return { table: `${table}.tablet`, defs: defs.map((d) => ({ ...d, hidden: d.hidden || d.tabletHidden, track: tracks?.[d.key] ?? d.track })) }
}

/* (the Projects polish 2026-11-26 — REG-6781, D2) The *Next step* column fits its longest real value — `max-content`, the row's verb and its ⋮ — at every
   width: at 1280 an empty 160 column sat beside cut facts, and under a finger the frozen column was narrower than "Record a payment" + ⋮, so the verb ran
   out over its own edge. Where no row in the list shows a verb at rest (every verb is Needs your attention's, or there is none) the column holds only
   the ⋮ — which waits for the pointer at a desk — and its head says nothing (`data-quiet-next`, money.module.css; the label stays for a screen reader
   and Column settings names it). Cached per defs, so a table's columns keep one identity a render. */
export const FIT_NEXT = 'max-content'
const fitCache = new WeakMap<readonly TableColumnDef[], readonly TableColumnDef[]>()
export function fitNext(defs: readonly TableColumnDef[]): readonly TableColumnDef[] {
  let q = fitCache.get(defs)
  if (!q) { q = defs.map((d) => (d.key === 'next' ? { ...d, track: FIT_NEXT } : d)); fitCache.set(defs, q) }
  return q
}
