/* (lead stages 2026-11-04 — REG-5020…5032) the readers, pure: with no studio stage every figure as before; with two, each counts under its milestone and lists in journey order. Run: npx tsx --tsconfig tsconfig.json design-source/verify/lead-stages-2026-11-04/stg-readers-pure.mts */
import { installLeadStages, journeyOf } from '@/lib/leads/journey'
import { reachedOf, pipelineStages, PIPELINE_STAGES } from '@/lib/leads/sales'
import { pipelineOf } from '@/lib/dashboard/cards'
import { readStage } from '@/lib/leads/import-values'
import { offersQuoteSent } from '@/lib/quotes/policy'
import { briefsFor } from '@/lib/leads/briefs'
import { stageDraft } from '@/lib/maison-ai/drafts'
import { matchQuestion, studioStageNamed } from '@/lib/maison-ai/intents'
let fail = 0
const ok = (c: boolean, m: string) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) fail++ }
// no studio stage: identical
ok(JSON.stringify(pipelineStages()) === JSON.stringify(PIPELINE_STAGES), 'pipeline rows = the five with none')
ok(reachedOf({ stage: 'Met', outreachAt: null, wonAt: null }, [], false) === 2, 'reached Met = 2')
const p0 = pipelineOf([{ stage: 'New', createdAt: 0, lastContactAt: null }], 0, { quietDays: 30, href: (s) => s, listHref: '', quietHref: '' })!
ok(p0.stages.map((s) => s.step).join() === '0,1,2,3,4', 'steps 0..4 with none')
ok(readStage('site measured') === null, 'no studio stage: unknown word')
// with one
installLeadStages([{ id: 's1', name: 'Site measured', after: 'Contacted' }, { id: 's2', name: 'Final review', after: 'Quote Sent' }])
ok(journeyOf().join('|') === 'New|Contacted|Site measured|Met|Quote Sent|Final review|Won', 'journey')
ok(pipelineStages().join('|') === 'New|Contacted|Site measured|Met|Quote Sent|Final review|On Hold', 'pipeline rows in journey order')
ok(reachedOf({ stage: 'Site measured', outreachAt: null, wonAt: null }, [], false) === 1, 'studio stage counts as Contacted')
ok(reachedOf({ stage: 'Final review', outreachAt: null, wonAt: null }, [], false) === 3, 'after Quote Sent counts as Quote Sent')
const p1 = pipelineOf([{ stage: 'Site measured', createdAt: 0, lastContactAt: null }], 0, { quietDays: 30, href: (s) => s, listHref: '', quietHref: '' })!
ok(p1.stages.map((s) => `${s.stage}:${s.step}:${s.count}`).join() === 'New:0:0,Contacted:1:0,Site measured:1:1,Met:2:0,Quote Sent:3:0,Final review:3:0,Won:4:0', 'dashboard bars')
ok(readStage('SITE MEASURED') === 'Site measured', 'import reads a studio stage')
ok(offersQuoteSent('Site measured', 'Sent to Client') && !offersQuoteSent('Final review', 'Sent to Client'), 'quote offer by milestone')
ok(briefsFor('Site measured', { source: 'x', propertyType: 'HDB', budgetMinor: 0, keyCollection: null })[0]!.tag === briefsFor('Contacted', { source: 'x', propertyType: 'HDB', budgetMinor: 0, keyCollection: null })[0]!.tag, 'brief by milestone')
ok(stageDraft({ name: 'A B', propertyType: 'HDB', stage: 'Final review' } as never, null).what === 'a check-in on the quote', 'draft by milestone')
ok(studioStageNamed('Move Farah Ahmad to Site measured') === 'Site measured', 'Maison names the stage')
const m = matchQuestion('Move Farah Ahmad to Site measured', { projectId: null, milestoneId: null })
ok(m?.id === 'move_lead' && m.params.stage === 'Site measured', 'Maison intent move_lead with stage')
const m2 = matchQuestion('Move Farah Ahmad to Met', { projectId: null, milestoneId: null })
ok(m2?.id === 'move_lead' && m2.params.step === 'met' && !m2.params.stage, 'built-in move unchanged')
process.exit(fail ? 1 : 0)
