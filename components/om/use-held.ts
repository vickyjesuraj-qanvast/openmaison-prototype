'use client'

import { useState } from 'react'

/**
 * (Dane's review 2026-12-04, for Vicky) **A side panel's record, held while it slides away.** A panel the page mounts only while something is open
 * (`{task ? <TaskPanel …/> : null}`) vanished on close: the house Drawer never got to play the slide-out its open had slid in. Hold the open key
 * (an id, or the state object itself — never a value rebuilt each render), mount the panel on the held one, and pass `open` = the live key isn't
 * null: the Drawer slides out on the last record, then renders nothing. Issues' TicketDrawer did this by hand first (Dane's Tickets review,
 * 2026-10-26). Render-phase adjust, no effect.
 */
export function useHeld<T>(value: T | null): T | null {
  const [held, setHeld] = useState<T | null>(value)
  if (value !== null && !Object.is(value, held)) setHeld(value)
  return value ?? held
}
