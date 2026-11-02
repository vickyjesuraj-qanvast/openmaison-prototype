import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { settings } from '@/lib/db/schema'
import { parseTradeMarkups, type TradeMarkups } from '@/lib/quotes/markup'
import { tradeKey } from './types'
import { fetchTrades } from './queries'

/** (UAT round 2026-11-01 — item 6b, rows 349 · 613) Settings › Quotes & pricing › Trades: each trade's default markup, beside its note. */
export const TRADE_MARKUPS_KEY = 'trade_markups'

/** The studio's default markup per trade — only the trades in its list count (a removed trade's default rests, and comes back with it). */
export async function fetchTradeMarkups(list?: string[]): Promise<TradeMarkups> {
  const [row] = await db.select().from(settings).where(eq(settings.key, TRADE_MARKUPS_KEY)).limit(1)
  if (!row) return {}
  let all: TradeMarkups = {}
  try { all = parseTradeMarkups(JSON.parse(row.value)) } catch { return {} }
  const trades = new Set((list ?? (await fetchTrades()).trades).map(tradeKey))
  return Object.fromEntries(Object.entries(all).filter(([k]) => trades.has(k)))
}
/** Every stored default, listed or not — the setter writes the whole map back. */
export async function readAllTradeMarkups(): Promise<TradeMarkups> {
  const [row] = await db.select().from(settings).where(eq(settings.key, TRADE_MARKUPS_KEY)).limit(1)
  if (!row) return {}
  try { return parseTradeMarkups(JSON.parse(row.value)) } catch { return {} }
}
export async function writeTradeMarkups(m: TradeMarkups): Promise<void> {
  const value = JSON.stringify(parseTradeMarkups(m))
  const now = new Date()
  await db.insert(settings).values({ key: TRADE_MARKUPS_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
}
