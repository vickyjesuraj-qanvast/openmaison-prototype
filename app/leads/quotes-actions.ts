'use server'

import { requirePlan } from '@/lib/credits/plan-gate'
import { randomUUID } from 'node:crypto'
import { and, eq, inArray, sql, isNull, isNotNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { contracts, leadAssignees, leadTasks, leads, members, notifications, quoteComparisons, quoteFiles, quoteItemComments, quoteTemplates, quoteTextTemplates, quoteVersions, quotes, quotePayments, taskAssignees, type QuoteItem, type QuotePayment } from '@/lib/db/schema'
import { fetchViewer, visibleLeadIds } from '@/lib/leads/visibility'
import { agreedDeleteRule, archivesInstead, asksBeforeMarking as isClientStatus, canDeleteQuote, revertBlock, statusBlock } from '@/lib/quotes/policy'
import { VO_DELETE_RULE, variationDeleteBlock } from '@/lib/projects/money'   // (parity map, MI-104)
import { sessionMemberId } from '@/lib/db/session'
import { displayDate, studioDayBegan } from '@/lib/format'
import { revalidatePath } from 'next/cache'
import { revalidateLead } from '@/lib/leads/queries'
import { isFixedRow, presetRows, scheduleAnchors, wantedSplit } from '@/lib/quotes/payments'
import { fitScheduleToRule, quoteTotalsFor, startingSplit } from '@/lib/quotes/payment-rule-server'   // (UAT round 2026-11-01, row 414)
import { projectRef, validUntil, propertyFamily } from '@/lib/quotes/refs'
import { parseDefaults, parseDesign, type TemplateDefaults } from '@/lib/templates/model'
import { cleanGroups, viewForTemplate } from '@/lib/templates/picker'
import { presetByKey } from '@/lib/templates/presets'
import { quoteItems } from '@/lib/db/schema'
import { quoteTokenValues, resolveTokens } from '@/lib/quotes/text'
import { fetchStudio, fetchNumbering, NUMBERING_KEY, fetchQuoteApproval, fetchQuoteRules, isApprover, fetchPropertyTypes } from '@/lib/settings/queries'
import { changesPayments, defaultNextNumber, formatQuoteNumber, initialsOf, isDefaultNumbering, monthStamp, sequenceAfter } from '@/lib/settings/types'
import { settings } from '@/lib/db/schema'
import { COLUMN_KEYS, DEFAULT_COLUMNS, DEFAULT_DENSITY, parseTints, type ColumnKey, type ColumnSettings, type ColumnTints } from '@/lib/quotes/items-model'
import { fetchPaymentSplits } from '@/lib/company/payment-templates'
import { notify } from '@/lib/notifications/emit'
import { isQuoteStatus, type QuoteStatus } from '@/lib/leads/quote-filters'
import { fetchLeadQuotes } from '@/lib/leads/quotes'
import { fetchLeadContracts } from '@/lib/leads/contracts'
import { createQuoteItem, createQuoteItems, type BulkLine } from '@/app/quotes/items-actions'
import { orThrow } from '@/lib/company/template-rules'   // (S44Z) the editors' answers, a refusal thrown on
import { newShareToken } from '@/lib/projects/invoices-token'
import { syncPreparedSnapshot } from '@/lib/quotes/prepared-server'
import { closeQuoteFollowUps, settlesFollowUp } from '@/lib/quotes/follow-up'   // (the Dashboard redesigned, P-14)
import { deskRefusal, offDesk } from '@/lib/quotes/desk'   // (S45C) the editors' role rule (S44Z)
import { quoteReachRefusal } from '@/lib/quotes/edit-guard'
import { leadReachRefusal } from '@/lib/leads/write-reach'   // (Cut 9 2026-11-07 — G1)
import type { Refusal } from '@/lib/company/template-rules'
import { figureWords } from '@/lib/quotes/grade-figures'   // (UAT round 2026-11-01, wave C — item 1) both grades until the pick
import { money2 } from '@/lib/quotes/math'
import { wordsFor } from '@/lib/menu/model'
import { mayChangeProject, projectRule } from '@/lib/projects/policy'
import { insertVariationFromQuote } from '@/lib/projects/draft-variation'

/* Lead Details › Quotes (910-36240). Every action revalidates the lead's pages; the client calls router.refresh() as well. */

/** (REG-286) One shared eviction for every detail tab — the hand-listed paths here never named Activity, which prints every quote milestone. */
const touch = (leadId: string) => revalidateLead(leadId)
/* (REG-286 · REG-667 · pending modules S43A) Every write stamp is the signed-in member — this browser's (`sessionMemberId()`), read before a
   transaction opens and passed in as a value. */

/**
 * Next quote number: "OM-" + (highest existing + 1); the seed starts at OM-10001 (910:36324). (REG-561) A studio with its own
 * pattern (Settings › Quotes) gets prefix · initials · year-month · a running number instead — the sequence is the setting's
 * `next`, never below the highest number already given under that prefix; the numbers already on quotes stay as they are.
 */
async function nextNumber(creator?: { name: string } | null, at = new Date(), propertyType: string | null = null): Promise<string> {
  const n = await fetchNumbering()
  const all = (await db.select({ number: quotes.number }).from(quotes)).map((q) => q.number)   // (REG-645) Settings' example reads the same rule
  if (isDefaultNumbering(n)) return defaultNextNumber(all)
  // (REG-586) Commercial work — an office or a shop, by the lead's property type — runs on the second sequence when the studio keeps one.
  const commercial = n.commercial.on && propertyFamily(propertyType, (await fetchPropertyTypes()).types) === 'COMM'   // (UAT round 2026-11-02, row 655) by the type's kind, the studio's word
  /* (UAT round 2026-11-01, row 522) the pattern's own shape — its separator, YYMM, a running number against the date or starting again each
     month (the month it counts in kept with it) — and every number's revision mark set aside */
  const seq = sequenceAfter(all, n, { date: at, commercial })
  const month = n.monthly ? monthStamp(at) : null
  const value = JSON.stringify(commercial ? { ...n, commercial: { ...n.commercial, next: seq + 1, nextMonth: month } } : { ...n, next: seq + 1, nextMonth: month })
  await db.insert(settings).values({ key: NUMBERING_KEY, value, updatedAt: at }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: at } })
  return formatQuoteNumber(n, seq, { initials: creator ? initialsOf(creator.name) : undefined, date: at, commercial })
}

