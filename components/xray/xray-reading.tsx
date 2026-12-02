'use client'

import type { ReactNode } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { MetaChip } from '@/components/om/meta-chip'
import { Tooltip } from '@/components/om/tooltip'
import { StatTile } from '@/components/om/stat-tile'
import type { TableColumn } from '@/components/om/table-columns'
import { moneyCard } from '@/lib/format'
import { money2 } from '@/lib/quotes/math'
import type { XrayBrand, XrayResult } from '@/lib/xray/compare'
import { XrayTable, type RowAction } from './xray-table'
import styles from './xray-result.module.css'

/* (the calm UI build 2026-10-27, 6-03 · W-289 · T-11) The summary's money in the card's whole dollars ("S$ 31,407"), one headline built from
   the reading's own numbers at display time, so every reading — an older one too — reads the same way; what is stored (`headline`, `footnote`)
   is left as it was. (the restore 2026-10-31, R-352 · R-353) the eyebrow over the headline and the footnote under the tiles are back in view. */
/* (the sales demo 2026-11-30, Q25) the summary's sentences say money as every sentence does — "S$26,209.00", as the points under them — the tiles keep the card's whole dollars (`moneyCard`) */
const m = (minor: number) => money2(Math.abs(minor))
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)
/** "Flo Design looks S$ 31,407 cheaper. Like-for-like, yours is S$ 20,963 more." — onPaper = theirs − yours, real = yours − theirs like-for-like. */
export function headlineOf(r: Pick<XrayResult, 'otherStudio' | 'onPaperMinor' | 'realDiffMinor'>): string {
  const O = r.otherStudio
  const paper = r.onPaperMinor < 0 ? `${O} looks ${m(r.onPaperMinor)} cheaper.` : r.onPaperMinor > 0 ? `${O} looks ${m(r.onPaperMinor)} more.` : 'On paper, the two quotes come to the same.'
  const like = r.realDiffMinor > 0 ? `Like-for-like, yours is ${m(r.realDiffMinor)} more.` : r.realDiffMinor < 0 ? `Like-for-like, yours is ${m(r.realDiffMinor)} less.` : 'Like-for-like, they come to the same.'
  return `${paper} ${like}`
}
/** The summary's footnote — how it's counted, in the card's money. */
export function countedOf(r: Pick<XrayResult, 'engine' | 'onPaperMinor' | 'yoursOnlyMinor' | 'theirsOnlyMinor' | 'unpricedCount' | 'quoteTotalMinor' | 'yoursMinor' | 'yourLabel'>): string {
  const base = `On paper the difference is ${m(r.onPaperMinor)} — their quote leaves out ${m(r.yoursOnlyMinor)} of work yours includes${r.theirsOnlyMinor ? ` (and yours leaves out ${m(r.theirsOnlyMinor)} of theirs)` : ''}${r.unpricedCount ? `, plus ${r.unpricedCount} ${plural(r.unpricedCount, 'item', 'items')} with no price given` : ''}.`
  if (!(r.engine && r.engine >= 2)) return base
  const total = r.quoteTotalMinor != null && r.quoteTotalMinor !== r.yoursMinor ? ` — with them, ${r.yourLabel.split(' · ')[0]} comes to ${money2(r.quoteTotalMinor)}` : ''
  return `${base} Both sides are compared on their line totals, before discounts and GST${total}.`
}
/** (W-214) The brands worth a word, the strongest first — high impact, then mild, then the rest. */
const IMPACT_RANK = { high: 0, mild: 1 } as const
const byImpact = (a: XrayBrand, b: XrayBrand) => (a.impact ? IMPACT_RANK[a.impact] : 2) - (b.impact ? IMPACT_RANK[b.impact] : 2)

/** A point to tell the client: its number, the sentence (or its question), the evidence for the studio under it, and — where it has one — its
    own "Say it as a question". (the restore 2026-10-31, R-354 · R-355) as before the calm UI build: the evidence in view, the switch per point. */
