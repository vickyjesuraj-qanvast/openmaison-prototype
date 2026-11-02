import type { QuoteItem } from '@/lib/db/schema'
import { buildTable, downloadBlob, type ExportFormat } from '@/lib/leads/export'
import { EXPORT_HEAD, EXPORT_MONEY_COLS, exportCells, exportRows } from './clipboard'

/**
 * (REG-478 — the Items table's Export; UAT round 2026-11-01, row 612: the same sheet from the quote lists) A quote's items as the house export
 * writes them: every line in table order with the sections' sums, money with its two decimals, through the one writer (lib/leads/export.ts) as
 * CSV · XLS · XLSX · PDF. A member who doesn't see costs gets no Cost or Markup column (pending modules S41b-1 — their lines came projected).
 * One sheet for the editor's Export and a list's Download as Excel. Client-side: it saves the file.
 */
export function downloadQuoteItems(items: QuoteItem[], o: { costs: boolean; number: string | null; format: ExportFormat }): string {
  const body = exportRows(items).map((r) => exportCells(r.map((c, i) => (c === null ? '' : typeof c === 'number' ? (EXPORT_MONEY_COLS.includes(i) ? c.toFixed(2) : String(c)) : c)), o.costs))
  return downloadBlob(buildTable('OpenMaison — Items', exportCells([...EXPORT_HEAD], o.costs), body, o.format), `${o.number ?? 'quote'}-items.${o.format.toLowerCase()}`)
}
/** The lines a sheet counts — the export's "Exported 16 items" — every line that is not a section. (UAT round 2026-11-01 — items 3 · 4) A sub-line
    is a line; a part is its line's (the sheet lists it, marked "part") and not counted again. */
export const itemsCount = (items: QuoteItem[]) => items.filter((i) => i.kind === 'item').length
