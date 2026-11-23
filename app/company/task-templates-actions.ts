'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { changeBlock, changeableIds, nothingChangeable } from '@/lib/company/template-guard'
import { TEMPLATE_DELETED_LINE, TEMPLATE_GONE_LINE, TEMPLATE_STEP_MAX, refuse, templateChangeBlock, templateStepsLine, type Refusal } from '@/lib/company/template-rules'
import { landingFolder } from '@/lib/company/folder-landing'
import { fetchViewer } from '@/lib/leads/visibility'
import { leadReachRefusal } from '@/lib/leads/write-reach'   // (the bug-hunt 2026-11-21, R1-5) Who sees leads, on the server
import { db } from '@/lib/db'
import { leadTasks, taskTemplates, templateTasks } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'
import { revalidateEveryLead } from '@/lib/leads/queries'
import { applyTemplate } from '@/app/leads/tasks-actions'
import { workspaceRefusal } from '@/lib/settings/desk'   // (S45C) the workspace's role rule
import { taskTitleOf } from '@/lib/leads/task-title'   // (the to-do consistency round 2026-11-20) a nameless to-do is a "Follow up"
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the studio's word for a to-do

/* Company › Templates › Tasks (REG-538): the checklist library — create · save (name, switches, steps) · rename · duplicate · soft delete · restore · forever · add to a lead. */

const touch = (id?: string) => { revalidatePath('/company/templates/tasks'); revalidatePath('/company', 'layout'); revalidateEveryLead(); if (id) revalidatePath(`/templates/tasks/${id}`) }
const clean = (s: string | null | undefined, max = 120) => (s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max)
const row = async (id: string) => { const [r] = await db.select().from(taskTemplates).where(eq(taskTemplates.id, id)); if (!r) throw new Error('template not found'); return r }
/** (wave E, E7) Why the viewer may not rename or delete this one — its rule, or the template gone from under a stale page — else null. */
const refusalFor = async (id: string) => { const [r] = await db.select({ createdBy: taskTemplates.createdBy }).from(taskTemplates).where(eq(taskTemplates.id, id)); return r ? changeBlock(r.createdBy) : TEMPLATE_GONE_LINE }

export type TaskStepInput = { id?: string; title: string; description?: string | null; kind?: string; memberIds?: string[]; tagIds?: string[]; dueDays?: number | null }
const cleanStep = (s: TaskStepInput, i: number, templateId: string) => ({
  /* (the to-do consistency round 2026-11-20) a to-do with no name is a "Follow up" — the house rule (`taskTitleOf`, card v1-blank-task); it said "Untitled task" */
  id: s.id && /^[0-9a-f-]{36}$/i.test(s.id) ? s.id : randomUUID(), templateId, title: taskTitleOf(clean(s.title, 200)), description: clean(s.description, 2000) || null, kind: clean(s.kind, 40) || 'General', sortOrder: i,
  memberIds: JSON.stringify((s.memberIds ?? []).filter((x) => typeof x === 'string').slice(0, 20)), tagIds: JSON.stringify((s.tagIds ?? []).filter((x) => typeof x === 'string').slice(0, 20)),
  dueDays: s.dueDays === null || s.dueDays === undefined || !Number.isFinite(s.dueDays) ? null : Math.max(0, Math.min(365, Math.round(s.dueDays))),
})

export type CreateTaskTemplateInput = { name?: string; source: { kind: 'blank' } | { kind: 'copy'; id: string } | { kind: 'lead'; leadId: string | null }
  /** (Dane UAT 3.03) The folder open in the gallery — the new template is filed there (its maker may file it). */
  folderId?: string | null }
