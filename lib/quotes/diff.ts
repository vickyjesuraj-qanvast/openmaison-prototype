/**
 * (REG-595) What changed between a quote's kept version and the one being worked on — Urban Home's "removed items struck through
 * in red, added items marked new" on a revised quotation. Pure, client-safe: the preview's loader feeds it the kept snapshot's
 * lines and the current ones; the renderer prints the marks; Version History reads the counts.
 */
import { flattenItems, lineTotalMinor, parseDiscounts, quoteTotals, rollUp, unitPriceMinor, type NamedDiscount } from './math'
import { cleanQtyText, htmlToPlain, NO_QTY, printAsWord } from './items-model'
import { isFixedRow, paymentAmounts } from './payments'
import { baseNumber, type RevisionMark } from '@/lib/settings/types'
import { gradeName, hasSecond, inGrade, parseQuoteGrades } from './grades'   // (UAT round 2026-11-01, wave C — item 1)

/** (UAT round 2026-11-01 — row 526, Style ID's "spec lines … in blue"; 1.0 tracked a line's description too) `description` · `descriptionHtml`:
    a line's words under its name — compared only where both versions carry them (a list built without them never reads as changed). */
export type Diffable = { id: string; parentId: string | null; kind: string; status: string; name: string; qty: number; costMinor: number; markupMinor: number; discountPct: number; position: number; description?: string | null; descriptionHtml?: string | null
  /** (UAT round 2026-11-01, the wave's landing — item 6a ← item 5) the line's Client qty: words printed in its quantity's place — compared, as the
      description is, only where both versions carry it (a snapshot kept before the column existed never reads as changed) */
  qtyText?: string | null
  /** (Cut 9 2026-11-07 — 1.0's 84c2e2ca6) the line's Optional figure: a client-facing figure, so a change as a price is — compared only where both versions carry it */
  optionalMinor?: number | null
  /** (UAT round 2026-11-01, wave C — item 1) the line's second grade (a quote offering two grades) — compared, as the first's figures are, where
      both versions carry one: a second price that moved is a change; one that came or went with the offer is the quote's, not the line's */
  cost2Minor?: number | null; markup2Minor?: number | null; markup2Pct?: number | null }
/** What a line was. (UAT round 2026-11-01 — row 526) `descChanged`: its description reads differently now; `descNew`: the lines of the description
    as it reads NOW that it didn't have — never the old words, so a client page gets nothing its view doesn't print. */
export type LineWas = { name: string; qty: number; unitPriceMinor: number; totalMinor: number; descChanged?: boolean; descNew?: string[]
  /** (the wave's landing — item 6a) the Client qty it printed, where the version carried one — what the client read in its quantity's place */ qtyText?: string | null
  /** (Cut 9) its Optional figure, where the version carried the column */ optionalMinor?: number | null
  /** (wave C — item 1) its second grade's price and amount, where the version priced one — what the words name by the grade ("E0 rate …") */
  g2?: { unitPriceMinor: number; totalMinor: number } }
export type ItemChange = 'added' | 'removed' | 'changed'
export type QuoteDiff<T extends Diffable> = { added: Set<string>; removed: T[]; changed: Map<string, LineWas>; counts: { added: number; removed: number; changed: number } }

/** (UAT round 2026-11-01 — row 526) A line's description as plain words, or null when the list doesn't carry it. */
const descOf = (l: Diffable): string | null => (l.description === undefined && l.descriptionHtml === undefined ? null : (l.descriptionHtml ? htmlToPlain(l.descriptionHtml) : l.description ?? '').trim())
/** One line of a description as its words — a bullet's mark is not part of them (the print adds "• " to a plain line). */
export const specLine = (x: string) => x.replace(/^[•·\-*]\s*/, '').trim()
/** A description's lines as their words, the blank ones left out. */
export const descLines = (s: string) => s.split('\n').map(specLine).filter(Boolean)
/** Whether two versions of a line read differently under the name — false when either side doesn't carry its words. */
const descMoved = (a: Diffable, b: Diffable) => { const x = descOf(a), y = descOf(b); return x !== null && y !== null && x !== y }
/** (the wave's landing — item 6a ← item 5) A line's Client qty as kept (`cleanQtyText`), or undefined when the list doesn't carry the column. */
const qtyWordsOf = (l: Diffable): string | null | undefined => (l.qtyText === undefined ? undefined : cleanQtyText(l.qtyText))
/** Whether the words printed in a line's quantity's place differ — false when either side doesn't carry them. A Client qty is what the client
    reads, so it is a change as a quantity is. */
export const qtyWordsMoved = (a: Diffable, b: Diffable) => { const x = qtyWordsOf(a), y = qtyWordsOf(b); return x !== undefined && y !== undefined && x !== y }
/** (Cut 9) Whether a line's Optional figure moved — false when either side doesn't carry it (a version kept before the column existed). */
export const optionalMoved = (a: Diffable, b: Diffable) => a.optionalMinor !== undefined && b.optionalMinor !== undefined && (a.optionalMinor ?? null) !== (b.optionalMinor ?? null)
/** What `was` became in `now` under the name: whether it changed, and the lines `now` has that `was` didn't. */
const descDelta = (was: Diffable, now: Diffable): Pick<LineWas, 'descChanged' | 'descNew'> => {
  if (!descMoved(was, now)) return {}
  const before = new Set(descLines(descOf(was) ?? ''))
  return { descChanged: true, descNew: descLines(descOf(now) ?? '').filter((l) => !before.has(l)) }
}

