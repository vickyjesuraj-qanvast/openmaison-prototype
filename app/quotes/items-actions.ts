'use server'

import { requirePlan } from '@/lib/credits/plan-gate'
import { randomUUID } from 'node:crypto'
import { and, asc, eq, inArray, isNull } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { members, priceBookItems, priceBookSections, quoteItems, quotes, type PriceBookItem, type PriceBookSection, type QuoteItem } from '@/lib/db/schema'
import { revalidateLead } from '@/lib/leads/queries'
import { cleanLink, nameFromHtml, narrowNameHtml, isDensity, isHighlight, isItemKind, isItemsView, isPrintAs, isVisibility, parseColumns, parseLabels, parseSavedSection, tradeOfSection, type ColumnSettings, type ItemLabels, type SavedLine, type SavedSection } from '@/lib/quotes/items-model'
import { ancestorIds, carried, descendantIds, flattenItems, groupLevel, isPart, isUnderLine, lineOf, ONE_LEVEL_RULE, PART, partsOf, quoteTotals, UNDER_LINE_RULE, type NamedDiscount } from '@/lib/quotes/math'
import { parseSavedUnder, type SavedUnder } from '@/lib/quotes/items-model'   // (items 3 · 4) a Price book item's parts and sub-lines
import { fetchQuoteRules, fetchStudio, fetchPropertyTypes } from '@/lib/settings/queries'
import { newLineQtyOf, roundToStep } from '@/lib/settings/types'
import { isKnownPropertyType } from '@/lib/leads/property-types'   // (REG-619) a saved section remembers the quote's property type — (row 655) one the studio keeps
import { isRefusal, refuse, type Refusal } from '@/lib/company/template-rules'   // (audit 2026-09-26, E7) a refusal answers with its rule
import { deskRefusal, keepOffDesk, offDesk } from '@/lib/quotes/desk'   // (S44Z) the editors' role rule on the server
import { lineReachRefusal } from '@/lib/quotes/edit-guard'   // (Cut 9 2026-11-07 — G1)
import { ON_DESK } from '@/lib/settings/roles'
import { keepLineCosts, keptCostsOf } from '@/lib/quotes/kept-costs'
import { cleanPct, isMarkupFrom, parseMarkup, settleMarkup } from '@/lib/quotes/markup'   // (UAT round 2026-11-01 — item 6b) markup that behaves
import { isCostGst } from '@/lib/quotes/internal-figures'   // (item 6a) the supplier's GST on a line's cost
import { cleanQtyText } from '@/lib/quotes/items-model'   // (item 6a) Client qty
import { parseRef, refJson } from '@/lib/areas/model'   // (UAT round 2026-11-01, wave B — item 2) a quantity from the home's areas
import { linkQty } from '@/lib/areas/link'
import { settleParts } from '@/lib/quotes/settle-parts'   // (items 3 · 4) the tree kept legal, a built-up line's figures its parts'
import { bookItemFor, keptCostPatch, pricedFor, sectionFor, sightOf, withKeptCost, type CostSight } from '@/lib/quotes/cost-sight'   // (pending modules S41b-1)
import { fetchViewer } from '@/lib/leads/visibility'
import { quoteAmounts, settleGrades, fetchTwoGrades } from '@/lib/quotes/grades-server'   // (UAT round 2026-11-01, wave C — item 1) two grades
import { GRADES_NONE_RULE, GRADES_OFF_RULE, GRADES_PICKED_RULE, GRADES_VO_RULE, gradesJson, gradesOf, inGradedTrade, pickOf, quoteGradesOf, settleSecond, twoGradesProblem, type QuoteGrades } from '@/lib/quotes/grades'
import { cleanRichHtml, cleanSectionHtml } from '@/lib/rich-html'   // (S44Q, triage §12.1) every description through the house allowlist
// (the pending calls build 2026-11-03 — card c06) a confirmed or signed quote keeps its lines — the rule is asked through lib/quotes/edit-guard.ts since Cut 8
import { cleanTotalStep, isTotalRoundMode } from '@/lib/quotes/math'   // (card p1-c13) the grand total rounded
import { parseTradeVendors, tradeVendorsJson, bucketTradeOf } from '@/lib/quotes/trade-vendors'   // (card v1-contractor-per-category)
import { cleanSource, cleanSourceRef, type LineSource } from '@/lib/quotes/line-source'   // (RBI2 — Yash's INV-119 · INV-112) where a line came from
import { bookPriceAt, movesPrice, parseTiers, unitsMatch } from '@/lib/quotes/tiers'   // (Cut 8 — Yash's INV-111, REG-5300…) volume tiers
import { settleTiers, targetOf, tierContext, tookBook } from '@/lib/quotes/tiers-server'
import { lineEditRefusal, quoteEditRefusal } from '@/lib/quotes/edit-guard'   // (Cut 8 2026-11-05 — Yash's condition on rbh2) a write the quote can't take answers its rule

/* Items section (1260:31209, REG-415). Every write ends in `sync`: the quote's amount is DERIVED from its lines (REG-343 / REG-403)
   — the Quotes tab, the Overview card and the Move stage window read `quotes.amount_minor`, so it is recomputed here, never typed.
   Sections nest one level (REG-558): a group may hold groups, a group inside a group may not. */

const touch = (leadId: string, quoteId: string) => { revalidateLead(leadId); revalidatePath(`/quotes/${quoteId}`) }

/* (pending modules S41b-1 — 1.0's Cost & Margin Visibility) What the member writing here may see: every line this file answers is sent as they
   may see it (lib/quotes/cost-sight.ts — cost folded into the price for a member who doesn't see costs, a rebate for an Owner alone), and their
   writes keep the stored cost and rebate. */
const sightNow = async (): Promise<CostSight> => sightOf(await fetchViewer())
const seen = (l: QuoteItem, s: CostSight) => pricedFor(l, s)
/** A deleted line's cost is kept 30 days, so a member who doesn't see costs can bring the line back whole (Undo, ⌘Z) — lib/quotes/kept-costs.ts. */
const keepCosts = keepLineCosts

/* (S44I — row 335, his UAT ask 2026-10-15) A write that can't land says why: these sentences reach the snackbar through the adds' refusals
   (`addQuoteItem` and the other `{ error }` answers below) — a thrown word never survives a production server action. */
const GONE_QUOTE = 'This quote was deleted since it was opened'
const GONE_LINE = 'That line was removed since the quote was opened'
async function quoteOf(quoteId: string) {
  await keepOffDesk()   // (S44Z) the role first — nothing is read for Marketing, whatever action asks
  const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId))
  if (!q) throw new Error(GONE_QUOTE)
  return q
}
async function itemOf(itemId: string) {
  await keepOffDesk()   // (S44Z)
  const [i] = await db.select().from(quoteItems).where(eq(quoteItems.id, itemId))
  if (!i) throw new Error(GONE_LINE)
  return i
}
const GONE_SECTION = 'That section was removed since the quote was opened'
/** (S44T — call C1, S44I) a section priced after the contract stays a top section (only those can be) */
const AFTER_TOP = 'A section priced after the contract stays at the top — price it with the contract first'
const GONE_ITEM = 'That item left the price book'
/** A thrown sentence of ours as a refusal; anything else (a database fault) stays a throw — the snackbar's "please try again". */
/** (items 3 · 4) a part goes under a line (invented copy) */
const PART_UNDER_LINE = 'A part goes under a line'
const asRefusal = (e: unknown): Refusal => { const m = e instanceof Error ? e.message : ''; if ([GONE_QUOTE, GONE_LINE, GONE_SECTION, GONE_ITEM, ON_DESK, ONE_LEVEL_RULE, UNDER_LINE_RULE, PART_UNDER_LINE].includes(m)) return refuse(m); throw e }   // (S44Z) the role rule too
/* (the pending calls build 2026-11-03 — card c06, his call 6; reverses REG-624 Q-04 for Confirmed and Signed) Once the client confirmed or signed,
   the quote's lines stay as agreed: every write here that changes them — an add, an edit, a move, a remove, a paste, a fill, a Price book insert,
   the discounts, the grades — is refused with the rule (`linesLockRule`), whatever page sent it. Revise opens the next version. A fold, the
   table's view and the Price book's own saves change nothing the client agreed. */
/* (Cut 8 2026-11-05 — Yash's condition on rbh2) …and a quote that can't take a write at all — deleted, archived, its lead gone or out of the
   member's reach — answers its rule too, never a throw (lib/quotes/edit-guard.ts): a throw reads as a failure to retry, so an autosave said
   "retrying" for ever. The lock's own rule stays last, as before. */
async function lockedRefusal(quoteId: string): Promise<Refusal | null> {
  return quoteEditRefusal(quoteId, { lock: true })
}
async function lockedByItem(itemId: string): Promise<Refusal | null> {
  return lineEditRefusal(itemId, { lock: true })
}
async function linesOf(quoteId: string) {
  return db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(asc(quoteItems.position), asc(quoteItems.createdAt))
}
/** Recompute the quote's amount from its lines and stamp it; returns the new totals' stamp for the header's "Saved …". */
async function sync(quoteId: string): Promise<{ updatedAt: number; amountMinor: number; /** (wave C — item 1) the second grade's total while the client hasn't chosen */ amount2Minor?: number | null }> {
  const q = await quoteOf(quoteId)
  const lines = await settleGrades(q, await settleParts(await linesOf(quoteId)))   // (items 3 · 4) the tree kept legal, a built-up line's stored figures its parts' · (wave C — item 1) the graded trades' rows carry their second price
  const { amountMinor, amount2Minor } = quoteAmounts(q, lines)   // (wave C — item 1) the first grade's, or the chosen one's — and the second's while the client chooses
  const now = new Date()
  await db.update(quotes).set({ amountMinor, amount2Minor, updatedAt: now }).where(eq(quotes.id, quoteId))
  touch(q.leadId, quoteId)
  return { updatedAt: now.getTime(), amountMinor, amount2Minor }
}
/* (items 3 · 4) `settleParts` lives in lib/quotes/settle-parts.ts since the wave B landing (REG-4038): the home's areas settle a built-up line too */
/** (items 3 · 4) A line that holds parts — its cost and markup are theirs, never typed. */
const builtUp = (all: QuoteItem[], id: string) => all.some((x) => x.parentId === id && isPart(x))

/** Siblings renumbered 0…n so a position is never shared — and returned in that order, so an index IS a position. (REG-662) Saved
    lines can carry gaps (1, 2, 3, 4, 6 …), and a place read as "the count" or "index + 1" then landed mid-list: every placement
    below reads its list through here first. */
async function renumber(quoteId: string, parentId: string | null) {
  const sibs = (await linesOf(quoteId)).filter((i) => (i.parentId ?? null) === parentId)
  for (let i = 0; i < sibs.length; i++) if (sibs[i]!.position !== i) await db.update(quoteItems).set({ position: i }).where(eq(quoteItems.id, sibs[i]!.id))
  return sibs.map((x, i) => ({ ...x, position: i }))
}
/** (S44T — call C1 · S44I) Where the contract's own rows end at the top of the table: before the first section priced after the contract —
    a new top row (the Add Item field, a pasted block, a saved section, an empty new section) lands there, never among the estimates. */
const mainEnd = (sibs: { pricedAfter?: boolean | null }[]) => { const k = sibs.findIndex((s) => s.pricedAfter); return k < 0 ? sibs.length : k }
/** Every group's children renumbered — after a delete or a regroup. */
async function renumberAll(quoteId: string) {
  const all = await linesOf(quoteId)
  await renumber(quoteId, null)
  for (const g of all.filter((i) => i.kind === 'group')) await renumber(quoteId, g.id)
}

const num = (v: unknown, lo: number, hi: number, fallback: number) => { const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback; return Math.min(hi, Math.max(lo, n)) }
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : undefined)
const label = (v: unknown) => (v === null ? null : str(v, 60)?.trim() || null)
/** (REG-623) A vendor's name, as long as My Items allows (80). */
const vendorName = (v: unknown) => (v === null ? null : str(v, 80)?.trim() || null)

export type ItemPatch = Partial<Pick<QuoteItem, 'name' | 'description' | 'status' | 'qty' | 'unit' | 'costMinor' | 'markupMinor' | 'discountPct' | 'gstPct' | 'room' | 'category' | 'section' | 'visibility' | 'collapsed' | 'icon' | 'thumb' | 'thumbCount' | 'optional' | 'printAs' | 'printAsText' | 'highlight' | 'noNumber' | 'descriptionHtml' | 'printOneLine' | 'rebateMinor' | 'vendor' | 'link' | 'nameHtml'
  | /** (UAT round 2026-11-01 — item 6) Client qty · the markup's rule · the supplier's GST */ 'qtyText' | 'markupPct' | 'markupFrom' | 'costGst'
  | /** (UAT round 2026-11-01, wave B — item 2) the quantity's link to the home's areas */ 'qtyRef'
  | /** (UAT round 2026-11-01, wave C — item 1) the second grade's cost, markup and held % */ 'cost2Minor' | 'markup2Minor' | 'markup2Pct'
  | /** (the pending calls build 2026-11-03 — card p1-c1) a discount in S$ · (card v1x-part-cents) a part's rate past the cent */ 'discountMode' | 'discountMinor' | 'rateE4'
  | /** (Cut 9 2026-11-07 — 1.0's 84c2e2ca6) the line's Optional figure */ 'optionalMinor'>>
  & /** (RBI2 — Yash's INV-112, REG-5181) the drawer's Unlink: only null is taken — a link is made by an add from the book, Match lines or a save to it */ { priceBookItemId?: string | null }
  & /** (Cut 8 — Yash's INV-111, REG-5300…) the price fields beside this quantity are the editor's guess at the volume tier's — the server works the
       tier itself (never stored, never read as a price typed by hand) */ { tier?: boolean }

/** Public endpoint: every field is bounded and every enum checked before it is written. */
function cleanPatch(p: ItemPatch): Partial<typeof quoteItems.$inferInsert> {
  const set: Partial<typeof quoteItems.$inferInsert> = {}
  if (p.name !== undefined) set.name = (str(p.name, 200) ?? '').trim() || 'Item'
  /* (S44I — call C2) a name's emphasis, breaks and kit colours: the house allowlist (S44Q), narrowed to a name's marks; its plain words are the
     name. A plain name written alone (the box, a fill, the phone's field) is the line's words now — the formatted copy goes. */
  if (p.nameHtml !== undefined) { set.nameHtml = p.nameHtml === null ? null : narrowNameHtml(cleanRichHtml(p.nameHtml, 4000)); if (set.nameHtml) set.name = nameFromHtml(set.nameHtml).slice(0, 200) || set.name || 'Item' }
  else if (p.name !== undefined) set.nameHtml = null
  if (p.description !== undefined) set.description = p.description === null ? null : str(p.description, 4000) ?? null
  if (p.descriptionHtml !== undefined) set.descriptionHtml = p.descriptionHtml === null ? null : cleanRichHtml(p.descriptionHtml, typeof p.descriptionHtml === 'string' && /<img\b/i.test(p.descriptionHtml) ? 400_000 : undefined)   // (S44I — NB-07 (a)) a section note's picture takes room   // (REG-557) · (S44Q, triage §12.1) the house allowlist — it was stored as sent and drawn raw on the client's pages
  /* (pending modules S04 — card held:quotes, "a line's status (Pending · Approved · Declined) is a record with no screen (REG-435) · revisit: decide
     or drop") Dropped: a line has no answer of its own — the client's one per-line answer is an optional work's pick (`client_choice`, REG-626).
     No screen writes a status since REG-435, and this endpoint no longer takes one; the column stays (additive), Pending (repair R106). */
  if (p.qty !== undefined) set.qty = num(p.qty, 0, 1_000_000, 1)
  if (p.unit !== undefined) set.unit = p.unit === null ? null : (str(p.unit, 40)?.trim() || null)
  if (p.costMinor !== undefined) set.costMinor = Math.round(num(p.costMinor, 0, 1e11, 0))
  if (p.markupMinor !== undefined) set.markupMinor = Math.round(num(p.markupMinor, -1e11, 1e11, 0))
  if (p.discountPct !== undefined) set.discountPct = num(p.discountPct, 0, 100, 0)
  if (p.gstPct !== undefined) set.gstPct = num(p.gstPct, 0, 100, 9)
  if (p.room !== undefined) set.room = label(p.room)
  if (p.category !== undefined) set.category = label(p.category)
  if (p.section !== undefined) set.section = label(p.section)
  if (p.visibility !== undefined) { if (!isVisibility(p.visibility)) throw new Error(`Unknown visibility: ${p.visibility}`); set.visibility = p.visibility }
  if (p.optional !== undefined) set.optional = !!p.optional   // (REG-492)
  if (p.printAs !== undefined) set.printAs = p.printAs === null ? null : isPrintAs(p.printAs) ? p.printAs : null   // (REG-555)
  if (p.printAsText !== undefined) set.printAsText = p.printAsText === null ? null : (str(p.printAsText, 40)?.trim() || null)
  if (p.highlight !== undefined) set.highlight = p.highlight === null ? null : isHighlight(p.highlight) ? p.highlight : null   // (REG-556)
  if (p.noNumber !== undefined) set.noNumber = !!p.noNumber   // (REG-558)
  if (p.printOneLine !== undefined) set.printOneLine = !!p.printOneLine   // (REG-585) a section as one printed line
  if (p.rebateMinor !== undefined) set.rebateMinor = Math.round(num(p.rebateMinor, 0, 1e11, 0))   // (REG-596) Owners only
  if (p.vendor !== undefined) set.vendor = vendorName(p.vendor)   // (REG-623, parity Q-08)
  if (p.link !== undefined) set.link = typeof p.link === 'string' ? cleanLink(p.link) ?? null : null   // (REG-623, parity Q-09) http / https only; anything else is dropped
  if (p.collapsed !== undefined) set.collapsed = !!p.collapsed
  if (p.icon !== undefined) set.icon = p.icon === null ? null : isItemKind(p.icon) ? p.icon : null
  if (p.thumb !== undefined) set.thumb = p.thumb === null ? null : str(p.thumb, 300) ?? null
  if (p.thumbCount !== undefined) set.thumbCount = Math.round(num(p.thumbCount, 0, 99, 0))
  /* (UAT round 2026-11-01 — item 6) the client's quantity in words (a dash = print nothing), a markup held as a % and where it comes from, the
     supplier's GST on the cost — each bounded and checked as every field is */
  if (p.qtyText !== undefined) set.qtyText = typeof p.qtyText === 'string' ? cleanQtyText(p.qtyText) : null
  if (p.markupPct !== undefined) set.markupPct = typeof p.markupPct === 'number' && Number.isFinite(p.markupPct) ? cleanPct(p.markupPct) : null
  if (p.markupFrom !== undefined) set.markupFrom = isMarkupFrom(p.markupFrom) ? p.markupFrom : null
  if (p.costGst !== undefined) set.costGst = isCostGst(p.costGst) ? p.costGst : null
  if (p.qtyRef !== undefined) set.qtyRef = refJson(parseRef(p.qtyRef))   // (wave B — item 2) a link read back through its own shape, or none
  /* (wave C — item 1) the second grade's figures, bounded as the first's; null = no second price (the server's `settleGrades` decides who has one) */
  if (p.cost2Minor !== undefined) set.cost2Minor = p.cost2Minor === null ? null : Math.round(num(p.cost2Minor, 0, 1e11, 0))
  if (p.markup2Minor !== undefined) set.markup2Minor = p.markup2Minor === null ? null : Math.round(num(p.markup2Minor, -1e11, 1e11, 0))
  if (p.markup2Pct !== undefined) set.markup2Pct = typeof p.markup2Pct === 'number' && Number.isFinite(p.markup2Pct) ? cleanPct(p.markup2Pct) : null
  /* (the pending calls build 2026-11-03 — card p1-c1) the line's discount as S$ off the whole line, or a % (the default) */
  if (p.discountMode !== undefined) set.discountMode = p.discountMode === 'amount' ? 'amount' : 'pct'
  if (p.discountMinor !== undefined) set.discountMinor = Math.round(num(p.discountMinor, 0, 1e11, 0))
  /* (card v1x-part-cents) a part's rate to four decimals (ten-thousandths of a dollar); null = its cents. Only a part keeps one (`updateQuoteItem`). */
  if (p.rateE4 !== undefined) set.rateE4 = p.rateE4 === null ? null : Math.round(num(p.rateE4, -1e13, 1e13, 0))
  /* (Cut 9 2026-11-07 — 1.0's 84c2e2ca6, migration 522) the line's Optional figure: that figure and nothing else — no unit price, no Optional mark; empty or 0 removes it. Never in a total. */
  if (p.optionalMinor !== undefined) { const v = typeof p.optionalMinor === 'number' && Number.isFinite(p.optionalMinor) ? Math.round(Math.min(1e11, p.optionalMinor)) : 0; set.optionalMinor = v > 0 ? v : null }
  /* (RBI2 — Yash's INV-112, REG-5181) Unlink from the Price book: the link and the moment it took the book's price go; nothing else on the line moves */
  if ('priceBookItemId' in (p ?? {}) && p.priceBookItemId === null) { set.priceBookItemId = null; set.bookPricedAt = null }
  return set
}

