'use client'

import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { Switch } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { TextField } from '@/components/om/text-field'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { Tooltip } from '@/components/om/tooltip'
import { Chips } from '@/components/om/chips'
import { money2, pct, sharePct, type CategoryShare, type NamedDiscount, type QuoteTotals } from '@/lib/quotes/math'
import type { Studio } from '@/lib/settings/types'
import { decimalTyped } from '@/lib/format'
import styles from './items-section.module.css'
import { useVariation } from './variation-context'
import { signedMoney } from '@/lib/projects/money'
import { gradeName, type GradeNo, type QuoteGrades } from '@/lib/quotes/grades'   // (UAT round 2026-11-01, wave C — item 1)
import { roundingFigure, roundingLabel } from '@/lib/quotes/math'   // (the pending calls build 2026-11-03 — card p1-c13)
import { useQuoteLock } from './lock-context'   // (card c06)
import { InfoTip } from '@/components/om/info-tip'   // (RBI2 — Yash's INV-120)
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useHere } from '@/components/om/use-here'
import { withFrom } from '@/lib/nav'

export type Pricing = { additionalDiscountMode: 'pct' | 'amount'; additionalDiscountValue: number; gstEnabled: boolean; issuingEntity: string | null; /** (REG-559) the named discounts after the additional one */ discounts: NamedDiscount[]
  /** (S44O — call C3) the GST rounding stamped on the quote at its first send ('line' · 'rate'); null = today's rule for a quote not yet sent */ gstRule?: string | null
  /** (the pending calls build 2026-11-03 — card p1-c13) the grand total rounded: the step in whole dollars and the way; null = not rounded */
  totalRoundStep?: number | null; totalRoundMode?: string | null }

/** The most an additional discount can be in its mode: 100 % or the whole subtotal (REG-417 — the card shows the applied value). */
export const maxAdditional = (mode: Pricing['additionalDiscountMode'], subtotalMinor: number) => (mode === 'pct' ? 100 : Math.max(0, subtotalMinor) / 100)

export type SummaryProps = {
  /** (S44I — NB-06) the project this quote is the base of: the entity stays, and the line under the select says why */
  billsProject?: { /** (Yash's designs 2026-11-05, B13) the project's own id — the helper's Open P-… */ id: string; number: string; from: string } | null
  totals: QuoteTotals
  /** (REG-562 · REG-593) The studio's issuing entities (Company › Profile) with their GST registration; the first is the studio itself. */
  entities: { name: string; gstRegistered: boolean; retired?: boolean }[]
  gstLabel?: string
  pricing: Pricing
  studio: Studio
  owner: boolean
  onPricing: (patch: Partial<Pricing>) => void
  onRound: () => void
  /** (UAT round 2026-11-01, wave C — item 1, the drawing's "With E1 · With E0") the second grade's totals while the quote offers two, its names, the
      grade the client chose */
  totals2?: QuoteTotals | null
  grades?: QuoteGrades | null
  picked?: GradeNo | null
  /** (RBI2 — Yash's INV-120) the note beside Subtotal: "4 of 24 items have no amount. They print a word (FOC, Inclusive) and stay out of the subtotal." */
  wordedNote?: string | null
  /** (the sales demo 2026-11-30, Q25) every item row the quote holds — the Items tab's count; Subtotal counts the ones that price, and says "16 of 17" when they differ */
  itemsAll?: number
}

/**
 * Below the table (1260:31541): the Issued by field (was Issuing Entity) with its "GST registered" helper and the totals card (1271:36761):
 * Subtotal · n items, Discount, Additional Discount (% | S$ + amount), GST 9% switch, Total + Round Prices, and — for the
 * studio's owner only — the margin strip. Every figure is derived from the lines (lib/quotes/math.ts). The desktop's block;
 * ≤1024 the same pieces stand in the pinned strip's Adjust and Breakdown (items-touch-foot.tsx, Quotes on the move P-03).
 */
