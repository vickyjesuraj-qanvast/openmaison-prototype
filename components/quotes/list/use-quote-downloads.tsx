'use client'

import { useState, type ReactNode } from 'react'
import { ExportDialog } from '@/components/leads/export-dialog'
import { useSnackbar } from '@/components/om/snackbar'
import { usePaperDownload } from '@/components/om/use-paper-download'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { quoteDownloadHold, quoteItemsSheet } from '@/app/quotes/export-actions'
import { downloadQuoteItems, itemsCount, type SheetTotalsOf } from '@/lib/quotes/items-export'
import type { QuoteItem } from '@/lib/db/schema'

/**
 * (UAT round 2026-11-01, row 612 — Urban Home: "Quick Download Buttons: Add direct PDF and Excel download buttons directly on the quotation
 * list view without forcing users to open the quote first") A quote list's two downloads, for the lead's Quotes tab, Tools › Quotes and the
 * phone's cards — the quote stays shut:
 *  · **Download as PDF** — the paper as its Preview prints it (`printPaperAway`): a renderer's file once the developers plug one in
 *    (lib/services/pdf.ts); on the prototype the browser's print opens over the list (Print › Save as PDF). A touch device prints only what it
 *    shows, so there the Preview opens printing, and Back comes home (the paper viewer's own Download, K3).
 *  · **Download as Excel** — the editor's Export Items (the house Export dialog, Excel picked) on the editor's own sheet (lib/quotes/items-export.ts).
 */
export type QuoteForDownload = { id: string; number: string; title: string }
export function useQuoteDownloads(here: string): { pdf: (q: QuoteForDownload) => void; excel: (q: QuoteForDownload) => void; dialog: ReactNode } {
  const snackbar = useSnackbar()
  const paper = usePaperDownload(here)
  const [sheet, setSheet] = useState<{ number: string; items: QuoteItem[]; costs: boolean; totals: SheetTotalsOf } | null>(null)
  /* (the pending calls build 2026-11-03, card c26) a quote held until it is approved says why, and nothing prints */
  const pdf = (q: QuoteForDownload) => {
    void quoteDownloadHold(q.id).then((r) => {
      if ('error' in r) { snackbar({ message: couldnt(`download ${q.number}`, r.error) }); return }
      if (r.held) { snackbar({ message: r.held }); return }
      paper({ path: `/quotes/${q.id}/preview`, id: q.id, name: q.number })
    }, (e: unknown) => snackbar({ message: couldnt(`download ${q.number}`, refusalOf(e)) }))
  }
  const excel = (q: QuoteForDownload) => {
    void quoteItemsSheet(q.id).then((r) => {
      if ('error' in r) { snackbar({ message: 'held' in r ? r.error : couldnt(`export ${q.number}`, r.error) }); return }   // (card c26) the hold's own words
      setSheet({ number: r.number, items: r.items, costs: r.costs, totals: { pricing: r.pricing, grades: r.grades, pick: r.pick } })   // (card c27) the quote's own totals close the sheet
    }, (e: unknown) => snackbar({ message: couldnt(`export ${q.number}`, refusalOf(e)) }))
  }
  const n = sheet ? itemsCount(sheet.items) : 0
  const dialog = (
    <ExportDialog open={!!sheet} title="Export Items" initialFormat="XLSX" onClose={() => setSheet(null)}
                  download={(format) => (sheet ? downloadQuoteItems(sheet.items, { costs: sheet.costs, number: sheet.number, format, ...sheet.totals }) : '')}
                  onDone={(name, format) => snackbar({ message: `Exported ${n} ${n === 1 ? 'item' : 'items'} as ${format} · ${name}` })} />
  )
  return { pdf, excel, dialog }
}
