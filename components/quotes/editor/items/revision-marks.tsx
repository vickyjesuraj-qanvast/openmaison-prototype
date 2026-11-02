'use client'

import { createContext, useContext } from 'react'
import { Button, Tag } from '@/components/ds'
import { Chips } from '@/components/om/chips'
import { Tooltip } from '@/components/om/tooltip'
import { revName } from '@/lib/quotes/diff'
import { markWords, moveWords, revisionsOf, type LineChange, type LineChanges } from './line-change'
import table from './items-table.module.css'
import styles from './revision-marks.module.css'

/**
 * (UAT round 2026-11-01, wave A — item 5: revision marks, Urban Home's row 570 — "In case of revisions, in the internal workspace, add the revision
 * pills in one column? It's very chaotic right now … the optional filter All / R1 / R2") The working table's side of the revision marks, drawn on
 * the proposal page (item 5 at 1440): one Revision column after # with every revision's mark on a line (each a tag, its tooltip what it was and
 * what it became), and the All · R1 · R2 chips over the table that show one revision's lines — each under its section, which keeps its full sum
 * and says "1 of 5 lines shown". The names follow the quote's number: R1 where it carries the studio's mark, else v2. Grid-side only: the print
 * reads the template's look (slices.tsx).
 */
/** `column`: the desk's grid draws the Revision column (the touch grid carries the tags in the Item cell, as it carries the number). */
export type RevisionGrid = { changes: LineChanges | null; filter: number | null; shownOf: Map<string, number> | null; column: boolean }
export const RevisionGridContext = createContext<RevisionGrid | null>(null)

/** A line's marks as tags — "R1" "R2" — each saying, on a hover or a tap, what it was in that revision. */
export function RevisionChips({ change, r, unit, grades = null }: { change: LineChange | null | undefined; r: boolean; unit: string | null; /** (UAT round 2026-11-01, wave C — item 1) the quote's two grades' names */ grades?: [string, string] | null }) {
  if (!change?.marks.length) return null
  return (
    <span className={styles.chips} data-testid="line-change">
      {change.marks.map((mk) => (
        <Tooltip key={`${mk.kind}-${mk.version}`} label={markWords(mk, r, unit, grades)}>
          <span tabIndex={0} className={styles.chip} data-rev-chip={revName(mk.version, r)}><Tag appearance="outlined" color="yellow">{revName(mk.version, r)}</Tag></span>
        </Tooltip>
      ))}
    </span>
  )
}

/** The line's tags where there is no Revision column — the touch grid's Item cell, the phone's card — in the quote's names. */
export function RevisionTags({ change, unit = null }: { change?: LineChange | null; unit?: string | null }) {
  const grid = useContext(RevisionGridContext)
  return <RevisionChips change={change} r={!!grid?.changes?.r} unit={unit} grades={grid?.changes?.grades ?? null} />
}
/** The Revision column's cell in a row — the line's tags; an empty cell on a section, a bucket, a foot, the sum and the divider rows. */
export function RevisionCell({ change, unit = null }: { change?: LineChange | null; unit?: string | null }) {
  const grid = useContext(RevisionGridContext)
  if (!grid?.column || !grid.changes?.revision) return null
  return <div role="cell" className={`${table.cell} ${table.colRev}`} data-rev-col="">{change ? <RevisionChips change={change} r={!!grid.changes.r} unit={unit} grades={grid.changes.grades ?? null} /> : null}</div>
}
/** The Revision column's head. */
export function RevisionHead() {
  const grid = useContext(RevisionGridContext)
  if (!grid?.column || !grid.changes?.revision) return null
  return <div role="columnheader" className={`${table.cell} ${table.colRev}`} data-rev-col="">Revision</div>
}
/** While one revision is shown: what moved on this line in it — the row's second line, in the description's place ("Qty 582 → 586 sqft · …"). */
export function useRevisionMoves(change: LineChange | null | undefined, unit: string | null): string | null {
  const grid = useContext(RevisionGridContext)
  if (!grid?.filter || !change) return null
  const mk = change.marks.find((x) => x.version === grid.filter)
  if (!mk) return null
  return mk.kind === 'added' ? `New in ${revName(mk.version, !!grid.changes?.r)}` : moveWords(mk, unit, grid.changes?.grades ?? null) || null
}
/** While one revision is shown: how many of a section's lines show — "1 of 5 lines shown"; null otherwise. */
export function useShownOf(sectionId: string): number | null {
  const grid = useContext(RevisionGridContext)
  return grid?.filter && grid.shownOf ? grid.shownOf.get(sectionId) ?? 0 : null
}

/**
 * The chips over the table: All · R1 · 3 · R2 · 1 — and, while one revision shows, what it did and the way back. A revision whose lines are all
 * gone since still has its chip: its line names what it took out. On every width (the phone's cards and the tablet's grid read the same filter).
 */
export function RevisionFilter({ changes, value, onChange }: { changes: LineChanges | null | undefined; value: number | null; onChange: (v: number | null) => void }) {
  const revs = revisionsOf(changes)
  if (!changes?.revision || !revs.length) return null
  const r = !!changes.r
  const picked = value !== null ? revs.find((x) => x.version === value) ?? null : null
  const lines = (n: number) => `${n} ${n === 1 ? 'line' : 'lines'}`
  const gone = picked?.removed.length ? ` · it took out ${picked.removed.slice(0, 2).map((x) => `“${x.name.trim() || 'Untitled'}”`).join(' and ')}${picked.removed.length > 2 ? ` and ${picked.removed.length - 2} more` : ''}` : ''
  return (
    <div className={styles.filter} data-testid="revision-filter">
      <span className={styles.label}>Changes in</span>   {/* (invented copy) */}
      <Chips label="Show the lines changed in" value={value === null ? 'all' : String(value)} onChange={(v) => onChange(v === 'all' ? null : Number(v))} testId="revision-chips"
             options={[{ value: 'all', label: 'All' }, ...revs.map((x) => ({ value: String(x.version), label: `${revName(x.version, r)} · ${x.lines}` }))]} />
      {picked ? (
        <span className={styles.showing} data-testid="revision-showing">
          {/* (invented copy, after the drawing's "Showing the 1 line R2 changed · Show all") */}
          <span>{picked.lines ? `Showing the ${lines(picked.lines)} ${revName(picked.version, r)} changed` : `No line ${revName(picked.version, r)} changed is still on the quote`}{gone}</span>
          <Button appearance="text" onPress={() => onChange(null)} data-testid="revision-show-all">Show all</Button>
        </span>
      ) : null}
    </div>
  )
}
