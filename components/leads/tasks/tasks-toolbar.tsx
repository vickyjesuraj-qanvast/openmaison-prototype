'use client'

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useParams, usePathname } from 'next/navigation'
import { QuoteTasksDialog } from '@/components/projects/schedule/suggest-tasks-dialog'   // (parity map, TD-022) P-E's one entry
import { readQuoteTaskSuggestions } from '@/app/projects/schedule-actions'
import { Button, SegmentedButton, SegmentedButtonItem } from '@/components/ds'
import { Dropdown, DropdownDivider, DropdownItem, DropdownLabel, MENU_WIDTH } from '@/components/leads/dropdown'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { ScopePill } from '@/components/om/scope-pill'
import { NeedsStrip, type NeedPill } from '@/components/leads/needs-strip'
import { SegmentedIconToggle } from '@/components/om/segmented'
import { Tooltip } from '@/components/om/tooltip'
import { ToolbarSearch } from '@/components/om/toolbar-search'
import { useSheetLayout } from '@/components/om/sheet'
import { useMediaQuery } from '@/lib/breakpoint'
import { TASK_SCOPE_LABEL, TASK_SCOPES_IN_PILL, TASK_SOURCE_IN, TASK_SOURCE_LABEL, type TaskScope, type TaskSource } from '@/lib/leads/task-filters'
import { TASK_GROUP_BY_LABEL, groupedWords, type TaskGroupBy } from '@/lib/leads/task-groups'
import type { TodoView } from '@/lib/leads/todo-prefs'
import styles from './tasks-toolbar.module.css'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import { UsualTodosItem, useUsualTodos } from './usual-todos'   // (To-dos round 2, 2026-11-20 — D12) your usual to-dos

export type TasksMenuAction = 'saveAll' | 'manage' | 'export' | 'deleteAll'
/** (the studio knobs 2026-11-27 — call 10) a touch tablet held upright: the bar's All · Leads · Projects lives in the scope pill there */
const UPRIGHT_TOUCH = '(hover: none) and (min-width: 768px) and (max-width: 1024px) and (orientation: portrait)'
export type TasksToolbarProps = {
  /** (REG-735) The list is empty (not filtered): only the title and ⋮ — the empty card carries the ways in, and search, Filters and
      the columns have nothing to act on yet. The first record brings them back. */
  bare?: boolean
  query: string
  onQuery: (q: string) => void
  /** New task ▾ (902:26678; the calm UI build 2026-10-27, W-021): Blank task · From a template. */
  onAdd: (kind: 'new' | 'template') => void
  onFilter: () => void
  /** The rail's Tasks page (REG-466): the scope chip in place of the "All Tasks" title, and a search placeholder that names the lead.
      (To-dos round 2, D5) `default` — the member's own default (a Designer's My to-dos, everyone else's All): the pill's applied dot shows
      only off it (REG-5658: no "View all" beside it). */
  scope?: { value: TaskScope; onChange: (s: TaskScope) => void; count: number; default?: TaskScope
    /** (round 19 · LD-30) Open to-dos · All to-dos — the scope All's two readings, by the studio's `listsOpenOn` (its `default` first in the menu). */
    whole?: { value: 'open' | 'all'; default: 'open' | 'all'; onChange: (w: 'open' | 'all') => void } }
  /** (UX audit 2026-09-30, T5 · T4) The rail page's to-do chips after the scope pill — "Overdue · 3" · "Due today · 2" · "Unassigned · 5": the
      house ScopePill's attention tone (REG-666), shown only while something waits; a press narrows the list to it, a second press lets go.
      (To-dos round 2, D6) The caller steps them aside while the list is grouped by due date — the heads carry their counts — unless one is on. */
  todos?: { key: string; label: string; short: string; icon: string; selected: boolean; onClick: () => void }[]
  /** (round 19 · LD-M1, LD-06) "Approvals · n" — Owners' and Admins' decisions that wait, first in the "needs me" strip, wearing the approval mark's tone;
      it opens what it opened (the Dashboard's Needs your OK, with the way back). Shown only while n > 0; replaces the lavender sentence. */
  approvals?: { count: number; onOpen: () => void }
  searchPlaceholder?: string
  /** Column settings (REG-454) — omitted on a phone, where the cards place every cell themselves, and on the Kanban (no columns to set). */
  onColumns?: () => void
  /** Number of active filter groups — badge on the filter button (listing pattern). */
  filterCount: number
  /** Header kebab (902:27154): Save as a template · Templates · Export all… · Delete all. */
  onMenu: (action: TasksMenuAction) => void
  /** (REG-466) On the rail's Tasks page Add Task and the kebab sit in the page header, as the Leads header carries Add Lead and its kebab. */
  inHeader?: boolean
  /** (simplify S-03 · S-06) On a project: the Tasks group's view switch (All tasks · Compliance) in the "All Tasks" title's place. */
  views?: ReactNode
  /** (To-dos round 2, D3) "Grouped by due date ▾" — the house scope pill right after the place's scope pill, or first in a tab's left; its menu
      is the place's choices (`groupByChoices`). */
  group?: { value: TaskGroupBy; choices: readonly TaskGroupBy[]; onChange: (g: TaskGroupBy) => void }
  /** (the studio knobs 2026-11-27 — call 10) All · Leads · Projects in the bar, beside the scope pill — the 17 Nov handoff's control (gaps build,
      package C — 16; the restore's R-89), OpenMaison's standard. Passed only where the studio's `todos.source_control` is `bar` and the role opens
      projects; a studio on `filters` (Urban Home Design) has it in Filters › Lead or project instead — never both. On a phone, and where the bar
      can't hold it, it is the scope pill's second group and the pill says it ("All to-dos in projects"). */
  source?: { value: TaskSource; onChange: (s: TaskSource) => void }
  /** (To-dos round 2, D2) List · Kanban — the Leads listing's control, at the end after Column settings; omitted where the Kanban isn't offered
      (a phone, a tablet held upright). */
  view?: { value: TodoView; onChange: (v: TodoView) => void }
  /** (REG-6365) whether ⋮ › Templates opens for the viewer — passed on to `TasksMoreButton` */
  templates?: boolean
}

