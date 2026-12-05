'use client'

import { Fragment, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import pageStyles from '@/app/leads/leads.module.css'
import styles from './skeleton.module.css'
import emptyCard from '@/components/om/empty-card.module.css'
import kit from './ghost-kit.module.css'   // (the calm UI build 2026-10-27) the ToolbarSearch box's own width per pointer, a desk-only tool
import core from '@/components/om/table-core.module.css'   // (round 9 2026-11-24 — lane PL, P17) the listings' divider row
import leadCards from '@/components/leads/lead-cards.module.css'
import type { ListDivider } from '@/lib/listing-divider'
import { listsOpenOnOf } from '@/lib/menu/model'   // (the standard page 2026-11-25) where the listing opens — the studio's setting
import { useJourney } from '@/components/leads/journey-context'   // (Vicky's fixes 2026-11-26, F3) the Stage column as the page sizes it
import { stageColumnWidth, stageGive } from '@/lib/leads/stage-chip'
import needsStrip from '@/components/leads/needs-strip.module.css'   // (round 19, LD-M1) the strip's own row, the ghost draws it in the page's class
import { GhostBandFit } from './ghost-band-fit'   // (Vicky's fixes 2026-11-26, F1)

/**
 * Ghost loader — shown on every load / refresh of every page (user rule,
 * 2026-08-27). Each route ships a skeleton that mirrors its own layout so the
 * crossfade in `PageReveal` lands content exactly where the bones were.
 * One highlight sweeps the whole sheet (not per-bone shimmer); its phase is
 * pinned to a global clock so the `loading.tsx` → page swap doesn't jump.
 */
export const SWEEP_MS = 1800

/** Set on the first ghost mount of a load; consumed (read + cleared) by `PageReveal` on mount for its minimum hold. */
export const ghostClock = { shownAt: null as number | null }

/**
 * (wave E, gallery-5) `l1` marks a level-1 page's ghost as the page's header does (`data-om-l1-header`, REG-362): the ≤767 top bar and the
 * bottom dock read that marker, so a soft navigation's `loading.tsx` kept neither for ~300ms and the page then dropped 60px when it came.
 * A level-2 ghost (a lead, an editor, Insights) leaves it off — those pages have neither.
 */
export function GhostSheet({ children, label = 'Loading', l1 = false }: { children: ReactNode; label?: string; l1?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // Before paint, so the loading.tsx → page swap keeps the sweep in phase.
    if (ghostClock.shownAt === null) ghostClock.shownAt = performance.now()
    ref.current?.style.setProperty('--sweep-delay', `-${Math.round(performance.now() % SWEEP_MS)}ms`)
  }, [])
  return (
    <div ref={ref} className={`${pageStyles.body} ${styles.sheet}`} role="status" aria-label={label} aria-busy data-om-l1-header={l1 || undefined}>
      {children}
    </div>
  )
}

export function Bone({ w, h = 16, r, className, style }: { w: number | string; h?: number; r?: number | string; className?: string; style?: CSSProperties }) {
  return <span className={className ? `${styles.bone} ${className}` : styles.bone} style={{ width: w, height: h, borderRadius: r, ...style }} aria-hidden />
}

/* Deterministic "text" widths so rows read as real data, not a grid. Eight of each — the mock's rows; longer
   sheets cycle through them (SHEET_ROWS below). */
const NAME_W = [128, 96, 148, 112, 136, 104, 120, 156]
/* (Vicky's pending calls 2026-11-25, R10-1) the Stage cell is the outlined DS Tag now — its box, 20 tall, as wide as the chip's capitals ("NEW",
   "QUOTE SENT"), cycled as the words were */
const STAGE_CHIP_W = [40, 40, 40, 40, 86, 86, 86, 42]
/* (the simplify pass 2026-11-02 — REG-4583) a 0 is a lead with no task: with a mouse its cell reads empty at rest ("+ Add task" shows under the
   pointer, table.module.css .addTask) — and Last contact's two lines, the day and time then how and what came of it, a 0 second line being
   "No contact yet" on its own. Source and Property type went off the desk's first sight with their columns. */
