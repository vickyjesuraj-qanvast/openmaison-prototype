'use client'

import { useEffect, useState, type RefObject } from 'react'

/**
 * True while a `position: sticky` element is being held away from its natural place (REG-570): its box no longer starts where
 * its anchor says it should — the bottom of a zero-height sentinel placed right before it, or the top of the container it
 * leads. Listens to every scroller on the page (capture), so a card scrolling inside the Items section's full-page Expand
 * answers like the window does. Callers draw the "stuck" chrome (the rule under a held head, its shadow) from the answer.
 */
export function useStuck(el: RefObject<HTMLElement | null>, anchor: RefObject<HTMLElement | null>, edge: 'top' | 'bottom' = 'bottom', on = true): boolean {
  const [stuck, setStuck] = useState(false)
  /* (round 19, F-1 — CODE-28) A sticky element held by a zero-height sentinel placed right before it (`edge: 'bottom'`, the Items head) is watched by an
     IntersectionObserver whose root margin is the element's own stick line: it answers when the sentinel crosses that line, with no read on any
     scroll frame. (The container form, `'top'`, has no sentinel to watch — its line is the top of a box that is itself the page — so it keeps the
     frame-throttled read below.) */
  useEffect(() => {
    if (!on || edge !== 'bottom' || typeof IntersectionObserver === 'undefined') return
    const a = el.current, b = anchor.current
    if (!a || !b) return
    const stickTop = parseFloat(getComputedStyle(a).top) || 0
    const io = new IntersectionObserver(([e]) => {
      if (!e) return
      const above = !e.isIntersecting && e.boundingClientRect.top < (e.rootBounds?.top ?? 0) + stickTop
      setStuck((s) => (s === above ? s : above))
    }, { root: scrollParentOf(b), rootMargin: `${-Math.max(0, Math.round(stickTop))}px 0px 0px 0px`, threshold: [0, 1] })
    io.observe(b)
    return () => io.disconnect()
  }, [el, anchor, edge, on])
  useEffect(() => {
    if (!on || edge === 'bottom') return
    let raf = 0
    const check = () => {
      raf = 0
      const a = el.current, b = anchor.current
      if (!a || !b) return
      const line = b.getBoundingClientRect().top
      setStuck((s) => { const next = a.getBoundingClientRect().top > line + 1.5; return s === next ? s : next })
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(check) }
    document.addEventListener('scroll', schedule, { capture: true, passive: true })
    window.addEventListener('resize', schedule)
    schedule()
    return () => { document.removeEventListener('scroll', schedule, { capture: true }); window.removeEventListener('resize', schedule); if (raf) cancelAnimationFrame(raf) }
  }, [el, anchor, edge, on])
  return on && stuck
}

/** The nearest ancestor that scrolls vertically, or null for the window. */
export function scrollParentOf(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const cs = getComputedStyle(p)
    if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) return p
  }
  return null
}