/* (UAT round 2026-11-01, wave C — item 1: "Revisions compare each grade's prices") A version's second grade, line by line: the lines that carry a
   second price (`hasSecond` — a built-up line carries its parts' in it), each as that grade prices it, built-up lines rolled up from their parts'
   second prices. Empty for a version offering one price. */
type Second = Map<string, Diffable>
function secondOf(items: Diffable[]): Second {
  if (!items.some(hasSecond)) return new Map()
  const graded = new Set(items.filter(hasSecond).map((i) => i.id))
  return new Map(rollUp(inGrade(items, 2)).filter((i) => graded.has(i.id)).map((i) => [i.id, i]))
}
/** A line's second grade as words compare it — its price and its amount — or nothing where it has none. */
const g2Of = (l: Diffable | undefined): LineWas['g2'] => (l ? { unitPriceMinor: unitPriceMinor(l), totalMinor: lineTotalMinor(l) } : undefined)
/** Whether a line's second grade moved — only where both versions price one. */
const secondMoved = (a: Diffable | undefined, b: Diffable | undefined) => !!a && !!b && (unitPriceMinor(a) !== unitPriceMinor(b) || lineTotalMinor(a) !== lineTotalMinor(b))

/** Lines by id: gone since the kept version, new since it, or priced / counted / named / (UAT round 2026-11-01 — row 526) described differently.
    Sections are not compared. (wave C — item 1) A line's second grade is compared too, where both versions price one. */
export function diffQuoteItems<T extends Diffable>(prev: T[], cur: Diffable[]): QuoteDiff<T> {
  const prev2 = secondOf(prev), cur2 = secondOf(cur)   // (wave C — item 1)
  /* (UAT round 2026-11-01 — item 3, row 565: "if I change the build-up price … it doesn't show as a change at all") each version's built-up lines as
     their parts make them, so a part's change marks its line; the parts themselves never print, so they are no line here */
  prev = rollUp(prev); cur = rollUp(cur)
  const prevById = new Map(prev.map((i) => [i.id, i]))
  const curIds = new Set(cur.map((i) => i.id))
  const added = new Set(cur.filter((i) => i.kind === 'item' && !prevById.has(i.id)).map((i) => i.id))
  const removed = flattenItems(prev).filter((i) => i.kind === 'item' && !curIds.has(i.id) && i.status !== 'Declined')   // (item 4) in the table's order: a removed line before its sub-lines, so they go back under it
  const changed = new Map<string, LineWas>()
  for (const i of cur) {
    const p = prevById.get(i.id)
    if (!p || i.kind !== 'item') continue
    if (!sameLine(p, i) || secondMoved(prev2.get(i.id), cur2.get(i.id))) changed.set(i.id, wasOf(p, i, prev2.get(i.id)))
  }
  return { added, removed, changed, counts: { added: added.size, removed: removed.length, changed: changed.size } }
}

/**
 * The removed lines put back where they were — right after the previous sibling that still exists (else first in their section),
 * a half-step in position so the table's order keeps them there. A line whose whole section is gone is left out.
 */
export function withRemoved<T extends { id: string; parentId: string | null; position: number }, R extends Diffable>(cur: T[], removed: R[], prev: R[], make: (r: R, position: number) => T): T[] {
  const out = [...cur]
  for (const r of removed) {
    if (r.parentId && !out.some((o) => o.id === r.parentId)) continue
    const sibs = prev.filter((p) => (p.parentId ?? null) === (r.parentId ?? null)).sort((a, b) => a.position - b.position)
    const idx = sibs.findIndex((s) => s.id === r.id)
    const before = sibs.slice(0, idx).reverse().find((s) => out.some((o) => o.id === s.id))
    /* (S44F) halfway to the next row of the same section — two removed lines in a row (or one put back beside another) keep their order */
    const here = out.filter((o) => (o.parentId ?? null) === (r.parentId ?? null)).map((o) => o.position)
    const at = before ? (out.find((o) => o.id === before.id)?.position ?? 0) : null
    const next = at === null ? Math.min(0, ...here) : Math.min(at + 1, ...here.filter((p) => p > at))
    const pos = at === null ? next - 0.5 : (at + next) / 2
    out.push(make(r, pos))
  }
  return out
}

/* ── (S44F — NB-01) Every version's marks, back to version 1 ───────────────────────────────────────────────────────────────────────────────────
   Spaces Studio's and Urban Home's revisions (1.0 `deployment/qanvast` ef8a65d8e…9aef06e96, `urbanhomedemo` 4da810229): a revised quote can show
   what every version changed — a line added in version 2 still says so on version 4, a line removed in version 3 stays struck — each version's
   marks in its own colour, with a key. Lines are matched by id across the kept snapshots and the quote as it is now; a section is not a line. */

/** A line's marks through the versions: the version it came in (unset = it was on the first version), the versions it changed in (its name,
    quantity, price or discount — one put back as it came in has no change), the version that removed it, and what it was when it came in. */
