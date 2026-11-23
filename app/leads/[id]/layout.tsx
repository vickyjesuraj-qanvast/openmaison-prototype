import type { ReactNode } from 'react'
import { fetchLeadGhostSeed } from '@/lib/ghost-shapes.server'
import { GhostSeedMore } from '@/lib/ghost-shape'

/** (the bug-hunt 2026-11-21, R2-1) The lead's record layout: read here, above the Overview's and the tabs' loaders, the one lead in the address tells
    them the shape it opens in — its list tabs' first runs, the Overview's empty cards, the brief's Show more, its to-dos by group, its project
    (REG-817's "what the server knows now", lib/ghost-shapes.server.ts `fetchLeadGhostSeed`), as the quote editor's layout tells its loader. The
    app shell used to seed these for every visible lead on every page. Nothing is drawn here. */
export default async function LeadRecordLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params
  const seed = await fetchLeadGhostSeed(id).catch(() => null)
  return seed ? <GhostSeedMore shapes={seed.shapes} counts={seed.counts}>{children}</GhostSeedMore> : <>{children}</>
}
