import 'server-only'
import type { QuoteItem } from '@/lib/db/schema'
import { fetchTrades } from '@/lib/settings/queries'
import { fetchTradeMarkups } from '@/lib/settings/trade-markups'
import { offDefaultLines, type MarkupDefault } from './markup'

/**
 * (UAT round 2026-11-01 — item 6b, for item 7's checks at send — package R7) The lines whose markup was changed from their default: a section's
 * own %, else the trade's (Settings › Quotes & pricing › Trades). Each with its default and its own %. Empty while the studio sets no defaults.
 * Pure part: `offDefaultLines` / `markupOffDefault` in lib/quotes/markup.ts.
 */
export async function linesOffMarkupDefault<T extends QuoteItem>(items: T[]): Promise<{ line: T; default: MarkupDefault; pct: number }[]> {
  const trades = (await fetchTrades()).trades
  return offDefaultLines(items, await fetchTradeMarkups(trades), trades)
}
