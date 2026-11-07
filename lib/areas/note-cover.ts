/**
 * (Cut 9 2026-11-07 — Dane's review, item 25; Vicky's "as recommended") Which typical rooms the note has already told this browser about — pure, so the
 * old stored format can be proved. Okay covers the rooms typical at that moment; a typical room added afterwards isn't covered, so the note, the ⚠ and
 * the yellow figures come back for it alone; covered rooms stay quiet. A room's id stays on the list when the room goes (an Undo brings it back as it was).
 *
 * Stored under `om.areas.noteHidden`, per browser:
 *   the old format  ["lead-a", "lead-b"]             the leads dismissed for good;
 *   this format     { "lead-a": ["room-1", "room-2"], "lead-b": "*" }
 * `"*"` = dismissed in the old format and not read yet: every room counts as covered until the home is read, and the rooms it holds at that first read
 * are the ones covered (`coverRooms`).
 */
export type Cover = '*' | readonly string[]
export type Covers = Readonly<Record<string, Cover>>
const HOMES = 200, ROOMS = 200
const isText = (x: unknown): x is string => typeof x === 'string' && x.length > 0

/** What the browser holds, whichever format it is in; anything else reads as nothing. */
export function parseCovers(raw: string | null | undefined): Covers {
  let v: unknown
  try { v = JSON.parse(raw ?? 'null') } catch { return {} }
  if (Array.isArray(v)) return Object.fromEntries(v.filter(isText).map((id) => [id, '*' as const]))
  if (!v || typeof v !== 'object') return {}
  const out: Record<string, Cover> = {}
  for (const [lead, c] of Object.entries(v)) {
    if (c === '*') out[lead] = '*'
    else if (Array.isArray(c)) out[lead] = c.filter(isText)
  }
  return out
}
/** What this visit knows joined with what the browser holds (a refused storage leaves the visit's memory the only record): a home read here keeps its rooms. */
export function joinCovers(memory: Covers, stored: Covers): Covers {
  const out: Record<string, Cover> = { ...stored }
  for (const [lead, m] of Object.entries(memory)) {
    const s = stored[lead]
    if (m === '*') { if (s === undefined) out[lead] = '*'; continue }
    out[lead] = s === undefined || s === '*' ? m : [...new Set([...s, ...m])]
  }
  return out
}
/** These rooms covered too. On a home still in the old format they replace its "*": they are the rooms it holds at its first read. */
export function coverRooms(covers: Covers, leadId: string, roomIds: readonly string[]): Covers {
  const had = covers[leadId]
  const was = had === undefined || had === '*' ? [] : had
  return { ...covers, [leadId]: [...new Set([...was, ...roomIds])].slice(-ROOMS) }
}
/** The form it is stored in, the oldest homes giving way. */
export const coversJson = (covers: Covers) => JSON.stringify(Object.fromEntries(Object.entries(covers).slice(-HOMES)))