export type LineHistory = { addedIn?: number; changedIn?: number[]; removedIn?: number; first?: LineWas }
export type ChainStep<T> = { version: number; items: T[] }
export type QuoteChain<T extends Diffable> = {
  /** every line on the quote now that carries a mark, by id */
  lines: Map<string, LineHistory>
  /** the lines removed along the way: the line as it last was, the version that removed it, and the version's lines it left (for its place) */
  removed: { line: T; since: number; removedIn: number; prev: T[] }[]
  /** what carries a mark: lines added since the first version, lines changed, lines removed */
  counts: { added: number; removed: number; changed: number }
  /** the versions that left a mark, oldest first — the print's key */
  versions: number[]
}
/* (item 3, row 565) …and its total: a built-up line's parts can move its total by less than a cent per unit (its price per unit is rounded for show) */
function sameLine(a: Diffable, b: Diffable) { return a.name === b.name && a.qty === b.qty && unitPriceMinor(a) === unitPriceMinor(b) && a.discountPct === b.discountPct && lineTotalMinor(a) === lineTotalMinor(b) && !descMoved(a, b) && !qtyWordsMoved(a, b) && !optionalMoved(a, b) }
/** What `l` was — and (UAT round 2026-11-01 — row 526), given what it became, how its description moved. */
function wasOf(l: Diffable, now?: Diffable, second?: Diffable): LineWas { return { name: l.name, qty: l.qty, unitPriceMinor: unitPriceMinor(l), totalMinor: lineTotalMinor(l), ...(now ? descDelta(l, now) : {}), ...(l.optionalMinor !== undefined ? { optionalMinor: l.optionalMinor ?? null } : {}), ...(l.qtyText !== undefined ? { qtyText: cleanQtyText(l.qtyText) } : {}), ...(second ? { g2: g2Of(second) } : {}) } }

/** The marks of every version: `snapshots` = the kept versions (any order), `current` = the quote as it is now. Pure. */
export function diffChain<T extends Diffable>(snapshots: ChainStep<T>[], current: ChainStep<Diffable>): QuoteChain<T> {
  /* (wave C — item 1) each version's second grade, read before the roll-up (it rolls its own) */
  const seconds = new Map<number, Second>([...snapshots.map((x) => [x.version, secondOf(x.items)] as const), [current.version, secondOf(current.items)]])
  const steps = [...snapshots].sort((a, b) => a.version - b.version).map((x) => ({ ...x, items: rollUp(x.items) }))   // (item 3, row 565)
  current = { ...current, items: rollUp(current.items) }
  const base = steps[0]?.version ?? current.version
  type State = { since: number; changedIn: number[]; removedIn?: number; first: Diffable; last: Diffable; prev?: Diffable[]; first2?: Diffable; last2?: Diffable }
  const state = new Map<string, State>()
  const all: ChainStep<Diffable>[] = [...steps, current]
  all.forEach((step, k) => {
    const lines = step.items.filter((i) => i.kind === 'item')
    const here = new Map(lines.map((i) => [i.id, i]))
    const sec = seconds.get(step.version) ?? new Map()   // (wave C — item 1)
    for (const l of lines) {
      const s = state.get(l.id)
      const l2 = sec.get(l.id)
      if (!s || s.removedIn !== undefined) { state.set(l.id, { since: k === 0 ? base : step.version, changedIn: [], first: l, last: l, first2: l2, last2: l2 }); continue }   // new — or back after a removal
      if (!sameLine(s.last, l) || secondMoved(s.last2, l2)) s.changedIn.push(step.version)
      s.last = l; s.last2 = l2
    }
    if (k === 0) return
    for (const [id, s] of state) {
      if (s.removedIn !== undefined || here.has(id)) continue
      if (s.last.status === 'Declined') { state.delete(id); continue }   // a line the client passed on, gone since — as `diffQuoteItems` leaves it out
      s.removedIn = step.version; s.prev = all[k - 1]!.items
    }
  })
  const out: QuoteChain<T> = { lines: new Map(), removed: [], counts: { added: 0, removed: 0, changed: 0 }, versions: [] }
  const marked = new Set<number>()
  for (const [id, s] of state) {
    if (s.removedIn !== undefined) { out.removed.push({ line: s.last as T, since: s.since, removedIn: s.removedIn, prev: (s.prev ?? []) as T[] }); out.counts.removed++; marked.add(s.removedIn); continue }
    const changedIn = sameLine(s.first, s.last) && !secondMoved(s.first2, s.last2) ? [] : s.changedIn   // changed and put back as it came in: no change to show
    if (s.since === base && !changedIn.length) continue
    out.lines.set(id, { ...(s.since !== base ? { addedIn: s.since } : {}), ...(changedIn.length ? { changedIn, first: wasOf(s.first, s.last, s.first2) } : {}) })
    if (s.since !== base) { out.counts.added++; marked.add(s.since) }
    if (changedIn.length) { out.counts.changed++; marked.add(changedIn[changedIn.length - 1]!) }
  }
  out.versions = [...marked].sort((a, b) => a - b)
  return out
}

/** (S44F — NB-01) The colour each version's marks print in — the brand kit's, in turn: accent, red, grey (the kit has no more that read as ink on
    paper); the mark's own words name its version, so a colour used twice still says which. */
export const VERSION_INKS = ['accent', 'red', 'grey'] as const
export const versionInk = (version: number) => VERSION_INKS[(Math.max(2, version) - 2) % VERSION_INKS.length]!

/* ── (UAT round 2026-11-01 — item 5, rows 564 · 570 · 617 · 526: revision marks) A version's name ───────────────────────────────────────────────
   One name for a version everywhere (his answer c): "R1" for the second version, "R2" for the third — 1.0's revision count, Style ID's
   "SQ/RES/2506016R6" — but only where the quote's number carries that mark (QS1's row 522: the studio's Revisions choice stamps it on each new
   version's number); otherwise "v2", "v3", as 2.0 always said. A first version under an R studio is "the original" (1.0's R0). */

