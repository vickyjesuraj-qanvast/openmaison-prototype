import type { Metadata } from 'next'
import { opensPlainly, projectOpenSlug } from '@/lib/menu/tabs'   // (the menu's tabs, REG-5470)
import { arrivesFromOutside } from '@/lib/menu/tabs-server'
import { notFound, redirect } from 'next/navigation'
import { isDeletedProject } from '@/lib/projects/handover'
import { readFrom } from '@/lib/nav'
import { fetchProjectDetail, projectLeadId } from '@/lib/projects/queries'
import { ProjectFrame } from '@/components/projects/project-frame'
import { ProjectTasksProvider } from '@/components/projects/project-overview'   // (the to-do consistency round 2026-11-20, K2 · K5)
import { fetchLeadTasks } from '@/lib/leads/tasks'
import { isAccounting } from '@/lib/settings/roles'
import { projectHref } from '@/lib/projects/tabs'
import { withQuery } from '@/lib/nav'
import { refusesPath } from '@/lib/leads/visibility'   // (S44O — C6)
import { AccessGate } from '@/components/shell/access-gate'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  if (await refusesPath(`/projects/${id}`)) return { title: 'Projects' }   // (S44O — C6) no project's name in a tab that is not theirs
  const d = await fetchProjectDetail(id)
  return { title: d ? `${d.project.name} · Projects` : 'Project' }
}

/** (REG-931) A project's Overview. A project the viewer may not see (its lead's rule) answers not found. `?from=` names where it was opened from. */
export default async function ProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams])
  if (await refusesPath(`/projects/${id}`)) return <AccessGate section="Projects" />   // (S44O — call C6) a project is never Marketing's — before a record is read
  /* (the to-do consistency round 2026-11-20 — K2 · K5, REG-5603) the project's to-dos as its To-dos tab reads them, beside the record — the lead's
     Overview's way (app/leads/[id]/(overview)/page.tsx): the Open to-dos card's faces and its in-place panel. Read together; handed on only
     once the record says the viewer may open the project. */
  const tasksRead = projectLeadId(id).then((leadId) => (leadId ? fetchLeadTasks(leadId) : null)).catch(() => null)
  const d = await fetchProjectDetail(id)
  if (!d) { if (await isDeletedProject(id)) redirect(`/projects?deleted=${encodeURIComponent(id)}`); notFound() }   // (Projects round 7) a deleted project's address lands on the listing — (fix-E, E-28) which says where it is
  if (isAccounting(d.viewer.role)) redirect(withQuery(projectHref(id, 'money'), sp))   // (parity map, PR-022 · FR-040) Accounting opens a project on its Money
  /* (the menu's tabs, REG-5470) a project opens on the tab the studio chose for the role (Settings › Menu) — only when nothing else is asked of
     the Overview (`?created=1`, `?edit=1` stay here) */
  if (opensPlainly(sp) && await arrivesFromOutside(projectHref(id))) { const slug = projectOpenSlug(d.viewer.role); if (slug) redirect(withQuery(projectHref(id, slug), sp)) }
  return <ProjectTasksProvider data={await tasksRead}><ProjectFrame d={d} tab="" origin={readFrom(sp.from)} /></ProjectTasksProvider>
}
