/**
 * (Dane's Home & areas round, 2026-11-05 — the ideation page https://claude.ai/artifact/GS5DLHdabQha5RjVtRbf59, his "go ahead with your
 * recommendations"; waits for Vicky's sign-off, HOME-AREAS-REVIEW-2026-11-05.md) A room measured the way a designer measures — pure, client-safe.
 *
 *   · a laser meter gives a room's LENGTH and WIDTH in mm; Floor is their product and Wall is the perimeter × the home's ceiling height less what
 *     the doors and windows take — both worked out, both still typed over (the typed figure then stays: `floorOwn` · `wallOwn`);
 *   · a room's figures say where they came from (`RoomSource`): printed on the floor plan, the lead's 3D layout, or the planner's usual flat for
 *     the property type (to be checked) — typed or checked figures carry no tag;
 *   · the usual flat is the 3D Space Planner's own (lib/planner/templates.ts — 1.0's Quick Start Templates), so no size here is made up.
 * Everything stays in m² underneath (lib/areas/model.ts): `floor` / `wall` always hold the figure in force, so links and readers are unchanged.
 */

import { DEFAULT_HEIGHT, OUTDOOR, type Room as PlanRoom, type RoomKind, type Side } from '@/lib/planner/model'
import { templateByKey } from '@/lib/planner/templates'
import { roomsForType } from '@/lib/planner/photo'
import { round2, type Room, type RoomSource } from './model'

/** The home's ceiling height when none is set — the planner's usual wall height (an HDB flat's 2.6 m). */
export const USUAL_CEILING_MM = DEFAULT_HEIGHT * 10
/** A door, when a room's openings aren't known: 0.9 × 2.1 m. */
export const ONE_DOOR_M2 = 0.9 * 2.1
/** A door's height when a layout's door is counted off the wall. */
const DOOR_H_CM = 210
/** A length a box takes, in mm: 100 mm to 100 m. */
export const LENGTH_MIN = 100, LENGTH_MAX = 100_000
export const lengthOk = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v) && v >= LENGTH_MIN && v <= LENGTH_MAX
/** A height a room or the home takes, in mm: 1.5 m (an attic, a loft's low side) to 10 m. */
export const CEILING_MIN = 1500, CEILING_MAX = 10_000

export const ceilingOf = (mm: number | null | undefined): number => (typeof mm === 'number' && mm >= CEILING_MIN && mm <= CEILING_MAX ? mm : USUAL_CEILING_MM)
export const ceilingOk = (mm: unknown): mm is number => typeof mm === 'number' && Number.isFinite(mm) && mm >= CEILING_MIN && mm <= CEILING_MAX
/** (Dane's round) The height a room's walls use, mm: its own when typed, else the home's usual height (null = the planner's 2,600). */
export const heightOf = (roomMm: number | null | undefined, homeMm: number | null | undefined): number => (ceilingOk(roomMm) ? roomMm : ceilingOf(homeMm))

/* ── levels are words that tell rooms apart (Dane's round: "the Level column will just be for identification") — keyed trimmed and in
   lower case, so "Level 2" and "level 2 " are one level ── */
