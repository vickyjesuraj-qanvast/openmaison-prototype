import { createContext, useContext } from 'react'

/** (UAT round 2026-11-01, row 494 — 1.0's `blank_item_defaults`, port/urbanhome-ready-2026-10-15) The studio starts new lines with no quantity
    (Settings › Quotes & pricing › New lines): then a 0 quantity reads blank in the grid and the cards, as it prints — and a cleared one stays
    blank. A studio on "a quantity of 1" sees its 0 as it always has, as 1.0 kept it. */
export const BlankQtyContext = createContext(false)
export const useBlankQty = () => useContext(BlankQtyContext)
