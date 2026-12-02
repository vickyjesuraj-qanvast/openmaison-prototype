'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, Checkbox, Tag } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { Sheet } from '@/components/om/sheet'
import { SurfaceFoot, SurfaceHead } from '@/components/om/dialog'
import { TextField } from '@/components/om/text-field'
import { filterNumeric } from '@/lib/quotes/arith'
import type { QuoteItem } from '@/lib/db/schema'
import { cleanLink, htmlToPlain, ITEM_KIND_LABEL, ITEM_KINDS, isItemKind, printAsWord, type ItemKind } from '@/lib/quotes/items-model'
import { belowCost, depthOf, descendantIds, groupTotals, lineCostMinor, lineOf, lineTotalMinor, money2, partsOf, sectionWordOf, subLinesOf, unitPriceMinor } from '@/lib/quotes/math'
import type { ItemPatch } from '@/app/quotes/items-actions'
import type { FootAdd, RowHandlers, RowLabels } from './item-row'
import { kitHtml } from '@/lib/templates/kit-html'
import { sanitizeRichHtml } from '@/lib/rich-html'
import type { ColorKey } from '@/lib/templates/model'
import { DescriptionDialog } from './description-dialog'
import { BucketMenu, BucketNoteMark } from './trade-bucket'   // (RBI1 — Yash's bucket kebab)
import { RowMenu } from './table-menus'
import type { LineChange, LineChanges } from './line-change'
import { RevisionTags } from './revision-marks'
import { TierCardMark, useTierHelp } from './tier-context'   // (Cut 8 — Yash's INV-111, REG-5300…)   // (UAT round 2026-11-01, wave A — item 5) every revision's tags, in the quote's names
import styles from './item-cards.module.css'
import { useVariation } from './variation-context'
import { useBlankQty } from './blank-qty-context'   // (UAT round 2026-11-01, row 494)
import { SheetAreasRow } from '../areas/sheet-qty'   // (UAT round 2026-11-01, wave B — item 2)
import { useItemsCost } from './cost-context'   // (UAT round 2026-11-01 — item 6)
import { sectionGraded, useItemsGrades, type ItemsGrades } from './grades-context'   // (UAT round 2026-11-01, wave C — item 1)
import { gradeName, hasSecond } from '@/lib/quotes/grades'
import { lockRuleOf, useQuoteLock } from './lock-context'   // (the pending calls build 2026-11-03 — card c06)
import { holdsPicture } from '@/lib/quotes/section-picture'   // (UHD-154)
import { SectionNoteMark, useNoteMarkId, useSectionNoteDialog } from './section-note'   // (SN — Yash's INV-115)
import { hasOwnNote } from '@/lib/quotes/section-note'
import { discountsAmount, unitPriceE4 } from '@/lib/quotes/math'
import { backTo, defaultCaption, markupDraft, SectionMarkupDialog, typedMarkupPatch } from './markup-cell'
import { LINE_MARKUP_RULE, MARKUP_HINT, MARKUP_HOLDS, markupDefaultOf, markupOffDefault, markupPctText, tradeDefaultOf } from '@/lib/quotes/markup'
import { costGstLabel, costGstOf, COST_GST_MODES, lineInternal, profitBlank, profitPctText } from '@/lib/quotes/internal-figures'
import { figureBlock } from '@/lib/quotes/typed-figures'   // (Cut 9 2026-11-07)
import { sourceWord } from '@/lib/quotes/line-source'   // (RBI2 — Yash's INV-119)

export type CardRow = { kind: 'row'; item: QuoteItem; number: string } | { kind: 'bucket'; key: string; name: string; number: string; lines: QuoteItem[] }
  /* (S44I, B3) an open section's adds after its last card · (S44T — C1) the caption over the sections priced after the contract */
  | { kind: 'foot'; section: QuoteItem; empty: boolean; top: boolean; /** (item 3) a built-up line's parts' foot — the card draws its own "+ Add a part" */ parts?: boolean } | { kind: 'divider'; count: number }
type CardLabels = RowLabels
/** The line an add press just made (or the row ⋮ › Edit…): its sheet (a phone) or the pane (a tablet) opens on it, once per `n`. */
export type OpenLine = { id: string; n: number; focusName?: boolean }

/**
 * (REG-597 · Quotes on the move — P-03 · P-07, his "please go ahead" 2026-10-22) The Items section's lines as cards on a phone (≤767) and on a
 * tablet held upright (768–1024, items-layout.ts): one card per line — the name at 16 that wraps and never clips, "44 sqft × S$102 ·
 * Purchase" under it, the total bold at the right; a section is a tinted card that folds on a tap and holds (sticky) while its lines scroll,
 * depth drawn as a bar on the card's left edge, never a margin (C-12); "+ Add to {section}" after an open section's last line adds a line
 * there in one press. A tap on a line opens its fields — a bottom sheet on the phone, the 400 pane beside the list on the tablet
 * (`onOpenLine`); the ⋮ is the house 36 kebab with the phone's five-row menu (table-menus.tsx `compact`). Nothing the grid can do is lost:
 * it is one tap further, under More… or in the sheet's own More.
 */
