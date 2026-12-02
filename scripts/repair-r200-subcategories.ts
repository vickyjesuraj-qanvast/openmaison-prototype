/*
 * ── R200 · A trade's sub-categories, in the demo (sub-categories 2026-11-04 — 1.0's per-category list and "Suggest subcategories") ──
 * The demo studio keeps a short list of sub-categories for three of its trades — the Singapore renovation words a studio files its items
 * under — in the setting `trade_subcategories` (Settings › Quotes & pricing › Trades), and files two of its Price book items under them, as an
 * Owner would by hand (each with its History row, REG-343): the 600×600 homogeneous tiles from Tanglin Tile House under Tiling › Floor tiles, the vinyl
 * under Flooring › Vinyl. Everything else stays unfiled, so Suggest sub-categories has work: the same tiles from SBH read like Tanglin Tile House's (Floor
 * tiles), the kitchen carpentry's name says Carpentry's Kitchen cabinets, Sarah's skirting proposal says Flooring's Skirting, and an item in a
 * trade with no list (Painting, Electrical …) gets no proposal.
 *   · a list is written only for a trade the studio has (its trades, or the trades its quotes and items carry) and only while that trade has
 *     none of its own — a studio's own list is never touched;
 *   · an item is filed only while it has no sub-category and its History never named one (a member's own choice, even an emptied one, stays).
 * Idempotent. Its checks close the run (`subCategoryChecks`).
 */
import type { Client } from '@libsql/client'
import { parseTradeSubs } from '../lib/company/subcategory-suggest'

type Ctx = { client: Client; note: (s: string) => void }
const rows = <T>(r: { rows: unknown[] }): T[] => r.rows as T[]
const q = (s: string) => `'${s.replace(/'/g, "''")}'`

export const SUBS_KEY = 'trade_subcategories'
/** The demo's lists, by trade (its key is the trade in lower case, as the app keys every per-trade setting). */
export const DEMO_SUBS: Record<string, string[]> = {
  Carpentry: ['Kitchen cabinets', 'Wardrobes', 'Feature walls', 'TV consoles'],
  Tiling: ['Floor tiles', 'Wall tiles', 'Bathroom tiles'],
  Flooring: ['Vinyl', 'Timber', 'Skirting'],
}
/** The two items filed by hand — by id where the demo fixes one, else by name. */
export const DEMO_FILED: { id?: string; name?: string; trade: string; sub: string }[] = [
  { id: 'pb-tiles-hafary', trade: 'Tiling', sub: 'Floor tiles' },
  { name: 'Vinyl flooring, supply and install', trade: 'Flooring', sub: 'Vinyl' },
]
const FILED_BY = 'dane'

async function tradesOf(client: Client): Promise<string[]> {
  const set = rows<{ value: string }>(await client.execute(`SELECT value FROM settings WHERE key = 'trades'`))[0]
  if (set) { try { const t = JSON.parse(set.value); if (Array.isArray(t)) return t.filter((x): x is string => typeof x === 'string') } catch { /* the used ones */ } }
  return rows<{ c: string }>(await client.execute(`SELECT DISTINCT trim(category) AS c FROM (SELECT category FROM quote_items WHERE category IS NOT NULL AND kind = 'item' UNION ALL SELECT category FROM price_book_items WHERE category IS NOT NULL AND deleted_at IS NULL)`)).map((r) => r.c)
}

