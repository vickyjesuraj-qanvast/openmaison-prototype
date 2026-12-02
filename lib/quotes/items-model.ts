/**
 * Items section vocabulary (1260:31209 · 1271:40400 · reference screenshots, owner 2026-09-11) — client-safe.
 */
export const ITEM_STATUSES = ['Pending', 'Approved', 'Declined'] as const
export type ItemStatus = (typeof ITEM_STATUSES)[number]

/** Use Icon (1271:41123): the five item kinds and their glyphs; labels per the owner (Design · Fee · Labour · Delivery · Purchase). */
export const ITEM_KINDS = ['design', 'fee', 'labour', 'delivery', 'purchase'] as const
export type ItemKind = (typeof ITEM_KINDS)[number]
export const ITEM_KIND_ICON: Record<ItemKind, string> = { design: 'design_services', fee: 'attach_money', labour: 'handyman', delivery: 'local_shipping', purchase: 'shopping_cart' }
export const ITEM_KIND_LABEL: Record<ItemKind, string> = { design: 'Design', fee: 'Fee', labour: 'Labour', delivery: 'Delivery', purchase: 'Purchase' }
export const isItemKind = (s: string | null | undefined): s is ItemKind => !!s && (ITEM_KINDS as readonly string[]).includes(s)

/** Unit types the studio prices by (the mock's "Pieces" + "Add Unit Type"; the rest are how Singapore renovation quotes are lined). */
export const UNITS = ['Pieces', 'Lot', 'sqft', 'ft run', 'point', 'hour', 'set'] as const

/** In the menu's order (1271:40931): Hide Items · Show Items without Pricing · Show Items with Pricing. */
export const VISIBILITIES = ['hidden', 'no-price', 'visible'] as const
export type Visibility = (typeof VISIBILITIES)[number]
/** Visibility menu (1271:40931): "Customize visibility for your client". */
export const VISIBILITY_LABEL: Record<Visibility, string> = { hidden: 'Hide items', 'no-price': 'Show items without pricing', visible: 'Show items with pricing' }
export const isVisibility = (s: string): s is Visibility => (VISIBILITIES as readonly string[]).includes(s)

/** (Dane's Items round 2026-11-10) A line's or section's name starts with a capital once saved: "bathroom cabinet" → "Bathroom cabinet".
 *  Only the first letter moves; a name whose second letter is already a capital ("iPad", "eSIM") is kept as typed. */
export function capitalFirst(name: string): string {
  const first = name.charAt(0)
  const second = name.charAt(1)
  if (!first || first === first.toUpperCase()) return name
  if (second && second !== second.toLowerCase()) return name
  return first.toUpperCase() + name.slice(1)
}

/** (Dane's Items round 2026-11-10) The same for a formatted description: the first letter of its text, past any opening tags and spaces. */
export function capitalFirstHtml(html: string): string {
  const m = /^(?:\s|<[^>]*>)*/.exec(html)
  const at = m ? m[0].length : 0
  return html.slice(0, at) + capitalFirst(html.slice(at))
}

export const ITEM_VIEWS = ['none', 'category', 'room', 'section'] as const
export type ItemsView = (typeof ITEM_VIEWS)[number]
/** (REG-567) The grid's groups are called sections now, so the free "Section" label reads "Section label" wherever the two could meet. */
/* (The calm UI build 2026-10-27, the UI audit's 4-01 · W-019 · W-356) The line's trade is "Trade" on screen — the word Settings, the template and
   the print already use (the stored key stays `category`); the free label is "Print group". */
export const ITEM_VIEW_LABEL: Record<ItemsView, string> = { none: 'None', category: 'Trade', room: 'Room', section: 'Print group' }
export const isItemsView = (s: string): s is ItemsView => (ITEM_VIEWS as readonly string[]).includes(s)
/** The bucket a line with no label falls into, per view (reference: "Uncategorized" for categories, "Unassigned" for rooms / sections). */
export const UNLABELLED: Record<Exclude<ItemsView, 'none'>, string> = { category: 'No trade', room: 'Unassigned', section: 'Unassigned' }   // (the calm UI build, W-416) was "Uncategorized"

export const DENSITIES = ['single', 'double', 'triple'] as const
export type ItemsDensity = (typeof DENSITIES)[number]
/** The table's base state clamps the description to two lines (1260:31372) — Double is the default (owner 2026-09-15). */
export const DEFAULT_DENSITY: ItemsDensity = 'double'
export const DENSITY_LABEL: Record<ItemsDensity, string> = { single: 'Single', double: 'Double', triple: 'Triple' }
export const isDensity = (s: string): s is ItemsDensity => (DENSITIES as readonly string[]).includes(s)

