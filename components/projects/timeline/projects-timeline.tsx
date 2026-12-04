'use client'

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import NextLink from 'next/link'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import { SideScrollbar } from '@/components/om/side-scrollbar'
import { useHere } from '@/components/om/use-here'
import { useMediaQuery } from '@/lib/breakpoint'
import { withFrom } from '@/lib/nav'
import { setCountPref, setFlagPref } from '@/lib/prefs'
import { TIMELINE_SHAPE_CLASH, TIMELINE_SHAPE_CLASH_H, TIMELINE_SHAPE_LANES, TIMELINE_SHAPE_ROWS, shapeCode } from './keys'
import { STATUS_ICON, STATUS_LABEL, rangeLabel } from '@/lib/projects/schedule-model'   // (Vicky's pending calls 2026-11-25, R10-12) the Schedule's glyphs, one map
import { BAR_STATE_LABEL, LEGEND_STATES, barWords, timelineOf, todayWords, type Timeline, type TimelineCrew, type TimelineMilestone, type TimelineProject } from '@/lib/projects/timeline-model'
import { DAY_PX, ScheduleScale, marksShown, scaleOf } from '../schedule/schedule-scale'
import { PhoneRuler, SCHEDULE_ROWS, scheduleSpan } from '../schedule/schedule-phone'
import sch from '../schedule/schedule.module.css'
import styles from './timeline.module.css'


/**
 * (round 6 2026-11-22 — Urban Home's U-35 · U-37, the Analysis tab's screen 7 "Every project on one timeline"; Vicky: "go with your
 * recommendations") Projects › Timeline (`/projects?view=timeline`) — every project the listing shows (its scope, Filters and search, in its
 * order) on one time scale. Read only: a bar opens its project's Schedule on that milestone, a name opens the project, each with the way back.
 *
 * - **A desk and a tablet held sideways**: the Schedule's timeline frame — the project column frozen at the left, the ruler (months over weeks,
 *   the shared `ScheduleScale`), a track per project with its milestones in lanes, the bar's look the Schedule's, a contractor's name in the bar,
 *   the red outline for late or a clash, today's line; it opens scrolled so today is in view; the house sideways bar; the legend at the foot.
 * - **A phone, an upright tablet, a phone held sideways** (`SCHEDULE_ROWS`, the Schedule's own): the Schedule's rows on one scale — one ruler for
 *   every project, pinned; each project's head, then its milestones as rows, the done ones folded.
 * - **The clash line** above either: where and when a contractor is on more sites at once than it runs (the contractors model's one rule), and —
 *   for whoever sees the Workload view's Contractors — Open Contractors.
 */
export function ProjectsTimeline({ projects, milestones, crew, today, onOpenContractors }: {
  projects: TimelineProject[]
  milestones: Record<string, TimelineMilestone[] | undefined>
  /** the contractors' records (who sees contractors only) — null: no names on the bars, no clash line */
  crew: TimelineCrew | null
  /** today's day number (the listing's `now`) */
  today: number
  /** Workload › Contractors, for whoever sees it — absent: no door */
  onOpenContractors?: () => void
}) {
  const tl = useMemo(() => timelineOf(projects, milestones, crew, today), [projects, milestones, crew, today])
  const asRows = useMediaQuery(SCHEDULE_ROWS)
  /* the loader's next time draws what this drew — the clash line and its height, the rows, each row's lanes and lines (REG-817) — measured after
     each paint, written when the view is left (or the page hidden): never during its own first reveal, so its loader and its reveal stay one */
  const clashRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const shape = useRef<{ clash: boolean; clashH: number; rows: number; code: number } | null>(null)
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || asRows) return
    /* a project cell's lines: the name's at 20 a line, its line's at 16 */
    const lines = [...root.querySelectorAll<HTMLElement>('[data-testid="timeline-row"] [data-testid="timeline-project"]')]
      .map((a) => ({ name: Math.round((a.children[0]?.getBoundingClientRect().height ?? 20) / 20), line: Math.round((a.children[1]?.getBoundingClientRect().height ?? 16) / 16) }))
    shape.current = { clash: !!tl.line, clashH: clashRef.current ? Math.round(clashRef.current.getBoundingClientRect().height) : 0, rows: tl.rows.length,
      code: shapeCode(tl.rows.map((r, i) => ({ lanes: r.bars.length ? r.lanes : 0, name: lines[i]?.name ?? 1, line: lines[i]?.line ?? 1 }))) }
  })
  useEffect(() => {
    const keep = () => { const s = shape.current; if (!s) return; setFlagPref(TIMELINE_SHAPE_CLASH, s.clash); setCountPref(TIMELINE_SHAPE_ROWS, s.rows); setCountPref(TIMELINE_SHAPE_LANES, s.code); if (s.clashH) setCountPref(TIMELINE_SHAPE_CLASH_H, s.clashH) }
    window.addEventListener('pagehide', keep)
    return () => { window.removeEventListener('pagehide', keep); keep() }
  }, [])
  const here = useHere('/projects')
  return (
    <div ref={rootRef} className={styles.view} data-testid="projects-timeline" data-model={asRows ? 'rows' : 'timeline'}>
      {tl.line ? (
        <div ref={clashRef} className={styles.clash} role="status" data-testid="timeline-clashes" data-count={tl.clashes.length}>
          <span className={styles.clashIcon}><Icon name="warning" size={20} weight={300} /></span>
          <span className={styles.clashText}><span className={styles.clashLead}>{tl.line.lead}</span> {tl.line.text}</span>
          {onOpenContractors ? <button type="button" className={styles.contractorsLink} onClick={onOpenContractors} data-testid="timeline-open-contractors">Open Contractors</button> : null}
        </div>
      ) : null}
      {asRows ? <TimelineRows tl={tl} here={here} /> : <TimelineGrid tl={tl} here={here} />}
      {asRows ? null : <Legend today={today} />}
    </div>
  )
}