export function ItemsSummary({ shares, onPickCategory, ...rest }: SummaryProps & {
  /** (REG-532) By category — the subtotal split by the lines' categories; a row opens that bucket in View by: Category. */
  shares: CategoryShare[]
  onPickCategory: (name: string) => void
}) {
  return (
    <div className={styles.below}>
      <EntityField {...rest} />
      {shares.length ? <ItemsBreakdown shares={shares} onPick={onPickCategory} owner={rest.owner} /> : null}
      <TotalsCard {...rest} />
    </div>
  )
}

/** The Issuing Entity select with its GST line (REG-562 · REG-593 · NB-06). */
export function EntityField({ pricing, studio, entities, billsProject = null, onPricing }: Pick<SummaryProps, 'pricing' | 'studio' | 'entities' | 'billsProject' | 'onPricing'>) {
  const locked = !!useQuoteLock()   // (the pending calls build 2026-11-03 — card c06) who issued it and its GST stay as the client agreed
  const here = useHere(usePathname())   // (B13) the editor's own address, its `?from=` kept — the project's Back returns to the quote
  const entity = pricing.issuingEntity ?? studio.name
  const entityOptions = [...new Set([studio.name, ...entities.filter((e) => !e.retired).map((e) => e.name), ...(pricing.issuingEntity ? [pricing.issuingEntity] : [])])]   // (REG-647) retired entities stay where named
  /* (REG-593) The picked entity's GST registration — the studio's own from Settings, the others' from Company › Profile. */
  const registered = pricing.issuingEntity ? (entities.find((e) => e.name === pricing.issuingEntity)?.gstRegistered ?? true) : studio.gstRegistered
  return (
    <div className={styles.entity}>
      <TextField label="Issued by" value={entity} mode="select" size="s" options={entityOptions} disabled={!!billsProject || locked}
                 onChange={(v) => { const e = entities.find((x) => x.name === v); const reg = v === studio.name ? studio.gstRegistered : (e?.gstRegistered ?? true); onPricing({ issuingEntity: v === studio.name ? null : v, gstEnabled: reg }) }} />   {/* (REG-593) the entity brings its GST with it */}
      <span className={styles.entityHelper} data-testid="entity-helper">{billsProject ? `It bills ${billsProject.number}’s invoices — they are issued from ${billsProject.from}` : registered ? 'GST registered' : 'Not GST registered — no GST on this quote'}
        {/* (Yash's designs 2026-11-05, B13 — his INV-051's "Open project") the project the entity stays for, one press away; Back returns here */}
        {billsProject ? <> <Link href={withFrom(`/projects/${billsProject.id}`, here)} className={styles.entityLink} data-testid="entity-project">Open {billsProject.number}</Link></> : null}</span>
    </div>
  )
}

/**
 * The totals card (1271:36761). `touch` (C-09, Quotes on the move): the 24px mini boxes grown to 44 kept their 12px type, so under a finger
 * the additional discount and each named discount type in the DS `s` field (14, and 16 on iOS) — the unit select stays the 44 button.
 */
