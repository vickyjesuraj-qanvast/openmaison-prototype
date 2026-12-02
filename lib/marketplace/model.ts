/**
 * (pending modules S24 — card studio:marketplace, his "build all of them" 2026-10-11) The Marketplace's words and rules, pure and client-safe:
 * what a brand, a deal, a product and a banner are as the pages read them, the sorts 1.0 offered (Most popular · Most recent · Most reviews,
 * a featured brand first under Most popular — 1.0's order), when a deal runs and what its dates say, how Get deal reaches the brand (its own
 * page, WhatsApp or email — never a pretend checkout), and the message a press drafts. The records are Qanvast's feed (lib/marketplace/feed.ts);
 * the studio's own are its asks and the two links into its one home for each kind — Finance › Vendors for a brand, the Price book for a product.
 */
import { displayDate, displayDayShortMonth, money, daysFromToday, studioYear, wallOf } from '@/lib/format'

/** 1.0's page size (`PER_PAGE`): Show more adds as many again. */
export const PAGE_SIZE = 12

export type MarketView = 'brands' | 'deals'
export const isMarketView = (v: string | null | undefined): v is MarketView => v === 'brands' || v === 'deals'

/** 1.0's three sorts (filter-sort-panel.tsx `SORT_OPTIONS`), its words made plain. */
export type BrandSort = 'popular' | 'recent' | 'reviews'
export const SORTS: { key: BrandSort; label: string }[] = [
  { key: 'popular', label: 'Most popular' },
  { key: 'recent', label: 'Most recent' },
  { key: 'reviews', label: 'Most reviews' },
]
export const isBrandSort = (v: string | null | undefined): v is BrandSort => SORTS.some((s) => s.key === v)
export const sortLabel = (s: BrandSort) => SORTS.find((x) => x.key === s)?.label ?? 'Most popular'

/** How a Get deal press reaches the brand: the brand's own page for the deal, a WhatsApp message, an email. */
export type AskHow = 'link' | 'whatsapp' | 'email'
export const isAskHow = (v: string): v is AskHow => v === 'link' || v === 'whatsapp' || v === 'email'

export type DealAsk = { by: string; byId: string; at: number; how: AskHow }
export type DealView = {
  id: string
  brandId: string
  brandName: string
  title: string
  description: string | null
  terms: string | null
  redemption: string | null
  startsAt: number | null
  endsAt: number | null
  ctaUrl: string | null
  ctaText: string | null
  picture: string | null
  flash: boolean
  /** the brand's ways in, for Get deal */
  brandWhatsapp: string | null
  brandEmail: string | null
  /** the studio's newest ask for it */
  asked: DealAsk | null
}
export type VendorLink = { id: string; name: string }
export type BrandCardView = {
  id: string
  name: string
  categories: string[]
  tagline: string | null
  logo: string | null
  cover: string | null
  featuredRank: number | null
  popularity: number
  reviews: number
  publishedAt: number
  whatsapp: string | null
  /** its live deals, the order the brand gave them */
  deals: DealView[]
  /** the studio's vendor that is this brand (Finance › Vendors), if it is one */
  vendor: VendorLink | null
}
export type ProductView = {
  id: string
  name: string
  description: string | null
  priceMinor: number | null
  unit: string | null
  link: string | null
  picture: string | null
  /** the Price book item made from it (live or proposed — a deleted one gives the product back); `visible` — the viewer sees it (another
      Designer's proposal is there but not theirs to open), `by` — whoever added it */
  inBook: { id: string; name: string; proposed: boolean; visible: boolean; by: string | null } | null
}
export type Website = { title: string; url: string }
export type Faq = { question: string; answer: string }
export type BrandPageView = BrandCardView & {
  services: string | null
  gallery: string[]
  email: string | null
  websites: Website[]
  instagram: string | null
  facebook: string | null
  youtube: string | null
  addresses: string[]
  faqs: Faq[]
  products: ProductView[]
}
export type BannerView = { id: string; picture: string; title: string; line: string | null; href: string; external: boolean }
export type MarketCategory = { name: string; count: number }
export type MarketViewer = { id: string; name: string; role: string; /** (pending modules S41b-1) sees costs — else Add to Price book asks a unit price only */ costs?: boolean }
export type MarketplaceData = {
  categories: MarketCategory[]
  brands: BrandCardView[]
  deals: DealView[]
  banners: BannerView[]
  viewer: MarketViewer
  studioName: string
  now: number
}
export type BrandPageData = {
  brand: BrandPageView
  viewer: MarketViewer
  studioName: string
  /** the studio's trades — a product added to the Price book takes one as its category */
  trades: string[]
  /** (S44I — M9) the studio's units — Add to Price book's Unit list */
  units?: string[]
  now: number
}

