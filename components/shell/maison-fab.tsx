'use client'

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { animate } from 'motion/react'
import { Tooltip } from '@/components/om/tooltip'
import { usePageFootWatch } from '@/components/om/page-foot'
import { MOBILE, useMediaQuery } from '@/lib/breakpoint'
import { FAB_MOVES, isAskKey, keyboardHeldElsewhere, saveFabPlace, useFabHidden, useFabPlaces, useFabPresence, useOpenRequest, type FabClass } from '@/lib/maison-ai'
import { markUsed } from '@/lib/keys/store'
import { spring } from '@/lib/motion'
import styles from './maison-fab.module.css'

/**
 * Maison AI floating button — 48px, bottom-right 24px, glow per mock asset.
 * A4 (approved): opens the scripted suggestion sheet; the sheet itself ships
 * with M1 (its content depends on the listing context). Until then the press
 * animates but takes no action — replaced within this same milestone train.
 */
export function MaisonFab({ onPress, raised = false, className, quietTop = false }: { onPress?: () => void; raised?: boolean; /** An app frame that fills the bottom-right corner (the AI Visualizer's rail) moves the FAB to its own clear spot. */ className?: string
  /** (S42 audit A-12) A page whose first screen holds its own Ask box and row buttons where the FAB floats (the Dashboard): on a phone the
      button starts tucked and stays tucked at the top — it comes back as the page scrolls up mid-way or stops at its end. */
  quietTop?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null)
  /* (Projects on the move 2026-11-02, P-01 — row 628) under a finger the member drags the button to either edge (`useDragToEdge`) and may hide
     it for the session (the sheet's foot). An app frame that places its own button (`className` — the AI Visualizer's clear spot above its
     stage) keeps that spot: it is hidden like any other, never moved. The desk never sees any of it (`FAB_MOVES`). */
  const movable = useMediaQuery(FAB_MOVES) && !className
  const phone = useMediaQuery(MOBILE)
  const cls: FabClass = phone ? 'phone' : 'tablet'
  const place = useFabPlaces()[cls]
  const left = movable && place?.side === 'left'
  const hidden = useFabHidden()
  useFabPresence()
  usePageFootWatch()   // (the phone pass 2026-11-29 — REG-7203) a page's declared foot (`data-page-foot`): the button rides above it, or tucks
  useTuckOnScroll(wrap, quietTop)
  useStepAside(wrap, !className)   // (REG-4865) an app frame's own spot (the Visualizer's, beside its rail) never slides
  useAskKey(onPress)
  useOpenRequest(() => onPress?.())   // (P-01) More › Maison AI and search's row, while the button is hidden
  useLift(wrap, movable ? place?.y ?? 0 : 0, phone)
  useLeftEdge(wrap, movable && !phone)
  const drag = useDragToEdge(wrap, movable, cls, phone)
  return (
    <div ref={wrap} className={`${styles.wrap} ${className ?? ''}`} data-raised={raised || undefined} data-maison-fab="" data-side={left ? 'left' : undefined} data-hidden={hidden || undefined}>
      <Tooltip label="Maison AI" side={left ? 'right' : 'left'} shortcut="maison">
        <button type="button" className={styles.button} aria-label="Maison AI" onClick={() => { if (drag.consumeClick()) return; onPress?.() }} onPointerDown={drag.onPointerDown}>
          <span className={styles.glyph}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/figma-assets/maison-ai-fab.svg" alt="" draggable={false} />
          </span>
        </button>
      </Tooltip>
    </div>
  )
}

/* ── (Projects on the move 2026-11-02, P-01 — Urban Home's row 628) Drag to either edge. A press that travels more than 8 px drags the button
   (a press that doesn't is a tap and opens Maison AI, as always); it follows the finger and, let go, settles 16 in from the nearer side (24 on a
   tablet, the safe area added — the stylesheet's `data-side`) at the height it was dropped: `y` px above its resting floor (the dock, a bar, a
   sticky foot — whatever the stylesheet's rules rest it on, so every step-over keeps its bottom), never above the top bar + 16. A drop within
   24 of the floor rests on the floor. The settle is the house spring (`spring.settle`); reduced motion lands it at once. ── */
