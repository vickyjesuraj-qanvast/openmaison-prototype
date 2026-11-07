import type { QuoteItem } from '@/lib/db/schema'
import { isPrintAs } from './items-model'

/**
 * Quote maths (owner 2026-09-11, build plan): Unit Price = Cost + Markup; line Total = Qty × Unit Price × (1 − Discount%),
 * before GST; Subtotal = Σ line totals of the lines the client has not declined; Discount = Σ what the line discounts took;
 * Additional Discount is % of the subtotal or a S$ amount — and (REG-559) any named discounts after it, each % or S$, taken
 * in order from what is left; GST = Σ line gst% on what is left, when the switch is on; Total = Subtotal − discounts + GST;
 * Margin (owners only) = (Total − GST − Σ Qty × Cost) / (Total − GST). Groups sum their children — and their children's
 * children (REG-558: a section inside a section). All money is integer cents; every product is rounded once, at the line.
 * Status (review 2026-09-11): the chip sits on the group row and a child's STATUS cell is empty (spec 03), so a group's
 * answer IS its children's — `countedLines` leaves out every line under a Declined group, and the server keeps the
 * children's own status in step with the group (app/quotes/items-actions.ts).
 * Print as (REG-555): a line that prints a word in place of its amount leaves the totals — except "On behalf", which counts
 * in the subtotal and carries no GST; FOC / Inclusive / Packaged work still costs the studio, so their cost meets the margin.
 */
export type Line = Pick<QuoteItem, 'id' | 'parentId' | 'kind' | 'status' | 'qty' | 'costMinor' | 'markupMinor' | 'discountPct' | 'gstPct'> & {
  /** (REG-492) an optional line prints in its own section and leaves every total */
  optional?: boolean
  /** (REG-555) the word printed in place of the amount; null = the price */
  printAs?: string | null
  /** (REG-558) the line prints without a number */
  noNumber?: boolean
  /** (REG-596) a vendor rebate on the line, per unit — lowers the true cost the owner's margin counts */
  rebateMinor?: number
  /** (S44T — call C1) on a section: its work is priced after the contract — out of the quote's total, its split and its margin */
  pricedAfter?: boolean | null
  /** (UAT round 2026-11-01 — item 3, REG-3910) On a line built from parts: its parts' sums (`rollUp` sets them). Its total is theirs and its
      quantity never multiplies it again (row 419); its cost and markup are those sums per unit, for show. */
  parts?: PartsSum | null
  /** (the pending calls build 2026-11-03 — card p1-c1) 'amount' = `discountMinor` S$ off the whole line; anything else = `discountPct` */
  discountMode?: string | null
  discountMinor?: number | null
  /** (card v1x-part-cents) a part's unit price to four decimals, in ten-thousandths of a dollar — null = its cents */
  rateE4?: number | null
}
/** (item 3, REG-3910) What a built-up line's parts add up to: their cost (Σ Qty × Cost), their total (Σ each part's total — what the line sells
    for, before its own discount), their rebates, and how many there are. */
export type PartsSum = { costMinor: number; totalMinor: number; rebateMinor: number; count: number }
export type NamedDiscount = { id: string; label: string; mode: 'pct' | 'amount'; value: number }
export type QuotePricing = { additionalDiscountMode: string; additionalDiscountValue: number; gstEnabled: boolean; /** (REG-559) the named discounts after the additional one */ discounts?: NamedDiscount[]
  /** (S44O — call C3) how the quote's GST is rounded: the rule stamped on it when it first went to its client (`quotes.gst_rule`); null = a
      quote not yet with its client, which follows today's rule (`GST_RULE_NOW`) */
  gstRule?: string | null
  /** (the pending calls build 2026-11-03 — card p1-c13) the grand total rounded: the step in whole dollars and the way (`quotes.total_round_*`);
      null = not rounded */
  totalRoundStep?: number | null; totalRoundMode?: string | null }

/**
 * (S44O — call C3 · UAT rows 282 · 283, Dyel's GST drifting by cents; as recommended — his UAT ask 2026-10-15) How GST is rounded.
 *   'rate' — today's rule: each rate's GST is the rate × that rate's taxable net (its lines after the discounts), rounded ONCE per rate — as a
 *            studio's own paper takes 9% of the subtotal. On-behalf lines carry none.
 *   'line' — the rule before: each line's GST rounded on its own and the pieces added. A quote that went to its client under it keeps it, so
 *            its figures never move (repair R163 stamped those; the first send stamps every other — lib/quotes/gst-rule-server.ts).
 * Net + GST = Total, always.
 */
export const GST_RULES = ['rate', 'line'] as const
export type GstRule = (typeof GST_RULES)[number]
export const GST_RULE_NOW: GstRule = 'rate'
export const gstRuleOf = (stamp: string | null | undefined): GstRule => (stamp === 'line' ? 'line' : stamp === 'rate' ? 'rate' : GST_RULE_NOW)

/** (REG-559) The stored named discounts, defensively. */
export function parseDiscounts(json: string | null | undefined): NamedDiscount[] {
  if (!json) return []
  try {
    const raw = JSON.parse(json)
    if (!Array.isArray(raw)) return []
    return raw.slice(0, 10).flatMap((d: Partial<NamedDiscount> | null) => (d && typeof d.id === 'string' ? [{ id: d.id, label: typeof d.label === 'string' ? d.label.slice(0, 60) : '', mode: d.mode === 'amount' ? 'amount' as const : 'pct' as const, value: typeof d.value === 'number' && Number.isFinite(d.value) && d.value >= 0 ? d.value : 0 }] : []))
  } catch { return [] }
}

