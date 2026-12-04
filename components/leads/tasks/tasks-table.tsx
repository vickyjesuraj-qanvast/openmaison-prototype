'use client'

import { Fragment, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { Checkbox, Link, Tag } from '@/components/ds'
import { DropdownItem, DropdownLabel, MENU_WIDTH } from '@/components/leads/dropdown'
import { PortalMenu } from '@/components/om/portal-menu'
import { SelectTrigger } from '@/components/om/select-trigger'
import { Avatar } from '@/components/om/avatar'
import { ColumnResizer, flexVars, useColumnWidths } from '@/components/om/column-resize'
import { useColumnLayout, type TableColumn, type TableColumnDef } from '@/components/om/table-columns'
import { TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import { useSheetLayout } from '@/components/om/sheet'
import { TaskCard } from './task-card'
import cardStyles from './task-card.module.css'
import { dueChip, forDoorOf } from './task-card-words'
import { useColumnDrag } from '@/components/om/column-drag'
import { useOverflowX } from '@/components/om/use-overflow-x'
import { Icon } from '@/components/om/icon'
import NextLink from 'next/link'
import { withFrom } from '@/lib/nav'
import type { TaskLead } from '@/lib/leads/tasks'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { EMPTY, displayDue } from '@/lib/format'
import type { TaskRow } from '@/lib/leads/tasks'
import { isTaskSortKey, taskHeadWords, type TaskHeadSort, type TaskSortKey } from '@/lib/leads/task-filters'
import type { Member } from '@/lib/db/schema'
import { OutsideBadge } from './outside-person'   // (gaps build, package C — M-03)
import { outsideOf } from '@/lib/leads/outside'
import styles from './tasks-table.module.css'
import { BLANK_TASK_TITLE } from '@/lib/leads/task-title'   // (the pending calls build 2026-11-03 — card v1-blank-task)
import { countOf, wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import type { ListDivider } from '@/lib/listing-divider'
import { clientOfTask, dueWordsIn, type TaskGroup } from '@/lib/leads/task-groups'   // (To-dos round 2) the one grouping rule, and a to-do's client

const NO_HOVER = '(hover: none)'
export type TaskRowAction = 'complete' | 'rename' | 'template' | 'duplicate' | 'delete' | 'send-outside'   // (gaps build, package C — M-03)

export type TasksTableProps = {
  /** The visible columns in the user's order (useTableColumns, REG-454). */
  columns: readonly TableColumn[]
  /** The rail's Tasks page (REG-466): the add row's Lead cell is a picker — Studio (no lead) or one of the live leads. */
  leadPicker?: LeadPicker
  /** A head dropped in a new place — the visible keys in their new order (useTableColumns.reorder). */
  onReorder: (keys: string[]) => void
  /** (To-dos round 2, D4) The list's groups in reading order, each with its to-dos as the list orders them and whether it is folded; one group
      keyed 'all' draws no head (the list isn't grouped). */
  groups: readonly TaskListGroup[]
  /** (round 19 · LD-30) an All list's quiet divider before the done to-dos (lib/listing-divider.ts): drawn in the one ungrouped group, before its row `at`. */
  divider?: ListDivider | null
  /** A group head's chevron: fold it or open it (for the visit). */
  onFold: (key: string) => void
  /** A group head's "+ Add a to-do" (on its hover / focus at a desk, always under a finger) — for the groups that take an add. */
  onAddToGroup?: (group: TaskGroup) => void
  /** Ticked during this visit: drawn in place, the ring filled green, the title struck through (D8). */
  kept: ReadonlySet<string>
  /** The row whose picker (Members · Due · Tags) is open — its tools stay shown while it is (D7). */
  picking?: string | null
  /** Clock captured by the caller (purity rule) — overdue = open + due before today. */
  now: number
  selected: Set<string>
  onSelect: (ids: Set<string>) => void
  /** Tasks nobody has opened yet (`seenAt === null`, REG-131 for tasks): primary band + bold title. */
  unseen: Set<string>
  /**
   * (REG-275) Tasks the live search found by their DESCRIPTION alone — the title cell prints an "In description"
   * chip for them so the hit is explainable (the description is not in the row). Empty while the box is empty.
   */
  descriptionMatches?: Set<string>
  /** Inline add row (frame 194) at the top of the table — or (D4) under the head of the group it adds to. */
  adding: boolean
  /** (D4) The group the add row sits under (its key) — null: the table's top. */
  addAt?: string | null
  /** (D4) What the new to-do starts with from its group: its day, its milestone — said in the add row's cells. */
  addPreset?: { due?: Date | null; milestone?: string | null } | null
  onAddSubmit: (title: string) => void
  /** Changes per inline save: remounts the add row empty + focused so entry chains (REG-257). */
  addKey?: number
  onAddCancel: () => void
  /** Row being renamed — the same field treatment on that row, pre-filled with the title (the row menu's Rename, REG-472). */
  renaming: string | null
  /** (UX audit 2026-09-30, T6) A double-click on the title — the panel opens with its Task name selected, to rename there. */
  onRenameInPanel?: (task: TaskRow) => void
  /** (T4) The members the new task will carry — the lead's, until changed — and the add row's person_add that changes them. */
  addMembers?: Member[]
  onAddAssign?: (anchor: HTMLElement) => void
  onRenameSubmit: (id: string, title: string) => void
  onRenameCancel: () => void
  onOpen: (task: TaskRow, anchor: HTMLElement) => void
  /** The title cell's comment chip opens the comments panel straight away (user 2026-08-30). */
  onOpenComments: (task: TaskRow) => void
  onToggleDone: (task: TaskRow) => void
  onAssign: (task: TaskRow, anchor: HTMLElement) => void
  onDue: (task: TaskRow, anchor: HTMLElement) => void
  onAddTags: (task: TaskRow, anchor: HTMLElement) => void
  onRowMenu: (task: TaskRow, action: TaskRowAction) => void
  onEdit: (task: TaskRow) => void
  /** Bottom bar "+ New task" (902:26450) — under the list at every width, beside the toolbar's New task ▾ (Vicky 2026-10-29). */
  onAddClick?: () => void
  /** (Dane UAT 11.02) The task the add row just created — brought into view and pulsed once; `n` changes per add. */
  pulse?: { id: string; n: number } | null
  /** (Projects round 2) A project's milestones: the Milestone cell names the one a task sits in and picks another. */
  milestonePicker?: MilestonePicker
  /** (pending modules S05) The head's own order (Due date · Status), held by the orchestrator — one sort with Filters'. */
  sort?: TaskHeadSort
  onSort?: (key: TaskSortKey) => void
  /** (Leads on the move, L4 — P-10 · C-06) A phone's or a touch tablet's add: the quick add, docked where the "Add Task" bar stands — the
      inline add row (frame 194) stays the desk's. */
  composer?: ReactNode
  /** The rail's Tasks page: a phone card names whose task it is. */
  studio?: boolean
  /** (D4) Grouped by client: the heads name the client, so a phone card's client line steps aside (the table's For column is the caller's). */
  showFor?: boolean
  /** (the consistency round 2026-11-25 — A2-18, REG-6364) who is looking: where a row's For opens (`forDoorOf`) when the studio's menu closes the
      record's To-dos tab for them */
  viewerRole?: string | null
  /** (the studio knobs 2026-11-27 — call 11) the studio's `todos.columns_at_rest`, said on the table (`data-rest`) for its stylesheet's tracks */
  rest?: TaskColumnsRest
}
/** (To-dos round 2, D4) One group of the list as the table draws it. */
export type TaskListGroup = { group: TaskGroup; tasks: TaskRow[]; folded: boolean }
export type MilestonePicker = { options: { id: string; title: string }[]; onPick: (task: TaskRow, milestoneId: string | null) => void }

/* Column order + head copy — sentence case, exactly as the mock types it (spec 01). Tags has no sort icon. */
/** The table's columns (902:26387): Title locked first; the user's order, visibility and pins come from Column settings (REG-454).
    `track` is the mock's px — the floor the rows never squeeze under (REG-430); the flex bases live in the CSS.
    (To-dos round 2, D7 — his word 2026-11-20) Creator and Status rest in Column settings on every to-do table (`hidden`): the panel says who
    created it, the ring says done; Column settings brings either back, and Status keeps its sort there. A member's saved columns win. */
export const TASK_COLUMN_DEFS: readonly TableColumnDef[] = [
  { key: 'title', label: 'Title', track: '320', locked: true },   /* floor 320 (was the mock's 420, owner 2026-09-17: Tags must show below 1440) */
  { key: 'assignees', label: 'Members', track: '160' },   /* REG-290 */
  /* (Leads on the move, L4 — P-10 · C-07) `tabletHidden`: a touch tablet opens with Title · Members · Due date · Status and the ⋮ frozen at the
     right (the Quotes / Contracts tables' way); Creator and Tags wait in Column settings, remembered per breakpoint */
  { key: 'creator', label: 'Creator', track: '160', hidden: true, tabletHidden: true },   /* (To-dos round 2, D7) off at rest — the restore's R-90 / R-91 reversed */
  { key: 'due', label: 'Due date', track: '240' },   /* (Dane UAT 5.13 · 5.05) the mock's 137 held "17 Jul ’26"; the widest "Wed, 28 May ’26 · 10:00 PM" needs 234 — the table grows, never cuts (REG-430) */
  /* (the restore 2026-10-31, R-90) Status on by default again, as the mock's table (902:26387) — (To-dos round 2, D7) off at rest once more,
     the ring says it; Column settings › Status brings it back with its sort */
  { key: 'status', label: 'Status', track: '118', hidden: true },
  { key: 'tags', label: 'Tags', track: '191', tabletHidden: true },
]
/** The rail's Tasks page (REG-466): the same columns with the task's Lead after Title — free, not pinned (owner's call).
    (parity P-27, Q-10) The head reads "For": the column holds leads, projects and the studio's own (the key stays `lead`, saved settings).
    (To-dos round 2, D7) For says the client first, the record under it; Creator and Status rest in Column settings, as on every to-do table. */
/** (the Projects polish 2026-11-26, D2) where a second column stands after Title (For · Milestone), Tags rests below a 1440 window with a mouse
    (`deskHiddenBelow`): at 1280 the six default columns ran past the frame and the parked band cut "TAGS" to "TAC" — Vicky's screenshot 1's
    defect. One tick in Column settings brings it back; the lead's own table (no second column) keeps Tags at every desk (owner 2026-09-17). */
const TAGS_RESTS_BELOW = 1440
const withTagsResting = (defs: readonly TableColumnDef[]): readonly TableColumnDef[] => defs.map((c) => (c.key === 'tags' ? { ...c, deskHiddenBelow: TAGS_RESTS_BELOW } : c))
export const STUDIO_TASK_COLUMN_DEFS: readonly TableColumnDef[] = withTagsResting([TASK_COLUMN_DEFS[0]!, { key: 'lead', label: 'For', track: '200' }, ...TASK_COLUMN_DEFS.slice(1)])
/** (Projects round 2) A project's tasks (a lead that has one): the milestone each sits in, after Title. */
export const PROJECT_TASK_COLUMN_DEFS: readonly TableColumnDef[] = withTagsResting([TASK_COLUMN_DEFS[0]!, { key: 'milestone', label: 'Milestone', track: '200' }, ...TASK_COLUMN_DEFS.slice(1)])
/**
 * (the studio knobs 2026-11-27 — call 11, Vicky: "All as recommended") Which columns a to-do table rests is the studio's knob
 * `todos.columns_at_rest`. `shown` is OpenMaison's standard — the 17 Nov handoff's table: Creator and Status on the table at a desk (the mock's
 * Status 902:26387, the restore's R-90 · R-91), Creator waiting in Column settings on a touch tablet, and Status too on the To-dos place's tablet
 * (L4, C-07: Title · For · Members · Due date — the ring says done). `calm` is Urban Home Design's (To-dos round 2, D7 — REG-5498): both rest in
 * Column settings, the three sets above, untouched. A member's saved layout (`om.columns.*`) wins in both; the calm row's rules are the same in both.
 * The sets are built once, so a table's defaults keep one identity across renders (`useTableColumns` memoises on it).
 */
export type TaskColumnsRest = 'shown' | 'calm'
type TaskColumnSets = { lead: readonly TableColumnDef[]; studio: readonly TableColumnDef[]; project: readonly TableColumnDef[] }
/* Fitting the frame (the band rule, round 13 F · round 14 D2 — measured 2026-11-27 at 1440 and 1280, both studios): with Creator and Status on, the
   desk's tracks at their mock widths ran 51 (a lead's tab), 179 (the To-dos place) and 251 (a project's) past the frame at 1440. Narrowed first, to
   the longest real value: Creator 160 → 140 ("Germaine" and its face need 136), Tags 191 → 160 (two chips and "+2": 121 inside). Members (two faces,
   "+1" and the add: 160), Due date ("Wed 25 Nov · 10:00 AM · overdue": 229 inside its 240) and Status ("COMPLETED": 118) have nothing to give. What
   still doesn't fit rests below a window width with a mouse (`deskHiddenBelow` — one tick in Column settings, a saved set wins, touch untouched):
   Tags first, then Creator, and on a project's narrower frame Status below 1440. At 1440: a lead's tab holds all seven; the To-dos place holds
   Creator and Status (Tags from 1600); a project's holds Status (Creator from 1600, Tags from 1680). */
const SHOWN_TRACK: Record<string, string> = { creator: '96', tags: '160' }   /* (round 19 · LD-29) Creator is a face now: 96 holds its head word */
const SHOWN_RESTS: Record<'lead' | 'studio' | 'project', Record<string, number>> = {
  lead: { tags: 1440 },
  studio: { creator: 1440, tags: 1600 },
  project: { status: 1440, creator: 1600, tags: 1680 },
}
const shownAtRest = (defs: readonly TableColumnDef[], place: 'lead' | 'studio' | 'project'): readonly TableColumnDef[] => defs.map((c) => {
  const d: TableColumnDef = { ...c, track: SHOWN_TRACK[c.key] ?? c.track, deskHiddenBelow: SHOWN_RESTS[place][c.key] ?? undefined }
  if (c.key === 'creator') return { ...d, hidden: false, tabletHidden: true }
  if (c.key === 'status') return { ...d, hidden: false, tabletHidden: place === 'studio' }
  return d
})
const CALM_SETS: TaskColumnSets = { lead: TASK_COLUMN_DEFS, studio: STUDIO_TASK_COLUMN_DEFS, project: PROJECT_TASK_COLUMN_DEFS }
const SHOWN_SETS: TaskColumnSets = { lead: shownAtRest(TASK_COLUMN_DEFS, 'lead'), studio: shownAtRest(STUDIO_TASK_COLUMN_DEFS, 'studio'), project: shownAtRest(PROJECT_TASK_COLUMN_DEFS, 'project') }
export const taskColumnDefs = (rest: TaskColumnsRest): TaskColumnSets => (rest === 'calm' ? CALM_SETS : SHOWN_SETS)
/** (Leads on the move, L4 — C-07) A touch tablet's floors: Title from 200, the due day in its short words ("Mon 26 Oct · 10:00 AM"), the names
    and the tag chips narrower — Title · Members · Due date · Status and the frozen ⋮ fit a 736 frame's first screen. A dragged width wins. */
const TABLET_TRACK: Record<string, number> = { title: 200, lead: 160, milestone: 160, assignees: 104, creator: 140, due: 176, status: 116, tags: 160 }
const COL_CLASS: Record<string, string | undefined> = { title: styles.colTitle, lead: styles.colLead, milestone: styles.colMilestone, assignees: styles.colMember, creator: styles.colCreator, due: styles.colDue, status: styles.colStatus, tags: styles.colTags }
/* (REG-468) Only Due date and Status order a task list; Title, Lead, Members and Creator lost their glyph. */
const SORTABLE: Record<string, boolean> = { title: false, lead: false, milestone: false, assignees: false, creator: false, due: true, status: true, tags: false }

/**
 * Lead Details › Tasks table (902:26387) — specs 01-listing-table.txt + 02-rows-menus-bulk.txt.
 * Head 56 · rows 48 · bottom bar 53; columns 56 · 582 · 160 · 160 · 137 · 118 · 191 (Title fills).
 * The Creator column is not in the mock (REG-239, user 2026-09-01): the panel's Creator row as a column,
 * so who asked for a task is visible without opening it; Members keeps the avatars + person_add only.
 * Every icon-only control carries a Tooltip; Due date and Status sort (pending modules S05); menus toggle on their own trigger.
 * (To-dos round 2 — his word 2026-11-20, the Calm screens rules) The calm row (D7): at rest it says what decides the next step — the ring, the
 * title, who it's for, the faces, when; the row's tools (the selection box, the person_add beside the faces, an undated row's calendar, an
 * untagged row's "+ Add tags", the ⋮) come under the pointer, on focus or while their picker is open; under a finger every one stays. A press
 * anywhere on the row opens the to-do (the Edit pill went). The groups (D4) with their heads, the kept tick (D8).
 */
export function TasksTable({
  groups, divider = null, onFold, onAddToGroup, kept, picking = null, now, selected, onSelect, unseen, descriptionMatches,
  adding, addAt = null, addPreset = null, onAddSubmit, addKey, onAddCancel, addMembers, onAddAssign,
  renaming, onRenameInPanel, onRenameSubmit, onRenameCancel,
  onOpen, onOpenComments, onToggleDone, onAssign, onDue, onAddTags, onRowMenu, onEdit, onAddClick, columns, onReorder, leadPicker, pulse = null, milestonePicker, sort = null, onSort,
  composer, studio = false, showFor = true, viewerRole = null, rest = 'calm',
}: TasksTableProps) {
  const [menuRow, setMenuRow] = useState<string | null>(null)
  /* (Leads on the move, L4 — P-10 · C-03 · C-05 · C-07) ≤767 the tasks are cards (task-card.tsx: whole names, the due chip, a hold selects);
     a touch tablet keeps the table with its tablet set, the due day's short words and the ⋮ frozen at the right. The server renders the desk. */
  const phone = useSheetLayout({ sideways: false })   // (round 19, F-7) not sideways: the phone's cards are a ≤767 stylesheet; held sideways the table is the tablet's
  const touchTablet = useMediaQuery(TOUCH_TABLET) && !phone
  /** The rows on screen, in order — a folded group's are not (select all, a Shift range and the pulse read this). */
  const tasks = groups.flatMap((g) => (g.folded ? [] : g.tasks))

  /* (Dane UAT 11.02) The quote editor's attention after an add (REG-573, items-section.tsx `attention`): once the new row exists — a frame or
     two after the save's refresh — it is centred when it sits off the screen or under the docked Add Task bar, and pulses once
     (`data-fresh`). The caret stays in the add row, so the next task can follow (REG-257). */
  const [flash, setFlash] = useState<string | null>(null)
  const tableEl = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!pulse) return
    let tries = 0, raf = 0, timer = 0
    const tick = () => {
      const row = tableEl.current?.querySelector<HTMLElement>(`[data-kb-row][data-kb-id="${CSS.escape(pulse.id)}"]`) ?? null
      if (!row) { if (++tries < 60) raf = requestAnimationFrame(tick); return }
      const r = row.getBoundingClientRect()
      if (r.top < 0 || r.bottom > window.innerHeight - 64) row.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      setFlash(pulse.id)
      timer = window.setTimeout(() => setFlash((f) => (f === pulse.id ? null : f)), 1500)
    }
    raf = requestAnimationFrame(() => { raf = requestAnimationFrame(tick) })
    return () => { cancelAnimationFrame(raf); window.clearTimeout(timer) }
  }, [pulse])

  const allSelected = tasks.length > 0 && tasks.every((t) => selected.has(t.id))
  const toggleAll = () => onSelect(allSelected ? new Set() : new Set(tasks.map((t) => t.id)))
  /* Shift-click selects the run between the last row touched and this one, as a mail client does (user 2026-08-30):
     it only ever ADDS, so shift-clicking across a partly-ticked list fills the gaps instead of flipping them. The
     anchor is the last row clicked, with or without shift. */
  const lastTouched = useRef<number | null>(null)
  /** (D7) Something is ticked: every row's box shows, and the head's. */
  const selectMode = selected.size > 0

  /* The Add Task bar is docked whenever the card's end sits below the fold; the 1px sentinel after it says so. (Vicky 2026-10-29: back —
     the calm build had taken it; the quick way to add under the list stays beside the toolbar's New task ▾) */
  const cardEnd = useRef<HTMLDivElement>(null)
  const [floating, setFloating] = useState(false)
  useEffect(() => {
    const el = cardEnd.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setFloating(!entry?.isIntersecting), { rootMargin: '0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const toggleOne = (id: string, index: number, range: boolean) => {
    const next = new Set(selected)
    const from = lastTouched.current
    if (range && from !== null) {
      for (let i = Math.min(from, index); i <= Math.max(from, index); i++) {
        const t = tasks[i]
        if (t) next.add(t.id)
      }
    } else if (next.has(id)) next.delete(id)
    else next.add(id)
    lastTouched.current = index
    onSelect(next)
  }
  const indexOf = (id: string) => tasks.findIndex((t) => t.id === id)

  const colWidths = useColumnWidths('lead-tasks')
  const colVars = flexVars(colWidths)   // REG-427: `--cw-<key>` per dragged column, read by tasks-table.module.css
  /* The rows' floor (REG-430, the listing's inline min-width): the mock's 1244 = 56 + Title 422 + 160 + 160 + 137 + 118 + 191,
     each column at its dragged width instead where the user changed it — the card scrolls sideways past that, never squeezes. */
  const floor = 56 + columns.reduce((sum, c) => sum + (colWidths[c.key] ?? (touchTablet ? TABLET_TRACK[c.key] ?? Number(c.track) : Number(c.track))), 0)
  const headRow = useRef<HTMLDivElement>(null)
  const L0 = useColumnLayout(columns, headRow, { leading: 56, flex: true })
  const D = useColumnDrag(columns, onReorder)   /* drag a head to reorder (REG-462) */
  const L = { ...L0, style: (key: string) => ({ ...L0.style(key), ...D.style(key) }) }   /* (REG-614) every cell rides the drag's transform, so the whole column travels — the Items grid's rule (REG-572) */
  const [frame, overflowing] = useOverflowX()
  const addRow = (at: string | null) => (adding && !composer && addAt === at
    ? <AddRow key={`new-${addKey ?? 0}`} onSubmit={onAddSubmit} onCancel={onAddCancel} L={L} leadPicker={leadPicker} members={addMembers} onAssign={onAddAssign} milestones={!!milestonePicker} preset={addPreset} now={now} />
    : null)
  if (phone) {
    /* (L4 — P-10) the phone's cards: one list, (To-dos round 2, D13) the same group heads between them — their counts and their fold — and the
       quick add at the foot */
    const milestoneOf = (t: TaskRow) => (milestonePicker && t.milestoneId ? milestonePicker.options.find((m) => m.id === t.milestoneId)?.title ?? null : null)
    return (
      <div className={styles.phoneList} ref={tableEl} data-kb-list="task" data-testid="task-cards" data-select-mode={selectMode || undefined}>
        <div className={cardStyles.list} role="list" aria-label={wordsFor('todo').Many}>
          {groups.map((g) => (
            <Fragment key={g.group.key}>
              {g.group.key === 'all' ? null : <GroupHead group={g.group} n={g.tasks.length} folded={g.folded} onFold={onFold} onAdd={onAddToGroup} studio={studio} />}
              {g.folded ? null : g.tasks.map((task, i) => (
                <Fragment key={task.id}>
                {divider && g.group.key === 'all' && divider.at === i ? <p className={cardStyles.divider} data-testid="list-divider"><span data-testid="list-divider-label">{divider.label}</span></p> : null}
                <TaskCard key={task.id} task={task} group={g.group.key} now={now} unseen={unseen.has(task.id)} fresh={flash === task.id} kept={kept.has(task.id)} selected={selected.has(task.id)} selectMode={selectMode}
                  descriptionMatch={descriptionMatches?.has(task.id) ?? false} studio={studio && showFor} milestone={milestoneOf(task)}
                  menuOpen={menuRow === task.id} onMenuToggle={() => setMenuRow((m) => (m === task.id ? null : task.id))} onMenuClose={() => setMenuRow(null)}
                  onToggleSelect={() => toggleOne(task.id, indexOf(task.id), false)} onOpen={(t) => onOpen(t, tableEl.current ?? document.body)} onOpenComments={onOpenComments}
                  onToggleDone={onToggleDone} onAssign={onAssign} onRowMenu={onRowMenu} viewerRole={viewerRole} />
                </Fragment>
              ))}
            </Fragment>
          ))}
        </div>
        {composer ?? (
          <div className={styles.foot}>
            <Link variant="primary" iconStart={<Icon name="add" size={20} />} onPress={() => onAddClick?.()}>{`New ${wordsFor('todo').one}`}</Link>
          </div>
        )}
      </div>
    )
  }
  return (
    <div className={styles.card} role="table" data-drag-root="" aria-label={wordsFor('todo').Many} data-kb-list="task" data-cols="lead-tasks" data-rest={rest} data-touch-tablet={touchTablet || undefined} data-select-mode={selectMode || undefined} data-selecting={selectMode || undefined} style={{ ...(colVars ?? {}), '--table-min': `${floor}px` } as React.CSSProperties}>
    <div ref={frame} className={styles.scroller} data-overflow={overflowing || undefined}>
    <div className={styles.table} ref={tableEl}>
      {/* Head row — selection head = a real select-all checkbox (check_box_outline_blank 24/Light in the mock); (D7) shown on the head's hover
          and once something is ticked */}
      <div ref={headRow} className={styles.head} role="row">
        <div className={`${styles.hCell} ${styles.colSel} ${styles.pin}`} role="columnheader" data-col="sel" data-kb-select-all data-pin-edge={L.edge('sel') || undefined} style={L.style('sel')}>
          <span className={styles.headSelBox}>
            <Checkbox isSelected={allSelected} isIndeterminate={!allSelected && tasks.some((t) => selected.has(t.id))} isDisabled={tasks.length === 0} onChange={toggleAll} aria-label={`Select all ${wordsFor('todo').many}`} />
          </span>
        </div>
        {columns.map((c) => {
          const sorted = sort?.key === c.key ? sort : null
          return (
          <div key={c.key} className={`${styles.hCell} ${COL_CLASS[c.key] ?? ''} ${c.pinned ? styles.pin : ''}`} role="columnheader" data-col={c.key} data-pin-edge={L.edge(c.key) || undefined} style={L.style(c.key)} {...D.head(c.key)}
               aria-sort={sorted ? (sorted.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
            {SORTABLE[c.key] && isTaskSortKey(c.key) && onSort ? (
              /* (pending modules S05) the head sorts its column — A→Z, Z→A, off (the Contracts / Quotes heads' model) */
              <button type="button" className={styles.hSort} data-sorted={sorted ? 'true' : undefined} onClick={() => onSort(c.key as TaskSortKey)}
                      aria-label={sorted ? `${c.label} — sorted ${taskHeadWords(sorted.key, sorted.dir)}; press to ${sorted.dir === 'asc' ? 'reverse' : 'stop sorting'}` : `Sort by ${c.label}`}>
                <span className={styles.hLabel}>{c.label}</span>
                <Icon name={sorted ? (sorted.dir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'} size={16} className={styles.sortGlyph} />   {/* (the consistency round 2026-11-25, REG-6340) waits for the head's pointer, as every head's */}
              </button>
            ) : (
              <span className={styles.hLabel}>{c.label}</span>
            )}
            <ColumnResizer table="lead-tasks" column={c.key} label={c.label} min={c.key === 'title' ? 200 : 72} />
          </div>
          )
        })}
        {/* (L4, C-07) the ⋮ column's head on a touch tablet — frozen right with the rows' cell, so the column reads as one */}
        {touchTablet ? <div className={`${styles.hCell} ${styles.hActions}`} role="columnheader" aria-label="Actions" data-col="actions" data-testid="tasks-actions-head" /> : null}
      </div>

      {addRow(null)}

      {groups.map((g) => (
        <Fragment key={g.group.key}>
          {g.group.key === 'all' ? null : <GroupHead group={g.group} n={g.tasks.length} folded={g.folded} onFold={onFold} onAdd={onAddToGroup} studio={studio} />}
          {addRow(g.group.key)}
          {g.folded ? null : g.tasks.map((task, i) => (
            <Fragment key={task.id}>
            {divider && g.group.key === 'all' && divider.at === i ? (
              <div className={styles.divider} role="row" data-testid="list-divider">
                <span className={styles.dividerLabel} role="cell" aria-colspan={columns.length} data-testid="list-divider-label">{divider.label}</span>
              </div>
            ) : null}
            <TaskRowView L={L} viewerRole={viewerRole} group={g.group.key}
              onRenameInPanel={onRenameInPanel}
              key={task.id}
              task={task}
              now={now}
              unseen={unseen.has(task.id)}
              fresh={flash === task.id}
              kept={kept.has(task.id)}
              picking={picking === task.id}
              descriptionMatch={descriptionMatches?.has(task.id) ?? false}
              selected={selected.has(task.id)}
              onToggleSelect={(range) => toggleOne(task.id, indexOf(task.id), range)}
              renaming={renaming === task.id}
              onRenameSubmit={(title) => onRenameSubmit(task.id, title)}
              onRenameCancel={onRenameCancel}
              menuOpen={menuRow === task.id}
              onMenuToggle={() => setMenuRow((m) => (m === task.id ? null : task.id))}
              onMenuClose={() => setMenuRow(null)}
              onOpen={onOpen} onOpenComments={onOpenComments} onToggleDone={onToggleDone} onAssign={onAssign} onDue={onDue} onAddTags={onAddTags}
              onRowMenu={onRowMenu} onEdit={onEdit} milestonePicker={milestonePicker}
            />
            </Fragment>
          ))}
        </Fragment>
      ))}
    </div>
    </div>

      {/* Bottom bar 902:26450 — Link text Primary leading icon add, "New task" (the calm build's word for "Add Task"). Sticks to the viewport
          bottom while the card runs past it; `data-floating` adds the lift only while it is actually docked. (L4 — P-10) A touch tablet docks the
          quick add there. (Vicky 2026-10-29: back — the calm build's 1-11 · 2-13 had taken it as a second add) */}
      {composer ?? (
      <div className={styles.foot} data-floating={floating || undefined} data-testid="task-foot-add">
        <Link variant="primary" iconStart={<Icon name="add" size={20} />} onPress={() => onAddClick?.()}>
          {`New ${wordsFor('todo').one}`}
        </Link>
      </div>
      )}
      <div className={styles.footEnd} ref={cardEnd} aria-hidden />
    </div>
  )
}

/* ---------------------------------------------------------------------------------------------- */

/** (To-dos round 2, D4 — his word 2026-11-20) A group's head, in the house group row (gaps build C-16's): the fold chevron and the group's name
    (Overdue in red words), its count as a number — a folded group still says it — a client's record after its name and "n overdue" in red,
    Go to project / Go to lead, and "+ Add a to-do" for a group that takes one (on the head's hover or focus at a desk, always under a finger).
    Its words stay at the card's left edge while the rows scroll sideways. */
function GroupHead({ group: g, n, folded, onFold, onAdd, studio }: { group: TaskGroup; n: number; folded: boolean; onFold: (key: string) => void; onAdd?: (group: TaskGroup) => void; studio: boolean }) {
  const T = wordsFor('todo')
  const client = g.sub !== undefined
  return (
    <div className={styles.groupRow} role="row" data-testid="task-group" data-group={g.key} data-folded={folded || undefined}>
      <span className={styles.groupInner} role="cell">
        <button type="button" className={styles.groupFold} aria-expanded={!folded} onClick={() => onFold(g.key)} data-testid="task-group-fold">
          <Icon name={folded ? 'keyboard_arrow_right' : 'keyboard_arrow_down'} size={20} />
          <span className={styles.groupLabel} data-tone={g.tone}>{g.label}</span>
        </button>
        {client && g.sub ? <span className={styles.groupSub}>{g.sub}</span> : null}
        <span className={styles.groupDot} aria-hidden>·</span>   {/* (Vicky's pending calls 2026-11-25, R10-2 "Title · n") */}
        <span className={styles.groupCount} aria-label={countOf(n, 'todo')} data-testid="task-group-count">{n}</span>
        {client && g.late > 0 ? <span className={styles.groupLate}>{`${g.late} overdue`}</span> : null}   {/* (Overdue again 2026-11-25, REG-6511 — reverses R2's "late", REG-6368) "overdue", the one word */}
        {g.href && g.hrefLabel ? <NextLink href={studio ? withFrom(g.href, '/tasks') : g.href} className={styles.groupLink} data-testid="task-group-link">{g.hrefLabel}</NextLink> : null}
        {g.add && onAdd ? (
          /* (the consistency round 2026-11-25 — R10, REG-6356) one name for the create: "+ New to-do" */
          <button type="button" className={styles.groupAdd} onClick={() => onAdd(g)} data-testid="task-group-add" aria-label={`New ${T.one} in ${g.label}`}>
            <Icon name="add" size={20} />{`New ${T.one}`}
          </button>
        ) : null}
      </span>
    </div>
  )
}

/** The title cell as the active field (frame 194): bare input + ✕ (secondary outlined 24) + ✓ (primary filled 24) — (REG-729) the house IconButton.
    (the to-do consistency round 2026-11-20) exported — the to-do template editor's add row is this one. */
export function TitleField({ initial, onSubmit, onCancel, closeOnBlur = false, blankAs }: { initial: string; onSubmit: (title: string) => void; onCancel: () => void; closeOnBlur?: boolean
  /** (the pending calls build 2026-11-03 — card v1-blank-task) the add row's: an explicit Enter or ✓ with nothing typed saves this name ("Follow up"),
      shown in grey in the empty field; a blur, an Esc or a click away still adds nothing. A rename has none — a blank rename is refused. */
  blankAs?: string }) {
  const [value, setValue] = useState(initial)
  /* (UX audit 2026-09-30, T4) The caret lands in the field on mount — also when the row arrives already open (`?add=1` from a saved log):
     React leaves `autoFocus` alone on server-rendered markup, and the page is `inert` under its ghost until PageReveal lets it go (REG-708),
     so the typing went to the page's shortcuts instead. It tries again each frame for ~2 s, and stops the moment focus is anywhere else. */
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    let tries = 0, raf = 0
    const land = () => {
      const el = field.current
      if (!el || document.activeElement === el) return
      if (document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) return   // the person is typing somewhere else
      el.focus()
      if (document.activeElement !== el && tries++ < 120) raf = requestAnimationFrame(land)
    }
    land()
    return () => cancelAnimationFrame(raf)
  }, [])
  /* Settled once — Enter, Escape or a button ends the edit, and the blur the unmount then fires must not act again. */
  const settled = useRef(false)
  const submit = () => {
    if (settled.current) return
    settled.current = true
    const title = value.trim()
    if (!title && blankAs) onSubmit(blankAs)   // (card v1-blank-task) an explicit Add with no name: 1.0's "Follow up"
    else if (!title) onCancel(); else onSubmit(title)   // empty title = cancel (a rename)
  }
  const cancel = () => { if (settled.current) return; settled.current = true; onCancel() }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); submit() }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel() }
  }
  /* (REG-472, owner 2026-09-17: "when I clicked in, I can't click out") A click away ends the edit the way the quote editor's
     cells do: a changed title is saved, an unchanged or empty one is dropped. The add row also closes, so its remount cannot
     take the focus back from wherever the click went. The ✕ / ✓ swallow mousedown, so they never blur the field first. */
  const onBlur = (e: FocusEvent<HTMLInputElement>) => {
    if (settled.current) return
    /* Focus moving within the same row — the add row's Lead picker, the ✕ / ✓ — is not a click away: the edit stays open. */
    const row = e.currentTarget.closest('[role="row"]')
    if (e.relatedTarget instanceof Node && row?.contains(e.relatedTarget)) return
    const title = value.trim()
    if (title && title !== initial) { submit(); if (closeOnBlur) onCancel() } else cancel()
  }
  return (
    <>
      <input
        ref={field}
        className={styles.editInput}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        autoFocus
        aria-label={`${wordsFor('todo').One} title`}
        placeholder={blankAs}
      />
      {/* (REG-472) The pair floats just under the box's right end, outside it, as the Payment Schedule cell draws it (owner 2026-09-16:
          "the cross and save small buttons we moved outside … is the correct behavior, update this across"). mousedown is
          swallowed so the field keeps focus until the click lands. */}
      <span className={styles.confirm}>
        <Tooltip label="Cancel">
          <IconButton icon="close" label="Cancel" size={24} className={styles.confirmBtn} onMouseDown={(e) => e.preventDefault()} onClick={cancel} />
        </Tooltip>
        <Tooltip label="Save">
          <IconButton icon="done" label="Save" size={24} variant="filled" className={styles.confirmBtn} onMouseDown={(e) => e.preventDefault()} onClick={submit} />
        </Tooltip>
      </span>
    </>
  )
}

