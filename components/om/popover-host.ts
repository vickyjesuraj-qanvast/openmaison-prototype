'use client'

import { useEffect, useId, useRef } from 'react'

/**
 * (Round 19 — the whole-app audit 2026-12-03, LD-M5 · LD-07; Vicky: "go ahead with all your recommendations") **One anchored popover at a time.**
 * A page that anchors cards to its rows (the Leads listing's stage menu, To-dos popover and Assign card) registers each with this host while it is
 * open: opening one closes the one that was open. Before, two row popovers could stand open together (the To-dos popover stayed under a
 * freshly opened Assign card).
 *
 * `useSinglePopover(open, close)` — call it beside the state that holds the popover; `close` is the page's own close (set the state to null). The
 * host never opens anything and holds no state of its own beyond who is open now; the house menus (`PortalMenu`) close on any press outside, so
 * they already keep to one.
 */
let current: { id: string; close: () => void } | null = null

export function useSinglePopover(open: boolean, close: () => void): void {
  const id = useId()
  const closeRef = useRef(close)
  useEffect(() => { closeRef.current = close })
  useEffect(() => {
    if (!open) return
    const mine = { id, close: () => closeRef.current() }
    const was = current
    current = mine
    if (was && was.id !== id) was.close()   // the one that was open gives way
    return () => { if (current === mine) current = null }
  }, [open, id])
}
