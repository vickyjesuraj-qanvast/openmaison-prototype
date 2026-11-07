// Cut 9 · Lane M — the pure rules, checked without a server (REG-5350…):
//  1  the send check for lines that follow a room on typical measurements (lib/quotes/send-checks.ts)
//  2  which rooms the note has covered, and the old stored format (lib/areas/note-cover.ts)
//  3  "Ground floor" and the home's own spelling (lib/areas/sizes.ts `levelSuggestions`)
//  4  a room's first own wall exclusion (lib/areas/working.ts) — the rule stays Dane's option 2 (REG-5340): the estimate AND the exclusion come off
//  5  the names a new room's box offers (lib/areas/sizes.ts `roomNameSuggestions`)
//  8  the registry's entry for the floor-plan read (lib/services/registry.ts) and the developers' document
//  9  a measure that isn't an exclusion (`from: 'none'`, lib/areas/model.ts): every reader of `from`; it reverses part of REG-5340 and restores REG-3954
// Usage: npx tsx design-source/verify/cut9-2026-11-07/m-pure.mts
import { readFileSync } from 'node:fs'
import { linesOnTypical, sendChecks, toLookWords, typicalWords, type CheckLine } from '../../../lib/quotes/send-checks'
import { coverRooms, coversJson, joinCovers, parseCovers } from '../../../lib/areas/note-cover'
import { isNewRoomName, levelSuggestions, roomNameSuggestions } from '../../../lib/areas/sizes'
import { areaWorking, estimateComesOff, firstWallExclusion } from '../../../lib/areas/working'
import { areaOptions, excludedOf, exclusionArea, hasWallExclusion, homeShort, isExclusion, measuresOf, parseShape, resolveRef, shapeJson, valueOf, type AreaShape, type HomeAreas, type Room } from '../../../lib/areas/model'
import { changeWords, ESTIMATE_STAYS, keptWords } from '../../../lib/areas/words'
import { SERVICES } from '../../../lib/services/registry'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }

/* ── 1 · the send check ── */
const room = (id: string, source: Room['source'] = null, extra: Partial<Room> = {}): Room => ({ id, name: id, level: null, position: 0, floor: 10, wall: 30, extra: {}, source, ...extra })
const home: Pick<HomeAreas, 'rooms' | 'shape'> = { rooms: [room('A', 'usual'), room('B'), room('C', 'plan'), room('D', 'layout')], shape: { named: [], hidden: [] } }
const ref = (...rooms: string[]) => JSON.stringify({ parts: rooms.map((r) => ({ room: r, m: 'floor' })), factor: 1, unit: 'm2' })
type L = CheckLine & { qtyRef?: string | null }
const line = (id: string, o: Partial<L> = {}): L => ({ id, parentId: null, kind: 'item', status: 'Included', qty: 2, costMinor: 1000, markupMinor: 500, discountPct: 0, gstPct: 9, name: `Line ${id}`, ...o }) as L
{
  ok(linesOnTypical([line('1', { qtyRef: ref('B') })], home).length === 0, 'a line that follows a measured room does not count')
  ok(linesOnTypical([line('1', { qtyRef: ref('C') }), line('2', { qtyRef: ref('D') })], home).length === 0, 'nor one on the plan or the 3D layout: only `usual` is typical')
  ok(linesOnTypical([line('1')], home).length === 0, 'a line with no link does not count')
  ok(linesOnTypical([line('1', { qtyRef: ref('A') })], home).length === 1, 'a line that follows a typical room counts')
  ok(linesOnTypical([line('1', { qtyRef: ref('B', 'A') })], home).length === 1, 'a link over several rooms counts when any one is typical')
  ok(linesOnTypical([line('1', { qtyRef: JSON.stringify({ parts: [{ room: 'A', m: 'floor' }, { room: 'gone', m: 'floor' }], factor: 1, unit: 'm2' }) })], home).length === 0, 'a link that no longer reads (a part gone) has stopped following: out')
  ok(linesOnTypical([line('1', { qtyRef: ref('A'), status: 'Declined' })], home).length === 0, 'a declined line never goes to the client: out')
  ok(linesOnTypical([line('G', { kind: 'group', status: 'Declined' }), line('1', { parentId: 'G', qtyRef: ref('A') })], home).length === 0, 'nor a line under a declined section')
  ok(linesOnTypical([line('1', { qtyRef: ref('A'), change: 'removed' })], home).length === 0, 'nor a revision’s struck line')
  ok(linesOnTypical([line('1', { qtyRef: ref('A') })], null).length === 0, 'no home read: nothing')

  const base = { costs: true, floorPct: 15 }
  const plain = sendChecks([line('1', { qtyRef: ref('A') })], base)
  ok(!plain.checks.some((c) => c.key === 'typical'), 'existing callers unchanged: no `typicalLines`, no check')
  const none = sendChecks([line('1')], { ...base, typicalLines: [] })
  ok(!none.checks.some((c) => c.key === 'typical'), 'a quote with no linked lines shows nothing — no ✓ row either')
  const one = [line('1', { qtyRef: ref('A') })]
  const c1 = sendChecks(one, { ...base, typicalLines: linesOnTypical(one, home) })
  const t1 = c1.checks.find((c) => c.key === 'typical')!
  ok(t1?.title === '1 line follows a room on typical measurements — measure it on site', 'one line: the approved words', t1?.title)
  ok(t1?.tone === 'warn', 'a warning, never a block')
  ok(c1.toLook === sendChecks(one, base).toLook + 1, 'it counts as one more to look at')
  ok(c1.checks.findIndex((c) => c.key === 'typical') === c1.checks.findIndex((c) => c.key === 'no-price') + 1, 'it sits after the price check')
  const two = [line('1', { qtyRef: ref('A') }), line('2', { qtyRef: ref('A', 'B') })]
  const t2 = sendChecks(two, { ...base, typicalLines: linesOnTypical(two, home) }).checks.find((c) => c.key === 'typical')!
  ok(t2.title === '2 lines follow rooms on typical measurements — measure them on site', 'two lines: the approved words', t2.title)
  ok(typicalWords(2) === t2.title && t2.short === '2 on typical measurements' && t2.detail === 'Line 1 · Line 2' && t2.ids.join() === '1,2', 'its short words, its lines named, Show lines has them')
  /* parts and sub-lines */
  const tree = [line('P'), line('p1', { kind: 'part', parentId: 'P', qtyRef: ref('A') }), line('L', { qtyRef: ref('A') }), line('s1', { parentId: 'L', qtyRef: ref('A') })]
  const t3 = sendChecks(tree, { ...base, typicalLines: linesOnTypical(tree, home) }).checks.find((c) => c.key === 'typical')!
  ok(/^3 lines/.test(t3.title), 'a part counts (as its built-up line, the house rule — `lineCount`), a sub-line counts as a line', t3.title)
  const dup = [line('P', { qtyRef: ref('A') }), line('p1', { kind: 'part', parentId: 'P', qtyRef: ref('A') })]
  const t4 = sendChecks(dup, { ...base, typicalLines: linesOnTypical(dup, home) }).checks.find((c) => c.key === 'typical')!
  ok(/^1 line follows/.test(t4.title) && t4.detail === 'Line P', 'a built-up line and its part on the same link are one line (Break into parts, REG-4039)', t4)
  /* no cost */
  const hidden = sendChecks(one, { costs: false, floorPct: 15, typicalLines: linesOnTypical(one, home) })
  ok(hidden.checks.some((c) => c.key === 'typical') && !hidden.checks.some((c) => ['at-cost', 'under-floor', 'margin'].includes(c.key)), 'a member who doesn’t see costs gets it with the price check')
  ok(!/\d{3}|S\$|cost|margin|markup/i.test(JSON.stringify(t2)), 'it names no figure and no cost', t2)
  ok(toLookWords(c1.toLook).length > 0, 'the count’s words still read')
  /* two grades: it isn't graded, and the graded checks are untouched */
  const graded = [line('1', { qtyRef: ref('A'), cost2Minor: 2000, markup2Minor: 900 } as Partial<L>)]
  const g = sendChecks(graded, { ...base, grades: ['E1', 'E0'], typicalLines: linesOnTypical(graded, home) })
  ok(g.checks.filter((c) => c.key === 'typical').length === 1, 'a quote offering two grades says it once')
}