/** "Link text Primary leading icon add" — the empty Tags cell's "+ Add tags" on every untagged row, at every width (902:26387, REG-170).
    (the restore 2026-10-31, R-93 · R-98) Back at rest — the calm UI build (1-07 · W-071) had left the cell blank with a hover hint; the row's ⋮
    keeps its Add tags too. `inert` — the add row's placeholder. Words in sentence case (the calm build's). */
/* (the to-do consistency round 2026-11-20) exported — the to-do template editor's rows say it the list's way */
export function AddTagsLink({ inert = false, rest = false }: { inert?: boolean; /** (To-dos round 2, D7) shown under the pointer / on focus at a desk, at rest under a finger */ rest?: boolean }) {
  return (
    <span className={rest ? `${styles.link} ${styles.rest}` : styles.link} data-inert={inert || undefined}>
      <Icon name="add" size={20} />
      Add tags
    </span>
  )
}

/** Inline add row (frame 194 "Type=RW-New, State=Input"): band, disabled checkbox, the field, inert placeholders. */
export type LeadPicker = { leads: TaskLead[]; value: string | null; onChange: (id: string | null) => void }

/** The add row's Lead cell on the rail's Tasks page (REG-466): "General" (was "Studio", the calm UI build 1-16) until a lead is picked; the menu lists the live leads.
 *  (REG-729) The house compact select at its cell size (28), the chevron turning while open; (REG-728) its list through the portal,
 *  so the table's sideways scroller can't clip it, at the standard 200 (the trigger hugs its value, too narrow to set the width). */
