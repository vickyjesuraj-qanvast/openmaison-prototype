import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { fetchProjectGhostSeed } from '@/lib/ghost-shapes.server'
import { GhostSeedMore } from '@/lib/ghost-shape'

/** (S42 audit A-11 — the S41b-2 note) A project that isn't there, or isn't one this member may open (Who sees a project = who sees its lead),
    answers with its record-not-found and the 404 status: checked here, above the pages' loaders, so a shared or indexed dead link is never a
    streamed 200 (REG-2121's way). A deleted project passes — its page sends the address to the listing that says where it is (fix-E, E-28).
    (the bug-hunt 2026-11-21 — FX2's question 6, R2-1's way) …and the one project in the address tells its loaders the shape it opens in — its
    Tasks / Files first runs, its Money band, its Overview's Open to-dos (lib/ghost-shapes.server.ts `fetchProjectGhostSeed`), as the lead's
    record layout does; the app shell used to seed them for every visible project on every page. Nothing more is drawn here. */
export default async function ProjectRecordLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params
  const [p] = await db.select({ leadId: projects.leadId }).from(projects).where(eq(projects.id, id)).limit(1)
  if (!p || !(await canOpenLead(await fetchViewer(), p.leadId))) notFound()
  const seed = await fetchProjectGhostSeed(id).catch(() => null)
  return seed ? <GhostSeedMore shapes={seed.shapes} counts={seed.counts}>{children}</GhostSeedMore> : <>{children}</>
}
