'use client'

import { Fragment, useCallback, useRef, useState, type ReactNode } from 'react'
import { ColumnSettingsDrawer } from '@/components/om/column-settings'
import { ColumnResizer, useColumnWidths } from '@/components/om/column-resize'
import { gridTemplateFor, useColumnLayout, useTableColumns, type TableColumnDef } from '@/components/om/table-columns'
import { useColumnDrag } from '@/components/om/column-drag'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { FoldText } from '@/components/om/phone-fold'
import { MOBILE, PHONE_SIDEWAYS, useMediaQuery } from '@/lib/breakpoint'
import type { ListDivider } from '@/lib/listing-divider'
import styles from './plan.module.css'

/** (the calm UI build 2026-10-27 — 3-05) The head every table gives its row actions (a verb + ⋮) — on a phone's card that cell names nothing. */
const ACTIONS_HEAD = 'Next step'

/** (the pending pass 2026-11-03 — PK4's P-18 #6) Where the table stands sideways, written on the card as the house's right-frozen tables do
    (quotes · contracts · files · meetings — `useOverflowX` + `data-at-end`): `data-overflow` while its tracks run past the frame, `data-at-end`
    once it is scrolled to its right end (or does not scroll). A money list's frozen verb column (finance.module.css `.endFrozen`) casts the
    house's mirrored shadow while there is table under it; the 1px edge stays at rest. Attributes only — no state, no render. */
const markEdges = (el: HTMLElement) => {
  const over = el.scrollWidth > el.clientWidth + 1
  el.toggleAttribute('data-overflow', over)
  el.toggleAttribute('data-at-end', !over || el.scrollLeft + el.clientWidth >= el.scrollWidth - 2)
}

/**
 * (REG-704) One of Plan & AI credits' tables, on the listing's model like every table (REG-430 · 454 · 614): the first column frozen with
 * its 1px edge (the shadow only while scrolled sideways), heads resizable and draggable with the whole column travelling, the house
 * Column settings drawer from the section's tune button. A section head carries the title, one help line and the section's own tools.
 * (REG-727) The rules are the table core's (components/om/table-core.module.css, composed in plan.module.css); ≤767 each row is a card.
 */