export function LeadPickerCell({ picker, size = 's' }: { picker: LeadPicker
  /** s = the table cell's 28; m = the phone's quick add (quick-add.module.css grows it to its chips' 44) */
  size?: 's' | 'm' }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const current = picker.value ? picker.leads.find((l) => l.id === picker.value) : null
  /* (parity map, TD-027 — 1.0's "Link to Project") the projects made with New project ride the list marked 'Project': a Projects group, with
     its number, after the leads — the groups' titles only when there are projects to tell apart */
  const leadsOnly = picker.leads.filter((l) => l.stage !== 'Project')
  const projectsOnly = picker.leads.filter((l) => l.stage === 'Project')
  const row = (l: TaskLead) => (
    <DropdownItem key={l.id} role="menuitemradio" checked={picker.value === l.id} meta={l.stage === 'Project' ? l.project?.number : undefined} onSelect={() => { setOpen(false); picker.onChange(l.id) }}>{l.name}</DropdownItem>
  )
  return (
    <span className={styles.menuWrap} ref={anchor} data-testid="task-add-lead">
      {/* (the calm UI build 2026-10-27, 1-16) "General" — a task on no lead or project, the scope pill's General tasks (was "Studio");
          (Dane's Tasks review, merged 2026-10-28 — change 7) `size` — the phone's quick add / New task sheet draws it at its chips' size */}
      <SelectTrigger size={size} label={`Lead for the new ${wordsFor('todo').one}`} value={current?.name ?? 'General'} open={open} onClick={() => setOpen((o) => !o)} />
      <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="left" width={projectsOnly.length ? MENU_WIDTH.wide : MENU_WIDTH.standard} role="menu" sheetTitle={projectsOnly.length ? 'Lead or project' : 'Lead'}>
        <DropdownItem role="menuitemradio" checked={!picker.value} onSelect={() => { setOpen(false); picker.onChange(null) }}>General (no lead)</DropdownItem>
        {projectsOnly.length && leadsOnly.length ? <DropdownLabel>Leads</DropdownLabel> : null}
        {leadsOnly.map(row)}
        {projectsOnly.length ? <DropdownLabel>Projects</DropdownLabel> : null}
        {projectsOnly.map(row)}
      </PortalMenu>
    </span>
  )
}

