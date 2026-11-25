import type { ReactNode } from 'react'
import { fetchListingGhostSeed } from '@/lib/listing-ghost-seed.server'
import { GhostSeedMore } from '@/lib/ghost-shape'

/** (round 9 2026-11-24 — lane PL, P17) The Leads listing's own layout: above its loader, it tells the ghost how many leads are open and how many
    Won, on hold or lost for this member — so All leads' ghost draws the divider where the page will, when it falls on the first screen
    (lib/listing-ghost-seed.server.ts). The lead's record layout's way (app/leads/[id]/layout.tsx). Nothing is drawn here. */
export default async function LeadsListingLayout({ children }: { children: ReactNode }) {
  const counts = await fetchListingGhostSeed('leads').catch(() => null)
  return counts ? <GhostSeedMore shapes={NO_SHAPES} counts={counts}>{children}</GhostSeedMore> : <>{children}</>
}
const NO_SHAPES: Record<string, boolean> = {}
