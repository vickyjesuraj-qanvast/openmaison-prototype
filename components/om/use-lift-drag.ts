'use client'

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { animate } from 'motion/react'
import { spring } from '@/lib/motion'

/*
 * (round 6 2026-11-22, lane H — REG-5970…5973; the r4-D outcome's question 6, Vicky's "go with your recommendations") **The house lift** — one drag for the
 * boards whose cards are carried by a pointer: a press that travels LIFT_AFTER px lifts the card — a clone of it follows the pointer at
 * LIFT_SCALE, fixed to the window above the page, while the card's own place dims (`lifted`, the board's data-lifted) — the page wears the
 * dragging mark, the board rides its scrollers' edges each frame (edgeStep), Escape or the browser taking the gesture puts it back, and on
 * release the board says where it went: the clone holds there, dimmed (`data-pending`), while the board's host takes the drop, or settles
 * onto the card's place on the house spring (`spring.settle`) and gives way to it.
 *
 * The lifecycle is this hook's; each board keeps its own rules as arguments — which presses may lift, what the clone looks like, what a target
 * is, what a drop does, what is refused. Every board a pointer carries cards on is on it: the Leads Kanban (components/leads/kanban/board.tsx)
 * and the To-dos' Kanban (components/leads/tasks/tasks-board.tsx) — a card per hook — and the Dashboard's Arrange cards
 * (components/dashboard/frame/arrange.tsx — one hook for the page, a grip per card). (round 6 2026-11-22, lane H's follow-ups — REG-5974) The
 * Leads board joined it: a release that moves nothing settles back, Escape then a move neither lifts the card again nor leaves the page mark
 * on, and a clone held by the Move stage window comes back in full.
 *
 * Two ways in:
 *   · a card (the default) — it is also pressed to open, so it hears its own pointer and captures it only once it lifts: a still press stays
 *     its click, and the click that trails a drag is swallowed (`onClickCapture` in `press()`);
 *   · a handle (`handle: true`, the Dashboard's grip) — it captures the pointer at the press and hears it on the document, as its card may be
 *     drawn anew while it moves (a card that changes column is a new element).
 *
 * The page wears one mark while a card is lifted, `html.om-row-dragging` (globals.css — the grab cursor, no text selection; the Items grid's
 * too), and a Kanban's column snap rests under it (board.module.css), so the sideways ride reaches the far columns (REG-5975 · REG-5977).
 * Reduced motion: the clone settles at once — no spring — on every board (REG-5976). A card Escape put back never ends in a press, however
 * long the button stays down (REG-5979).
 */

/** px a press travels before it lifts — less is a click */
export const LIFT_AFTER = 4
/** the lifted clone's scale */
export const LIFT_SCALE = 1.03
/** (round 19, F-3 — CODE-09 · 11) ms a finger holds still on a card before it lifts — the house `useLongPress` timing. A finger never lifts on travel: a pan
 *  that starts without the hold stays the board's scroll. A mouse or a pen lifts after LIFT_AFTER px, as before. */
export const TOUCH_HOLD = 500
/** px a held finger may drift before the hold is a scroll instead */
const TOUCH_SLOP = 10
/** px inside a scroller's edge where it scrolls under a lifted card */
export const EDGE_ZONE = 72
/** px a frame at the very edge */
export const EDGE_STEP = 18

/**
 * How far a scroller moves this frame for a pointer `dist` px inside its edge (0 or less = on it or past it): the full step at the edge, less
 * the further in, nothing at EDGE_ZONE or further — rounded to the nearest px, one speed for every board (REG-5978: the Dashboard rounded up,
 * at most 1 px a frame faster).
 */
export function edgeStep(dist: number): number {
  return Math.round(EDGE_STEP * Math.min(1, Math.max(0, (EDGE_ZONE - dist) / EDGE_ZONE)))
}

