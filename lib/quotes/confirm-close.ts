import 'server-only'
import { and, eq, inArray, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { quoteVersions, quotes } from '@/lib/db/schema'
import { closureOf, confirmClosureOf, type LinkClosure, type QuoteDecision } from './confirm'

/*
 * (UAT round 2026-11-01, rows 514 · 515) The closed-links rule on the server (the rule itself is pure, lib/quotes/confirm.ts): each lead's
 * decisions read from the quotes as they stand AND from their kept versions — a quote confirmed, then revised, was still the client's choice at
 * that moment, so the others stay closed until the studio sends one again. Derived on every read — an Undo, a revision's own send, a deleted
 * quote all follow without a write of their own. Every client link and every action they take asks it.
 */
const time = (v: unknown): number | null => {
  if (v instanceof Date) return v.getTime()
  if (typeof v === 'number' && Number.isFinite(v)) return v < 1e11 ? v * 1000 : v
  if (typeof v === 'string') { const t = Date.parse(v); return Number.isFinite(t) ? t : null }
  return null
}
/** Every decision on these leads, by lead — a quote's confirmation and its signature are each one (a variation order's are the project's). */
export async function decisionsByLead(leadIds: string[]): Promise<Map<string, QuoteDecision[]>> {
  const out = new Map<string, QuoteDecision[]>()
  const ids = [...new Set(leadIds)].filter(Boolean)
  if (!ids.length) return out
  const qs = await db.select({ id: quotes.id, leadId: quotes.leadId, number: quotes.number, status: quotes.status, confirmedAt: quotes.confirmedAt, signedAt: quotes.signedAt, updatedAt: quotes.updatedAt, createdAt: quotes.createdAt })
    .from(quotes).where(and(inArray(quotes.leadId, ids), eq(quotes.kind, 'quote'), isNull(quotes.deletedAt)))
  if (!qs.length) return out
  const push = (leadId: string, d: QuoteDecision) => { const l = out.get(leadId) ?? []; l.push(d); out.set(leadId, l) }
  for (const q of qs) {
    const fallback = (q.updatedAt ?? q.createdAt).getTime()
    if (q.confirmedAt && (q.status === 'Confirmed' || q.status === 'Signed')) push(q.leadId, { quoteId: q.id, number: q.number, at: q.confirmedAt.getTime(), word: 'confirmed' })
    if (q.status === 'Signed') push(q.leadId, { quoteId: q.id, number: q.number, at: q.signedAt?.getTime() ?? fallback, word: 'signed' })
    else if (q.status === 'Confirmed' && !q.confirmedAt) push(q.leadId, { quoteId: q.id, number: q.number, at: fallback, word: 'confirmed' })
  }
  /* a kept version the client had decided — the quote revised since is still the one they chose then */
  const kept = await db.select({ quoteId: quoteVersions.quoteId, snapshotJson: quoteVersions.snapshotJson, createdAt: quoteVersions.createdAt }).from(quoteVersions).where(inArray(quoteVersions.quoteId, qs.map((q) => q.id)))
  for (const v of kept) {
    const q = qs.find((x) => x.id === v.quoteId); if (!q) continue
    type Kept = { status?: unknown; confirmedAt?: unknown; signedAt?: unknown }
    let snap: Kept | null = null
    try { snap = (JSON.parse(v.snapshotJson) as { quote?: Kept }).quote ?? null } catch { snap = null }
    if (!snap || (snap.status !== 'Confirmed' && snap.status !== 'Signed')) continue
    const c = time(snap.confirmedAt), s = time(snap.signedAt)
    if (c !== null) push(q.leadId, { quoteId: q.id, number: q.number, at: c, word: 'confirmed' })
    if (snap.status === 'Signed') push(q.leadId, { quoteId: q.id, number: q.number, at: s ?? v.createdAt.getTime(), word: 'signed' })
    else if (c === null) push(q.leadId, { quoteId: q.id, number: q.number, at: v.createdAt.getTime(), word: 'confirmed' })
  }
  return out
}
type Shape = { id: string; leadId: string; kind: string; status: string; linkSentAt?: Date | null; clientSentAt?: Date | null }
/** The confirmation links' closures of these quotes, by quote id — a decided quote's own page is its record and never closes. */
export async function confirmClosures(rows: Shape[]): Promise<Map<string, LinkClosure>> {
  const by = await decisionsByLead(rows.filter((r) => r.kind === 'quote').map((r) => r.leadId))
  const out = new Map<string, LinkClosure>()
  for (const r of rows) { const c = confirmClosureOf(r, by.get(r.leadId) ?? []); if (c) out.set(r.id, c) }
  return out
}
/** The closure on the signing links of agreements naming this quote — whatever its own status: an agreement signs one choice. */
export async function signingClosure(quoteId: string | null | undefined): Promise<LinkClosure | null> {
  if (!quoteId) return null
  const [q] = await db.select({ id: quotes.id, leadId: quotes.leadId, kind: quotes.kind, linkSentAt: quotes.linkSentAt, clientSentAt: quotes.clientSentAt, deletedAt: quotes.deletedAt }).from(quotes).where(eq(quotes.id, quoteId))
  if (!q || q.deletedAt) return null
  return closureOf(q, (await decisionsByLead([q.leadId])).get(q.leadId) ?? [])
}
/** The signing links' closures for agreements naming these quotes, by quote id — the lists' "Link closed" (one read per lead, not per row). */
export async function signingClosures(quoteIds: (string | null | undefined)[]): Promise<Map<string, LinkClosure>> {
  const ids = [...new Set(quoteIds.filter((x): x is string => !!x))]
  const out = new Map<string, LinkClosure>()
  if (!ids.length) return out
  const qs = await db.select({ id: quotes.id, leadId: quotes.leadId, kind: quotes.kind, linkSentAt: quotes.linkSentAt, clientSentAt: quotes.clientSentAt }).from(quotes).where(and(inArray(quotes.id, ids), isNull(quotes.deletedAt)))
  const by = await decisionsByLead(qs.map((q) => q.leadId))
  for (const q of qs) { const c = closureOf(q, by.get(q.leadId) ?? []); if (c) out.set(q.id, c) }
  return out
}
/** The confirmation link's closure of one quote, by its id (a deleted quote has no link to close). */
export async function confirmClosure(quoteId: string): Promise<LinkClosure | null> {
  const [q] = await db.select({ id: quotes.id, leadId: quotes.leadId, kind: quotes.kind, status: quotes.status, linkSentAt: quotes.linkSentAt, clientSentAt: quotes.clientSentAt, deletedAt: quotes.deletedAt }).from(quotes).where(eq(quotes.id, quoteId))
  if (!q || q.deletedAt) return null
  return (await confirmClosures([q])).get(q.id) ?? null
}
/** (rows 514 · 515) Every send of a quote to the client stamps it — the link opens again, whatever closed it. The agreements' sends stamp the quote
    they name. Nothing to stamp for a variation order (its links never close). */
export async function stampLinkSent(quoteIds: (string | null | undefined)[], at: Date = new Date()): Promise<void> {
  const ids = [...new Set(quoteIds.filter((x): x is string => typeof x === 'string' && !!x))]
  if (!ids.length) return
  await db.update(quotes).set({ linkSentAt: at }).where(and(inArray(quotes.id, ids), eq(quotes.kind, 'quote')))
}
