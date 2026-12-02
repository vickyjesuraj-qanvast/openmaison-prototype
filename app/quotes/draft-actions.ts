'use server'

import { planAllowsNow } from '@/lib/credits/plan-gate'
import { and, eq, inArray, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads, priceBookItems, priceBookSections, quoteItems, quotes } from '@/lib/db/schema'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { revalidateLead } from '@/lib/leads/queries'
import { isAccounting } from '@/lib/settings/roles'
import { itemPickable } from '@/lib/company/price-book-rules'
import { parseSavedSection, parseSectionTags } from '@/lib/quotes/items-model'
import { lineTotalMinor } from '@/lib/quotes/math'
import { BRIEF_MAX, draftPlan, type DraftBookSection, type DraftPlan, type DraftSizes } from '@/lib/quotes/draft'
import { usualRooms } from '@/lib/areas/sizes'
import { refundCredits } from '@/lib/credits/ledger'
import { createQuote } from '@/app/leads/quotes-actions'
import { createQuoteItem, createQuoteItems, insertPriceBookSection } from '@/app/quotes/items-actions'
import { orThrow, type Refusal } from '@/lib/company/template-rules'
import { deskRefusal } from '@/lib/quotes/desk'   // (S44Z) the editors' role rule on the server

/*
 * (pending modules S04 — 1.0's Draft with AI; card held:quotes, "Draft with Maison AI as a rule-built first cut") Create Quote › More ways to
 * start › Draft with Maison AI. The brief is read by rule (lib/quotes/draft.ts) over the studio's own My Sections and My Items — nothing calls a
 * model and nothing is metered (1.0 charged nothing for its drafter). `draftQuote` answers the plan for the window to show; `createQuoteFromDraft`
 * reads the brief again on the server (never the browser's lines or prices) and makes the quote: the default template's settings (a Blank
 * Quote's), each saved section in whole, each trade a section of its own with its My Items (their figures, kept linked to the book) or its
 * scope at S$0 to price. The brief travels inside one object.
 */

const cleanBrief = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, BRIEF_MAX) : '')

async function forLead(leadId: unknown): Promise<Refusal | { leadId: string; propertyType: string | null; areaSqft: number | null; viewer: Awaited<ReturnType<typeof fetchViewer>> }> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) Marketing never prepares a quote — ON_DESK's words
  const viewer = await fetchViewer()
  if (isAccounting(viewer.role)) return { error: 'Only the studio’s team prepares quotes' }
  const id = typeof leadId === 'string' ? leadId : ''
  const [lead] = await db.select({ id: leads.id, propertyType: leads.propertyType, areaSqft: leads.areaSqft }).from(leads).where(and(eq(leads.id, id), isNull(leads.deletedAt))).limit(1)
  if (!lead) return { error: 'This lead is gone' }
  if (!(await canOpenLead(viewer, lead.id))) return { error: 'This lead isn’t one you can open' }
  return { leadId: lead.id, propertyType: lead.propertyType ?? null, areaSqft: lead.areaSqft ?? null, viewer }
}

/** (the sales demo 2026-11-30, Q11) The home's floor for the quantities in sqft and ft run: the lead's own area shared out over the usual flat's rooms
    (`usualRooms`, the planner's — nothing made up here), or the usual flat's own size when the lead has no area. */
function sizesOf(propertyType: string | null, areaSqft: number | null): DraftSizes | null {
  const { rooms, flatName } = usualRooms(propertyType)
  const byKind: Record<string, number> = {}
  for (const r of rooms) if (r.kind && typeof r.floorM2 === 'number') byKind[r.kind] = (byKind[r.kind] ?? 0) + r.floorM2 * 10.7639
  const usual = Object.values(byKind).reduce((n, v) => n + v, 0)
  if (!usual) return null
  const total = areaSqft && areaSqft > 0 ? areaSqft : usual
  const k = total / usual
  return { totalSqft: total, byKind: Object.fromEntries(Object.entries(byKind).map(([kind, v]) => [kind, v * k])), from: areaSqft && areaSqft > 0 ? 'lead' : 'usual', flat: flatName }
}

async function planFor(brief: string, propertyType: string | null, areaSqft: number | null, viewer: Awaited<ReturnType<typeof fetchViewer>>): Promise<DraftPlan> {
  const [items, sections] = await Promise.all([
    db.select().from(priceBookItems).where(isNull(priceBookItems.deletedAt)),
    db.select().from(priceBookSections).where(isNull(priceBookSections.deletedAt)),
  ])
  const book = items.filter((i) => itemPickable(viewer, i)).map((i) => ({ id: i.id, name: i.name, description: i.description, category: i.category, unit: i.unit, costMinor: i.costMinor, markupMinor: i.markupMinor }))
  const saved: DraftBookSection[] = sections.flatMap((s) => {
    const body = parseSavedSection(s.linesJson)
    if (!body) return []
    const lines = [...body.lines, ...body.subs.flatMap((x) => x.lines)]
    return [{ id: s.id, name: s.name, description: s.description, propertyType: s.propertyType, tags: parseSectionTags(s.tags), lineCount: lines.length,
      totalMinor: lines.reduce((n, l) => n + lineTotalMinor(l), 0), categories: [...new Set(lines.map((l) => l.category).filter((c): c is string => !!c))] }]
  })
  /* (pending modules S19 — 1.0's plan gating: Packages are Pro) on Free the draft reads My Items alone — My Sections are kept for Pro */
  return draftPlan(brief, { propertyType, book, sections: (await planAllowsNow('package_creation')) ? saved : [], sizes: sizesOf(propertyType, areaSqft) })
}

