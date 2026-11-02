// UAT round 2026-11-01, wave A · R7 — the pure rules of item 7 (rows 618 · 651, Urban Home's Q-B5), checked without a server: who approves a
// quote (lib/quotes/approval-route.ts) and the checks at Send (lib/quotes/send-checks.ts).
// Usage: npx tsx design-source/verify/uat-655/uq-r7-pure.mts
import { approvalRoute, approvedAlone, approverIdOf, choiceBlock, defaultChoice, mayApprove, PICK_RULE, SELF_RULE, studioApproverNames, waitsOn } from '../../../lib/quotes/approval-route'
import { markupDefaultFor, sendChecks, type CheckLine } from '../../../lib/quotes/send-checks'
import { parseQuoteRules, DEFAULT_MARGIN_FLOOR_PCT } from '../../../lib/settings/types'
import { permissionRows } from '../../../lib/settings/permissions'

let pass = 0, fail = 0
const ok = (c: boolean, name: string) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }

const team = [
  { id: 'dane', name: 'Dane', role: 'Owner', isActive: true }, { id: 'huimin', name: 'Hui Min', role: 'Admin', isActive: true },
  { id: 'sarah', name: 'Sarah', role: 'Designer', isActive: true }, { id: 'alex', name: 'Alex', role: 'Designer', isActive: true },
  { id: 'michelle', name: 'Michelle', role: 'Designer', isActive: true }, { id: 'james', name: 'James', role: 'Manager', isActive: false },
  { id: 'priya', name: 'Priya Tan', role: 'Accounting', isActive: true }, { id: 'nurul', name: 'Nurul Huda', role: 'Marketing', isActive: true },
]

/* — who approves (618 · 651 · his answer d) — */
ok(approvalRoute({ mode: 'studio', senderId: 'sarah', leadMemberIds: ['sarah', 'alex'], members: team }).kind === 'studio', 'studio rule — today’s: the Owners, Admins and backup approver')
const two = approvalRoute({ mode: 'lead', senderId: 'sarah', leadMemberIds: ['sarah', 'alex'], members: team })
ok(two.kind === 'one' && two.member.id === 'alex' && two.senderOnLead, '651 · two on the lead — the other one approves, automatically')
const three = approvalRoute({ mode: 'lead', senderId: 'sarah', leadMemberIds: ['sarah', 'alex', 'michelle'], members: team })
ok(three.kind === 'pick' && three.members.map((m) => m.id).join() === 'alex,michelle', '651 · three or more — the sender picks among the others')
const alone = approvalRoute({ mode: 'lead', senderId: 'sarah', leadMemberIds: ['sarah'], members: team })
ok(alone.kind === 'alone' && alone.senderOnLead, '618 · alone — the red warning, approve it yourself or send it on')
ok(approvalRoute({ mode: 'lead', senderId: 'sarah', leadMemberIds: ['sarah', 'james', 'priya', 'nurul'], members: team }).kind === 'alone', 'a deactivated member, Accounting and Marketing are never "on the lead" to approve')
ok(choiceBlock(three, { to: 'self' }) === SELF_RULE && choiceBlock(alone, { to: 'self' }) === null, 'approving it yourself is only for a sender alone on the lead')
ok(choiceBlock(two, { to: 'studio' }) === null && choiceBlock(three, { to: 'studio' }) === null, '"Send to an Owner or Admin instead" is always a choice')
ok(choiceBlock(two, { to: 'member', memberId: 'michelle' }) !== null, 'a member the route doesn’t offer is refused')
ok(defaultChoice(two).to === 'member' && defaultChoice(three).to === 'studio' && defaultChoice(alone).to === 'studio', 'no dialog (a status menu): the one other member, else the approvers — never a pick made for them, never a self-approval')
ok(PICK_RULE.startsWith('Pick who approves it'), 'three or more with no pick says so')
ok(approverIdOf({ to: 'self' }, 'sarah') === 'sarah' && approverIdOf({ to: 'studio' }, 'sarah') === null, 'the record: alone = the sender’s own id, the approvers = none')

