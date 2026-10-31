'use client'

import { useCountPref } from '@/lib/prefs'

/** (the calm UI build 2026-10-27 — 5-38, REG-708 · REG-817) What Plan › Usage's By member drew last on this month, so its ghost
    (components/company/company-ghosts.tsx `UsageGhost`) lands where the page does. (the restore 2026-10-31, R-314 · R-315) By member lists every
    active member again, with its Status column always — the shape is the member count alone. */
export const USAGE_SHAPE = { members: 'om.count.usage.members' } as const

/** The ghost's read of it — a first visit draws the demo studio's own (its nine active members). */
export function useUsageShape() {
  const members = useCountPref(USAGE_SHAPE.members, 9)
  return { members }
}
