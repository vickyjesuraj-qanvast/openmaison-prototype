'use client'

import { useEffect } from 'react'

/**
 * (the phone pass 2026-11-29 — REG-7203, Vicky: "fix all the pages … purely from the mobile experience pov"; the phone standard's rule 7: "nothing
 * floats over what you need") **A page declares its foot; the floating things rest above it.**
 *
 * A page marks what it pins to the bottom of a phone screen — a composer, a sticky foot, a bottom action bar, the house save bar — with
 * `data-page-foot` (`""` the Maison AI button rides above it · `"tuck"` the button tucks away while it shows). While such a foot is on screen and
 * reaches the screen's bottom band, this watcher writes, on ≤767 and under a finger up to 1024 (the house touch rule, REG-307):
 *  - `--page-foot` on the root: how far the highest foot's top edge sits above the screen's bottom (px) — the Maison AI button rests 16 above it
 *    (components/shell/maison-fab.module.css), and so does the snackbar (components/om/snackbar.module.css);
 *  - `body[data-om-page-foot]` = `ride` | `tuck`;
 *  - `--page-foot-pinned` + `body[data-om-page-foot-pinned]` when the foot is pinned (fixed or sticky) — the page's end clearance grows by it
 *    (app/globals.css `--fab-clearance`), so the last row is never under the foot and the button. An in-flow foot (a composer that ends the page)
 *    lifts the button only: it is the page's end already.
 * (the phone pass's call q31, Vicky 2026-12-01 — REG-7818) …on a phone only. On a touch tablet (and a phone held sideways, whose button keeps the
 * tablet's rule) a foot that just ends the page counts for nothing — in flow, or sticky but resting at its own place at the page's end rather than
 * held on the screen's bottom edge: the button already waits for the page's end there (maison-fab.module.css), and lifted above To-dos' quick add
 * it rode up onto the last row's ⋮ and tucked away. A foot held on the screen's bottom lifts it at every width; a phone keeps it riding above
 * its pinned quick add.
 * A foot inside a dialog or a sheet is the sheet's (the button is under the sheet; the sheet lifts the snackbar itself, `useSheetFootLift`).
 * (round 19, F-4 — CODE-17) It is the one watcher of the bottom edge: the variables it writes (`--page-foot`, `--page-foot-pinned`) compose, with the dock, an
 * open sheet's foot (`--sheet-foot`, sheet.tsx) and the keyboard (`--om-keyboard`, components/shell/keyboard-room.tsx), into `--om-inset-bottom`
 * (app/globals.css) — what every floating piece rests above, at `calc(var(--om-inset-bottom) + 16px)`. The old names stay as written.
 * The desk (≥1025, and a mouse at 768–1024) never runs it — byte-identical. One watcher for the page however many pieces ask (the button, the
 * snackbar host): counted.
 */
const QUERY = '(max-width: 767px), (hover: none) and (max-width: 1024px)'
const PHONE = '(max-width: 767px)'
const OVERLAY = '[role="dialog"], [aria-modal="true"], [data-om-menu]'
/** How close to the screen's bottom a foot must reach to count — the dock's band and a little: a foot above the dock reaches it, a card in the
    page's middle never does. */
const BAND = 96

/** (REG-7818) Held on the screen's bottom edge: fixed, or sticky and resting on its stick line — not a sticky foot at its own place at the page's
    end, nor one in flow. */
const heldOf = (el: Element, vh: number): boolean => {
  for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
    const cs = getComputedStyle(n)
    if (cs.position === 'fixed') return true
    if (cs.position === 'sticky') {
      const edge = parseFloat(cs.bottom)
      return !Number.isNaN(edge) && Math.abs(n.getBoundingClientRect().bottom - (vh - edge)) <= 1
    }
  }
  return false
}

let users = 0
let stop: (() => void) | null = null

const pinnedOf = (el: Element): boolean => {
  for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
    const p = getComputedStyle(n).position
    if (p === 'fixed' || p === 'sticky') return true
  }
  return false
}