/** The desk's and a sideways tablet's timeline. */
function TimelineGrid({ tl, here }: { tl: Timeline; here: string }) {
  /* the Schedule's margins: three days before the first start, ten after the last end — whole weeks */
  const scale = useMemo(() => scaleOf(tl.lo - 3, tl.hi + 10, 'weeks', tl.today), [tl.lo, tl.hi, tl.today])   // (the Projects polish 2026-11-26) no year on this year's first month
  const { from, n } = scale
  const pct = (d: number) => `${((d - from) / n) * 100}%`
  const width = (a: number, b: number) => `${((b - a + 1) / n) * 100}%`
  const todayLeft = `calc(${pct(tl.today)} + ${(0.5 / n) * 100}%)`

  /* the track's width, for the ruler's labels — measured, never guessed */
  const scroller = useRef<HTMLDivElement>(null)
  const [trackW, setTrackW] = useState(0)
  /* …and the bars' words in their own font, so a bar says what fits in it — never a stub */
  const [font, setFont] = useState('')
  useEffect(() => {
    const el = scroller.current?.querySelector<HTMLElement>('[data-scale]')
    if (!el) return
    const ro = new ResizeObserver(() => {
      setTrackW(el.getBoundingClientRect().width)
      const label = scroller.current?.querySelector<HTMLElement>('[data-testid="timeline-bar-label"]')
      if (label) setFont(getComputedStyle(label).font)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const widthOf = useMemo(() => {
    const ctx = font && typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null
    if (!ctx) return undefined
    ctx.font = font
    return (t: string) => ctx.measureText(t).width
  }, [font])
  const shown = marksShown(scale, trackW, 'weeks')
  const pxDay = trackW ? trackW / n : DAY_PX.weeks
  /* (the Projects polish 2026-11-26) the first day the scroller shows past the frozen project column — the ruler keeps that month's name at the
     column's edge (it opens scrolled to today, so "Nov" stood nowhere), as the Schedule's ruler does; read on scroll, once a frame */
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

  /* opens with today about a third of the way into what shows of the timeline (the Schedule's B-31) */
  useLayoutEffect(() => {
    const el = scroller.current
    const track = el?.querySelector<HTMLElement>('[data-track]')
    const name = el?.querySelector<HTMLElement>('[data-proj-head]')
    if (!el || !track || !name) return
    const x = track.offsetLeft + ((tl.today - from + 0.5) / n) * track.offsetWidth
    const visible = el.clientWidth - name.offsetWidth
    el.scrollLeft = Math.max(0, x - name.offsetWidth - visible / 3)
  }, [from, n, tl.today])

  const vars = { '--tl-min': `${n * DAY_PX.weeks}px`, '--week': `${(7 / n) * 100}%` } as CSSProperties
  return (
    <section className={styles.frame} aria-label="Every project on one timeline" data-kb-list="project" data-testid="timeline-grid">
      <div ref={scroller} className={styles.scroller} data-testid="timeline-scroller">
        <div className={styles.grid} style={vars} role="table" aria-label="Projects timeline">
          <div className={styles.headRow} role="row">
            {/* (the consistency round 2026-11-25 — A4-24, REG-6358) the house caption head, as the Schedule's MILESTONE and every table's */}
            <div className={styles.projHead} role="columnheader" data-proj-head=""><span className={sch.hLabel}>Project</span></div>
            <ScheduleScale from={from} n={n} months={shown.months} weeks={shown.weeks} today={tl.today} hideBefore={hideBefore} pxDay={trackW ? trackW / n : 0} />
          </div>
          {tl.rows.map((r, i) => (
            <div key={r.project.id} className={styles.row} role="row" style={{ gridRow: i + 2 }} data-kb-row data-kb-id={r.project.id} data-testid="timeline-row" data-project={r.project.id}>
              <div className={styles.projCell} role="cell">
                <NextLink href={withFrom(r.href, here)} className={styles.openProject} data-kb-open data-testid="timeline-project">
                  <span className={styles.projName}>{r.project.name}</span>
                  <span className={styles.projLine}>{`${r.project.number} · ${r.project.stageLabel}`}</span>
                </NextLink>
              </div>
              <div className={styles.track} role="cell" data-track="" data-zoom="weeks" style={{ '--lanes': r.lanes } as CSSProperties}>
                <span className={styles.today} style={{ left: todayLeft }} aria-hidden data-testid="timeline-today" />
                {r.bars.length ? (
                  <div className={styles.lanes}>
                    {r.bars.map((b) => (
                      <Tooltip key={b.m.id} label={b.tip}>
                        <NextLink href={withFrom(b.href, here)} className={styles.openBar} style={{ left: pct(b.m.start), width: width(b.m.start, b.m.end), '--lane': b.lane } as CSSProperties}
                                  aria-label={`${b.tip}. Opens its schedule.`} data-testid="timeline-bar" data-milestone={b.m.id} data-state={b.state} data-late={b.late || undefined} data-clash={b.clash || undefined}>
                          <span className={styles.face} data-s={b.state === 'waiting' ? 'not_started' : b.state} data-waiting={b.state === 'waiting' ? '' : undefined} data-late={b.late || undefined} data-clash={b.clash || undefined}>
                            <span className={styles.barLabel} data-testid="timeline-bar-label">{barWords(b, (b.m.end - b.m.start + 1) * pxDay, widthOf)}</span>
                          </span>
                        </NextLink>
                      </Tooltip>
                    ))}
                  </div>
                ) : <span className={styles.empty} style={{ left: todayLeft }} data-testid="timeline-no-schedule">No schedule yet</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
      <SideScrollbar scroller={scroller} />
    </section>
  )
}

/** The legend at the foot: the four looks, overdue or a clash, today's line. */
function Legend({ today }: { today: number }) {
  return (
    <p className={styles.legend} data-testid="timeline-legend">
      {LEGEND_STATES.map((s) => (
        <span key={s} className={styles.key}>
          <span className={styles.swatch} data-s={s === 'waiting' ? 'not_started' : s} data-waiting={s === 'waiting' ? '' : undefined} aria-hidden />{BAR_STATE_LABEL[s]}
        </span>
      ))}
      <span className={styles.key}><span className={styles.swatch} data-s="not_started" data-late="" aria-hidden />Overdue or a clash</span>
      <span>{`${todayWords(today)}.`}</span>
    </p>
  )
}

/** A phone's, an upright tablet's and a sideways phone's: the Schedule's rows on one scale, every project under one ruler. */
function TimelineRows({ tl, here }: { tl: Timeline; here: string }) {
  const all = tl.rows.flatMap((r) => r.bars.map((b) => b.m))
  const span = all.length ? scheduleSpan(all, tl.today) : { lo: tl.today - 7, hi: tl.today + 28, n: 36, today: true }
  const frac = (d: number) => Math.max(0, Math.min(1, (d - span.lo) / span.n))
  const pct = (d: number) => `${frac(d) * 100}%`
  /* the done milestones fold per project while anything there is still to do (the Schedule's P-12 (4)) — opened in place, for the visit */
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const toggle = (id: string) => setOpened((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const vars = { '--track-l': '52px', '--track-r': '16px', ...(span.today ? { '--today': frac(tl.today) } : {}) } as CSSProperties
  return (
    <section className={`${sch.phoneList} ${styles.rows}`} aria-label="Every project on one timeline" data-kb-list="milestone" data-testid="timeline-rows" style={vars} data-ruled="">
      <PhoneRuler span={span} today={tl.today} className={styles.rowsRuler} />
      {/* (Round 19, PRJ-19 · M6) today's line lives in each row's bar lane, behind the bars — not once through the card over the rows' words */}
      {tl.rows.map((r) => {
        const done = r.bars.filter((b) => b.m.status === 'done')
        const folds = done.length > 0 && done.length < r.bars.length
        const open = opened.has(r.project.id)
        const shownBars = folds && !open ? r.bars.filter((b) => b.m.status !== 'done') : r.bars
        const doneLo = done.length ? Math.min(...done.map((b) => b.m.start)) : 0
        const doneHi = done.length ? Math.max(...done.map((b) => b.m.end)) : 0
        return (
          <Fragment key={r.project.id}>
            <div className={`${sch.phoneItem} ${styles.head}`} data-testid="timeline-project-head" data-project={r.project.id}>
              <NextLink href={withFrom(r.href, here)} className={sch.phoneRow} data-kb-row data-kb-id={r.project.id} data-kb-open data-testid="timeline-project">
                <span className={`${sch.name} ${styles.headName}`}>{r.project.name}</span>
                <Icon name="keyboard_arrow_right" size={20} className={sch.chev} />
                <span className={`${sch.line} ${styles.headLine}`}>{`${r.project.number} · ${r.project.stageLabel}${r.bars.length ? '' : ' · No schedule yet'}`}</span>
              </NextLink>
            </div>
            {folds ? (
              <div className={sch.phoneItem} data-fold="">
                <button type="button" className={sch.phoneRow} aria-expanded={open} onClick={() => toggle(r.project.id)} data-testid="timeline-done-fold">
                  <span className={sch.glyph} data-s="done"><Icon name="check_circle" size={24} weight={300} fill /></span>
                  <span className={sch.name}>{`Done · ${done.length}`}</span>
                  <Icon name={open ? 'keyboard_arrow_up' : 'keyboard_arrow_down'} size={20} className={sch.chev} />
                  <span className={sch.line}>{rangeLabel(doneLo, doneHi)}</span>
                  <span className={sch.mini} aria-hidden>
                    {span.today ? <span className={sch.miniToday} style={{ left: pct(tl.today) }} data-testid="timeline-today-line" /> : null}
                    <span className={sch.miniBar} data-s="done" style={{ left: pct(doneLo), width: `${Math.max(1, ((doneHi - doneLo + 1) / span.n) * 100)}%` }} />
                  </span>
                </button>
              </div>
            ) : null}
            {shownBars.map((b) => (
              <div key={b.m.id} className={sch.phoneItem} data-testid="timeline-milestone" data-milestone={b.m.id} data-state={b.state} data-late={b.late || undefined} data-clash={b.clash || undefined}>
                <NextLink href={withFrom(b.href, here)} className={sch.phoneRow} aria-label={`${b.tip}. Opens its schedule.`}>
                  <span className={sch.glyph} data-s={b.m.status} data-late={b.late || undefined}><Icon name={b.late ? 'warning' : STATUS_ICON[b.m.status]} size={24} weight={300} fill={b.m.status === 'done'} /><span className="visually-hidden">{b.late ? 'Overdue' : STATUS_LABEL[b.m.status]}</span></span>
                  <span className={sch.name}>{b.m.title}</span>
                  <Icon name="keyboard_arrow_right" size={20} className={sch.chev} />
                  <span className={sch.line} data-alert={b.alert || undefined}>{b.line}</span>
                  <span className={sch.mini} aria-hidden>
                    {span.today ? <span className={sch.miniToday} style={{ left: pct(tl.today) }} data-testid="timeline-today-line" /> : null}
                    <span className={`${sch.miniBar} ${styles.miniBar}`} data-s={b.m.status} data-clash={b.clash || undefined} style={{ left: pct(b.m.start), width: `${Math.max(1, ((b.m.end - b.m.start + 1) / span.n) * 100)}%` }} />
                  </span>
                </NextLink>
              </div>
            ))}
          </Fragment>
        )
      })}
    </section>
  )
}
