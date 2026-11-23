import type { Metadata } from 'next'
import { fetchBrand, fetchQuotePreview } from '@/lib/templates/queries'
import { ConfirmPage } from '@/components/quotes/confirm/confirm-page'
import { fetchConfirmExtras } from '@/lib/quotes/confirm-data'
import { clientQuoteOf, quoteByConfirmKey, withoutContent } from '@/lib/quotes/client-quote'
import { confirmPath } from '@/lib/quotes/confirm'
import { LinkGone } from '@/components/contracts/sign/link-gone'
import { linkMetadata } from '@/lib/link-cards/meta'
import { confirmClosure } from '@/lib/quotes/confirm-close'   // (UAT round 2026-11-01, rows 514 · 515)
import { codeAskOf, codeOpens } from '@/lib/quotes/link-code'   // (the pending calls build 2026-11-03, card p1-c5)
import { fetchPortalLook } from '@/lib/portal/queries'
import { QuoteCodeStep } from '@/components/quotes/confirm/quote-code-step'
import { decidedDocument } from '@/lib/portal/sections'   // (REG-5450)
import { leadTrashOf } from '@/lib/portal/closed'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params
  return linkMetadata('confirm', token, confirmPath(token))   // (Projects round 5) a variation order is "Approve · …" · (pending modules S02) the studio's card
}

/**
 * (REG-587) The confirmation link's page: the client reads the quote as the studio prints it and confirms it — the T&Cs and the signature follow.
 * (pending modules S04) The address carries the link's token, never the quote's id (a quote made before S04 keeps its id as its token); the page
 * acts through that token, and the browser gets the quote as the print reads it (`clientQuoteOf`) — no cost, mark-up, rebate, vendor or record
 * ids. A link opened before the studio sent the quote carries none of its content: the card says "Not ready yet".
 */
export default async function ConfirmQuotePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const hit = await quoteByConfirmKey(token)
  const [data, extras] = hit ? await Promise.all([fetchQuotePreview(hit.id), fetchConfirmExtras(hit.id)]) : [null, null]
  if (!data || !extras) {
    /* (F111) a deleted quote, or a link that was never made: the studio's letterhead and the house notice, as the signing links — never a 404 */
    const brand = await fetchBrand()
    return <LinkGone studio={brand.details.name} brand={brand.kit} phone={brand.details.phone} />   /* (K4 — A-23) the way to ask for a new link */
  }
  /* (UAT round 2026-11-01, rows 514 · 515) another quote on the lead was confirmed or signed since this one went out: the link is closed — the
     studio's letterhead and the notice, nothing of the quote (a client page never receives what it doesn't show) */
  const closed = await confirmClosure(data.quote.id)
  /* (REG-5450 — the review's P-2) a quote or a variation order not decided, on a project in the trash: the link is no longer active — the house
     notice, nothing of the quote (a closed project keeps only what the client decided) */
  if (!closed && !decidedDocument(data.quote.kind === 'variation' ? 'variation' : 'quote', data.quote.status) && (await leadTrashOf(data.quote.leadId)).projectClosed) {
    const brand = await fetchBrand()
    return <LinkGone studio={brand.details.name} brand={brand.kit} phone={extras.designer.phone || brand.details.phone} />
  }
  if (closed) {
    const brand = await fetchBrand()
    return <LinkGone studio={brand.details.name} brand={brand.kit} phone={extras.designer.phone || brand.details.phone} closed={closed} />
  }
  /* (the pending calls build 2026-11-03, card p1-c5) the studio asks for a code before a quote opens: the code step first, nothing of the quote */
  if (!(await codeOpens(data.quote.id))) {
    const [look, ask] = await Promise.all([fetchPortalLook(), codeAskOf(data.quote.id)])
    if (ask) return <QuoteCodeStep token={token} via="confirm" look={look} number={ask.number} phone={ask.phone} />
  }
  const client = await clientQuoteOf(data)   // (the bug-hunt 2026-11-21, R3-5) its pictures at addresses the client opens
  const shows = extras.open || data.quote.status === 'Confirmed' || data.quote.status === 'Signed' || !!data.quote.confirmedAt
  /* (S04) not sent yet: nothing of the draft reaches the browser — the stage stays empty and the card says so (sweep S1's rule, now on the wire too) */
  const safe = shows ? client : { ...client, data: withoutContent(client.data) }   // (S44F — NB-03) its sums too
  /* (UAT round 2026-11-01, wave C — item 1) the grades' own sums only where the client view prints sums; nothing of them before the quote shows */
  const grades = shows && extras.grades ? { ...extras.grades, graded: client.view.amounts === 'total' ? null : extras.grades.graded } : null
  return <ConfirmPage token={token} data={safe} extras={shows ? { ...extras, grades } : { ...extras, optional: [], files: [], grades: null }} />
}
