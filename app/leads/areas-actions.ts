'use server'

import { randomUUID } from 'node:crypto'
import { and, desc, eq, inArray, isNull } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { leadRooms, leads, quoteItems, quotes, spaceLayouts } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'
import { revalidateLead } from '@/lib/leads/queries'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { deskRefusal } from '@/lib/quotes/desk'
import { isRefusal, refuse, type Refusal } from '@/lib/company/template-rules'
import { fetchHomeAreas, followDrafts, keepLeadArea, linesMoved, logAreas, retotal, unlogAreas } from '@/lib/areas/queries'
import { cleanName, editFigure, fromUnit, isAreaUnit, measureName, parseRef, parseShape, refJson, shapeJson, UNIT_LABEL, valueOf, type AreaUnit, type BuiltIn, type HomeAreas, type MeasureFrom, type MeasureKey, type NamedMeasure } from '@/lib/areas/model'
import { changeWords, ESTIMATE_STAYS, movedWords, type AreaChange, type AreasEvent } from '@/lib/areas/words'
import { firstWallExclusion } from '@/lib/areas/working'
import { CEILING_MAX, CEILING_MIN, ceilingOk, ceilingText, floorFromSize, heightOf, lengthOk, lengthText, proposedFromPlan, wallFromSize, type ProposedRoom } from '@/lib/areas/sizes'
import { allRooms, type PlanDoc } from '@/lib/planner/model'

/*
 * (UAT round 2026-11-01, wave B — item 2: "The home's areas, kept on the lead"; rows 500 · 588 · 572 · 577 · 644) The key's writes. Each one:
 *   1. answers the editors' role rule (`deskRefusal`, Marketing) and Who sees leads before anything is read;
 *   2. writes the rooms or the key's shape;
 *   3. follows: the home's DRAFT quotes' linked lines take their new quantity (lib/areas/queries.ts `followDrafts`) — a quote the client has keeps
 *      its figures until it is revised;
 *   4. keeps the lead's one fact (his answer b): its Area size is the rooms' floor total;
 *   5. tells the lead's Activity (one line per sitting) and answers what the snackbar says, with the Undo that puts it all back.
 * A refusal answers `{ error: <the rule> }`.
 */

const GONE_LEAD = 'This lead was deleted since the quote was opened'
const GONE_ROOM = 'That room was removed since the quote was opened'
const NOT_YOURS = 'Only the members who see this lead change its home’s areas'
const TOO_MANY = 'A home holds 60 rooms at most'
const MEASURES_FULL = 'A home holds 12 measures of its own at most'

/** What every write answers: the key as it is now, the sentence for the snackbar, whether the asking quote's lines changed, and the Undo. */
export type AreasDone = { home: HomeAreas; /** the snackbar's sentence — '' when there is nothing to tell (a figure typed that moved no line) */ message: string; reload: boolean; undo: AreasUndo; areaSqft: number | null }
/** Everything a write changed, as it was — the snackbar's Undo hands it back. */
export type AreasUndo = { leadId: string; rooms: RoomRow[]; shape: string | null; /** (Dane's Home & areas round) the home's usual height as it was */ ceilingMm?: number | null; /** a moved line's quantity (its link stays); an unlinked one's link too */ lines: { id: string; qty: number; qtyRef?: string | null }[]; event: { id: string; before: AreasEvent | null } | null }
type RoomRow = { id: string; position: number; name: string; level: string | null; floorM2: number | null; wallM2: number | null; extraJson: string | null; createdAt: number; updatedAt: number
  /* (Dane's Home & areas round) */ lengthMm: number | null; widthMm: number | null; heightMm: number | null; openingsM2: number | null; floorOwn: boolean; wallOwn: boolean; source: string | null }

async function gate(leadId: string): Promise<Refusal | null> {
  const no = await deskRefusal(); if (no) return no
  const [l] = await db.select({ id: leads.id, deletedAt: leads.deletedAt }).from(leads).where(eq(leads.id, leadId)).limit(1)
  if (!l || l.deletedAt) return refuse(GONE_LEAD)
  if (!(await canOpenLead(await fetchViewer(), leadId))) return refuse(NOT_YOURS)
  return null
}
async function before(leadId: string): Promise<{ rooms: RoomRow[]; shape: string | null; ceilingMm: number | null }> {
  const [rows, [l]] = await Promise.all([db.select().from(leadRooms).where(eq(leadRooms.leadId, leadId)), db.select({ shape: leads.areaMeasures, ceilingMm: leads.ceilingMm }).from(leads).where(eq(leads.id, leadId)).limit(1)])
  return { rooms: rows.map((r) => ({ id: r.id, position: r.position, name: r.name, level: r.level, floorM2: r.floorM2, wallM2: r.wallM2, extraJson: r.extraJson, createdAt: r.createdAt.getTime(), updatedAt: r.updatedAt.getTime(),
    lengthMm: r.lengthMm, widthMm: r.widthMm, heightMm: r.heightMm, openingsM2: r.openingsM2, floorOwn: r.floorOwn, wallOwn: r.wallOwn, source: r.source })), shape: l?.shape ?? null, ceilingMm: l?.ceilingMm ?? null }
}
/** (Dane's Home & areas round) A room's figures in force after its size, its ceiling or a typed figure changed: while both lengths are set, a
    figure not typed over is worked out (Floor = length × width; Wall = perimeter × ceiling − openings). */
