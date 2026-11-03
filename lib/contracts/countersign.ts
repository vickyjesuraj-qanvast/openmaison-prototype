/**
 * (UAT round 2026-11-01, rows 621 · 623 — Urban Home: "They will allow the owner to first sign and then they will send the signed copy with a
 * stamp" · "they want this flow to be seamless. They will add their own stamp to each entity"; the proposal's item 8, built as recommended,
 * answer e) The client signs first, the studio countersigns. Pure and client-safe: the studio's rule, who may countersign, what waits, and the
 * words the paper, the client's pages and the studio's screens say. The server's half is lib/contracts/countersign-server.ts.
 *
 * - **The rule** lives in Settings › Quotes & pricing › When the studio signs (settings key `countersign`): Before it goes out (the default,
 *   today's: the studio's saved signature prints whenever the paper is drawn) or After the client signs (the studio's line prints empty, with
 *   "{Studio} signs after you", until the countersign). Who countersigns: the member who prepared it, or an Owner or an Admin — Owners and
 *   Admins always can.
 * - **What waits** is a quote the client confirmed or signed, or a contract the client signed, while the rule said After — stamped on the
 *   record (`countersign_due_at`), so a later change of the rule never takes a waiting paper's wait away, nor gives one to a paper the client
 *   decided before. It is a "To countersign" chip, never a status: the status map stays as the calm build set it (answer e).
 * - **Nothing waits on it** (the proposal): the client's signature still wins the lead and starts the project; the countersign completes the
 *   paper, not the deal. Quotes, contracts and sets of documents work the same way; one countersign covers a set, and a contract with the quote
 *   it signs.
 * - **The press** adds the countersigner's saved signature, the date and time, and the issuing company's stamp (Company › Profile, the brand
 *   kit's as the fallback), keeps the copy in Files › Contract & VOs and sends it on WhatsApp and/or email through the house delivery layer.
 */
import { displayDate, displayTime } from '@/lib/format'
import { shortStudioName } from '@/lib/settings/types'
import { stampSvg } from '@/lib/templates/assets'
import type { BrandKit, IssuingEntity, StudioDetails } from '@/lib/templates/model'
import { allows } from '@/lib/settings/role-resolve'   // (the pending calls build 2026-11-03, card p1-b1) the one resolver

export type CountersignWhen = 'before' | 'after'
export type CountersignWho = 'preparer' | 'runs-studio'
/** Settings › Quotes & pricing › When the studio signs. `since` = when After was last chosen (the documents decided from then wait). */
export type CountersignRule = { when: CountersignWhen; who: CountersignWho; since: number | null }
export const COUNTERSIGN_KEY = 'countersign'
export const DEFAULT_COUNTERSIGN_RULE: CountersignRule = { when: 'before', who: 'preparer', since: null }
export function parseCountersignRule(v: unknown): CountersignRule {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
  const when: CountersignWhen = o.when === 'after' ? 'after' : 'before'
  const since = typeof o.since === 'number' && Number.isFinite(o.since) && o.since > 0 ? o.since : null
  return { when, who: o.who === 'runs-studio' ? 'runs-studio' : 'preparer', since: when === 'after' ? since : null }
}

/** The card's two choices — the drawing's words (invented copy, the proposal page). */
export const COUNTERSIGN_WHEN_OPTIONS: { key: CountersignWhen; title: string; help: string }[] = [
  { key: 'before', title: 'Before it goes out', help: 'Your signature is on the quote when the client opens it.' },
  { key: 'after', title: 'After the client signs', help: 'The client signs first, then you countersign and the signed copy is sent.' },
]
export const COUNTERSIGN_WHO_OPTIONS: { key: CountersignWho; label: string }[] = [
  { key: 'preparer', label: 'The member who prepared it' },
  { key: 'runs-studio', label: 'An Owner or an Admin' },
]

/* ── who may countersign, and on whom it waits ── */
export type CountersignViewer = { id: string | null; role: string | null | undefined }
const runsStudio = (role: string | null | undefined) => role === 'Owner' || role === 'Admin'
/** Owners and Admins always may; under "The member who prepared it" so may the member who prepared it. */
export const mayCountersign = (v: CountersignViewer, rule: Pick<CountersignRule, 'who'>, preparerId: string | null) =>
  allows(v, 'countersign', runsStudio(v.role) || (rule.who === 'preparer' && !!v.id && v.id === preparerId))   // (p1-b1) through the resolver
/** Whether it waits on this member — the bell's row, the Dashboard's, the list's chip: the preparer under the preparer's rule (an Owner or an
    Admin when nobody prepared it), else every Owner and Admin. */
export const waitsOn = (v: CountersignViewer, rule: Pick<CountersignRule, 'who'>, preparerId: string | null) =>
  rule.who === 'preparer' && preparerId ? v.id === preparerId : runsStudio(v.role)
/** The refusal, in the rule's words. */
export const countersignRule = (rule: Pick<CountersignRule, 'who'>) =>
  rule.who === 'runs-studio' ? 'Only an Owner or an Admin countersigns' : 'Only the member who prepared it, an Owner or an Admin countersigns it'
export const NO_SIGNATURE_RULE = 'Save your signature first — Your profile › Your signature'
export const NOT_WAITING_RULE = 'It isn’t waiting for a countersign'