const DRAG_START = 8
const SNAP_FLOOR = 24
/** A CSS length as px, read the way the stylesheet would lay it (the top bar's token carries env() and is 0 off a level-1 page). */
const cssPx = (expr: string): number => {
  const probe = document.createElement('div')
  probe.style.cssText = `position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;height:${expr}`
  document.body.appendChild(probe)
  const h = probe.getBoundingClientRect().height
  probe.remove()
  return h
}
/** The highest the button may rest: 16 under the phone's top bar, 16 under a tablet's top edge (the safe area added on both). */
const topLimit = (phone: boolean) => cssPx(phone ? 'var(--app-mobile-bar-height, 0px)' : 'env(safe-area-inset-top, 0px)') + 16
/** The most the button may be lifted off its floor right now. */
const maxLift = (el: HTMLElement, phone: boolean) => {
  const floor = parseFloat(getComputedStyle(el).bottom) || 0
  return Math.max(0, window.innerHeight - topLimit(phone) - (el.offsetHeight || 48) - floor)
}
const setLift = (el: HTMLElement, y: number) => {
  if (y > 0) { el.style.setProperty('--fab-lift', `${Math.round(y)}px`); el.setAttribute('data-lifted', '') }
  else { el.style.removeProperty('--fab-lift'); el.removeAttribute('data-lifted') }
}
/** The member's height, kept inside the screen as it turns, as a bar steps the floor up, as the window changes. Written on the element (the
    stylesheet's `margin-bottom: var(--fab-lift)` under the touch rule) — never in render, it is measured. */
function useLift(wrap: RefObject<HTMLDivElement | null>, y: number, phone: boolean) {
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    if (y <= 0) { setLift(el, 0); return }
    let frame = 0
    const fit = () => { frame = 0; setLift(el, Math.min(y, maxLift(el, phone))) }
    const later = () => { if (!frame) frame = requestAnimationFrame(fit) }
    fit()
    window.addEventListener('resize', later)
    const mo = new MutationObserver(later)
    mo.observe(document.body, { attributes: true })
    /* no clear on the way out: the next height (or none) is written by the next run, so a drop's spring never loses its place mid-flight */
    return () => { window.removeEventListener('resize', later); mo.disconnect(); if (frame) cancelAnimationFrame(frame) }
  }, [wrap, y, phone])
}
/** A tablet's left edge is the rail's (the shell's 52 — 216 pinned — beside the page; an editor has none): the button rests 24 in from it, as it
    rests 24 in from the right. Written as `--fab-edge` for the stylesheet's `data-side="left"`, measured, never in render. */
