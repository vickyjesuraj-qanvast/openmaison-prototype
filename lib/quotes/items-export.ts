import type { QuoteItem } from '@/lib/db/schema'
import { buildTable, downloadBlob, type ExportFormat, type SheetType } from '@/lib/leads/export'
import { EXPORT_HEAD, EXPORT_MONEY_COLS, exportCells, exportRows } from './clipboard'
import { countedLines, flattenItems, quoteTotals, rollUp, type QuotePricing, type QuoteTotals } from './math'
import { gradeLabel, inGrade, type GradeNo, type QuoteGrades } from './grades'

/**
 * (REG-478 — the Items table's Export; UAT round 2026-11-01, row 612: the same sheet from the quote lists) A quote's items as the house export
 * writes them: every line in table order with the sections' sums, money with its two decimals, through the one writer (lib/leads/export.ts) as
 * CSV · XLS · XLSX · PDF. A member who doesn't see costs gets no Cost or Markup column (pending modules S41b-1 — their lines came projected).
 * One sheet for the editor's Export and a list's Download as Excel. Client-side: it saves the file.
 * (the pending calls build 2026-11-03 — card c27) In Excel the money and quantities are number cells, the percentages show as %, the sections are
 * bold, # and Item stay put when you scroll sideways, and — given the quote's own pricing — the sheet ends with its Subtotal · GST · Total (a
 * total per grade on a quote offering two), the paper's own words. The CSV, XLS and PDF are as they were.
 */
export type SheetTotalsOf = { pricing?: QuotePricing | null; grades?: QuoteGrades | null; pick?: GradeNo | null }
/** The columns' kinds, in EXPORT_HEAD's order (the Cost and Markup columns go with the member's cost sight). */
const TYPES: SheetType[] = ['text', 'text', 'text', 'qty', 'text', 'money', 'money', 'money', 'pct', 'pct', 'text', 'text', 'text', 'text', 'text', 'money', /* (Cut 9) Optional */ 'money', 'text']
const ITEM_COL = 1, TOTAL_COL = 15

export function downloadQuoteItems(items: QuoteItem[], o: { costs: boolean; number: string | null; format: ExportFormat } & SheetTotalsOf): string {
  const body = exportRows(items).map((r) => exportCells(r.map((c, i) => (c === null ? '' : typeof c === 'number' ? (EXPORT_MONEY_COLS.includes(i) ? (Number.isInteger(Math.round(c * 1e6) / 1e4) ? c.toFixed(2) : String(Number(c.toFixed(4)))) : String(c))   /* (the pending calls build 2026-11-03, card v1x-part-cents) a part's rate keeps its four decimals */ : c)), o.costs))
  const flat = flattenItems(rollUp(items))
  const head = exportCells([...EXPORT_HEAD], o.costs)
  const at = (col: number) => exportCells(EXPORT_HEAD.map((_, i) => i), o.costs).indexOf(col)
  const foot = o.pricing ? sheetTotals(items, o.pricing, o.grades ?? null, o.pick ?? null).map((t) => {
    const cells = head.map(() => '')
    cells[at(ITEM_COL)] = t.label
    cells[at(TOTAL_COL)] = (t.minor / 100).toFixed(2)
    return { cells, bold: t.bold, rule: t.rule }
  }) : []
  return downloadBlob(buildTable('OpenMaison — Items', head, body, o.format, { types: exportCells(TYPES, o.costs), boldRows: flat.map((i, k) => (i.kind === 'group' ? k : -1)).filter((k) => k >= 0), freezeCols: 2, foot }),
    `${o.number ?? 'quote'}-items.${o.format.toLowerCase()}`)
}

/** (card c27) The rows that close the sheet, from the quote's own totals: Subtotal · each discount · GST n% · Total — per grade on a quote offering
    two (its chosen grade only, once the client chose). */
export function sheetTotals(items: QuoteItem[], pricing: QuotePricing, grades: QuoteGrades | null, pick: GradeNo | null): { label: string; minor: number; bold?: boolean; rule?: boolean }[] {
  const block = (t: QuoteTotals, lines: QuoteItem[], of: string) => {
    const named = t.discountLines.reduce((n, d) => n + d.minor, 0)
    const rates = [...new Set(countedLines(rollUp(lines)).map((l) => l.gstPct))]
    const rows: { label: string; minor: number; bold?: boolean; rule?: boolean }[] = [{ label: `Subtotal${of}`, minor: t.subtotalMinor, bold: true }]
    if (t.additionalMinor - named > 0) rows.push({ label: `Discount${of}`, minor: -(t.additionalMinor - named) })
    for (const d of t.discountLines) if (d.minor > 0) rows.push({ label: `${d.label || 'Discount'}${of}`, minor: -d.minor })
    if (pricing.gstEnabled) rows.push({ label: `${rates.length === 1 ? `GST ${rates[0]}%` : 'GST'}${of}`, minor: t.gstMinor })
    rows.push({ label: `Total${of}`, minor: t.totalMinor, bold: true, rule: true })
    return rows
  }
  if (!grades) return block(quoteTotals(items, pricing), items, '')
  const grade = (n: GradeNo) => { const lines = n === 2 ? inGrade(items, 2) : items; return block(quoteTotals(lines, pricing), lines, ` · ${gradeLabel(grades, n)}`) }
  return pick ? grade(pick) : [...grade(1), ...grade(2)]
}
/** The lines a sheet counts — the export's "Exported 16 items" — every line that is not a section. (UAT round 2026-11-01 — items 3 · 4) A sub-line
    is a line; a part is its line's (the sheet lists it, marked "part") and not counted again. */
export const itemsCount = (items: QuoteItem[]) => items.filter((i) => i.kind === 'item').length
