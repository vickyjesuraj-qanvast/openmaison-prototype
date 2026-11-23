'use server'

import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadTasks } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { fetchLeadTasks, fetchStudioTasks, type LeadTasksData, type TaskRow } from '@/lib/leads/tasks'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import { loadMenu } from '@/lib/menu/queries'
import { isAccounting, isMarketing, opensPath, opensProjectView } from '@/lib/settings/roles'

/**
 * (the to-do consistency round 2026-11-20 — Vicky: "make sure all the task related are absolutely consistent across the prototype") What a to-do's
 * own panel needs, read for ONE to-do from anywhere — the Dashboard's Your day, a project's Overview and Schedule — so a press opens the same
 * panel in place (`TaskPanelAnywhere`) instead of leaving for the To-dos tab. A lead's or a project's to-do reads its lead's to-dos (the tab's
 * own loader, `fetchLeadTasks`), behind Who sees leads; a studio to-do (no lead) reads the To-dos place's, which already holds only what the
 * member may see. A to-do that is gone, or out of reach, answers its rule.
 *
 * (the bug-hunt 2026-11-21, R1-1) The role's own reach holds here as on its To-dos (`fetchStudioTasks`): Accounting reads the To-dos place's
 * list — their own to-dos only, never a record's whole list; Marketing a lead's to-dos while it is a lead, never a project's. `home` is the
 * to-do's own tab when the role opens it, else the To-dos place — the panel's Open in To-dos never lands on a page the role can't open.
 */
export async function loadTaskPanel(taskId: string): Promise<{ leadId: string | null; data: LeadTasksData; home: string } | { error: string }> {
  const T = wordsFor('todo')
  if (typeof taskId !== 'string' || !taskId || taskId.length > 80) return { error: `This ${T.one} was deleted` }
  const [row] = await db.select({ leadId: leadTasks.leadId }).from(leadTasks).where(eq(leadTasks.id, taskId)).limit(1)
  if (!row) return { error: `This ${T.one} was deleted` }
  const viewer = await fetchViewer()
  await loadMenu()   // the studio's menu — the tabs the role opens (`opensPath`)
  if (row.leadId && !isAccounting(viewer.role)) {
    if (!(await canOpenLead(viewer, row.leadId))) return { error: 'You can’t open this lead' }
    const data = await fetchLeadTasks(row.leadId)
    const t = data.tasks.find((x) => x.id === taskId)
    if (!t) return { error: `This ${T.one} was deleted` }
    if (isMarketing(viewer.role) && t.lead?.project) return { error: `You can’t open this ${T.one}` }   // a Won lead's to-dos are its project's (S44O — C6)
    return { leadId: row.leadId, data, home: homeOf(viewer.role, t) }
  }
  /* a studio to-do, and every to-do Accounting opens: the To-dos place's own list, which holds only what the role may see */
  const studio = await fetchStudioTasks()
  const t = studio.tasks.find((x) => x.id === taskId)
  if (!t) return { error: `You can’t open this ${T.one}` }
  return { leadId: row.leadId, data: studio, home: homeOf(viewer.role, t) }
}

/** The to-do's own tab — a project's, a lead's — when the role opens it; else the To-dos place, which lists the role's to-dos. */
function homeOf(role: string, t: TaskRow): string {
  const p = t.lead?.project
  const base = p ? `/projects/${p.id}/tasks` : t.leadId ? `/leads/${t.leadId}/tasks` : '/tasks'
  return base === '/tasks' || (opensPath(role, base) && (!p || opensProjectView(role, 'tasks'))) ? base : '/tasks'
}