/**
 * New task ▾ (902:26678): Blank task · From a template (the calm UI build 2026-10-27, 1-11 · 2-13 · 3-12, W-007 · W-021 — one create verb,
 * "New …", sentence case; was Add Task ▾: Create New Task · Use Template). On the tab the primary outlined button with a trailing chevron; in
 * the rail page's header the Leads header's filled primary with the plus. ≤767 (REG-354) the glyph alone — the menu, its title and every
 * action behind it are the same.
 * (To-dos round 2, 2026-11-20 — D12) On a lead's or a project's To-dos, when the member has marked their usual to-dos, the menu opens on them:
 * "Your usual to-dos · 5" over the steps' titles, a rule, then Blank to-do · From a template (todo-c3-usual.png); the menu takes the house
 * width for rows with a description (MENU_WIDTH.detail). The usual set comes from the list's `UsualTodosProvider` (./usual-todos.tsx).
 */
export function AddTaskButton({ onAdd, header = false }: { onAdd: (kind: 'new' | 'template') => void; header?: boolean }) {
  const [open, setOpen] = useState(false)
  const sheet = useSheetLayout({ sideways: false })   // (round 19, F-7) not sideways: the one-row toolbar is a ≤767 stylesheet; held sideways the tablet's toolbar has the width
  const T = wordsFor('todo')
  const offer = useUsualTodos()
  const usual = offer?.offered ? offer.usual : null
  const pick = (fn: () => void) => () => { setOpen(false); fn() }
  /* (parity map, TD-022 — P-E) on a project's Tasks, a third way in: Suggest tasks from the quote — offered only once the project has a signed
     quote with lines to suggest from (read once, quietly; nothing shows while it reads or when it can't) */
  const pathname = usePathname()
  const params = useParams<{ id?: string | string[] }>()
  const projectId = pathname?.startsWith('/projects/') && typeof params?.id === 'string' ? params.id : null
  const [fromQuote, setFromQuote] = useState(false)
  const [quoteOpen, setQuoteOpen] = useState(false)
  useEffect(() => {
    if (!projectId) return
    let live = true
    void readQuoteTaskSuggestions(projectId).then((r) => { if (live) setFromQuote(!('error' in r) && !!r.quote && r.groups.length > 0) }, () => { if (live) setFromQuote(false) })
    return () => { live = false }
  }, [projectId])
  return (
    <span className={styles.menuWrap}>
      {sheet ? (
        <Tooltip label={`New ${T.one}`} disabled={open} shortcut="create">
          <IconButton icon="add" label={`New ${T.one}`} variant={header ? 'filled' : 'primary'} aria-haspopup="menu" aria-expanded={open} data-kb="create" data-kb-label={`New ${T.one}`} onClick={() => setOpen((o) => !o)} />
        </Tooltip>
      ) : header ? (
        <Button iconStart={<Icon name="add" size={20} />} aria-haspopup="menu" aria-expanded={open} data-kb="create" data-kb-label={`New ${T.one}`} onPress={() => setOpen((o) => !o)}>{`New ${T.one}`}</Button>
      ) : (
        /* (Leads on the move, L4 — C-02) no overlay of ours: the DS button keeps its own box, the icon buttons the house 44 — (the consistency round
           2026-11-25 — A4-08 · R8, REG-6366) a record's tab: "+ New to-do ▾" outlined, its plus first, the chevron because it holds kinds */
        <Button
          variant="primary" appearance="outlined"
          iconStart={<Icon name="add" size={20} />}
          iconEnd={<span className={styles.chev} data-open={open || undefined}><Icon name="keyboard_arrow_down" size={20} /></span>}
          aria-haspopup="menu" aria-expanded={open} data-kb="create" data-kb-label={`New ${T.one}`}
          onPress={() => setOpen((o) => !o)}
        >
          {`New ${T.one}`}
        </Button>
      )}
      <Dropdown open={open} onClose={() => setOpen(false)} align={header ? 'right' : 'left'} sheetTitle={`New ${T.one}`} width={usual ? MENU_WIDTH.detail : undefined}>
        {usual && offer ? <><UsualTodosItem usual={usual} onSelect={pick(offer.apply)} /><DropdownDivider /></> : null}
        <DropdownItem onSelect={pick(() => onAdd('new'))}>{`Blank ${T.one}`}</DropdownItem>
        <DropdownItem onSelect={pick(() => onAdd('template'))}>From a template</DropdownItem>
        {projectId && fromQuote ? <DropdownItem onSelect={pick(() => setQuoteOpen(true))} help="The signed quote’s lines, by section">{`Suggest ${T.many} from the quote`}</DropdownItem> : null}
      </Dropdown>
      {projectId ? <QuoteTasksDialog open={quoteOpen} projectId={projectId} onClose={() => setQuoteOpen(false)} /> : null}
    </span>
  )
}

