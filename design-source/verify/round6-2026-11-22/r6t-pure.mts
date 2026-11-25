// Round 6 (2026-11-22) · lane T — Projects › Timeline's rules, checked without a server: the clash finder in the contractors model (one rule with
// Workload › Contractors — `clashesAgreeWithBoard` over the demo's shape and 400 random boards), the clash line's words, a shown project's name
// only, the lanes, the bar's four looks, a hidden or stopped site, a contractor that runs two sites.
// Usage: npx tsx design-source/verify/round6-2026-11-22/r6t-pure.mts
import { boardOf, clashesAgreeWithBoard, crewClashesOf, heldDays, jobOf, runsWords, type Contractor, type CrewRow, type Site } from '../../../lib/projects/contractors-model'
import { barStateOf, clashLineOf, lanesOf, timelineOf, type TimelineMilestone, type TimelineProject } from '../../../lib/projects/timeline-model'
import { dayOf } from '../../../lib/projects/schedule-model'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const D = (m: number, d: number, y = 2026) => dayOf(new Date(y, m - 1, d))
const today = D(11, 22)

/* ── the demo's shape: Woodcraft runs one site; Ryan's carpentry late, Benjamin's under way, Aisha's planned ── */
const wood: Contractor = { id: 'wc', name: 'Woodcraft Carpentry Pte Ltd', trades: ['Carpentry'], capacity: 1, code: 'WC', phone: null, isActive: true }
const paint: Contractor = { id: 'cp', name: 'ColourPro Painting Services', trades: ['Painting'], capacity: 1, code: 'CP', phone: null, isActive: true }
const ms = (id: string, title: string, start: number, end: number, status: string) => ({ id, title, start, end, status })
const site = (id: string, client: string, milestones: ReturnType<typeof ms>[], o: Partial<Site> = {}): Site => ({ id, name: `${client}'s home`, number: id, client, stage: 'in_progress', onHold: false, visible: true, mayAssign: true, milestones, ...o })
const sites: Site[] = [
  site('ryan', 'Ryan', [ms('r-car', 'Carpentry fabrication', D(10, 23), D(11, 16), 'in_progress'), ms('r-pai', 'Painting', D(11, 19), D(11, 28), 'not_started')]),
  site('ben', 'Benjamin', [ms('b-car', 'Carpentry fabrication', D(11, 6), D(12, 8), 'in_progress')]),
  site('aisha', 'Aisha', [ms('a-car', 'Carpentry fabrication', D(12, 4), D(12, 29), 'not_started')]),
]
const row = (id: string, projectId: string, vendorId: string, milestoneId: string | null, status: CrewRow['status'] = 'planned', own: [number | null, number | null] = [null, null]): CrewRow =>
  ({ id, projectId, vendorId, vendorName: vendorId === 'wc' ? wood.name : paint.name, trade: vendorId === 'wc' ? 'Carpentry' : 'Painting', milestoneId, ownStart: own[0], ownEnd: own[1], status, note: null, checkedBy: null, checkedByName: null, checkedAt: null })
const crew: CrewRow[] = [row('1', 'ryan', 'wc', 'r-car', 'on_site'), row('2', 'ben', 'wc', 'b-car', 'on_site'), row('3', 'aisha', 'wc', 'a-car')]
const bySite = new Map(sites.map((s) => [s.id, s]))
const jobs = crew.map((r) => jobOf(r, bySite, today))

console.log('— the clash finder')
const ks = crewClashesOf([wood, paint], jobs, today)
ok(ks.length === 2, `two clashes (${ks.length})`, ks.map((k) => [k.sites, k.from, k.to]))
ok(ks[0]?.sites.join(',') === 'ryan,ben' && ks[0].from === D(11, 6) && ks[0].to === D(11, 28) && ks[0].now, 'Ryan’s and Benjamin’s from 6 Nov, through the board’s week (Ryan’s is overdue), now', ks[0])   // (Overdue again 2026-11-25, a deliberate change)
ok(ks[1]?.sites.join(',') === 'ben,aisha' && ks[1].from === D(12, 4) && ks[1].to === D(12, 8) && !ks[1].now, 'Benjamin’s and Aisha’s 4 – 8 Dec', ks[1])
ok(heldDays(jobs[0]!, today)?.to === today + 6, 'a row running late holds its contractor to the end of the board’s week, never beyond')
ok(clashesAgreeWithBoard(boardOf([wood, paint], crew, sites, [], today), ks, today), 'Workload › Contractors says Over capacity exactly where the timeline has a clash this week')

