/**
 * A quote's Project Ref # and validity, derived from its records (REG-403; General Info 1273:29296 shows "HDB/20261109/001"
 * and "8/11/2026"): the property's family / the day the quote was written / its sequence among that day's quotes, and 30 days
 * of validity — the studio's own term (the seeded terms say 30 days).
 */
import { isCommercialType } from '@/lib/leads/enums'
import { wallOf } from '@/lib/format'

export const VALIDITY_DAYS = 30

/** (UAT round 2026-11-02, row 655) `types` = the studio's property types: a type it calls commercial work is COMM whatever its name; the rest
    read by their words, as before (a studio's own home type with none of them is PROJ). */
export function propertyFamily(propertyType: string | null | undefined, types?: readonly { name: string; kind: string }[] | null): string {
  if (isCommercialType(propertyType, types)) return 'COMM'
  const t = (propertyType ?? '').toLowerCase()
  if (t.startsWith('hdb')) return 'HDB'
  if (t.startsWith('bto')) return 'BTO'
  if (t.startsWith('executive condo')) return 'EC'
  if (t.startsWith('condo') || t.startsWith('penthouse')) return 'CONDO'
  if (t.startsWith('landed')) return 'LANDED'
  return 'PROJ'
}

/** "HDB/20261109/001": family / yyyymmdd / a three-digit sequence for that day. */
export function projectRef(propertyType: string | null | undefined, createdAt: Date, seq: number, types?: readonly { name: string; kind: string }[] | null): string {
  const w = wallOf(createdAt)   // (Vicky's fixes 2026-11-26 — one clock) the studio's date, on any host's clock; the ref's form unchanged
  const y = w.year, m = String(w.month + 1).padStart(2, '0'), d = String(w.day).padStart(2, '0')
  return `${propertyFamily(propertyType, types)}/${y}${m}${d}/${String(Math.max(1, seq)).padStart(3, '0')}`
}

export function validUntil(createdAt: Date): Date {
  return new Date(createdAt.getTime() + VALIDITY_DAYS * 86_400_000)
}