function settled(r: { lengthMm: number | null; widthMm: number | null; heightMm?: number | null; openingsM2: number | null; floorOwn: boolean; wallOwn: boolean; floorM2: number | null; wallM2: number | null }, ceilingMm: number | null, /** (Dane, 2026-11-06) the home's Doors and windows switch is off: no estimate comes off the wall */ noOpenings = false): { floorM2: number | null; wallM2: number | null } {
  const f = floorFromSize(r.lengthMm, r.widthMm)
  if (f === null) return { floorM2: r.floorM2, wallM2: r.wallM2 }
  return { floorM2: r.floorOwn ? r.floorM2 : f, wallM2: r.wallOwn ? r.wallM2 : wallFromSize(r.lengthMm, r.widthMm, heightOf(r.heightMm, ceilingMm), noOpenings ? 0 : r.openingsM2) }   // (Dane, 2026-11-06 — his option 2) the door-and-window estimate stays; a wall exclusion is taken off as well, and the working says both   // the room's own height, else the home's usual
}
/** The lines of the home's quotes a write unlinks (a room or a named measure gone): they keep their figure and stop following. */
async function unlinkParts(leadId: string, gone: (p: { room: string; m: string }) => boolean): Promise<{ id: string; qty: number; qtyRef: string | null; quoteId: string }[]> {
  const qs = await db.select({ id: quotes.id }).from(quotes).where(eq(quotes.leadId, leadId))
  if (!qs.length) return []
  const lines = await db.select({ id: quoteItems.id, qty: quoteItems.qty, qtyRef: quoteItems.qtyRef, quoteId: quoteItems.quoteId }).from(quoteItems).where(inArray(quoteItems.quoteId, qs.map((q) => q.id)))
  const hit = lines.filter((l) => parseRef(l.qtyRef)?.parts.some(gone))
  if (hit.length) await db.update(quoteItems).set({ qtyRef: null, updatedAt: new Date() }).where(inArray(quoteItems.id, hit.map((l) => l.id)))
  return hit
}

/** The common end of a write: follow, keep the lead's figure, tell Activity, word the snackbar. */
async function finish(leadId: string, quoteId: string | undefined, was: { rooms: RoomRow[]; shape: string | null; ceilingMm?: number | null }, change: AreaChange[], unlinked: { id: string; qty: number; qtyRef: string | null; quoteId: string }[] = [], touched: { room: string; m: string } | null = null): Promise<AreasDone> {
  const home = await fetchHomeAreas(leadId)
  const f = await followDrafts(leadId, home, touched)
  const lead = await keepLeadArea(leadId, home.rooms)
  const me = await sessionMemberId()
  const event = change.length ? await logAreas(leadId, me, change, linesMoved(f.moved)) : null   // (wave B landing) a part counts as its line
  revalidateLead(leadId)
  for (const q of new Set([...f.moved.map((m) => m.quoteId), ...unlinked.map((u) => u.quoteId), ...(quoteId ? [quoteId] : [])])) revalidatePath(`/quotes/${q}`)
  const here = quoteId ? linesMoved(f.moved.filter((m) => m.quoteId === quoteId)) : 0   // (wave B landing, REG-4038) a built-up line and its part that follow the same area: one line moved
  const elsewhere = linesMoved(f.moved) - here
  const kept = f.kept.reduce((a, k) => a + k.lines, 0)
  const parts = [
    here ? `${movedWords(here)} here` : null,
    elsewhere ? `${movedWords(elsewhere)} in ${f.quotes.filter((q) => q.id !== quoteId).map((q) => q.number).join(', ')}` : null,
    unlinked.length ? `${unlinked.length} ${unlinked.length === 1 ? 'line keeps its figure and stops following' : 'lines keep their figures and stop following'}` : null,
    kept ? `${f.kept.map((k) => k.number).join(', ')} ${f.kept.length === 1 ? 'keeps its figures' : 'keep their figures'} until revised` : null,
  ].filter(Boolean)
  /* the snackbar speaks when lines moved, stopped following or were kept, and after every remove (its Undo); a figure typed that moved nothing
     is a cell edit — no snackbar, as the Items table's own cells */
  const head = change[0] ? changeWords(change[0]) : ''
  const tell = parts.length > 0 || change.some((c) => c.kind === 'removed' || c.kind === 'measure_deleted' || c.kind === 'measure_hidden')
  const message = tell ? [head ? head.charAt(0).toUpperCase() + head.slice(1) : 'Measurements changed', ...parts].join(' · ') : ''
  return {
    home, message, areaSqft: lead.areaSqft,
    reload: !!quoteId && (here > 0 || unlinked.some((u) => u.quoteId === quoteId)),
    undo: { leadId, rooms: was.rooms, shape: was.shape, ceilingMm: was.ceilingMm ?? null, lines: [...f.moved.map((m) => ({ id: m.id, qty: m.was })), ...unlinked.map((u) => ({ id: u.id, qty: u.qty, qtyRef: u.qtyRef }))], event },
  }
}

/** (Cut 9 2026-11-07, Dane's note under item 56) The write's one snackbar, with the first wall exclusion said in it: it takes the action's own Undo, and
    a figure typed that moved no line — no snackbar until now — speaks once. */
const sayingEstimate = (done: AreasDone, say: boolean): AreasDone => (say ? { ...done, message: done.message ? `${done.message} · ${ESTIMATE_STAYS}` : ESTIMATE_STAYS } : done)

/** "+ Add room": a room at the end (or after `afterId`) — named "Room n" until it is typed over; a press from the table's last row. */
export async function addRoom(leadId: string, input: { name?: string; afterId?: string | null; quoteId?: string } = {}): Promise<(AreasDone & { id: string }) | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  if (was.rooms.length >= 60) return refuse(TOO_MANY)
  const sorted = [...was.rooms].sort((a, b) => a.position - b.position)
  const at = input.afterId ? sorted.findIndex((r) => r.id === input.afterId) + 1 : sorted.length
  const pos = at > 0 ? at : sorted.length
  const now = new Date()
  const id = randomUUID()
  const name = cleanName(input.name ?? '') || `Room ${was.rooms.length + 1}`   // (invented copy)
  const level = input.afterId ? sorted.find((r) => r.id === input.afterId)?.level ?? null : sorted.at(-1)?.level ?? null   // a landed home's next room is on the same floor
  await db.transaction(async (tx) => {
    for (const r of sorted.slice(pos)) await tx.update(leadRooms).set({ position: r.position + 1 }).where(eq(leadRooms.id, r.id))
    await tx.insert(leadRooms).values({ id, leadId, position: pos, name, level, createdAt: now, updatedAt: now })
  })
  const done = await finish(leadId, input.quoteId, was, [{ kind: 'added', room: name }])
  return { ...done, id }
}

