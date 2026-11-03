// UAT round 4 (2026-11-02) · PJ — the pure rules of rows 408 · 468 · 583 · 559, checked without a server: By site's summary of a site's crew rows
// (lib/projects/contractors-model.ts), what the studio's record answers (lib/compliance/studio-proof.ts) and what an approved variation order
// does to the work the schedule plans (lib/projects/schedule-variations.ts, lib/projects/schedule-ai.ts).
// Usage: npx tsx design-source/verify/uat-655/ur-pj-pure.mts
import { checkedWords, crewStateWords, remarksLine, siteCrewSummary, type CrewJob } from '../../../lib/projects/contractors-model'
import { ACRA_ID, evidenceOf, itemsProvenBy, provenOnly, recordCountLine, studioAnswers, withEvidence, withStudioAnswers, STUDIO_PROOF } from '../../../lib/compliance/studio-proof'
import { itemsFor } from '../../../lib/compliance/model'
import { changesWork, contractWork, milestoneForStage, orderWork, stageOfTitle, takesOut, voMilestoneTitle, type VoOrder } from '../../../lib/projects/schedule-variations'
import { daysForLines, draftTimeline } from '../../../lib/projects/schedule-ai'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

console.log('— 408 · By site’s summary of a site’s crew rows')
const job = (id: string, vendorName: string, state: CrewJob['state'], o: Partial<CrewJob> = {}): CrewJob => ({
  id, projectId: 'p1', vendorId: id, vendorName, trade: 'Carpentry', milestoneId: null, ownStart: null, ownEnd: null, status: state, note: null,
  checkedBy: null, checkedByName: null, checkedAt: null, updatedAt: null, start: null, end: null, state, milestone: null, site: null, late: false, ...o })
const sum = siteCrewSummary([
  job('a', 'Woodcraft Carpentry Pte Ltd', 'on_site', { note: 'Kitchen measured again', updatedAt: 2_000 }),
  job('b', 'Bright Spark Electrical', 'done', { checkedAt: Date.UTC(2026, 9, 12), checkedByName: 'Hui Min', note: 'Extra points in the study', updatedAt: 5_000 }),
  job('c', 'AquaFlow Plumbing Works', 'planned'),
])
ok(sum.qty === 3 && sum.checked === 1, 'Qty counts every crew row the site’s cells show (a done one too); Leader checked counts the signed-off ones')
ok(checkedWords(sum) === '1 of 3', 'Leader checked reads “1 of 3”')
ok(crewStateWords(sum) === '1 on site · 1 booked · 1 done', 'the Qty tooltip says the states', crewStateWords(sum))
ok(sum.remarks[0]!.text === 'Extra points in the study' && remarksLine(sum).startsWith('Bright Spark Electrical: Extra points'), 'Remarks: the newest note first, each named by its contractor', remarksLine(sum))
ok(remarksLine({ remarks: [{ who: 'X', text: 'y'.repeat(400), at: 1 }] }).length <= 240, 'the tooltip’s line is held to a length a bubble reads')
ok(siteCrewSummary([]).qty === 0, 'a site with nobody on it has nothing to sum (the cell reads --)')

