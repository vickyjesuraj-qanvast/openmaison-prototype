'use server'

import { randomUUID } from 'node:crypto'
import { and, asc, eq, gte, isNull } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { leads, members, notifications, quotePaymentChanges, quotePayments, quotes, type QuotePayment } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'
import { revalidateLead } from '@/lib/leads/queries'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { notify } from '@/lib/notifications/emit'
import { studioRunnerIds } from '@/lib/notifications/queries'
import { fetchQuoteRules } from '@/lib/settings/queries'
import { answersPaymentAsks } from '@/lib/settings/types'
import { fetchPaymentSplits } from '@/lib/company/payment-templates'
import { deskRefusal } from '@/lib/quotes/desk'
import { findSplit, scheduleAnchors, splitRows, withEstimates, type PaymentRow } from '@/lib/quotes/payments'
import {
  ASK_ANSWER_RULE, ASK_GONE, ASK_NOTE, ASK_SHARES, ASK_WAITING, CHANGED_SINCE, NOT_STUDIO_SPLIT,
  askShares, askSplitWord, changeRowsOf, cleanChangeRows, parseChangeRows, paymentRowsOf, sameSchedule, type ChangeKind, type ChangeRow, type PaymentAsk,
} from '@/lib/quotes/payment-changes'
import { askOf } from '@/lib/quotes/payment-changes-server'
import type { Refusal } from '@/lib/company/template-rules'
import { keepsItsLines, linesLockRule } from '@/lib/quotes/policy'   // (Cut 8 2026-11-05 — c6p) the client signed its split too

/*
 * (UAT round 2026-11-01, rows 554 · 642 — Style ID: "a formal change request workflow requiring admin or management approval before any payment
 * schedule modifications can be applied"; Urban Home's Q-B2: "they can only pick from options an admin sets … changing them needs approval") ·
 * (row 414) a rule's move. While Settings › Quotes & pricing locks the payment schedule, a member who is not an Owner or an Admin:
 *   · picks one of the studio's schedules (made by an Owner or an Admin, or one of the seeded four) — kept, with Undo;
 *   · asks to change it — the schedule they want and why; an Owner or an Admin approves it (the schedule changes, with Undo) or sends it back
 *     with a note; the asker hears the answer (the bell) and reads it on the quote.
 * Every refusal answers its rule (`{ error }`); every write stamps the quote and refreshes its lead. Words: lib/quotes/payment-changes.ts.
 */

type Me = { id: string; name: string; role: string }
async function me(): Promise<Me> {
  const id = await sessionMemberId()
  const [m] = await db.select({ id: members.id, name: members.name, role: members.role }).from(members).where(eq(members.id, id)).limit(1)
  return { id, name: m?.name ?? 'Someone', role: m?.role ?? '' }
}
/** The quote, if this member may open it (Who sees leads) and it is a live quote with a schedule (a variation order has none). */
async function quoteFor(quoteId: string) {
  const [q] = await db.select().from(quotes).where(and(eq(quotes.id, typeof quoteId === 'string' ? quoteId : ''), isNull(quotes.deletedAt))).limit(1)
  if (!q || q.kind === 'variation' || !(await canOpenLead(await fetchViewer(), q.leadId))) return null
  return q
}
const QUOTE_GONE = 'This quote is not there any more'
/** (Cut 8 2026-11-05 — c6p, Yash's answer on the Cut 7 page, built on Vicky's word) A confirmed or signed quote keeps the schedule the client
    agreed: no pick, no rule's move, no ask and no answer changes it — Revise opens the next version (the editor's own refusal, lib/quotes/edit-guard.ts). */
