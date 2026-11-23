'use client'

import { createContext, useContext, type ReactNode } from 'react'
import type { DashCardKey } from '@/lib/dashboard/frame'

/**
 * (the Dashboard redesigned, 2026-10-26 — his Q-06 · lane D1) What the page's frame offers the cards inside it: hiding a card for yourself
 * (each card's ⋮ › Hide this card — with Undo, kept on the member's record) and whether a card may be hidden at all (Needs you never is).
 * Outside the Dashboard (a test, another page) there is no frame: a card's ⋮ then has no Hide.
 *
 * (the calm Dashboard 2026-11-21 — Arrange cards, Urban Home's U-47) …and moving a card: `moves(card)` = the card's ⋮ › Move up · Move down ·
 * Move to the other column, only those that act where the page stands (a phone's one column: up and down); `arranging` = the page is in
 * Arrange cards, and `grip(card, title)` the card's grip then (a drag handle and a keyboard stop — components/dashboard/frame/arrange.tsx).
 */
export type DashMove = { key: 'up' | 'down' | 'other'; label: string; run: () => void }
export type DashFrame = {
  hide: (key: DashCardKey) => void
  canHide: (key: string) => boolean
  moves?: (key: DashCardKey) => DashMove[]
  arranging?: boolean
  grip?: (key: DashCardKey, title: string) => ReactNode
}
export const DashFrameContext = createContext<DashFrame | null>(null)
export const useDashFrame = () => useContext(DashFrameContext)
