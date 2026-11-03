import 'server-only'
import { and, eq, isNull, ne, or, type SQL } from 'drizzle-orm'
import { quotes } from '@/lib/db/schema'
import { isApprover } from '@/lib/settings/queries'
import { approvalRoute, heldFromDownloads, holdWho, holdWords, type ApprovalAskInput, type ApprovalRoute, type ApprovalViewer, type HeldQuote } from './approval-route'

/**
 * (UAT round 2026-11-01, item 7) The server's side of "what waits on you" (`waitsOn` in approval-route.ts), for the counts that read the
 * table: the rail's Tools badge (`countQuotesToApprove`), the Dashboard's Approvals, Maison AI's answer, the lead's tab count. A quote sent
 * to a member waits on them alone; one sent to the studio's approvers waits on each Owner, Admin and the backup approver.
 */
export async function approvalViewerOf(v: { id: string | null; role: string | null | undefined }): Promise<ApprovalViewer> {
  return { id: v.id, approver: await isApprover(v.id, v.role) }
}
/** The quotes that wait on this viewer — `null` when none can (not an approver and no id to be named by). */
export function waitingOn(v: ApprovalViewer): SQL | null {
  const sent = eq(quotes.status, 'Sent for Approval')
  if (v.approver) return v.id ? and(sent, or(isNull(quotes.approverId), eq(quotes.approverId, v.id)))! : and(sent, isNull(quotes.approverId))!
  return v.id ? and(sent, eq(quotes.approverId, v.id))! : null
}

/** (item 7) What a page's Send for approval needs beside the quote's own lines (`ApprovalAskInput`, approval-route.ts). (the pending calls build
    2026-11-03) Each member's Manager (card c25) and every backup approver (card p1-c2). */
export async function fetchApprovalAskInput(leadId: string, meId: string | null): Promise<ApprovalAskInput> {
  const { db } = await import('@/lib/db')
  const { leadAssignees, members } = await import('@/lib/db/schema')
  const { fetchQuoteRules } = await import('@/lib/settings/queries')
  const [rules, team, onLead] = await Promise.all([
    fetchQuoteRules(),
    db.select({ id: members.id, name: members.name, role: members.role, isActive: members.isActive, managerId: members.managerId }).from(members),
    db.select({ memberId: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, leadId)),
  ])
  return { mode: rules.approver, floorPct: rules.marginFloorPct, backupApproverIds: rules.backupApproverIds, meId, members: team, leadMemberIds: onLead.map((a) => a.memberId) }
}

/** (UAT round 2026-11-01, item 7 · the pending calls build 2026-11-03, card c25) Who approves this sender's quote, by the studio's rule (Settings ›
    Quotes & pricing › Who approves), the lead's members and the sender's Manager as they stand — the dialog's own route, read again on the server
    (app/quotes/actions.ts `sendQuote` · `markQuoteStatus`). */
export async function serverRouteOf(leadId: string, senderId: string | null): Promise<ApprovalRoute> {
  const { fetchQuoteRules } = await import('@/lib/settings/queries')
  const { approver } = await fetchQuoteRules()
  if (approver !== 'lead' && approver !== 'manager') return { kind: 'studio' }
  const { db } = await import('@/lib/db')
  const { leadAssignees, members } = await import('@/lib/db/schema')
  const [onLead, team] = await Promise.all([
    approver === 'lead' ? db.select({ memberId: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, leadId)) : Promise.resolve([]),
    db.select({ id: members.id, name: members.name, role: members.role, isActive: members.isActive, managerId: members.managerId }).from(members),
  ])
  return approvalRoute({ mode: approver, senderId, leadMemberIds: onLead.map((a) => a.memberId), members: team })
}

/** (card p1-c2 — "each of them hears a quote that waits for approval; the first to answer decides and the others’ rows clear") Once a quote's
    approval is answered — approved or sent back — every other approver's "needs your approval" row for it reads as seen; the one who answered
    keeps theirs as it was. Returns how many cleared. */
export async function settleApprovalRows(quoteId: string, answeredBy: string | null): Promise<number> {
  const { db } = await import('@/lib/db')
  const { notifications } = await import('@/lib/db/schema')
  const open = and(eq(notifications.quoteId, quoteId), eq(notifications.kind, 'quote_approval'), isNull(notifications.readAt))
  const rows = await db.update(notifications).set({ readAt: new Date() }).where(answeredBy ? and(open, ne(notifications.memberId, answeredBy)) : open).returning({ id: notifications.id })
  return rows.length
}

/**
 * (the pending calls build 2026-11-03 — card c26) Whether the signed-in member is held from downloading, exporting and printing this quote — null
 * when not, else the hold's words ("Waits for James’s approval — it opens once it’s approved"). The editor's ⋮, the Preview, the lists'
 * downloads, `?print=1` and the PDF route all ask it, so the server refuses the file the screen greys.
 */
export async function downloadHoldOf(q: HeldQuote & { leadId: string; createdBy?: string | null }, viewer: { id: string | null; role: string | null | undefined }): Promise<string | null> {
  const { fetchQuoteApproval, fetchQuoteRules } = await import('@/lib/settings/queries')
  const [rules, approval] = await Promise.all([fetchQuoteRules(), fetchQuoteApproval()])
  if (!rules.holdDownloads) return null
  if (!heldFromDownloads({ on: rules.holdDownloads, approval }, q, await approvalViewerOf(viewer))) return null
  const { db } = await import('@/lib/db')
  const { members } = await import('@/lib/db/schema')
  const team = await db.select({ id: members.id, name: members.name }).from(members)
  /* a Draft names who its route would send it to — the route as its maker (or this member) would send it */
  const route = q.status === 'Draft' ? await serverRouteOf(q.leadId, q.createdBy ?? viewer.id) : null
  return holdWords(holdWho(q, route, team))
}
/** (card c26) `downloadHoldOf` by the quote's id — null for a quote that is gone (its own refusal says so). */
export async function downloadHoldFor(quoteId: string, viewer: { id: string | null; role: string | null | undefined }): Promise<string | null> {
  const { db } = await import('@/lib/db')
  const [q] = await db.select({ kind: quotes.kind, status: quotes.status, approverId: quotes.approverId, leadId: quotes.leadId, createdBy: quotes.createdBy }).from(quotes).where(eq(quotes.id, quoteId)).limit(1)
  return q ? downloadHoldOf(q, viewer) : null
}
