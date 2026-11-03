/**
 * "What your client sees" (REG-490, the Houzz preview panel done our way): the client-facing switches a quote can turn
 * per quote, seeded from its template. Cost and markup are never among them. Client-safe.
 */
import { changeMarkOf, ITEM_COLUMN_KEYS, ITEM_COLUMN_LABEL, type Block, type ItemsBlock, type ItemsColumnKey, type TemplateDesign } from './model'

export type ClientView = {
  columns: Record<ItemsColumnKey, boolean>
  descriptions: boolean
  photos: boolean
  hiddenItems: 'omit' | 'no-price'
  optionalWorks: boolean
  subtotalBreakdown: boolean
  paymentSchedule: boolean
  terms: boolean
  notes: boolean
  signature: boolean
  approvePerLine: boolean
  branding: boolean
  /** (REG-585) What the client sees priced: every line · one amount per section (the template's lump sum) · the total only. */
  amounts: 'lines' | 'sections' | 'total'
  /** (REG-595) On a revision: the removed lines struck through, the new and changed ones marked. */
  changes: boolean
  /** (S44F — NB-01) Which changes: since the last version (REG-595, as always) · every version since the first, each in its own colour with a key.
      Unset on a view stored before = the last version's. */
  changesSince: 'last' | 'all'
}
export const AMOUNTS_LABEL: Record<ClientView['amounts'], string> = { lines: 'A price on every line', sections: 'One amount per section', total: 'The total only' }

/** The template's own client view — what its blocks print. */
export function clientViewFromDesign(design: TemplateDesign): ClientView {
  const items = design.blocks.find((b): b is ItemsBlock => b.kind === 'items')
  const columns = Object.fromEntries((ITEM_COLUMN_KEYS as readonly ItemsColumnKey[]).map((k) => [k, items?.columns.find((c) => c.key === k)?.on ?? false])) as ClientView['columns']
  const has = (kind: string) => design.blocks.some((b) => b.kind === kind && !b.hidden)
  const totals = design.blocks.find((b) => b.kind === 'totals')
  return {
    columns, descriptions: (items?.descriptions ?? 'none') !== 'none', photos: items?.photos ?? false, hiddenItems: items?.hiddenItems ?? 'omit', optionalWorks: items?.optionalSection ?? true,
    subtotalBreakdown: totals?.kind === 'totals' ? totals.lines.some((l) => l.on && l.key !== 'total') : true, paymentSchedule: has('payments'), terms: has('terms'), notes: has('notes'), signature: has('signature') || design.blocks.some((b) => (b.kind === 'footer' || b.kind === 'header') && !b.hidden && b.elements.some((e) => e.kind === 'signature')),
    approvePerLine: false, branding: design.branding !== false,   // (pending calls 2026-11-03, card c31) a template may carry the line off
    amounts: items?.totalOnly ? 'total' : items?.lumpSum ? 'sections' : 'lines',   // (card c31) …and the total only
    changes: true,
    /* (S44F — NB-01) today's default · (UAT round 2026-11-01, wave A — item 5) a template that marks changes with revision numbers prints every
       revision's mark with the key of them all at the top (Urban Home's Q-N7: "Keep the R1, R2, R3 dates and labels at the top"); a quote can
       still say "Since the last version" in What your client sees */
    changesSince: changeMarkOf(items) === 'numbers' ? 'all' : 'last',
  }
}

export function parseClientView(json: string | null | undefined, base: ClientView): ClientView {
  if (!json) return base
  try { const raw = JSON.parse(json) as Partial<ClientView>; return { ...base, ...raw, columns: { ...base.columns, ...(raw.columns ?? {}) } } } catch { return base }
}
/** Which keys differ from the template's — the panel's "changed" marks and Reset. */
export function clientViewDiff(view: ClientView, base: ClientView): string[] {
  const out: string[] = []
  for (const k of Object.keys(base) as (keyof ClientView)[]) {
    if (k === 'columns') { for (const c of Object.keys(base.columns) as ItemsColumnKey[]) if (view.columns[c] !== base.columns[c]) out.push(`columns.${c}`) }
    else if (view[k] !== base[k]) out.push(k)
  }
  return out
}

/* ── (S44Q — row 352, his UAT ask 2026-10-15) One quote's view is kept ─────────────────────────────────────────────────────────────────────
   A quote stored its whole view, so a later change to its template never reached the switches it hadn't touched — and re-picking or changing
   the template wiped its choices (Spaces Studio: "removed the Unit price column … came back after reopening"). A quote now keeps only what IT
   changed, and carries those choices to another template or version wherever they still apply. Terms and Notes are the quote's own switches
   (the editor's "Show in client view") — never part of the stored view. */

/** A stored value is one the switch can hold (a save is a public endpoint). */
const fits = (k: keyof ClientView, v: unknown) => (k === 'hiddenItems' ? v === 'omit' || v === 'no-price' : k === 'amounts' ? v === 'lines' || v === 'sections' || v === 'total' : k === 'changesSince' ? v === 'last' || v === 'all' : typeof v === 'boolean')

/** The keys this quote changed from its template's view — what it stores; null = it follows its template. */
export function clientViewChoices(view: ClientView, base: ClientView): Partial<ClientView> | null {
  const out: Partial<Record<keyof ClientView, unknown>> = {}
  for (const k of Object.keys(base) as (keyof ClientView)[]) {
    if (k === 'terms' || k === 'notes') continue
    if (k === 'columns') {
      const cols: Partial<Record<ItemsColumnKey, boolean>> = {}
      for (const c of Object.keys(base.columns) as ItemsColumnKey[]) if (typeof view.columns[c] === 'boolean' && view.columns[c] !== base.columns[c]) cols[c] = view.columns[c]
      if (Object.keys(cols).length) out.columns = cols
    } else if (view[k] !== undefined && view[k] !== base[k] && fits(k, view[k])) out[k] = view[k]
  }
  return Object.keys(out).length ? (out as Partial<ClientView>) : null
}

