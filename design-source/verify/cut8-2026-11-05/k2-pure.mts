// Cut 8 · K2 — the pure rules, checked without a server (REG-5270…):
//  c3  the Items sorted as a view (lib/quotes/items-sort.ts): the fields, their ways, sections never move, runs between sections, empty last,
//      ties keep the saved order, the saved positions untouched on the input, a View by on its own field drops the sort, cost only with costs
//  c1  costs that look like line totals (lib/quotes/line-total-cost.ts — 1.0's five conditions), the write that holds the price, the words
//  c4  one pasted cell for its column and the snackbar's words (lib/quotes/paste-range.ts)
//  and the fourth Maison AI hint (lib/quotes/hints.ts): a line-total cost leaves "below cost" for its own row
// Usage: npx tsx design-source/verify/cut8-2026-11-05/k2-pure.mts
import { dirsOf, dirWords, inSortedOrder, naturalDir, sortByWords, sortedByWords, sortHere, sortKeysFor, sortValueOf, SORT_MOVE_RULE, type ItemsSort } from '../../../lib/quotes/items-sort'
import { divideByQtyPatch, dividedWords, impossibleWords, lineTotalCosts, lineTotalNote, readLineTotalCost } from '../../../lib/quotes/line-total-cost'
import { pastedWords, readPasted } from '../../../lib/quotes/paste-range'
import { quoteHints } from '../../../lib/quotes/hints'
import { flattenItems, unitPriceMinor } from '../../../lib/quotes/math'
import type { QuoteItem } from '../../../lib/db/schema'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

let seq = 0
const line = (o: Partial<QuoteItem> & { name: string }): QuoteItem => ({
  id: o.id ?? `l${++seq}`, quoteId: 'q', parentId: null, kind: 'item', position: seq, status: 'Pending', qty: 1, unit: null, costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: 9,
  room: null, category: null, section: null, optional: false, printAs: null, ...o,
} as unknown as QuoteItem)

console.log('c3 · the sort as a view')
{
  seq = 0
  const g1 = line({ id: 'g1', name: 'Bathrooms', kind: 'group', position: 1 })
  const a = line({ id: 'a', name: 'tiles', parentId: 'g1', position: 0, qty: 10, costMinor: 100, markupMinor: 20, category: 'Masonry' })
  const b = line({ id: 'b', name: 'Basin', parentId: 'g1', position: 1, qty: 1, costMinor: 50000, markupMinor: 10000, category: 'Plumbing' })
  const c = line({ id: 'c', name: '', parentId: 'g1', position: 2, qty: 3, costMinor: 0, markupMinor: 0 })
  const x = line({ id: 'x', name: 'Painting', position: 2, qty: 1, costMinor: 1000, markupMinor: 0, category: 'Painting' })
  const g2 = line({ id: 'g2', name: 'Bedrooms', kind: 'group', position: 3 })
  const y = line({ id: 'y', name: 'Haulage', position: 4, qty: 1, costMinor: 9000, markupMinor: 0 })
  const z = line({ id: 'z', name: 'Design', position: 5, qty: 1, costMinor: 9000, markupMinor: 0 })
  const all = [g1, a, b, c, x, g2, y, z]
  const view = (s: ItemsSort) => flattenItems(inSortedOrder(all, s, (i) => sortValueOf(s.key, i, all))).map((i) => i.id).join(' ')
  ok(view({ key: 'name', dir: 'asc' }) === 'g1 b a c x g2 z y', 'Item, A to Z: inside a section and in each run between sections; a section never moves; no name last', view({ key: 'name', dir: 'asc' }))
  ok(view({ key: 'name', dir: 'desc' }) === 'g1 a b c x g2 y z', 'Item, Z to A: the run reversed — and no name still last', view({ key: 'name', dir: 'desc' }))
  ok(view({ key: 'total', dir: 'desc' }) === 'g1 b a c x g2 y z', 'Total, high to low; equal totals keep their saved order (Haulage before Design)', view({ key: 'total', dir: 'desc' }))
  ok(view({ key: 'total', dir: 'asc' }) === 'g1 c a b x g2 y z', 'Total, low to high', view({ key: 'total', dir: 'asc' }))
  ok(view({ key: 'category', dir: 'asc' }) === 'g1 a b c x g2 y z', 'Trade: by the trade, a line with none last')
  ok(all.map((i) => i.position).join(',') === '1,0,1,2,2,3,4,5', 'the rows handed in keep their saved positions — nothing is written')
  ok(inSortedOrder([g1, a], { key: 'name', dir: 'asc' }, (i) => sortValueOf('name', i, all)).length === 2, 'a run of one comes back as it is')
  const sec = line({ id: 's', name: 'Kitchen', kind: 'group', position: 9, room: 'Kitchen' })
  const inSec = line({ id: 'k', name: 'Sink', parentId: 's', position: 0 })
  ok(sortValueOf('room', inSec, [sec, inSec]) === 'kitchen', 'a line with no room of its own sorts by its section’s')
  ok(naturalDir('name') === 'asc' && naturalDir('total') === 'desc' && dirsOf('qty').join() === 'desc,asc' && dirsOf('room').join() === 'asc,desc', 'words A to Z first, figures high to low first')
  ok(dirWords('name', 'asc') === 'A to Z' && dirWords('total', 'desc') === 'High to low' && dirWords('total', 'asc') === 'Low to high', 'the ways in words')
  ok(sortKeysFor({ costs: true, view: 'none' }).join() === 'name,category,room,qty,cost,unitPrice,total', 'Sort by offers Item · Trade · Room · Qty · Cost · Unit price · Total')
  ok(!sortKeysFor({ costs: false, view: 'none' }).includes('cost'), 'no Cost for a member who doesn’t see costs')
  /* (Cut 9 2026-11-07, a deliberate change — v1-check's D2) Trade is offered under View by: Trade: it sorts the trades' blocks; Room stays out under View by: Room */
  ok(sortKeysFor({ costs: true, view: 'category' }).includes('category') && !sortKeysFor({ costs: true, view: 'room' }).includes('room'), 'Trade under View by: Trade sorts the trades; no Room under View by: Room')
  ok(sortHere({ key: 'room', dir: 'asc' }, { costs: true, view: 'room' }) === null && sortHere({ key: 'cost', dir: 'desc' }, { costs: false, view: 'none' }) === null, 'a sort that doesn’t apply reads as none')
  ok(sortedByWords({ key: 'total', dir: 'desc' }) === 'Sorted by Total' && sortByWords(null) === 'Sort by: None' && sortByWords({ key: 'unitPrice', dir: 'desc' }) === 'Sort by: Unit price', 'the chip and the menu row: “Sorted by Total” · “Sort by: None”')
  ok(SORT_MOVE_RULE === 'Clear the sort to reorder', 'a reorder while sorted: “Clear the sort to reorder”')
  /* two rows that share a saved position keep the sorted order */
  const p = line({ id: 'p', name: 'b', position: 1 }), q = line({ id: 'q', name: 'a', position: 1 })
  ok(flattenItems(inSortedOrder([p, q], { key: 'name', dir: 'asc' }, (i) => sortValueOf('name', i, [p, q]))).map((i) => i.id).join() === 'q,p', 'two rows sharing a saved position still sort')
  /* a built-up line's parts and a line's sub-lines sort under it */
  const L = line({ id: 'L', name: 'Wardrobe', position: 1 }), p1 = line({ id: 'p1', name: 'Hinges', kind: 'part', parentId: 'L', position: 0, costMinor: 100 }), p2 = line({ id: 'p2', name: 'Board', kind: 'part', parentId: 'L', position: 1, costMinor: 500 })
  ok(flattenItems(inSortedOrder([L, p1, p2], { key: 'total', dir: 'desc' }, (i) => sortValueOf('total', i, [L, p1, p2]))).map((i) => i.id).join() === 'L,p2,p1', 'a line’s parts sort under it')
}

