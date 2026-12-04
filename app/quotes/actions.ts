'use server'

import { randomUUID } from 'node:crypto'
import { and, asc, eq, gte, inArray, isNull, ne } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { leadEvents, members, notifications, projects, quoteItems, quotePayments, quoteVersions, quotes, leads } from '@/lib/db/schema'
import { approverIdOf, choiceBlock, defaultChoice, firstOf, mayApprove, PICK_RULE, type ApprovalChoice, type ApprovalRoute } from '@/lib/quotes/approval-route'   // (UAT round 2026-11-01, item 7)
import { sessionMemberId } from '@/lib/db/session'   // (pending modules S43A) this browser's member, never the standing flag
import { isKnownPropertyType } from '@/lib/leads/property-types'   // (UAT round 2026-11-02, row 655)
import { revalidateLead } from '@/lib/leads/queries'
import { quoteStatuses, type QuoteStatus } from '@/lib/leads/quote-filters'
import { parseSections, serializeSections, type QuoteSectionState } from '@/lib/quotes/sections'
import { fetchNumbering, fetchQuoteApproval, fetchQuoteRules, isApprover, fetchPropertyTypes } from '@/lib/settings/queries'
import { changesPayments, revisionNumber } from '@/lib/settings/types'   // (UAT round 2026-11-01, rows 522 · 554)
import { notify } from '@/lib/notifications/emit'
import { leadMemberIds, studioRunnerIds } from '@/lib/notifications/queries'
import { approverIds } from '@/lib/notifications/approvers'
import { fetchQuotePreview, reviveSnapshot } from '@/lib/templates/queries'
import { offeredOptionalLines } from '@/lib/quotes/confirm-data'   // (S44Q, triage §12.2)
import { cleanTotalStep, isTotalRoundMode, money2, parseDiscounts, quoteTotals } from '@/lib/quotes/math'
import { offersQuoteSent, revertBlock, statusBlock } from '@/lib/quotes/policy'
import { moveStageHref } from '@/lib/leads/move-link'
import { isQuoteStatus } from '@/lib/leads/quote-filters'
import { setQuoteStatus } from '@/app/leads/quotes-actions'
import { onVariationApproved, onVariationReverted, restoreAmounts } from '@/lib/projects/invoices'
import { logProjectEvent } from '@/lib/projects/events'   // (fix-D, D-01)
import { isApprovedVariation } from '@/lib/projects/money'
import { MARK_RULE, REVISE_VO_RULE, marksVariationApproved } from '@/lib/projects/invoices-model'
import { completedBlock } from '@/lib/projects/handover-model'
import { tellToAnswer } from '@/lib/portal/client-tells'   // (gaps build H)
import { syncPreparedSnapshot } from '@/lib/quotes/prepared-server'   // (pending modules S04)
import { closeQuoteFollowUps, openQuoteFollowUps, reopenQuoteFollowUps, settlesFollowUp } from '@/lib/quotes/follow-up'   // (the Dashboard redesigned, P-14)
import { quoteByConfirmKey } from '@/lib/quotes/client-quote'
import { serverRouteOf, settleApprovalRows } from '@/lib/quotes/approval-route-server'   // (the pending calls build 2026-11-03, cards c25 · p1-c2)
import { codeOpens } from '@/lib/quotes/link-code'   // (card p1-c5)
import { confirmKeyOf, confirmPath } from '@/lib/quotes/confirm'
import { deskRefusal, keepOffDesk } from '@/lib/quotes/desk'   // (S44Z) the editors' role rule on the server
import { quoteReachRefusal } from '@/lib/quotes/edit-guard'   // (Cut 9 2026-11-07 — G1)
import { refuse, type Refusal } from '@/lib/company/template-rules'
import { quoteEditRefusal } from '@/lib/quotes/edit-guard'   // (Cut 8 2026-11-05 — Yash's condition on rbh2)
import { QUOTE_ARCHIVED_RULE, QUOTE_DELETED_RULE, QUOTE_LEAD_DELETED_RULE } from '@/lib/quotes/edit-words'
import { quoteStatusLabel } from '@/lib/quotes/status-words'   // (Cut 8 — c8) the display words in a refusal
import { keepSentVersion, dropSentVersion } from '@/lib/quotes/sent-version'   // (Yash's designs 2026-11-05, B16 — his INV-189)
import { keptRowOf } from '@/lib/quotes/versions'
import { confirmClosure } from '@/lib/quotes/confirm-close'   // (UAT round 2026-11-01, rows 514 · 515) one decided quote per lead
import { LINK_CLOSED_RULE } from '@/lib/quotes/confirm'
import { awaitsPick, choseWords, gradesOf, PICK_RULE as GRADE_PICK_RULE } from '@/lib/quotes/grades'   // (UAT round 2026-11-01, wave C — item 1) two grades
import { gradeOf, pickAskOf, pickWasOf, recordGradePick, restoreGradePick, type PickAsk, type PickWas } from '@/lib/quotes/grade-pick-server'
import { quoteAmounts, settleGrades } from '@/lib/quotes/grades-server'
import { leadTrashOf } from '@/lib/portal/closed'   // (REG-5450) a closed project's confirmation link

/* Quote editor (1271:40301). Autosave writes land here; the editor keeps its own state, so nothing here refreshes the
   route — the lead's pages are revalidated because the Quotes tab, the Overview card and Activity print these fields. */

const touch = (leadId: string, quoteId: string) => { revalidateLead(leadId); revalidatePath(`/quotes/${quoteId}`) }

/** The quote as stored — the client's own pages (the confirmation link) read it through here: they ask no role. */
async function loadAny(quoteId: string) {
  const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId))
  return q ?? null
}
/** (S44Z) The studio's actions read their quote through here — the role first (lib/quotes/desk.ts): nothing is read for Marketing. */
async function load(quoteId: string) {
  await keepOffDesk()
  return loadAny(quoteId)
}

const clean = (v: string | undefined, max = 200) => (v === undefined ? undefined : v.slice(0, max))
/** (pending modules S04) The quote a confirmation link's token opens (its id for a quote made before S04) — the client's pages act through it. */
async function byConfirmKey(key: unknown) {
  const hit = await quoteByConfirmKey(typeof key === 'string' ? key : '')
  if (hit && !(await codeOpens(hit.id))) return null   // (the pending calls build 2026-11-03, card p1-c5) a link that asks for a code acts only for a browser that typed it
  return hit ? loadAny(hit.id) : null
}
const revalidateConfirm = (q: { id: string; confirmToken: string | null }) => revalidatePath(confirmPath(confirmKeyOf(q)))

/* (S44Q — row 334) The approval's refusals in the rule's words. */
const GONE_RULE = 'The quote is gone — it was deleted'
const APPROVER_RULE = 'Only an Owner, an Admin or the backup approver approves a quote'
const notWaiting = (status: string) => `It isn’t waiting for approval — it is ${status} now`
/** (Cut 8 — c8, invented copy) Approve's Undo after the quote moved on: "It has moved on since — it is With client now". */
const APPROVE_MOVED_ON = (label: string) => `It has moved on since — it is ${label} now`

/** The signed-in member (this browser's — lib/db/session.ts) and whether they approve quotes. */
async function whoAmI(): Promise<{ id: string | null; name: string; role: string | null; approver: boolean }> {
  const [m] = await db.select({ id: members.id, name: members.name, role: members.role }).from(members).where(eq(members.id, await sessionMemberId()))
  return { id: m?.id ?? null, name: m?.name ?? 'The studio', role: m?.role ?? null, approver: await isApprover(m?.id, m?.role) }
}
/** (UAT round 2026-11-01, item 7) Who approves this sender's quote, by the studio's rule (Settings › Quotes & pricing › Who approves) and the
    lead's members as they stand — the dialog's own route, read again on the server. */