function Point({ p, asked, onToggle }: { p: XrayResult['points'][number]; asked: boolean; onToggle: () => void }) {
  return (
    <li className={styles.point}>
      <span className={styles.pointN}>{p.n}</span>
      <div className={styles.pointBody}>
        <span className={styles.say}>“{asked && p.asQuestion ? p.asQuestion : p.say}”</span>
        <span className={styles.evidence} data-testid="xray-evidence"><b>{p.evidenceLabel}</b> · {p.evidence}</span>
        {p.asQuestion ? <Button appearance="text" onPress={onToggle}>{asked ? 'Say it as a point' : 'Say it as a question'}</Button> : null}
      </div>
    </li>
  )
}

/** A brand worth a word: its name, trade and side, Your advantage or its Impact, its note and its sources. (the restore 2026-10-31, R-356 ·
    R-357) the Impact chip and the Sources line are back in view, as before the calm UI build. */
function BrandCard({ b }: { b: XrayBrand }) {
  return (
    <li className={styles.brand} data-tone={b.tone}>
      <div className={styles.brandHead}>
        <span className={styles.brandName}>{b.brand} <span className={styles.brandMeta}>{b.trade}{b.side === 'theirs' ? ' · in their quote' : b.side === 'yours' ? ' · in your quote' : ''}</span></span>
        {b.tone === 'advantage' ? <MetaChip color="green">Your advantage</MetaChip> : b.impact ? <MetaChip color={b.impact === 'high' ? 'red' : 'yellow'}>Impact: {b.impact}</MetaChip> : null}   {/* (sweep S3) the house chip, not a page-local pill */}
      </div>
      <span className={styles.brandText}>{b.text}</span>
      {b.sources.length ? <span className={styles.sources} data-testid="xray-sources">Sources · {b.sources.join(' · ')}</span> : null}
    </li>
  )
}

/**
 * A Quote X-Ray reading's four cards — the summary with its three figures, what to tell the client, the brands worth a word, the item-by-item
 * table — the record page's (REG-529, X-Ray parity REG-636…642) as they were, moved here unchanged so (pending modules S41b-3) the website's free
 * trial shows a visitor's reading in the very same cards: the record page brings its own presses (Send to client, the corrections, the
 * quote's link), the trial its own (Copy the message), each through these props.
 * (the calm UI build 2026-10-27 — 6-03 · 6-23) one headline, the tiles in whole dollars, one "Say it as a question" in the card head for every
 * point, the strongest brand first. (the restore 2026-10-31, R-352…R-358) Back as before the calm UI build: the eyebrow ("Comparing your quote
 * (Demo Studio · OM-10008 · …) with the quote from Flo Design") and "Yours (Demo Studio)", the footnote under the tiles, each point's evidence
 * and its own "Say it as a question", the Impact chips, the Sources lines, the table's legend.
 */
