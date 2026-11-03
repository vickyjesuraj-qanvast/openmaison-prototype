/**
 * (UAT round 2026-11-01 — item 6b "markup that behaves", rows 349 · 613 · Urban Home's Q-B3; as recommended on the proposal page, his
 * "Go with all your recommendations") A line's markup, the way a designer thinks it. Pure, client-safe.
 *
 *  - **Typed three ways** in the Markup cell: "33%", "×1.33" (also "x1.33", "*1.33") or an amount ("S$95", "95", "=190/2").
 *  - **A % holds.** A line holding a % (`markupPct`) works its amount (`markupMinor`) out from its cost whenever the cost changes — the stored
 *    amount used to stay and the % drifted (the S$ was what was kept).
 *  - **Defaults.** Each trade may carry a default markup (Settings › Quotes & pricing › Trades); a section may set its own for the quote. A
 *    line on the default (`markupFrom: 'default'`) follows its nearest section's own %, else its trade's; a line a designer changed keeps its
 *    own (`'own'`); a Price book item keeps the book's amount (`'book'`) unless the item follows its trade. A line from before (`null`) is an
 *    amount as it was stored — nothing moves on a quote already written.
 *  - **The check** item 7 reads (package R7): `markupOffDefault` — a line whose markup is not its default's.
 *
 * Every amount is integer cents; every product rounds once, at the line.
 */
import { tradeKey } from '@/lib/settings/types'
import { readNumber } from './arith'
import { tradeOfSection } from './items-model'
import { rateE4Of } from './math'

export const MARKUP_FROM = ['default', 'own', 'book'] as const
export type MarkupFrom = (typeof MARKUP_FROM)[number]
export const isMarkupFrom = (s: unknown): s is MarkupFrom => typeof s === 'string' && (MARKUP_FROM as readonly string[]).includes(s)

/** The studio's default markup per trade, keyed by the trade's name in lower case (`tradeKey`) — a % of the cost. */
export type TradeMarkups = Record<string, number>

/** A markup as typed: a share of the cost, or an amount in cents. */
export type TypedMarkup = { pct: number } | { minor: number }

/** The words the Markup cell and its sheet box say (invented copy, item 6b's drawing). */
export const MARKUP_HINT = 'Type 33% · ×1.33 · S$95'
export const MARKUP_HOLDS = 'A % holds when the cost changes'
/** The rule a markup box says when what is typed is not a markup (invented copy). */
export const TRADE_MARKUP_RULE = 'Type a markup like 33% or ×1.33'
export const LINE_MARKUP_RULE = 'Not a markup — type 33%, ×1.33 or S$95'

/** A % kept to two decimals, never under −100 (the price would go below nothing) nor past 10,000. */
export const cleanPct = (p: number) => Math.min(10_000, Math.max(-100, Math.round(p * 100) / 100))

/**
 * "33%" → 33 · "×1.33" / "x1.33" / "*1.33" → 33 · "S$95" / "$95" / "95" / "=190/2" → 9500 cents · "" → null (nothing typed) · anything else →
 * undefined (not a markup). A minus is kept ("-5%" sells under the cost).
 */
export function parseMarkup(raw: string): TypedMarkup | null | undefined {
  const v = raw.trim().replace(/[−–]/g, '-').replace(/\s+/g, '')
  if (!v) return null
  const pct = /^(-?[\d.,]+)%$/.exec(v)
  if (pct) { const n = Number(pct[1]!.replace(/,/g, '')); return Number.isFinite(n) ? { pct: cleanPct(n) } : undefined }
  const times = /^[×xX*](-?[\d.,]+)$/.exec(v)
  if (times) { const n = Number(times[1]!.replace(/,/g, '')); return Number.isFinite(n) && n > 0 ? { pct: cleanPct((n - 1) * 100) } : undefined }
  const amount = v.replace(/^(-?)S?\$/i, '$1')
  if (!/^-?[\d.,]+$/.test(amount) && !amount.startsWith('=')) return undefined
  const n = readNumber(amount)
  return Number.isFinite(n) ? { minor: Math.round(n * 100) } : undefined
}

/** A markup's amount from a % of the cost, rounded once. */
export const markupFromPct = (costMinor: number, pct: number) => Math.round((costMinor * pct) / 100)
/** "33%" · "12.5%" — the house % for a markup (one or two decimals, no trailing zeros, the house minus). */
export const markupPctText = (p: number) => { const a = Math.abs(p); return `${p < 0 ? '−' : ''}${Number.isInteger(a) ? a : Number(a.toFixed(2))}%` }

type Row = { id: string; parentId: string | null; kind: string; category: string | null; name: string; markupPct?: number | null }