export type RoomPatch = { name?: string; level?: string | null; set?: { m: MeasureKey; unit: AreaUnit; value: number | null }
  /* (Dane's Home & areas round) a length or the width typed (mm; null clears) · a typed Floor / Wall given back to the room's size · the usual size marked as checked */
  size?: { length?: number | null; width?: number | null; /** the room's own height, mm; null = back to the home's usual */ height?: number | null }; worked?: 'floor' | 'wall'; checked?: true }
/** (Dane, 2026-11-06) One room's patch worked out against the room as stored — what to write, what to tell, the area a figure was typed in.
    Shared by a cell typed (`updateRoom`) and the table's several-at-once writes (`changeRooms`: fill down, paste, Set level). */
type RoomRecord = typeof leadRooms.$inferSelect
type Planned = { set: Partial<typeof leadRooms.$inferInsert>; change: AreaChange[]; touched: { room: string; m: string } | null; write: boolean }
function planPatch(r: RoomRecord, room: HomeAreas['rooms'][number], home: HomeAreas, patch: RoomPatch, ceilingMm: number | null): Planned | Refusal {
  const set: Partial<typeof leadRooms.$inferInsert> = { updatedAt: new Date() }
  const change: AreaChange[] = []
  if (patch.name !== undefined) { const n = cleanName(patch.name); if (n && n !== r.name) { set.name = n; change.push({ kind: 'renamed', room: r.name, to: n }) } }
  if (patch.level !== undefined) { const l = patch.level === null ? null : cleanName(patch.level, 30) || null; if (l !== (r.level ?? null)) { set.level = l; change.push({ kind: 'level', room: set.name ?? r.name, to: l ?? '' }) } }
  /* (Dane's Home & areas round) the room's size, a figure given back to it, the usual size checked — then every figure in force settles */
  const next = { lengthMm: r.lengthMm, widthMm: r.widthMm, heightMm: r.heightMm, openingsM2: r.openingsM2, floorOwn: r.floorOwn, wallOwn: r.wallOwn, floorM2: r.floorM2, wallM2: r.wallM2 }
  if (patch.size && (patch.size.length !== undefined || patch.size.width !== undefined)) {
    const pick = (v: number | null | undefined, old: number | null) => (v === undefined ? old : v === null ? null : lengthOk(v) ? Math.round(v) : undefined)
    const L = pick(patch.size.length, r.lengthMm), W = pick(patch.size.width, r.widthMm)
    if (L === undefined || W === undefined) return refuse('A length is in mm — 100 to 100,000')   // (invented copy)
    const hadBoth = lengthOk(r.lengthMm) && lengthOk(r.widthMm)
    if (L !== r.lengthMm || W !== r.widthMm) {
      next.lengthMm = L; next.widthMm = W
      if (!hadBoth && lengthOk(L) && lengthOk(W)) { next.floorOwn = false; if (r.wallM2 !== null && !r.wallOwn && r.source === null) next.wallOwn = true }   // sizes typed: Floor follows them; a wall typed before them stays
      set.lengthMm = L; set.widthMm = W; set.floorOwn = next.floorOwn; set.wallOwn = next.wallOwn
      if (r.source === 'usual') set.source = null
      change.push({ kind: 'size', room: set.name ?? r.name, to: lengthOk(L) && lengthOk(W) ? `${lengthText(L)} × ${lengthText(W)}` : '' })
    } else if (r.source === 'usual') {   // (Dane, 2026-11-06) a typical length typed again as it was: measured, no longer typical
      set.source = null; change.push({ kind: 'checked', room: set.name ?? r.name })
    }
  }
  if (patch.size?.height !== undefined) {
    const h = patch.size.height === null ? null : ceilingOk(patch.size.height) ? Math.round(patch.size.height) : undefined
    if (h === undefined) return refuse('A height is 1,500 to 10,000 mm')   // (invented copy)
    if (h !== r.heightMm) { next.heightMm = h; set.heightMm = h; change.push({ kind: 'height', room: set.name ?? r.name, to: h === null ? '' : lengthText(h) }) }
  }
  if (patch.worked === 'floor' && r.floorOwn) { next.floorOwn = false; set.floorOwn = false }
  if (patch.worked === 'wall' && r.wallOwn) { next.wallOwn = false; set.wallOwn = false }
  if (patch.checked && r.source === 'usual') { set.source = null; change.push({ kind: 'checked', room: set.name ?? r.name }) }
  if (patch.set) {
    const { m, unit } = patch.set
    const name = measureName(home.shape, m)
    if (!name || !isAreaUnit(unit)) return refuse('That measure was removed since the quote was opened')
    const v = patch.set.value
    const m2 = v === null ? null : typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e12 ? fromUnit(v, unit) : undefined
    if (m2 === undefined) return refuse('An area is a number — 0 or more')
    const old = valueOf(room, m)
    if (old !== m2) {
      if (m === 'floor') { set.floorM2 = m2; next.floorM2 = m2; next.floorOwn = m2 !== null || !floorFromSize(next.lengthMm, next.widthMm) ? true : false; set.floorOwn = next.floorOwn; if (r.source === 'usual') set.source = null }   // (Dane's round) a typed Floor stays; cleared, it follows the size again
      else if (m === 'wall') { set.wallM2 = m2; next.wallM2 = m2; next.wallOwn = m2 !== null; set.wallOwn = next.wallOwn }
      else { const extra = { ...room.extra }; if (m2 === null) delete extra[m]; else extra[m] = m2; set.extraJson = Object.keys(extra).length ? JSON.stringify(extra) : null }
      const u = UNIT_LABEL[unit === 'mm2' ? 'm2' : unit]   // a figure reads in the unit it was typed in (mm² in m², the page's "9.30 → 9.80 m²")
      const shownUnit: AreaUnit = unit === 'mm2' ? 'm2' : unit
      change.push({ kind: 'set', room: set.name ?? r.name, measure: name, from: old === null ? '' : editFigure(old, shownUnit), to: m2 === null ? '' : editFigure(m2, shownUnit), unit: u })
    }
  }
  const worked = settled(next, ceilingMm, !!home.shape.noOpenings)
  if (worked.floorM2 !== (set.floorM2 !== undefined ? set.floorM2 : r.floorM2)) set.floorM2 = worked.floorM2
  if (worked.wallM2 !== (set.wallM2 !== undefined ? set.wallM2 : r.wallM2)) set.wallM2 = worked.wallM2
  const quietWrite = !change.length && (set.floorOwn !== undefined || set.wallOwn !== undefined || set.floorM2 !== undefined || set.wallM2 !== undefined)
  const touched = patch.set ? { room: r.id, m: patch.set.m } : set.floorM2 !== undefined ? { room: r.id, m: 'floor' } : set.wallM2 !== undefined ? { room: r.id, m: 'wall' } : null
  return { set, change, touched, write: change.length > 0 || quietWrite }
}

