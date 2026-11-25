/** (round 6 2026-11-22 — U-37) Whether this browser last chose the Timeline view on Projects (the address wins) — the listing and its ghost read it. */
export const TIMELINE_KEY = 'om.projects.timeline'
/** What the Timeline view drew last in this browser — its loader draws the same (REG-817's rule): the clash line, and how many project rows. */
export const TIMELINE_SHAPE_CLASH = 'om.shape.projects.timeline.clash'
export const TIMELINE_SHAPE_ROWS = 'om.shape.projects.timeline.rows'
/** …and each row's shape — its lanes (0 = no schedule yet, 1–3) and its project cell's lines of words (the name 1–2, its line 1–2: they wrap) — one
    hex digit a row, the first row the lowest: the rows' heights in the loader. */
export const TIMELINE_SHAPE_LANES = 'om.shape.projects.timeline.lanes'
export type RowShape = { lanes: number; name: number; line: number }
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
export const shapeCode = (rows: RowShape[]) => rows.slice(0, 8).reduce((n, r, i) => n + (clamp(r.lanes, 0, 3) + 4 * (clamp(r.name, 1, 2) - 1 + 2 * (clamp(r.line, 1, 2) - 1))) * 16 ** i, 0)
export const shapeOfCode = (code: number, rows: number): RowShape[] => Array.from({ length: rows }, (_, i) => { const d = Math.floor(code / 16 ** i) % 16, w = Math.floor(d / 4); return { lanes: d % 4, name: 1 + (w % 2), line: 1 + Math.floor(w / 2) } })
/** Before any visit: the demo studio's projects as the listing orders them (one with no schedule yet, three of two lanes, the last name on two
    lines) — the shape a first visit is most likely to meet; the page never writes its shape during its own first reveal (so its loader and its
    reveal stay one ghost), only when it is left.
    (round 9 2026-11-24 — lane PL, P16) …All projects now, the listing's default: the four open ones, then the three completed (two with no schedule
    yet, one of one lane). */
export const SHAPE_FALLBACK = shapeCode([{ lanes: 0, name: 1, line: 1 }, { lanes: 2, name: 1, line: 1 }, { lanes: 2, name: 1, line: 1 }, { lanes: 2, name: 2, line: 1 },
  { lanes: 0, name: 1, line: 1 }, { lanes: 0, name: 1, line: 1 }, { lanes: 1, name: 1, line: 1 }])
/** (round 9, P16) …and how many rows that is — (the standard page 2026-11-25) four on a studio whose listings open on the open ones (the code's first
    four rows) */
export const SHAPE_ROWS_FALLBACK = 7
export const SHAPE_ROWS_OPEN = 4
/** …and the clash line's height as it last drew (its words wrap with the width) */
export const TIMELINE_SHAPE_CLASH_H = 'om.shape.projects.timeline.clashH'
