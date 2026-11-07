// Cut 9 · lane G — the pure rules of what 1.0 landed since the last sweep, checked without a server (REG-5390…):
//  1  a line with no quantity prints no price (1.0's 04e01dea9 · 5e1f11ead): printsNoMoney
//  2  type the Total and the Profit (1.0's 26ac2fb6d · 386f3fa28): unitPriceForTotal · totalPatch · totalForProfit · figureBlock
//  3  the Optional figure (1.0's 65331c41c · 84c2e2ca6): out of every sum, in the diff, in the sheet
//  4  a no-charge line's Profit is −cost (1.0's 2678f344e): lineInternal · groupInternal · sumInternal · marginLines agree with quoteTotals
//  5  Sort by Trade under View by: Trade: sortKeysFor · sortBuckets
// Usage: npx tsx design-source/verify/cut9-2026-11-07/g-pure.mts
import { figureBlock, FULL_DISCOUNT_RULE, NO_QTY_RULE, PARTS_RULE, PASSED_ON_RULE, totalForProfit, totalPatch, unitPriceForTotal } from '../../../lib/quotes/typed-figures'
import { groupInternal, lineInternal, profitBlank, sumInternal } from '../../../lib/quotes/internal-figures'
import { categoryShares, groupTotals, lineTotalMinor, marginLines, quoteTotals, unitPriceMinor } from '../../../lib/quotes/math'
import { printsNoMoney } from '../../../lib/templates/item-sections'
import { diffQuoteItems, optionalMoved } from '../../../lib/quotes/diff'
import { EXPORT_HEAD, EXPORT_MONEY_COLS, exportRows, guessHeader } from '../../../lib/quotes/clipboard'
import { sortBuckets, sortHere, sortKeysFor, dirsOf, dirWords } from '../../../lib/quotes/items-sort'
import { readPasted } from '../../../lib/quotes/paste-range'
import { DEFAULT_COLUMNS, COLUMN_KEYS, COST_COLUMNS, parseColumns, RENDERABLE_COLUMNS, TABLET_COLUMNS } from '../../../lib/quotes/items-model'
import type { QuoteItem } from '../../../lib/db/schema'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
let seq = 0
const line = (o: Partial<QuoteItem> & { name?: string } = {}): QuoteItem => ({
  id: o.id ?? `l${++seq}`, quoteId: 'q', parentId: null, kind: 'item', position: seq, status: 'Pending', name: 'Line', qty: 1, unit: null, costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: 9,
  room: null, category: null, section: null, optional: false, printAs: null, discountMode: 'pct', discountMinor: 0, optionalMinor: null, description: null, ...o,
} as unknown as QuoteItem)
const pricing = { additionalDiscountMode: 'pct', additionalDiscountValue: 0, gstEnabled: false }

console.log('1 · a line with no quantity prints no price')
{
  const off = {}, on = { zeroQtyNoPrice: true }
  ok(printsNoMoney(off, line({ qty: 0, costMinor: 0, markupMinor: 0 })), 'no quantity and no price: empty money cells, whatever the template says')
  ok(!printsNoMoney(off, line({ qty: 0, costMinor: 3000, markupMinor: 2000 })), 'setting off: a priced line with no quantity prints as it always did')
  ok(printsNoMoney(on, line({ qty: 0, costMinor: 3000, markupMinor: 2000 })), 'setting on: its Unit price and Amount print empty')
  ok(!printsNoMoney(on, line({ qty: 2, costMinor: 3000, markupMinor: 2000 })), 'a priced line with a quantity is unchanged')
  ok(!printsNoMoney(on, line({ qty: 2, costMinor: 0, markupMinor: 0 })), 'a line with a quantity and no price keeps the zero rule')
  ok(!printsNoMoney(on, line({ qty: 0, printAs: 'foc' })), 'a line with a Print as word keeps its word')
  ok(printsNoMoney(on, line({ qty: 0, printAs: 'behalf' })), 'On behalf and a package print amounts, so they follow the rule')
  ok(!printsNoMoney(on, { ...line({ qty: 0 }), noPrice: true }), 'a line shown without its price keeps its mark')
  ok(!printsNoMoney(on, { ...line({ qty: 0 }), parts: { costMinor: 100, totalMinor: 300, rebateMinor: 0, count: 2 } }), 'a built-up line’s quantity never decides anything (row 419)')
  ok(!printsNoMoney(off, line({ qty: 1, costMinor: 0, markupMinor: 500, qtyText: '—' })), 'a Client qty dash with a real price keeps it (1.0: a blank Qty with a price)')
}