/** Column settings (1271:41169): the mocked catalogue in its order — plus Section, which the Section view needs (REG-415) — the mocked ON set is the table's default. */
/* (UAT round 2026-11-01 — item 6a; REG-3870…) Client qty after Unit; the internal workspace's worked figures after Unit price — the drawing's order */
export const COLUMN_KEYS = ['sku', 'type', 'category', 'section', 'qty', 'unit', 'clientQty', 'cost', 'msrp', 'markup', 'margin', 'unitPrice', 'totalCost', 'costGst', 'costAfterGst', 'profit', 'profitPct', 'discount', 'gst', /* (Cut 9 — 1.0's 65331c41c · 84c2e2ca6) the line's Optional figure, off to start */ 'optional', 'room', 'color', 'dimensions', 'materials', 'shipping', 'shippingMarkup', 'taxable', 'vendor', 'website', /* (RBI2 — Yash's INV-119) where the line came from, off to start */ 'source', 'rebate'] as const
export type ColumnKey = (typeof COLUMN_KEYS)[number]
/** (Cut 9 2026-11-07) The Total among the grid's columns, for a range and a fill (its cell's `data-col`) — it takes typing now, but it is no column of the catalogue. */
export const TOTAL_COL = 'total' as unknown as ColumnKey
export const COLUMN_LABEL: Record<ColumnKey, string> = {
  /* (the calm UI build 2026-10-27 — 4-01 · 4-25 · W-019 · W-356 · W-422 · T-13) Trade, Print group, Unit price, Vendor — the Price book's and
     Settings' words; sentence case. The keys stay. */
  sku: 'SKU', type: 'Type', category: 'Trade', section: 'Print group', qty: 'Qty', unit: 'Unit', cost: 'Cost', msrp: 'MSRP', markup: 'Markup', margin: 'Margin',   // (REG-574) the free label; the grid's sections took "Section" (REG-567)
  unitPrice: 'Unit price', discount: 'Discount', gst: 'GST (%)', room: 'Room', color: 'Colour', dimensions: 'Dimensions', materials: 'Materials',
  shipping: 'Shipping', shippingMarkup: 'Shipping markup', taxable: 'Taxable', vendor: 'Vendor', website: 'Website link',
  rebate: 'Rebate',   // (REG-596) Owners only — a vendor rebate on the line, counted in the owner's margin, never printed
  /* (UAT round 2026-11-01 — item 6a, rows 498 · 509 · 568 · 593) the client's quantity in words, and Urban Home's internal figures (invented copy) */
  clientQty: 'Client qty', totalCost: 'Total cost', costGst: 'GST on cost', costAfterGst: 'Total cost after GST', profit: 'Profit', profitPct: 'Profit %',
  source: 'Source',   // (RBI2 — Yash's INV-119, REG-5187) Price book · Uploaded · Maison AI · Template · Pasted
  optional: 'Optional',   // (Cut 9 — 1.0's "Optional") its own figure, never in a total
}
/** Columns the table can actually render today (the rest are in the catalogue, off, and answer coming soon when switched on). */
/** (pending modules S41b-1) The columns drawn from a line's cost — left out for a member who doesn't see costs (Settings › Roles & access). */
/** (UAT round 2026-11-01 — item 3; Cut 9 — f2, REG-5378) A line built from parts: what these columns hold is its parts', never typed, pasted or filled. */
export const FROM_PARTS_COLUMNS: readonly ColumnKey[] = ['cost', 'markup', 'unitPrice', 'costGst', 'rebate']
export const COST_COLUMNS: ColumnKey[] = ['cost', 'markup', 'margin', /* (UAT round 2026-11-01 — item 6a) worked from the cost too */ 'totalCost', 'costGst', 'costAfterGst', 'profit', 'profitPct']
export const RENDERABLE_COLUMNS: readonly ColumnKey[] = ['qty', 'unit', 'clientQty', 'cost', 'markup', 'unitPrice', 'totalCost', 'costGst', 'costAfterGst', 'profit', 'profitPct', 'discount', 'gst', 'optional', 'room', 'category', 'section', 'type', 'margin', 'rebate', 'vendor', 'website', 'source']   // (Cut 9) Optional · (RBI2) Source · (REG-623, parity Q-08 · Q-09) Vendor/Sub and Website Link are drawn · (item 6a) Client qty and the five internal figures, off until wanted
/** (UAT round 2026-11-01 — item 6a, rows 502 · 574 · 609) A column's tint in the studio's workspace: the brand kit's Light or Band fill — never a
    free colour. Saved per quote with its columns, and as the template's New quotes default. `total` is the Total column. */
export const COLUMN_TINTS = ['light', 'band'] as const
export type ColumnTint = (typeof COLUMN_TINTS)[number]
export const COLUMN_TINT_LABEL: Record<ColumnTint, string> = { light: 'Light', band: 'Band' }
export type TintKey = ColumnKey | 'total'
export type ColumnTints = Partial<Record<TintKey, ColumnTint>>
export function parseTints(raw: unknown): ColumnTints {
  const out: ColumnTints = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if ((k === 'total' || (COLUMN_KEYS as readonly string[]).includes(k)) && (COLUMN_TINTS as readonly unknown[]).includes(v)) out[k as TintKey] = v as ColumnTint
  return out
}
export type ColumnSettings = { details: { description: boolean; images: boolean; autonumber: boolean }; columns: { key: ColumnKey; on: boolean }[]; /** (item 6a) */ tints?: ColumnTints }
/** The table as mocked (1260:31209, updated 2026-09-15 — the STATUS column left the default set, REG-426, then the catalogue
    too, REG-435): Qty · Unit · Cost · Markup · Unit Price · Discount · GST (%). A stored 'status' entry is dropped on read. */