/** The draft for the window to show — nothing is written. */
export async function draftQuote(o: { leadId: string; brief: string }): Promise<Refusal | { plan: DraftPlan }> {
  const got = await forLead(o?.leadId); if ('error' in got) return got
  const brief = cleanBrief(o?.brief)
  if (!brief) return { error: 'Describe the works first' }
  return { plan: await planFor(brief, got.propertyType, got.areaSqft, got.viewer) }
}

/** (the sales demo 2026-11-30, Q27) The charge the window took before the work — `quote:<id>`, as a quote read's. A draft that fails gives it back. */
const CHARGE = /^quote:[0-9a-f-]{36}$/
const giveBack = async (ref: string | null) => { if (ref) await refundCredits(ref).catch(() => 0) }

/** Create the quote from the brief. Answers the new quote's id and its counts, for the snackbar. `charge` = the ref the window took the AI credits under
    (Draft with Maison AI is an AI action with a price): it is given back when the quote can't be made. */
export async function createQuoteFromDraft(o: { leadId: string; brief: string; charge?: string }): Promise<Refusal | { id: string; lines: number; toPrice: number }> {
  const ref = typeof o?.charge === 'string' && CHARGE.test(o.charge) ? o.charge : null
  const got = await forLead(o?.leadId); if ('error' in got) { await giveBack(ref); return got }
  const brief = cleanBrief(o?.brief)
  if (!brief) { await giveBack(ref); return { error: 'Describe the works first' } }
  const plan = await planFor(brief, got.propertyType, got.areaSqft, got.viewer)
  if (!plan.groups.length) { await giveBack(ref); return { error: 'Name the rooms or the works — like “kitchen cabinets” or “paint the whole flat”' } }
  try {
    const made = await build(got, brief, plan)
    return made
  } catch (e) {
    await giveBack(ref)
    throw e
  }
}

async function build(got: { leadId: string; viewer: Awaited<ReturnType<typeof fetchViewer>> }, brief: string, plan: DraftPlan): Promise<{ id: string; lines: number; toPrice: number }> {
  const id = await orThrow(createQuote(got.leadId, null))
  const started = new Set((await db.select({ id: quoteItems.id }).from(quoteItems).where(eq(quoteItems.quoteId, id))).map((r) => r.id))   // (RBI2) what the quote opened with
  for (const g of plan.groups) {
    if (g.kind === 'section') { await orThrow(insertPriceBookSection(id, g.sectionId)); continue }   // (S44Z) the editors' answers, refusals thrown on
    const host = await orThrow(createQuoteItem(id, { kind: 'group', name: g.name }))
    for (const l of g.lines.filter((x) => x.priceBookItemId)) await orThrow(createQuoteItem(id, { priceBookItemId: l.priceBookItemId!, parentId: host.id, category: g.name, qty: l.qty }))   // (S42 B-15) the brief's number
    const unpriced = g.lines.filter((x) => !x.priceBookItemId)
    if (unpriced.length) await orThrow(createQuoteItems(id, unpriced.map((l) => ({ name: l.name, unit: l.unit, qty: l.qty, costMinor: 0, markupMinor: 0, category: g.name })), { parentId: host.id }))
  }
  /* (RBI2 — Yash's INV-119) every row the draft wrote says Maison AI drafted it — a saved section's and a Price book item's included (the line keeps
     its link to the book, and the drawer still shows it) */
  const drafted = (await db.select({ id: quoteItems.id }).from(quoteItems).where(eq(quoteItems.quoteId, id))).map((r) => r.id).filter((x) => !started.has(x))
  for (let at = 0; at < drafted.length; at += 200) await db.update(quoteItems).set({ source: 'maison', sourceRef: null }).where(inArray(quoteItems.id, drafted.slice(at, at + 200)))
  await db.update(quotes).set({ draftBrief: brief, ...(plan.title ? { title: plan.title } : {}) }).where(eq(quotes.id, id))   // (Q11) the works' name, never the client's
  await (await import('@/lib/quotes/payment-rule-server')).fitScheduleToRule(id, got.viewer.id)   // (UAT round 2026-11-01, row 414) its lines came at once: a payment rule for its total takes over
  revalidateLead(got.leadId)
  return { id, lines: plan.lines, toPrice: plan.toPrice }
}
