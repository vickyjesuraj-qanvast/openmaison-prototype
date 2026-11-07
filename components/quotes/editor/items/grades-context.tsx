'use client'

import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import type { QuoteItem } from '@/lib/db/schema'
import { gradeName, hasSecond, SAME, type GradeNo, type QuoteGrades } from '@/lib/quotes/grades'
import { groupTotals, lineTotalMinor, markupPct, money2, partsOf, pct, type PartsSum } from '@/lib/quotes/math'
import { groupInternal, lineInternal, profitBlank, profitPctText, type InternalFigures } from '@/lib/quotes/internal-figures'
import { useItemsCost } from './cost-context'
import { cleanPct, LINE_MARKUP_RULE, markupPctText, parseMarkup } from '@/lib/quotes/markup'
import type { ColumnKey } from '@/lib/quotes/items-model'
import type { ItemPatch } from '@/app/quotes/items-actions'
import { Tooltip } from '@/components/om/tooltip'
import { MoneyCell, TypedFigure, useCancel, useSelectOnPress } from './cell-input'
import { figureBlock } from '@/lib/quotes/typed-figures'   // (Cut 9 2026-11-07)
import styles from './items-table.module.css'

/**
 * (UAT round 2026-11-01, wave C — item 1: rows 412 · 614 · 615 · 499 · 590 · 513, Urban Home's Q-N5; his option B) The Items table with two grades:
 * what the quote offers, the grade its client chose, and every line as the second grade prices it (`all2`, rolled up — a built-up line's parts
 * per grade). Provided once by the Items section; the grid, the cards, the line's sheet and the totals read it. `offer` null = one price, the
 * table as it always was.
 */
export type ItemsGrades = {
  offer: QuoteGrades | null
  picked: GradeNo | null
  /** the lines as the second grade prices them, rolled up, by id */
  second: Map<string, QuoteItem & { parts?: PartsSum | null }>
  /** the same lines as a list (a section's sums in the second grade) */
  all2: (QuoteItem & { parts?: PartsSum | null })[]
}
export const NO_GRADES: ItemsGrades = { offer: null, picked: null, second: new Map(), all2: [] }
export const ItemsGradesContext = createContext<ItemsGrades>(NO_GRADES)
export const useItemsGrades = () => useContext(ItemsGradesContext)

/** The grid's columns that split per grade while two are offered (the Total splits too): cost, markup and the unit price — the drawing's — and
    (R6's internal block, brief4: "the internal block shows each grade's cost and profit") the worked figures drawn from a grade's cost. */
export const GRADE_KEYS: readonly ColumnKey[] = ['cost', 'markup', 'unitPrice', 'totalCost', 'costAfterGst', 'profit', 'profitPct']
const WORKED: readonly ColumnKey[] = ['totalCost', 'costAfterGst', 'profit', 'profitPct']
/** (wave C — item 1) A worked internal figure's words, as the first grade's cells print them. */
export const workedText = (k: ColumnKey, f: InternalFigures) => (k === 'totalCost' ? money2(f.totalCostMinor) : k === 'costAfterGst' ? money2(f.costAfterGstMinor) : k === 'profit' ? money2(f.profitMinor) : profitPctText(f.profitPct))
export const splitsByGrade = (g: ItemsGrades, key: ColumnKey) => !!g.offer && GRADE_KEYS.includes(key)
/** A grade column's head: "Cost E1" · "Unit price E0" (the drawing's). */
export const gradeHead = (label: string, g: QuoteGrades, n: GradeNo) => `${label} ${gradeName(g, n)}`

/** Whether a section holds a line priced per grade (its row's second cells read sums, else "Same"). */
export function sectionGraded(all: readonly QuoteItem[], id: string): boolean {
  const kids = new Map<string, QuoteItem[]>()
  for (const i of all) if (i.parentId) { const l = kids.get(i.parentId); if (l) l.push(i); else kids.set(i.parentId, [i]) }
  const walk = (p: string): boolean => (kids.get(p) ?? []).some((c) => hasSecond(c) || walk(c.id))
  return walk(id)
}

/** "Same" — a second-grade cell on a row that reads the same in both (the drawing's word, muted). */
export function SameCell() {
  return <Tooltip label="The same in both grades — only the graded trades change"><span className={styles.gradeSame} data-testid="grade-same" tabIndex={0}>{SAME}</span></Tooltip>
}

/**
 * A row's second-grade cell (`key` = cost · markup · unitPrice): a line in a graded trade types its own (a held % works its amount from its cost, as
 * the first grade's); a line built from parts reads its parts' second sums; a section its lines' second sums; anything else "Same".
 */