/**
 * Create Quote modal › a template tile or Blank Quote (REG-405 / REG-412): a Private Draft titled after the lead
 * (910:36324 shows the lead's name as the row title), total S$0, remembering the design template it started from —
 * and stamping that template's "used n ago". A template id that is not the studio's is refused.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export async function createQuote(leadId: string, templateId: string | null = null, opts: { id?: string } = {}): Promise<string | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  { const out = await leadReachRefusal(leadId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  if (templateId) { const lock = await requirePlan('template_editor'); if (lock) throw new Error(lock.error) }   // (pending modules S19) picking a template is Pro
  const [lead] = await db.select({ name: leads.name, propertyType: leads.propertyType, propertyAddress: leads.propertyAddress, estimatedStartDate: leads.estimatedStartDate, icNumber: leads.icNumber, customerId: leads.customerId, client2Name: leads.client2Name, client2Nric: leads.client2Nric }).from(leads).where(eq(leads.id, leadId))
  if (!lead) throw new Error('lead not found')
  // (REG-489) The template's Defaults tab decides what the quote starts with; the quote pins the template's current version.
  let template: { id: string; version: number; defaults: TemplateDefaults; view: 'none' | 'category' | 'room' | 'section' } | null = null
  if (templateId) {
    const [t] = await db.select({ id: quoteTemplates.id, version: quoteTemplates.version, defaultsJson: quoteTemplates.defaultsJson, designJson: quoteTemplates.designJson, status: quoteTemplates.status, deletedAt: quoteTemplates.deletedAt }).from(quoteTemplates).where(eq(quoteTemplates.id, templateId))
    if (!t || t.deletedAt) throw new Error('template not found')
    if (t.status !== 'published') throw new Error('template not published')   // (REG-538) a draft reached by URL cannot start a quote
    template = { id: t.id, version: t.version, defaults: parseDefaults(t.defaultsJson), view: viewForTemplate(parseDesign(t.designJson, presetByKey('letter').design())) }
  }
  /* (REG-580) A Blank Quote prints through the studio's default template, so it starts with that template's settings too — the same
     split, validity, GST, signature, texts and working columns a quote from it would get, with an empty table (no starter sections). */
  let blank: TemplateDefaults | null = null
  /* (S44Q — row 312, triage §12.10 · M11) …and it is pinned to that template's version as a quote from a tile is: it printed through the
     default's LATEST design for ever — a template edited after the quote went out changed the client's paper, and a new default changed it
     again. Nothing about its look changes on the day it is made. */
  let pin: { id: string; version: number } | null = null
  if (!templateId) {
    const [def] = await db.select({ id: quoteTemplates.id, version: quoteTemplates.version, defaultsJson: quoteTemplates.defaultsJson }).from(quoteTemplates).where(and(eq(quoteTemplates.isDefault, true), eq(quoteTemplates.status, 'published'), isNull(quoteTemplates.deletedAt)))
    if (def) { blank = { ...parseDefaults(def.defaultsJson), starterGroups: [] }; pin = { id: def.id, version: def.version } }
  }
  const defaults = template?.defaults ?? blank
  // (REG-403) The editor's General Info opens filled from the records that exist: the lead's property type and address,
  // and the signed-in member as "Prepared by". The section order / state stays null = the default (lib/quotes/sections.ts).
  const [me] = await db.select({ id: members.id, name: members.name }).from(members).where(eq(members.id, await sessionMemberId()))
  /* (REG-704, AI credits B-12) a quote read from a file is created under the id its read was charged to (`quote:<id>`), so Usage ties
     the 5 AI credits to this quote and its lead; an id already taken falls back to a fresh one */
  const asked = opts.id && UUID.test(opts.id) ? opts.id : null
  const taken = asked ? (await db.select({ id: quotes.id }).from(quotes).where(eq(quotes.id, asked))).length > 0 : true
  const id = asked && !taken ? asked : randomUUID(); const now = new Date()
  const studio = await fetchStudio()
  const tokens = quoteTokenValues({ client: lead.name, studio: studio.name, studioPhone: studio.phone, member: me?.name ?? '' })   // (S44Q, row 311) the studio's tokens land as live fields
  const textOf = async (textId: string | null) => { if (!textId) return null; const [t] = await db.select().from(quoteTextTemplates).where(and(eq(quoteTextTemplates.id, textId), isNull(quoteTextTemplates.deletedAt))); return t ? resolveTokens(t.body, tokens) : null }   // (REG-581) a deleted text never seeds
  const [termsHtml, notesHtml] = await Promise.all([textOf(defaults?.termsTemplateId ?? null), textOf(defaults?.notesTemplateId ?? null)])
  // Project Ref # and Quote Valid Until are records from the start (REG-403 / lib/quotes/refs.ts): the property's family, the
  // day and its sequence; 30 days of validity. The description clamps to two lines by default (1260:31372).
  /* (Vicky's fixes 2026-11-26 — "fix these", one clock; B's Needs Vicky 4) the day's sequence counts from the moment the studio's day began in
     Singapore — a UTC or Indian host numbers on Singapore's date, as the ref prints it (lib/quotes/refs.ts) */
  const dayStart = new Date(studioDayBegan(now.getTime()))
  const [today] = await db.select({ n: sql<number>`count(*)` }).from(quotes).where(sql`${quotes.createdAt} >= ${Math.floor(dayStart.getTime() / 1000)}`)
  const offer = await offerFromDefaults(defaults)   // (UAT round 2026-11-01, wave C — item 1)
  await db.insert(quotes).values({
    id, leadId, number: await nextNumber(me ?? null, now, lead.propertyType), title: lead.name, amountMinor: 0, visibility: 'Private', status: 'Draft', createdAt: now, updatedAt: now,
    confirmToken: newShareToken(),   // (pending modules S04) the confirmation link's own key — never the quote's id
    preparedBy: me?.id ?? null, createdBy: me?.id ?? null, propertyType: lead.propertyType, siteAddress: lead.propertyAddress ?? null, nric: lead.icNumber ?? null, customerId: lead.customerId ?? null /* (REG-607) the lead's IC and reference start every quote */,
    client2Name: lead.client2Name ?? null, client2Nric: lead.client2Nric ?? null,   // (pending modules S05 — testers' L-4) the lead's second client starts every quote as its own (REG-588)
    templateId: templateId ?? pin?.id ?? null, templateVersion: template?.version ?? pin?.version ?? null,   // (S44Q, row 312) a Blank Quote is pinned too
    validUntil: defaults ? new Date(now.getTime() + defaults.validityDays * 86_400_000) : validUntil(now), projectRef: projectRef(lead.propertyType, now, (today?.n ?? 0) + 1, (await fetchPropertyTypes()).types), itemsDensity: DEFAULT_DENSITY,
    gstEnabled: studio.gstRegistered && (defaults?.gstEnabled ?? true), clientSignatureRequired: defaults?.signatureRequired ?? true, termsHtml, notesHtml,   // (REG-645) a studio not registered for GST starts quotes without it
    itemsColumns: columnsJson(defaults?.columns ?? null, defaults?.tints),   // (REG-538) the template's working columns · (item 6a) and its tints
    // (REG-497) With starter sections the groups ARE the structure (View by would bucket each group under itself); without them the table groups the way the template prints.
    itemsView: cleanGroups(defaults?.starterGroups ?? []).length ? 'none' : template?.view ?? 'none',
    /* (UAT round 2026-11-01, wave C — item 1) a template that offers two grades (its Quote settings) starts the quote offering them — the studio's
       names and graded trades as they are now (a Blank Quote takes them the same way, through the default template); its lines in a graded
       trade take their second price as they come in (the Items actions' sync) */
    gradesJson: offer,
  })
  // (REG-497) The template's starter sections open as empty groups, carrying the trade or room the template groups by — so the document files their lines under them.
  const groups = cleanGroups(defaults?.starterGroups ?? [])
  if (groups.length) {
    await db.insert(quoteItems).values(groups.map((name, position) => ({
      id: randomUUID(), quoteId: id, parentId: null, kind: 'group', position, name, status: 'Pending', qty: 1, costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: 9,
      category: template?.view === 'category' ? name : null, room: template?.view === 'room' ? name : null, section: template?.view === 'section' ? name : null,
      visibility: 'visible', collapsed: false, createdAt: now, updatedAt: now,
      source: 'template', sourceRef: templateId ?? pin?.id ?? null,   // (RBI2 — Yash's INV-119) a template's starter section says so in its ⋮
    })))
  }
  if (templateId) await db.update(quoteTemplates).set({ lastUsedAt: now }).where(eq(quoteTemplates.id, templateId))
  // (REG-418) Every quote starts on the studio's default split — the toolbar reads "Default: 10/30/30/30" from the first
  // open — with the deposit on approval and the rest estimated from the lead's start date and the property's renovation length.
  /* (UAT round 2026-11-01, row 414) …unless a payment template's rule wants another for its total: an empty quote is S$0, under every line */
  const splits = await fetchPaymentSplits()
  const rows = presetRows(startingSplit(splits, defaults?.paymentPreset ?? 'default')?.id ?? defaults?.paymentPreset ?? 'default', scheduleAnchors({ estimatedStart: lead.estimatedStartDate, quoteCreated: now, propertyType: lead.propertyType }), splits)   // (REG-538) the Payments library
  await db.insert(quotePayments).values(rows.map((r, position) => ({ id: randomUUID(), quoteId: id, position, name: r.name, description: r.description, pct: r.pct, dueKind: r.dueKind, dueAt: r.dueAt,
    fixedMinor: position === 0 ? r.fixedMinor ?? null : null, fixedLabel: position === 0 && r.fixedMinor ? r.fixedLabel ?? null : null,   // (pending calls 2026-11-03, card p1-c7) a split's fixed fee first starts the quote
    createdAt: now, updatedAt: now })))
  touch(leadId); return id
}

