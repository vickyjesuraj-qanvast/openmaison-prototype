// UAT round 2026-11-01, QS2 — the pure rules, checked without a server: rows 514 · 515 (closed links), 551 (personal items).
// Usage: npx tsx design-source/verify/uat-655/uq-qs2-pure.mts
import { closureOf, confirmClosureOf, lastSentOf, closedLinkWords, type QuoteDecision } from '../../../lib/quotes/confirm'
import { itemChangeBlock, itemPickable, itemVisible, newItemStatus, PERSONAL_RULE, BOOK_RULE } from '../../../lib/company/price-book-rules'

let pass = 0, fail = 0
const ok = (c: boolean, name: string) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const H = 3_600_000
const A: QuoteDecision = { quoteId: 'a', number: 'OM-1', at: 10 * H, word: 'confirmed' }
const B = { id: 'b', kind: 'quote', status: 'Sent to Client', clientSentAt: 5 * H, linkSentAt: null as number | null }

/* 514 · 515 */
ok(closureOf(B, []) === null, '514 · nothing decided — open')
ok(closureOf(B, [A])?.number === 'OM-1', '514 · another quote confirmed after B went out — B is closed, by OM-1')
ok(closureOf({ ...B, id: 'a' }, [A]) === null, '514 · a quote is never closed by its own decision (its revisions are that quote)')
ok(closureOf({ ...B, linkSentAt: 11 * H }, [A]) === null, '515 · sent again after the decision — open')
ok(closureOf({ ...B, linkSentAt: 11 * H }, [A, { ...A, at: 12 * H, word: 'signed' }])?.word === 'signed', '515 · …and closed again by a later signature')
ok(closureOf({ ...B, kind: 'variation' }, [A]) === null, '514 · a variation order never closes')
ok(closureOf({ ...B, clientSentAt: null }, [A]) === null, '514 · a quote that never went out has no link to close')
ok(confirmClosureOf({ ...B, status: 'Confirmed' }, [{ ...A, at: 20 * H }]) === null, '514 · a decided quote keeps its own page (the client’s record)')
ok(closureOf({ ...B, status: 'Confirmed' }, [{ ...A, at: 20 * H }]) !== null, '514 · …while an agreement naming it closes (one choice signed per lead)')
ok(lastSentOf({ clientSentAt: 5 * H, linkSentAt: 7 * H }) === 7 * H && lastSentOf({ clientSentAt: 5 * H }) === 5 * H, '515 · the last send is the later of the first and the latest')
ok(/already been confirmed/.test(closedLinkWords(A, 'Studio').body) && closedLinkWords(A, 'Studio').title === 'This link has been closed', '514 · the client’s notice names what happened, plainly')

/* 551 */
const sarah = { id: 'sarah', role: 'Designer' }, dane = { id: 'dane', role: 'Owner' }, michelle = { id: 'michelle', role: 'Designer' }
const mine = { status: 'personal', createdBy: 'sarah' }
ok(itemVisible(sarah, mine) && itemPickable(sarah, mine) && itemChangeBlock(sarah, mine) === null, '551 · its maker sees, picks and changes a personal item')
ok(!itemVisible(dane, mine) && !itemPickable(dane, mine) && itemChangeBlock(dane, mine) === PERSONAL_RULE, '551 · an Owner neither sees, picks nor changes it')
ok(!itemVisible(michelle, mine) && !itemPickable(michelle, mine), '551 · nor another Designer')
ok(newItemStatus(sarah, true) === 'personal' && newItemStatus(dane, true) === 'personal' && newItemStatus(sarah) === 'proposed' && newItemStatus(dane) === 'live', '551 · kept for oneself when asked; the studio’s book as before')
ok(itemChangeBlock(sarah, { status: 'live', createdBy: 'sarah' }) === BOOK_RULE, '551 · the shared book stays the Owners’ and Admins’ to change')

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