const RAIL = 'nav[aria-label="Workspace"]'
function useLeftEdge(wrap: RefObject<HTMLDivElement | null>, on: boolean) {
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    if (!on) { el.style.removeProperty('--fab-edge'); return }
    let frame = 0
    const measure = () => {
      frame = 0
      const rail = document.querySelector<HTMLElement>(RAIL)
      const r = rail?.getBoundingClientRect()
      el.style.setProperty('--fab-edge', `${Math.round(r && r.width > 0 ? r.right : cssPx('env(safe-area-inset-left, 0px)'))}px`)
    }
    const later = () => { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    window.addEventListener('resize', later)
    const ro = new ResizeObserver(later)
    const rail = document.querySelector<HTMLElement>(RAIL)
    if (rail) ro.observe(rail)
    return () => { window.removeEventListener('resize', later); ro.disconnect(); if (frame) cancelAnimationFrame(frame) }
  }, [wrap, on])
}
function useDragToEdge(wrap: RefObject<HTMLDivElement | null>, on: boolean, cls: FabClass, phone: boolean) {
  const dragged = useRef(false)
  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const el = wrap.current
    if (!on || !el || e.button !== 0 || el.hasAttribute('data-dragging')) return
    const id = e.pointerId, start = { x: e.clientX, y: e.clientY }, box = el.getBoundingClientRect(), btn = e.currentTarget
    let moving = false
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y
      if (!moving) {
        if (Math.hypot(dx, dy) <= DRAG_START) return
        moving = true
        el.setAttribute('data-dragging', '')
        try { btn.setPointerCapture(id) } catch { /* the window still hears it */ }
      }
      /* the finger leads; the button never leaves the screen */
      const x = Math.min(Math.max(dx, -box.left), window.innerWidth - box.right)
      const y = Math.min(Math.max(dy, -box.top), window.innerHeight - box.bottom)
      el.style.transform = `translate(${x}px, ${y}px)`
    }
    const done = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', done); window.removeEventListener('pointercancel', done)
      if (!moving) return
      dragged.current = true   // the click this press makes is the drop, not a press
      window.setTimeout(() => { dragged.current = false }, 400)
      if (ev.type === 'pointercancel') { el.style.transform = ''; el.removeAttribute('data-dragging'); return }
      settle(el, cls, phone)
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', done); window.addEventListener('pointercancel', done)
  }
  return { onPointerDown, consumeClick: () => { if (!dragged.current) return false; dragged.current = false; return true } }
}
/** Where a drop lands: the nearer side, the height it was let go at (off the floor, under the top), then the spring from there to the place. */
function settle(el: HTMLDivElement, cls: FabClass, phone: boolean) {
  const before = el.getBoundingClientRect()
  const side = before.left + before.width / 2 < window.innerWidth / 2 ? 'left' : 'right'
  el.style.transform = ''
  if (side === 'left') el.setAttribute('data-side', 'left'); else el.removeAttribute('data-side')
  setLift(el, 0)
  const floor = parseFloat(getComputedStyle(el).bottom) || 0
  const lifted = Math.min(Math.max(0, window.innerHeight - before.bottom - floor), maxLift(el, phone))
  const y = lifted < SNAP_FLOOR ? 0 : Math.round(lifted)
  setLift(el, y)
  const after = el.getBoundingClientRect()
  saveFabPlace(cls, { side, y })
  const fx = before.left - after.left, fy = before.top - after.top
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || (Math.abs(fx) < 1 && Math.abs(fy) < 1)) { el.removeAttribute('data-dragging'); el.dispatchEvent(new Event('fab:placed')); return }
  el.style.transform = `translate(${fx}px, ${fy}px)`
  void animate(0, 1, { ...spring.settle, onUpdate: (t) => { el.style.transform = `translate(${fx * (1 - t)}px, ${fy * (1 - t)}px)` } }).then(() => {
    el.style.transform = ''
    el.removeAttribute('data-dragging')
    el.dispatchEvent(new Event('fab:placed'))
  })
}

/**
 * (the Dashboard redesigned 2026-10-26 — his Q-09, lane D4) ⌘J / Ctrl J asks Maison AI: the sheet this button opens comes up with the caret in its
 * Ask box (or the box takes the caret, when the sheet is already open). One listener per button, so every page that has the button — the shell's
 * and each editor's own — answers it; the Dashboard's docked field answers it there (the button steps aside). A dialog that holds the keyboard
 * keeps it, as ⌘K's rule. Works while typing elsewhere: it is a ⌘ key.
 */
const ASK_FIELD = '[data-testid="maison-ask"] input'
function useAskKey(onPress?: () => void) {
  const press = useRef(onPress)
  useEffect(() => { press.current = onPress })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isAskKey(e) || e.defaultPrevented || keyboardHeldElsewhere()) return
      e.preventDefault()
      markUsed('maison')
      const focus = () => { const f = document.querySelector<HTMLInputElement>(ASK_FIELD); if (f) { f.focus(); return true } return false }
      if (focus()) return
      press.current?.()
      let tries = 0
      const again = () => { if (!focus() && (tries += 1) < 30) requestAnimationFrame(again) }
      requestAnimationFrame(again)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/**
 * (the calm UI build 2026-10-27 — the audit's 5-50 · 6-28 · 1-43 · 3-09, T-15: the Maison AI button never covers what you read or press) The
 * button **steps aside** (`data-aside`) while something of the page sits under its resting place. At a desk (`fade`): a control, a line of
 * words or a picture (it covered "7 leads" on Members, a row's "Open", a column-settings button at 1440) — it fades out of sight and comes back
 * as the pointer nears its corner (within `NEAR` px); its own 48 box still takes a press there, as it always did, so nothing under it changes
 * hands. Under a finger (`pass`): only a filled button (X-Ray's Send to client — 6-28) — it fades AND lets the tap through to that button; the
 * phone's slide-away on scroll and the page's one end band (`--om-page-end`) do the rest. It comes back the moment nothing is under it and whenever it holds
 * keyboard focus; ⌘J always asks. What is under it is read on a scroll, a resize and once a second (a list that loads late). An overlay over
 * the page (a sheet, a menu, the snackbar) is never "the page under it".
 * (the restore 2026-10-31 — R-16) The desk's `fade` is off: at a desk the button rests in sight in its corner, as before; only a finger's `pass`
 * remains.
 * (Projects on the move 2026-11-02, P-02 — PM-01: at rest on a phone it sat on Decline, Mark done, Zoom in, Add an option, Send, Not received, a
 * row's ⋮ — text and outlined buttons, links, chips, which a tap under it never reached) Under a finger **any** control under its resting place
 * counts, as a filled button did: on a phone it **tucks** (`tuck` — the scroll-down slide, `data-tucked`'s own) and comes back when nothing is
 * under it, or the moment the page scrolls up mid-way (the member reaching for it — it stays until the page scrolls down again); a touch
 * tablet, which already keeps it out of sight until the page's end, lets the tap through (`pass`), as before. Its resting place is read from
 * where it rests now — either edge, at the member's height (P-01).
 */