/** A cell typed: the room's name, its level, or a figure in any unit (kept in m²). */
export async function updateRoom(roomId: string, patch: RoomPatch, quoteId?: string): Promise<AreasDone | Refusal> {
  const [r] = await db.select().from(leadRooms).where(eq(leadRooms.id, roomId)).limit(1)
  if (!r) { const no = await deskRefusal(); return no ?? refuse(GONE_ROOM) }
  const no = await gate(r.leadId); if (no) return no
  const was = await before(r.leadId)
  const home = await fetchHomeAreas(r.leadId)
  const room = home.rooms.find((x) => x.id === roomId)!
  const p = planPatch(r, room, home, patch, was.ceilingMm)
  if (isRefusal(p)) return p
  if (!p.write) return { home, message: '', reload: false, areaSqft: null, undo: { leadId: r.leadId, rooms: was.rooms, shape: was.shape, lines: [], event: null } }
  await db.update(leadRooms).set(p.set).where(eq(leadRooms.id, roomId))
  const done = await finish(r.leadId, quoteId, was, p.change, [], p.touched)
  return sayingEstimate(done, firstWallExclusion(room, done.home.rooms.find((x) => x.id === roomId), home.shape))
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
/** Proposed rooms at the end of the key — with their size, own height, openings, where they came from, and (a pasted row) their level. */
async function insertRooms(tx: Tx, leadId: string, existing: RoomRow[], list: (ProposedRoom & { level?: string | null })[], ceiling: number | null, noOpenings = false): Promise<AreaChange[]> {
  const now = new Date()
  const start = existing.reduce((n, r) => Math.max(n, r.position + 1), 0)
  const change: AreaChange[] = []
  let i = 0
  for (const p of list) {
    const name = cleanName(String(p?.name ?? '')) || `Room ${existing.length + i + 1}`
    const L = lengthOk(p.lengthMm) ? Math.round(p.lengthMm) : null, W = lengthOk(p.widthMm) ? Math.round(p.widthMm) : null
    const area = typeof p.floorM2 === 'number' && Number.isFinite(p.floorM2) && p.floorM2 > 0 && p.floorM2 < 10_000 ? p.floorM2 : null
    const openings = typeof p.openingsM2 === 'number' && Number.isFinite(p.openingsM2) && p.openingsM2 >= 0 && p.openingsM2 < 1000 ? p.openingsM2 : null
    const sized = L !== null && W !== null
    const balcony = p.kind === 'balcony'
    const H = ceilingOk(p.heightMm) ? Math.round(p.heightMm) : null
    const row = { lengthMm: sized ? L : null, widthMm: sized ? W : null, heightMm: H, openingsM2: openings, floorOwn: !sized, wallOwn: !sized || balcony, floorM2: sized ? null : area, wallM2: null }
    const fig = settled(row, ceiling, noOpenings)
    const source = p.source === 'plan' || p.source === 'layout' || p.source === 'usual' ? p.source : null
    const level = typeof p.level === 'string' ? cleanName(p.level, 30) || null : null
    await tx.insert(leadRooms).values({ id: randomUUID(), leadId, position: start + i, name, level, ...row, floorM2: fig.floorM2, wallM2: fig.wallM2, source, createdAt: now, updatedAt: now })
    change.push({ kind: 'added', room: name })
    i++
  }
  return change
}

/** (Dane's Home & areas round) Several rooms at once — the review of a floor plan, the lead's 3D layout or the usual flat: each at the end,
    with its size, its openings and where it came from; one Activity line, one Undo. The home's ceiling height comes with it when the plan
    printed one and the home has none. Names already in the key are the review's to leave out — the server adds what it is given. */
export async function addRooms(leadId: string, rooms: ProposedRoom[], opts: { quoteId?: string; ceilingMm?: number | null } = {}): Promise<AreasDone | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  const list = (Array.isArray(rooms) ? rooms : []).slice(0, 60)
  if (!list.length) return refuse('Tick at least one room')   // (invented copy)
  if (was.rooms.length + list.length > 60) return refuse(TOO_MANY)
  const ceiling = was.ceilingMm ?? (typeof opts.ceilingMm === 'number' && opts.ceilingMm >= CEILING_MIN && opts.ceilingMm <= CEILING_MAX ? Math.round(opts.ceilingMm) : null)
  const change: AreaChange[] = []
  await db.transaction(async (tx) => {
    if (ceiling !== was.ceilingMm) await tx.update(leads).set({ ceilingMm: ceiling }).where(eq(leads.id, leadId))
    change.push(...(await insertRooms(tx, leadId, was.rooms, list, ceiling, !!parseShape(was.shape).noOpenings)))
  })
  const done = await finish(leadId, opts.quoteId, was, change)
  return { ...done, message: done.message || `Added ${list.length} ${list.length === 1 ? 'room' : 'rooms'} to Measurements` }   // (invented copy)
}

