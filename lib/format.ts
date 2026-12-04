/**
 * Formatting per the designer's rules (build plan, verification round 3):
 * - INPUT fields: numeric d/m/yyyy (e.g. 12/8/2026)
 * - DISPLAY views: "12 Mar '26"; date-times "12 Mar '26, 3:00 PM"
 * - Money: S$ with en-SG grouping, no decimals (mock: "70,500", "S$70,500")
 */

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

/* (Vicky's fixes 2026-11-26, round 13 lane E — one clock) every date and time below is read on ONE clock, the studio's (Singapore), as every day
   already is (R10-7): a moment (anything with a time) prints its wall time and its day in Singapore; a date with no time (stamped at this
   machine's midnight, `hasTime` false) prints its own calendar date. `wallOf` is that rule; nothing below reads a Date's local getters. */
export function displayDate(d: Date): string {
  const w = wallOf(d)
  return `${w.day} ${MONTHS[w.month]} ’${String(w.year).slice(2)}`
}

/** (the calm project 2026-11-21, P7) A date as people say it: "27 Sep" this year, "27 Sep ’27" any other — the calm UI build's rule for a day
    (T-11, `ticketDay`), on the host's clock (`now`, never Date.now() in render). */
export function displayDateNear(d: Date, now: number): string {
  const w = wallOf(d)
  return w.year === studioYear(now) ? `${w.day} ${MONTHS[w.month]}` : displayDate(d)   // (R10-7) this year = the studio's year
}

const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

/** (the calm lead Overview 2026-11-21) A day with its weekday as people say it: "Fri 27 Nov" this year, "Fri 27 Nov ’27" any other — the to-do
    lists' `shortDay` words (components/leads/tasks/task-card-words.ts), here for a page outside them. */
export function displayDayNear(d: Date, now: number): string {
  return `${DAYS[wallOf(d).weekday]} ${displayDateNear(d, now)}`
}

/** (the calm lead Overview 2026-11-21) `displayDue`'s date to plan by, without this year's year: "Fri 27 Nov · 10:00 AM", "Fri 27 Nov ’27" —
    the time after a dot when it has one. */
export function displayDueNear(d: Date, now: number): string {
  return hasTime(d) ? `${displayDayNear(d, now)} · ${displayTime(d)}` : displayDayNear(d, now)
}

/** Activity rows (858:24970): "Tue, 25 Aug ’26". */
export function displayDateLong(d: Date): string {
  return `${DAYS[wallOf(d).weekday]}, ${displayDate(d)}`
}

const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December']
const DAYS_FULL = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
/** (REG-592) A template's long date: "17 September 2026". */
export function displayDateFull(d: Date): string {
  const w = wallOf(d)
  return `${w.day} ${MONTHS_FULL[w.month]} ${w.year}`
}
/** (REG-592) The long date with the day's name — "Sunday, 7 February 2026", Dyel's format. */
export function displayDateFullWeekday(d: Date): string {
  return `${DAYS_FULL[wallOf(d).weekday]}, ${displayDateFull(d)}`
}

/** My work card head (858:24989): "Wed, 26 Aug". */
export function displayDayMonth(d: Date): string {
  const w = wallOf(d)
  return `${DAYS[w.weekday]}, ${w.day} ${MONTHS[w.month]}`
}

/** (audit 2026-09-26, F128) A day and a short month, "25 Sep" — a new design's default name, the same months as every other date (never the
    server's locale data, which prints "25 Sept"). */
export function displayDayShortMonth(d: Date): string {
  const w = wallOf(d)
  return `${w.day} ${MONTHS[w.month]}`
}

const LONG_DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
/** Files grid group head (931:39123): "Friday, 17 Jul ’26". */
export function displayDateWeekday(d: Date): string {
  return `${LONG_DAYS[wallOf(d).weekday]}, ${displayDate(d)}`
}

