'use client'

import { Fragment, useState, type ReactNode } from 'react'
import NextLink from 'next/link'
import { useRouter } from 'next/navigation'
import { Link } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { Card, CardRule } from '@/components/leads/detail/card'
import { OverviewTaskPanel } from '@/components/leads/detail/task-panel-host'
import { TodoAddLine, TodoLine } from '@/components/leads/tasks/todo-line'
import { useTaskTick } from '@/components/leads/tasks/use-task-tick'
import { useRun } from '@/components/leads/tasks/use-run'
import { createTask } from '@/app/leads/tasks-actions'
import { DUE_BUCKET_LABEL, groupTasks, type DueBucket, type TaskGroup } from '@/lib/leads/task-groups'
import type { LeadTasksData, TaskRow } from '@/lib/leads/tasks'
import { outsideOf } from '@/lib/leads/outside'
import { withFrom } from '@/lib/nav'
import { countOf, wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import { todoDoor, todoListDoor } from '@/lib/menu/todo-door'   // (the to-do doors, REG-6103)
import { byDue } from '@/components/leads/detail/my-work-card'
import mw from '@/components/leads/detail/my-work-card.module.css'
import styles from './schedule-todos.module.css'

/** The lines the column shows before "n more in <group>" (the calm project 2026-11-21, P1 — the drawing's eight). */
export const TODOS_SHOWN = 8
type GroupKey = Exclude<DueBucket, 'done'>
/** A to-do ticked here this visit keeps its place until the page is next opened (To-dos round 2, D8 — the Open to-dos card's rule). */
type Kept = { task: TaskRow; group: GroupKey; at: number; phase: 'ticking' | 'done' | 'reopening' }

/** The first `n` lines across the groups, in the groups' order — and every `pinned` one (added or ticked here) wherever it is; each group says how
    many it holds past what shows. Pure. */
function firstLines<G extends { tasks: TaskRow[] }>(groups: G[], n: number, pinned: ReadonlySet<string>): (G & { rows: TaskRow[]; more: number })[] {
  const out: (G & { rows: TaskRow[]; more: number })[] = []
  let left = n
  for (const g of groups) {
    const rows: TaskRow[] = []
    for (const t of g.tasks) { if (left > 0) { rows.push(t); left -= 1 } else if (pinned.has(t.id)) rows.push(t) }
    out.push({ ...g, rows, more: g.tasks.length - rows.length })
  }
  return out
}

/**
 * (the calm project 2026-11-21, P1 — Urban Home's screen 6, Jerrold U-38: "We only care about the timeline and to-dos") The project's open to-dos
 * beside its timeline: a card titled with the studio's word for them (its groups count themselves — REG-6505), "+ New to-do" (the list's add row, `TodoAddLine` —
 * Enter adds, blank = "Follow up", the lead's members on it as the To-dos tab starts them), then the open to-dos grouped as the To-dos list groups
 * them by due date (`groupTasks` — Overdue · Today · Next 7 days · Later) in the list's order, each the list's line (`TodoLine`: the ring ticks
 * with the house Undo and keeps its place, the title, the due in short words, the faces). A press opens the to-do's own panel HERE
 * (`OverviewTaskPanel`, the tab's panel with every action — the Open to-dos card's way). The first eight show; a group cut short says
 * "n more in <group>" and opens the project's To-dos tab with the way back (`?from=`). Nothing here is drawn anew: the card, the group heads and
 * the lines are the Overview's Open to-dos card's (my-work-card), composed.
 */
export function ScheduleTodos({ data, leadId, projectId, from, mayAdd, role, suggest, onOpenAll, compliance }: {
  data: LeadTasksData
  leadId: string
  projectId: string
  /** This page's address, carried as `?from=` by every door to the To-dos tab (REG-465). */
  from: string
  /** "+ New to-do" — a project still running; a completed one only lists what is left. */
  mayAdd: boolean
  /** (the to-do doors, 2026-11-23 — REG-6103) the viewer's role: with the project's To-dos tab closed by the studio's menu, the column's doors open
      the To-dos place instead (lib/menu/todo-door.ts) */
  role: string | null
  /** (Vicky's Schedule layout 2026-11-25) Maison AI's offer of a to-do for the next step, on the add row beside "+ New to-do" */
  suggest?: ReactNode
  /** (the standard page 2026-11-25 — REG-6472, Schedule first: no To-dos view) the head's `open_in_full` and every "n more in …" open the full To-dos
      in the Schedule's large modal (components/projects/schedule/todos-modal.tsx) — absent, they go to the To-dos tab (OpenMaison's standard page) */
  onOpenAll?: (view: 'tasks' | 'compliance') => void
  /** (REG-6472) the quiet line at the card's foot while compliance has items to do now — "Compliance · n to do", opening the modal on Compliance */
  compliance?: number
}) {
  const router = useRouter()
  const T = wordsFor('todo')
  const { run } = useRun()
  const tick = useTaskTick({ refresh: () => router.refresh() })
  const now = data.now
  const [adding, setAdding] = useState(false)
  /* a to-do added here shows even past the first eight — its row is where it went (a to-do with no day sits at Later's end) */
  const [added, setAdded] = useState<string[]>([])
  const [panel, setPanel] = useState<string | null>(null)
  if (panel && !data.tasks.some((t) => t.id === panel)) setPanel(null)   // deleted under the open panel (render-phase adjust)

  /* (D8) a tick here: the check pops in, the title is struck through, and the row keeps its place until the page is next opened; an Undo (or a
     reopen elsewhere) puts it back as it was — the Open to-dos card's rule (my-work-card.tsx), on this list */
  const [kept, setKept] = useState<Kept[]>([])
  const phaseNext = kept.map((k) => {
    const live = data.tasks.find((t) => t.id === k.task.id)
    const doneNow = !live || live.done
    if (k.phase === 'ticking' && doneNow) return { ...k, phase: 'done' as const }
    if ((k.phase === 'done' || k.phase === 'reopening') && live && !live.done) return null
    return k
  })
  if (phaseNext.some((k, i) => k !== kept[i])) setKept(phaseNext.filter((k): k is Kept => !!k))   // render-phase adjust
  const keptIds = new Set(kept.map((k) => k.task.id))
  const open = data.tasks.filter((t) => !t.done && !keptIds.has(t.id)).sort(byDue)
  const byId = new Map<string, TaskRow>([...open, ...kept.map((k) => k.task)].map((t) => [t.id, t]))
  const groups = groupTasks(open, 'due', now, { allBuckets: true })
    .filter((g): g is TaskGroup & { key: GroupKey } => g.key !== 'done')
    .map((g) => {
      const ids = [...g.ids]
      for (const k of kept.filter((x) => x.group === g.key).sort((a, b) => a.at - b.at)) ids.splice(Math.min(k.at, ids.length), 0, k.task.id)
      return { key: g.key, label: DUE_BUCKET_LABEL[g.key], tasks: ids.map((id) => byId.get(id)).filter((t): t is TaskRow => !!t) }
    })
    .filter((g) => g.tasks.length > 0)
  const keptOf = (id: string) => kept.find((k) => k.task.id === id) ?? null
  const press = (t: TaskRow, group: GroupKey, at: number) => {
    const k = keptOf(t.id)
    if (k) {
      setKept((ks) => ks.map((x) => (x.task.id === t.id ? { ...x, phase: 'reopening' as const } : x)))
      void tick(t.id, false).then((ok) => { if (!ok) setKept((ks) => ks.map((x) => (x.task.id === t.id ? { ...x, phase: 'done' as const } : x))) })
      return
    }
    setKept((ks) => [...ks.filter((x) => x.task.id !== t.id), { task: t, group, at, phase: 'ticking' }])
    void tick(t.id, true).then((ok) => { if (!ok) setKept((ks) => ks.filter((x) => x.task.id !== t.id)) })
  }
  const add = async (title: string): Promise<boolean> => {
    let id = ''
    const ok = await run(`add the ${T.one}`, async () => { id = await createTask(leadId, title, { assignees: data.leadMembers[leadId] ?? [] }) }, `${T.One} added`)
    if (ok && id) setAdded((a) => [...a, id])
    return ok
  }
  const rec = { kind: 'project' as const, id: projectId, leadId }
  const tabHref = todoListDoor(role, rec, { from }) ?? withFrom(`/projects/${projectId}/tasks`, from)

  const shownGroups = firstLines(groups, TODOS_SHOWN, new Set([...added, ...keptIds]))

  return (
    <div className={styles.column} data-testid="schedule-todos">
      {/* (the consistency round 2026-11-25, A1-17) titled as the lead's card is — (Vicky 2026-11-25, a repeat) without its "· 13": every group under it
          counts itself (Overdue 1 · Today 1 · Next 7 days 2 · Later 9), so the sum said again above them goes */}
      <Card title={`Open ${T.many}`} headGap={8} testId="schedule-todos-card"
            onOpen={onOpenAll ? () => onOpenAll('tasks') : undefined} openIcon="open_in_full" openLabel={`Open all ${T.many}`} openTestId="schedule-todos-expand">
        {mayAdd ? (
          <div className={styles.add} data-suggest={suggest && !adding ? '' : undefined}>
            {adding
              ? <TodoAddLine onAdd={add} onClose={() => setAdding(false)} />
              : <span className={styles.addLink}><Link variant="primary" iconStart={<Icon name="add" size={20} />} onPress={() => setAdding(true)} data-testid="schedule-todos-new">{`New ${T.one}`}</Link></span>}
            {adding ? null : suggest}
          </div>
        ) : null}
        {!shownGroups.length ? <p className={styles.empty} data-testid="schedule-todos-empty">{`No open ${T.many}`}</p> : shownGroups.map((g, i) => (
          <Fragment key={g.key}>
            {/* (the consistency round 2026-11-25, A1-17) a group's head in the To-dos table's look: its name, then how many in secondary ink */}
            <div className={styles.groupHead} data-first={i === 0 || undefined} data-tone={g.key === 'overdue' ? 'red' : undefined} data-group={g.key} data-testid="schedule-todos-group">
              <span className={styles.groupName}>{g.label}</span><span className={styles.groupDot} aria-hidden>·</span><span className={styles.groupCount} aria-label={countOf(g.tasks.length, 'todo')}>{g.tasks.length}</span>   {/* (Vicky's pending calls 2026-11-25, R10-2 "Title · n") */}
            </div>
            <div className={mw.list} data-ruled={i < shownGroups.length - 1 || undefined}>
              {g.rows.map((t) => {
                const k = keptOf(t.id)
                const done = !!k && k.phase !== 'reopening'
                const at = g.tasks.findIndex((x) => x.id === t.id)
                return (
                  <TodoLine key={t.id} title={t.title} done={done} kept={done} due={t.dueAt} now={now} kind={t.kind} members={t.assignees} outside={outsideOf(t)} group={g.key}
                            onTick={() => press(t, g.key, at)} onOpen={() => setPanel(t.id)}
                            tickTestId="schedule-todo-tick" testId="schedule-todo" openTestId="schedule-todo-open" metaClassName={mw.meta} />
                )
              })}
              {g.more > 0 ? (onOpenAll
                ? <button type="button" className={styles.more} onClick={() => onOpenAll('tasks')} data-testid="schedule-todos-more">{`${g.more} more in ${g.label}`}</button>
                : <NextLink href={tabHref} className={styles.more} data-testid="schedule-todos-more">{`${g.more} more in ${g.label}`}</NextLink>) : null}
            </div>
            {i < shownGroups.length - 1 ? <CardRule /> : null}
          </Fragment>
        ))}
        {/* (the standard page 2026-11-25 — REG-6472) Compliance stays findable from the Schedule: one quiet line at the card's foot while the phase the
            project is in has items to do — the "n more in …" link's look *(invented copy)* */}
        {onOpenAll && compliance ? <><CardRule /><button type="button" className={`${styles.more} ${styles.complianceLine}`} onClick={() => onOpenAll('compliance')} data-testid="schedule-todos-compliance">{`Compliance · ${compliance} to do`}</button></> : null}
      </Card>
      {/* the to-do's own panel, in place — the To-dos tab's, with every action; Open in To-dos goes to the tab with it open and comes back here */}
      <OverviewTaskPanel leadId={leadId} data={data} openId={panel} onClose={() => setPanel(null)}
                         onOpenInTasks={(id) => { setPanel(null); router.push(todoDoor(role, rec, id, { from }) ?? withFrom(`/projects/${projectId}/tasks?open=${encodeURIComponent(id)}`, from)) }} />
    </div>
  )
}
