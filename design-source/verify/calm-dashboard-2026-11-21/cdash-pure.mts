// The calm Dashboard (2026-11-21) — Arrange cards' pure rules (lib/dashboard/arrange.ts), checked without a server: the studio's orders, a role
// that grows or shrinks, moves stepping over a card not drawn, the other column at the same place, a drop back in place, the ghost's seed both
// ways, the refusals. Run from the repo: npx tsx design-source/verify/calm-dashboard-2026-11-21/cdash-pure.mts
import * as A from '../../../lib/dashboard/arrange'
import { cardsFor } from '../../../lib/dashboard/frame'
let f = 0; const ok = (c: boolean, n: string, m?: unknown) => { if (!c) { f++; console.log('✗', n, JSON.stringify(m)) } else console.log('✓', n) }
const owner = cardsFor('Owner'), designer = cardsFor('Designer'), acc = cardsFor('Accounting')
ok(JSON.stringify(A.columnsOf(owner, null)) === JSON.stringify({ act: ['needs', 'day', 'site'], glance: ['pipeline', 'projects', 'team'] }), 'studio owner columns')
ok(JSON.stringify(A.columnsOf(designer, null)) === JSON.stringify({ act: ['needs', 'day', 'site'], glance: ['projects'] }), 'studio designer columns')
// a designer's own order, then promoted to Owner: pipeline + team placed at studio places
const own = { act: ['projects', 'needs', 'day', 'site'], glance: [] as any[] }
const promoted = A.columnsOf(owner, own as any)
ok(JSON.stringify(promoted) === JSON.stringify({ act: ['projects', 'needs', 'day', 'site'], glance: ['pipeline', 'team'] }), 'role grew: missing cards at studio places', promoted)
// an owner's order demoted to designer drops pipeline/team
ok(JSON.stringify(A.columnsOf(designer, { act: ['team', 'needs'], glance: ['pipeline', 'day', 'projects', 'site'] } as any)) === JSON.stringify({ act: ['needs'], glance: ['day', 'projects', 'site'] }), 'role shrank: cards not held are never placed')
ok(JSON.stringify(A.lineOf(owner, null)) === JSON.stringify(['needs', 'day', 'projects', 'pipeline', 'team', 'site']), 'studio line')
ok(JSON.stringify(A.lineOrders(A.lineOf(owner, null))) === JSON.stringify({ needs: 3, day: 5, projects: 6, pipeline: 7, team: 8, site: 9 }), 'line orders = first pass')
const all = () => true
const noSite = (k: string) => k !== 'site'
ok(JSON.stringify(A.stepColumns(A.columnsOf(owner, null), 'day', 1, noSite)) === 'null', 'Move down over a card not drawn: nothing below')
ok(JSON.stringify(A.stepColumns(A.columnsOf(owner, null), 'needs', 1, noSite)) === JSON.stringify({ act: ['day', 'needs', 'site'], glance: ['pipeline', 'projects', 'team'] }), 'Move down past the next drawn card')
ok(JSON.stringify(A.toOtherColumn(A.columnsOf(owner, null), 'day', all)) === JSON.stringify({ act: ['needs', 'site'], glance: ['pipeline', 'day', 'projects', 'team'] }), 'other column at the same place')
ok(JSON.stringify(A.placeAt(A.columnsOf(owner, null), 'day', 'act', 1, noSite)) === JSON.stringify(A.columnsOf(owner, null)), 'a drop back in its own place changes nothing (hidden card kept after)')
const seed = A.arrangeSeed(promoted, ['site', 'needs', 'day', 'projects', 'pipeline', 'team'])
const back = A.arrangeFromSeed(seed, owner)
ok(JSON.stringify(back.columns) === JSON.stringify(promoted) && JSON.stringify(back.line) === JSON.stringify(['site', 'needs', 'day', 'projects', 'pipeline', 'team']), 'seed round trip', back)
ok(JSON.stringify(A.arrangeFromSeed({}, owner)) === JSON.stringify({ columns: A.columnsOf(owner, null), line: A.lineOf(owner, null) }), 'no seed = studio')
ok(A.orderRefusal(['pulse'], owner) !== null && A.orderRefusal(['team'], designer) !== null && A.orderRefusal(['needs', 'needs'], owner) !== null && A.orderRefusal(['needs', 'day'], acc) === null, 'refusals')
ok(A.canChangeColumn({ act: ['needs'], glance: [] }, 'needs', all) === false, 'alone on the page: no Move to the other column')
console.log(f ? `${f} failed` : 'all ok')
process.exit(f ? 1 : 0)
