import { descendantIds, lineCostMinor, lineTotalMinor, markupPct, money2, printsWord, quoteTotals, rollUp, unitPriceMinor, withSectionWords, type Line, type QuotePricing } from './math'
import { linePct, markupDefaultOf } from './markup'   // (wave A landing) item 6b's rule fills item 7's hook
import { hasSecond, inGrade, type GradeNo } from './grades'   // (UAT round 2026-11-01, wave C — item 1) the checks read both grades
import { lineCount, parseRef, resolveRef, type HomeAreas } from '@/lib/areas/model'   // (Cut 9 2026-11-07) a line that follows a room on typical measurements

/**
 * (UAT round 2026-11-01, item 7 — Urban Home's owner note Q-B5: "What the verifier checks must be very clear, with clear warnings … the overall
 * margin and low-margin products highlighted, or a change from their margin defaults; flag an empty price anywhere, or CP = SP … 1.0's 'add
 * pricing' alert shows during work and isn't noticeable. It should show when sending for verification … it also doesn't work for some product
 * types and categories, such as lump sum.") THE CHECKS AT SEND — pure and client-safe. Shown in Send for approval, again to whoever approves it
 * (the approval bar; a sheet on the Quote screen), in the client send's "Before it goes" list, and on the Dashboard's Approvals. They WARN; they
 * never block (the page's recommendation; whether an empty price should stop a send waits on the studio).
 *
 *   no price      a line with a price of S$0 (cost + markup) — "anywhere": optional lines too, they print a price for the client to pick.
 *                 Never empty (Q-B5's lump-sum fault, 1.0's `zeroPriceItemIds` fixed on deployment/qanvast 9fd4d5024 · 2727a12ec): a line
 *                 that prints a word (FOC, Inclusive, Packaged, KIV, By client, the studio's own — its own or its section's, REG-555 · M17),
 *                 a line in a section that prints as one line (REG-585), a line under a section priced after the contract (C1), a line the
 *                 client declined, a revision's struck line, and — wave B — a build-up's parts (`exempt`).
 *   at cost       CP = SP: a counted line that sells for exactly its cost (its total after the line's discount = Qty × Cost), cost entered.
 *   under floor   a counted line whose margin on its own price — (total − cost) ÷ total, `lib/quotes/hints.ts`'s — is under the studio's floor
 *                 (Settings › Quotes & pricing, 15 % to start); a line below cost is one of them. The lowest is named.
 *   markup moved  a line whose markup is not its trade's default (item 6b) — through `markupDefaultFor`, which R6's trade defaults fill; with
 *                 none set the check stays away.
 *   overall       the quote's own margin (the editor's: `quoteTotals`, rebates and discounts in), against the floor — ✓ above it.
 *   typical       (Cut 9 2026-11-07 — Dane's Q-05, Vicky's "as recommended") a line whose quantity follows a room still on typical measurements. A
 *                 warning like the others, and only while there is one (no ✓: a quote with no such line says nothing). Dismissing the room's note
 *                 in the browser doesn't silence it: this is about what goes to the client. The hosts hand the lines in (`typicalLines`,
 *                 `linesOnTypical`) — they read the home; it reads no cost.
 * Cost sight (pending modules S41b-1, `Viewer.costs`): a member who may not see costs gets the price check only — the lines they hold carry no
 * cost, and nothing here names one (the typical check names no figure, so they get it too).
 */

export type CheckLine = Line & {
  name: string
  category?: string | null
  printAsText?: string | null
  /** (REG-585) a section that prints as one line */
  printOneLine?: boolean | null
  /** (REG-595) a revision's struck line ('removed') is a mark, not the quote */
  change?: string | null
}
export type CheckKey = 'no-price' | 'at-cost' | 'under-floor' | 'markup' | 'margin' | 'typical'
export type CheckTone = 'error' | 'warn' | 'info' | 'ok'
export type SendCheck = {
  key: CheckKey
  tone: CheckTone
  /** "2 lines have no price" */
  title: string
  /** The bar's short words: "2 without a price" */
  short: string
  /** The names, or the one line's figures */
  detail: string
  /** Show lines: the lines it is about (none for the overall margin) */
  ids: string[]
}
export type SendChecks = { checks: SendCheck[]; /** how many to look at (every check but a ✓) */ toLook: number }