console.log('— 468 · a registration on record answers the project items it proves')
ok(STUDIO_PROOF.CASETRUST_ACCREDITATION === 'CASETRUST_RENOVATION' && STUDIO_PROOF.BIZSAFE_CERTIFICATION === 'BIZSAFE_ENTERPRISE' && STUDIO_PROOF.HDB_DRC_CONTRACTOR === 'HDB_DRC', 'CaseTrust, bizSAFE and HDB’s DRC answer their project items')
ok(itemsProvenBy('ACRA_BIZFILE').length === 0 && itemsProvenBy('BCA_CONTRACTORS').length === 0, 'ACRA and the BCA check answer no project item (no item is about them)')
ok(Object.keys(STUDIO_PROOF).every((i) => ['hdb', 'condo', 'landed'].some((k) => itemsFor(k as 'hdb').some((x) => x.id === i))), 'every proven item is on a real checklist')
const states = { CASETRUST_RENOVATION: { done: true, by: 'dane', at: 100, byName: 'Dane' }, HDB_DRC: { done: false, by: 'dane', at: 50, byName: 'Dane' } }
const proven = studioAnswers(states)
ok(proven.CASETRUST_ACCREDITATION?.state === 'done' && proven.CASETRUST_ACCREDITATION.studio?.short === 'CaseTrust' && proven.CASETRUST_ACCREDITATION.by === 'Dane' && !proven.HDB_DRC_CONTRACTOR, 'done on record → Done, with who and when; taken off → nothing')
const merged = withStudioAnswers({ CASETRUST_ACCREDITATION: { state: 'not_needed', by: 'Michelle', at: 9 }, ENGAGE_LEW: { state: 'done', by: 'Michelle', at: 9 } }, proven)
ok(merged.CASETRUST_ACCREDITATION?.state === 'done' && merged.ENGAGE_LEW?.state === 'done', 'the record wins over the team’s Not needed; the team’s own answers stay')
ok(withStudioAnswers({ CASETRUST_ACCREDITATION: { state: 'not_needed', by: 'Michelle', at: 9 } }, {}).CASETRUST_ACCREDITATION?.state === 'not_needed', 'with the record taken off, the team’s answer comes back (never written over)')

console.log('— 583 · ACRA reads done while a UEN is on Company › Profile')
ok(evidenceOf({ uens: ['', null, '201234567M'] })[ACRA_ID] === 'UEN on record' && !evidenceOf({ uens: ['', '  '] })[ACRA_ID], 'a UEN on record proves ACRA; blanks don’t')
const ev = withEvidence({ HDB_DRC: { done: true, by: 'dane', at: 5, byName: 'Dane' } }, evidenceOf({ uens: ['X'] }), 77)
ok(ev.ACRA_BIZFILE?.done === true && ev.ACRA_BIZFILE.evidence === 'UEN on record' && provenOnly(ev.ACRA_BIZFILE) && !provenOnly(ev.HDB_DRC), 'evidence reads done, says why, and Profile’s switch can’t take it off')
ok(withEvidence({ ACRA_BIZFILE: { done: true, by: 'dane', at: 5, byName: 'Dane' } }, evidenceOf({ uens: ['X'] }), 77).ACRA_BIZFILE?.evidence === undefined, 'a member’s own record of it reads as recorded')
ok(!studioAnswers(ev).CASETRUST_ACCREDITATION && Object.keys(studioAnswers({ ACRA_BIZFILE: ev.ACRA_BIZFILE! })).length === 0, 'evidence never answers a project item')
ok(recordCountLine(0) === '' && /One is done on every project/.test(recordCountLine(1)) && /2 are done/.test(recordCountLine(2)), 'the rules’ line says how many the record answers')