/** (Dane's Home & areas round) The home's usual height (mm; null = the planner's 2,600) — every room without its own height works its
    wall out again; one Undo. */
export async function setCeiling(leadId: string, mm: number | null, quoteId?: string): Promise<AreasDone | Refusal> {
  const no = await gate(leadId); if (no) return no
  const v = mm === null ? null : ceilingOk(mm) ? Math.round(mm) : undefined
  if (v === undefined) return refuse('A height is 1,500 to 10,000 mm')   // (invented copy)
  const was = await before(leadId)
  if (v === was.ceilingMm) return finish(leadId, quoteId, was, [])
  const noOpenings = !!parseShape(was.shape).noOpenings
  await db.transaction(async (tx) => {
    await tx.update(leads).set({ ceilingMm: v }).where(eq(leads.id, leadId))
    for (const r of was.rooms) {
      const fig = settled(r, v, noOpenings)
      if (fig.wallM2 !== r.wallM2) await tx.update(leadRooms).set({ wallM2: fig.wallM2, updatedAt: new Date() }).where(eq(leadRooms.id, r.id))
    }
  })
  const done = await finish(leadId, quoteId, was, [{ kind: 'ceiling', to: ceilingText(v) }])
  return { ...done, message: done.message || `Usual height ${ceilingText(v)} · walls worked out again` }   // (invented copy)
}

/** (Dane's Home & areas round) The lead's latest 3D layout's rooms as proposals — its rectangles, doors and windows — for the review. */
export async function layoutRooms(leadId: string): Promise<{ name: string; rooms: ProposedRoom[] } | Refusal> {
  const no = await gate(leadId); if (no) return no
  const [l] = await db.select({ name: spaceLayouts.name, plan: spaceLayouts.plan }).from(spaceLayouts).where(and(eq(spaceLayouts.leadId, leadId), isNull(spaceLayouts.deletedAt), eq(spaceLayouts.isTemplate, false))).orderBy(desc(spaceLayouts.updatedAt)).limit(1)
  if (!l) return refuse('This lead has no 3D layout yet')   // (invented copy)
  let plan: PlanDoc | null = null
  try { plan = JSON.parse(l.plan) as PlanDoc } catch { plan = null }
  const rooms = plan ? allRooms({ rooms: plan.rooms ?? [], levels: plan.levels }).map((r) => proposedFromPlan(r, 'layout')).filter((x): x is ProposedRoom => !!x) : []
  return { name: l.name, rooms }
}

/** A room's ⋮ › Remove: the lines that read it keep their figures and stop following; Undo brings the room and their links back. */
export async function deleteRoom(roomId: string, quoteId?: string): Promise<AreasDone | Refusal> {
  const [r] = await db.select().from(leadRooms).where(eq(leadRooms.id, roomId)).limit(1)
  if (!r) { const no = await deskRefusal(); return no ?? refuse(GONE_ROOM) }
  const no = await gate(r.leadId); if (no) return no
  const was = await before(r.leadId)
  const unlinked = await unlinkParts(r.leadId, (p) => p.room === roomId)
  await db.delete(leadRooms).where(eq(leadRooms.id, roomId))
  return finish(r.leadId, quoteId, was, [{ kind: 'removed', room: r.name }], unlinked)
}

/** A measure's `from` as the shape keeps it: Wall is said by saying nothing (every measure added before there was a choice reads so); anything unknown is Wall. */
const fromOf = (from: unknown): Pick<NamedMeasure, 'from'> => (from === 'floor' || from === 'none' ? { from } : {})

/** "+ Add a measure": a named measure for every room of this home (row 500's "Add measurement" — 1.0's words were unclear to the studio). */
export async function addMeasure(leadId: string, name: string, quoteId?: string, /** (Dane, 2026-11-06) the area this exclusion is taken off; (Cut 9 2026-11-07) `'none'`: a measure of its own, off nothing */ from: MeasureFrom = 'wall'): Promise<(AreasDone & { id: string }) | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  const home = await fetchHomeAreas(leadId)
  const n = cleanName(name, 30)
  if (!n) return refuse('Name the measure — Ceiling, Skirting')   // (invented copy)
  const built = n.toLowerCase() === 'floor' ? 'floor' : n.toLowerCase() === 'wall' ? 'wall' : null
  if (built) {   // a hidden Floor or Wall typed again comes back (1.0's rule)
    if (!home.shape.hidden.includes(built)) return refuse(`${n} is already a measure of this home`)
    await db.update(leads).set({ areaMeasures: shapeJson({ ...home.shape, hidden: home.shape.hidden.filter((h) => h !== built) }) }).where(eq(leads.id, leadId))
    return { ...(await finish(leadId, quoteId, was, [{ kind: 'measure_shown', measure: built === 'floor' ? 'Floor' : 'Wall' }])), id: built }
  }
  if (home.shape.named.some((m) => m.name.toLowerCase() === n.toLowerCase())) return refuse(`${n} is already a measure of this home`)
  if (home.shape.named.length >= 12) return refuse(MEASURES_FULL)
  const id = `m-${randomUUID().slice(0, 8)}`
  await db.update(leads).set({ areaMeasures: shapeJson({ ...home.shape, named: [...home.shape.named, { id, name: n, ...fromOf(from) }] }) }).where(eq(leads.id, leadId))
  return { ...(await finish(leadId, quoteId, was, [{ kind: 'measure_added', measure: n }])), id }
}

