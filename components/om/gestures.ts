'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { animate } from 'motion/react'
import { spring } from '@/lib/motion'

/**
 * (round 19, F-2 · F-3 — CODE-06 · 08 · 10 · 13) **The gesture module.** Two pieces every touch surface shares:
 *
 * 1. `useSheetDrag` — a bottom sheet (the house Sheet, a Dialog shown as a sheet, a Drawer shown as a sheet) follows the finger down and
 *    closes. It starts from the grabber (`[data-sheet-grab]`) or the head (`[data-surface-head]`), or from the body when the body is at its
 *    start (`scrollTop <= 0`) and the finger pulls down. The sheet follows 1:1 and its scrim fades with the distance (`--om-sheet-fade` on the
 *    scrim). Past 30% of the sheet's height, or a fling over 600 px/s, it calls `onClose` — the SAME close the scrim and the ✕ call, so a form
 *    with typed input asks first; if the surface is still open a moment later, it springs back on `spring.settle`. Pulling up rubber-bands at
 *    0.2. `touch-action: none` sits on the grabber and the head only (the surfaces' stylesheets); the body keeps `pan-y`.
 *    The offset is the CSS `translate` property, which composes with the `transform` motion drives for the enter and exit.
 * 2. `usePinchPan` — one pinch-and-pan for every viewer (replaces three copies): two fingers zoom to `max` (4), one finger pans a zoomed
 *    picture, a double tap toggles `doubleTap` (2.5), and a swipe at scale 1 calls `onSwipe`.
 */

export const SHEET_CLOSE_FRACTION = 0.3
export const SHEET_FLING = 0.6   // px/ms = 600 px/s

type DragOpts = {
  /** The sheet panel (the element that slides). */
  panel: RefObject<HTMLElement | null>
  /** Where the scrim is — written `--om-sheet-fade` (1 → 0.3). Default: the panel's parent. */
  scrim?: RefObject<HTMLElement | null>
  /** Close through the surface's own onClose. */
  onClose: () => void
  /** Still showing as a sheet. */
  open: boolean
}

const grabOf = (t: EventTarget | null, panel: HTMLElement) => {
  const el = t instanceof Element ? t : null
  if (!el || !panel.contains(el)) return null
  if (el.closest('[data-sheet-grab], [data-surface-head]')) return 'grab' as const
  return 'body' as const
}

/** The nearest vertical scroller between the target and the panel, or null when nothing scrolls under the finger. */
const scrollerAbove = (t: Element, panel: HTMLElement): HTMLElement | null => {
  for (let n: Element | null = t; n && n !== panel.parentElement; n = n.parentElement) {
    if (!(n instanceof HTMLElement)) continue
    const oy = getComputedStyle(n).overflowY
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 1) return n
  }
  return null
}

export function useSheetDrag({ panel, scrim, onClose, open }: DragOpts) {
  const close = useRef(onClose)
  const openRef = useRef(open)
  useEffect(() => { close.current = onClose; openRef.current = open })
  useEffect(() => {
    if (!open) return
    const el = panel.current
    if (!el) return
    const scrimEl = () => scrim?.current ?? el.parentElement
    let startY = 0, startX = 0, last = 0
    let samples: { t: number; y: number }[] = []   // the last ~100 ms of the finger, for the fling's speed
    let region: 'grab' | 'body' | null = null
    let dragging = false
    let tracking = false
    let stopSpring: (() => void) | null = null
    const paint = (dy: number) => {
      el.style.translate = dy ? `0 ${dy}px` : ''
      const s = scrimEl()
      if (s) s.style.setProperty('--om-sheet-fade', String(1 - Math.min(1, Math.max(0, dy) / Math.max(1, el.offsetHeight)) * 0.7))
    }
    const reset = () => { el.style.translate = ''; const s = scrimEl(); s?.style.removeProperty('--om-sheet-fade') }
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) { tracking = false; return }
      stopSpring?.(); stopSpring = null
      const t = e.touches[0]!
      region = grabOf(e.target, el)
      if (!region) { tracking = false; return }
      if (region === 'body') {
        const sc = e.target instanceof Element ? scrollerAbove(e.target, el) : null
        if (sc && sc.scrollTop > 0) { tracking = false; return }   // the body is not at its start — the finger scrolls it
      }
      tracking = true; dragging = false
      startY = last = t.clientY; startX = t.clientX; samples = [{ t: e.timeStamp, y: t.clientY }]
    }
    const onMove = (e: TouchEvent) => {
      if (!tracking) return
      const t = e.touches[0]!
      const dy = t.clientY - startY, dx = t.clientX - startX
      if (!dragging) {
        if (region === 'body') {
          if (dy < -4) { tracking = false; return }                    // pushing up is the body's scroll
          if (Math.abs(dx) > Math.abs(dy)) { if (Math.abs(dx) > 8) tracking = false; return }   // sideways: a rail, not the sheet
          if (dy < 8) return
        } else if (Math.abs(dy) < 4) return
        dragging = true
      }
      if (e.cancelable) e.preventDefault()
      samples.push({ t: e.timeStamp, y: t.clientY })
      samples = samples.filter((s) => e.timeStamp - s.t <= 100)
      last = t.clientY
      paint(dy > 0 ? dy : dy * 0.2)
    }
    const onEnd = (e: TouchEvent) => {
      if (!tracking) return
      tracking = false
      if (!dragging) return
      dragging = false
      const dy = last - startY
      const h = el.offsetHeight
      const first = samples[0], latest = samples[samples.length - 1]
      const vel = first && latest && latest.t > first.t && e.timeStamp - latest.t < 80 ? (latest.y - first.y) / (latest.t - first.t) : 0   // px/ms over the last 100 ms — a finger that rested before lifting has none
      if (dy > 0 && (dy > h * SHEET_CLOSE_FRACTION || vel > SHEET_FLING)) {
        close.current()
        // A form with typed input asks before it closes: if it is still open after a beat, it returns.
        window.setTimeout(() => { if (openRef.current && el.isConnected) back(Math.max(0, dy)) }, 90)
        return
      }
      back(dy > 0 ? dy : dy * 0.2)
    }
    const back = (from: number) => {
      const ctl = animate(from, 0, { ...spring.settle, onUpdate: paint, onComplete: reset })
      stopSpring = () => ctl.stop()
    }
    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: false })
    el.addEventListener('touchend', onEnd, { passive: true })
    el.addEventListener('touchcancel', onEnd, { passive: true })
    return () => {
      el.removeEventListener('touchstart', onStart); el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd); el.removeEventListener('touchcancel', onEnd)
      stopSpring?.()
    }
  }, [open, panel, scrim])
}