export function ItemCards({ rows, items, selected, groups, labels, brandColors, h, collapsedBuckets, onToggleBucket, showCost = true, showMarkup = true, commentCounts = {}, changes, openLine = null, openId = null, onOpenLine, showSource = false, noPrice }: {
  /** (RBI2 — Yash's INV-119) the Source column is on: each card's figures line says where it came from */
  showSource?: boolean
  /** (RBI2 — Yash's INV-120) the lines without a price (the send checks' rule): each card says "Add a price" */
  noPrice?: ReadonlySet<string>
  commentCounts?: Record<string, number>
  /** (UX audit Q10) On a revision: the lines new or changed since the kept version. */
  changes?: LineChanges
  rows: CardRow[]
  items: QuoteItem[]
  selected: Set<string>
  groups: QuoteItem[]
  labels: CardLabels
  brandColors: Record<string, string>
  h: Omit<RowHandlers, 'onDragPointerDown'>
  collapsedBuckets: Set<string>
  onToggleBucket: (key: string) => void
  /** (REG-623) The Cost column is on — a line under its cost says so; off (a screen shown to the client) it never does. */
  showCost?: boolean
  /** (Dane UAT 12.08, x-phonetabs) The Markup column is on — the line's sheet shows Cost and Markup only as the table's columns do. */
  showMarkup?: boolean
  /** The line to open now (an add press, Edit…): the phone's card opens its sheet; with `onOpenLine` the host opens its pane instead. */
  openLine?: OpenLine | null
  /** (P-07) The line the tablet's pane holds — its card wears the open ring. */
  openId?: string | null
  /** (P-07) A tablet: a tap on a line hands it to the pane beside the list instead of a sheet. */
  onOpenLine?: (item: QuoteItem) => void
}) {
  const locked = !!useQuoteLock()   // (the pending calls build 2026-11-03 — card c06) no section adds
  return (
    <div className={styles.list} role="list" aria-label="Quote items" data-testid="item-cards">
      {/* (UAT round 2026-11-01 — items 3 · 4, REG-3914 · 3922; the proposal's phone drawings) a line's parts and sub-lines read inside its card — never
          cards of their own — and the parts' foot is the card's own "+ Add a part" */}
      {rows.filter((d) => !(d.kind === 'row' && lineOf(items, d.item)) && !(d.kind === 'foot' && d.parts)).map((d) => d.kind === 'foot' ? (
        locked ? null : <SectionAdd key={`f-${d.section.id}`} section={d.section} empty={d.empty} top={d.top} depth={depthOf(items, d.section.id) + 1} onFoot={h.onFoot} />   /* (card c06, the phone's drawing) no "+ Add to {section}" on a confirmed or signed quote */
      ) : d.kind === 'divider' ? (
        <div key="priced-after" className={styles.divider} role="listitem" data-testid="priced-after-divider"><span className={styles.dividerName}>Priced after the contract</span><span className={styles.dividerHelp}>{d.count === 1 ? 'An estimate' : `${d.count} estimates`} — out of the total and the payment split</span></div>
      ) : d.kind === 'bucket' ? (
        <div key={`b-${d.key}`} className={styles.bucket} role="listitem" data-bucket={d.key}>
          <button type="button" className={styles.bucketBtn} aria-expanded={!collapsedBuckets.has(d.key)} onClick={() => onToggleBucket(d.key)}>
            <span className={styles.bucketName}>{d.number ? `${d.number}  ` : ''}{d.name}</span>
            <BucketNoteMark trade={d.key} inButton />   {/* (RBI1, REG-5149) the trade band's note, said — its tap is the bubble's, never the fold's */}
            <span className={styles.bucketMeta}>{d.lines.length} {d.lines.length === 1 ? 'item' : 'items'} · {money2(d.lines.reduce((s, l) => s + lineTotalMinor(l), 0))}</span>
            <Icon name={collapsedBuckets.has(d.key) ? 'keyboard_arrow_down' : 'keyboard_arrow_up'} size={20} />
          </button>
          <BucketMenu trade={d.key} look="card" />   {/* (RBI1 — Yash's bucket kebab, REG-5140) View by: Trade's ⋮ — always there under a finger */}
        </div>
      ) : (
        <ItemCard key={d.item.id} item={d.item} number={d.number} all={items} selected={selected.has(d.item.id)} groups={groups} labels={labels} brandColors={brandColors} h={h} selectedCount={selected.size} showCost={showCost} showMarkup={showMarkup} comments={commentCounts[d.item.id] ?? 0} change={changes?.get(d.item.id) ?? null}
                  openLine={openLine && openLine.id === d.item.id ? openLine : null} open={openId === d.item.id} onOpenLine={onOpenLine} openUnder={openLine} openId={openId} showSource={showSource} noPrice={!!noPrice?.has(d.item.id)} />
      ))}
    </div>
  )
}

/** (S44I, B3 · P-03) After an open section's last card: one press adds a line at the section's end (its sheet opens to name it); a sub-section,
    the Price book and pasted lines are the section's ⋮ › More… › Add Item (nothing lost, one tap further). The empty section says so first. */
function SectionAdd({ section, empty, top, depth, onFoot }: { section: QuoteItem; empty: boolean; top: boolean; depth: number; onFoot: (s: QuoteItem, what: FootAdd) => void }) {
  const name = section.name.trim() || (top ? 'New section' : 'New sub-section')
  return (
    <div className={styles.sectionAdd} role="listitem" data-section-foot={section.id} data-depth={depth}>
      {empty ? <span className={styles.sectionAddEmpty}>Nothing in {name} yet</span> : null}
      <button type="button" className={styles.sectionAddBtn} onClick={() => onFoot(section, 'item')} data-testid="section-add" aria-label={`Add item to the end of ${name}`}><Icon name="add" size={20} />{`Add to ${name}`}</button>
    </div>
  )
}

/* (sweep S1) The boxes take dollars and cents and decimals (money · decimal, REG-651) and read them whole — "1,500" is 1500,
   never the "1" `parseFloat` stops at, and "1.5" is one and a half (the whole-dollar `amount` filter dropped the point). */
const toMinor = (s: string) => { const n = Number(s.replace(/,/g, '')); return Number.isFinite(n) ? Math.round(n * 100) : 0 }
const toNum = (s: string, max?: number) => { const n = Number(s.replace(/,/g, '')); const v = Number.isFinite(n) && n >= 0 ? n : 0; return max === undefined ? v : Math.min(max, v) }
/** (Projects round 5) A variation order's quantity: a minus omits the line from the contract. */
/** "44 sqft" — the quantity and its unit as a card reads them; (UAT round 2026-11-01, row 494) a studio that starts lines blank reads a 0 as
    nothing — its unit alone. */
