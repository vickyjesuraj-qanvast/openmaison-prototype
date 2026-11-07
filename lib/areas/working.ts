/**
 * (Dane, 2026-11-06 — "all these should be communicated in the UI") How a room's Floor area or Wall area is reached, line by line, for the table's ⓘ
 * and the phone's room sheet: the area from its size (or "Typed by you"), the door-and-window estimate Wall area starts with and where it came
 * from, then each exclusion taken off, and the result — the figure the table shows and a line's Qty follows. Pure, client-safe.
 */
import { figure, hasWallExclusion, UNIT_LABEL, type AreaOf, type AreaShape, type AreaUnit, type Room, valueOf } from './model'
import { ceilingOf, floorWorked, heightOf, lengthOk, ONE_DOOR_M2, wallWorked } from './sizes'

export type WorkLine = { label: string; m2: number; minus: boolean }
export type Working = { title: string; lines: WorkLine[]; total: number | null }

const metres = (mm: number) => `${Number((mm / 1000).toFixed(2))} m`

/** Where a room's door-and-window estimate came from, in words. */
function estimateWords(room: Room): string {
  if (room.openings === null || room.openings === undefined) return 'Doors and windows (estimate · one door)'
  if (room.source === 'usual') return 'Doors and windows (estimate · typical measurements)'
  if (room.source === 'layout') return 'Doors and windows (from the 3D layout)'
  if (room.source === 'plan') return 'Doors and windows (estimate · the floor plan)'
  return 'Doors and windows (estimate)'
}

export function areaWorking(room: Room, area: AreaOf, shape: AreaShape, ceilingMm: number | null): Working {
  const lines: WorkLine[] = []
  if (area === 'floor') {
    if (floorWorked(room) && lengthOk(room.length) && lengthOk(room.width)) lines.push({ label: `${metres(room.length)} × ${metres(room.width)}`, m2: (room.length * room.width) / 1_000_000, minus: false })
    else if (room.floor !== null) lines.push({ label: 'Typed by you', m2: room.floor, minus: false })
  } else if (wallWorked(room) && lengthOk(room.length) && lengthOk(room.width)) {
    const around = 2 * (room.length + room.width)
    const h = heightOf(room.height, ceilingMm)
    lines.push({ label: `${metres(around)} around × ${metres(ceilingOf(h))} high`, m2: (around / 1000) * (ceilingOf(h) / 1000), minus: false })
    if (!shape.noOpenings) lines.push({ label: estimateWords(room), m2: room.openings ?? ONE_DOOR_M2, minus: true })   // Table settings › Doors and windows off: none
  } else if (room.wall !== null) lines.push({ label: 'Typed by you', m2: room.wall, minus: false })
  for (const x of shape.named) {
    const v = room.extra[x.id] ?? 0
    if ((x.from ?? 'wall') === area && v > 0) lines.push({ label: x.name, m2: v, minus: true })
  }
  return { title: `${area === 'floor' ? 'Floor area' : 'Wall area'} · ${room.name}`, lines, total: valueOf(room, area, shape) }
}

/** (Cut 9 2026-11-07) Whether a door-and-window estimate really comes off this room's wall area: the home's switch on, the wall worked out from its
    size (a typed wall takes none), and an amount above nothing. */
export const estimateComesOff = (room: Room, shape: AreaShape) => !shape.noOpenings && wallWorked(room) && (room.openings ?? ONE_DOOR_M2) > 0
/** (Cut 9 2026-11-07, Dane's note under item 56) A write gave this room its first wall exclusion while an estimate comes off its wall. A floor
    exclusion never counts. `shapeNow`: the home's shape after the write, when the write moved a measure between areas. */
export const firstWallExclusion = (was: Room, now: Room | undefined, shape: AreaShape, shapeNow: AreaShape = shape) => !!now && !hasWallExclusion(was, shape) && hasWallExclusion(now, shapeNow) && estimateComesOff(was, shape)

/** A working line's figure in the table's unit — "− 20.58 m²". */
export const workFigure = (l: Pick<WorkLine, 'm2' | 'minus'>, unit: AreaUnit) => `${l.minus ? '− ' : ''}${figure(l.m2, unit)} ${UNIT_LABEL[unit]}`
