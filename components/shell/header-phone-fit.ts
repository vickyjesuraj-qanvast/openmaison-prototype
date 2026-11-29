'use client'

import { useLayoutEffect, useRef, type RefObject } from 'react'

/**
 * (the phone pass 2026-11-29 — REG-7205, the phone standard's rule 3: "a place's header: title left, its actions as icon squares right on the same
 * line … header buttons never stack into two rows; one labelled primary may keep its label only if it fits beside the title at 320, else it becomes
 * its icon") **A header's actions on a phone**, decided by measure on ≤767 and written on the header (the stylesheets draw it):
 *  - `data-phone-actions="none"` — every action left the row (`data-phone-fold`: the save pair went to the save bar, a secondary to the ⋮): the
 *    empty row takes no line;
 *  - `data-phone-icons` — the labelled actions that carry their icon (a DS Button's leading icon) show as that icon, a 36 square (44 under a
 *    finger), the words kept as its name: on a record's / sub-page's header (L2) always — the name owns the line — and on a place's header (L1)
 *    when the words and the title wouldn't share a 320 screen's line;
 *  - `data-phone-inline` (L2) — the action row sits on the title's line, at its end, instead of a row of its own: when nothing labelled is left
 *    in it. A row of labelled actions with no icon (a lead's Stage · Move to …, the mock 1186:2453) keeps its own line, as before.
 * Nothing is written at ≥768 — the desk is the mock.
 */
const PHONE = '(max-width: 767px)'
/** a 320 screen's header line: 320 less the 16 gutters */
const LINE_320 = 288
const GAP = 12

/** drawn inside the action row — the row's own `display: none` (this hook's "none") never counts, so the answer never flips on what it set */
const shownIn = (el: HTMLElement, row: HTMLElement) => { for (let n: HTMLElement | null = el; n && n !== row; n = n.parentElement) if (getComputedStyle(n).display === 'none') return false; return true }
/** the words an action shows — every text inside it but its icons' (the house Icon is `aria-hidden`, its ligature is not a word) */
const wordsOf = (el: HTMLElement) => {
  let s = ''
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (!n.parentElement?.closest('[aria-hidden="true"]')) s += n.textContent ?? ''
  return s.trim()
}
/** an action that is its icon already (the house IconButton, a square) — no words of its own on screen. (The landing, 2026-11-29: words inside a
    span count — a project's Stage pill keeps "Stage:" and its tag in spans, and read as an icon it pulled the row onto the title's line, the name
    down to a letter a line at 320.) */
const iconOnly = (el: HTMLElement) => /icon-button/.test(el.className) || !wordsOf(el)

export function usePhoneActions(header: RefObject<HTMLElement | null>, actions: RefObject<HTMLElement | null>, title: RefObject<HTMLElement | null>, kind: 'l1' | 'l2', shape: string, extra = 0) {
  const natural = useRef<number | null>(null)
  useLayoutEffect(() => {
    const h = header.current
    if (!h || typeof ResizeObserver === 'undefined') return
    const mq = window.matchMedia(PHONE)
    const set = (k: string, v: string | null) => { if (v === null) { if (h.hasAttribute(k)) h.removeAttribute(k) } else if (h.getAttribute(k) !== v) h.setAttribute(k, v) }
    const clear = () => { set('data-phone-actions', null); set('data-phone-icons', null); set('data-phone-inline', null) }
    const read = () => {
      const a = actions.current
      if (!mq.matches || !a) { clear(); natural.current = null; return }
      const acts = Array.from(a.querySelectorAll<HTMLElement>('button, a[href], [role="button"]')).filter((el) => !el.closest('[data-phone-fold]') && !el.closest('[data-om-menu], [role="menu"], [role="dialog"]') && shownIn(el, a))
      if (acts.length === 0) { set('data-phone-actions', 'none'); set('data-phone-icons', null); set('data-phone-inline', null); return }
      set('data-phone-actions', null)
      const labelled = acts.filter((el) => !iconOnly(el))
      const iconable = labelled.length > 0 && labelled.every((el) => el.hasAttribute('data-icon-start'))
      if (!h.hasAttribute('data-phone-icons')) natural.current = acts.reduce((n, el) => n + el.getBoundingClientRect().width, 0) + Math.max(0, acts.length - 1) * GAP
      let icons = false
      if (iconable) {
        if (kind === 'l2') icons = true
        else {
          const t = title.current
          const need = (t ? t.scrollWidth : 0) + GAP + (natural.current ?? 0) + extra
          icons = need > LINE_320
        }
      }
      set('data-phone-icons', icons ? '' : null)
      if (kind === 'l2') set('data-phone-inline', icons || labelled.length === 0 ? '' : null)
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(h)
    if (actions.current) ro.observe(actions.current)
    mq.addEventListener('change', read)
    void document.fonts?.ready.then(read)
    return () => { ro.disconnect(); mq.removeEventListener('change', read) }
  }, [header, actions, title, kind, shape, extra])
}