/** File size as the mock types it (931:40181 "711 KB"): whole KB below 1 MB, one decimal MB above. */
export function fileSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return '—'   // (the calm UI build 2026-10-27, T-08) the house's one empty mark
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`
}

/** Activity rows: "8:59 PM" — bare hour (REG-250, user 2026-09-01: "remove 0 in time … across the pages"),
    as the other three date-time formatters below already print it; the mock's zero-padded "08:59 PM"
    (931:48007) is overridden. */
export function displayTime(d: Date): string {
  return clockWords(wallOf(d))
}
/** "8:59 PM" of a wall's hour and minute — the one way a time is written. */
const clockWords = (w: { hour: number; minute: number }): string => `${w.hour % 12 || 12}:${String(w.minute).padStart(2, '0')} ${w.hour < 12 ? 'AM' : 'PM'}`

/** Notes list (931:44902): "17 Jul ’26・12:34 PM" — a katakana middle dot between date and time. */
export function displayDateTimeDot(d: Date): string {
  return `${displayDate(d)}・${displayTime(d)}`
}

/** (the calm lead Overview 2026-11-21) `displayDateTimeDot` without this year's year — an Activity sentence's moment: "20 Nov・10:00 AM",
    "20 Nov ’25・10:00 AM" another year. */
export function displayDateTimeDotNear(d: Date, now: number): string {
  return `${displayDateNear(d, now)}・${displayTime(d)}`
}

/* ── (the consistency round 2026-11-25 — Vicky: "fix all of them without any issues"; R1, additive: other lanes may call these) ─────────── */

/** A moment planned on a day, as the To-dos say it (`dueChip`): "Today · 10:00 AM" · "Tomorrow · 3:00 PM" · "Thu 26 Nov · 3:00 PM" · "Thu 7 Jan ’27"
    — `displayDueNear` with today and tomorrow named. A meeting's When and its snackbars. */
export function displayWhenNear(d: Date, now: number): string {
  const days = daysFromToday(d, now)   // (R10-7) from the studio's today
  const time = hasTime(d) ? ` · ${displayTime(d)}` : ''
  if (days === 0) return `Today${time}`
  if (days === 1) return `Tomorrow${time}`
  return displayDueNear(d, now)
}

/** A moment already past, said with its day and time: "Sat 26 Sep · 12:00 PM" this year, "Sat 26 Sep ’25 · 12:00 PM" another — the time always
    kept (a note or a log always has one, midnight too). The Notes list and the Notes & logs popup. */
export function displayDayTimeNear(d: Date, now: number): string {
  return `${displayDayNear(d, now)} · ${displayTime(d)}`
}

const MONTH_RX = MONTHS.join('|')
/** A sentence written with a date inside it — an Activity line whose words were stored when it happened ("due 4 Dec ’26", "Till Fri, 11 Dec ’26"),
    a row from another module — said in the house words: this year's ’yy goes and the weekday takes no comma ("due 4 Dec", "Till Fri 11 Dec");
    another year's stays. Words in quotation marks (a name, a client's own message) are left exactly as written. */
export function nearText(text: string, now: number): string {
  const yy = String(studioYear(now)).slice(2)   // (one clock) this year = the studio's
  const dated = new RegExp(`(\\d{1,2} (?:${MONTH_RX})) ’(\\d\\d)(?!\\d)`, 'g')
  const comma = new RegExp(`\\b(${DAYS.join('|')}), (\\d{1,2} (?:${MONTH_RX}))`, 'g')
  return text.split(/(“[^”]*”?)/).map((part) => (part.startsWith('“') ? part
    : part.replace(dated, (m, day: string, y: string) => (y === yy ? day : m)).replace(comma, '$1 $2'))).join('')
}

/** (round 19, lane M — PRJ-04, "one fact, one number") A sentence written with a sum inside it — an Activity line whose words were stored when it
    happened ("paid S$7,630.00", "from S$48,600.00 to S$60,000.00") — said as every row says a sum: `moneyCard`, "S$ 7,630", whole dollars, a space.
    Words in quotation marks (a name, a client's own message) stay exactly as written. A figure with no "S$" before it ("Budget (S$): 68,000") stays. */
export function cardMoneyText(text: string): string {
  return text.split(/(“[^”]*”?)/).map((part) => (part.startsWith('“') ? part
    : part.replace(/S\$ ?(\d+(?:,\d{3})*)(?:\.(\d{1,2}))?(?!\d)/g, (_m, whole: string, cents?: string) => moneyCard(Math.round((Number(whole.replace(/,/g, '')) + Number(`0.${cents ?? '0'}`)) * 100))))).join('')
}

/** The studio's offset from UTC, in minutes — Singapore, no daylight saving (the Dashboard's `studioDay` reads the same clock). */
export const STUDIO_UTC_OFFSET_MIN = 480
/** (A4-25) The studio's wall clock as a moment on this machine's clock: whatever zone the browser or the server is in, its local day and hour read
    as the studio's — so "today" (a card's head, its Today group) is the studio's day, as the Dashboard says it, never the viewer's own after 21:30
    in India. Pure: the same answer on the server and in the browser. */
export const onStudioClock = (now: number): number => now + (STUDIO_UTC_OFFSET_MIN + new Date(now).getTimezoneOffset()) * 60_000
/* (Vicky's fixes 2026-11-26 — one clock) `onStudioClock` moves a moment so this machine's LOCAL getters read the studio's wall; the house formatters
   now read the studio's wall themselves (`wallOf`), so a moment moved with it and then printed through them would move twice. Hand them the real
   moment; keep `onStudioClock` for code that must read local getters (a third-party API). */

/* ── (Vicky's pending calls 2026-11-25, R10-7 "as recommended" — one clock for "today") ───────────────────────────────────────────────────────
   Every today / tomorrow / yesterday / overdue / week decision in the app reads THESE, so the To-dos, a lead's Open to-dos, the bell, the lists and
   the Dashboard agree on the day — the studio's (Singapore), as the Dashboard always said it:
   · **today is the studio's calendar day**;
   · **a moment** (anything with a time — a due at 10:00 AM, a call logged, a lead added, a to-do ticked) **falls on the studio's day it happens in**, so
     whatever happens now is always today — the Dashboard's own rule for its news (lib/dashboard/since.ts `studioDay`);
   · **a date with no time** (a due stamped at this machine's midnight, `hasTime` false) **is its own calendar date**.
   Between 21:30 and midnight in India the studio's day has already turned: a to-do due on the 25th reads overdue at 22:30 on the 25th, one due on
   the 26th reads Today — the day the Dashboard's greeting names. (Vicky's fixes 2026-11-26) Times are the studio's too (`studioParts`, below):
   that to-do at 11:00 PM in Singapore reads "11:00 PM", never India's 8:30 PM beside Singapore's day. Pure: callers pass the real moment (`Date.now()` captured by the host), never one already moved onto the studio's clock. */
const STUDIO_MS = STUDIO_UTC_OFFSET_MIN * 60_000

/* ── (Vicky's fixes 2026-11-26, round 13 lane E — "fix these": one clock) every time printed, picked and stamped on the studio's clock ─────────
   R10-7 made the DAY the studio's; times still printed on this machine's clock, so between 21:30 and midnight in India a moment sat on the studio's
   next day with an Indian evening time beside it ("Today · 10:00 PM" for a call at 00:30 in Singapore). Now there is one clock:
   · a MOMENT (any stamp with a time) prints, and is picked, as its wall time in Singapore — `studioParts`; a wall time a member picks or a preset
     names is that time in Singapore — `studioMoment`;
   · a DATE WITH NO TIME (stamped at this machine's midnight, `hasTime` false) stays its own calendar date — never shifted;
   · `wallOf` is the two together: what every house formatter reads; `stampOf` is the reverse: what a picker, a preset or a parsed field writes
     (12:00 AM = the date with no time, the house's rule since Dane UAT 5.05; any other time = that wall time in Singapore).
   Pure and zone-free: the fixed +08:00 and UTC getters only — the same answer on the server and in the browser, wherever either runs. In Singapore
   (every real studio) nothing changes; a machine elsewhere reads Singapore's time. */
/** The wall a stamp is read on: calendar date (month 0-based, weekday 0 = Sunday) and the time of day. */
export type Wall = { year: number; month: number; day: number; weekday: number; hour: number; minute: number }
/** A moment's wall on the studio's clock (Singapore) — whatever zone this machine is in. */
export const studioParts = (t: Date | number): Wall => {
  const s = new Date(+t + STUDIO_MS)
  return { year: s.getUTCFullYear(), month: s.getUTCMonth(), day: s.getUTCDate(), weekday: s.getUTCDay(), hour: s.getUTCHours(), minute: s.getUTCMinutes() }
}
/** The wall a stamp is read on: a moment — the studio's clock (`studioParts`); a date with no time — its own calendar date, at 00:00. */
export const wallOf = (d: Date | number): Wall => {
  const x = d instanceof Date ? d : new Date(d)
  if (hasTime(x)) return studioParts(x)
  return { year: x.getFullYear(), month: x.getMonth(), day: x.getDate(), weekday: x.getDay(), hour: 0, minute: 0 }
}
/** The instant a wall time in Singapore is — `studioMoment(2026, 10, 26, 23, 0)` = 11:00 PM on 26 Nov in Singapore, on any machine. Month 0-based;
    days and months past their end roll over (as `new Date` does). */
export const studioMoment = (y: number, m: number, d: number, h = 0, min = 0): Date => new Date(Date.UTC(y, m, d, h, min) - STUDIO_MS)
/** What a wall date and time are stored as: 12:00 AM — the date with no time (this machine's midnight, the house's rule: `hasTime`); any other time —
    that wall time in Singapore (`studioMoment`). What every picker, preset and parsed field writes. */
export const stampOf = (y: number, m: number, d: number, h = 0, min = 0): Date => (h || min ? studioMoment(y, m, d, h, min) : new Date(y, m, d))
/** `stampOf` on a calendar date held as this machine's midnight (`studioDate`, a picker's day cell): that date at h:mm in Singapore. */
export const stampOn = (day: Date, h = 0, min = 0): Date => stampOf(day.getFullYear(), day.getMonth(), day.getDate(), h, min)
/** A stamp's calendar date as this machine's midnight — what a date field holds and a day cell is: a moment's day in Singapore, a date's own. */
export const wallDate = (d: Date | number): Date => { const w = wallOf(d); return new Date(w.year, w.month, w.day) }
/** A stamp moved on the one clock's calendar — `months` then `days` on, its wall time kept: a moment stays a moment (the same wall time in Singapore,
    seconds kept), a date with no time stays a date. A month's day is kept, or its last day (a 31st + 1 month = the 30th): a defects period, a
    billing month. */
export function wallShift(d: Date | number, months = 0, days = 0): Date {
  const x = d instanceof Date ? d : new Date(d)
  const w = wallOf(x)
  const last = new Date(Date.UTC(w.year, w.month + months + 1, 0)).getUTCDate()
  const day = Math.min(w.day, last) + days
  if (!hasTime(x)) return new Date(w.year, w.month + months, day)
  return new Date(studioMoment(w.year, w.month + months, day, w.hour, w.minute).getTime() + (((x.getTime() % 60_000) + 60_000) % 60_000))
}
/** A stamp's day as 'yyyy-mm-dd' on the one clock — a file's name, a per-day key: a moment's day in Singapore (never UTC's `toISOString`, a day behind
    before 8 AM there), a date's own. */
export const isoDayOf = (d: Date | number): string => { const w = wallOf(d); return `${w.year}-${String(w.month + 1).padStart(2, '0')}-${String(w.day).padStart(2, '0')}` }
/** A locale-written date or time (`toLocaleString`'s own words and options — "3:05 pm", "25 Sept", "November 2026") read on the one clock: a
    moment in Singapore, a date with no time its own. Zone-free: the wall is printed in UTC, the one zone every runtime carries. For the few places
    that print through the locale instead of the house formatters above. */
export const studioLocale = (d: Date | number, opts: Intl.DateTimeFormatOptions, locale = 'en-SG'): string => {
  const w = wallOf(d)
  return new Date(Date.UTC(w.year, w.month, w.day, w.hour, w.minute)).toLocaleString(locale, { ...opts, timeZone: 'UTC' })
}
/** The studio's calendar day of an instant, as a day number — the scale of `calendarDay`, the Schedule's `dayOf` (lib/projects/schedule-model.ts)
    and the Dashboard's `studioDay` (lib/dashboard/since.ts), which give the same number. */
export const studioDayNumber = (t: number | Date): number => Math.floor((+t + STUDIO_MS) / DAY_MS)
/** The day a stamp falls on, as a day number: a moment — the studio's day it happens in; a date with no time — its own calendar date. */
export const dayOfStamp = (d: Date | number): number => { const x = d instanceof Date ? d : new Date(d); return hasTime(x) ? studioDayNumber(x) : calendarDay(x) }
/** Whole days from the studio's today to a stamp's day: 0 today, 1 tomorrow, −1 yesterday. */
export const daysFromToday = (d: Date | number, now: number): number => dayOfStamp(d) - studioDayNumber(now)
/** Whole days since a stamp's day, to the studio's today (0 the same day) — "n days ago", "n days overdue", "Setting up for n days". */
export const daysSince = (d: Date | number, now: number): number => -daysFromToday(d, now)
/** The instant the studio's day began (midnight in Singapore), `days` on — where a range of moments starts ("added today", "the last 7 days"). */
export const studioDayBegan = (now: number, days = 0): number => (studioDayNumber(now) + days) * DAY_MS - STUDIO_MS
/** The studio's calendar date (+ `days`), as a local Date at midnight — what a "Today" / "Tomorrow" / "Next week" preset stamps a due on, the
    date a picker rings as today. */
export const studioDate = (now: number, days = 0): Date => { const s = studioParts(now); return new Date(s.year, s.month, s.day + days) }
/** `studioDate` as a number: this machine's midnight of the studio's date — compared with dates stamped with no time (a Hangout's day). */
export const studioToday = (now: number): number => studioDate(now).getTime()
/** The studio's hour now (0–23), on its own wall clock. */
export const studioHour = (now: number): number => studioParts(now).hour
/** The studio's year — "this year's" dates drop their year. */
export const studioYear = (now: number): number => studioParts(now).year

/** Lead returned card (858:24095): "28 Aug ’26, 4:30PM" — no space before the meridiem, as the mock types it. */
export function displayDateTimeTight(d: Date): string {
  return `${displayDate(d)}, ${displayTime(d).replace(' ', '')}`
}

/** Header meta chip (858:24783): "S$ 70.5K" — one decimal, trailing zero dropped; below S$1K the full number. */
export function moneyCompact(minor: number): string {
  const n = minor / 100
  if (n >= 1_000_000) return `S$ ${trimZero((n / 1_000_000).toFixed(1))}M`
  if (n >= 1_000) return `S$ ${trimZero((n / 1_000).toFixed(1))}K`
  return `S$ ${money(minor)}`
}
const trimZero = (s: string) => s.replace(/\.0$/, '')

/** (the calm UI build 2026-10-27 — the audit's 3-20, T-11) "30 Jul ’26 · 12:00 PM" — the house dot before the time, as `displayDue` writes it
    (was "30 Jul ’26, 12:00 PM": never a comma before the time). */
export function displayDateTime(d: Date): string {
  return `${displayDate(d)} · ${displayTime(d)}`
}

/** What a date field holds, `d/m/yyyy` — (one clock) a moment's date in Singapore, a date's own. */
export function inputDate(d: Date): string {
  const w = wallOf(d)
  return `${w.day}/${w.month + 1}/${w.year}`
}

/** (Dane UAT 5.05) Whether a due date carries a time: a date-only due is stamped at local midnight (`startOfDay` below), so midnight
    means "no time" and prints none. */
export const hasTime = (d: Date): boolean => d.getHours() !== 0 || d.getMinutes() !== 0

/** (Dane UAT 5.13 · 5.05) A date people plan by — a task's due, a follow-up, a quote's Due or Valid until, On hold till — with its
    day, "Sat, 3 Oct ’26" (`displayDateLong`, REG-167), and the time after a dot when it has one: "Sat, 3 Oct ’26 · 10:00 AM".
    Created, updated, sent and history dates keep `displayDate`: they look back, not ahead. */
export function displayDue(d: Date): string {
  return hasTime(d) ? `${displayDateLong(d)} · ${displayTime(d)}` : displayDateLong(d)
}

/** (Dane UAT 4.22) How far off a due date is, in calendar days as `isOverdue` counts them: "today" · "tomorrow" · "in 3 days" ·
    "1 day overdue" · "3 days overdue" ((Overdue again 2026-11-25, REG-6511) was "late"). */
export function dueDistance(d: Date, now: number): string {
  const days = daysFromToday(d, now)   // (R10-7) from the studio's today
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days > 1) return `in ${days} days`
  return `${-days} ${days === -1 ? 'day' : 'days'} overdue`
}
/** (the Dashboard redesigned, 2026-10-26 — P-13 "one fact, one number": "5 days overdue", never "(5d)") How late an overdue task is, in calendar
    days as `isOverdue` counts them — "1 day overdue" · "5 days overdue"; '' when it is not overdue. Every task list and card says it so. */
export function overdueWords(d: Date | null | undefined, now: number): string {
  if (!d || !isOverdue(d, now)) return ''
  const n = daysSince(d, now)   // (R10-7) to the studio's today
  return `${n} ${n === 1 ? 'day' : 'days'} overdue`
}

/** Relative time, as on kanban cards. (the calm UI build 2026-10-27 — the audit's 1-24 · 3-20 · 5-49, T-11 one format) spelled out, as the
    Dashboard already says it: "just now" · "5 min ago" · "3 hours ago" · "yesterday" · "4 days ago", then the house date (was "5m ago" ·
    "3h ago" · "4d ago"). */
export function relativeTime(d: Date, now = new Date()): string {
  const s = Math.max(0, (now.getTime() - d.getTime()) / 1000)
  if (s < 60) return 'just now'
  const mi = Math.floor(s / 60)
  if (mi < 60) return `${mi} min ago`
  const h = Math.floor(mi / 60)
  if (h < 24 && daysSince(d, now.getTime()) === 0) return `${h} ${h === 1 ? 'hour' : 'hours'} ago`   // (R10-7) the same day = the studio's today
  const days = Math.max(1, daysSince(d, now.getTime()))   // (parity P-29) whole calendar days, as every other count — never one fewer late in the day; (R10-7) to the studio's today
  if (days === 1) return 'yesterday'
  if (days < 30) return `${days} days ago`
  return displayDate(d)
}

/** Table budget cell shows bare grouped number ("70,500"); S$ prefix where the mock has it. */
/** Keep digits only — what a numeric field accepts from typing or paste. */
export function digitsOnly(raw: string): string {
  return raw.replace(/\D/g, '')
}

/**
 * (REG-651, price book parity Q-01) A decimal as typed: digits and one point, at most `places` decimals, thousands commas dropped —
 * "2.80" stays "2.80", "1,500" is "1500", "12.5.3" is "12.5". The whole-dollar `groupDigits` below never takes a point.
 */
export function decimalTyped(raw: string, places = 3): string {
  const s = raw.replace(/[^\d.]/g, '')
  const i = s.indexOf('.')
  return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '').slice(0, places)
}
/** A money figure as typed: dollars and cents. */
export const moneyTyped = (raw: string): string => decimalTyped(raw, 2)

/**
 * (audit 2026-09-26, F121) A colour as typed: an optional leading "#" and at most six hex digits — anything else is dropped as typed
 * (REG-150's rule for number-like fields). `hexOf` reads it: three or six digits, with or without "#", as "#RRGGBB" — else null.
 */
export function hexTyped(raw: string): string {
  const t = raw.trim()
  return (t.startsWith('#') ? '#' : '') + t.replace(/[^0-9a-f]/gi, '').slice(0, 6)
}
export function hexOf(raw: string): string | null {
  const d = raw.trim().replace(/^#/, '')
  if (/^[0-9a-f]{6}$/i.test(d)) return `#${d.toUpperCase()}`
  if (/^[0-9a-f]{3}$/i.test(d)) return `#${d.split('').map((c) => c + c).join('').toUpperCase()}`
  return null
}

