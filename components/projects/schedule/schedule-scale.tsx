'use client'

import { DAY_MS, dayMonth, mondayOf } from '@/lib/projects/schedule-model'
import styles from './schedule.module.css'

/**
 * (round 6 2026-11-22 — U-37) The Schedule timeline's ruler, as one piece: the months over the weeks, today's mark — what a project's Schedule
 * draws over its milestones (schedule-timeline.tsx) and what Projects › Timeline draws over every project (components/projects/timeline/*). Lifted
 * out of the Schedule as it was, so the two never draw two rulers.
 */
/** (Vicky 2026-11-25 — "in Google Calendar it has Day, Week, Month") the scale: Day adds a column a day, its date under the months */
export type Zoom = 'days' | 'weeks' | 'months'
export type Mark = { at: number; label: string }
export type Scale = { from: number; n: number; months: Mark[]; weeks: Mark[] }

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const utc = (n: number) => new Date(n * DAY_MS)
const firstOfMonth = (n: number) => { const u = utc(n); return Math.round(Date.UTC(u.getUTCFullYear(), u.getUTCMonth(), 1) / DAY_MS) }
const nextMonth = (n: number) => { const u = utc(n); return Math.round(Date.UTC(u.getUTCFullYear(), u.getUTCMonth() + 1, 1) / DAY_MS) }
/** (B-30) Months zooms out to whole quarters: the first of the quarter, and the first of the next quarter. */
const firstOfQuarter = (n: number) => { const u = utc(n); return Math.round(Date.UTC(u.getUTCFullYear(), u.getUTCMonth() - (u.getUTCMonth() % 3), 1) / DAY_MS) }
const nextQuarter = (n: number) => { const u = utc(firstOfQuarter(n)); return Math.round(Date.UTC(u.getUTCFullYear(), u.getUTCMonth() + 3, 1) / DAY_MS) }
/** The day width each scale keeps at least (px): a whole-home job (~15 weeks) fits a 1440 screen in Weeks, as the canvas draws it; Months
    shows its quarters in less room. */
export const DAY_PX: Record<Zoom, number> = { days: 32, weeks: 7, months: 2 }
/** The days one mark of the lower row stands for: a day in Day, a week in Week (Month draws no lower row). */
export const TICK_DAYS: Record<Zoom, number> = { days: 1, weeks: 7, months: 7 }
/** (B-56) The room a head label needs (px): a week's "28 Sep", a month's "Sep 2026". */
const WEEK_LABEL_PX = 40, MONTH_LABEL_PX = 64, DAY_LABEL_PX = 22

/** The days drawn from `lo` to `hi` (the caller's margins in), whole weeks — or whole quarters in Months — and the marks on them. */
/** (the Projects polish 2026-11-26, R1) `today` — the studio's day number — keeps this year's year off the ruler: the first month says its year
    only when it isn't this year's ("Sep 2026" stood over a job running this year), a January always does ("Jan 2027"). */
export function scaleOf(lo: number, hi: number, zoom: Zoom, today?: number): Scale {
  const f = zoom === 'months' ? firstOfQuarter(lo) : mondayOf(lo)   // Day and Week start on a Monday, so the weekend shading lines up
  const t = zoom === 'months' ? nextQuarter(hi) - 1 : mondayOf(hi) + 6
  const ms: Mark[] = []
  const thisYear = today === undefined ? null : utc(today).getUTCFullYear()
  for (let d = firstOfMonth(f); d <= t; d = nextMonth(d)) { const u = utc(d); ms.push({ at: Math.max(d, f), label: u.getUTCMonth() === 0 || (ms.length === 0 && u.getUTCFullYear() !== thisYear) ? `${MON[u.getUTCMonth()]} ${u.getUTCFullYear()}` : MON[u.getUTCMonth()]! }) }
  const ws: Mark[] = []
  if (zoom === 'weeks') for (let d = f; d <= t; d += 7) ws.push({ at: d, label: dayMonth(d) })
  if (zoom === 'days') for (let d = f; d <= t; d += 1) ws.push({ at: d, label: String(utc(d).getUTCDate()) })   // the day's date under its month
  return { from: f, n: t - f + 1, months: ms, weeks: ws }
}