console.log('— the clash line')
const all = (id: string) => ({ ryan: 'Ryan', ben: 'Benjamin', aisha: 'Aisha' } as Record<string, string>)[id] ?? null
const line = clashLineOf(ks, all, today)
ok(line?.lead === '2 clashes.', `"2 clashes." (${line?.lead})`)
ok(line?.text === 'Woodcraft Carpentry runs one site at a time: Ryan’s and Benjamin’s carpentry overlap now (Ryan’s is overdue), and Benjamin’s and Aisha’s overlap 4 – 8 Dec.', 'the line names where and when, the work once', line?.text)   // (Overdue again 2026-11-25, a deliberate change)
const noBen = clashLineOf(ks, (id) => (id === 'ben' ? null : all(id)), today)
ok(noBen?.text === 'Woodcraft Carpentry runs one site at a time: Ryan’s and another project’s carpentry overlap now (Ryan’s is overdue), and Aisha’s and another project’s overlap 4 – 8 Dec.', 'a project not shown is "another project", after the shown ones', noBen?.text)   // (Overdue again 2026-11-25, a deliberate change)
ok(runsWords(1) === 'runs one site at a time' && runsWords(2) === 'runs two sites at a time' && runsWords(12) === 'runs 12 sites at a time', 'runs one site · two sites · 12 sites at a time')

console.log('— the view')
const tm = (id: string, title: string, start: number, end: number, status: TimelineMilestone['status'], waiting: string | null = null): TimelineMilestone => ({ id, title, start, end, status, waiting })
const projects: TimelineProject[] = [{ id: 'ryan', name: 'Executive Condo — Ryan D’Souza', number: 'P-1', stageLabel: 'In progress', client: 'Ryan' }, { id: 'aisha', name: 'HDB 5-Room — Aisha Rahman', number: 'P-3', stageLabel: 'In progress', client: 'Aisha' }, { id: 'marcus', name: 'Condo — Marcus Teo', number: 'P-4', stageLabel: 'Setting up', client: 'Marcus' }]
const milestones = { ryan: [tm('r-elp', 'Electrical & plumbing', D(10, 9), D(10, 27), 'blocked', 'a supplier'), tm('r-car', 'Carpentry fabrication', D(10, 23), D(11, 16), 'in_progress'), tm('r-pai', 'Painting', D(11, 19), D(11, 28), 'not_started')], aisha: [tm('a-car', 'Carpentry fabrication', D(12, 4), D(12, 29), 'not_started')] }
const tl = timelineOf(projects, milestones, { contractors: [wood, paint], crew, sites }, today)
ok(tl.rows.map((r) => r.project.id).join(',') === 'ryan,aisha,marcus', 'a row per project, in the listing’s order')
ok(tl.rows[2]?.bars.length === 0, 'Marcus has no milestone — "No schedule yet"')
const car = tl.rows[0]!.bars.find((b) => b.m.id === 'r-car')!
ok(car.label === 'Carpentry · Woodcraft Carpentry' && car.late && car.clash && car.state === 'in_progress', 'Ryan’s carpentry: "Carpentry · Woodcraft Carpentry", in progress, late, in a clash', car)
ok(/^Carpentry fabrication · 23 Oct – 16 Nov · Overdue \(in progress\) · Woodcraft Carpentry · Clashes with another project’s carpentry$/.test(car.tip), 'its tooltip: name · dates · state · contractor · the clash (Benjamin not shown here)', car.tip)   // (Overdue again 2026-11-25, a deliberate change)
ok(tl.rows[0]!.lanes === 2, 'two overlapping milestones stand one over the other (2 lanes)', tl.rows[0]!.lanes)
ok(tl.clashes.length === 2, 'both clashes touch a shown project (Ryan’s, Aisha’s)')
const tlOnlyMarcus = timelineOf([projects[2]!], milestones, { contractors: [wood, paint], crew, sites }, today)
ok(tlOnlyMarcus.line === null && tlOnlyMarcus.clashes.length === 0, 'a clash no shown project is in is not said')
const noCrew = timelineOf(projects, milestones, null, today)
ok(noCrew.line === null && noCrew.rows[0]!.bars.every((b) => !b.crew && b.label.indexOf('·') < 0), 'no contractors’ records (who doesn’t see them): no names, no clash line')
ok(barStateOf({ status: 'blocked', waiting: null }) === 'waiting' && barStateOf({ status: 'in_progress', waiting: 'Ryan' }) === 'waiting' && barStateOf({ status: 'done', waiting: null }) === 'done' && barStateOf({ status: 'not_started', waiting: null }) === 'not_started', 'the four looks: Waiting = blocked or waiting on someone')
ok(lanesOf([{ id: 'a', start: 1, end: 5 }, { id: 'b', start: 6, end: 9 }, { id: 'c', start: 3, end: 7 }]).lanes === 2, 'lanes: a bar takes the first lane free before it starts')