/** Whether this quote names its versions R1, R2 …: a revision's number carries the studio's mark; a first version follows the studio's choice. */
export const usesRNames = (number: string, version: number, studioMark: RevisionMark = 'none') => (version > 1 ? baseNumber(number) !== number : studioMark !== 'none')
/** A version's short name: "R1" / "v2" — on a mark, a chip, a key. */
export const revName = (version: number, r: boolean) => (r ? (version <= 1 ? 'Original' : `R${version - 1}`) : `v${version}`)
/** A version's name as a title: "R1" / "Version 2". */
export const versionTitle = (version: number, r: boolean) => (r ? (version <= 1 ? 'Original' : `R${version - 1}`) : `Version ${version}`)
/** A version's name inside a sentence: "R1" / "version 2" / "the original". */
export const versionPhrase = (version: number, r: boolean) => (r ? (version <= 1 ? 'the original' : `R${version - 1}`) : `version ${version}`)

/** (item 5) A line's marks, oldest first — the versions it came in or changed in (what it was then and what it became), as the Items table's
    Revision column shows them and its All · R1 · R2 chips filter by. */
export type LineMark = { kind: 'added' | 'changed'; version: number; was?: LineWas; now?: LineWas }
export type RemovedMark = { id: string; name: string; version: number }
/** Every version's marks on the quote as it is now, from the kept versions (any order) and the lines now. Pure. A line put back as it was
    is still marked in the versions it moved in — the column tells the story; the print's "every version" marks read `diffChain`. */
export function lineMarks(snapshots: ChainStep<Diffable>[], current: ChainStep<Diffable>): { lines: Map<string, LineMark[]>; removed: RemovedMark[] } {
  /* (UAT round 2026-11-01 — item 3, row 565) the studio's table: a part's change marks its line (rolled up) — and the part itself carries its mark */
  const seconds = new Map<number, Second>([...snapshots.map((x) => [x.version, secondOf(x.items)] as const), [current.version, secondOf(current.items)]])   // (wave C — item 1)
  const steps = [...snapshots].sort((a, b) => a.version - b.version).map((x) => ({ ...x, items: rollUp(x.items) }))
  current = { ...current, items: rollUp(current.items) }
  const all: ChainStep<Diffable>[] = [...steps, current]
  const lines = new Map<string, LineMark[]>()
  const removed: RemovedMark[] = []
  let prev = new Map<string, Diffable>()
  let prev2: Second = new Map()
  all.forEach((step, k) => {
    const here = new Map(step.items.filter((i) => i.kind === 'item' || i.kind === 'part').map((i) => [i.id, i]))   // (item 3) a part is marked in the table too
    const here2 = seconds.get(step.version) ?? new Map()
    if (k > 0) {
      for (const [id, l] of here) {
        const p = prev.get(id)
        const marks = lines.get(id) ?? []
        if (!p) marks.push({ kind: 'added', version: step.version })
        else if (!sameLine(p, l) || secondMoved(prev2.get(id), here2.get(id))) marks.push({ kind: 'changed', version: step.version, was: wasOf(p, l, prev2.get(id)), now: wasOf(l, undefined, here2.get(id)) })   // (wave C — item 1) each grade
        if (marks.length) lines.set(id, marks)
      }
      for (const [id, p] of prev) if (!here.has(id) && p.status !== 'Declined') { removed.push({ id, name: p.name, version: step.version }); lines.delete(id) }
    }
    prev = here; prev2 = here2
  })
  for (const id of [...lines.keys()]) if (!current.items.some((i) => i.id === id)) lines.delete(id)
  return { lines, removed }
}

/* ── (S44F — NB-02 (a)) The payment schedule's changes on a revision ─────────────────────────────────────────────────────────────────────────── */

/** A milestone as two versions compare it: its words, its share or fixed fee, and its amount on that version's total. */
export type DiffPayment = { id: string; label: string; pct: number; fixedMinor: number | null; amountMinor: number }
export type PaymentWas = { label: string; pct: number; amountMinor: number; fixed: boolean }
export type PaymentHistory = { addedIn?: number; changedIn?: number[]; removedIn?: number; first?: PaymentWas }
const samePayment = (a: DiffPayment, b: DiffPayment) => a.label === b.label && a.pct === b.pct && (a.fixedMinor ?? null) === (b.fixedMinor ?? null)
const paymentWas = (p: DiffPayment): PaymentWas => ({ label: p.label, pct: p.pct, amountMinor: p.amountMinor, fixed: p.fixedMinor != null })

