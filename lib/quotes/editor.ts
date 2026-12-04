import 'server-only'   // (REG-286) libSQL must never reach the browser bundle: every client import of this module is `import type`
import { and, asc, eq, inArray, isNull, ne } from 'drizzle-orm'
import type { CountersignView } from '@/lib/contracts/countersign-server'   // (UAT round 2026-11-01, rows 621 · 623)
import type { PaperCountersign } from '@/lib/contracts/countersign'
import { db } from '@/lib/db'
import { leadAssignees, leadFiles, leads, members, priceBookChanges, priceBookItems, priceBookSections, quoteFiles, quoteTemplates, quoteItemComments, quoteItems, quotePayments, quoteTextTemplates, quoteVersions, quotes, type LeadFile, type Member, type PriceBookItem, type PriceBookSection, type Quote, type QuoteItem, type QuoteItemComment, type QuotePayment, type QuoteTextTemplate, type QuoteVersion } from '@/lib/db/schema'
import { withYou } from '@/lib/db/session'   // (pending modules S43A) "you" = this request's member
import { fetchNumbering, fetchQuoteApproval, fetchQuoteRules, fetchStudio, fetchTrades, fetchUnits, isApprover, fetchPropertyTypes } from '@/lib/settings/queries'
import { isCommercialType } from '@/lib/leads/enums'   // (UAT round 2026-11-02, row 655)
import { deriveQuoteActivity, type QuoteEvent } from '@/lib/quotes/activity'
import { fetchPaymentAskView, fetchPaymentChanges } from '@/lib/quotes/payment-changes-server'   // (UAT round 2026-11-01, rows 554 · 642)
import type { PaymentAskView } from '@/lib/quotes/payment-changes'
import type { QuoteApproval, QuoteRules, RevisionMark, Studio } from '@/lib/settings/types'
import { fetchBrand, fetchQuoteTemplateState, type QuoteTemplateState, reviveSnapshot } from '@/lib/templates/queries'
import type { BrandKit, StudioDetails } from '@/lib/templates/model'
import { fetchPaymentSplits } from '@/lib/company/payment-templates'
import type { PaymentSplit } from '@/lib/quotes/payments'
import { diffQuoteItems, type Diffable } from '@/lib/quotes/diff'
import { fetchViewer } from '@/lib/leads/visibility'
import { quoteReach } from './review-reach'   // (Cut 9 2026-11-07 — G1)
import { itemPickable, runsBook } from '@/lib/company/price-book-rules'
import { fetchQuoteContract, type QuoteContract } from './contract-link'
import { fetchFolders } from '@/lib/company/folders'
import { projects } from '@/lib/db/schema'
import { moneySummaryOf } from '@/lib/projects/money-queries'
import { mayChangeProject } from '@/lib/projects/policy'   // (Round 19, ASK-E) who may start a variation order
import { isApprovedVariation } from '@/lib/projects/money'
import { marksVariationApproved } from '@/lib/projects/invoices-model'
import { completedBlock } from '@/lib/projects/handover-model'
import type { FolderNode } from '@/lib/folders'
import { bookItemsFor, docDataFor, linesFor, pricedFor, sectionFor, sightOf, snapshotFor } from '@/lib/quotes/cost-sight'   // (pending modules S41b-1)
import { parseSavedSection } from '@/lib/quotes/items-model'
import { confirmClosure } from './confirm-close'   // (UAT round 2026-11-01, rows 514 · 515)
import { fetchHomeAreas } from '@/lib/areas/queries'   // (UAT round 2026-11-01, wave B — item 2)
import type { HomeAreas } from '@/lib/areas/model'
import type { LinkClosure } from './confirm'
import type { TwoGradesRule } from './grades'
import { revisedRows, sentRowOf } from './versions'   // (Yash's designs 2026-11-05, B16)

/* Quote editor (1271:40301) — one loader for the page: the quote, its lead, the lead's other quotes (the title chevron
   switches between them), the studio's members (Prepared by) and the lifecycle setting that decides what Send does. */

