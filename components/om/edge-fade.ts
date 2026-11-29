'use client'

import { useEffect, type RefObject } from 'react'

/**
 * (the phone pass 2026-11-29 — REG-7201 · 7202, Vicky: "fix all the pages … purely from the mobile experience pov") **A scrolling rail announces
 * itself calmly.** A tab strip, a chip rail or a scope row that runs past its edge fades out on the edge that has more, instead of a word cut by the
 * screen ("ontracts", "Commissio", "Ov"). This writes `data-more-start` / `data-more-end` on the scroller from its scroll position — the piece's
 * stylesheet draws the fade (a mask, or a sticky surface-coloured veil where the rail paints its own background) on ≤1024 only, so the desk, whose
 * rails fit, is untouched. Measured on scroll, on a size change of the rail or any of its items, and once the fonts land.
 */
export function useEdgeFade(ref: RefObject<HTMLElement | null>, watch?: unknown) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let frame = 0
    const write = () => {
      frame = 0
      const max = el.scrollWidth - el.clientWidth
      const start = max > 1 && el.scrollLeft > 1
      const end = max > 1 && el.scrollLeft < max - 1
      if (start) { if (!el.hasAttribute('data-more-start')) el.setAttribute('data-more-start', '') } else if (el.hasAttribute('data-more-start')) el.removeAttribute('data-more-start')
      if (end) { if (!el.hasAttribute('data-more-end')) el.setAttribute('data-more-end', '') } else if (el.hasAttribute('data-more-end')) el.removeAttribute('data-more-end')
    }
    const later = () => { if (!frame) frame = requestAnimationFrame(write) }
    write()
    el.addEventListener('scroll', later, { passive: true })
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later)
    ro?.observe(el)
    for (const k of Array.from(el.children)) ro?.observe(k)
    const mo = new MutationObserver(() => { for (const k of Array.from(el.children)) ro?.observe(k); later() })
    mo.observe(el, { childList: true, subtree: true, characterData: true })
    void document.fonts?.ready.then(later)
    return () => { el.removeEventListener('scroll', later); ro?.disconnect(); mo.disconnect(); if (frame) cancelAnimationFrame(frame) }
  }, [ref, watch])
}

/** Where the narrow rules apply — a phone and a tablet (the rails scroll there; the desk keeps the mock). */
export const RAIL_NARROW = '(max-width: 1024px)'

/**
 * (REG-7201) Brings the picked item of a scrolling rail into view the calm way: a rail whose items up to the picked one fit stays at its start
 * (nothing cut at the start); otherwise the picked item rests `peek` px in from the start edge, so the item before it peeks under the fade and
 * says there is more that way. Sets the rail's own scrollLeft — never `scrollIntoView`, which also scrolls the page (a sticky strip moved by its
 * dock offset, REG-269). Returns whether it moved.
 */
export function bringIntoRail(rail: HTMLElement, item: HTMLElement, peek = 40): boolean {
  const max = rail.scrollWidth - rail.clientWidth
  if (max <= 1) return false
  const r = rail.getBoundingClientRect(), b = item.getBoundingClientRect()
  const start = b.left - r.left + rail.scrollLeft   // the item's start in the rail's scroll coordinates
  const end = start + b.width
  const padEnd = parseFloat(getComputedStyle(rail).paddingRight) || 0
  const target = end + padEnd + peek <= rail.clientWidth ? 0 : start - peek
  const next = Math.max(0, Math.min(Math.round(target), max))
  if (Math.abs(next - rail.scrollLeft) < 1) return false
  rail.scrollLeft = next
  return true
}