/**
 * (UAT round 2026-11-01 — item 6b) Each line's markup kept by its rule, after a write: a line holding a % works its amount from its cost; a line on
 * the default takes its section's own %, else its trade's (Settings › Trades). `ids` = those lines (a new line, an edited one); none = every
 * line that holds a % or is on the default (after a move, a section's own markup changed). Lines from before this round (an amount, no rule)
 * never move. The studio's rounding step lands the price, as every write does (REG-584).
 */
async function settleMarkups(quoteId: string, ids?: string[]) {
  const all = await linesOf(quoteId)
  const want = ids ? new Set(ids) : null
  /* (items 3 · 4) a part follows the markup rules as a line does; a line built from parts takes none — its markup is its parts' */
  const ruled = (l: QuoteItem) => (l.kind === 'item' || l.kind === PART) && !(l.kind === 'item' && builtUp(all, l.id))
  if (!all.some((l) => ruled(l) && (want ? want.has(l.id) : l.markupFrom === 'default' || typeof l.markupPct === 'number'))) return
  const [{ fetchTradeMarkups }, { fetchTrades }, rules] = await Promise.all([import('@/lib/settings/trade-markups'), import('@/lib/settings/queries'), fetchQuoteRules()])
  const trades = (await fetchTrades()).trades
  const tm = await fetchTradeMarkups(trades)
  for (const l of all) {
    if (!ruled(l) || (want ? !want.has(l.id) : l.markupFrom !== 'default' && typeof l.markupPct !== 'number')) continue
    const ch = settleMarkup(all, l, tm, trades, (c, m, u) => roundToStep(c, m, rules.roundStep, u))
    /* (wave C — item 1) the second grade follows its line's rule onto its own cost (a held % moved with the first grade's) */
    const ch2 = Object.keys(ch).length ? settleSecond(l, { ...l, ...ch }, (c, m, u) => roundToStep(c, m, rules.roundStep, u)) : {}
    if (Object.keys(ch).length) { await db.update(quoteItems).set({ ...ch, ...ch2 }).where(eq(quoteItems.id, l.id)); Object.assign(l, ch, ch2) }
  }
}

export type CreateItemInput = {
  /** (items 3 · 4) `part` — a line's build-up, under `parentId` (a line); a line (`item`) under a line is a sub-line */
  kind?: 'item' | 'group' | 'part'
  name?: string
  parentId?: string | null
  /** Insert right after / before this sibling; absent → the end of the parent. */
  afterId?: string | null
  beforeId?: string | null
  /** "My Items" pick: the line copies the price-book entry. */
  priceBookItemId?: string | null
  category?: string | null
  room?: string | null
  section?: string | null
  /** (S42 B-15) the line's quantity when the caller knows it (Draft with Maison AI's "6 downlights"); else 1 */
  qty?: number
  /** (S44I, B1) the unit — Enter on a line just added carries the line's unit to the next one (B10) */
  unit?: string | null
  /** (S44I, B6) `start`: first in `parentId` (a pick from the Price book at the top of a section) */
  at?: 'start' | 'end'
  /** (RBI2 — Yash's INV-119) where the line came from, when the caller knows (an upload's section, a Maison AI draft); a Price book pick is `book` */
  source?: LineSource | null
}

/** Add Item row · row "+" · Create ▾ · the My Items popover · New section (REG-415). Returns the new line. */
export async function createQuoteItem(quoteId: string, input: CreateItemInput = {}): Promise<QuoteItem | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  const q = await quoteOf(quoteId)
  const kind = input.kind === 'group' ? 'group' : input.kind === PART ? PART : 'item'
  let parentId = input.parentId ?? null
  let status: QuoteItem['status'] = 'Pending'
  let underLine = false   // (items 3 · 4) a part or a sub-line, under a line
  if (parentId) {
    const [p] = await db.select().from(quoteItems).where(eq(quoteItems.id, parentId))
    if (!p || p.quoteId !== quoteId) throw new Error(kind === PART ? GONE_LINE : GONE_SECTION)   // (S44I — row 335) the section's words, as before; a part's parent is always a line
    if (p.kind === 'item') {
      /* (items 3 · 4) under a line: a part or a line of its own (a sub-line) — one level, and never a section */
      if (kind === 'group') throw new Error(GONE_SECTION)
      if (lineOf(await linesOf(quoteId), p)) throw new Error(ONE_LEVEL_RULE)
      underLine = true
    } else if (p.kind !== 'group') throw new Error(ONE_LEVEL_RULE)   // a part holds nothing
    else if (kind === PART) throw new Error(PART_UNDER_LINE)
    status = p.status   // a child carries its group's answer
    // (REG-558) Sections nest one level: a section asked for inside a sub-section lands beside it, in the top section.
    if (kind === 'group' && p.parentId) parentId = p.parentId
  } else if (kind === PART) throw new Error(PART_UNDER_LINE)
  let pb: PriceBookItem | null = null
  if (input.priceBookItemId) {
    const [row] = await db.select().from(priceBookItems).where(eq(priceBookItems.id, input.priceBookItemId)); pb = row ?? null
    /* (REG-652, price book parity Q-04 · Q-11) A deleted item, or someone else's proposal, is not taken — a page opened before the change still offers it. */
    const { fetchViewer } = await import('@/lib/leads/visibility')
    const { itemPickable } = await import('@/lib/company/price-book-rules')
    if (!pb || pb.deletedAt || !itemPickable(await fetchViewer(), pb)) throw new Error(GONE_ITEM)
  }
  /* (the pending calls build 2026-11-03 — card p1-c8, PLG's "Carry price-book subcategories onto quotes") a Price book item with a sub-category,
     added into its trade's section (not at a place picked in it), lands in that section's sub-section of the same name — made when there is none */
  if (kind === 'item' && pb?.subCategory?.trim() && parentId && !underLine && !input.afterId && !input.beforeId && input.at !== 'start') parentId = await subSectionFor(quoteId, parentId, pb.subCategory, status)
  const sibs = await renumber(quoteId, parentId)
  let position = input.at === 'start' ? 0 : parentId ? sibs.length : mainEnd(sibs)
  /* (item 3) a new part joins the line's parts, after the last one — its sub-lines stay below them */
  if (kind === PART && input.at !== 'start') { const last = sibs.reduce((at, x, k) => (x.kind === PART ? k : at), -1); position = last + 1 }
  const anchor = input.afterId ?? input.beforeId ?? null
  if (anchor) {
    const idx = sibs.findIndex((s) => s.id === anchor)
    if (idx >= 0) position = input.afterId ? idx + 1 : idx
  }
  // open the slot
  for (const s of sibs) if (s.position >= position) await db.update(quoteItems).set({ position: s.position + 1 }).where(eq(quoteItems.id, s.id))
  const now = new Date()
  const id = randomUUID()
  const lineRules = await fetchQuoteRules()   // (REG-584) the rounding · (UAT round 2026-11-01, row 494) what a new line's quantity starts at
  /* (S44I, B1) a group made inside a section is a sub-section, and says so until it is named (invented copy: "New sub-section") */
  const name = (str(input.name, 200) ?? '').trim() || (pb ? pb.name : kind === 'group' ? (parentId ? 'New sub-section' : 'New section') : 'Item')
  const qty0 = typeof input.qty === 'number' && Number.isFinite(input.qty) && input.qty > 0 ? Math.min(99999, Math.round(input.qty * 100) / 100) : kind === 'group' ? 1 : newLineQtyOf(lineRules)   // (UAT row 494) the studio's: 1, or blank (0)
  const unit0 = input.unit !== undefined ? (input.unit === null ? null : str(input.unit, 40)?.trim() || null) : pb?.unit ?? null
  /* (Cut 8 — Yash's INV-111) a pick at a quantity on one of the item's volume tiers lands at that tier's price (Maison AI's "60 sqft of tiles") */
  const tier0 = pb && kind === 'item' && parseTiers(pb.tiersJson).length && unitsMatch(unit0, pb.unit) ? bookPriceAt(pb, qty0, (c, m, u) => roundToStep(c, m, lineRules.roundStep, u), { unit: unit0 }) : null
  const onTier = tier0?.tier ? tier0 : null
  await db.insert(quoteItems).values({
    id, quoteId, parentId, kind, position, name,
    description: pb?.description ?? null, descriptionHtml: cleanRichHtml(pb?.descriptionHtml ?? null),   // (REG-653, price book parity Q-08) the formatted description travels · (S44Q) through the allowlist
    icon: pb ? (isItemKind(pb.kind) ? pb.kind : null) : null,
    thumb: pb?.thumb ?? null, thumbCount: pb?.thumb ? 1 : 0,
    status, qty: qty0,   // (UAT row 494) the studio's: 1, or blank (0)
    /* (UAT round 2026-11-01, wave B — bug fix found on the way, REG-3934) the unit sat inside the comment above since row 494's edit: a Price book
       pick and Enter's carried unit landed with none */
    unit: unit0,   // (S42 B-15) · (S44I, B1) a carried unit, bounded as a cell's
    costMinor: onTier ? onTier.costMinor : pb?.costMinor ?? 0, markupMinor: onTier ? onTier.markupMinor : roundToStep(pb?.costMinor ?? 0, pb?.markupMinor ?? 0, lineRules.roundStep, pb?.unit), discountPct: 0, gstPct: (await fetchStudio()).gstPct,   // (REG-584) the studio's rounding rule · (REG-645) its GST rate · (Cut 8) a tier's price
    category: label(input.category) ?? pb?.category ?? null, room: label(input.room), section: label(input.section),
    vendor: pb?.vendor ?? null, link: pb?.link ?? null,   // (REG-623, parity Q-08) the line knows who supplies it · (REG-653) and its product page
    visibility: 'visible', collapsed: false, priceBookItemId: pb?.id ?? null, createdAt: now, updatedAt: now,
    /* (RBI2 — Yash's INV-119 · INV-112) where it came from, and — from the Price book — when it took the item's price */
    source: cleanSource(input.source) ?? (pb ? 'book' : null), bookPricedAt: pb ? now : null,
    /* (UAT round 2026-11-01 — item 6b) a new line starts on the default (its section's, else its trade's markup); a Price book item keeps its own
       markup unless it follows its trade */
    markupFrom: kind === 'group' ? null : onTier ? 'book' : pb && !pb.markupFollowsTrade ? 'book' : 'default',   // (Cut 8) a tier's price is the book's amount
  })
  /* (items 3 · 4) a Price book item kept with its parts and its sub-lines brings them under its new line — never under a line under a line */
  const under = kind === 'item' && !underLine ? parseSavedUnder(pb?.linesJson) : null
  const made = under ? await insertUnder(quoteId, id, under, status, now, cleanSource(input.source) ?? 'book') : []
  if (kind !== 'group') await followTradeVendors(q, [id, ...made])   // (card v1-contractor-per-category) a line of a trade with its vendor takes it
  /* (REG-651, price book parity Q-17 · E-63) A pick is a use, not an edit: the item's "edited" stays its last change. */
  if (kind !== 'group') await settleMarkups(quoteId, [id, ...made])   // (item 6b) · (item 3) a part follows the markup rules as a line does
  await renumber(quoteId, parentId)
  await sync(q.id)
  return seen(await itemOf(id), await sightNow())   // (pending modules S41b-1)
}
/** (card p1-c8) The sub-section named `name` in a top section — found by its name in any case, else made at the section's end (sections go two
    levels deep, so a sub-section's own lines stay where they were asked). Returns where the line goes. */
async function subSectionFor(quoteId: string, sectionId: string, name: string, status: QuoteItem['status']): Promise<string> {
  const [sec] = await db.select().from(quoteItems).where(eq(quoteItems.id, sectionId))
  if (!sec || sec.kind !== 'group' || sec.parentId) return sectionId
  const want = name.trim().replace(/\s+/g, ' ')
  const kids = await renumber(quoteId, sectionId)
  const hit = kids.find((k) => k.kind === 'group' && k.name.trim().replace(/\s+/g, ' ').toLowerCase() === want.toLowerCase())
  if (hit) return hit.id
  const id = randomUUID(), now = new Date()
  await db.insert(quoteItems).values({
    id, quoteId, parentId: sectionId, kind: 'group', position: kids.length, name: want.slice(0, 200), description: null, descriptionHtml: null, icon: null, thumb: null, thumbCount: 0,
    status, qty: 1, unit: null, costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: (await fetchStudio()).gstPct, category: null, room: null, section: null,
    vendor: null, link: null, visibility: 'visible', collapsed: false, priceBookItemId: null, createdAt: now, updatedAt: now, markupFrom: null,
  })
  return id
}

/** (S44I — row 335) The editor's adds: `createQuoteItem`, its refusals answered as `{ error }` in words (the section or the item gone). */
export async function addQuoteItem(quoteId: string, input: CreateItemInput = {}): Promise<QuoteItem | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  try { return await createQuoteItem(quoteId, input) } catch (e) { return asRefusal(e) }
}

export type BulkLine = Pick<ItemPatch, 'name' | 'description' | 'qty' | 'unit' | 'costMinor' | 'markupMinor' | 'discountPct' | 'gstPct' | 'room' | 'category' | 'section' | 'vendor' | 'link'>
/** Paste from a spreadsheet (REG-476): the mapped lines land in ONE transaction — after `afterId` among `parentId`'s children, else
    at the end of that list — every field bounded by `cleanPatch` as a cell edit is. Returns how many landed.
    (S44I, B1) `beforeId` puts them before a sibling, `at: 'start'` first in `parentId` (the row menu's Above · At the top of the section,
    Add several, Paste lines…, the Price book from a row). */