const qtyWords = (i: { qty: number; unit: string | null }, blank: boolean) => [i.qty || !blank ? String(i.qty) : null, i.unit].filter(Boolean).join(' ')
/** (Cut 9) A figure that may be below nothing, junk filtered as typed (REG-150), as the desk's money box does. */
const signedMoneyTyped = (v: string) => (/^\s*[-−–]/.test(v) ? `-${filterNumeric(v, ',')}` : filterNumeric(v, ','))
const toSignedMinor = (s: string) => { const n = Number(s.replace(/[−–]/g, '-').replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? Math.round(n * 100) : 0 }
const toSigned = (s: string) => { const n = Number(s.replace(/[−–]/g, '-').replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? Math.max(-1_000_000, Math.min(1_000_000, n)) : 0 }

function ItemCard({ item, number, all, selected, groups, labels, brandColors, h, selectedCount, showCost, showMarkup, comments, change, openLine, open: held, onOpenLine, openUnder = null, openId = null, showSource = false, noPrice = false }: {
  /** (RBI2 — Yash's INV-119 · INV-120) the Source column's word on the figures line; a line still to price */
  showSource?: boolean; noPrice?: boolean
  item: QuoteItem; number: string; all: QuoteItem[]; selected: boolean; groups: QuoteItem[]; labels: CardLabels
  brandColors: Record<string, string>; h: Omit<RowHandlers, 'onDragPointerDown'>; selectedCount: number; showCost: boolean; showMarkup: boolean; comments: number; change: LineChange | null
  openLine: OpenLine | null; open: boolean; onOpenLine?: (item: QuoteItem) => void
  /** (items 3 · 4) the line to open now, when it is one of this card's parts or sub-lines; the tablet pane's line */
  openUnder?: OpenLine | null; openId?: string | null
}) {
  const blankQty = useBlankQty()   // (UAT round 2026-11-01, row 494)
  const locked = !!useQuoteLock()   // (the pending calls build 2026-11-03 — card c06)
  const [menu, setMenu] = useState(false)
  const [sheet, setSheet] = useState<{ open: boolean; focusName: boolean }>({ open: false, focusName: false })
  const [words, setWords] = useState(false)   // (S44I — C2 · §12.6) ⋮ › Words on this line… / Section note…
  /* the line an add press just made opens its sheet, once per press (render-phase adjust); a tablet's host opens its pane instead */
  const [seen, setSeen] = useState<number | null>(null)
  if (openLine && openLine.n !== seen) { setSeen(openLine.n); if (!onOpenLine) setSheet({ open: true, focusName: !!openLine.focusName }) }
  const kebabRef = useRef<HTMLSpanElement>(null)
  const isGroup = item.kind === 'group'
  const depth = item.parentId ? depthOf(all, item.id) : 0
  const sums = isGroup ? groupTotals(all, item.id) : null
  const childCount = isGroup ? [...descendantIds(all, [item.id])].filter((id) => id !== item.id && all.find((x) => x.id === id)?.kind === 'item').length : 0
  const kind: ItemKind | null = isItemKind(item.icon) ? item.icon : null
  const word = printAsWord(item)   // (S44I — M17) a section's word too
  const fromSection = isGroup ? null : sectionWordOf(all, item)
  const total = isGroup ? sums!.totalMinor : lineTotalMinor(item)
  const gradeWords = gradeCardWords(useItemsGrades(), item, all, total)   // (wave C — item 1)
  const nameRich = !isGroup && item.nameHtml ? kitHtml(sanitizeRichHtml(item.nameHtml), { colors: brandColors as Record<ColorKey, string> }) : ''   // (S44I — call C2)
  const patch = (p: ItemPatch) => h.onPatch(item.id, p)
  const noteDialog = useSectionNoteDialog(item, patch)   // (SN — Yash's INV-115)
  const markId = useNoteMarkId()
  const marked = isGroup && hasOwnNote(item)
  const name = item.name || (isGroup ? (depth ? 'New sub-section' : 'New section') : 'Type item name')
  const openFields = (focusName = false) => { if (onOpenLine) onOpenLine(item); else setSheet({ open: true, focusName }) }
  /* "44 sqft × S$102 · Purchase" — the kind on the line (C-13 · P-03); an optional line leads with its word (the mock's dim line) */
  /* (items 3 · 4) what hangs under the line: its parts (a build-up — its price is their sum) and its sub-lines */
  const parts = isGroup ? [] : partsOf(all, item.id)
  const subs = isGroup ? [] : subLinesOf(all, item.id)
  const fromWord = showSource ? sourceWord(item) || null : null   // (RBI2 — Yash's INV-119) only while the Source column is on
  const figure = isGroup ? [`${childCount} ${childCount === 1 ? 'item' : 'items'}`, fromWord].filter(Boolean).join(' · ')
    : [item.optionalMinor ? `Optional ${money2(item.optionalMinor)}` : item.optional ? 'Optional' : null, qtyWords(item, blankQty) ? `${qtyWords(item, blankQty)} × ${money2(unitPriceMinor(item))}` : money2(unitPriceMinor(item)), kind ? ITEM_KIND_LABEL[kind] : null, discountsAmount(item) ? (item.discountMinor > 0 ? `−${money2(item.discountMinor)}` : null) : item.discountPct ? `−${item.discountPct}%` : null, parts.length ? (parts.length === 1 ? '1 part' : `${parts.length} parts`) : null, fromWord].filter(Boolean).join(' · ')   /* (UAT round 2026-11-01, row 494) a blank quantity says nothing · (item 3) "8 ft run × S$350.00 · 3 parts" */
  return (
    <div className={styles.card} role="listitem" data-testid="item-card" data-item-id={item.id} data-change={!isGroup && change ? change.kind : undefined} data-group={isGroup || undefined} data-depth={depth || undefined} data-selected={selected || undefined}
         data-open={held || undefined} data-optional={(!isGroup && item.optional) || undefined} data-status={item.status !== 'Pending' ? item.status : undefined}>
      <span className={styles.check}><Checkbox isSelected={selected} onChange={(on: boolean) => h.onSelect(item.id, on)} aria-label={`Select ${item.name || 'item'}`} /></span>
      {/* a section folds on the tap (C-04); a line opens its fields */}
      <button type="button" className={styles.open} aria-expanded={isGroup ? !item.collapsed : undefined}
              aria-label={isGroup ? `${item.collapsed ? 'Expand' : 'Collapse'} ${name}` : `Edit ${name}`} aria-describedby={marked ? markId : undefined}
              onClick={() => { if (isGroup) patch({ collapsed: !item.collapsed }); else openFields() }}>
        {item.thumb && (!isGroup || holdsPicture(item)) ? (   /* (Urban Home's sheet 2026-11-21 — UHD-154) a section's picture at its card's head, as a line's photo */
          <span className={styles.thumb} data-testid={isGroup ? 'card-section-picture' : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.thumb} alt="" />
          </span>
        ) : null}
        <span className={styles.text}>
          <span className={styles.nameRow} data-marked={marked || undefined}>
            {number ? <span className={styles.num}>{number}</span> : null}
            {nameRich ? <span className={styles.name} data-rich="" dangerouslySetInnerHTML={{ __html: nameRich }} /> : <span className={styles.name} data-empty={item.name ? undefined : ''}>{name}</span>}
            {marked ? <SectionNoteMark item={item} inButton describedBy={markId} /> : null}   {/* (SN — Yash's INV-115, REG-5084) its tap says whether it prints */}
          </span>
          <span className={styles.figures} data-below={(!isGroup && showCost && belowCost(item)) || undefined}>   {/* (Dane UAT 6.15) under its cost: the price and the total in the error red, as the grid's */}
            <span className={styles.sub}>{figure}</span>
            <span className={styles.total} data-grades={gradeWords && !fromSection && !(word && item.printAs !== 'behalf') ? '' : undefined} data-testid={gradeWords ? 'card-grades' : undefined}>{fromSection ? printAsWord(fromSection) : word && item.printAs !== 'behalf' ? word : gradeWords ?? money2(total)}</span>
          </span>
          <span className={styles.tags}>
            {!isGroup && noPrice ? <span className={styles.addPrice} data-testid="card-add-price">Add a price</span> : null}   {/* (RBI2 — Yash's INV-120, REG-5194) the send checks' rule, while working */}
            {isGroup && item.pricedAfter ? <span data-testid="priced-after" aria-label="Priced after the contract — out of the quote’s total and its payment split; printed after the items as an estimate"><Tag appearance="outlined" color="yellow">Priced after</Tag></span> : null}   {/* (S44T — call C1) · (S44Z) said to a screen reader as the card's other tags are */}
            {!isGroup && change ? <RevisionTags change={change} unit={item.unit} /> : null}   {/* (UX audit Q10) · (item 5) R1 · R2, each with what it was */}
            {!isGroup && comments > 0 ? <span data-testid="line-comment-count"><Tag appearance="outlined">{comments} {comments === 1 ? 'comment' : 'comments'}</Tag></span> : null}   {/* (REG-627) the kebab's Comment opens them */}
            {!isGroup && item.optional && item.clientChoice ? <span data-testid="client-choice"><Tag appearance="outlined" color={item.clientChoice === 'want' ? 'green' : undefined}>{item.clientChoice === 'want' ? 'Client wants it' : 'Client said no'}</Tag></span> : null}   {/* (REG-626) */}
            {word ? <Tag appearance="outlined">{word}</Tag> : null}
            {!isGroup && item.printAs === 'package' ? <span data-testid="package-tag"><Tag appearance="outlined">Package</Tag></span> : null}   {/* (UAT row 521, wave A) a package prints its amount, so no word says it */}
            {isGroup ? null : <TierCardMark item={item} />}   {/* (Cut 8 — Yash's INV-111) Tier price · Own price; their words in the line sheet's Unit price */}
            {!isGroup && showCost && belowCost(item) ? <span data-testid="below-cost" aria-label={`Below cost — sells for ${money2(lineTotalMinor(item))}, costs ${money2(lineCostMinor(item))}`}><Tag appearance="outlined" color="red">Below cost</Tag></span> : null}   {/* (REG-623) */}
          </span>
        </span>
        {isGroup ? <span className={styles.chev} aria-hidden><Icon name={item.collapsed ? 'keyboard_arrow_down' : 'keyboard_arrow_up'} size={20} /></span> : null}
      </button>
      <span ref={kebabRef} className={styles.kebab}>
        {/* (C-03 · C-04) the house 36 kebab — its 44 box is the IconButton's own, centred (REG-344); no module override moves it */}
        <Tooltip label="More options" disabled={menu}><IconButton icon="more_vert" label={`More options for ${item.name || 'item'}`} variant="bare" iconSize={24} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)} /></Tooltip>
      </span>
      {parts.length ? (
        <ul className={styles.subLines} data-parts="" data-testid="card-parts" aria-label={`Parts of ${item.name || 'the line'}`}>
          {parts.map((p) => <UnderRow key={p.id} item={p} all={all} labels={labels} brandColors={brandColors} h={h} showCost={showCost} showMarkup={showMarkup} openLine={openUnder && openUnder.id === p.id ? openUnder : null} held={openId === p.id} onOpenLine={onOpenLine} />)}
          {locked ? null : <li><button type="button" className={styles.subAdd} onClick={() => h.onFoot(item, 'part')} data-testid="card-add-part"><Icon name="add" size={20} />Add a part</button></li>}
        </ul>
      ) : null}
      {subs.length ? (
        <ul className={styles.subLines} data-testid="card-sub-lines" aria-label={`Lines under ${item.name || 'the line'}`}>
          {subs.map((x) => <UnderRow key={x.id} item={x} all={all} labels={labels} brandColors={brandColors} h={h} showCost={showCost} showMarkup={showMarkup} openLine={openUnder && openUnder.id === x.id ? openUnder : null} held={openId === x.id} onOpenLine={onOpenLine} />)}
          {locked ? null : <li><button type="button" className={styles.subAdd} onClick={() => h.onMenu(item, 'addSubLine')} data-testid="card-add-sub-line"><Icon name="add" size={20} />Add a line under</button></li>}
        </ul>
      ) : null}
      <RowMenu open={menu} anchor={kebabRef} item={item} groups={groups} all={all} selectedCount={selected ? selectedCount : 1} brandColors={brandColors} compact
               onClose={() => setMenu(false)} onAction={(a) => { if (a === 'description') setWords(true); else if (a === 'image') h.onUploadImage(item); else if (a === 'edit') openFields(); else h.onMenu(item, a) }} onChooseGroup={(g) => h.onChooseGroup(item, g)}
               onPrintAs={(v) => h.onPrintAs(item, v)} onHighlight={(v) => h.onHighlight(item, v)} onAddSeveral={(n, where) => h.onAddSeveral(item, n, where)} />
      {onOpenLine ? null : (
        <LineSheet open={sheet.open} focusName={sheet.focusName} item={item} labels={labels} onClose={() => setSheet({ open: false, focusName: false })} onDelete={() => { setSheet({ open: false, focusName: false }); h.onMenu(item, 'remove') }}
                   onPatch={patch} onAddLabel={h.onAddLabel} onNote={h.onNote} onUploadImage={() => h.onUploadImage(item)} onRemoveImage={() => h.onRemoveImage(item)} total={total} showCost={showCost} showMarkup={showMarkup} brandColors={brandColors} all={all} />
      )}
      <DescriptionDialog open={words} name={item.name} nameHtml={item.nameHtml} kind={isGroup ? 'section' : 'item'} value={item.description ?? ''} html={item.descriptionHtml} onClose={() => setWords(false)} tradeNote={isGroup ? labels.tradeNotes?.[item.name.trim().toLowerCase()] : undefined} line={{ priceBookItemId: item.priceBookItemId, category: item.category }} brandColors={brandColors}
                         tradeNoteHtml={noteDialog.tradeNoteHtml} onClear={noteDialog.onClear} onSave={noteDialog.onSave ?? ((p) => patch(p))} />
    </div>
  )
}

