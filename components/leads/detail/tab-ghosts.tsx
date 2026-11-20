import type { ReactNode } from 'react'
import { Bone, EmptyCardGhost } from '@/components/shell/skeleton'
import { GhostTable, Line, Slot, Words, cycle, phoneOnly } from '@/components/shell/ghost-kit'
import { GhostFolderGroup } from '@/components/company/templates/library-gallery.skeleton'
import { useFirstRunShape, useViewerShape } from '@/lib/ghost-shape'   // (pending modules S06) Accounting's Files ghost
import { usePathname } from 'next/navigation'   // (S42 audit C-19)
import { ACTIONS_TRAIL } from '@/components/om/table-columns'
import tasksBar from '@/components/leads/tasks/tasks-toolbar.module.css'
import quotesBar from '@/components/leads/quotes/quotes-toolbar.module.css'   // (responsive audit W6, W5-33) the Quotes bar's own classes — its to-do line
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
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word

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
/** (T5 · T4) The /tasks to-do chips as the demo studio's All Tasks draws them: "Overdue · n" · "Due today · n" · "Unassigned · n" — after
    (REG-1359, the gaps build's C-16) the "Whose tasks" switch All · Leads · Projects, 208 at a desk and a tablet (measured 2026-10-31), in the
    scope's sheet on a phone. */
const TODO_W = [138, 122, 167]   // (the calm UI build 2026-10-27) "Overdue · n" · "Today · nn" · "Unassigned · nn", as the demo's /tasks draws them 

/** The lead's Tasks tab — or (`studio`) the rail's Tasks page body: the scope chip in the title's place, no Add Task (it is the header's), and
    the Lead column after the title (REG-466). (UX audit 2026-09-30, T5 · T4) the page's to-do chips after the scope chip — Overdue · Due today ·
    Unassigned, at their own widths (their count alone below 1025). */