const NEAR = 120
/** (REG-4865, his call 2 on c02-r16 — the pending calls build 2026-11-03) at a desk, how far the button slides out into the page's right margin
    while words or a control sit under its corner — two thirds of it stay in sight, the spark visible and pressable */
const EDGE_SLIDE = 28
/** a filled button — the one a thumb must reach (the DS Button's filled appearance) */
const FILLED = '[data-appearance="filled"]'
/** an open conversation — it has its own composer at the foot, which the button never sits on (B3's `project-conversation`) */
const CONVERSATION = '[data-testid="project-conversation"]'
/** (the phone pass 2026-11-29 — REG-7203) a place someone writes — a composer, a form's field row (the Notes tab's Save row, "Add a to-do…"): under a
    finger the button never rests on one, declared foot or not; a page that declares its foot (`data-page-foot`) has the button ride above it instead */
const WRITING = 'form, [data-page-foot], [data-composer]'
const FIELD = 'textarea, [contenteditable="true"], input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"])'
/** a field's own box, or a composer-sized box (≤ 260 tall — a Save row, a quick-add row) holding a field: a page's tall frame that happens to hold a
    search box far above never counts */
const writingUnder = (n: Element): boolean => {
  if (n.closest(WRITING) || n.closest(FIELD)) return true
  for (let e: Element | null = n, i = 0; e && e !== document.body && i < 4; e = e.parentElement, i++) {
    if (e.getBoundingClientRect().height > 260) break
    if (e.querySelector(FIELD)) return true
  }
  return false
}
const OVERLAY = '[role="dialog"], [aria-modal="true"], [data-om-menu], [data-om-snackbar], [data-maison-fab]'
const CONTROL = 'button, a[href], input, textarea, select, [role="button"], [role="link"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [contenteditable="true"]'
/** Below this movement a resting finger's jitter is not a scroll. */
const SCROLL_DEADZONE = 6
function useStepAside(wrap: RefObject<HTMLDivElement | null>, edge = true) {
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const desk = window.matchMedia('(hover: hover) and (min-width: 1025px)'), phone = window.matchMedia(MOBILE)
    let pointer: { x: number; y: number } | null = null
    let frame = 0
    /* (P-02) the member scrolled up mid-page — reaching for the button: it shows over what is under it until the page scrolls down again; and
       (P-01) where the member just dropped it, it stays in sight over whatever is there until the page next scrolls */
    let lastY = window.scrollY, reaching = false, dropped = false
    /* where the button rests — read from its own place (left · top, laid out by the stylesheet: either edge, the member's height), not from its
       box, which a tuck, a step aside or a drop's spring moves */
    const rest = () => {
      const cs = getComputedStyle(el)
      const w = el.offsetWidth || 48, h = el.offsetHeight || 48
      const left = parseFloat(cs.left), top = parseFloat(cs.top)
      return { left: Number.isFinite(left) ? left : window.innerWidth - 24 - w, top: Number.isFinite(top) ? top : window.innerHeight - 24 - h, w, h }
    }
    const textUnder = (node: Element, box: { left: number; top: number; w: number; h: number }) => {
      for (const c of Array.from(node.childNodes)) {
        if (c.nodeType !== 3 || !c.textContent?.trim()) continue
        const r = document.createRange(); r.selectNodeContents(c)
        for (const q of Array.from(r.getClientRects())) if (q.right > box.left && q.left < box.left + box.w && q.bottom > box.top && q.top < box.top + box.h) return true
      }
      return false
    }
    /* (the Leads round's landing 2026-11-02 — P-02 as PM-01 meant it) a control counts under a finger when the button hides a real share of it
       (a quarter or more): a row's ⋮, a Decline, an Edit. A whole card or a line's row whose corner it rests on stays reachable everywhere else,
       so it never hides the button — at 320 the phone's lead cards kept it out of sight at the listing's top. */
    const hides = (ctl: Element, box: { left: number; top: number; w: number; h: number }) => {
      const r = ctl.getBoundingClientRect()
      const area = r.width * r.height
      if (area <= 0) return false
      const w = Math.min(r.right, box.left + box.w) - Math.max(r.left, box.left), h = Math.min(r.bottom, box.top + box.h) - Math.max(r.top, box.top)
      return w > 0 && h > 0 && (w * h) / area >= 0.25
    }
    /* (the consistency round 2026-11-25 — REG-6400, A3-37: at 320 / 390 it rested on the Schedule's share-row ⋮, a milestone row's ›, Payments'
       "Show 4 more" — a big row or a wide button, so a quarter of the CONTROL was never hidden, while the one thing to press in it was) under a
       finger the control's own ink counts too: its ⋮ or › glyph, or a button's words, when the button hides a quarter or more of them — a lead
       card's words stay under it as REG-4049 wants (a card is a link, not a button, and its row's glyph is no ⋮ or ›) */
    const AFFORDANCE = new Set(['more_vert', 'more_horiz', 'chevron_right', 'keyboard_arrow_right', 'arrow_forward_ios', 'navigate_next'])
    const inkHides = (ctl: Element, top: Element, box: { left: number; top: number; w: number; h: number }) => {
      const glyph = top.closest('.msr, .mso')
      if (glyph && ctl.contains(glyph) && AFFORDANCE.has((glyph.textContent ?? '').trim()) && hides(glyph, box)) return true
      const button = ctl.tagName === 'BUTTON' || ctl.getAttribute('role') === 'button'
      if (!button || ctl.getBoundingClientRect().height > 64) return false
      for (const c of Array.from(top.childNodes)) {
        if (c.nodeType !== 3 || !c.textContent?.trim()) continue
        const r = document.createRange(); r.selectNodeContents(c)
        const q = r.getBoundingClientRect()
        const area = q.width * q.height
        const w = Math.min(q.right, box.left + box.w) - Math.max(q.left, box.left), h = Math.min(q.bottom, box.top + box.h) - Math.max(q.top, box.top)
        if (area > 0 && w > 0 && h > 0 && (w * h) / area >= 0.25) return true
      }
      return false
    }
    /* (round 19, lane M — PRJ-35: on a phone the button sat on "S$ 13,…" of the first Needs row, the end of Floorplan's demo note and a card's meta)
       under a finger what it would cover can also be READ: a money figure (a quarter or more of its line hidden, wherever it is — a row, a card), or
       a short line of words that is no control's (a note, a meta line — never a paragraph, which the phone's tuck would then chase down every page).
       A control's own words keep REG-4049's rule (a card is a link, its words stay under it); only its figure counts. */
    const MONEY = /S\$\s?\d/
    const readHides = (top: Element, box: { left: number; top: number; w: number; h: number }) => {
      const inControl = !!top.closest(CONTROL)
      for (const c of Array.from(top.childNodes)) {
        if (c.nodeType !== 3) continue
        const words = (c.textContent ?? '').trim()
        if (!words || (!MONEY.test(words) && (inControl || words.length > 80))) continue
        const r = document.createRange(); r.selectNodeContents(c)
        for (const q of Array.from(r.getClientRects())) {
          const area = q.width * q.height
          const w = Math.min(q.right, box.left + box.w) - Math.max(q.left, box.left), h = Math.min(q.bottom, box.top + box.h) - Math.max(q.top, box.top)
          if (area > 0 && w > 0 && h > 0 && (w * h) / area >= 0.25) return true
        }
      }
      return false
    }
    /* (To-dos round 2's landing 2026-11-20 — a bug fix) a control that waits for the pointer (a row's ⋮, "+ Add tags", the person-plus: present,
       opacity 0 at rest — the Calm screens rule 2, REG-4580s) is nobody's to see, so the button resting on it hides nothing: it is passed over
       until the pointer shows it */
    const seen = (n: Element) => { for (let e: Element | null = n; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return false } return true }
    const covers = (): boolean => {
      const box = rest()
      const pad = 4
      const xs = [box.left + pad, box.left + box.w / 2, box.left + box.w - pad], ys = [box.top + pad, box.top + box.h / 2, box.top + box.h - pad]
      for (const x of xs) for (const y of ys) {
        const top = document.elementsFromPoint(x, y).find((n) => !el.contains(n))
        if (!top || top === document.documentElement || top === document.body) continue
        if (top.closest(OVERLAY)) return false   // something over the page is where the button is — the page isn't under it
        if (!seen(top)) continue
        /* under a finger: a control it would hide (P-02), a filled button (6-28), an open conversation's composer (1-43) */
        if (!desk.matches) { const ctl = top.closest(CONTROL); if ((ctl && (hides(ctl, box) || inkHides(ctl, top, box))) || top.closest(FILLED) || top.closest(CONVERSATION) || writingUnder(top) || (phone.matches && readHides(top, box))) return true; continue }
        if (top.closest(CONTROL)) return true
        if (top.tagName === 'IMG' || textUnder(top, box)) return true
      }
      return false
    }
    const near = () => { if (!pointer) return false; const b = rest(); return pointer.x > b.left - NEAR && pointer.y > b.top - NEAR }
    /* (REG-4865) at a desk the pointer "comes near" the button where the button itself is — the strip it slid into, 8 round — so a pointer on
       the ⋮, the count or the Save under its resting place never pulls it back over them; once whole it stays whole while the pointer is
       on it (the strip starts inside the whole button: no flicker) */
    const nearEdge = () => { if (!pointer) return false; const b = rest(); return pointer.x >= b.left + EDGE_SLIDE - 8 && pointer.y >= b.top - 8 && pointer.y <= b.top + b.h + 8 }
    const apply = () => {
      frame = 0
      if (el.hasAttribute('data-dragging')) return   // (P-01) a finger is carrying it — what was under its old place no longer counts
      /* (the restore 2026-10-31 — R-16) at a desk the button is in sight at rest, always, as before the calm UI build's fade (5-50 · 1-43): it
         never steps aside there; under a finger any control under it (P-02) — a phone tucks it, a touch tablet lets the tap through */
      if (document.body.hasAttribute('data-om-no-fab-aside')) { el.removeAttribute('data-aside'); return }
      /* (REG-4865, his call 2 on c02-r16) …and at a desk, while words or a control sit under its corner, it slides 28 px out into the page's right
         margin (`edge`) — never out of sight (R-16 holds), so the row's ⋮, the count or the Save under it reads and takes a press; it slides
         back whole when the pointer comes onto it, when it holds keyboard focus (the stylesheet) and wherever nothing sits under it */
      if (desk.matches) { if (!edge || nearEdge() || !covers()) el.removeAttribute('data-aside'); else el.setAttribute('data-aside', 'edge'); return }
      if (near() || dropped || !covers() || (phone.matches && reaching)) el.removeAttribute('data-aside')
      else el.setAttribute('data-aside', phone.matches ? 'tuck' : 'pass')
    }
    const later = () => { if (!frame) frame = requestAnimationFrame(apply) }
    const onScroll = () => {
      const y = window.scrollY, d = y - lastY
      if (Math.abs(d) >= SCROLL_DEADZONE) dropped = false
      if (y <= 0) { reaching = false; lastY = y }
      else if (Math.abs(d) >= SCROLL_DEADZONE) { reaching = d < 0; lastY = y }
      later()
    }
    const placed = () => { dropped = true; lastY = window.scrollY; later() }
    const onMove = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const was = near(), wasEdge = nearEdge(); pointer = { x: e.clientX, y: e.clientY }; if (near() !== was || nearEdge() !== wasEdge) later() }
    const tick = window.setInterval(later, 1000)
    window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', later)
    window.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('fab:placed', placed)   // (P-01) dropped somewhere new: it stays where the member put it until the page scrolls
    later()
    return () => { window.clearInterval(tick); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', later); window.removeEventListener('pointermove', onMove); el.removeEventListener('fab:placed', placed); if (frame) cancelAnimationFrame(frame); el.removeAttribute('data-aside') }
  }, [wrap, edge])
}

