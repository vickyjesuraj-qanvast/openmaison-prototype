import { createContext, useContext } from 'react'
import type { QuoteItem } from '@/lib/db/schema'
import type { TradeMarkups } from '@/lib/quotes/markup'
import type { VendorGst } from '@/lib/quotes/internal-figures'

/**
 * (UAT round 2026-11-01 — item 6, REG-3870…) What the Items table's internal block reads beside each line: the studio's default markup per trade
 * (Settings › Quotes & pricing › Trades — empty for a member who doesn't see costs), its trades, its GST rate (the supplier's GST on a cost),
 * each vendor's GST (Finance › Vendors) and the section's markup press. Provided once by the Items section; the grid, the cards and the
 * line's sheet read it.
 */
export type ItemsCost = {
  tradeMarkups: TradeMarkups
  trades: string[]
  gstRate: number
  vendorGst: VendorGst
  /** A section's own markup typed ("33%", "×1.33"), or null — back to its trade's. */
  onSectionMarkup: (section: QuoteItem, typed: string | null) => void
  /** (Cut 9 2026-11-07 — 1.0's 26ac2fb6d · 386f3fa28) A Total or a Profit typed on a line — null = the box left empty; `grade` 2 = that grade's own. */
  onFigure: (line: QuoteItem, what: 'total' | 'profit', minor: number | null, grade?: 1 | 2) => void
  /** (Cut 9) the Optional column is on: the line's sheet and pane offer its box */
  optionalOn: boolean
}
export const ItemsCostContext = createContext<ItemsCost>({ tradeMarkups: {}, trades: [], gstRate: 9, vendorGst: () => null, onSectionMarkup: () => {}, onFigure: () => {}, optionalOn: false })
export const useItemsCost = () => useContext(ItemsCostContext)
