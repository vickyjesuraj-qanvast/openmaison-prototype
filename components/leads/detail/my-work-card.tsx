'use client'

import { Fragment, useState, type ReactNode } from 'react'
import { useFlagPref } from '@/lib/prefs'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import type { LeadTask } from '@/lib/db/schema'
import { displayDayNear, isOverdue, studioDate } from '@/lib/format'
import { DUE_BUCKET_LABEL, groupTasks, type DueBucket, type TaskGroup } from '@/lib/leads/task-groups'   // (the to-do consistency round) the list's one rule
import type { TaskRow } from '@/lib/leads/tasks'
import { outsideOf } from '@/lib/leads/outside'
import { TodoLine, type TodoFace } from '@/components/leads/tasks/todo-line'
import { Card, CardEmpty, CardRule } from './card'
import { countOf, wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import styles from './my-work-card.module.css'

/**
 * Open tasks card — was "MY TASKS" (858:24989 full · 858:24505 due-today only · 858:24171 empty).
 * Each group lists every task it counts: the label prints the real total, so the two rows per group in the mock are its data, not a cap
 * (user 2026-08-30). Spec: design-source/context/lead-overview/05-*.txt.
 * (the to-do consistency round 2026-11-20 — Vicky: "make sure all the task related are absolutely consistent across the prototype"; lane P2,
 * REG-5600 · 5602) The card speaks the To-dos list's language: its groups are the list's due groups (`groupTasks`) — Overdue · Today · Next 7
 * days · Later, Later folded (was Overdue · Due today · Upcoming, 858:24989) — and each to-do is the list's line (`TodoLine`): the ring, the
 * title, the kind when it isn't General with the due in short words, the faces; a press anywhere on it opens the to-do in place (the chevron
 * went). The frame, the head, the date, "n overdue", the empty state and D8's kept rows are as they were.
 */

/** (the to-do consistency round 2026-11-20 — K1 · K5, REG-5600) The card's groups are the To-dos list's due groups (`groupTasks`, 'due'):
    Overdue · Today · Next 7 days · Later — the card lists open to-dos, so never Done. */
type GroupKey = Exclude<DueBucket, 'done'>
type Group = { key: GroupKey; label: string; tasks: LeadTask[] }
/** (To-dos round 2, D8) A to-do ticked on this card during this visit: it keeps its place (its group, its position) until the page is next
    opened — `ticking` until the record says done, `done` after, `reopening` while its second press puts it back. */
type Kept = { task: LeadTask; group: GroupKey; at: number; phase: 'ticking' | 'done' | 'reopening' }
/** The To-dos list's order inside a due group (its default sort, lib/leads/task-filters.ts): soonest first, a to-do with no day after, the
    newest of those first. (the calm project 2026-11-21) Exported: the Schedule's To-dos column lists in the same order. */
export const byDue = (a: LeadTask, b: LeadTask) =>
  a.dueAt && b.dueAt ? a.dueAt.getTime() - b.dueAt.getTime() : a.dueAt ? -1 : b.dueAt ? 1 : b.createdAt.getTime() - a.createdAt.getTime()
/** A LeadTask as the shared rule reads it — `groupTasks` by due date reads its day, its done and its id only. */
const asRow = (t: LeadTask): TaskRow => ({ ...t, lead: null, assignees: [], tags: [], creator: null, comments: [], attachments: [] })

export function MyWorkCard({ tasks, now: clock, onCreate, onComplete, onReopen, onOpenTask, onOpenTab, whereOf, quietEmpty, membersOf }: {
  tasks: LeadTask[]
  now: number
  /** (S42 audit A-06) The Dashboard's empty: one quiet row in place of the mock's first-run state (858:24171), which belongs to a lead or a
      project with no task yet — on the front door its filled button would outrank the page's next step, and "first" is not true there. */
  quietEmpty?: ReactNode
  /** (pending modules S22) The Dashboard's tasks come from every lead and project: each row names where it is, after its kind. */
  whereOf?: (task: LeadTask) => string | null
  /** "Create New Task" (empty state) — receives the button so the tasks add flow can anchor to it. */
  onCreate: (anchor: HTMLElement) => void
  /** Resolves false when the tick was refused — (D8) the kept row lets go then. */
  onComplete: (task: LeadTask) => void | Promise<boolean>
  /** (To-dos round 2, D8) A kept row's second press reopens it (the Tasks tab's ring); none — the kept row's ring is quiet. */
  onReopen?: (task: LeadTask) => void | Promise<boolean>
  /** (the to-do consistency round 2026-11-20 — K5) A press anywhere on a line opens the to-do's own panel, in place. */
  onOpenTask: (task: LeadTask) => void
  onOpenTab: () => void
  /** (the to-do consistency round 2026-11-20 — K2) Who is on each to-do, as faces — from the page's own to-do data (the lead's and the
      project's Overview read the To-dos tab's loader); none — the lines show no faces. */
  membersOf?: (taskId: string) => readonly TodoFace[]
}) {
  /* (the consistency round 2026-11-25 — A4-25) the card's today is the studio's day, as the Dashboard's: its head, its Overdue / Today groups and each
     line's words read the studio's wall clock (Singapore), never the viewer's own — after 21:30 in India the head said yesterday. (Vicky's pending
     calls 2026-11-25, R10-7) The day helpers read the studio's day themselves now (lib/format.ts `daysFromToday`): the card hands them the real
     moment, and its head prints the studio's date */
  const now = clock
  // Later is folded by default (858:24989 showed Upcoming as its 52px label row — Later is that fold now) — and once the user opens or closes it,
  // that choice is remembered per browser like every other remembered state (lib/prefs.ts; the pref keeps its name).
  const [upcomingOpen, setUpcomingOpen] = useFlagPref('om.detail.myWork.upcoming', false)

  /* (To-dos round 2, D8 — his word 2026-11-20) A tick here: the check pops in, the title is struck through, and the row keeps its place until
     the page is next opened — it never vanishes under the pointer. An Undo (or a reopen elsewhere) puts it back as it was. */
  const [kept, setKept] = useState<Kept[]>([])
  const phaseNext = kept.map((k) => {
    const live = tasks.find((t) => t.id === k.task.id)
    const doneNow = !live || live.done
    if (k.phase === 'ticking' && doneNow) return { ...k, phase: 'done' as const }
    if ((k.phase === 'done' || k.phase === 'reopening') && live && !live.done) return null   // open again: back in its group as an open row
    return k
  })
  if (phaseNext.some((k, i) => k !== kept[i])) setKept(phaseNext.filter((k): k is Kept => !!k))   // render-phase adjust
  const keptIds = new Set(kept.map((k) => k.task.id))
  /* (K1 · REG-5600) the open to-dos in the list's order, grouped by the list's own rule — then each kept to-do back in its slot of its group */
  const open = tasks.filter((t) => !t.done && !keptIds.has(t.id)).sort(byDue)
  const byId = new Map<string, LeadTask>([...open, ...kept.map((k) => k.task)].map((t) => [t.id, t]))
  const groups = groupTasks(open.map(asRow), 'due', now, { allBuckets: true })
    .filter((g): g is TaskGroup & { key: GroupKey } => g.key !== 'done')
    .map((g): Group => {
      const ids = [...g.ids]
      for (const k of kept.filter((x) => x.group === g.key).sort((a, b) => a.at - b.at)) ids.splice(Math.min(k.at, ids.length), 0, k.task.id)
      return { key: g.key, label: DUE_BUCKET_LABEL[g.key], tasks: ids.map((id) => byId.get(id)).filter((t): t is LeadTask => !!t) }
    })
    .filter((g) => g.tasks.length > 0)
  const keptOf = (id: string) => kept.find((k) => k.task.id === id) ?? null
  const tick = (task: LeadTask, group: GroupKey, at: number) => {
    setKept((ks) => [...ks.filter((k) => k.task.id !== task.id), { task, group, at, phase: 'ticking' }])
    const r = onComplete(task)
    if (r instanceof Promise) void r.then((ok) => { if (!ok) setKept((ks) => ks.filter((k) => k.task.id !== task.id)) })
  }
  const reopen = (task: LeadTask) => {
    if (!onReopen) return
    setKept((ks) => ks.map((k) => (k.task.id === task.id ? { ...k, phase: 'reopening' as const } : k)))
    const r = onReopen(task)
    if (r instanceof Promise) void r.then((ok) => { if (!ok) setKept((ks) => ks.map((k) => (k.task.id === task.id ? { ...k, phase: 'done' as const } : k))) })
  }

  /* (the Dashboard redesigned, 2026-10-26 — P-13, his Build mark: "Needs attention" means one thing — a project's health, REG-914) the head
     names what it counts, the overdue tasks: "1 task overdue" (the mock's "2 tasks need attention", 858:24989, reversed) */
  const late = open.filter((t) => isOverdue(t.dueAt, now)).length
  const T = wordsFor('todo')
  const metaRight = late > 0
    ? `${countOf(late, 'todo')} overdue`   // (Overdue again 2026-11-25, REG-6511) "overdue" again — R2's "late" reversed
    : undefined

  /* (the calm UI build 2026-10-27, 2-28 · W-269) "Open tasks": the card lists every open task on the record, not the viewer's (it read "MY TASKS"
     over James's and nobody's). (The tasks carry no members here, so "1 is yours" waits for the loader to hand them.) (2-04 · 2-23 · W-384 ·
     W-507) Empty: ONE outlined "Add a task" — the page's filled button is its header's (T-03).
     (the restore 2026-10-31, R-100 · R-101) Today's date in the head ("· 27 Oct", the mock's 858:24989) and the empty card's line under its title
     ("Stay organised — …", 858:24171) are back. */
  return (
    <Card
      title={`Open ${T.many}`}
      headGap={8}
      meta={(
        <span className={styles.headMeta} data-testid="my-work-date">
          <span>·</span>
          <span>{displayDayNear(studioDate(now), now)}</span>   {/* (the consistency round 2026-11-25, R1 · A1-32) "Tue 24 Nov" — no comma, as the lines under it */}
        </span>
      )}
      metaRight={metaRight}
      onOpen={onOpenTab}
      openLabel={`Open the ${T.many}`}
      testId="my-work"
    >
      {open.length === 0 && !kept.length && quietEmpty ? quietEmpty : open.length === 0 && !kept.length ? (
        /* (the calm lead Overview 2026-11-21) one line — "No to-dos yet" and Add a to-do beside it (the art and "Stay organised — …" went; the
           To-dos tab's empty card keeps them); the lead's card and a project's alike */
        <CardEmpty
          title={`No ${T.many} yet`}
          actions={(
            <Button variant="primary" appearance="outlined" iconStart={<Icon name="add" size={20} />} onPress={(e) => onCreate(e.target as HTMLElement)}>
              {`New ${T.one}`}   {/* (the consistency round 2026-11-25 — A4-30, R10) one create word: "New to-do", as the tab's toolbar says it */}
            </Button>
          )}
        />
      ) : (
        groups.map((g, i) => {
          const first = i === 0
          const last = i === groups.length - 1
          /* (the to-do consistency round 2026-11-20 — K1) Overdue in red words; Today in the page's ink — the standard has no amber (the mock's
             yellow "Due today", 858:24989, reversed) */
          const tone = g.key === 'overdue' ? 'red' : undefined
          const labelText = (
            <span className={styles.groupText}>
              <span>{g.label}</span>
              <span>·</span>
              <span>{g.tasks.length}</span>
            </span>
          )

          /* Later folds (858:24989's Upcoming row — the fold is Later now; Overdue, Today and Next 7 days stay open) */
          if (g.key === 'later' && !upcomingOpen) {
            // Collapsed group (858:24989): a single 52px row, 12/20/20/20, chevron down.
            return (
              <button key={g.key} type="button" className={`${styles.groupLabel} ${styles.collapsed}`}
                      aria-expanded={false} onClick={() => setUpcomingOpen(true)} data-testid="my-work-later">
                {labelText}
                <span className={styles.toggleIcon}><Icon name="keyboard_arrow_down" size={20} /></span>
              </button>
            )
          }

          return (
            <Fragment key={g.key}>
              {g.key === 'later' ? (
                <button type="button" className={styles.groupLabel} data-first={first || undefined}
                        aria-expanded onClick={() => setUpcomingOpen(false)} data-testid="my-work-later">
                  {labelText}
                  <span className={styles.toggleIcon}><Icon name="keyboard_arrow_up" size={20} /></span>
                </button>
              ) : (
                <div className={styles.groupLabel} data-first={first || undefined} data-tone={tone} data-group={g.key}>
                  {labelText}
                </div>
              )}
              <div className={styles.list} data-ruled={!last || undefined}>
                {g.tasks.map((t, at) => {
                  const k = keptOf(t.id)
                  const done = !!k && k.phase !== 'reopening'
                  /* (the to-do consistency round 2026-11-20 — K1 · K2 · K4 · K5 · K6) the To-dos list's line: the ring, the title, the kind when it
                     isn't General and the due in short words, the faces — and the whole line opens the to-do (the chevron went) */
                  return (
                    <TodoLine key={t.id} title={t.title} done={done} kept={done} due={t.dueAt} now={now} kind={t.kind} where={whereOf?.(t) ?? null} group={g.key}
                              members={membersOf?.(t.id) ?? []} outside={outsideOf(t)}
                              onTick={() => (k ? reopen(t) : tick(t, g.key, at))} onOpen={() => onOpenTask(t)}
                              tickTestId="my-work-tick" testId="my-work-row" metaClassName={styles.meta} />
                  )
                })}
              </div>
              {!last ? <CardRule /> : null}
            </Fragment>
          )
        })
      )}
    </Card>
  )
}