/** The house's own question: has this person asked for less motion? (read at the moment, like the shell's other moves) */
const lessMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export type LiftDragOptions<K> = {
  /** a grip that captures the pointer at the press and hears it on the document (see the head); a card when left out */
  handle?: boolean
  /** May this press lift? The board's own rule — the button, the pointer, the part of the card pressed, a mode. Asked only while nothing is
   *  on the move (a clone out, held or settling blocks every press). */
  canStart: (e: ReactPointerEvent<HTMLElement>, key: K) => boolean
  /** the element that lifts — cloned into the clone, and the place the clone settles onto (unless `settleTo` says otherwise) */
  source: (key: K) => HTMLElement | null
  /** the board's look on the clone: its class, the handles it must not repeat (ids, test ids, list rows), its height */
  dress?: (clone: HTMLElement, rect: DOMRect) => void
  /** where the clone lives — the body unless the board says (the Dashboard's page, whose custom properties it needs) */
  ghostParent?: () => HTMLElement | null
  /** the card has lifted (the clone is out) */
  onLift?: (key: K) => void
  /** each pointer move while lifted, after the clone has followed */
  onMove?: (x: number, y: number, key: K) => void
  /** each animation frame while lifted: the board rides its scrollers' edges (edgeStep) and looks again */
  onFrame?: (x: number, y: number, key: K) => void
  /** the lift is over (a release, Escape, the browser taking the gesture) — before the drop is read */
  onEnd?: (key: K) => void
  /** A release while lifted, at the last place the pointer moved to: 'hold' keeps the clone there, dimmed, until the board's `putBack()`;
   *  'settle' puts it onto its place now. */
  onDrop: (x: number, y: number, key: K) => 'hold' | 'settle'
  /** Escape, or the browser took the gesture: the clone settles back */
  onCancel?: (key: K) => void
  /** where the clone settles (the window's coordinates) — the source's place when left out */
  settleTo?: (key: K) => { left: number; top: number } | null
  /** frames to wait before the settle reads its place — a drop that redraws the page (the Dashboard's new order) lands first */
  settleAfterFrames?: 0 | 2
  /** the clone has settled and gone */
  onSettled?: (key: K) => void
}

type Phase = 'pressed' | 'lifted' | 'held' | 'settling'
type Session<K> = {
  key: K
  pointerId: number
  /** the element pressed — the pointer is captured to it */
  el: HTMLElement
  startX: number; startY: number
  /** where the pointer last moved */
  x: number; y: number
  /** the clone's translate, as last placed */
  dx: number; dy: number
  phase: Phase
  ghost: HTMLElement | null
  /** the source's place when it lifted */
  left: number; top: number
  raf: number
  marked: boolean
  /** a finger (a card's press waits for the hold instead of travel) and its hold timer */
  touch: boolean
  timer: number
}
type PointerLike = { pointerId: number; clientX: number; clientY: number; preventDefault: () => void }

export type LiftDrag<K> = {
  /** the key whose clone is out — lifted, held or settling (the board dims that card's place) */
  lifted: K | null
  /** the props for the element pressed: a card's pointer events and the click guard; a handle's press */
  press: (key: K) => {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void
    onPointerMove?: (e: ReactPointerEvent<HTMLElement>) => void
    onPointerUp?: (e: ReactPointerEvent<HTMLElement>) => void
    onPointerCancel?: () => void
    onLostPointerCapture?: () => void
    onClickCapture?: (e: ReactMouseEvent<HTMLElement>) => void
  }
  /** a pointer carries a card right now (lifted — not held, not settling) */
  active: () => boolean
  /** a pointer is down on it — pressed, or carrying a card (not yet let go) */
  down: () => boolean
  /** the clone holds a drop */
  held: () => boolean
  /** a held clone settles back onto its place */
  putBack: () => void
}

