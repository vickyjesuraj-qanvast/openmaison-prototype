'use client'

import { parked } from '@/components/leads/lead-card-words'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { PortalMenu } from '@/components/om/portal-menu'
import { highlightMatch, highlightPhone } from '@/components/leads/highlight'
import { Button, Checkbox, Tag } from '@/components/ds'
import { useColumnDrag } from '@/components/om/column-drag'
import { ColumnResizer, useColumnWidths } from '@/components/om/column-resize'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { Avatar } from '@/components/om/avatar'
import { displayDateNear, displayDayNear, displayDue, displayTime, dueDistance, isOverdue, money, phoneLocal, studioYear, wallOf } from '@/lib/format'
import { dueChip, pastDay, pastWhen } from '@/components/leads/tasks/task-card-words'   // (the calm Leads listing 2026-11-21, L7) the dates as people say them
import type { LeadRow } from '@/lib/leads/queries'
import { BLANK, daysInStage, stageAge, stageSinceText } from '@/lib/leads/row-text'
import { canReturnLead, projectHoldsDelete } from '@/lib/leads/stage-policy'
import { INACTIVE_STAGES, channelLabel, stageLabel } from '@/lib/leads/enums'
import { TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import { stageColumnWidth, stageGive } from '@/lib/leads/stage-chip'   // (Vicky's fixes 2026-11-26, F3) the Stage column holds the studio's longest stage
import { useJourney } from '@/components/leads/journey-context'
import { StageChip } from './stage-chip'
import styles from './table.module.css'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import type { ListDivider } from '@/lib/listing-divider'   // (round 9 2026-11-24 — lane PL, P17)
import { sourceWords } from '@/lib/studios/partner-words'   // (round 18 lane F, REG-7980) the source in a non-partner studio's words
import { useScrollEdgesRef } from '@/components/om/scroll-edges'   // (round 19, F-1) the one edges hook

export type ColumnKey =
  | 'name' | 'stage' | 'inStage' | 'tasks' | 'assignees' | 'source' | 'budget' | 'propertyType' | 'created' | 'address' | 'lastContact' | 'district' | 'nextFollowUp'

export type ColumnConfig = { key: ColumnKey; label: string; visible: boolean; pinned: boolean }

/** (the simplify pass 2026-11-02 — REG-4580, his pick on the simplify proposal, Q2 "i agree with your recommendations") The desk's first sight
 *  is six columns — Lead name · Stage · Tasks · Members · Last contact · Budget (S$) — so the list fits a 1440 screen with no sideways scroll (WIDTHS)
 *  (Urban Home's L-1 "I see so many things. Please simplify."). Last contact comes on: it answers what a list of leads is opened for — who
 *  needs a call. Source, Property type and Created go off by default and wait in Column settings right after Budget, in their old order; In
 *  stage, Address, District and Next follow-up stay off. This order IS Column settings' order for a new browser. A browser that saved its
 *  own set (`om.columns.leads`) keeps it: lib/column-prefs.ts `mergeColumnPrefs` reads the stored order and visibility first. Was the mock's
 *  eight (779:19690, kept on purpose by REG-600): Lead name · Stage · Tasks · Members · Source · Budget · Property type · Created. */
export const DEFAULT_COLUMNS: ColumnConfig[] = [
  { key: 'name', label: 'Lead name', visible: true, pinned: true },   /* (the calm UI build 2026-10-27 — W-538) sentence case, as In stage · Last contact */
  { key: 'stage', label: 'Stage', visible: true, pinned: false },
  { key: 'tasks', get label() { return wordsFor('todo').Many }, visible: true, pinned: false },   /* (Call it…, REG-5469) read when the label is */
  { key: 'assignees', label: 'Members', visible: true, pinned: false },   /* REG-290: the key stays `assignees` (data), the label is Members */
  { key: 'lastContact', label: 'Last contact', visible: true, pinned: false },   /* (REG-600) the latest contact log — (the simplify pass, REG-4580) on by default */
  { key: 'budget', label: 'Budget (S$)', visible: true, pinned: false },
  { key: 'source', label: 'Source', visible: false, pinned: false },   /* (the simplify pass, REG-4580) off by default, one tick away */
  { key: 'propertyType', label: 'Property type', visible: false, pinned: false },   /* (the simplify pass, REG-4580) off by default */
  { key: 'created', label: 'Created', visible: false, pinned: false },   /* (the simplify pass, REG-4580) off by default */
  { key: 'inStage', label: 'In stage', visible: false, pinned: false },   /* (UX audit L3) how long in the stage — "5d in Met", off until switched on */
  { key: 'address', label: 'Address', visible: false, pinned: false },
  { key: 'district', label: 'District', visible: false, pinned: false },   /* (REG-607) 1.0's Area / District, off until switched on */
  { key: 'nextFollowUp', label: 'Next follow-up', visible: false, pinned: false },   /* (REG-608) the earliest dated open task, off until switched on */
]

/** (Leads on the move, L3 — P-06 · A-12, his marks 2026-10-23) A touch tablet's first screen: Name · Stage · Last contact · Next follow-up ·
 *  Members — who to call and when — the rest one switch away in Column settings, remembered for the tablet apart (`om.columns.leads.tablet`). */
/** (held calls 2026-10-24, K-12) A touch tablet's day and time in a narrow cell — "Mon 19 Oct · 10:00 AM", the year only when it is not this
    one (the phone's short day, `dayLabel`'s) — so Next follow-up stands whole beside the frozen Edit · ⋮ at 1024 (Last contact's own short form already fits). */
const TABLET_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const TABLET_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function tabletWhen(d: Date, now: number): string {
  const w = wallOf(d)   // (Vicky's fixes 2026-11-26 — one clock) the day and the time on the studio's clock
  const year = w.year === studioYear(now) ? '' : ` ’${String(w.year).slice(2)}`
  return `${TABLET_DAYS[w.weekday]} ${w.day} ${TABLET_MONTHS[w.month]}${year} · ${displayTime(d)}`
}
/* (the sales demo 2026-12-01, A1-17 — Vicky: "build all the pending items as recommended") Members rests on a touch tablet's first screen: the four stand
   whole beside the frozen Edit · ⋮ at 768 and no head is cut by the screen's edge; one tick in Column settings brings Members back, a saved set wins. */
const TABLET_SET: readonly ColumnKey[] = ['name', 'stage', 'lastContact', 'nextFollowUp']
/* (the simplify pass 2026-11-02 — REG-4580) The tablet's hidden columns keep the order Column settings listed them in before the desk's set was
   re-ordered: the desk's change is the desk's alone (brief: a touch tablet's set unchanged). */
const TABLET_REST: readonly ColumnKey[] = ['assignees', 'inStage', 'tasks', 'source', 'budget', 'propertyType', 'created', 'address', 'district']
const columnOf = (k: ColumnKey) => DEFAULT_COLUMNS.find((c) => c.key === k)!
const tabletColumnsOf = (shown: readonly ColumnKey[]): ColumnConfig[] => [
  ...TABLET_SET.map((k) => ({ ...columnOf(k), get label() { return columnOf(k).label }, visible: shown.includes(k) })),   // (Call it…, REG-5469) the label read when shown
  ...TABLET_REST.map((k) => ({ ...columnOf(k), get label() { return columnOf(k).label }, visible: false })),
]
export const TABLET_COLUMNS: ColumnConfig[] = tabletColumnsOf(TABLET_SET)
/* (the sales demo 2026-12-03, lane T — Vicky: "all as recommended" on round 17's Needs Vicky 1) A touch tablet held UPRIGHT (the window up to
   820 wide: 768 and an iPad Air's 820) rests Next follow-up too: its four (627) and the frozen Edit · ⋮ (120) ran 747 on a 643 frame and cut the
   fourth head, so Name · Stage · Last contact (581) stand whole. The 1024 held sideways keeps all four. Read on the client the way a
   `deskHiddenBelow` is (`useMediaQuery`: the server and a wide window draw the sideways set), a saved tablet set still wins, and one tick in Column
   settings brings Next follow-up back. The tablet ghost rests the same head by CSS (components/shell/skeleton.module.css `.upRest`). */
export const TABLET_UPRIGHT = '(hover: none) and (max-width: 820px)'
export const TABLET_COLUMNS_UPRIGHT: ColumnConfig[] = tabletColumnsOf(TABLET_SET.filter((k) => k !== 'nextFollowUp'))

/* (the simplify pass 2026-11-02 — REG-4580) Last contact 200 → 192: the desk's six (1197) and the actions band (116) are 1313 — inside the 1314 the
   table has at 1440 with the rail folded, so nothing scrolls sideways. 152 inside still holds the widest day and time whole ("30 May ’30・10:40 AM"
   is 151); the channel · outcome line under it cuts with its ellipsis as before ("WhatsApp · Callback requ…" was cut at 160 already). */
/* (the calm Leads listing 2026-11-21, L7) Last contact 192 → 200, To-dos 321 → 313: the day and time now read as people say them, and this year's widest
   ("Wed 30 May · 10:45 AM", 157.4 at 14px) needs 158 inside — 152 cut "Mon 28 Sep · 10:45 AM" (154). The eight come from To-dos, whose box rests
   borderless now (table.module.css .taskBox, its floor 281 → 273), so the six still end inside 1313 and nothing scrolls sideways at 1440. A moment
   from another year ("Wed 30 May ’26 · 10:45 AM", 182) still cuts at 1440; its full words come up on hover (the house Tooltip's `whenCut`).
   (the calm Leads follow-ups 2026-11-21, lane L's question 4) …it drops its weekday now ("30 May ’26 · 10:45 AM", `pastWhen`), so it stands whole. */
const WIDTHS: Record<ColumnKey, number> = {
  name: 240, stage: 146, inStage: 180, tasks: 313, assignees: 160,
  source: 132, budget: 138, propertyType: 158, created: 124, address: 240, lastContact: 200, district: 120, nextFollowUp: 264,   /* (Dane UAT 5.13) the widest "Wed, 28 May ’26 · 10:00 PM" uncut — was 200; (Overdue again 2026-11-25, REG-6511) 240 → 264: the widest of this year's "Wed 30 May · 10:00 AM · overdue" (223.6 at 14px) stands whole inside (the column is off by default, so the six still fit 1440) */
}   /* (the calm Leads follow-ups 2026-11-21) Created 115 → 124: its widest day at a desk, "Wed 30 May" (83.3), stands whole — "30 May ’26" took 70 */
/* (REG-468, sort audit 2026-09-16: "Remove the 17") A glyph only where ordering answers a question: names, stage, budget, dates.
   Members (several per cell), Source and Property Type (categories the filter serves) lost theirs. */
const SORTABLE: Record<ColumnKey, boolean> = {
  name: true, stage: true, inStage: true, tasks: false, assignees: false,
  source: false, budget: true, propertyType: false, created: true, address: false, lastContact: true, district: false, nextFollowUp: true,
}

type Sort = { key: ColumnKey; dir: 'asc' | 'desc' } | null
/** (parity P-18) The head sort, held by the listing so its address can keep it (lib/leads/listing-url.ts). */
export type LeadSort = Sort
/** (parity P-18) Does this head sort? — what the address's `col` is read against. */
export const isSortableColumn = (k: string): k is ColumnKey => Object.prototype.hasOwnProperty.call(SORTABLE, k) && SORTABLE[k as ColumnKey]
const EMPTY_SELECTION = new Set<string>()
/** (the calm Leads listing 2026-11-21, L6) A finger has no hover: under one the person-plus keeps its purple at rest, as before (the To-dos list's rule). */
const NO_HOVER = '(hover: none)'

/** Fluid columns (user request 2026-08-27): mock width is the floor; spare container width is shared pro rata — unless the
    user dragged the column (REG-427), which fixes it at that width. */
/** (REG-733) The mouse's actions band: 16 inset + Edit 64 + 12 + kebab 36 + 12 clear − the last cell's own 24 padding. (the restore 2026-10-31 —
    R-30) the hover Edit is back in the band, so it is the pair's again: 40 → 116. */
const ACTIONS_BAND = 116

/** (Leads on the move, P-06) A touch tablet's floors — 12 inside each cell (table.module.css), so Name · Stage · Last contact stand on a 768 frame's
 *  first screen beside the frozen Edit and ⋮, and all five on a 1024 one. */
/*  (responsive audit 2026-10-23, W2-03) Members 144: two avatars, the +n box and the Assign glyph are 120 inside the cell's 12 + 12 — at 128 a lead
 *  with three members had its Assign cut ("D +1" and half the glyph). The tablet ghost's Members column says the same (components/shell/skeleton.tsx). */
/*  (held calls 2026-10-24, K-12 — his "fix all of it"; the call as decided) …and all five DO stand beside the frozen Edit · ⋮ on a 1024 held sideways
 *  (they were 56 past it, Members under the band): 8 inside each cell (table.module.css) and each of the five at its content's own width — Name
 *  to its "On hold · Till …" line, Stage to "Quote Sent ▾", Last contact to its day and time, Members to two avatars, +n and Assign — with Next
 *  follow-up taking the rest (its longest day-and-time still loses its last letters, as it did at 184; less than before). Nothing that read whole
 *  is cut. The tablet ghost's columns say the same (components/shell/skeleton.tsx). */
/*  (the simplify pass's regression 2026-11-03 — REG-4586, a bug fix) Last contact 162 → 168, Next follow-up 178 → 172: the widest day and time a
 *  contact can show ("30 May ’26・10:40 AM", 151 at 14px) had 147 inside and a demo day with "20 Aug ’26・10:45 AM" (149) cut it — the K-12 rule
 *  above says it reads whole. The six come from Next follow-up, the column that takes the rest; the five still end beside the band. */
/*  (the calm lists 2026-11-21 — F1's question 6) Last contact 168 → 174, Lead name 173 → 167: the tablet says a contact as the desk does now ("Wed 30 May ·
 *  10:45 AM", 157.4 at 14, needs 158 inside), and the six come from Lead name, whose widest line — "Till 30 May ’26" (97.5) from 40 in — keeps 21 to
 *  spare since Cut 8 dropped the hold line's weekday on a tablet. The five still end beside the band at 1024 held sideways. */
/*  (Vicky's pending calls 2026-11-25, R10-1) Stage 114 → 120, Next follow-up 172 → 166: the stage is the DS Tag now, and "QUOTE SENT" (80) with its
 *  chevron (4 · 20) needs 104 inside — 98 cut it to "QUOTE SE…"; the six come from Next follow-up, the column that takes the rest (K-12's rule). */
const TABLET_WIDTHS: Record<ColumnKey, number> = {
  name: 167, stage: 120, inStage: 150, tasks: 260, assignees: 136,
  source: 120, budget: 120, propertyType: 140, created: 108, address: 200, lastContact: 174, district: 112, nextFollowUp: 166,
}
const colStyle = (key: ColumnKey, dragged: number | undefined, widths: Record<ColumnKey, number> = WIDTHS) => (dragged ? { flex: `0 0 ${dragged}px` } : { flex: `${widths[key]} 0 ${widths[key]}px` })
/* (Vicky's fixes 2026-11-26, F3 — round 12's "your call" 4, his "fix these") A studio's own stage reads whole in its chip: the Stage column grows to
   the studio's longest stage chip and its chevron (lib/leads/stage-chip.ts, from the installed journey — the seven keep 146 / 120). At a desk the
   To-dos column gives the room back, its box's floor with it, down to 200 — so the six still fit a 1440 frame (Vicky's fixes F1) for a stage of up to
   ~22 capitals; a longer one runs the table past the frame, its band then showing as at 1280. */
const TASK_FLOOR = 273
function leadColumnWidths(own: readonly string[], tablet: boolean): { widths: Record<ColumnKey, number>; taskFloor: number } {
  const base = tablet ? TABLET_WIDTHS : WIDTHS
  const stage = stageColumnWidth(own, tablet)
  if (stage === base.stage) return { widths: base, taskFloor: TASK_FLOOR }
  const give = tablet ? 0 : stageGive(stage)
  return { widths: { ...base, stage, tasks: base.tasks - give }, taskFloor: TASK_FLOOR - give }
}

/** (REG-608) The earliest dated open task — the listing's tasks are already ordered by due date, nulls last. */
const nextDue = (row: LeadRow) => row.tasks.find((t) => t.dueAt) ?? null

/** (REG-728) The row kebab opens through the body portal, as every row menu does (components/leads/quotes/quotes-table.tsx): the
 *  table's sideways scroller can no longer clip it, and PortalMenu flips on the viewport itself — the menu-side.ts measure retired
 *  here. Each row owns its anchor, so the menu hangs from its own kebab. Items, tones and the phone sheet are the inline menu's. */
function RowMenu({ row, open, canDelete, onToggle, onClose, onDelete, onReturn, onOpenProject, onEdit }: {
  row: LeadRow; open: boolean; canDelete: boolean
  /** (round 19 · LD-18) under a finger the row keeps only this ⋮ — Edit is its first row (a mouse's hover Edit button stays beside it) */
  onEdit?: (row: LeadRow) => void
  onToggle: () => void; onClose: () => void; onDelete: (row: LeadRow) => void; onReturn: (row: LeadRow) => void
  /** (fix-E, A-09) A lead with a live project: Open project, and Delete refused in the row (Q-27). */
  onOpenProject?: (row: LeadRow) => void
}) {
  const anchor = useRef<HTMLSpanElement>(null)
  return (
    <span className={styles.menuWrap} ref={anchor}>
      <span className={styles.float}>
        <Tooltip label="More actions" disabled={open}>
          <IconButton icon="more_vert" variant="bare" label={`More actions for ${row.name}`}
                      aria-haspopup="menu" aria-expanded={open} onClick={onToggle} />   {/* (the sales demo 2026-12-01, Vicky "build all the pending items as recommended") plain at the desk too — a ⋮ is never purple; reverses REG-5481 (primary, 19 Nov), which had reversed the calm build's grey */}
        </Tooltip>
      </span>
      <PortalMenu open={open} anchor={anchor} onClose={onClose} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle={row.name}>
        {/* (the restore 2026-10-31 — R-30) the row's Edit is its own button again, beside this ⋮; the ⋮'s Edit row the calm build added went —
            (round 19 · LD-18) under a finger Edit is this menu's first row again, as the phone card's: one tool per row, not two on 24 rows */}
        {onEdit ? <DropdownItem onSelect={() => { onClose(); onEdit(row) }} testId="lead-row-edit">Edit</DropdownItem> : null}
        {row.project && onOpenProject ? <DropdownItem onSelect={() => { onClose(); onOpenProject(row) }} help={row.project.number}>Open project</DropdownItem> : null}
        {canDelete ? <DropdownItem tone="danger" disabled={!!row.project} title={row.project ? projectHoldsDelete(row.project.number) : undefined} onSelect={() => { onClose(); onDelete(row) }}>Delete</DropdownItem> : null}
        {canReturnLead(row) ? (
          /* Return Lead only for Qanvast-sourced leads (user 2026-08-29) with no return processing / approved — the overview kebab's rule (lib/leads/stage-policy.ts) */
          <DropdownItem onSelect={() => { onClose(); onReturn(row) }}>{row.returnStatus === 'rejected' ? 'Appeal the return' : 'Return to Qanvast'}</DropdownItem>   /* (pending modules S05) a rejected return is appealed */
        ) : null}
      </PortalMenu>
    </span>
  )
}

/** (the phone pass's call q13, Vicky 2026-12-01 — REG-7815, "give the desk's Stage head the journey's order") Where a stage sits for the Stage
    head's sort: the studio's journey (its own stages in place — `useJourney`, the standing rule "order stages by the journey, never by STAGES"),
    then On hold and Lost, then any stage the journey no longer holds (a removed studio stage). Was the stored name A–Z. */
const stageRank = (stage: string, journey: readonly string[]): number => {
  const i = journey.indexOf(stage)
  if (i >= 0) return i
  const parked = (INACTIVE_STAGES as readonly string[]).indexOf(stage)
  return journey.length + (parked >= 0 ? parked : INACTIVE_STAGES.length)
}

function sortValue(row: LeadRow, key: ColumnKey, journey: readonly string[]): string | number {
  switch (key) {
    case 'name': return row.name.toLowerCase()
    case 'stage': return stageRank(row.stage, journey)
    case 'assignees': return row.assignees.length
    case 'source': return row.source
    case 'budget': return row.budgetMinor
    case 'propertyType': return row.propertyType
    case 'created': return row.createdAt.getTime()
    case 'lastContact': return row.lastContact?.at.getTime() ?? 0
    case 'nextFollowUp': return nextDue(row)?.dueAt?.getTime() ?? Number.MAX_SAFE_INTEGER   /* (REG-608) undated last */
    case 'inStage': return -row.stageSince.getTime()   /* (UX audit L3) ascending = the fewest days in the stage first */
    default: return ''
  }
}

/** The rows in a head's order (ties keep the order they came in) — the table's heads, and (REG-7815) a phone's cards sorted from the ⋮'s Sort by,
    which read the same order: before, the cards took the address's sort and stayed in the list's own order. */
export function sortLeadRows<T extends LeadRow>(rows: T[], sort: LeadSort, journey: readonly string[]): T[] {
  if (!sort) return rows
  return [...rows].sort((a, b) => {
    const av = sortValue(a, sort.key, journey); const bv = sortValue(b, sort.key, journey)
    const c = av < bv ? -1 : av > bv ? 1 : 0
    return sort.dir === 'asc' ? c : -c
  })
}

export function LeadsTable({
  divider = null,
  openStageId = null,
  openTaskId = null,
  openAssignId = null,
  rows,
  columns,
  unseenIds,
  onRowSeen,
  selectable = false,
  selected = EMPTY_SELECTION,
  onToggleSelect = () => {},
  onReorder,
  onToggleSelectAll = () => {},
  onNameClick,
  onStageClick,
  onTaskClick,
  onAssignClick,
  onEditRow,
  onDeleteRow,
  onReturnRow,
  onOpenProject,
  onCopyPhone,
  now,
  query = '',
  filterSort = 'newest',
  sort: heldSort,
  onSortChange,
  canDelete = true,
  touchTablet = false,
}: {
  /** (Leads on the move, L3 — P-06 · A-12 · A-13) A touch tablet: its own floors, Edit and ⋮ frozen at the right edge of every row. */
  touchTablet?: boolean
  /** (round 9 2026-11-24 — lane PL, P17) The quiet row before the closed leads in the list's own order ("Won, on hold and lost · 31", the workspace's
      `openFirst`); drawn only while no head sorts — a head's sort orders every lead together. */
  divider?: ListDivider | null
  /** Row whose stage menu is open — its stage cell shows the 2px primary outline (780:86452). */
  openStageId?: string | null
  /** (the simplify pass 2026-11-02 — REG-4581) Row whose tasks popover is open: its "+ Add task" stays in sight while the popover hangs from it. */
  openTaskId?: string | null
  /** (the calm Leads listing 2026-11-21, L6) Row whose Assign card is open: its person-plus stays in sight while the card hangs from it. */
  openAssignId?: string | null
  rows: LeadRow[]
  columns: ColumnConfig[]
  /** A head dragged to a new place (REG-462): the visible keys in their new order. */
  onReorder?: (keys: string[]) => void
  /** Leads nobody has opened or clicked yet — they carry the primary band + bold name (user 2026-08-29). */
  unseenIds?: Set<string>
  onRowSeen?: (row: LeadRow) => void
  /** Row multi-select — off for the listing (user 2026-08-27: no bulk use case there). */
  selectable?: boolean
  selected?: Set<string>
  onToggleSelect?: (id: string) => void
  onToggleSelectAll?: () => void
  onNameClick: (row: LeadRow) => void
  onStageClick: (row: LeadRow, anchor: HTMLElement) => void
  onTaskClick: (row: LeadRow, anchor: HTMLElement) => void
  onAssignClick: (row: LeadRow, anchor: HTMLElement) => void
  onEditRow: (row: LeadRow) => void
  onDeleteRow: (row: LeadRow) => void
  onReturnRow: (row: LeadRow) => void
  /** (fix-E, A-09) The row menu's Open project, for a lead with a live project. */
  onOpenProject?: (row: LeadRow) => void
  onCopyPhone: (row: LeadRow) => void
  /** (REG-607, parity Q-41) Only Owners and Admins delete: the row menu drops the item for everyone else. */
  canDelete?: boolean
  /** Clock captured by the caller in an event handler / on mount (purity rule). */
  now: number
  /** Live search text — the matched substring is emphasised in every cell it can land in (C2, REG-275). */
  query?: string
  /** Filters modal sort — resets/sets the column sort so the two never fight. */
  filterSort?: 'newest' | 'oldest'
  /** (parity P-18, B-01) The head sort held by the caller — the listing keeps it in its address; the caller then owns the Filters sort's
      reset too. Left out, the table holds its own. */
  sort?: LeadSort
  onSortChange?: (s: LeadSort) => void
}) {
  const [ownSort, setOwnSort] = useState<Sort>(null)
  const held = onSortChange !== undefined
  const sort = held ? heldSort ?? null : ownSort
  const setSort = (next: Sort) => { if (held) onSortChange(next); else setOwnSort(next) }
  const [menuRow, setMenuRow] = useState<string | null>(null)
  const closeMenu = useCallback(() => setMenuRow(null), [])   // (REG-728) stable, so the open PortalMenu keeps its listeners across renders
  // Render-phase adjust: a Filters-modal sort change owns the column sort.
  const [seenFilterSort, setSeenFilterSort] = useState(filterSort)
  if (seenFilterSort !== filterSort) {
    setSeenFilterSort(filterSort)
    if (!held) setOwnSort(filterSort === 'oldest' ? { key: 'created', dir: 'asc' } : null)
  }

  const visible = columns.filter((c) => c.visible)
  const D = useColumnDrag(visible.map((c) => ({ key: c.key, pinned: c.pinned, locked: c.key === 'name' })), (keys) => onReorder?.(keys))   /* drag a head to reorder (REG-462) */
  const dragged = useColumnWidths('leads')   // REG-427
  const { live, stages: journey } = useJourney()   // (Vicky's fixes 2026-11-26, F3) the studio's own stages — (REG-7815) and its journey, for the Stage head's order
  const { widths, taskFloor } = useMemo(() => leadColumnWidths(live.map((st) => st.name), touchTablet), [live, touchTablet])
  const widthOf = (key: ColumnKey) => dragged[key] ?? widths[key]
  const minWidth = visible.reduce((w, c) => w + widthOf(c.key), 0)
  /* (REG-310) On a touch tablet the hover actions are an in-flow last cell (table.module.css, `hover: none`), 134 wide:
     the table's floor grows by that band so every row — and the head's spacer — has room for it, and the column scale
     below is still measured off the columns alone. Server snapshot = no band, as the mock. */
  /* (REG-733, owner 2026-09-29: "the buttons are hovering over the cell data … i like the way you have done in the quote editor > items
     table total") With a mouse the row ends on a band as wide as the hover pair needs (Edit + kebab, 16 in, 12 clear of the data), so
     at rest and scrolled to the end the pair floats over that band, never over the last column's value; nothing moves on hover. */
  const band = useMediaQuery(TOUCH_TABLET) ? 60 : ACTIONS_BAND   /* (the restore 2026-10-31 — R-30) a finger's frozen Edit + ⋮ again, 134 — (round 19 · LD-18) the ⋮ alone under a finger: 8 + 44 + 8 */
  const touch = useMediaQuery(NO_HOVER)   /* (the calm Leads listing 2026-11-21, L6) the person-plus's ink: grey with a mouse, purple under a finger */
  // Pinned columns stack from the left; only the LAST one carries the 2px divider + shadow (user rule 2026-08-27).
  const pinOffset: Partial<Record<ColumnKey, number>> = {}
  let pinAcc = 0
  for (const c of visible) if (c.pinned) { pinOffset[c.key] = pinAcc; pinAcc += widthOf(c.key) }
  const pinEdge = [...visible].reverse().find((c) => c.pinned)?.key
  /* (REG-286) ARIA grid roles: the data cells carried no role at all, so a screen reader saw a role="table" whose
     rows held generic children and dropped out of table mode entirely — no column announcements, no cell
     navigation. Every cell is built here, so the role is added here; the head spreads this same object and
     overrides it with role="columnheader" (a later JSX attribute wins over the spread). */
  const cellProps = (col: ColumnConfig, base: string | undefined) => ({
    role: 'cell',
    className: col.pinned ? `${base} ${styles.pin}` : base,
    /* (REG-614) The drag's transform rides every cell, head and body, so the whole column travels — the Items grid's rule (REG-572). */
    style: { ...(col.pinned ? { ...colStyle(col.key, dragged[col.key], widths), left: `calc(${pinOffset[col.key] ?? 0}px * var(--col-scale, 1))` } : colStyle(col.key, dragged[col.key], widths)), ...D.style(col.key) },
    'data-pin-edge': col.pinned && col.key === pinEdge ? true : undefined,
  })
  /* Fluid columns grow pro rata, so sticky offsets scale by (rendered width ÷ floor). DOM write only.
     (REG-286) Was an inline ref callback: a fresh function identity every render, so React 19 ran its cleanup and
     re-ran it on EVERY render — a ResizeObserver torn down and rebuilt per keystroke of the search box — and its
     `el.clientWidth` read landed straight after commit, forcing a synchronous layout of the whole table. The
     observer now lives in an effect keyed on the only input that can change the scale, and the width comes off the
     observer's own entry, so nothing reads layout on the commit path. */
  const tableEl = useRef<HTMLDivElement>(null)
  const edgesRef = useScrollEdgesRef({ axis: 'x' })   // (round 19, F-1) where the scroller stands sideways: the frozen name's shadow, the parked band
  useEffect(() => {
    const el = tableEl.current
    if (!el) return
    const apply = (w: number) => {
      el.style.setProperty('--col-scale', String(Math.max(1, (w - band) / minWidth)))
      /* (leads on the move, P-06) a touch tablet's frozen ⋮ casts its shadow only while more table lies to its left — (Vicky's pending calls
         2026-11-25, R10-26) and with a mouse the parked pair's band (the table core's `.band`) does the same: the scroller says whether it runs
         sideways and whether it is at its end — (round 19, F-1) through `useScrollEdgesRef` below, no handler of its own */
    }
    if (typeof ResizeObserver === 'undefined') { apply(el.clientWidth); return }
    // The first notification carries the initial size and is delivered before paint, so the scale is never a frame late.
    const ro = new ResizeObserver(([entry]) => {
      const w = entry?.contentRect.width ?? 0
      if (w > 0) apply(w)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [minWidth, band, touchTablet])
  const sorted = useMemo(() => sortLeadRows(rows, sort, journey), [rows, sort, journey])

  const cycle = (key: ColumnKey) => {
    setSort(sort?.key !== key ? { key, dir: 'asc' } : sort.dir === 'asc' ? { key, dir: 'desc' } : null)
  }
  const sortIcon = (key: ColumnKey) =>
    sort?.key === key ? (sort.dir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'

  /* (REG-275) A row now matches on everything it SHOWS (REG-274), so the hit is emphasised wherever it landed —
     a lead found by its phone, source or task title used to arrive with nothing marked and no way to see why it
     was in the list. Guarded on a non-empty query: with the box empty every cell renders the same plain string
     it always did (highlightMatch walks the whole string, and there is nothing to find). */
  const q = query.trim()
  const hit = (text: string): ReactNode => (q ? highlightMatch(text, q) : text)
  /** Phones match digits-to-digits, so they need the digit-aware pass. */
  const hitPhone = (text: string): ReactNode => (q ? highlightPhone(text, q) : text)

  const renderCell = (row: LeadRow, col: ColumnConfig) => {
    switch (col.key) {
      case 'name':
        return (
          /* (REG-349, user 2026-09-05) The whole cell opens the lead, not just the name — the phone line and the space
             beside it were dead. Its own controls (the checkbox, Copy phone number) keep their actions: their click
             bubbles here, so the guard below lets them through. */
          <div key={col.key} {...cellProps(col, `${styles.cell} ${styles.nameCell}`)}
               onClick={(e) => { if ((e.target as HTMLElement).closest('button, a, input, [role="checkbox"]')) return; onNameClick(row) }}>
            {/* Accent bar + selection checkbox are children of the pinned cell so they stay put on horizontal scroll. */}
            <span className={styles.accent} />
            {selectable ? (
              <span className={styles.selBox} data-kb-select>
                <Checkbox
                  isSelected={selected.has(row.id)}
                  onChange={() => onToggleSelect(row.id)}
                  aria-label={`Select ${row.name}`}
                />
              </span>
            ) : null}
            <span
              className={styles.name}
              data-kb-open
              role="link"
              tabIndex={0}
              onClick={() => onNameClick(row)}
              onKeyDown={(e) => e.key === 'Enter' && onNameClick(row)}
            >
              {hit(row.name)}
            </span>
            <span className={styles.phoneRow}>
              <span className={styles.phone}>
                {hitPhone(phoneLocal(row.phone))}
              </span>
              <Tooltip label="Copy phone number">
                <button type="button" className={styles.copyBtn} aria-label={`Copy ${row.name}'s phone number`}
                        onClick={() => onCopyPhone(row)}>
                  <Icon name="content_copy" size={14} weight={300} />
                </button>
              </Tooltip>
            </span>
            {/* On Hold leads say till when (user 2026-08-29) — (Dane UAT 5.13) with its day. (pending modules S05 — REG-891's open call: the phone
                line's "· On hold till: Sat, 24 Oct ’26" never fitted the column's 240 floor and read "On hold till…") Its own line under the
                phone — the Stage cell beside it says On Hold — so the day reads whole and the column keeps its floor. */}
            {row.stage === 'On Hold' && row.onHoldFollowUp ? (
              /* (Cut 8 2026-11-05 — rwd-c1, his answer A on the Cut 7 page) on a touch tablet the weekday goes — "Till 22 Nov ’26", the short date Last
                 contact already uses — so a two-digit day stays whole in the Name column; the desk keeps "Till Sun, 22 Nov ’26" */
              /* (the consistency round 2026-11-25 — R1, REG-6350) no comma after the weekday and no year this year: "Till Fri 11 Dec" (a touch tablet "Till 11 Dec") */
              <span className={styles.holdLine} data-testid="hold-line"><span className="visually-hidden">On hold </span>Till {hit(touchTablet ? displayDateNear(new Date(row.onHoldFollowUp), now) : displayDayNear(new Date(row.onHoldFollowUp), now))}</span>
            ) : null}
          </div>
        )
      case 'stage':
        // (REG-332, user 2026-09-04) The whole cell opens the stage menu, and the cell is the menu's anchor (780:86452).
        // The button inside stays for the keyboard — its click bubbles up to the cell, so nothing fires twice.
        return (
          <div key={col.key} {...cellProps(col, `${styles.cell} ${styles.stageCell}`)} data-kb="move-stage" data-open={row.id === openStageId || undefined}
               data-stage-anchor={row.id === openStageId || undefined}
               onClick={(e) => onStageClick(row, e.currentTarget)}>
            {/* (REG-329) An On Hold row names its follow-up in the DS tooltip; it used to be the browser's own title bubble. */}
            <Tooltip label={row.onHoldFollowUp ? `Next follow up: ${displayDayNear(new Date(row.onHoldFollowUp), now)}` : ''}
                     disabled={!row.onHoldFollowUp || row.id === openStageId}>
            {/* (Vicky's pending calls 2026-11-25, R10-1 — "Chips on every list"; reverses the mock's plain words, 1082:23305) the stage as the outlined
                DS Tag every list draws a state with (Projects' StageTag), in its tone (`stageTone`) and its words ("On hold", R10-6); the button, its
                chevron and the cell's press exactly as before */}
            <button type="button" className={styles.stageBtn} aria-haspopup="menu" aria-expanded={row.id === openStageId} data-testid="lead-stage-chip">
              <StageChip stage={row.stage}>{hit(stageLabel(row.stage))}</StageChip>   {/* (Vicky's fixes 2026-11-26, F3) the one stage chip; its column holds the studio's longest stage */}
              <span className={styles.chev}><Icon name="keyboard_arrow_down" size={20} /></span>
            </button>
            </Tooltip>
          </div>
        )
      case 'tasks': {
        const first = row.tasks[0]
        const overdue = !parked(row) && row.tasks.some((t) => isOverdue(t.dueAt, now))   // (REG-5740) a parked lead's follow-ups wait — no "· overdue", as the phone card (A-28)
        const extra = row.tasks.length - 1
        return (
          <div key={col.key} {...cellProps(col, styles.cell)}>
            {first ? (
              /* (the calm Leads listing 2026-11-21, L4) With a mouse the box (the mock's) draws no border or fill at rest — the title reads as a line —
                 and shows on the row under the pointer, the row holding focus and while its popover is open (table.module.css .taskBox). The red
                 "Overdue" tag became the To-dos list's word, "· overdue" in red words right after the title (the to-do consistency round's K1); the
                 grey "+n" stays at the box's end. */
              <button type="button" className={styles.taskBox} data-open={row.id === openTaskId || undefined} onClick={(e) => onTaskClick(row, e.currentTarget)}>
                <span className={styles.taskText}>{hit(first.title)}</span>
                {overdue ? <span className={styles.late} data-testid="lead-task-late">· overdue</span> : null}   {/* (Overdue again 2026-11-25, REG-6511) was "· late" */}
                {extra > 0 ? <span className={styles.taskMore}><Tag appearance="outlined">{`+${extra}`}</Tag></span> : null}
              </button>
            ) : (
              /* No mocked affordance for a task-less lead — a visible link in the
                 Assign-link pattern opens the same popover (REG-44 → REG-90). (the restore 2026-10-31 — R-31) at rest again, as before the calm
                 build's "No task" — (the simplify pass 2026-11-02 — REG-4581, partly reverses R-31 at a desk) with a mouse it shows on the row
                 under the pointer, the row holding focus and while its popover is open; out of sight at rest (opacity only: still in the page,
                 still pressed by Tab and read by a screen reader). A finger keeps it on every row (table.module.css .addTask).
                 (the calm Leads listing 2026-11-21, L5 — partly reverses REG-5478 at a desk) with a mouse the cell rests on the listing's blank
                 ("—", as Budget's) and "+ Add a to-do" takes its place on the row under the pointer, the row holding focus (a Tab onto it shows it)
                 and while its popover is open — so the cell never reads empty (his REG-5478 rule) and the same purple link no longer runs down the
                 list. The two share one place (table.module.css .addSlot), so nothing moves; a finger keeps the button on every row. */
              <span className={styles.addSlot}>
                <span className={styles.restBlank} aria-hidden data-testid="lead-task-blank">{BLANK}</span>
                {/* (the consistency round 2026-11-25 — R10, REG-6356) one name for the create: "+ New to-do" */}
                <button type="button" className={`${styles.assignLink} ${styles.addTask}`}
                        aria-label={`New ${wordsFor('todo').one} for ${row.name}`}
                        aria-haspopup="dialog" aria-expanded={row.id === openTaskId} data-open={row.id === openTaskId || undefined}
                        onClick={(e) => onTaskClick(row, e.currentTarget)}>
                  <Icon name="add" size={20} />
                  {`New ${wordsFor('todo').one}`}
                </button>
              </span>
            )}
          </div>
        )
      }
      case 'assignees':
        return (
          <div key={col.key} {...cellProps(col, styles.cell)} data-kb="assign">
            {/* (the calm UI build 2026-10-27 — audit 2-06) One look for "assign": the grey person-plus, at rest on a lead with no member (its
                only content) — (the restore 2026-10-31 — R-32) and at rest beside a lead's avatars, as before.
                (the calm Leads listing 2026-11-21, L6) With a mouse the person-plus is the To-dos list's grey box (the house IconButton's own
                secondary look — purple is the page's one action); beside a lead's avatars it shows on the row under the pointer, the row holding
                focus and while the Assign card is open; on a lead with no member it rests in sight — nobody owns it, that is the lead's state.
                Under a finger both keep their purple and stay at rest, as before. */}
            {row.assignees.length === 0 ? (
              <Tooltip label="Assign members">
                <IconButton icon="person_add" variant={touch ? 'primary' : 'secondary'} label={`Assign members to ${row.name}`} size={24}
                            onClick={(e) => onAssignClick(row, e.currentTarget)} data-testid="lead-row-assign" />
              </Tooltip>
            ) : (
              <span className={styles.memberStack}>
                {row.assignees.slice(0, 2).map((m) => (
                  <Avatar key={m.id} name={m.name} color={m.color} size={24} />
                ))}
                {row.assignees.length > 2 ? <span className={styles.plusBox}>+{row.assignees.length - 2}</span> : null}
                <Tooltip label="Assign members">
                  <IconButton
                    icon="person_add" variant={touch ? 'primary' : 'secondary'} label={`Assign members to ${row.name}`}
                    size={24} className={styles.addMember} data-testid="lead-row-assign-more"
                    onClick={(e) => onAssignClick(row, e.currentTarget)}
                  />
                </Tooltip>
              </span>
            )}
          </div>
        )
      case 'source':
        return <div key={col.key} {...cellProps(col, styles.cell)}><span className={styles.plain}>{hit(sourceWords(row.source))}</span></div>
      case 'budget':
        /* (UX audit L8) a budget nobody gave is "--", not 0 */
        return <div key={col.key} {...cellProps(col, styles.cell)}><span className={styles.plain}>{row.budgetMinor > 0 ? hit(money(row.budgetMinor)) : BLANK}</span></div>
      case 'propertyType':
        return <div key={col.key} {...cellProps(col, styles.cell)}><span className={styles.plain}>{hit(row.propertyType)}</span></div>
      case 'created':
        // The DISPLAYED date, through the column's own formatter — exactly the string search matches (REG-274).
        /* (the calm Leads follow-ups 2026-11-21, lane L's question 3) at a desk as the other dates read — "Mon 16 Nov", the year only when it isn't
           this one, then without its weekday ("30 Dec ’25", `pastDay`); the listing's search matches these words and still the old "16 Nov ’26" (workspace.tsx). A touch
           tablet keeps its form, as its Last contact does. */
        /* (the calm lists 2026-11-21 — F1's question 6, Vicky: "go with your recommendations and build them") …and on a touch tablet too: one way to
           say a day at every width that draws the table */
        return <div key={col.key} {...cellProps(col, styles.cell)}><span className={styles.plain} data-testid="lead-created-when">{hit(pastDay(row.createdAt, now))}</span></div>
      case 'address':
        return <div key={col.key} {...cellProps(col, styles.cell)}><span className={styles.plain}>{row.propertyAddress ? hit(row.propertyAddress) : BLANK}</span></div>
      case 'district':   /* (REG-607) */
        return <div key={col.key} {...cellProps(col, styles.cell)}><span className={styles.plain}>{row.area ? hit(row.area) : BLANK}</span></div>
      case 'nextFollowUp': {   /* (REG-608) the earliest dated open task — (Dane UAT 4.22) its WHEN: the day and time, then how far off; the Tasks column already names it */
        const t = nextDue(row)
        const late = !!t?.dueAt && isOverdue(t.dueAt, now)
        /* (the calm Leads listing 2026-11-21, L7) At a desk the day in the To-dos list's words (`dueChip`: "Today · 10:00 AM", "Tomorrow · 5:00 PM",
           "Wed 25 Nov · 5:00 PM", "Sun 15 Nov · 10:00 AM · overdue"), the full day and year one hover away; how far off stays under it — except where
           the first line already says it (Today · Tomorrow). A touch tablet keeps its own short day (`tabletWhen`) and both lines. */
        const chip = t?.dueAt && !touchTablet ? dueChip(t.dueAt, false, now) : null
        const distance = t?.dueAt ? dueDistance(t.dueAt, now) : ''
        const saysIt = !!chip && (distance === 'today' || distance === 'tomorrow')
        return (
          <div key={col.key} {...cellProps(col, styles.cell)}>
            {t?.dueAt ? (
              <span className={styles.twoLine}>
                {chip ? (
                  <Tooltip label={displayDue(t.dueAt)}>
                    <span className={styles.plain} style={late ? { color: 'var(--om-color-tertiary-red-default)' } : undefined} data-testid="lead-next-when">{hit(chip.text)}</span>
                  </Tooltip>
                ) : (
                  <span className={styles.plain} style={late ? { color: 'var(--om-color-tertiary-red-default)' } : undefined}>{hit(touchTablet ? tabletWhen(t.dueAt, now) : displayDue(t.dueAt))}</span>
                )}
                {saysIt ? null : <span className={styles.sub} style={late ? { color: 'var(--om-color-tertiary-red-default)' } : undefined}>{distance}</span>}
              </span>
            ) : <span className={styles.plain}>{BLANK}</span>}
          </div>
        )
      }
      case 'inStage':   /* (UX audit L3) how long the lead has sat in its stage, then since when */
        return (
          <div key={col.key} {...cellProps(col, styles.cell)} data-days={daysInStage(row, now)}>
            <span className={styles.twoLine}>
              <span className={styles.plain}>{stageAge(row, now)}</span>
              <span className={styles.sub}>{stageSinceText(row, now)}</span>
            </span>
          </div>
        )
      case 'lastContact':   /* (REG-600) the latest contact log: when, then how and what came of it */
        return (
          <div key={col.key} {...cellProps(col, styles.cell)}>
            {row.lastContact ? (
              <span className={styles.twoLine}>
                {/* (the calm Leads listing 2026-11-21, L7) at a desk as people say it — "Today · 11:30 AM", "Yesterday · 4:15 PM", "Mon 16 Nov · 11:30 AM",
                    the year only when it isn't this one (`pastWhen`). (the calm lists 2026-11-21 — F1's question 6) a touch tablet says it the same
                    way now (it kept "16 Nov ’26・11:30 AM"); its column holds the widest whole (TABLET_WIDTHS) */}
                <Tooltip label={pastWhen(row.lastContact.at, now)} whenCut>
                  <span className={styles.plain} data-testid="lead-last-when">{hit(pastWhen(row.lastContact.at, now))}</span>
                </Tooltip>
                <span className={styles.sub}>{[channelLabel(row.lastContact.channel), row.lastContact.outcome].filter(Boolean).join(' · ') || BLANK}</span>
              </span>
            ) : <span className={styles.muted}>No contact yet</span>}
          </div>
        )
    }
  }

  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id))

  return (
    <div className={styles.card}>
      <div ref={edgesRef} className={styles.scroller} data-scroll-box>
        <div ref={tableEl} className={styles.table} role="table" data-drag-root="" aria-label="Leads" data-kb-list="lead" data-selectable={selectable || undefined} data-selecting={selected.size > 0 || undefined} data-tablet={touchTablet || undefined}
             style={{ minWidth: minWidth + band, ...(taskFloor !== TASK_FLOOR ? { '--task-floor': `${taskFloor}px` } as React.CSSProperties : {}) }}>
          <div className={styles.headRow} role="row">
            {visible.map((col, i) => (
              <div
                key={col.key}
                {...cellProps(col, styles.hCell)}
                role="columnheader"
                data-col={col.key}
                {...D.head(col.key)}
                style={{ ...cellProps(col, styles.hCell).style, ...D.style(col.key) }}
              >
                {i === 0 && selectable ? (
                  <span className={styles.headSelBox} data-kb-select-all>
                    <Checkbox isSelected={allSelected} isIndeterminate={!allSelected && rows.some((r) => selected.has(r.id))} onChange={onToggleSelectAll} aria-label="Select all leads" />
                  </span>
                ) : null}
                {SORTABLE[col.key] ? (
                  <button type="button" className={styles.hSort} data-sorted={sort?.key === col.key || undefined} onClick={() => cycle(col.key)}>
                    <span className={styles.hLabel}>{col.label}</span>
                    <Icon name={sortIcon(col.key)} size={16} className={styles.sortGlyph} />
                  </button>
                ) : (
                  <span className={styles.hLabel}>{col.label}</span>
                )}
                <ColumnResizer table="leads" column={col.key} label={col.label} min={col.key === 'name' ? 160 : 72} />
              </div>
            ))}
          </div>
          {sorted.map((row, i) => (
            <Fragment key={row.id}>
            {/* (round 9 2026-11-24 — lane PL, P17) the quiet divider before the closed leads: a row of the table across it, its words held at the
                card's left edge while the rows scroll sideways (the house table core's `.divider`); no keyboard row, nothing to press */}
            {!sort && divider && divider.at === i ? (
              <div className={styles.divider} role="row" data-testid="list-divider">
                <span className={styles.dividerLabel} role="cell" aria-colspan={visible.length} data-testid="list-divider-label">{divider.label}</span>
              </div>
            ) : null}
            <div
              className={styles.row}
              role="row"
              data-kb-row data-kb-id={row.id} data-kb-href={`/leads/${row.id}`}
              data-highlight={unseenIds?.has(row.id) || undefined}
              data-selected={selected.has(row.id) || undefined}
              /* (the calm Leads listing 2026-11-21) one of the row's pickers or its menu is open — the stage menu, the to-do popover, the Assign card,
                 the ⋮ — so its tools stay in sight while the pointer is away in that picker (table.module.css, the To-dos list's `data-picking`) */
              data-picking={row.id === openStageId || row.id === openTaskId || row.id === openAssignId || menuRow === row.id || undefined}
              onPointerDownCapture={unseenIds?.has(row.id) ? () => onRowSeen?.(row) : undefined}
            >
              {visible.map((col) => (
                <Fragment key={col.key}>{renderCell(row, col)}</Fragment>
              ))}
              <span className={styles.rowActions} data-open={menuRow === row.id || undefined}>
                <span className={styles.rowActionsInner}>
                  {/* 606:75167 / REG-163: the DS primary outlined Button + the row's ⋮, as the Lead Details tables build them — (the restore
                      2026-10-31 — R-30) the hover Edit is back; it carries the handle the calm build's ⋮ row had (`lead-row-edit`) */}
                  {touchTablet ? null : (
                  <span className={styles.float}>
                    <Button variant="primary" appearance="outlined" onPress={() => onEditRow(row)} data-testid="lead-row-edit">Edit</Button>
                  </span>
                  )}
                  <RowMenu row={row} open={menuRow === row.id} canDelete={canDelete} onEdit={touchTablet ? onEditRow : undefined}
                           onToggle={() => setMenuRow((m) => (m === row.id ? null : row.id))} onClose={closeMenu}
                           onDelete={onDeleteRow} onReturn={onReturnRow} onOpenProject={onOpenProject} />
                </span>
              </span>
            </div>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  )
}
