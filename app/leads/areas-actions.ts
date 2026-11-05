'use server'

import { randomUUID } from 'node:crypto'
import { and, eq, inArray, isNull } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { leadRooms, leads, quoteItems, quotes } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'
import { revalidateLead } from '@/lib/leads/queries'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { deskRefusal } from '@/lib/quotes/desk'
import { refuse, type Refusal } from '@/lib/company/template-rules'
import { fetchHomeAreas, followDrafts, keepLeadArea, linesMoved, logAreas, retotal, unlogAreas } from '@/lib/areas/queries'
import { cleanName, editFigure, fromUnit, isAreaUnit, measureName, parseRef, refJson, shapeJson, UNIT_LABEL, valueOf, type AreaUnit, type BuiltIn, type HomeAreas, type MeasureKey } from '@/lib/areas/model'
import { changeWords, movedWords, type AreaChange, type AreasEvent } from '@/lib/areas/words'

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
export type AreasUndo = { leadId: string; rooms: RoomRow[]; shape: string | null; /** a moved line's quantity (its link stays); an unlinked one's link too */ lines: { id: string; qty: number; qtyRef?: string | null }[]; event: { id: string; before: AreasEvent | null } | null }
type RoomRow = { id: string; position: number; name: string; level: string | null; floorM2: number | null; wallM2: number | null; extraJson: string | null; createdAt: number; updatedAt: number }

async function gate(leadId: string): Promise<Refusal | null> {
  const no = await deskRefusal(); if (no) return no
  const [l] = await db.select({ id: leads.id, deletedAt: leads.deletedAt }).from(leads).where(eq(leads.id, leadId)).limit(1)
  if (!l || l.deletedAt) return refuse(GONE_LEAD)
  if (!(await canOpenLead(await fetchViewer(), leadId))) return refuse(NOT_YOURS)
  return null
}
async function before(leadId: string): Promise<{ rooms: RoomRow[]; shape: string | null }> {
  const [rows, [l]] = await Promise.all([db.select().from(leadRooms).where(eq(leadRooms.leadId, leadId)), db.select({ shape: leads.areaMeasures }).from(leads).where(eq(leads.id, leadId)).limit(1)])
  return { rooms: rows.map((r) => ({ id: r.id, position: r.position, name: r.name, level: r.level, floorM2: r.floorM2, wallM2: r.wallM2, extraJson: r.extraJson, createdAt: r.createdAt.getTime(), updatedAt: r.updatedAt.getTime() })), shape: l?.shape ?? null }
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
async function finish(leadId: string, quoteId: string | undefined, was: { rooms: RoomRow[]; shape: string | null }, change: AreaChange[], unlinked: { id: string; qty: number; qtyRef: string | null; quoteId: string }[] = [], touched: { room: string; m: string } | null = null): Promise<AreasDone> {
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
  const message = tell ? [head ? head.charAt(0).toUpperCase() + head.slice(1) : 'Home & areas changed', ...parts].join(' · ') : ''
  return {
    home, message, areaSqft: lead.areaSqft,
    reload: !!quoteId && (here > 0 || unlinked.some((u) => u.quoteId === quoteId)),
    undo: { leadId, rooms: was.rooms, shape: was.shape, lines: [...f.moved.map((m) => ({ id: m.id, qty: m.was })), ...unlinked.map((u) => ({ id: u.id, qty: u.qty, qtyRef: u.qtyRef }))], event },
  }
}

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

export type RoomPatch = { name?: string; level?: string | null; set?: { m: MeasureKey; unit: AreaUnit; value: number | null } }
/** A cell typed: the room's name, its level, or a figure in any unit (kept in m²). */
export async function updateRoom(roomId: string, patch: RoomPatch, quoteId?: string): Promise<AreasDone | Refusal> {
  const [r] = await db.select().from(leadRooms).where(eq(leadRooms.id, roomId)).limit(1)
  if (!r) { const no = await deskRefusal(); return no ?? refuse(GONE_ROOM) }
  const no = await gate(r.leadId); if (no) return no
  const was = await before(r.leadId)
  const home = await fetchHomeAreas(r.leadId)
  const room = home.rooms.find((x) => x.id === roomId)!
  const set: Partial<typeof leadRooms.$inferInsert> = { updatedAt: new Date() }
  const change: AreaChange[] = []
  if (patch.name !== undefined) { const n = cleanName(patch.name); if (n && n !== r.name) { set.name = n; change.push({ kind: 'renamed', room: r.name, to: n }) } }
  if (patch.level !== undefined) { const l = patch.level === null ? null : cleanName(patch.level, 30) || null; if (l !== (r.level ?? null)) { set.level = l; change.push({ kind: 'level', room: set.name ?? r.name, to: l ?? '' }) } }
  if (patch.set) {
    const { m, unit } = patch.set
    const name = measureName(home.shape, m)
    if (!name || !isAreaUnit(unit)) return refuse('That measure was removed since the quote was opened')
    const v = patch.set.value
    const m2 = v === null ? null : typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e12 ? fromUnit(v, unit) : undefined
    if (m2 === undefined) return refuse('An area is a number — 0 or more')
    const old = valueOf(room, m)
    if (old !== m2) {
      if (m === 'floor') set.floorM2 = m2
      else if (m === 'wall') set.wallM2 = m2
      else { const extra = { ...room.extra }; if (m2 === null) delete extra[m]; else extra[m] = m2; set.extraJson = Object.keys(extra).length ? JSON.stringify(extra) : null }
      const u = UNIT_LABEL[unit === 'mm2' ? 'm2' : unit]   // a figure reads in the unit it was typed in (mm² in m², the page's "9.30 → 9.80 m²")
      const shownUnit: AreaUnit = unit === 'mm2' ? 'm2' : unit
      change.push({ kind: 'set', room: set.name ?? r.name, measure: name, from: old === null ? '' : editFigure(old, shownUnit), to: m2 === null ? '' : editFigure(m2, shownUnit), unit: u })
    }
  }
  if (!change.length) return { home, message: '', reload: false, areaSqft: null, undo: { leadId: r.leadId, rooms: was.rooms, shape: was.shape, lines: [], event: null } }
  await db.update(leadRooms).set(set).where(eq(leadRooms.id, roomId))
  return finish(r.leadId, quoteId, was, change, [], patch.set ? { room: roomId, m: patch.set.m } : null)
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

/** "+ Add a measure": a named measure for every room of this home (row 500's "Add measurement" — 1.0's words were unclear to the studio). */
export async function addMeasure(leadId: string, name: string, quoteId?: string): Promise<(AreasDone & { id: string }) | Refusal> {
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
  await db.update(leads).set({ areaMeasures: shapeJson({ ...home.shape, named: [...home.shape.named, { id, name: n }] }) }).where(eq(leads.id, leadId))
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
        floorM2: num(r.floorM2), wallM2: num(r.wallM2), extraJson: typeof r.extraJson === 'string' ? r.extraJson.slice(0, 4000) : null, createdAt: new Date(Number(r.createdAt) || Date.now()), updatedAt: new Date() })
    }
    await tx.update(leads).set({ areaMeasures: typeof undo.shape === 'string' ? undo.shape.slice(0, 4000) : null }).where(eq(leads.id, undo.leadId))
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