console.log('2 · the Total and the Profit typed')
{
  ok(unitPriceForTotal(line({ qty: 2 }), 5000_00) === 2500_00, 'Total ÷ quantity (1.0: SGD typed → unit price = SGD / qty)')
  ok(unitPriceForTotal(line({ qty: 2, discountPct: 50 }), 1000_00) === 1000_00, 'the line’s % discount held')
  ok(unitPriceForTotal(line({ qty: 2, discountMode: 'amount', discountMinor: 100_00 }), 900_00) === 500_00, 'the line’s S$ discount held')
  ok(unitPriceForTotal(line({ qty: 0 }), 100) === null, 'no quantity: no price can')
  ok(unitPriceForTotal(line({ qty: 2, discountPct: 100 }), 100) === null, 'a 100% discount: no price can')
  ok(unitPriceForTotal(line({ qty: 2 }), -50) === 0, 'a Total never goes below nothing (1.0: "SGD never goes below 0")')
  ok(unitPriceForTotal(line({ qty: 2, discountMode: 'amount', discountMinor: 100_00 }), 0) === 0, 'cleared with a S$ discount: the price is nothing, not the discount')
  ok(unitPriceForTotal(line({ qty: -2 }), 500_00) === 250_00, 'a variation order’s omission reads the figure by its size')
  const t = line({ qty: 3, costMinor: 1000 })
  const p = totalPatch(t, 10000, { costs: true })!
  ok(p.markupMinor === 3333 - 1000 && lineTotalMinor({ ...t, ...p }) === 9999, 'a line prices in cents: S$100.00 over 3 lands on S$99.99', p)
  ok(!('rateE4' in p), 'a line takes no rate past the cent (card v1x-part-cents)')
  const pt = line({ kind: 'part', qty: 3, costMinor: 1000 })
  const pp = totalPatch(pt, 10000, { costs: true })!
  ok(pp.rateE4 === 333333 && lineTotalMinor({ ...pt, ...pp } as never) === 10000, 'a part prices past the cent, so its Total lands where it was typed', pp)
  ok(pp.markupPct === null && pp.markupFrom === 'own', 'a part’s typed rate is its own, as typing its Unit price is')
  ok(!('rateE4' in totalPatch(pt, 10000, { costs: false })!), 'a member who doesn’t see costs moves a price in cents')
  ok(totalPatch(line({ qty: 1, costMinor: 5000 }), 0, { costs: true })!.markupMinor === -5000, 'cleared: the markup takes the unit price to nothing, the cost stays')
  const c = line({ qty: 2, costMinor: 3000, markupMinor: 2000 })
  ok(totalForProfit(c, 4000, 9) === 10000, 'Profit typed: Total = cost + profit')
  ok(totalForProfit(c, -1000, 9) === 5000 && totalForProfit(c, -99999, 9) === 0, 'a loss is allowed, a Total below nothing is not')
  ok(totalForProfit(line({ qty: 1, costMinor: 10900, costGst: 'included' }), 0, 9) === 10000, 'an "Included" cost backs its GST out, as the Profit column works it')
  const g = line({ id: 'g', kind: 'group', name: 'Kitchen', printAs: 'foc' }), under = line({ id: 'u', parentId: 'g', qty: 2 })
  const dec = line({ id: 'dg', kind: 'group', name: 'Gone', status: 'Declined' }), inDec = line({ id: 'd', parentId: 'dg', qty: 2 })
  const rows = [g, under, dec, inDec]
  const block = (r: QuoteItem, o: { built?: boolean; lock?: string | null } = {}) => figureBlock(r, rows, { built: !!o.built, lock: o.lock ?? null })
  ok(block(line({ qty: 2 })) === null, 'a priced line takes typing')
  ok(block(line({ qty: 2, printAs: 'behalf' })) === null && block(line({ qty: 2, printAs: 'package' })) === null, 'On behalf and a package print their amounts, so they take it')
  ok(!!block(g), 'a section’s figures are its lines’')
  ok(block(line({ qty: 2 }), { lock: 'A signed quote keeps what the client signed' }) === 'A signed quote keeps what the client signed', 'a locked quote says the lock’s own rule')
  ok(block(line({ qty: 2 }), { built: true }) === PARTS_RULE, 'a line built from parts')
  ok(/Prints “FOC”/.test(block(line({ qty: 2, printAs: 'foc' })) ?? ''), 'a word-printing line says its word')
  ok(/In “Kitchen”/.test(block(under) ?? ''), 'a line under a section’s word says the section')
  ok(block(inDec) === PASSED_ON_RULE && block(line({ qty: 2, status: 'Declined' })) === PASSED_ON_RULE, 'a line the client passed on')
  ok(block(line({ qty: 0 })) === NO_QTY_RULE, 'no quantity')
  ok(block(line({ qty: 2, discountPct: 100 })) === FULL_DISCOUNT_RULE, 'a 100% discount')
}

