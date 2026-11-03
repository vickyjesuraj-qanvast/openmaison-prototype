import 'server-only'
import { randomUUID } from 'node:crypto'
import { asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads, quoteItems, quotePaymentChanges, quotePayments, quoteTemplates, quotes } from '@/lib/db/schema'
import { parseDefaults } from '@/lib/templates/model'
import { fetchPaymentSplits } from '@/lib/company/payment-templates'
import { parseDiscounts, quoteTotals } from './math'
import { asQuoted } from './grades'   // (UAT round 2026-11-01, wave C — item 1)
import { DEFAULT_SPLIT_ID, followsSplit, scheduleAnchors, splitRows, wantedSplit, type PaymentSplit, type SplitTotals } from './payments'
import { changeRowsOf } from './payment-changes'

/*
 * (UAT round 2026-11-01, row 414) A payment template's "use it when the quote's total is under S$ X" on the server: what a quote's total is on each
 * basis, and — where a quote gets its lines all at once (Upload a quote, Draft with Maison AI) — the schedule moved to the split its total wants,
 * when it still is the split it started with. The editor moves it as the total crosses a line while someone works on it
 * (components/quotes/editor/payments/payments-section.tsx); both keep the change (`quote_payment_changes`, kind `rule`) so Undo and Activity say it.
 */

/** The quote's total before GST and with it, from its lines and pricing as stored. */
export async function quoteTotalsFor(quoteId: string): Promise<SplitTotals> {
  const [[q], items] = await Promise.all([
    db.select().from(quotes).where(eq(quotes.id, quoteId)).limit(1),
    db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(asc(quoteItems.position), asc(quoteItems.createdAt)),
  ])
  if (!q) return { netMinor: 0, grossMinor: 0 }
  /* (UAT round 2026-11-01, wave C — item 1; QS1's row 414 meets it — the recommended default, waiting on the studio) a quote offering two grades is
     measured by its first grade until the client chooses, then by the grade they chose */
  const t = quoteTotals(asQuoted(q, items), { additionalDiscountMode: q.additionalDiscountMode, additionalDiscountValue: q.additionalDiscountValue, gstEnabled: q.gstEnabled, discounts: parseDiscounts(q.discountsJson), gstRule: q.gstRule ?? null, totalRoundStep: q.totalRoundStep, totalRoundMode: q.totalRoundMode })   // (card p1-c13) the total as it prints
  return { netMinor: t.totalMinor - t.gstMinor, grossMinor: t.totalMinor }
}

/** The split a new quote starts on: a rule's, for an empty quote (S$0 is under every line), else its template's own. */
export function startingSplit(splits: PaymentSplit[], templateSplitId: string | null | undefined, totals: SplitTotals = { netMinor: 0, grossMinor: 0 }): PaymentSplit | null {
  return wantedSplit(splits, totals, templateSplitId)
}

/** The split a quote's template starts quotes on (its New quotes settings) — what the schedule goes back to above every rule's line. */
export async function templateSplitOf(templateId: string | null): Promise<string> {
  if (!templateId) return DEFAULT_SPLIT_ID
  const [t] = await db.select({ defaultsJson: quoteTemplates.defaultsJson }).from(quoteTemplates).where(eq(quoteTemplates.id, templateId)).limit(1)
  return (t ? parseDefaults(t.defaultsJson).paymentPreset : null) ?? DEFAULT_SPLIT_ID
}

/**
 * After a quote's lines land at once: when its schedule still is exactly a split the rules hand out — one with a rule, or its template's own —
 * and its total now wants another, the schedule moves — kept as a `rule` change, by `byId`. A schedule anyone changed or picked stays.
 */
export async function fitScheduleToRule(quoteId: string, byId: string | null): Promise<boolean> {
  const splits = await fetchPaymentSplits()
  if (!splits.some((s) => s.rule)) return false
  const [q] = await db.select({ id: quotes.id, leadId: quotes.leadId, createdAt: quotes.createdAt, propertyType: quotes.propertyType, templateId: quotes.templateId }).from(quotes).where(eq(quotes.id, quoteId)).limit(1)
  if (!q) return false
  const rows = await db.select().from(quotePayments).where(eq(quotePayments.quoteId, quoteId)).orderBy(asc(quotePayments.position))
  const fallbackId = await templateSplitOf(q.templateId)
  const was = splits.find((x) => (x.rule || x.id === fallbackId) && followsSplit(rows, x))
  if (!was) return false
  const target = wantedSplit(splits, await quoteTotalsFor(quoteId), fallbackId)
  if (!target || target.id === was.id) return false
  const [l] = await db.select({ start: leads.estimatedStartDate, propertyType: leads.propertyType }).from(leads).where(eq(leads.id, q.leadId)).limit(1)
  const next = splitRows(target, scheduleAnchors({ estimatedStart: l?.start ?? null, quoteCreated: q.createdAt, propertyType: q.propertyType ?? l?.propertyType ?? null }))
  const now = new Date()
  await db.transaction(async (tx) => {
    await tx.delete(quotePayments).where(eq(quotePayments.quoteId, quoteId))
    await tx.insert(quotePayments).values(next.map((r, position) => ({ id: randomUUID(), quoteId, position, name: r.name, description: r.description, pct: r.pct, dueKind: r.dueKind, dueAt: r.dueAt,
      fixedMinor: position === 0 ? r.fixedMinor ?? null : null, fixedLabel: position === 0 && r.fixedMinor ? r.fixedLabel ?? null : null, createdAt: now, updatedAt: now })))   // (pending calls 2026-11-03, card p1-c7) a split's fee rides
    await tx.insert(quotePaymentChanges).values({ id: randomUUID(), quoteId, kind: 'rule', status: 'done', rowsJson: JSON.stringify(changeRowsOf(next)), prevJson: JSON.stringify(changeRowsOf(rows)), splitId: target.id, byId, at: now })
  })
  return true
}