export function TotalsCard({ totals, pricing, owner, gstLabel = 'GST 9%', onPricing, onRound, touch = false, totals2 = null, grades = null, picked = null, wordedNote = null, itemsAll }: Pick<SummaryProps, 'totals' | 'pricing' | 'owner' | 'gstLabel' | 'onPricing' | 'onRound' | 'totals2' | 'grades' | 'picked' | 'wordedNote' | 'itemsAll'> & { touch?: boolean }) {
  /* (UAT round 2026-11-01, wave C — item 1, the drawing) two grades: each figure in two columns, "With E1 · With E0"; the chosen one marked once
     the client picks */
  const two = !!(totals2 && grades)
  const V = (a: number, b: number | null, strong = false, minus = false) => {
    const m = (v: number) => `${minus && v > 0 ? '−' : ''}${money2(v)}`
    if (!two || b === null) return <span className={`${styles.tvalue}${strong ? ` ${styles.total}` : ''}`}>{m(a)}</span>
    return <span className={`${styles.tvalues}${strong ? ` ${styles.total}` : ''}`} data-testid="grade-values"><span data-grade="1" data-picked={picked === 1 || undefined}>{m(a)}</span><span data-grade="2" data-picked={picked === 2 || undefined}>{m(b)}</span></span>
  }
  const variation = useVariation()   // (Projects round 5) a variation order's total is its change to the contract
  /* (the pending calls build 2026-11-03 — card c06) a confirmed or signed quote's totals read only: the discounts, the GST switch and the rounding
     stay as the client agreed — the figures show, the controls rest */
  const locked = !!useQuoteLock()
  const [modeOpen, setModeOpen] = useState(false)
  const modeRef = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState<string | null>(null)
  const cancelled = useRef(false)
  const max = maxAdditional(pricing.additionalDiscountMode, totals.subtotalMinor)
  const applied = Math.min(pricing.additionalDiscountValue, max)
  const shown = applied ? String(applied) : '0.00'
  const additionalOff = totals.additionalMinor - totals.discountLines.reduce((n, d) => n + d.minor, 0)   // (Q10) the additional discount's own amount: the total less the named ones
  const commit = () => {
    const c = cancelled.current; cancelled.current = false
    if (!c && draft !== null) { const n = Math.min(max, Number(draft)); if (Number.isFinite(n) && n >= 0 && n !== pricing.additionalDiscountValue) onPricing({ additionalDiscountValue: n }) }
    setDraft(null)
  }
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() }
    if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; e.currentTarget.blur() }
  }
  /* (REG-559) Named discounts: each row edits in place and writes the whole list; the applied amount prints on the right. */
  const discounts = pricing.discounts
  const setDiscounts = (next: NamedDiscount[]) => onPricing({ discounts: next })
  const patchDiscount = (id: string, patch: Partial<NamedDiscount>) => setDiscounts(discounts.map((d) => (d.id === id ? { ...d, ...patch } : d)))
  return (
    <div className={styles.totals} data-testid="quote-totals" data-touch={touch || undefined} data-grades={two || undefined}>
      {two && grades ? (
        <div className={styles.trow} data-testid="grade-heads">
          <span className={styles.tlabel} />
          <span className={styles.tvalues} data-heads=""><span data-picked={picked === 1 || undefined}>With {gradeName(grades, 1)}{picked === 1 ? ' · chosen' : ''}</span><span data-picked={picked === 2 || undefined}>With {gradeName(grades, 2)}{picked === 2 ? ' · chosen' : ''}</span></span>
        </div>
      ) : null}
      <div className={styles.trow}>
        <span className={`${styles.tlabel} ${styles.tlabelTight}`}>Subtotal <span className={styles.dot}>·</span> <span className={styles.count}>{totals.itemCount}{itemsAll !== undefined && itemsAll !== totals.itemCount ? ` of ${itemsAll}` : ''} {(itemsAll ?? totals.itemCount) === 1 ? 'item' : 'items'}</span>
          {/* (RBI2 — Yash's INV-120, REG-5193) the lines that print a word in place of their amount, said beside the count they stay out of */}
          {wordedNote ? <span className={styles.wordedTip}><InfoTip text={wordedNote} label="Items with no amount" size={24} testId="subtotal-worded" /></span> : null}</span>
        {V(totals.subtotalMinor, totals2?.subtotalMinor ?? null)}
      </div>
      {/* (the restore 2026-10-31, R-173 · R-174 — the calm UI build's 4-29 had shown these two only once they held a value) the mock's rows
          (1271:36761) at rest: the lines' Discount, and the quote's Additional discount with its % | S$ and amount */}
      <div className={styles.trow}>
        <span className={styles.tlabel}>Discount {totals.discountMinor > 0 ? <><span className={styles.dot}>·</span> <span className={styles.count}>in the subtotal</span></> : null}</span>   {/* (the sales demo 2026-11-30, Q10 — invented copy) the lines' discounts are already taken off the Subtotal above: the card can be added by hand */}
        {V(totals.discountMinor, totals2?.discountMinor ?? null)}
      </div>
      <div className={`${styles.trow} ${styles.trowStack}`}>   {/* (wave E, phone-4) on a phone the label takes its line, the % | S$ and the amount the next */}
        <span className={styles.tlabel}>Additional discount</span>
        <span className={styles.tcontrols}>
          <button ref={modeRef} type="button" className={`${styles.mini} ${styles.miniSelect}`} aria-haspopup="menu" aria-expanded={modeOpen} aria-label="Additional discount unit" disabled={locked} onClick={() => setModeOpen((o) => !o)}>
            {pricing.additionalDiscountMode === 'amount' ? 'S$' : '%'}<Icon name="expand_more" size={16} />
          </button>
          {/* (REG-728) the standard 200 */}
          <PortalMenu open={modeOpen} anchor={modeRef} onClose={() => setModeOpen(false)} role="menu" width={MENU_WIDTH.standard} sheetTitle="Additional discount">
            <DropdownItem role="menuitemradio" checked={pricing.additionalDiscountMode === 'pct'} onSelect={() => { setModeOpen(false); onPricing({ additionalDiscountMode: 'pct' }) }}>%</DropdownItem>
            <DropdownItem role="menuitemradio" checked={pricing.additionalDiscountMode === 'amount'} onSelect={() => { setModeOpen(false); onPricing({ additionalDiscountMode: 'amount' }) }}>S$</DropdownItem>
          </PortalMenu>
          {touch ? (
            <span className={styles.touchBox}>
              <TextField label="Additional discount" size="s" numeric="decimal" value={draft ?? shown} onChange={(v) => setDraft(v)} onBlur={commit} onKeyDown={onKey} disabled={locked}
                         inputProps={{ onFocus: () => setDraft(applied ? String(applied) : '') }} />
            </span>
          ) : (
            <input className={`${styles.mini} ${styles.miniInput}`} inputMode="decimal" aria-label="Additional discount" value={draft ?? shown} readOnly={locked}
                   onFocus={() => setDraft(applied ? String(applied) : '')}
                   onChange={(e) => setDraft(e.target.value.replace(/[^0-9.]/g, ''))} onBlur={commit} onKeyDown={onKey} />
          )}
        </span>
      </div>
      {/* (the sales demo 2026-11-30, Q10) what the additional discount takes off, as every named discount's row says it: a figure of its own under its controls, only while it takes something off */}
      {additionalOff > 0 ? (
        <div className={styles.trow} data-testid="additional-discount-amount">
          <span className={styles.tlabel} aria-hidden />
          {V(additionalOff, two && totals2 ? totals2.additionalMinor - totals2.discountLines.reduce((n, d) => n + d.minor, 0) : null, false, true)}
        </div>
      ) : null}
      {discounts.map((d) => <DiscountRow key={d.id} d={d} applied={totals.discountLines.find((x) => x.id === d.id)?.minor ?? 0} applied2={totals2 ? totals2.discountLines.find((x) => x.id === d.id)?.minor ?? 0 : null} subtotalMinor={totals.subtotalMinor} touch={touch} locked={locked} onPatch={(p) => patchDiscount(d.id, p)} onRemove={() => setDiscounts(discounts.filter((x) => x.id !== d.id))} />)}
      {discounts.length < 10 && !locked ? (
        <button type="button" className={styles.addDisc} data-testid="add-discount" onClick={() => setDiscounts([...discounts, { id: `d-${Date.now().toString(36)}`, label: '', mode: 'pct', value: 0 }])}>
          <Icon name="add" size={16} />Add a discount
        </button>
      ) : null}
      <div className={styles.trow}>
        <span className={`${styles.tlabel} ${styles.switchLabel}`}>{gstLabel} <Switch size="sm" isSelected={pricing.gstEnabled} isDisabled={locked} onChange={(v: boolean) => onPricing({ gstEnabled: v })} aria-label="Apply GST" /></span>
        {V(totals.gstMinor, totals2?.gstMinor ?? null)}
      </div>
      {/* (the pending calls build 2026-11-03 — card p1-c13, the drawing) the grand total rounded: its own line under GST, as it prints above the Total;
          the ✕ takes it off (with Undo, the section's snackbar) */}
      {pricing.totalRoundStep ? (
        <div className={styles.trow} data-testid="rounding-row">
          <span className={styles.tlabel}>{roundingLabel(pricing.totalRoundStep)}
            {locked ? null : <Tooltip label="Stop rounding the total"><button type="button" className={styles.discRemove} aria-label="Stop rounding the total" data-testid="rounding-remove" onClick={() => onPricing({ totalRoundStep: null, totalRoundMode: null })}><Icon name="close" size={16} /></button></Tooltip>}</span>
          {two && totals2 ? <span className={styles.tvalues} data-testid="grade-values"><span data-grade="1" data-picked={picked === 1 || undefined}>{roundingFigure(totals.roundingMinor)}</span><span data-grade="2" data-picked={picked === 2 || undefined}>{roundingFigure(totals2.roundingMinor)}</span></span>
            : <span className={styles.tvalue} data-testid="rounding-value">{roundingFigure(totals.roundingMinor)}</span>}
        </div>
      ) : null}
      <div className={styles.rule} />
      <div className={styles.trow}>
        <span className={`${styles.tlabel} ${styles.totalLabel}`}><span className={styles.total}>{variation ? 'Change to the contract' : 'Total'}</span>{variation || locked ? null : <button type="button" className={styles.roundLink} onClick={onRound} data-testid="items-round">Round prices</button>}</span>{/* (the restore 2026-10-31, R-172) the mock's link beside the figure it rounds, at every width again (the calm UI build had moved the desk's into the Items ⋮) */}
        {two ? V(totals.totalMinor, totals2?.totalMinor ?? null, true) : <span className={`${styles.tvalue} ${styles.total}`}>{money2(totals.totalMinor)}</span>}
      </div>
      {owner ? (
        <div className={styles.margin}>
          <span className={styles.marginLabel}><Icon name="visibility_off" size={16} />Margin · owners only</span>
          {/* The strip prints whole dollars ("S$7,220", 1271:36761): the cents are the card's, not the owner's glance. */}
          <span className={styles.marginValue}>{two && grades ? `${gradeName(grades, 1)} ` : ''}{pct(Number(totals.marginPct.toFixed(1)))}<span className={styles.dot}>·</span>{money2(Math.round(totals.marginMinor / 100) * 100).replace(/\.00$/, '')}
            {two && grades && totals2 ? <><span className={styles.dot}>|</span>{gradeName(grades, 2)} {pct(Number(totals2.marginPct.toFixed(1)))}<span className={styles.dot}>·</span>{money2(Math.round(totals2.marginMinor / 100) * 100).replace(/\.00$/, '')}</> : null}</span>   {/* (wave C — item 1) each grade's margin — its cost is its own */}
        </div>
      ) : null}
    </div>
  )
}

