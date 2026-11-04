// Sub-categories 2026-11-04 — the pure rules (lib/company/subcategory-suggest.ts), no server.
// Run: npx tsx --tsconfig tsconfig.json design-source/verify/price-book-subcategories-2026-11-04/sub-pure.mts
import { SUB_NAME_MAX, SUBS_FULL, SUBS_PER_TRADE, SUB_TOO_LONG, cleanSubName, knownSubs, parseTradeSubs, spellingIn, subNameProblem, subsFor, suggestSubCategories, type SuggestItem } from '../../../lib/company/subcategory-suggest'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more = '') => { if (c) { pass++; console.log('PASS', name) } else { fail++; console.log('FAIL', name, more) } }
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/* ── the setting ── */
const parsed = parseTradeSubs({ Carpentry: ['Kitchen cabinets', ' kitchen  cabinets ', 'Wardrobes', '', 'x'.repeat(41), 7], carpentry: ['WARDROBES', 'TV consoles'], Tiling: 'no', '': ['a'] })
ok(eq(parsed, { carpentry: ['Kitchen cabinets', 'Wardrobes', 'TV consoles'] }), 'the setting: keyed by the trade in any case, one spelling each, the junk and the over-long out', JSON.stringify(parsed))
ok(parseTradeSubs({ t: Array.from({ length: 60 }, (_, i) => `N${i}`) }).t!.length === SUBS_PER_TRADE, `at most ${SUBS_PER_TRADE} a trade`)
ok(eq(parseTradeSubs(null), {}) && eq(parseTradeSubs([1]), {}), 'nothing readable → no lists')
ok(cleanSubName('  Floor \n tiles ') === 'Floor tiles' && cleanSubName(3) === '', 'a name is cleaned: spaces collapsed, control characters out')
ok(eq(subsFor(parsed, 'CARPENTRY'), parsed.carpentry) && eq(subsFor(parsed, ''), []), 'a trade’s list read in any case; no trade, no list')
ok(spellingIn(['Floor tiles'], 'floor TILES') === 'Floor tiles' && spellingIn(['Floor tiles'], 'Wall tiles') === null, 'the list’s spelling of a typed name')

/* ── the name rules ── */
ok(subNameProblem(['Floor tiles'], 'floor tiles') === 'Already in the list as “Floor tiles”', 'a case variant names the entry (the trades’ words)', String(subNameProblem(['Floor tiles'], 'floor tiles')))
ok(subNameProblem(['Floor tiles'], 'Floor tiles') === 'Floor tiles is already in the list', 'the same name: the house words')
ok(subNameProblem([], 'x'.repeat(SUB_NAME_MAX + 1)) === SUB_TOO_LONG, `over ${SUB_NAME_MAX} characters is refused`)
ok(subNameProblem(Array.from({ length: SUBS_PER_TRADE }, (_, i) => `N${i}`), 'More') === SUBS_FULL, 'a full list says so')
ok(subNameProblem(['Floor tiles'], 'Wall tiles') === null && subNameProblem([], '  ') === null, 'a free name passes; an empty one is the caller’s (Required)')

/* ── the known names ── */
const book = [
  { id: 'a', category: 'Tiling', subCategory: 'Mosaic' }, { id: 'b', category: 'tiling', subCategory: 'floor TILES' }, { id: 'c', category: 'Tiling', subCategory: null },
  { id: 'd', category: 'Carpentry', subCategory: 'Shoe cabinets' }, { id: 'e', category: 'Tiling', subCategory: 'Gone', deletedAt: 1 },
]
const lists = { tiling: ['Floor tiles', 'Wall tiles'], carpentry: ['Kitchen cabinets'] }
ok(eq(knownSubs('Tiling', lists, book), ['Floor tiles', 'Wall tiles', 'Mosaic']), 'known names: the list first, then the items’ (one spelling, the list’s), a deleted item’s left out', JSON.stringify(knownSubs('Tiling', lists, book)))
ok(eq(knownSubs('Tiling', lists, book, 'a'), ['Floor tiles', 'Wall tiles']), '…the item being filed left out')
ok(eq(knownSubs('', lists, book), []), 'no trade: no names')