/** (item 6b, R6's landing) The studio's default markup per trade, in %, keyed by `tradeKey`. Null until R6's Settings › Trades sets them. */
export type TradeMarkups = Record<string, number> | null

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const names = (ls: { name: string }[], max = 3) => {
  const shown = ls.slice(0, max).map((l) => l.name.trim() || 'Untitled line')
  return ls.length > max ? `${shown.join(' · ')} and ${ls.length - max} more` : shown.join(' · ')
}
/** "9.7%" — one decimal, the house minus below zero. */
const pctWords = (p: number) => `${p < 0 ? '−' : ''}${Math.abs(Math.round(p * 10) / 10)}%`
/** The margin a line makes on its own price, in % — null when it sells for nothing (the hints' rule, lib/quotes/hints.ts `lineMarginPct`). */
export const lineMarginOf = (l: Pick<Line, 'qty' | 'costMinor' | 'markupMinor' | 'discountPct'>) => {
  const sells = lineTotalMinor(l)
  return sells > 0 ? ((sells - lineCostMinor(l)) / sells) * 100 : null
}

/**
 * (item 7 ← item 6b) THE HOOK, filled at the wave's landing with R6's rule (lib/quotes/markup.ts `markupDefaultOf`): a line's default markup is
 * its nearest section's own %, else its trade's (Settings › Quotes & pricing › Trades); null when it has none — or when the line is ON its
 * default (`markupFrom` 'default') or carries the Price book's own price ('book'), which are never "changed". `trades` lets a section named as a
 * trade stand for it, as the grid reads it. With no defaults passed (null) the "markups changed" check stays away.
 */
export function markupDefaultFor<T extends CheckLine>(items: T[], line: T, defaults: TradeMarkups, trades: readonly string[] = []): { trade: string; pct: number } | null {
  if (!defaults) return null
  const from = (line as { markupFrom?: string | null }).markupFrom
  if (from === 'default' || from === 'book') return null   // on its default, or the Price book's own price
  const d = markupDefaultOf(items as never[], line as never, defaults, trades)
  return d ? { trade: d.from === 'trade' ? d.name : `${d.name} section`, pct: d.pct } : null
}

/** (Cut 9 2026-11-07) A line as the typical check reads it: no cost, no price — its id and its name (Show lines, the check's detail). */
export type TypicalLine = { id: string; name: string; kind?: string; parentId?: string | null }
/** (invented copy; the words Vicky approved, Dane's Q-05) */
export const typicalWords = (n: number) => (n === 1 ? '1 line follows a room on typical measurements — measure it on site' : `${n} lines follow rooms on typical measurements — measure them on site`)
/**
 * (Cut 9 2026-11-07) The lines of a quote whose quantity reads through a room still on typical measurements (`source = 'usual'`): any part of the link
 * is enough (a link over several rooms counts when one of them is typical), and the link must still read (a part gone stops it following, `resolveRef`).
 * Only Floor and Wall come from a typical size: a measure the studio added (Ceiling, Windows) is a figure typed for that room, never a typical one.
 * Parts and sub-lines are lines; a declined line, one under a declined section and a revision's struck line never go to the client.
 */
