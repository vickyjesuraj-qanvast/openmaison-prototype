'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ds'
import { Dialog, FootStart } from '@/components/om/dialog'
import { Icon } from '@/components/om/icon'
import { PortalMenu } from '@/components/om/portal-menu'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { DropdownDivider, DropdownItem, DropdownLabel, MENU_WIDTH } from '@/components/leads/dropdown'
import type { QuoteItem } from '@/lib/db/schema'
import { costGstLabel, costGstOf, COST_GST_HELP, COST_GST_MODES, type CostGst } from '@/lib/quotes/internal-figures'
import { LINE_MARKUP_RULE, MARKUP_HINT, MARKUP_HOLDS, markupDefaultOf, markupOffDefault, markupPctText, parseMarkup, tradeDefaultOf, type MarkupDefault } from '@/lib/quotes/markup'
import { markupPct, money2, money4, pct, pricedPastCents, unitPriceE4 } from '@/lib/quotes/math'
import { readNumber } from '@/lib/quotes/arith'
import type { ItemPatch } from '@/app/quotes/items-actions'
import { useCancel, useSelectOnPress } from './cell-input'
import { useItemsCost } from './cost-context'
import styles from './items-table.module.css'

/** "trade default" · "section default" — the caption under a line on its default (the drawing's words). */
export const defaultCaption = (d: MarkupDefault) => (d.from === 'trade' ? 'trade default' : 'section default')
/** "Back to the trade's 33%" · "Back to the section's 35%" (the drawing's words). */
export const backTo = (d: MarkupDefault) => `Back to the ${d.from === 'trade' ? 'trade' : 'section'}’s ${markupPctText(d.pct)}`

/**
 * What a markup typed into a line means (UAT round 2026-11-01 — item 6b, row 349): "33%" or "×1.33" holds as a share of the cost — on its
 * default when it is the default's own % — and an amount ("S$95") is the line's own amount. Undefined = not a markup (the cell says so).
 */
export function typedMarkupPatch(raw: string, line: QuoteItem, def: MarkupDefault | null): ItemPatch | null | undefined {
  const read = parseMarkup(raw)
  if (read === undefined) return undefined
  if (read === null) return null
  if ('pct' in read) return def && Math.abs(read.pct - def.pct) < 0.005 ? { markupPct: def.pct, markupFrom: 'default' } : { markupPct: read.pct, markupFrom: 'own' }
  /* (the pending calls build 2026-11-03 — card v1x-part-cents) a part's markup typed past the cent ("S$0.825") keeps its fraction as the part's rate */
  if (line.kind === 'part') {
    const n = readNumber(raw.trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/^(-?)S?\$/i, '$1'))
    const e4 = Number.isFinite(n) ? Math.round(n * 10000) : NaN
    if (Number.isFinite(e4) && e4 % 100 !== 0) { const rate = line.costMinor * 100 + e4; return { markupMinor: Math.max(-line.costMinor, Math.round(rate / 100) - line.costMinor), rateE4: Math.max(0, rate), markupPct: null, markupFrom: 'own' } }
    return { markupMinor: Math.max(-line.costMinor, read.minor), markupPct: null, markupFrom: 'own', rateE4: null }
  }
  return { markupMinor: Math.max(-line.costMinor, read.minor), markupPct: null, markupFrom: 'own' }
}

/**
 * The Markup cell (item 6b, rows 349 · 613 — the drawing's line 1.2): at rest the amount and its share of the cost, "trade default" under a
 * line on its default, and a line's own markup in bold when it is not its default's (item 7's checker sees it). In the box: the line's % (or
 * its amount) to type over — "33%", "×1.33" or "S$95". While the box has the caret a small panel under it says how to type, offers the way
 * back to the default, and that a % holds when the cost changes.
 */
