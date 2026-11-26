// Vicky's fixes 2026-11-26 · round 13 lane E — one clock: the pure helpers (lib/format.ts), run under several machine zones by verify-fx13-e.cjs
// (TZ=Asia/Kolkata · Asia/Singapore · UTC · America/New_York · Asia/Tokyo). Every check names the studio's (Singapore) wall: the same answer
// whatever zone this process is in. Usage: TZ=<zone> npx tsx fx13-e-pure.mts
import {
  displayTime, displayDate, displayDateNear, displayDayNear, displayDue, displayDueNear, displayWhenNear, displayDayTimeNear, displayDateTimeDot,
  displayDateTime, displayDateTimeTight, formatInputDateTime, parseInputDateTime, parseInputDate, inputDate, fieldDateTimeWords, studioParts, studioMoment,
  stampOf, stampOn, wallOf, wallDate, studioDate, studioHour, studioYear, hasTime, daysFromToday, calendarDaysBetween, startOfDay, relativeTime,
  wallShift, isoDayOf, studioLocale, studioDayNumber,
} from '../../../lib/format.ts'
import { whenWords, sinceWordsOf, studioTime } from '../../../lib/dashboard/since.ts'
import { presetDue } from '../../../lib/leads/quick-due.ts'
import { addDueFor, todayAtSameTime } from '../../../lib/leads/task-groups.ts'
import { dueChip, pastWhen, presetDate, shortDay } from '../../../components/leads/tasks/task-card-words.ts'
import { dayOf } from '../../../lib/projects/schedule-model.ts'
let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) pass++; else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const zone = process.env.TZ ?? '(machine)'
/* 22:00 in India on Wed 25 Nov 2026 = 00:30 on Thu 26 Nov in Singapore */
const CALL = Date.UTC(2026, 10, 25, 16, 30)
const NOW_MORNING = Date.UTC(2026, 10, 26, 4, 30)   // 10:00 in India, 12:30 in Singapore, Thu 26 Nov
const NOW_EVENING = Date.UTC(2026, 10, 26, 17, 0)   // 22:30 in India Thu 26, 01:00 Fri 27 in Singapore
ok(displayTime(new Date(CALL)) === '12:30 AM', 'a call at 22:00 in India prints Singapore’s 12:30 AM', displayTime(new Date(CALL)))
ok(displayDate(new Date(CALL)) === '26 Nov ’26', 'and Singapore’s date', displayDate(new Date(CALL)))
ok(displayWhenNear(new Date(CALL), NOW_MORNING) === 'Today · 12:30 AM', 'read the next morning: "Today · 12:30 AM"', displayWhenNear(new Date(CALL), NOW_MORNING))
ok(displayDayTimeNear(new Date(CALL), NOW_MORNING) === 'Thu 26 Nov · 12:30 AM', 'the Notes list: "Thu 26 Nov · 12:30 AM"', displayDayTimeNear(new Date(CALL), NOW_MORNING))
ok(displayDateTimeDot(new Date(CALL)) === '26 Nov ’26・12:30 AM', 'the katakana dot', displayDateTimeDot(new Date(CALL)))
ok(displayDateTime(new Date(CALL)) === '26 Nov ’26 · 12:30 AM', 'the house dot', displayDateTime(new Date(CALL)))
ok(displayDateTimeTight(new Date(CALL)) === '26 Nov ’26, 12:30AM', 'the tight form', displayDateTimeTight(new Date(CALL)))
/* a to-do set for 11:00 PM tonight (the studio's Thu 26) — read from India's daytime it is Today, never Tomorrow */
const ELEVEN = studioMoment(2026, 10, 26, 23, 0)
ok(ELEVEN.getTime() === Date.UTC(2026, 10, 26, 15, 0), '11:00 PM in Singapore is 15:00 UTC', ELEVEN.toISOString())
ok(displayWhenNear(ELEVEN, NOW_MORNING) === 'Today · 11:00 PM', 'a to-do at 11:00 PM tonight: "Today · 11:00 PM"', displayWhenNear(ELEVEN, NOW_MORNING))
ok(displayDueNear(ELEVEN, NOW_MORNING) === 'Thu 26 Nov · 11:00 PM', 'its due words', displayDueNear(ELEVEN, NOW_MORNING))
/* the field: a picked "26/11/2026, 11:00 PM" stores 23:00 Singapore and reads back the same */
const parsed = parseInputDateTime('26/11/2026, 11:00 PM')
ok(parsed?.getTime() === ELEVEN.getTime(), 'the date-time field’s "26/11/2026, 11:00 PM" = 23:00 in Singapore', parsed?.toISOString())
ok(formatInputDateTime(ELEVEN) === '26/11/2026, 11:00 PM', 'and holds the same words back', formatInputDateTime(ELEVEN))
ok(fieldDateTimeWords('26/11/2026, 11:00 PM', true) === 'Thu, 26 Nov 2026 · 11:00 PM', 'the field shows it', fieldDateTimeWords('26/11/2026, 11:00 PM', true))
ok(formatInputDateTime(new Date(CALL)) === '26/11/2026, 12:30 AM', 'a stored moment opens in the field on its Singapore wall', formatInputDateTime(new Date(CALL)))
ok(parseInputDateTime(formatInputDateTime(new Date(CALL)))?.getTime() === CALL, 'and round-trips to the same moment')
/* a date with no time keeps its own date — never shifted */
const DATE_ONLY = new Date(2026, 10, 27)   // this machine's midnight of Fri 27 Nov
ok(!hasTime(DATE_ONLY), 'a date-only due is this machine’s midnight')
ok(displayDue(DATE_ONLY) === 'Fri, 27 Nov ’26', 'it prints its own date, no time', displayDue(DATE_ONLY))
ok(inputDate(DATE_ONLY) === '27/11/2026', 'its field value', inputDate(DATE_ONLY))
ok(parseInputDate('27/11/2026')?.getTime() === DATE_ONLY.getTime(), 'the date field stamps it at this machine’s midnight, as before')
ok(parseInputDateTime('27/11/2026, 12:00 AM')?.getTime() === DATE_ONLY.getTime(), '12:00 AM in the date-time field is still the date with no time')
ok(formatInputDateTime(DATE_ONLY) === '27/11/2026, 12:00 AM', 'and a date-only due opens as 12:00 AM', formatInputDateTime(DATE_ONLY))
ok(wallDate(DATE_ONLY).getTime() === DATE_ONLY.getTime() && startOfDay(DATE_ONLY) === DATE_ONLY.getTime(), 'its day is itself')
ok(daysFromToday(DATE_ONLY, NOW_MORNING) === 1, 'a date-only Fri 27 is tomorrow on the studio’s Thu 26')
/* the stamp rules */
ok(stampOf(2026, 10, 26, 17, 0).getTime() === Date.UTC(2026, 10, 26, 9, 0), 'Today 5 PM = 17:00 in Singapore')
ok(stampOn(studioDate(NOW_EVENING), 9, 0).getTime() === Date.UTC(2026, 10, 27, 1, 0), 'on the studio’s day at 22:30 in India, 9:00 AM is Fri 27 in Singapore')
ok(stampOf(2026, 10, 26).getTime() === new Date(2026, 10, 26).getTime(), 'midnight = the date with no time')
const w = studioParts(NOW_EVENING)
ok(w.year === 2026 && w.month === 10 && w.day === 27 && w.weekday === 5 && w.hour === 1 && w.minute === 0, 'studioParts at 22:30 India Thu = Fri 27 01:00', w)
ok(studioHour(NOW_EVENING) === 1 && studioYear(NOW_EVENING) === 2026, 'studioHour · studioYear')
ok(studioDate(NOW_EVENING).getTime() === new Date(2026, 10, 27).getTime(), 'studioDate = this machine’s midnight of the studio’s date')
ok(wallOf(ELEVEN).hour === 23 && wallOf(DATE_ONLY).hour === 0 && wallOf(DATE_ONLY).day === 27, 'wallOf: a moment on Singapore’s clock, a date its own')
/* day counts between moments, on the studio's days */
ok(calendarDaysBetween(CALL, NOW_MORNING) === 0, 'a call at 00:30 Thu and noon Thu: the same studio day')
ok(calendarDaysBetween(Date.UTC(2026, 10, 25, 15, 59), CALL) === 1, '23:59 Wed and 00:30 Thu in Singapore: one day apart')
ok(relativeTime(new Date(CALL), new Date(NOW_MORNING)) === '12 hours ago', 'relative words count the studio’s day', relativeTime(new Date(CALL), new Date(NOW_MORNING)))
ok(displayDateNear(new Date(Date.UTC(2026, 11, 31, 17, 0)), NOW_MORNING) === '1 Jan ’27', 'a moment at 1:00 AM Singapore on 1 Jan is next year’s', displayDateNear(new Date(Date.UTC(2026, 11, 31, 17, 0)), NOW_MORNING))
ok(displayDayNear(new Date(CALL), NOW_MORNING) === 'Thu 26 Nov', 'the weekday is Singapore’s')
/* the Dashboard's Since: the house's one time words */
ok(whenWords(CALL, NOW_MORNING) === '12:30 AM', 'Since: the call reads “12:30 AM” the same studio day', whenWords(CALL, NOW_MORNING))
ok(studioTime(CALL) === displayTime(new Date(CALL)), 'Since’s time is the house’s `displayTime`')
ok(sinceWordsOf(CALL, CALL + 20 * 60_000) === 'since 12:30 AM', 'Since’s mark words', sinceWordsOf(CALL, CALL + 20 * 60_000))
/* the presets and the add row write Singapore's wall clock */
const SGT = (y: number, m: number, d: number, h: number, mi = 0) => Date.UTC(y, m, d, h - 8, mi)
ok(presetDue('tomorrow', NOW_MORNING).getTime() === SGT(2026, 10, 27, 10), 'quick-due “Tomorrow 10:00 AM” = 10:00 in Singapore', presetDue('tomorrow', NOW_MORNING).toISOString())
ok(presetDate('tomorrow', NOW_EVENING).getTime() === SGT(2026, 10, 28, 10), 'at 22:30 in India the studio’s tomorrow is Sat 28, at 10:00 there', presetDate('tomorrow', NOW_EVENING).toISOString())
ok(addDueFor('today', NOW_MORNING)?.getTime() === SGT(2026, 10, 26, 13), 'the add row’s Today at noon in Singapore: 1:00 PM there', addDueFor('today', NOW_MORNING)?.toISOString())
ok(addDueFor('today', NOW_EVENING)?.getTime() === SGT(2026, 10, 27, 9), 'at 22:30 in India (01:00 in Singapore) Today is 9:00 AM on the studio’s day', addDueFor('today', NOW_EVENING)?.toISOString())
ok(addDueFor('week', NOW_EVENING)?.getTime() === SGT(2026, 10, 28, 10), 'Next 7 days: the studio’s tomorrow at 10:00')
ok(todayAtSameTime(ELEVEN, NOW_MORNING).getTime() === ELEVEN.getTime(), 'a Kanban drop on Today keeps 11:00 PM in Singapore')
ok(dueChip(ELEVEN, false, NOW_MORNING)?.text === 'Today · 11:00 PM', 'the due chip: “Today · 11:00 PM”', dueChip(ELEVEN, false, NOW_MORNING))
ok(pastWhen(new Date(CALL), NOW_MORNING) === 'Today · 12:30 AM', 'Last contact: “Today · 12:30 AM”', pastWhen(new Date(CALL), NOW_MORNING))
ok(shortDay(DATE_ONLY, NOW_MORNING) === 'Fri 27 Nov', 'a date-only due keeps its day', shortDay(DATE_ONLY, NOW_MORNING))
ok(dueChip(DATE_ONLY, false, NOW_MORNING)?.text === 'Tomorrow', '…and reads “Tomorrow”, no time')
/* the Schedule's days, the calendar shift, file names, the locale words */
ok(dayOf(new Date(CALL)) === studioDayNumber(CALL), 'the Schedule’s day of a moment is the studio’s')
ok(wallShift(new Date(2027, 0, 31), 1).getTime() === new Date(2027, 1, 28).getTime(), 'a date + 1 month keeps a date (31 Jan → 28 Feb)')
ok(wallShift(SGT(2026, 10, 30, 0), 1).getTime() === SGT(2026, 11, 30, 0) || !hasTime(new Date(SGT(2026, 10, 30, 0))), 'a moment + 1 month keeps its Singapore wall time')
ok(isoDayOf(CALL) === '2026-11-26', 'a file name’s day is Singapore’s', isoDayOf(CALL))
ok(studioLocale(CALL, { hour: 'numeric', minute: '2-digit', hour12: true }) === '12:30 am', 'locale words read the studio’s clock', studioLocale(CALL, { hour: 'numeric', minute: '2-digit', hour12: true }))
console.log(`fx13-e-pure [${zone}]: ${pass} ok · ${fail} fail`)
process.exit(fail ? 1 : 0)
