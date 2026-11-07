import 'server-only'
import { and, eq, gte, inArray, isNull, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import { contracts, leads, members, quotes, settings, type Contract, type Quote } from '@/lib/db/schema'
import { notify } from '@/lib/notifications/emit'
import { studioRunnerIds } from '@/lib/notifications/queries'
import { memberSignatureOf } from '@/lib/quotes/signature'
import { parsePrepared } from '@/lib/quotes/prepared'
import { signedCopyOf } from './policy'
import { firstName } from './model'
import {
  COUNTERSIGN_KEY, DEFAULT_COUNTERSIGN_RULE, awaitsCountersign, countersignRule, decidedAt, drawnContract, issuerOf, mayCountersign, NO_SIGNATURE_RULE, parseCountersignRule,
  stampOf, waitsOn, type CountersignRule, type CountersignViewer, type CountersignWho, type CountersignWhen, type PaperCountersign, type PaperMark,
} from './countersign'
import type { BrandKit, StudioDetails } from '@/lib/templates/model'

/*
 * (UAT round 2026-11-01, rows 621 · 623) The countersign's server half: the studio's rule, the sweep that marks what waits, the group one
 * press covers, and what the editors' bar and dialog read. The press itself is app/contracts/countersign-actions.ts.
 */

export async function fetchCountersignRule(): Promise<CountersignRule> {
  const [row] = await db.select().from(settings).where(eq(settings.key, COUNTERSIGN_KEY)).limit(1)
  if (!row) return DEFAULT_COUNTERSIGN_RULE
  try { return parseCountersignRule(JSON.parse(row.value)) } catch { return DEFAULT_COUNTERSIGN_RULE }
}
/** Save the rule. Choosing After starts its clock (what the client decides from now waits); leaving it first marks every paper decided while it
    held — those keep waiting for their countersign whatever the rule says next. */
export async function saveCountersignRule(input: { when: CountersignWhen; who: CountersignWho }): Promise<CountersignRule> {
  const cur = await fetchCountersignRule()
  if (cur.when === 'after' && input.when === 'before') await sweepCountersignDue(cur)
  const next: CountersignRule = { when: input.when, who: input.who, since: input.when === 'after' ? (cur.when === 'after' && cur.since ? cur.since : Date.now()) : null }
  const value = JSON.stringify(next), updatedAt = new Date()
  await db.insert(settings).values({ key: COUNTERSIGN_KEY, value, updatedAt }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt } })
  return next
}

/** Who prepared a quote (its Prepared by, else its maker) — whom the preparer's rule waits on; a contract's is its maker. */
export const quotePreparer = (q: Pick<Quote, 'preparedBy' | 'createdBy'>) => q.preparedBy ?? q.createdBy ?? null
export const contractPreparer = (c: Pick<Contract, 'createdBy'>) => c.createdBy ?? null

/**
 * Mark what now waits: every quote the client confirmed or signed, and every contract (one 2.0 draws) the client signed, since the studio chose
 * After — stamped with the moment of the client's yes, once (a compare-and-set). Lazy and idempotent, as the repeats and the Deleted Leads' purge
 * are: each decision path calls it after its own write, and the pages that show the wait call it as they read. Whoever it waits on hears it once
 * per paper — a contract and the quote it signed, or a set, as one row.
 */
export async function sweepCountersignDue(given?: CountersignRule): Promise<number> {
  const rule = given ?? await fetchCountersignRule()
  if (rule.when !== 'after' || !rule.since) return 0
  const since = new Date(rule.since)
  const [qs, cs] = await Promise.all([
    db.select().from(quotes).where(and(inArray(quotes.status, ['Confirmed', 'Signed']), isNull(quotes.countersignDueAt), isNull(quotes.countersignedAt), isNull(quotes.deletedAt), or(gte(quotes.signedAt, since), gte(quotes.confirmedAt, since)))),
    db.select().from(contracts).where(and(eq(contracts.status, 'Signed'), isNull(contracts.countersignDueAt), isNull(contracts.countersignedAt), isNull(contracts.deletedAt), gte(contracts.signedAt, since))),
  ])
  const newQuotes: Quote[] = [], newContracts: Contract[] = []
  for (const q of qs) {
    const at = decidedAt(q)
    if (!at || at.getTime() < rule.since) continue
    const r = await db.update(quotes).set({ countersignDueAt: at }).where(and(eq(quotes.id, q.id), isNull(quotes.countersignDueAt)))
    if (r.rowsAffected) newQuotes.push(q)
  }
  for (const c of cs) {
    if (c.toRead || !drawnContract(c) || !c.signedAt) continue
    const r = await db.update(contracts).set({ countersignDueAt: c.signedAt }).where(and(eq(contracts.id, c.id), isNull(contracts.countersignDueAt)))
    if (r.rowsAffected) newContracts.push(c)
  }
  if (newQuotes.length || newContracts.length) await tellCountersigners(rule, newQuotes, newContracts)
  return newQuotes.length + newContracts.length
}

