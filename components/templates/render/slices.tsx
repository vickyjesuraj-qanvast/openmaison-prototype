'use client'

import { cloneElement, createContext, Fragment, isValidElement, useContext, type CSSProperties, type ReactElement, type ReactNode } from 'react'
import { AFTER_TITLE, BANK_ROW_LABEL, CONTINUED_WORD, detailsLook, headingStyleOf, mm, PACKAGE_LABEL, SUB_OPTIONAL, PHOTO_MM, resolveColor, rowLinesOf, subtotalStyleOf, type BrandKit, type ItemsSpaceKey, type BankBlock, type DetailsBlock, type ItemsBlock, type ItemsColumn, type ItemsColumnKey, type PaymentsBlock, type SignatureBlock, type SummaryBlock, type TextSourceBlock, type TitleBlock, type TotalBand, type TotalsBlock, type TemplateDesign, BANK_ROWS, defaultGapMm, PAID_LABEL } from '@/lib/templates/model'
import { docDate, fieldValues, resolveFields, resolveFieldsOnly, variationTotalsLabel } from '@/lib/templates/fields'
import type { ClientView } from '@/lib/templates/client-view'
import { docEntity, docInGrade, docOffersTwo, docTotals, docTotalsOf, fixedWord, type DocItem, type DocTotals } from '@/lib/templates/data'
import { chosenWords, gradeLabel, gradeName, type GradeNo } from '@/lib/quotes/grades'   // (UAT round 2026-11-01, wave C — item 1) two grades
import { gradedRowIds, GRADE_SPLIT } from '@/lib/templates/grades-print'
import { lineTotalMinor, money2, printsWord, unitPriceMinor } from '@/lib/quotes/math'
import { printsNoMoney, sections, showsRemoved, type Line, type Section } from '@/lib/templates/item-sections'   // (S44F — NB-03) · (Cut 9)
import { revName, specLine, usesRNames, versionInk, versionTitle } from '@/lib/quotes/diff'   // (S44F — NB-01) · (UAT round 2026-11-01, wave A — item 5)
import { changeMarkOf, DEFAULT_BRAND, mergeBrand, removedInkOf, wordsCarryPct, type ChangeMark } from '@/lib/templates/model'   // (UAT round 2026-11-01, wave A — item 5)
import { ACROSS_COLUMNS, PAPER_MM, sectionPictureMm, sectionPicturesOn } from '@/lib/templates/model'   // (Urban Home's sheet 2026-11-21 — UHD-135 · UHD-154)
import { kitHtml } from '@/lib/templates/kit-html'   // (S44T — call C2's print side)
import { specRuns } from '@/lib/templates/spec-words'   // (pending calls 2026-11-03 — card c32)
import { sanitizeContractHtml } from '@/lib/contracts/sanitize'
import { clientQtyWords, HIGHLIGHT_KIND, htmlToPlain, isHighlight, isPackageLine, printAsWord } from '@/lib/quotes/items-model'
import { KvTable, SignatureColumns, type RenderCtx } from './canvas'
import { chipHtml, readChips } from './field-chips'   // (UAT round 2026-11-01 — row 479)
import chips from './field-chips.module.css'
import { moneyText, pt, ROW_PAD, textCss } from './styles'
import { escapedValues, printedLinks, sanitizeRichHtml, textPieces } from '@/lib/rich-html'   // (S44Q, triage §12.1 · row 321; S44G — NB-08 links)
import styles from './document.module.css'

export type PageCtx = { page: number; pages: number; pageTotalMinor: number; pageTotals: number[] }
export type SliceNode = ReactNode | ((ctx: PageCtx) => ReactNode)
export type Slice = {
  key: string
  blockId: string
  node: SliceNode
  breakBefore?: boolean
  keepWithNext?: boolean
  /** Rows of one table: the head repeats on a continuation page, the rows add to the page total, the page can fill with empty rows. */
  tableId?: string
  isHead?: boolean
  amountMinor?: number
  groupKey?: string
  groupStart?: boolean
  padTop?: number
  padBottom?: number
  /** (S44T — UAT row 293) A line whose description may run on across pages: its id, when it has more than one piece to break between. */
  splitLine?: string
  /** (Urban Home's sheet 2026-11-21 — UHD-154) A section's picture starts in this row and hangs down beside the rows after it: its height from the
      slice's top. The page keeps the picture whole — it starts the row on a new page when it wouldn't fit — and the row after the section's last
      one starts below it. */
  pictureH?: number
  /** (UHD-154) The run of rows a section's picture sits beside (its section's rows from its first line), by one id. */
  picRun?: string
}
export type TableExtras = { head: ReactNode; filler: ReactNode; pageTotal: (ctx: PageCtx) => ReactNode; fillPage: boolean; pageTotals: boolean; keepGroups: boolean
  /** (UAT round 2026-11-01 — row 540) Each section's heading as a continuation page reprints it — "Kitchen (cont’d)" — by the section's group
      key; only while the table's "Repeat a section's heading on the next page" is on. */
  cont?: Record<string, ReactNode> }
export type Built = { slices: Slice[]; tables: Record<string, TableExtras> }

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const ROMAN: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]
/** i · ii · iii · iv — a line's mark in the "1 · a · i" numbering (Dane UAT, Figma 1518:77). */
const toRoman = (n: number) => { let out = ''; let left = n; for (const [v, r] of ROMAN) while (left >= v) { out += r; left -= v } return out }
/* (Projects round 5) a body the studio wrote (T&Cs, notes, a description) keeps its own words on a variation order — only the template's say "Variation order"
   (S44Q, triage §12.1) Every body drawn here passes the house allowlist, and a field's value goes in as words — a client's name is never markup.
   (S44G — NB-08) …and a link in it opens beside the quote (`printedLinks`). */
const html = (h: string, values: Record<string, string>) => ({ __html: printedLinks(sanitizeRichHtml(resolveFieldsOnly(h, escapedValues(values)))) })

/* ── items ── (S44F) the sections the table prints — `sections()` and its types — live in lib/templates/item-sections.ts, shared with the client
   projection (lib/quotes/client-quote.ts) so a client page's sums land on the very sections drawn here */
/** (UX audit Q6) One line as the client's phone reads it — the words the print gives it, nothing the print leaves out.
    (UAT round 2026-11-01 — rows 518 · 619) `photo` = its picture, only while the print shows the line photos; (row 521) `blank` = a line shown
    without its price prints nothing there, as the print does. */
export type ReadingLine = { id: string; name: string; description: string | null; qty: number; unit: string | null; unitPriceMinor: number; totalMinor: number; word: string | null; noPrice: boolean; optional: boolean; photo?: string | null; blank?: boolean
  /** (the sales demo 2026-11-30, Q9) which of the quantity and the rate the template's columns print — the phone cards follow it */ prints?: { qty: boolean; rate: boolean }
  /** (the sales demo 2026-11-30, Q8) the line's own discount in words ("10% off"), where the card prints a figure it moved */ discountWords?: string
  /** (UAT round 2026-11-01, wave A — item 5) A revision's mark as the print gives it — "R1" (Revision numbers), "New" · "Changed in R2" (Words) —
      `removed`: the line the revision took out, struck (it never counts), and `ink`: One colour's kit colour on a new or changed line. */
  mark?: string; removed?: boolean; ink?: string
  /** (UAT round 2026-11-01 — item 6a) the Client qty as the paper prints it: words, '' for nothing, absent = the number */ qtyWords?: string
  /** (UAT round 2026-11-01 — item 4) a sub-line: its card is the line's above it — it reads inside that card */ sub?: boolean
  /** (UAT round 2026-11-01, wave C — item 1) two grades offered: a graded line's second-grade total and unit price, where its price prints
      (absent = it reads the same in both grades) */
  total2Minor?: number; unitPrice2Minor?: number
  /** (Cut 3 follow-ups 2026-11-03 — question qp4, card c34) the template's "A line that costs nothing prints" (`ItemsBlock.zeroAmount`): a card
      reads a S$0 amount and a S$0 unit price as the paper prints them — Nothing, the word (FOC · Inclusive), or 0.00 */
  zero?: ItemsBlock['zeroAmount']
  /** (Cut 9 2026-11-07 — 1.0's 04e01dea9 · 5e1f11ead · 84c2e2ca6) the line's money cells print empty: its amount and its "qty × price" line stay off the card, as off the paper */
  noMoney?: boolean
  /** (Cut 9 — 1.0's 84c2e2ca6) its Optional figure, where the print shows it — never in a total */ optionalMinor?: number }
/** (item 5) The revisions the key at the top of a Revision numbers quote lists — the cards' "What changed". */
export type ReadingRevision = { name: string; day: string; note: string | null }

/* ── (UAT round 2026-11-01 — row 518: "Can we also make this clickable (click to view larger image)?") A line's photo on a client's page opens
   larger: the page that holds the document (the client's quote stage) hands the document what a press does; everywhere else — the template
   editor, Preview, the print — the photo is a picture and nothing more. ── */
export type PhotoPick = { id: string; src: string; name: string }
export const PhotoTap = createContext<((p: PhotoPick) => void) | null>(null)
/** A line's photo at its size: a square, the picture fills it (as it always printed); a press opens it larger where the page allows. */
function LinePhoto({ id, src, name, px }: PhotoPick & { px: number | null }) {
  const tap = useContext(PhotoTap)
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img className={styles.thumb} src={src} alt="" style={px ? { width: px, height: px } : undefined} />
  if (!tap) return img
  return <button type="button" className={styles.photoTap} data-line-photo={id} aria-label={`See the photo of ${name || 'this line'} larger`} onClick={(e) => { e.stopPropagation(); tap({ id, src, name }) }}>{img}</button>   /* (invented copy) */
}
/* (Urban Home's sheet 2026-11-21 — UHD-154) A section's picture beside its lines: held at the top of the section's first line, in the column of its own,
   and hanging down beside the rows after it (the page keeps room for it); a press opens it larger where the page allows, as a line's photo does. */
function SectionPicture({ id, src, name, w, h }: PhotoPick & { w: number; h: number }) {
  const tap = useContext(PhotoTap)
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img src={src} alt="" />
  const box: CSSProperties = { width: w, height: h }
  if (!tap) return <span className={styles.secPic} style={box} data-section-picture={id}>{img}</span>
  return <button type="button" className={`${styles.secPic} ${styles.secPicTap}`} style={box} data-section-picture={id} aria-label={`See the picture of ${name || 'this section'} larger`} onClick={(e) => { e.stopPropagation(); tap({ id, src, name }) }}>{img}</button>   /* (invented copy) */
}
/* (UHD-135) A cell that prints nothing — no words, no figure, no mark: empty, a blank string, or a fragment of nothing */
const emptyNode = (n: ReactNode): boolean => n === null || n === undefined || n === false || n === '' || (Array.isArray(n) && n.every(emptyNode)) || (isValidElement(n) && n.type === Fragment && emptyNode((n.props as { children?: ReactNode }).children))
export type ReadingSection = { id: string; label: string; totalMinor: number; lines: ReadingLine[]; /** (wave C — item 1) a section holding graded lines: its second grade's sum */ total2Minor?: number
  /** (Urban Home's sheet 2026-11-21 — UHD-154) the section's picture, where the print shows it — the card's head; a press opens it larger */ picture?: string }
/** (S44T — UAT row 332) The payment schedule as the phone's cards end with it: each milestone, its share (or a fixed row's word), its amount. */
export type ReadingPayment = { mark: string; label: string; share: string | null; amountMinor: number | null; due: string | null; /** (wave C — item 1) the second grade's */ amount2Minor?: number | null }
export type ReadingSchedule = { title: string; rows: ReadingPayment[]; total: { share: string | null; amountMinor: number | null; amount2Minor?: number | null } | null }
/** (UAT round 2026-11-01, wave C — item 1) The grades a quote offers while its client hasn't chosen — the cards read both figures; null otherwise. */
export type ReadingGrades = { names: [string, string]; noun: string } | null
/**
 * (UX audit Q6, REG-597's phone cards for the client) The quote's lines as the confirmation page's reading cards: the SAME sections, lines,
 * hidden-line and optional rules and amounts the printed page draws (`sections`), from the template's Items block and the quote's client
 * view — so the cards never show what the print would not. `amounts` = what the client sees priced (REG-585). `null` = the template prints
 * no Items block (the page then shows the print).
 */
export function readingSections(design: TemplateDesign, data: RenderCtx['data'], view: ClientView, /** (item 5) the kit One colour's ink reads */ brand: BrandKit = DEFAULT_BRAND): { sections: ReadingSection[]; optional: ReadingLine[]; amounts: ClientView['amounts']
  /** (S44T — call C1) the sections priced after the contract — estimates, out of the total */ after: ReadingSection[]; afterTitle: string
  /** (S44T — UAT row 332) the schedule the print shows, null when it shows none */ schedule: ReadingSchedule | null
  /** (UAT round 2026-11-01, wave A — item 5) the key at the print's top, while it prints one */ revisions: ReadingRevision[] | null
  /** (UAT round 2026-11-01, wave C — item 1) the grades offered, while the client hasn't chosen */ grades: ReadingGrades } | null {
  const b = design.blocks.find((x): x is ItemsBlock => x.kind === 'items' && !x.hidden)
  if (!b) return null
  const cols = b.columns.filter((c) => c.on && view.columns[c.key] !== false)
  const { main, optional, after } = sections(b, data.items, view, data.studio.tradeNotes ?? {}, cols.some((c) => c.key === 'optional'), data.sums?.print, data.quote.version)   // (S44F — NB-03 · NB-01)
  const descriptions = view.descriptions && b.descriptions !== 'none'
  const photos = b.photos && view.photos   // (UAT rows 518 · 619) the cards show a line's photo only where the print does
  /* (UAT round 2026-11-01, wave C — item 1) two grades offered: the same sections in the second grade, a graded line's and section's second figures */
  const two = docOffersTwo(data)
  const data2 = two ? docInGrade(data, 2) : null
  const g2 = data2 ? sections(b, data2.items, view, data.studio.tradeNotes ?? {}, cols.some((c) => c.key === 'optional'), data2.sums?.print, data.quote.version) : null
  const l2s = new Map<string, Line>(g2 ? [...g2.main, ...g2.after].flatMap((x) => x.lines).concat(g2.optional).map((l) => [l.id, l]) : [])
  const s2s = new Map<string, number>(g2 ? [...g2.main, ...g2.after].map((x) => [x.id, x.totalMinor]) : [])
  const gradedIds = two ? gradedRowIds(data.items) : new Set<string>()
  const second = (l: Line): Pick<ReadingLine, 'total2Minor' | 'unitPrice2Minor'> => { const x = gradedIds.has(l.id) ? l2s.get(l.id) : undefined; return x ? { total2Minor: x.noPrice ? 0 : lineTotalMinor(x), unitPrice2Minor: unitPriceMinor(x) } : {} }
  const section2 = (x: Section): Pick<ReadingSection, 'total2Minor'> => (two && x.lines.some((l) => gradedIds.has(l.id)) ? { total2Minor: s2s.get(x.id) ?? x.totalMinor } : {})
  const pictureOf = (x: Section): Pick<ReadingSection, 'picture'> => (sectionPicturesOn(b) && x.picture ? { picture: x.picture } : {})   // (UHD-154) where the print shows it
  /* (the sales demo 2026-11-30, Q9 · Q8) the cards' figures line follows the template's columns: Qty and Unit price print only where the table does,
     and a line's own discount says itself where the card prints a figure it moved (or the table prints a Discount column) */
  const prints = { qty: cols.some((c) => c.key === 'qty' || c.key === 'qtyUnit'), rate: cols.some((c) => c.key === 'unitPrice') }
  const discountOn = cols.some((c) => c.key === 'discount')
  const discountWordsOf = (l: Line): string | undefined => {
    if (!(prints.rate || discountOn) || l.noPrice || l.underWord) return undefined
    return l.discountMode === 'amount' ? (l.discountMinor ? `${money2(l.discountMinor)} off` : undefined) : l.discountPct ? `${l.discountPct}% off` : undefined
  }
  const figureShown = (l: Line) => view.amounts === 'lines' && cols.some((c) => c.key === 'optional') && !l.noPrice && !l.underWord && (l.optionalMinor ?? 0) > 0   // (Cut 9 — 1.0's 84c2e2ca6)
  const line = (l: Line): ReadingLine => {
    const plain = l.descriptionHtml ? htmlToPlain(l.descriptionHtml) : l.description
    return {
      id: l.id, name: l.name, description: descriptions && plain ? (b.descriptions === 'first' && !(isPackageLine(l) && !l.underWord) ? plain.split('\n')[0] ?? null : plain) : null,   // (UAT row 521, wave A) a package's whole scope, as it prints
      qty: l.qty, unit: l.unit, unitPriceMinor: unitPriceMinor(l), totalMinor: l.noPrice ? 0 : lineTotalMinor(l),
      word: printsWord(l) ? printAsWord(l) : l.underWord ? l.underWordText ?? null : null, noPrice: l.noPrice && !l.underWord, optional: l.optional,   // (S44I — M17) a phone card says the section's word
      ...(photos && l.thumb ? { photo: l.thumb } : {}), ...(b.noPriceMark === 'blank' ? { blank: true } : {}),   // (UAT rows 518 · 521)
      ...readingMark(l, view, rv, data.quote.version),   // (UAT round 2026-11-01, wave A — item 5)
      ...(clientQtyWords(l) !== null ? { qtyWords: clientQtyWords(l)! } : {}),   // (UAT round 2026-11-01 — item 6a)
      ...(l.subOf ? { sub: true } : {}),   // (UAT round 2026-11-01 — item 4) inside its line's card
      ...second(l),   // (wave C — item 1)
      zero: b.zeroAmount,   // (qp4) the template's zero choice, as the print reads it
      prints, ...(discountWordsOf(l) ? { discountWords: discountWordsOf(l)! } : {}),   // (the sales demo 2026-11-30, Q9 · Q8)
      /* (Cut 9) what the paper's cells do: empty money; and a manual figure stands in the Optional column, an optional line's Total empty beside it */
      ...(printsNoMoney(b, l) || (l.optional && figureShown(l)) ? { noMoney: true } : {}),
      ...(figureShown(l) ? { optionalMinor: l.optionalMinor! } : {}),
    }
  }
  /* (item 5) a removed line prints where it stood, struck — so its card stands there too, struck (before, the cards left it out) */
  const rv = revisionLook(b, data, mergeBrand(brand, design.brand))
  const keyed = rv.look === 'numbers' && view.changes && data.quote.version > 1 ? readingRevisions(data, view, rv, design.page.dateFormat) : []
  return {
    sections: main.map((s) => ({ id: s.id, label: s.label, totalMinor: s.totalMinor, lines: s.lines.map(line), ...section2(s), ...pictureOf(s) })),
    optional: b.optionalSection && view.optionalWorks ? optional.map(line) : [],
    amounts: view.amounts,
    after: after.map((s) => ({ id: s.id, label: s.label, totalMinor: s.totalMinor, lines: s.lines.map(line), ...section2(s), ...pictureOf(s) })),
    afterTitle: b.afterTitle?.trim() || AFTER_TITLE,
    schedule: readingSchedule(design, data, view),
    revisions: keyed.length ? keyed : null,
    grades: two && data.grades ? { names: data.grades.names, noun: data.grades.noun } : null,   // (wave C — item 1)
  }
}

