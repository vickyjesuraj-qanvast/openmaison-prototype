import 'server-only'   // (REG-286) libSQL must never reach the browser bundle: every client import of this module is `import type`
import { asc, and, desc, eq, inArray, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { count } from 'drizzle-orm'
import { leadAssignees, leads, priceBookItems, projects, quoteTemplates, quotes, type Quote, type QuoteTemplate, members } from '@/lib/db/schema'
import { mayChangeProject } from '@/lib/projects/policy'   // (Round 19, ASK-E)
import { withYou } from '@/lib/db/session'   // (pending modules S43A) "you" = this request's member
import { sentToClientDates } from '@/lib/quotes/sent-to-client'
import type { Member } from '@/lib/db/schema'
import { fetchBrand, pickerExtras } from '@/lib/templates/queries'
import type { PickerExtras } from '@/lib/templates/picker'
import { sampleFor, type DocData } from '@/lib/templates/data'
import { docDataFor, sightOf } from '@/lib/quotes/cost-sight'
import { fetchViewer } from '@/lib/leads/visibility'
import type { BrandKit } from '@/lib/templates/model'
import { confirmClosures } from '@/lib/quotes/confirm-close'   // (UAT round 2026-11-01, rows 514 · 515)

/* Lead Details › Quotes (910-36240) — one loader for the tab. Archived / deleted quotes leave the list. The studio's
   design templates ride along for the Create Quote modal (REG-412): default first, then most recently used. */

/** A quote with the member who created it (REG-471) — the Quotes tables' Creator column. */
export type QuoteRow = Quote & { creator: Member | null; /** (UX audit Q5) the day it went to the client — the "Sent to client" column */ sentToClientAt: Date | null }
/** (Round 19, ASK-E — REG-8073) A variation order on the lead, listed under the quote it changes — never as a second quote. */
export type LeadVariation = { id: string; number: string; amountMinor: number; status: string; declinedAt: number | null; /** the quote it changes (its `from_quote_id`, else the project's contract quote) */ fromId: string | null; fromNumber: string | null; projectId: string | null }
export type LeadQuotesData = {
  quotes: QuoteRow[]
  /** (Round 19, ASK-E) the lead's variation orders — each indented under its quote on the tab; they never count as quotes */
  variations: LeadVariation[]
  /** (Round 19, ASK-E) the viewer may start a variation order from a signed or confirmed quote (Money's row "Start a variation order") */
  startsVo: boolean
  templates: QuoteTemplate[]
  /** The studio's My Items count — the Create Quote modal's "n-item price book" (REG-412). */
  priceBookCount: number
  /** (REG-489) The brand kit and the sample quote the Create Quote modal draws each template's first page with. */
  brand: BrandKit
  sample: DocData
  /** (REG-538) The picker's facts: the payment library's names and the text templates' titles. */
  extras: PickerExtras
  /** (UX audit Q1) The lead's stage — a quote marked with the client on a lead before Quote Sent offers the move. */
  leadStage: string
  /** (Quotes on the move, K4 — P-06) The lead's phone: the phone card's Remind drafts a WhatsApp nudge on the press (REG-534's rule). */
  leadPhone: string
  /** (K4) The studio's name, as the nudge names it. */
  studioName: string
  now: number
}

export async function fetchLeadQuotes(leadId: string): Promise<LeadQuotesData> {
  await (await import('@/lib/contracts/countersign-server')).sweepCountersignDue()   // (UAT round 2026-11-01, rows 621 · 623) a yes given since waits at once, marked on its row
  const [rows, templates, book, team, brand, extras, leadRow, viewer] = await Promise.all([
    db.select().from(quotes)
      .where(and(eq(quotes.leadId, leadId), isNull(quotes.archivedAt), isNull(quotes.deletedAt), eq(quotes.kind, 'quote')))   // (Projects round 5) variation orders live on the project's Money tab
      .orderBy(asc(quotes.createdAt)),
    db.select().from(quoteTemplates).orderBy(desc(quoteTemplates.isDefault), desc(quoteTemplates.lastUsedAt), asc(quoteTemplates.createdAt)),
    db.select({ n: count() }).from(priceBookItems).where(and(isNull(priceBookItems.deletedAt), eq(priceBookItems.status, 'live'))),   // (REG-653, price book parity Q-11) the live book — not the trash, not proposals
    db.select().from(members).then(withYou),
    fetchBrand(),
    pickerExtras(),
    db.select({ stage: leads.stage, phone: leads.phone }).from(leads).where(eq(leads.id, leadId)),
    fetchViewer(),
  ])
  const byMember = new Map(team.map((m) => [m.id, m]))
  /* (Round 19, ASK-E) the lead's variation orders, each under the quote it changes: its own `from_quote_id`, else (an order from before the column) its project's contract quote */
  const [voRows, projRow, teamRows] = await Promise.all([
    db.select({ id: quotes.id, number: quotes.number, amountMinor: quotes.amountMinor, status: quotes.status, declinedAt: quotes.declinedAt, fromQuoteId: quotes.fromQuoteId, projectId: quotes.projectId }).from(quotes)
      .where(and(eq(quotes.leadId, leadId), eq(quotes.kind, 'variation'), isNull(quotes.archivedAt), isNull(quotes.deletedAt))).orderBy(asc(quotes.createdAt)),
    db.select({ quoteId: projects.quoteId }).from(projects).where(and(eq(projects.leadId, leadId), isNull(projects.deletedAt))).limit(1),
    db.select({ memberId: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, leadId)),
  ])
  const numberOf = new Map(rows.map((q) => [q.id, q.number]))
  const farIds = [...new Set(voRows.map((v) => v.fromQuoteId ?? projRow[0]?.quoteId ?? null).filter((id): id is string => !!id && !numberOf.has(id)))]
  if (farIds.length) for (const r of await db.select({ id: quotes.id, number: quotes.number }).from(quotes).where(inArray(quotes.id, farIds))) numberOf.set(r.id, r.number)   // an archived quote's order still names it
  const variations: LeadVariation[] = voRows.map((v) => {
    const fromId = v.fromQuoteId ?? projRow[0]?.quoteId ?? null
    return { id: v.id, number: v.number, amountMinor: v.amountMinor, status: v.status, declinedAt: v.declinedAt ? v.declinedAt.getTime() : null, fromId, fromNumber: fromId ? numberOf.get(fromId) ?? null : null, projectId: v.projectId }
  })
  const sent = await sentToClientDates(rows)
  /* (UAT round 2026-11-01, rows 514 · 515) each quote's confirmation link, closed when another quote on its lead was confirmed or signed since it went out */
  const closed = await confirmClosures(rows)
  return { variations, startsVo: mayChangeProject(viewer, teamRows.map((r) => r.memberId), 'project-vo'), leadStage: leadRow[0]?.stage ?? 'New', leadPhone: leadRow[0]?.phone ?? '', studioName: brand.details.name, quotes: rows.map((q) => ({ ...q, preparedJson: null /* (pending modules S04) the kept preparer (a signature picture) stays out of the list */, creator: q.createdBy ? byMember.get(q.createdBy) ?? null : null, approverName: q.status === 'Sent for Approval' && q.approverId ? byMember.get(q.approverId)?.name ?? null : null /* (Round 19, ASK-C) */, sentToClientAt: sent.get(q.id) ?? null, linkClosed: closed.get(q.id) ?? null /* (rows 514 · 515) */ })), templates, priceBookCount: book[0]?.n ?? 0, extras, brand: brand.kit, sample: docDataFor(sampleFor(brand.details), sightOf(viewer)) /* (Cut 9 2026-11-07 — f3, REG-5382) the house sample without cost or markup for a member who doesn't see costs */, now: Date.now() }
}
