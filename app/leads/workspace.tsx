'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AutoHideChrome } from '@/components/shell/auto-hide-chrome'
import { rememberView, useStoredView, type ListingView } from '@/lib/leads/view-pref'
import { copyText } from '@/lib/clipboard'
import { useRouter, useSearchParams } from 'next/navigation'
import { GHOST_MIN_MS, PageReveal } from '@/components/shell/page-reveal'
import { ListingGhost } from '@/components/leads/listing-ghost'
import { GhostShape, useRememberShape } from '@/lib/ghost-shape'
import { REFUSED_KEY, Tooltip } from '@/components/om/tooltip'
import { STAGE_MOVE_KEY } from '@/components/leads/move-stage/screen-context'   // (Leads on the move, B-15)
import { PageHeader } from '@/components/shell/page-header'
import { approvalTone } from '@/components/om/approval-mark'   // (Dane's review 2026-12-04) To review's tone, as To-dos' Approvals
import { useOpens } from '@/components/shell/access-gate'   // (One Settings 2026-11-27, REG-7150) the ⋮'s Lead settings only where it opens (REG-6382)
import { QUIET, useSnackbar, useSnackbarDismiss } from '@/components/om/snackbar'
import { IconButton } from '@/components/om/icon-button'
import { Icon } from '@/components/om/icon'
import { Button } from '@/components/ds'
import { LeadsToolbar } from '@/components/leads/toolbar'
import { LeadsTable, DEFAULT_COLUMNS, TABLET_COLUMNS, TABLET_COLUMNS_UPRIGHT, TABLET_UPRIGHT, isSortableColumn, sortLeadRows, type ColumnConfig, type LeadSort } from '@/components/leads/table'
import { readListing, writeListing } from '@/lib/leads/listing-url'
import { usePropertyTypes } from '@/components/leads/property-types-context'   // (UAT round 2026-11-02, row 655) the studio's own types
import { livePropertyTypes } from '@/lib/leads/property-types'
import { MEMBERS_SAVED, assignableIds, assignHint, type Viewer } from '@/lib/leads/assign-policy'
import { LeadCards } from '@/components/leads/lead-cards'
import { useShortcut } from '@/lib/keys/store'
import { MOBILE, TABLET_DOWN, TOUCH_TABLET, usableViewportHeight, useMediaQuery } from '@/lib/breakpoint'
import { Dropdown, DropdownItem, DropdownDivider, DropdownLabel } from '@/components/leads/dropdown'
import { AssignPopover } from '@/components/leads/assign-popover'
import { BulkBar } from '@/components/leads/bulk-bar'
import { suggestMember, type MemberStats } from '@/lib/leads/suggest'
import type { CustomFieldDef } from '@/lib/leads/custom-fields-model'
import { withFrom } from '@/lib/nav'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'   // (Projects round 7, Q-27)
import { useTaskTick } from '@/components/leads/tasks/use-task-tick'   // (UAT round 2026-11-02 — row 388)
import { uploadPicked } from '@/components/leads/files/upload-picture'   // (gaps build E, item 1)
import { ColumnSettingsDrawer } from '@/components/om/column-settings'
import { resetColumnPrefs, saveColumnPrefs, useColumnPrefs } from '@/lib/column-prefs'
import { reorderColumns } from '@/components/om/column-drag'
import { clearColumnWidths } from '@/lib/table-widths'
import { useMaisonAi } from '@/lib/maison-ai'
import { useListingMaison } from '@/components/leads/use-listing-maison'
import { LeadsEmptyState } from '@/components/leads/empty-state'
import { StageDropdown, type NextMove } from '@/components/leads/stage-dropdown'
import { StageFilterDropdown } from '@/components/leads/stage-filter-dropdown'
import { FiltersModal } from '@/components/leads/filters-modal'
import { SearchEmpty } from '@/components/leads/search-empty'
import { ATTENTION_LABEL, CLOSED_LEADS_WORDS, EMPTY_FILTERS, WHOLE_LABEL, activeFilterCount, addedSince, applyFilters, inAttention, isOpenLead, sinceScopeLabel, type AttentionScope, type LeadFilters, type WholeScope } from '@/lib/leads/filters'
import { openFirst } from '@/lib/listing-divider'   // (round 9 2026-11-24 — lane PL, P17) open leads first, the divider, the closed ones
import { listsOpenOnOf } from '@/lib/menu/model'   // (the standard page 2026-11-25) where the listing opens — the studio's setting
import { useJourney } from '@/components/leads/journey-context'   // (the calm Leads follow-ups 2026-11-21) Open leads = the studio's journey before Won
import { KanbanBoard, type PendingDrop } from '@/components/leads/kanban/board'
import { DeleteLeadDialog } from '@/components/leads/delete-dialog'
import { LeadFormModal, type LeadFormOpen } from '@/components/leads/lead-form'
import { TasksPopover, type TasksPos } from '@/components/leads/tasks-popover'
import { DeletedLeadsSheet } from '@/components/leads/deleted-sheet'
import { ImportWizard } from '@/components/leads/import-wizard'
import type { NeedPill } from '@/components/leads/needs-strip'
import { useSinglePopover } from '@/components/om/popover-host'
import { ReviewSheet } from '@/components/leads/review-sheet'
import { MoveStageWizard } from '@/components/leads/move-stage/wizard'
import { OnHoldDialog, LostDialog } from '@/components/leads/move-stage/dialogs'
import { ReturnLeadWizard } from '@/components/leads/return/return-lead-wizard'
import { fetchAppealDraft, fetchLeadFilesForReturn, returnLead, undoReturn, type AppealDraft, type ReturnInput } from './return-actions'
import { displayDate, displayDateLong, displayDayNear, displayDue, isSgPhone, money, phoneDisplay, phoneLocal } from '@/lib/format'
import { filterByQuery, phoneNeedles } from '@/lib/search'
import { stageLabel, type Stage } from '@/lib/leads/enums'
import { deletesLeads, isMarketing, readsLeadReports } from '@/lib/settings/roles'   // (S44O — call C6) · (p1-b1) the keyed rules
import { blockedReason, isActiveStage, isCompletedFor, journeyIdx, nextStageOf, resumeStageOf, stageIntent } from '@/lib/leads/stage-policy'
import { NO_SKIP, PARK_VERB, noneLine, parkSubtitle, parkedLine, undoneLine, type ParkSkipped, type ParkStage } from '@/lib/leads/bulk-park'   // (UAT round 2026-11-02 — row 458)
import { useRefreshOnReturn } from '@/components/om/use-refresh-on-return'   // (UAT round 2026-11-02 — rows 631 · 365)
import { liveReasonNames, type LeadReasons, type StageMovement } from '@/lib/settings/types'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { ExportDialog } from '@/components/leads/export-dialog'
import { addLeadMembers, addTask, approveImportRows, assignMembers, countLiveSigningLinks, createLead, deleteForever, deleteLeads, emptyTrash, importLeads, markLeadSeen, mergeImportRow, moveStage, parkLeads, quickMoveStage, rejectImportRows, restoreLeads, setTaskDue, undoParkLeads, undoStageMove, updateLead, updateStageDetails } from './actions'
import type { DeletedLead, LeadRow, ReviewRow } from '@/lib/leads/queries'
import type { KeptLead } from '@/lib/leads/purge'   // (fix-E, E-09)
import type { LeadFile, Member } from '@/lib/db/schema'
import styles from './leads.module.css'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import { pastDay } from '@/components/leads/tasks/task-card-words'   // (the calm Leads follow-ups 2026-11-21) Created's desk words, for the search
import { TaskPanelAnywhere } from '@/components/leads/tasks/task-panel-anywhere'   // (the to-do consistency round 2026-11-20, K5)

type Anchored = { id: string; el: HTMLElement; top: number; left: number } | null

/* Anchored popovers are fixed-position; these derive their spot from the anchor so they can follow it while the table / board scrolls. */
/* Anchored popovers clamp on BOTH axes with a 16px floor (REG-269): the old one-sided
   `innerWidth - 420` / `innerHeight - N` went NEGATIVE on a narrow or short viewport, putting the card off
   the top-left of the screen with nothing to scroll it back. `clampPos` is the shared maths: the card's own
   footprint, the viewport, an edge inset. */
const POP_EDGE = 16
const clampAxis = (preferred: number, size: number, viewport: number) =>
  Math.max(POP_EDGE, Math.min(preferred, Math.max(POP_EDGE, viewport - size - POP_EDGE)))
const clampPos = (el: HTMLElement, w: number, h: number) => {
  const r = el.getBoundingClientRect()
  return { top: clampAxis(r.bottom + 4, h, usableViewportHeight()), left: clampAxis(r.left, w, window.innerWidth) }
}
const stagePos = (el: HTMLElement) => { const r = el.getBoundingClientRect(); const h = window.matchMedia(TOUCH_TABLET).matches ? 500 : 400; return { top: clampAxis(r.bottom, h, usableViewportHeight()), left: clampAxis(r.left, 240, window.innerWidth) } }   // menu hangs from the cell's bottom-left corner (780:86452) — (leads on the move, P-05) a finger's menu leads with the next move and the rows' reasons: 500 tall
/** (round 19 · LD-38) the Assign card's height for `members` rows: the house head 64 · the list's 24 · a 64 row each · the foot 72 — it grows to the window's room before the list scrolls (it was a fixed 456: two and a half of seven members) */
/** (round 19 · LD-35, invented copy) why the Kanban reads All leads where the list opens on Open leads */
const BOARD_NOTE = 'The board shows every stage'
const assignHeight = (members: number) => 64 + 24 + members * 64 + 72
/** (REG-610) The Assign popover opened from the bulk bar — one anchored state, this id instead of a lead's. */
const BULK = '__bulk__'
const tasksPos = (el: HTMLElement) => clampPos(el, 400, 532)   /* (REG-725) the popover's head is the house 64: a full list with the composer stands 532 */
const offscreen = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.bottom < 0 || r.top > usableViewportHeight() }

