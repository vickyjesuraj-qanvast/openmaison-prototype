'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { coverRooms, coversJson, joinCovers, parseCovers, type Covers } from '@/lib/areas/note-cover'

/* (Dane, 2026-11-06 · Cut 9 2026-11-07) The note about typical measurements, covered per home and per browser (`om.areas.noteHidden`, lib/areas/note-cover.ts).
   Kept in memory too, so an Okay lasts the visit when storage is refused. */
const NOTE_KEY = 'om.areas.noteHidden'
const listeners = new Set<() => void>()
let memory: Covers = {}
function load(): Covers {
  try { memory = joinCovers(memory, parseCovers(localStorage.getItem(NOTE_KEY))) } catch { /* memory only */ }
  return memory
}
export function coverNote(leadId: string, roomIds: readonly string[]) {
  memory = coverRooms(load(), leadId, roomIds)
  try { localStorage.setItem(NOTE_KEY, coversJson(memory)) } catch { /* the Okay lasts this visit */ }
  listeners.forEach((f) => f())
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
/** This home's covered rooms: `'*'` while it is still in the old format (every room quiet until its first read), else the rooms' ids. */
export function useNoteCover(leadId: string): '*' | ReadonlySet<string> {
  const snap = useSyncExternalStore(subscribe, () => { const c = load()[leadId]; return c === '*' ? '*' : (c ?? []).join('|') }, () => '')
  return useMemo(() => (snap === '*' ? '*' : new Set(snap ? snap.split('|') : [])), [snap])
}
