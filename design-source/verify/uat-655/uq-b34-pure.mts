// UAT round 2026-11-01, wave B · B34 — the pure rules of items 3 and 4 ("a line that holds lines": build-ups and sub-lines), checked without a
// server: the maths (lib/quotes/math.ts), the revision diff (lib/quotes/diff.ts), the print's sections (lib/templates/item-sections.ts), the
// document's data (lib/templates/data.ts), the X-Ray's reading (lib/xray/lines.ts), the sheet (lib/quotes/clipboard.ts), cost sight
// (lib/quotes/cost-sight.ts), the checks at Send (lib/quotes/send-checks.ts) and saved lines (lib/quotes/items-model.ts).
// Usage: npx tsx design-source/verify/uat-655/uq-b34-pure.mts
import { countedLines, flattenItems, groupTotals, isSubLine, lineCostMinor, lineTotalMinor, numberItems, partsSum, perUnitOfParts, quoteTotals, rollUp, treeFixes, unitPriceMinor, whyNoNumber, withoutParts } from '../../../lib/quotes/math'
import { diffQuoteItems, lineMarks } from '../../../lib/quotes/diff'
import { sections } from '../../../lib/templates/item-sections'
import { docDataFromRecords, toDocItem } from '../../../lib/templates/data'
import { yourLinesFrom } from '../../../lib/xray/lines'
import { exportRows } from '../../../lib/quotes/clipboard'
import { bookItemFor, docDataFor } from '../../../lib/quotes/cost-sight'
import { sendChecks } from '../../../lib/quotes/send-checks'
import { parseSavedSection, parseSavedUnder, savedUnderWords } from '../../../lib/quotes/items-model'
import { defaultBlock } from '../../../lib/templates/model'
import { clientViewFromDesign } from '../../../lib/templates/client-view'
import { fallbackDesignClient } from '../../../lib/templates/presets'
import type { QuoteItem } from '../../../lib/db/schema'

const DEFAULT_CLIENT_VIEW = clientViewFromDesign(fallbackDesignClient())
let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const now = new Date(0)
const row = (o: Partial<QuoteItem> & { id: string }): QuoteItem => ({
  quoteId: 'q', parentId: null, kind: 'item', position: 0, name: o.id, description: null, thumb: null, thumbCount: 0, icon: null, status: 'Pending', qty: 1, unit: null,
  costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: 9, room: null, category: null, section: null, visibility: 'visible', collapsed: false, priceBookItemId: null,
  optional: false, printAs: null, printAsText: null, highlight: null, noNumber: false, printOneLine: false, rebateMinor: 0, vendor: null, link: null, clientChoice: null,
  descriptionHtml: null, createdAt: now, updatedAt: null, omitsId: null, pricedAfter: false, nameHtml: null, qtyText: null, markupPct: null, markupFrom: null, costGst: null, ...o,
}) as QuoteItem

/* the drawing's Bedrooms: Wardrobe 16 ft run × 340; Master wardrobe 8 ft run from three parts (1,920 + 440 + 440 = 2,800) */
const S = row({ id: 'S', kind: 'group', name: 'Bedrooms' })
const W1 = row({ id: 'W1', parentId: 'S', position: 0, name: 'Wardrobe, master bedroom', qty: 16, unit: 'ft run', costMinor: 26000, markupMinor: 8000 })
const W2 = row({ id: 'W2', parentId: 'S', position: 1, name: 'Master wardrobe, 8 ft', qty: 8, unit: 'ft run', costMinor: 1, markupMinor: 1 })
const P1 = row({ id: 'P1', parentId: 'W2', kind: 'part', position: 0, name: 'Carcass', qty: 8, unit: 'ft run', costMinor: 18000, markupMinor: 6000 })
const P2 = row({ id: 'P2', parentId: 'W2', kind: 'part', position: 1, name: 'Laminate', qty: 8, unit: 'ft run', costMinor: 4000, markupMinor: 1500 })
const P3 = row({ id: 'P3', parentId: 'W2', kind: 'part', position: 2, name: 'Hinges', qty: 1, unit: 'set', costMinor: 32000, markupMinor: 12000, rebateMinor: 2000 })
const BED = [S, W1, W2, P1, P2, P3]

