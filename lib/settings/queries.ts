import 'server-only'   // (REG-286) libSQL must never reach the browser bundle: every client import of this module is `import type`
import { cache } from 'react'
import { knobOf } from '@/lib/menu/model'   // (the sales demo 2026-11-30, W-01)
import { DEFAULT_PROPERTY_TYPES, parsePropertyTypes, type PropertyTypeEntry } from '@/lib/leads/property-types'   // (UAT round 2026-11-02, row 655)
import { planAllowsNow } from '@/lib/credits/plan-gate'
import { and, eq, isNotNull, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { DEFAULT_LEAD_SOURCES, parseLeadSources, type LeadSourceEntry, DEFAULT_LEAD_VISIBILITY, parseLeadVisibility, type LeadVisibility, DEFAULT_LEAD_CAPTURE, parseLeadCapture, type LeadCapture, DEFAULT_LEAD_REASONS, parseLeadReasons, type LeadReasons } from '@/lib/settings/types'
import { priceBookItems, quoteItems, settings } from '@/lib/db/schema'
import { DEFAULT_LEAD_STAGE_RULES, parseLeadStageRules, type LeadStageRules } from './types'
import { EMPTY_LEAD_STAGES, installLeadStages, parseLeadStages, type LeadStagesSetting } from '@/lib/leads/journey'   // (lead stages 2026-11-04)
import { COST_VISIBILITY_KEY, DEFAULT_COST_VISIBILITY, parseCostVisibility, type CostVisibility } from './cost-visibility'   // (pending modules S41b-1)
import { approves, DEFAULT_NUMBERING, DEFAULT_QUOTE_APPROVAL, DEFAULT_QUOTE_RULES, DEFAULT_STAGE_MOVEMENT, DEFAULT_STUDIO, DEFAULT_TEMPLATE_APPROVAL, parseNumbering, parseQuoteApproval, parseQuoteRules, parseStageMovement, parseStudio, parseTemplateApproval, parseTrades, parseTradeNotes, tradeKey, type Numbering, type QuoteApproval, type QuoteRules, type StageMovement, type Studio, type TemplateApproval } from './types'

export const STAGE_MOVEMENT_KEY = 'stage_movement'
/** (pending modules S05) What a stage asks for (Settings › Lead management › Lead stages). */
export const LEAD_STAGE_RULES_KEY = 'lead_stage_rules'
export async function fetchLeadStageRules(): Promise<LeadStageRules> {
  const [row] = await db.select().from(settings).where(eq(settings.key, LEAD_STAGE_RULES_KEY)).limit(1)
  if (!row) return DEFAULT_LEAD_STAGE_RULES
  try { return parseLeadStageRules(JSON.parse(row.value)) } catch { return DEFAULT_LEAD_STAGE_RULES }
}

/* (lead stages 2026-11-04 — REG-4990) A studio's own lead stages, between the seven (lib/leads/journey.ts). Read once a request (React's
   `cache`) and put in place for every rule that orders stages; an unread or missing row is the seven alone. */
export const LEAD_STAGES_KEY = 'lead_stages'
export async function readLeadStages(): Promise<LeadStagesSetting> {
  try {
    const [row] = await db.select().from(settings).where(eq(settings.key, LEAD_STAGES_KEY)).limit(1)
    return row ? parseLeadStages(JSON.parse(row.value)) : EMPTY_LEAD_STAGES
  } catch { return EMPTY_LEAD_STAGES }
}
const leadStagesBox = cache((): { v: LeadStagesSetting | null } => ({ v: null }))
/** The studio's stages — read once a request and installed (`installLeadStages`), so the request's rules read the studio's journey. */
export async function fetchLeadStages(): Promise<LeadStagesSetting> {
  const box = leadStagesBox()
  box.v ??= await readLeadStages()
  installLeadStages(box.v.custom)
  return box.v
}
/** After a change: read again and put the fresh list in place for the rest of this request. */
export async function refreshLeadStages(): Promise<LeadStagesSetting> {
  const box = leadStagesBox()
  box.v = await readLeadStages()
  installLeadStages(box.v.custom)
  return box.v
}

/** Studio setting; unset → linear (the default for new studios, user 2026-08-29). */
export async function fetchStageMovement(): Promise<StageMovement> {
  const [row] = await db.select().from(settings).where(eq(settings.key, STAGE_MOVEMENT_KEY)).limit(1)
  if (!row) return DEFAULT_STAGE_MOVEMENT
  try { return parseStageMovement(JSON.parse(row.value)) } catch { return DEFAULT_STAGE_MOVEMENT }
}

export const QUOTE_APPROVAL_KEY = 'quote_approval'

/* (pending modules S19 — 1.0's plan gating: "approvals are forced off at READ time, never written") on Free nothing waits for an approval —
   the studio's own rule is kept as stored and comes back with Pro; the setters read the stored rule (`…Stored`) */
/** Studio setting; unset → approval required (the studio the mocks were drawn for, user 2026-08-30). */
export async function fetchQuoteApproval(): Promise<QuoteApproval> {
  return (await planAllowsNow('internal_approvals')) ? fetchQuoteApprovalStored() : 'not-required'
}
export async function fetchQuoteApprovalStored(): Promise<QuoteApproval> {
  const [row] = await db.select().from(settings).where(eq(settings.key, QUOTE_APPROVAL_KEY)).limit(1)
  if (!row) return DEFAULT_QUOTE_APPROVAL
  try { return parseQuoteApproval(JSON.parse(row.value)) } catch { return DEFAULT_QUOTE_APPROVAL }
}

export const STUDIO_KEY = 'studio'

/** The studio record (REG-415): name + GST registration; the row is seeded by scripts/repair-demo-data.ts R23. */
/* (the speed pass 2026-11-28) read once per render — the Dashboard asked it 124 times on one page; an action reads it fresh (React's cache holds only inside a render) */
export const fetchStudio = cache(async (): Promise<Studio> => {
  const [row] = await db.select().from(settings).where(eq(settings.key, STUDIO_KEY)).limit(1)
  if (!row) return DEFAULT_STUDIO
  try { return parseStudio(JSON.parse(row.value)) } catch { return DEFAULT_STUDIO }
})

export const TEMPLATE_APPROVAL_KEY = 'template_approval'

/** Studio setting (REG-501); unset → approval required. (pending modules S19) Off on Free, as every approval. */
export async function fetchTemplateApproval(): Promise<TemplateApproval> {
  return (await planAllowsNow('internal_approvals')) ? fetchTemplateApprovalStored() : 'not-required'
}
export async function fetchTemplateApprovalStored(): Promise<TemplateApproval> {
  const [row] = await db.select().from(settings).where(eq(settings.key, TEMPLATE_APPROVAL_KEY)).limit(1)
  if (!row) return DEFAULT_TEMPLATE_APPROVAL
  try { return parseTemplateApproval(JSON.parse(row.value)) } catch { return DEFAULT_TEMPLATE_APPROVAL }
}

export const NUMBERING_KEY = 'quote_numbering'

/** (REG-561) The studio's quote-number pattern; unset → the seed's OM-nnnnn. */
export async function fetchNumbering(): Promise<Numbering> {
  const [row] = await db.select().from(settings).where(eq(settings.key, NUMBERING_KEY)).limit(1)
  if (!row) return DEFAULT_NUMBERING
  try { return parseNumbering(JSON.parse(row.value)) } catch { return DEFAULT_NUMBERING }
}

export const TRADES_KEY = 'trades'

/** (REG-561) The studio's trades; unset → the categories its quotes already use, so nothing is invented for the demo. */
/* (the speed pass 2026-11-28) read once per render — the Dashboard asked it ~50 times on one page; an action reads it fresh (React's cache holds only inside a render) */
export const fetchTrades = cache(async (): Promise<{ trades: string[]; managed: boolean }> => {
  const [row] = await db.select().from(settings).where(eq(settings.key, TRADES_KEY)).limit(1)
  if (row) { try { const t = parseTrades(JSON.parse(row.value)); return { trades: t, managed: true } } catch { /* fall through to the quotes' own */ } }
  /* (REG-651, price book parity Q-07) Unset, the trades are the categories the quotes and My Items already use — one list, never two. */
  const [used, book] = await Promise.all([
    db.select({ category: quoteItems.category }).from(quoteItems).where(and(isNotNull(quoteItems.category), eq(quoteItems.kind, 'item'))),
    db.select({ category: priceBookItems.category }).from(priceBookItems).where(and(isNotNull(priceBookItems.category), isNull(priceBookItems.deletedAt))),
  ])
  const seen = new Map<string, string>()
  for (const c of [...used, ...book].map((u) => u.category!.trim()).filter(Boolean)) if (!seen.has(c.toLowerCase())) seen.set(c.toLowerCase(), c)
  return { trades: [...seen.values()].sort((a, b) => a.localeCompare(b)), managed: false }
})

export const TRADE_NOTES_KEY = 'trade_notes'

/** (REG-617, parity Q-08) The studio's note per trade (Settings › Quotes › Trades); only the trades in the list count. */
export async function fetchTradeNotes(list?: string[]): Promise<Record<string, string>> {
  const [row] = await db.select().from(settings).where(eq(settings.key, TRADE_NOTES_KEY)).limit(1)
  if (!row) return {}
  let notes: Record<string, string> = {}
  try { notes = parseTradeNotes(JSON.parse(row.value)) } catch { return {} }
  const trades = new Set((list ?? (await fetchTrades()).trades).map(tradeKey))
  return Object.fromEntries(Object.entries(notes).filter(([k]) => trades.has(k)))
}

export const QUOTE_RULES_KEY = 'quote_rules'

/** (REG-584 · 589 · 590) The studio's quote rules; unset → none of them on. */
/* (the speed pass 2026-11-28) read once per render — the Dashboard asked it 40 times on one page; an action reads it fresh (React's cache holds only inside a render) */
export const fetchQuoteRules = cache(async (): Promise<QuoteRules> => {
  const [row] = await db.select().from(settings).where(eq(settings.key, QUOTE_RULES_KEY)).limit(1)
  if (!row) return DEFAULT_QUOTE_RULES
  try { return parseQuoteRules(JSON.parse(row.value)) } catch { return DEFAULT_QUOTE_RULES }
})

/** (REG-590) Who may approve a quote or a template: an Owner, an Admin, or one of the studio's backup approvers (card p1-c2: one or more). */
/* (the pending calls build 2026-11-03, card p1-b1) Read through the one resolver, by its row: Approve a quote (`approve`, the default) or Publish a
   quote template (`publish`) — a role's tick or the member's own exception decides first (the Owner always approves). */
export async function isApprover(memberId: string | null | undefined, role: string | null | undefined, key: 'approve' | 'publish' = 'approve'): Promise<boolean> {
  const { allows } = await import('@/lib/settings/role-resolve')
  const { loadRoleTable } = await import('@/lib/settings/role-table')
  await loadRoleTable()
  const who = { id: memberId ?? null, role: role ?? null }
  if (role === 'Owner' || role === 'Admin') return allows(who, key, true)
  if (!memberId) return allows(who, key, false)
  return allows(who, key, approves(role, memberId, (await fetchQuoteRules()).backupApproverIds))
}

export const LEAD_SOURCES_KEY = 'lead_sources'
/** (REG-599) The studio's lead sources; `managed` false = the defaults, nothing saved yet. */
export async function fetchLeadSources(): Promise<{ sources: LeadSourceEntry[]; managed: boolean }> {
  const [row] = await db.select().from(settings).where(eq(settings.key, LEAD_SOURCES_KEY)).limit(1)
  /* (the sales demo 2026-11-30, W-01) a studio that isn't a Qanvast partner doesn't start with Qanvast as a source — it stays on the list, retired,
     so a lead that holds it keeps its value (`liveSourceNames` keeps a lead's own) */
  if (!row) return { sources: knobOf('qanvastPartner') === 'on' ? DEFAULT_LEAD_SOURCES : DEFAULT_LEAD_SOURCES.map((x) => (x.name === 'Qanvast' ? { ...x, retired: true } : x)), managed: false }
  try { return { sources: parseLeadSources(JSON.parse(row.value)), managed: true } } catch { return { sources: DEFAULT_LEAD_SOURCES, managed: false } }
}

export const PROPERTY_TYPES_KEY = 'property_types'
/** (UAT round 2026-11-02, row 655) The studio's property types — Settings › Lead management › Property types; `managed` false = the house
    list, nothing saved yet. Read once a request (`cache`): the shell hands it to every picker, the server checks every write against it. */
export const fetchPropertyTypes = cache(async (): Promise<{ types: PropertyTypeEntry[]; managed: boolean }> => {
  const [row] = await db.select().from(settings).where(eq(settings.key, PROPERTY_TYPES_KEY)).limit(1)
  if (!row) return { types: DEFAULT_PROPERTY_TYPES, managed: false }
  try { return { types: parsePropertyTypes(JSON.parse(row.value)), managed: true } } catch { return { types: DEFAULT_PROPERTY_TYPES, managed: false } }
})

/** (row 655) How many records carry each name — every lead (a deleted one can come back), quote, Price book section and portfolio work: a
    type any of them carries is retired, never removed (Settings' card offers Stop offering; the setter refuses the remove). */
export async function fetchPropertyTypeUsage(): Promise<Record<string, number>> {
  const { leads, quotes, priceBookSections, memberPortfolioProjects } = await import('@/lib/db/schema')
  const { sql } = await import('drizzle-orm')
  const out: Record<string, number> = {}
  const add = (rows: { t: string | null; n: number }[]) => { for (const r of rows) if (r.t) out[r.t] = (out[r.t] ?? 0) + Number(r.n) }
  const [a, b, c, d] = await Promise.all([
    db.select({ t: leads.propertyType, n: sql<number>`count(*)` }).from(leads).groupBy(leads.propertyType),
    db.select({ t: quotes.propertyType, n: sql<number>`count(*)` }).from(quotes).groupBy(quotes.propertyType),
    db.select({ t: priceBookSections.propertyType, n: sql<number>`count(*)` }).from(priceBookSections).groupBy(priceBookSections.propertyType),
    db.select({ t: memberPortfolioProjects.propertyType, n: sql<number>`count(*)` }).from(memberPortfolioProjects).groupBy(memberPortfolioProjects.propertyType),
  ])
  for (const rows of [a, b, c, d]) add(rows)
  return out
}

export const LEAD_VISIBILITY_KEY = 'lead_visibility'
/** (REG-601) Who sees which leads. */
/* (the speed pass 2026-11-28) read once per render — the Dashboard asked it 73 times on one page; an action reads it fresh (React's cache holds only inside a render) */
export const fetchLeadVisibility = cache(async (): Promise<LeadVisibility> => {
  const [row] = await db.select().from(settings).where(eq(settings.key, LEAD_VISIBILITY_KEY)).limit(1)
  if (!row) return DEFAULT_LEAD_VISIBILITY
  try { return parseLeadVisibility(JSON.parse(row.value)) } catch { return DEFAULT_LEAD_VISIBILITY }
})

/** (pending modules S41b-1 — 1.0's Cost & Margin Visibility) Who sees costs and margins, per role; a missing row reads as every role on. A failed
    read reads as on too (1.0: "a failed settings read falls back to everyone sees cost") — the role still decides whose screens carry costs. */
/* (the speed pass 2026-11-28) read once per render — the Dashboard asked it 73 times on one page; an action reads it fresh (React's cache holds only inside a render) */
export const fetchCostVisibility = cache(async (): Promise<CostVisibility> => {
  const [row] = await db.select().from(settings).where(eq(settings.key, COST_VISIBILITY_KEY)).limit(1)
  if (!row) return DEFAULT_COST_VISIBILITY
  try { return parseCostVisibility(JSON.parse(row.value)) } catch { return DEFAULT_COST_VISIBILITY }
})

export const LEAD_CAPTURE_KEY = 'lead_capture'
/** (REG-602) The website's intake address and the Meta connection. */
export async function fetchLeadCapture(): Promise<LeadCapture> {
  const [row] = await db.select().from(settings).where(eq(settings.key, LEAD_CAPTURE_KEY)).limit(1)
  if (!row) return DEFAULT_LEAD_CAPTURE
  try { return parseLeadCapture(JSON.parse(row.value)) } catch { return DEFAULT_LEAD_CAPTURE }
}

export const LEAD_REASONS_KEY = 'lead_reasons'
/** (REG-607) The Lost and On Hold reasons the dialogs offer; `managed` false = the defaults, nothing saved yet. */
export async function fetchLeadReasons(): Promise<{ reasons: LeadReasons; managed: boolean }> {
  const [row] = await db.select().from(settings).where(eq(settings.key, LEAD_REASONS_KEY)).limit(1)
  if (!row) return { reasons: DEFAULT_LEAD_REASONS, managed: false }
  try { return { reasons: parseLeadReasons(JSON.parse(row.value)), managed: true } } catch { return { reasons: DEFAULT_LEAD_REASONS, managed: false } }
}

/* (UX audit 2026-09-30, S4) What a new quote starts with — the studio's default template's New quotes settings, read the way `createQuote`
   reads them (app/leads/quotes-actions.ts: the published default's defaults; a split gone from the library falls back to the default split,
   a deleted text to none; GST only while the studio is registered). Settings › Quotes & pricing shows them read-only, with the way to the
   template's New quotes tab. */
export type NewQuoteDefaults = {
  template: { id: string; name: string } | null
  validityDays: number
  gstEnabled: boolean
  /** The studio is registered for GST — off, no new quote carries it whatever the template says. */
  studioGst: boolean
  signatureRequired: boolean
  split: { name: string; rows: { name: string; pct: number }[] } | null
  /** (UAT round 2026-11-01, row 414) the payment templates a quote's total picks — "under S$10,000 before GST" — lowest line first */
  ruleSplits: { name: string; words: string; rows: { name: string; pct: number }[] }[]
  terms: string | null
  notes: string | null
  starterGroups: string[]
}
export async function fetchNewQuoteDefaults(): Promise<NewQuoteDefaults> {
  const { quoteTemplates, quoteTextTemplates } = await import('@/lib/db/schema')
  const { parseDefaults, DEFAULT_DEFAULTS } = await import('@/lib/templates/model')
  const { fetchPaymentSplits } = await import('@/lib/company/payment-templates')
  const { DEFAULT_SPLIT_ID, findSplit, ruleWords } = await import('@/lib/quotes/payments')
  const [[row], studio, splits, texts] = await Promise.all([
    db.select({ id: quoteTemplates.id, name: quoteTemplates.name, defaultsJson: quoteTemplates.defaultsJson }).from(quoteTemplates)
      .where(and(eq(quoteTemplates.isDefault, true), eq(quoteTemplates.status, 'published'), isNull(quoteTemplates.deletedAt))).limit(1),
    fetchStudio(), fetchPaymentSplits(),
    db.select({ id: quoteTextTemplates.id, title: quoteTextTemplates.title }).from(quoteTextTemplates).where(isNull(quoteTextTemplates.deletedAt)),
  ])
  const d = row ? parseDefaults(row.defaultsJson) : DEFAULT_DEFAULTS
  const split = findSplit(d.paymentPreset, splits) ?? findSplit(DEFAULT_SPLIT_ID, splits) ?? splits[0] ?? null
  const title = (id: string | null) => (id ? texts.find((t) => t.id === id)?.title ?? null : null)
  return {
    template: row ? { id: row.id, name: row.name } : null,
    validityDays: d.validityDays, gstEnabled: d.gstEnabled, studioGst: studio.gstRegistered, signatureRequired: d.signatureRequired,
    split: split ? { name: split.name, rows: split.rows.map((r) => ({ name: r.name, pct: r.pct })) } : null,
    ruleSplits: splits.filter((x) => x.rule).sort((a, b) => a.rule!.underMinor - b.rule!.underMinor).map((x) => ({ name: x.name, words: ruleWords(x.rule!), rows: x.rows.map((r) => ({ name: r.name, pct: r.pct })) })),
    terms: title(d.termsTemplateId), notes: title(d.notesTemplateId),
    starterGroups: d.starterGroups.map((g) => g.trim()).filter(Boolean),
  }
}

/** (S44I — M9) The studio's units (Settings › Quotes & pricing › Units); unset → the seven a quote always offered. */
export async function fetchUnits(): Promise<{ units: string[]; managed: boolean }> {
  const { UNITS_KEY, DEFAULT_UNITS, parseUnits } = await import('./units')
  const [row] = await db.select().from(settings).where(eq(settings.key, UNITS_KEY)).limit(1)
  if (row) { try { return { units: parseUnits(JSON.parse(row.value)), managed: true } } catch { /* the seven below */ } }
  return { units: [...DEFAULT_UNITS], managed: false }
}
