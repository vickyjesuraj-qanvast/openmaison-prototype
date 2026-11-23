import type { TaskGroup } from '@/lib/leads/task-groups'
import type { TaskRow } from '@/lib/leads/tasks'
import type { TaskRowAction } from './tasks-table'

/*
 * (To-dos round 2, 20 Nov 2026) The Kanban's props — the contract between the list's orchestrator (lead-tasks.tsx, which owns every state and
 * every server call) and the board (tasks-board.tsx, which draws columns and cards and reports presses and drops). The board is the Leads
 * listing's own Kanban look (components/leads/kanban/board.module.css: column · colHead · colName · colCount · colBody · card · cardData ·
 * cardHead · cardName · cardMeta · cardFoot), calm: neutral columns, the Overdue column's name in red words, no dividers, one quiet
 * "Add a to-do" where a column ends.
 */
export type TasksBoardProps = {
  /** The columns in order — `groupTasks(…, { allBuckets: true })` for due dates, so an empty Today still stands. */
  groups: readonly TaskGroup[]
  /** Every to-do the groups name (by id). */
  tasks: readonly TaskRow[]
  now: number
  /** Nobody has opened them yet — the house unseen band + a bold title (REG-131). */
  unseen: ReadonlySet<string>
  /** Ticked during this visit: drawn in place, ring filled green, title struck through (round 2: a ticked to-do stays until the list is next opened). */
  kept: ReadonlySet<string>
  /** The card's first line says the client (icon · name · record) — false when the columns ARE the clients. */
  showClient: boolean
  /** A project's tab: the milestone a card sits in, said on its card. */
  milestoneOf?: (t: TaskRow) => string | null
  /** A press anywhere on the card (but its ring, faces, ⋮) opens the to-do's panel. */
  onOpen: (task: TaskRow) => void
  /** The card's ring: tick or reopen. */
  onToggleDone: (task: TaskRow) => void
  /** The faces / person_add on the card (shown on hover / focus at a desk, always under a finger). */
  onAssign: (task: TaskRow, anchor: HTMLElement) => void
  /** The card's ⋮ — the row menu's actions. */
  onRowMenu: (task: TaskRow, action: TaskRowAction) => void
  /** "Add a to-do" at the end of a column (only for groups that carry `add`). */
  onAdd?: (group: TaskGroup) => void
  /** May this card be dropped on that column? (Due: not on Overdue; Client: never; Milestone: any.) No `canDrop` → no dragging at all. */
  canDrop?: (task: TaskRow, to: TaskGroup) => boolean
  /** A card dropped on another column; `anchor` is the card, for a picker that opens beside it. */
  onMove?: (task: TaskRow, to: TaskGroup, anchor: HTMLElement) => void
}
