'use client'

import { moduleLabel } from '@/lib/settings/modules'   // (One Settings 2026-11-28) the row's name in the studio's word (Quote rules · Quotation rules)
import { useEffect, useId, useState } from 'react'
import { Button } from '@/components/ds'
import { MSG } from '@/lib/forms'
import { Dialog } from '@/components/om/dialog'
import { Icon } from '@/components/om/icon'
import { TextField } from '@/components/om/text-field'
import { useSnackbar } from '@/components/om/snackbar'
import { RichEditor } from '@/components/quotes/editor/text/rich-editor'
import { WritingHelp } from '@/components/writing/writing-help'
import { isBlankHtml } from '@/lib/quotes/text'
import { readFileAsDataUrl } from '@/lib/templates/files'
import { ReadOnlyScope } from '@/components/om/read-only'
import { ReadOnlyNote } from '@/components/company/read-only-note'
import { money2, pct } from '@/lib/quotes/math'
import { ITEM_KINDS, ITEM_KIND_LABEL, UNITS, cleanLink, isItemKind, keptText, plainToHtml } from '@/lib/quotes/items-model'
import { ago } from '@/lib/templates/ago'
import { CHANGE_WORD, changeLine, type ItemChange } from '@/lib/company/price-book-changes'
import type { PriceBookItem } from '@/lib/db/schema'
import { listItemHistory, type PriceBookItemInput } from '@/app/company/price-book-actions'
import { ProposalBar } from './proposal-bar'
import { VendorNameField } from '@/components/finance/vendor-name-field'
import { useVendorDirectory } from '@/components/finance/use-vendor-directory'
import { spellVendor } from '@/lib/finance/model'
import { WASTE_MAX, cleanWaste, orderedQty } from '@/lib/company/price-book-waste'
import styles from './price-book.module.css'
import { sanitizeRichHtml } from '@/lib/rich-html'   // (S44Q, triage §12.1) the saved words drawn through the house allowlist
import { moneyTyped } from '@/lib/format'
import { TRADES_RULE } from '@/lib/settings/trades'
import { NewCategoryDialog } from './new-category-dialog'
import { NewUnitDialog } from './new-unit-dialog'   // (S44I — M9)
import { SubCategoryField } from './sub-category-field'   // (sub-categories 2026-11-04)
import { Switch } from '@/components/ds'
import { tradeKey } from '@/lib/settings/types'
import { markupFromPct, markupPctText } from '@/lib/quotes/markup'   // (UAT round 2026-11-01 — item 6b)
import { HowItWorks } from './how-it-works'
import { BuiltFromParts } from './built-from-parts'   // (the pending pass 2026-11-03, B-Q2)
import { UNITS_RULE } from '@/lib/settings/units'
import { PERSONAL_LINE } from '@/lib/company/price-book-rules'   // (UAT round 2026-11-01, row 551)
import { TiersField } from './tiers-field'   // (Cut 8 — Yash's INV-111, REG-5300…)
import { draftsOf, parseTiers, tierDraftErrors, tiersFromDrafts, type TierDraft } from '@/lib/quotes/tiers'
import { parseSavedUnder } from '@/lib/quotes/items-model'

type Draft = { name: string; description: string; html: string; kind: string; unit: string; cost: string; markup: string; /** (S44P, M8) the unit price as typed — cost + markup */ price: string; category: string; vendor: string; link: string; thumb: string | null; waste: string
  /** (UAT round 2026-11-01 — item 6b) on a quote it takes its trade's default markup */ follows: boolean
  /** (the pending calls build 2026-11-03, card p1-c8) More details */ sku: string; sub: string; note: string
  /** (Cut 8 — Yash's INV-111) the volume tiers, as typed */ tiers: TierDraft[] }
