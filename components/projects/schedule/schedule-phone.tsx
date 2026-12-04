'use client'

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Icon } from '@/components/om/icon'
import { Button } from '@/components/ds'
import { PHONE_SIDEWAYS } from '@/lib/breakpoint'
import { useFlagPref } from '@/lib/prefs'
import { STATUS_ICON, STATUS_LABEL, colorOf, dayMonth, isLate, marksDone, mondayOf, payMarkWord, paymentDay, rangeLabel, rowLine, type ClientLayer, type Milestone, type PaymentOption } from '@/lib/projects/schedule-model'
import styles from './schedule.module.css'


/** (held calls 2026-10-24, W3-04 — his "fix all of it") The widths that read the schedule as these rows, not the timeline: a phone, and a
 *  tablet held upright — there the frozen name (360) and actions (140) left the timeline a 70px window of a 570 frame, and a narrower name
 *  column cut every milestone's name (tried at 240 · 280 · 300). Contracts' Q-01: held upright, a tablet follows the phone.
 *  (Projects on the move 2026-11-02, P-13 — Urban Home's row 627) …and a phone held sideways (`PHONE_SIDEWAYS`): the timeline left it a 146px
 *  window with two rows in view (PM-18); it reads the same rows, wider. A tablet held sideways opens on the rows too, with the timeline one press
 *  away (`SCHEDULE_SWITCH`, project-schedule.tsx). */
export const SCHEDULE_ROWS = `(max-width: 767px), (min-width: 768px) and (max-width: 1024px) and (orientation: portrait), ${PHONE_SIDEWAYS}`
/** (P-13) A tablet held sideways — taller than a phone held sideways (`PHONE_SIDEWAYS` stops at 500): the rows by default, a **Rows · Timeline**
 *  switch in the toolbar's start, the pick remembered per browser (`VIEW_KEY`). The desk (≥1025) keeps the timeline alone. */
export const SCHEDULE_SWITCH = '(min-width: 768px) and (max-width: 1024px) and (orientation: landscape) and (min-height: 501px)'
/** (the pending calls build 2026-11-03, card c10 — W3-04 kept) A tablet held upright: the rows stay its default, and the schedule's ⋮ leads with
 *  "Show as timeline" — the timeline a tablet held sideways shows (names on the left, the weeks scrolling sideways, Weeks · Months and Today);
 *  on the timeline the same row reads "Show as rows". The pick is the sideways switch's own (`VIEW_KEY`), so the tablet keeps one choice. */
export const SCHEDULE_UPRIGHT = '(min-width: 768px) and (max-width: 1024px) and (orientation: portrait)'
/** (P-13) The tablet's pick, per browser — '1' = Timeline, else the rows. Reset prototype to base clears it with every `om.*` key. */
export const VIEW_KEY = 'om.schedule.view'
/** (the pending calls build 2026-11-03, card p1-d7) Whether the timeline shows its critical path (the toolbar's chip), per browser. */
export const CRITICAL_KEY = 'om.schedule.critical'
/** (P-12 (4)) Whether the done milestones' fold is open, per browser. */
export const DONE_OPEN_KEY = 'om.schedule.doneOpen'

/** The track's place in the card: from the names' start (16 + the 24 glyph + 12) to the card's right padding (16). */
const TRACK_L = 52, TRACK_R = 16
/** The room a ruler's words need: a month ("Sep") and a week's day ("26 Oct"); a week's day shows only when every week has this much. */
const MONTH_PX = 44, WEEK_LABEL_PX = 56, FLAG_PX = 52
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const utc = (n: number) => new Date(n * 86_400_000)
const firstOfMonth = (n: number) => { const u = utc(n); return Math.round(Date.UTC(u.getUTCFullYear(), u.getUTCMonth(), 1) / 86_400_000) }
const nextMonth = (n: number) => { const u = utc(n); return Math.round(Date.UTC(u.getUTCFullYear(), u.getUTCMonth() + 1, 1) / 86_400_000) }

/** The days the rows are drawn across: the first start to the last end — today brought in when it falls within two weeks of either end (a job
 *  long finished, or months away, keeps its own span instead of a sliver). */
export function scheduleSpan(list: Pick<Milestone, 'start' | 'end'>[], today: number): { lo: number; hi: number; n: number; today: boolean } {
  let lo = Math.min(...list.map((m) => m.start)), hi = Math.max(...list.map((m) => m.end))
  const near = today >= lo - 14 && today <= hi + 14
  if (near) { lo = Math.min(lo, today); hi = Math.max(hi, today) }
  return { lo, hi, n: Math.max(1, hi - lo + 1), today: near }
}

