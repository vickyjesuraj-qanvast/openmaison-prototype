/**
 * (sub-categories 2026-11-04 — 1.0's "Suggest subcategories", Casantro's ask of 2 Nov; Vicky's answers on the Cut 5 questions page: l1 "A — a
 * rule that proposes only names the studio already uses in that trade, from the bulk bar, with a review dialog", l3 "do whatever 1.0 does")
 *
 * **A trade's sub-categories.** 1.0 kept a list per category (`studio_quote_categories.subcategories`, edited as chips in Accounts › Quote
 * Categories) and a sub-category on each price-book item (`studio_price_book.subcategory`); a name typed new on an item, or accepted new from
 * Suggest, joined its category's list. 2.0 keeps the same: the list per trade in the setting `trade_subcategories` (`{ [tradeKey]: names }`,
 * Settings › Quotes & pricing › Trades), the item's own in `price_book_items.sub_category` (card p1-c8). A trade's known names are its list's,
 * then the ones already on the studio's items in that trade (`knownSubs`).
 *
 * **The rule** (`suggestSubCategories` — the one function a model replaces, `lib/services/registry.ts` › `subcategory-suggester`). For each
 * item with a trade and no sub-category: the sub-category of the item **in the same trade** that reads most like it (the Price book match's
 * words, `matchWords`, the trade's own words left out — every Tiling item says "tile"), when the two share two words or half their words;
 * else the name **on the trade's known list** whose words the item's name says most of. Nothing close: no proposal for that item. It only ever
 * proposes a name the studio already uses in that trade — never invents one (1.0's model may, and its no-key stand-in proposed "General").
 * Not metered, as in 1.0. Pure, client-safe: the server runs it (a model swapped in needs its key there), Settings and the dialogs read the
 * name rules from here.
 */
import { tradeWords } from '@/lib/quotes/line-words'
import { CLOSE_MATCH, matchWords } from '@/lib/company/price-book-match'
import { listedAs, sameName } from '@/lib/settings/trades'
import { tradeKey } from '@/lib/settings/types'

/** A sub-category's name: 1–40 characters (1.0's `MAX_SUBCATEGORY_LENGTH`). */
export const SUB_NAME_MAX = 40
/** How many a trade's list holds (1.0's prompt read the first 60; a list past this is never read whole on a screen). */
export const SUBS_PER_TRADE = 40
export const SUBS_FULL = `A trade holds ${SUBS_PER_TRADE} sub-categories — remove one first`   // (invented copy)
export const SUB_TOO_LONG = `A sub-category’s name takes up to ${SUB_NAME_MAX} characters`   // (invented copy, the trades' own sentence)
/** The share of their words two items must have in common (or two words) for one to take the other's sub-category — the book match's close bar. */
export const SUGGEST_SHARE = CLOSE_MATCH
export const SUGGEST_MIN_WORDS = 2

/** Every trade's list, by the trade's key (`tradeKey` — any case reads as one trade). */
export type TradeSubs = Record<string, string[]>

/** A name as the list keeps it: control characters out, spaces collapsed; '' when nothing is left. */
export const cleanSubName = (raw: unknown): string => (typeof raw === 'string' ? raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim() : '')

/** The setting read back: each trade's names cleaned, one per spelling (any case), none past 40 characters, at most 40 a trade. */
export function parseTradeSubs(v: unknown): TradeSubs {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: TradeSubs = {}
  for (const [k, list] of Object.entries(v as Record<string, unknown>)) {
    const key = tradeKey(String(k))
    if (!key || !Array.isArray(list)) continue
    const names = out[key] ?? []   // two keys of one trade in two cases read as one list
    for (const raw of list) {
      const n = cleanSubName(raw)
      if (n && n.length <= SUB_NAME_MAX && !names.some((x) => sameName(x, n)) && names.length < SUBS_PER_TRADE) names.push(n)
    }
    if (names.length) out[key] = names
  }
  return out
}

/** A trade's list (the setting's), in its order. */
export const subsFor = (subs: TradeSubs, trade: string | null | undefined): string[] => (trade && trade.trim() ? subs[tradeKey(trade)] ?? [] : [])

/** The list's spelling of `typed` (any case), else null. */
export const spellingIn = (names: readonly string[], typed: string): string | null => { const t = cleanSubName(typed); return t ? names.find((n) => sameName(n, t)) ?? null : null }

/**
 * Every name the studio uses in `trade`: its list first (in the list's order), then the sub-categories already on its items in that trade —
 * one spelling each (the list's, else the first item's), the items' A–Z. `exceptId` leaves one item out (the item being filed).
 */
export function knownSubs(trade: string | null | undefined, subs: TradeSubs, items: readonly { id?: string; category: string | null; subCategory: string | null; deletedAt?: unknown }[], exceptId?: string | null): string[] {
  if (!trade || !trade.trim()) return []
  const out = [...subsFor(subs, trade)]
  const extra: string[] = []
  for (const i of items) {
    if (i.deletedAt || (exceptId && i.id === exceptId) || !i.category || !sameName(i.category, trade)) continue
    const n = cleanSubName(i.subCategory)
    if (n && !out.some((x) => sameName(x, n)) && !extra.some((x) => sameName(x, n))) extra.push(n)
  }
  return [...out, ...extra.sort((a, b) => a.localeCompare(b))]
}

