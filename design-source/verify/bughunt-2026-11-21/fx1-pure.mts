// The bug-hunt 2026-11-21 · lane FX1 — R1-10: the day a to-do added under Today starts with (lib/leads/task-groups.ts `addDueFor`), checked
// without a server. Before 9 am: 9:00 · in the day: the next whole hour · (the fix) after 5 pm still ahead: the next whole hour till 23:00,
// then today with no time — never a time already gone.
// Usage: npx tsx design-source/verify/bughunt-2026-11-21/fx1-pure.mts
import { addDueFor } from '../../../lib/leads/task-groups'
/* (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7 — today is the studio’s day; a due with a time falls on the studio’s day it happens in) the rule above, on the studio's own clock (Singapore — there its day and this machine's are one); India's evening after it */
process.env.TZ = 'Asia/Singapore'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const at = (h: number, m = 0, d = 31, mo = 11, y = 2026) => new Date(y, mo, d, h, m, 0, 0).getTime()
const hm = (x: Date | null) => (x ? `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()} ${x.getHours()}:${String(x.getMinutes()).padStart(2, '0')}` : 'null')

const early = addDueFor('today', at(7, 15))
ok(hm(early) === '2026-12-31 9:00', 'at 7:15 am a Today add starts at 9:00 AM', hm(early))
const noon = addDueFor('today', at(12, 40))
ok(hm(noon) === '2026-12-31 13:00', 'at 12:40 pm it starts at 1:00 PM', hm(noon))
const four = addDueFor('today', at(16, 30))
ok(hm(four) === '2026-12-31 17:00', 'at 4:30 pm it starts at 5:00 PM', hm(four))
for (const [h, m] of [[17, 5], [20, 0], [22, 59]] as const) {
  const d = addDueFor('today', at(h, m))!
  ok(d.getTime() > at(h, m) && d.getDate() === 31 && d.getMinutes() === 0, `at ${h}:${String(m).padStart(2, '0')} it starts still ahead, today (${hm(d)})`, hm(d))
}
const late = addDueFor('today', at(23, 20))!
ok(hm(late) === '2026-12-31 0:00', 'at 11:20 pm it is today with no time — still Today, never tomorrow', hm(late))
ok(hm(addDueFor('week', at(20, 0))) === '2027-1-1 10:00', 'Next 7 days: tomorrow at 10:00 (the year turns)', hm(addDueFor('week', at(20, 0))))
ok(addDueFor('later', at(9, 0))?.getDate() === 8, 'Later: eight days on')
/* (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7 — today is the studio’s day; a due with a time falls on the studio’s day it happens in) in India after 21:30 the studio's day has turned: a Today add is the studio's today — 9:00 there; between 21:00 and
   21:30 the next hour would already be the studio's tomorrow, so the date alone */
process.env.TZ = 'Asia/Kolkata'
/* (Vicky's fixes 2026-11-26, a deliberate change — one clock) …and its time is the studio's: 9:00 in Singapore (6:30 in India) — read on Singapore's
   wall; at 21:15 in India it is 23:45 in Singapore, past 11 PM there: today with no time */
const hmSg = (x: Date | null) => { if (!x) return 'null'; const w = new Date(x.getTime() + 8 * 3_600_000); return `${w.getUTCFullYear()}-${w.getUTCMonth() + 1}-${w.getUTCDate()} ${w.getUTCHours()}:${String(w.getUTCMinutes()).padStart(2, '0')}` }
ok(hmSg(addDueFor('today', at(22, 59))) === '2027-1-1 9:00', 'in India at 22:59 on the 31st a Today add is the studio’s today, 1 Jan at 9:00 in Singapore', hmSg(addDueFor('today', at(22, 59))))
ok(hm(addDueFor('today', at(21, 15))) === '2026-12-31 0:00', 'in India at 21:15 (23:45 in Singapore) a Today add is today with no time', hm(addDueFor('today', at(21, 15))))
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
