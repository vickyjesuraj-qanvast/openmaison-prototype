'use server'

import { revalidatePath } from 'next/cache'
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadAssignees, members, notifications, paymentsOut, supplierBills, vendors, type SupplierBill } from '@/lib/db/schema'
import { fetchViewer } from '@/lib/leads/visibility'
import type { Viewer } from '@/lib/leads/assign-policy'
import { runsMoney } from '@/lib/settings/roles'
import { workspaceRefusal } from '@/lib/settings/desk'
import { notify } from '@/lib/notifications/emit'
import { dropLeadEvents } from '@/lib/leads/events'
import {
  CHECK_ANSWER_RULE, CHECK_ASK_RULE, CHECK_CLEAR_RULE, CHECK_NOBODY, CHECK_NOTE_MAX, CHECK_OVERHEAD_RULE, CHECK_PAID_RULE, CHECK_WHO_RULE,
  asksCheck, checkFromLog, checkersFor, isCheckState, parseCheckLog, splitChanged, type BillCheckEntry, type CheckCols,
} from '@/lib/finance/bill-check'
import { askBillApproval, billWaitFor } from '@/lib/finance/bill-wait'
import { financeHref, forCosts, isRefusal, logCost, moneyHref, moneyWords, touchCosts, type ProjectCtx, type Refusal } from '@/lib/finance/server'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/*
 * (UAT round 4 — rows 561 · 361, his pick 2026-11-01, as recommended: "a check, not a second approval") A supplier bill sent to the project's
 * person in charge to check — on the server. The rules are lib/finance/bill-check.ts's; every refusal is `{ error: <the rule> }`, every step
 * answers with an Undo, writes its Activity line on a project (a money line) and its bell row each way: the member asked hears the ask
 * (`bill_check`), whoever asked hears the answer (`bill_checked`). A changed amount reads C8's rule again (lib/finance/bill-wait.ts): over the
 * limit, an Owner's or an Admin's OK follows before it is paid. Single statements, never a transaction (S06's lesson for money writes).
 */

const BILL_GONE = 'This bill is not there any more'
const words = (v: string | null | undefined, max: number) => { const t = (v ?? '').trim().replace(/\s+/g, ' ').slice(0, max); return t || null }
const msOf = (d: Date | null | undefined) => (d ? d.getTime() : null)
const dateOf = (n: number | null | undefined) => (n == null ? null : new Date(n))

type Scope = { b: SupplierBill; ctx: ProjectCtx | null; viewer: Viewer; paid: number; vendor: string; team: string[] | null }
/** The bill, after the project's two checks (Who sees leads, then its money); an overhead bill: the books' keepers — and the member asked to check
    it, who reads it to answer. */
async function forBill(id: string): Promise<Scope | Refusal> {
  const [b] = await db.select().from(supplierBills).where(and(eq(supplierBills.id, id ?? ''), isNull(supplierBills.deletedAt))).limit(1)
  if (!b) return { error: BILL_GONE }
  let ctx: ProjectCtx | null = null
  let viewer: Viewer
  let team: string[] | null = null
  if (b.projectId) {
    const c = await forCosts(b.projectId); if (isRefusal(c)) return c
    ctx = c; viewer = c.viewer
    /* the members in the order they joined — the first is the person in charge */
    team = (await db.select({ m: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, c.p.leadId))
      .orderBy(asc(sql`coalesce(${leadAssignees.assignedAt}, 0)`), asc(leadAssignees.id))).map((r) => r.m)
  } else {
    viewer = await fetchViewer()
    if (!runsMoney(viewer.role) && b.checkOf !== viewer.id) return { error: CHECK_OVERHEAD_RULE }
  }
  const paid = (await db.select({ a: paymentsOut.amountMinor }).from(paymentsOut).where(and(eq(paymentsOut.billId, b.id), isNull(paymentsOut.reversedAt)))).reduce((x, r) => x + r.a, 0)
  const vendor = (await db.select({ n: vendors.name }).from(vendors).where(eq(vendors.id, b.vendorId)).limit(1))[0]?.n ?? 'The vendor'
  return { b, ctx, viewer, paid, vendor, team }
}
const nameOf = async (id: string | null | undefined) => (id ? (await db.select({ n: members.name }).from(members).where(eq(members.id, id)).limit(1))[0]?.n ?? 'Someone' : 'Someone')
/** Where a bill's bell row opens: its project's Payments on it (with its step), else Finance › Money out › Supplier bills on it. */
const billHref = (s: Pick<Scope, 'b' | 'ctx'>, step?: 'check') => (s.ctx ? `${moneyHref(s.ctx.p.id, s.b.id)}${step ? `&do=${step}` : ''}` : financeHref('bills', s.b.id))
function touch(s: Pick<Scope, 'ctx'>) {
  touchCosts(s.ctx?.p)
  revalidatePath('/dashboard')
}

