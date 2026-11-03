'use client'

import { useId, useState } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { money2 } from '@/lib/quotes/math'
import { parseSavedUnder } from '@/lib/quotes/items-model'
import styles from './price-book.module.css'

const qtyWords = (n: number) => n.toLocaleString('en-SG', { maximumFractionDigits: 2 })

/**
 * (the pending pass 2026-11-03, B-Q2 — the build-ups round's own recommendation, `B34/outcome.md` Q3: "a later round shows 'Built from n parts'
 * in the item dialog") A Price book item saved from a quote with its parts (`price_book_items.lines_json`, REG-3910…) says so in its dialog —
 * read-only, one line that folds the parts open under it: each part's name, quantity and unit, and its cost for a member who sees costs (the
 * item came through the cost-sight projection: without them the cost is never sent). One short line says where parts change: a quote's Items,
 * saved back to the Price book. Nothing to edit here, so it is a press-able fold in a read-only dialog too (it sits outside `ReadOnlyScope`).
 * The house pieces: the dialog's own fold (How the Price book works) and the card table (REG-727). *(invented copy: "Built from n parts",
 * the note)*
 */
export function BuiltFromParts({ linesJson, costs }: { linesJson: string | null | undefined; costs: boolean }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const parts = parseSavedUnder(linesJson)?.partLines ?? []
  if (!parts.length) return null
  const n = parts.length
  return (
    <div className={styles.how} data-open={open || undefined} data-testid="item-parts">
      <Button appearance="text" iconStart={<Icon name="layers" size={18} />} iconEnd={<span className={styles.howChev} aria-hidden><Icon name="expand_more" size={20} /></span>}
              aria-expanded={open} aria-controls={id} onPress={() => setOpen((o) => !o)} data-testid="item-parts-toggle">{`Built from ${n} ${n === 1 ? 'part' : 'parts'}`}</Button>
      {open ? (
        <div id={id} className={styles.parts}>
          <div className={styles.partsTable} role="table" aria-label="Parts" data-card-table="" data-costs={costs || undefined}>
            <div className={styles.partsHead} role="row">
              <span role="columnheader">Part</span>
              <span role="columnheader" className={styles.partsNum}>Qty</span>
              <span role="columnheader">Unit</span>
              {costs ? <span role="columnheader" className={styles.partsNum}>Cost</span> : null}
            </div>
            {parts.map((p, i) => (
              <div key={i} className={styles.partsRow} role="row" data-testid="item-part">
                <span role="cell" className={styles.partsName}>{p.name.trim() || 'Untitled'}</span>
                <span role="cell" className={styles.partsNum}>{qtyWords(p.qty)}</span>
                <span role="cell" className={styles.partsUnit}>{p.unit ?? ''}</span>
                {costs ? <span role="cell" className={styles.partsNum}>{money2(p.costMinor)}</span> : null}
              </div>
            ))}
          </div>
          <p className={styles.partsNote}>Parts change on a quote’s Items — save the line to the Price book from there to keep a change here.</p>
        </div>
      ) : null}
    </div>
  )
}