/** (Leads on the move — the landing's FAB rule, 2026-10-23) A touch tablet: 768–1024 with a finger (REG-307's query, above the phone's own). */
const TOUCH_TABLET_ONLY = '(hover: none) and (min-width: 768px) and (max-width: 1024px)'
/** Every width the rules below can apply at — the desk (≥1025) keeps the mock's button. */
const NARROW = '(max-width: 1024px)'

/**
 * Where the button rests, one rule (written as `data-tucked`; the stylesheet slides it away, reduced motion swaps the slide for an instant change;
 * a button that holds keyboard focus never leaves, `:has(:focus-visible)` — a tap's focus no longer holds it, B-H1 2026-11-03):
 *  · (wave E, E4 — the owner's call on the FAB, gallery-3) On a phone (≤767) it slides away while the page scrolls down — the cards' corner chips
 *    and the last lines it sat on come clear — and comes back the moment the page scrolls up, or when it stops at its end (where the page's own
 *    bottom clearance keeps it off the content). `quietTop` (S42 A-12): it starts tucked at the top.
 *  · (Leads on the move — the landing's FAB rule, 2026-10-23) **At its end only** on a touch tablet (768–1024): it rests out of sight while there
 *    is page below and shows once the page sits at its end, or does not scroll at all. A tablet's table rows carry a frozen ⋮ exactly under the
 *    button's corner (the Leads, Quotes and Contracts tablet tables). The page's height is watched, so a list that grows or shrinks under it
 *    moves it with the page.
 *  · A mouse at 768–1024 keeps the desk's button.
 */
