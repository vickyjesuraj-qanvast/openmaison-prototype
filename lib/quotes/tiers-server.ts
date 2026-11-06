import 'server-only'
import { asc, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { priceBookItems, quoteItems, type PriceBookItem, type QuoteItem } from '@/lib/db/schema'
import { fetchQuoteRules, fetchTrades } from '@/lib/settings/queries'
import { roundToStep } from '@/lib/settings/types'
import { bookPriceAt, followedMarkup, onBookPrice, parseTiers, tierable, type BookPrice, type Round } from './tiers'

/**
 * (Cut 8 — Yash's INV-111, REG-5300…) The server's side of volume tiers (lib/quotes/tiers.ts has the rule): after an Items write, the lines it
 * touched that are linked to an item with tiers are settled —
 *   · `qty`   a quantity moved (a cell, a fill, Set a value, the home's areas, their Undo): a line that follows its tiers takes the price of the
 *             tier its quantity sits on (or the item's own, under the first) — its cost too when the tier has one;
 *   · `typed` a price was written by hand: the line stops following (`price_typed_at`), unless the price IS the book's for its quantity — then it
 *             follows again (and, for a member who doesn't see costs, takes the tier's own cost, which their screen never had);
 *   · `align` a whole line came back (Undo, redo) from a member who doesn't see costs: a line on its tier's price takes the tier's cost back.
 * A confirmed or signed quote never gets here — its writes are refused before (lib/quotes/policy.ts `keepsItsLines`). Answers the lines changed.
 */
export type TierHow = 'qty' | 'typed' | 'align'

/** What the studio's rounding and markup rules need, read once per settle. */
export async function tierContext(): Promise<{ round: Round; trades: string[]; tradeMarkups: Record<string, number> }> {
  const [rules, t] = await Promise.all([fetchQuoteRules(), fetchTrades()])
  const { fetchTradeMarkups } = await import('@/lib/settings/trade-markups')
  return { round: (c, m, u) => roundToStep(c, m, rules.roundStep, u), trades: t.trades, tradeMarkups: await fetchTradeMarkups(t.trades) }
}

/** The figures a line takes from the book — and the moment it took them (RBI2's `book_priced_at`). */
export const tookBook = (target: BookPrice, now: Date) => ({ costMinor: target.costMinor, markupMinor: target.markupMinor, markupPct: null, markupFrom: target.markupFrom, rateE4: null, bookPricedAt: now, updatedAt: now })

/** The book's figures for one line at its quantity (its item's tiers, or the item's own price under the first) — null when the line isn't one the
    tiers price. `all` = the quote's lines (a follows-trade item's markup is its section's or trade's). */
export function targetOf(all: readonly QuoteItem[], l: QuoteItem, pb: PriceBookItem, ctx: Awaited<ReturnType<typeof tierContext>>): BookPrice | null {
  const built = all.some((c) => c.parentId === l.id && c.kind === 'part')
  if (!tierable(l, built, pb.unit)) return null
  const base = pb.markupFollowsTrade ? followedMarkup(all, l, pb.costMinor, ctx.tradeMarkups, ctx.trades, ctx.round) : null
  return bookPriceAt(pb, l.qty, ctx.round, { unit: l.unit, baseMarkup: base })
}

export async function settleTiers(quoteId: string, ids: readonly string[], how: TierHow, o: { costs?: boolean } = {}): Promise<string[]> {
  if (!ids.length) return []
  const all = await db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(asc(quoteItems.position))
  const want = new Set(ids)
  const lines = all.filter((l) => want.has(l.id) && l.kind === 'item' && !!l.priceBookItemId)
  if (!lines.length) return []
  const book = await db.select().from(priceBookItems).where(inArray(priceBookItems.id, [...new Set(lines.map((l) => l.priceBookItemId!))]))
  const tiered = new Map(book.filter((b) => parseTiers(b.tiersJson).length > 0).map((b) => [b.id, b]))
  if (!tiered.size) return []
  const ctx = await tierContext()
  const now = new Date()
  const changed: string[] = []
  for (const l of lines) {
    const pb = tiered.get(l.priceBookItemId!)
    if (!pb) continue
    const target = targetOf(all, l, pb, ctx)
    if (!target) continue
    const price = l.costMinor + l.markupMinor, at = price === target.costMinor + target.markupMinor
    const same = l.costMinor === target.costMinor && l.markupMinor === target.markupMinor
    let set: Partial<typeof quoteItems.$inferInsert> | null = null
    if (how === 'qty') {
      if (l.priceTypedAt || same || !onBookPrice(l, pb, ctx.round)) continue
      set = tookBook(target, now)
    } else if (how === 'typed') {
      if (at) set = { ...(l.priceTypedAt ? { priceTypedAt: null } : {}), ...(o.costs === false && !same ? tookBook(target, now) : {}) }
      else if (!l.priceTypedAt) set = { priceTypedAt: now }
    } else if (at && !same && !l.priceTypedAt && o.costs === false) set = tookBook(target, now)
    if (!set || !Object.keys(set).length) continue
    await db.update(quoteItems).set(set).where(eq(quoteItems.id, l.id))
    Object.assign(l, set)
    changed.push(l.id)
  }
  return changed
}