/* ── Undo's token ──────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const withEntry = (json: string | null, e: BillCheckEntry) => JSON.stringify([...parseCheckLog(json), e].slice(-60))
/** Undo's token names the step only: the bill as it was is read back from its own history (`check_log`), never from the token. */
export type CheckUndo = { billId: string; eventId: string | null; step: 'ask' | 'answer' | 'clear'; at: number; asked: string | null; askedBefore: string | null; review: boolean }

/** Drop the bell rows a step raised (by kind, the bill's link and the member), after `since`. */
async function dropRows(kind: string, s: Pick<Scope, 'b' | 'ctx'>, memberId: string | null, since?: number) {
  if (!memberId) return
  const hrefs = [billHref(s), billHref(s, 'check')]
  await db.delete(notifications).where(and(eq(notifications.kind, kind), inArray(notifications.href, hrefs), eq(notifications.memberId, memberId),
    since ? sql`${notifications.createdAt} >= ${Math.floor(since / 1000)}` : undefined))
}

/* ── Ask ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

export type CheckAsk = { billId: string; memberId: string }
export type CheckAsked = { billId: string; reference: string; vendor: string; memberId: string; member: string }
/**
 * Ask a member to check one bill or several (the central page's checklist — each bill to its own member). A bill already with that member is
 * left as it is; one with someone else moves to the new member. What can't be asked is answered per bill (`skipped`), never silently.
 */
export async function askBillCheck(o: { asks: CheckAsk[]; note?: string | null }): Promise<{ asked: CheckAsked[]; skipped: { billId: string; why: string }[]; undo: CheckUndo[] } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  const asks = (o?.asks ?? []).filter((a) => a && typeof a.billId === 'string' && typeof a.memberId === 'string').slice(0, 50)
  if (!asks.length) return { error: 'Pick a bill to check' }
  const note = words(o?.note, CHECK_NOTE_MAX)
  const people = (await db.select({ id: members.id, role: members.role, active: members.isActive, name: members.name }).from(members)).map((m) => ({ ...m, active: m.active !== false }))
  const asked: CheckAsked[] = [], skipped: { billId: string; why: string }[] = [], undo: CheckUndo[] = []
  for (const a of asks) {
    const s = await forBill(a.billId)
    if (isRefusal(s)) { skipped.push({ billId: a.billId, why: s.error }); continue }
    if (!asksCheck(s.viewer, s.team)) { skipped.push({ billId: a.billId, why: s.ctx ? CHECK_ASK_RULE : CHECK_OVERHEAD_RULE }); continue }
    if (s.paid > 0) { skipped.push({ billId: a.billId, why: CHECK_PAID_RULE }); continue }
    const can = checkersFor({ teamIds: s.team, askerId: s.viewer.id, people })
    if (!can.length) { skipped.push({ billId: a.billId, why: CHECK_NOBODY }); continue }
    if (!can.includes(a.memberId)) { skipped.push({ billId: a.billId, why: CHECK_WHO_RULE }); continue }
    const member = people.find((p) => p.id === a.memberId)?.name ?? 'A member'
    if (s.b.checkState === 'asked' && s.b.checkOf === a.memberId) { skipped.push({ billId: a.billId, why: `${member} is checking it already` }); continue }   // invented copy
    const now = new Date()
    await db.update(supplierBills).set({
      checkOf: a.memberId, checkAskedBy: s.viewer.id, checkAskedAt: now, checkNote: note, checkState: 'asked', checkAnsweredAt: null, checkRemark: null, checkFromMinor: null,
      checkLog: withEntry(s.b.checkLog, { at: now.getTime(), by: s.viewer.id, kind: 'asked', of: a.memberId, note }),
    }).where(eq(supplierBills.id, s.b.id))
    /* moved from another member: their bell row for it is answered */
    if (s.b.checkState === 'asked' && s.b.checkOf) await dropRows('bill_check', s, s.b.checkOf)
    const eventId = s.ctx ? await logCost(s.ctx, 'project_bill_check_asked', { id: s.b.id, title: s.b.reference, vendor: s.vendor, to: moneyWords(s.b.totalMinor), of: member, note }, s.viewer.id) : null
    const asker = await nameOf(s.viewer.id)
    await notify('bill_check', [a.memberId], { title: `${asker} asks you to check ${possessive(s.vendor)} bill ${s.b.reference}`, body: `${moneyWords(s.b.totalMinor)}${s.ctx ? ` · ${s.ctx.p.name}` : ' · the studio’s overhead'}${note ? ` — “${note}”` : ''}`,
      href: billHref(s, 'check'), leadId: s.ctx?.p.leadId ?? null, actorId: s.viewer.id,
      fields: { '{bill}': s.b.reference, '{vendor}': s.vendor, '{amount}': moneyWords(s.b.totalMinor), '{note}': note ? ` — “${note}”` : '' } })
    touch(s)
    asked.push({ billId: s.b.id, reference: s.b.reference, vendor: s.vendor, memberId: a.memberId, member })
    undo.push({ billId: s.b.id, eventId, step: 'ask', at: now.getTime(), asked: a.memberId, askedBefore: s.b.checkState === 'asked' ? s.b.checkOf : null, review: false })
  }
  if (!asked.length) return { error: skipped[0]?.why ?? 'Nothing to ask' }
  return { asked, skipped, undo }
}