/** A measure's ⋮: Floor and Wall hide (their figures stay — a line reading one keeps following); a named measure is deleted with its figures. */
export async function removeMeasure(leadId: string, m: MeasureKey, quoteId?: string): Promise<AreasDone | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  const home = await fetchHomeAreas(leadId)
  if (m === 'floor' || m === 'wall') {
    if (home.shape.hidden.includes(m as BuiltIn)) return finish(leadId, quoteId, was, [])
    await db.update(leads).set({ areaMeasures: shapeJson({ ...home.shape, hidden: [...home.shape.hidden, m as BuiltIn] }) }).where(eq(leads.id, leadId))
    return finish(leadId, quoteId, was, [{ kind: 'measure_hidden', measure: m === 'floor' ? 'Floor' : 'Wall' }])
  }
  const named = home.shape.named.find((x) => x.id === m)
  if (!named) return refuse('That measure was removed since the quote was opened')
  const unlinked = await unlinkParts(leadId, (p) => p.m === m)
  await db.transaction(async (tx) => {
    await tx.update(leads).set({ areaMeasures: shapeJson({ ...home.shape, named: home.shape.named.filter((x) => x.id !== m) }) }).where(eq(leads.id, leadId))
    for (const r of home.rooms) if (m in r.extra) { const extra = { ...r.extra }; delete extra[m]; await tx.update(leadRooms).set({ extraJson: Object.keys(extra).length ? JSON.stringify(extra) : null }).where(eq(leadRooms.id, r.id)) }
  })
  return finish(leadId, quoteId, was, [{ kind: 'measure_deleted', measure: named.name }], unlinked)
}

/* ── (Dane, 2026-11-06 — the Measurements table follows the Items table) several rooms at once, one Activity line, one Undo ── */

/** Fill down, a block pasted over the table, Set level on ticked rooms: each room's patches in order, then the rows a paste ran past the last
    room as new rooms at the end. A patch for a room gone since is skipped. */
export async function changeRooms(leadId: string, input: { patches: { id: string; patch: RoomPatch }[]; adds?: (ProposedRoom & { level?: string | null })[]; quoteId?: string }): Promise<AreasDone | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  const patches = (Array.isArray(input?.patches) ? input.patches : []).slice(0, 2000)
  const adds = (Array.isArray(input?.adds) ? input.adds : []).slice(0, 60)
  if (was.rooms.length + adds.length > 60) return refuse(TOO_MANY)
  const change: AreaChange[] = []
  const atFirst = await fetchHomeAreas(leadId)   // (Cut 9) the rooms before this write, for the first wall exclusion it may give one of them
  for (const { id, patch } of patches) {
    const [r] = await db.select().from(leadRooms).where(and(eq(leadRooms.id, String(id)), eq(leadRooms.leadId, leadId))).limit(1)
    if (!r) continue
    const home = await fetchHomeAreas(leadId)
    const room = home.rooms.find((x) => x.id === r.id)
    if (!room) continue
    const p = planPatch(r, room, home, patch ?? {}, was.ceilingMm)
    if (isRefusal(p)) return p
    if (!p.write) continue
    await db.update(leadRooms).set(p.set).where(eq(leadRooms.id, r.id))
    change.push(...p.change)
  }
  if (adds.length) await db.transaction(async (tx) => { change.push(...(await insertRooms(tx, leadId, was.rooms, adds, was.ceilingMm, !!parseShape(was.shape).noOpenings))) })
  const done = await finish(leadId, input.quoteId, was, change)
  const n = new Set(patches.map((x) => x.id)).size
  const say = adds.length && n ? `Changed ${n} and added ${adds.length} ${adds.length === 1 ? 'room' : 'rooms'}` : adds.length ? `Added ${adds.length} ${adds.length === 1 ? 'room' : 'rooms'}` : n > 1 ? `Changed ${n} rooms` : ''   // (invented copy)
  return sayingEstimate({ ...done, message: done.message || (change.length && say ? say : '') }, atFirst.rooms.some((room) => firstWallExclusion(room, done.home.rooms.find((x) => x.id === room.id), atFirst.shape)))
}

/** The bulk bar's Delete: the ticked rooms go; the lines that read them keep their figures and stop following; one Undo brings all back. */
export async function deleteRooms(leadId: string, ids: string[], quoteId?: string): Promise<AreasDone | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  const gone = was.rooms.filter((r) => (Array.isArray(ids) ? ids : []).includes(r.id))
  if (!gone.length) return refuse(GONE_ROOM)
  const set = new Set(gone.map((r) => r.id))
  const unlinked = await unlinkParts(leadId, (p) => set.has(p.room))
  await db.delete(leadRooms).where(and(eq(leadRooms.leadId, leadId), inArray(leadRooms.id, [...set])))
  const done = await finish(leadId, quoteId, was, gone.map((r) => ({ kind: 'removed' as const, room: r.name })), unlinked)
  return gone.length > 1 ? { ...done, message: [`Removed ${gone.length} rooms`, ...done.message.split(' · ').slice(1)].join(' · ') } : done   // (invented copy)
}

/** (Dane, 2026-11-06) The bulk bar's Duplicate: each ticked room copied right under itself, every figure with it (size, own height, openings,
    typed figures, named measures, level, where it came from), named "{name} (copy)" / "(copy 2)"; one Activity line, one Undo. Lines keep reading the
    room they were linked to. */
