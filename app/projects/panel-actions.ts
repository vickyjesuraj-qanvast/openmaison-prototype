'use server'

import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads, projects } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { loadMenu } from '@/lib/menu/queries'
import { opensProjectView } from '@/lib/settings/roles'
import { workspaceRefusal } from '@/lib/settings/desk'
import { fetchLeadActivity, type LeadActivityData } from '@/lib/leads/activity'

/**
 * (the project page 2026-11-24, P7 — Vicky: "go with your recommendations and build it") What the Activity popup reads, on its own, when it opens
 * (components/projects/record-popups.tsx) — the project's lead's own feed, read by the loader its old tab read (`fetchLeadActivity` with the
 * project). Who reads: whoever sees the project (its lead's rule) and opens Activity — (Vicky's pending calls 2026-11-25, STD-5) the project's own
 * reach on both pages, no tab's tick (`opensProjectView` → `projectViewTab('activity')` is no tab's); Accounting keeps their reach of a project.
 * A refusal answers `{ error }`. (STD-8) The Notes & logs popup's read, `readProjectNotes`, went with the popup.
 */
async function projectLead(projectId: unknown, view: 'activity'): Promise<{ leadId: string } | { error: string }> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) Marketing never opens a project; Accounting keeps their reach below
  const id = typeof projectId === 'string' && projectId.length <= 80 ? projectId : ''
  const [row] = await db.select({ leadId: projects.leadId }).from(projects).innerJoin(leads, eq(leads.id, projects.leadId))
    .where(and(eq(projects.id, id), isNull(projects.deletedAt), isNull(leads.deletedAt))).limit(1)
  if (!row) return { error: 'This project is not there any more' }
  const viewer = await fetchViewer()
  if (!(await canOpenLead(viewer, row.leadId))) return { error: 'This project is not there any more' }
  await loadMenu()   // the studio's menu — read before `opensProjectView` (Activity follows no tab's tick since STD-5; the call keeps the one rule)
  if (!opensProjectView(viewer.role, view)) return { error: 'You can’t open its activity' }
  return { leadId: row.leadId }
}

/** The project's feed — the Activity popup's lines (the lead's Activity with the project's own, money only for whoever sees it). */
export async function readProjectActivity(projectId: string): Promise<{ data: LeadActivityData } | { error: string }> {
  const r = await projectLead(projectId, 'activity')
  if ('error' in r) return r
  return { data: await fetchLeadActivity(r.leadId, { projectId: typeof projectId === 'string' ? projectId : '' }) }
}
