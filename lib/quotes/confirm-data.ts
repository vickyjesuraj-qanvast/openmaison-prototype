import 'server-only'
import { and, asc, eq, isNull, ne } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadFiles, members, quoteFiles, quoteItems, quotes } from '@/lib/db/schema'
import { fetchBrand } from '@/lib/templates/queries'
import { countedLines, lineTotalMinor } from './math'
import { gradesOf, hasSecond, inGrade, pickOf, type GradeNo } from './grades'   // (UAT round 2026-11-01, wave C — item 1)
import { quoteAmounts } from './grades-server'
import { projects } from '@/lib/db/schema'
import { moneySummaryOf } from '@/lib/projects/money-queries'
import { isApprovedVariation } from '@/lib/projects/money'
import { fetchQuoteRules } from '@/lib/settings/queries'
import { fileSharePath } from '@/lib/leads/file-share'   // (the bug-hunt 2026-11-21, R3-5 · FX3's question 3)

/** A quote status the confirmation link answers to: the studio has sent it (or approved it for the client). */
export const CONFIRMABLE = ['Approved', 'Sent to Client'] as const
export const isConfirmable = (status: string) => (CONFIRMABLE as readonly string[]).includes(status)

export type ConfirmExtras = {
  /** (REG-626, parity §8.2 · E-110) The link confirms only a quote the studio has sent; a draft says it is still being prepared. */
  open: boolean
  /** (REG-626, parity Q-32) The optional works the client may pick: each line's price with its GST, and what they answered. */
  optional: { id: string; name: string; description: string | null; minor: number; /** (the sales demo 2026-11-30, Q7) the figure carries GST — the cards print the line without it, so the tick list says which it is */ withGst: boolean; choice: 'want' | 'skip' | null }[]
  /** (S44Q — row 357) Settings › Quotes & pricing: the client may tick them (on, as always) — off, the page lists them read-only and the client
      asks the designer to add one */
  picks: boolean
  /** (REG-626, parity §8.2 · E-91) The files the studio shares with the quote while its Files section's "Show in client view" is on — `thumb` is
      the address its name links to (the file itself, at its share address), null for a file with no picture (its name alone, as before). */
  files: { id: string; name: string; kind: string; thumb: string | null }[]
  /** (UX audit Q6) Who "Ask for a change" writes to on WhatsApp: whoever prepared the quote, on their own number — else the studio's. */
  designer: { name: string; phone: string }
  /** (Projects round 5, F-07) A variation order: the page names it one and says what it does to the contract (before → after). */
  variation?: { before: number; after: number
    /** (Round 19, ASK-E — REG-8074) an order made on the signed quote before any project exists: the page names that quote instead of a project */
    quote?: { number: string } | null
    /** (gaps build D, item 2 — M-07) the client declined it on this page: when, their reason, the name they typed */
    declined?: { at: number; note: string | null; by: string | null } | null } | null
  /** (UAT round 2026-11-01, wave C — item 1) Two grades offered: the names, what they grade, the graded trades; each grade's grand total with GST
      (`amounts`), and the graded trades' own sum in each before GST (`graded` — null where the client view prints neither line nor section sums,
      the page strips it); the grade the client chose and who chose it once they have. Optional lines never count in any of them. */
  grades?: ConfirmGrades | null
}
export type ConfirmGrades = { names: [string, string]; noun: string; trades: string[]; amounts: [number, number]; graded: [number, number] | null; picked: GradeNo | null; pickedBy: string | null }

/** (wave C — item 1) A quote's grades as a client page offers them — worked out on the server from its full lines. */
export async function confirmGradesOf(q: typeof quotes.$inferSelect): Promise<ConfirmGrades | null> {
  const g = gradesOf(q)
  if (!g) return null
  const lines = await db.select().from(quoteItems).where(eq(quoteItems.quoteId, q.id)).orderBy(asc(quoteItems.position))
  const sumOf = (ls: typeof lines) => countedLines(ls).filter(hasSecond).reduce((s, l) => s + lineTotalMinor(l), 0)
  return {
    names: g.names, noun: g.noun, trades: g.trades,
    amounts: [quoteAmounts({ ...q, gradePick: 1 }, lines).amountMinor, quoteAmounts({ ...q, gradePick: 2 }, lines).amountMinor],
    graded: [sumOf(lines), sumOf(inGrade(lines, 2))],
    picked: pickOf(q), pickedBy: q.gradePickedBy ?? null,
  }
}

/** (REG-626 · S44Q, triage §12.2) The optional lines the confirmation page lists — the ones the client can answer: optional, not hidden from the
    client, not out of the quote. `confirmQuoteOnline` stores an answer for these only (and only while the page offered them for picking). */