/** Milestones of `cur` matched to `prev`'s: by id, else the one at the same place that nothing else took. */
function matchPayments(prev: DiffPayment[], cur: DiffPayment[]): Map<number, number> {
  const out = new Map<number, number>()   // cur index → prev index
  const taken = new Set<number>()
  cur.forEach((p, i) => { const j = prev.findIndex((x) => x.id === p.id); if (j >= 0) { out.set(i, j); taken.add(j) } })
  cur.forEach((_, i) => { if (!out.has(i) && i < prev.length && !taken.has(i) && !cur.some((x) => x.id === prev[i]!.id)) { out.set(i, i); taken.add(i) } })
  return out
}
export type PaymentDiff = { added: Set<number>; removed: { row: DiffPayment; at: number }[]; changed: Map<number, PaymentWas>; counts: { added: number; removed: number; changed: number } }
/** The schedule since a kept version: new milestones, removed ones (with the place they stood) and changed ones (its words, share or fee). */
export function diffPayments(prev: DiffPayment[], cur: DiffPayment[]): PaymentDiff {
  const m = matchPayments(prev, cur)
  const used = new Set(m.values())
  const added = new Set<number>(), changed = new Map<number, PaymentWas>()
  cur.forEach((p, i) => { const j = m.get(i); if (j === undefined) added.add(i); else if (!samePayment(prev[j]!, p)) changed.set(i, paymentWas(prev[j]!)) })
  const removed = prev.flatMap((row, j) => (used.has(j) ? [] : [{ row, at: j }]))
  return { added, removed, changed, counts: { added: added.size, removed: removed.length, changed: changed.size } }
}
/** Every version's marks on the schedule — as `diffChain` for lines, a milestone followed from version to version by `diffPayments`' match. */
export function paymentChain(snapshots: ChainStep<DiffPayment>[], current: ChainStep<DiffPayment>): { rows: (PaymentHistory | null)[]; removed: { row: DiffPayment; at: number; removedIn: number }[]; versions: number[] } {
  const steps = [...snapshots].sort((a, b) => a.version - b.version)
  const base = steps[0]?.version ?? current.version
  const all = [...steps, current]
  type Track = { since: number; changedIn: number[]; first: DiffPayment; last: DiffPayment; removedIn?: number; at?: number }
  let live: Track[] = (all[0]?.items ?? []).map((p) => ({ since: base, changedIn: [], first: p, last: p }))
  const gone: Track[] = []
  for (let k = 1; k < all.length; k++) {
    const step = all[k]!, prev = all[k - 1]!.items
    const m = matchPayments(prev, step.items)
    const used = new Set(m.values())
    live.forEach((t, j) => { if (!used.has(j)) gone.push({ ...t, removedIn: step.version, at: j }) })
    live = step.items.map((p, i) => {
      const j = m.get(i)
      if (j === undefined) return { since: step.version, changedIn: [], first: p, last: p }
      const t = live[j]!
      return { ...t, changedIn: samePayment(t.last, p) ? t.changedIn : [...t.changedIn, step.version], last: p }
    })
  }
  const marked = new Set<number>()
  const rows = live.map((t) => {
    const changedIn = samePayment(t.first, t.last) ? [] : t.changedIn
    if (t.since === base && !changedIn.length) return null
    if (t.since !== base) marked.add(t.since)
    if (changedIn.length) marked.add(changedIn[changedIn.length - 1]!)
    return { ...(t.since !== base ? { addedIn: t.since } : {}), ...(changedIn.length ? { changedIn, first: paymentWas(t.first) } : {}) }
  })
  for (const g of gone) marked.add(g.removedIn!)
  return { rows, removed: gone.map((g) => ({ row: g.last, at: g.at!, removedIn: g.removedIn! })), versions: [...marked].sort((a, b) => a - b) }
}

/* ── (S44F — NB-02 (b)) What changed, in words ───────────────────────────────────────────────────────────────────────────────────────────────────
   Urban Home's change summary (1.0 `urbanhomedemo` 479480a5e): under each kept version in Version History, and in the revised quote's WhatsApp
   message — each line's move (quantity, rate, name, section, discount, GST, optional, a printed word), the schedule, the total before → after,
   and how many lines nothing touched. The studio's reads every line; the client's leaves out what the client view keeps back. */

export type SummaryItem = Diffable & { unit: string | null; gstPct: number; optional: boolean; printAs: string | null; printAsText?: string | null; visibility: string }
export type SummaryState = { version: number; items: SummaryItem[]; payments: DiffPayment[]; totalMinor: number
  pricing: { additionalDiscountMode: string; additionalDiscountValue: number; gstEnabled: boolean; discounts: { id: string; label: string; mode: string; value: number }[] }
  /** (UAT round 2026-11-01, wave C — item 1) the two grades' names while the version offers them and its client hasn't chosen, and the second
      grade's total then — `totalMinor` is the first's (or the chosen one's) */
  grades?: [string, string] | null; total2Minor?: number | null
  /** (wave C — item 1) the names whenever the version offers two grades, chosen or not — what the line words name each grade's money by */
  offered?: [string, string] | null }
export type ChangeSummary = { from: number; to: number; lines: string[]; untouched: number; totalBefore: number; totalAfter: number
  /** (wave C — item 1) each grade's totals, where both versions offered two grades: the names, then the second grade's before → after */
  grades?: [string, string] | null; total2Before?: number | null; total2After?: number | null }
/** `client`: the client's words — no line hidden from them, and no line's money unless the view prints a price on every line (`prices`). */
export type SummaryAudience = { client?: { prices: boolean; schedule: boolean } }

const m2 = (minor: number) => { const v = minor / 100; return `${v < 0 ? '−' : ''}S$${new Intl.NumberFormat('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(v))}` }
const pctText = (p: number) => `${Number.isInteger(p) ? p : Number(p.toFixed(2))}%`
const qtyText = (q: number, unit: string | null) => `${Number.isInteger(q) ? q : Number(q.toFixed(3))}${unit ? ` ${unit}` : ''}`
const said = (s: string) => `“${s.trim() || 'Untitled'}”`
const printWord = (l: SummaryItem) => (l.printAs ? printAsWord(l) || null : null)   // the word the print shows (REG-555)

/** A milestone as a version stores it (a `quote_payments` row, live or in a kept snapshot). */
export type PaymentRowLike = { id: string; name: string; description: string | null; pct: number; fixedMinor?: number | null }
/** A version's milestones as two versions compare them: the printed words, the share or fixed fee, the amount on that version's total. */
export const paymentsForDiff = (rows: PaymentRowLike[], totalMinor: number): DiffPayment[] => {
  const amounts = paymentAmounts(rows, totalMinor)
  return rows.map((p, i) => ({ id: p.id, label: (p.description || p.name || '').trim(), pct: p.pct, fixedMinor: isFixedRow(p, i) ? p.fixedMinor ?? null : null, amountMinor: amounts[i] ?? 0 }))
}
type ItemRowLike = Diffable & { unit: string | null; gstPct: number; optional?: boolean | null; printAs?: string | null; printAsText?: string | null; visibility: string }
/** A version as the change summary reads it — its lines, its milestones, its total and its own pricing. `discounts` = the named discounts, or
    their stored JSON (a snapshot's `discounts_json`). */