console.log('c1 · costs that look like line totals (1.0’s narrow rule)')
{
  seq = 0
  // a unit price of S$830 and 2 pieces: the cost S$1,300 is the line's — S$650 each, a 21.7% margin
  const glass = line({ id: 'glass', name: 'Glass shower screen', qty: 2, costMinor: 130000, markupMinor: 83000 - 130000 })
  const r = readLineTotalCost(glass)
  ok(!!r && r.kind === 'fix' && r.toMinor === 65000 && r.marginPct === 21.7, 'S$1,300 over 2 at S$830 each → S$650, a 21.7% margin', r)
  ok(readLineTotalCost(line({ name: 'a', qty: 2, costMinor: 50000, markupMinor: 10000 })) === null, '(1) a cost under the price is a sane unit cost')
  ok(readLineTotalCost(line({ name: 'b', qty: 1, costMinor: 90000, markupMinor: -10000 }))?.kind === 'impossible', '(2) above the whole line’s price at qty 1 — no reading works: impossible, never changed')
  ok(readLineTotalCost(line({ name: 'c', qty: 3, costMinor: 100001, markupMinor: 50000 - 100001 })) === null, '(4) a cost that doesn’t divide to the cent is left')
  ok(readLineTotalCost(line({ name: 'd', qty: 10, costMinor: 10000, markupMinor: 9000 - 10000 })) === null, '(5) a margin over 70% (S$10 → S$1 against S$90) is a coincidence, not a line total')
  ok(readLineTotalCost(line({ name: 'e', qty: 4, costMinor: 120000, markupMinor: 30100 - 120000 }))?.kind === 'fix', 'S$1,200 over 4 at S$301 each → S$300, a margin of 0.3% — still believable')
  ok(readLineTotalCost(line({ name: 'e2', qty: 4, costMinor: 120000, markupMinor: 29000 - 120000 }))?.kind === 'impossible', '(2) S$1,200 against 4 × S$290 = S$1,160 — above the whole line: impossible')
  ok(readLineTotalCost(line({ name: 'f', qty: 4, costMinor: 120000, markupMinor: 40000 - 120000 }))?.kind === 'fix', '…at S$400 each it is: S$300, a 25% margin')
  const g = line({ id: 'g', name: 'Sec', kind: 'group', status: 'Declined' })
  const under = line({ id: 'u', name: 'Under', parentId: 'g', qty: 2, costMinor: 130000, markupMinor: -47000 })
  const foc = line({ id: 'f', name: 'Free', qty: 2, costMinor: 130000, markupMinor: -47000, printAs: 'foc' })
  const declined = line({ id: 'd', name: 'No', qty: 2, costMinor: 130000, markupMinor: -47000, status: 'Declined' })
  const built = line({ id: 'bl', name: 'Built', qty: 2, costMinor: 130000, markupMinor: -47000 })
  const part = line({ id: 'pt', name: 'Board', kind: 'part', parentId: 'bl', qty: 2, costMinor: 130000, markupMinor: -47000 })
  const opt = line({ id: 'o', name: 'Opt', qty: 2, costMinor: 130000, markupMinor: -47000, optional: true })
  const odd = line({ id: 'odd', name: 'Haulage', qty: 1, costMinor: 200000, markupMinor: 75000 - 200000 })
  const scan = lineTotalCosts([glass, g, under, foc, declined, built, part, opt, odd])
  ok(scan.fixable.map((f) => f.id).join() === 'glass,o', 'read: a line and an optional line — never a passed-on section’s, a word’s (FOC), a declined line, a built-up line or a part', scan.fixable.map((f) => f.id))
  ok(scan.impossible.map((f) => f.id).join() === 'odd' && scan.impossible[0]!.sellsMinor === 75000, 'a cost above the whole line’s price is named apart')
  const patch = divideByQtyPatch(scan.fixable[0]!)
  ok(patch.costMinor === 65000 && patch.markupMinor === 18000 && patch.markupPct === null && patch.markupFrom === 'own' && unitPriceMinor({ costMinor: patch.costMinor, markupMinor: patch.markupMinor }) === 83000, 'Divide by quantity: S$650 cost, the price held at S$830 — the markup is the rest, the line’s own amount')
  ok(lineTotalNote(3) === '3 costs look like line totals, not unit costs.' && lineTotalNote(1) === '1 cost looks like a line total, not a unit cost.', 'the note: “3 costs look like line totals, not unit costs.”')
  ok(dividedWords(3) === '3 costs divided by their quantity' && dividedWords(1) === '1 cost divided by its quantity', 'the snackbar: “3 costs divided by their quantity”')
  ok(/^2 lines cost more than they sell/.test(impossibleWords(2)), 'the lines no reading saves, in words')
  /* the fourth Maison AI hint: such a line leaves "below cost" for its own */
  const h = quoteHints([glass, odd, line({ name: 'Ok', qty: 1, costMinor: 1000, markupMinor: 500 })])
  ok(h.lineTotals.fixable.length === 1 && !h.below.some((x) => x.id === 'glass') && h.below.some((x) => x.id === 'odd'), 'Maison AI: the line-total cost leaves “below cost” (raising its price would be wrong); the impossible line stays there')
}