export type ItemsPlace = { parentId?: string | null; afterId?: string | null; beforeId?: string | null; at?: 'start' | 'end' }
/** (RBI2 — Yash's INV-119) `o.source`: where the lines came from — `paste` (Paste lines), `upload`, `maison`; none = typed (Add several). */
export async function createQuoteItems(quoteId: string, lines: BulkLine[], place: ItemsPlace = {}, o: { source?: LineSource | null } = {}): Promise<number | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  const q = await quoteOf(quoteId)
  const sight = await sightNow()
  /* (pending modules S41b-1) a member who doesn't see costs pastes prices only: each line's price sits in its cost with no mark-up — a pasted
     "Rate" with its cost not known yet, as anyone's price-only paste lands (lib/quotes/clipboard.ts), so Match lines can fill it */
  const clean = lines.slice(0, 500).map((l) => cleanPatch(l)).map((c) => (sight.costs ? c : { ...c, costMinor: Math.max(0, (c.costMinor ?? 0) + (c.markupMinor ?? 0)), markupMinor: 0 }))
  if (!clean.length) return 0
  let parentId = place.parentId ?? null
  let status: QuoteItem['status'] = 'Pending'
  if (parentId) { const p = await itemOf(parentId); if (p.quoteId !== quoteId || p.kind !== 'group') parentId = null; else status = p.status }
  const sibs = await renumber(quoteId, parentId)
  let position = parentId ? sibs.length : mainEnd(sibs)
  if (place.at === 'start') position = 0
  else if (place.beforeId) { const idx = sibs.findIndex((s) => s.id === place.beforeId); if (idx >= 0) position = idx }
  else if (place.afterId) { const idx = sibs.findIndex((s) => s.id === place.afterId); if (idx >= 0) position = idx + 1 }
  const now = new Date()
  const [rules, studio] = await Promise.all([fetchQuoteRules(), fetchStudio()])   // (REG-584) · (REG-645) the studio's GST rate for a line that brings none
  const values = clean.map((set, k) => ({
    id: randomUUID(), quoteId, parentId, kind: 'item' as const, position: position + k,
    name: set.name ?? 'Item', description: set.description ?? null, icon: null, thumb: null, thumbCount: 0, status,
    /* (UAT round 2026-11-01, row 494) a line with no quantity and no price is a new line (Add several…) — the studio's start; a priced line with no
       quantity (a pasted rate) is one of it, as it always was */
    qty: set.qty ?? (set.costMinor === undefined && set.markupMinor === undefined ? newLineQtyOf(rules) : 1), unit: set.unit ?? null, costMinor: set.costMinor ?? 0, markupMinor: roundToStep(set.costMinor ?? 0, Math.max(-(set.costMinor ?? 0), set.markupMinor ?? 0), rules.roundStep, set.unit),
    discountPct: set.discountPct ?? 0, gstPct: set.gstPct ?? studio.gstPct, room: set.room ?? null, category: set.category ?? null, section: set.section ?? null,
    vendor: set.vendor ?? null, link: set.link ?? null,   // (REG-623)
    visibility: 'visible' as const, collapsed: false, priceBookItemId: null, createdAt: now, updatedAt: now,
    source: cleanSource(o?.source),   // (RBI2 — Yash's INV-119)
    /* (UAT round 2026-11-01 — item 6b) a pasted or added line with no markup of its own (a cost alone, or nothing yet) takes its trade's; a line that
       brings its markup — or its price (a pasted rate lands as its cost with no markup, never marked up again) — keeps it */
    qtyText: set.qtyText ?? null, markupPct: set.markupPct ?? null, markupFrom: set.markupMinor === undefined && set.markupPct == null ? 'default' as const : 'own' as const,
  }))
  await db.transaction(async (tx) => {
    for (const s of sibs) if (s.position >= position) await tx.update(quoteItems).set({ position: s.position + values.length }).where(eq(quoteItems.id, s.id))
    for (let at = 0; at < values.length; at += 50) await tx.insert(quoteItems).values(values.slice(at, at + 50))
  })
  await settleMarkups(quoteId, values.map((v) => v.id))   // (UAT round 2026-11-01 — item 6b)
  await followTradeVendors(q, values.map((v) => v.id))   // (card v1-contractor-per-category)
  await renumber(quoteId, parentId)
  await sync(q.id)
  return values.length
}
/** (S44I, B1 · row 335) The editor's several-at-once adds: `createQuoteItems` with the new lines' ids in order, its refusals in words. */
export async function addQuoteItems(quoteId: string, lines: BulkLine[], place: ItemsPlace = {}, o: { source?: LineSource | null } = {}): Promise<{ ids: string[] } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  try {
    const before = new Set((await linesOf(quoteId)).map((i) => i.id))
    if (place.parentId) { const [p] = await db.select().from(quoteItems).where(eq(quoteItems.id, place.parentId)); if (!p || p.quoteId !== quoteId || p.kind !== 'group') throw new Error(GONE_SECTION) }
    const made = await createQuoteItems(quoteId, lines, place, { source: cleanSource(o?.source) }); if (isRefusal(made)) return made   // (S44Z) · (RBI2) where they came from
    return { ids: flattenItems(await linesOf(quoteId)).filter((i) => !before.has(i.id)).map((i) => i.id) }
  } catch (e) { return asRefusal(e) }
}

/** (Cut 8 — Yash's INV-111, REG-5300…) A line on an item with volume tiers, as the write left it and as the member may see it (cost folded into the
    price for a member who doesn't see costs, lib/quotes/cost-sight.ts) — the editor puts its own guess right with it. */
export type TieredLine = { id: string; qty: number; costMinor: number; markupMinor: number; markupPct: number | null; markupFrom: string | null; priceTypedAt: number | null }
/** Inline cell edits, the status chip, the visibility menu, Use Icon, a group's fold (autosaved by the editor). */
export async function updateQuoteItem(itemId: string, patch: ItemPatch): Promise<{ updatedAt: number; amountMinor: number; /** (Cut 8) a line on an item with volume tiers */ line?: TieredLine } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  /* (card c06) a fold changes nothing the client agreed — anything else on a confirmed or signed quote is refused */
  if (Object.keys(patch ?? {}).some((k) => k !== 'collapsed')) { const lk = await lockedByItem(itemId); if (lk) return lk }
  else { const no2 = await lineEditRefusal(itemId); if (no2) return no2 }   // (Cut 8 — rbh2) a fold on a quote gone, archived or out of reach: the rule, never a throw
  const i = await itemOf(itemId)
  /* (Cut 8 — Yash's INV-111) a quantity the editor moved onto a volume tier: its guessed figures are not written — the tier's are, below */
  if (patch?.tier) { const { costMinor: _c, markupMinor: _m, markupPct: _p, markupFrom: _f, rateE4: _r, tier: _t, ...rest } = patch; patch = { ...rest, tier: true } }
  const set = cleanPatch(patch)
  if (i.kind !== 'item') delete set.optionalMinor   // (Cut 9) a line's: a section prints none, a part never reaches the client
  if (i.kind === 'group' && i.parentId) { delete set.thumb; delete set.thumbCount }   // (Urban Home's sheet 2026-11-21 — UHD-154) a picture is a top section's: a sub-section carries none
  /* (card v1x-part-cents) only a part prices past the cent; an amount sent alone (a typed markup or price in cents) is an amount, its rate goes */
  if (i.kind !== PART) delete set.rateE4
  else if (set.rateE4 === undefined && set.markupMinor !== undefined && patch.markupPct === undefined && patch.costMinor === undefined) set.rateE4 = null
  else if (set.rateE4 !== undefined && set.rateE4 !== null && set.rateE4 % 100 === 0) set.rateE4 = null
  else if (set.rateE4 === undefined && set.costMinor !== undefined && typeof i.rateE4 === 'number' && typeof i.markupPct !== 'number' && i.markupFrom !== 'default' && patch.markupPct === undefined) { const e4 = i.rateE4 + (set.costMinor - i.costMinor) * 100; set.rateE4 = e4 % 100 === 0 ? null : e4 }   // a hand rate keeps its markup to the fraction when the cost moves
  /* (card v1-contractor-per-category) a line moved into a trade with a vendor on this quote, with none of its own, takes it */
  const tradeMoved = set.category !== undefined
  /* (UAT round 2026-11-01 — item 3, REG-3911) a line built from parts: its cost, markup and rebate are its parts' sums, never typed — a write that
     sends them (a fill, a stale cell) leaves them as they are */
  if (i.kind === 'item' && builtUp(await linesOf(i.quoteId), i.id)) { delete set.costMinor; delete set.markupMinor; delete set.markupPct; delete set.markupFrom; delete set.rebateMinor; delete set.cost2Minor; delete set.markup2Minor; delete set.markup2Pct }   // (wave C — item 1) its second grade is its parts' too
  /* (pending modules S41b-1) a member who doesn't see costs moves only the price — the stored cost stays, the mark-up takes the change; a
     rebate is the Owner's to change (REG-596) */
  const sight = await sightNow()
  if (!sight.costs) { const sent = { costMinor: set.costMinor, markupMinor: set.markupMinor }; delete set.costMinor; delete set.markupMinor; Object.assign(set, keptCostPatch(i, sent)); if (sent.costMinor !== undefined || sent.markupMinor !== undefined) set.rateE4 = null }   // (card v1x-part-cents) a price moved by someone who doesn't see costs is in cents
  /* (wave C — item 1) …the second grade's too: its stored cost stays, a sent price moves its markup; and a row with no second price takes none here
     (the server gives one to a row in a graded trade, `settleGrades`) */
  if (!sight.costs && (set.cost2Minor !== undefined || set.markup2Minor !== undefined)) {
    const sent = { costMinor: set.cost2Minor ?? undefined, markupMinor: set.markup2Minor ?? undefined }
    delete set.cost2Minor; delete set.markup2Minor; delete set.markup2Pct
    if (typeof i.cost2Minor === 'number') { const k = keptCostPatch({ costMinor: i.cost2Minor, markupMinor: i.markup2Minor ?? i.markupMinor }, sent); if (k.markupMinor !== undefined) { set.markup2Minor = k.markupMinor; set.markup2Pct = null } }
  }
  if (typeof i.cost2Minor !== 'number' && set.cost2Minor !== undefined && set.cost2Minor !== null) { delete set.cost2Minor; delete set.markup2Minor; delete set.markup2Pct }
  /* (wave C — item 1) a second-grade amount sent alone (a unit price typed in its cell) is an amount — its held % lets go, as the first grade's */
  if (sight.costs && set.markup2Minor !== undefined && patch.markup2Pct === undefined && patch.cost2Minor === undefined && set.markup2Minor !== i.markup2Minor) set.markup2Pct = null
  if (!sight.rebate) delete set.rebateMinor
  /* (UAT round 2026-11-01 — item 6b) a markup's rule is the cost's business: a member who doesn't see costs never sets it, and their price moves
     make the line's markup its own amount. Anyone else: an amount sent without a % is an amount (a typed S$, a unit price) — the % lets go. */
  if (!sight.costs) { delete set.markupPct; delete set.markupFrom; delete set.costGst; if (set.markupMinor !== undefined && set.markupMinor !== i.markupMinor) { set.markupPct = null; set.markupFrom = 'own' } }
  /* …unless a cost came with it: then the amount is the one the line's rule worked out (the editor's, `withMarkupRule`) — the rule stays and the
     settle below works it again from the stored % */
  else if (set.markupMinor !== undefined && patch.markupPct === undefined && patch.costMinor === undefined && set.markupMinor !== i.markupMinor) { set.markupPct = null; if (patch.markupFrom === undefined) set.markupFrom = 'own' }
  /* (Projects round 5, F-06) A variation order's omission is a line with a minus quantity — its quote alone keeps the sign. */
  if (typeof patch.qty === 'number' && patch.qty < 0 && (await quoteOf(i.quoteId)).kind === 'variation') set.qty = num(patch.qty, -1_000_000, 1_000_000, 1)
  await linkQty(i, patch, set)   // (UAT round 2026-11-01, wave B — item 2) a quantity typed unlinks; a link's figure is the server's own
  // (REG-417) Unit Price = Cost + Markup never drops below zero: the markup is bounded by the line's cost.
  const cost = set.costMinor ?? i.costMinor
  if ((set.markupMinor ?? i.markupMinor) < -cost) set.markupMinor = -cost
  const cost2 = set.cost2Minor ?? i.cost2Minor   // (wave C — item 1) the second grade's price never drops below nothing either
  if (typeof cost2 === 'number' && typeof (set.markup2Minor ?? i.markup2Minor) === 'number' && (set.markup2Minor ?? i.markup2Minor)! < -cost2) set.markup2Minor = -cost2
  set.updatedAt = new Date()
  await db.update(quoteItems).set(set).where(eq(quoteItems.id, itemId))
  /* (UAT round 2026-11-01 — item 6b) a cost, a %, the rule or the trade changed: the line's markup follows its rule */
  if ((i.kind === 'item' || i.kind === PART) && (set.costMinor !== undefined || set.markupPct !== undefined || set.markupFrom !== undefined || set.category !== undefined || set.unit !== undefined)) await settleMarkups(i.quoteId, [itemId])   // (item 3) a part too
  if (tradeMoved && i.kind !== 'group' && !(set.vendor ?? i.vendor)) await followTradeVendors(await quoteOf(i.quoteId), [itemId])   // (card v1-contractor-per-category)
  /* (wave C — item 1) the second grade keeps its rule too: a held % works its amount from its (new) cost */
  if ((i.kind === 'item' || i.kind === PART) && (set.cost2Minor !== undefined || set.markup2Pct !== undefined || set.unit !== undefined)) {
    const [now2] = await db.select().from(quoteItems).where(eq(quoteItems.id, itemId))
    if (now2 && typeof now2.cost2Minor === 'number') {
      const rules = await fetchQuoteRules()
      const ch2 = settleSecond(now2, now2, (c, m, u) => roundToStep(c, m, rules.roundStep, u))
      if (Object.keys(ch2).length) await db.update(quoteItems).set(ch2).where(eq(quoteItems.id, itemId))
    }
  }
  // The chip sits on the group row and a child's STATUS cell is empty (spec 03), so a group's answer is its children's — sub-sections' too (REG-417 / REG-558).
  if (i.kind === 'group' && set.status !== undefined) {
    const under = [...descendantIds(await linesOf(i.quoteId), [itemId])].filter((x) => x !== itemId)
    if (under.length) await db.update(quoteItems).set({ status: set.status, updatedAt: set.updatedAt }).where(inArray(quoteItems.id, under))
  }
  /* (Cut 8 — Yash's INV-111) volume tiers: a quantity that moved takes its tier's price (the server works it — the editor's figures are a guess it
     puts right with `line`); a price typed by hand stops the line following them, one typed AT the book's price for its quantity follows again */
  const line = i.kind === 'item' && i.priceBookItemId ? await settleLineTiers(i, patch ?? {}, sight) : undefined
  return { ...(await sync(i.quoteId)), ...(line ? { line } : {}) }
}
async function settleLineTiers(i: QuoteItem, patch: ItemPatch, sight: CostSight): Promise<TieredLine | undefined> {
  const how = !patch.tier && movesPrice(patch) ? 'typed' : 'qty' in patch || 'qtyRef' in patch ? 'qty' : null
  if (!how) return undefined
  const [pb] = await db.select({ tiersJson: priceBookItems.tiersJson }).from(priceBookItems).where(eq(priceBookItems.id, i.priceBookItemId!))
  if (!pb || !parseTiers(pb.tiersJson).length) return undefined
  await settleTiers(i.quoteId, [i.id], how, { costs: sight.costs })
  const [after] = await db.select().from(quoteItems).where(eq(quoteItems.id, i.id))
  if (!after) return undefined
  const seenLine = pricedFor(after, sight)
  return { id: after.id, qty: after.qty, costMinor: seenLine.costMinor, markupMinor: seenLine.markupMinor, markupPct: seenLine.markupPct ?? null, markupFrom: after.markupFrom, priceTypedAt: after.priceTypedAt ? after.priceTypedAt.getTime() : null }
}

/** Remove · bulk Delete: a section takes its lines and sub-sections with it. */
export async function deleteQuoteItems(ids: string[]): Promise<{ updatedAt: number; amountMinor: number } | null | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  if (!ids.length) return null
  { const lk = await lockedByItem(ids[0]!); if (lk) return lk }   // (card c06)
  const first = await itemOf(ids[0]!)
  const all = await linesOf(first.quoteId)
  const gone = descendantIds(all, ids)
  await keepCosts(all.filter((l) => gone.has(l.id)))   // (pending modules S41b-1) for an Undo by a member who doesn't see costs
  await db.delete(quoteItems).where(and(eq(quoteItems.quoteId, first.quoteId), inArray(quoteItems.id, [...gone])))
  await renumberAll(first.quoteId)
  return sync(first.quoteId)
}

/** (REG-558) Row menu › Ungroup: the section goes, its lines and sub-sections step up into its parent at its place, in order. */
export async function ungroupQuoteItem(groupId: string): Promise<{ updatedAt: number; amountMinor: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedByItem(groupId); if (lk) return lk }   // (card c06)
  const g = await itemOf(groupId)
  if (g.kind !== 'group') throw new Error('not a section')
  const all = await linesOf(g.quoteId)
  const kids = all.filter((i) => i.parentId === g.id).sort((a, b) => a.position - b.position)
  const parentId = g.parentId ?? null
  const sibs = all.filter((i) => (i.parentId ?? null) === parentId && i.id !== g.id)
  const now = new Date()
  // A sub-section stepping up to the top keeps its own children; a sub-section cannot step into another sub-section (depth stays ≤ 2).
  await db.transaction(async (tx) => {
    for (const s of sibs) if (s.position > g.position) await tx.update(quoteItems).set({ position: s.position + kids.length }).where(eq(quoteItems.id, s.id))
    for (let k = 0; k < kids.length; k++) await tx.update(quoteItems).set({ parentId, position: g.position + k, updatedAt: now }).where(eq(quoteItems.id, kids[k]!.id))
    await tx.delete(quoteItems).where(eq(quoteItems.id, g.id))
  })
  await renumberAll(g.quoteId)
  await settleMarkups(g.quoteId)   // (UAT round 2026-11-01 — item 6b) its lines' defaults are the next section's now
  return sync(g.quoteId)
}

/** Row menu › Duplicate: the copy lands right under the original (a section brings its lines and sub-sections). */
export async function duplicateQuoteItem(itemId: string): Promise<QuoteItem | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedByItem(itemId); if (lk) return lk }   // (card c06)
  const src = await itemOf(itemId)
  const all = await linesOf(src.quoteId)
  const sibs = await renumber(src.quoteId, src.parentId ?? null)
  const at = sibs.findIndex((s) => s.id === src.id) + 1
  for (const s of sibs) if (s.position >= at) await db.update(quoteItems).set({ position: s.position + 1 }).where(eq(quoteItems.id, s.id))
  const now = new Date()
  const id = randomUUID()
  const { id: _id, createdAt: _c, updatedAt: _u, position: _p, ...rest } = src
  await db.insert(quoteItems).values({ ...rest, id, position: at, createdAt: now, updatedAt: now })
  if (all.some((x) => x.parentId === src.id)) {   // a section's lines and sub-sections · (items 3 · 4) a line's parts and sub-lines
    const copy = async (fromId: string, toId: string) => {
      for (const k of all.filter((i) => i.parentId === fromId)) {
        const { id: _k, createdAt: _kc, updatedAt: _ku, ...kr } = k
        const nid = randomUUID()
        await db.insert(quoteItems).values({ ...kr, id: nid, parentId: toId, createdAt: now, updatedAt: now })
        if (all.some((x) => x.parentId === k.id)) await copy(k.id, nid)   // (items 3 · 4) a section's line brings its parts and sub-lines too
      }
    }
    await copy(src.id, id)
  }
  await renumber(src.quoteId, src.parentId ?? null)
  await sync(src.quoteId)
  return seen(await itemOf(id), await sightNow())   // (pending modules S41b-1)
}

