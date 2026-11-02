import 'server-only'
import { and, asc, eq, gte } from 'drizzle-orm'
import { db } from '@/lib/db'
import { notifications, quoteItems, quotes, type Quote } from '@/lib/db/schema'
import { notify } from '@/lib/notifications/emit'
import { leadMemberIds } from '@/lib/notifications/queries'
import { money2 } from './math'
import { awaitsPick, choseWords, gradeLabel, gradesOf, isGradeNo, PICK_RULE, type GradeNo, type QuoteGrades } from './grades'
import { quoteAmounts, settleGrades } from './grades-server'

/*
 * (UAT round 2026-11-01, wave C — item 1: rows 412 · 614 · 615 · 499 · 590 · 513 · 580, Urban Home's Q-N5; his option B, answer a) The client's
 * pick between a quote's two grades, kept on the quote — whoever records it: the client on the confirmation link, on the signing page (an
 * agreement, a set, its quote layer) or in the portal; the studio by hand when the client said yes off the link (Mark as confirmed · Mark as
 * signed · the Won step). From the pick on the quote IS that grade (lib/quotes/grades.ts `asQuoted`): its amount, its schedule, its signed total,
 * the contract value and the project's billing. One record (`grade_pick` and its who and when) — Activity and the bell read it.
 */

/** A grade as sent by a page or a dialog: 1 · 2, else none. */
export const gradeOf = (v: unknown): GradeNo | null => { const n = typeof v === 'string' ? Number(v) : v; return isGradeNo(n) ? n : null }

/** What a dialog asks when a quote waits for its client's pick: the two grades (names, what they grade) and each one's grand total. */
export type PickAsk = { names: [string, string]; noun: string; client: string; amounts: [number, number] }
/** The ask for a quote that offers two grades and has no pick — null for any other quote (nothing to ask). */
export async function pickAskOf(q: Quote, client: string): Promise<PickAsk | null> {
  const g = gradesOf(q)
  if (!g || !awaitsPick(q)) return null
  const lines = await db.select().from(quoteItems).where(eq(quoteItems.quoteId, q.id)).orderBy(asc(quoteItems.position))
  const one = quoteAmounts({ ...q, gradePick: 1 }, lines).amountMinor
  const two = quoteAmounts({ ...q, gradePick: 2 }, lines).amountMinor
  return { names: g.names, noun: g.noun, client, amounts: [one, two] }
}

/** The refusal a yes without a pick answers with, and the ask to show (the house `{ error }`, carrying what the dialog needs). */
export type PickRefusal = { error: string; pick: PickAsk }
export const pickRefusal = (ask: PickAsk): PickRefusal => ({ error: PICK_RULE, pick: ask })

/** The pick fields as they stand — what an Undo puts back. */
export type PickWas = { pick: number | null; at: number | null; by: string | null; markedBy: string | null }
export const pickWasOf = (q: Pick<Quote, 'gradePick' | 'gradePickedAt' | 'gradePickedBy' | 'gradeMarkedBy'>): PickWas => ({ pick: q.gradePick ?? null, at: q.gradePickedAt ? q.gradePickedAt.getTime() : null, by: q.gradePickedBy ?? null, markedBy: q.gradeMarkedBy ?? null })

/** The quote's two stored amounts after its pick moved (the chosen grade's, or the first's and the second's while none is chosen). */
async function settleAmounts(quoteId: string): Promise<{ amountMinor: number; amount2Minor: number | null }> {
  const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId)).limit(1)
  if (!q) return { amountMinor: 0, amount2Minor: null }
  const lines = await settleGrades(q, await db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(asc(quoteItems.position)))
  const a = quoteAmounts(q, lines)
  await db.update(quotes).set(a).where(eq(quotes.id, quoteId))
  return a
}

/**
 * Keep the client's pick: the grade, who chose it (the client's name — typed on the link, signed, or the lead's), when, and the member who
 * recorded it by hand (null on the client's own pages); then the quote's amount is the chosen grade's. The quote's members (and whoever made it)
 * hear it — "Vivien chose E0 board". A quote that offers one price, or whose client already chose, is left as it is (returns false).
 */
export async function recordGradePick(quoteId: string, grade: GradeNo, o: { by: string; markedBy: string | null; at?: Date; /** false: the caller's own notice says it (the client's confirmation, a signature) — one bell row for one moment */ tell?: boolean }): Promise<{ recorded: boolean; amountMinor: number; grades: QuoteGrades | null }> {
  const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId)).limit(1)
  const g = q ? gradesOf(q) : null
  if (!q || !g || !awaitsPick(q)) return { recorded: false, amountMinor: q?.amountMinor ?? 0, grades: g }
  const at = o.at ?? new Date()
  const by = o.by.trim().slice(0, 80) || 'The client'
  await db.update(quotes).set({ gradePick: grade, gradePickedAt: at, gradePickedBy: by, gradeMarkedBy: o.markedBy, updatedAt: at }).where(eq(quotes.id, quoteId))
  const { amountMinor } = await settleAmounts(quoteId)
  const who = by.split(/\s+/)[0] ?? by
  if (o.tell !== false) await notify('grade_chosen', [...await leadMemberIds(q.leadId), ...(q.createdBy ? [q.createdBy] : [])], {
    title: choseWords(who, g, grade),
    body: `Quote ${q.number} · ${money2(amountMinor)} with GST${o.markedBy ? ' · recorded by the studio' : ''}`,   // (invented copy)
    href: `/quotes/${quoteId}`, leadId: q.leadId, quoteId, actorId: o.markedBy,
  })
  return { recorded: true, amountMinor, grades: g }
}

/** Put a quote's pick back as it was (an Undo of a mark), or clear it (Revise — the new version is chosen again); its amounts follow. The bell
    row a pick raised goes with it when `since` is given (an Undo). */
export async function restoreGradePick(quoteId: string, was: PickWas | null, since?: number): Promise<void> {
  const pick = was && isGradeNo(was.pick) ? was.pick : null
  await db.update(quotes).set({ gradePick: pick, gradePickedAt: pick && was?.at ? new Date(was.at) : null, gradePickedBy: pick ? was?.by?.slice(0, 80) ?? null : null, gradeMarkedBy: pick ? was?.markedBy?.slice(0, 64) ?? null : null }).where(eq(quotes.id, quoteId))
  await settleAmounts(quoteId)
  if (typeof since === 'number' && Number.isFinite(since)) await db.delete(notifications).where(and(eq(notifications.quoteId, quoteId), eq(notifications.kind, 'grade_chosen'), gte(notifications.createdAt, new Date(since - 1000))))
}

/** "E0 board" — a pick's words for a snackbar. */
export const pickedWords = (g: QuoteGrades, n: GradeNo) => gradeLabel(g, n)

/** (wave C — item 1) What a signing page offers for the quote an agreement names, while its client hasn't chosen: the two grades, the graded
    trades and each grade's grand total — the graded trades' own sums stay off a signing page (its quote's print decides those). Null otherwise. */
export async function gradesToSign(c: { fromQuoteId: string | null }): Promise<{ names: [string, string]; noun: string; trades: string[]; amounts: [number, number]; graded: null } | null> {
  if (!c.fromQuoteId) return null
  const [q] = await db.select().from(quotes).where(eq(quotes.id, c.fromQuoteId)).limit(1)
  if (!q || q.deletedAt || q.status === 'Signed' || !awaitsPick(q)) return null
  const g = gradesOf(q)
  const ask = await pickAskOf(q, '')
  return g && ask ? { names: g.names, noun: g.noun, trades: g.trades, amounts: ask.amounts, graded: null } : null
}
