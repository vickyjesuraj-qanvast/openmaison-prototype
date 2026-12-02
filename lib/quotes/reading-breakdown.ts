import { docTotals, type DocData } from '@/lib/templates/data'
import type { ClientView } from '@/lib/templates/client-view'
import { money2 } from '@/lib/quotes/math'

/**
 * (the sales demo 2026-11-30, REG-7470 — the demo-readiness audit's Q1) What stands between the reading cards' lines and their Total, in the
 * paper's order: the lines' sum, each discount taken after it, the GST, the rounding. The phone's cards printed the lines and then a Total
 * that a discount and the GST had moved, with neither said — a client could not make the total from the lines. Empty when nothing stands
 * between them (no discount, no GST, no rounding), when the client view prints the total alone (`subtotalBreakdown` off), or when the rows
 * would not add up to the total (never a sum that reads wrong). A client page's totals come worked out from the server (`DocData.sums`).
 */
export type BreakdownRow = { key: string; label: string; value: string }
export function readingBreakdown(data: DocData, view: Pick<ClientView, 'subtotalBreakdown'>): BreakdownRow[] {
  if (!view.subtotalBreakdown) return []
  const t = docTotals(data)
  const gst = data.quote.gstEnabled ? t.gstMinor : 0
  if (!t.additionalMinor && !gst && !t.roundingMinor) return []
  if (t.subtotalMinor - t.additionalMinor + gst + t.roundingMinor !== t.totalMinor) return []
  const named = t.discountLines.reduce((s, d) => s + d.minor, 0)
  const rows: BreakdownRow[] = [{ key: 'subtotal', label: 'Subtotal', value: money2(t.subtotalMinor) }]
  if (t.additionalMinor - named > 0) rows.push({ key: 'discount', label: 'Discount', value: `−${money2(t.additionalMinor - named)}` })
  for (const d of t.discountLines) if (d.minor > 0) rows.push({ key: `discount-${d.id}`, label: d.label || 'Discount', value: `−${money2(d.minor)}` })
  if (gst) rows.push({ key: 'gst', label: data.quote.gstRate ? `GST ${data.quote.gstRate}%` : 'GST', value: money2(gst) })
  if (t.roundingMinor) rows.push({ key: 'rounding', label: 'Rounding', value: `${t.roundingMinor < 0 ? '−' : '+'}${money2(Math.abs(t.roundingMinor))}` })
  return rows
}