export type EditorLead = { id: string; name: string; phone: string; email: string | null; propertyType: string; propertyAddress: string | null; estimatedStartDate: Date | null; /** (UX audit Q1) the lead's stage — a quote with the client on a lead before Quote Sent offers the move */ stage: string; /** (pending modules S05) a commercial client's company and UEN — the client pane prints them */ companyName?: string | null; companyUen?: string | null
  /** (UAT round 2026-11-02, row 655) its property type is commercial work, by the studio's own word — the client pane prints the company then */ commercial?: boolean }
export type QuoteSibling = { id: string; number: string; title: string; status: string }
/** (Projects round 5, F-06) A variation order's project: the editor's crumb, its words ("Change to the contract") and the contract it moves. */
export type QuoteVariation = {
  /** (Round 19, ASK-E) null for an order made on the signed quote before any project exists — it joins the project when one is made */
  projectId: string | null; projectName: string | null; projectNumber: string | null; /** the contract value without this order */ contractMinor: number; approved: boolean
  /** (Round 19, ASK-E) the quote it changes — the editor's context line names it ("A change to OM-10010 (signed S$ 5,396)…") */
  from?: { id: string; number: string; signedMinor: number } | null
  /** (fix-D, D-08) the signed quote's number it changes — its print says "to contract OM-…" */ contractNumber?: string | null
  /** (REG-1066, F-07) Whether the viewer records a client's approval given outside the link (an Owner or an Admin) — the status pill's
      Confirmed opens *Mark as approved by the client* for them and says the rule to anyone else. */
  marks: boolean
  /** (REG-1066 · REG-1022) The project is completed — its money, and so this order's approval, stay as they are (the rule's words). */
  locked: string | null
  /** (gaps build B, item 7 — 1.0 G-149) the order's "Reason for the change", printed under its title */
  reason?: string | null
  /** (gaps build B, item 14) the studio's invoice paper the order prints (its notes and terms block), null when it says nothing */
  paper?: { header: string; footer: string; termsTitle: string; terms: string; /* (parity map, MI-065) */ acceptance?: { title: string; text: string } | null; accent?: string | null } | null
}
export type { QuoteContract }
export type QuoteEditorData = {
  /** (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`) The viewer reads this quote only because it waits on their answer (lib/quotes/review-reach.ts): every section
      reads only, nothing on its lead opens, and the page's one write is Approve · Request changes. Absent for everyone else. */
  reviewOnly?: boolean
  /** (UAT round 2026-11-01, rows 621 · 623) the countersign: whether it waits (and on whom), the client's yes, the company's stamp, the viewer's
      saved signature — the bar and the dialog's; and the studio's half as the client view pane prints it */
  countersign?: CountersignView | null
  countersignPaper?: PaperCountersign | null
  /** (UAT round 2026-11-01, rows 514 · 515) its client link is closed — another quote on the lead was confirmed or signed since it last went out */
  linkClosed?: LinkClosure | null
  /** (pending modules S41b-1 — 1.0's Cost & Margin Visibility) Whether the viewer sees cost, mark-up and margin (Settings › Roles & access ›
      Who sees costs and margins). When not, every line, book item, saved section and kept version below was sent with its cost folded into
      its price (lib/quotes/cost-sight.ts) and the screens leave out what they would draw from cost. */
  costs: boolean
  contract: QuoteContract | null
  /** (REG-652, price book parity Q-03) Whether the viewer changes the price book — My Sections are theirs to save to. */
  runsBook: boolean
  /** (REG-627, parity Q-30) The team's comments on the quote's lines, oldest first. */
  lineComments: QuoteItemComment[]
  quote: Quote
  lead: EditorLead
  siblings: QuoteSibling[]
  members: Member[]
  me: Member | null
  quoteApproval: QuoteApproval
  /** (REG-584 · 589 · 590) The studio's quote rules, and whether the signed-in member may approve. */
  rules: QuoteRules
  canApprove: boolean
  /** (REG-595) Since the last kept version: how many lines were added, removed and changed — Version History's word. */
  changes: { added: number; removed: number; changed: number } | null
  /** (UX audit Q10) The last kept version's lines (what the diff reads) — the Items table tints what changed since, live as it is edited. */
  prevLines: Diffable[] | null
  /** (UAT round 2026-11-01, wave A — item 5) The studio's revision mark on a quote number (Settings › Quotes & pricing › Quote numbers) — a first
      version names its next one R1 when the studio adds one; a revision reads it off its own number. */
  revisionMark?: RevisionMark
  /** Items section (REG-415): the quote's lines, the studio's price book ("My Items") and the studio record. */
  items: QuoteItem[]
  priceBook: PriceBookItem[]
  /** (REG-566) The studio's saved sections — the Add Item popover's My Sections. */
  priceBookSections: PriceBookSection[]
  /** (RBI2 — Yash's INV-119) The names a line's source points at — the templates and the Price book sections its lines came from — by id. */
  sourceNames?: Record<string, string>
  /** (RBI2 — Yash's INV-112) When each Price book item a line is linked to last moved its cost or markup (its History), else when it was made. */
  bookPriceAt?: Record<string, number>
  /** (REG-561) The studio's trades (Settings › Quotes) — the Category menu's base list. */
  trades: string[]
  /** (S44I — M9) the studio's own units (Settings › Quotes & pricing › Units) */
  units: string[]
  /** (UAT round 2026-11-01 — item 6b) Each trade's default markup (Settings › Trades) — only for a member who sees costs; empty otherwise (a
      default % beside a price would give the cost away). */
  tradeMarkups: Record<string, number>
  /** (Cut 8 2026-11-05 — c5) the lead's other open quotes and who issues each — Issued by asks before switching them too (lib/quotes/entity-switch.ts) */
  entityPeers: import('@/lib/quotes/entity-switch').EntityPeer[]
  /** (S44I — NB-06) the project this quote is the base of — its issuing entity stays */
  billsProject: { /** (Yash's designs 2026-11-05, B13) the helper's Open P-… link */ id: string; number: string; from: string } | null
  /** (REG-618, parity Q-25) The lead's members — "Prepared by: every member on the lead" in the live client view. */
  teamIds: string[]
  /** (Round 19, ASK-E) the viewer may start a variation order from this quote (Money's row "Start a variation order") — the ⋮'s Variation order row */
  startsVo: boolean
  /** (REG-565) The quote's earlier versions, newest first — the header's Version History. (Yash's designs 2026-11-05, B16) Revise's rows only: one
      per version the quote moved past — what every reader that counts versions reads. */
  versions: QuoteVersion[]
  /** (B16 — his INV-189) The version still being worked on, as it first went to the client — Version History's "Version 1 · sent" row, until
      Revise keeps that version itself; null when it hasn't gone out (or went out before such a row was kept). */
  sentVersion?: QuoteVersion | null
  studio: Studio
  /** The lead's files (not trashed) — the Add Image modal's "Your files" (1271:41016). */
  files: LeadFile[]
  /** Payment Schedule (1238:29290, REG-418): the quote's milestones in order. */
  payments: QuotePayment[]
  /** Files section (1238:32938, REG-419): the lead's files this quote carries, in the order they were attached. */
  quoteFiles: LeadFile[]
  /** Terms and Conditions · Additional Notes (REG-420): the studio's template library, both kinds — the live ones (REG-538). */
  textTemplates: QuoteTextTemplate[]
  /** (REG-538) The Payment Schedule's presets ▾: the studio's payment templates (Company › Templates › Payments), presets first. */
  paymentSplits: PaymentSplit[]
  /** Activity (REG-421): the quote's trail, newest first. */
  activity: QuoteEvent[]
  /** (REG-489) The published templates General Info can pick, and the one this quote prints through with its pinned version. */
  templateState: QuoteTemplateState
  /** (REG-497) The brand kit and company details the live client view draws with. */
  brand: BrandKit
  studioDetails: StudioDetails
  /** (REG-664) The folders of the libraries this page picks from — My Templates (T&Cs & Notes), the payment presets, the Price book's two tabs. */
  libraryFolders: { texts: FolderNode[]; payments: FolderNode[]; bookItems: FolderNode[]; bookSections: FolderNode[] }
  /** (Projects round 5) Set when the quote is a variation order (`quotes.kind` 'variation'); null for every other quote. */
  variation?: QuoteVariation | null
  /** (UAT round 2026-11-01, rows 554 · 642) the quote's ask to change a locked payment schedule, as this member sees it */
  paymentAsk: PaymentAskView
  /** (UAT round 2026-11-01, wave B — item 2) the home's areas key — its lead's rooms and measures (a variation order reads its project's lead) */
  home: HomeAreas
  /** (UAT round 2026-11-01, wave C — item 1) Settings › Quotes & pricing › Two grades — whether the Items card offers *Offer two grades*, with the
      studio's names and graded trades. (The quote's own offer and the client's pick are on `quote`: `grades_json` · `grade_pick`.) */
  twoGrades: TwoGradesRule
  now: number
}

