'use client'

import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import { Button, SearchBar } from '@/components/ds'
import { PageReveal } from '@/components/shell/page-reveal'
import { PageHeaderL2 } from '@/components/shell/page-header-l2'
import { ImportsSkeleton } from '@/components/shell/skeleton'
import { useSearchTarget } from '@/components/shell/search-focus'
import { SlashSlot } from '@/components/om/slash-slot'
import { ColumnResizer, useColumnWidths } from '@/components/om/column-resize'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { useSheetLayout } from '@/components/om/sheet'
import { Tooltip } from '@/components/om/tooltip'
import { ToolbarSearch } from '@/components/om/toolbar-search'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { useSnackbar } from '@/components/om/snackbar'
import { ImportWizard, TEMPLATE_HREF, type ImportPayload, type ImportResult } from '@/components/leads/import-wizard'
import { displayDate } from '@/lib/format'
import { filterByQuery } from '@/lib/search'
import type { ImportBatch } from '@/lib/db/schema'
import { importLeads } from '@/app/leads/actions'
import pageStyles from '@/app/leads/leads.module.css'
import styles from './imports.module.css'
import { useScrollEdgesRef } from '@/components/om/scroll-edges'   // (round 19, F-1) the one edges hook

const COLS = [
  { key: 'date', label: 'Date', width: 141, sortable: true },
  /* (the calm UI build 2026-10-27 — audit 2-32, W-633) heads that fit and say it: "Rows" · "Added" (they were cut to "TOTAL RO…" "ROWS IMPORT…") */
  { key: 'file', label: 'File name', width: 285 },
  { key: 'total', label: 'Rows', width: 118 },
  { key: 'imported', label: 'Added', width: 142 },
  { key: 'errors', label: 'Skipped', width: 396 },
  { key: 'log', label: 'Skipped rows', width: 232 },   // the mock's 234 less the card's 2px of border (REG-430)
] as const

/** (the calm UI build 2026-10-27 — audit 2-32, W-515) The stored note in plain words: "1 error detected across 1 skipped lead" reads "1 lead
 *  skipped" (display only — the import still stores its note as written, app/leads/actions.ts). */
const noteWords = (note: string | null): string => {
  if (!note) return 'None'
  return note.replace(/\d+ errors? detected across (\d+) skipped leads?/, (_m, n: string) => `${n} lead${n === '1' ? '' : 's'} skipped`)
}

const downloadTemplate = () => { const a = document.createElement('a'); a.href = TEMPLATE_HREF; a.download = ''; a.click() }

function TemplateButton() {
  // The DS Button is the activation target and drives the download itself
  // (a react-aria button nested inside <a download> is not a reliable click path).
  return (
    <Button variant="secondary" appearance="outlined" iconStart={<Icon name="download" size={20} />}
            onPress={downloadTemplate}>
      Download the template
    </Button>
  )
}

/** (the phone pass 2026-11-29 — B6, REG-7269; standard rule 3) A phone's header: the header's two labelled buttons stacked into two rows under the
    title. There Import leads is the header's one filled square (its glyph, its words its name) and Download the template a row of the header's ⋮ —
    moved, not removed. ≥768 the header is as it was. */
function PhoneHeadActions({ onImport }: { onImport: () => void }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  return (
    <span className={styles.phoneHead}>
      <Tooltip label="Import leads">
        <IconButton icon="upload" variant="filled" label="Import leads" onClick={onImport} data-testid="imports-import" />
      </Tooltip>
      <span ref={anchor} className={styles.phoneMore}>
        <IconButton icon="more_vert" label="More options" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="imports-more" />
        <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle="Import history">
          <DropdownItem testId="imports-template" onSelect={() => { setOpen(false); downloadTemplate() }}>Download the template</DropdownItem>
        </PortalMenu>
      </span>
    </span>
  )
}