async function routeOf(leadId: string, senderId: string | null): Promise<ApprovalRoute> {
  return serverRouteOf(leadId, senderId)   // (the pending calls build 2026-11-03, card c25) — and a Designer's manager (lib/quotes/approval-route-server.ts)
}
/** (item 7) A member's name by id — the refusals and the bell name who it was sent to. */
const memberName = async (id: string | null | undefined) => (id ? (await db.select({ name: members.name }).from(members).where(eq(members.id, id)))[0]?.name ?? null : null)
/** (Cut 9 2026-11-07 — G1, found on the way, a bug fix) An answer on a quote that waits on nobody — deleted, archived, its lead deleted (the rail's own predicate): refused with its rule, as every editor save is. */
async function answerGone(q: { deletedAt: Date | null; archivedAt: Date | null; leadId: string }): Promise<{ error: string } | null> {
  if (q.deletedAt) return { error: GONE_RULE }
  if (q.archivedAt) return { error: QUOTE_ARCHIVED_RULE }
  const [l] = await db.select({ deletedAt: leads.deletedAt }).from(leads).where(eq(leads.id, q.leadId)).limit(1)
  return !l || l.deletedAt ? { error: QUOTE_LEAD_DELETED_RULE } : null
}
/** (item 7) The approval refusal in the rule's words: a quote sent to a member names them. */
const approverRule = (named: string | null) => (named ? `It was sent to ${named}, so only ${firstOf(named)}, an Owner or an Admin approves it` : APPROVER_RULE)
/**
 * (Bug fix, REG-1066 — F-07 · REG-1022) A variation order's approval moves the contract, so a status menu may only move it into or out of
 * approved by the rule *Mark as approved by the client* keeps (`markVariationApproved`): an Owner or an Admin, on a project that is not
 * completed. A variation order is approved on its confirmation link — it is never signed. `null` = the move may go.
 */
async function variationStatusBlock(q: { kind: string; projectId: string | null; status: string }, target: string, who: { id?: string | null; role?: string | null } | null): Promise<string | null> {   // (p1-b1) the member, so their studio role and exceptions count
  if (q.kind !== 'variation') return null
  if (target === 'Signed') return 'A variation order is approved on its confirmation link — it is never signed'
  if (isApprovedVariation(target) === isApprovedVariation(q.status)) return null
  if (!marksVariationApproved(who)) return MARK_RULE
  const [p] = q.projectId ? await db.select({ stage: projects.stage }).from(projects).where(eq(projects.id, q.projectId)).limit(1) : []
  return p ? completedBlock(p.stage, 'money') : null
}
const leadName = async (leadId: string) => (await db.select({ name: leads.name }).from(leads).where(eq(leads.id, leadId)))[0]?.name ?? null
/** (UX audit Q1) The lead's next stage, offered where the quote now is: the Move stage window at Quote Sent with this quote picked — only
    while the lead is before Quote Sent and the quote is with the client (Sent to Client · Confirmed). `null` = nothing to offer. */
async function moveOffer(leadId: string, quoteId: string, status: string): Promise<string | null> {
  const [[l]] = await Promise.all([db.select({ stage: leads.stage }).from(leads).where(eq(leads.id, leadId)), (await import('@/lib/settings/queries')).fetchLeadStages()])   // (lead stages 2026-11-04) the studio's own stages
  return offersQuoteSent(l?.stage, status) ? moveStageHref(leadId, 'quote-sent', { quote: quoteId }) : null
}

export type GeneralPatch = {
  title?: string
  preparedBy?: string | null
  /** Epoch ms, or null to clear. */
  validUntil?: number | null
  projectRef?: string
  nric?: string
  customerId?: string
  propertyType?: string
  siteAddress?: string
  /** (REG-588) The second client; '' clears. */
  client2Name?: string
  client2Nric?: string
  /** (S44T — UAT row 321) The quote's Remarks, printed through `{remarks}`; '' clears. */
  remarks?: string
}

/** General Info (1271:39680) autosave. A public endpoint: every string is bounded and the property type must be one of ours. */
export async function saveQuoteGeneral(quoteId: string, patch: GeneralPatch): Promise<{ updatedAt: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  /* (Yash's designs 2026-11-05, B14 — his INV-054; widens card c06 / REG-4736) a confirmed or signed quote's details stay as the client agreed them,
     as its lines, Terms and Notes do: refused with the same rule, whatever page sent it (General info rests on screen; Revise opens the next version).
     (Cut 8 2026-11-05 — Yash's condition on rbh2) …and a quote deleted, archived, or out of reach since the page opened answers its rule too —
     never a throw, which the autosave read as a failure to retry for ever (lib/quotes/edit-guard.ts) */
  { const why = await quoteEditRefusal(quoteId, { lock: true }); if (why) return why }
  const q = await load(quoteId)
  if (!q) return refuse(QUOTE_DELETED_RULE)
  const now = new Date()
  const set: Partial<typeof quotes.$inferInsert> = { updatedAt: now }
  const title = clean(patch.title)
  if (title !== undefined) set.title = title.trim() || q.title   // a quote always has a title: an emptied field keeps the last one
  if (patch.preparedBy !== undefined) set.preparedBy = patch.preparedBy
  /* (pending modules S04) choosing another preparer on a quote already with its client is an edit of the quote, as a line's is: its paper keeps
     the new preparer from now — never a member's later rename or signature change */
  if (patch.preparedBy !== undefined && patch.preparedBy !== q.preparedBy) set.preparedJson = null
  if (patch.validUntil !== undefined) set.validUntil = patch.validUntil === null ? null : new Date(patch.validUntil)
  if (patch.projectRef !== undefined) set.projectRef = clean(patch.projectRef)
  if (patch.nric !== undefined) set.nric = clean(patch.nric, 20)
  if (patch.customerId !== undefined) set.customerId = clean(patch.customerId, 60)
  if (patch.propertyType !== undefined) {
    if (patch.propertyType !== '' && !isKnownPropertyType((await fetchPropertyTypes()).types, patch.propertyType, q.propertyType)) throw new Error(`Unknown property type: ${patch.propertyType}`)   // (UAT round 2026-11-02, row 655) the studio's own list, the quote's own kept
    set.propertyType = patch.propertyType || null
  }
  if (patch.siteAddress !== undefined) set.siteAddress = clean(patch.siteAddress, 300)
  if (patch.client2Name !== undefined) set.client2Name = clean(patch.client2Name, 120)?.trim() || null   // (REG-588)
  if (patch.client2Nric !== undefined) set.client2Nric = clean(patch.client2Nric, 20)?.trim() || null
  if (patch.remarks !== undefined) set.remarks = clean(patch.remarks, 500)?.trim() || null   // (S44T — row 321)
  await db.update(quotes).set(set).where(eq(quotes.id, quoteId))
  if (set.preparedJson === null) await syncPreparedSnapshot(quoteId)
  touch(q.leadId, quoteId)
  return { updatedAt: now.getTime() }
}

/** Section order + collapsed state (owner 2026-09-11) — stored per quote, validated through `parseSections`. */
export async function saveQuoteSections(quoteId: string, sections: QuoteSectionState[]): Promise<void | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  { const why = await quoteEditRefusal(quoteId); if (why) return why }   // (Cut 8 — rbh2) the sections' order and folds: a quote gone, archived or out of reach answers its rule
  const q = await load(quoteId)
  if (!q) return refuse(QUOTE_DELETED_RULE)
  const safe = parseSections(JSON.stringify(sections))
  await db.update(quotes).set({ sections: serializeSections(safe) }).where(eq(quotes.id, quoteId))
  revalidatePath(`/quotes/${quoteId}`)
}

/**
 * Header › Send (1201:33817): the quote takes the next step of the studio's lifecycle (Settings › Leads › Quote approval —
 * Draft → Sent for Approval → Approved → Sent to Client → Signed, or Draft → Sent to Client → Signed). Only a Draft or an
 * Approved quote has somewhere to be sent; anything else is returned unchanged. The first send stamps Sent.
 */