/** The bell's row: to the preparer under the preparer's rule (Owners and Admins when nobody prepared it), else to every Owner and Admin. */
async function recipientsOf(who: CountersignWho, preparerId: string | null, leadId: string): Promise<string[]> {
  if (who === 'preparer' && preparerId && (await preparerReaches(preparerId, leadId))) return [preparerId]
  return studioRunnerIds()
}
/**
 * (Cut 9 2026-11-07 — G1) Whether a paper's preparer can still be waited on: an active member who may open its lead. A preparer who left the studio was already no one to wait on (the paper
 * waits on its Owners and Admins); so is one Who sees leads keeps from the lead — "Prepared by" can name a member off its team, or they left it since. The bell rang for them and the paper
 * was a 404: the same dead end as an approval's. Here the countersign stays with whoever can read and sign it, on the rule's own fallback, so the lead's other doors stay shut.
 */
export async function preparerReaches(preparerId: string, leadId: string): Promise<boolean> {
  const [m] = await db.select({ id: members.id, isActive: members.isActive }).from(members).where(eq(members.id, preparerId)).limit(1)
  if (!m || m.isActive === false) return false
  const { canOpenLead, viewerOfMember } = await import('@/lib/leads/visibility')
  return canOpenLead(await viewerOfMember(preparerId), leadId)
}
async function tellCountersigners(rule: CountersignRule, qs: Quote[], cs: Contract[]): Promise<void> {
  const leadIds = [...new Set([...qs.map((q) => q.leadId), ...cs.map((c) => c.leadId)])]
  const names = new Map((leadIds.length ? await db.select({ id: leads.id, name: leads.name }).from(leads).where(inArray(leads.id, leadIds)) : []).map((l) => [l.id, l.name]))
  const told = new Set<string>()
  for (const c of cs) {
    const key = c.bundleId ? `bundle:${c.bundleId}` : `contract:${c.id}`
    if (told.has(key)) continue
    told.add(key)
    const set = c.bundleId ? cs.filter((x) => x.bundleId === c.bundleId) : [c]
    const who = c.signedBy?.trim() || names.get(c.leadId) || 'The client'
    const what = set.length > 1 ? `${set[0]!.title} and ${set.length - 1} more` : c.title
    await notify('countersign_due', await recipientsOf(rule.who, contractPreparer(c), c.leadId), { title: `${who} signed ${what} — countersign it`, body: `Your signature and the company’s stamp go on, and ${firstName(who)} gets the signed copy`, href: `/contracts/${c.id}?countersign=1`, leadId: c.leadId, actorId: null })   // (invented copy)
  }
  const viaContract = new Set(cs.map((c) => c.fromQuoteId).filter((x): x is string => !!x))
  for (const q of qs) {
    if (viaContract.has(q.id)) continue   // its contract's row covers it — one press countersigns both
    const who = (q.status === 'Confirmed' ? q.confirmedBy : null)?.trim() || names.get(q.leadId) || 'The client'
    const word = q.status === 'Signed' ? 'signed' : q.kind === 'variation' ? 'approved' : 'confirmed'
    await notify('countersign_due', await recipientsOf(rule.who, quotePreparer(q), q.leadId), { title: `${who} ${word} ${q.number} — countersign it`, body: `Your signature and the company’s stamp go on, and ${firstName(who)} gets the signed copy`, href: `/quotes/${q.id}?countersign=1`, leadId: q.leadId, quoteId: q.id, actorId: null })   // (invented copy)
  }
}

