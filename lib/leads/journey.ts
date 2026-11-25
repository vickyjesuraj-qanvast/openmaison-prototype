/**
 * (lead stages 2026-11-04 — REG-4990…, his word on the "Pending from 1.0" page, item h4: "build and make sure we don't lose the base stages we
 * defined in 2.0") A studio's own lead stages, between 2.0's seven. The seven stay exactly as they are — names, order, what each step holds,
 * On Hold / Lost parked, Won ↔ project; a studio adds its own stages **inside the active journey only**: after New, Contacted, Met or Quote
 * Sent (never after Won, never among On Hold / Lost), in the order they were placed inside that gap, up to ten live ones.
 *
 * A studio stage is stored by its **name**, as the seven are (`leads.stage`, `stage_logs.from_stage / to_stage`, `leads.stage_before_delete`,
 * `lead_returns.stage_before`) — a rename rewrites those rows in one write (app/settings/lead-stages-actions.ts). Its step's details ride in the
 * stage log under the stage's **id** (rename-safe, lib/leads/stage-data.ts `WizardData.studio`). A removed stage keeps its record for history
 * (`removedAt`; its name stays taken) and leaves the journey, the menus, the kanban and the filters.
 *
 * Pure and client-safe. The setting is `settings.lead_stages` = `{ custom: [{ id, name, after, removedAt? }] }` (no migration); the server reads
 * it (lib/settings/queries.ts `fetchLeadStages`), the shell hands it to the browser (components/leads/journey-context.tsx `useJourney`). Both
 * put it in place here as they read it (`installLeadStages`), as the roles table is (lib/settings/role-resolve.ts) — so every rule that orders
 * stages (lib/leads/stage-policy.ts, the window, Sales, the briefs …) reads the studio's journey even where a caller passes none. With no
 * studio stage the journey IS `STAGES`: every rule and every screen reads exactly as before.
 */
import { ALL_STAGES, STAGES, type Stage } from './enums'
import { studioSlot } from '@/lib/studios/scope'   // (the studio switch 2026-11-24) the installed journey, one per studio

/** The four built-in stages a studio stage may follow — never Won (it ends the journey), never On Hold / Lost (parked). */
export const STAGE_ANCHORS = ['New', 'Contacted', 'Met', 'Quote Sent'] as const
export type StageAnchor = (typeof STAGE_ANCHORS)[number]
export const isStageAnchor = (s: unknown): s is StageAnchor => typeof s === 'string' && (STAGE_ANCHORS as readonly string[]).includes(s)

export type StudioStage = {
  id: string
  name: string
  /** The built-in stage it sits after; inside that gap the list's order is the journey's. */
  after: StageAnchor
  /** Removed (ISO): out of the journey, kept for history — its name stays taken and old logs keep printing it. */
  removedAt?: string
}
export type LeadStagesSetting = { custom: StudioStage[] }
export const EMPTY_LEAD_STAGES: LeadStagesSetting = { custom: [] }
export const STUDIO_STAGES_MAX = 10
export const STAGE_NAME_MIN = 2
export const STAGE_NAME_MAX = 30

/** A name as stored: trimmed, inner spaces one. */
export const cleanStageName = (s: unknown): string => (typeof s === 'string' ? s : '').trim().replace(/\s+/g, ' ')
/** The address's spelling of a stage — `stageSlug` in lib/leads/listing-url.ts is this (kept here so the checks below need no import cycle). */
export const slugOfStage = (s: string) => s.toLowerCase().replace(/\s+/g, '-')

/** The saved setting, cleaned: each entry needs an id, a name of 2–30 characters, a known anchor; a repeated id or name keeps the first. */
export function parseLeadStages(v: unknown): LeadStagesSetting {
  const raw = v && typeof v === 'object' && Array.isArray((v as { custom?: unknown }).custom) ? (v as { custom: unknown[] }).custom : []
  const out: StudioStage[] = []
  const ids = new Set<string>(), names = new Set<string>(ALL_STAGES.map((s) => s.toLowerCase()))
  for (const x of raw) {
    const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : null
    if (!o) continue
    const id = typeof o.id === 'string' ? o.id.trim() : ''
    const name = cleanStageName(o.name)
    if (!id || ids.has(id) || name.length < STAGE_NAME_MIN || name.length > STAGE_NAME_MAX || names.has(name.toLowerCase()) || !isStageAnchor(o.after)) continue
    ids.add(id); names.add(name.toLowerCase())
    const removedAt = typeof o.removedAt === 'string' && !Number.isNaN(Date.parse(o.removedAt)) ? o.removedAt : undefined
    out.push({ id, name, after: o.after, ...(removedAt ? { removedAt } : {}) })
  }
  return { custom: out }
}