/**
 * (UAT round 2026-11-01 — item 3, rows 510 · 643 · 600 · 419; REG-3912) ⋮ › Break into parts, and the row's + › Add a part on a priced line
 * (`blank`): the line's own figures become its first part — its quantity, unit, cost, markup and rule, supplier and GST on cost, rebate — so
 * its total is what it was and nothing is lost (1.0 seeded its build-up's first row from the line, "so the number is not lost"; its name left
 * blank, row 509); with `blank`, a new blank part follows it, ready to name (row 600: always editable). On a line with no price, or one already
 * in parts, only the blank part. The line keeps its name, words, quantity and unit — what the client reads. Returns the new parts' ids, in order.
 */
export async function breakIntoParts(lineId: string, o: { blank?: boolean } = {}): Promise<{ ids: string[]; carried: boolean } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedByItem(lineId); if (lk) return lk }   // (card c06)
  try {
    const l = await itemOf(typeof lineId === 'string' ? lineId : '')
    if (l.kind !== 'item') return refuse(l.kind === PART ? ONE_LEVEL_RULE : 'Only a line can be built from parts')   // (invented copy)
    const all = await linesOf(l.quoteId)
    if (lineOf(all, l)) return refuse(ONE_LEVEL_RULE)
    const had = partsOf(all, l.id)
    const carry = !had.length && (l.costMinor !== 0 || l.markupMinor !== 0)
    const blank = o?.blank === true || !carry
    const kids = await renumber(l.quoteId, l.id)
    const lastPart = kids.reduce((at, x, k) => (x.kind === PART ? k : at), -1)
    const take = (carry ? 1 : 0) + (blank ? 1 : 0)
    const now = new Date()
    const rules = await fetchQuoteRules()
    const part = (k: number, figures: boolean) => ({
      id: randomUUID(), quoteId: l.quoteId, parentId: l.id, kind: PART as 'part', position: lastPart + 1 + k, name: 'Item', status: l.status, visibility: 'visible' as const, collapsed: false, createdAt: now, updatedAt: now,
      gstPct: l.gstPct, category: l.category, discountPct: 0,
      ...(figures
        ? { qty: Math.abs(l.qty), unit: l.unit, costMinor: l.costMinor, markupMinor: l.markupMinor, rebateMinor: l.rebateMinor, vendor: l.vendor, costGst: l.costGst, markupPct: l.markupPct, markupFrom: l.markupFrom ?? 'own', link: l.link,
            /* (wave B landing, REG-4039) a line whose quantity follows the home's areas: the line keeps its link (the quantity the client reads) and
               its first part takes the same one (the quantity it is priced on) — so the next change to the area moves both, and the total stays
               that quantity × its price; either alone would leave the client's figure and the money apart */
            qtyRef: l.qtyRef }
        : { qty: newLineQtyOf(rules), unit: null, costMinor: 0, markupMinor: 0, rebateMinor: 0, markupFrom: 'default' }),
    })
    const rows = [...(carry ? [part(0, true)] : []), ...(blank ? [part(carry ? 1 : 0, false)] : [])]
    await db.transaction(async (tx) => {
      for (const s of kids) if (s.position > lastPart) await tx.update(quoteItems).set({ position: s.position + take }).where(eq(quoteItems.id, s.id))
      await tx.insert(quoteItems).values(rows)
      if (l.collapsed) await tx.update(quoteItems).set({ collapsed: false }).where(eq(quoteItems.id, l.id))   // its parts are seen where they landed
    })
    await settleMarkups(l.quoteId, rows.map((r) => r.id))
    await renumber(l.quoteId, l.id)
    await sync(l.quoteId)
    return { ids: rows.map((r) => r.id), carried: carry }
  } catch (e) { return asRefusal(e) }
}

/** Row menu › Move Item › Up / Down — one step among its siblings. */
export async function moveQuoteItem(itemId: string, dir: 'up' | 'down'): Promise<void | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedByItem(itemId); if (lk) return lk }   // (card c06)
  const i = await itemOf(itemId)
  const sibs = (await linesOf(i.quoteId)).filter((s) => (s.parentId ?? null) === (i.parentId ?? null))
  const idx = sibs.findIndex((s) => s.id === i.id)
  const j = dir === 'up' ? idx - 1 : idx + 1
  if (idx < 0 || j < 0 || j >= sibs.length) return
  await db.update(quoteItems).set({ position: sibs[j]!.position }).where(eq(quoteItems.id, i.id))
  await db.update(quoteItems).set({ position: sibs[idx]!.position }).where(eq(quoteItems.id, sibs[j]!.id))
  await sync(i.quoteId)
}

/** Drag reorder (the handle): the whole order of one sibling list, in one write. */
export async function reorderQuoteItems(quoteId: string, parentId: string | null, orderedIds: string[]): Promise<{ updatedAt: number; amountMinor: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  const sibs = (await linesOf(quoteId)).filter((s) => (s.parentId ?? null) === parentId)
  const known = new Set(sibs.map((s) => s.id))
  const order = orderedIds.filter((id) => known.has(id))
  for (const s of sibs) if (!order.includes(s.id)) order.push(s.id)
  for (let i = 0; i < order.length; i++) await db.update(quoteItems).set({ position: i }).where(eq(quoteItems.id, order[i]!))
  return sync(quoteId)   // the amount is unchanged, but the quote's "Saved …" stamp moves like every other write (REG-417)
}

/** Row menu › Move to section (null = out of any section); the line joins the end of its new sibling list.
    (REG-558) A section may join a top section — as its sub-section — when it holds no sub-sections itself. */
export async function setQuoteItemParent(itemId: string, parentId: string | null): Promise<void | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedByItem(itemId); if (lk) return lk }   // (card c06)
  const i = await itemOf(itemId)
  const all = await linesOf(i.quoteId)
  if (isUnderLine(all, i)) return refuse(UNDER_LINE_RULE)   // (items 3 · 4) a part or a sub-line moves with its line
  if (parentId) {
    const p = all.find((x) => x.id === parentId)
    if (!p || p.kind !== 'group') throw new Error('bad section')
    if (i.kind === 'group') {
      if (p.parentId) throw new Error('a section cannot join a sub-section')
      if (all.some((x) => x.parentId === i.id && x.kind === 'group')) throw new Error('a section with sub-sections stays at the top')
      if (i.pricedAfter) throw new Error(AFTER_TOP)   // (S44T — call C1, S44I)
      if (p.id === i.id) throw new Error('a section cannot join itself')
    }
  }
  const from = i.parentId ?? null
  const end = (await renumber(i.quoteId, parentId)).length   // (REG-662) past the last, gaps or not
  const status = parentId ? all.find((x) => x.id === parentId)!.status : i.status   // a child carries its group's answer; a line leaving keeps its own (it gets its chip back)
  const now = new Date()
  await db.update(quoteItems).set({ parentId, position: end, status, updatedAt: now }).where(eq(quoteItems.id, i.id))
  if (i.kind === 'group') { const under = [...descendantIds(all, [i.id])].filter((x) => x !== i.id); if (under.length) await db.update(quoteItems).set({ status, updatedAt: now }).where(inArray(quoteItems.id, under)) }
  await renumber(i.quoteId, from)
  await settleMarkups(i.quoteId)   // (UAT round 2026-11-01 — item 6b) a line on the default takes its new section's
  await sync(i.quoteId)
}

/** Row menu › Section with n item(s) · bulk Group into section · New section: a new section at the first line's place, the lines under it.
    (REG-558) Lines that all sit in one section get a sub-section there; otherwise the section is a top one.
    (S44I, B1 — the team's sections prototype) Lines that all sit in one sub-section are refused with the rule — they went to a new section
    at the END of the quote — and a section made from lines in several places stands right after the top section that holds the first of
    them (in the table's order), not at the end either. A section made inside a section is named "New sub-section" until it is named. */
export async function groupQuoteItems(quoteId: string, ids: string[], name?: string): Promise<QuoteItem | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  try {
    const q = await quoteOf(quoteId)
    await renumberAll(quoteId)   // (REG-662) positions without gaps, so "the end" below is the end
    const all = await linesOf(quoteId)
    const want = (Array.isArray(ids) ? ids : []).filter((x): x is string => typeof x === 'string')
    const level = groupLevel(all, want)
    if (typeof level === 'object') return refuse(level.refused)
    const picked = flattenItems(all).filter((i) => want.includes(i.id) && i.kind === 'item')   // the table's order
    const first = picked[0]
    const parentId = level === 'sub-section' && first ? first.parentId ?? null : null
    const sibs = all.filter((i) => (i.parentId ?? null) === parentId)
    let anchorPos = parentId ? sibs.length : mainEnd(sibs.sort((a, b) => a.position - b.position))
    if (first) {
      if ((first.parentId ?? null) === parentId) anchorPos = first.position
      else { const topId = ancestorIds(all, first.id).at(-1); const top = sibs.find((t) => t.id === topId); if (top) anchorPos = top.position + 1 }
    }
    for (const t of sibs) if (t.position >= anchorPos) await db.update(quoteItems).set({ position: t.position + 1 }).where(eq(quoteItems.id, t.id))
    const now = new Date()
    const id = randomUUID()
    // The group's chip speaks for its lines: it takes the answer they all share (else Pending) and the lines follow it.
    const status = picked.length && picked.every((p) => p.status === picked[0]!.status) ? picked[0]!.status : 'Pending'
    await db.insert(quoteItems).values({ id, quoteId, parentId, kind: 'group', position: anchorPos, name: (str(name, 200) ?? '').trim() || (parentId ? 'New sub-section' : 'New section'), status, qty: 1, costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: 9, visibility: 'visible', collapsed: false, createdAt: now, updatedAt: now })
    for (let k = 0; k < picked.length; k++) await db.update(quoteItems).set({ parentId: id, position: k, status, updatedAt: now }).where(eq(quoteItems.id, picked[k]!.id))
    await renumberAll(quoteId)
    await settleMarkups(quoteId)   // (UAT round 2026-11-01 — item 6b)
    await sync(q.id)
    return seen(await itemOf(id), await sightNow())   // (pending modules S41b-1)
  } catch (e) { return asRefusal(e) }
}

/** Where `moveQuoteItems` puts the rows: inside `parentId` (null = the top of the table) before / after a sibling, first, or last. */
export type MoveTarget = { parentId: string | null; beforeId?: string | null; afterId?: string | null; at?: 'start' | 'end' }
/**
 * (S44I, B1 — the team's sections prototype: the bulk bar's Move to section · Out of the section, and a drag of several ticked lines) Every
 * ticked row moves in ONE write, in the table's order — a row under a ticked section travels with it. `'out'` puts each just after its own
 * section, one level up. REG-558's two levels hold (a section joins only a top section, and only while it has no sub-sections); a row joining a
 * section takes its answer (its status) and — a line — its trade when the section stands for one (Dane UAT 6.11, `tradeOfSection`).
 */
export async function moveQuoteItems(quoteId: string, ids: string[], to: MoveTarget | 'out'): Promise<{ updatedAt: number; amountMinor: number; recategorised: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  try {
    const q = await quoteOf(quoteId)
    const all = await linesOf(q.id)
    const byId = new Map(all.map((i) => [i.id, i]))
    const want = (Array.isArray(ids) ? ids : []).filter((x): x is string => typeof x === 'string' && byId.has(x))
    const keep = new Set(carried(all, want))
    const moving = flattenItems(all).filter((i) => keep.has(i.id))
    if (!moving.length) return refuse('Tick the lines to move')
    if (moving.some((m) => isUnderLine(all, m))) return refuse(UNDER_LINE_RULE)   // (items 3 · 4) a part or a sub-line moves with its line
    const byPos = (a: QuoteItem, b: QuoteItem) => a.position - b.position
    const lists = new Map<string | null, string[]>()
    const listOf = (p: string | null) => { let l = lists.get(p); if (!l) { l = all.filter((i) => (i.parentId ?? null) === p).sort(byPos).map((i) => i.id); lists.set(p, l) } return l }
    const parentOf = new Map<string, string | null>()
    if (to === 'out') {
      const inside = moving.filter((m) => m.parentId)
      if (!inside.length) return refuse('None of the ticked lines is in a section')
      for (const pid of [...new Set(inside.map((m) => m.parentId!))]) {
        const p = byId.get(pid)!
        const rows = inside.filter((m) => m.parentId === pid)
        const src = listOf(pid)
        for (const r of rows) src.splice(src.indexOf(r.id), 1)
        const dest = p.parentId ?? null
        const dst = listOf(dest)
        dst.splice(dst.indexOf(p.id) + 1, 0, ...rows.map((r) => r.id))
        for (const r of rows) parentOf.set(r.id, dest)
      }
    } else {
      const parentId = typeof to?.parentId === 'string' ? to.parentId : null
      const host = parentId ? byId.get(parentId) : null
      if (parentId && (!host || host.kind !== 'group')) return refuse(GONE_SECTION)
      for (const m of moving) {
        if (m.kind !== 'group' || !parentId) continue
        if (parentId === m.id || ancestorIds(all, parentId).includes(m.id)) return refuse('A section can’t go inside itself')
        if (host?.parentId) return refuse('Sections go two levels deep — a section can’t go inside a sub-section')
        if (all.some((x) => x.parentId === m.id && x.kind === 'group')) return refuse('A section that holds sub-sections stays at the top of the table')
        if (m.pricedAfter) return refuse(AFTER_TOP)   // (S44T — call C1, S44I)
      }
      for (const m of moving) { const l = listOf(m.parentId ?? null); l.splice(l.indexOf(m.id), 1) }
      const dst = listOf(parentId)
      let at = parentId ? dst.length : mainEnd(dst.map((x) => byId.get(x)!))
      if (to.at === 'start') at = 0
      else if (to.beforeId && dst.includes(to.beforeId)) at = dst.indexOf(to.beforeId)
      else if (to.afterId && dst.includes(to.afterId)) at = dst.indexOf(to.afterId) + 1
      dst.splice(at, 0, ...moving.map((m) => m.id))
      for (const m of moving) parentOf.set(m.id, parentId)
    }
    const { fetchTrades } = await import('@/lib/settings/queries')
    const trades = (await fetchTrades()).trades
    const now = new Date()
    let recategorised = 0
    await db.transaction(async (tx) => {
      for (const list of lists.values()) for (let k = 0; k < list.length; k++) if (byId.get(list[k]!)!.position !== k || parentOf.has(list[k]!)) await tx.update(quoteItems).set({ position: k }).where(eq(quoteItems.id, list[k]!))
      for (const [id, parentId] of parentOf) {
        const m = byId.get(id)!
        if ((m.parentId ?? null) === parentId) continue
        const host = parentId ? byId.get(parentId)! : null
        const status = host ? host.status : m.status   // a child carries its section's answer; a line leaving keeps its own
        const trade = host && m.kind === 'item' ? tradeOfSection(host, trades) : null
        if (trade && trade !== m.category) recategorised++
        await tx.update(quoteItems).set({ parentId, status, updatedAt: now, ...(trade && trade !== m.category ? { category: trade } : {}) }).where(eq(quoteItems.id, id))
        if (m.kind === 'group') { const under = [...descendantIds(all, [id])].filter((x) => x !== id); if (under.length) await tx.update(quoteItems).set({ status, updatedAt: now }).where(inArray(quoteItems.id, under)) }
      }
    })
    await settleMarkups(q.id)   // (UAT round 2026-11-01 — item 6b) a line on the default takes its new section's (or its new trade's)
    return { ...(await sync(q.id)), recategorised }
  } catch (e) { return asRefusal(e) }
}

/** What a save to My Items did — the row menu's Undo reads it back (REG-653, price book parity Q-09). */
export type SavedToBook = { mode: 'new' | 'update'; item: PriceBookItem; /** the entry the line pointed at before */ prevLink: string | null; /** an update: the item as it was */ previous: PriceBookItem | null }
const fromLine = (i: QuoteItem, cur?: PriceBookItem) => ({
  name: i.name, description: i.description, descriptionHtml: i.descriptionHtml, kind: isItemKind(i.icon) ? i.icon : cur?.kind ?? 'purchase', unit: i.unit ?? cur?.unit ?? 'Pieces',
  costMinor: i.costMinor, markupMinor: i.markupMinor, category: i.category, vendor: i.vendor, link: i.link, thumb: i.thumb,
  markupFollowsTrade: i.markupFrom === 'default',   // (UAT round 2026-11-01 — item 6b) a line on its default keeps following it from the book
})
/** Row menu › Save to My Items: the line becomes a price-book entry (name, description, kind, unit, cost, markup, category, vendor, link,
    photo). (REG-653, price book parity Q-09) On a line that came from an item, `update` writes the line back into that item instead —
    an Owner's or an Admin's — so nothing is duplicated unasked; a new entry is the other, named choice. */