export const DEFAULT_COLUMNS: ColumnSettings = {
  details: { description: true, images: true, autonumber: true },
  /* (the restore 2026-10-31, R-175 — the calm UI build's 4-02 · 4-12 had started Discount and GST (%) off) the mock's default set again */
  columns: COLUMN_KEYS.map((key) => ({ key, on: ['qty', 'unit', 'cost', 'markup', 'unitPrice', 'discount', 'gst'].includes(key) })),
}
/** (Quotes on the move — P-07, Q-03) The touch tablet's working grid: Item · Qty · Unit · Unit price · Total, no thumbnail, the number in the
    Item cell. Remembered per browser under `TABLET_COLUMNS_KEY` (Column settings on a tablet edits this set), apart from the quote's own
    desktop set — a tablet on site is a bigger phone, not a smaller desk. */
export const TABLET_COLUMNS: ColumnSettings = {
  details: { description: true, images: false, autonumber: true },
  columns: COLUMN_KEYS.map((key) => ({ key, on: ['qty', 'unit', 'unitPrice'].includes(key) })),
}
export const TABLET_COLUMNS_KEY = 'om.items.tablet-columns'
/** `base` = the set the stored one is read over: the quote's desktop default, or the tablet's. */
export function parseColumns(json: string | null | undefined, base: ColumnSettings = DEFAULT_COLUMNS): ColumnSettings {
  let raw: unknown = null
  if (json) { try { raw = JSON.parse(json) } catch { raw = null } }
  const r = (raw ?? {}) as Partial<ColumnSettings>
  const seen = new Set<ColumnKey>()
  const columns: ColumnSettings['columns'] = []
  for (const c of Array.isArray(r.columns) ? r.columns : []) {
    if (c && (COLUMN_KEYS as readonly string[]).includes(c.key) && !seen.has(c.key)) { seen.add(c.key); columns.push({ key: c.key, on: !!c.on }) }
  }
  /* (UAT round 2026-11-01 — item 6a) a column the stored set predates joins after its neighbour in the catalogue (Client qty after Unit), not at the end */
  for (const d of base.columns) {
    if (seen.has(d.key)) continue
    const k = COLUMN_KEYS.indexOf(d.key)
    const prev = k > 0 ? COLUMN_KEYS.slice(0, k).reverse().find((x) => columns.some((c) => c.key === x)) : undefined
    const at = prev ? columns.findIndex((c) => c.key === prev) + 1 : columns.length
    columns.splice(at, 0, { ...d })
  }
  const d = r.details ?? base.details
  const tints = parseTints(r.tints)
  return { details: { description: d.description !== false, images: d.images !== false, autonumber: d.autonumber !== false }, columns, ...(Object.keys(tints).length ? { tints } : {}) }
}

/* ── (UAT round 2026-11-01 — item 6a, rows 509 · 568 · 593; Urban Home: "Client-side qty column allows free text like 5+1 … internal qty and
   client-facing qty aren't supposed to [be] connected") A line's "Client qty": words that print in place of its quantity, or a dash for
   nothing; the number keeps the maths. ── */
export const NO_QTY = '—'
/** A typed client qty as it is kept: trimmed, at most 40 characters; a lone dash (any of - – —) is "print nothing"; empty is none (null). */
export function cleanQtyText(v: string | null | undefined): string | null {
  const t = (v ?? '').trim().slice(0, 40)
  if (!t) return null
  return /^[-–—]+$/.test(t) ? NO_QTY : t
}
/** What the paper prints for a line's quantity: its words, '' for a dash, or null — the number prints as it always has. */
export const clientQtyWords = (l: { qtyText?: string | null }): string | null => { const t = cleanQtyText(l.qtyText); return t === null ? null : t === NO_QTY ? '' : t }

/** The labels the studio added on this quote; (REG-623) `vendors` = the vendors typed here that My Items does not list.
 *  (Dane UAT, Figma 1549:34 pt 4) `categoryOrder` = the order View by › Category shows its buckets in, once they were dragged — per quote,
 *  as the editor's sections keep theirs (saveQuoteSections); empty = the studio's trades first, then the categories as they appear. */
export type ItemLabels = { categories: string[]; rooms: string[]; sections: string[]; vendors: string[]; categoryOrder?: string[] }
export function parseLabels(json: string | null | undefined): ItemLabels {
  let raw: unknown = null
  if (json) { try { raw = JSON.parse(json) } catch { raw = null } }
  const r = (raw ?? {}) as Partial<Record<keyof ItemLabels, unknown>>
  const list = (v: unknown, max = 50) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.trim() !== ''))].slice(0, max) : [])
  return { categories: list(r.categories), rooms: list(r.rooms), sections: list(r.sections), vendors: list(r.vendors), categoryOrder: list(r.categoryOrder, 200) }
}
/** `names` in the quote's saved order: the ones the order holds first, as it holds them, then the rest as they came. */
export function inSavedOrder(names: readonly string[], order: readonly string[] | undefined): string[] {
  if (!order?.length) return [...names]
  const have = new Set(names)
  const first = order.filter((n) => have.has(n))
  const placed = new Set(first)
  return [...first, ...names.filter((n) => !placed.has(n))]
}

/**
 * (REG-623, parity Q-09) A line's product or spec link — 1.0's "Spec Sheet / Product Link": http or https only, never printed.
 * A bare address ("ikea.com/sg/…") gets https:// in front. Returns the cleaned link, null for an empty box, undefined when the
 * text is not a web address (the cell refuses it and says why).
 */
