'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

/**
 * (UAT round 2026-11-02 — row 631, Builders Plus: "newly created tasks, approvals and status updates are not appearing … users have to refresh or
 * click around multiple times"; see also row 365) A page reads its server data again when the person comes back to it: the browser tab becomes
 * visible again, or the window takes the focus back from another window (two people side by side in a demo, an email, WhatsApp). One house hook
 * for every page that lists what other members change — the rail's Tasks, a lead's and a project's Tasks tab, the Leads listing, the Dashboard.
 *
 * What it does is `router.refresh()`: the server components render again with the records as they stand, while everything the person holds in
 * the page — a half-typed task, an open panel, a selection — stays where it was (React keeps client state across a refresh).
 *
 * Throttled, so a person flicking between two windows never sets off a refresh a second: a return counts only after `minAwayMs` away, and at most
 * one refresh per `throttleMs`. `onReturn(awayMs)` runs first, before the refresh (the Dashboard moves its "since you were last here" mark there,
 * after a longer time away). Real-time push — a teammate's task arriving while you look at the page — is the developers' (a socket or a server
 * event behind the same `router.refresh()`), not this hook's.
 */
export function useRefreshOnReturn({ enabled = true, minAwayMs = 3_000, throttleMs = 15_000, focus = true, onReturn }: {
  enabled?: boolean
  /** How long the page must have been out of sight (or out of focus) for a return to count. */
  minAwayMs?: number
  /** The least time between two refreshes. */
  throttleMs?: number
  /** Count the window taking the focus back too, not only the tab becoming visible. */
  focus?: boolean
  /** Runs before the refresh, with how long the person was away. */
  onReturn?: (awayMs: number) => void
} = {}) {
  const router = useRouter()
  /* the latest `onReturn` without re-subscribing every render (a ref written in an effect, never read in render) */
  const call = useRef(onReturn)
  useEffect(() => { call.current = onReturn }, [onReturn])
  useEffect(() => {
    if (!enabled) return
    let leftAt: number | null = null
    let last = 0
    const leave = () => { if (leftAt === null) leftAt = Date.now() }
    const back = () => {
      if (leftAt === null) return
      const now = Date.now(), away = now - leftAt
      leftAt = null
      if (away < minAwayMs || now - last < throttleMs) return
      last = now
      call.current?.(away)
      router.refresh()
    }
    const vis = () => { if (document.visibilityState === 'hidden') leave(); else back() }
    document.addEventListener('visibilitychange', vis)
    if (focus) { window.addEventListener('blur', leave); window.addEventListener('focus', back) }
    return () => {
      document.removeEventListener('visibilitychange', vis)
      if (focus) { window.removeEventListener('blur', leave); window.removeEventListener('focus', back) }
    }
  }, [enabled, minAwayMs, throttleMs, focus, router])
}
