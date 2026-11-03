import 'server-only'
import { asc, desc, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { members, paymentTemplates, quoteTemplates, type PaymentTemplate } from '@/lib/db/schema'
import { parseSplitRows, parseSplitRule, PRESET_SPLITS, type PaymentSplit, type SplitRule } from '@/lib/quotes/payments'
import { fetchViewer } from '@/lib/leads/visibility'
import { fetchQuoteRules } from '@/lib/settings/queries'
import { answersPaymentAsks } from '@/lib/settings/types'
import { fetchInvoiceRules } from '@/lib/projects/money-queries'   // (pending calls 2026-11-03, card p1-c7)

/* Company › Templates › Payments (REG-538): the studio's milestone splits as a library. */

export type PaymentTemplateRow = PaymentTemplate & { rows: ReturnType<typeof parseSplitRows>; usedBy: number; author: string | null; authorColor: string | null
  /** (UAT round 2026-11-01, row 414) its "use it under S$ X" rule, parsed */ rule: SplitRule | null }
export type PaymentTemplatesData = { templates: PaymentTemplateRow[]; deleted: PaymentTemplateRow[]; now: number; /** (REG-646) who is looking — the menus' rename / delete rule */ viewer: { id: string; role: string } }

/** Which quote templates start quotes on each split (their published or draft defaults' `paymentPreset`). */
async function usage(): Promise<Map<string, number>> {
  const rows = await db.select({ defaultsJson: quoteTemplates.defaultsJson, draftJson: quoteTemplates.draftJson }).from(quoteTemplates).where(isNull(quoteTemplates.deletedAt))
  const n = new Map<string, number>()
  for (const r of rows) {
    const keys = new Set<string>()
    try { const d = r.defaultsJson ? (JSON.parse(r.defaultsJson) as { paymentPreset?: string }) : null; if (d?.paymentPreset) keys.add(d.paymentPreset) } catch { /* ignore */ }
    try { const d = r.draftJson ? (JSON.parse(r.draftJson) as { defaults?: { paymentPreset?: string } }) : null; if (d?.defaults?.paymentPreset) keys.add(d.defaults.paymentPreset) } catch { /* ignore */ }
    for (const k of keys) n.set(k, (n.get(k) ?? 0) + 1)
  }
  return n
}
const withMeta = (t: PaymentTemplate, n: Map<string, number>, by: Map<string, { name: string; color: string }>): PaymentTemplateRow => {
  const m = t.createdBy ? by.get(t.createdBy) : undefined
  return { ...t, rows: parseSplitRows(t.rowsJson), usedBy: n.get(t.id) ?? 0, author: m?.name ?? null, authorColor: m?.color ?? null, rule: parseSplitRule(t.underMinor, t.underBasis) }
}

export async function fetchPaymentTemplatesData(): Promise<PaymentTemplatesData> {
  const [all, n, team] = await Promise.all([db.select().from(paymentTemplates).orderBy(desc(paymentTemplates.isPreset), asc(paymentTemplates.createdAt)), usage(), db.select({ id: members.id, name: members.name, color: members.color }).from(members)])
  const by = new Map(team.map((m) => [m.id, { name: m.name, color: m.color }]))
  const rows = all.map((t) => withMeta(t, n, by))
  const v = await fetchViewer()
  return { templates: rows.filter((t) => !t.deletedAt), deleted: rows.filter((t) => !!t.deletedAt), now: Date.now(), viewer: { id: v.id, role: v.role } }
}
/** (UAT round 2026-11-01, rows 554 · 642 · 414) What the editor may change, said: `readOnly` — why this member can't change the split while the
    studio locks the payment schedule (one an Owner or an Admin made — the ones the lock lets everyone pick), else null; `setsRule` — whether
    they may give it a "use it under S$ X" rule (a studio rule: an Owner's or an Admin's). */
export type PaymentTemplateEditorData = { template: PaymentTemplateRow; now: number; readOnly: string | null; setsRule: boolean
  /** (pending calls 2026-11-03 — card p1-c7) Settings › Finance › Invoices lets a schedule open with a fixed fee — the first payment's `% · S$` */ feeFirst: boolean }
export async function fetchPaymentTemplateEditor(id: string): Promise<PaymentTemplateEditorData | null> {
  const data = await fetchPaymentTemplatesData()
  const t = data.templates.find((x) => x.id === id)
  if (!t) return null
  return { template: t, now: data.now, readOnly: await lockedSplitBlock(t.createdBy, t.isPreset), setsRule: answersPaymentAsks(data.viewer), feeFirst: !!(await fetchInvoiceRules()).feeFirst }
}

/** (UAT round 2026-11-01, rows 554 · 642) The words of the lock on a studio's split (invented copy). */
export const LOCKED_SPLIT_RULE = 'While the payment schedule is locked, only an Owner or an Admin changes the studio’s payment schedules'
/** (UAT row 414) A split's rule is a studio rule — it moves every quote's schedule (invented copy). */
export const SPLIT_RULE_RULE = 'Only an Owner or an Admin sets when a payment schedule is used'
/** Whether a split counts as the studio's: one of the seeded four, or made by an Owner or an Admin. */
const byStudioOf = (isPreset: boolean, createdBy: string | null, roleOf: Map<string, string>) => isPreset || !createdBy || answersPaymentAsks({ id: createdBy, role: roleOf.get(createdBy) ?? null })   // (p1-b1) the maker, so their own exception counts
/**
 * (UAT round 2026-11-01, rows 554 · 642) While the studio locks the payment schedule, the splits an Owner or an Admin made (and the seeded four)
 * are what every other member may pick on a quote — so only an Owner or an Admin changes them, or the lock would be one edit away. A member's
 * own split stays theirs to change (it just isn't pickable under the lock). Null when the viewer may change it.
 */
export async function lockedSplitBlock(createdBy: string | null, isPreset: boolean): Promise<string | null> {
  const [{ paymentLock }, viewer] = await Promise.all([fetchQuoteRules(), fetchViewer()])
  if (!paymentLock || answersPaymentAsks(viewer)) return null
  const roles = await db.select({ id: members.id, role: members.role }).from(members)
  return byStudioOf(isPreset, createdBy, new Map(roles.map((m) => [m.id, m.role]))) ? LOCKED_SPLIT_RULE : null
}

/** The live splits every schedule surface offers (the presets ▾, the Defaults pane, `createQuote`); the seeded four when the table is empty.
    (UAT round 2026-11-01) each with its rule (row 414) and whether it is the studio's (rows 554 · 642). */
export async function fetchPaymentSplits(): Promise<PaymentSplit[]> {
  const [rows, team] = await Promise.all([
    db.select().from(paymentTemplates).where(isNull(paymentTemplates.deletedAt)).orderBy(desc(paymentTemplates.isPreset), asc(paymentTemplates.createdAt)),
    db.select({ id: members.id, name: members.name, role: members.role }).from(members),
  ])
  if (!rows.length) return PRESET_SPLITS.map((s) => ({ ...s, byStudio: true }))
  const roleOf = new Map(team.map((m) => [m.id, m.role]))
  const nameOf = new Map(team.map((m) => [m.id, m.name]))
  return rows.map((t) => ({ id: t.id, name: t.name, rows: parseSplitRows(t.rowsJson), isPreset: t.isPreset, folderId: t.folderId ?? null,
    rule: parseSplitRule(t.underMinor, t.underBasis), byStudio: byStudioOf(t.isPreset, t.createdBy, roleOf), madeBy: t.createdBy ? nameOf.get(t.createdBy) ?? null : null }))
}