export const unitPriceMinor = (l: Pick<Line, 'costMinor' | 'markupMinor'>) => l.costMinor + l.markupMinor
/* ── (the pending calls build 2026-11-03 — card v1x-part-cents; 1.0 d08175e87, Urban Home's row 420 / 507) A part may price between cents:
   S$2.50 × 1.33 = S$3.325 a sq ft. Its unit price is kept to four decimals (`rate_e4`, ten-thousandths of a dollar), its amount worked from it,
   and its line adds its parts' exact amounts and rounds once — so the line matches the studio's sheet. Every total stays in cents. ── */
type Rated = { rateE4?: number | null }
/** A row's unit price in cents, unrounded — a part's four-decimal rate when it has one. */
export const unitPriceExact = (l: Pick<Line, 'costMinor' | 'markupMinor'> & Rated) => (typeof l.rateE4 === 'number' && Number.isFinite(l.rateE4) ? l.rateE4 / 100 : unitPriceMinor(l))
/** A row's unit price in ten-thousandths of a dollar (S$3.325 = 33250). */
export const unitPriceE4 = (l: Pick<Line, 'costMinor' | 'markupMinor'> & Rated) => Math.round(unitPriceExact(l) * 100)
/** Whether a row prices between cents (a part's rate past the cent). */
export const pricedPastCents = (l: Rated) => typeof l.rateE4 === 'number' && Number.isFinite(l.rateE4) && l.rateE4 % 100 !== 0
/** A held markup's exact rate in ten-thousandths of a dollar: cost × (1 + %), or null when it lands on a whole cent. */
export function rateE4Of(costMinor: number, pctHeld: number): number | null {
  const e4 = Math.round(costMinor * 100 * (1 + pctHeld / 100))
  return e4 % 100 === 0 ? null : e4
}
/** "S$3.325" — up to four decimals, never fewer than two (a money figure past the cent: a part's rate, its markup). */
export function money4(e4: number): string {
  const v = e4 / 10000
  const s = new Intl.NumberFormat('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(Math.abs(v))
  return `${v < 0 ? '−' : ''}S$${s}`
}
export const markupPct = (l: Pick<Line, 'costMinor' | 'markupMinor'> & Rated) => (l.costMinor > 0 ? ((unitPriceExact(l) - l.costMinor) / l.costMinor) * 100 : 0)
type Rolled = { parts?: PartsSum | null }
/* ── (the pending calls build 2026-11-03 — card p1-c1, PLG's flat discount) A line's discount is a % (today's) or S$ off the whole line. ── */
type Discounted = { discountPct: number; discountMode?: string | null; discountMinor?: number | null }
/** Whether the line's discount is an amount in S$. */
export const discountsAmount = (l: Pick<Line, 'discountMode'>) => l.discountMode === 'amount'
/** The gross (before the line's discount, unrounded) less the line's discount: a % scales it; an amount comes off its size, never past nothing —
    a variation order's omission (a minus gross) keeps its sign, as a % keeps it. */
function afterDiscount(gross: number, l: Discounted): number {
  if (l.discountMode === 'amount') { const off = Math.max(0, Number.isFinite(l.discountMinor ?? 0) ? l.discountMinor ?? 0 : 0); return Math.sign(gross) * Math.max(0, Math.abs(gross) - off) }
  return gross * (1 - clampPct(l.discountPct) / 100)
}
/** Whether the line carries a discount at all (a % above nothing, or an amount). */
export const hasLineDiscount = (l: Discounted) => (l.discountMode === 'amount' ? (l.discountMinor ?? 0) > 0 : clampPct(l.discountPct) > 0)
/** (item 3) A built-up line's sign: a variation order's omission (a minus quantity) credits the whole product; any other quantity — blank, 0,
    1 or 8 — leaves its parts' total as it is (row 419: "the line's quantity never multiplies it again"). */
const partsSign = (qty: number) => (qty < 0 ? -1 : 1)
/** Qty × Unit Price, before the line's discount, unrounded — (item 3) a built-up line's parts' total; (card v1x-part-cents) a part's rate past the cent. */
const lineGrossExact = (l: Pick<Line, 'qty' | 'costMinor' | 'markupMinor'> & Rolled & Rated) => (l.parts ? partsSign(l.qty) * l.parts.totalMinor : l.qty * unitPriceExact(l))
/** Qty × Unit Price, before the line's discount — (item 3) a built-up line's parts' total. */
export const lineGrossMinor = (l: Pick<Line, 'qty' | 'costMinor' | 'markupMinor'> & Rolled & Rated) => Math.round(lineGrossExact(l))
/** The line's amount after its own discount, unrounded — what a built-up line adds up from its parts before it rounds once (card v1x-part-cents). */
export const lineExactMinor = (l: Pick<Line, 'qty' | 'costMinor' | 'markupMinor' | 'discountPct'> & Rolled & Rated & Discounted) => afterDiscount(lineGrossExact(l), l)
/** Qty × Unit Price × (1 − Discount%) — or less its S$ discount (card p1-c1) — rounded to the cent. (item 3, row 419) A built-up line: its parts'
    total, less its own discount. */
export const lineTotalMinor = (l: Pick<Line, 'qty' | 'costMinor' | 'markupMinor' | 'discountPct'> & Rolled & Rated & Discounted) => Math.round(lineExactMinor(l))
export const lineDiscountMinor = (l: Pick<Line, 'qty' | 'costMinor' | 'markupMinor' | 'discountPct'> & Rolled & Rated & Discounted) =>
  lineGrossMinor(l) - lineTotalMinor(l)
export const lineCostMinor = (l: Pick<Line, 'qty' | 'costMinor'> & Rolled) => (l.parts ? partsSign(l.qty) * l.parts.costMinor : Math.round(l.qty * l.costMinor))
/** Qty × Markup — (item 3) a built-up line's: its parts' total less their cost; (card v1x-part-cents) a part past the cent: its amount less its cost. */
export const lineMarkupMinor = (l: Pick<Line, 'qty' | 'markupMinor'> & Rolled & Rated & { costMinor?: number }) =>
  (l.parts ? partsSign(l.qty) * (l.parts.totalMinor - l.parts.costMinor) : typeof l.rateE4 === 'number' && typeof l.costMinor === 'number' ? Math.round(l.qty * (l.rateE4 / 100)) - Math.round(l.qty * l.costMinor) : Math.round(l.qty * l.markupMinor))
const clampPct = (p: number) => Math.min(100, Math.max(0, Number.isFinite(p) ? p : 0))

/* ── (UAT round 2026-11-01 — items 3 · 4, rows 510 · 643 · 419 · 600 · 565 · 511 · 281, Urban Home's Q-N3 · Q-N4; REG-3910…) A line that holds
   lines, one level deep — "one structure, two uses" (the proposal's recommendation, built as he picked it):
     · a PART (`kind: 'part'`, under a line): a product's build-up. The line's cost, markup and total are its parts' sums; the parts never print,
       never count on their own and never reach a client page;
     · a SUB-LINE (`kind: 'item'` whose parent is a line): a priced line that prints unnumbered under the line's name and counts in its section
       and the quote's total — never in its parent's own amount.
   Both fold, move, copy and go with their line. ── */
export const PART = 'part'
export const isPart = (l: { kind: string }) => l.kind === PART
/** The words a refusal says when a part or a sub-line is asked to leave its line (invented copy). */
export const UNDER_LINE_RULE = 'Parts and the lines under a line stay with their line'
/** One level: a line under a line holds no lines of its own (invented copy). */
export const ONE_LEVEL_RULE = 'A line under a line can’t hold lines of its own'
type TreeRow = { id: string; parentId: string | null; kind: string }
/** The row a line hangs under when that row is a line — a part's or a sub-line's line; null for anything in a section or at the top. */
export function lineOf<T extends TreeRow>(items: readonly T[], row: T): T | null {
  if (!row.parentId) return null
  const p = items.find((i) => i.id === row.parentId)
  return p && p.kind === 'item' ? p : null
}
/** A sub-line: a line whose parent is a line (item 4). */
export const isSubLine = <T extends TreeRow>(items: readonly T[], row: T) => row.kind === 'item' && !!lineOf(items, row)
/** A part or a sub-line — a row that hangs under a line. */
export const isUnderLine = <T extends TreeRow>(items: readonly T[], row: T) => !!lineOf(items, row)
/** A line's parts, in order. */
export const partsOf = <T extends TreeRow & { position?: number }>(items: readonly T[], lineId: string): T[] => items.filter((i) => i.parentId === lineId && i.kind === PART).sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
/** A line's sub-lines, in order. */
export const subLinesOf = <T extends TreeRow & { position?: number }>(items: readonly T[], lineId: string): T[] => items.filter((i) => i.parentId === lineId && i.kind === 'item').sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
/** What a list of parts adds up to (their own discounts and rebates taken). */
/** (card v1x-part-cents — 1.0's "component roll-up keeps full component precision") The parts' exact amounts added, rounded once. */
export function partsSum(parts: readonly (Pick<Line, 'qty' | 'costMinor' | 'markupMinor' | 'discountPct' | 'rebateMinor'> & Rated & Discounted)[]): PartsSum {
  let costMinor = 0, exact = 0, rebateMinor = 0
  for (const p of parts) { costMinor += lineCostMinor(p); exact += lineExactMinor(p); rebateMinor += Math.round(p.qty * (p.rebateMinor ?? 0)) }
  return { costMinor, totalMinor: Math.round(exact), rebateMinor, count: parts.length }
}
/** (item 3) The per-unit figures a built-up line shows — its parts' sums ÷ its quantity, rounded to the cent only for show (a blank or zero
    quantity reads as one, 1.0's `buildUpDivisor`). Its total never comes from these: `lineTotalMinor` reads the sums. */
export function perUnitOfParts(sum: PartsSum, qty: number): { costMinor: number; markupMinor: number; rebateMinor: number } {
  const div = Number.isFinite(qty) && qty !== 0 ? Math.abs(qty) : 1
  const costMinor = Math.round(sum.costMinor / div)
  return { costMinor, markupMinor: Math.round(sum.totalMinor / div) - costMinor, rebateMinor: Math.round(sum.rebateMinor / div) }
}
/**
 * (item 3) Every built-up line as its parts make it: `parts` = their sums, and its cost, markup and rebate per unit for show. Parts stay in the
 * list (they count nowhere: `counts` takes lines only). A line whose parts aren't in the list keeps what it carries — the stored figures, which
 * the server keeps equal to its parts' (`settleParts`), or the sums an earlier roll set. Pure; the same list back when there's nothing to roll.
 */
export function rollUp<T extends TreeRow & Pick<Line, 'qty' | 'costMinor' | 'markupMinor' | 'discountPct' | 'rebateMinor' | 'optional'> & { position?: number } & Rolled & Rated & Discounted>(items: T[]): T[] {
  const byLine = new Map<string, T[]>()
  for (const i of items) if (i.kind === PART && i.parentId) { const l = byLine.get(i.parentId); if (l) l.push(i); else byLine.set(i.parentId, [i]) }
  /* (item 4) a sub-line of an optional line is optional with it — out of every sum, as its line is */
  const optional = new Set(items.filter((i) => i.kind === 'item' && i.optional).map((i) => i.id))
  const optUnder = (i: T) => i.kind === 'item' && !i.optional && !!i.parentId && optional.has(i.parentId)
  if (!byLine.size && !items.some(optUnder)) return items
  return items.map((i) => {
    if (optUnder(i)) return { ...i, optional: true }
    const ps = i.kind === 'item' ? byLine.get(i.id) : undefined
    if (!ps?.length) return i
    const sum = partsSum(ps)
    return { ...i, parts: sum, ...perUnitOfParts(sum, i.qty) }
  })
}
/** (item 3) The lines a client may receive: every part left out — the built-up lines keep their sums. */
export const withoutParts = <T extends { kind: string }>(items: T[]): T[] => (items.some(isPart) ? items.filter((i) => !isPart(i)) : items)
/**
 * (items 3 · 4) The rows' shape made legal, pure: a part sits under a line that is no line's child; a sub-line likewise; a section never hangs
 * under a line. A row that breaks it — its line gone, or a line under a line under a line — steps up: a part becomes a line where its line
 * stood, a deeper row joins its line's parent. Returns only what changes (by id) — the server writes them; the repair rule R191 does the same.
 */
export function treeFixes<T extends TreeRow>(items: readonly T[]): Map<string, { parentId: string | null; kind?: string }> {
  const byId = new Map(items.map((i) => [i.id, i]))
  const out = new Map<string, { parentId: string | null; kind?: string }>()
  /** a line that itself hangs under a line (a sub-line) — it may hold nothing */
  const subLine = (x: T) => x.kind === 'item' && !!x.parentId && byId.get(x.parentId)?.kind === 'item'
  for (const r of items) {
    const p = r.parentId ? byId.get(r.parentId) : undefined
    if (r.kind === PART) {
      if (!p) out.set(r.id, { parentId: null, kind: 'item' })   // its line is gone: a line, at the top
      else if (p.kind === 'group') out.set(r.id, { parentId: p.id, kind: 'item' })   // in a section: a line there
      else if (p.kind === PART) out.set(r.id, { parentId: p.parentId })   // a part of a part: a part of that line
      else if (subLine(p)) out.set(r.id, { parentId: p.parentId, kind: 'item' })   // a part of a sub-line: a sub-line beside it
      continue
    }
    if (!p || p.kind === 'group') continue
    if (r.kind === 'group') out.set(r.id, { parentId: p.kind === PART ? byId.get(p.parentId ?? '')?.parentId ?? null : p.parentId ?? null })   // a section under a line: beside the line
    else if (p.kind === PART || subLine(p)) out.set(r.id, { parentId: p.parentId })   // a line under a part or a sub-line: a sub-line of that line
  }
  return out
}
/** (REG-555) A line whose word replaces its amount — every Print as but "On behalf". */
export const printsWord = (l: Pick<Line, 'printAs'>) => isPrintAs(l.printAs) && l.printAs !== 'behalf' && l.printAs !== 'package'   // (UAT row 521, wave A) a package prints its amount
/** (REG-555) Work the studio still pays for though the client reads a word: FOC · Inclusive · Packaged. */
export const bearsCost = (l: Pick<Line, 'kind' | 'status' | 'optional' | 'printAs'>) => l.kind === 'item' && l.status !== 'Declined' && !l.optional && (l.printAs === 'foc' || l.printAs === 'inclusive' || l.printAs === 'packaged')
/** A Declined line stays on the table but leaves every total; so does an optional line and a line that prints a word. */
export const counts = (l: Pick<Line, 'kind' | 'status' | 'optional' | 'printAs'>) => l.kind === 'item' && l.status !== 'Declined' && !l.optional && !printsWord(l)

/**
 * (REG-623, parity Q-13) A line that sells below what it costs: its total after the line discount, before GST, is under Qty × Cost.
 * 1.0's cost-exceeds-price warning (B-48): a line whose price is a word (FOC, Inclusive, By client …) is deliberate and never
 * flagged, nor is a line with nothing to sell yet (a zero total — an unpriced row or a 100 % discount), nor one the client declined.
 */
export const belowCost = (l: Pick<Line, 'kind' | 'status' | 'printAs' | 'qty' | 'costMinor' | 'markupMinor' | 'discountPct'>) => {
  if (l.kind !== 'item' || l.status === 'Declined' || printsWord(l)) return false
  const total = lineTotalMinor(l)
  return total > 0 && lineCostMinor(l) > total
}

/** Every id under a set of groups, however deep (REG-558). */
export function descendantIds<T extends Pick<Line, 'id' | 'parentId'>>(items: T[], roots: Iterable<string>): Set<string> {
  const out = new Set<string>(roots)
  let grew = true
  while (grew) { grew = false; for (const i of items) if (i.parentId && out.has(i.parentId) && !out.has(i.id)) { out.add(i.id); grew = true } }
  return out
}
/** A line's ancestors, nearest first. */
export function ancestorIds<T extends Pick<Line, 'id' | 'parentId'>>(items: T[], id: string): string[] {
  const byId = new Map(items.map((i) => [i.id, i]))
  const out: string[] = []
  let cur = byId.get(id)?.parentId ?? null
  while (cur && !out.includes(cur)) { out.push(cur); cur = byId.get(cur)?.parentId ?? null }
  return out
}
/** How deep a row sits: 0 at the top, 1 in a section, 2 in a sub-section. */
export const depthOf = <T extends Pick<Line, 'id' | 'parentId'>>(items: T[], id: string) => ancestorIds(items, id).length

/* ── (S44I — the team's sections prototype, B1; his ask 2026-10-15) the rules a ticked set of rows follows, pure — the bulk bar, the drag and
   the server (app/quotes/items-actions.ts) read the same ones ── */
/** The refusal when the ticked lines all sit in one sub-section (the server says the same, word for word). */
export const GROUP_DEPTH_RULE = 'Sections go two levels deep — these lines are in a sub-section already'
/** The ticked rows without those a ticked section carries with it — moving the section moves them. */
export function carried<T extends Pick<Line, 'id' | 'parentId'>>(items: T[], ids: Iterable<string>): string[] {
  const want = new Set(ids)
  return items.filter((i) => want.has(i.id) && !ancestorIds(items, i.id).some((a) => want.has(a))).map((i) => i.id)
}
/** What *Group into…* makes of the ticked lines: a section at the top, a sub-section in the one section they share, or the rule that refuses
    (they share a sub-section already — sections go two levels deep). Lines from several places make a section at the top. */
export function groupLevel<T extends Pick<Line, 'id' | 'parentId' | 'kind'>>(items: T[], ids: Iterable<string>): 'section' | 'sub-section' | { refused: string } {
  const want = new Set(ids)
  if (items.some((i) => want.has(i.id) && isUnderLine(items, i))) return { refused: UNDER_LINE_RULE }   // (items 3 · 4) a part or a sub-line stays with its line
  const lines = items.filter((i) => want.has(i.id) && i.kind === 'item')
  const parents = new Set(lines.map((l) => l.parentId ?? null))
  if (parents.size !== 1) return 'section'
  const only = [...parents][0] ?? null
  if (!only) return 'section'
  const host = items.find((i) => i.id === only)
  return host?.parentId ? { refused: GROUP_DEPTH_RULE } : 'sub-section'
}
/** The sections the ticked rows may join, in the table's order: never one of them or inside one of them; a section joins only a top section,
    and only while it holds no sub-sections (REG-558's two levels); a section every ticked row already sits in is left out. */
export function moveTargets<T extends Pick<Line, 'id' | 'parentId' | 'kind'> & { position: number; pricedAfter?: boolean | null }>(items: T[], ids: Iterable<string>): T[] {
  const rows = carried(items, ids).map((id) => items.find((i) => i.id === id)!).filter(Boolean)
  if (!rows.length || rows.some((r) => isUnderLine(items, r))) return []   // (items 3 · 4) a part or a sub-line moves only with its line
  const blocks = descendantIds(items, rows.filter((r) => r.kind === 'group').map((r) => r.id))
  const sectionMoves = rows.some((r) => r.kind === 'group')
  const withSubs = rows.some((r) => r.kind === 'group' && (items.some((x) => x.parentId === r.id && x.kind === 'group') || !!r.pricedAfter))   // (S44T, C1) a priced-after section stays at the top too
  return flattenItems(items).filter((g) => g.kind === 'group' && !blocks.has(g.id)
    && !(sectionMoves && (g.parentId || withSubs))
    && !rows.every((r) => (r.parentId ?? null) === g.id))
}

/** (REG-596) A vendor rebate lowers the line's true cost — a rebate per unit, never past the line's cost. The owner's figures count it. */
/** (fix-D, D-07) Sign-aware: an omission (a minus quantity on a variation order) credits its cost as well as its price, its rebate with it. */
export const trueCostMinor = (l: Pick<Line, 'qty' | 'costMinor' | 'rebateMinor'> & Rolled) => {
  const cost = lineCostMinor(l)
  const rebate = l.parts ? partsSign(l.qty) * l.parts.rebateMinor : Math.round(l.qty * (l.rebateMinor ?? 0))   // (item 3) a built-up line: its parts' rebates
  return cost - Math.sign(cost) * Math.min(Math.abs(cost), Math.abs(rebate))
}

/** (S44T — call C1, UAT rows 277 · 278 · 280 · 281 · 317 · 318) Every row under a section priced after the contract (the sections included):
    estimates the quote prints after its own items — never in its total, its payment split or its margin. */
export function afterContractIds<T extends Pick<Line, 'id' | 'parentId' | 'kind' | 'pricedAfter'>>(items: T[]): Set<string> {
  return descendantIds(items, items.filter((i) => i.kind === 'group' && i.pricedAfter).map((i) => i.id))
}
/**
 * (S44I — M17, UAT row 323 · 274; as recommended, his UAT ask 2026-10-15) A section may print a word in place of its amount — FOC, Inclusive,
 * KIV, By client, Packaged or the studio's own word — set from its row's ⋮ › Print as. Each of its lines without a word of its own then counts
 * as if it carried the section's: out of the totals, and its cost still the studio's for FOC · Inclusive · Packaged (REG-555's rules). A
 * section summing ITSELF (`stopAt`) keeps its own lines — the grid strikes that figure under the word, as a line's own word does.
 */
export function withSectionWords<T extends Pick<Line, 'id' | 'parentId' | 'kind' | 'printAs'> & { printAsText?: string | null }>(items: T[], stopAt?: string): T[] {
  const skip = new Set<string>(stopAt ? [stopAt, ...ancestorIds(items, stopAt)] : [])
  const words = new Map(items.filter((g) => g.kind === 'group' && printsWord(g) && !skip.has(g.id)).map((g) => [g.id, g]))
  if (!words.size) return items
  const byId = new Map(items.map((i) => [i.id, i]))
  return items.map((i) => {
    if (i.kind !== 'item' || (isPrintAs(i.printAs) && i.printAs !== 'package')) return i   // (UAT row 521, wave A) a package in a section that prints a word takes the word
    let p = i.parentId
    const seen = new Set<string>()
    while (p && !seen.has(p)) { const g = words.get(p); if (g) return { ...i, printAs: g.printAs, printAsText: g.printAsText ?? null }; seen.add(p); p = byId.get(p)?.parentId ?? null }
    return i
  })
}
/** (S44I — M17) The section whose word a line prints under (the nearest one), when the line has none of its own. */
export function sectionWordOf<T extends Pick<Line, 'id' | 'parentId' | 'kind' | 'printAs'>>(items: T[], line: T): T | null {
  if (line.kind !== 'item' || (isPrintAs(line.printAs) && line.printAs !== 'package')) return null   // (UAT row 521, wave A)
  const byId = new Map(items.map((i) => [i.id, i]))
  let p = line.parentId
  const seen = new Set<string>()
  while (p && !seen.has(p)) { const g = byId.get(p); if (g && printsWord(g)) return g; seen.add(p); p = g?.parentId ?? null }
  return null
}
/** The lines that price: items the client has not declined, outside any group the client declined — and (S44T, C1) outside the sections
    priced after the contract. */
export function countedLines<T extends Line>(items: T[]): T[] {
  items = withSectionWords(rollUp(items))   // (S44I — M17) a line in a section that prints a word counts as that word does · (item 3) a built-up line counts its parts' total
  const declined = descendantIds(items, items.filter((i) => i.kind === 'group' && (i.status === 'Declined' || i.pricedAfter)).map((i) => i.id))
  return items.filter((i) => counts(i) && !declined.has(i.id))
}

/** (Cut 9 2026-11-07 — 1.0's 2678f344e) The lines the totals' margin counts: the counted ones and the work the studio still pays for (`bearsCost`) — what the Items
    table's Sum row and a view bucket add up their Total cost and Profit from, so they agree with it. */
export function marginLines<T extends Line>(items: T[]): T[] {
  items = withSectionWords(rollUp(items))
  const out = descendantIds(items, items.filter((i) => i.kind === 'group' && (i.status === 'Declined' || i.pricedAfter)).map((i) => i.id))
  return items.filter((i) => (counts(i) || bearsCost(i)) && !out.has(i.id))
}

/** The lines that price (items, not groups); a group's own figures are the sums of its children — sub-sections included. */
export function groupTotals<T extends Line>(items: T[], groupId: string) {
  items = withSectionWords(rollUp(items), groupId)   // (S44I — M17) a sub-section that prints a word leaves its section's sum; the section's own word strikes its figure in the grid · (item 3) a built-up line counts once, through its parts
  const group = items.find((i) => i.id === groupId)
  const under = descendantIds(items, [groupId])
  // An open group sums the lines that still count; a Declined group shows what the client passed on (its lines went with it).
  /* (item 4) a sub-line is a line of its section: it counts here — never in its parent's own amount; (item 3) a part counts only through its line */
  const kids = items.filter((i) => i.id !== groupId && under.has(i.id) && i.kind === 'item' && !i.optional && !printsWord(i) && (group?.status === 'Declined' || i.status !== 'Declined'))
  return {
    count: kids.length,
    costMinor: kids.reduce((s, i) => s + lineCostMinor(i), 0),
    markupMinor: kids.reduce((s, i) => s + lineMarkupMinor(i), 0),
    unitPriceMinor: kids.reduce((s, i) => s + lineGrossMinor(i), 0),
    totalMinor: kids.reduce((s, i) => s + lineTotalMinor(i), 0),
  }
}

export type QuoteTotals = {
  itemCount: number
  subtotalMinor: number
  discountMinor: number
  additionalMinor: number
  /** (REG-559) Each named discount's applied amount, in order — the Totals block prints one line per entry. */
  discountLines: { id: string; label: string; minor: number }[]
  gstMinor: number
  /** (the pending calls build 2026-11-03 — card p1-c13) what rounding the grand total added (or took), printed as its own line above the Total;
      0 = not rounded */
  roundingMinor: number
  totalMinor: number
  costMinor: number
  marginMinor: number
  marginPct: number
}

/* ── (the pending calls build 2026-11-03 — card p1-c13, PLG's round-off line) The grand total rounded to a step, as its own printed line. ── */
export const TOTAL_ROUND_STEPS = [1, 5, 10, 50, 100] as const
export type TotalRoundMode = 'nearest' | 'up' | 'down'
export const isTotalRoundMode = (v: unknown): v is TotalRoundMode => v === 'nearest' || v === 'up' || v === 'down'
/** A step the quote may round its total to — whole dollars from the list — else null. */
export const cleanTotalStep = (v: unknown): number | null => (typeof v === 'number' && (TOTAL_ROUND_STEPS as readonly number[]).includes(v) ? v : null)
/** The total rounded to `step` dollars by `mode` (a minus total — a variation order's — rounds the same way on its size). */
export function roundTotalMinor(totalMinor: number, step: number | null | undefined, mode: string | null | undefined): number {
  const st = cleanTotalStep(step)
  if (!st) return totalMinor
  const unit = st * 100, m = isTotalRoundMode(mode) ? mode : 'nearest'
  const size = Math.abs(totalMinor) / unit
  const k = m === 'up' ? Math.ceil(size - 1e-9) : m === 'down' ? Math.floor(size + 1e-9) : Math.round(size)
  return Math.sign(totalMinor) * k * unit
}
/** "Rounding · to S$10" — the line's words (the print's, the totals card's, the client's pages'). */
export const roundingLabel = (step: number | null | undefined) => `Rounding · to S$${cleanTotalStep(step) ?? 1}`
/** "+S$1.93" · "−S$0.07" — the rounding line's figure, always signed. */
export const roundingFigure = (minor: number) => `${minor < 0 ? '−' : '+'}${money2(Math.abs(minor)).replace(/^−/, '')}`

export function quoteTotals(items: Line[], q: QuotePricing): QuoteTotals {
  items = withSectionWords(rollUp(items))   // (S44I — M17) · (item 3) a built-up line is its parts' total, once
  const lines = countedLines(items)
  const subtotalMinor = lines.reduce((s, l) => s + lineTotalMinor(l), 0)
  const discountMinor = lines.reduce((s, l) => s + lineDiscountMinor(l), 0)
  // (REG-555) The cost of FOC / Inclusive / Packaged lines is the studio's: it meets the margin though it prints as a word.
  const declined = descendantIds(items, items.filter((i) => i.kind === 'group' && (i.status === 'Declined' || i.pricedAfter)).map((i) => i.id))   // (S44T, C1) an estimate's cost is not the contract's
  /* (REG-596) A vendor rebate lowers the line's true cost: the owner's margin counts it, nothing printed does. */
  const trueCost = trueCostMinor
  const costMinor = lines.reduce((s, l) => s + trueCost(l), 0) + items.filter((i) => bearsCost(i) && !declined.has(i.id)).reduce((s, l) => s + trueCost(l), 0)
  // The additional discount never exceeds what there is to discount (a degenerate negative subtotal discounts nothing).
  const base = Math.max(0, subtotalMinor)
  const applied = (mode: string, value: number, left: number) => Math.min(left, Math.max(0, mode === 'amount' ? Math.round(value * 100) : Math.round(base * clampPct(value) / 100)))
  let left = base
  const first = applied(q.additionalDiscountMode, q.additionalDiscountValue, left)
  left -= first
  // (REG-559) The named discounts follow, each a % of the subtotal or a S$ amount, taken from what is left.
  const discountLines = (q.discounts ?? []).map((d) => { const minor = applied(d.mode, d.value, left); left -= minor; return { id: d.id, label: d.label, minor } })
  const additionalMinor = first + discountLines.reduce((s, d) => s + d.minor, 0)
  const net = subtotalMinor - additionalMinor
  // GST on each line's share of what is left after the discounts; an "On behalf" line carries none (REG-555).
  const scale = subtotalMinor !== 0 ? net / subtotalMinor : 0   // (Projects round 5) a variation order's net omission (below zero) keeps its GST
  const gstMinor = q.gstEnabled ? gstOfLines(lines, scale, gstRuleOf(q.gstRule)) : 0   // (S44O — call C3) rounded once per rate
  /* (card p1-c13) the grand total rounded to the quote's step, the difference its own line — line prices, GST and the margin never move */
  const unrounded = net + gstMinor
  const totalMinor = roundTotalMinor(unrounded, q.totalRoundStep, q.totalRoundMode)
  const roundingMinor = totalMinor - unrounded
  const marginMinor = net - costMinor
  /* (fix-D, D-07) a variation order's net can be below zero (an omission): its margin is the change less the change in cost, on the change's size */
  return { itemCount: lines.length, subtotalMinor, discountMinor, additionalMinor, discountLines, gstMinor, roundingMinor, totalMinor, costMinor, marginMinor, marginPct: net !== 0 ? (marginMinor / Math.abs(net)) * 100 : 0 }
}

/** (S44O — call C3) The quote's GST from its counted lines and the discounts' scale, by the rounding rule it carries: once per rate (each rate's
    taxable net × the rate) or, for a quote that went out before, per line. */
export function gstOfLines(lines: Pick<Line, 'qty' | 'costMinor' | 'markupMinor' | 'discountPct' | 'gstPct' | 'printAs'>[], scale: number, rule: GstRule = GST_RULE_NOW): number {
  const taxed = lines.filter((l) => l.printAs !== 'behalf')
  if (rule === 'line') return taxed.reduce((s, l) => s + Math.round(lineTotalMinor(l) * scale * clampPct(l.gstPct) / 100), 0)
  const byRate = new Map<number, number>()
  for (const l of taxed) { const r = clampPct(l.gstPct); if (r > 0) byRate.set(r, (byRate.get(r) ?? 0) + lineTotalMinor(l)) }
  let gst = 0
  for (const [rate, net] of byRate) gst += Math.round(net * scale * rate / 100)
  return gst
}

/**
 * (REG-532) By category, under the table: the counted lines' totals bucketed the way View by › Category buckets them — a line's own
 * category, else its group's, else Uncategorized (items-table.tsx `buildDisplay`). Biggest share first, Uncategorized last; `pct` is the
 * share of the subtotal, so the rows agree with the Subtotal line beside them. A bucket whose lines carry no price keeps its count.
 */
export type CategoryShare = {
  name: string; count: number; totalMinor: number; pct: number
  /** (REG-623, parity Q-14) What the category's lines cost the studio — rebates counted, FOC / Inclusive / Packaged work included — and
      its margin on its own lines before the quote's discounts (null when nothing in it sells). Owners only on screen. */
  costMinor: number; marginPct: number | null
}
export function categoryShares<T extends Line & { category: string | null }>(items: T[], unlabelled = 'Uncategorized'): CategoryShare[] {
  items = withSectionWords(rollUp(items))   // (S44I — M17) · (item 3)
  const byId = new Map(items.map((i) => [i.id, i]))
  const labelOf = (l: T) => { let cur: T | undefined = l; while (cur) { if (cur.category) return cur.category; cur = cur.parentId ? byId.get(cur.parentId) : undefined } return unlabelled }
  const acc = new Map<string, CategoryShare>()
  for (const l of countedLines(items)) {
    const name = labelOf(l)
    const cur = acc.get(name) ?? { name, count: 0, totalMinor: 0, pct: 0, costMinor: 0, marginPct: null }
    cur.count += 1; cur.totalMinor += lineTotalMinor(l); cur.costMinor += trueCostMinor(l); acc.set(name, cur)
  }
  // Work the client reads as a word but the studio still pays for (quoteTotals' rule) meets its own category's margin.
  const declined = descendantIds(items, items.filter((i) => i.kind === 'group' && (i.status === 'Declined' || i.pricedAfter)).map((i) => i.id))
  for (const l of items) { if (!bearsCost(l) || declined.has(l.id)) continue; const c = acc.get(labelOf(l)); if (c) c.costMinor += trueCostMinor(l) }
  /* (fix-D, D-07) a variation order's categories can be below zero: each one's share is of the change's whole size, its margin on its own size */
  const subtotal = [...acc.values()].reduce((s, c) => s + Math.abs(c.totalMinor), 0)
  return [...acc.values()]
    .map((c) => ({ ...c, pct: subtotal > 0 ? (Math.abs(c.totalMinor) / subtotal) * 100 : 0, marginPct: c.totalMinor !== 0 ? ((c.totalMinor - c.costMinor) / Math.abs(c.totalMinor)) * 100 : null }))
    .sort((a, b) => (a.name === unlabelled ? 1 : b.name === unlabelled ? -1 : b.totalMinor - a.totalMinor || a.name.localeCompare(b.name)))
}
/** "44%" — one decimal under 10 so the small trades stay apart ("5.5%", "1.3%"). */
export const sharePct = (p: number) => `${p < 10 ? p.toFixed(1) : Math.round(p)}%`

/** "S$1,000.00" — the editor prints two decimals everywhere (1260:31277). */
export function money2(minor: number): string {
  const v = minor / 100
  const s = new Intl.NumberFormat('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(v))
  return `${v < 0 ? '−' : ''}S$${s}`
}
/** "10.99%" style — one or two decimals, no trailing zeros ("10%" · "12.5%"). */
/** (sweep S1 · U-03) A loss prints the house minus: "−40%", never the hyphen "-40%". */
export const pct = (p: number) => { const a = Math.abs(p); return `${p < 0 ? '−' : ''}${Number.isInteger(a) ? a : Number(a.toFixed(2))}%` }

/** (S44T — call C1 · S44I) A top section priced after the contract stands after the contract's own rows, wherever it was stored: the grid
    gathers them at the table's end under their divider, the print after its items. Siblings otherwise keep their stored order. */
const rowOrder = (a: { parentId?: string | null; position?: number; pricedAfter?: boolean | null }, b: typeof a) =>
  (!a.parentId && !b.parentId ? Number(!!a.pricedAfter) - Number(!!b.pricedAfter) : 0) || (a.position ?? 0) - (b.position ?? 0)

/** (S44I — row 308, the triage's §12.5) Why a row the grid shows carries no number: the print passes over it, so the grid does too. */
export type NoNumber = 'skip' | 'hidden' | 'empty' | /** (items 3 · 4) a part never prints; a sub-line prints under its line's number */ 'part' | 'sub'
export function whyNoNumber<T extends Pick<Line, 'id' | 'parentId' | 'kind' | 'noNumber'> & { visibility?: string | null }>(items: T[], row: T): NoNumber | null {
  if (row.kind === PART) return 'part'
  if (row.kind === 'item' && lineOf(items, row)) return 'sub'
  if (row.kind === 'item') return row.noNumber ? 'skip' : row.visibility === 'hidden' ? 'hidden' : null
  return row.parentId && !items.some((c) => c.parentId === row.id && c.kind === 'item') ? 'empty' : null
}

/** Line numbering (1260:31259 "1", "4.1"): top-level rows count 1…n; a group's children n.1, n.2 — and a sub-section's n.1.1 (REG-558).
    A line marked "no number" gets '' and the count passes over it. (S44I — row 308) So do a line hidden from the client and a sub-section
    with no line in it — the print never shows them, so "1.1 · 1.2" in the grid is "1.1 · 1.2" on the paper. */
export function numberItems<T extends Line & { position?: number; visibility?: string | null }>(items: T[], parentId: string | null = null, prefix = ''): Map<string, string> {
  const out = new Map<string, string>()
  // In position order, not array order: an optimistic reorder (a drag's drop, REG-571) moves positions without re-sorting the array.
  const siblings = items.filter((i) => (i.parentId ?? null) === parentId).sort(rowOrder)
  let idx = 0
  for (const s of siblings) {
    if (whyNoNumber(items, s)) { out.set(s.id, ''); continue }
    idx += 1
    const n = `${prefix}${idx}`
    out.set(s.id, n)
    if (s.kind === 'group') for (const [k, v] of numberItems(items, s.id, `${n}.`)) out.set(k, v)
  }
  return out
}

/** Siblings in `position` order, then each group's children right after it (the table's row order). (S44I) A top section priced after the
    contract comes after the rest (`rowOrder`). */
export function flattenItems<T extends Pick<Line, 'id' | 'parentId' | 'kind'> & { position: number; pricedAfter?: boolean | null }>(items: T[]): T[] {
  const byParent = new Map<string | null, T[]>()
  for (const i of items) { const k = i.parentId ?? null; if (!byParent.has(k)) byParent.set(k, []); byParent.get(k)!.push(i) }
  for (const list of byParent.values()) list.sort(rowOrder)
  const out: T[] = []
  /* (items 3 · 4) a line's parts and sub-lines come right after it, as a section's lines do */
  const walk = (parent: string | null) => { for (const i of byParent.get(parent) ?? []) { out.push(i); if (byParent.has(i.id)) walk(i.id) } }
  walk(null)
  return out
}