const toDraft = (i: PriceBookItem | null): Draft => ({ name: i?.name ?? '', description: i?.description ?? '', html: i?.descriptionHtml || plainToHtml(i?.description ?? ''), kind: ITEM_KIND_LABEL[isItemKind(i?.kind) ? i.kind : 'purchase'], unit: i?.unit ?? 'Pieces', cost: i ? (i.costMinor / 100).toFixed(2) : '', markup: i ? (i.markupMinor / 100).toFixed(2) : '', price: i ? ((i.costMinor + i.markupMinor) / 100).toFixed(2) : '', category: i?.category ?? '', vendor: i?.vendor ?? '', link: i?.link ?? '', thumb: i?.thumb ?? null, waste: i?.wastePct ? String(i.wastePct) : '', follows: !!i?.markupFollowsTrade, sku: i?.sku ?? '', sub: i?.subCategory ?? '', note: i?.internalNote ?? '', tiers: draftsOf(parseTiers(i?.tiersJson)) })
const toMinor = (s: string) => { const n = Number(s.replace(/,/g, '')); return Number.isFinite(n) ? Math.round(n * 100) : 0 }   // (REG-651) dollars and cents, as typed
const fmt = (minor: number) => (minor / 100).toFixed(2)
/** (S44P, M8 — rows 346 · 347) A markup as typed may carry a minus — an item sold under its cost; dollars and cents after it (REG-651). */
const signedMoney = (raw: string) => `${/^\s*[-−–]/.test(raw) ? '-' : ''}${moneyTyped(raw)}`
const kindOf = (label: string) => ITEM_KINDS.find((k) => ITEM_KIND_LABEL[k] === label) ?? 'purchase'
const HISTORY_SHOWN = 6
/** (the calm UI build 2026-10-27, the UI audit's 4-40) "How the Price book works". (The restore 2026-10-31, R-237) the field helpers are under
    their fields again, so the fold keeps only what they don't say: the old subtitle's rule, where the lists live and how to add to them, where
    vendors come from. */
const howItems = () => [   // (One Settings 2026-11-28) read when drawn — the row's name in the studio's word
  'Lines already on a quote keep what they copied; new picks take these values.',
  `Units and trades are the studio’s own lists — Settings › ${moduleLabel('quotes')}. “New unit…” and “New trade…” at the foot of each list add one.`,
  'Vendor: who supplies it — the same product from two vendors is two items. Vendors come from Finance › Vendors.',
]
/** (Dane UAT 3.10) The item changed under the open dialog (a Bring back, its Undo): each box the member left alone follows the item; a box
    they typed in keeps what they typed. */
const follow = (cur: Draft, was: Draft, next: Draft): Draft => {
  const out = { ...cur }
  for (const k of Object.keys(next) as (keyof Draft)[]) if (cur[k] === was[k] || (k === 'tiers' && JSON.stringify(cur.tiers) === JSON.stringify(was.tiers))) (out as Record<keyof Draft, unknown>)[k] = next[k]   // (Cut 8) the tiers, as a list
  /* (S44P, M8) the three prices stay in step: a cost or markup that followed moves the unit price with it */
  if ((out.cost !== cur.cost || out.markup !== cur.markup) && !(out.cost.trim() === '' && out.markup.trim() === '')) out.price = fmt(Math.max(0, toMinor(out.cost) + toMinor(out.markup)))
  return out
}
/** Whether a History entry's earlier values differ from the item's now — Bring back would change something. */
const differs = (item: PriceBookItem, h: ItemChange) => Object.entries(h.changes).some(([f, [before]]) => (f === 'price' ? item.costMinor + item.markupMinor : (item as Record<string, unknown>)[f] ?? null) !== (before ?? null))   // (pending modules S41b-1) a price line reads the item's price

/**
 * (REG-594) One item of My Items, new or edited: what the Add Item popover and a picked line copy — name, description, kind,
 * unit, cost and markup (the unit price follows), category and vendor. The M 600 modal shell; amounts filter as typed (REG-150).
 * (REG-652, price book parity Q-03…Q-05) A member who may only read opens it read-only with the line that says why; a Designer's new
 * item is a proposal ("Propose an item"); a proposed item carries the proposal bar; an existing item ends on its History.
 * (REG-653, price book parity Q-08) An item carries what a line copies: its description with its shape (the house rich editor, REG-557),
 * a product or spec page, and its photo — shown, replaced and removed here, on the card and in the Add Item box.
 * (one-home N-16) Its Vendor picks from Company › Finance › Vendors (type-ahead; a new name added there, else kept as typed) and is saved as
 * the directory spells it — so renaming or merging the vendor there follows onto the item.
 * (pending modules S12 — 1.0's waste factor) A Purchase item carries its **Waste (%)**: the share a purchase order made from the signed quote
 * orders on top of the quoted quantity (lib/company/price-book-waste.ts) — offered for a Purchase, and on any item that already carries one.
 */
