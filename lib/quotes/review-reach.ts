import 'server-only'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadFiles, leads, notifications, projectPayments, projectUpdateFiles, projectUpdates, projects, quoteFiles, quoteItems, quotes } from '@/lib/db/schema'
import { canOpenLead } from '@/lib/leads/visibility'
import type { Viewer } from '@/lib/leads/assign-policy'
import { approvalViewerOf } from './approval-route-server'
import { waitsForAnswer, type ApprovalViewer } from './approval-route'

/**
 * (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`: "a manager can open a lead they hold a pending approval on … Read-only: the write guard is unchanged") **Who
 * may read a quote.** With Who sees leads on *Assigned*, a backup approver, a manager or a named peer outside a lead's team heard the bell, yet the
 * quote was a 404, the Dashboard hid its row, though `approveQuote` would accept — a dead end. While a quote waits for a member's answer (`waitsForAnswer`,
 * on `mayApprove`) that member reads it — the editor as a viewer, its Preview, its row in Approvals — and answers it. Nothing else widens:
 *   · `canOpenLead` · `visibleLeadIds` stay as they are, so the lead never joins their Leads listing, ⌘K or any other tab, and every other write refuses
 *     (`quoteReachRefusal` · `quoteEditRefusal` in lib/quotes/edit-guard.ts);
 *   · the moment it stops waiting — approved, sent back, withdrawn, archived, deleted — they lose it again unless Who sees leads lets them in;
 *   · Who sees costs still applies: every reader goes through `sightOf(viewer)` as before.
 * `'open'` = Who sees leads lets them in; `'review'` = only because it waits on them.
 */
export type QuoteReach = 'open' | 'review' | null
type ReachQuote = { leadId: string; status: string; approverId: string | null; archivedAt?: Date | null; deletedAt?: Date | null }

export async function quoteReach(viewer: Viewer, q: ReachQuote): Promise<QuoteReach> {
  if (await canOpenLead(viewer, q.leadId)) return 'open'
  if (!waitsForAnswer(await approvalViewerOf(viewer), q)) return null
  const [l] = await db.select({ deletedAt: leads.deletedAt }).from(leads).where(eq(leads.id, q.leadId)).limit(1)
  return l && !l.deletedAt ? 'review' : null
}
/** The same reading for a quote named by its id. */
export async function quoteReachOf(viewer: Viewer, quoteId: string): Promise<QuoteReach> {
  const [q] = await db.select({ leadId: quotes.leadId, status: quotes.status, approverId: quotes.approverId, archivedAt: quotes.archivedAt, deletedAt: quotes.deletedAt }).from(quotes).where(and(eq(quotes.id, quoteId), isNull(quotes.deletedAt))).limit(1)
  return q ? quoteReach(viewer, q) : null
}

/**
 * Whether the bell told this member about this quote — a quote they can't reach now because it stopped waiting on them, or because they left its lead.
 * Their way back in is never a bare 404: the page says so (components/shell/record-not-found.tsx) and the answer's Undo can bring it back.
 */
export async function bellToldOf(memberId: string, quoteId: string): Promise<boolean> {
  const [n] = await db.select({ id: notifications.id }).from(notifications).where(and(eq(notifications.memberId, memberId), eq(notifications.quoteId, quoteId))).limit(1)
  return !!n
}

/**
 * The pictures and files of what waits on this member, on a lead they can't otherwise open: a quote's attached files and its lines' photos; a project
 * update's pictures, for a member Settings › Projects names to review; a client's proof of payment, for the member Settings › Projects names to confirm.
 * Asked by the file routes only after Who sees leads said no. No other file of the lead opens.
 */
export async function waitingFileReach(viewer: Viewer, fileId: string): Promise<boolean> {
  const [f] = await db.select({ id: leadFiles.id }).from(leadFiles).where(and(eq(leadFiles.id, fileId), isNull(leadFiles.deletedAt))).limit(1)
  if (!f) return false
  const av: ApprovalViewer = await approvalViewerOf(viewer)
  const attached = await db.select({ status: quotes.status, approverId: quotes.approverId, archivedAt: quotes.archivedAt, deletedAt: quotes.deletedAt }).from(quoteFiles).innerJoin(quotes, eq(quotes.id, quoteFiles.quoteId)).where(eq(quoteFiles.fileId, fileId))
  if (attached.some((q) => waitsForAnswer(av, q))) return true
  const path = `%/files/%/${fileId}%`
  const onLine = await db.select({ status: quotes.status, approverId: quotes.approverId, archivedAt: quotes.archivedAt, deletedAt: quotes.deletedAt }).from(quoteItems).innerJoin(quotes, eq(quotes.id, quoteItems.quoteId)).where(sql`${quoteItems.thumb} like ${path}`)
  if (onLine.some((q) => waitsForAnswer(av, q))) return true
  const { fetchUpdateReviewers } = await import('@/lib/projects/updates')
  if ((await fetchUpdateReviewers()).includes(viewer.id)) {
    const { parsePending, pendingWaits } = await import('@/lib/projects/updates-model')
    const ups = await db.select({ status: projectUpdates.status, pending: projectUpdates.pending }).from(projectUpdateFiles).innerJoin(projectUpdates, eq(projectUpdates.id, projectUpdateFiles.updateId)).innerJoin(projects, eq(projects.id, projectUpdates.projectId))
      .where(and(eq(projectUpdateFiles.fileId, fileId), isNull(projectUpdates.deletedAt), isNull(projects.deletedAt)))
    if (ups.some((u) => u.status === 'in_review' || (u.status === 'published' && pendingWaits(parsePending(u.pending))))) return true
  }
  const [pay] = await db.select({ invoiceId: projectPayments.invoiceId, leadId: projects.leadId }).from(projectPayments).innerJoin(projects, eq(projects.id, projectPayments.projectId))
    .where(and(eq(projectPayments.status, 'to_confirm'), eq(projectPayments.proofFileId, fileId), isNull(projects.deletedAt))).limit(1)
  if (pay) {
    const { confirmerIdsFor } = await import('@/lib/projects/payments')
    if ((await confirmerIdsFor(pay.leadId)).includes(viewer.id)) return true
  }
  return false
}
