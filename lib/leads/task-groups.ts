import { isDueToday, isOverdue, startOfDay, daysFromToday, studioDate, studioHour } from '@/lib/format'   // (Vicky's pending calls 2026-11-25, R10-7) one clock: the studio's day
import type { TaskRow } from '@/lib/leads/tasks'
import { stageLabel } from '@/lib/leads/enums'   // (Vicky's pending calls 2026-11-25, R10-6) "On hold" on screen

/*
 * (To-dos round 2 — Vicky 20 Nov 2026: "go with all your recommendations and build it"; the Urban Home report's tab "2 · To-dos", rounds 1 + 2)
 * ONE rule for how to-dos group, read by every view that shows them: the list's group heads, the Kanban's columns (desk and a tablet held
 * sideways) and the phone's card heads — on the To-dos place, a lead's To-dos tab and a project's. Pure; client-safe.
 *
 *   Due date — Overdue (key `overdue`) · Today · Next 7 days · Later (a to-do with no date sits at Later's end) · Done last. "Next 7 days" splits the chips'
 *              Upcoming in two so Later doesn't hold almost everything.
 *   Client   — one group per lead and per project (each its own — the old "Group by project" put every lead's to-dos in one "Leads" group),
 *              the most urgent first; General (no lead, no project) last. The head names the client first, the record under it.
 *   Milestone — a project's: its milestones in their order, then "Not in a milestone".
 *   None     — one run, no heads.
 *
 * A to-do ticked during this visit keeps the group it was in (`keep`) — Jerrold, 3:49: "it just disappears, very quickly… everything is gone".
 * Within a group the caller's order is kept as it came.
 */

export type TaskGroupBy = 'none' | 'due' | 'client' | 'milestone'
export const TASK_GROUP_BY_LABEL: Record<TaskGroupBy, string> = { none: 'None', due: 'Due date', client: 'Client', milestone: 'Milestone' }
/** The pill's words at the top of the list: "Grouped by due date" · "Not grouped". */
export const groupedWords = (by: TaskGroupBy): string => (by === 'none' ? 'Not grouped' : `Grouped by ${TASK_GROUP_BY_LABEL[by].toLowerCase()}`)
/** What a place offers: the To-dos place groups by client too; a lead's tab has one client; a project's tab adds its milestones. */
export const groupByChoices = (where: 'studio' | 'lead' | 'project'): TaskGroupBy[] =>
  where === 'studio' ? ['due', 'client', 'none'] : where === 'project' ? ['due', 'milestone', 'none'] : ['due', 'none']
export const isTaskGroupBy = (v: unknown): v is TaskGroupBy => v === 'none' || v === 'due' || v === 'client' || v === 'milestone'

export type DueBucket = 'overdue' | 'today' | 'week' | 'later' | 'done'
export const DUE_BUCKETS: readonly DueBucket[] = ['overdue', 'today', 'week', 'later', 'done']
/** (Overdue again 2026-11-25, REG-6511 — Vicky: "it can be overdue itself", "Everywhere"; reverses the consistency round's R2 "late") The group
    past its day reads **Overdue**, as the To-dos' rows, the bell and the Dashboard say it; its key `overdue` (and `?due=overdue`) stays. */
export const DUE_BUCKET_LABEL: Record<DueBucket, string> = { overdue: 'Overdue', today: 'Today', week: 'Next 7 days', later: 'Later', done: 'Done' }
/** (A4-13) A row inside the Overdue group says its day without its own "· overdue" — the group's head already says it, and the row keeps its red.
    Any other group (Client, Milestone, none) keeps the word. `text` = `dueChip`'s words; `groupKey` = the group the row is drawn in.
    (Vicky's pending calls 2026-11-25, OD-8 "as recommended") Wired: the To-dos table's Due cell, its phone cards, the Kanban's Overdue column, the
    Open to-dos card (a lead's and a project's Overview) and the Schedule's to-dos column — each keeps "overdue" in what a screen reader hears. */