export async function sendQuote(quoteId: string, ask?: { /** (UAT round 2026-11-01, item 7) who approves it — the Send for approval dialog's pick */ choice?: ApprovalChoice | null; /** the sender's note to them */ note?: string | null }): Promise<{ status: QuoteStatus; sentAt: number | null; updatedAt: number; /** (UX audit Q1) the Move stage link, when the lead is before Quote Sent */ moveTo?: string | null
  /** (item 7) who it went to for approval — null = the studio's approvers; `alone` = the sender approved it themselves, alone on the lead */ approver?: { id: string | null; name: string | null; alone: boolean } } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const q = await load(quoteId)
  if (!q) throw new Error('quote not found')
  const steps = quoteStatuses(await fetchQuoteApproval())
  const current = q.status as QuoteStatus
  const me = await whoAmI()
  let next: QuoteStatus | null = current === 'Draft' ? (steps[1] ?? null) : current === 'Approved' ? 'Sent to Client' : null
  if (!next) return { status: current, sentAt: q.sentAt?.getTime() ?? null, updatedAt: (q.updatedAt ?? q.createdAt).getTime() }
  const now = new Date()
  const set: Partial<typeof quotes.$inferInsert> = { updatedAt: now }
  /* (REG-624, parity Q-23) An approver's own send is the approval — 1.0's rule, and template approval's ("publishing is the approval"):
     the quote goes past Sent for Approval straight to the client, approved by them. */
  if (next === 'Sent for Approval' && me.approver) { next = 'Sent to Client'; set.approvedAt = q.approvedAt ?? now; set.approvedBy = me.id }
  /* (UAT round 2026-11-01, item 7 — rows 618 · 651, Q-B5) Who approves it: the studio's rule and the lead's members, read again here — the
     dialog's pick holds only if the route still offers it. Alone on the lead, "Approve it myself" approves it now, on the record as theirs and
     alone (`approver_id` = the sender); everything else waits at Sent for Approval for the member named, or for the studio's approvers. */
  let approverId: string | null = null
  let alone = false
  if (next === 'Sent for Approval') {
    const route = await routeOf(q.leadId, me.id)
    const choice: ApprovalChoice = ask?.choice ?? defaultChoice(route)
    if (route.kind === 'pick' && !ask?.choice) return { error: PICK_RULE }
    const block = choiceBlock(route, choice)
    if (block) return { error: block }
    approverId = approverIdOf(choice, me.id)
    alone = choice.to === 'self'
    set.approverId = approverId
    set.submitNote = alone ? null : (clean(ask?.note ?? undefined, 300) ?? '').trim() || null
    if (alone) { next = 'Approved'; set.approvedAt = now; set.approvedBy = me.id }
  }
  set.status = next
  if (!q.sentAt) set.sentAt = now
  if (next === 'Sent to Client' && !q.clientSentAt) set.clientSentAt = now
  if (next === 'Sent to Client') set.linkSentAt = now   // (UAT round 2026-11-01, rows 514 · 515) a send opens its client link again
  if (next === 'Sent to Client') set.visibility = 'Shared'   /* (REG-625, parity §8.2 · E-124) the client has it: the lists read Shared, not Private */
  if (next === 'Sent for Approval' || alone) { set.submittedAt = now; set.submittedBy = me.id }   /* the approver's last note stays on the record; the editor shows it only while it is newer than the last send */
  await db.update(quotes).set(set).where(eq(quotes.id, quoteId))
  if (next === 'Sent to Client') await keepSentVersion(quoteId, current, now)   // (Yash's designs 2026-11-05, B16) what the client got, kept as it went
  const named = approverId && !alone ? await memberName(approverId) : null
  if (next === 'Sent for Approval') {
    const l = await leadName(q.leadId)
    const note = set.submitNote ? ` — “${set.submitNote}”` : ''
    /* (REG-604) the studio's approvers, or (item 7) the member it was sent to alone — Owners and Admins still see it waiting on its lists */
    await notify('quote_approval', approverId ? [approverId] : await approverIds(), { title: `Quote ${q.number} needs your approval`, body: l ? `For ${l}${note}` : (note.slice(3) || null), href: `/quotes/${quoteId}`, leadId: q.leadId, quoteId, actorId: me.id })
  }
  touch(q.leadId, quoteId)
  return { status: next, sentAt: (set.sentAt ?? q.sentAt ?? null)?.getTime() ?? null, updatedAt: now.getTime(), moveTo: await moveOffer(q.leadId, quoteId, next),
    ...(current === 'Draft' && (next === 'Sent for Approval' || alone) ? { approver: { id: approverId, name: alone ? me.name : named, alone } } : {}) }
}

/**
 * (REG-624, parity Q-22) The review bar's Approve: a quote waiting at Sent for Approval becomes Approved, on the record as this approver's
 * (who and when); whoever sent it hears so. Only an approver — an Owner, an Admin or the backup approver — may.
 */
/** (Cut 8 2026-11-05 — c8) What Approve's Undo needs to put the quote back as it was: the stamps it moved, the approvers' bell rows it settled and
    when its own bell row was raised. */
export type ApproveUndo = { at: number; approvedAt: number | null; approvedBy: string | null; settled: string[] }
export async function approveQuote(quoteId: string): Promise<{ status: QuoteStatus; updatedAt: number; approvedBy: string | null; /** (Cut 8 — c8) */ undo: ApproveUndo } | { error: string }> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  const q = await load(quoteId)
  if (!q) return { error: GONE_RULE }
  { const gone = await answerGone(q); if (gone) return gone }   // (Cut 9 — G1)
  const me = await whoAmI()
  /* (S44Q — row 334) a refusal says its rule — it read "Couldn't approve the quote — please try again" */
  if (q.status !== 'Sent for Approval') return { error: me.approver || q.approverId === me.id ? notWaiting(q.status) : APPROVER_RULE }
  /* (UAT round 2026-11-01, item 7) the member it was sent to approves it too — and every Owner, Admin and the backup approver, as always */
  if (!mayApprove({ id: me.id, approver: me.approver }, q)) return { error: approverRule(await memberName(q.approverId)) }
  const now = new Date()
  /* (Cut 8 — c8) the approvers' rows this answer settles, named before they are — the Undo opens exactly those again */
  const settled = (await db.select({ id: notifications.id }).from(notifications).where(and(eq(notifications.quoteId, quoteId), eq(notifications.kind, 'quote_approval'), isNull(notifications.readAt), ne(notifications.memberId, me.id ?? '')))).map((r) => r.id)
  await db.update(quotes).set({ status: 'Approved', approvedAt: now, approvedBy: me.id, updatedAt: now }).where(eq(quotes.id, quoteId))
  await settleApprovalRows(quoteId, me.id)   // (the pending calls build 2026-11-03, card p1-c2) the first to answer decides — the others' rows clear
  const l = await leadName(q.leadId)
  if (q.submittedBy) await notify('quote_approved', [q.submittedBy], { title: `${me.name} approved quote ${q.number}`, body: l ? `For ${l} — send it to the client when you’re ready` : 'Send it to the client when you’re ready', href: `/quotes/${quoteId}`, leadId: q.leadId, quoteId, actorId: me.id })
  touch(q.leadId, quoteId)
  return { status: 'Approved', updatedAt: now.getTime(), approvedBy: me.id, undo: { at: now.getTime(), approvedAt: q.approvedAt?.getTime() ?? null, approvedBy: q.approvedBy ?? null, settled } }
}

/**
 * (Cut 8 2026-11-05 — c8, Yash's answer on the Cut 7 page, built on Vicky's word: "keep one press, and add Undo to “Quote approved”") Approve stays
 * one press; its snackbar's Undo takes the quote back to Waiting for approval as it was — the approver it was sent to, the sender's note and the
 * times stay as they were (Approve never touched them), the approval's own stamps go back, the approvers' bell rows it settled open again and
 * the sender's "approved" row goes. Refused once anything moved on since: the quote sent, confirmed or changed again (`at` is the approval's own
 * stamp), or by anyone but whoever approved it.
 */
export async function undoApproveQuote(quoteId: string, undo: ApproveUndo): Promise<{ status: QuoteStatus; updatedAt: number } | { error: string }> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  if (!undo || typeof undo.at !== 'number' || !Number.isFinite(undo.at)) return { error: 'Nothing to undo' }
  const q = await load(quoteId)
  if (!q || q.deletedAt) return { error: GONE_RULE }
  const me = await whoAmI()
  if (q.approvedBy !== me.id && q.status === 'Approved') return { error: 'Only whoever approved it takes the approval back' }   // (invented copy)
  /* the approval's own stamp (kept to the second, as the column keeps it): a later approval, a send or a confirmation has moved it on */
  const sameStamp = !!q.approvedAt && Math.floor(q.approvedAt.getTime() / 1000) === Math.floor(undo.at / 1000)
  if (q.status !== 'Approved' || !sameStamp) return { error: APPROVE_MOVED_ON(quoteStatusLabel(q.status)) }
  const now = new Date()
  const d = (n: number | null) => (typeof n === 'number' && Number.isFinite(n) ? new Date(n) : null)
  await db.update(quotes).set({ status: 'Sent for Approval', approvedAt: d(undo.approvedAt), approvedBy: typeof undo.approvedBy === 'string' ? undo.approvedBy.slice(0, 64) : null, updatedAt: now }).where(eq(quotes.id, quoteId))
  const settled = (Array.isArray(undo.settled) ? undo.settled : []).filter((x): x is string => typeof x === 'string' && x.length <= 64).slice(0, 50)
  if (settled.length) await db.update(notifications).set({ readAt: null }).where(and(inArray(notifications.id, settled), eq(notifications.quoteId, quoteId), eq(notifications.kind, 'quote_approval')))
  await db.delete(notifications).where(and(eq(notifications.quoteId, quoteId), eq(notifications.kind, 'quote_approved'), gte(notifications.createdAt, new Date(undo.at - 1000))))
  touch(q.leadId, quoteId)
  return { status: 'Sent for Approval', updatedAt: now.getTime() }
}

