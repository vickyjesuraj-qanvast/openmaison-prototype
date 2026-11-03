import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { quoteItems, quotes } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { arrivalSections } from '@/lib/quotes/sections'
import { QuoteGhostShape } from '@/components/quotes/editor/editor-skeleton'

/** (S42 audit A-11 — the S41b-2 note) A quote that isn't there, or isn't one this member may open (Who sees leads, REG-625), answers with the
    app-wide "page not found" and its 404 status: checked here, above the editor's and Preview's loaders, so a shared or indexed dead link is
    never a streamed 200 (as the Finance and Reports tab layouts do, REG-2121). The pages keep their own check.
    (the simplify pass 2026-11-02, REG-4564) Read here, above the loaders, the quote also tells the editor's loader the shape it opens in — General
    info open (no lines yet, or a saved layout that keeps it open) or folded with Items in view (REG-4560) — REG-817's "what the server knows now". */
export default async function QuoteRecordLayout({ children, params }: { children: ReactNode; params: Promise<{ quoteId: string }> }) {
  const { quoteId } = await params
  const [q] = await db.select({ leadId: quotes.leadId, sections: quotes.sections }).from(quotes).where(and(eq(quotes.id, quoteId), isNull(quotes.deletedAt))).limit(1)
  if (!q || !(await canOpenLead(await fetchViewer(), q.leadId))) notFound()
  const [line] = q.sections ? [] : await db.select({ id: quoteItems.id }).from(quoteItems).where(and(eq(quoteItems.quoteId, quoteId), eq(quoteItems.kind, 'item'))).limit(1)
  const general = !(arrivalSections(q.sections, { lines: line ? 1 : 0, rooms: 0 }).find((s) => s.key === 'general')?.collapsed ?? false)
  return <QuoteGhostShape general={general} saved={!!q.sections}>{children}</QuoteGhostShape>
}
