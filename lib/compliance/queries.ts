import 'server-only'
import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadAssignees, leadTasks, leads, members, projectCompliance, projects, settings, studioRegistrationFiles } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { mayChangeProject } from '@/lib/projects/policy'
import { runsStudio } from '@/lib/leads/assign-policy'
import { complianceKindOf, itemsFor, KIND_LABEL, phaseOfStage, tallyOf, type ComplianceAnswer, type ComplianceItem, type ComplianceKind, type CompliancePhase, type ComplianceTask } from './model'
import { REGISTRATIONS_KEY, parseStudioStates, type StudioActionState } from './studio-actions'
import { evidenceOf, studioAnswers, withEvidence, withStudioAnswers } from './studio-proof'   // (UAT round 4, rows 468 · 583)
import { BRAND_KEY, parseBrandSetting } from '@/lib/templates/brand'
import { REGISTRATION_NOTES_KEY, parseRegistrationNotes, type RegistrationNote } from './notes'   // (parity map, TD-110)
import { certificateHref, type RegistrationCertificate } from './certificates'   // (the pending pass 2026-11-03, PL item 3)

/* (gaps build I) What the Compliance tab, the Navigator and the tab's count read — Who sees leads first, on every read. */

export type ComplianceData = {
  projectId: string
  leadId: string
  propertyType: string
  kind: ComplianceKind | null
  kindLabel: string | null
  /** The phase the project is in — the tab opens on it. */
  phase: CompliancePhase
  items: ComplianceItem[]
  answers: Record<string, ComplianceAnswer>
  /** Each item's starter task, when it has one. */
  tasks: Record<string, ComplianceTask>
  mayChange: boolean
  /** The settings switch, so the empty tab can say whether starter tasks are made. */
  starterTasks: boolean
  /** (the follow-ups 2026-11-03 — REG-4721) the certificate of each registration that answers an item here, keyed by the registration (`STUDIO_ACTIONS` id) */
  certificates: Record<string, RegistrationCertificate>
}

/** Settings › Projects › Compliance — make the starter tasks with a new project (on by default, as 1.0 always did). */
export const STARTER_TASKS_KEY = 'compliance_starter_tasks'
export async function fetchStarterTasksOn(): Promise<boolean> {
  const [r] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, STARTER_TASKS_KEY)).limit(1)
  if (!r) return true
  try { return JSON.parse(r.value) !== false } catch { return true }
}

/** Each project's answers — its own, with (UAT row 468) the studio's record laid over the items a registration answers: CaseTrust, bizSAFE and
    HDB's DRC read Done on every project while the studio has them on record (lib/compliance/studio-proof.ts). The tab's count, the Dashboard,
    the handover checklist and Maison AI read this one function, so each says the same. */
export async function answersOf(projectIds: string[]): Promise<Map<string, Record<string, ComplianceAnswer>>> {
  const out = new Map<string, Record<string, ComplianceAnswer>>()
  if (!projectIds.length) return out
  const [rows, team, states] = await Promise.all([
    db.select().from(projectCompliance).where(inArray(projectCompliance.projectId, projectIds)),
    db.select({ id: members.id, name: members.name }).from(members),
    fetchStudioStates(),
  ])
  const names = new Map(team.map((m) => [m.id, m.name]))
  for (const r of rows) {
    if (r.state !== 'done' && r.state !== 'not_needed') continue
    const m = out.get(r.projectId) ?? {}
    m[r.itemId] = { state: r.state, by: r.by ? names.get(r.by) ?? null : null, at: r.at.getTime() }
    out.set(r.projectId, m)
  }
  const studio = studioAnswers(Object.fromEntries(Object.entries(states).map(([k, s]) => [k, { ...s, byName: s.by ? names.get(s.by) ?? null : null }])))
  if (Object.keys(studio).length) for (const id of projectIds) out.set(id, withStudioAnswers(out.get(id) ?? {}, studio))
  return out
}

