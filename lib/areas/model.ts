/**
 * (UAT round 2026-11-01, wave B — item 2: "The home's areas, kept on the lead"; Urban Home's rows 500 · 588 · 572 · 577 · 644 and their owner's
 * note Q-N6) The home's areas key, pure — client-safe, no server imports.
 *
 * His decision: the key lives ON THE LEAD (one per home, so every quote and revision of it reads the same rooms), it is edited in the quote
 * editor from a "Home & areas" section right after General info, typed into like the Items table — and a line's quantity can point at an area
 * and follow it. The proposal's option B, as recommended:
 *   - a row per room: Room, Level (shown once a second level is used), then the measures — Floor in mm² · m² · ft², Wall in m² · ft², and the
 *     home's own named measures (Ceiling, Skirting) in m² · ft²; type in any unit and the others follow: m² = mm² ÷ 1,000,000, ft² = m² × 10.764
 *     (row 500's own formulas — 1.0's `SQM_TO_SQFT`);
 *   - a measure is kept in m² (the one figure), the units are its views;
 *   - "=" in a line's Qty picks one or more areas, with a factor (× 1.05 for waste) — the line keeps the link (`QtyRef`) and follows it.
 * 1.0 (Urban Home's port branch, `quote-areas-panel.tsx` · `qty-from-areas-field.tsx` · `quote-formulas.ts`) kept a key per quote, picked areas in
 * the add / edit item drawer and read slugs in formulas ("=area.living_room.wall.sqft * 12") — what the studio found heavy; none of that here.
 */

/** ft² in a m² — row 500: "ft2 = m2 × 10.764" (1.0's SQM_TO_SQFT). */
export const FT2_PER_M2 = 10.764
/** mm² in a m² — row 500: "m2 = mm2 / 1000000". */
export const MM2_PER_M2 = 1_000_000

export type AreaUnit = 'm2' | 'ft2' | 'mm2'
export const AREA_UNITS: readonly AreaUnit[] = ['m2', 'ft2', 'mm2']
export const UNIT_LABEL: Record<AreaUnit, string> = { m2: 'm²', ft2: 'ft²', mm2: 'mm²' }
export const isAreaUnit = (u: unknown): u is AreaUnit => u === 'm2' || u === 'ft2' || u === 'mm2'

/** The two measures every home has; the home may hide either (row 577: "allow deleting measurement type / column" — 1.0 hid the built-ins). */
export type BuiltIn = 'floor' | 'wall'
export const BUILT_INS: readonly BuiltIn[] = ['floor', 'wall']
/** A measure the studio named for this home ("Add a measure": Ceiling, Skirting) — deleted outright, with an Undo. */
export type NamedMeasure = { id: string; name: string; /** (Dane, 2026-11-06) an added column is an exclusion: the area it is taken off — Wall when unsaid. (Cut 9 2026-11-07) `'none'`: a measure of its own, off nothing */ from?: MeasureFrom }
/** (Dane, 2026-11-06) The area an exclusion is taken off. */
export type AreaOf = 'floor' | 'wall'
/** (Cut 9 2026-11-07 — restores REG-3954 beside Dane's exclusions, 1.0's `QuoteAreaEntry.kinds`) What an added measure does: taken off an area (an exclusion),
    or `'none'` — its own figure per room (Ceiling, Skirting): a line can follow it, and it takes nothing off Floor or Wall. */
export type MeasureFrom = AreaOf | 'none'
/** The key's own shape: the named measures in order and the built-ins hidden. */
export type AreaShape = { named: NamedMeasure[]; hidden: BuiltIn[]; /** (Dane, 2026-11-06) Table settings › Doors and windows off: no estimate comes off any room's wall area */ noOpenings?: boolean }
/** A measure's key: 'floor' · 'wall' · a named measure's id. */
export type MeasureKey = string

/** One room, its measures in m² (null = not typed yet). */
export type Room = { id: string; name: string; level: string | null; position: number; floor: number | null; wall: number | null; extra: Record<string, number>
  /* (Dane's Home & areas round, 2026-11-05 — lib/areas/sizes.ts) the room's length and width in mm, what its openings take off its walls,
     whether Floor / Wall were typed over, and where its figures came from (null = typed or checked) */
  length?: number | null; width?: number | null; /** its own height, mm (null = the home's usual) */ height?: number | null; openings?: number | null; floorOwn?: boolean; wallOwn?: boolean; source?: RoomSource | null }