export function linesOnTypical<T extends TypicalLine & { qtyRef?: string | null; status?: string | null; change?: string | null }>(items: readonly T[], home: Pick<HomeAreas, 'rooms' | 'shape'> | null | undefined): T[] {
  if (!home) return []
  const typical = new Set(home.rooms.filter((r) => r.source === 'usual').map((r) => r.id))
  if (!typical.size) return []
  const declined = descendantIds(items as unknown as Pick<Line, 'id' | 'parentId'>[], items.filter((g) => g.kind === 'group' && g.status === 'Declined').map((g) => g.id))
  return items.filter((i) => {
    if (i.kind === 'group' || i.status === 'Declined' || i.change === 'removed' || declined.has(i.id)) return false
    const ref = parseRef(i.qtyRef)
    return !!ref && ref.parts.some((p) => typical.has(p.room) && (p.m === 'floor' || p.m === 'wall')) && resolveRef(home, ref) !== null
  })
}
/** (Cut 9 2026-11-07) The check itself. A built-up line and the parts that follow count once (`lineCount`, the "Used by" and snackbar rule, REG-4038). */
function typicalCheck(lines: readonly TypicalLine[] | null | undefined): SendCheck | null {
  const n = lines ? lineCount(lines) : 0
  if (!lines || !n) return null
  const here = new Set(lines.map((l) => l.id))
  return { key: 'typical', tone: 'warn', title: typicalWords(n), short: `${n} on typical measurements`, detail: names(lines.filter((l) => !(l.kind === 'part' && l.parentId && here.has(l.parentId)))), ids: lines.map((l) => l.id) }
}

/** The checks at Send. (Cut 9 2026-11-07) `typicalLines` (optional): the lines that follow a room on typical measurements; the check sits after the price's. */
export function sendChecks<T extends CheckLine>(items0: T[], o: Parameters<typeof checksByGrade<T>>[1] & { typicalLines?: readonly TypicalLine[] | null }): SendChecks {
  const graded = checksByGrade(items0, o)
  const typical = typicalCheck(o.typicalLines)
  if (!typical) return graded
  const at = graded.checks.findIndex((c) => c.key === 'no-price') + 1
  return { checks: [...graded.checks.slice(0, at), typical, ...graded.checks.slice(at)], toLook: graded.toLook + 1 }
}

/**
 * (UAT round 2026-11-01, wave C — item 1, with item 7's R7: "the checks at Send read both grades") A quote offering two grades is checked in each:
 * a line with no price, at its cost or under the floor in either grade is named once, with the grade it is in when only one is ("· E0"); the
 * overall margin is each grade's ("E1 24.1% · E0 22.0%"). Once the client chose (`pick`), the chosen grade alone — it is the quote. `grades` =
 * the two names (unset: "the second grade").
 */
function checksByGrade<T extends CheckLine>(items0: T[], o: { costs: boolean; floorPct: number; pricing?: QuotePricing | null; tradeMarkups?: TradeMarkups; /** the studio's trades — a section named as one stands for it */ trades?: readonly string[]; exempt?: (line: T) => boolean
  /** (wave C — item 1) the quote's two grades' names, and the grade its client chose */ grades?: [string, string] | null; pick?: GradeNo | null }): SendChecks {
  const offers = items0.some((i) => hasSecond(i as never))
  if (!offers || o.pick === 1) return checksOf(items0, o)
  if (o.pick === 2) return checksOf(inGrade(items0 as never[], 2) as T[], o)
  return bothGrades(checksOf(items0, o), checksOf(inGrade(items0 as never[], 2) as T[], o, new Set(items0.filter((i) => hasSecond(i as never)).map((i) => i.id))), o.grades ?? null)
}

/** (wave C — item 1) Two grades' checks as one list: each check's lines once, the grade named where a line is flagged in one grade only. */
function bothGrades(a: SendChecks, b: SendChecks, names: [string, string] | null): SendChecks {
  const n1 = names?.[0] ?? 'the first grade', n2 = names?.[1] ?? 'the second grade'
  const keys: CheckKey[] = ['no-price', 'at-cost', 'under-floor', 'markup', 'margin']
  const checks: SendCheck[] = []
  for (const key of keys) {
    const x = a.checks.find((c) => c.key === key), y = b.checks.find((c) => c.key === key)
    if (!x && !y) continue
    if (key === 'margin') {
      if (x && y) { const tone: CheckTone = x.tone === 'warn' || y.tone === 'warn' ? 'warn' : 'ok'; const m1 = x.title.replace('Overall margin ', ''), m2 = y.title.replace('Overall margin ', ''); checks.push({ ...x, tone, title: `Overall margin ${n1} ${m1} · ${n2} ${m2}`, short: `Overall margin ${n1} ${m1} · ${n2} ${m2}`, detail: tone === 'warn' ? (x.tone === 'warn' && y.tone === 'warn' ? x.detail : `${x.tone === 'warn' ? n1 : n2} ${x.tone === 'warn' ? x.detail.charAt(0).toLowerCase() + x.detail.slice(1) : y.detail.charAt(0).toLowerCase() + y.detail.slice(1)}`) : x.detail }) }
      else checks.push((x ?? y)!)
      continue
    }
    const live = [x, y].filter((c): c is SendCheck => !!c && c.tone !== 'ok')
    if (!live.length) { checks.push((x ?? y)!); continue }
    const ids = [...new Set(live.flatMap((c) => c.ids))]
    if (live.length === 1) {
      const c = live[0]!, tag = c === x ? n1 : n2
      checks.push({ ...c, detail: `${c.detail} · ${tag}` })   // flagged in one grade: said which (invented copy)
    } else {
      /* in both grades: the first grade's words, the count of the lines either flags */
      const c = x!
      checks.push({ ...c, ids, ...retitle(key, ids.length, c), detail: `${c.detail} · ${n1} and ${n2}` })
    }
  }
  return { checks, toLook: checks.filter((c) => c.tone !== 'ok').length }
}

