import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { settings } from '@/lib/db/schema'
import { SUB_NAME_MAX, SUBS_PER_TRADE, cleanSubName, parseTradeSubs, type TradeSubs } from '@/lib/company/subcategory-suggest'
import { sameName } from './trades'
import { tradeKey } from './types'

/**
 * (sub-categories 2026-11-04 — 1.0's `studio_quote_categories.subcategories`, migration 172) Settings › Quotes & pricing › Trades: each
 * trade's sub-categories, one setting keyed by the trade (`tradeKey` — any case is one trade). A trade's rename carries its list
 * (`renameTrade`), a merge adds the merged trade's names to the trade it joins (`mergeTrade`, with its Undo); a removed trade keeps its list
 * here, as the trades' default markups rest (lib/settings/trade-markups.ts) — it comes back with the trade.
 */
export const TRADE_SUBS_KEY = 'trade_subcategories'

/** Every trade's list, listed or not. */
export async function readTradeSubs(): Promise<TradeSubs> {
  const [row] = await db.select().from(settings).where(eq(settings.key, TRADE_SUBS_KEY)).limit(1)
  if (!row) return {}
  try { return parseTradeSubs(JSON.parse(row.value)) } catch { return {} }
}
export async function writeTradeSubs(m: TradeSubs): Promise<TradeSubs> {
  const clean = parseTradeSubs(m)
  const value = JSON.stringify(clean)
  const now = new Date()
  await db.insert(settings).values({ key: TRADE_SUBS_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  return clean
}

/**
 * (1.0: "a sub-category typed new on an item, or accepted new from Suggest, joins its category's list" — `useAppendStudioSubcategory`) Names
 * that join their trades' lists: one not listed yet (any case), within the name rule, while the list has room. Answers the ones that joined
 * (as the list now spells them), for an Undo to take back.
 */
export async function joinTradeSubs(pairs: readonly { trade: string | null | undefined; name: string | null | undefined }[]): Promise<{ trade: string; name: string }[]> {
  const subs = await readTradeSubs()
  const joined: { trade: string; name: string }[] = []
  for (const p of pairs) {
    const trade = (p.trade ?? '').trim(), name = cleanSubName(p.name)
    if (!trade || !name || name.length > SUB_NAME_MAX) continue
    const key = tradeKey(trade), list = subs[key] ?? []
    if (list.some((x) => sameName(x, name)) || list.length >= SUBS_PER_TRADE) continue
    subs[key] = [...list, name]
    joined.push({ trade, name })
  }
  if (joined.length) await writeTradeSubs(subs)
  return joined
}

/** The Undo of a join: those names leave their lists (only the very spellings that joined). */
export async function leaveTradeSubs(pairs: readonly { trade: string; name: string }[]): Promise<number> {
  const subs = await readTradeSubs()
  let n = 0
  for (const p of pairs) {
    const key = tradeKey(String(p.trade ?? '')), list = subs[key]
    if (!key || !list) continue
    const next = list.filter((x) => x !== p.name)
    if (next.length !== list.length) { n++; if (next.length) subs[key] = next; else delete subs[key] }
  }
  if (n) await writeTradeSubs(subs)
  return n
}