/** (UAT round 2026-11-01 — items 3 · 4) A part or a sub-line inside its line's card: its name and amount; a tap opens the line sheet every line uses
    (the tablet: the pane). An optional sub-line says so and reads quieter. */
function UnderRow({ item, all, labels, brandColors, h, showCost, showMarkup, openLine, held, onOpenLine }: {
  item: QuoteItem; all: QuoteItem[]; labels: CardLabels; brandColors: Record<string, string>; h: Omit<RowHandlers, 'onDragPointerDown'>; showCost: boolean; showMarkup: boolean
  openLine: OpenLine | null; held: boolean; onOpenLine?: (item: QuoteItem) => void
}) {
  const [sheet, setSheet] = useState<{ open: boolean; focusName: boolean }>({ open: false, focusName: false })
  const [seen, setSeen] = useState<number | null>(null)
  if (openLine && openLine.n !== seen) { setSeen(openLine.n); if (!onOpenLine) setSheet({ open: true, focusName: !!openLine.focusName }) }
  const total = lineTotalMinor(item)
  const gradeWords = gradeCardWords(useItemsGrades(), item, all, total)   // (wave C — item 1)
  const word = printAsWord(item)
  const name = item.name || 'Type item name'
  return (
    <li className={styles.subLine} data-item-id={item.id} data-optional={item.optional || undefined} data-open={held || undefined} data-testid={item.kind === 'part' ? 'card-part' : 'card-sub-line'}>
      <button type="button" className={styles.subOpen} aria-label={`Edit ${name}`} onClick={() => { if (onOpenLine) onOpenLine(item); else setSheet({ open: true, focusName: false }) }}>
        <span className={styles.subName}>{name}{item.optional ? ' · Optional' : ''}</span>
        <span className={styles.subAmount} data-grades={gradeWords && !(word && item.printAs !== 'behalf') ? '' : undefined}>{word && item.printAs !== 'behalf' ? word : gradeWords ?? money2(total)}</span>
      </button>
      {onOpenLine ? null : (
        <LineSheet open={sheet.open} focusName={sheet.focusName} item={item} labels={labels} onClose={() => setSheet({ open: false, focusName: false })} onDelete={() => { setSheet({ open: false, focusName: false }); h.onMenu(item, 'remove') }}
                   onPatch={(p) => h.onPatch(item.id, p)} onAddLabel={h.onAddLabel} onNote={h.onNote} onUploadImage={() => h.onUploadImage(item)} onRemoveImage={() => h.onRemoveImage(item)} total={total} showCost={showCost} showMarkup={showMarkup} brandColors={brandColors} all={all} />
      )}
    </li>
  )
}

