/**
 * (UAT round 2026-11-01, wave B — item 2) The words a change to the home's areas key is told in — the snackbar after it (with its Undo) and the
 * lead's Activity line — pure, so both read the same sentence. The page's line: "Sarah changed Kitchen floor 9.30 → 9.80 m² · 2 lines moved".
 * (invented copy, after the page's drawing)
 */

/** One thing that changed: a figure, a room added / removed / renamed / its level, a measure added / hidden / shown / deleted. */
export type AreaChange =
  | { kind: 'set'; room: string; measure: string; /** the figures as typed, in `unit` ('' = none) */ from: string; to: string; unit?: string }
  | { kind: 'added' | 'removed'; room: string }
  | { kind: 'renamed'; room: string; to: string }
  | { kind: 'level'; room: string; to: string }
  | { kind: 'measure_added' | 'measure_hidden' | 'measure_shown' | 'measure_deleted'; measure: string }
  /* (Dane's Home & areas round) a room's size typed, the home's ceiling height, a room's usual size marked as checked */
  | { kind: 'size'; room: string; to: string }
  | { kind: 'ceiling'; to: string }
  | { kind: 'height'; room: string; to: string }
  | { kind: 'checked'; room: string }
  /* (Dane, 2026-11-06) an exclusion moved to the other area; (Cut 9) `to: ''` — to none, a measure of its own */
  | { kind: 'measure_moved'; measure: string; to: string }
  | { kind: 'openings'; on: boolean }
  | { kind: 'measure_renamed'; measure: string; to: string }
/** What the lead's Activity keeps for a sitting: its changes and how many quote lines moved with them. */
export type AreasEvent = { changes: AreaChange[]; moved: number }

const q = (s: string) => `“${s}”`
/** One change in words — "Kitchen floor 9.30 → 9.80 m²", "added Bedroom 3". */
export function changeWords(c: AreaChange): string {
  switch (c.kind) {
    case 'set': { const u = c.unit ? ` ${c.unit}` : ''; return c.from ? (c.to ? `${c.room} ${c.measure.toLowerCase()} ${c.from} → ${c.to}${u}` : `${c.room} ${c.measure.toLowerCase()} cleared`) : `${c.room} ${c.measure.toLowerCase()} ${c.to}${u}` }
    case 'added': return `added ${c.room}`
    case 'removed': return `removed ${c.room}`
    case 'renamed': return `renamed ${c.room} to ${q(c.to)}`
    case 'level': return c.to ? `${c.room} on ${c.to}` : `${c.room}’s level cleared`
    case 'measure_added': return `added the measure ${c.measure}`
    case 'measure_hidden': return `hid ${c.measure}`
    case 'measure_shown': return `showed ${c.measure} again`
    case 'measure_deleted': return `deleted the measure ${c.measure}`
    case 'size': return c.to ? `${c.room} ${c.to} mm` : `${c.room}’s size cleared`
    case 'ceiling': return `usual height ${c.to}`
    case 'height': return c.to ? `${c.room} height ${c.to} mm` : `${c.room} back to the usual height`
    case 'checked': return `${c.room} measured`
    case 'measure_moved': return c.to ? `${c.measure} taken off the ${c.to}` : `${c.measure} no longer taken off an area`   // (Cut 9 2026-11-07; invented copy) '' = a measure of its own
    case 'measure_renamed': return `renamed the exclusion ${c.measure} to ${q(c.to)}`
    case 'openings': return c.on ? 'took the doors and windows estimate off the walls again' : 'stopped taking a doors and windows estimate off the walls'
  }
}
export const movedWords = (n: number) => (n ? `${n} ${n === 1 ? 'line' : 'lines'} moved` : '')
/** (invented copy; Cut 9 2026-11-07, Dane's C-06 — the phone's room sheet and the desk's section say the same) A quote past Draft keeps its figures. */
export const keptWords = (n: number) => `${n} ${n === 1 ? 'line here keeps its figure' : 'lines here keep their figures'} until the quote is revised.`
/** (invented copy; Cut 9 2026-11-07, Dane's note under item 56) A room's first own wall exclusion, while a door-and-window estimate comes off its wall:
    the estimate stays and the exclusion comes off as well (option 2, item 58 — REG-5340), and the snackbar says so with the action's Undo. Short so it
    reads in two lines, three after the action's own words (REG-5433); Table settings › Exclusions is where the estimate is turned off. */
export const ESTIMATE_STAYS = 'The door and window estimate comes off too'

/** The Activity line after the actor — "changed Home & areas — Kitchen floor 9.30 → 9.80 m² · 2 lines moved." Four changes at most, then "and
    n more"; a sitting that only added rooms reads "added 6 rooms to Home & areas". */
export function areasEventWords(e: AreasEvent): string {
  const cs = e.changes
  if (!cs.length) return `changed Measurements${e.moved ? ` — ${movedWords(e.moved)}` : ''}.`
  const adds = cs.filter((c) => c.kind === 'added')
  const figuresOfAdded = cs.every((c) => c.kind === 'added' || (c.kind === 'set' && !c.from && adds.some((a) => a.kind === 'added' && a.room === c.room)))
  if (adds.length && figuresOfAdded) return `added ${adds.length === 1 ? (adds[0] as { room: string }).room : `${adds.length} rooms`} to Measurements${e.moved ? ` — ${movedWords(e.moved)}` : ''}.`
  const shown = cs.slice(0, 4).map(changeWords)
  const more = cs.length - shown.length
  return `changed Measurements — ${shown.join('; ')}${more ? `; and ${more} more` : ''}${e.moved ? ` · ${movedWords(e.moved)}` : ''}.`
}
