'use client'

import type { CSSProperties } from 'react'
import { Bone } from '@/components/shell/skeleton'
import { Line, Words } from '@/components/shell/ghost-kit'
import { useCountPref, useFlagPref } from '@/lib/prefs'
import { listsOpenOnOf } from '@/lib/menu/model'   // (the standard page 2026-11-25) Open projects on the standard
import { SHAPE_FALLBACK, SHAPE_ROWS_FALLBACK, SHAPE_ROWS_OPEN, TIMELINE_SHAPE_CLASH, TIMELINE_SHAPE_CLASH_H, TIMELINE_SHAPE_LANES, TIMELINE_SHAPE_ROWS, shapeOfCode } from './keys'
import sch from '../schedule/schedule.module.css'
import styles from './timeline.module.css'


/* a row's bars as (start %, width %, lane) — a schedule's run of milestones, cycled; a row of one lane keeps its first lane's, of three adds one */
const BARS: [number, number, number][][] = [
  [[8, 6, 0], [15, 12, 0], [24, 10, 1], [36, 16, 0], [54, 8, 0], [63, 5, 0]],
  [[20, 6, 0], [27, 12, 0], [38, 10, 1], [49, 22, 0], [73, 8, 0]],
  [[38, 6, 0], [45, 12, 0], [56, 10, 1], [66, 16, 0], [84, 7, 0]],
]
const barsFor = (i: number, lanes: number): [number, number, number][] => {
  const run = BARS[i % BARS.length]!
  return lanes <= 0 ? [] : lanes === 1 ? run.filter((b) => b[2] === 0) : lanes === 2 ? run : [...run, [run[2]![0] + 4, 8, 2]]
}
const NAME_W = [180, 152, 164, 140]

/**
 * (round 6 2026-11-22 — U-37) Projects › Timeline's ghost — the view's own layout: the clash line when the view drew one last, the Schedule's frame
 * with the project column and the ruler, a track per project with its bars in lanes, the legend; under a finger upright, on a phone or a phone held
 * sideways (the Schedule's `SCHEDULE_ROWS`, by CSS — the loader runs no script), the rows' card with its ruler and each project's head and rows.
 */
export function TimelineGhost() {
  const [clash] = useFlagPref(TIMELINE_SHAPE_CLASH, false)
  const clashH = Math.max(44, Math.min(200, useCountPref(TIMELINE_SHAPE_CLASH_H, 44)))
  const rows = Math.max(1, Math.min(8, useCountPref(TIMELINE_SHAPE_ROWS, listsOpenOnOf() === 'open' ? SHAPE_ROWS_OPEN : SHAPE_ROWS_FALLBACK)))   // (round 9 2026-11-24, P16) All projects' seven before any visit
  /* each row's lanes and lines of words as the view drew them last (before any visit: the demo's projects — All, round 9 — `SHAPE_FALLBACK`) */
  const rowShapes = shapeOfCode(useCountPref(TIMELINE_SHAPE_LANES, SHAPE_FALLBACK), rows)
  const lanes = rowShapes.map((r) => r.lanes)
  const shape = lanes.map((l, i) => barsFor(i, l))
  return (
    <div className={styles.view} aria-hidden data-testid="timeline-ghost">
      {clash ? <Bone w="100%" h={clashH} r="var(--om-radius-2)" /> : null}
      <section className={`${styles.frame} ${styles.ghostDesk}`}>
        <div className={styles.scroller}>
          <div className={styles.grid} style={{ '--tl-min': '600px', '--week': '7.69%' } as CSSProperties}>
            <div className={styles.headRow}>
              <div className={styles.projHead}><Words className={sch.hLabel}>Project</Words></div>   {/* (REG-6358) the caption head, as the page */}
              <div className={sch.scale}>
                <div className={sch.months}>{[2, 26, 50, 74].map((x) => <Bone key={x} w={28} h={12} style={{ position: 'absolute', left: `${x}%`, top: 2 }} />)}</div>
                <div className={sch.weeks}>{Array.from({ length: 16 }, (_, i) => <Bone key={i} w={28} h={10} style={{ position: 'absolute', left: `${i * 6.25 + 0.5}%`, top: 5 }} />)}</div>
              </div>
            </div>
            {shape.map((bars, i) => (
              <div key={i} className={styles.row}>
                <div className={styles.projCell}>
                  <span className={styles.openProject}>
                    <span className={styles.ghostLines}>{Array.from({ length: rowShapes[i]!.name }, (_, k) => <Line key={k} w={k ? 96 : NAME_W[i % NAME_W.length]!} lh={20} h={14} />)}</span>
                    <span className={styles.ghostLines}>{Array.from({ length: rowShapes[i]!.line }, (_, k) => <Line key={k} w={k ? 64 : 124} lh={16} h={10} />)}</span>
                  </span>
                </div>
                <div className={styles.track} style={{ '--lanes': Math.max(1, lanes[i]!) } as CSSProperties}>
                  {bars.length ? (
                    <div className={styles.lanes}>
                      {bars.map(([x, w, lane], k) => <span key={k} className={styles.ghostBar} style={{ left: `${x}%`, width: `${w}%`, '--lane': lane } as CSSProperties}><Bone w="100%" r="var(--om-radius-1)" style={{ height: 'var(--bar-h)' }} /></span>)}
                    </div>
                  ) : <span className={styles.empty} style={{ left: '50%' }}><Line w={96} lh={16} h={12} /></span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <p className={`${styles.legend} ${styles.ghostDesk}`}><Line w={520} lh={20} h={12} /></p>
      <section className={`${sch.phoneList} ${styles.rows} ${styles.ghostRows}`} style={{ '--track-l': '52px', '--track-r': '16px' } as CSSProperties}>
        <div className={`${sch.ruler} ${styles.rowsRuler}`}><div className={sch.rulerLane}><div className={sch.rulerMonths}><Bone w={120} h={12} /></div><div className={sch.rulerWeeks}><Bone w="100%" h={6} r={0} /></div></div></div>
        {shape.map((bars, i) => (
          <div key={i}>
            <div className={`${sch.phoneItem} ${styles.head}`}><span className={styles.ghostRowText}><Line w={NAME_W[i % NAME_W.length]!} lh={24} h={16} /><Line w={140} lh={20} h={12} /></span></div>
            {bars.slice(2, 5).map(([x, w], k) => (
              <div key={k} className={sch.phoneItem}>
                <span className={styles.ghostRowText}><Line w={[148, 120, 172][k % 3]!} lh={24} h={16} /><Line w={[200, 168, 184][k % 3]!} lh={20} h={12} /><span className={sch.mini}><span className={sch.miniBar} style={{ left: `${x}%`, width: `${w}%` }} /></span></span>
              </div>
            ))}
          </div>
        ))}
      </section>
    </div>
  )
}
