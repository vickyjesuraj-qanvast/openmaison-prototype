'use client'

import { useEffect } from 'react'

/**
 * (REG-4877, his call 16 on card c16 — the pending calls build 2026-11-03; PK3's held R-1) **The page fits above the keyboard on an Android phone.**
 * The root layout asks for `interactive-widget=resizes-content` (app/layout.tsx), so Chrome, Samsung Internet and Firefox on Android lay the
 * whole app out in the room above the keys — the project's name, Stage and tabs stay at the top and the box being typed in sits on the keys
 * with Send beside it. iPhone's Safari doesn't read the setting: there the window keeps its height, nothing here wakes, and nothing changes.
 *
 * What would ride on the keys instead is stepped away while a field holds them — the card's check: the phone's dock, a project's site bar, the
 * Maison AI button and the sticky feet (the Quote screen's, the Contract screen's, a list's bulk bar). While a field that takes typing has
 * focus AND the window is shorter than it was at rest by a keyboard's height (only a resized page is), `html[data-om-typing]` is set: the dock's
 * height token is 0 (app/globals.css) and the dock frame — the studio's dock, the portal's bar, a project's site bar — and the Maison AI button
 * step away (their own stylesheets); and, generically, every other foot fixed or stuck to the screen's foot (sampled along its last 120 px)
 * that doesn't hold the field, isn't an overlay (a sheet's own pinned foot stays above the keys, as wanted) and isn't a panel (taller than 40%
 * of the room) is marked `data-om-keys-away` until the keys go down. Nothing at rest changes.
 */
const KEYBOARD = 150   // px — a window this much shorter than at rest has a keyboard in it (a URL bar's slide is ~56)
const BAND = [4, 24, 48, 72, 96, 120]
const TEXT_INPUT = /^(text|search|email|tel|url|number|password|date|datetime-local|time|month|week)$/
const OVERLAY = '[role="dialog"], [aria-modal="true"], [data-om-menu], [data-om-snackbar]'

const takesTyping = (el: Element | null): boolean => {
  if (!el || !(el instanceof HTMLElement)) return false
  if (el.isContentEditable) return true
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled
  if (el instanceof HTMLInputElement) return TEXT_INPUT.test(el.type || 'text') && !el.readOnly && !el.disabled
  return false
}

/** The foot an element belongs to: its nearest ancestor fixed or stuck to the screen's foot, else null. */
const footOf = (el: Element | null, room: number): HTMLElement | null => {
  for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
    const cs = getComputedStyle(n)
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue
    if (cs.bottom === 'auto') return null   // stuck to the top (a header, a tab strip) — not a foot
    const r = n.getBoundingClientRect()
    return r.height <= room * 0.4 ? (n as HTMLElement) : null
  }
  return null
}

export function KeyboardRoom() {
  useEffect(() => {
    if (!window.matchMedia('(hover: none)').matches) return   // a mouse never brings an on-screen keyboard
    const root = document.documentElement
    let rest = window.innerHeight
    let restWidth = window.innerWidth
    let on = false
    let marked: HTMLElement[] = []
    let frame = 0
    const unmark = () => { for (const el of marked) el.removeAttribute('data-om-keys-away'); marked = [] }
    const markFeet = () => {
      const active = document.activeElement
      const w = window.innerWidth, h = window.innerHeight
      const xs = [8, w * 0.25, w * 0.5, w * 0.75, w - 40, w - 8]
      const found = new Set<HTMLElement>()
      for (const dy of BAND) for (const x of xs) {
        const foot = footOf(document.elementFromPoint(x, h - dy), h)
        if (!foot || found.has(foot) || (active && foot.contains(active)) || foot.closest(OVERLAY)) continue
        found.add(foot)
      }
      for (const el of found) { el.setAttribute('data-om-keys-away', ''); marked.push(el) }
    }
    const apply = () => {
      frame = 0
      const h = window.innerHeight, w = window.innerWidth
      if (w !== restWidth) { rest = h; restWidth = w }   // turned: the new width's room is the rest
      const typing = takesTyping(document.activeElement)
      if (!typing && h > rest) rest = h
      const keys = typing && h < rest - KEYBOARD
      if (keys === on) return
      on = keys
      if (keys) { markFeet(); root.setAttribute('data-om-typing', '') }
      else { root.removeAttribute('data-om-typing'); unmark(); rest = Math.max(rest, window.innerHeight) }
    }
    const later = () => { if (!frame) frame = requestAnimationFrame(apply) }
    window.addEventListener('resize', later)
    document.addEventListener('focusin', later)
    document.addEventListener('focusout', later)
    return () => {
      window.removeEventListener('resize', later); document.removeEventListener('focusin', later); document.removeEventListener('focusout', later)
      if (frame) cancelAnimationFrame(frame)
      root.removeAttribute('data-om-typing'); unmark()
    }
  }, [])
  return null
}
