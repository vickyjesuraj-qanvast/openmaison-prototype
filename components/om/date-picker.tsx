'use client'

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Icon } from './icon'
import { Tooltip } from './tooltip'
import { anchoredSurface } from '@/lib/motion'
import { stampOn, wallDate, wallOf } from '@/lib/format'
import { PortalMenu } from './portal-menu'
import { Sheet, useSheetLayout } from './sheet'
import { Button } from '@/components/ds'
import { PHONE_SIDEWAYS, useMediaQuery } from '@/lib/breakpoint'
import menuStyles from '@/components/leads/menus.module.css'
import styles from './date-picker.module.css'

/**
 * Date picker (789:84100 — Material "Desktop Date Picker", 256×284): month
 * header with a year switch and prev/next, Monday-first weekday row, 6-row
 * day grid with today ring / selected fill / muted adjacent days. Anchored
 * under (or above) any field via `anchorRef`, portalled to the body at the
 * PortalMenu layer so it escapes popovers and modals. Esc is consumed here;
 * hosts check `e.defaultPrevented`.
 */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const WIDTH = 256, TIME_WIDTH = 296, HEIGHT = 284, TIME_HEIGHT = 340, GAP = 4, EDGE = 8   // date-only = the mock; with time: + 56px time row
const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1))
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))   // every minute (user 2026-08-29)
const PERIODS = ['AM', 'PM'] as const
const YEARS_PER_PAGE = 24

const sameDay = (a: Date | null | undefined, b: Date) => !!a && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

/** 6 × 7 Monday-first grid for a month, padded with adjacent-month days (as in the mock). */
function gridFor(y: number, m: number) {
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  return Array.from({ length: 42 }, (_, i) => { const d = new Date(y, m, 1 - offset + i); return { date: d, inMonth: d.getMonth() === m } })
}

const subscribeNoop = () => () => {}
/** Anchors may be a field box (DateField) rather than the focusable control itself. */
function focusAnchor(a: HTMLElement | null) {
  if (!a) return
  const t = a.matches('button,input,[tabindex]') ? a : a.querySelector<HTMLElement>('button,input,[tabindex]')
  ;(t ?? a).focus()
}
const PANEL_ID = 'om-date-picker'

/** Hosts call this on ArrowDown in the anchor field to hand keyboard focus to the open picker. */
export function focusDatePicker() {
  const root = document.getElementById(PANEL_ID)
  if (!root) return false
  const target = root.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ?? root.querySelector<HTMLButtonElement>('button[aria-current="date"]') ?? root.querySelector<HTMLButtonElement>('[data-days] button')
  target?.focus()
  return !!target
}

/** (fix-D, D-32) A day before `min` or after `max` (day-granular). (Vicky's fixes 2026-11-26 — one clock) Every day the picker compares is a stamp's
    calendar date on the house's one clock (`wallDate`): a moment's day in Singapore, a date with no time its own — so a cap of "now" (a call, a
    meeting held, a payment) is the studio's today, never this machine's. */
const dayOf = (d: Date) => wallDate(d).getTime()
const outside = (d: Date, min: Date | null, max: Date | null) => (!!min && dayOf(d) < dayOf(min)) || (!!max && dayOf(d) > dayOf(max))

