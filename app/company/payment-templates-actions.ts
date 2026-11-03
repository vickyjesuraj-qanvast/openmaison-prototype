'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { changeBlock, changeableIds, nothingChangeable } from '@/lib/company/template-guard'
import { SPLIT_DEFAULT_DELETE_RULE, TEMPLATE_DELETED_LINE, TEMPLATE_GONE_LINE, refuse, templateChangeBlock, type Refusal } from '@/lib/company/template-rules'
import { landingFolder } from '@/lib/company/folder-landing'
import { fetchViewer } from '@/lib/leads/visibility'
import { db } from '@/lib/db'
import { paymentTemplates, quotePayments, quotes, quoteTemplates } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'
import { DEFAULT_SPLIT_ID, FEE_FIRST_RULE, PRESET_SPLITS, isFixedRow, parseSplitRows, parseSplitRule, type SplitRow, type SplitRule } from '@/lib/quotes/payments'
import { fetchInvoiceRules } from '@/lib/projects/money-queries'   // (pending calls 2026-11-03, card p1-c7) the studio's fixed-fee rule
import { SPLIT_RULE_RULE, lockedSplitBlock } from '@/lib/company/payment-templates'   // (UAT round 2026-11-01, rows 414 · 554)
import { answersPaymentAsks } from '@/lib/settings/types'
import { workspaceRefusal } from '@/lib/settings/desk'   // (S45C) the workspace's role rule
import { deskRefusal } from '@/lib/quotes/desk'   // (S45C) the editors' role rule (S44Z)

/* Company › Templates › Payments (REG-538): the splits as a library — create · save · rename · duplicate · soft delete · restore · forever. */

const touch = (id?: string) => { revalidatePath('/company/templates/payments'); revalidatePath('/company', 'layout'); if (id) revalidatePath(`/templates/payments/${id}`) }
const clean = (s: string | null | undefined, max = 80) => (s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max)
/** Rows as the editor sends them: names trimmed, shares clamped to 0–100 with two decimals, at most twelve — (pending calls 2026-11-03, card
    p1-c7) the first may be a fixed fee (whole cents, while another payment is there to share what it leaves), with its word. */
function cleanRows(rows: SplitRow[]): SplitRow[] {
  const list = rows.slice(0, 12)
  return list.map((r, i) => {
    const fee = i === 0 && list.length > 1 && typeof r.fixedMinor === 'number' && Number.isFinite(r.fixedMinor) && r.fixedMinor > 0 ? Math.min(1e11, Math.round(r.fixedMinor)) : null
    const word = fee && typeof r.fixedLabel === 'string' ? clean(r.fixedLabel, 30) : ''
    return { name: clean(r.name, 60) || 'Payment', description: clean(r.description, 120) || null, pct: fee ? 0 : Math.max(0, Math.min(100, Math.round((Number.isFinite(r.pct) ? r.pct : 0) * 100) / 100)),
      ...(fee ? { fixedMinor: fee, ...(word && word.toLowerCase() !== 'fixed fee' ? { fixedLabel: word } : {}) } : {}) }
  })
}
const row = async (id: string) => { const [r] = await db.select().from(paymentTemplates).where(eq(paymentTemplates.id, id)); if (!r) throw new Error('template not found'); return r }
/** (wave E, E7) Why the viewer may not rename or delete this one — its rule, or the split gone from under a stale page — else null. */
const refusalFor = async (id: string) => { const [r] = await db.select({ createdBy: paymentTemplates.createdBy, deletedAt: paymentTemplates.deletedAt }).from(paymentTemplates).where(eq(paymentTemplates.id, id)); return r ? (r.deletedAt ? TEMPLATE_DELETED_LINE : changeBlock(r.createdBy)) : TEMPLATE_GONE_LINE }   // (fix-G) a deleted template is restored before it changes

export type CreatePaymentTemplateInput = { name?: string; source: { kind: 'blank' } | { kind: 'copy'; id: string } | { kind: 'quote'; quoteId: string }
  /** (Dane UAT 3.03) The folder open in the gallery — the new split is filed there (its maker may file it). */
  folderId?: string | null }