/* (REG-5478) …reversed: a lead with no to-do shows "+ Add a to-do" at rest (104, measured), so its cell is never empty in the ghost either */
const TASK_W = [180, 104, 210, 160, 190, 104, 170, 200]
/* (the calm Leads listing 2026-11-21, L5) …and at a desk that lead's cell rests on the listing's blank ("—", 14 wide) — "+ Add a to-do" (the 104s)
   comes with the pointer — so the desk ghost draws the blank there */
const ADD_TODO_W = 104, BLANK_W = 14
const LAST_W: [number, number][] = [[142, 112], [96, 0], [150, 128], [140, 104], [96, 0], [146, 120], [138, 136], [150, 96]]
const FILE_W = [168, 132, 190, 150, 176, 140]
const ERR_W = [72, 210, 72, 168, 72, 240]

/*
 * (REG-708) The sheet's rows and cards are fixed counts — enough to run past the fold on any screen, as the real listing does (36 leads in the
 * base state). They used to be counted from the viewport through a store whose server snapshot was the mock's eight: a load streamed eight
 * rows and hydration grew them to twelve — the ghost changed shape under the eye. The notes below are the geometry that count was built on.
 *
 * How many table rows the sheet has room for. The mock draws eight because eight is what fits its frame — the real
 * listing renders every lead (36 in the base state), so the bones should reach the fold at any viewport height.
 * The first row starts TABLE_TOP down and the table ends the page's end band (--om-page-end) above the bottom, so at the demo's 1024
 * that is 12 rows of 64 — the last one running under the fold exactly as the real table does. Read through a store,
 * not a lazy initialiser: `loading.tsx` is server-rendered, and the server snapshot (the mock's eight) keeps
 * hydration honest (quick-links.tsx does the same).
 *
 * TABLE_TOP is the desktop stack — 8 page pad + 68 header + 24 content pad + 36 toolbar + 24 gap + 1 border + 56 head —
 * and it serves 768–1024 too (nothing wraps there, and the rail stays collapsed). ≤767 the table block is hidden
 * (REG-309: the ghost is the mock's cards there, CARDS_TOP below), so the table count is never seen at that width.
 *
 * The cards (REG-309, 1082:23305): the first card starts CARDS_TOP down — the 60px bar (--app-mobile-bar-height,
 * safe-area inset aside) + a 60 header (12 + 36 + 12: the title and the three 36 squares share one row,
 * page-header.module.css) + 16 content pad + 36 toolbar + 16 gap = 188 — and each card is CARD_H = 199 (16 + 24 head +
 * 12 + 20 info + 12 + 38 task box + 12 + 1 rule + 12 + 36 foot + 16, lead-cards.module.css) with 16 between; the page's
 * bottom clearance is 150 there (globals.css). At 390×844 that is three cards, so MIN_CARDS = 4 keeps the last one
 * running under the fold as the real column does; the server snapshot draws that floor.
 */
/** 20 rows of 64 from TABLE_TOP (217) run past a 1440-tall screen; 6 cards of 199 + 16 from CARDS_TOP (188) past a tall phone. */
const SHEET_ROWS = 20
const SHEET_CARDS = 6
/** (round 9 2026-11-24 — lane PL, P17) The scope pill's bone: "All leads · 50" — (the standard page 2026-11-25) on a studio whose listings open on
    the open ones (OpenMaison's standard, Settings › Menu), "Open leads · 19", as before 24 Nov */
const pillWidth = (): number => (listsOpenOnOf() === 'open' ? 160 : 145)

/**
 * Leads listing (779:19690 table variant): header · toolbar · table with the default columns — and, ≤767, the mock's
 * cards (1082:23305, REG-309). Both blocks ship and skeleton.module.css picks one by breakpoint: `loading.tsx` is
 * server-rendered, so no JS can know the width when the bones first paint, and a ghost that fades into a
 * differently-shaped page is the REG-74 failure. ≥768 nothing here differs from the table-only ghost.
 */
/** (UX audit build · REG-729's empty card) A list's empty card as a ghost, on the card's own classes: the art, the title, the line, the buttons
    — what the lead tabs, Tools › Quotes · Contracts, the Tasks page and the listing open on while they hold nothing (REG-737). */