function View({ imports, sources, liveSources, team }: { imports: ImportBatch[]; /** (UX audit L4) the import reader's source list · step 2's offer */ sources: string[]; liveSources: string[]
  /** (the Leads round's landing 2026-11-02, row 607) the studio's own details, never read as a client's */ team?: readonly { name: string; email: string | null; phone: string | null }[] }) {
  const importWidths = useColumnWidths('imports')   // REG-427: a dragged column is fixed at that width, the others keep their pro-rata growth
  const colStyle = (key: string, mock: number): CSSProperties => (importWidths[key] ? { flex: `0 0 ${importWidths[key]}px` } : ({ '--col': mock } as CSSProperties))
  const searchRef = useRef<HTMLInputElement>(null)
  const edgesRef = useScrollEdgesRef({ axis: 'x' })   // (round 19, F-1) the box's sideways edges: the frozen Date column's shadow
  useSearchTarget(searchRef)
  const router = useRouter()
  const snackbar = useSnackbar()
  const phone = useSheetLayout({ sideways: false })   // (the phone pass 2026-11-29 — B6) the header's and the toolbar's phone form
  const [wizardOpen, setWizardOpen] = useState(false)
  const [query, setQuery] = useState('')
  // Rest state shows the neutral sort glyph (mock); clicking cycles desc → asc → rest.
  const [dateDir, setDateDir] = useState<'none' | 'desc' | 'asc'>('none')

  const rows = useMemo(() => {
    // (REG-274) Search now matches every column the row shows, not the file name alone: File Name, the
    // DISPLAYED date ("17 Jul ’26" — the same displayDate the Date cell renders, never the raw timestamp),
    // Total Rows, Rows Imported and the Error count text ("No errors" when there is no note). The Error Log
    // cell is a row action ("Download skipped records"), not row data, so it stays out — as row actions do
    // on every other list. No phone-like column here, so no `phones`.
    const list = filterByQuery(imports, query, (i) => ({
      fields: [
        i.fileName,
        displayDate(i.createdAt),
        String(i.totalRows),
        String(i.importedRows),
        noteWords(i.errorNote),
      ],
    }))
    if (dateDir === 'none') return list
    return [...list].sort((a, b) => (dateDir === 'desc' ? b.createdAt.getTime() - a.createdAt.getTime() : a.createdAt.getTime() - b.createdAt.getTime()))
  }, [imports, query, dateDir])

  const onImport = async (payload: ImportPayload): Promise<ImportResult | null> => {
    try { return await importLeads(payload) }
    catch { snackbar({ message: 'Couldn’t import the file — please try again' }); return null }
  }

  const uploadButton = (
    <Button iconStart={<Icon name="upload" size={20} />} onPress={() => setWizardOpen(true)}>Import leads</Button>
  )

  return (
    <PageReveal skeleton={<ImportsSkeleton />}>
        <div className={pageStyles.body}>
          {/* (REG-729) The house L2 header, as Insights has it (components/shell/page-header-l2.tsx): the 1px stroke at rest and the
              level-1 only while the page scrolls under it, the back arrow's hover plate, and Esc as Back once nothing is open (REG-713).
              The hand-rolled copy wore its shadow always and drew no stroke. The two actions wrap as one group on the narrowest phones. */}
          <PageHeaderL2 backHref="/leads" crumb="Leads" title="Import history"
                        actions={phone ? undefined : <span className={styles.headActions}><TemplateButton />{uploadButton}</span>}
                        /* (REG-7269) a phone: the two squares ride the title's line, the header's own place for its ⋮ — the empty card carries both ways in */
                        titleActions={phone && imports.length ? <PhoneHeadActions onImport={() => setWizardOpen(true)} /> : undefined} />

          {imports.length === 0 ? (
            <div className={styles.empty}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/figma-assets/import-history-empty.svg" alt="" className={styles.emptyArt} />
              <div className={styles.emptyText}>
                <span className={styles.emptyTitle}>Your imported files will appear here</span>
                <div className={styles.emptyBody}>
                  <span>Once you import leads, this page will help you:</span>
                  <ul>
                    <li>Avoid duplicate leads with import history</li>
                    <li>Quickly access previous import details</li>
                    <li>Download error reports to fix and re-import</li>
                  </ul>
                </div>
              </div>
              <div className={styles.emptyBtns}>
                <TemplateButton />
                {uploadButton}
              </div>
            </div>
          ) : (
            <div className={styles.content}>
              <div className={styles.toolbar}>
                <span className={styles.sectionTitle}>All import history</span>
                <div className={styles.toolRight}>
                  {/* (REG-284) The DS SearchBar, as every list in the app (REG-276). This page had borrowed the
                      listing toolbar's hand-rolled .search / .searchInput / .searchClear classes; REG-276 replaced
                      that markup with the DS component and retired those rules, leaving this box unstyled — a
                      stylesheet borrowed across features is exactly the coupling the audit warns about.
                      The box matches the file name, the displayed date, both row counts and the error text
                      (REG-275); the placeholder names them and the aria-label stays plain. */}
                  {/* (the phone pass 2026-11-29 — B6, REG-7269; standard rule 1) a phone: the house folding search — a glyph on the title's row, the
                      box on that row when asked (it had a full-width row of its own under the title) */}
                  {phone ? <ToolbarSearch query={query} onQuery={setQuery} placeholder="Search file name, date, rows…" label="Search imports" /> : (
                  <span ref={(el) => { searchRef.current = el?.querySelector('input') ?? null }} className={styles.searchWrap}>
                    <SlashSlot empty={query === ''}><SearchBar
                      appearance="outlined" size="md"
                      placeholder="Search file name, date, rows…" aria-label="Search imports"
                      value={query} onChange={setQuery}
                      className={styles.search}
                    /></SlashSlot>
                  </span>
                  )}
                  {/* (pending modules S05 — the card's "Imports › Filters (1.0 had none) · revisit: build or hide") Hidden: the search reads every
                      column the row shows and the Date head sorts, so a Filters press that answered "Coming soon" had nothing left to do. */}
                </div>
              </div>

              {/* Responsive (REG-269): below 1025 the table scrolls inside this box and the Date column
                  freezes — the scroll-edges mark (`data-at-start-x`, scroll-edges.ts) turns its shadow on only while the box is scrolled sideways.
                  (REG-727) The table core: the Date cells wear .pin and, the last frozen column, data-pin-edge — the 1px edge at
                  rest at every width. */}
              <div ref={edgesRef} className={styles.tableWrap}>
                <div className={styles.table} role="table" aria-label="Import history" style={{ '--imports-min': `${COLS.reduce((w, c) => w + (importWidths[c.key] ?? c.width), 0)}px` } as CSSProperties}>
                  <div className={styles.headRow} role="row">
                    {COLS.map((c) => (
                      <div key={c.key} className={`${styles.hCell}${c.key === 'date' ? ` ${styles.pin}` : ''}`} data-pin-edge={c.key === 'date' || undefined} style={colStyle(c.key, c.width)} role="columnheader">
                        {'sortable' in c && c.sortable ? (
                          <button type="button" className={styles.hSort} data-sorted={dateDir !== 'none' || undefined}
                                  onClick={() => setDateDir((d) => (d === 'none' ? 'desc' : d === 'desc' ? 'asc' : 'none'))}>
                            <span className={styles.hLabel}>{c.label}</span><Icon name={dateDir === 'none' ? 'unfold_more' : dateDir === 'desc' ? 'arrow_downward' : 'arrow_upward'} size={16} />
                          </button>
                        ) : <span className={styles.hLabel}>{c.label}</span>}
                        <ColumnResizer table="imports" column={c.key} label={c.label} min={72} />
                      </div>
                    ))}
                  </div>
                  {rows.length === 0 ? (
                    <div className={styles.noMatch}>No imports match “{query}”.</div>
                  ) : rows.map((b) => (
                    /* (REG-286) ARIA grid roles: role="table"/role="row" were declared but the cells carried no role,
                       so a screen reader saw rows of generic children and dropped out of table mode — no column
                       announcements, no cell navigation. Additive only; nothing here is styled by role. */
                    <div key={b.id} className={styles.row} role="row">
                      <div className={`${styles.cell} ${styles.pin}`} data-pin-edge="" style={colStyle('date', 141)} role="cell"><span>{displayDate(b.createdAt)}</span></div>
                      <div className={`${styles.cell} ${styles.fileName}`} style={colStyle('file', 285)} role="cell"><span>{b.fileName}</span></div>
                      <div className={styles.cell} style={colStyle('total', 118)} role="cell"><span>{b.totalRows}</span></div>
                      <div className={styles.cell} style={colStyle('imported', 142)} role="cell"><span>{b.importedRows}</span></div>
                      {/* (the phone pass 2026-11-29 — B6, REG-7269) a phone's card leaves out the lines with nothing to say ("None", "—") — the table keeps them */}
                      <div className={styles.cell} style={colStyle('errors', 396)} role="cell" data-empty={b.errorNote ? undefined : ''}><span>{noteWords(b.errorNote)}</span></div>
                      <div className={styles.cell} style={colStyle('log', 232)} role="cell" data-empty={b.skippedRows > 0 ? undefined : ''}>
                        {b.skippedRows > 0 ? (
                          <a className={styles.link} href={`/leads/imports/${b.id}/skipped`} download>Download skipped</a>
                        ) : <span className={styles.none}>—</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      <ImportWizard open={wizardOpen} onClose={() => setWizardOpen(false)} onImport={onImport} sources={sources} batchSources={liveSources} team={team}
                    onDone={(r) => {
                      setWizardOpen(false)
                      router.refresh()
                      snackbar(r.destination === 'listing' ? (r.approved === 0 && r.duplicates + r.flagged > 0 ? { message: `${r.duplicates + r.flagged} possible duplicate${r.duplicates + r.flagged === 1 ? '' : 's'} sent to review` } : { message: `${r.approved} lead${r.approved === 1 ? '' : 's'} added to your listing` }) : { message: `${r.imported} lead${r.imported === 1 ? '' : 's'} ready for review` })
                    }} />
    </PageReveal>
  )
}

export function ImportsView(props: { imports: ImportBatch[]; sources: string[]; liveSources: string[]; team?: readonly { name: string; email: string | null; phone: string | null }[] }) {
  return <View {...props} />
}
