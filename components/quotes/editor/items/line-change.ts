import { lineMarks, revName, type Diffable, type LineMark, type LineWas, type RemovedMark } from '@/lib/quotes/diff'
import { money2 } from '@/lib/quotes/math'

/**
 * (UX audit Q10) What a line is since the quote's kept versions — Version History counts "2 changed", and the Items table shows which.
 * (UAT round 2026-11-01, wave A — item 5, Urban Home's row 570: "add the revision pills in one column … the optional filter All / R1 / R2")
 * Every revision's marks, not only the last one's: a line keeps the versions it came in and changed in (`marks`), the Revision column shows
 * them all and its chips filter by one. The yellow tint and `kind` stay this revision's own — a line marked only in an earlier revision has
 * `kind` null, so a quote three revisions on isn't tinted all over (row 570: "It's very chaotic right now").
 */
export type LineChange = { kind: 'added' | 'changed' | null; since: number; was: LineWas | null; marks: LineMark[] }
/** The lines' changes by id — and, on a revision, the lines taken out along the way and whether the quote names its versions R1, R2 … */
export type LineChanges = Map<string, LineChange> & { revision?: boolean; removed?: RemovedMark[]; r?: boolean
  /** (UAT round 2026-11-01, wave C — item 1) the quote offers two grades: their names — each grade's moves are named by them */
  grades?: [string, string] | null }
export type KeptStep = { version: number; items: Diffable[] }

/** The kept versions' lines, read once from their snapshots (Version History's rows) — the oldest first; an unreadable one is left out. */
export function keptSteps(versions: { version: number; snapshotJson: string }[] | null | undefined): KeptStep[] {
  const out: KeptStep[] = []
  for (const v of versions ?? []) {
    try { const j = JSON.parse(v.snapshotJson) as { items?: Diffable[] }; if (Array.isArray(j.items)) out.push({ version: v.version, items: j.items }) } catch { /* a snapshot that can't be read leaves no marks */ }
  }
  return out.sort((a, b) => a.version - b.version)
}

/** The quote's lines against its kept versions, keyed by line id. `version` is the one being worked on; `r` = it names versions R1, R2 …. */
export function lineChanges(steps: KeptStep[], lines: Diffable[], version: number, r = false, /** (wave C — item 1) the quote's two grades' names */ grades: [string, string] | null = null): LineChanges {
  const out: LineChanges = Object.assign(new Map<string, LineChange>(), { revision: version > 1, r, grades })
  if (version < 2 || !steps.length) return out
  const m = lineMarks(steps, { version, items: lines })
  /* (UAT round 2026-11-01, wave B — item 2) a line whose quantity follows the home's areas: its quantity's move says "from the areas" (the page's
     "a quantity moved by an area is marked like any change, with 'from the areas' in its hint") — on the studio's screen only */
  const linked = new Set(lines.filter((l) => !!(l as { qtyRef?: string | null }).qtyRef).map((l) => l.id))
  for (const [id, marks0] of m.lines) {
    const marks = linked.has(id) ? marks0.map((mk) => (mk.now ? { ...mk, now: { ...mk.now, fromAreas: true } as LineWas } : mk)) : marks0
    const last = marks[marks.length - 1]!
    const mine = last.version === version
    out.set(id, { kind: mine ? last.kind : null, since: version - 1, was: mine && last.kind === 'changed' ? last.was ?? null : null, marks })
  }
  out.removed = m.removed
  return out
}

