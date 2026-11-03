import 'server-only'
import { and, eq, inArray, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadEvents, leadTasks, leads, projectCompliance, projects } from '@/lib/db/schema'
import { logProjectEvent } from '@/lib/projects/events'
import { complianceKindOf, itemById, itemsFor } from './model'
import { itemsProvenBy, shortOf } from './studio-proof'

/**
 * (UAT round 4 2026-11-02, row 468) The studio's record reaching its projects. The items read Done by themselves (`answersOf` lays the record
 * over every project's answers); what a read can't do is close a task or write a line, so recording a registration on Company › Profile does
 * that here, once, for every project whose checklist lists the item it answers:
 * - **done** — the item's open starter task closes (Settings › Projects › Compliance's tasks: "Maintain bizSAFE certification", "Engage HDB
 *   DRC-listed renovation contractor"), and Activity says it on each project where the item wasn't already done by the team;
 * - **taken off** — the starter tasks the record closed open again, and Activity says the item is to do again where the team hadn't done it.
 * What it did rides on the record's state (`effects`), so the press's Undo takes back exactly that (`takeBackRecord`). Server-only — the
 * registration's actions call it after they write, never a page.
 */
export type RecordEffects = { tasks: string[]; lines: string[] }

/** The live projects whose checklist lists one of these items, with the team's own answer for each. */
async function projectsListing(items: string[]) {
  if (!items.length) return []
  const rows = await db.select({ id: projects.id, name: projects.name, number: projects.number, leadId: projects.leadId, propertyType: leads.propertyType }).from(projects)
    .innerJoin(leads, eq(leads.id, projects.leadId)).where(and(isNull(projects.deletedAt), isNull(leads.deletedAt)))
  const out = rows.map((p) => ({ ...p, items: itemsFor(complianceKindOf(p.propertyType)).filter((i) => items.includes(i.id)).map((i) => i.id) })).filter((p) => p.items.length)
  if (!out.length) return []
  const own = await db.select().from(projectCompliance).where(and(inArray(projectCompliance.projectId, out.map((p) => p.id)), inArray(projectCompliance.itemId, items)))
  return out.map((p) => ({ ...p, own: new Map(own.filter((o) => o.projectId === p.id).map((o) => [o.itemId, o.state])) }))
}

/** After a registration is recorded done (or taken off): its items' starter tasks and Activity lines on every project that lists them.
    `reopen` = the tasks the record's done-press closed, opened again when it is taken off. */
export async function followRecord(actionId: string, done: boolean, o: { by: string | null; at: Date; reopen?: readonly string[] }): Promise<RecordEffects> {
  const items = itemsProvenBy(actionId)
  const fx: RecordEffects = { tasks: [], lines: [] }
  const list = await projectsListing(items)
  for (const p of list) {
    for (const itemId of p.items) {
      const item = itemById(itemId)
      if (!item) continue
      if (done) {
        const open = await db.select({ id: leadTasks.id }).from(leadTasks).where(and(eq(leadTasks.leadId, p.leadId), eq(leadTasks.complianceItem, itemId), eq(leadTasks.done, false)))
        if (open.length) {
          await db.update(leadTasks).set({ done: true, updatedAt: o.at }).where(inArray(leadTasks.id, open.map((t) => t.id)))
          fx.tasks.push(...open.map((t) => t.id))
        }
      }
      if (p.own.get(itemId) === 'done') continue   // the team had it done already — nothing changes on this project's checklist
      fx.lines.push(await logProjectEvent(db, p.leadId, p.id, done ? 'project_compliance_on_record' : 'project_compliance_off_record',
        { item: item.id, title: item.title, name: p.name, number: p.number, source: shortOf(actionId) }, { actorId: o.by, at: o.at }))
    }
  }
  if (!done && o.reopen?.length) {
    const back = await db.select({ id: leadTasks.id }).from(leadTasks).where(and(inArray(leadTasks.id, [...o.reopen]), eq(leadTasks.done, true)))
    if (back.length) {
      await db.update(leadTasks).set({ done: false, updatedAt: o.at }).where(inArray(leadTasks.id, back.map((t) => t.id)))
      fx.tasks.push(...back.map((t) => t.id))
    }
  }
  return fx
}

/** A registration press's Undo: its lines leave Activity, and the tasks it closed open again (or the ones it opened close again). */
export async function takeBackRecord(fx: RecordEffects | undefined, pressWasDone: boolean): Promise<void> {
  if (!fx) return
  if (fx.lines.length) await db.delete(leadEvents).where(and(inArray(leadEvents.id, fx.lines), inArray(leadEvents.kind, ['project_compliance_on_record', 'project_compliance_off_record'])))
  if (fx.tasks.length) await db.update(leadTasks).set({ done: !pressWasDone, updatedAt: new Date() }).where(inArray(leadTasks.id, fx.tasks))
}

/** The project pages a registration's change reaches — the paths to revalidate. */
export async function pathsFollowing(actionId: string): Promise<string[]> {
  const list = await projectsListing(itemsProvenBy(actionId))
  return list.flatMap((p) => [`/projects/${p.id}/compliance`, `/projects/${p.id}/tasks`])
}