export function TasksTabGhost({ studio = false, rows = 5, title, sources = true }: { studio?: boolean; rows?: number; title?: ReactNode
  /** (S43E W6-02) the rail page's Leads · Projects — only for a role that opens projects, as the page draws it */ sources?: boolean }) {
  return (
    <>
      {studio ? (
        /* (the restore 2026-10-31, R-89) the Leads · Projects switch beside the pill again at a desk and a tablet — 8 after it (Dane's Tasks review,
           change 1: `.sourceGhost`), in the scope's sheet on a phone (no slot there).
           (Dane's Tasks review, merged 2026-10-28 — change 4) the chips' row is `data-spelled` as the page's is on a phone and a touch tablet: one
           row that swipes, at the chips' word widths (tasks-toolbar.module.css `.todoGhost`) — (the menu, REG-5478) the pill 153: “All to-dos · n” */
        <div className={tasksBar.bar} data-sources={sources || undefined}><span className={tasksBar.scopeWrap}><Slot kind="btn" w={153} />{sources ? <Slot kind="btn" w={208} desk className={tasksBar.sourceGhost} /> : null}<span className={tasksBar.todos} data-spelled>{TODO_W.map((w, i) => <Slot key={i} kind="btn" w={w} className={tasksBar.todoGhost} />)}</span></span><span style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Slot kind="search" /><Slot kind="icon" /><Slot kind="icon" desk /></span></div>
      ) : <Bar bar={tasksBar.bar} title={tasksBar.title} words={`All ${wordsFor('todo').many}`} head={title}><Slot kind="btnFold" w={119} /><Slot kind="search" /><Slot kind="icon" /><Slot kind="icon" desk /><Slot kind="icon" /></Bar>}
      {/* (the restore 2026-10-31 — R-90 · R-91 · R-92; the foot "+ New task" row back, Vicky 2026-10-29) every column at a desk again: Creator,
          Status and Tags on the lead's tab, a project's and /tasks */}
      <GhostTable className={tasksTable.ghostDesk} head={56} row={48} rows={rows} foot={53} cols={[
        { basis: 56, head: null, cell: { slot: 'check' } },
        { basis: 450, grow: 1, head: 32, cell: (r) => ({ node: <><Bone w={18} h={18} r="50%" /><Line w={cycle(TASK_W, r)} lh={20} h={12} /></> }) },
        ...(studio ? [{ basis: 200, head: 36, cell: (r: number) => cycle([88, 72, 96, 80, 104], r) }] : []),
        { basis: 160, head: 56, cell: { slot: 'avatar' } },
        { basis: 160, head: 52, cell: { node: <><Slot kind="avatar" /><Line w={40} lh={20} h={12} /></> } },
        { basis: 240, head: 60, cell: 64 },   /* (Dane UAT 5.13) the Due column's day and time (tasks-table TASK_COLUMN_DEFS) */
        { basis: 118, head: 48, cell: { slot: 'chip', w: 44 } },
        { basis: 191, head: 36, cell: 72 },
      ]} />
      {/* (Leads on the move, L4 — C-07) a touch tablet: Title · (For) · Members · Due date · (Status) and the frozen ⋮, the quick add at the foot */}
      <GhostTable className={tasksTable.ghostTablet} head={56} row={48} rows={rows} cols={[
        { basis: 56, head: null, cell: { slot: 'check' } },
        { basis: 200, grow: 1, head: 32, cell: (r) => ({ node: <><Bone w={18} h={18} r="50%" /><Line w={cycle(TASK_W, r)} lh={20} h={12} /></> }) },
        ...(studio ? [{ basis: 160, head: 24, cell: (r: number) => cycle([88, 72, 96, 80, 104], r) }] : []),
        { basis: 104, head: 56, cell: { slot: 'avatar' } },
        { basis: 176, head: 60, cell: 112 },
        ...(studio ? [] : [{ basis: 116, head: 48, cell: { slot: 'chip' as const, w: 44 } }]),   /* (the restore 2026-10-31, R-90) Status on a lead's / project's tablet */
        { basis: 48, head: null, cell: null },
      ]} />
      {/* (L4 — P-10) a phone: the cards — the 44 ring, the name, the due line — then the quick add */}
      <div className={`${taskCard.list} ${taskCard.ghostList}`} aria-hidden>
        {Array.from({ length: Math.min(rows, 5) }, (_, r) => (
          <div key={r} className={taskCard.card}>
            <span className={taskCard.ghostRing}><Bone w={22} h={22} r="50%" /></span>
            <span className={taskCard.body}><Line w={cycle(['72%', '58%', '80%', '64%', '52%'], r)} lh={24} h={14} />{studio ? <Line w={cycle([96, 120, 84], r)} lh={44} h={12} /> : null}<span className={taskCard.meta}><Line w={cycle([118, 96, 132], r)} lh={20} h={12} /><Bone w={24} h={24} r={4} /></span></span>
            <span className={taskCard.menu}><Bone w={4} h={16} r={2} /></span>
          </div>
        ))}
      </div>
      <div className={`${quick.quick} ${quick.ghostQuick}`} aria-hidden><div className={quick.line}><Bone w={24} h={24} r={4} /><Line w={110} lh={24} h={14} /></div></div>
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
  return (
    <>
      {/* (the calm UI build 2026-10-27 — B4's request) the lead's tab: "All quotes" and "New quote" (105, was Create Quote's 122). Tools › Quotes
          (`studio`): the page header carries New quote at a desk and a tablet (list-ghosts' QuotesListGhost) — the toolbar keeps only a phone's glyph,
          as quotes-toolbar.tsx `createInHeader` draws it. (the restore 2026-10-31 — RS4a's R-199) its "All quotes" title is back, on both */}
      <div className={quotesBar.bar}>
        <Words as="h2" className={quotesBar.title}>All quotes</Words>
        {todos.length ? <span className={quotesBar.todos}>{todos.map((w, i) => <Slot key={i} kind="btn" w={w} />)}</span> : null}
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>{studio ? <Slot kind="icon" className={phoneOnly} /> : <Slot kind="btnFold" w={105} />}<Slot kind="search" /><Slot kind="icon" /><Slot kind="icon" desk /><Slot kind="icon" /></span>
      </div>
      <GhostTable head={56} row={64} rows={rows} phone={{ card: 104, lines: 2 }} cols={[   /* (Quotes on the move, K4 — P-06) the phone card: name · number line · chip line, 104 tall — (W6, W5-33) the title and two lines, as the card's three (it drew four) */
        { basis: 40, head: null, cell: { slot: 'check' } },
        { basis: 317, grow: 1, head: 33, cell: (r) => [cycle([150, 128, 170], r), 96] },
        ...(studio ? [{ basis: 180, head: 44, cell: (r: number) => cycle([84, 96, 72, 88], r) }] : []),
        { basis: 200, head: 46, cell: 56 },   /* (Cut 9 f1) Status holds its longest word */
        { basis: 160, head: 56, cell: { node: <><Slot kind="avatar" /><Line w={56} lh={20} h={12} /></> } },
        ...[58, 45, 75].map((head, i) => ({ basis: i === 1 ? 160 : 120, head, cell: 64 as number })),   /* (Dane UAT 5.13) Due holds its day at 160 */
        { basis: 168, head: 110, cell: 64 },   /* (UX audit Q5) Sent to client */
        { basis: 160, head: 92, cell: 64 },   /* (UX audit Q5) Valid until — (Dane UAT 5.13) 160 with its day */
        { basis: 120, head: 76, cell: 64 },
        { basis: 157, head: 64, cell: 72 },   /* Approval Date — the lead's tab draws it too while the studio asks for approval (the default, REG-214) */
      ]} />
    </>
  )
}

/** The lead's Contracts tab — or (`studio`) Tools › Contracts: the Lead column after the title (`contractColumnDefs(withLead)`). */
export function ContractsTabGhost({ studio = false, rows = 3 }: { studio?: boolean; rows?: number }) {
  return (
    <>
      <Bar bar={tasksBar.bar} title={tasksBar.title} words="All contracts"><Slot kind="btnFold" w={149} /><Slot kind="search" /><Slot kind="icon" /><Slot kind="icon" desk /><Slot kind="icon" /></Bar>
      <GhostTable head={48} row={68} rows={rows} phone={{ card: 104, lines: 2 }} cols={[   /* (Contracts on the move, C4 — P-07) the phone card: the name and the amount · the signs line · the chip line, 104 tall — the Quotes card's */
        { basis: 555, grow: 1, head: 33, cell: (r) => cycle([196, 168, 210], r) },
        ...(studio ? [{ basis: 180, head: 32, cell: (r: number) => cycle([84, 96, 72, 88], r) }] : []),
        { basis: 204, head: 46, cell: 56 },   /* (Cut 9 f1) Status holds its longest word */
        { basis: 120, head: 55, cell: 72 },
        { basis: 142, head: 82, cell: 96 },
        { basis: 140, head: 32, cell: 72 },
        { basis: 157, head: 56, cell: 72 },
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
          : <><Slot kind="iconTouch" className={filesBar.ghostDesk} /><Slot kind="btnFold" w={114} className={filesBar.ghostDesk} /><Slot kind="iconTouch" className={filesBar.ghostPhone} /><Slot kind="search" /><Slot kind="iconTouch" className={filesBar.ghostDesk} /><Slot kind="btn" w={71} desk /><Slot kind="iconTouch" /></>}</span>   {/* (L4 — P-11) a phone: Take a photo · Search · ⋮ */}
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
  return (
    <>
      <div className={notesBar.bar}>
        {title ?? <Words as="h2" className={notesBar.title}>All notes &amp; logs</Words>}
        <span className={notesBar.right}><Slot kind="btnFold" w={122} /><Slot kind="search" /></span>   {/* (the calm UI build) "New note ▾" */}
      </div>
      <div className={notes.card} data-composer="">   {/* (the restore 2026-10-31 — R-63) the phone's composer docked at rest again, as the page draws it */}
        <div className={notes.list}>
          <div className={notesList.column}>
            <div className={notesList.head}><span className={notesList.chips}>{[39, 74, 111].map((w, i) => <Slot key={i} kind="pill" w={w} style={{ height: 36 }} />)}</span></div>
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
      <div className={quest.bar}>{title ?? <Words as="h2" className={quest.title}>All questions</Words>}<Slot kind="btn" w={101} /></div>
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
      <div className={activity.bar}>{title ?? <Words as="h2" className={activity.title}>All activities</Words>}<span className={activity.show}><Slot kind="btn" w={SHOW_PILL_W} /></span><span className={activity.actions}><Slot kind="search" /></span></div>
      {/* (L4 — P-12 · C-12) by day where the page groups it: the day's words over a card of rows — (activity by date 2026-10-24) the type glyph,
          the time, the sentence */}
      <div className={`${activity.days} ${activity.ghostDays}`}>
        {[3, 4, 2].map((n, d) => (
          <div key={d} className={activity.day}>
            <Line w={cycle([44, 72, 88], d)} lh={20} h={12} />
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
              {i === 0 ? <div className={tl.mark}><span className={tl.rail} /><span className={tl.markRule}><span className={tl.chip}><Line w={cycle([40, 92, 96], d)} lh={16} h={10} /></span></span></div> : null}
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

/** (pending modules S23) The lead's Meetings tab — or (`studio`) Tools › Meeting Copilot: the house tab toolbar (New Meeting ▾ in the header on the
    studio page), the meetings table at its tracks (the meeting's two lines, the Lead column on the studio list), the phone's cards; with no
    meeting yet, the bare bar and the house first-run card in the tab's own words. */
export function MeetingsTabGhost({ studio = false, rows = 4, title, first = false }: { studio?: boolean; rows?: number; title?: ReactNode; first?: boolean }) {
  /* (S42 audit C-19) the to-do chips the tab opened with last time (lead-meetings.tsx remembers them under the address's key) — Briefs to save ·
     Notes to write up, before New Meeting ▾ */
  const seg = usePathname()?.split('/') ?? []
  const key = (seg[1] === 'leads' || seg[1] === 'projects') && seg[2] ? `lead.${seg[2]}.meetings` : 'meetings'
  const save = useFirstRunShape(`${key}.save`), write = useFirstRunShape(`${key}.write`)
  const todos = [save ? TODO_MEETING_W.save : 0, write ? TODO_MEETING_W.write : 0].filter(Boolean)
  const bar = <Bar bar={tasksBar.bar} title={tasksBar.title} words="All meetings" head={title}>{first ? <Slot kind="icon" /> : <>{todos.map((w, i) => <Slot key={i} kind="btn" w={w} className={tasksBar.todoGhost} />)}{studio ? null : <Slot kind="btnFold" w={150} />}<Slot kind="search" /><Slot kind="icon" desk /><Slot kind="icon" /></>}</Bar>
  if (first) return (<>{bar}<MeetingsFirstGhost /></>)
  return (
    <>
      {bar}
      {/* (L4 — C-07) a touch tablet: Meeting · (Lead) · When · Status and the frozen ⋮ */}
      <GhostTable className={meetingsTable.ghostTablet} head={56} row={68} rows={rows} cols={[
        { basis: 200, grow: 1, head: 56, cell: (r) => (cycle([1, 0, 1, 1], r) ? [cycle([132, 96, 150, 120], r), cycle([108, 96, 128, 96], r)] : cycle([132, 96, 150, 120], r)) },
        ...(studio ? [{ basis: 150, head: 32, cell: (r: number) => cycle([84, 96, 72, 88], r) }] : []),
        { basis: 200, head: 36, cell: 156 },
        { basis: 160, head: 46, cell: (r) => (cycle([1, 0, 1, 0], r) ? [cycle([32, 60], r), 128] : cycle([60, 32, 64], r)) },
        { basis: ACTIONS_TRAIL.kebab, head: null, cell: null },
      ]} />
      <GhostTable className={meetingsTable.ghostDesk} head={56} row={68} rows={rows} phone={{ card: studio ? 146 : 122, lines: studio ? 4 : 3 }} cols={[
        { basis: 300, grow: 1, head: 56, cell: (r) => (cycle([1, 0, 1, 1], r) ? [cycle([132, 96, 150, 120], r), cycle([108, 96, 128, 96], r)] : cycle([132, 96, 150, 120], r)) },
        ...(studio ? [{ basis: 180, head: 32, cell: (r: number) => cycle([84, 96, 72, 88], r) }] : []),
        { basis: 220, head: 36, cell: 156 },
        { basis: 180, head: 44, cell: 72 },
        { basis: 120, head: 48, cell: { slot: 'avatar' } },
        { basis: 168, head: 46, cell: (r) => (cycle([1, 0, 1, 0], r) ? [cycle([32, 60], r), 128] : cycle([60, 32, 64], r)) },
        { basis: 128, head: 76, cell: (r) => (cycle([1, 0, 1, 0], r) ? cycle([72, 64], r) : null) },   // (the restore 2026-10-31, R-68) Deal score on again — "Maybe · 57", none a quiet cell
        { basis: ACTIONS_TRAIL.pair, head: null, cell: null },   // (S42 audit C-19) the row's parked actions (meetings-table.tsx's trail) — (the restore 2026-10-31, R-69) Open beside the ⋮ again
      ]} />
    </>
  )
}
/** (S42 audit C-19) The to-do chips' widths at a desk, as the page draws them (a count alone below 1025, `todoGhost`). */
const TODO_MEETING_W = { save: 190, write: 150 }   // (the calm UI build) "Summaries to save · n" · "Needs notes · n" 
/** (responsive audit 2026-10-23, W6 — W5-33) The Quotes to-do pills' widths as the page draws them (lib/quotes/status-words.ts QUOTE_TODO_LABEL's
    words — the calm UI build 2026-10-27, 4-04 — "1 approval" · "With client · n" · "Expiring this week · n", a one-figure count). */
const QUOTE_TODO_W = { approval: 130, waiting: 150, expiring: 201, countersign: 172 }   // (UAT round 2026-11-01, rows 621 · 623) "To countersign · n"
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
  if (!f) return null
  return (
    <>
      <Bar bar={tab === 'files' ? filesBar.bar : tasksBar.bar} title={tab === 'files' ? filesBar.title : tasksBar.title} words={f.words} head={title}><Slot kind="icon" /></Bar>
      <EmptyCardGhost art={[180, 160]} buttons={f.buttons} stack={f.stack} />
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
