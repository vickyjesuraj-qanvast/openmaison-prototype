// The simplify pass (2026-11-02) · SC — the pure rules of By contractor's groups and one-line rows (lib/projects/contractors-model.ts), checked
// without a server: the groups by state in the question's order (only the ones with someone in), each by name, the Free group's words from the
// Window, the head's quiet "free within the seven days" line by `kpis.freeSoon`'s own rule, and each row's one phrase (`rowPhrase`).
// Usage: npx tsx design-source/verify/uat-655/us-sc-pure.mts
import { boardOf, crewGroupsOf, crewGroupLabel, freesSoon, inCrewFocus, rowPhrase, soonHomeOf, soonWords, CREW_FIGURE_GROUPS, CREW_GROUPS, type Contractor, type CrewRow, type Site } from '../../../lib/projects/contractors-model'
import { dayMonth } from '../../../lib/projects/schedule-model'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

const T = 20_000   // "today", a day number
const c = (id: string, name: string, capacity: number, trades = ['Carpentry']): Contractor => ({ id, name, trades, capacity, code: id.toUpperCase(), phone: null, isActive: true })
const site = (id: string, client: string): Site => ({ id, name: `${client} — HDB`, number: `P-${id}`, client, stage: 'in_progress', onHold: false, visible: true, mayAssign: true, milestones: [] })
let n = 0
const row = (vendorId: string, projectId: string, start: number, end: number, o: Partial<CrewRow> = {}): CrewRow => ({
  id: `r${++n}`, projectId, vendorId, vendorName: vendorId, trade: 'Carpentry', milestoneId: null, ownStart: start, ownEnd: end, status: 'on_site', note: null,
  checkedBy: null, checkedByName: null, checkedAt: null, ...o })

const contractors = [
  c('zeta', 'Zeta Free Works', 2),                // free, nothing booked
  c('alpha', 'Alpha Free Fittings', 1),           // free this week, next on T+20
  c('room', 'Room Electrical', 2),                // 1 of 2, free from T+3
  c('late', 'Late Plumbing', 2),                  // 1 of 2, a site that runs late
  c('full', 'Full Masonry', 1),                   // 1 of 1, free from T+5
  c('over', 'Over Carpentry', 1),                 // 2 sites, runs 1 — a site runs late
  c('over2', 'Over Again Carpentry', 1),          // 2 sites, runs 1 — both end at T+2
]
const sites = [site('a', 'Ryan'), site('b', 'Benjamin'), site('c', 'Aisha')]
const crew = [
  row('alpha', 'a', T + 20, T + 30),
  row('room', 'a', T - 2, T + 2),
  row('late', 'b', T - 10, T - 1),               // its window passed, the work not done → runs late
  row('full', 'c', T, T + 4),
  row('over', 'a', T - 10, T - 2), row('over', 'b', T, T + 3),
  row('over2', 'a', T - 1, T + 1), row('over2', 'b', T, T + 1),
]
const board = boardOf(contractors, crew, sites, ['Carpentry'], T)
const groups = crewGroupsOf(board.lines, T)
const line = (id: string) => board.lines.find((l) => l.contractor.id === id)!

console.log('— rule 1 · grouped by state, in the question’s order, only when not empty, each by name')
ok(groups.map((g) => g.state).join(',') === 'free,room,full,over', 'Free · Has room · Full · Over capacity', groups.map((g) => g.state))
ok(groups.map((g) => g.label).join(' | ') === 'Free this week | Has room | Full | Over capacity', 'the heads’ words', groups.map((g) => g.label))
ok(crewGroupLabel('free', 14) === 'Free in the next 2 weeks' && crewGroupLabel('free', 30) === 'Free in the next 30 days', 'Free follows the Window’s words')
ok(groups[0]!.lines.map((l) => l.contractor.name).join(',') === 'Alpha Free Fittings,Zeta Free Works', 'inside a group, by name')
ok(groups.every((g) => g.lines.every((l) => l.state === g.state)), 'a group holds its own state only')
ok(groups.reduce((s, g) => s + g.lines.length, 0) === board.lines.length, 'every contractor in one group')
ok(crewGroupsOf(board.lines.filter((l) => l.state !== 'full'), T).every((g) => g.state !== 'full'), 'a group with nobody in it isn’t drawn')
ok(CREW_GROUPS.length === 4, 'four states, four possible groups')