/**
 * (REG-624, parity Q-22) Request changes: the quote goes back to Draft with the approver's note — 1.0's Reject with a reason, in 2.0's
 * words. The note stays at the top of the quote for whoever prepared it until the next send; they hear of it at once.
 */
export async function requestQuoteChanges(quoteId: string, note: string): Promise<{ status: QuoteStatus; updatedAt: number } | { error: string }> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  const q = await load(quoteId)
  if (!q) return { error: GONE_RULE }
  { const gone = await answerGone(q); if (gone) return gone }   // (Cut 9 — G1)
  const me = await whoAmI()
  if (q.status !== 'Sent for Approval') return { error: notWaiting(q.status) }
  /* (S44Q — row 334) the rule, said · (UAT round 2026-11-01, item 7) the member it was sent to sends it back too */
  if (!mayApprove({ id: me.id, approver: me.approver }, q)) { const named = await memberName(q.approverId); return { error: named ? `It was sent to ${named}, so only ${firstOf(named)}, an Owner or an Admin sends it back` : 'Only an Owner, an Admin or the backup approver sends a quote back' } }
  const text = (clean(note, 300) ?? '').trim()
  if (!text) return { error: 'Say what to change — the note goes to whoever sent it' }
  const now = new Date()
  await db.update(quotes).set({ status: 'Draft', reviewNote: text, reviewedBy: me.id, reviewedAt: now, updatedAt: now }).where(eq(quotes.id, quoteId))
  await settleApprovalRows(quoteId, me.id)   // (card p1-c2)
  if (q.submittedBy) await notify('quote_changes', [q.submittedBy], { title: `${me.name} asked for changes on quote ${q.number}`, body: text, href: `/quotes/${quoteId}`, leadId: q.leadId, quoteId, actorId: me.id })
  touch(q.leadId, quoteId)
  return { status: 'Draft', updatedAt: now.getTime() }
}

/**
 * (REG-565) ⋯ › Revise: the quote as it stands — its fields, lines and payment rows — is kept whole as version n in
 * `quote_versions`, and the quote row moves on as version n + 1: a Draft again under the same number, its sent / approved
 * stamps cleared, its lines untouched. The kept version opens read-only from Version History (the preview at `?version=n`).
 * A Draft that was never sent has nothing to keep, so Revise refuses it.
 */
/** (fix-D, D-01) What a revised, approved variation order's Undo needs: the version it left, the Drafts it re-sized, the trail and the bell rows. */
export type ReviseUndo = { quoteId: string; versionId: string; amounts: { id: string; amountMinor: number; gstMinor: number }[]; eventIds: string[]; raisedAt: number }
export async function reviseQuote(quoteId: string, note?: string): Promise<{ version: number; updatedAt: number; /** (fix-D, D-01) an approved variation order's revise moved the contract back */ contract?: { minor: number; undo: ReviseUndo } } | { error: string }> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const q = await load(quoteId)
  if (!q) throw new Error('quote not found')
  if (q.status === 'Draft' && !q.sentAt) throw new Error('a draft is not revised — it is edited')
  const [items, payments, me] = await Promise.all([
    db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(asc(quoteItems.position), asc(quoteItems.createdAt)),
    db.select().from(quotePayments).where(eq(quotePayments.quoteId, quoteId)).orderBy(asc(quotePayments.position), asc(quotePayments.createdAt)),
    db.select({ id: members.id, role: members.role, name: members.name }).from(members).where(eq(members.id, await sessionMemberId())),
  ])
  /* (fix-D, D-01 — REG-1066 · F-07) Revising an approved variation order takes the client's approval back, and the contract moves with it — the
     rule *Mark as approved by the client* keeps: an Owner's or an Admin's, never on a completed project. It is never a silent side effect: the
     contract moves back, the Drafts follow, the trail and the team's bell say so, and the answer carries an Undo. */
  const voApproved = q.kind === 'variation' && isApprovedVariation(q.status)
  if (q.kind === 'variation') {
    const block = await variationStatusBlock(q, 'Draft', me[0] ?? null)
    if (block) return { error: block === MARK_RULE ? REVISE_VO_RULE : block }
  }
  const now = new Date()
  const versionId = randomUUID()
  await db.insert(quoteVersions).values({ id: versionId, quoteId, version: q.version, kind: 'revise', snapshotJson: JSON.stringify({ quote: q, items, payments }), note: clean(note, 200) ?? null, createdBy: me[0]?.id ?? null, createdAt: now })
  /* (UAT round 2026-11-01, row 522 — Style ID's "SQ/RES/2506016R6"; 1.0's revise route) the new version carries the studio's revision mark on its
     number (R1 = the second version); the kept version keeps the number it had. No mark set: the number stays, as it always has. */
  const number = revisionNumber(q.number, q.version + 1, (await fetchNumbering()).revision)
  /* (parity §8.2 · E-100, REG-624) The new version starts clean: the client's confirmation, the approval and its notes belong to the kept one. */
  await db.update(quotes).set({ number, version: q.version + 1, status: 'Draft', visibility: 'Private', sentAt: null, approvedAt: null, approvedBy: null, submittedAt: null, submittedBy: null, approverId: null, submitNote: null, reviewNote: null, reviewedBy: null, reviewedAt: null, clientSentAt: null, confirmedAt: null, confirmedBy: null, confirmedVia: null, confirmedMarkedBy: null, signedAt: null, revisedAt: now, updatedAt: now, changeAskedAt: null, changeAskedNote: null, declinedAt: null, declinedNote: null, declinedBy: null, preparedJson: null, countersignDueAt: null, countersignedBy: null, countersignedAt: null }).where(eq(quotes.id, quoteId))   /* (UAT round 2026-11-01, rows 621 · 623) the countersign belongs to the kept version */   // (pending modules S04) the next send keeps its preparer afresh · (S44F — NB-04) and its confirmation's how
  await db.update(quoteItems).set({ clientChoice: null }).where(eq(quoteItems.quoteId, quoteId))   /* (REG-626) the client's optional picks answered the kept version */
  /* (UAT round 2026-11-01, wave C — item 1) the client's grade answered the kept version too: the new one offers both again until they choose —
     its amount the first grade's, its second total beside it (the project's contract stays what was signed: `signed_amount_minor`) */
  if (q.gradePick != null) await restoreGradePick(quoteId, null)
  /* (UAT round 2026-11-01, wave B — item 2) the new version is a Draft: its lines linked to the home's areas take the figures the areas give now —
     "a quote the client already has keeps its figures until you revise it, and the revision then marks the quantity change" */
  await (await import('@/lib/areas/queries')).followDrafts(q.leadId)
  touch(q.leadId, quoteId); revalidatePath(`/quotes/${quoteId}/preview`)
  if (!voApproved || !q.projectId) return { version: q.version + 1, updatedAt: now.getTime() }
  const raisedAt = Date.now()
  const r = await onVariationReverted(quoteId, { at: new Date(now.getTime() + 1000) })
  const [p] = await db.select().from(projects).where(eq(projects.id, q.projectId)).limit(1)
  const eventIds = [...(r?.eventIds ?? [])]
  if (p && r) {
    eventIds.unshift(await logProjectEvent(db, p.leadId, p.id, 'project_vo_reopened', { id: q.id, number: q.number, title: q.title, name: p.name, from: money2(r.contractMinor + q.amountMinor), to: money2(r.contractMinor), n: r.changes.length, names: r.changes.map((c) => c.stageName) }, { at: now }))
    await notify('variation_reopened', await leadMemberIds(p.leadId), {
      title: `${me[0]?.name ?? 'The studio'} is revising variation order ${q.number}`,
      body: `${p.name} · its approval no longer counts — the contract is ${money2(r.contractMinor)} until ${(await leadName(q.leadId))?.trim().split(/\s+/)[0] ?? 'the client'} approves version ${q.version + 1}`,
      href: `/projects/${p.id}/money`, leadId: p.leadId, quoteId: q.id, actorId: me[0]?.id ?? null,
    })
    revalidatePath('/projects', 'layout')
  }
  return { version: q.version + 1, updatedAt: now.getTime(), contract: { minor: r?.contractMinor ?? 0, undo: { quoteId, versionId, amounts: r?.undo ?? [], eventIds, raisedAt } } }
}
/**
 * (fix-D, D-01) Revise's Undo on an approved variation order: the kept version is the current one again — Approved by the client as it was, the
 * contract and the Drafts back, the trail and the bell rows gone. Refused once the new version has changed (its lines, its status).
 */
