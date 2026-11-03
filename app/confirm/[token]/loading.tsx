import { QuoteLinkLoading } from '@/components/quotes/confirm/quote-link-loading'

/** (REG-708) The quote's confirmation link streams a ghost as every link a client opens does (sweep S2 #22) — the studio's bar, the paper and
    the card at its side; (UX audit Q6) on a phone, the reading cards the page draws there, and the card's Ask for a change; (the pending calls
    build 2026-11-03, card p1-c5) the code step's ghost when this browser met it last time. */
export default function Loading() {
  return <QuoteLinkLoading />
}