function start(): () => void {
  const root = document.documentElement, body = document.body
  const mq = window.matchMedia(QUERY), phone = window.matchMedia(PHONE)
  let frame = 0
  const clear = () => {
    root.style.removeProperty('--page-foot'); root.style.removeProperty('--page-foot-pinned')
    body.removeAttribute('data-om-page-foot'); body.removeAttribute('data-om-page-foot-pinned')
  }
  const measure = () => {
    frame = 0
    if (!mq.matches) { clear(); return }
    const vh = window.innerHeight
    let lift = 0, pinned = 0, tuck = false, any = false
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-page-foot]'))) {
      if (el.closest(OVERLAY)) continue
      const r = el.getBoundingClientRect()
      if (r.width < 1 || r.height < 1 || r.top >= vh || r.bottom < vh - BAND) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) continue
      if (!phone.matches && !heldOf(el, vh)) continue   // (REG-7818) a touch tablet: a foot that just ends the page lifts nothing
      any = true
      const h = Math.max(0, Math.round(vh - r.top))
      lift = Math.max(lift, h)
      if (pinnedOf(el)) pinned = Math.max(pinned, h)
      if (el.getAttribute('data-page-foot') === 'tuck') tuck = true
    }
    if (!any) { clear(); return }
    root.style.setProperty('--page-foot', `${lift}px`)
    const mode = tuck ? 'tuck' : 'ride'
    if (body.getAttribute('data-om-page-foot') !== mode) body.setAttribute('data-om-page-foot', mode)
    if (pinned > 0) { root.style.setProperty('--page-foot-pinned', `${pinned}px`); if (!body.hasAttribute('data-om-page-foot-pinned')) body.setAttribute('data-om-page-foot-pinned', '') }
    else { root.style.removeProperty('--page-foot-pinned'); body.removeAttribute('data-om-page-foot-pinned') }
  }
  const later = () => { if (!frame) frame = requestAnimationFrame(measure) }
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later)
  const observeFeet = () => { ro?.disconnect(); for (const el of Array.from(document.querySelectorAll('[data-page-foot]'))) ro?.observe(el) }
  const mo = new MutationObserver(() => { observeFeet(); later() })
  let on = false
  /* the observers run only where the rule applies (a phone, a touch tablet) — a desk never pays for them */
  const enable = () => {
    if (on) return
    on = true
    mo.observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-page-foot', 'hidden'] })
    observeFeet()
    window.addEventListener('scroll', later, { passive: true, capture: true })
    window.addEventListener('resize', later)
    /* (round 19, F-4 — CODE-19) no 1 s interval: a foot that rises moves no box an observer sees, but it always ends a transition or an animation —
       caught once on the body (capture), whichever foot it was; a foot's own show / hide is the mutation observer's `hidden` / `data-page-foot` */
    body.addEventListener('transitionend', later, { capture: true })
    body.addEventListener('animationend', later, { capture: true })
    measure()
  }
  const disable = () => {
    if (!on) return
    on = false
    window.removeEventListener('scroll', later, { capture: true }); window.removeEventListener('resize', later)
    body.removeEventListener('transitionend', later, { capture: true }); body.removeEventListener('animationend', later, { capture: true })
    ro?.disconnect(); mo.disconnect(); if (frame) { cancelAnimationFrame(frame); frame = 0 }
    clear()
  }
  const sync = () => (mq.matches ? enable() : disable())
  sync()
  mq.addEventListener('change', sync)
  return () => { mq.removeEventListener('change', sync); disable() }
}

/** Mount the page-foot watcher (the Maison AI button and the snackbar host each ask; one runs). */
export function usePageFootWatch(): void {
  useEffect(() => {
    users += 1
    if (users === 1) stop = start()
    return () => { users = Math.max(0, users - 1); if (users === 0 && stop) { stop(); stop = null } }
  }, [])
}