console.log('— who holds a contractor')
const held = crewClashesOf([wood], [...jobs.slice(0, 1), jobOf(row('9', 'ben', 'wc', 'b-car', 'done'), bySite, today)], today)
ok(held.length === 0, 'a done row holds nobody')
const onHold = new Map([...bySite, ['ben', { ...bySite.get('ben')!, onHold: true }]])
ok(crewClashesOf([wood], crew.map((r) => jobOf(r, onHold, today)), today).every((k) => !k.sites.includes('ben')), 'a site on hold keeps nobody busy')
const two: Contractor = { ...wood, id: 'wc2', capacity: 2 }
const three = ['ryan', 'ben', 'aisha'].map((p, i) => jobOf({ ...row(`t${i}`, p, 'wc2', null, 'planned', [D(12, 1), D(12, 10)]), vendorId: 'wc2' }, bySite, today))
const k2 = crewClashesOf([two], three, today)
ok(k2.length === 1 && k2[0]!.sites.length === 3 && clashLineOf(k2, all, today)!.text.includes('runs two sites at a time'), 'a contractor that runs two sites clashes at three')

console.log('— one rule with the board (400 random boards)')
let agree = 0
for (let t = 0; t < 400; t++) {
  const rnd = (n: number) => Math.floor(Math.random() * n)
  const cs: Contractor[] = [{ ...wood, capacity: 1 + rnd(2) }, { ...paint, capacity: 1 + rnd(2) }]
  const ss: Site[] = Array.from({ length: 4 }, (_, i) => site(`s${i}`, `C${i}`, Array.from({ length: 3 }, (_, k) => { const a = today - 30 + rnd(60); return ms(`s${i}m${k}`, 'Carpentry', a, a + rnd(20), ['done', 'in_progress', 'not_started', 'blocked'][rnd(4)]!) }), { onHold: rnd(8) === 0 }))
  const rows: CrewRow[] = Array.from({ length: 6 }, (_, k) => { const s = ss[rnd(4)]!; const own = rnd(3) === 0; const a = today - 20 + rnd(50); return { ...row(`x${k}`, s.id, cs[rnd(2)]!.id, own ? null : s.milestones[rnd(3)]!.id, (['planned', 'on_site', 'done'] as const)[rnd(3)], own ? [rnd(5) ? a : null, rnd(5) ? a + rnd(15) : null] : [null, null]) } })
  const map = new Map(ss.map((s) => [s.id, s]))
  const js = rows.map((r) => jobOf(r, map, today))
  if (clashesAgreeWithBoard(boardOf(cs, rows, ss, [], today), crewClashesOf(cs, js, today), today)) agree++
}
ok(agree === 400, `the board and the clashes agree on every board (${agree}/400)`)

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
