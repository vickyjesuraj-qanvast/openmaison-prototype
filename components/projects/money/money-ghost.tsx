import { NeedsGhost } from '@/components/projects/overview/tab-top'   // (the consistency round 2026-11-25, A3-23) the Needs card's own ghost
import { projectPageOf } from '@/lib/menu/model'   // (the standard page 2026-11-25)
import ov from '@/components/projects/project-overview.module.css'
import { Bone } from '@/components/shell/skeleton'
import { useSeedFlag } from '@/lib/ghost-shape'   // (pending modules S41b-1)
import { Line, Slot, Words, cycle, type Col, type PhoneRows } from '@/components/shell/ghost-kit'
import { MoneyGhostTable } from '@/components/finance/money-ghost-table'
import plan from '@/components/company/plan/plan.module.css'
import { StatTiles } from '@/components/om/stat-tile'
import tile from '@/components/om/stat-tile.module.css'
import styles from './money.module.css'

/** One list of the tab on the CreditsTable's own classes: its title and help over the table's head and rows (cards on a phone). */
function Section({ title, help, cols, tablet, rows, phone, tools = 1, list }: { title: string; help: string; cols: Col[]; /** (Projects on the move 2026-11-02, P-18) the tablet's set, by place */ tablet: number[]; rows: number; phone: PhoneRows; tools?: number; list: 'billing' | 'costs' }) {
  return (
    <section className={styles.list} data-list={list}>
      <section className={plan.section}>
        <div className={plan.sectionHead}>
          <div className={plan.sectionTitles}><Words as="h2" className={plan.sectionTitle}>{title}</Words><Words className={plan.sectionHelp}>{help}</Words></div>
          <div className={plan.sectionTools}>{tools > 1 ? <Slot kind="chip" w={cycle([44, 132, 64, 84], 0)} /> : null}<Slot kind="icon" desk /></div>
        </div>
        <MoneyGhostTable cols={cols} tablet={tablet} rows={rows} phone={phone} />
      </section>
    </section>
  )
}

/* (Projects on the move 2026-11-02, P-16) a phone's money cards (Finance's FinanceCards): the name and amount, the facts, a note, the status, the
   verb's 44 foot — as tall as the page's */
const BILL_CARD: PhoneRows = { card: 232, lines: 5 }
const COST_CARD: PhoneRows = { card: 220, lines: 5 }
const stack = (w: number[]) => (r: number) => [cycle(w, r), 60] as [number, number]
/** (the Projects polish 2026-11-26 — REG-6781) a list's Next step column as the page mostly draws it: the ⋮'s width, no head words, nothing at rest
    (billing-section.tsx `fitNext` — every verb is Needs your attention’s) */
const QUIET_NEXT_COL: Col = { basis: 84, head: null, cell: null }
/** (Contracts on the move, C4 — C-14) a tile's help line is 16 tall on a desk and 20 where a finger reads it at 14 (money.module.css `--tile-help-lh`) */
const HELP_LH = { height: 'var(--tile-help-lh, 16px)' }

/**
 * (REG-708, Projects round 5) The Money tab's ghost — the tab's own layout, drawn through components/projects/project-ghost.tsx by the route's
 * loader and the page's PageReveal. (simplify S-07) Redrawn for the four regions: the head ("Money" · New ▾), Needs you (its heading and rows —
 * `band`, the remembered shape `lead.{id}.money`: the tab last opened with something waiting), the three tiles (To collect with its bar ·
 * To pay · Profit), the phone's Billing · Costs switch (≤767 only, as the real one), then Billing (Stage · Amount · Invoice · Paid · Next step)
 * and Costs (What · Kind · Amount · Paid · Status · Next step). At 768 the tiles stay one row (StatTiles' rule); at 390 the lists are cards.
 */
