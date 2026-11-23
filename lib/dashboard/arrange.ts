/*
 * (the calm Dashboard 2026-11-21 — Urban Home's U-47 "they can customise, move here, move there"; Vicky's "Go for dashboard and quotes", the
 * drawing ds-arr-calm.png) **Arrange cards**, pure and client-safe: the member's own order of the Dashboard's cards — the two columns a desk
 * and a tablet held sideways draw, and apart from them the one column a tablet upright and a phone read (the studio's one-column order is not
 * the two columns read in turn — Projects comes before Pipeline there and Site photos last — so each keeps its own). Kept on the member's
 * record (`members.dashboard_prefs`, beside the cards they hid — lib/dashboard/frame.ts `DashPrefs`), the same in Whole studio and Just me (the
 * card set is the role's in both). Only the order the member changed is stored; a card their role holds that the stored order doesn't name
 * (a role changed, a card added) takes the studio's own place, and a card the role doesn't hold is never placed.
 *
 * Moves count only the cards the page DRAWS (`drawn`): a hidden card, or one with nothing to show today, keeps its place in the order but
 * is stepped over — Move up always moves a card above the one you see above it.
 */
import type { DashCardKey } from './frame'

export type DashColumn = 'act' | 'glance'
export type DashColumns = Record<DashColumn, DashCardKey[]>

/** The cards that move: every card of the two columns. The Pulse figures and the greeting stay put. */
export const MOVABLE: readonly DashCardKey[] = ['needs', 'day', 'pipeline', 'projects', 'team', 'site']
/** The studio's own order at a desk (the calm pass's drawn frames): Needs your attention · Your day · Site photos on the left, Pipeline ·
    Projects · Team workload on the right. */
export const STUDIO_COLUMNS: Readonly<DashColumns> = { act: ['needs', 'day', 'site'], glance: ['pipeline', 'projects', 'team'] }
/** …and in one column (the first pass's reading order): Needs your attention · Your day · Projects · Pipeline · Team workload · Site photos. */
export const STUDIO_LINE: readonly DashCardKey[] = ['needs', 'day', 'projects', 'pipeline', 'team', 'site']
export const COLUMNS: readonly DashColumn[] = ['act', 'glance']
export const otherColumn = (c: DashColumn): DashColumn => (c === 'act' ? 'glance' : 'act')
/** When the page is one column (dashboard.module.css draws the same widths): a tablet upright, a phone held sideways, a phone. */
export const ONE_COLUMN = '(max-width: 1024px) and (orientation: portrait), (max-width: 1024px) and (max-height: 500px), (max-width: 767px)'

const isMovable = (k: unknown): k is DashCardKey => typeof k === 'string' && (MOVABLE as readonly string[]).includes(k)
/** The role's cards that move, in the role's order (lib/dashboard/frame.ts `cardsFor`). */
export const movableOf = (cards: readonly DashCardKey[]): DashCardKey[] => cards.filter(isMovable)

/** A stored order as the record holds it — each card once, only cards that move; anything else is not an order (null). */
export function parseColumns(v: unknown): DashColumns | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Partial<Record<DashColumn, unknown>>
  if (!Array.isArray(o.act) || !Array.isArray(o.glance)) return null
  const seen = new Set<DashCardKey>()
  const keep = (list: unknown[]) => list.filter((k): k is DashCardKey => isMovable(k) && !seen.has(k) && !!seen.add(k))
  const act = keep(o.act), glance = keep(o.glance)
  return act.length + glance.length ? { act, glance } : null
}
export function parseLine(v: unknown): DashCardKey[] | null {
  if (!Array.isArray(v)) return null
  const seen = new Set<DashCardKey>()
  const line = v.filter((k): k is DashCardKey => isMovable(k) && !seen.has(k) && !!seen.add(k))
  return line.length ? line : null
}
/** Why a stored order is refused (null = fine): only the role's own cards, each once. */
export function orderRefusal(keys: unknown[], cards: readonly DashCardKey[]): string | null {
  const own = movableOf(cards)
  if (keys.some((k) => typeof k !== 'string' || !(own as readonly string[]).includes(k))) return 'That card isn’t on your page'
  if (new Set(keys).size !== keys.length) return 'A card can only be in one place'
  return null
}

/** Puts a card the stored order doesn't name where the studio's own order has it: after the nearest card before it there, else before the
    nearest after it, else at the end. */