/** (UAT round 2026-11-01, wave A — item 5) A line's mark on a card, as the print gives it: the revision's name (Revision numbers), the words
    (Words: "New", or every version's "New in R1 · Changed in R2"), the colour (One colour); a removed line struck. */
function readingMark(l: Line, view: ClientView, rv: RevisionLook, version: number): Pick<ReadingLine, 'mark' | 'removed' | 'ink'> {
  if (!view.changes || version < 2) return {}
  const every = view.changesSince === 'all'
  const removed = l.change === 'removed'
  const h = every ? l.history ?? null : null
  const addedIn = every ? h?.addedIn ?? null : null
  const changedIns = every && !removed ? h?.changedIn ?? [] : []
  const removedIn = every && removed ? h?.removedIn ?? version : null
  const added = every ? !!addedIn && !removed : l.change === 'added'
  const changed = every ? changedIns.length > 0 : l.change === 'changed'
  const out: Pick<ReadingLine, 'removed'> = removed ? { removed: true } : {}
  if (rv.look === 'numbers') {
    const vs = every ? [...new Set([...(added && addedIn ? [addedIn] : []), ...changedIns, ...(removedIn ? [removedIn] : [])])].sort((x, z) => x - z) : added || removed || changed ? [version] : []
    return vs.length ? { ...out, mark: vs.map((v) => revName(v, rv.r)).join(' ') } : out
  }
  if (rv.look === 'words') {
    const last = changedIns[changedIns.length - 1]
    const words = every ? [added && addedIn ? `New in ${revName(addedIn, rv.r)}` : '', changed && last ? `Changed in ${revName(last, rv.r)}` : '', removedIn ? `Removed in ${revName(removedIn, rv.r)}` : ''].filter(Boolean).join(' · ') : added ? 'New' : ''
    return words ? { ...out, mark: words } : out
  }
  return added || changed ? { ...out, ink: rv.changeInk } : out
}
/** (item 5) The key's revisions as the cards' "What changed" lists them — the same ones the print's key does. */
function readingRevisions(data: RenderCtx['data'], view: ClientView, rv: RevisionLook, dateFormat: TemplateDesign['page']['dateFormat']): ReadingRevision[] {
  const list = (view.changesSince === 'all' ? data.revisions ?? [] : (data.revisions ?? []).filter((r) => r.version === data.quote.version)).filter((r) => r.version <= data.quote.version)
  const day = (at: number) => docDate(new Date(at), dateFormat)   // (pending calls 2026-11-03, v1x-date-zero) the page's one date rule
  return list.map((r) => ({ name: revName(r.version, rv.r), day: day(r.at), note: r.note }))
}

/** (S44T — UAT row 332) The schedule exactly as the Payments block prints it — its marks, its shares (or none), its amounts — or null. */
function readingSchedule(design: TemplateDesign, data: RenderCtx['data'], view: ClientView): ReadingSchedule | null {
  const p = design.blocks.find((x): x is PaymentsBlock => x.kind === 'payments' && !x.hidden)
  const pays = data.payments.filter((x) => x.change !== 'removed')   // (S44F — NB-02 (a)) a milestone a revision removed is the print's mark, not the client's schedule
  if (!p || !view.paymentSchedule || data.quote.kind === 'variation' || !pays.length) return null
  const shares = (p.pctAt ?? 'inline') !== 'none'
  const two = docOffersTwo(data) && pays.some((x) => typeof x.amount2Minor === 'number')   // (wave C — item 1) each stage per grade
  const rows = pays.map((x, i) => ({ mark: payMark(p, i), label: x.description || x.name, share: shares ? (x.fixed ? fixedWord(x) : p.pctAt === 'auto' && wordsCarryPct(x.description || x.name, x.pct) ? null : `${x.pct}%`) : null, /* (v1x-pay-mark) the words say it */ amountMinor: p.showAmounts ? x.amountMinor : null, due: p.showDue && x.due ? x.due : null, ...(two ? { amount2Minor: p.showAmounts ? x.amount2Minor ?? x.amountMinor : null } : {}) }))
  const total = p.showTotal && (shares || p.showAmounts) ? { share: shares ? `${pays.reduce((s, x) => s + (x.fixed ? 0 : x.pct), 0)}%` : null, amountMinor: p.showAmounts ? pays.reduce((s, x) => s + x.amountMinor, 0) : null, ...(two ? { amount2Minor: p.showAmounts ? pays.reduce((s, x) => s + (x.amount2Minor ?? x.amountMinor), 0) : null } : {}) } : null
  return { title: p.title ? resolveFields(p.title, fieldValues(data, docTotals(data), undefined, design.page.dateFormat)) : '', rows, total }
}

/** A printed column: the template's own, or (UAT rows 518 · 619) the photos' column of their own. (UAT round 2026-11-01, wave C — item 1) With
    two grades offered, a price column the template prints (Rate, Amount, Optional price) stands twice — `grade` 1 then 2. */
type PrintCol = Omit<ItemsColumn, 'key'> & { key: ItemsColumnKey | 'photo' | /** (UHD-154) a section's picture, in its section's rows only */ 'secPic'; grade?: GradeNo }
/** (wave C — item 1) A printed column's own key: a second grade's column apart from its first. */
const ck = (c: PrintCol) => (c.grade === 2 ? `${c.key}:2` : c.key)

/* ── (UAT round 2026-11-01, wave A — item 5: revision marks, rows 526 · 564 · 570 · 617) ──────────────────────────────────────────────────────
   One choice per template, on its Items table (More options › Changes on a revision), read by the table, the payment schedule, the totals and the
   Summary alike: how a revision prints what changed, what colour a removed line is struck in, and the colours by kind of line. Every colour is
   the brand kit's (his call C2). `r`: the quote names its versions R1, R2 … — its number carries the studio's revision mark (QS1's row 522). */
export type RevisionLook = { look: ChangeMark; r: boolean; removedInk: string; changeInk: string; optionalInk: string | null; discountInk: string | null; /** a mark's type: the table's, bold */ markCss: CSSProperties }
export function revisionLook(b: ItemsBlock | null | undefined, data: RenderCtx['data'], brand: BrandKit): RevisionLook {
  return {
    look: changeMarkOf(b), r: usesRNames(data.quote.number, data.quote.version),
    removedInk: resolveColor(b ? removedInkOf(b) : 'red', brand), changeInk: resolveColor(b?.changeInk ?? 'accent', brand),
    optionalInk: b?.optionalInk ? resolveColor(b.optionalInk, brand) : null, discountInk: b?.discountInk ? resolveColor(b.discountInk, brand) : null,
    markCss: textCss({ role: 'table', weight: 700 }, brand),
  }
}
/** (item 5) The design's Items table — whose choices the schedule, the totals and the Summary read. */
const itemsOf = (design: TemplateDesign) => design.blocks.find((x): x is ItemsBlock => x.kind === 'items' && !x.hidden)
/** (item 5 — Urban Home's Q-N7c "Highlight the numbering column only for revisions") a marked line's # cell, lightly shaded in its own ink — no
    kit colour of its own, so a template whose bands are black still reads */
const REV_SHADE: CSSProperties = { background: 'color-mix(in srgb, currentColor 9%, transparent)' }
/** (item 5) The revisions as the key at the top lists them — since the last version, only the one shown; every version, all of them. */
function revisionKey(b: ItemsBlock, data: RenderCtx['data'], view: ClientView, brand: BrandKit, dateFormat: TemplateDesign['page']['dateFormat']): ReactNode {
  const rv = revisionLook(b, data, brand)
  if (rv.look !== 'numbers' || !view.changes || data.quote.version < 2 || !data.revisions?.length) return null
  const list = (view.changesSince === 'all' ? data.revisions : data.revisions.filter((r) => r.version === data.quote.version)).filter((r) => r.version <= data.quote.version)
  if (!list.length) return null
  const day = (at: number) => docDate(new Date(at), dateFormat)   // (pending calls 2026-11-03, v1x-date-zero) the page's one date rule
  const box: CSSProperties = { ...textCss({ role: 'table' }, brand), borderColor: resolveColor('light', brand) }
  return (
    <div className={styles.revKey} data-rev-key style={box}>
      <div style={rv.markCss}>Revisions</div>   {/* (invented copy — the drawing's word) */}
      {list.map((r) => (
        <div key={r.version} className={styles.revKeyRow} data-rev-key-row={revName(r.version, rv.r)}>
          <span className={styles.revKeyName} style={rv.markCss}>{revName(r.version, rv.r)}</span><span className={styles.revKeyDay}>{day(r.at)}</span><span>{r.note ?? ''}</span>
        </div>
      ))}
    </div>
  )
}