function AddRow({ onSubmit, onCancel, L, leadPicker, members, onAssign, milestones = false, preset = null, now }: { onSubmit: (title: string) => void; onCancel: () => void; L: ReturnType<typeof useColumnLayout>; leadPicker?: LeadPicker
  /** (Projects round 2) a project's table: the Milestone cell, unset until the task exists */
  milestones?: boolean
  /** (To-dos round 2, D4) added from a group: the day and the milestone it starts with, said in their cells */
  preset?: { due?: Date | null; milestone?: string | null } | null
  now: number
  /** (UX audit 2026-09-30, T4) the new task's members (the lead's, removable) and their person_add */
  members?: Member[]; onAssign?: (anchor: HTMLElement) => void }) {
  return (
    /* `data-add` marks the row a task is being CREATED in — a rename puts the same field on a real row, whose
       cells hold real values. The phone's stylesheet needs to tell the two apart (REG-403). */
    <div className={styles.row} role="row" data-unseen="" data-add="">
      <div className={`${styles.cell} ${styles.colSel} ${styles.pin}`} role="cell" data-col="sel" data-pin-edge={L.edge('sel') || undefined} style={L.style('sel')}>
        <Checkbox isSelected={false} isDisabled aria-label={`Select new ${wordsFor('todo').one}`} />
      </div>
      <div className={`${styles.cell} ${styles.colTitle} ${L.pinned('title') ? styles.pin : ''}`} role="cell" data-col="title" data-pin-edge={L.edge('title') || undefined} style={L.style('title')} data-editing="">
        <TitleField initial="" onSubmit={onSubmit} onCancel={onCancel} closeOnBlur blankAs={BLANK_TASK_TITLE} />
        {/* (To-dos round 2, D4) grouped by client the For column rests (the heads name the client): the add row's lead picker rides in the
            title cell, so a new to-do can still be for any lead */}
        {leadPicker && L.hidden('lead') ? <span className={styles.addLeadInTitle}><LeadPickerCell picker={leadPicker} /></span> : null}
      </div>
      {leadPicker && !L.hidden('lead') ? (
        <div className={`${styles.cell} ${styles.colLead} ${L.pinned('lead') ? styles.pin : ''}`} role="cell" data-col="lead" data-pin-edge={L.edge('lead') || undefined} style={L.style('lead')}>
          <LeadPickerCell picker={leadPicker} />
        </div>
      ) : null}
      {milestones && !L.hidden('milestone') ? (
        <div className={`${styles.cell} ${styles.colMilestone} ${L.pinned('milestone') ? styles.pin : ''}`} role="cell" data-col="milestone" data-pin-edge={L.edge('milestone') || undefined} style={L.style('milestone')}>
          <span className={styles.creatorName}>{preset?.milestone ?? '—'}</span>
        </div>
      ) : null}
      {/* (UX audit 2026-09-30, T4) A new task starts with its lead's members — the log reminder's rule (REG-608) — shown as the row will show
          them; the person_add changes them before the save. With nobody on the lead, the person_add alone picks them — (the calm UI build
          2026-10-27, 1-07) the members' own grey glyph, where a purple "Assign" link stood. */}
      <div className={`${styles.cell} ${styles.colMember} ${L.pinned('assignees') ? styles.pin : ''}`} role="cell" data-col="assignees" data-pin-edge={L.edge('assignees') || undefined} style={L.style('assignees')} data-testid="add-row-members">
        {onAssign && members?.length ? (
          <>
            <span className={styles.memberStack}>
              {members.slice(0, 2).map((m) => <Avatar key={m.id} name={m.name} color={m.color} size={24} />)}
              {members.length > 2 ? <span className={styles.plusBox}>+{members.length - 2}</span> : null}
            </span>
            <Tooltip label="Assign members">
              <IconButton icon="person_add" variant="primary" label={`Members of the new ${wordsFor('todo').one}`} size={24} onClick={(e) => onAssign(e.currentTarget)} />
            </Tooltip>
          </>
        ) : onAssign ? (
          <Tooltip label="Assign members">
            <IconButton icon="person_add" variant="primary" label={`Members of the new ${wordsFor('todo').one}`} size={24} onClick={(e) => onAssign(e.currentTarget)} />
          </Tooltip>
        ) : (
          <IconButton icon="person_add" variant="primary" label={`Members of the new ${wordsFor('todo').one}`} size={24} className={styles.inert} tabIndex={-1} aria-disabled />
        )}
      </div>
      {/* The creator is stamped on save; until then the cell reads as unset, the panel's own "—". */}
      <div className={`${styles.cell} ${styles.colCreator} ${L.pinned('creator') ? styles.pin : ''}`} role="cell" data-col="creator" data-pin-edge={L.edge('creator') || undefined} style={L.style('creator')}>
        <span className={styles.creatorName}>—</span>
      </div>
      {/* (the restore 2026-10-31, R-98) the add row's inert placeholders back, as frame 194 draws them — the calendar, "OPEN" and "+ Add tags"
          (the calm UI build 2026-10-27, 1-07, had left these cells empty); the calendar in the row's own grey */}
      <div className={`${styles.cell} ${styles.colDue} ${L.pinned('due') ? styles.pin : ''}`} role="cell" data-col="due" data-pin-edge={L.edge('due') || undefined} style={L.style('due')}>
        {/* (To-dos round 2, D4) a group's day, in the row's short words, until the to-do exists */}
        {preset?.due ? <span className={styles.addDue} data-testid="add-row-due">{dueChip(preset.due, false, now)?.text}</span>
          : <IconButton icon="calendar_add_on" label="Set due date" size={24} className={styles.inert} tabIndex={-1} aria-disabled />}
      </div>
      <div className={`${styles.cell} ${styles.colStatus} ${L.pinned('status') ? styles.pin : ''}`} role="cell" data-col="status" data-pin-edge={L.edge('status') || undefined} style={L.style('status')}>
        <Tag appearance="outlined" color="blue">OPEN</Tag>
      </div>
      <div className={`${styles.cell} ${styles.colTags} ${L.pinned('tags') ? styles.pin : ''}`} role="cell" data-col="tags" data-pin-edge={L.edge('tags') || undefined} style={L.style('tags')}>
        <AddTagsLink inert />
      </div>
    </div>
  )
}