function placeMissing(list: DashCardKey[], k: DashCardKey, studio: readonly DashCardKey[]): DashCardKey[] {
  const at = studio.indexOf(k)
  for (let i = at - 1; i >= 0; i--) { const j = list.indexOf(studio[i]!); if (j >= 0) return [...list.slice(0, j + 1), k, ...list.slice(j + 1)] }
  for (let i = at + 1; i < studio.length; i++) { const j = list.indexOf(studio[i]!); if (j >= 0) return [...list.slice(0, j), k, ...list.slice(j)] }
  return [...list, k]
}

/** The two columns as the member's page draws them — their own order where they kept one, the studio's otherwise; only the role's cards. */
export function columnsOf(cards: readonly DashCardKey[], own: DashColumns | null): DashColumns {
  const set = movableOf(cards)
  const inSet = (k: DashCardKey) => set.includes(k)
  if (!own) return { act: STUDIO_COLUMNS.act.filter(inSet), glance: STUDIO_COLUMNS.glance.filter(inSet) }
  const out: DashColumns = { act: own.act.filter(inSet), glance: own.glance.filter(inSet) }
  for (const k of set) {
    if (out.act.includes(k) || out.glance.includes(k)) continue
    const col: DashColumn = STUDIO_COLUMNS.act.includes(k) ? 'act' : 'glance'
    out[col] = placeMissing(out[col], k, STUDIO_COLUMNS[col])
  }
  return out
}
/** The one column as the member's page reads it — their own order where they kept one, the studio's otherwise. */
export function lineOf(cards: readonly DashCardKey[], own: DashCardKey[] | null): DashCardKey[] {
  const set = movableOf(cards)
  if (!own) return STUDIO_LINE.filter((k) => set.includes(k))
  let out = own.filter((k) => set.includes(k))
  for (const k of set) if (!out.includes(k)) out = placeMissing(out, k, STUDIO_LINE)
  return out
}

const sameList = (a: readonly DashCardKey[], b: readonly DashCardKey[]) => a.length === b.length && a.every((k, i) => b[i] === k)
export const sameColumns = (a: DashColumns, b: DashColumns) => sameList(a.act, b.act) && sameList(a.glance, b.glance)
export const sameLine = sameList
/** The page is in the studio's own order — both ways it draws (Reset has nothing to put back). */
export const isStudioOrder = (cards: readonly DashCardKey[], cols: DashColumns, line: readonly DashCardKey[]) =>
  sameColumns(cols, columnsOf(cards, null)) && sameList(line, lineOf(cards, null))

export const columnOfCard = (cols: DashColumns, k: DashCardKey): DashColumn | null => (cols.act.includes(k) ? 'act' : cols.glance.includes(k) ? 'glance' : null)

type Drawn = (k: DashCardKey) => boolean

/** One step up or down a list among the cards drawn: before the drawn card above it, after the drawn card below it (null: nothing there). */
export function stepIn(list: readonly DashCardKey[], k: DashCardKey, dir: -1 | 1, drawn: Drawn): DashCardKey[] | null {
  const i = list.indexOf(k)
  if (i < 0) return null
  const rest = list.filter((x) => x !== k)
  if (dir < 0) {
    for (let j = i - 1; j >= 0; j--) if (drawn(list[j]!)) { const at = rest.indexOf(list[j]!); return [...rest.slice(0, at), k, ...rest.slice(at)] }
  } else {
    for (let j = i + 1; j < list.length; j++) if (drawn(list[j]!)) { const at = rest.indexOf(list[j]!) + 1; return [...rest.slice(0, at), k, ...rest.slice(at)] }
  }
  return null
}
export function stepColumns(cols: DashColumns, k: DashCardKey, dir: -1 | 1, drawn: Drawn): DashColumns | null {
  const c = columnOfCard(cols, k)
  if (!c) return null
  const next = stepIn(cols[c], k, dir, drawn)
  return next ? { ...cols, [c]: next } : null
}
/** A drop: `k` in column `col` before the `index`-th drawn card there (its own place not counted), else right after the last drawn one (at the
    column's end when it draws none). */