/**
 * (REG-559) One named discount (the testers' "several additional discounts with their own words"): the word the client reads, its
 * % | S$ select, the value, and the applied amount on the right — rows of the totals card's own 24px boxes. Remove drops the row.
 * `touch` (C-09): the word and the value in the DS `s` field, the remove on the house 24 icon button (its own 44 box).
 */
function DiscountRow({ d, applied, applied2 = null, subtotalMinor, touch, locked = false, onPatch, onRemove }: { d: NamedDiscount; applied: number; /** (wave C — item 1) the second grade's */ applied2?: number | null; subtotalMinor: number; touch: boolean; /** (card c06) read only */ locked?: boolean; onPatch: (p: Partial<NamedDiscount>) => void; onRemove: () => void }) {
  const [modeOpen, setModeOpen] = useState(false)
  const modeRef = useRef<HTMLButtonElement>(null)
  const [label, setLabel] = useState<string | null>(null)
  const [value, setValue] = useState<string | null>(null)
  const max = maxAdditional(d.mode, subtotalMinor)
  const commitLabel = () => { if (label !== null && label.trim() !== d.label) onPatch({ label: label.trim() }); setLabel(null) }
  const commitValue = () => { if (value !== null) { const n = Math.min(max, Number(value)); if (Number.isFinite(n) && n >= 0 && n !== d.value) onPatch({ value: n }) } setValue(null) }
  const onKey = (commit: () => void) => (e: KeyboardEvent<HTMLElement>) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } if (e.key === 'Escape') { e.preventDefault(); setLabel(null); setValue(null); e.currentTarget.blur(); commit() } }
  const unit = (
    <>
      <button ref={modeRef} type="button" className={`${styles.mini} ${styles.miniSelect}`} aria-haspopup="menu" aria-expanded={modeOpen} aria-label="Discount unit" disabled={locked} onClick={() => setModeOpen((o) => !o)}>
        {d.mode === 'amount' ? 'S$' : '%'}<Icon name="expand_more" size={16} />
      </button>
      {/* (REG-728) the standard 200 */}
      <PortalMenu open={modeOpen} anchor={modeRef} onClose={() => setModeOpen(false)} role="menu" width={MENU_WIDTH.standard} sheetTitle="Discount unit">
        <DropdownItem role="menuitemradio" checked={d.mode === 'pct'} onSelect={() => { setModeOpen(false); onPatch({ mode: 'pct', value: Math.min(100, d.value) }) }}>%</DropdownItem>
        <DropdownItem role="menuitemradio" checked={d.mode === 'amount'} onSelect={() => { setModeOpen(false); onPatch({ mode: 'amount' }) }}>S$</DropdownItem>
      </PortalMenu>
    </>
  )
  if (touch) {
    return (
      <div className={`${styles.trow} ${styles.discRow} ${styles.discRowTouch}`} data-testid="named-discount">
        <span className={styles.touchBox}><TextField label="Discount name" size="s" value={label ?? d.label} onChange={(v) => setLabel(v)} onBlur={commitLabel} onKeyDown={onKey(commitLabel)} disabled={locked} inputProps={{ onFocus: () => setLabel(d.label) }} /></span>
        <span className={styles.discTouchRight}>
          {unit}
          <span className={styles.touchBox}><TextField label="Value" size="s" numeric="decimal" value={value ?? (d.value ? String(d.value) : '0.00')} onChange={(v) => setValue(decimalTyped(v, 2))} onBlur={commitValue} onKeyDown={onKey(commitValue)} disabled={locked} inputProps={{ onFocus: () => setValue(d.value ? String(d.value) : '') }} /></span>
          <span className={styles.discAmount}>−{money2(applied)}{applied2 !== null ? ` · −${money2(applied2)}` : ''}</span>
          {locked ? null : <Tooltip label="Remove this discount"><IconButton icon="close" label="Remove this discount" size={24} variant="bare" iconSize={20} onClick={onRemove} /></Tooltip>}
        </span>
      </div>
    )
  }
  return (
    <div className={`${styles.trow} ${styles.discRow}`} data-testid="named-discount">
      <input className={`${styles.mini} ${styles.discLabel}`} aria-label="Discount name" placeholder="Discount name" value={label ?? d.label} readOnly={locked}
             onFocus={() => setLabel(d.label)} onChange={(e) => setLabel(e.target.value)} onBlur={commitLabel} onKeyDown={onKey(commitLabel)} />
      {unit}
      <input className={`${styles.mini} ${styles.miniInput} ${styles.discValue}`} inputMode="decimal" aria-label="Discount value" value={value ?? (d.value ? String(d.value) : '0.00')} readOnly={locked}
             onFocus={() => setValue(d.value ? String(d.value) : '')} onChange={(e) => setValue(decimalTyped(e.target.value, 2))} onBlur={commitValue} onKeyDown={onKey(commitValue)} />
      <span className={styles.discAmount}>−{money2(applied)}{applied2 !== null ? ` · −${money2(applied2)}` : ''}</span>
      {locked ? null : <Tooltip label="Remove this discount"><button type="button" className={styles.discRemove} aria-label="Remove this discount" onClick={onRemove}><Icon name="close" size={16} /></button></Tooltip>}
    </div>
  )
}