export function useLiftDrag<K>(opts: LiftDragOptions<K>): LiftDrag<K> {
  const [lifted, setLifted] = useState<K | null>(null)
  const session = useRef<Session<K> | null>(null)
  const swallow = useRef(false)   // the click that trails a drag
  /* the latest of the board's rules — the pointer's handlers run between renders */
  const o = useRef(opts)
  useLayoutEffect(() => { o.current = opts })

  /** the page-wide mark while a card is lifted (globals.css: the grab cursor, no text selection; a Kanban's column snap rests) */
  const markPage = (on: boolean) => { document.documentElement.classList.toggle('om-row-dragging', on) }
  const place = (s: Session<K>, dx: number, dy: number, scale = LIFT_SCALE) => {
    s.dx = dx; s.dy = dy
    if (s.ghost) s.ghost.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`
  }
  const frame = () => {
    const s = session.current
    if (!s || s.phase !== 'lifted') return
    o.current.onFrame?.(s.x, s.y, s.key)
    s.raf = requestAnimationFrame(frame)
  }
  const lift = (s: Session<K>): boolean => {
    const src = o.current.source(s.key)
    if (!src) return false
    const r = src.getBoundingClientRect()
    const ghost = src.cloneNode(true) as HTMLElement
    o.current.dress?.(ghost, r)
    Object.assign(ghost.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, margin: '0', zIndex: 'var(--om-z-popover)', pointerEvents: 'none' })
    ;(o.current.ghostParent?.() ?? document.body).appendChild(ghost)
    s.ghost = ghost; s.left = r.left; s.top = r.top
    s.phase = 'lifted'
    if (!o.current.handle) { try { s.el.setPointerCapture(s.pointerId) } catch { /* a synthetic pointer has none */ } }   // only a real drag captures a card's pointer
    markPage(true); s.marked = true
    setLifted(s.key)
    o.current.onLift?.(s.key)
    s.raf = requestAnimationFrame(frame)
    return true
  }
  const finish = (s: Session<K>) => {
    window.clearTimeout(s.timer)
    s.ghost?.remove()
    if (session.current === s) session.current = null
    setLifted(null)
    o.current.onSettled?.(s.key)
  }
  const settle = (s: Session<K>) => {
    s.phase = 'settling'
    const ghost = s.ghost
    if (!ghost) { finish(s); return }
    delete ghost.dataset.pending   // a held clone comes back in full
    const go = () => {
      if (lessMotion()) { finish(s); return }   // reduced motion: the card is simply back in its place
      const at = o.current.settleTo ? o.current.settleTo(s.key) : (o.current.source(s.key)?.getBoundingClientRect() ?? null)
      const to = at ? { x: at.left - s.left, y: at.top - s.top } : { x: 0, y: 0 }
      const from = { x: s.dx, y: s.dy }
      void animate(0, 1, { ...spring.settle, onUpdate: (k) => place(s, from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, LIFT_SCALE - (LIFT_SCALE - 1) * k) }).then(() => finish(s))
    }
    if (o.current.settleAfterFrames === 2) requestAnimationFrame(() => requestAnimationFrame(go))
    else go()
  }
  /* a handle's pointer, heard on the document — one set of listeners for the hook's life (each calls this render's handler) */
  const doc = useRef<{ move: (e: PointerEvent) => void; up: (e: PointerEvent) => void; cancel: () => void } | null>(null)
  const [stable] = useState(() => ({ move: (e: PointerEvent) => doc.current?.move(e), up: (e: PointerEvent) => doc.current?.up(e), cancel: () => doc.current?.cancel() }))
  const listen = (add: boolean) => {
    if (!o.current.handle) return
    const f = add ? document.addEventListener.bind(document) : document.removeEventListener.bind(document)
    f('pointermove', stable.move); f('pointerup', stable.up); f('pointercancel', stable.cancel)
  }
  /**
   * Escape put the card back while the button is still down: the release of that pointer — whenever it comes, after the settle too — and
   * the click that trails it press nothing (the window's capture: the card's own guard has gone with the session by then).
   */
  const spend = (pointerId: number) => {
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      window.removeEventListener('pointerup', onUp, true); window.removeEventListener('pointercancel', onUp, true)
      if (e.type !== 'pointerup') return
      const eat = (c: MouseEvent) => { c.preventDefault(); c.stopPropagation() }
      window.addEventListener('click', eat, true)
      setTimeout(() => window.removeEventListener('click', eat, true), 0)   // the trailing click (if any) fires in this same task
    }
    window.addEventListener('pointerup', onUp, true); window.addEventListener('pointercancel', onUp, true)
  }
  /** a press that never lifted ends without a trace */
  const quiet = (s: Session<K>) => { window.clearTimeout(s.timer); listen(false); if (session.current === s) session.current = null }
  const end = (s: Session<K>, how: 'drop' | 'cancel') => {
    window.clearTimeout(s.timer)
    cancelAnimationFrame(s.raf)
    listen(false)
    if (s.marked) { markPage(false); s.marked = false }
    o.current.onEnd?.(s.key)
    if (how === 'drop' && o.current.onDrop(s.x, s.y, s.key) === 'hold') {
      s.phase = 'held'
      s.ghost?.setAttribute('data-pending', 'true')
      return
    }
    if (how === 'cancel') o.current.onCancel?.(s.key)
    settle(s)
  }
  const move = (e: PointerLike) => {
    const s = session.current
    if (!s || s.pointerId !== e.pointerId || s.phase === 'held' || s.phase === 'settling') return   // held, or on its way back: the pointer no longer carries it
    s.x = e.clientX; s.y = e.clientY
    if (s.phase === 'pressed') {
      if (s.touch && !o.current.handle) {   // a finger lifts on the hold, never on travel: drifting past the slop first makes this a scroll
        if (Math.hypot(s.x - s.startX, s.y - s.startY) > TOUCH_SLOP) quiet(s)
        return
      }
      if (Math.hypot(s.x - s.startX, s.y - s.startY) < LIFT_AFTER) return   // a press, not a drag
      if (!lift(s)) return
    }
    if (o.current.handle) e.preventDefault()
    place(s, s.x - s.startX, s.y - s.startY)
    o.current.onMove?.(s.x, s.y, s.key)
  }
  const up = (e: PointerLike) => {
    const s = session.current
    if (!s || s.pointerId !== e.pointerId || s.phase === 'held') return
    if (s.phase === 'pressed') { quiet(s); return }   // a plain click
    swallow.current = true   // a drag — or one Escape put back — never ends in a press that opens the card
    setTimeout(() => { swallow.current = false }, 0)   // the trailing click (if any) fires in this same task
    if (s.phase === 'lifted') end(s, 'drop')
  }
  /* the browser took the gesture — or, for a card, its captured pointer was let go (after every release too: a held clone and one on its way
     back survive it) */
  const cancel = () => {
    const s = session.current
    if (!s || s.phase === 'held' || s.phase === 'settling') return
    if (s.phase === 'lifted') end(s, 'cancel')
    else quiet(s)
  }
  useLayoutEffect(() => { doc.current = { move, up, cancel } })

  /* Escape mid-drag puts it back (the window's capture, for the hook's life); leaving the page takes the clone, the listeners and the mark */
  const escape = useRef<(e: KeyboardEvent) => void>(() => {})
  useLayoutEffect(() => {
    escape.current = (e: KeyboardEvent) => {
      const s = session.current
      if (e.key === 'Escape' && s?.phase === 'lifted') { e.preventDefault(); e.stopPropagation(); spend(s.pointerId); end(s, 'cancel') }
    }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => escape.current(e)
    window.addEventListener('keydown', onKey, true)
    /* a card lifted by a finger's hold owns the finger from then on: the board does not scroll under it (the pan had not started — the hold was still) */
    const block = (e: TouchEvent) => { const s = session.current; if (s?.touch && s.phase === 'lifted' && e.cancelable) e.preventDefault() }
    document.addEventListener('touchmove', block, { passive: false })
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('touchmove', block)
      const s = session.current
      if (!s) return
      cancelAnimationFrame(s.raf)
      document.removeEventListener('pointermove', stable.move); document.removeEventListener('pointerup', stable.up); document.removeEventListener('pointercancel', stable.cancel)
      s.ghost?.remove()
      if (s.marked) markPage(false)
      session.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one listener for the hook's life; it reads refs
  }, [])

  const press = (key: K) => {
    const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
      if (session.current || !o.current.canStart(e, key)) return
      session.current = {
        key, pointerId: e.pointerId, el: e.currentTarget, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY,
        dx: 0, dy: 0, phase: 'pressed', ghost: null, left: 0, top: 0, raf: 0, marked: false, touch: e.pointerType === 'touch', timer: 0,
      }
      const s = session.current
      if (s.touch && !o.current.handle) {
        s.timer = window.setTimeout(() => {   // the hold: still down, hardly moved — lift where the finger is
          if (session.current !== s || s.phase !== 'pressed') return
          if (!lift(s)) return
          try { navigator.vibrate?.(8) } catch { /* no haptics here */ }
          place(s, s.x - s.startX, s.y - s.startY)
          o.current.onMove?.(s.x, s.y, s.key)
        }, TOUCH_HOLD)
      }
      if (o.current.handle) {
        try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* a synthetic pointer has none; the document still hears it */ }
        listen(true)
      }
      // a card: no capture yet — capturing here would re-target a plain click (its title, the card) to the card element
    }
    if (opts.handle) return { onPointerDown }
    return {
      onPointerDown,
      onPointerMove: (e: ReactPointerEvent<HTMLElement>) => move(e),
      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => up(e),
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
      onClickCapture: (e: ReactMouseEvent<HTMLElement>) => { if (swallow.current) { swallow.current = false; e.preventDefault(); e.stopPropagation() } },
    }
  }

  return {
    lifted,
    press,
    active: () => session.current?.phase === 'lifted',
    down: () => session.current?.phase === 'pressed' || session.current?.phase === 'lifted',
    held: () => session.current?.phase === 'held',
    putBack: () => { const s = session.current; if (s?.phase === 'held') settle(s) },
  }
}