/* — may approve / waits on (the bar, the lists, the Dashboard) — */
const sent = { status: 'Sent for Approval', approverId: 'alex', submittedBy: 'sarah' }
ok(mayApprove({ id: 'alex', approver: false }, sent), 'the member it was sent to approves it')
ok(mayApprove({ id: 'dane', approver: true }, sent), 'his answer d — Owners and Admins can still approve any quote')
ok(!mayApprove({ id: 'michelle', approver: false }, sent), 'another Designer may not')
ok(!mayApprove({ id: 'alex', approver: false }, { ...sent, status: 'Draft' }), 'named on an earlier round gives nothing once it is back to Draft')
ok(waitsOn({ id: 'alex', approver: false }, sent) && !waitsOn({ id: 'dane', approver: true }, sent), 'a quote sent to Alex waits on Alex — not counted as the Owner’s to do')
ok(waitsOn({ id: 'dane', approver: true }, { ...sent, approverId: null }) && !waitsOn({ id: 'alex', approver: false }, { ...sent, approverId: null }), 'one sent to the approvers waits on them, as always')
ok(approvedAlone({ status: 'Approved', approverId: 'sarah', submittedBy: 'sarah', approvedBy: 'sarah' }) && !approvedAlone({ status: 'Approved', approverId: 'alex', submittedBy: 'sarah', approvedBy: 'alex' }), 'a self-approval alone is on the record as such')
ok(studioApproverNames(team, null) === 'Dane or Hui Min' && studioApproverNames(team, 'michelle') === 'Dane, Hui Min or Michelle', 'the approvers by name — "Dane or Hui Min", the backup last')

/* — the setting — */
const r = parseQuoteRules({})
ok(r.approver === 'studio' && r.marginFloorPct === DEFAULT_MARGIN_FLOOR_PCT && DEFAULT_MARGIN_FLOOR_PCT === 15, 'unset: Owners and Admins approve, and the floor is 15%')
ok(parseQuoteRules({ approver: 'lead', marginFloorPct: 22.55 }).marginFloorPct === 22.6 && parseQuoteRules({ marginFloorPct: 200 }).marginFloorPct === 15, 'the floor keeps one decimal, 0–90')
const rowOf = (approver: 'studio' | 'lead') => permissionRows({ visibility: 'everyone', quoteApproval: 'required', templateApproval: 'required', paymentLock: false, quoteApprover: approver }).find((x) => x.key === 'approve')!
ok(rowOf('lead').reach.Designer === 'peer' && rowOf('lead').reach.Owner === 'yes' && rowOf('studio').reach.Designer === 'backup', 'Who may do what › Approve a quote reads the choice (Owners and Admins: Yes · a Designer: “When sent to them”, else “If the backup approver”)')