/** Blank (one empty step), a copy, or the open tasks of a lead (the tab's "Save all as Template" from Company's side). Returns the id. */
export async function createTaskTemplate(input: CreateTaskTemplateInput): Promise<string | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  const stampBy = await sessionMemberId()   // (pending modules S43A) who writes — this browser's member, read before any write
  const now = new Date()
  const id = randomUUID()
  let name = clean(input.name) || 'Untitled template', keepMembers = true, keepDescription = true
  let steps: TaskStepInput[] = [{ title: `First ${wordsFor('todo').one}` }]   // (the to-do consistency round 2026-11-20) the studio's word — it said "First step"
  if (input.source.kind === 'copy') {
    const src = await row(input.source.id)
    const rows = await db.select().from(templateTasks).where(eq(templateTasks.templateId, src.id)).orderBy(asc(templateTasks.sortOrder))
    keepMembers = src.keepMembers; keepDescription = src.keepDescription
    steps = rows.map((r) => ({ title: r.title, description: r.description, kind: r.kind, memberIds: JSON.parse(r.memberIds ?? '[]') as string[], tagIds: JSON.parse(r.tagIds ?? '[]') as string[], dueDays: r.dueDays }))
    if (!clean(input.name)) name = `${src.name} (copy)`
  } else if (input.source.kind === 'lead') {
    { const no = await leadReachRefusal(input.source.leadId); if (no) return no }   // (the bug-hunt 2026-11-21, R1-5) never a lead the member can't open
    const where = input.source.leadId ? and(eq(leadTasks.leadId, input.source.leadId), eq(leadTasks.done, false)) : and(isNull(leadTasks.leadId), eq(leadTasks.done, false))
    const rows = await db.select().from(leadTasks).where(where).orderBy(asc(leadTasks.createdAt))
    if (!rows.length) throw new Error('no tasks')
    steps = rows.map((r) => ({ title: r.title, description: r.description, kind: r.kind, dueDays: r.dueAt ? Math.max(0, Math.round((r.dueAt.getTime() - now.getTime()) / 86_400_000)) : null }))
  }
  const viewer = await fetchViewer()
  const { folderId } = await landingFolder('tasks', input.folderId, templateChangeBlock(viewer, viewer.id))
  await db.transaction(async (tx) => {
    await tx.insert(taskTemplates).values({ id, name, keepMembers, keepDescription, createdAt: now, createdBy: stampBy, updatedAt: now, folderId })
    await tx.insert(templateTasks).values(steps.map((s, i) => cleanStep(s, i, id)))
  })
  touch(id)
  return id
}
/** The editor's autosave: the name, the two switches and the steps in order (replaces the list). */
export async function saveTaskTemplate(id: string, patch: { name?: string; keepMembers?: boolean; keepDescription?: boolean; steps?: TaskStepInput[] }): Promise<number | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  const r = await row(id)
  /* (fix-G, B-11's rule for every library) changed only by those who may rename or delete it — its author, Owners and Admins — never in the trash */
  const block = await changeBlock(r.createdBy); if (block) return refuse(block)
  if (r.deletedAt) return refuse(TEMPLATE_DELETED_LINE)
  /* (the bug-hunt 2026-11-21, R1-19) a template holds up to 60 to-dos — one more is refused in words, never dropped after "Saved" (a template
     already longer, made from a lead's to-dos, keeps what it holds) */
  if (patch.steps) {
    const [n] = await db.select({ n: sql<number>`count(*)` }).from(templateTasks).where(eq(templateTasks.templateId, id))
    if (!Array.isArray(patch.steps) || patch.steps.length > Math.max(TEMPLATE_STEP_MAX, Number(n?.n ?? 0))) return refuse(templateStepsLine())
  }
  const now = new Date()
  await db.transaction(async (tx) => {
    const set: Partial<typeof taskTemplates.$inferInsert> = { updatedAt: now }
    if (patch.name !== undefined) set.name = clean(patch.name) || 'Untitled template'
    if (patch.keepMembers !== undefined) set.keepMembers = !!patch.keepMembers
    if (patch.keepDescription !== undefined) set.keepDescription = !!patch.keepDescription
    await tx.update(taskTemplates).set(set).where(eq(taskTemplates.id, id))
    if (patch.steps) {
      await tx.delete(templateTasks).where(eq(templateTasks.templateId, id))
      if (patch.steps.length) await tx.insert(templateTasks).values(patch.steps.map((s, i) => cleanStep(s, i, id)))
    }
  })
  touch(id)
  return now.getTime()
}
export async function renameTaskTemplate(id: string, name: string): Promise<void | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
   const block = await refusalFor(id); if (block) return refuse(block); await saveTaskTemplate(id, { name }) }   // (REG-646) · (wave E, E7) the rule answered, never thrown
export async function duplicateTaskTemplate(id: string): Promise<string | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
   return createTaskTemplate({ source: { kind: 'copy', id } }) }
export async function deleteTaskTemplate(id: string): Promise<void | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
   const block = await refusalFor(id); if (block) return refuse(block); await db.update(taskTemplates).set({ deletedAt: new Date() }).where(eq(taskTemplates.id, id)); touch(id) }
/** (wave E, E7) What came back and what stayed (someone else's) — or, when none may come back, the rule. */
export async function restoreTaskTemplates(ids: string[]): Promise<{ restored: number; kept: number } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  if (!ids.length) return { restored: 0, kept: 0 }
  const rows = await db.select({ id: taskTemplates.id, createdBy: taskTemplates.createdBy }).from(taskTemplates).where(inArray(taskTemplates.id, ids))
  const none = await nothingChangeable(rows, 'restore'); if (none) return refuse(none)
  const mine = await changeableIds(rows)
  if (mine.length) await db.update(taskTemplates).set({ deletedAt: null }).where(inArray(taskTemplates.id, mine)); touch()
  return { restored: mine.length, kept: ids.length - mine.length }
}
/** Delete forever: the tasks it already added to leads keep their own rows (only their `template_id` link goes). */
export async function deleteTaskTemplatesForever(ids: string[]): Promise<{ removed: number; kept: number } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  let removed = 0, kept = 0
  const rows = ids.length ? await db.select({ id: taskTemplates.id, createdBy: taskTemplates.createdBy }).from(taskTemplates).where(inArray(taskTemplates.id, ids)) : []
  const none = await nothingChangeable(rows, 'purge'); if (none) return refuse(none)   // (wave E, E7) none of them the viewer's: the rule, not "nothing was deleted"
  const mine = new Set(await changeableIds(rows))   // (REG-646)
  for (const id of ids) {
    const [r] = await db.select({ deletedAt: taskTemplates.deletedAt }).from(taskTemplates).where(eq(taskTemplates.id, id))
    if (!r?.deletedAt || !mine.has(id)) { kept++; continue }
    await db.update(leadTasks).set({ templateId: null }).where(eq(leadTasks.templateId, id))
    await db.delete(taskTemplates).where(eq(taskTemplates.id, id)); removed++
  }
  touch()
  return { removed, kept }
}
export async function emptyTaskTemplateTrash(): Promise<{ removed: number; kept: number } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  const rows = await db.select({ id: taskTemplates.id }).from(taskTemplates).where(sql`${taskTemplates.deletedAt} is not null`)
  return deleteTaskTemplatesForever(rows.map((r) => r.id))
}
/** The gallery's "Add to a lead…": the template's steps land on the lead (or the studio's own tasks) as open tasks.
 *  (the to-do consistency round 2026-11-20 — D1) Answers the new to-dos' ids (`applyTemplate`'s), for the snackbar's one Undo. */
export async function addTaskTemplateToLead(templateId: string, leadId: string | null): Promise<string[] | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  const ids = await applyTemplate(leadId, templateId)
  if (!Array.isArray(ids)) return ids   // (the bug-hunt 2026-11-21, R1-17) its rule, in words
  touch()
  return ids
}
