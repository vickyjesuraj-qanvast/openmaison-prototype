'use server'

import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { members, quoteItemComments, quoteItems, quotes, type QuoteItemComment } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'   // (pending modules S43A) this browser's member, never the standing flag
import { revalidateLead } from '@/lib/leads/queries'
import { deskRefusal, keepOffDesk } from '@/lib/quotes/desk'   // (S44Z) the editors' role rule on the server
import { quoteReachRefusal } from '@/lib/quotes/edit-guard'   // (Cut 9 2026-11-07 — G1)
import type { Refusal } from '@/lib/company/template-rules'
import { leadEvents, leadTasks, projects } from '@/lib/db/schema'
import { inArray, isNull } from 'drizzle-orm'
import { fetchViewer, canOpenLead } from '@/lib/leads/visibility'
import { logLeadEvent, type LeadEventDetail } from '@/lib/leads/events'
import { askTitle } from '@/lib/projects/client-asks-model'
import { projectTabHref } from '@/lib/projects/tabs'
import { displayDate, possessive } from '@/lib/format'

/* (REG-627, quote editor parity Q-30) Comments on a quote's lines — the task comments' rules: anyone on the team comments, the author
   edits their own, anyone deletes (the Tasks panel's kebab). Every write revalidates the lead (its Activity reads the threads). */

async function me(): Promise<string> {
  await keepOffDesk()   // (S44Z) the role first
  const [m] = await db.select({ id: members.id }).from(members).where(eq(members.id, await sessionMemberId()))
  if (!m) throw new Error('no signed-in member')
  return m.id
}
const clean = (body: string) => body.replace(/\s+$/g, '').slice(0, 2000).trim()
const touch = async (quoteId: string) => {
  const [q] = await db.select({ leadId: quotes.leadId }).from(quotes).where(eq(quotes.id, quoteId))
  if (q) revalidateLead(q.leadId)
  revalidatePath(`/quotes/${quoteId}`)
}

export async function addLineComment(quoteId: string, itemId: string, body: string): Promise<QuoteItemComment | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a comment is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const text = clean(body)
  if (!text) throw new Error('empty comment')
  const [line] = await db.select({ id: quoteItems.id }).from(quoteItems).where(and(eq(quoteItems.id, itemId), eq(quoteItems.quoteId, quoteId)))
  if (!line) throw new Error('line not found')
  const now = new Date()
  const row = { id: randomUUID(), quoteId, itemId, authorId: await me(), body: text, createdAt: now, updatedAt: now }
  await db.insert(quoteItemComments).values(row)
  await touch(quoteId)
  return row
}
export async function editLineComment(id: string, body: string): Promise<void | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a comment is read
  const text = clean(body)
  if (!text) throw new Error('empty comment')
  const [c] = await db.select().from(quoteItemComments).where(eq(quoteItemComments.id, id))
  if (!c) throw new Error('comment not found')
  { const out = await quoteReachRefusal(c.quoteId); if (out) return out }   // (Cut 9 — G1)
  if (c.authorId !== (await me())) throw new Error('only its author edits a comment')
  await db.update(quoteItemComments).set({ body: text, updatedAt: new Date() }).where(eq(quoteItemComments.id, id))
  await touch(c.quoteId)
}
export async function deleteLineComment(id: string): Promise<void | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a comment is read
  const [c] = await db.select().from(quoteItemComments).where(eq(quoteItemComments.id, id))
  if (!c) return
  { const out = await quoteReachRefusal(c.quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1)
  await db.delete(quoteItemComments).where(eq(quoteItemComments.id, id))
  await touch(c.quoteId)
}

/* ── (UAT round 2026-11-01, row 512 — Urban Home: "Can they exist beyond the approval cycle? (Eg. that something needs to be taken care of
   during execution) Can we create tasks from comments?") A comment becomes a task — the client asks' Make a task (components/projects/threads/
   ask-menu.tsx): the comment's words are the task's, the quote and the line it was on are its first line, the task is whoever pressed. It lives
   on the lead, so a won lead's project carries it in its Tasks — where the site team looks. One task per comment: a second press opens it. The
   link is the lead's trail (`lead_events` kind `quote_comment_task`, `ref` the comment, `id` the task) — who made it and when. ── */
