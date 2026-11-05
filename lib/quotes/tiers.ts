/**
 * (Cut 8 — Yash's INV-111 "Tiered price re-resolved when quantity changes", the c2 answer A on the Cut 7 page, built on Vicky's word 2026-11-05:
 * "studio asked for the volume tiers"; reverses his 3 Nov drop and REG-1807's tiers line. REG-5300…) Volume tiers on a Price book item, and what
 * they do to a quote line. Pure, client-safe — the editor works a quantity edit at once with the same rule the server keeps.
 *
 * **On the item.** Up to ten tiers, each "from a quantity up": its unit price, and — for whoever sees costs — its own cost (blank = the item's
 * cost). Below the first tier the item's own price applies, so a tier starts above 1 and each starts above the one before it (no overlaps can be
 * written). 1.0 keeps `{ minQty, maxQty, unitPrice, costPrice }` rows; a 1.0 tier maps to `from = minQty` (its `maxQty` is the next tier's start
 * less one — the port drops it), and 1.0's tier that starts at 1 is the item's own price.
 *
 * **On a line.** A line from the Price book follows its item's tiers: when its quantity moves into a tier (or back under the first), its price
 * becomes that tier's (the cost too, when the tier has one) — Yash's design, made visible: the line wears **Tier price** with "10+ · S$110.00 —
 * from the Price book", and a quantity edit says "Price is now S$110.00 — the 10+ tier from the Price book" with Undo.
 * **A price typed by hand is never overwritten** (Yash's guard): the line keeps it, wears **Own price**, and ⋮ › Price book › **Use the tier
 * price** brings the tiers back. The rule for "follows": linked, priced by its unit (not a word in place of its amount, not built from parts, not
 * a variation order's omission), no price typed since it last took the book's (`price_typed_at`), and its price is one the book gives (its own,
 * or one of its tiers') — so a price the book moved past, or a client's price Match lines kept, is never moved by a quantity (Update this line /
 * Use the tier price brings the book's). A confirmed or signed quote never reprices (its writes are refused).
 *
 * Amounts are integer cents; a quantity is a number to two decimals.
 */
import { money2, printsWord } from './math'
import { markupDefaultOf, markupFromPct, type TradeMarkups } from './markup'

export type PriceTier = { /** the quantity it starts at (more than 1) */ from: number; /** its unit price, cents (more than 0) */ priceMinor: number; /** its own cost, cents; null = the item's */ costMinor: number | null }
export const TIERS_MAX = 10
export const TIER_FROM_MAX = 1_000_000

const round2 = (n: number) => Math.round(n * 100) / 100
const intOf = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null)

/** Tiers as stored or sent, defensively: each `{ from, priceMinor, costMinor }` bounded, sorted by `from`, a repeated `from` kept once, at most ten.
    Anything unreadable is left out — never thrown. */
export function cleanTiers(raw: unknown): PriceTier[] {
  if (!Array.isArray(raw)) return []
  const out: PriceTier[] = []
  for (const x of raw) {
    if (!x || typeof x !== 'object') continue
    const o = x as Record<string, unknown>
    const from = typeof o.from === 'number' && Number.isFinite(o.from) ? round2(o.from) : NaN
    const price = intOf(o.priceMinor)
    const cost = o.costMinor === null || o.costMinor === undefined ? null : intOf(o.costMinor)
    if (!(from > 1 && from <= TIER_FROM_MAX) || price === null || price <= 0 || price > 1e11) continue
    if (cost !== null && (cost < 0 || cost > 1e11)) continue
    if (out.some((t) => t.from === from)) continue
    out.push({ from, priceMinor: price, costMinor: cost })
  }
  return out.sort((a, b) => a.from - b.from).slice(0, TIERS_MAX)
}
export function parseTiers(json: string | null | undefined): PriceTier[] {
  if (!json) return []
  try { return cleanTiers(JSON.parse(json)) } catch { return [] }
}
/** The stored form — the same tiers always write the same string (History compares it); none = null. */
export const tiersJson = (tiers: readonly PriceTier[]): string | null => (tiers.length ? JSON.stringify(tiers.map((t) => ({ from: t.from, priceMinor: t.priceMinor, costMinor: t.costMinor }))) : null)
/** What a member's browser is sent (lib/quotes/cost-sight.ts): a member who doesn't see costs gets each tier's price, never its cost. */
export const tiersSeen = (json: string | null | undefined, costs: boolean): string | null => (costs ? (json ?? null) : tiersJson(parseTiers(json).map((t) => ({ ...t, costMinor: null }))))