/* ── what waits ── */
/** A quote or a contract the client said yes to (confirmed or signed) while the studio signed after the client, and not yet countersigned. */
export const awaitsCountersign = (d: { status: string; countersignDueAt: Date | number | null; countersignedAt: Date | number | null }) =>
  (d.status === 'Confirmed' || d.status === 'Signed') && !!d.countersignDueAt && !d.countersignedAt
/** A quote's yes: its signing, else its confirmation; a contract's is its signing. */
export function decidedAt(d: { status: string; signedAt?: Date | null; confirmedAt?: Date | null }): Date | null {
  if (d.status === 'Signed') return d.signedAt ?? d.confirmedAt ?? null
  if (d.status === 'Confirmed') return d.confirmedAt ?? null
  return null
}
/** A contract the studio's countersign has a box to fill on: one 2.0 draws — never an uploaded PDF, nor one marked signed with the client's
    signed paper attached (that file IS the signed copy). */
export const drawnContract = (c: { source: string; signedFileId: string | null }) => c.source !== 'uploaded' && !c.signedFileId

/* ── the paper ── */
/**
 * The studio's half on the paper (a quote's DocData, a contract's paper): `after` — the studio signs after the client and has not yet, so its
 * line prints empty with "{Studio} signs after you"; `done` — countersigned: the mark kept, the time, and the issuing company's stamp. Unset =
 * the studio signs before, as it always has.
 */
export type PaperCountersign = { state: 'after'; studio: string } | { state: 'done'; studio: string; name: string; at: number; signature: PaperMark | null; /** a contract's paper: the issuing company's stamp (a quote's renderer reads its own) */ stamp?: string }
export type PaperMark = { kind: 'draw' | 'type' | 'image'; name: string; data: string | null }
/** "Demo Studio signs after you" — under the studio's empty line (invented copy, the proposal's drawing). */
export const signsAfterLine = (studio: string) => `${shortStudioName(studio)} signs after you`
/** Under the countersigned mark, as QP2's client line reads, with who (the mark may be another member's than the name the template prints):
    "Countersigned by Michelle · 13 Aug ’26 · 10:00 AM". */
export const countersignedLine = (name: string, at: number | Date) => { const d = new Date(at); return `Countersigned by ${name} · ${displayDate(d)} · ${displayTime(d)}` }
/** The client's words: "Countersigned by Michelle · 13 Aug ’26". */
export const countersignedBy = (name: string, at: number | Date) => `Countersigned by ${name} · ${displayDate(new Date(at))}`
/** The client's words while it waits (invented copy, the proposal's drawing). */
export const countersignsNext = (studio: string) => `${shortStudioName(studio)} countersigns next and sends you the signed copy.`

/** The company a paper is issued under: the quote's or contract's issuing entity by name, else the studio itself (the first). */
export const issuerOf = (studio: Pick<StudioDetails, 'entities'>, entityName: string | null | undefined): IssuingEntity | null =>
  (entityName ? studio.entities.find((e) => e.name === entityName) : null) ?? studio.entities[0] ?? null
/**
 * The stamp that company prints: its own (Company › Profile › its card's Company stamp), else the brand kit's (the fallback, as before), else a
 * drawn stamp with its name and UEN (REG-618).
 */
export function stampOf(studio: Pick<StudioDetails, 'entities' | 'name' | 'uen'>, brand: Pick<BrandKit, 'stamp'>, entityName: string | null | undefined): string {
  const e = issuerOf(studio, entityName)
  const own = e?.stamp && isStampPicture(e.stamp) ? e.stamp : null
  if (own) return own
  if (brand.stamp) return brand.stamp
  const first = e === studio.entities[0]
  return stampSvg(first ? studio.name : e?.name ?? studio.name, first ? studio.uen : e?.uen ?? '')
}
/** A stamp as stored: a picture's data URL (PNG / JPEG / WebP), or a path of the app's own — never a link elsewhere or markup. */
export const isStampPicture = (v: unknown): v is string => typeof v === 'string' && (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v) || /^\/[A-Za-z0-9/_.-]+$/.test(v)) && v.length <= 1_500_000
/** The stamp's words on Company › Profile (invented copy, the proposal's drawing). */
export const STAMP_HELP = { set: 'Printed when this company countersigns, and where a template places the stamp.', none: 'Printed when this company countersigns, and where a template places the stamp. Without one, the brand kit’s stamp prints.' }

/* ── the copy in Files ── */
/** The countersigned copy's entry in Files › Contract & VOs — one per paper, its id named after its record, so it is kept once. */
export const countersignedFileId = (kind: 'quote' | 'contract', id: string) => `cs-${kind === 'quote' ? 'q' : 'c'}-${id}`
/** Which record a Files entry is the countersigned copy of — null for every other file. */
export function countersignedRecordOf(fileId: string): { kind: 'quote' | 'contract'; id: string } | null {
  const m = /^cs-(q|c)-(.+)$/.exec(fileId)
  return m ? { kind: m[1] === 'q' ? 'quote' : 'contract', id: m[2]! } : null
}
/** That copy's paper — the document's own page (its PDF is the page, printed — `?print=1`), as the money papers' are. */
export const countersignedPaperOf = (r: { kind: 'quote' | 'contract'; id: string }) => (r.kind === 'quote' ? `/quotes/${r.id}/preview` : `/contracts/${r.id}/preview`)