console.log('— item 3 · build-ups (rows 419 · 510 · 643)')
{
  const r = rollUp(BED), w2 = r.find((x) => x.id === 'W2')!
  ok(w2.parts?.totalMinor === 280000 && w2.parts.costMinor === 208000, 'the line’s parts add up: total 2,800.00, cost 2,080.00 (the drawing)', w2.parts)
  ok(w2.costMinor === 26000 && w2.markupMinor === 9000 && unitPriceMinor(w2) === 35000, 'per ft run: Cost 260.00 · Markup 90.00 · Unit price 350.00 — “from parts”')
  ok(lineTotalMinor(w2) === 280000, 'its total is the parts’ total')
  ok(lineTotalMinor({ ...w2, qty: 3 }) === 280000, '419 · a new quantity never multiplies it again')
  ok(lineTotalMinor({ ...w2, qty: 0 }) === 280000 && perUnitOfParts(w2.parts!, 0).costMinor === 208000, '419 · a blank quantity reads as one (1.0’s divisor) — the total stays')
  ok(lineTotalMinor({ ...w2, qty: -8 }) === -280000, 'a variation order’s omission credits the whole product')
  const odd = rollUp([row({ id: 'L', qty: 3 }), row({ id: 'x', parentId: 'L', kind: 'part', qty: 1, costMinor: 100000 })])
  ok(lineTotalMinor(odd[0]!) === 100000 && unitPriceMinor(odd[0]!) === 33333, 'a total that ÷ qty doesn’t land on a cent: the total stays exact (1,000.00), the unit price is rounded for show')
  const g = groupTotals(BED, 'S')
  ok(g.totalMinor === 544000 + 280000 && g.costMinor === 416000 + 208000, 'the section counts the line once, through its parts: 8,240.00 · cost 6,240.00 (the drawing)', g)
  ok(g.markupMinor === 128000 + 72000, '…and its markup 2,000.00', g.markupMinor)
  const t = quoteTotals(BED, { additionalDiscountMode: 'pct', additionalDiscountValue: 0, gstEnabled: true })
  ok(t.subtotalMinor === 824000 && t.itemCount === 2, 'the quote counts two lines (the parts never count on their own)', t)
  ok(t.costMinor === 416000 + 208000 - 2000, 'the owner’s margin counts the parts’ rebates', t.costMinor)
  ok(countedLines(BED).every((l) => l.kind === 'item'), 'no part is a counted line')
  ok(lineCostMinor(w2) === 208000, 'the line’s cost is its parts’ cost')
  ok(withoutParts(BED).length === 3, 'withoutParts leaves the parts out (the document, a client page)')
  ok(whyNoNumber(BED, P1) === 'part' && numberItems(BED).get('P1') === undefined, 'a part takes no number — “part” where the number stands')
  ok(flattenItems(BED).map((x) => x.id).join() === 'S,W1,W2,P1,P2,P3', 'the table’s order: the parts right after their line')
  ok(partsSum([P1, P2, P3]).count === 3, 'partsSum counts them')
}

