/**
 * (UAT round 2026-11-01, wave C — item 1: rows 412 · 614 · 615 · 499 · 590 · 513 · 580 and Urban Home's Q-N5; his option B, his answer a and his
 * note "It's not the same [as Optional]. It is the two different grades added to the clients.") **Two grades on one quote.** Pure, client-safe.
 *
 *  - **The studio's rule** (Settings › Quotes & pricing › Two grades): the two names ("E1" · "E0", "Standard" · "Premium"), what they grade
 *    ("board" → "E1 board"), and the trades they apply to. Off by default; Owners and Admins set it.
 *  - **A quote's switch** (*Offer two grades*, the Items card): the quote keeps the rule as it was then (`quotes.grades_json`). Every priced
 *    row in a graded trade carries a second cost and markup (`quote_items.cost2_minor` · `markup2_minor` · `markup2_pct`), a copy of the first
 *    grade's to start; a row with none reads the same in both grades ("Same"). The server keeps that in step with the trades on every write
 *    (`gradeFixes`), so every reader asks only "has it a second price?" — never the trades.
 *  - **Two totals.** The second grade is the same lines with the graded rows' second figures (`inGrade`): every sum the quote has — sections,
 *    built-up lines (their parts per grade), sub-lines, discounts, GST, the payment schedule — is worked by the one maths on each.
 *  - **The pick becomes the quote.** Once the client picks (`quotes.grade_pick`), the quote IS that grade: its amount, signed total, schedule,
 *    contract value and the project's billing read `asQuoted`. Until then the first grade counts (pipeline, reports) and the lists show both.
 *
 * What made 1.0's heavy (QD's notes §1): a second column on every line of every trade, a sell price with no cost of its own, three overlapping
 * "option" ideas, two database flags and a dozen per-quote switches. Here: one studio rule, one switch, a cost per grade, the graded trades only.
 */
import { moduleLabel } from '@/lib/settings/modules'   // (One Settings 2026-11-28) the row's name in the studio's word (Quote rules · Quotation rules)
import { tradeKey } from '@/lib/settings/types'
import { markupFromPct, tradeOfLine } from './markup'
import { quoteTotals, type Line, type QuotePricing } from './math'

export const TWO_GRADES_KEY = 'two_grades'
export type GradeNo = 1 | 2
export const isGradeNo = (v: unknown): v is GradeNo => v === 1 || v === 2

/** The studio's rule, Settings › Quotes & pricing › Two grades. */
export type TwoGradesRule = { on: boolean; names: [string, string]; noun: string; trades: string[] }
/** Off; a studio switching it on starts from two plain names (invented copy) and ticks its own trades — "Carpentry only?" is the studio's to say. */
export const DEFAULT_TWO_GRADES: TwoGradesRule = { on: false, names: ['Standard', 'Premium'], noun: '', trades: [] }
export const GRADE_NAME_MAX = 16
export const GRADE_NOUN_MAX = 20
/** A grade's name as kept: trimmed, at most 16 characters. */
export const cleanGradeName = (v: unknown): string => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, GRADE_NAME_MAX) : '')
export const cleanGradeNoun = (v: unknown): string => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, GRADE_NOUN_MAX) : '')
const cleanTrades = (v: unknown): string[] => {
  if (!Array.isArray(v)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const t of v) { if (typeof t !== 'string') continue; const n = t.trim().slice(0, 60); if (n && !seen.has(tradeKey(n))) { seen.add(tradeKey(n)); out.push(n) } }
  return out.slice(0, 40)
}
export function parseTwoGrades(v: unknown): TwoGradesRule {
  const r = (v ?? {}) as Partial<Record<keyof TwoGradesRule, unknown>>
  const names = Array.isArray(r.names) ? r.names : []
  const a = cleanGradeName(names[0]) || DEFAULT_TWO_GRADES.names[0], b = cleanGradeName(names[1]) || DEFAULT_TWO_GRADES.names[1]
  return { on: r.on === true, names: [a, b], noun: cleanGradeNoun(r.noun), trades: cleanTrades(r.trades) }
}
/** The refusals a rule can meet (invented copy). */
export const GRADE_NAMES_RULE = 'Give the two grades different names'
export const GRADE_TRADES_RULE = 'Tick at least one trade the two grades apply to'
export function twoGradesProblem(r: TwoGradesRule): string | null {
  if (!r.on) return null
  if (r.names[0].toLowerCase() === r.names[1].toLowerCase()) return GRADE_NAMES_RULE
  if (!r.trades.length) return GRADE_TRADES_RULE
  return null
}