export function versionState(version: number, items: ItemRowLike[], payments: PaymentRowLike[], pricing: { totalMinor: number; additionalDiscountMode: string; additionalDiscountValue: number; gstEnabled: boolean; discounts: NamedDiscount[] | string | null | undefined
  /** (wave C — item 1) the version's offer (`quotes.grades_json`), whether its client chose (`grade_pick`), and its second total where known */
  gradesJson?: string | null; gradePick?: number | null; total2Minor?: number | null }): SummaryState {
  /* a snapshot kept before a column existed lacks it: read as the column's default, never as a change */
  const n = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
  const total = n(pricing.totalMinor)
  return {
    version, items: items.map((i) => ({ ...i, name: i.name ?? '', qty: n(i.qty), unit: i.unit ?? null, costMinor: n(i.costMinor), markupMinor: n(i.markupMinor), discountPct: n(i.discountPct), gstPct: n(i.gstPct, NaN), visibility: i.visibility ?? 'visible', status: i.status ?? 'Pending', optional: !!i.optional, printAs: i.printAs ?? null, printAsText: i.printAsText ?? null })),
    payments: paymentsForDiff(payments.map((p) => ({ ...p, pct: n(p.pct) })), total), totalMinor: total,
    pricing: { additionalDiscountMode: pricing.additionalDiscountMode === 'amount' ? 'amount' : 'pct', additionalDiscountValue: n(pricing.additionalDiscountValue), gstEnabled: pricing.gstEnabled !== false, discounts: Array.isArray(pricing.discounts) ? pricing.discounts : parseDiscounts(typeof pricing.discounts === 'string' ? pricing.discounts : null) },
    ...gradesState(items, pricing),
  }
}
/* (wave C — item 1) A version's two grades: their names while it offers them and no grade is chosen, and its second total — kept with it, else
   worked from its lines (each graded line's second price) on its own pricing */
function gradesState(items: ItemRowLike[], p: Parameters<typeof versionState>[3]): Pick<SummaryState, 'grades' | 'total2Minor' | 'offered'> {
  if (p.gradesJson === undefined) return {}   // the caller doesn't say: the summary names no grade and says nothing of the offer
  const g = parseQuoteGrades(p.gradesJson)
  if (!g) return { offered: null }
  const offered: [string, string] = [gradeName(g, 1), gradeName(g, 2)]
  if (p.gradePick === 1 || p.gradePick === 2) return { offered }
  const n = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
  const lines = items.map((i) => ({ ...i, qty: n(i.qty), costMinor: n(i.costMinor), markupMinor: n(i.markupMinor), discountPct: n(i.discountPct), gstPct: n(i.gstPct, 9), status: i.status ?? 'Pending', optional: !!i.optional, printAs: i.printAs ?? null }))
  const total2 = typeof p.total2Minor === 'number' ? p.total2Minor : quoteTotals(inGrade(lines, 2), { additionalDiscountMode: p.additionalDiscountMode, additionalDiscountValue: n(p.additionalDiscountValue), gstEnabled: p.gstEnabled !== false, discounts: Array.isArray(p.discounts) ? p.discounts : parseDiscounts(typeof p.discounts === 'string' ? p.discounts : null) }).totalMinor
  return { grades: offered, total2Minor: total2, offered }
}
/** A kept version's stored snapshot (`quote_versions.snapshot_json`) as the change summary reads it — null when it can't be read. */
export function snapshotState(version: number, json: string): SummaryState | null {
  try {
    const raw = JSON.parse(json) as { quote?: { amountMinor?: number; additionalDiscountMode?: string; additionalDiscountValue?: number; gstEnabled?: boolean; discountsJson?: string | null; /* (wave C — item 1) */ gradesJson?: string | null; gradePick?: number | null; amount2Minor?: number | null }; items?: ItemRowLike[]; payments?: PaymentRowLike[] }
    if (!raw.quote || !Array.isArray(raw.items) || !Array.isArray(raw.payments)) return null
    const q = raw.quote
    return versionState(version, raw.items, raw.payments, { totalMinor: q.amountMinor ?? 0, additionalDiscountMode: q.additionalDiscountMode ?? 'pct', additionalDiscountValue: q.additionalDiscountValue ?? 0, gstEnabled: q.gstEnabled ?? true, discounts: q.discountsJson ?? null, gradesJson: q.gradesJson ?? null, gradePick: q.gradePick ?? null, total2Minor: q.amount2Minor ?? null })
  } catch { return null }
}