/** Why `typed` can't join `list` (else null): too long, already there (naming the entry, the trades' words — `listedAs`), or the list is full.
    An empty name is the caller's (the house "Required"). */
export function subNameProblem(list: readonly string[], typed: string): string | null {
  const n = cleanSubName(typed)
  if (!n) return null
  if (n.length > SUB_NAME_MAX) return SUB_TOO_LONG
  return listedAs(list, n) ?? (list.length >= SUBS_PER_TRADE ? SUBS_FULL : null)
}

/* ── the rule ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** What the rule reads of an item. */
export type SuggestItem = { id: string; name: string; description?: string | null; trade: string | null; subCategory: string | null }
/** In: the items to file (the ticked), the studio's book they are read against (every live item it holds), and each trade's list. */
export type SuggestInput = { items: readonly SuggestItem[]; book: readonly SuggestItem[]; lists: TradeSubs }
/** One proposal per item it could file: the name, and what it read — `items`: it reads like `like` (an item already under it); `list`: its
    name says the list's name. `subCategory` null = nothing close, no proposal. */
export type Proposal = { id: string; subCategory: string | null; basis: 'items' | 'list' | null; like: string | null }
/** Out: a proposal (or none) for each item it read, and the ones it left alone — already filed, or with no trade. */
export type SuggestOutput = { proposals: Proposal[]; skipped: { id: string; why: 'filed' | 'no-trade' }[] }

type Read = { name: Set<string>; all: Set<string> }
const jaccard = (a: Set<string>, b: Set<string>) => { if (!a.size || !b.size) return 0; let n = 0; for (const w of a) if (b.has(w)) n++; return n / (a.size + b.size - n) }
const shared = (a: Set<string>, b: Set<string>) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n }
/** A text's words as the book match reads them, its trade's own words left out ("Tiling" → every tile; "Carpentry Works" → carpentry). */
function wordsOf(text: string, trade: string | null): Set<string> {
  const w = matchWords(text)
  for (const t of tradeWords(trade)) w.delete(t)
  return w
}

/**
 * The rule — see the head of this file. Deterministic: ties go to the closer item, then the one sharing more words, then the list's order
 * (the setting's, then the items' A–Z), then the book's order.
 */
export function suggestSubCategories(input: SuggestInput): SuggestOutput {
  const proposals: Proposal[] = []
  const skipped: SuggestOutput['skipped'] = []
  const reads = new Map<string, Read>()
  const readOf = (i: SuggestItem): Read => {
    let r = reads.get(i.id)
    if (!r) { r = { name: wordsOf(i.name, i.trade), all: wordsOf(`${i.name} ${i.description ?? ''}`, i.trade) }; reads.set(i.id, r) }
    return r
  }
  const bookRows = input.book.map((b) => ({ id: b.id, category: b.trade, subCategory: b.subCategory }))
  for (const item of input.items) {
    if (cleanSubName(item.subCategory)) { skipped.push({ id: item.id, why: 'filed' }); continue }
    if (!item.trade || !item.trade.trim()) { skipped.push({ id: item.id, why: 'no-trade' }); continue }
    const known = knownSubs(item.trade, input.lists, bookRows, item.id)
    const spell = (n: string) => known.find((k) => sameName(k, n)) ?? cleanSubName(n)
    const me = readOf(item)
    /* 1 · the item in its trade that reads most like it, already filed */
    let best: { sub: string; like: string; score: number; common: number } | null = null
    for (const other of input.book) {
      const sub = cleanSubName(other.subCategory)
      if (!sub || other.id === item.id || !other.trade || !sameName(other.trade, item.trade)) continue
      const them = readOf(other)
      const score = Math.max(jaccard(me.name, them.name), jaccard(me.all, them.all))
      const common = shared(me.all, them.all)
      if (score < SUGGEST_SHARE && common < SUGGEST_MIN_WORDS) continue
      if (!best || score > best.score + 1e-9 || (Math.abs(score - best.score) <= 1e-9 && common > best.common)) best = { sub: spell(sub), like: other.name, score, common }
    }
    if (best) { proposals.push({ id: item.id, subCategory: best.sub, basis: 'items', like: best.like }); continue }
    /* 2 · the known name its own name says most of */
    let pick: { sub: string; cover: number; common: number } | null = null
    for (const name of known) {
      const w = wordsOf(name, item.trade)
      if (!w.size) continue
      const common = shared(me.name, w)
      if (!common) continue
      const cover = common / w.size
      if (!pick || cover > pick.cover + 1e-9 || (Math.abs(cover - pick.cover) <= 1e-9 && common > pick.common)) pick = { sub: name, cover, common }
    }
    proposals.push(pick ? { id: item.id, subCategory: pick.sub, basis: 'list', like: null } : { id: item.id, subCategory: null, basis: null, like: null })
  }
  return { proposals, skipped }
}