export async function duplicateRooms(leadId: string, ids: string[], quoteId?: string): Promise<AreasDone | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  const want = new Set((Array.isArray(ids) ? ids : []).map(String))
  const sorted = [...was.rooms].sort((a, b) => a.position - b.position)
  const picked = sorted.filter((r) => want.has(r.id))
  if (!picked.length) return refuse(GONE_ROOM)
  if (was.rooms.length + picked.length > 60) return refuse(TOO_MANY)
  const now = new Date()
  const change: AreaChange[] = []
  const taken = new Set(was.rooms.map((r) => r.name.toLowerCase()))
  /** "Kitchen (copy)", then "Kitchen (copy 2)" … — a copy of a copy counts on from its original's name, never "(copy) (copy)". */
  const copyName = (name: string) => {
    const base = cleanName(name.replace(/\s*\(copy(?: \d+)?\)$/i, ''), 50)
    for (let n = 1; ; n++) { const c = `${base} (copy${n > 1 ? ` ${n}` : ''})`; if (!taken.has(c.toLowerCase())) { taken.add(c.toLowerCase()); return c } }   // (invented copy)
  }
  await db.transaction(async (tx) => {
    let pos = 0
    for (const r of sorted) {
      if (r.position !== pos) await tx.update(leadRooms).set({ position: pos }).where(eq(leadRooms.id, r.id))
      pos++
      if (!want.has(r.id)) continue
      const name = copyName(r.name)
      await tx.insert(leadRooms).values({ id: randomUUID(), leadId, position: pos++, name, level: r.level, floorM2: r.floorM2, wallM2: r.wallM2, extraJson: r.extraJson,
        lengthMm: r.lengthMm, widthMm: r.widthMm, heightMm: r.heightMm, openingsM2: r.openingsM2, floorOwn: r.floorOwn, wallOwn: r.wallOwn, source: r.source, createdAt: now, updatedAt: now })
      change.push({ kind: 'added', room: name })
    }
  })
  const done = await finish(leadId, quoteId, was, change)
  return { ...done, message: done.message || `${picked.length === 1 ? '1 room' : `${picked.length} rooms`} duplicated` }   // (invented copy, the Tasks bar's words)
}

/** A room dragged to a new place: the key's order as the table now shows it (the "=" room picker reads the same order). Quiet — no snackbar. */
export async function orderRooms(leadId: string, ids: string[], quoteId?: string): Promise<AreasDone | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  const order = (Array.isArray(ids) ? ids : []).map(String)
  const known = new Set(was.rooms.map((r) => r.id))
  const next = [...order.filter((id) => known.has(id)), ...was.rooms.filter((r) => !order.includes(r.id)).sort((a, b) => a.position - b.position).map((r) => r.id)]
  await db.transaction(async (tx) => { let i = 0; for (const id of next) await tx.update(leadRooms).set({ position: i++ }).where(eq(leadRooms.id, id)) })
  const done = await finish(leadId, quoteId, was, [])
  return { ...done, message: '' }
}

/** (Dane, 2026-11-06) Table settings › Doors and windows: whether the estimate (one door, or the openings a typical flat's, a floor plan's or a
    3D layout's room came with) comes off every room's worked-out wall area; every wall worked out again, one Undo. */
export async function setOpeningsEstimate(leadId: string, on: boolean, quoteId?: string): Promise<AreasDone | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  const home = await fetchHomeAreas(leadId)
  const noOpenings = !on
  if (!!home.shape.noOpenings === noOpenings) return finish(leadId, quoteId, was, [])
  await db.transaction(async (tx) => {
    await tx.update(leads).set({ areaMeasures: shapeJson({ ...home.shape, noOpenings }) }).where(eq(leads.id, leadId))
    for (const r of was.rooms) {
      const fig = settled(r, was.ceilingMm, noOpenings)
      if (fig.wallM2 !== r.wallM2) await tx.update(leadRooms).set({ wallM2: fig.wallM2, updatedAt: new Date() }).where(eq(leadRooms.id, r.id))
    }
  })
  const done = await finish(leadId, quoteId, was, [{ kind: 'openings', on }])
  return { ...done, message: done.message || (on ? 'Doors and windows estimate taken off the walls again' : 'Walls without a doors and windows estimate') }   // (invented copy)
}

/** (Dane, 2026-11-06) An exclusion's head ⋮ › Take off Floor area / Wall area: which area it comes off, for every room; one Undo. (Cut 9 2026-11-07) `'none'`: off nothing, a measure of its own. */
export async function setExclusionArea(leadId: string, m: MeasureKey, from: MeasureFrom, quoteId?: string): Promise<AreasDone | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  const home = await fetchHomeAreas(leadId)
  const named = home.shape.named.find((x) => x.id === m)
  if (!named) return refuse('That measure was removed since the quote was opened')
  const to: MeasureFrom = from === 'floor' || from === 'none' ? from : 'wall'
  if ((named.from ?? 'wall') === to) return finish(leadId, quoteId, was, [])
  await db.update(leads).set({ areaMeasures: shapeJson({ ...home.shape, named: home.shape.named.map((x) => (x.id === m ? { id: x.id, name: x.name, ...fromOf(to) } : x)) }) }).where(eq(leads.id, leadId))
  const done = await finish(leadId, quoteId, was, [{ kind: 'measure_moved', measure: named.name, to: to === 'floor' ? 'floor area' : to === 'wall' ? 'wall area' : '' }])
  /* (Cut 9) a floor exclusion moved to the wall can be a room's first wall exclusion */
  return sayingEstimate({ ...done, message: done.message || (to === 'none' ? `${named.name} no longer comes off an area` : `${named.name} is taken off the ${to === 'floor' ? 'floor area' : 'wall area'} now`) }, home.rooms.some((room) => firstWallExclusion(room, done.home.rooms.find((x) => x.id === room.id), home.shape, done.home.shape)))   // (invented copy)
}

/** (Dane, 2026-11-06) An exclusion's head ⋮ › Rename: its words change for every room of the home; its figures and the lines that read it stay
    (they read its id). One Undo. */
