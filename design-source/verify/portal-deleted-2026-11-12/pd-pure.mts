// Round 6 · fix10, item 8 (2026-11-12 — Yash's rule, Vicky's go; REG-5442…5448) — the pure rules of a deleted project on its client's portal,
// checked without a server:
//  1  the sections a closed project keeps (Payments · Files · About) and leaves (Schedule · Updates · Choices · Designs · Floor plan · Messages · Issues)
//  2  the visitor's portal: a section stays while any of their homes keeps it
//  3  What needs you on a closed project: what belongs to a section it keeps
//  4  the documents and shared files that stay
//  5  the words: the home's one line and the refusal (a switched-off section's own)
//  6  the bell: a closed home rings its money rows only; a live home beside it keeps every row
//  7  (REG-5449 · REG-5450) a closed project's Signed agreement keeps opening (a direct project's too); anything not signed on a project in the trash —
//     a direct project's or a Won lead's — reads inactive; a Won lead deleted on its own as before
//  8  (REG-5450) a closed project keeps only decided documents: a confirmed or signed quote / variation order, a signed agreement
//  9  (REG-5452…5454, 2026-11-13 — Yash's rule, Vicky's "as per Yash") no shared file stays; a confirmed pick's selection receipt does, and its
//     page passes the gate; the studio's words for a deleted project
// Usage: npx tsx design-source/verify/portal-deleted-2026-11-12/pd-pure.mts
import { CLOSED_DOCUMENTS, CLOSED_FILE_KINDS, CLOSED_KEEPS, CLOSED_OFF_STATE, PORTAL_SECTIONS, closedAccessNote, closedKeepsPage, closedLine, closedNeedShown, closedReachWords, decidedDocument, homeHidden, keptWhenClosed, sectionClosed, sectionOfPath, visitorHidden, withholdSections, type SectionKey } from '../../../lib/portal/sections'
import { bellRows, closedKeepsRow, type BellFacts, type BellHome } from '../../../lib/portal/notifications-model'
import { linkState, signingLeadGone } from '../../../lib/contracts/policy'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i])
const LEAVES: SectionKey[] = ['schedule', 'updates', 'choices', 'designs', 'floor-plan', 'messages', 'issues']

console.log('1 · what a closed project keeps')
ok(same(CLOSED_KEEPS, ['money', 'files', 'about']), 'it keeps Payments, Files and About', CLOSED_KEEPS)
ok(same(homeHidden([], true), LEAVES), 'it leaves Schedule · Updates · Choices · Designs · Floor plan · Messages · Issues, in the portal’s order', homeHidden([], true))
ok(same(homeHidden(['money'], true), PORTAL_SECTIONS.map((s) => s.key).filter((k) => k !== 'files' && k !== 'about')), 'a section the studio switched off stays off on a closed project too (Money off: no Payments)')
ok(same(homeHidden(['schedule', 'about'], false), ['schedule', 'about']), 'a live home: only what the studio switched off')
ok(LEAVES.every((k) => !keptWhenClosed(k)) && CLOSED_KEEPS.every(keptWhenClosed), 'keptWhenClosed agrees with the list')

console.log('2 · the visitor’s portal: a section stays while any home keeps it')
ok(same(visitorHidden([], [true]), LEAVES), 'one closed home: its tabs go')
ok(same(visitorHidden([], [true, true]), LEAVES), 'every home closed: the same')
ok(same(visitorHidden([], [true, false]), []), 'a live home beside it: every tab stays (each page leaves the closed home out)')
ok(same(visitorHidden(['about'], [false]), ['about']), 'no closed home: the studio’s own switches, as before')
ok(same(visitorHidden(['about'], []), ['about']), 'no homes: as before')

console.log('3 · What needs you on a closed project')
for (const k of ['payment', 'invoice', 'file']) ok(closedNeedShown(k), `${k} stays`)
for (const k of ['stage', 'choice', 'renders', 'quote', 'contract', 'bundle', 'questions', 'floor_plan']) ok(!closedNeedShown(k), `${k} leaves`)

