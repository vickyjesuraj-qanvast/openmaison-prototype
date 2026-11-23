'use client'

import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { scrollParentOf } from '@/components/om/use-stuck'
import { EDGE_ZONE, edgeStep, useLiftDrag } from '@/components/om/use-lift-drag'
import type { DashCardKey } from '@/lib/dashboard/frame'
import { columnOfCard, placeAt, placeInLine, sameColumns, sameLine, stepColumns, stepIn, toOtherColumn, type DashColumn, type DashColumns } from '@/lib/dashboard/arrange'
import styles from '../dashboard.module.css'

/*
 * (the calm Dashboard 2026-11-21 — Urban Home's U-47 "they can customise, move here, move there"; Vicky's "Go for dashboard and quotes", the
 * drawing ds-arr-calm.png) **Arrange cards** — the page's ⋮ › Arrange cards puts the Dashboard in a mode of its own: a bar above the cards
 * (a grip glyph, "Arrange your Dashboard · drag a card to move it, between the two columns too", Reset, Done — Done the page's one filled
 * button while it lasts) and a grip on every card of the columns (the greeting and the Pulse figures stay put, a hidden card stays hidden).
 *
 * A card moves by its grip:
 *   · a pointer or a finger drags it — the house lift (components/om/use-lift-drag.ts, the To-dos board's too): a clone follows the pointer at
 *     1.03 on the level-3 shadow, the card's own place dims and travels to where it would land while the other cards make room (motion's
 *     layout, `spring.settle`), the page scrolls while the pointer rides its top or bottom edge, Escape puts it back, and on release the clone
 *     settles into its place. Within a column or across to the other (a desk, a tablet held sideways); one column on a tablet upright and a
 *     phone. The grip is a handle: it takes the pointer at the press, and the page hears it (a card that changes column is drawn anew);
 *   · a keyboard lifts it — the grip is a stop: Space lifts, ↑ ↓ move it, ← → take it to the other column, Space puts it down, Escape puts it back;
 *     each step is said in the bar's live region.
 * Every drop is the member's at once (kept on their record — the page's `commit`); Done and Escape only leave the mode.
 */

export type Order = { columns: DashColumns; line: DashCardKey[] }
const sameOrder = (a: Order, b: Order) => sameColumns(a.columns, b.columns) && sameLine(a.line, b.line)

/** An element's box as the layout places it — a card travelling to its place (motion's transform) is read where it lands. */
function layoutBox(el: Element): { top: number; bottom: number; left: number } {
  const r = el.getBoundingClientRect()
  const t = getComputedStyle(el).transform
  const m = t && t !== 'none' ? new DOMMatrixReadOnly(t) : null
  return { top: r.top - (m?.m42 ?? 0), bottom: r.bottom - (m?.m42 ?? 0), left: r.left - (m?.m41 ?? 0) }
}
const midOf = (el: Element) => { const b = layoutBox(el); return (b.top + b.bottom) / 2 }
/** The cards a column draws (an empty slot — a card with nothing to show — is not one). */
const drawnSlots = (root: Element | null, but: DashCardKey) =>
  root ? [...root.querySelectorAll<HTMLElement>('[data-slot][data-card-slot]')].filter((el) => el.dataset.slot !== but && el.offsetHeight > 0) : []

/** a pointer's drag: the order it was lifted from, the order it has now, the scroller it rides */
type Carry = { from: Order; live: Order; sc: HTMLElement | null }

/** Where a card stands, as the live region says it (invented copy, read by a screen reader only). */
export type Where = (key: DashCardKey, order: Order) => string

/**
 * The drag and the keyboard lift, for the page (components/dashboard/dashboard-view.tsx) — it owns the order; this moves it live (`setOrder`)
 * and hands a finished move to `commit` (the record), or puts it back.
 */
