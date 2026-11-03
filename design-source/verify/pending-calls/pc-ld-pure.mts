// The pending calls build 2026-11-03 · LD — the pure rules, checked without a server:
//  v1-blank-task  a task added with no name is "Follow up" (lib/leads/task-title.ts)
//  c24-4          a 1.0 member tagged only "accounting" lands as Accounting, active; every other tag as map 12 (lib/port/member-roles.ts)
//  c24-8          1.0's furniture in the planner's library: 2.0's 42 pieces kept with their keys, 1.0's others added by 1.0's names and sizes,
//                 every key unique and known to the layout check, every shape and group one 2.0 draws, a wall piece lifted, a ceiling piece hung
//                 (lib/planner/catalogue.ts · catalogue-v1.ts)
//  c23            the made-ahead looks are saved at quality 80 with mozjpeg (scripts/viz/sample-looks.mts)
// Usage: npx tsx design-source/verify/pending-calls/pc-ld-pure.mts
import { readFileSync } from 'node:fs'
import { BLANK_TASK_TITLE, taskTitleOf } from '../../../lib/leads/task-title'
import { portMemberRole } from '../../../lib/port/member-roles'
import { CATALOGUE, GROUPS, catalogueItem, cordOf, isLoose, isPieceKey, searchPieces } from '../../../lib/planner/catalogue'
import { V1_PIECES, V1_SAME_AS } from '../../../lib/planner/catalogue-v1'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

console.log('v1-blank-task · a task added with no name')
ok(BLANK_TASK_TITLE === 'Follow up', '1.0’s word: "Follow up"')
ok(taskTitleOf('') === 'Follow up' && taskTitleOf('   ') === 'Follow up' && taskTitleOf(null) === 'Follow up', 'nothing typed (or spaces) → "Follow up"')
ok(taskTitleOf('  Call back  ') === 'Call back', 'a typed name is kept, trimmed')

console.log('c24-4 · a 1.0 member’s role')
const r = (tags: string[] | null, is_active = true, named = false) => portMemberRole({ id: 'x', tags, is_active, named })
const acc = r(['accounting'])
ok(acc.land && acc.role === 'Accounting' && acc.active && acc.why === 'accounting-only', 'tagged only "accounting" → Accounting, active (was: inactive)')
ok((() => { const x = r(['Accounting ']); return x.land && x.role === 'Accounting' })(), '…whatever the case and spaces')
ok((() => { const x = r(['id', 'accounting']); return x.land && x.role === 'Designer' })(), 'accounting plus "id" keeps map 12’s Designer')
ok((() => { const x = r(['admin', 'accounting']); return x.land && x.role === 'Admin' })(), 'accounting plus "admin" keeps Admin')
ok((() => { const x = r(['manager', 'accounting']); return x.land && x.role === 'Manager' })(), 'accounting plus "manager" keeps Manager')
ok((() => { const x = r(['owner', 'admin']); return x.land && x.role === 'Owner' })(), 'map 12’s priority: owner > admin > manager > id')
ok((() => { const x = r([]); return x.land && x.role === 'Designer' && x.why === 'untagged' })(), 'untagged → Designer (1.0’s own ?? "id")')
ok(!r(['accounting'], false).land, 'an inactive 1.0 member no record names lands nobody (map 12)')
ok((() => { const x = r(['accounting'], false, true); return x.land && x.role === 'Accounting' && !x.active })(), '…named by a record: lands, inactive, in their role')