/** Where a room's figures came from: printed on the floor plan · the lead's 3D layout · the planner's usual flat (to be checked). */
export type RoomSource = 'plan' | 'layout' | 'usual'
export const isRoomSource = (s: unknown): s is RoomSource => s === 'plan' || s === 'layout' || s === 'usual'
/** The home's key as the editor and the lead read it. `ceilingMm` = the home's ceiling height (null = the usual); `layout` = the lead's latest
    3D layout, when it has one (its rooms can fill the key). */
export type HomeAreas = { leadId: string; rooms: Room[]; shape: AreaShape; ceilingMm?: number | null; layout?: { id: string; name: string } | null }

/** A line's link to the home's areas: the rooms' measures added, times the factor, in the unit. */
export type QtyPart = { room: string; m: MeasureKey }
export type QtyRef = { parts: QtyPart[]; factor: number; unit: AreaUnit }

/* ── units ── */
/** A figure kept in m², in a unit. */
export const toUnit = (m2: number, unit: AreaUnit): number => (unit === 'ft2' ? m2 * FT2_PER_M2 : unit === 'mm2' ? m2 * MM2_PER_M2 : m2)
/** A figure typed in a unit, in m² — kept whole (no rounding), so a figure typed in ft² reads back the same in ft². */
export const fromUnit = (v: number, unit: AreaUnit): number => (unit === 'ft2' ? v / FT2_PER_M2 : unit === 'mm2' ? v / MM2_PER_M2 : v)
/** Two places for m² and ft², a whole number for mm² — the drawing's figures ("29.00 · 312.16", "29,000,000"). */
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
export function figure(m2: number | null | undefined, unit: AreaUnit): string {
  if (m2 === null || m2 === undefined || !Number.isFinite(m2)) return ''
  const v = toUnit(m2, unit)
  return unit === 'mm2' ? Math.round(v).toLocaleString('en-SG') : round2(v).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
/** The figure as a box edits it: no grouping, two places (mm² whole) — "9.3" stays "9.30". */
export function editFigure(m2: number | null | undefined, unit: AreaUnit): string {
  if (m2 === null || m2 === undefined || !Number.isFinite(m2)) return ''
  const v = toUnit(m2, unit)
  return unit === 'mm2' ? String(Math.round(v)) : round2(v).toFixed(2)
}
/** What a box holds as a number: commas dropped; '' = cleared (null); junk = undefined (refused). */
export function readTyped(text: string): number | null | undefined {
  const t = text.replace(/,/g, '').trim()
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 && n <= 1e12 ? n : undefined
}

/** A line's unit as an area unit — "sqft" · "sq ft" · "ft²" · "ft2" → ft², "sqm" · "m²" → m², "mm²" → mm²; anything else (Lot, ft run) null. */
export function areaUnitOf(lineUnit: string | null | undefined): AreaUnit | null {
  const u = (lineUnit ?? '').toLowerCase().replace(/[\s.]/g, '').replace('²', '2')
  if (['sqft', 'ft2', 'sf', 'sqf', 'squarefeet', 'squarefoot', 'psf'].includes(u)) return 'ft2'
  if (['sqm', 'm2', 'sm', 'squaremetre', 'squaremeter', 'squaremetres', 'squaremeters'].includes(u)) return 'm2'
  if (['mm2', 'sqmm'].includes(u)) return 'mm2'
  return null
}
/** The word a line's unit takes when its quantity comes from areas in `unit` and its own unit isn't one — the studio's own word when its
    units list has one ("sqft"), else the plain one. */
export function unitWordFor(unit: AreaUnit, studioUnits: readonly string[] = []): string {
  const own = studioUnits.find((u) => areaUnitOf(u) === unit)
  return own ?? (unit === 'ft2' ? 'sqft' : unit === 'm2' ? 'sqm' : 'mm²')
}

/* ── the key's shape ── */
export const EMPTY_SHAPE: AreaShape = { named: [], hidden: [] }
export function parseShape(json: string | null | undefined): AreaShape {
  if (!json) return EMPTY_SHAPE
  try {
    const raw = JSON.parse(json) as { named?: unknown; hidden?: unknown; noOpenings?: unknown }
    const named = Array.isArray(raw.named) ? raw.named.filter((m): m is NamedMeasure => !!m && typeof (m as NamedMeasure).id === 'string' && typeof (m as NamedMeasure).name === 'string').map((m) => ({ id: m.id.slice(0, 40), name: cleanName(m.name, 30) || 'Measure', ...(m.from === 'floor' || m.from === 'none' ? { from: m.from } : {}) })) : []
    const hidden = Array.isArray(raw.hidden) ? BUILT_INS.filter((b) => (raw.hidden as unknown[]).includes(b)) : []
    return { named: named.slice(0, 12), hidden, ...(raw.noOpenings === true ? { noOpenings: true } : {}) }
  } catch { return EMPTY_SHAPE }
}
export const shapeJson = (s: AreaShape): string | null => (s.named.length || s.hidden.length || s.noOpenings ? JSON.stringify({ named: s.named, hidden: s.hidden, ...(s.noOpenings ? { noOpenings: true } : {}) }) : null)
export function parseExtra(json: string | null | undefined): Record<string, number> {
  if (!json) return {}
  try {
    const raw = JSON.parse(json) as Record<string, unknown>
    const out: Record<string, number> = {}
    for (const [k, v] of Object.entries(raw ?? {})) if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out[k.slice(0, 40)] = v
    return out
  } catch { return {} }
}
/** A name as the key keeps it: one line, no "=", "+", "×" or "*" (they are the Qty cell's own words), at most `max` letters. */
export const cleanName = (s: string, max = 60) => s.replace(/[=+×*]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)

/** A measure the home shows: its key, its name, and the units its columns show (row 500: Floor in mm² too). */
export type Measure = { key: MeasureKey; name: string; units: AreaUnit[]; named: boolean; /** an added measure's area, or `'none'` (named ones only) */ from?: MeasureFrom }
/** (Cut 9 2026-11-07) A measure the studio added that comes off an area — it reads with a minus. A measure of its own (`'none'`) is a figure like Floor's. */
export const isExclusion = (m: Pick<Measure, 'named' | 'from'>) => m.named && m.from !== 'none'
export function measuresOf(shape: AreaShape): Measure[] {
  return [
    ...(shape.hidden.includes('floor') ? [] : [{ key: 'floor', name: 'Floor', units: ['mm2', 'm2', 'ft2'] as AreaUnit[], named: false }]),
    ...(shape.hidden.includes('wall') ? [] : [{ key: 'wall', name: 'Wall', units: ['m2', 'ft2'] as AreaUnit[], named: false }]),
    ...shape.named.map((m) => ({ key: m.id, name: m.name, units: ['m2', 'ft2'] as AreaUnit[], named: true, from: m.from ?? 'wall' })),
  ]
}
/** A measure's name — null when the home no longer has it (a named one deleted). A hidden built-in still has its name. */
export function measureName(shape: AreaShape, m: MeasureKey): string | null {
  if (m === 'floor') return 'Floor'
  if (m === 'wall') return 'Wall'
  return shape.named.find((x) => x.id === m)?.name ?? null
}
/** (Dane, 2026-11-06) The area an added column (an exclusion) is taken off — Wall when it was added before exclusions had one; (Cut 9) `'none'`: nothing. */
export const exclusionArea = (shape: AreaShape, m: MeasureKey): MeasureFrom => (shape.named.find((x) => x.id === m)?.from ?? 'wall')
/** What a room's exclusions take off one area, m². (Cut 9) A measure of its own (`'none'`) takes nothing off either. */
export function excludedOf(room: Room, shape: AreaShape, area: AreaOf): number {
  return shape.named.reduce((n, x) => n + ((x.from ?? 'wall') === area ? Math.max(0, room.extra[x.id] ?? 0) : 0), 0)
}
/** Whether a room has a wall exclusion of its own. (Dane's option 2, item 58 — REG-5340) The door-and-window estimate stays beside it, and both come off. */
export const hasWallExclusion = (room: Pick<Room, 'extra'>, shape: AreaShape) => shape.named.some((x) => (x.from ?? 'wall') === 'wall' && (room.extra[x.id] ?? 0) > 0)
/** A room's figure for a measure, in m². With the home's shape, Floor and Wall are AFTER the room's exclusions (what a line's Qty follows);
    without it, the figure as stored (the typed or worked-out area). */
export function valueOf(room: Room, m: MeasureKey, shape?: AreaShape): number | null {
  if (m === 'floor' || m === 'wall') {
    const v = m === 'floor' ? room.floor : room.wall
    if (v === null || !shape) return v
    return Math.max(0, v - excludedOf(room, shape, m))
  }
  return room.extra[m] ?? null
}

/* ── the home's totals ── */
/** The rooms' floor total, in m² — null while no room has a floor figure. His answer b: the lead's Floor area IS this, in ft². */
export function floorTotalM2(rooms: readonly Room[]): number | null {
  const v = rooms.map((r) => r.floor).filter((x): x is number => typeof x === 'number')
  return v.length ? v.reduce((a, b) => a + b, 0) : null
}
/** The lead's Area size (sq ft, whole) from the rooms — null while no room has a floor figure. */
export function areaSqftOf(rooms: readonly Room[]): number | null {
  const t = floorTotalM2(rooms)
  return t === null ? null : Math.round(toUnit(t, 'ft2'))
}
/** "6 rooms · floor 72.10 m² · 776.08 ft²" — the section's line (the drawing's). */
export function homeLine(rooms: readonly Room[]): string {
  const n = rooms.length
  const t = floorTotalM2(rooms)
  return [`${n} ${n === 1 ? 'room' : 'rooms'}`, t !== null ? `floor ${figure(t, 'm2')} m² · ${figure(t, 'ft2')} ft²` : null].filter(Boolean).join(' · ')
}
/** "6 rooms · 776 ft²" — the lead's info column (the page's "Where else": "Home & areas · 6 rooms · 776 ft²"). */
export function homeShort(rooms: readonly Room[]): string {
  const n = rooms.length
  const s = areaSqftOf(rooms)
  return [`${n} ${n === 1 ? 'room' : 'rooms'}`, s !== null ? `${s.toLocaleString('en-SG')} ft²` : null].filter(Boolean).join(' · ')
}
/** Whether the Level column shows: once a level is used — a home on one floor never names it; a landed home's second floor does (the drawing's
    "shown only once a second level is used"). A room's ⋮ › Set its level brings the column in for the first one. */
export const showsLevel = (rooms: readonly Room[]) => rooms.some((r) => !!(r.level ?? '').trim())

/* ── a line's link ── */
export function parseRef(json: string | null | undefined): QtyRef | null {
  if (!json) return null
  try {
    const raw = JSON.parse(json) as { parts?: unknown; factor?: unknown; unit?: unknown }
    const parts = Array.isArray(raw.parts) ? raw.parts.filter((p): p is QtyPart => !!p && typeof (p as QtyPart).room === 'string' && typeof (p as QtyPart).m === 'string').map((p) => ({ room: p.room.slice(0, 64), m: p.m.slice(0, 40) })) : []
    if (!parts.length || !isAreaUnit(raw.unit)) return null
    const f = typeof raw.factor === 'number' && Number.isFinite(raw.factor) && raw.factor > 0 && raw.factor <= 100 ? raw.factor : 1
    return { parts: parts.slice(0, 24), factor: f, unit: raw.unit }
  } catch { return null }
}
export const refJson = (r: QtyRef | null): string | null => (r && r.parts.length ? JSON.stringify({ parts: r.parts, factor: r.factor, unit: r.unit }) : null)

/** A link's quantity from the home as it is — two places; null when a part no longer exists (its room or its named measure gone): the line
    keeps its figure and stops following. A part not typed yet counts 0. */
export function resolveRef(home: Pick<HomeAreas, 'rooms' | 'shape'>, ref: QtyRef | null): number | null {
  if (!ref) return null
  let m2 = 0
  for (const p of ref.parts) {
    const room = home.rooms.find((r) => r.id === p.room)
    if (!room || measureName(home.shape, p.m) === null) return null
    m2 += valueOf(room, p.m, home.shape) ?? 0   // (Dane, 2026-11-06) a line follows the area after its exclusions
  }
  return round2(toUnit(m2, ref.unit) * ref.factor)
}
/** A part in words — "Kitchen floor"; a gone part "a removed area". */
export function partWords(home: Pick<HomeAreas, 'rooms' | 'shape'>, p: QtyPart): string {
  const room = home.rooms.find((r) => r.id === p.room)
  const m = measureName(home.shape, p.m)
  return room && m ? `${room.name} ${m.toLowerCase()}` : 'a removed area'
}
/** The link in words — the drawing's hover: "Living and dining floor + Kitchen floor × 1.05". */
export function refWords(home: Pick<HomeAreas, 'rooms' | 'shape'>, ref: QtyRef): string {
  return `${ref.parts.map((p) => partWords(home, p)).join(' + ')}${ref.factor !== 1 ? ` × ${Number(ref.factor.toFixed(4))}` : ''}`
}
/** Every area the Qty cell's list offers: each room's each shown measure that holds a figure, in the home's order. */
export type AreaOption = { room: string; m: MeasureKey; label: string; words: string; m2: number }
export function areaOptions(home: Pick<HomeAreas, 'rooms' | 'shape'>): AreaOption[] {
  const out: AreaOption[] = []
  const ms = measuresOf(home.shape)
  for (const r of home.rooms) for (const m of ms) {
    const v = valueOf(r, m.key, home.shape)   // (Dane, 2026-11-06) Floor / Wall after their exclusions
    if (v === null) continue
    out.push({ room: r.id, m: m.key, label: `${r.name} · ${m.name}`, words: `${r.name} ${m.name.toLowerCase()}`, m2: v })
  }
  return out
}
/** The lines that read a room (any of its measures) — "Used by 3 lines". */
export function linesUsing<T extends { id: string; qtyRef?: string | null }>(lines: readonly T[], roomId: string, m?: MeasureKey): T[] {
  return lines.filter((l) => { const r = parseRef(l.qtyRef); return !!r && r.parts.some((p) => p.room === roomId && (m === undefined || p.m === m)) })
}
/** (wave B landing, REG-4038) How many lines a list of rows is: a part counts as its built-up line — "Used by 1 line" for a product whose
    quantity and whose first part both follow the floor (Break into parts on a linked line carries the link to its first part). */
export const lineCount = (rows: readonly { id: string; kind?: string; parentId?: string | null }[]): number => new Set(rows.map((r) => (r.kind === 'part' && r.parentId ? r.parentId : r.id))).size
/** Whether a line's quantity is what its link reads today (a sent quote keeps its figure; a draft follows). */
export const followsNow = (home: Pick<HomeAreas, 'rooms' | 'shape'>, line: { qty: number; qtyRef?: string | null }): boolean => {
  const v = resolveRef(home, parseRef(line.qtyRef))
  return v === null || round2(line.qty) === v
}

/* ── the Qty cell's words ── */
/** A factor typed at the end: "× 1.05", "x1.05", "* 1.05", "×5%" (a waste of 5% → 1.05). */
const FACTOR = /\s*[×x*]\s*(\d+(?:\.\d+)?)\s*(%?)\s*$/i
/** What a Qty box's "=" text says: the parts picked so far (each segment between "+" matched to an area), the segment being typed (the list's
    filter) and the factor. `done` = every segment is an area (none being typed). */
export function readExpr(text: string, options: readonly AreaOption[]): { parts: QtyPart[]; typing: string; factor: number; done: boolean; unknown: boolean } {
  let s = text.replace(/^\s*=\s*/, '')
  let factor = 1
  const f = FACTOR.exec(s)
  if (f) { const n = Number(f[1]); factor = f[2] ? 1 + n / 100 : n; s = s.slice(0, f.index) }
  const segs = s.split('+').map((x) => x.trim())
  const norm = (x: string) => x.toLowerCase().replace(/[·]/g, ' ').replace(/\s+/g, ' ').trim()
  const parts: QtyPart[] = []
  let unknown = false
  segs.forEach((seg, i) => {
    if (!seg) return
    const o = options.find((x) => norm(x.words) === norm(seg) || norm(x.label) === norm(seg))
    if (o) parts.push({ room: o.room, m: o.m })
    else if (i < segs.length - 1) unknown = true
  })
  const last = segs[segs.length - 1] ?? ''
  const lastIsArea = !!last && options.some((x) => norm(x.words) === norm(last) || norm(x.label) === norm(last))
  const typing = lastIsArea ? '' : last
  return { parts, typing, factor: Number.isFinite(factor) && factor > 0 ? factor : 1, done: !typing && parts.length > 0 && !unknown, unknown }
}
/** The options a typed segment narrows to — every word of it somewhere in the area's words. */
export function filterOptions(options: readonly AreaOption[], typed: string): AreaOption[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return [...options]
  return options.filter((o) => { const t = o.label.toLowerCase(); return words.every((w) => t.includes(w)) })
}
/** The box's text for a link — "= Living and dining floor + Kitchen floor × 1.05". */
export function exprOf(home: Pick<HomeAreas, 'rooms' | 'shape'>, ref: QtyRef): string {
  return `= ${refWords(home, ref)}`
}