console.log('4 · the documents that stay')
ok(same(CLOSED_DOCUMENTS, ['quotes', 'agreements', 'variations', 'receipts', 'selections']), 'Documents: quotes, the contract, variation orders, payment receipts, selection receipts (REG-5452)', CLOSED_DOCUMENTS)
ok(same(CLOSED_FILE_KINDS, []), 'files shown: none stays — every file the studio shared leaves (REG-5452, Yash’s rule)', CLOSED_FILE_KINDS)
{
  const f = {
    files: [{ id: 'f', name: 'x', kind: 'pdf', thumb: null, shownAt: 1, href: null }], designs: [{ token: 't', designId: 'd', rooms: 1, createdAt: 1, expiresAt: 2, views: 0 }],
    choices: [{ id: 'c', projectId: 'p', title: 'Tiles', options: 2, neededBy: null, sharedAt: 1, status: 'shared' as const, chosenAt: null }],
    schedule: { projectId: 'p', hasMilestones: true, summary: null, toConfirm: [], concerns: 0 }, updates: null,
  }
  const w = withholdSections(f as never, homeHidden([], true)) as typeof f
  ok(w.files.length === 1 && !w.designs.length && !w.choices.length, 'withholdSections on a closed home: Files kept (filtered to documents on the server), Designs and Choices gone')
}

console.log('5 · the words')
ok(closedLine('Demo Studio') === 'Demo Studio closed this project. Your invoices, payments and documents stay here.', 'Home’s one line', closedLine('Demo Studio'))
ok(sectionClosed('messages', 'Demo Studio') === 'Messages isn’t open on Demo Studio’s portal', 'a closed project’s message is refused in a switched-off section’s words')
ok(sectionClosed('issues', 'Demo Studio') === 'Issues isn’t open on Demo Studio’s portal' && sectionClosed('choices', 'Demo Studio') === 'Choices isn’t open on Demo Studio’s portal', '…an issue, a pick')

console.log('6 · the bell')
{
  const now = Date.UTC(2026, 10, 12, 4)
  const day = 86_400_000
  const home = (id: string, closed: boolean): BellHome => ({
    homeId: id, leadId: `l-${id}`, place: id === 'a' ? 'Bedok North' : 'Sengkang',
    shares: [{ id: `s-${id}`, at: now - 5 * day, first: true, changes: 0, note: null }],
    updates: [{ id: `u-${id}`, title: 'Tiling done', at: now - 4 * day, author: 'Dane' }],
    stages: [], choices: [{ id: `c-${id}`, title: 'Tiles', options: 2, neededBy: null, sharedAt: now - 3 * day }],
    invoices: [{ id: `i-${id}`, number: 'INV-1', stage: 'Deposit', amountMinor: 555000, sentAt: now - 6 * day, dueAt: now + 2 * day, state: 'sent', payments: [{ id: `p-${id}`, amountMinor: 100000, at: now - day, state: 'confirmed', reason: null }], owedMinor: 455000 }],
    documents: [{ id: `q-${id}`, kind: 'quote', number: 'OM-1', title: 'Renovation', amountMinor: 1850000, at: now - 9 * day, href: '/confirm/x', previewHref: '/quotes/x/preview', done: false, outcome: null }],
    files: [{ id: `f-${id}`, name: 'Plan.pdf', at: now - 2 * day, href: '/my/s/file/f', opened: false }],
    ...(closed ? { closed: true } : {}),
  })
  const f: BellFacts = { slug: 's', studio: 'Demo Studio', now, homes: [home('a', true), home('b', false)] }
  const rows = bellRows(f, [], new Set())
  const a = rows.filter((r) => r.body.endsWith('· Bedok North')), b = rows.filter((r) => r.body.endsWith('· Sengkang'))
  ok(a.length > 0 && a.every((r) => r.section === 'money'), 'the closed home rings its money rows only', a.map((r) => r.kind))
  ok(['invoice_sent', 'invoice_due', 'payment_confirmed'].every((k) => a.some((r) => r.kind === k)), '…its invoice sent, due soon and a payment confirmed', a.map((r) => r.kind))
  ok(['schedule_shared', 'update_published', 'choice_to_make', 'quote_shared', 'file_shown'].every((k) => b.some((r) => r.kind === k)), 'the live home beside it keeps every row', b.map((r) => r.kind))
  ok(closedKeepsRow({ section: 'money' }) && !closedKeepsRow({ section: null }) && !closedKeepsRow({ section: 'files' }), 'closedKeepsRow: money only')
  const one = bellRows({ ...f, homes: [home('b', false)] }, [], new Set())
  ok(one.length === b.length, 'a home that isn’t closed reads as before')
}