function TaskRowView({
  task, now, unseen, fresh = false, kept = false, picking = false, descriptionMatch, selected, onToggleSelect,
  renaming, onRenameInPanel, onRenameSubmit, onRenameCancel,
  menuOpen, onMenuToggle, onMenuClose,
  onOpen, onOpenComments, onToggleDone, onAssign, onDue, onAddTags, onRowMenu, onEdit, L, milestonePicker, viewerRole = null, group = null,
}: {
  viewerRole?: string | null
  /** (Vicky's pending calls 2026-11-25, OD-8) The group the row is drawn in (its key) — inside Overdue the row's due drops its own "· overdue" (`dueWordsIn`). */
  group?: string | null
  milestonePicker?: MilestonePicker
  task: TaskRow
  onRenameInPanel?: (task: TaskRow) => void
  L: ReturnType<typeof useColumnLayout>
  now: number
  unseen: boolean
  /** (Dane UAT 11.02) The task the add row just created: one pulse. */
  fresh?: boolean
  /** (To-dos round 2, D8) Ticked during this visit: it keeps its place, the ring pops filled, the title is struck through, the row tints a moment. */
  kept?: boolean
  /** (To-dos round 2, D7) One of its pickers is open: its tools stay shown. */
  picking?: boolean
  /** (REG-275) The live search found this row by its description alone — the title cell says so. */
  descriptionMatch: boolean
  selected: boolean
  onToggleSelect: (range: boolean) => void
  renaming: boolean
  onRenameSubmit: (title: string) => void
  onRenameCancel: () => void
  menuOpen: boolean
  onMenuToggle: () => void
  onMenuClose: () => void
  onOpen: (task: TaskRow, anchor: HTMLElement) => void
  onOpenComments: (task: TaskRow) => void
  onToggleDone: (task: TaskRow) => void
  onAssign: (task: TaskRow, anchor: HTMLElement) => void
  onDue: (task: TaskRow, anchor: HTMLElement) => void
  onAddTags: (task: TaskRow, anchor: HTMLElement) => void
  onRowMenu: (task: TaskRow, action: TaskRowAction) => void
  onEdit: (task: TaskRow) => void
}) {
  const chip = dueChip(task.dueAt, task.done, now)
  const overdue = chip?.tone === 'late'
  /* (Vicky's pending calls 2026-11-25, OD-8) inside the Overdue group the head already says it: the row says its day (and time) in red, without "· overdue" — the
     button's name keeps "overdue" for a screen reader */
  const dueText = chip ? dueWordsIn(chip.text, group) : ''
  const outside = outsideOf(task)   // (gaps build, package C — M-03)
  const shiftHeld = useRef(false)
  const touch = useMediaQuery(NO_HOVER)   /* a double-click is a mouse's gesture: on touch the tap alone opens the panel */
  const inert = renaming ? '' : undefined
  const pick = (action: TaskRowAction) => () => { onMenuClose(); onRowMenu(task, action) }
  /* (REG-728) The row menu opens through the body portal, as the Quotes / Contracts twins' (REG-639): an inline menu inside the card's
     sideways scroller was clipped, and the side it opened on had to be measured (REG-286) — the portal flips on the viewport itself. */
  const kebab = useRef<HTMLSpanElement>(null)
  const tagsCell = useRef<HTMLButtonElement>(null)   // (the calm UI build 2026-10-27) the ⋮'s Add tags anchors the picker on the row's own cell
  const client = clientOfTask(task)
  /* (To-dos round 2, D7 — the Edit pill went) A press anywhere on the row opens the to-do; the ring, the checkbox, the faces and their person_add,
     the Due and Tags buttons, the For link, the chips and the ⋮ keep their own presses (and a press inside a portalled menu or picker is theirs). */
  const press = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (renaming) return
    const t = e.target as HTMLElement
    if (!e.currentTarget.contains(t)) return
    if (t.closest('button, a, input, label, [role="menu"], [role="dialog"], [data-no-open]')) return
    onOpen(task, e.currentTarget)
  }

  return (
    <div className={styles.row} role="row" data-kb-row data-kb-id={task.id} data-unseen={unseen ? '' : undefined} data-selected={selected ? '' : undefined} data-fresh={fresh || undefined}
         data-kept={kept || undefined} data-done={task.done || undefined} data-picking={picking || menuOpen || undefined} onClick={press} data-testid="task-row">
      {/* Selection cell: checkbox 24/Light secondary → check_box 24 primary when selected.
          The DS Checkbox reports the next checked state, not the event, so Shift is read off the click on its way
          down (capture runs before the input's own change) and handed to the range selector. (To-dos round 2, D7) The box shows under the pointer,
          on focus and once anything is ticked (`data-select-mode` on the table) — the column keeps its room; a press beside the box is its own. */}
      <div className={`${styles.cell} ${styles.colSel} ${styles.pin}`} role="cell" data-col="sel" data-pin-edge={L.edge('sel') || undefined} style={L.style('sel')}
           data-kb-select data-no-open=""
           onClickCapture={(e) => { shiftHeld.current = e.shiftKey }}
           onKeyDownCapture={(e) => { shiftHeld.current = e.shiftKey }}>
        <span className={styles.selBox}><Checkbox isSelected={selected} onChange={() => onToggleSelect(shiftHeld.current)} aria-label={`Select ${task.title}`} /></span>
      </div>

      {/* Title cell — status glyph · title (bold when unseen) · count chips; the rest of the cell opens the task. */}
      {renaming ? (
        <div className={`${styles.cell} ${styles.colTitle} ${L.pinned('title') ? styles.pin : ''}`} role="cell" data-col="title" data-pin-edge={L.edge('title') || undefined} style={L.style('title')} data-editing="">
          <TitleField initial={task.title} onSubmit={onRenameSubmit} onCancel={onRenameCancel} />
        </div>
      ) : (
        <div className={`${styles.cell} ${styles.colTitle} ${L.pinned('title') ? styles.pin : ''}`} role="cell" data-col="title" data-pin-edge={L.edge('title') || undefined} style={L.style('title')}>
          <Tooltip label={task.done ? 'Reopen' : 'Mark as done'}>
            <button
              type="button" className={styles.glyph} data-done={task.done || undefined}
              aria-label={task.done ? `Reopen ${task.title}` : `Mark ${task.title} as completed`}
              aria-pressed={task.done}
              onClick={() => onToggleDone(task)}
              data-testid="task-ring"
            >
              {/* Completed = the FILLED check_circle, as the mock draws it; open = the outlined ring (user 2026-08-30). (To-dos round 2, D8) A tick
                  during this visit pops the check in (none with reduced motion). */}
              <Icon name={task.done ? 'check_circle' : 'radio_button_unchecked'} size={24} weight={300} fill={task.done} />
            </button>
          </Tooltip>
          {/* Nested buttons aren't allowed, so the glyph sits beside this button; the anchor handed up is the cell itself. */}
          {/* (UX audit 2026-09-30, T6 — supersedes REG-472's click-to-rename) A click on the title opens the task's panel, as the rest of the
              row and the comment chip do. A double-click opens the panel with its Task name selected — rename there; the row menu's Rename still
              edits in place. (To-dos round 2, D7) `data-kb-open` — Enter on the row — is the row's open now (the Edit pill went). */}
          <button type="button" className={styles.titleBtn} onClick={(e) => onOpen(task, e.currentTarget.closest('[role="row"]') as HTMLElement)} data-kb-open
                  onDoubleClick={touch || !onRenameInPanel ? undefined : () => onRenameInPanel(task)} aria-label={`Open ${task.title}`}>
            {/* (Dane UAT 8.16) A cut title says itself in full on hover — REG-820's `whenCut`, as the libraries' names do. */}
            <Tooltip label={task.title} whenCut><span className={styles.title} data-unseen={unseen ? '' : undefined}>{task.title}</span></Tooltip>
          </button>
          {/* The chips sit BESIDE the title button, not inside it: the comment chip is a control of its own now
              (opens the comments panel straight away, user 2026-08-30) and buttons cannot nest — the same reason
              the status glyph sits outside. The attachment chip stays a plain count. */}
          {task.comments.length > 0 || task.attachments.length > 0 || descriptionMatch ? (
            <span className={styles.chips}>
              {task.comments.length > 0 ? (
                <Tooltip label="Open comments">
                  <button type="button" className={styles.chip} data-action=""
                          aria-label={`Open ${task.comments.length} comments`}
                          onClick={() => onOpenComments(task)}>
                    <Icon name="comment" size={16} weight={300} />
                    {task.comments.length}
                  </button>
                </Tooltip>
              ) : null}
              {task.attachments.length > 0 ? (
                <span className={styles.chip} aria-label={`${task.attachments.length} attachments`}>
                  <Icon name="attach_file" size={16} weight={300} />
                  {task.attachments.length}
                </span>
              ) : null}
              {/* (REG-275) The search matches the description now, and the description is not in the row — so when it
                  is the ONLY hit the cell says where the match is. The count chips' own box, no new element; it shows
                  while a search is running and never otherwise. Its own words rather than a tooltip: tooltips never
                  fire on touch (responsive.md). */}
              {descriptionMatch ? (
                <span className={styles.chip} aria-label="Matched in the description">
                  <Icon name="description" size={16} weight={300} />
                  In description
                </span>
              ) : null}
            </span>
          ) : null}
          {/* (T6) The rest of the cell opens the panel too — one gesture for the whole row now (D7); this filler keeps a touch's 44 line. */}
          <button type="button" className={styles.titleRest} tabIndex={-1} aria-hidden
                  onClick={(e) => onOpen(task, e.currentTarget.closest('[role="row"]') as HTMLElement)}
                  onDoubleClick={touch || !onRenameInPanel ? undefined : () => onRenameInPanel(task)} />
        </div>
      )}

      {L.hidden('lead') ? null : (
      <div className={`${styles.cell} ${styles.colLead} ${L.pinned('lead') ? styles.pin : ''}`} role="cell" data-col="lead" data-pin-edge={L.edge('lead') || undefined} style={L.style('lead')}>
        {/* (REG-466) The rail's Tasks page: whose to-do it is, opening its Tasks tab and coming back here. (To-dos round 2, D7 — his word
            2026-11-20) The client's name first, bold, the record under it — "P-2026-002 · HDB 5-Room", "Lead · New" — so a project's client
            is never cut off behind its flat's name (parity P-27's name-over-number, reversed for the client's name). */}
        {client.href ? (
          /* (the consistency round 2026-11-25 — A2-18, REG-6364) the record — where the studio's menu closes its To-dos tab for this role, the record itself
             (a project on the role's own tab, Schedule), never the tab's address that only narrowed this list */
          <NextLink href={withFrom(client.kind === 'general' || !client.href ? client.href ?? '/tasks' : forDoorOf({ kind: client.kind, id: client.kind === 'project' ? client.key.slice(2) : client.leadId ?? '' }, viewerRole), '/tasks')} className={styles.leadLink}>
            <span className={styles.leadTwo} data-testid={client.kind === 'project' ? 'task-for-project' : 'task-for-lead'}>
              <span className={styles.leadName}>{client.label}</span>
              <span className={styles.leadSub}>{client.sub}</span>
            </span>
          </NextLink>
        ) : (
          /* (the calm UI build 2026-10-27, 1-16) a task on no lead and no project is a general task — the scope pill's word; "Studio" also
             names the whole studio on the Dashboard and the all-hands chat */
          <span className={styles.leadStudio}><Icon name="domain" size={16} weight={300} />General</span>
        )}
      </div>
      )}
      {milestonePicker && !L.hidden('milestone') ? (
        <div className={`${styles.cell} ${styles.colMilestone} ${L.pinned('milestone') ? styles.pin : ''}`} role="cell" data-col="milestone" data-pin-edge={L.edge('milestone') || undefined} style={L.style('milestone')} data-inert={inert}>
          <MilestoneCell task={task} picker={milestonePicker} />
        </div>
      ) : null}
      {/* (the calm UI build 2026-10-27, 1-07 · 2-19 · T-02) Nobody on it: the members' own grey person_add — a state, at rest. Someone on it: their
          faces, and (To-dos round 2, D7) the person_add beside them under the pointer, on focus or while the Assign card is open; under a finger
          it stays at rest (the restore 2026-10-31, R-94, there). */}
      <div className={`${styles.cell} ${styles.colMember} ${L.pinned('assignees') ? styles.pin : ''}`} role="cell" data-col="assignees" data-pin-edge={L.edge('assignees') || undefined} style={L.style('assignees')} data-inert={inert}>
        {task.assignees.length === 0 && !outside ? (
          <Tooltip label="Assign members">
            <IconButton icon="person_add" variant={touch ? 'primary' : 'secondary'} label={`Assign members to ${task.title}`} size={24} onClick={(e) => onAssign(task, e.currentTarget)} data-testid="task-row-assign" />
          </Tooltip>
        ) : (
          <>
            {/* (gaps build, package C — M-03) the outside person stands in the stack with the members: two at most, then +n */}
            <span className={styles.memberStack}>
              {task.assignees.slice(0, outside ? 1 : 2).map((m) => <Avatar key={m.id} name={m.name} color={m.color} size={24} />)}
              {outside ? <OutsideBadge o={outside} /> : null}
              {task.assignees.length > (outside ? 1 : 2) ? <span className={styles.plusBox}>+{task.assignees.length - (outside ? 1 : 2)}</span> : null}
            </span>
            <Tooltip label="Assign members">
              <IconButton icon="person_add" variant="primary" label={`Assign members to ${task.title}`} size={24} className={styles.rest}
                          onClick={(e) => onAssign(task, e.currentTarget)} data-testid="task-row-assign-more" />
            </Tooltip>
          </>
        )}
      </div>

      {/* Creator cell (REG-239, not in the mock): the panel's Creator row as a column — Avatar 24 + name, — when absent. (To-dos round 2, D7)
          Off at rest; Column settings › Creator brings it back. */}
      <div className={`${styles.cell} ${styles.colCreator} ${L.pinned('creator') ? styles.pin : ''}`} role="cell" data-col="creator" data-pin-edge={L.edge('creator') || undefined} style={L.style('creator')}>
        {task.creator ? (
          <>
            {/* (round 19 · LD-29) a face — the To-dos rule, who as faces — the name on its hover tooltip and for a screen reader; the track no longer cuts a long name */}
            <Avatar name={task.creator.name} color={task.creator.color} size={24} />
            <span className="visually-hidden" data-testid="task-row-creator">{task.creator.name}</span>
          </>
        ) : (
          <span className={styles.creatorName}>—</span>
        )}
      </div>

      {/* Due cell — (To-dos round 2, D7 — his word 2026-11-20) the day as people say it, the phone card's short words ("Today · 10:00 AM",
          "Tomorrow · 5:00 PM", "Wed 25 Nov · 5:00 PM", "Sun 15 Nov · 10:00 AM · overdue" in red); the full day and year (Dane UAT 5.13 · 5.05,
          `displayDue`) on hover through the house Tooltip, and in the button's name. An undated row's calendar_add_on under the pointer / on focus
          at a desk, at rest under a finger (the restore 2026-10-31, R-95, there). */}
      <div className={`${styles.cell} ${styles.colDue} ${L.pinned('due') ? styles.pin : ''}`} role="cell" data-col="due" data-pin-edge={L.edge('due') || undefined} style={L.style('due')} data-inert={inert}>
        {task.dueAt ? (
          <Tooltip label={displayDue(task.dueAt)}>
            <button type="button" className={styles.dueBtn} data-overdue={overdue || undefined}
                    aria-label={`Due ${displayDue(task.dueAt)}${overdue ? ', overdue' : ''} — change due date`}
                    onClick={(e) => onDue(task, e.currentTarget)} data-testid="task-row-due">
              {/* (Overdue again 2026-11-25, REG-6511) each part of the words holds together — where a touch tablet's 176 wraps them (REG-6369), it
                  wraps between "Mon 23 Nov" · "10:00 AM" · "overdue", never inside "10:00 AM"; the words read as before */}
              {dueText.split(' · ').map((w, i) => <Fragment key={i}>{i ? ' · ' : null}<span className={styles.duePart}>{w}</span></Fragment>)}
            </button>
          </Tooltip>
        ) : (
          <>
            {/* (round 19 · LD-29) an empty value says "—" (the house rule); the calendar still waits for the pointer beside it */}
            <span className={styles.creatorName} data-testid="task-row-due-empty">—</span>
            <Tooltip label="Set due date">
              <IconButton icon="calendar_add_on" label={`Set due date for ${task.title}`} size={24} className={styles.rest}
                          onClick={(e) => onDue(task, e.currentTarget)} />
            </Tooltip>
          </>
        )}
      </div>

      {/* Status cell: Tag Outlined Blue "OPEN" · Green "COMPLETED". (To-dos round 2, D7) Off at rest — the ring says it; Column settings › Status. */}
      <div className={`${styles.cell} ${styles.colStatus} ${L.pinned('status') ? styles.pin : ''}`} role="cell" data-col="status" data-pin-edge={L.edge('status') || undefined} style={L.style('status')}>
        {task.done
          ? <Tag appearance="outlined" color="green">COMPLETED</Tag>
          : <Tag appearance="outlined" color="blue">OPEN</Tag>}
      </div>

      {/* Tags cell: the whole cell opens the picker. (the calm UI build 2026-10-27, 1-07 · 2-19 · T-06) The tags in the words the studio typed —
          secondary text, "Generic, Focus +2", not capital chips (capitals are for a status); none = "+ Add tags" — (To-dos round 2, D7) under the
          pointer / on focus at a desk, at rest under a finger (the restore 2026-10-31, R-93, there). */}
      <div className={`${styles.cell} ${styles.colTags} ${L.pinned('tags') ? styles.pin : ''}`} role="cell" data-col="tags" data-pin-edge={L.edge('tags') || undefined} style={L.style('tags')} data-inert={inert}>
        <button ref={tagsCell} type="button" className={styles.tagsBtn} aria-label={`Tags for ${task.title}`}
                onClick={(e) => onAddTags(task, e.currentTarget)}>
          {task.tags.length === 0 ? (
            <AddTagsLink rest />
          ) : (
            <span className={styles.tagWords}>
              <span className={styles.tagName}>{task.tags.slice(0, 2).map((g) => g.name).join(', ')}</span>
              {task.tags.length > 2 ? <span className={styles.tagMore}>{`+${task.tags.length - 2}`}</span> : null}
            </span>
          )}
        </button>
      </div>

      {/* Row hover actions (frame 195 / 606:75167, REG-163): (To-dos round 2, D7 — his word 2026-11-20) the ⋮ alone, under the pointer / on focus /
          while its menu is open — the Edit pill went (REG-163 · REG-472 · the restore's R-96 reversed): a press anywhere on the row opens the
          to-do, and the ⋮'s Edit row stays a second way in. */}
      {renaming ? null : (
        <span className={styles.actions} data-open={menuOpen || undefined}>
          <span className={styles.actionsInner}>
          <span className={styles.menuWrap} ref={kebab}>
            <span className={styles.float}>
              <Tooltip label="More actions" disabled={menuOpen}>
                <IconButton icon="more_vert" variant="bare" label={`More actions for ${task.title}`} className={styles.rowKebab}
                            aria-haspopup="menu" aria-expanded={menuOpen} onClick={onMenuToggle} data-testid="task-row-menu" />
              </Tooltip>
            </span>
            <PortalMenu open={menuOpen} anchor={kebab} onClose={onMenuClose} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle={task.title}>
              <DropdownItem onSelect={() => { onMenuClose(); onEdit(task) }} testId="task-row-edit">Edit</DropdownItem>
              {/* "Mark as done" only — the mock has no reopen item, so it is hidden for completed tasks (the row's ring reopens). */}
              {task.done ? null : <DropdownItem onSelect={pick('complete')}>Mark as done</DropdownItem>}
              <DropdownItem onSelect={pick('rename')}>Rename</DropdownItem>
              {/* (the calm UI build 2026-10-27, 1-07) the tags picker from the row, wherever the Tags column stands — or rests in Column settings */}
              <DropdownItem onSelect={() => { onMenuClose(); const el = tagsCell.current; if (el && el.getClientRects().length) onAddTags(task, el); else onEdit(task) }} testId="task-row-tags">{task.tags.length ? 'Edit tags' : 'Add tags'}</DropdownItem>
              {/* (gaps build, package C — M-03) the task to its outside person, drafted on WhatsApp */}
              {outside?.phone ? <DropdownItem onSelect={pick('send-outside')} help={`Opens WhatsApp with the ${wordsFor('todo').one} for ${outside.name}`}>Send on WhatsApp</DropdownItem> : null}
              <DropdownItem onSelect={pick('template')}>Save as template</DropdownItem>
              <DropdownItem onSelect={pick('duplicate')}>Duplicate</DropdownItem>
              <DropdownItem tone="danger" onSelect={pick('delete')}>Delete</DropdownItem>
            </PortalMenu>
          </span>
          </span>
        </span>
      )}
    </div>
  )
}