export const levelKey = (level: string | null | undefined) => (level ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
/** The levels a home's rooms use, in the order they first appear, each with the words it is typed in ("Level 2"). */
export function levelsInUse(rooms: readonly { level: string | null }[]): { key: string; label: string }[] {
  const out: { key: string; label: string }[] = []
  for (const r of rooms) { const k = levelKey(r.level); if (k && !out.some((x) => x.key === k)) out.push({ key: k, label: (r.level ?? '').trim() }) }
  return out
}
/** (Dane's round) The pills under a Level box: the levels this home already uses first, then Ground Floor · Level 1 · Level 2 (Dane's
    words) and the next level up once Level 2 is used — narrowed to what is typed; never the box's own words. */
export function levelSuggestions(rooms: readonly { level: string | null }[], typed: string): string[] {
  const used = levelsInUse(rooms).map((l) => (/^\d+$/.test(l.label) ? `Level ${l.label}` : l.label))
  const top = Math.max(0, ...used.map((u) => Number(/^level\s*(\d+)$/i.exec(u)?.[1] ?? 0)))
  const base = ['Ground Floor', 'Level 1', 'Level 2', ...(top >= 2 ? [`Level ${top + 1}`] : [])]   // (invented copy, Dane's words)
  const out: string[] = []
  for (const s of [...used, ...base]) if (!out.some((o) => levelKey(o) === levelKey(s))) out.push(s)
  const t = levelKey(typed)
  return out.filter((s) => levelKey(s) !== t && (!t || levelKey(s).includes(t)))
}
/** Floor from the two lengths, m² — null until both are set. */
export function floorFromSize(lengthMm: number | null | undefined, widthMm: number | null | undefined): number | null {
  return lengthOk(lengthMm) && lengthOk(widthMm) ? (lengthMm * widthMm) / 1_000_000 : null
}
/** Wall from the two lengths, m²: perimeter × the room's height − openings (one door when unknown); never below 0. `heightMm` is the
    height in force (the room's own, else the home's usual — `heightOf`). */
export function wallFromSize(lengthMm: number | null | undefined, widthMm: number | null | undefined, heightMm: number | null | undefined, openingsM2: number | null | undefined): number | null {
  if (!lengthOk(lengthMm) || !lengthOk(widthMm)) return null
  const perimeter = 2 * (lengthMm + widthMm) / 1000
  const off = typeof openingsM2 === 'number' && Number.isFinite(openingsM2) && openingsM2 >= 0 ? openingsM2 : ONE_DOOR_M2
  return Math.max(0, perimeter * (ceilingOf(heightMm) / 1000) - off)
}
export const hasSize = (r: Pick<Room, 'length' | 'width'>) => lengthOk(r.length) && lengthOk(r.width)
/** Whether a figure the table shows is worked out from the room's size (not typed over). */
export const floorWorked = (r: Room) => hasSize(r) && !r.floorOwn
export const wallWorked = (r: Room) => hasSize(r) && !r.wallOwn && r.wall !== null

/** "3,300" — a length as the table shows it. */
export const lengthText = (mm: number | null | undefined) => (lengthOk(mm) ? Math.round(mm).toLocaleString('en-SG') : '')
/** "2.6 m" — a height as the foot line says it. */
export const ceilingText = (mm: number | null | undefined) => `${Number((ceilingOf(mm) / 1000).toFixed(2))} m`

/** A source's tag. (invented copy, after the ideation page) */
export const SOURCE_LABEL: Record<RoomSource, string> = { plan: 'On the plan', layout: 'From the 3D layout', usual: 'Typical size · check' }
/** A source's longer words — the tag's tooltip. (invented copy) */
export const SOURCE_HELP: Record<RoomSource, string> = {
  plan: 'Read from the size printed on the floor plan',
  layout: 'Taken from the lead’s 3D layout — its walls, doors and windows',
  usual: 'A typical size for this kind of home, from the 3D Planner’s flats — measure it on site',
}

/* ── proposed rooms: what a floor plan, a 3D layout or the usual flat offers, before the review saves them ── */

/** A room offered to the key. `kind` drives the usual size and the matching; `openingsM2` what its walls lose (null = one door). */
export type ProposedRoom = { name: string; kind: RoomKind | null; lengthMm: number | null; widthMm: number | null; /** its own height, mm — null = the home's usual */ heightMm?: number | null; floorM2: number | null; openingsM2: number | null; /** (Dane, 2026-11-06) null = typed or pasted by the studio */ source: RoomSource | null; /** shown under the name in the review */ note?: string }

/** A planner room as a proposal: its rectangle (cm) as length × width (mm, the longer first), its doors and windows — and any side left open —
    taken off the walls at the room's own height. Outdoor rooms (a porch) are left out; a balcony keeps its floor only. */
export function proposedFromPlan(r: PlanRoom, source: RoomSource): ProposedRoom | null {
  if (r.kind === 'outdoor') return null
  const a = r.w * 10, b = r.d * 10
  const sideLen = (s: Side) => (s === 'n' || s === 's' ? r.w : r.d)
  const h = r.height || DEFAULT_HEIGHT
  let off = 0   // cm²
  for (const o of r.openings) if (r.walls[o.side]) off += o.width * (o.kind === 'door' ? Math.min(DOOR_H_CM, h) : (o.height ?? 120))
  for (const s of ['n', 'e', 's', 'w'] as Side[]) if (!r.walls[s]) off += sideLen(s) * h
  return {
    name: r.name, kind: r.kind, lengthMm: Math.max(a, b), widthMm: Math.min(a, b), floorM2: (a * b) / 1_000_000,
    heightMm: OUTDOOR.includes(r.kind) || h === DEFAULT_HEIGHT ? null : h * 10,   // a room at the usual height follows the home's
    openingsM2: OUTDOOR.includes(r.kind) ? null : round2(off / 10_000), source,
  }
}

/** The planner's usual flat for a property type, as proposals tagged "usual" — and its name for the door ("Start from an HDB 4-Room"). */
export function usualRooms(propertyType: string | null | undefined): { rooms: ProposedRoom[]; flatName: string } {
  const { rooms: listed } = roomsForType(propertyType)
  const key = flatKeyOf(propertyType)
  const t = templateByKey(key)
  const pool = [...(t?.rooms ?? [])]
  const out: ProposedRoom[] = []
  for (const l of listed) {
    const i = pool.findIndex((p) => p.name === l.name) >= 0 ? pool.findIndex((p) => p.name === l.name) : pool.findIndex((p) => p.kind === l.kind)
    const match = i >= 0 ? pool.splice(i, 1)[0] : (t?.rooms.find((p) => p.kind === l.kind) ?? null)
    const p = match ? proposedFromPlan({ ...match, name: l.name }, 'usual') : null
    if (p) out.push(p)
  }
  return { rooms: out, flatName: t?.name ?? 'HDB 4-Room' }
}
/** The planner flat a property type reads as — the same rule as `roomsForType` (lib/planner/photo.ts). */
function flatKeyOf(propertyType: string | null | undefined): string {
  const t = (propertyType ?? '').toLowerCase()
  if (/landed/.test(t)) return 'landed'
  if (/^(hdb|bto)/.test(t)) return /[23]-room/.test(t) ? 'hdb-3' : /5-room|executive/.test(t) ? 'hdb-5' : 'hdb-4'
  if (/executive condo/.test(t)) return 'condo-3'
  if (/condo|penthouse/.test(t)) return /studio|1-bedder|2-bedder/.test(t) ? 'condo-2' : 'condo-3'
  return 'hdb-4'
}
/** The usual room for a kind — a plan's room with no printed size takes it. */
export function usualFor(kind: RoomKind | null, propertyType: string | null | undefined): ProposedRoom | null {
  if (!kind) return null
  const r = templateByKey(flatKeyOf(propertyType))?.rooms.find((x) => x.kind === kind)
  return r ? proposedFromPlan(r, 'usual') : null
}

/** Names already in the key — a proposal with one is offered unticked ("Already in the list"), never written over. */
export const nameKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
