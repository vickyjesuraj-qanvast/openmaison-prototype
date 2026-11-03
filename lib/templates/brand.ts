/**
 * The studio's brand kit (REG-487): settings key `brand` — logo, stamp, badges, the named colours, the type roles and the
 * company details every template prints. Company › Templates › Brand kit edits the kit and Company › Profile the details (REG-554); a template carries overrides (`design.brand`) with
 * "Reset to brand". Client-safe; the row is read by lib/templates/queries.ts and seeded by scripts/repair-demo-data.ts R31.
 */
import { COLOR_KEYS, DEFAULT_BRAND, EMPTY_ENTITY, FONT_ROLES, OWN_COLORS_MAX, SOCIAL_KEYS, parseEntityExtras, type BrandKit, type ColorKey, type FontRole, type FontSpec, type IssuingEntity, type OwnColor, type SocialLinks, type StudioDetails } from './model'
import { isOwnColorKey, OWN_COLOR_KEYS } from '@/lib/quotes/items-model'   // (pending calls 2026-11-03, v1-hex)
import { DEMO_STUDIO } from './data'
import { keptReviewLink } from '@/lib/company/review-link'   // (pending modules S14)
import { BRAND_RULE } from '@/lib/company/template-rules'

export const BRAND_KEY = 'brand'
export type BrandSetting = { kit: BrandKit; details: StudioDetails }
export const DEFAULT_BRAND_SETTING: BrandSetting = { kit: DEFAULT_BRAND, details: DEMO_STUDIO }

const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d)
const strOrNull = (v: unknown, d: string | null) => (v === null ? null : typeof v === 'string' ? v : d)

