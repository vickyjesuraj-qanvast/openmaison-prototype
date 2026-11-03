/**
 * (the pending calls build 2026-11-03 — card v1-contractor-per-category; his "As recommended"; 1.0 f32987f83, quote-sections' contractor; Urban
 * Home row 501, REG-3873's GST on cost) One vendor for a whole trade on a quote — `quotes.trade_vendors_json`. Pure, client-safe.
 *
 * A line's trade is the one View by: Trade files it under: its own Trade, else its section's (the nearest that has one). The trade's vendor fills
 * every line of that trade with no vendor of its own; a line added later takes it; a line's own vendor or GST choice is never touched.
 */
type Row = { id: string; parentId: string | null; category: string | null }

/** The quote's trade → vendor map, keyed by the trade in lower case, defensively read. */
export function parseTradeVendors(json: string | null | undefined): Record<string, string> {
  if (!json) return {}
  try {
    const raw = JSON.parse(json) as unknown
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (typeof v === 'string' && v.trim() && k.trim()) out[k.trim().toLowerCase().slice(0, 60)] = v.trim().slice(0, 80)
    return out
  } catch { return {} }
}
/** The map as stored — null when it holds nothing. */
export const tradeVendorsJson = (map: Record<string, string>): string | null => (Object.keys(map).length ? JSON.stringify(map) : null)

/** The trade a line is filed under in View by: Trade — its own, else its nearest section's; null = none. */
export function bucketTradeOf<T extends Row>(items: readonly T[], line: T): string | null {
  const byId = new Map(items.map((i) => [i.id, i]))
  const seen = new Set<string>()
  let cur: T | undefined = line
  while (cur && !seen.has(cur.id)) { seen.add(cur.id); if (cur.category?.trim()) return cur.category.trim(); cur = cur.parentId ? byId.get(cur.parentId) : undefined }
  return null
}

/** The vendor the quote names for a trade, if any. */
export const tradeVendorOf = (map: Record<string, string>, trade: string | null | undefined): string | null => (trade ? map[trade.trim().toLowerCase()] ?? null : null)