/**
 * What one press countersigns, from where it was pressed: a contract and every document of its set, with the quotes they signed; a quote and
 * every contract that signed it (with their sets). Only what waits.
 */
export async function countersignGroup(kind: 'quote' | 'contract', id: string): Promise<{ quotes: Quote[]; contracts: Contract[] } | null> {
  const start = kind === 'quote'
    ? (await db.select().from(quotes).where(and(eq(quotes.id, id), isNull(quotes.deletedAt))).limit(1))[0] ?? null
    : (await db.select().from(contracts).where(and(eq(contracts.id, id), isNull(contracts.deletedAt))).limit(1))[0] ?? null
  if (!start) return null
  let cs: Contract[] = kind === 'contract' ? [start as Contract] : await db.select().from(contracts).where(and(eq(contracts.fromQuoteId, id), isNull(contracts.deletedAt)))
  const bundles = [...new Set(cs.map((c) => c.bundleId).filter((b): b is string => !!b))]
  if (bundles.length) {
    const more = await db.select().from(contracts).where(and(inArray(contracts.bundleId, bundles), isNull(contracts.deletedAt)))
    cs = [...cs, ...more.filter((m) => !cs.some((c) => c.id === m.id))]
  }
  const quoteIds = [...new Set([...(kind === 'quote' ? [id] : []), ...cs.map((c) => c.fromQuoteId).filter((x): x is string => !!x)])]
  const qs = quoteIds.length ? await db.select().from(quotes).where(and(inArray(quotes.id, quoteIds), isNull(quotes.deletedAt))) : []
  return { quotes: qs.filter(awaitsCountersign), contracts: cs.filter((c) => awaitsCountersign(c)) }
}

/* ── the paper ── */

type NameOf = (id: string | null) => string | null
/** A quote's studio half, as its paper prints it (lib/contracts/countersign.ts `PaperCountersign`) — null = the studio signs before, as always. */
export function quotePaperCountersign(q: Pick<Quote, 'status' | 'countersignDueAt' | 'countersignedAt' | 'countersignedBy' | 'preparedJson' | 'issuingEntity'>, rule: CountersignRule, studio: Pick<StudioDetails, 'entities' | 'name'>, nameOf: NameOf): PaperCountersign | null {
  const name = issuerOf(studio, q.issuingEntity)?.name || studio.name
  if (q.countersignedAt) {
    const sig = parsePrepared(q.preparedJson)?.signature ?? null
    return { state: 'done', studio: name, name: nameOf(q.countersignedBy) ?? sig?.name ?? name, at: q.countersignedAt.getTime(), signature: sig }
  }
  if (awaitsCountersign(q)) return { state: 'after', studio: name }
  const decided = q.status === 'Confirmed' || q.status === 'Signed'
  return rule.when === 'after' && !decided ? { state: 'after', studio: name } : null
}
/** A contract's studio half: the box empty while it waits (or, under After, before the client signs); the kept mark and the stamp once done. */
export function contractPaperCountersign(c: Contract, rule: CountersignRule, studio: Pick<StudioDetails, 'entities' | 'name' | 'uen'>, brand: Pick<BrandKit, 'stamp'>, nameOf: NameOf): PaperCountersign | null {
  if (!drawnContract(c) || c.toRead) return null
  const name = issuerOf(studio, c.issuingEntity)?.name || studio.name
  if (c.countersignedAt) {
    const sig = signedCopyOf(c)?.studioSignature ?? null
    return { state: 'done', studio: name, name: nameOf(c.countersignedBy) ?? sig?.name ?? name, at: c.countersignedAt.getTime(), signature: sig, stamp: stampOf(studio, brand, c.issuingEntity) }
  }
  if (awaitsCountersign(c)) return { state: 'after', studio: name }
  return rule.when === 'after' && c.status !== 'Signed' ? { state: 'after', studio: name } : null
}
/** Under After, the studio's live signature never prints before the countersign — the signing page's and the editor's box stays empty. */
export const studioSignsNow = (p: PaperCountersign | null) => !p || p.state === 'done'
/** The members' names, for "Countersigned by …". */
export async function memberNames(): Promise<NameOf> {
  const team = await db.select({ id: members.id, name: members.name }).from(members)
  return (id) => (id ? team.find((m) => m.id === id)?.name ?? null : null)
}

/* ── the editors' bar and dialog ── */