/** The kebab (902:27154): Save as a template · Templates · Export all… · Delete all (the calm UI build 2026-10-27, W-636 — sentence case, one
    ellipsis; was Save all as Template · Manage Templates · Export all as... · Delete all). (the restore 2026-10-31, R-97) Delete all on every
    caller again — the rail's Tasks page too (the calm build's 1-42 had dropped it there); `deleteAll={false}` stays for a caller that wants it out.
    (To-dos round 2, D3) Its "Group by project" (gaps build, package C — 16) is retired: the "Grouped by …" pill at the top of the list holds
    every grouping, Client among them; a browser that had it on opens Grouped by client (lib/leads/todo-prefs.ts). */
export function TasksMoreButton({ onMenu, deleteAll = true, templates = true, group }: { onMenu: (action: TasksMenuAction) => void; deleteAll?: boolean
  /** (the consistency round 2026-11-25 — A2-02, REG-6365) false: the viewer's menu doesn't open Company › Templates — no Templates row (a door to a gate) */
  templates?: boolean
  /** (the phone pass 2026-11-29 — B3 · B7, REG-7264) On a phone "Grouped by …" leaves the toolbar for this ⋮ — its choices first, as a radio
      group under "Group by" (moved, not removed): the pill had a row of its own there, a second row of chrome over the list. */
  group?: TasksToolbarProps['group'] }) {
  const [open, setOpen] = useState(false)
  const sheet = useSheetLayout({ sideways: false })   // (round 19, F-7) not sideways: the one-row toolbar is a ≤767 stylesheet; held sideways the tablet's toolbar has the width
  const pick = (fn: () => void) => () => { setOpen(false); fn() }
  const grouping = sheet && group ? group : null
  return (
    <span className={styles.menuWrap}>
      <Tooltip label="More options" disabled={open}>
        <IconButton icon="more_vert" label="More options" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="todo-more" />
      </Tooltip>
      <Dropdown open={open} onClose={() => setOpen(false)} align="right" sheetTitle={`All ${wordsFor('todo').many}`}>
        {grouping ? (
          <>
            <DropdownLabel>Group by</DropdownLabel>
            <div role="group" aria-label="Group by" data-testid="todo-group-menu">
              {grouping.choices.map((k) => (
                <DropdownItem key={k} role="menuitemradio" checked={grouping.value === k} onSelect={pick(() => grouping.onChange(k))} testId={`todo-group-${k}`}>{TASK_GROUP_BY_LABEL[k]}</DropdownItem>
              ))}
            </div>
            <DropdownDivider />
          </>
        ) : null}
        <DropdownItem onSelect={pick(() => onMenu('saveAll'))}>Save as template</DropdownItem>
        {templates ? <DropdownItem onSelect={pick(() => onMenu('manage'))}>Templates</DropdownItem> : null}
        <DropdownItem onSelect={pick(() => onMenu('export'))}>Export all…</DropdownItem>
        {deleteAll ? <DropdownItem tone="danger" onSelect={pick(() => onMenu('deleteAll'))}>Delete all</DropdownItem> : null}   {/* (REG-728) the row's own tone */}
      </Dropdown>
    </span>
  )
}

