import type { TaskGroup } from '@/lib/leads/task-groups'
import type { TaskRow } from '@/lib/leads/tasks'
import { stageLabel } from '@/lib/leads/enums'   // (Vicky's pending calls 2026-11-25, R10-6) "On hold" on screen

/*
 * (To-dos round 2 — Vicky 20 Nov 2026: "go with all your recommendations and build it"; D10, the calm Kanban) What a Kanban card and a column
 * head say, pure: the card's client line (the client's name first, the record after it — "Benjamin Han · P-2026-002", "Kelvin Goh · Lead ·
 * New", "General"), whether a column is a milestone (a card there needs no milestone line), and where a card's ⋮ › Move to… can take it.
 * The board (tasks-board.tsx) draws them; the groups themselves come from lib/leads/task-groups.ts.
 */

export type CardClient = {
  /** The glyph the To-dos place uses for each kind: a project's business_center, a lead's people_alt, a general to-do's domain. */
  icon: 'business_center' | 'people_alt' | 'domain'
  name: string
  /** The record after the name — the project's number, the lead's stage; nothing for a general to-do. */
  record: string | null
  /** The line as one string — the card's words and its tooltip when cut. */
  words: string
}

/** A card's client line. A project's names its number only (the drawing's "Benjamin Han · P-2026-002"; the column head and the list's For
 *  cell carry the flat's name too) — a lead's its stage, as the list's For cell does. */
export function cardClientOf(t: Pick<TaskRow, 'lead'>): CardClient {
  const l = t.lead
  if (l?.project) return { icon: 'business_center', name: l.name, record: l.project.number, words: `${l.name} · ${l.project.number}` }
  if (l) return { icon: 'people_alt', name: l.name, record: `Lead · ${stageLabel(l.stage)}`, words: `${l.name} · Lead · ${stageLabel(l.stage)}` }
  return { icon: 'domain', name: 'General', record: null, words: 'General' }
}

/** A milestone's column (Grouped by milestone): its cards don't repeat the milestone. Done carries no add and keeps the line. */
export const isMilestoneGroup = (g: Pick<TaskGroup, 'add'>): boolean => !!g.add && 'milestoneId' in g.add

/** The column a to-do sits in, by the groups' ids. */
export function groupKeyOf(groups: readonly Pick<TaskGroup, 'key' | 'ids'>[], id: string): string | null {
  for (const g of groups) if (g.ids.includes(id)) return g.key
  return null
}

/** Where ⋮ › Move to… can take a card: the columns the host accepts it in, in reading order, with the one it is in marked (`here`). A column it
 *  may not go to (Overdue, a date already past) is left out of the list, as a drag dims it. Nothing to offer when it can go nowhere else. */
export function moveChoices<G extends Pick<TaskGroup, 'key'>>(task: TaskRow, groups: readonly G[], from: string | null, canDrop: (t: TaskRow, to: G) => boolean): { group: G; here: boolean }[] {
  const out = groups.filter((g) => g.key === from || canDrop(task, g)).map((g) => ({ group: g, here: g.key === from }))
  return out.some((c) => !c.here) ? out : []
}

/** A column head's "n overdue" — a client's column, in red words (never colour alone). */
export const lateWords = (n: number): string => `${n} overdue`