function itemsSlices(b: ItemsBlock, design: TemplateDesign, ctx: RenderCtx, view: ClientView, out: Slice[], tables: Record<string, TableExtras>, split?: ReadonlySet<string>) {
  const { brand, data, values } = ctx
  const tid = b.id
  const every = view.changes && view.changesSince === 'all'   // (S44F — NB-01) every version's marks, each in its colour
  const rv = revisionLook(b, data, brand)   // (UAT round 2026-11-01, wave A — item 5) words · revision numbers · one colour
  const printedCols: ItemsColumn[] = b.columns.filter((c) => c.on && view.columns[c.key] !== false)
  const optCol = printedCols.some((c) => c.key === 'optional')   // (REG-617, parity Q-11) optional lines print in place, priced in their own column
  const { main, optional, after } = sections(b, data.items, view, data.studio.tradeNotes ?? {}, optCol, data.sums?.print, data.quote.version)   // (S44F — NB-03 · NB-01)
  /* (UAT round 2026-11-01, wave C — item 1, his option B) Two grades offered and not chosen yet: the same sections laid out in the second grade (the
     ids line up — only prices differ), each line's second figures and each section's second sum. A graded row is a line with a second price, or a
     section folded from one; it prints each grade in its own column, every other row one figure across both. */
  const two = docOffersTwo(data)
  const gNames = two ? data.grades!.names : null
  const data2 = two ? docInGrade(data, 2) : null
  const g2 = data2 ? sections(b, data2.items, view, data.studio.tradeNotes ?? {}, optCol, data2.sums?.print, data.quote.version) : null
  const line2 = new Map<string, Line>()
  const sum2 = new Map<string, number>()
  if (g2) { for (const x of [...g2.main, ...g2.after]) { sum2.set(x.id, x.totalMinor); for (const l of x.lines) line2.set(l.id, l) } for (const l of g2.optional) line2.set(l.id, l) }
  const gradedIds = two ? gradedRowIds(data.items) : new Set<string>()
  const rowGraded = (l: { id: string }) => gradedIds.has(l.id)
  const sectionGraded = (x: Section) => x.lines.some(rowGraded)
  const total2Of = (l: Line) => { const x = line2.get(l.id) ?? l; return x.noPrice ? 0 : lineTotalMinor(x) }
  const descriptions = view.descriptions ? b.descriptions : 'none'
  const pkgDesc: ItemsBlock['descriptions'] = descriptions === 'first' ? 'full' : descriptions   // (UAT row 521, wave A) a package's scope is its whole description, wherever the table prints descriptions
  const zeroQty = b.zeroQty === 'dash' ? '–' : ''   // (S44T — UAT row 324)
  const photos = b.photos && view.photos
  /* (UAT round 2026-11-01 — rows 518 · 619) A line's photo: before its name (as always), after it, or in a column of its own right after the Item
     column ("number, product name / description, then image") — the column only while a printed line has a photo, so a quote without
     photos keeps its columns. Its size: the template's, else the 38 px it always printed at. */
  const photoAt = b.photoAt ?? 'left'
  const photoPx = b.photoSize ? mm(b.photoSize) : null
  const anyPhoto = photos && [...main, ...after].some((x) => x.lines.some((l) => l.thumb)) || (photos && optional.some((l) => l.thumb))
  const photoCol = photos && photoAt === 'column' && anyPhoto
  const cols0: PrintCol[] = photoCol ? printedCols.flatMap((c): PrintCol[] => (c.key === 'item' ? [c, { key: 'photo', label: '', on: true, width: (b.photoSize ?? PHOTO_MM) + 3, align: 'center' }] : [c])) : printedCols
  const colsBase: PrintCol[] = two ? cols0.flatMap((c): PrintCol[] => (GRADE_SPLIT.has(c.key) ? [{ ...c, grade: 1 }, { ...c, grade: 2 }] : [c])) : cols0   // (wave C — item 1) each price column per grade
  /* (Urban Home's sheet 2026-11-21 — UHD-154, row 518: "one larger room picture spanning several lines") A section's picture prints beside its lines in
     a column of its own right after the words (after a line photo's column), only in that section's rows: the price columns keep their places, so
     the headings at the top and in the bands still stand over them, and every other section prints exactly as before. `cols` is the columns the
     row being made prints — the section's own while its rows are made, else the table's. */
  const picOn = sectionPicturesOn(b)
  /* the words keep at least half their room: on a table of many columns a wide picture gives way (never under the line photos' 6 mm) */
  const itemMm = PAPER_MM[design.page.paper].w - design.page.margins.left - design.page.margins.right - colsBase.reduce((n, c) => n + (c.key === 'item' ? 0 : c.width), 0)
  const picMm = Math.max(6, Math.min(sectionPictureMm(b), Math.floor(itemMm / 2) - 3))
  const picAt = Math.max(colsBase.findIndex((c) => c.key === 'photo'), colsBase.findIndex((c) => c.key === 'item'))
  const colsPic: PrintCol[] = picAt < 0 ? colsBase : [...colsBase.slice(0, picAt + 1), { key: 'secPic', label: '', on: true, width: picMm + 3, align: 'center' }, ...colsBase.slice(picAt + 1)]
  let cols: PrintCol[] = colsBase
  const picW = mm(picMm), picH = Math.round(mm(picMm) * 0.75)   // a 4:3 box, the picture filling it
  const inlinePhoto = photos && photoAt !== 'column'
  const cellStyle = textCss(b.style, brand, 'table')
  const pad = ROW_PAD[b.density]
  const bandPad = ROW_PAD[b.headingHeight ?? b.density]   // (S44T — M1, row 252) the heading band's own height; unset = the rows'
  const ink = resolveColor('ink', brand), light = resolveColor('light', brand)
  const zebra = resolveColor('band', brand)   // (Dane UAT, b-zebra) "Shade every other row" tints with the kit's band colour
  const gridAttr = b.grid ? '' : undefined
  const rowLines = rowLinesOf(b)   // (S44T — row 363) none · between rows · under every row
  const ruledAttr = !b.grid && rowLines !== 'none' ? '' : undefined
  const widths = cols.map((c) => (c.key === 'item' ? null : mm(c.width)))
  const colgroup = <colgroup>{cols.map((c, i) => <col key={ck(c)} style={widths[i] !== null ? { width: widths[i]! } : undefined} />)}</colgroup>
  /* (UHD-154) a section's rows beside its picture: the same widths with the picture's column after the words */
  const colgroupPic = picAt < 0 ? colgroup : <colgroup>{colsPic.map((c) => <col key={ck(c)} style={c.key === 'item' ? undefined : { width: mm(c.width) }} />)}</colgroup>
  const table = (rows: ReactNode, extra?: string) => (
    <table className={`${styles.t}${extra ? ` ${extra}` : ''}`} data-grid={gridAttr} data-ruled={ruledAttr} style={{ ...cellStyle, ['--ink' as string]: ink, ['--light' as string]: light, ['--pad' as string]: pad, ['--pad-y' as string]: pad.split(' ')[0], ['--zebra' as string]: zebra }}>{cols === colsBase ? colgroup : colgroupPic}<tbody>{rows}</tbody></table>
  )
  const money = (minor: number, noPrice: boolean, zeroText = true) => {
    if (noPrice) return b.noPriceMark === 'blank' ? null : <span className={styles.amt}><span /><span>—</span></span>   // (UAT row 521) blank, or the dash as always
    if (minor === 0 && zeroText) { if (b.zeroAmount === 'blank') return null; if (b.zeroAmount !== '0.00') return <span className={styles.amt}><span /><span className={styles.foc}>{b.zeroAmount}</span></span> }
    const m = moneyText(minor, b.currency === 'none' ? 'none' : b.currency)
    return <span className={styles.amt}><span>{m.sign}</span><span>{m.figure}</span></span>
  }
  /* (REG-555) The word a line prints in place of its amount, bold like the zero-amount word; "On behalf" keeps its amount and adds the note. */
  const wordCell = (l: Line) => <span className={styles.amt}><span /><span className={styles.foc}>{printAsWord(l)}</span></span>
  /* (pending calls 2026-11-03 — card c32, his "As recommended") "Bold the spec words in descriptions": a plain description line's sizes, paint
     brands, aircon models and "Up to S$X psf" allowances print bold (1.0's rule, lib/templates/spec-words.ts); a formatted one prints as set */
  const specNode = (d: string): ReactNode => (b.boldSpecs ? specRuns(d).map((r, i) => (r.bold ? <b key={i} data-spec>{r.text}</b> : <Fragment key={i}>{r.text}</Fragment>)) : d)
  const cellAt = (c: PrintCol, content: ReactNode, extra?: CSSProperties, colSpan?: number) => (
    <td key={ck(c)} colSpan={colSpan} style={{ textAlign: c.align, color: c.color ? resolveColor(c.color, brand) : undefined, ...extra }}>{content}</td>
  )
  const cell = (c: PrintCol, content: ReactNode, extra?: CSSProperties) => cellAt(c, content, extra)
  /* (REG-556) Highlight: an ink colours the row's words, a fill tints its cells — the kit's colour either way. */
  const hlStyle = (key: string | null | undefined): CSSProperties | undefined => {
    if (!isHighlight(key)) return undefined
    const c = resolveColor(key, brand)
    return HIGHLIGHT_KIND[key] === 'fill' ? { background: c } : { color: c }
  }
  const span = cols.length || 1
  /* The heading band's fill and ink — a highlight's colour first (REG-556), then the band's own. */
  const bandInk = (hl?: string | null): { bg: string | undefined; fg: string } => {
    const style = b.bandStyle
    const h = hlStyle(hl)
    const bg = h?.background ? String(h.background) : style === 'grey' ? resolveColor('band', brand) : style === 'accent' ? resolveColor('accent', brand) : style === 'second' ? resolveColor('second', brand) : style === 'black' ? '#000' : undefined   // (UAT round 2026-11-01, wave A — answer 5) the kit's second accent
    const fg = h?.color ? String(h.color) : style === 'black' || style === 'accent' || style === 'second' ? '#fff' : ink
    return { bg, fg }
  }
  /* (S44T — M2, rows 253 · 276) The sub-total rows' own text style, when the template sets one; unset, they print as they always did. */
  const subCss: CSSProperties | null = b.subtotalStyle ? (({ textAlign: _a, color, ...rest }) => (b.subtotalStyle?.color ? { ...rest, color } : rest))(textCss(subtotalStyleOf(b), brand, 'table')) : null
  /* (S44T — call C4, UAT rows 302 · 306) With the # column printing first, a section's mark stands in the # column — its width, its alignment
     and its colour — and its name starts where the lines' names start; without it, the band reads "A  Name" across as it always did. */
  const noFirst = cols[0]?.key === 'no' && cols.length > 1 ? cols[0] : null
  /* (wave C — item 1) `grades`: two grades offered — whether the band's rows are graded (its price columns then carry the two names, or its sub-total
     per grade where the band prints it) and its second sub-total */
  const bandRow = (label: string, key: string, tone: 'section' | 'optional' = 'section', hl?: string | null, amount?: ReactNode, mark = '', grades?: { graded: boolean; amount2?: ReactNode }) => {
    const last_ = cols.length - 1
    const noCol = noFirst && cols.length - 1 - (amount && last_ > 0 ? 1 : 0) >= 1 ? noFirst : null   // a name needs a column of its own
    const style = b.bandStyle
    const { bg, fg } = bandInk(hl)
    const nameCss = { ...textCss({ ...headingStyleOf(b), weight: 700, underline: style === 'underlined' || style === 'inline' || style === 'grey' }, brand, 'table'), color: fg }   // (UAT row 546) the headings' own style
    const text = <span style={nameCss}>{noCol || !mark ? label : `${mark}  ${label}`}</span>
    const markText = noCol && mark ? <span style={{ ...nameCss, color: hlStyle(hl)?.color ? fg : noCol.color ? resolveColor(noCol.color, brand) : fg }}>{mark}</span> : null
    const last = cols.length - 1
    const amountCss: CSSProperties = { fontWeight: subCss?.fontWeight ?? 700 }
    /* (UAT round 2026-11-01, wave C — item 1, the proposal's print) Two grades offered: the name runs to the first price column; only a graded band
       carries the two names — "E1 | E0" — over its price columns (its sub-total per grade, where the band prints one); a shared trade's band
       runs across them, its one sub-total across both. With the column names in the band (row 493) each pair keeps its column's name, and a
       graded pair names its grade beside it when more than one column stands twice. */
    if (two && gNames) {
      const graded = !!grades?.graded
      const fill: CSSProperties = style === 'inline' ? { padding: bandPad } : { background: bg, color: fg, padding: bandPad }
      const labelCss: CSSProperties = { ...headStyle, color: fg }
      const firstG = cols.findIndex((c) => c.grade === 1)
      const totalAt = cols.findIndex((c) => c.key === 'total' && c.grade === 1)
      const amountAt = amount ? (totalAt >= 0 ? totalAt : cols.reduce((k, c, i) => (c.grade === 1 ? i : k), -1)) : -1
      const multi = new Set(cols.filter((c) => c.grade === 1).map((c) => c.key)).size > 1
      const heads = !!b.headsInBand && cols.length > 1
      const nameAt = Math.max(0, cols.findIndex((x) => x.key === 'item'))
      const from = noCol ? 1 : 0
      const nameFrom = heads ? Math.max(from, nameAt) : from
      const nameEnd = Math.max(nameFrom + 1, heads ? nameAt + 1 : firstG >= 0 ? firstG : cols.length)
      const cells: ReactNode[] = []
      if (noCol) cells.push(<td key="no" data-band-mark style={{ ...fill, textAlign: noCol.align }}>{markText}</td>)
      if (heads) for (let i = from; i < nameFrom; i++) cells.push(<td key={ck(cols[i]!)} style={{ ...fill, textAlign: cols[i]!.align }}><span style={labelCss}>{resolveFields(cols[i]!.label, values)}</span></td>)
      cells.push(<td key="name" colSpan={nameEnd - nameFrom} style={fill}>{text}</td>)
      for (let i = nameEnd; i < cols.length; i++) {
        const c = cols[i]!
        if (c.grade === 2) continue
        const head = heads ? resolveFields(c.label, values) : ''
        const css: CSSProperties = { ...fill, textAlign: c.align }
        if (c.grade === 1 && graded) {
          const at = (n: GradeNo) => (i === amountAt ? <span style={amountCss} data-band-amount="">{n === 1 ? amount : grades?.amount2 ?? amount}</span> : <span style={labelCss}>{multi && head ? `${head} ${gradeName({ names: gNames }, n)}` : gradeName({ names: gNames }, n)}</span>)
          cells.push(<td key={ck(c)} style={css} data-band-grade="1">{at(1)}</td>, <td key={`${c.key}:2`} style={css} data-band-grade="2">{at(2)}</td>)
        } else cells.push(<td key={ck(c)} colSpan={c.grade === 1 ? 2 : undefined} style={css}>{i === amountAt ? <span style={amountCss} data-band-amount="">{amount}</span> : head ? <span style={labelCss}>{head}</span> : null}</td>)
      }
      return table(<tr key={key} data-band data-band-heads={heads ? '' : undefined} data-graded={graded || undefined}>{cells}</tr>, tone === 'optional' ? styles.optional : undefined)
    }
    /* (UAT round 2026-11-01 — row 493, Urban Home: "Column names qty, unit, etc. appear per category in the same yellow band as the category
       name") Each column's name over its column inside the band — the column headings' type in the band's ink, on its fill; the name stands in
       the Item column, a mark in the # column, and a sub-total in the band takes the last column's place. */
    if (b.headsInBand && cols.length > 1) {
      const nameAt = Math.max(0, cols.findIndex((x) => x.key === 'item'))
      const labelCss: CSSProperties = { ...headStyle, color: fg }
      const fill: CSSProperties = style === 'inline' ? { padding: bandPad } : { background: bg, color: fg, padding: bandPad }
      return table(<tr key={key} data-band data-band-heads>{cols.map((c, i) => (
        <td key={c.key} style={{ ...fill, textAlign: c.key === 'item' ? 'left' : c.align }} data-band-mark={c.key === 'no' && noCol ? '' : undefined}>
          {c.key === 'no' && noCol ? markText : i === nameAt ? text : amount && i === last ? <span style={amountCss} data-band-amount="">{amount}</span> : <span style={labelCss}>{resolveFields(c.label, values)}</span>}
        </td>
      ))}</tr>, tone === 'optional' ? styles.optional : undefined)
    }
    if (style === 'inline') return table(<tr key={key} data-band>{cols.map((c, i) => cell(c, c.key === 'no' && noCol ? markText : i === (cols.findIndex((x) => x.key === 'item')) ? text : amount && i === last && last > 0 ? <span style={amountCss} data-band-amount="">{amount}</span> : null, { padding: bandPad }))}</tr>)
    const tone_ = tone === 'optional' ? styles.optional : undefined
    const band: CSSProperties = { background: bg, color: fg, padding: bandPad }
    const head = noCol ? <td data-band-mark style={{ ...band, textAlign: noCol.align }}>{markText}</td> : null
    const nameSpan = span - (noCol ? 1 : 0) - (amount && last > 0 ? 1 : 0)
    /* (REG-617, parity Q-21) The section's sub-total in its band: the label across, the amount in the last column's place. */
    if (amount && last > 0) return table(<tr key={key} data-band>{head}<td colSpan={nameSpan} style={band}>{text}</td><td data-band-amount style={{ ...band, textAlign: cols[last]!.align, ...amountCss }}>{amount}</td></tr>, tone_)
    return table(<tr key={key} data-band>{head}<td colSpan={nameSpan} style={band}>{text}</td></tr>, tone_)
  }
  const inset = mm(cols[0]?.key === 'no' ? cols[0].width : 0) + 4
  /* (REG-557) A formatted note prints its paragraphs and lists; a plain one its text. */
  /* (S44T — UAT row 270) Under the Item column only, when the template says so; (row 329) inside the heading's band — its fill and ink.
     (call C2) a kit colour in the note prints as the kit's. */
  const itemAt = cols.findIndex((c) => c.key === 'item')
  const noteRow = (note: string, key: string, noteHtml?: string | null, inBand?: { bg: string | undefined; fg: string }) => {
    const span = cols.length || 1   // (UHD-154) the row's own columns — a section's beside its picture has one more
    const css: CSSProperties = { ...textCss(b.groupNoteStyle, brand, 'table'), ...(inBand ? { color: inBand.fg, background: inBand.bg } : {}) }
    const fill: CSSProperties | undefined = inBand ? { background: inBand.bg } : undefined
    const body = noteHtml ? <div className={styles.rich} dangerouslySetInnerHTML={html(kitHtml(noteHtml, brand), values)} /> : resolveFields(note, values)
    if (b.noteWidth === 'item' && itemAt >= 0 && span > 1) return table(<tr key={key} data-note>{itemAt > 0 ? <td colSpan={itemAt} style={fill} /> : null}<td style={css}>{body}</td>{span - itemAt - 1 > 0 ? <td colSpan={span - itemAt - 1} style={fill} /> : null}</tr>)
    /* (UHD-154) beside a section's picture a sub-section's note stops short of it: the picture's column empty, the rest after it */
    if (cols !== colsBase) { const pc = picAt + 1; return table(<tr key={key} data-note><td colSpan={pc} style={{ ...css, paddingLeft: inset }}>{body}</td><td />{span - pc - 1 > 0 ? <td colSpan={span - pc - 1} /> : null}</tr>) }
    return table(<tr key={key} data-note><td colSpan={span} style={{ ...css, paddingLeft: inset }}>{body}</td></tr>)
  }
  /* A room label under a section — or (REG-558) a sub-section's own row: numbered in the nested mode, highlighted like its lines. */
  /* (S44I — M17) a sub-section that prints a word: the word in the last column's place */
  const areaRow = (label: string, key: string, no = '', hl?: string | null, word?: string | null) => {
    const span = cols.length || 1   // (UHD-154) the row's own columns — a section's beside its picture has one more
    const w = word && span > 1 ? 1 : 0
    const wordTd = w ? <td data-area-word style={{ ...textCss(b.areaStyle, brand, 'table'), ...hlStyle(hl), textAlign: cols[cols.length - 1]!.align }}><span className={styles.foc}>{word}</span></td> : null
    /* (UHD-154) beside a section's picture a sub-section's label stops short of it: the picture's column empty, the rest of the row after it */
    if (cols !== colsBase) {
      const pc = picAt + 1, numbered = !!no && cols[0]?.key === 'no', css: CSSProperties = { ...textCss(b.areaStyle, brand, 'table'), ...hlStyle(hl) }
      const noCss: CSSProperties = { ...textCss(b.areaStyle, brand, 'table'), ...(cols[0]?.color ? { color: resolveColor(cols[0].color, brand) } : {}), ...hlStyle(hl), textAlign: cols[0]?.align }
      const rest = span - pc - 1 - w
      return table(<tr key={key} data-area>{numbered ? <td style={noCss}>{no}</td> : null}<td colSpan={pc - (numbered ? 1 : 0)} style={numbered ? css : { ...css, paddingLeft: inset }}>{label}</td><td style={css} />{rest > 0 ? <td colSpan={rest} style={css} /> : null}{wordTd}</tr>)
    }
    return table(<tr key={key} data-area>{no && cols[0]?.key === 'no' ? <><td style={{ ...textCss(b.areaStyle, brand, 'table'), ...(cols[0].color ? { color: resolveColor(cols[0].color, brand) } : {}), ...hlStyle(hl), textAlign: cols[0].align }}>{no}</td><td colSpan={span - 1 - w} style={{ ...textCss(b.areaStyle, brand, 'table'), ...hlStyle(hl) }}>{label}</td>{wordTd}</> : <><td colSpan={span - w} style={{ ...textCss(b.areaStyle, brand, 'table'), ...hlStyle(hl), paddingLeft: inset }}>{label}</td>{wordTd}</>}</tr>)
  }
  /* `shade` (Dane UAT, b-zebra): every other line of a section wears the band colour while the block's "Shade every other row" is on —
     section, room and note rows never count, and a highlight's fill still wins over it. */
  /* `splitHead` (S44T — UAT row 293): the line's description runs on in the rows after it, so no rule under this one. */
  /* `pkg` (UAT row 521, wave A — his answer 1): a package line's two rows — `'scope'` its name and its whole description with the values left
     blank, `{ label }` its total row: the label right-aligned in bold, its quantity and unit ("1 package"), its unit price, and its amount boxed. */
  /* (UHD-135) a line whose words ran across its empty price cells runs its description on across the same cells (contRow) */
  const acrossOf = new Map<string, number>()
  /* `pic` (Urban Home's sheet 2026-11-21 — UHD-154): this row is its section's first line — the section's picture starts in its own cell here */
  const lineRow = (l: Line, no: string, key: string, hideAmount0: boolean, shade = false, splitHead = false, pkg?: 'scope' | { label: string }, pic?: PhotoPick | null) => {
    const hideAmount = hideAmount0 || !!l.underWord   // (S44I — M17) a line under a section's word prints no amounts
    const ds = pkg ? pkgDesc : descriptions   // (UAT row 521) a package's scope prints in full
    const plain = l.descriptionHtml ? htmlToPlain(l.descriptionHtml) : l.description
    /* (S44T — M3's print half, UAT row 275) "Every line" keeps a blank line typed between two as a line of space; bullets stay tight (their
       spacing is the Descriptions style's Line height). */
    const descLines = ds === 'none' || !plain ? [] : ds === 'first' ? [plain.split('\n')[0]!] : ds === 'full' ? trimBlank(plain.split('\n')).map((d) => d.trim() ? d : '\u00a0') : plain.split('\n').filter(Boolean)
    /* (REG-557) A formatted description prints its own shape (lists, bold, underline) unless the template asks for the first line only.
       (S44T — call C2) …and its brand-kit colours. */
    const richDesc = ds !== 'none' && ds !== 'first' && l.descriptionHtml ? kitHtml(l.descriptionHtml, brand) : null
    const total = l.noPrice ? 0 : lineTotalMinor(l)
    /* (UAT round 2026-11-01, wave C — item 1) a graded line prints each grade in its own column (its second from the second grade's layout); any
       other row one figure across both — its first grade's cell spans the pair */
    const graded = two && rowGraded(l)
    const l2 = graded ? line2.get(l.id) ?? l : l
    const total2 = graded ? total2Of(l) : total
    const cell = (c: PrintCol, content: ReactNode, extra?: CSSProperties) => (c.grade === 2 && !graded ? null : cellAt(c, content, extra, c.grade === 1 && !graded ? 2 : undefined))
    const word = printsWord(l)   // (REG-555) the word stands where the amount would; "On behalf" keeps the amount
    const hl = hlStyle(l.highlight)   // (REG-556)
    /* (REG-595) A revision's marks: a removed line struck through in the kit's red, a new one marked, a changed figure with the old one struck beside it.
       (S44F — NB-01) "Every version": each mark from the line's history, in its version's colour and named by its version — a line removed two
       versions ago stays struck, a line added in version 2 still says so, a changed line strikes what it was when it came in. */
    /* (UAT round 2026-11-01, wave A — item 5, rows 526 · 564 · 617 · Urban Home's Q-N7 · Q-B1) The template says how: Words (all of the above,
       each version named as the quote names it — "New in R1" where its number carries the studio's R1, R2) · Revision numbers (R1 / R2 at the far
       left, the line's # cell shaded, no colour and no old figures — the key at the top says when and why) · One colour (what changed — a new
       line, a new name, a new spec line, a new amount — in one kit colour; no tag, no old figures). A removed line is struck in the template's
       colour (or left off the print, `sections()`); an optional line takes its kind's colour (row 617). */
    const removed = view.changes && l.change === 'removed'
    const h = every ? l.history ?? null : null
    const addedIn = every ? h?.addedIn ?? null : null
    const changedIn = every && h?.changedIn?.length ? h.changedIn[h.changedIn.length - 1]! : null
    const removedIn = every && removed ? h?.removedIn ?? data.quote.version : null
    const added = every ? !!addedIn && !removed : view.changes && l.change === 'added'
    const wasAny = every ? (changedIn && !removed ? h?.first ?? null : null) : view.changes && l.change === 'changed' ? l.was ?? null : null
    const was = rv.look === 'words' ? wasAny : null   // the old figures print in Words only
    const markInk = (v: number | null) => (v ? resolveColor(versionInk(v), brand) : undefined)
    const optInk: CSSProperties | undefined = l.optional && rv.optionalInk && !hl ? { color: rv.optionalInk } : undefined   // (row 617) a line's own Highlight wins
    const st: CSSProperties | undefined = removed ? { ...hl, color: rv.look === 'words' && every && !b.removedInk ? markInk(removedIn) : rv.removedInk, textDecoration: 'line-through' } : hl ?? optInk
    const wasInk: CSSProperties | undefined = every && changedIn ? { color: markInk(changedIn) } : undefined
    const strike = (m: number) => <span className={styles.was} style={wasInk}>{money(m, false, false)}</span>
    /* the marks' words after the name: "New" (as always) — or, every version, "New in v2" · "Changed in v3" · "Removed in v3" in their colours */
    const tags = rv.look !== 'words' ? null : every
      ? <>{added && addedIn ? <span className={styles.newMark} data-version-mark={addedIn} style={{ ['--mark' as string]: markInk(addedIn) }}>New in {revName(addedIn, rv.r)}</span> : null}{changedIn && !removed ? <span className={styles.newMark} data-version-mark={changedIn} style={{ ['--mark' as string]: markInk(changedIn) }}>Changed in {revName(changedIn, rv.r)}</span> : null}{removedIn ? <span className={styles.newMark} data-version-mark={removedIn} style={{ ['--mark' as string]: markInk(removedIn) }}>Removed in {revName(removedIn, rv.r)}</span> : null}</>
      : added ? <span className={styles.newMark}>New</span> : null
    /* (item 5) Revision numbers: every version this line moved in, by name, in the margin at the far left; its # cell shaded */
    const revMarks = rv.look !== 'numbers' || !view.changes ? []
      : every ? [...new Set([...(added && addedIn ? [addedIn] : []), ...(removed ? [] : changedIn ? h?.changedIn ?? [] : []), ...(removedIn ? [removedIn] : [])])].sort((x, z) => x - z)
      : added || removed || l.change === 'changed' ? [data.quote.version] : []
    const revWords = revMarks.map((v) => revName(v, rv.r)).join(' ')
    /* (item 5) One colour: a new line's name, words and amounts; a changed line's new name, its new spec lines and the amounts that moved */
    const inkOn = rv.look === 'ink' && view.changes && !removed
    const inkWas = inkOn && !added ? wasAny : null
    const inkAll = inkOn && added
    const inkCss: CSSProperties | undefined = inkOn ? { color: rv.changeInk } : undefined
    const inkName = inkAll || (!!inkWas && inkWas.name !== l.name)
    const inkSpec = (d: string) => inkAll || (!!inkWas?.descNew?.length && inkWas.descNew.includes(specLine(d)))
    const inkRich = inkAll || !!inkWas?.descChanged
    const inkPrice = inkAll || (!!inkWas && inkWas.unitPriceMinor !== unitPriceMinor(l))
    const inkTotal = inkAll || (!!inkWas && inkWas.totalMinor !== total)
    const withInk = (on: boolean): CSSProperties | undefined => (on && inkCss ? { ...st, ...inkCss } : st)
    const was2 = graded ? (was as { g2?: { unitPriceMinor: number; totalMinor: number } } | null)?.g2 ?? null : null   // (wave C — item 1) the second grade's old figures
    /* (UAT round 2026-11-01, the wave's landing — item 6a with item 5) what a revision strikes in the quantity's place: what it printed there — its
       Client qty's words where it had them, else its number — when that differs from what prints now; a version kept before the column existed
       compares its number, as before */
    const nowWords = clientQtyWords(l)
    const wasQty = (show: (n: number) => string): string | null => {
      if (!was) return null
      const oldWords = was.qtyText === undefined ? null : clientQtyWords(was)
      if (oldWords === null && nowWords === null) return was.qty !== l.qty ? show(was.qty) : null
      const a = oldWords ?? show(was.qty), b = nowWords ?? show(l.qty)
      return a !== b && a ? a : null
    }
    const amount = (minor: number, zeroText: boolean) => (word ? wordCell(l) : l.printAs === 'behalf' ? <>{money(minor, l.noPrice, zeroText)}<div style={{ ...textCss(b.descriptionStyle, brand, 'small'), textAlign: 'right' }}>on behalf</div></> : money(minor, l.noPrice, zeroText))
    /* (pending calls 2026-11-03 — card c34, his "As recommended") A S$0 line's Unit price follows "A line that costs nothing prints" as its amount
       does: Nothing leaves it blank; FOC or Inclusive leave it blank too, the word printed once in the amount column (as a Print as word does,
       REG-555); "0.00" prints 0.00. Only the print — the editor's grid keeps its figures. */
    const unitCell = (minor: number) => (minor === 0 && !l.noPrice && b.zeroAmount !== '0.00' ? null : amount(minor, false))
    /* (Cut 9 2026-11-07 — 1.0's 04e01dea9 · 5e1f11ead · 84c2e2ca6) a line with no quantity (and no price, or the block says so), or holding only an Optional figure, prints empty money
       cells — each grade by its own price */
    const emptyMoney = printsNoMoney(b, l), emptyMoney2 = graded ? printsNoMoney(b, l2) : emptyMoney
    const figure = !l.noPrice && (l.optionalMinor ?? 0) > 0 ? l.optionalMinor! : null   // (Cut 9 — 1.0's 84c2e2ca6) a manual figure wins in the Optional column
    const wasFigure = was && was.optionalMinor !== undefined && (was.optionalMinor ?? 0) > 0 && was.optionalMinor !== figure ? was.optionalMinor! : null   // a revision strikes the figure it moved
    const cells = cols.map((c) => {
      /* (UHD-154) the section's picture, in its section's first line — positioned from this cell, it hangs down beside the rows after it */
      if (c.key === 'secPic') return cell(c, pic ? <SectionPicture {...pic} w={picW} h={picH} /> : null, pic ? { ...st, position: 'relative' } : st)
      /* (UAT row 521, wave A) a package's scope row leaves its values blank; its total row says what it totals, then the values, the amount boxed */
      if (pkg === 'scope' && c.key !== 'no' && c.key !== 'item' && c.key !== 'photo') return cell(c, null, st)
      if (pkg && pkg !== 'scope') {
        if (c.key === 'no' || c.key === 'photo') return cell(c, null, st)
        if (c.key === 'item') return cell(c, <b data-pkg-label>{pkg.label}</b>, { ...st, textAlign: 'right' })
        if (c.key === 'optional' && figure !== null) return cell(c, hideAmount ? null : <>{c.grade !== 2 && wasFigure ? strike(wasFigure) : null}{money(figure, false, false)}</>, st)   // (Cut 9)
        if ((c.key === 'total' && !(optCol && l.optional)) || (c.key === 'optional' && l.optional)) { const T = c.grade === 2 ? total2 : total; if (c.grade === 2 ? emptyMoney2 : emptyMoney) return cell(c, null, st); return cell(c, hideAmount ? null : <>{c.grade !== 2 && was && was.totalMinor !== total ? strike(was.totalMinor) : null}{l.noPrice ? money(T, true, true) : <b className={styles.pkgBox} data-pkg-amount data-grade={c.grade}>{money(T, false, true)}</b>}</>, st) }   // (wave C — item 1) its box per grade
      }
      switch (c.key) {
        case 'no': return cell(c, l.noNumber ? '' : no, revMarks.length ? { ...st, ...REV_SHADE } : st)   // (item 5 — Q-N7c) "Highlight the numbering column only for revisions"
        case 'item': return cell(c, (
          <div className={styles.item} data-photo={inlinePhoto && l.thumb ? '' : undefined} data-photo-at={inlinePhoto && l.thumb && photoAt === 'right' ? 'right' : undefined}>
            {inlinePhoto && l.thumb ? <LinePhoto id={l.id} src={l.thumb} name={l.name} px={photoPx} /> : null}   {/* (UAT rows 518 · 619) before or after the name, at its size */}
            <div>
              <div>{l.nameHtml ? <span className={styles.nameRich} style={inkName ? inkCss : undefined} dangerouslySetInnerHTML={{ __html: kitHtml(sanitizeContractHtml(l.nameHtml), brand) }} /> : inkName ? <span data-ink style={inkCss}>{keepSpaces(l.name)}</span> : keepSpaces(l.name)}{l.subOf && l.optional && !optCol ? <span data-sub-optional> {SUB_OPTIONAL}</span> : null}{tags}</div>
              {was && was.name !== l.name ? <div className={styles.was} style={{ ...textCss(b.descriptionStyle, brand, 'small'), ...wasInk }}>{was.name}</div> : null}
              {richDesc ? <div className={styles.rich} style={{ ...textCss(b.descriptionStyle, brand, 'small'), ...(inkRich ? inkCss : {}) }} dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(richDesc) }} />
                : descLines.map((d, i) => <div key={i} data-ink={inkOn && inkSpec(d) ? '' : undefined} style={inkOn && inkSpec(d) ? { ...textCss(b.descriptionStyle, brand, 'small'), ...inkCss } : textCss(b.descriptionStyle, brand, 'small')}>{descriptions === 'bullets' && !d.startsWith('• ') ? <>{'• '}{specNode(d)}</> : specNode(d)}</div>)}
            </div>
          </div>
        ), st)
        case 'qty': { const old = wasQty(String); return cell(c, <>{old ? <span className={styles.was} style={wasInk}>{old}</span> : null}{nowWords ?? (l.qty ? String(l.qty) : zeroQty)}</>, st) }   /* (S44T — row 324) a zero quantity: nothing, or a dash · (UAT round 2026-11-01 — item 6a) the line's Client qty in its place; (the wave's landing) a revision strikes what it printed there */
        case 'unit': return cell(c, l.unit ?? '', st)
        case 'qtyUnit': { const qu = (n: number) => (!n && zeroQty ? zeroQty : n && l.unit ? `${n} ${l.unit}` : l.unit ?? (n > 1 ? String(n) : '')); const old = wasQty(qu); return cell(c, <>{old ? <span className={styles.was} style={wasInk}>{old}</span> : null}{nowWords ?? qu(l.qty)}</>, st) }   /* (REG-595) the old quantity struck before the new · (item 6a) the Client qty's words stand for the quantity and its unit */
        /* (wave C — item 1) the second grade's column: its own figure — and, in Words, its old one struck where the revision moved it (diff.ts `g2`) */
        case 'unitPrice': return c.grade === 2 ? cell(c, hideAmount || word || emptyMoney2 ? null : <>{was2 && was2.unitPriceMinor !== unitPriceMinor(l2) ? strike(was2.unitPriceMinor) : null}{unitCell(unitPriceMinor(l2))}</>, st) : cell(c, hideAmount || emptyMoney ? null : word ? null : <>{was && was.unitPriceMinor !== unitPriceMinor(l) ? strike(was.unitPriceMinor) : null}{unitCell(unitPriceMinor(l))}</>, withInk(inkPrice))   // (c34) a S$0 unit price follows the zero choice
        case 'discount': return cell(c, word || emptyMoney ? '' : l.discountMode === 'amount' ? (l.discountMinor ? amount(l.discountMinor, false) : '') : l.discountPct ? `${l.discountPct}%` : '', st)   // (the pending calls build 2026-11-03 — card p1-c1) a S$ discount prints as its amount
        /* (REG-617, parity Q-11) With the Optional price column on, an optional line's price stands there and its Total stays empty — out of every sum. */
        /* (Cut 9 2026-11-07 — 1.0's 84c2e2ca6) its manual figure wins, as a plain figure — on a line printing a word too — one figure for both grades */
        case 'optional': if (figure !== null) return cell(c, hideAmount ? null : <>{c.grade !== 2 && wasFigure ? strike(wasFigure) : null}{money(figure, false, false)}</>, c.grade === 2 ? st : withInk(inkAll || (!!inkWas && inkWas.optionalMinor !== undefined && inkWas.optionalMinor !== figure)))
          if (!l.optional && wasFigure) return cell(c, hideAmount ? null : strike(wasFigure), st)   // a revision took the figure off: struck, where it stood
          return c.grade === 2 ? cell(c, hideAmount || !l.optional || emptyMoney2 ? null : <>{was2 && was2.totalMinor !== total2 ? strike(was2.totalMinor) : null}{amount(total2, true)}</>, st) : cell(c, hideAmount || !l.optional || emptyMoney ? null : <>{was && was.totalMinor !== total ? strike(was.totalMinor) : null}{amount(total, true)}</>, withInk(inkTotal))
        case 'total': return c.grade === 2 ? cell(c, hideAmount || (optCol && l.optional) || emptyMoney2 ? null : <>{was2 && was2.totalMinor !== total2 ? strike(was2.totalMinor) : null}{amount(total2, true)}</>, st) : cell(c, hideAmount || (optCol && l.optional) || emptyMoney ? null : <>{was && was.totalMinor !== total ? strike(was.totalMinor) : null}{amount(total, true)}</>, withInk(inkTotal))
        case 'photo': return cell(c, l.thumb ? <LinePhoto id={l.id} src={l.thumb} name={l.name} px={photoPx} /> : null, st)   // (UAT row 619) the photo's own column
      }
    })
    /* (Urban Home's sheet 2026-11-21 — UHD-135, row 499: "when blank the item text runs into them") With the block's *Let a line's words run across its
       empty price cells*: the price cells right after the Item column that print nothing — an Optional price the line hasn't, a price the zero
       rules leave blank, a discount it hasn't — give the Item cell their width; the run stops at the first cell that prints anything, or isn't a
       price (Qty, Unit, a photo, the section's picture). A package's total row keeps its cells. Off, every cell keeps its own, as always. */
    if (b.wordsAcross && !(pkg && pkg !== 'scope')) {
      const at = cols.findIndex((c) => c.key === 'item'), itemTd = at >= 0 ? cells[at] : null
      let across = 0
      if (itemTd) {
        for (let k = at + 1; k < cols.length; k++) {
          const td = cells[k]
          if (!(ACROSS_COLUMNS as ReadonlySet<string>).has(cols[k]!.key)) break
          if (!td) continue   // a second grade's cell, taken by its first's span
          const p = td.props as { children?: ReactNode; colSpan?: number }
          if (!emptyNode(p.children)) break
          across += p.colSpan ?? 1
          cells[k] = null
        }
        if (across) { acrossOf.set(l.id, across); cells[at] = cloneElement(itemTd as ReactElement<{ colSpan?: number }>, { colSpan: ((itemTd.props as { colSpan?: number }).colSpan ?? 1) + across, ['data-across' as string]: String(across) }) }
      }
    }
    const tds = cells.filter((x): x is NonNullable<typeof x> => !!x)   // (wave C — item 1) a shared row's second-grade cells are taken by its first's
    /* (item 5) the revision's mark hangs in the margin left of the line's first cell, whichever column that is */
    const first = tds[0]
    if (revWords && first && !(pkg && pkg !== 'scope')) {   // (wave A landing) a package's total row carries no second mark
       const p = first.props as { style?: CSSProperties; children?: ReactNode }; tds[0] = cloneElement(first, { style: { ...p.style, position: 'relative' } } as Partial<typeof p>, <span className={styles.revMark} data-rev-mark={revWords} style={rv.markCss}>{revWords}</span>, p.children) }
    return table(
      <tr key={key} data-line data-line-id={l.id} data-split={splitHead || undefined} data-sub={l.subOf ? '' : undefined} data-shade={shade || undefined} data-removed={removed || undefined} data-added={added || undefined}
          data-rev={revWords || undefined} data-inked={inkOn && (inkAll || !!inkWas) ? '' : undefined} data-optional-ink={optInk ? '' : undefined}>
        {tds}
      </tr>,
    )
  }
  /* A sum row: the label runs right across every column before the amount, so a long "Sub-total for Masonry Works" never meets its figure. */
  /* (UAT round 2026-11-01, wave C — item 1) `grades`: two grades offered — a graded section's sum per grade under its price columns' last pair, a
     shared one's one figure across the pair */
  const sumRow = (label: string, minor: number, key: string, strong = true, grades?: { minor2: number; graded: boolean }) => {
    const tAt = cols.findIndex((c) => c.key === 'total' && c.grade === 1)
    const at = grades ? (tAt >= 0 ? tAt : cols.reduce((k, c, i) => (c.grade === 1 ? i : k), -1)) : -1   // under the Amount pair, else the last pair
    if (grades && at > 0) {
      const labCss: CSSProperties = { ...subCss, textAlign: 'right', whiteSpace: 'nowrap', fontWeight: subCss?.fontWeight ?? (strong ? 700 : 400) }
      return table(
        <tr key={key} data-sum data-graded={grades.graded || undefined}>
          <td colSpan={at} style={labCss}>{label}</td>
          {grades.graded ? <>{cellAt(cols[at]!, money(minor, false, false), subCss ?? undefined)}{cellAt(cols[at + 1]!, money(grades.minor2, false, false), subCss ?? undefined)}</> : cellAt(cols[at]!, money(minor, false, false), subCss ?? undefined, 2)}
          {cols.slice(at + 2).map((c) => cellAt(c, null, subCss ?? undefined))}
        </tr>,
      )
    }
    return sumRowOne(label, minor, key, strong)
  }
  const sumRowOne = (label: string, minor: number, key: string, strong = true) => table(
    <tr key={key} data-sum>
      {cols.length > 1 ? <td colSpan={cols.length - 1} style={{ ...subCss, textAlign: 'right', whiteSpace: 'nowrap', fontWeight: subCss?.fontWeight ?? (strong ? 700 : 400) }}>{label}</td> : null}
      {cell(cols[cols.length - 1]!, cols.length > 1 ? money(minor, false, false) : <span className={styles.amt}><span style={{ fontWeight: subCss?.fontWeight ?? (strong ? 700 : 400) }}>{label}</span>{money(minor, false, false)}</span>, subCss ?? undefined)}
    </tr>,
  )
  /* (S44T — UAT row 293) A description that runs on: the item column alone, the rest of the row empty — the last piece draws the row's rule. */
  const contRow = (l: Line, piece: DescPiece, key: string, shade: boolean, last: boolean) => { const n = acrossOf.get(l.id) ?? 0, at = n ? cols.findIndex((c) => c.key === 'item') : -1; return table(
    <tr key={key} data-line-cont={l.id} data-line-end={last || undefined} data-shade={shade || undefined}>
      {cols.map((c, k) => (n && k > at && k <= at + n ? null : cellAt(c, c.key === 'item' ? (
        <div className={styles.item} data-photo={inlinePhoto && l.thumb ? '' : undefined} data-photo-at={inlinePhoto && l.thumb && photoAt === 'right' ? 'right' : undefined}>
          {inlinePhoto && l.thumb ? <span className={styles.thumbGap} style={photoPx ? { width: photoPx } : undefined} aria-hidden /> : null}
          <div>{piece.html ? <div className={styles.rich} style={textCss(b.descriptionStyle, brand, 'small')} dangerouslySetInnerHTML={{ __html: printedLinks(kitHtml(sanitizeContractHtml(piece.html), brand)) }} /> : <div style={textCss(b.descriptionStyle, brand, 'small')}>{descriptions === 'bullets' && piece.text && !piece.text.startsWith('• ') ? <>{'• '}{specNode(piece.text)}</> : specNode(piece.text ?? '')}</div>}</div>
        </div>
      ) : null, hlStyle(l.highlight), n && k === at ? n + 1 : undefined)))}
    </tr>,
  ) }

  const headStyle = textCss(b.headerStyle, brand, 'small')
  const headBg = b.headerRow === 'band' ? resolveColor('band', brand) : b.headerRow === 'black' ? '#000' : undefined
  /* (UAT round 2026-11-01 — row 493) with the column names in every section's band, the row at the top would say them twice — it steps back
     while the table opens on a band (lines in no section above the first band keep it); (row 524) a column's heading takes the column's own colour when it has one ("Based On" in green) */
  const opener = main[0]
  const bandsCarryHeads = !!b.headsInBand && cols.length > 1 && (opener ? !!opener.label && !opener.plain : optional.length > 0 && b.optionalSection && view.optionalWorks)   // only while the table opens on a band
  const head = b.headerRow === 'none' || bandsCarryHeads ? null : table(
    <tr data-head>{cols.map((c) => (c.grade === 2 ? null : cellAt(c, resolveFields(c.label, values), { ...headStyle, textAlign: c.key === 'item' ? (b.headerStyle.align ?? 'left') : c.align, background: headBg, borderBottom: b.headerRow === 'ruled' ? `1px solid ${ink}` : undefined, color: c.color ? resolveColor(c.color, brand) : b.headerRow === 'black' ? '#fff' : headStyle.color }, c.grade === 1 ? 2 : undefined)))}</tr>,   /* (wave C — item 1) a column standing twice keeps one heading across its pair — only a graded band names the grades */
  )
  const filler = table(<tr data-fill>{cols.map((c) => cell(c, ' '))}</tr>)
  const pageTotal = (pc: PageCtx) => table(
    <tr data-sum>
      {cols.length > 1 ? <td colSpan={cols.length - 1} style={{ textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700 }}>{b.pageTotalLabel.replace('{n}', String(pc.page))}</td> : null}
      {cell(cols[cols.length - 1]!, money(pc.pageTotalMinor, false, false))}
    </tr>,
  )
  /* (S44F — NB-03) a page's total is the sum of the lines on it: it prints only while the lines print their prices — under one amount per
     section or the total only it would give away what the view keeps back (and a client page has no line prices to add) */
  /* (UAT round 2026-11-01 — row 540) each section's heading as a continuation page reprints it, filled in as the sections are laid out */
  /* (Cut 9 2026-11-07 — 1.0's 445fd91d4 · 048cf7c61) …or, with the column names in each heading, only those names: no title and no number. Where the row at the top still prints, a
     continuation page has its names already. */
  const contNames = b.contHeads === 'names' && !b.repeatHeading && !!b.headsInBand && cols.length > 1 && !head
  const cont: Record<string, ReactNode> | undefined = b.repeatHeading || contNames ? {} : undefined
  const namesRow = (key: string, tone?: string, hl?: string | null): ReactNode => {
    const { bg, fg } = bandInk(hl)
    const fill: CSSProperties = b.bandStyle === 'inline' ? { padding: bandPad } : { background: bg, color: fg, padding: bandPad }
    const labelCss: CSSProperties = { ...headStyle, color: fg }
    return table(<tr key={key} data-band data-band-heads data-cont-names>{cols.map((c) => (c.grade === 2 ? null : <td key={ck(c)} colSpan={c.grade === 1 ? 2 : undefined} style={{ ...fill, textAlign: c.key === 'item' ? 'left' : c.align }}>{c.key === 'no' ? null : <span style={labelCss}>{resolveFields(c.label, values)}</span>}</td>))}</tr>, tone)
  }
  const contWord = (b.continuedWord ?? CONTINUED_WORD).trim()
  const contLabel = (label: string) => (contWord ? `${label} ${contWord}` : label)
  tables[tid] = { head, filler, pageTotal, fillPage: b.fillPage, pageTotals: b.pageTotals && view.amounts === 'lines' && !two, keepGroups: b.keepGroups, ...(cont ? { cont } : {}) }   // (wave C — item 1) a page's sum is one grade's: none while two are offered

  /* (UHD-154) `picNext`: the section picture waiting for its section's first line; `picRun`: the run of rows it then sits beside — every slice pushed
     while it lasts carries it, so the page knows where the picture's rows end */
  let picNext: PhotoPick | null = null
  let picRun: string | null = null
  const padY = parseFloat(pad) || 0
  const push = (s: Omit<Slice, 'blockId' | 'tableId'>) => out.push({ ...s, blockId: b.id, tableId: tid, ...(picRun ? { picRun } : {}) })
  /* the first line takes the picture: its rows print with the picture's column from here to the section's end, and the slice says how tall the
     picture stands from its top (the row's space above it, its padding, the picture, its padding under) */
  const takePicture = (gk: string, padTop: number | undefined): { pic: PhotoPick; pictureH: number } | null => {
    const pic = picNext
    if (!pic) return null
    picNext = null; cols = colsPic; picRun = `${tid}:${gk}:picture`
    return { pic, pictureH: (padTop ?? 0) + padY + picH + padY }
  }
  const hideAmount = view.amounts !== 'lines'   // (REG-585) one amount per section, or the total only: no price on the lines
  /* (UAT round 2026-11-01, wave A — item 5, Q-N7a) Revision numbers: the revisions' names, days and reasons above the table, kept with its head */
  const revKey = revisionKey(b, data, view, brand, design.page.dateFormat)
  if (revKey) out.push({ key: `${tid}:revisions`, blockId: b.id, node: revKey, keepWithNext: true, padBottom: mm(3) })
  if (head) push({ key: `${tid}:head`, node: head, isHead: true, keepWithNext: true })
  let counter = 0
  const nested = b.numbering === 'nested'   // (REG-558) 1 · 1.1 · a b c
  const lettered = b.numbering === 'lettered'   // (REG-617, parity Q-10) A1 · A2 · B1
  /* (Dane UAT, Figma 1518:77) The room rows take numbers too: "rooms" = B · 1 Kitchen · 1.1 (with sections marked 1 · 2 · 3: 1 · 1.1 Kitchen
     · 1.1.1), "roman" = 1 · a · i. Inside a section the rooms — and any lines of its own beside them — count 1, 2, 3 (or a, b, c), and a
     room's lines count under it. */
  const rooms = b.numbering === 'rooms', roman = b.numbering === 'roman'
  const levelTwo = rooms || roman
  const numbersMarked = b.sectionLabel === 'numbers'
  const subAt = b.subtotalAt ?? 'row'
  /* (S44T — M1, rows 252 · 257 · 265 · 266 · 267 · 303) The table's own spacing, in mm; every knob unset prints as before. */
  const sp = (k: ItemsSpaceKey): number | undefined => { const v = b.spacing?.[k]; return typeof v === 'number' && v > 0 ? mm(v) : undefined }
  const noteInBand = !!b.noteInBand && (b.bandStyle === 'grey' || b.bandStyle === 'accent' || b.bandStyle === 'second' || b.bandStyle === 'black')   // (row 329) a band to sit in
  const markOf = (si: number) => (b.sectionLabel === 'letters' ? LETTERS[si % 26]! : b.sectionLabel === 'numbers' || nested || roman ? String(si + 1) : '')
  let prevLine = false   // the slice before was a line — (M1) "Between lines" goes before the next one
  /* `later` (S44T — call C1): the sections priced after the contract — numbered on from the main ones, out of the page totals. */
  const emit = (list: Section[], from: number, later: boolean) => list.forEach((s, k) => {
    const si = from + k
    const first = out.length
    const label = s.label
    const gk = s.id
    const subWord = s.subLabel ? ` (${s.subLabel})` : ''
    const onlyOptional = s.lines.length > 0 && s.lines.every((l) => l.optional)   // a section of optional lines only has nothing to sum
    const inBand = view.amounts === 'lines' && b.subtotals && !!s.label && !s.plain && subAt !== 'row' && !onlyOptional   // (UAT rows 519 · 546) a plain heading has no band
    /* (S44I — M17) a section that prints a word: the word in the band's amount place, sub-totals on or off (not while only the total prints) */
    const subWordNode = subWord ? <div style={{ fontWeight: 400 }}>{subWord.trim()}</div> : null
    const bandAmount = s.word ? (view.amounts !== 'total' ? <span className={styles.amt}><span /><span className={styles.foc}>{s.word}</span></span> : undefined)
      : inBand ? <>{money(s.totalMinor, false, false)}{subWordNode}</> : undefined
    /* (UAT round 2026-11-01, wave C — item 1) the section in the second grade: its sum, and whether its band and sums print per grade */
    const s2 = sum2.get(s.id) ?? s.totalMinor
    const gBand = two ? { graded: sectionGraded(s), amount2: s.word ? bandAmount : inBand ? <>{money(s2, false, false)}{subWordNode}</> : undefined } : undefined
    const gSum = two ? { minor2: s2, graded: sectionGraded(s) } : undefined
    const hasNote = !!(s.note || s.noteHtml)
    /* (UAT round 2026-11-01 — rows 519 · 546) printed by room, the lines in no room head their trade plainly — the room and sub-section names'
       row, its mark in the # column (or before it) and a section's word at its end — where a room has its band */
    const plainHead = (lab: string, key: string) => (cols[0]?.key === 'no' && cols.length > 1 ? areaRow(lab, key, markOf(si), s.highlight, view.amounts !== 'total' ? s.word : null) : areaRow(markOf(si) ? `${markOf(si)}  ${lab}` : lab, key, '', s.highlight, view.amounts !== 'total' ? s.word : null))
    const heading = (lab: string, key: string, amount?: ReactNode) => (s.plain ? plainHead(lab, key) : bandRow(lab, key, 'section', s.highlight, amount, markOf(si), gBand && (amount ? gBand : { graded: gBand.graded })))
    const inBandNote = noteInBand && !!s.label && !s.plain
    picNext = picOn && picAt >= 0 && s.picture ? { id: s.id, src: s.picture, name: s.label } : null   // (UHD-154) its picture, for its first line
    if (s.label) push({ key: `${tid}:${s.id}:band`, node: heading(label, `${s.id}-band`, bandAmount), groupKey: gk, groupStart: true, keepWithNext: true, breakBefore: b.groupNewPage && si > 0, padBottom: inBandNote && hasNote ? undefined : sp('underHeading') })
    if (contNames && cont) cont[gk] = namesRow(`${s.id}-cont`, undefined, s.highlight)   // (Cut 9) the plain names — a section's run of lines with no heading too
    else if (s.label && cont) cont[gk] = heading(contLabel(label), `${s.id}-cont`)   // (UAT row 540) "Kitchen (cont’d)", no sum
    if (hasNote) push({ key: `${tid}:${s.id}:note`, node: noteRow(s.note ?? '', `${s.id}-note`, s.noteHtml, inBandNote ? bandInk(s.highlight) : undefined), groupKey: gk, keepWithNext: true, padBottom: inBandNote ? sp('underNote') ?? sp('underHeading') : sp('underNote') })
    prevLine = false
    if (b.numbering === 'group' || lettered || nested || levelTwo) counter = 0
    const areas = s.areas.length ? s.areas : [{ label: '', lines: s.lines }]
    let subCounter = 0
    let shaded = 0   // the section's lines so far, for the zebra
    const levelTwoMark = (k: number) => (rooms ? (numbersMarked ? `${si + 1}.${k}` : String(k)) : LETTERS[(k - 1) % 26]!.toLowerCase())
    areas.forEach((a, ai) => {
      // A sub-section in the nested mode takes the section's next number ("1.3") and letters its lines (a, b, c).
      const areaNo = levelTwo && a.label ? levelTwoMark(++counter) : ''
      const subNo = a.sub && nested ? `${si + 1}.${++counter}` : areaNo
      /* (M1, Dyel's rule) a sub-section straight after its section's heading or note takes no space before it */
      if (a.label) { push({ key: `${tid}:${s.id}:a${ai}`, node: areaRow(a.label, `${s.id}-a${ai}`, subNo, a.highlight, view.amounts !== 'total' ? a.word : null), groupKey: gk, keepWithNext: true, padTop: ai > 0 ? sp('beforeSub') : undefined }); prevLine = false }
      if (a.sub && (a.note || a.noteHtml)) { push({ key: `${tid}:${s.id}:a${ai}:note`, node: noteRow(a.note ?? '', `${s.id}-a${ai}-note`, a.noteHtml), groupKey: gk, keepWithNext: true, padBottom: sp('underNote') }); prevLine = false }
      if (b.numbering === 'area') counter = 0
      if (a.sub || areaNo) subCounter = 0
      a.lines.forEach((l, li) => {
        let no = ''
        if (!l.noNumber && l.change !== 'removed' && !l.subOf) {   // (REG-558) a "no number" line is passed over · (UAT row 563) and so is a line the revision struck out: the numbers close up · (item 4, REG-3920) and a sub-line
          if (nested) { if (a.sub) { subCounter += 1; no = LETTERS[(subCounter - 1) % 26]!.toLowerCase() } else { counter += 1; no = `${si + 1}.${counter}` } }
          else if (levelTwo) { if (areaNo) { subCounter += 1; no = rooms ? `${areaNo}.${subCounter}` : toRoman(subCounter) } else no = levelTwoMark(++counter) }
          else { counter += 1; no = b.numbering === 'none' ? '' : lettered ? `${LETTERS[si % 26]}${counter}` : String(counter) }
        }
        pushLine(l, no, gk, b.zebra && shaded++ % 2 === 1, later || l.noPrice || printsWord(l) || l.change === 'removed' || l.optional ? 0 : lineTotalMinor(l), undefined, undefined, a.lines[li + 1]?.subOf === (l.subOf ?? l.id))   // (item 4) a sub-line follows: no rule between them
      })
    })
    picNext = null; picRun = null; cols = colsBase   // (UHD-154) the picture's rows end with the section's lines — its sum starts below it
    const subLabel = s.subLabel ? ` (${s.subLabel})` : ''   // (REG-555, T-3) "Sub-total for Masonry (Approximate)"
    if (onlyOptional) { /* no sub-total or lump sum for a section of optional lines */ }
    else if (s.word) { /* (S44I — M17) a section that prints a word has no sum to print — its band says the word */ }
    else if (view.amounts === 'sections') push({ key: `${tid}:${s.id}:lump`, node: sumRow(`Lump sum${subLabel}`, s.totalMinor, `${s.id}-lump`, true, gSum), groupKey: gk })
    else if (view.amounts === 'lines' && b.subtotals && s.label && (subAt !== 'band' || s.plain)) push({ key: `${tid}:${s.id}:sub`, node: sumRow(`${b.subtotalLabel.replace('{section}', s.label)}${subLabel}`, s.totalMinor, `${s.id}-sub`, true, gSum), groupKey: gk })
    prevLine = false
    /* (M1) "Before a section" on the section's first row, whatever it is — its band, or the first of lines in no section; the estimates'
       title already stands apart from their first section */
    if ((later ? k > 0 : si > 0) && out.length > first) { const top = sp('beforeSection'); if (top) out[first] = { ...out[first]!, padTop: (out[first]!.padTop ?? 0) + top } }
  })
  /* One line's slice — or (S44T — UAT row 293) a line taller than a page: its first piece of description with the line, then a slice per
     further piece, so a page can break inside it and nothing is cut off. `split` holds the lines the document measured too tall. */
  /* (UAT round 2026-11-01 — item 4, rows 511 · 281; REG-3920) `chain`: a sub-line follows this row — no rule between them, kept on one page; a
     sub-line itself sits at the spacing between a name and its description (Urban Home's second UAT: "the same as between product name and
     description"), with no space before it */
  function pushLine(l: Line, no: string, gk: string, shade: boolean, amountMinor: number, key = `${tid}:${l.id}`, rowKey = l.id, chain = false) {
    if (isPackageLine(l) && !l.underWord) { pushPackage(l, no, gk, shade, amountMinor, key, rowKey); return }   // (UAT row 521, wave A)
    const pieces = descPieces(l, descriptions)
    const padTop = l.subOf ? sp('aboveSubLine') : prevLine ? sp('betweenLines') : undefined   // (item 4) a sub-line's own space, the template's
    prevLine = true
    const pic = takePicture(gk, padTop)   // (UHD-154) the section's first line holds its picture
    if (pieces.length > 1 && split?.has(l.id)) {
      const head = { ...l, description: pieces[0]!.text ?? null, descriptionHtml: pieces[0]!.html ?? null }
      push({ key, node: lineRow(head, no, rowKey, hideAmount, shade, true, undefined, pic?.pic), groupKey: gk, amountMinor, padTop, ...(pic ? { pictureH: pic.pictureH } : {}) })
      pieces.slice(1).forEach((pc, j) => push({ key: `${key}:d${j + 1}`, node: contRow(l, pc, `${rowKey}-d${j + 1}`, shade, j === pieces.length - 2), groupKey: gk }))
      return
    }
    push({ key, node: lineRow(l, no, rowKey, hideAmount, shade, chain, undefined, pic?.pic), groupKey: gk, amountMinor, padTop, splitLine: pieces.length > 1 ? l.id : undefined, ...(chain ? { keepWithNext: true } : {}), ...(pic ? { pictureH: pic.pictureH } : {}) })
  }
  /* (UAT row 521 — Style ID: "the sample lists all scope items first. It then ends with a bold, right-aligned label such as 'Total Plumbing
     Works Cost: 1 package', with the amount in a boxed cell"; his answer 1: a line is a package by Print as › A package, never by its name — 1.0
     matched the name to its heading) A package: its scope — its name, unless it only repeats what it totals, then its whole description, the
     values blank — then its total row: "Total {trade} Cost:" (the line's trade, else its section's name), its quantity and unit, its unit
     price, its amount in a box. The two stay on one page; a scope taller than a page runs on as any description does, the total after it.
     The amount counts on the page where the total row prints. */
  function pushPackage(l: Line, no: string, gk: string, shade: boolean, amountMinor: number, key: string, rowKey: string) {
    const parent = l.parentId ? data.items.find((x) => x.id === l.parentId) : undefined
    const what = l.category?.trim() || parent?.category?.trim() || parent?.name?.trim() || l.name.trim()
    const label = (b.packageLabel?.trim() || PACKAGE_LABEL).replace(/\{trade\}/g, what)
    const same = (x: string | null | undefined) => !!x && x.replace(/\s+/g, ' ').trim().toLowerCase() === l.name.replace(/\s+/g, ' ').trim().toLowerCase()
    /* the name only repeats what it totals (or the heading over it): the scope alone, as 1.0 printed it */
    const scopeOf = (x: Line): Line => (same(what) || same(parent?.name) ? { ...x, name: '', nameHtml: null, ...(x.was ? { was: { ...x.was, name: '' } } : {}) } : x)
    const pieces = descPieces(l, pkgDesc)
    const padTop = prevLine ? sp('betweenLines') : undefined
    prevLine = true
    const pic = takePicture(gk, padTop)   // (UHD-154) a section that opens on a package: its scope row holds the picture
    if (pieces.length > 1 && split?.has(l.id)) {
      const head = { ...l, description: pieces[0]!.text ?? null, descriptionHtml: pieces[0]!.html ?? null }
      push({ key, node: lineRow(scopeOf(head), no, rowKey, hideAmount, shade, true, 'scope', pic?.pic), groupKey: gk, padTop, ...(pic ? { pictureH: pic.pictureH } : {}) })
      pieces.slice(1).forEach((pc, j) => push({ key: `${key}:d${j + 1}`, node: contRow(l, pc, `${rowKey}-d${j + 1}`, shade, false), groupKey: gk, keepWithNext: j === pieces.length - 2 }))
    } else push({ key, node: lineRow(scopeOf(l), no, rowKey, hideAmount, shade, true, 'scope', pic?.pic), groupKey: gk, padTop, keepWithNext: true, splitLine: pieces.length > 1 ? l.id : undefined, ...(pic ? { pictureH: pic.pictureH } : {}) })
    push({ key: `${key}:pkg`, node: <div data-pkg-total={l.id}>{lineRow(l, '', `${rowKey}-pkg`, hideAmount, shade, false, { label })}</div>, groupKey: gk, amountMinor })
  }
  emit(main, 0, false)
  if (optional.length && b.optionalSection && view.optionalWorks) {
    const optGraded = two ? { graded: optional.some(rowGraded) } : undefined   // (wave C — item 1) optional works in a graded trade carry a price per grade — out of both totals
    push({ key: `${tid}:opt:band`, node: bandRow(b.optionalTitle, 'opt-band', 'optional', undefined, undefined, '', optGraded), groupKey: 'optional', groupStart: true, keepWithNext: true, padTop: main.length ? sp('beforeSection') : undefined })
    if (cont) cont.optional = contNames ? namesRow('opt-cont', styles.optional) : bandRow(contLabel(b.optionalTitle), 'opt-cont', 'optional', undefined, undefined, '', optGraded)   // (UAT row 540) · (Cut 9)
    prevLine = false
    let optNo = 0   // (UAT row 563) a struck optional line takes no number either
    optional.forEach((l, i) => pushLine(l, l.change === 'removed' || l.subOf ? '' : String(++optNo), 'optional', b.zebra && i % 2 === 1, 0, `${tid}:opt:${l.id}`, `opt-${l.id}`, optional[i + 1]?.subOf === (l.subOf ?? l.id)))   // (item 4) its sub-lines with it, unnumbered
  }
  /* (S44T — call C1, UAT rows 277 · 278 · 280 · 281 · 317 · 318) The work priced after the contract: its own part after the items — a title, the
     sections lettered on from the main ones (L → M), their lines and sub-totals as the template prints them, and their own total. Never in the
     quote's total, the payment schedule or a page's total. */
  if (after.length) {
    /* the part's title reads as a heading over its sections — the column headings' words with a rule under them — never as one more band */
    const partCss: CSSProperties = { ...headStyle, textAlign: 'left', padding: pad, borderBottom: `1px solid ${ink}`, color: b.headerRow === 'black' ? ink : headStyle.color }
    push({ key: `${tid}:later:band`, node: table(<tr key="later-band" data-part><td colSpan={span} style={partCss}>{b.afterTitle?.trim() || AFTER_TITLE}</td></tr>), groupKey: 'later', groupStart: true, keepWithNext: true, padTop: sp('beforeSection') ?? mm(4) })
    prevLine = false
    emit(after, main.reduce((n, x, i) => (x.label ? i + 1 : n), 0), true)   // lettered on from the last section the print marked
    push({ key: `${tid}:later:total`, node: sumRow('Estimated total', after.reduce((sum, x) => sum + x.totalMinor, 0), 'later-total', true, two ? { minor2: after.reduce((sum, x) => sum + (sum2.get(x.id) ?? x.totalMinor), 0), graded: after.some(sectionGraded) } : undefined), groupKey: 'later' })   // (invented copy) · (wave C — item 1) per grade
  }
  /* (S44T — UAT row 363) "Between rows": the table's last row carries no rule under it. */
  const lastAt = out.length - 1
  if (rowLines === 'between' && out[lastAt]?.tableId === tid && !out[lastAt]!.isHead) out[lastAt] = { ...out[lastAt]!, node: <div data-last-row>{out[lastAt]!.node as ReactNode}</div> }
  /* (S44F — NB-01) Every version's marks end the table with their key: each version that left a mark here or on the schedule, in its colour. */
  if (every && rv.look === 'words') {   // (UAT round 2026-11-01, wave A — item 5) the key of colours belongs to Words; Revision numbers has its own at the top
    const printed = [...main, ...after].flatMap((x) => x.lines).concat(b.optionalSection && view.optionalWorks ? optional : [])
    const marks = new Set<number>()
    const take = (x: { change?: string; history?: { addedIn?: number; changedIn?: number[]; removedIn?: number } }) => { const hh = x.history; if (!hh) return; if (x.change === 'removed') { if (hh.removedIn) marks.add(hh.removedIn); return } if (hh.addedIn) marks.add(hh.addedIn); if (hh.changedIn?.length) marks.add(hh.changedIn[hh.changedIn.length - 1]!) }
    printed.forEach(take)
    if (view.paymentSchedule && data.quote.kind !== 'variation' && design.blocks.some((x) => x.kind === 'payments' && !x.hidden)) data.payments.filter((x) => x.change !== 'removed' || showsRemoved(x, view, data.quote.version)).forEach(take)
    const versions = [...marks].sort((a, z) => a - z)
    const keyCss = textCss({ role: 'small', color: 'grey' }, brand)
    if (versions.length) out.push({ key: `${tid}:versions`, blockId: b.id, padTop: mm(2), node: (
      <div className={styles.versionKey} data-version-key style={keyCss}>
        <span>{rv.r ? 'Changes by revision' : 'Changes by version'}</span>   {/* (item 5 — invented copy: "Changes by revision") */}
        {versions.map((v) => <span key={v} className={styles.versionKeyItem}><span className={styles.versionSwatch} style={{ ['--mark' as string]: resolveColor(versionInk(v), brand) }} aria-hidden />{versionTitle(v, rv.r)}</span>)}
      </div>
    ) })
  }
}