/**
 * (Projects round 2 · Phone.dc.html) The schedule on a phone: the same rows, each with its bar drawn to scale across the whole job; a row opens
 * its milestone (the panel rises as a sheet). No dragging on a phone — the dates move in the panel.
 * (held calls 2026-10-24, W3-04) A tablet held upright reads these rows too (`SCHEDULE_ROWS`); its milestone opens in the panel's drawer.
 * (Projects on the move 2026-11-02, P-12 — Urban Home's rows 627 · P-1: "simplify the Gantt for the phone") **Rows on one scale:**
 * - every row is two lines and a bar — the glyph, the name (16), the line (14, wrapping, never cut), › — and the bar on its own line under
 *   them, across the row's whole content width, the same track on every row (it was narrower on a row carrying Mark done: today's line 86px
 *   apart on one day — PM-14); bars 8 tall, the payment's diamond on its milestone's track (the calm project 2026-11-21, P3 took the diamond and its words off; the
 *   studio knobs 2026-11-27, call 14: back as the standard, off for a studio whose `projects.schedule_payment_marks` is `hidden`);
 * - a **ruler** pinned at the card's top under the tab strip: the months in words, the weeks as ticks (with their day once every week has the
 *   room — a tablet held sideways), and **Today** over today's line, which is drawn once through the whole card, not a tick per row (PM-15);
 * - **Mark done** is the row's text verb on the name's line (the house Row grammar, REG-3065 — it was five outlined boxes, PM-16); "Done
 *   asked" stays words; (round 15 2026-11-27, call 8) on a running milestone only, where the desk ticks (`marksDone`);
 * - the done milestones **fold** into one row at the top, "Done · n" with their dates, opened in place and remembered per browser; late,
 *   running and next stay open.
 */
