/**
 * (RBI2 — Yash's INV-119 · INV-112, built in 2.0 on Vicky's word 2026-11-05; REG-5180…) Where a quote line came from, and whether its Price book
 * item's price moved since the line took it. Pure and client-safe.
 *
 * Where a line came from (`quote_items.source`, migration 0125) — written once by the path that made it, kept by Duplicate, Undo and Revise, never
 * cleared by a hand edit:
 *   upload    Create Quote › Upload a quote read it from the studio's file (`createQuoteFromUpload`)
 *   maison    Draft with Maison AI made it (`createQuoteFromDraft`)
 *   template  a template's starter section (`createQuote`, Apply defaults) — `source_ref` = the template's id
 *   book      the Price book — an item (`price_book_item_id`) or a saved section (`source_ref` = the section's id)
 *   paste     a block pasted from a sheet through Paste lines
 *   null      typed here. A line from before the column that is linked to the Price book reads as `book` (the head it always had).
 * 2.0 reads by rule and never estimates (REG-1807 Q-16), so 1.0's "AI-estimated" / "web-estimated" / "market rate" have no writer here.
 */

export const LINE_SOURCES = ['upload', 'maison', 'template', 'book', 'paste'] as const
export type LineSource = (typeof LINE_SOURCES)[number]
export const isLineSource = (v: unknown): v is LineSource => typeof v === 'string' && (LINE_SOURCES as readonly string[]).includes(v)
/** A stored or sent source, bounded: one of the five, else none. */
export const cleanSource = (v: unknown): LineSource | null => (isLineSource(v) ? v : null)
/** A source's reference id, bounded (a template's or a Price book section's id). */
export const cleanSourceRef = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 && v.length <= 64 ? v : null)

type Sourced = { source?: string | null; sourceRef?: string | null; priceBookItemId?: string | null }
/** The line's source as the screen reads it: its own, else `book` for a line linked to the Price book, else none (typed). */
export function lineSourceOf(i: Sourced): LineSource | null {
  return cleanSource(i.source) ?? (i.priceBookItemId ? 'book' : null)
}

/**
 * The row ⋮'s head line (Yash's "From My Items · Premium vinyl", in 2.0's words): "From the Price book · Premium vinyl" · "Read from your uploaded
 * quote" · "Drafted by Maison AI" · "From the “Full renovation” template" · "Pasted from a sheet". Null for a typed line. `bookName` = the Price book
 * item the line is linked to (null when it left the book); `names` = the templates' and the book sections' names by id.
 */
export function sourceHead(i: Sourced, bookName: string | null, names: Readonly<Record<string, string>> = {}): string | null {
  const s = lineSourceOf(i)
  if (!s) return null
  if (s === 'upload') return 'Read from your uploaded quote'
  if (s === 'maison') return 'Drafted by Maison AI'
  if (s === 'paste') return 'Pasted from a sheet'
  if (s === 'template') { const n = i.sourceRef ? names[i.sourceRef] : undefined; return n ? `From the “${n}” template` : 'From a template' }
  /* book: the item it is linked to while that item is in the book, else the saved section it came in with, else the book alone */
  const named = bookName ?? (i.sourceRef ? names[i.sourceRef] ?? null : null)
  return named ? `From the Price book · ${named}` : 'From the Price book'
}

/** The Source column's short word — plain secondary text, never a chip (the calm build's T-06 keeps chips for states). */
export const SOURCE_WORD: Record<LineSource, string> = { book: 'Price book', upload: 'Uploaded', maison: 'Maison AI', template: 'Template', paste: 'Pasted' }
export const sourceWord = (i: Sourced): string => { const s = lineSourceOf(i); return s ? SOURCE_WORD[s] : '' }

/* ── the Price book's price, moved since the line took it (INV-112's "Price changed in the book on 12 Sep — Update this line") ── */

type BookFigures = { costMinor: number; markupMinor: number; markupFollowsTrade?: boolean | null; /** (Cut 8 — Yash's INV-111) its volume tiers */ tiersJson?: string | null }
type LineFigures = { costMinor: number; markupMinor: number; createdAt: Date | number; bookPricedAt?: Date | number | null; /** (Cut 8) the tier its quantity sits on */ qty?: number }
const ms = (d: Date | number | null | undefined) => (d == null ? null : typeof d === 'number' ? d : d.getTime())
/**
 * Whether the drawer offers Update this line: the item's price moved AFTER the line took it (`bookPricedAt`, else when the line was made — every add
 * from the book stamps it) and the line's figures differ from the item's now. An item that follows its trade's markup gives the line the trade's, so
 * its cost alone is compared. `changedAt` = when the item's cost or markup last moved (its History), else when it was made. The figures may be the
 * ones a member who doesn't see costs is sent (no cost, the price as the markup — lib/quotes/cost-sight.ts) — line and item are folded alike, so
 * the comparison holds on the price.
 */
export function bookPriceMoved(line: LineFigures, book: BookFigures, changedAt: number | null | undefined, round?: Round): boolean {
  const took = ms(line.bookPricedAt) ?? ms(line.createdAt)
  if (changedAt == null || took == null || changedAt <= took) return false
  /* (Cut 8 — Yash's INV-111) a quantity on one of the item's volume tiers reads that tier's figures — its price, and its own cost when it has one */
  const tier = typeof line.qty === 'number' ? tierAt(parseTiers(book.tiersJson), line.qty) : null
  if (tier) { const t = bookPriceAt(book, line.qty!, round ?? ((_c, m) => m)); return line.costMinor !== t.costMinor || line.costMinor + line.markupMinor !== t.costMinor + t.markupMinor }
  if (book.markupFollowsTrade) return line.costMinor !== book.costMinor
  return line.costMinor !== book.costMinor || line.markupMinor !== book.markupMinor
}import { bookPriceAt, parseTiers, tierAt, type Round } from './tiers'   // (Cut 8 — Yash's INV-111) the tier a line's quantity sits on