/* (S44T — UAT row 293) A description as the pieces a page may break between: each paragraph, list line or (plain) line. */
type DescPiece = { html?: string; text?: string }
/** A description's lines with the blank ones at its start and end dropped (the ones between stay). */
const trimBlank = (ls: string[]) => { let a = 0, z = ls.length; while (a < z && !ls[a]!.trim()) a++; while (z > a && !ls[z - 1]!.trim()) z--; return ls.slice(a, z) }
function descPieces(l: DocItem, descriptions: ItemsBlock['descriptions']): DescPiece[] {
  if (descriptions === 'none' || descriptions === 'first') return []
  if (l.descriptionHtml) {
    const out: DescPiece[] = []
    const h = l.descriptionHtml
    const re = /<(ul|ol)\b[^>]*>([\s\S]*?)<\/\1>|<(p|div|h[1-4]|blockquote)\b[^>]*>[\s\S]*?<\/\3>/gi
    let last = 0
    for (const m of h.matchAll(re)) {
      const gap = h.slice(last, m.index).trim(); if (gap) out.push({ html: gap })
      last = (m.index ?? 0) + m[0].length
      if (m[1]) { let n = 0; for (const li of (m[2] ?? '').matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) { n++; out.push({ html: m[1].toLowerCase() === 'ol' ? `<p>${n}.&nbsp;${li[1] ?? ''}</p>` : `<ul>${li[0]}</ul>` }) } }
      else out.push({ html: m[0] })
    }
    const tail = h.slice(last).trim(); if (tail) out.push({ html: tail })
    return out
  }
  const plain = l.description ?? ''
  return descriptions === 'full' ? trimBlank(plain.split('\n')).map((t) => ({ text: t.trim() ? t : '\u00a0' })) : plain.split('\n').filter(Boolean).map((t) => ({ text: t }))
}