console.log('— item 4 · sub-lines (rows 511 · 281)')
const K = row({ id: 'K', kind: 'group', name: 'Carpentry', category: 'Carpentry' })
const C1 = row({ id: 'C1', parentId: 'K', position: 0, name: 'Kitchen cabinets', qty: 18, unit: 'ft run', costMinor: 30000, markupMinor: 8000, category: 'Carpentry' })
const U1 = row({ id: 'U1', parentId: 'C1', position: 0, name: 'Quartz worktop upgrade', qty: 18, unit: 'ft run', costMinor: 6000, markupMinor: 2000, category: 'Masonry' })
const U2 = row({ id: 'U2', parentId: 'C1', position: 1, name: 'Glass door inserts', qty: 4, unit: 'Pieces', costMinor: 7000, markupMinor: 2500, optional: true })
const C2 = row({ id: 'C2', parentId: 'K', position: 1, name: 'Wardrobe', qty: 16, unit: 'ft run', costMinor: 26000, markupMinor: 8000, category: 'Carpentry' })
const KIT = [K, C1, U1, U2, C2]
{
  ok(isSubLine(KIT, U1) && !isSubLine(KIT, C1), 'a line under a line is a sub-line')
  ok(groupTotals(KIT, 'K').totalMinor === 684000 + 144000 + 544000, 'the section counts the worktop upgrade, not the optional inserts: 13,720.00 (the drawing)')
  ok(lineTotalMinor(C1) === 684000, 'the line’s own amount never takes its sub-lines (Urban Home’s second UAT)')
  ok(quoteTotals(KIT, { additionalDiscountMode: 'pct', additionalDiscountValue: 0, gstEnabled: false }).subtotalMinor === 1372000, 'the quote’s total counts it too')
  ok(numberItems(KIT).get('U1') === undefined && numberItems(KIT).get('C2') === '1.2' && whyNoNumber(KIT, U1) === 'sub', 'it takes no number; the numbers close up around it (1.1 · 1.2)')
  const optLine = rollUp([...KIT.map((x) => (x.id === 'C1' ? { ...x, optional: true } : x))])
  ok(optLine.find((x) => x.id === 'U1')?.optional === true, 'an optional line takes its sub-lines out with it')
  /* the print, by trade: the sub-line stays under its line — never its own band (281), unnumbered, its optional one in place */
  const b = { ...defaultBlock('items'), groupBy: 'category', subGroupBy: 'none' } as never
  const items = KIT.map(toDocItem)
  const s = sections(b, items, DEFAULT_CLIENT_VIEW, {}, false)
  const ids = s.main.flatMap((x) => x.lines.map((l) => l.id))
  ok(s.main.length === 1 && ids.join() === 'C1,U1,U2,C2', 'the print: one Carpentry band — the worktop (filed under Masonry) under its line, no second band', ids)
  ok(s.main[0]!.lines.find((l) => l.id === 'U1')?.subOf === 'C1', '…marked as its line’s (it prints unnumbered under the name)')
  ok(s.optional.length === 0 && s.main[0]!.totalMinor === 1372000, 'the optional sub-line prints in place, out of the sum — never in Optional works')
  const own = sections({ ...defaultBlock('items'), groupBy: 'none' } as never, items, DEFAULT_CLIENT_VIEW, {}, false)
  ok(own.main[0]!.lines.map((l) => l.id).join() === 'C1,U1,U2,C2', 'the quote’s own sections: the same order')
  const hidden = sections(b, [K, { ...C1, visibility: 'hidden' }, U1, C2].map(toDocItem), DEFAULT_CLIENT_VIEW, {}, false)
  ok(!hidden.main[0]!.lines.some((l) => l.id === 'U1'), 'a line hidden from the client hides its sub-lines with it (still counted)')
}

console.log('— the document, client pages, the X-Ray, the sheet')
{
  const q = { id: 'q', number: 'OM-1', title: 'T', version: 1, createdAt: now, validUntil: null, projectRef: null, customerId: null, nric: null, propertyType: null, siteAddress: null, gstEnabled: true, additionalDiscountMode: 'pct', additionalDiscountValue: 0, discountsJson: null, gstRule: null, termsHtml: null, notesHtml: null, status: 'Draft', issuingEntity: null, kind: 'quote', remarks: null, preparedJson: null, preparedBy: null, client2Name: null, client2Nric: null, signedAt: null, confirmedAt: null, amountMinor: 0 } as never
  const studio = { name: 'S', gstPct: 9, entities: [], tradeNotes: {} } as never
  const d = docDataFromRecords({ quote: q, lead: { name: 'L' }, studio, members: [], items: BED, payments: [] })
  ok(!d.items.some((i) => i.kind === 'part'), 'the document leaves every part out')
  ok(d.items.find((i) => i.id === 'W2')?.parts?.totalMinor === 280000, '…and the built-up line carries its parts’ total')
  const hidden = docDataFor(d, { costs: false, rebate: false })
  ok(hidden.items.find((i) => i.id === 'W2')?.parts?.costMinor === 0 && hidden.items.find((i) => i.id === 'W2')?.parts?.totalMinor === 280000, 'cost sight: a member who doesn’t see costs gets the total, never what the parts cost')
  const x = yourLinesFrom(BED)
  ok(x.length === 2 && x.find((l) => l.id === 'W2')?.amountMinor === 280000, 'the X-Ray reads the line’s total once — no part counted again')
  const sheet = exportRows(BED)
  ok(sheet.filter((r) => r[0] === 'part').length === 3 && sheet.find((r) => r[1] === 'Master wardrobe, 8 ft')?.[15] === 2800, 'Export Items: the parts listed as “part”, the line at its parts’ total')
  const checks = sendChecks([...BED, row({ id: 'P4', parentId: 'W2', kind: 'part', name: 'Unpriced part' })] as never, { costs: true, floorPct: 15 })
  ok(checks.checks.find((c) => c.key === 'no-price')?.ids.includes('P4') === true, 'the checks at Send name a part with no price (row 600’s blank part, before it’s priced)')
}