/* ── 2 · the note ── */
{
  const old = parseCovers('["lead-a","lead-b"]')
  ok(old['lead-a'] === '*' && old['lead-b'] === '*', 'the old format (a list of lead ids) still reads, each home all covered until its first read')
  ok(Object.keys(parseCovers('not json')).length === 0 && Object.keys(parseCovers(null)).length === 0 && Object.keys(parseCovers('7')).length === 0, 'junk reads as nothing')
  const first = coverRooms(old, 'lead-a', ['r1', 'r2'])
  ok(JSON.stringify(first['lead-a']) === '["r1","r2"]' && first['lead-b'] === '*', 'a home’s first read: the rooms present are the covered ones; the other home waits')
  const round = parseCovers(coversJson(first))
  ok(JSON.stringify(round['lead-a']) === '["r1","r2"]' && round['lead-b'] === '*', 'the new format reads back')
  const more = coverRooms(round, 'lead-a', ['r3', 'r1'])
  ok(JSON.stringify(more['lead-a']) === '["r1","r2","r3"]', 'Okay again adds the new room; nothing covered twice')
  ok(JSON.stringify(joinCovers({ 'lead-a': ['m'] }, { 'lead-a': '*' })['lead-a']) === '["m"]', 'storage refused: what this visit read wins over the old list still stored')
  ok(JSON.stringify(joinCovers({ 'lead-a': ['m'] }, { 'lead-a': ['s'] })['lead-a']) === '["s","m"]', 'memory and storage join')
  ok(joinCovers({ 'lead-a': '*' }, {})['lead-a'] === '*' && joinCovers({}, { 'lead-a': '*' })['lead-a'] === '*', 'a home still all covered stays so either way')
  ok(JSON.stringify(joinCovers({ 'lead-a': '*' }, { 'lead-a': ['s'] })['lead-a']) === '["s"]', 'a home read in another visit keeps its rooms')
  const many = Object.fromEntries(Array.from({ length: 260 }, (_, i) => [`l${i}`, ['r']]))
  ok(Object.keys(parseCovers(coversJson(many))).length === 200, 'at most 200 homes kept, as before')
}

/* ── 3 · Ground floor ── */
{
  const base = levelSuggestions([{ level: null }], '')
  ok(base.join() === 'Ground floor,Level 1,Level 2', 'the house’s sentence case', base)
  const own = levelSuggestions([{ level: 'Ground Floor' }, { level: null }], '')
  ok(own.filter((x) => /ground/i.test(x)).length === 1 && own[0] === 'Ground Floor', 'a home using “Ground Floor” keeps its spelling and gets no second pill', own)
  ok(levelSuggestions([{ level: 'ground floor' }, { level: 'Ground Floor' }], '').filter((x) => /ground/i.test(x)).length === 1, 'two spellings on a home are one level')
  ok(levelSuggestions([{ level: null }], 'gro').join() === 'Ground floor', 'they narrow as typed')
  ok(levelSuggestions([{ level: 'Level 2' }], '').includes('Level 3'), 'the next level up once Level 2 is used, as before')
}

