'use client'

import type { CSSProperties, ReactNode } from 'react'
import { Tag } from '@/components/ds'
import { money2 } from '@/lib/quotes/math'
import type { PhotoPick, ReadingGrades, ReadingLine, ReadingRevision, ReadingSchedule, ReadingSection } from '@/components/templates/render/slices'
import type { GradeNo } from '@/lib/quotes/grades'
import type { BreakdownRow } from '@/lib/quotes/reading-breakdown'
import styles from './reading-cards.module.css'

/* (the pending calls build 2026-11-03 — card v1x-name-spaces) a name reads with the spaces it was typed with, as the paper prints it */
const keepSpaces = (name: string) => (/ {2}/.test(name) ? name.replace(/ {2,}/g, (run) => `${'\u00a0'.repeat(run.length - 1)} `) : name)

/* (Cut 3 follow-ups 2026-11-03 — his "As recommended" on question qp4, card c34) A S$0 line reads as the paper prints it: the template's "A line
   that costs nothing prints" (the reading line's `zero`) — Nothing leaves the amount blank, FOC or Inclusive say the word, 0.00 says S$0.00 — and
   its "qty × S$0.00" figures line goes, unless the template prints 0.00 (the paper leaves a S$0 unit price blank). A line with no `zero` reads as
   before. Shared by the client's cards and the studio's Quote screen (components/quotes/screen/document.tsx), so the two never drift. */
/** A line's figure: a S$0 amount in the template's zero words ('' for Nothing), any other amount in money. */
export const lineFigure = (minor: number, zero: ReadingLine['zero']): string => (minor === 0 && zero && zero !== '0.00' ? (zero === 'blank' ? '' : zero) : money2(minor))
/** Whether a line's "qty × unit price" figures line reads: not for a S$0 unit price the paper leaves blank. */
export const priceLineShown = (l: Pick<ReadingLine, 'unitPriceMinor' | 'zero' | 'noMoney'>): boolean => !l.noMoney && !(l.unitPriceMinor === 0 && l.zero && l.zero !== '0.00')
/** (Cut 9 2026-11-07 — 1.0's 84c2e2ca6) The Optional figure as a card says it — apart from the amount, never in the total. (invented copy, 1.0's column word) */
export const optionalWords = (l: Pick<ReadingLine, 'optionalMinor'>): string | null => (l.optionalMinor ? `Optional ${money2(l.optionalMinor)}` : null)

/**
 * (UX audit Q6, REG-597's phone cards for the client — extends REG-587) The confirmation page on a phone: the quote's lines as cards to
 * read — a section as a caption row with its amount, each line its name, description, quantity × price and amount — instead of an A4
 * page shrunk to 4px text. Built from the print's own sections (`readingSections`), so a card never shows what the print leaves out: the
 * client view's amounts decide what is priced (every line · one per section · the total only), a hidden line stays hidden, a line that
 * prints a word prints the word. "View as printed" (the page's) shows the A4.
 */
