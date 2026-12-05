'use client'

import { useRememberShape } from '@/lib/ghost-shape'
import { leadTabShape } from '@/components/leads/detail/tab-ghost-for'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useHeld } from '@/components/om/use-held'   // (Dane's review 2026-12-04) the panel slides out on its last to-do
import { useRouter, useSearchParams } from 'next/navigation'
import { AssignPopover } from '@/components/leads/assign-popover'
import { DatePicker } from '@/components/om/date-picker'
import { useSnackbar } from '@/components/om/snackbar'
import { withFrom } from '@/lib/nav'
import { ExportDialog } from '@/components/leads/export-dialog'
import type { ListDivider } from '@/lib/listing-divider'
import { LeadPickerCell, TasksTable, type TaskListGroup, type TaskRowAction } from './tasks-table'
import { TasksBoard } from './tasks-board'   // (To-dos round 2, D10) the Kanban — lane B's board takes exactly board-contract.ts's props
import type { TasksBoardProps } from './board-contract'
import { QuickAddTask } from './quick-add'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { AddTaskButton, TasksMoreButton, TasksToolbar, type TasksMenuAction } from './tasks-toolbar'
import { TasksEmpty } from './tasks-empty'
import { TabSearchEmpty } from './tab-search-empty'
import { DetailBulkBar } from './detail-bulk-bar'
import { TaskPanel } from './task-panel'
import { TagPicker } from './tag-picker'
import { ManageTagsDialog } from './manage-tags-dialog'
import { CommentsPanel } from './comments-panel'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { AttachFilesModal } from './attach-files-modal'
import { TasksFiltersModal } from './tasks-filters-modal'
import { ChooseTemplateDialog, SaveTemplateDialog } from './template-dialogs'
import { UsualTodosProvider, useUsualOffer } from './usual-todos'   // (To-dos round 2, 2026-11-20 — D12, lane D) your usual to-dos
import { DeleteTasksDialog } from './delete-dialog'
import { useRun } from './use-run'
import { useRefreshOnReturn } from '@/components/om/use-refresh-on-return'   // (UAT round 2026-11-02 — row 631)
import { CREATE_EVENTS, useCreateIntent } from './use-create-intent'
import { EMPTY_TASK_FILTERS, TASK_HEAD_LABEL, TASK_SCOPE_LABEL, activeTaskFilterCount, applyTaskFilters, nextTaskHeadSort, sortTasksByHead, sourceOf, type TaskFilters, type TaskHeadSort, type TaskScope, type TaskSortKey, type TaskSource } from '@/lib/leads/task-filters'
import { addDueFor, clientOfTask, groupByChoices, groupTasks, isTaskGroupBy, taskGroupKey, todayAtSameTime, type TaskGroup, type TaskGroupBy } from '@/lib/leads/task-groups'
import { dueChip } from './task-card-words'   // (To-dos round 2) the one grouping rule
import { TODO_SCOPE_KEY, isTodoView, rememberTodo, studioTodoGroup, todoGroupKey, todoViewKey, useTodoGroup, useTodoScope, useTodoView, writeTodoAddress, type TodoPlace, type TodoView } from '@/lib/leads/todo-prefs'
import { BLANK_TASK_TITLE } from '@/lib/leads/task-title'
import { filterByQuery, matchesQuery } from '@/lib/search'
import { displayDue, isDueToday, isOverdue } from '@/lib/format'
import { uploadPicked } from '@/components/leads/files/upload-picture'
import type { LeadTasksData, TaskRow, TaskLead } from '@/lib/leads/tasks'
import {
  addComment, addTaskAssignees, attachFiles, createTag, createTask, deleteComment, deleteTag, deleteTasks, detachFile, duplicateTasks,
  editComment, markTaskSeen, renameTag, saveTemplate, setTaskAssignees, setTaskTags, setTasksDone, undoCreateTask, undoTaskAssignees, undoTasksDone, updateTask,
} from '@/app/leads/tasks-actions'
import { downloadTasks } from '@/lib/leads/export'
import { ColumnSettingsDrawer } from '@/components/om/column-settings'
import { useTableColumns } from '@/components/om/table-columns'
import { MOBILE, PHONE_SIDEWAYS, TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import { taskColumnDefs } from './tasks-table'
import { setTaskMilestone } from '@/app/projects/schedule-actions'   // (Projects round 2)
import { recordTaskSentOutside, setTaskOutside, undoTaskOutside } from '@/app/leads/tasks-actions'   // (gaps build, package C — M-03)
/** (To-dos round 2, D2) A touch tablet held upright keeps the list (no Kanban there), as a phone and a phone held sideways do. */
const UPRIGHT_TOUCH_TABLET = '(hover: none) and (min-width: 768px) and (max-width: 1024px) and (orientation: portrait)'
/** (To-dos round 2, D4) What a to-do added from a group starts with: its day, its lead (a client's group — `undefined` = the add row's own
    pick), its milestone — and where the add row stands. */
type AddPreset = { at: string; dueAt: Date | null; leadId?: string | null; milestoneId?: string | null }
import { OutsideDialog, recentOutside } from './outside-person'
import { outsideKey, outsideLine, outsideMessage, outsideOf } from '@/lib/leads/outside'
import { isUnassigned } from '@/lib/leads/task-filters'
import { waLink } from '@/lib/portal/model'
import styles from './lead-tasks.module.css'
import { useSignedInRole } from '@/components/shell/access-gate'   // (S43E W6-02)
import { templateChangeBlock } from '@/lib/company/template-rules'   // (the bug-hunt 2026-11-21, R1-6) who may change a template
import { opensPath } from '@/lib/settings/roles'
import { MEMBERS_SAVED } from '@/lib/leads/assign-policy'   // (UAT round 2026-11-01, row 367) one wording for the assign snackbar
import { countOf, knobOf, listsOpenOnOf, wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word

type Anchored = { el: HTMLElement; top: number; left: number } | null
/* Anchored popovers are fixed-position: the clamp keeps the surface on screen, so it must reserve THAT popover's own
   footprint (+20 margin) — not one size for both. 400×440 gives back the listing's 420/460 (assign-popover.module.css
   .card); the tag picker is 352 and only as tall as its rows, so it no longer floats up to 200px off its cell on a
   short window. */
/* (responsive audit 2026-10-23, W2-12) …floored at 16, as the listing's clamp is (REG-269): on a 390-tall screen (a phone held sideways) the
   Assign card's top went to −70 — its head and first members off the top; the card's own cap (assign-popover.module.css) keeps it inside. */
const anchorRect = (el: HTMLElement, w: number, h: number) => { const r = el.getBoundingClientRect(); return { el, top: Math.max(16, Math.min(r.bottom + 4, window.innerHeight - h - 20)), left: Math.max(16, Math.min(r.left, window.innerWidth - w - 20)) } }
const assignPos = (el: HTMLElement) => anchorRect(el, 400, 440)
/** (UX audit 2026-09-30, T11) The bulk bar sits at the viewport's foot: its Assign popover opens ABOVE the pressed action, never over the bar. */
const bulkPos = (el: HTMLElement) => { const r = el.getBoundingClientRect(); const bar = (el.closest('[role="toolbar"]') ?? el).getBoundingClientRect(); const top = Math.max(20, bar.top - 440 - 8); return { el, top, left: Math.max(20, Math.min(r.left, window.innerWidth - 400 - 20)), maxHeight: Math.max(160, bar.top - 8 - top) } }   // (r19 triage) capped above the bar — never over it
/** Sentinel task ids for the Assign popover: the bulk bar's Assign (T11) and the add row's members (T4). */
const BULK = '__bulk__'
const ADD = '__add__'
const posFor = (taskId: string, el: HTMLElement) => (taskId === BULK ? bulkPos(el) : assignPos(el))
/** (UX audit 2026-09-30, T5 · T4) The rail page's to-do chips: what waits, in the scope on screen — shown only while it holds something.
    (pending modules S46C · H4 — his "fix everything" 2026-10-19, findability L-7; 1.0's Tasks › Due › Upcoming, `plannedDate > today`) *Upcoming*
    — the open tasks due after today — beside Overdue · Due today, so the three days of 1.0's Due filter are one press each. It takes the place
    Unassigned leaves: My Tasks (1.0's own default, where Upcoming was a member's plan) and Unassigned show Overdue · Due today · Upcoming; All
    Tasks and Studio Tasks keep Overdue · Due today · Unassigned — never four chips in one row (`chipShown`). */
type Todo = 'overdue' | 'today' | 'upcoming' | 'unassigned'
const TODO_TEST: Record<Todo, (t: TaskRow, now: number) => boolean> = {
  overdue: (t, now) => !t.done && isOverdue(t.dueAt, now),
  today: (t, now) => !t.done && isDueToday(t.dueAt, now),
  upcoming: (t, now) => !t.done && !!t.dueAt && !isOverdue(t.dueAt, now) && !isDueToday(t.dueAt, now),   // a day after today; undated tasks are no one's upcoming
  unassigned: (t) => !t.done && isUnassigned(t),   // (gaps build, package C — M-03) an outside person on it is someone
}
/* (the calm UI build 2026-10-27, 1-06 · W-176) "Today" — the chip sits beside Overdue and Upcoming, both days; "Due" said twice. */
const TODO_LABEL: Record<Todo, string> = { overdue: 'Overdue', today: 'Today', upcoming: 'Upcoming', unassigned: 'Unassigned' }
const TODO_ICON: Record<Todo, string> = { overdue: 'schedule', today: 'today', upcoming: 'event', unassigned: 'person_add' }
/** (S46C · H4) The days a link may open the page on (`?due=`) — the rail's overdue badge's, and the other two of 1.0's Due filter. */
const DUE_LANDINGS: readonly Todo[] = ['overdue', 'today', 'upcoming']
/** Which to-do chips a scope shows: Unassigned on the team's lists (All · Studio Tasks), Upcoming where it isn't (My Tasks · Unassigned). */
const chipShown = (k: Todo, scope: TaskScope) => (k === 'unassigned' ? scope === 'all' || scope === 'studio' : k === 'upcoming' ? scope === 'mine' || scope === 'unassigned' : true)
/** Tag picker (tag-picker.module.css): 352 wide · 48 field + the list (8/8 padding, 36 per row capped at 288) + 1 rule + 44 foot. */
const tagsPos = (el: HTMLElement, tagCount: number) => anchorRect(el, 352, 48 + 16 + Math.min(tagCount * 36, 288) + 1 + 44)
const offscreen = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.bottom < 0 || r.top > window.innerHeight }

/** tasks-actions that only `revalidatePath('/leads')` (tags, templates) — the tab must refresh itself after them (use-run.ts). */
const REFRESH = { refresh: true } as const

/**
 * Every piece of text the task ROW prints (REG-274): title · assignee names · creator (the REG-239 column) · the due
 * date exactly as the cell prints it (displayDue — its day and its time, Dane UAT 5.13 — never the raw timestamp) · the status label · tag names.
 * It is also the yardstick for "matched on the description alone" (REG-275) — see `descriptionOnly` below.
 */
const rowText = (t: TaskRow, now: number): (string | null | undefined)[] => [
  t.title,
  t.lead?.name,
  t.lead ? clientOfTask(t).sub : null,   // (To-dos round 2, D7) the For cell's record under the client: "P-2026-002 · HDB 5-Room", "Lead · New"
  ...t.assignees.map((m) => m.name),
  t.creator?.name,
  t.dueAt ? displayDue(t.dueAt) : null,
  t.dueAt ? dueChip(t.dueAt, t.done, now)?.text : null,   // (D7) the Due cell's short words ("Tomorrow · 5:00 PM") — the full day stays matched too
  t.done ? 'Completed' : 'Open',
  ...t.tags.map((g) => g.name),
  t.externalName,   // (gaps build, package C — M-03) the outside person the row shows
]

/**
 * Lead Details › Tasks (902-36216): the tab's state — table, inline add / rename, selection + bulk bar, the task / comments
 * panels, tags, attachments, filters, templates, export and delete. Every rule the listing settled applies (menus toggle,
 * tooltips, coming-soon on inert affordances, picker-only dates, unseen band). Specs: design-source/context/lead-tasks/.
 */
/** `leadId` null = the rail's Tasks page (REG-466): every lead's tasks and the studio's own, with a Lead column, a scope chip and Lead / Stage filters. */
export function LeadTasks({ leadId, data, header, base: baseProp, views, notice, listHref: listHrefProp }: { leadId: string | null; data: LeadTasksData & { leads?: TaskLead[]; projectLeads?: TaskLead[] }; /** (REG-466) The rail page's L1 header, given Add Task and the kebab to carry as the Leads header carries Add Lead. */ header?: (controls: { add: ReactNode; more: ReactNode }) => ReactNode
  /** (REG-913) Whose page the tab sits on — `/projects/<id>` when a project carries the lead's tasks on; the lead's own page by default. */
  base?: string
  /** (simplify S-03 · S-06) On a project: the Tasks group's view switch in the toolbar's title place; the lead's own tab passes none. */
  views?: ReactNode
  /** (pending modules S46C · M3) The rail page's line above the toolbar — the approvals that wait on the Dashboard; nothing when none. */
  notice?: ReactNode
  /** (round 19 · LD-M1, LD-06) The rail page's "Approvals · n" pill, first in the "needs me" strip (it replaces the lavender sentence `notice` carried). */
  approvals?: { count: number; onOpen: () => void }
  /** (the standard page 2026-11-25 — REG-6474, additive) the address that holds this list, where a landing's `?new=1` · `?add=1` is tidied to — the
      Schedule's To-dos modal on Schedule first (`/projects/<id>/schedule?todos=1`); the tab's own address by default */
  listHref?: string }) {
  const studio = leadId === null
  const base = baseProp ?? `/leads/${leadId}`
  const T = wordsFor('todo')
  const router = useRouter()
  /* (REG-538) Manage Templates lands on Company › Templates › Tasks, which comes back here. */
  const listHref = listHrefProp ?? (studio ? '/tasks' : `${base}/tasks`)
  const manageTemplates = () => router.push(withFrom('/company/templates/tasks', listHref))
  const { tasks: serverTasks, tags, files, templates, team, now } = data
  const usualOffer = useUsualOffer(leadId, data.usual)   // (D12, lane D) New to-do ▾'s first row, the empty card's button, the dialogs' marks
  const snackbar = useSnackbar()
  const { run, fail } = useRun()
  /* (UAT round 2026-11-02 — row 631, Builders Plus) the rail's Tasks, a lead's and a project's Tasks tab read their records again when you come
     back to the page — a teammate's new task, a task they completed, the approvals line on /tasks — never while you work on it */
  useRefreshOnReturn()
  const me = team.find((m) => m.isYou) ?? team[0]!
  /* (To-dos round 2, D8) A tick shows at once — the ring fills, the title is struck — and the server's answer replaces it; a refusal puts it back.
     `kept`: the to-dos ticked during this visit — each keeps its place (its group and its position) until the list is next opened, so a ticked
     row never vanishes under the pointer (Jerrold, 3:49: "it just disappears, very quickly"). Never remembered across a reload. */
  const [doneOver, setDoneOver] = useState<Record<string, boolean>>({})
  const settledOver = Object.keys(doneOver).filter((id) => { const t = serverTasks.find((x) => x.id === id); return !t || t.done === doneOver[id] })
  if (settledOver.length) setDoneOver((o) => { const n = { ...o }; for (const id of settledOver) delete n[id]; return n })   // render-phase adjust: the server caught up
  const tasks = useMemo(() => (Object.keys(doneOver).length ? serverTasks.map((t) => (t.id in doneOver ? { ...t, done: doneOver[t.id]! } : t)) : serverTasks), [serverTasks, doneOver])
  const [kept, setKept] = useState<Set<string>>(() => new Set())

  /* ── list state ── */
  const params = useSearchParams()
  const [query, setQuery] = useState('')
  const signedRole = useSignedInRole()
  /* (the consistency round 2026-11-25 — A2-02, REG-6365; the two-studios audit) the doors to Company › Templates › To-dos show only where the viewer's
     menu opens it (`opensPath` — the shell's own rule): an Urban Home Design Designer's "Manage templates" and ⋮ › Templates landed on a gate */
  const mayManageTemplates = opensPath(signedRole ?? me.role, '/company/templates/tasks')
  /* (REG-466) the rail page's chip; 'all' on a lead's tab. (UX audit 2026-09-30, T5) the rail's badge lands with `?scope=mine&due=overdue`:
     My Tasks, Overdue on — the list the red number counted.
     (To-dos round 2, D5 — his word 2026-11-20) A Designer opens on My to-dos — the role's default; every other role keeps All. A choice made in
     the pill is remembered for this browser (`om.todos.scope`); `?scope=` still wins for the visit it lands.
     (the studio knobs 2026-11-27 — call 9) That is a studio's own ask now, the knob `todos.designer_scope`: `all` (OpenMaison's standard, as at the
     17 Nov handoff) opens every role on All; `mine` (Urban Home Design) opens a Designer on My to-dos. The pill's applied dot is judged against
     this default; the member's own pick and `?scope=` win over it as before. */
  const defaultScope: TaskScope = knobOf('todos.designer_scope') === 'mine' && (signedRole ?? me.role) === 'Designer' ? 'mine' : 'all'
  const storedScope = useTodoScope()
  const [chosenScope, setChosenScope] = useState<TaskScope | null>(() => { const v = params.get('scope'); return studio && v && v in TASK_SCOPE_LABEL ? (v as TaskScope) : studio && params.get('due') === 'upcoming' ? 'mine' : null })   // (S46C · H4) Upcoming is My Tasks' chip
  const scope: TaskScope = studio ? chosenScope ?? storedScope ?? defaultScope : 'all'
  const setScope = (v: TaskScope) => { setChosenScope(v); rememberTodo(TODO_SCOPE_KEY, v) }
  /* (round 19 · LD-30, LD-M6 — Vicky: "go ahead with all your recommendations") To-dos opens as Leads does, by `listsOpenOn` (the studio's setting): **the
     open ones** in OpenMaison's standard — "Open to-dos", the done ones one press away in "All to-dos" — or **all of them** where the studio's setting
     says so (Urban Home Design's), an All list reading open first, one quiet divider row ("Done · n"), then the done ones. It narrows the team's list
     (scope All) only, as the Leads listing's Open / All narrows the whole list; My · General to-dos read as they did. */
  const wholeDefault: 'open' | 'all' = studio && listsOpenOnOf() === 'open' ? 'open' : 'all'
  const [wholeChosen, setWholeChosen] = useState<'open' | 'all' | null>(null)
  const whole = wholeChosen ?? wholeDefault
  const [todo, setTodo] = useState<Todo | null>(() => { const v = params.get('due'); const s = params.get('scope') ?? (v === 'upcoming' ? 'mine' : defaultScope); return studio && v && (DUE_LANDINGS as readonly string[]).includes(v) && s in TASK_SCOPE_LABEL && chipShown(v as Todo, s as TaskScope) ? (v as Todo) : null })
  /* (the to-do doors, 2026-11-23 — REG-6106) `?lead=<id>` — a lead or a project whose To-dos tab the studio's menu closes for this role opens its
     to-dos here (lib/menu/todo-door.ts): the list narrowed to it (Filters › Lead — a project's to-dos are its lead's), the add row on it. Read
     once, and only for a lead this page lists. */
  const [arrivedLead] = useState<string | null>(() => { const v = studio ? params.get('lead') : null; return v && (data.leads ?? []).some((l) => l.id === v) ? v : null })
  const [addLead, setAddLead] = useState<string | null>(arrivedLead)   // (REG-466) the add row's lead on the rail page — null = Studio
  /* (gaps build, package C — 16) the rail page: whose tasks (?source=) — (To-dos round 2, D6) a filter now, Filters › "Lead or project"; the
     old ⋮ › Group by project became the "Grouped by …" pill's Client (lib/leads/todo-prefs.ts reads the old flag once) */
  const sources = studio && opensPath(signedRole, '/projects')
  /* (the studio knobs 2026-11-27 — call 10) Where All · Leads · Projects lives is the studio's knob `todos.source_control`: `bar` (OpenMaison's
     standard, the 17 Nov handoff's control beside the scope pill — its own state, never a filter, so the Filters badge doesn't count it) or
     `filters` (Urban Home Design: Filters › Lead or project, D6). One of the two, never both; `?source=` lands on whichever it is. */
  const sourceInBar = sources && knobOf('todos.source_control') === 'bar'
  const [barSource, setBarSource] = useState<TaskSource>(() => { const v = params.get('source'); return sourceInBar && (v === 'leads' || v === 'projects') ? v : 'all' })
  const [filters, setFilters] = useState<TaskFilters>(() => { const v = params.get('source'); const f: TaskFilters = sources && !sourceInBar && (v === 'leads' || v === 'projects') ? { ...EMPTY_TASK_FILTERS, source: v } : EMPTY_TASK_FILTERS; return arrivedLead ? { ...f, leads: [arrivedLead] } : f })
  const source: TaskSource = sourceInBar ? barSource : filters.source ?? 'all'
  /* (pending modules S05) the heads' own order (Due date · Status) — ONE sort with Filters': a head's sort puts Filters' Sort back to its
     default, an order picked in Filters takes the head's off (the Contracts / Quotes heads' model, S03 · S04) */
  const [headSort, setHeadSort] = useState<TaskHeadSort>(null)
  const onHeadSort = (key: TaskSortKey) => { setHeadSort((h) => nextTaskHeadSort(h, key)); setFilters((f) => (f.sort === EMPTY_TASK_FILTERS.sort ? f : { ...f, sort: EMPTY_TASK_FILTERS.sort })) }
  const applyFilters = (next: TaskFilters) => { if (next.sort !== filters.sort) setHeadSort(null); setFilters(next) }
  const [filtersOpen, setFiltersOpen] = useState(false)
  /* Column settings (REG-454): order · visibility · up to three pinned, kept per browser; the phone cards ignore them. */
  const [columnsOpen, setColumnsOpen] = useState(false)
  const phone = useMediaQuery(MOBILE)
  /* (Leads on the move, L4 — P-10 · C-07) a touch tablet opens the table with its own default set, remembered apart (the Quotes tables' way);
     a finger — a phone or a touch tablet — adds through the quick add and works the selection with a bar of three */
  const touchTablet = useMediaQuery(TOUCH_TABLET) && !phone
  const compact = phone || touchTablet
  /* (Projects round 2) A lead with a project's milestones: the Milestone column (after Title) and filter; a lead without one is as it was. */
  const milestones = useMemo(() => (studio ? [] : data.milestones ?? []), [studio, data.milestones])
  /* (To-dos round 2, D1) One list for the three places — the To-dos place, a lead's tab, a project's — each remembering its own view and grouping */
  const place: TodoPlace = studio ? 'studio' : base.startsWith('/projects/') || milestones.length ? 'project' : 'lead'
  /* (D2) List · Kanban: no Kanban below 768 (the phone keeps its cards, REG-299), on a tablet held upright or a phone held sideways; the view
     is remembered per browser per place and carried in the address (`?view=kanban`), the Leads listing's way */
  const upright = useMediaQuery(UPRIGHT_TOUCH_TABLET)
  const sideways = useMediaQuery(PHONE_SIDEWAYS)
  const kanbanOffered = !phone && !upright && !sideways
  const storedView = useTodoView(place)
  /* `?add=1` (a saved log's "Add tasks") lands on the list's add row — the Kanban has none — for that visit, never remembered */
  const [chosenView, setChosenView] = useState<TodoView | null>(() => { const v = params.get('view'); return params.get('add') === '1' ? 'list' : isTodoView(v) ? v : null })
  const listView: TodoView = kanbanOffered ? chosenView ?? storedView ?? 'list' : 'list'
  /* (D3) Grouped by — Due date by default; the place's own choices (groupByChoices); remembered per browser per place and in the address
     (`?group=`). The Kanban's columns ARE the groups, so None isn't offered there (it shows Due date).
     (the studio knobs 2026-11-27 — call 8) The default is the studio's knob `todos.group_by` (`studioTodoGroup`): `none` — OpenMaison's standard,
     the handoff's flat list with the due chips in the bar and a `?due=` landing narrowing it — or `due` (Urban Home Design, D3's default). The
     pill, its choices and a member's own choice are every studio's. */
  const choices = groupByChoices(place)
  const storedGroup = useTodoGroup(place)
  /* (Dane's review 2026-12-04, for Vicky) the rail page has no due chips now — a `?due=` landing (the menu's To-dos dot, Maison AI's "Open My to-dos")
     opens the list grouped by due date for the visit, Overdue and Today first with their counts (REG-5659's reading), never a narrowing nobody can see */
  const [chosenGroup, setChosenGroup] = useState<TaskGroupBy | null>(() => { const v = params.get('group'); return isTaskGroupBy(v) && choices.includes(v) ? v : studio && (DUE_LANDINGS as readonly string[]).includes(params.get('due') ?? '') && choices.includes('due') ? 'due' : null })
  const group: TaskGroupBy = chosenGroup ?? storedGroup ?? studioTodoGroup()
  const boardBy: TaskGroupBy = group === 'none' ? 'due' : group
  const shownGroup: TaskGroupBy = listView === 'kanban' ? boardBy : group
  /* (REG-5659, Vicky 2026-11-21 — "why do i see overdue …?") Grouped by due date, a day the address lands on (`?due=overdue` from the menu's
     To-dos dot, `today`, `upcoming`) narrows nothing and shows no chip: the groups already put Overdue and Today first, each with its count, so
     the chip only said it twice. Another grouping has no such heads — there the landing's chip narrows, as before. Turning to another grouping
     lets the landing go. */
  const dueAside = shownGroup === 'due' && todo !== null && todo !== 'unassigned'
  const activeTodo = dueAside ? null : todo
  const setGroup = (g: TaskGroupBy) => { if (dueAside) setTodo(null); setChosenGroup(g); rememberTodo(todoGroupKey(place), g); writeTodoAddress({ group: g }) }
  /* (D4) A group someone folds stays folded for the visit (never remembered); nothing is folded at first */
  const [folded, setFolded] = useState<Set<string>>(() => new Set())
  const fold = (key: string) => setFolded((f) => { const n = new Set(f); if (n.has(key)) n.delete(key); else n.add(key); return n })
  /* (the consistency round 2026-11-25 — A3-26, REG-6369) held upright (768) a project's to-do titles get the room: the Milestone column opens in Column
     settings (one switch away, the group heads and the panel still say it), remembered apart from the tablet held sideways */
  /* (the studio knobs 2026-11-27 — call 11) which columns rest is the studio's knob `todos.columns_at_rest` (tasks-table.tsx `taskColumnDefs`):
     `shown` — OpenMaison's standard, Creator and Status on the table as at the handoff — or `calm` (Urban Home Design, D7: both in Column settings).
     A member's saved layout (`om.columns.*`) wins in both. */
  const rest = knobOf('todos.columns_at_rest')
  const columnDefs = taskColumnDefs(rest)
  const projectDefs = useMemo(() => (upright ? columnDefs.project.map((c) => (c.key === 'milestone' ? { ...c, tabletHidden: true } : c)) : columnDefs.project), [upright, columnDefs])
  const columnPrefs = useTableColumns(studio ? 'studio-tasks' : milestones.length ? (upright ? 'project-tasks.upright' : 'project-tasks') : 'lead-tasks', studio ? columnDefs.studio : milestones.length ? projectDefs : columnDefs.lead, phone, touchTablet)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  /* (UX audit 2026-09-30, T4) `?add=1` — a saved log's "Add tasks" (the Notes tab, the Move stage window) lands on the add row */
  const [adding, setAdding] = useState(() => params.get('add') === '1')
  /* (L4 — P-10) bumped by Create New Task on a phone or a touch tablet: the caret lands in the quick add */
  const [quickFocus, setQuickFocus] = useState(() => (params.get('add') === '1' ? 1 : 0))
  useRememberShape(leadId ? leadTabShape(leadId, 'tasks') : 'tasks', tasks.length === 0 && !adding)   // (UX audit build) the shape this list opened on — its loading ghost draws the same one next time
  /* (T4) The add row's members: the lead's own until someone changes them (null = the lead's), removable in its Assign popover. */
  const [addMembersPicked, setAddMembers] = useState<string[] | null>(null)
  const addLeadId = studio ? addLead : leadId
  const addMembers = addMembersPicked ?? (addLeadId ? data.leadMembers[addLeadId] ?? [] : [])
  /** Bumped per inline save: remounts the add row empty and focused, so tasks chain without re-opening (REG-257). */
  const [addRun, setAddRun] = useState(0)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [seenLocally, setSeenLocally] = useState<Set<string>>(() => new Set())
  const unseen = useMemo(() => new Set(tasks.filter((t) => t.seenAt === null && !seenLocally.has(t.id)).map((t) => t.id)), [tasks, seenLocally])
  const filterCount = activeTaskFilterCount(filters)
  /* (To-dos round 2, D8 · D9) The list is laid out from each to-do as it was when this visit began: one ticked here still reads open, one opened
     here still reads unseen — so neither jumps (to Done, out of the unseen rows on top) until the list is next opened. Its row says the truth
     (struck through, not bold); only its place holds. */
  const asWas = useMemo(() => {
    if (!kept.size && !seenLocally.size) return tasks
    return tasks.map((t) => (kept.has(t.id) || seenLocally.has(t.id) ? { ...t, done: kept.has(t.id) ? false : t.done, seenAt: seenLocally.has(t.id) ? null : t.seenAt } : t))
  }, [tasks, kept, seenLocally])
  const byId = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks])
  /* (REG-466) The rail page's scope comes before the filters: mine = assigned to me, unassigned = nobody's, studio = no lead. (D6) whose to-dos —
     Filters › "Lead or project" — counts in it too, as the segment did. */
  const openOnly = studio && scope === 'all' && whole === 'open'
  const inScope = useMemo(() => (scope === 'all' ? (openOnly ? asWas.filter((t) => !t.done) : asWas) : asWas.filter((t) => scope === 'mine' ? t.assignees.some((m) => m.id === me.id) : scope === 'unassigned' ? isUnassigned(t) : t.leadId === null))
    .filter((t) => !studio || source === 'all' || sourceOf(t) === source), [asWas, scope, me.id, studio, source, openOnly])
  const openCount = useMemo(() => inScope.filter((t) => !byId.get(t.id)?.done).length, [inScope, byId])   // what is open now — a tick counts at once
  /* (T5 · T4) the to-do chips count within the scope; a press narrows the list to its tasks, a second press lets go (REG-666) */
  const todoHeld = useMemo(() => Object.fromEntries((Object.keys(TODO_TEST) as Todo[]).map((k) => [k, inScope.filter((t) => TODO_TEST[k](t, now)).length])) as Record<Todo, number>, [inScope, now])
  if (todo && todoHeld[todo] === 0) setTodo(null)   // nothing left waiting — the chip goes, and its narrowing with it
  /* (the bug-hunt 2026-11-21, R1-9) …and each chip's number counts the rows as they are now (`byId`), as the scope pill's `openCount` does: a
     to-do ticked this visit keeps its place (D8) — the chip and its narrowing stay till the list is next opened — never its count */
  const todoCounts = useMemo(() => { const rows = inScope.map((t) => byId.get(t.id) ?? t); return Object.fromEntries((Object.keys(TODO_TEST) as Todo[]).map((k) => [k, rows.filter((t) => TODO_TEST[k](t, now)).length])) as Record<Todo, number> }, [inScope, byId, now])
  /* (Dane UAT 11.02) The tasks typed into the add row here, newest first. They stay the FIRST rows while this list is on screen — the
     rule of 30 Aug ("the new added task should be the first row always", app/leads/tasks-actions.ts createTask) held even when the
     system has written other unseen, dated tasks (a log's reminder, a contract's automation, a render's call back) or the new one has
     no date — so it can be opened and changed at once, never hunted for. A change of view — the sort, a filter, the scope, a to-do
     chip, the search, (D2 · D3) the view or the grouping — lets them go to their places; leaving the page forgets them. (D4) Grouped, a new
     one leads its own group. */
  const view = JSON.stringify([filters, scope, activeTodo, query, source, headSort, listView, shownGroup])
  const [fresh, setFresh] = useState<{ ids: string[]; view: string; top: string[] }>({ ids: [], view, top: [] })
  if (fresh.view !== view) setFresh({ ids: [], view, top: [] })   // render-phase adjust
  /* …and the one just added is brought into view and pulses once — the quote editor's attention after an add (REG-573) */
  const [pulse, setPulse] = useState<{ id: string; n: number } | null>(null)
  /* (the landing 2026-11-20 — Dane UAT 11.02 kept under grouping) `top`: typed into the add row above the groups — it stays right under that row,
     before the first group's head, until the view changes; one added from a group's own "Add a to-do" leads that group */
  const addedHere = (id: string, top = false) => { setFresh((f) => ({ ids: [id, ...f.ids.filter((x) => x !== id)], view: f.view, top: top ? [id, ...f.top.filter((x) => x !== id)] : f.top })); setPulse((p) => ({ id, n: (p?.n ?? 0) + 1 })) }
  const matched = useMemo(() => {
    const sorted = sortTasksByHead(applyTaskFilters(activeTodo ? inScope.filter((t) => TODO_TEST[activeTodo](t, now)) : inScope, filters, now), headSort)   // (pending modules S05) a head's order last
    /* (REG-466) On the studio page the due-date sort keeps the open tasks ahead of the completed ones — a morning list, not an archive. (pending
       modules S05) A head's own order is the order asked for: it is kept as it stands. */
    const base = studio && filters.sort === 'due' && !headSort ? [...sorted.filter((t) => !t.done), ...sorted.filter((t) => t.done)] : sorted
    /* Search is the last step, after the filters, and matches every piece of text the ROW shows (REG-274, one rule
       for every list) — `rowText` above — plus the DESCRIPTION (REG-275, user: "fix all of them"). The description
       lives in the task panel, not the row, so a hit on it alone used to read as a bug; the row now says why it is
       there (the "In description" chip beside the title), which is what unlocked matching it. */
    return filterByQuery(base, query, (t) => ({ fields: [...rowText(t, now), t.description] }))
  }, [inScope, filters, query, now, studio, activeTodo, headSort])
  /* The rows as they are now (`byId`), in the order the list was laid out in */
  const visible = useMemo(() => {
    const real = (list: TaskRow[]) => list.map((t) => byId.get(t.id)).filter((t): t is TaskRow => !!t)
    if (!fresh.ids.length) return real(matched)
    const first = fresh.ids.map((id) => byId.get(id)).filter((t): t is TaskRow => !!t)
    return [...first, ...real(matched.filter((t) => !fresh.ids.includes(t.id)))]
  }, [matched, fresh.ids, byId])
  /* (To-dos round 2, D4 · D8) A ticked to-do keeps the group it was in: the group key of its row as it was, under the grouping on screen */
  const keepFor = (by: TaskGroupBy) => {
    const m = new Map<string, string>()
    for (const id of kept) { const t = byId.get(id); if (t) m.set(id, taskGroupKey({ ...t, done: false }, by, now)) }
    return m
  }
  /* (D4) The list's groups (the table's heads, the phone's heads between cards) — Done last, open; (D10) the Kanban's columns: the open to-dos
     and the ones ticked this visit, every due column standing even when empty */
  const topIds = group === 'none' ? [] : fresh.top.filter((id) => byId.has(id) && visible.some((t) => t.id === id))
  const topRun: TaskListGroup[] = topIds.length ? [{ group: { key: 'all', label: '', ids: topIds, open: topIds.length, late: 0 }, tasks: topIds.map((id) => byId.get(id)).filter((t): t is TaskRow => !!t), folded: false }] : []
  const listGroups: TaskListGroup[] = [...topRun, ...groupTasks(topIds.length ? visible.filter((t) => !topIds.includes(t.id)) : visible, group, now, { keep: keepFor(group), milestones }).map((g) => ({ group: g, tasks: g.ids.map((id) => byId.get(id)).filter((t): t is TaskRow => !!t), folded: folded.has(g.key) }))]
  /* (round 19 · LD-30) an All list's one quiet divider row before the done to-dos — only where the list is open-first (the due sort, no head sort, not
     grouped: a grouped list has its own Done group) and holds both */
  const firstDone = visible.findIndex((t) => t.done && !kept.has(t.id))
  const divider: ListDivider | null = studio && scope === 'all' && whole === 'all' && group === 'none' && filters.sort === 'due' && !headSort && firstDone > 0 ? { at: firstDone, label: `Done · ${visible.length - firstDone}` } : null
  const boardRows = listView === 'kanban' ? visible.filter((t) => !t.done || kept.has(t.id)) : []
  const boardGroups = listView === 'kanban' ? groupTasks(boardRows, boardBy, now, { keep: keepFor(boardBy), milestones, allBuckets: true }) : []
  /* (REG-275) The tasks whose ONLY hit is the description — the chip's trigger. Quiet by construction: empty while
     the box is empty, and empty for a task the reader can already see the query in (and for a task just added, which no search found). */
  const descriptionOnly = useMemo(() => {
    if (!query.trim()) return new Set<string>()
    return new Set(matched.filter((t) => !matchesQuery(query, rowText(t, now))).map((t) => t.id))
  }, [matched, query, now])
  // Search / filters that match nothing → the listing's "No results found" card (T6); the bare head never shows.
  const nothingMatches = tasks.length > 0 && visible.length === 0 && (query.trim() !== '' || filterCount > 0 || (sourceInBar && source !== 'all') || openOnly)   // (the studio knobs 2026-11-27) the bar's Leads · Projects narrows too — the bare head never shows
  // Selection follows the visible set (render-phase adjust) — (the bug-hunt 2026-11-21, R1-4) the rows on screen: a folded group lets go of the
  // ticks inside it, so the bar and the head's box never act on rows out of sight
  const visibleIds = new Set(listGroups.flatMap((g) => (g.folded ? [] : g.tasks.map((t) => t.id))))
  if ([...selected].some((id) => !visibleIds.has(id))) setSelected(new Set([...selected].filter((id) => visibleIds.has(id))))
  /* (D2) The view: remembered for this browser and this place, and in the address; the selection is let go (the Kanban has no boxes) */
  const setView = (v: TodoView) => { if (dueAside) setTodo(null); setChosenView(v); rememberTodo(todoViewKey(place), v); writeTodoAddress({ view: v }); setSelected(new Set()) }

  /* ── panels + overlays ── */
  const [openId, setOpenId] = useState<string | null>(() => params.get('open'))   // Overview › My work chevron lands on the task panel
  /* (UX audit 2026-09-30, T8) a comment's bell row lands on the task's comments (`&panel=comments`) */
  const [panelView, setPanelView] = useState<'task' | 'comments'>(() => (params.get('panel') === 'comments' ? 'comments' : 'task'))
  /* (the to-do doors, 2026-11-23 — REG-6107) a door that lands on this page while it is already open — the bell, ⌘K, a To-dos tab the studio's
     menu closes — is read as a first arrival is (the lazy states above read the first only): the to-do asked for opens, a lead asked for
     narrows the list to it and takes the add row */
  const arrival = `${params.get('open') ?? ''}|${params.get('panel') ?? ''}|${studio ? params.get('lead') ?? '' : ''}`
  const [seenArrival, setSeenArrival] = useState(arrival)
  if (arrival !== seenArrival) {   // render-phase adjust
    setSeenArrival(arrival)
    const o = params.get('open')
    if (o) { setOpenId(o); setPanelView(params.get('panel') === 'comments' ? 'comments' : 'task') }
    const l = studio ? params.get('lead') : null
    if (l && (data.leads ?? []).some((x) => x.id === l)) { setFilters((f) => ({ ...f, leads: [l] })); setAddLead(l); setChosenScope('all') }
  }
  /* (T6) a double-click on a title opens the panel with its Task name selected — rename there; bumped per double-click */
  const [focusName, setFocusName] = useState(0)
  /* (To-dos round 2, D10) a to-do made from the Kanban opens once the list holds it (its panel names it — the title selected) */
  const [openAfter, setOpenAfter] = useState<string | null>(null)
  if (openAfter && tasks.some((t) => t.id === openAfter)) { setOpenId(openAfter); setPanelView('task'); setFocusName((n) => n + 1); setOpenAfter(null) }   // render-phase adjust
  const openTask = tasks.find((t) => t.id === openId) ?? null
  /* (Dane's review 2026-12-04) the panel slides out on the to-do it showed (useHeld), and a to-do opened afresh opens on its own panel, never on
     the last one's comments (the comments' close used to reset that at once, which cut the slide) */
  const heldId = useHeld(openId)
  const heldTask = heldId ? tasks.find((t) => t.id === heldId) ?? null : null
  const [panelFor, setPanelFor] = useState(openId)
  if (panelFor !== openId) { if (openId !== null && panelFor === null) setPanelView('task'); setPanelFor(openId) }
  if (openId && !openTask) setOpenId(null)   // deleted under an open panel
  const [assign, setAssign] = useState<(Anchored & { taskId: string }) | null>(null)
  const [tagsFor, setTagsFor] = useState<(Anchored & { taskId: string }) | null>(null)
  const [dueFor, setDueFor] = useState<{ taskId: string; el: HTMLElement } | null>(null)
  const dueAnchor = useRef<HTMLElement | null>(null)
  /* (Dane UAT 5.05) The due picker carries the time row: each pick saves, and the picker reads the last pick until the saved task catches
     up — an hour picked right after the day must land on the NEW day, not the one still on the row. */
  const [duePick, setDuePick] = useState<{ taskId: string; date: Date } | null>(null)
  const closeDue = () => { setDueFor(null); setDuePick(null) }
  const [manageTags, setManageTags] = useState(false)
  /* Every destructive action confirms (REG-264): comment and tag deletes were the two paths that ran straight through. */
  const [deletingComment, setDeletingComment] = useState<string | null>(null)
  const [deletingTag, setDeletingTag] = useState<string | null>(null)
  const [attachFor, setAttachFor] = useState<string | null>(null)
  const [chooseTemplate, setChooseTemplate] = useState(false)
  const [saveTemplateFor, setSaveTemplateFor] = useState<string[] | null>(null)
  const [deleting, setDeleting] = useState<{ ids: string[]; all: boolean } | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  /* (gaps build, package C — M-03) someone outside the studio on a task: the form's task, the people already on tasks, the send */
  const [outsideFor, setOutsideFor] = useState<string | null>(null)
  const outsideTask = outsideFor ? tasks.find((t) => t.id === outsideFor) ?? null : null
  const recent = useMemo(() => recentOutside(tasks), [tasks])
  const outsidePeople = useMemo(() => {
    const seen = new Map<string, { key: string; name: string; line: string }>()
    for (const t of tasks) { const o = outsideOf(t); if (o && !seen.has(outsideKey(o))) seen.set(outsideKey(o), { key: outsideKey(o), name: o.name, line: outsideLine(o) }) }
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [tasks])
  const sendOutside = (task: TaskRow) => {
    const o = outsideOf(task)
    if (!o?.phone) return
    /* the message opens on the press (wa.me), then the send is recorded on the task */
    const text = outsideMessage({ person: o.name, studio: data.studio ?? 'the studio', sender: me.name, client: task.lead?.name ?? null, address: task.lead?.address ?? null, title: task.title, due: task.dueAt, description: task.description })
    window.open(waLink(o.phone, text), '_blank', 'noopener')
    void run('record the send', () => recordTaskSentOutside(task.id), `Sent to ${o.name} on WhatsApp`)
  }
  const saveOutside = async (task: TaskRow, v: { name: string; phone: string; kind: string } | null): Promise<string | null> => {
    try {
      const r = await setTaskOutside(task.id, v)
      if ('error' in r) { if (v) return r.error; snackbar({ message: `Couldn’t take them off — ${r.error.replace(/^./, (c) => c.toLowerCase())}` }); return null }
      setOutsideFor(null)
      const was = r.undo.was
      const words = !v ? `${was?.name ?? 'They'} taken off the ${T.one}` : was ? `${v.name} saved on the ${T.one}` : `${v.name} added to the ${T.one}`
      if (r.undo.eventId || !v) snackbar({ message: words, actionLabel: 'Undo', onAction: () => { void run('undo the change', () => undoTaskOutside(r.undo), 'Undone') } })
      return null
    } catch { return 'Couldn’t save — please try again' }
  }

  /* (To-dos round 2, D4) What a to-do added from a group starts with — its day (addDueFor, on the press's clock), its client's lead, its
     milestone — and the add row stands under that group's head */
  const [addPreset, setAddPreset] = useState<AddPreset | null>(null)
  const presetOf = (g: TaskGroup): AddPreset => ({ at: g.key, dueAt: g.add?.bucket ? addDueFor(g.add.bucket, Date.now()) : null, leadId: g.add && 'leadId' in g.add ? g.add.leadId ?? null : undefined, milestoneId: g.add?.milestoneId })
  /* (D10) The Kanban has no add row: a new to-do is made at once — "Follow up" (card v1-blank-task's word), with its column's day / lead /
     milestone — and its panel opens to name it (the title selected); Undo takes it away again */
  const createAndOpen = async (p: AddPreset | null) => {
    const forLead = studio ? (p && p.leadId !== undefined ? p.leadId : addLead) : leadId
    const members = forLead ? data.leadMembers[forLead] ?? [] : []
    let id = ''
    const ok = await run(`add the ${T.one}`, async () => {
      id = await createTask(forLead, BLANK_TASK_TITLE, { assignees: members, dueAt: p?.dueAt ?? null })
      if (p?.milestoneId) { const r = await setTaskMilestone(id, p.milestoneId); if ('error' in r) return r }
      return undefined
    }, undefined, p?.milestoneId ? REFRESH : undefined)
    if (!id) return
    /* (the bug-hunt 2026-11-21, R1-3) Undo means the add never happened — no "deleted" line in Activity, and the members' bell rows go with it */
    if (ok) snackbar({ message: `${T.One} added`, actionLabel: 'Undo', onAction: () => { void run(`take the ${T.one} away`, () => undoCreateTask(id), 'Undone') } })
    addedHere(id)
    setOpenAfter(id)
  }
  const startAdd = () => {
    setAddPreset(null)
    if (listView === 'kanban') { void createAndOpen(null); return }
    setRenaming(null); setAdding(true); setQuickFocus((n) => n + 1)
  }
  const stopAdd = () => { setAdding(false); setAddMembers(null); setAddPreset(null) }
  /* (D4) A group head's "+ Add a to-do" — the add row (the quick add under a finger) under that head, already set to the group */
  const addToGroup = (g: TaskGroup) => {
    const p = presetOf(g)
    if (listView === 'kanban') { void createAndOpen(p); return }
    setAddPreset(p)
    if (studio && p.leadId !== undefined) setAddLead(p.leadId)
    setAddMembers(null)
    setFolded((f) => { if (!f.has(g.key)) return f; const n = new Set(f); n.delete(g.key); return n })
    setRenaming(null); setAdding(true); setQuickFocus((n) => n + 1)
  }
  /* (T4) `?add=1` is read once (the lazy state above); the address drops it so a refresh does not open the row again */
  useEffect(() => {
    if (params.get('add') !== '1') return
    const next = new URLSearchParams(params.toString()); next.delete('add')
    router.replace(`${listHref.split('?')[0]}${next.size ? `?${next}` : ''}`, { scroll: false })
  }, [params, router, listHref])
  // Create quick links › Task (858:26317) starts the inline add row: in place on this tab, or on landing from
  // another tab with `?new=1` (the landing the Quotes / Notes / Questionnaire tabs already accept).
  useCreateIntent({ event: CREATE_EVENTS.tasks, landing: { href: listHref }, onIntent: startAdd })
  // Anchored popovers follow their trigger while the page scrolls and close once it leaves the viewport (REG-129).
  const anyAnchored = !!(assign || tagsFor)
  useEffect(() => {
    if (!anyAnchored) return
    const follow = () => {
      setAssign((s) => (s ? (offscreen(s.el) ? null : { ...s, ...posFor(s.taskId, s.el) }) : s))
      setTagsFor((s) => (s ? (offscreen(s.el) ? null : { ...s, ...tagsPos(s.el, tags.length) }) : s))
    }
    document.addEventListener('scroll', follow, true)
    window.addEventListener('resize', follow)
    return () => { document.removeEventListener('scroll', follow, true); window.removeEventListener('resize', follow) }
  }, [anyAnchored, tags.length])

  const open = (task: TaskRow) => {
    if (unseen.has(task.id)) { setSeenLocally((s) => new Set(s).add(task.id)); void markTaskSeen(task.id) }
    setPanelView('task'); setOpenId(task.id)
  }
  /* (UX audit 2026-09-30, T7 · T11) Completing — one task or the selection — answers what happened with Undo (⌘Z presses it, useRunUndo);
     Undo puts the tasks back as they were and takes the press's lines out of Activity. Reopening answers the same way. One flip per task
     at a time — a double click cannot toggle it twice (RACE-05). */
  /* (To-dos round 2, D8) The tick shows at once (the override) and a completed to-do is kept in its place for the visit; a refusal puts both
     back. One flip per to-do at a time — a double press can't toggle it twice (RACE-05). */
  const ticking = useRef<Set<string>>(new Set())
  const markDone = (ids: string[], done: boolean) => {
    setDoneOver((o) => ({ ...o, ...Object.fromEntries(ids.map((id) => [id, done])) }))
    setKept((k) => { const n = new Set(k); for (const id of ids) { if (done) n.add(id); else n.delete(id) } return n })
  }
  const setDone = async (ids: string[], done: boolean) => {
    if (ids.some((id) => ticking.current.has(id))) return
    const wasKept = new Set(ids.filter((id) => kept.has(id)))
    ids.forEach((id) => ticking.current.add(id))
    markDone(ids, done)
    let res: Awaited<ReturnType<typeof setTasksDone>> = { changed: [], eventIds: [], stamps: [] }
    const ok = await run(done ? (ids.length === 1 ? `complete the ${T.one}` : `complete the ${T.many}`) : `reopen the ${T.one}`, async () => { res = await setTasksDone(ids, done) })
    ids.forEach((id) => ticking.current.delete(id))
    if (!ok) {
      setDoneOver((o) => { const n = { ...o }; for (const id of ids) delete n[id]; return n })
      setKept((k) => { const n = new Set(k); for (const id of ids) { if (wasKept.has(id)) n.add(id); else n.delete(id) } return n })
      return
    }
    const n = res.changed.length
    if (!n) { snackbar({ message: ids.length === 1 ? (done ? `The ${T.one} is already completed` : `The ${T.one} is already open`) : `The selected ${T.many} are already completed` }); return }
    const words = (d: boolean) => (n === 1 ? `${T.One} ${d ? 'completed' : 'reopened'}` : `${countOf(n, 'todo')} ${d ? 'completed' : 'reopened'}`)
    const back = res
    snackbar({ message: words(done), actionLabel: 'Undo', onAction: () => { markDone(back.changed, !done); void run(done ? `reopen the ${T.one}` : `complete the ${T.one}`, () => undoTasksDone({ taskIds: back.changed, done, eventIds: back.eventIds, stamps: back.stamps }), words(!done)) } })
  }
  const toggleDone = (task: TaskRow) => setDone([task.id], !task.done)
  const openAssign = (task: TaskRow, anchor: HTMLElement) => setAssign((a) => (a?.el === anchor ? null : { taskId: task.id, ...assignPos(anchor) }))
  /* (T4) the add row's person_add — the members the new task will carry */
  const openAddAssign = (anchor: HTMLElement) => setAssign((a) => (a?.el === anchor ? null : { taskId: ADD, ...assignPos(anchor) }))
  /* (T11) the bulk bar's Assign: the ticked members JOIN every selected task (the listing's rule, REG-610), with Undo */
  const bulkAssign = (memberIds: string[]) => {
    const ids = [...selected]
    if (!ids.length || !memberIds.length) return
    void (async () => {
      let res: Awaited<ReturnType<typeof addTaskAssignees>> = { added: [], eventIds: [], stamps: [] }
      const ok = await run(`assign the ${T.many}`, async () => { res = await addTaskAssignees(ids, memberIds) })
      if (!ok) return
      const who = memberIds.map((id) => team.find((m) => m.id === id)?.name ?? 'A member')
      const names = who.length === 1 ? who[0]! : who.length === 2 ? `${who[0]} and ${who[1]}` : `${who.length} members`
      const tasksWord = ids.length === 1 ? `the ${T.one}` : countOf(ids.length, 'todo')
      if (!res.added.length) { snackbar({ message: `${names} ${who.length === 1 ? 'is' : 'are'} already on ${tasksWord}` }); return }
      const back = res
      setSelected(new Set())
      snackbar({ message: `${names} added to ${tasksWord}`, actionLabel: 'Undo', onAction: () => { void run('undo the assignment', () => undoTaskAssignees(back), 'Assignment undone') } })
    })()
  }
  const openTags = (task: TaskRow, anchor: HTMLElement) => setTagsFor((a) => (a?.el === anchor ? null : { taskId: task.id, ...tagsPos(anchor, tags.length) }))
  const openDue = (task: TaskRow, anchor: HTMLElement) => { dueAnchor.current = anchor; setDuePick(null); setDueFor((d) => (d?.el === anchor ? null : { taskId: task.id, el: anchor })) }
  const rowMenu = (task: TaskRow, action: TaskRowAction) => {
    if (action === 'complete') void setDone([task.id], true)
    if (action === 'rename') { if (phone || listView === 'kanban') { open(task); setFocusName((n) => n + 1) } else setRenaming(task.id) }   /* (L4) a phone renames in the task itself — the name field, selected; (To-dos round 2, D10) so does a Kanban card, which has no inline title field */
    if (action === 'template') setSaveTemplateFor([task.id])
    if (action === 'duplicate') void run(`duplicate the ${T.one}`, () => duplicateTasks([task.id]), `${T.One} duplicated`)
    if (action === 'delete') setDeleting({ ids: [task.id], all: false })
    if (action === 'send-outside') sendOutside(task)
  }
  /** Enter in a tag picker: create the tag, then tick it on the task (both entry points — the table cell and the panel, T5). */
  const createAndTag = (task: TaskRow | null, name: string) =>
    run('add the tag', async () => { const id = await createTag(name); if (typeof id !== 'string') return id; return task ? setTaskTags(task.id, [...task.tags.map((g) => g.id), id]) : undefined }, undefined, REFRESH)   // (the bug-hunt 2026-11-21, R1-12 · R1-13) a refusal says its rule
  const selectedIds = [...selected]
  const assignTask = assign ? tasks.find((t) => t.id === assign.taskId) : null
  const tagsTask = tagsFor ? tasks.find((t) => t.id === tagsFor.taskId) : null
  const dueTask = dueFor ? tasks.find((t) => t.id === dueFor.taskId) : null
  const attachTask = attachFor ? tasks.find((t) => t.id === attachFor) : null
  // Bulk bar (902:26567 / frames 192 · 159): everything selected → the single "Delete All" action. "Everything" is the
  // lead's whole task list — the same `tasks` the toolbar's Delete all uses; measured against `visible` it also fired
  // inside a search or filter, where ticking the one matching row promised a project-wide delete that never happened.
  const allTasks = selectedIds.length === tasks.length
  /* (UX audit 2026-09-30, T11) Assign and Mark as completed lead the bar — the listing's bulk bar gained Assign (REG-610) */
  const bulkFirst = [
    { label: 'Assign', onClick: (e?: React.MouseEvent<HTMLButtonElement>) => { const el = e?.currentTarget; if (el) setAssign((a) => (a?.taskId === BULK ? null : { taskId: BULK, ...bulkPos(el) })) } },
    { label: 'Mark as done', onClick: () => { const ids = [...selected]; setSelected(new Set()); void setDone(ids, true) } },   /* (the calm UI build 2026-10-27, W-044) */
  ]
  /* (Leads on the move, L4 — P-10 · C-04) A phone's bar is three: Mark done · Assign · More… (the rest in a sheet — Save as Template · Duplicate ·
     Delete), so nothing runs off the screen; the desk and a tablet keep the row of five. */
  const [bulkMore, setBulkMore] = useState(false)
  const bulkMoreAnchor = useRef<HTMLElement | null>(null)
  const bulkPhone = [
    { label: 'Mark as done', onClick: () => { const ids = [...selected]; setSelected(new Set()); void setDone(ids, true) } },
    bulkFirst[0]!,
    { label: 'More…', onClick: (e?: React.MouseEvent<HTMLButtonElement>) => { bulkMoreAnchor.current = e?.currentTarget ?? null; setBulkMore(true) } },
  ]
  const bulkActions = phone ? bulkPhone : allTasks
    ? [...bulkFirst, { label: 'Delete all', tone: 'danger' as const, onClick: () => setDeleting({ ids: selectedIds, all: allTasks }) }]   /* (the calm UI build 2026-10-27, T-13 · 1-42) also the rail page's way to delete every task */
    : [...bulkFirst,
        { label: 'Save as template', onClick: () => setSaveTemplateFor(selectedIds) },
        // The noun follows the count, as the attach snackbar below already does — one ticked row read "1 tasks duplicated".
        { label: 'Duplicate', onClick: () => { setSelected(new Set()); void run(`duplicate the ${T.many}`, () => duplicateTasks(selectedIds), `${countOf(selectedIds.length, 'todo')} duplicated`) } },
        { label: 'Delete', tone: 'danger' as const, onClick: () => setDeleting({ ids: selectedIds, all: false }) },
      ]

  const menuAction = (action: TasksMenuAction) => {
    if (action === 'saveAll') setSaveTemplateFor(tasks.map((t) => t.id))
    if (action === 'manage') manageTemplates()
    if (action === 'export') setExportOpen(true)
    if (action === 'deleteAll') setDeleting({ ids: tasks.map((t) => t.id), all: true })
  }
  /* (To-dos round 2, D10) The Kanban's drops. Due date: Today sets today at the card's own time (10:00 with none) with "Due today · Undo";
     Next 7 days and Later open the house date picker beside the card; never onto Overdue (nor Done). Client: no drag. Milestone (a project's):
     the card moves into that milestone, with Undo. */
  const canDrop: TasksBoardProps['canDrop'] = boardBy === 'client' ? undefined : (t, to) => {
    if (t.done) return false
    const from = taskGroupKey(t, boardBy, now)
    if (to.key === from) return false
    return boardBy === 'due' ? to.key === 'today' || to.key === 'week' || to.key === 'later' : to.key !== 'done'
  }
  const onMove: TasksBoardProps['onMove'] = (t, to, anchor) => {
    if (boardBy === 'due') {
      if (to.key === 'today') {
        const was = t.dueAt
        void run('set the due date', () => updateTask(t.id, { dueAt: todayAtSameTime(t.dueAt, Date.now()) }), {
          message: 'Due today', key: `task-due-${t.id}`, actionLabel: 'Undo',
          onAction: () => { void run('put the due date back', () => updateTask(t.id, { dueAt: was }), 'Undone') },
        })
      } else { dueAnchor.current = anchor; setDuePick(null); setDueFor({ taskId: t.id, el: anchor }) }
      return
    }
    if (boardBy === 'milestone') {
      const was = t.milestoneId ?? null
      const id = to.key === 'none' ? null : to.key
      void run(id ? `put the ${T.one} in the milestone` : `take the ${T.one} out of its milestone`, () => setTaskMilestone(t.id, id), {
        message: id ? `Moved into ${milestones.find((m) => m.id === id)?.title ?? 'the milestone'}` : 'Taken out of its milestone', actionLabel: 'Undo',
        onAction: () => { void run('undo the move', () => setTaskMilestone(t.id, was), 'Undone', REFRESH) },
      }, REFRESH)
    }
  }
  /* (D3 · D7) Grouped by client, the For column steps aside — the heads name the client and its record; grouped by milestone, the Milestone
     column does the same (the heads name it). A member's saved order is kept: a drag puts the resting column back where it stood. */
  const forRests = shownGroup === 'client'
  const resting = shownGroup === 'client' ? 'lead' : shownGroup === 'milestone' ? 'milestone' : null
  const tableColumns = resting ? columnPrefs.columns.filter((c) => c.key !== resting) : columnPrefs.columns
  const restAt = resting ? columnPrefs.columns.findIndex((c) => c.key === resting) : -1
  const reorderColumns = (keys: string[]) => columnPrefs.reorder(resting && restAt >= 0 ? [...keys.slice(0, restAt), resting, ...keys.slice(restAt)] : keys)
  /* (D7) the row whose picker is open keeps its tools shown */
  const picking = assign?.taskId ?? tagsFor?.taskId ?? dueFor?.taskId ?? null
  /* (D4) the add row stands under its group's head while that group is on screen; else at the top */
  const addAt = addPreset && listGroups.some((g) => g.group.key === addPreset.at) ? addPreset.at : null
  /* (D6) The due chips step aside while the list is grouped by due date — the heads carry their counts — unless one is on (Unassigned, kept
     from another grouping), so it can be let go (REG-5659: a `?due=` landing no longer stands there); grouped by client or not grouped they are
     back as before */
  const chipsAside = shownGroup === 'due'
  /* (D3) "Grouped by …" — the toolbar's pill, and on a phone the ⋮'s Group by (the phone pass 2026-11-29, REG-7264): one control, two places */
  const groupCtl = { value: shownGroup, choices: listView === 'kanban' ? choices.filter((c) => c !== 'none') : choices, onChange: setGroup }
  return (
    <UsualTodosProvider value={usualOffer}>
    {/* (REG-735) with no task yet the header's Add Task steps back too — the empty card carries both ways in */}
    {/* (the restore 2026-10-31, R-97) the rail page's ⋮ keeps Delete all again, as the lead tab's (the calm UI build, 1-42, had dropped it there) —
        select all + the bulk bar's Delete all stays the second way */}
    {header ? header({ add: tasks.length === 0 && !adding ? null : <AddTaskButton header onAdd={(kind) => (kind === 'new' ? startAdd() : setChooseTemplate(true))} />, more: <TasksMoreButton onMenu={menuAction} templates={mayManageTemplates} group={tasks.length === 0 && !adding ? undefined : groupCtl} /> }) : null}
    <div className={styles.tab} data-open={openId ? '' : undefined} data-studio={studio || undefined}>
      {notice}
      <TasksToolbar onColumns={phone || listView === 'kanban' ? undefined : () => setColumnsOpen(true)}   /* (D2) the Kanban has no columns to set */
        scope={studio ? { value: scope, onChange: (v) => { setScope(v); setTodo(null) }, count: openCount, default: defaultScope, whole: { value: whole, default: wholeDefault, onChange: (w) => { setScope('all'); setWholeChosen(w); setTodo(null) } } } : undefined}
        /* (Dane's review 2026-12-04, for Vicky) the strip's Overdue · Today · Upcoming · Unassigned pills are gone from the rail page: Grouped by
           Due date heads Overdue and Today, Unassigned is the scope pill's row again; a pill still shows only to let go of a narrowing kept from
           before (`activeTodo`) */
        todos={studio ? (Object.keys(TODO_TEST) as Todo[]).filter((k) => activeTodo === k && todoHeld[k] > 0 && chipShown(k, scope) && (!chipsAside || activeTodo === k)).map((k) => ({
          key: k, label: `${TODO_LABEL[k]} · ${todoCounts[k]}`, short: String(todoCounts[k]), icon: TODO_ICON[k], selected: activeTodo === k, onClick: () => setTodo((t) => (t === k ? null : k)),
        })) : undefined}
        searchPlaceholder={studio ? `Search ${T.many}` : undefined}   /* (D6) the Leads listing's short placeholder; the box still matches every word the row shows (REG-274) */
        query={query} onQuery={setQuery}
        onAdd={(kind) => (kind === 'new' ? startAdd() : setChooseTemplate(true))}
        onFilter={() => setFiltersOpen(true)} filterCount={filterCount}
        onMenu={menuAction} inHeader={!!header} bare={tasks.length === 0 && !adding} templates={mayManageTemplates}
        views={views}
        source={sourceInBar ? { value: source, onChange: (v) => { setBarSource(v); setTodo(null) } } : undefined}   /* (the studio knobs 2026-11-27 — call 10) the standard: in the bar, as at the handoff */
        group={groupCtl}   /* (D3) */
        view={kanbanOffered ? { value: listView, onChange: setView } : undefined}   /* (D2) */
      />
      {tasks.length === 0 && !adding ? (
        /* No tasks yet → the sibling tabs' empty card (T9); the inline add row takes over as soon as one starts. */
        <TasksEmpty onCreate={startAdd} onTemplate={() => setChooseTemplate(true)} quiet={!studio} />
      ) : nothingMatches && !adding ? (
        <TabSearchEmpty noun={T.many} searching={query.trim() !== ''} onClearAll={() => { setQuery(''); setFilters(EMPTY_TASK_FILTERS); setBarSource('all'); setWholeChosen('all') }} />
      ) : listView === 'kanban' ? (
        /* (To-dos round 2, D10) The Kanban: the groups as columns, the open to-dos and the ones ticked this visit as cards (board-contract.ts) */
        <TasksBoard groups={boardGroups} tasks={boardRows} now={now} unseen={unseen} kept={kept}
          showClient={studio && boardBy !== 'client'}   /* a lead's / a project's cards are all one client's */
          milestoneOf={place === 'project' ? (t) => milestones.find((m) => m.id === t.milestoneId)?.title ?? null : undefined}
          onOpen={(t) => open(t)} onToggleDone={(t) => { void toggleDone(t) }} onAssign={openAssign} onRowMenu={rowMenu}
          onAdd={addToGroup} canDrop={canDrop} onMove={onMove} />
      ) : (
        <TasksTable columns={tableColumns} rest={rest} onReorder={reorderColumns} viewerRole={signedRole ?? me.role}   /* (REG-6364) where a row's For opens */
          groups={listGroups} divider={divider} onFold={fold} onAddToGroup={addToGroup} kept={kept} picking={picking}   /* (To-dos round 2, D4 · D7 · D8) */
          addAt={addAt} addPreset={addPreset ? { due: addPreset.dueAt, milestone: addPreset.milestoneId ? milestones.find((m) => m.id === addPreset.milestoneId)?.title ?? null : null } : null}
          showFor={!forRests}
          sort={headSort} onSort={onHeadSort}   /* (pending modules S05) */
          leadPicker={studio ? { leads: data.leads ?? [], value: addLead, onChange: setAddLead } : undefined}
          milestonePicker={milestones.length ? { options: milestones, onPick: (t, id) => { void run(id ? `put the ${T.one} in the milestone` : `take the ${T.one} out of its milestone`, () => setTaskMilestone(t.id, id), id ? `Moved into ${milestones.find((m) => m.id === id)?.title ?? 'the milestone'}` : 'Taken out of its milestone', { refresh: true }) } } : undefined}
          now={now}
          selected={selected} onSelect={setSelected}
          unseen={unseen}
          descriptionMatches={descriptionOnly}   /* (REG-275) rows the search found by their description alone */
          adding={adding}
          /* Saving keeps the row open, empty and focused for the next task — entry chains until Esc / Cancel
             (user 2026-09-01, REG-257: "user can just keep adding tasks one after the other"). */
          onAddSubmit={(title) => { if (title.trim()) { const members = addMembers; const p = addPreset; let id = ''; void run(`add the ${T.one}`, async () => { id = await createTask(addLeadId, title.trim(), { assignees: members, dueAt: p?.dueAt ?? null }); if (p?.milestoneId) { const r = await setTaskMilestone(id, p.milestoneId); if ('error' in r) return r } return undefined }, `${T.One} added`, p?.milestoneId ? REFRESH : undefined).then((ok) => { if (id) addedHere(id, !p); void ok }); setAddRun((n) => n + 1) } else stopAdd() }}   /* (D4) with its group's day and milestone */
          pulse={pulse}   /* (Dane UAT 11.02) the task just added: into view, one pulse */
          addKey={addRun}
          onAddCancel={stopAdd}
          onAddClick={startAdd}
          addMembers={addMembers.map((id) => team.find((m) => m.id === id)).filter((m): m is (typeof team)[number] => !!m)}   /* (T4) the lead's members, removable */
          onAddAssign={openAddAssign}
          renaming={renaming}
          onRenameInPanel={(task) => { open(task); setFocusName((n) => n + 1) }}   /* (T6) a double-click: the panel, its Task name selected */
          onRenameSubmit={(id, title) => { setRenaming(null); if (title.trim()) void run(`rename the ${T.one}`, () => updateTask(id, { title: title.trim() }), `${T.One} updated`) }}   /* (REG-329) the inline rename confirms as the panel does (REG-326) */
          onRenameCancel={() => setRenaming(null)}
          onOpen={(task) => open(task)}   /* (UX audit 2026-09-30, T6) a title click opens the panel — it used to start a rename */
          onOpenComments={(task) => { setOpenId(task.id); setPanelView('comments') }}
          onToggleDone={(task) => { void toggleDone(task) }}
          onAssign={openAssign}
          onDue={openDue}
          onAddTags={openTags}
          onRowMenu={rowMenu}
          onEdit={(task) => open(task)}
          studio={studio}
          composer={compact ? (
            /* (Leads on the move, L4 — P-10 · C-06) a phone or a touch tablet adds a task in one docked row: the title, a due preset and who */
            <QuickAddTask now={now} focusKey={quickFocus} arrived={params.get('add') === '1'}   /* (Dane's Tasks review, merged 2026-10-28) an arrival opens a phone's New task sheet */
              startDue={addPreset?.dueAt ?? null}   /* (D4) a group head's add starts on its group's day */
              members={addMembers.map((id) => team.find((m) => m.id === id)).filter((m): m is (typeof team)[number] => !!m)}
              onAssign={openAddAssign}
              lead={studio ? <LeadPickerCell size="m" picker={{ leads: data.leads ?? [], value: addLead, onChange: setAddLead }} /> : undefined}
              onIdle={stopAdd}
              onSubmit={(title, dueAt) => { const members = addMembers; const p = addPreset; let id = ''; void run(`add the ${T.one}`, async () => { id = await createTask(addLeadId, title, { assignees: members, dueAt }); if (p?.milestoneId) { const r = await setTaskMilestone(id, p.milestoneId); if ('error' in r) return r } return undefined }, dueAt ? `${T.One} added · due ${displayDue(dueAt)}` : `${T.One} added`, p?.milestoneId ? REFRESH : undefined).then(() => { if (id) addedHere(id, !p) }) }} />
          ) : undefined}
        />
      )}
      {/* Always mounted: the bar animates its own exit (T8). */}
      <DetailBulkBar count={selected.size} actions={bulkActions} onClear={() => setSelected(new Set())} />
      <PortalMenu open={bulkMore && selected.size > 0} anchor={bulkMoreAnchor} onClose={() => setBulkMore(false)} role="menu" width={MENU_WIDTH.standard} sheetTitle={`${selected.size} selected`}>
        <div data-testid="tasks-bulk-more">
          {/* (the phone pass 2026-11-29 — B7 parity, REG-7275) the desk head's select-all box, a phone's way too: every to-do the list shows */}
          {selected.size < visible.length ? <DropdownItem testId="tasks-bulk-select-all" onSelect={() => { setBulkMore(false); setSelected(new Set(visible.map((t) => t.id))) }}>Select all</DropdownItem> : null}
          {allTasks ? null : <DropdownItem onSelect={() => { setBulkMore(false); setSaveTemplateFor(selectedIds) }}>Save as template</DropdownItem>}
          {allTasks ? null : <DropdownItem onSelect={() => { setBulkMore(false); setSelected(new Set()); void run(`duplicate the ${T.many}`, () => duplicateTasks(selectedIds), `${countOf(selectedIds.length, 'todo')} duplicated`) }}>Duplicate</DropdownItem>}
          <DropdownItem tone="danger" onSelect={() => { setBulkMore(false); setDeleting({ ids: selectedIds, all: allTasks }) }}>{allTasks ? 'Delete all' : 'Delete'}</DropdownItem>
        </div>
      </PortalMenu>

      {heldTask && panelView === 'task' ? (
        <TaskPanel open={openTask !== null}
          lead={studio ? (heldTask?.lead ?? null) : undefined}
          task={heldTask} team={team} tags={tags} now={now} focusName={focusName} compact={compact}
          onClose={() => setOpenId(null)}
          onComments={() => setPanelView('comments')}
          onAttach={() => setAttachFor(heldTask.id)}
          onMenu={(action) => (action === 'template' ? setSaveTemplateFor([heldTask.id]) : setDeleting({ ids: [heldTask.id], all: false }))}
          onChange={(patch) => run(`save the ${T.one}`, () => updateTask(heldTask.id, patch), { message: `${T.One} updated`, key: `task-saved-${heldTask.id}` })}   /* (REG-326) the blur-saved fields confirm, as Members do; (Dane UAT 5.05) one line for a run of picks — the day, the hour, the minute — not a stack */
          onAssign={(anchor) => openAssign(heldTask, anchor)}
          onTags={(tagIds) => { void run('update the tags', () => setTaskTags(heldTask.id, tagIds), 'Tags updated') }}
          onCreateTag={(name) => { void createAndTag(heldTask, name) }}
          onManageTags={() => setManageTags(true)}
          onToggleDone={() => { void toggleDone(heldTask) }}
          milestones={milestones.length ? { options: milestones, onPick: (id) => { void run(id ? `put the ${T.one} in the milestone` : `take the ${T.one} out of its milestone`, () => setTaskMilestone(heldTask.id, id), id ? `Moved into ${milestones.find((m) => m.id === id)?.title ?? 'the milestone'}` : 'Taken out of its milestone', { refresh: true }) } } : undefined}   /* (fix-A, A-17) */
          outside={{ onAdd: () => setOutsideFor(heldTask.id), onEdit: () => setOutsideFor(heldTask.id), onSend: () => sendOutside(heldTask), onRemove: () => { void saveOutside(heldTask, null) } }}   /* (gaps build, package C — M-03) */
          onDetach={(fileId) => { void run('remove the file', () => detachFile(heldTask.id, fileId), 'File removed') }}
        />
      ) : null}
      {heldTask && panelView === 'comments' ? (
        <CommentsPanel open={openTask !== null}
          task={heldTask} me={me} now={now}
          onBack={() => setPanelView('task')}
          onClose={() => setOpenId(null)}
          onAdd={(body) => { void run('post the comment', () => addComment(heldTask.id, body)) }}
          onEdit={(id, body) => { void run('save the comment', () => editComment(id, body)) }}
          onDelete={setDeletingComment}
        />
      ) : null}
      <ConfirmDialog
        open={!!deletingComment} title="Delete comment" confirmLabel="Yes" cancelLabel="No"
        message="Are you sure you want to delete this comment? This action cannot be undone."
        onCancel={() => setDeletingComment(null)}
        onConfirm={() => { const id = deletingComment; setDeletingComment(null); if (id) void run('delete the comment', () => deleteComment(id), 'Comment deleted') }}
      />

      {/* Fixed popovers sit at the z-scale's 70; while the panel (Drawer, 100) is open they are raised above it — a popover
          opened from the panel's person_add, or from a table cell beside it, must never paint under the panel (T1). */}
      <div className={styles.popovers} data-raised={openId ? '' : undefined}>
        <AssignPopover
          open={!!assign}
          team={team}
          value={assign?.taskId === ADD ? addMembers : assign?.taskId === BULK ? [] : assignTask?.assignees.map((m) => m.id) ?? []}
          anchor={assign?.el}
          onClose={() => setAssign(null)}
          onApply={(memberIds) => {
            const a = assign; const t = assignTask; setAssign(null)
            if (a?.taskId === ADD) { setAddMembers(memberIds); return }   // (T4) the new task's members — nothing is written until it is saved
            if (a?.taskId === BULK) { bulkAssign(memberIds); return }   // (T11)
            if (t) void run('update the members', () => setTaskAssignees(t.id, memberIds), MEMBERS_SAVED)
          }}
          position={assign}
        />
        <TagPicker
          open={!!tagsFor}
          tags={tags}
          value={tagsTask?.tags.map((g) => g.id) ?? []}
          onChange={(ids) => { const t = tagsTask; if (t) void run('update the tags', () => setTaskTags(t.id, ids), 'Tags updated') }}
          onCreate={(name) => { void createAndTag(tagsTask ?? null, name) }}
          onManage={() => { setTagsFor(null); setManageTags(true) }}
          onClose={() => setTagsFor(null)}
          anchor={tagsFor?.el ?? null}
          position={tagsFor}
        />
      </div>
      {/* (Dane UAT 5.05) With the time row (REG-119's picker, as Set a follow-up and the panel's field): a picked day keeps the task's time,
          the row below changes it, Done closes. Each pick saves at once; a refused one puts the picker back on the saved due. */}
      <DatePicker
        open={!!dueFor}
        anchorRef={dueAnchor}
        anchorKey={dueFor?.taskId ?? ''}
        value={(duePick && duePick.taskId === dueTask?.id ? duePick.date : dueTask?.dueAt) ?? null}
        today={new Date(now)}
        label="Due date"
        withTime
        onSelect={(date) => {
          const t = dueTask; if (!t) return
          setDuePick({ taskId: t.id, date })
          void run('set the due date', () => updateTask(t.id, { dueAt: date }), { message: 'Due date updated', key: `task-due-${t.id}` })
            .then((ok) => { if (!ok) setDuePick((p) => (p && p.date === date ? null : p)) })
        }}
        onClose={closeDue}
      />
      <ManageTagsDialog
        open={manageTags} tags={tags}
        onClose={() => setManageTags(false)}
        onRename={(id, name) => { void run('rename the tag', () => renameTag(id, name), undefined, REFRESH) }}
        onDelete={setDeletingTag}
        onCreate={(name) => { void run('add the tag', () => createTag(name), undefined, REFRESH) }}
      />
      <ConfirmDialog
        open={!!deletingTag} title="Delete tag" confirmLabel="Yes" cancelLabel="No"
        message={`Are you sure you want to delete this tag? It will be removed from every ${T.one}. This action cannot be undone.`}
        onCancel={() => setDeletingTag(null)}
        onConfirm={() => { const id = deletingTag; setDeletingTag(null); if (id) void run('delete the tag', () => deleteTag(id), 'Tag deleted', REFRESH) }}
      />
      <AttachFilesModal
        open={!!attachTask}
        files={studio ? files.filter((f) => !!attachTask?.leadId && f.leadId === attachTask.leadId) : files}   /* (REG-466) on the rail page, the task's own lead's library; a studio task has none */
        attached={attachTask?.attachments.map((f) => f.id) ?? []}
        onClose={() => setAttachFor(null)}
        onAttach={(fileIds) => { const t = attachTask; setAttachFor(null); if (t) void run('attach the files', () => attachFiles(t.id, fileIds), `${fileIds.length === 1 ? '1 file' : `${fileIds.length} files`} attached`) }}
        /* (UX audit 2026-09-30, T1) the picked photo goes through the Files tab's own upload (REG-684) and comes back as the real file, ticked —
           it was REG-149's stand-in with a local id, which Attach then refused. A studio task has no lead's Files to hold it: the row says so. */
        onUploadPicked={(file) => (file ? uploadPicked(attachTask?.leadId ?? leadId, file).then((r) => { if (r && 'error' in r) fail(`upload ${file.name}`, r.error); return r }, (e: unknown) => { fail(`upload ${file.name}`); throw e }) : undefined)}
      />
      <ColumnSettingsDrawer open={columnsOpen} onClose={() => setColumnsOpen(false)} pinning={{ max: 3 }} columns={columnPrefs.all} onSave={columnPrefs.save} onReset={columnPrefs.reset} />
      <TasksFiltersModal
        leads={studio ? [...(data.leads ?? []), ...(data.projectLeads ?? [])] : undefined}   /* (fix-G, G-15) direct projects too, by name */
        projects={studio ? (data as { projects?: { id: string; number: string; name: string }[] }).projects : undefined}   /* (fix-A, A-20) */
        milestones={milestones.length ? milestones : undefined}
        outside={outsidePeople}   /* (gaps build, package C — M-03) the outside people beside the members */
        open={filtersOpen} team={team} tags={tags} value={filters} now={now}
        onApply={applyFilters}   /* (REG-464) live — the modal closes on Done · (pending modules S05) an order picked here lets the head's go */
        headSort={headSort ? TASK_HEAD_LABEL[headSort.key] : null} onClearHead={() => setHeadSort(null)}
        onClose={() => setFiltersOpen(false)}
        sources={sources && !sourceInBar}   /* (To-dos round 2, D6) Lead or project — for a role that opens projects (S43E W6-02); (the studio knobs 2026-11-27) only where the studio keeps it in Filters */
      />
      <ChooseTemplateDialog
        open={chooseTemplate} templates={templates} folders={data.templateFolders}
        onSelect={(id) => { setChooseTemplate(false); usualOffer.applyTemplate(id) }}   /* (the to-do consistency round 2026-11-20 — D1) the offer's apply: its snackbar and one Undo */
        onManage={mayManageTemplates ? () => { setChooseTemplate(false); manageTemplates() } : undefined}   /* (REG-6365) only where it opens */
        onClose={() => setChooseTemplate(false)}
      />
      {/* (the bug-hunt 2026-11-21, R1-6 — FX1's question 2) Existing template lists only the templates this member may change — their own, or every
          one for an Owner or an Admin (the template's rule, `templateChangeBlock`); the server refuses the rest in the template's words */}
      <SaveTemplateDialog
        open={!!saveTemplateFor} templates={templates.filter((t) => templateChangeBlock({ id: me.id, role: signedRole ?? me.role }, t.createdBy) === null)}
        onSave={(input) => { const ids = saveTemplateFor ?? []; setSaveTemplateFor(null); void run('save the template', () => saveTemplate({ taskIds: ids, ...input }), 'Template saved', REFRESH) }}
        onClose={() => setSaveTemplateFor(null)}
      />
      <DeleteTasksDialog
        open={!!deleting} all={!!deleting?.all} count={deleting?.ids.length ?? 1}
        onNo={() => setDeleting(null)}
        onYes={() => { const d = deleting; setDeleting(null); if (!d) return; setSelected(new Set()); if (d.ids.includes(openId ?? '')) setOpenId(null); void run('delete', () => deleteTasks(d.ids), d.ids.length === 1 ? `${T.One} deleted` : `${countOf(d.ids.length, 'todo')} deleted`) }}
      />
      <OutsideDialog open={!!outsideTask} value={outsideTask ? outsideOf(outsideTask) : null} recent={recent} nested={!!openId}
                     onClose={() => setOutsideFor(null)} onSave={(v) => (outsideTask ? saveOutside(outsideTask, v) : Promise.resolve(null))}
                     onRemove={outsideTask && outsideOf(outsideTask) ? () => { const t = outsideTask; void saveOutside(t, null) } : undefined} />
      <ExportDialog
        open={exportOpen} now={now} title={`Export ${T.many}`}
        download={(format) => downloadTasks(tasks, format, new Date(now))}
        onClose={() => setExportOpen(false)}
        onDone={(name, format) => snackbar({ message: `Exported ${countOf(tasks.length, 'todo')} as ${format} · ${name}` })}
      />
    </div>
    </UsualTodosProvider>
  )
}