/* ── 4 · the first wall exclusion ── */
{
  const shape: AreaShape = { named: [{ id: 'w', name: 'Windows' }, { id: 'f', name: 'Island', from: 'floor' }], hidden: [] }
  const r = (o: Partial<Room> = {}): Room => ({ id: 'r', name: 'Living', level: null, position: 0, floor: 16, wall: 33.5, extra: {}, length: 6000, width: 4400, openings: 20.58, floorOwn: false, wallOwn: false, source: 'usual', ...o })
  ok(estimateComesOff(r(), shape), 'an estimate comes off a worked wall')
  ok(firstWallExclusion(r(), r({ extra: { w: 1.2 } }), shape), 'its first wall exclusion: said')
  ok(!firstWallExclusion(r({ extra: { w: 1.2 } }), r({ extra: { w: 2 } }), shape), 'a second figure in it: not said again')
  ok(!firstWallExclusion(r(), r({ extra: { f: 1.2 } }), shape), 'a floor exclusion never says it')
  ok(!firstWallExclusion(r(), r({ extra: { w: 1.2 } }), { ...shape, noOpenings: true }), 'the estimate switched off: nothing to say')
  ok(!firstWallExclusion(r({ openings: 0 }), r({ openings: 0, extra: { w: 1.2 } }), shape), 'an amount of nothing: nothing to say')
  ok(!firstWallExclusion(r({ wallOwn: true }), r({ wallOwn: true, extra: { w: 1.2 } }), shape), 'a wall typed by hand takes no estimate: nothing to say')
  ok(!firstWallExclusion(r({ length: null, width: null }), r({ length: null, width: null, extra: { w: 1.2 } }), shape), 'a room with no size has no worked wall: nothing to say')
  ok(firstWallExclusion(r({ source: null, openings: null }), r({ source: null, openings: null, extra: { w: 1.2 } }), shape), 'a measured room’s one-door estimate counts too')
  const moved: AreaShape = { ...shape, named: [{ id: 'w', name: 'Windows' }, { id: 'f', name: 'Island' }] }
  ok(firstWallExclusion(r({ extra: { f: 1.2 } }), r({ extra: { f: 1.2 } }), shape, moved), 'a floor exclusion moved to the wall: a room’s first there')
  ok(!firstWallExclusion(r({ extra: { w: 1, f: 1.2 } }), r({ extra: { w: 1, f: 1.2 } }), shape, moved), '…but not when the room already had one on its wall')
  /* the rule itself (REG-5340, Dane's option 2): the working shows both, and the words say both */
  const now = r({ extra: { w: 1.2 } })
  const work = areaWorking(now, 'wall', shape, null)
  ok(work.lines.some((l) => /Doors and windows/.test(l.label) && l.minus) && work.lines.some((l) => l.label === 'Windows' && l.minus), 'the working keeps the estimate’s line and the exclusion’s', work.lines)
  ok(Math.abs((valueOf(now, 'wall', shape) ?? 0) - 32.3) < 0.001, 'the wall shown is the worked wall less the exclusion (the estimate already came off it)')
  ok(/estimate comes off too/.test(ESTIMATE_STAYS) && ESTIMATE_STAYS.length <= 48, 'the words say what the rule does, short enough for two lines (REG-5433, a deliberate change)', ESTIMATE_STAYS)
}

