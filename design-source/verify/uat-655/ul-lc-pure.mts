// UAT round 2026-11-02 · Leads & tasks · LC — the pure rules of rows 655 · 473 · 597 · 608 · 606 (+336), checked without a server: the
// studio's property types (lib/leads/property-types.ts and every rule that reads a type's kind), every active member By member (lib/leads/tat.ts
// · sales.ts), Reports › Leads' period and Filters (lib/leads/report-view.ts), the quieter email defaults (lib/notifications/model.ts).
// Usage: npx tsx design-source/verify/uat-655/ul-lc-pure.mts
import { PROPERTY_TYPE_GROUPS, commercialOf, isCommercialType } from '../../../lib/leads/enums'
import { DEFAULT_PROPERTY_TYPES, isKnownPropertyType, kindOf, livePropertyTypes, othersOf, parsePropertyTypes, placeOnList, propertyTypeGroups, typeInWords, type PropertyTypeEntry } from '../../../lib/leads/property-types'
import { readPropertyType, readImportRecord } from '../../../lib/leads/import-values'
import { propertyFamily, projectRef } from '../../../lib/quotes/refs'
import { validateLeadForm } from '../../../lib/leads/lead-input'
import { insightsReport, inPeriod, periodLabel, periodWords, type LeadFacts } from '../../../lib/leads/tat'
import { salesReport, defaultGranularity, type SalesFacts } from '../../../lib/leads/sales'
import { narrowLeads, narrowTeam, readReportView, writeReportView, spanOf, filtersLine, reportFilterCount, customStart } from '../../../lib/leads/report-view'
import { SUGGESTED_RULES as DEFAULT_RULES, EVENTS } from '../../../lib/notifications/model'   // (Studio notifications as 1.0 has it 2026-11-30, a deliberate change — REG-7444) rows 606 · 336's quieter set is SUGGESTED_RULES now, kept for the server's preset; the standard is the quiet start (verify-ul-lc.cjs step 606 reads it on the page)
import { parsePreferences } from '../../../lib/company/preferences'

let pass = 0, fail = 0
const ok = (c: boolean, name: string) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }

/* ── 655 · the studio's property types ─────────────────────────────────────────────────────────────────────────────────────────────── */
console.log('655 · the studio keeps its own property types')
ok(JSON.stringify(DEFAULT_PROPERTY_TYPES.map((t) => t.name)) === JSON.stringify(PROPERTY_TYPE_GROUPS.flat()), 'the house list is every studio’s seed, in its order')
ok(DEFAULT_PROPERTY_TYPES.filter((t) => t.kind === 'commercial').map((t) => t.name).join('|') === 'Commercial — Office|Commercial — Retail', '…its two “Commercial — …” types are commercial work; the rest homes')
ok(JSON.stringify(propertyTypeGroups(DEFAULT_PROPERTY_TYPES)) === JSON.stringify(PROPERTY_TYPE_GROUPS), 'the Filters’ groups of the house list are the mock’s six')
const studio: PropertyTypeEntry[] = parsePropertyTypes([
  ...DEFAULT_PROPERTY_TYPES.filter((t) => t.name !== 'Others' && t.name !== 'Commercial — Retail' && t.name !== 'BTO 2-Room'),
  { name: 'Shop', retired: false, kind: 'commercial', seed: 'Commercial — Retail' },
  { name: 'Shophouse', retired: false, kind: 'commercial' },
  { name: 'Resale condo', retired: false, kind: 'home' },
  { name: 'BTO 2-Room', retired: true, kind: 'home' },
  { name: 'Others', retired: false, kind: 'home' },
])
ok(parsePropertyTypes([{ name: 'A' }, { name: ' a ' }, { name: '' }]).length === 1 && parsePropertyTypes('x' as unknown).length === DEFAULT_PROPERTY_TYPES.length, 'a saved list is cleaned: one name once (any case), never empty')
ok(parsePropertyTypes([{ name: 'Commercial — Fit-out' }])[0]!.kind === 'commercial' && parsePropertyTypes([{ name: 'Studio flat', seed: 'Nope' }])[0]!.seed === undefined, 'a name with no kind takes the house rule; a seed is only ever a house name')
ok(!livePropertyTypes(studio).includes('BTO 2-Room') && livePropertyTypes(studio, 'BTO 2-Room')[0] === 'BTO 2-Room', 'a retired type leaves the pickers — a record that has it keeps it in its own select')
ok(isKnownPropertyType(studio, 'BTO 2-Room') && !isKnownPropertyType(studio, 'Commercial — Retail') && isKnownPropertyType(studio, 'Commercial — Retail', 'Commercial — Retail'), 'a server write takes the studio’s names (retired too), or the record’s own')
ok(kindOf(studio, 'Shophouse') === 'commercial' && kindOf(studio, 'Resale condo') === 'home' && kindOf(studio, 'Commercial — Anything') === 'commercial', 'a type’s kind is the studio’s word; a name it doesn’t know reads the house rule')
ok(isCommercialType('Shophouse', studio) && !isCommercialType('Shophouse') && isCommercialType('Commercial — Office'), 'the lead form’s company + UEN follow the studio’s commercial types')
ok(commercialOf({ propertyType: 'Shophouse', companyName: 'Probe Pte Ltd', companyUen: '201912345K' }, studio).company === 'Probe Pte Ltd' && commercialOf({ propertyType: 'Shophouse', companyName: 'X', commercial: true }).company === 'X' && commercialOf({ propertyType: 'HDB 4-Room', companyName: 'X' }, studio).company === '', '…and the papers’ company lines (the reader’s flag or the list)')
ok(!!validateLeadForm({ name: 'A', phone: '91234567', email: '', budget: '', startDate: '', nric: '', propertyType: 'Shophouse', companyName: 'Co', companyUen: 'bad', client2Name: '', client2Nric: '', client2Phone: '', assignees: [] } as never, false, studio).companyUen, 'a commercial type’s UEN is checked in the form')
ok(propertyFamily('Shophouse', studio) === 'COMM' && propertyFamily('Shophouse') === 'PROJ' && propertyFamily('HDB 4-Room', studio) === 'HDB', 'the quote numbers’ commercial sequence and the project ref read the kind (COMM)')
ok(/^COMM\/\d{8}\/001$/.test(projectRef('Shop', new Date(2026, 10, 2), 1, studio)), '…a renamed commercial type’s ref is COMM/…')
ok(readPropertyType('shophouse', studio) === 'Shophouse' && readPropertyType('retail shop', studio) === 'Shop' && readPropertyType('4rm hdb', studio) === 'HDB 4-Room', 'the import reads the studio’s own names first, then the house rules placed on its list (a renamed type lands on its new name)')
ok(readPropertyType('retail shop') === 'Commercial — Retail', '…with no list, the house rules as before')
ok(placeOnList(studio, 'BTO 2-Room') === 'BTO 2-Room' && placeOnList(studio.filter((t) => t.name !== 'Penthouse'), 'Penthouse') === null && othersOf(studio) === 'Others', 'a house answer is placed on the list — none when the studio removed that type')
{ const r = readImportRecord({ 'Property Type': 'shophouse' }, [], null, studio); ok(r.record['Property Type'] === 'Shophouse', 'an import’s sheet lands on the studio’s Shophouse') }
ok(typeInWords('New lead for Tan, shophouse in Geylang, 9123 4567', studio) === 'Shophouse' && typeInWords('new lead, others', studio) === null, 'Maison AI reads the studio’s own type in a sentence (never the catch-all)')
{ const g = propertyTypeGroups(studio.filter((t) => !t.retired)); ok(g[g.length - 1]!.join() === 'Others' && g.some((x) => x.includes('Shophouse') && x.includes('Resale condo')), 'the Filters group a studio’s own types together, Others last') }
ok(JSON.stringify(parsePreferences(JSON.stringify({ propertyType: { values: ['Shophouse', 'Nope'], priority: 'must' } }), ['Shophouse'])) === JSON.stringify({ propertyType: { values: ['Shophouse'], priority: 'must' } }) && (parsePreferences(JSON.stringify({ propertyType: { values: ['Shophouse'], priority: 'nice' } })).propertyType?.values[0] === 'Shophouse'), 'a member’s lead preferences take the studio’s types (checked on save, kept on read)')