console.log('c24-8 · 1.0’s furniture in the planner’s library')
const OWN = ['sofa-3', 'sofa-2', 'sofa-l', 'armchair', 'coffee-table', 'side-table', 'tv-console', 'bookshelf', 'dining-4', 'dining-6', 'round-4', 'dining-table', 'dining-chair', 'bench', 'sideboard', 'bed-king', 'bed-queen', 'bed-ss', 'bed-single', 'bedside', 'wardrobe-2', 'wardrobe-3', 'wardrobe-full', 'dresser', 'desk', 'office-chair', 'drawers', 'counter', 'island', 'tall-unit', 'fridge', 'washer', 'toilet', 'vanity', 'shower', 'bathtub', 'rug', 'plant', 'floor-lamp', 'pendant', 'shoe-cabinet', 'console']
ok(OWN.every((k) => isPieceKey(k)) && CATALOGUE.slice(0, 42).map((c) => c.key).join() === OWN.join(), '2.0’s 42 pieces keep their keys, first, as they were')
ok(catalogueItem('sofa-3')?.name === '3-seater sofa' && catalogueItem('sofa-3')?.w === 210, '…and their names and sizes (3-seater sofa 210 × 90)')
ok(V1_PIECES.length >= 340 && CATALOGUE.length === 42 + V1_PIECES.length, `1.0’s other pieces join (${V1_PIECES.length}; ${CATALOGUE.length} in all)`)
ok(new Set(CATALOGUE.map((c) => c.key)).size === CATALOGUE.length, 'every key is one piece’s')
ok(V1_PIECES.every((c) => isPieceKey(c.key)), 'the layout check knows every new key (isPieceKey)')
ok(Object.entries(V1_SAME_AS).every(([v1, two]) => isPieceKey(two) && !V1_PIECES.some((c) => c.key === v1)), 'a 1.0 piece 2.0 already has stays 2.0’s (V1_SAME_AS names a 2.0 key; never added twice)')
ok(V1_PIECES.length + Object.keys(V1_SAME_AS).length === 393, '1.0’s 393 pieces are all accounted for (added + already 2.0’s)')
const groups = new Set(GROUPS.map((g) => g.key))
ok(groups.has('lighting') && groups.has('outdoor') && GROUPS.slice(0, 7).map((g) => g.key).join() === 'living,dining,bedroom,study,kitchen,bathroom,decor', 'two more groups after Decor — Lighting · Outdoor; the seven as they were')
ok(CATALOGUE.every((c) => groups.has(c.group)), 'every piece sits in a group the panel lists')
ok(V1_PIECES.every((c) => c.w >= 1 && c.d >= 1 && c.h >= 1 && Number.isInteger(c.w) && Number.isInteger(c.d) && Number.isInteger(c.h)), 'every size in whole centimetres')
ok(V1_PIECES.every((c) => /^#[0-9A-F]{6}$/.test(c.color)), 'every colour a 6-digit hex')
ok(V1_PIECES.every((c) => c.name === c.name.trim() && /^[A-Z0-9]/.test(c.name) && !/\(/.test(c.name)), '1.0’s names in 2.0’s sentence case (no brackets)')
const lift = V1_PIECES.filter((c) => c.lift !== undefined)
ok(lift.length > 0 && lift.every((c) => c.loose && c.lift! >= 0 && c.lift! < 300), `a wall-hung piece is lifted and never counted in an overlap (${lift.length})`)
ok(V1_PIECES.filter((c) => c.ceiling).every((c) => c.loose), 'a ceiling piece is never counted in an overlap')
ok(cordOf(catalogueItem('pendant')) === 60 && cordOf(catalogueItem('recessed-downlight')) === 0, 'a pendant hangs on its 60 cm cord; a downlight sits on the ceiling')
ok(isLoose('rug') && !isLoose('sofa-3'), 'the overlap rule as it was for 2.0’s own')
const four = searchPieces('4-seater sofa').find((c) => c.key === 'sofa-4-seater')
ok(!!four && four.name === '4-seater sofa' && four.w === 260 && four.d === 95, 'search finds 1.0’s “4-seater sofa”, 260 × 95')
ok(searchPieces('recliner').some((c) => c.name === 'Recliner') && searchPieces('outdoor').length >= 8 && searchPieces('chandelier').length >= 3, 'search finds them by name, by group and by word')

console.log('c23 · the made-ahead looks at quality 80, mozjpeg')
const script = readFileSync(new URL('../../../scripts/viz/sample-looks.mts', import.meta.url), 'utf8')
ok(/\.jpeg\(\{ quality: 80, mozjpeg: true \}\)/.test(script) && !/quality: 90/.test(script.replace(/\/\/.*$/gm, '')), 'the script saves every look at quality 80 with the mozjpeg encoder')

console.log(`\n${pass} passed · ${fail} failed`)
process.exit(fail ? 1 : 0)