/* ── when a deal runs ─────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** A deal is live from its first day to the end of its last; a deal with no dates runs until the brand withdraws it. */
export const dealLive = (d: { startsAt: number | null; endsAt: number | null }, now: number) => (d.startsAt == null || d.startsAt <= now) && (d.endsAt == null || d.endsAt >= now)
export const dealUpcoming = (d: { startsAt: number | null }, now: number) => d.startsAt != null && d.startsAt > now
/** Whole days from today to the deal's last day — 0 = ends today. */
export const daysLeft = (endsAt: number, now: number) => daysFromToday(endsAt, now)   // (Vicky's pending calls 2026-11-25, R10-7)
/** A deal that ends within a week says how soon; one further away says its last day. (invented copy) */
export function dealWhen(d: { startsAt: number | null; endsAt: number | null }, now: number): string | null {
  if (dealUpcoming(d, now)) return `Starts ${displayDate(new Date(d.startsAt!))}`
  if (d.endsAt == null) return null
  const n = daysLeft(d.endsAt, now)
  if (n < 0) return `Ended ${displayDate(new Date(d.endsAt))}`
  if (n === 0) return 'Ends today'
  if (n === 1) return 'Ends tomorrow'
  if (n <= 7) return `Ends in ${n} days`
  return `Until ${displayDate(new Date(d.endsAt))}`
}
/** The deal's whole run, for its dialog — one line (the calm UI build 2026-10-27, 6-24: the run was said twice, as a chip and a line): "Runs 7 Oct –
    11 Dec ’26" (the year once when both days share it), "Runs from 1 Oct ’26", "Runs until 31 Dec ’26". */
export function dealRun(d: { startsAt: number | null; endsAt: number | null }): string | null {
  const s = d.startsAt != null ? new Date(d.startsAt) : null, e = d.endsAt != null ? new Date(d.endsAt) : null
  if (s && e) return `Runs ${wallOf(s).year === wallOf(e).year ? displayDayShortMonth(s) : displayDate(s)} – ${displayDate(e)}`   // (Vicky's fixes 2026-11-26 — one clock)
  if (s) return `Runs from ${displayDate(s)}`
  if (e) return `Runs until ${displayDate(e)}`
  return null
}
/** (REG-4872, his call 2 on c02-rs6 (d) — the pending calls build 2026-11-03) The deal dialog says each day once: its chip the END ("Until 18 Dec
    ’26", "Ends in 3 days" — `dealWhen`; a deal yet to start says its end there too) and the line under the description only the START —
    "Started 14 Oct", or "Starts 14 Oct" before it starts (the year when it isn't this one). A deal with no first day has no line. *(invented
    copy: "Started …" · "Starts …")* */
export function dealEndChip(d: { startsAt: number | null; endsAt: number | null }, now: number): string | null {
  if (dealUpcoming(d, now)) return d.endsAt != null ? `Until ${displayDate(new Date(d.endsAt))}` : null
  return dealWhen(d, now)
}
export function dealStartLine(d: { startsAt: number | null }, now: number): string | null {
  if (d.startsAt == null) return null
  const s = new Date(d.startsAt)
  const day = wallOf(s).year === studioYear(now) ? displayDayShortMonth(s) : displayDate(s)   // (one clock) the studio's year
  return `${dealUpcoming(d, now) ? 'Starts' : 'Started'} ${day}`
}
/** A deal that ends within three days is close (the card's words lead with it). */
export const endsSoon = (d: { endsAt: number | null }, now: number) => d.endsAt != null && daysLeft(d.endsAt, now) >= 0 && daysLeft(d.endsAt, now) <= 3

/* ── order ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** 1.0's order: under Most popular a featured brand comes first by its rank (page.tsx `orderedBrands`), then the feed's popularity; Most
    recent is the newest on the Marketplace; Most reviews the most reviewed. Ties read A to Z, so the list never jumps. */
