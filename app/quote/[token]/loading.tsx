import { QuoteLinkLoading } from '@/components/quotes/confirm/quote-link-loading'

/** (REG-708) The view-only link streams the page's own ghost: the letterhead bar, the paper (the reading cards on a phone) and its card —
    (card p1-c5) or the code step's, when this browser met it last time. */
export default function Loading() {
  return <QuoteLinkLoading card="view" />
}