/** (To-dos round 2, D3) "Grouped by due date ▾" — the house scope pill and its menu of the place's groupings (Due date · Client · None on the
    To-dos place; Due date · None on a lead's tab; Due date · Milestone · None on a project's). It says its value in words, so it wears no dot. */
function GroupPill({ group }: { group: NonNullable<TasksToolbarProps['group']> }) {
  const [open, setOpen] = useState(false)
  return (
    <span className={styles.groupWrap} data-testid="todo-group">
      <ScopePill label={groupedWords(group.value)} open={open} onClick={() => setOpen((o) => !o)} />
      <Dropdown open={open} onClose={() => setOpen(false)} align="left" sheetTitle="Group by">
        {group.choices.map((k) => (
          <DropdownItem key={k} role="menuitemradio" checked={group.value === k} onSelect={() => { setOpen(false); group.onChange(k) }} testId={`todo-group-${k}`}>{TASK_GROUP_BY_LABEL[k]}</DropdownItem>
        ))}
      </Dropdown>
    </span>
  )
}

/**
 * Lead Details › Tasks — toolbar row (902:26378 "Section items", spec 01-listing-table.txt):
 * "All tasks" · New task (primary outlined, trailing chevron) · Search 280 · Filters · kebab.
 * Menus toggle on their own trigger (REG-153); every icon-only control carries a Tooltip (REG-75).
 * (To-dos round 2, D6 — his word 2026-11-20) The Leads listing's shape: the scope · "Grouped by …" | search · Filters · Column settings ·
 * List · Kanban. The All · Leads · Projects segment left the bar for Filters › "Lead or project" (the badge counts it, `?source=` lands on it);
 * on a tab the "Grouped by …" pill stands first in the left, where "All to-dos" stood (the heading stays for a screen reader, and on a phone,
 * where the pill takes a line of its own).
 */