export function parseBrandSetting(v: unknown): BrandSetting {
  const r = (v ?? {}) as { kit?: Partial<Record<keyof BrandKit, unknown>>; details?: Partial<Record<keyof StudioDetails, unknown>> }
  const k = r.kit ?? {}
  const colors = { ...DEFAULT_BRAND.colors }
  const c = (k.colors ?? {}) as Partial<Record<ColorKey, unknown>>
  for (const key of COLOR_KEYS) if (typeof c[key] === 'string' && /^#[0-9a-f]{6}$/i.test(c[key] as string)) colors[key] = c[key] as string
  /* (pending calls 2026-11-03 — card v1-hex) the studio's own colours: a slot key, a name and a six-digit hex each — at most six, each key once */
  const own: OwnColor[] = []
  for (const x of Array.isArray(k.own) ? (k.own as unknown[]) : []) {
    const o = (x ?? {}) as Partial<Record<keyof OwnColor, unknown>>
    const name = typeof o.name === 'string' ? o.name.replace(/[\u0000-\u001f]/g, '').trim().slice(0, OWN_NAME_MAX) : ''
    if (!isOwnColorKey(o.key) || own.some((c) => c.key === o.key) || !name || typeof o.hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(o.hex)) continue
    own.push({ key: o.key, name, hex: o.hex.toUpperCase() })
  }
  const fonts = { ...DEFAULT_BRAND.fonts }
  const f = (k.fonts ?? {}) as Partial<Record<FontRole, Partial<FontSpec>>>
  for (const role of FONT_ROLES) {
    const s = f[role]
    if (!s) continue
    fonts[role] = {
      family: typeof s.family === 'string' && s.family ? s.family : fonts[role].family,
      size: typeof s.size === 'number' && s.size > 0 ? s.size : fonts[role].size,
      weight: s.weight === 400 || s.weight === 600 || s.weight === 700 ? s.weight : fonts[role].weight,
      ...(s.italic ? { italic: true } : {}),
    }
  }
  const d = r.details ?? {}
  const name = str(d.name, DEMO_STUDIO.name)
  // (REG-562) The entities: the studio itself always first, its name following the company name; the rest as saved.
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'entity'
  const ent = (v: unknown, fallbackName: string, i: number): IssuingEntity => { const e = (v ?? {}) as Partial<Record<keyof IssuingEntity, unknown>>; const nm = str(e.name, fallbackName) || fallbackName; return {
    id: i === 0 ? 'studio' : str(e.id, '').slice(0, 64) || `entity-${slug(nm)}`, ...(i > 0 && e.retired === true ? { retired: true } : {}),   // (REG-647, settings parity Q-10)
    name: nm, bankName: str(e.bankName, ''), accountName: str(e.accountName, ''), accountNo: str(e.accountNo, ''), payNow: str(e.payNow, ''), payNowQr: strOrNull(e.payNowQr, null), gstRegistered: e.gstRegistered !== false,
    swift: str(e.swift, ''), logo: strOrNull(e.logo, null), address: str(e.address, ''), uen: str(e.uen, ''), gstReg: str(e.gstReg, ''),   // (REG-618) SWIFT and the entity's own letterhead
    ...parseEntityExtras(e as Record<string, unknown>) } }   // (parity map, FB-103) More details: contacts, tagline, accent, footer, branch code
  const rawSocials = (d.socials ?? {}) as Record<string, unknown>
  const socials: SocialLinks = {}
  for (const k of SOCIAL_KEYS) { const v = rawSocials[k]; if (typeof v === 'string' && v.trim()) socials[k] = v.trim() }
  const rawEntities = Array.isArray(d.entities) ? (d.entities as unknown[]) : []
  const entities = rawEntities.length ? rawEntities.slice(0, 6).map((e, i) => ent(e, i === 0 ? name : 'Entity', i)) : [EMPTY_ENTITY(name)]
  entities[0] = { ...entities[0]!, name }
  return {
    kit: {
      logo: strOrNull(k.logo, DEFAULT_BRAND.logo), logoDark: strOrNull(k.logoDark, DEFAULT_BRAND.logoDark), stamp: strOrNull(k.stamp, DEFAULT_BRAND.stamp),
      badges: Array.isArray(k.badges) ? (k.badges as unknown[]).filter((b): b is string => typeof b === 'string') : DEFAULT_BRAND.badges,
      colors, fonts,
      ...(own.length ? { own } : {}),   // (pending calls 2026-11-03, v1-hex) the studio's own named colours
    },
    details: {
      name, address: str(d.address, DEMO_STUDIO.address), phone: str(d.phone, DEMO_STUDIO.phone), fax: str(d.fax, DEMO_STUDIO.fax),
      email: str(d.email, DEMO_STUDIO.email), website: str(d.website, DEMO_STUDIO.website), uen: str(d.uen, DEMO_STUDIO.uen), gstReg: str(d.gstReg, DEMO_STUDIO.gstReg), licence: str(d.licence, DEMO_STUDIO.licence),
      tagline: str(d.tagline, ''), social: str(d.social, ''), socials, entities,
      ...(keptReviewLink(d.reviewLink) ? { reviewLink: keptReviewLink(d.reviewLink) } : {}),   // (pending modules S14) a web address, or none
    },
  }
}

/* ── (pending calls 2026-11-03 — card v1-hex, his "As recommended") The studio's own colours ──────────────────────────────────────────── */

/** An own colour's name is short — it reads in menus as "{name} text". */
export const OWN_NAME_MAX = 24
/** The first slot the kit doesn't hold — null when all six are taken. */
export const freeOwnSlot = (kit: Pick<BrandKit, 'own'>) => OWN_COLOR_KEYS.find((k) => !(kit.own ?? []).some((c) => c.key === k)) ?? null
void OWN_COLORS_MAX
/**
 * (v1-hex) 1.0's per-line hex values port as named kit colours (1.0's e3b2433e5, migration 521): a hex the kit already holds — one of the seven
 * or one of the studio's own — is that colour; a new one becomes the studio's own colour, named `name` (else "Colour n"); with all six taken,
 * none is added and the caller keeps the line plain (null). Pure — the port (lib/port) calls it once per distinct hex and saves the kit once.
 */
export function adoptHexAsKitColor(kit: BrandKit, hex: string, name?: string): { kit: BrandKit; key: string } | null {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex.trim())?.[1]
  if (!h) return null
  const want = `#${h.toUpperCase()}`
  const seven = COLOR_KEYS.find((k) => kit.colors[k].toUpperCase() === want)
  if (seven) return { kit, key: seven }
  const mine = (kit.own ?? []).find((c) => c.hex.toUpperCase() === want)
  if (mine) return { kit, key: mine.key }
  const slot = freeOwnSlot(kit)
  if (!slot) return null
  const label = (name ?? '').trim().slice(0, OWN_NAME_MAX) || `Colour ${(kit.own?.length ?? 0) + 1}`
  return { kit: { ...kit, own: [...(kit.own ?? []), { key: slot, name: label, hex: want }] }, key: slot }
}

/** (v1-hex) Where "Add a colour to the kit…" goes for this member: the Colours card, opening its new colour, with the way back — or the
    brand kit's rule (an Owner's or an Admin's to change). `from` is the page it was pressed on. */
export function kitColorDoorFor(role: string | null | undefined, from: string): { href: string } | { refused: string } {
  return kitColorDoorIf(role === 'Owner' || role === 'Admin', from)
}
/** (v1-hex) The same door for a page that already knows whether this member runs the kit. */
export function kitColorDoorIf(may: boolean, from: string): { href: string } | { refused: string } {
  return may ? { href: `/company/templates/brand?add=colour&from=${encodeURIComponent(from)}#colours` } : { refused: KIT_RULE }
}
/** The brand kit's rule, in its own words (lib/company/template-rules.ts `BRAND_RULE`). */
export const KIT_RULE = BRAND_RULE
