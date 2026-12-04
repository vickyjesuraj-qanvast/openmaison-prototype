import 'server-only'   // (REG-286) libSQL must never reach the browser bundle: every client import of this module is `import type`
import { and, asc, count, desc, eq, isNull } from 'drizzle-orm'
import { nameDirectClients } from '@/lib/projects/direct-clients'   // (fix-A, A-02)
import { db } from '@/lib/db'
import { leads, priceBookItems, quoteTemplates, quotes, type Quote, type QuoteTemplate, members } from '@/lib/db/schema'
import { withYou } from '@/lib/db/session'   // (pending modules S43A) "you" = this request's member
import type { Member } from '@/lib/db/schema'
import { fetchQuoteApproval, isApprover } from '@/lib/settings/queries'
import type { QuoteApproval } from '@/lib/settings/types'
import { fetchBrand, pickerExtras } from '@/lib/templates/queries'
import type { PickerExtras } from '@/lib/templates/picker'
import { sampleFor, type DocData } from '@/lib/templates/data'
import { docDataFor, sightOf } from '@/lib/quotes/cost-sight'
import type { BrandKit } from '@/lib/templates/model'
import { fetchViewer, visibleLeadIds } from '@/lib/leads/visibility'
import { sentToClientDates } from './sent-to-client'
import { waitsOn } from './approval-route'   // (Cut 9 2026-11-07 — G1)
import { confirmClosures } from '@/lib/quotes/confirm-close'   // (UAT round 2026-11-01, rows 514 · 515)

/* Tools › Quotes (REG-422): every live quote in the studio with the lead it belongs to — the Quotes tab's table plus a
   Client column — and the leads the Create Quote modal's Client field can choose from. */

export type StudioQuoteRow = Quote & { /** (Cut 9 2026-11-07 — G1) here only because it waits on this member's answer: its row opens to read, and offers nothing else */ reviewOnly?: boolean; leadName: string; /** (Quotes on the move, K4 — P-06) the lead's phone: the phone card's Remind drafts a WhatsApp nudge */ leadPhone: string; creator: Member | null; /** (UX audit Q5) the day it went to the client */ sentToClientAt: Date | null; /** (Round 19, ASK-C) the member a quote waiting for approval was sent to */ approverName?: string | null }   /* creator: REG-471 */
export type StudioQuotesData = {
  quotes: StudioQuoteRow[]
  leads: { id: string; name: string }[]
  templates: QuoteTemplate[]
  priceBookCount: number
  approval: QuoteApproval
  /** (REG-624) Whether the signed-in member may mark a quote Approved. */
  canApprove: boolean
  /** (REG-625) Who is looking — Delete follows its rule. */
  viewer: { id: string; role: string }
  brand: BrandKit
  sample: DocData
  /** (REG-538) The picker's facts: the payment library's names and the text templates' titles. */
  extras: PickerExtras
  /** (K4) The studio's name, as the phone card's nudge names it. */
  studioName: string
  now: number
}

export async function fetchStudioQuotes(): Promise<StudioQuotesData> {
  await (await import('@/lib/contracts/countersign-server')).sweepCountersignDue()   // (UAT round 2026-11-01, rows 621 · 623) a yes given since waits at once, marked on its row
  const [rows, clients, templates, approval, book, team, brand, extras] = await Promise.all([
    db.select({ quote: quotes, leadName: leads.name, leadPhone: leads.phone }).from(quotes).innerJoin(leads, eq(leads.id, quotes.leadId))
      .where(and(isNull(quotes.archivedAt), isNull(quotes.deletedAt), isNull(leads.deletedAt), eq(quotes.kind, 'quote'))).orderBy(asc(quotes.createdAt)),   // (Projects round 5) not the variation orders
    db.select({ id: leads.id, name: leads.name }).from(leads).where(isNull(leads.deletedAt)).orderBy(asc(leads.name)),
    db.select().from(quoteTemplates).orderBy(desc(quoteTemplates.isDefault), desc(quoteTemplates.lastUsedAt), asc(quoteTemplates.createdAt)),
    fetchQuoteApproval(),
    db.select({ n: count() }).from(priceBookItems).where(and(isNull(priceBookItems.deletedAt), eq(priceBookItems.status, 'live'))),   // (REG-653, price book parity Q-11) the live book — not the trash, not proposals
    db.select().from(members).then(withYou),
    fetchBrand(),
    pickerExtras(),
  ])
  const byMember = new Map(team.map((m) => [m.id, m]))
  const me = team.find((m) => m.isYou) ?? null
  /* (REG-625, parity §8.2 · E-135) Tools › Quotes lists the quotes on the leads this member sees (Who sees leads), and offers only those leads. */
  const viewer = await fetchViewer()
  const seen = await visibleLeadIds(viewer)
  const canApprove = await isApprover(me?.id, me?.role)   // (REG-624)
  /* (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`) …and the quotes that wait on this member, whoever's lead they are on, while they wait: the Approvals chip's rows. Never their leads: `clients` stays what Who sees leads says */
  const waitsHere = { id: me?.id ?? null, approver: canApprove }
  const reviewIds = new Set<string>()
  if (seen) {
    const required = approval === 'required'
    rows.splice(0, rows.length, ...rows.filter((r) => { if (seen.has(r.quote.leadId)) return true; if (required && waitsOn(waitsHere, r.quote)) { reviewIds.add(r.quote.id); return true } return false }))
    clients.splice(0, clients.length, ...clients.filter((c) => seen.has(c.id)))
  }
  const sent = await sentToClientDates(rows.map((r) => r.quote))   // (UX audit Q5)
  /* (UAT round 2026-11-01, rows 514 · 515) each quote's confirmation link, closed when another quote on its lead was confirmed or signed since it went out */
  const closed = await confirmClosures(rows.map((r) => r.quote))
  return { quotes: rows.map((r) => ({ ...r.quote, preparedJson: null /* (pending modules S04) the kept preparer stays out of the list */, ...(reviewIds.has(r.quote.id) ? { reviewOnly: true } : {}), leadName: r.leadName, leadPhone: reviewIds.has(r.quote.id) ? '' : r.leadPhone ?? '', approverName: r.quote.status === 'Sent for Approval' && r.quote.approverId ? byMember.get(r.quote.approverId)?.name ?? null : null /* (Round 19, ASK-C) */, creator: r.quote.createdBy ? byMember.get(r.quote.createdBy) ?? null : null, sentToClientAt: sent.get(r.quote.id) ?? null, linkClosed: closed.get(r.quote.id) ?? null /* (rows 514 · 515) */ })), leads: await nameDirectClients(clients), templates, priceBookCount: book[0]?.n ?? 0, approval, canApprove, viewer: { id: viewer.id, role: viewer.role }, extras, brand: brand.kit, sample: docDataFor(sampleFor(brand.details), sightOf(viewer)) /* (Cut 9 2026-11-07 — f3, REG-5382) the house sample without cost or markup for a member who doesn't see costs */, studioName: brand.details.name, now: Date.now() }
}