export function ReadingCards({ sections, optional, amounts, totalMinor, optionalTitle = 'Optional works', after = [], afterTitle = 'Priced after the contract', schedule = null, onPhoto, revisions = null, grades = null, focus = null, total2Minor , breakdown = [] }: { sections: ReadingSection[]; optional: ReadingLine[]; amounts: 'lines' | 'sections' | 'total'; totalMinor: number; optionalTitle?: string
  /** (UAT round 2026-11-01, wave C — item 1) Two grades offered (`readingSections`' `grades`): a graded line, section, stage and the total read both
      figures — "E1 S$6,840.00" over "E0 S$7,560.00" — until the page holds one (`focus`, the grade the client is choosing on the confirmation
      page): then that grade's figure, the other grade's under it in words (the proposal's phone drawing). `total2Minor` = the second grade's total. */
  grades?: ReadingGrades; focus?: GradeNo | null; total2Minor?: number
  /** (the sales demo 2026-11-30, REG-7470) what stands between the lines and the Total — the lines' sum, the discounts, the GST — in the paper's
      order (`readingBreakdown`); one grade only (two grades print both totals, as drawn) */
  breakdown?: BreakdownRow[]
  /** (UAT round 2026-11-01, wave A — item 5) a Revision numbers quote's key — the cards open with it, as the print does */ revisions?: ReadingRevision[] | null
  /** (S44T — call C1) the sections priced after the contract: estimates, never in the total */ after?: ReadingSection[]; afterTitle?: string
  /** (S44T — UAT row 332) the payment schedule the print shows — the cards end with it */ schedule?: ReadingSchedule | null
  /** (UAT round 2026-11-01 — row 518) a client's page: a line's photo opens larger */ onPhoto?: (p: PhotoPick) => void }) {
  const lineAmount = (l: ReadingLine) => (l.word ? l.word : l.noPrice ? (l.blank ? '' : '—') : l.noMoney ? '' : lineFigure(l.totalMinor, l.zero))   // (UAT row 521) blank where the print is · (qp4) a S$0 line in the template's zero words
  /* (wave C — item 1) a figure that differs by grade: the grade the page holds, else both stacked, each named · (qp4) a line's S$0 in its zero words */
  const two = !!grades
  const nameOf = (n: GradeNo) => grades!.names[n - 1]!
  const byGrade = (a: number, b: number, fig: (minor: number) => string = money2): ReactNode => (focus ? fig(focus === 2 ? b : a) : <span className={styles.amountTwo} data-testid="reading-two"><span>{nameOf(1)} {fig(a)}</span><span>{nameOf(2)} {fig(b)}</span></span>)
  const graded = (l: ReadingLine) => two && l.total2Minor !== undefined && !l.word && !l.noPrice && !l.noMoney
  const amountOf = (l: ReadingLine): ReactNode => (graded(l) ? byGrade(l.totalMinor, l.total2Minor!, (m) => lineFigure(m, l.zero)) : lineAmount(l))
  /** the card's figures line on a graded line: its quantity, and the other grade's figure while the page holds one ("18 ft run · E1 S$6,840.00") */
  const gradedSub = (l: ReadingLine) => {
    const q = l.qtyWords !== undefined ? l.qtyWords : `${l.qty} ${l.unit ?? ''}`.trim()
    if (!focus) return q
    const other: GradeNo = focus === 2 ? 1 : 2
    return [q, `${nameOf(other)} ${lineFigure(other === 2 ? l.total2Minor! : l.totalMinor, l.zero)}`.trim()].filter(Boolean).join(' · ')   // (qp4)
  }
  const sectionAmount = (s: ReadingSection): ReactNode => (two && s.total2Minor !== undefined ? byGrade(s.totalMinor, s.total2Minor) : money2(s.totalMinor))
  /* (UAT round 2026-11-01 — rows 518 · 619) a line's photo where the print shows the photos: the house square at 40, a tap opens it larger */
  const photo = (l: ReadingLine) => {
    if (!l.photo) return null
    // eslint-disable-next-line @next/next/no-img-element
    const square = <span className={styles.photo}><img src={l.photo} alt="" /></span>
    return onPhoto ? <button type="button" className={styles.photoBtn} onClick={() => onPhoto({ id: l.id, src: l.photo!, name: l.name })} aria-label={`See the photo of ${l.name || 'this line'} larger`} data-testid="reading-photo">{square}</button> : square   // (invented copy)
  }
  /* (Urban Home's sheet 2026-11-21 — UHD-154) a section's picture at its card's head, before its name — the line photos' square, a tap opens it larger */
  const sectionPicture = (s: ReadingSection) => {
    if (!s.picture) return null
    // eslint-disable-next-line @next/next/no-img-element
    const square = <span className={styles.photo}><img src={s.picture} alt="" /></span>
    return onPhoto ? <button type="button" className={styles.photoBtn} onClick={() => onPhoto({ id: s.id, src: s.picture!, name: s.label })} aria-label={`See the picture of ${s.label || 'this section'} larger`} data-testid="reading-section-picture">{square}</button> : <span data-testid="reading-section-picture">{square}</span>   // (invented copy)
  }
  /* (UAT round 2026-11-01 — item 4, REG-3922; the proposal's phone drawing) a sub-line reads inside its line's card — its name, its amount, an
     optional one says so — under a rule, never a card of its own */
  const subRow = (l: ReadingLine) => (
    <li key={l.id} className={styles.subLine} data-testid="reading-sub-line" data-removed={l.removed || undefined} data-optional={l.optional || undefined} style={l.ink ? { color: l.ink } : undefined}>
      <span className={styles.subName}><RevisionTag mark={l.mark} />{keepSpaces(l.name)}{l.optional && !l.optionalMinor ? ' · Optional' : ''}{optionalWords(l) ? ` · ${optionalWords(l)}` : ''}</span>
      {amounts === 'lines' ? <span className={styles.subAmount}>{amountOf(l)}</span> : null}
    </li>
  )
  /** The lines as cards: each line with the sub-lines that follow it. */
  const cards = (ls: ReadingLine[]) => {
    const out: ReactNode[] = []
    ls.forEach((l, k) => {
      if (l.sub) return   // it rides in its line's card (the print keeps a sub-line right after its line)
      const subs: ReadingLine[] = []
      for (let j = k + 1; j < ls.length && ls[j]!.sub; j++) subs.push(ls[j]!)
      out.push(card(l, subs))
    })
    return out
  }
  /** (UAT round 2026-11-01 — item 6a) the line's Client qty in its quantity's place, a dash printing the price alone · (the sales demo 2026-11-30, Q9) only the
      figures the template's Items table prints (`prints`: Qty · Unit price) · (Q8) then the line's own discount, so the card's figures reach its amount */
  const figuresOf = (l: ReadingLine): string => {
    const showQty = l.prints ? l.prints.qty : true
    const showRate = (l.prints ? l.prints.rate : true) && priceLineShown(l) && !graded(l)
    const qty = l.qtyWords !== undefined ? l.qtyWords : `${l.qty} ${l.unit ?? ''}`.trim()
    const base = graded(l) ? gradedSub(l) : showQty && showRate ? (qty ? `${qty} × ${money2(l.unitPriceMinor)}` : money2(l.unitPriceMinor)) : showQty ? qty : showRate ? money2(l.unitPriceMinor) : ''
    return [base, l.discountWords].filter(Boolean).join(' · ')
  }
  const card = (l: ReadingLine, subs: ReadingLine[] = []) => {
    const ink: CSSProperties | undefined = l.ink ? { color: l.ink } : undefined   // (item 5) One colour: a new or changed line in the kit's colour
    return (
      <li key={l.id} className={styles.card} data-testid="reading-card" data-photo={l.photo ? '' : undefined} data-removed={l.removed || undefined} data-mark={l.mark || undefined}>
        {photo(l)}
        <span className={styles.text}>
          <span className={styles.name} style={ink}><RevisionTag mark={l.mark} />{keepSpaces(l.name)}</span>
          {l.removed ? <span className={styles.sub}>Removed</span> : null}   {/* (item 5 — the drawing's word) */}
          {l.description && !l.removed ? <span className={styles.desc}>{l.description}</span> : null}
          {/* (UAT round 2026-11-01 — item 6a) the line's Client qty in its quantity's place, as the paper prints it — a dash prints the price alone */}
          {(() => { const f = amounts === 'lines' && !l.word && !l.noPrice && !l.removed ? figuresOf(l) : ''; return f ? <span className={styles.sub} data-testid={graded(l) ? 'reading-grade-sub' : undefined}>{f}</span> : null })()}   {/* (the sales demo 2026-11-30, Q9 · Q8) the template's own columns, and the line's discount */}
          {optionalWords(l) && !l.removed ? <span className={styles.sub} data-testid="reading-optional">{optionalWords(l)}</span> : null}   {/* (Cut 9 — 1.0's 84c2e2ca6) */}
        </span>
        {amounts === 'lines' ? <span className={styles.amount} style={ink}>{amountOf(l)}</span> : null}
        {subs.length ? <ul className={styles.subLines}>{subs.map(subRow)}</ul> : null}
      </li>
    )
  }
  return (
    <div className={styles.list} data-testid="reading-cards">
      {/* (UAT round 2026-11-01, wave A — item 5, Urban Home's Q-N7a) the revisions at the top — each one's name, day and why */}
      {revisions?.length ? <RevisionsCard revisions={revisions} /> : null}
      {sections.map((s) => (
        <section key={s.id} className={styles.section} aria-label={s.label || 'Items'}>
          {s.label ? (
            <div className={styles.caption} data-picture={s.picture ? '' : undefined}>
              {sectionPicture(s)}
              <span className={styles.captionName}>{s.label}</span>
              {amounts !== 'total' ? <span className={styles.captionAmount}>{sectionAmount(s)}</span> : null}
            </div>
          ) : null}
          <ul className={styles.cards}>{cards(s.lines)}</ul>
        </section>
      ))}
      {optional.length ? (
        <section className={styles.section} aria-label={optionalTitle}>
          <div className={styles.caption}><span className={styles.captionName}>{optionalTitle}</span><span className={styles.captionHint}>not in the total</span></div>
          <ul className={styles.cards}>{cards(optional)}</ul>
        </section>
      ) : null}
      {/* (wave C — item 1) the drawing's "Total with E0, GST included", or both totals while none is held */}
      {two && typeof total2Minor === 'number' ? <div className={styles.total} data-testid="reading-total-two"><span>{focus ? `Total with ${nameOf(focus)}` : 'Total'}</span><strong>{byGrade(totalMinor, total2Minor)}</strong></div>
        : (
          <>
            {breakdown.length ? (
              <dl className={styles.sums} data-testid="reading-breakdown">
                {breakdown.map((r) => <div key={r.key} className={styles.sumRow}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}
              </dl>
            ) : null}
            <div className={styles.total}><span>Total</span><strong>{money2(totalMinor)}</strong></div>
          </>
        )}
      {/* (S44T — call C1) the work priced after the contract, as the print names it: estimates, after the total, never in it */}
      {after.length ? (
        <section className={styles.section} aria-label={afterTitle} data-testid="reading-after">
          <div className={styles.caption}><span className={styles.captionName}>{afterTitle}</span><span className={styles.captionHint}>estimates · not in the total</span></div>
          {after.map((s) => (
            <div key={s.id} className={styles.section}>
              {s.label ? <div className={styles.caption} data-picture={s.picture ? '' : undefined}>{sectionPicture(s)}<span className={styles.captionName}>{s.label}</span>{amounts !== 'total' ? <span className={styles.captionAmount}>{sectionAmount(s)}</span> : null}</div> : null}
              <ul className={styles.cards}>{cards(s.lines)}</ul>
            </div>
          ))}
          <div className={styles.total}><span>Estimated total</span><strong>{money2(after.reduce((n, s) => n + s.totalMinor, 0))}</strong></div>
        </section>
      ) : null}
      {/* (S44T — UAT row 332) the schedule as the print shows it: each milestone, its share and its amount on one grid, the figures in columns */}
      {schedule ? (
        <section className={styles.section} aria-label={schedule.title || 'Payment schedule'} data-testid="reading-schedule">
          <div className={styles.caption}><span className={styles.captionName}>{schedule.title || 'Payment schedule'}</span></div>
          <div className={styles.schedule} role="table" aria-label={schedule.title || 'Payment schedule'}>
            {schedule.rows.map((r, i) => (
              <div key={i} className={styles.payRow} role="row">
                <span className={styles.payMark} role="cell">{r.mark}</span>
                <span className={styles.payWords} role="cell"><span className={styles.payLabel}>{r.label}</span>{r.due ? <span className={styles.sub}>{r.due}</span> : null}</span>
                <span className={styles.payShare} role="cell">{r.share ?? ''}</span>
                <span className={styles.payAmount} role="cell">{r.amountMinor !== null ? (two && typeof r.amount2Minor === 'number' ? byGrade(r.amountMinor, r.amount2Minor) : money2(r.amountMinor)) : ''}</span>
              </div>
            ))}
            {schedule.total ? (
              <div className={styles.payRow} data-total role="row">
                <span className={styles.payMark} role="cell" />
                <span className={styles.payWords} role="cell"><span className={styles.payLabel}>Total</span></span>
                <span className={styles.payShare} role="cell">{schedule.total.share ?? ''}</span>
                <span className={styles.payAmount} role="cell">{schedule.total.amountMinor !== null ? (two && typeof schedule.total.amount2Minor === 'number' ? byGrade(schedule.total.amountMinor, schedule.total.amount2Minor) : money2(schedule.total.amountMinor)) : ''}</span>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  )
}

/** (UAT round 2026-11-01, wave A — item 5) A line's revision mark on its card — "R1", or Words' "New" — before its name, as the print's margin
    carries it. Shared by the client's cards and the studio's Quote screen. */
export function RevisionTag({ mark }: { mark?: string }) {
  if (!mark) return null
  return <span className={styles.mark} data-testid="reading-mark"><Tag appearance="outlined">{mark}</Tag></span>
}

/** (item 5) "What changed": the revisions a Revision numbers quote lists at its top — "R1 · 12 Oct ’26 · Kitchen carpentry replaced …". */
export function RevisionsCard({ revisions }: { revisions: ReadingRevision[] }) {
  return (
    <section className={styles.revisions} aria-label="What changed" data-testid="reading-revisions">
      <span className={styles.revisionsTitle}>What changed</span>   {/* (invented copy — the drawing's words) */}
      {revisions.map((r) => (
        <p key={r.name} className={styles.revisionsRow}><b>{r.name}</b> · {r.day}{r.note ? ` · ${r.note}` : ''}</p>
      ))}
    </section>
  )
}