/* ── the rules, said ── */
/** (invented copy) The server's sentences — the dialog's own checks say the same per box. */
export const TIER_FROM_RULE = 'A tier starts above 1 — up to the first tier, the item’s unit price applies'
export const TIER_RISING_RULE = 'Each tier starts above the one before it'
export const TIER_PRICE_RULE = 'Each tier has a price above S$0'
export const TIER_COUNT_RULE = `Up to ${TIERS_MAX} tiers on an item`
/** The rule a tier list as sent breaks, else null — the order as sent (the dialog's rows), before anything is sorted. */
export function tiersProblem(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null
  if (!Array.isArray(raw)) return TIER_RISING_RULE
  if (raw.length > TIERS_MAX) return TIER_COUNT_RULE
  let last = 1
  for (const x of raw) {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
    const from = typeof o.from === 'number' && Number.isFinite(o.from) ? round2(o.from) : NaN
    if (!(from > 1) || from > TIER_FROM_MAX) return TIER_FROM_RULE
    if (from <= last) return TIER_RISING_RULE
    const price = intOf(o.priceMinor)
    if (price === null || price <= 0) return TIER_PRICE_RULE
    const cost = o.costMinor === null || o.costMinor === undefined ? null : intOf(o.costMinor)
    if (o.costMinor !== null && o.costMinor !== undefined && (cost === null || cost < 0)) return TIER_PRICE_RULE
    last = from
  }
  return null
}

/** One row of the dialog, as typed. */
export type TierDraft = { from: string; price: string; cost: string }
const numOf = (s: string) => { const n = Number(s.replace(/,/g, '').trim()); return s.trim() !== '' && Number.isFinite(n) ? n : NaN }
/** The dialog's checks, per row, in the house words (lib/forms.ts `MSG.required` for an empty box): a start above 1 and above the row before, a
    price above S$0. (invented copy) */
export function tierDraftErrors(rows: readonly TierDraft[], required: string): { from?: string; price?: string }[] {
  let last = 1
  return rows.map((r) => {
    const e: { from?: string; price?: string } = {}
    const from = numOf(r.from)
    if (r.from.trim() === '') e.from = required
    else if (!(from > 1)) e.from = 'More than 1'
    else if (from > TIER_FROM_MAX) e.from = 'Up to 1,000,000'
    else if (from <= last) e.from = `More than ${qtyWord(last)}`
    if (from > 1 && from <= TIER_FROM_MAX) last = Math.max(last, round2(from))
    const price = numOf(r.price)
    if (r.price.trim() === '') e.price = required
    else if (!(Math.round(price * 100) > 0)) e.price = 'More than S$0'
    return e
  })
}
/** The dialog's rows → the tiers it saves (cents; a blank cost = the item's). Rows with nothing typed are left out. */
export function tiersFromDrafts(rows: readonly TierDraft[]): { from: number; priceMinor: number; costMinor: number | null }[] {
  return rows.filter((r) => r.from.trim() || r.price.trim() || r.cost.trim()).map((r) => ({ from: round2(numOf(r.from)), priceMinor: Math.round(numOf(r.price) * 100), costMinor: r.cost.trim() === '' ? null : Math.max(0, Math.round(numOf(r.cost) * 100)) }))
}
export const draftsOf = (tiers: readonly PriceTier[]): TierDraft[] => tiers.map((t) => ({ from: plainQty(t.from), price: (t.priceMinor / 100).toFixed(2), cost: t.costMinor === null ? '' : (t.costMinor / 100).toFixed(2) }))
/** A quantity as a box holds it — no thousands comma ("1000", "12.5"). */
const plainQty = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, ''))

/* ── which tier a quantity takes ── */
/** The tier a quantity sits on — the last one it reaches — else null (under the first: the item's own price). */
export function tierAt(tiers: readonly PriceTier[], qty: number): PriceTier | null {
  let hit: PriceTier | null = null
  for (const t of tiers) if (qty >= t.from) hit = t
  return hit
}
/** "10" · "12.5" — a tier's quantity as the dialog and the line say it. */
export const qtyWord = (n: number) => (Number.isInteger(n) ? n.toLocaleString('en-SG') : n.toFixed(2).replace(/\.?0+$/, ''))
/** "10+" — the tier's words on a line (the brief's "10+ · S$…"). */
export const tierBracket = (t: Pick<PriceTier, 'from'>) => `${qtyWord(t.from)}+`

