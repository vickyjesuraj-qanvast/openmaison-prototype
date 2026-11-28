'use client'

import { useSyncExternalStore } from 'react'
import { groupByChoices, isTaskGroupBy, type TaskGroupBy } from './task-groups'
import type { TaskScope } from './task-filters'
import { knobOf } from '@/lib/menu/model'   // (the studio knobs 2026-11-27) the studio's own starting points

/*
 * (To-dos round 2 — Vicky 20 Nov 2026: "go with all your recommendations and build it", D2 · D3 · D5) What a browser remembers about a to-do
 * list, per place — the To-dos place (`studio`), a lead's To-dos tab, a project's: the view (List · Kanban), the grouping, and the place's
 * scope once someone picked one. Per browser, as the Leads listing's view (lib/leads/view-pref.ts); the address wins over it (`?view=` ·
 * `?group=` · `?scope=`), the member's default under it. The server snapshot is null, so the markup hydrates as the default and the stored
 * choice takes over on the first client render — the house way (lib/prefs.ts).
 */

export type TodoPlace = 'studio' | 'lead' | 'project'
export type TodoView = 'list' | 'kanban'
export const isTodoView = (v: unknown): v is TodoView => v === 'list' || v === 'kanban'

export const todoViewKey = (p: TodoPlace) => `om.todos.view.${p}`
export const todoGroupKey = (p: TodoPlace) => `om.todos.group.${p}`
export const TODO_SCOPE_KEY = 'om.todos.scope'
/** (gaps build, package C — 16) the To-dos place's old ⋮ › "Group by project" — retired: a browser that had it on opens Grouped by client (D3). */
const OLD_BY_PROJECT = 'om.tasks.byProject'

const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  window.addEventListener('storage', cb)   // another tab changed it
  return () => { listeners.delete(cb); window.removeEventListener('storage', cb) }
}
const raw = (key: string): string | null => { try { return localStorage.getItem(key) } catch { return null } }

export function readTodoView(p: TodoPlace): TodoView | null { const v = raw(todoViewKey(p)); return isTodoView(v) ? v : null }
export function readTodoGroup(p: TodoPlace): TaskGroupBy | null {
  const v = raw(todoGroupKey(p))
  if (isTaskGroupBy(v) && groupByChoices(p).includes(v)) return v
  if (p === 'studio' && raw(OLD_BY_PROJECT) === '1') return 'client'
  return null
}
const SCOPES: readonly TaskScope[] = ['all', 'mine', 'unassigned', 'studio']
export function readTodoScope(): TaskScope | null { const v = raw(TODO_SCOPE_KEY); return v && (SCOPES as readonly string[]).includes(v) ? (v as TaskScope) : null }

export const useTodoView = (p: TodoPlace): TodoView | null => useSyncExternalStore(subscribe, () => readTodoView(p), () => null)
export const useTodoGroup = (p: TodoPlace): TaskGroupBy | null => useSyncExternalStore(subscribe, () => readTodoGroup(p), () => null)
export const useTodoScope = (): TaskScope | null => useSyncExternalStore(subscribe, readTodoScope, () => null)

/** Remember a choice for this browser (a `null` forgets it). */
export function rememberTodo(key: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value) } catch { /* private window: the address still carries it */ }
  if (key === todoGroupKey('studio')) { try { localStorage.removeItem(OLD_BY_PROJECT) } catch { /* nothing to forget */ } }   // the retired flag gives way to the first real choice
  listeners.forEach((l) => l())
}

/** (the studio knobs 2026-11-27 — call 8) What a to-do list opens grouped by where nobody chose: the studio's knob `todos.group_by` — `none`
 *  (OpenMaison's standard: the flat list, the due chips in the bar) or `due` (Urban Home Design: grouped by due date). The page, its ghosts and
 *  the address all read this one default; a member's own choice (`om.todos.group.<place>`, `?group=`) still wins over it. */
export const studioTodoGroup = (): TaskGroupBy => knobOf('todos.group_by')

/** The view and the grouping into the address, beside whatever it already holds (no navigation) — `null` as the entry's state, so the router
 *  takes the new address in (lib/leads/view-pref.ts, parity P-18). The default (List · the studio's grouping, `studioTodoGroup`) leaves no word
 *  in the address — (the studio knobs 2026-11-27) `?group=` is written only off the studio's default, whichever that is. */
export function writeTodoAddress(patch: { view?: TodoView; group?: TaskGroupBy }) {
  try {
    const url = new URL(window.location.href)
    if (patch.view) { if (patch.view === 'list') url.searchParams.delete('view'); else url.searchParams.set('view', patch.view) }
    if (patch.group) { if (patch.group === studioTodoGroup()) url.searchParams.delete('group'); else url.searchParams.set('group', patch.group) }
    window.history.replaceState(null, '', url)
  } catch { /* a browser's replaceState budget: the next change writes it */ }
}
