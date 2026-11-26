import type { FeedRow } from '@/lib/notifications/model'
import { dueChip, pastDay, pastWhen } from '@/components/leads/tasks/task-card-words'   // (the to-do consistency round 2026-11-20, K1) a to-do's due as the To-dos list says it
import { daysSince, wallDate } from '@/lib/format'

/** (the to-do consistency round 2026-11-20, K1 — his "make sure all the task related are absolutely consistent") A to-do's due after "Due", in
    the To-dos list's own words (`dueChip`), lower-case after it: "Due today · 5:00 PM" · "Due tomorrow · 10:00 AM" · "Due Wed 25 Nov · 5:00 PM" ·
    "Due Sun 15 Nov · 10:00 AM · overdue" — the bell's to-do rows, the daily summary's and Maison AI's (was "Due Sat, 21 Nov ’26", no time). */
export function todoDueWords(due: Date, now: number): string {
  return `Due ${lowerDay(dueChip(due, false, now)?.text ?? '')}`
}
/** "Today · 5:00 PM" → "today · 5:00 PM" after "Due"; a day's name keeps its capital */
const lowerDay = (text: string) => (/^(Today|Tomorrow|Yesterday)\b/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text)

/** (round 6 2026-11-22 — the to-do consistency round's held #18, Vicky: "go with your recommendations") The reminders that come due on a DAY, never
    at a time: a milestone's last day (its "ends today" row is stamped 23:59 only so it is never late before midnight), an invoice's, a bill's, a PO's
    delivery, a lead's or a project's hold. Their line says the day alone; a reminder stamped with a moment (a lead untouched since it arrived, a
    push to Xero that failed) keeps its time, as a to-do with a time does. */
const ON_A_DAY: ReadonlySet<string> = new Set(['milestone_due', 'milestone_late', 'payment_overdue', 'bill_due', 'po_delivery_late', 'hold_due', 'project_hold_due'])

/** What a derived (Due) row says when — and whether it is late, which the bell draws in red and which puts the Due group first. One rule for the
    words and the red: the To-dos list's (`dueChip` on the one overdue clock, `isOverdue` — late from the day after, never on the day itself). */
export function dueOf(r: Pick<FeedRow, 'kind' | 'at' | 'due'>, now: number): { text: string; late: boolean } {
  /* (pending modules S18) a task due soon: in minutes when it is within the hour; a running project's task the alerts' lead time ahead ("Due
     tomorrow: …") on its day — it read "Due in 29 min" before, whatever its day. (the Dashboard redesigned, 2026-10-26 — P-13, one overdue clock) a
     task due today whose time has gone is due today, not late: overdue starts the next day, as the task lists count it (`isOverdue`). (the to-do
     consistency round 2026-11-20, K1) the day in the To-dos list's words with its hour; the T−30 reminder keeps its minutes ("Due in 12 min") */
  if (r.kind === 'task_due_soon') {
    const at = r.due ?? r.at + 30 * 60_000
    const m = Math.round((at - now) / 60_000)
    if (at > now && m <= 60) return { text: `Due in ${Math.max(1, m)} min`, late: false }
    return { text: todoDueWords(new Date(at), now), late: false }
  }
  /* (K1) a to-do past its day: the list's words, its hour kept when the row carries it — "Due Sun 15 Nov · 10:00 AM · overdue"; red in the bell (Overdue again 2026-11-25, REG-6511 — `dueChip`'s word) */
  if (r.kind === 'task_due') { const due = new Date(r.due ?? r.at); return { text: todoDueWords(due, now), late: dueChip(due, false, now)?.tone === 'late' } }
  /* (REG-1204) an invoice ready to send is waiting, not overdue, never red: "Ready since today" · "Ready since yesterday" · "Ready since Mon 16 Nov ·
     6 days" — (round 6) the day as the lists say a day gone by (`pastDay`: the year only when it isn't this one); the count from the second day */
  if (r.kind === 'invoice_ready') {
    const days = daysSince(r.at, now)   // (Vicky's pending calls 2026-11-25, R10-7) by the studio's day
    const day = days <= 0 ? 'today' : days === 1 ? 'yesterday' : pastDay(new Date(r.at), now)
    return { text: `Ready since ${day}${days >= 2 ? ` · ${days} days` : ''}`, late: false }
  }
  /* (round 6 2026-11-22, lane F's question 4 — Vicky: "go with your recommendations") a push to Xero that failed is not due, it happened: "Failed
     today · 3:12 PM" · "Failed yesterday · 9:05 AM" · "Failed Mon 16 Nov · 4:40 PM" (the lists' words for a moment gone by, `pastWhen`); still red
     and first in the Due group from the day after, as before, while it waits for Retry */
  if (r.kind === 'xero_failed') { const at = new Date(r.at); return { text: `Failed ${lowerDay(pastWhen(at, now))}`, late: dueChip(at, false, now)?.tone === 'late' } }
  /* (round 6 2026-11-22) every other Due row in the to-dos' words — "Due today" · "Due tomorrow" · "Due Mon 23 Nov" · "Due Tue 17 Nov · overdue" (the
     year only when it isn't this one; a time only when the record has one) — it read "Due Tue, 17 Nov ’26 · 5 days late" beside a to-do's "Due
     tomorrow · 5:00 PM" in the same group. How many days overdue stays on the record's own row (a milestone's "n days overdue" on the Schedule, an
     invoice's on Payments, a bill's on Finance › To do); the bell says the day and that it is overdue, as a to-do's row does. */
  const at = new Date(r.at)
  const due = ON_A_DAY.has(r.kind) ? wallDate(at) : at   // (Vicky's fixes 2026-11-26 — one clock) its day in Singapore, the date alone
  const chip = dueChip(due, false, now)
  return { text: `Due ${lowerDay(chip?.text ?? '')}`, late: chip?.tone === 'late' }
}

/** (UX audit V8) A follow-up's due line — the bell draws it, the daily summary writes it and Maison AI says it (pending modules S18). (round 6
    2026-11-22) In the to-dos' words for every row — `dueOf`. */
export const dueLine = (r: Pick<FeedRow, 'kind' | 'at' | 'due'>, now: number): string => dueOf(r, now).text
/** (round 6 2026-11-22) Whether a Due row is late — the bell's red words and its group order read the rule its words do. */
export const dueIsLate = (r: Pick<FeedRow, 'kind' | 'at' | 'due'>, now: number): boolean => dueOf(r, now).late