export function useArrange({ on, one, order, setOrder, drawn, commit, label, where, refs }: {
  on: boolean
  /** the page is one column now (a tablet upright, a phone) */
  one: boolean
  order: Order
  setOrder: (o: Order) => void
  drawn: (k: DashCardKey) => boolean
  commit: (next: Order, from: Order) => void
  label: (k: DashCardKey) => string
  where: Where
  refs: { page: RefObject<HTMLElement | null>; act: RefObject<HTMLElement | null>; glance: RefObject<HTMLElement | null> }
}) {
  const [heldKey, setHeldKey] = useState<DashCardKey | null>(null)
  const [said, setSaid] = useState('')
  /** the keyboard's lift: the card, the order it was lifted from and the order it has now */
  const held = useRef<{ key: DashCardKey; from: Order; live: Order } | null>(null)
  /* the latest of everything a document listener reads */
  const latest = useRef({ order, one, drawn, commit, setOrder })
  useEffect(() => { latest.current = { order, one, drawn, commit, setOrder } })

  const say = (words: string) => setSaid((w) => (w === words ? `${words} ` : words))   // the same words twice are still said

  /* ── the pointer's drag: the house lift (the grip a handle); the order is the page's ── */
  const carry = useRef<Carry | null>(null)
  const retarget = (key: DashCardKey, x: number, y: number) => {
    const c = carry.current
    if (!c) return
    const { one: oneNow, drawn: isDrawn, setOrder: put } = latest.current
    const cur = c.live
    let next: Order | null = null
    if (oneNow) {
      const others = drawnSlots(refs.page.current, key).sort((a, b) => midOf(a) - midOf(b))
      const line = placeInLine(cur.line, key, others.filter((el) => midOf(el) < y).length, isDrawn)
      if (!sameLine(line, cur.line)) next = { ...cur, line }
    } else {
      const a = refs.act.current?.getBoundingClientRect(), g = refs.glance.current?.getBoundingClientRect()
      if (!a || !g) return
      const col: DashColumn = x < (a.right + g.left) / 2 ? 'act' : 'glance'
      const others = drawnSlots(col === 'act' ? refs.act.current : refs.glance.current, key)
      const columns = placeAt(cur.columns, key, col, others.filter((el) => midOf(el) < y).length, isDrawn)
      if (!sameColumns(columns, cur.columns)) next = { ...cur, columns }
    }
    if (next) { c.live = next; put(next) }
  }
  const slotOf = (key: DashCardKey) => refs.page.current?.querySelector<HTMLElement>(`[data-slot="${key}"]`) ?? null
  const drag = useLiftDrag<DashCardKey>({
    handle: true,
    canStart: (e) => on && e.button === 0 && !held.current,
    source: (key) => (refs.page.current ? slotOf(key) : null),
    /* the clone: the card as it looks, lifted — in the page (its measures are the page's own custom properties), fixed to the window */
    ghostParent: () => refs.page.current,
    dress: (clone, r) => {
      for (const el of [clone, ...clone.querySelectorAll('[id], [data-testid], [data-slot], [data-kb-row], [data-kb-list]')]) {
        for (const a of ['id', 'data-testid', 'data-slot', 'data-card-slot', 'data-kb-row', 'data-kb-list', 'data-kb-id']) el.removeAttribute(a)
      }
      clone.setAttribute('aria-hidden', 'true')
      clone.inert = true
      if (styles.lift) clone.classList.add(styles.lift)
      clone.style.height = `${r.height}px`
    },
    onLift: () => {
      const cur = latest.current.order
      carry.current = { from: cur, live: cur, sc: refs.page.current ? scrollParentOf(refs.page.current) : null }
    },
    onMove: (x, y, key) => retarget(key, x, y),
    /* the page scrolls while the pointer rides its top or bottom edge */
    onFrame: (x, y, key) => {
      const sc = carry.current?.sc ?? null
      const top = sc ? sc.getBoundingClientRect().top : 0, bottom = sc ? sc.getBoundingClientRect().bottom : window.innerHeight
      let v = 0
      if (y < top + EDGE_ZONE) v = -edgeStep(y - top)
      else if (y > bottom - EDGE_ZONE) v = edgeStep(bottom - y)
      if (v) { if (sc) sc.scrollTop += v; else window.scrollBy(0, v); retarget(key, x, y) }
    },
    onDrop: () => {
      const c = carry.current
      if (c && !sameOrder(c.live, c.from)) latest.current.commit(c.live, c.from)
      return 'settle'
    },
    onCancel: () => { const c = carry.current; if (c) latest.current.setOrder(c.from) },
    /* the clone settles onto the card's place once the order has drawn */
    settleAfterFrames: 2,
    settleTo: (key) => { const slot = slotOf(key); return slot ? layoutBox(slot) : null },
    onSettled: () => { carry.current = null },
  })
  const lifted = drag.lifted

  /* ── the keyboard's lift ── */
  const drop = (keep: boolean) => {
    const h = held.current
    if (!h) return
    held.current = null
    setHeldKey(null)
    if (!keep) { latest.current.setOrder(h.from); say(`${label(h.key)} put back.`); return }
    if (!sameOrder(h.live, h.from)) latest.current.commit(h.live, h.from)
    say(`${label(h.key)} put down: ${where(h.key, h.live)}.`)
  }
  const onGripKey = (key: DashCardKey, e: ReactKeyboardEvent<HTMLElement>) => {
    if (drag.down()) return   // a pointer has it
    const h = held.current
    const { one: oneNow, drawn: isDrawn } = latest.current
    if (!h) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        const cur = latest.current.order
        held.current = { key, from: cur, live: cur }
        setHeldKey(key)
        say(`${label(key)} picked up, ${where(key, cur)}. The up and down arrows move it${oneNow ? '' : ', left and right take it to the other column'}. Space puts it down, Escape puts it back.`)
      }
      return
    }
    if (h.key !== key) return
    const cur = h.live
    const move = (next: Order | null, none: string) => {
      if (next) { h.live = next; latest.current.setOrder(next); say(where(key, next)) } else say(none)
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const dir = e.key === 'ArrowUp' ? -1 : 1
      const edge = dir < 0 ? 'It is the first card' : 'It is the last card'
      if (oneNow) { const line = stepIn(cur.line, key, dir, isDrawn); move(line ? { ...cur, line } : null, edge) }
      else { const columns = stepColumns(cur.columns, key, dir, isDrawn); move(columns ? { ...cur, columns } : null, `${edge} in its column`) }
    } else if (!oneNow && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault()
      const want: DashColumn = e.key === 'ArrowLeft' ? 'act' : 'glance'
      const columns = columnOfCard(cur.columns, key) === want ? null : toOtherColumn(cur.columns, key, isDrawn)
      move(columns ? { ...cur, columns } : null, `It is already in the ${want === 'act' ? 'left' : 'right'} column`)
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault(); drop(true)
    } else if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation(); drop(false)
    } else if (e.key === 'Tab') {
      drop(true)   // the card stays where it is; Tab goes on
    }
  }
  /* a card that changed column is drawn anew — its grip keeps the focus while it is held */
  const page = refs.page
  useLayoutEffect(() => {
    if (!heldKey) return
    const el = page.current?.querySelector<HTMLElement>(`[data-grip="${heldKey}"]`)
    if (el && document.activeElement !== el) el.focus()
  }, [heldKey, order, page])
  const onGripBlur = (key: DashCardKey) => {
    setTimeout(() => {
      if (held.current?.key === key && !(document.activeElement instanceof HTMLElement && document.activeElement.dataset.grip === key)) drop(true)
    }, 0)
  }

  const grip = (key: DashCardKey, title: string): ReactNode => (
    <Grip key={key} card={key} title={title} held={heldKey === key} busy={!!lifted || (!!heldKey && heldKey !== key)}
          onPointerDown={drag.press(key).onPointerDown} onKeyDown={(e) => onGripKey(key, e)} onBlur={() => onGripBlur(key)} />
  )
  return {
    lifted, held: heldKey, said, grip,
    /** a card is on the move (the page's Escape is the move's then) */
    busy: () => drag.active() || !!held.current,
    /** leaving the mode: a held card stays where it is */
    release: () => drop(true),
  }
}