export async function fetchProjectCompliance(projectId: string): Promise<ComplianceData | null> {
  const viewer = await fetchViewer()
  const [row] = await db.select({ p: projects, l: leads }).from(projects).innerJoin(leads, eq(leads.id, projects.leadId))
    .where(and(eq(projects.id, projectId), isNull(projects.deletedAt), isNull(leads.deletedAt))).limit(1)
  if (!row) return null
  const { p, l } = row
  if (!(await canOpenLead(viewer, l.id))) return null
  const kind = complianceKindOf(l.propertyType)
  const [team, answers, taskRows, starterTasks] = await Promise.all([
    db.select({ memberId: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, l.id)),
    answersOf([p.id]),
    db.select({ id: leadTasks.id, done: leadTasks.done, item: leadTasks.complianceItem }).from(leadTasks).where(and(eq(leadTasks.leadId, l.id), isNotNull(leadTasks.complianceItem))),
    fetchStarterTasksOn(),
  ])
  const tasks: Record<string, ComplianceTask> = {}
  for (const t of taskRows) if (t.item && !tasks[t.item]) tasks[t.item] = { id: t.id, done: t.done }
  /* (the follow-ups 2026-11-03 — REG-4721, PL's "recommended next: the project's item") an item the studio's record answers carries that
     registration's certificate, as the Navigator's record does — read only when the record answers something here */
  const mine = answers.get(p.id) ?? {}
  const proven = new Set(Object.values(mine).flatMap((a) => (a.studio ? [a.studio.action] : [])))
  const certificates = proven.size ? Object.fromEntries(Object.entries(await fetchRegistrationCertificates()).filter(([k]) => proven.has(k))) : {}
  return {
    projectId: p.id, leadId: l.id, propertyType: l.propertyType, kind, kindLabel: kind ? KIND_LABEL[kind] : null, phase: phaseOfStage(p.stage),
    items: itemsFor(kind), answers: mine, tasks,
    mayChange: mayChangeProject(viewer, team.map((t) => t.memberId), 'project-compliance'),   // (ro2) its row
    starterTasks, certificates,
  }
}

/** The tab's count for each project: the mandatory items still to do in the phase the project is in (0 with no list). */
export async function complianceCountsOf(list: { id: string; stage: string; propertyType: string }[]): Promise<Map<string, number>> {
  const answers = await answersOf(list.map((x) => x.id))
  return new Map(list.map((x) => {
    const phase = phaseOfStage(x.stage)
    const items = itemsFor(complianceKindOf(x.propertyType)).filter((i) => i.phase === phase)
    return [x.id, tallyOf(items, answers.get(x.id) ?? {}).mandatoryOpen]
  }))
}

/* ── The studio's registrations (I-Q12 → one-home N-07): one record, set on Company › Profile; the Navigator and the signing pages read it ── */

export const STUDIO_COMPLIANCE_KEY = REGISTRATIONS_KEY
export { parseStudioStates, type StudioActionState }
/** A registration as the pages show it: done or not, and who recorded it, when — (UAT row 583) or, read done by the studio's own data, why
    ("UEN on record"; never stored). */
