'use client'

import { Fragment, useSyncExternalStore, type ReactNode } from 'react'
import { Slot, Words, cycle, deskOnly, phoneOnly } from '@/components/shell/ghost-kit'
import { Bone } from '@/components/shell/skeleton'
import { useFirstRunShape, useSeedFlag, useSeedFlags, useViewerShape } from '@/lib/ghost-shape'
import { useJourney } from '@/components/leads/journey-context'
import { useCountPref } from '@/lib/prefs'
import { CARD_LABEL, cardsFor, needWords, type DashCardKey } from '@/lib/dashboard/frame'
import { arrangeFromSeed, lineOrders, movableOf, type DashColumns } from '@/lib/dashboard/arrange'
import { INBOX_SHOWN, INBOX_SHOWN_PHONE } from '@/lib/dashboard/inbox'
import { profitLabel, pulseKeysFor, pulseLabel, pulseShapeOf, type PulseKey } from '@/lib/dashboard/pulse'
/* (the calm pass) the five cards' ghosts are lane C3's own, on the cards' own classes; Needs you's is drawn below on lane C2's */
import { DAY_ACTS_SAMPLE, DAY_SHOWN_GHOST, DayGhost, PipelineGhost, ProjectsGhost, SiteGhost, TeamGhost } from './cards/card-ghosts'
import { decodeDayActs } from '@/lib/dashboard/cards'
import cc from './cards/cards.module.css'
import inbox from './inbox/inbox.module.css'
import { Icon } from '@/components/om/icon'
import overview from '@/components/projects/project-overview.module.css'
import chips from '@/components/om/chips.module.css'
import rail from '@/components/om/chip-rail.module.css'
import { MaisonDockGhost } from '@/components/maison-ai/dock/maison-dock'
import pageStyles from '@/app/leads/leads.module.css'
import tile from '@/components/om/stat-tile.module.css'
import styles from './dashboard.module.css'

/** What the page leaves for its next loader (per browser, written as the page leaves — app's `DashboardView`): the Needs you rows it drew, the
    news its greeting had (`om.shape.dashboard.since.first` = none). The loader and the reveal both read it, so they are one ghost (REG-708). */
export const NEEDS_COUNT_KEY = 'om.count.dashboard.needs'
export const SINCE_SHAPE = 'dashboard.since'
export const SINCE_COUNT_KEY = 'om.count.dashboard.since'
/** …and each card's rows (Your day's today, the project lines, the team lines, the contractors' line, the site photos). */
export const CARD_COUNT_KEYS = { day: 'om.count.dashboard.day', week: 'om.count.dashboard.week', projects: 'om.count.dashboard.projects', team: 'om.count.dashboard.team', crew: 'om.count.dashboard.crew', site: 'om.count.dashboard.site',
  /* (the close-out round 2026-10-31, dash-d1) Your day's rows' actions (`encodeDayActs`) and whether they kept a ⋮ column */
  dayActs: 'om.count.dashboard.day.acts', dayMenus: 'om.count.dashboard.day.menus',
  /* (the sales demo 2026-12-02, dash-d1) Pipeline's going-quiet count: its line is a door with leads going quiet, a plain "Nothing going quiet" without */
  pipelineQuiet: 'om.count.dashboard.pipeline.quiet',
  /* (r19 regression 2026-12-03 — REG-8191) Needs you's approvals: the band ("Approvals · n") draws every one, past the card's row limit */
  needsOk: 'om.count.dashboard.needs.ok',
  /* …and the greeting's line on a phone: which of its pieces started a line of their own — (the restore 2026-10-31, R-06) 1 + 1 the count,
     + 2 the news */
  helloBreaks: 'om.count.dashboard.hello.breaks.phone' } as const