type FieldsProps = {
  item: QuoteItem; labels: CardLabels; onPatch: (p: ItemPatch) => void
  onAddLabel: (kind: 'room' | 'category' | 'section' | 'vendor', itemId?: string) => void; onNote: (message: string) => void; onUploadImage: () => void; /** (Dane's Items round 2026-11-10) */ onRemoveImage?: () => void; total: number
  /** (Dane UAT 12.08) The Cost and Markup boxes show only while the table's columns do — a phone turned to the client never shows them. */
  showCost: boolean; showMarkup: boolean
  brandColors: Record<string, string>
  /** (UAT round 2026-11-01 — item 6b) the quote's lines — where a line's default markup comes from (its section's, else its trade's) */
  all?: QuoteItem[]
}

/**
 * (P-04) A line's fields in two layers: what changes at a client's home first — the name, Quantity × Unit, Unit price beside the live Total,
 * Kind — then one row, More, that opens the rest (the description, cost and markup, discount, GST, room, category, section label, vendor,
 * link, image). Every box is the DS field, saved on blur through the same patch the grid's cells use; the quantity and the price open the
 * number keypad. `mode="rest"` is the tablet grid's pane: Qty, Unit and the price are edited in place there, so the pane leads with the
 * words and the cost. A section's sheet is its name, its note and its labels.
 */