export function cleanLink(v: string | null | undefined): string | null | undefined {
  const t = (v ?? '').trim()
  if (!t) return null
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : /^[^\s/]+\.[^\s]+$/.test(t) ? `https://${t}` : t
  try {
    const u = new URL(withScheme)
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || !u.hostname.includes('.') || /\s/.test(withScheme)) return undefined
    return withScheme.slice(0, 500)
  } catch { return undefined }
}
/** "ikea.com/sg/…" — the link as a cell shows it at rest: the host without "www.", then the path's first step. */
export function shortLink(v: string | null | undefined): string {
  if (!v) return ''
  try {
    const u = new URL(v)
    const host = u.hostname.replace(/^www\./, '')
    const step = u.pathname.split('/').filter(Boolean)[0]
    return step ? `${host}/${step}${u.pathname.split('/').filter(Boolean).length > 1 ? '/…' : ''}` : host
  } catch { return v }
}

/** Reference row menu (owner 2026-09-11; "Create Document(s)" dropped — REG-410). Round 1 of the testers' asks added
    Skip the number (REG-558), Ungroup (REG-558), Save section to My Items (REG-566) and Label the sub-total (REG-555). */
export type RowMenuAction = 'library' | /** (REG-653) */ 'libraryUpdate' | 'addFromBook' | /** (sweep S1) */ 'subtotalClear' | 'duplicate' | 'copyName' | 'group' | 'showFull' | 'optional' | 'addAbove' | 'addBelow' | 'moveUp' | 'moveDown' | 'remove' | 'noNumber' | 'ungroup' | 'saveSection' | 'subtotalLabel' | 'description' | 'oneLine' | 'comment' | /** (S44T — call C1) */ 'pricedAfter'
  | /** (S44I, B3 · B5) */ 'addSub' | 'addFromBookHere' | 'pasteHere'
  | /** (Quotes on the move — P-03) a phone card's ⋮ › Edit…: the card opens its own sheet; the section never sees it */ 'edit'
  | /** (UAT round 2026-11-01, row 551) the line saved as the member's own personal item */ 'libraryPersonal'
  | /** (items 3 · 4, REG-3910…) the row's + › Add a part · Add a line under this one; ⋮ › Break into parts */ 'addPart' | 'addSubLine' | 'breakParts'
  | /** (RBI1 — Yash's INV-110 · 121) a line's ⋮ › Set a lump sum for “{trade}”… (View by: Room · None · Print group); a variation order's line ›
       Omit · Restore */ 'lumpSum' | 'omit' | 'restore'
  | /** (RBI2 — Yash's INV-112, REG-5180) the desk's ⋮ › Edit all details: the line's drawer, every field and its Price book */ 'editAll'
  | /** (Dane's Items round 2026-11-10) ⋮ › Add image… — the row's picture menu, now that an empty line shows no box */ 'image'
  | /** (Cut 8 — Yash's INV-111, REG-5300…) ⋮ › Price book › Use the tier price: the line takes its Price book item's price for its quantity again */ 'useTier'
  | /** (Urban Home's sheet 2026-11-21 — UHD-154) a top section's ⋮ › Add a picture… / Change picture… · Remove picture */ 'picture' | 'removePicture'

/**
 * (REG-555) Print as — what a line prints in place of its amount, and whether it counts (1.0's FOC / Inclusive / KIV words,
 * the studios' "on behalf" and "packaged" lines). The price stays on the line; the word is what the client reads.
 *   foc        Free of charge — the word prints, the line leaves the totals; its cost still counts against the margin.
 *   inclusive  Included in another line's price — the word prints, the line leaves the totals; its cost counts against the margin.
 *   kiv        Keep in view — to be confirmed later; the word prints, nothing counts.
 *   client     (REG-623, parity Q-07) By client — the client buys or supplies it; the word prints, nothing counts, the studio bears no cost.
 *   behalf     Paid on the client's behalf — the amount prints with the note, counts in the subtotal, carries no GST.
 *   package    (UAT row 521, wave A — his answer 1) A package: its description prints as the scope, then a bold "Total {trade} Cost:" row with its
 *              quantity and unit ("1 package") and its amount in a box — the amount prints and counts, as any line's. A line, never a section.
 *   packaged   Priced within a package line — the word prints, the line leaves the totals; its cost counts against the margin.
 *   custom     The studio's own word (`printAsText`, e.g. "Waived", "By owner") — prints in place of the amount, nothing counts.
 */
export const PRINT_AS = ['foc', 'inclusive', 'kiv', 'client', 'behalf', 'package', 'packaged', 'custom'] as const
export type PrintAs = (typeof PRINT_AS)[number]
export const isPrintAs = (s: unknown): s is PrintAs => typeof s === 'string' && (PRINT_AS as readonly string[]).includes(s)
export const PRINT_AS_LABEL: Record<PrintAs, string> = { foc: 'FOC', inclusive: 'Inclusive', kiv: 'KIV', client: 'By client', behalf: 'On behalf', package: 'A package', packaged: 'Packaged', custom: 'Custom word…' }
export const PRINT_AS_HELP: Record<PrintAs, string> = {
  foc: 'Free of charge — prints “FOC”, not counted',
  inclusive: 'Included in another line — prints “Inclusive”, not counted',
  kiv: 'To be confirmed — prints “KIV”, not counted',
  client: 'The client supplies it — prints “By client”, not counted',   // (REG-623, parity Q-07) 1.0's by_client price type
  behalf: 'Paid on the client’s behalf — the amount prints and counts, no GST',
  package: 'Its description prints as the scope, then its total in a box — counted',   // (UAT row 521, wave A) (invented copy)
  packaged: 'Priced in a package line — prints “Packaged”, not counted',
  custom: 'Your own word in place of the amount, not counted',
}
/** (UAT row 521, wave A) A line the studio marked as a package — explicit, never guessed from its name (1.0 matched the name to its heading). */
export const isPackageLine = (l: { kind?: string; printAs?: string | null }) => l.printAs === 'package' && (l.kind === undefined || l.kind === 'item')
/** The word a line prints in place of its amount; '' = the amount itself. (UAT row 521) A package prints its amount — no word. */
export function printAsWord(l: { printAs?: string | null; printAsText?: string | null }): string {
  const p = l.printAs
  if (!isPrintAs(p)) return ''
  if (p === 'package') return ''
  if (p === 'custom') return (l.printAsText ?? '').trim() || 'Custom'
  if (p === 'behalf') return 'On behalf'
  return PRINT_AS_LABEL[p]
}

