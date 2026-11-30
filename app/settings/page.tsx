import type { Metadata } from 'next'
import { fetchCustomFields } from '@/lib/company/custom-fields'
import { db } from '@/lib/db'
import { members, projects, quotes } from '@/lib/db/schema'
import { withYou } from '@/lib/db/session'
import { fetchCostVisibility, fetchLeadStageRules, fetchPropertyTypes, fetchPropertyTypeUsage } from '@/lib/settings/queries'   // (pending modules S05) · (pending modules S41b-1) Who sees costs and margins
import { fetchLeadReasons, fetchLeadSources, fetchLeadVisibility, fetchNewQuoteDefaults, fetchNumbering, fetchStudio, fetchQuoteApproval, fetchQuoteRules, fetchStageMovement, fetchTemplateApproval, fetchTradeNotes, fetchTrades, fetchUnits } from '@/lib/settings/queries'
import { and, eq, inArray, isNull, sql } from 'drizzle-orm'
import { leads, stageLogs } from '@/lib/db/schema'
import { canOpenLead, fetchViewer, visibleLeadIds } from '@/lib/leads/visibility'
import { runsStudio } from '@/lib/leads/assign-policy'
import { isAccounting, isMarketing, runsLeadSetup } from '@/lib/settings/roles'   // (parity map, FB-114) Accounting's Settings open on Finance — read-only, as every member's are; (pending modules S06 — the role's open question 5, as recommended) and are Finance alone
import { fetchBrand } from '@/lib/templates/queries'
import { kitColorMap } from '@/lib/templates/model'   // (pending calls 2026-11-03, cards c30 · v1-hex)
import { backLabel, readFrom } from '@/lib/nav'
import { SETTINGS_MODULES, parseSettingsModule } from '@/lib/settings/modules'
import { SettingsView } from './settings-view'
import { fetchStudioSetup } from '@/lib/studio-setup/queries'   // (pending modules S08)
import { fetchProjectNumbering, fetchProjectNumbers } from '@/lib/projects/queries'
import { fetchUpdateReview, fetchUpdateReviewers } from '@/lib/projects/updates'
import { fetchHandoverRules, fetchScheduleDefaults } from '@/lib/projects/handover'   // (Projects round 7)
import { fetchProjectStart } from '@/lib/projects/start-rule-server'   // (S44R, C7)
import { fetchScheduleRules, fetchTypeDefaults, templateOptions } from '@/lib/projects/schedule'
import { fetchEntityNumbering, fetchInvoiceNumbering, fetchInvoiceNumbers, fetchInvoicePaper, fetchInvoiceRules } from '@/lib/projects/money-queries'
import { expenseCategoryCounts, fetchCostRules, fetchExpenseCategories, fetchPoNumbers } from '@/lib/finance/queries'   // (gaps build F1) · (pending modules S06) the categories
import { fetchPaymentRules, fetchReceiptNumbering, fetchReceiptNumbers } from '@/lib/projects/payments'
import { fetchMessageTemplates, fetchNotificationRules } from '@/lib/notifications/queries'
import { fetchBooksSettings } from '@/lib/finance/books'   // (gaps build F2)
import { fetchTicketCategories } from '@/lib/projects/tickets'   // (gaps build H)
import { ticketCategoryCounts } from '@/app/projects/tickets-actions'
import { fetchClientMessageRules } from '@/lib/portal/client-messages-send'
import { readMeetingsSettings } from './meetings-actions'   // (pending modules S23) Settings › Meetings

/** (One Settings 2026-11-27, REG-7166) the browser tab names the row, as Company's pages do ("Settings · Profile"): "Settings · Quote rules";
    the bare address (Roles & access on a desk, the list on a phone) is "Settings". */
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const raw = (await searchParams).section
  const key = typeof raw === 'string' ? raw : undefined
  const label = key ? SETTINGS_MODULES.find((m) => m.key === parseSettingsModule(key))?.label : undefined
  return { title: label ? `Settings · ${label}` : 'Settings' }
}
export const dynamic = 'force-dynamic'

