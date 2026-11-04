import 'server-only'   // (REG-286) libSQL must never reach the browser bundle: the page hands the client plain figures
import { and, eq, inArray, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadAssignees, leadNotes, leads, quotes, stageLogs } from '@/lib/db/schema'
import { calendarDaysBetween, parseInputDate, parseInputDateTime } from '@/lib/format'
import { factsFrom, heldMeetingsOf } from './insights'
import { REACH, reachedOf } from './sales'
import { milestoneOf } from './journey'   // (lead stages 2026-11-04)
import { fetchLeadStages } from '@/lib/settings/queries'
import { sentToClient } from './sales-queries'
import { NO_FIGURES, briefFiguresFor, type BriefFigures, type DecidedLead } from './brief-figures'

/*
 * (the pending pass 2026-11-03 — PL item 1, B-L1) The briefs' figures on the server: the studio's decided leads (won or lost; never a direct
 * project, never a deleted lead) read once, each one's first contact by Response time's rule (`factsFrom` — a Contacted log's own "when", a Notes
 * contact log, a meeting held) and how far it went by the Sales funnel's (`reachedOf`). Aggregates only — no lead's name or member leaves the
 * server, so the studio's whole record counts whoever is looking (Who sees leads guards records, not a rate). Nothing is written.
 * (extended to every stage) …and each one's first meeting (a Met log's own "when", else its move; a meeting held), the quote first sent (the
 * Quote Sent move, a quote's own first send), the Won / Lost move, and its first hold — heard from while parked, and how it ended. Read for a
 * lead whose stage's briefs quote the record: New · Contacted · Met · Quote Sent · On Hold.
 */
const QUOTING = new Set(['New', 'Contacted', 'Met', 'Quote Sent', 'On Hold'])
type LogRow = { leadId: string; toStage: string; payload: unknown; createdAt: Date }
/** The "when"s a stage log's entries hold — a Contacted log's contact logs, a Met log's meetings — as epoch ms. */
const whensOf = (l: LogRow, key: 'logs' | 'meetings'): number[] => {
  const p = (l.payload && typeof l.payload === 'object' ? l.payload : {}) as Record<string, { when?: string }[] | undefined>
  return (Array.isArray(p[key]) ? p[key]! : []).map((x) => (x?.when ? (parseInputDateTime(x.when) ?? parseInputDate(x.when))?.getTime() ?? null : null)).filter((x): x is number => x !== null)
}
const earliest = (xs: number[]): number | null => (xs.length ? Math.min(...xs) : null)

export async function fetchBriefFigures(lead: { id: string; stage: string; propertyType: string | null; budgetMinor: number }): Promise<BriefFigures> {
  await fetchLeadStages()   // (lead stages 2026-11-04 — REG-5025) a studio's own stage quotes its milestone's figures, and counts as it in `reachedOf`
  const stage = milestoneOf(lead.stage) ?? lead.stage
  if (!QUOTING.has(stage)) return NO_FIGURES
  const rows = (await db.select({ id: leads.id, name: leads.name, stage: leads.stage, createdAt: leads.createdAt, propertyType: leads.propertyType, budgetMinor: leads.budgetMinor })
    .from(leads).where(and(isNull(leads.deletedAt), eq(leads.direct, false), inArray(leads.stage, ['Won', 'Lost'])))).filter((r) => r.id !== lead.id)
  if (!rows.length) return NO_FIGURES
  const ids = rows.map((r) => r.id)
  const [assigns, logs, notes, held, qs] = await Promise.all([
    db.select({ leadId: leadAssignees.leadId, memberId: leadAssignees.memberId, assignedAt: leadAssignees.assignedAt }).from(leadAssignees).where(inArray(leadAssignees.leadId, ids)),
    db.select({ leadId: stageLogs.leadId, toStage: stageLogs.toStage, payload: stageLogs.payload, createdAt: stageLogs.createdAt }).from(stageLogs).where(inArray(stageLogs.leadId, ids)),
    db.select({ leadId: leadNotes.leadId, contactedAt: leadNotes.contactedAt, createdAt: leadNotes.createdAt, authorId: leadNotes.authorId }).from(leadNotes).where(and(inArray(leadNotes.leadId, ids), eq(leadNotes.kind, 'contact'))),
    heldMeetingsOf(ids),
    db.select({ leadId: quotes.leadId, clientSentAt: quotes.clientSentAt, status: quotes.status }).from(quotes).where(and(inArray(quotes.leadId, ids), eq(quotes.kind, 'quote'), isNull(quotes.deletedAt), isNull(quotes.archivedAt))),
  ])
  const decided: DecidedLead[] = rows.map((r) => {
    const mine = logs.filter((g) => g.leadId === r.id).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    const myNotes = notes.filter((n) => n.leadId === r.id), myHeld = held.filter((m) => m.leadId === r.id), myQuotes = qs.filter((q) => q.leadId === r.id)
    const f = factsFrom(r, assigns.filter((a) => a.leadId === r.id), mine, myNotes, myHeld)
    const reached = reachedOf(f, mine.map((g) => g.toStage), myQuotes.some(sentToClient))
    /* the first meeting: a Met log's own "when" (else the move), or a meeting held */
    const metAt = earliest([...mine.filter((g) => g.toStage === 'Met').flatMap((g) => { const w = whensOf(g, 'meetings'); return w.length ? w : [g.createdAt.getTime()] }), ...myHeld.map((m) => m.startsAt.getTime())])
    /* the quote first sent: the Quote Sent move, or a quote's own first send to the client */
    const quotedAt = earliest([...mine.filter((g) => g.toStage === 'Quote Sent').map((g) => g.createdAt.getTime()), ...myQuotes.map((q) => q.clientSentAt?.getTime() ?? null).filter((x): x is number => x !== null)])
    const decidedAt = mine.filter((g) => g.toStage === r.stage).map((g) => g.createdAt.getTime()).pop() ?? null   // the latest move into Won / Lost
    /* its first hold: what came next (a move back to the pipeline = resumed; Lost, or nothing on record = not), and a contact logged while parked */
    const holdAt = mine.findIndex((g) => g.toStage === 'On Hold')
    let hold: DecidedLead['hold'] = null
    if (holdAt >= 0) {
      const from = mine[holdAt]!.createdAt.getTime(), next = mine.slice(holdAt + 1).find((g) => g.toStage !== 'On Hold') ?? null
      const to = next ? next.createdAt.getTime() : decidedAt ?? Number.MAX_SAFE_INTEGER
      const contacts = [...myNotes.map((n) => (n.contactedAt ?? n.createdAt).getTime()), ...myHeld.map((m) => m.startsAt.getTime()), ...mine.filter((g) => g.toStage === 'Contacted').flatMap((g) => whensOf(g, 'logs'))]
      hold = { heard: contacts.some((t) => t > from && t <= to), resumed: !!next && next.toStage !== 'Lost' }
    }
    return {
      id: r.id, won: r.stage === 'Won', met: reached >= REACH.met,   // (lead stages) a named milestone
      sameDay: f.outreachAt === null ? null : calendarDaysBetween(r.createdAt, f.outreachAt) <= 0,   // a backdated contact counts as the same day
      propertyType: r.propertyType, budgetMinor: r.budgetMinor,
      contactedAt: f.outreachAt, metAt: reached >= REACH.met ? metAt : null, quotedAt, decidedAt, hold,
    }
  })
  return briefFiguresFor(lead, decided)
}