export function DatePicker({
  open, anchorRef, anchorKey = '', value, today: hostToday, onSelect, onClose, label = 'Choose a date', withTime = false, defaultHour = 10, defaultNow = false, min = null, max = null,
}: {
  open: boolean
  anchorRef: RefObject<HTMLElement | null>
  /** Change this when the host points `anchorRef` at a different field while open (re-positions + re-seeds). */
  anchorKey?: string
  value: Date | null
  /** Day-granular "today" — passed in (never Date.now() in render). */
  today: Date
  onSelect: (date: Date) => void
  onClose: () => void
  label?: string
  /** Adds an hour / minute / AM-PM row under the grid (no mock — REG-119). Picking a day keeps the picker open; Done closes it. */
  withTime?: boolean
  /** Hour applied to a freshly picked day when the field had no time yet. */
  defaultHour?: number
  /** (UX audit 2026-09-30, L9) Opt-in: a freshly picked day takes the time it is NOW instead of `defaultHour` — a contact or meeting
      log records when it happened, and a silent 10:00 AM put a 12:21 PM call before the lead existed. Read at the press, never in render. */
  defaultNow?: boolean
  /** (fix-D, D-32) Days that can't be picked are greyed and refuse the press — e.g. a payment's day is never in the future. Day-granular. */
  min?: Date | null
  max?: Date | null
}) {
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false)
  /* (Vicky's pending calls 2026-11-25, R10-7 — one clock for "today") the day the picker rings and its Today picks is the studio's day, as every list
     and chip around it says it (lib/format.ts `studioDate`): after 21:30 in India the host's "now" is still the evening before. Never past `max` — a
     picker for something that already happened (a call, a meeting held, a payment) keeps the host's own day. The same day as before: the host's
     Date as it was handed in. */
  /* (Vicky's fixes 2026-11-26 — "fix these": one clock) …and so is every time it picks: the time row shows a moment's wall time in Singapore and a
     pick writes that wall time in Singapore (`stampOn`) — the same words the field and every list print. A picker for something that already
     happened keeps the studio's today too: a call made at 22:00 in India is the studio's next day, 12:30 AM (B's Needs Vicky 3, his "fix"). */
  const today = wallDate(hostToday)
  const day = value ? wallDate(value) : null   // the value's calendar day, as the grid holds days
  const [seed, setSeed] = useState({ open, anchorKey })
  const [view, setView] = useState(() => { const b = day ?? today; return { y: b.getFullYear(), m: b.getMonth() } })
  const [mode, setMode] = useState<'days' | 'years'>('days')
  if (open !== seed.open || anchorKey !== seed.anchorKey) {   // re-seed on open and when the host swaps anchors (render-phase adjust)
    setSeed({ open, anchorKey })
    if (open) { const b = day ?? today; setView({ y: b.getFullYear(), m: b.getMonth() }); setMode('days') }
  }
  const panel = useRef<HTMLDivElement | null>(null)
  /* (REG-7802, bug fix — found by the PLG port, its b3 review R2) a phone's time row is the Sheet's foot, a sibling of `panel`: a press there is a
     press inside the picker, or Hour, Minute and AM/PM closed the sheet before their menus opened */
  const footRow = useRef<HTMLDivElement | null>(null)
  /* (REG-728) ≤767 the picker is a bottom sheet, as every other picker on a phone (REG-353; the owner, 2026-09-29, "as recommended"):
     the same calendar in the house Sheet — its head, grabber, scrim — instead of a 256px card anchored to a field. The close rules
     below hold as they are: a press outside the calendar (the scrim, the sheet's close) closes it, as does Esc. */
  /* (the phone pass 2026-11-29 — REG-7211) …and on a phone held sideways too, as every menu there is (PortalMenu, the house Dropdown): the anchored
     card's 32 days stood under a finger's 44. Sideways the sheet lays the month and its pager beside the grid (a 390-tall screen holds six 44
     rows, not a title above them too) — `sideways` below. */
  const phone = useSheetLayout({ sideways: false }), sideways = useMediaQuery(PHONE_SIDEWAYS) && !phone   // (round 19, F-7) the picker draws its own sideways sheet: the upright answer is what it asks
  const sheet = phone || sideways

  // Position from the anchor before paint (DOM write only); flips above when there is no room below.
  // A layout effect, not a callback ref: motion's ref wrapper only invokes the ref on mount.
  useLayoutEffect(() => {
    const el = panel.current, a = anchorRef.current
    if (!open || !el || !a || sheet) return   // a sheet sits on the bottom edge: nothing to anchor
    const r = a.getBoundingClientRect()
    let top = r.bottom + GAP, flipped = false
    const height = withTime ? TIME_HEIGHT : HEIGHT, width = withTime ? TIME_WIDTH : WIDTH
    if (top + height > window.innerHeight - EDGE) { top = Math.max(EDGE, r.top - GAP - height); flipped = true }
    const left = Math.min(Math.max(EDGE, r.left), window.innerWidth - width - EDGE)
    el.style.top = `${top}px`
    el.style.left = `${left}px`
    el.style.transformOrigin = flipped ? 'bottom left' : 'top left'
  }, [open, anchorKey, anchorRef, withTime, sheet])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (panel.current?.contains(t) || footRow.current?.contains(t) || anchorRef.current?.contains(t)) return
      if (t instanceof Element && t.closest('[data-om-menu]')) return   // the time row's option menus live in their own portal
      onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      /* (REG-286, a11y audit "anchored popovers are unreachable by keyboard"): the panel is portalled to the end
         of <body>, so tabbing out of it landed past the whole page. Close it and put focus back on the field —
         no preventDefault, so the browser's own Tab carries on from there. (Focus inside the time row's portalled
         option menu is not inside the panel: PortalMenu handles its own Tab.) */
      if (e.key === 'Tab') {
        if (panel.current?.contains(document.activeElement)) { focusAnchor(anchorRef.current); onClose() }
        return
      }
      if (e.key !== 'Escape') return
      if (document.querySelector('[data-om-menu]')) return   // an open time-row menu consumes Esc first
      e.preventDefault(); e.stopPropagation()
      if (panel.current?.contains(document.activeElement)) focusAnchor(anchorRef.current)   // keyboard users: focus goes back to the field
      onClose()
    }
    // The anchor scrolls with its container while the panel is fixed — close rather than float away (as PortalMenu does).
    const onScroll = (e: Event) => {
      const t = e.target
      if (t instanceof Node && panel.current?.contains(t)) return
      if (t instanceof Element && t.closest('[data-om-menu]')) return
      onClose()
    }
    const onResize = () => onClose()
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey, true)
    /* (REG-7211) a sheet sits on the screen's foot, anchored to nothing: a scroll (its own body's, the page's under the scrim) or a resize (the
       on-screen keys, the browser's bars) never floats it away — only the anchored card closes on them */
    if (!sheet) { window.addEventListener('resize', onResize); document.addEventListener('scroll', onScroll, true) }
    return () => { window.removeEventListener('pointerdown', onDown, true); window.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', onResize); document.removeEventListener('scroll', onScroll, true) }
  }, [open, onClose, anchorRef, sheet])

  /* (REG-286) Focus restore. Picking a day with Enter closed the picker with focus still on that day button, and
     the panel then unmounted — focus fell to <body> and the next Tab restarted from the top of the page. Its own
     effect, keyed on `open` alone: hosts pass an inline `onClose`, so a cleanup that depended on it would fire on
     every re-render and yank focus out of the grid mid-use. */
  useEffect(() => {
    if (!open) return
    const el = panel.current
    // The anchor is read at CLOSE time on purpose — the host may re-point `anchorRef` at another field while the
    // picker stays open (`anchorKey`), so the field focus goes back to is the one it is anchored to then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => { if (el?.contains(document.activeElement)) focusAnchor(anchorRef.current) }
  }, [open, anchorRef])

  // Time row: edits apply to the current value (or today at defaultHour when nothing is picked yet). (one clock) The day and the hour : minute are
  // the value's wall on the studio's clock; a pick is written back as that wall time in Singapore (12:00 AM = the date with no time, `stampOn`).
  const base = (): { day: Date; h: number; m: number } => {
    if (value) { const w = wallOf(value); return { day: day!, h: w.hour, m: w.minute } }
    if (defaultNow) { const n = wallOf(new Date()); return { day: today, h: n.hour, m: n.minute } }   // read at the press, never in render
    return { day: today, h: defaultHour, m: 0 }
  }
  const withDay = (d: Date) => { const b = base(); return stampOn(d, b.h, b.m) }
  const setHour12 = (h: string) => { const b = base(); onSelect(stampOn(b.day, (Number(h) % 12) + (b.h >= 12 ? 12 : 0), b.m)) }
  const setMinute = (m: string) => { const b = base(); onSelect(stampOn(b.day, b.h, Number(m))) }
  const setPeriod = (p: string) => { const b = base(); onSelect(stampOn(b.day, (b.h % 12) + (p === 'PM' ? 12 : 0), b.m)) }
  /** Today CTA (invented — REG-125): date-only picks today and lets the host close; with time it keeps the time and stays open. */
  const pickToday = () => {
    setView({ y: today.getFullYear(), m: today.getMonth() }); setMode('days')
    if (withTime) onSelect(withDay(today)); else onSelect(today)
  }
  const cur = value ? wallOf(value) : null
  const hour12 = cur ? String(cur.hour % 12 || 12) : ''
  const minute = cur ? String(cur.minute).padStart(2, '0') : ''
  const period = cur ? (cur.hour >= 12 ? 'PM' : 'AM') : ''
  const step = (n: number) => setView((v) => { const d = new Date(v.y, v.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const yearStart = view.y - 12

  // Arrow keys move focus across the day buttons (±1 / ±7); Enter / Space activate natively.
  const onDaysKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const delta = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' ? -7 : e.key === 'ArrowDown' ? 7 : 0
    if (!delta) return
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button'))
    const i = buttons.indexOf(e.target as HTMLButtonElement)
    if (i < 0) return
    e.preventDefault()
    const next = i + delta
    if (next < 0) { step(-1); return }
    if (next >= buttons.length) { step(1); return }
    buttons[next]?.focus()
  }

  const body = (
    <>
    <div className={styles.head}>
      <button type="button" className={styles.monthBtn} aria-expanded={mode === 'years'}
              aria-label={mode === 'years' ? 'Back to days' : 'Choose a year'} onClick={() => setMode((m) => (m === 'days' ? 'years' : 'days'))}>
        {MONTHS[view.m]} {view.y}
        <Icon name="arrow_drop_down" size={24} fill className={mode === 'years' ? styles.flip : undefined} />
      </button>
      <span className={styles.pager}>
        <Tooltip label="Today">
          <button type="button" className={styles.pageBtn} aria-label="Today" onClick={pickToday}>
            <Icon name="today" size={20} />
          </button>
        </Tooltip>
        <Tooltip label={mode === 'years' ? 'Earlier years' : 'Previous month'}>
          <button type="button" className={styles.pageBtn} aria-label={mode === 'years' ? 'Earlier years' : 'Previous month'}
                  onClick={() => (mode === 'years' ? setView((v) => ({ ...v, y: v.y - YEARS_PER_PAGE })) : step(-1))}>
            <Icon name="chevron_left" size={20} />
          </button>
        </Tooltip>
        <Tooltip label={mode === 'years' ? 'Later years' : 'Next month'}>
          <button type="button" className={styles.pageBtn} aria-label={mode === 'years' ? 'Later years' : 'Next month'}
                  onClick={() => (mode === 'years' ? setView((v) => ({ ...v, y: v.y + YEARS_PER_PAGE })) : step(1))}>
            <Icon name="chevron_right" size={20} />
          </button>
        </Tooltip>
      </span>
    </div>
    {mode === 'days' ? (
      <>
        <div className={styles.weekdays} aria-hidden>
          {WEEKDAYS.map((w, i) => <span key={i} className={styles.weekday}>{w}</span>)}
        </div>
        <div className={styles.grid} data-days onKeyDown={onDaysKey}>
          {gridFor(view.y, view.m).map(({ date, inMonth }) => (
            <button key={date.getTime()} type="button" className={styles.day} disabled={outside(date, min, max) || undefined}
                    data-muted={!inMonth || undefined} data-today={sameDay(today, date) || undefined} data-selected={sameDay(day, date) || undefined}
                    aria-pressed={sameDay(day, date) || undefined} aria-current={sameDay(today, date) ? 'date' : undefined}
                    aria-label={`${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`}
                    onClick={() => onSelect(withTime ? withDay(date) : date)}>
              <span>{date.getDate()}</span>{/* wrapped: the ::before fill would otherwise paint over a bare text node */}
            </button>
          ))}
        </div>
      </>
    ) : (
      <div className={styles.years} role="listbox" aria-label="Year">
        {Array.from({ length: YEARS_PER_PAGE }, (_, i) => yearStart + i).map((y) => (
          <button key={y} type="button" role="option" className={styles.year} aria-selected={y === view.y || undefined}
                  data-current={y === today.getFullYear() || undefined} data-selected={y === view.y || undefined}
                  onClick={() => { setView((v) => ({ ...v, y })); setMode('days') }}>
            {y}
          </button>
        ))}
      </div>
    )}
    {withTime && mode === 'days' && !sheet ? timeRow(false) : null}
    </>
  )
  /** The time row: hh : mm AM · Done. (REG-7211) In a phone's sheet it is the sheet's foot, pinned over the home indicator — the selects and Done
      stand 48 and Done is the sheet's one filled button (the house foot); the desk card keeps its row and its text Done. */
  function timeRow(foot: boolean) {
    const done = () => { focusAnchor(anchorRef.current); onClose() }
    return (
      <div ref={foot ? footRow : undefined} className={foot ? `${styles.timeRow} ${styles.timeFoot}` : styles.timeRow} role="group" aria-label="Time">
        <TimeSelect label="Hour" value={hour12} options={HOURS} placeholder="hh" onChange={setHour12} />
        <span className={styles.colon} aria-hidden>:</span>
        <TimeSelect label="Minute" value={minute} options={MINUTES} placeholder="mm" onChange={setMinute} />
        <TimeSelect label="AM or PM" value={period} options={PERIODS} placeholder="AM" onChange={setPeriod} />
        {foot ? <Button size="lg" className={styles.doneFoot} onPress={done} data-testid="date-picker-done">Done</Button>
          : <button type="button" className={styles.done} onClick={done}>Done</button>}
      </div>
    )
  }
  if (sheet) {
    return (
      /* (REG-7211) sideways: no head row above the grid (the month, its pager and the field's name stand beside it — `.sideLabel`); the scrim,
         Esc and a pick close it, as a bare menu sheet */
      <Sheet open={open} onClose={onClose} title={sideways ? undefined : label} label={label}
             footer={withTime && mode === 'days' && !sideways ? timeRow(true) : undefined}>
        <div ref={panel} id={PANEL_ID} className={styles.sheetPanel} data-time={withTime || undefined} data-sideways={sideways || undefined} data-ends-on-actions={sideways || undefined} role="group" aria-label={label}
             onPointerDown={(e) => e.preventDefault() /* keep the anchor field focused while picking */}>
          {sideways ? <span className={styles.sideLabel} aria-hidden>{label}</span> : null}
          {body}
          {/* sideways the time row stands in the side column, under the month — a foot under six 44 rows would not fit a 390-tall screen */}
          {sideways && withTime && mode === 'days' ? timeRow(true) : null}
        </div>
      </Sheet>
    )
  }
  return isClient ? createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div ref={panel} id={PANEL_ID} className={styles.panel} data-time={withTime || undefined} role="dialog" aria-label={label} tabIndex={-1}
                    variants={anchoredSurface} initial="initial" animate="animate" exit="exit"
                    onPointerDown={(e) => e.preventDefault() /* keep the anchor field focused while picking with the mouse */}>
          {body}
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  ) : null
}

/** Compact select for the time row — a bordered 32px trigger with the shared PortalMenu. */
function TimeSelect({ label, value, options, placeholder, onChange }: { label: string; value: string; options: readonly string[]; placeholder: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLButtonElement | null>(null)
  return (
    <>
      <button ref={ref} type="button" className={styles.timeSelect} aria-label={label} aria-expanded={open} aria-haspopup="listbox"
              data-empty={!value || undefined} onClick={() => setOpen((o) => !o)}
              onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(true) } }}>
        {value || placeholder}
        <Icon name="expand_more" size={16} className={open ? styles.flip : undefined} />
      </button>
      <PortalMenu open={open} anchor={ref} onClose={() => setOpen(false)} width={72}>
        {options.map((o) => (
          <button key={o} type="button" role="option" aria-selected={o === value} className={menuStyles.item} data-selected={o === value || undefined}
                  ref={o === value ? (el) => { const m = el?.parentElement; if (el && m) m.scrollTop = el.offsetTop - m.clientHeight / 2 + el.offsetHeight / 2 } : undefined}
                  onClick={() => { onChange(o); setOpen(false) }}>
            {o}
          </button>
        ))}
      </PortalMenu>
    </>
  )
}