/** Digits grouped in thousands ("70500" → "70,500"); anything else is dropped. */
export function groupDigits(raw: string): string {
  const d = digitsOnly(raw)
  return d ? Number(d).toLocaleString('en-SG') : ''
}

/**
 * ONE phone rule for the app (REG-286, audit finding "phone normalisation exists in four places and they
 * contradict each other"). Leads store the 8-digit local number ("91234567"); anything a person types, pastes
 * or copies — "+65 9123 4567", "6591234567", "9123 4567" — reduces to it here. Search compares this form on
 * both sides, so the number copied out of the listing ("+65 91234567") finds its own lead when pasted back
 * into the box — before this it matched nothing, because "6591234567" is not a substring of "91234567".
 */
/** (REG-547, tester feedback 2026-09-15: "12345678" saved) The one validity rule for a Singapore number: eight digits
    starting 6 (landline), 8 or 9 (mobile). Every phone box — the lead form, Invite to Portal, the contract's signing
    recipient — asks this of the bare digits, never a local length check. */
export const isSgPhone = (digits: string): boolean => /^[689]\d{7}$/.test(digits)
/** (fix-G, G-05) A Singapore MOBILE number — 8 or 9 first. The client portal's sign-in sends a one-time code by SMS, which a landline (6…)
    can never take: every number that signs in to the portal (the client's, the household's) asks this, in the browser and on the server. */