export async function saveItemToPriceBook(itemId: string, mode: 'new' | 'update' = 'new', /** (UAT round 2026-11-01, row 551) a new entry kept as the member's own personal item */ personal = false): Promise<SavedToBook | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const out = await lineReachRefusal(itemId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const i = await itemOf(itemId)
  if (i.kind === 'group') throw new Error('sections are saved with Save to Price book')   // (item 3) a part saves as an item of its own
  /* (REG-652, price book parity Q-04) An Owner's or an Admin's save joins the book; a Designer's is proposed — on their quotes at once, offered to no one else until approved. */
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { newItemStatus, runsBook, BOOK_RULE, isPersonal, itemChangeBlock } = await import('@/lib/company/price-book-rules')
  const v = await fetchViewer()
  if (mode === 'update') {
    const [cur] = i.priceBookItemId ? await db.select().from(priceBookItems).where(eq(priceBookItems.id, i.priceBookItemId)) : []
    /* (UAT round 2026-11-01, row 551) the studio's item is an Owner's or an Admin's to update; a personal item, its maker's */
    if (cur && isPersonal(cur) ? itemChangeBlock(v, cur) : !runsBook(v)) return refuse(cur && isPersonal(cur) ? itemChangeBlock(v, cur)! : BOOK_RULE)
    if (!cur || cur.deletedAt) return refuse('That item is gone from the price book')
    const q = await quoteOf(i.quoteId)
    const { updatePriceBookItem } = await import('@/app/company/price-book-actions')
    const item = await updatePriceBookItem(cur.id, fromLine(i, cur), `Updated from ${q.number}`)
    if ('error' in item) return item
    /* (items 3 · 4) the item keeps what hangs under the line now — its parts and sub-lines, or none */
    { const under = underOfLine(await linesOf(i.quoteId), i); await db.update(priceBookItems).set({ linesJson: under ? JSON.stringify(cleanUnder(under)) : null }).where(eq(priceBookItems.id, cur.id)); item.linesJson = under ? JSON.stringify(cleanUnder(under)) : null }
    await db.update(quoteItems).set({ bookPricedAt: new Date(), priceTypedAt: null }).where(eq(quoteItems.id, i.id))   // (RBI2 — Yash's INV-112) the item now holds this line's figures · (Cut 8) so its price is the book's, not one typed against it
    touch(q.leadId, q.id)
    const s = sightOf(v)   // (pending modules S41b-1) the item, and what it was, as this member may see them
    return { mode, item: bookItemFor(item, s), prevLink: cur.id, previous: bookItemFor(cur, s) }
  }
  const status = newItemStatus(v, personal === true)   // (row 551) a personal item: no proposal, no one else sees it
  const id = await addLineToBook(i, v, status, new Date())
  if (status === 'proposed') await proposeNotice(v.id, [{ id, name: i.name }])
  const q = await quoteOf(i.quoteId)
  touch(q.leadId, q.id)
  const [row] = await db.select().from(priceBookItems).where(eq(priceBookItems.id, id))
  return { mode, item: bookItemFor(row!, sightOf(v)), prevLink: i.priceBookItemId, previous: null }   // (pending modules S41b-1)
}
/** (items 3 · 4) What hangs under a saved line, its words through the house allowlist as every save — and none of the quote's own links. */
const cleanUnder = (u: SavedUnder): SavedUnder => {
  const one = (l: SavedLine): SavedLine => ({ ...l, descriptionHtml: cleanRichHtml(l.descriptionHtml ?? null), nameHtml: narrowNameHtml(cleanRichHtml(l.nameHtml ?? null, 4000)) })
  return { ...(u.partLines?.length ? { partLines: u.partLines.map(one) } : {}), ...(u.subLines?.length ? { subLines: u.subLines.map(one) } : {}) }
}
/** A line becomes a new My Items entry, the line points at it — Save to My Items and the Match review's "Not in My Items yet" share it. */
async function addLineToBook(i: QuoteItem, v: { id: string | null }, status: string, now: Date): Promise<string> {
  const id = randomUUID()
  const under = underOfLine(await linesOf(i.quoteId), i)   // (items 3 · 4) a product saved with its parts and sub-lines
  await db.insert(priceBookItems).values({ id, ...fromLine(i), linesJson: under ? JSON.stringify(cleanUnder(under)) : null, createdAt: now, updatedAt: now, status, createdBy: v.id, updatedBy: v.id })   // (REG-623) the vendor goes with it · (REG-653) the formatted description, the link
  { const { logBookChange } = await import('@/lib/company/price-book-history'); await logBookChange(id, 'created', v.id, null, `Saved from quote line “${i.name}”`, now) }
  await db.update(quoteItems).set({ priceBookItemId: id, bookPricedAt: now /* (RBI2) the item is the line's figures */ }).where(eq(quoteItems.id, i.id))
  return id
}
/** (REG-652) A Designer's new entries wait for an Owner or an Admin: one bell row for them, however many were proposed at once. */
async function proposeNotice(by: string | null, made: { id: string; name: string }[]) {
  if (!made.length) return
  const { notify } = await import('@/lib/notifications/emit'); const { studioRunnerIds } = await import('@/lib/notifications/queries')
  const [me] = by ? await db.select({ name: members.name }).from(members).where(eq(members.id, by)) : []
  const one = made.length === 1 ? made[0]! : null
  await notify('price_book_proposed', await studioRunnerIds(), { title: one ? `${me?.name ?? 'Someone'} proposed “${one.name}” for the Price book` : `${me?.name ?? 'Someone'} proposed ${made.length} items for the Price book`,
    body: one ? 'Approve it, or send it back with a note' : 'Approve each, or send it back with a note', href: one ? `/company/price-book?open=${encodeURIComponent(one.id)}` : '/company/price-book', actorId: by })   // (UX audit V11) the item itself
}

/** What the Match review did — its snackbar and its Undo read it back (pending modules S12). */
export type BookMatchDone = { matched: number; /** the new My Items entries, as the editor's Add Item box lists them */ added: PriceBookItem[]; updatedAt: number; amountMinor: number }
/**
 * (pending modules S12 — card held:price-book, 1.0's auto-match review and its "add to the price book" suggestions) The Items table's *Match lines*
 * review, applied: each ticked match takes its item's cost (the client's price kept) and points at it (lib/quotes/book-fill.ts); each ticked line
 * that is not in My Items becomes a new entry — a Designer's proposed (REG-652), one bell row for the reviewers — and points at it. One object
 * argument; nothing the browser computed is trusted.
 */
export async function matchQuoteLinesToBook(quoteId: string, o: { matches?: { lineId: string; itemId: string }[]; add?: string[] }): Promise<BookMatchDone | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06) a match fills the lines' costs
  const q = await quoteOf(typeof quoteId === 'string' ? quoteId : '')
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { newItemStatus } = await import('@/lib/company/price-book-rules')
  const { writeBookMatches } = await import('@/lib/quotes/book-fill')
  const v = await fetchViewer()
  const matches = Array.isArray(o?.matches) ? o.matches : []
  const add = (Array.isArray(o?.add) ? o.add : []).filter((x): x is string => typeof x === 'string').slice(0, 200)
  if (!matches.length && !add.length) return refuse('Tick the lines to match or to add')
  const matched = await writeBookMatches(q.id, matches, v)
  const made: { id: string; name: string }[] = []
  if (add.length) {
    const status = newItemStatus(v)
    const lines = await db.select().from(quoteItems).where(and(eq(quoteItems.quoteId, q.id), inArray(quoteItems.id, add)))
    const now = new Date()
    for (const [k, i] of lines.entries()) {
      if (i.kind !== 'item' || i.priceBookItemId || matched.includes(i.id)) continue
      made.push({ id: await addLineToBook(i, v, status, new Date(now.getTime() + k)), name: i.name })
    }
    if (status === 'proposed') await proposeNotice(v.id, made)
  }
  const added = (made.length ? await db.select().from(priceBookItems).where(inArray(priceBookItems.id, made.map((x) => x.id))) : []).map((x) => bookItemFor(x, sightOf(v)))   // (pending modules S41b-1)
  if (!matched.length && !added.length) return refuse('Those lines have changed since — open Match lines again')
  if (added.length) revalidatePath('/company/price-book')
  const r = await sync(q.id)
  return { matched: matched.length, added, ...r }
}
/** The review's Undo, after the lines are written back as they were: the entries it added leave My Items again — never one a quote line still
    takes from (it stays, and says so), never one the member may not change (REG-652). */
export async function undoBookAdds(o: { added?: string[] }): Promise<{ removed: number; kept: number; keptIds: string[] } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  const ids = (Array.isArray(o?.added) ? o.added : []).filter((x): x is string => typeof x === 'string').slice(0, 200)
  if (!ids.length) return { removed: 0, kept: 0, keptIds: [] }
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { itemChangeBlock } = await import('@/lib/company/price-book-rules')
  const { priceBookChanges } = await import('@/lib/db/schema')
  const v = await fetchViewer()
  const [items, used] = await Promise.all([
    db.select().from(priceBookItems).where(inArray(priceBookItems.id, ids)),
    db.selectDistinct({ id: quoteItems.priceBookItemId }).from(quoteItems).where(inArray(quoteItems.priceBookItemId, ids)),
  ])
  const taken = new Set(used.map((u) => u.id))
  const gone = items.filter((i) => !taken.has(i.id) && !itemChangeBlock(v, i)).map((i) => i.id)
  if (gone.length) { await db.delete(priceBookChanges).where(inArray(priceBookChanges.itemId, gone)); await db.delete(priceBookItems).where(inArray(priceBookItems.id, gone)) }
  revalidatePath('/company/price-book')
  return { removed: gone.length, kept: ids.length - gone.length, keptIds: ids.filter((x) => !gone.includes(x)) }
}
/** (REG-653, Q-09) Undo on the save's snackbar: a new entry leaves the book again (nothing else used it yet) and the line points where
    it did; an update writes the item's figures back — History keeps both steps. */
export async function undoSaveToPriceBook(lineId: string, saved: { mode: 'new' | 'update'; itemId: string; prevLink: string | null; previous: PriceBookItem | null }): Promise<void | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const out = await lineReachRefusal(lineId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const i = await itemOf(lineId)
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { itemChangeBlock } = await import('@/lib/company/price-book-rules')
  const v = await fetchViewer()
  const [cur] = await db.select().from(priceBookItems).where(eq(priceBookItems.id, saved.itemId))
  if (!cur) return
  const block = itemChangeBlock(v, cur)
  if (block) return refuse(block)
  if (saved.mode === 'update' && saved.previous) {
    const p = saved.previous
    const { updatePriceBookItem } = await import('@/app/company/price-book-actions')
    const u = await updatePriceBookItem(cur.id, { name: p.name, description: p.description, descriptionHtml: p.descriptionHtml, kind: p.kind, unit: p.unit, costMinor: p.costMinor, markupMinor: p.markupMinor, category: p.category, vendor: p.vendor, link: p.link, thumb: p.thumb }, 'Undone')
    if ('error' in u) return u
  } else if (saved.mode === 'new') {
    const others = await db.select({ id: quoteItems.id }).from(quoteItems).where(and(eq(quoteItems.priceBookItemId, cur.id)))
    if (others.some((o) => o.id !== i.id)) return refuse('Another quote line uses it now — it stays in the Price book')
    const { priceBookChanges } = await import('@/lib/db/schema')
    await db.delete(priceBookItems).where(eq(priceBookItems.id, cur.id))
    await db.delete(priceBookChanges).where(eq(priceBookChanges.itemId, cur.id))
    const [back] = saved.prevLink ? await db.select({ id: priceBookItems.id }).from(priceBookItems).where(eq(priceBookItems.id, saved.prevLink)) : []
    await db.update(quoteItems).set({ priceBookItemId: back ? back.id : null }).where(eq(quoteItems.id, i.id))
  }
  const q = await quoteOf(i.quoteId)
  touch(q.leadId, q.id)
  revalidatePath('/company/price-book')
}

/** (RBI2 — Yash's INV-112, REG-5182) Refusals of the drawer's Update this line (invented copy). */
const NOT_FROM_BOOK = 'This line isn’t from the Price book'
const PRICE_FROM_PARTS = 'A line built from parts takes its price from its parts'
/**
 * (RBI2 — Yash's INV-112, REG-5182) The line's drawer › Update this line: the line takes its Price book item's cost and markup as the item has them
 * now — the studio's rounding step on the price (REG-584), the trade's markup for an item that follows it (item 6b) — and the moment it took them.
 * Refused on a confirmed or signed quote (card c06), on a line built from parts (its price is its parts'), and when the item left the book or isn't
 * one the member may pick (REG-652). The real figures are written whoever asks: a member who doesn't see costs takes the book's price whole.
 */
export async function takeBookPrice(lineId: string): Promise<{ updatedAt: number; amountMinor: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedByItem(typeof lineId === 'string' ? lineId : ''); if (lk) return lk }   // (card c06)
  try {
    const i = await itemOf(typeof lineId === 'string' ? lineId : '')
    if (i.kind === 'group' || !i.priceBookItemId) return refuse(NOT_FROM_BOOK)
    if (i.kind === 'item' && builtUp(await linesOf(i.quoteId), i.id)) return refuse(PRICE_FROM_PARTS)
    const [pb] = await db.select().from(priceBookItems).where(eq(priceBookItems.id, i.priceBookItemId))
    const { itemPickable } = await import('@/lib/company/price-book-rules')
    if (!pb || pb.deletedAt || !itemPickable(await fetchViewer(), pb)) return refuse(GONE_ITEM)
    const rules = await fetchQuoteRules()
    const now = new Date()
    /* (Cut 8 — Yash's INV-111) an item with volume tiers gives the price of the tier the line's quantity sits on (⋮ › Price book › Use the tier price
       is this write too) — and the line follows its tiers again: a price typed by hand before is let go */
    const tier = parseTiers(pb.tiersJson).length ? targetOf(await linesOf(i.quoteId), i, pb, await tierContext()) : null
    if (tier?.tier) await db.update(quoteItems).set({ ...tookBook(tier, now), priceTypedAt: null }).where(eq(quoteItems.id, i.id))
    else await db.update(quoteItems).set({
      costMinor: pb.costMinor, markupMinor: roundToStep(pb.costMinor, Math.max(-pb.costMinor, pb.markupMinor), rules.roundStep, i.unit ?? pb.unit), markupPct: null,
      markupFrom: pb.markupFollowsTrade ? 'default' : 'book', rateE4: null, bookPricedAt: now, updatedAt: now, priceTypedAt: null,
    }).where(eq(quoteItems.id, i.id))
    if (pb.markupFollowsTrade && !tier?.tier) await settleMarkups(i.quoteId, [i.id])   // (item 6b) the trade's markup, as a new pick of it lands
    return sync(i.quoteId)
  } catch (e) { return asRefusal(e) }
}

