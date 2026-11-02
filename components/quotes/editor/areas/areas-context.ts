'use client'

import { createContext, useContext } from 'react'
import type { HomeAreas } from '@/lib/areas/model'

/**
 * (UAT round 2026-11-01, wave B — item 2) The home's areas as the Items table reads them — the Qty cell's "=" list, its link mark and its
 * hover words, the phone's line sheet. The quote editor provides it around the Items card, live as Home & areas is typed into; outside an
 * editor (or a home with no rooms) the Qty cell is the plain number cell it always was.
 */
export type AreasCtx = { home: HomeAreas; /** the studio's own units — a line whose unit is no area takes the matching word ("sqft") */ units: readonly string[] }
export const HomeAreasContext = createContext<AreasCtx | null>(null)
export const useHomeAreas = () => useContext(HomeAreasContext)