const agreedRefusal = (q: { status: string; kind: string }): Refusal | null => (keepsItsLines(q.status) ? { error: linesLockRule(q.status, q.kind === 'variation') } : null)
const list = (quoteId: string) => db.select().from(quotePayments).where(eq(quotePayments.quoteId, quoteId)).orderBy(asc(quotePayments.position), asc(quotePayments.createdAt))
async function touch(q: { id: string; leadId: string }): Promise<number> {
  const now = new Date()
  await db.update(quotes).set({ updatedAt: now }).where(eq(quotes.id, q.id))
  revalidateLead(q.leadId); revalidatePath(`/quotes/${q.id}`); revalidatePath(`/quotes/${q.id}/preview`)
  return now.getTime()
}
/** The quote's schedule replaced by these rows, in one write (the schedule section's own replace, without its role rule — each caller has its own). */
async function writeSchedule(quoteId: string, rows: PaymentRow[]): Promise<QuotePayment[]> {
  const now = new Date()
  const values = rows.slice(0, 12).map((r, i) => ({ id: randomUUID(), quoteId, position: i, name: r.name, description: r.description, pct: r.pct, dueKind: r.dueKind, dueAt: r.dueAt, fixedMinor: i === 0 ? r.fixedMinor ?? null : null, fixedLabel: i === 0 && r.fixedMinor ? r.fixedLabel ?? null : null, createdAt: now, updatedAt: now }))
  await db.transaction(async (tx) => {
    await tx.delete(quotePayments).where(eq(quotePayments.quoteId, quoteId))
    if (values.length) await tx.insert(quotePayments).values(values)
  })
  return list(quoteId)
}
/** Where the quote's estimates hang from (the lead's start date and the property's renovation length). */
async function anchorsOf(q: { leadId: string; createdAt: Date; propertyType: string | null }) {
  const [l] = await db.select({ start: leads.estimatedStartDate, propertyType: leads.propertyType }).from(leads).where(eq(leads.id, q.leadId)).limit(1)
  return scheduleAnchors({ estimatedStart: l?.start ?? null, quoteCreated: q.createdAt, propertyType: q.propertyType ?? l?.propertyType ?? null })
}
const now0 = () => new Date()

/* ── a pick of the studio's schedules, and a rule's move (row 414) — both kept, both undone the same way ────────────────────────────── */

export type ScheduleMove = { updatedAt: number; rows: QuotePayment[]; changeId: string }
/**
 * Puts one of the studio's payment templates on the quote and keeps what it replaced. `why`: `pick` — a member the lock keeps out picked it
 * (the schedule section's presets ▾ while locked: the studio's own schedules only); `rule` — the quote's total crossed a template's "use it
 * under S$ X" line and the schedule still was the split it started with (the section checks that before it calls; any member's edit can
 * cross it, and the rule is the studio's, so the lock lets it through — a rule's split is the studio's own, its rule an Owner's or an Admin's).
 */
export async function applyPaymentSplit(quoteId: string, splitId: string, why: 'pick' | 'rule'): Promise<ScheduleMove | Refusal> {
  { const no = await deskRefusal(); if (no) return no }
  const q = await quoteFor(quoteId); if (!q) return { error: QUOTE_GONE }
  { const lk = agreedRefusal(q); if (lk) return lk }   // (Cut 8 — c6p)
  const [who, rules, splits] = await Promise.all([me(), fetchQuoteRules(), fetchPaymentSplits()])
  const split = findSplit(typeof splitId === 'string' ? splitId : '', splits)
  if (!split) return { error: 'That payment schedule is not there any more' }
  const locked = rules.paymentLock && !answersPaymentAsks(who)
  if (locked && !split.byStudio && !(why === 'rule' && split.rule)) return { error: NOT_STUDIO_SPLIT }
  const before = await list(q.id)
  const next = splitRows(split, await anchorsOf(q))
  const rows = await writeSchedule(q.id, next)
  const changeId = randomUUID(), at = now0()
  await db.insert(quotePaymentChanges).values({ id: changeId, quoteId: q.id, kind: why satisfies ChangeKind, status: 'done', rowsJson: JSON.stringify(changeRowsOf(rows)), prevJson: JSON.stringify(changeRowsOf(before)), splitId: split.id, byId: who.id, at })
  return { updatedAt: await touch(q), rows, changeId }
}
/** Undo of a pick or a rule's move: the schedule it replaced, while the schedule is still the one it put there. */
export async function undoPaymentChange(changeId: string): Promise<{ updatedAt: number; rows: QuotePayment[] } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }
  const [c] = await db.select().from(quotePaymentChanges).where(eq(quotePaymentChanges.id, typeof changeId === 'string' ? changeId : '')).limit(1)
  if (!c || c.kind === 'ask' || c.status !== 'done') return { error: 'Nothing to undo' }
  const q = await quoteFor(c.quoteId); if (!q) return { error: QUOTE_GONE }
  { const lk = agreedRefusal(q); if (lk) return lk }   // (Cut 8 — c6p)
  const who = await me()
  if (c.byId !== who.id && !answersPaymentAsks(who)) return { error: 'Only whoever made the change, an Owner or an Admin undoes it' }
  if (!sameSchedule(changeRowsOf(await list(q.id)), parseChangeRows(c.rowsJson))) return { error: CHANGED_SINCE }
  const rows = await writeSchedule(q.id, paymentRowsOf(parseChangeRows(c.prevJson)))
  await db.update(quotePaymentChanges).set({ status: 'undone', answeredBy: who.id, answeredAt: now0() }).where(eq(quotePaymentChanges.id, c.id))
  return { updatedAt: await touch(q), rows }
}