/**
 * (REG-556) Highlight — one of the brand kit's colours on a whole line or section: the three inks colour the words, the two
 * light colours fill the row. The kit decides what "accent" is, so a template change never leaves a stray colour behind.
 */
/* (UAT round 2026-11-01, wave A — answer 5) + the kit's Second accent, as words */
export const HIGHLIGHTS = ['accent', 'second', 'red', 'grey', 'light', 'band'] as const
/* ── (pending calls 2026-11-03 — card v1-hex, his "As recommended"; keeps REG-556) The studio's own named colours join the kit: up to six beside
   the seven (Company › Templates › Brand kit › Colours, "Gold, #B8860B"), each held by a slot key every line, word and template refers to — so a
   colour changed in the kit is followed everywhere, and no free hex ever lands on a line. A colour map that travels as one object (the quote
   editor's `brandColors`) carries each own colour's hex under its key and its name under `<key>:name` (`kitColorMap`, lib/templates/model.ts). ── */
export const OWN_COLOR_KEYS = ['own1', 'own2', 'own3', 'own4', 'own5', 'own6'] as const
export type OwnColorKey = (typeof OWN_COLOR_KEYS)[number]
export const isOwnColorKey = (s: unknown): s is OwnColorKey => typeof s === 'string' && (OWN_COLOR_KEYS as readonly string[]).includes(s)
/** Where a colour map keeps an own colour's name. */
export const ownNameKey = (k: OwnColorKey) => `${k}:name`
/** The studio's own colours a colour map carries, in slot order: their keys, names and hexes. */
export const ownColorsInMap = (map: Record<string, string> | undefined): { key: OwnColorKey; name: string; hex: string }[] =>
  !map ? [] : OWN_COLOR_KEYS.filter((k) => map[k]).map((k) => ({ key: k, name: map[ownNameKey(k)] || 'Your colour', hex: map[k]! }))
export type Highlight = (typeof HIGHLIGHTS)[number] | OwnColorKey
export const isHighlight = (s: unknown): s is Highlight => typeof s === 'string' && ((HIGHLIGHTS as readonly string[]).includes(s) || isOwnColorKey(s))
/** The labels by key — (v1-hex) an own colour's falls back to "Your colour text"; `highlightLabel` names it from a colour map. */
export const HIGHLIGHT_LABEL: Record<Highlight, string> = { accent: 'Accent text', second: 'Second accent text', red: 'Red text', grey: 'Grey text', light: 'Light fill', band: 'Band fill',
  ...(Object.fromEntries(OWN_COLOR_KEYS.map((k) => [k, 'Your colour text'])) as Record<OwnColorKey, string>) }
/** (v1-hex) An own colour colours the line's words, as the three inks do. */
export const HIGHLIGHT_KIND: Record<Highlight, 'text' | 'fill'> = { accent: 'text', second: 'text', red: 'text', grey: 'text', light: 'fill', band: 'fill',
  ...(Object.fromEntries(OWN_COLOR_KEYS.map((k) => [k, 'text'])) as Record<OwnColorKey, 'text'>) }
/** (v1-hex) A highlight's words — "Gold text" for the studio's own Gold, the kit's names for the rest. (invented copy: "{name} text") */
export const highlightLabel = (k: Highlight, map?: Record<string, string>) => (isOwnColorKey(k) ? `${map?.[ownNameKey(k)] || 'Your colour'} text` : HIGHLIGHT_LABEL[k])
/** (v1-hex) The Highlight menu's rows, in the drawing's order: the kit's inks, the studio's own colours as inks, then the two fills — each with
    its swatch from the map. */
export const highlightOptions = (map: Record<string, string> | undefined): { key: Highlight; label: string; swatch: string | undefined }[] => [
  ...(['accent', 'second', 'red', 'grey'] as const).map((k) => ({ key: k as Highlight, label: HIGHLIGHT_LABEL[k], swatch: map?.[k] })),
  ...ownColorsInMap(map).map((c) => ({ key: c.key as Highlight, label: `${c.name} text`, swatch: c.hex })),
  ...(['light', 'band'] as const).map((k) => ({ key: k as Highlight, label: HIGHLIGHT_LABEL[k], swatch: map?.[k] })),
]
/** (v1-hex, invented copy) Where every kit colour menu ends: the door to the kit's Colours card. */
export const ADD_KIT_COLOR = 'Add a colour to the kit…'

/**
 * (REG-566) A section saved to My Items: the group's name and note, its lines and — one level down — its sub-sections with theirs.
 * Prices are the ones on the lines when it was saved; the studio edits them on the quote after inserting.
 */