/* ── Pinch and pan (CODE-13) ────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

type PinchOpts = {
  max?: number
  /** The scale a double tap zooms to (a second tap at that scale resets). */
  doubleTap?: number
  /** A horizontal swipe at scale 1 (prev / next picture): +1 = to the next, -1 = to the previous. */
  onSwipe?: (dir: 1 | -1) => void
  /** Turn the gesture off (the viewer is closed, or showing something that is not a picture). */
  enabled?: boolean
}

/**
 * Attach to a viewport element; the picture inside takes `transform: translate(var(--om-pan-x), var(--om-pan-y)) scale(var(--om-zoom))`
 * (written on the element, so nothing re-renders). Returns nothing — read `el.dataset.zoom` ("1" at rest) if a caller needs to know.
 */
export function usePinchPan(ref: RefObject<HTMLElement | null>, { max = 4, doubleTap = 2.5, onSwipe, enabled = true }: PinchOpts = {}) {
  const swipe = useRef(onSwipe)
  useEffect(() => { swipe.current = onSwipe })
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let scale = 1, x = 0, y = 0
    let pinch: { d: number; s: number } | null = null
    let pan: { x: number; y: number; ox: number; oy: number } | null = null
    let tapAt = 0, tapX = 0, tapY = 0, moved = false
    let sx = 0, sy = 0
    const write = () => {
      el.style.setProperty('--om-zoom', String(scale)); el.style.setProperty('--om-pan-x', `${x}px`); el.style.setProperty('--om-pan-y', `${y}px`)
      el.dataset.zoom = scale.toFixed(2).replace(/\.?0+$/, '')
    }
    const clamp = () => {
      const w = el.clientWidth * (scale - 1) / 2, h = el.clientHeight * (scale - 1) / 2
      x = Math.max(-w, Math.min(w, x)); y = Math.max(-h, Math.min(h, y))
    }
    const dist = (t: TouchList) => Math.hypot(t[0]!.clientX - t[1]!.clientX, t[0]!.clientY - t[1]!.clientY)
    const start = (e: TouchEvent) => {
      if (e.touches.length === 2) { pinch = { d: dist(e.touches), s: scale }; pan = null; moved = true; return }
      const t = e.touches[0]!
      sx = t.clientX; sy = t.clientY; moved = false
      if (scale > 1) pan = { x: t.clientX, y: t.clientY, ox: x, oy: y }
    }
    const move = (e: TouchEvent) => {
      if (pinch && e.touches.length === 2) {
        scale = Math.max(1, Math.min(max, pinch.s * dist(e.touches) / pinch.d)); clamp(); write()
        if (e.cancelable) e.preventDefault()
        return
      }
      const t = e.touches[0]!
      if (Math.abs(t.clientX - sx) + Math.abs(t.clientY - sy) > 6) moved = true
      if (pan && scale > 1) { x = pan.ox + t.clientX - pan.x; y = pan.oy + t.clientY - pan.y; clamp(); write(); if (e.cancelable) e.preventDefault() }
    }
    const end = (e: TouchEvent) => {
      if (pinch && e.touches.length < 2) { pinch = null; if (scale < 1.05) { scale = 1; x = 0; y = 0; write() } }
      if (e.touches.length > 0) return
      const t = e.changedTouches[0]
      if (!t) return
      if (!moved) {   // a tap: two in 300ms at about the same place toggle the zoom
        const now = e.timeStamp
        if (now - tapAt < 300 && Math.hypot(t.clientX - tapX, t.clientY - tapY) < 30) {
          scale = scale > 1 ? 1 : doubleTap; x = 0; y = 0; clamp(); write(); tapAt = 0
        } else { tapAt = now; tapX = t.clientX; tapY = t.clientY }
        return
      }
      if (scale === 1 && !pinch) {
        const dx = t.clientX - sx, dy = t.clientY - sy
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) swipe.current?.(dx < 0 ? 1 : -1)
      }
      pan = null
    }
    write()
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end, { passive: true })
    el.addEventListener('touchcancel', end, { passive: true })
    return () => {
      el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end)
      el.style.removeProperty('--om-zoom'); el.style.removeProperty('--om-pan-x'); el.style.removeProperty('--om-pan-y'); delete el.dataset.zoom
    }
  }, [ref, max, doubleTap, enabled])
}