export function placeAt(cols: DashColumns, k: DashCardKey, col: DashColumn, index: number, drawn: Drawn): DashColumns {
  const out: DashColumns = { act: cols.act.filter((x) => x !== k), glance: cols.glance.filter((x) => x !== k) }
  out[col] = placeIn(out[col], k, index, drawn)
  return out
}
function placeIn(list: DashCardKey[], k: DashCardKey, index: number, drawn: Drawn): DashCardKey[] {
  const seen = list.filter(drawn)
  if (index < seen.length) { const at = list.indexOf(seen[index]!); return [...list.slice(0, at), k, ...list.slice(at)] }
  const last = seen.length ? list.indexOf(seen[seen.length - 1]!) + 1 : list.length
  return [...list.slice(0, last), k, ...list.slice(last)]
}
/** The one column's drop: before the `index`-th drawn card (its own place not counted). */
export function placeInLine(line: readonly DashCardKey[], k: DashCardKey, index: number, drawn: Drawn): DashCardKey[] {
  return placeIn(line.filter((x) => x !== k), k, index, drawn)
}
/** Move to the other column: the same place there, counted in drawn cards (the first card of the right column becomes the left's first). */
export function toOtherColumn(cols: DashColumns, k: DashCardKey, drawn: Drawn): DashColumns | null {
  const c = columnOfCard(cols, k)
  if (!c) return null
  const at = cols[c].slice(0, cols[c].indexOf(k)).filter(drawn).length
  return placeAt(cols, k, otherColumn(c), at, drawn)
}
/** Whether Move to the other column changes what the page shows: another card is drawn somewhere (alone on the page, a card fills it either way). */
export const canChangeColumn = (cols: DashColumns, k: DashCardKey, drawn: Drawn) => [...cols.act, ...cols.glance].some((x) => x !== k && drawn(x))

/** The one column's CSS order for each card (dashboard.module.css): the first card 3 — before a phone's Pulse figures at 4 —, the rest 5, 6, …
    after a tablet's at 2. The studio's line gives Needs 3 · Your day 5 · Projects 6 · Pipeline 7 · Team 8 · Site 9, the first pass's own. */
export function lineOrders(line: readonly DashCardKey[]): Partial<Record<DashCardKey, number>> {
  return Object.fromEntries(line.map((k, i) => [k, i === 0 ? 3 : 4 + i]))
}

/* ── the ghost's seed (lib/ghost-shapes.server.ts → the Dashboard's ghost): the member's own order as flags, the seed's one kind of value —
   `<p>.own`, each right-column card's `<p>.<card>.glance`, and for every two cards `<p>.<a>.<b>` when a comes first ── */
export const COLUMNS_SEED = 'dashboard.layout'
export const LINE_SEED = 'dashboard.line'
function pairFlags(prefix: string, seq: readonly DashCardKey[]): Record<string, boolean> {
  const out: Record<string, boolean> = { [`${prefix}.own`]: true }
  for (let i = 0; i < seq.length; i++) for (let j = i + 1; j < seq.length; j++) out[`${prefix}.${seq[i]}.${seq[j]}`] = true
  return out
}
/** The member's own orders as the seed's flags (none for an order they never changed: the ghost draws the studio's). */
export function arrangeSeed(cols: DashColumns | null, line: readonly DashCardKey[] | null): Record<string, boolean> {
  return {
    ...(cols ? { ...pairFlags(COLUMNS_SEED, [...cols.act, ...cols.glance]), ...Object.fromEntries(cols.glance.map((k) => [`${COLUMNS_SEED}.${k}.glance`, true])) } : {}),
    ...(line ? pairFlags(LINE_SEED, line) : {}),
  }
}
/** …read back for the role's cards. */
export function arrangeFromSeed(seed: Record<string, boolean>, cards: readonly DashCardKey[]): { columns: DashColumns; line: DashCardKey[] } {
  const set = movableOf(cards)
  const order = (prefix: string) => (a: DashCardKey, b: DashCardKey) => (seed[`${prefix}.${a}.${b}`] ? -1 : seed[`${prefix}.${b}.${a}`] ? 1 : 0)
  const own = seed[`${COLUMNS_SEED}.own`] ? {
    act: set.filter((k) => !seed[`${COLUMNS_SEED}.${k}.glance`]).sort(order(COLUMNS_SEED)),
    glance: set.filter((k) => seed[`${COLUMNS_SEED}.${k}.glance`]).sort(order(COLUMNS_SEED)),
  } : null
  const line = seed[`${LINE_SEED}.own`] ? [...set].sort(order(LINE_SEED)) : null
  return { columns: columnsOf(cards, own), line: lineOf(cards, line) }
}