/** What a quote offers — the rule as it was when *Offer two grades* was switched on (a later change to the rule never moves a quote). */
export type QuoteGrades = { names: [string, string]; noun: string; trades: string[] }
export function parseQuoteGrades(json: string | null | undefined): QuoteGrades | null {
  if (!json) return null
  try { const r = parseTwoGrades({ ...JSON.parse(json), on: true }); return { names: r.names, noun: r.noun, trades: r.trades } } catch { return null }
}
export const gradesJson = (g: QuoteGrades) => JSON.stringify({ names: g.names, noun: g.noun, trades: g.trades })
export const quoteGradesOf = (rule: TwoGradesRule): QuoteGrades => ({ names: [...rule.names] as [string, string], noun: rule.noun, trades: [...rule.trades] })

/* ── words ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** A grade's short name — "E1" — the grid's and the print's column heads. */
/** (the sales demo 2026-11-30, Q21) "a" or "an" before a grade's name by how it is said: an E0 ("ee"), an A, an H1 ("aitch"), a B2. */
export const aGrade = (name: string) => (/^(?:[aeiou]|[fhlmnrsx](?![a-z]))/i.test(name.trim()) ? 'an' : 'a')
export const gradeName = (g: Pick<QuoteGrades, 'names'>, n: GradeNo) => g.names[n - 1]!
/** A grade as the client reads it — "E1 board", or "E1" when the studio names no noun. */
export const gradeLabel = (g: Pick<QuoteGrades, 'names' | 'noun'>, n: GradeNo) => (g.noun ? `${gradeName(g, n)} ${g.noun}` : gradeName(g, n))
/** "Two grades · E1 / E0" — the Items card's chip (invented copy). */
export const gradesChip = (g: Pick<QuoteGrades, 'names'>) => `Two grades · ${g.names[0]} / ${g.names[1]}`
/** "Graded: Carpentry" (invented copy). */
export const gradedWords = (g: Pick<QuoteGrades, 'trades'>) => `Graded: ${g.trades.join(', ')}`
/** "Choose your board grade" · "Choose your grade" (the drawing's words). */
export const chooseWords = (g: Pick<QuoteGrades, 'noun'>) => (g.noun ? `Choose your ${g.noun} grade` : 'Choose your grade')
/** "Only the carpentry changes between the two. The grade you pick is the one you confirm and are billed on." (the drawing's words) */
export const chooseHelp = (g: Pick<QuoteGrades, 'trades'>) => {
  const t = g.trades.map((x) => x.toLowerCase())
  const list = t.length <= 1 ? t[0] ?? 'graded work' : `${t.slice(0, -1).join(', ')} and ${t[t.length - 1]}`
  return `Only the ${list} changes between the two. The grade you pick is the one you confirm and are billed on.`
}
/** "Vivien chose E0 board" — Activity, the bell and the client's own copy (the drawing's words). */
export const choseWords = (who: string, g: Pick<QuoteGrades, 'names' | 'noun'>, n: GradeNo) => `${who.trim() || 'The client'} chose ${gradeLabel(g, n)}`
/** "Chosen: E0 board" — what the signed copy says once (invented copy). */
export const chosenWords = (g: Pick<QuoteGrades, 'names' | 'noun'>, n: GradeNo) => `Chosen: ${gradeLabel(g, n)}`
/** The rule a client page, a hand-recorded yes and the server say when a grade is required (invented copy). */
export const PICK_RULE = 'Choose one of the two grades first'
/** The words the switch's refusals say (invented copy). */
export const gradesOffRule = (): string => `Two grades are off for the studio — an Owner or an Admin switches them on in Settings › ${moduleLabel('quotes')}`   // (One Settings 2026-11-28) read when refused, in the studio's word
export const GRADES_NONE_RULE = 'This quote has no lines in the graded trades yet'
export const GRADES_PICKED_RULE = 'The client has chosen a grade — revise the quote to offer two grades again'
export const GRADES_VO_RULE = 'A variation order is priced in the grade the client chose'
/** "Same" — a cell of the second grade on a row that reads the same in both (the drawing's word). */
export const SAME = 'Same'