export function LineFields({ item, labels, onPatch, onAddLabel, onNote, onUploadImage, onRemoveImage, total, showCost, showMarkup, brandColors, all = [], mode = 'all', nested = false, focusName = false }: FieldsProps & {
  mode?: 'all' | 'rest'
  /** The description dialog stacks over a sheet or a drawer (z 120). */
  nested?: boolean
  /** The name box takes the caret — a line just made. */
  focusName?: boolean
}) {
  const isGroup = item.kind === 'group'
  const tierHelp = useTierHelp(item)   // (Cut 8 — Yash's INV-111) "10+ · S$110.00 — from the Price book" under Unit price
  /* (the pending calls build 2026-11-03 — card c06) a confirmed or signed quote's line reads here, nothing types: its boxes rest */
  const lock = useQuoteLock()
  const locked = !!lock
  const [descOpen, setDescOpen] = useState(false)
  const noteDialog = useSectionNoteDialog(item, onPatch)   // (SN — Yash's INV-115)
  const [more, setMore] = useState(false)
  const cost = useItemsCost()   // (UAT round 2026-11-01 — item 6)
  const [sectionMarkup, setSectionMarkup] = useState(false)
  const kind: ItemKind | null = isItemKind(item.icon) ? item.icon : null
  const variation = useVariation()
  const blankQty = useBlankQty()
  const nameRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!focusName) return
    /* after the sheet's own focus lands on its panel (components/om/surface.ts) and its rise has settled */
    const t = window.setTimeout(() => { const el = nameRef.current; if (el) { el.focus({ preventScroll: true }); el.select() } }, 320)
    return () => window.clearTimeout(t)
  }, [focusName])
  const field = (label: string, value: string, commit: (v: string) => void, opts: { numeric?: 'digits' | 'amount' | 'money' | 'decimal'; helper?: string; disabled?: boolean } = {}): ReactNode => (
    <Draft key={label} label={label} value={value} numeric={opts.numeric} helper={opts.helper} disabled={opts.disabled} onCommit={commit} />
  )
  /* (UAT round 2026-11-01 — item 3, REG-3914) a line built from parts: its unit price, cost and markup are its parts' sums per unit — read here, set
     on the parts */
  const built = !isGroup && partsOf(all, item.id).length > 0
  const FROM_PARTS = 'From its parts'   // (invented copy)
  const ADD = 'Add new…'
  const select = (label: string, value: string | null, options: readonly string[], commit: (v: string | null) => void, add?: () => void, searchable = false): ReactNode => (
    <TextField key={label} label={label} mode="select" searchable={searchable} options={[...(value && !options.includes(value) ? [value] : []), ...options, ...(add ? [ADD] : [])]} value={value ?? ''}
               onChange={(v) => { if (v === ADD) { add?.(); return } commit(v || null) }} />
  )
  /* (S44I — call C2) a formatted name edits with its description in Words on this line, never in a plain box */
  const nameField = item.nameHtml && !isGroup ? (
    <button key="name" type="button" className={styles.descRow} onClick={() => setDescOpen(true)}>
      <span className={styles.descLabel}>Item name</span>
      <span className={styles.descText}>{item.name}</span>
      <Icon name="chevron_right" size={20} />
    </button>
  ) : <Draft key="name" label={isGroup ? 'Section name' : 'Item name'} value={item.name} inputRef={nameRef} onCommit={(v) => onPatch({ name: v })} />
  const descButton = (
    <button key="desc" type="button" className={styles.descRow} onClick={() => setDescOpen(true)} data-testid={isGroup ? 'sheet-section-note' : undefined}>
      <span className={styles.descLabel}>{isGroup ? 'Section note' : 'Description'}</span>
      <span className={styles.descText} data-empty={item.description || item.descriptionHtml ? undefined : ''}>{item.descriptionHtml ? htmlToPlain(item.descriptionHtml) : item.description || (isGroup ? 'Add a note' : 'Add a description')}</span>
      <Icon name="chevron_right" size={20} />
    </button>
  )
  /* (SN — Yash's INV-115, REG-5086) a confirmed or signed quote's section note rests with the lock's words — a hover, or a finger's tap (the house
     tooltip says a refused control's reason in the snackbar) */
  const descRow = isGroup && lock ? <Tooltip key="desc" label={lockRuleOf(lock)}><span className={styles.descRest} data-testid="sheet-section-note-rest">{descButton}</span></Tooltip> : descButton
  const qtyUnit = (
    <div key="qty" className={styles.pair}>
      {/* (UAT round 2026-11-01, row 494) a studio that starts lines blank: a 0 is an empty box; cleared, it stays blank */}
      {variation ? field('Quantity', item.qty || !blankQty ? String(item.qty) : '', (v) => onPatch({ qty: toSigned(v) }), { helper: 'A minus omits it from the contract' }) : field('Quantity', item.qty || !blankQty ? String(item.qty) : '', (v) => onPatch(item.qtyRef ? { qty: toNum(v), qtyRef: null } : { qty: toNum(v) }), { numeric: 'decimal' })}
      {select('Unit', item.unit, labels.units, (v) => onPatch({ unit: v }), undefined, true)}   {/* (S44I — M9) the studio's units, type-ahead */}
    </div>
  )
  /* (Cut 9 2026-11-07 — 1.0's 26ac2fb6d · 386f3fa28) the sheet's and the pane's Total and Profit take typing as the desk's do: the box left empty clears the Total. What reads only keeps its read-out and
     says why on a tap. An omission's Total is typed by its size. */
  const figBlock = isGroup ? null : figureBlock(item, all.length ? all : [item], { built, lock: lock ? lockRuleOf(lock) : null })
  const figureField = (label: string, minor: number, commit: (v: number | null) => void, helper?: string, signed = false): ReactNode => (
    <Draft key={label} label={label} value={signed ? (minor === 0 ? '' : (minor / 100).toFixed(2)) : (Math.abs(minor) / 100).toFixed(2)} numeric={signed ? undefined : 'money'} filter={signed ? signedMoneyTyped : undefined} helper={helper} onCommit={(v) => { const t = v.trim(); if (t && !/\d/.test(t)) return; commit(t ? toSignedMinor(t) : null) }} />
  )
  const totalNode = !figBlock ? (
    <div key="total" className={styles.figureBox} data-testid="line-total" aria-live="polite">
      {figureField('Total (S$)', total, (v) => cost.onFigure(item, 'total', v))}
      <span className="visually-hidden">{money2(total)}</span>
    </div>
  ) : (
    <Tooltip key="total" label={figBlock}><div className={styles.totalBox} data-testid="line-total" aria-live="polite" tabIndex={0}><span className={styles.totalLabel}>Total</span><span className={styles.totalValue}>{money2(total)}</span></div></Tooltip>
  )
  const priceTotal = (
    <div key="price" className={styles.pair}>
      {item.kind === 'part'
        /* (card v1x-part-cents) a part's unit price to four decimals ("3.325") — its amount worked from it */
        ? field('Unit price (S$)', String(Number((unitPriceE4(item) / 10000).toFixed(4))), (v) => { const e4 = Math.max(0, Math.round(Number(v.replace(/,/g, '')) * 10000)); if (Number.isFinite(e4)) onPatch({ markupMinor: Math.max(-item.costMinor, Math.round(e4 / 100) - item.costMinor), rateE4: e4 % 100 === 0 ? null : e4, markupPct: null, markupFrom: 'own' }) }, { numeric: 'decimal', helper: showCost && showMarkup ? 'Cost + markup' : undefined })
        : field('Unit price (S$)', (unitPriceMinor(item) / 100).toFixed(2), (v) => onPatch({ markupMinor: Math.max(-item.costMinor, toMinor(v) - item.costMinor) }), { numeric: 'money', helper: built ? FROM_PARTS : tierHelp ?? (showCost && showMarkup ? 'Cost + markup' : undefined), disabled: built })}   {/* (Cut 8 — Yash's INV-111) the tier's words, under the box */}
      {totalNode}
    </div>
  )
  /* (UAT round 2026-11-01, wave C — item 1) a line in a graded trade: its second grade's unit price beside that grade's total (the client's group),
     its second cost in the internal group — a line built from parts reads its parts' second sums */
  const grades = useItemsGrades()
  const two = !isGroup && grades.offer ? grades.second.get(item.id) ?? null : null
  const graded2 = !!two && (hasSecond(item) || (built && lineTotalMinor(two) !== total))
  const n2 = grades.offer ? gradeName(grades.offer, 2) : ''
  const price2 = graded2 && two ? (
    <div key="price2" className={styles.pair} data-testid="sheet-grade2">
      {field(`${n2} unit price (S$)`, ((two.costMinor + two.markupMinor) / 100).toFixed(2), (v) => onPatch({ markup2Minor: Math.max(-two.costMinor, toMinor(v) - two.costMinor) }), { numeric: 'money', helper: built ? FROM_PARTS : `The ${n2} price · ${gradeName(grades.offer!, 1)} is above`, disabled: built })}
      {figBlock ? <Tooltip label={figBlock}><div className={styles.totalBox} aria-live="polite" tabIndex={0}><span className={styles.totalLabel}>{n2} total</span><span className={styles.totalValue}>{money2(lineTotalMinor(two))}</span></div></Tooltip>
        : <div className={styles.figureBox} data-testid="sheet-total2" aria-live="polite">{figureField(`${n2} total (S$)`, lineTotalMinor(two), (v) => cost.onFigure(item, 'total', v, 2))}<span className="visually-hidden">{money2(lineTotalMinor(two))}</span></div>}
    </div>
  ) : null
  const cost2 = graded2 && two && showCost ? field(`${n2} cost (S$)`, (two.costMinor / 100).toFixed(2), (v) => onPatch({ cost2Minor: toMinor(v) }), { numeric: 'money', ...(built ? { helper: FROM_PARTS, disabled: true } : {}) }) : null
  const kindSel = select('Kind', kind ? ITEM_KIND_LABEL[kind] : null, ITEM_KINDS.map((k) => ITEM_KIND_LABEL[k]), (v) => onPatch({ icon: ITEM_KINDS.find((k) => ITEM_KIND_LABEL[k] === v) ?? null, thumb: null, thumbCount: 0 }))
  /* (UAT round 2026-11-01 — item 6, the proposal's phone drawing) the sheet keeps the table's two groups: what the client's quote prints, then the
     internal working on its tint — Cost and Markup (typed "33%", "×1.33" or "S$95"; a % holds when the cost changes), the line's profit */
  const def = isGroup ? null : markupDefaultOf(all, item, cost.tradeMarkups, cost.trades)
  const onDefault = !isGroup && item.markupFrom === 'default' && !!def
  const off = isGroup ? null : markupOffDefault(all, item, cost.tradeMarkups, cost.trades)
  const wordAbove = isGroup ? null : sectionWordOf(all, item)   // (Cut 9 — 1.0's 2678f344e) a line under a section's word counts as that word does
  const counted = wordAbove ? { ...item, printAs: wordAbove.printAs } : item
  const fig = isGroup ? null : lineInternal(counted, cost.gstRate, cost.vendorGst, built ? partsOf(all, item.id) : undefined)   // (item 3) a built-up line's: its parts'
  const noProfit = !fig || (!built && profitBlank(counted, lineTotalMinor(item)))
  const markupHelp = [onDefault && def ? `${defaultCaption(def)} — ${markupPctText(def.pct)}` : off ? `Its own — the ${off.default.from === 'trade' ? 'trade' : 'section'}’s is ${markupPctText(off.default.pct)}` : null, MARKUP_HINT].filter(Boolean).join(' · ')
  const costMarkup = showCost || showMarkup ? (
    <div key="cost" className={styles.pair}>
      {showCost ? field('Cost (S$)', (item.costMinor / 100).toFixed(2), (v) => onPatch({ costMinor: toMinor(v) }), { numeric: 'money', ...(built ? { helper: FROM_PARTS, disabled: true } : {}) }) : null}
      {showMarkup ? <Draft key="markup" label="Markup" value={built ? (item.markupMinor / 100).toFixed(2) : markupDraft(item)} helper={built ? FROM_PARTS : markupHelp} disabled={built} onCommit={(v) => { const p = typedMarkupPatch(v, item, def); if (p === undefined) onNote(LINE_MARKUP_RULE); else if (p) onPatch(p) }} /> : null}
    </div>
  ) : null
  const internalGroup = !isGroup && (showCost || showMarkup) && fig ? (
    <div key="internal" className={styles.group} data-internal="" data-testid="sheet-internal">
      <span className={styles.groupLabel}>Internal · never printed</span>
      {costMarkup}
      {cost2}
      {def && !onDefault && showMarkup && !built ? <span className={styles.back}><Button key="back" variant="primary" appearance="text" onPress={() => onPatch({ markupPct: def.pct, markupFrom: 'default' })} data-testid="sheet-markup-back">{backTo(def)}</Button></span> : null}
      <span className={styles.help}>{MARKUP_HOLDS}</span>
      {/* (Cut 9 2026-11-07) typing a Profit sets the Total to cost + profit; what reads only keeps its row and says why on a tap */}
      {!showCost ? null : !figBlock ? <div className={styles.figureBox} data-testid="sheet-profit">{figureField('Profit (S$)', noProfit ? 0 : fig.profitMinor, (v) => cost.onFigure(item, 'profit', v), noProfit ? 'Sets the Total to cost + profit' : `${profitPctText(fig.profitPct)}% — sets the Total to cost + profit`, true)}</div>
        : <Tooltip label={figBlock}><div className={styles.profitRow} data-testid="sheet-profit" tabIndex={0}><span>Profit</span><span className={styles.profitValue} data-loss={(!noProfit && fig.profitMinor < 0) || undefined}>{noProfit ? '–' : `${money2(fig.profitMinor)} · ${profitPctText(fig.profitPct)}%`}</span></div></Tooltip>}
    </div>
  ) : null
  /* (Cut 9 2026-11-07 — 1.0's 65331c41c · 84c2e2ca6) the line's Optional figure, while its column is on or the line holds one: no unit price and no Optional mark move, no total counts it; empty or 0 removes it */
  const optionalField = !isGroup && item.kind === 'item' && (cost.optionalOn || typeof item.optionalMinor === 'number') ? field('Optional (S$)', typeof item.optionalMinor === 'number' ? (item.optionalMinor / 100).toFixed(2) : '', (v) => { const m = v.trim() ? toMinor(v) : 0; const next = m > 0 ? m : null; if (next !== (item.optionalMinor ?? null)) onPatch({ optionalMinor: next }) }, { numeric: 'money', helper: 'Its own figure — never in a total' }) : null
  const clientQty = <Draft key="clientQty" label="Client qty" value={item.qtyText ?? ''} helper="Prints in place of the quantity — a dash prints nothing" onCommit={(v) => onPatch({ qtyText: v.trim() || null })} />
  const costGst = showCost && !isGroup ? select('GST on cost', `${costGstLabel(costGstOf(item, cost.vendorGst).mode, cost.gstRate)}${costGstOf(item, cost.vendorGst).fromVendor ? ' · vendor' : ''}`,
    COST_GST_MODES.map((m) => costGstLabel(m, cost.gstRate)), (v) => onPatch({ costGst: COST_GST_MODES.find((m) => costGstLabel(m, cost.gstRate) === v) ?? null })) : null
  /* (UAT round 2026-11-01 — item 3) a part never reaches the client: its figures are its line's working, so the group says so and has no Client qty */
  const isPartRow = item.kind === 'part'
  const clientGroup = (
    <div key="client" className={styles.group} data-testid="sheet-client" data-part={isPartRow || undefined}>
      <span className={styles.groupLabel}>{isPartRow ? 'A part · never printed' : 'Your client sees'}</span>
      {qtyUnit}
      <SheetAreasRow key="areas" item={item} onPatch={onPatch} />   {/* (UAT round 2026-11-01, wave B — item 2) the home's areas, as the desk's "=" — a part's too (floor tiles = the floor) */}
      {isPartRow ? null : clientQty}
      {priceTotal}
      {price2}
      {optionalField}
    </div>
  )
  const trade = isGroup ? tradeDefaultOf(all, item, cost.tradeMarkups, cost.trades) : null
  const sectionMarkupRow = isGroup && showMarkup ? (
    <button key="secmarkup" type="button" className={styles.descRow} onClick={() => setSectionMarkup(true)} data-testid="sheet-section-markup">
      <span className={styles.descLabel}>Markup</span>
      <span className={styles.descText}>{typeof item.markupPct === 'number' ? `${markupPctText(item.markupPct)} · this section` : trade ? `default ${markupPctText(trade.pct)} · trade` : 'Set a markup'}</span>
      <Icon name="chevron_right" size={20} />
    </button>
  ) : null
  const discGst = (
    <div key="disc" className={styles.pair}>
      {/* (the pending calls build 2026-11-03 — card p1-c1) the line's discount as % or S$ — the grid's own choice, as a select before its box */}
      {select('Discount in', discountsAmount(item) ? 'S$' : '%', ['%', 'S$'], (v) => { const amount = v === 'S$'; if (amount === discountsAmount(item)) return; onPatch(amount ? { discountMode: 'amount', discountMinor: 0, discountPct: 0 } : { discountMode: 'pct', discountPct: 0, discountMinor: 0 }) })}
      {discountsAmount(item)
        ? field('Discount (S$)', (item.discountMinor / 100).toFixed(2), (v) => onPatch({ discountMinor: toMinor(v) }), { numeric: 'money', helper: item.discountMinor > 0 ? `${money2(item.discountMinor)} off this line` : undefined })
        : field('Discount (%)', String(item.discountPct), (v) => onPatch({ discountPct: toNum(v, 100) }), { numeric: 'decimal' })}
      {field('GST (%)', String(item.gstPct), (v) => onPatch({ gstPct: toNum(v, 100) }), { numeric: 'decimal', helper: labels.gstPct !== undefined && item.gstPct !== labels.gstPct ? `Own rate — the studio’s is ${labels.gstPct}%` : undefined })}   {/* (S44I — NB-07 (b)) */}
    </div>
  )
  const room = select('Room', item.room, labels.rooms, (v) => onPatch({ room: v }), () => onAddLabel('room', item.id))
  const category = select('Trade', item.category, labels.categories, (v) => onPatch({ category: v }), () => onAddLabel('category', item.id))
  const sectionLabel = select('Print group', item.section, labels.sections, (v) => onPatch({ section: v }), () => onAddLabel('section', item.id))
  /* (REG-623, parity Q-08 · Q-09) who supplies the line, and its product or spec page — never printed · (one-home N-16) Company › Finance › Vendors, type-ahead */
  const vendor = select('Vendor', item.vendor, labels.vendors, (v) => onPatch({ vendor: v }), () => onAddLabel('vendor', item.id), true)
  const link = field('Website link', item.link ?? '', (v) => { const u = cleanLink(v); if (u === undefined) onNote('Not a web address — a link starts with https://'); else onPatch({ link: u }) }, { helper: 'A product or spec page — never printed' })
  const change = <Button variant="secondary" appearance="outlined" iconStart={<Icon name="add_photo_alternate" size={20} />} onPress={onUploadImage}>{item.thumb ? 'Change image' : 'Add an image'}</Button>
  /* (Dane's Items round 2026-11-10) a photo comes off beside its Change (invented copy) */
  const image = item.thumb && onRemoveImage
    ? <div key="image" className={styles.imageActions}>{change}<Button variant="secondary" appearance="outlined" iconStart={<Icon name="delete" size={20} />} onPress={onRemoveImage}>Remove image</Button></div>
    : <span key="image" className={styles.imageActions}>{change}</span>
  /* the two layers, by what the screen is for */
  /* (item 6) the two groups lead the line's sheet; the tablet grid's pane (Qty, Unit and the price edited in place) leads with the words, the client qty
     and the internal group */
  const first: ReactNode[] = isGroup ? [nameField, descRow, sectionMarkupRow] : mode === 'rest' ? [nameField, descRow, clientQty, totalNode, optionalField, internalGroup ?? costMarkup, kindSel, room, category] : [nameField, clientGroup, internalGroup, kindSel]
  const rest: { node: ReactNode; words: string }[] = isGroup ? [{ node: room, words: 'room' }, { node: category, words: 'trade' }, { node: sectionLabel, words: 'print group' }]
    : mode === 'rest' ? [{ node: discGst, words: 'discount and GST' }, ...(costGst ? [{ node: costGst, words: 'GST on cost' }] : []), { node: sectionLabel, words: 'print group' }, { node: vendor, words: 'vendor' }, { node: link, words: 'link' }, { node: image, words: 'image' }]
    : [{ node: descRow, words: 'description' }, { node: discGst, words: 'discount and GST' }, ...(costGst ? [{ node: costGst, words: 'GST on cost' }] : []), { node: room, words: 'room' }, { node: category, words: 'trade' }, { node: sectionLabel, words: 'print group' }, { node: vendor, words: 'vendor' }, { node: link, words: 'link' }, { node: image, words: 'image' }]
  const moreWords = rest.map((r) => r.words).slice(0, 4).join(', ') + (rest.length > 4 ? '…' : '')
  return (
    <div className={styles.fields} data-testid="line-fields" data-mode={mode} data-locked={locked || undefined}>
      {/* (card c06) a fieldset that rests every box of a confirmed or signed quote's line — the More row stays a press */}
      <fieldset className={styles.lockSet} disabled={locked}>{first}</fieldset>
      <button type="button" className={styles.moreRow} aria-expanded={more} data-testid="line-more" onClick={() => setMore((m) => !m)}>
        <span className={styles.moreText}>{more ? 'Less' : `More: ${moreWords}`}</span>
        <Icon name={more ? 'expand_less' : 'expand_more'} size={20} />
      </button>
      {more ? <fieldset className={styles.lockSet} disabled={locked}>{rest.map((r) => r.node)}</fieldset> : null}
      <DescriptionDialog open={descOpen} name={item.name} nameHtml={item.nameHtml} kind={isGroup ? 'section' : 'item'} value={item.description ?? ''} html={item.descriptionHtml} onClose={() => setDescOpen(false)} tradeNote={isGroup ? labels.tradeNotes?.[item.name.trim().toLowerCase()] : undefined} line={{ priceBookItemId: item.priceBookItemId, category: item.category }} nested={nested} brandColors={brandColors}
                         tradeNoteHtml={noteDialog.tradeNoteHtml} onClear={noteDialog.onClear} onSave={noteDialog.onSave ?? ((p) => onPatch(p))} />
      {isGroup ? <SectionMarkupDialog open={sectionMarkup} item={item} trade={trade} nested={nested} onClose={() => setSectionMarkup(false)} onSave={(typed) => { setSectionMarkup(false); cost.onSectionMarkup(item, typed) }} /> : null}
    </div>
  )
}