export type SavedLine = { name: string; description: string | null; descriptionHtml: string | null; qty: number; unit: string | null; costMinor: number; markupMinor: number; discountPct: number; gstPct: number; room: string | null; category: string | null; section: string | null; printAs: string | null; printAsText: string | null; highlight: string | null; icon: string | null; /** (REG-623) */ vendor?: string | null; link?: string | null
  /** (REG-653, price book parity Q-10) What keeps a line safe on its way back into a quote: hidden or priced-off for the client, optional
   *  (out of every sum), no number, the owner's rebate, its photo, and the My Items entry it came from. */
  visibility?: Visibility; optional?: boolean; noNumber?: boolean; rebateMinor?: number; thumb?: string | null; thumbCount?: number; priceBookItemId?: string | null
  /** (S44I — call C2) the name's emphasis, breaks and kit colours travel with it */
  nameHtml?: string | null
  /** (UAT round 2026-11-01 — item 6) the client's quantity in words, the markup's rule (a held % and where it comes from) and the supplier's GST */
  qtyText?: string | null; markupPct?: number | null; markupFrom?: string | null; costGst?: string | null
  /** (items 3 · 4, REG-3910…) a line saved with what hangs under it: its parts (its build-up) and its sub-lines — inserting it brings them back */
  partLines?: SavedLine[]; subLines?: SavedLine[]
  /** (the pending calls build 2026-11-03 — card p1-c1) a discount in S$ off the line · (card v1x-part-cents) a part's rate past the cent (S$3.325 = 33250) */
  discountMode?: string | null; discountMinor?: number; rateE4?: number | null }
/** (REG-653, Q-10) A saved section's own marks, and each sub-section's: printed as one line, the word beside its sub-total, its highlight, its visibility. */
export type SavedGroupMarks = { printOneLine?: boolean; printAsText?: string | null; highlight?: string | null; visibility?: Visibility }
export type SavedSection = SavedGroupMarks & { name: string; description: string | null; descriptionHtml: string | null; lines: SavedLine[]; subs: (SavedGroupMarks & { name: string; description: string | null; descriptionHtml: string | null; lines: SavedLine[] })[] }
const savedVisibility = (v: unknown): Visibility => (typeof v === 'string' && isVisibility(v) ? v : 'visible')
function groupMarks(g: Partial<SavedGroupMarks> | undefined): SavedGroupMarks {
  return { printOneLine: g?.printOneLine === true, printAsText: typeof g?.printAsText === 'string' ? g.printAsText : null, highlight: isHighlight(g?.highlight) ? g.highlight : null, visibility: savedVisibility(g?.visibility) }
}
/** (REG-619, parity Q-27) A saved section's tags: a stored JSON array of short words, trimmed, de-duplicated, at most 8. */
export function parseSectionTags(json: string | null | undefined): string[] {
  if (!json) return []
  try { const r = JSON.parse(json) as unknown; return Array.isArray(r) ? cleanSectionTags(r.filter((t): t is string => typeof t === 'string')) : [] } catch { return [] }
}
export const cleanSectionTags = (tags: string[]): string[] => [...new Map(tags.map((t) => t.trim().slice(0, 30)).filter(Boolean).map((t) => [t.toLowerCase(), t] as const)).values()].slice(0, 8)

