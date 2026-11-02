/**
 * (UAT round 2026-11-02, row 655 — Urban Home: "The property-type options in Lead info are limited … don't include 'Others', so leads like
 * resale condos or commercial projects can't be recorded anywhere. The studio would like to add their own options from the backend settings")
 * The studio's own property types — Settings › Lead management › Property types, built as Lead sources are (REG-599 · REG-647): add · rename
 * (every record that holds the name follows) · retire (kept on the leads that have it, out of the pickers) · remove one no lead has. Each type
 * says what kind of work it is — **a home** or **commercial work** — which is what the lead form (the company and its UEN), the quote numbers'
 * commercial sequence (REG-586) and the papers' company lines (S42 B-05) read; before, they read the words "Commercial — …" in the name.
 * The house list (lib/leads/enums.ts PROPERTY_TYPE_GROUPS, the mock's) is the seed and what a studio that never saved one keeps.
 * Pure and client-safe: the server reads the list (lib/settings/queries.ts `fetchPropertyTypes`), the pages hand it to the browser
 * (components/leads/property-types-context.tsx `usePropertyTypes`).
 */
import { PROPERTY_TYPE_GROUPS } from './enums'

export type PropertyKind = 'home' | 'commercial'
/** The two kinds, as the Settings card and its dialog word them (invented copy). */
export const PROPERTY_KINDS: { key: PropertyKind; label: string }[] = [{ key: 'home', label: 'A home' }, { key: 'commercial', label: 'Commercial work' }]
export const kindLabel = (k: PropertyKind) => PROPERTY_KINDS.find((x) => x.key === k)?.label ?? 'A home'

export type PropertyTypeEntry = {
  name: string
  /** Out of the pickers; the leads, quotes and sections that carry it keep it. */
  retired: boolean
  kind: PropertyKind
  /** The house type this one stands for once renamed ("Commercial — Retail" → "Shop") — so a sheet's "shophouse", read by the house rules,
      still lands on the studio's own name. Only a house name; set by a rename, never typed. */
  seed?: string
}

const HOUSE: readonly string[] = PROPERTY_TYPE_GROUPS.flat()
/** The house rule for a name's kind — the words the papers read before a studio could say it: "Commercial — …" is commercial work. */
export const houseKindOf = (name: string | null | undefined): PropertyKind => ((name ?? '').trim().toLowerCase().startsWith('commercial') ? 'commercial' : 'home')
export const DEFAULT_PROPERTY_TYPES: PropertyTypeEntry[] = HOUSE.map((name) => ({ name, retired: false, kind: houseKindOf(name) }))
export const PROPERTY_TYPES_MAX = 60
export const PROPERTY_TYPE_NAME_MAX = 40

/** A saved list, cleaned: names trimmed and unique (any case), at most 60, each with a kind; an empty or unreadable list is the house one. */
export function parsePropertyTypes(v: unknown): PropertyTypeEntry[] {
  if (!Array.isArray(v)) return DEFAULT_PROPERTY_TYPES
  const seen = new Set<string>()
  const out: PropertyTypeEntry[] = []
  for (const x of v) {
    const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : null
    const name = (typeof x === 'string' ? x : typeof o?.name === 'string' ? o.name : '').trim().replace(/\s+/g, ' ').slice(0, PROPERTY_TYPE_NAME_MAX)
    if (!name || seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())
    const kind: PropertyKind = o?.kind === 'commercial' || o?.kind === 'home' ? o.kind : houseKindOf(name)
    const seed = typeof o?.seed === 'string' && HOUSE.includes(o.seed) && o.seed !== name ? o.seed : undefined
    out.push({ name, retired: !!o?.retired, kind, ...(seed ? { seed } : {}) })
    if (out.length >= PROPERTY_TYPES_MAX) break
  }
  return out.length ? out : DEFAULT_PROPERTY_TYPES
}

/** Every name the studio keeps — offered or retired — what a server write accepts. */
export const propertyTypeNames = (list: readonly PropertyTypeEntry[]): string[] => list.map((t) => t.name)
/** The names a picker offers: every live type, plus `keep` (the record's own type, retired or from before the list — editing never loses it). */
export function livePropertyTypes(list: readonly PropertyTypeEntry[], keep?: string | null): string[] {
  const live = list.filter((t) => !t.retired).map((t) => t.name)
  const k = keep?.trim()
  return k && !live.includes(k) ? [k, ...live] : live
}
/** A name the studio keeps (offered or retired), or the record's own value — what a server write of a property type accepts. */
export const isKnownPropertyType = (list: readonly PropertyTypeEntry[], name: string, keep?: string | null): boolean =>
  list.some((t) => t.name === name) || (!!keep && name === keep)