console.log('— rule 2 · every tile’s figure kept')
ok(groups.find((g) => g.state === 'free')!.lines.length === board.kpis.freeNow, `Free’s head = kpis.freeNow (${board.kpis.freeNow})`)
ok(groups.find((g) => g.state === 'over')!.lines.length === board.kpis.over, `Over capacity’s head = kpis.over (${board.kpis.over})`)
ok(groups.reduce((s, g) => s + g.soon.length, 0) === board.kpis.freeSoon, `the heads’ “free within 7 days” add up to kpis.freeSoon (${board.kpis.freeSoon})`)
ok(groups.find((g) => g.state === 'free')!.soon.length === 0, 'a free contractor is never “free soon”')
ok(freesSoon(line('room'), T) && freesSoon(line('full'), T) && !freesSoon(line('late'), T) && !freesSoon(line('over'), T) && freesSoon(line('over2'), T), 'free soon = every site ending inside the seven days')
ok(soonWords(groups.find((g) => g.state === 'room')!.soon) === `1 free from ${dayMonth(T + 3)}`, 'one day: “1 free from 23 Oct”', soonWords(groups.find((g) => g.state === 'room')!.soon))
ok(soonWords([{ freeFrom: T + 2 }, { freeFrom: T + 2 }]) === `2 free from ${dayMonth(T + 2)}`, 'several, one day: “2 free from …”')
ok(soonWords([{ freeFrom: T + 2 }, { freeFrom: T + 5 }]) === '2 free within 7 days', 'several days: “2 free within 7 days”')
ok(soonWords([]) === '0 free within 7 days', 'nobody: the figure still reads — “0 free within 7 days” (the “nothing removed” round)')

console.log('— the “nothing removed” round · the figures never vanish, and press as their tiles did')
const onlyFree = crewGroupsOf(board.lines.filter((l) => l.state === 'free'), T, 7, CREW_FIGURE_GROUPS)
ok(onlyFree.map((g) => g.state).join(',') === 'free,over' && onlyFree[1]!.lines.length === 0, 'Free and Over capacity keep their heads at 0; Has room and Full still hide when empty')
ok(crewGroupsOf([], T, 7, CREW_FIGURE_GROUPS).map((g) => g.state).join(',') === 'free,over', 'nobody at all: both figure heads, at 0')
ok(soonHomeOf(onlyFree) === 'over' && soonHomeOf(crewGroupsOf(board.lines.filter((l) => l.contractor.id !== 'room' && l.contractor.id !== 'full' && l.contractor.id !== 'over2'), T, 7, CREW_FIGURE_GROUPS)) === 'room', '“0 free within 7 days” sits on the first busy head shown (Has room, else Full, else Over capacity)')
ok(soonHomeOf(groups) === null, 'while someone frees up, each group holding them carries its own')
/* the base's own filters (contractors-view.tsx at d7f13f9e, lines 71 · 79–80) */
const base = (l: (typeof board.lines)[number], f: string | null) => (f === 'free' ? l.state === 'free' : f === 'soon' ? l.state !== 'free' && l.freeFrom !== null && l.freeFrom <= T + 7 : f === 'over' ? l.state === 'over' : true)
ok((['free', 'soon', 'over', null] as const).every((f) => board.lines.every((l) => inCrewFocus(l, f, T) === base(l, f))), 'Free · Free within 7 days · Over capacity narrow by the tiles’ own rules, nothing pressed = everyone')
ok(board.lines.every((l) => !inCrewFocus(l, 'gaps', T)), 'No contractor yet narrows to the band alone — no contractor row')

console.log('— rule 3 · one status phrase')
ok(rowPhrase(line('zeta')) === 'Free', 'Free', rowPhrase(line('zeta')))
ok(rowPhrase(line('alpha')) === `Free · next on ${dayMonth(T + 20)}`, 'Free · next on 22 Nov — booked later', rowPhrase(line('alpha')))
ok(rowPhrase(line('room')) === `1 of 2 · free from ${dayMonth(T + 3)}`, 'Has room: 1 of 2 · free from …', rowPhrase(line('room')))
ok(rowPhrase(line('late')) === '1 of 2 · Benjamin’s site is overdue', 'Has room: 1 of 2 · Benjamin’s site is overdue', rowPhrase(line('late')))   // (Overdue again 2026-11-25, a deliberate change)
ok(rowPhrase(line('full')) === `1 of 1 · free from ${dayMonth(T + 5)}`, 'Full: 1 of 1 · free from …', rowPhrase(line('full')))
ok(rowPhrase(line('over')) === '2 sites, runs 1', 'Over: 2 sites, runs 1 (the drawing’s)', rowPhrase(line('over')))
ok(rowPhrase(line('over2')) === `2 sites, runs 1 · free from ${dayMonth(T + 2)}`, 'Over, free within the seven days: the row says when', rowPhrase(line('over2')))
ok(['room', 'late', 'full'].every((id) => rowPhrase(line(id)) === line(id).detail), 'a busy row’s phrase is today’s count line, word for word')
ok(board.lines.every((l) => !freesSoon(l, T) || /free from/.test(rowPhrase(l))), 'every “free soon” row says “free from” in its phrase')

console.log(`\nus-sc-pure: ${pass} ok · ${fail} failed`)
process.exit(fail ? 1 : 0)