/** (REG-538) A template's working columns as the Items table stores them (null = the table's own default). */
/** (UAT round 2026-11-01 — item 6a, row 502) …and the columns it tints with the kit's Light or Band. */
const columnsJson = (cols: ColumnKey[] | null, tints?: ColumnTints | null): string | null => {
  const t = tints && Object.keys(tints).length ? parseTints(tints) : null
  if (!cols && !t) return null
  return JSON.stringify({ details: DEFAULT_COLUMNS.details, columns: cols ? COLUMN_KEYS.map((key) => ({ key, on: cols.includes(key) })) : DEFAULT_COLUMNS.columns, ...(t ? { tints: t } : {}) } satisfies ColumnSettings)
}

export type AppliedDefaults = {
  updatedAt: number; validUntil: number | null; gstEnabled: boolean; signatureRequired: boolean
  termsHtml: string | null; notesHtml: string | null; itemsColumns: string | null; itemsView: string
  payments: QuotePayment[]; items: QuoteItem[]
  /** (UAT round 2026-11-01, wave C — item 1) the quote's two-grades offer after it (the template's *Offer two grades* takes the studio's), and the
      second grade's total while the client chooses */
  gradesJson?: string | null; amount2Minor?: number | null; amountMinor?: number
}
/**
 * (REG-538) Change template on a Draft, then "Apply defaults": the template's Defaults tab lands on the quote the way a
 * new quote would start — the payment schedule, validity from today, GST, the signature switch, the Terms and Notes
 * templates (only where the template names one), the working columns, and the starter sections when the table is still
 * empty. The lines stay. Never silent: the editor asks first.
 */
