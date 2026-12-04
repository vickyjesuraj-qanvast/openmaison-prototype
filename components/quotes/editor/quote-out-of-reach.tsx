'use client'

import { useSearchParams } from 'next/navigation'
import { RecordNotFound } from '@/components/shell/record-not-found'
import { backLabel, readFrom } from '@/lib/nav'
import { useSignedInRole } from '@/components/shell/access-gate'
import { homeName, homeOfRole } from '@/lib/settings/roles'

/**
 * (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`: reading a quote lasts while it waits on you) A quote the bell told this member about, or that they answered, on a
 * lead Who sees leads keeps from them: it no longer waits on them, so they lose it — and read why, never a 404. It is also what the page turns into under
 * their own press of Approve or Send back, with Approve's Undo still in the snackbar (the editors' host lives above the record's layout). *(invented copy)*
 */
export function QuoteOutOfReach() {
  const from = readFrom(useSearchParams().get('from'))
  const home = homeOfRole(useSignedInRole())   // (Round 19 — SH-M3, REG-8196) home is the role's own front door, never the Dashboard by name
  return (
    <RecordNotFound section="Quotes" noun="lead" back={from ?? home} backWords={from ? backLabel(from, { fallback: 'Go back' }) : `Go to ${homeName(home)}`}
                    title="This quote no longer waits on you" help="It has been answered, or it moved on, and it’s on a lead you aren’t on. Its members carry it from here." testId="quote-out-of-reach" />
  )
}
