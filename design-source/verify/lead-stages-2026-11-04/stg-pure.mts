// Lead stages 2026-11-04 — the pure rules (lib/leads/journey.ts · stage-policy.ts · stage-data.ts), no server.
// Run: npx tsx --tsconfig tsconfig.json design-source/verify/lead-stages-2026-11-04/stg-pure.mts
import { STAGES } from '../../../lib/leads/enums'
import {
  installLeadStages, journeyOf, milestoneOf, parseLeadStages, placeAfter, placeOf, placesFor, resumeOn, stageNameRefusal, type StudioStage,
} from '../../../lib/leads/journey'
import { blockedReason, convertBlock, isCompletedFor, journeyIdx, moveRefusal, nextStageOf, roleStageBlock, stageIntent } from '../../../lib/leads/stage-policy'
import { emptyWizardData, mergeStageData, recordedStages, stageRefusal, validateStage } from '../../../lib/leads/stage-data'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more = '') => { if (c) { pass++; console.log('PASS', name) } else { fail++; console.log('FAIL', name, more) } }
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const lead = (stage: string, resumeStage: string | null = null, members = 1) => ({ stage, resumeStage, assignees: Array.from({ length: members }, (_, i) => ({ id: `m${i}` })) as never, project: null })

/* ── no studio stage: every rule as it was ── */
installLeadStages([])
ok(journeyOf() === STAGES, 'no studio stage: the journey IS STAGES')
ok(blockedReason(lead('Contacted'), 'Quote Sent', 'linear') === 'Complete Met first', 'no studio stage: "Complete Met first"')
ok(eq(stageIntent(lead('Contacted'), 'Met', 'linear'), { kind: 'wizard', stage: 'Met' }), 'no studio stage: the next stage opens its step')
ok(nextStageOf(lead('Met')) === 'Quote Sent', 'no studio stage: Met → Quote Sent')
ok(convertBlock(lead('Contacted'), 'linear') === 'Complete Met and Quote Sent first', 'no studio stage: Convert names the path')
ok(roleStageBlock('Marketing', 'Met') === null && !!roleStageBlock('Marketing', 'Quote Sent'), 'no studio stage: Marketing as before')

/* ── two studio stages ── */
const custom: StudioStage[] = parseLeadStages({ custom: [
  { id: 's1', name: 'Site measured', after: 'Contacted' },
  { id: 's2', name: 'Design review', after: 'Quote Sent' },
  { id: 's3', name: 'Old stage', after: 'New', removedAt: '2026-11-01T00:00:00.000Z' },
  { id: 'bad', name: 'Won', after: 'New' }, { id: 'bad2', name: 'After won', after: 'Won' },
] }).custom
ok(custom.length === 3, 'the parser keeps the good entries only (a name of the seven, an anchor of Won refused)')
installLeadStages(custom)
ok(eq(journeyOf(), ['New', 'Contacted', 'Site measured', 'Met', 'Quote Sent', 'Design review', 'Won']), 'the journey: own stages in place, a removed one out')
ok(milestoneOf('Site measured') === 'Contacted' && milestoneOf('Design review') === 'Quote Sent' && milestoneOf('Old stage') === 'New' && milestoneOf('Met') === 'Met', 'milestones')
ok(resumeOn('Old stage') === 'New' && resumeOn('Site measured') === 'Site measured', 'a removed stage resumes at the stage before it')
ok(blockedReason(lead('Contacted'), 'Met', 'linear') === 'Complete Site measured first', 'Linear: "Complete Site measured first"')
ok(eq(stageIntent(lead('Contacted'), 'Site measured', 'linear'), { kind: 'wizard', stage: 'Site measured' }), 'Linear: the studio stage opens its step')
ok(eq(stageIntent(lead('Contacted'), 'Site measured', 'flexible'), { kind: 'quick', stage: 'Site measured' }), 'Flexible: a quick move')
ok(eq(stageIntent(lead('Site measured'), 'Contacted', 'linear'), { kind: 'wizard', stage: 'Contacted' }), 'a passed stage opens read-only (the window)')
ok(isCompletedFor(lead('Site measured'), 'Contacted') && !isCompletedFor(lead('Site measured'), 'Met'), 'completed by the journey')
ok(nextStageOf(lead('Site measured')) === 'Met' && nextStageOf(lead('Quote Sent')) === 'Design review', 'next stage on the journey')
ok(convertBlock(lead('Contacted'), 'linear') === 'Complete Site measured, Met, Quote Sent and Design review first', 'Convert names the whole path')
ok(moveRefusal(lead('Site measured'), 'Contacted', 'linear')?.includes('already completed') === true, 'the server refuses a backwards move')
ok(moveRefusal(lead('Site measured'), 'Met', 'linear') === null && moveRefusal(lead('Contacted'), 'Met', 'flexible') === null, 'the server lets the next move and a Flexible one through')
ok(moveRefusal(lead('Contacted', null, 0), 'Site measured', 'flexible') === 'Assign a member first', 'New still needs an owner — past it too')
ok(roleStageBlock('Marketing', 'Design review')?.startsWith('Design review comes after Quote Sent') === true && roleStageBlock('Marketing', 'Site measured') === null, 'Marketing: never a studio stage after Quote Sent')
ok(journeyIdx(lead('On Hold', 'Site measured')) === 2 && blockedReason(lead('Lost', 'Site measured'), 'Quote Sent', 'linear') === 'Resume at Site measured first', 'a parked lead resumes at a studio stage')

