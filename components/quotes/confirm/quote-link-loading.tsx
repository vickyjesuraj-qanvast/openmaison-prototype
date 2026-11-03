'use client'

import { useFlagPref } from '@/lib/prefs'
import { PortalSignInGhost } from '@/components/portal/portal-ghosts'
import { ConfirmSkeleton } from './confirm-skeleton'
import { QUOTE_CODE_SHAPE } from '@/lib/quotes/link-code-shape'

/** (REG-708 · the pending calls build 2026-11-03, card p1-c5) A quote link's loader: the code step's ghost (the portal sign-in's) when this browser
    met the code step last time — the studio asks for a code before a quote opens — else the quote page's own ghost. */
export function QuoteLinkLoading({ card = 'confirm' }: { card?: 'confirm' | 'view' }) {
  const [code] = useFlagPref(QUOTE_CODE_SHAPE, false)
  return code ? <PortalSignInGhost /> : <ConfirmSkeleton card={card} />
}