/* ── (REG-566) Saved sections: "Save section to My Items" and "My Sections" in the Add Item popover ── */
/** (items 3 · 4) What hangs under a line, as the Price book keeps it: its parts and its sub-lines, each a saved line of its own. */
function underOfLine(all: QuoteItem[], line: QuoteItem): SavedUnder | null {
  if (line.kind !== 'item') return null
  const kids = all.filter((x) => x.parentId === line.id).sort((a, b) => a.position - b.position)
  const partLines = kids.filter(isPart).map((x) => savedLine(x)), subLines = kids.filter((x) => x.kind === 'item').map((x) => savedLine(x))
  return partLines.length || subLines.length ? { ...(partLines.length ? { partLines } : {}), ...(subLines.length ? { subLines } : {}) } : null
}
/** A saved line's row as it lands under `parentId` — a saved section's lines, and (items 3 · 4) a line's parts and sub-lines. */
function savedRow(l: SavedLine, o: { quoteId: string; parentId: string; position: number; kind?: 'item' | 'part'; status?: QuoteItem['status']; now: Date; roundStep: Awaited<ReturnType<typeof fetchQuoteRules>>['roundStep']; gstPct: number; live: Set<string>
  /** (RBI2 — Yash's INV-119) where the row came from: the Price book (a saved section's id), or the line it lands under's own */ source?: LineSource | null; sourceRef?: string | null }) {
  const linked = l.priceBookItemId && o.live.has(l.priceBookItemId) ? l.priceBookItemId : null
  return {
    source: cleanSource(o.source) ?? 'book', sourceRef: cleanSourceRef(o.sourceRef), bookPricedAt: linked ? o.now : null,   // (RBI2)
    id: randomUUID(), quoteId: o.quoteId, parentId: o.parentId, kind: o.kind ?? 'item', position: o.position, name: l.name, description: l.description, descriptionHtml: l.descriptionHtml, icon: isItemKind(l.icon) ? l.icon : null, thumb: l.thumb ?? null, thumbCount: l.thumb ? Math.max(1, l.thumbCount ?? 1) : 0, status: o.status ?? ('Pending' as const),
    qty: l.qty, unit: l.unit, costMinor: l.costMinor, markupMinor: roundToStep(l.costMinor, Math.max(-l.costMinor, l.markupMinor), o.roundStep, l.unit), discountPct: l.discountPct, gstPct: o.gstPct, room: l.room, category: l.category, section: l.section,
    printAs: isPrintAs(l.printAs) ? l.printAs : null, printAsText: l.printAsText, highlight: isHighlight(l.highlight) ? l.highlight : null, visibility: l.visibility ?? 'visible', collapsed: false,
    optional: l.optional === true, noNumber: l.noNumber === true, rebateMinor: Math.max(0, Math.round(l.rebateMinor ?? 0)), priceBookItemId: linked, createdAt: o.now, updatedAt: o.now,
    vendor: vendorName(l.vendor ?? null), link: l.link ? cleanLink(l.link) ?? null : null,   // (REG-623)
    nameHtml: narrowNameHtml(cleanRichHtml(l.nameHtml ?? null, 4000)),   // (S44I — call C2) through the allowlist, as every save
    /* (UAT round 2026-11-01 — item 6) a saved section brings its lines' client qty, markup rule and supplier's GST; one saved before keeps its amounts */
    qtyText: cleanQtyText(l.qtyText), markupPct: typeof l.markupPct === 'number' ? cleanPct(l.markupPct) : null, markupFrom: isMarkupFrom(l.markupFrom) ? l.markupFrom : 'book', costGst: isCostGst(l.costGst) ? l.costGst : null,
    /* (the pending calls build 2026-11-03 — cards p1-c1 · v1x-part-cents) a line's S$ discount, and a part's rate past the cent (only while the studio's
       rounding step left its price where it was) */
    discountMode: l.discountMode === 'amount' ? 'amount' : 'pct', discountMinor: Math.max(0, Math.round(l.discountMinor ?? 0)),
    rateE4: (o.kind ?? 'item') === PART && typeof l.rateE4 === 'number' && l.rateE4 % 100 !== 0 && roundToStep(l.costMinor, Math.max(-l.costMinor, l.markupMinor), o.roundStep, l.unit) === l.markupMinor ? l.rateE4 : null,
  }
}
/** (items 3 · 4) Lands what hangs under a saved line under `lineId` — its parts first, then its sub-lines. Returns the new rows' ids. */
async function insertUnder(quoteId: string, lineId: string, under: SavedUnder, status: QuoteItem['status'], now: Date, source: LineSource | null = 'book'): Promise<string[]> {
  const [rules, studio] = await Promise.all([fetchQuoteRules(), fetchStudio()])
  const linked = [...(under.partLines ?? []), ...(under.subLines ?? [])].map((l) => l.priceBookItemId).filter((x): x is string => !!x)
  const live = new Set(linked.length ? (await db.select({ id: priceBookItems.id }).from(priceBookItems).where(and(inArray(priceBookItems.id, linked), isNull(priceBookItems.deletedAt), eq(priceBookItems.status, 'live')))).map((r) => r.id) : [])
  const rows = [...(under.partLines ?? []).map((l) => ({ l, kind: PART as 'part' })), ...(under.subLines ?? []).map((l) => ({ l, kind: 'item' as const }))]
    .map(({ l, kind }, k) => savedRow(l, { quoteId, parentId: lineId, position: k, kind, status, now, roundStep: rules.roundStep, gstPct: studio.gstPct, live, source }))
  if (rows.length) await db.insert(quoteItems).values(rows)
  return rows.map((r) => r.id)
}
const savedLine = (i: QuoteItem, all?: QuoteItem[]): SavedLine => ({
  ...(all ? underOfLine(all, i) ?? {} : {}),   // (items 3 · 4) a saved line keeps its parts and sub-lines
  name: i.name, description: i.description, descriptionHtml: i.descriptionHtml, qty: i.qty, unit: i.unit, costMinor: i.costMinor, markupMinor: i.markupMinor, discountPct: i.discountPct, gstPct: i.gstPct,
  room: i.room, category: i.category, section: i.section, printAs: i.printAs, printAsText: i.printAsText, highlight: i.highlight, icon: i.icon,
  vendor: i.vendor, link: i.link,   // (REG-623)
  /* (REG-653, price book parity Q-10 · E-67) hidden or priced-off lines stay so, optional ones stay out of the sums, and the rest travels */
  visibility: isVisibility(i.visibility) ? i.visibility : 'visible', optional: i.optional, noNumber: i.noNumber, rebateMinor: i.rebateMinor, thumb: i.thumb, thumbCount: i.thumbCount, priceBookItemId: i.priceBookItemId,
  nameHtml: i.nameHtml,   // (S44I — call C2)
  qtyText: i.qtyText, markupPct: i.markupPct, markupFrom: i.markupFrom, costGst: i.costGst,   // (UAT round 2026-11-01 — item 6) the client qty, the markup's rule, the supplier's GST
  ...(i.discountMode === 'amount' ? { discountMode: 'amount', discountMinor: i.discountMinor } : {}),   // (the pending calls build 2026-11-03 — card p1-c1)
  ...(typeof i.rateE4 === 'number' ? { rateE4: i.rateE4 } : {}),   // (card v1x-part-cents) a part's rate past the cent travels with it
})
/** (REG-653, Q-10) A section's own marks: one-line print, the sub-total's word, its highlight, its visibility. */
const savedMarks = (g: QuoteItem) => ({ printOneLine: g.printOneLine, printAsText: g.printAsText, highlight: g.highlight, visibility: isVisibility(g.visibility) ? g.visibility : 'visible' as const })
/** Row menu on a section › Save section to My Sections: the section, its lines and its sub-sections, as one reusable block. */
export async function saveSectionToPriceBook(groupId: string, name?: string): Promise<PriceBookSection | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const out = await lineReachRefusal(groupId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  { const lock = await requirePlan('package_creation'); if (lock) return lock }   // (pending modules S19) My Sections are Pro
  /* (REG-652, price book parity Q-03) My Sections are the Owners' and Admins'. */
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { runsBook, SECTION_RULE } = await import('@/lib/company/price-book-rules')
  const v = await fetchViewer()
  if (!runsBook(v)) return refuse(SECTION_RULE)
  const g = await itemOf(groupId)
  if (g.kind !== 'group') throw new Error('not a section')
  const all = await linesOf(g.quoteId)
  const kids = all.filter((i) => i.parentId === g.id).sort((a, b) => a.position - b.position)
  const body: SavedSection = cleanSectionHtml({   // (S44Q, triage §12.1) the words travel through the allowlist
    name: (str(name, 200) ?? '').trim() || g.name, description: g.description, descriptionHtml: g.descriptionHtml, ...savedMarks(g),
    lines: kids.filter((k) => k.kind === 'item').map((k) => savedLine(k, all)),   // (items 3 · 4) each with its parts and sub-lines
    /* (S44I — UAT row 316) an empty sub-section is left out: it never prints, and every quote that took the section got it as clutter */
    subs: kids.filter((k) => k.kind === 'group').map((s) => ({ name: s.name, description: s.description, descriptionHtml: s.descriptionHtml, ...savedMarks(s), lines: all.filter((i) => i.parentId === s.id && i.kind === 'item').sort((a, b) => a.position - b.position).map((k) => savedLine(k, all)) })).filter((s) => s.lines.length > 0),
  })
  const now = new Date()
  const id = randomUUID()
  const q = await quoteOf(g.quoteId)
  // (REG-619, parity Q-27) The section remembers the property type of the quote it came from, as 1.0's packages took the lead's.
  const propertyType = q.propertyType && isKnownPropertyType((await fetchPropertyTypes()).types, q.propertyType) ? q.propertyType : null   // (UAT round 2026-11-02, row 655) the studio's own list
  await db.insert(priceBookSections).values({ id, name: body.name, description: g.description, linesJson: JSON.stringify(body), propertyType, createdAt: now, updatedAt: now, createdBy: v.id, updatedBy: v.id })
  touch(q.leadId, q.id)
  const [row] = await db.select().from(priceBookSections).where(eq(priceBookSections.id, id))
  return sectionFor(row!, sightOf(v), parseSavedSection)   // (pending modules S41b-1)
}
/** The Add Item popover › My Sections › a pick: the saved section lands whole — after `afterId` at the top, else at the end. */
export async function insertPriceBookSection(quoteId: string, sectionId: string, place: { afterId?: string | null } = {}): Promise<QuoteItem | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  { const lock = await requirePlan('package_creation'); if (lock) throw new Error(lock.error) }   // (pending modules S19) My Sections are Pro
  const q = await quoteOf(quoteId)
  const [row] = await db.select().from(priceBookSections).where(eq(priceBookSections.id, sectionId))
  if (!row || row.deletedAt) throw new Error('saved section not found')   // (REG-653, Q-11) a page opened before the delete still lists it
  const read = parseSavedSection(row.linesJson)
  if (!read) throw new Error('saved section unreadable')
  const body = cleanSectionHtml(read)   // (S44Q, triage §12.1) a section saved before the allowlist lands clean
  const top = await renumber(quoteId, null)
  let position = mainEnd(top)
  if (place.afterId) { const idx = top.findIndex((s) => s.id === place.afterId); if (idx >= 0) position = idx + 1 }
  const now = new Date()
  const id = randomUUID()
  const [rules, studio] = await Promise.all([fetchQuoteRules(), fetchStudio()])   // (REG-584) · (REG-653, Q-10 · E-69) the studio's GST rate, not the one the section was saved with
  /* (REG-653, Q-10) a line keeps its link to My Items only while that item is still live in the book */
  const linked = [...body.lines, ...body.subs.flatMap((s) => s.lines)].flatMap((l) => [l, ...(l.partLines ?? []), ...(l.subLines ?? [])]).map((l) => l.priceBookItemId).filter((x): x is string => !!x)
  const live = new Set(linked.length ? (await db.select({ id: priceBookItems.id }).from(priceBookItems).where(and(inArray(priceBookItems.id, linked), isNull(priceBookItems.deletedAt), eq(priceBookItems.status, 'live')))).map((r) => r.id) : [])
  const line = (l: SavedLine, parentId: string, k: number) => savedRow(l, { quoteId, parentId, position: k, now, roundStep: rules.roundStep, gstPct: studio.gstPct, live, sourceRef: sectionId })   // (RBI2) from the Price book's section
  /* (items 3 · 4) a line saved with its parts and sub-lines brings them back, under it */
  const withUnder = (l: SavedLine, parentId: string, k: number) => {
    const row = line(l, parentId, k)
    const under = [...(l.partLines ?? []).map((x) => ({ x, kind: PART as 'part' })), ...(l.subLines ?? []).map((x) => ({ x, kind: 'item' as const }))]
    return [row, ...under.map(({ x, kind }, j) => savedRow(x, { quoteId, parentId: row.id, position: j, kind, now, roundStep: rules.roundStep, gstPct: studio.gstPct, live, sourceRef: sectionId }))]
  }
  const marks = (g: { printOneLine?: boolean; printAsText?: string | null; highlight?: string | null; visibility?: string }) => ({ printOneLine: g.printOneLine === true, printAsText: g.printAsText ?? null, highlight: isHighlight(g.highlight) ? g.highlight : null, visibility: g.visibility && isVisibility(g.visibility) ? g.visibility : 'visible' })
  await db.transaction(async (tx) => {
    for (const s of top) if (s.position >= position) await tx.update(quoteItems).set({ position: s.position + 1 }).where(eq(quoteItems.id, s.id))
    await tx.insert(quoteItems).values({ id, quoteId, parentId: null, kind: 'group', position, name: body.name, description: body.description, descriptionHtml: body.descriptionHtml, status: 'Pending', qty: 1, costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: studio.gstPct, ...marks(body), collapsed: false, priceBookItemId: sectionId, source: 'book', sourceRef: sectionId, createdAt: now, updatedAt: now })   // (RBI2) from the Price book · (REG-594) the section it came from — the Price book's "Used in n quotes"
    let k = 0
    for (const l of body.lines) await tx.insert(quoteItems).values(withUnder(l, id, k++))
    for (const s of body.subs) {
      if (!s.lines.length) continue   // (S44I — row 316) a sub-section saved empty before this rule never lands
      const sid = randomUUID()
      await tx.insert(quoteItems).values({ id: sid, quoteId, parentId: id, kind: 'group', position: k++, name: s.name, description: s.description, descriptionHtml: s.descriptionHtml, status: 'Pending', qty: 1, costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: studio.gstPct, ...marks(s), collapsed: false, source: 'book', sourceRef: sectionId, createdAt: now, updatedAt: now })   // (RBI2)
      let j = 0
      for (const l of s.lines) await tx.insert(quoteItems).values(withUnder(l, sid, j++))
    }
    await tx.update(priceBookSections).set({ lastUsedAt: now }).where(eq(priceBookSections.id, sectionId))
  })
  await settleMarkups(quoteId)   // (UAT round 2026-11-01 — item 6b) its lines on the default take this quote's defaults
  await renumber(quoteId, null)
  await sync(q.id)
  return seen(await itemOf(id), await sightNow())   // (pending modules S41b-1)
}

/** A stamp sent back from the browser (a Date, or what JSON made of one), as a date — or none. */
const dateOf = (v: unknown): Date | null => { if (v == null) return null; const d = v instanceof Date ? v : new Date(v as string | number); return Number.isFinite(d.getTime()) ? d : null }
/** Undo / redo: the editor keeps snapshots of the lines and writes one back whole. */
export async function replaceQuoteItems(quoteId: string, items: QuoteItem[]): Promise<{ updatedAt: number; amountMinor: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06) an undo / redo is a write of every line
  const q = await quoteOf(quoteId)
  const now = new Date()
  /* (pending modules S41b-1) A snapshot from a member who doesn't see costs carries each line's price with its cost folded in: every line is
     written with its stored cost (the line as it is now, else the cost kept when it was deleted, else its My Items entry's), its price as sent;
     a rebate from anyone but an Owner is the stored one. A line the snapshot drops keeps its cost for an Undo of this one. */
  const sight = await sightNow()
  const before = await linesOf(quoteId)
  const incomingIds = items.map((i) => (typeof i?.id === 'string' ? i.id : '')).filter(Boolean)
  const kept = (!sight.costs || !sight.rebate) ? await keptCostsOf(incomingIds) : new Map<string, { costMinor: number; markupMinor: number; rebateMinor: number }>()
  const bookIds = !sight.costs ? [...new Set(items.map((i) => i?.priceBookItemId).filter((x): x is string => typeof x === 'string'))] : []
  const book = bookIds.length ? await db.select({ id: priceBookItems.id, costMinor: priceBookItems.costMinor, markupMinor: priceBookItems.markupMinor }).from(priceBookItems).where(inArray(priceBookItems.id, bookIds)) : []
  const storedOf = (i: QuoteItem) => {
    const live = before.find((b) => b.id === i.id)
    if (live) return live
    const k = kept.get(i.id)
    if (k) return k
    const b = i.priceBookItemId ? book.find((x) => x.id === i.priceBookItemId) : undefined
    return b ? { ...b, rebateMinor: 0 } : null
  }
  if (!sight.costs || !sight.rebate) items = items.map((i) => (i && typeof i === 'object' && i.kind !== 'group' ? withKeptCost({ ...i, costMinor: Number(i.costMinor) || 0, markupMinor: Number(i.markupMinor) || 0, rebateMinor: Number(i.rebateMinor) || 0 }, storedOf(i), sight) : i))
  await keepCosts(before.filter((b) => !incomingIds.includes(b.id)))
  const ids = new Set(items.map((i) => i.id))
  const used = new Set<string>()
  // (REG-417) Every row is validated BEFORE the table is touched, and the delete + inserts run as ONE transaction — a bad
  // snapshot must never leave the quote with half its lines (REG-286: "atomic: no window with the rows deleted").
  const values = items.map((i) => {
    const set = cleanPatch(i)
    let id = typeof i.id === 'string' && i.id.length > 0 && i.id.length <= 64 ? i.id : randomUUID()
    if (used.has(id)) id = randomUUID()
    used.add(id)
    const c = i.createdAt instanceof Date ? i.createdAt : new Date(i.createdAt as unknown as string | number)
    return {
      id, quoteId,
      parentId: i.parentId && ids.has(i.parentId) ? i.parentId : null, kind: i.kind === 'group' ? 'group' as const : i.kind === PART ? PART as 'part' : 'item' as const,   // (item 3) a part stays a part (sync makes the tree legal)
      position: Math.round(num(i.position, 0, 100000, 0)), name: set.name ?? 'Item', description: set.description ?? null, descriptionHtml: set.descriptionHtml ?? null,
      thumb: set.thumb ?? null, thumbCount: set.thumbCount ?? 0, icon: set.icon ?? null, status: set.status ?? 'Pending', qty: set.qty ?? 1,
      unit: set.unit ?? null, costMinor: set.costMinor ?? 0, markupMinor: Math.max(-(set.costMinor ?? 0), set.markupMinor ?? 0), discountPct: set.discountPct ?? 0, gstPct: set.gstPct ?? 9,
      room: set.room ?? null, category: set.category ?? null, section: set.section ?? null, visibility: set.visibility ?? 'visible', collapsed: set.collapsed ?? false,
      optional: set.optional ?? false, printAs: set.printAs ?? null, printAsText: set.printAsText ?? null, highlight: set.highlight ?? null, noNumber: set.noNumber ?? false,
      /* (parity §8.2 · E-32, REG-623) Undo used to write a line back without these four — a section lost its one-line print, a line its rebate. */
      printOneLine: set.printOneLine ?? false, rebateMinor: set.rebateMinor ?? 0, vendor: set.vendor ?? null, link: set.link ?? null,
      /* (S44T — calls C1 · C2) Undo writes a section back priced after the contract, and a name back with its emphasis */
      pricedAfter: i.kind === 'group' && !(i.parentId && ids.has(i.parentId)) && i.pricedAfter === true, nameHtml: set.nameHtml ?? null,   // (S44I — call C2) through the allowlist and narrowed to a name's marks, as every save
      /* (UAT round 2026-11-01 — item 6) Undo writes back the client qty, the markup's rule and the supplier's GST; a member who doesn't see costs
         was never sent the rule, so the stored one stays while the price is the stored price */
      qtyText: set.qtyText ?? null, costGst: sight.costs ? set.costGst ?? null : before.find((b) => b.id === i.id)?.costGst ?? null, ...keptRule(i, set),
      qtyRef: set.qtyRef ?? null,   // (UAT round 2026-11-01, wave B — item 2) Undo writes a line back with its link to the home's areas
      optionalMinor: i.kind === 'item' ? set.optionalMinor ?? null : null,   // (Cut 9) Undo writes a line back with its Optional figure
      ...keptSecond(i, set),   // (wave C — item 1) Undo writes a line back with its second grade
      /* (the pending calls build 2026-11-03 — cards p1-c1 · v1x-part-cents) Undo writes a line back with its S$ discount, and a part with its rate past
         the cent — a member who doesn't see costs was sent the price only, so the part keeps the rate stored */
      discountMode: set.discountMode ?? 'pct', discountMinor: set.discountMinor ?? 0,
      rateE4: i.kind !== PART ? null : sight.costs ? (typeof set.rateE4 === 'number' && set.rateE4 % 100 !== 0 ? set.rateE4 : null) : before.find((b) => b.id === i.id)?.rateE4 ?? null,
      priceBookItemId: typeof i.priceBookItemId === 'string' ? i.priceBookItemId : null,
      /* (RBI2 — Yash's INV-119 · INV-112) Undo writes a line back with where it came from and when it took its Price book price */
      source: cleanSource(i.source), sourceRef: cleanSourceRef(i.sourceRef), bookPricedAt: typeof i.priceBookItemId === 'string' ? dateOf(i.bookPricedAt) : null,
      priceTypedAt: typeof i.priceBookItemId === 'string' ? dateOf(i.priceTypedAt) : null,   // (Cut 8 — Yash's INV-111) a price typed by hand stays typed after an Undo
      createdAt: Number.isFinite(c.getTime()) ? c : now, updatedAt: now,
    }
  })
  /* (wave C — item 1) the second grade as sent — or, from a member who doesn't see costs, its stored cost with the price they sent */
  function keptSecond(i: QuoteItem, set: ReturnType<typeof cleanPatch>): { cost2Minor: number | null; markup2Minor: number | null; markup2Pct: number | null } {
    if (typeof set.cost2Minor !== 'number') return { cost2Minor: null, markup2Minor: null, markup2Pct: null }
    if (sight.costs) return { cost2Minor: set.cost2Minor, markup2Minor: set.markup2Minor ?? null, markup2Pct: set.markup2Pct ?? null }
    const b = before.find((x) => x.id === i.id)
    const c2 = b?.cost2Minor ?? storedOf(i)?.costMinor ?? 0
    const price2 = set.cost2Minor + (set.markup2Minor ?? 0)
    const same = !!b && typeof b.cost2Minor === 'number' && b.cost2Minor + (b.markup2Minor ?? 0) === price2
    return { cost2Minor: c2, markup2Minor: price2 - c2, markup2Pct: same ? b!.markup2Pct : null }
  }
  function keptRule(i: QuoteItem, set: ReturnType<typeof cleanPatch>): { markupPct: number | null; markupFrom: string | null } {
    if (sight.costs) return { markupPct: set.markupPct ?? null, markupFrom: set.markupFrom ?? null }
    const b = before.find((x) => x.id === i.id)
    const minor = Math.max(-(set.costMinor ?? 0), set.markupMinor ?? 0)
    return b && b.markupMinor === minor ? { markupPct: b.markupPct, markupFrom: b.markupFrom } : { markupPct: null, markupFrom: b ? 'own' : null }
  }
  await db.transaction(async (tx) => {
    await tx.delete(quoteItems).where(eq(quoteItems.quoteId, quoteId))
    for (let at = 0; at < values.length; at += 50) await tx.insert(quoteItems).values(values.slice(at, at + 50))
  })
  /* (Cut 8 — Yash's INV-111) a member who doesn't see costs sent each line's price alone: a line back on a volume tier's price takes that tier's
     own cost again (the stored cost the snapshot was written with may be another tier's) */
  if (!sight.costs) await settleTiers(quoteId, values.filter((v) => v.priceBookItemId).map((v) => v.id), 'align', { costs: false })
  return sync(q.id)
}