export async function fetchQuoteEditor(quoteId: string): Promise<QuoteEditorData | null> {
  const [quote] = await db.select().from(quotes).where(and(eq(quotes.id, quoteId), isNull(quotes.deletedAt)))
  if (!quote) return null
  const viewer = await fetchViewer()
  /* (REG-625, parity §8.2 · E-135) Who sees leads reaches the quote's own URL: not your lead, not your quote — (Cut 9 — G1) unless it waits on your answer */
  const reach = await quoteReach(viewer, quote)
  if (!reach) return null
  const reviewOnly = reach === 'review'
  const [leadRows, siblings, team, quoteApproval, items, priceBook, studio, files, payments, attachedRows, textTemplates, templateState, brandSetting, paymentSplits, sections, trades, keptRows, rules] = await Promise.all([
    db.select({ id: leads.id, name: leads.name, phone: leads.phone, email: leads.email, propertyType: leads.propertyType, propertyAddress: leads.propertyAddress, estimatedStartDate: leads.estimatedStartDate, stage: leads.stage, companyName: leads.companyName, companyUen: leads.companyUen }).from(leads).where(eq(leads.id, quote.leadId)),
    db.select({ id: quotes.id, number: quotes.number, title: quotes.title, status: quotes.status }).from(quotes)
      .where(and(eq(quotes.leadId, quote.leadId), isNull(quotes.archivedAt), isNull(quotes.deletedAt), eq(quotes.kind, quote.kind === 'variation' ? 'variation' : 'quote'))).orderBy(asc(quotes.createdAt)),   // (Projects round 5) a variation order switches among its project's
    db.select().from(members).then(withYou),
    fetchQuoteApproval(),
    db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(asc(quoteItems.position), asc(quoteItems.createdAt)),
    db.select().from(priceBookItems).where(isNull(priceBookItems.deletedAt)).orderBy(asc(priceBookItems.name)),
    fetchStudio(),
    db.select().from(leadFiles).where(and(eq(leadFiles.leadId, quote.leadId), isNull(leadFiles.deletedAt))).orderBy(asc(leadFiles.createdAt)),
    db.select().from(quotePayments).where(eq(quotePayments.quoteId, quoteId)).orderBy(asc(quotePayments.position), asc(quotePayments.createdAt)),
    db.select({ file: leadFiles, at: quoteFiles.createdAt }).from(quoteFiles).innerJoin(leadFiles, eq(leadFiles.id, quoteFiles.fileId)).where(and(eq(quoteFiles.quoteId, quoteId), isNull(leadFiles.deletedAt))).orderBy(asc(quoteFiles.createdAt)),
    db.select().from(quoteTextTemplates).where(isNull(quoteTextTemplates.deletedAt)).orderBy(asc(quoteTextTemplates.createdAt)),
    fetchQuoteTemplateState(quote),
    fetchBrand(),
    fetchPaymentSplits(),
    db.select().from(priceBookSections).where(isNull(priceBookSections.deletedAt)).orderBy(asc(priceBookSections.name)),
    fetchTrades(),
    db.select().from(quoteVersions).where(eq(quoteVersions.quoteId, quoteId)).orderBy(asc(quoteVersions.version)),
    fetchQuoteRules(),
  ])
  /* (Yash's designs 2026-11-05, B16) Revise's rows are the versions; the version still being worked on may also have its sent copy */
  const versions = revisedRows(keptRows)
  const sentRow = sentRowOf(keptRows, quote.version)
  const assignees = await db.select({ memberId: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, quote.leadId))
  const units = (await fetchUnits()).units   // (S44I — M9) the studio's own units, every unit picker's list
  const tradeMarkups = sightOf(viewer).costs ? await (await import('@/lib/settings/trade-markups')).fetchTradeMarkups(trades.trades) : {}   // (UAT round 2026-11-01 — item 6b)
  const bills = quote.kind === 'variation' ? null : await (await import('@/lib/quotes/bills-project')).billsProjectOf(quote)   // (S44I — NB-06)
  /* (Cut 8 2026-11-05 — c5) the lead's other quotes (not archived, not deleted, never a variation order) with the entity each is issued from and
     the project that bills from it, if any — Issued by's question reads them; the server checks them again on Switch all */
  const entityPeers = quote.kind === 'variation' ? [] : (await db.select({ id: quotes.id, number: quotes.number, status: quotes.status, entity: quotes.issuingEntity, billsProject: projects.number }).from(quotes)
    .leftJoin(projects, and(eq(projects.quoteId, quotes.id), isNull(projects.deletedAt)))
    .where(and(eq(quotes.leadId, quote.leadId), eq(quotes.kind, 'quote'), isNull(quotes.archivedAt), isNull(quotes.deletedAt)))).filter((p) => p.id !== quote.id)
  const lead0 = leadRows[0]
  if (!lead0) return null
  const lead = { ...lead0, commercial: isCommercialType(lead0.propertyType, (await fetchPropertyTypes()).types) }   // (UAT round 2026-11-02, row 655)
  const me = team.find((m) => m.isYou) ?? null
  const canApprove = await isApprover(me?.id, me?.role)
  const lastKept = versions[versions.length - 1]
  const prev = lastKept ? reviveSnapshot(lastKept.snapshotJson) : null
  const changes = prev ? diffQuoteItems(prev.items, items).counts : null
  const lineComments = await db.select().from(quoteItemComments).where(eq(quoteItemComments.quoteId, quoteId)).orderBy(asc(quoteItemComments.createdAt))   // (REG-627)
  const payChanges = await fetchPaymentChanges([quoteId])   // (UAT round 2026-11-01, rows 554 · 642 · 414) the schedule's asks, picks and rule moves
  const paymentAsk = await fetchPaymentAskView(quoteId, { id: me?.id ?? null, role: me?.role ?? null }, payChanges)
  const contract = await fetchQuoteContract(quoteId)
  const node = (f: { id: string; name: string; parentId: string | null }) => ({ id: f.id, name: f.name, parentId: f.parentId })
  const [fTexts, fPayments, fItems, fSections] = await Promise.all([fetchFolders('texts'), fetchFolders('payments'), fetchFolders('book-items'), fetchFolders('book-sections')])   // (REG-664)
  const libraryFolders = { texts: fTexts.map(node), payments: fPayments.map(node), bookItems: fItems.map(node), bookSections: fSections.map(node) }
  /* (REG-652, price book parity Q-04) The Add Item popover offers the live book and the viewer's own proposals. */
  /* (Projects round 5, F-06) a variation order knows its project and the contract it changes (lib/projects/money.ts reads the same) */
  let variation: QuoteVariation | null = null
  if (quote.kind === 'variation') {
    const approved = isApprovedVariation(quote.status)
    const [p] = quote.projectId ? await db.select().from(projects).where(eq(projects.id, quote.projectId)).limit(1) : []
    /* (Round 19, ASK-E) the quote it changes: the one it was made from, else (an order from before the column) the project's contract quote */
    const fromId = quote.fromQuoteId ?? p?.quoteId ?? null
    const [fromRow] = fromId ? await db.select({ id: quotes.id, n: quotes.number, amount: quotes.amountMinor, signed: quotes.signedAmountMinor }).from(quotes).where(eq(quotes.id, fromId)).limit(1) : []
    const from = fromRow ? { id: fromRow.id, number: fromRow.n, signedMinor: fromRow.signed ?? fromRow.amount } : null
    if (p) {
      const m = await moneySummaryOf(p)
      variation = { projectId: p.id, projectName: p.name, projectNumber: p.number, contractMinor: m.contractMinor - (approved ? quote.amountMinor : 0), approved, marks: marksVariationApproved(viewer), locked: completedBlock(p.stage, 'money'), contractNumber: from?.number ?? null, reason: quote.changeReason ?? null, from,   // (fix-D, D-08) what the print says it changes
        paper: await (await import('@/lib/projects/invoices-paper-queries')).variationPaperFor(brandSetting.details.entities, quote.issuingEntity ?? null) }
    } else if (!quote.projectId) {
      /* (Round 19, ASK-E) no project yet: the contract today is the signed quote plus the lead's other approved orders */
      const others = await db.select({ amount: quotes.amountMinor, status: quotes.status }).from(quotes).where(and(eq(quotes.leadId, quote.leadId), eq(quotes.kind, 'variation'), isNull(quotes.deletedAt), isNull(quotes.projectId), ne(quotes.id, quote.id)))
      const today = (from?.signedMinor ?? 0) + others.filter((o) => isApprovedVariation(o.status)).reduce((a, o) => a + o.amount, 0)
      variation = { projectId: null, projectName: null, projectNumber: null, contractMinor: today, approved, marks: marksVariationApproved(viewer), locked: null, contractNumber: from?.number ?? null, reason: quote.changeReason ?? null, from,
        paper: await (await import('@/lib/projects/invoices-paper-queries')).variationPaperFor(brandSetting.details.entities, quote.issuingEntity ?? null) }
    }
  }
  /* (pending modules S41b-1) what this member's browser is sent: a hidden member's lines, book items, saved sections and kept versions carry
     their cost folded into their price; a rebate goes to an Owner alone (REG-596) */
  const sight = sightOf(viewer)
  const prevLines: Diffable[] | null = prev ? prev.items.map((i0) => { const i = pricedFor(i0, sight); return { id: i.id, parentId: i.parentId, kind: i.kind, status: i.status, name: i.name, qty: i.qty, costMinor: i.costMinor, markupMinor: i.markupMinor, discountPct: i.discountPct, position: i.position } }) : null
  const linkClosed = await confirmClosure(quote.id)   // (UAT round 2026-11-01, rows 514 · 515)
  const revisionMark = (await fetchNumbering()).revision   // (UAT round 2026-11-01, wave A — item 5)
  /* (UAT round 2026-11-01, rows 621 · 623) the countersign — read after the sweep, so a yes the client just gave waits at once */
  const cs = await import('@/lib/contracts/countersign-server')
  const countersign = await cs.countersignViewOf('quote', quote.id, viewer, { studio: brandSetting.details, brand: brandSetting.kit })
  const csQuote = (await db.select().from(quotes).where(eq(quotes.id, quote.id)).limit(1))[0] ?? quote
  const countersignPaper = cs.quotePaperCountersign(csQuote, await cs.fetchCountersignRule(), brandSetting.details, (id) => (id ? team.find((m) => m.id === id)?.name ?? null : null))
  const home = await fetchHomeAreas(quote.leadId)   // (UAT round 2026-11-01, wave B — item 2)
  const { sourceNames, bookPriceAt } = await lineSourceFacts(items, priceBook)   // (RBI2 — Yash's INV-119 · INV-112)
  const twoGrades = await (await import('./grades-server')).fetchTwoGrades()   // (UAT round 2026-11-01, wave C — item 1)
  /* (Cut 9 — G1) a viewer here only to answer it reads this quote, not the lead around it: none of its other quotes, none of its other files, no door on */
  const leadShare = reviewOnly ? { reviewOnly: true as const, siblings: siblings.filter((x) => x.id === quote.id), files: attachedRows.map((r) => r.file), entityPeers: [], billsProject: null } : {}
  return { sourceNames, bookPriceAt, countersign, countersignPaper, linkClosed, costs: sight.costs, prevLines, revisionMark, libraryFolders, contract, lineComments, quote: csQuote, lead, siblings, members: team, me, quoteApproval, rules, canApprove, changes, items: linesFor(items, sight), priceBook: bookItemsFor(priceBook.filter((p) => itemPickable(viewer, p)), sight), priceBookSections: sections.map((x) => sectionFor(x, sight, parseSavedSection)), runsBook: runsBook(viewer), trades: trades.trades, units, tradeMarkups, billsProject: bills ? { id: bills.id, number: bills.number, from: bills.from } : null, entityPeers, teamIds: assignees.map((a) => a.memberId), startsVo: quote.kind === 'quote' && mayChangeProject(viewer, assignees.map((a) => a.memberId), 'project-vo'), versions: [...versions].reverse().map((v) => ({ ...v, snapshotJson: snapshotFor(v.snapshotJson, sight) })), sentVersion: sentRow ? { ...sentRow, snapshotJson: snapshotFor(sentRow.snapshotJson, sight) } : null, studio, files, payments, quoteFiles: attachedRows.map((r) => r.file), textTemplates, paymentSplits, activity: deriveQuoteActivity(quote, items, payments, attachedRows.map((r) => ({ createdAt: r.at })), team, versions, payChanges), paymentAsk, templateState: sight.costs ? templateState : { ...templateState, picker: { ...templateState.picker, sample: docDataFor(templateState.picker.sample, sight) } } /* (Cut 8 2026-11-05 — rbi2-7, Yash's condition: proved, and this found on the way) the template picker's sample quote is the house's, but its lines carry cost and markup — folded like every line for a member who doesn't see costs */, brand: brandSetting.kit, studioDetails: brandSetting.details, variation, home, twoGrades, now: Date.now(), ...leadShare }
}