/* ── the name rules ── */
ok(stageNameRefusal('contacted') === 'Already a stage as “Contacted”', 'a name of the seven, any case')
ok(stageNameRefusal('Site Measured') === 'Already a stage as “Site measured”', 'a live studio name, any case')
ok(stageNameRefusal('old stage')?.includes('was a stage') === true, 'a removed name stays taken')
ok(stageNameRefusal('Site-measured')?.startsWith('Too close to') === true, 'its address spelling is unique too')
ok(stageNameRefusal('Mine')?.includes('a word the listing already uses') === true && stageNameRefusal('today')?.includes('listing') === true && stageNameRefusal('Project')?.includes('listing') === true, 'scope words and the sentinel refused')
ok(stageNameRefusal('A')?.includes('2 to 30') === true && stageNameRefusal('x'.repeat(31))?.includes('2 to 30') === true, '2–30 characters')
ok(stageNameRefusal('Site measured', custom, 's1') === null && stageNameRefusal('Design brief') === null, 'its own name (a rename) and a new name pass')

/* ── Comes after ── */
ok(eq(placesFor(), ['New', 'Contacted', 'Site measured', 'Met', 'Quote Sent', 'Design review']), 'Comes after: the anchors and the live studio stages, in order')
const added = placeAfter(custom, { id: 's4', name: 'Brief signed', after: 'New' }, 'Site measured')!
ok(eq(journeyOf(added), ['New', 'Contacted', 'Site measured', 'Brief signed', 'Met', 'Quote Sent', 'Design review', 'Won']), 'placed right after a studio stage, in its gap')
const first = placeAfter(added, added.find((c) => c.id === 's4')!, 'Contacted')!
ok(eq(journeyOf(first), ['New', 'Contacted', 'Brief signed', 'Site measured', 'Met', 'Quote Sent', 'Design review', 'Won']), 'placed after an anchor: first in its gap')
ok(placeOf(first.find((c) => c.id === 's1')!, first) === 'Brief signed', 'placeOf names the stage just before it')

/* ── the step's record ── */
const d = emptyWizardData(['m0'])
ok(stageRefusal('Site measured', validateStage('Site measured', d))?.startsWith('The Site measured step isn’t complete — When: ') === true, 'a step with no When is refused, named')
const later = new Date(Date.now() + 86_400_000 * 3)
const when = (x: Date) => `${x.getDate()}/${x.getMonth() + 1}/${x.getFullYear()}, 10:00 AM`
ok(!!validateStage('Site measured', { ...d, studio: { s1: { when: when(later), notes: '', files: [] } } }, {}, new Date()).stepWhen, 'a When after now is refused')
const past = new Date(Date.now() - 86_400_000)
ok(Object.keys(validateStage('Site measured', { ...d, studio: { s1: { when: when(past), notes: '', files: [] } } }, {}, new Date())).length === 0, 'a When in the past passes')
const merged = mergeStageData([{ toStage: 'Site measured', payload: { ...d, studio: { s1: { when: when(past), notes: 'kitchen', files: [] }, s2: { when: 'x', notes: '', files: [] } } } }])
ok(eq(Object.keys(merged.studio ?? {}), ['s1']) && merged.studio?.s1?.notes === 'kitchen', 'merge takes the step of the log’s own stage only (by id)')
ok(recordedStages(merged).has('Site measured'), 'recordedStages ticks it')

installLeadStages([])
console.log(`\n${pass} passed · ${fail} failed`)
process.exit(fail ? 1 : 0)
