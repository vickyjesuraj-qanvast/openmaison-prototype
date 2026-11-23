'use client'

import { DAY_MS, dayMonth, mondayOf } from '@/lib/projects/schedule-model'
import styles from './schedule.module.css'

/**
 * (round 6 2026-11-22 — U-37) The Schedule timeline's ruler, as one piece: the months over the weeks, today's mark — what a project's Schedule
 * draws over its milestones (schedule-timeline.tsx) and what Projects › Timeline draws over every project (components/projects/timeline/*). Lifted
 * out of the Schedule as it was, so the two never draw two rulers.
 */
export type Zoom = 'weeks' | 'months'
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
export const DAY_PX: Record<Zoom, number> = { weeks: 7, months: 2 }
/** (B-56) The room a head label needs (px): a week's "28 Sep", a month's "Sep 2026". */
const WEEK_LABEL_PX = 40, MONTH_LABEL_PX = 64

/** The days drawn from `lo` to `hi` (the caller's margins in), whole weeks — or whole quarters in Months — and the marks on them. */
export function scaleOf(lo: number, hi: number, zoom: Zoom): Scale {
  const f = zoom === 'weeks' ? mondayOf(lo) : firstOfQuarter(lo)
  const t = zoom === 'weeks' ? mondayOf(hi) + 6 : nextQuarter(hi) - 1
  const ms: Mark[] = []
  for (let d = firstOfMonth(f); d <= t; d = nextMonth(d)) { const u = utc(d); ms.push({ at: Math.max(d, f), label: u.getUTCMonth() === 0 || ms.length === 0 ? `${MON[u.getUTCMonth()]} ${u.getUTCFullYear()}` : MON[u.getUTCMonth()]! }) }
  const ws: Mark[] = []
  if (zoom === 'weeks') for (let d = f; d <= t; d += 7) ws.push({ at: d, label: dayMonth(d) })
  return { from: f, n: t - f + 1, months: ms, weeks: ws }
}

/** The marks that have room on a track `trackW` px wide: a month label is dropped when the next one starts too close (a range that opens late
    in a month: "Sep 2026 Oct"); week labels thin out when the weeks are narrow, and never run past the track's end. */
export function marksShown(s: Scale, trackW: number, zoom: Zoom): { months: Mark[]; weeks: Mark[] } {
  const pxDay = trackW ? trackW / s.n : DAY_PX[zoom]
  const months = s.months.filter((mo, i) => { const nx = s.months[i + 1]; return !nx || (nx.at - mo.at) * pxDay >= MONTH_LABEL_PX })
  const every = pxDay * 7 >= WEEK_LABEL_PX ? 1 : pxDay * 14 >= WEEK_LABEL_PX ? 2 : 4
  const weeks = s.weeks.filter((w, i) => i % every === 0 && (w.at - s.from) * pxDay + WEEK_LABEL_PX <= (trackW || Infinity))
  return { months, weeks }
}

/** The head's ruler cell: the months over the weeks, today's mark at the foot. `data-scale` is what the track's width is measured on. */
export function ScheduleScale({ from, n, months, weeks, today }: { from: number; n: number; months: Mark[]; weeks: Mark[]; today: number }) {
  const pct = (d: number) => `${((d - from) / n) * 100}%`
  const todayLeft = `calc(${pct(today)} + ${(0.5 / n) * 100}%)`
  return (
    <div className={styles.scale} role="columnheader" aria-label="Dates" data-scale="">
      <div className={styles.months} aria-hidden>{months.map((mo) => <span key={mo.at} className={styles.month} style={{ left: pct(mo.at) }}>{mo.label}</span>)}</div>
      <div className={styles.weeks} aria-hidden>
        {weeks.map((w) => {
          /* (B-56) a label whose first days today's line crosses starts just after the line */
          const crossed = today >= w.at && today < w.at + 5
          return <span key={w.at} className={styles.week} data-after-today={crossed || undefined} style={{ left: crossed ? `calc(${todayLeft} + 2px)` : pct(w.at) }}>{w.label}</span>
        })}
        <span className={styles.today} style={{ left: todayLeft }} />
      </div>
    </div>
  )
}
