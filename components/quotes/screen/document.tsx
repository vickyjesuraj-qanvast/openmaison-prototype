'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { money2 } from '@/lib/quotes/math'
import type { ReadingLine, ReadingSection, readingSections } from '@/components/templates/render/slices'
import { ReadingCards, lineFigure, optionalWords, priceLineShown } from '@/components/quotes/confirm/reading-cards'
import { PhotoViewer } from '@/components/portal/project/photo-viewer'   // (Urban Home's sheet 2026-11-21 — UHD-154) a section's picture larger
import styles from './document.module.css'

export type Reading = NonNullable<ReturnType<typeof readingSections>>

/**
 * (Quotes on the move, P-01) The quote as a document on the Quote screen — the confirmation page's reading cards (REG-597's phone card,
 * read-only), built from the print's own sections (`readingSections`), so the screen never shows what the print leaves out. Each section
 * is a fold — its name, its line count and its amount on the head, the lines under it; the first opens, the rest wait (the drawn screen 2).
 * The tail — the optional works, the Total, the sections priced after the contract and the payment schedule — is `ReadingCards` itself,
 * so one component draws them on the client's page and here. "As printed" opens the Preview's paper viewer.
 */
export function QuoteDocument({ reading, totalMinor, lineCount, onAsPrinted, total2Minor }: { reading: Reading | null; totalMinor: number; lineCount: number; onAsPrinted: () => void
  /** (UAT round 2026-11-01, wave C — item 1) the second grade's total while two grades are offered */ total2Minor?: number }) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(reading?.sections[0] ? [reading.sections[0].id] : []))
  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  /* (wave C — item 1, the drawing's phone note) a graded line and section read both grades: "E1 S$6,840.00 · E0 S$7,560.00" */
  const g = reading?.grades ?? null
  const both = (a: number, b: number | undefined, fig: (minor: number) => string = money2) => (g && typeof b === 'number' ? `${g.names[0]} ${fig(a)} · ${g.names[1]} ${fig(b)}` : fig(a))
  /* (Cut 3 follow-ups 2026-11-03 — question qp4, card c34) a S$0 line as the client's cards read it: the template's zero words, no "× S$0.00" */
  const lineAmount = (l: ReadingLine) => (l.word ? l.word : l.noPrice ? '—' : l.noMoney ? '' : both(l.totalMinor, l.total2Minor, (m) => lineFigure(m, l.zero)))
  const amounts = reading?.amounts ?? 'lines'
  /* (Urban Home's sheet 2026-11-21 — UHD-154, Vicky: "go with your recommendations") a section's picture at its head, as the phone's Items card has
     it — the line photos' 40 square in a 44 press beside the fold; a press opens it larger in the house photo viewer, which walks the quote's
     section pictures in order. A section without one keeps its head as it was. */
  const pictures = (reading ? [...reading.sections, ...reading.after] : []).flatMap((x) => (x.picture ? [{ id: x.id, src: x.picture, name: x.label || 'Items' }] : []))
  const [viewer, setViewer] = useState<{ index: number; open: boolean } | null>(null)
  const card = (l: ReadingLine) => (
    <li key={l.id} className={styles.card} data-testid="reading-card">
      <span className={styles.text}>
        <span className={styles.name}>{l.name}</span>
        {l.description ? <span className={styles.desc}>{l.description}</span> : null}
        {amounts === 'lines' && !l.word && !l.noPrice && priceLineShown(l) ? <span className={styles.sub}>{`${l.qty} ${l.unit ?? ''} × ${money2(l.unitPriceMinor)}`.replace('  ', ' ')}</span> : null}
        {optionalWords(l) ? <span className={styles.sub} data-testid="reading-optional">{optionalWords(l)}</span> : null}   {/* (Cut 9 — 1.0's 84c2e2ca6) */}
      </span>
      {amounts === 'lines' ? <span className={styles.amount} data-grades={g && typeof l.total2Minor === 'number' && !l.word && !l.noPrice && !l.noMoney ? '' : undefined}>{lineAmount(l)}</span> : null}
    </li>
  )
  const head = (s: ReadingSection, on: boolean, n: number) => (
    <button type="button" className={styles.head} aria-expanded={on} onClick={() => toggle(s.id)} data-testid="document-section">
      <span className={styles.headName}>{s.label || 'Items'}</span>
      <span className={styles.headCount}>{n} {n === 1 ? 'item' : 'items'}</span>
      {amounts !== 'total' ? <span className={styles.headAmount} data-grades={g && typeof s.total2Minor === 'number' ? '' : undefined}>{both(s.totalMinor, s.total2Minor)}</span> : null}
      <span className={styles.chev} aria-hidden><Icon name="expand_more" size={24} /></span>
    </button>
  )
  const section = (s: ReadingSection) => {
    const on = open.has(s.id)
    const n = s.lines.length
    return (
      <section key={s.id} className={styles.section} aria-label={s.label || 'Items'} data-open={on || undefined}>
        {s.picture ? (
          <div className={styles.headRow}>
            <button type="button" className={styles.picBtn} onClick={() => setViewer({ index: Math.max(0, pictures.findIndex((x) => x.id === s.id)), open: true })} aria-label={`See the picture of ${s.label || 'this section'} larger`} data-testid="document-section-picture">   {/* (invented copy) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className={styles.pic}><img src={s.picture} alt="" /></span>
            </button>
            {head(s, on, n)}
          </div>
        ) : head(s, on, n)}
        {on ? <ul className={styles.cards}>{s.lines.map(card)}</ul> : null}
      </section>
    )
  }
  return (
    <div className={styles.doc} data-testid="quote-document">
      <div className={styles.docHead}>
        {/* (the restore 2026-10-31, R-195 — the calm UI build's 4-28 had left the head without its count) the document's own count, in items */}
        <span className={styles.count}>{lineCount} {lineCount === 1 ? 'item' : 'items'}</span>
        <Button appearance="text" iconStart={<Icon name="description" size={20} />} onPress={onAsPrinted} data-testid="as-printed">See it as printed</Button>
      </div>
      {reading ? (
        <>
          {reading.sections.map(section)}
          {/* the tail as the client's page draws it: the optional works, the Total, the estimates after the contract — the schedule is the
              screen's own folded row (with its amounts and dues), so it is not printed twice */}
          <ReadingCards sections={[]} optional={reading.optional} amounts={reading.amounts} totalMinor={totalMinor} after={reading.after} afterTitle={reading.afterTitle} schedule={null} grades={reading.grades} total2Minor={total2Minor} />   {/* (wave C — item 1) */}
        </>
      ) : (
        <p className={styles.none}>This template prints no item list — open See it as printed to read the quote as the client gets it.</p>
      )}
      {viewer && pictures.length ? <PhotoViewer open={viewer.open} title={pictures[viewer.index]?.name || 'Photo'} photos={pictures} index={viewer.index} onIndex={(i) => setViewer((v) => (v ? { ...v, index: i } : v))} onClose={() => setViewer((v) => (v ? { ...v, open: false } : v))} /> : null}   {/* (UHD-154) */}
    </div>
  )
}