/* ── the other flow blocks ── */
/* (the pending calls build 2026-11-03 — card p1-c13) the rounding line's words and figure: "Rounding · to S$10" · "+S$1.93" */
const roundStepOf = (d: { quote: object }): number | null => (d.quote as { totalRoundStep?: number | null }).totalRoundStep ?? null
const roundingLabel = (step: number | null) => `Rounding · to S$${step ?? 1}`   // (invented copy, the card's — lib/quotes/math.ts says the same)
const signedFigure = (minor: number, m: (minor: number) => string) => `${minor < 0 ? '−' : '+'}${m(Math.abs(minor))}`
/* (the pending calls build 2026-11-03 — card v1x-name-spaces, Spaces Studio's row 327; 1.0 058aabcc9) a name prints with the spaces it was typed
   with — a run keeps its width (no-break spaces with one plain space to wrap at); a name with single spaces prints as ever */
const keepSpaces = (name: string) => (/ {2}/.test(name) ? name.replace(/ {2,}/g, (run) => `${'\u00a0'.repeat(run.length - 1)} `) : name)
/** (UAT round 2026-11-01 — rows 529 · 520) The grand total's band: the section headings' fills — the kit's table band with its ink, the accent
    (wave A) or the second accent, or black with white words. Unset = plain words. */