function useTuckOnScroll(wrap: RefObject<HTMLDivElement | null>, quietTop: boolean) {
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const phone = window.matchMedia(MOBILE), tablet = window.matchMedia(TOUCH_TABLET_ONLY), narrow = window.matchMedia(NARROW)
    const atEndOnly = () => tablet.matches
    /** Below this movement a resting finger's jitter is not a scroll. */
    const DEADZONE = 6
    let last = window.scrollY
    let frame = 0
    let on = false
    const show = () => el.removeAttribute('data-tucked')
    const tuck = () => el.setAttribute('data-tucked', '')
    const apply = () => {
      frame = 0
      const y = window.scrollY
      if (el.hasAttribute('data-dragging')) { last = y; return }   // (P-01) a finger is carrying it
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (atEndOnly()) { last = y; if (y >= max - 2) show(); else tuck(); return }
      if (!phone.matches) { last = y; show(); return }
      /* stopped at the end (a rubber-band past it counts as there): back; at the top: back — but for a quiet-top page, which keeps it tucked */
      if (y >= max - 2 && y > 0) { last = y; show(); return }
      if (y <= 0) { last = y; if (quietTop) tuck(); else show(); return }
      const delta = y - last
      if (Math.abs(delta) < DEADZONE) return
      last = y
      if (delta > 0) tuck()
      else show()
    }
    const later = () => { if (!frame) frame = requestAnimationFrame(apply) }
    const ro = new ResizeObserver(later)
    const enable = () => {
      if (on) return
      on = true; last = window.scrollY
      if (quietTop && last <= 0 && phone.matches) tuck()
      apply()
      window.addEventListener('scroll', later, { passive: true }); window.addEventListener('resize', later)
      ro.observe(document.body)
    }
    const disable = () => {
      if (!on) return
      on = false
      window.removeEventListener('scroll', later); window.removeEventListener('resize', later); ro.disconnect()
      if (frame) cancelAnimationFrame(frame); frame = 0; show()
    }
    /* ≤1024 only, following a rotation across the breakpoints — a tablet that turns into phone width picks the phone's rule up, the desk gets
       its button back */
    const sync = () => (narrow.matches ? (enable(), later()) : disable())
    sync()
    narrow.addEventListener('change', sync); phone.addEventListener('change', later); tablet.addEventListener('change', later)
    return () => { narrow.removeEventListener('change', sync); phone.removeEventListener('change', later); tablet.removeEventListener('change', later); disable() }
  }, [wrap, quietTop])
}