export function EmptyCardGhost({ art = [180, 137], buttons = [132, 150], lines = 1, stack = false }: { art?: [number, number]; buttons?: number[]; lines?: number
  /** (S46A) the card's buttons stack full-width on a phone (quotes-empty · contracts-empty ≤767, REG-377) — its ghost stacks them too */ stack?: boolean }) {
  return (
    <div className={emptyCard.card} aria-hidden>
      <div className={emptyCard.inner}>
        <Bone w={art[0]} h={art[1]} r={8} />
        <div className={emptyCard.texts}><Bone w={200} h={20} />{Array.from({ length: lines }, (_, i) => <Bone key={i} w={i ? 220 : 320} h={12} style={{ maxWidth: '80vw' }} />)}</div>
        <div className={stack ? `${emptyCard.buttons} ${styles.stackButtons}` : emptyCard.buttons}>{buttons.map((w, i) => <Bone key={i} w={w} h={36} r="var(--om-radius-1)" />)}</div>
      </div>
    </div>
  )
}

/** (UX audit build · REG-737) The listing with no lead yet: Insights and ⋮ in the header (Add Lead steps back), "All Leads" alone in the
    toolbar, and the empty card with Import from File · Create New Lead. */
function LeadsFirstSkeleton({ label }: { label: string }) {
  return (
    <GhostSheet label={label} l1>
      <div className={`${styles.header} ${styles.headerPlate}`}>
        <Bone w={72} h={28} />
        <div className={`${styles.headerActions} ${styles.notMobile}`}><Bone w={126} h={36} r="var(--om-radius-1)" /><Bone w={36} h={36} r="var(--om-radius-1)" /></div>
        <div className={`${styles.headerActions} ${styles.mobileOnly}`}><Bone w={36} h={36} r="var(--om-radius-1)" /><Bone w={36} h={36} r="var(--om-radius-1)" /></div>
      </div>
      <div className={pageStyles.content}>
        <div className={styles.toolbar}><Bone w={96} h={20} /></div>
        <EmptyCardGhost buttons={[150, 170]} />
      </div>
    </GhostSheet>
  )
}

/** (Round 19, LD-M1 · D's item 2) The "needs me" strip as a ghost: one row of pill bones in the page's own class (needs-strip.module.css), 36 tall
 *  as a ScopePill is — the row that took the Tasks page's approvals line and the listing's "n to call today" pill. */
export function NeedsStripGhost({ widths = [124, 172, 132] }: { widths?: readonly number[] } = {}) {
  return (
    <div className={needsStrip.strip} aria-hidden data-ghost-strip>
      {widths.map((w, i) => <Bone key={i} w={w} h={36} r="var(--om-radius-1)" />)}
    </div>
  )
}