/* ── 5 · the names ── */
{
  ok(isNewRoomName('Room 7') && isNewRoomName(' room 12 ') && !isNewRoomName('Rooms') && !isNewRoomName('Kitchen') && !isNewRoomName('Room') && !isNewRoomName(null), 'a new room is its placeholder “Room n”')
  const hdb4 = roomNameSuggestions([], 'HDB 4-Room', '')
  ok(hdb4.slice(0, 3).join() === 'Living / dining,Kitchen,Master bedroom', 'the flat’s names first, the living spaces leading, in sentence case', hdb4)
  ok(hdb4.indexOf('Bedroom 2') < hdb4.indexOf('Bedroom 3') && hdb4.includes('Service yard') && hdb4.includes('Walk-in wardrobe') && hdb4.includes('Master bathroom'), 'numbered in order; the planner’s own words', hdb4)
  ok(hdb4.includes('Study') && hdb4.includes('Balcony'), 'then the Planner’s other room names', hdb4)
  ok(!hdb4.includes('Bedroom'), 'no bare “Bedroom” beside a flat’s numbered ones', hdb4)
  ok(!roomNameSuggestions([], 'Landed', '').some((x) => /porch/i.test(x)), 'what the typical rooms leave out (a car porch) isn’t offered')
  ok(hdb4.every((x) => x === x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()), 'every one in sentence case', hdb4)
  const r = (...n: string[]) => n.map((name) => ({ name }))
  const a = roomNameSuggestions(r('Bedroom 2'), 'HDB 4-Room', '')
  ok(!a.includes('Bedroom 2') && a.includes('Bedroom 3'), 'a used number gives way to the list’s next', a)
  const b = roomNameSuggestions(r('Master bedroom', 'Bedroom 2', 'Bedroom 3'), 'HDB 4-Room', '')
  ok(b.includes('Bedroom 4') && !b.includes('Bedroom 3'), 'past the list’s last, the Planner’s next (`addedRoom`)', b)
  const c = roomNameSuggestions(r('Kitchen'), 'HDB 4-Room', '')
  ok(c.includes('Kitchen 2') && !c.includes('Kitchen'), 'a used name stays offered as the Planner names a second one (`nextName`), never the same words twice', c)
  ok(c.indexOf('Kitchen 2') > c.indexOf('Study'), '…after the names not yet used', c)
  const d = roomNameSuggestions(r('kitchen', 'KITCHEN 2'), 'HDB 4-Room', '')
  ok(d.includes('Kitchen 3'), 'any case counts as used', d)
  ok(roomNameSuggestions(r('Living / Dining'), 'HDB 4-Room', '').includes('Living / dining 2'), 'the typical rooms’ own “Living / Dining” is the same name')
  const e = roomNameSuggestions([], 'HDB 4-Room', 'bed')
  ok(e.every((x) => /bed/i.test(x)) && e.includes('Bedroom 2') && e.includes('Master bedroom'), 'they narrow as typed', e)
  ok(roomNameSuggestions([], 'HDB 4-Room', 'Kitchen').every((x) => x !== 'Kitchen'), 'never the box’s own words')
  ok(roomNameSuggestions([], 'HDB 4-Room', 'zzz').length === 0, 'own words: no pills')
  ok(roomNameSuggestions([], 'HDB 4-Room', 'Room 7').length === hdb4.length, 'the placeholder narrows nothing')
  ok(roomNameSuggestions(r('Room 3'), 'HDB 4-Room', '').length === hdb4.length, 'another new room’s placeholder isn’t a name')
  ok(roomNameSuggestions([], null, '').length > 0 && roomNameSuggestions([], 'Commercial', '').length > 0, 'an unknown type starts from the planner’s usual flat, as `usualRooms` does')
  ok(roomNameSuggestions([], 'HDB 2-Room', '').includes('Bedroom'), 'a 2-Room’s one bedroom is “Bedroom”, as the Planner names it')
  ok(new Set(hdb4).size === hdb4.length, 'no name twice')
}

/* ── 7 · the words the desk and the phone share ── */
ok(keptWords(1) === '1 line here keeps its figure until the quote is revised.' && keptWords(3) === '3 lines here keep their figures until the quote is revised.', 'the phone sheet’s sentence, one word list')

/* ── 8 · the registry ── */
{
  const e = SERVICES.find((s) => s.key === 'floor-plan-read')
  ok(!!e && e.kind === 'rule' && !e.slot, 'the floor-plan read is in the registry, kind rule, no slot')
  ok(!!e && readFileSync(e.swap.file, 'utf8').includes(e.swap.symbol), 'its seam exists where it says', e?.swap)
  ok(e?.note === 'Free while it reads by rule. When a model reads it, charge as Create Quote › Upload a quote does: the price before the press, a refund on failure.', 'its note, in the approved words')
  ok(new Set(SERVICES.map((s) => s.key)).size === SERVICES.length, 'every key once')
  ok(readFileSync('design-source/context/parity/30-pending-modules-build-2026-10-11/services.md', 'utf8').includes('`floor-plan-read`'), 'the developers’ document names it')
}

