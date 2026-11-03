'use server'

import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { quotes, type QuoteItem } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { deskRefusal } from '@/lib/quotes/desk'
import { seesCost } from '@/lib/settings/cost-visibility'
import { downloadHoldOf } from '@/lib/quotes/approval-route-server'
import { parseDiscounts, type QuotePricing } from '@/lib/quotes/math'
import { gradesOf, pickOf, type GradeNo, type QuoteGrades } from '@/lib/quotes/grades'
import type { Refusal } from '@/lib/company/template-rules'
import { listQuoteItems } from './items-actions'

/**
 * (UAT round 2026-11-01, row 612 — Urban Home: "Excel download buttons directly on the quotation list view without forcing users to open the
 * quote first") A quote's items for a list's Download as Excel — the editor's own read (`listQuoteItems`: Who sees leads, each line as the
 * member may see its cost) and whether they see costs, so the sheet leaves Cost and Markup out for a member who doesn't (S41b-1). The editors'
 * role rule first (Marketing reads no quote). A refusal answers its rule.
 * (the pending calls build 2026-11-03) Card c26: a quote held until it is approved is refused with the hold's words. Card c27: the quote's own
 * pricing and grades ride along, so the sheet ends with its Subtotal · GST · Total (a total per grade on a quote offering two).
 */
export async function quoteItemsSheet(quoteId: string): Promise<{ items: QuoteItem[]; costs: boolean; number: string; pricing: QuotePricing; grades: QuoteGrades | null; pick: GradeNo | null } | (Refusal & { held?: true })> {
  const no = await deskRefusal(); if (no) return no
  if (typeof quoteId !== 'string') return { error: 'That quote is gone' }
  const [q] = await db.select().from(quotes).where(and(eq(quotes.id, quoteId), isNull(quotes.deletedAt)))
  if (!q) return { error: 'The quote is gone — it was deleted' }
  const v = await fetchViewer()
  if (!(await canOpenLead(v, q.leadId))) return { error: 'You can’t open this lead' }
  const held = await downloadHoldOf(q, v)
  if (held) return { error: held, held: true }   // (card c26) its own words, never "Couldn’t …"
  const pricing: QuotePricing = { additionalDiscountMode: q.additionalDiscountMode, additionalDiscountValue: q.additionalDiscountValue, gstEnabled: q.gstEnabled, discounts: parseDiscounts(q.discountsJson), gstRule: q.gstRule ?? null }
  return { items: await listQuoteItems(quoteId), costs: seesCost(v), number: q.number, pricing, grades: gradesOf(q), pick: pickOf(q) }
}

/** (card c26) A list's Download as PDF asks first: null when it may go, else the hold's words ("Waits for James’s approval — it opens once it’s
    approved"). The editors' role rule and Who sees leads as the sheet's. */
export async function quoteDownloadHold(quoteId: string): Promise<{ held: string | null } | Refusal> {
  const no = await deskRefusal(); if (no) return no
  if (typeof quoteId !== 'string') return { error: 'That quote is gone' }
  const [q] = await db.select({ leadId: quotes.leadId, kind: quotes.kind, status: quotes.status, approverId: quotes.approverId, createdBy: quotes.createdBy }).from(quotes).where(and(eq(quotes.id, quoteId), isNull(quotes.deletedAt)))
  if (!q) return { error: 'The quote is gone — it was deleted' }
  const v = await fetchViewer()
  if (!(await canOpenLead(v, q.leadId))) return { error: 'You can’t open this lead' }
  return { held: await downloadHoldOf(q, v) }
}