/** The marks that have room on a track `trackW` px wide: a month label is dropped when the next one starts too close (a range that opens late
    in a month: "Sep 2026 Oct"); week labels thin out when the weeks are narrow, and never run past the track's end. */
export function marksShown(s: Scale, trackW: number, zoom: Zoom): { months: Mark[]; weeks: Mark[] } {
  const pxDay = trackW ? trackW / s.n : DAY_PX[zoom]
  const months = s.months.filter((mo, i) => { const nx = s.months[i + 1]; return !nx || (nx.at - mo.at) * pxDay >= MONTH_LABEL_PX })
  const tick = TICK_DAYS[zoom], need = zoom === 'days' ? DAY_LABEL_PX : WEEK_LABEL_PX
  const every = pxDay * tick >= need ? 1 : pxDay * tick * 2 >= need ? 2 : 4
  const weeks = s.weeks.filter((w, i) => i % every === 0 && (w.at - s.from) * pxDay + need <= (trackW || Infinity))
  return { months, weeks }
}

/** The head's ruler cell: the months over the weeks, today's mark at the foot. `data-scale` is what the track's width is measured on.
    (the consistency round 2026-11-25, A1-35) labels never collide: a week label today's line would cross is left out (it used to slide right of
    the line, onto the next week's label — "23 Nov30 Nov"), and with `hideBefore` (the first day the scroller shows past its frozen column) a
    label the frozen column half covers is left out too, never a sliver at the edge. */
export function ScheduleScale({ from, n, months, weeks, today, hideBefore = null, tick = 7, pxDay = 0 }: { from: number; n: number; months: Mark[]; weeks: Mark[]; today: number; hideBefore?: number | null; /** the days a lower mark stands for (Day: 1) */ tick?: number; /** the track's px a day (measured) — lets the month the scroller opens inside keep its name at the frozen edge */ pxDay?: number }) {
  const pct = (d: number) => `${((d - from) / n) * 100}%`
  const todayLeft = `calc(${pct(today)} + ${(0.5 / n) * 100}%)`
  const cut = (at: number) => hideBefore !== null && at < hideBefore && at > hideBefore - tick
  /* (the Projects polish 2026-11-26) the month the scroller shows from keeps its name at the frozen column's edge — scrolled to 9 Nov, "Nov"
     stood nowhere and the weeks under it read as no month's; a label whose start is behind the column steps out (never a sliver), and the pinned
     name steps aside when the next month's own label is about to arrive */
  const scrolled = hideBefore !== null && hideBefore > from
  const holder = scrolled ? [...months].reverse().find((mo) => mo.at <= hideBefore!) ?? null : null
  const next = holder ? months.find((mo) => mo.at > holder.at) ?? null : null
  const pin = holder && holder.at < hideBefore! && (!next || !pxDay || (next.at - hideBefore!) * pxDay >= MONTH_LABEL_PX) ? holder : null
  return (
    <div className={styles.scale} role="columnheader" aria-label="Dates" data-scale="">
      <div className={styles.months} aria-hidden>
        {months.map((mo) => (scrolled && mo.at < hideBefore! ? null : <span key={mo.at} className={styles.month} data-starts={mo.at > from ? '' : undefined} style={{ left: pct(mo.at) }} data-testid="scale-month">{mo.label}</span>))}
        {pin ? <span key="pin" className={styles.month} data-pinned="" style={{ left: pct(hideBefore!) }} data-testid="scale-month">{pin.label}</span> : null}
      </div>
      <div className={styles.weeks} aria-hidden>
        {weeks.map((w) => {
          const crossed = tick > 1 && today >= w.at && today < w.at + 5   // a day's own date stays: today's line passes behind it
          if (crossed || cut(w.at)) return null
          return <span key={w.at} className={styles.week} data-testid="scale-week" style={{ left: pct(w.at) }}>{w.label}</span>
        })}
        <span className={styles.today} style={{ left: todayLeft }} />
      </div>
    </div>
  )
}
