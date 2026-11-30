import 'server-only'
import { and, eq, gte, inArray, isNull, lt, notInArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { studioDayBegan } from '@/lib/format'
import {
  contractTemplates, contracts, leadFiles, leadTasks, leads, libraryFolders, paymentTemplates, priceBookItems, priceBookSections, quoteTemplates,
  quoteTextTemplates, quotes, studioMaterials, taskTemplates, visualizerDesigns, projects, marketplaceBanners, marketplaceBrands, marketInsights, members,
  commissionRequests, vendors, projectTickets, leadAssignees, meetings, hangoutEvents, questions, projectMilestones,
} from '@/lib/db/schema'
import { canOpenLead, fetchViewer, visibleLeadIds } from '@/lib/leads/visibility'
import { isAccounting, isMarketing, opensProjectView, runsStudio, seesBooks } from '@/lib/settings/roles'
import { viaTodoPlace } from '@/lib/menu/todo-door'   // (the to-do doors, REG-6104)
import { seesCost } from '@/lib/settings/cost-visibility'   // (pending modules S41b-1)
import { setupModeFor } from '@/lib/studio-setup/queries'
import { seesTeam } from '@/lib/dashboard/model'
import { siteThisWeek } from '@/lib/dashboard/cards-queries'   // (the Dashboard redesigned — D3's On site rule, read light)
import { HIDEABLE, cardsFor, parsePrefs } from '@/lib/dashboard/frame'
import { arrangeSeed, columnsOf, lineOf } from '@/lib/dashboard/arrange'   // (the calm Dashboard 2026-11-21 — Arrange cards)
import { myOpenTasks } from '@/lib/dashboard/queries'   // (S42 audit A-16)
import { listingShape } from '@/lib/qanvast-listing/queries'   // (pending modules S37)
import { ticketRaise } from '@/lib/projects/tickets'   // (pending modules S46B) Projects › Tickets' New ticket
import { meetingRows, metEntries } from '@/lib/meetings/queries'   // (pending modules S46B) Tools › Meeting Copilot's first screen · (the calm lists 2026-11-21) the lead brief's Show more
import { idsOf, standingOf } from '@/lib/meetings/model'
import { qanvastAccountIsStandIn } from '@/lib/qanvast-account/service'   // (S42E, E-07)
import { commissionAsksShape } from '@/lib/finance/sections'   // (S43D, F2-01)
import { fetchLeadRow, fetchMetByLastContact } from '@/lib/leads/queries'   // (S44Z) the lead header's seed · (the calm lists 2026-11-21) the lead brief's Show more
import { fetchQuoteApproval, fetchStageMovement, isApprover } from '@/lib/settings/queries'
import { headHasPrimary } from '@/lib/leads/stage-policy'
import { railBadges } from '@/lib/leads/tasks'   // (pending modules S46C · M3) read once per request — the shell already asked for it
import { quoteTodoCounts, type QuoteListRow } from '@/lib/leads/quote-filters'   // (responsive audit W6, W5-33) the Quotes to-do pills' seed
import { sentToClientDates } from '@/lib/quotes/sent-to-client'
import { gradeFigures } from '@/lib/quotes/grade-figures'
import { itemVisible } from '@/lib/company/price-book-rules'   // (calm-build regression fix F) the Price book's to-do seed, by the page's own rule
import { USUAL_SHAPE_KEY } from '@/lib/leads/usual-todos'   // (To-dos round 2, 2026-11-20 — D12)
import { fetchNotificationRules } from '@/lib/notifications/queries'   // (REG-7466) Studio notifications' WhatsApp line
import { EVENTS, IN_APP_ONLY } from '@/lib/notifications/model'
import { NO_MOBILE_SHAPE } from '@/lib/notifications/areas'
import { requirePlan } from '@/lib/credits/plan-gate'
import { dueBucketOf } from '@/lib/leads/task-groups'   // (the calm lists 2026-11-21) the Overview's Open to-dos rows, by the card's own groups
import { offersUsual } from '@/lib/leads/usual-todos-server'
import { loadMenu } from '@/lib/menu/queries'   // (the bug-hunt 2026-11-21) a project's seed reads the menu's tabs per role

/**
 * (UX audit build · REG-817) Which pages open on their FIRST RUN right now — told to the ghosts by the app shell, so even a browser's first
 * visit draws the loader in the shape the page lands in (lib/ghost-shape.tsx). A page this browser has visited still wins (what it saw is
 * fresher). Cheap counts, read the way the pages read them (Who sees leads, nothing deleted, archived lists aside); a near-miss only costs a
 * ghost the page's other shape. Keys: the ones the pages remember under — `lib.<tableKey>`, `leads`, `tools.quotes`, `tools.contracts`, `tasks`,
 * and each lead's list tabs, `lead.<id>.quotes|contracts|tasks|files`.
 */
/** (pending modules S17) A gallery's table key → its folders' library (lib/company/folder-libraries.ts). */
const LIBRARY_OF: Record<string, string> = {
  'quote-templates': 'quotes', 'contract-templates': 'contracts', 'task-templates': 'tasks', 'text-templates': 'texts', 'payment-templates': 'payments',
  'schedule-templates': 'schedules', materials: 'materials', 'price-book-items': 'book-items', 'price-book-sections': 'book-sections', 'viz-designs': 'visualizer',
}

/** (the calm lists 2026-11-21) Whether a lead's Overview brief is ONE card — "Met already · log the meeting" (lib/leads/briefs.ts): in New, a lead
    whose last contact is a meeting held (`fetchMetByLastContact`, the listing's rule); in Contacted, one with a meeting held that no Met log holds
    yet and no live project (the page's `heldMeetingLog`, lib/meetings/queries.ts). Every other lead's brief is a stack, its Show more under it.
    (the bug-hunt 2026-11-21, R2-1) Read for the one lead in the address (`fetchLeadGhostSeed`), never for every lead. */
async function briefIsOne(lead: { id: string; stage: string }, live: boolean): Promise<boolean> {
  if (lead.stage === 'New') return (await fetchMetByLastContact([lead.id])).has(lead.id)
  if (lead.stage !== 'Contacted' || live) return false
  const [held, entries] = await Promise.all([
    db.select({ id: meetings.id }).from(meetings).where(and(eq(meetings.leadId, lead.id), eq(meetings.status, 'held'), isNull(meetings.deletedAt))),
    metEntries([lead.id]),
  ])
  const logged = new Set(entries.map((e) => e.meetingId).filter((x): x is string => !!x))
  return held.some((m) => !logged.has(m.id))
}

/**
 * (the bug-hunt 2026-11-21, R2-1) ONE lead's ghost seed, for the loaders under its address (app/leads/[id]/layout.tsx — the record's layout, as the
 * quote editor's tells its loader its shape): its list tabs' first runs (`lead.<id>.quotes|contracts|tasks|files`), the Overview's empty cards
 * (`lead.<id>.empty-<card>`), the brief's Show more (`lead.<id>.brief-more`), its live project (`lead.<id>.project`), Marketing's header without a
 * filled button (`lead.<id>.noprimary`), its Quotes tab's to-do pills (`lead.<id>.quotes.approval|waiting|expiring`) and, as counts, its open
 * to-dos by the Overview card's due groups on the server's clock (`lead.<id>.todo-overdue|today|week|later` — a group with none has no key).
 * Every key, rule and table is the one the app shell read for every visible lead on every page (1.4 MB a navigation for a 2,000-lead studio);
 * now no other page carries any of it. A lead this member can't open, or a direct project's client (its address redirects), seeds nothing.
 */
export async function fetchLeadGhostSeed(leadId: string): Promise<{ shapes: Record<string, boolean>; counts: Record<string, number> }> {
  const none = { shapes: {}, counts: {} }
  const viewer = await fetchViewer()
  const [lead] = await db.select({ id: leads.id, stage: leads.stage, direct: leads.direct }).from(leads).where(and(eq(leads.id, leadId), isNull(leads.deletedAt))).limit(1)
  if (!lead || lead.direct || !(await canOpenLead(viewer, leadId))) return none
  const [quoteRows, contractRows, taskRows, fileRows, questionRows, liveRows] = await Promise.all([
    db.select().from(quotes).where(and(eq(quotes.leadId, leadId), isNull(quotes.deletedAt), isNull(quotes.archivedAt), eq(quotes.kind, 'quote'))),   // (fix-G, G-41) the Quotes tab's rows are quotes
    db.select({ id: contracts.id }).from(contracts).where(and(eq(contracts.leadId, leadId), isNull(contracts.deletedAt), isNull(contracts.archivedAt))).limit(1),
    db.select({ done: leadTasks.done, dueAt: leadTasks.dueAt }).from(leadTasks).where(eq(leadTasks.leadId, leadId)),
    db.select({ id: leadFiles.id }).from(leadFiles).where(and(eq(leadFiles.leadId, leadId), isNull(leadFiles.deletedAt))).limit(1),
    db.select({ id: questions.id }).from(questions).where(eq(questions.leadId, leadId)).limit(1),
    db.select({ id: projects.id }).from(projects).where(and(eq(projects.leadId, leadId), isNull(projects.deletedAt))).limit(1),
  ])
  const live = liveRows.length > 0
  const open = taskRows.filter((t) => !t.done)
  const oneBrief = await briefIsOne(lead, live).catch(() => false)
  const key = (k: string) => `lead.${leadId}.${k}`
  const shapes: Record<string, boolean> = {
    /* each list tab's first run — the tab holds nothing yet */
    [key('quotes')]: quoteRows.length === 0, [key('contracts')]: contractRows.length === 0, [key('tasks')]: taskRows.length === 0, [key('files')]: fileRows.length === 0,
    /* (the calm lead Overview 2026-11-21) the Overview's empty cards, each its one line (tab-ghost-for.tsx): Open to-dos with no open to-do, Quotes
       with no quote, Questionnaire with no question, Files with nothing in it (folders count) — read as the page reads them */
    [key('empty-my-work')]: open.length === 0, [key('empty-quotes')]: quoteRows.length === 0, [key('empty-questionnaire')]: questionRows.length === 0, [key('empty-files')]: fileRows.length === 0,
    /* (the calm lists 2026-11-21) the brief's Show more: every brief is a stack of two or more but a met-already lead's one card */
    [key('brief-more')]: !oneBrief,
  }
  /* (S44Z — S44O's ghost note, REG-708) the header for a loader this browser has no memory of: on its live project, the short strip and the pair */
  if (live) shapes[key('project')] = true
  /* (S44Z) Marketing's lead past what is theirs to move draws no filled button — the page's own rule `headHasPrimary` */
  if (isMarketing(viewer.role)) {
    const [{ row }, mode] = await Promise.all([fetchLeadRow(leadId), fetchStageMovement()])
    if (row && !headHasPrimary(row, mode, viewer.role)) shapes[key('noprimary')] = true
  }
  /* (responsive audit 2026-10-23, W6 — W5-33) its Quotes tab's to-do pills, by the list's own rules (`quoteTodoPills`) */
  if (quoteRows.length) Object.assign(shapes, await quoteTodoPills(key('quotes'), quoteRows, viewer).catch(() => ({})))
  /* (the calm lists 2026-11-21) the Open to-dos card's rows by its due groups — counts (lib/ghost-shape.tsx `useSeedCount`) */
  const now = Date.now()
  const counts: Record<string, number> = {}
  for (const t of open) { const k = key(`todo-${dueBucketOf({ done: false, dueAt: t.dueAt }, now)}`); counts[k] = (counts[k] ?? 0) + 1 }
  return { shapes, counts }
}

/**
 * (the bug-hunt 2026-11-21 — FX2's question 6, R2-1's way for a project) ONE project's ghost seed, for the loaders under its address
 * (app/projects/[id]/layout.tsx): its Tasks / Files first runs — the lead's tabs carried on, keyed by the project's id, the address the project's
 * tab ghost reads (`lead.<projectId>.tasks|files`, REG-929) —, its Money band while the work runs (`lead.<projectId>.money`, S42 C-18), and its
 * Overview's Open to-dos card for a browser that never saw the project (R2-8): whether the page draws it (`project.<id>.my-work` — the page's own
 * rule, `overviewShapeOf`: while the work runs or a to-do is open, where the studio's menu opens To-dos for the role) and, as counts, its open
 * to-dos by the card's due groups on the server's clock (`project.<id>.todo-<group>` — a group with none has no key). The app shell carried the
 * first three for every visible project on every page; a project this member can't open, or one in the trash, seeds nothing.
 */
export async function fetchProjectGhostSeed(projectId: string): Promise<{ shapes: Record<string, boolean>; counts: Record<string, number> }> {
  const none = { shapes: {}, counts: {} }
  const [p] = await db.select({ id: projects.id, leadId: projects.leadId, stage: projects.stage }).from(projects).where(and(eq(projects.id, projectId), isNull(projects.deletedAt))).limit(1)
  if (!p) return none
  const [viewer] = await Promise.all([fetchViewer(), loadMenu()])   // the menu's tabs per role (`opensProjectView`), put in place for this request
  if (!(await canOpenLead(viewer, p.leadId))) return none
  const [taskRows, fileRows, milestoneRows] = await Promise.all([
    db.select({ done: leadTasks.done, dueAt: leadTasks.dueAt }).from(leadTasks).where(eq(leadTasks.leadId, p.leadId)),
    db.select({ id: leadFiles.id }).from(leadFiles).where(and(eq(leadFiles.leadId, p.leadId), isNull(leadFiles.deletedAt))).limit(1),
    p.stage === 'completed' ? db.select({ id: projectMilestones.id }).from(projectMilestones).where(eq(projectMilestones.projectId, p.id)).limit(1) : Promise.resolve([{ id: '' }]),
  ])
  const open = taskRows.filter((t) => !t.done)
  const shapes: Record<string, boolean> = {
    [`lead.${p.id}.tasks`]: taskRows.length === 0, [`lead.${p.id}.files`]: fileRows.length === 0,
    [`lead.${p.id}.money`]: p.stage !== 'completed',
    [`lead.${p.id}.schedule-none`]: p.stage === 'completed' && milestoneRows.length === 0,   // (the landing 2026-11-24) the Schedule's empty state, not its Start card
    [`project.${p.id}.my-work`]: (p.stage !== 'completed' || open.length > 0) && (opensProjectView(viewer.role, 'tasks') || viaTodoPlace(viewer.role, 'project')),   // (the to-do doors, REG-6104) the page's own rule
  }
  const now = Date.now()
  const counts: Record<string, number> = {}
  for (const t of open) { const k = `project.${p.id}.todo-${dueBucketOf({ done: false, dueAt: t.dueAt }, now)}`; counts[k] = (counts[k] ?? 0) + 1 }
  return { shapes, counts }
}

export async function fetchFirstRunShapes(): Promise<Record<string, boolean>> {
  const viewer = await fetchViewer()
  const seen = await visibleLeadIds(viewer)
  const sees = (leadId: string | null) => !leadId || !seen || seen.has(leadId)
  const count = async (table: typeof quoteTemplates | typeof contractTemplates | typeof taskTemplates | typeof quoteTextTemplates | typeof paymentTemplates | typeof studioMaterials | typeof priceBookItems | typeof priceBookSections) =>
    Number((await db.select({ n: sql<number>`count(*)` }).from(table).where(isNull(table.deletedAt)))[0]?.n ?? 0)
  const [folderRows, leadRows, designRows, quoteRows, contractRows, taskRows, qt, ct, tt, xt, pt, mt, bi, bs] = await Promise.all([
    db.select({ library: libraryFolders.library }).from(libraryFolders).where(isNull(libraryFolders.deletedAt)),
    db.select({ id: leads.id }).from(leads).where(and(isNull(leads.deletedAt), eq(leads.direct, false))),   // (REG-911)
    db.select({ leadId: visualizerDesigns.leadId }).from(visualizerDesigns).where(isNull(visualizerDesigns.deletedAt)),
    db.select({ leadId: quotes.leadId }).from(quotes).where(and(isNull(quotes.deletedAt), isNull(quotes.archivedAt), eq(quotes.kind, 'quote'))),   // (fix-G, G-41) the Quotes tab's rows are quotes
    db.select({ leadId: contracts.leadId }).from(contracts).where(and(isNull(contracts.deletedAt), isNull(contracts.archivedAt))),
    db.select({ leadId: leadTasks.leadId }).from(leadTasks),
    count(quoteTemplates), count(contractTemplates), count(taskTemplates), count(quoteTextTemplates), count(paymentTemplates),
    count(studioMaterials), count(priceBookItems), count(priceBookSections),
  ])
  const folders = new Set(folderRows.map((f) => f.library))
  /* (REG-929) Projects: the listing's first run (and the Dashboard's rules below read the projects this member sees) */
  const projectRows = (await db.select({ id: projects.id, leadId: projects.leadId, stage: projects.stage }).from(projects).where(isNull(projects.deletedAt))).filter((p) => sees(p.leadId))
  /* (the bug-hunt 2026-11-21, R2-1) a lead's own keys — its list tabs, the Overview's empty cards, the brief's Show more, its project, Marketing's
     header, its to-do counts and Quotes pills — are seeded by the lead's own layout for the lead in the address (`fetchLeadGhostSeed`); the
     shell carried them for every visible lead on every page. (the bug-hunt 2026-11-21, FX2's question 6) …and a project's — its Tasks / Files
     first runs, its Money band, its Overview's Open to-dos — by the project's own layout (`fetchProjectGhostSeed`): the shell carried one set for
     every visible project on every page */
  const empty = (n: number, library: string) => n === 0 && !folders.has(library)
  return {
    /* (To-dos round 2, 2026-11-20 — D12) a record's empty To-dos offers this member's usual to-dos: its ghost draws the card's third button */
    [USUAL_SHAPE_KEY]: await offersUsual(viewer.id, viewer.role).catch(() => false),
    'role.accounting': isAccounting(viewer.role),   // (parity map, PR-022) the ghosts of Accounting's own pages (project · To do · Settings) — `useViewerShape`
    'role.marketing': isMarketing(viewer.role),   // (S44O — call C6) Marketing's own pages: Settings' Lead management alone, a lead's strip without Quotes · Contracts · Meetings, the Dashboard's one tile
    /* (pending modules S08) Settings › Studio opens on Set up your studio for this member (an Owner or an Admin, while it shows by itself), or
       would when they ask for it from ⌘K (`role.runs`) — its ghost draws the list first */
    'role.setup': (await setupModeFor(viewer).catch(() => null)) !== null,
    'role.runs': runsStudio(viewer.role),
    /* (pending modules S41b-1) Who sees costs and margins: the Owner changes it (its card's read-only line for anyone else), and the pages with
       cost columns draw them only for a member who sees costs */
    'role.owner': viewer.role === 'Owner',
    'role.costs': seesCost(viewer),
    /* (pending modules S22) the Dashboard draws Workload for whoever sees the team's load (Owners, Admins, Managers — its tiles are a
       Manager's three then) and Site updates for an Owner or an Admin once one went out in the last fortnight */
    /* (S42 audit A-07 · A-16) …and only when Workload has a line to draw: a running project, or someone it lists (a Designer, a Manager —
       a Manager always lists themselves); a new studio's first day has neither */
    'dashboard.team': seesTeam(viewer.role) && (viewer.role === 'Manager' || projectRows.some((p) => p.stage !== 'completed') || Number((await db.select({ n: sql<number>`count(*)` }).from(members).where(and(eq(members.isActive, true), inArray(members.role, ['Designer', 'Manager']))))[0]?.n ?? 0) > 0),
    /* (the Dashboard redesigned, 2026-10-26 — lane D1) the page's shape for its loader: a Manager's page (the leads' three figures, the team's
       cards), the cards this member hid for themselves, whether Projects and On site have something to draw (`dashboardSeed`) */
    'dashboard.manager': viewer.role === 'Manager',
    ...(await dashboardSeed(viewer, projectRows.filter((p) => p.stage !== 'completed').map((p) => p.leadId), seen).catch(() => ({}))),
    /* (S42 audit A-06 · A-16) MY TASKS draws its rows or its one quiet row; Needs you draws one row on a studio with nothing in it yet */
    'dashboard.mytasks': (await myOpenTasks(viewer.id, seen).catch(() => [])).length > 0,
    'dashboard.quiet': projectRows.length === 0 && !leadRows.some((l) => sees(l.id)),
    projects: projectRows.length === 0,   // (REG-929)
    leads: !leadRows.some((l) => sees(l.id)),
    'lib.viz-designs': empty(designRows.filter((d) => sees(d.leadId)).length, 'visualizer'),
    'tools.quotes': !quoteRows.some((q) => sees(q.leadId)),
    'tools.contracts': !contractRows.some((c) => sees(c.leadId)),
    tasks: !taskRows.some((t) => sees(t.leadId)),
    /* (pending modules S46C · M3) the Tasks page's approvals line, for a browser's first visit: the approvals the rail already counts (the
       Dashboard's Needs your OK rows for quotes, templates, the Price book, AI credits and Finance's To approve); a project's own OK asks are the
       page's to add — the browser remembers what the page drew from then on */
    'tasks.approvals': await railBadges().then((b) => ['tools', 'company:templates', 'company:price-book', 'company:plan', 'company:finance'].some((k) => (b[k] ?? 0) > 0)).catch(() => false),
    'lib.quote-templates': empty(qt, 'quotes'),
    'lib.contract-templates': empty(ct, 'contracts'),
    'lib.task-templates': empty(tt, 'tasks'),
    'lib.text-templates': empty(xt, 'texts'),
    'lib.payment-templates': empty(pt, 'payments'),
    'lib.materials': empty(mt, 'materials'),
    'lib.price-book-items': empty(bi, 'book-items'),
    'lib.price-book-sections': empty(bs, 'book-sections'),
    /* (calm-build regression fix F — D's request) Price book › My Items' to-do chip (a proposal waiting) for a browser's first loader, as the page's
       reveal draws it: a proposed, live item this member sees (`itemVisible` — the page's own rule); price-book-ghost.tsx reads it */
    'lib.price-book-items.todo': await db.select({ status: priceBookItems.status, createdBy: priceBookItems.createdBy }).from(priceBookItems)
      .where(and(eq(priceBookItems.status, 'proposed'), isNull(priceBookItems.deletedAt)))
      .then((rows) => rows.some((r) => itemVisible(viewer, r))).catch(() => false),
    /* (pending modules S17) whether each library's top level opens on a Folders row — its gallery ghost draws one only then (Templates ›
       Schedules has none, and its ghost drew two folders over the cards) */
    ...Object.fromEntries(Object.entries(LIBRARY_OF).map(([key, library]) => [`lib.${key}.folders`, folders.has(library)])),
    /* (pending modules S24) the Marketplace opens on its empty card while the feed holds no brand, and draws its banners' strip only when
       the feed has a banner in its window */
    ...(await marketplaceShape()),
    /* (pending modules S25) Market Insights opens on its empty card while the editors' feed holds no article, draws the featured card when one is
       featured, and the sample note while the demo's own articles are there */
    ...(await insightsShape()),
    /* (pending modules S37) Company › Profile's Listed on Qanvast card lands in its state (listed · waiting · changes asked · a listing made
       before OpenMaison), and Company › Integrations' Qanvast chip with it */
    ...(await listingShape()),
    /* (S42E, E-07) Lead credits' closures footnote says the stand-in's rule while the stand-in answers — its ghost draws the same words */
    'qanvast.standIn': qanvastAccountIsStandIn(),
    /* (REG-4867 — the pending calls build 2026-11-03, c02-r73) Qanvast Ops › Hangouts' Demo chip beside the search while the events are the
       demo's samples (the page's own `data.sample`) — its ghost draws the same chip */
    'hangouts.sample': await db.select({ id: hangoutEvents.id }).from(hangoutEvents).where(eq(hangoutEvents.sample, true)).limit(1).then((r) => r.length > 0).catch(() => false),
    /* (S43D, F2-01 — S17's "left as data") Finance › Commission draws its asks for another rate under the tiles while one is open */
    ...(await commissionAsksSeed(viewer).catch(() => ({}))),
    /* (pending modules S46B, M1) Projects › Tickets: its first run (no ticket on a project this member sees — the empty card) and its header's
       New ticket (some project this member may raise one on) — the page's own rules (`fetchStudioTickets`, `ticketRaise`) */
    'studio-tickets': !(await db.select({ leadId: projects.leadId }).from(projectTickets).innerJoin(projects, eq(projects.id, projectTickets.projectId))
      .innerJoin(leads, eq(leads.id, projects.leadId)).where(and(isNull(projects.deletedAt), isNull(leads.deletedAt))).catch(() => [])).some((t) => sees(t.leadId)),
    'tickets.new': !!(await ticketRaise(viewer).catch(() => null)),
    /* (pending modules S46B) Tools › Meeting Copilot for a browser that hasn't seen it: its first run and the to-do chips it opens with (Briefs to
       save · Notes to write up) — `fetchStudioMeetings`' rows and lead-meetings.tsx's counts, under the keys the page remembers (S42 C-19) */
    ...(await studioMeetingsSeed(sees).catch(() => ({}))),
    /* (responsive audit 2026-10-23, W6 — W5-33) Tools › Quotes' and each lead's Quotes tab's to-do pills, for a loader that streams before the page:
       the page's own counts (`quoteTodoCounts`), under the keys the page remembers — the ghost draws the line they take */
    ...(await quoteTodosSeed(sees, viewer).catch(() => ({}))),
    /* (S45B · H-UHD-2) Finance › Vendors shows its *Contractors* chip while an active vendor works on site — the ghost draws the same four */
    /* (REG-7466) Studio notifications says "n members have no mobile number" while WhatsApp is on for some area — its ghost draws the line */
    ...(await noMobileSeed().catch(() => ({}))),
    'fin.contractors': await db.select({ n: sql<number>`count(*)` }).from(vendors)
      .where(and(eq(vendors.isContractor, true), eq(vendors.isActive, true), isNull(vendors.mergedInto)))
      .then((r) => Number(r[0]?.n ?? 0) > 0).catch(() => false),
  }
}

/** (REG-7466) The page's own rule (notifications-settings.tsx `whatsappOn` · `noMobile`): some event in the bell with its WhatsApp on, the plan
    sending WhatsApp, and active members with no mobile number. The seed is flags, so the count rides in the key (`notifications.noMobile.<n>`):
    the line's words are the page's, number and all. */
async function noMobileSeed(): Promise<Record<string, boolean>> {
  const rules = await fetchNotificationRules()
  const on = EVENTS.some((e) => !IN_APP_ONLY.has(e.key) && rules.channels[e.key]?.in_app && rules.channels[e.key]?.whatsapp)
  if (!on || await requirePlan('whatsapp_notifications')) return {}
  const n = Number((await db.select({ n: sql<number>`count(*)` }).from(members).where(and(eq(members.isActive, true), sql`coalesce(trim(${members.phone}), '') = ''`)))[0]?.n ?? 0)
  return n > 0 ? { [NO_MOBILE_SHAPE(n)]: true } : {}
}

/** (the Dashboard redesigned, 2026-10-26 — lane D1) The Dashboard's shape for its loader, by the cards' own rules read light: the cards a member
    hid for themselves (his Q-06, `dashboard.hidden.<card>`); whether Projects has a line to draw (D3's `fetchProjectsHealth`: an open project
    this member sees — their own for a Designer, and for an Owner's or Admin's remembered Mine); whether On site has the week's photos (D3's
    `siteThisWeek`, the card's own rule); whether Your day's week has anything in it (`dashboard.week`: one of the member's open tasks due by
    the week's end or late, or one of their meetings planned in it — D3's `fetchDay` read light; Accounting's week of money is left to the
    page's memory). A browser that has seen the page draws what it held last instead (`CARD_COUNT_KEYS`). */
async function dashboardSeed(viewer: Awaited<ReturnType<typeof fetchViewer>>, openLeadIds: string[], seen: Set<string> | null): Promise<Record<string, boolean>> {
  const [m] = await db.select({ prefs: members.dashboardPrefs }).from(members).where(eq(members.id, viewer.id)).limit(1)
  const prefs = parsePrefs(m?.prefs ?? null)
  const cards = cardsFor(viewer.role)
  const ownOnly = runsStudio(viewer.role) ? prefs.scope === 'mine' : viewer.role !== 'Manager'
  const projectsShown = cards.includes('projects') && openLeadIds.length > 0 && (!ownOnly || Number((await db.select({ n: sql<number>`count(*)` }).from(leadAssignees)
    .where(and(eq(leadAssignees.memberId, viewer.id), inArray(leadAssignees.leadId, openLeadIds))))[0]?.n ?? 0) > 0)
  const site = cards.includes('site') && await siteThisWeek(viewer).catch(() => false)
  const weekEnd = studioDayBegan(Date.now(), 7)   // (Vicky's pending calls 2026-11-25, R10-7) the studio's week
  const week = isAccounting(viewer.role) || (await myOpenTasks(viewer.id, seen).catch(() => [])).some((t) => t.dueAt && t.dueAt.getTime() < weekEnd)
    || (await db.select({ leadId: meetings.leadId, memberIds: meetings.memberIds, createdBy: meetings.createdBy }).from(meetings)
      .where(and(isNull(meetings.deletedAt), eq(meetings.status, 'planned'), gte(meetings.startsAt, new Date(weekEnd - 7 * 86_400_000)), lt(meetings.startsAt, new Date(weekEnd)))).catch(() => []))
      .some((r) => (!seen || seen.has(r.leadId)) && (idsOf(r.memberIds).includes(viewer.id) || r.createdBy === viewer.id))
  /* (the Dashboard's closing pass, 2026-10-26) a browser's first visit has no memory of the Since chips (`dashboard.since` = none): an Accounting
     member's page holds none on the demo (no leads, no site, no articles — only a client's word that they paid), so their first ghost draws no
     Since row; every other role's page has news and draws it. A browser that has seen the page draws what it held (its own memory).
     (the calm pass 2026-10-26 — lane C1) The news is the greeting line's one link now, no row of chips: the same seed says whether the ghost's
     line carries the link's words. */
  /* (the calm Dashboard 2026-11-21 — Arrange cards) …and the member's own order of the cards, where they gave one — the ghost draws the cards
     where the page will (lib/dashboard/arrange.ts `arrangeSeed`; an order never changed sends nothing, and the ghost draws the studio's) */
  const order = arrangeSeed(prefs.columns ? columnsOf(cards, prefs.columns) : null, prefs.line ? lineOf(cards, prefs.line) : null)
  return { ...Object.fromEntries(HIDEABLE.map((k) => [`dashboard.hidden.${k}`, prefs.hidden.includes(k)])), 'dashboard.projects': projectsShown, 'dashboard.updates': site, 'dashboard.week': week, 'dashboard.since': isAccounting(viewer.role), ...order }
}

/** (S43D, F2-01) Whether Finance › Commission opens with its asks band — the page's own rule (`fetchCommissions`: whoever sees the books reads every
    open ask, *Asks for another rate*; a member their own, *Your asks*), keyed by which of the two it is so a member's answer never stands for the
    studio's. The ghost reads it with `useFirstRunShape` — what this browser saw last wins, as C-18's Money band. */
async function commissionAsksSeed(viewer: { id: string; role: string }): Promise<Record<string, boolean>> {
  const runs = seesBooks(viewer.role)
  const open = notInArray(commissionRequests.status, ['approved', 'declined', 'withdrawn'])   // `askRecord`: anything else reads as open
  const rows = await db.select({ n: sql<number>`count(*)` }).from(commissionRequests).where(runs ? open : and(open, eq(commissionRequests.memberId, viewer.id)))
  return { [commissionAsksShape(runs)]: Number(rows[0]?.n ?? 0) > 0 }
}

async function studioMeetingsSeed(sees: (leadId: string | null) => boolean): Promise<Record<string, boolean>> {
  const ids = (await db.select({ id: leads.id }).from(leads).where(isNull(leads.deletedAt))).map((l) => l.id).filter((id) => sees(id))
  const rows = await meetingRows(ids)
  const now = Date.now()
  const waits = rows.map((r) => standingOf(r, now).waits)
  return { meetings: rows.length === 0, 'meetings.save': waits.includes('save'), 'meetings.write': waits.includes('write') }
}

/** (responsive audit 2026-10-23, W6 — W5-33) Whether a Quotes list opens with each to-do pill — Waiting for my approval · Waiting on client ·
    Expiring this week — by the list's own rules (lib/leads/quote-filters.ts `quoteTodoCounts`, the sent-to-client dates as fetchStudioQuotes reads
    them, the approvals only for an approver while the studio asks), under `<key>.approval|waiting|expiring`. Tools › Quotes' (`tools.quotes`) is
    the shell's; a lead's Quotes tab's (`lead.<id>.quotes`) its own layout's (`fetchLeadGhostSeed` — the bug-hunt 2026-11-21, R2-1). */
async function quoteTodoPills(key: string, rows: (typeof quotes.$inferSelect)[], viewer: { id: string; role: string }): Promise<Record<string, boolean>> {
  const sent = await sentToClientDates(rows)
  const list: QuoteListRow[] = rows.map((q) => ({ ...q, sentToClientAt: sent.get(q.id) ?? null }))
  const approves = (await fetchQuoteApproval()) === 'required' ? { id: viewer.id, approver: await isApprover(viewer.id, viewer.role) } : false   // (UAT round 2026-11-01, item 7) what waits on this viewer
  const c = quoteTodoCounts(list, Date.now(), approves)
  return { [`${key}.approval`]: c.approval > 0, [`${key}.waiting`]: c.waiting > 0, [`${key}.expiring`]: c.expiring > 0,
    [`${key}.grades`]: rows.some((q) => !!gradeFigures(q)) }   // (the bug-hunt 2026-11-21 — FX2's question 4) a quote offering two grades widens Total
}
async function quoteTodosSeed(sees: (leadId: string | null) => boolean, viewer: { id: string; role: string }): Promise<Record<string, boolean>> {
  const rows = (await db.select({ quote: quotes }).from(quotes).innerJoin(leads, eq(leads.id, quotes.leadId))
    .where(and(isNull(quotes.archivedAt), isNull(quotes.deletedAt), isNull(leads.deletedAt), eq(quotes.kind, 'quote')))).map((r) => r.quote).filter((q) => sees(q.leadId))
  return quoteTodoPills('tools.quotes', rows, viewer)
}

async function marketplaceShape(): Promise<Record<string, boolean>> {
  const now = Date.now()
  const [brands, banners] = await Promise.all([
    db.select({ n: sql<number>`count(*)` }).from(marketplaceBrands).where(isNull(marketplaceBrands.removedAt)),
    db.select({ s: marketplaceBanners.startsAt, e: marketplaceBanners.endsAt }).from(marketplaceBanners),
  ])
  return { marketplace: Number(brands[0]?.n ?? 0) === 0, 'marketplace.banners': banners.some((b) => (!b.s || b.s.getTime() <= now) && (!b.e || b.e.getTime() >= now)) }
}

async function insightsShape(): Promise<Record<string, boolean>> {
  const rows = await db.select({ featured: marketInsights.featured, sample: marketInsights.sample }).from(marketInsights).where(isNull(marketInsights.removedAt))
  return { 'market-insights': rows.length === 0, 'market-insights.featured': rows.some((r) => r.featured), 'market-insights.samples': rows.some((r) => r.sample) }
}

/**
 * (round 6 2026-11-22 — pm2-s27's ghosts, Vicky: "go with your recommendations") A Hangout's page, its own layout's seed
 * (app/qanvast-ops/hangouts/[eventId]/layout.tsx): how many people booked a chat — How it went sets that sentence under its tiles ("2 people
 * booked a chat — each one a lead. See them in Leads"), and its ghost sets the same sentence in its own words, so it wraps where the page's does
 * at every width (it drew two lines on a phone, where the shorter sentence now takes one at 390). The count is `hangoutLeadIds`', the line's own.
 * Nothing for a member the page refuses.
 */
export async function fetchHangoutGhostSeed(eventId: string): Promise<{ counts: Record<string, number>; words: Record<string, string> }> {
  const { refusesPath } = await import('@/lib/leads/visibility')
  if (await refusesPath(`/qanvast-ops/hangouts/${eventId}`)) return { counts: {}, words: {} }
  const { hangoutLeadIds } = await import('@/lib/hangouts/queries')
  const [ids, ev] = await Promise.all([hangoutLeadIds(eventId), db.select({ name: hangoutEvents.name }).from(hangoutEvents).where(eq(hangoutEvents.id, eventId)).limit(1)])
  /* (the consistency round 2026-11-25, the landing) its name — the header's title, which wraps to two lines on a phone (F1, A3-06), so the ghost wraps
     where the page does */
  return { counts: ids ? { [`hangout.${eventId}.leads`]: ids.size } : {}, words: ev[0]?.name ? { [`hangout.${eventId}.title`]: ev[0].name } : {} }
}

/**
 * (round 6 2026-11-22 — pm2-s27's ghosts) A homeowner's own Hangout page, its own layout's seed (app/hangout/[token]/[reg]/layout.tsx; the token
 * pair is the permission, as the page's): the shape its first chat opens in — a press ("I’m at the table") or the fine line under it, the notes link,
 * the designer's card in full or compact, their work — and the record's own sentences (the event's name and facts, the title, the chat's head,
 * its status, the designer's lines), so its loader and its reveal draw the page's lines where the page's wrap, at every width and whoever meets them. The words are the
 * page's own functions' (public-words.ts) over the page's own read (`fetchHangoutOwnOnce`, once a request).
 */
export async function fetchHangoutOwnGhostSeed(token: string, reg: string): Promise<{ shapes: Record<string, boolean>; counts: Record<string, number>; words: Record<string, string> }> {
  const none = { shapes: {}, counts: {}, words: {} }
  const { fetchHangoutOwnOnce } = await import('@/lib/hangouts/queries')
  const d = await fetchHangoutOwnOnce(token, reg).catch(() => null)
  if (!d || d.state !== 'ok') return none
  const { cancelledLine, notesLine, ownChatTitle, ownFine, ownStatus, ownTitle } = await import('@/components/hangouts/public/public-words')
  const { yearsLine } = await import('@/lib/portfolio/model')
  const m = d.meetings[0]
  const words: Record<string, string> = { 'hangout.own.title': ownTitle(d, false), 'hangout.own.client': d.client,
    /* the event's card: its name over the title, when (the days, the hours under them) · where (the venue, the address under it) */
    'hangout.own.event': d.event.name, 'hangout.own.days': d.event.daysLine, 'hangout.own.hours': d.event.hoursLine, 'hangout.own.venue': d.event.venue }
  if (d.event.address) words['hangout.own.address'] = d.event.address
  const shapes: Record<string, boolean> = { 'hangout.own.seeded': true, 'hangout.own.contact': !!d.studio.whatsapp }
  if (!m) words['hangout.own.cancelled'] = cancelledLine(d)
  else {
    words['hangout.own.chat'] = ownChatTitle(m, d)
    const status = ownStatus(m, d); if (status) words['hangout.own.status'] = status
    const fine = ownFine(m, d); if (fine) words['hangout.own.fine'] = fine
    if (m.notesHref) words['hangout.own.notes'] = notesLine(m)
    shapes['hangout.own.press'] = m.canStart
    const card = m.designer
    shapes['hangout.own.designer'] = !!card
    if (card) {
      const compact = m.status === 'completed'
      shapes['hangout.own.compact'] = compact
      shapes['hangout.own.work'] = !compact && card.work.length > 0
      words['hangout.own.name'] = card.name
      words['hangout.own.role'] = [card.title, yearsLine(card.years)].filter(Boolean).join(' · ')
      if (card.knownFor.length) words['hangout.own.known'] = `Known for ${card.knownFor.join(' · ')}`
      if (card.bio && !compact) words['hangout.own.bio'] = card.bio
    }
  }
  return { shapes, counts: { 'hangout.own.chats': d.meetings.length }, words }
}