console.log('7 · a closed project’s signing links (REG-5449 · REG-5450)')
{
  const c = (status: string) => ({ status, archivedAt: null, deletedAt: null, signExpiresAt: null })
  const DIRECT_CLOSED = { leadDeleted: true, direct: true, projectClosed: true }   // a direct project in the trash (its record went with it)
  const WON_CLOSED = { leadDeleted: false, direct: false, projectClosed: true }   // a Won lead's project in the trash (the lead stays)
  const WON_DELETED = { leadDeleted: true, direct: false, projectClosed: false }   // a Won lead deleted on its own
  const LIVE = { leadDeleted: false, direct: false, projectClosed: false }
  const state = (status: string, t: typeof LIVE) => linkState(c(status), signingLeadGone(status, t))
  ok(state('Signed', DIRECT_CLOSED) === 'signed', 'a direct project in the trash: its Signed agreement opens (signed)')
  ok(state('Signed', WON_CLOSED) === 'signed', 'a Won lead’s project in the trash: its Signed agreement opens (signed)')
  ok(state('Sent to Client', DIRECT_CLOSED) === 'inactive' && state('Draft', DIRECT_CLOSED) === 'inactive', 'a direct project in the trash: out for signature or a Draft — inactive')
  ok(state('Sent to Client', WON_CLOSED) === 'inactive', 'a Won lead’s project in the trash: out for signature — inactive (the review’s P-2)')
  ok(state('Signed', WON_DELETED) === 'inactive' && state('Sent to Client', WON_DELETED) === 'inactive', 'a Won lead deleted on its own: inactive, as before')
  ok(state('Signed', LIVE) === 'signed' && state('Sent to Client', LIVE) === 'open', 'a live lead reads as before')
  ok(linkState({ ...c('Signed'), archivedAt: new Date(0) }, signingLeadGone('Signed', DIRECT_CLOSED)) === 'inactive', 'an archived contract stays inactive whatever its lead')
}

console.log('8 · a closed project keeps only decided documents (REG-5450)')
ok(decidedDocument('quote', 'Confirmed') && decidedDocument('quote', 'Signed'), 'a confirmed or signed quote stays')
ok(decidedDocument('variation', 'Confirmed') && decidedDocument('variation', 'Signed'), 'an approved variation order stays')
ok(decidedDocument('agreement', 'Signed'), 'a signed agreement stays')
ok(!decidedDocument('quote', 'Sent to Client') && !decidedDocument('quote', 'Approved') && !decidedDocument('variation', 'Sent to Client'), 'a quote or a variation order still waiting on the client leaves')
ok(!decidedDocument('agreement', 'Sent to Client') && !decidedDocument('agreement', 'Confirmed'), 'an agreement out for signature leaves')

console.log('9 · Yash’s rule: no shared file, a confirmed pick’s receipt, the studio’s words (REG-5452…5454)')
ok(decidedDocument('selection', 'chosen'), 'a confirmed pick (chosen) stays')
ok(!decidedDocument('selection', 'declined') && !decidedDocument('selection', 'shared') && !decidedDocument('selection', 'draft'), 'a no, a choice still waiting, a draft leave')
ok(!decidedDocument('quote', 'chosen') && !decidedDocument('selection', 'Signed') && !decidedDocument('selection', 'Confirmed'), 'each kind reads its own words')
ok(closedKeepsPage('choices/receipt/abc') && closedKeepsPage('/choices/receipt/abc?from=files') && sectionOfPath('choices/receipt/abc') === 'choices', 'a pick’s receipt page is one of its documents (its section is still Choices)')
ok(!closedKeepsPage('choices') && !closedKeepsPage('choices?open=x') && !closedKeepsPage('choices/receipt/') && !closedKeepsPage('files') && !closedKeepsPage('money/receipt/x'), 'Choices itself and every other page are not')
ok(closedAccessNote('Aisha') === 'The project is in Deleted projects — Aisha sees only its payments and documents until it’s restored.', 'the Client access panel’s note', closedAccessNote('Aisha'))
ok(CLOSED_OFF_STATE === 'Off while the project is deleted', 'the line of what it leaves')
ok(`Shown to Aisha${closedReachWords('Aisha')}` === 'Shown to Aisha — the project is deleted, so Aisha sees only its payments and documents', 'the Files eye’s line', closedReachWords('Aisha'))

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