const totalBandInk = (band: TotalBand | undefined, brand: BrandKit): { bg: string; fg: string } | null =>
  band === 'grey' ? { bg: resolveColor('band', brand), fg: resolveColor('ink', brand) } : band === 'accent' ? { bg: resolveColor('accent', brand), fg: '#fff' } : band === 'second' ? { bg: resolveColor('second', brand), fg: '#fff' } : band === 'black' ? { bg: '#000', fg: '#fff' } : null

/** (UAT round 2026-11-01, wave A — item 5, row 617: "Green for goodwill discounts") `discInk`: the discount lines' kit colour, the Items table's
    Colours by kind of line; unset = as always. */
/** (UAT round 2026-11-01, wave C — item 1) `t2`: two grades offered — every row per grade, a column each headed by the grade ("E1 board" · "E0
    board", the drawing's); `chosen`: the client chose — the words that say which, once, under the grand total. */
function totalsNode(b: TotalsBlock, ctx: RenderCtx, view: ClientView, t: DocTotals, discInk: string | null = null, t2: DocTotals | null = null, chosen: string | null = null): SliceNode {
  const { brand, data, values } = ctx
  const style = textCss(b.style, brand)
  const totalStyle = textCss(b.totalStyle, brand)
  const ink = resolveColor('ink', brand)
  /* (S44T — M2, UAT rows 253 · 300) Money as the block's Currency says: "S$1,234.00" (unset, as always), "$" apart from the figure, or the
     figure alone. A discount keeps its minus with the figure. */
  const cur = b.currency ?? 'S$'
  const m = (minor: number) => { const x = moneyText(minor, cur); return x.figure }
  const shown = (v: string): ReactNode => (cur === '$ ' ? <span className={styles.amt}><span>$</span><span>{v}</span></span> : v)
  const band = totalBandInk(b.totalBand, brand)   // (UAT row 529) Style ID's black bar with white words
  return function totalsRows(pc: PageCtx) {
    const rows: { label: string; value: string; value2?: string; strong?: boolean; disc?: boolean }[] = []
    /* (wave C — item 1) a row's second grade, beside its first, while two are offered */
    const v2 = (f: (x: DocTotals) => string): { value2?: string } => (t2 ? { value2: f(t2) } : {})
    for (const l of b.lines) {
      if (!l.on) continue
      if (!view.subtotalBreakdown && l.key !== 'total') continue
      const label = variationTotalsLabel(l.key, resolveFields(l.label, values), values)   // (fix-D, D-08) "Change to the contract" on a variation order
      switch (l.key) {
        case 'pages': if (view.amounts === 'lines' && !t2) pc.pageTotals.forEach((v, i) => rows.push({ label: label.replace('{n}', String(i + 1)), value: m(v) })); break   // (S44F — NB-03) a page's sum only while the lines print their prices · (wave C) one grade's — none while two are offered
        case 'subtotal': rows.push({ label, value: m(t.subtotalMinor), ...v2((x) => m(x.subtotalMinor)) }); break
        case 'discount': if (t.discountMinor > 0 || (t2?.discountMinor ?? 0) > 0) rows.push({ label, value: `−${m(t.discountMinor)}`, disc: true, ...v2((x) => `−${m(x.discountMinor)}`) }); break
        case 'additional': {
          // (REG-559) The additional discount, then every named discount on its own line — its word as typed on the quote.
          const named = t.discountLines.reduce((s, d) => s + d.minor, 0)
          const named2 = t2 ? t2.discountLines.reduce((s, d) => s + d.minor, 0) : 0
          if (t.additionalMinor - named > 0 || (t2 && t2.additionalMinor - named2 > 0)) rows.push({ label, value: `−${m(t.additionalMinor - named)}`, disc: true, ...v2((x) => `−${m(x.additionalMinor - named2)}`) })
          t.discountLines.forEach((d, k) => { const d2 = t2?.discountLines[k]; if (d.minor > 0 || (d2?.minor ?? 0) > 0) rows.push({ label: d.label || label, value: `−${m(d.minor)}`, disc: true, ...(t2 ? { value2: `−${m(d2?.minor ?? 0)}` } : {}) }) })
          break
        }
        case 'gst': if (data.quote.gstEnabled) rows.push({ label, value: m(t.gstMinor), ...v2((x) => m(x.gstMinor)) }); break
        case 'total':
          /* (the pending calls build 2026-11-03 — card p1-c13, PLG's round-off) the rounded grand total's own line, just above the Total */
          if (t.roundingMinor || t2?.roundingMinor) rows.push({ label: roundingLabel(roundStepOf(data)), value: signedFigure(t.roundingMinor, m), ...v2((x) => signedFigure(x.roundingMinor, m)) })
          rows.push({ label, value: m(t.totalMinor), strong: true, ...v2((x) => m(x.totalMinor)) }); break
      }
    }
    const discStyle: CSSProperties = discInk ? { ...style, color: discInk } : style   // (item 5, row 617)
    const names = t2 && data.grades ? data.grades : null
    return (
      <div className={styles.totals} data-layout={b.layout} data-rules={b.rules} data-apart={cur === '$ ' || undefined} data-two={names ? '' : undefined} style={{ width: b.layout === 'right' ? mm(b.width) * (names ? 1.5 : 1) : undefined, ['--ink' as string]: ink }}>
        {names ? <div className={styles.totRow} data-grade-head style={style}><span /><span><b>{gradeLabel(names, 1)}</b></span><span><b>{gradeLabel(names, 2)}</b></span></div> : null}   {/* (wave C — item 1) the drawing's "E1 board | E0 board" */}
        {rows.map((r, i) => (
          <div key={i} className={styles.totRow} data-strong={r.strong || undefined} data-band={r.strong && band ? '' : undefined} data-disc={r.disc || undefined} style={r.strong ? (band ? { ...totalStyle, background: band.bg, color: band.fg } : totalStyle) : r.disc ? discStyle : style}>
            <span>{r.label}</span><span>{shown(r.value)}</span>{names ? <span>{shown(r.value2 ?? '')}</span> : null}
          </div>
        ))}
        {chosen ? <div className={styles.gradeChosen} data-grade-chosen style={style}><b>{chosen}</b></div> : null}   {/* (wave C — item 1, his answer a) the signed copy says which grade was chosen */}
      </div>
    )
  }
}

/**
 * (UAT round 2026-11-01 — row 520, Style ID: "Before the T&Cs, the sample has a summary table listing each area with its subtotal, adding up to
 * the Grand Total") The Summary: one row per section the page's Items table prints — the same sections, in its order, with the very sum it
 * prints for each (`sections()`; a client page's sums come worked out from the server, NB-03) — then the discounts and the GST while the
 * quote shows its breakdown, then the grand total, plain or on a band. A section that prints a word says the word; one of optional lines
 * only is left out (it is out of the total). With *The total only*, no section's sum prints — the total alone.
 */
/** (UAT round 2026-11-01, wave C — item 1) `t2`: two grades offered — each graded section's sum per grade, a shared one's across both, the
    discounts, the GST and the grand total per grade; `chosen`: the client chose — said under the grand total when no Totals block says it. */
function summaryNode(b: SummaryBlock, design: TemplateDesign, ctx: RenderCtx, view: ClientView, t: DocTotals, t2: DocTotals | null = null, chosen: string | null = null): ReactNode {
  const { brand, data, values } = ctx
  const items = design.blocks.find((x): x is ItemsBlock => x.kind === 'items' && !x.hidden)
  const style = textCss(b.style, brand)
  const title = b.title ? <div className={styles.textTitle} style={textCss(b.titleStyle, brand)}>{resolveFields(b.title, values)}</div> : null
  if (!items) return ctx.interactive ? <div style={style}>{title}<div className={styles.muted}>The summary lists the Items table’s sections. Add an Items table to the page.</div></div> : null   // (invented copy)
  const optCol = items.columns.some((c) => c.on && view.columns[c.key] !== false && c.key === 'optional')
  const { main } = sections(items, data.items, view, data.studio.tradeNotes ?? {}, optCol, data.sums?.print, data.quote.version)
  /* (wave C — item 1) the same sections in the second grade (their ids line up), and which of them hold graded lines */
  const two = !!t2 && docOffersTwo(data)
  const data2 = two ? docInGrade(data, 2) : null
  const sum2 = new Map(data2 ? sections(items, data2.items, view, data.studio.tradeNotes ?? {}, optCol, data2.sums?.print, data.quote.version).main.map((x) => [x.id, x.totalMinor]) : [])
  const gradedIds = two ? gradedRowIds(data.items) : new Set<string>()
  const cur = b.currency ?? 'S$'
  const m = (minor: number): ReactNode => { const x = moneyText(minor, cur); return cur === '$ ' ? <span className={styles.amt}><span>{x.sign}</span><span>{x.figure}</span></span> : x.figure }
  const rows: { label: string; value: ReactNode; value2?: ReactNode; key: string }[] = []
  if (view.amounts !== 'total') for (const s of main) {
    if (s.lines.length && s.lines.every((l) => l.optional)) continue
    const g = two && !s.word && s.lines.some((l) => gradedIds.has(l.id))
    rows.push({ key: s.id, label: s.label || 'Other items', value: s.word ? <span className={styles.foc}>{s.word}</span> : m(s.totalMinor), ...(g ? { value2: m(sum2.get(s.id) ?? s.totalMinor) } : {}) })   // (invented copy: "Other items" — lines in no section)
  }
  const extras: { label: string; value: ReactNode; value2?: ReactNode; key: string }[] = []
  if (view.subtotalBreakdown) {
    const named = t.discountLines.reduce((n, d) => n + d.minor, 0)
    const named2 = t2 ? t2.discountLines.reduce((n, d) => n + d.minor, 0) : 0
    const w2 = (f: (x: DocTotals) => number) => (two && t2 ? { value2: m(f(t2)) } : {})
    if (t.additionalMinor - named > 0 || (two && t2 && t2.additionalMinor - named2 > 0)) extras.push({ key: 'disc', label: 'Discount', value: m(-(t.additionalMinor - named)), ...w2((x) => -(x.additionalMinor - named2)) })
    t.discountLines.forEach((d, i) => { const d2 = t2?.discountLines[i]; if (d.minor > 0 || (two && (d2?.minor ?? 0) > 0)) extras.push({ key: `disc-${i}`, label: d.label || 'Discount', value: m(-d.minor), ...(two ? { value2: m(-(d2?.minor ?? 0)) } : {}) }) })
    if (data.quote.gstEnabled) extras.push({ key: 'gst', label: resolveFields('GST {gst_rate}', values), value: m(t.gstMinor), ...w2((x) => x.gstMinor) })
    /* (the pending calls build 2026-11-03 — card p1-c13) the rounded grand total's own line, above the grand total */
    if (t.roundingMinor || (two && t2?.roundingMinor)) extras.push({ key: 'rounding', label: roundingLabel(roundStepOf(data)), value: signedFigure(t.roundingMinor, (x) => moneyText(x, cur).figure), ...(two && t2 ? { value2: signedFigure(t2.roundingMinor, (x) => moneyText(x, cur).figure) } : {}) })
  }
  const ink = resolveColor('ink', brand)
  const discInk = revisionLook(items, data, brand).discountInk   // (UAT round 2026-11-01, wave A — item 5, row 617) the discount lines' kit colour
  const discCss: CSSProperties | undefined = discInk ? { color: discInk } : undefined
  const band = totalBandInk(b.totalBand, brand)
  /* the grand total sits at the right under the amounts — its words beside its figure, on the band when there is one (Style ID's black bar) */
  const totalCss: CSSProperties = { ...textCss(b.totalStyle, brand), textAlign: 'right', ...(band ? { background: band.bg, color: band.fg } : {}) }
  const heads = b.nameHead.trim() || b.amountHead.trim()
  const headCss = textCss({ ...b.style, weight: 700 }, brand)   // the headings: the rows' words in bold
  const amountW = mm(42)
  /* (wave C — item 1) two grades: a second amount column, headed by the grades; a shared section's sum across both */
  const amountCol = <col style={{ width: amountW }} />
  const val = (r: { value: ReactNode; value2?: ReactNode }) => (two ? (r.value2 !== undefined ? <><td>{r.value}</td><td>{r.value2}</td></> : <td colSpan={2}>{r.value}</td>) : <td>{r.value}</td>)
  return (
    <div style={style} data-summary data-two={two || undefined}>
      {title}
      {rows.length || extras.length || heads || two ? (
        <table className={styles.sum} data-lines={b.lines} style={{ ['--ink' as string]: ink, ['--light' as string]: resolveColor('light', brand) }}>
          <colgroup><col />{amountCol}{two ? <col style={{ width: amountW }} /> : null}</colgroup>
          <tbody>
            {heads ? <tr data-sum-head style={headCss}><td>{resolveFields(b.nameHead, values)}</td><td colSpan={two ? 2 : undefined}>{resolveFields(b.amountHead, values)}</td></tr> : null}
            {two && data.grades ? <tr data-sum-grades style={headCss}><td /><td>{gradeLabel(data.grades, 1)}</td><td>{gradeLabel(data.grades, 2)}</td></tr> : null}
            {rows.map((r) => <tr key={r.key} data-sum-row data-graded={(two && r.value2 !== undefined) || undefined}><td>{r.label}</td>{val(r)}</tr>)}
            {extras.map((r) => <tr key={r.key} data-sum-extra data-disc={(discInk && r.key.startsWith('disc')) || undefined} style={discInk && r.key.startsWith('disc') ? discCss : undefined}><td>{r.label}</td>{val(r)}</tr>)}   {/* (item 5, row 617) */}
          </tbody>
        </table>
      ) : null}
      <table className={styles.sumTotal} data-band={band ? '' : undefined} style={{ ['--ink' as string]: ink }}>
        <colgroup><col />{amountCol}{two ? <col style={{ width: amountW }} /> : null}</colgroup>
        <tbody><tr data-sum-total><td style={totalCss}>{variationTotalsLabel('total', resolveFields(b.totalLabel, values), values)}</td><td style={totalCss}>{m(t.totalMinor)}</td>{two && t2 ? <td style={totalCss}>{m(t2.totalMinor)}</td> : null}</tr></tbody>
      </table>
      {chosen ? <div className={styles.gradeChosen} data-grade-chosen><b>{chosen}</b></div> : null}   {/* (wave C — item 1) */}
    </div>
  )
}