/** The line's fields as a bottom sheet (the canvas' rule for every form on a phone, REG-353): Delete and Done pinned in its foot at 48. */
function LineSheet({ open, focusName, item, onClose, onDelete, ...fields }: FieldsProps & { open: boolean; focusName: boolean; onClose: () => void; onDelete: () => void }) {
  const isGroup = item.kind === 'group'
  const locked = !!useQuoteLock()   // (card c06) read, never changed: no Delete
  return (
    <Sheet open={open} onClose={onClose} title={item.name || (isGroup ? 'Section' : 'Item')} subtitle={`${isGroup ? 'Section total' : 'Line total'} ${money2(fields.total)}`} label={`Edit ${item.name || 'item'}`}
           footer={<div className={styles.sheetFoot}>{locked ? null : <Button variant="secondary" appearance="outlined" size="lg" onPress={onDelete} data-testid="line-delete">{isGroup ? 'Remove' : 'Delete'}</Button>}<Button size="lg" onPress={onClose}>Done</Button></div>}>
      <div className={styles.sheetBody} data-testid="line-sheet">
        {open ? <LineFields item={item} {...fields} nested focusName={focusName} /> : null}
      </div>
    </Sheet>
  )
}

/**
 * (P-07) The 400 pane beside the tablet's cards: the same fields, Quantity and Unit price first, on the house head and foot — the list stays in
 * view and live while a line is edited; another card's tap simply moves the pane to that line.
 */
