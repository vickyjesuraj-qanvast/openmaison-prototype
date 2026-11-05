'use server'

import { requirePlan } from '@/lib/credits/plan-gate'
import { revalidatePath } from 'next/cache'
import { eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { settings } from '@/lib/db/schema'
import { fetchLeadStageRules, fetchNumbering, LEAD_STAGE_RULES_KEY } from '@/lib/settings/queries'
import { monthStamp, parseLeadStageRules, type LeadStageRules } from '@/lib/settings/types'
import { fetchStudio, STUDIO_KEY, NUMBERING_KEY, QUOTE_APPROVAL_KEY, STAGE_MOVEMENT_KEY, TEMPLATE_APPROVAL_KEY, TRADES_KEY, TRADE_NOTES_KEY, QUOTE_RULES_KEY, fetchQuoteRules, LEAD_SOURCES_KEY, LEAD_VISIBILITY_KEY, LEAD_REASONS_KEY } from '@/lib/settings/queries'
import { cleanTradeNote } from '@/lib/settings/trade-notes'   // (pending calls 2026-11-03, card c30)
import { cleanGstPct, parseStudio, type Studio, parseNumbering, parseQuoteApproval, parseStageMovement, parseTemplateApproval, parseTrades, parseTradeNotes, tradeKey, type Numbering, type QuoteApproval, type StageMovement, type TemplateApproval, backupIdsOf, parseQuoteRules, type QuoteRules, parseLeadSources, type LeadSourceEntry, parseLeadVisibility, type LeadVisibility, parseLeadReasons, type LeadReasons } from '@/lib/settings/types'

/** (REG-624, quote editor parity §8.2 · E-135) The studio's settings are changed by its Owners and Admins only — the page reads the same rule
    (`canManage`) and shows the rest read-only; a public endpoint must not take the page's word for it. */
async function assertRunsStudio(): Promise<void> {
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { runsStudio } = await import('@/lib/leads/assign-policy')
  if (!runsStudio((await fetchViewer()).role)) throw new Error('owners and admins only')
}
/** (S44O — call C6, his UAT ask 2026-10-15) Settings › Lead management is the lead set-up — Owners, Admins and Marketing change it (the page
    reads the same rule, `runsLeadSetup`). */
async function assertRunsLeadSetup(): Promise<void> {
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { runsLeadSetup } = await import('@/lib/settings/roles')
  if (!runsLeadSetup((await fetchViewer()).role)) throw new Error('owners, admins and marketing only')
}

/** Settings › Leads › Stage movement. Upserts the studio setting and refreshes every screen that moves stages. */
/** (pending modules S05) Settings › Lead management › Lead stages: what a stage asks for — written whole from a patch; Owners and Admins. */
export async function setLeadStageRules(patch: Partial<LeadStageRules>): Promise<LeadStageRules> {
  await assertRunsLeadSetup()   // (S44O — C6)
  { const lock = await requirePlan('custom_stages'); if (lock) throw new Error(lock.error) }   // (pending modules S19) Lead stage rules are Pro
  const next = parseLeadStageRules({ ...(await fetchLeadStageRules()), ...(patch && typeof patch === 'object' ? patch : {}) })
  const value = JSON.stringify(next)
  const now = new Date()
  await db.insert(settings).values({ key: LEAD_STAGE_RULES_KEY, value, updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/settings')
  revalidatePath('/leads', 'layout')
  return next
}

export async function setStageMovement(mode: StageMovement): Promise<void> {
  await assertRunsLeadSetup()   // (S44O — C6)
  const value = JSON.stringify(parseStageMovement(mode))
  const now = new Date()
  await db.insert(settings).values({ key: STAGE_MOVEMENT_KEY, value, updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/settings')
  revalidatePath('/leads')
}

/**
 * Settings › Leads › Quote approval. Upserts the studio setting and refreshes every screen that lists quote statuses —
 * the Quotes tab's row menu and filters, and the Overview QUOTES widget's track (a layout revalidate: the lead detail
 * routes are nested under /leads).
 */
export async function setQuoteApproval(mode: QuoteApproval): Promise<void> {
  await assertRunsStudio()
  { const lock = await requirePlan('internal_approvals'); if (lock) throw new Error(lock.error) }   // (pending modules S19) approvals are Pro
  const value = JSON.stringify(parseQuoteApproval(mode))
  const now = new Date()
  await db.insert(settings).values({ key: QUOTE_APPROVAL_KEY, value, updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/settings')
  revalidatePath('/leads', 'layout')
}

/** Settings › Leads › Template approval (REG-501). Refreshes the Company pages and the template editor's Publish. */
export async function setTemplateApproval(mode: TemplateApproval): Promise<void> {
  await assertRunsStudio()
  { const lock = await requirePlan('internal_approvals'); if (lock) throw new Error(lock.error) }   // (pending modules S19) approvals are Pro
  const value = JSON.stringify(parseTemplateApproval(mode))
  const now = new Date()
  await db.insert(settings).values({ key: TEMPLATE_APPROVAL_KEY, value, updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/settings')
  revalidatePath('/company', 'layout')
}

/** (REG-561) Settings › Quotes › Quote numbers: the pattern new quotes follow. Every list and editor prints numbers, so the leads layout refreshes. */
export async function setNumbering(n: Numbering): Promise<Numbering> {
  await assertRunsStudio()
  const parsed = parseNumbering(n)
  /* (UAT round 2026-11-01, row 522) a running number that starts again each month: a Next number typed now counts in this month — one left as it
     was keeps the month it was set for, so next month still starts at 1 */
  const was = await fetchNumbering()
  const month = monthStamp(new Date())
  const clean: Numbering = !parsed.monthly ? parsed : {
    ...parsed,
    nextMonth: parsed.next && (parsed.next !== was.next || !was.monthly) ? month : was.nextMonth,
    commercial: { ...parsed.commercial, nextMonth: parsed.commercial.next && (parsed.commercial.next !== was.commercial.next || !was.monthly) ? month : was.commercial.nextMonth ?? null },
  }
  const value = JSON.stringify(clean)
  const now = new Date()
  await db.insert(settings).values({ key: NUMBERING_KEY, value, updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/settings')
  revalidatePath('/leads', 'layout')
  return clean
}

/** (REG-561) Settings › Quotes › Trades: the managed list the Category column offers. */
export async function setTrades(trades: string[]): Promise<string[]> {
  await assertRunsStudio()
  const clean = parseTrades(trades)
  const value = JSON.stringify(clean)
  const now = new Date()
  await db.insert(settings).values({ key: TRADES_KEY, value, updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  // (REG-617) A removed trade takes its note with it — a section named like it would otherwise keep printing the note.
  const notes = await readTradeNotes()
  const keep = new Set(clean.map(tradeKey))
  if (Object.keys(notes).some((k) => !keep.has(k))) await writeTradeNotes(Object.fromEntries(Object.entries(notes).filter(([k]) => keep.has(k))))
  revalidatePath('/settings')
  revalidatePath('/quotes', 'layout')
  return clean
}

async function readTradeNotes(): Promise<Record<string, string>> {
  const [row] = await db.select().from(settings).where(eq(settings.key, TRADE_NOTES_KEY)).limit(1)
  if (!row) return {}
  try { return parseTradeNotes(JSON.parse(row.value)) } catch { return {} }
}
async function writeTradeNotes(notes: Record<string, string>) {
  const value = JSON.stringify(parseTradeNotes(notes))
  const now = new Date()
  await db.insert(settings).values({ key: TRADE_NOTES_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
}

/** (REG-617, parity Q-08) Settings › Quotes › Trades: the note a trade's section prints when the quote writes none of its own. Empty removes it. */
export async function setTradeNote(trade: string, note: string): Promise<Record<string, string>> {
  await assertRunsStudio()
  const key = tradeKey(trade)
  if (!key) return readTradeNotes()
  const notes = await readTradeNotes()
  const text = cleanTradeNote(note)   // (pending calls 2026-11-03, card c30) plain words, or the allowlist's HTML
  if (text) notes[key] = text; else delete notes[key]
  await writeTradeNotes(notes)
  revalidatePath('/settings')
  revalidatePath('/quotes', 'layout')
  revalidatePath('/templates', 'layout')
  revalidatePath('/company', 'layout')
  revalidatePath('/leads', 'layout')
  return parseTradeNotes(notes)
}

/** (REG-584 · 589 · 590) Settings › Quotes › the studio's rules, one key; a patch merges over what is set. */
export async function setQuoteRules(patch: Partial<QuoteRules>): Promise<QuoteRules> {   // (card p1-c2) `patch` is reassigned below: the list it names, checked
  await assertRunsStudio()
  if (patch && ('backupApproverId' in patch || 'backupApproverIds' in patch || 'approver' in patch)) { const lock = await requirePlan('internal_approvals'); if (lock) throw new Error(lock.error) }   // (pending modules S19) the backup approver is an approval's · (UAT round 2026-11-01, item 7) so is who approves
  if (patch && 'holdDownloads' in patch) { const lock = await requirePlan('internal_approvals'); if (lock) throw new Error(lock.error) }   // (the pending calls build 2026-11-03, card c26) an approval's rule
  const current = await fetchQuoteRules()
  /* (REG-646, settings parity Q-07 · E-108) A backup approver is an active member who is neither an Owner nor an Admin — the select's own rule, held here too.
     (card p1-c2) Several now: the list replaces the one id (a patch naming one id still works — the list of one); a member already on the list stays
     as they are (a deactivated one keeps their place, inert, until they are reactivated) — a new one must be eligible. */
  if ('backupApproverIds' in patch || 'backupApproverId' in patch) {
    const ids = backupIdsOf('backupApproverIds' in patch ? { backupApproverIds: patch.backupApproverIds ?? [] } : { backupApproverId: patch.backupApproverId })
    const added = ids.filter((id) => !current.backupApproverIds.includes(id))
    if (added.length) {
      const { members } = await import('@/lib/db/schema')
      const rows = await db.select({ id: members.id, role: members.role, isActive: members.isActive }).from(members).where(inArray(members.id, added))
      if (added.some((id) => { const m = rows.find((x) => x.id === id); return !m || !m.isActive || m.role === 'Owner' || m.role === 'Admin' })) throw new Error('not a backup approver')
    }
    patch = { ...patch, backupApproverIds: ids, backupApproverId: ids[0] ?? null }
  }
  const clean = parseQuoteRules({ ...current, ...patch })
  const value = JSON.stringify(clean)
  const now = new Date()
  await db.insert(settings).values({ key: QUOTE_RULES_KEY, value, updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/settings')
  revalidatePath('/quotes', 'layout')
  revalidatePath('/company', 'layout')
  return clean
}

/** (REG-645, settings parity Q-05) The studio's GST: whether the studio charges GST, and the rate a new line starts with.
    Quotes already written keep their lines' rates; the letterhead prints the studio's GST number only while it is registered.
    (one-home N-13) The registration is written from Company › Profile — the studio's own issuing entity's switch, saved with the company
    details — and the rate from Settings › Quotes & pricing; both into this one record (settings `studio`), which every reader reads unchanged. */
export async function setStudioGst(patch: { gstRegistered?: boolean; gstPct?: number }): Promise<Studio> {
  await assertRunsStudio()
  const current = await fetchStudio()
  const next = parseStudio({ ...current, ...(patch.gstRegistered === undefined ? {} : { gstRegistered: !!patch.gstRegistered }), ...(patch.gstPct === undefined ? {} : { gstPct: cleanGstPct(patch.gstPct) }) })
  const value = JSON.stringify(next)
  const now = new Date()
  await db.insert(settings).values({ key: STUDIO_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/settings')
  for (const p of ['/quotes', '/leads', '/company', '/templates', '/contracts']) revalidatePath(p, 'layout')
  return next
}

/** (REG-599) Settings › Leads › Lead sources: the whole list, written at once (add · reorder · retire · restore · remove). */
export async function setLeadSources(entries: LeadSourceEntry[]): Promise<LeadSourceEntry[]> {
  await assertRunsLeadSetup()   // (S44O — C6)
  const clean = parseLeadSources(entries)
  await db.insert(settings).values({ key: LEAD_SOURCES_KEY, value: JSON.stringify(clean), updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(clean), updatedAt: new Date() } })
  revalidatePath('/settings')
  revalidatePath('/leads', 'layout')   // the lead form's and the filters' pickers read the list
  return clean
}

/** (REG-601) Settings › Leads › Who sees leads. */
export async function setLeadVisibility(mode: LeadVisibility): Promise<void> {
  await assertRunsStudio()
  const clean = parseLeadVisibility(mode)
  await db.insert(settings).values({ key: LEAD_VISIBILITY_KEY, value: JSON.stringify(clean), updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(clean), updatedAt: new Date() } })
  revalidatePath('/settings')
  revalidatePath('/leads', 'layout')
  revalidatePath('/tasks')
}

/** (REG-607) Settings › Leads › Reasons: the Lost and On Hold lists, written at once (add · retire · restore · remove, a contact gate on a Lost reason). */
export async function setLeadReasons(next: LeadReasons): Promise<LeadReasons> {
  await assertRunsLeadSetup()   // (S44O — C6)
  const clean = parseLeadReasons(next)
  await db.insert(settings).values({ key: LEAD_REASONS_KEY, value: JSON.stringify(clean), updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(clean), updatedAt: new Date() } })
  revalidatePath('/settings')
  revalidatePath('/leads', 'layout')   // the On Hold / Lost dialogs read the lists
  return clean
}

/* (REG-612, parity Q-25) Settings › Leads › Custom fields — the list saved whole, as 1.0's `save_lead_custom_fields`: rows that left the
   list go (their values with them), the rest are written in the list's order. Owners and Admins only. */
export async function saveCustomFields(list: { id?: string | null; label: string; fieldType: string; options?: string[]; isRequired?: boolean; isActive?: boolean }[]): Promise<{ id: string; label: string }[]> {
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { runsStudio } = await import('@/lib/leads/assign-policy')
  const { leadCustomFields } = await import('@/lib/db/schema')
  const { isCustomFieldType, fieldNeedsOptions } = await import('@/lib/leads/custom-fields-model')
  const { randomUUID } = await import('node:crypto')
  const { eq, inArray, notInArray } = await import('drizzle-orm')
  const viewer = await fetchViewer()
  if (!runsStudio(viewer.role) && viewer.role !== 'Marketing') throw new Error('owners and admins only')   // (S44O — C6) the lead set-up is Marketing's too
  const rows = list.slice(0, 30).map((f, i) => {
    const fieldType = isCustomFieldType(f.fieldType) ? f.fieldType : 'text'
    const options = fieldNeedsOptions(fieldType) ? [...new Set((f.options ?? []).map((o) => o.trim()).filter(Boolean))].slice(0, 20) : []
    const label = f.label.trim().slice(0, 60)
    if (!label) throw new Error('label')
    if (fieldNeedsOptions(fieldType) && !options.length) throw new Error('options')
    return { id: f.id || randomUUID(), label, fieldType, options: options.length ? JSON.stringify(options) : null, isRequired: !!f.isRequired, orderIndex: i, isActive: f.isActive !== false }
  })
  const keep = rows.map((r) => r.id)
  await db.transaction(async (tx) => {
    if (keep.length) await tx.delete(leadCustomFields).where(notInArray(leadCustomFields.id, keep)); else await tx.delete(leadCustomFields)
    const existing = keep.length ? (await tx.select({ id: leadCustomFields.id }).from(leadCustomFields).where(inArray(leadCustomFields.id, keep))).map((r) => r.id) : []
    for (const r of rows) {
      if (existing.includes(r.id)) await tx.update(leadCustomFields).set({ label: r.label, fieldType: r.fieldType, options: r.options, isRequired: r.isRequired, orderIndex: r.orderIndex, isActive: r.isActive }).where(eq(leadCustomFields.id, r.id))
      else await tx.insert(leadCustomFields).values({ ...r, createdAt: new Date() })
    }
  })
  revalidatePath('/settings'); revalidatePath('/leads', 'layout')
  return rows.map((r) => ({ id: r.id, label: r.label }))
}

/* ── (REG-647, settings parity Q-09) Renaming a list's entry carries every record that holds the old name — 1.0 made a new row and left
   the leads, the logs and the price book on the old word (B-23, C-07). The order is the list's own, written whole by the setters above. */
const LIST_NAME = /^[^\x00-\x1f]{1,40}$/
async function renameIn<T extends { name: string }>(list: T[], from: string, to: string, /** (Cut 8 — rbi1-12) a trade already longer than 40 keeps its own length */ max = 40): Promise<T[]> {
  const name = to.trim().replace(/\s+/g, ' ')
  if (!LIST_NAME.test(name) && !(max > 40 && name.length <= max && /^[^\x00-\x1f]+$/.test(name))) throw new Error('name')
  if (list.some((x) => x.name !== from && x.name.toLowerCase() === name.toLowerCase())) throw new Error('taken')
  if (!list.some((x) => x.name === from)) throw new Error('not found')
  return list.map((x) => (x.name === from ? { ...x, name } : x))
}
/** A lead source renamed: the leads carrying it, and a webhook labelled with it, follow. */
export async function renameLeadSource(from: string, to: string): Promise<LeadSourceEntry[]> {
  await assertRunsLeadSetup()   // (S44O — C6)
  const { fetchLeadSources } = await import('@/lib/settings/queries')
  const next = await renameIn((await fetchLeadSources()).sources, from, to)
  const name = to.trim().replace(/\s+/g, ' ')
  const { leads } = await import('@/lib/db/schema')
  await db.update(leads).set({ source: name }).where(eq(leads.source, from))
  const { fetchLeadCapture, LEAD_CAPTURE_KEY } = await import('@/lib/settings/queries')
  const cap = await fetchLeadCapture()
  if (cap.webhooks.some((w) => w.label === from)) {
    const value = JSON.stringify({ ...cap, webhooks: cap.webhooks.map((w) => (w.label === from ? { ...w, label: name } : w)) })
    await db.insert(settings).values({ key: LEAD_CAPTURE_KEY, value, updatedAt: new Date() }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } })
  }
  const saved = await setLeadSources(next)
  revalidatePath('/company/integrations')
  return saved
}
/** A Lost or On Hold reason renamed — and a Lost reason's contact gate set or cleared: the parking logs that carry it follow. */
export async function editLeadReason(kind: 'lost' | 'hold', from: string, patch: { name?: string; minContacts?: number }): Promise<LeadReasons> {
  await assertRunsLeadSetup()   // (S44O — C6)
  const { fetchLeadReasons } = await import('@/lib/settings/queries')
  const cur = (await fetchLeadReasons()).reasons
  let list = cur[kind]
  if (patch.name !== undefined && patch.name.trim() !== from) list = await renameIn(list, from, patch.name)
  const name = patch.name !== undefined ? patch.name.trim().replace(/\s+/g, ' ') : from
  if (kind === 'lost' && patch.minContacts !== undefined) {
    const gate = Math.max(0, Math.min(20, Math.floor(Number(patch.minContacts) || 0)))
    list = list.map((r) => { if (r.name !== name) return r; const { minContacts: _drop, ...rest } = r; void _drop; return gate > 0 ? { ...rest, minContacts: gate } : rest })
  }
  if (name !== from) {
    const { stageLogs } = await import('@/lib/db/schema')
    const { sql, and } = await import('drizzle-orm')
    await db.update(stageLogs).set({ payload: sql`json_set(${stageLogs.payload}, '$.reason', ${name})` })
      .where(and(eq(stageLogs.toStage, kind === 'lost' ? 'Lost' : 'On Hold'), sql`json_extract(${stageLogs.payload}, '$.reason') = ${from}`))
  }
  return setLeadReasons({ ...cur, [kind]: list })
}
/** A trade renamed: the quote lines filed under it, the price book's items and its note follow. */
export async function renameTrade(from: string, to: string): Promise<{ trades: string[]; notes: Record<string, string>; /** (Yash's designs 2026-11-05 — found on the way #1) lines on signed or confirmed quotes that keep the old name */ kept: number }> {
  await assertRunsStudio()
  const { fetchTrades } = await import('@/lib/settings/queries')
  /* (Cut 8 2026-11-05 — Yash's condition on rbi1-12) a trade already named longer than 40 (1.0's names come across as they were) renames within its
     own length — unchanged or shorter saves, longer is refused, it is never cut short; a new name stays at 40 */
  const named = await renameIn((await fetchTrades()).trades.map((t) => ({ name: t })), from, to, Math.max(40, typeof from === 'string' ? from.trim().length : 0))
  const name = to.trim().replace(/\s+/g, ' ')
  const { quoteItems, priceBookItems, priceBookSections } = await import('@/lib/db/schema')
  const { sql } = await import('drizzle-orm')
  /* (REG-651, price book parity Q-07) Whatever the case it was typed in — and My Sections' lines, which carry the trade into every insert.
     (Yash's designs 2026-11-05 — found on the way #1, a bug fix against REG-4736; Yash's INV-116 safety rule) …except the lines of a signed or
     confirmed quote: the trade prints as their section band, and what the client agreed never changes after — they keep the old name, and the
     answer counts them so the snackbar can say so. */
  const { quotes } = await import('@/lib/db/schema')
  const { LINES_KEPT_STATUSES } = await import('@/lib/quotes/policy')
  const agreed = sql`${quoteItems.quoteId} IN (SELECT ${quotes.id} FROM ${quotes} WHERE ${quotes.status} IN (${sql.join(LINES_KEPT_STATUSES.map((x) => sql`${x}`), sql`, `)}))`
  const [keptRow] = await db.select({ n: sql<number>`count(*)` }).from(quoteItems).where(sql`lower(${quoteItems.category}) = lower(${from}) AND ${agreed}`)
  await db.update(quoteItems).set({ category: name }).where(sql`lower(${quoteItems.category}) = lower(${from}) AND NOT ${agreed}`)
  await db.update(priceBookItems).set({ category: name }).where(sql`lower(${priceBookItems.category}) = lower(${from})`)
  const same = (c: unknown) => typeof c === 'string' && c.trim().toLowerCase() === from.trim().toLowerCase()
  for (const sec of await db.select({ id: priceBookSections.id, linesJson: priceBookSections.linesJson }).from(priceBookSections)) {
    try {
      const body = JSON.parse(sec.linesJson) as { lines?: { category?: unknown }[]; subs?: { lines?: { category?: unknown }[] }[] }
      let hit = false
      for (const l of [...(body.lines ?? []), ...(body.subs ?? []).flatMap((g) => g.lines ?? [])]) if (same(l.category)) { l.category = name; hit = true }
      if (hit) await db.update(priceBookSections).set({ linesJson: JSON.stringify(body) }).where(eq(priceBookSections.id, sec.id))
    } catch { /* an unreadable section is left as it is */ }
  }
  /* (S45B · H-UHD-2) a contractor's trades and their places on projects follow the rename (the trades are the studio's one list) */
  {
    const { vendors, projectContractors } = await import('@/lib/db/schema')
    const { parseCrewTrades } = await import('@/lib/projects/contractors-model')
    await db.update(vendors).set({ trade: name }).where(sql`lower(${vendors.trade}) = lower(${from})`)
    await db.update(projectContractors).set({ trade: name }).where(sql`lower(${projectContractors.trade}) = lower(${from})`)
    for (const v of await db.select({ id: vendors.id, tradesJson: vendors.tradesJson }).from(vendors).where(sql`${vendors.tradesJson} IS NOT NULL`)) {
      const list = parseCrewTrades(v.tradesJson)
      if (list.some(same)) await db.update(vendors).set({ tradesJson: JSON.stringify(parseCrewTrades(list.map((t) => (same(t) ? name : t)))) }).where(eq(vendors.id, v.id))
    }
    revalidatePath('/projects', 'layout'); revalidatePath('/company/finance', 'layout')
  }
  const notes = await readTradeNotes()
  if (tradeKey(from) !== tradeKey(name) && notes[tradeKey(from)]) { notes[tradeKey(name)] = notes[tradeKey(from)]!; delete notes[tradeKey(from)]; await writeTradeNotes(notes) }
  /* (UAT round 2026-11-01 — item 6b) the trade's default markup goes with its name, as its note does */
  { const { readAllTradeMarkups, writeTradeMarkups } = await import('@/lib/settings/trade-markups'); const m = await readAllTradeMarkups(); if (tradeKey(from) !== tradeKey(name) && typeof m[tradeKey(from)] === 'number') { m[tradeKey(name)] = m[tradeKey(from)]!; delete m[tradeKey(from)]; await writeTradeMarkups(m) } }
  /* (sub-categories 2026-11-04) …and its sub-categories, as 1.0's category kept its list through a rename (it held it by id) */
  { const { readTradeSubs, writeTradeSubs } = await import('@/lib/settings/trade-subcategories'); const s = await readTradeSubs(); const list = s[tradeKey(from)]; if (tradeKey(from) !== tradeKey(name) && list) { s[tradeKey(name)] = [...(s[tradeKey(name)] ?? []), ...list]; delete s[tradeKey(from)]; await writeTradeSubs(s) } }
  const trades = await setTrades(named.map((x) => x.name))
  revalidatePath('/company/price-book'); revalidatePath('/leads', 'layout')
  return { trades, notes: parseTradeNotes(await readTradeNotes()), kept: Number(keptRow?.n ?? 0) }
}

/** (REG-651, price book parity Q-07) Categories an import brings that the studio doesn't list join its trades — said on the import's
    preview; the list is written whole (the derived list first when it was never saved). Owners and Admins only, like every setter. */
export async function addTrades(names: string[]): Promise<string[]> {
  await assertRunsStudio()
  const { fetchTrades } = await import('@/lib/settings/queries')
  const cur = (await fetchTrades()).trades
  const have = new Set(cur.map((t) => t.toLowerCase()))
  const add = [...new Set(names.map((n) => n.trim().replace(/\s+/g, ' ')).filter((n) => n && !have.has(n.toLowerCase())))]
  return add.length ? setTrades([...cur, ...add]) : cur
}

/** (REG-921, Projects round 1) Settings › Projects › Project numbers — the pattern new projects take (the quotes' numbering model). */
export async function setProjectNumbering(n: unknown): Promise<import('@/lib/projects/model').ProjectNumbering | { error: string }> {
  /* (fix-E, E-30) a refusal is the rule in words — the house `{ error }` — where a throw read "please try again" */
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { runsStudio } = await import('@/lib/leads/assign-policy')
  if (!runsStudio((await fetchViewer()).role)) { const { SETTINGS_RULE } = await import('@/lib/projects/handover-model'); return { error: SETTINGS_RULE } }
  const { parseProjectNumbering, PROJECT_NUMBERING_KEY } = await import('@/lib/projects/model')
  const clean = parseProjectNumbering(n)
  const value = JSON.stringify(clean)
  const now = new Date()
  await db.insert(settings).values({ key: PROJECT_NUMBERING_KEY, value, updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/settings')
  return clean
}

/**
 * (pending modules S03 — Settings › Quotes & pricing › Contracts, the target of the Contracts list's "Contracts Settings") How long a
 * contract's signing link stays open after each send or reminder: 7 days (1.0's, the default) · 14 · 30. Links already out keep the day
 * they were given; the next send or reminder uses the new length. Owners and Admins only.
 */
export async function setContractRules(rules: { linkDays: number }): Promise<{ linkDays: number } | { error: string }> {
  try { await assertRunsStudio() } catch { return { error: 'Only an Owner or an Admin changes the studio’s settings' } }
  const { CONTRACT_RULES_KEY, parseContractRules } = await import('@/lib/contracts/link')
  const next = parseContractRules(rules)
  const value = JSON.stringify(next), now = new Date()
  await db.insert(settings).values({ key: CONTRACT_RULES_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/settings'); revalidatePath('/contracts')
  return next
}

/**
 * (pending modules S41b-1 — 1.0's Cost & Margin Visibility, `PUT /api/studio-config/cost-visibility`) Settings › Roles & access › Who sees costs
 * and margins: one role's switch, merged into the stored value. The Owner's alone (1.0: "the API refuses non-owner saves") — anyone else is
 * answered with the rule. Every page that shows a cost reads the setting on its next request, so the paths below are refreshed whole.
 */
export async function setCostVisibility(patch: { role: string; on: boolean }): Promise<{ visibility: import('@/lib/settings/cost-visibility').CostVisibility } | { error: string }> {
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { changesCostVisibility, COST_ROLES, COST_VISIBILITY_KEY, COST_VISIBILITY_RULE, storedCostVisibility } = await import('@/lib/settings/cost-visibility')
  const { fetchCostVisibility } = await import('@/lib/settings/queries')
  if (!changesCostVisibility((await fetchViewer()).role)) return { error: COST_VISIBILITY_RULE }
  const role = (COST_ROLES as readonly string[]).find((r) => r === patch?.role) as (typeof COST_ROLES)[number] | undefined
  if (!role || typeof patch?.on !== 'boolean') return { error: 'Pick a role and whether it sees costs' }
  const next = { ...(await fetchCostVisibility()), [role]: patch.on }
  const value = JSON.stringify(storedCostVisibility(next))
  const now = new Date()
  await db.insert(settings).values({ key: COST_VISIBILITY_KEY, value, updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/', 'layout')   // every quote, the price book, Finance, Reports, the Dashboard — each reads the switch on its next request
  return { visibility: next }
}

/* ── (S44I — M9, UAT rows 350 · 325; as recommended, his ask 2026-10-15) Settings › Quotes & pricing › Units — the Trades card's rules ── */
/** The studio's unit list, written whole (add · remove · move). Owners and Admins only, as every setter here. */
export async function setUnits(units: string[]): Promise<string[]> {
  await assertRunsStudio()
  const { UNITS_KEY, parseUnits } = await import('@/lib/settings/units')
  const clean = parseUnits(units)
  const value = JSON.stringify(clean)
  const now = new Date()
  await db.insert(settings).values({ key: UNITS_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/settings'); revalidatePath('/quotes', 'layout'); revalidatePath('/company/price-book', 'layout')
  return clean
}
/** (S44I — M9, with S44P's "New category…" as the pattern: `addTrade` in ./trades-actions.ts) "New unit…" at the foot of the Price book item
    dialog's Unit list: the name joins the studio's units — said back with the list, or the rule that refused it (`{ error }`, the house rule). */
export async function addUnit(typed: string): Promise<{ units: string[]; name: string } | { error: string }> {
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { runsStudio } = await import('@/lib/leads/assign-policy')
  const { UNITS_FULL, UNITS_MAX, UNITS_RULE } = await import('@/lib/settings/units')
  const { listedAs } = await import('@/lib/settings/trades')
  const { fetchUnits } = await import('@/lib/settings/queries')
  if (!runsStudio((await fetchViewer()).role)) return { error: UNITS_RULE }
  const name = (typeof typed === 'string' ? typed : '').trim().replace(/\s+/g, ' ')
  if (!name) return { error: 'A unit needs a name' }
  if (!/^[^\x00-\x1f]{1,40}$/.test(name)) return { error: 'A unit takes up to 40 letters' }
  const cur = (await fetchUnits()).units
  const taken = listedAs(cur, name); if (taken) return { error: taken }
  if (cur.length >= UNITS_MAX) return { error: UNITS_FULL }
  const units = await setUnits([...cur, name])
  return { units, name }
}
/** A unit renamed: the quote lines that carry it (any case), the Price book's items and My Sections' lines follow — as a trade's do (REG-647).
    Refused as `{ error }` when another unit already has the name. */
export async function renameUnit(from: string, to: string): Promise<{ units: string[] } | { error: string }> {
  await assertRunsStudio()
  const { fetchUnits } = await import('@/lib/settings/queries')
  const name = to.trim().replace(/\s+/g, ' ')
  const cur = (await fetchUnits()).units
  const { listedAs } = await import('@/lib/settings/trades')   // (S44P — M14) one wording for a name already in a list
  const other = listedAs(cur, name, from)
  if (other) return { error: other }
  let named: { name: string }[]
  try { named = await renameIn(cur.map((u) => ({ name: u })), from, name) } catch { return { error: 'A unit takes up to 40 letters' } }
  const { quoteItems, priceBookItems, priceBookSections } = await import('@/lib/db/schema')
  const { sql } = await import('drizzle-orm')
  await db.update(quoteItems).set({ unit: name }).where(sql`lower(${quoteItems.unit}) = lower(${from})`)
  await db.update(priceBookItems).set({ unit: name }).where(sql`lower(${priceBookItems.unit}) = lower(${from})`)
  const same = (u: unknown) => typeof u === 'string' && u.trim().toLowerCase() === from.trim().toLowerCase()
  for (const sec of await db.select({ id: priceBookSections.id, linesJson: priceBookSections.linesJson }).from(priceBookSections)) {
    try {
      const body = JSON.parse(sec.linesJson) as { lines?: { unit?: unknown }[]; subs?: { lines?: { unit?: unknown }[] }[] }
      let hit = false
      for (const l of [...(body.lines ?? []), ...(body.subs ?? []).flatMap((g) => g.lines ?? [])]) if (same(l.unit)) { l.unit = name; hit = true }
      if (hit) await db.update(priceBookSections).set({ linesJson: JSON.stringify(body) }).where(eq(priceBookSections.id, sec.id))
    } catch { /* an unreadable section is left as it is */ }
  }
  const units = await setUnits(named.map((x) => x.name))
  revalidatePath('/leads', 'layout')
  return { units }
}

/**
 * (UAT round 2026-11-01, wave C — item 1: rows 412 · 614 · 615 · 499, Urban Home's Q-N5; his answer a) Settings › Quotes & pricing › Two grades:
 * whether a quote may offer two grades, their names, what they grade and the trades they apply to. Owners and Admins set it. A quote already
 * offering two grades keeps what it took — the rule reaches quotes when *Offer two grades* is next switched on. Answers the rule as kept, or the
 * one that refused it (`{ error }`).
 */
export async function setTwoGrades(rule: import('@/lib/quotes/grades').TwoGradesRule): Promise<import('@/lib/quotes/grades').TwoGradesRule | { error: string }> {
  try { await assertRunsStudio() } catch { return { error: 'Only an Owner or an Admin changes the studio’s settings' } }
  const { parseTwoGrades, twoGradesProblem } = await import('@/lib/quotes/grades')
  const clean = parseTwoGrades(rule)
  const problem = twoGradesProblem(clean)
  if (problem) return { error: problem }
  const { writeTwoGrades } = await import('@/lib/quotes/grades-server')
  await writeTwoGrades(clean)
  revalidatePath('/settings'); revalidatePath('/quotes', 'layout')
  return clean
}

/* ── (the pending calls build 2026-11-03, cards p1-b1 · c02-pages — his "As recommended"; REVERSES REG-1824, the roles editor his Q-40 held)
   Settings › Roles & access › What each role can do as the editor, and a member's own exceptions on Company › Members. Only an Owner changes
   them (the card: "The same table becomes the editor, for Owners"); a box the app can't allow is refused here in the same words the page
   rests it with (lib/settings/role-editor.ts `restReason`). Every write keeps only a difference from the app's rule, answers what it replaced
   for the snackbar's Undo, and puts the fresh table in place for this request (every gate reads it through lib/settings/role-resolve.ts). ── */
type RoleRefusal = { error: string }
const ROLES_RULE = 'Only an Owner changes what each role can do'   // invented copy
const ROLE_GONE = 'That role isn’t there any more'   // invented copy
const OWNER_KEEPS = 'The Owner keeps everything.'   // the card's words (lib/settings/role-editor.ts REST.owner)
async function ownerOnly(): Promise<{ id: string } | RoleRefusal> {
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const v = await fetchViewer()
  return v.role === 'Owner' ? { id: v.id } : { error: ROLES_RULE }
}
/** The row as the app ships it and whether a role standing on `base` may have its box ticked — null when it may. */
async function tickable(base: import('@/lib/settings/role-resolve').BuiltinRole, key: string): Promise<string | null> {
  const [{ fetchStudioRules }, { builtinRows, restReason }] = await Promise.all([import('@/lib/settings/role-data'), import('@/lib/settings/role-editor')])
  const rules = await fetchStudioRules()
  const rows = builtinRows(rules)
  const row = rows.find((r) => r.key === key)
  if (!row) return 'That action isn’t on the list any more'   // invented copy
  return restReason(row, base, rules, new Map(rows.map((r) => [r.key, r])))
}
async function roleTableNow() { return (await import('@/lib/settings/role-table')).loadRoleTable() }
async function roleTableChanged() { await (await import('@/lib/settings/role-table')).refreshRoleTable(); revalidatePath('/', 'layout') }   // every page's gate reads it
/** The column a key names: a built-in role (never the Owner) or one of the studio's roles. */
async function columnOf(roleKey: string): Promise<{ key: string; base: import('@/lib/settings/role-resolve').BuiltinRole; name: string } | null> {
  const { isBuiltinRole } = await import('@/lib/settings/role-resolve')
  if (isBuiltinRole(roleKey)) return roleKey === 'Owner' ? null : { key: roleKey, base: roleKey, name: roleKey }
  const t = await roleTableNow()
  const r = t.roles.find((x) => x.id === roleKey)
  return r ? { key: r.id, base: r.base, name: r.name } : null
}

/** A role's box: `allowed` true / false stores a difference from the app's rule, null puts the rule back. Answers what it replaced. */
export async function setRoleTick(input: { role: string; key: string; allowed: boolean | null }): Promise<{ previous: boolean | null } | RoleRefusal> {
  const me = await ownerOnly(); if ('error' in me) return me
  if (input?.role === 'Owner') return { error: OWNER_KEEPS }
  const col = await columnOf(String(input?.role ?? ''))
  if (!col) return { error: ROLE_GONE }
  const key = String(input?.key ?? '')
  const no = await tickable(col.base, key); if (no) return { error: no }
  const allowed = input?.allowed === true ? true : input?.allowed === false ? false : null
  const { rolePermissions } = await import('@/lib/db/schema')
  const { and } = await import('drizzle-orm')
  const [was] = await db.select({ allowed: rolePermissions.allowed }).from(rolePermissions).where(and(eq(rolePermissions.roleKey, col.key), eq(rolePermissions.permKey, key)))
  const now = new Date()
  if (allowed === null) await db.delete(rolePermissions).where(and(eq(rolePermissions.roleKey, col.key), eq(rolePermissions.permKey, key)))
  else await db.insert(rolePermissions).values({ id: `${col.key}:${key}`, roleKey: col.key, permKey: key, allowed, updatedBy: me.id, updatedAt: now })
    .onConflictDoUpdate({ target: [rolePermissions.roleKey, rolePermissions.permKey], set: { allowed, updatedBy: me.id, updatedAt: now } })
  await roleTableChanged()
  return { previous: was ? was.allowed : null }
}

/** Put back the app's rules for a whole column — answers the ticks it held, for Undo (`restoreRoleTicks`). */
export async function resetRoleTicks(role: string): Promise<{ previous: Record<string, boolean> } | RoleRefusal> {
  const me = await ownerOnly(); if ('error' in me) return me
  const col = await columnOf(String(role ?? '')); if (!col) return { error: ROLE_GONE }
  const t = await roleTableNow()
  const previous = { ...(t.grants[col.key] ?? {}) }
  const { rolePermissions } = await import('@/lib/db/schema')
  await db.delete(rolePermissions).where(eq(rolePermissions.roleKey, col.key))
  await roleTableChanged()
  return { previous }
}
/** The Undo of a reset: the column's ticks back as they were (only the boxes an Owner may still tick). */
export async function restoreRoleTicks(role: string, ticks: Record<string, boolean>): Promise<{ ok: true } | RoleRefusal> {
  const me = await ownerOnly(); if ('error' in me) return me
  const col = await columnOf(String(role ?? '')); if (!col) return { error: ROLE_GONE }
  const { rolePermissions } = await import('@/lib/db/schema')
  const now = new Date()
  for (const [key, allowed] of Object.entries(ticks && typeof ticks === 'object' ? ticks : {})) {
    if (typeof allowed !== 'boolean' || await tickable(col.base, key)) continue
    await db.insert(rolePermissions).values({ id: `${col.key}:${key}`, roleKey: col.key, permKey: key, allowed, updatedBy: me.id, updatedAt: now })
      .onConflictDoUpdate({ target: [rolePermissions.roleKey, rolePermissions.permKey], set: { allowed, updatedBy: me.id, updatedAt: now } })
  }
  await roleTableChanged()
  return { ok: true }
}

/** New role: a copy of another role (never the Owner's) under its own name — it starts with that role's ticks. */
export async function createStudioRole(input: { name: string; copyFrom: string; id?: string }): Promise<{ role: import('@/lib/settings/role-resolve').CustomRole } | RoleRefusal> {
  const me = await ownerOnly(); if ('error' in me) return me
  const { roleNameProblem } = await import('@/lib/settings/role-editor')
  const t = await roleTableNow()
  const name = String(input?.name ?? '').trim().replace(/\s+/g, ' ')
  if (!name) return { error: 'Give the role a name' }   // invented copy
  const problem = roleNameProblem(name, t.roles); if (problem) return { error: problem }
  const from = await columnOf(String(input?.copyFrom ?? ''))
  if (!from) return { error: 'Pick a role to copy' }   // invented copy
  const { newId } = await import('@/lib/uid')
  const { studioRoles, rolePermissions } = await import('@/lib/db/schema')
  const id = typeof input?.id === 'string' && /^role-[\w-]{4,40}$/.test(input.id) && !t.roles.some((r) => r.id === input.id) ? input.id : `role-${newId()}`
  const now = new Date()
  await db.insert(studioRoles).values({ id, name, baseRole: from.base, copiedFrom: from.key, createdBy: me.id, createdAt: now, updatedAt: now })
  const ticks = Object.entries(t.grants[from.key] ?? {})
  if (ticks.length) await db.insert(rolePermissions).values(ticks.map(([key, allowed]) => ({ id: `${id}:${key}`, roleKey: id, permKey: key, allowed, updatedBy: me.id, updatedAt: now })))
  await roleTableChanged()
  return { role: { id, name, base: from.base, copiedFrom: from.key } }
}
export async function renameStudioRole(id: string, name: string): Promise<{ previous: string } | RoleRefusal> {
  const me = await ownerOnly(); if ('error' in me) return me
  const { roleNameProblem } = await import('@/lib/settings/role-editor')
  const t = await roleTableNow()
  const r = t.roles.find((x) => x.id === id); if (!r) return { error: ROLE_GONE }
  const clean = String(name ?? '').trim().replace(/\s+/g, ' ')
  if (!clean) return { error: 'Give the role a name' }
  const problem = roleNameProblem(clean, t.roles, id); if (problem) return { error: problem }
  const { studioRoles } = await import('@/lib/db/schema')
  await db.update(studioRoles).set({ name: clean, updatedAt: new Date() }).where(eq(studioRoles.id, id))
  await roleTableChanged()
  return { previous: r.name }
}
/** A studio role goes while nobody holds it — answers it whole for Undo (`restoreStudioRole`). */
export type DeletedStudioRole = { role: import('@/lib/settings/role-resolve').CustomRole; ticks: Record<string, boolean> }
export async function deleteStudioRole(id: string): Promise<DeletedStudioRole | RoleRefusal> {
  const me = await ownerOnly(); if ('error' in me) return me
  const t = await roleTableNow()
  const r = t.roles.find((x) => x.id === id); if (!r) return { error: ROLE_GONE }
  const { members, studioRoles, rolePermissions } = await import('@/lib/db/schema')
  const held = await db.select({ id: members.id }).from(members).where(eq(members.customRoleId, id))
  if (held.length) return { error: `${held.length === 1 ? 'A member holds' : `${held.length} members hold`} it — give ${held.length === 1 ? 'them' : 'each'} another role first` }   // invented copy
  const ticks = { ...(t.grants[id] ?? {}) }
  await db.delete(rolePermissions).where(eq(rolePermissions.roleKey, id))
  await db.delete(studioRoles).where(eq(studioRoles.id, id))
  await roleTableChanged()
  return { role: r, ticks }
}
export async function restoreStudioRole(gone: DeletedStudioRole): Promise<{ ok: true } | RoleRefusal> {
  const me = await ownerOnly(); if ('error' in me) return me
  const r = gone?.role
  const { isBuiltinRole } = await import('@/lib/settings/role-resolve')
  if (!r || typeof r.id !== 'string' || !/^role-/.test(r.id) || !isBuiltinRole(r.base) || r.base === 'Owner') return { error: ROLE_GONE }
  const { roleNameProblem } = await import('@/lib/settings/role-editor')
  const t = await roleTableNow()
  if (t.roles.some((x) => x.id === r.id)) return { ok: true }
  const problem = roleNameProblem(r.name, t.roles); if (problem) return { error: problem }
  const { studioRoles, rolePermissions } = await import('@/lib/db/schema')
  const now = new Date()
  await db.insert(studioRoles).values({ id: r.id, name: r.name, baseRole: r.base, copiedFrom: r.copiedFrom ?? null, createdBy: me.id, createdAt: now, updatedAt: now })
  const ticks = Object.entries(gone.ticks && typeof gone.ticks === 'object' ? gone.ticks : {}).filter(([, v]) => typeof v === 'boolean')
  if (ticks.length) await db.insert(rolePermissions).values(ticks.map(([key, allowed]) => ({ id: `${r.id}:${key}`, roleKey: r.id, permKey: key, allowed, updatedBy: me.id, updatedAt: now })))
  await roleTableChanged()
  return { ok: true }
}

/** One member's exception: true / false stores a difference from their role's box, null puts their role's back. Never an Owner's. */
export async function setMemberException(input: { memberId: string; key: string; allowed: boolean | null }): Promise<{ previous: boolean | null } | RoleRefusal> {
  const me = await ownerOnly(); if ('error' in me) return me
  const { members, memberPermissionExceptions } = await import('@/lib/db/schema')
  const { and } = await import('drizzle-orm')
  const memberId = String(input?.memberId ?? '')
  const [m] = await db.select({ id: members.id, role: members.role }).from(members).where(eq(members.id, memberId))
  if (!m) return { error: 'Member not found' }
  const { isBuiltinRole } = await import('@/lib/settings/role-resolve')
  if (!isBuiltinRole(m.role) || m.role === 'Owner') return { error: OWNER_KEEPS }
  const key = String(input?.key ?? '')
  const no = await tickable(m.role, key); if (no) return { error: no }
  const allowed = input?.allowed === true ? true : input?.allowed === false ? false : null
  const [was] = await db.select({ allowed: memberPermissionExceptions.allowed }).from(memberPermissionExceptions).where(and(eq(memberPermissionExceptions.memberId, memberId), eq(memberPermissionExceptions.permKey, key)))
  const now = new Date()
  if (allowed === null) await db.delete(memberPermissionExceptions).where(and(eq(memberPermissionExceptions.memberId, memberId), eq(memberPermissionExceptions.permKey, key)))
  else await db.insert(memberPermissionExceptions).values({ id: `${memberId}:${key}`, memberId, permKey: key, allowed, updatedBy: me.id, updatedAt: now })
    .onConflictDoUpdate({ target: [memberPermissionExceptions.memberId, memberPermissionExceptions.permKey], set: { allowed, updatedBy: me.id, updatedAt: now } })
  await roleTableChanged()
  revalidatePath('/company/members')
  return { previous: was ? was.allowed : null }
}

/** Company › Members' Role menu: a built-in role (Company › Members' own `setMemberRole`, then no studio role) or one of the studio's roles (its
    built-in role through the same rule, then the studio role). Owners and Admins, as every role change. */
export async function setMemberStudioRole(memberId: string, roleKey: string): Promise<{ ok: true } | RoleRefusal> {
  const { setMemberRole } = await import('@/app/company/members-actions')
  const { isBuiltinRole } = await import('@/lib/settings/role-resolve')
  const { members } = await import('@/lib/db/schema')
  const key = String(roleKey ?? '')
  const t = await roleTableNow()
  const custom = isBuiltinRole(key) ? null : t.roles.find((r) => r.id === key) ?? null
  if (!custom && !isBuiltinRole(key)) return { error: ROLE_GONE }
  const r = await setMemberRole(String(memberId ?? ''), custom ? custom.base : (key as import('@/lib/settings/role-resolve').BuiltinRole))
  if (r && 'error' in r) return { error: r.error }
  await db.update(members).set({ customRoleId: custom ? custom.id : null }).where(eq(members.id, String(memberId ?? '')))
  await roleTableChanged()
  revalidatePath('/company/members')
  return { ok: true }
}