export async function applyTemplateDefaults(quoteId: string, templateId: string): Promise<AppliedDefaults | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  { const lock = await requirePlan('template_editor'); if (lock) throw new Error(lock.error) }   // (pending modules S19) a template's defaults are Pro
  const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId))
  if (!q) throw new Error('quote not found')
  if (q.status !== 'Draft') throw new Error('only a draft takes a template’s defaults')
  const [t] = await db.select({ defaultsJson: quoteTemplates.defaultsJson, designJson: quoteTemplates.designJson, status: quoteTemplates.status, deletedAt: quoteTemplates.deletedAt }).from(quoteTemplates).where(eq(quoteTemplates.id, templateId))
  if (!t || t.deletedAt || t.status !== 'published') throw new Error('template not published')
  const defaults = parseDefaults(t.defaultsJson)
  const view = viewForTemplate(parseDesign(t.designJson, presetByKey('letter').design()))
  const [lead] = await db.select({ name: leads.name, propertyType: leads.propertyType, estimatedStartDate: leads.estimatedStartDate }).from(leads).where(eq(leads.id, q.leadId))
  if (!lead) throw new Error('lead not found')
  const [me] = await db.select({ id: members.id, name: members.name }).from(members).where(eq(members.id, await sessionMemberId()))
  const studio = await fetchStudio()
  const tokens = quoteTokenValues({ client: lead.name, studio: studio.name, studioPhone: studio.phone, member: me?.name ?? '' })   // (S44Q, row 311) the studio's tokens land as live fields
  const textOf = async (textId: string | null) => { if (!textId) return null; const [x] = await db.select().from(quoteTextTemplates).where(and(eq(quoteTextTemplates.id, textId), isNull(quoteTextTemplates.deletedAt))); return x ? resolveTokens(x.body, tokens) : null }   // (REG-581)
  const [termsHtml, notesHtml] = await Promise.all([textOf(defaults.termsTemplateId), textOf(defaults.notesTemplateId)])
  const now = new Date()
  /* (UAT round 2026-11-01, row 414) the split a new quote of this total would start on: a payment template's rule, else the template's own */
  const splits = await fetchPaymentSplits()
  const rows = presetRows(wantedSplit(splits, await quoteTotalsFor(quoteId), defaults.paymentPreset ?? 'default')?.id ?? defaults.paymentPreset ?? 'default', scheduleAnchors({ estimatedStart: lead.estimatedStartDate, quoteCreated: q.createdAt, propertyType: q.propertyType ?? lead.propertyType }), splits)
  /* (REG-589) With the schedule locked to Owners and Admins, a designer's Apply defaults leaves the milestones as they are. */
  const [rules, [meRole]] = await Promise.all([fetchQuoteRules(), db.select({ id: members.id, role: members.role }).from(members).where(eq(members.id, await sessionMemberId()))])
  const keepPayments = !changesPayments(meRole, rules.paymentLock)
  if (!keepPayments) {
    /* (S44O — UAT row 297, his UAT ask 2026-10-15) a quote that opens with a fixed design fee keeps it first, with its own word: the template's
       split (shares only, MI-021) shares what the fee leaves — Apply defaults rewrote the schedule as % rows and the fee was gone */
    const [first] = await db.select().from(quotePayments).where(eq(quotePayments.quoteId, quoteId)).orderBy(quotePayments.position).limit(1)
    const fee = first && isFixedRow(first, 0) ? first : null
    /* (pending calls 2026-11-03, card p1-c7) a split that opens with its own fee: the quote's own fee wins its place; else the split's fee starts it */
    const shares = fee && rows[0] && isFixedRow(rows[0], 0) ? rows.slice(1) : rows
    const next = fee ? [{ name: fee.name, description: fee.description, pct: 0, dueKind: fee.dueKind, dueAt: fee.dueAt, fixedMinor: fee.fixedMinor, fixedLabel: fee.fixedLabel }, ...shares] : rows
    await db.delete(quotePayments).where(eq(quotePayments.quoteId, quoteId))
    await db.insert(quotePayments).values(next.map((r, position) => ({ id: randomUUID(), quoteId, position, name: r.name, description: r.description, pct: r.pct, dueKind: r.dueKind, dueAt: r.dueAt,
      fixedMinor: position === 0 ? r.fixedMinor ?? null : null, fixedLabel: position === 0 && r.fixedMinor ? r.fixedLabel ?? null : null, createdAt: now, updatedAt: now })))
  }
  const [had] = await db.select({ n: sql<number>`count(*)` }).from(quoteItems).where(eq(quoteItems.quoteId, quoteId))
  const groups = cleanGroups(defaults.starterGroups)
  const seedGroups = (had?.n ?? 0) === 0 && groups.length > 0
  if (seedGroups) {
    await db.insert(quoteItems).values(groups.map((name, position) => ({
      id: randomUUID(), quoteId, parentId: null, kind: 'group', position, name, status: 'Pending', qty: 1, costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: 9,
      category: view === 'category' ? name : null, room: view === 'room' ? name : null, section: view === 'section' ? name : null,
      visibility: 'visible', collapsed: false, createdAt: now, updatedAt: now,
      source: 'template', sourceRef: templateId,   // (RBI2 — Yash's INV-119)
    })))
  }
  /* (S43D, F2-04 — 1.0's quotes/port Phase 9 §B.7) a template's GST default never turns GST on under an issuing entity that is not
     GST-registered (REG-593: the picked entity's own registration, else the studio's) — the rule a new quote already keeps (REG-645) */
  const registered = q.issuingEntity ? ((await (await import('@/lib/templates/queries')).fetchBrand()).details.entities.find((e) => e.name === q.issuingEntity)?.gstRegistered ?? true) : studio.gstRegistered
  const patch = {
    validUntil: new Date(now.getTime() + defaults.validityDays * 86_400_000), gstEnabled: registered && defaults.gstEnabled, clientSignatureRequired: defaults.signatureRequired,
    termsHtml: termsHtml ?? q.termsHtml, notesHtml: notesHtml ?? q.notesHtml, itemsColumns: columnsJson(defaults.columns, defaults.tints) ?? q.itemsColumns,
    itemsView: seedGroups ? 'none' : q.itemsView, updatedAt: now,
  }
  await db.update(quotes).set(patch).where(eq(quotes.id, quoteId))
  /* (UAT round 2026-11-01, wave C — item 1) the template offers two grades: the quote takes the studio's offer (its graded lines get their second
     price — the Items actions' own switch, refused on a variation order or once the client chose); a quote with no graded line yet keeps the
     offer for when one comes in, as a new quote does. Apply defaults never takes two grades away — the Items card's switch does, with its Undo. */
  if (defaults.twoGrades && !q.gradesJson && q.kind !== 'variation') {
    const { setQuoteGrades } = await import('@/app/quotes/items-actions')
    const { GRADES_NONE_RULE } = await import('@/lib/quotes/grades')
    const r = await setQuoteGrades(quoteId, { on: true })
    if ('error' in r && r.error === GRADES_NONE_RULE) { const offer = await offerFromDefaults(defaults); if (offer) await db.update(quotes).set({ gradesJson: offer }).where(eq(quotes.id, quoteId)) }
  }
  const [after] = await db.select({ gradesJson: quotes.gradesJson, amountMinor: quotes.amountMinor, amount2Minor: quotes.amount2Minor }).from(quotes).where(eq(quotes.id, quoteId))
  const [payments, items] = await Promise.all([
    db.select().from(quotePayments).where(eq(quotePayments.quoteId, quoteId)).orderBy(quotePayments.position),
    db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(quoteItems.position, quoteItems.createdAt),
  ])
  touch(q.leadId); revalidatePath(`/quotes/${quoteId}`); revalidatePath(`/quotes/${quoteId}/preview`)
  /* (pending modules S41b-1) the lines go back to the editor as this member may see them */
  const { linesFor, sightOf } = await import('@/lib/quotes/cost-sight')
  const { fetchViewer } = await import('@/lib/leads/visibility')
  return { updatedAt: now.getTime(), validUntil: patch.validUntil.getTime(), gstEnabled: patch.gstEnabled, signatureRequired: patch.clientSignatureRequired, termsHtml: patch.termsHtml, notesHtml: patch.notesHtml, itemsColumns: patch.itemsColumns, itemsView: patch.itemsView, payments, items: linesFor(items, sightOf(await fetchViewer())),
    gradesJson: after?.gradesJson ?? null, amount2Minor: after?.amount2Minor ?? null, ...(after ? { amountMinor: after.amountMinor } : {}) }   // (wave C — item 1)
}

/**
 * (UAT round 2026-11-01, wave C — item 1) What a template's *Offer two grades* gives a quote: the studio's names and graded trades as they are now
 * (Settings › Quotes & pricing › Two grades) — none while the studio's rule is off or not whole, or the template doesn't offer them.
 */
async function offerFromDefaults(defaults: TemplateDefaults | null): Promise<string | null> {
  if (!defaults?.twoGrades) return null
  const [{ fetchTwoGrades }, g] = await Promise.all([import('@/lib/quotes/grades-server'), import('@/lib/quotes/grades')])
  const rule = await fetchTwoGrades()
  return rule.on && !g.twoGradesProblem(rule) ? g.gradesJson(g.quoteGradesOf(rule)) : null
}

