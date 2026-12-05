import { Fragment, type ReactNode } from 'react'
import { Bone, EmptyCardGhost, NeedsStripGhost } from '@/components/shell/skeleton'
import { GhostTable, Line, Slot, Words, cycle, phoneOnly } from '@/components/shell/ghost-kit'
import { GhostFolderGroup } from '@/components/company/templates/library-gallery.skeleton'
import { useFirstRunShape, useSeedFlag, useViewerShape } from '@/lib/ghost-shape'   // (pending modules S06) Accounting's Files ghost
import { USUAL_SHAPE_KEY } from '@/lib/leads/usual-todos'   // (To-dos round 2, 2026-11-20 — D12)
import { usePathname } from 'next/navigation'   // (S42 audit C-19)
import { ACTIONS_TRAIL } from '@/components/om/table-columns'
import tasksBar from '@/components/leads/tasks/tasks-toolbar.module.css'
import quotesBar from '@/components/leads/quotes/quotes-toolbar.module.css'   // (responsive audit W6, W5-33) the Quotes bar's own classes — its to-do line
import quotesTable from '@/components/leads/quotes/quotes-table.module.css'   // (the calm Quotes list 2026-11-21) `ghostRest`: what waits for the pointer at a desk
import filesBar from '@/components/leads/files/files-toolbar.module.css'
import filesGrid from '@/components/leads/files/files-grid.module.css'
import notesBar from '@/components/leads/notes/notes-toolbar.module.css'
import notes from '@/components/leads/notes/lead-notes.module.css'
import notesList from '@/components/leads/notes/notes-list.module.css'
import pane from '@/components/leads/notes/pane-toolbar.module.css'
import quest from '@/components/leads/questionnaire/lead-questionnaire.module.css'
import qCard from '@/components/leads/questionnaire/question-card.module.css'
import summary from '@/components/leads/questionnaire/summary-card.module.css'
import activity from '@/components/leads/activity/lead-activity.module.css'
import tl from '@/components/om/timeline.module.css'   // (activity by date 2026-10-24) the house timeline the desk's feed draws
import chipRow from '@/components/om/chips.module.css'
import emptyStyles from '@/components/om/empty-state.module.css'   // (pending modules S23)
import tasksTable from '@/components/leads/tasks/tasks-table.module.css'   // (Leads on the move, L4 — REG-708 at every width)
import taskCard from '@/components/leads/tasks/task-card.module.css'
import quick from '@/components/leads/tasks/quick-add.module.css'
import meetingsTable from '@/components/meetings/meetings-table.module.css'
import meetingsBar from '@/components/meetings/meetings-toolbar.module.css'   // (the phone pass 2026-11-29, REG-7265) the phone row's pill-first ghost
import { knobOf, wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import { studioTodoGroup, useTodoGroup, useTodoView, type TodoPlace } from '@/lib/leads/todo-prefs'   // (To-dos round 2, D14) the view and grouping this browser remembers

import type { TaskGroupBy } from '@/lib/leads/task-groups'

/** (Vicky's pending calls 2026-11-25, R10-1 — "Chips on every list") a list's state is the outlined DS Tag now: its box, 20 tall, as wide as the
    chip's capitals — the ghost draws it where it drew the word */
const chipBone = (w: number) => <Bone w={w} h={20} r="var(--om-radius-1)" />

/**
 * (REG-708) The lead's tabs, each its own ghost body under the lead's frame (DetailSkeleton): the tab's toolbar on the tab's own classes (its
 * title in the tab's words, its tools folding as the real ones fold — the search into its glyph at ≤1024, New ▾ on a phone), then the tab's
 * body — the Tasks, Quotes and Contracts tables at their own tracks and row heights (cards on a phone), the Files folders and tiles, the Notes
 * list and pane, the question cards beside the summary, the Activity feed. `[tab]/loading.tsx` and the lead's PageReveal draw the same one.
 * (simplify S-03) On a project the same bodies take `title` — the group's view switch's ghost (components/projects/project-views-ghost.tsx)
 * in the title's place, as the page draws it; the lead's own tabs pass none and draw exactly as before.
 */

/** A tab toolbar: the tab's own bar, its title in the tab's words (or `head` — a project's view switch), its tools. */
function Bar({ bar, title, words, head, children }: { bar: string | undefined; title: string | undefined; words: string; head?: ReactNode; children: React.ReactNode }) {
  return <div className={bar}>{head ?? <Words as="h2" className={title}>{words}</Words>}<span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>{children}</span></div>
}

const TASK_W = [180, 140, 210, 160, 190, 120]
/** (T5 · T4) The /tasks to-do chips as the demo studio's All Tasks draws them: "Overdue · n" · "Due today · n" · "Unassigned · n" — (To-dos
    round 2, D6) shown only where the list isn't grouped by due date (the heads carry their counts there). */
/** (r19 triage — a bug fix) the To-dos page's needs strip (round 19 · LD-M1): "Approvals · n", then "Overdue · n" · "Today · n" · "Unassigned · nn", as the demo's /tasks draws them at 1440 — the to-do pills left the bar for the strip, so the bar's chip bones stay only where no strip is drawn */
const STRIP_W = { approvals: 149, todos: [112, 96, 140] }
const TODO_W = [138, 122, 167]   // (the calm UI build 2026-10-27) "Overdue · n" · "Today · nn" · "Unassigned · nn", as the demo's /tasks draws them 
/** (To-dos round 2, D3) The "Grouped by …" pill's widths, as the house scope pill draws each (measured at 1440, 2026-11-20). */
const GROUP_W: Record<TaskGroupBy, number> = { due: 199, client: 178, milestone: 206, none: 142 }
/** (D4) Where a grouped list's heads fall in the ghost's rows — Overdue · Today · Next 7 days · Later on the demo's lists. */
const GROUP_AT = [0, 2, 5, 9]
/** (the studio knobs 2026-11-27 — call 10) the bar's All · Leads · Projects switch, as the DS segmented button draws it */
const SOURCE_W = 208
/** (D14) Which place a to-do ghost is for: the To-dos place, a project's tab, a lead's tab. */
function useTodoPlace(studio: boolean): TodoPlace {
  const path = usePathname() ?? ''
  return studio ? 'studio' : path.startsWith('/projects/') ? 'project' : 'lead'
}

/** The lead's Tasks tab — or (`studio`) the rail's Tasks page body: the scope chip in the title's place, no Add Task (it is the header's), and
    the Lead column after the title (REG-466). (UX audit 2026-09-30, T5 · T4) the page's to-do chips after the scope chip — Overdue · Due today ·
    Unassigned, at their own widths (their count alone below 1025).
    (To-dos round 2, D14 — his word 2026-11-20) It draws the view and the grouping this browser remembers for the place: the "Grouped by …"
    pill, the group heads between the rows (and the phone's cards), the For column away while grouped by client, Creator and Status resting in
    Column settings (D7) — or the Kanban's columns where the Kanban is offered. */
export function TasksTabGhost({ studio = false, strip = false, rows = 5, title, sources = true }: { studio?: boolean; /** (round 19, LD-M1) the "needs me" strip's pill row above the scope row — the studio's To-dos page */ strip?: boolean; rows?: number; title?: ReactNode
  /** (S43E W6-02) the To-dos place's Leads · Projects — only for a role that opens projects. (To-dos round 2, D6) whose to-dos became a filter;
      (the studio knobs 2026-11-27 — call 10) the bar draws the switch again where the studio keeps it there (`todos.source_control` = bar) */ sources?: boolean }) {
  /* (the studio knobs 2026-11-27 — calls 8 · 10 · 11) the ghost reads the studio's knobs as the page does: the grouping a list opens on where this
     browser remembers none, the switch in the bar, Creator and Status on the table */
  const sourceInBar = studio && sources && knobOf('todos.source_control') === 'bar'
  const colsShown = knobOf('todos.columns_at_rest') === 'shown'
  const place = useTodoPlace(studio)
  /* (call 11) what the standard's table rests below a window width (tasks-table.tsx SHOWN_RESTS): the ghost leaves the same cells out by CSS */
  const restClass: { creator?: string; status?: string; tags?: string } = !colsShown ? {} : place === 'studio' ? { creator: tasksTable.ghostBelow1440, tags: tasksTable.ghostBelow1600 } : place === 'project' ? { status: tasksTable.ghostBelow1440, creator: tasksTable.ghostBelow1600, tags: tasksTable.ghostBelow1680 } : { tags: tasksTable.ghostBelow1440 }
  const by = useTodoGroup(place) ?? studioTodoGroup()
  const kanban = useTodoView(place) === 'kanban'
  const boardBy: TaskGroupBy = by === 'none' ? 'due' : by
  const shown: TaskGroupBy = kanban ? boardBy : by
  const grouped = shown !== 'none'
  const forCol = studio && shown !== 'client'
  const project = place === 'project'
  const groupRow = (r: number) => (grouped && GROUP_AT.includes(r) && r < rows ? (
    <div className={`${tasksTable.groupRow} ${tasksTable.ghostGroup}`} aria-hidden><span className={tasksTable.groupInner}><Bone w={16} h={16} r={4} /><Line w={cycle([64, 44, 84, 40], GROUP_AT.indexOf(r))} lh={20} h={12} /><Line w={4} lh={20} h={4} className={tasksTable.groupDot} /><Line w={14} lh={20} h={10} /></span></div>
  ) : null)
  const pill = <Slot kind="btn" w={GROUP_W[shown]} className={tasksBar.groupGhost} />
  /* (the consistency round 2026-11-25 — A4-08 · R8, REG-6366) a tab's "+ New to-do ▾" at the right end, after the tools and before ⋮ (it stood first) */
  const tools = <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Slot kind="search" /><Slot kind="icon" />{kanban ? null : <Slot kind="icon" desk />}<Slot kind="btn" w={71} desk className={tasksTable.ghostViewToggle} />{studio ? null : <Slot kind="btnFold" w={147} />}{studio ? null : <Slot kind="icon" />}</span>
  return (
    <>
      {studio ? (
        /* (To-dos round 2, D6) the Leads listing's shape: the scope pill · "Grouped by …" (a line of its own on a phone) · the chips only when not
           grouped by due date | search · Filters · Column settings · List · Kanban (a desk's and a sideways tablet's) */
        <div className={strip ? tasksBar.stack : undefined} style={strip ? undefined : { display: 'contents' }}>
          {strip ? <NeedsStripGhost widths={shown === 'due' ? [STRIP_W.approvals] : [STRIP_W.approvals, ...STRIP_W.todos]} /> : null}   {/* (r19 triage — a bug fix) the page's strip: Approvals, then the to-do pills while not grouped by due date */}
          <div className={tasksBar.bar} data-grouped=""><span className={tasksBar.scopeWrap}><Slot kind="btn" w={153} />{sourceInBar ? <Slot kind="btn" w={SOURCE_W} desk className={tasksBar.sourceGhost} /> : null}<span className={tasksBar.groupLine}>{pill}{shown === 'due' || strip || studio ? null : <span className={tasksBar.todos} data-spelled>{TODO_W.map((w, i) => <Slot key={i} kind="btn" w={w} className={sourceInBar ? `${tasksBar.todoGhost} ${tasksBar.todoGhostWide}` : tasksBar.todoGhost} />)}{sourceInBar ? TODO_W.map((_, i) => <Slot key={`f${i}`} kind="btn" w={66} className={tasksBar.todoGhostFold} />) : null}</span>}</span></span>{tools}</div>
        </div>
      ) : (
        /* a tab: the pill first in the left (the heading's place — its words kept on a phone, the pill a line under it) */
        <div className={tasksBar.bar} data-grouped=""><span className={tasksBar.tabLeft}>{title ?? <Words as="h2" className={tasksBar.title}>{`All ${wordsFor('todo').many}`}</Words>}<span className={tasksBar.groupLine}>{pill}</span></span>{tools}</div>
      )}
      {kanban ? (
        /* (D10 · D14) the Kanban where it is offered (a desk, a tablet held sideways): its columns, each a few cards — the list's own ghost below
           stands in where it isn't (a phone, a tablet held upright) */
        <div className={tasksTable.ghostBoard} aria-hidden>
          {Array.from({ length: boardBy === 'client' ? 4 : boardBy === 'milestone' ? 4 : 4 }, (_, c) => (
            <div key={c} className={tasksTable.ghostCol}>
              <span className={tasksTable.ghostColHead}><Line w={cycle([56, 44, 80, 40], c)} lh={20} h={12} /><Line w={22} lh={20} h={10} /></span>   {/* (Vicky's pending calls 2026-11-25, R10-2) the count with its dot */}
              {Array.from({ length: cycle([1, 1, 3, 4], c) }, (_, r) => (
                <div key={r} className={tasksTable.ghostCard}>
                  {studio && boardBy !== 'client' ? <Line w={cycle([132, 116, 148], r + c)} lh={20} h={10} /> : null}
                  <span className={tasksTable.ghostCardTitle}><Bone w={18} h={18} r="50%" /><Line w={cycle([168, 132, 184], r + c)} lh={20} h={12} /></span>
                  <span className={tasksTable.ghostCardFoot}><Line w={cycle([92, 108, 84], r + c)} lh={20} h={10} /><Bone w={24} h={24} r={4} /></span>
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : null}
      <div className={kanban ? tasksTable.ghostListKanban : undefined}>
      {/* (the restore 2026-10-31 — R-90 · R-91 · R-92; the foot "+ New task" row back, Vicky 2026-10-29) — (To-dos round 2, D7) Creator and Status
          rest in Column settings at rest; For says the client and its record (two lines), away while grouped by client */}
      {/* (the Projects polish 2026-11-26, D2) the project's and the To-dos place's Tags column rests below 1440 — the ghost leaves it out there too */}
      <GhostTable className={(studio || project) && !colsShown ? `${tasksTable.ghostDesk} ${tasksTable.ghostTagsRest}` : tasksTable.ghostDesk} head={56} row={48} rows={rows} foot={53} groupBefore={groupRow} cols={[
        { basis: 56, head: null, cell: null },
        { basis: colsShown ? 320 : 450, grow: 1, head: 32, cell: (r) => ({ node: <><Bone w={18} h={18} r="50%" /><Line w={cycle(TASK_W, r)} lh={20} h={12} /></> }) },
        ...(forCol ? [{ basis: 200, head: 24, cell: (r: number) => [cycle([88, 72, 96, 80, 104], r), cycle([124, 72, 116], r)] as [number, number] }] : []),
        ...(project ? [{ basis: 200, head: 64, cell: (r: number) => cycle([96, 120, 84, 0], r) || null }] : []),
        { basis: 160, head: 56, cell: { slot: 'avatar' } },
        ...(colsShown ? [{ basis: 140, head: 52, className: restClass.creator, cell: { node: <><Slot kind="avatar" /><Line w={40} lh={20} h={12} /></> } }] : []),   /* (call 11) Creator: the face and the name — resting where the table rests it */
        { basis: 240, head: 60, cell: (r: number) => cycle([132, 104, 148, 116], r) },   /* (D7) the due day in its short words */
        ...(colsShown ? [{ basis: 118, head: 48, className: restClass.status, cell: (r: number) => ({ node: chipBone(cycle([44, 84], r)) }) }] : []),   /* (call 11) Status, the house chip: OPEN · COMPLETED */
        { basis: colsShown ? 160 : 191, head: 36, className: restClass.tags, cell: (r: number) => cycle([72, 0, 56], r) || null },
        { basis: 48, head: null, cell: null },
      ]} />
      {/* (Leads on the move, L4 — C-07) a touch tablet: Title · (For) · Members · Due date and the frozen ⋮, the quick add at the foot */}
      <GhostTable className={tasksTable.ghostTablet} head={56} row={48} rows={rows} groupBefore={groupRow} cols={[
        { basis: 56, head: null, cell: { slot: 'check' } },
        { basis: 200, grow: 1, head: 32, cell: (r) => ({ node: <><Bone w={18} h={18} r="50%" /><Line w={cycle(TASK_W, r)} lh={20} h={12} /></> }) },
        ...(forCol ? [{ basis: 160, head: 24, cell: (r: number) => [cycle([88, 72, 96, 80, 104], r), cycle([112, 72, 104], r)] as [number, number] }] : []),
        ...(project ? [{ basis: 160, head: 64, cell: (r: number) => cycle([96, 120, 84, 0], r) || null }] : []),
        { basis: 104, head: 56, cell: { slot: 'avatar' } },
        { basis: 176, head: 60, cell: 112 },
        ...(colsShown && !studio ? [{ basis: 116, head: 48, cell: (r: number) => ({ node: chipBone(cycle([44, 84], r)) }) }] : []),   /* (call 11; the restore's R-90) Status on a lead's / a project's tablet */
        { basis: 48, head: null, cell: null },
      ]} />
      {/* (L4 — P-10) a phone: the cards — the 44 ring, the name, the due line — then the quick add; (D13) the group heads between them */}
      <div className={`${taskCard.list} ${taskCard.ghostList}`} aria-hidden>
        {Array.from({ length: Math.min(rows, 5) }, (_, r) => (
          <Fragment key={r}>
            {grouped && GROUP_AT.includes(r) ? <div className={`${tasksTable.groupRow} ${tasksTable.ghostGroup}`}><span className={tasksTable.groupInner}><Bone w={16} h={16} r={4} /><Line w={cycle([64, 44, 84, 40], GROUP_AT.indexOf(r))} lh={20} h={12} /><Line w={4} lh={20} h={4} className={tasksTable.groupDot} /><Line w={14} lh={20} h={10} /></span></div> : null}
            <div className={taskCard.card}>
              <span className={taskCard.ghostRing}><Bone w={22} h={22} r="50%" /></span>
              <span className={taskCard.body}><Line w={cycle(['72%', '58%', '80%', '64%', '52%'], r)} lh={24} h={14} />{studio && shown !== 'client' ? <Line w={cycle([96, 120, 84], r)} lh={44} h={12} /> : null}<span className={taskCard.meta}><Line w={cycle([118, 96, 132], r)} lh={20} h={12} /><Bone w={24} h={24} r={4} /></span></span>
              <span className={taskCard.menu}><Bone w={4} h={16} r={2} /></span>
            </div>
          </Fragment>
        ))}
      </div>
      <div className={`${quick.quick} ${quick.ghostQuick}`} aria-hidden><div className={quick.line}><Bone w={24} h={24} r={4} /><Line w={110} lh={24} h={14} /></div></div>
      </div>
    </>
  )
}

/** The lead's Quotes tab — or (`studio`) Tools › Quotes: the Client column after the title and Approval at the end (REG-422 · REG-624);
    (UX audit Q5) Sent to client and Valid until after Created. The to-do chips come and go with what waits — no ghost draws them (REG-666's). */
export function QuotesTabGhost({ studio = false, rows = 3 }: { studio?: boolean; rows?: number }) {
  /* (responsive audit 2026-10-23, W6 — a bug fix, W5-33) the to-do chips the list opened with last time (the page remembers them — S42 C-19's
     way, as Meetings) — after the title at a desk, a line of their own under the row on a phone, in the toolbar's own classes; without them the
     phone's cards started 48 above the page's */
  const seg = usePathname()?.split('/') ?? []
  const key = !studio && seg[1] === 'leads' && seg[2] ? `lead.${seg[2]}.quotes` : 'tools.quotes'   // the keys lead-quotes.tsx / quotes-workspace.tsx remember under
  const approval = useFirstRunShape(`${key}.approval`), waiting = useFirstRunShape(`${key}.waiting`), expiring = useFirstRunShape(`${key}.expiring`), countersign = useFirstRunShape(`${key}.countersign`)
  const todos = [approval ? QUOTE_TODO_W.approval : 0, waiting ? QUOTE_TODO_W.waiting : 0, expiring ? QUOTE_TODO_W.expiring : 0, countersign ? QUOTE_TODO_W.countersign : 0].filter(Boolean)   // (UAT round 2026-11-01, rows 621 · 623)
  const graded = useFirstRunShape(`${key}.grades`)   // (the bug-hunt 2026-11-21 — FX2's question 4) a quote offering two grades widens Total (quotes-table.tsx GRADED_TOTAL)
  return (
    <>
      {/* (the calm UI build 2026-10-27 — B4's request) the lead's tab: "All quotes" and "New quote" (105, was Create Quote's 122). Tools › Quotes
          (`studio`): the page header carries New quote at a desk and a tablet (list-ghosts' QuotesListGhost) — the toolbar keeps only a phone's glyph,
          as quotes-toolbar.tsx `createInHeader` draws it. (the restore 2026-10-31 — RS4a's R-199) its "All quotes" title is back, on both.
          (round 15 2026-11-27, call 9) the lead's "+ New quote" ends the row, before ⋮ (quotes-toolbar.tsx `newLast`) */}
      <div className={quotesBar.bar}>
        <Words as="h2" className={quotesBar.title}>All quotes</Words>
        {todos.length ? <span className={quotesBar.todos}>{todos.map((w, i) => <Slot key={i} kind="btn" w={w} />)}</span> : null}
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>{studio ? <Slot kind="icon" className={phoneOnly} /> : null}<Slot kind="search" /><Slot kind="icon" /><Slot kind="icon" desk />{studio ? null : <Slot kind="btnFold" w={QUOTE_NEW_W} />}<Slot kind="icon" /></span>
      </div>
      {/* (the calm Quotes list 2026-11-21) at a desk the ghost draws the resting row: no tick box, the status's word without its chevron, no follow-up
          add, the days without this year's year ("5 Oct", "Sat 24 Oct") — each waiting piece keeps its room (`ghostRest`, hidden with a mouse only), so a
          touch tablet's ghost still draws its box, chevron and add */}
      <GhostTable head={56} row={64} rows={rows} phone={{ card: 104, lines: 2 }} cols={[   /* (Quotes on the move, K4 — P-06) the phone card: name · number line · chip line, 104 tall — (W6, W5-33) the title and two lines, as the card's three (it drew four) */
        { basis: 40, head: null, cell: { node: <Slot kind="check" className={quotesTable.ghostRest} /> } },
        /* (the studio knobs 2026-11-27, call 13 — REG-7054) Apps › Quotes draws the handoff's row again: the title heads it over its number line, the
           Client column beside it (quotes-table.tsx `TOOLS_TRACKS`: 164, Follow up and Valid until 148) — the calm lists' client-first cell is gone */
        { basis: 317, grow: 1, head: 33, cell: (r) => [cycle([150, 128, 170], r), 96] },
        ...(studio ? [{ basis: 164, head: 44, cell: (r: number) => cycle([84, 96, 72, 88], r) }] : []),
        { basis: 204, head: 46, cell: (r: number) => ({ node: <>{chipBone(cycle([52, 56, 86, 78], r))}<Bone w={14} h={14} r={7} className={quotesTable.ghostRest} /></> }) },   /* (Cut 9 f1) Status holds its longest word — (R10-1) its chip: DRAFT · SIGNED · WITH CLIENT · CONFIRMED */
        { basis: graded ? 160 : 120, head: 58, cell: 64 },   /* Total — 160 while a quote offers two grades (GRADED_TOTAL.desk) */
        { basis: studio ? 148 : 160, head: 45, cell: { node: <Bone w={24} h={24} r={4} className={quotesTable.ghostRest} /> } },   /* (Dane UAT 5.13) Follow up holds its day at 160 — a quote with none rests empty at a desk */
        { basis: studio ? 148 : 160, head: 92, cell: (r: number) => cycle([72, 68, 74], r), ...(studio ? { className: quotesTable.ghostValidRest } : {}) },   /* (UX audit Q5) Valid until — (Dane UAT 5.13) 160 with its day */
        /* (Vicky's fixes 2026-11-26, F1) Creator, Created, Sent to client, Updated and Approval date rest in Column settings at a desk, as the page's;
           the pair's band ends the rows — its shadow only below the width the list needs (the page's is the table's end at 1440) */
        { basis: ACTIONS_TRAIL.pair, head: null, cell: null, band: true },
      ]} />
    </>
  )
}

/** The lead's Contracts tab — or (`studio`) Apps › Contracts: the Client column after the title (`contractColumnDefs(withLead)`) — (the studio knobs
    2026-11-27, call 13 — REG-7054) at rest again, the title heading each row; Updated rests there at a desk (contracts-table.tsx `TOOLS_REST`). */
export function ContractsTabGhost({ studio = false, rows = 3 }: { studio?: boolean; rows?: number }) {
  return (
    <>
      {/* (the consistency round 2026-11-25 — A4-08 · A4-09, REG-6344 · 6345) Apps › Contracts (`studio`) takes its twin's frame: New contract in the page
          header (list-ghosts' ContractsListGhost) — the toolbar keeps a phone's glyph only — and the selection column, its box waiting for the pointer.
          (round 15 2026-11-27, call 9) the lead's "+ New contract ▾" ends the row, before ⋮ (contracts-toolbar.tsx `newLast`) */}
      <Bar bar={tasksBar.bar} title={tasksBar.title} words="All contracts">{studio ? <Slot kind="icon" className={phoneOnly} /> : null}<Slot kind="search" /><Slot kind="icon" /><Slot kind="icon" desk />{studio ? null : <Slot kind="btnFold" w={CONTRACT_NEW_W} />}<Slot kind="icon" /></Bar>
      {/* (the studio knobs 2026-11-27 — REG-7055, bug fix) the head 48 → 56: the table core's head (REG-727) — the ghost's rows stood 8 above the page's */}
      <GhostTable head={56} row={68} rows={rows} phone={{ card: 104, lines: 2 }} cols={[   /* (Contracts on the move, C4 — P-07) the phone card: the name and the amount · the signs line · the chip line, 104 tall — the Quotes card's */
        ...(studio ? [{ basis: 40, head: null, cell: { node: <Slot kind="check" className={quotesTable.ghostRest} /> } }] : []),
        /* The status's word without its chevron (it waits for the pointer at a desk); the days without this year's year ("5 Oct") */
        { basis: 366, grow: 1, head: 33, cell: (r) => cycle([196, 168, 210], r) },   /* (Vicky's fixes 2026-11-26, F1) its floor 366 */
        ...(studio ? [{ basis: 164, head: 44, cell: (r: number) => cycle([84, 96, 72, 88], r) }] : []),
        { basis: 208, head: 46, cell: { node: chipBone(56) } },   /* (Cut 9 f1) Status holds its longest word — (R10-1) its chip */
        { basis: 120, head: 55, cell: 40 },
        { basis: 142, head: 82, cell: 96 },
        { basis: 124, head: 32, cell: 40 },   /* (F1) Sent 140 → 124 */
        ...(studio ? [] : [{ basis: 124, head: 56, cell: 40 }]),   /* (F1) Updated 157 → 124 — a lead's tab; Apps › Contracts rests it at a desk */
        { basis: ACTIONS_TRAIL.pair, head: null, cell: null, band: true },   /* (F1) the pair's band — its shadow only below the width the list needs */
      ]} />
    </>
  )
}

export function FilesTabGhost({ title }: { title?: ReactNode } = {}) {
  /* (pending modules S06) Accounting reads a project's files: no New Folder, New File or ⋮, nothing to select — the page as they see it */
  const reader = useViewerShape('role.accounting')
  return (
    <>
      <div className={filesBar.bar}>
        {title ?? <Words as="h2" className={filesBar.title}>All files</Words>}
        <span className={filesBar.actions}>{reader ? <><Slot kind="search" /><Slot kind="iconTouch" /><Slot kind="btn" w={71} desk /></>
          /* (the Projects polish 2026-11-26) a project's Files end with their create, as the page draws them: search · Filters · the view · New folder ·
             + New file ▾ · ⋮ (a phone: Search · Take a photo · ⋮) — (round 15 2026-11-27, call 9) a lead's too (it drew New folder · New file ▾ first) */
          : <><Slot kind="search" /><Slot kind="iconTouch" className={filesBar.ghostDesk} /><Slot kind="btn" w={71} desk /><Slot kind="iconTouch" className={filesBar.ghostDesk} /><Slot kind="btnFold" w={138} className={filesBar.ghostDesk} /><Slot kind="iconTouch" className={filesBar.ghostPhone} /><Slot kind="iconTouch" /></>}</span>
      </div>
      <div className={filesGrid.groups}>
        <GhostFolderGroup count={2} check={!reader} />
        <div className={filesGrid.group}>
          <div className={filesGrid.groupHead}>{reader ? null : <Bone w={18} h={18} style={{ margin: 3 }} />}<Line w={96} lh={20} h={14} /></div>
          <div className={filesGrid.row}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={filesGrid.tile}>
                <Bone w="100%" h={200} r={2} />
                <span className={filesGrid.caption}><Bone w={20} h={20} r={4} /><Line w={cycle(['58%', '44%', '64%', '50%'], i)} lh={20} h={12} /></span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

export function NotesTabGhost({ title }: { title?: ReactNode } = {}) {
  const seg = usePathname()?.split('/') ?? []
  const meetings = useFirstRunShape(`lead.${seg[2] ?? '_'}.notes.meetings`)
  return (
    <>
      <div className={notesBar.bar}>
        {title ?? <Words as="h2" className={notesBar.title}>All notes &amp; logs</Words>}
        {/* (the calm UI build) "New note ▾" — (the Projects polish 2026-11-26) after the search on a project, "+ New note ▾" — (round 15 2026-11-27,
            call 9) on a lead's tab too */}
        <span className={notesBar.actions}><Slot kind="search" /><Slot kind="btnFold" w={146} /></span>
      </div>
      <div className={notes.card} data-composer="">   {/* (the restore 2026-10-31 — R-63) the phone's composer docked at rest again, as the page draws it */}
        <div className={notes.list}>
          <div className={notesList.column}>
            {/* (the Projects polish 2026-11-26) the Meeting log chip where the list held one last time (lead-notes.tsx remembers it) */}
            <div className={notesList.head}><span className={notesList.chips}>{[39, 74, 111, ...(meetings ? [113] : [])].map((w, i) => <Slot key={i} kind="pill" w={w} style={{ height: 36 }} />)}</span></div>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} style={{ display: 'flex', gap: 12, height: 100, padding: 16, borderBottom: '1px solid var(--om-color-surface-variant)' }}>
                <Bone w={20} h={20} r={4} />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 0 }}><Line w={cycle([96, 120, 84, 110, 90], i)} lh={20} h={12} /><Line w={cycle(['62%', '48%', '70%', '56%', '64%'], i)} lh={20} h={10} /><Line w={112} lh={16} h={10} /></span>
              </div>
            ))}
          </div>
        </div>
        <div className={notes.pane}>
          <div className={pane.header}><Line w={78} lh={20} h={12} /><Line w={26} lh={20} h={12} /></div>
          <div className={notes.body}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 24, padding: 24 }}>
              {[0, 1, 2].map((i) => <span key={i} style={{ display: 'flex', gap: 40 }}><Line w={96} lh={20} h={12} /><Line w={cycle([120, 150, 132], i)} lh={20} h={12} /></span>)}
            </div>
          </div>
        </div>
        <div className={notes.composer}><div className={notes.ghostComposerBody}><Line w={120} lh={20} h={12} /><Line w="70%" lh={20} h={10} /></div><div className={notes.ghostComposerFoot}><Line w={96} lh={24} h={16} /><Slot kind="btn" w={64} /></div></div>
      </div>
    </>
  )
}

export function QuestionnaireTabGhost({ title }: { title?: ReactNode } = {}) {
  return (
    <>
      {/* (the phone pass 2026-11-29, REG-7277) Ask {client} folds to its square on a phone, as the page's */}
      <div className={quest.bar}>{title ?? <Words as="h2" className={quest.title}>All questions</Words>}<Slot kind="btnFold" w={101} /></div>
      <div className={quest.layout}>
        {/* (L4 — P-12) "4 to answer · 7 answered" and the two chips, where the page reads first */}
        <div className={`${quest.readFirst} ${quest.ghostReadFirst}`}><Line w={188} lh={24} h={14} /><span className={chipRow.chips}><Slot kind="pill" w={120} /><Slot kind="pill" w={116} /></span></div>
        <div className={quest.questions}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={qCard.card}>
              <div className={qCard.head}><span className={qCard.q}><Line w={cycle(['52%', '38%', '46%', '60%', '42%', '34%'], i)} lh={20} h={12} /></span><Line w={52} lh={20} h={12} /></div>
            </div>
          ))}
        </div>
        <div className={quest.summary}>
          <div className={summary.card}>
            <div className={summary.head}><Words className={summary.title}>Questionnaire summary</Words></div>
            <div className={summary.body}><Line w="70%" lh={20} h={12} /><Line w="54%" lh={20} h={12} /></div>
          </div>
        </div>
      </div>
    </>
  )
}