export function sortBrands<T extends Pick<BrandCardView, 'name' | 'featuredRank' | 'popularity' | 'reviews' | 'publishedAt'>>(list: readonly T[], sort: BrandSort): T[] {
  const byName = (a: T, b: T) => a.name.localeCompare(b.name)
  return [...list].sort((a, b) => {
    if (sort === 'recent') return b.publishedAt - a.publishedAt || byName(a, b)
    if (sort === 'reviews') return b.reviews - a.reviews || byName(a, b)
    const fa = a.featuredRank, fb = b.featuredRank
    if (fa != null && fb != null) return fa - fb || byName(a, b)
    if (fa != null) return -1
    if (fb != null) return 1
    return b.popularity - a.popularity || byName(a, b)
  })
}
/** Deals in the Deals view: a flash deal first, then the soonest to end (one with no end last), then the brand's own order. */
export function sortDeals<T extends Pick<DealView, 'flash' | 'endsAt' | 'brandName' | 'title'>>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => Number(b.flash) - Number(a.flash) || (a.endsAt ?? Infinity) - (b.endsAt ?? Infinity) || a.brandName.localeCompare(b.brandName) || a.title.localeCompare(b.title))
}

/* ── words ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export const brandsWord = (n: number) => count(n, 'brand')
export const dealsWord = (n: number) => count(n, 'deal')
export const reviewsWord = (n: number) => count(n, 'review')
/** The quote units a product's price is given in, as the price reads them: "per piece", "per sqft". */
const UNIT_WORD: Record<string, string> = { Pieces: 'piece', Lot: 'lot', sqft: 'sqft', 'ft run': 'ft run', point: 'point', hour: 'hour', set: 'set' }
/** A product's listed price: "S$2,480 per piece", "S$5.50 per sqft" (cents only when it has them); null when the brand gives none. */
export function productPrice(p: { priceMinor: number | null; unit: string | null }): string | null {
  if (p.priceMinor == null) return null
  const whole = p.priceMinor % 100 === 0
  const amount = whole ? `S$${money(p.priceMinor)}` : `S$${(p.priceMinor / 100).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return p.unit ? `${amount} per ${UNIT_WORD[p.unit] ?? p.unit}` : amount
}
/** The first name a message signs with. */
const firstOf = (name: string) => name.trim().split(/\s+/)[0] ?? name
/** What WhatsApp opens with when the studio writes to a brand. (invented copy) */
export const brandMessage = (brand: string, member: string, studio: string) =>
  `Hi ${brand}, this is ${firstOf(member)} from ${studio}. I found you on Qanvast’s Marketplace and would like to know more.`
/** What a Get deal press drafts, on WhatsApp or by email. (invented copy) */
export const dealMessage = (brand: string, deal: string, member: string, studio: string) =>
  `Hi ${brand}, this is ${firstOf(member)} from ${studio}. I’d like your “${deal}” deal from Qanvast’s Marketplace — how do we go ahead?`
/** How Get deal reaches the brand for this deal, in 1.0's order — the deal's own page first (1.0 opened `ctaUrl`), then WhatsApp, then email;
    null when the brand gave none (the dialog then says to ask the brand as How to redeem says). */
export function askWay(d: Pick<DealView, 'ctaUrl' | 'brandWhatsapp' | 'brandEmail'>): AskHow | null {
  if (d.ctaUrl) return 'link'
  if (d.brandWhatsapp) return 'whatsapp'
  if (d.brandEmail) return 'email'
  return null
}
/** The Get deal button's words: the brand's own (1.0's `ctaText`), else what the press does. (invented copy) */
export function askLabel(d: Pick<DealView, 'ctaUrl' | 'ctaText' | 'brandWhatsapp' | 'brandEmail'>): string {
  const way = askWay(d)
  if (way === 'link') return d.ctaText?.trim() || 'Get deal'
  if (way === 'whatsapp') return 'Get deal on WhatsApp'
  if (way === 'email') return 'Get deal by email'
  return 'Get deal'
}
/** (the calm UI build 2026-10-27, W-204) Once the studio asked, the button asks again — the same press, said so, and no longer the screen's
    filled one (a second ask to the brand is a choice, not the next step). */
export function askAgainLabel(d: Pick<DealView, 'ctaUrl' | 'brandWhatsapp' | 'brandEmail'>): string {
  const way = askWay(d)
  if (way === 'whatsapp') return 'Ask again on WhatsApp'
  if (way === 'email') return 'Ask again by email'
  return 'Ask again on their page'
}
/** The line an ask leaves on its deal. (invented copy) */
export function askedLine(a: DealAsk, viewerId: string): string {
  const who = a.byId === viewerId ? 'You' : a.by
  const how = a.how === 'link' ? 'on their page' : a.how === 'whatsapp' ? 'on WhatsApp' : 'by email'
  return `${who} asked for this deal ${how} on ${displayDate(new Date(a.at))}`
}
/** The same, as a card's foot line holds it: "You asked on 7 Oct ’26". */
export const askedShort = (a: DealAsk, viewerId: string): string => `${a.byId === viewerId ? 'You' : a.by} asked on ${displayDate(new Date(a.at))}`
/** A web address as a link shows it: "oakandlinen.example/sofas" — no scheme, no "www.", no trailing slash. */
/** (pending modules S24, at the lanes' merge) The demo catalogue's addresses sit on the reserved `.example` domain (lib/marketplace/demo.ts),
 *  so no press lands on a real business — and none opens a browser's error page either: such a row says it is a demo address instead. */
export const isDemoAddress = (url: string | null | undefined): boolean => !!url && /(^|[@./])[a-z0-9-]*\.?example(\.[a-z]{2,3})?([/:?#]|$)/i.test(url.replace(/^mailto:/, '').replace(/^https?:\/\//, ''))
/** (invented copy) what a demo address says — (the calm UI build 2026-10-27, 6-11 · W-094) ONCE under a card's demo links, never on each row
    ("A demo address — a real brand’s link opens here" three times read as broken) */
export const DEMO_ADDRESS = 'Links open on the live app'
export const shortUrl = (url: string) => url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')
/** An address the app opens (a brand, a deal, a page of its own) — not a page on the brand's site. */
export const inApp = (href: string) => href.startsWith('/') && !href.startsWith('//')

/** The studio's trade a product's category goes under by default — the trade the brand's categories all point to among those the studio
    already quotes, else none (the studio picks one in the dialog). Kitchen work is carpentry and a bathroom's fittings are plumbing in a Singapore quote. */
const TRADE_FOR: Record<string, string[]> = {
  Furniture: ['Furniture', 'Loose furniture'], Lighting: ['Lighting', 'Electrical'], Flooring: ['Flooring'], Kitchen: ['Kitchen', 'Carpentry'],
  Bathroom: ['Bathroom', 'Plumbing'], Paint: ['Painting', 'Paint'], 'Curtains & Blinds': ['Curtains & Blinds', 'Curtains', 'Blinds'], 'Smart Home': ['Smart Home', 'Electrical'],
}
export function tradeFor(categories: readonly string[], trades: readonly string[]): string | null {
  const have = new Map(trades.map((t) => [t.toLowerCase(), t]))
  const hitOf = (c: string): string | null => { for (const t of TRADE_FOR[c] ?? [c]) { const hit = have.get(t.toLowerCase()); if (hit) return hit } return null }
  /* (S43E, F3-05 W5-01) the guess is the brand's only when its categories agree: Rattan Row's "Furniture · Lighting" put a rattan headboard
     under Electrical (Furniture is no trade of the studio's, Lighting is Electrical) — a product the brand could file two ways starts with
     no category and the studio picks */
  const hits = new Set(categories.map(hitOf))
  return hits.size === 1 ? [...hits][0] ?? null : null
}

/** (the sales demo 2026-11-30, F11) No picture twice on one screen: a card whose picture an earlier card already shows loses it — it then draws its
    own tile (a brand's initial, an article's category glyph) instead of the same photo again. Pure; the first of each picture keeps it. */
export function noRepeatPictures<T>(list: readonly T[], pictureOf: (x: T) => string | null | undefined, without: (x: T) => T): T[] {
  const seen = new Set<string>()
  return list.map((x) => { const p = pictureOf(x); if (!p) return x; if (seen.has(p)) return without(x); seen.add(p); return x })
}