/* ── Answer ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

export type CheckAnswer = { answer: 'checked' | 'not_right'; totalMinor?: number | null; remark?: string | null }
/**
 * The member asked answers: the amount as it should be (when it changes, the total before it is kept and shown struck; the GST keeps its share),
 * a remark, and Checked — or Not right, with the remark, back to whoever asked. A changed amount reads C8 again: `waits` = it now waits for an
 * Owner's or an Admin's OK before it is paid, in words.
 */
export async function answerBillCheck(billId: string, a: CheckAnswer): Promise<{ sentence: string; undo: CheckUndo; waits?: string } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }
  const s = await forBill(billId); if (isRefusal(s)) return s
  if (!(s.b.checkState === 'asked' && s.b.checkOf === s.viewer.id)) return { error: s.b.checkState === 'asked' ? CHECK_ANSWER_RULE : 'Nobody is asked to check it now' }
  if (s.paid > 0) return { error: CHECK_PAID_RULE }
  const answer = a?.answer === 'not_right' ? 'not_right' : 'checked'
  const remark = words(a?.remark, CHECK_NOTE_MAX)
  if (answer === 'not_right' && !remark) return { error: 'Say what isn’t right' }   // invented copy
  const total = a?.totalMinor == null ? s.b.totalMinor : Math.round(Number(a.totalMinor))
  if (!(total > 0)) return { error: 'Enter the bill’s total' }
  const changed = total !== s.b.totalMinor
  const now = new Date()
  let log = s.b.checkLog
  if (changed) log = withEntry(log, { at: now.getTime(), by: s.viewer.id, kind: 'changed', fromMinor: s.b.totalMinor, toMinor: total,
    was: { subtotalMinor: s.b.subtotalMinor, gstMinor: s.b.gstMinor, approvalWhy: s.b.approvalWhy, approvedBy: s.b.approvedBy, approvedAt: msOf(s.b.approvedAt) } })
  log = withEntry(log, { at: now.getTime(), by: s.viewer.id, kind: answer, note: remark })
  /* (S44R, C8) the checked amount reads the rule again — its OK goes with a changed amount, as an edit's does (cost-actions `updateBill`) */
  const wait = changed ? await billWaitFor(s.viewer, { poId: s.b.poId, totalMinor: total }, s.b.id) : null
  const waitedBefore = !!s.b.approvalWhy && !s.b.approvedAt
  await db.update(supplierBills).set({
    ...(changed ? { totalMinor: total, ...splitChanged(total, s.b), approvalWhy: wait?.why ?? null, approvedBy: null, approvedAt: null, checkFromMinor: s.b.totalMinor } : {}),
    checkState: answer, checkAnsweredAt: now, checkRemark: remark, checkLog: log, updatedBy: s.viewer.id, updatedAt: now,
  }).where(eq(supplierBills.id, s.b.id))
  const eventId = s.ctx ? await logCost(s.ctx, 'project_bill_check_answered', { id: s.b.id, title: s.b.reference, vendor: s.vendor, answer, ...(changed ? { from: moneyWords(s.b.totalMinor) } : {}), to: moneyWords(total), note: remark }, s.viewer.id) : null
  await dropRows('bill_check', s, s.viewer.id)
  const me = await nameOf(s.viewer.id)
  const said = answer === 'not_right' ? `${me} says ${possessive(s.vendor)} bill ${s.b.reference} isn’t right` : `${me} checked ${possessive(s.vendor)} bill ${s.b.reference}`   // invented copy
  if (s.b.checkAskedBy) await notify('bill_checked', [s.b.checkAskedBy], { title: said, body: `${changed ? `${moneyWords(s.b.totalMinor)} → ${moneyWords(total)}` : moneyWords(total)}${remark ? ` — “${remark}”` : ''}`,
    href: billHref(s), leadId: s.ctx?.p.leadId ?? null, actorId: s.viewer.id, fields: { '{bill}': s.b.reference, '{vendor}': s.vendor, '{amount}': moneyWords(total), '{answer}': said, '{note}': remark ? ` — “${remark}”` : '' } })
  const review = !!wait && !waitedBefore
  if (wait && review) await askBillApproval(s, s.b.id, s.b.reference, s.vendor, total, wait, s.viewer.id)
  touch(s)
  const sentence = answer === 'not_right'
    ? `Sent back to ${s.b.checkAskedBy ? await nameOf(s.b.checkAskedBy) : 'whoever asked'} — not right${changed ? `, at ${moneyWords(total)}` : ''}`
    : `${possessive(s.vendor)} bill ${s.b.reference} checked${changed ? ` — now ${moneyWords(total)}, was ${moneyWords(s.b.totalMinor)}` : ''}`   // invented copy
  return { sentence, undo: { billId: s.b.id, eventId, step: 'answer', at: now.getTime(), asked: s.b.checkAskedBy, askedBefore: null, review }, ...(wait ? { waits: wait.words } : {}) }
}