/* ── an ask to change the schedule (rows 554 · 642) ───────────────────────────────────────────────────────────────────────────────── */

const nameMap = async () => { const t = await db.select({ id: members.id, name: members.name }).from(members); const m = new Map(t.map((x) => [x.id, x.name])); return (id: string | null) => (id ? m.get(id) ?? null : null) }
const askHref = (quoteId: string) => `/quotes/${quoteId}?section=payment`

/**
 * A member the lock keeps out asks for a different schedule: the rows they want (a fixed fee first stays as it is; the shares make 100%) and
 * why. One ask waits at a time: their own waiting ask is updated in place; someone else's waiting ask is answered first. The Owners and Admins
 * hear it. An Owner or an Admin, or a studio that doesn't lock the schedule, changes it directly — no ask needed.
 */
export async function askPaymentChange(quoteId: string, input: { rows: ChangeRow[]; note: string }): Promise<{ ask: PaymentAsk } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }
  const q = await quoteFor(quoteId); if (!q) return { error: QUOTE_GONE }
  { const lk = agreedRefusal(q); if (lk) return lk }   // (Cut 8 — c6p)
  const [who, rules] = await Promise.all([me(), fetchQuoteRules()])
  if (!rules.paymentLock || answersPaymentAsks(who)) return { error: 'You can change the payment schedule yourself — no ask is needed' }
  const rows = cleanChangeRows(input?.rows)
  const note = typeof input?.note === 'string' ? input.note.replace(/\s+/g, ' ').trim().slice(0, 300) : ''
  if (!rows.length) return { error: 'Add at least one payment' }
  if (Math.abs(askShares(rows) - 100) > 0.01) return { error: ASK_SHARES }
  if (!note) return { error: ASK_NOTE }
  const before = await list(q.id)
  if (sameSchedule(rows, changeRowsOf(before))) return { error: 'That is the schedule the quote has — change a payment first' }
  const nameOf = await nameMap()
  const [waiting] = await db.select().from(quotePaymentChanges).where(and(eq(quotePaymentChanges.quoteId, q.id), eq(quotePaymentChanges.kind, 'ask'), eq(quotePaymentChanges.status, 'pending'))).limit(1)
  if (waiting && waiting.byId !== who.id) return { error: ASK_WAITING(nameOf(waiting.byId) ?? 'Another member') }
  const at = now0()
  const id = waiting?.id ?? randomUUID()
  if (waiting) await db.update(quotePaymentChanges).set({ rowsJson: JSON.stringify(rows), prevJson: JSON.stringify(changeRowsOf(before)), note, at }).where(eq(quotePaymentChanges.id, id))
  else await db.insert(quotePaymentChanges).values({ id, quoteId: q.id, kind: 'ask', status: 'pending', rowsJson: JSON.stringify(rows), prevJson: JSON.stringify(changeRowsOf(before)), note, byId: who.id, at })
  const [lead] = await db.select({ name: leads.name }).from(leads).where(eq(leads.id, q.leadId)).limit(1)
  await notify('payment_change_asked', await studioRunnerIds(), { title: `${who.name} asks to change ${q.number}’s payment schedule to ${askSplitWord(rows)}`, body: lead ? `For ${lead.name} — “${note}”` : `“${note}”`, href: askHref(q.id), leadId: q.leadId, quoteId: q.id, actorId: who.id, fields: { '{note}': note } })
  await touch(q)
  const [c] = await db.select().from(quotePaymentChanges).where(eq(quotePaymentChanges.id, id)).limit(1)
  return { ask: askOf(c!, nameOf) }
}
/** The asker takes their waiting ask back. Undo (`restorePaymentAsk`) puts it back waiting, while nothing else waits. */
export async function withdrawPaymentAsk(askId: string): Promise<{ ok: true } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }
  const [c] = await db.select().from(quotePaymentChanges).where(eq(quotePaymentChanges.id, typeof askId === 'string' ? askId : '')).limit(1)
  if (!c || c.kind !== 'ask' || c.status !== 'pending') return { error: ASK_GONE }
  const q = await quoteFor(c.quoteId); if (!q) return { error: QUOTE_GONE }
  const who = await me()
  if (c.byId !== who.id) return { error: 'Only whoever asked withdraws an ask' }
  const at = now0()
  await db.update(quotePaymentChanges).set({ status: 'withdrawn', answeredBy: who.id, answeredAt: at }).where(eq(quotePaymentChanges.id, c.id))
  await db.delete(notifications).where(and(eq(notifications.quoteId, q.id), eq(notifications.kind, 'payment_change_asked')))   // the bell's ask goes with it (one ask waits at a time, so every such row is this one's)
  await touch(q)
  return { ok: true }
}
export async function restorePaymentAsk(askId: string): Promise<{ ask: PaymentAsk } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }
  const [c] = await db.select().from(quotePaymentChanges).where(eq(quotePaymentChanges.id, typeof askId === 'string' ? askId : '')).limit(1)
  if (!c || c.kind !== 'ask' || c.status !== 'withdrawn') return { error: 'Nothing to undo' }
  const q = await quoteFor(c.quoteId); if (!q) return { error: QUOTE_GONE }
  const who = await me()
  if (c.byId !== who.id) return { error: 'Only whoever asked puts an ask back' }
  const [other] = await db.select({ id: quotePaymentChanges.id }).from(quotePaymentChanges).where(and(eq(quotePaymentChanges.quoteId, q.id), eq(quotePaymentChanges.kind, 'ask'), eq(quotePaymentChanges.status, 'pending'))).limit(1)
  if (other) return { error: 'Another ask is waiting now' }
  await db.update(quotePaymentChanges).set({ status: 'pending', answeredBy: null, answeredAt: null }).where(eq(quotePaymentChanges.id, c.id))
  const rows = parseChangeRows(c.rowsJson)
  await notify('payment_change_asked', await studioRunnerIds(), { title: `${who.name} asks to change ${q.number}’s payment schedule to ${askSplitWord(rows)}`, body: c.note ? `“${c.note}”` : null, href: askHref(q.id), leadId: q.leadId, quoteId: q.id, actorId: who.id, fields: { '{note}': c.note ?? '' } })
  await touch(q)
  return { ask: askOf({ ...c, status: 'pending', answeredBy: null, answeredAt: null }, await nameMap()) }
}