/** (Dane's review 2026-12-04) the Leads header's "Review imported · n" button at 1440 — measured on the built page */
const LEADS_REVIEW_W = 190
export function LeadsSkeleton({ label = 'Loading leads', l1 = true, first = false, divider = null }: { label?: string; /** (wave E, gallery-5) the listing, Tasks, Tools › Quotes and Contracts are level-1; Insights (level 2) passes false */ l1?: boolean
  /** (UX audit build) the listing's first run — no lead yet */
  first?: boolean
  /** (round 9 2026-11-24 — lane PL, P17) where All leads' quiet divider falls and its words — drawn among the bones where it falls (on the demo's
      base, 19 open leads come first, so not on the first screen) */
  divider?: ListDivider | null } = {}) {
  const { live } = useJourney()   // (Vicky's fixes 2026-11-26, F3) read before the first-run return, as a hook must be
  if (first) return <LeadsFirstSkeleton label={label} />   /* (sweep S2 #22) Tools › Quotes and Contracts draw this list too — the ghost names what is loading */
  const rows = SHEET_ROWS
  const cards = SHEET_CARDS
  /* (Vicky's fixes 2026-11-26, F3) the Stage column as the page sizes it (components/leads/table.tsx leadColumnWidths): the studio's longest stage
     chip and its chevron, the seven at 146 / 120 — at a desk the To-dos column giving up to 73 back; the six's floor and the band's shadow follow */
  const own = live.map((st) => st.name)
  const stageDesk = stageColumnWidth(own), stageTab = stageColumnWidth(own, true)
  const tasksDesk = 313 - stageGive(stageDesk)
  const deskMin = 1313 + (stageDesk - 146) - stageGive(stageDesk)
  const flex = (w: number) => ({ flex: `${w} 0 ${w}px` })
  /* (round 9 2026-11-24, P17) the divider's ghost: the page's row (the house table core's) with its words as a bar (the kit's Words, in place) */
  const ghostDivider = (i: number) => (divider && divider.at === i ? (
    <div className={core.divider} data-ghost-divider><span className={`${core.dividerLabel} ${kit.words}`} aria-hidden><span className={kit.wordBars}>{divider.label}</span></span></div>
  ) : null)
  return (
    <GhostSheet label={label} l1={l1}>
      <div className={`${styles.header} ${styles.headerPlate}`}>
        <Bone w={72} h={28} />
        {/* ≥768 the mock's Add Lead · Insights · kebab; ≤767 the three 36 squares of 1082:25131 (workspace.tsx). */}
        <div className={`${styles.headerActions} ${styles.notMobile}`}>
          <Bone w={LEADS_REVIEW_W} h={36} r="var(--om-radius-1)" />   {/* (Dane's review 2026-12-04) "To review · n", the header's first action (the demo has some) */}
          <Bone w={116} h={36} r="var(--om-radius-1)" />
          <Bone w={126} h={36} r="var(--om-radius-1)" />
          <Bone w={36} h={36} r="var(--om-radius-1)" />
        </div>
        <div className={`${styles.headerActions} ${styles.mobileOnly}`}>
          <Bone w={36} h={36} r="var(--om-radius-1)" />   {/* (Dane's review 2026-12-04) To review's square */}
          <Bone w={36} h={36} r="var(--om-radius-1)" />
          <Bone w={36} h={36} r="var(--om-radius-1)" />
          <Bone w={36} h={36} r="var(--om-radius-1)" />
        </div>
      </div>
      <div className={`${pageStyles.content} ${styles.cardsCanvas}`}>
        {/* (parity P-26, B-17) the page's row: the pill · the 280 search · Filters · Column settings (`tune`, it was missing — the search bone
            sat 48 right of the field) · the view toggle */}
        <div className={`${styles.stack} ${styles.notMobile}`}>
        {/* (Dane's review 2026-12-04) no strip at a desk on the demo now: To review went to the header, Overdue follow-ups to the scope pill */}
        <div className={styles.toolbar}>
          <Bone w={pillWidth()} h={36} r="var(--om-radius-1)" />   {/* (round 9 2026-11-24, P17) the pill opens on "All leads · n" — (the standard page 2026-11-25) "Open leads · n" on the standard */}
          <div className={styles.toolbarRight}>
            <Bone w={280} h={36} r="var(--om-radius-1)" />
            <Bone w={36} h={36} r="var(--om-radius-1)" />
            <Bone w={36} h={36} r="var(--om-radius-1)" />
            <Bone w={72} h={36} r="var(--om-radius-1)" />
          </div>
        </div>
        </div>
        {/* ≤767 the toolbar is the pill, the search glyph and the filter glyph (1082:25269, toolbar.module.css — (parity P-19) the house
            ToolbarSearch's glyph before Filters). */}
        <div className={`${styles.stack} ${styles.mobileOnly}`}>
        <NeedsStripGhost />   {/* (round 19, LD-M1) the strip is the one sideways rail on a phone — it took the "n to call today" pill's line */}
        <div className={styles.toolbar}>
          <Bone w={pillWidth()} h={36} r="var(--om-radius-1)" />   {/* (round 9, P17) the same on a phone */}
          <Bone w={36} h={36} r="var(--om-radius-1)" />
          <Bone w={36} h={36} r="var(--om-radius-1)" />
        </div>
        </div>
        {/* (leads on the move, P-06) a touch tablet's table: Name · Stage · Last contact · Next follow-up on the tablet's floors, Edit and
            ⋮ frozen at the right (table.tsx TABLET_COLUMNS · TABLET_WIDTHS) */}
        <div className={`${styles.tableWrap} ${styles.touchTabletOnly}`}>
          <div className={styles.tableInner}>
          <div className={styles.headRow}>
            <span className={`${styles.col} ${styles.pinCol} ${styles.selCol}`} style={{ flex: '167 0 167px' }}><Bone w={18} h={18} className={styles.selSlot} /><Bone w={72} h={12} /></span>
            <span className={styles.col} style={flex(stageTab)}><Bone w={40} h={12} /></span>
            <span className={styles.col} style={{ flex: '174 0 174px' }}><Bone w={88} h={12} /></span>
            <span className={`${styles.col} ${styles.upRest}`} style={{ flex: '166 0 166px' }}><Bone w={104} h={12} /></span>
            {/* (the sales demo 2026-12-03, lane T) Next follow-up rests held upright (window ≤ 820 touch), as the page's tablet set — `.upRest`. (W2-03 · held calls 2026-10-24, K-12) the tablet's floors, as table.tsx TABLET_WIDTHS — (the calm lists 2026-11-21) Lead name 167 · Last contact 174, its day as the desk says it — (the sales demo 2026-12-01, A1-17) Members rests, so the ghost draws four */}
            <span className={styles.frozenEnd} />
          </div>
          {Array.from({ length: rows }, (_, i) => {
            const j = i % NAME_W.length
            return (
            <Fragment key={i}>
            {ghostDivider(i)}
            <div className={styles.row}>
              <span className={`${styles.col} ${styles.nameCol} ${styles.pinCol} ${styles.selCol}`} style={{ flex: '167 0 167px' }}>
                <Bone w={18} h={18} className={styles.selSlot} />
                <Bone w={NAME_W[j] ?? 128} h={14} /><Bone w={72} h={12} />
              </span>
              <span className={styles.col} style={flex(stageTab)}><Bone w={STAGE_CHIP_W[j] ?? 48} h={20} r="var(--om-radius-1)" /><Bone w={14} h={14} r={7} /></span>
              <span className={styles.col} style={{ flex: '174 0 174px' }}><span className={styles.twoBones}><Bone w={140} h={14} /><Bone w={96} h={12} /></span></span>
              <span className={`${styles.col} ${styles.upRest}`} style={{ flex: '166 0 166px' }}><span className={styles.twoBones}><Bone w={140} h={14} /><Bone w={64} h={12} /></span></span>
              <span className={styles.frozenEnd}><Bone w={36} h={36} r="var(--om-radius-1)" /></span>   {/* (r19 triage — a bug fix) the ⋮ alone under a finger (round 19 · LD-18, REG-8144) */}
            </div>
            </Fragment>
            )
          })}
          </div>
        </div>
        <div className={`${styles.tableWrap} ${styles.notMobile} ${styles.deskTable}`}>
          {/* data-min carries the desktop track width (a media query cannot reach an inline style); ≤1024 the
              tracks hold and the wrap scrolls, exactly as the real table does (REG-269). (the simplify pass 2026-11-02 — REG-4583) The desk's
              six — Lead name · Stage · Tasks · Members · Last contact · Budget (S$), table.tsx DEFAULT_COLUMNS · WIDTHS — and the actions band
              they now share the width with (table.tsx ACTIONS_BAND, table.module.css .row::after): 1197 + 116. Was the mock's eight, 1410. */}
          <GhostBandFit fit={deskMin} container="leads-ghost" />
          <div className={styles.tableInner} data-min={deskMin} data-band-fit={deskMin} style={deskMin === 1313 ? undefined : { minWidth: deskMin }}>
          <div className={styles.headRow}>
            {/* Lead Name is the listing's frozen column (table.module.css .pin) — the ghost freezes it too ≤1024. (parity P-26, B-17) It holds
                the select-all box 16 in and the label at 52, as the page's head does (REG-610 · REG-614). */}
            {/* (the calm Leads listing 2026-11-21, L1) with a mouse the select-all box waits for the head's hover, so the ghost draws none; the label stays at 52 */}
            <span className={`${styles.col} ${styles.pinCol} ${styles.selCol}`} style={{ flex: '240 0 240px' }}><Bone w={72} h={12} /></span>
            <span className={styles.col} style={flex(stageDesk)}><Bone w={40} h={12} /></span>
            {/* (the calm Leads listing 2026-11-21, L7) To-dos 313 · Last contact 200, as table.tsx WIDTHS — the six still 1197 */}
            <span className={styles.col} style={flex(tasksDesk)}><Bone w={40} h={12} /></span>
            <span className={styles.col} style={{ flex: '160 0 160px' }}><Bone w={64} h={12} /></span>
            <span className={styles.col} style={{ flex: '200 0 200px' }}><Bone w={88} h={12} /></span>
            <span className={styles.col} style={{ flex: '138 0 138px' }}><Bone w={72} h={12} /></span>
            <span className={styles.deskBand} data-ghost-band />
          </div>
          {Array.from({ length: rows }, (_, i) => {
            const j = i % NAME_W.length   /* the mock's eight bone widths, cycled, so a taller sheet still reads as data */
            const [last, how] = LAST_W[j] ?? [142, 112]
            return (
            <Fragment key={i}>
            {ghostDivider(i)}
            <div className={styles.row}>
              <span className={`${styles.col} ${styles.nameCol} ${styles.pinCol} ${styles.selCol}`} style={{ flex: '240 0 240px' }}>
                {/* (parity P-26) the name lands at 52 — (the calm Leads listing 2026-11-21, L1 · L2) with a mouse a row's tick box and its stage's
                    chevron wait for the pointer, so the ghost draws neither; a touch tablet's ghost (above) keeps both */}
                <Bone w={NAME_W[j] ?? 128} h={14} /><Bone w={72} h={10} />
              </span>
              <span className={styles.col} style={flex(stageDesk)}><Bone w={STAGE_CHIP_W[j] ?? 48} h={20} r="var(--om-radius-1)" /></span>
              {/* (the calm Leads listing 2026-11-21, L5) a lead with no to-do rests on the listing's blank — its short bone — "+ Add a to-do" comes with the pointer */}
              <span className={styles.col} style={flex(tasksDesk)}>{TASK_W[j] ? <Bone w={TASK_W[j] === ADD_TODO_W ? BLANK_W : TASK_W[j]} h={14} /> : null}</span>
              <span className={styles.col} style={{ flex: '160 0 160px' }}>
                <span className={styles.avatars}><Bone w={24} h={24} r="50%" /><Bone w={24} h={24} r="50%" /></span>
              </span>
              <span className={styles.col} style={{ flex: '200 0 200px' }}>{how ? <span className={styles.twoBones}><Bone w={last} h={14} /><Bone w={how} h={12} /></span> : <Bone w={last} h={14} />}</span>
              <span className={styles.col} style={{ flex: '138 0 138px' }}><Bone w={64} h={14} /></span>
              <span className={styles.deskBand} data-ghost-band />
            </div>
            </Fragment>
            )
          })}
          </div>
        </div>
        {/* ≤767 the listing is the mock's cards (1082:23305 → "Card / Desktop / Leads" 1082:25585, lead-cards.tsx): p16
            gap12 r8 level-1 on the surface/bg canvas — head (name · age), the info line, the task box, a rule, then members
            (avatar + the 24px person_add) and the stage button. The rows hold the real rows' heights (24 · 20 · 38 · 1 · 36)
            so each card is the real 199 and the crossfade lands card over card. Names cycle the table's eight widths.
            (Leads on the move, P-05 · A-02 · A-04) the card as it now reads: the three-item info line, Last · Next (two 20 lines, 2 apart),
            then the task box, the rule, and the foot led by the stage pill with the members after it. */}
        <div className={`${styles.cards} ${styles.mobileOnly}`}>
          {Array.from({ length: cards }, (_, i) => (
            <Fragment key={i}>
            {divider && divider.at === i ? <p className={leadCards.divider} data-ghost-divider><span className={kit.words} aria-hidden><span className={kit.wordBars}>{divider.label}</span></span></p> : null}
            <div className={styles.card}>
              <div className={styles.cardIdentity}>
                <div className={styles.cardHead}><Bone w={NAME_W[i % NAME_W.length] ?? 128} h={16} /><Bone w={48} h={14} /></div>
                <div className={styles.cardInfo}><Bone w={220} h={14} /></div>
              </div>
              <div className={styles.cardLines}>
                <div className={styles.cardInfo}><Bone w={200} h={14} /></div>
                <div className={styles.cardInfo}><Bone w={150} h={14} /></div>
              </div>
              <Bone w="100%" h={38} r="var(--om-radius-1)" />
              <Bone w="100%" h={1} r={0} />
              <div className={`${styles.cardFoot} ${styles.cardFootLead}`}>
                {/* (Vicky's pending calls 2026-11-25, R10-1) the stage as the page draws it now: a chip and its chevron on the foot's 36 */}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 36 }}><Bone w={76} h={20} r="var(--om-radius-1)" /><Bone w={20} h={20} r="var(--om-radius-1)" /></span>
                <span className={styles.cardMembers}><Bone w={24} h={24} r="50%" /><Bone w={24} h={24} r="var(--om-radius-1)" /></span>
              </div>
            </div>
            </Fragment>
          ))}
        </div>
      </div>
    </GhostSheet>
  )
}