/* ── which rows carry a second price ─────────────────────────────────────────────────────────────────────────────────────────────────── */

type TreeRow = { id: string; parentId: string | null; kind: string; category: string | null; name: string }
type Priced = { costMinor: number; markupMinor: number; markupPct?: number | null }
type Graded = { cost2Minor?: number | null; markup2Minor?: number | null; markup2Pct?: number | null }
const pricedKind = (k: string) => k === 'item' || k === 'part'

/** Whether a row sits in one of the quote's graded trades — its own trade, else the nearest section's (as a markup default reads it). */
export function inGradedTrade<T extends TreeRow>(items: readonly T[], row: T, grades: Pick<QuoteGrades, 'trades'>, trades: readonly string[]): boolean {
  if (!pricedKind(row.kind) || !grades.trades.length) return false
  const keys = new Set(grades.trades.map(tradeKey))
  const t = tradeOfLine(items, row, trades)
  return !!t && keys.has(tradeKey(t))
}
/** Whether a row carries a second price of its own — the one question every reader asks. */
export const hasSecond = (r: { kind: string } & Graded) => pricedKind(r.kind) && typeof r.cost2Minor === 'number'
/** A row's second-grade cost, markup and held % (its first grade's where it has none). */
export function secondOf<T extends Priced & Graded & { kind: string }>(r: T): { costMinor: number; markupMinor: number; markupPct: number | null } {
  if (!hasSecond(r)) return { costMinor: r.costMinor, markupMinor: r.markupMinor, markupPct: r.markupPct ?? null }
  return { costMinor: r.cost2Minor!, markupMinor: r.markup2Minor ?? r.markupMinor, markupPct: r.markup2Pct ?? null }
}
/** The lines as a grade prices them: the first as stored; the second with every graded row's second figures — sections, parts, sub-lines,
    discounts and GST then sum by the one maths. */
export function inGrade<T extends { kind: string } & Priced & Graded>(items: T[], grade: GradeNo): T[] {
  if (grade === 1 || !items.some(hasSecond)) return items
  return items.map((i) => (hasSecond(i) ? { ...i, ...secondOf(i) } : i))
}

/**
 * What the server writes after every change to a quote offering two grades (pure): a priced row in a graded trade with no second price gets a
 * copy of its first grade's ("its first values copy the first grade's"); a row that left the graded trades lets its second price go. A quote
 * not offering two grades lets every second price go. Returns only what changes, by id.
 */
export function gradeFixes<T extends TreeRow & Priced & Graded>(items: readonly T[], grades: QuoteGrades | null, trades: readonly string[]): Map<string, Graded> {
  const out = new Map<string, Graded>()
  for (const r of items) {
    const want = !!grades && inGradedTrade(items, r, grades, trades)
    if (want && !hasSecond(r)) out.set(r.id, { cost2Minor: r.costMinor, markup2Minor: r.markupMinor, markup2Pct: r.markupPct ?? null })
    else if (!want && (r.cost2Minor != null || r.markup2Minor != null || r.markup2Pct != null)) out.set(r.id, { cost2Minor: null, markup2Minor: null, markup2Pct: null })
  }
  return out
}

/**
 * A row's second grade after a write, its markup kept by its rule (pure): a held % works its amount from the (new) cost — the studio's rounding
 * step on the price, as the first grade's (R6's rule, "Markup % … apply to each grade's cost"). A first grade whose held % moved (its trade's or
 * section's default, or a % typed) takes the second grade with it while the second held the same %. Returns only what changes.
 */