/**
 * (RBI2 — Yash's INV-119 · INV-112, REG-5180…) What the Items table says about where its lines came from: the names of the templates and the
 * Price book sections a line's `source_ref` points at (a deleted one keeps its name — the line still came from it), and for each Price book item a
 * line is linked to, when its cost or markup last moved — its History's newest entry that changed either (an edit, an import, an approval), else
 * when it was made. Nothing here is a figure; it reaches every member.
 */
async function lineSourceFacts(items: QuoteItem[], book: PriceBookItem[]): Promise<{ sourceNames: Record<string, string>; bookPriceAt: Record<string, number> }> {
  const refs = [...new Set(items.map((i) => i.sourceRef).filter((x): x is string => !!x))]
  const linked = [...new Set(items.map((i) => (i.kind !== 'group' ? i.priceBookItemId : null)).filter((x): x is string => !!x))]
  const [tpl, secs, changes] = await Promise.all([
    refs.length ? db.select({ id: quoteTemplates.id, name: quoteTemplates.name }).from(quoteTemplates).where(inArray(quoteTemplates.id, refs)) : Promise.resolve([]),
    refs.length ? db.select({ id: priceBookSections.id, name: priceBookSections.name }).from(priceBookSections).where(inArray(priceBookSections.id, refs)) : Promise.resolve([]),
    linked.length ? db.select({ itemId: priceBookChanges.itemId, changes: priceBookChanges.changes, at: priceBookChanges.at }).from(priceBookChanges).where(inArray(priceBookChanges.itemId, linked)) : Promise.resolve([]),
  ])
  const sourceNames: Record<string, string> = {}
  for (const r of [...tpl, ...secs]) sourceNames[r.id] = r.name
  const bookPriceAt: Record<string, number> = {}
  for (const id of linked) { const b = book.find((x) => x.id === id); if (b) bookPriceAt[id] = b.createdAt.getTime() }
  for (const c of changes) {
    let moved = false
    try { const ch = c.changes ? JSON.parse(c.changes) as Record<string, unknown> : {}; moved = 'costMinor' in ch || 'markupMinor' in ch || 'tiersJson' in ch } catch { moved = false }   // (Cut 8 — Yash's INV-111) a tier's price is the book's price too
    if (moved && c.at.getTime() > (bookPriceAt[c.itemId] ?? 0)) bookPriceAt[c.itemId] = c.at.getTime()
  }
  return { sourceNames, bookPriceAt }
}