/** (wave C — item 1) A check's words for a count of lines across both grades — the words the one-grade check says (invented copy kept). */
function retitle(key: CheckKey, n: number, c: SendCheck): Pick<SendCheck, 'title' | 'short'> {
  if (key === 'no-price') return { title: `${plural(n, 'line has', 'lines have')} no price`, short: `${n} without a price` }
  if (key === 'at-cost') return { title: `${plural(n, 'line is', 'lines are')} priced at ${n === 1 ? 'its' : 'their'} cost`, short: `${n} priced at cost` }
  if (key === 'under-floor') return { title: c.title.replace(/^\d+ lines? (is|are)/, plural(n, 'line is', 'lines are')), short: c.short.replace(/^\d+/, String(n)) }
  if (key === 'markup') return { title: `${plural(n, 'markup', 'markups')} changed from ${n === 1 ? 'its trade’s' : 'their trade’s'}`, short: `${plural(n, 'markup', 'markups')} changed` }
  return { title: c.title, short: c.short }
}

function checksOf<T extends CheckLine>(items0: T[], o: Parameters<typeof checksByGrade<T>>[1], only?: ReadonlySet<string>): SendChecks {
  const items = rollUp(items0.filter((i) => i.change !== 'removed'))   // (UAT round 2026-11-01 — item 3) a built-up line as its parts make it
  const worded = withSectionWords(items)   // a line under a section that prints a word counts as that word does (S44I — M17)
  const out = new Set<string>([
    ...descendantIds(worded, worded.filter((g) => g.kind === 'group' && (g.status === 'Declined' || g.pricedAfter || g.printOneLine)).map((g) => g.id)),
  ])
  /* (item 3) the checks read each part — the rows that carry a price of their own — never the line they add up to (it would name the same gap twice) */
  const builtUp = new Set(items.filter((i) => i.kind === 'part' && i.parentId).map((i) => i.parentId!))
  const live = worded.filter((i) => ((i.kind === 'item' && !builtUp.has(i.id)) || (i.kind === 'part' && !out.has(i.parentId ?? ''))) && i.status !== 'Declined' && !out.has(i.id) && !printsWord(i) && !(o.exempt?.(i as T)) && (!only || only.has(i.id)))   // (wave C — item 1) the second grade: its graded lines alone
  const checks: SendCheck[] = []

  /* 1 · no price — anywhere, optional lines too */
  const empty = live.filter((i) => unitPriceMinor(i) === 0)
  checks.push(empty.length
    ? { key: 'no-price', tone: 'error', title: `${plural(empty.length, 'line has', 'lines have')} no price`, short: `${empty.length} without a price`, detail: names(empty), ids: empty.map((i) => i.id) }
    : { key: 'no-price', tone: 'ok', title: 'Every line has a price', short: 'Every line priced', detail: 'Words such as FOC or Inclusive, and lines in a one-line section, need none.', ids: [] })

  if (o.costs) {
    /* the counted lines — not optional — that carry a cost and sell for something */
    const counted = live.filter((i) => !i.optional && i.costMinor > 0 && unitPriceMinor(i) > 0)
    /* 2 · CP = SP */
    const atCost = counted.filter((i) => lineTotalMinor(i) !== 0 && lineTotalMinor(i) === lineCostMinor(i))
    if (atCost.length) {
      const one = atCost[0]!
      checks.push({ key: 'at-cost', tone: 'warn', title: `${plural(atCost.length, 'line is', 'lines are')} priced at ${atCost.length === 1 ? 'its' : 'their'} cost`, short: `${atCost.length} priced at cost`,
        detail: atCost.length === 1 ? `${one.name.trim() || 'Untitled line'} · cost ${money2(lineCostMinor(one))} = price ${money2(lineTotalMinor(one))}` : names(atCost), ids: atCost.map((i) => i.id) })
    }
    /* 3 · under the studio's floor (below cost included), the lowest named */
    const at = new Set(atCost.map((i) => i.id))
    const thin = counted.filter((i) => !at.has(i.id)).map((i) => ({ i, m: lineMarginOf(i) })).filter((x): x is { i: T; m: number } => x.m !== null && x.m < o.floorPct).sort((a, b) => a.m - b.m)
    if (thin.length) {
      const low = thin[0]!
      checks.push({ key: 'under-floor', tone: 'warn', title: `${plural(thin.length, 'line is', 'lines are')} under your ${pctWords(o.floorPct)} margin`, short: `${thin.length} under ${pctWords(o.floorPct)} margin`,
        detail: `${thin.length === 1 ? '' : 'The lowest: '}${low.i.name.trim() || 'Untitled line'}, cost ${money2(lineCostMinor(low.i))} · price ${money2(lineTotalMinor(low.i))} · margin ${pctWords(low.m)}`, ids: thin.map((x) => x.i.id) })
    }
    /* 4 · a markup moved from its trade's default (item 6b — R6 fills `markupDefaultFor`) */
    const moved = counted.flatMap((i) => { const d = markupDefaultFor(items, i, o.tradeMarkups ?? null, o.trades ?? []); if (!d) return []; const m = linePct(i as never) ?? markupPct(i); return Math.abs(m - d.pct) >= 0.05 ? [{ i, m, d }] : [] })   // a held % is the line's own (R6)
    if (moved.length) {
      checks.push({ key: 'markup', tone: 'info', title: `${plural(moved.length, 'markup', 'markups')} changed from ${moved.length === 1 ? 'its trade’s' : 'their trade’s'}`, short: `${plural(moved.length, 'markup', 'markups')} changed`,
        detail: moved.slice(0, 3).map((x) => `${x.i.name.trim() || 'Untitled line'} ${pctWords(x.m)} (${x.d.trade} ${pctWords(x.d.pct)})`).join(' · ') + (moved.length > 3 ? ` and ${moved.length - 3} more` : ''), ids: moved.map((x) => x.i.id) })
    }
    /* 5 · the overall margin — once the quote carries a cost */
    if (o.pricing) {
      const t = quoteTotals(items, o.pricing)
      if (t.costMinor > 0 && t.totalMinor - t.gstMinor > 0) {
        const below = t.marginPct < o.floorPct
        checks.push({ key: 'margin', tone: below ? 'warn' : 'ok', title: `Overall margin ${pctWords(t.marginPct)}`, short: `Overall margin ${pctWords(t.marginPct)}`, detail: below ? `Under your ${pctWords(o.floorPct)} floor` : `Above your ${pctWords(o.floorPct)} floor`, ids: [] })
      }
    }
  }
  return { checks, toLook: checks.filter((c) => c.tone !== 'ok').length }
}

/** "4 checks to look at" · "Nothing to look at" (invented copy). */
export const toLookWords = (n: number) => (n ? `${n} ${n === 1 ? 'check' : 'checks'} to look at` : 'Nothing to look at')
/** One line of the checks for a list or a note — "2 without a price · 1 priced at cost · Overall margin 24.1%". */
export const checksLine = (c: SendChecks) => c.checks.filter((x) => x.tone !== 'ok' || x.key === 'margin').map((x) => x.short).join(' · ')
