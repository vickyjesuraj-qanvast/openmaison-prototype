'use client'

import { createContext, useContext } from 'react'
import { Tag } from '@/components/ds'
import { Tooltip } from '@/components/om/tooltip'
import type { QuoteItem } from '@/lib/db/schema'
import { money2 } from '@/lib/quotes/math'
import { HAND_TAG, HAND_TIP, TIER_TAG, tierTip, type TierState } from '@/lib/quotes/tiers'

/**
 * (Cut 8 — Yash's INV-111 "Tiered price re-resolved when quantity changes", the c2 answer A on the Cut 7 page, built on Vicky's word 2026-11-05;
 * REG-5300…) What the Items table knows about a line's volume tiers: its state (lib/quotes/tiers.ts `tierStateOf` — on a tier, a price typed by
 * hand, or off the book's price) and the ⋮'s Use the tier price, which the Items section runs (items-section.tsx) with the table's Undo.
 *
 * The mark — Yash's design made visible, on the house's line marks (an outlined Tag after the name, as Optional · Package · Below cost): **Tier
 * price** with "10+ · S$110.00 — from the Price book" while the line sits on a tier at its price; **Own price** with "Price set by hand — the Price
 * book's tiers don't apply …" once a price was typed. A line off the book's price for another reason (the book moved, a kept client's price) wears
 * nothing — the ⋮'s Price book › offers the book's price. Phone cards say the tooltip's words to a screen reader, and the line sheet's Unit price
 * says them under its box (Yash: "the unit-price helper line on the card carries the tier text").
 */
export type TierFacts = {
  stateOf: (item: QuoteItem) => TierState
  /** ⋮ › Price book › Use the tier price / Use the Price book's price — the server's `takeBookPrice` */
  onUseTier: (item: QuoteItem) => void
}
const NONE: TierFacts = { stateOf: () => null, onUseTier: () => {} }
export const TierContext = createContext<TierFacts>(NONE)
export const useTiers = () => useContext(TierContext)

/** The mark's words — the tooltip of the row's tag, the card's aria-label, the line sheet's helper. Null = nothing worn. */
export function tierMarkWords(s: TierState): { tag: string; tip: string; kind: 'tier' | 'hand' } | null {
  if (!s || s.kind === 'off') return null
  if (s.kind === 'hand') return { tag: HAND_TAG, tip: HAND_TIP, kind: 'hand' }
  return s.target.tier ? { tag: TIER_TAG, tip: tierTip(s.target.tier, s.target.costMinor + s.target.markupMinor), kind: 'tier' } : null
}

/** The row's mark: an outlined Tag in the name line, its words in the house tooltip (a hover, a focus, a tap). */
export function TierMark({ item, className }: { item: QuoteItem; className?: string }) {
  const w = tierMarkWords(useTiers().stateOf(item))
  if (!w) return null
  return <span className={className} data-testid={w.kind === 'tier' ? 'tier-price' : 'tier-own-price'}><Tooltip label={w.tip}><span tabIndex={0} aria-label={`${w.tag} — ${w.tip}`}><Tag appearance="outlined">{w.tag}</Tag></span></Tooltip></span>
}
/** The phone card's mark: no tooltip on a tap that opens the line — the words go to a screen reader, and into the line sheet's helper. */
export function TierCardMark({ item }: { item: QuoteItem }) {
  const w = tierMarkWords(useTiers().stateOf(item))
  if (!w) return null
  return <span data-testid={w.kind === 'tier' ? 'tier-price' : 'tier-own-price'} aria-label={`${w.tag} — ${w.tip}`}><Tag appearance="outlined">{w.tag}</Tag></span>
}
/** The line sheet's Unit price helper: the tier's words, or the hand price's — else null (the box keeps its own helper). */
export function useTierHelp(item: QuoteItem): string | null {
  const s = useTiers().stateOf(item)
  if (!s) return null
  if (s.kind === 'hand') return 'Set by hand — the Price book’s tiers don’t apply'
  if (s.kind === 'tier' && s.target.tier) return tierTip(s.target.tier, s.target.costMinor + s.target.markupMinor)
  return `The Price book gives ${money2(s.target.costMinor + s.target.markupMinor)} at this quantity — ⋮ › Price book`
}
