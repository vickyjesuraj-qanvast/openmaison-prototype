'use client'

import { createContext, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ds'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { useEscapeLayer } from '@/components/om/surface'
import { useScrollLock } from '@/components/om/use-scroll-lock'
import { ScreenBar } from '@/components/quotes/screen/screen-bar'   // (P-14) the one 56 bar of an on-the-move screen
import styles from './floor-plan.module.css'

/* (the pending pass 2026-11-03, B-P1) The phone's mark-up frame, its address and the window's height — PK3's P-14 pieces, taken out of the
   project's Floor plan so the client's (components/portal/floor-plan/portal-floor-plan.tsx) opens the very same frame, never a copy. */

/** (round 15 2026-11-27, call 18 — Vicky's "as you recommend" on round 14's call 18) Inside the mark-up frame the plan's zoom bar leaves the plan's
    bottom-right corner, where it covered the plan, for the row under it, beside the caption: the frame hands the canvas this slot and plan-canvas.tsx
    draws its bar there. Null everywhere else — the desk's, a tablet's and Make a 3D picture's canvas keep the bar over their corner. */
export const MarkupZoomSlot = createContext<HTMLElement | null>(null)

/** (P-14) the window's height follows a resize and a turn of the phone */
const onResize = (cb: () => void) => { window.addEventListener('resize', cb); return () => window.removeEventListener('resize', cb) }
/** (P-14) The window's height — the frame's canvas fits under its bar and tool row. */
export function useWindowHeight(): number {
  return useSyncExternalStore(onResize, () => window.innerHeight, () => 800)
}

/**
 * (P-14) The mark-up frame's own address entry, so the phone's Back closes it: `?markup=<value>` (the project's `1`; the portal's the plan's id,
 * as a client's page may show several homes' plans). `open` pushes it; ← and Done step back — or drop the flag when the page was landed on with it.
 */
export function useMarkupParam(value: string): { param: boolean; open: () => void; close: () => void } {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const raw = params.get('markup')
  const pushed = useRef(false)
  useEffect(() => { if (!raw) pushed.current = false }, [raw])
  const open = useCallback(() => {
    pushed.current = true
    const next = new URLSearchParams(window.location.search); next.set('markup', value)
    router.push(`${pathname}?${next}`, { scroll: false })
  }, [pathname, router, value])
  const close = useCallback(() => {
    if (pushed.current) { pushed.current = false; router.back(); return }
    const next = new URLSearchParams(window.location.search); next.delete('markup')
    const q = next.toString(); router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false })
  }, [pathname, router])
  return { param: raw === value, open, close }
}

/**
 * (Projects on the move 2026-11-02, P-14) A phone's mark-up frame — one job, full screen: the house 56 bar (← · Mark up over the plan's name ·
 * Done), the one tool row, the canvas (`touch-action: none` here alone) and its zoom bar. Above the page's dock and the Maison AI button (REG-2602's
 * rule: no button over the frame), under the menus and sheets it opens. Esc blurs a field first, then closes. (the pending pass 2026-11-03, B-P1)
 * The studio's and the client's. (round 15, call 18) The zoom bar sits under the plan at the caption's row end, off the plan.
 */
export function MarkupFrame({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: ReactNode }) {
  const root = useRef<HTMLElement>(null)
  useScrollLock(true)
  useEffect(() => { root.current?.focus({ preventScroll: true }) }, [])
  const back = useCallback(() => {
    const a = document.activeElement, r = root.current
    if (a instanceof HTMLElement && r && a !== r && r.contains(a) && a.matches('input, textarea, select, [contenteditable="true"]')) { a.blur(); r.focus({ preventScroll: true }); return }
    onClose()
  }, [onClose])
  useEscapeLayer(true, root, back)
  const [zoomSlot, setZoomSlot] = useState<HTMLElement | null>(null)   // (round 15, call 18) the caption row's end, where the canvas draws its zoom bar
  return (
    <section ref={root} className={styles.markup} tabIndex={-1} aria-label={`${title} — ${subtitle}`} data-om-surface="" data-testid="plan-markup-frame">
      <ScreenBar title={title} subtitle={subtitle}
                 leading={<Tooltip label="Back to the floor plan"><IconButton icon="arrow_back" label="Back to the floor plan" variant="bare" iconSize={24} iconWeight={300} onClick={onClose} data-testid="plan-markup-back" /></Tooltip>}
                 trailing={<Button appearance="text" onPress={onClose} data-testid="plan-markup-done">Done</Button>} />
      {/* (round 15, call 18) the body's last row: the caller's caption (the children's last) and, at its end, the zoom bar (floor-plan.module.css) */}
      <div className={styles.markupBody}>
        <MarkupZoomSlot.Provider value={zoomSlot}>{children}</MarkupZoomSlot.Provider>
        <div ref={setZoomSlot} className={styles.markupZoom} data-testid="plan-markup-zoom" />
      </div>
    </section>
  )
}