/** (Projects round 2) The Milestone cell of a project's task: the milestone it sits in, pressed to put it in another or take it out — the house
    menu through the portal (REG-728), its rows radio rows. */
function MilestoneCell({ task, picker }: { task: TaskRow; picker: MilestonePicker }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const current = picker.options.find((m) => m.id === task.milestoneId) ?? null
  return (
    /* (the consistency round 2026-11-25 — A3-36, REG-6370) the whole cell is the picker's press (44 under a finger), never only its words; an empty
       one reads the house "—" (it was "--") */
    <span className={`${styles.menuWrap} ${styles.milestoneWrap}`} ref={anchor}>
      <button type="button" className={styles.milestoneBtn} data-none={current ? undefined : ''} aria-haspopup="menu" aria-expanded={open}
              aria-label={current ? `Milestone: ${current.title} — change` : `Put ${task.title} in a milestone`} onClick={() => setOpen((o) => !o)} data-testid="task-milestone">
        <span>{current?.title ?? EMPTY}</span>
      </button>
      <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="left" width={MENU_WIDTH.wide} role="menu" sheetTitle="Milestone">
        {picker.options.map((m) => <DropdownItem key={m.id} role="menuitemradio" checked={task.milestoneId === m.id} onSelect={() => { setOpen(false); picker.onPick(task, m.id) }}>{m.title}</DropdownItem>)}
        <DropdownItem role="menuitemradio" checked={!current} onSelect={() => { setOpen(false); picker.onPick(task, null) }}>Not in a milestone</DropdownItem>   {/* (To-dos round 2's landing — C-6) the group head's and the panel's words */}
      </PortalMenu>
    </span>
  )
}