/* ── Take it back / clear it ──────────────────────────────────────────────────────────────────────────────────────────────────── */

/** Whoever asked (Owners, Admins, Accounting too) takes a waiting check back, or clears a "Not right" once the bill is put right. */
export async function clearBillCheck(billId: string): Promise<{ sentence: string; undo: CheckUndo } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }
  const s = await forBill(billId); if (isRefusal(s)) return s
  const state = isCheckState(s.b.checkState) ? s.b.checkState : null
  if (!state || state === 'checked') return { error: 'Nothing waits on a check' }
  if (!(s.b.checkAskedBy === s.viewer.id || runsMoney(s.viewer.role))) return { error: CHECK_CLEAR_RULE }
  const now = new Date()
  await db.update(supplierBills).set({
    checkOf: null, checkAskedBy: null, checkAskedAt: null, checkNote: null, checkState: null, checkAnsweredAt: null, checkRemark: null, checkFromMinor: null,
    checkLog: withEntry(s.b.checkLog, { at: now.getTime(), by: s.viewer.id, kind: 'cleared' }),
  }).where(eq(supplierBills.id, s.b.id))
  if (state === 'asked') await dropRows('bill_check', s, s.b.checkOf)
  touch(s)
  const who = await nameOf(s.b.checkOf)
  return { sentence: state === 'asked' ? `Check taken back — ${who} isn’t asked any more` : `Check cleared on ${possessive(s.vendor)} bill ${s.b.reference}`, undo: { billId: s.b.id, eventId: null, step: 'clear', at: now.getTime(), asked: null, askedBefore: null, review: false } }   // invented copy
}

