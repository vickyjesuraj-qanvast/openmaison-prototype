import { lineTotalMinor, partsSum, quoteTotals, roundTotalMinor, rateE4Of, money4, unitPriceE4 } from '@/lib/quotes/math'
import { settleMarkup } from '@/lib/quotes/markup'
import { bucketTradeOf, parseTradeVendors, tradeVendorsJson } from '@/lib/quotes/trade-vendors'
import { keepsItsLines, linesLockLine, linesLockRule, reminderWarning, textLockLine } from '@/lib/quotes/policy'
// The pending calls build (2026-11-03) · package QE — the pure maths behind cards v1x-part-cents, p1-c1 and p1-c13.
// Usage: npx tsx --tsconfig tsconfig.json design-source/verify/pending-calls/pc-qe-pure.mts
let bad = 0
const eq = (a: unknown, b: unknown, n: string) => { if (a !== b) bad++; console.log(a === b ? '✓' : '✗', n, a, b) }
const p = (o: object) => ({ id: 'x', parentId: 'l', kind: 'part', qty: 1, costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: 9, status: 'Pending', ...o })
const tile = p({ qty: 46, costMinor: 350 }), raw = p({ qty: 46, costMinor: 250, markupMinor: 83, rateE4: 33250 }), lab = p({ qty: 1, costMinor: 35000, markupMinor: 11550 })
eq(lineTotalMinor(raw as never), 15295, 'raw material 46 × 3.325')
eq(partsSum([tile, raw, lab] as never).totalMinor, 77945, 'bathroom floor 779.45')
eq(rateE4Of(250, 33), 33250, 'rate of 2.50 at 33%')
eq(rateE4Of(300, 33), null, 'a rate on a whole cent keeps none (3.00 × 1.33 = 3.99)')
eq(money4(33250), 'S$3.325', 'money4')
eq(unitPriceE4({ costMinor: 250, markupMinor: 83 } as never), 33300, 'cents fallback')
const s = settleMarkup([{ id: 'r', parentId: 'l', kind: 'part', category: null, name: 'r', costMinor: 250, markupMinor: 0, markupPct: 33, markupFrom: 'own' }] as never, { id: 'r', parentId: 'l', kind: 'part', category: null, name: 'r', costMinor: 250, markupMinor: 0, markupPct: 33, markupFrom: 'own' } as never, {}, [])
eq(JSON.stringify(s), JSON.stringify({ markupMinor: 83, rateE4: 33250 }), 'settle a part')
const amt = { id: 'a', parentId: null, kind: 'item', qty: 2, costMinor: 50000, markupMinor: 10000, discountPct: 0, discountMode: 'amount', discountMinor: 20000, gstPct: 9, status: 'Pending' }
eq(lineTotalMinor(amt as never), 100000, 'S$200 off 1,200')
eq(lineTotalMinor({ ...amt, qty: -2 } as never), -100000, 'omission keeps its sign')
eq(roundTotalMinor(4983807, 10, 'nearest'), 4984000, 'round nearest 10')
eq(roundTotalMinor(4983807, 10, 'down'), 4983000, 'round down 10')
eq(roundTotalMinor(4984000, 10, 'up'), 4984000, 'already on step')
const t = quoteTotals([{ ...amt, discountMinor: 0 }] as never, { additionalDiscountMode: 'pct', additionalDiscountValue: 0, gstEnabled: true, totalRoundStep: 10, totalRoundMode: 'nearest' })
eq(t.totalMinor, 131000, 'rounded 1,308 → 1,310'); eq(t.roundingMinor, 200, 'rounding +2.00')

/* card v1-contractor-per-category — a line's trade is its own, else its section's */
const rows = [{ id: 's', parentId: null, category: 'Carpentry' }, { id: 'l1', parentId: 's', category: null }, { id: 'l2', parentId: 's', category: 'Painting' }, { id: 'l3', parentId: null, category: null }]
eq(bucketTradeOf(rows, rows[1]!), 'Carpentry', 'a line takes its section\'s trade')
eq(bucketTradeOf(rows, rows[2]!), 'Painting', 'its own trade wins')
eq(bucketTradeOf(rows, rows[3]!), null, 'no trade')
eq(JSON.stringify(parseTradeVendors('{"Carpentry":"Woodcraft"," x ":""}')), '{"carpentry":"Woodcraft"}', 'the map reads keys in lower case, drops empties')
eq(tradeVendorsJson({}), null, 'an empty map stores nothing')
/* card c06 — the lock's words */
eq(keepsItsLines('Signed') && keepsItsLines('Confirmed') && !keepsItsLines('Sent to Client') && !keepsItsLines('Draft'), true, 'Confirmed and Signed keep their lines; With client edits')
eq(linesLockRule('Signed'), 'A signed quote keeps what the client signed', 'the signed rule (REG-3597\'s words)')
eq(linesLockRule('Confirmed'), 'A confirmed quote keeps what the client confirmed', 'the confirmed rule')
eq(linesLockLine('Signed', 'Ryan D’Souza'), 'Signed — these lines stay as Ryan signed them. To change a line, revise.', 'the Items lock line')
eq(textLockLine('Confirmed', 'Serena Koh', 'terms'), 'Confirmed — the terms stay as Serena confirmed them. To change them, revise.', 'the Terms lock line')
/* card c02-r197 */
eq(reminderWarning('Signed'), 'Set a reminder — a signed quote doesn’t close it for you', 'the signed reminder words')
eq(reminderWarning('Approved'), null, 'an Approved quote keeps the usual words')
if (bad) { console.log(`${bad} failed`); process.exit(1) }