console.log('— 559 · an approved order’s work')
const vo: VoOrder = { id: 'v1', number: 'VO-1', title: 'Feature wall and power points', days: 3, lines: [
  { id: 'l1', name: 'Living room feature wall — fluted panel', trade: 'Carpentry', section: 'Carpentry', qty: 1, unitMinor: 280000, omitsId: null },
  { id: 'l2', name: 'Additional 13A power point', trade: 'Electrical', section: 'Electrical', qty: 4, unitMinor: 13000, omitsId: null },
  { id: 'l3', name: 'Ceiling fan point, Bedroom 3 — omitted', trade: 'Electrical', section: 'Electrical', qty: -1, unitMinor: 15000, omitsId: null },
] }
ok(takesOut(vo.lines[2]!) && !takesOut(vo.lines[0]!) && takesOut({ omitsId: 'x', qty: 1, unitMinor: 100 }), 'a line below zero, or one that omits a signed line, takes work out')
const w = orderWork(vo)
ok(w.added.length === 2 && w.omitted.length === 1 && w.stage === 'carpentry' && w.lessStage === 'services', 'it adds 2 lines — mostly carpentry, by amount — and takes 1 electrical line out', w)
ok(w.own && w.days === 3 && w.less >= 1 && changesWork(w), 'its own days (3) win over the estimate; what it takes out is worth at least a day')
const noDays = orderWork({ ...vo, days: null })
ok(!noDays.own && noDays.days === daysForLines(noDays.added) && noDays.days >= 1, 'with no days of its own, the lines’ estimate (Maison AI’s sizes)')
const signed = [
  { id: 's1', trade: 'Electrical', name: 'Ceiling fan point, Bedroom 3', section: null }, { id: 's2', trade: 'Electrical', name: 'Power point, living', section: null },
  { id: 's3', trade: 'Painting', name: 'Paint whole house', section: null }, { id: 's4', trade: 'Hacking', name: 'Hack kitchen wall', section: null },
]
const work = contractWork(signed, [vo])
ok(!work.some((l) => l.name === 'Ceiling fan point, Bedroom 3') && work.some((l) => l.name === 'Power point, living'), 'the omitted line leaves — the signed line whose name reads most like it', work.map((l) => l.name))
ok(work.filter((l) => l.from === 'VO-1').length === 2, 'its added lines join, marked with the order')
ok(contractWork([{ id: 'h', trade: 'Hacking', name: 'Hack wall', section: null }], [{ ...vo, lines: [{ id: 'o', name: 'x', trade: 'Hacking', section: null, qty: 1, unitMinor: -5, omitsId: 'h' }] }]).length === 0, 'a line that omits a signed line by id takes that one')
const plan = draftTimeline({ lines: work, rooms: [], propertyType: 'Executive Condo', projectType: null, quoteNumber: 'OM-10004', variations: ['VO-1'] }, 20_000)
ok(/with VO-1/.test(plan.read) && plan.drafts.some((d) => d.key === 'carpentry' && /from VO-1/.test(d.why)), 'Maison AI’s draft reads the order: “with VO-1”, and its stage says “1 from VO-1”', plan.read)
const hackOnly = draftTimeline({ lines: contractWork(signed.filter((l) => l.trade === 'Hacking').concat(signed.filter((l) => l.trade === 'Painting')), [{ ...vo, lines: [{ id: 'o', name: 'x', trade: 'Hacking', section: null, qty: 1, unitMinor: -5, omitsId: 's4' }] }]), rooms: [], propertyType: null, projectType: null, quoteNumber: 'Q' }, 20_000)
ok(!hackOnly.drafts.some((d) => d.key === 'hacking') && hackOnly.drafts.some((d) => d.key === 'painting'), 'a stage whose lines are all omitted drops out of the draft')
const list = [{ id: 'm1', title: 'Hacking & demolition', status: 'done' }, { id: 'm2', title: 'Electrical & plumbing', status: 'blocked' }, { id: 'm3', title: 'Carpentry fabrication', status: 'in_progress' }, { id: 'm4', title: 'Cleaning & touch-up', status: 'not_started' }]
ok(stageOfTitle('Carpentry fabrication') === 'carpentry' && stageOfTitle('Masonry & tiling') === 'masonry' && stageOfTitle('Handover & defect check') === null, 'a milestone’s name reads as its stage')
ok(milestoneForStage(list, 'carpentry')?.id === 'm3' && milestoneForStage(list, 'services')?.id === 'm2' && milestoneForStage(list, null) === null, 'the work goes after its stage’s milestone')
ok(voMilestoneTitle('VO-1', 'Feature wall and power points') === 'VO-1 · Feature wall and power points' && voMilestoneTitle('VO-2', 'x'.repeat(200)).length <= 80, 'the milestone is named “VO-1 · {its title}”, held to a milestone’s length')

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