function Workspace({ rows, team, now: initialNow, deleted, review, urlView, stageMovement, sources, liveSources, importSources, viewer, leadReasons, customFields, memberStats, hangout = null }: { /** (REG-612) the studio's active custom fields · what the suggestion scores members on */ customFields: CustomFieldDef[]; memberStats: MemberStats
  /** (the bug-hunt 2026-11-21, R2-2) `?hangout=<event>`: that Hangout's leads, as its How it went counts them (lib/hangouts/queries.ts `hangoutLeadIds`) */
  hangout?: { id: string; leadIds: string[] } | null; rows: LeadRow[]; team: Member[]; now: number; deleted: DeletedLead[]; review: ReviewRow[]; urlView: ListingView | null; stageMovement: StageMovement; /** (REG-599) every source to filter by · the live ones the form offers */ sources: string[]; liveSources: string[]; /** (UX audit L4) every name on the studio's source list, retired ones too — what the import reads a Lead Source cell against */ importSources: string[]; /** (REG-601) who is looking, for the assignment rules */ viewer: Viewer; /** (REG-607) the studio's Lost and On Hold reasons for the two dialogs */ leadReasons: LeadReasons }) {
  const assignable = assignableIds(viewer, team)   /* (REG-601) */
  const teamSize = team.length
  const anchorRect = useCallback((el: HTMLElement) => ({ el, ...clampPos(el, 400, assignHeight(teamSize)) }), [teamSize])
  const studioTypes = usePropertyTypes()   // (row 655) a landing's property type, read against the studio's own list
  const assignHintText = assignHint(viewer)
  /* (REG-607) The studio's reasons for the two dialogs, "Others" last; only Owners and Admins delete (parity Q-41). */
  const holdOptions = liveReasonNames(leadReasons.hold)
  const lostOptions = liveReasonNames(leadReasons.lost)
  const canDelete = deletesLeads(viewer)   // (the pending calls build 2026-11-03, p1-b1) through the resolver
  const readsReports = readsLeadReports(viewer)   // (S44O — call C6) Reports › Leads: Owners, Admins and Marketing · (p1-b1) through the resolver
  const desk = isMarketing(viewer.role)   // (S44O — C6) no project is Marketing's — a Won lead's row offers no Open project
  const openInsights = () => router.push(withFrom('/company/reports/leads', here()))   /* (REG-611) · (REG-1361) a door into Company › Reports › Leads · (parity P-18) Back lands on the listing as it was */
  const [liveLinks, setLiveLinks] = useState(0)   // (REG-607, parity Q-04) contracts whose signing link is live, counted when Delete opens
  const snackbar = useSnackbar()
  const dismissSnack = useSnackbarDismiss()   // (round 19, LD-27) a view switch ends a refusal's moment
  const router = useRouter()
  const opens = useOpens()
  const tick = useTaskTick()   // (UAT round 2026-11-02 — row 388) the Tasks popover's tick, with Undo
  /* (UAT round 2026-11-02 — rows 631 · 365) the listing reads its leads again when you come back to it — a teammate's new lead, a move made
     elsewhere — never while you work on it (the house hook, throttled) */
  useRefreshOnReturn()

  /* (parity P-18, B-01 — Projects' model, REG-926) The listing's view lives in its address: the pill's scope, the search, the Filters groups and
     the head sort are read from it once, here, and written back below as they change (lib/leads/listing-url.ts); every lead it opens carries
     `?from=` this address, so Back lands on the listing exactly as it was. Read on the client: a browser Back restores the address, not the
     server's props. A member no longer on the team drops out of the Members filter. */
  const params = useSearchParams()
  const [landed] = useState(() => {
    const l = readListing(params, isSortableColumn)
    return { ...l, filters: { ...l.filters, assignees: l.filters.assignees.filter((id) => team.some((m) => m.id === id)) } }
  })
  const [query, setQuery] = useState(landed.query)
  const [stageScope, setStageScope] = useState<Stage | null>(landed.stage)
  /* (UX audit L3) The pill's other kind of scope — Mine or one of the to-dos; a stage and these exclude each other. */
  const [attention, setAttention] = useState<AttentionScope | null>(landed.attention)
  /* (the calm Leads follow-ups 2026-11-21) …or one of the pill's whole-list rows, Open leads · All leads, when it was picked away from the view's
     default (or landed on, `?scope=open` · `?scope=all`); null = the default (`wholeDefault` below — round 9: All leads). A stage or a to-do scope wins over it. */
  const [whole, setWhole] = useState<WholeScope | null>(landed.whole ?? null)
  /* (the bug-hunt 2026-11-21, R2-2) …narrowed to one Hangout's leads by its How it went door (`?hangout=<event>`, by address only): the pill's dot
     says the list is narrowed, and any pick from the pill or Clear all lets it go */
  const [hangoutScope, setHangoutScope] = useState<string | null>(landed.hangout && hangout?.id === landed.hangout ? landed.hangout : null)
  const hangoutIds = useMemo(() => (hangoutScope && hangout?.id === hangoutScope ? new Set(hangout.leadIds) : null), [hangoutScope, hangout])
  /* (Vicky's pending calls 2026-11-25, R9-31 — REG-6603) …or to the leads added after one exact moment, the Dashboard's Since door (`?since=<ms>`,
     by address only, as a Hangout's): the pill names it, and any pick from the pill or Clear all lets it go */
  const [sinceScope, setSinceScope] = useState<number | null>(landed.since ?? null)
  const [stageMenuOpen, setStageMenuOpen] = useState(false)
  const [filters, setFiltersState] = useState<LeadFilters>(landed.filters)
  /* (parity P-18) The head sort, held here so the address keeps it; a Filters sort change owns it, as the table's own rule did ("the two never
     fight": Oldest sorts the Created head ascending, Newest lets it go). */
  const [sort, setSort] = useState<LeadSort>(landed.sort)
  const setFilters = (next: LeadFilters) => {
    if (next.sort !== filters.sort) setSort(next.sort === 'oldest' ? { key: 'created', dir: 'asc' } : null)
    setFiltersState(next)
  }
  const listing = useMemo(() => ({ stage: stageScope, attention, whole, hangout: hangoutScope, since: sinceScope, query, filters, sort }), [stageScope, attention, whole, hangoutScope, sinceScope, query, filters, sort])
  /* Written back a beat after the last change, beside whatever else the address holds (`?view=`); `null` as the entry's state so the router
     takes the new address in (useSearchParams, a later refresh) — Next's own docs. The beat keeps a fast typist under a browser's budget. */
  useEffect(() => {
    const t = setTimeout(() => {
      const next = writeListing(listing, window.location.search)
      if (next === window.location.search.replace(/^\?/, '')) return
      try { window.history.replaceState(null, '', `${window.location.pathname}${next ? `?${next}` : ''}${window.location.hash}`) } catch { /* over the budget: the next change writes it */ }
    }, 150)
    return () => clearTimeout(t)
  }, [listing])
  /** (parity P-18) This listing's address as it stands — what every way out carries as `?from=` (from the view itself, so a press inside the
      write's beat still carries it). Read in a handler, never in render. */
  const [panelTask, setPanelTask] = useState<{ id: string; from: string } | null>(null)   // (the to-do consistency round 2026-11-20, K5)
  const here = () => { const q = writeListing(listing, window.location.search); return `${window.location.pathname}${q ? `?${q}` : ''}` }
  const [filtersOpen, setFiltersOpen] = useState(false)
  // View persists across refresh: ?view= in the URL wins, then the stored preference, then table.
  const storedView = useStoredView()
  const [chosenView, setChosenView] = useState<ListingView | null>(urlView)
  const view: ListingView = chosenView ?? storedView ?? 'table'
  /* (REG-299, mock 1082:23305) ≤767 the listing is the mock's cards whatever view is remembered — the toggle is
     not in the row there. Server snapshot = desktop, so the markup hydrates as the mock and the width takes over. */
  const mobile = useMediaQuery(MOBILE)
  const setView = (v: ListingView) => { setChosenView(v); rememberView(v); dismissSnack(QUIET) }
  useRememberShape('leads', rows.length === 0)   // (UX audit build) the shape the listing opened on — its loading ghost draws the same one next time
  const deskColumns = useColumnPrefs<ColumnConfig>('leads', DEFAULT_COLUMNS)   // per user, in the browser (REG-454)
  /* (Leads on the move, L3 — P-06 · A-12) A touch tablet opens the table on its own set — Name · Stage · Last contact · Next follow-up · Members —
     remembered apart (`om.columns.leads.tablet`, the table core's tablet default, REG-2564's way): a column shown on the desk stays shown there. */
  const touchTablet = useMediaQuery(TOUCH_TABLET) && !mobile
  const upright = useMediaQuery(TABLET_UPRIGHT)   /* (the sales demo 2026-12-03, lane T) held upright the tablet's set rests Next follow-up — a saved set wins */
  const tabletDefaults = upright ? TABLET_COLUMNS_UPRIGHT : TABLET_COLUMNS
  const tabletColumns = useColumnPrefs<ColumnConfig>('leads.tablet', tabletDefaults)
  const columnsKey = touchTablet ? 'leads.tablet' : 'leads'
  const columns = touchTablet ? tabletColumns : deskColumns
  /* (Leads on the move, P-08) ≤1024 a new lead opens on its own page, ready to call — the desk keeps the snackbar and the listing */
  const openAfterCreate = useMediaQuery(TABLET_DOWN)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [kebabOpen, setKebabOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  /* (parity P-25, B-16) The bulk bar's Export opens the statement on the selection ("Selected leads"); ⋮ › Export all as… on none. */
  const [exportPicked, setExportPicked] = useState<LeadRow[] | null>(null)
  const [assign, setAssign] = useState<Anchored>(null)
  /* (Leads on the move, L3 — A-06) The stage sheet's fix: Assign, then the move the person asked for — the Move stage window opens once the
     member is on the lead (its owner rule met, REG-130), never a second trip back to the pill. */
  const [assignThen, setAssignThen] = useState<{ leadId: string; stage: Stage } | null>(null)
  /* (UX audit L5) The leads the BULK Assign popover acts on when it was opened for an import's new leads, not the selection. */
  const [bulkIds, setBulkIds] = useState<string[] | null>(null)
  const [optimisticAssignees, setOptimisticAssignees] = useState<Record<string, string[]>>({})
  // An optimistic assignee set is released once the refreshed row carries it (render-phase adjust, like pendingDrop below); a failed action drops its entry in applyAssign.
  const settledAssignees = Object.keys(optimisticAssignees).filter((id) => {
    const r = rows.find((x) => x.id === id), o = optimisticAssignees[id]
    return !!r && !!o && r.assignees.length === o.length && r.assignees.every((m) => o.includes(m.id))
  })
  if (settledAssignees.length > 0) setOptimisticAssignees((o) => { const n = { ...o }; for (const id of settledAssignees) delete n[id]; return n })
  const [stageMenu, setStageMenu] = useState<Anchored>(null)
  const [wizard, setWizard] = useState<{ leadId: string; target: Stage } | null>(null)
  const [onHold, setOnHold] = useState<string | null>(null)   // leadId
  const [pendingDrop, setPendingDrop] = useState<PendingDrop>(null)   // kanban drop waiting on the stage flow
  // Drop resolved: the refreshed rows show the lead in its target column → release the hold (render-phase adjust).
  if (pendingDrop && rows.find((r) => r.id === pendingDrop.leadId)?.stage === pendingDrop.stage) setPendingDrop(null)
  const [lost, setLost] = useState<string | null>(null)
  const [confirmMove, setConfirmMove] = useState<{ leadId: string; stage: Stage; step?: boolean } | null>(null)   // linear: moving back needs no details, just a nod
  const [holdOpenedAt, setHoldOpenedAt] = useState(0)
  const [holdReason, setHoldReason] = useState('')   // set from the studio's list when the dialog opens (REG-607)
  /* (Dane's UAT 9.08) The Lost dialog's "Put On Hold instead": On Hold opens on its Custom date, set to the expected restart. */
  const [holdFrom, setHoldFrom] = useState<Date | null>(null)
  const [lostReason, setLostReason] = useState('')
  const [deleting, setDeleting] = useState<string[] | null>(null)
  /* (REG-607, parity Q-04) Delete opens with the count of contracts whose signing link is still live with the client. */
  const openDelete = (ids: string[]) => { setDeleteReason('Spam'); setLiveLinks(0); setDeleting(ids); void countLiveSigningLinks(ids).then(setLiveLinks).catch(() => setLiveLinks(0)) }
  const [deletedOpen, setDeletedOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  // The queue emptied under an open sheet → close it (render-phase adjust; the action's snackbar is the cue).
  if (reviewOpen && review.length === 0) setReviewOpen(false)
  const deletingRef = useRef(false)
  const [deleteReason, setDeleteReason] = useState('Spam')
  const [nowTick, setNowTick] = useState(initialNow)
  const [leadForm, setLeadForm] = useState<LeadFormOpen | null>(null)
  const [tasksFor, setTasksFor] = useState<({ id: string; el: HTMLElement } & TasksPos) | null>(null)
  const addRef = useRef<HTMLDivElement>(null)
  /* Return Lead from a row / kanban kebab (Qanvast leads only, REG-139) → the same wizard as the overview (931:48813, spec design-source/context/lead-return/).
     The listing has no files in memory, so they are fetched when the menu item is pressed. */
  const [returning, setReturning] = useState<{ leadId: string; files: LeadFile[]; appeal: AppealDraft | null } | null>(null)
  const openReturn = async (lead: LeadRow) => {
    setAssign(null); setStageMenu(null); setTasksFor(null)
    let files: LeadFile[] = []
    try { files = await fetchLeadFilesForReturn(lead.id) } catch { files = [] }
    /* (pending modules S05) a lead whose return Qanvast rejected is appealed — the wizard on that return as it was sent */
    const appeal = lead.returnStatus === 'rejected' ? await fetchAppealDraft(lead.id).catch(() => null) : null
    setReturning({ leadId: lead.id, files, appeal })
  }

  /* ---- Stage movement policy (Settings › Leads, user 2026-08-29) ----
     linear: one stage at a time through the Move stage window; later stages are locked, earlier ones are a confirm away.
     flexible: instant moves with Undo; only Won (it creates the project) opens the window. On Hold / Lost keep their dialogs. */
  // The pure rules (stageIntent · journeyIdx · blockedReason · isCompletedFor) live in lib/leads/stage-policy, shared with the Lead Details pages.
  const fail = (what: string) => snackbar({ message: `Couldn’t ${what} — please try again` })
  /** Every stage-move action runs through here: a failure gets the module's snackbar and releases a held kanban drop
      (on success the render-phase adjust above releases it once the refreshed rows agree, so the card never springs back first). */
  const run = async (what: string, fn: () => Promise<unknown>) => {
    try { await fn() } catch { fail(what); setPendingDrop(null) }
  }
  const quickMove = (lead: LeadRow, stage: Stage) => run('move the lead', async () => {
    const r = await quickMoveStage({ leadId: lead.id, fromStage: lead.stage, toStage: stage })
    if ('error' in r) { setPendingDrop(null); snackbar({ message: couldnt('move the lead', refusalOf(r.error)) }); return }   // (fix-E, A-01) the server's rule, said
    const { logId } = r
    snackbar({ message: `Moved to ${stageLabel(stage)}`, key: STAGE_MOVE_KEY, actionLabel: 'Undo', onAction: () => { void run('undo the move', () => undoMove(lead.id, logId, lead.stage)) } })   // (Leads on the move, B-15)
  })
  /** (fix-E, E-09) Delete Forever / Empty Trash: what went — and, named, what stayed and why, with the way to its project. Deleted Leads
      purges the rest instead of refusing the whole trash for one lead. */
  const purged = (r: { removed: number; kept: KeptLead[] }, done: string) => {
    if (!r.kept.length) { snackbar({ message: done }); return }
    const k = r.kept[0]!
    const head = r.removed ? `${r.removed} deleted forever` : 'Nothing was deleted'
    const who = r.kept.length === 1 ? `${k.name} stays: ${k.deleted ? `${k.number} is in Deleted projects` : 'its project is live'}` : `${r.kept.length} leads stay — they have projects`   // the house snackbar's width: the confirm said the rest
    snackbar({ message: `${head} — ${who}`, ...(r.kept.length === 1 ? { actionLabel: k.deleted ? 'Deleted projects' : 'Open project', onAction: () => router.push(k.deleted ? `/projects?deleted=${encodeURIComponent(k.projectId)}` : withFrom(`/projects/${k.projectId}`, here())) } : {}) })
  }
  /** (fix-E, A-01) Every Undo of a move: a refusal (a lead whose project is live stays Won) says its rule. */
  const undoMove = async (leadId: string, logId: string, toStage: string) => {
    const u = await undoStageMove({ leadId, logId, toStage })
    if (u && 'error' in u) snackbar({ message: couldnt('undo the move', refusalOf(u.error)) })
  }
  /** Every stage change — table dropdown or kanban drop — comes through here.
      The branch set itself is `stageIntent` in lib/leads/stage-policy, shared with Lead Details (REG-286):
      this half only maps the intent onto the listing's dialogs, snackbar and held kanban drop. */
  const requestStageChange = (lead: LeadRow, stage: Stage) => {
    const intent = stageIntent(lead, stage, stageMovement, viewer.role)
    switch (intent.kind) {
      case 'none': setPendingDrop(null); return
      /* (UX audit 2026-09-30, L10) no reason pre-chosen — the required field asks for one (the Overview's rule too) */
      case 'hold': setHoldReason(''); setHoldFrom(null); setHoldOpenedAt(Date.now()); setOnHold(lead.id); return
      case 'lost': setLostReason(''); setLost(lead.id); return
      case 'blocked': setPendingDrop(null); snackbar({ message: intent.message, key: REFUSED_KEY }); return   // (Leads on the move, B-14) a sheet opening next withdraws it
      case 'confirm-resume': setConfirmMove({ leadId: lead.id, stage: intent.stage, step: intent.step }); return
      case 'wizard': setWizard({ leadId: lead.id, target: intent.stage }); return
      case 'quick': void quickMove(lead, intent.stage); return
    }
  }

  /** (Leads on the move, L3 — P-05 · Q-05 · A-06 · A-07) A card's stage sheet leads with the lead's next move — the lead page's primary: Move to
      {next}, Resume at {stage} for a parked lead; refused, the rule's sentence and, for the owner rule, Assign as the fix. Won has none. */
  const nextMoveFor = (row: LeadRow, anchor: HTMLElement | null): NextMove | null => {
    if (row.stage === 'Won') return null
    const target: Stage | null = isActiveStage(row.stage) ? nextStageOf(row) : resumeStageOf(row)
    if (!target) return null
    const label = isActiveStage(row.stage) ? `Move to ${target}` : `Resume at ${target}`
    const go = () => { setStageMenu(null); requestStageChange(row, target) }
    const intent = stageIntent(row, target, stageMovement, viewer.role)
    if (intent.kind !== 'blocked') return { label, onPress: go }
    const owner = intent.message === 'Assign a member first' && !assignHintText
    return {
      label, onPress: go, why: intent.message,
      fix: owner ? { label: 'Assign', onPress: () => { setStageMenu(null); setTasksFor(null); setAssignThen({ leadId: row.id, stage: target }); setAssign({ id: row.id, ...anchorRect(anchor ?? document.body) }) } } : null,
    }
  }

  const effectiveRows = useMemo(() => rows.map((r) => {
    const o = optimisticAssignees[r.id]
    if (!o) return r
    return { ...r, assignees: o.map((id) => team.find((m) => m.id === id)).filter((m): m is Member => !!m) }
  }), [rows, optimisticAssignees, team])

  // The primary band on a row = a new lead nobody has seen or clicked yet (user 2026-08-29). First interaction clears it.
  const [seenLocally, setSeenLocally] = useState<Set<string>>(() => new Set())
  const unseenIds = useMemo(() => new Set(rows.filter((r) => r.seenAt === null && !seenLocally.has(r.id)).map((r) => r.id)), [rows, seenLocally])
  const markSeen = (row: LeadRow) => {
    if (!unseenIds.has(row.id)) return
    setSeenLocally((s) => new Set(s).add(row.id))
    void markLeadSeen(row.id)
  }
  /** (parity P-18) A lead opened from the table, the kanban or a card: seen, then opened with the way back to this listing as it is. */
  const openLead = (lead: LeadRow) => { markSeen(lead); router.push(withFrom(`/leads/${lead.id}`, here())) }
  /* (REG-287) `phoneDisplay` is the app's one copy/export format — the literal "+65 ${row.phone}" template this replaced was a second rule that
     only agreed with it by luck. (the phone pass 2026-11-29 — B2) one handler for the table's copy glyph and the card's ⋮ › Copy phone number */
  const copyPhone = async (row: LeadRow) => {
    try {
      await copyText(phoneDisplay(row.phone))
      snackbar({ message: 'Copied to clipboard' })
    } catch {
      snackbar({ message: phoneDisplay(row.phone) })
    }
  }
  // Pipeline: stage scope (pill) → Filters modal → live search.
  /* (UX audit L3) …or the pill's attention scope: Mine, Overdue follow-ups (parked and Lost leads left out), Unassigned, Unseen (the band's own rule). */
  const scopeCtx = useMemo(() => ({ now: nowTick, viewerId: viewer.id, unseen: (r: LeadRow) => unseenIds.has(r.id) }), [nowTick, viewer.id, unseenIds])
  /* (the calm Leads follow-ups 2026-11-21) The pill's two whole-list rows, Open leads — every lead not Won, On Hold or Lost, by the studio's
     journey — and All leads. (round 9 2026-11-24 — lane PL, P17; reverses the 21 Nov "Open leads by default", REG-5720 · REG-5721 · and the
     bug-hunt's R2-6, which it makes moot) All leads is the default of every view for every studio — the List view and a phone's cards with the
     open leads first and the closed ones after a quiet divider (`ordered` below); the Kanban as before. Open leads is one press away and, now
     that nothing hides a lead by default, a search on it narrows within it as on every other scope. The pill's dot shows off the default. */
  const { stages: journey } = useJourney()
  const openCount = useMemo(() => effectiveRows.filter((r) => isOpenLead(r, journey)).length, [effectiveRows, journey])
  /* (the standard page 2026-11-25 — REG-6464, Vicky's pick "Demo back to earlier") where the listing opens is a studio setting (Settings › Menu ›
     Leads and Projects open on): **the open ones** — OpenMaison's standard, as 21 Nov built it (REG-5720 · REG-5721 · R2-6): the List view and a
     phone's cards open on Open leads (the Kanban on All leads, its columns are the stages; a studio with no open lead on All leads), and a search
     typed on Open leads looks across every lead, so a Won or Lost lead is still found — or **all of them** (Urban Home's option, round 9's P17,
     where Open leads narrows a search like every scope). Either way an All list reads open first, the closed after a quiet divider (`ordered`). */
  const openOn = listsOpenOnOf() === 'open'
  const wholeDefault: WholeScope = openOn && (mobile || view === 'table') && openCount > 0 ? 'open' : 'all'
  const scopeWhole: WholeScope = whole ?? wholeDefault
  const searching = query.trim() !== '' && openOn
  const scoped = useMemo(() => (stageScope ? effectiveRows.filter((r) => r.stage === stageScope)
    : attention ? effectiveRows.filter((r) => inAttention(r, attention, scopeCtx))
    : scopeWhole === 'open' && !searching ? effectiveRows.filter((r) => isOpenLead(r, journey))
    : effectiveRows), [effectiveRows, stageScope, attention, scopeCtx, scopeWhole, searching, journey])
  const pickWhole = (k: WholeScope) => { setStageScope(null); setAttention(null); setHangoutScope(null); setSinceScope(null); setWhole(k === wholeDefault ? null : k) }
  const attentionCounts = useMemo(() => {
    const c: Record<AttentionScope, number> = { mine: 0, overdue: 0, unassigned: 0, unseen: 0, today: 0, quiet: 0, untouched: 0 }
    for (const r of effectiveRows) for (const k of Object.keys(c) as AttentionScope[]) if (inAttention(r, k, scopeCtx)) c[k]++
    return c
  }, [effectiveRows, scopeCtx])
  /* (round 19 · LD-M1) the strip's pills — shown while their count is above 0 (a picked one stays, to be let go); each keeps the door it had */
  const pickAttention = (k: AttentionScope) => { setNowTick(Date.now()); setHangoutScope(null); setSinceScope(null); if (attention === k) setAttention(null); else { setAttention(k); setStageScope(null) } }
  const needs: NeedPill[] = [
    ...(mobile ? [{ key: 'today', label: `${ATTENTION_LABEL.today} · ${attentionCounts.today}`, on: attention === 'today', n: attentionCounts.today, go: () => pickAttention('today'), id: 'call-today' }] : []),
    /* (Dane's review 2026-12-04, for Vicky) "To review · n" left the strip for the header (`reviewButton`), as To-dos' Approvals did; the
       Overdue follow-ups pill is gone — the scope pill's "Needs your attention › Overdue follow-ups" row narrows to them, as before. A picked
       Overdue (an address, a kept scope) still shows its pill, so it can be let go. */
    ...(attention === 'overdue' ? [{ key: 'overdue', label: `${ATTENTION_LABEL.overdue} · ${attentionCounts.overdue}`, on: true, n: attentionCounts.overdue, go: () => pickAttention('overdue'), id: 'needs-overdue' }] : []),
    /* (Dane's review 2026-12-04, for Vicky) …and Not opened yet with it: the scope pill's row, the listing's band and the menu's Leads dot say it;
       a page opened on that scope still shows its pill, to be let go */
    ...(attention === 'unseen' ? [{ key: 'unseen', label: `${ATTENTION_LABEL.unseen} · ${attentionCounts.unseen}`, on: true, n: attentionCounts.unseen, go: () => pickAttention('unseen'), id: 'needs-unseen' }] : []),
  ].filter((p) => p.n > 0 || p.on).map((p) => ({ key: p.key, label: p.label, selected: p.on, onClick: p.go, testId: p.id }))
  /* (Dane's review 2026-12-04, for Vicky) "Review imported · n" (was "To review"), with a tick — the imported leads waiting to be reviewed: a button in the header before New lead, in the approval tone
     To-dos' "Approvals · n" wears; it opens the review sheet it opened as a pill (`leads-review-bar` is its handle still). Only while any wait. */
  const reviewButton = review.length > 0 ? (
    <Button variant="secondary" appearance="outlined" className={approvalTone.button} iconStart={<Icon name="check_circle" size={20} />}
            onPress={() => { setNowTick(Date.now()); setReviewOpen(true) }} aria-haspopup="dialog" aria-expanded={reviewOpen} data-testid="leads-review-bar">{`Review imported · ${review.length}`}</Button>
  ) : null
  const filtered = useMemo(() => {
    const filteredBase = applyFilters(scoped, filters, nowTick)
    const hung = hangoutIds ? filteredBase.filter((r) => hangoutIds.has(r.id)) : filteredBase   // (the bug-hunt 2026-11-21, R2-2) one Hangout's leads
    const base = sinceScope !== null ? addedSince(hung, sinceScope) : hung   // (REG-6603) the leads added after the Since door's moment
    /* Search stays the LAST step of the pipeline, and now matches everything a row SHOWS (REG-274, user
       2026-09-01: "in the lead listing search i should be able to search by mobile number as well").
       Matched fields: lead name · stage label · task titles · assignee NAMES · source · budget (the column's
       own "70,500", also the card's "S$70,500") · property type · the DISPLAYED created date ("17 Jul ’26",
       via the table's own displayDate, never the raw timestamp) · the On Hold follow-up date shown beside the
       phone · property address (the Customise-view column) · email — email is the one value with no column
       today, but it is on the lead and people look leads up by it.
       Phone goes through the matcher's `phones` argument, which compares DIGITS-ONLY on both sides at any
       length: "98", "9812 0443" and "+65 9812 0443" all find the stored "98120443". The old rule gated phones
       on `qDigits.length >= 3` and matched nothing else, so typing "98" — the start of five real numbers —
       emptied the list, and no lead could be found by its email, address, stage, assignee or task. */
    return filterByQuery(base, query, (r) => ({
      fields: [
        r.name, r.stage, r.source, r.propertyType, r.email, r.propertyAddress,
        r.area,   /* (pending modules S46C · H4 — 1.0's "Search name, area, phone, email") the District, as the District column (REG-607) prints it */
        r.budgetMinor > 0 ? money(r.budgetMinor) : null, displayDate(r.createdAt),   /* (UX audit L8) an unknown budget shows "--", so "0" finds nothing */
        pastDay(r.createdAt, nowTick),   /* (the calm Leads follow-ups 2026-11-21) Created as the desk prints it now ("Mon 16 Nov"); the old "16 Nov ’26" above still finds it */
        r.onHoldFollowUp ? displayDateLong(new Date(r.onHoldFollowUp)) : null,   /* (Dane UAT 5.13) as the row printed it, with its day — still finds it */
        r.onHoldFollowUp ? displayDayNear(new Date(r.onHoldFollowUp), nowTick) : null,   /* (the consistency round 2026-11-25, REG-6350) as the row prints it now ("Fri 11 Dec") */
        ...r.tasks.map((t) => t.title),
        ...r.assignees.map((m) => m.name),
      ],
      phones: [r.phone],
    }))
  }, [scoped, filters, query, nowTick, hangoutIds, sinceScope])
  /* (round 9 2026-11-24 — lane PL, P17) In the list's own order (no head sorted) the open leads come first, each part as it came, and one quiet divider
     row — "Won, on hold and lost · n" — stands before the closed ones, on the table and on a phone's cards; a head's sort sorts every lead together
     (the table sorts, the divider goes). A list of one kind has none. The Kanban reads `filtered` (its columns are the stages). */
  /* (the phone pass's call q13, Vicky 2026-12-01 — REG-7815) a phone's cards follow the ⋮'s Sort by in the table's own order (`sortLeadRows`, the
     Stage head by the journey); the table sorts its rows itself */
  const ordered = useMemo(() => (sort ? { rows: mobile ? sortLeadRows(filtered, sort, journey) : filtered, divider: null } : openFirst(filtered, (r) => isOpenLead(r, journey), CLOSED_LEADS_WORDS)), [filtered, sort, journey, mobile])
  /* (REG-610, parity Q-31) Row selection on the listing's table — the Deleted sheet's pattern; the bulk bar offers Assign (adds
     members) and Delete. A selection survives a filter change only for the rows still shown. */
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const liveSelected = useMemo(() => new Set([...selected].filter((id) => filtered.some((r) => r.id === id))), [selected, filtered])
  const toggleSelect = (id: string) => setSelected((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const toggleSelectAll = () => setSelected((prev) => (filtered.length > 0 && filtered.every((r) => prev.has(r.id)) ? new Set() : new Set(filtered.map((r) => r.id))))
  /* (UAT round 2026-11-02 — row 458, Urban Home: "All 2000+ leads are appearing under New. Either apply an auto-filter or archive old leads")
     The bulk bar parks the selection: Put on hold · Mark as lost open the two dialogs a single move opens, once for every selected lead, saying
     how many move ("Moving 12 leads to Lost"); the leads the stage rule keeps where they are (already there, or a live project that keeps them
     Won — the single move's `stageIntent`) are counted, never moved. One Undo puts every one back. */
  const [bulkPark, setBulkPark] = useState<{ stage: ParkStage; ids: string[]; skip: ParkSkipped } | null>(null)
  const [bulkHoldFrom, setBulkHoldFrom] = useState<Date | null>(null)
  const openBulkPark = (stage: ParkStage, holdFrom: Date | null = null) => {
    const ids: string[] = [], skip: ParkSkipped = { ...NO_SKIP }
    for (const r of effectiveRows) {
      if (!liveSelected.has(r.id)) continue
      const it = stageIntent(r, stage, stageMovement, viewer.role)
      if (it.kind === (stage === 'On Hold' ? 'hold' : 'lost')) ids.push(r.id)
      else if (it.kind === 'none') skip.already++
      else if (it.kind === 'blocked' && r.project) skip.project++
      else skip.other++
    }
    if (!ids.length) { snackbar({ message: noneLine(skip, stage), key: REFUSED_KEY }); return }
    if (stage === 'On Hold') { setHoldReason(''); setHoldOpenedAt(Date.now()); setBulkHoldFrom(holdFrom) } else setLostReason('')
    setBulkPark({ stage, ids, skip })
  }
  const saveBulkPark = (payload: Record<string, unknown>) => {
    const park = bulkPark
    setBulkPark(null)
    if (!park) return
    void run('move the leads', async () => {
      const r = await parkLeads({ leadIds: park.ids, toStage: park.stage, payload })
      if ('error' in r) { snackbar({ message: couldnt('move the leads', refusalOf(r.error)) }); return }
      const skip: ParkSkipped = { already: r.skipped.already + park.skip.already, project: r.skipped.project + park.skip.project, other: r.skipped.other + park.skip.other }
      if (!r.moved) { snackbar({ message: noneLine(skip, park.stage), key: REFUSED_KEY }); return }
      setSelected(new Set())
      const back = r.undo
      snackbar({ message: parkedLine(r.moved, park.stage, skip), key: STAGE_MOVE_KEY, actionLabel: 'Undo', onAction: () => {
        void run('undo the move', async () => {
          const u = await undoParkLeads(back)
          if ('error' in u) { snackbar({ message: couldnt('undo the move', refusalOf(u.error)) }); return }
          const line = undoneLine(u.back, u.of)
          if (line) snackbar({ message: line })
        })
      } })
    })
  }
  /* (REG-610, parity L-16 · REG-713) 1.0's "C" opens New Lead — now through the shared keyboard (components/shell/shortcuts), which
     answers it only when nothing is typed into and no dialog or menu is open, and obeys the single-key switch. */
  const openCreate = useCallback(() => setLeadForm({ mode: 'create' }), [])
  /* (pending modules S05 — the card's "Maison AI creates or updates a lead and moves its stage · revisit: it already does this for projects
     (REG-1645)") Maison AI's "Add a lead for …" lands here with `?new=1&client=&phone=&ptype=&budget=&source=&email=`: Create New Lead opens
     filled in once the page has revealed — nothing is made without the form — and the address keeps nothing (the Projects listing's way). */
  const fillOf = (q: { get: (k: string) => string | null }) => {
    if (q.get('new') !== '1') return null
    const num = (q.get('budget') ?? '').replace(/\D/g, '').slice(0, 9)
    const pick = (v: string | null, list: readonly string[]) => (v && list.includes(v) ? v : '')
    return {
      name: (q.get('client') ?? '').slice(0, 80), phone: (q.get('phone') ?? '').replace(/\D/g, '').slice(-8),
      propertyType: pick(q.get('ptype'), livePropertyTypes(studioTypes)), source: pick(q.get('source'), liveSources), email: (q.get('email') ?? '').slice(0, 120),
      budget: num ? Number(num).toLocaleString('en-SG') : '',
    }
  }
  /* on arrival, or while the listing is open (the address changes under it — the Projects listing's way, render-phase adjust) */
  const newKey = params.get('new') === '1' ? params.toString() : ''
  const [landNew, setLandNew] = useState<{ key: string; fill: ReturnType<typeof fillOf> } | null>(() => (newKey ? { key: newKey, fill: fillOf(params) } : null))
  const [seenNewKey, setSeenNewKey] = useState(newKey)
  if (seenNewKey !== newKey) { setSeenNewKey(newKey); if (newKey) setLandNew({ key: newKey, fill: fillOf(params) }) }
  useEffect(() => {
    if (!landNew?.fill) return
    const q = new URLSearchParams(window.location.search)
    for (const k of ['new', 'client', 'phone', 'ptype', 'budget', 'source', 'email', 'from']) q.delete(k)   // `from`: the listing has no Back — Maison AI's door carried it
    router.replace(`${window.location.pathname}${q.size ? `?${q}` : ''}${window.location.hash}`, { scroll: false })
    const fill = Object.fromEntries(Object.entries(landNew.fill).filter(([, v]) => v))
    const t = window.setTimeout(() => setLeadForm({ mode: 'create', prefill: fill }), GHOST_MIN_MS)
    return () => window.clearTimeout(t)
  }, [landNew, router])
  useShortcut('create', openCreate, true, 'New lead')
  // Selection follows the pipeline: ids hidden by scope / filters / search drop out (render-phase adjust).
  const stageCounts = useMemo(() => {
    const c: Record<string, number> & { all: number } = { all: effectiveRows.length }
    for (const r of effectiveRows) c[r.stage] = (c[r.stage] ?? 0) + 1
    return c
  }, [effectiveRows])
  /* (the calm Leads follow-ups) Clear all lands on the default — (round 9 2026-11-24, P17) All leads */
  const clearAll = () => { setQuery(''); setStageScope(null); setAttention(null); setHangoutScope(null); setSinceScope(null); setWhole(null); setFilters(EMPTY_FILTERS) }
  /* (REG-6603) the pill's words while the Since door's moment narrows All leads */
  const sinceWords = sinceScope !== null && scopeWhole === 'all' ? sinceScopeLabel(sinceScope, nowTick) : null
  const nothingMatches = rows.length > 0 && filtered.length === 0 && (query.trim() !== '' || activeFilterCount(filters) > 0 || stageScope !== null || attention !== null || scopeWhole === 'open' || hangoutScope !== null || sinceScope !== null)
  /* (UX audit L11) A search that is a Singapore number ("+65 9123 4599", caller ID's way) and finds nobody offers to add the lead with it. */
  const phoneQuery = (() => { if (/[a-z@]/i.test(query)) return null; const local = phoneNeedles(query).at(-1) ?? ''; return isSgPhone(local) ? local : null })()

  const newest = useMemo(() => [...rows].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0], [rows])

  // Tasks popover anchored under a task box — table cell or kanban card (user 2026-08-29).
  const openTasks = (row: LeadRow, anchor: HTMLElement) => {
    if (tasksFor?.id === row.id) { setTasksFor(null); return }   // pressing the open popover's own trigger closes it
    const t = Date.now()
    setNowTick(t)
    setAssign(null); setStageMenu(null)
    setTasksFor({ id: row.id, seq: t, el: anchor, ...tasksPos(anchor) })
  }
  /* (round 19 · LD-M5, LD-07) one anchored popover at a time: opening the Assign card, the To-dos popover or the stage menu closes the one that was open */
  useSinglePopover(!!stageMenu, () => setStageMenu(null))
  useSinglePopover(!!assign, () => setAssign(null))
  useSinglePopover(!!tasksFor, () => setTasksFor(null))
  // Popovers follow their cell while anything scrolls (user 2026-08-29) and close once the anchor leaves the viewport.
  const anyAnchored = !!(stageMenu || assign || tasksFor)
  useEffect(() => {
    if (!anyAnchored) return
    const follow = () => {
      setStageMenu((s) => (s ? (offscreen(s.el) ? null : { ...s, ...stagePos(s.el) }) : s))
      setAssign((s) => (s ? (offscreen(s.el) ? null : { ...s, ...anchorRect(s.el) }) : s))
      setTasksFor((s) => (s ? (offscreen(s.el) ? null : { ...s, ...tasksPos(s.el) }) : s))
    }
    document.addEventListener('scroll', follow, true)
    window.addEventListener('resize', follow)
    return () => { document.removeEventListener('scroll', follow, true); window.removeEventListener('resize', follow) }
  }, [anyAnchored, anchorRect])

  const applyAssign = async (memberIds: string[]) => {
    if (!assign) return
    if (assign.id === BULK) {   /* (REG-610) the bulk bar's Assign: add the ticked members to every selected lead — (UX audit L5) or to an import's new leads */
      const ids = bulkIds ?? [...liveSelected]
      setAssign(null); setBulkIds(null)
      try {
        const { assigned } = await addLeadMembers(ids, memberIds)
        const names = team.filter((m) => memberIds.includes(m.id)).map((m) => m.name).join(', ')
        snackbar({ message: assigned === 0 ? 'Already on every selected lead' : `${assigned} lead${assigned === 1 ? '' : 's'} assigned to ${names}` })
        setSelected(new Set())
        router.refresh()
      } catch { fail('assign the leads') }
      return
    }
    const leadId = assign.id
    const then = assignThen?.leadId === leadId ? assignThen : null
    setAssignThen(null)
    setOptimisticAssignees((o) => ({ ...o, [leadId]: memberIds }))
    setAssign(null)
    try {
      await assignMembers(leadId, memberIds)
      snackbar({ message: MEMBERS_SAVED })   // (the calm UI build — 2-34) the house's past tense
      /* (A-06) the move the stage sheet was asked for, now that the lead has its member */
      const lead = rows.find((r) => r.id === leadId)
      if (then && lead && memberIds.length > 0) requestStageChange({ ...lead, assignees: team.filter((m) => memberIds.includes(m.id)) }, then.stage)
    } catch {
      // Back to the server's assignees — the optimistic set must not outlive a failed action.
      setOptimisticAssignees((o) => { const n = { ...o }; delete n[leadId]; return n })
      fail('update the members')
    }
  }

  const assignValue = assign
    ? (optimisticAssignees[assign.id] ?? rows.find((r) => r.id === assign.id)?.assignees.map((m) => m.id) ?? [])
    : []

  /* (UX audit L5) An import's next step: its new leads are selected (the table shows them, the bulk bar holds them) and the bulk Assign
     popover opens on them — hung from Add Lead, where the import began; a phone draws it as its sheet. */
  const canAssignImports = !assignHintText
  const openImportAssign = (ids: string[]) => {
    if (ids.length === 0) return
    setImportOpen(false)
    setStageMenu(null); setTasksFor(null)
    setSelected(new Set(ids))
    setBulkIds(ids)
    requestAnimationFrame(() => {
      const el = addRef.current ?? document.querySelector<HTMLElement>('[data-kb="create"]') ?? document.body
      setAssign({ id: BULK, ...anchorRect(el) })
    })
  }
  const openReviewFromImport = () => { setImportOpen(false); setNowTick(Date.now()); setReviewOpen(true) }


  /* (pending modules S05) The listing's three suggestions act, from the listing's own rows — (pending modules S10) one builder for the listing
     and Qanvast Ops › Leads (components/leads/use-listing-maison.ts) */
  const aiSuggestions = useListingMaison({ rows, newest: newest ?? null, team })
  useMaisonAi(aiSuggestions)   /* (REG-507) the shell's FAB + sheet carry the listing's suggestions (the sales demo 2026-11-30, A1-22: the review line rests in the flow — nothing is raised above it) */

  /* The header's two menus, shared by the desktop and the mobile action sets (REG-299). */
  /* (the restore 2026-10-31 — R-29) New lead ▾ keeps its three set-up rows, each landing on its own card on Company › Integrations — the calm
     build's one "Get leads automatically…" row (2-33) went with them back (the same menu, the same page). */
  const addMenu = (
    <Dropdown open={addOpen} onClose={() => setAddOpen(false)} align="right" sheetTitle="New lead">
      <DropdownItem onSelect={() => { setAddOpen(false); setLeadForm({ mode: 'create' }) }} shortcut="create">Type in a lead</DropdownItem>
      <DropdownItem onSelect={() => { setAddOpen(false); setImportOpen(true) }}>Import a file</DropdownItem>
      <DropdownDivider />
      <DropdownItem onSelect={() => { setAddOpen(false); router.push(`${withFrom('/company/integrations', here())}#email`) }}>Link to Email</DropdownItem>   {/* (REG-602) the website's intake address */}
      <DropdownItem onSelect={() => { setAddOpen(false); router.push(`${withFrom('/company/integrations', here())}#webhooks`) }}>Link to Zapier</DropdownItem>   {/* (REG-612) the webhook card */}
      <DropdownItem onSelect={() => { setAddOpen(false); router.push(`${withFrom('/company/integrations', here())}#meta`) }}>Connect to Ads</DropdownItem>   {/* (REG-602) Meta Lead Ads */}
    </Dropdown>
  )
  /* (the restore 2026-10-31 — R-28) Reports is the header's own button again (the mock's Insights, 779:19690 / 1082:25131, REG-305), so the ⋮'s
     "Reports" row the calm build put beside it went: the same press, a button apart. */
  const kebabMenu = (
    <Dropdown open={kebabOpen} onClose={() => setKebabOpen(false)} align="right" sheetTitle="Leads">
      {/* (the phone pass 2026-11-29 — B13's rule on the listing, REG-7276) a phone's cards have no heads to press: the ⋮'s first group sorts them
          as the desk's heads do — the order Filters holds, then Lead name · Last contact · Budget each way (the head sort, in the address) */}
      {mobile ? (
        <>
          <DropdownLabel>Sort by</DropdownLabel>
          <div role="group" aria-label="Sort by" data-testid="leads-sort-menu">
            <DropdownItem role="menuitemradio" checked={!sort} testId="leads-sort-base" onSelect={() => { setKebabOpen(false); setSort(null) }}>{filters.sort === 'oldest' ? 'Oldest at the top' : 'Newest at the top'}</DropdownItem>
            {PHONE_SORTS.map(([key, dir, words]) => (
              <DropdownItem key={`${key}-${dir}`} role="menuitemradio" checked={sort?.key === key && sort.dir === dir} testId={`leads-sort-${key}-${dir}`}
                            onSelect={() => { setKebabOpen(false); setSort({ key, dir }) }}>{words}</DropdownItem>
            ))}
          </div>
          <DropdownDivider />
        </>
      ) : null}
      <DropdownItem onSelect={() => { setKebabOpen(false); router.push('/leads/imports') }}>Import history</DropdownItem>
      <DropdownItem onSelect={() => { setKebabOpen(false); setNowTick(Date.now()); setExportPicked(null); setExportOpen(true) }}>Export all…</DropdownItem>
      <DropdownItem onSelect={() => { setKebabOpen(false); setDeletedOpen(true) }}>Deleted leads</DropdownItem>
      {/* (REG-645) Lead management, Back returns here — (parity P-18) as it was. (One Settings 2026-11-27 — Vicky's mark C12 "as recommended",
          REG-7150) the place's one door to its settings, at the ⋮'s end after a rule as his page draws it (Import · Export · Deleted leads ·
          rule · Lead settings); every member who opens it, as since REG-645 (read only where they can't change it — C11), and only where it
          opens (REG-6382); `settings-door` is its handle */}
      {opens('/settings?section=leads') ? (
        <>
          <DropdownDivider />
          <DropdownItem testId="settings-door" onSelect={() => { setKebabOpen(false); router.push(withFrom('/settings?section=leads', here())) }}>Lead settings</DropdownItem>
        </>
      ) : null}
    </Dropdown>
  )

  return (
    <PageReveal skeleton={<GhostShape first={rows.length === 0}><ListingGhost divider={ordered.divider} /></GhostShape>}>   {/* (REG-708) the view's ghost, the one loading.tsx drew — (round 9, P17) its divider where the page's falls */}
        {/* (REG-401) The listing is the one surface that asked for it: ≤767 the chrome slides away as the list
            scrolls down and comes back on the way up. Renders nothing; inert at every wider width. */}
        <AutoHideChrome />
        <div className={styles.body} style={{ position: 'relative' }} data-view={mobile ? 'cards' : view}>
          <PageHeader
            title="Leads"
            actions={mobile ? (
              /* (REG-299, 1082:25131) The mobile header: Add Lead as the filled square, Insights and the kebab as
                 outlined squares — the same two menus, the same actions, icon-only. */
              <>
                {reviewButton}
                {rows.length === 0 ? null : (   /* (REG-735) no lead yet: the empty card carries Create and Import */
                <div ref={addRef} style={{ position: 'relative' }}>
                  <Tooltip label="New lead" disabled={addOpen}>
                    <IconButton icon="add" label="New lead" variant="filled" aria-haspopup="menu" aria-expanded={addOpen} onClick={() => setAddOpen((o) => !o)} />
                  </Tooltip>
                  {addMenu}
                </div>
                )}
                {readsReports ? (   /* (REG-611, parity Q-24 · Q-41) Reports is Owners' and Admins' — (S44O — C6) and Marketing's · (the restore — R-28) */
                  <Tooltip label="Reports">
                    <IconButton icon="bar_chart_4_bars" label="Reports" onClick={openInsights} data-testid="leads-reports" />
                  </Tooltip>
                ) : null}
                <div style={{ position: 'relative' }}>
                  <Tooltip label="More options" disabled={kebabOpen}>
                    <IconButton icon="more_vert" label="More options" aria-haspopup="menu" aria-expanded={kebabOpen} onClick={() => setKebabOpen((o) => !o)} />
                  </Tooltip>
                  {kebabMenu}
                </div>
              </>
            ) : (
              /* (REG-305, user 2026-09-02) Add Lead first, then Insights — the order the mobile mock draws (1082:25131). */
              <>
                {reviewButton}
                {/* (REG-735) no lead yet: one filled button on the screen — the empty card's Create New Lead (it takes C) */}
                {rows.length === 0 ? null : (
                <div ref={addRef} style={{ position: 'relative' }} data-kb="create" data-kb-label="New lead">   {/* (REG-713) C: lit here, answered by the create handler */}
                  {/* (round 19 · LD-22) the ▾ every other New ▾ wears — it opens a menu, not the form */}
                  <Button iconStart={<Icon name="add" size={20} />} iconEnd={<Icon name="keyboard_arrow_down" size={20} />} aria-haspopup="menu" aria-expanded={addOpen} onPress={() => setAddOpen((o) => !o)}>
                    New lead
                  </Button>
                  {addMenu}
                </div>
                )}
                {readsReports ? (   /* (REG-611, parity Q-24 · Q-41) Reports is Owners' and Admins' — (S44O — C6) and Marketing's · (the restore — R-28) */
                  <Button variant="secondary" appearance="outlined" data-testid="leads-reports"
                          iconStart={<Icon name="bar_chart_4_bars" size={20} />} onPress={openInsights}>
                    Reports
                  </Button>
                ) : null}
                <div style={{ position: 'relative' }}>
                  <Tooltip label="More options" disabled={kebabOpen}>
                    <IconButton icon="more_vert" label="More options" aria-haspopup="menu" aria-expanded={kebabOpen} onClick={() => setKebabOpen((o) => !o)} />
                  </Tooltip>
                  {kebabMenu}
                </div>
              </>
            )}
          />
          <div className={styles.content}>
            <LeadsToolbar bare={rows.length === 0}
              chipLabel={rows.length === 0 ? 'All leads' : `${attention ? ATTENTION_LABEL[attention] : stageScope ? stageLabel(stageScope) : (sinceWords ? sinceWords.long : WHOLE_LABEL[scopeWhole])} · ${filtered.length}`}   /* (UX audit L3) the pill names the scope it holds · (the calm UI build — W-479, T-07) "Label · n" · (round 9 2026-11-24, P17) All leads by default · (REG-6603) the Since door's moment names the list it narrows */
              chipHint={openOn && view === 'kanban' && !mobile && whole === null && !attention && !stageScope ? BOARD_NOTE : undefined}   /* (round 19 · LD-35) the board opens on All leads though the studio opens on Open — it says why */
              chipShort={rows.length > 0 && !attention && !stageScope && sinceWords ? `${sinceWords.short} · ${filtered.length}` : undefined}   /* (REG-6603) …in the Dashboard's own words where the bar is narrow */
              onChipClick={() => { setNowTick(Date.now()); setStageMenuOpen((o) => !o) }}   /* the counts' clock: Overdue is "before today" */
              chipOpen={stageMenuOpen}
              chipScoped={stageScope !== null || attention !== null || scopeWhole !== wholeDefault || hangoutScope !== null || sinceScope !== null}   // (REG-295) a stage scope is a filter — say so; (UX audit L3) so is an attention scope; (the calm Leads follow-ups) the dot shows off the default — (round 9 2026-11-24, P17) All leads, so Open leads wears it
              /* (round 19 · LD-M1 — replaces the phone-only "n to call today" chip, Leads on the move L3 · P-05) the "needs me" strip, at every width:
                 the pills that hold something (or are on), each spelled out; a press narrows the list to it, a second lets go — To review opens the
                 sheet it opened before. A phone's "To call today" leads (the follow-ups due today or late, one press from the list). */
              needs={needs}
              chipMenu={
                <StageFilterDropdown open={stageMenuOpen} onClose={() => setStageMenuOpen(false)}
                                     counts={stageCounts} value={stageScope}
                                     onSelect={(s) => { setStageScope(s); setAttention(null); setHangoutScope(null); setSinceScope(null) }} onManage={() => router.push(`${withFrom('/settings?section=leads', here())}#lead-stages`)}   /* (pending modules S05) Manage Stages › Settings › Lead management › Lead stages */
                                     phone={mobile}   /* (leads on the move, P-05) To call today leads the phone's To do group */
                                     attention={{ counts: attentionCounts, value: attention, onSelect: (k) => { setAttention(k); setStageScope(null); setHangoutScope(null); setSinceScope(null) } }}
                                     boardNote={openOn && view === 'kanban' && !mobile ? BOARD_NOTE : undefined}   /* (round 19 · LD-35) */
                                     whole={{ value: scopeWhole, open: openCount, onSelect: pickWhole }}   /* (the calm Leads follow-ups) the first two rows — (round 9 2026-11-24, P17) All leads · Open leads */
                                     review={review.length ? { count: review.length, onOpen: () => { setNowTick(Date.now()); setReviewOpen(true) } } : undefined}   /* (the calm UI build — 2-16) the import queue — (Vicky 2026-10-29) a second way in beside the docked bar, which is back */ />
              }
              query={query}
              onQueryChange={setQuery}
              onFilterClick={() => { setNowTick(Date.now()); setFiltersOpen(true) }}
              onColumnsClick={mobile ? undefined : () => setColumnsOpen(true)}   /* the phone's cards place every cell themselves (REG-454) */
              filterCount={activeFilterCount(filters)}
              view={view}
              onViewChange={(v) => { setNowTick(Date.now()); setView(v) }}
            />
            {rows.length === 0 ? (
              <LeadsEmptyState onImport={() => setImportOpen(true)} onCreate={() => setLeadForm({ mode: 'create' })} />
            ) : nothingMatches && (mobile || view === 'table') ? (
              <SearchEmpty onClearAll={clearAll} searching={query.trim() !== ''}
                           phone={phoneQuery ? phoneLocal(phoneQuery) : null}
                           onAddPhone={phoneQuery ? () => setLeadForm({ mode: 'create', prefill: { phone: phoneQuery } }) : undefined} />
            ) : mobile ? (
              /* (REG-299) The mock's cards — the table's anchors and popovers, one code path for every action. */
              <LeadCards
                rows={ordered.rows} divider={ordered.divider}   /* (round 9 2026-11-24, P17) open leads first, the divider, the closed ones */
                now={nowTick}
                query={query}
                openStageId={stageMenu?.id ?? null}
                unseenIds={unseenIds} onSeen={markSeen}   /* (leads on the move, A-01) the new mark, cleared on the first press */
                onOpen={openLead}   /* (parity P-18) */
                onStageClick={(row, anchor) => setStageMenu((m) => (m?.id === row.id ? null : { id: row.id, el: anchor, ...stagePos(anchor) }))}   /* toggles on its own cell (REG-153 / REG-332) */
                onTaskClick={openTasks}
                onAssignClick={(row, anchor) => setAssign((a) => (a?.id === row.id ? null : { id: row.id, ...anchorRect(anchor) }))}
                selected={liveSelected} onToggleSelect={(row) => toggleSelect(row.id)}   /* (UAT round 2026-11-02 — row 458) hold to select, the bulk bar on a phone */
                /* (the phone pass 2026-11-29 — B2, REG-7262) the desk row's Edit, Copy phone number and ⋮ on the card's own ⋮ — the table's handlers */
                menu={{
                  canDelete, onEdit: (row) => setLeadForm({ mode: 'edit', lead: row }), onCopyPhone: copyPhone, onDelete: (row) => { openDelete([row.id]) },
                  onReturn: (row) => { void openReturn(row) },
                  onOpenProject: desk ? undefined : (row) => { if (row.project) router.push(withFrom(`/projects/${row.project.id}`, here())) },
                }}
              />
            ) : view === 'kanban' ? (
              <KanbanBoard
                canDelete={canDelete}
                pickingId={assign?.id ?? tasksFor?.id ?? null}   /* (round 19 · LD-19) its card's tools stay shown */
                rows={filtered}
                query={query}
                now={nowTick}
                unseenIds={unseenIds}
                onClearSearch={clearAll}
                stageScope={stageScope}
                filtering={activeFilterCount(filters) > 0 || attention !== null || hangoutScope !== null || sinceScope !== null || (scopeWhole === 'open' && !searching) || (stageScope !== null && filtered.length === 0)}
                onKebabDelete={(lead) => { openDelete([lead.id]) }}
                onOpenProject={desk ? undefined : (lead) => { if (lead.project) router.push(withFrom(`/projects/${lead.project.id}`, here())) }}   /* (fix-E, A-09) */
                onKebabReturn={(lead) => { void openReturn(lead) }}
                onAssign={(row, anchor) => setAssign((a) => (a?.id === row.id ? null : { id: row.id, ...anchorRect(anchor) }))}
                pendingDrop={pendingDrop}
                onDragToStage={(lead, stage) => {
                  setPendingDrop({ leadId: lead.id, stage })
                  requestStageChange(lead, stage)
                }}
                canDrop={(lead, stage) => !blockedReason(lead, stage, stageMovement, viewer.role) && !isCompletedFor(lead, stage)}
                onDropBlocked={(lead, stage) => {
                  // Backward drops are simply not allowed (user 2026-08-29): the card springs back with the reason.
                  if (isCompletedFor(lead, stage)) { snackbar({ message: `${stage} is already completed — stages don’t move back`, key: REFUSED_KEY }); return }
                  snackbar({ message: blockedReason(lead, stage, stageMovement, viewer.role) ?? '', key: REFUSED_KEY })
                }}
                onNameClick={openLead}   /* (parity P-18) */
                onTaskClick={openTasks}
                /* (leads on the move, P-06 · A-15) a touch tablet's card carries the stage pill and ⋮ › Move to {next} — drag gives way to the pan there */
                openStageId={stageMenu?.id ?? null}
                onStageClick={(row, anchor) => setStageMenu((m) => (m?.id === row.id ? null : { id: row.id, el: anchor, ...stagePos(anchor) }))}
                nextMove={(row) => nextMoveFor(row, null)}
              />
            ) : (
              <LeadsTable
                canDelete={canDelete}
                rows={ordered.rows} divider={ordered.divider}   /* (round 9 2026-11-24, P17) open leads first, the divider, the closed ones — none while a head sorts */
                columns={columns}
                onReorder={(keys) => saveColumnPrefs(columnsKey, reorderColumns(columns, keys))}
                touchTablet={touchTablet}   /* (leads on the move, P-06) the tablet's tracks, Edit and ⋮ frozen at the right */
                unseenIds={unseenIds}
                onRowSeen={markSeen}
                onNameClick={openLead}   /* (parity P-18) */
                openStageId={stageMenu?.id ?? null}
                openTaskId={tasksFor?.id ?? null}   /* (the simplify pass 2026-11-02 — REG-4581) "+ Add task" stays in sight while its popover is open */
                openAssignId={assign?.id ?? null}   /* (the calm Leads listing 2026-11-21, L6) the person-plus stays in sight while its Assign card is open */
                onStageClick={(row, anchor) => setStageMenu((m) => (m?.id === row.id ? null : { id: row.id, el: anchor, ...stagePos(anchor) }))}   /* toggles on its own cell (REG-153 / REG-332) */
                onTaskClick={openTasks}
                now={nowTick}
                onAssignClick={(row, anchor) => setAssign((a) => (a?.id === row.id ? null : { id: row.id, ...anchorRect(anchor) }))}
                selectable selected={liveSelected} onToggleSelect={toggleSelect} onToggleSelectAll={toggleSelectAll}   /* (REG-610, parity Q-31) */
                query={query}
                filterSort={filters.sort}
                sort={sort} onSortChange={setSort}   /* (parity P-18) the head sort lives in the address */
                onEditRow={(row) => setLeadForm({ mode: 'edit', lead: row })}
                onDeleteRow={(row) => { openDelete([row.id]) }}
                onOpenProject={desk ? undefined : (row) => { if (row.project) router.push(withFrom(`/projects/${row.project.id}`, here())) }}   /* (fix-E, A-09) */
                onReturnRow={(row) => { void openReturn(row) }}
                onCopyPhone={copyPhone}
              />
            )}
          </div>
          {/* (round 19 · LD-M1) the docked "Review imported leads · n" line under the last row is the strip's "To review · n" pill now
              (`leads-review-bar` is its handle); the scope pill's "Needs your attention › To review" row (`leads-review-open`) stays too. */}
        </div>

      <StageDropdown
        open={!!stageMenu}
        position={stageMenu}
        onClose={() => setStageMenu(null)}
        blocked={(stage) => {
          const row = rows.find((r) => r.id === stageMenu?.id)
          return row ? blockedReason(row, stage, stageMovement, viewer.role) : null
        }}
        current={rows.find((r) => r.id === stageMenu?.id)?.stage as Stage | undefined ?? null}
        subject={(() => { const row = rows.find((r) => r.id === stageMenu?.id); return row ? `${row.name} · ${phoneLocal(row.phone)}` : undefined })()}
        next={(() => { const row = effectiveRows.find((r) => r.id === stageMenu?.id); return row ? nextMoveFor(row, stageMenu?.el ?? null) : null })()}   /* (leads on the move, P-05 · Q-05) */
        doneThrough={(() => { const row = rows.find((r) => r.id === stageMenu?.id); return row ? journeyIdx(row) : -1 })()}
        onSelect={(stage) => {
          const leadId = stageMenu!.id
          setStageMenu(null)
          const row = rows.find((r) => r.id === leadId)
          if (row) requestStageChange(row, stage)
        }}
      />
      {/* (REG-610, parity L-32) The statement's fields: all leads or what the list shows, the period, the columns, the format.
          (parity P-25, B-16) From the bulk bar, the statement opens on the selected leads. */}
      <ExportDialog open={exportOpen} rows={rows} all={rows} shown={filtered} selected={exportPicked ?? undefined} listingColumns={columns.filter((c) => c.visible).map((c) => c.key)} now={nowTick} onClose={() => { setExportOpen(false); setExportPicked(null) }}
                    onDone={(name, format, count) => snackbar({ message: `Exported ${count ?? rows.length} lead${(count ?? rows.length) === 1 ? '' : 's'} as ${format} · ${name}` })} />
      {mobile || view === 'table' ? (   /* (UAT round 2026-11-02 — row 458) a phone's held cards carry the same bar */
        <BulkBar count={liveSelected.size} onClear={() => setSelected(new Set())}
                 actions={[
                   /* (the phone pass 2026-11-29 — B2 parity, REG-7275) the desk head's select-all box, a phone's way too: the cards hold to select */
                   ...(mobile && filtered.some((r) => !liveSelected.has(r.id)) ? [{ label: 'Select all', onClick: toggleSelectAll }] : []),
                   ...(assignHintText ? [] : [{ label: 'Assign', onClick: (e: React.MouseEvent<HTMLButtonElement>) => { setBulkIds(null); setAssign({ id: BULK, ...anchorRect(e.currentTarget) }) } }]),
                   /* (UAT round 2026-11-02 — row 458) park the selection — the dialogs' own verbs */
                   { label: PARK_VERB['On Hold'], onClick: () => openBulkPark('On Hold') },
                   { label: PARK_VERB.Lost, onClick: () => openBulkPark('Lost') },
                   /* (parity P-25, B-16) Projects' bar has it: the selection as the statement's "Selected leads" — anyone who sees the list exports it */
                   { label: 'Export', onClick: () => { setNowTick(Date.now()); setExportPicked(filtered.filter((r) => liveSelected.has(r.id))); setExportOpen(true) } },
                   ...(canDelete ? [{ label: 'Delete', tone: 'danger' as const, kb: 'delete', onClick: () => openDelete([...liveSelected]) }] : []),
                 ]} />
      ) : null}
      <ConfirmDialog
        open={!!confirmMove}
        tone="primary"
        title={`Resume at ${confirmMove?.stage ?? ''}?`}
        message={confirmMove?.step
          ? `The ${confirmMove.stage} step opens next — ${stageLabel(rows.find((r) => r.id === confirmMove.leadId)?.stage ?? 'On Hold')} ends once it is saved. Details already recorded stay on its journey.`   /* (UX audit 2026-09-30, L1) */
          : `${stageLabel(rows.find((r) => r.id === confirmMove?.leadId)?.stage ?? 'On Hold')} ends and the lead continues from ${confirmMove?.stage ?? ''}. Details already recorded stay on its journey.`}
        confirmLabel="Resume"
        onCancel={() => { setConfirmMove(null); setPendingDrop(null) }}
        onConfirm={async () => {
          const move = confirmMove
          setConfirmMove(null)
          const lead = move ? rows.find((r) => r.id === move.leadId) : undefined
          if (!move || !lead) { setPendingDrop(null); return }
          /* (UX audit 2026-09-30, L1) a resume into an unreached Quote Sent or Won opens that step, never a silent jump */
          if (move.step) { setWizard({ leadId: lead.id, target: move.stage }); return }
          await quickMove(lead, move.stage)
        }}
      />
      {wizard ? (() => {
        const lead = effectiveRows.find((r) => r.id === wizard.leadId)   /* (leads on the move, A-06) with the member just assigned, before the refresh lands */
        if (!lead) return null
        return (
          <MoveStageWizard
            assignable={assignHintText ? [] : assignable}
            lead={lead}
            team={team}
            targetStage={wizard.target}
            mode={stageMovement}
            onClose={() => { setWizard(null); setPendingDrop(null) }}
            /* (Leads on the move, P-04 — "a refusal stays in the foot and nothing typed is lost") the window waits for the server; a refusal
               is answered back to it and said in its foot, the step as typed; only a landed save closes it (and settles a kanban drop) */
            onUpdate={async ({ stage, data }) => {
              try {
                if (stage === 'New') { await assignMembers(lead.id, data.assignees); setWizard(null); setPendingDrop(null); snackbar({ message: MEMBERS_SAVED }) }   // (REG-334) New's details are its members
                else {
                  const r = await updateStageDetails({ leadId: lead.id, stage, data })
                  if ('error' in r) return couldnt('update the details', refusalOf(r.error))   // (S43B · F1-07) the server's own check
                  setWizard(null); setPendingDrop(null); snackbar({ message: `${stage} details updated` })
                }
                return null
              } catch (e) { return couldnt('update the details', refusalOf(e)) }
            }}
            onSave={async ({ toStage, data, tasks }) => {
              try {
                const moved = await moveStage({ leadId: lead.id, fromStage: lead.stage, toStage, payload: data, tasks })
                if ('error' in moved) return couldnt('move the lead', refusalOf(moved.error))   // (fix-E, A-01)
                setWizard(null)
                const { projectId, projectNumber } = moved
                if (toStage === 'Won') {
                  // (REG-911) View opens the project Won made. (REG-1052) One sentence with New project's: the project's own number.
                  if (projectId) router.push(withFrom(`/projects/${projectId}?created=1`, here())); else snackbar({ message: projectNumber ? `Project ${projectNumber} created` : 'Project created' })   /* (simplify Q-16) Won opens the new project, which says "Project P-… created" (`?created=1`) · (fix-A, A-27) Back returns to the listing as it was */
                } else {
                  snackbar({ message: moved.planned ? `Moved to ${toStage} · a meeting is planned for ${displayDue(new Date(moved.planned.at))}` : `Moved to ${toStage}`, key: STAGE_MOVE_KEY })   // (pending modules S23) the in-person next step planned it
                }
                return null
              } catch (e) { return couldnt('move the lead', refusalOf(e)) }
            }}
          />
        )
      })() : null}
      {(() => {
        const lead = returning ? rows.find((r) => r.id === returning.leadId) : undefined
        if (!returning || !lead) return null
        return (
          <ReturnLeadWizard
            open
            appeal={returning.appeal}   /* (pending modules S05) */
            lead={{ id: lead.id, name: lead.name, createdAt: lead.createdAt }}
            files={returning.files}
            now={nowTick}
            onClose={() => setReturning(null)}
            onConfirm={async (input: ReturnInput) => {
              // 931:49009 → 931:48553: the same snackbar + Undo as the overview; Undo lives as long as the snackbar (user 2026-08-30).
              const r = await returnLead(lead.id, input)
              if ('error' in r) throw new Error(r.error)   // (the sales demo 2026-12-01) the rule, said by the wizard: "Couldn’t return the lead — <rule>"
              const { returnId } = r
              snackbar({ message: input.appealOf ? 'Appeal sent to Qanvast' : 'Returned to Qanvast', actionLabel: 'Undo', onAction: () => { void undoReturn(returnId).then((u) => { if (u) snackbar({ message: couldnt('undo the return', refusalOf(u.error)) }); router.refresh() }) } })   // (pending modules S05)
              router.refresh()
            }}
          />
        )
      })()}
      <OnHoldDialog
        open={!!onHold}
        onClose={() => { setOnHold(null); setPendingDrop(null) }}
        reason={holdReason} setReason={setHoldReason}
        openedAt={holdOpenedAt}
        followUpOn={holdFrom}   /* (Dane's UAT 9.08) from the Lost dialog's "Put On Hold instead" */
        options={holdOptions}
        onSave={(otherReason, followUpAt, duration) => {
          const lead = rows.find((r) => r.id === onHold)
          setOnHold(null)
          if (!lead) { setPendingDrop(null); return }
          const from = lead.stage
          void run('move the lead', async () => {
            const moved = await moveStage({
              leadId: lead.id, fromStage: from, toStage: 'On Hold',
              payload: { reason: otherReason ? `Others: ${otherReason}` : holdReason, duration, followUpAt },
              tasks: [],
            })
            if ('error' in moved) { setPendingDrop(null); snackbar({ message: couldnt('move the lead', refusalOf(moved.error)) }); return }   // (fix-E, A-01)
            const { logId } = moved
            /* (REG-607, parity Q-33) Undo lives as long as the snackbar, as a quick move's does. */
            snackbar({ message: `Moved to ${stageLabel('On Hold')}`, key: STAGE_MOVE_KEY, actionLabel: 'Undo', onAction: () => { void run('undo the move', () => undoMove(lead.id, logId, from)) } })
          })
        }}
        leadName={rows.find((r) => r.id === onHold)?.name} stage={rows.find((r) => r.id === onHold)?.stage}   /* (Leads on the move, P-04) · (round 19 · LD-26) "Name · Stage" */
      />
      <LostDialog
        open={!!lost}
        onClose={() => { setLost(null); setPendingDrop(null) }}
        reason={lostReason} setReason={setLostReason}
        options={lostOptions} reasons={leadReasons.lost} contactCount={rows.find((r) => r.id === lost)?.contactCount ?? 0} today={new Date(initialNow)}
        competitorHint={rows.find((r) => r.id === lost)?.lastComparison ?? null}   /* (REG-640) */
        /* (Dane's UAT 9.08) On Hold instead — a kanban card held over Lost moves to the On Hold column while that dialog decides */
        onHoldInstead={(restart) => {
          const id = lost
          setLost(null); setHoldReason(''); setHoldFrom(restart); setHoldOpenedAt(Date.now()); setOnHold(id)
          if (id && pendingDrop?.leadId === id) setPendingDrop({ leadId: id, stage: 'On Hold' })
        }}
        onSave={(d) => {
          const lead = rows.find((r) => r.id === lost)
          setLost(null)
          if (!lead) { setPendingDrop(null); return }
          const from = lead.stage
          void run('move the lead', async () => {
            const moved = await moveStage({ leadId: lead.id, fromStage: from, toStage: 'Lost', payload: { reason: d.otherReason ? `Others: ${d.otherReason}` : lostReason, ...(d.competitor ? { competitor: d.competitor } : {}), ...(d.restartAt ? { restartAt: d.restartAt } : {}) }, tasks: [] })
            if ('error' in moved) { setPendingDrop(null); snackbar({ message: couldnt('move the lead', refusalOf(moved.error)) }); return }   // (fix-E, A-01)
            const { logId } = moved
            snackbar({ message: 'Moved to Lost', key: STAGE_MOVE_KEY, actionLabel: 'Undo', onAction: () => { void run('undo the move', () => undoMove(lead.id, logId, from)) } })
          })
        }}
        leadName={rows.find((r) => r.id === lost)?.name} stage={rows.find((r) => r.id === lost)?.stage}   /* (Leads on the move, P-04) · (round 19 · LD-26) */
      />
      {/* (UAT round 2026-11-02 — row 458) the bulk bar's two parking moves: the same dialogs, once for the whole selection — the line under the title
          says how many move and what stays; no lead's contact count or X-Ray hint (there are several); Lost's "Put on hold instead" opens the bulk hold */}
      <OnHoldDialog
        open={bulkPark?.stage === 'On Hold'}
        onClose={() => setBulkPark(null)}
        reason={holdReason} setReason={setHoldReason}
        openedAt={holdOpenedAt}
        followUpOn={bulkHoldFrom}
        options={holdOptions}
        subtitle={bulkPark ? parkSubtitle(bulkPark.ids.length, 'On Hold', bulkPark.skip) : undefined}
        leadName={bulkPark ? parkSubtitle(bulkPark.ids.length, 'On Hold', bulkPark.skip) : undefined}   /* the phone's sheet says it under its title */
        onSave={(otherReason, followUpAt, duration) => saveBulkPark({ reason: otherReason ? `Others: ${otherReason}` : holdReason, duration, followUpAt })}
      />
      <LostDialog
        open={bulkPark?.stage === 'Lost'}
        onClose={() => setBulkPark(null)}
        reason={lostReason} setReason={setLostReason}
        options={lostOptions} reasons={leadReasons.lost} contactCount={null} today={new Date(initialNow)}
        subtitle={bulkPark ? parkSubtitle(bulkPark.ids.length, 'Lost', bulkPark.skip) : undefined}
        leadName={bulkPark ? parkSubtitle(bulkPark.ids.length, 'Lost', bulkPark.skip) : undefined}
        onHoldInstead={(restart) => { setBulkPark(null); openBulkPark('On Hold', restart) }}
        onSave={(d) => saveBulkPark({ reason: d.otherReason ? `Others: ${d.otherReason}` : lostReason, ...(d.competitor ? { competitor: d.competitor } : {}), ...(d.restartAt ? { restartAt: d.restartAt } : {}) })}
      />
      <AssignPopover
        open={!!assign}
        team={team}
        value={assignValue}
        anchor={assign?.el}
        assignable={assignHintText ? [] : assignable} hint={assignHintText}
        suggestion={(() => { const r = assign && assign.id !== BULK ? rows.find((x) => x.id === assign.id) : null; return r && r.assignees.length === 0 ? suggestMember({ propertyType: r.propertyType, budgetMinor: r.budgetMinor, style: r.style, area: r.area }, team, memberStats) : null })()}   /* (REG-612) */
        onClose={() => { setAssign(null); setBulkIds(null); setAssignThen(null) }}
        onApply={applyAssign}
        subject={(() => { if (!assign) return undefined; if (assign.id === BULK) { const n = (bulkIds ?? [...liveSelected]).length; return `${n} lead${n === 1 ? '' : 's'}` } const r = rows.find((x) => x.id === assign.id); return r ? `${r.name} · ${phoneLocal(r.phone)}` : undefined })()}   /* (leads on the move, A-08) */
        requireOne={(rows.find((r) => r.id === assign?.id)?.stage ?? 'New') !== 'New'}
        position={assign}
      />
      <ColumnSettingsDrawer open={columnsOpen} onClose={() => setColumnsOpen(false)} pinning={{ max: 3 }}
                            columns={columns.map((c) => ({ ...c, locked: c.key === 'name' }))}
                            onSave={(next) => saveColumnPrefs(columnsKey, next)}   /* (leads on the move, P-06) a touch tablet keeps its own set */
                            onReset={() => { clearColumnWidths('leads'); resetColumnPrefs(columnsKey); return (touchTablet ? tabletDefaults : DEFAULT_COLUMNS).map((c) => ({ ...c, locked: c.key === 'name' })) }} />
      <TasksPopover
        lead={effectiveRows.find((r) => r.id === tasksFor?.id) ?? null}
        pos={tasksFor}
        anchor={tasksFor?.el}
        now={nowTick}
        onClose={() => setTasksFor(null)}
        onAddTask={async (lead, title, dueAt) => {
          try { await addTask(lead.id, title, dueAt ? dueAt.getTime() : null); return true }   /* (leads on the move, A-09) a finger's due preset */
          catch { snackbar({ message: `Couldn’t add the ${wordsFor('todo').one} — please try again` }); return false }
        }}
        onToggleTask={(_lead, task, done) => tick(task.id, done)}   /* (UAT round 2026-11-02 — row 388) the tick toggles; "Task completed" with Undo, as the Tasks tab */
        onSetDue={async (_lead, task, due) => {
          try { await setTaskDue(task.id, due); return true }
          catch { snackbar({ message: 'Couldn’t set the due date — please try again' }); return false }
        }}
        /* (the to-do consistency round 2026-11-20, K5 — P3's held question 2, built as recommended) a to-do pressed here opens its own panel HERE, as on
           the Overviews and the Dashboard; its head's Open in To-dos still goes to Lead Details › To-dos with it open, and Back comes to this listing
           as it was (parity P-18). It used to leave for the tab (REG-173). */
        onOpenTask={(task) => { setTasksFor(null); setPanelTask({ id: task.id, from: here() }) }}
      />
      <TaskPanelAnywhere taskId={panelTask?.id ?? null} from={panelTask?.from ?? '/leads'} onClose={() => setPanelTask(null)} />
      <LeadFormModal
        sources={liveSources}
        assignable={assignHintText ? [viewer.id] : assignable}
        selfAssign={assignHintText ? { id: viewer.id } : null}   /* (REG-609, parity C-07) a Designer's new lead is theirs */
        customFields={customFields}   /* (REG-612, parity Q-25) */
        team={team}
        now={nowTick}
        form={leadForm}
        onClose={() => setLeadForm(null)}
        onSubmit={async (mode, data, leadId, extras) => {
          try {
            if (mode === 'create') {
              /* (gaps build E, item 1) a picked file goes up with its bytes once the lead exists — only a name with no file behind it (the scripted
                 Fill from a document) is written with the lead */
              const picked = extras?.picked ?? []
              const id = await createLead({ ...data, files: (extras?.files ?? []).filter((n) => !picked.some((f) => f.name === n)), customValues: extras?.customValues })   /* (REG-609 · REG-612) the attached documents, the custom fields */
              /* (the calm UI build 2026-10-27 — 2-34, W-392) the snackbar names what it did, and opens it */
              snackbar({ message: `${data.name.trim() || 'Lead'} added`, actionLabel: 'Open', onAction: () => router.push(withFrom(`/leads/${id}`, here())) })
              for (const f of picked) {
                const up = await uploadPicked(id, f).catch(() => null)
                if (!up || 'error' in up) snackbar({ message: couldnt(`upload ${f.name}`, up && 'error' in up ? up.error : null) })
              }
              /* (Leads on the move, L3 — P-08) ≤1024 the new lead opens on its own page, ready to call; Back returns to the listing as it was */
              if (openAfterCreate) router.push(withFrom(`/leads/${id}`, here()))
            } else if (leadId) {
              await updateLead(leadId, { ...data, customValues: extras?.customValues })
              snackbar({ message: 'Changes saved' })   // (the calm UI build — W-618)
            }
            setLeadForm(null)
            return true
          } catch {
            snackbar({ message: 'Couldn’t save the lead — please try again' })
            return false
          }
        }}
      />
      <DeleteLeadDialog
        leads={deleting ? rows.filter((r) => deleting.includes(r.id)) : null}
        liveLinks={liveLinks}
        onClose={() => setDeleting(null)}
        reason={deleteReason}
        setReason={setDeleteReason}
        onOpenProject={(pid) => { setDeleting(null); router.push(withFrom(`/projects/${pid}`, here())) }}   /* (fix-E, E-10) */
        onDelete={async (picked) => {
          if (deletingRef.current) return
          const ids = picked   // (fix-E, A-09) the dialog named the leads with a project and left them out
          setDeleting(null)
          if (ids.length === 0) return
          deletingRef.current = true
          try {
            const refused = await deleteLeads(ids, deleteReason)
            /* (Projects round 7, Q-27) a lead with a project refuses: the snackbar says so and opens the project when there is one lead */
            if (refused) {
              const pid = refused.projectId
              snackbar({ message: couldnt('delete', refusalOf(refused.error)), ...(pid ? { actionLabel: 'Open project', onAction: () => router.push(withFrom(`/projects/${pid}`, here())) } : {}) })
              return
            }
            setSelected((prev) => { const n = new Set(prev); for (const id of ids) n.delete(id); return n })   /* (REG-610) */
          } catch {
            snackbar({ message: 'Couldn’t delete — please try again' })
            return
          } finally {
            deletingRef.current = false
          }
          snackbar({
            message: ids.length === 1 ? 'Lead deleted' : `${ids.length} leads deleted`,
            actionLabel: 'Undo',
            onAction: async () => {
              try {
                const n = await restoreLeads(ids)
                if (n === 0) snackbar({ message: ids.length === 1 ? 'This lead was already deleted forever' : 'These leads were already deleted forever' })
                else if (n < ids.length) snackbar({ message: `${n} of ${ids.length} leads restored — the rest were already deleted forever` })
              } catch {
                snackbar({ message: 'Couldn’t restore — please try again' })
              }
            },
          })
        }}
      />
      <FiltersModal open={filtersOpen} value={filters} team={team} now={nowTick} sources={sources} onClose={() => setFiltersOpen(false)} onApply={setFilters}
                    withSort={mobile || view !== 'table'}   /* (the calm UI build — 2-43) the table's heads sort */
                    resultCount={filtered.length} />   {/* (leads on the move, A-11) the phone sheet's Done says what the live filters leave */}
      <ReviewSheet
        open={reviewOpen}
        rows={review}
        now={nowTick}
        onClose={() => setReviewOpen(false)}
        onApprove={async (ids) => {
          try {
            const { approved, flagged } = await approveImportRows(ids)
            const already = ids.length === 1 ? 'This lead was already reviewed' : 'These leads were already reviewed'
            const done = approved === 1 ? 'Lead approved and added to your leads' : `${approved} leads approved and added to your leads`
            const flaggedMsg = flagged === 1 ? 'Flagged as a duplicate — review it before approving' : `${flagged} flagged as duplicates — review them before approving`
            snackbar({ message: approved === 0 && flagged === 0 ? already
              : approved === 0 ? flaggedMsg
              : flagged > 0 ? `${done} · ${flagged} flagged as duplicate${flagged === 1 ? '' : 's'}` : done })
            return true
          } catch { snackbar({ message: 'Couldn’t approve — please try again' }); return false }
        }}
        onReject={async (ids) => {
          try {
            const n = await rejectImportRows(ids)
            snackbar({ message: n === 0 ? (ids.length === 1 ? 'This lead was already reviewed' : 'These leads were already reviewed') : n === 1 ? 'Lead rejected' : `${n} leads rejected` })
            return true
          } catch { snackbar({ message: 'Couldn’t reject — please try again' }); return false }
        }}
        onMerge={async (rowId, picks) => {
          try {
            const ok = await mergeImportRow(rowId, picks)
            snackbar({ message: ok ? 'Merged into the existing lead' : 'This lead can no longer be merged — approve it as a new lead' })
            return ok
          } catch { snackbar({ message: 'Couldn’t merge — please try again' }); return false }
        }}
      />
      <ImportWizard
        open={importOpen}
        onClose={() => setImportOpen(false)}
        sources={importSources} batchSources={liveSources}   /* (UX audit L4) what a Lead Source cell is read against · step 2's one source */
        team={team.map((m) => ({ name: m.name, email: m.email, phone: m.phone }))}   /* (UAT round 2026-11-02, row 607) a read enquiry never takes a member's own details for the client's */
        onAssign={canAssignImports ? openImportAssign : undefined}   /* (UX audit L5) "Assign these n" */
        onReview={openReviewFromImport}   /* (UX audit L5) "Review n duplicates" */
        onImport={async (payload) => {
          try { return await importLeads(payload) }
          catch { snackbar({ message: 'Couldn’t import the file — please try again' }); return null }
        }}
        onDone={(r) => {
          setImportOpen(false)
          /* (UX audit L5) The snackbar carries the next step: Assign for leads that arrived, Review for what waits in the queue. */
          const dups = r.duplicates + r.flagged
          const review = { actionLabel: 'Review', onAction: openReviewFromImport }
          snackbar(r.destination === 'listing'
            ? (r.approved === 0 && dups > 0
                ? { message: `${dups} possible duplicate${dups === 1 ? '' : 's'} sent to review`, ...review }
                : { message: `${r.approved} lead${r.approved === 1 ? '' : 's'} added to your listing`, ...(canAssignImports && r.leadIds.length > 0 ? { actionLabel: 'Assign', onAction: () => openImportAssign(r.leadIds) } : dups > 0 ? review : {}) })
            : { message: `${r.imported} lead${r.imported === 1 ? '' : 's'} ready for review`, ...(r.imported > 0 ? review : {}) })
        }}
      />
      <DeletedLeadsSheet
        open={deletedOpen}
        deleted={deleted}
        onClose={() => setDeletedOpen(false)}
        onRestore={async (ids) => {
          try {
            const n = await restoreLeads(ids)
            snackbar({ message: n === 0 ? 'Already restored' : n === 1 ? 'Lead restored' : `${n} leads restored` })
          } catch { snackbar({ message: 'Couldn’t restore — please try again' }) }
        }}
        onDeleteForever={async (ids) => {
          try { purged(await deleteForever(ids), ids.length === 1 ? 'Lead deleted forever' : `${ids.length} leads deleted forever`) }   // (Projects round 7, Q-27 · fix-E, E-09) what stayed, and why
          catch { snackbar({ message: 'Couldn’t delete — please try again' }) }
        }}
        onEmptyTrash={async () => {
          try { purged(await emptyTrash(), 'Deleted leads removed for good') }   // (the calm UI build — 2-31) no "Trash" on screen
          catch { snackbar({ message: 'Couldn’t empty the trash — please try again' }) }
        }}
      />
    </PageReveal>
  )
}


/** (the phone pass 2026-11-29, REG-7276) the heads a phone sorts its cards by from the ⋮, each way, in words (the quotes' `headOrderWords` way) —
    (the phone pass's call q13, Vicky 2026-12-01 — REG-7815) and Stage, now the desk's head sorts it by the journey: New first · Lost first, as
    Quotes' Status says its ends ("Draft first") *(invented copy)* */
const PHONE_SORTS: readonly ['name' | 'stage' | 'lastContact' | 'budget', 'asc' | 'desc', string][] = [
  ['name', 'asc', 'Lead name · A to Z'], ['name', 'desc', 'Lead name · Z to A'],
  ['stage', 'asc', 'Stage · New first'], ['stage', 'desc', 'Stage · Lost first'],
  ['lastContact', 'desc', 'Last contact · newest first'], ['lastContact', 'asc', 'Last contact · oldest first'],
  ['budget', 'desc', 'Budget · highest first'], ['budget', 'asc', 'Budget · lowest first'],
]

export function LeadsWorkspace(props: { rows: LeadRow[]; team: Member[]; now: number; deleted: DeletedLead[]; review: ReviewRow[]; urlView: ListingView | null; stageMovement: StageMovement; sources: string[]; liveSources: string[]; importSources: string[]; viewer: Viewer; leadReasons: LeadReasons; customFields: CustomFieldDef[]; memberStats: MemberStats; hangout?: { id: string; leadIds: string[] } | null }) {
  return <Workspace {...props} />
}