/** An Undo that puts a waiting check back: its member has the ask in their bell again. */
async function askAgain(s: Scope, was: CheckCols) {
  const [b] = await db.select({ t: supplierBills.totalMinor }).from(supplierBills).where(eq(supplierBills.id, s.b.id)).limit(1)
  const asker = await nameOf(was.askedBy)
  await notify('bill_check', [was.of], { title: `${asker} asks you to check ${possessive(s.vendor)} bill ${s.b.reference}`, body: `${moneyWords(b?.t ?? s.b.totalMinor)}${was.note ? ` — “${was.note}”` : ''}`,
    href: billHref(s, 'check'), leadId: s.ctx?.p.leadId ?? null, actorId: was.askedBy })
}

/* ── Undo ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** Undo, right after: the bill as it was, the step's Activity line and the bell rows it raised. Only whoever took the step, and only while
    nothing is paid on it and nothing else moved its check since. */
export async function undoBillCheck(u: CheckUndo): Promise<{ ok: true } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }
  const s = await forBill(u?.billId ?? ''); if (isRefusal(s)) return s
  if (s.paid > 0) return { error: CHECK_PAID_RULE }
  /* the step's own stamp (seconds on the record) must still be the latest — nothing moved the check since */
  const stamp = u.step === 'answer' ? msOf(s.b.checkAnsweredAt) : u.step === 'ask' ? msOf(s.b.checkAskedAt) : null
  const log = parseCheckLog(s.b.checkLog)
  const before = log.filter((e) => e.at < u.at)
  const was = checkFromLog(before)
  const mine = u.step === 'answer' ? s.b.checkOf === s.viewer.id && (s.b.checkState === 'checked' || s.b.checkState === 'not_right')
    : u.step === 'ask' ? s.b.checkAskedBy === s.viewer.id && s.b.checkState === 'asked'
      : s.b.checkState === null && (was?.askedBy === s.viewer.id || runsMoney(s.viewer.role))
  const stepped = log.some((e) => e.at === u.at && e.by === s.viewer.id)
  if (!mine || !stepped || (stamp !== null && Math.floor(stamp / 1000) !== Math.floor(u.at / 1000))) return { error: 'The check moved on since — it can’t be undone now' }   // invented copy
  /* an answer's changed amount comes back from the bill's own history — the total, its split and its OK as they were */
  const change = u.step === 'answer' ? log.find((e) => e.kind === 'changed' && e.at === u.at) ?? null : null
  await db.update(supplierBills).set({
    ...(change?.was && change.fromMinor ? { totalMinor: change.fromMinor, subtotalMinor: change.was.subtotalMinor, gstMinor: change.was.gstMinor, approvalWhy: change.was.approvalWhy, approvedBy: change.was.approvedBy, approvedAt: dateOf(change.was.approvedAt) } : {}),
    checkOf: was?.of ?? null, checkAskedBy: was?.askedBy ?? null, checkAskedAt: dateOf(was?.askedAt), checkNote: was?.note ?? null, checkState: was?.state ?? null,
    checkAnsweredAt: dateOf(was?.answeredAt), checkRemark: was?.remark ?? null, checkFromMinor: was?.fromMinor ?? null, checkLog: before.length ? JSON.stringify(before) : null,
  }).where(eq(supplierBills.id, s.b.id))
  if (u.eventId) await dropLeadEvents([u.eventId])
  if (u.step === 'ask') {
    await dropRows('bill_check', s, u.asked, u.at)
    if (was?.state === 'asked') await askAgain(s, was)   // moved back to the member it was with: they hear it again
  } else if (u.step === 'answer') {
    await dropRows('bill_checked', s, u.asked, u.at)
    if (u.review) await db.delete(notifications).where(and(eq(notifications.kind, 'bill_review'), sql`${notifications.href} like ${`%${s.b.id}%`}`, sql`${notifications.createdAt} >= ${Math.floor(u.at / 1000)}`))
    if (was?.state === 'asked') await askAgain(s, was)   // the member asked has the ask in their bell again
  } else if (was?.state === 'asked') await askAgain(s, was)
  touch(s)
  return { ok: true }
}
