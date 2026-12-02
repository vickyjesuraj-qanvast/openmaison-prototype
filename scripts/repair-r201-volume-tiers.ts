/*
 * ── R201 · Volume tiers, in the demo (Cut 8 — Yash's INV-111, the c2 answer A: "tiers on the Price book item, applied when a linked line's
 *    quantity changes"; a studio asked) ──
 * One Price book item carries tiers, as its Owner would set them by hand in the item dialog (with its History row, REG-343): the 600×600
 * homogeneous tiles from Tanglin Tile House (S$11.00 a sqft) sell at S$10.50 from 500 sqft and S$10.00 from 1,000 sqft — the floor of a 4-room flat and of a
 * whole house. No quote line is linked to that item, so no figure the demo already shows moves: a line takes a tier only once someone adds the
 * tiles to a quote and types a quantity past 500.
 *   · written only while the item has no tiers and its History never named any (a member's own choice, even an emptied one, stays);
 *   · Pasir Panjang Timber Trading's same tiles keep none — the book shows an item with tiers beside one without.
 * Idempotent. Its checks close the run (`volumeTierChecks`).
 */
import type { Client } from '@libsql/client'
import { tiersJson } from '../lib/quotes/tiers'

type Ctx = { client: Client; note: (s: string) => void }
const rows = <T>(r: { rows: unknown[] }): T[] => r.rows as T[]

export const R201_ITEM = 'pb-tiles-hafary'
/** The demo's tiers — prices only (each tier keeps the item's own cost). */
export const R201_TIERS = tiersJson([{ from: 500, priceMinor: 1050, costMinor: null }, { from: 1000, priceMinor: 1000, costMinor: null }])!
const SET_BY = 'dane'

export async function repairVolumeTiers({ client, note }: Ctx): Promise<void> {
  const it = rows<{ id: string; status: string; tiers_json: string | null; created_at: number; updated_at: number | null; deleted_at: number | null }>(await client.execute({ sql: `SELECT id, status, tiers_json, created_at, updated_at, deleted_at FROM price_book_items WHERE id = ?`, args: [R201_ITEM] }))[0]
  if (!it || it.status !== 'live' || it.deleted_at !== null || it.tiers_json !== null) { note(it?.tiers_json ? 'the tiles keep their tiers' : 'no tiles to give tiers'); return }
  const named = Number(rows<{ n: number }>(await client.execute({ sql: `SELECT count(*) AS n FROM price_book_changes WHERE item_id = ? AND changes LIKE '%"tiersJson"%'`, args: [R201_ITEM] }))[0]?.n ?? 0)
  if (named > 0) { note('the tiles’ tiers were the studio’s own — left'); return }
  const last = Number(rows<{ at: number | null }>(await client.execute({ sql: `SELECT max(at) AS at FROM price_book_changes WHERE item_id = ?`, args: [R201_ITEM] }))[0]?.at ?? 0)
  const now = Math.floor(Date.now() / 1000)
  const at = Math.min(now - 3600, Math.max(now - 4 * 86400, it.created_at + 3600, (it.updated_at ?? 0) + 60, last + 60))
  await client.execute({ sql: `UPDATE price_book_items SET tiers_json = ?, updated_at = ?, updated_by = ? WHERE id = ?`, args: [R201_TIERS, at, SET_BY, R201_ITEM] })
  await client.execute({ sql: `INSERT INTO price_book_changes (id, item_id, kind, changes, note, by, at) VALUES (?, ?, 'edited', ?, NULL, ?, ?)`, args: [`pbc-r201-${R201_ITEM}`, R201_ITEM, JSON.stringify({ tiersJson: [null, R201_TIERS] }), SET_BY, at] })
  note('the Tanglin Tile House tiles sell at S$10.50 from 500 sqft and S$10.00 from 1,000 sqft')
}

/** The checks the run closes with: every item's tiers read as themselves (the one stored form), the demo's are there with their History row, and
    no line is marked "price typed by hand" without a Price book item to have tiers. */
export function volumeTierChecks(): [string, string][] {
  return [
    ['Price book item whose volume tiers are not one readable list (Cut 8, R201)', `SELECT id FROM price_book_items WHERE tiers_json IS NOT NULL AND (json_valid(tiers_json) = 0 OR json_type(tiers_json) <> 'array' OR json_array_length(tiers_json) = 0 OR json_array_length(tiers_json) > 10)`],
    ['the demo tiles without their tiers or their History row (Cut 8, R201)', `SELECT '${R201_ITEM}' WHERE EXISTS (SELECT 1 FROM price_book_items WHERE id = '${R201_ITEM}' AND deleted_at IS NULL) AND NOT EXISTS (SELECT 1 FROM price_book_items i JOIN price_book_changes c ON c.item_id = i.id WHERE i.id = '${R201_ITEM}' AND i.tiers_json IS NOT NULL AND c.changes LIKE '%"tiersJson"%')`],
    ['line marked as priced by hand with no Price book item (Cut 8, R201)', `SELECT id FROM quote_items WHERE price_typed_at IS NOT NULL AND price_book_item_id IS NULL`],
  ]
}
