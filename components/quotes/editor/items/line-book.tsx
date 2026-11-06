'use client'

import { createContext, useContext } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ds'
import { Tooltip } from '@/components/om/tooltip'
import type { PriceBookItem, QuoteItem } from '@/lib/db/schema'
import { bookPriceMoved } from '@/lib/quotes/line-source'
import { parseTiers, tierListWords } from '@/lib/quotes/tiers'   // (Cut 8 — Yash's INV-111, REG-5300…)
import { useTiers } from './tier-context'
import { partsOf } from '@/lib/quotes/math'
import { displayDate, displayDayShortMonth } from '@/lib/format'
import { lockRuleOf, useQuoteLock } from './lock-context'
import cards from './item-cards.module.css'
import styles from './line-book.module.css'

/**
 * (RBI2 — Yash's INV-112 · INV-119, built in 2.0 on Vicky's word 2026-11-05; REG-5180…) What the Items table knows about where a line came from,
 * and the line's drawer's Price book block.
 *
 * The context: the names a line's source points at (a template, a Price book section), the Price book items as the editor shows them (the studio's
 * rounding on their price; folded for a member who doesn't see costs), when each one's price last moved, and the block's writes — Unlink, Update
 * this line, Save to / Propose to Price book — which the Items section runs (items-section.tsx), so each has the table's Undo.
 *
 * The block (a linked line): "Price book", then "From the Price book · {item}" with Open in the Price book (Company › Price book with the way back)
 * and Unlink; the item's own SKU, internal note and — a Purchase item — its waste share, read only (they are the book's, REG-1804: waste applies on
 * orders); and, when the item's cost or markup moved after the line took it, "The Price book's price changed on 12 Sep — Update this line". A
 * confirmed or signed quote (card c06) rests Unlink and Update with the lock's words; Open stays a link.
 */
export type LineSource = {
  names: Readonly<Record<string, string>>
  /** The Price book item a line is linked to, while it is in the book (live or the member's personal one) — null when it left. */
  book: (id: string | null) => PriceBookItem | null
  bookName: (id: string) => string | null
  /** When each item's cost or markup last moved (ms) */
  bookPriceAt: Readonly<Record<string, number>>
  /** Whether the viewer changes the Price book — Save, or Propose */
  runsBook: boolean
  /** The address of the item in Company › Price book, with the way back */
  bookHref: (id: string) => string
  onUnlink: (item: QuoteItem) => void
  onTakePrice: (item: QuoteItem) => void
  onSave: (item: QuoteItem) => void
}
const NONE: LineSource = { names: {}, book: () => null, bookName: () => null, bookPriceAt: {}, runsBook: true, bookHref: (id) => `/company/price-book?open=${encodeURIComponent(id)}`, onUnlink: () => {}, onTakePrice: () => {}, onSave: () => {} }
export const LineSourceContext = createContext<LineSource>(NONE)
export const useLineSource = () => useContext(LineSourceContext)

/** "12 Sep" this year, "12 Sep ’25" another — the house's short dates. */
const dayWords = (at: number) => { const d = new Date(at); return d.getFullYear() === new Date().getFullYear() ? displayDayShortMonth(d) : displayDate(d) }

export function BookBlock({ item, all }: { item: QuoteItem; all: QuoteItem[] }) {
  const ctx = useLineSource()
  const tiers = useTiers()
  const lock = useQuoteLock()
  const pb = item.kind === 'group' ? null : ctx.book(item.priceBookItemId)
  if (!pb) return null
  const built = item.kind === 'item' && partsOf(all, item.id).length > 0   // its price is its parts' — the book's never lands on it whole
  const at = ctx.bookPriceAt[pb.id]
  /* (Cut 8 — Yash's INV-111) an item with volume tiers: the price the book gives at this line's quantity (its tier's, on the studio's rounding step) */
  const tierSt = tiers.stateOf(item)
  const moved = !built && (tierSt ? bookPriceMoved(item, { costMinor: tierSt.target.costMinor, markupMinor: tierSt.target.markupMinor }, at) : bookPriceMoved(item, pb, at))
  const tierList = parseTiers(pb.tiersJson)
  const rule = lock ? lockRuleOf(lock) : null
  /* a refused press rests with the rule in the house tooltip — a hover, a focus or a finger's tap says it (REG-656's rule: refused in the row) */
  const rest = (label: string, testId: string, run: () => void) => rule
    ? <Tooltip label={rule}><span className={styles.rest} tabIndex={0} data-testid={`${testId}-rest`}><Button variant="primary" appearance="text" size="sm" isDisabled onPress={() => {}}>{label}</Button></span></Tooltip>
    : <Button variant="primary" appearance="text" size="sm" onPress={run} data-testid={testId}>{label}</Button>
  const facts = [
    pb.sku?.trim() ? { label: 'SKU', value: pb.sku.trim() } : null,
    pb.internalNote?.trim() ? { label: 'Internal note', value: pb.internalNote.trim() } : null,
    pb.kind === 'purchase' && pb.wastePct > 0 ? { label: 'Waste (%)', value: String(pb.wastePct), help: 'Added when the order is made — the quote keeps its quantity' } : null,
    /* (Cut 8 — Yash's INV-112 (b), "the tiers read-only"; INV-111 (b) "Proposed yes, read-only") the item's tiers, under its own price */
    tierList.length ? { label: 'Volume tiers', value: tierListWords(tierList, { priceMinor: pb.costMinor + pb.markupMinor }), help: 'A line from it takes the tier its quantity reaches' } : null,
  ].filter((f): f is { label: string; value: string; help?: string } => !!f)
  return (
    <div className={`${cards.group} ${styles.block}`} data-testid="line-book">
      <span className={cards.groupLabel}>Price book</span>
      <p className={styles.from} data-testid="line-book-from">From the Price book · {pb.name}</p>
      <div className={styles.actions}>
        <Link className={styles.open} href={ctx.bookHref(pb.id)} data-testid="line-book-open">Open in the Price book</Link>
        {rest('Unlink', 'line-book-unlink', () => ctx.onUnlink(item))}
      </div>
      {facts.length ? (
        <dl className={styles.facts} data-testid="line-book-facts">
          {facts.map((f) => (
            <div key={f.label} className={styles.fact}>
              <dt>{f.label}</dt>
              <dd>{f.value}{f.help ? <span className={styles.help}>{f.help}</span> : null}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {moved && at ? (
        <p className={styles.moved} role="note" data-testid="line-book-moved">
          <span>The Price book’s price changed on {dayWords(at)}</span>
          {rest('Update this line', 'line-book-update', () => ctx.onTakePrice(item))}
        </p>
      ) : null}
    </div>
  )
}

/** The drawer foot's start for a line not from the Price book: what the row's ⋮ › Price book › offers first (REG-653) — Save to Price book for an
    Owner or an Admin, Propose to Price book for anyone else (Yash's "Also add to My Items" switch, as 2.0's two words). */
export function BookFootStart({ item }: { item: QuoteItem }) {
  const ctx = useLineSource()
  const lock = useQuoteLock()
  if (item.kind === 'group' || ctx.book(item.priceBookItemId)) return null
  const label = ctx.runsBook ? 'Save to Price book' : 'Propose to Price book'
  if (lock) return <Tooltip label={lockRuleOf(lock)}><span className={styles.rest} tabIndex={0} data-testid="line-book-save-rest"><Button variant="secondary" appearance="text" isDisabled onPress={() => {}}>{label}</Button></span></Tooltip>
  return <Button variant="secondary" appearance="text" onPress={() => ctx.onSave(item)} data-testid="line-book-save">{label}</Button>
}
