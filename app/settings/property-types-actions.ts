'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { importRows, leads, memberPortfolioProjects, members, priceBookSections, quotes, settings } from '@/lib/db/schema'
import { fetchPropertyTypes, fetchPropertyTypeUsage, PROPERTY_TYPES_KEY } from '@/lib/settings/queries'
import { PROPERTY_TYPE_GROUPS } from '@/lib/leads/enums'
import { PROPERTY_TYPES_RULE, PROPERTY_TYPE_NAME_MAX, inUseRefusal, parsePropertyTypes, type PropertyTypeEntry } from '@/lib/leads/property-types'
import { listedAs } from '@/lib/settings/trades'

/*
 * (UAT round 2026-11-02, row 655 — Urban Home's "add their own options from the backend settings … a self-serve option would be best") Settings
 * › Lead management › Property types' writes, as Lead sources' are (REG-599 · REG-647): the list written whole (add · reorder · a kind ·
 * retire · restore · remove), and a rename that carries every record holding the name. Owners, Admins and Marketing (the lead set-up, S44O
 * C6); a refusal answers its rule as `{ error }`. Every page reads the list through the shell (`PropertyTypesProvider`), so a write refreshes
 * them all.
 */

type Refusal = { error: string }
const HOUSE: readonly string[] = PROPERTY_TYPE_GROUPS.flat()
const LIST_NAME = /^[^\x00-\x1f]{1,40}$/

async function refusal(): Promise<string | null> {
  const { fetchViewer } = await import('@/lib/leads/visibility')
  const { runsLeadSetup } = await import('@/lib/settings/roles')
  return runsLeadSetup((await fetchViewer()).role) ? null : PROPERTY_TYPES_RULE
}
async function write(list: PropertyTypeEntry[]): Promise<PropertyTypeEntry[]> {
  const clean = parsePropertyTypes(list)
  const value = JSON.stringify(clean), now = new Date()
  await db.insert(settings).values({ key: PROPERTY_TYPES_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  /* every picker reads the list from the shell (the lead form, Filters, the quote's General info, New project, the Price book's sections,
     a portfolio work, a member's preferences, Reports) — refresh them all */
  revalidatePath('/', 'layout')
  return clean
}

/** The whole list, written at once. A type that any record still carries can't be removed — it is retired instead (the card offers that). */
export async function savePropertyTypes(entries: PropertyTypeEntry[]): Promise<PropertyTypeEntry[] | Refusal> {
  { const no = await refusal(); if (no) return { error: no } }
  const next = parsePropertyTypes(entries)
  const cur = (await fetchPropertyTypes()).types
  const gone = cur.filter((t) => !next.some((x) => x.name === t.name)).map((t) => t.name)
  if (gone.length) {
    const used = await fetchPropertyTypeUsage()
    const busy = gone.find((n) => (used[n] ?? 0) > 0)
    if (busy) return { error: inUseRefusal(busy) }
  }
  return write(next)
}

/**
 * A type renamed: the leads (deleted ones too — they can come back), the quotes, the Price book's sections, the portfolio works, the members'
 * lead preferences and the rows an import still holds for review follow — so the listing, the filters, the reports and the papers read the
 * new name. A house type keeps what it stood for (`seed`), so a sheet's "4rm HDB" still lands on the studio's own name.
 */
export async function renamePropertyType(from: string, to: string): Promise<PropertyTypeEntry[] | Refusal> {
  { const no = await refusal(); if (no) return { error: no } }
  const name = (typeof to === 'string' ? to : '').trim().replace(/\s+/g, ' ')
  if (!LIST_NAME.test(name) || name.length > PROPERTY_TYPE_NAME_MAX) return { error: 'Give the type a name of up to 40 characters' }
  const cur = (await fetchPropertyTypes()).types
  const at = cur.findIndex((t) => t.name === from)
  if (at < 0) return { error: 'That type is gone from the list — reload to see the types as they are' }
  if (name === from) return cur
  { const said = listedAs(cur.map((t) => t.name), name, from); if (said) return { error: said } }
  const next = cur.map((t, i) => (i === at ? { ...t, name, ...(!t.seed && HOUSE.includes(from) ? { seed: from } : {}) } : t))
  if (next[at]!.seed === name) delete next[at]!.seed   // renamed back to the house name it stood for
  await db.transaction(async (tx) => {
    await tx.update(leads).set({ propertyType: name }).where(eq(leads.propertyType, from))
    await tx.update(quotes).set({ propertyType: name }).where(eq(quotes.propertyType, from))
    await tx.update(priceBookSections).set({ propertyType: name }).where(eq(priceBookSections.propertyType, from))
    await tx.update(memberPortfolioProjects).set({ propertyType: name }).where(eq(memberPortfolioProjects.propertyType, from))
    /* a member's lead preferences name the type among their Property type values */
    for (const m of await tx.select({ id: members.id, prefs: members.leadPreferences }).from(members).where(sql`${members.leadPreferences} like ${`%${from.replace(/[%_]/g, '')}%`}`)) {
      try {
        const o = JSON.parse(m.prefs ?? '{}') as { propertyType?: { values?: unknown[] } }
        const vals = o.propertyType?.values
        if (Array.isArray(vals) && vals.includes(from)) {
          o.propertyType!.values = [...new Set(vals.map((v) => (v === from ? name : v)))]
          await tx.update(members).set({ leadPreferences: JSON.stringify(o) }).where(eq(members.id, m.id))
        }
      } catch { /* an unreadable preference is left as it is */ }
    }
    /* rows an import holds for review land on the new name when approved */
    await tx.update(importRows).set({ data: sql`json_set(${importRows.data}, '$."Property Type"', ${name})` })
      .where(and(inArray(importRows.status, ['pending', 'duplicate']), sql`json_extract(${importRows.data}, '$."Property Type"') = ${from}`))
  })
  return write(next)
}
