'use server'

import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads, projects } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { loadMenu } from '@/lib/menu/queries'
import { opensProjectView } from '@/lib/settings/roles'
import { workspaceRefusal } from '@/lib/settings/desk'
import { fetchLeadNotes, type LeadNotesData } from '@/lib/leads/notes'
import { fetchLeadActivity, type LeadActivityData } from '@/lib/leads/activity'

/**
 * (the project page 2026-11-24, P6 · P7 — Vicky: "go with your recommendations and build it") What the tab row's Notes & logs and Activity popups
 * read, on their own, when they open (components/projects/record-popups.tsx) — the project's lead's own records, read by the loaders its old tabs
 * read (`fetchLeadNotes`, `fetchLeadActivity` with the project), and read again after every write that landed. Who reads: whoever sees the project
 * (its lead's rule) and opens that popup (it follows the role's Files tick in Settings › Menu, `opensProjectView`). A refusal answers `{ error }`.
 */
async function projectLead(projectId: unknown, view: 'notes' | 'activity'): Promise<{ leadId: string } | { error: string }> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) Marketing never opens a project; Accounting keeps their reach below
  const id = typeof projectId === 'string' && projectId.length <= 80 ? projectId : ''
  const [row] = await db.select({ leadId: projects.leadId }).from(projects).innerJoin(leads, eq(leads.id, projects.leadId))
    .where(and(eq(projects.id, id), isNull(projects.deletedAt), isNull(leads.deletedAt))).limit(1)
  if (!row) return { error: 'This project is not there any more' }
  const viewer = await fetchViewer()
  if (!(await canOpenLead(viewer, row.leadId))) return { error: 'This project is not there any more' }
  await loadMenu()   // the studio's menu — whether the role opens this popup (Settings › Menu › Files)
  if (!opensProjectView(viewer.role, view)) return { error: `You can’t open its ${view === 'notes' ? 'notes and logs' : 'activity'}` }
  return { leadId: row.leadId }
}

/** The project's notes and contact logs — the Notes & logs popup's records (the lead's Notes tab's own loader). */
export async function readProjectNotes(projectId: string): Promise<{ leadId: string; data: LeadNotesData } | { error: string }> {
  const r = await projectLead(projectId, 'notes')
  if ('error' in r) return r
  return { leadId: r.leadId, data: await fetchLeadNotes(r.leadId) }
}

/** The project's feed — the Activity popup's lines (the lead's Activity with the project's own, money only for whoever sees it). */
export async function readProjectActivity(projectId: string): Promise<{ data: LeadActivityData } | { error: string }> {
  const r = await projectLead(projectId, 'activity')
  if ('error' in r) return r
  return { data: await fetchLeadActivity(r.leadId, { projectId: typeof projectId === 'string' ? projectId : '' }) }
}