console.log('— revisions (row 565)')
{
  const v2 = BED.map((r) => (r.id === 'P2' ? { ...r, costMinor: 5000 } : r))
  const d = diffQuoteItems(BED, v2)
  ok(d.changed.has('W2') && !d.changed.has('P2'), 'a part’s change marks its line as changed (the client’s marks — a part never prints)')
  const m = lineMarks([{ version: 1, items: BED }], { version: 2, items: v2 })
  ok(m.lines.get('W2')?.[0]?.kind === 'changed' && m.lines.get('P2')?.[0]?.kind === 'changed', 'the table: the line and the part each carry their mark')
  const cent = BED.map((r) => (r.id === 'P3' ? { ...r, costMinor: 32001 } : r))
  ok(diffQuoteItems(BED, cent).changed.has('W2'), 'even a cent on a part, lost in the rounded unit price, is a change')
  const removed = diffQuoteItems([...KIT], [K, C2])
  ok(removed.removed.map((r) => r.id).join() === 'C1,U1,U2', 'a removed line and its sub-lines, in the table’s order')
}

console.log('— the tree’s rules (one level) and saved lines')
{
  const fix = treeFixes([row({ id: 'G', kind: 'group' }), row({ id: 'orphan', kind: 'part', parentId: 'gone' }), row({ id: 'inSection', kind: 'part', parentId: 'G' }), row({ id: 'L', parentId: 'G' }), row({ id: 'sub', parentId: 'L' }), row({ id: 'deep', parentId: 'sub' }), row({ id: 'partOfSub', kind: 'part', parentId: 'sub' })])
  ok(fix.get('orphan')?.kind === 'item' && fix.get('orphan')?.parentId === null, 'a part whose line went steps up as a line')
  ok(fix.get('inSection')?.kind === 'item' && fix.get('inSection')?.parentId === 'G', 'a part in a section is a line there')
  ok(fix.get('deep')?.parentId === 'L' && fix.get('partOfSub')?.parentId === 'L' && fix.get('partOfSub')?.kind === 'item', 'nothing hangs under a sub-line — it joins the line, one level')
  ok(!fix.has('sub') && !fix.has('L'), 'a legal tree is left alone')
  const under = parseSavedUnder(JSON.stringify({ partLines: [{ name: 'Carcass', qty: 8, costMinor: 18000, markupMinor: 6000 }], subLines: [{ name: 'Upgrade' }] }))
  ok(under?.partLines?.length === 1 && under.subLines?.length === 1 && savedUnderWords(under) === '1 part · 1 line under', 'a Price book item keeps its parts and sub-lines — “1 part · 1 line under”')
  const sec = parseSavedSection(JSON.stringify({ name: 'S', lines: [{ name: 'L', partLines: [{ name: 'p', partLines: [{ name: 'deeper' }] }] }], subs: [] }))
  ok(sec?.lines[0]?.partLines?.length === 1 && !sec.lines[0]!.partLines![0]!.partLines, 'a saved section’s line keeps its parts — one level, never deeper')
  const book = bookItemFor({ id: 'b', costMinor: 100, markupMinor: 50, rebateMinor: 0, linesJson: JSON.stringify({ partLines: [{ name: 'p', costMinor: 900, markupMinor: 100 }] }) } as never, { costs: false, rebate: false })
  ok(JSON.parse((book as { linesJson: string }).linesJson).partLines[0].costMinor === 0, 'cost sight: a book item’s kept parts reach a member who doesn’t see costs as prices only')
}

console.log(`\n${pass} ok · ${fail} fail`)
process.exit(fail ? 1 : 0)