/* ── The studio's journey, in place for every rule (the roles table's pattern) ─────────────────────────────────────────────────────── */
/* (the studio switch 2026-11-24 — lane PU) one journey per studio on the server, as each browser holds its own studio (lib/studios/scope.ts) */
const slot = studioSlot<{ stages: readonly StudioStage[]; journey: readonly string[] }>({ stages: [], journey: STAGES })
const installedNow = (): readonly StudioStage[] => slot.get().stages
const journeyNow = (): readonly string[] => slot.get().journey
/** Put the studio's stages in place — the server as it reads them, the browser as the shell renders (components/leads/journey-context.tsx). */
export function installLeadStages(custom: readonly StudioStage[] | null | undefined): void {
  const next = custom ?? []
  if (next === installedNow()) return
  slot.set({ stages: next, journey: buildJourney(next) })
}
/** Every studio stage the rules know — live and removed (history reads a removed one's name). */
export const studioStages = (): readonly StudioStage[] => installedNow()
/** The live studio stages, in journey order. */
export const liveStudioStages = (custom: readonly StudioStage[] = installedNow()): StudioStage[] => {
  const live = custom.filter((c) => !c.removedAt)
  return STAGE_ANCHORS.flatMap((a) => live.filter((c) => c.after === a))
}

function buildJourney(custom: readonly StudioStage[]): readonly string[] {
  const live = custom.filter((c) => !c.removedAt)
  if (!live.length) return STAGES
  const out: string[] = []
  for (const b of STAGES) {
    out.push(b)
    if (isStageAnchor(b)) for (const c of live) if (c.after === b) out.push(c.name)
  }
  return out
}

/** The ordered active journey — the seven's five active stages with the studio's own in place. No studio stage: `STAGES` itself. */
export function journeyOf(custom?: readonly StudioStage[] | null): readonly string[] {
  return custom === undefined || custom === installedNow() ? journeyNow() : buildJourney(custom ?? [])
}
/** The installed journey (what every rule reads when it is handed none). */
export const currentJourney = (): readonly string[] => journeyNow()

/** A stage the studio added (live or removed) — never one of the seven. */
export const isStudioStage = (stage: string | null | undefined, custom: readonly StudioStage[] = installedNow()): boolean =>
  !!stage && custom.some((c) => c.name === stage)
export const studioStageOf = (stage: string | null | undefined, custom: readonly StudioStage[] = installedNow()): StudioStage | undefined =>
  stage ? custom.find((c) => c.name === stage) : undefined
export const studioStageById = (id: string | null | undefined, custom: readonly StudioStage[] = installedNow()): StudioStage | undefined =>
  id ? custom.find((c) => c.id === id) : undefined
/** A live studio stage. */
export const isLiveStudioStage = (stage: string | null | undefined, custom: readonly StudioStage[] = installedNow()): boolean =>
  !!stage && custom.some((c) => c.name === stage && !c.removedAt)

/** Where a stage sits on the journey (-1 = not on it: parked, removed, unknown). */
export const stageIndex = (stage: string | null | undefined, journey: readonly string[] = journeyNow()): number =>
  stage ? journey.indexOf(stage) : -1
/** An active stage — on the studio's journey (the seven's five, and its live own ones). */
export const onJourney = (stage: string | null | undefined, journey: readonly string[] = journeyNow()): boolean => stageIndex(stage, journey) >= 0
/** Any stage a lead may sit in or a log may name: the seven and every live studio stage. */
export const isKnownStage = (s: unknown, custom: readonly StudioStage[] = installedNow()): s is string =>
  typeof s === 'string' && ((ALL_STAGES as readonly string[]).includes(s) || isLiveStudioStage(s, custom))
/** Any stage a record may already carry — the seven and every studio stage, removed ones too (an Undo, a correction of an old log). */
export const isRecordedStage = (s: unknown, custom: readonly StudioStage[] = installedNow()): s is string =>
  typeof s === 'string' && ((ALL_STAGES as readonly string[]).includes(s) || isStudioStage(s, custom))

/**
 * The milestone a stage counts as wherever a figure needs one (a contact logged · met · sent to the client · won — Sales, TAT, the briefs'
 * figures, meetings): the last built-in stage at or before it. A built-in stage is itself; a studio stage (live or removed) is the built-in
 * stage it follows; anything else null. With no studio stage every figure reads as before.
 */
export function milestoneOf(stage: string | null | undefined, custom: readonly StudioStage[] = installedNow()): Stage | null {
  if (!stage) return null
  if ((ALL_STAGES as readonly string[]).includes(stage)) return stage as Stage
  return studioStageOf(stage, custom)?.after ?? null
}
/** The built-in milestone's place in the five (New 0 … Won 4) — a studio stage counts as the stage before it; -1 for parked or unknown. */
export const milestoneIndex = (stage: string | null | undefined, custom: readonly StudioStage[] = installedNow()): number => {
  const m = milestoneOf(stage, custom)
  return m ? (STAGES as readonly string[]).indexOf(m) : -1
}
/** Where a parked lead's journey picks up from the stage it left: that stage while it is on the journey; a removed studio stage → the
    built-in stage it followed; anything else null. */
