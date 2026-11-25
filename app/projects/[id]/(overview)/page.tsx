import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { opensPlainly, projectOpenSlug } from '@/lib/menu/tabs'   // (the menu's tabs, REG-5470)
import { arrivesFromOutside } from '@/lib/menu/tabs-server'
import { loadMenu } from '@/lib/menu/queries'
import { projectPageOf } from '@/lib/menu/model'
import { isDeletedProject } from '@/lib/projects/handover'
import { fetchProjectDetail, projectLeadId } from '@/lib/projects/queries'
import { ProjectFrame } from '@/components/projects/project-frame'
import { ProjectTasksProvider } from '@/components/projects/project-overview'   // (the to-do consistency round 2026-11-20, K2 · K5)
import { fetchLeadTasks } from '@/lib/leads/tasks'
import { isAccounting } from '@/lib/settings/roles'
import { isProjectPanel, panelViewOf, projectHref } from '@/lib/projects/tabs'
import { readFrom, withQuery } from '@/lib/nav'
import { fetchViewer, refusesPath } from '@/lib/leads/visibility'   // (S44O — C6)
import { AccessGate } from '@/components/shell/access-gate'

export const dynamic = 'force-dynamic'

/** A query value, once (`?panel=a&panel=b` reads a). */
const one = (v: string | string[] | undefined): string | null => (Array.isArray(v) ? v[0] : v) ?? null

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  if (await refusesPath(`/projects/${id}`)) return { title: 'Projects' }   // (S44O — C6) no project's name in a tab that is not theirs
  /* (the standard page 2026-11-25) Schedule first's address only redirects — its tab's page names itself */
  if (projectPageOf(await loadMenu()) === 'schedule') return { title: 'Projects' }
  const d = await fetchProjectDetail(id)
  return { title: d ? `${d.project.name} · Projects` : 'Project' }
}

/**
 * (REG-931) A project's address. (the standard page 2026-11-25 — REG-6456, Vicky: "our default should have default what we had earlier", his pick
 * "Demo back to earlier") It draws the studio's project page, a studio setting (Settings › Menu › A project's page):
 *   · **OpenMaison's standard** (the default studio's and every new studio's) — the project's **Overview**, as before 24 Nov: a project the viewer
 *     may not see answers not found, a deleted one lands on the listing that says where it is (fix-E, E-28), Accounting opens on Payments, and an
 *     arrival from outside opens on the tab the studio chose for the role (REG-5470).
 *   · on both, round 9's `?panel=notes` lands on the Notes & logs view; `?panel=client` and `?panel=activity` open the header's popups (REG-6480 ·
 *     REG-6490).
 *   · **Schedule first** (Urban Home's option, round 9 — the project page 2026-11-24, P1) — no Overview: the address opens the tab the role opens on
 *     (the Schedule by default), keeping every query it was given (`?created=1`, `?edit=1`, `?run=`, `?panel=`) for the frame to answer.
 * Marketing meets the house gate before a record is read.
 */
export default async function ProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams])
  if (await refusesPath(`/projects/${id}`)) return <AccessGate section="Projects" />   // (S44O — call C6) a project is never Marketing's — before a record is read
  const menu = await loadMenu()   // the studio's menu — its project page and the tab the role opens on (Settings › Menu)
  /* (the standard page 2026-11-25 — REG-6492) round 9's Notes & logs popup (`?panel=notes`) is a view again on both pages — `?panel=client` and
     `?panel=activity` stay, the header's Client details and the ⋮'s Activity (REG-6480 · 6490) */
  const panel = one(sp.panel)
  if (isProjectPanel(panel) && panelViewOf(panel)) { const rest = { ...sp }; delete rest.panel; redirect(withQuery(projectHref(id, panelViewOf(panel)), rest)) }
  if (projectPageOf(menu) === 'schedule') {
    if (!(await projectLeadId(id))) { if (await isDeletedProject(id)) redirect(`/projects?deleted=${encodeURIComponent(id)}`); notFound() }
    const viewer = await fetchViewer()
    redirect(withQuery(projectHref(id, projectOpenSlug(viewer.role)), sp))
  }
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