export async function undoReviseQuote(undo: ReviseUndo): Promise<{ ok: true } | { error: string }> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  { const out = await quoteReachRefusal(undo?.quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const q = await load(typeof undo?.quoteId === 'string' ? undo.quoteId : '')
  if (!q || q.kind !== 'variation' || !q.projectId) return { error: 'Nothing to undo' }
  const [me] = await db.select({ id: members.id, role: members.role }).from(members).where(eq(members.id, await sessionMemberId()))
  const block = await variationStatusBlock(q, 'Confirmed', me ?? null)
  if (block) return { error: block }
  const [v] = await db.select().from(quoteVersions).where(and(eq(quoteVersions.id, typeof undo.versionId === 'string' ? undo.versionId : ''), eq(quoteVersions.quoteId, q.id))).limit(1)
  if (!v || v.version !== q.version - 1) return { error: `${q.number} has a newer version since — approve it again instead` }
  let kept: Record<string, unknown>
  try { kept = (JSON.parse(v.snapshotJson) as { quote: Record<string, unknown> }).quote } catch { return { error: 'Nothing to undo' } }
  if (q.status !== 'Draft' || q.amountMinor !== kept.amountMinor) return { error: `${q.number} has changed since — send version ${q.version} for approval instead` }
  const d = (x: unknown) => (typeof x === 'string' || typeof x === 'number' ? new Date(x) : null)
  const str = (x: unknown) => (typeof x === 'string' ? x : null)
  await db.update(quotes).set({
    version: v.version, number: str(kept.number) ?? q.number,   // (UAT round 2026-11-01, row 522) the kept version's own number back
    status: str(kept.status) ?? 'Confirmed', visibility: str(kept.visibility) ?? 'Shared', sentAt: d(kept.sentAt), approvedAt: d(kept.approvedAt), approvedBy: str(kept.approvedBy),
    submittedAt: d(kept.submittedAt), submittedBy: str(kept.submittedBy), clientSentAt: d(kept.clientSentAt), confirmedAt: d(kept.confirmedAt), confirmedBy: str(kept.confirmedBy),
    confirmedVia: str(kept.confirmedVia), confirmedMarkedBy: str(kept.confirmedMarkedBy),   // (S44F — NB-04) how it was approved, as kept
    revisedAt: d(kept.revisedAt), updatedAt: new Date(), preparedJson: str(kept.preparedJson),   // (pending modules S04) the preparer it went out with
    gstRule: str(kept.gstRule) ?? q.gstRule,   // (S44O — C3) and its GST rounding
    countersignDueAt: d(kept.countersignDueAt), countersignedBy: str(kept.countersignedBy), countersignedAt: d(kept.countersignedAt),   // (UAT round 2026-11-01, rows 621 · 623) its countersign, as kept
  }).where(eq(quotes.id, q.id))
  if (typeof kept.gradePick === 'number') await restoreGradePick(q.id, { pick: kept.gradePick, at: d(kept.gradePickedAt)?.getTime() ?? null, by: str(kept.gradePickedBy), markedBy: str(kept.gradeMarkedBy) })   // (wave C — item 1) its client's grade, as kept
  await syncPreparedSnapshot(q.id)
  await db.delete(quoteVersions).where(eq(quoteVersions.id, v.id))
  await restoreAmounts(q.projectId, Array.isArray(undo.amounts) ? undo.amounts : [])
  const ids = (Array.isArray(undo.eventIds) ? undo.eventIds : []).filter((x) => typeof x === 'string').slice(0, 5)
  if (ids.length) await db.delete(leadEvents).where(and(eq(leadEvents.projectId, q.projectId), inArray(leadEvents.id, ids)))
  await db.delete(notifications).where(and(eq(notifications.quoteId, q.id), eq(notifications.kind, 'variation_reopened'), gte(notifications.createdAt, new Date((Number(undo.raisedAt) || Date.now()) - 2000))))
  touch(q.leadId, q.id); revalidatePath(`/quotes/${q.id}/preview`); revalidatePath('/projects', 'layout')
  return { ok: true }
}

/**
 * (REG-587) Send for confirmation: the quote goes to the client with its confirmation link — no signature yet. From a Draft the
 * studio need not approve, or from Approved; with approval required a Draft goes for approval first (`sendQuote`). Sending again
 * from Sent to Client is allowed (a second nudge with the same link).
 */
export async function sendQuoteForConfirmation(quoteId: string): Promise<{ status: QuoteStatus; sentAt: number; updatedAt: number; /** (UX audit Q1) */ moveTo: string | null } | { error: string }> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const q = await load(quoteId)
  if (!q) return { error: GONE_RULE }
  const approval = await fetchQuoteApproval()
  const current = q.status as QuoteStatus
  const me = await whoAmI()
  /* (REG-624, parity Q-23) An approver's own quote needs no one else's approval: from a Draft it goes to the client, approved by them. */
  const selfApproves = current === 'Draft' && approval === 'required' && me.approver
  /* (UAT round 2026-11-01, rows 514 · 515) every send stamps `link_sent_at` (below): a link closed because another quote was confirmed or signed opens again */
  /* (S44Q — row 334) a refusal says its rule — it read "Couldn't send the quote — please try again" */
  if (!(current === 'Approved' || current === 'Sent to Client' || (current === 'Draft' && approval !== 'required') || selfApproves)) return { error: current === 'Draft' || current === 'Sent for Approval' ? 'It needs an approver’s OK first — send it for approval' : `It is ${current} — there is nothing to send for confirmation` }
  const now = new Date()
  const sentAt = q.sentAt ?? now
  await db.update(quotes).set({ status: 'Sent to Client', sentAt, clientSentAt: q.clientSentAt ?? now, linkSentAt: now, visibility: 'Shared', ...(selfApproves ? { approvedAt: q.approvedAt ?? now, approvedBy: me.id } : {}), changeAskedAt: null, changeAskedNote: null, declinedAt: null, declinedNote: null, declinedBy: null, updatedAt: now }).where(eq(quotes.id, quoteId))   // (fix-D, D-33) sent again answers an ask
  await syncPreparedSnapshot(quoteId)   // (pending modules S04) the paper keeps its preparer as it goes out
  await keepSentVersion(quoteId, current, now)   // (Yash's designs 2026-11-05, B16 — his INV-189) the version as it first went to the client, once
  await tellToAnswer({ kind: 'quote', id: quoteId })   // (gaps build H, H-Q17) a quote or a variation order out for the client's answer
  touch(q.leadId, quoteId); revalidateConfirm(q)
  return { status: 'Sent to Client', sentAt: sentAt.getTime(), updatedAt: now.getTime(), moveTo: await moveOffer(q.leadId, quoteId, 'Sent to Client') }
}

/**
 * (REG-587) The client's Confirm on the link: the quote becomes Confirmed with the name typed; one already confirmed or signed is left as it is.
 * (REG-626, parity §8.2 · E-110) Only a quote the studio has sent (or approved for the client) is confirmed — a draft's link says it is still
 * being prepared. (Q-32) With it, the client's answer on every optional line: the ones ticked are wanted, the others skipped.
 */
