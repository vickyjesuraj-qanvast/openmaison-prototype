'use server'

import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { quotes, type QuoteItem } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { deskRefusal } from '@/lib/quotes/desk'
import { seesCost } from '@/lib/settings/cost-visibility'
import type { Refusal } from '@/lib/company/template-rules'
import { listQuoteItems } from './items-actions'

/**
 * (UAT round 2026-11-01, row 612 — Urban Home: "Excel download buttons directly on the quotation list view without forcing users to open the
 * quote first") A quote's items for a list's Download as Excel — the editor's own read (`listQuoteItems`: Who sees leads, each line as the
 * member may see its cost) and whether they see costs, so the sheet leaves Cost and Markup out for a member who doesn't (S41b-1). The editors'
 * role rule first (Marketing reads no quote). A refusal answers its rule.
 */
export async function quoteItemsSheet(quoteId: string): Promise<{ items: QuoteItem[]; costs: boolean; number: string } | Refusal> {
  const no = await deskRefusal(); if (no) return no
  if (typeof quoteId !== 'string') return { error: 'That quote is gone' }
  const [q] = await db.select({ leadId: quotes.leadId, number: quotes.number }).from(quotes).where(and(eq(quotes.id, quoteId), isNull(quotes.deletedAt)))
  if (!q) return { error: 'The quote is gone — it was deleted' }
  const v = await fetchViewer()
  if (!(await canOpenLead(v, q.leadId))) return { error: 'You can’t open this lead' }
  return { items: await listQuoteItems(quoteId), costs: seesCost(v), number: q.number }
}