export const isSgMobile = (digits: string): boolean => /^[89]\d{7}$/.test(digits)
export const SG_MOBILE_MSG = 'Enter a Singapore mobile number — 8 or 9 first'

export function phoneDigits(raw: string | null | undefined): string {
  const d = digitsOnly(raw ?? '')
  return d.length === 10 && d.startsWith('65') ? d.slice(2) : d   // the +65 country code is implied, never stored
}

/** A phone AS IT IS TYPED (REG-456, user feedback 2026-09-16): the on-screen grouping applied to whatever is in the box so
    far — "9123" · "9123 4" · "9123 4567"; a number past eight digits regroups 5 + 5. Display only: the box stores digits. */
export function phoneTyped(raw: string | null | undefined): string {
  const d = digitsOnly(raw ?? '')
  if (d.length <= 4) return d
  if (d.length <= 8) return `${d.slice(0, 4)} ${d.slice(4)}`
  return `${d.slice(0, 5)} ${d.slice(5, 10)}`
}
/** How a local number reads on screen (REG-452, user feedback 2026-09-16): "9041 4042" — Singapore's 4 + 4; a 10-digit
    number 5 + 5; anything else as its digits. The space is display only: search, copy-back and storage strip it (phoneDigits). */
export function phoneLocal(phone: string | null | undefined): string {
  const d = phoneDigits(phone)
  if (d.length === 8) return `${d.slice(0, 4)} ${d.slice(4)}`
  if (d.length === 10) return `${d.slice(0, 5)} ${d.slice(5)}`
  return d
}
/** How a phone is copied and exported: "+65 9041 4042" — the country code the column leaves implied, the same spacing as on screen. */
export function phoneDisplay(phone: string | null | undefined): string {
  const d = phoneLocal(phone)
  return d ? `+65 ${d}` : ''
}