/** One version against the one before it, in plain words. Pure. */
export function changeSummary(prev: SummaryState, cur: SummaryState, o: SummaryAudience = {}): ChangeSummary {
  const client = o.client ?? null
  const seen = (l: SummaryItem) => !client || l.visibility === 'visible'
  const money = !client || client.prices
  const sectionName = (items: SummaryItem[], id: string | null) => (id ? items.find((g) => g.id === id)?.name?.trim() || 'a section' : 'no section')
  /* a line's figures: its quantity, and its amount where the reader sees prices — an optional work never counts in the total, a word prints instead */
  /* (UAT round 2026-11-01, wave C — item 1) where both versions offer two grades, each grade's money is named by its grade ("E1 rate … · E0 rate …") */
  const g = prev.offered && cur.offered ? cur.offered : null
  const prev2 = g ? secondOf(prev.items) : new Map<string, Diffable>(), cur2 = g ? secondOf(cur.items) : new Map<string, Diffable>()
  const amountWords = (l: SummaryItem, two: Second) => { const l2 = two.get(l.id); return l2 && g ? `${g[0]} ${m2(lineTotalMinor(l))} · ${g[1]} ${m2(lineTotalMinor(l2))}` : m2(lineTotalMinor(l)) }
  const figuresIn = (l: SummaryItem, two: Second) => [qtyText(l.qty, l.unit), ...(money && !printWord(l) ? [amountWords(l, two)] : printWord(l) ? [printWord(l)!] : [])].join(' · ')
  const figures = (l: SummaryItem) => figuresIn(l, prev2.has(l.id) && !cur2.has(l.id) ? prev2 : cur2)
  const added = (l: SummaryItem) => `Added ${said(l.name)} — ${figuresIn(l, cur2)}${l.optional ? ' (optional)' : ''}`
  const prevById = new Map(prev.items.filter((i) => i.kind === 'item').map((i) => [i.id, i]))
  const curLines = cur.items.filter((i) => i.kind === 'item')
  const out: string[] = []
  let untouched = 0
  for (const l of curLines) {
    const p = prevById.get(l.id)
    if (!p || (client && !seen(p) && seen(l))) { if (seen(l)) out.push(added(l)); continue }   // to the client, a line shown again is a line added
    if (!seen(l) && !seen(p)) continue
    if (client && seen(p) && !seen(l)) { out.push(`Removed ${said(p.name)}`); continue }   // …and a line hidden is a line gone
    const moves: string[] = []
    if (p.name.trim() !== l.name.trim()) moves.push(`renamed from ${said(p.name)}`)
    if ((p.parentId ?? null) !== (l.parentId ?? null)) moves.push(`moved from ${sectionName(prev.items, p.parentId)} to ${sectionName(cur.items, l.parentId)}`)
    /* (the wave's landing — item 6a) a Client qty prints in the quantity's place: the client reads the words it printed and prints now; the studio
       reads the number's move and the words' move apart (invented copy) */
    const pw = qtyWordsOf(p), lw = qtyWordsOf(l), carried = pw !== undefined && lw !== undefined
    const printedQty = (x: SummaryItem, w: string | null | undefined) => (w === NO_QTY ? 'nothing' : w ? said(w) : qtyText(x.qty, x.unit))
    if (client && carried && (pw !== null || lw !== null)) { const a = printedQty(p, pw), b = printedQty(l, lw); if (a !== b) moves.push(`quantity ${a} → ${b}`) }
    else if (p.qty !== l.qty || (p.unit ?? '') !== (l.unit ?? '')) moves.push((p.unit ?? '') === (l.unit ?? '') ? `quantity ${qtyText(p.qty, null)} → ${qtyText(l.qty, l.unit)}` : `quantity ${qtyText(p.qty, p.unit)} → ${qtyText(l.qty, l.unit)}`)   // "48 → 50 ft run"; the unit twice only when it changed
    if (!client && carried && pw !== lw) moves.push(pw === null ? `client qty set to ${said(lw!)}` : lw === null ? 'client qty cleared' : `client qty ${said(pw)} → ${said(lw)}`)
    const p2 = prev2.get(p.id), l2 = cur2.get(l.id), both = !!g && !!p2 && !!l2   // (wave C — item 1) each grade's rate, named
    if (money && unitPriceMinor(p) !== unitPriceMinor(l)) moves.push(`${both ? `${g![0]} ` : ''}rate ${m2(unitPriceMinor(p))} → ${m2(unitPriceMinor(l))}`)
    if (money && both && unitPriceMinor(p2!) !== unitPriceMinor(l2!)) moves.push(`${g![1]} rate ${m2(unitPriceMinor(p2!))} → ${m2(unitPriceMinor(l2!))}`)
    if (p.discountPct !== l.discountPct) moves.push(`discount ${pctText(p.discountPct)} → ${pctText(l.discountPct)}`)
    if (!client && Number.isFinite(p.gstPct) && Number.isFinite(l.gstPct) && p.gstPct !== l.gstPct) moves.push(`GST ${pctText(p.gstPct)} → ${pctText(l.gstPct)}`)
    if (!!p.optional !== !!l.optional) moves.push(l.optional ? 'now optional' : 'no longer optional')
    if ((p.printAs ?? null) !== (l.printAs ?? null) || (p.printAs === 'custom' && (p.printAsText ?? '') !== (l.printAsText ?? ''))) moves.push(l.printAs === 'package' ? 'now prints as a package' : p.printAs === 'package' && !printWord(l) ? 'no longer prints as a package' : printWord(l) ? `now prints ${said(printWord(l)!)}` : 'prints its price again')   // (UAT row 521, wave A — F's request)
    if (!client && p.visibility !== l.visibility) moves.push(l.visibility === 'visible' ? 'shown to the client again' : 'now hidden from the client')
    if (!client && optionalMoved(p, l)) moves.push(!l.optionalMinor ? 'optional figure removed' : !p.optionalMinor ? `optional figure ${m2(l.optionalMinor)}` : `optional figure ${m2(p.optionalMinor)} → ${m2(l.optionalMinor)}`)   // (Cut 9) (invented copy) — the studio's reading: on the client's, its column may not print, and the paper strikes it where it does
    if (descMoved(p, l)) moves.push('description changed')   // (UAT round 2026-11-01 — row 526) a line's words are a change too (invented copy)
    if (moves.length) out.push(`${said(l.name)}: ${moves.join(' · ')}`)
    else untouched++
  }
  const curIds = new Set(curLines.map((i) => i.id))
  for (const p of prevById.values()) if (!curIds.has(p.id) && p.status !== 'Declined' && seen(p)) out.push(`Removed ${said(p.name)} — ${figures(p)}`)
  /* the quote's own pricing */
  const pp = prev.pricing, cp = cur.pricing
  const discWord = (mode: string, v: number) => (mode === 'amount' ? m2(Math.round(v * 100)) : pctText(v))
  if (pp.additionalDiscountMode !== cp.additionalDiscountMode || pp.additionalDiscountValue !== cp.additionalDiscountValue) out.push(`Additional discount ${discWord(pp.additionalDiscountMode, pp.additionalDiscountValue)} → ${discWord(cp.additionalDiscountMode, cp.additionalDiscountValue)}`)
  for (const d of cp.discounts) { const was = pp.discounts.find((x) => x.id === d.id); if (!was) out.push(`Discount ${said(d.label || 'Discount')} added — ${discWord(d.mode, d.value)}`); else if (was.mode !== d.mode || was.value !== d.value || was.label !== d.label) out.push(`Discount ${said(d.label || 'Discount')}: ${discWord(was.mode, was.value)} → ${discWord(d.mode, d.value)}`) }
  for (const d of pp.discounts) if (!cp.discounts.some((x) => x.id === d.id)) out.push(`Discount ${said(d.label || 'Discount')} taken off`)
  if (pp.gstEnabled !== cp.gstEnabled) out.push(cp.gstEnabled ? 'GST added' : 'GST taken off')
  /* (wave C — item 1) the quote's own offer (invented copy) */
  if (prev.offered !== undefined && cur.offered !== undefined) {   // both versions say what they offered
    if (!prev.offered && cur.offered) out.push(`Two grades offered — ${cur.offered[0]} and ${cur.offered[1]}`)
    else if (prev.offered && !cur.offered) out.push('Two grades no longer offered')
  }
  /* the schedule */
  if (!client || client.schedule) {
    const d = diffPayments(prev.payments, cur.payments)
    const share = (fixed: boolean, pct: number, amountMinor: number) => (fixed ? m2(amountMinor) : pctText(pct))   // a fixed fee is its amount, a share its %
    cur.payments.forEach((p, i) => {
      if (d.added.has(i)) out.push(`Payment schedule: added ${said(p.label)} — ${share(p.fixedMinor != null, p.pct, p.amountMinor)}`)
      const w = d.changed.get(i)
      if (w) out.push(`Payment schedule: ${said(p.label)}${w.label !== p.label ? ` (was ${said(w.label)})` : ''} ${share(w.fixed, w.pct, w.amountMinor)} → ${share(p.fixedMinor != null, p.pct, p.amountMinor)}`)
    })
    for (const r of d.removed) out.push(`Payment schedule: removed ${said(r.row.label)}`)
  }
  return { from: prev.version, to: cur.version, lines: out, untouched, totalBefore: prev.totalMinor, totalAfter: cur.totalMinor,
    ...(prev.grades && cur.grades && typeof prev.total2Minor === 'number' && typeof cur.total2Minor === 'number' ? { grades: cur.grades, total2Before: prev.total2Minor, total2After: cur.total2Minor } : {}) }
}
/** (wave C — item 1) The totals' words: "Total S$A → S$B", or with two grades "Total E1 S$A → S$B · E0 S$C → S$D" (unchanged ones said so). */
export function totalWords(s: ChangeSummary, lead = 'Total'): string {
  const one = (a: number, b: number) => (a !== b ? `${m2(a)} → ${m2(b)}` : `unchanged at ${m2(b)}`)
  if (s.grades && typeof s.total2Before === 'number' && typeof s.total2After === 'number') return `${lead} ${s.grades[0]} ${one(s.totalBefore, s.totalAfter)} · ${s.grades[1]} ${one(s.total2Before, s.total2After)}`
  return s.totalBefore !== s.totalAfter ? `${lead} ${m2(s.totalBefore)} → ${m2(s.totalAfter)}` : `${lead} unchanged at ${m2(s.totalAfter)}`
}

/** The summary as one text — Version History's Copy and the WhatsApp message. `limit` keeps a message short: "and n more changes". */
/** (UAT round 2026-11-01 — item 5) `r`: the quote names its versions R1, R2 … (`usesRNames`) — "What changed in R2 (from R1):". */
export function summaryText(s: ChangeSummary, o: { title?: boolean; limit?: number; r?: boolean } = {}): string {
  const lines = o.limit && s.lines.length > o.limit ? [...s.lines.slice(0, o.limit), `and ${s.lines.length - o.limit} more ${s.lines.length - o.limit === 1 ? 'change' : 'changes'}`] : s.lines
  const total = totalWords(s)   // (wave C — item 1) each grade's, where both versions offered two
  return [
    ...(o.title === false ? [] : [`What changed in ${versionPhrase(s.to, !!o.r)} (from ${versionPhrase(s.from, !!o.r)}):`]),
    ...(lines.length ? lines.map((l) => `• ${l}`) : ['• No line changed']),
    `${total}${s.untouched ? ` · ${s.untouched} ${s.untouched === 1 ? 'line' : 'lines'} untouched` : ''}`,
  ].join('\n')
}