/* ── what a line from the item takes ── */
type BookItem = { costMinor: number; markupMinor: number; unit?: string | null; markupFollowsTrade?: boolean | null; tiersJson?: string | null }
/** The studio's rounding step on a price (lib/settings/types.ts `roundToStep`, bound to the studio's step) — every price lands on it. */
export type Round = (costMinor: number, markupMinor: number, unit?: string | null) => number
export type BookPrice = { costMinor: number; markupMinor: number; markupFrom: 'book' | 'default'; tier: PriceTier | null }
/**
 * The figures a line from `item` takes at `qty`: a tier's price (its cost, else the item's; the markup the difference) — or, under the first tier,
 * the item's own price: its markup, or (an item that follows its trade, item 6b) its default's, which `baseMarkup` gives when the caller can work it
 * (the line's section's own %, else its trade's); without it, the item's own amount. Every price on the studio's rounding step.
 */
export function bookPriceAt(item: BookItem, qty: number, round: Round, o: { unit?: string | null; baseMarkup?: number | null } = {}): BookPrice {
  const unit = o.unit ?? item.unit ?? null
  const tier = tierAt(parseTiers(item.tiersJson), qty)
  if (tier) { const cost = tier.costMinor ?? item.costMinor; return { costMinor: cost, markupMinor: Math.max(-cost, round(cost, tier.priceMinor - cost, unit)), markupFrom: 'book', tier } }
  const cost = item.costMinor
  if (item.markupFollowsTrade && typeof o.baseMarkup === 'number') return { costMinor: cost, markupMinor: Math.max(-cost, o.baseMarkup), markupFrom: 'default', tier: null }
  return { costMinor: cost, markupMinor: Math.max(-cost, round(cost, Math.max(-cost, item.markupMinor), unit)), markupFrom: item.markupFollowsTrade ? 'default' : 'book', tier: null }
}
type Rowish = { id: string; parentId: string | null; kind: string; category: string | null; name: string; markupPct?: number | null }
/** The markup an item that follows its trade lands at on this line — its default's (its section's own %, else its trade's), as a pick of it does
    (lib/quotes/markup.ts `settleMarkup`); null when the line has no default to follow (its item's own amount then). */
export function followedMarkup<T extends Rowish & { unit?: string | null }>(all: readonly T[], line: T, itemCostMinor: number, tm: TradeMarkups, trades: readonly string[], round: Round): number | null {
  const def = markupDefaultOf(all, line, tm, trades)
  if (!def) return null
  return Math.max(-itemCostMinor, round(itemCostMinor, markupFromPct(itemCostMinor, def.pct), line.unit))   // settleMarkup's own sum for a line on the default
}

type TierLine = { kind: string; qty: number; costMinor: number; markupMinor: number; priceBookItemId: string | null; printAs?: string | null; omitsId?: string | null; markupFrom?: string | null; priceTypedAt?: Date | number | null; unit?: string | null }
/** A line its item's tiers can price: a line or a sub-line from the Price book, priced by its unit (no word printed in its place), not built from
    parts (its price is its parts'), not a variation order's omission (it credits the signed price), a quantity of 0 or more. */
export const tierable = (l: TierLine, builtUp: boolean, itemUnit?: string | null) => l.kind === 'item' && !!l.priceBookItemId && !builtUp && !printsWord(l) && !l.omitsId && l.qty >= 0 && unitsMatch(l.unit, itemUnit)
/** A tier counts in its item's own unit: a line in another (sqm on a sqft item) isn't priced by the item's tiers. */
export const unitsMatch = (lineUnit: string | null | undefined, itemUnit: string | null | undefined) => !lineUnit || !itemUnit || lineUnit.trim().toLowerCase() === itemUnit.trim().toLowerCase()
/** Whether the line's price is one the item gives — its own (as it lands, or as it was before a rounding step), or a tier's — so nobody typed it
    (Yash's `isBookPrice`). An item that follows its trade: its own cost on the default's markup. */
export function onBookPrice(l: TierLine, item: BookItem, round: Round, o: { unit?: string | null } = {}): boolean {
  const unit = o.unit ?? l.unit ?? item.unit ?? null
  const price = l.costMinor + l.markupMinor
  if (item.markupFollowsTrade ? l.costMinor === item.costMinor && l.markupFrom === 'default' : price === item.costMinor + item.markupMinor || price === item.costMinor + round(item.costMinor, Math.max(-item.costMinor, item.markupMinor), unit)) return true
  return parseTiers(item.tiersJson).some((t) => { const c = t.costMinor ?? item.costMinor; return price === t.priceMinor || price === c + round(c, t.priceMinor - c, unit) })
}
/** Whether a quantity moves the line's price (see the head): tierable, the item has tiers, no price typed since, and its price is the book's. */
export const followsTiers = (l: TierLine, item: BookItem, builtUp: boolean, round: Round, o: { unit?: string | null } = {}) =>
  tierable(l, builtUp, item.unit) && parseTiers(item.tiersJson).length > 0 && !l.priceTypedAt && onBookPrice(l, item, round, o)