/** (the close-out round 2026-10-31, C-43) The Activity toolbar's "Show: All ▾" pill (the house ScopePill), measured on the page. */
const SHOW_PILL_W = 121

/** (activity by date 2026-10-24) A line's type glyph as a bone: the house glyph's 24 circle (components/om/timeline.module.css). */
function GhostGlyph({ className }: { className?: string }) {
  return <span className={className ? `${tl.glyph} ${className}` : tl.glyph}><Bone w={24} h={24} r="var(--om-radius-full)" /></span>
}

export function ActivityTabGhost({ title }: { title?: ReactNode } = {}) {
  return (
    <>
      {/* the house tab toolbar's search — the 280 box, its glyph at ≤1024 — as the tab draws it (the classes it named were gone) */}
      {/* (the close-out round 2026-10-31, C-43) the "Show: All ▾" pill between the title and the search, on the tab's own `.show` box — the row
          under the toolbar on a phone, as the page draws it (was the chips' own row on the house ChipRail) */}
      <div className={activity.bar} data-pill-first={title ? undefined : ''}>{title ?? <Words as="h2" className={activity.title}>All activities</Words>}<span className={activity.show}><Slot kind="btn" w={SHOW_PILL_W} /></span><span className={activity.actions}><Slot kind="search" /></span></div>
      {/* (L4 — P-12 · C-12) by day where the page groups it: the day's words over a card of rows — (activity by date 2026-10-24) the type glyph,
          the time, the sentence */}
      <div className={`${activity.days} ${activity.ghostDays}`}>
        {[3, 4, 2].map((n, d) => (
          <div key={d} className={activity.day}>
            <Line w={cycle([44, 72, 66], d)} lh={20} h={12} />   {/* (the calm lead Overview 2026-11-21) a day's words without this year's year, “Thu 19 Nov” */}
            <div className={activity.dayList}>{Array.from({ length: n }, (_, i) => <div key={i} className={activity.dayRow}><GhostGlyph className={activity.dayGlyph} /><span className={activity.dayTime}><Line w={56} lh={20} h={12} /></span><span className={activity.dayText}><Line w={cycle(['82%', '64%', '90%', '70%'], i + d)} lh={24} h={14} /></span></div>)}</div>
          </div>
        ))}
      </div>
      {/* (activity by date 2026-10-24) the desk: the house timeline by day — each day's marker on the rail (its chip's words are data), each row its
          glyph on the rail, its time, its sentence */}
      <div className={`${activity.timeline} ${activity.ghostTimeline}`}>
        <ol className={tl.list}>
          {[4, 5, 3].flatMap((n, d) => Array.from({ length: n }, (_, i) => (
            <li key={`${d}-${i}`} className={tl.item}>
              {i === 0 ? <div className={tl.mark}><span className={tl.rail} /><span className={tl.markRule}><span className={tl.chip}><Line w={cycle([40, 64, 66], d)} lh={16} h={10} /></span></span></div> : null}
              <div className={tl.row}>
                <span className={tl.rail}><GhostGlyph /></span>
                <span className={tl.time}><Line w={cycle([56, 52, 60, 48], i + d)} lh={20} h={12} /></span>
                <span className={tl.body}><Line w={cycle([346, 474, 605, 400, 290, 520], i + d * 4)} lh={20} h={12} /></span>
              </div>
            </li>
          )))}
        </ol>
      </div>
    </>
  )
}