/** What a mark says: "New in R1", or what moved in it — "Changed in R2: Qty 582 → 586 sqft · S$6,984.00 → S$7,032.00". `unit` = the line's now. */
export function markWords(mk: LineMark, r: boolean, unit: string | null, grades: [string, string] | null = null): string {
  const name = revName(mk.version, r)
  if (mk.kind === 'added') return `New in ${name}`
  const moves = moveWords(mk, unit, grades)
  return `Changed in ${name}${moves ? `: ${moves}` : ''}`
}
/** A changed mark's moves alone (the filtered row's second line): the old name, the quantity, the rate, the amount, the description. */
export function moveWords(mk: LineMark, unit: string | null, /** (wave C — item 1) */ grades: [string, string] | null = null): string {
  const w = mk.was, n = mk.now
  if (mk.kind !== 'changed' || !w || !n) return ''
  const qty = (q: number) => (Number.isInteger(q) ? String(q) : String(Number(q.toFixed(3))))
  const parts: string[] = []
  if (w.name.trim() !== n.name.trim()) parts.push(`Was “${w.name.trim() || 'Untitled'}”`)
  if (w.qty !== n.qty) parts.push(`Qty ${qty(w.qty)} → ${qty(n.qty)}${unit ? ` ${unit}` : ''}${(n as LineWas & { fromAreas?: boolean }).fromAreas ? ' from the areas' : ''}`)   // (wave B — item 2, invented copy after the page)
  /* (UAT round 2026-11-01, wave C — item 1) where both versions price a second grade, each grade's moves are named: "E1 S$… → S$… · E0 S$… → S$…" */
  const two = grades && w.g2 && n.g2 ? grades : null
  const first = two ? `${two[0]} ` : ''
  if (w.unitPriceMinor !== n.unitPriceMinor) parts.push(`${first}${two ? 'rate' : 'Rate'} ${money2(w.unitPriceMinor)} → ${money2(n.unitPriceMinor)}`)
  if (w.totalMinor !== n.totalMinor) parts.push(`${first}${money2(w.totalMinor)} → ${money2(n.totalMinor)}`)
  if (two && w.g2!.unitPriceMinor !== n.g2!.unitPriceMinor) parts.push(`${two[1]} rate ${money2(w.g2!.unitPriceMinor)} → ${money2(n.g2!.unitPriceMinor)}`)
  if (two && w.g2!.totalMinor !== n.g2!.totalMinor) parts.push(`${two[1]} ${money2(w.g2!.totalMinor)} → ${money2(n.g2!.totalMinor)}`)
  if (w.optionalMinor !== undefined && n.optionalMinor !== undefined && (w.optionalMinor ?? null) !== (n.optionalMinor ?? null)) parts.push(!n.optionalMinor ? 'Optional figure removed' : !w.optionalMinor ? `Optional figure ${money2(n.optionalMinor)}` : `Optional ${money2(w.optionalMinor)} → ${money2(n.optionalMinor)}`)   // (Cut 9) (invented copy)
  if (w.descChanged) parts.push('Description changed')
  /* (UAT round 2026-11-01, the wave's landing — item 6a) the words printed in the quantity's place (invented copy) */
  if (w.qtyText !== undefined && n.qtyText !== undefined && (w.qtyText ?? null) !== (n.qtyText ?? null)) parts.push(w.qtyText === null ? `Client qty set to “${n.qtyText}”` : n.qtyText === null ? 'Client qty cleared' : `Client qty “${w.qtyText}” → “${n.qtyText}”`)
  return parts.join(' · ')   // (invented copy, after the drawing's "Qty 582 → 586 sqft · S$6,984.00 → S$7,032.00")
}

/** The tag's words and its tooltip — every mark the line carries ("R1 · R2"), and what each said. */
export function changeTag(c: LineChange, r = false, unit: string | null = null, grades: [string, string] | null = null): { label: string; help: string } {
  return { label: c.marks.map((mk) => revName(mk.version, r)).join(' · '), help: c.marks.map((mk) => markWords(mk, r, unit, grades)).join(' — ') }
}

/** (item 5, row 570) The revisions the column can filter by — each with the lines it marked that are on the quote now, and the lines it took out. */
export function revisionsOf(changes: LineChanges | null | undefined): { version: number; lines: number; removed: RemovedMark[] }[] {
  if (!changes?.revision) return []
  const at = new Map<number, { lines: Set<string>; removed: RemovedMark[] }>()
  const of = (v: number) => { let x = at.get(v); if (!x) { x = { lines: new Set(), removed: [] }; at.set(v, x) } return x }
  for (const [id, c] of changes) for (const mk of c.marks) of(mk.version).lines.add(id)
  for (const rm of changes.removed ?? []) of(rm.version).removed.push(rm)
  return [...at.entries()].sort((a, b) => a[0] - b[0]).map(([version, x]) => ({ version, lines: x.lines.size, removed: x.removed }))
}
/** (item 5, row 570) The lines one revision marked, and the sections above them (the rows their numbers need) — the filter's rows. */
export function linesOfRevision(changes: LineChanges | null | undefined, version: number, items: { id: string; parentId: string | null }[]): Set<string> | null {
  if (!changes?.revision) return null
  const byId = new Map(items.map((i) => [i.id, i]))
  const keep = new Set<string>()
  for (const [id, c] of changes) {
    if (!c.marks.some((mk) => mk.version === version)) continue
    keep.add(id)
    let p = byId.get(id)?.parentId ?? null
    const seen = new Set<string>()
    while (p && !seen.has(p)) { keep.add(p); seen.add(p); p = byId.get(p)?.parentId ?? null }
  }
  return keep
}