export function SchedulePhone({ list, today, was, waitingWho, client, onOpen, moreTo, onDone, crewLine, held = false, payments = null }: {
  /** (the studio knobs 2026-11-27, call 14 — `projects.schedule_payment_marks`) the payment stages for the rows' marks — "· 30% due 27 Sep" after a
      row's line and the diamond on its bar's track, as at the 17 Nov handoff (the standard); null draws none (the knob's `hidden`, REG-5682) */
  payments?: PaymentOption[] | null
  /** (the project page 2026-11-24, P14) the project is on hold — nothing counts as overdue */
  held?: boolean
  /** (S45B · H-UHD-2) a milestone's crew words for its line, or its gap */
  crewLine?: (milestoneId: string) => { text: string; warn: boolean } | null
  list: Milestone[]
  /** (r4b) Layer 6 — what the client has of a milestone, for its line. */
  client?: (m: Milestone) => ClientLayer | null
  today: number
  was: Map<string, { start: number; end: number }>
  waitingWho: (m: Milestone) => string | null
  onOpen: (m: Milestone) => void
  /** (gaps build, package C — 5) the last day more time is asked for, for its line */
  moreTo?: (m: Milestone) => number | null
  /** (simplify S-25 (4)) Done on a row — the Mark done sheet; absent for whoever may not change the schedule. (round 15 2026-11-27, call 8) on the
      rows the desk ticks: a running milestone (in progress or blocked) while the project runs (`marksDone`) */
  onDone?: (m: Milestone) => void
}) {
  const span = scheduleSpan(list, today)
  const { lo, n } = span
  const frac = (d: number) => Math.max(0, Math.min(1, (d - lo) / n))
  const pct = (d: number) => `${frac(d) * 100}%`

  /* (P-12 (4)) the done ones fold while anything is still to do; a schedule all done shows them all */
  const done = list.filter((m) => m.status === 'done')
  const folds = done.length > 0 && done.length < list.length
  const [doneOpen, setDoneOpen] = useFlagPref(DONE_OPEN_KEY, false)
  const shown = folds ? (doneOpen ? [...done, ...list.filter((m) => m.status !== 'done')] : list.filter((m) => m.status !== 'done')) : list
  const doneLo = done.length ? Math.min(...done.map((m) => m.start)) : 0
  const doneHi = done.length ? Math.max(...done.map((m) => m.end)) : 0

  const payBy = new Map((payments ?? []).map((p) => [p.ref, p]))   // (the studio knobs 2026-11-27, call 14)
  const vars = { '--track-l': `${TRACK_L}px`, '--track-r': `${TRACK_R}px`, ...(span.today ? { '--today': frac(today) } : {}) } as CSSProperties

  const row = (m: Milestone) => {
    const late = !held && isLate(m, today)
    const line = rowLine(m, today, { was: was.get(m.id) ?? null, waitingWho: waitingWho(m), client: client?.(m), moreTo: moreTo?.(m) ?? null, crew: crewLine?.(m.id) ?? null, held })
    const col = colorOf(m.color)   // (gaps build, package C — 12)
    /* (the consistency round 2026-11-25, A1-39) on hold the row's panel keeps its Status — no Mark done on a paused row. (round 15 2026-11-27 — Vicky:
       "go ahead with as you recommend", call 8; reverses simplify S-25 (4) and the restore's R-128) the row offers Mark done exactly where the desk
       shows its tick (schedule-timeline.tsx): a running milestone — one not started keeps its ›, its panel's Status → Done opening the same sheet */
    const verb = !!onDone && marksDone(m, held)
    const pay = m.paymentRef ? payBy.get(m.paymentRef) : undefined
    return (
      <div key={m.id} className={styles.phoneItem} data-moved={was.has(m.id) || undefined} data-verb={verb || undefined} data-testid="phone-milestone" data-status={m.status}>
        <button type="button" className={styles.phoneRow} onClick={() => onOpen(m)} data-kb-row data-kb-id={m.id} data-kb-open data-moved={was.has(m.id) || undefined}>
          <span className={styles.glyph} data-s={m.status} data-late={late || undefined}><Icon name={late ? 'warning' : STATUS_ICON[m.status]} size={24} weight={300} fill={m.status === 'done'} /><span className="visually-hidden">{late ? 'Overdue' : STATUS_LABEL[m.status]}</span></span>
          <span className={styles.name}>{m.title}</span>
          <Icon name="keyboard_arrow_right" size={20} className={styles.chev} />
          <span className={styles.line} data-alert={line.alert || undefined} data-warn={line.warn || undefined}>{line.text}{was.has(m.id) ? <span data-testid="phone-not-shared">{' · Not shared'}</span> : null}{pay && !line.alert ? <span data-testid="phone-pay-words">{` · ${payMarkWord(pay)} due ${dayMonth(paymentDay(m))}`}</span> : null}</span>
          <span className={styles.mini} aria-hidden data-testid="phone-track">
            {span.today ? <span className={styles.miniToday} style={{ left: pct(today) }} data-testid="schedule-today-line" /> : null}
            <span className={styles.miniBar} data-s={m.status} data-color={col?.key} data-testid="phone-bar"
                  style={{ left: pct(m.start), width: `${Math.max(1, ((m.end - m.start + 1) / n) * 100)}%`, ...(col ? { '--bar-c': col.hex } : {}) } as CSSProperties} />
            {/* (the studio knobs 2026-11-27, call 14) the payment's diamond, the timeline's own, on its milestone's track */}
            {pay ? <span className={styles.miniPay} style={{ left: pct(paymentDay(m) + 0.5) }} data-testid="phone-payment" /> : null}
          </span>
        </button>
        {/* (simplify S-25 (4)) a phone row marks its milestone done in two presses — Mark done, then the sheet's Mark done; a Done waiting for
            approval says so instead. (the restore 2026-10-31, R-128) on every milestone not done yet — (round 15 2026-11-27, call 8) on a running
            milestone only, as the desk's tick. (Projects on the move 2026-11-02, P-12 (3)) the row's text verb on the name's line — the house Row
            grammar (REG-3065), not an outlined box */}
        {verb && onDone ? (m.doneAsked
          ? <span className={styles.phoneDone} data-testid="phone-done-asked">Done asked</span>
          : <span className={styles.phoneDone}><Button variant="primary" appearance="text" onPress={() => onDone(m)} aria-label={`Mark ${m.title} done`} data-testid="phone-done">Mark as done</Button></span>) : null}
      </div>
    )
  }

  return (
    <section className={styles.phoneList} aria-label="Milestones" data-kb-list="milestone" data-testid="schedule-phone" style={vars} data-ruled="">
      {/* (P-12 (2)) the ruler, pinned under the tab strip while the rows scroll under it */}
      <PhoneRuler span={span} today={today} />
      {/* (Round 19, PRJ-19 · M6) today's line lives in each row's bar lane, behind the bars (`miniToday`) — it was drawn once through the whole card, over the rows' words */}
      {folds ? (
        <div className={styles.phoneItem} data-fold="">
          <button type="button" className={styles.phoneRow} aria-expanded={doneOpen} onClick={() => setDoneOpen(!doneOpen)} data-testid="phone-done-fold">
            <span className={styles.glyph} data-s="done"><Icon name="check_circle" size={24} weight={300} fill /></span>
            <span className={styles.name}>{`Done · ${done.length}`}</span>
            <Icon name={doneOpen ? 'keyboard_arrow_up' : 'keyboard_arrow_down'} size={20} className={styles.chev} />
            <span className={styles.line}>{rangeLabel(doneLo, doneHi)}</span>
            <span className={styles.mini} aria-hidden data-testid="phone-track">
            {span.today ? <span className={styles.miniToday} style={{ left: pct(today) }} data-testid="schedule-today-line" /> : null}
              <span className={styles.miniBar} data-s="done" style={{ left: pct(doneLo), width: `${Math.max(1, ((doneHi - doneLo + 1) / n) * 100)}%` }} />
            </span>
          </button>
        </div>
      ) : null}
      {shown.map(row)}
    </section>
  )
}