/** (REG-538) ⋯ › Duplicate and Edit: a Draft copy of the quote — lines, schedule, files, settings, template — with its own number, titled "(copy)". */
export async function duplicateQuote(quoteId: string): Promise<string | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId))
  if (!q) throw new Error('quote not found')
  const [me] = await db.select({ id: members.id, name: members.name }).from(members).where(eq(members.id, await sessionMemberId()))
  const id = randomUUID(); const now = new Date()
  await db.insert(quotes).values({
    ...q, id, number: await nextNumber(me ?? null, now, q.propertyType), title: `${q.title} (copy)`, status: 'Draft', createdAt: now, updatedAt: now, createdBy: me?.id ?? q.createdBy, revisedAt: null, discountsJson: q.discountsJson,
    sentAt: null, approvedAt: null, dueAt: null, archivedAt: null, deletedAt: null, validUntil: q.validUntil && q.validUntil > now ? q.validUntil : validUntil(now),
    /* (parity §8.2 · E-10, REG-624) A copy is a new quote: version 1, no client confirmation, no approval on its record. */
    version: 1, confirmedAt: null, confirmedBy: null, signedAt: null, approvedBy: null, submittedAt: null, submittedBy: null, reviewNote: null, reviewedBy: null, reviewedAt: null, clientSentAt: null,
    approverId: null, submitNote: null,   // (UAT round 2026-11-01, item 7) nobody was asked to approve the copy
    /* (pending modules S04) its own links and none of the original's client record: a new confirmation token, no view-only link (the copied
       token broke the unique index — S02's link made every Duplicate fail), never opened, no kept preparer, not signed, nothing asked or declined */
    confirmToken: newShareToken(), viewToken: null, viewTokenAt: null, viewTokenBy: null, clientViewedAt: null, clientLastViewedAt: null, clientViewCount: 0,
    preparedJson: null, gstRule: null /* (S44O — C3) a new quote follows today's GST rule */, draftBrief: null, signedAmountMinor: null, changeAskedAt: null, changeAskedNote: null, declinedAt: null, declinedNote: null, declinedBy: null, confirmedVia: null, confirmedMarkedBy: null,
    /* (UAT round 2026-11-01, wave C — item 1) the copy offers the same two grades, its client not yet choosing — its amounts are set below */
    gradePick: null, gradePickedAt: null, gradePickedBy: null, gradeMarkedBy: null,
  })
  const [items, payments, files] = await Promise.all([
    db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(quoteItems.position, quoteItems.createdAt),
    db.select().from(quotePayments).where(eq(quotePayments.quoteId, quoteId)).orderBy(quotePayments.position),
    db.select().from(quoteFiles).where(eq(quoteFiles.quoteId, quoteId)),
  ])
  const ids = new Map(items.map((i) => [i.id, randomUUID()]))
  if (items.length) await db.insert(quoteItems).values(items.map((i) => ({ ...i, id: ids.get(i.id)!, quoteId: id, parentId: i.parentId ? ids.get(i.parentId) ?? null : null, clientChoice: null, createdAt: now, updatedAt: now })))
  if (payments.length) await db.insert(quotePayments).values(payments.map((p) => ({ ...p, id: randomUUID(), quoteId: id, createdAt: now, updatedAt: now })))
  if (files.length) await db.insert(quoteFiles).values(files.map((f) => ({ ...f, quoteId: id, createdAt: now })))
  /* (wave C — item 1) an original whose client chose a grade carried the chosen grade's amount: the copy counts the first again, both shown */
  if (q.gradesJson) { const { quoteAmounts } = await import('@/lib/quotes/grades-server'); await db.update(quotes).set(quoteAmounts({ ...q, gradePick: null }, items)).where(eq(quotes.id, id)) }
  touch(q.leadId); revalidatePath('/quotes')
  return id
}

/**
 * (Round 19, ASK-E — REG-8070, Dyel's ask) ⋮ › Variation order, on a Signed or Confirmed quote: a Draft variation order that changes what the
 * client signed, with no project needed (VO-n, counted per lead). The gate is Money's New ▾ › Variation order's own: the workspace's role rule,
 * the lead in reach, and the row "Start a variation order" (the Accounting role cannot). On a lead that already has a project the order is that
 * project's. Answers the new order's id and number.
 */
export async function createVariationFromQuote(quoteId: string): Promise<{ id: string; number: string } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }
  { const out = await quoteReachRefusal(quoteId); if (out) return out }
  const [q] = await db.select({ leadId: quotes.leadId, kind: quotes.kind }).from(quotes).where(and(eq(quotes.id, typeof quoteId === 'string' ? quoteId : ''), isNull(quotes.deletedAt))).limit(1)
  if (!q || q.kind !== 'quote') return { error: 'This quote is not there any more' }
  const viewer = await fetchViewer()
  const team = (await db.select({ memberId: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, q.leadId))).map((r) => r.memberId)
  if (!mayChangeProject(viewer, team, 'project-vo')) return { error: projectRule(viewer, 'project-vo') }
  const r = await insertVariationFromQuote(quoteId, { memberId: viewer.id })
  if (!('error' in r)) { touch(q.leadId); revalidatePath('/quotes') }
  return r
}

/**
 * (REG-627, quote editor parity Q-16) Upload a quote: a new quote on the lead from the template the window chose (or blank), its lines as the
 * upload read them — each group into the template's starter section of that name when there is one, else a new section at the end; lines
 * with no group at the top level. Every line goes through the paste path's own bounds (`createQuoteItems`). Returns the new quote's id.
 * (pending modules S12 — card held:price-book, "cost filled after an upload") then the lines whose whole price sits in their cost take their
 * **sure** My Items match — the item's cost, the client's price kept (1.0 filled its high tier after a parse); `matched` says how many.
 */
export async function createQuoteFromUpload(leadId: string, templateId: string | null, groups: { name: string | null; lines: BulkLine[] }[], quoteId?: string): Promise<{ id: string; matched: number } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  if (templateId) { const lock = await requirePlan('template_editor'); if (lock) throw new Error(lock.error) }   // (pending modules S19)
  const id = await orThrow(createQuote(leadId, templateId, { id: quoteId }))
  const tops = (await db.select().from(quoteItems).where(and(eq(quoteItems.quoteId, id), isNull(quoteItems.parentId)))).filter((i) => i.kind === 'group')
  for (const g of groups.slice(0, 60)) {
    const lines = g.lines.slice(0, 500)
    if (!lines.length) continue
    const name = (g.name ?? '').trim().slice(0, 200)
    /* (RBI2 — Yash's INV-119) every line — and a section the read made — says it was read from the studio's uploaded quote */
    if (!name) { await orThrow(createQuoteItems(id, lines, {}, { source: 'upload' })); continue }
    const host = tops.find((t) => t.name.trim().toLowerCase() === name.toLowerCase()) ?? await orThrow(createQuoteItem(id, { kind: 'group', name, source: 'upload' }))
    await orThrow(createQuoteItems(id, lines, { parentId: host.id }, { source: 'upload' }))
  }
  const { fillUploadFromBook } = await import('@/lib/quotes/book-fill')
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const matched = await fillUploadFromBook(id, await fetchViewer())
  /* (UAT round 2026-11-01, row 414) its lines came at once: a payment template's rule for its total takes over the schedule it started on */
  const moved = await fitScheduleToRule(id, await sessionMemberId())
  if (matched || moved) { const [q] = await db.select({ leadId: quotes.leadId }).from(quotes).where(eq(quotes.id, id)); if (q) touch(q.leadId); revalidatePath(`/quotes/${id}`) }
  return { id, matched }
}

/** Template tile kebab › Set as default (REG-412): one default at a time, studio-wide. (audit 2026-09-26, E7) The Create Quote modal's tile
    goes through Company › Templates' own action, so REG-646's rule holds here too: only an Owner or an Admin sets the studio's default. */
export async function setDefaultTemplate(templateId: string) {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  const { setDefaultTemplate: set } = await import('@/app/company/templates-actions')
  return set(templateId)
}

async function leadOf(quoteId: string): Promise<string | null> {
  const [q] = await db.select({ leadId: quotes.leadId }).from(quotes).where(eq(quotes.id, quoteId))
  return q?.leadId ?? null
}

/**
 * Status cell menu (910:36673). First move out of Draft stamps Sent; only Approved stamps the approval date.
 * Signed stamped it too, which dated an approval that never happened — Draft › Signed is one click, and a studio
 * with Quote approval off (quoteStatuses()) has no Approved step at all. Approval Date stays "-" until then (REG-176).
 */