/** The grip — the house icon button with the drag glyph (a keyboard stop, its own keys). */
function Grip({ card, title, held, busy, onPointerDown, onKeyDown, onBlur }: {
  card: DashCardKey; title: string; held: boolean; busy: boolean
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void
  onKeyDown: (e: ReactKeyboardEvent<HTMLElement>) => void
  onBlur: () => void
}) {
  return (
    <Tooltip label="Drag to move" disabled={busy || held}>
      <IconButton icon="drag_indicator" label={`Move ${title}`} variant="bare" size={24} iconSize={20} className={styles.gripButton}
                  data-grip={card} data-testid={`grip-${card}`} data-kb-own="" data-held={held || undefined} aria-pressed={held}
                  aria-describedby={ARRANGE_HINT_ID} onPointerDown={onPointerDown} onKeyDown={onKeyDown} onBlur={onBlur} />
    </Tooltip>
  )
}

const ARRANGE_HINT_ID = 'dash-arrange-hint'

/**
 * The bar above the cards while the page is arranged (the drawing): the grip glyph, the sentence, Reset (the studio's own order back, with
 * Undo — greyed while the page is in it, saying so), Done (the page's one filled button now). The live region says each keyboard move.
 */
export const ArrangeBar = forwardRef<HTMLDivElement, { one: boolean; resetWhy: string | null; said: string; onReset: () => void; onDone: () => void }>(
  function ArrangeBar({ one, resetWhy, said, onReset, onDone }, ref) {
    return (
      <div ref={ref} className={styles.arrange} role="region" aria-label="Arrange your Dashboard" tabIndex={-1} data-testid="arrange-bar">
        <Icon name="drag_indicator" size={24} className={styles.arrangeGlyph} />
        <p className={styles.arrangeWords}>
          <strong className={styles.arrangeTitle}>Arrange your Dashboard</strong>
          <span className={styles.arrangeHow}>{` · drag a card to move it${one ? '' : ', between the two columns too'}`}</span>
        </p>
        <span className={styles.arrangeEnd}>
          <Tooltip label={resetWhy ?? 'Put the studio’s own order back'}>
            <Button variant="secondary" appearance="text" isDisabled={!!resetWhy} onPress={onReset} data-testid="arrange-reset">Reset</Button>
          </Tooltip>
          <Button onPress={onDone} data-testid="arrange-done">Done</Button>
        </span>
        <span id={ARRANGE_HINT_ID} className={styles.srOnly}>Space picks the card up, the arrow keys move it, Space puts it down and Escape puts it back.</span>
        <span className={styles.srOnly} role="status" aria-live="assertive" data-testid="arrange-said">{said}</span>
      </div>
    )
  },
)