export async function offeredOptionalLines(quoteId: string) {
  const rows = await db.select().from(quoteItems).where(and(eq(quoteItems.quoteId, quoteId), eq(quoteItems.optional, true), eq(quoteItems.kind, 'item'), ne(quoteItems.visibility, 'hidden'))).orderBy(asc(quoteItems.position))
  return rows.filter((i) => i.status !== 'Declined')
}

export async function fetchConfirmExtras(quoteId: string): Promise<ConfirmExtras | null> {
  const [q] = await db.select().from(quotes).where(and(eq(quotes.id, quoteId), isNull(quotes.deletedAt)))
  if (!q) return null
  const [items, files, team, brand, rules] = await Promise.all([
    offeredOptionalLines(quoteId),
    q.filesVisible ? db.select({ id: leadFiles.id, name: leadFiles.name, kind: leadFiles.kind, thumb: leadFiles.thumb, leadId: leadFiles.leadId }).from(quoteFiles).innerJoin(leadFiles, eq(leadFiles.id, quoteFiles.fileId))
      .where(and(eq(quoteFiles.quoteId, quoteId), isNull(leadFiles.deletedAt), ne(leadFiles.kind, 'folder'))) : Promise.resolve([]),
    db.select({ id: members.id, name: members.name, phone: members.phone }).from(members),
    fetchBrand(),
    fetchQuoteRules(),
  ])
  const prepared = team.find((m) => m.id === (q.preparedBy ?? q.createdBy)) ?? null
  /* (Projects round 5) the contract it changes — read from the one set of numbers (lib/projects/money.ts) */
  let variation: ConfirmExtras['variation'] = null
  if (q.kind === 'variation' && q.projectId) {
    const [p] = await db.select().from(projects).where(eq(projects.id, q.projectId)).limit(1)
    if (p) { const m = await moneySummaryOf(p); const before = m.contractMinor - (isApprovedVariation(q.status) ? q.amountMinor : 0); variation = { before, after: Math.max(0, before + q.amountMinor), declined: q.declinedAt ? { at: q.declinedAt.getTime(), note: q.declinedNote, by: q.declinedBy } : null } }
  }
  /* (Round 19, ASK-E — REG-8074) no project yet: the contract is the signed quote it changes plus the lead's other approved orders — the page names the quote */
  if (q.kind === 'variation' && !q.projectId) {
    const [base] = q.fromQuoteId ? await db.select({ number: quotes.number, amount: quotes.amountMinor, signed: quotes.signedAmountMinor }).from(quotes).where(eq(quotes.id, q.fromQuoteId)).limit(1) : []
    const others = await db.select({ amount: quotes.amountMinor, status: quotes.status }).from(quotes).where(and(eq(quotes.leadId, q.leadId), eq(quotes.kind, 'variation'), isNull(quotes.deletedAt), isNull(quotes.projectId), ne(quotes.id, q.id)))
    const before = (base ? base.signed ?? base.amount : 0) + others.filter((o) => isApprovedVariation(o.status)).reduce((a, o) => a + o.amount, 0)
    variation = { before, after: Math.max(0, before + q.amountMinor), quote: base ? { number: base.number } : null, declined: q.declinedAt ? { at: q.declinedAt.getTime(), note: q.declinedNote, by: q.declinedBy } : null }
  }
  return {
    variation,
    grades: q.kind === 'variation' ? null : await confirmGradesOf(q),   // (wave C — item 1)
    open: isConfirmable(q.status),
    picks: rules.clientPicksOptional,
    optional: items.map((i) => ({ id: i.id, name: i.name, description: i.description, minor: Math.round(lineTotalMinor(i) * (1 + (q.gstEnabled && i.printAs !== 'behalf' ? i.gstPct / 100 : 0))), withGst: q.gstEnabled && i.printAs !== 'behalf' && i.gstPct > 0, choice: i.clientChoice === 'want' || i.clientChoice === 'skip' ? i.clientChoice : null })),
    /* (the bug-hunt 2026-11-21, R3-5) a file of the quote's own lead opens for a client who isn't signed in — at its share address, as the portal's.
       (the bug-hunt 2026-11-21 — FX3's question 3) the file itself, as uploaded — a drawing's PDF opens as the PDF, never its first-page picture */
    files: files.map(({ leadId, ...f }) => ({ ...f, thumb: f.thumb ? (leadId === q.leadId ? fileSharePath(f.id) : null) ?? f.thumb : null })),   // a file with no picture stays a name, as before
    designer: { name: prepared?.name ?? brand.details.name, phone: (prepared?.phone ?? '').trim() || brand.details.phone },
  }
}
