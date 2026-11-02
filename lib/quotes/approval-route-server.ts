import 'server-only'
import { and, eq, isNull, or, type SQL } from 'drizzle-orm'
import { quotes } from '@/lib/db/schema'
import { isApprover } from '@/lib/settings/queries'
import type { ApprovalAskInput, ApprovalViewer } from './approval-route'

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

/** (item 7) What a page's Send for approval needs beside the quote's own lines (`ApprovalAskInput`, approval-route.ts). */
export async function fetchApprovalAskInput(leadId: string, meId: string | null): Promise<ApprovalAskInput> {
  const { db } = await import('@/lib/db')
  const { leadAssignees, members } = await import('@/lib/db/schema')
  const { fetchQuoteRules } = await import('@/lib/settings/queries')
  const [rules, team, onLead] = await Promise.all([
    fetchQuoteRules(),
    db.select({ id: members.id, name: members.name, role: members.role, isActive: members.isActive }).from(members),
    db.select({ memberId: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, leadId)),
  ])
  return { mode: rules.approver, floorPct: rules.marginFloorPct, backupApproverId: rules.backupApproverId, meId, members: team, leadMemberIds: onLead.map((a) => a.memberId) }
}