export function LinePane({ item, onClose, onDelete, focusName = false, ...fields }: FieldsProps & { onClose: () => void; onDelete: () => void; focusName?: boolean }) {
  const isGroup = item.kind === 'group'
  const locked = !!useQuoteLock()   // (card c06)
  return (
    <aside className={styles.pane} aria-label={`Edit ${item.name || 'item'}`} data-testid="line-pane">
      <SurfaceHead title={item.name || (isGroup ? 'Section' : 'Item')} subtitle={`${isGroup ? 'Section total' : 'Line total'} ${money2(fields.total)}`} onClose={onClose} />
      <div className={styles.paneBody}>
        <LineFields key={item.id} item={item} {...fields} focusName={focusName} />
      </div>
      <SurfaceFoot>{locked ? null : <Button variant="secondary" appearance="outlined" onPress={onDelete} data-testid="line-delete">{isGroup ? 'Remove' : 'Delete'}</Button>}<Button onPress={onClose}>Done</Button></SurfaceFoot>
    </aside>
  )
}

/** A field that keeps its draft while focused and commits on blur (Enter commits too), the cell's contract. */
function Draft({ label, value, numeric, helper, inputRef, onCommit, disabled, filter }: { label: string; value: string; numeric?: 'digits' | 'amount' | 'money' | 'decimal'; helper?: string; inputRef?: React.RefObject<HTMLInputElement | null>; onCommit: (v: string) => void; /** (item 3) read, never typed — a built-up line's figures */ disabled?: boolean
  /** (Cut 9) what the box keeps of what is typed, where `numeric` has no kind for it (a figure below nothing) */ filter?: (v: string) => string }) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => { if (draft !== null && draft !== value) onCommit(draft); setDraft(null) }
  return (
    <TextField label={label} value={draft ?? value} numeric={numeric} helper={helper} inputRef={inputRef} onChange={filter ? (v) => setDraft(filter(v)) : setDraft} onBlur={commit} disabled={disabled}
               onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur() } }} />
  )
}

/* (UAT round 2026-11-01, wave C — item 1 — the drawing's phone note: "a graded line's card reads 'E1 S$6,840 · E0 S$7,560'") A row's two grades as
   its card says them — whole dollars, the card's own money — or null when it reads the same in both. */
const wholeMoney = (minor: number) => `${minor < 0 ? '−' : ''}S$${Math.round(Math.abs(minor) / 100).toLocaleString('en-SG')}`
export function gradeCardWords(g: ItemsGrades, item: QuoteItem, all: QuoteItem[], total: number): string | null {
  if (!g.offer) return null
  if (item.kind === 'group') {
    if (!sectionGraded(all, item.id)) return null
    return `${gradeName(g.offer, 1)} ${wholeMoney(total)} · ${gradeName(g.offer, 2)} ${wholeMoney(groupTotals(g.all2, item.id).totalMinor)}`
  }
  const two = g.second.get(item.id)
  if (!two) return null
  const t2 = lineTotalMinor(two)
  if (!hasSecond(item) && t2 === total) return null
  return `${gradeName(g.offer, 1)} ${wholeMoney(total)} · ${gradeName(g.offer, 2)} ${wholeMoney(t2)}`
}