export type AskApproval = { updatedAt: number; rows: QuotePayment[]; ask: PaymentAsk }
/** An Owner or an Admin approves: the quote's schedule becomes the one asked for (its estimates recomputed), and the asker hears it. Undo puts
    the schedule back and the ask waiting again, while the schedule is still the one approved. */
export async function approvePaymentAsk(askId: string): Promise<AskApproval | Refusal> {
  { const no = await deskRefusal(); if (no) return no }
  const who = await me()
  if (!answersPaymentAsks(who)) return { error: ASK_ANSWER_RULE }
  const [c] = await db.select().from(quotePaymentChanges).where(eq(quotePaymentChanges.id, typeof askId === 'string' ? askId : '')).limit(1)
  if (!c || c.kind !== 'ask' || c.status !== 'pending') return { error: ASK_GONE }
  const q = await quoteFor(c.quoteId); if (!q) return { error: QUOTE_GONE }
  { const lk = agreedRefusal(q); if (lk) return lk }   // (Cut 8 — c6p)
  const before = await list(q.id)
  const asked = paymentRowsOf(parseChangeRows(c.rowsJson))
  const rows = await writeSchedule(q.id, withEstimates(asked, await anchorsOf(q)))
  const at = now0()
  await db.update(quotePaymentChanges).set({ status: 'approved', answeredBy: who.id, answeredAt: at, prevJson: JSON.stringify(changeRowsOf(before)) }).where(eq(quotePaymentChanges.id, c.id))
  if (c.byId) await notify('payment_change_answered', [c.byId], { title: `${who.name} approved your change to ${q.number}’s payment schedule`, body: `The schedule is now ${askSplitWord(parseChangeRows(c.rowsJson))}`, href: askHref(q.id), leadId: q.leadId, quoteId: q.id, actorId: who.id, fields: { '{note}': 'approved' } })
  const nameOf = await nameMap()
  return { updatedAt: await touch(q), rows, ask: askOf({ ...c, status: 'approved', answeredBy: who.id, answeredAt: at }, nameOf) }
}
export async function undoPaymentAskApproval(askId: string): Promise<{ updatedAt: number; rows: QuotePayment[]; ask: PaymentAsk } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }
  const who = await me()
  if (!answersPaymentAsks(who)) return { error: ASK_ANSWER_RULE }
  const [c] = await db.select().from(quotePaymentChanges).where(eq(quotePaymentChanges.id, typeof askId === 'string' ? askId : '')).limit(1)
  if (!c || c.kind !== 'ask' || c.status !== 'approved') return { error: 'Nothing to undo' }
  const q = await quoteFor(c.quoteId); if (!q) return { error: QUOTE_GONE }
  { const lk = agreedRefusal(q); if (lk) return lk }   // (Cut 8 — c6p)
  if (!sameSchedule(changeRowsOf(await list(q.id)), parseChangeRows(c.rowsJson))) return { error: CHANGED_SINCE }
  const rows = await writeSchedule(q.id, paymentRowsOf(parseChangeRows(c.prevJson)))
  await db.update(quotePaymentChanges).set({ status: 'pending', answeredBy: null, answeredAt: null }).where(eq(quotePaymentChanges.id, c.id))
  if (c.answeredAt) await db.delete(notifications).where(and(eq(notifications.quoteId, q.id), eq(notifications.kind, 'payment_change_answered'), gte(notifications.createdAt, c.answeredAt)))
  return { updatedAt: await touch(q), rows, ask: askOf({ ...c, status: 'pending', answeredBy: null, answeredAt: null }, await nameMap()) }
}
/** An Owner or an Admin sends the ask back with a note — the schedule stays; the asker hears why. */
export async function sendBackPaymentAsk(askId: string, input: { note: string }): Promise<{ ask: PaymentAsk } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }
  const who = await me()
  if (!answersPaymentAsks(who)) return { error: ASK_ANSWER_RULE }
  const note = typeof input?.note === 'string' ? input.note.replace(/\s+/g, ' ').trim().slice(0, 300) : ''
  if (!note) return { error: 'Say why you’re sending it back' }
  const [c] = await db.select().from(quotePaymentChanges).where(eq(quotePaymentChanges.id, typeof askId === 'string' ? askId : '')).limit(1)
  if (!c || c.kind !== 'ask' || c.status !== 'pending') return { error: ASK_GONE }
  const q = await quoteFor(c.quoteId); if (!q) return { error: QUOTE_GONE }
  const at = now0()
  await db.update(quotePaymentChanges).set({ status: 'sent_back', answeredBy: who.id, answeredAt: at, answerNote: note }).where(eq(quotePaymentChanges.id, c.id))
  if (c.byId) await notify('payment_change_answered', [c.byId], { title: `${who.name} sent back your change to ${q.number}’s payment schedule`, body: `“${note}”`, href: askHref(q.id), leadId: q.leadId, quoteId: q.id, actorId: who.id, fields: { '{note}': note } })
  await touch(q)
  return { ask: askOf({ ...c, status: 'sent_back', answeredBy: who.id, answeredAt: at, answerNote: note }, await nameMap()) }
}

