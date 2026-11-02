'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { DEFAULT_PROPERTY_TYPES, type PropertyTypeEntry } from '@/lib/leads/property-types'

/**
 * (UAT round 2026-11-02, row 655) The studio's property types, handed to the browser once by the shell (components/shell/app-shell.tsx and
 * the editors' layout, from `fetchPropertyTypes`) — so every picker that offers a property type offers the studio's own list without each
 * page carrying it: the lead form, the Filters, the quote's General info, New project, the Price book's sections, a portfolio work, a member's
 * lead preferences, Reports › Leads. A page outside the shell (Qanvast's public pages, the trial) reads the house list.
 */
const PropertyTypes = createContext<readonly PropertyTypeEntry[]>(DEFAULT_PROPERTY_TYPES)

export function PropertyTypesProvider({ types, children }: { types: readonly PropertyTypeEntry[]; children: ReactNode }) {
  return <PropertyTypes.Provider value={types.length ? types : DEFAULT_PROPERTY_TYPES}>{children}</PropertyTypes.Provider>   // an unread list is the house one, never an empty picker
}
/** The studio's list — offered and retired, in its order, each with its kind (lib/leads/property-types.ts reads it). */
export const usePropertyTypes = (): readonly PropertyTypeEntry[] => useContext(PropertyTypes)