/* — the checks (Q-B5) — */
let n = 0
const L = (o: Partial<CheckLine>): CheckLine => ({ id: `l${++n}`, parentId: null, kind: 'item', status: 'Pending', qty: 1, costMinor: 10000, markupMinor: 3000, discountPct: 0, gstPct: 9, name: `Line ${n}`, ...o })
const sec = L({ kind: 'group', name: 'Carpentry', costMinor: 0, markupMinor: 0 })
const oneLine = L({ kind: 'group', name: 'Lump sum works', printOneLine: true, costMinor: 0, markupMinor: 0 })
const after = L({ kind: 'group', name: 'Later works', pricedAfter: true, costMinor: 0, markupMinor: 0 })
const word = L({ kind: 'group', name: 'Included', printAs: 'inclusive', costMinor: 0, markupMinor: 0 })
const lines: CheckLine[] = [
  sec,
  L({ parentId: sec.id, name: 'Haulage', costMinor: 0, markupMinor: 0 }),                 // no price
  L({ parentId: sec.id, name: 'FOC kitchen sink', costMinor: 0, markupMinor: 0, printAs: 'foc' }),   // a word — never empty
  L({ parentId: sec.id, name: 'Glass screen', costMinor: 65000, markupMinor: 0 }),        // at cost
  L({ parentId: sec.id, name: 'Vanity', costMinor: 110000, markupMinor: 11800 }),         // 9.7 %
  L({ parentId: sec.id, name: 'Backsplash', costMinor: 7500, markupMinor: 1000 }),        // 11.8 %
  L({ parentId: sec.id, name: 'Wardrobe', costMinor: 26000, markupMinor: 8000 }),         // 23.5 %
  L({ parentId: sec.id, name: 'Optional mirror', costMinor: 0, markupMinor: 0, optional: true }),   // optional — still a price to fill
  oneLine, L({ parentId: oneLine.id, name: 'Inside a one-line section', costMinor: 0, markupMinor: 0 }),
  after, L({ parentId: after.id, name: 'Priced after the contract', costMinor: 0, markupMinor: 0 }),
  word, L({ parentId: word.id, name: 'Under an Inclusive section', costMinor: 0, markupMinor: 0 }),
  L({ name: 'Declined', costMinor: 0, markupMinor: 0, status: 'Declined' }),
  L({ name: 'Struck in a revision', costMinor: 0, markupMinor: 0, change: 'removed' }),
]
const pricing = { additionalDiscountMode: 'pct', additionalDiscountValue: 0, gstEnabled: true, discounts: [] }
const c = sendChecks(lines, { costs: true, floorPct: 15, pricing })
const by = (k: string) => c.checks.find((x) => x.key === k)
const names = (k: string) => (by(k)?.ids ?? []).map((id) => lines.find((l) => l.id === id)!.name)
ok(names('no-price').join() === 'Haulage,Optional mirror', 'no price: anywhere (an optional line too) — never a word, a one-line section, work priced after the contract, a section’s word, a declined or struck line (Q-B5’s lump-sum fault)')
ok(names('at-cost').join() === 'Glass screen' && /cost S\$650\.00 = price S\$650\.00/.test(by('at-cost')!.detail), 'CP = SP: a line sold at exactly its cost, its figures said')
ok(names('under-floor').join() === 'Vanity,Backsplash' && /The lowest: Vanity, cost S\$1,100\.00 · price S\$1,218\.00 · margin 9\.7%/.test(by('under-floor')!.detail), 'under the floor: the lowest first and named — the at-cost line is not counted twice')
ok(by('margin')?.title.startsWith('Overall margin') === true, 'the overall margin, against the floor')
ok(!by('markup'), '"markups changed" waits for item 6b’s trade defaults — not shown while there are none')
const tradeLine = L({ category: 'Carpentry', costMinor: 30000, markupMinor: 12000 })
ok(markupDefaultFor([tradeLine], tradeLine, { carpentry: 33 })?.pct === 33 && sendChecks([tradeLine], { costs: true, floorPct: 15, tradeMarkups: { carpentry: 33 } }).checks.some((x) => x.key === 'markup' && /40% \(Carpentry 33%\)/.test(x.detail)), '…and the hook R6 fills: a markup off its trade’s default is named with both')
const blind = sendChecks(lines, { costs: false, floorPct: 15, pricing })
ok(blind.checks.map((x) => x.key).join() === 'no-price', 'cost sight: a member who doesn’t see costs gets the price check only')
ok(c.toLook === c.checks.filter((x) => x.tone !== 'ok').length && c.toLook >= 3, 'the count to look at is every check but a ✓')
ok(sendChecks([L({ costMinor: 10000, markupMinor: 3000 })], { costs: true, floorPct: 15, pricing }).checks.every((x) => x.tone === 'ok'), 'a quote with nothing to look at says so — ✓ every line priced, ✓ the margin above the floor')

console.log(`\nR7 pure: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