/** 1st · 2nd · 3rd · 4th … 11th · 12th · 13th · 21st (REG-618, parity Q-16). */
const ordinal = (n: number) => { const t = n % 100; const s = t >= 11 && t <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'; return `${n}${s}` }
/** A milestone's mark: 1 · A · 1st (REG-618, parity Q-16) or (S44T — UAT row 354) (a). */
const payMark = (b: Pick<PaymentsBlock, 'parens' | 'ordinals' | 'letters'>, i: number) => (b.parens ? `(${LETTERS[i % 26]!.toLowerCase()})` : b.ordinals ? ordinal(i + 1) : b.letters ? LETTERS[i % 26]! : String(i + 1))

function paymentsNode(b: PaymentsBlock, ctx: RenderCtx, view: ClientView, items?: ItemsBlock): ReactNode {
  const { brand, data, values } = ctx
  const rv = revisionLook(items, data, brand)   // (UAT round 2026-11-01, wave A — item 5, row 485) the Items table's look marks the schedule too
  const marked = b.letters || b.ordinals || b.parens   // the list and the cards print a mark only when it is more than a count
  /* (S44T — M6, UAT rows 355 · 310) Where the share prints — before the words (as always), in a column of its own, or not at all — and a
     fixed row's own word in its place. */
  const pctRule = b.pctAt === 'column' && b.layout !== 'table' ? 'inline' : b.pctAt ?? 'inline'
  /* (pending calls 2026-11-03 — card v1x-pay-mark, his "As recommended") "Before the words, unless they say it": the share prints before the
     words, except on a stage whose printed words already carry that same figure — "(a)  10% deposit upon signing", while "30% - 50% completion"
     keeps its 30%. A fixed fee prints its own word as before. */
  const pctAt = pctRule === 'auto' ? 'inline' : pctRule
  const sayIt = (p: (typeof data.payments)[number], words: string | null | undefined) => pctRule === 'auto' && !p.fixed && wordsCarryPct(words ?? '', p.pct)
  const share = (p: (typeof data.payments)[number]) => (p.fixed ? fixedWord(p) : `${p.pct}%`)
  const foot = b.footnote?.trim() ? <div className={styles.payFoot} style={textCss({ role: 'small', color: 'grey' }, brand)}>{resolveFields(b.footnote, values)}</div> : null
  const style = textCss(b.style, brand)
  const titleStyle = textCss(b.titleStyle, brand)
  const ink = resolveColor('ink', brand)
  const title = b.title ? <div className={styles.payTitle} data-band={b.band || undefined} style={{ ...titleStyle, background: b.band ? '#000' : undefined }}>{resolveFields(b.title, values)}</div> : null
  /* (S44F — NB-02 (a)) On a revision the schedule's changes print as the lines' do: a removed milestone struck in its place (no mark, out of the
     total), a new one marked, a changed share, fee, amount or words with the old one struck before it — since the last version, or every
     version in its colour. Without changes shown, the schedule prints as it always did. */
  /* (item 5) a template that leaves removed lines off the print leaves a removed milestone off too */
  const rows = data.payments.filter((p) => showsRemoved(p, view, data.quote.version) && !(p.change === 'removed' && items?.removedLines === 'off'))
  const live = rows.filter((p) => p.change !== 'removed')
  const every = view.changes && view.changesSince === 'all'
  const marks: string[] = []
  { let n = 0; for (const p of rows) marks.push(p.change === 'removed' ? '' : payMark(b, n++)) }
  const mark = (i: number) => marks[i] ?? ''
  /* (item 5) Words: as always, each version named as the quote names it · Revision numbers: the revision's name in the margin at the row's left,
     no colour, no old figures · One colour: a new or changed milestone in the colour, no tag, no old figures. A removed one: struck in the
     template's colour. */
  const rev = (p: (typeof rows)[number]) => {
    const h = every ? p.history ?? null : null
    const removed = view.changes && p.change === 'removed'
    const removedIn = every && removed ? h?.removedIn ?? data.quote.version : null
    const addedIn = every ? h?.addedIn ?? null : null
    const changedIn = every && h?.changedIn?.length ? h.changedIn[h.changedIn.length - 1]! : null
    const added = every ? !!addedIn && !removed : view.changes && p.change === 'added'
    const wasAny = every ? (changedIn && !removed ? h?.first ?? null : null) : view.changes && p.change === 'changed' ? p.was ?? null : null
    const was = rv.look === 'words' ? wasAny : null
    const inkOf = (v: number | null) => (v ? resolveColor(versionInk(v), brand) : undefined)
    const rowCss: CSSProperties | undefined = removed ? { color: rv.look === 'words' && every && !items?.removedInk ? inkOf(removedIn) : rv.removedInk }
      : rv.look === 'ink' && view.changes && (added || wasAny) ? { color: rv.changeInk } : undefined
    const wasCss: CSSProperties | undefined = every && changedIn ? { color: inkOf(changedIn) } : undefined
    const tag = rv.look !== 'words' ? null : every
      ? <>{added && addedIn ? <span className={styles.newMark} data-version-mark={addedIn} style={{ ['--mark' as string]: inkOf(addedIn) }}>New in {revName(addedIn, rv.r)}</span> : null}{changedIn && !removed ? <span className={styles.newMark} data-version-mark={changedIn} style={{ ['--mark' as string]: inkOf(changedIn) }}>Changed in {revName(changedIn, rv.r)}</span> : null}{removedIn ? <span className={styles.newMark} data-version-mark={removedIn} style={{ ['--mark' as string]: inkOf(removedIn) }}>Removed in {revName(removedIn, rv.r)}</span> : null}</>
      : added ? <span className={styles.newMark}>New</span> : null
    const revMarks = rv.look !== 'numbers' || !view.changes ? []
      : every ? [...new Set([...(added && addedIn ? [addedIn] : []), ...(removed ? [] : changedIn ? h?.changedIn ?? [] : []), ...(removedIn ? [removedIn] : [])])].sort((x, z) => x - z)
      : added || removed || p.change === 'changed' ? [data.quote.version] : []
    const revWords = revMarks.map((v) => revName(v, rv.r)).join(' ')
    const gutter = revWords ? <span className={styles.revMark} data-rev-mark={revWords} style={rv.markCss}>{revWords}</span> : null
    const words = p.description || p.name
    const oldWords = was && was.label !== words ? <span className={styles.was} style={wasCss}>{was.label}</span> : null
    const oldShare = was && !p.fixed && !was.fixed && was.pct !== p.pct ? <span className={styles.was} style={wasCss}>{was.pct}%</span> : null
    const oldAmount = (fmt: (minor: number) => ReactNode) => (was && was.amountMinor !== p.amountMinor ? <span className={styles.was} style={wasCss}>{fmt(was.amountMinor)}</span> : null)
    return { removed, rowCss, tag, words, oldWords, oldShare, oldAmount, gutter, revWords }
  }
  const struck = (r: ReturnType<typeof rev>, node: ReactNode) => (r.removed ? <span className={styles.payRemoved}>{node}</span> : node)
  const cur = b.currency ?? 'S$'   // (S44T — M2) the block's own Currency; unset = "S$1,234.00", as always
  const m = (minor: number): ReactNode => { const x = moneyText(minor, cur); return cur === '$ ' ? <span className={styles.amt}><span>{x.sign}</span><span>{x.figure}</span></span> : x.figure }
  const mText = (minor: number) => { const x = moneyText(minor, cur); return cur === '$ ' ? `$ ${x.figure}` : x.figure }
  /* (UAT round 2026-11-01, wave C — item 1, the proposal's print) Two grades offered: each stage's amount per grade — the shares shared, each
     grade's grand total × its share, so each column adds up to its own grand total (lib/templates/data.ts). The table takes a column per grade
     headed by its name; the list and the cards say both — "E1 S$6,817.62 · E0 S$6,995.29". */
  const gNames = docOffersTwo(data) && data.payments.some((p) => typeof p.amount2Minor === 'number') ? data.grades!.names : null
  const both = (p: { amountMinor: number; amount2Minor?: number }) => (gNames ? `${gNames[0]} ${mText(p.amountMinor)} · ${gNames[1]} ${mText(p.amount2Minor ?? p.amountMinor)}` : mText(p.amountMinor))
  /* (S44T — call C5, UAT row 294) The issuing entity's PayNow QR beside the schedule, as Bank details prints it beside the bank rows. */
  /* (UAT round 2026-11-01 — rows 406 · 486 · 580) "Paid: ………" first on each stage, a blank the studio fills in by hand on the printed paper —
     "Paid: ……… – stage – amount"; a milestone the revision removed has none to fill */
  const paidWord = b.paid ? resolveFields(b.paidLabel?.trim() || PAID_LABEL, values) : null
  const paid = (p: (typeof rows)[number]) => (paidWord === null ? null : p.change === 'removed' ? <span className={styles.paid} data-paid aria-hidden /> : <span className={styles.paid} data-paid>{paidWord ? <span>{paidWord}</span> : null}<span className={styles.paidBlank} /></span>)
  const qrSrc = b.qr ? docEntity(data)?.payNowQr ?? null : null
  const withQr = (schedule: ReactNode) => (qrSrc ? <div className={styles.payWithQr}><div className={styles.payMain}>{schedule}</div><img src={qrSrc} alt="PayNow QR" data-pay-qr style={{ width: mm(b.qrWidth ?? 26), height: mm(b.qrWidth ?? 26), objectFit: 'contain', flex: '0 0 auto' }} /></div> : schedule)
  if (!rows.length) return <div style={style}>{title}<div className={styles.muted}>No payment schedule on this quote.</div>{foot}</div>
  /* (REG-560) The Total line under the milestones — the sum of the amounts, and the percentages' sum — unless the template hides it. */
  const totalMinor = live.reduce((s, p) => s + p.amountMinor, 0), totalPct = live.reduce((s, p) => s + (p.fixed ? 0 : p.pct), 0)   // (S44T) a fixed fee has no share to add · (S44F) a removed milestone never counts
  const total2Minor = live.reduce((s, p) => s + (p.amount2Minor ?? p.amountMinor), 0)   // (wave C — item 1)
  const totalWords = [pctAt !== 'none' ? `${totalPct}%` : '', b.showAmounts ? both({ amountMinor: totalMinor, amount2Minor: total2Minor }) : ''].filter(Boolean).join(' · ')
  const totalLine = b.showTotal && totalWords ? <div className={styles.payTotal} style={{ borderTopColor: ink }}><span>Total</span><span>{totalWords}</span></div> : null
  /* (rows 406 · 580) with the Paid blank the list reads "Paid: ……… – stage – amount": the blank, a dash, the stage as the list writes it, its
     amount at the end of the row, the amounts in a column of their own */
  if (b.layout === 'list' && paidWord !== null) return (
    <div style={style}>{title}
      {withQr(<>
      <ol className={styles.payList} data-letters={marked || undefined} data-paid-list style={{ ['--share' as string]: resolveColor('red', brand) }}>
        {rows.map((p, i) => { const r = rev(p); return <li key={i} data-pay-change={p.change} data-rev={r.revWords || undefined} style={r.rowCss} className={styles.paidRow}>{r.gutter}{paid(p)}<span className={styles.paidDash}>{p.change === 'removed' ? '' : '–'}</span><span className={styles.paidStage}>{marked ? `${mark(i)}  ` : ''}{struck(r, <>{r.oldWords}{r.words}</>)}{pctAt !== 'none' && !sayIt(p, r.words) ? <> - <b className={styles.paidShare}>{r.oldShare}{struck(r, share(p))}</b></> : null}{b.showDue && p.due ? ` · ${p.due}` : ''}{r.tag}</span>{b.showAmounts ? <span className={styles.paidAmt}>{r.oldAmount(mText)}{struck(r, both(p))}</span> : null}</li> })}
      </ol>
      {totalLine}
      </>)}
      {foot}
    </div>
  )
  if (b.layout === 'list') return (
    <div style={style}>{title}
      {withQr(<>
      <ol className={styles.payList} data-letters={marked || undefined}>
        {rows.map((p, i) => { const r = rev(p); return <li key={i} data-pay-change={p.change} data-rev={r.revWords || undefined} style={r.rowCss}>{r.gutter}<span>{marked ? `${mark(i)}  ` : ''}{struck(r, <>{r.oldWords}{r.words}</>)}{pctAt !== 'none' && !sayIt(p, r.words) ? <> - <b style={{ color: resolveColor('red', brand) }}>{r.oldShare}{struck(r, share(p))}</b></> : null}{b.showAmounts ? <> ({r.oldAmount(mText)}{struck(r, both(p))})</> : ''}{b.showDue && p.due ? ` · ${p.due}` : ''}{r.tag}</span></li> })}
      </ol>
      {totalLine}
      </>)}
      {foot}
    </div>
  )
  if (b.layout === 'cards') return (
    <div style={style}>{title}
      {withQr(<>
      <div className={styles.payCards}>
        {rows.map((p, i) => { const r = rev(p); return <div key={i} className={styles.payCard} data-pay-change={p.change} style={{ borderColor: resolveColor('light', brand), ...r.rowCss }}><div className={styles.payPct}>{r.revWords ? <span className={styles.revMarkInline} data-rev-mark={r.revWords} style={rv.markCss}>{r.revWords}</span> : null}{marked && mark(i) ? `${mark(i)} · ` : ''}{struck(r, p.name)}{pctAt !== 'none' && !sayIt(p, `${p.name} ${p.description ?? ''}`) ? <> · {r.oldShare}{struck(r, share(p))}</> : ''}{r.tag}</div>{b.showAmounts ? <div className={styles.payAmt}>{r.oldAmount(mText)}{struck(r, both(p))}</div> : null}<div className={styles.muted}>{r.oldWords}{struck(r, p.description)}{b.showDue && p.due ? ` · ${p.due}` : ''}</div>{paid(p)}</div> })}
      </div>
      {totalLine}
      </>)}
      {foot}
    </div>
  )
  /* The table: mark · (share) · words · (due) · (amount). (S44T — UAT row 332) The Total row has a cell under every column, so with the
     amounts off its percentage stands where the shares stand — before, it took a cell of its own past the last column. */
  const showTotalRow = b.showTotal && (pctAt !== 'none' || b.showAmounts)
  return (
    <div style={style}>{title}
      {withQr(
      <table className={styles.t} data-grid={b.band ? '' : undefined} data-ruled={b.band ? undefined : ''} style={{ ['--ink' as string]: ink, ['--light' as string]: resolveColor('light', brand), ['--pad' as string]: ROW_PAD.normal, ['--pad-y' as string]: ROW_PAD.normal.split(' ')[0] }}>
        <tbody>
          {gNames && b.showAmounts ? (
            /* (wave C — item 1) the grades over their amount columns */
            <tr data-pay-grades>
              {paidWord !== null ? <td className={styles.paidCell} /> : null}
              <td style={{ width: mm(b.ordinals ? 10 : 8) }} />
              {pctAt === 'column' ? <td style={{ width: mm(rows.some((x) => x.fixed) ? 22 : 14) }} /> : null}
              <td />
              {b.showDue ? <td style={{ width: mm(28) }} /> : null}
              <td style={{ width: mm(30), textAlign: 'right' }}><b>{gNames[0]}</b></td><td style={{ width: mm(30), textAlign: 'right' }}><b>{gNames[1]}</b></td>
            </tr>
          ) : null}
          {rows.map((p, i) => { const r = rev(p); return (
            <tr key={i} data-pay-change={p.change} data-rev={r.revWords || undefined} style={r.rowCss}>
              {paidWord !== null ? <td className={styles.paidCell} data-rev-cell={r.gutter ? '' : undefined}>{r.gutter}{paid(p)}</td> : null}
              <td style={{ width: mm(b.ordinals ? 10 : 8), textAlign: 'center' }} data-rev-cell={r.gutter && paidWord === null ? '' : undefined}>{paidWord === null ? r.gutter : null}{mark(i)}</td>
              {pctAt === 'column' ? <td data-pay-share style={{ width: mm(p.fixed || rows.some((x) => x.fixed) ? 22 : 14), textAlign: 'right' }}><b>{r.oldShare}{struck(r, share(p))}</b></td> : null}
              <td>{pctAt === 'inline' && !sayIt(p, r.words) ? <><b>{r.oldShare}{struck(r, share(p))}</b> - </> : null}{r.oldWords}{struck(r, r.words)}{r.tag}</td>
              {b.showDue ? <td style={{ width: mm(28) }}>{p.due}</td> : null}
              {b.showAmounts ? <td style={{ width: mm(30), textAlign: 'right' }}>{r.oldAmount(m)}{struck(r, m(p.amountMinor))}</td> : null}
              {b.showAmounts && gNames ? <td style={{ width: mm(30), textAlign: 'right' }} data-grade="2">{struck(r, m(p.amount2Minor ?? p.amountMinor))}</td> : null}
            </tr>
          ) })}
          {showTotalRow ? (
            <tr data-sum>
              {paidWord !== null ? <td /> : null}
              <td />
              {pctAt === 'column' ? <td style={{ textAlign: 'right' }}>{totalPct}%</td> : null}
              <td>{pctAt === 'inline' && !b.showAmounts ? <><b>{totalPct}%</b> - </> : null}<b>Total</b></td>
              {b.showDue ? <td /> : null}
              {b.showAmounts ? <td style={{ textAlign: 'right' }}>{m(totalMinor)}</td> : null}
              {b.showAmounts && gNames ? <td style={{ textAlign: 'right' }}>{m(total2Minor)}</td> : null}
            </tr>
          ) : null}
        </tbody>
      </table>,
      )}
      {foot}
    </div>
  )
}

/** (REG-562) The rows a Bank details block prints for the document's entity — none when the entity has no bank details. */
export function bankRows(data: RenderCtx['data']): { entity: ReturnType<typeof docEntity>; filled: boolean } {
  const e = docEntity(data)
  return { entity: e, filled: !!e && !!(e.bankName || e.accountName || e.accountNo || e.swift || e.payNow || e.payNowQr) }
}

/** (REG-562) Bank details: the issuing entity's bank, account name and number, PayNow — and its QR beside, when uploaded.
 *  (UX audit S1) With nothing to print, the block prints nothing on the client's pages — Preview, the confirmation and signing links; the
 *  "add them in Company › Profile" hint is the template editor's alone (its canvas is interactive), and Preview's readiness names the gap. */
function bankNode(b: BankBlock, ctx: RenderCtx): ReactNode {
  const { brand, data, values } = ctx
  const e = docEntity(data)
  if (!ctx.interactive && !bankRows(data).filled) return null
  const style = textCss(b.style, brand)
  /* (REG-618, parity Q-24) The studio's own words for each row, and the SWIFT code beside the account. (UAT round 2026-11-01 — row 580) A word
     the studio emptied prints none — the box said nothing and the page still printed "Bank" — and a row it switched off never prints. */
  const word = (k: keyof typeof BANK_ROW_LABEL) => resolveFields(b.labels?.[k] !== undefined ? b.labels[k]!.trim() : BANK_ROW_LABEL[k], values)
  const valueOf: Record<keyof typeof BANK_ROW_LABEL, string> = e ? { bank: e.bankName, accountName: e.accountName, accountNo: e.accountNo, swift: e.swift, payNow: e.payNow } : { bank: '', accountName: '', accountNo: '', swift: '', payNow: '' }
  const rows: [string, string][] = e ? BANK_ROWS.filter((k) => b.rows?.[k] !== false && !!valueOf[k]).map((k) => [word(k), valueOf[k]] as [string, string]) : []
  const title = b.title ? <div className={styles.textTitle} style={textCss(b.titleStyle, brand)}>{resolveFields(b.title, values)}</div> : null
  /* (row 580) One line — "DBS Acc No: 0720195019" — each printed row its word then its value, in bold unless the Rows style sets a weight */
  const line = b.oneLine && rows.length ? <div className={styles.bankLine} data-bank-line style={textCss({ ...b.style, weight: b.style.weight ?? 700 }, brand)}>{rows.map(([k, v]) => (k ? `${k} ${v}` : v)).join(' ')}</div> : null
  const body = line ?? (rows.length ? (
    <table className={styles.kv} style={{ borderSpacing: `0 ${mm(0.6)}px` }}><tbody>
      {rows.map(([k, v], i) => <tr key={`${i}:${k}`}><td className={styles.kvLabel} style={{ width: mm(30), opacity: .75 }}>{k}</td><td>{v}</td></tr>)}
    </tbody></table>
  ) : ctx.interactive ? <div className={styles.muted}>{e ? (bankRows(data).filled ? 'Every row is switched off — turn one on under More options.' : `No bank details for ${e.name} yet — add them in Settings › Profile.`) : 'No issuing entity.'}</div> : null)
  const qr = b.qr && e?.payNowQr ? <img src={e.payNowQr} alt="PayNow QR" style={{ width: mm(b.qrWidth), height: mm(b.qrWidth), objectFit: 'contain', flex: '0 0 auto' }} /> : null
  if (!ctx.interactive && !body && !qr && !title) return null
  return (
    <div className={styles.textBlock} data-box={b.box !== 'none' ? b.box : undefined} style={{ ...style, ['--tint' as string]: resolveColor(b.fill ?? 'band', brand), ['--ink' as string]: resolveColor('ink', brand) }}>
      {title}
      <div className={styles.bank} data-layout={b.layout}>{body}{qr}</div>
    </div>
  )
}

/* (S44Q — row 321, triage §12.15) The Terms and Notes print as written: each paragraph in its own tag (its alignment holds), a list's lines with
   their bullets or numbers (an ordered list counts on across a page break), a blank line as a line of space. A page still breaks between any two
   pieces. "Number the paragraphs" numbers the paragraphs with words — a list keeps its own marks, a blank line takes no number; a grid draws
   rows only, so a blank line there is no empty row. */
function textSourceSlices(b: TextSourceBlock, ctx: RenderCtx, out: Slice[]) {
  const { brand, data, values } = ctx
  const src = b.kind === 'terms' ? data.quote.termsHtml : data.quote.notesHtml
  const pieces = textPieces(src)
  while (pieces.length && pieces[0]!.kind === 'para' && !pieces[0]!.words) pieces.shift()   // nothing but space before the words
  while (pieces.length && pieces[pieces.length - 1]!.kind === 'para' && !(pieces[pieces.length - 1] as { words: boolean }).words) pieces.pop()
  if (!pieces.length) return
  const style = textCss(b.style, brand)
  const ink = resolveColor('ink', brand)
  if (b.title) out.push({ key: `${b.id}:title`, blockId: b.id, keepWithNext: true, node: <div className={styles.textTitle} style={textCss(b.titleStyle, brand)}>{resolveFields(b.title, values)}</div> })
  let no = 0
  pieces.forEach((p, i) => {
    const key = `${b.id}:p${i}`
    if (p.kind === 'item') {
      const li = <li style={p.align ? { textAlign: p.align as CSSProperties['textAlign'] } : undefined} dangerouslySetInnerHTML={html(p.html, values)} />
      out.push({ key, blockId: b.id, node: (
        <div className={styles.para} data-grid={b.grid ? '' : undefined} data-numbered={b.numbered ? '' : undefined} data-list={p.list} style={{ ...style, ['--ink' as string]: ink }}>
          {b.numbered ? <span className={styles.paraNo} aria-hidden /> : null}{/* numbered paragraphs: a list sits under their words, its own marks in their column */}
          {p.list === 'ol' ? <ol start={p.n}>{li}</ol> : <ul>{li}</ul>}
        </div>
      ) })
      return
    }
    if (!p.words) { if (!b.grid) out.push({ key, blockId: b.id, node: <div className={styles.para} data-blank style={style} aria-hidden>{'\u00a0'}</div> }); return }
    /* (the sales demo 2026-11-30, Q22) a paragraph that already starts with its own number ("1. Agreement") is numbered once — by its own words — never by a running count beside it */
    const own = /^\s*\(?\d{1,2}[.)]\s/.test(p.html.replace(/<[^>]+>/g, ''))
    if (!own) no++
    out.push({ key, blockId: b.id,
      node: <div className={styles.para} data-grid={b.grid ? '' : undefined} data-numbered={b.numbered ? '' : undefined} style={{ ...style, ['--ink' as string]: ink }}>{b.numbered ? <span className={styles.paraNo}>{own ? '' : no}</span> : null}<span dangerouslySetInnerHTML={html(p.html, values)} /></div>,
    })
  })
}

function detailsNode(b: DetailsBlock, ctx: RenderCtx): ReactNode {
  const { brand, values } = ctx
  /* (S44T — UAT rows 248 · 322, M5) A row's label or value in bold; the rows' lines — none, under the values (Form lines), or boxed cells. */
  const look = detailsLook(b)
  const kv = (rows: DetailsBlock['left']) => (
    <KvTable rows={rows} values={values} lines={look.lines} gap={1} labelWidth={b.labelWidth} valueCss={textCss(b.style, brand)} labelCss={textCss(b.labelStyle, brand)} ink={resolveColor('ink', brand)} keepEmpty={!!ctx.interactive} />   // (pending calls 2026-11-03, c02-r225) an empty row leaves the client's paper
  )
  if (look.layout === 'stacked') return <div>{kv([...b.left, ...b.right])}</div>
  return <div className={styles.detailsCols}>{kv(b.left)}{kv(b.right)}</div>
}

function EditableLine({ text, field, block, ctx, className, style }: { text: string; field: 'title' | 'subject' | 'intro'; block: TitleBlock; ctx: RenderCtx; className?: string; style: CSSProperties }) {
  const { values, interactive } = ctx
  if (!interactive) return <div className={className} style={style}>{resolveFields(text, values)}</div>
  return (
    /* (UAT round 2026-11-01 — row 479) while it is typed in, its fields read as chips with their plain names; left, it prints what it says */
    <div className={className ? `${className} ${chips.onPage}` : chips.onPage} style={style} data-editable contentEditable suppressContentEditableWarning
         onFocus={(e) => { e.currentTarget.innerHTML = chipHtml(text) }}
         onBlur={(e) => { const v = readChips(e.currentTarget); e.currentTarget.textContent = resolveFields(v, values); interactive.onEditText(block.id, null, field, v) }}
         onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')) }}
         onKeyDown={(e) => { if (e.key === 'Escape') (e.currentTarget as HTMLElement).blur(); else if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); document.execCommand('insertLineBreak') } }}>
      {resolveFields(text, values)}
    </div>
  )
}

