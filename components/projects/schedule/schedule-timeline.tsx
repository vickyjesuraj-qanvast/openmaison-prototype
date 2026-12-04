'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import NextLink from 'next/link'
import { motion } from 'motion/react'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { PortalMenu } from '@/components/om/portal-menu'
import { SideScrollbar } from '@/components/om/side-scrollbar'
import { DropdownDivider, DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { ColumnResizer, useColumnWidths } from '@/components/om/column-resize'   // (gaps build, package C — 13) the name column's handle
import { spring, scrollBehavior } from '@/lib/motion'
import { SCHEDULE_KEYS } from '@/lib/keys/registry'
import { useShortcutsHere } from '@/lib/keys/store'
import {
  MILESTONE_STATUSES, STATUS_ICON, STATUS_LABEL, colorOf, criticalPath, dayLabel, dayMonth, isLate, linkLines, marksDone, moveWith, payMarkWord, paymentDay, predsOf, rangeLabel, rowLine, spanWord,
  type ClientLayer, type Milestone, type MilestoneStatus, type PaymentOption,
} from '@/lib/projects/schedule-model'
import type { MilestonePhoto } from '@/lib/projects/updates'   // the type only — the read is the page's
import { dayWords } from '@/lib/format'
import { DAY_PX, ScheduleScale, TICK_DAYS, marksShown, scaleOf, type Zoom } from './schedule-scale'   // (round 6 2026-11-22) the ruler, shared with Projects › Timeline
import styles from './schedule.module.css'
import thumbs from '@/components/om/thumb.module.css'

export type { Zoom } from './schedule-scale'   // (round 6 2026-11-22) the ruler is one piece, shared with Projects › Timeline
export type RowAction = { kind: 'open' | 'rename' | 'up' | 'down' | 'delete' | 'add-after' } | { kind: 'status'; status: MilestoneStatus }
type Mode = 'move' | 'start' | 'end'
type Drag = { id: string; mode: Mode; x0: number; scroll0: number; pxPerDay: number; dx: number; pointerId: number | null; moved: boolean; lifted: boolean; touch: boolean }

/** (B-50) On touch a bar lifts after a press held this long without moving — a swipe that starts on a bar scrolls the timeline. */
const LIFT_MS = 350
/** (B-32) Near the scroller's visible edge a drag scrolls the timeline (px from the frozen columns, px per frame at most). */
const EDGE_PX = 48, EDGE_STEP = 14
const NAME_W = 380, ACT_W = 104   // (Vicky's pending calls 2026-11-25, OD-3) the milestone column 380 (was 360) — the `.grid` track's default   // (REG-6123) the actions column — the `.grid` track in schedule.module.css; (Vicky 2026-11-25) 104 now Mark done is a tick: 12 + 36 + 4 + ⋮ 36 + 12
/** (gaps build, package C — 13) The name column's width: dragged between these (1.0's 180–400); REG-430 keeps a dragged width while the
    schedule is on screen, never across a reload. */
const NAME_MIN = 180, NAME_MAX = 400
/** The bar's middle in its 64 row (top 22 + half its 20). */
const BAR_MID = 32

/** A move's dates from the drag's whole days. */
function datesOf(m: Milestone, mode: Mode, days: number): { start: number; end: number } {
  if (mode === 'move') return { start: m.start + days, end: m.end + days }
  if (mode === 'start') return { start: Math.min(m.start + days, m.end), end: m.end }
  return { start: m.start, end: Math.max(m.end + days, m.start) }
}

/**
 * (Projects round 2 · Main.dc.html · Moved.dc.html) The list that is also the timeline: each row carries its own bar, to scale — calendar days,
 * weekends shaded, today's line, Weeks or Months. The name column and the actions stay put while the timeline scrolls sideways (the table core's
 * frozen columns, REG-727) on the house sideways bar (REG-570). A bar is pressed to open its milestone; dragged to move it, or by an end to
 * change that date — the dates show while it moves and snap to whole days, whatever moves with it moves along, the range grows and the timeline
 * scrolls at its edge, Escape puts it back, and on release it settles on the house spring (the kanban's drop, `spring.settle`). On touch a bar
 * lifts after a long press, so a swipe scrolls. The arrow keys move a focused bar a day (Shift: a week; Alt: its end). A dashed outline is where
 * the client last saw it. Each row is a real box across the grid (a subgrid), so J / K and ↵ walk the milestones as on every list.
 */
export function ScheduleTimeline({ list, zoom, today, was, decider, waitingWho, client, mayChange, fresh, todayTick, onOpen, onMove, onAction, moreTo, onReorderTo, crewLine, critical = false, photos = {}, photoHref, held = false, payments = null }: {
  /** (the studio knobs 2026-11-27, call 14 — `projects.schedule_payment_marks`) the project's payment stages, for the rows' payment marks: the words
      beside the name ("30% · 27 Sep") and the diamond on the track on the day the stage falls due. The standard hands them (the 17 Nov handoff's
      marks, back); null draws none — a studio whose knob is `hidden` (Urban Home, REG-5682), or a viewer the stages aren't read for */
  payments?: PaymentOption[] | null
  /** (the project page 2026-11-24, P14) the project is on hold — nothing counts as late: no warning glyph, no red bar, no "n days overdue" */
  held?: boolean
  /** (the calm project 2026-11-21, P2) by milestone: the first photos its published updates carried and how many in all — up to two on its row,
      then "+n"; a press opens the house file viewer on that photo (`photoHref`) */
  photos?: Record<string, { photos: MilestonePhoto[]; total: number }>
  photoHref?: (fileId: string) => string
  /** (the pending calls build 2026-11-03, card p1-d7) the toolbar's Critical path chip: the milestones that set the handover keep a purple outline
      and their links turn purple; the others fade and say how long they can slip ("16 days to spare") — read live, so a drag shows it too */
  critical?: boolean
  /** (S45B · H-UHD-2) a milestone's crew words for its line, or its gap */
  crewLine?: (milestoneId: string) => { text: string; warn: boolean } | null
  list: Milestone[]
  zoom: Zoom
  today: number
  /** The dates the client last saw, where they differ (the dashed outline, "+7 days"). */
  was: Map<string, { start: number; end: number }>
  decider: string | null
  waitingWho: (m: Milestone) => string | null
  /** (r4b) Layer 6 — what the client has of a milestone (shared as done, their answer), for its line. */
  client?: (m: Milestone) => ClientLayer | null
  mayChange: boolean
  /** A milestone just added or moved here: brought into view and pulsed once. */
  fresh: string | null
  /** Changes when Today is pressed: the timeline scrolls today into view. */
  todayTick: number
  onOpen: (m: Milestone) => void
  onMove: (m: Milestone, to: { start: number; end: number }) => void
  onAction: (m: Milestone, a: RowAction) => void
  /** (gaps build, package C — 5) the last day more time is asked for on a milestone, for its line */
  moreTo?: (m: Milestone) => number | null
  /** (gaps build, package C — 13) a row dragged to a new place in the list (its index there) */
  onReorderTo?: (m: Milestone, index: number) => void
}) {
  useShortcutsHere(SCHEDULE_KEYS)   // the ? panel lists the bars' own keys while the Schedule is open
  /* (gaps build, package C — 13) the name column's width, as its head's handle left it */
  const widths = useColumnWidths('schedule')
  const nameW = Math.max(NAME_MIN, Math.min(NAME_MAX, widths.name ?? NAME_W))

  /* ── dragging ── */
  const [drag, setDrag] = useState<Drag | null>(null)
  const dragRef = useRef<Drag | null>(null)
  useEffect(() => { dragRef.current = drag }, [drag])
  const dragged = drag ? list.find((m) => m.id === drag.id) ?? null : null
  const snap = drag ? Math.round(drag.dx) : 0
  const target = dragged && drag?.moved ? datesOf(dragged, drag.mode, snap) : null

  /* the range: a little before the first start (or today) to a little after the last end, whole weeks — or whole quarters in Months;
     (B-32) a drag past either end grows it, at the day width the drag started with */
  const { from, n, months, weeks } = useMemo(() => {
    const extra = target ? [target.start, target.end] : []
    const lo = Math.min(today, ...list.map((m) => m.start), ...[...was.values()].map((w) => w.start), ...extra) - 3
    const hi = Math.max(today, ...list.map((m) => m.end), ...[...was.values()].map((w) => w.end), ...extra) + 10
    return scaleOf(lo, hi, zoom, today)   // (round 6 2026-11-22) the shared ruler — (the Projects polish 2026-11-26) no year on this year's first month
  }, [list, was, today, zoom, target?.start, target?.end])   // eslint-disable-line react-hooks/exhaustive-deps
  const pct = (d: number) => `${((d - from) / n) * 100}%`
  const payBy = useMemo(() => new Map((payments ?? []).map((p) => [p.ref, p])), [payments])   // (the studio knobs 2026-11-27, call 14)
  const width = (a: number, b: number) => `${((b - a + 1) / n) * 100}%`

  const preview = useMemo(() => (dragged && target ? moveWith(list, dragged.id, target.start, target.end) : null), [list, dragged, target?.start, target?.end])   // eslint-disable-line react-hooks/exhaustive-deps
  const shownOf = useMemo(() => new Map((preview?.list ?? list).map((m) => [m.id, m])), [preview, list])
  const following = useMemo(() => new Set(preview?.followed ?? []), [preview])
  /* Escape puts a dragged bar back where it was */
  useEffect(() => {
    if (!drag) return
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setDrag(null) } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [drag])

  const scroller = useRef<HTMLDivElement>(null)
  const pointer = useRef<number | null>(null)
  const comp = useRef(0)
  const liftTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const down = (e: ReactPointerEvent<HTMLElement>, m: Milestone, mode: Mode) => {
    if (e.button !== 0) return
    e.stopPropagation()
    const track = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-track]')
    if (!track) return
    const touch = e.pointerType === 'touch'
    const d: Drag = { id: m.id, mode, x0: e.clientX, scroll0: scroller.current?.scrollLeft ?? 0, pxPerDay: track.getBoundingClientRect().width / n, dx: 0, pointerId: e.pointerId, moved: false, lifted: !touch && mayChange, touch }
    pointer.current = e.clientX
    comp.current = 0
    if (mayChange && !touch) { try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) } catch { /* a synthetic event */ } }
    setDrag(d)
    /* (B-50) a finger lifts the bar only after a still, long press — before it, a swipe belongs to the scroller */
    if (touch && mayChange) {
      if (liftTimer.current) clearTimeout(liftTimer.current)
      liftTimer.current = setTimeout(() => { const cur = dragRef.current; if (cur && cur.id === m.id && !cur.moved) { if (navigator.vibrate) navigator.vibrate(10); setDrag({ ...cur, lifted: true }) } }, LIFT_MS)
    }
  }
  const moveP = (e: ReactPointerEvent<HTMLElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    pointer.current = e.clientX
    const px = e.clientX - d.x0
    if (!d.lifted) { if (Math.abs(px) > 8) { if (liftTimer.current) clearTimeout(liftTimer.current); setDrag(null) } return }   // a swipe: the scroller has it
    const scrolled = (scroller.current?.scrollLeft ?? 0) - d.scroll0 - comp.current
    setDrag({ ...d, dx: (px + scrolled) / d.pxPerDay, moved: d.moved || Math.abs(px) > 3 })
  }
  const up = (e: ReactPointerEvent<HTMLElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    if (liftTimer.current) clearTimeout(liftTimer.current)
    const m = list.find((x) => x.id === d.id)
    setDrag(null)
    if (!m) return
    if (!d.moved) { onOpen(m); return }
    const days = Math.round(d.dx)
    if (days !== 0) onMove(m, datesOf(m, d.mode, days))
  }
  /* (B-50) once lifted by a finger, the page stays still under it */
  useEffect(() => {
    if (!drag?.lifted) return
    const hold = (e: TouchEvent) => { if (e.cancelable) e.preventDefault() }
    document.addEventListener('touchmove', hold, { passive: false })
    return () => document.removeEventListener('touchmove', hold)
  }, [drag?.lifted])
  /* (B-32) the timeline scrolls while a dragged bar rides its visible edge; the drag keeps its day under the pointer */
  const dragging = !!drag?.moved
  useEffect(() => {
    if (!dragging) return
    let raf = 0
    const tick = () => {
      const el = scroller.current, d = dragRef.current, x = pointer.current
      if (el && d && x !== null) {
        const r = el.getBoundingClientRect()
        const left = r.left + nameW, right = r.right - ACT_W
        const step = x < left + EDGE_PX ? -Math.ceil(((left + EDGE_PX - x) / EDGE_PX) * EDGE_STEP) : x > right - EDGE_PX ? Math.ceil(((x - (right - EDGE_PX)) / EDGE_PX) * EDGE_STEP) : 0
        if (step) {
          const before = el.scrollLeft
          el.scrollLeft = before + step
          const moved = el.scrollLeft - before
          if (moved) { const cur = dragRef.current!; const next = { ...cur, dx: cur.dx + moved / cur.pxPerDay }; dragRef.current = next; setDrag(next) }
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [dragging, nameW])
  /* (B-32) when the range grows to the left, everything shifts right by the new days: scroll by as much, so the bar stays under the pointer
     (`comp` keeps that scroll out of the pointer's travel) */
  const fromRef = useRef(from)
  useLayoutEffect(() => {
    const el = scroller.current, d = dragRef.current
    if (el && d?.moved && from !== fromRef.current) {
      const before = el.scrollLeft
      el.scrollLeft = before + (fromRef.current - from) * d.pxPerDay
      comp.current += el.scrollLeft - before
    }
    fromRef.current = from
  }, [from])

  /* ── the keyboard on a focused bar: ← → a day, Shift a week, Alt its end; held moves gather and land once ── */
  const [kb, setKb] = useState<{ id: string; mode: Mode; days: number } | null>(null)
  const kbTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const kbPreview = useMemo(() => { const m = kb ? list.find((x) => x.id === kb.id) : null; return m && kb ? moveWith(list, m.id, datesOf(m, kb.mode, kb.days).start, datesOf(m, kb.mode, kb.days).end) : null }, [kb, list])
  const commitKb = (k: { id: string; mode: Mode; days: number }) => { const m = list.find((x) => x.id === k.id); setKb(null); if (m && k.days) onMove(m, datesOf(m, k.mode, k.days)) }
  const onBarKey = (e: KeyboardEvent<HTMLElement>, m: Milestone) => {
    if (e.key === 'Enter') { e.preventDefault(); if (kb) { if (kbTimer.current) clearTimeout(kbTimer.current); commitKb(kb) } else onOpen(m); return }
    if (e.key === 'Escape' && kb) { e.preventDefault(); e.stopPropagation(); if (kbTimer.current) clearTimeout(kbTimer.current); setKb(null); return }
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || !mayChange) return
    e.preventDefault()
    const step = (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 7 : 1)
    const mode: Mode = e.altKey ? 'end' : 'move'
    const next = { id: m.id, mode, days: kb && kb.id === m.id && kb.mode === mode ? kb.days + step : step }
    setKb(next)
    if (kbTimer.current) clearTimeout(kbTimer.current)
    kbTimer.current = setTimeout(() => commitKb(next), 700)
  }
  useEffect(() => () => { if (kbTimer.current) clearTimeout(kbTimer.current); if (liftTimer.current) clearTimeout(liftTimer.current) }, [])
  const kbOf = useMemo(() => new Map((kbPreview?.list ?? []).map((m) => [m.id, m])), [kbPreview])

  /* ── the track's width, for the heads' labels (B-56) ── */
  const [trackW, setTrackW] = useState(0)
  useEffect(() => {
    const el = scroller.current?.querySelector<HTMLElement>('[data-scale]')
    if (!el) return
    const ro = new ResizeObserver(() => setTrackW(el.getBoundingClientRect().width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  /* a month label is dropped when the next one starts too close; week labels thin out when the weeks are narrow (the shared ruler's rule) */
  const { months: monthsShown, weeks: weeksShown } = marksShown({ from, n, months, weeks }, trackW, zoom)
  /* (the consistency round 2026-11-25, A1-35) the first day the scroller shows past the frozen name column — the ruler leaves out a week label the
     column half covers (a sliver "/" at its edge); read on scroll, once a frame */
  const [scrollX, setScrollX] = useState(0)
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setScrollX(el.scrollLeft)) }
    on()
    el.addEventListener('scroll', on, { passive: true })
    return () => { cancelAnimationFrame(raf); el.removeEventListener('scroll', on) }
  }, [])
  const hideBefore = trackW && scrollX > 0 ? from + scrollX / (trackW / n) : null

  /* ── Today, and a fresh row brought into view ── */
  const scrollToday = (smooth: boolean) => {
    const el = scroller.current
    const track = el?.querySelector<HTMLElement>('[data-track]')
    if (!el || !track) return
    /* (B-31) today lands about a third of the way into the visible timeline — on arrival too, wherever it is */
    const x = track.offsetLeft + ((today - from + 0.5) / n) * track.offsetWidth
    const visible = el.clientWidth - nameW - ACT_W
    el.scrollTo({ left: Math.max(0, x - nameW - visible / 3), behavior: smooth ? scrollBehavior() : 'auto' })
  }
  const scrollRef = useRef(scrollToday); useEffect(() => { scrollRef.current = scrollToday })
  useEffect(() => { scrollRef.current(todayTick > 0) }, [todayTick, zoom])
  useEffect(() => {
    if (!fresh) return
    const row = scroller.current?.querySelector<HTMLElement>(`[data-kb-id="${CSS.escape(fresh)}"]`)
    const r = row?.getBoundingClientRect()
    if (row && r && (r.top < 0 || r.bottom > window.innerHeight - 64)) row.scrollIntoView({ block: 'center', behavior: scrollBehavior() })
  }, [fresh])

  /* (B-32) while dragging, the grid keeps the day width the drag started with, so a growing range widens it instead of squeezing the bars */
  const vars = { '--tl-min': drag?.moved ? `${n * drag.pxPerDay}px` : `${n * DAY_PX[zoom]}px`, '--week': `${(7 / n) * 100}%`, '--name-w': `${nameW}px` } as CSSProperties
  const todayLeft = `calc(${pct(today)} + ${(0.5 / n) * 100}%)`

  /* ── (gaps build, package C — 13) a row dragged by its grip: it lifts, follows the pointer, a line shows where it lands; Escape puts it back ── */
  const [lift, setLift] = useState<{ id: string; from: number; to: number; dy: number; y0: number; pointerId: number } | null>(null)
  const liftRef = useRef(lift); useEffect(() => { liftRef.current = lift }, [lift])
  const rowsAt = useRef<{ top: number; height: number }[]>([])
  const grab = (e: ReactPointerEvent<HTMLElement>, m: Milestone, i: number) => {
    if (e.button !== 0 || !mayChange || !onReorderTo) return
    e.preventDefault(); e.stopPropagation()
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* a synthetic event */ }
    rowsAt.current = [...(gridRef.current?.querySelectorAll<HTMLElement>('[data-kb-row]') ?? [])].map((el) => ({ top: el.getBoundingClientRect().top, height: el.getBoundingClientRect().height }))
    setLift({ id: m.id, from: i, to: i, dy: 0, y0: e.clientY, pointerId: e.pointerId })
  }
  const slide = (e: ReactPointerEvent<HTMLElement>) => {
    const l = liftRef.current
    if (!l || l.pointerId !== e.pointerId) return
    const dy = e.clientY - l.y0
    const me = rowsAt.current[l.from]
    const mid = me ? me.top + me.height / 2 + dy : e.clientY
    let to = 0
    rowsAt.current.forEach((r, i) => { if (i !== l.from && mid > r.top + r.height / 2) to = i >= l.from ? i : i + 1 })
    if (mid <= (rowsAt.current[0]?.top ?? 0) + (rowsAt.current[0]?.height ?? 0) / 2) to = 0
    setLift({ ...l, dy, to: Math.max(0, Math.min(list.length - 1, to)) })
  }
  const drop = (e: ReactPointerEvent<HTMLElement>) => {
    const l = liftRef.current
    if (!l || l.pointerId !== e.pointerId) return
    setLift(null)
    const m = list.find((x) => x.id === l.id)
    if (m && l.to !== l.from) onReorderTo?.(m, l.to)
  }
  useEffect(() => {
    if (!lift) return
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setLift(null) } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [lift])
  const dropMark = (i: number): 'before' | 'after' | undefined => (!lift || lift.to === lift.from || i !== lift.to ? undefined : lift.to < lift.from ? 'before' : 'after')

  /* ── (gaps build, package C — 6) the links, drawn from where each bar ends to where the one waiting starts ── */
  const gridRef = useRef<HTMLDivElement>(null)
  const [rowTops, setRowTops] = useState<number[]>([])
  useLayoutEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const measure = () => {
      const rows = [...grid.querySelectorAll<HTMLElement>('[data-kb-row]')]
      const head = rows[0]?.offsetTop ?? 0
      const next = rows.map((r) => r.offsetTop - head)
      setRowTops((prev) => (prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(grid)
    return () => ro.disconnect()
  }, [list.length])
  const shownList = list.map((m0) => kbOf.get(m0.id) ?? shownOf.get(m0.id) ?? m0)
  const lines = linkLines(shownList)
  const cp = critical ? criticalPath(shownList) : null   // (p1-d7) a view only — nothing stored
  /* (Vicky 2026-11-25) each milestone's move since the client last saw the schedule, by id — read by a row to tell a slip from one carried along */
  const shiftById = new Map(list.map((x) => { const w = was.get(x.id); return [x.id, w ? (x.end !== w.end ? x.end - w.end : x.start - w.start) : 0] as const }))
  const lit = useMemo(() => new Set([...(preview?.followed ?? []), ...(kbPreview?.followed ?? []), ...(drag ? [drag.id] : []), ...(kb ? [kb.id] : [])]), [preview, kbPreview, drag, kb])
  const xOf = (d: number) => ((d - from) / n) * trackW
  const linkPaths = trackW && rowTops.length === list.length ? lines.flatMap((ln) => {
    const a = shownList.findIndex((x) => x.id === ln.from), b = shownList.findIndex((x) => x.id === ln.to)
    if (a < 0 || b < 0) return []
    const A = shownList[a]!, B = shownList[b]!
    const x1 = xOf(A.end + 1), y1 = rowTops[a]! + BAR_MID, x2 = xOf(B.start), y2 = rowTops[b]! + BAR_MID
    const down = y2 > y1 ? 1 : -1
    const mid = rowTops[b]! + (down > 0 ? 6 : 58)
    const d = x2 - 6 >= x1 + 6
      ? `M ${x1} ${y1} H ${x1 + 6} V ${y2} H ${x2 - 4}`
      : `M ${x1} ${y1} H ${x1 + 6} V ${mid} H ${x2 - 10} V ${y2} H ${x2 - 4}`
    return [{ key: `${ln.from}-${ln.to}`, d, head: `M ${x2 - 4} ${y2 - 4} L ${x2 + 1} ${y2} L ${x2 - 4} ${y2 + 4} Z`, broken: ln.broken, lit: lit.has(ln.to) || lit.has(ln.from), critical: !!cp?.links.has(`${ln.from}-${ln.to}`) }]
  }) : []

  return (
    <section className={styles.frame} aria-label="Milestones" data-kb-list="milestone" data-testid="schedule-timeline">
      <div ref={scroller} className={styles.scroller}>
        {/* (B-49) a real table for screen readers: rows of cells under their heads, each status said in words */}
        <div ref={gridRef} className={styles.grid} style={vars} role="table" aria-label="Milestones">
          <div className={styles.headRow} role="row">
            <div className={styles.nameHead} role="columnheader"><span className={styles.hLabel}>Milestone</span><ColumnResizer table="schedule" column="name" label="Milestone" min={NAME_MIN} max={NAME_MAX} /></div>
            <ScheduleScale from={from} n={n} months={monthsShown} weeks={weeksShown} today={today} hideBefore={hideBefore} tick={TICK_DAYS[zoom]} pxDay={trackW ? trackW / n : 0} />
            <div className={styles.actHead} role="columnheader" aria-label="Actions" />
          </div>

          {/* (gaps build, package C — 6) the links between milestones, over the tracks and under the frozen columns */}
          {linkPaths.length ? (
            <div className={styles.links} style={{ gridRow: `2 / span ${list.length}` }} aria-hidden data-testid="schedule-links">
              <svg>
                {linkPaths.map((p) => <g key={p.key}><path className={styles.linkPath} d={p.d} data-broken={p.broken || undefined} data-lit={p.lit || undefined} data-critical={p.critical || undefined} data-testid="schedule-link" /><path className={styles.linkHead} d={p.head} data-broken={p.broken || undefined} data-lit={p.lit || undefined} data-critical={p.critical || undefined} /></g>)}
              </svg>
            </div>
          ) : null}
          {list.map((m0, i0) => {
            const m = kbOf.get(m0.id) ?? shownOf.get(m0.id) ?? m0
            const isDragging = drag?.id === m0.id && drag.moved
            const raw = isDragging && drag ? (() => { const d = drag.dx; return drag.mode === 'move' ? { start: m0.start + d, end: m0.end + d } : drag.mode === 'start' ? { start: Math.min(m0.start + d, m0.end), end: m0.end } : { start: m0.start, end: Math.max(m0.end + d, m0.start) } })() : null
            const at = raw ?? m
            const w = was.get(m0.id) ?? null
            const late = !held && isLate(m, today)
            const line = rowLine(m, today, { was: w, waitingWho: waitingWho(m), client: client?.(m), moreTo: moreTo?.(m0) ?? null, crew: crewLine?.(m0.id) ?? null, held })
            const asked = m.status !== 'done' && (!!m.doneAsked || (moreTo?.(m0) ?? null) !== null)   // (the calm UI build 2026-10-27, 3-01)
            const col = colorOf(m.color)   // (gaps build, package C — 12)
            const lifting = lift?.id === m0.id
            const pics = photos[m0.id] ?? null
            const pay = m.paymentRef ? payBy.get(m.paymentRef) : undefined   // (the studio knobs 2026-11-27, call 14) the stage tied to it, where the marks show
            const fill = m.tasks.total ? Math.round((m.tasks.done / m.tasks.total) * 100) : 0
            const shift = w ? (m.end !== w.end ? m.end - w.end : m.start - w.start) : 0
            /* (Vicky 2026-11-25 — the slip said once) the "+n days" chip only on a milestone that moved by itself: one that moved by the same days as
               what it waits on was carried, so the chip stays with that one (its dashed outline and its "was …" still say where the client saw it) */
            const carried = shift !== 0 && predsOf(m0).some((p) => shiftById.get(p.id) === shift)
            /* (Round 19, PRJ-05 · M2) a milestone with an ask open says "Asks 7 more days (to 19 Dec)" on its line — the "+15 days" against the plan moves into that line's tooltip */
            const slipHere = shift !== 0 && !carried
            const slipWords = slipHere ? `${shift > 0 ? '+' : '−'}${spanWord(shift)} vs plan` : null
            const tail = slipHere && !asked ? <span className={styles.shiftWord} data-testid="milestone-shift">{shift > 0 ? '+' : '−'}{spanWord(shift)}</span>
              : pay ? <span className={styles.payWord} data-testid="milestone-pay">{payMarkWord(pay)} · {dayMonth(paymentDay(m))}</span> : null
            const statusWord = late ? `Overdue (${STATUS_LABEL[m.status].toLowerCase()})` : STATUS_LABEL[m.status]   // (Overdue again 2026-11-25, REG-6511)
            /* the drag's date tip stays inside the track: centred on the bar, pulled in at either end */
            const tipAt = isDragging && target ? Math.max(4, Math.min(96, (((target.start + target.end + 1) / 2 - from) / n) * 100)) : 0
            /* (p1-d7) on the critical path, or faded with what it can slip (a Done one off the path only fades — it can't slip any more) */
            const onPath = !!cp?.critical.has(m0.id)
            const spare = cp && !onPath ? cp.spare.get(m0.id) ?? null : null
            return (
              <div key={m0.id} className={styles.row} role="row" data-kb-row data-kb-id={m0.id} data-moved={w ? '' : undefined} data-fresh={fresh === m0.id || undefined} data-critical={cp ? (onPath ? 'on' : 'off') : undefined}
                   data-lifting={lifting || undefined} data-drop={dropMark(i0)} style={{ gridRow: i0 + 2, ...(lifting ? { '--lift-dy': `${lift!.dy}px` } : {}) } as CSSProperties}>
                <div className={styles.nameCell} role="cell">
                  {/* (gaps build, package C — 13) the grip: drag the row to a new place in the list (its dates stay), Undo after */}
                  {mayChange && onReorderTo ? (
                    <Tooltip label="Drag to move it in the list" disabled={!!lift}>
                      <button type="button" className={styles.grip} aria-label={`Move ${m0.title} in the list — drag, or Move up / down in its menu`} data-testid="milestone-grip"
                              onPointerDown={(e) => grab(e, m0, i0)} onPointerMove={slide} onPointerUp={drop} onPointerCancel={() => setLift(null)}>
                        <Icon name="drag_indicator" size={20} weight={300} />
                      </button>
                    </Tooltip>
                  ) : null}
                  <Tooltip label={late ? 'Overdue' : STATUS_LABEL[m.status]}><span className={styles.glyph} data-s={m.status} data-late={late || undefined}><Icon name={late ? 'warning' : STATUS_ICON[m.status]} size={24} weight={300} fill={m.status === 'done'} /><span className="visually-hidden">{statusWord}</span></span></Tooltip>
                  <button type="button" className={styles.nameBtn} onClick={() => onOpen(m0)} data-kb-open data-testid="milestone-name">
                    {/* (B-34) a cut name or line says itself in full on hover (REG-820's whenCut) */}
                    {/* (the studio knobs' landing 2026-11-28 — REG-7098) the payment's words and the moved days sit on the NAME's line, so the status
                        line below keeps the row's whole width (beside the whole block they cut a two-line "… n days overdue" at 1440 · 1280) */}
                    <span className={styles.nameRow}>
                      <Tooltip label={m.title} whenCut><span className={styles.name}>{m.title}</span></Tooltip>
                      {tail}
                    </span>
                    {/* (the restore 2026-10-31, R-126) the band above the list says the asks again and keeps its handle; the row's line says its own */}
                    <Tooltip label={asked && slipWords ? slipWords : line.text} whenCut={!(asked && slipWords)}><span className={styles.line} data-alert={line.alert || undefined} data-warn={line.warn || undefined} data-shift={asked && slipWords ? shift : undefined}>{line.text}</span></Tooltip>
                  </button>
                  {/* (the calm UI build 2026-10-27, 3-23 · W-464) "+3 days" in sentence case — capitals are for a status. (the calm project 2026-11-21,
                      P3 · P4) the payment's words ("30% · 27 Sep") left the Schedule — Payments says them —, and a move not yet shared reads in secondary ink */}
                  {/* (the studio knobs 2026-11-27, call 14) …and the payment's words are back in their handoff place, the standard — where the moved days
                      stand when the row moved by itself, else here; the photos (P2) take the next place. A studio's `hidden` hands no payments */}
                  {/* (P2) the photos the site's updates carried for it — two, then how many more; each opens in the house file viewer */}
                  {pics && pics.photos.length ? (
                    <span className={styles.msPhotos} data-testid="milestone-photos">
                      {pics.photos.map((ph, k) => (
                        <Tooltip key={ph.fileId} label={ph.name}>
                          {photoHref ? (
                            /* (the bug-hunt 2026-11-21, R3-6) the link holds the drawn 32 square, so under a finger it can carry its own 44 box
                               (the square clips whatever it holds) — two side by side share the 4 between them, as the house's adjacent targets do */
                            <NextLink href={photoHref(ph.fileId)} className={styles.msPhoto} data-pair={pics.photos.length > 1 ? (k === 0 ? 'start' : 'end') : undefined} aria-label={`Open ${ph.name}`} data-testid="milestone-photo">
                              <span className={`${thumbs.thumb} ${styles.msThumb}`}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={ph.thumb} alt="" loading="lazy" />
                              </span>
                            </NextLink>
                          ) : (
                            <span className={`${thumbs.thumb} ${styles.msThumb}`} data-testid="milestone-photo">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={ph.thumb} alt="" loading="lazy" />
                            </span>
                          )}
                        </Tooltip>
                      ))}
                      {pics.total > pics.photos.length ? <span className={styles.msMore} data-testid="milestone-photos-more" aria-label={`${pics.total - pics.photos.length} more photos`}>{`+${pics.total - pics.photos.length}`}</span> : null}
                    </span>
                  ) : null}
                </div>
                <div className={styles.track} role="cell" data-track="" data-zoom={zoom}>
                  <span className={styles.today} style={{ left: todayLeft }} aria-hidden />
                  {w ? <span className={styles.ghostBar} style={{ left: pct(w.start), width: width(w.start, w.end) }} aria-hidden /> : null}   {/* (REG-1057) its hint could never show — the bar sits over it */}
                  {/* (B-34) a bar says its dates on hover */}
                  <Tooltip label={`${m.title} · ${rangeLabel(m.start, m.end)}`} disabled={!!drag}>
                    <motion.button type="button" className={styles.bar} data-s={m.status} data-late={late || undefined} data-waiting={m.waiting && m.status !== 'done' ? '' : undefined}
                                   data-color={col?.key} style={col ? ({ '--bar-c': col.hex } as CSSProperties) : undefined}
                                   data-critical={(cp && onPath) || undefined} data-faded={(cp && !onPath) || undefined}
                                   data-moved={w ? '' : undefined} data-dragging={isDragging || undefined} data-lifted={(drag?.id === m0.id && drag.touch && drag.lifted && !isDragging) || undefined}
                                   data-following={following.has(m0.id) || (kbPreview?.followed.includes(m0.id) ?? false) || undefined}
                                   data-kb-own="" data-testid="milestone-bar"
                                   aria-label={`${m.title}, ${statusWord}, ${rangeLabel(m.start, m.end)}. ${mayChange ? 'Arrow keys move it a day, Shift a week, Alt its end; Enter opens it.' : 'Enter opens it.'}`}
                                   initial={false} animate={{ left: pct(at.start), width: width(at.start, at.end) }} transition={raw ? { duration: 0 } : spring.settle}
                                   onPointerDown={(e) => down(e, m0, 'move')} onPointerMove={moveP} onPointerUp={up} onPointerCancel={() => { if (liftTimer.current) clearTimeout(liftTimer.current); setDrag(null) }}
                                   onKeyDown={(e) => onBarKey(e, m0)}>
                      {m.status === 'in_progress' || m.status === 'blocked' ? <span className={styles.fill} style={{ width: `${fill}%` }} /> : null}
                      {mayChange ? <><span className={styles.edge} data-edge="start" onPointerDown={(e) => down(e, m0, 'start')} aria-hidden /><span className={styles.edge} data-edge="end" onPointerDown={(e) => down(e, m0, 'end')} aria-hidden /></> : null}
                    </motion.button>
                  </Tooltip>
                  {w ? <span className={styles.notShared} style={{ left: pct(at.start) }} data-testid="milestone-not-shared">Not shared</span> : null}
                  {spare !== null && Number.isFinite(spare) && spare > 0 && m.status !== 'done' ? <span className={styles.spare} style={{ left: `calc(${pct(at.end + 1)} + 6px)` }} data-testid="milestone-spare">{`${dayWords(spare)} to spare`}</span> : null}
                  {/* (the studio knobs 2026-11-27, call 14) the payment's diamond under the bar, on the day its stage falls due — (REG-1057) the house Tooltip, on a mark that takes the pointer */}
                  {pay ? <Tooltip label={`${pay.name} falls due`}><span className={styles.diamond} style={{ left: `calc(${pct(paymentDay(m))} + ${(0.5 / n) * 100}%)` }} data-testid="payment-diamond" /></Tooltip> : null}
                  {decider === m0.id && !isDragging ? <span className={styles.cap} style={{ left: `calc(${pct(m.end)} + ${(1 / n) * 100}%)` }} aria-hidden /> : null}   {/* (REG-1057) no hint: it sits on the bar's end handle */}
                  {isDragging && target ? <span className={styles.dragTip} style={{ left: `${tipAt}%` }} data-edge={tipAt <= 4 ? 'start' : tipAt >= 96 ? 'end' : undefined} data-testid="drag-tip">{target.start === target.end ? dayLabel(target.start) : `${dayLabel(target.start)} – ${dayLabel(target.end)}`}</span> : null}
                </div>
                <div className={styles.actCell} role="cell">
                  {/* (the consistency round 2026-11-25, A1-39) on hold a running row's Mark done waits in its ⋮ — the row reads Paused */}
                  {/* (Vicky 2026-11-25) Mark done is a tick in the house icon button's primary box — the listing's ⋮ look — its words on hover */}
                  {/* (round 15 2026-11-27, call 8) the rule a phone's row follows too (`marksDone`) */}
                  {mayChange && marksDone(m, held) ? <Tooltip label="Mark as done"><IconButton icon="check" variant="primary" label={`Mark ${m.title} done`} onClick={() => onAction(m0, { kind: 'status', status: 'done' })} data-testid="mark-done" /></Tooltip> : null}
                  <RowMenu m={m0} first={list[0]?.id === m0.id} last={list[list.length - 1]?.id === m0.id} mayChange={mayChange} asked={asked} onAction={(a) => onAction(m0, a)}
                           markDone={mayChange && held && marksDone(m)} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <SideScrollbar scroller={scroller} />
    </section>
  )
}

/** A row's ⋮: Open · Rename · the four statuses · Move up / down · Add a milestone after · Delete. */
function MilestoneMenuItems({ m, first, last, mayChange, asked, markDone, pick }: { m: Milestone; first: boolean; last: boolean; mayChange: boolean; asked?: boolean; markDone?: boolean; pick: (a: RowAction) => () => void }) {
  return (
    <>
      {markDone ? <DropdownItem onSelect={pick({ kind: 'status', status: 'done' })} testId="mark-done-menu">Mark as done</DropdownItem> : null}
      {/* (the calm UI build 2026-10-27, 3-01) the milestone's panel, its ask and its answers on top — (the restore 2026-10-31, R-126) a second door: the
          band's "Open it" above the list is back and has its handle again */}
      {asked ? <DropdownItem onSelect={pick({ kind: 'open' })} help="Its panel answers it">Open the ask</DropdownItem> : null}
      <DropdownItem onSelect={pick({ kind: 'open' })}>Open</DropdownItem>
      {mayChange ? (
        <>
          <DropdownItem onSelect={pick({ kind: 'rename' })}>Rename</DropdownItem>
          <DropdownDivider />
          {MILESTONE_STATUSES.map((s) => <DropdownItem key={s} role="menuitemradio" checked={m.status === s} onSelect={pick({ kind: 'status', status: s })}>{STATUS_LABEL[s]}</DropdownItem>)}
          <DropdownDivider />
          <DropdownItem disabled={first} help={first ? 'It is first' : undefined} onSelect={pick({ kind: 'up' })}>Move up</DropdownItem>
          <DropdownItem disabled={last} help={last ? 'It is last' : undefined} onSelect={pick({ kind: 'down' })}>Move down</DropdownItem>
          {/* (B-15) a milestone lands right after this one, following it */}
          <DropdownItem onSelect={pick({ kind: 'add-after' })}>Add a milestone after</DropdownItem>
          <DropdownDivider />
          <DropdownItem tone="danger" onSelect={pick({ kind: 'delete' })}>Delete</DropdownItem>
        </>
      ) : null}
    </>
  )
}

function RowMenu({ m, first, last, mayChange, asked, markDone, onAction }: { m: Milestone; first: boolean; last: boolean; mayChange: boolean; asked?: boolean; markDone?: boolean; onAction: (a: RowAction) => void }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const pick = (a: RowAction) => () => { setOpen(false); onAction(a) }
  /* (the calm project 2026-11-21, P4) at a desk the ⋮ waits for the row's pointer or focus — and stays while its menu is open; a finger keeps it */
  return (
    <span ref={anchor} className={styles.rowKebab} data-open={open || undefined}>
      <Tooltip label="More for this milestone" disabled={open}>
        <IconButton icon="more_vert" label={`More for ${m.title}`} variant="bare" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="milestone-kebab" />
      </Tooltip>
      <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="right" width={MENU_WIDTH.wide} role="menu" sheetTitle={m.title}>
        <MilestoneMenuItems m={m} first={first} last={last} mayChange={mayChange} asked={asked} markDone={markDone} pick={pick} />
      </PortalMenu>
    </span>
  )
}