export function money(minor: number): string {
  return new Intl.NumberFormat('en-SG', { maximumFractionDigits: 0 }).format(minor / 100)
}
export function moneySGD(minor: number): string {
  return `S$${money(minor)}`
}

/** Local-midnight timestamp — a date-only task due is stamped at local midnight (one with a time keeps it, `hasTime`). (one clock) A moment's day is
    its day in Singapore, at this machine's midnight — the key a day group holds and prints (`wallDate`). */
export const startOfDay = (d: Date) => wallDate(d).getTime()
/** Overdue = due on a calendar day BEFORE today (same-day tasks are 'Due today'). (R10-7) Today is the studio's day (`daysFromToday`). */
export const isOverdue = (due: Date | null | undefined, now: number) =>
  !!due && daysFromToday(due, now) < 0
export const isDueToday = (due: Date | null | undefined, now: number) =>
  !!due && daysFromToday(due, now) === 0

/* ---- Input parsing (strict) — fields never accept free text that is not a real date (user 2026-08-29) ---- */

/**
 * THE `d/m/yyyy` parser — local midnight, or null. Rejects impossible dates (31/2, 32/13/2026).
 *
 * (REG-286, audit finding "parseDMY exists three times and the import copy silently accepts impossible dates"):
 * fields, filters and the CSV import must all read this one, so a date the UI refuses can never arrive through
 * another door. `null` / `undefined` parse as "no date", so an absent CSV column can be handed straight in.
 * `inputDate` is the inverse.
 */
