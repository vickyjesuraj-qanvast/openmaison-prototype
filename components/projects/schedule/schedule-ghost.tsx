'use client'

import type { CSSProperties } from 'react'
import { Bone } from '@/components/shell/skeleton'
import { Line, Slot, Words, cycle } from '@/components/shell/ghost-kit'
import { useMediaQuery, MOBILE } from '@/lib/breakpoint'
import { useCountPref, useFlagPref } from '@/lib/prefs'
import { CRITICAL_KEY, SCHEDULE_ROWS, SCHEDULE_SWITCH, SCHEDULE_UPRIGHT, VIEW_KEY } from './schedule-phone'
import styles from './schedule.module.css'
import card from '@/components/leads/detail/card.module.css'
import { CardRule } from '@/components/leads/detail/card'
import mw from '@/components/leads/detail/my-work-card.module.css'
import todoStyles from './schedule-todos.module.css'
import { knobOf, projectPageOf } from '@/lib/menu/model'   // (the standard page 2026-11-25) Schedule first's card head
import { wordsFor } from '@/lib/menu/model'
import { usePathname } from 'next/navigation'
import { TopGhost } from '@/components/projects/overview/tab-top'   // (the project page 2026-11-24) the Schedule's top, as this project drew it last
import { useFirstRunShape } from '@/lib/ghost-shape'
import es from '@/components/om/empty-state.module.css'   // (the landing 2026-11-24) a completed project with no schedule

/** (simplify S-24) Whether the last schedule this browser opened showed its Share N changes button — the ghost draws its slot (REG-708). */
export const SHARE_SHAPE_KEY = 'om.shape.schedule.share'
/** (the calm project 2026-11-21, P1) Whether the last schedule this browser opened drew its To-dos column — the ghost draws it (REG-708). */
export const TODOS_SHAPE_KEY = 'om.shape.schedule.todos'
/** (round 19, PRJ-09) …and how many open to-dos it drew (the card shows the first eight) — the ghost draws that many rows, not a full list. */
export const TODOS_ROWS_SHAPE_KEY = 'om.shape.schedule.todos-rows'
/** (the calm project 2026-11-21, P1) …and its toolbar's Contractors — with the column beside it the toolbar wraps, so the ghost draws the button too. */
export const CREW_SHAPE_KEY = 'om.shape.schedule.crew'
/** (the standard page 2026-11-25 — REG-6473) …and, on Schedule first, the Open to-dos card's "Compliance · n to do" line. */
export const COMPLIANCE_SHAPE_KEY = 'om.shape.schedule.compliance'
/** (Vicky's Schedule layout 2026-11-25) …and Maison AI's offer of a to-do beside the To-dos column's "+ New to-do". */
export const SUGGEST_SHAPE_KEY = 'om.shape.schedule.suggest'
/** (round 15 2026-11-27, call 15) …and, on a phone, whether its one line of facts carried Details (only when it adds to the line). */
export const DETAILS_SHAPE_KEY = 'om.shape.schedule.details'

/** (the studio knobs 2026-11-27, call 14) …and whether its summary carried the Next payment figure (the standard's payment marks, on a project whose
    payment stages are read) — never where the studio's `projects.schedule_payment_marks` is `hidden`. */
export const PAY_SHAPE_KEY = 'om.shape.schedule.pay'
/** (the studio knobs 2026-11-27, call 15) …and, on Schedule first with no column beside it, the To-dos window's door beside Contractors. */
export const TODOS_DOOR_SHAPE_KEY = 'om.shape.schedule.todos-door'

/** (the studio knobs 2026-11-27, call 15) Whether the Schedule's ghost draws the To-dos column: the studio's `projects.schedule_todos` is `beside` and
    this browser's last schedule drew it. The project ghost's Create strip reads it too (its To-do steps back only while the column shows). */
export function useTodosColumnShape(): boolean {
  const [seen] = useFlagPref(TODOS_SHAPE_KEY, true)
  return seen && knobOf('projects.schedule_todos') === 'beside'
}

/** (Vicky's Schedule layout 2026-11-25) The door at the views row's end — Contractors — as this browser last drew it; a phone has it in ⋮, so none
    there (See every project left the Schedule the same day, REG-6501). The project ghost puts it in its views row (components/projects/project-ghost.tsx). */