export function TasksToolbar({ query, onQuery, onAdd, onFilter, onColumns, filterCount, onMenu, scope, todos, approvals, searchPlaceholder, inHeader = false, bare = false, views, group, view, templates = true, source }: TasksToolbarProps) {
  const [scopeOpen, setScopeOpen] = useState(false)
  const sheet = useSheetLayout({ sideways: false })   // (round 19, F-7) not sideways: the one-row toolbar is a ≤767 stylesheet; held sideways the tablet's toolbar has the width
  /* (Dane's Tasks review, 2026-10-27) a finger can't hover a chip to read its tooltip: on a phone and a touch tablet the to-do chips say their
     words ("Overdue · 9") and sit in one row that swipes sideways when they don't all fit */
  const pick = (fn: () => void) => () => { setScopeOpen(false); fn() }
  /* (pending modules S46C · H4) The to-do chips don't always fit beside the scope and the search — an expanded rail, a 1280 screen: then every
     chip says only its glyph and count (its words stay its name and its tooltip), and the full words come back once the row has room for them.
     Measured, never guessed. (the calm UI build 2026-10-27, 1-27 · T-15) Never on a phone: there the chips have a line of their own and keep
     their words — a clock and a number don't say "overdue". */
  const wrapRef = useRef<HTMLSpanElement>(null)
  /* (the studio knobs 2026-11-27 — call 10) …and with All · Leads · Projects back in the bar there is a second step: where even the counts don't
     fit (a 1280 screen, an expanded rail, a tablet), the switch folds into the scope pill's menu — the phone's place for it — and the pill says
     what it holds. `fit`: 0 = every word · 1 = the chips say their counts · 2 = the switch is in the pill too. Each step remembers the room the
     step before needed, and comes back when the row has it. */
  const [fit, setFit] = useState<0 | 1 | 2>(0)
  const fitRef = useRef<0 | 1 | 2>(0)
  const needRef = useRef<[number, number]>([0, 0])
  const hasSource = !!source && !sheet
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el || !hasSource) return
    const last: 1 | 2 = hasSource ? 2 : 1
    const step = (n: 0 | 1 | 2) => { fitRef.current = n; setFit(n) }
    const measure = () => {
      const at = fitRef.current
      if (at < last && el.scrollWidth > el.clientWidth + 1) { needRef.current[at as 0 | 1] = el.scrollWidth; step((at + 1) as 1 | 2) }
      else if (at > 0 && el.clientWidth >= needRef.current[(at - 1) as 0 | 1]) step((at - 1) as 0 | 1)
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [hasSource, fit])
  /* in the pill's menu: always on a phone (the handoff's way), and at a desk or a tablet once the bar can't hold the switch */
  /* …and on a touch tablet held upright (768), where the bar wraps instead of overflowing: the switch there made the bar three lines (scope ·
     switch · group / the tools / the chips) — in the pill it is two, as the bar was before */
  const uprightTouch = useMediaQuery(UPRIGHT_TOUCH)
  const sourceInPill = !!source && (sheet || uprightTouch || fit >= 1)

  /* (To-dos round 2, D5) The pill's applied dot shows only off the member's own default — a Designer opens on My to-dos (no dot there).
     (REG-5658, Vicky 2026-11-21) No "View all" beside the pill (the Leads listing's, Dane's UAT 1.05 — reversed on both): the pill's own menu
     opens on All to-dos, its first row, which does the same. */
  const home = scope?.default ?? 'all'
  /* (the studio knobs 2026-11-27 — call 10) …and while the pill holds Leads · Projects too, off All there (the handoff's rule on a phone) */
  const pillScoped = !!scope && (scope.value !== home || (scope.value === 'all' && !!scope.whole && scope.whole.value !== scope.whole.default) || (sourceInPill && !!source && source.value !== 'all'))
  const T = wordsFor('todo')

  /* (the phone pass 2026-11-29 — B3 · B7, REG-7264) a phone keeps "Grouped by …" in the ⋮ (TasksMoreButton's Group by) — one row of chrome */
  const groupPill = group && !bare && !sheet ? <GroupPill group={group} /> : null
  /* (round 19 · LD-M1 — replaces the chips beside the scope pill, LD-05) the "needs me" strip under the header: Approvals · Overdue · Today · Upcoming ·
     Unassigned, each spelled out at every width (the old chips said an icon and a bare number at a desk), a press narrows the list to it and a
     second lets go; one sideways rail on a phone. (To-dos round 2, D6) the caller still steps the due ones aside while grouped by due date. */
  const strip: NeedPill[] = [
    ...(approvals && approvals.count > 0 ? [{ key: 'approvals', label: `Approvals · ${approvals.count}`, selected: false, onClick: approvals.onOpen, tone: 'approval' as const, icon: 'approval', testId: 'tasks-approvals' }] : []),
    ...(todos ?? []).map((t) => ({ key: t.key, label: t.label, selected: t.selected, onClick: t.onClick, testId: `task-todo-${t.key}` })),
  ]

  return (
    <div className={styles.stack}>
    {bare ? null : <NeedsStrip pills={strip} />}
    <div className={styles.bar} data-grouped={groupPill ? '' : undefined}>
      {scope && !bare ? (
        /* (REG-466) The rail's Tasks page: the listing's "All leads ▾" chip — All to-dos · My to-dos · General to-dos, with the open count.
           (REG-729) The house scope pill (components/om/scope-pill), as the listing's: the applied dot off the member's default (REG-295 · D5),
           the 4% hover. (the calm UI build 2026-10-27, 1-06 · 1-25 · T-07) The count the house way, "Label · n"; Unassigned left the pill for
           its chip (TASK_SCOPES_IN_PILL). */
        <span className={styles.scopeWrap} ref={wrapRef}>
          {/* (Dane's Tasks review, 2026-10-27) the pill and its menu in their own box: where the chips take a line of their own the scope box
              steps aside (`display: contents`) and the menu lost its anchor — on a touch tablet it opened ~4,000px down the page */}
          <span className={styles.pillWrap}>
          <ScopePill label={`${scope.value === 'all' && scope.whole?.value === 'open' ? `Open ${T.many}` : TASK_SCOPE_LABEL[scope.value]}${source && sourceInPill ? TASK_SOURCE_IN[source.value] : ''} · ${scope.count}`} open={scopeOpen}
                     scoped={pillScoped} onClick={() => setScopeOpen((o) => !o)} />
          <Dropdown open={scopeOpen} onClose={() => setScopeOpen(false)} align="left" sheetTitle="Show">
            {[...TASK_SCOPES_IN_PILL, ...(TASK_SCOPES_IN_PILL.includes(scope.value) ? [] : [scope.value])].map((k) => (k === 'all' && scope.whole ? (
              /* (round 19 · LD-30) the first row is two: the studio's default reading first (Leads' pill does the same) */
              (scope.whole.default === 'open' ? (['open', 'all'] as const) : (['all', 'open'] as const)).map((w) => (
                <DropdownItem key={`all-${w}`} role="menuitemradio" checked={scope.value === 'all' && scope.whole?.value === w} onSelect={pick(() => scope.whole?.onChange(w))} testId={`task-whole-${w}`}>{w === 'open' ? `Open ${T.many}` : TASK_SCOPE_LABEL.all}</DropdownItem>
              ))
            ) : (
              <DropdownItem key={k} role="menuitemradio" checked={scope.value === k} onSelect={pick(() => scope.onChange(k))}>{TASK_SCOPE_LABEL[k]}</DropdownItem>
            )))}
            {/* (the studio knobs 2026-11-27 — call 10; the handoff's phone sheet, the calm UI build 1-26) the pill's second group: whose to-dos */}
            {source && sourceInPill ? <><DropdownDivider /><div role="group" aria-label={`Whose ${T.many}`} data-testid="task-source-menu">{(Object.keys(TASK_SOURCE_LABEL) as TaskSource[]).map((k) => (
              <DropdownItem key={`src-${k}`} role="menuitemradio" checked={source.value === k} onSelect={pick(() => source.onChange(k))} testId={`task-source-${k}`}>{k === 'all' ? 'Leads and projects' : TASK_SOURCE_LABEL[k]}</DropdownItem>
            ))}</div></> : null}
          </Dropdown>
          </span>
          {/* (the studio knobs 2026-11-27 — call 10) All · Leads · Projects, 8 after the scope pill as at the handoff — the DS segmented button, the
              control the handoff drew (Vicky's call 10: the standard keeps it in the bar; "segmented controls only for views" was weighed there) */}
          {source && !sourceInPill ? (
            <span className={styles.source} data-testid="task-source">
              <SegmentedButton aria-label={`Whose ${T.many}`} selectedKeys={[source.value]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k === 'all' || k === 'leads' || k === 'projects') source.onChange(k) }}>
                {(Object.keys(TASK_SOURCE_LABEL) as TaskSource[]).map((k) => <SegmentedButtonItem key={k} id={k}>{TASK_SOURCE_LABEL[k]}</SegmentedButtonItem>)}
              </SegmentedButton>
            </span>
          ) : null}
          {/* (To-dos round 2, D3 · D6) "Grouped by …" right after the scope, then the to-do chips when they stand — one line of their own on a phone */}
          {groupPill ? <span className={styles.groupLine}>{groupPill}</span> : null}
        </span>
      ) : (
        <span className={styles.tabLeft}>
          {views}
          {/* (To-dos round 2, D3) a tab: the pill first in the left, where "All to-dos" stood — the heading stays for a screen reader (and on a
              phone, where the pill takes a line of its own under it) */}
          {views ? null : <h2 className={styles.title} data-quiet={groupPill ? '' : undefined}>{`All ${wordsFor('todo').many}`}</h2>}
          {groupPill ? <span className={styles.groupLine}>{groupPill}</span> : null}
        </span>
      )}
      <div className={styles.actions}>
        {bare ? null : (<>
        <ToolbarSearch query={query} onQuery={onQuery} placeholder={searchPlaceholder ?? 'Search title, member, tag…'} label={`Search ${wordsFor('todo').many}`} />
        <span className={styles.filterWrap}>
          <Tooltip label="Filters" shortcut="filters">
            <IconButton icon="filter_list" data-kb="filters" data-kb-label="Filters" label={filterCount ? `Filters (${filterCount} active)` : 'Filters'}
                        onClick={onFilter} selected={filterCount > 0} />
          </Tooltip>
          {filterCount > 0 ? <span className={styles.filterBadge} aria-hidden>{filterCount}</span> : null}
        </span>
        {onColumns ? (
          /* Column settings (REG-454): the same drawer as the leads listing, after Filters — hidden ≤767 where the cards place every cell. */
          <Tooltip label="Column settings">
            <IconButton icon="tune" label="Column settings" onClick={onColumns} />
          </Tooltip>
        ) : null}
        {view ? (
          /* (To-dos round 2, D2) List · Kanban — the Leads listing's toggle and its words; (REG-713) V presses the view you are not on */
          <span className={styles.viewWrap} data-kb="view" data-testid="todo-view">
            <SegmentedIconToggle label="View" value={view.value} onChange={(v) => view.onChange(v === 'kanban' ? 'kanban' : 'list')}
              options={[{ value: 'list', icon: 'view_list', label: 'List view' }, { value: 'kanban', icon: 'view_kanban', label: 'Kanban view' }]} />
          </span>
        ) : null}
        {/* (the consistency round 2026-11-25 — A4-08 · R8, REG-6366) a record's tab carries its create at the right end of the toolbar — after
            search, Filters, Column settings and the view — then ⋮; it stood first, before the search */}
        {inHeader ? null : <AddTaskButton onAdd={onAdd} />}
        </>)}
        {inHeader ? null : <TasksMoreButton onMenu={onMenu} templates={templates} group={bare ? undefined : group} />}
      </div>
    </div>
    </div>
  )
}