/** (Vicky's pending calls 2026-11-25, R10-1) a meeting's state is its chip — HELD · UPCOMING — over what waits ("Summary not saved"), as the page */
const meetingStatusBone = (r: number) => ({ node: cycle([1, 0, 1, 0], r)
  ? <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{chipBone(cycle([44, 72], r))}<Line w={128} lh={16} h={10} /></span>
  : chipBone(cycle([72, 44, 72], r)) })
/** (pending modules S23) The lead's Meetings tab — or (`studio`) Tools › Meeting Copilot: the house tab toolbar (New Meeting ▾ in the header on the
    studio page), the meetings table at its tracks (the meeting's two lines, the Lead column on the studio list), the phone's cards; with no
    meeting yet, the bare bar and the house first-run card in the tab's own words. */
export function MeetingsTabGhost({ studio = false, rows = 4, title, first = false }: { studio?: boolean; rows?: number; title?: ReactNode; first?: boolean }) {
  /* (S42 audit C-19) the to-do chips the tab opened with last time (lead-meetings.tsx remembers them under the address's key) — Briefs to save ·
     Notes to write up, before New Meeting ▾ */
  const seg = usePathname()?.split('/') ?? []
  const key = (seg[1] === 'leads' || seg[1] === 'projects') && seg[2] ? `lead.${seg[2]}.meetings` : 'meetings'
  const save = useFirstRunShape(`${key}.save`), write = useFirstRunShape(`${key}.write`)
  /* (the Projects polish 2026-11-26) the to-dos are one "Show: All ▾" pill now, standing while something waits; on a project "+ New meeting ▾"
     follows the search and the columns, before ⋮ (meetings-toolbar.tsx `newLast`) — (round 15 2026-11-27, call 9) on a lead's tab too */
  const waits = save || write
  const onProject = seg[1] === 'projects'
  /* (the phone pass 2026-11-29, REG-7265) the page's phone row: the pill in the title's place where the title is words (meetings-toolbar.tsx) */
  const pillFirst = !!waits && !first && !title
  const bar = <Bar bar={pillFirst ? `${tasksBar.bar} ${meetingsBar.ghostBar}` : tasksBar.bar} title={pillFirst ? `${tasksBar.title} ${meetingsBar.ghostTitle}` : tasksBar.title} words="All meetings" head={title}>{first ? <Slot kind="icon" /> : <>{waits ? <Slot kind="btn" w={TODO_MEETING_W.show} className={pillFirst ? meetingsBar.ghostPill : undefined} /> : null}<Slot kind="search" /><Slot kind="icon" desk />{studio ? null : <Slot kind="btnFold" w={TODO_MEETING_W.add} />}<Slot kind="icon" /></>}</Bar>
  if (first) return (<>{bar}<MeetingsFirstGhost /></>)
  return (
    <>
      {bar}
      {/* (L4 — C-07) a touch tablet: Meeting · (Lead) · When · Status and the frozen ⋮ */}
      <GhostTable className={meetingsTable.ghostTablet} head={56} row={68} rows={rows} cols={[
        { basis: 200, grow: 1, head: 56, cell: (r) => (cycle([1, 0, 1, 1], r) ? [cycle([132, 96, 150, 120], r), cycle([108, 96, 128, 96], r)] : cycle([132, 96, 150, 120], r)) },
        ...(studio ? [{ basis: 150, head: 32, cell: (r: number) => cycle([84, 96, 72, 88], r) }] : []),
        { basis: 200, head: 36, cell: 156 },
        { basis: 160, head: 46, cell: (r) => meetingStatusBone(r) },
        { basis: ACTIONS_TRAIL.kebab, head: null, cell: null },
      ]} />
      <GhostTable className={meetingsTable.ghostDesk} head={56} row={68} rows={rows} phone={{ card: studio ? 146 : 122, lines: studio ? 4 : 3 }} cols={[
        /* (Vicky's fixes 2026-11-26, F1) the page's tracks: the meeting from 220, Lead 150, When 200 — the table fits 1440 */
        /* (round 15 2026-11-27, call 17) Meeting Copilot's (`studio`) tracks: the meeting from 180, Where from 200 at twice its share, Status 200
           (meetings-table.tsx COPILOT_TRACKS) */
        { basis: studio ? 180 : 220, grow: 1, head: 56, cell: (r) => (cycle([1, 0, 1, 1], r) ? [cycle([132, 96, 150, 120], r), cycle([108, 96, 128, 96], r)] : cycle([132, 96, 150, 120], r)) },
        ...(studio ? [{ basis: 150, head: 32, cell: (r: number) => cycle([84, 96, 72, 88], r) }] : []),
        { basis: 200, head: 36, cell: 156 },
        /* (the Projects polish 2026-11-26) a project's Where shares the room left and its Status takes its longest line (meetings-table.tsx PROJECT_TRACKS) */
        { basis: studio ? 200 : 180, ...(onProject ? { grow: 0.7 } : studio ? { grow: 2 } : {}), head: 44, cell: 72 },
        /* (round 15, call 17) Copilot's Members rests below 1366 with a mouse (`deskHiddenBelow`) — the ghost leaves it out there too */
        { basis: 120, head: 48, cell: { slot: 'avatar' }, ...(studio ? { className: meetingsTable.ghostPeopleRest } : {}) },
        { basis: onProject || studio ? 200 : 168, head: 46, cell: (r) => meetingStatusBone(r) },
        /* (the restore 2026-10-31, R-68) Deal score on again — "Maybe · 57", none a quiet cell — (the consistency round 2026-11-25 — A1-36) not on a
           project's Meetings, where it rests in Column settings — (round 15, call 17) nor at Meeting Copilot's desk */
        ...(seg[1] === 'projects' || studio ? [] : [{ basis: 128, head: 76, cell: (r: number) => (cycle([1, 0, 1, 0], r) ? cycle([72, 64], r) : null) }]),
        { basis: ACTIONS_TRAIL.pair, head: null, cell: null, band: true },   // (R10-26) the pair's band at the visible right edge, as the page · (S42 audit C-19) the row's parked actions (meetings-table.tsx's trail) — (the restore 2026-10-31, R-69) Open beside the ⋮ again
      ]} />
    </>
  )
}
/** (S42 audit C-19) The to-do chips' widths at a desk, as the page draws them (a count alone below 1025, `todoGhost`). */
const TODO_MEETING_W = { save: 190, write: 150, /** (the Projects polish 2026-11-26) the one "Show: All ▾" pill */ show: 112, /** "+ New meeting ▾" on a project */ add: 178 }   // (the calm UI build) "Summaries to save · n" · "Needs notes · n" 
/** (responsive audit 2026-10-23, W6 — W5-33) The Quotes to-do pills' widths as the page draws them (lib/quotes/status-words.ts QUOTE_TODO_LABEL's
    words — the calm UI build 2026-10-27, 4-04 — "1 approval" · "With client · n" · "Expiring this week · n", a one-figure count). */
