import type { ReactNode } from 'react'
import { fetchHangoutOwnGhostSeed } from '@/lib/ghost-shapes.server'
import { GhostSeedMore } from '@/lib/ghost-shape'

/** (round 6 2026-11-22 — pm2-s27's ghosts) A homeowner's own Hangout page's layout: read here, above its loader, the booking in the address tells the
    ghost the shape its chat opens in and its own sentences (lib/ghost-shapes.server.ts `fetchHangoutOwnGhostSeed`; the token pair is the permission,
    as the page's), so the loader and the reveal draw the page's lines where the page's wrap. Nothing is drawn here. */
export default async function HangoutOwnLayout({ children, params }: { children: ReactNode; params: Promise<{ token: string; reg: string }> }) {
  const { token, reg } = await params
  const seed = await fetchHangoutOwnGhostSeed(token, reg).catch(() => null)
  return seed && seed.shapes['hangout.own.seeded'] ? <GhostSeedMore shapes={seed.shapes} counts={seed.counts} words={seed.words}>{children}</GhostSeedMore> : <>{children}</>
}