export const dueWordsIn = (text: string, groupKey: string | null | undefined): string => (groupKey === 'overdue' ? text.replace(/ · overdue$/, '') : text)

/** The due bucket of a to-do on the host's clock — (R10-7) its day against the studio's today. */
export function dueBucketOf(t: Pick<TaskRow, 'done' | 'dueAt'>, now: number): DueBucket {
  if (t.done) return 'done'
  if (!t.dueAt) return 'later'
  if (isOverdue(t.dueAt, now)) return 'overdue'
  if (isDueToday(t.dueAt, now)) return 'today'
  return daysFromToday(t.dueAt, now) <= 7 ? 'week' : 'later'
}

/** The client a to-do is for — the client's name first, the record under it ("P-2026-002 · HDB 5-Room" · "Lead · New"). */
export type TaskClient = { key: string; label: string; sub: string; href: string | null; kind: 'project' | 'lead' | 'general'; leadId: string | null }
export function clientOfTask(t: Pick<TaskRow, 'lead'>): TaskClient {
  const l = t.lead
  if (l?.project) return { key: `p:${l.project.id}`, label: l.name, sub: `${l.project.number} · ${l.project.name.split(' — ')[0]}`, href: `/projects/${l.project.id}/tasks`, kind: 'project', leadId: l.id }
  if (l) return { key: `l:${l.id}`, label: l.name, sub: `Lead · ${stageLabel(l.stage)}`, href: `/leads/${l.id}/tasks`, kind: 'lead', leadId: l.id }
  return { key: 'general', label: 'General', sub: 'No lead or project', href: null, kind: 'general', leadId: null }
}

export type TaskGroup = {
  key: string
  label: string
  /** The record under a client's name; nothing for a due bucket. */
  sub?: string
  /** Go to project / Go to lead. */
  href?: string | null
  hrefLabel?: string
  /** 'late' — the Overdue bucket's red word (with its own words, never colour alone); the tone key stays. */
  tone?: 'late'
  ids: string[]
  /** Open to-dos in the group, and how many of them are late (a client's head says "n overdue"). */
  open: number
  late: number
  /** What a to-do added from this group starts with — the group's day, client or milestone. Absent: the group takes no add (Overdue, Done). */
  add?: { bucket?: DueBucket; leadId?: string | null; milestoneId?: string | null }
}

type Opts = {
  /** A to-do ticked during this visit → the group it was in when ticked (by key). */
  keep?: ReadonlyMap<string, string>
  /** A project's milestones, in their order — `milestone` grouping. */
  milestones?: readonly { id: string; title: string }[]
  /** Include the due buckets that hold nothing (the Kanban's columns stay put); Done is never forced. */
  allBuckets?: boolean
}

const keyOf = (t: TaskRow, by: TaskGroupBy, now: number): string =>
  by === 'due' ? dueBucketOf(t, now) : by === 'client' ? clientOfTask(t).key : by === 'milestone' ? (t.done ? 'done' : t.milestoneId ?? 'none') : 'all'
/** (lane A, an added export) The key of the group a to-do sits in — the list's `keep` map is built from a ticked to-do's row as it was. */
export const taskGroupKey = (t: TaskRow, by: TaskGroupBy, now: number): string => keyOf(t, by, now)