/** The trade a line is filed under: its own, else the nearest section's (its Category, or the studio trade its name is). */
export function tradeOfLine<T extends Row>(items: readonly T[], line: T, trades: readonly string[]): string | null {
  if (line.category?.trim()) return line.category.trim()
  const byId = new Map(items.map((i) => [i.id, i]))
  let p = line.parentId
  const seen = new Set<string>()
  while (p && !seen.has(p)) { seen.add(p); const g = byId.get(p); if (!g) break; const t = tradeOfSection(g, trades); if (t) return t; p = g.parentId }
  return null
}

/** Where a line's default markup comes from: its nearest section's own %, else its trade's (Settings › Trades); null when neither has one. */
export type MarkupDefault = { pct: number; from: 'section' | 'trade'; name: string }
export function markupDefaultOf<T extends Row>(items: readonly T[], line: T, tradeMarkups: TradeMarkups, trades: readonly string[] = []): MarkupDefault | null {
  const byId = new Map(items.map((i) => [i.id, i]))
  let p = line.parentId
  const seen = new Set<string>()
  while (p && !seen.has(p)) { seen.add(p); const g = byId.get(p); if (!g) break; if (g.kind === 'group' && typeof g.markupPct === 'number') return { pct: g.markupPct, from: 'section', name: g.name.trim() || 'this section' }; p = g.parentId }
  return tradeDefaultOf(items, line, tradeMarkups, trades)
}
/** The trade's own default for a line (a section's own % aside) — what "Back to the trade's 33%" returns a section to. */
export function tradeDefaultOf<T extends Row>(items: readonly T[], line: T, tradeMarkups: TradeMarkups, trades: readonly string[] = []): MarkupDefault | null {
  const trade = line.kind === 'group' ? tradeOfSection(line, trades) ?? tradeOfLine(items, line, trades) : tradeOfLine(items, line, trades)
  if (!trade) return null
  const pct = tradeMarkups[tradeKey(trade)]
  return typeof pct === 'number' ? { pct, from: 'trade', name: trade } : null
}

/** The % a line's markup is, held or worked out from its amount (null without a cost to be a share of). */
export function linePct(l: { costMinor: number; markupMinor: number; markupPct?: number | null }): number | null {
  if (typeof l.markupPct === 'number') return l.markupPct
  return l.costMinor > 0 ? Math.round((l.markupMinor / l.costMinor) * 10_000) / 100 : null
}

type Line = Row & { costMinor: number; markupMinor: number; markupFrom?: string | null; printAs?: string | null; /** (card v1x-part-cents) a part's rate past the cent */ rateE4?: number | null }
/** (UAT round 2026-11-01 — items 3 · 4) The rows whose markup follows the rules: a line, a sub-line, a part — never a section, and never a line
    built from parts (its cost and markup are its parts' sums). */
export const ruledRow = (items: readonly Row[], l: Row) => (l.kind === 'item' || l.kind === 'part') && !(l.kind === 'item' && items.some((c) => c.parentId === l.id && c.kind === 'part'))

/**
 * (item 7's check — package R7 reads it, `markup changed from the trade's default`) A line whose markup is not its default's: it has a default
 * (its section's own %, else its trade's), it isn't on it (a designer's own markup, or a line from before), and its % differs. A Price book
 * item's own markup is the studio's price, not a change; a line with no cost has no % to differ.
 */
export function markupOffDefault<T extends Line>(items: readonly T[], line: T, tradeMarkups: TradeMarkups, trades: readonly string[] = []): { default: MarkupDefault; pct: number } | null {
  /* (UAT round 2026-11-01 — item 3) a part's markup is a line's; a line built from parts has none of its own to change */
  if (!ruledRow(items, line) || line.markupFrom === 'default' || line.markupFrom === 'book') return null
  const def = markupDefaultOf(items, line, tradeMarkups, trades)
  if (!def) return null
  const pct = linePct(line)
  if (pct === null) return null
  return Math.abs(pct - def.pct) > 0.005 ? { default: def, pct } : null
}
/** Every line of a quote whose markup is off its default — the check's list. */
export function offDefaultLines<T extends Line>(items: readonly T[], tradeMarkups: TradeMarkups, trades: readonly string[] = []): { line: T; default: MarkupDefault; pct: number }[] {
  return items.flatMap((l) => { const o = markupOffDefault(items, l, tradeMarkups, trades); return o ? [{ line: l, ...o }] : [] })
}

/**
 * The line a write leaves, its markup kept by its rule: a line holding a % works its amount out from its (new) cost; a line on the default
 * takes its default's % (a section's own, else its trade's) — or, with none, keeps what it holds. `round` is the studio's rounding step
 * (REG-584), applied to the price. Returns only what changes.
 */
