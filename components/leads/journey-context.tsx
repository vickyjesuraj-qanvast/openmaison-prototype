'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { installLeadStages, journeyOf, liveStudioStages, type StudioStage } from '@/lib/leads/journey'

/**
 * (lead stages 2026-11-04 — REG-4990) The studio's lead stages, handed to the browser once by the shell (components/shell/app-shell.tsx and the
 * editors' layout, from `fetchLeadStages`) — the pattern of `usePropertyTypes`. Every lead surface that lists or orders stages reads the
 * journey here: the listing's pill, filter, table and cards, the stage menu, the kanban, the lead page's LEAD STAGES card and header, the Move
 * stage window, the Tasks hub's Stage filter, Settings. It is also put in place for the pure rules (`installLeadStages`, as the roles table is),
 * while rendering, so the server's render and the browser's first render read the same journey. A page outside the shell reads the seven.
 */
export type JourneyValue = {
  /** The ordered active stages — the five built-in ones with the studio's own in place. */
  stages: readonly string[]
  /** Every studio stage the records may name — live and removed (history). */
  custom: readonly StudioStage[]
  /** The live studio stages, in journey order. */
  live: readonly StudioStage[]
}
const EMPTY: readonly StudioStage[] = []
const Journey = createContext<JourneyValue>({ stages: journeyOf(EMPTY), custom: EMPTY, live: EMPTY })

export function JourneyProvider({ custom, children }: { custom: readonly StudioStage[] | null; children: ReactNode }) {
  const list = custom ?? EMPTY
  installLeadStages(list)
  const value = useMemo<JourneyValue>(() => ({ stages: journeyOf(list), custom: list, live: liveStudioStages(list) }), [list])
  return <Journey.Provider value={value}>{children}</Journey.Provider>
}
/** The studio's journey — its stages in order, and its own stages (live and removed). */
export const useJourney = (): JourneyValue => useContext(Journey)