export function settleSecond(before: Priced & Graded, after: Priced & Graded & { unit?: string | null }, round: (costMinor: number, markupMinor: number, unit?: string | null) => number = (_c, m) => m): Graded {
  if (typeof after.cost2Minor !== 'number') return {}
  let pct = typeof after.markup2Pct === 'number' ? after.markup2Pct : null
  const firstMoved = typeof before.markupPct === 'number' && typeof after.markupPct === 'number' && before.markupPct !== after.markupPct
  if (firstMoved && pct !== null && Math.abs(pct - before.markupPct!) < 0.005) pct = after.markupPct!
  const out: Graded = {}
  if (pct !== (after.markup2Pct ?? null)) out.markup2Pct = pct
  if (pct !== null) {
    const minor = Math.max(-after.cost2Minor, round(after.cost2Minor, markupFromPct(after.cost2Minor, pct), after.unit))
    if (minor !== after.markup2Minor) out.markup2Minor = minor
  } else if (after.markup2Minor == null) out.markup2Minor = after.markupMinor
  return out
}

/* ── the quote ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

type GradedQuote = { gradesJson?: string | null; gradePick?: number | null; kind?: string | null }
/** The grades a quote offers (a variation order never does — it is priced in the grade its contract's client chose). */
export const gradesOf = (q: GradedQuote): QuoteGrades | null => (q.kind === 'variation' ? null : parseQuoteGrades(q.gradesJson))
/** The grade the client chose; null while they haven't (or the quote offers one price). */
export const pickOf = (q: GradedQuote): GradeNo | null => (gradesOf(q) && isGradeNo(q.gradePick) ? q.gradePick : null)
/** Whether the client still has to choose: the quote offers two grades and none is chosen. */
export const awaitsPick = (q: GradedQuote) => !!gradesOf(q) && !pickOf(q)
/** The lines as the quote counts them: the chosen grade once chosen, else the first — the amount, the schedule, the contract, the project. */
export const asQuoted = <T extends { kind: string } & Priced & Graded>(q: GradedQuote, items: T[]): T[] => (pickOf(q) === 2 ? inGrade(items, 2) : items)

/** "S$68,176" — a list's figure, whole dollars (the house money for a record card). */
const wholeMoney = (minor: number) => `${minor < 0 ? '−' : ''}S$${Math.round(Math.abs(minor) / 100).toLocaleString('en-SG')}`
/**
 * "E1 S$68,176 · E0 S$69,953" — a quote's figure while its client hasn't chosen (lists, the Dashboard, ⌘K, the link cards); null when it has
 * one figure (one price, or chosen — `amount_minor` is then the chosen grade's). `money` = the surface's own money words.
 */
export function bothFigures(q: GradedQuote & { amountMinor: number; amount2Minor?: number | null }, money: (minor: number) => string = wholeMoney): string | null {
  const g = gradesOf(q)
  if (!g || pickOf(q) || typeof q.amount2Minor !== 'number') return null
  return `${gradeName(g, 1)} ${money(q.amountMinor)} · ${gradeName(g, 2)} ${money(q.amount2Minor)}`
}

/** The quote's stored figures, pure (the server's `quoteAmounts` and repair R193 read it): `amount_minor` = the chosen grade's total once chosen,
    else the first's; `amount2_minor` = the second's while the client hasn't chosen, else none. */
export function gradeAmountsOf<T extends Line & Graded>(q: GradedQuote, lines: T[], pricing: QuotePricing): { amountMinor: number; amount2Minor: number | null } {
  const t1 = quoteTotals(lines, pricing).totalMinor
  if (!gradesOf(q)) return { amountMinor: t1, amount2Minor: null }
  const t2 = quoteTotals(inGrade(lines, 2), pricing).totalMinor
  const pick = pickOf(q)
  return pick ? { amountMinor: pick === 2 ? t2 : t1, amount2Minor: null } : { amountMinor: t1, amount2Minor: t2 }
}