/**
 * Settings — the studio's rules (REG-645, settings parity Q-01): the modules Studio · Lead management · Quotes & pricing · Notifications
 * as the house tab strip, the open one in `?section=` (Studio when none), `?from=` for Back. The records the modules speak of live under
 * Company. Every member opens it; Owners and Admins change it (parity Q-41).
 * (One Settings 2026-11-27 — Vicky's marks C1 · C3) Company's pages and these modules are one list now, Settings' (CompanyShell draws it): each
 * module is a row, its `?section=` address unchanged; a phone's `/settings` with no module is the list itself (settings-view.tsx).
 */
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ section?: string; from?: string; setup?: string }> }) {
  const [stageMovement, quoteApproval, templateApproval, numbering, trades, sp, rules, team, leadSources, counts, leadVisibility, studio, notificationRules, messageTemplates, brand, numbers] = await Promise.all([
    fetchStageMovement(), fetchQuoteApproval(), fetchTemplateApproval(), fetchNumbering(), fetchTrades(), searchParams,
    fetchQuoteRules(), db.select({ id: members.id, name: members.name, role: members.role, color: members.color, managerId: members.managerId, isActive: members.isActive }).from(members).then(withYou),   // (pending modules S43A) "you" = this browser's member
    fetchLeadSources(), db.select({ id: leads.id, source: leads.source, stage: leads.stage, propertyType: leads.propertyType }).from(leads).where(and(isNull(leads.deletedAt), eq(leads.direct, false))),   /* (REG-599) · (S42 B-04) counted below for the viewer · (row 655) and each type's */
    fetchLeadVisibility(),   /* (REG-601) */
    fetchStudio(),   /* (one-home N-03) Lead capture and its arrivals are read by Company › Integrations alone */
    fetchNotificationRules(), fetchMessageTemplates(),   /* (REG-604) */
    fetchBrand(), db.select({ number: quotes.number }).from(quotes),   /* (gaps build B) the issuing entities' invoice numbers; every quote number given, for the real next one */
  ])
  /* (REG-607) The Lost / On Hold reasons and how many leads each has ever carried (the parking logs' payloads); only Owners and Admins edit the Leads cards (parity Q-41). */
  const [reasonList, reasonRows, viewer, customFields, tradeNotes, newQuoteDefaults, projectNumbering, projectNumbers] = await Promise.all([
    fetchLeadReasons(),
    db.selectDistinct({ reason: sql<string | null>`json_extract(${stageLogs.payload}, '$.reason')`, toStage: stageLogs.toStage, leadId: stageLogs.leadId }).from(stageLogs).where(inArray(stageLogs.toStage, ['Lost', 'On Hold'])),   /* (S42 B-04) counted below for the viewer */
    fetchViewer(),
    fetchCustomFields(false),   /* (REG-612) */
    fetchTradeNotes(trades.trades),   /* (REG-617, parity Q-08) a note per trade */
    fetchNewQuoteDefaults(),   /* (UX audit S4) what a new quote starts with — the default template's New quotes settings */
    fetchProjectNumbering(), fetchProjectNumbers(),   /* (REG-921) Settings › Projects */
  ])
  const units = await fetchUnits()   /* (S44I — M9) Settings › Quotes & pricing › Units */
  const projectUpdateReview = await fetchUpdateReview()   /* (REG-949) Settings › Projects › Updates */
  /* (UAT round 2026-11-01 — item 6b) each trade's default markup — for a member who sees costs (a default % beside a price gives a cost away) */
  const tradeMarkups = (await import('@/lib/settings/cost-visibility')).seesCost(viewer) ? await (await import('@/lib/settings/trade-markups')).fetchTradeMarkups(trades.trades) : undefined
  const tradeSubs = await (await import('@/lib/settings/trade-subcategories')).readTradeSubs()   /* (sub-categories 2026-11-04) each trade's sub-categories */
  const projectUpdateReviewers = await fetchUpdateReviewers()   /* (gaps build D, item 10) — (one-home N-07) CaseTrust is read on Company › Profile, not here */
  const [invoiceRules, invoiceNumbering, invoiceNumbers] = await Promise.all([fetchInvoiceRules(), fetchInvoiceNumbering(), fetchInvoiceNumbers()])   /* (Projects round 5) Settings › Finance rules › Money in › Invoices (was Settings › Projects › Invoices) */
  const [invoicePaper, entityNumbering] = await Promise.all([fetchInvoicePaper(), fetchEntityNumbering()])   /* (gaps build B, items 12 · 14) */
  /* (Projects round 7) Settings › Projects › Stages and handover · the studio's default start (the schedule templates to start from) — (one-home N-11) one card with the starts by project type */
  const [handoverRules, scheduleDefaults, scheduleTemplateRows, projectStart] = await Promise.all([fetchHandoverRules(), fetchScheduleDefaults(), templateOptions(), fetchProjectStart()])   // (S44R, C7) when a project starts
  const [scheduleRules, typeDefaults] = await Promise.all([fetchScheduleRules(), fetchTypeDefaults()])   /* (gaps build, package C) Settings › Projects › Schedule */
  const [paymentRules, receiptNumbering, receiptNumbers] = await Promise.all([fetchPaymentRules(), fetchReceiptNumbering(), fetchReceiptNumbers()])   /* (Projects round 6) Settings › Projects › Payments */
  const [costRules, poNumbers, expenseCategories, categoryCounts] = await Promise.all([fetchCostRules(), fetchPoNumbers(), fetchExpenseCategories(), expenseCategoryCounts()])   /* (pending modules S06) Money out › Expense categories */   /* (gaps build F1) Settings › Finance › Costs; (one-home N-12) the books' credit-note numbering below goes to Settings › Projects */
  const [ticketCategories, ticketCounts, clientMessages, noMobile] = await Promise.all([fetchTicketCategories(), ticketCategoryCounts(), fetchClientMessageRules(),
    /* (REG-7456) the active members WhatsApp can't reach — a count alone, no number leaves the server */
    db.select({ n: sql<number>`count(*)` }).from(members).where(and(eq(members.isActive, true), sql`coalesce(trim(${members.phone}), '') = ''`)).then((r) => Number(r[0]?.n ?? 0))])   /* (gaps build H) Settings › Projects › Ticket categories · Notifications › Messages to clients */
  /* (pending modules S05) Lead stages: what a step asks for, and the live leads in each stage (the listing's own count) */
  /* (S42 B-04 — a Designer who sees only her own leads was shown the studio's numbers) every count on these cards is the viewer's own, as the
     listing's: Who sees leads applies (`visibleLeadIds`; Owners and Admins see every lead) */
  const [leadStageRules, visible] = await Promise.all([fetchLeadStageRules(), visibleLeadIds(viewer)])
  const sees = (leadId: string) => !visible || visible.has(leadId)
  const tally = (keys: (string | null)[]) => { const out: Record<string, number> = {}; for (const k of keys) if (k) out[k] = (out[k] ?? 0) + 1; return out }
  const seen = counts.filter((l) => sees(l.id))
  const stageRows = Object.entries(tally(seen.map((l) => l.stage))).map(([stage, n]) => ({ stage, n }))
  const sourceRows = Object.entries(tally(seen.map((l) => l.source))).map(([source, n]) => ({ source, n }))
  /* (UAT round 2026-11-02, row 655) Property types: the list, each type's live leads as the viewer sees them, and what carries each (every record) */
  const [typeList, typeUsed] = await Promise.all([fetchPropertyTypes(), fetchPropertyTypeUsage()])
  const propertyTypes = { types: typeList.types, managed: typeList.managed, counts: tally(seen.map((l) => l.propertyType)), used: typeUsed }
  const reasonCounts = { lost: tally(reasonRows.filter((r) => r.toStage === 'Lost' && sees(r.leadId)).map((r) => r.reason)), hold: tally(reasonRows.filter((r) => r.toStage !== 'Lost' && sees(r.leadId)).map((r) => r.reason)) }
  const me = team.find((m) => m.isYou)
  /* (One Settings 2026-11-27 — a lane D door: a project's ⋮ › Project settings, a lead's) opened from a record, Back names that record as every
     other door from a record does (REG-1361): the lead's name, the project's ("Back to HDB 5-Room — Benjamin Han") — only one the viewer may open
     (Who sees a project = who sees its lead); the crumb is then the record and the row, two parts */
  const fromSp = readFrom(sp.from)
  const fromPath = fromSp?.split(/[?#]/)[0] ?? ''
  const leadOf = fromPath.match(/^\/leads\/([^/]+)/)?.[1]
  const projectOf = fromPath.match(/^\/projects\/([^/]+)/)?.[1]
  let record: { name: string; back: string } | null = null
  if (leadOf && leadOf !== 'imports' && leadOf !== 'insights' && await canOpenLead(viewer, leadOf)) {
    const name = (await db.select({ name: leads.name }).from(leads).where(eq(leads.id, leadOf)))[0]?.name
    if (name) record = { name, back: backLabel(fromSp, { leadName: name, fallback: 'Back to Leads' }) }
  } else if (projectOf && projectOf !== 'tickets' && projectOf !== 'insights') {
    const p = (await db.select({ name: projects.name, leadId: projects.leadId }).from(projects).where(eq(projects.id, projectOf)))[0]
    if (p && await canOpenLead(viewer, p.leadId)) record = { name: p.name, back: `Back to ${p.name}` }
  }
  /* (pending modules S08) Settings › Studio opens on Set up your studio while it shows for this Owner or Admin; ⌘K's "Set up your studio"
     (`?setup=1`) shows it as it stands */
  /* (S44O — call C6) Marketing's Settings are Lead management alone — theirs to change; nothing of the studio's money reaches their page */
  const desk = isMarketing(viewer.role)
  const openModule = isAccounting(viewer.role) ? 'finance' : desk ? 'leads' : parseSettingsModule(sp.section)
  const setup = openModule === 'studio' ? await fetchStudioSetup({ asked: sp.setup === '1' }) : null
  const meetings = openModule === 'meetings' ? await readMeetingsSettings() : null   /* (pending modules S23) read only when the module is open */
  /* (one-home N-06) Settings › Studio no longer lists the issuing entities — Company › Profile holds them. */
  return <SettingsView stageMovement={stageMovement} quoteApproval={quoteApproval} templateApproval={templateApproval} numbering={numbering} trades={trades.trades} tradesManaged={trades.managed} units={units.units} unitsManaged={units.managed} tradeNotes={tradeNotes} tradeNoteColors={kitColorMap(brand.kit)} /* (pending calls 2026-11-03, card c30) the note's colours are the kit's */ tradeMarkups={tradeMarkups} tradeSubs={tradeSubs} meName={me?.name ?? ''}
                       section={openModule} sectionAsked={!!sp.section} origin={record?.name} backTo={record?.back} /* (One Settings 2026-11-27 — C3) a phone's Settings with no module is the list */ setup={setup} onlyBooks={isAccounting(viewer.role)} onlyLeads={desk} from={readFrom(sp.from)} rules={rules} team={team} studio={studio} quoteNumbers={desk ? [] : numbers.map((q) => q.number)}
                       leadReasons={reasonList.reasons} reasonsManaged={reasonList.managed} reasonCounts={reasonCounts} canManage={desk ? runsLeadSetup(viewer.role) : runsStudio(viewer.role)} customFields={customFields}
                       leadSources={leadSources.sources} sourcesManaged={leadSources.managed} sourceCounts={Object.fromEntries(sourceRows.map((c) => [c.source, Number(c.n)]))} propertyTypes={propertyTypes} leadVisibility={leadVisibility}
                       studioName={studio.name}
                       notificationRules={notificationRules} messageTemplates={messageTemplates} newQuoteDefaults={newQuoteDefaults} projectNumbering={projectNumbering} projectNumbers={projectNumbers}
                       projectUpdateReview={projectUpdateReview} projectUpdateReviewers={projectUpdateReviewers} projectInvoices={desk ? undefined : { rules: invoiceRules, numbering: invoiceNumbering, numbers: invoiceNumbers,
                         paper: invoicePaper, entityNumbering, entities: brand.details.entities.filter((e) => !e.retired).map((e) => ({ id: e.id, name: e.name })),   /* (gaps build B) */
                         payments: { rules: paymentRules, numbering: receiptNumbering, numbers: receiptNumbers, team: team.map((m) => ({ id: m.id, name: m.name, role: m.role, active: m.isActive !== false })) } }}
                       projectStart={projectStart.startsWhen}
                       projectEnding={desk ? undefined : { handoverReview: handoverRules.review, scheduleTemplate: scheduleDefaults.templateId, templates: scheduleTemplateRows.map((t) => ({ id: t.id, name: t.name })), schedule: { rules: scheduleRules, typeDefaults } }}
                       projectCosts={desk ? undefined : { rules: costRules, numbers: poNumbers, categories: { ...expenseCategories, counts: categoryCounts } }} booksSettings={desk ? null : await fetchBooksSettings()}
                       projectTickets={desk ? undefined : { categories: ticketCategories, counts: ticketCounts }} clientMessages={desk ? undefined : clientMessages} noMobile={noMobile}
                       projectsI={{ capacity: await (await import('@/lib/projects/workload-queries')).fetchDefaultCapacity(), starterTasks: await (await import('@/lib/compliance/queries')).fetchStarterTasksOn() }}
                       contractRules={await (await import('@/lib/contracts/link-server')).fetchContractRules()}
                       countersignRule={await (await import('@/lib/contracts/countersign-server')).fetchCountersignRule()}
                       leadStages={{ rules: leadStageRules, counts: Object.fromEntries(stageRows.map((r) => [r.stage, Number(r.n)])) }} meetings={meetings}
                       costVisibility={await fetchCostVisibility()}
                       twoGrades={desk ? undefined : await (await import('@/lib/quotes/grades-server')).fetchTwoGrades()}   /* (UAT round 2026-11-01, wave C — item 1) Settings › Quotes & pricing › Two grades */
                       roleTable={openModule === 'studio' || openModule === 'menu' ? await (await import('@/lib/settings/role-table')).loadRoleTable() : undefined} editsRoles={viewer.role === 'Owner'}
                       menu={openModule === 'menu' ? await (await import('@/lib/menu/queries')).loadMenu() : undefined} />   // (the pending calls build 2026-11-03, card p1-b1) the roles editor, an Owner's · (the menu, 2026-11-19 — REG-5460…) Settings › Menu
}