console.log('c4 · one pasted cell')
{
  const n = (col: string, t: string) => readPasted(col, t)
  ok(JSON.stringify(n('qty', '12')) === JSON.stringify({ kind: 'number', value: 12, pct: false }), 'Qty “12” → 12')
  ok(n('cost', 'S$1,200.50')?.kind === 'number' && (n('cost', 'S$1,200.50') as { value: number }).value === 1200.5, 'Cost “S$1,200.50” → 1200.5 dollars')
  ok((n('markup', '20%') as { pct: boolean }).pct === true, 'a Markup “20%” is a share of the cost')
  ok(n('qty', 'abc') === null, 'words in a figure’s place can’t be read')
  ok((n('qty', '') as { value: number }).value === 0, 'an empty cell empties a figure to 0, as a sheet’s paste does')
  ok(JSON.stringify(n('room', '  Kitchen ')) === JSON.stringify({ kind: 'text', value: 'Kitchen' }) && JSON.stringify(n('unit', '')) === JSON.stringify({ kind: 'text', value: null }), 'words go in as they are; an empty one empties the cell')
  ok(n('website', 'ikea.com/sg')?.kind === 'text' && n('website', 'not a link') === null, 'a Website link must be a web address')
  ok(JSON.stringify(n('costGst', 'Included')) === JSON.stringify({ kind: 'costGst', value: 'included' }) && JSON.stringify(readPasted('costGst', '9%', 9)) === JSON.stringify({ kind: 'costGst', value: 'gst' }), 'GST on cost reads its own words')
  ok(n('name', 'x') === null, 'a column outside the range’s (the Item name) takes nothing')
  ok(pastedWords(12, {}) === '12 cells pasted', '“12 cells pasted”')
  ok(pastedWords(10, { section: 1, unread: 1 }) === '10 of 12 cells pasted — skipped: 1 in a section’s row · 1 couldn’t be read', 'some skipped, said', pastedWords(10, { section: 1, unread: 1 }))
  ok(pastedWords(0, { unread: 2 }) === 'Nothing pasted — skipped: 2 couldn’t be read', 'nothing pasted, said')
}

console.log(`\n${pass} passed · ${fail} failed`)
process.exit(fail ? 1 : 0)