/** A type's kind: the studio's own word for it, else the house rule (a name the list doesn't know — an old record, Qanvast's list). */
export function kindOf(list: readonly PropertyTypeEntry[] | null | undefined, name: string | null | undefined): PropertyKind {
  const t = (name ?? '').trim()
  const hit = list?.find((x) => x.name === t)
  return hit ? hit.kind : houseKindOf(t)
}
export const isCommercialIn = (list: readonly PropertyTypeEntry[] | null | undefined, name: string | null | undefined) => kindOf(list, name) === 'commercial'

/** Which of the house groups (HDB · BTO · condos · landed · commercial · Others) a name belongs to — its own or the house name it stands
    for; -1 for a studio's own type. */
const groupOf = (t: PropertyTypeEntry) => PROPERTY_TYPE_GROUPS.findIndex((g) => g.includes(t.seed ?? t.name))
/**
 * The list in the Filters' groups (REG-68: Property type is grouped, a rule between groups): runs of the list's order that share a house
 * group — the house list gives exactly the mock's six groups; a studio's own types added before Others make a group of their own.
 */
export function propertyTypeGroups(list: readonly PropertyTypeEntry[]): string[][] {
  const out: string[][] = []
  let last: number | null = null
  for (const t of list) {
    const g = groupOf(t)
    if (last === null || g !== last || !out.length) out.push([t.name]); else out[out.length - 1]!.push(t.name)
    last = g
  }
  return out
}

/**
 * A house reader's answer (lib/leads/import-values.ts `readPropertyType`, the meeting's and Maison AI's words) placed on the studio's list:
 * the name itself when the studio keeps it, else the type that stands for it since a rename; null when the studio has neither (it removed
 * that type — no lead had it).
 */
export function placeOnList(list: readonly PropertyTypeEntry[] | null | undefined, houseName: string | null | undefined): string | null {
  if (!houseName) return null
  if (!list) return houseName
  if (list.some((t) => t.name === houseName)) return houseName
  return list.find((t) => t.seed === houseName)?.name ?? null
}
/** The studio's catch-all — Others, or what it renamed Others to; null when it has none. */
export const othersOf = (list: readonly PropertyTypeEntry[] | null | undefined): string | null => placeOnList(list, 'Others')

/* ── the card's words and its rules (invented copy, row 655) ─────────────────────────────────────────────────────────────────────────── */
export const PROPERTY_TYPES_TITLE = 'Property types'
export const PROPERTY_TYPES_HELP = 'The kinds of home and work a lead can be — the lead form, the import, the filters and the reports offer these. A commercial type asks for the company and its UEN, and takes the commercial quote numbers when Quotes & pricing keeps them. Stop offering a type to keep the leads that have it; a type nothing carries can be removed.'
export const PROPERTY_TYPES_RULE = 'Only Owners, Admins and Marketing change the property types'
export const PROPERTY_TYPE_KIND_HELP = 'Commercial work asks for the company and its UEN, prints them on quotes and contracts, and takes the commercial quote numbers.'
export const PROPERTY_TYPE_RENAME_NOTE = 'A new name carries every lead, quote, Price book section and portfolio work that has this type.'
export const inUseRefusal = (name: string) => `${name} is still on leads or quotes — stop offering it instead, and they keep it`
/** "Shop · Commercial" — a commercial type's chip says so after its name; a home says nothing. */
export const kindSuffix = (t: Pick<PropertyTypeEntry, 'kind'>) => (t.kind === 'commercial' ? 'Commercial' : null)

/** (row 655) A studio's own type named in a sentence — Maison AI's "New lead for Tan, shophouse, 9123 4567": the longest live name the words
    hold (its dash read as a space); never the catch-all. Null when none is named — the house rules then read the words. */
export function typeInWords(text: string, list: readonly PropertyTypeEntry[]): string | null {
  const s = ` ${text.toLowerCase().replace(/\s+/g, ' ')} `
  const said = (n: string) => { const w = n.toLowerCase(); return s.includes(w) || s.includes(w.replace(/\s+—\s+/g, ' ')) }
  return [...list].filter((t) => !t.retired && t.name !== 'Others' && t.seed !== 'Others').sort((a, b) => b.name.length - a.name.length).find((t) => said(t.name))?.name ?? null
}
