import type { ReactNode } from 'react'
import { fetchListingGhostSeed } from '@/lib/listing-ghost-seed.server'
import { GhostSeedMore } from '@/lib/ghost-shape'

/** (round 9 2026-11-24 — lane PL, P16) The Projects listing's own layout: above its loader, it tells the ghost how many projects are open and how
    many completed for this member — so All projects' ghost draws the "Completed · n" divider where the page will (lib/listing-ghost-seed.server.ts).
    The lead's record layout's way (app/leads/[id]/layout.tsx). Nothing is drawn here. */
export default async function ProjectsListingLayout({ children }: { children: ReactNode }) {
  const counts = await fetchListingGhostSeed('projects').catch(() => null)
  return counts ? <GhostSeedMore shapes={NO_SHAPES} counts={counts}>{children}</GhostSeedMore> : <>{children}</>
}
const NO_SHAPES: Record<string, boolean> = {}