/* ── 9 · a measure of its own ── */
{
  const stored = JSON.stringify({ named: [{ id: 'old', name: 'Windows' }, { id: 'isl', name: 'Island', from: 'floor' }, { id: 'c', name: 'Ceiling', from: 'none' }, { id: 'x', name: 'Odd', from: 'sideways' }], hidden: [] })
  const shape = parseShape(stored)
  ok(shape.named.find((m) => m.id === 'c')?.from === 'none', 'the shape JSON keeps `from: none`')
  ok(shape.named.find((m) => m.id === 'old')?.from === undefined && exclusionArea(shape, 'old') === 'wall', 'an old measure with no `from` still reads as Wall')
  ok(shape.named.find((m) => m.id === 'isl')?.from === 'floor', 'a floor exclusion as before')
  ok(exclusionArea(shape, 'x') === 'wall', 'an unknown `from` reads as Wall')
  ok(parseShape(shapeJson(shape)).named.find((m) => m.id === 'c')?.from === 'none', 'it round-trips (and so through Undo, which hands the JSON back)')
  const ms = measuresOf(shape)
  ok(!isExclusion(ms.find((m) => m.key === 'c')!) && isExclusion(ms.find((m) => m.key === 'old')!) && isExclusion(ms.find((m) => m.key === 'isl')!) && !isExclusion(ms.find((m) => m.key === 'floor')!), 'isExclusion: the two kinds, Floor and Wall never')
  const r: Room = { id: 'r', name: 'Kitchen', level: null, position: 0, floor: 10, wall: 30, extra: { c: 8, old: 1, isl: 2 }, length: 4000, width: 2500, openings: 2, floorOwn: false, wallOwn: false, source: 'usual' }
  ok(excludedOf(r, shape, 'floor') === 2 && excludedOf(r, shape, 'wall') === 1, 'it takes nothing off Floor or Wall')
  ok(valueOf(r, 'floor', shape) === 8 && valueOf(r, 'wall', shape) === 29, 'Floor and Wall read after the exclusions alone')
  ok(valueOf(r, 'c', shape) === 8 && valueOf(r, 'c') === 8, '`valueOf` returns its own figure')
  const only = parseShape(JSON.stringify({ named: [{ id: 'c', name: 'Ceiling', from: 'none' }], hidden: [] }))
  ok(!hasWallExclusion({ extra: { c: 8 } }, only), 'it is no wall exclusion')
  ok(!firstWallExclusion({ ...r, extra: {} }, { ...r, extra: { c: 8 } }, only), 'its first figure says nothing about the estimate')
  ok(!areaWorking(r, 'wall', shape, null).lines.some((l) => l.label === 'Ceiling') && !areaWorking(r, 'floor', shape, null).lines.some((l) => l.label === 'Ceiling'), 'it adds no working line')
  ok(areaWorking(r, 'wall', shape, null).lines.some((l) => l.label === 'Windows') && areaWorking(r, 'floor', shape, null).lines.some((l) => l.label === 'Island'), 'the exclusions keep theirs')
  const h: Pick<HomeAreas, 'rooms' | 'shape'> = { rooms: [r], shape }
  ok(areaOptions(h).some((o) => o.m === 'c' && o.label === 'Kitchen · Ceiling' && o.m2 === 8), 'the "=" list offers it')
  ok(resolveRef(h, { parts: [{ room: 'r', m: 'c' }], factor: 1, unit: 'm2' }) === 8, 'a line’s Qty follows it')
  ok(resolveRef(h, { parts: [{ room: 'r', m: 'floor' }], factor: 1, unit: 'm2' }) === 8, 'a line on Floor is unmoved by it')
  /* the send check: a figure the studio typed for the room isn't a typical one */
  const onCeiling = linesOnTypical([line('1', { qtyRef: JSON.stringify({ parts: [{ room: 'r', m: 'c' }], factor: 1, unit: 'm2' }) })], h)
  const onWindows = linesOnTypical([line('2', { qtyRef: JSON.stringify({ parts: [{ room: 'r', m: 'old' }], factor: 1, unit: 'm2' }) })], h)
  const onFloor = linesOnTypical([line('3', { qtyRef: JSON.stringify({ parts: [{ room: 'r', m: 'c' }, { room: 'r', m: 'floor' }], factor: 1, unit: 'm2' }) })], h)
  ok(onCeiling.length === 0 && onWindows.length === 0, 'the send check: a line on a measure the studio typed for a typical room doesn’t count')
  ok(onFloor.length === 1, '…a link that also reads its Floor does')
  /* the words */
  ok(changeWords({ kind: 'measure_moved', measure: 'Ceiling', to: '' }) === 'Ceiling no longer taken off an area', 'Activity: moved to nothing')
  ok(changeWords({ kind: 'measure_moved', measure: 'Windows', to: 'floor area' }) === 'Windows taken off the floor area', 'Activity: an exclusion moved reads as before')
  ok(/room/.test(homeShort([r])), 'the lead’s line is unmoved')
}

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