export function parseSavedSection(json: string): SavedSection | null {
  try {
    const r = JSON.parse(json) as Partial<SavedSection>
    return { ...parsedSection(r) }
  } catch { return null }
}
/** (items 3 · 4) What hangs under a saved line — its parts and its sub-lines, one level (a saved one carries none of its own). */
const underOf = (l: Partial<SavedLine>, line: (x: Partial<SavedLine>) => SavedLine): Pick<SavedLine, 'partLines' | 'subLines'> => {
  const list = (v: unknown) => (Array.isArray(v) ? v.slice(0, 100).map((x) => { const s = line((x ?? {}) as Partial<SavedLine>); delete s.partLines; delete s.subLines; return s }) : [])
  const partLines = list(l.partLines), subLines = list(l.subLines)
  return { ...(partLines.length ? { partLines } : {}), ...(subLines.length ? { subLines } : {}) }
}
/** (items 3 · 4, REG-3910…) A line as a Price book item keeps it (`price_book_items.lines_json`): what hangs under it. Null when nothing does. */
export type SavedUnder = Pick<SavedLine, 'partLines' | 'subLines'>
export function parseSavedUnder(json: string | null | undefined): SavedUnder | null {
  if (!json) return null
  try {
    const r = JSON.parse(json) as Partial<SavedLine>
    const s = parsedSection({ lines: [{ ...r, name: 'x' } as SavedLine] }).lines[0]
    return s && (s.partLines?.length || s.subLines?.length) ? { ...(s.partLines?.length ? { partLines: s.partLines } : {}), ...(s.subLines?.length ? { subLines: s.subLines } : {}) } : null
  } catch { return null }
}
/** How a saved line's build-up reads in a picker: "3 parts" · "2 lines under" (invented copy). */
export function savedUnderWords(u: SavedUnder | null | undefined): string | null {
  if (!u) return null
  const n = u.partLines?.length ?? 0, m = u.subLines?.length ?? 0
  return [n ? `${n} ${n === 1 ? 'part' : 'parts'}` : null, m ? `${m} ${m === 1 ? 'line' : 'lines'} under` : null].filter(Boolean).join(' · ') || null
}
function parsedSection(r: Partial<SavedSection>): SavedSection {
  {
    const line = (l: Partial<SavedLine>): SavedLine => ({
      ...underOf(l, line),   // (items 3 · 4) its parts and its sub-lines
      name: typeof l.name === 'string' ? l.name : 'Item', description: typeof l.description === 'string' ? l.description : null, descriptionHtml: typeof l.descriptionHtml === 'string' ? l.descriptionHtml : null,
      qty: typeof l.qty === 'number' ? l.qty : 1, unit: typeof l.unit === 'string' ? l.unit : null, costMinor: typeof l.costMinor === 'number' ? l.costMinor : 0, markupMinor: typeof l.markupMinor === 'number' ? l.markupMinor : 0,
      discountPct: typeof l.discountPct === 'number' ? l.discountPct : 0, gstPct: typeof l.gstPct === 'number' ? l.gstPct : 9, room: typeof l.room === 'string' ? l.room : null, category: typeof l.category === 'string' ? l.category : null,
      section: typeof l.section === 'string' ? l.section : null, printAs: isPrintAs(l.printAs) ? l.printAs : null, printAsText: typeof l.printAsText === 'string' ? l.printAsText : null, highlight: isHighlight(l.highlight) ? l.highlight : null, icon: typeof l.icon === 'string' ? l.icon : null,
      vendor: typeof l.vendor === 'string' ? l.vendor : null, link: typeof l.link === 'string' ? cleanLink(l.link) ?? null : null,   // (REG-623)
      /* (REG-653, Q-10) older saved sections carry none of these: visible, counted, numbered, no rebate, no photo, no source */
      visibility: savedVisibility(l.visibility), optional: l.optional === true, noNumber: l.noNumber === true,
      rebateMinor: typeof l.rebateMinor === 'number' && l.rebateMinor > 0 ? Math.round(l.rebateMinor) : 0,
      thumb: typeof l.thumb === 'string' ? l.thumb : null, thumbCount: typeof l.thumbCount === 'number' ? l.thumbCount : typeof l.thumb === 'string' ? 1 : 0,
      priceBookItemId: typeof l.priceBookItemId === 'string' ? l.priceBookItemId : null,
      nameHtml: typeof l.nameHtml === 'string' ? l.nameHtml : null,   // (S44I — C2) cleaned again where it lands
      /* (UAT round 2026-11-01 — item 6) older saved sections carry none: the number prints, the markup is the amount, GST from the vendor */
      qtyText: typeof l.qtyText === 'string' ? cleanQtyText(l.qtyText) : null, markupPct: typeof l.markupPct === 'number' && Number.isFinite(l.markupPct) ? l.markupPct : null,
      markupFrom: typeof l.markupFrom === 'string' ? l.markupFrom : null, costGst: typeof l.costGst === 'string' ? l.costGst : null,
      /* (the pending calls build 2026-11-03 — cards p1-c1 · v1x-part-cents) older saved lines carry neither: a % discount, the cents */
      ...(l.discountMode === 'amount' ? { discountMode: 'amount', discountMinor: typeof l.discountMinor === 'number' && l.discountMinor > 0 ? Math.round(l.discountMinor) : 0 } : {}),
      ...(typeof l.rateE4 === 'number' && Number.isFinite(l.rateE4) ? { rateE4: Math.round(l.rateE4) } : {}),
    })
    return {
      name: typeof r.name === 'string' ? r.name : 'Section', description: typeof r.description === 'string' ? r.description : null, descriptionHtml: typeof r.descriptionHtml === 'string' ? r.descriptionHtml : null,
      ...groupMarks(r),
      lines: Array.isArray(r.lines) ? r.lines.map((l) => line(l ?? {})) : [],
      subs: Array.isArray(r.subs) ? r.subs.map((g) => ({ name: typeof g?.name === 'string' ? g.name : 'Section', description: typeof g?.description === 'string' ? g.description : null, descriptionHtml: typeof g?.descriptionHtml === 'string' ? g.descriptionHtml : null, ...groupMarks(g), lines: Array.isArray(g?.lines) ? g.lines.map((l) => line(l ?? {})) : [] })) : [],
    }
  }
}
/** The lines a saved section holds, sub-sections included — the popover's "n items". */
export const savedSectionCount = (s: SavedSection) => s.lines.length + s.subs.reduce((n, g) => n + g.lines.length, 0)

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** A plain description as the rich editor's paragraphs; a line that starts with "• " becomes a list item so old bullets keep their shape
    (REG-557; shared by the Items grid's Description dialog and, REG-653, the price book's item and section editors). (S44I — M3) A blank
    line between two lines stays a blank line, so opening and saving never closes it up. */
export function plainToHtml(text: string): string {
  const out: string[] = []
  let list: string[] = []
  const flush = () => { if (list.length) { out.push(`<ul>${list.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>`); list = [] } }
  const rows = text.replace(/\s+$/, '').split('\n')
  rows.forEach((l, k) => { const m = /^[•\-–*]\s+(.*)$/.exec(l); if (m) list.push(m[1]!); else { flush(); if (l.trim()) out.push(`<p>${escapeHtml(l)}</p>`); else if (k > 0 && rows[k - 1]!.trim()) out.push('<p><br></p>') } })
  flush()
  return out.join('')
}
/** The rich editor's text as it is kept: its plain words, and the HTML only when it carries lists or emphasis (REG-557's rule) — (S44I — M3,
    UAT rows 268 · 275, the triage's §12.3) or a shape plain words can't hold: more than one paragraph, a blank line, a break inside a line, an
    alignment, a kit colour (call C2). An edit that only aligned a line or split it into paragraphs was lost on save. */