export function XrayReadingCards({ r, yourLabel, sayAction, asQuestion, onToggleQuestion, columns, onReorder, rowActions, onColumns, phone }: {
  r: XrayResult
  /** what the summary names as your quote — a link to it on the record page — in the eyebrow over the headline */
  yourLabel: ReactNode
  /** the What to tell the client card's own button */
  sayAction: ReactNode
  asQuestion: Record<number, boolean>
  onToggleQuestion: (n: number) => void
  columns: readonly TableColumn[]
  onReorder: (keys: string[]) => void
  rowActions?: (row: XrayResult['rows'][number]) => RowAction[]
  onColumns: () => void
  phone: boolean
}) {
  /* (REG-638, parity Q-09) Key points by 1.0's rules: advantages and risks as cards; a brand only their quote names with nothing to
     raise joins "We also checked"; one both quotes name is left out (an engine-1 reading's "note" on both sides included). */
  const cards = r.brands.filter((b) => b.tone === 'advantage' || b.tone === 'risk').slice().sort(byImpact)
  const checked = r.brands.filter((b) => b.tone === 'checked' || (b.tone === 'note' && b.side === 'theirs'))
  /* (6-23) one toggle for every point that has a question form: on when every one of them is said as its question */
  const askable = r.points.filter((p) => p.asQuestion)
  const allAsked = askable.length > 0 && askable.every((p) => asQuestion[p.n])
  const askAll = () => { for (const p of askable) if (!!asQuestion[p.n] === allAsked) onToggleQuestion(p.n) }
  const line = r.engine && r.engine >= 2 ? 'line totals, before GST' : null
  return (
    <>
      <section className={styles.card} aria-label="Summary" data-testid="xray-summary">
        <span className={styles.eyebrow} data-testid="xray-eyebrow">Comparing your quote ({r.yourStudio} · {yourLabel}) with the quote from <b>{r.otherStudio}</b></span>
        <h2 className={styles.headline}>{headlineOf(r)}</h2>
        <div className={styles.tiles}>
          {/* (UX audit C11) what the two figures count — the quote's own total has discounts and GST in it (the footnote gives it) */}
          <StatTile size="compact" label={`Yours (${r.yourStudio})`} value={moneyCard(r.yoursMinor)} testId="xray-tile-yours" help={line ?? undefined} />
          <StatTile size="compact" label={r.otherStudio} value={moneyCard(r.theirsMinor)} testId="xray-tile-theirs" help={line ?? undefined} />
          <StatTile size="compact" label="Like-for-like difference" tone="primary" value={moneyCard(Math.abs(r.realDiffMinor))} testId="xray-tile-real"
                    help={r.realDiffMinor > 0 ? 'yours more' : r.realDiffMinor < 0 ? 'yours less' : 'the same'} />
        </div>
        <p className={styles.footnote} data-testid="xray-counted-words"><Icon name="info" size={18} weight={300} /> <span>{countedOf(r)}</span></p>
      </section>

      <section className={styles.card} aria-label="What to tell the client" data-testid="xray-points">
        <div className={styles.cardHead}>
          <span className={styles.cardTitle}><Icon name="chat" size={20} weight={300} /> What to tell the client</span>
          <span className={styles.headActions}>
            {askable.length > 1 ? <Button appearance="text" onPress={askAll}>{allAsked ? 'Say it as a point' : 'Say it as a question'}</Button> : null}
            {sayAction}
          </span>
        </div>
        {r.points.length === 0 ? <span className={styles.none}>The two quotes line up — nothing to flag.</span> : (
          <ol className={styles.points}>
            {r.points.map((p) => <Point key={p.n} p={p} asked={!!asQuestion[p.n]} onToggle={() => onToggleQuestion(p.n)} />)}
          </ol>
        )}
      </section>

      <section className={styles.card} aria-label="Brands worth a word" data-testid="xray-brands">
        <div className={styles.cardHead}><span className={styles.cardTitle}><Icon name="verified" size={20} weight={300} /> Brands worth a word</span></div>
        {cards.length + checked.length === 0 ? <span className={styles.none}>Neither quote names a brand worth a word.</span> : (
          <ul className={styles.brands}>
            {cards.map((b, i) => <BrandCard key={`${b.brand}-${i}`} b={b} />)}
            {checked.length ? <li className={styles.also} data-testid="xray-checked">We also checked {checked.map((b) => b.brand).join(', ')} in their quote — nothing to flag.</li> : null}
          </ul>
        )}
      </section>

      <section className={styles.tableCard} aria-label="Item by item" data-testid="xray-items">
        <div className={styles.tableHead}>
          <span className={styles.cardTitle}>Item by item <span className={styles.count}>{r.compared} compared</span></span>
          <span className={styles.tableTools}>
            {/* (the restore 2026-10-31, R-358) the legend beside Column settings (a desk's and a tablet's; a phone's cards say it), as before the
                calm UI build — "no price", the one name the Status chip and the cells use */}
            <span className={styles.legend} data-testid="xray-legend"><span className={styles.swatch} data-status="yours-only" /> only in yours <span className={styles.swatch} data-status="theirs-only" /> only in theirs <span className={styles.swatch} data-status="unpriced" /> no price</span>
            {!phone ? <Tooltip label="Column settings"><IconButton icon="tune" label="Column settings" onClick={onColumns} /></Tooltip> : null}
          </span>
        </div>
        <XrayTable rows={r.rows} otherStudio={r.otherStudio} columns={columns} onReorder={onReorder} rowActions={rowActions} />
      </section>
    </>
  )
}
