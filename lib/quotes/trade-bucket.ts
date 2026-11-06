/**
 * (RBI1 — Yash's INV-110 · 114 · 116 · 121, built in 2.0 on Vicky's word 2026-11-05; REG-5140…) A trade on a quote, as View by: Trade files it
 * (`bucketTradeOf`: a line's own Trade, else its nearest section's): its lines, its lump sum, the section whose note its band prints, and the
 * words the trade bucket's ⋮ and its dialogs say. Pure, client-safe — the Items table and the server actions read the same rules.
 *
 * Yash says *category*; 2.0 says **trade** (the calm UI build's §2 — Settings › Quotes & pricing › Trades), so the words here do.
 */
import { flattenItems, lineOf, money2, printsWord } from './math'
import { UNLABELLED } from './items-model'
import { bucketTradeOf } from './trade-vendors'

type Row = { id: string; parentId: string | null; kind: string; position: number; category: string | null; name: string; printAs?: string | null; status?: string; optional?: boolean; pricedAfter?: boolean | null; costMinor: number; markupMinor: number; qty: number }

/** Two names for the same trade: the same words in any case and spacing at the ends (Settings' `sameName`). */
export const tradeKeyOf = (s: string | null | undefined) => (s ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
export const sameTrade = (a: string | null | undefined, b: string | null | undefined) => tradeKeyOf(a) === tradeKeyOf(b) && tradeKeyOf(a) !== ''

/** The bucket with no trade — it has no ⋮ (Yash: "Not on the Uncategorized bucket"). */
export const NO_TRADE = UNLABELLED.category

/** The lines filed under `trade` (a line — never a section or a part), in the table's order. */
export function tradeLinesOf<T extends Row>(items: readonly T[], trade: string): T[] {
  const all = items as T[]
  return flattenItems([...all]).filter((l) => l.kind === 'item' && sameTrade(bucketTradeOf(all, l), trade))
}

/* ── B4 · a lump sum for a trade (INV-110) — built from 2.0's own rules: one line printed as A package (its scope, then its amount in a box;
   counted), the trade's other lines printed "Packaged" (out of the total) — so nothing counts twice ─────────────────────────────────────── */

/** The trade's lump sum: its last line printed as A package (one made here, or one the studio marked by hand) — else null. */
export function lumpSumOf<T extends Row>(items: readonly T[], trade: string): T | null {
  return tradeLinesOf(items, trade).filter((l) => l.printAs === 'package' && !lineOf(items as T[], l)).at(-1) ?? null
}
/** The lines a lump sum takes out of the total: the trade's counted lines (priced, On behalf, another package) but the lump sum itself — a line
    that prints a word (FOC, Inclusive, By client …), an optional one or a declined one is out of the total already and keeps its own mark. */
export function lumpTargetsOf<T extends Row>(items: readonly T[], trade: string, lumpId: string | null): T[] {
  return tradeLinesOf(items, trade).filter((l) => l.id !== lumpId && l.status !== 'Declined' && !l.optional && !printsWord(l))
}
/** The trade's lines that carry a price of their own — the dialog's second helper counts them. */
export const pricedOwnOf = <T extends Row>(items: readonly T[], trade: string, lumpId: string | null) => lumpTargetsOf(items, trade, lumpId).filter((l) => l.costMinor + l.markupMinor !== 0)
/** Where a new lump sum goes: right after the trade's last line — a sub-line's line, never under a line — as its sibling; null = the end. */
export function lumpPlaceOf<T extends Row>(items: readonly T[], trade: string): T | null {
  const last = tradeLinesOf(items, trade).at(-1)
  if (!last) return null
  return lineOf(items as T[], last) ?? last
}

export const LUMP_LABEL = 'Lump sum'
export const lumpTitle = (trade: string) => `Lump sum for “${trade}”`
export const lumpHelp = (trade: string) => `Prints as one line at the end of ${trade}. Its items stay listed and print “Packaged”.`
export const lumpPricedHelp = (n: number) => `${n} ${n === 1 ? 'item has its own price — it prints' : 'items have their own price — they print'} “Packaged” and leave${n === 1 ? 's' : ''} the total.`
export const lumpSavedWords = (trade: string, minor: number) => `${trade} is priced as a lump sum — ${money2(minor)}`
export const LUMP_REMOVED = 'Lump sum removed'
/** (invented copy) A lump sum's amount that isn't a number. */
export const LUMP_AMOUNT_RULE = 'Enter an amount, or a sum like =12000/4'

/* ── the trade band's note (INV-115 on the bucket) — the print takes a trade band's note from the quote's first section named after the trade
   (`groupOf` in lib/templates/item-sections.ts), else the trade's own note from Settings; so the bucket's Section note… edits that section's ─ */

/** The section whose note the trade's band prints: the first section named after it (the print's own rule), else null. */
export function noteSectionOf<T extends Row>(items: readonly T[], trade: string): T | null {
  return (items as T[]).find((g) => g.kind === 'group' && sameTrade(g.name, trade)) ?? null
}
/** (invented copy) Why the bucket's Section note… rests: no section is named after the trade, so its band prints the trade's own note. */
export const noteHolderWhy = (trade: string) => `Name a section “${trade}” to give the trade a note on this quote`

/* ── B6 · Add trade, also for the studio (INV-114) ──────────────────────────────────────────────────────────────────────────────────────── */

/** A trade's name: what Settings › Trades takes (40 characters, no control characters). */
export const TRADE_NAME_MAX = 40
export const TRADE_NAME_LONG = `A trade’s name takes up to ${TRADE_NAME_MAX} characters`
export const cleanTradeName = (s: string) => s.trim().replace(/\s+/g, ' ')
/* (Cut 8 2026-11-05 — Yash's condition on rbi1-12, built on Vicky's word) New names stay at 40, Settings' rule. A trade already named longer (a quote
   kept 60, and 1.0's names come across as they were) still opens in Rename and saves — unchanged or shorter — and is never cut short: the
   limit there is the name's own length, and only a longer name is refused, with the count shown. */
/** How long a renamed trade may be: 40, or the name it has now when that is longer. */
export const tradeNameLimit = (current?: string | null) => Math.max(TRADE_NAME_MAX, cleanTradeName(current ?? '').length)
/** (invented copy) A long name's own limit, said under the field when it grows past it. */
export const tradeNameKeep = (n: number) => `A trade’s name takes up to ${TRADE_NAME_MAX} characters — this one can stay at ${n}, but no longer`
/** (invented copy) The count under the field while a name longer than 40 is renamed: "52 of 52 characters". */
export const tradeNameCount = (typed: string, limit: number) => `${cleanTradeName(typed).length} of ${limit} characters`
export const tradeNameProblem = (s: string, /** (Cut 8) the name being renamed — a longer one keeps its own length */ current?: string | null): string | null => {
  const t = cleanTradeName(s)
  if (!t) return null
  if (/[\x00-\x1f]/.test(t)) return TRADE_NAME_LONG
  const limit = tradeNameLimit(current)
  if (t.length > limit) return limit > TRADE_NAME_MAX ? tradeNameKeep(limit) : TRADE_NAME_LONG
  return null
}
/** The entry of `names` that `typed` names (any case), else null — `except` never counts. */
export const tradeIn = (names: readonly string[], typed: string, except?: string | null) => names.find((n) => !sameTrade(n, except) && sameTrade(n, typed)) ?? null
export const alreadyOnQuote = (name: string) => `“${name}” is already on this quote.`
/** (invented copy) From a line's Trade cell: the name it matches is the one the line takes — Save stays live. */
export const lineTakesIt = (name: string) => `“${name}” is already on this quote — the line takes it.`
export const ALSO_STUDIO = 'Also add to the studio’s trades'
export const ALSO_STUDIO_HELP = 'Every quote can pick it'
export const tradeAddedWords = (name: string) => `Trade “${name}” added`
export const ADDED_QUOTE_ONLY = 'Added to this quote only'
export const ADDED_STUDIO_FAILED = 'Added to this quote — couldn’t add it to the studio’s trades'
export const ADD_TO_STUDIO = 'Add to the studio’s trades'
export const nowStudioTrade = (name: string) => `“${name}” is now one of the studio’s trades`

/* ── B7 · Rename a trade on this quote (INV-116) ────────────────────────────────────────────────────────────────────────────────────────── */

export const RENAME_TITLE = 'Rename trade'
export const TRADE_NAME_LABEL = 'Trade name'
export const mergeTradeTitle = (into: string) => `Merge into “${into}”?`
export const mergeTradeMessage = (from: string, into: string, n: number) => `“${from}” and “${into}” become one trade. Their ${n} ${n === 1 ? 'item stays' : 'items stay'} together.`
export const renamedWords = (to: string) => `Renamed to “${to}”`
/** (invented copy) The merge's own snackbar — the confirm's "Merge into “…”?" said back. */
export const mergedWords = (into: string) => `Merged into “${into}”`
/** (invented copy) A studio trade this quote doesn't use: nothing here to rename — Settings renames it for every quote. */
export const renameEmptyWhy = (trade: string) => `${trade} has no items on this quote`
/** (invented copy) A trade priced in two grades on this quote stays as it is — its lines' second prices hang on its name. */
export const gradedRenameRule = (trade: string) => `${trade} is priced in two grades on this quote — change the grades first`

/* ── B10 · Move to a trade or a room (INV-121) ──────────────────────────────────────────────────────────────────────────────────────────── */

export const movedToBucket = (n: number, name: string) => `${n} ${n === 1 ? 'item' : 'items'} moved to “${name}”`

/** The trade `trade` stands for on screen: "No trade" for none. */
export const bucketName = (trade: string | null | undefined) => (trade?.trim() ? trade.trim() : NO_TRADE)
/** The money a dialog shows in its box: "12000" · "12000.5" — no grouping, so a sum or a number edits as typed. */
export const amountText = (minor: number) => { const v = minor / 100; return Number.isInteger(v) ? String(v) : v.toFixed(2) }