console.log('3 · the Optional figure')
{
  const a = line({ id: 'a', qty: 2, costMinor: 1000, markupMinor: 500 })
  const withFig = { ...a, optionalMinor: 99900 }
  const t0 = quoteTotals([a], pricing), t1 = quoteTotals([withFig], pricing)
  ok(t0.totalMinor === t1.totalMinor && t0.subtotalMinor === t1.subtotalMinor && t0.costMinor === t1.costMinor && t0.marginMinor === t1.marginMinor, 'never in the total, the subtotal, the cost or the margin')
  const g = line({ id: 'g', kind: 'group', name: 'S' }), kid = { ...line({ id: 'k', parentId: 'g', qty: 2, costMinor: 1000, markupMinor: 500 }), optionalMinor: 7700 }
  ok(groupTotals([g, kid], 'g').totalMinor === 3000, 'never in a section’s sum')
  ok(categoryShares([{ ...kid, category: 'X' }]).every((c) => c.totalMinor === 3000), 'never in By category')
  ok(unitPriceMinor(withFig) === unitPriceMinor(a) && lineTotalMinor(withFig) === lineTotalMinor(a), 'it moves no unit price')
  ok(printsNoMoney({}, { ...line({ qty: 1 }), optionalMinor: 5000 }), 'a line with only an Optional figure prints empty money cells')
  ok(printsNoMoney({}, { ...line({ qty: 1 }), optionalMinor: 0 }), '…on a client page too, where the figure itself stays behind (0 = it holds one)')
  ok(!printsNoMoney({}, withFig), 'a priced line with a figure keeps its money')
  ok(optionalMoved({ ...a, optionalMinor: 100 } as never, { ...a, optionalMinor: 200 } as never), 'a figure that moved is a change')
  ok(!optionalMoved({ ...a } as never, { ...a, optionalMinor: undefined } as never), 'a version kept before the column existed never reads as changed')
  const { optionalMinor: _gone, ...older } = a as QuoteItem & { optionalMinor: number | null }
  const d = diffQuoteItems([{ ...older, position: 0 }] as never, [{ ...a, position: 0, optionalMinor: 500 }] as never)
  ok(d.counts.changed === 0, 'a version kept before the column existed compares only where both carry it', d.counts)
  const d0 = diffQuoteItems([{ ...a, position: 0 }] as never, [{ ...a, position: 0, optionalMinor: 500 }] as never)
  ok(d0.counts.changed === 1, 'a figure typed on a line since the last version is a change', d0.counts)
  const d2 = diffQuoteItems([{ ...a, position: 0, optionalMinor: 100 }] as never, [{ ...a, position: 0, optionalMinor: 500 }] as never)
  ok(d2.counts.changed === 1, 'a revision’s changes count it', d2.counts)
  const head = [...EXPORT_HEAD] as string[]
  ok(head[head.indexOf('Total') + 1] === 'Optional', 'the sheet’s column right after Total')
  ok(EXPORT_MONEY_COLS.includes(head.indexOf('Optional')), 'a money column')
  const rows = exportRows([withFig, a, g])
  ok(rows[0]![head.indexOf('Optional')] === 999 && rows[1]![head.indexOf('Optional')] === '' && rows.every((r) => r.length === head.length), 'a line’s figure in dollars, empty where none', rows[0])
  const map = guessHeader([['Item', 'Qty', 'Optional'], ['x', '1', '5']])
  ok(map?.[2] === 'skip', 'a sheet pasted back reads Optional as no line’s price', map)
  ok((COLUMN_KEYS as readonly string[]).includes('optional') && RENDERABLE_COLUMNS.includes('optional'), 'a column of the catalogue the table draws')
  ok(DEFAULT_COLUMNS.columns.find((c) => c.key === 'optional')?.on === false && TABLET_COLUMNS.columns.find((c) => c.key === 'optional')?.on === false, 'off by default, at a desk and on a tablet')
  ok(!COST_COLUMNS.includes('optional'), 'not a cost column: a member who doesn’t see costs has it')
  const stored = parseColumns(JSON.stringify({ columns: [{ key: 'qty', on: true }, { key: 'gst', on: true }, { key: 'room', on: true }] }))
  ok(stored.columns.findIndex((c) => c.key === 'optional') === stored.columns.findIndex((c) => c.key === 'gst') + 1 && stored.columns.find((c) => c.key === 'optional')?.on === false, 'a saved set meets it off, after its neighbour')
  const r = readPasted('optional', 'S$1,200.50')
  ok(r?.kind === 'number' && r.value === 1200.5, 'a pasted figure reads as money')
}