export async function setQuoteStatus(quoteId: string, status: QuoteStatus): Promise<void | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  // (REG-286) A server action is a public endpoint: `status` is written straight into the column the row menu, the
  // filters and the Overview widget's track all read back, so it must be one of the five (isQuoteStatus, 910:36673).
  if (!isQuoteStatus(status)) throw new Error(`Unknown quote status: ${String(status)}`)
  const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId))
  if (!q) return
  const [meRow] = await db.select({ id: members.id, role: members.role }).from(members).where(eq(members.id, await sessionMemberId()))
  /* (REG-590) With approval required, Approved is an approver's word: an Owner, an Admin or the studio's backup approver. */
  if (status === 'Approved' && (await fetchQuoteApproval()) === 'required') { if (!(await isApprover(meRow?.id, meRow?.role)) && !(q.status === 'Sent for Approval' && !!q.approverId && q.approverId === meRow?.id)) throw new Error('only an approver marks a quote Approved') }   // (UAT round 2026-11-01, item 7) or the member it was sent to
  /* (UX audit Q3) Nothing reaches the client's statuses before an approver's OK (lib/quotes/policy.ts `statusBlock`). */
  const approval = await fetchQuoteApproval(), approver = await isApprover(meRow?.id, meRow?.role)
  const blocked = statusBlock({ target: status, current: q.status, approval, approver })
  if (blocked) throw new Error(blocked)
  { const back = revertBlock({ target: status, current: q.status, variation: q.kind === 'variation' }); if (back) throw new Error(back) }   // (the sales demo 2026-11-30, Q4) what the client agreed never goes back to Draft — revise
  /* (UAT round 2026-11-01, wave C — item 1) a quote offering two grades is confirmed or signed only once a grade is chosen — `markQuoteStatus` records
     the pick first (the studio's hand-recorded yes); a direct call without one is refused with the rule */
  if ((status === 'Confirmed' || status === 'Signed') && q.kind !== 'variation' && (await import('@/lib/quotes/grades')).awaitsPick(q)) throw new Error((await import('@/lib/quotes/grades')).PICK_RULE)
  const now = new Date()
  const patch: Partial<typeof quotes.$inferInsert> = { status, updatedAt: now }
  /* (S44Q — row 334) an approver marking their Draft (or one waiting) as with the client approves it, stamped as their Send stamps it (REG-624) */
  if (approval === 'required' && approver && (q.status === 'Draft' || q.status === 'Sent for Approval') && isClientStatus(status) && !q.approvedAt) { patch.approvedAt = now; patch.approvedBy = meRow?.id ?? null }
  if ((status === 'Sent for Approval' || status === 'Sent to Client') && !q.sentAt) patch.sentAt = now
  if (status === 'Approved' && !q.approvedAt) { patch.approvedAt = now; patch.approvedBy = meRow?.id ?? null }   // (REG-624) on the record as who approved
  if (status === 'Sent for Approval' && q.status !== 'Sent for Approval') { patch.submittedAt = now; patch.submittedBy = meRow?.id ?? null }
  if (status === 'Sent to Client' && !q.clientSentAt) patch.clientSentAt = now
  if (status === 'Sent to Client') patch.linkSentAt = now   // (UAT round 2026-11-01, rows 514 · 515) marked sent another way: its link is the client's again
  if (status === 'Sent to Client' || status === 'Confirmed' || status === 'Signed') patch.visibility = 'Shared'   // (REG-625) the client has it
  if (status === 'Signed' && !q.signedAt) patch.signedAt = now   // (REG-626) signed by hand — the date the lists and the Won step read
  if (status === 'Signed' && q.status !== 'Signed') patch.signedAmountMinor = q.amountMinor   // (pending modules S03 — 1.0 froze it at signing) the contract's value
  if (status === 'Confirmed' && !q.confirmedAt) { patch.confirmedAt = now; if (!q.sentAt) patch.sentAt = now; patch.confirmedVia = 'marked'; patch.confirmedMarkedBy = meRow?.id ?? null }   // (REG-587) marked by hand — the client said so on the phone · (S44F — NB-04) on the record as marked, and by whom (a variation order's rule)
  await db.update(quotes).set(patch).where(eq(quotes.id, quoteId))
  await syncPreparedSnapshot(quoteId)   // (pending modules S04) with the client now: the paper keeps its preparer
  if (settlesFollowUp(status) && status !== q.status) await closeQuoteFollowUps(quoteId)   // (the Dashboard redesigned, P-14) the client has decided: nothing left to chase
  touch(q.leadId)
}

/** Due cell (calendar_add_on 24 → the Material picker, REG-119). */
/**
 * (REG-470, user feedback 2026-09-16: "If I add a due date to a quote, shouldn't that create a task for me automatically?")
 * The due date IS a follow-up: setting it raises one open task on the lead — "Follow up on quote OM-10001", due that day,
 * assigned to whoever prepared the quote — moving it keeps the task's date in step, and clearing it removes the task while it
 * is still open (a completed one stays as history). The task remembers its quote (`quote_id`), so there is never a second.
 */
export async function setQuoteDue(quoteId: string, dueAt: Date | null): Promise<void | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const [q] = await db.select({ leadId: quotes.leadId, number: quotes.number, title: quotes.title, preparedBy: quotes.preparedBy }).from(quotes).where(eq(quotes.id, quoteId))
  if (!q) return
  await db.update(quotes).set({ dueAt, updatedAt: new Date() }).where(eq(quotes.id, quoteId))
  const [task] = await db.select({ id: leadTasks.id }).from(leadTasks).where(and(eq(leadTasks.quoteId, quoteId), eq(leadTasks.done, false)))
  if (dueAt) {
    if (task) {
      await db.update(leadTasks).set({ dueAt, updatedAt: new Date() }).where(eq(leadTasks.id, task.id))
    } else {
      const id = randomUUID(); const now = new Date()
      const me = await sessionMemberId()
      const owner = q.preparedBy ?? me
      await db.transaction(async (tx) => {
        await tx.insert(leadTasks).values({
          id, leadId: q.leadId, quoteId, title: `Follow up on quote ${q.number}`, kind: 'Follow-up',   /* (REG-608) a follow-up is a task of its own kind */
          description: `${q.title} is due on ${displayDate(dueAt)} — chase the client for a decision before then.`,
          dueAt, done: false, createdAt: now, creatorId: me, seenAt: null, updatedAt: null,
        })
        await tx.insert(taskAssignees).values({ taskId: id, memberId: owner })
      })
      const [l] = await db.select({ name: leads.name }).from(leads).where(eq(leads.id, q.leadId))
      await notify('task_assigned', [owner], { title: `New ${wordsFor('todo').one}: Follow up on quote ${q.number}`, body: l ? `On ${l.name}` : null, href: `/leads/${q.leadId}/tasks?open=${id}`, leadId: q.leadId, quoteId })   /* (REG-608) */
    }
  } else if (task) {
    await db.delete(leadTasks).where(eq(leadTasks.id, task.id))
  }
  touch(q.leadId); revalidatePath('/tasks'); revalidatePath('/', 'layout')
}

/** Row kebab › Archive (910:36723) — soft; `restore` is the snackbar's Undo. */
export async function archiveQuote(quoteId: string, restore = false): Promise<void | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  { const out = await quoteReachRefusal(quoteId); if (out) return out }   // (Cut 9 2026-11-07 — G1) Who sees leads: a member reading this only to answer it changes nothing else
  const leadId = await leadOf(quoteId); if (!leadId) return
  await db.update(quotes).set({ archivedAt: restore ? null : new Date() }).where(eq(quotes.id, quoteId))
  touch(leadId); revalidatePath('/quotes')   // (sweep S1) Tools › Quotes lists it too — the row stayed there after Archive
}

