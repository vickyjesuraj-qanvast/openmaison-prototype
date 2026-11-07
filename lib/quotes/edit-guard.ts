import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads, quoteItems, quotes } from '@/lib/db/schema'
import { refuse, type Refusal } from '@/lib/company/template-rules'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { keepsItsLines, linesLockRule } from '@/lib/quotes/policy'
import { QUOTE_ARCHIVED_RULE, QUOTE_DELETED_RULE, QUOTE_LEAD_DELETED_RULE, QUOTE_LINE_GONE_RULE, QUOTE_REACH_RULE } from '@/lib/quotes/edit-words'

/**
 * (Cut 8 2026-11-05 — Yash's condition on rbh2, built on Vicky's word) ONE ANSWER FOR EVERY EDITOR SAVE ON A QUOTE THAT CAN'T TAKE IT.
 * An autosave (General info, an Items cell, Terms / Notes, the payment schedule) keeps trying while the page is open — but only after a network
 * failure or a server error. A quote that changed under the page (deleted, archived, its lead gone or out of the member's reach, or confirmed /
 * signed elsewhere) must answer `{ error: <the rule> }`, never throw: a production server action's throw arrives redacted and reads as a
 * failure to retry, so the header said "retrying" for ever while the edit could never land. Every editor write asks here first (after the
 * role's own `deskRefusal`), and the screen says "Not saved — <the rule>" and stops.
 *
 * `lock` — the write changes what the client agreed (the lines, the texts, the details, the schedule): Confirmed and Signed refuse it too
 * (card c06 · B14 · Cut 8's c6p). A fold or the table's own view changes nothing the client agreed and passes the lock (never the rest).
 */
export async function quoteEditRefusal(quoteId: unknown, o: { lock?: boolean } = {}): Promise<Refusal | null> {
  const id = typeof quoteId === 'string' ? quoteId : ''
  const [q] = id ? await db.select({ status: quotes.status, kind: quotes.kind, leadId: quotes.leadId, archivedAt: quotes.archivedAt, deletedAt: quotes.deletedAt }).from(quotes).where(eq(quotes.id, id)).limit(1) : []
  if (!q || q.deletedAt) return refuse(QUOTE_DELETED_RULE)
  const [l] = await db.select({ deletedAt: leads.deletedAt }).from(leads).where(eq(leads.id, q.leadId)).limit(1)
  if (!l || l.deletedAt) return refuse(QUOTE_LEAD_DELETED_RULE)
  if (q.archivedAt) return refuse(QUOTE_ARCHIVED_RULE)
  if (!(await canOpenLead(await fetchViewer(), q.leadId))) return refuse(QUOTE_REACH_RULE)
  if (o.lock && keepsItsLines(q.status)) return refuse(linesLockRule(q.status, q.kind === 'variation'))
  return null
}

/** The same answer for a write named by one of the quote's lines — a line gone with its quote (deleted for good) or on its own says so. */
export async function lineEditRefusal(itemId: unknown, o: { lock?: boolean } = {}): Promise<Refusal | null> {
  const id = typeof itemId === 'string' ? itemId : ''
  const [i] = id ? await db.select({ quoteId: quoteItems.quoteId }).from(quoteItems).where(eq(quoteItems.id, id)).limit(1) : []
  if (!i) return refuse(QUOTE_LINE_GONE_RULE)
  return quoteEditRefusal(i.quoteId, o)
}

/**
 * (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`: "Read-only: the write guard is unchanged") Who sees leads on the quote writes that ask nothing else of a quote:
 * a member who reads a quote only because it waits on them (lib/quotes/review-reach.ts) answers it — `approveQuote`, `requestQuoteChanges` and Approve's
 * Undo — and every other write stays refused here, in the house's words. The lock, the archive and the delete keep their own rules in their own actions.
 */
export async function quoteReachRefusal(quoteId: unknown): Promise<Refusal | null> {
  const id = typeof quoteId === 'string' ? quoteId : ''
  const [q] = id ? await db.select({ leadId: quotes.leadId }).from(quotes).where(eq(quotes.id, id)).limit(1) : []
  if (!q) return null   // gone: the action's own "not there" answers
  return (await canOpenLead(await fetchViewer(), q.leadId)) ? null : refuse(QUOTE_REACH_RULE)
}
/** The same answer for a write named by one of the quote's lines. */
export async function lineReachRefusal(itemId: unknown): Promise<Refusal | null> {
  const id = typeof itemId === 'string' ? itemId : ''
  const [i] = id ? await db.select({ quoteId: quoteItems.quoteId }).from(quoteItems).where(eq(quoteItems.id, id)).limit(1) : []
  return i ? quoteReachRefusal(i.quoteId) : null
}
