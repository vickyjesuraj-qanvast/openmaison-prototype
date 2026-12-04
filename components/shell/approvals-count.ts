'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { approvalsWaitingAction } from '@/app/dashboard/approvals-actions'

/**
 * (Round 19 — the whole-app audit 2026-12-03, ASK-C; REG-8200) **The approvals waiting on you, one number for every badge** — the bell, the Dashboard's
 * rail item, the phone dock's home slot and the bell's Waiting on you chip read the same store; it asks the Dashboard's own count (`countApprovalsWaiting`)
 * once as the shell mounts, again on a new page (no more than once in 20 s), when the tab returns, and the moment an answer lands anywhere
 * (`approvalsChanged()` — the bell's and the Dashboard's both call it). A count that can't be read draws no badge.
 */
const CHANGED = 'om:approvals:changed'
let value = 0
let asked = 0
let inflight = false
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export function refreshApprovals(force = false): void {
  if (typeof window === 'undefined' || inflight) return
  const now = Date.now()
  if (!force && now - asked < 20_000) return
  asked = now
  inflight = true
  void approvalsWaitingAction().then((n) => { if (n !== value) { value = n; emit() } }, () => undefined).finally(() => { inflight = false })
}
/** An answer landed: read the count again at once. */
export const approvalsChanged = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGED)) }

export function useApprovalsWaiting(): number {
  const pathname = usePathname()
  useEffect(() => { refreshApprovals() }, [pathname])
  useEffect(() => {
    const again = () => refreshApprovals(true)
    const seen = () => { if (document.visibilityState === 'visible') refreshApprovals() }
    window.addEventListener(CHANGED, again)
    document.addEventListener('visibilitychange', seen)
    return () => { window.removeEventListener(CHANGED, again); document.removeEventListener('visibilitychange', seen) }
  }, [])
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => value, () => 0)
}
