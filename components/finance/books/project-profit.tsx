'use client'

import { StatTile } from '@/components/om/stat-tile'
import { MetaChip } from '@/components/om/meta-chip'
import { Tooltip } from '@/components/om/tooltip'
import { money2 } from '@/lib/quotes/math'
import { EMPTY, moneyCard as moneyCardSpaced } from '@/lib/format'
/** (the consistency round 2026-11-25, R3) the record cards' shape with a no-break space — a figure never splits across two lines */
const moneyCard = (minor: number) => moneyCardSpaced(minor).replace(' ', '\u00a0')
import { contractWords, profitShown, type ProfitView } from '@/lib/finance/profit'
import styles from '@/components/projects/money/money.module.css'

/**
 * (gaps build F2 — F2-Q2 · Q3, Q-20) A project's profit, for Owners and Admins only (the server hands nobody else the figures): contract value −
 * committed costs, its margin's word (Healthy ≥ 20% · Tight · At risk) and the cash in hand (collected − paid out).
 * (simplify S-07 · S-09 · Q-08) ONE tile now — the Money tab's third, beside To collect and To pay: the figure is "--" until costs pass a tenth of
 * the contract (`profitGrade` — today's Margin early-estimate rule extended to the figure), its word rides as the tile's chip (Healthy / Tight /
 * At risk / *Early estimate* / *No costs yet*), the cash so far is its line, and how it is worked out is its hover. The Margin and Cash so far
 * tiles folded into it; *What the numbers say* left the tab — its non-duplicates are Needs you rows (lib/projects/money-needs.ts) and the full
 * list stays in Company › Reports › Finance.
 */
export function ProfitTile({ profit: p, onPress }: { profit: ProfitView
  /** (simplify round 2 — P3 §6.2, after R2-A's two tiles) pressing the tile goes to its list — Costs, where the figure comes from; the tile is then
      the one focus stop (its value's hover stays, un-focusable inside it) */
  onPress?: () => void }) {
  const shown0 = profitShown(p)
  /* (the consistency round 2026-11-25, R3 · R4) the tile's figure in the record cards' shape ("S$ 54,153"), an empty one the house "—" */
  const shown = { ...shown0, value: shown0.graded === 'graded' ? moneyCard(p.profitMinor) : shown0.value === EMPTY ? EMPTY : shown0.value }
  /* (A1-26 · A3-24) cash in hand only when it says something the To collect tile doesn't — while nothing is paid out it IS what was collected */
  /* (Round 19, PRJ-22) profit and cash apart: the tile says the profit and its tag; "The studio is funding it" is the Needs row's (lib/finance/profit.ts `cash` insight), never the tile's second voice */
  const cashSays = p.paidMinor > 0 && p.cashMinor >= 0
  const how = p.state === 'no_contract' ? 'Profit needs a contract value'
    : `Contract ${money2(p.contractMinor)}${p.givenBackMinor ? ` − credit notes ${money2(p.givenBackMinor)}` : ''} − costs ${money2(p.committedMinor)}${shown.graded === 'graded' ? ` = ${money2(p.profitMinor)}, ${p.marginPct}% of ${contractWords(p)}` : ' — shown once costs pass a tenth of the contract'}`   // (UAT round 4, row 560) a goodwill discount lowers it
  return (
    <StatTile size="compact" label="Profit" value={<Tooltip label={how}><span tabIndex={onPress ? undefined : 0} className={styles.tileValue}>{shown.value}</span></Tooltip>} figure={shown.value} grade={shown.grade} testId="tile-profit"
              press={onPress ? { label: `Profit ${shown.value}, ${shown.word}. ${how}. Opens Costs`, onPress } : undefined}
              help={<span className={styles.tileHelp}><span data-testid="tile-profit-word"><MetaChip color={shown.tone}>{shown.word}</MetaChip></span>{/* (the calm UI build 2026-10-27, 3-03 · W-132) "Cash in hand" says what it is; the sum it is lives in its tooltip */}
                {cashSays ? <Tooltip label={`Collected ${money2(p.collectedMinor)} − paid out ${money2(p.paidMinor)}`}><span tabIndex={onPress ? undefined : 0} data-testid="tile-profit-cash">{`Cash in hand ${moneyCard(p.cashMinor)}`}</span></Tooltip> : null}</span>} />
  )
}
