// The consistency round (2026-11-25 — lane W) — the pure words: nearText, displayWhenNear, displayDayTimeNear, onStudioClock, the Late group,
// dueWordsIn, folderDisplayName, the Dashboard's words, responseLine's order. Usage: npx tsx cw-pure.mts
import { displayDayTimeNear, displayWhenNear, nearText, onStudioClock } from '../../../lib/format.ts'
import { DUE_BUCKET_LABEL, dueWordsIn } from '../../../lib/leads/task-groups.ts'
import { folderDisplayName, withShownFolderNames } from '../../../lib/leads/file-model.ts'
import { dashWords, paneWords, wholeDollars } from '../../../lib/dashboard/words.ts'   // (Overdue again 2026-11-25, a deliberate change)
import { responseLine } from '../../../lib/leads/tat.ts'
let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const NOW = new Date(2026, 10, 25, 10, 0).getTime()
ok(nearText('S$6,104.00, due 4 Dec ’26.', NOW) === 'S$6,104.00, due 4 Dec.', 'nearText drops this year’s year', nearText('S$6,104.00, due 4 Dec ’26.', NOW))
ok(nearText('due 30 Dec ’25', NOW) === 'due 30 Dec ’25', 'another year’s stays')
ok(nearText('Till Fri, 11 Dec ’26', NOW) === 'Till Fri 11 Dec', 'a weekday takes no comma', nearText('Till Fri, 11 Dec ’26', NOW))
ok(nearText('The file “Plan 4 Dec ’26.pdf” was added on 4 Dec ’26', NOW) === 'The file “Plan 4 Dec ’26.pdf” was added on 4 Dec', 'words in quotation marks stay as written')
/* (Vicky's fixes 2026-11-26, a deliberate change — one clock) a moment's words are its wall in Singapore, whatever this machine's zone: the moments are
   built as Singapore wall times */
const sgAt = (y: number, m: number, d: number, h: number, mi = 0) => new Date(Date.UTC(y, m, d, h - 8, mi))
ok(displayWhenNear(sgAt(2026, 10, 25, 15, 0), NOW) === 'Today · 3:00 PM', 'today named', displayWhenNear(sgAt(2026, 10, 25, 15, 0), NOW))
ok(displayWhenNear(sgAt(2026, 10, 26, 15, 0), NOW) === 'Tomorrow · 3:00 PM', 'tomorrow named')
ok(displayWhenNear(sgAt(2026, 10, 24, 10, 0), NOW) === 'Tue 24 Nov · 10:00 AM', 'another day: "Tue 24 Nov · 10:00 AM"')
ok(displayWhenNear(new Date(2027, 0, 7), NOW) === 'Thu 7 Jan ’27', 'another year keeps its year, no time at midnight')
ok(displayDayTimeNear(new Date(2026, 8, 26, 0, 0), NOW) === 'Sat 26 Sep · 12:00 AM', 'a note at midnight keeps its time')
const sg = new Date(onStudioClock(Date.UTC(2026, 10, 24, 18, 18)))   // 02:18 on 25 Nov in Singapore
ok(sg.getDate() === 25 && sg.getHours() === 2 && sg.getMinutes() === 18, 'onStudioClock reads the studio’s wall clock on this machine', sg.toString())
ok(DUE_BUCKET_LABEL.overdue === 'Overdue', 'the group past its day reads Overdue')   // (Overdue again 2026-11-25, a deliberate change)
ok(dueWordsIn('Mon 23 Nov · 10:00 AM · overdue', 'overdue') === 'Mon 23 Nov · 10:00 AM' && dueWordsIn('Mon 23 Nov · overdue', 'today') === 'Mon 23 Nov · overdue', 'inside Overdue a row drops its own "· overdue"; elsewhere it keeps it')   // (Overdue again 2026-11-25, a deliberate change)
ok(folderDisplayName('Tickets') === 'Issues' && folderDisplayName('Tickets', 'parent') === 'Tickets' && folderDisplayName('Payments') === 'Payments', 'a top "Tickets" folder reads "Issues"; nested or other folders as named')
const rows = withShownFolderNames([{ kind: 'folder', name: 'Tickets', parentId: null }, { kind: 'image', name: 'Tickets', parentId: null }])
ok(rows[0]!.name === 'Issues' && rows[1]!.name === 'Tickets', 'a file named so keeps its name')
ok(dashWords('Bill AF-7781 — 15 days overdue', NOW) === 'Bill AF-7781 — 15 days overdue' && dashWords('2 of 5 milestones finished late', NOW) === '2 of 5 milestones finished late', 'the Dashboard passes “overdue” as its source says it, and keeps “finished late”')   // (Overdue again 2026-11-25, a deliberate change)
ok(wholeDollars('Refund S$1,090.00 to Benjamin') === 'Refund S$ 1,090 to Benjamin', 'wholeDollars', wholeDollars('Refund S$1,090.00 to Benjamin'))
ok(dashWords('On hold since 12 Nov ’26 · “Paint 1 Dec ’26 overdue”', NOW) === 'On hold since 12 Nov · “Paint 1 Dec ’26 overdue”', 'dashWords leaves quoted words', dashWords('On hold since 12 Nov ’26 · “Paint 1 Dec ’26 overdue”', NOW))
ok(paneWords('Paid S$1,090.00 on 12 Nov ’26', NOW) === 'Paid S$1,090.00 on 12 Nov', 'the pane keeps its cents')
const H = 3_600_000
ok(responseLine({ legs: [{ key: 'assignment', label: 'Assigned', state: 'done', ms: 0.5 * H }, { key: 'outreach', label: 'First contact', state: 'done', ms: 25 * H }, { key: 'won', label: 'Won', state: 'done', ms: 12 * 24 * H }], total: null, age: 0 }) === 'About a day · assigned in 30 min · won in 12 days', 'the line says the first contact first', responseLine({ legs: [{ key: 'assignment', label: 'Assigned', state: 'done', ms: 0.5 * H }, { key: 'outreach', label: 'First contact', state: 'done', ms: 25 * H }, { key: 'won', label: 'Won', state: 'done', ms: 12 * 24 * H }], total: null, age: 0 }))
ok(responseLine({ legs: [{ key: 'assignment', label: 'Assigned', state: 'running', ms: 50 * 24 * H }, { key: 'outreach', label: 'First contact', state: 'pending', ms: null }, { key: 'won', label: 'Won', state: 'pending', ms: null }], total: null, age: 0 }) === 'Not assigned for 50 days', 'a lead nobody has been given yet')
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