export type RegistrationState = StudioActionState & { byName: string | null; evidence?: string | null }
export type NavigatorData = {
  states: Record<string, RegistrationState>
  /** (parity map, TD-110) each registration's note — who wrote it last, when */
  notes: Record<string, RegistrationNote & { byName: string | null }>
  legalName: string
  uen: string
  mayChange: boolean
  /** (the pending pass 2026-11-03, PL item 3) each registration's certificate, when one is on record — the record's View */
  certificates?: Record<string, RegistrationCertificate>
}
export async function fetchStudioStates(): Promise<Record<string, StudioActionState>> {
  const [r] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, STUDIO_COMPLIANCE_KEY)).limit(1)
  return parseStudioStates(r?.value)
}
/** (one-home N-07) The record with each recorder's name — Company › Profile's Registrations card and the Navigator read the same. */
export async function fetchRegistrations(): Promise<Record<string, RegistrationState>> {
  const [states, names, profile] = await Promise.all([fetchStudioStates(), db.select({ id: members.id, name: members.name }).from(members), studioUens()])
  const byId = new Map(names.map((m) => [m.id, m.name]))
  const read: Record<string, RegistrationState> = Object.fromEntries(Object.entries(states).map(([k, s]) => [k, { ...s, byName: s.by ? byId.get(s.by) ?? null : null }]))
  /* (UAT row 583) ACRA reads done while a UEN is on Company › Profile — dated the day the profile was last saved (its record keeps no other) */
  return withEvidence(read, evidenceOf({ uens: profile.uens }), profile.at ?? Date.now())
}
/** (UAT row 583) The UENs on Company › Profile — the studio's, and each issuing entity's still in use — and when the profile was last saved. */
export async function studioUens(): Promise<{ uens: string[]; at: number | null }> {
  const [r] = await db.select({ value: settings.value, at: settings.updatedAt }).from(settings).where(eq(settings.key, BRAND_KEY)).limit(1)
  if (!r) return { uens: [], at: null }
  try {
    const b = parseBrandSetting(JSON.parse(r.value))
    return { uens: [b.details.uen, ...b.details.entities.filter((e) => !e.retired).map((e) => e.uen)].filter((u): u is string => typeof u === 'string' && !!u.trim()), at: r.at ? r.at.getTime() : null }
  } catch { return { uens: [], at: null } }
}
/** (parity map, TD-110) The registrations' notes, each with its writer's name. */
export async function fetchRegistrationNotes(): Promise<Record<string, RegistrationNote & { byName: string | null }>> {
  const [[r], names] = await Promise.all([db.select({ value: settings.value }).from(settings).where(eq(settings.key, REGISTRATION_NOTES_KEY)).limit(1), db.select({ id: members.id, name: members.name }).from(members)])
  const byId = new Map(names.map((m) => [m.id, m.name]))
  return Object.fromEntries(Object.entries(parseRegistrationNotes(r?.value)).map(([k, n]) => [k, { ...n, byName: n.by ? byId.get(n.by) ?? null : null }]))
}
/** (the pending pass 2026-11-03, PL item 3) Each registration's live certificate (one per registration — the newest, should two ever be live), with
    who added it — Company › Profile's row and the Navigator's record read the same. The file's bytes stay on the server (its route sends them). */
export async function fetchRegistrationCertificates(): Promise<Record<string, RegistrationCertificate>> {
  const [rows, names] = await Promise.all([
    db.select({ id: studioRegistrationFiles.id, registration: studioRegistrationFiles.registration, name: studioRegistrationFiles.name, mime: studioRegistrationFiles.mime, sizeBytes: studioRegistrationFiles.sizeBytes, addedBy: studioRegistrationFiles.addedBy, addedAt: studioRegistrationFiles.addedAt })
      .from(studioRegistrationFiles).where(isNull(studioRegistrationFiles.removedAt)),
    db.select({ id: members.id, name: members.name }).from(members),
  ])
  const byId = new Map(names.map((m) => [m.id, m.name]))
  const out: Record<string, RegistrationCertificate> = {}
  for (const r of rows.sort((a, b) => a.addedAt.getTime() - b.addedAt.getTime())) {
    out[r.registration] = { id: r.id, name: r.name, mime: r.mime, sizeBytes: r.sizeBytes, addedAt: r.addedAt.getTime(), addedBy: r.addedBy, byName: r.addedBy ? byId.get(r.addedBy) ?? null : null, href: certificateHref(r.id) }
  }
  return out
}
export async function fetchNavigator(): Promise<NavigatorData> {
  const [viewer, states, notes, { fetchBrand }, certificates] = await Promise.all([fetchViewer(), fetchRegistrations(), fetchRegistrationNotes(), import('@/lib/templates/queries'), fetchRegistrationCertificates()])
  const brand = await fetchBrand()
  const first = brand.details.entities[0]
  return {
    states, notes,
    legalName: first?.name || brand.details.name || '', uen: brand.details.uen ?? '',
    mayChange: runsStudio(viewer.role),
    certificates,   /* (the pending pass 2026-11-03, PL item 3) */
  }
}
/** (the pending pass 2026-11-03, PL item 3) A certificate's bytes for its route — a live one, or one taken off moments ago (Undo can bring it back,
    and a page open from before keeps its View working until it reads again). */
export async function registrationFileData(id: string): Promise<{ name: string; data: string } | null> {
  const [r] = await db.select({ name: studioRegistrationFiles.name, data: studioRegistrationFiles.data }).from(studioRegistrationFiles).where(eq(studioRegistrationFiles.id, String(id ?? ''))).limit(1)
  return r ?? null
}