/** Each figure's words of the demo's lengths (never shown — the kit hides the letters), so a value and a caption wrap where the page's do. */
const PULSE_VALUE: Record<PulseKey, string> = { leads: '4', sales: 'S$ 121.1K', response: '26 hours', owed: 'S$ 34.8K', coming: 'S$ 648', profit: 'S$ 47.5K', owe: 'S$ 9.1K', gst: 'S$ 362', projects: '3', commission: 'S$ 1.2K' }
const PULSE_LINE: Record<PulseKey, string> = {
  leads: '4 from Hangout · 1 from Website', sales: '2 of 30 leads · 7%\u00a0win\u00a0rate', response: 'Usually 26 hours · aim for 8 hours', owed: '3 invoices · S$ 34.2K overdue',
  coming: '1 invoice due · 1 this week', profit: 'on S$ 50.8K billed · 2\u00a0projects still missing costs', owe: 'S$ 9K overdue · 5 balances to pay',
  gst: 'To pay', projects: '2 need your attention', commission: 'on 1 project',
}
/** Profit's label names its month by the studio's clock ("Profit · October") — the loader's server and the browser read the same clock. */
const monthLabel = () => profitLabel(Date.now())
const still = () => () => {}
/** The Whole studio · Just me track's width (measured on the page at 1440). */
const TRACK_W = 214

/**
 * (pending modules S22 · REG-708; the Dashboard redesigned, 2026-10-26 — lane D1; **the calm pass 2026-10-26 — lane C1**) The Dashboard's ghost —
 * drawn by `app/dashboard/(home)/loading.tsx` and handed to the page's `PageReveal`, the same one in both, on the page's own boxes (the frame's
 * slots, so it lays out as the page does at every width: two stacks at a desk and a tablet held sideways, one column in reading order upright
 * and on a phone, Pulse after Needs you there): the grey page; the greeting — its title, its one line, an Owner's or Admin's Studio / Mine track
 * and ⋮; the role's Pulse figures as white cards on the house tile's own classes (its label, value, caption and the one quiet visual each draws);
 * and the role's cards minus those the member hid (Needs you · Your day · On site on the left, Pipeline · Projects · Team load on the right),
 * as many rows as the page drew last time; and the docked pill (lane C4's `MaisonDockGhost`, in the page's flow as the dock is). Which cards, is the viewer's (the shell's seed, lib/ghost-shapes.server.ts: the
 * role, the cards they hid, whether Projects, Team load and On site have something to draw), never remembered per browser — View as changes it.
 */