/** The groups of a list, in reading order. `none` → one group with key 'all' (the caller draws no head). */
export function groupTasks(tasks: readonly TaskRow[], by: TaskGroupBy, now: number, opts: Opts = {}): TaskGroup[] {
  const buckets = new Map<string, TaskRow[]>()
  for (const t of tasks) {
    const k = opts.keep?.get(t.id) ?? keyOf(t, by, now)
    const list = buckets.get(k)
    if (list) list.push(t); else buckets.set(k, [t])
  }
  const stats = (list: TaskRow[]) => ({ ids: list.map((t) => t.id), open: list.filter((t) => !t.done).length, late: list.filter((t) => !t.done && isOverdue(t.dueAt, now)).length })

  if (by === 'none') return [{ key: 'all', label: '', ...stats([...tasks]), add: {} }]

  if (by === 'due') {
    return DUE_BUCKETS.filter((b) => buckets.has(b) || (opts.allBuckets && b !== 'done')).map((b) => ({
      key: b, label: DUE_BUCKET_LABEL[b], tone: b === 'overdue' ? 'late' as const : undefined, ...stats(buckets.get(b) ?? []),
      add: b === 'overdue' || b === 'done' ? undefined : { bucket: b },
    }))
  }

  if (by === 'milestone') {
    const order = [...(opts.milestones ?? []).map((m) => m.id), 'none', 'done']
    const title = (k: string) => (k === 'none' ? 'Not in a milestone' : k === 'done' ? 'Done' : opts.milestones?.find((m) => m.id === k)?.title ?? 'Milestone')
    return order.filter((k) => buckets.has(k) || (opts.allBuckets && k !== 'done')).map((k) => ({
      key: k, label: title(k), ...stats(buckets.get(k) ?? []), add: k === 'done' ? undefined : { milestoneId: k === 'none' ? null : k },
    }))
  }

  /* client: the most urgent first — the earliest open due date (undated after dated), then by name; General last */
  const urgency = (list: TaskRow[]) => {
    const due = list.filter((t) => !t.done && t.dueAt).map((t) => t.dueAt!.getTime())
    return due.length ? Math.min(...due) : list.some((t) => !t.done) ? Number.MAX_SAFE_INTEGER - 1 : Number.MAX_SAFE_INTEGER
  }
  const groups = [...buckets.entries()].map(([k, list]) => ({ k, list, c: clientOfTask(list[0]!), u: urgency(list) }))
  groups.sort((a, b) => (a.k === 'general' ? 1 : 0) - (b.k === 'general' ? 1 : 0) || a.u - b.u || a.c.label.localeCompare(b.c.label))
  return groups.map(({ k, list, c }) => ({
    key: k, label: c.label, sub: c.sub, href: c.href, hrefLabel: c.kind === 'project' ? 'Go to project' : c.kind === 'lead' ? 'Go to lead' : undefined,
    ...stats(list), add: { leadId: c.leadId },
  }))
}

/** The due date a to-do added from a due group starts with: Today → today at the next whole hour (9:00 at the earliest, 17:00 at the latest
 *  — and, after 17:00, still ahead: the next whole hour till 23:00, then today with no time); Next 7 days → tomorrow at 10:00; Later → eight
 *  days on at 10:00. (invented rule, To-dos round 2 — the house presets' 10:00, task-card-words PRESET_HOUR; the bug-hunt 2026-11-21, R1-10:
 *  after 5 pm it gave today 5:00 PM, a time already gone) */
export function addDueFor(bucket: DueBucket, now: number): Date | null {
  const d = studioDate(now)   // (R10-7) the studio's today
  if (bucket === 'today') {
    /* the next whole hour on the member's own clock while the studio's day is theirs too; once the studio's day has turned (after 21:30 in India)
       its day has only begun — the studio's own hour, so 9:00 */
    const next = (d.getTime() === startOfDay(new Date(now)) ? new Date(now).getHours() : studioHour(now)) + 1
    if (next > 23) return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
    const h = next > 17 ? next : Math.max(next, 9)
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, 0, 0, 0)
    return daysFromToday(at, now) === 0 ? at : d   // an hour that would fall on the studio's tomorrow: today with no time
  }
  if (bucket === 'week') return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 10, 0, 0, 0)
  if (bucket === 'later') return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 8, 10, 0, 0, 0)
  return null
}

/** Today keeps a dragged to-do's own time (10:00 when it has none) — the Kanban's drop on Today. (R10-7) On the studio's today. */
export function todayAtSameTime(due: Date | null, now: number): Date {
  const d = studioDate(now); const h = due ? due.getHours() : 10; const m = due ? due.getMinutes() : 0
  const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h || m ? h : 10, h || m ? m : 0, 0, 0)
  return daysFromToday(at, now) === 0 ? at : d   // (R10-7) its time would fall on the studio's tomorrow: today with no time
}