/** Blank (a deposit and a completion), a copy of another split, or the schedule a quote has right now. Returns the id. */
export async function createPaymentTemplate(input: CreatePaymentTemplateInput): Promise<string | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  const stampBy = await sessionMemberId()   // (pending modules S43A) who writes — this browser's member, read before any write
  const now = new Date()
  const id = randomUUID()
  let name = clean(input.name) || 'Untitled split'
  let rows: SplitRow[] = [{ name: 'Deposit', description: 'Upon signing', pct: 50 }, { name: 'Completion', description: 'Handover', pct: 50 }]
  if (input.source.kind === 'copy') {
    const src = await row(input.source.id)
    rows = parseSplitRows(src.rowsJson); if (!clean(input.name)) name = `${src.name.replace(/^Default: /, '')} (copy)`
  } else if (input.source.kind === 'quote') {
    const pays = await db.select().from(quotePayments).where(eq(quotePayments.quoteId, input.source.quoteId)).orderBy(asc(quotePayments.position))
    if (!pays.length) throw new Error('no schedule')
    /* (pending calls 2026-11-03 — card p1-c7, his "As recommended"; reverses REG-1563's "a template holds shares only") a fixed fee first
       rides into the template as its fee — its amount and its word — and the others' shares of what it leaves */
    rows = pays.map((p, i) => (isFixedRow(p, i) ? { name: p.name, description: p.description, pct: 0, fixedMinor: p.fixedMinor!, fixedLabel: p.fixedLabel ?? null } : { name: p.name, description: p.description, pct: p.pct }))
    if (!clean(input.name)) { const [q] = await db.select({ title: quotes.title }).from(quotes).where(eq(quotes.id, input.source.quoteId)); name = `${q?.title ?? 'Quote'} split` }
  }
  const viewer = await fetchViewer()
  const { folderId } = await landingFolder('payments', input.folderId, templateChangeBlock(viewer, viewer.id))
  await db.insert(paymentTemplates).values({ id, name, rowsJson: JSON.stringify(cleanRows(rows)), isPreset: false, createdBy: stampBy, createdAt: now, updatedAt: now, folderId })
  touch(id)
  return id
}
/** The editor's autosave: the name and the rows — (UAT round 2026-11-01, row 414) and the split's rule, "use it when the quote's total is
    under S$ X", before or with GST (null takes it away). The rule is a studio rule, an Owner's or an Admin's; (rows 554 · 642) while the
    studio locks the payment schedule, a split the studio made is theirs alone to change. Each refusal answers its rule. */
export async function savePaymentTemplate(id: string, patch: { name?: string; rows?: SplitRow[]; rule?: SplitRule | null }): Promise<number | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  const t = await row(id)
  if (patch.name !== undefined || patch.rows !== undefined) { const block = await lockedSplitBlock(t.createdBy, t.isPreset); if (block) return refuse(block) }
  if (patch.rule !== undefined && !answersPaymentAsks((await fetchViewer()))) return refuse(SPLIT_RULE_RULE)
  /* (card p1-c7) a fixed fee first is the studio's rule (Settings › Finance › Invoices › a fixed first payment), as on a quote: a fee the
     template already holds may stay whatever the rule says now (the record wins); a new one needs the rule on */
  if (patch.rows !== undefined) {
    const fee = cleanRows(patch.rows)[0]?.fixedMinor ?? null
    const had = parseSplitRows(t.rowsJson)[0]?.fixedMinor ?? null
    if (fee && fee !== had && !(await fetchInvoiceRules()).feeFirst) return refuse(FEE_FIRST_RULE)
  }
  const now = new Date()
  const set: Partial<typeof paymentTemplates.$inferInsert> = { updatedAt: now }
  if (patch.name !== undefined) set.name = clean(patch.name) || 'Untitled split'
  if (patch.rows !== undefined) set.rowsJson = JSON.stringify(cleanRows(patch.rows))
  if (patch.rule !== undefined) {
    const r = patch.rule ? parseSplitRule(typeof patch.rule.underMinor === 'number' ? Math.min(1e11, patch.rule.underMinor) : null, patch.rule.basis) : null
    set.underMinor = r?.underMinor ?? null; set.underBasis = r?.basis ?? null
    revalidatePath('/quotes', 'layout'); revalidatePath('/settings')   // the editors' schedules and Settings' New quotes start with read it
  }
  await db.update(paymentTemplates).set(set).where(eq(paymentTemplates.id, id))
  touch(id)
  return now.getTime()
}
export async function renamePaymentTemplate(id: string, name: string): Promise<void | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
   const block = await refusalFor(id); if (block) return refuse(block); await savePaymentTemplate(id, { name }) }   // (REG-646) · (wave E, E7) the rule answered, never thrown
export async function duplicatePaymentTemplate(id: string): Promise<string | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
   return createPaymentTemplate({ source: { kind: 'copy', id } }) }