export function DashboardGhost({ order }: {
  /** (the calm Dashboard 2026-11-21 — Arrange cards) The page's reveal knows the member's order; the loader reads it from the shell's seed. */
  order?: { columns: DashColumns; line: DashCardKey[] }
} = {}) {
  const runs = useSeedFlag('role.runs', false)
  const accounting = useViewerShape('role.accounting')
  const { stages: journey } = useJourney()   // (lead stages 2026-11-04 — REG-5023) Pipeline's bars, as the page draws them
  const marketing = useViewerShape('role.marketing')
  const manager = useSeedFlag('dashboard.manager', false)
  const costs = useSeedFlag('role.costs', true)
  const team = useSeedFlag('dashboard.team', false)
  const site = useSeedFlag('dashboard.updates', false)
  const quiet = useSeedFlag('dashboard.quiet', false)
  const hid = { pulse: useSeedFlag('dashboard.hidden.pulse', false), day: useSeedFlag('dashboard.hidden.day', false), pipeline: useSeedFlag('dashboard.hidden.pipeline', false), projects: useSeedFlag('dashboard.hidden.projects', false), team: useSeedFlag('dashboard.hidden.team', false), site: useSeedFlag('dashboard.hidden.site', false) } as Record<string, boolean>
  const noSince = useFirstRunShape(SINCE_SHAPE)
  const needs = useCountPref(NEEDS_COUNT_KEY, quiet ? 0 : INBOX_SHOWN)
  const needsOk = useCountPref(CARD_COUNT_KEYS.needsOk, 0)
  const projectsShown = useSeedFlag('dashboard.projects', true)
  /* Your day: the rows the page drew last time; a browser that hasn't seen it yet reads the shell's seed (the week has something, or not) */
  const weekSeed = useSeedFlag('dashboard.week', true)
  const dayRows = useCountPref(CARD_COUNT_KEYS.day, weekSeed ? (accounting ? 2 : 4) : 0)   /* (the sales demo 2026-12-02) the rebuilt demo's day holds four */
  const weekQuiet = useCountPref(CARD_COUNT_KEYS.week, weekSeed ? 1 : 0) === 0
  /* (the close-out round 2026-10-31, dash-d1) …and each row's one action as the page drew it — a meeting past its time has no Directions, so its
     words take the room and a phone's row is a line shorter; a browser that hasn't seen the page draws the demo morning's (`DAY_ACTS_SAMPLE`) */
  const dayActs = decodeDayActs(useCountPref(CARD_COUNT_KEYS.dayActs, DAY_ACTS_SAMPLE), DAY_SHOWN_GHOST)
  const dayMenus = useCountPref(CARD_COUNT_KEYS.dayMenus, 1) > 0
  const quietLeads = useCountPref(CARD_COUNT_KEYS.pipelineQuiet, 0)   // the rebuilt demo has none going quiet
  /* the demo morning's: the news alone on the second line — (Vicky's fixes 2026-11-26) "Things need your attention" shares the day's line on a
     390 phone again, as the figure's sentence did (REG-6602's longer "Some things …" had put each on a line of its own) */
  const helloBreaks = useCountPref(CARD_COUNT_KEYS.helloBreaks, 3) - 1
  /* (REG-6602) a piece that started a line of its own on the page's phone line last time: a line break before it there (an empty block at ≤767,
     nothing wider) — never the piece itself turned into a block, which also pushed the NEXT piece down ("the sentence on line 2, the news after
     it" drew three lines) */
  const breakBefore = <>{' '}<span className={styles.helloSinceWrap} aria-hidden /></>
  const projectRows = useCountPref(CARD_COUNT_KEYS.projects, 4)
  const teamRows = useCountPref(CARD_COUNT_KEYS.team, 5)
  const crew = useCountPref(CARD_COUNT_KEYS.crew, 1) > 0
  const siteTiles = useCountPref(CARD_COUNT_KEYS.site, 2)
  const profitWords = useSyncExternalStore(still, monthLabel, monthLabel)
  const role = accounting ? 'Accounting' : marketing ? 'Marketing' : runs ? 'Owner' : manager ? 'Manager' : 'Designer'
  const cards = cardsFor(role).filter((k) => !hid[k] && (k !== 'team' || team) && (k !== 'site' || site))
  const pulse = cards.includes('pulse') ? pulseKeysFor(role, { profit: runs && costs }) : []
  const on = (k: DashCardKey) => cards.includes(k)
  const slot = (key: string, node: ReactNode) => <div className={styles.slot} data-slot={key}>{node}</div>
  /* (the calm Dashboard 2026-11-21 — Arrange cards) the cards where the member put them: the page's order, else the shell's seed of it (the
     studio's own when they never changed it) — each column in turn at a desk, the one column by CSS order */
  const seeded = arrangeFromSeed(useSeedFlags(), cardsFor(role))
  const { columns, line } = order ?? seeded
  const orders = lineOrders(line)
  const draws = (k: DashCardKey) => k === 'needs' || (k === 'pipeline' ? on(k) && !quiet : k === 'projects' ? on(k) && projectsShown : on(k))
  /* Needs your attention's ⋮ holds its moves once another card is on the page (card-frame.tsx): its tools' room at a desk is two then */
  const needsMenu = movableOf(cards).some((k) => k !== 'needs' && draws(k))
  const ghostOf = (k: DashCardKey): ReactNode => {
    if (!draws(k)) return null
    const node = k === 'needs' ? <NeedsGhost rows={needs} ok={needsOk} menu={needsMenu} />
      : k === 'day' ? <DayGhost rows={dayRows} quietWeek={weekQuiet} acts={dayActs} menus={dayMenus} />
      : k === 'site' ? <SiteGhost tiles={siteTiles} />
      : k === 'pipeline' ? <PipelineGhost quietDoor={runs} quiet={quietLeads} journey={journey} />
      : k === 'projects' ? <ProjectsGhost rows={projectRows} />
      : k === 'team' ? <TeamGhost rows={teamRows} crew={crew} /> : null
    return <div key={k} className={styles.slot} data-slot={k} style={{ ['--slot-order' as string]: orders[k] }}>{node}</div>
  }
  return (
    <div className={`${pageStyles.body} ${styles.page}`} aria-hidden data-om-l1-header data-maison-dock-ghost="">
      {/* (r19 regression 2026-12-04, REG-8470) `data-maison-dock-ghost`: the loader's mark that the Dashboard's Ask rests at the page's end — the phone's
          dock keeps the ✦'s room from the first paint (mobile-nav.module.css), so nothing jumps when the page's script runs */}
      <div className={styles.content}>
        {slot('greeting', (
          <div className={styles.hello}>
            <div className={styles.helloText}>
              {/* the title and its line in the greeting's own classes, words of the demo's length — so they wrap where the page's do */}
              <Words as="h2" className={styles.helloTitle}>Good evening, Dane</Words>
              {/* the day, the count and the link each kept whole, as the page keeps them (no-break spaces; a dot clings to the words before it) —
                  (the restore 2026-10-31, R-06) the count back on the line. (the close-out round 2026-10-31, dash-d1) on a phone a piece takes the
                  next line where the page's did last time. (REG-6602) the count's sentence without its figure, as the page says it now */}
              <p className={styles.helloLine}>
                <Words>{'Monday\u00a026\u00a0October\u00a0·'}</Words>{helloBreaks & 1 ? breakBefore : ' '}
                <Words className={styles.helloNeeds}>{`${needWords(needs).replace(/ /g, '\u00a0')}${noSince ? '' : '\u00a0·'}`}</Words>
                {/* (REG-6602) the news after the sentence on the same line, held there as the page's was (no break, kept whole) — the line is full
                    on a phone now, and the ghost's few pixels more no longer push it to a third line */}
                {noSince ? null : <>{helloBreaks & 2 ? breakBefore : '\u00a0'}<Words className={helloBreaks & 2 ? undefined : styles.helloDate}>{'4\u00a0new\u00a0since\u00a0Friday'}</Words></>}
              </p>
            </div>
            <div className={styles.helloEnd} data-switch={runs ? '' : undefined}>
              {/* Studio / Mine: the track's own box (its height is the page's `--dash-track-h`: 40, 44 on touch) */}
              {/* (the calm UI build 2026-10-27) "Whole studio · Just me" — (the restore 2026-10-31, R-03) at every width again, on a phone its own row
                  — (the phone pass 2026-11-29, REG-7260) left under the words, the ⋮ at the row's end, as the page draws them */}
              {runs ? <Bone w={TRACK_W} r={8} style={{ height: 'var(--dash-track-h)' }} /> : null}
              <span className={styles.dashMenu}><Slot kind="icon" /></span>
            </div>
          </div>
        ))}
        {pulse.length ? slot('pulse', (
          <div className={styles.pulse}>
            <div className={styles.pulseTiles} style={{ ['--pulse-n' as string]: pulse.length }}>
              {pulse.map((k) => (
                <div key={k} className={styles.figure}>
                  {/* the house tile's card look: its label, its value and its caption as words in the tile's own classes, its one visual's box */}
                  <div className={tile.tile} data-look="card">
                    <Words className={tile.label}>{k === 'profit' ? profitWords : pulseLabel(k, role)}</Words>
                    <Words className={tile.value}>{PULSE_VALUE[k]}</Words>
                    {pulseShapeOf(k, role) === 'aging' ? <span className={tile.agingWrap}><span className={tile.aging}><Bone w="100%" h={6} /></span></span> : null}
                    <span className={tile.foot}>
                      <Words className={tile.help}>{k === 'leads' && role === 'Designer' ? '1 added this week' : PULSE_LINE[k]}</Words>
                      {pulseShapeOf(k, role) === 'spark' ? <Bone w={88} h={28} r={4} /> : null}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )) : null}
        <div className={styles.grid}>
          <div className={styles.act}>{columns.act.map(ghostOf)}</div>
          <div className={styles.glance}>{columns.glance.map(ghostOf)}</div>
        </div>
      </div>
      {/* the docked Maison AI at rest — lane C4's own ghost (the pill), the body's last child as the page's dock is */}
      <MaisonDockGhost />
    </div>
  )
}

/** Needs you's words of the demo's lengths (never shown — the kit hides the letters). */
/* (r19 regression 2026-12-03 — REG-8191) the demo's eight approvals, as the band draws them all on a phone too: their words, so the ghost's rows wrap where the page's do */
const NEEDS_TITLES = ['“Feature wall panels have arrived”', 'Stone & Tile Masonry Pte Ltd · PO-2026-008', 'Germaine’s expense: Grab to site — tile selection with Benjamin', 'Bright Spark Electrical · Bill EL-2207',
  'Sarah wants “Skirting, PVC 80 mm” in the Price book', 'Michelle Sim asks for 7 days more on Carpentry fabrication', 'Michelle asks for 5% commission', '1 template waits for your approval']
const NEEDS_CAPTIONS = ['Benjamin Han · from Germaine · yesterday', 'Benjamin Han · from Germaine · 25 Nov', 'Benjamin Han · 24 Nov', 'Benjamin Han · from Priya · 2 days ago',
  'waiting 21 days · Flooring · S$ 5 / ft run', 'Ryan D’Souza · To end it Sat 19 Dec', 'Ryan D’Souza · 10 days ago', 'Settings › Templates']
/** …and their amounts (a row with none has none): beside the words on a wide card, leading the caption on a narrow one (C2's `capAmount`) */
const NEEDS_AMOUNTS: (string | null)[] = [null, 'S$ 5,530', 'S$ 39', 'S$ 6,104', null, null, null, null]
/** …and their verbs, the house Row's text buttons (2026-10-27): their words, at the slot's end */
/* (the calm UI build 2026-10-27) the page's words: one verb for a yes, the tabs Approvals · Clients waiting · Overdue */
const NEEDS_VERBS = ['Approve', 'Approve', 'Approve', 'Approve', 'Approve', 'Approve', 'Review', 'Review']
const NEEDS_TABS = ['All', 'Overdue · 2', 'Approvals · 8', 'Clients waiting · 5']   // (Overdue again 2026-11-25, REG-6511) Overdue — (r19 regression 2026-12-03 — REG-8205) the page's order, All · Overdue · Approvals · Clients waiting, in its "Title · n" words

/**
 * (the calm pass 2026-10-26 — lane C2's Needs you, drawn on its own classes) Needs you's ghost, the page's markup with bones in it: lane C3's card
 * frame and head (the title and its count, the tabs as the head's one right thing — on a phone the tabs take the body's first line — the ✦'s room
 * at a desk, a finger's ⋮), its body uninset (Needs you pads its own), then `rows` rows on the house Row's classes and C2's (INBOX_SHOWN at a desk,
 * INBOX_SHOWN_PHONE on a phone): the glyph's square, a title line and a caption line (the demo's own words, so they wrap where the page's do on
 * touch), the amount where the row has one (leading the caption on a narrow card), the verb's words (the house Row's text button) and the
 * ⋮'s room — no rules between them — and "Show all n" as the text link under them.
 */
/** (r19 regression 2026-12-03 — REG-8191) The compact ApprovalMark's stand-in: its 24 box and, inside, its 16 glyph's line (an empty box sets the
    caption's line from its foot, 2 taller a row on a phone — 16 over the band's eight), so the caption wraps and stands as the page's does. */
function MarkGhost() {
  return (
    <span className={inbox.markGhost}>
      <Bone w={24} h={24} r={4} className={inbox.markGhostBox} />
      <span className={inbox.markGhostGlyph}><Icon name="approval" size={16} weight={400} /></span>
    </span>
  )
}

function NeedsGhost({ rows, ok = 0, menu = false }: { rows: number; /** (r19 regression 2026-12-03 — REG-8191) the approvals the page's band drew whole */ ok?: number; /** (the calm Dashboard 2026-11-21) its ⋮ holds Move up · Move down · Move to the other column */ menu?: boolean }) {
  /* (r19 regression 2026-12-03 — REG-8191) the Approvals band never folds: its head, then every approval, the limit counting only what follows (a rule
     between) — as the page draws it (needs-inbox.tsx), at a desk and on a phone */
  const okN = Math.min(ok, rows)
  const n = Math.min(rows, Math.max(INBOX_SHOWN, okN)), phoneN = Math.min(rows, Math.max(INBOX_SHOWN_PHONE, okN))
  const tabs = (
    <div className={`${rail.wrap} ${inbox.tabsRail}`}>
      <div className={rail.rail}>
        <div className={rail.track}>
          <span className={`${chips.chips} ${inbox.tabs}`}>
            {NEEDS_TABS.map((w, i) => <span key={w} role="radio" aria-checked={i === 0} className={chips.chip} data-selected={i === 0 ? '' : undefined}><Words>{w}</Words></span>)}
          </span>
        </div>
      </div>
    </div>
  )
  return (
    <div data-card="needs" className={inbox.host}>
      <div data-card="needs" className={cc.frame}>
        <section className={cc.card}>
          <div className={cc.head}>
            <span className={cc.headTitle}><Words className={cc.headName}>{CARD_LABEL.needs}</Words>{n ? <Words className={cc.headCount}>27</Words> : null}</span>
            {n ? <div className={`${cc.headRight} ${deskOnly}`}>{tabs}</div> : null}
            {/* the ✦'s room at a desk (Needs your attention never hides — (the calm Dashboard 2026-11-21) its ⋮ is there once it can move), a
                finger's ⋮ — (the restore 2026-10-31, R-01 · R-02) */}
            <span className={`${cc.tools} ${cc.ghostDesk}`}><Bone w={24} h={24} r={4} />{menu ? <Bone w={24} h={24} r={4} /> : null}</span>
            <span className={`${cc.tools} ${cc.ghostTouch}`} data-touch=""><Bone w={24} h={24} r={4} /></span>
          </div>
          <div className={cc.body}>
            <div className={`${overview.body} ${inbox.body}`}>
              {n ? <div className={`${inbox.tabsLine} ${phoneOnly}`}>{tabs}</div> : null}
              {n ? (
                <div className={`${overview.group} ${inbox.list}`}>
                  {okN ? <p className={inbox.bandHead}><Words>{`Approvals · ${okN}`}</Words></p> : null}
                  {Array.from({ length: n }, (_, i) => (
                    <Fragment key={i}>
                    {okN && i === okN ? <div className={i >= phoneN ? `${inbox.bandRule} ${deskOnly}` : inbox.bandRule} role="separator" /> : null}
                    <div className={i >= phoneN ? `${inbox.item} ${deskOnly}` : inbox.item}>
                      <div className={`${overview.row} ${inbox.row}`} data-split="" data-two="">
                        {/* the words' own box is the row's link on the page (a phone gives it the row's width — C2's `> a`): an anchor with no address here */}
                        <a className={overview.rowMain}>
                          <Bone w={32} h={32} r={8} />
                          <span className={overview.label}>
                            <span className={overview.two}>
                              <span className={overview.name}><Words className={inbox.title}>{cycle(NEEDS_TITLES, i)}</Words></span>
                              <span className={overview.till}><span className={inbox.caption}>{i < okN ? <span className={inbox.markLead}><MarkGhost /></span> : null}{cycle(NEEDS_AMOUNTS, i) ? <Words className={inbox.capAmount}>{`${cycle(NEEDS_AMOUNTS, i)} · `}</Words> : null}<Words>{cycle(NEEDS_CAPTIONS, i)}</Words></span></span>
                            </span>
                            {cycle(NEEDS_AMOUNTS, i) ? <span className={overview.meta}><Words className={inbox.amount}>{cycle(NEEDS_AMOUNTS, i)!}</Words></span> : null}
                          </span>
                        </a>
                        <span className={overview.rowActions} data-row-actions=""><span className={overview.rowAction}><span className={styles.needsVerb}><Words className={styles.needsVerbWords}>{cycle(NEEDS_VERBS, i)}</Words></span></span></span>
                        <span className={inbox.end}><span className={inbox.more}><Slot kind="icon" /></span></span>
                      </div>
                    </div>
                    </Fragment>
                  ))}
                </div>
              ) : (
                <div className={inbox.caught}><Bone w={32} h={32} r={8} /><span className={inbox.caughtWords}><Words className={inbox.caughtTitle}>You’re all caught up</Words><Words className={inbox.caughtNext}>Next: Site visit · Benjamin Han</Words></span></div>
              )}
              {rows > phoneN ? <div className={rows > n ? inbox.foot : `${inbox.foot} ${phoneOnly}`}><Words className={inbox.link}>See all</Words></div> : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
