import 'server-only'
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { contracts, hangoutMeetings, leadNotes, leadReturns, leadTasks, questions, stageLogs, taskComments } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { refuse, type Refusal } from '@/lib/company/template-rules'
import { QUOTE_REACH_RULE } from '@/lib/quotes/edit-words'

/**
 * (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`: "Read-only: the write guard is unchanged") **Who sees leads, on the server, for a lead's own writes.** A quote now opens for a member it waits on,
 * so that member holds the lead's id — and a hand-made call could write to it: its notes, tasks, questions, stage, members, contracts. Those actions trusted their pages' gate (found on the way:
 * any member's hand-made call could, before this cut too). Each now asks here first. A member who may open the lead passes as before; nothing changes for anyone the pages let in.
 * `…Refusal` answers `{ error: <the rule> }`, the house's way, for an action whose answer has room for one; `keep(…)` throws the same rule for one whose answer hasn't, so no action's
 * shape moves (`keepOffDesk`'s way, lib/quotes/desk.ts). A record that isn't there passes: the action's own "not there" answers.
 */
const allowed = async (leadIds: readonly (string | null | undefined)[]): Promise<Refusal | null> => {
  const ids = [...new Set(leadIds.filter((x): x is string => typeof x === 'string' && !!x))]
  if (!ids.length) return null
  const viewer = await fetchViewer()
  for (const id of ids) if (!(await canOpenLead(viewer, id))) return refuse(QUOTE_REACH_RULE)
  return null
}
const list = (ids: unknown): string[] => (Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string').slice(0, 500) : [])

export const leadReachRefusal = (leadId: unknown) => allowed([typeof leadId === 'string' ? leadId : null])
export const leadsReachRefusal = (leadIds: unknown) => allowed(list(leadIds))
/** A new task on a lead: as `leadReachRefusal`, and for the designer a Hangout chat on that lead was given to — that chat's follow-up is theirs to make, whoever holds the lead
    (the chat's own rule, app/qanvast-ops/hangouts/actions.ts `meetingCtx`). */
export async function newTaskReachRefusal(leadId: unknown): Promise<Refusal | null> {
  const no = await leadReachRefusal(leadId)
  if (!no || typeof leadId !== 'string') return no
  const [chat] = await db.select({ id: hangoutMeetings.id }).from(hangoutMeetings).where(and(eq(hangoutMeetings.leadId, leadId), eq(hangoutMeetings.memberId, (await fetchViewer()).id))).limit(1)
  return chat ? null : no
}
export async function tasksReachRefusal(taskIds: unknown): Promise<Refusal | null> {
  const ids = list(taskIds); if (!ids.length) return null
  return allowed((await db.select({ leadId: leadTasks.leadId }).from(leadTasks).where(inArray(leadTasks.id, ids))).map((r) => r.leadId))
}
export async function taskCommentReachRefusal(commentId: unknown): Promise<Refusal | null> {
  const [c] = typeof commentId === 'string' ? await db.select({ taskId: taskComments.taskId }).from(taskComments).where(eq(taskComments.id, commentId)).limit(1) : []
  return c ? tasksReachRefusal([c.taskId]) : null
}
export async function noteReachRefusal(noteId: unknown): Promise<Refusal | null> {
  const [n] = typeof noteId === 'string' ? await db.select({ leadId: leadNotes.leadId }).from(leadNotes).where(eq(leadNotes.id, noteId)).limit(1) : []
  return n ? allowed([n.leadId]) : null
}
export async function questionReachRefusal(questionId: unknown): Promise<Refusal | null> {
  const [q] = typeof questionId === 'string' ? await db.select({ leadId: questions.leadId }).from(questions).where(eq(questions.id, questionId)).limit(1) : []
  return q ? allowed([q.leadId]) : null
}
export async function contractsReachRefusal(contractIds: unknown): Promise<Refusal | null> {
  const ids = typeof contractIds === 'string' ? [contractIds] : list(contractIds); if (!ids.length) return null
  return allowed((await db.select({ leadId: contracts.leadId }).from(contracts).where(inArray(contracts.id, ids))).map((r) => r.leadId))
}
export async function returnReachRefusal(returnId: unknown): Promise<Refusal | null> {
  const [r] = typeof returnId === 'string' ? await db.select({ leadId: leadReturns.leadId }).from(leadReturns).where(eq(leadReturns.id, returnId)).limit(1) : []
  return r ? allowed([r.leadId]) : null
}
export async function logsReachRefusal(logIds: unknown): Promise<Refusal | null> {
  const ids = list(logIds); if (!ids.length) return null
  return allowed((await db.select({ leadId: stageLogs.leadId }).from(stageLogs).where(inArray(stageLogs.id, ids))).map((r) => r.leadId))
}
/** The same refusal as a throw, for an action whose answer has no room for one. */
export async function keep(check: Promise<Refusal | null>): Promise<void> {
  const no = await check
  if (no) throw new Error(no.error)
}
