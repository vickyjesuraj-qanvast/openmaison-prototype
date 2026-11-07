import 'server-only'
import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadEvents, leadRooms, leads, quoteItems, quotes, spaceLayouts, type LeadRoom } from '@/lib/db/schema'
import { settledLinesOf } from '@/lib/quotes/settle-parts'   // (wave B landing, REG-4038) a part that follows an area settles its built-up line
import { linesOnTypical, type TypicalLine } from '@/lib/quotes/send-checks'   // (Cut 9 2026-11-07)
import { areaSqftOf, isRoomSource, parseExtra, parseRef, parseShape, resolveRef, round2, type HomeAreas, type Room } from './model'
import type { AreaChange, AreasEvent } from './words'

/*
 * (UAT round 2026-11-01, wave B — item 2) The home's areas key on the server: read, follow, keep the lead's one fact.
 *
 *   · `fetchHomeAreas(leadId)` — the rooms in order and the key's shape, as the editor, the lead's page and the project's read them;
 *   · `followDrafts(leadId)` — every linked line in the home's DRAFT quotes and variation orders takes the quantity its areas give now (the
 *     page: "every linked line in the home's draft quotes moves with it"; a quote the client already has — or one waiting for, or given, the
 *     studio's approval — keeps its figures until it is revised; `reviseQuote` follows on the new version); each quote it moved re-totals;
 *   · `keepLeadArea(leadId)` — his answer b: while the home has rooms, the lead's Area size IS their floor total (`area_sqft`), and
 *     `area_rooms` says the key holds rooms (the lead form shows the figure read-only).
 */

export const roomOf = (r: LeadRoom): Room => ({ id: r.id, name: r.name, level: r.level, position: r.position, floor: r.floorM2, wall: r.wallM2, extra: parseExtra(r.extraJson),
  length: r.lengthMm, width: r.widthMm, height: r.heightMm, openings: r.openingsM2, floorOwn: r.floorOwn, wallOwn: r.wallOwn, source: isRoomSource(r.source) ? r.source : null })   // (Dane's Home & areas round)

export async function fetchHomeAreas(leadId: string): Promise<HomeAreas> {
  const [rows, [lead], [layout]] = await Promise.all([
    db.select().from(leadRooms).where(eq(leadRooms.leadId, leadId)).orderBy(asc(leadRooms.position), asc(leadRooms.createdAt)),
    db.select({ shape: leads.areaMeasures, ceilingMm: leads.ceilingMm }).from(leads).where(eq(leads.id, leadId)).limit(1),
    /* (Dane's Home & areas round) the lead's latest 3D layout — its rooms can fill the key */
    db.select({ id: spaceLayouts.id, name: spaceLayouts.name }).from(spaceLayouts).where(and(eq(spaceLayouts.leadId, leadId), isNull(spaceLayouts.deletedAt), eq(spaceLayouts.isTemplate, false))).orderBy(desc(spaceLayouts.updatedAt)).limit(1),
  ])
  return { leadId, rooms: rows.map(roomOf), shape: parseShape(lead?.shape), ceilingMm: lead?.ceilingMm ?? null, layout: layout ?? null }
}

/** (Cut 9 2026-11-07 — Dane's Q-05) A quote's lines that follow a room still on typical measurements, for the checks at Send where the page holds no
    live home (the Preview, Send together, a contract's Send): ids and names only — no cost, no price. Reads nothing more while the home has no such room. */
export async function fetchTypicalLines(quoteId: string, leadId: string): Promise<TypicalLine[]> {
  const [any] = await db.select({ id: leadRooms.id }).from(leadRooms).where(and(eq(leadRooms.leadId, leadId), eq(leadRooms.source, 'usual'))).limit(1)
  if (!any) return []
  const [home, rows] = await Promise.all([fetchHomeAreas(leadId), db.select({ id: quoteItems.id, name: quoteItems.name, kind: quoteItems.kind, parentId: quoteItems.parentId, status: quoteItems.status, qtyRef: quoteItems.qtyRef }).from(quoteItems).where(eq(quoteItems.quoteId, quoteId))])
  return linesOnTypical(rows, home).map(({ id, name, kind, parentId }) => ({ id, name, kind, parentId }))
}