/* ── 473 · every active member By member ─────────────────────────────────────────────────────────────────────────────────────────── */
console.log('473 · every active member is listed, zeros shown')
const NOW = new Date(2026, 10, 2, 12).getTime(), DAY = 86_400_000
const f = (id: string, ago: number, who: string[], extra: Partial<LeadFacts> = {}): LeadFacts => ({ id, name: id, stage: 'Contacted', createdAt: NOW - ago * DAY, assignedAt: NOW - ago * DAY + 3_600_000, assigneeIds: who, outreachAt: NOW - ago * DAY + 7_200_000, outreachBy: who[0] ?? null, wonAt: null, source: 'Instagram', propertyType: 'HDB 4-Room', ...extra })
const facts = [f('a', 5, ['sarah']), f('b', 10, ['sarah'], { source: 'Referral', propertyType: 'Shophouse' }), f('c', 40, ['michelle']), f('d', 200, ['alex'], { source: '' })]
const team = [{ id: 'sarah', name: 'Sarah', role: 'Designer', color: '#000', active: true }, { id: 'michelle', name: 'Michelle', role: 'Designer', color: '#000', active: true },
  { id: 'alex', name: 'Alex', role: 'Designer', color: '#000', active: true }, { id: 'gone', name: 'Gone', role: 'Designer', color: '#000', active: false }, { id: 'idle', name: 'Idle', role: 'Designer', color: '#000', active: true }]
{ const r = insightsReport(facts, team, NOW, 30); ok(r.members.map((m) => m.name).join() === 'Sarah,Alex,Idle,Michelle' && r.members.find((m) => m.id === 'idle')!.leads === 0, 'Response time: every active member, a zero row for one with nothing in range — not one who left') }
{ const sales = { facts: facts.map((x) => ({ ...x, source: x.source ?? '', reached: 1, everOnHold: false, won: null, open: null, lastContactAt: null })) as SalesFacts[], team, now: NOW }
  const r = salesReport(sales, 30); ok(r.members.length === 4 && r.members.some((m) => m.id === 'idle' && m.leads === 0) && !r.members.some((m) => m.id === 'gone'), 'Sales: the same — every active member, zeros shown') }

