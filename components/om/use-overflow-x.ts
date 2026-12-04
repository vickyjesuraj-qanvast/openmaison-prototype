'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { watchScrollEdges } from './scroll-edges'

/**
 * Whether a table's frame has more columns than it can show (REG-430): the frame stays `overflow: visible` while its rows fit —
 * a short table's row menu must be able to hang below it — and becomes a sideways scroller only once the tracks run past it
 * (a narrower page, or a column the user widened). Watches the frame and its head row, which spans every track.
 */
export function useOverflowX(): [RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    /* (Vicky's pending calls 2026-11-25, R10-26) …and whether it stands at its right end (`data-at-end`, a DOM attribute — never state, no render):
       the table core's parked band casts its mirrored shadow only while columns still hide under it, on every table that measures with this */
    const atEnd = () => el.toggleAttribute('data-at-end', el.scrollLeft + el.clientWidth >= el.scrollWidth - 2)
    const update = () => { setOver(el.scrollWidth > el.clientWidth + 1); atEnd() }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    const head = el.querySelector('[role="row"]')
    if (head) ro.observe(head)
    el.addEventListener('scroll', atEnd, { passive: true })
    /* (round 19, F-1 — CODE-03) the frame also writes the one hook's sideways marks (`data-at-start-x` · `data-at-end-x` · `data-overflows-x`), which the
       frozen column and the parked band will read in place of the table's own `data-scrolled` / `data-at-end` handlers (wave 2 moves the 23 of them);
       the old `data-at-end` stays written until then */
    const stop = watchScrollEdges(el, 'x')
    return () => { ro.disconnect(); el.removeEventListener('scroll', atEnd); stop() }
  }, [])
  return [ref, over]
}
