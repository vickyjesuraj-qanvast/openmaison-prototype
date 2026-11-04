'use server'

import { revalidatePath } from 'next/cache'
import { fetchTrades } from '@/lib/settings/queries'
import { TRADES_RULE, sameName } from '@/lib/settings/trades'
import { tradeKey } from '@/lib/settings/types'
import { cleanSubName, subNameProblem, subsFor } from '@/lib/company/subcategory-suggest'
import { readTradeSubs, writeTradeSubs } from '@/lib/settings/trade-subcategories'

/**
 * (sub-categories 2026-11-04 — 1.0's Accounts › Quote Categories chips: add, remove; no duplicates ignoring case) Settings › Quotes & pricing ›
 * Trades: a trade's sub-categories, added and removed (with Undo) by whoever changes the trades — an Owner or an Admin (`runsStudio`, the
 * Trades card's `canManage`); anyone else is refused with the trades' rule, as `{ error }`. Each answers the trade's list as it is now.
 */
type Refusal = { error: string }
const GONE = 'That trade is gone from the list — reload to see the trades as they are'   // the trades' own words (trades-actions.ts)

async function refusal(): Promise<string | null> {
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { runsStudio } = await import('@/lib/leads/assign-policy')
  return runsStudio((await fetchViewer()).role) ? null : TRADES_RULE
}
/** The trade as the list spells it (any case) — a list is kept for a trade the studio has. */
async function listed(trade: unknown): Promise<string | null> {
  const t = typeof trade === 'string' ? trade.trim() : ''
  if (!t) return null
  return (await fetchTrades()).trades.find((x) => sameName(x, t)) ?? null
}
function touch() {
  revalidatePath('/settings')
  revalidatePath('/company/price-book'); revalidatePath('/company/price-book/sections')
}

/** A name joins the trade's list, at its end. */
export async function addTradeSubCategory(trade: string, typed: string): Promise<{ trade: string; subs: string[]; name: string } | Refusal> {
  const block = await refusal(); if (block) return { error: block }
  const t = await listed(trade); if (!t) return { error: GONE }
  const name = cleanSubName(typed)
  if (!name) return { error: 'A sub-category needs a name' }   // (invented copy, the trades' "A category needs a name")
  const all = await readTradeSubs()
  const list = subsFor(all, t)
  const problem = subNameProblem(list, name); if (problem) return { error: problem }
  const saved = await writeTradeSubs({ ...all, [tradeKey(t)]: [...list, name] })
  touch()
  return { trade: t, subs: subsFor(saved, t), name }
}

/** A name leaves the trade's list — items filed under it keep it. Answers where it sat, for the Undo. */
export async function removeTradeSubCategory(trade: string, name: string): Promise<{ trade: string; subs: string[]; at: number } | Refusal> {
  const block = await refusal(); if (block) return { error: block }
  const t = await listed(trade); if (!t) return { error: GONE }
  const all = await readTradeSubs()
  const list = subsFor(all, t)
  const at = list.findIndex((x) => x === name)
  if (at < 0) return { trade: t, subs: list, at: -1 }   // gone already — nothing to take out
  const next = list.filter((_, i) => i !== at)
  const copy = { ...all }
  if (next.length) copy[tradeKey(t)] = next; else delete copy[tradeKey(t)]
  const saved = await writeTradeSubs(copy)
  touch()
  return { trade: t, subs: subsFor(saved, t), at }
}

/** The remove's Undo: the name back where it sat — unless the list has it again (any case). */
export async function putBackTradeSubCategory(input: { trade: string; name: string; at: number }): Promise<{ trade: string; subs: string[] } | Refusal> {
  const block = await refusal(); if (block) return { error: block }
  const t = await listed(input?.trade); if (!t) return { error: GONE }
  const name = cleanSubName(input?.name)
  const all = await readTradeSubs()
  const list = subsFor(all, t)
  if (!name || list.some((x) => sameName(x, name))) return { trade: t, subs: list }
  const problem = subNameProblem(list, name); if (problem) return { error: problem }
  const at = Math.max(0, Math.min(list.length, Number.isInteger(input.at) ? input.at : list.length))
  const saved = await writeTradeSubs({ ...all, [tradeKey(t)]: [...list.slice(0, at), name, ...list.slice(at)] })
  touch()
  return { trade: t, subs: subsFor(saved, t) }
}