export function SecondCell({ k, item, all, onPatch, onNote, built }: { k: ColumnKey; item: QuoteItem; all: QuoteItem[]; onPatch: (p: ItemPatch) => void; onNote: (m: string) => void; built: boolean }) {
  const g = useItemsGrades()
  const cost = useItemsCost()
  if (!g.offer) return null
  const names = g.offer
  if (WORKED.includes(k)) {   // a grade's worked figures — its own cost, its own profit
    if (item.kind === 'group') return sectionGraded(all, item.id) ? <span className={styles.sum}>{workedText(k, groupInternal(g.all2, item.id, cost.gstRate, cost.vendorGst))}</span> : <SameCell />
    const two = g.second.get(item.id)
    if (!two || !(hasSecond(item) || built)) return <SameCell />
    const parts = built ? partsOf(g.all2, item.id) : undefined
    const f = lineInternal(two, cost.gstRate, cost.vendorGst, parts)
    /* (Cut 9 2026-11-07) a graded line's own Profit takes typing into that grade's price; a line that reads only keeps its figure */
    if (k === 'profit' && !figureBlock(item, all, { built })) {
      const none = profitBlank(two, lineTotalMinor(two))
      return <TypedFigure minor={f.profitMinor} blank={none} signed onCommit={(v) => cost.onFigure(item, 'profit', v, 2)} onEmpty={() => cost.onFigure(item, 'profit', null, 2)} ariaLabel={`${gradeName(names, 2)} profit of ${item.name}`}>{none ? null : workedText(k, f)}</TypedFigure>
    }
    return <>{workedText(k, f)}</>
  }
  if (item.kind === 'group') {
    if (!sectionGraded(all, item.id)) return <SameCell />
    const s = groupTotals(g.all2, item.id)
    const text = k === 'cost' ? money2(s.costMinor) : k === 'markup' ? `${money2(s.markupMinor)} (${pct(Number((s.costMinor > 0 ? (s.markupMinor / s.costMinor) * 100 : 0).toFixed(2)))})` : money2(s.unitPriceMinor)
    return <span className={styles.sum}>{text}</span>
  }
  const two = g.second.get(item.id)
  const graded = hasSecond(item) || (built && !!two && (two.costMinor !== item.costMinor || two.markupMinor !== item.markupMinor))
  if (!graded || !two) return <SameCell />
  if (built) {
    const text = k === 'cost' ? money2(two.costMinor) : k === 'markup' ? `${money2(two.markupMinor)} (${pct(Number(markupPct(two).toFixed(1)))})` : money2(two.costMinor + two.markupMinor)
    return <span className={styles.fromParts} data-testid="grade-from-parts"><span>{text}</span><span className={styles.fromPartsWord}>from parts</span></span>
  }
  if (k === 'cost') return <MoneyCell minor={two.costMinor} onCommit={(v) => onPatch({ cost2Minor: v })} ariaLabel={`${gradeName(names, 2)} cost of ${item.name}`} />
  if (k === 'unitPrice') return <MoneyCell minor={two.costMinor + two.markupMinor} onCommit={(v) => onPatch({ markup2Minor: Math.max(-two.costMinor, v - two.costMinor) })} ariaLabel={`${gradeName(names, 2)} unit price of ${item.name}`} />
  return <Markup2Box item={item} cost={two.costMinor} markup={two.markupMinor} held={item.markup2Pct ?? null} prefix={gradeName(names, 2)} onPatch={onPatch} onNote={onNote} />
}

/** The second grade's Markup box: "33%" or "×1.33" holds as a share of its cost, an amount ("S$95") is its own (R6's typing, per grade). */
function Markup2Box({ item, cost, markup, held, prefix, onPatch, onNote }: { item: QuoteItem; cost: number; markup: number; held: number | null; /** the second grade's name — "E0 markup of …" */ prefix: string; onPatch: (p: ItemPatch) => void; onNote: (m: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const { cancel, takeCancel } = useCancel()
  const press = useSelectOnPress()
  const start = useRef<string | null>(null)
  const base = typeof held === 'number' ? markupPctText(held).replace('−', '-') : (markup / 100).toFixed(2)
  const share = typeof held === 'number' ? held : cost > 0 ? (markup / cost) * 100 : 0
  const commit = () => {
    if (!takeCancel() && draft !== null && draft.trim() !== (start.current ?? base)) {
      const read = parseMarkup(draft)
      if (read === undefined) onNote(LINE_MARKUP_RULE)
      else if (read && 'pct' in read) onPatch({ markup2Pct: cleanPct(read.pct) })
      else if (read) onPatch({ markup2Minor: Math.max(-cost, read.minor), markup2Pct: null })
    }
    setDraft(null)
  }
  return (
    <>
      <span className={styles.markupBox}>
        <input className={styles.input} data-edit="" data-money data-fit size={(draft ?? money2(markup)).length + 2} inputMode="text" aria-label={`${prefix} markup of ${item.name}`}
               data-dirty={draft !== null && draft !== base ? '' : undefined} data-testid="markup2-input" value={draft ?? money2(markup)}
               onMouseDown={press.onMouseDown} onMouseUp={press.onMouseUp}
               onFocus={(e) => { setDraft(base); start.current = base; press.onFocused(e) }}
               onChange={(e) => setDraft(e.target.value.replace(/[^0-9.,%×xX*=+\-−–/S$s ]/g, ''))}
               onBlur={commit} onKeyDown={(e) => { if (e.key === 'Escape') cancel(e) }} />
      </span>
      <span className={styles.sub}>({pct(Number(share.toFixed(2)))})</span>
    </>
  )
}

/** The second grade's figure for a row's total cell — a section's sum, a graded line's own, else "Same". */
export function secondTotal(g: ItemsGrades, item: QuoteItem, all: readonly QuoteItem[], total2: number | null): ReactNode {
  if (!g.offer) return null
  if (item.kind === 'group') return sectionGraded(all, item.id) ? money2(total2 ?? 0) : <SameCell />
  return total2 === null ? <SameCell /> : money2(total2)
}