const QUOTE_TODO_W = { approval: 130, waiting: 150, expiring: 201, countersign: 172 }   // (UAT round 2026-11-01, rows 621 · 623) "To countersign · n"
/** (round 15 2026-11-27, call 9) a lead's "+ New quote" and "+ New contract ▾" at the row's end, as the page draws them (measured at 1440) */
const QUOTE_NEW_W = 129, CONTRACT_NEW_W = 171
function MeetingsFirstGhost() {
  return (
    <div className={emptyStyles.empty} data-tone="first" aria-hidden>
      <span className={emptyStyles.glyph}><Bone w={40} h={40} r="50%" /></span>
      <Words as="h3" className={emptyStyles.title}>No meetings yet</Words>
      <Words as="p" className={emptyStyles.help}>Plan the meeting, and in it Meeting Copilot keeps the checklist, the tips and the rough estimate — then makes the summary: what they want, the next steps and the message to send.</Words>
      <span className={emptyStyles.actions}><Bone w={158} h={36} r={4} /><Bone w={190} h={36} r={4} /><Bone w={178} h={36} r={4} /></span>
    </div>
  )
}

/** (UX audit build · REG-737) A list tab with nothing in it: its toolbar's title and ⋮ only (the create twin, search and Filters step back),
    then the tab's empty card — what the tab opens on while it holds nothing (lib/ghost-shape.tsx says which). */
