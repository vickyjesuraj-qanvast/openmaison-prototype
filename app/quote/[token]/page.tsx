import type { Metadata } from 'next'
import { fetchBrand } from '@/lib/templates/queries'
import { fetchQuoteView, viewLinkClosure } from '@/lib/quotes/view-link-queries'
import { linkMetadata } from '@/lib/link-cards/meta'
import { QuoteViewPage } from '@/components/quotes/view/quote-view-page'
import { LinkGone } from '@/components/contracts/sign/link-gone'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params
  return linkMetadata('quote', token, `/quote/${token}`)
}

/**
 * (pending modules S02 — 1.0's `/quote-preview/[token]` and `/quote/[token]`) The quote's view-only link: the token is the permission. A
 * stopped link, one never made, an archived or deleted quote, or a lead returned or deleted all answer with the studio's letterhead and the
 * house notice — never a 404; (UAT round 2026-11-01, wave A) a link another quote's decision closed says so. 1.0's `/quote/<token>` lands here as it is (a port keeps 1.0's token); `/quote-preview/<token>` redirects here.
 */
export default async function QuoteViewRoute({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  /* (UAT round 2026-11-01, wave A — his answer 3) another quote on the lead was confirmed or signed since this one went to the client: the link is
     closed — the studio's letterhead and the same notice as the confirmation link, nothing of the quote; a send opens it again */
  const shut = await viewLinkClosure(token)
  if (shut) {
    const brand = await fetchBrand()
    return <LinkGone studio={brand.details.name} brand={brand.kit} phone={shut.phone || brand.details.phone} closed={shut.closed} />
  }
  const data = await fetchQuoteView(token)
  if (!data) {
    const brand = await fetchBrand()
    return <LinkGone studio={brand.details.name} brand={brand.kit} phone={brand.details.phone} />   /* (K4 — A-23) the way to ask for a new link */
  }
  return <QuoteViewPage data={data} />
}