/** Whether a write moved the line's price — the keys of a hand edit (a cell, a fill, Set a value, Round prices, a paste into a price). */
export const PRICE_KEYS = ['costMinor', 'markupMinor', 'markupPct', 'markupFrom', 'rateE4'] as const
export const movesPrice = (patch: object) => PRICE_KEYS.some((k) => k in patch)

/**
 * What a line wears: **tier** — on a tier at its price ("Tier price"); **hand** — a price typed by hand ("Own price"), the tiers left alone;
 * **off** — linked but not on the book's price for its quantity (the book moved, a kept client price, an item given tiers after the line took it):
 * nothing worn, ⋮ › Use the tier price offered; null — no tiers, or a line the tiers don't price (or on the item's own price under the first tier).
 * `target` = what Use the tier price would write.
 */
export type TierState = { kind: 'tier' | 'hand' | 'off'; target: BookPrice; tiers: PriceTier[] } | null
export function tierStateOf(l: TierLine, item: BookItem | null, builtUp: boolean, round: Round, o: { unit?: string | null; baseMarkup?: number | null } = {}): TierState {
  if (!item || !tierable(l, builtUp, item.unit)) return null
  const tiers = parseTiers(item.tiersJson)
  if (!tiers.length) return null
  const target = bookPriceAt(item, l.qty, round, { unit: o.unit ?? l.unit, baseMarkup: o.baseMarkup })
  const at = l.costMinor + l.markupMinor === target.costMinor + target.markupMinor
  if (l.priceTypedAt) return { kind: 'hand', target, tiers }
  if (at) return target.tier ? { kind: 'tier', target, tiers } : null
  return { kind: 'off', target, tiers }
}

/* ── words (invented copy, flagged in REG-5300…) ── */
export const TIER_TAG = 'Tier price'
export const HAND_TAG = 'Own price'
/** The Tier price mark's tooltip — the brief's "10+ · S$…". */
export const tierTip = (t: PriceTier, priceMinor: number) => `${tierBracket(t)} · ${money2(priceMinor)} — from the Price book`
export const HAND_TIP = 'Price set by hand — the Price book’s tiers don’t apply. Price book › Use the tier price brings them back'
/** The snackbar after a quantity moved the price — Yash's "Price is now S$110.00 - the 10 to 49 tier from My Items", in 2.0's words. */
export function tierMovedWords(target: BookPrice, tiers: readonly PriceTier[]): string {
  const price = money2(target.costMinor + target.markupMinor)
  return target.tier ? `Price is now ${price} — the ${tierBracket(target.tier)} tier from the Price book` : `Price is back to ${price} — the Price book’s price under ${qtyWord(tiers[0]?.from ?? 1)}`
}
/** The ⋮ row that brings the book's price back, and its help line. */
export const takeTierLabel = (target: BookPrice) => (target.tier ? 'Use the tier price' : 'Use the Price book’s price')
export const takeTierHelp = (target: BookPrice) => (target.tier ? `${tierBracket(target.tier)} · ${money2(target.costMinor + target.markupMinor)}` : `${money2(target.costMinor + target.markupMinor)} — under the first tier`)
/** Its snackbar. */
export const tierTakenWords = (target: BookPrice) => (target.tier ? `The line takes the ${tierBracket(target.tier)} tier price — ${money2(target.costMinor + target.markupMinor)}` : `The line takes the Price book’s price — ${money2(target.costMinor + target.markupMinor)}`)
/** The item's tiers in one line — the drawer's Price book block, History: "Under 10 · S$120.00 · 10+ · S$110.00 · 50+ · S$100.00". */
export function tierListWords(tiers: readonly PriceTier[], base: { priceMinor: number } | null = null, costs = false): string {
  const parts = tiers.map((t) => `${tierBracket(t)} · ${money2(t.priceMinor)}${costs && t.costMinor !== null ? ` (cost ${money2(t.costMinor)})` : ''}`)
  if (base && tiers[0]) parts.unshift(`Under ${qtyWord(tiers[0].from)} · ${money2(base.priceMinor)}`)
  return parts.join(' · ')
}