const FIRST: Record<string, { words: string; buttons: number[]; /** the card's buttons stack on a phone */ stack?: boolean }> = {
  tasks: { get words() { return `All ${wordsFor('todo').many}` }, buttons: [132, 110] },   // (the calm UI build) From a template · Add a task
  quotes: { words: 'All quotes', buttons: [122, 132, 118], stack: true },   // (S46A — M4) From Scratch · From Template · Upload a quote
  contracts: { words: 'All contracts', buttons: [210, 132], stack: true },
  files: { words: 'All files', buttons: [128, 112] },   // (the calm UI build) Upload files · Create folder
}
export const FIRST_RUN_TABS = Object.keys(FIRST)
export function FirstRunTabGhost({ tab, title }: { tab: string; title?: ReactNode }) {
  const f = FIRST[tab]
  const usual = useSeedFlag(USUAL_SHAPE_KEY, false) && tab === 'tasks'   // (To-dos round 2, 2026-11-20 — D12) Add your usual to-dos leads the card, stacked on a phone
  if (!f) return null
  return (
    <>
      <Bar bar={tab === 'files' ? filesBar.bar : tasksBar.bar} title={tab === 'files' ? filesBar.title : tasksBar.title} words={f.words} head={title}><Slot kind="icon" /></Bar>
      <EmptyCardGhost art={[180, 160]} buttons={usual ? [182, ...f.buttons] : f.buttons} stack={usual || f.stack} />
    </>
  )
}

/** The body for a tab slug; null for the Overview (DetailSkeleton draws its info column and cards). (UX audit build) `first` — the list
    tab's first run. (simplify S-03) `title` — a project's view switch's ghost in the title's place. */
export function tabGhost(tab: string | undefined, first = false, title?: ReactNode) {
  if (first && tab && FIRST[tab]) return <FirstRunTabGhost tab={tab} title={title} />
  switch (tab) {
    case 'tasks': return <TasksTabGhost title={title} />
    case 'quotes': return <QuotesTabGhost />
    case 'contracts': return <ContractsTabGhost />
    case 'files': return <FilesTabGhost title={title} />
    case 'notes': return <NotesTabGhost title={title} />
    case 'questionnaire': return <QuestionnaireTabGhost title={title} />
    case 'activity': return <ActivityTabGhost title={title} />
    case 'meetings': return <MeetingsTabGhost title={title} first={first} />   // (pending modules S23)
    default: return null
  }
}