export function parseInputDate(s: string | null | undefined): Date | null {
  if (!s) return null
  const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(s)
  if (!m) return null
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
  return d.getDate() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 ? d : null
}

/** `d/m/yyyy, h:mm AM` (space before AM/PM optional) → Date, or null. */
export function parseInputDateTime(s: string): Date | null {
  const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s*(\d{1,2}):(\d{2})\s*([AaPp][Mm])\s*$/.exec(s)
  if (!m) return null
  const day = parseInputDate(`${m[1]}/${m[2]}/${m[3]}`)
  const h12 = Number(m[4]), min = Number(m[5])
  if (!day || h12 < 1 || h12 > 12 || min > 59) return null
  const pm = m[6]!.toUpperCase() === 'PM'
  return stampOn(day, (h12 % 12) + (pm ? 12 : 0), min)   // (one clock) the wall time in Singapore; 12:00 AM stays the date with no time
}

/**
 * (the calm UI build 2026-10-27 — the audit's 3-20 · 4-16 · 1-24, T-11 one format) What a date field SHOWS: the house date, the year in full —
 * "7 Oct 2026", "7 Oct 2026 · 2:00 PM" (was the field's own "7/10/2026", read as July 10 by many). Display only: the field still holds and
 * hands on `d/m/yyyy` (`inputDate` · `formatInputDateTime`), which every parser reads — dates are never typed (REG-119), so nothing is lost.
 */