/**
 * (REG-532) By category (1.0's block, placed in 2.0 under Issuing Entity beside the totals card — owner 2026-09-18): the caption
 * eyebrow the section uses, then one 24px row per category the quote prices — name · a 6px primary bar · its share of the subtotal
 * (one decimal under 10). Two columns, filled down the left first, so eleven categories stand about as tall as the totals card;
 * a category whose lines carry no price reads "n · no cost" with an empty bar. A row is a button: it switches View by to Category
 * and opens that bucket alone. Internal — it never prints in Preview or the client view.
 */
export function ItemsBreakdown({ shares, onPick, owner }: { shares: CategoryShare[]; onPick: (name: string) => void; owner: boolean }) {
  const rows = Math.ceil(shares.length / 2)
  /* (REG-623, parity Q-14) Owners read each category's margin as well — 1.0's margin panel "By Category": the category's lines against
     what they cost the studio, before the quote's own discounts; the bar shades by 1.0's bands (20 % and up green, 10–20 yellow, under
     10 red). The share stays the default for everyone. */
  const [mode, setMode] = useState<'share' | 'margin'>('share')
  const margin = owner && mode === 'margin'
  const variation = useVariation()   // (fix-D, D-07)
  const band = (p: number) => (p >= 20 ? 'good' : p >= 10 ? 'fair' : 'low')
  return (
    <section className={styles.bycat} aria-label="By trade" data-testid="items-by-category">
      <div className={styles.bycatHead}>
        <span>By trade <span className={styles.bycatMeta}>· {shares.length} · {margin ? 'margin before the quote’s discounts' : 'share of the subtotal'}</span></span>{/* (the restore 2026-10-31, R-181) what the bars are, said again */}
        {owner ? <Chips className={styles.bycatMode} label="Show" options={[{ value: 'share', label: 'Share' }, { value: 'margin', label: 'Margin' }]} value={mode} onChange={(v) => setMode(v === 'margin' ? 'margin' : 'share')} testId="bycat-mode" /> : null}
      </div>
      <div className={styles.shares} style={{ '--rows': rows } as CSSProperties}>
        {shares.map((c) => (
          <Tooltip key={c.name} label={margin && c.marginPct !== null ? `${money2(c.totalMinor - c.costMinor)} on ${money2(c.totalMinor)} · open ${c.name} in View by: Trade` : `Open ${c.name} in View by: Trade`}>
            <button type="button" className={styles.share} data-testid="items-share" onClick={() => onPick(c.name)}>
              <span className={styles.shareName}>{c.name}</span>
              {margin ? (
                <span className={styles.track} aria-hidden><span className={styles.fill} data-band={c.marginPct === null ? undefined : band(c.marginPct)} style={{ width: `${Math.max(0, Math.min(100, c.marginPct ?? 0)).toFixed(1)}%` }} /></span>
              ) : (
                <span className={styles.track} aria-hidden><span className={styles.fill} style={{ width: `${Math.min(100, c.pct).toFixed(1)}%` }} /></span>
              )}
              {margin
                ? (c.marginPct === null
                    ? <span className={styles.shareVal} data-none="">{c.count} <span className={styles.dot}>·</span> no price</span>
                    : <span className={styles.shareVal} data-neg={c.marginPct < 0 || undefined} data-testid="items-share-margin">{c.marginPct < 0 ? '−' : ''}{sharePct(Math.abs(c.marginPct))}</span>)
                : variation && c.totalMinor !== 0
                  ? <span className={styles.shareVal} data-neg={c.totalMinor < 0 || undefined} data-testid="items-share-change">{signedMoney(c.totalMinor)}</span>   /* (fix-D, D-07) a variation order's category reads its change */
                  : c.totalMinor > 0
                  ? <span className={styles.shareVal}>{sharePct(c.pct)}</span>
                  : <span className={styles.shareVal} data-none="">{c.count} <span className={styles.dot}>·</span> no cost</span>}
            </button>
          </Tooltip>
        ))}
      </div>
    </section>
  )
}
