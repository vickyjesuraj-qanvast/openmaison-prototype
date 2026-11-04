// The sub-category in the list 2026-11-04 (REG-5071…) — the pure rules this round touched, no server:
//  · lib/column-prefs.ts `mergeColumnPrefs`: a column a saved layout doesn't know joins after the column it follows in the defaults (REG-5072);
//  · lib/quotes/clipboard.ts: a "Sub-category" header column is skipped, never read as the trade (REG-5076).
// Run: npx tsx --tsconfig tsconfig.json design-source/verify/price-book-subcategories-2026-11-04/sub2-pure.mts
import { mergeColumnPrefs } from '../../../lib/column-prefs'
import { guessHeader, toLines } from '../../../lib/quotes/clipboard'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more = '') => { if (c) { pass++; console.log('PASS', name) } else { fail++; console.log('FAIL', name, more) } }
const keys = (rows: { key: string }[]) => rows.map((r) => r.key).join(' ')

/* ── a saved layout and a column it doesn't know ── */
const col = (key: string, visible = true, pinned = false) => ({ key, visible, pinned })
const D = [col('name', true, true), col('status'), col('kind'), col('unit'), col('price'), col('waste', false), col('category'), col('subCategory'), col('vendor'), col('used'), col('updated'), col('by')]
const without = D.filter((d) => d.key !== 'subCategory')
ok(keys(mergeColumnPrefs(D, null)) === keys(D), 'nothing saved: the defaults as declared')
ok(keys(mergeColumnPrefs(D, without)) === keys(D), 'a saved layout from before: Sub-category joins right after Trade, not at the end', keys(mergeColumnPrefs(D, without)))
ok(mergeColumnPrefs(D, without).find((c) => c.key === 'subCategory')?.visible === true, '…with its default visibility (shown)')
const moved = [col('name', true, true), col('category'), col('status'), col('kind', false), col('unit'), col('price'), col('waste', false), col('vendor'), col('used'), col('updated'), col('by')]
const m = mergeColumnPrefs(D, moved)
ok(keys(m) === 'name category subCategory status kind unit price waste vendor used updated by', 'Trade moved first by the member: Sub-category follows it there', keys(m))
ok(m.find((c) => c.key === 'kind')?.visible === false && m.find((c) => c.key === 'category')?.visible === true, '…and every choice the member made is kept')
const pinned = [col('name', true, true), col('category', true, true), col('vendor', true, true), col('status'), col('kind'), col('unit'), col('price'), col('waste', false), col('used'), col('updated'), col('by')]
const p = mergeColumnPrefs(D, pinned)
ok(keys(p) === 'name category vendor subCategory status kind unit price waste used updated by' && p.find((c) => c.key === 'subCategory')?.pinned === false, 'Trade and Vendor pinned: Sub-category lands past the frozen block, unpinned', keys(p))
const lost = mergeColumnPrefs(D, [col('name', true, true), col('used'), col('gone')])
ok(keys(lost).startsWith('name status kind unit price waste category subCategory vendor') && !keys(lost).includes('gone'), 'a stored set missing many: each joins after its neighbour; an unknown key is dropped', keys(lost))
ok(keys(mergeColumnPrefs([col('a'), col('b')], [col('b')])) === 'a b', 'a new first column with no earlier neighbour comes first')
ok(keys(mergeColumnPrefs([col('n', true, true), col('a'), col('b')], [col('n', true, true), col('b')])) === 'n a b', '…after the pins')

/* ── the import's header: Sub-category is never the trade ── */
const head = ['Item', 'Kind', 'Description', 'Unit', 'Cost', 'Markup', 'Unit price', 'Waste %', 'Category', 'Sub-category', 'Vendor', 'Website link', 'Used by']
const row = ['Homogeneous tiles', 'Purchase', '', 'sqft', '4.00', '2.00', '6.00', '0', 'Tiling', 'Floor tiles', 'Hafary', '', '1']
const map = guessHeader([head, row])
ok(!!map && map[8] === 'category' && map[9] === 'skip', 'the Price book’s own export: Category is the trade, Sub-category skipped', JSON.stringify(map))
const line = map ? toLines([head, row], map, true)[0] : null
ok(line?.category === 'Tiling' && line?.name === 'Homogeneous tiles' && line?.vendor === 'Hafary', 'read back, the line keeps Tiling as its trade (it took “Floor tiles” before)', JSON.stringify(line))
for (const h of ['Sub-category', 'Sub category', 'Subcategory', 'SUB-CAT', 'subcat']) {
  const g = guessHeader([['Item', h, 'Cost'], ['A', 'x', '1']])
  ok(!!g && g[1] === 'skip', `"${h}" is skipped`, JSON.stringify(g))
}
const g2 = guessHeader([['Item', 'Category', 'Cost'], ['A', 'Tiling', '1']])
ok(!!g2 && g2[1] === 'category', 'Category itself still reads as the trade')
const g3 = guessHeader([['Item', 'Trade', 'Cost'], ['A', 'Tiling', '1']])
ok(!!g3 && g3[1] === 'category', 'and Trade')

console.log(`\n${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
