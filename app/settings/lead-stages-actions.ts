'use server'

import { revalidatePath } from 'next/cache'
import { randomUUID } from 'node:crypto'
import { and, eq, inArray, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { importRows, leadReturns, leads, settings, stageLogs } from '@/lib/db/schema'
import { requirePlan } from '@/lib/credits/plan-gate'
import { fetchViewer } from '@/lib/leads/visibility'
import { runsLeadSetup } from '@/lib/settings/roles'
import { LEAD_STAGES_KEY, readLeadStages, refreshLeadStages } from '@/lib/settings/queries'
import {
  STUDIO_STAGES_MAX, cleanStageName, liveStudioStages, parseLeadStages, placeAfter, placesFor, slugOfStage, stageNameRefusal,
  type LeadStagesSetting, type StudioStage,
} from '@/lib/leads/journey'

/*
 * (lead stages 2026-11-04 — REG-4990 · REG-4999…5003) Settings › Lead management › Lead stages: a studio's own stages between the seven. Add ·
 * Rename (every record that holds the name follows, in one write — the lead, its stage logs, a deleted lead's stage, a return's; bell rows already
 * sent keep their words) · Move (where it sits: "Comes after") · Remove (kept for history; refused while a live lead sits in it) · Put back (the
 * remove's Undo). The seven are never touched here. Owners, Admins and Marketing — the lead set-up (`setLeadStageRules`' gate, S44O C6) — and the
 * card's Pro lock (`custom_stages`); every refusal answers `{ error }` in the rule's words.
 */

type Refusal = { error: string; /** a remove refused: the listing scoped to the leads in the way */ scope?: string }
export type LeadStagesResult = { stages: LeadStagesSetting } | Refusal

const LEAD_SETUP_RULE = 'Only an Owner, an Admin or Marketing can change the lead stages'   // *(invented copy)*

async function gate(): Promise<string | null> {
  const viewer = await fetchViewer()
  if (!runsLeadSetup(viewer.role)) return LEAD_SETUP_RULE
  const lock = await requirePlan('custom_stages')
  return lock ? lock.error : null
}
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
async function write(custom: StudioStage[], tx: Tx | typeof db = db): Promise<void> {
  const value = JSON.stringify(parseLeadStages({ custom })), now = new Date()
  await tx.insert(settings).values({ key: LEAD_STAGES_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
}
/** Every page that lists or orders stages reads them through the shell — refresh them all. */
async function done(): Promise<LeadStagesResult> {
  revalidatePath('/', 'layout')
  return { stages: await refreshLeadStages() }
}
const idOf = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/** A new stage, placed right after `place` (New · Contacted · Met · Quote Sent, or a live studio stage). */
export async function addLeadStage(input: { name: string; place: string }): Promise<LeadStagesResult> {
  { const no = await gate(); if (no) return { error: no } }
  const cur = (await readLeadStages()).custom
  if (liveStudioStages(cur).length >= STUDIO_STAGES_MAX) return { error: `A studio keeps up to ${STUDIO_STAGES_MAX} stages of its own — remove one first` }
  const name = cleanStageName(input?.name)
  { const no = stageNameRefusal(name, cur); if (no) return { error: no } }
  const place = typeof input?.place === 'string' ? input.place : ''
  if (!placesFor(cur).includes(place)) return { error: 'Choose where the stage comes in' }
  const next = placeAfter(cur, { id: `stg-${randomUUID().slice(0, 8)}`, name, after: 'New' }, place)
  if (!next) return { error: 'Choose where the stage comes in' }
  await write(next)
  return done()
}

/** (REG-5001) A stage renamed — the leads in it, every stage log that names it, a deleted lead's and a return's stage, and an import's rows waiting for
    review follow, in one write. The answer's Undo renames it back. */
export async function renameLeadStage(input: { id: string; name: string }): Promise<LeadStagesResult & { from?: string }> {
  { const no = await gate(); if (no) return { error: no } }
  const cur = (await readLeadStages()).custom
  const own = cur.find((c) => c.id === idOf(input?.id))
  if (!own) return { error: 'That stage is gone — reload to see the stages as they are' }
  const name = cleanStageName(input?.name)
  if (name === own.name) return { stages: { custom: cur }, from: own.name }
  { const no = stageNameRefusal(name, cur, own.id); if (no) return { error: no } }
  const from = own.name
  const next = cur.map((c) => (c.id === own.id ? { ...c, name } : c))
  await db.transaction(async (tx) => {
    await tx.update(leads).set({ stage: name }).where(eq(leads.stage, from))
    await tx.update(leads).set({ stageBeforeDelete: name }).where(eq(leads.stageBeforeDelete, from))
    await tx.update(stageLogs).set({ fromStage: name }).where(eq(stageLogs.fromStage, from))
    await tx.update(stageLogs).set({ toStage: name }).where(eq(stageLogs.toStage, from))
    await tx.update(leadReturns).set({ stageBefore: name }).where(eq(leadReturns.stageBefore, from))
    await tx.update(importRows).set({ data: sql`json_set(${importRows.data}, '$."Lead Stage"', ${name})` })
      .where(and(inArray(importRows.status, ['pending', 'duplicate']), sql`json_extract(${importRows.data}, '$."Lead Stage"') = ${from}`))
    await write(next, tx)
  })
  return { ...(await done()), from }
}

/** (REG-5002) A stage moved to come right after `place`. */
export async function moveLeadStage(input: { id: string; place: string }): Promise<LeadStagesResult> {
  { const no = await gate(); if (no) return { error: no } }
  const cur = (await readLeadStages()).custom
  const own = cur.find((c) => c.id === idOf(input?.id) && !c.removedAt)
  if (!own) return { error: 'That stage is gone — reload to see the stages as they are' }
  const place = typeof input?.place === 'string' ? input.place : ''
  if (!placesFor(cur, own.id).includes(place)) return { error: 'Choose where the stage comes in' }
  const next = placeAfter(cur, own, place)
  if (!next) return { error: 'Choose where the stage comes in' }
  await write(next)
  return done()
}

/** A stage taken off the journey — kept for history (its name stays taken, old logs keep printing it). Refused while a live lead sits in it. */
export async function removeLeadStage(id: string): Promise<LeadStagesResult> {
  { const no = await gate(); if (no) return { error: no } }
  const cur = (await readLeadStages()).custom
  const own = cur.find((c) => c.id === idOf(id) && !c.removedAt)
  if (!own) return { error: 'That stage is gone — reload to see the stages as they are' }
  const [{ n } = { n: 0 }] = await db.select({ n: sql<number>`count(*)` }).from(leads).where(and(eq(leads.stage, own.name), isNull(leads.deletedAt)))
  if (Number(n) > 0) return { error: `${Number(n)} ${Number(n) === 1 ? 'lead is' : 'leads are'} in ${own.name}. Move them on first.`, scope: slugOfStage(own.name) }   // *(invented copy, the brief's words)*
  await write(cur.map((c) => (c.id === own.id ? { ...c, removedAt: new Date().toISOString() } : c)))
  return done()
}

/** The remove's Undo: the stage back on the journey where it was. */
export async function restoreLeadStage(id: string): Promise<LeadStagesResult> {
  { const no = await gate(); if (no) return { error: no } }
  const cur = (await readLeadStages()).custom
  const own = cur.find((c) => c.id === idOf(id) && c.removedAt)
  if (!own) return { error: 'That stage is already on the journey' }
  if (liveStudioStages(cur).length >= STUDIO_STAGES_MAX) return { error: `A studio keeps up to ${STUDIO_STAGES_MAX} stages of its own — remove one first` }
  await write(cur.map((c) => { if (c.id !== own.id) return c; const { removedAt: _gone, ...rest } = c; void _gone; return rest }))
  return done()
}