/** A quote's stored view carried from the design it printed through to another one (re-picked or changed template, a version moved): its own
    choices that still differ from the new design's view and still apply — a column the new design's Items block has no place for is dropped. */
export function carryClientView(json: string | null | undefined, from: TemplateDesign, to: TemplateDesign): string | null {
  if (!json) return null
  const oldBase = clientViewFromDesign(from)
  const own = clientViewChoices(parseClientView(json, oldBase), oldBase)
  if (!own) return null
  const newBase = clientViewFromDesign(to)
  const items = to.blocks.find((b): b is ItemsBlock => b.kind === 'items')
  const has = new Set<string>(items?.columns.map((c) => c.key) ?? [])
  const cols = Object.fromEntries(Object.entries(own.columns ?? {}).filter(([k]) => has.has(k)))
  const next: ClientView = { ...newBase, ...own, columns: { ...newBase.columns, ...cols } }
  const kept = clientViewChoices(next, newBase)
  return kept ? JSON.stringify(kept) : null
}

/* ── (pending calls 2026-11-03 — card c31, his "As recommended"; Spaces Studio in 1.0, e99792f69) Save as template keeps what the client sees ──
   A studio tunes a quote for its client — Qty · Unit hidden, no item descriptions — and expects the template saved from it to print the same
   way. The quote's choices are laid into the new template's design: a column the quote hides is off; descriptions, photos, Amounts, hidden
   items, optional works, the sub-totals, the payment schedule, Terms, Notes, the signature and the "Powered by OpenMaison" line take the
   quote's setting. The source template and the quote are untouched. Pure. */

/** The design with the view's choices built in — what `clientViewFromDesign` then reads back as the template's own view. */
export function designForClientView(design: TemplateDesign, view: ClientView): TemplateDesign {
  const base = clientViewFromDesign(design)
  const blocks = design.blocks.map((b): Block => {
    if (b.kind === 'items') {
      const descriptions = view.descriptions === base.descriptions ? b.descriptions : view.descriptions ? (b.descriptions === 'none' ? 'full' : b.descriptions) : 'none'
      const { totalOnly: _t, ...rest } = b; void _t
      return { ...rest, columns: b.columns.map((c) => (c.key in view.columns && view.columns[c.key] !== base.columns[c.key] ? { ...c, on: view.columns[c.key] } : c)),
        descriptions, photos: view.photos, hiddenItems: view.hiddenItems, optionalSection: view.optionalWorks,
        lumpSum: view.amounts === 'sections', ...(view.amounts === 'total' ? { totalOnly: true } : {}) }
    }
    if (b.kind === 'totals' && view.subtotalBreakdown !== base.subtotalBreakdown) {
      /* off: the grand total alone; on (from a template that printed none): the sub-total, the discounts and GST again */
      return { ...b, lines: b.lines.map((l) => (l.key === 'total' ? l : { ...l, on: view.subtotalBreakdown && l.key !== 'pages' })) }
    }
    const shown = b.kind === 'payments' ? view.paymentSchedule : b.kind === 'terms' ? view.terms : b.kind === 'notes' ? view.notes : b.kind === 'signature' ? view.signature : null
    if (shown === null) return b
    const was = b.kind === 'payments' ? base.paymentSchedule : b.kind === 'terms' ? base.terms : b.kind === 'notes' ? base.notes : base.signature
    return shown === was ? b : { ...b, hidden: !shown }
  })
  const { branding: _b, ...rest } = design; void _b
  return { ...rest, blocks, ...(view.branding ? {} : { branding: false as const }) }
}

const listOf = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
/** (card c31) What the quote changed from its template, in a few plain words — the Save as template dialog's "— and what your client sees on it:
    Qty · Unit hidden, no item descriptions". Empty when the quote changed nothing. (invented copy: each phrase) */
export function clientViewWords(view: ClientView, base: ClientView): string[] {
  const out: string[] = []
  const cols = (Object.keys(base.columns) as ItemsColumnKey[])
  const hidden = cols.filter((k) => base.columns[k] && view.columns[k] === false).map((k) => ITEM_COLUMN_LABEL[k])
  const shown = cols.filter((k) => !base.columns[k] && view.columns[k] === true).map((k) => ITEM_COLUMN_LABEL[k])
  if (hidden.length) out.push(`${listOf(hidden)} hidden`)
  if (shown.length) out.push(`${listOf(shown)} shown`)
  const flip = (k: keyof ClientView, on: string, off: string) => { if (view[k] !== base[k]) out.push(view[k] ? on : off) }
  flip('descriptions', 'item descriptions', 'no item descriptions')
  flip('photos', 'item photos', 'no item photos')
  if (view.amounts !== base.amounts) out.push(AMOUNTS_LABEL[view.amounts].replace(/^./, (c) => c.toLowerCase()))
  if (view.hiddenItems !== base.hiddenItems) out.push(view.hiddenItems === 'no-price' ? 'hidden items shown without a price' : 'hidden items left out')
  flip('optionalWorks', 'optional works', 'no optional works')
  flip('subtotalBreakdown', 'the subtotal and discounts', 'the grand total only')
  flip('paymentSchedule', 'the payment schedule', 'no payment schedule')
  flip('terms', 'the Terms and Conditions', 'no Terms and Conditions')
  flip('notes', 'the additional notes', 'no additional notes')
  flip('signature', 'the signature block', 'no signature block')
  flip('branding', '“Powered by OpenMaison”', 'no “Powered by OpenMaison”')
  return out
}