export function fieldDateWords(value: string | null | undefined): string {
  const d = parseInputDate(value)
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : (value ?? '')
}
export function fieldDateTimeWords(value: string | null | undefined, weekday = false): string {
  const d = value ? parseInputDateTime(value) : null
  /* (the calm UI build, closing regression) `weekday`: the dates people plan by wear their day (Dane UAT g-weekday) — the task panel's Due,
     whose second line saying the day went with 1-24's one date */
  return d ? `${weekday ? `${DAYS[wallOf(d).weekday]}, ` : ''}${fieldDateWords(inputDate(d))} · ${displayTime(d)}` : fieldDateWords(value)
}

/** The canonical value date-time fields hold: `12/8/2026, 3:00 PM`. */
export function formatInputDateTime(d: Date): string {
  return `${inputDate(d)}, ${displayTime(d)}`   // (one clock) the moment's wall in Singapore — `parseInputDateTime` reads it back to the same moment
}

/**
 * (REG-329, user 2026-09-04: "whatever case the user types, make sure it's always … first letter in caps") A person's
 * name as the product shows it: every word capitalised, the rest lowered — "farah ahmad" and "FARAH AHMAD" both save
 * as "Farah Ahmad". A word starts after a space, a hyphen or an apostrophe (Jean-Luc, D’Souza). Whitespace is collapsed.
 */
export function titleCaseName(input: string): string {
  return input.trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase())
}

/**
 * (the sales demo 2026-11-30, audit F6 — Vicky: "build all the pending items as recommended") What the studio calls a client when it greets them
 * — in a WhatsApp draft, a snackbar, a line about their project: their **full name**, unless a "called" name is stored. A Singapore name puts the
 * family name first ("Lim Siew Hoon"), so cutting the first word greeted the client by their surname ("Hi Lim"); a Western name loses nothing by
 * being whole. A member's own first name stays a first name.
 */
export function greetName(name: string | null | undefined, called?: string | null): string {
  return called?.trim() || (name ?? '').trim().replace(/\s+/g, ' ')
}

/** (the sales demo 2026-12-01, round 16 lane Q) A name with its possessive, in the house's curly apostrophe: "Benjamin Han’s" — and "Kopi Lane Interiors’" for a
    name ending in s, never "Interiors’s". Display words only. */
export const possessive = (name: string | null | undefined): string => { const n = name ?? ''; return `${n}${/s\s*$/i.test(n) ? '’' : '’s'}` }

/** (the sales demo 2026-11-30, audit F18) "a kitchen" · "an HDB 3-Room" · "an EC": the article a phrase takes — by its sound, so an acronym spelled with a vowel
    sound ("HDB", "EC", "SMC") reads "an". Display words only. */
export const withArticle = (phrase: string): string => { const p = phrase.trim(); return `${/^(?:[aeiou]|[A-Z]{2,}\b)/i.test(p) && (/^[aeiou]/i.test(p) || /^[AEFHILMNORSX]/.test(p)) ? 'an' : 'a'} ${p}` }

/** (REG-563) A Singapore NRIC / FIN as typed: a letter, seven digits, a letter — spaces ignored, case free. */
export const isNric = (v: string) => /^[STFGM]\d{7}[A-Z]$/i.test(v.replace(/\s+/g, ''))
/** (S42 B-06) A Singapore UEN as ACRA issues it — a business's 8 digits and a letter (53012345A), a company's year and 5 digits and a letter
    (201912345K), or another entity's T/S, year, two-letter type, 4 digits and a letter (T09LL0001B). Spaces ignored, case free. */
