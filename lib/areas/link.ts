import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { quotes, type QuoteItem, quoteItems } from '@/lib/db/schema'
import { areaUnitOf, parseRef, refJson, resolveRef } from './model'
import { fetchHomeAreas } from './queries'

/**
 * (UAT round 2026-11-01, wave B — item 2, rows 588 · 644) A line's quantity and its link to the home's areas, as a cell write keeps them
 * (app/quotes/items-actions.ts `updateQuoteItem`):
 *   · a quantity typed on its own unlinks the line (the page: "Type a plain number to unlink") — a fill, Set a value and the phone's box alike;
 *   · a link written is never trusted for its figure: the server works the quantity from the home's areas as they are now;
 *   · the line's unit moved to another area unit (sqft → sqm) — the link reads in it, and the quantity with it;
 *   · a link whose area is gone stops following (the line keeps its figure).
 * A section never carries a link; a part does (its built-up line settles to its parts in the same write — `sync`).
 */
export async function linkQty(i: QuoteItem, patch: { qty?: number; qtyRef?: string | null; unit?: string | null }, set: Partial<typeof quoteItems.$inferInsert>): Promise<void> {
  if (i.kind === 'group') { delete set.qtyRef; return }   // (wave B landing, REG-4038) a line, a sub-line or a part (floor tiles = the floor) may follow
  if (patch.qty !== undefined && patch.qtyRef === undefined) { if (i.qtyRef) set.qtyRef = null; return }
  const raw = set.qtyRef !== undefined ? set.qtyRef : i.qtyRef
  if (!raw) return
  let ref = parseRef(raw)
  if (!ref) { set.qtyRef = null; return }
  if (set.unit !== undefined && set.qtyRef === undefined) {
    const u = areaUnitOf(set.unit)
    if (!u || u === ref.unit) return
    ref = { ...ref, unit: u }
    set.qtyRef = refJson(ref)
  }
  const [q] = await db.select({ leadId: quotes.leadId }).from(quotes).where(eq(quotes.id, i.quoteId)).limit(1)
  if (!q) return
  const v = resolveRef(await fetchHomeAreas(q.leadId), ref)
  if (v === null) { set.qtyRef = null; return }
  set.qty = v
}
