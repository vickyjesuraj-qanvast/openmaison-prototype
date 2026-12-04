'use client'

import { useCallback, useEffect, useRef, type RefObject } from 'react'

/**
 * (round 19, F-1 — CODE-01 · 02 · 03 · 05 · 28 · 30) **One answer to "where does this scroller stand?"** Heads, feet, frozen columns, page feet
 * and rails each used to measure it their own way (six mechanisms). This writes DOM attributes on the scroller — never React state, so nothing
 * re-renders — and the stylesheets read them:
 *  - `data-scroll-edges` — marks a watched scroller;
 *  - `data-overflows` — the content is bigger than the box (`-x` for the sideways axis);
 *  - `data-at-start` — scrolled to the top (`scrollTop <= 1`; also set while nothing overflows) · `data-at-start-x` for the left edge;
 *  - `data-at-end` — scrolled to the bottom (also set while nothing overflows) · `data-at-end-x` for the right edge.
 * A head takes its shadow when the scroller is NOT at its start, a foot when it is NOT at its end (and it overflows): content really runs under
 * that edge. The 1px rules stay (REG-725).
 *
 * `useScrollEdges(null)` watches the page itself and marks `<html>` (page feet, the phone dock's soft shadow).
 *
 * How it measures: a passive scroll listener coalesced to one frame (it reads three numbers — no `getBoundingClientRect`), one shared
 * ResizeObserver for every watched box and its direct children, and a MutationObserver for children added or removed. (The brief asked for
 * sentinels + IntersectionObserver; a sentinel is a child, and these bodies are flex columns with a `gap` and `:first-child` rules — a 0-height
 * child would add two gaps — so the numbers are read instead. Same attributes, same cost: three property reads a frame while scrolling.)
 */
export type EdgeAxis = 'y' | 'x' | 'both'

const EDGE = 1   // px — rounding never counts as a scroll

type Entry = { el: HTMLElement; scroller: Element; axis: EdgeAxis; frame: number; stop: () => void; after?: (el: HTMLElement) => void }

const entries = new Map<Element, Entry>()   // by the element that carries the attributes
let ro: ResizeObserver | null = null
const owners = new WeakMap<Element, Set<Entry>>()   // an observed box -> the entries that watch it

const sharedRO = () => (ro ??= new ResizeObserver((list) => {
  for (const r of list) for (const e of owners.get(r.target) ?? []) schedule(e)
}))

function set(el: Element, name: string, on: boolean) {
  if (on) { if (!el.hasAttribute(name)) el.setAttribute(name, '') } else if (el.hasAttribute(name)) el.removeAttribute(name)
}

function write(e: Entry) {
  e.frame = 0
  const { el, scroller, axis } = e
  if (axis !== 'x') {
    const over = scroller.scrollHeight - scroller.clientHeight > EDGE
    set(el, 'data-overflows', over)
    set(el, 'data-at-start', !over || scroller.scrollTop <= EDGE)
    set(el, 'data-at-end', !over || scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - EDGE)
  }
  if (axis !== 'y') {
    const over = scroller.scrollWidth - scroller.clientWidth > EDGE
    set(el, 'data-overflows-x', over)
    set(el, 'data-at-start-x', !over || scroller.scrollLeft <= EDGE)
    set(el, 'data-at-end-x', !over || scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - EDGE)
  }
  e.after?.(el)
}

function schedule(e: Entry) {
  if (!e.frame) e.frame = requestAnimationFrame(() => write(e))
}

/**
 * Start watching. `el === null` watches the page and writes on `<html>`. Returns the stop function (it also removes the attributes). Safe to
 * call twice on one element: the second call replaces the first.
 */
export function watchScrollEdges(el: HTMLElement | null, axis: EdgeAxis = 'y', after?: (el: HTMLElement) => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const target: HTMLElement = el ?? document.documentElement
  entries.get(target)?.stop()
  const scroller: Element = el ?? document.scrollingElement ?? document.documentElement
  const e: Entry = { el: target, scroller, axis, frame: 0, stop: () => {}, after }
  entries.set(target, e)
  target.setAttribute('data-scroll-edges', '')
  const later = () => schedule(e)
  const events: EventTarget = el ?? window
  events.addEventListener('scroll', later, { passive: true })
  if (!el) window.addEventListener('resize', later)
  const boxes = new Set<Element>()
  const observe = () => {
    const next = new Set<Element>(el ? [el, ...Array.from(el.children)] : [document.documentElement, document.body])
    for (const b of boxes) if (!next.has(b)) { sharedRO().unobserve(b); owners.get(b)?.delete(e) }
    for (const b of next) if (!boxes.has(b)) { sharedRO().observe(b); const s = owners.get(b) ?? new Set(); s.add(e); owners.set(b, s) }
    boxes.clear(); for (const b of next) boxes.add(b)
  }
  observe()
  const mo = new MutationObserver(() => { observe(); later() })
  mo.observe(el ?? document.body, { childList: true })
  write(e)   // the first answer is in place before the first paint a CSS rule could read
  e.stop = () => {
    events.removeEventListener('scroll', later)
    if (!el) window.removeEventListener('resize', later)
    mo.disconnect()
    for (const b of boxes) { sharedRO().unobserve(b); owners.get(b)?.delete(e) }
    boxes.clear()
    if (e.frame) cancelAnimationFrame(e.frame)
    for (const n of ['data-scroll-edges', 'data-overflows', 'data-at-start', 'data-at-end', 'data-overflows-x', 'data-at-start-x', 'data-at-end-x']) target.removeAttribute(n)
    if (entries.get(target) === e) entries.delete(target)
  }
  return e.stop
}

/** Watch a scroller held in a ref (or the page, `null`). Re-attaches when `watch` changes (a body that remounts). */
export function useScrollEdges(ref: RefObject<HTMLElement | null> | null, { axis = 'y' }: { axis?: EdgeAxis } = {}, watch?: unknown) {
  useEffect(() => {
    if (ref === null) return watchScrollEdges(null, axis)
    const el = ref.current
    if (!el) return
    return watchScrollEdges(el, axis)
  }, [ref, axis, watch])
}

/**
 * The callback-ref form, for a scroller that mounts and unmounts under `AnimatePresence` (a dialog's or a sheet's body, a step that swaps):
 * attach it as `ref={useScrollEdgesRef()}`. A plain element detaches through the cleanup React 19 lets a callback ref return; a `null` call
 * (a `motion` element) stops the watch too.
 */
export function useScrollEdgesRef({ axis = 'y' }: { axis?: EdgeAxis } = {}): (el: HTMLElement | null) => void | (() => void) {
  const stop = useRef<(() => void) | null>(null)
  return useCallback((el: HTMLElement | null) => {
    stop.current?.(); stop.current = null
    if (!el) return
    const off = watchScrollEdges(el, axis)
    stop.current = off
    return () => { off(); if (stop.current === off) stop.current = null }
  }, [axis])
}

/** End room (F-1, CODE-04 · 05): a content scroller inside an overlay ends on `--om-end-gap` (24), a list scroller on `--om-end-gap-list` (8). */
export const endGap = { content: 'var(--om-end-gap)', list: 'var(--om-end-gap-list)' } as const