export async function confirmQuoteOnline(token: string, name: string, picks: string[] = [], /** (UAT round 2026-11-01, wave C — item 1) the grade the client chose, on a quote offering two */ grade?: number | null): Promise<{ confirmedAt: number; by: string } | { error: string }> {
  /* (pending modules S04) a public endpoint keyed by the link's token, never the quote's id */
  const q = await byConfirmKey(token)
  if (!q) throw new Error('quote not found')
  const quoteId = q.id
  if (q.status === 'Confirmed' || q.status === 'Signed') return { confirmedAt: (q.confirmedAt ?? new Date()).getTime(), by: q.confirmedBy ?? name }
  if (q.status !== 'Approved' && q.status !== 'Sent to Client') throw new Error('not sent yet')
  if (q.kind === 'variation' && q.declinedAt) throw new Error('declined')   // (gaps build D, item 2) a declined order waits for its new version
  if (await confirmClosure(q.id)) throw new Error(LINK_CLOSED_RULE)   // (UAT round 2026-11-01, rows 514 · 515) another quote on the lead was decided since — one choice per lead
  if ((await leadTrashOf(q.leadId)).projectClosed) throw new Error('inactive')   // (REG-5450) a project in the trash takes no answer — the page then reads its inactive notice
  const who = (clean(name, 80) ?? '').trim()
  if (!who) throw new Error('name')
  /* (UAT round 2026-11-01, wave C — item 1, his answer: "the pick is required when a quote offers two grades") a quote offering two grades is
     confirmed with the grade the client chose — never without one */
  const offers = q.kind !== 'variation' && awaitsPick(q)
  const pick = offers ? gradeOf(grade) : null
  if (offers && !pick) return { error: GRADE_PICK_RULE }
  const now = new Date()
  /* (S44Q — triage §12.2 · row 357) The client answers only the optional works the page offered them to pick: the ones it lists (not hidden from
     the client, not out of the quote), while the quote's client view prints optional works and Settings lets the client pick. Nothing offered,
     nothing stored — with "Optional works" off every optional line read "Client said no" in the grid. */
  const [preview, rules] = await Promise.all([fetchQuotePreview(quoteId), fetchQuoteRules()])
  const offered = preview?.view.optionalWorks && rules.clientPicksOptional ? await offeredOptionalLines(quoteId) : []
  const optional = offered.map((o) => ({ id: o.id, name: o.name }))
  const wanted = new Set((Array.isArray(picks) ? picks : []).filter((id) => optional.some((o) => o.id === id)))
  await db.update(quotes).set({ status: 'Confirmed', confirmedAt: now, confirmedBy: who, confirmedVia: 'link', confirmedMarkedBy: null, sentAt: q.sentAt ?? now, clientSentAt: q.clientSentAt ?? now, visibility: 'Shared', updatedAt: now }).where(eq(quotes.id, quoteId))   // (S44F — NB-04) on its link, by the client
  for (const o of optional) await db.update(quoteItems).set({ clientChoice: wanted.has(o.id) ? 'want' : 'skip', updatedAt: now }).where(eq(quoteItems.id, o.id))
  /* (wave C — item 1) the pick becomes the quote: its amount the chosen grade's from now on (the confirmation's own notice says what was chosen) */
  const chose = pick ? await recordGradePick(quoteId, pick, { by: who, markedBy: null, at: now, tell: false }) : null
  await syncPreparedSnapshot(quoteId)   // (S04) confirmed without a send on the record — the paper keeps its preparer now
  await (await import('@/lib/contracts/countersign-server')).sweepCountersignDue()   // (UAT round 2026-11-01, rows 621 · 623) the studio's countersign waits, when it signs after
  await closeQuoteFollowUps(quoteId)   // (the Dashboard redesigned, P-14) the client said yes: the due date's follow-up is done
  const picked = optional.filter((o) => wanted.has(o.id)).map((o) => o.name)
  const g = gradesOf(q)
  const choseLine = pick && g && chose ? `${choseWords(who.split(/\s+/)[0] ?? who, g, pick)} · ${money2(chose.amountMinor)} with GST. ` : ''   // (wave C — item 1) "Vivien chose E0 board"
  const body = choseLine + (optional.length ? `${picked.length ? `Wants ${picked.length} of ${optional.length} optional works — ${picked.join(', ')}` : `Passed on the ${optional.length} optional ${optional.length === 1 ? 'work' : 'works'}`}. Next: add the T&Cs and send for signature` : 'Next: add the T&Cs and send for signature')
  /* (UX audit Q1, the confirmation's bell line) A confirmation on a lead still before Quote Sent opens the Move stage window at Quote Sent with this
     quote picked — the pipeline catches up first, then the quote goes for signature. */
  const moveTo = await moveOffer(q.leadId, quoteId, 'Confirmed')
  if (q.kind !== 'variation') await notify('quote_confirmed', [...await leadMemberIds(q.leadId), ...await studioRunnerIds(), ...(q.createdBy ? [q.createdBy] : [])], { title: `${who} confirmed quote ${q.number}`, body: moveTo ? `${body.replace(/Next: add the T&Cs and send for signature$/, '')}Next: move the lead to Quote Sent, then send for signature` : body, href: moveTo ?? `/quotes/${quoteId}`, leadId: q.leadId, quoteId, actorId: null })   /* (REG-604) */
  touch(q.leadId, quoteId); revalidateConfirm(q)
  /* (Projects round 5, F-07 · F-08) a variation order the client approved on its link moves the contract value and re-sizes the unsent invoices */
  if (q.kind === 'variation') { await db.update(quotes).set({ confirmedVia: 'link' }).where(eq(quotes.id, quoteId)); await onVariationApproved(quoteId, { by: who, via: 'link', actorId: null, at: now }); revalidatePath('/projects', 'layout')
    /* (Round 19, ASK-E) an order on the signed quote before any project: no project event carries the approval — the lead's team hears it here */
    if (!q.projectId) await notify('variation_approved', await leadMemberIds(q.leadId), { title: `${who} approved variation order ${q.number}`, body: `A change to the signed quote — ${q.title}`, href: `/quotes/${q.id}`, leadId: q.leadId, quoteId, actorId: null })
  }
  return { confirmedAt: now.getTime(), by: who }
}

/**
 * (REG-625, quote editor parity Q-25) Version History › Bring back: a kept version's lines, payment schedule, pricing, texts and title
 * replace the Draft's own (1.0's restore, which could not complete). Only a Draft takes one back — a quote the client has is revised
 * first — and the kept version stays in the history as it was. The quote's number, status, dates, client details and template stay.
 */