export type CommentTask = { taskId: string; title: string; done: boolean; href: string }
const KIND = 'quote_comment_task'
/** Where a task opens: the project's Tasks once the lead's work carries on as a project, else the lead's. */
async function taskHref(leadId: string, taskId: string): Promise<string> {
  const [p] = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.leadId, leadId), isNull(projects.deletedAt))).limit(1)
  const base = p ? projectTabHref(p.id, 'tasks') : null
  return `${base ?? `/leads/${leadId}/tasks`}?open=${encodeURIComponent(taskId)}`
}
/** Each comment's task on a quote, by the comment's id — only a task still there (a deleted task's comment offers Make a task again). */
export async function commentTasks(quoteId: string): Promise<Record<string, CommentTask>> {
  if (typeof quoteId !== 'string') return {}
  const [q] = await db.select({ leadId: quotes.leadId }).from(quotes).where(eq(quotes.id, quoteId))
  if (!q || !(await canOpenLead(await fetchViewer(), q.leadId))) return {}
  const ids = new Set((await db.select({ id: quoteItemComments.id }).from(quoteItemComments).where(eq(quoteItemComments.quoteId, quoteId))).map((c) => c.id))
  if (!ids.size) return {}
  const events = await db.select({ detail: leadEvents.detail }).from(leadEvents).where(and(eq(leadEvents.leadId, q.leadId), eq(leadEvents.kind, KIND)))
  const made = new Map<string, string>()
  for (const e of events) { const d = e.detail as LeadEventDetail | null; if (d?.ref && d.id && ids.has(d.ref)) made.set(d.ref, d.id) }
  if (!made.size) return {}
  const tasks = await db.select({ id: leadTasks.id, title: leadTasks.title, done: leadTasks.done }).from(leadTasks).where(inArray(leadTasks.id, [...made.values()]))
  const out: Record<string, CommentTask> = {}
  for (const [ref, taskId] of made) { const t = tasks.find((x) => x.id === taskId); if (t) out[ref] = { taskId: t.id, title: t.title, done: t.done, href: await taskHref(q.leadId, t.id) } }
  return out
}
/** Make a task from a comment — or answer the one already made. Anyone who may comment on the quote may (the comments' rule). */
export async function makeCommentTask(commentId: string): Promise<(CommentTask & { made: boolean }) | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a comment is read
  const [c] = typeof commentId === 'string' ? await db.select().from(quoteItemComments).where(eq(quoteItemComments.id, commentId)) : []
  if (!c) return { error: 'That comment is gone — it was deleted' }
  const [q] = await db.select({ id: quotes.id, leadId: quotes.leadId, number: quotes.number, deletedAt: quotes.deletedAt }).from(quotes).where(eq(quotes.id, c.quoteId))
  if (!q || q.deletedAt) return { error: 'The quote is gone — it was deleted' }
  if (!(await canOpenLead(await fetchViewer(), q.leadId))) return { error: 'You can’t open this lead' }
  const have = (await commentTasks(q.id))[c.id]
  if (have) return { ...have, made: false }
  const memberId = await me()
  const [line] = await db.select({ name: quoteItems.name }).from(quoteItems).where(eq(quoteItems.id, c.itemId))
  const [author] = await db.select({ name: members.name }).from(members).where(eq(members.id, c.authorId))
  const title = askTitle(c.body)
  /* the task's first line says where it came from — the quote, the line, who said it and when — then the comment's words (invented copy) */
  const from = `From ${possessive(author?.name ?? 'a member')} comment on ${line?.name ? `“${line.name}” in ` : ''}quote ${q.number}, ${displayDate(c.createdAt)}`
  const { createTask } = await import('@/app/leads/tasks-actions')   // read when pressed — the tasks' own write, its bell row and its revalidation
  const taskId = await createTask(q.leadId, title, { description: `${from}:\n“${c.body.trim()}”`, assignees: [memberId] })
  await logLeadEvent(db, q.leadId, KIND, { id: taskId, title, ref: c.id, name: line?.name ?? undefined, number: q.number }, memberId)
  await touch(q.id)
  return { taskId, title, done: false, href: await taskHref(q.leadId, taskId), made: true }
}