/** Soft delete; the studio default (the seeded 10/30/30/30) stays — every fallback lands on it. */
export async function deletePaymentTemplate(id: string): Promise<void | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  if (id === DEFAULT_SPLIT_ID) return refuse(SPLIT_DEFAULT_DELETE_RULE)
  const block = await refusalFor(id); if (block) return refuse(block)
  await db.update(paymentTemplates).set({ deletedAt: new Date() }).where(eq(paymentTemplates.id, id))
  /* (REG-581) Every quote template that started quotes on it falls back to the studio default in writing, not silently. */
  const rows = await db.select({ id: quoteTemplates.id, defaultsJson: quoteTemplates.defaultsJson, draftJson: quoteTemplates.draftJson }).from(quoteTemplates)
  for (const r of rows) {
    const set: { defaultsJson?: string; draftJson?: string } = {}
    try { if (r.defaultsJson) { const d = JSON.parse(r.defaultsJson) as { paymentPreset?: string | null }; if (d.paymentPreset === id) { d.paymentPreset = DEFAULT_SPLIT_ID; set.defaultsJson = JSON.stringify(d) } } } catch { /* ignore */ }
    try { if (r.draftJson) { const j = JSON.parse(r.draftJson) as { defaults?: { paymentPreset?: string | null } }; if (j.defaults?.paymentPreset === id) { j.defaults.paymentPreset = DEFAULT_SPLIT_ID; set.draftJson = JSON.stringify(j) } } } catch { /* ignore */ }
    if (Object.keys(set).length) await db.update(quoteTemplates).set(set).where(eq(quoteTemplates.id, r.id))
  }
  touch(id)
}
/** (wave E, E7) What came back and what stayed (someone else's) — or, when none may come back, the rule. */
export async function restorePaymentTemplates(ids: string[]): Promise<{ restored: number; kept: number } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  if (!ids.length) return { restored: 0, kept: 0 }
  const rows = await db.select({ id: paymentTemplates.id, createdBy: paymentTemplates.createdBy }).from(paymentTemplates).where(inArray(paymentTemplates.id, ids))
  const none = await nothingChangeable(rows, 'restore'); if (none) return refuse(none)
  const mine = await changeableIds(rows)
  if (mine.length) await db.update(paymentTemplates).set({ deletedAt: null }).where(inArray(paymentTemplates.id, mine)); touch()
  return { restored: mine.length, kept: ids.length - mine.length }
}
/** How many live quote templates start quotes on the split — the Deleted sheet's guard. */
async function usedBy(id: string): Promise<number> {
  const rows = await db.select({ defaultsJson: quoteTemplates.defaultsJson, draftJson: quoteTemplates.draftJson }).from(quoteTemplates).where(isNull(quoteTemplates.deletedAt))
  let n = 0
  for (const r of rows) {
    try { if ((JSON.parse(r.defaultsJson ?? 'null') as { paymentPreset?: string } | null)?.paymentPreset === id) { n++; continue } } catch { /* ignore */ }
    try { if ((JSON.parse(r.draftJson ?? 'null') as { defaults?: { paymentPreset?: string } } | null)?.defaults?.paymentPreset === id) n++ } catch { /* ignore */ }
  }
  return n
}
export async function deletePaymentTemplatesForever(ids: string[]): Promise<{ removed: number; kept: number } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  let removed = 0, kept = 0
  const rows = ids.length ? await db.select({ id: paymentTemplates.id, createdBy: paymentTemplates.createdBy }).from(paymentTemplates).where(inArray(paymentTemplates.id, ids)) : []
  const none = await nothingChangeable(rows, 'purge'); if (none) return refuse(none)   // (wave E, E7) none of them the viewer's: the rule, not "nothing was deleted"
  const mine = new Set(await changeableIds(rows))   // (REG-646)
  for (const id of ids) {
    const [r] = await db.select({ deletedAt: paymentTemplates.deletedAt }).from(paymentTemplates).where(eq(paymentTemplates.id, id))
    if (!r?.deletedAt || id === DEFAULT_SPLIT_ID || !mine.has(id) || (await usedBy(id)) > 0) { kept++; continue }
    await db.delete(paymentTemplates).where(eq(paymentTemplates.id, id)); removed++
  }
  touch()
  return { removed, kept }
}
export async function emptyPaymentTemplateTrash(): Promise<{ removed: number; kept: number } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  const rows = await db.select({ id: paymentTemplates.id }).from(paymentTemplates).where(sql`${paymentTemplates.deletedAt} is not null`)
  return deletePaymentTemplatesForever(rows.map((r) => r.id))
}
/** The Payment Schedule's presets ▾ › "Save this split as a template": the quote's rows, named. */
export async function saveQuoteScheduleAsTemplate(quoteId: string, name: string): Promise<string | Refusal> {
  { const no = await deskRefusal(); if (no) return no }   // (S45C) the editors' role rule (S44Z) — before anything is read
  const id = await createPaymentTemplate({ name, source: { kind: 'quote', quoteId } })
  revalidatePath(`/quotes/${quoteId}`)
  return id
}
/** Repair / first run: the four presets as templates with their old keys as ids (idempotent). */
export async function seedPaymentPresets(): Promise<void | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  const now = new Date()
  for (const p of PRESET_SPLITS) {
    const [exists] = await db.select({ id: paymentTemplates.id }).from(paymentTemplates).where(and(eq(paymentTemplates.id, p.id)))
    if (!exists) await db.insert(paymentTemplates).values({ id: p.id, name: p.name, rowsJson: JSON.stringify(p.rows), isPreset: true, createdBy: null, createdAt: now, updatedAt: now })
  }
}