export async function renameMeasure(leadId: string, m: MeasureKey, name: string, quoteId?: string): Promise<AreasDone | Refusal> {
  const no = await gate(leadId); if (no) return no
  const was = await before(leadId)
  const home = await fetchHomeAreas(leadId)
  const named = home.shape.named.find((x) => x.id === m)
  if (!named) return refuse('That measure was removed since the quote was opened')
  const n = cleanName(String(name ?? ''), 30)
  if (!n) return refuse('Name the exclusion')   // (invented copy)
  if (n === named.name) return finish(leadId, quoteId, was, [])
  const low = n.toLowerCase()
  if (low === 'floor' || low === 'wall' || home.shape.named.some((x) => x.id !== m && x.name.toLowerCase() === low)) return refuse(`${n} is already a measure of this home`)
  await db.update(leads).set({ areaMeasures: shapeJson({ ...home.shape, named: home.shape.named.map((x) => (x.id === m ? { ...x, name: n } : x)) }) }).where(eq(leads.id, leadId))
  const done = await finish(leadId, quoteId, was, [{ kind: 'measure_renamed', measure: named.name, to: n }])
  return { ...done, message: done.message || `Renamed ${named.name} to ${n}` }   // (invented copy)
}

/** The snackbar's Undo: the rooms and the key's shape as they were, the lines it moved or unlinked back, the Activity line taken back. */
export async function undoAreas(undo: AreasUndo, quoteId?: string): Promise<{ home: HomeAreas; reload: boolean; areaSqft: number | null } | Refusal> {
  if (!undo || typeof undo.leadId !== 'string') return refuse('Nothing to undo')
  const no = await gate(undo.leadId); if (no) return no
  const rooms = Array.isArray(undo.rooms) ? undo.rooms.slice(0, 60) : []
  const lines = Array.isArray(undo.lines) ? undo.lines.slice(0, 2000) : []
  const qs = await db.select({ id: quotes.id }).from(quotes).where(and(eq(quotes.leadId, undo.leadId), isNull(quotes.deletedAt)))
  const ours = lines.length ? await db.select({ id: quoteItems.id, quoteId: quoteItems.quoteId }).from(quoteItems).where(and(inArray(quoteItems.id, lines.map((l) => String(l.id))), inArray(quoteItems.quoteId, qs.length ? qs.map((q) => q.id) : ['']))) : []
  const quoteOfLine = new Map(ours.map((o) => [o.id, o.quoteId]))
  await db.transaction(async (tx) => {
    await tx.delete(leadRooms).where(eq(leadRooms.leadId, undo.leadId))
    for (const r of rooms) {
      if (typeof r?.id !== 'string' || typeof r.name !== 'string') continue
      const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
      await tx.insert(leadRooms).values({ id: r.id.slice(0, 64), leadId: undo.leadId, position: Math.max(0, Math.round(Number(r.position) || 0)), name: cleanName(r.name) || 'Room', level: typeof r.level === 'string' ? cleanName(r.level, 30) || null : null,
        floorM2: num(r.floorM2), wallM2: num(r.wallM2), extraJson: typeof r.extraJson === 'string' ? r.extraJson.slice(0, 4000) : null, createdAt: new Date(Number(r.createdAt) || Date.now()), updatedAt: new Date(),
        lengthMm: num(r.lengthMm), widthMm: num(r.widthMm), heightMm: num(r.heightMm), openingsM2: num(r.openingsM2), floorOwn: r.floorOwn === true, wallOwn: r.wallOwn === true, source: r.source === 'plan' || r.source === 'layout' || r.source === 'usual' ? r.source : null })
    }
    await tx.update(leads).set({ areaMeasures: typeof undo.shape === 'string' ? undo.shape.slice(0, 4000) : null, ...(undo.ceilingMm !== undefined ? { ceilingMm: typeof undo.ceilingMm === 'number' && undo.ceilingMm >= CEILING_MIN && undo.ceilingMm <= CEILING_MAX ? Math.round(undo.ceilingMm) : null } : {}) }).where(eq(leads.id, undo.leadId))
    for (const l of lines) {
      if (!quoteOfLine.has(String(l.id))) continue
      const q = typeof l.qty === 'number' && Number.isFinite(l.qty) ? l.qty : null
      const set: Partial<typeof quoteItems.$inferInsert> = { updatedAt: new Date() }
      if (q !== null) set.qty = q
      if (l.qtyRef !== undefined) set.qtyRef = refJson(parseRef(l.qtyRef))
      await tx.update(quoteItems).set(set).where(eq(quoteItems.id, String(l.id)))
    }
  })
  /* (Cut 8 — Yash's INV-111, REG-5300…) a line back at its old quantity takes its old tier's price again (one that follows its tiers) */
  { const { settleTiers } = await import('@/lib/quotes/tiers-server'); for (const q of new Set(quoteOfLine.values())) await settleTiers(q, [...quoteOfLine.entries()].filter(([, x]) => x === q).map(([id]) => id), 'qty') }
  for (const q of new Set(quoteOfLine.values())) await retotal(q)
  if (undo.event && typeof undo.event.id === 'string') await unlogAreas(undo.event.id, undo.event.before ?? null)
  const home = await fetchHomeAreas(undo.leadId)
  const lead = await keepLeadArea(undo.leadId, home.rooms)
  revalidateLead(undo.leadId)
  for (const q of new Set(quoteOfLine.values())) revalidatePath(`/quotes/${q}`)
  return { home, reload: !!quoteId && [...quoteOfLine.values()].includes(quoteId), areaSqft: lead.areaSqft }
}

/** The editor's read after a refusal or on the lead's page — the key as it is. */
export async function readHomeAreas(leadId: string): Promise<HomeAreas | Refusal> {
  const no = await gate(leadId); if (no) return no
  return fetchHomeAreas(leadId)
}
