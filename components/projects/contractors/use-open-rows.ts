'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'

/**
 * (the simplify pass 2026-11-02, REG-4600…) By contractor's opened rows — a contractor's week of sites, its code and its count open under its
 * row on a press, and stay open for this browser tab's session only (sessionStorage, guarded: a private window or a blocked store keeps them for
 * the page alone). A per-viewer convenience, never a record. The server and the first client render read none open, so nothing mismatches.
 */
const KEY = 'om.projects.contractors.open'
let memo: string | null = null
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
const read = (): string => {
  if (memo === null) { try { memo = window.sessionStorage.getItem(KEY) ?? '[]' } catch { memo = '[]' } }
  return memo
}
const parse = (raw: string): string[] => { try { const v: unknown = JSON.parse(raw); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [] } catch { return [] } }

export function useOpenRows(): [ReadonlySet<string>, (id: string) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => '[]')
  const open = useMemo(() => new Set(parse(raw)), [raw])
  const toggle = useCallback((id: string) => {
    const next = new Set(parse(read()))
    if (next.has(id)) next.delete(id); else next.add(id)
    memo = JSON.stringify([...next])
    try { window.sessionStorage.setItem(KEY, memo) } catch { /* this page only */ }
    listeners.forEach((l) => l())
  }, [])
  return [open, toggle]
}