console.log('4 · a no-charge line’s Profit is −cost')
{
  const foc = line({ id: 'f', qty: 1, costMinor: 6000, markupMinor: 4000, printAs: 'foc' })
  const priced = line({ id: 'p', qty: 1, costMinor: 1000, markupMinor: 1000 })
  ok(lineInternal(foc, 9).profitMinor === -6000, 'a FOC line priced 100 costing 60: Profit −S$60 (it was +S$40)', lineInternal(foc, 9))
  ok(lineInternal({ ...foc, printAs: 'inclusive' }, 9).profitMinor === -6000 && lineInternal({ ...foc, printAs: 'packaged' }, 9).profitMinor === -6000, 'Inclusive and Packaged alike')
  ok(lineInternal(foc, 9).profitPct === null, 'no % of nothing')
  ok(lineInternal({ ...foc, optional: true }, 9).profitMinor === 4000, 'an optional line bears nothing (bearsCost)')
  const g = line({ id: 'g', kind: 'group', name: 'S' })
  const kids = [{ ...foc, parentId: 'g' }, { ...priced, parentId: 'g' }]
  ok(groupInternal([g, ...kids], 'g', 9).profitMinor === -6000 + 1000, 'the section counts the no-charge cost', groupInternal([g, ...kids], 'g', 9))
  const t = quoteTotals([foc, priced], pricing)
  const inner = sumInternal(marginLines([foc, priced]), 9)
  ok(inner.profitMinor === t.marginMinor, 'the Sum row agrees with the totals’ margin', { inner, m: t.marginMinor })
  ok(inner.totalCostMinor === t.costMinor, 'its Total cost too')
  const secFoc = line({ id: 'h', kind: 'group', name: 'Gift', printAs: 'foc' }), inFoc = line({ id: 'i', parentId: 'h', qty: 1, costMinor: 6000, markupMinor: 4000 })
  ok(groupInternal([secFoc, inFoc], 'h', 9).profitMinor === -6000, 'a section that prints FOC: its lines bear their cost')
  ok(sumInternal(marginLines([secFoc, inFoc]), 9).profitMinor === quoteTotals([secFoc, inFoc], pricing).marginMinor, '…and the Sum row agrees')
  const kiv = line({ id: 'k', qty: 1, costMinor: 6000, markupMinor: 4000, printAs: 'kiv' })
  ok(profitBlank(kiv, 10000) && !marginLines([kiv]).length && quoteTotals([kiv], pricing).costMinor === 0, 'KIV: no figure counts it, so its cell reads nothing')
  ok(!profitBlank(foc, 10000), 'a no-charge line reads −cost')
  ok(profitBlank(line({ qty: 1, costMinor: 500 }), 0), 'no price yet reads nothing (1.0: "Profit shows blank while SGD is empty instead of −cost")')
  ok(!profitBlank(priced, 2000), 'a priced line reads its profit')
}

console.log('5 · Sort by Trade under View by: Trade')
{
  ok(sortKeysFor({ costs: true, view: 'category' }).includes('category'), 'offered under View by: Trade')
  ok(!sortKeysFor({ costs: true, view: 'room' }).includes('room'), 'Room still not under View by: Room')
  ok(sortHere({ key: 'category', dir: 'asc' }, { costs: true, view: 'category' })?.key === 'category', 'a stored sort applies there')
  ok(dirsOf('category').join() === 'asc,desc' && dirWords('category', 'asc') === 'A to Z' && dirWords('category', 'desc') === 'Z to A', 'A to Z · Z to A')
  const names = ['Tiling', 'No trade', 'carpentry', 'Electrical', 'Aircon']
  ok(sortBuckets(names, 'asc', 'No trade').join() === 'Aircon,carpentry,Electrical,Tiling,No trade', 'A to Z, in any case, no trade last', sortBuckets(names, 'asc', 'No trade'))
  ok(sortBuckets(names, 'desc', 'No trade').join() === 'Tiling,Electrical,carpentry,Aircon,No trade', 'Z to A, no trade still last', sortBuckets(names, 'desc', 'No trade'))
  ok(sortBuckets([], 'asc', 'No trade').length === 0 && sortBuckets(['No trade'], 'desc', 'No trade').join() === 'No trade', 'none, and only no trade')
}

console.log(`\n${pass} passed · ${fail} failed`)
process.exit(fail ? 1 : 0)