export function CreditsTable<T>({ table, title, help, defs, rows, rowKey, cell, actions, empty, noResults, testId, rowAttrs, headTips, phoneCorner, divider = null }: {
  table: string
  title: string
  help?: ReactNode
  defs: readonly TableColumnDef[]
  rows: readonly T[]
  rowKey: (r: T) => string
  cell: (r: T, key: string) => ReactNode
  actions?: ReactNode
  empty: ReactNode
  /** (REG-729) A search that finds nothing: the house no-results state (TabSearchEmpty) in place of the empty line. */
  noResults?: ReactNode
  testId: string
  /** A row's own marks — the member an ask came from (`data-focus`). */
  rowAttrs?: (r: T) => Record<string, string | undefined>
  /** (UAT round 4, row 409) what a head's figure counts — a house InfoTip (size 24) after its label, by column key */
  headTips?: Partial<Record<string, ReactNode>>
  /** (the phone pass 2026-11-29 — REG-7384, the phone standard's rule 2) the column (its key) whose cell is the card's ⋮: on a phone it rides the
      card's top-right corner and names nothing (never "Actions · ⋮"), and the section's head reads its title and tools on one line with the help
      under them. Opt-in — the tables that don't pass it draw as before. */
  phoneCorner?: string
  /** (round 19, ST-05 — REG-8330) the house's quiet divider before the closed records (`openFirst`, lib/listing-divider.ts): the rows come in the list's own
      order, open ones first, and one row across every track says "Paid · 9" — `data-testid="list-divider"`, nothing to press. None when one kind is all there is. */
  divider?: ListDivider | null
}) {
  const mobile = useMediaQuery(MOBILE)
  const sideways = useMediaQuery(PHONE_SIDEWAYS)   // (round 19, ST-21) a phone held sideways reads a list's help as its first sentence and More — the rows come up the screen
  const prefs = useTableColumns(table, defs, mobile)
  const [settings, setSettings] = useState(false)
  const widths = useColumnWidths(table)
  const tracks = gridTemplateFor(prefs.columns, widths)
  const headRow = useRef<HTMLDivElement>(null)
  const L0 = useColumnLayout(prefs.columns, headRow)
  const D = useColumnDrag(prefs.columns, prefs.reorder)
  const L = { ...L0, style: (key: string) => ({ ...L0.style(key), ...D.style(key) }) }   /* (REG-614) the whole column travels with its head */
  const pin = (key: string) => (L.pinned(key) ? ` ${styles.pin}` : '')
  /* (the pending pass 2026-11-03) the card's sideways marks, read again when the frame or its head row change width (a column hidden, widened, the
     page turned) — the head row spans every track */
  const watchEdges = useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    markEdges(el)
    const ro = new ResizeObserver(() => markEdges(el))
    ro.observe(el)
    const head = el.querySelector('[role="row"]')
    if (head) ro.observe(head)
    return () => ro.disconnect()
  }, [])
  return (
    <section className={styles.section} aria-label={title} data-testid={testId} data-phone-corner={phoneCorner ? '' : undefined}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitles}>
          <h2 className={styles.sectionTitle}>{title}</h2>
          {help ? (sideways && typeof help === 'string' ? <FoldText className={styles.sectionHelp} min={0} testId="list-help" pressTestId="list-help-more">{help}</FoldText> : <span className={styles.sectionHelp}>{help}</span>) : null}
        </div>
        <div className={styles.sectionTools}>
          {actions}
          {mobile ? null : <Tooltip label="Column settings"><IconButton icon="tune" label="Column settings" onClick={() => setSettings(true)} /></Tooltip>}
        </div>
      </div>
      {rows.length === 0 ? noResults ?? <p className={styles.empty}>{empty}</p> : (
        <div className={styles.card} role="table" aria-label={title} data-drag-root="" data-cols={table} style={{ '--tracks': tracks } as React.CSSProperties}
             ref={watchEdges} onScroll={(e) => { e.currentTarget.toggleAttribute('data-scrolled', e.currentTarget.scrollLeft > 0); markEdges(e.currentTarget) }}>
          <div ref={headRow} className={styles.head} role="row">
            {prefs.columns.map((c) => (
              <div key={c.key} className={`${styles.hCell}${pin(c.key)}`} role="columnheader" data-col={c.key} data-pin-edge={L.edge(c.key) || undefined} style={L.style(c.key)} {...D.head(c.key)}>
                <span className={styles.hLabel}>{c.label}</span>
                {headTips?.[c.key] ?? null}
                <ColumnResizer table={table} column={c.key} label={c.label} min={c.locked ? 160 : 72} />
              </div>
            ))}
          </div>
          {rows.map((r, i) => (
            <Fragment key={rowKey(r)}>
            {divider && divider.at === i ? (
              <div className={styles.divider} role="row" data-divider="" data-testid="list-divider">
                <span className={styles.dividerLabel} role="cell" aria-colspan={prefs.columns.length} data-testid="list-divider-label">{divider.label}</span>
              </div>
            ) : null}
            <div className={styles.row} role="row" {...(rowAttrs?.(r) ?? {})}>
              {/* (REG-727) On a phone each row is a card: every line after the first column names itself with its head ("AI credits · 120").
                  (the calm UI build 2026-10-27 — 3-05) The row's actions — the "Next step" column (its verb and ⋮) — are the card's foot and name
                  nothing: never "Next step · Open ⋮". A column of facts keyed `next` with its own head (Contractors' "Next on site") keeps it. */}
              {prefs.columns.map((c) => (
                <div key={c.key} className={`${styles.cell}${pin(c.key)}`} role="cell" data-col={c.key} data-label={c.locked || c.label === ACTIONS_HEAD || c.key === phoneCorner ? undefined : c.label} data-corner={c.key === phoneCorner || undefined} data-pin-edge={L.edge(c.key) || undefined} style={L.style(c.key)}>{cell(r, c.key)}</div>
              ))}
            </div>
            </Fragment>
          ))}
        </div>
      )}
      <ColumnSettingsDrawer open={settings} onClose={() => setSettings(false)} pinning={{ max: 3 }} columns={prefs.all} onSave={prefs.save} onReset={prefs.reset} />
    </section>
  )
}