export function keptText(html: string, blank: boolean): { text: string; html: string | null } {
  if (blank) return { text: '', html: null }
  const marks = /<(ul|ol|li|b|strong|i|em|u|s|strike|a)\b/i.test(html)
  const shaped = (html.match(/<(p|div|h[1-4]|blockquote)\b/gi) ?? []).length > 1 || /<br\b/i.test(html) || /text-align:\s*(center|right|justify)/i.test(html) || /\bdata-kit=/i.test(html) || /<img\b/i.test(html)   // (NB-07 (a)) a note's picture
  return { text: htmlToPlain(html), html: marks || shaped ? html : null }
}

/* ── (S44I — call C2 as recommended, his ask 2026-10-15; UAT rows 327 · 326 · 298 · 307; REVERSES REG-557's "no colour inside text") ──
   A line's name may carry bold, italic, underline, strike and line breaks, and a run in a brand-kit colour (`<span data-kit="KEY">`, a kit
   key — never a free hex; REG-556's kit-only rule kept). It passes the house allowlist (lib/rich-html.ts, S44Q) and is then narrowed to
   those marks; the plain name stays the line's `name` for search, the X-Ray and exports. */
export const NAME_TEXT_COLORS = ['ink', 'accent', 'second', 'red', 'grey'] as const   // (UAT round 2026-11-01, wave A — answer 5) + the Second accent
const NAME_TAGS = /^(b|strong|i|em|u|s|strike|br|span)$/i
/** A sanitised name body narrowed to the marks a name keeps: blocks become line breaks, lists / links / pictures their words, a span keeps its
    kit key only. Null when it says no more than its plain words. */
export function narrowNameHtml(clean: string | null | undefined): string | null {
  if (!clean) return null
  let out = clean
    .replace(/\r?\n/g, '<br>')   // the editor keeps a typed break as a newline (its body is pre-wrap); on paper it is a <br>
    .replace(/<\/(p|div|h[1-4]|li|blockquote)>\s*(?=<(p|div|h[1-4]|li|blockquote|ul|ol)\b)/gi, '<br>')
    .replace(/<\/(p|div|h[1-4]|li|blockquote)>/gi, '').replace(/<img\b[^>]*>/gi, '')
    .replace(/<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/gi, (m, close: string, tag: string, attrs: string) => {
      if (!NAME_TAGS.test(tag)) return ''
      if (tag.toLowerCase() !== 'span' || close) return `<${close}${tag.toLowerCase()}>`
      const kit = /\bdata-kit="([a-z0-9]+)"/i.exec(attrs)?.[1]   // (pending calls 2026-11-03, v1-hex) + the studio's own (own1…own6)
      return kit ? `<span data-kit="${kit}">` : '<span>'
    })
    .replace(/(<br>\s*)+$/i, '').replace(/^(\s*<br>)+/i, '')
  out = out.replace(/<span>([\s\S]*?)<\/span>/gi, '$1').trim()
  return /<(b|strong|i|em|u|s|strike|br)\b|data-kit=/i.test(out) ? out.slice(0, 4000) : null
}
/** A formatted name's plain words: its breaks read as spaces (a name is one line wherever it is plain). */
export const nameFromHtml = (html: string) => htmlToPlain(html.replace(/<br\s*\/?>/gi, ' ')).replace(/\s+/g, ' ').trim()

/** (REG-557) A formatted description's plain text: paragraphs and list items on their own lines, a bullet before each item. */
export function htmlToPlain(html: string): string {
  return html
    .replace(/<li[^>]*>/gi, '\n• ').replace(/<\/(p|div|h\d|li|ul|ol)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .split('\n').map((l) => l.trim()).filter(Boolean).join('\n')
}

/**
 * (UX audit Q7) The quote's own section for a trade: an item picked from the price book lands at the end of the section its Category
 * names — "Carpentry" finds "Carpentry", "Carpentry Works" or "Carpentry work" (a template's starter sections, REG-582) — else nowhere
 * (the caller adds it at the end). Top-level sections only; the first match wins.
 */
const tradeNorm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\s+works?$/, '')
export function sectionForTrade<T extends { name: string }>(sections: readonly T[], category: string | null | undefined): T | null {
  const want = category ? tradeNorm(category) : ''
  if (!want) return null
  return sections.find((g) => tradeNorm(g.name) === want) ?? null
}

/**
 * (Dane UAT 6.11, g-sections-trade) The trade a section stands for, read the other way from `sectionForTrade`: its own Category when it
 * carries one (a template's starter sections do — REG-497 files their lines under it), else the studio trade its name is ("Carpentry",
 * "Carpentry Works"). Null for anything else — a room ("Bathrooms"), a phase — so a line moved there keeps its own category. A line moved
 * into a section that stands for a trade takes it, so the quote prints it there when the template groups by trade (slices.tsx `labelOf`).
 */
export function tradeOfSection(section: { name: string; category: string | null }, trades: readonly string[]): string | null {
  const own = section.category?.trim()
  if (own) return own
  const want = tradeNorm(section.name)
  return want ? trades.find((t) => tradeNorm(t) === want) ?? null : null
}