export async function restoreQuoteVersion(quoteId: string, version: number): Promise<{ updatedAt: number; amountMinor: number; /** (UAT rows 554 · 642) the lock kept the schedule */ paymentsKept?: boolean } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const q = await load(quoteId)
  if (!q) throw new Error('quote not found')
  if (q.status !== 'Draft') throw new Error('only a draft takes a version back — revise first')
  /* (Yash's designs 2026-11-05, B16) an earlier version as Revise kept it — a version's sent copy never stands in for it */
  const row = keptRowOf(await db.select().from(quoteVersions).where(and(eq(quoteVersions.quoteId, quoteId), eq(quoteVersions.version, Math.round(version)))), Math.round(version), q.version)
  const snap = row ? reviveSnapshot(row.snapshotJson) : null
  if (!snap) throw new Error('version not found')
  const now = new Date()
  const k = snap.quote
  const pricing = { additionalDiscountMode: k.additionalDiscountMode === 'amount' ? 'amount' : 'pct', additionalDiscountValue: Number(k.additionalDiscountValue) || 0, gstEnabled: k.gstEnabled !== false, discountsJson: k.discountsJson ?? null,
    /* (the pending calls build 2026-11-03 — card p1-c13) the kept version's rounded total comes back with its pricing */ totalRoundStep: cleanTotalStep(k.totalRoundStep), totalRoundMode: cleanTotalStep(k.totalRoundStep) && isTotalRoundMode(k.totalRoundMode) ? k.totalRoundMode : null }
  const totals = quoteTotals(snap.items, { ...pricing, discounts: parseDiscounts(pricing.discountsJson), gstRule: q.gstRule })   // (S44O — C3) the quote's own GST rounding
  /* (UAT round 2026-11-01, rows 554 · 642) while the studio locks the payment schedule, a member it keeps out brings back the lines and the
     words — the schedule stays as an Owner or an Admin left it (`paymentsKept` says so) */
  const [{ paymentLock }, [mine]] = await Promise.all([fetchQuoteRules(), db.select({ id: members.id, role: members.role }).from(members).where(eq(members.id, await sessionMemberId()))])
  const keepPayments = !changesPayments(mine, paymentLock)
  await db.transaction(async (tx) => {
    await tx.delete(quoteItems).where(eq(quoteItems.quoteId, quoteId))
    if (!keepPayments) await tx.delete(quotePayments).where(eq(quotePayments.quoteId, quoteId))
    for (let at = 0; at < snap.items.length; at += 50) await tx.insert(quoteItems).values(snap.items.slice(at, at + 50).map((i) => ({ ...i, quoteId, updatedAt: now })))
    if (snap.payments.length && !keepPayments) await tx.insert(quotePayments).values(snap.payments.map((p) => ({ ...p, quoteId, updatedAt: now })))
    await tx.update(quotes).set({
      title: k.title || q.title, ...pricing, issuingEntity: k.issuingEntity ?? null,
      termsHtml: k.termsHtml ?? null, notesHtml: k.notesHtml ?? null, termsVisible: k.termsVisible !== false, notesVisible: k.notesVisible !== false,
      clientSignatureRequired: k.clientSignatureRequired !== false, filesVisible: k.filesVisible !== false,
      amountMinor: totals.totalMinor, updatedAt: now,
      /* (UAT round 2026-11-01, wave C — item 1) the version's own offer of two grades comes back with its lines (a Draft: nobody has chosen) */
      gradesJson: typeof k.gradesJson === 'string' ? k.gradesJson : null, gradePick: null, gradePickedAt: null, gradePickedBy: null, gradeMarkedBy: null,
    }).where(eq(quotes.id, quoteId))
  })
  /* (wave C — item 1) its lines kept in step with the graded trades, and its two amounts — the first grade's and the second's */
  const [after] = await db.select().from(quotes).where(eq(quotes.id, quoteId))
  const amounts = after ? quoteAmounts(after, await settleGrades(after, await db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(asc(quoteItems.position)))) : { amountMinor: totals.totalMinor, amount2Minor: null }
  await db.update(quotes).set(amounts).where(eq(quotes.id, quoteId))
  touch(q.leadId, quoteId); revalidatePath(`/quotes/${quoteId}/preview`)
  return { updatedAt: now.getTime(), amountMinor: amounts.amountMinor, ...(keepPayments ? { paymentsKept: true } : {}) }
}

/**
 * (UX audit Q6) The confirmation link's "Ask for a change": the client's request reaches the studio's bell — the lead's members, the
 * Owners and Admins, whoever made the quote — with their words, while WhatsApp opens to the designer on the page. A public endpoint: only
 * a quote the client holds (sent, not yet confirmed or signed) takes one, and the words are bounded. The words travel in one object.
 */
export async function askQuoteChange(token: string, ask: { name: string; note: string }): Promise<{ ok: true } | { error: string }> {
  const q = await byConfirmKey(token)   // (pending modules S04) the link's token
  const noun = q?.kind === 'variation' ? 'variation order' : 'quote'   // (REG-1055) a variation order is named as one
  if (!q || q.deletedAt) return { error: `This ${noun} is no longer available` }
  if (q.status !== 'Approved' && q.status !== 'Sent to Client') return { error: `This ${noun} can’t take a change request now` }
  if (await confirmClosure(q.id)) return { error: LINK_CLOSED_RULE }   // (UAT round 2026-11-01, rows 514 · 515)
  if ((await leadTrashOf(q.leadId)).projectClosed) return { error: `This ${noun} is no longer available` }   // (REG-5450) a project in the trash takes no ask
  const who = (clean(ask?.name, 80) ?? '').trim() || (await leadName(q.leadId)) || 'The client'
  const note = (clean(ask?.note, 500) ?? '').trim()
  const quoteId = q.id
  await db.update(quotes).set({ changeAskedAt: new Date(), changeAskedNote: note || null }).where(eq(quotes.id, quoteId))   // (fix-D, D-33) the ask is on the record, not only in the bell
  if (q.kind === 'variation' && q.projectId) revalidatePath(`/projects/${q.projectId}/money`)
  await notify('quote_change_asked', [...await leadMemberIds(q.leadId), ...await studioRunnerIds(), ...(q.createdBy ? [q.createdBy] : [])], { title: `${who} asked for a change to ${noun} ${q.number}`, body: note ? `“${note}”` : 'On the confirmation link — they will say what on WhatsApp', href: `/quotes/${quoteId}`, leadId: q.leadId, quoteId, actorId: null })
  return { ok: true }
}

/* ── (UX audit 2026-09-30, Q3) The status menu's marks: rules first, the approvers told, and a way back ── */

/** What a mark changed, so its Undo puts every stamp back as it was (the status alone would leave "sent" dates behind). */
export type StatusUndo = {
  status: string; visibility: string; sentAt: number | null; clientSentAt: number | null; approvedAt: number | null; approvedBy: string | null
  submittedAt: number | null; submittedBy: string | null; confirmedAt: number | null; confirmedBy: string | null; signedAt: number | null
  /** When the approvers were told (a mark to Sent for Approval) — Undo takes those rows back out of the bell. */
  raisedAt: number | null
  /** (pending modules S03) the total as signed before the mark — a mark to Signed freezes a new one, its Undo puts the old one back */
  signedAmountMinor?: number | null
  /** (S44F — NB-04) how the confirmation was had and who marked it — a mark to Confirmed records "marked" and the member; Undo puts both back */
  confirmedVia?: string | null; confirmedMarkedBy?: string | null
  /** (the Dashboard redesigned, P-14) the due-date follow-ups a mark to Confirmed or Signed closed — its Undo opens them again */
  followUps?: string[]
  /** (UAT round 2026-11-01, wave C — item 1) the client's grade before the mark — a mark to Confirmed or Signed records the one they chose; its Undo puts this back */
  grade?: PickWas | null
  /** (wave C) when the mark recorded the grade — its Undo takes the bell row it raised back out */
  gradeAt?: number
  /** (Yash's designs 2026-11-05, B16) the version a mark to With client kept as it went — its Undo takes that row back out */
  sentVersionId?: string | null
}
const ms = (d: Date | null) => (d ? d.getTime() : null)

/**
 * (Q3 — supersedes REG-176's one-tap row menu, extends REG-590) A status picked from a status menu (the Quotes rows and cards, the editor's
 * pill). Sent for Approval is the real submission — stamped as the member's and the approvers are told, as the editor's Send tells them;
 * the client's statuses (Sent to Client · Confirmed · Signed) are asked about in the menu first ("nothing reaches the client") and, with
 * approval required, wait for an approver's OK (`statusBlock`). A refusal answers `{ error }` in the rule's words; a mark answers what
 * Undo needs and — for a quote now with the client on a lead before Quote Sent — the Move stage link (Q1).
 */