export function MarkupCell({ item, all, onPatch, onNote }: { item: QuoteItem; all: QuoteItem[]; onPatch: (p: ItemPatch) => void; onNote: (m: string) => void }) {
  const cost = useItemsCost()
  const [draft, setDraft] = useState<string | null>(null)
  const { cancel, takeCancel } = useCancel()
  const press = useSelectOnPress()
  const wrap = useRef<HTMLSpanElement>(null)
  const def = markupDefaultOf(all, item, cost.tradeMarkups, cost.trades)
  const onDefault = item.markupFrom === 'default' && !!def
  const off = markupOffDefault(all, item, cost.tradeMarkups, cost.trades)
  /* (the pending calls build 2026-11-03 — card v1x-part-cents) a part priced past the cent shows its markup to four decimals: "S$0.825 (33%)" */
  const fine = pricedPastCents(item)
  const markupE4 = unitPriceE4(item) - item.costMinor * 100
  const shownAmount = fine ? money4(markupE4) : money2(item.markupMinor)
  const share = typeof item.markupPct === 'number' ? item.markupPct : item.costMinor > 0 ? (fine ? markupPct(item) : (item.markupMinor / item.costMinor) * 100) : 0
  const base = typeof item.markupPct === 'number' ? markupPctText(item.markupPct).replace('−', '-') : fine ? String(Number((markupE4 / 10000).toFixed(4))) : (item.markupMinor / 100).toFixed(2)
  const start = useRef<string | null>(null)   // what the box held when it took the focus — only typing changes the line (cell-input's rule)
  const commit = () => {
    const skipped = skip.current; skip.current = false
    if (!takeCancel() && !skipped && draft !== null && draft.trim() !== (start.current ?? base)) {
      const p = typedMarkupPatch(draft, item, def)
      if (p === undefined) onNote(LINE_MARKUP_RULE)
      else if (p) onPatch(p)
    }
    setDraft(null)
  }
  /* the panel's way back: what was typed is dropped (the box keeps the caret — the row's press never took it), the line goes on its default */
  const skip = useRef(false)
  const back = () => { if (!def) return; skip.current = true; wrap.current?.querySelector('input')?.blur(); setDraft(null); onPatch({ markupPct: def.pct, markupFrom: 'default' }) }
  const hintOpen = draft !== null
  return (
    <>
      <span ref={wrap} className={styles.markupBox} data-own={off ? '' : undefined}>
        <input className={styles.input} data-edit="" data-money data-fit size={(draft ?? shownAmount).length + 2} inputMode="text" aria-label={`Markup of ${item.name}`}
               data-dirty={draft !== null && draft !== base ? '' : undefined} data-testid="markup-input"
               value={draft ?? shownAmount}
               onMouseDown={press.onMouseDown} onMouseUp={press.onMouseUp}
               onFocus={(e) => { setDraft(base); start.current = base; press.onFocused(e) }}
               onChange={(e) => setDraft(e.target.value.replace(/[^0-9.,%×xX*=+\-−–/S$s ]/g, ''))}
               onBlur={commit} onKeyDown={(e) => { if (e.key === 'Escape') cancel(e) }} />
      </span>
      <span className={styles.sub}>({pct(Number(share.toFixed(2)))})</span>
      {onDefault ? <span className={styles.markupFrom} data-testid="markup-from">{defaultCaption(def)}</span> : null}
      <PortalMenu open={hintOpen} anchor={wrap} onClose={() => setDraft(null)} role="menu" width={MENU_WIDTH.wide} autoFocus={false}>
        <div data-testid="markup-hint">
          <DropdownLabel>Markup for this line</DropdownLabel>
          <div className={styles.markupHint}>{MARKUP_HINT}</div>
          {def && !onDefault ? (
            <div onMouseDown={(e) => e.preventDefault()}>
              <DropdownItem onSelect={back} testId="markup-back">{backTo(def)}</DropdownItem>
            </div>
          ) : null}
          <DropdownDivider />
          <div className={styles.markupHint} data-quiet="">{MARKUP_HOLDS}</div>
        </div>
      </PortalMenu>
    </>
  )
}

/**
 * A section's markup cell (item 6b, row 613 — "a markup input field per category"): its sums as before, then what its lines start at — "default
 * 33% · trade", its own "35% · this section", or "Set a markup" — a press that opens the section's markup.
 */