/** A quote that follows its areas: a Draft, live (not deleted, not archived). */
const FOLLOWS = 'Draft'

/** A moved row; `line` = the line it belongs to (a part's built-up line, else itself) — what the snackbar and Activity count (wave B landing:
    a built-up line and the part that follows the same area are one line moved). */
export type Moved = { id: string; quoteId: string; was: number; now: number; line: string }
/** How many lines moved — a part counts as its line (wave B landing, REG-4038). */
export const linesMoved = (moved: readonly Pick<Moved, 'line'>[]) => new Set(moved.map((m) => m.line)).size
/** The drafts' linked lines brought to their areas; `kept` = the lines of quotes past Draft whose figure now differs (they keep it). */
export async function followDrafts(leadId: string, home?: HomeAreas, /** the area a figure was typed in — only its lines in quotes past Draft are told as kept */ touched?: { room: string; m: string } | null): Promise<{ moved: Moved[]; quotes: { id: string; number: string }[]; kept: { number: string; lines: number }[] }> {
  const h = home ?? await fetchHomeAreas(leadId)
  const qs = await db.select({ id: quotes.id, number: quotes.number, status: quotes.status }).from(quotes).where(and(eq(quotes.leadId, leadId), isNull(quotes.deletedAt), isNull(quotes.archivedAt)))
  if (!qs.length) return { moved: [], quotes: [], kept: [] }
  const lines = await db.select({ id: quoteItems.id, quoteId: quoteItems.quoteId, qty: quoteItems.qty, qtyRef: quoteItems.qtyRef, kind: quoteItems.kind, parentId: quoteItems.parentId }).from(quoteItems).where(inArray(quoteItems.quoteId, qs.map((q) => q.id)))
  const moved: Moved[] = []
  const keptBy = new Map<string, number>()
  const now = new Date()
  for (const l of lines) {
    if (!l.qtyRef) continue
    const v = resolveRef(h, parseRef(l.qtyRef))
    if (v === null || round2(l.qty) === v) continue
    const q = qs.find((x) => x.id === l.quoteId)!
    if (q.status !== FOLLOWS) { if (touched && parseRef(l.qtyRef)?.parts.some((p) => p.room === touched.room && p.m === touched.m)) keptBy.set(q.number, (keptBy.get(q.number) ?? 0) + 1); continue }
    await db.update(quoteItems).set({ qty: v, updatedAt: now }).where(eq(quoteItems.id, l.id))
    moved.push({ id: l.id, quoteId: l.quoteId, was: l.qty, now: v, line: l.kind === 'part' && l.parentId ? l.parentId : l.id })
  }
  const retotalled = [...new Set(moved.map((m) => m.quoteId))]
  /* (Cut 8 — Yash's INV-111, REG-5300…) a line that follows its Price book item's volume tiers takes the tier its new quantity sits on */
  const { settleTiers } = await import('@/lib/quotes/tiers-server')
  for (const id of retotalled) await settleTiers(id, moved.filter((m) => m.quoteId === id).map((m) => m.id), 'qty')
  for (const id of retotalled) await retotal(id)
  return { moved, quotes: qs.filter((q) => retotalled.includes(q.id)).map((q) => ({ id: q.id, number: q.number })), kept: [...keptBy.entries()].map(([number, n]) => ({ number, lines: n })) }
}

/** A quote's amount from its lines — the Items actions' own `sync` (app/quotes/items-actions.ts): `amount_minor` is derived, never typed.
    (wave B landing, REG-4038) …and, as `sync` does, a built-up line whose part (or whose own quantity) followed an area keeps its parts' figures. */