export function ScheduleDoorsGhost() {
  const [crew] = useFlagPref(CREW_SHAPE_KEY, false)
  /* (the studio knobs 2026-11-27, call 15) Schedule first with no column: the To-dos window's door, before Contractors */
  const [todosSeen] = useFlagPref(TODOS_DOOR_SHAPE_KEY, false)
  const todosDoor = todosSeen && projectPageOf() === 'schedule' && knobOf('projects.schedule_todos') !== 'beside'
  if (!crew && !todosDoor) return null
  return <span className={`${styles.gDoors} ${styles.gDeskOnly}`}>{todosDoor ? <Slot kind="btn" w={112} /> : null}{crew ? <Slot kind="btn" w={137} /> : null}</span>
}

/** (the calm project 2026-11-21, P1) The To-dos column's ghost — the Open to-dos card's own (overview-ghost's `MyWorkGhost`): the head in its words,
    "+ New to-do", a group's label, the lines (the ring 24, the title over its due, the faces). */
function TodosGhost({ phone }: { phone: boolean }) {
  const [suggest] = useFlagPref(SUGGEST_SHAPE_KEY, false)   // (Vicky's Schedule layout 2026-11-25) Maison AI's offer on the add row
  /* (the standard page 2026-11-25 — REG-6473) Schedule first: the head's open_in_full, and the compliance line at the card's foot as this browser last
     saw it (`om.shape.schedule.compliance`) */
  const modal = projectPageOf() === 'schedule'
  const [complianceLine] = useFlagPref(COMPLIANCE_SHAPE_KEY, false)
  const rows = useCountPref(TODOS_ROWS_SHAPE_KEY, 8)
  return (
    <section className={card.card}>
      <div className={card.head}><div className={card.headText}><Words className={card.title}>{`Open ${wordsFor('todo').many}`}</Words></div>{modal ? <span className={card.open}><Bone w={16} h={16} r={4} /></span> : null}</div>   {/* (Vicky 2026-11-25) no count beside the title */}
      <div className={todoStyles.add} data-suggest={suggest ? '' : undefined}><Line w={112} lh={24} h={12} />{suggest ? <Line w={150} lh={24} h={12} /> : null}</div>
      {/* the due groups as a running project has them — the first eight lines across them, then "n more in Later" */}
      {(() => {
        /* (round 19, PRJ-09) as many rows as this browser last saw open (eight at most, the card's own limit), dealt across the groups in order */
        let left = Math.max(0, Math.min(8, rows))
        return [[176, 132], [204], [150, 188], [120, 172, 140]].map((g) => { const keep = g.slice(0, left); left -= keep.length; return keep }).filter((g) => g.length > 0)
      })().map((g, gi, all) => (
        <div key={gi}>
          <div className={todoStyles.groupHead} data-first={gi === 0 || undefined}><Line w={[44, 44, 92, 44][gi]!} lh={20} h={12} /><Line w={4} lh={20} h={4} className={todoStyles.groupDot} /><Line w={12} lh={20} h={10} /></div>
          <div className={mw.list} data-ruled={gi < all.length - 1 || undefined}>
            {g.map((w, i) => (
              <div key={i} className={mw.row}>
                <Bone w={24} h={24} r="50%" />
                <span className={mw.text}><Line w={phone ? Math.min(w, 150) : w} lh={20} h={12} /><Line w={[96, 120, 84][i % 3]!} lh={16} h={10} /></span>
                <span className={mw.ghostFaces}><Bone w={24} h={24} r={4} />{i === 1 ? null : <Bone w={24} h={24} r={4} />}</span>
              </div>
            ))}
            {gi === all.length - 1 && rows >= 8 ? <span className={todoStyles.more}><Line w={96} lh={20} h={12} /></span> : null}
          </div>
          {gi < all.length - 1 ? <CardRule /> : null}
        </div>
      ))}
      {modal && complianceLine ? <><CardRule /><span className={`${todoStyles.more} ${todoStyles.complianceLine}`}><Line w={132} lh={20} h={12} /></span></> : null}
    </section>
  )
}