/**
 * (P-12 (2) — lifted out of SchedulePhone on round 6 2026-11-22, as it was, for Projects › Timeline's rows) The rows' ruler: the months in words (a
 * word never crowds the one before it), the Mondays as ticks, a week's day where every week has room, Today over today's line. `span` = the days
 * the rows are drawn across (`scheduleSpan`); `className` places it (the Schedule pins it under the tab strip).
 */
export function PhoneRuler({ span, today, className }: { span: { lo: number; hi: number; n: number; today: boolean }; today: number; className?: string }) {
  const { lo, hi, n } = span
  const frac = (d: number) => Math.max(0, Math.min(1, (d - lo) / n))
  const pct = (d: number) => `${frac(d) * 100}%`
  /* the ruler's words need the track's width in px — measured, never guessed */
  const laneRef = useRef<HTMLDivElement>(null)
  const [laneW, setLaneW] = useState(0)
  useLayoutEffect(() => {
    const el = laneRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setLaneW((w) => (w === el.clientWidth ? w : el.clientWidth)))
    ro.observe(el)
    setLaneW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  const xOf = (d: number) => frac(d) * laneW
  const todayX = span.today ? xOf(today) : null
  const months: { at: number; label: string }[] = []
  for (let d = firstOfMonth(lo); d <= hi; d = nextMonth(d)) {
    const at = Math.max(d, lo)
    const x = xOf(at)
    const last = months[months.length - 1]
    if (last && x - xOf(last.at) < MONTH_PX) { if (d > lo) months[months.length - 1] = { at, label: MON[utc(d).getUTCMonth()]! }; continue }   // the month that starts here wins over the sliver before it
    if (laneW && x > laneW - MONTH_PX / 2) continue
    months.push({ at, label: MON[utc(d).getUTCMonth()]! })
  }
  const weeks: number[] = []
  for (let d = mondayOf(lo) + (mondayOf(lo) < lo ? 7 : 0); d <= hi; d += 7) weeks.push(d)
  const weekLabels = laneW > 0 && (7 / n) * laneW >= WEEK_LABEL_PX
  return (
    <div className={className ? `${styles.ruler} ${className}` : styles.ruler} aria-hidden data-testid="schedule-ruler">
      <div ref={laneRef} className={styles.rulerLane}>
        {/* (the Projects polish 2026-11-26) a month that starts inside the span draws its first day's edge, as the desk's ruler does — "Oct" stood over
            "28 Sep" and read as that week's month */}
        <div className={styles.rulerMonths}>{laneW ? months.map((mo) => <span key={mo.at} className={styles.rulerMonth} data-starts={mo.at > lo ? '' : undefined} style={{ left: pct(mo.at) }}>{mo.label}</span>) : null}</div>
        <div className={styles.rulerWeeks}>
          {weeks.map((w) => {
            /* a week's day starts at its tick and runs right: it steps back where it would run under the Today flag */
            const near = todayX !== null && xOf(w) > todayX - FLAG_PX / 2 - WEEK_LABEL_PX && xOf(w) < todayX + FLAG_PX / 2
            return <span key={w} className={styles.rulerWeek} style={{ left: pct(w) }} data-labelled={weekLabels && !near ? '' : undefined}>{weekLabels && !near ? dayMonth(w) : null}</span>
          })}
          {todayX !== null ? <span className={styles.rulerToday} style={{ left: pct(today) }} data-edge={todayX < FLAG_PX / 2 ? 'start' : laneW - todayX < FLAG_PX / 2 ? 'end' : undefined} data-testid="schedule-today-flag">Today</span> : null}
        </div>
      </div>
    </div>
  )
}
