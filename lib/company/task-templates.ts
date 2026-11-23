import 'server-only'
import { asc, desc, isNotNull, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadTasks, leads, members, projects, tags, taskTemplates, templateTasks, type Member, type Tag, type TaskTemplate } from '@/lib/db/schema'
import { withYou } from '@/lib/db/session'   // (pending modules S43A) "you" = this request's member
import { fetchViewer, visibleLeadIds } from '@/lib/leads/visibility'
import { readUsualMap } from '@/lib/leads/usual-todos-server'   // (To-dos round 2, 2026-11-20 — D12)

/* Company › Templates › Tasks (REG-538): the checklists the team adds to a lead in one go, as a library with an editor. */

export type TaskTemplateStep = { id: string; title: string; description: string | null; kind: string; memberIds: string[]; tagIds: string[]; dueDays: number | null; sortOrder: number }
export type TaskTemplateRow = TaskTemplate & { tasks: TaskTemplateStep[]; usedBy: number; author: string | null; authorColor: string | null }
/** A lead or a project a template's to-dos can go to — `label` is how the picker names it (the record's number beside a project's client). */
export type TemplateTarget = { id: string; name: string; label: string }
export type TaskTemplatesData = { templates: TaskTemplateRow[]; deleted: TaskTemplateRow[]; team: Member[]; tags: Tag[]; leads: TemplateTarget[]; now: number; /** (REG-646) who is looking — the menus' rename / delete rule */ viewer: { id: string; role: string }
  /** (To-dos round 2, 2026-11-20 — D12) The template the viewer marked as their usual to-dos (lib/leads/usual-todos.ts), else null. */
  usualId?: string | null
  /** (the to-do consistency round 2026-11-20 — D4) Whose usual to-dos each template is: template id → the members who marked it (the Delete
      confirm names them). */
  usualBy?: Record<string, UsualMember[]> }
/** (D4) A member whose usual to-dos a template is — the Delete confirm says "It’s the usual to-dos for you and Germaine." */
export type UsualMember = { id: string; name: string }

const ids = (json: string | null): string[] => { if (!json) return []; try { const v = JSON.parse(json) as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [] } catch { return [] } }

export async function fetchTaskTemplatesData(): Promise<TaskTemplatesData> {
  const [all, steps, uses, team, allTags, clients] = await Promise.all([
    db.select().from(taskTemplates).orderBy(desc(taskTemplates.updatedAt), asc(taskTemplates.createdAt)),
    db.select().from(templateTasks).orderBy(asc(templateTasks.sortOrder)),
    db.select({ templateId: leadTasks.templateId, n: sql<number>`count(distinct coalesce(${leadTasks.leadId}, 'studio'))` }).from(leadTasks).where(isNotNull(leadTasks.templateId)).groupBy(leadTasks.templateId),
    db.select().from(members).then(withYou),
    db.select().from(tags).orderBy(asc(tags.createdAt)),
    db.select({ id: leads.id, name: leads.name, stage: leads.stage }).from(leads).where(isNull(leads.deletedAt)).orderBy(asc(leads.name)),
  ])
  const n = new Map(uses.map((u) => [u.templateId ?? '', u.n]))
  const by = new Map(team.map((m) => [m.id, m]))
  const rows: TaskTemplateRow[] = all.map((t) => {
    const m = t.createdBy ? by.get(t.createdBy) : undefined
    return {
      ...t, usedBy: n.get(t.id) ?? 0, author: m?.name ?? null, authorColor: m?.color ?? null,
      tasks: steps.filter((s) => s.templateId === t.id).map((s) => ({ id: s.id, title: s.title, description: s.description, kind: s.kind, memberIds: ids(s.memberIds), tagIds: ids(s.tagIds), dueDays: s.dueDays, sortOrder: s.sortOrder })),
    }
  })
  const v = await fetchViewer()
  const usual = await readUsualMap()
  /* (D4) member → template, turned round: template → its members, the team's order (a member gone from the team is left out) — (the bug-hunt
     2026-11-21, R1-18) a deactivated member is gone from the team */
  const usualBy: Record<string, UsualMember[]> = {}
  for (const m of team) { const t = usual[m.id]; if (t && m.isActive) (usualBy[t] ??= []).push({ id: m.id, name: m.name }) }
  return { templates: rows.filter((t) => !t.deletedAt), deleted: rows.filter((t) => !!t.deletedAt), team, tags: allTags, leads: await targetsFor(v, clients), now: Date.now(), viewer: { id: v.id, role: v.role }, usualId: usual[v.id] ?? null, usualBy }
}

/**
 * (the bug-hunt 2026-11-21) The leads and projects a template's picker offers: (R1-5) only those the member may open — Settings › Who sees
 * leads, as every list holds it; (R1-21) each named apart — a project by its client and its number ("Benjamin Han · P-2026-002", the Meetings
 * picker's way), and a lead whose name another option shares by its stage too — so a returning client's new lead and their project are two
 * choices, never one name picked by whichever comes first.
 */
async function targetsFor(viewer: Awaited<ReturnType<typeof fetchViewer>>, rows: { id: string; name: string; stage: string }[]): Promise<TemplateTarget[]> {
  const visible = await visibleLeadIds(viewer)
  const seen = visible ? rows.filter((l) => visible.has(l.id)) : rows
  const live = seen.length ? await db.select({ leadId: projects.leadId, number: projects.number }).from(projects).where(isNull(projects.deletedAt)) : []
  const numberOf = new Map(live.map((p) => [p.leadId, p.number]))
  const first = seen.map((l) => ({ id: l.id, name: l.name, label: numberOf.has(l.id) ? `${l.name} · ${numberOf.get(l.id)}` : l.name, stage: l.stage }))
  const shared = new Map<string, number>()
  for (const t of first) shared.set(t.label, (shared.get(t.label) ?? 0) + 1)
  return first.map(({ stage, ...t }) => (shared.get(t.label)! > 1 && !numberOf.has(t.id) ? { ...t, label: `${t.name} · ${stage}` } : t))
}
export type TaskTemplateEditorData = { template: TaskTemplateRow; team: Member[]; tags: Tag[]; leads: TemplateTarget[]; now: number
  /** (the to-do consistency round 2026-11-20 — D4) the members whose usual to-dos this template is, and who is looking (said "you") */
  usualBy?: UsualMember[]; viewerId?: string }
export async function fetchTaskTemplateEditor(id: string): Promise<TaskTemplateEditorData | null> {
  const data = await fetchTaskTemplatesData()
  const t = data.templates.find((x) => x.id === id)
  return t ? { template: t, team: data.team, tags: data.tags, leads: data.leads, now: data.now, usualBy: data.usualBy?.[t.id] ?? [], viewerId: data.viewer.id } : null
}
