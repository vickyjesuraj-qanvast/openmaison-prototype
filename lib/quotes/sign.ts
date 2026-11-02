import 'server-only'
import { and, eq, isNull, ne } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { quotes } from '@/lib/db/schema'
import { revalidateLead } from '@/lib/leads/queries'
import { syncPreparedSnapshot } from './prepared-server'
import { closeQuoteFollowUps } from './follow-up'
import { sweepCountersignDue } from '@/lib/contracts/countersign-server'   // (UAT round 2026-11-01, rows 621 · 623)
import { awaitsPick, gradeLabel, gradesOf, PICK_RULE, type GradeNo } from './grades'   // (UAT round 2026-11-01, wave C — item 1)
import { recordGradePick } from './grade-pick-server'

/**
 * (REG-626, quote editor parity Q-31) A contract raised from a quote carries the quote with it: when the contract is signed — online, in a
 * bundle, marked signed by hand or picked Signed in a list — the quote becomes Signed too (1.0 signed the quote itself). The client has it,
 * so it reads Shared; a quote already signed, deleted or never linked is left as it is. Returns the quote's id when it moved.
 */
export async function signQuoteThrough(contract: { fromQuoteId: string | null; leadId: string }, signedAt: Date, /** (UAT round 2026-11-01, wave C — item 1) the grade the client chose, on a quote offering two: who chose it and who recorded it (a member, by hand; null on the client's own page) */ pick?: { grade: GradeNo; by: string; markedBy: string | null } | null): Promise<string | null> {
  if (!contract.fromQuoteId) return null
  /* (wave C — item 1) the pick becomes the quote before it is signed: the total frozen below is the chosen grade's (`quoteGradeToSign` asks first) */
  if (pick) await recordGradePick(contract.fromQuoteId, pick.grade, { by: pick.by, markedBy: pick.markedBy, at: signedAt, tell: !!pick.markedBy })
  const [q] = await db.select({ id: quotes.id, clientSentAt: quotes.clientSentAt, amountMinor: quotes.amountMinor }).from(quotes)
    .where(and(eq(quotes.id, contract.fromQuoteId), isNull(quotes.deletedAt), ne(quotes.status, 'Signed')))
  if (!q) return null
  /* (pending modules S03 — 1.0 froze the contract value at signing) the total as signed: the project's contract reads it from here on */
  await db.update(quotes).set({ status: 'Signed', signedAt, visibility: 'Shared', clientSentAt: q.clientSentAt ?? signedAt, signedAmountMinor: q.amountMinor, updatedAt: new Date() }).where(eq(quotes.id, q.id))
  await syncPreparedSnapshot(q.id)   // (pending modules S04) signed: the paper keeps its preparer, if it had not gone out before
  await closeQuoteFollowUps(q.id)   // (the Dashboard redesigned, P-14) signed with its contract: the due date's follow-up is done
  await sweepCountersignDue()   // (UAT round 2026-11-01, rows 621 · 623) signed while the studio signs after: it waits for the countersign
  revalidateLead(contract.leadId); revalidatePath(`/quotes/${q.id}`); revalidatePath('/quotes')
  return q.id
}

export { contractBaseOf } from './contract-value'

/**
 * (UAT round 2026-11-01, wave C — item 1; his answer: "the pick is required when a quote offers two grades") Before an agreement is signed — on
 * its link, in a set, marked signed, from a list, on the Won step — the quote it names and whether that quote still waits for its client's grade.
 * `null` = nothing to choose (no quote, one price, already chosen, or already signed); else the quote's offer, so the caller asks for the grade
 * (or refuses with `PICK_RULE`).
 */
export async function quoteGradeToSign(contract: { fromQuoteId: string | null }): Promise<{ quoteId: string; number: string; names: [string, string]; noun: string } | null> {
  if (!contract.fromQuoteId) return null
  const [q] = await db.select().from(quotes).where(and(eq(quotes.id, contract.fromQuoteId), isNull(quotes.deletedAt))).limit(1)
  if (!q || q.status === 'Signed' || !awaitsPick(q)) return null
  const g = gradesOf(q)
  return g ? { quoteId: q.id, number: q.number, names: g.names, noun: g.noun } : null
}
/** The refusal a list's Signed or an upload without a grade says (invented copy). */
export const gradeToSignRule = (o: { number: string; names: [string, string]; noun: string }) => `${o.number} offers ${gradeLabel(o, 1)} and ${gradeLabel(o, 2)} — ${PICK_RULE.charAt(0).toLowerCase()}${PICK_RULE.slice(1)}: mark it signed from the contract, which asks which one the client chose`