export async function retotal(quoteId: string): Promise<void> {
  const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId)).limit(1)
  if (!q) return
  /* (UAT round 2026-11-01, wave C — item 1) a quote offering two grades keeps both amounts, its graded rows their second price — as `sync` does */
  const { quoteAmounts, settleGrades } = await import('@/lib/quotes/grades-server')
  const lines = await settleGrades(q, await settledLinesOf(quoteId))
  await db.update(quotes).set({ ...quoteAmounts(q, lines), updatedAt: new Date() }).where(eq(quotes.id, quoteId))
}

/** (his answer b) The lead's Area size from its rooms; `area_rooms` the count. With no room left the last figure stays (it is the lead's). */
export async function keepLeadArea(leadId: string, rooms?: Room[]): Promise<{ areaSqft: number | null; areaRooms: number }> {
  const rs = rooms ?? (await fetchHomeAreas(leadId)).rooms
  const sqft = areaSqftOf(rs)
  const set: { areaRooms: number; areaSqft?: number | null; updatedAt: Date } = { areaRooms: rs.length, updatedAt: new Date() }
  if (rs.length && sqft !== null) set.areaSqft = sqft
  await db.update(leads).set(set).where(eq(leads.id, leadId))
  const [l] = await db.select({ areaSqft: leads.areaSqft }).from(leads).where(eq(leads.id, leadId)).limit(1)
  return { areaSqft: l?.areaSqft ?? null, areaRooms: rs.length }
}

/** Whether the lead's Area size is its rooms' (the form's figure read-only, a typed one ignored). */
export async function areaFromRooms(leadId: string): Promise<boolean> {
  const [l] = await db.select({ n: leads.areaRooms }).from(leads).where(eq(leads.id, leadId)).limit(1)
  return (l?.n ?? 0) > 0
}

/* ── the Activity line, one per sitting: a member's changes to the key within 10 minutes read as one line ("Sarah changed Home & areas —
   Kitchen floor 9.30 → 9.80 m² · 2 lines moved"); the same figure typed twice keeps its first "from" ── */
const SITTING_MS = 10 * 60_000
export async function logAreas(leadId: string, actorId: string | null, change: AreaChange[], moved: number): Promise<{ id: string; before: AreasEvent | null }> {
  const { logLeadEvent } = await import('@/lib/leads/events')
  const [last] = await db.select().from(leadEvents).where(and(eq(leadEvents.leadId, leadId), eq(leadEvents.kind, 'home_areas_changed'))).orderBy(desc(leadEvents.at)).limit(1)
  const lastDetail = (last?.detail ?? null) as { areas?: AreasEvent } | null
  if (last && last.actorId === actorId && Date.now() - last.at.getTime() < SITTING_MS && lastDetail?.areas) {
    const before = lastDetail.areas
    const next: AreasEvent = { changes: [...before.changes], moved: before.moved + moved }
    for (const c of change) {
      const same = c.kind === 'set' ? next.changes.findIndex((x) => x.kind === 'set' && x.room === c.room && x.measure === c.measure) : -1
      const was = same >= 0 ? next.changes[same] : undefined
      if (c.kind === 'set' && was?.kind === 'set') next.changes[same] = was.unit === c.unit ? { ...was, to: c.to } : c   // the same figure typed again keeps its first "from" (in another unit, the new entry)
      else next.changes.push(c)
    }
    next.changes = next.changes.filter((x) => !(x.kind === 'set' && x.from === x.to)).slice(-12)
    await db.update(leadEvents).set({ detail: { areas: next }, at: new Date() }).where(eq(leadEvents.id, last.id))
    return { id: last.id, before }
  }
  const id = await logLeadEvent(db, leadId, 'home_areas_changed', { areas: { changes: change, moved } }, actorId)
  return { id, before: null }
}
/** An Undo takes its own line back: the sitting's line as it was, or gone when the change opened it. */
export async function unlogAreas(id: string, before: AreasEvent | null): Promise<void> {
  if (before) await db.update(leadEvents).set({ detail: { areas: before } }).where(eq(leadEvents.id, id))
  else await db.delete(leadEvents).where(eq(leadEvents.id, id))
}