export async function markQuoteStatus(quoteId: string, status: string, /** (UAT round 2026-11-01, wave C — item 1) the grade the client chose, when a quote offering two grades is marked Confirmed or Signed by hand */ grade?: number | null): Promise<{ status: QuoteStatus; number: string; undo: StatusUndo; told: number; moveTo: string | null } | { error: string; /** (wave C) the grades to ask about — the dialog asks, then marks again with the grade */ pick?: PickAsk }> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  if (!isQuoteStatus(status)) return { error: 'That isn’t a quote status' }
  const q = await load(quoteId)
  if (!q) return { error: 'The quote is gone — it was deleted' }
  const me = await whoAmI()
  const approval = await fetchQuoteApproval()
  /* (UAT round 2026-11-01, item 7) the member a waiting quote was sent to marks it Approved too — the approval bar's own rule */
  if (status === 'Approved' && approval === 'required' && !mayApprove({ id: me.id, approver: me.approver }, q)) return { error: q.approverId ? approverRule(await memberName(q.approverId)) : 'Only an Owner, an Admin or the backup approver approves a quote' }
  const blocked = statusBlock({ target: status, current: q.status, approval, approver: me.approver })
  if (blocked) return { error: blocked }
  { const back = revertBlock({ target: status, current: q.status, variation: q.kind === 'variation' }); if (back) return { error: back } }   // (the sales demo 2026-11-30, Q4) what the client agreed never goes back to Draft — revise
  if (status !== q.status) { const vo = await variationStatusBlock(q, status, me); if (vo) return { error: vo } }   // (REG-1066)
  const undo: StatusUndo = {
    status: q.status, visibility: q.visibility, sentAt: ms(q.sentAt), clientSentAt: ms(q.clientSentAt), approvedAt: ms(q.approvedAt), approvedBy: q.approvedBy,
    submittedAt: ms(q.submittedAt), submittedBy: q.submittedBy, confirmedAt: ms(q.confirmedAt), confirmedBy: q.confirmedBy, signedAt: ms(q.signedAt), raisedAt: null, signedAmountMinor: q.signedAmountMinor,
    confirmedVia: q.confirmedVia, confirmedMarkedBy: q.confirmedMarkedBy,   // (S44F — NB-04)
  }
  if (status === q.status) return { status, number: q.number, undo, told: 0, moveTo: null }
  /* (UAT round 2026-11-01, wave C — item 1) "the studio can record the pick by hand when the client says yes off the link": a quote offering two
     grades is marked Confirmed or Signed with the grade the client chose — required, never assumed. Recorded before the status, so a mark to Signed
     freezes the chosen grade's total. */
  const yes = (status === 'Confirmed' || status === 'Signed') && q.kind !== 'variation' && awaitsPick(q)
  if (yes) {
    const pick = gradeOf(grade)
    const client = (await leadName(q.leadId)) ?? 'The client'
    if (!pick) { const ask = await pickAskOf(q, client); return ask ? { error: GRADE_PICK_RULE, pick: ask } : { error: GRADE_PICK_RULE } }
    undo.grade = pickWasOf(q); undo.gradeAt = Date.now()
    await recordGradePick(quoteId, pick, { by: client, markedBy: me.id })
  }
  const before = Date.now()
  if (settlesFollowUp(status)) undo.followUps = await openQuoteFollowUps(quoteId)   // (P-14) what `setQuoteStatus` closes (the status moves: the same one returned above)
  await setQuoteStatus(quoteId, status)
  if (status === 'Sent to Client') undo.sentVersionId = await keepSentVersion(quoteId, q.status)   // (Yash's designs 2026-11-05, B16) Sent it another way keeps it too
  if (q.status === 'Sent for Approval' && status !== q.status) await settleApprovalRows(quoteId, me.id)   // (card p1-c2) answered from the status menu
  if (status === 'Confirmed' || status === 'Signed') await (await import('@/lib/contracts/countersign-server')).sweepCountersignDue()   // (UAT round 2026-11-01, rows 621 · 623)
  let told = 0
  if (status === 'Sent for Approval') {
    undo.raisedAt = before
    const l = await leadName(q.leadId)
    /* (UAT round 2026-11-01, item 7) a status menu has no dialog: the route's own choice — the one other member on the lead, else the studio's
       approvers (never a pick made for the sender, never a self-approval, which needs the warning) */
    const approverId = approverIdOf(defaultChoice(await routeOf(q.leadId, me.id)), me.id)
    await db.update(quotes).set({ approverId, submitNote: null }).where(eq(quotes.id, quoteId))
    told = await notify('quote_approval', approverId ? [approverId] : await approverIds(), { title: `Quote ${q.number} needs your approval`, body: l ? `For ${l}` : null, href: `/quotes/${quoteId}`, leadId: q.leadId, quoteId, actorId: me.id })   /* (REG-604) as the editor's Send */
  }
  revalidatePath(`/quotes/${quoteId}`); revalidatePath('/quotes')
  /* (Projects round 5) a variation order marked approved (or no longer approved) from the status menu: the contract and the Drafts follow */
  if (q.kind === 'variation' && isApprovedVariation(status) !== isApprovedVariation(q.status)) {
    if (isApprovedVariation(status)) { await db.update(quotes).set({ confirmedVia: 'marked', confirmedMarkedBy: me.id }).where(eq(quotes.id, quoteId)); await onVariationApproved(quoteId, { by: (await leadName(q.leadId)) ?? 'The client', via: 'marked', actorId: me.id, at: new Date() }) }
    else await onVariationReverted(quoteId)
    revalidatePath('/projects', 'layout')
  }
  return { status, number: q.number, undo, told, moveTo: await moveOffer(q.leadId, quoteId, status) }
}

/** (the pending pass 2026-11-03, B-Q1) What Mark as confirmed · Mark as signed asks before its dialog opens: the quote's two grades and each
    one's total, when it offers two and its client hasn't chosen — `markQuoteStatus`'s own ask, read first so the one dialog carries it; null
    for any other quote (it asks as before). Reads only; the role rule first, as every quote action. */
export async function quoteGradeAsk(quoteId: string): Promise<{ ask: PickAsk | null } | { error: string }> {
  const no = await deskRefusal(); if (no) return no
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const q = await load(quoteId)
  if (!q) return { error: 'The quote is gone — it was deleted' }
  if (q.kind === 'variation' || !awaitsPick(q)) return { ask: null }
  return { ask: await pickAskOf(q, (await leadName(q.leadId)) ?? 'The client') }
}

/** (Q3) The mark's Undo: the status and every stamp as they were, and the approvers' bell lines it raised taken back. */
export async function undoQuoteStatus(quoteId: string, undo: StatusUndo): Promise<{ status: QuoteStatus } | { error: string }> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before the quote is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  if (!undo || !isQuoteStatus(undo.status)) return { error: 'Nothing to undo' }
  const q = await load(quoteId)
  if (!q) return { error: 'The quote is gone — it was deleted' }
  if (undo.status !== q.status) { const vo = await variationStatusBlock(q, undo.status, await whoAmI()); if (vo) return { error: vo } }   // (REG-1066) the same rule back
  const d = (n: number | null) => (typeof n === 'number' && Number.isFinite(n) ? new Date(n) : null)
  const s = (v: string | null) => (typeof v === 'string' ? v.slice(0, 200) : null)
  await db.update(quotes).set({
    status: undo.status, visibility: undo.visibility === 'Shared' ? 'Shared' : 'Private', sentAt: d(undo.sentAt), clientSentAt: d(undo.clientSentAt), approvedAt: d(undo.approvedAt), approvedBy: s(undo.approvedBy),
    submittedAt: d(undo.submittedAt), submittedBy: s(undo.submittedBy), confirmedAt: d(undo.confirmedAt), confirmedBy: s(undo.confirmedBy), signedAt: d(undo.signedAt), updatedAt: new Date(),
    ...(undo.signedAmountMinor !== undefined ? { signedAmountMinor: typeof undo.signedAmountMinor === 'number' && Number.isFinite(undo.signedAmountMinor) ? Math.round(undo.signedAmountMinor) : null } : {}),   // (pending modules S03)
    ...(undo.confirmedVia !== undefined ? { confirmedVia: s(undo.confirmedVia ?? null)?.slice(0, 20) ?? null, confirmedMarkedBy: s(undo.confirmedMarkedBy ?? null)?.slice(0, 64) ?? null } : {}),   // (S44F — NB-04) how it was confirmed, as it was
    ...(undo.status !== 'Confirmed' && undo.status !== 'Signed' ? { countersignDueAt: null, countersignedBy: null, countersignedAt: null } : {}),   // (UAT round 2026-11-01, rows 621 · 623) back before the client's yes: nothing waits
  }).where(eq(quotes.id, quoteId))
  if (typeof undo.raisedAt === 'number') await db.delete(notifications).where(and(eq(notifications.quoteId, quoteId), eq(notifications.kind, 'quote_approval'), gte(notifications.createdAt, new Date(undo.raisedAt - 1000))))
  await reopenQuoteFollowUps(quoteId, undo.followUps)   // (the Dashboard redesigned, P-14) the follow-ups the mark closed are open again — exactly those
  if (undo.sentVersionId) await dropSentVersion(quoteId, undo.sentVersionId)   // (Yash's designs 2026-11-05, B16) it never went to the client after all
  if (undo.grade !== undefined) await restoreGradePick(quoteId, undo.grade ?? null, typeof undo.gradeAt === 'number' ? undo.gradeAt : undefined)   // (UAT round 2026-11-01, wave C — item 1) the client's grade as it was before the mark — and its bell row gone
  if (q.kind === 'variation' && isApprovedVariation(undo.status) !== isApprovedVariation(q.status)) { await onVariationReverted(quoteId); revalidatePath('/projects', 'layout') }   // (Projects round 5)
  await syncPreparedSnapshot(quoteId)   // (pending modules S04) back before the client: the preparer reads live again
  touch(q.leadId, quoteId); revalidatePath('/quotes')
  return { status: undo.status }
}