/**
 * (REG-708, Projects round 2) The Schedule tab's ghost — its own layout on its own classes: the summary card (a sentence, a line, the three
 * figures in their own words), the toolbar (the scale, Today · who sees it, Add milestone, ⋮), then the list that is also the timeline — the
 * name column, the scale's two rows, seven rows each with its bar — or, on a phone, the summary's two lines and the rows with their thin bars.
 * (held calls 2026-10-24, W3-04) A tablet held upright: the desk's summary and the toolbar's end, then the phone's rows (`SCHEDULE_ROWS`).
 * (Projects on the move 2026-11-02, P-12 · P-13) The rows' new shape: the ruler, the done milestones' fold, each row's words then its bar on
 * one track, Mark done as words; a phone's summary is one line and Details; a phone held sideways reads the rows; a tablet held sideways
 * opens on the rows with Rows · Timeline first in the toolbar (the timeline when this browser picked it).
 */
/** a tablet held upright that picked the timeline shows it; the rows' own widths (a phone, a phone held sideways) never do */
const rowsAlwaysOnly = (rowsAlways: boolean, upright: boolean) => rowsAlways && !upright

export function ScheduleGhost({ first = false }: { first?: boolean }) {
  const projectId = usePathname()?.split('/')[2] ?? ''
  const phone = useMediaQuery(MOBILE)
  const rowsAlways = useMediaQuery(SCHEDULE_ROWS)
  const switchable = useMediaQuery(SCHEDULE_SWITCH)
  const [timelinePick] = useFlagPref(VIEW_KEY, false)
  const upright = useMediaQuery(SCHEDULE_UPRIGHT)   // (the pending calls build 2026-11-03, card c10) upright, the timeline when ⋮ picked it
  const [share] = useFlagPref(SHARE_SHAPE_KEY, false)   // (simplify S-24) the toolbar's Share N changes
  const [critical] = useFlagPref(CRITICAL_KEY, false)   // (p1-d7) the critical path's line under the legend
  const todos = useTodosColumnShape()   // (the calm project 2026-11-21, P1) the To-dos column — (the studio knobs 2026-11-27, call 15) where the studio keeps it beside
  /* (the studio knobs 2026-11-27, call 14) the Next payment figure, where the studio shows its payment marks and this browser's last schedule had it */
  const [paySeen] = useFlagPref(PAY_SHAPE_KEY, true)
  const payFigure = paySeen && knobOf('projects.schedule_payment_marks') === 'shown'
  const [details] = useFlagPref(DETAILS_SHAPE_KEY, true)   // (round 15 2026-11-27, call 15) a phone's Details, where it adds to the line
  /* (Vicky 2026-11-25, REG-6512) Contractors at the toolbar's end on both studios' pages — `ScheduleDoorsGhost` (See every project went, REG-6501) */
  const none = useFirstRunShape(projectId ? `lead.${projectId}.schedule-none` : null)   // (the landing 2026-11-24) completed, handed over with no schedule
  const bars = [[2, 10], [12, 26], [22, 36], [34, 56], [58, 70], [71, 76], [77, 81]] as const
  /* (P-12) the rows: the ruler, the done ones folded into one row, then each row's words and its bar on the one track */
  const phoneRows = (
    <section className={styles.phoneList} style={{ '--track-l': '52px', '--track-r': '16px' } as CSSProperties}>
      <div className={styles.ruler}><div className={styles.rulerLane}><div className={styles.rulerMonths}><Line w={120} lh={20} h={12} /></div><div className={styles.rulerWeeks}><Line w="100%" lh={20} h={6} /></div></div></div>
      {([[2, 26], ...bars.slice(2)] as const).map(([a, b], i) => (
        <div key={i} className={styles.phoneItem}>
          <div className={styles.phoneRow}>
            <span className={styles.glyph}><Bone w={24} h={24} r="50%" /></span>
            <span className={styles.name}><Line w={cycle([92, 150, 170, 130, 150, 120], i)} lh={24} h={14} /></span>
            <span className={styles.line}><Line w={cycle([120, 200, 180, 150, 130], i)} lh={20} h={12} /></span>
            <span className={styles.mini}><span className={styles.miniBar} style={{ left: `${a}%`, width: `${b - a}%` }} /></span>
          </div>
          {/* (P-12 (3)) the rows not done carry Mark done as words — (round 15 2026-11-27, call 8) the running one only, as the desk's tick: the
              first row after the done ones' fold */}
          {i === 1 ? <span className={styles.phoneDone}><Line w={76} lh={44} h={12} /></span> : null}
        </div>
      ))}
    </section>
  )
  /* (B-46, REG-817) a project with no schedule opens on the Start card — the ghost draws that card: the form (title, help, works start, the
     three ways in, Create schedule) and "What you will get" beside it */
  /* (the landing 2026-11-24) a completed project handed over with no schedule: its top (the closing words), then the page's empty state */
  if (first && none) return (
    <div className={styles.tab} aria-hidden>
      <TopGhost projectId={projectId} needs="schedule" className={styles.startTop} />
      <section className={es.empty} data-tone="plain">
        <span className={es.glyph}><Bone w={40} h={40} r="var(--om-radius-2)" /></span>
        <Words as="h3" className={es.title}>No schedule was kept for this project</Words>
        <Words as="p" className={es.help}>It was handed over without one in OpenMaison. Reopen it to set one up.</Words>
      </section>
    </div>
  )
  if (first) return (
    <div className={styles.tab} aria-hidden>
      {/* (the project page 2026-11-24, P13) Before work starts above the Start card, its width */}
      <TopGhost projectId={projectId} needs="schedule" className={styles.startTop} />
      <section className={styles.start}>
        <div className={styles.startInner}>
          <div className={styles.startForm}>
            <div><Line w={220} lh={28} h={18} /><Line w={phone ? 240 : 380} lh={24} h={12} /></div>
            <div className={styles.startDate}><Slot kind="field" w={280} /></div>
            <div className={styles.sources}><Words className={styles.legendLabel}>Build the schedule from</Words>{[0, 1, 2, 3].map((i) => <Bone key={i} w="100%" h={68} r="var(--om-radius-2)" />)}</div>
            <div><Slot kind="btn" w={148} /></div>
          </div>
          <div className={styles.startAside}>
            <Words className={styles.legendLabel}>What you will get</Words>
            {bars.map(([a, b], i) => <span key={i} className={styles.getRow}><Line w={cycle([140, 120, 160], i)} lh={18} h={10} /><span className={styles.getTrack}><span className={styles.getBar} style={{ left: `${a}%`, width: `${b - a}%` }} /></span></span>)}
          </div>
        </div>
      </section>
    </div>
  )
  /* (P-13) a tablet held sideways: Rows · Timeline first in the toolbar's start */
  const viewSlot = <span className={styles.gSwitchOnly}><Slot kind="btn" w={176} /></span>
  /* (the consistency round 2026-11-25, A3-19 · A3-21) the ghost follows the page's width rules in its CSS, so the loader the server draws — before the
     browser can say how wide it is — is already the right shape: the timeline at a desk; the rows on a phone, a phone held sideways, a tablet held
     upright and (by default) sideways — the timeline there only once this browser picked it (`data-view`); the summary's one line and the New
     milestone dock on a phone */
  const forceTimeline = timelinePick && (upright || switchable) && !rowsAlwaysOnly(rowsAlways, upright)
  return (
    <div className={styles.tab} aria-hidden>
      {/* (the calm project 2026-11-21, P1) the schedule and its To-dos column, as the page lays them */}
      <div className={styles.withTodos} data-todos={todos ? '' : undefined}>
      <div className={styles.main}>
      {/* (the project page 2026-11-24, P1 · P11) Maison AI's one line and Needs your attention, as this project drew them last */}
      <TopGhost projectId={projectId} line needs="schedule" />
      <section className={styles.summary}>
        {/* a phone's (and a phone held sideways') one line of facts and its Details — a phone held sideways keeps who sees it under the line */}
        <div className={`${styles.summaryInner} ${styles.gFacts}`} data-line="">
          <div className={styles.factsRow}><span className={styles.facts}><Line w={phone ? 250 : 360} lh={24} h={14} /></span>{details ? <Slot kind="btn" w={84} /> : null}</div>
          {/* (the studio knobs 2026-11-27, call 14) a phone's Next payment line, where the studio shows its payment marks */}
          {payFigure ? <span className={styles.payLine} data-ghost-pay=""><Line w={220} lh={24} h={12} /></span> : null}
          <span className={styles.gSidewaysOnly}><Line w={260} lh={28} h={10} /></span>
        </div>
        {/* the desk's: the headline, the progress line, then who sees it — (the consistency round 2026-11-25, A1-06) no sentence retelling the rows */}
        <div className={`${styles.summaryInner} ${styles.gSummaryDesk}`}>
          <div className={styles.summaryText}><Line w={300} lh={28} h={16} /><Line w={360} lh={20} h={12} /></div>
          {/* (the calm project 2026-11-21, P3) two figures — Next payment left the Schedule; (the studio knobs 2026-11-27, call 14) three again where
              the studio shows its payment marks (the standard) */}
          <dl className={styles.stats}>
            {['Done', 'To handover', ...(payFigure ? ['Next payment'] : [])].map((l, i) => <div key={l} className={styles.stat}><Words>{l}</Words><Line w={cycle([44, 56, 92], i)} lh={24} h={14} /></div>)}
          </dl>
        </div>
        {/* (Vicky's Schedule layout 2026-11-25) who sees it on its own line under a rule, Share n changes at its end */}
        <div className={`${styles.summaryBand} ${styles.gSummaryDesk}`}><Line w={260} lh={28} h={10} />{share ? <Slot kind="btn" w={146} /> : null}</div>
      </section>
      <div className={`${styles.phoneBar} ${styles.gPhoneOnly}`}><Line w={share ? 150 : 240} lh={28} h={10} /><span className={styles.toolActs}>{share ? <Slot kind="btn" w={124} /> : null}<Slot kind="icon" /></span></div>
      {/* (Vicky's Schedule layout 2026-11-25) the scale, Today and New milestone, the chart and its legend in one card (a phone keeps its own flow) */}
      <div className={styles.chartCard}>
      <div className={`${styles.toolbar} ${styles.gDeskOnly}`} data-view={forceTimeline ? 'timeline' : undefined}>
        {/* (the restore 2026-10-31, R-127) the scale (Vicky 2026-11-25: the Day · Week · Month dropdown, 96), Today (Critical path went to the ⋮; full screen to the end, before ⋮) — the
            scale's slots go with the timeline */}
        <div className={styles.toolStart}>{viewSlot}<span className={styles.gTimelineTools}><Slot kind="btn" w={96} /><Slot kind="btn" w={64} /></span></div>
        {/* a phone held sideways keeps Share n changes here (its summary is the one line of facts) */}
        <div className={styles.toolEnd}><ScheduleDoorsGhost />{share ? <span className={styles.gSidewaysOnly}><Slot kind="btn" w={146} /></span> : null}<span className={styles.toolActs}><Slot kind="btn" w={156} /><span className={styles.gTimelineTools}><Slot kind="icon" /></span><Slot kind="icon" /></span></div>
      </div>
      <div className={styles.gRows} data-view={forceTimeline ? 'timeline' : undefined}>{phoneRows}</div>
      <div className={styles.gTimeline} data-view={forceTimeline ? 'timeline' : undefined}>
        <section className={styles.frame}>
          <div className={styles.grid}>
            <div className={styles.headRow}>
              <div className={styles.nameHead}><Words className={styles.hLabel}>Milestone</Words></div>
              <div className={styles.scale}><Line w="60%" lh={16} h={10} /><Line w="90%" lh={20} h={8} /></div>
              <div className={styles.actHead} />
            </div>
            {bars.map(([a, b], i) => (
              <div key={i} className={styles.row}>
                <div className={styles.nameCell}><Bone w={24} h={24} r="50%" /><span className={styles.nameBtn}><Line w={cycle([170, 130, 150, 180, 90, 140, 190], i)} lh={20} h={12} /><Line w={cycle([120, 140, 130, 170], i)} lh={16} h={10} /></span></div>
                <div className={styles.track}><span className={styles.ghostBar} style={{ left: `${a}%`, width: `${b - a}%` }} /></div>
                <div className={styles.actCell}><span className={styles.rowKebab}><Slot kind="icon" /></span></div>   {/* (P4) the ⋮ waits for the pointer at a desk */}
              </div>
            ))}
          </div>
        </section>
        {/* (the restore 2026-10-31, R-127) the legend under the chart — (the consistency round 2026-11-25, A4-24) its swatch key, then the sentence */}
        <div className={styles.legend}><Line w="72%" lh={20} h={10} />{critical ? <Line w="64%" lh={20} h={10} /> : null}</div>
      </div>
      </div>
      </div>
      {todos ? <TodosGhost phone={phone} /> : null}
      </div>
      {/* (B-46) the phone's New milestone dock */}
      <div className={`${styles.dock} ${styles.gPhoneOnly}`}><Slot kind="btn" w="100%" /></div>
    </div>
  )
}