export function MoneyGhost({ band = false }: { /** (fix-D, D-39) the tab opens with Needs you rows — its heading and two rows are kept for them */ band?: boolean }) {
  /* (pending modules S41b-1) three tiles for whoever sees the books' profit (To collect · To pay · Profit), else two (To collect · To pay, or a
     Designer's Contract value) — the page's own count */
  const runs = useSeedFlag('role.runs', false), keeper = useSeedFlag('role.accounting', false)
  const books = runs || keeper
  const costs = useSeedFlag('role.costs', true)
  const tiles = books && costs ? [0, 1, 2] : [0, 1]
  const tops = projectPageOf() === 'schedule'   // (the standard page 2026-11-25) the studio's page, as the shell installed it
  return (
    <div className={styles.tab} aria-hidden>
      {/* (the consistency round 2026-11-25, A1-22 · A3-23) no title — the contract's line opens the tab, New ▾ at its right; under a finger the line is
          its short list of rows, as the page draws it; then the Needs card (the tops' card, its rows) */}
      <div className={styles.head}>
        <div className={styles.bar}>
          {/* (the standard page 2026-11-25) the contract's line is Schedule first's top — OpenMaison's standard page has none (an empty start, as the page) */}
          {tops ? <>
          <p className={`${styles.contractHead} ${styles.ghostContractDesk}`}><Line w={costs || books ? 560 : 420} lh={20} h={12} /></p>
          <p className={`${styles.contractHead} ${styles.ghostContractList}`}>{[160, 220, 150, 170].map((w, i) => <Line key={i} w={w} lh={44} h={12} />)}</p>
          </> : <Words as="h2" className={styles.title}>Payments</Words>}   {/* (the Projects polish 2026-11-26 — REG-6780) the standard page's title, as the page */}
          <span className={styles.actions}><Slot kind="btnFold" w={96} /></span>
        </div>
      </div>
      {band ? <div className={ov.tabTop}><NeedsGhost rows={3} title="Needs your attention" more /></div> : null}
      {/* (simplify round 2, R2-A) the tab's own row: at 390 To collect whole, the two others under it */}
      <StatTiles className={styles.moneyTiles}>
        {tiles.map((i) => (
          <div key={i} className={tile.tile} data-size="compact">
            <Line w={cycle([72, 56, 48], i)} lh={16} h={10} />
            <Line w={cycle([132, 120, 40], i)} lh={null} h={20} className={tile.ghostValue} />
            {i === 0 ? <Bone w="100%" h={8} r="var(--om-radius-full)" /> : null}
            <Line w={cycle(['78%', '64%', '70%'], i)} lh={16} h={10} style={HELP_LH} />
            {i === 0 ? <Line w="86%" lh={16} h={10} style={HELP_LH} /> : null}
            {/* (Contracts on the move, C4 — C-24) the To collect tile's contract line, ≤1024 only — not for a Designer, whose Contract value tile says it */}
            {/* (the project page 2026-11-24) on Schedule first the tile's contract line went to the line under the title — (the standard page 2026-11-25)
                OpenMaison's standard page keeps it */}
            {!tops && i === 0 && (costs || books) ? <Line w="80%" lh={16} h={10} style={HELP_LH} className={styles.contractGhost} /> : null}
          </div>
        ))}
      </StatTiles>
      <div className={styles.listSwitch}><Slot kind="btn" w={220} /></div>   {/* (the calm UI build 2026-10-27, 3-08) the segmented switch */}
      <div className={styles.lists} data-show="billing">
        <Section list="billing" title="Client payments" help="From the signed quote’s payment schedule — each payment bills its share of the contract value, GST included." rows={4} tools={2} phone={BILL_CARD} tablet={[0, 1, 2, 3, 4]} cols={[
          { basis: 170, grow: 220, head: 40, cell: stack([72, 96, 104, 84]) },
          { basis: 124, grow: 150, head: 52, cell: stack([84, 84, 84, 84]) },
          { basis: 190, grow: 260, head: 48, cell: (r) => ({ slot: 'chip', w: cycle([44, 44, 64, 44], r) }) },
          { basis: 124, grow: 170, head: 32, cell: stack([84, 84, 40, 40]) },
          QUIET_NEXT_COL,
        ]} />
        <Section list="costs" title="Costs" help="What the project costs the studio — purchase orders, bills and the team’s expenses." rows={3} tools={2} phone={COST_CARD} tablet={[0, 2, 4, 5]} cols={[
          { basis: 220, grow: 260, head: 36, cell: stack([150, 170, 120]) },
          { basis: 96, grow: 100, head: 32, cell: 40 },
          { basis: 130, grow: 140, head: 52, cell: 84 },
          { basis: 130, grow: 150, head: 32, cell: 40 },
          { basis: 178, grow: 200, head: 44, cell: { slot: 'chip', w: 120 } },   /* (Cut 9 f1) the table's Status */
          QUIET_NEXT_COL,
        ]} />
      </div>
    </div>
  )
}