/**
 * (sweep S1 · U-07) Archived Quotes — archiving took a quote off every list with nothing to bring it back once the snackbar's Undo had
 * gone. The archived quotes on a lead (or, with null, on every lead the member sees), newest first; Unarchive puts them back. Archive
 * asks no role, so neither does Unarchive; Who sees leads decides which rows show.
 */
export type ArchivedQuoteRow = { id: string; number: string; title: string; leadId: string; leadName: string; status: string; amountMinor: number; archivedAt: number; /** (wave C — item 1) "E1 S$68,176.23 · E0 S$70,863.08" while the client chooses */ amountWords?: string }
export async function listArchivedQuotes(leadId: string | null, kind: 'quote' | 'variation' = 'quote'): Promise<ArchivedQuoteRow[]> {
  if (await offDesk()) return []   // (S45C) the editors' role rule (S44Z): Marketing reads nothing here
  const seen = await visibleLeadIds(await fetchViewer())
  const rows = await db.select({ q: quotes, leadName: leads.name }).from(quotes).innerJoin(leads, eq(leads.id, quotes.leadId))
    .where(and(isNotNull(quotes.archivedAt), isNull(quotes.deletedAt), isNull(leads.deletedAt), eq(quotes.kind, kind), leadId ? eq(quotes.leadId, leadId) : undefined))   // (fix-G, G-11) a variation order is never in a quote list (REG-1000)
  return rows.filter((r) => !seen || seen.has(r.q.leadId)).map((r) => ({
    id: r.q.id, number: r.q.number, title: r.q.title, leadId: r.q.leadId, leadName: r.leadName, status: r.q.status, amountMinor: r.q.amountMinor,
    archivedAt: r.q.archivedAt!.getTime(), amountWords: figureWords(r.q, money2),   // (UAT round 2026-11-01, wave C — item 1)
  })).sort((a, b) => b.archivedAt - a.archivedAt)
}
export async function unarchiveQuotes(quoteIds: string[]): Promise<{ restored: number } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  const seen = await visibleLeadIds(await fetchViewer())
  const rows = quoteIds.length ? await db.select({ id: quotes.id, leadId: quotes.leadId }).from(quotes).where(and(inArray(quotes.id, quoteIds), isNotNull(quotes.archivedAt), isNull(quotes.deletedAt))) : []
  const back = rows.filter((q) => !seen || seen.has(q.leadId))
  if (back.length) await db.update(quotes).set({ archivedAt: null }).where(inArray(quotes.id, back.map((q) => q.id)))
  for (const leadId of new Set(back.map((q) => q.leadId))) touch(leadId)
  revalidatePath('/quotes')
  return { restored: back.length }
}

/** (REG-340) What the Move stage window's From System lists read: the lead's live quotes and contracts, dates as epoch ms. */
export type StageDocuments = {
  quotes: { id: string; number: string; title: string; amountMinor: number; status: string; approvedAt: number | null; signedAt: number | null }[]
  contracts: { id: string; title: string; status: string; signedAt: number | null; signedCopy: string | null }[]
}

/**
 * (REG-340) The Move stage window opens on the client from the listing and the Overview, neither of which loads the
 * lead's quotes; the window asks for them itself when it opens. Archived / deleted rows leave the lists, as on the tabs.
 * A quote has no signed stamp of its own: the Signed move stamps `updatedAt` (setQuoteStatus), so that is its signed date.
 */
export async function fetchStageDocuments(leadId: string): Promise<StageDocuments> {
  if (await offDesk()) return { quotes: [], contracts: [] }   // (S45C) the editors' role rule (S44Z): Marketing reads nothing here
  if (await leadReachRefusal(leadId)) return { quotes: [], contracts: [] }   // (Cut 9 2026-11-07, the landing) Who sees leads: the Move stage window's documents are the lead's own
  const [q, c] = await Promise.all([fetchLeadQuotes(leadId), fetchLeadContracts(leadId)])
  return {
    quotes: q.quotes.map((x) => ({
      id: x.id, number: x.number, title: x.title, amountMinor: x.amountMinor, status: x.status,
      approvedAt: x.approvedAt?.getTime() ?? null,
      signedAt: x.status === 'Signed' ? (x.signedAt ?? x.updatedAt ?? x.approvedAt ?? x.createdAt).getTime() : null,   // (REG-626) the day it was signed, when the record has it
    })),
    contracts: c.contracts.map((x) => ({ id: x.id, title: x.title, status: x.status, signedAt: x.signedAt?.getTime() ?? null, signedCopy: x.signedCopy })),
  }
}

/**
 * Row kebab › Delete / bulk Delete — soft, so Deleted Quotes (the toolbar's kebab) lists them. (REG-625, parity Q-28) Only an Owner, an
 * Admin or the member who created a quote deletes it: the others in the list are left and counted back.
 */
export async function deleteQuotes(quoteIds: string[]): Promise<{ deleted: number; refused: number; /** (Cut 8 — c9) confirmed or signed quotes kept — they are archived instead */ agreed: number; /** (parity map, MI-104) the rule that kept one */ error?: string } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  if (!quoteIds.length) return { deleted: 0, refused: 0, agreed: 0 }
  const viewer = await fetchViewer()
  const rows = await db.select({ id: quotes.id, leadId: quotes.leadId, createdBy: quotes.createdBy, kind: quotes.kind, status: quotes.status, projectId: quotes.projectId }).from(quotes).where(and(inArray(quotes.id, quoteIds), isNull(quotes.deletedAt)))
  /* (parity map, MI-104 — 1.0's rule) an approved variation order is part of the contract: it is never deleted (it dropped out of the contract
     with no re-size) — the rule answers for it; a Draft, one with the client or one they declined still deletes */
  const held = rows.filter((q) => q.kind === 'variation' && !!variationDeleteBlock(q.status))
  /* (Cut 8 2026-11-05 — c9; partly reverses REG-625 Q-28) a confirmed or signed quote holds the client's agreement: it is archived, never deleted */
  const agreed = rows.filter((q) => archivesInstead(q))
  const seen = await visibleLeadIds(viewer)   // (Cut 9 — G1) Who sees leads: a quote read only to answer it is never deleted from here
  const mine = rows.filter((q) => !held.includes(q) && !agreed.includes(q) && canDeleteQuote(viewer, q) && (!seen || seen.has(q.leadId)))
  if (mine.length) await db.update(quotes).set({ deletedAt: new Date() }).where(inArray(quotes.id, mine.map((q) => q.id)))
  for (const leadId of new Set(mine.map((q) => q.leadId))) touch(leadId)
  for (const projectId of new Set(mine.map((q) => q.projectId).filter((x): x is string => !!x))) revalidatePath(`/projects/${projectId}/money`)   // (parity map, MI-104) a VO deleted from Money
  revalidatePath('/quotes')
  return { deleted: mine.length, refused: rows.length - mine.length, agreed: agreed.length, ...(held.length ? { error: VO_DELETE_RULE } : !mine.length && agreed.length === rows.length && agreed[0] ? { error: agreedDeleteRule(agreed[0].status) } : {}) }
}