export function SectionMarkup({ item, all, costMinor, markupMinor }: { item: QuoteItem; all: QuoteItem[]; costMinor: number; markupMinor: number }) {
  const cost = useItemsCost()
  const [open, setOpen] = useState(false)
  const trade = tradeDefaultOf(all, item, cost.tradeMarkups, cost.trades)
  const own = typeof item.markupPct === 'number' ? item.markupPct : null
  const words = own !== null ? `${markupPctText(own)} · this section` : trade ? `default ${markupPctText(trade.pct)} · trade` : 'Set a markup'
  return (
    <>
      <span className={styles.sum}>{money2(markupMinor)}</span><span className={styles.sub}>({pct(Number((costMinor > 0 ? (markupMinor / costMinor) * 100 : 0).toFixed(2)))})</span>
      <button type="button" className={styles.markupFromBtn} data-own={own !== null ? '' : undefined} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Markup for ${item.name || 'this section'}: ${words}`} data-testid="section-markup">
        {words}<Icon name="arrow_drop_down" size={16} />
      </button>
      <SectionMarkupDialog open={open} item={item} trade={trade} onClose={() => setOpen(false)} onSave={(typed) => { setOpen(false); cost.onSectionMarkup(item, typed) }} />
    </>
  )
}

/** The section's markup, typed (the house S dialog): "33%" or "×1.33"; Back to the trade's when it has its own. Lines on the default follow it. */
export function SectionMarkupDialog({ open, item, trade, onClose, onSave, nested = false }: { open: boolean; item: QuoteItem; trade: MarkupDefault | null; onClose: () => void; onSave: (typed: string | null) => void; /** over a phone's sheet or a pane */ nested?: boolean }) {
  const own = typeof item.markupPct === 'number' ? markupPctText(item.markupPct) : ''
  const [v, setV] = useState(own)
  const [err, setErr] = useState<string | null>(null)
  const [was, setWas] = useState(open)
  if (open !== was) { setWas(open); if (open) { setV(own || (trade ? markupPctText(trade.pct) : '')); setErr(null) } }
  const save = () => {
    const t = v.trim().replace(/^(-?[\d.,]+)$/, '$1%')   // a bare number here is a % — a section's markup is a share of the cost
    const read = t ? parseMarkup(t) : null
    if (read === undefined || (read && !('pct' in read))) { setErr('A section’s markup is a share of the cost — type 33% or ×1.33'); return }
    if (read && trade && Math.abs(read.pct - trade.pct) < 0.005 && !own) { onClose(); return }   // the trade's own %: nothing to set
    onSave(t || null)
  }
  return (
    <Dialog open={open} onClose={onClose} title="Section markup" subtitle={item.name || 'This section'} width={400} nested={nested}
            footer={<>{own && trade ? <FootStart><Button variant="secondary" appearance="text" onPress={() => onSave(null)} data-testid="section-markup-back">{backTo(trade)}</Button></FootStart> : null}
              <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button><Button onPress={save} data-testid="section-markup-save">Save</Button></>}>
      <TextField label="Markup" value={v} onChange={(x) => { setV(x); setErr(null) }} autoFocus error={err ?? undefined} inputMode="text" helper="Type 33% or ×1.33"
                 onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save() } }} />
      {/* (invented copy) what a section's markup does to its lines */}
      <p className={styles.markupNote}>{`Its lines on the default follow; a line you changed keeps its own.${trade ? ` The ${trade.name} default is ${markupPctText(trade.pct)}.` : ''}`}</p>
    </Dialog>
  )
}

/** The GST on cost cell (item 6a, row 498): None · 9% · Included — the line's own, else its vendor's ("9% · vendor"); a menu of the three. */
export function CostGstCell({ item, onPatch }: { item: QuoteItem; onPatch: (p: ItemPatch) => void }) {
  const cost = useItemsCost()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  const { mode, fromVendor } = costGstOf(item, cost.vendorGst)
  const vendorMode: CostGst | null = item.vendor ? (() => { const v = cost.vendorGst(item.vendor); return v === null ? null : v ? 'gst' : 'none' })() : null
  const label = `${costGstLabel(mode, cost.gstRate)}${fromVendor ? ' · vendor' : ''}`
  return (
    <>
      <button ref={ref} type="button" className={styles.pick} data-edit="" aria-haspopup="menu" aria-expanded={open} aria-label={`GST on the cost of ${item.name}: ${label}`} data-testid="cost-gst"
              onClick={() => setOpen((o) => !o)} onKeyDown={(e) => { if ((e.key === 'Backspace' || e.key === 'Delete') && item.costGst) { e.preventDefault(); onPatch({ costGst: null }) } }}>
        <span>{label}</span><span className={styles.pickChev}><Icon name="expand_more" size={16} /></span>
      </button>
      <PortalMenu open={open} anchor={ref} onClose={() => setOpen(false)} role="menu" width={MENU_WIDTH.detail} sheetTitle="GST on the cost">
        {vendorMode ? <DropdownItem onSelect={() => { setOpen(false); onPatch({ costGst: null }) }} role="menuitemradio" checked={!item.costGst} help={`${item.vendor} — Finance › Vendors`}>{`From the vendor · ${costGstLabel(vendorMode, cost.gstRate)}`}</DropdownItem> : null}
        {COST_GST_MODES.map((m) => (
          <DropdownItem key={m} onSelect={() => { setOpen(false); onPatch({ costGst: m }) }} role="menuitemradio" checked={item.costGst === m || (!item.costGst && !vendorMode && m === 'none')} help={COST_GST_HELP[m]}>{costGstLabel(m, cost.gstRate)}</DropdownItem>
        ))}
      </PortalMenu>
    </>
  )
}

/** (item 6a, rows 509 · 568 · 593) The Client qty cell: the words that print in place of the quantity — empty, it shows the quantity that prints, grey. */
export function ClientQtyCell({ item, onPatch, blankZero }: { item: QuoteItem; onPatch: (p: ItemPatch) => void; blankZero: boolean }) {
  const [draft, setDraft] = useState<string | null>(null)
  const { cancel, takeCancel } = useCancel()
  const value = item.qtyText ?? ''
  const commit = () => { if (!takeCancel() && draft !== null && draft.trim() !== value) onPatch({ qtyText: draft.trim() || null }); setDraft(null) }
  const shownQty = blankZero && !item.qty ? '' : Number.isInteger(item.qty) ? String(item.qty) : String(Number(item.qty.toFixed(2)))
  return (
    <Tooltip label="Prints in place of the quantity — a dash prints nothing" disabled={draft !== null}>
      <input className={styles.input} data-edit="" data-qty-text="" value={draft ?? value} placeholder={shownQty} aria-label={`Client qty of ${item.name}`} data-testid="client-qty"
             data-dirty={draft !== null && draft !== value ? '' : undefined} maxLength={40}
             onFocus={() => setDraft(value)} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Escape') cancel(e) }} />
    </Tooltip>
  )
}

/* ── used by the sheet and the pane (item-cards.tsx) ── */
/** The markup box's words in a line's sheet: its % when it holds one, else its amount. */
export const markupDraft = (i: QuoteItem) => (typeof i.markupPct === 'number' ? markupPctText(i.markupPct).replace('−', '-') : (i.markupMinor / 100).toFixed(2))