import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadAssignees, projects } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { fetchProjectGhostSeed } from '@/lib/ghost-shapes.server'
import { GhostSeedMore } from '@/lib/ghost-shape'
import { mayChangeProject } from '@/lib/projects/policy'

/** (S42 audit A-11 — the S41b-2 note) A project that isn't there, or isn't one this member may open (Who sees a project = who sees its lead),
    answers with its record-not-found and the 404 status: checked here, above the pages' loaders, so a shared or indexed dead link is never a
    streamed 200 (REG-2121's way). A deleted project passes — its page sends the address to the listing that says where it is (fix-E, E-28).
    (the bug-hunt 2026-11-21 — FX2's question 6, R2-1's way) …and the one project in the address tells its loaders the shape it opens in — its
    Tasks / Files first runs, its Money band, its Overview's Open to-dos (lib/ghost-shapes.server.ts `fetchProjectGhostSeed`), as the lead's
    record layout does; the app shell used to seed them for every visible project on every page. Nothing more is drawn here.
    (the consistency round 2026-11-25 — lane F1, A3-21 · A2-07) …and two things the frame's ghost draws before this browser has seen the project:
    the phone's site bar (the page's own rule — the work running, not on hold, this viewer on the project's team: `project.<id>.site-bar`), and the
    viewer's role (`viewer.role`, a words seed), so the ghost's tabs, views and Create links are the ones the studio's menu opens for that role. */
export default async function ProjectRecordLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params
  const [p] = await db.select({ leadId: projects.leadId, stage: projects.stage, onHoldAt: projects.onHoldAt }).from(projects).where(eq(projects.id, id)).limit(1)
  const viewer = await fetchViewer()
  if (!p || !(await canOpenLead(viewer, p.leadId))) notFound()
  const seed = await fetchProjectGhostSeed(id).catch(() => null)
  if (!seed) return <>{children}</>
  const teamIds = (await db.select({ memberId: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, p.leadId)).catch(() => [])).map((a) => a.memberId)
  const siteBar = p.stage === 'in_progress' && (p.onHoldAt === null || p.onHoldAt === undefined) && mayChangeProject(viewer, teamIds, 'project-change')
  const shapes = Object.keys(seed.shapes).length ? { ...seed.shapes, [`project.${id}.site-bar`]: siteBar } : seed.shapes   // a project in the trash seeds nothing
  return <GhostSeedMore shapes={shapes} counts={seed.counts} words={{ 'viewer.role': viewer.role ?? '' }}>{children}</GhostSeedMore>
}