export function settleMarkup<T extends Line & { unit?: string | null }>(items: readonly T[], line: T, tradeMarkups: TradeMarkups, trades: readonly string[], round: (costMinor: number, markupMinor: number, unit?: string | null) => number = (_c, m) => m): { markupPct?: number | null; markupMinor?: number; rateE4?: number | null } {
  if (!ruledRow(items, line)) return {}   // (item 3) a part follows the rule; a built-up line is its parts'
  let pct = typeof line.markupPct === 'number' ? line.markupPct : null
  if (line.markupFrom === 'default') { const def = markupDefaultOf(items, line, tradeMarkups, trades); if (def) pct = def.pct }
  if (pct === null) return pct !== line.markupPct ? { markupPct: null } : {}
  const raw = markupFromPct(line.costMinor, pct)
  const minor = Math.max(-line.costMinor, round(line.costMinor, raw, line.unit))
  const out: { markupPct?: number | null; markupMinor?: number; rateE4?: number | null } = {}
  if (pct !== line.markupPct) out.markupPct = pct
  if (minor !== line.markupMinor) out.markupMinor = minor
  /* (the pending calls build 2026-11-03 — card v1x-part-cents) a part's held % keeps its rate past the cent (S$2.50 × 1.33 = S$3.325), unless the
     studio's rounding step moved its price — the step then is the price */
  if (line.kind === 'part') { const e4 = minor === raw ? rateE4Of(line.costMinor, pct) : null; if (e4 !== (line.rateE4 ?? null)) out.rateE4 = e4 }
  return out
}

/** The stored defaults (settings `trade_markups`), defensively: trade keys in lower case → a % (−100 … 10,000). */
export function parseTradeMarkups(raw: unknown): TradeMarkups {
  const out: TradeMarkups = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) { const key = tradeKey(k); if (key && typeof v === 'number' && Number.isFinite(v)) out[key] = cleanPct(v) }
  return out
}

/**
 * The editor's side of `settleMarkup` (the server keeps the same rule, app/quotes/items-actions.ts): a patch to a line, completed so the screen
 * shows at once what the server will keep — an amount sent alone lets the % go (the line's own amount); a new cost, %, rule, trade or unit
 * re-works a held % into its amount.
 */
export function withMarkupRule<T extends Line & { unit?: string | null }, P extends Partial<Pick<T, 'costMinor' | 'markupMinor' | 'category' | 'unit'>> & { markupPct?: number | null; markupFrom?: string | null }>(
  items: readonly T[], cur: T, patch: P, tradeMarkups: TradeMarkups, trades: readonly string[], round?: (costMinor: number, markupMinor: number, unit?: string | null) => number,
): P {
  if (!ruledRow(items, cur)) return patch   // (item 3)
  /* (card v1x-part-cents) an amount sent alone is an amount — a part's rate past the cent goes with its %, unless the rate came with it */
  if (patch.markupMinor !== undefined && patch.markupPct === undefined && patch.markupMinor !== cur.markupMinor) return { ...patch, markupPct: null, markupFrom: patch.markupFrom ?? 'own', ...(cur.kind === 'part' && !('rateE4' in patch) ? { rateE4: null } : {}) }
  /* (card v1x-part-cents) a part priced past the cent by hand (no %): a new cost keeps its markup to the fraction, as a markup amount is kept */
  if (cur.kind === 'part' && typeof cur.rateE4 === 'number' && typeof cur.markupPct !== 'number' && cur.markupFrom !== 'default' && patch.costMinor !== undefined && patch.markupPct === undefined && !('rateE4' in patch)) {
    const e4 = cur.rateE4 + (patch.costMinor - cur.costMinor) * 100
    return { ...patch, rateE4: e4 % 100 === 0 ? null : e4 }
  }
  const touched = patch.costMinor !== undefined || patch.markupPct !== undefined || patch.markupFrom !== undefined || patch.category !== undefined || patch.unit !== undefined
  if (!touched) return patch
  const next = { ...cur, ...patch } as T
  const all = items.map((i) => (i.id === cur.id ? next : i))
  const ch = settleMarkup(all, next, tradeMarkups, trades, round)
  const out = { ...patch, ...ch } as P
  if (ch.markupMinor === undefined && patch.costMinor !== undefined && next.markupMinor < -next.costMinor) (out as { markupMinor?: number }).markupMinor = -next.costMinor
  /* the % that worked the amount travels with it, so the server never reads the amount as one typed alone */
  if (ch.markupMinor !== undefined && out.markupPct === undefined && typeof next.markupPct === 'number') out.markupPct = next.markupPct
  return out
}