/**
 * What the Countersign bar and dialog read on a quote or a contract: whether it waits (and on whom), the client's yes, the company it is issued
 * under with its stamp, the viewer's own saved signature and whether they may press, the addresses the signed copy can go to, and — once done —
 * who countersigned and when.
 */
export type CountersignView = {
  kind: 'quote' | 'contract'
  waiting: boolean
  /** It waits on this member (the bell's, the Dashboard's): the preparer, or an Owner or an Admin, by the rule. */
  mine: boolean
  /** The papers one press covers: this one, a set's other documents, the quote a contract signs. */
  covers: string[]
  client: { name: string; first: string; at: number | null; word: 'signed' | 'confirmed' | 'approved' }
  issuer: { name: string; uen: string; stamp: string; own: boolean }
  me: { name: string; signature: PaperMark | null; may: boolean; why: string | null; preparer: boolean }
  preparerName: string | null
  rule: Pick<CountersignRule, 'who'>
  phone: string | null
  email: string | null
  done: { name: string; at: number } | null
}
export async function countersignViewOf(kind: 'quote' | 'contract', id: string, viewer: CountersignViewer, o: { studio: StudioDetails; brand: BrandKit }): Promise<CountersignView | null> {
  await sweepCountersignDue()
  const rule = await fetchCountersignRule()
  const doc = kind === 'quote' ? (await db.select().from(quotes).where(eq(quotes.id, id)).limit(1))[0] : (await db.select().from(contracts).where(eq(contracts.id, id)).limit(1))[0]
  if (!doc) return null
  const waiting = awaitsCountersign(doc)
  if (!waiting && !doc.countersignedAt) return null
  const [lead] = await db.select({ name: leads.name, phone: leads.phone, email: leads.email }).from(leads).where(eq(leads.id, doc.leadId)).limit(1)
  const team = await db.select().from(members)
  const nameOf = (mid: string | null) => (mid ? team.find((m) => m.id === mid)?.name ?? null : null)
  const preparerId = kind === 'quote' ? quotePreparer(doc as Quote) : contractPreparer(doc as Contract)
  const group = waiting ? await countersignGroup(kind, id) : null
  const covers = group ? [...group.contracts.map((c) => c.title), ...group.quotes.map((q) => q.number)] : []
  const me = team.find((m) => m.id === viewer.id) ?? null
  const may = mayCountersign(viewer, rule, preparerId)
  const sig = memberSignatureOf(me)
  const q = kind === 'quote' ? (doc as Quote) : null, c = kind === 'contract' ? (doc as Contract) : null
  const clientName = (c ? c.signedBy ?? c.recipientName : q!.status === 'Confirmed' ? q!.confirmedBy : null)?.trim() || lead?.name || 'The client'
  const issuer = issuerOf(o.studio, doc.issuingEntity)
  const first = issuer === o.studio.entities[0]
  return {
    kind, waiting, mine: waiting && waitsOn(viewer, rule, preparerId && (await preparerReaches(preparerId, doc.leadId)) ? preparerId : null), covers,   // a preparer who left: it waits on Owners and Admins · (Cut 9 — G1) or who can't open its lead
    client: { name: clientName, first: firstName(clientName), at: (c ? c.signedAt : decidedAt(q!))?.getTime() ?? null, word: c || q!.status === 'Signed' ? 'signed' : q!.kind === 'variation' ? 'approved' : 'confirmed' },
    issuer: { name: issuer?.name || o.studio.name, uen: first ? o.studio.uen : issuer?.uen ?? '', stamp: stampOf(o.studio, o.brand, doc.issuingEntity), own: !!issuer?.stamp },
    me: { name: me?.name ?? 'You', signature: sig, may, why: !may ? countersignRule(rule) : !sig ? NO_SIGNATURE_RULE : null, preparer: !!viewer.id && viewer.id === preparerId },
    preparerName: preparerId && (await preparerReaches(preparerId, doc.leadId)) ? nameOf(preparerId) : null, rule: { who: rule.who },
    phone: (c?.recipientPhone ?? lead?.phone ?? '').trim() || null, email: lead?.email?.trim() || null,
    done: doc.countersignedAt ? { name: nameOf(doc.countersignedBy) ?? 'The studio', at: doc.countersignedAt.getTime() } : null,
  }
}