export const isUen = (v: string) => /^(\d{8}[A-Z]|\d{9}[A-Z]|[ST]\d{2}[A-Z]{2}\d{4}[A-Z])$/i.test(v.replace(/\s+/g, ''))
/** (REG-563) "S1234567A" → "•••••567A": only the last four characters are kept, which is all a signed document shows. */
export const maskNric = (v: string) => { const t = v.replace(/\s+/g, '').toUpperCase(); return `${'•'.repeat(Math.max(0, t.length - 4))}${t.slice(-4)}` }

/* ── (parity P-28 · P-29 · Q-03 · Q-13 · Q-14, 2026-10-08) One way to count and write time and money on both records ─────────────────
   Every report, record and listing counts days on the calendar (the Schedule's rule, REG-1131: never elapsed milliseconds, which read one day
   fewer before midnight) and writes them "n days" in words — never weeks. A span under two days keeps its minutes and hours (turnaround needs
   them, 1.0's "30m" · "26.3h"). Empty is the house "--".
   (the calm UI build 2026-10-27 — the audit's 5-09 · 1-17 · 5-48, T-09 · T-08) in words a studio owner says — "30 min", "26 hours" — and an
   empty value is the house's one stand-in, "—" (`EMPTY`; was "--", beside "- -" on the same pages). */
/** (the calm UI build 2026-10-27, T-08) the one mark a table cell shows for a value it doesn't have */
export const EMPTY = '—'
const DAY_MS = 86_400_000
/** The calendar day a moment falls on (local), as a whole number — differences are whole days. */
export const calendarDay = (at: number | Date): number => { const d = at instanceof Date ? at : new Date(at); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS) }
/** Calendar days from one moment to another (0 on the same day). (one clock) A moment's day is its day in Singapore, a date's its own (`dayOfStamp`). */
export const calendarDaysBetween = (from: number | Date, to: number | Date): number => dayOfStamp(to) - dayOfStamp(from)
/** "1 day" · "12 days" — never weeks. */
export const dayWords = (n: number): string => `${n} ${Math.abs(n) === 1 ? 'day' : 'days'}`
/** A span in the house words: under an hour "30 min", under two days "26 hours", else calendar days "12 days"; null → "—". */
export function spanWords(from: number | null | undefined, to: number | null | undefined): string {
  if (from == null || to == null) return EMPTY
  const ms = to - from
  if (ms < 3_600_000) return `${Math.max(0, Math.round(ms / 60_000))} min`
  if (ms < 48 * 3_600_000) { const r = Math.max(1, Math.round(ms / 3_600_000)); return `${r} ${r === 1 ? 'hour' : 'hours'}` }
  return dayWords(calendarDaysBetween(from, to))
}
/** A duration given only as milliseconds (a median, a mean): under two days as `spanWords`, else whole days rounded — "n days"; null → "—". */
export function durationWords(ms: number | null | undefined): string {
  if (ms == null) return EMPTY
  if (ms < 48 * 3_600_000) return spanWords(0, ms)
  return dayWords(Math.round(ms / DAY_MS))
}
/** (Q-03) A sum on a record's CARD, as the lead's mocked Quotes card writes it: "S$ 77,900" — a space, whole dollars. Money documents
    (invoices, the Money tab, Finance, the quote editor) keep their cents. */
export const moneyCard = (minor: number): string => `S$ ${money(minor)}`

/**
 * (the calm UI build 2026-10-27 — the audit's 4-43, T-11) ONE "Saved …" label for every editor (the quote's, the contract's, the libraries'):
 * "Saved just now" · "Saved 2 mins ago" · "Saved 3 hours ago" · "Saved 7 Sep" (this year's year not said, DOC-13) — the house months (`displayDate`), never the server's locale
 * ("7 Sept"). The quote editor's header wording (1201:33811).
 */
export function savedLabel(updatedAt: number, now: number): string {
  const s = Math.max(0, Math.round((now - updatedAt) / 1000))
  if (s < 45) return 'Saved just now'
  const m = Math.round(s / 60)
  if (m < 60) return `Saved ${m} ${m === 1 ? 'min' : 'mins'} ago`
  const h = Math.round(m / 60)
  if (h < 24) return `Saved ${h} ${h === 1 ? 'hour' : 'hours'} ago`
  return `Saved ${displayDateNear(new Date(updatedAt), now)}`   // (Round 19, DOC-13 — REG-8093) this year's year is not said: "Saved 27 Sep", "Saved 7 Sep ’27" any other
}

/** (pending modules S16 — 1.0's rail and dock wrote "99+") A count on a glyph: the number up to 99, then "99+", so a busy studio's badge keeps to
    its corner instead of running over the icon. The control's accessible name keeps the whole number. */
export const badgeCount = (n: number): string => (n > 99 ? '99+' : String(n))
