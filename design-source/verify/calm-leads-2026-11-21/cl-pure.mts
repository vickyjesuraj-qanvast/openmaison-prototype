// The calm Leads listing (2026-11-21) · L7 — `pastWhen`, the desk listing's Last contact as people say it. Pure; run through tsx by verify-cl.cjs.
import { pastDay, pastWhen } from '../../../components/leads/tasks/task-card-words'
/* (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7 — a moment falls on the studio’s day it happens in) the words below on the studio's own clock (Singapore — there its day and this machine's are one) */
process.env.TZ = 'Asia/Singapore'

let pass = 0, fail = 0
const ok = (cond: boolean, name: string, more?: unknown) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

const now = new Date(2026, 10, 21, 15, 0).getTime()   // Sat 21 Nov 2026, 3:00 PM
const at = (y: number, m: number, d: number, h: number, min: number) => new Date(y, m, d, h, min)

ok(pastWhen(at(2026, 10, 21, 11, 30), now) === 'Today · 11:30 AM', 'today → "Today · 11:30 AM"', pastWhen(at(2026, 10, 21, 11, 30), now))
ok(pastWhen(at(2026, 10, 21, 0, 0), now) === 'Today · 12:00 AM', 'midnight today keeps its time ("Today · 12:00 AM")', pastWhen(at(2026, 10, 21, 0, 0), now))
ok(pastWhen(at(2026, 10, 20, 16, 15), now) === 'Yesterday · 4:15 PM', 'yesterday → "Yesterday · 4:15 PM"', pastWhen(at(2026, 10, 20, 16, 15), now))
ok(pastWhen(at(2026, 10, 20, 23, 59), now) === 'Yesterday · 11:59 PM', 'late yesterday is still yesterday')
ok(pastWhen(at(2026, 10, 16, 11, 30), now) === 'Mon 16 Nov · 11:30 AM', 'earlier this year → "Mon 16 Nov · 11:30 AM"', pastWhen(at(2026, 10, 16, 11, 30), now))
ok(pastWhen(at(2026, 0, 5, 9, 5), now) === 'Mon 5 Jan · 9:05 AM', 'January this year — no year', pastWhen(at(2026, 0, 5, 9, 5), now))
/* (the calm Leads follow-ups 2026-11-21, a deliberate change) lane L's question 4: another year drops the weekday and carries its year */
ok(pastWhen(at(2025, 8, 29, 13, 45), now) === '29 Sep ’25 · 1:45 PM', 'another year → "29 Sep ’25 · 1:45 PM" (no weekday)', pastWhen(at(2025, 8, 29, 13, 45), now))
const jan1 = new Date(2027, 0, 1, 9, 0).getTime()
ok(pastWhen(at(2026, 11, 31, 18, 0), jan1) === 'Yesterday · 6:00 PM', 'New Year’s Day: last night is "Yesterday", no year')
ok(pastWhen(at(2026, 11, 30, 18, 0), jan1) === '30 Dec ’26 · 6:00 PM', 'New Year’s Day: two days back carries its year, no weekday', pastWhen(at(2026, 11, 30, 18, 0), jan1))   // (the calm Leads follow-ups 2026-11-21, a deliberate change)
ok(pastWhen(at(2026, 10, 22, 10, 0), now) === 'Sun 22 Nov · 10:00 AM', 'a moment after today (a drifted clock) reads as its day, never "Today"', pastWhen(at(2026, 10, 22, 10, 0), now))

/* (the calm Leads follow-ups 2026-11-21) item 4 — `pastDay`, the desk listing's Created: "Mon 16 Nov"; another year "30 Dec ’25" */
ok(pastDay(at(2026, 10, 16, 0, 0), now) === 'Mon 16 Nov', 'Created this year → "Mon 16 Nov"', pastDay(at(2026, 10, 16, 0, 0), now))
ok(pastDay(at(2026, 0, 5, 9, 0), now) === 'Mon 5 Jan', 'Created in January this year — no year', pastDay(at(2026, 0, 5, 9, 0), now))
ok(pastDay(at(2025, 11, 30, 12, 0), now) === '30 Dec ’25', 'Created another year → "30 Dec ’25" (no weekday)', pastDay(at(2025, 11, 30, 12, 0), now))
ok(pastDay(at(2026, 10, 21, 9, 0), now) === 'Sat 21 Nov', 'Created today → its day (a date, not "Today")', pastDay(at(2026, 10, 21, 9, 0), now))

/* (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7 — a moment falls on the studio’s day it happens in) in India a contact at 23:59 on the 20th was already the 21st in Singapore — the studio's today */
process.env.TZ = 'Asia/Kolkata'
/* (Vicky's fixes 2026-11-26, a deliberate change — one clock) …and its time is Singapore's too: 23:59 in India is 2:29 AM there — "Today · 2:29 AM",
   never Singapore's day beside India's time */
{ const nowIn = new Date(2026, 10, 21, 15, 0).getTime(); ok(pastWhen(new Date(2026, 10, 20, 23, 59), nowIn) === 'Today · 2:29 AM', 'in India 23:59 on the 20th is the studio’s 21st at 2:29 AM: “Today · 2:29 AM”', pastWhen(new Date(2026, 10, 20, 23, 59), nowIn)) }
console.log(`pure: ${pass} ok · ${fail} fail`)
process.exit(fail ? 1 : 0)
