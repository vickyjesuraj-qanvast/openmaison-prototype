import type { ReactNode } from 'react'
import { fetchHangoutGhostSeed } from '@/lib/ghost-shapes.server'
import { GhostSeedMore } from '@/lib/ghost-shape'

/** (round 6 2026-11-22 — pm2-s27's ghosts) A Hangout's record layout: read here, above its loader, the one Hangout in the address tells its ghost
    how many people booked a chat — How it went's line under the tiles, set in its own words (lib/ghost-shapes.server.ts `fetchHangoutGhostSeed`),
    as a lead's layout tells its ghosts their shape. Nothing is drawn here. */
export default async function HangoutRecordLayout({ children, params }: { children: ReactNode; params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  const seed = await fetchHangoutGhostSeed(eventId).catch(() => null)
  return seed && (Object.keys(seed.counts).length || Object.keys(seed.words).length) ? <GhostSeedMore shapes={{}} counts={seed.counts} words={seed.words}>{children}</GhostSeedMore> : <>{children}</>
}
