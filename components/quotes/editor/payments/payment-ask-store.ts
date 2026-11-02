'use client'

import { useSyncExternalStore } from 'react'
import type { QuotePayment } from '@/lib/db/schema'
import { NO_ASK, type PaymentAskView } from '@/lib/quotes/payment-changes'

/**
 * (UAT round 2026-11-01, rows 554 · 642) One quote's payment ask, shared by the editor's bar under the tabs and the Payment schedule section:
 * either answers it and the other follows at once. Seeded from the page's data (a fresh page's data seeds it again); `rows` carries a schedule
 * an answer wrote (an approval, its Undo) to the section, which takes it in as a new version (`n`). The server render never writes the store.
 */
type State = PaymentAskView & { rows: { list: QuotePayment[]; n: number } | null; dismissed: string | null; seedKey: string }
const store = new Map<string, State>()
const listeners = new Set<() => void>()
const emit = () => { for (const l of listeners) l() }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
/* a seed is told apart by what it says, never by its object: two readers handed the same view must never take turns re-seeding (React #185) */
const keyOf = (seed: PaymentAskView | undefined) => (seed ? JSON.stringify([seed.ask?.id ?? null, seed.ask?.status ?? null, seed.ask?.at ?? null, seed.ask?.answeredAt ?? null, seed.meId, seed.canAnswer, seed.locked]) : '')
const fresh = (seed: PaymentAskView | undefined): State => ({ ...(seed ?? NO_ASK), rows: null, dismissed: null, seedKey: keyOf(seed) })
const EMPTY = fresh(undefined)
const serverCache = new WeakMap<PaymentAskView, State>()

function stateOf(quoteId: string, seed?: PaymentAskView): State {
  const s = store.get(quoteId)
  if (s && (!seed || s.seedKey === keyOf(seed))) return s
  const next = fresh(seed)
  store.set(quoteId, next)
  return next
}
function serverStateOf(seed?: PaymentAskView): State {
  if (!seed) return EMPTY
  let s = serverCache.get(seed)
  if (!s) { s = fresh(seed); serverCache.set(seed, s) }
  return s
}
/** The quote's ask as the page knows it now — seeded from the server's view. */
export function usePaymentAsk(quoteId: string, seed?: PaymentAskView): State {
  return useSyncExternalStore(subscribe, () => stateOf(quoteId, seed), () => serverStateOf(seed))
}
/** An answer, a new ask, a withdrawal: the ask as it now stands (and the schedule an answer wrote). */
export function setPaymentAsk(quoteId: string, patch: Partial<PaymentAskView> & { rows?: QuotePayment[] }) {
  const s = store.get(quoteId) ?? EMPTY
  const { rows, ...rest } = patch
  store.set(quoteId, { ...s, ...rest, rows: rows ? { list: rows, n: (s.rows?.n ?? 0) + 1 } : s.rows })
  emit()
}
/** The asker's "✕" on an answer they've read — for this visit (the bar shows the next answer again). */
export function dismissPaymentAnswer(quoteId: string, askId: string) {
  const s = store.get(quoteId) ?? EMPTY
  store.set(quoteId, { ...s, dismissed: askId })
  emit()
}