export async function repairSubCategories({ client, note }: Ctx): Promise<void> {
  const trades = await tradesOf(client)
  const has = (t: string) => trades.some((x) => x.trim().toLowerCase() === t.toLowerCase())
  /* the lists */
  const row = rows<{ value: string }>(await client.execute(`SELECT value FROM settings WHERE key = ${q(SUBS_KEY)}`))[0]
  let cur: Record<string, string[]> = {}
  try { cur = row ? parseTradeSubs(JSON.parse(row.value)) : {} } catch { cur = {} }
  const given: string[] = []
  for (const [trade, names] of Object.entries(DEMO_SUBS)) {
    const key = trade.toLowerCase()
    if (!has(trade) || (cur[key]?.length ?? 0) > 0) continue
    cur[key] = names; given.push(trade)
  }
  if (given.length || (row && JSON.stringify(parseTradeSubs(JSON.parse(row.value))) !== row.value)) {
    const value = JSON.stringify(parseTradeSubs(cur)), now = Math.floor(Date.now() / 1000)
    await client.execute({ sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`, args: [SUBS_KEY, value, now] })
  }
  /* the two items, filed by the studio's Owner a few days back — each with its History row */
  let filed = 0
  for (const f of DEMO_FILED) {
    const list = cur[f.trade.toLowerCase()] ?? []
    if (!list.includes(f.sub)) continue   // the studio's own list has no such name — nothing filed under it
    const where = f.id ? `id = ${q(f.id)}` : `name = ${q(f.name ?? '')} AND deleted_at IS NULL`
    const it = rows<{ id: string; created_at: number; updated_at: number | null; category: string | null; sub_category: string | null; status: string }>(await client.execute(`SELECT id, created_at, updated_at, category, sub_category, status FROM price_book_items WHERE ${where} ORDER BY created_at LIMIT 1`))[0]
    if (!it || it.status !== 'live' || it.sub_category !== null || (it.category ?? '').trim().toLowerCase() !== f.trade.toLowerCase()) continue
    const touched = rows<{ n: number }>(await client.execute(`SELECT count(*) AS n FROM price_book_changes WHERE item_id = ${q(it.id)} AND changes LIKE '%"subCategory"%'`))[0]?.n ?? 0
    if (Number(touched) > 0) continue
    const last = Number(rows<{ at: number | null }>(await client.execute(`SELECT max(at) AS at FROM price_book_changes WHERE item_id = ${q(it.id)}`))[0]?.at ?? 0)
    const now = Math.floor(Date.now() / 1000)
    const at = Math.min(now - 3600, Math.max(now - 6 * 86400, it.created_at + 3600, (it.updated_at ?? 0) + 60, last + 60))
    await client.execute({ sql: `UPDATE price_book_items SET sub_category = ?, updated_at = ?, updated_by = ? WHERE id = ?`, args: [f.sub, at, FILED_BY, it.id] })
    await client.execute({ sql: `INSERT INTO price_book_changes (id, item_id, kind, changes, note, by, at) VALUES (?, ?, 'edited', ?, NULL, ?, ?)`, args: [`pbc-r200-${it.id}`, it.id, JSON.stringify({ subCategory: [null, f.sub] }), FILED_BY, at] })
    filed++
  }
  const now = parseTradeSubs(cur)
  note(`${Object.keys(now).length} trade(s) with sub-categories${given.length ? ` · given ${given.join(', ')}` : ''}${filed ? ` · ${filed} item(s) filed under one` : ''}`)
}

/** The checks the run closes with: the setting reads as itself, the demo's lists are there (for the trades the studio has), and the two
    items filed carry their History row. `value` / `trades` are read before the checks run (the list is SQL). */
export function subCategoryChecks(value: string | null, trades: string[]): [string, string][] {
  let clean = true
  try { clean = value === null || JSON.stringify(parseTradeSubs(JSON.parse(value))) === value } catch { clean = false }
  const has = (t: string) => trades.some((x) => x.trim().toLowerCase() === t.toLowerCase())
  const missing = Object.keys(DEMO_SUBS).filter(has).map((t) => `SELECT ${q(t)} WHERE NOT EXISTS (SELECT 1 FROM settings s, json_each(s.value, '$.${t.toLowerCase()}') WHERE s.key = ${q(SUBS_KEY)})`)
  return [
    ['trade sub-categories that are not names of 1–40 characters, one spelling each, at most 40 a trade (sub-categories 2026-11-04, R200)', clean ? `SELECT 1 WHERE 0` : `SELECT ${q(SUBS_KEY)}`],
    ['the demo’s trade with no sub-categories (sub-categories 2026-11-04, R200)', missing.length ? missing.join(' UNION ALL ') : 'SELECT 1 WHERE 0'],
    ['the demo’s filed item with no History of its sub-category, or a sub-category past 60 characters (sub-categories 2026-11-04, R200)', `SELECT name FROM price_book_items i WHERE i.sub_category IS NOT NULL AND (${DEMO_FILED.map((f) => (f.id ? `i.id = ${q(f.id)}` : `(i.name = ${q(f.name ?? '')} AND i.deleted_at IS NULL)`)).join(' OR ')}) AND NOT EXISTS (SELECT 1 FROM price_book_changes c WHERE c.item_id = i.id AND c.changes LIKE '%"subCategory"%') UNION ALL SELECT name FROM price_book_items WHERE length(sub_category) > 60`],
  ]
}
export { tradesOf as subCategoryTrades }