export type PricingPatch = { additionalDiscountMode?: 'pct' | 'amount'; additionalDiscountValue?: number; gstEnabled?: boolean; issuingEntity?: string | null; /** (REG-559) the named discounts, whole */ discounts?: NamedDiscount[]
  /** (the pending calls build 2026-11-03 — card p1-c13) the grand total rounded to a step (whole dollars) and a way; a null step = not rounded */
  totalRoundStep?: number | null; totalRoundMode?: string | null }
/** The totals card (1271:36761): Additional Discount (% | S$), the named discounts (REG-559), the GST switch, the Issuing Entity. */
export async function updateQuotePricing(quoteId: string, patch: PricingPatch): Promise<{ updatedAt: number; amountMinor: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06) the discounts, the GST, the rounding — the totals the client agreed
  const q = await quoteOf(quoteId)
  /* (S44I — S43D's NB-06, 1.0's INV-051) A quote a project bills from keeps its issuing entity: the project's invoices are issued from it */
  if (patch.issuingEntity !== undefined && (patch.issuingEntity ?? null) !== (q.issuingEntity ?? null)) {
    const { billsProjectOf } = await import('@/lib/quotes/bills-project')
    const bills = await billsProjectOf(q)
    if (bills) return refuse(bills.rule)
  }
  const set: Partial<typeof quotes.$inferInsert> = {}
  const mode = patch.additionalDiscountMode !== undefined ? (patch.additionalDiscountMode === 'amount' ? 'amount' : 'pct') : q.additionalDiscountMode
  if (patch.additionalDiscountMode !== undefined) set.additionalDiscountMode = mode
  if (patch.additionalDiscountValue !== undefined || patch.additionalDiscountMode !== undefined) {
    // (REG-417) The stored value is the applied value: % never above 100, S$ never above the subtotal — the card must not
    // show a figure the maths ignores.
    const raw = patch.additionalDiscountValue !== undefined ? num(patch.additionalDiscountValue, 0, 1e9, 0) : q.additionalDiscountValue
    const max = mode === 'pct' ? 100 : quoteTotals(await linesOf(quoteId), q).subtotalMinor / 100
    set.additionalDiscountValue = Math.min(raw, max)
  }
  if (patch.discounts !== undefined) {
    const clean = patch.discounts.slice(0, 10).map((d) => ({ id: str(d.id, 40) || randomUUID(), label: (str(d.label, 60) ?? '').trim(), mode: d.mode === 'amount' ? 'amount' as const : 'pct' as const, value: num(d.value, 0, d.mode === 'amount' ? 1e9 : 100, 0) }))
    set.discountsJson = clean.length ? JSON.stringify(clean) : null
  }
  if (patch.gstEnabled !== undefined) set.gstEnabled = !!patch.gstEnabled
  if (patch.issuingEntity !== undefined) set.issuingEntity = patch.issuingEntity === null ? null : (str(patch.issuingEntity, 120)?.trim() || null)
  /* (card p1-c13) Round prices › The grand total: one of the steps, nearest · up · down — or none (Undo, the totals card's remove) */
  if (patch.totalRoundStep !== undefined) { const st = cleanTotalStep(patch.totalRoundStep); set.totalRoundStep = st; set.totalRoundMode = st ? (isTotalRoundMode(patch.totalRoundMode) ? patch.totalRoundMode : 'nearest') : null }
  await db.update(quotes).set(set).where(eq(quotes.id, quoteId))
  return sync(quoteId)
}

export type ItemsPrefsPatch = { itemsView?: string; itemsDensity?: string; itemsColumns?: ColumnSettings; itemsLabels?: ItemLabels }
/** View by · density · column settings · the labels the studio adds (Add Category / Add Section label). */
export async function updateItemsPrefs(quoteId: string, patch: ItemsPrefsPatch): Promise<void | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const no2 = await quoteEditRefusal(quoteId); if (no2) return no2 }   // (Cut 8 — rbh2) a quote gone, archived or out of reach answers its rule
  const q = await quoteOf(quoteId)
  const set: Partial<typeof quotes.$inferInsert> = {}
  if (patch.itemsView !== undefined) { if (!isItemsView(patch.itemsView)) throw new Error('bad view'); set.itemsView = patch.itemsView }
  if (patch.itemsDensity !== undefined) { if (!isDensity(patch.itemsDensity)) throw new Error('bad density'); set.itemsDensity = patch.itemsDensity }
  if (patch.itemsColumns !== undefined) set.itemsColumns = JSON.stringify(parseColumns(JSON.stringify(patch.itemsColumns)))
  if (patch.itemsLabels !== undefined) set.itemsLabels = JSON.stringify(parseLabels(JSON.stringify(patch.itemsLabels)))
  await db.update(quotes).set(set).where(eq(quotes.id, quoteId))
  touch(q.leadId, quoteId)
}

/** The quote's lines as stored — the editor reloads them after structural edits (duplicate, group, re-parent). (pending modules S41b-1) As the
    member may see them. */
export async function listQuoteItems(quoteId: string): Promise<QuoteItem[]> {
  if (await offDesk()) return []   // (S44Z) the editors' role rule: a list read answers nothing, as Who sees leads' below
  const v = await fetchViewer()
  await quoteOf(quoteId)
  /* (pending modules S41b-1 — found on the way) Who sees leads: a quote's lines, read by its id alone — (Cut 9 2026-11-07 — G1) and while it waits on this member's answer */
  if (!(await (await import('@/lib/quotes/review-reach')).quoteReachOf(v, quoteId))) return []
  const s = sightOf(v)
  return (await linesOf(quoteId)).map((l) => seen(l, s))
}

/**
 * (S44T — call C1, as recommended, his UAT ask 2026-10-15; UAT rows 277 · 278 · 280 · 281 · 317 · 318 — Dyel's Estimation Direct) A section's
 * ⋮ › Priced after the contract: the section's work is estimated now and priced once the contract is signed. It leaves the quote's total, its
 * payment split and its margin; the print shows it after the main items as its own part; the client's pages call it an estimate. Marked, the
 * section moves to the end of the table, where the marked ones gather. A section at the top only — a sub-section follows its section — and
 * never on a variation order (it is priced in full).
 */
export async function setSectionPricedAfter(itemId: string, on: boolean): Promise<{ updatedAt: number; amountMinor: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedByItem(itemId); if (lk) return lk }   // (card c06)
  const i = await itemOf(itemId)
  if (i.kind !== 'group' || i.parentId) return refuse('Only a section at the top of the table can be priced after the contract')
  const q = await quoteOf(i.quoteId)
  if (q.kind === 'variation') return refuse('A variation order is priced in full — it has no work priced after the contract')
  if (!!i.pricedAfter === !!on) return sync(i.quoteId)
  await db.update(quoteItems).set({ pricedAfter: !!on, updatedAt: new Date() }).where(eq(quoteItems.id, itemId))
  if (on) {   // to the end of the table, after the sections already marked
    const top = await renumber(i.quoteId, null)
    const rest = top.filter((t) => t.id !== itemId)
    const order = [...rest, top.find((t) => t.id === itemId)!]
    for (let k = 0; k < order.length; k++) if (order[k]!.position !== k) await db.update(quoteItems).set({ position: k }).where(eq(quoteItems.id, order[k]!.id))
  }
  return sync(i.quoteId)
}

/**
 * (UAT round 2026-11-01 — item 6b, row 613 "a markup input field per category … allowing manual overrides per line"; Urban Home's Q-B3) A
 * section's own markup for this quote, typed "33%" or "×1.33" — or `null`, back to its trade's default. The lines on the default follow it, and
 * so do lines from before this round (they never had a rule — the designer now gives them one); a line a designer changed, or a Price book
 * item's own, keeps its markup. Answers how many followed and how many kept theirs (the snackbar says so; Undo is the editor's snapshot).
 */
export async function setSectionMarkup(groupId: string, typed: string | null): Promise<{ updatedAt: number; amountMinor: number; followed: number; kept: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z)
  { const lk = await lockedByItem(groupId); if (lk) return lk }   // (card c06)
  if (!(await sightNow()).costs) return refuse('Only a member who sees costs sets a markup')
  let g: QuoteItem
  try { g = await itemOf(groupId) } catch (e) { return asRefusal(e) }
  if (g.kind !== 'group') return refuse(GONE_SECTION)
  const read = typed === null || !typed.trim() ? null : parseMarkup(typed)
  if (read === undefined || (read && !('pct' in read))) return refuse('A section’s markup is a share of the cost — type 33% or ×1.33')
  const pct = read ? cleanPct(read.pct) : null
  const all = await linesOf(g.quoteId)
  const under = [...descendantIds(all, [groupId])].map((id) => all.find((x) => x.id === id)!).filter((x) => x && x.kind === 'item')
  const follow = under.filter((l) => l.markupFrom === 'default' || l.markupFrom === null)
  const now = new Date()
  await db.update(quoteItems).set({ markupPct: pct, updatedAt: now }).where(eq(quoteItems.id, groupId))
  if (follow.length) await db.update(quoteItems).set({ markupFrom: 'default', updatedAt: now }).where(inArray(quoteItems.id, follow.map((l) => l.id)))
  await settleMarkups(g.quoteId, follow.map((l) => l.id))
  return { ...(await sync(g.quoteId)), followed: follow.length, kept: under.length - follow.length }
}

/* ── (UAT round 2026-11-01, wave C — item 1: rows 412 · 614 · 615 · 499 · 590 · 513 · 580, Urban Home's Q-N5; his option B and answer a) ── */

/** What switching two grades off took away, so Undo puts it back: the quote's offer and each row's second figures. */
export type GradesUndo = { grades: QuoteGrades; seconds: { id: string; cost2Minor: number | null; markup2Minor: number | null; markup2Pct: number | null }[] }
export type GradesChange = { on: true; /** this quote's names, noun and trades (Change grades); absent = the studio's rule as it is */ grades?: QuoteGrades; /** Undo of switching off */ restore?: GradesUndo } | { on: false }
/**
 * The Items card's *Offer two grades* — and *Change grades*, and switching them off. On: the quote takes the studio's names and graded trades
 * (Settings › Quotes & pricing › Two grades) or this quote's own; every priced row in a graded trade gets a second cost and price, a copy of its
 * first grade's. Off: the second grade's figures go — the answer carries them for the snackbar's Undo. Offered only while the studio's rule is
 * on and the quote has lines in a graded trade; never on a variation order (priced in the grade the client chose), never once the client chose.
 */
export async function setQuoteGrades(quoteId: string, change: GradesChange): Promise<{ updatedAt: number; amountMinor: number; amount2Minor?: number | null; items: QuoteItem[]; grades: QuoteGrades | null; undo?: GradesUndo } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  let q: typeof quotes.$inferSelect
  try { q = await quoteOf(quoteId) } catch (e) { return asRefusal(e) }
  if (q.kind === 'variation') return refuse(GRADES_VO_RULE)
  if (pickOf(q)) return refuse(GRADES_PICKED_RULE)
  const sight = await sightNow()
  const lines = await linesOf(quoteId)
  let undo: GradesUndo | undefined
  if (!change.on) {
    const was = gradesOf(q)
    if (!was) return { ...(await sync(quoteId)), items: (await linesOf(quoteId)).map((l) => seen(l, sight)), grades: null }
    undo = { grades: was, seconds: lines.filter((l) => l.cost2Minor != null).map((l) => ({ id: l.id, cost2Minor: l.cost2Minor, markup2Minor: l.markup2Minor, markup2Pct: l.markup2Pct })) }
    await db.update(quotes).set({ gradesJson: null, amount2Minor: null }).where(eq(quotes.id, quoteId))
  } else {
    const rule = await fetchTwoGrades()
    if (!rule.on) return refuse(GRADES_OFF_RULE)
    const want = change.restore?.grades ?? change.grades ?? quoteGradesOf(rule)
    const clean: QuoteGrades = { names: [want.names[0], want.names[1]], noun: want.noun, trades: want.trades }
    const problem = twoGradesProblem({ on: true, ...clean })
    if (problem) return refuse(problem)
    const { fetchTrades } = await import('@/lib/settings/queries')
    const trades = (await fetchTrades()).trades
    if (!lines.some((l) => inGradedTrade(lines, l, clean, trades))) return refuse(GRADES_NONE_RULE)
    await db.update(quotes).set({ gradesJson: gradesJson(clean) }).where(eq(quotes.id, quoteId))
    /* Undo of switching off: each row's second figures as they were (the rows still there) — a member who doesn't see costs never had them sent */
    if (change.restore && sight.costs) {
      const ids = new Set(lines.map((l) => l.id))
      for (const r of change.restore.seconds.slice(0, 2000)) if (ids.has(r.id)) await db.update(quoteItems).set(cleanPatch({ cost2Minor: r.cost2Minor, markup2Minor: r.markup2Minor, markup2Pct: r.markup2Pct })).where(eq(quoteItems.id, r.id))
    }
  }
  const out = await sync(quoteId)
  const after = await quoteOf(quoteId)
  return { ...out, items: (await linesOf(quoteId)).map((l) => seen(l, sight)), grades: gradesOf(after), ...(undo && sight.costs ? { undo } : undo ? { undo: { grades: undo.grades, seconds: [] } } : {}) }
}


/* ── (the pending calls build 2026-11-03 — card v1-contractor-per-category; 1.0 f32987f83, quote-sections' contractor; Urban Home row 501) One
   vendor for a whole trade on the quote. In View by: Trade the trade's row takes a vendor like a line's: every line of that trade with no vendor
   of its own takes it, as one step with Undo, and a line of that trade added later on this quote takes it too (`quotes.trade_vendors_json`). Its
   GST on cost then reads from the vendor (REG-3873) — a line's own vendor or GST choice is never touched. Internal: never printed, never on a
   client page; refused for a member who doesn't see costs (the Vendor column is theirs to see, never to set for a trade). ── */
/** A line with no vendor of its own, in a trade the quote has a vendor for, takes it. */
async function followTradeVendors(q: { id: string; tradeVendorsJson: string | null }, ids: string[]) {
  const map = parseTradeVendors(q.tradeVendorsJson)
  if (!Object.keys(map).length || !ids.length) return
  const all = await linesOf(q.id)
  const want = new Set(ids)
  for (const l of all) {
    if (!want.has(l.id) || l.kind !== 'item' || l.vendor) continue
    const trade = bucketTradeOf(all, l)
    const v = trade ? map[trade.toLowerCase()] : undefined
    if (v) await db.update(quoteItems).set({ vendor: v }).where(eq(quoteItems.id, l.id))
  }
}
export type TradeVendorUndo = { trade: string; was: string | null; filled: string[]; vendor: string | null }
/** The trade's row › Vendor: `vendor` for every line of `trade` with none (null = the trade's vendor cleared — the lines keep theirs). Answers the
    lines it filled, for the snackbar's Undo. */
export async function setTradeVendor(quoteId: string, o: { trade: string; vendor: string | null }): Promise<{ updatedAt: number; amountMinor: number; filled: string[]; undo: TradeVendorUndo } | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  if (!(await sightNow()).costs) return refuse('Only a member who sees costs sets a trade’s vendor')   // (invented copy) the internal columns' rule (S41b-1)
  try {
    const q = await quoteOf(quoteId)
    const trade = (str(o?.trade, 60) ?? '').trim()
    if (!trade) return refuse('Pick a trade first')   // (invented copy)
    const vendor = o.vendor === null ? null : vendorName(o.vendor)
    const map = parseTradeVendors(q.tradeVendorsJson)
    const key = trade.toLowerCase()
    const was = map[key] ?? null
    if (vendor) map[key] = vendor; else delete map[key]
    const all = await linesOf(quoteId)
    const filled = vendor ? all.filter((l) => l.kind === 'item' && !l.vendor && bucketTradeOf(all, l)?.toLowerCase() === key).map((l) => l.id) : []
    const now = new Date()
    await db.transaction(async (tx) => {
      await tx.update(quotes).set({ tradeVendorsJson: tradeVendorsJson(map) }).where(eq(quotes.id, quoteId))
      if (filled.length) await tx.update(quoteItems).set({ vendor, updatedAt: now }).where(inArray(quoteItems.id, filled))
    })
    const r = await sync(quoteId)
    return { ...r, filled, undo: { trade, was, filled, vendor } }
  } catch (e) { return asRefusal(e) }
}
/** The snackbar's Undo: the trade's vendor as it was, and the lines it filled empty again — only those still holding it. */
export async function undoTradeVendor(quoteId: string, undo: TradeVendorUndo): Promise<{ updatedAt: number; amountMinor: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  if (!(await sightNow()).costs) return refuse('Only a member who sees costs sets a trade’s vendor')
  try {
    const q = await quoteOf(quoteId)
    const map = parseTradeVendors(q.tradeVendorsJson)
    const key = (str(undo?.trade, 60) ?? '').trim().toLowerCase()
    if (!key) return refuse('Pick a trade first')
    const was = typeof undo.was === 'string' ? vendorName(undo.was) : null
    if (was) map[key] = was; else delete map[key]
    const ids = (Array.isArray(undo.filled) ? undo.filled : []).filter((x): x is string => typeof x === 'string').slice(0, 2000)
    const vendor = typeof undo.vendor === 'string' ? undo.vendor : null
    await db.transaction(async (tx) => {
      await tx.update(quotes).set({ tradeVendorsJson: tradeVendorsJson(map) }).where(eq(quotes.id, quoteId))
      if (ids.length && vendor) await tx.update(quoteItems).set({ vendor: null, updatedAt: new Date() }).where(and(eq(quoteItems.quoteId, quoteId), inArray(quoteItems.id, ids), eq(quoteItems.vendor, vendor)))
    })
    return sync(quoteId)
  } catch (e) { return asRefusal(e) }
}

