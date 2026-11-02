'use server'

import { revalidatePath } from 'next/cache'
import { cleanPct, parseMarkup, TRADE_MARKUP_RULE, type TradeMarkups } from '@/lib/quotes/markup'
import { tradeKey } from '@/lib/settings/types'
import { fetchTradeMarkups, readAllTradeMarkups, writeTradeMarkups } from '@/lib/settings/trade-markups'

/**
 * Settings › Quotes & pricing › Trades › Default markup: a trade's default, typed "33%", "33" or "×1.33"; empty = none. New lines filed under
 * the trade start at it (a section or a line can change it). A quote already written never moves. Owners and Admins only (the page's
 * `canManage`), answered `{ error }` in words.
 */
export async function setTradeMarkup(trade: string, typed: string): Promise<{ markups: TradeMarkups } | { error: string }> {
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { runsStudio } = await import('@/lib/leads/assign-policy')
  if (!runsStudio((await fetchViewer()).role)) return { error: 'Only an Owner or an Admin changes the trades' }
  const key = tradeKey(String(trade ?? ''))
  if (!key) return { error: 'That trade is not in the list' }
  const t = String(typed ?? '').trim()
  /* in this box a bare number is a % (the column is "Default markup", a share of the cost) — never an amount */
  const read = t === '' ? null : /^-?[\d.,]+$/.test(t.replace(/\s+/g, '')) ? parseMarkup(`${t.replace(/\s+/g, '')}%`) : parseMarkup(t)
  if (read === undefined || (read && !('pct' in read))) return { error: TRADE_MARKUP_RULE }
  const all = await readAllTradeMarkups()
  if (read) all[key] = cleanPct(read.pct); else delete all[key]
  await writeTradeMarkups(all)
  revalidatePath('/settings')
  revalidatePath('/quotes', 'layout')
  revalidatePath('/company/price-book', 'layout')
  return { markups: await fetchTradeMarkups() }
}