export function resumeOn(stage: string | null | undefined, journey: readonly string[] = journeyNow(), custom: readonly StudioStage[] = installedNow()): string | null {
  if (!stage) return null
  if (journey.includes(stage)) return stage
  const own = studioStageOf(stage, custom)
  return own ? own.after : null
}

/* ── The name rules (Settings' dialog and the server, one list of words) ─────────────────────────────────────────────────────────────── */
/** Words a stage's address would share with the listing's scopes and quick filters (lib/leads/listing-url.ts · lib/leads/filters.ts) or
    a reader's sentinel ('Project', lib/meetings · lib/leads/tasks). */
export const RESERVED_STAGE_WORDS = ['all', 'open', 'mine', 'overdue', 'unassigned', 'unseen', 'today', 'untouched', 'project', 'parked', 'active', 'inactive'] as const   // (the calm Leads follow-ups 2026-11-21) 'open' — the pill's Open leads (`?scope=open`)
/** The stages a name is checked against: the seven and every studio stage (live and removed — a removed one's name stays taken). */
const takenNames = (custom: readonly StudioStage[], exceptId?: string | null) => [...ALL_STAGES, ...custom.filter((c) => c.id !== exceptId).map((c) => c.name)]

/** Why `raw` can't be a stage's name (null = it can) — REG-4992, the dialog's and the server's one rule. *(invented copy)* */
export function stageNameRefusal(raw: string, custom: readonly StudioStage[] = installedNow(), exceptId?: string | null): string | null {
  const name = cleanStageName(raw)
  if (name.length < STAGE_NAME_MIN || name.length > STAGE_NAME_MAX) return `Give the stage a name of ${STAGE_NAME_MIN} to ${STAGE_NAME_MAX} characters`
  if (/[\x00-\x1f]/.test(name)) return 'Use letters, numbers and spaces'
  const taken = takenNames(custom, exceptId)
  const same = taken.find((n) => n.toLowerCase() === name.toLowerCase())
  if (same) {
    const removed = custom.find((c) => c.name === same && c.id !== exceptId && c.removedAt)
    if (removed) return `${same} was a stage — its old leads still name it`
    return same === name ? `${same} is already a stage` : `Already a stage as “${same}”`
  }
  const slug = slugOfStage(name)
  const clash = taken.find((n) => slugOfStage(n) === slug)
  if (clash) return `Too close to ${clash} — choose another name`
  if ((RESERVED_STAGE_WORDS as readonly string[]).includes(slug) || (RESERVED_STAGE_WORDS as readonly string[]).includes(name.toLowerCase())) return `${name} is a word the listing already uses — choose another name`
  return null
}

/* ── Where a studio stage may go ("Comes after") ───────────────────────────────────────────────────────────────────────────────────── */
/** The places a stage can follow, in journey order: the four anchors and the live studio stages between them (never `exceptId` itself). */
export function placesFor(custom: readonly StudioStage[] = installedNow(), exceptId?: string | null): string[] {
  const live = liveStudioStages(custom).filter((c) => c.id !== exceptId)
  return STAGE_ANCHORS.flatMap((a) => [a as string, ...live.filter((c) => c.after === a).map((c) => c.name)])
}
/** What a stage follows now — its anchor, or the live studio stage just before it in its gap. */
export function placeOf(stage: StudioStage, custom: readonly StudioStage[] = installedNow()): string {
  const gap = liveStudioStages(custom).filter((c) => c.after === stage.after)
  const i = gap.findIndex((c) => c.id === stage.id)
  return i > 0 ? gap[i - 1]!.name : stage.after
}
/**
 * The list with `stage` placed right after `place` (an anchor, or a live studio stage — the new one then sits in that stage's gap, just after
 * it). The removed entries keep their place in the list (history); a live entry not named keeps its order.
 */
export function placeAfter(custom: readonly StudioStage[], stage: StudioStage, place: string): StudioStage[] | null {
  const rest = custom.filter((c) => c.id !== stage.id)
  if (isStageAnchor(place)) {
    const moved = { ...stage, after: place }
    /* first in the gap: before the gap's first live entry, else at the end */
    const at = rest.findIndex((c) => !c.removedAt && c.after === place)
    return at < 0 ? [...rest, moved] : [...rest.slice(0, at), moved, ...rest.slice(at)]
  }
  const prev = rest.find((c) => c.name === place && !c.removedAt)
  if (!prev) return null
  const moved = { ...stage, after: prev.after }
  const at = rest.indexOf(prev)
  return [...rest.slice(0, at + 1), moved, ...rest.slice(at + 1)]
}
