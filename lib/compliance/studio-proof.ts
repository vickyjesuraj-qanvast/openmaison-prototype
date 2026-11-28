/**
 * (UAT round 4 2026-11-02, rows 468 · 583 — Urban Home: "CaseTrust shows Not Started though the studio is accredited (and ACRA is done); show done
 * as done"; 1.0's answer, `src/lib/compliance/evidence.ts` on its Urban Home branch: "a step the studio's own data already proves is complete")
 * What the studio's own records answer — pure and client-safe.
 *
 * - **A project item a registration answers.** Three items on every project's checklist are about the studio, not the job: CaseTrust, bizSAFE and
 *   HDB's Directory of Renovation Contractors. While the studio's one record of registrations (Company › Profile › Registrations &
 *   accreditations, settings `compliance_studio`) has the registration done, the item reads **Done** — "On record since {date} · {who}" — on
 *   every project that lists it, and never asks again; it reads as the project left it once the record is taken off. Derived on every read
 *   (`answersOf`), never written to the project, so the record stays the one home (one-home N-07) and the project's own answer comes back with it.
 *   ACRA and the BCA licence check have no project item: ACRA is the studio's profile, BCA's is a check of each sub-contractor (the project's
 *   own "Engage BCA-licensed builder" asks about the builder on that job, which no studio record proves).
 * - **A registration the studio's data proves.** ACRA's business profile reads done while an issuing entity — or the studio — has its UEN on
 *   Company › Profile ("UEN on record", 1.0's rule). Never written: taking the UEN off takes it back to what the record says.
 *
 * INVENTED COPY (REG-4420…): "On record since …", "UEN on record", the refusals.
 */
import type { ComplianceAnswer } from './model'
import { STUDIO_ACTIONS, type StudioActionState } from './studio-actions'

/** A project's checklist item → the studio registration that answers it (`STUDIO_ACTIONS` id). */
export const STUDIO_PROOF: Readonly<Record<string, string>> = {
  CASETRUST_ACCREDITATION: 'CASETRUST_RENOVATION',
  BIZSAFE_CERTIFICATION: 'BIZSAFE_ENTERPRISE',
  HDB_DRC_CONTRACTOR: 'HDB_DRC',
}
/** The project items one registration answers. */
export const itemsProvenBy = (actionId: string): string[] => Object.entries(STUDIO_PROOF).filter(([, a]) => a === actionId).map(([i]) => i)
/** The registration as a sentence names it — "bizSAFE is on the studio's record" (a registration's `short` is its agency: "WSH Council"). */
const NAME: Record<string, string> = { HDB_DRC: 'HDB’s DRC listing', CASETRUST_RENOVATION: 'CaseTrust', BIZSAFE_ENTERPRISE: 'bizSAFE', BCA_CONTRACTORS: 'The BCA licence check', ACRA_BIZFILE: 'ACRA’s business profile' }
export const shortOf = (actionId: string) => NAME[actionId] ?? STUDIO_ACTIONS.find((a) => a.id === actionId)?.short ?? 'The registration'

/** The registration ACRA's business profile is. */
export const ACRA_ID = 'ACRA_BIZFILE'
/** A registration as the pages read it: the record, the recorder's name, and — when the studio's own data proves it — why. */
export type ProvenState = StudioActionState & { byName: string | null; evidence?: string | null }
/** (row 583 — 1.0's `complianceEvidence`) What the studio's own data proves: ACRA, while a UEN is on Company › Profile. */
export function evidenceOf(o: { uens: readonly (string | null | undefined)[] }): Record<string, string> {
  return o.uens.some((u) => typeof u === 'string' && u.trim().length > 0) ? { [ACRA_ID]: 'UEN on record' } : {}
}
/** The record with the evidence laid over it — evidence only ever reads done, never lowers a done one, and is never stored. `at` = the moment
    the page reads (the evidence has no day of its own; the pages say "UEN on record", never a date, for it). */
export function withEvidence<S extends { done: boolean; by: string | null; at: number; byName: string | null }>(states: Record<string, S>, evidence: Record<string, string>, now: number): Record<string, S & { evidence?: string | null }> {
  const out: Record<string, S & { evidence?: string | null }> = { ...states }
  for (const [id, why] of Object.entries(evidence)) {
    const s = out[id]
    if (s?.done) continue   // recorded by a member: their record reads
    out[id] = { ...(s ?? { by: null, byName: null }), done: true, at: s?.at ?? now, evidence: why } as S & { evidence?: string | null }
  }
  return out
}
/** Whether a registration reads done only because the studio's data proves it (the switch on Profile can't take it off). */
export const provenOnly = (s: { done: boolean; evidence?: string | null } | null | undefined) => !!s?.done && !!s.evidence

/** The answers the studio's record gives a project's items — only items whose registration is done by a member's record. */
export function studioAnswers(states: Record<string, { done: boolean; at: number; byName: string | null; evidence?: string | null }>): Record<string, ComplianceAnswer> {
  const out: Record<string, ComplianceAnswer> = {}
  for (const [item, action] of Object.entries(STUDIO_PROOF)) {
    const s = states[action]
    if (s?.done && !s.evidence) out[item] = { state: 'done', by: s.byName, at: s.at, studio: { action, short: shortOf(action) } }
  }
  return out
}
/** (row 583) The Navigator's rules line: how many of the shown rules the studio's record answers on every project. */
export const recordCountLine = (n: number) => (n ? ` ${n === 1 ? 'One is' : `${n} are`} done on every project by the studio’s own record.` : '')
/** A project's answers with the studio's laid over them — the studio's record wins while it holds; the project's own comes back when it goes. */
export function withStudioAnswers(answers: Record<string, ComplianceAnswer>, studio: Record<string, ComplianceAnswer>): Record<string, ComplianceAnswer> {
  return Object.keys(studio).length ? { ...answers, ...studio } : answers
}

/** "On record since 3 Oct 2026 · Dane" — a studio-answered item's line (`date` = the house date words). */
export const onRecordWords = (a: Pick<ComplianceAnswer, 'by'>, date: string) => `On record since ${date}${a.by ? ` · ${a.by}` : ''}`
/** Why an item the record answers can't be answered on the project. */
export const recordRule = (short: string) => `${short} is on the studio’s record — change it on Settings › Profile`
/** Why Profile's switch can't take ACRA off while the UEN proves it — "It reads done while its UEN is on Company › Profile" (the house
    refusal line lowers its first letter: "Couldn't put it back to do — it reads done …"). */
export const evidenceRule = (why: string) => `It reads done while its ${why.replace(/ on record$/, '')} is on Settings › Profile`
