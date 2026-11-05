import 'server-only'   // libSQL never reaches the browser
import { randomUUID } from 'node:crypto'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { quoteItems, quotePayments, quoteVersions, quotes } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'

/**
 * (Yash's designs 2026-11-05, B16 — his INV-189, built in 2.0 on Vicky's word) A version kept when the quote first goes to the client: With
 * client still edits (REG-624 Q-04), so "what the client got" is kept the moment it goes — the same `{ quote, items, payments }` Revise keeps
 * (app/quotes/actions.ts `reviseQuote`), as `kind = 'send'`, the quote's version unchanged. Once per version: a send again, or a quote already
 * with the client, keeps nothing. Mark as confirmed / signed keeps nothing (a confirmation changes no content — his question a). Best effort: a
 * write that fails never stops the send; it is logged. Called after the status write lands, by every move into With client — Send for
 * confirmation, Send (an approver's own, an Approved quote), Sent it another way (the status menus) and the Move stage window's Quote Sent.
 * Returns the kept row's id (a status mark's Undo takes it back out), or null.
 */
export async function keepSentVersion(quoteId: string, wasStatus: string, at: Date = new Date()): Promise<string | null> {
  try {
    if (wasStatus === 'Sent to Client') return null
    const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId)).limit(1)
    if (!q || q.status !== 'Sent to Client') return null
    const [had] = await db.select({ id: quoteVersions.id }).from(quoteVersions).where(and(eq(quoteVersions.quoteId, quoteId), eq(quoteVersions.version, q.version), eq(quoteVersions.kind, 'send'))).limit(1)
    if (had) return null
    const [items, payments, me] = await Promise.all([
      db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(asc(quoteItems.position), asc(quoteItems.createdAt)),
      db.select().from(quotePayments).where(eq(quotePayments.quoteId, quoteId)).orderBy(asc(quotePayments.position), asc(quotePayments.createdAt)),
      sessionMemberId().catch(() => null),
    ])
    const id = randomUUID()
    await db.insert(quoteVersions).values({ id, quoteId, version: q.version, kind: 'send', snapshotJson: JSON.stringify({ quote: q, items, payments }), note: null, createdBy: me, createdAt: at })
    return id
  } catch (e) {
    console.error('[quote versions] the version sent to the client was not kept', e)
    return null
  }
}

/** A status mark's Undo: the version kept as it went to the client is taken back out — only that row, only a send row of this quote. */
export async function dropSentVersion(quoteId: string, id: unknown): Promise<void> {
  if (typeof id !== 'string' || !id || id.length > 64) return
  await db.delete(quoteVersions).where(and(eq(quoteVersions.id, id), eq(quoteVersions.quoteId, quoteId), eq(quoteVersions.kind, 'send')))
}
