import type { Metadata } from 'next'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469)
import { AccessGate } from '@/components/shell/access-gate'
import { notFound } from 'next/navigation'
import { fetchQuotePreview } from '@/lib/templates/queries'
import { QuotePreview } from '@/components/quotes/preview/quote-preview'
import { readFrom } from '@/lib/nav'
import { fetchViewer, refusesPath } from '@/lib/leads/visibility'
import { quoteReachOf } from '@/lib/quotes/review-reach'   // (Cut 9 2026-11-07 — G1)
import { fetchQuoteApproval, fetchTrades, isApprover } from '@/lib/settings/queries'
import { fetchTradeMarkups } from '@/lib/settings/trade-markups'   // (UAT round 2026-11-01 — item 6b)
import { downloadHoldFor, fetchApprovalAskInput } from '@/lib/quotes/approval-route-server'   // (UAT round 2026-11-01, item 7)
import { opensWorkspace } from '@/lib/settings/roles'
import { docDataFor, sightOf } from '@/lib/quotes/cost-sight'   // (pending modules S41b-1)
import { fetchTypicalLines } from '@/lib/areas/queries'   // (Cut 9 2026-11-07 — Dane's Q-05)

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ quoteId: string }> }): Promise<Metadata> {
  const { quoteId } = await params
  if (await refusesPath(`/quotes/${quoteId}/preview`)) return { title: wordsFor('quotes').place }   // (S44O — C6) no record's name in a tab that is not theirs · (Call it…, REG-5469) refusesPath read the menu
  const data = await fetchQuotePreview(quoteId)
  return { title: data ? `${data.quote.number} · Preview` : 'Preview' }
}

/** Preview (REG-490): the quote through its template, as the client sees it; `?print=1` prints the same pages (Download as PDF · Print); `?version=n` opens a kept earlier version (REG-565);
    (S44F — NB-02 (c)) `?against=m` compares the version shown with an earlier kept one; (S44I, row 352) `?panel=client` opens with What your client sees;
    (Quotes on the move, K3 — P-05) `?paper=1` opens a phone on the paper viewer — the Quote screen's "As printed" lands here. */
export default async function QuotePreviewPage({ params, searchParams }: { params: Promise<{ quoteId: string }>; searchParams: Promise<{ from?: string; print?: string; version?: string; against?: string; panel?: string; paper?: string; popout?: string }> }) {
  const { quoteId } = await params
  if (await refusesPath(`/quotes/${quoteId}/preview`)) return <AccessGate section="Quotes" />   // (S44O — call C6) the role's own list (Marketing never reads a quote's money, a project or Finance) — before a record is read
  const sp = await searchParams
  const version = sp.version && /^\d+$/.test(sp.version) ? Number(sp.version) : undefined   // (REG-565) a kept version, read-only
  const against = sp.against && /^\d+$/.test(sp.against) ? Number(sp.against) : undefined   // (S44F — NB-02 (c))
  const data = await fetchQuotePreview(quoteId, version, against)
  if (!data) notFound()
  const viewer = await fetchViewer()
  /* (REG-625, parity §8.2 · E-135) the studio's preview follows Who sees leads; the client's /confirm link does not — (Cut 9 — G1) and it opens, to read, while the quote waits on this member's answer */
  const reach = await quoteReachOf(viewer, quoteId)
  if (!reach) notFound()
  /* (UX audit Q2) Preview's Send is the editor's: it needs the studio's approval rule and whether this member approves. */
  const [approval, canApprove, ask] = await Promise.all([fetchQuoteApproval(), isApprover(viewer.id, viewer.role), fetchApprovalAskInput(data.quote.leadId, viewer.id)])   // (UAT round 2026-11-01, item 7) who approves it and the margin floor
  /* (pending modules S06) Accounting reads a quote or a variation order a Money row links to — read-only, Back to that Money */
  /* (pending modules S41b-1) the lines as this member may see them — no cost, mark-up or rebate for whoever doesn't see costs — and no Internal copy */
  const sight = sightOf(viewer)
  /* (UAT round 2026-11-01 — item 7 ← 6b, the wave's landing) the trade defaults for "markups changed from the trade's default" — to a member who sees costs only */
  const trades = sight.costs ? (await fetchTrades()).trades : []
  const markups = sight.costs ? { tradeMarkups: await fetchTradeMarkups(trades), trades } : {}
  /* (Cut 9 2026-11-07 — Dane's Q-05) the printed lines hold no parts or links, so the check's lines come from the records: ids and names, for this version's Send only */
  const typicalLines = version === undefined && against === undefined ? await fetchTypicalLines(quoteId, data.quote.leadId) : []
  /* (the pending calls build 2026-11-03 — card c26) Download PDF and print wait for the quote's approval while the studio holds them — the current
     version only (a kept one went to the client approved); `?print=1` then reads on, unprinted */
  const downloadHold = version === undefined && against === undefined ? await downloadHoldFor(quoteId, viewer) : null
  return <QuotePreview data={{ ...data, data: docDataFor(data.data, sight) }} costs={sight.costs} from={readFrom(sp.from)} print={sp.print === '1' && !downloadHold} openPanel={sp.panel === 'client'} paper={sp.paper === '1'} send={{ approval, canApprove, ask: { ...ask, ...markups, typicalLines } }} readOnly={!opensWorkspace(viewer.role) || reach === 'review'} review={reach === 'review'} downloadHold={downloadHold} popout={sp.popout === '1' && sp.print !== '1'} />   // (Yash's designs 2026-11-05, B15) `?popout=1` — the Preview in its own window
}