/* ── 597 · 608 · the period and the Filters ──────────────────────────────────────────────────────────────────────────────────────── */
console.log('597 · 608 · Custom, and Filters that narrow every section')
const span = spanOf('20/10/2026', '31/10/2026')!
ok(!!span && inPeriod(NOW - 5 * DAY, span, NOW) && !inPeriod(NOW - 40 * DAY, span, NOW) && spanOf('31/10/2026', '1/10/2026') === null, 'a custom span holds the leads added between its two days (an inverted pair is no span)')
ok(periodLabel(span) === '20 Oct 2026 – 31 Oct 2026' && periodLabel(90) === 'Last 90 days' && periodWords(span) === 'from 20 Oct 2026 to 31 Oct 2026', 'it is said in the house date — “from … to …” inside a sentence')
{ const r = insightsReport(facts, team, NOW, span); ok(r.inRange === 2, 'Response time reads the span') }
ok(defaultGranularity(span) === 'week' && defaultGranularity({ from: NOW - 200 * DAY, to: NOW }) === 'month', 'Over time reads a short span by week, a long one by month')
const F = { members: ['sarah'], sources: [], propertyTypes: [] }
ok(narrowLeads(facts, F).map((x) => x.id).join() === 'a,b' && narrowTeam(team, F).map((m) => m.id).join() === 'sarah', 'a member filter narrows the leads and the By member rows')
ok(narrowLeads(facts, { members: [], sources: ['Referral'], propertyTypes: [] }).map((x) => x.id).join() === 'b' && narrowLeads(facts, { members: [], sources: ['No source'], propertyTypes: [] }).map((x) => x.id).join() === 'd', 'a source filter (and No source)')
ok(narrowLeads(facts, { members: [], sources: [], propertyTypes: ['Shophouse'] }).map((x) => x.id).join() === 'b', 'a property type filter')
ok(reportFilterCount({ members: ['a'], sources: ['b', 'c'], propertyTypes: [] }) === 2 && filtersLine({ members: ['sarah'], sources: ['Referral'], propertyTypes: [] }, (id) => (id === 'sarah' ? 'Sarah' : id)) === 'Members: Sarah · Source: Referral', 'the Filters’ count and the Export’s line')
{ const q = writeReportView({ range: 'custom', start: '1/9/2026', end: '15/10/2026', filters: { members: ['sarah'], sources: ['Instagram'], propertyTypes: ['Condo 3-bedder'] } }, 'report=sales&from=%2Fdashboard')
  const v = readReportView(new URLSearchParams(q))
  ok(/report=sales/.test(q) && /from=%2Fdashboard/.test(q) && v.range === 'custom' && v.start === '1/9/2026' && v.filters.propertyTypes[0] === 'Condo 3-bedder' && v.filters.members[0] === 'sarah', 'the view rides in the address in the listing’s keys, keeping report and from')
  ok(readReportView(new URLSearchParams('range=90')).range === 90 && readReportView(new URLSearchParams('report=sales&range=90')).filters.members.length === 0, 'the Dashboard’s door (?report=sales&range=90) still opens 90 days, unfiltered') }
{ const c = customStart(90, NOW, null); ok(c.end === '2/11/2026' && c.start === '4/8/2026', 'Custom opens on the period on screen — its start to today') }

/* ── 606 · 336 · quieter email ───────────────────────────────────────────────────────────────────────────────────────────────────── */
console.log('606 · 336 · quieter email defaults')
const emailed = EVENTS.filter((e) => DEFAULT_RULES.channels[e.key].email).map((e) => e.key)
const KEEP = ['assigned', 'quote_approval', 'quote_changes', 'price_book_proposed', 'credits_out', 'credit_request', 'payment_failed', 'credit_receipt', 'update_review', 'update_sent_back', 'handover_review', 'handover_sent_back', 'invoice_review', 'invoice_sent_back', 'payment_to_confirm', 'schedule_ask', 'payment_change_asked', 'countersign_due', 'po_review', 'po_sent_back', 'bill_review', 'bill_check', 'commission_asked', 'ticket_escalated', 'invite_requested', 'message_failed', 'send_held']
// (UAT round 4 2026-11-02, a deliberate change — row 561, FN) a bill sent to you to check is given to you: it emails, as a bill's OK does; its answer stays in the app
ok(emailed.length === KEEP.length && KEEP.every((k) => emailed.includes(k as never)), `email by default only for what is given to you, waits for your approval, is sent back, or can't wait (${emailed.length})`)
ok(['new_lead', 'task_assigned', 'quote_signed', 'quote_confirmed', 'stage_changed', 'hold_due', 'project_created'].every((k) => !DEFAULT_RULES.channels[k as never].email), '…a new lead, a task given to you, a client’s signature or confirmation, a stage change stay in the app')
ok(EVENTS.every((e) => DEFAULT_RULES.channels[e.key].in_app), 'every notice still reaches the app')
ok(DEFAULT_RULES.channels.assigned.whatsapp && DEFAULT_RULES.channels.task_due_soon.whatsapp, '336: a lead assigned to you and a follow-up coming due ride WhatsApp too')

console.log(`\n${pass} passed · ${fail} failed`)
process.exit(fail ? 1 : 0)