const NO_CATEGORY = 'No trade'   // (the calm UI build 2026-10-27, the UI audit's 4-01) the item's grouping is its Trade on screen; the stored field stays `category`
export function ItemDialog({ open, item, onClose, onSave, trades = [], proposing = false, personal = false, readOnly = null, proposal = null, now, onBringBack, costs = true, canAddTrade = false, units: studioUnits = UNITS, canAddUnit = false, tradeMarkups = {}, subNames }: {
  /** (sub-categories 2026-11-04) a trade's names for More details › Sub-category: its list (Settings › Trades) and every name its items carry */
  subNames?: (trade: string) => { options: string[]; list: string[] }
  /** (UAT round 2026-11-01 — item 6b) each trade's default markup (Settings › Trades) — the item may follow its trade's */
  tradeMarkups?: Record<string, number>
  /** (pending modules S41b-1 — 1.0's Cost & Margin Visibility) the member sees costs — else one Unit price box in place of Cost and Markup: the
      item came with its cost folded into its price, so its mark-up box IS its price, and the server keeps the stored cost on the save */
  costs?: boolean
  open: boolean; item: PriceBookItem | null; onClose: () => void; onSave: (input: PriceBookItemInput) => void | Promise<unknown>
  /** (REG-651, Q-07) the studio's trades */ trades?: string[]
  /** (S44I — M9) the studio's units — Settings › Quotes & pricing › Units */ units?: readonly string[]
  /** (S44I — M9, S44P's "New category…" as the pattern) the viewer may add a unit — an Owner or an Admin: the Unit list's "New unit…" makes one; else it says why */
  canAddUnit?: boolean
  /** (S44P, row 319) the viewer may add a trade — an Owner or an Admin: the Category list's "New category…" makes one; else it says why */
  canAddTrade?: boolean
  /** A new item from someone who doesn't run the book: it is proposed. */ proposing?: boolean
  /** (UAT round 2026-11-01, row 551) a new personal item — its maker's alone, never the studio's book */ personal?: boolean
  /** Why the viewer may only read this item, else null. */ readOnly?: string | null
  /** A proposed item: who proposed it, whether the viewer reviews it, and the two answers. */
  proposal?: { by: string | null; at: number; canReview: boolean; onApprove: (edited: PriceBookItemInput | null) => void | Promise<unknown>; onSendBack: () => void } | null
  now: number
  /** (Dane UAT 3.10) History › Bring back — the entry's earlier values, through the item's own write; absent when the viewer may only read. */
  onBringBack?: (h: ItemChange) => void | Promise<unknown>
}) {
  const [d, setD] = useState<Draft>(() => toDraft(item))
  /* (card p1-c8) More details: open on its own press, or while the item holds any of its three (a fresh item: folded) */
  const [moreAsked, setMore] = useState<boolean | null>(null)
  const moreOpen = moreAsked ?? !!(d.sku || d.sub || d.note)
  const moreId = useId()
  /* (S44P, row 319) trades added from this dialog's "New category…" — offered at once, before the page reads the list again */
  const [added, setAdded] = useState<string[]>([])
  const [naming, setNaming] = useState(false)
  /* (S44I — M9) units added from this dialog's "New unit…" — offered at once, as the trades above */
  const [addedUnits, setAddedUnits] = useState<string[]>([])
  const [namingUnit, setNamingUnit] = useState(false)
  const [touched, setTouched] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  const [seen, setSeen] = useState(item?.id ?? null)
  const [history, setHistory] = useState<{ id: string; rows: ItemChange[] | 'failed' } | null>(null)
  const [historyTry, setHistoryTry] = useState(0)
  const [bringing, setBringing] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [allHistory, setAllHistory] = useState(false)
  /* (Dane UAT 3.10) the item as last read — a newer one (a Bring back, its Undo) moves the boxes the member left alone and reloads History */
  const [base, setBase] = useState<PriceBookItem | null>(item)
  if (open !== wasOpen || (item?.id ?? null) !== seen) { setWasOpen(open); setSeen(item?.id ?? null); setBase(item); if (open) { setD(toDraft(item)); setTouched(false); setAllHistory(false); setAdded([]); setNaming(false); setAddedUnits([]); setNamingUnit(false); setMore(null) } }
  else if (item && base && item !== base && item.id === base.id && (item.updatedAt?.getTime() ?? 0) !== (base.updatedAt?.getTime() ?? 0)) { setBase(item); setD((cur) => follow(cur, toDraft(base), toDraft(item))); setHistoryTry((n) => n + 1) }
  const itemId = open ? item?.id ?? null : null
  useEffect(() => {
    if (!itemId) return
    let live = true
    void listItemHistory(itemId).then((rows) => { if (live) setHistory({ id: itemId, rows }) }).catch(() => { if (live) setHistory({ id: itemId, rows: 'failed' }) })   // (sweep S5 #25) a failed load says so
    return () => { live = false }
  }, [itemId, historyTry])
  const loaded = history && history.id === itemId ? history.rows : null
  const historyFailed = loaded === 'failed'
  const rows = loaded === 'failed' ? null : loaded
  const set = (k: keyof Draft) => (v: string) => setD((x) => ({ ...x, [k]: v }))
  const snackbar = useSnackbar()
  const vendors = useVendorDirectory(open && !readOnly)   // (one-home N-16)
  const nameOk = d.name.trim().length > 0
  const linkOk = cleanLink(d.link) !== undefined
  /* (pending modules S12) Waste: 0–50 % (1.0's bounds); shown for a Purchase, or wherever one is already kept — never hidden with a value in it */
  const wasteN = d.waste.trim() === '' ? 0 : Number(d.waste)
  const wasteOk = Number.isFinite(wasteN) && wasteN >= 0 && wasteN <= WASTE_MAX
  const showWaste = kindOf(d.kind) === 'purchase' || (!!item && item.wastePct > 0) || wasteN > 0
  const wasteUnit = d.unit.toLowerCase() === 'pieces' ? 'pieces' : d.unit
  const pickPhoto = () => {
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/png,image/jpeg,image/webp,image/gif'
    input.onchange = async () => { const f = input.files?.[0]; if (!f) return; if (f.size > 10 * 1024 * 1024) { snackbar({ message: 'That photo is over 10 MB — pick a smaller one' }); return } const url = await readFileAsDataUrl(f, 480); setD((x) => ({ ...x, thumb: url })) }
    input.click()
  }
  /* (S44P, M8 — rows 346 · 347) Cost · Markup · Unit price stay in step as the quote's Items grid keeps them (item-row.tsx, REG-417): a cost
     keeps the markup (the price follows), a markup moves the price, a unit price moves the markup — so an item may sell at S$0, or under
     its cost (a markup below zero), never below S$0 (the markup goes no lower than minus the cost — the server's own floor, row()). */
  const costM = toMinor(d.cost), markupM = toMinor(d.markup)
  const priceOf = (cost: string, markup: string) => (cost.trim() === '' && markup.trim() === '' ? '' : fmt(Math.max(0, toMinor(cost) + toMinor(markup))))
  /* (UAT round 2026-11-01 — item 6b) the item's trade's default markup, when it has one; following it, the markup is worked from the cost */
  const tradePct = costs ? tradeMarkups[tradeKey(d.category)] : undefined
  const following = d.follows && typeof tradePct === 'number'
  const withTrade = (x: Draft, cost: string): Draft => (x.follows && typeof tradePct === 'number' && cost.trim() !== '' ? { ...x, markup: fmt(markupFromPct(toMinor(cost), tradePct)), price: priceOf(cost, fmt(markupFromPct(toMinor(cost), tradePct))) } : x)
  const onCost = (v: string) => setD((x) => withTrade({ ...x, cost: v, price: priceOf(v, x.markup) }, v))
  const onMarkup = (v: string) => { const m = signedMoney(v); setD((x) => ({ ...x, markup: m, price: priceOf(x.cost, m) })) }
  const onPrice = (v: string) => setD((x) => ({ ...x, price: v, markup: v.trim() === '' && x.cost.trim() === '' ? '' : fmt(toMinor(v) - toMinor(x.cost)) }))
  /* the grid's floor, said once the box is left: a markup below minus the cost reads as the cost's minus (a price of S$0) */
  const settleMarkup = () => setD((x) => (x.markup.trim() !== '' && toMinor(x.markup) < -toMinor(x.cost) ? { ...x, markup: fmt(-toMinor(x.cost)), price: fmt(0) } : x))
  const markupHelp = costM > 0 && d.markup.trim() !== '' ? (markupM < 0 ? `Below cost by ${money2(Math.min(-markupM, costM))}` : `${pct(Number(((markupM / costM) * 100).toFixed(2)))} of the cost`) : undefined
  /* (Cut 8 — Yash's INV-111) the tiers' checks — a start above 1 and above the tier before, a price above S$0 — said under their boxes once Save
     was pressed; an item built from parts takes its price from its parts, so it offers none (one that has some keeps them, to be removed) */
  const tierErrors = tierDraftErrors(d.tiers, MSG.required)
  const tiersOk = tierErrors.every((e) => !e.from && !e.price)
  const builtFromParts = !!parseSavedUnder(item?.linesJson)?.partLines?.length
  const unitList = [...studioUnits, ...addedUnits.filter((a) => !studioUnits.some((u) => u.toLowerCase() === a.toLowerCase()))]
  const units = !d.unit || unitList.some((u) => u.toLowerCase() === d.unit.toLowerCase()) ? unitList : [d.unit, ...unitList]   // (S44I — M9) an older unit stays offered until changed
  /* (REG-651, price book parity Q-07) The category is one of the studio's trades; an older free-text one stays offered until changed.
     (S44P, row 319) a trade added here joins the list at once. */
  const tradeList = [...trades, ...added.filter((a) => !trades.some((t) => t.toLowerCase() === a.toLowerCase()))]
  const categories = [NO_CATEGORY, ...tradeList, ...(d.category && !tradeList.some((t) => t.toLowerCase() === d.category.toLowerCase()) ? [d.category] : [])]
  /* (sweep S5 #1 · #3) The draft as the server takes it — saved on Save, or with an Approve when an Owner changed the proposal. */
  const draftInput = (): PriceBookItemInput | null => {
    setTouched(true); if (!nameOk || !linkOk || !wasteOk || !tiersOk) return null
    const kept = keptText(d.html, isBlankHtml(d.html))
    return { ...(personal && !item ? { personal: true } : {}), name: d.name.trim(), description: kept.text.trim() || null, descriptionHtml: kept.html, kind: kindOf(d.kind), unit: d.unit, costMinor: toMinor(d.cost), markupMinor: costs ? Math.max(-Math.max(0, toMinor(d.cost)), toMinor(d.markup)) : toMinor(d.markup), category: d.category.trim() || null, vendor: spellVendor(vendors.list ?? [], d.vendor), link: cleanLink(d.link) ?? null, thumb: d.thumb, wastePct: cleanWaste(wasteN), ...(costs ? { markupFollowsTrade: following } : {}), sku: d.sku.trim() || null, subCategory: d.sub.trim() || null, internalNote: d.note.trim() || null, tiers: tiersFromDrafts(d.tiers) }   // (item 6b) · (card p1-c8) · (Cut 8) the tiers
  }
  const dirty = !!item && JSON.stringify(d) !== JSON.stringify(toDraft(item))
  const save = async () => { const v = draftInput(); if (!v || busy) return; setBusy(true); try { await onSave(v) } finally { setBusy(false) } }
  const approveNow = async () => { const v = dirty ? draftInput() : null; if ((dirty && !v) || busy || !proposal) return; setBusy(true); try { await proposal.onApprove(v) } finally { setBusy(false) } }
  const bringBack = async (h: ItemChange) => { if (!onBringBack || bringing) return; setBringing(h.id); try { await onBringBack(h) } finally { setBringing(null) } }
  /* (UAT round 2026-11-01, row 551) a personal item says whose it is — at its making and at every edit */
  const mine = personal && !item, isOwn = item?.status === 'personal'
  const title = readOnly ? 'Item details' : item ? (isOwn ? 'Edit personal item' : 'Edit item') : mine ? 'New personal item' : proposing ? 'Propose an item' : 'New item'
  const subtitle = readOnly ? undefined : isOwn ? `${PERSONAL_LINE}. Quotes that already use it keep their prices.` : item ? 'Quotes that already use this item keep their prices.'
    : mine ? `${PERSONAL_LINE}.` : proposing ? 'It’s on your quotes at once; an Owner or an Admin approves it before the rest of the studio uses it.' : 'What a quote line starts with when this item is picked.'
  return (
    /* (Dane UAT 3.10) An item's History sits beside its form, in its own column — the dialog takes the house l (800); a phone keeps it below */
    <Dialog open={open} onClose={onClose} title={title} size="modal" width={item ? 800 : 600} subtitle={subtitle}
            footer={readOnly ? <Button variant="secondary" appearance="outlined" onPress={onClose}>Close</Button>
              : <><Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button><Button isDisabled={busy || (!nameOk && touched)} onPress={() => { void save() }}>{busy ? 'Saving…' : item ? 'Save' : mine ? 'Save for me' : proposing ? 'Propose' : 'Add to Price book'}</Button></>}>
      <div className={item ? styles.withHistory : styles.fields} data-testid="item-dialog">
      <div className={styles.fields}>
        {proposal ? <ProposalBar by={proposal.by} at={proposal.at} now={now} canReview={proposal.canReview} onApprove={() => { void approveNow() }} onSendBack={proposal.onSendBack} /> : null}
        {readOnly ? <ReadOnlyNote text={`${readOnly}. You can use it on your quotes.`} /> : null}
        <ReadOnlyScope readOnly={!!readOnly}>
          <TextField label="Item name" required value={d.name} onChange={set('name')} maxLength={200} autoFocus={!readOnly && !item} error={touched && !nameOk ? MSG.required : undefined} />   {/* (sweep S5 #18 · #24) the caret goes in on a new item only (REG-226) */}
          {/* (sweep S5 #20) read-only, the description keeps its shape — the saved HTML, cleaned on save (cleanHtml) */}
          {readOnly ? <div className={styles.richBox}><span className={styles.eyebrow}>Description</span>{isBlankHtml(d.html) ? <span className={styles.muted}>No description</span> : <div className={styles.richRead} dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(d.html) }} />}</div>
            : <div className={styles.richBox}><span className={styles.eyebrow}>Description</span><RichEditor value={d.html} onChange={set('html')} placeholder="What the line says under its name — bullets and bold print as you see them" label="Description" framed minHeight={96}
                                                                                                                                  right={<WritingHelp label="Description" subject={d.name.trim() || undefined} kind="description" trigger="icon" nested testId="book-writing" sources={{}} read={() => ({ html: d.html })} apply={set('html')} />} /></div>}
          <div className={styles.pair}>
            <TextField label="Type" mode="select" options={ITEM_KINDS.map((k) => ITEM_KIND_LABEL[k])} value={d.kind} onChange={set('kind')} />   {/* (the calm UI build 2026-10-27, W-536) the quote's Items table calls it Type */}
            <TextField label="Unit" mode="select" options={units} value={d.unit} onChange={set('unit')} searchable={units.length > 8} helper={`The studio’s units — Settings › ${moduleLabel('quotes')}`}   /* (the restore 2026-10-31, R-237) */
                       action={{ label: 'New unit…', onSelect: () => setNamingUnit(true), disabled: !canAddUnit, help: canAddUnit ? undefined : UNITS_RULE, testId: 'new-unit-row' }} />   {/* (S44I — M9) */}
          </div>
          {costs ? (
            /* (S44P, M8) the quote grid's three, in its order — a markup may carry a minus; a unit price of S$0 is a price */
            <div className={styles.trio} data-testid="item-prices">
              <TextField label="Cost (S$)" numeric="money" value={d.cost} onChange={onCost} onBlur={settleMarkup} />
              <TextField label="Markup (S$)" inputMode="decimal" value={d.markup} onChange={onMarkup} onBlur={settleMarkup} helper={markupHelp} />
              <TextField label="Unit price (S$)" numeric="money" value={d.price} onChange={onPrice} helper="What a quote line starts at" />   {/* (the restore 2026-10-31, R-237) */}
            </div>
          ) : null}
          {/* (UAT round 2026-11-01 — item 6b, the proposal: "an item can follow the trade or keep its own markup") */}
          {costs && typeof tradePct === 'number' ? (
            <label className={styles.followRow} data-testid="book-follows-trade">
              <Switch size="sm" isSelected={d.follows} onChange={(on: boolean) => setD((x) => (on ? withTrade({ ...x, follows: true }, x.cost) : { ...x, follows: false }))} aria-label={`Follow the ${d.category} markup`} />
              <span>{`Follow the ${d.category} markup · ${markupPctText(tradePct)}`}<span className={styles.followHelp}>{following ? 'On a quote it starts at the trade’s markup — a section or the line can still change it' : 'On a quote it keeps its own markup'}</span></span>
            </label>
          ) : null}
          {costs ? null : (
            <div className={styles.pair}>
              <TextField label="Unit price (S$)" numeric="money" value={d.markup} onChange={set('markup')} helper="What a quote line starts at" />
            </div>
          )}
          {/* (Cut 8 — Yash's INV-111, the c2 answer A) from a quantity up, a lower unit price — a quote line takes it when its quantity reaches it */}
          {builtFromParts && !d.tiers.length ? null : (
            <TiersField rows={d.tiers} onChange={(next) => setD((x) => ({ ...x, tiers: typeof next === 'function' ? next(x.tiers) : next }))} errors={touched ? tierErrors : []} costs={costs} unit={d.unit} readOnly={!!readOnly}
                        basePriceMinor={(costs ? d.price : d.markup).trim() === '' ? null : toMinor(costs ? d.price : d.markup)} />
          )}
        </ReadOnlyScope>
        {/* (the pending pass 2026-11-03, B-Q2) an item saved with its parts says so under its price, read-only — outside the read-only scope so
            its fold opens in a read-only dialog too */}
        {item ? <BuiltFromParts linesJson={item.linesJson} costs={costs} /> : null}
        <ReadOnlyScope readOnly={!!readOnly}>
          <div className={styles.pair}>
            <TextField label="Trade" mode="select" options={categories} value={d.category || NO_CATEGORY} onChange={(v) => set('category')(v === NO_CATEGORY ? '' : v)} helper={`The studio’s trades — Settings › ${moduleLabel('quotes')}`}
                       action={{ label: 'New trade…', onSelect: () => setNaming(true), disabled: !canAddTrade, help: canAddTrade ? undefined : TRADES_RULE, testId: 'new-category-row' }} />   {/* (S44P, row 319) */}
            {/* (one-home N-16) from Company › Finance › Vendors — the house text field with the directory under it */}
            <VendorNameField label="Vendor" value={d.vendor} onChange={set('vendor')} directory={vendors.list} onAdd={vendors.add} maxLength={80} helper="Who supplies it — the same product from two vendors is two items" testId="item-vendor" />
          </div>
          {showWaste ? (
            <div className={styles.pair}>
              <TextField label="Waste (%)" numeric="decimal" value={d.waste} onChange={set('waste')}
                         error={touched && !wasteOk ? `Up to ${WASTE_MAX}%` : undefined}
                         helper={wasteOk && wasteN > 0 ? `A PO from the quote orders ${orderedQty(100, wasteN)} ${wasteUnit} for every 100 quoted; the quote keeps its own` : 'Ordered on top of the quote’s quantity, for cuts and breakage'} />
            </div>
          ) : null}
          <TextField label="Website link" value={d.link} onChange={set('link')} maxLength={500} helper="A product or spec page — the line keeps it; it never prints" error={touched && !linkOk ? MSG.url : undefined} />
          {/* (the pending calls build 2026-11-03 — card p1-c8, PLG's SKU, sub-category and internal notes; as drawn) under Website link, a fold: the
              studio's own records on the item, open while any of them holds something */}
          <div className={styles.how} data-open={moreOpen || undefined} data-testid="item-more">
            <Button appearance="text" variant="secondary" iconEnd={<span className={styles.howChev} aria-hidden><Icon name="expand_more" size={20} /></span>}
                    aria-expanded={moreOpen} aria-controls={moreId} onPress={() => setMore(!moreOpen)} data-testid="item-more-toggle">More details</Button>
          </div>
          {moreOpen ? (
            <div id={moreId} className={styles.fields} data-testid="item-more-fields">
              <div className={styles.pair}>
                <TextField label="SKU" value={d.sku} onChange={set('sku')} maxLength={40} helper="Your own code — searchable, never printed" />
                {/* (sub-categories 2026-11-04 — 1.0's box with its category's names) its trade's names under it as you type; a new one joins the
                    trade's list — on the save for the studio's item, at its approval for a proposal, never for a personal item */}
                <SubCategoryField value={d.sub} onChange={set('sub')} trade={d.category.trim()} {...(subNames?.(d.category.trim()) ?? { options: [], list: [] })}
                                  joins={item ? (item.status === 'personal' ? null : item.status === 'proposed' ? 'approval' : 'save') : personal ? null : proposing ? 'approval' : 'save'}
                                  helper="A line from this item lands under it in its trade’s section" testId="item-sub-category" />
              </div>
              <TextField label="Internal note" value={d.note} onChange={set('note')} maxLength={500} helper="For the studio only — never on a quote or the client’s page" />
            </div>
          ) : null}
          <div className={styles.photoRow} data-testid="item-photo">
            <button type="button" className={styles.photoWell} onClick={pickPhoto} disabled={!!readOnly} aria-label={d.thumb ? 'Replace the photo' : 'Add a photo'}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {d.thumb ? <img src={d.thumb} alt="" /> : <span className={styles.wellEmpty}><Icon name="add_photo_alternate" size={20} weight={300} /> Photo</span>}
            </button>
            <span className={styles.photoHelp}>{d.thumb ? 'Shows on the card and in the Add Item box, and goes onto every line picked from it.' : 'A photo shows on the card and in the Add Item box, and goes onto every line picked from it.'}</span>
            {d.thumb && !readOnly ? <Button appearance="text" variant="secondary" onPress={() => setD((x) => ({ ...x, thumb: null }))}>Remove photo</Button> : null}
          </div>
        </ReadOnlyScope>
        {/* (the calm UI build 2026-10-27, the UI audit's 4-40 · T-05) — (the restore 2026-10-31, R-237) only what the fields' own helpers don't say */}
        <HowItWorks points={howItems()} />
      </div>
        {item ? (
          <section className={styles.history} aria-label="History" data-testid="item-history">
            <span className={styles.eyebrow}>History</span>
            {historyFailed ? <span className={styles.muted} role="status">Couldn’t load the history — <button type="button" className={styles.retry} onClick={() => setHistoryTry((n) => n + 1)}>try again</button></span>
              : rows === null ? <span className={styles.muted}>Loading…</span> : rows.length === 0 ? <span className={styles.muted}>No changes kept yet.</span> : (
              <ul className={styles.historyList}>
                {(allHistory ? rows : rows.slice(0, HISTORY_SHOWN)).map((h) => (
                  <li key={h.id} className={styles.historyRow} data-testid="history-row">
                    <span className={styles.historyHead}><b>{CHANGE_WORD[h.kind]}</b>{h.by ? ` by ${h.by}` : ''} · {ago(h.at, now)}</span>
                    {Object.entries(h.changes).map(([f, c]) => <span key={f} className={styles.historyLine}>{changeLine(f, c)}</span>)}
                    {h.note ? <span className={styles.historyNote}>“{h.note}”</span> : null}
                    {/* (Dane UAT 3.10) the values this entry changed, as they were before it — offered while they differ from the item's now */}
                    {onBringBack && Object.keys(h.changes).length > 0 && differs(item, h) ? <Button appearance="text" className={styles.bringBack} isDisabled={!!bringing} onPress={() => { void bringBack(h) }} data-testid="history-bring-back">Bring back</Button> : null}
                  </li>
                ))}
              </ul>
            )}
            {rows && rows.length > HISTORY_SHOWN ? <Button appearance="text" className={styles.historyMore} onPress={() => setAllHistory((v) => !v)}>{allHistory ? 'Show fewer' : `Show all ${rows.length}`}</Button> : null}
          </section>
        ) : null}
      </div>
      {/* (S44P, row 319) the new trade lands on this item's Category */}
      <NewUnitDialog open={namingUnit} units={unitList} onClose={() => setNamingUnit(false)}
                     onAdded={(name) => { setAddedUnits((xs) => [...xs, name]); setD((x) => ({ ...x, unit: name })); setNamingUnit(false) }} />
      <NewCategoryDialog open={naming} trades={tradeList} onClose={() => setNaming(false)}
                         onAdded={(name) => { setAdded((xs) => [...xs, name]); setD((x) => ({ ...x, category: name })); setNaming(false) }} />
    </Dialog>
  )
}
