import { displayTime, hasTime, isDueToday, isOverdue, daysFromToday, stampOn, studioDate, studioYear, wallOf } from '@/lib/format'   // (Vicky's pending calls 2026-11-25, R10-7) one clock: the studio's day
import { viaTodoPlace } from '@/lib/menu/todo-door'   // (the consistency round 2026-11-25 — A2-18, REG-6364)

/*
 * (Leads on the move, L4 — P-10 · C-05 · C-06 · C-20 · A-09, his marks 2026-10-23 "continue the leads") The words a task says on the move, pure:
 * the due day as a chip on the phone card and the tablet's Due cell ("Today · 10:00 AM", "Tomorrow", "Thu 22 Oct · 10:00 AM", "Mon 19 Oct · overdue"),
 * and the due presets "call back tomorrow at 10" is made of — Tomorrow 10:00 · In 3 days · Next week · Pick a day — on the quick add, the task
 * panel and (L3) the listing card's Tasks sheet. Every word comes from the task's own date; nothing about the client is invented.
 */

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export type DueTone = 'late' | 'today' | 'done' | 'none'
export type DueChip = { text: string; tone: DueTone }

/** "Thu 22 Oct" — the day with its date; with its year ("Thu 7 Jan ’27") only when `now` is given and the year is not this one. */
export function shortDay(d: Date, now?: number): string {
  const w = wallOf(d)   // (Vicky's fixes 2026-11-26 — one clock) a moment's day in Singapore, a date's own
  const year = now !== undefined && w.year !== studioYear(now) ? ` ’${String(w.year).slice(2)}` : ''
  return `${DAYS[w.weekday]} ${w.day} ${MONTHS[w.month]}${year}`
}

/** (the calm Leads listing 2026-11-21, L7) A moment already past, as people say it: "Today · 11:30 AM", "Yesterday · 4:15 PM", "Mon 16 Nov · 11:30 AM"
 *  — `shortDay`'s words with the time always kept (a contact always has one). (the calm Leads follow-ups 2026-11-21, lane L's question 4) From
 *  another year it drops the weekday and carries the year instead — "30 Dec ’25 · 6:00 PM" — so it stands whole in the listing's column every
 *  January. The desk listing's Last contact. A moment later than today (a clock that drifted) reads as its day, never as "Today". */
export function pastWhen(d: Date, now: number): string {
  const days = -daysFromToday(d, now)   // (R10-7) Today / Yesterday by the studio's day
  const day = days === 0 ? 'Today' : days === 1 ? 'Yesterday' : pastDay(d, now)
  return `${day} · ${displayTime(d)}`
}

/** (the calm Leads follow-ups 2026-11-21, lane L's questions 3 · 4) A day already past, as the listing prints it: this year "Mon 16 Nov"
 *  (`shortDay`); another year without its weekday, with its year — "30 Dec ’25" — so it stands whole in a narrow column. The desk listing's
 *  Created, and `pastWhen`'s day. */
export function pastDay(d: Date, now: number): string {
  const w = wallOf(d)   // (one clock)
  return w.year !== studioYear(now) ? `${w.day} ${MONTHS[w.month]} ’${String(w.year).slice(2)}` : shortDay(d)
}

/** The due chip on a phone card and in a tablet's Due cell: what a designer on site reads in a glance — the day first, its time after,
 *  overdue in red with its hour kept ("Mon 19 Oct · 10:00 AM · overdue" — Dane UAT 5.13's day and time; (Overdue again 2026-11-25, REG-6511)
 *  was "· late"), a completed task's day quiet. No date:
 *  null (the card says nothing; the panel's When sets it). */
export function dueChip(due: Date | null | undefined, done: boolean, now: number): DueChip | null {
  if (!due) return null
  const time = hasTime(due) ? ` · ${displayTime(due)}` : ''
  if (done) return { text: `${shortDay(due, now)}${time}`, tone: 'done' }
  if (isOverdue(due, now)) return { text: `${shortDay(due, now)}${time} · overdue`, tone: 'late' }
  if (isDueToday(due, now)) return { text: `Today${time}`, tone: 'today' }
  const days = daysFromToday(due, now)   // (R10-7) Tomorrow by the studio's day
  if (days === 1) return { text: `Tomorrow${time}`, tone: 'none' }
  return { text: `${shortDay(due, now)}${time}`, tone: 'none' }
}

/** The presets, in the order the brief draws them. `pick` is the calendar's own row (the house date picker with its time). */
export type DuePreset = 'tomorrow' | 'in3' | 'nextWeek'
export const DUE_PRESETS: readonly { key: DuePreset; label: string }[] = [
  { key: 'tomorrow', label: 'Tomorrow 10:00' },
  { key: 'in3', label: 'In 3 days' },
  { key: 'nextWeek', label: 'Next week' },
]
export const PICK_A_DAY = 'Pick a day'
/** Every preset lands at 10:00 in the morning — the hour "call back tomorrow at 10" names. */
export const PRESET_HOUR = 10

/** The date a preset means, from the host's clock: tomorrow at 10:00 · three days on at 10:00 · the coming Monday at 10:00 (a Monday's own
 *  "next week" is the Monday after). (R10-7) Counted from the studio's today. */
export function presetDate(key: DuePreset, now: number): Date {
  const today = studioDate(now)
  const at = (offset: number) => stampOn(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset), PRESET_HOUR, 0)   // (Vicky's fixes 2026-11-26 — one clock) 10:00 in Singapore
  if (key === 'tomorrow') return at(1)
  if (key === 'in3') return at(3)
  const toMonday = ((8 - today.getDay()) % 7) || 7
  return at(toMonday)
}

/** Which preset a date is (to light its chip), or null — a date picked from the calendar, or none. */
export function presetOf(due: Date | null | undefined, now: number): DuePreset | null {
  if (!due) return null
  for (const p of DUE_PRESETS) if (presetDate(p.key, now).getTime() === due.getTime()) return p.key
  return null
}

/** The fourth chip's words: "Pick a day" until a calendar day is picked, then that day ("Fri 30 Oct · 10:00 AM"). */
export function pickedLabel(due: Date | null | undefined, now: number): string {
  if (!due || presetOf(due, now)) return PICK_A_DAY
  return `${shortDay(due, now)}${hasTime(due) ? ` · ${displayTime(due)}` : ''}`
}

/**
 * (the consistency round 2026-11-25 — A2-18, REG-6364; the two-studios audit) Where a to-do's For opens from the To-dos place: the record's To-dos
 * tab — or, when the studio's menu closes that tab for this role and the To-dos place takes it over (`viaTodoPlace`: an Urban Home Design
 * Designer), the record itself, so the press still reaches the project or the lead: a project opens on the role's own tab (Schedule, whose column
 * holds the same to-dos — `projectOpenSlug`), a lead on its page. The tab's address narrowed this very list to the lead and never got there.
 */
export function forDoorOf(rec: { kind: 'project' | 'lead'; id: string }, role: string | null | undefined): string {
  const base = `/${rec.kind === 'project' ? 'projects' : 'leads'}/${rec.id}`
  return viaTodoPlace(role, rec.kind) ? base : `${base}/tasks`
}
