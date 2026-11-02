import 'server-only'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { members, quotePaymentChanges, type QuotePaymentChange } from '@/lib/db/schema'
import { fetchQuoteRules } from '@/lib/settings/queries'
import { answersPaymentAsks } from '@/lib/settings/types'
import { parseChangeRows, type AskStatus, type PaymentAsk, type PaymentAskView } from './payment-changes'

/* (UAT round 2026-11-01, rows 554 · 642) The reads behind a quote's payment asks — the editor's, the Dashboard's, the Activity feeds'. */

const isAskStatus = (s: string): s is AskStatus => s === 'pending' || s === 'approved' || s === 'sent_back' || s === 'withdrawn'
/** A stored ask, with the names its sentences need. */
export function askOf(c: QuotePaymentChange, nameOf: (id: string | null) => string | null): PaymentAsk {
  return {
    id: c.id, status: isAskStatus(c.status) ? c.status : 'pending', rows: parseChangeRows(c.rowsJson), prev: parseChangeRows(c.prevJson), note: c.note,
    byId: c.byId, by: nameOf(c.byId), at: c.at.getTime(),
    answeredById: c.answeredBy, answeredBy: nameOf(c.answeredBy), answeredAt: c.answeredAt?.getTime() ?? null, answerNote: c.answerNote,
  }
}
async function namer(): Promise<(id: string | null) => string | null> {
  const team = await db.select({ id: members.id, name: members.name }).from(members)
  const by = new Map(team.map((m) => [m.id, m.name]))
  return (id) => (id ? by.get(id) ?? null : null)
}

/** Every change a quote's schedule went through, newest first — the quote's Activity and the lead's read them. */
export async function fetchPaymentChanges(quoteIds: string[]): Promise<QuotePaymentChange[]> {
  if (!quoteIds.length) return []
  return db.select().from(quotePaymentChanges).where(inArray(quotePaymentChanges.quoteId, quoteIds)).orderBy(desc(quotePaymentChanges.at))
}

/**
 * The quote's ask, as this member sees it: the one waiting (anyone's — there is one at a time), else this member's own latest answered ask (their
 * answer, until they dismiss it on the page). `canAnswer` — an Owner's or an Admin's; `locked` — the studio locks the schedule for this member.
 */
export async function fetchPaymentAskView(quoteId: string, viewer: { id: string | null; role: string | null | undefined }, changes?: QuotePaymentChange[]): Promise<PaymentAskView> {
  const [rules, list, nameOf] = await Promise.all([fetchQuoteRules(), changes ? Promise.resolve(changes) : fetchPaymentChanges([quoteId]), namer()])
  const asks = list.filter((c) => c.quoteId === quoteId && c.kind === 'ask')
  const pending = asks.find((c) => c.status === 'pending')
  const answered = viewer.id ? asks.filter((c) => c.byId === viewer.id && (c.status === 'approved' || c.status === 'sent_back')).sort((a, b) => (b.answeredAt?.getTime() ?? 0) - (a.answeredAt?.getTime() ?? 0))[0] : undefined
  const ask = pending ?? answered ?? null
  const canAnswer = answersPaymentAsks(viewer.role)
  return { ask: ask ? askOf(ask, nameOf) : null, canAnswer, meId: viewer.id, locked: rules.paymentLock && !canAnswer }
}

/** The asks waiting for an Owner or an Admin, studio-wide — the Dashboard's Approvals read them. */
export async function fetchPendingPaymentAsks(): Promise<QuotePaymentChange[]> {
  return db.select().from(quotePaymentChanges).where(and(eq(quotePaymentChanges.kind, 'ask'), eq(quotePaymentChanges.status, 'pending'))).orderBy(desc(quotePaymentChanges.at))
}
