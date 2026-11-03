import 'server-only'
import { eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { quoteItems, settings, type Quote, type QuoteItem } from '@/lib/db/schema'
import { fetchTrades } from '@/lib/settings/queries'
import { isPart, partsOf, partsSum, perUnitOfParts, quoteTotals, parseDiscounts, type QuoteTotals } from './math'
import { DEFAULT_TWO_GRADES, gradeAmountsOf, gradeFixes, gradesOf, hasSecond, inGrade, parseTwoGrades, pickOf, TWO_GRADES_KEY, type GradeNo, type TwoGradesRule } from './grades'

/* (UAT round 2026-11-01, wave C — item 1) Two grades on the server: the studio's rule, the rows kept in step with the graded trades after every
   write, and the quote's two amounts. lib/quotes/grades.ts holds the rules (pure). */

/** Settings › Quotes & pricing › Two grades. */
export async function fetchTwoGrades(): Promise<TwoGradesRule> {
  const [row] = await db.select().from(settings).where(eq(settings.key, TWO_GRADES_KEY)).limit(1)
  if (!row) return DEFAULT_TWO_GRADES
  try { return parseTwoGrades(JSON.parse(row.value)) } catch { return DEFAULT_TWO_GRADES }
}
export async function writeTwoGrades(r: TwoGradesRule): Promise<void> {
  const value = JSON.stringify(parseTwoGrades(r))
  const now = new Date()
  await db.insert(settings).values({ key: TWO_GRADES_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
}

/**
 * After a write to a quote's lines (the Items actions' `sync`, the home's areas' `retotal`, Bring back): every priced row in a graded trade carries
 * a second price — a copy of its first grade's when it has none — and a row that left the graded trades (or a quote that stopped offering two
 * grades) lets its second price go; a line built from parts takes its parts' second-grade sums per unit, as its first grade takes theirs
 * (`settleParts`). Returns the lines as stored after.
 */
export async function settleGrades(q: Pick<Quote, 'gradesJson' | 'kind'>, lines: QuoteItem[]): Promise<QuoteItem[]> {
  const grades = gradesOf(q)
  if (!grades && !lines.some((l) => l.cost2Minor != null || l.markup2Minor != null || l.markup2Pct != null)) return lines
  const trades = grades ? (await fetchTrades()).trades : []
  const fixes = gradeFixes(lines, grades, trades)
  for (const [id, set] of fixes) await db.update(quoteItems).set(set).where(eq(quoteItems.id, id))
  let out = fixes.size ? lines.map((l) => { const f = fixes.get(l.id); return f ? { ...l, ...f } as QuoteItem : l }) : lines
  if (!grades || !out.some(isPart)) return out
  /* a built-up line's second grade is its parts' (their own second prices summed, per unit of its quantity) — never typed */
  const next: QuoteItem[] = []
  for (const l of out) {
    const ps = l.kind === 'item' ? partsOf(out, l.id) : []
    if (!ps.length || !ps.some(hasSecond)) { next.push(l); continue }
    const u = perUnitOfParts(partsSum(inGrade(ps, 2)), l.qty)
    if (l.cost2Minor !== u.costMinor || l.markup2Minor !== u.markupMinor || l.markup2Pct !== null) {
      const set = { cost2Minor: u.costMinor, markup2Minor: u.markupMinor, markup2Pct: null }
      await db.update(quoteItems).set(set).where(eq(quoteItems.id, l.id))
      next.push({ ...l, ...set })
    } else next.push(l)
  }
  out = next
  return out
}

type Pricing = Pick<Quote, 'additionalDiscountMode' | 'additionalDiscountValue' | 'gstEnabled' | 'discountsJson' | 'gstRule'> & Partial<Pick<Quote, 'totalRoundStep' | 'totalRoundMode'>>   // (the pending calls build 2026-11-03 — card p1-c13) the rounded total
/** Each grade's totals (the second only while the quote offers two grades). */
export function gradeTotals(q: Pricing & Pick<Quote, 'gradesJson' | 'kind'>, lines: QuoteItem[]): { 1: QuoteTotals; 2: QuoteTotals | null } {
  const pricing = { additionalDiscountMode: q.additionalDiscountMode, additionalDiscountValue: q.additionalDiscountValue, gstEnabled: q.gstEnabled, discounts: parseDiscounts(q.discountsJson), gstRule: q.gstRule ?? null, totalRoundStep: q.totalRoundStep ?? null, totalRoundMode: q.totalRoundMode ?? null }
  const t1 = quoteTotals(lines, pricing)
  return { 1: t1, 2: gradesOf(q) ? quoteTotals(inGrade(lines, 2), pricing) : null }
}
/** The quote's stored figures (`gradeAmountsOf`, pure). */
export function quoteAmounts(q: Pricing & Pick<Quote, 'gradesJson' | 'gradePick' | 'kind'>, lines: QuoteItem[]): { amountMinor: number; amount2Minor: number | null } {
  return gradeAmountsOf(q, lines, { additionalDiscountMode: q.additionalDiscountMode, additionalDiscountValue: q.additionalDiscountValue, gstEnabled: q.gstEnabled, discounts: parseDiscounts(q.discountsJson), gstRule: q.gstRule ?? null, totalRoundStep: q.totalRoundStep ?? null, totalRoundMode: q.totalRoundMode ?? null })
}

/** A quote's lines as stored, in order — for the readers that price a quote outside the Items actions. */
export async function storedLinesOf(quoteIds: string[]): Promise<QuoteItem[]> {
  if (!quoteIds.length) return []
  return db.select().from(quoteItems).where(inArray(quoteItems.quoteId, quoteIds))
}

/** The grade a total of this quote counts as now: the chosen one, else the first. */
export const countedGrade = (q: Pick<Quote, 'gradesJson' | 'gradePick' | 'kind'>): GradeNo => pickOf(q) ?? 1
