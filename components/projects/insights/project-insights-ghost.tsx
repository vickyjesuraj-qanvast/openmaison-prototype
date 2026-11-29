'use client'

import { GhostChips, GhostTable, Line, Slot, Words, deskOnly } from '@/components/shell/ghost-kit'
import { PhoneRangeBarGhost } from '@/components/company/reports/phone-range-bar'
import { MEDIANS_NOTE } from '@/lib/leads/tat'
import { INSIGHT_RANGES } from '@/lib/projects/insights-model'
import { StatTiles } from '@/components/om/stat-tile'
import { MEMBER_GHOST_CELL } from '@/components/leads/insights/insights-ghost'
import { useFlagPref } from '@/lib/prefs'
import tile from '@/components/om/stat-tile.module.css'
import styles from './insights.module.css'

const TILES = ['Projects started', 'Completed', 'Project length', 'Late milestones', 'Days to get paid'] as const   // (the calm UI build 2026-10-27, 5-09) the page's tile words
/** (R10-3) the tiles' captions as the page words them (project-insights-view.tsx), figures of the demo's shape — for their wrap */
const HELP_SHAPE = ['Started in this range', 'Completed in this range', 'Usually · average 50 days · 1 project', 'Finished late, of 11 finished in this range', 'Usually, from sent to paid in full · 8 invoices'] as const

/**
 * (REG-708, gaps build I) Projects › Insights' own ghost — the page's layout on its own classes: the L2 header (Projects / Insights), the
 * range chips and the scope line, the tiles in their own words (Collection days for whoever saw money here last), By team member and its
 * table, the footnote. The route's `loading.tsx` and the page's PageReveal draw this same one.
 * (REG-1361) Company › Reports › Projects: the body only — the Reports ghost draws Company's frame round it.
 * (parity P-30 · P-31 · P-32 · P-35 · Q-20) the house tile row, the caption and Export at the bar's right, the waiting chip (for whoever saw one
 * here last), and the lead ghost's Member cell — avatar, name, role (it drew the avatar alone).
 */
export function ProjectInsightsGhost({ money }: { money?: boolean }) {
  const [seen] = useFlagPref('om.shape.project-insights.money', true)
  const [waiting] = useFlagPref('om.shape.project-insights.waiting', true)
  const withMoney = money ?? seen
  const tiles = withMoney ? TILES : TILES.slice(0, 4)
  return (
      <>
        {/* (the restore 2026-10-31 — R-298 · R-310) the range chips, the scope line and Export, as the page draws them again */}
        <PhoneRangeBarGhost lines={2} />   {/* (the phone pass 2026-11-29 — REG-7328) a phone's one row */}
        <div className={`${styles.bar} ${deskOnly}`}>
          <GhostChips labels={INSIGHT_RANGES.map((r) => r.label)} rail />   {/* (pending modules S17) the chips' own widths: they wrapped to two rows on a phone */}
          <span className={styles.barEnd}><Line w={300} lh={16} h={10} /><Slot kind="btn" w={104} /></span>
        </div>
        <StatTiles className={styles.tiles}>
          {tiles.map((l, i) => (
            <div key={l} className={tile.tile} data-size="compact">
              <Words className={tile.label}>{l}</Words>
              <Line w={i < 2 || i === 3 ? 14 : 56} lh={null} h={20} className={tile.ghostValue} />
              <Words className={tile.help}>{HELP_SHAPE[i]!}</Words>   {/* (Vicky's pending calls 2026-11-25, R10-3) the caption in the tile's own class, a sentence of the page's shape — it wraps where the page's does at the tile's 14 on a tablet and a phone */}
            </div>
          ))}
        </StatTiles>
        {waiting ? <div className={styles.awaiting}><Slot kind="chip" w={150} /></div> : null}
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <div><Words className={styles.sectionTitle}>By member</Words><Words className={styles.sectionHelp}>A project counts for everyone on its team · Running is against each person’s capacity</Words></div>
            <Slot kind="icon" desk />
          </div>
          <GhostTable head={56} row={64} rows={4} phone={{ card: 210, lines: 5 }}   /* (pending modules S39) 210: the card as it stands since the row rule left the cards */ cols={[
            { basis: 220, grow: 220, head: 52, cell: MEMBER_GHOST_CELL },
            { basis: 176, grow: 176, head: 52, cell: [36, 96] },
            { basis: 104, grow: 104, head: 48, cell: 10 },
            { basis: 120, grow: 120, head: 64, cell: 10 },
            { basis: 176, grow: 176, head: 112, cell: [48, 96] },
            { basis: 160, grow: 160, head: 100, cell: 16 },
          ]} />
        </section>
        <Words as="p" className={styles.foot}>{`${MEDIANS_NOTE} A milestone finished late when it was done after its planned last day; one still open past it is overdue.`}</Words>   {/* (the restore 2026-10-31 — R-299) */}
      </>
  )
}