/* ── the rule, on the demo's book (R200) ── */
const I = (id: string, name: string, trade: string | null, subCategory: string | null = null, description: string | null = null): SuggestItem => ({ id, name, trade, subCategory, description })
const demo = [
  I('hafary', 'Homogeneous tiles 600×600, supply and lay', 'Tiling', 'Floor tiles', 'Matt finish, rectified edges, laid on screed'),
  I('sbh', 'Homogeneous tiles 600×600, supply and lay', 'Tiling', null, 'Matt finish, rectified edges, laid on screed'),
  I('kitchen', 'Kitchen carpentry, top and bottom cabinets', 'Carpentry', null, 'Laminated plywood carcass with soft-close hinges and internal drawers, top cabinets taken to the ceiling, per foot run'),
  I('vinyl', 'Vinyl flooring, supply and install', 'Flooring', 'Vinyl', '5 mm SPC vinyl planks with underlay, laid over screed'),
  I('skirting', 'Skirting, PVC 80 mm', 'Flooring', null, 'White, clipped to the wall'),
  I('paint', 'Painting, whole unit', 'Painting', null, 'Two coats of washable emulsion on every wall and ceiling over sealer, doors and frames finished in enamel'),
  I('free', 'Site protection', null),
]
const demoLists = { carpentry: ['Kitchen cabinets', 'Wardrobes', 'Feature walls', 'TV consoles'], tiling: ['Floor tiles', 'Wall tiles', 'Bathroom tiles'], flooring: ['Vinyl', 'Timber', 'Skirting'] }
const out = suggestSubCategories({ items: demo, book: demo, lists: demoLists })
const p = (id: string) => out.proposals.find((x) => x.id === id)
ok(eq(out.skipped, [{ id: 'hafary', why: 'filed' }, { id: 'vinyl', why: 'filed' }, { id: 'free', why: 'no-trade' }]), 'skipped: the filed (Hafary’s tiles, the vinyl) and the one with no trade', JSON.stringify(out.skipped))
ok(p('sbh')?.subCategory === 'Floor tiles' && p('sbh')?.basis === 'items' && /^Homogeneous tiles/.test(p('sbh')?.like ?? ''), 'SBH’s tiles read like Hafary’s: Floor tiles, by its items', JSON.stringify(p('sbh')))
ok(p('kitchen')?.subCategory === 'Kitchen cabinets' && p('kitchen')?.basis === 'list', 'the kitchen carpentry’s name says Kitchen cabinets, from the list', JSON.stringify(p('kitchen')))
ok(p('skirting')?.subCategory === 'Skirting' && p('skirting')?.basis === 'list', 'the skirting’s name says Flooring’s Skirting', JSON.stringify(p('skirting')))
ok(p('paint')?.subCategory === null && p('paint')?.basis === null, 'Painting has no list and no filed item: no proposal', JSON.stringify(p('paint')))
const known = (it: SuggestItem) => knownSubs(it.trade, demoLists, demo.map((d) => ({ id: d.id, category: d.trade, subCategory: d.subCategory })), it.id)
ok(out.proposals.every((x) => x.subCategory === null || known(demo.find((d) => d.id === x.id)!).includes(x.subCategory)), 'every proposal is a name the studio already uses in that trade — never invented')
/* a trade's own word never decides: Tiling's two lists' names both say "tile" */
const t2 = [I('w', 'Wall tiles, bathroom feature', 'Tiling', 'Wall tiles'), I('n', 'Ceramic tiles, kitchen backsplash', 'Tiling')]
ok(suggestSubCategories({ items: t2, book: t2, lists: { tiling: ['Floor tiles', 'Wall tiles'] } }).proposals[0]?.subCategory === null, 'the trade’s own word ("tile") is never a match on its own', JSON.stringify(suggestSubCategories({ items: t2, book: t2, lists: { tiling: ['Floor tiles', 'Wall tiles'] } }).proposals))
/* an item already filed in another case, and the list's spelling */
const t3 = [I('x', 'Wardrobe, master bedroom, sliding doors', 'Carpentry', 'wardrobes'), I('y', 'Wardrobe, common bedroom, sliding doors', 'Carpentry')]
const o3 = suggestSubCategories({ items: t3, book: t3, lists: { carpentry: ['Wardrobes'] } })
ok(o3.proposals[0]?.subCategory === 'Wardrobes' && o3.proposals[0]?.basis === 'items', 'a near item’s sub-category, in the list’s spelling', JSON.stringify(o3.proposals))
/* another trade's items never count */
const t4 = [I('a', 'Glass panel shower screen', 'Glass works', 'Shower screens'), I('b', 'Glass panel shower screen', 'Aluminium')]
ok(suggestSubCategories({ items: t4, book: t4, lists: {} }).proposals[0]?.subCategory === null, 'an item in another trade never lends its sub-category')
ok(eq(suggestSubCategories({ items: [], book: demo, lists: demoLists }), { proposals: [], skipped: [] }), 'no items: nothing')

console.log(`\n${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