/* Qanvast Ops › Leads bones — the Status column shows one or two 20px tags (931:49232 rows: Contacted · Return Processing · Approved + Refund …). */
const QV_NAME_W = [88, 76, 72, 100, 76, 92, 80]
const QV_TAG_W = [[74], [118], [112, 118], [62], [62], [50], [118]]

/**
 * Qanvast Ops › Leads (931:49232, spec design-source/context/lead-return/02-qanvast-ops.txt): header (title · Insights 110 ·
 * Add Lead 121 · kebab 36) · the 44px tab row (Leads · Credits · Reviews · Hangouts) · toolbar (pill 151 · Request Leads 133 ·
 * filter 36 · kebab 36) · table head 56 / rows 64 on the page's own tracks — the five data columns share the slack in the
 * mock's 240 · 132 · 138 · 158 · 115 proportions and Status holds its 369 (qanvast-leads.module.css .card), so the
 * PageReveal crossfade lands in place (design-source/context/page-checklist.md). Text bones are sized to the mock's runs.
 */
export function QanvastSkeleton() {
  return (
    <GhostSheet label="Loading Qanvast leads" l1>
      <div className={styles.header}>
        <Bone w={120} h={28} />
        {/* (the restore 2026-10-31, R-81 · R-82) New lead · Reports · ⋮, as the page draws them again (squares on a phone) */}
        <div className={styles.headerActions}>
          <span className={kit.desk}><Bone w={119} h={36} r="var(--om-radius-1)" /></span>
          <span className={kit.desk}><Bone w={109} h={36} r="var(--om-radius-1)" /></span>
          <span className={kit.phoneOnly}><Bone w={36} h={36} r="var(--om-radius-1)" /></span>
          <span className={kit.phoneOnly}><Bone w={36} h={36} r="var(--om-radius-1)" /></span>
          <Bone w={36} h={36} r="var(--om-radius-1)" />
        </div>
      </div>
      <div className={styles.tabs}>
        {[41, 56, 82, 54, 65].map((w, i) => <Bone key={i} w={w} h={20} />)}   {/* (one-home N-05) "Lead credits" · (parity map, CP-148) Studios after Leads */}
      </div>
      <div className={pageStyles.content}>
        <div className={styles.toolbar}>
          <Bone w={124} h={36} r="var(--om-radius-1)" />   {/* (the calm UI build 2026-10-27, 2-11) "All leads · n" */}
          <div className={styles.toolbarRight}>
            <span className={kit.desk}><Bone w={128} h={36} r="var(--om-radius-1)" /></span>   {/* (the restore 2026-10-31, R-83) Request leads — (the phone pass 2026-11-29, REG-7272) a phone's is the header ⋮'s row */}
            <span className={`${kit.slot} ${kit.search}`}><Bone w="100%" h={36} r="var(--om-radius-1)" /></span>
            <Bone w={36} h={36} r="var(--om-radius-1)" />
            <span className={kit.desk}><Bone w={36} h={36} r="var(--om-radius-1)" /></span>   {/* Column settings — a desk tool */}
          </div>
        </div>
        <div className={styles.tableWrap}>
          <div className={styles.headRow}>
            <span className={styles.col} style={{ flex: '240 0 240px' }}><Bone w={36} h={12} /></span>
            <span className={styles.col} style={{ flex: '132 0 132px' }}><Bone w={40} h={12} /></span>
            <span className={styles.col} style={{ flex: '138 0 138px' }}><Bone w={64} h={12} /></span>
            <span className={styles.col} style={{ flex: '158 0 158px' }}><Bone w={72} h={12} /></span>
            <span className={styles.col} style={{ flex: '115 0 115px' }}><Bone w={48} h={12} /></span>
            <span className={styles.col} style={{ flex: '1 0 369px' }}><Bone w={40} h={12} /></span>
          </div>
          {QV_NAME_W.map((w, i) => (
            <div key={i} className={styles.row}>
              <span className={`${styles.col} ${styles.nameCol}`} style={{ flex: '240 0 240px' }}>
                <Bone w={w} h={14} /><Bone w={64} h={10} />
              </span>
              <span className={styles.col} style={{ flex: '132 0 132px' }}><Bone w={28} h={14} /></span>
              <span className={styles.col} style={{ flex: '138 0 138px' }}><Bone w={48} h={14} /></span>
              <span className={styles.col} style={{ flex: '158 0 158px' }}><Bone w={76} h={14} /></span>
              <span className={styles.col} style={{ flex: '115 0 115px' }}><Bone w={64} h={14} /></span>
              <span className={styles.col} style={{ flex: '1 0 369px', gap: 'var(--om-spacing-2)' }}>
                {(QV_TAG_W[i] ?? [74]).map((tw, j) => <Bone key={j} w={tw} h={20} r="var(--om-radius-1)" />)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </GhostSheet>
  )
}

/** Lead Import History (779:20147): back + crumb/title, two buttons, section toolbar, 44px rows. */
export function ImportsSkeleton() {
  return (
    <GhostSheet label="Loading import history">
      <div className={styles.header}>
        <Bone w={24} h={24} r={12} />
        <span className={styles.titleBlock}><Bone w={48} h={10} /><Bone w={196} h={22} /></span>
        <div className={styles.headerActions}>
          {/* (the phone pass 2026-11-29, REG-7269) a phone draws Download the template · Import leads as two squares on the title's line */}
          <span className={kit.desk}><Bone w={188} h={36} r="var(--om-radius-1)" /></span>
          <span className={kit.desk}><Bone w={104} h={36} r="var(--om-radius-1)" /></span>
          <span className={kit.phoneOnly}><Bone w={36} h={36} r="var(--om-radius-1)" /></span>
          <span className={kit.phoneOnly}><Bone w={36} h={36} r="var(--om-radius-1)" /></span>
        </div>
      </div>
      <div className={pageStyles.content}>
        <div className={styles.toolbar}>
          <Bone w={164} h={20} />
          <div className={styles.toolbarRight}>
            <Bone w={280} h={36} r="var(--om-radius-1)" className={styles.searchGrow} />
            {/* (pending modules S05) no Filters button — the page has none */}
          </div>
        </div>
        <div className={styles.tableWrap}>
          <div className={styles.tableInner} data-min="1316">
          <div className={styles.headRow}>
            <span className={styles.col} style={{ flex: '141 0 141px' }}><Bone w={40} h={12} /></span>
            <span className={styles.col} style={{ flex: '285 0 285px' }}><Bone w={64} h={12} /></span>
            <span className={styles.col} style={{ flex: '118 0 118px' }}><Bone w={64} h={12} /></span>
            <span className={styles.col} style={{ flex: '142 0 142px' }}><Bone w={88} h={12} /></span>
            <span className={styles.col} style={{ flex: '396 0 396px' }}><Bone w={72} h={12} /></span>
            <span className={styles.col} style={{ flex: '234 0 234px' }}><Bone w={56} h={12} /></span>
          </div>
          {FILE_W.map((w, i) => (
            <div key={i} className={`${styles.row} ${styles.rowShort}`}>
              <span className={styles.col} style={{ flex: '141 0 141px' }}><Bone w={80} h={14} /></span>
              <span className={styles.col} style={{ flex: '285 0 285px' }}><Bone w={w} h={14} /></span>
              <span className={styles.col} style={{ flex: '118 0 118px' }}><Bone w={24} h={14} /></span>
              <span className={styles.col} style={{ flex: '142 0 142px' }}><Bone w={24} h={14} /></span>
              <span className={styles.col} style={{ flex: '396 0 396px' }}><Bone w={ERR_W[i] ?? 72} h={14} /></span>
              <span className={styles.col} style={{ flex: '234 0 234px' }}><Bone w={i % 2 ? 160 : 12} h={14} /></span>
            </div>
          ))}
          </div>
        </div>
      </div>
    </GhostSheet>
  )
}