/** `split` (S44T — UAT row 293): the lines the document measured taller than a page — each prints its description across slices. */
export function buildSlices(design: TemplateDesign, ctx: RenderCtx, view: ClientView, totals: DocTotals, split?: ReadonlySet<string>): Built {
  const { brand, values } = ctx
  const out: Slice[] = []
  const tables: Record<string, TableExtras> = {}
  const blocks = design.blocks.filter((b) => !b.hidden && b.kind !== 'header' && b.kind !== 'footer' && b.kind !== 'cover')
  /* (gaps build B, items 7 · 14) a variation order says why it was made, and prints the studio's invoice paper: its header note before the
     lines, its terms block and footer note after everything — in the body's own text styles */
  const vo = ctx.data.quote.kind === 'variation' ? { reason: ctx.data.quote.changeReason ?? null, paper: ctx.data.quote.paper ?? null, days: ctx.data.quote.timelineDays ?? null } : null
  let voHead = !vo || (!vo.reason && !vo.paper?.header && !vo.days)
  /* (UAT round 2026-11-01, wave C — item 1) Two grades: offered, the Totals and the Summary print the second grade's column; chosen, the paper prints
     the chosen grade alone (the lines ARE it) and says so once — under the Totals, else under the Summary (his answer a) */
  const t2 = docOffersTwo(ctx.data) ? docTotalsOf(ctx.data, 2) : null
  const pick = ctx.data.grades?.picked ?? null
  const chosen = pick && ctx.data.grades ? chosenWords(ctx.data.grades, pick) : null
  const chosenIn = chosen ? (blocks.some((x) => x.kind === 'totals') ? 'totals' : 'summary') : null
  const plain = (key: string, title: string | null, text: string): Slice => ({ key, blockId: key, node: (
    <div className={styles.textBlock} style={{ ...textCss(undefined, brand), whiteSpace: 'pre-line' }}>{title ? <div className={styles.textTitle} style={textCss({ role: 'body', weight: 700 }, brand)}>{title}</div> : null}{text}</div>
  ) })
  for (const b of blocks) {
    const start = out.length
    if (!voHead && b.kind === 'items' && vo) {
      voHead = true
      if (vo.reason) out.push(plain('vo:reason', 'Reason for the change', vo.reason))
      /* (parity map, SC-094) the days it adds to the schedule — 1.0's VO paper printed them (invented copy) */
      if (vo.days) out.push(plain('vo:days', null, `Adds ${vo.days} ${vo.days === 1 ? 'day' : 'days'} to the schedule`))
      if (vo.paper?.header) out.push(plain('vo:header', null, vo.paper.header))
    }
    switch (b.kind) {
      case 'details': out.push({ key: b.id, blockId: b.id, node: detailsNode(b, ctx) }); break
      case 'title': {
        const tb = b as TitleBlock
        out.push({ key: b.id, blockId: b.id, node: (
          <div className={styles.titleBlock}>
            {tb.title ? <EditableLine text={tb.title} field="title" block={tb} ctx={ctx} style={textCss(tb.titleStyle, brand, 'heading')} /> : null}
            {tb.subject ? <EditableLine text={tb.subject} field="subject" block={tb} ctx={ctx} style={{ ...textCss(tb.subjectStyle, brand), marginTop: tb.title ? mm(2) : 0 }} /> : null}
            {tb.intro ? <EditableLine text={tb.intro} field="intro" block={tb} ctx={ctx} style={{ ...textCss(tb.introStyle, brand), marginTop: mm(1.5), whiteSpace: 'pre-line' }} /> : null}
          </div>
        ) })
        break
      }
      case 'items': itemsSlices(b, design, ctx, view, out, tables, split); break
      case 'totals': out.push({ key: b.id, blockId: b.id, node: totalsNode(b, ctx, view, totals, revisionLook(itemsOf(design), ctx.data, brand).discountInk, t2, chosenIn === 'totals' ? chosen : null) }); break   // (UAT round 2026-11-01, wave A — item 5, row 617) · (wave C — item 1)
      case 'summary': { const node = summaryNode(b, design, ctx, view, totals, t2, chosenIn === 'summary' ? chosen : null); if (node) out.push({ key: b.id, blockId: b.id, node }); break }   // (UAT row 520) · (wave C — item 1)
      case 'payments': if (view.paymentSchedule && ctx.data.quote.kind !== 'variation') out.push({ key: b.id, blockId: b.id, node: paymentsNode(b, ctx, view, itemsOf(design)) }); break   /* (Projects round 5) a variation order has no schedule of its own · (item 5, row 485) the schedule marks its changes in the Items table's look */
      case 'bank': { const node = bankNode(b, ctx); if (node) out.push({ key: b.id, blockId: b.id, node }); break }   /* (UX audit S1) an empty block leaves no slice — no gap on the client's page */
      case 'terms': if (view.terms) textSourceSlices(b, ctx, out); break
      case 'notes': if (view.notes) textSourceSlices(b, ctx, out); break
      case 'signature': if (view.signature) out.push({ key: b.id, blockId: b.id, node: <SignatureColumns columns={(b as SignatureBlock).columns} style={b.style} headingStyle={b.headingStyle} lineWeight={b.lineWeight} lineColor={b.lineColor} preamble={b.preamble} ctx={ctx} markHeight={b.markHeight} signedAtLine={b.signedAtLine} /> }); break   /* (UAT round 2026-11-01 — rows 558 · 620) */
      /* (S44G — NB-08) a Text block's words print with their marks — bold, italic, underline, lists, links — and a run in a kit colour in the kit's colour as the kit has it today */
      case 'text': out.push({ key: b.id, blockId: b.id, node: <div className={styles.textBlock} data-box={b.box !== 'none' ? b.box : undefined} style={{ ...textCss(b.style, brand), ['--tint' as string]: resolveColor(b.fill ?? 'band', brand), ['--ink' as string]: resolveColor('ink', brand) }} dangerouslySetInnerHTML={{ __html: kitHtml(html(b.html, values).__html, brand) }} /> }); break   /* (UAT round 2026-11-01 — row 482) the Tinted box in its own kit colour */
      case 'image': out.push({ key: b.id, blockId: b.id, node: (
        <div style={{ textAlign: b.align }}>
          <img src={b.src === 'logo' ? brand.logo ?? '' : b.src === 'stamp' ? brand.stamp ?? '' : b.src} alt="" style={{ width: mm(b.width), display: 'inline-block' }} />
          {b.caption ? <div className={styles.caption} style={{ ...textCss({ role: 'small', weight: 700 }, brand), width: mm(b.width), display: 'inline-block' }}>{resolveFields(b.caption, values)}</div> : null}
        </div>
      ) }); break
      /* (UAT round 2026-11-01 — row 481) a Line across thick enough to be a colour band, between the margins or the paper's full width */
      case 'divider': out.push({ key: b.id, blockId: b.id, node: <div className={styles.rule} data-edge={b.width === 'page' || undefined} style={{ borderTopWidth: pt(b.weight), borderTopColor: resolveColor(b.color, brand), ...(b.width === 'page' ? { ['--edge-l' as string]: `${mm(design.page.margins.left)}px`, ['--edge-r' as string]: `${mm(design.page.margins.right)}px` } : {}) }} /> }); break
      case 'spacer': out.push({ key: b.id, blockId: b.id, node: <div style={{ height: mm(b.height) }} /> }); break
      case 'pagebreak': out.push({ key: b.id, blockId: b.id, node: <div className={styles.pageBreakMark} />, breakBefore: true }); break
      case 'badges': out.push({ key: b.id, blockId: b.id, node: <div className={styles.badges} style={{ justifyContent: b.align === 'center' ? 'center' : b.align === 'right' ? 'flex-end' : 'flex-start', height: mm(b.height), gap: mm(2) }}>{(b.items.length ? b.items : brand.badges).map((x, i) => <img key={i} src={x} alt="" />)}</div> }); break
    }
    const first = out[start], last = out[out.length - 1]
    if (first && out.length > start) {
      if (b.startNewPage) first.breakBefore = true
      /* (UAT round 2026-11-01 — row 481) a Space before the studio set — 0 included — is the gap; left unset, the print's own gap between two
         parts, as always (`defaultGapMm`). Before, 0 read as unset and the gap above a part could never close. */
      if (b.spaceBefore !== undefined) first.padTop = mm(b.spaceBefore)
      if (b.keepWithNext && last) last.keepWithNext = true
      if (b.spaceAfter && last) last.padBottom = mm(b.spaceAfter)
      if (b.spaceBefore === undefined && !first.padTop && start > 0) first.padTop = mm(defaultGapMm(b.kind))
    }
  }
  if (vo?.paper?.terms) out.push({ ...plain('vo:terms', vo.paper.termsTitle || 'Terms', vo.paper.terms), padTop: mm(4) })   // (gaps build B, item 14)
  if (vo?.paper?.acceptance) out.push({ ...plain('vo:acceptance', vo.paper.acceptance.title, `${vo.paper.acceptance.text}\n\nName ________   Signature ________   Date ________`), padTop: mm(4) })   // (parity map, MI-065) the acceptance block
  if (vo?.paper?.footer) out.push({ ...plain('vo:footer', null, vo.paper.footer), padTop: mm(3) })
  return { slices: out, tables }
}