/** (Cut 8 2026-11-05 — c9) The bulk bar's Archive — Delete's place for confirmed and signed quotes: every ticked quote the member may open is
    archived (or, with `restore`, put back — its Undo). Archive asks no role (as the row's own Archive); Who sees leads decides which go. */
export async function archiveQuotes(quoteIds: string[], restore = false): Promise<{ archived: number } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }
  const ids = (Array.isArray(quoteIds) ? quoteIds : []).filter((x): x is string => typeof x === 'string').slice(0, 500)
  if (!ids.length) return { archived: 0 }
  const seen = await visibleLeadIds(await fetchViewer())
  const rows = (await db.select({ id: quotes.id, leadId: quotes.leadId }).from(quotes).where(and(inArray(quotes.id, ids), isNull(quotes.deletedAt), eq(quotes.kind, 'quote')))).filter((q) => !seen || seen.has(q.leadId))
  if (rows.length) await db.update(quotes).set({ archivedAt: restore ? null : new Date() }).where(inArray(quotes.id, rows.map((q) => q.id)))
  for (const leadId of new Set(rows.map((q) => q.leadId))) touch(leadId)
  revalidatePath('/quotes')
  return { archived: rows.length }
}

/* ── (REG-625, parity Q-27) Deleted Quotes: the list, Restore, Delete forever, Empty Trash ── */
export type DeletedQuoteRow = { id: string; number: string; title: string; leadId: string; leadName: string; status: string; amountMinor: number; deletedAt: number; mine: boolean; heldBy: string | null; /** (wave C — item 1) both grades' figures while the client chooses */ amountWords?: string }
/** The deleted quotes on a lead (or, with null, on every lead the member sees), newest deletion first. */
export async function listDeletedQuotes(leadId: string | null, kind: 'quote' | 'variation' = 'quote'): Promise<DeletedQuoteRow[]> {
  if (await offDesk()) return []   // (S45C) the editors' role rule (S44Z): Marketing reads nothing here
  const viewer = await fetchViewer()
  const seen = await visibleLeadIds(viewer)
  const rows = await db.select({ q: quotes, leadName: leads.name }).from(quotes).innerJoin(leads, eq(leads.id, quotes.leadId))
    .where(and(isNotNull(quotes.deletedAt), isNull(leads.deletedAt), eq(quotes.kind, kind), leadId ? eq(quotes.leadId, leadId) : undefined))   // (fix-G, G-11) Deleted Quotes lists quotes; a project's Money tab its variation orders
  const held = await contractHolds(rows.map((r) => r.q.id))
  return rows.filter((r) => !seen || seen.has(r.q.leadId)).map((r) => ({
    id: r.q.id, number: r.q.number, title: r.q.title, leadId: r.q.leadId, leadName: r.leadName, status: r.q.status, amountMinor: r.q.amountMinor,
    deletedAt: r.q.deletedAt!.getTime(), mine: canDeleteQuote(viewer, r.q), heldBy: held.get(r.q.id) ?? null, amountWords: figureWords(r.q, money2),   // (wave C — item 1)
  })).sort((a, b) => b.deletedAt - a.deletedAt)
}
/** A contract raised from a quote reads it (its chips, its totals): while one is live, the quote cannot go for good. */
async function contractHolds(quoteIds: string[]): Promise<Map<string, string>> {
  if (!quoteIds.length) return new Map()
  const rows = await db.select({ quoteId: contracts.fromQuoteId, title: contracts.title }).from(contracts).where(and(inArray(contracts.fromQuoteId, quoteIds), isNull(contracts.deletedAt)))
  return new Map(rows.filter((r) => r.quoteId).map((r) => [r.quoteId!, r.title]))
}
export async function restoreQuotes(quoteIds: string[]): Promise<{ restored: number; refused: number } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  const viewer = await fetchViewer()
  const rows = quoteIds.length ? await db.select({ id: quotes.id, leadId: quotes.leadId, createdBy: quotes.createdBy }).from(quotes).where(and(inArray(quotes.id, quoteIds), isNotNull(quotes.deletedAt))) : []
  const seen = await visibleLeadIds(viewer)   // (Cut 9 — G1)
  const mine = rows.filter((q) => canDeleteQuote(viewer, q) && (!seen || seen.has(q.leadId)))
  if (mine.length) await db.update(quotes).set({ deletedAt: null, updatedAt: new Date() }).where(inArray(quotes.id, mine.map((q) => q.id)))
  for (const leadId of new Set(mine.map((q) => q.leadId))) touch(leadId)
  revalidatePath('/quotes')
  return { restored: mine.length, refused: rows.length - mine.length }
}
/** Delete forever: the quote and everything that is only its own — lines, payments, file links, kept versions; a task it raised keeps
    its history without the link, a comparison keeps its reading, its notifications go. A quote a live contract reads stays. */
export async function deleteQuotesForever(quoteIds: string[]): Promise<{ deleted: number; refused: number } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  const viewer = await fetchViewer()
  const rows = quoteIds.length ? await db.select({ id: quotes.id, leadId: quotes.leadId, createdBy: quotes.createdBy }).from(quotes).where(and(inArray(quotes.id, quoteIds), isNotNull(quotes.deletedAt))) : []
  const held = await contractHolds(rows.map((q) => q.id))
  const seen = await visibleLeadIds(viewer)   // (Cut 9 — G1)
  const gone = rows.filter((q) => canDeleteQuote(viewer, q) && !held.has(q.id) && (!seen || seen.has(q.leadId)))
  const ids = gone.map((q) => q.id)
  if (ids.length) {
    await db.transaction(async (tx) => {
      await tx.delete(quoteItems).where(inArray(quoteItems.quoteId, ids))
      await tx.delete(quotePayments).where(inArray(quotePayments.quoteId, ids))
      await tx.delete(quoteFiles).where(inArray(quoteFiles.quoteId, ids))
      await tx.delete(quoteVersions).where(inArray(quoteVersions.quoteId, ids))
      await tx.delete(quoteItemComments).where(inArray(quoteItemComments.quoteId, ids))   // (REG-627) the lines' threads go with them
      await tx.update(leadTasks).set({ quoteId: null }).where(inArray(leadTasks.quoteId, ids))
      await tx.update(quoteComparisons).set({ quoteId: null }).where(inArray(quoteComparisons.quoteId, ids))
      await tx.delete(notifications).where(inArray(notifications.quoteId, ids))
      await tx.delete(quotes).where(inArray(quotes.id, ids))
    })
  }
  for (const leadId of new Set(gone.map((q) => q.leadId))) touch(leadId)
  revalidatePath('/quotes')
  return { deleted: gone.length, refused: rows.length - gone.length }
}
/** Empty Trash: every deleted quote on the lead (or every one the member sees) that they may delete and no contract holds. */
export async function emptyQuoteTrash(leadId: string | null, kind: 'quote' | 'variation' = 'quote'): Promise<{ deleted: number; refused: number } | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  const rows = await listDeletedQuotes(leadId, kind)
  return deleteQuotesForever(rows.map((r) => r.id))
}
