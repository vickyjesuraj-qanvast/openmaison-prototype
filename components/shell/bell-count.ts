'use client'

import { useMemo } from 'react'
import { useMediaQuery } from '@/lib/breakpoint'

/** The key `railBadges` adds beside `notifications`: how many of its unread are the keyboard shortcuts' arrival note (R64). */
export const KEYS_NOTE_KEY = 'notifications:keys'

/**
 * (Round 19, SH-11 — REG-8198) A device with no mouse has no keyboard to press ? on: the shortcuts note is never an unread dot or a count there.
 * The bell panel marks it read when it opens; this keeps it out of the rail's and the top bar's count before then. Everything else passes through.
 */
export function useBellBadges(badges: Record<string, number> | undefined): Record<string, number> | undefined {
  const touch = useMediaQuery('(hover: none) and (pointer: coarse)')   // the server's snapshot is false: a desk never flashes without the note
  return useMemo(() => {
    const note = badges?.[KEYS_NOTE_KEY] ?? 0
    if (!badges || !touch || note <= 0) return badges
    const rest = { ...badges }
    const left = (rest.notifications ?? 0) - note
    if (left > 0) rest.notifications = left; else delete rest.notifications
    return rest
  }, [badges, touch])
}