/* ── (RBI1 — Yash's INV-110 · 116, built in 2.0 on Vicky's word 2026-11-05; REG-5140…) a trade on this quote, from its bucket's ⋮ ─────────── */

/** (B4) The lump sum's undo is the table's own (`replaceQuoteItems` with the lines as they were) — the answer names what it wrote. */
export type LumpSumDone = { updatedAt: number; amountMinor: number; id: string; created: boolean; packaged: string[] }
/**
 * (B4 — INV-110) A trade priced as one lump sum, on 2.0's own rules: one line printed as **A package** (its scope, then its amount in a box —
 * counted), with no number, qty 1 · Lot, at the end of the trade; the trade's other counted lines print **Packaged** and leave the total. The
 * amount is the line's unit price: a new line takes it as its cost with no markup (the paste rule for a lone price); a lump sum already there
 * keeps its cost and its markup takes the change (Set value › Unit price's rule). One write, so the editor's one Undo step takes it back.
 */
export async function setTradeLumpSum(quoteId: string, o: { trade: string; amountMinor: number; name?: string }): Promise<LumpSumDone | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06) a confirmed or signed quote keeps its lines
  try {
    const { cleanTradeName, LUMP_LABEL, lumpPlaceOf, lumpSumOf, lumpTargetsOf, NO_TRADE, sameTrade } = await import('@/lib/quotes/trade-bucket')
    const q = await quoteOf(quoteId)
    const trade = cleanTradeName(str(o?.trade, 60) ?? '')
    if (!trade || sameTrade(trade, NO_TRADE)) return refuse('Pick a trade first')   // (invented copy, setTradeVendor's)
    const amount = typeof o?.amountMinor === 'number' && Number.isFinite(o.amountMinor) ? Math.round(o.amountMinor) : NaN
    if (!(amount >= 0 && amount <= 100_000_000_000)) return refuse('Enter an amount, or a sum like =12000/4')   // (invented copy)
    const name = (str(o?.name, 200) ?? '').trim() || LUMP_LABEL
    const all = await linesOf(quoteId)
    const was = lumpSumOf(all, trade)
    const now = new Date()
    let id: string
    if (was) {
      id = was.id
      /* the lump sum's cost stays (a member who sees costs may have put the real one in its row); its markup takes the change, never under −cost */
      const markupMinor = Math.max(-was.costMinor, amount - was.costMinor)
      await db.update(quoteItems).set({ name, nameHtml: null, markupMinor, markupPct: null, markupFrom: 'own', rateE4: null, printAs: 'package', printAsText: null, noNumber: true, updatedAt: now }).where(eq(quoteItems.id, was.id))
    } else {
      const anchor = lumpPlaceOf(all, trade)
      const parentId = anchor?.parentId ?? null
      const sibs = await renumber(quoteId, parentId)
      let position = parentId ? sibs.length : mainEnd(sibs)
      if (anchor) { const k = sibs.findIndex((s) => s.id === anchor.id); if (k >= 0) position = k + 1 }
      for (const s of sibs) if (s.position >= position) await db.update(quoteItems).set({ position: s.position + 1 }).where(eq(quoteItems.id, s.id))
      const parent = parentId ? all.find((x) => x.id === parentId) : null
      id = randomUUID()
      await db.insert(quoteItems).values({
        id, quoteId, parentId, kind: 'item', position, name, description: null, descriptionHtml: null, icon: null, thumb: null, thumbCount: 0,
        status: parent?.status ?? 'Pending', qty: 1, unit: 'Lot', costMinor: amount, markupMinor: 0, discountPct: 0, gstPct: (await fetchStudio()).gstPct,
        category: trade, room: null, section: null, vendor: null, link: null, visibility: 'visible', collapsed: false, priceBookItemId: null,
        createdAt: now, updatedAt: now, printAs: 'package', printAsText: null, noNumber: true, markupFrom: 'own', markupPct: null,
      })
      await followTradeVendors(q, [id])   // (card v1-contractor-per-category) a line of a trade with its vendor takes it
      await renumber(quoteId, parentId)
    }
    /* the trade's other counted lines print "Packaged" — out of the total, so nothing counts twice */
    const packaged = lumpTargetsOf(await linesOf(quoteId), trade, id).map((l) => l.id)
    if (packaged.length) await db.update(quoteItems).set({ printAs: 'packaged', printAsText: null, updatedAt: now }).where(and(eq(quoteItems.quoteId, quoteId), inArray(quoteItems.id, packaged)))
    const r = await sync(quoteId)
    return { ...r, id, created: !was, packaged }
  } catch (e) { return asRefusal(e) }
}
/** (B4) The dialog's Remove lump sum: the lump sum goes and the trade's "Packaged" lines print their price again. */
export async function removeTradeLumpSum(quoteId: string, o: { lineId: string }): Promise<{ updatedAt: number; amountMinor: number; unpacked: string[] } | Refusal> {
  const no = await deskRefusal(); if (no) return no
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  try {
    const { tradeLinesOf } = await import('@/lib/quotes/trade-bucket')
    const all = await linesOf(quoteId)
    const line = all.find((l) => l.id === (typeof o?.lineId === 'string' ? o.lineId : ''))
    if (!line || line.printAs !== 'package' || line.kind !== 'item') return refuse(GONE_LINE)
    const trade = bucketTradeOf(all, line)
    const unpacked = trade ? tradeLinesOf(all, trade).filter((l) => l.id !== line.id && l.printAs === 'packaged').map((l) => l.id) : []
    const gone = descendantIds(all, [line.id])
    await keepCosts(all.filter((l) => gone.has(l.id)))   // (pending modules S41b-1) for an Undo by a member who doesn't see costs
    await db.transaction(async (tx) => {
      await tx.delete(quoteItems).where(and(eq(quoteItems.quoteId, quoteId), inArray(quoteItems.id, [...gone])))
      if (unpacked.length) await tx.update(quoteItems).set({ printAs: null, printAsText: null, updatedAt: new Date() }).where(and(eq(quoteItems.quoteId, quoteId), inArray(quoteItems.id, unpacked)))
    })
    await renumberAll(quoteId)
    const r = await sync(quoteId)
    return { ...r, unpacked }
  } catch (e) { return asRefusal(e) }
}

/** (B7) What the rename's Undo puts back: each row's own spelling, the quote's labels and its trades' vendors as they were. */
export type TradeRenameUndo = { was: { id: string; category: string | null }[]; to: string; labelsJson: string | null; tradeVendorsJson: string | null }
export type TradeRenamed = { updatedAt: number; amountMinor: number; to: string; merged: boolean; labels: ItemLabels; tradeVendors: Record<string, string>; undo: TradeRenameUndo }
/**
 * (B7 — INV-116) A trade renamed on this quote only — its rows' Trade (lines and sections that carry it), the quote's own trade list and its order,
 * its vendor for the trade. Onto a trade the quote already has, the two become one (the editor asked first). Settings › Quotes & pricing ›
 * Trades renames for every quote; Yash's lead-wide cascade is 1.0's lead metadata (D1). A trade priced in two grades here keeps its name.
 */
export async function renameQuoteTrade(quoteId: string, o: { from: string; to: string; into?: string | null }): Promise<TradeRenamed | Refusal> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' role rule — before a line is read
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06) a confirmed or signed quote keeps its lines — and the trades they print under
  try {
    const { cleanTradeName, gradedRenameRule, NO_TRADE, renameEmptyWhy, sameTrade, tradeKeyOf, tradeNameProblem } = await import('@/lib/quotes/trade-bucket')
    const q = await quoteOf(quoteId)
    const from = cleanTradeName(str(o?.from, 60) ?? '')
    const typed = cleanTradeName(str(o?.to, 80) ?? '')
    if (!from || sameTrade(from, NO_TRADE)) return refuse('Pick a trade first')
    if (!typed) return refuse('A trade needs a name')   // (invented copy, Settings' "A category needs a name")
    const bad = tradeNameProblem(typed, from); if (bad) return refuse(bad)   // (Cut 8 — rbi1-12) a trade already longer than 40 renames within its own length
    /* the spelling a merge lands on is the one the quote already has */
    const to = typeof o?.into === 'string' && sameTrade(o.into, typed) ? cleanTradeName(o.into) : typed
    const grades = gradesOf(q)
    if (grades && grades.trades.some((t) => sameTrade(t, from))) return refuse(gradedRenameRule(from))
    const all = await linesOf(quoteId)
    const rows = all.filter((l) => sameTrade(l.category, from))
    const labels = parseLabels(q.itemsLabels)
    if (!rows.length && !labels.categories.some((c) => sameTrade(c, from))) return refuse(renameEmptyWhy(from))   // (invented copy) a studio trade this quote doesn't use — Settings renames it
    const map = parseTradeVendors(q.tradeVendorsJson)
    const fk = tradeKeyOf(from), tk = tradeKeyOf(to)
    const merged = fk !== tk && (all.some((l) => sameTrade(l.category, to)) || labels.categories.some((c) => sameTrade(c, to)) || !!o?.into)
    const swap = (list: string[] | undefined) => { const out: string[] = []; for (const c of list ?? []) { const n = sameTrade(c, from) ? to : c; if (!out.some((x) => sameTrade(x, n))) out.push(n) } return out }
    const nextLabels: ItemLabels = { ...labels, categories: swap(labels.categories), categoryOrder: swap(labels.categoryOrder) }
    const nextMap = { ...map }
    if (fk !== tk && nextMap[fk]) { if (!nextMap[tk]) nextMap[tk] = nextMap[fk]!; delete nextMap[fk] }
    const undo: TradeRenameUndo = { was: rows.map((l) => ({ id: l.id, category: l.category })), to, labelsJson: q.itemsLabels, tradeVendorsJson: q.tradeVendorsJson }
    const now = new Date()
    await db.transaction(async (tx) => {
      if (rows.length) for (const part of chunked(rows.map((l) => l.id))) await tx.update(quoteItems).set({ category: to, updatedAt: now }).where(and(eq(quoteItems.quoteId, quoteId), inArray(quoteItems.id, part)))
      await tx.update(quotes).set({ itemsLabels: JSON.stringify(parseLabels(JSON.stringify(nextLabels))), tradeVendorsJson: tradeVendorsJson(nextMap) }).where(eq(quotes.id, quoteId))
    })
    if (rows.length) await settleMarkups(quoteId, rows.filter((l) => l.kind !== 'group').map((l) => l.id))   // (item 6b) a line on the default follows its new trade's markup
    const r = await sync(quoteId)
    return { ...r, to, merged, labels: parseLabels(JSON.stringify(nextLabels)), tradeVendors: nextMap, undo }
  } catch (e) { return asRefusal(e) }
}
/** (B7) The snackbar's Undo: each row the rename moved goes back to its own spelling — only those still carrying the new name — and the quote's
    trade list and vendors as they were. */
export async function undoRenameQuoteTrade(quoteId: string, undo: TradeRenameUndo): Promise<{ updatedAt: number; amountMinor: number; labels: ItemLabels; tradeVendors: Record<string, string> } | Refusal> {
  const no = await deskRefusal(); if (no) return no
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // (card c06)
  try {
    const { sameTrade } = await import('@/lib/quotes/trade-bucket')
    await quoteOf(quoteId)
    const was = (Array.isArray(undo?.was) ? undo.was : []).filter((w): w is { id: string; category: string | null } => !!w && typeof w.id === 'string').slice(0, 5000)
    const to = typeof undo?.to === 'string' ? undo.to : ''
    const all = await linesOf(quoteId)
    const byId = new Map(all.map((l) => [l.id, l]))
    const back = was.filter((w) => { const l = byId.get(w.id); return !!l && sameTrade(l.category, to) })
    const labels = parseLabels(typeof undo?.labelsJson === 'string' ? undo.labelsJson : null)
    const map = parseTradeVendors(typeof undo?.tradeVendorsJson === 'string' ? undo.tradeVendorsJson : null)
    const now = new Date()
    await db.transaction(async (tx) => {
      for (const w of back) await tx.update(quoteItems).set({ category: label(w.category), updatedAt: now }).where(and(eq(quoteItems.quoteId, quoteId), eq(quoteItems.id, w.id)))
      await tx.update(quotes).set({ itemsLabels: JSON.stringify(labels), tradeVendorsJson: tradeVendorsJson(map) }).where(eq(quotes.id, quoteId))
    })
    if (back.length) await settleMarkups(quoteId, back.map((w) => w.id).filter((id) => byId.get(id)?.kind !== 'group'))
    const r = await sync(quoteId)
    return { ...r, labels, tradeVendors: map }
  } catch (e) { return asRefusal(e) }
}
const chunked = <T,>(xs: T[], n = 400): T[][] => { const out: T[][] = []; for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n)); return out }

/* ── (Cut 8 2026-11-05 — c5, Yash's INV-050 answered A on the Cut 7 page, built on Vicky's word) Issued by › Switch all ───────────────────────── */
/** What Switch all's Undo needs: each quote it moved and the entity and GST switch it had. */
export type EntitySwitchUndo = { was: { id: string; entity: string | null; gstEnabled: boolean }[]; to: string | null }
/**
 * Issued by's *Switch all {n}*: the lead's other open quotes take this quote's new entity (and the GST its registration brings, REG-593) — this quote
 * itself is saved by its own totals write. Only quotes that may move do (lib/quotes/entity-switch.ts `peerMoves`): the same lead, a quote (not a
 * variation order), not archived or deleted, not confirmed or signed (they keep what the client agreed), and not the quote a project bills from
 * (REG-2387). Each one's amount is worked again. Refused with the rule when this quote can't take a write at all (lib/quotes/edit-guard.ts).
 */
export async function switchQuotesEntity(quoteId: string, o: { to: string | null; gstEnabled: boolean; ids: string[] }): Promise<{ switched: number; kept: number; undo: EntitySwitchUndo } | Refusal> {
  const no = await deskRefusal(); if (no) return no
  { const lk = await lockedRefusal(quoteId); if (lk) return lk }   // this quote's own Issued by is what the client agreed once it is confirmed or signed
  try {
    const { peerMoves } = await import('@/lib/quotes/entity-switch')
    const { billsProjectOf } = await import('@/lib/quotes/bills-project')
    const q = await quoteOf(quoteId)
    const to = o?.to === null ? null : (str(o?.to, 120)?.trim() || null)
    const asked = new Set((Array.isArray(o?.ids) ? o.ids : []).filter((x): x is string => typeof x === 'string').slice(0, 100))
    const rows = (await db.select().from(quotes).where(and(eq(quotes.leadId, q.leadId), eq(quotes.kind, 'quote'), isNull(quotes.archivedAt), isNull(quotes.deletedAt)))).filter((r) => r.id !== q.id && asked.has(r.id))
    const was: EntitySwitchUndo['was'] = []
    let kept = 0
    for (const r of rows) {
      const bills = await billsProjectOf(r)
      if (!peerMoves({ status: r.status, billsProject: bills?.number ?? null })) { kept++; continue }
      was.push({ id: r.id, entity: r.issuingEntity ?? null, gstEnabled: r.gstEnabled })
      await db.update(quotes).set({ issuingEntity: to, gstEnabled: !!o?.gstEnabled }).where(eq(quotes.id, r.id))
      await sync(r.id)
    }
    return { switched: was.length, kept, undo: { was, to } }
  } catch (e) { return asRefusal(e) }
}
/** Switch all's Undo: each quote it moved takes back its own entity and GST — only those still issued by the switched-to entity and still open. */
export async function undoQuotesEntity(quoteId: string, undo: EntitySwitchUndo): Promise<{ restored: number } | Refusal> {
  const no = await deskRefusal(); if (no) return no
  { const why = await quoteEditRefusal(quoteId); if (why) return why }
  try {
    const { peerMoves } = await import('@/lib/quotes/entity-switch')
    const { billsProjectOf } = await import('@/lib/quotes/bills-project')
    const q = await quoteOf(quoteId)
    const back = (Array.isArray(undo?.was) ? undo.was : []).slice(0, 100).filter((w) => w && typeof w.id === 'string')
    let restored = 0
    for (const w of back) {
      const [r] = await db.select().from(quotes).where(and(eq(quotes.id, w.id), eq(quotes.leadId, q.leadId), isNull(quotes.deletedAt))).limit(1)
      if (!r || (r.issuingEntity ?? null) !== (undo.to ?? null) || !peerMoves({ status: r.status, billsProject: (await billsProjectOf(r))?.number ?? null })) continue
      await db.update(quotes).set({ issuingEntity: typeof w.entity === 'string' ? w.entity.slice(0, 120) : null, gstEnabled: !!w.gstEnabled }).where(eq(quotes.id, r.id))
      await sync(r.id)
      restored++
    }
    return { restored }
  } catch (e) { return asRefusal(e) }
}
