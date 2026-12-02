'use client'

import { Fragment, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Checkbox, Tag } from '@/components/ds'
import { Keys } from '@/components/om/keys'
import { MetaChip } from '@/components/om/meta-chip'
import { kitHtml } from '@/lib/templates/kit-html'
import { sanitizeRichHtml } from '@/lib/rich-html'
import type { ColorKey } from '@/lib/templates/model'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import type { QuoteItem } from '@/lib/db/schema'
import { HIGHLIGHT_KIND, htmlToPlain, ITEM_KIND_ICON, ITEM_KIND_LABEL, isHighlight, isItemKind, isVisibility, printAsWord, type ColumnKey, type ColumnSettings, type Highlight, type ItemKind, type ItemsDensity, type PrintAs, type RowMenuAction, type Visibility } from '@/lib/quotes/items-model'
import { belowCost, depthOf, descendantIds, discountsAmount, groupTotals, lineCostMinor, lineGrossMinor, lineOf, lineTotalMinor, markupPct, money2, money4, partsOf, pct, pricedPastCents, sectionWordOf, unitPriceE4, unitPriceMinor, whyNoNumber } from '@/lib/quotes/math'
import { lockRuleOf, useQuoteLock } from './lock-context'   // (the pending calls build 2026-11-03 — card c06)
import { figureBlock, PARTS_RULE } from '@/lib/quotes/typed-figures'   // (Cut 9 2026-11-07 — 1.0's 26ac2fb6d · 386f3fa28)
import { lineSourceOf, sourceHead, sourceWord } from '@/lib/quotes/line-source'   // (RBI2 — Yash's INV-119)
import { useLineSource } from './line-book'
import { TierMark } from './tier-context'   // (Cut 8 — Yash's INV-111, REG-5300…)
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { costGstLabel, costGstOf } from '@/lib/quotes/internal-figures'
import { capitalFirst, FROM_PARTS_COLUMNS, shortLink, TOTAL_COL } from '@/lib/quotes/items-model'
import sec from './items-section.module.css'
import type { ItemPatch } from '@/app/quotes/items-actions'
import { LinkCell, MoneyCell, NumberCell, TextCell, TypedFigure } from './cell-input'
import { QtyCell } from '../areas/qty-cell'   // (UAT round 2026-11-01, wave B — item 2) the Qty cell's "=" list of the home's areas
import { useVariation } from './variation-context'
import { useBlankQty } from './blank-qty-context'   // (UAT round 2026-11-01, row 494)
import { DescriptionDialog } from './description-dialog'
import { SectionNoteMark, useSectionNoteDialog } from './section-note'   // (SN — Yash's INV-115)
import { SectionPictureMark } from './section-picture'   // (Urban Home's sheet 2026-11-21 — UHD-154)
import { LabelMenu, RowMenu, ThumbMenu, UnitMenu, VisibilityMenu } from './table-menus'
import { VendorMenu } from './vendor-menu'   // (one-home N-16)
import type { LineChange } from './line-change'
import { RevisionCell, RevisionTags, useRevisionMoves, useShownOf } from './revision-marks'   // (UAT round 2026-11-01, wave A — item 5, row 570)
import type { Tree } from './items-table'
import { ClientQtyCell, CostGstCell, MarkupCell, SectionMarkup } from './markup-cell'   // (UAT round 2026-11-01 — item 6)
import { useItemsCost } from './cost-context'
import { SameCell, SecondCell, sectionGraded, splitsByGrade, useItemsGrades } from './grades-context'   // (UAT round 2026-11-01, wave C — item 1)
import { aGrade, gradeName, hasSecond } from '@/lib/quotes/grades'
import { groupInternal, lineInternal, profitBlank, profitPctText } from '@/lib/quotes/internal-figures'
import styles from './items-table.module.css'
import { useSortRule } from './items-sort'   // (Cut 8 — c3, Yash's INV-118)

export const COL_CLASS: Record<ColumnKey, string | undefined> = {
  qty: styles.colQty, unit: styles.colUnit, cost: styles.colCost, markup: styles.colMarkup, unitPrice: styles.colUnitPrice,
  discount: styles.colDiscount, gst: styles.colGst, room: styles.colRoom, category: styles.colCategory, section: styles.colCategory, type: styles.colType, margin: styles.colMargin,
  sku: styles.colType, msrp: styles.colCost, color: styles.colRoom, dimensions: styles.colRoom, materials: styles.colRoom, shipping: styles.colCost, shippingMarkup: styles.colMarkup, taxable: styles.colGst, vendor: styles.colRoom, website: styles.colRoom,
  rebate: styles.colCost,   // (REG-596)
  /* (UAT round 2026-11-01 — item 6a) Client qty and the internal workspace's worked figures */
  clientQty: styles.colClientQty, totalCost: styles.colCost, costGst: styles.colCostGst, costAfterGst: styles.colCost, profit: styles.colCost, profitPct: styles.colMargin,
  source: styles.colType,   // (RBI2 — Yash's INV-119)
  optional: styles.colCost,   // (Cut 9)
}

/** Per-column widths (px) — the user's drag, else the content fit (items-table.tsx); a column not in it keeps COL_CLASS's mocked width. */
export type ColWidths = Partial<Record<ColumnKey | 'item' | 'total', number>>

/* ── (UAT round 2026-11-01 — item 6a, rows 498 · 574 · 609 · 502; as recommended — the proposal's drawing) The table in two blocks: the columns
   the quote's template prints first, under "Your client sees", the Total ending them; then "Internal · never printed" on the light grey, after a
   rule. A column may wear a tint from the kit (Light · Band). Every row type lays its cells out the same way. ── */
export type Split = { client: ColumnKey[]; internal: ColumnKey[] }
export type CellDeco = { internal?: boolean; split?: boolean; tint?: string }
export type Layout = { split: Split | null; deco: (key: ColumnKey | 'total' | 'add') => CellDeco | undefined }
/** A cell's marks: in the internal block, the first after the rule, its tint (the kit colour as `--tint`). */
export const decoProps = (d?: CellDeco) => ({ 'data-internal': d?.internal ? '' : undefined, 'data-split': d?.split ? '' : undefined, 'data-tint': d?.tint ? '' : undefined })
export const decoStyle = (d?: CellDeco, base?: CSSProperties): CSSProperties | undefined => (d?.tint ? ({ ...base, '--tint': d.tint } as CSSProperties) : base)

/** What the rows' pickers offer: the labels in use on the quote and the studio's own lists — (S44I — M9) its units, (row 290) its trades. */
export type RowLabels = { rooms: string[]; categories: string[]; sections: string[]; vendors: string[]; tradeNotes?: Record<string, string>; units: string[]; trades: string[]
  /** (S44I — S43D's NB-07 (b)) the studio's GST rate: a line at another rate wears a quiet "Own rate" */
  gstPct?: number }
/** (S44I, B3) The adds a section's foot (and the phone's "Add to {section}") offers. */
export type FootAdd = 'item' | 'sub' | 'book' | 'paste' | /** (item 3) a built-up line's parts' foot: a part, or one from the Price book */ 'part' | 'partBook'
/** (S45C — NB-07 (c)) A drag-fill from a selected run: the run (top to bottom, as shown) and the rows the drag reached below and above it,
    nearest first. */
export type FillSeries = { run: string[]; below: string[]; above: string[] }

export type RowHandlers = {
  onPatch: (id: string, patch: ItemPatch) => void
  /** (S44I, B3) A foot's add: a line, a sub-section, the Price book or pasted lines — last in that section. */
  onFoot: (section: QuoteItem, what: FootAdd) => void
  /** (S44I, B5) ⋮ › Add Item › Several…: n blank lines above or below the row (a section: at its top). */
  onAddSeveral: (item: QuoteItem, n: number, where: 'above' | 'below') => void
  /** (S44I, B10) Enter / Esc in the name of a line an add press just made: `value` = what the box holds now. */
  onChainKey: (item: QuoteItem, key: 'enter' | 'escape', value: string) => void
  /** (S44I — row 290) A trade picked in a section's name box: the section is named after it and files its lines under it. */
  onTradePick: (item: QuoteItem, trade: string) => void
  /** A checkbox press; `range` (Shift held) selects the run from the last row touched, as the Tasks table does (REG-475). */
  onSelect: (id: string, on: boolean, range?: boolean) => void
  onSelectRun: (ids: string[]) => void
  /** Drag-fill released / Cmd+D (REG-477): the source cell's column value into every target line — (S45C) or, with `series`, the selected
      run's series continued into them. */
  onFill: (col: string, sourceId: string, targetIds: string[], series?: FillSeries) => void
  /** (RBI2 — Yash's INV-122, REG-5197) A range across columns filled at once — its corner square dragged, or ⌘D — each column its own fill or series,
      one Undo step and one snackbar. */
  onFillMany?: (fills: { col: string; sourceId: string; targetIds: string[]; series?: FillSeries }[]) => void
  onInsertBelow: (item: QuoteItem) => void
  onMenu: (item: QuoteItem, action: RowMenuAction) => void
  onChooseGroup: (item: QuoteItem, groupId: string | null) => void
  /** (REG-555 · REG-556) Print as and Highlight from the row menu. */
  onPrintAs: (item: QuoteItem, v: PrintAs | null) => void
  onHighlight: (item: QuoteItem, v: Highlight | null) => void
  onUploadImage: (item: QuoteItem) => void
  /** (Dane's Items round 2026-11-10) take the line's photo off, with Undo */
  onRemoveImage: (item: QuoteItem) => void
  /** (sweep S1 · U-04) the line that asked: the new label lands on it · (one-home N-16) a vendor's `name` given goes to the directory at once */
  onAddLabel: (kind: 'room' | 'category' | 'section' | 'vendor', itemId?: string, name?: string) => void
  /** (REG-623) A cell's word to the studio — a link that is not a web address. */
  onNote: (message: string) => void
  /** (REG-627, parity Q-30) The line's comments. */
  onComments: (item: QuoteItem) => void
  /** (REG-571) The handle pressed: the pointer drag starts (row-drag.ts). */
  onDragPointerDown: (id: string, e: ReactPointerEvent<HTMLButtonElement>) => void
  /** (Quotes on the move — P-07) A touch tablet: the rest of a line's fields open in the pane — a tap on its Total, or ⋮ › Edit… */
  onOpenLine?: (item: QuoteItem) => void
  /** (RBI2 — Yash's INV-112, REG-5180) The desk: ⋮ › Edit all details opens the line's drawer (never Enter — it walks the column, REG-475). */
  onEditAll?: (item: QuoteItem) => void
}

/**
 * One table row (1260:31253 item · 31357 group · 31395 child): the selection cell (handle · + · checkbox), the number, the
 * ITEM cell (thumb, name, description), then the columns the settings keep on, and TOTAL frozen on the right with the
 * hovered row's kebab. A group prints the sums of its children and folds them; a child wears the tinted cell, the 32px
 * inset and the client-visibility eye. Every cell edits in place and the row autosaves (items-section.tsx).
 * `details` (column settings › ITEM DETAILS) switches the description line, the thumbnail and the number off (REG-417).
 */
export function ItemRow({ item, all, number, columns, colW, details, density, selected, groups, selectedCount, labels, dragging, shift, dropDepth, dragStyle, fresh, colStyle, showFull, fillCol, inFill, onFillStart, h, brandColors, comments = 0, change = null,
  tree, carried = false, count, dropInto = false, chained = false, runCols = null, runEnd = null, fillCols = null, touchGrid = false, layout,
}: {
  /** (UAT round 2026-11-01 — item 6a) the client / internal blocks and the tints; none = today's one run of columns with Total frozen right */
  layout?: Layout
  /** (Quotes on the move — P-07) The touch tablet's working grid: no # column (the number rides in the Item cell), the Total a press that
   *  opens the rest of the line in the pane, the ⋮ the phone's five rows. */
  touchGrid?: boolean
  /** (UX audit Q10) On a revision: the line is new since the kept version, or its name, quantity, price or discount changed — tinted, tagged. */
  change?: LineChange | null
  /** (REG-627) How many comments the line's thread holds. */
  comments?: number
  item: QuoteItem
  all: QuoteItem[]
  /** The brand kit's colours by key: the Highlight bar and the menu's swatches follow the kit (REG-556). */
  brandColors: Record<string, string>
  number: string
  columns: ColumnKey[]
  colW: ColWidths
  details: ColumnSettings['details']
  density: ItemsDensity
  selected: boolean
  groups: QuoteItem[]
  selectedCount: number
  labels: RowLabels
  /** (S44I, B11) The tree guides it draws (a child row, or a section with its stem). */
  tree?: Tree
  /** (S44I, B4) Going along with a drag of the ticked lines (dimmed in place); the lifted row's count; a folded section a drop goes into. */
  carried?: boolean
  count?: number
  dropInto?: boolean
  /** (S44I, B10) A line an add press just made, its name holding the caret: Enter adds another, Esc finishes. */
  chained?: boolean
  /** (REG-571) In the lifted block · slid aside by px · the lifted row's indent cue for the slot's depth · the slide's transform. */
  dragging: boolean
  shift: number
  dropDepth: number | null
  dragStyle?: CSSProperties
  /** (REG-573) The row just arrived — one pulse. */
  fresh: boolean
  /** (REG-572) The column drag's live transform, on this row's cell of each column. */
  colStyle?: (key: ColumnKey) => CSSProperties | undefined
  showFull: boolean
  /** The drag-fill in progress (REG-477): its column, and whether this row is inside the range it will fill. */
  fillCol: ColumnKey | null
  inFill: boolean
  onFillStart: (col: ColumnKey, id: string) => void
  /** (S45C — NB-07 (c)) The run of cells selected down a column that takes this row's cell, and whether this row ends it — the run's
      corner square (its fill handle) sits on its last cell, wherever the focus is. (RBI2 — Yash's INV-122, REG-5195) The run may span columns
      now: `runCols` = the range's columns this row has a cell in, `runEnd` = the column of the range's last cell when this row holds it. */
  runCols?: ReadonlySet<ColumnKey> | null
  runEnd?: ColumnKey | null
  /** (RBI2) A drag-fill from a range across columns: every column it fills (one column's fill reads `fillCol`). */
  fillCols?: ReadonlySet<ColumnKey> | null
  h: RowHandlers
}) {
  const variation = useVariation()   // (Projects round 5) a variation order's omissions: a minus quantity
  const blankQty = useBlankQty()   // (UAT round 2026-11-01, row 494)
  const lineSource = useLineSource()   // (RBI2 — Yash's INV-119) the names a line's source points at
  const cost = useItemsCost()   // (UAT round 2026-11-01 — item 6) the internal block's rates
  const grades = useItemsGrades()   // (UAT round 2026-11-01, wave C — item 1) two grades: the price columns split per grade
  /* (the pending calls build 2026-11-03 — card c06, his call 6) a confirmed or signed quote: every cell reads, none types; no handle, no adder, no
     fill; the row's ⋮ keeps Copy name, Show full content and Comment */
  const lock = useQuoteLock()
  const locked = !!lock
  const [menu, setMenu] = useState<'unit' | 'room' | 'category' | 'section' | 'vendor' | 'thumb' | 'vis' | 'row' | 'add' | null>(null)
  const [descOpen, setDescOpen] = useState(false)

  /* The row is ACTIVE while an editable control holds the focus — a cell input, a select, the description — or one of its
     select menus is open; never because a button in it (the group's fold, the checkbox, the chip, the kebab) was pressed
     (owner 2026-09-15: "when i expand the description is getting active which shouldn't"). `data-edit` marks the controls. */
  const [editing, setEditing] = useState(false)
  const isEdit = (t: EventTarget | null) => t instanceof Element && t.hasAttribute('data-edit')
  const onFocusCapture = (e: FocusEvent<HTMLDivElement>) => { if (isEdit(e.target)) setEditing(true) }
  const onBlurCapture = (e: FocusEvent<HTMLDivElement>) => { const next = e.relatedTarget; if (!(next instanceof Element && e.currentTarget.contains(next) && isEdit(next))) setEditing(false) }
  const unitRef = useRef<HTMLButtonElement>(null)
  const roomRef = useRef<HTMLButtonElement>(null)
  const catRef = useRef<HTMLButtonElement>(null)
  const secRef = useRef<HTMLButtonElement>(null)
  const vendorRef = useRef<HTMLButtonElement>(null)
  const thumbRef = useRef<HTMLButtonElement>(null)
  const eyeRef = useRef<HTMLButtonElement>(null)
  const kebabRef = useRef<HTMLSpanElement>(null)
  const plusRef = useRef<HTMLButtonElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const descRef = useRef<HTMLInputElement>(null)
  const isGroup = item.kind === 'group'
  const child = !!item.parentId
  const depth = child ? depthOf(all, item.id) : 0   // (REG-558) 1 in a section, 2 in a sub-section
  const sums = isGroup ? groupTotals(all, item.id) : null
  const childCount = isGroup ? [...descendantIds(all, [item.id])].filter((id) => id !== item.id && all.find((x) => x.id === id)?.kind === 'item').length : 0
  /* (REG-556) Highlight: an ink colours the words, a fill tints the row — both from the kit. (REG-555) Print as: the word the client reads. */
  const hl: Highlight | null = isHighlight(item.highlight) ? item.highlight : null
  const word = printAsWord(item)   // (S44I — M17) a section prints a word too
  const fromSection = isGroup ? null : sectionWordOf(all, item)   // (S44I — M17) a line under a section that prints a word
  const rich = !!item.descriptionHtml   // (REG-557) a formatted description edits in the dialog, never in the one-line box
  /* (S44I — call C2) a name with emphasis, breaks or a kit colour reads as written and edits in Words on this line */
  const richName = !isGroup && !!item.nameHtml
  const nameShown = richName ? kitHtml(sanitizeRichHtml(item.nameHtml), { colors: brandColors as Record<ColorKey, string> }) : ''
  const noNumber = details.autonumber && !number ? whyNoNumber(all, item) : null
  /* (UAT round 2026-11-01 — items 3 · 4, REG-3910…) a line that holds lines: its parts (a build-up — its cost, markup and price are their sums, said
     "from parts") and its sub-lines (priced lines under it). A part or a sub-line hangs under its line, one level. */
  const lineAbove = isGroup ? null : lineOf(all, item)
  const sortRule = useSortRule()   // (Cut 8 — c3, Yash's INV-118) "Clear the sort to reorder" while the Items are sorted
  const isPartRow = item.kind === 'part'
  const partRows = isGroup || lineAbove ? [] : partsOf(all, item.id)
  const built = partRows.length > 0
  const holds = !isGroup && !lineAbove && all.some((c) => c.parentId === item.id)
  const revMoves = useRevisionMoves(isGroup ? null : change, item.unit)   // (UAT round 2026-11-01, wave A — item 5, row 570)
  const shownOf = useShownOf(item.id)

  const vis: Visibility = isVisibility(item.visibility) ? item.visibility : 'visible'
  const kind: ItemKind | null = isItemKind(item.icon) ? item.icon : null
  const patch = (p: ItemPatch) => h.onPatch(item.id, p)
  const noteDialog = useSectionNoteDialog(item, patch)   // (SN — Yash's INV-115) a section's note: Use the trade’s note, Clear, the snackbars
  const toggle = (m: typeof menu) => setMenu((cur) => (cur === m ? null : m))
  /* Backspace / Delete on a focused select clears it, as a spreadsheet clears the cell (REG-475); the rest of the keys are the grid's. */
  const clearKey = (has: boolean, clear: () => void) => (e: KeyboardEvent<HTMLButtonElement>) => { if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); if (has) clear() } }
  const shiftHeld = useRef(false)

  /* Drag-fill (REG-477, the Excel benchmark's phase 3): the small square at a focused box's corner; every editable column cell can be
     a source or a target — a group's only where it has the cell (its labels). `data-fill` outlines the cells a drag is about to fill. */
  const FILLABLE: readonly ColumnKey[] = ['qty', 'unit', 'cost', 'markup', 'unitPrice', 'discount', 'gst', 'room', 'category', 'section', 'rebate', 'vendor', 'website', /* (item 6a) */ 'clientQty', 'costGst', /* (Cut 9) */ 'profit', 'optional']
  const FROM_PARTS = FROM_PARTS_COLUMNS   // (item 3) a built-up line's: its parts'
  /* (Cut 9 2026-11-07 — 1.0's 26ac2fb6d · 386f3fa28) the Total and the Profit take typing, unless this says why not: said in the house tooltip, no fill corner */
  const figBlock = isGroup ? null : figureBlock(item, all, { built, lock: lock ? lockRuleOf(lock) : null })
  const fillable = (key: ColumnKey) => !locked && FILLABLE.includes(key) && (!isGroup || key === 'room' || key === 'category' || key === 'section') && !(built && FROM_PARTS.includes(key)) && !(key === 'profit' && figBlock) && !(key === 'optional' && isPartRow)
  /* (REG-623, parity Q-13) A line selling under its cost wears a red tag — only while the Cost column is on: a screen shared with
     "Show only what the client sees" never says it. */
  const under = !isGroup && columns.includes('cost') && belowCost(item)
  /* (item 6a) the internal workspace's figures — the line's own, or a section's sums */
  /* (Cut 9 — 1.0's 2678f344e) a line under a section's word counts as that word does: a no-charge line's Profit is −cost */
  const counted = fromSection ? { ...item, printAs: fromSection.printAs } : item
  const internal = isGroup ? groupInternal(all, item.id, cost.gstRate, cost.vendorGst) : lineInternal(counted, cost.gstRate, cost.vendorGst, built ? partRows : undefined)   // (item 3) a built-up line's are its parts'
  /* (the pending calls build 2026-11-03 — card c06) a confirmed or signed quote's cell as text — undefined = the column's own (already read-only) body */
  const fmtQ = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, ''))
  const lockedText = (key: ColumnKey): ReactNode | undefined => {
    if (built && FROM_PARTS.includes(key)) return undefined   // a built-up line's figures read "from parts" already
    switch (key) {
      case 'qty': return isGroup ? null : <span data-testid="locked-qty">{blankQty && item.qty === 0 ? '' : fmtQ(item.qty)}</span>
      case 'unit': return isGroup ? null : <span>{item.unit ?? ''}</span>
      case 'cost': return isGroup ? undefined : money2(item.costMinor)
      case 'markup': return isGroup
        ? <><span className={styles.sum}>{money2(sums!.markupMinor)}</span><span className={styles.sub}>({pct(Number((sums!.costMinor > 0 ? (sums!.markupMinor / sums!.costMinor) * 100 : 0).toFixed(2)))})</span></>
        : <><span>{pricedPastCents(item) ? money4(unitPriceE4(item) - item.costMinor * 100) : money2(item.markupMinor)}</span><span className={styles.sub}>({pct(Number(markupPct(item).toFixed(2)))})</span></>
      case 'unitPrice': return isGroup ? undefined : pricedPastCents(item) ? money4(unitPriceE4(item)) : money2(unitPriceMinor(item))
      case 'discount': return isGroup ? null : <DiscountCell item={item} onPatch={patch} locked />
      case 'gst': return isGroup ? null : <><span className={(labels.gstPct === undefined ? item.gstPct === 9 : item.gstPct === labels.gstPct) ? styles.muted : undefined}>{fmtQ(item.gstPct)}</span>{labels.gstPct !== undefined && item.gstPct !== labels.gstPct ? <span className={styles.ownRate} data-testid="own-rate">Own rate</span> : null}</>
      case 'room': case 'category': case 'section': return item[key] ? <span>{item[key]}</span> : null
      case 'vendor': return isGroup ? null : item.vendor ? <span>{item.vendor}</span> : null
      case 'website': return isGroup ? null : item.link ? <a className={styles.linkOpen} href={item.link} target="_blank" rel="noopener noreferrer">{shortLink(item.link)}</a> : null
      case 'rebate': return isGroup ? null : money2(item.rebateMinor)
      case 'clientQty': return isGroup ? null : <span>{item.qtyText ?? (blankQty && item.qty === 0 ? '' : fmtQ(item.qty))}</span>
      case 'costGst': { if (isGroup) return null; const c = costGstOf(item, cost.vendorGst); return `${costGstLabel(c.mode, cost.gstRate)}${c.fromVendor ? ' · vendor' : ''}` }
      case 'optional': { if (isGroup || isPartRow) return null; const f = item.optionalMinor ?? (item.optional ? lineTotalMinor(item) : null); return f === null ? null : <span data-testid="optional-locked">{money2(f)}</span> }   // (Cut 9)
      default: return undefined
    }
  }
  const cell = (key: ColumnKey) => {
    const cls = `${styles.cell} ${COL_CLASS[key]}`
    const d = layout?.deco(key)
    const st: CSSProperties | undefined = decoStyle(d, colW[key] || colStyle ? { ...(colW[key] ? { width: colW[key] } : {}), ...colStyle?.(key) } : undefined)
    const body = (() => {
      /* (card c06) a confirmed or signed quote's cells read as text — the figures and words as they stand, nothing to type into */
      if (locked) { const t = lockedText(key); if (t !== undefined) return t }
      /* (item 3, rows 419 · 510; the proposal's drawing) a built-up line's cost, markup and unit price are its parts' sums per unit — read, never typed */
      if (built && FROM_PARTS.includes(key)) {
        if (key === 'costGst') return null
        const text = key === 'cost' ? money2(item.costMinor) : key === 'markup' ? `${money2(item.markupMinor)} (${pct(Number(markupPct(item).toFixed(1)))})` : key === 'unitPrice' ? money2(unitPriceMinor(item)) : money2(item.rebateMinor)
        return <FromParts text={text} count={partRows.length} />
      }
      switch (key) {
        case 'qty':
          return isGroup ? null : <QtyCell item={item} signed={variation} blankZero={blankQty} onPatch={patch} onNote={h.onNote} />   /* (UAT round 2026-11-01, row 494) a studio that starts lines blank reads a 0 blank, as it prints · (wave B — item 2) "=" picks the home's areas */
        case 'unit':
          return isGroup ? null : (
            <>
              <button ref={unitRef} type="button" className={styles.pick} data-edit="" data-empty={item.unit ? undefined : ''} aria-haspopup="menu" aria-expanded={menu === 'unit'} onClick={() => toggle('unit')} onKeyDown={clearKey(!!item.unit, () => patch({ unit: null }))}>
                <span>{item.unit ?? 'Unit · e.g. sqft'}</span><span className={styles.pickChev}><Icon name="expand_more" size={16} /></span>   {/* (REG-560) the tester's hint: the empty cell names what goes in it */}
              </button>
              <UnitMenu open={menu === 'unit'} anchor={unitRef} value={item.unit} units={labels.units} onClose={() => setMenu(null)} onPick={(u) => patch({ unit: u })} />
            </>
          )
        case 'cost':
          /* (UAT round 2026-11-01 — item 6b) a new cost keeps the line's markup by its rule — a held % works its amount out again (items-section) */
          return isGroup ? <span className={styles.sum}>{money2(sums!.costMinor)}</span> : <MoneyCell minor={item.costMinor} onCommit={(v) => patch({ costMinor: v })} ariaLabel={`Cost of ${item.name}`} />
        case 'markup':
          /* (item 6b, rows 349 · 613) typed "33%" · "×1.33" · "S$95"; a section sets its own for its lines on the default */
          return isGroup ? <SectionMarkup item={item} all={all} costMinor={sums!.costMinor} markupMinor={sums!.markupMinor} /> : <MarkupCell item={item} all={all} onPatch={patch} onNote={h.onNote} />
        case 'clientQty':   // (item 6a, rows 509 · 568 · 593)
          return isGroup ? null : <ClientQtyCell item={item} onPatch={patch} blankZero={blankQty} />
        case 'totalCost':   // (item 6a, rows 498 · 575) Qty × Cost
          return isGroup ? <span className={styles.sum}>{money2(internal.totalCostMinor)}</span> : money2(internal.totalCostMinor)
        case 'costGst':
          return isGroup ? null : <CostGstCell item={item} onPatch={patch} />
        case 'costAfterGst':
          return isGroup ? <span className={styles.sum}>{money2(internal.costAfterGstMinor)}</span> : money2(internal.costAfterGstMinor)
        case 'profit': {
          if (isGroup) return <span className={styles.sum}>{money2(internal.profitMinor)}</span>
          /* (Cut 9 2026-11-07 — 1.0's 26ac2fb6d · 2678f344e) typing a Profit sets the Total to cost + profit; no price yet reads nothing, a no-charge line −cost; the box left empty clears the Total */
          const none = !built && profitBlank(counted, lineTotalMinor(item))
          const text = none ? null : <span data-loss={internal.profitMinor < 0 || undefined}>{money2(internal.profitMinor)}</span>
          if (figBlock) return <FigureRest why={figBlock}>{text}</FigureRest>
          return <TypedFigure minor={internal.profitMinor} blank={none} signed onCommit={(v) => cost.onFigure(item, 'profit', v)} onEmpty={() => cost.onFigure(item, 'profit', null)} ariaLabel={`Profit of ${item.name || 'the line'}`}>{text}</TypedFigure>
        }
        case 'optional': {
          if (isGroup || isPartRow) return null   // a section prints none, a part never reaches the client
          /* (Cut 9 2026-11-07 — 1.0's 65331c41c · 84c2e2ca6) its own figure, on any line: no unit price and no Optional mark move, empty or 0 removes it, no total counts it. An optional-marked
             line reads its own amount here, as the print does, until a figure is typed over it. */
          const own = item.optional ? lineTotalMinor(item) : null
          return <MoneyCell minor={item.optionalMinor ?? own ?? 0} blank={item.optionalMinor == null && own === null} muted={item.optionalMinor == null && own !== null} ariaLabel={`Optional figure of ${item.name || 'the line'}`}
                            onCommit={(v) => { const next = v > 0 ? v : null; if (next !== (item.optionalMinor ?? null)) patch({ optionalMinor: next }) }} onEmpty={() => { if (item.optionalMinor != null) patch({ optionalMinor: null }) }} />
        }
        case 'profitPct':
          return isGroup ? <span className={styles.sum}>{profitPctText(internal.profitPct)}</span> : profitPctText(internal.profitPct)
        case 'unitPrice':
          // Unit Price = Cost + Markup; the markup absorbs the change and never takes the price below zero (REG-417).
          /* (the pending calls build 2026-11-03 — card v1x-part-cents) a part's unit price keeps four decimals: "S$3.325" — its amount is worked from it */
          return isGroup ? <span className={styles.sum}>{money2(sums!.unitPriceMinor)}</span> : isPartRow ? (
            <MoneyCell minor={unitPriceMinor(item)} onCommit={() => {}} ariaLabel={`Unit price of ${item.name}`}
                       precise={{ e4: unitPriceE4(item), onCommit: (e4) => { const cents = Math.max(0, e4) % 100 === 0; patch({ markupMinor: Math.max(-item.costMinor, Math.round(Math.max(0, e4) / 100) - item.costMinor), rateE4: cents ? null : Math.max(0, e4), markupPct: null, markupFrom: 'own' }) } }} />
          ) : <MoneyCell minor={unitPriceMinor(item)} onCommit={(v) => patch({ markupMinor: Math.max(-item.costMinor, v - item.costMinor) })} ariaLabel={`Unit price of ${item.name}`} />
        case 'discount':
          /* (the pending calls build 2026-11-03 — card p1-c1) % ▾ / S$ ▾ per line, the Additional discount's own select; (card c02-r175) the default in grey */
          return isGroup ? null : <DiscountCell item={item} onPatch={patch} />
        case 'gst':
          return isGroup ? null : (
            <>
              <NumberCell value={item.gstPct} max={100} onCommit={(v) => patch({ gstPct: v })} ariaLabel={`GST of ${item.name}`} muted={labels.gstPct === undefined ? item.gstPct === 9 : item.gstPct === labels.gstPct} />   {/* (card c02-r175) the studio's rate reads in the grey */}
              {/* (S44I — S43D's NB-07 (b)) a line at its own rate says so, quietly, under its figure */}
              {labels.gstPct !== undefined && item.gstPct !== labels.gstPct ? <Tooltip label={`This line’s own GST rate — the studio’s is ${labels.gstPct}%`}><span className={styles.ownRate} data-testid="own-rate" tabIndex={0}>Own rate</span></Tooltip> : null}
            </>
          )
        case 'room': case 'category': case 'section': {
          const ref = key === 'room' ? roomRef : key === 'category' ? catRef : secRef
          const value = item[key]
          const options = key === 'room' ? labels.rooms : key === 'category' ? labels.categories : labels.sections
          /* (the calm UI build 2026-10-27 — 4-01 · W-104) the trade is "Trade" on screen, the free label "Print group"; sentence case */
          const empty = key === 'room' ? 'Add room' : key === 'category' ? 'Add trade' : 'Add label'   // (REG-574) the free label; the grid's sections took "Section"
          const title = key === 'room' ? 'Room' : key === 'category' ? 'Trade' : 'Print group'
          return (
            <>
              <button ref={ref} type="button" className={styles.pick} data-edit="" data-empty={value ? undefined : ''} aria-haspopup="menu" aria-expanded={menu === key} onClick={() => toggle(key)} onKeyDown={clearKey(!!value, () => patch({ [key]: null } as ItemPatch))}>
                <span>{value ?? empty}</span><span className={styles.pickChev}><Icon name="expand_more" size={16} /></span>
              </button>
              <LabelMenu open={menu === key} anchor={ref} options={options} value={value} onClose={() => setMenu(null)} title={title}
                         onPick={(v) => patch({ [key]: v } as ItemPatch)} addLabel={empty} onAdd={() => h.onAddLabel(key, item.id)} />
            </>
          )
        }
        case 'vendor':   // (REG-623, parity Q-08) who supplies the line · (one-home N-16) picked from Company › Finance › Vendors, type-ahead (vendor-menu.tsx)
          return isGroup ? null : (
            <>
              <button ref={vendorRef} type="button" className={styles.pick} data-edit="" data-empty={item.vendor ? undefined : ''} aria-haspopup="menu" aria-expanded={menu === 'vendor'} aria-label={item.vendor ? `Vendor of ${item.name}: ${item.vendor}` : `Add a vendor to ${item.name}`} onClick={() => toggle('vendor')} onKeyDown={clearKey(!!item.vendor, () => patch({ vendor: null }))}>
                <span>{item.vendor ?? 'Add vendor'}</span><span className={styles.pickChev}><Icon name="expand_more" size={16} /></span>
              </button>
              <VendorMenu open={menu === 'vendor'} anchor={vendorRef} value={item.vendor} onClose={() => setMenu(null)}
                          onPick={(v) => patch({ vendor: v })} onAdd={() => h.onAddLabel('vendor', item.id)} onAddNamed={(name) => h.onAddLabel('vendor', item.id, name)} />
            </>
          )
        case 'website':   // (REG-623, parity Q-09) a product or spec page, never printed
          return isGroup ? null : <LinkCell value={item.link} placeholder="Add link" onCommit={(v) => patch({ link: v })} ariaLabel={`Link for ${item.name}`}
                                            onInvalid={() => h.onNote('Not a web address — a link starts with https://')} />
        case 'type':
          return isGroup ? null : <span className={kind ? undefined : styles.muted}>{kind ? ITEM_KIND_LABEL[kind] : '–'}</span>
        case 'source': {   // (RBI2 — Yash's INV-119, REG-5187) where the line came from: a plain word, never a chip; the menu's head on hover
          const word = sourceWord(item)
          if (!word) return null
          const warn = !isGroup && !built && lineSourceOf(item) === 'maison' && unitPriceMinor(item) === 0   // a Maison AI line still to price
          const head = sourceHead(item, item.priceBookItemId ? lineSource.bookName(item.priceBookItemId) : null, lineSource.names)
          return <Tooltip label={warn ? `${head} — it has no price yet` : head ?? word}><span className={styles.sourceWord} data-warn={warn || undefined} data-testid="line-source-word" tabIndex={0}>{word}</span></Tooltip>
        }
        case 'rebate':   // (REG-596) Owners only — the table hides the column for everyone else
          return isGroup ? null : <MoneyCell minor={item.rebateMinor} onCommit={(v) => patch({ rebateMinor: v })} ariaLabel={`Rebate on ${item.name}`} />
        case 'margin': {
          const price = isGroup ? sums!.unitPriceMinor : unitPriceMinor(item)
          const cost = isGroup ? sums!.costMinor : item.costMinor
          if (!isGroup && pricedPastCents(item)) { const p4 = unitPriceE4(item); return p4 > 0 ? pct(Number((((p4 - item.costMinor * 100) / p4) * 100).toFixed(1))) : '–' }   // (card v1x-part-cents) on the exact rate
          return price > 0 ? pct(Number((((price - cost) / price) * 100).toFixed(1))) : '–'
        }
        default:
          return <span className={styles.muted}>–</span>
      }
    })()
    const one = (
      <div key={key} role="cell" className={cls} style={st} data-col={key} data-fill={(inFill && fillable(key) && (fillCols ? fillCols.has(key) : fillCol === key)) || undefined} data-below={(under && key === 'unitPrice') || undefined}
           data-run={runCols?.has(key) || undefined} data-run-end={runEnd === key || undefined} data-grade={splitsByGrade(grades, key) ? '1' : undefined} {...decoProps(d)}>
        {body}
        {fillable(key) ? <span className={styles.fillHandle} data-fill-handle aria-hidden onPointerDown={(e) => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); onFillStart(key, item.id) }} /> : null}
      </div>
    )
    /* (UAT round 2026-11-01, wave C — item 1, the drawing) two grades offered: the column's second-grade twin beside it — a graded line's own, a
       section's sums, "Same" on a row that reads the same in both; the same width, block and tint as its first */
    if (!splitsByGrade(grades, key)) return one
    return (
      <Fragment key={key}>
        {one}
        <div role="cell" className={cls} style={st} data-col={`${key}2`} data-grade="2" {...decoProps(d && { ...d, split: false })}>   {/* the block's rule stays before the first of the pair */}
          {locked ? <LockedSecond k={key} item={item} /> : <SecondCell k={key} item={item} all={all} onPatch={patch} onNote={h.onNote} built={built} />}
        </div>
      </Fragment>
    )
  }
  /* (wave C — item 1) the row's second-grade total: a graded line's (its parts' in that grade, for a built-up line), a section's sum in that grade */
  const total2 = grades.offer ? (isGroup ? groupTotals(grades.all2, item.id).totalMinor : grades.second.has(item.id) && (hasSecond(item) || built) ? lineTotalMinor(grades.second.get(item.id)!) : null) : null
  const graded2 = !!grades.offer && (isGroup ? sectionGraded(all, item.id) : total2 !== null && (hasSecond(item) || total2 !== lineTotalMinor(item)))
  /* (Cut 9 2026-11-07 — brief: "the grade's own columns write the grade's own price") a graded line's second Total takes typing as its first does, into that grade's price */
  const total2Text = <span className={styles.total} data-grade-total="2">{money2(total2 ?? 0)}</span>
  const total2Body = grades.offer ? (!graded2 ? <SameCell /> : isGroup ? total2Text : figBlock ? <FigureRest why={figBlock}>{total2Text}</FigureRest>
    : <TypedFigure minor={total2 ?? 0} onCommit={(v) => cost.onFigure(item, 'total', v, 2)} onEmpty={() => cost.onFigure(item, 'total', null, 2)} ariaLabel={`${gradeName(grades.offer, 2)} total of ${item.name || 'the line'}`}>{total2Text}</TypedFigure>) : null

  const total = isGroup ? sums!.totalMinor : lineTotalMinor(item)   // (item 3) a built-up line's: its parts' total (rolled up by the table)
  /* (Cut 9 2026-11-07 — 1.0's 26ac2fb6d · 386f3fa28, "Spaces' SGD" — 2.0's Total is already before GST) typing it sets the unit price that makes it, the quantity and the line's discount held; the
     markup absorbs the change, as when the Unit price is typed. A variation order's omission keeps its minus. */
  const totalFigure = (text: ReactNode) => (isGroup ? text : figBlock ? <FigureRest why={figBlock}>{text}</FigureRest>
    : <TypedFigure minor={total} signed={item.qty < 0} onCommit={(v) => cost.onFigure(item, 'total', v)} onEmpty={() => cost.onFigure(item, 'total', null)} ariaLabel={`Total of ${item.name || 'the line'}`}>{text}</TypedFigure>)
  /* its fill corner, as a column's; a section's and a read-only figure's have none; the touch grid's Total is the press that opens the pane */
  const totalFills = !isGroup && !figBlock && !h.onOpenLine
  const totalHandle = totalFills ? <span className={styles.fillHandle} data-fill-handle aria-hidden onPointerDown={(e) => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); onFillStart(TOTAL_COL, item.id) }} /> : null
  const totalMarks = { 'data-fill': (inFill && (fillCols ? fillCols.has(TOTAL_COL) : fillCol === TOTAL_COL)) || undefined, 'data-run': runCols?.has(TOTAL_COL) || undefined, 'data-run-end': runEnd === TOTAL_COL || undefined }
  /* the row's amount: in the frozen Total at the right, or (item 6a, split) the Total at the end of the client's block */
  const totalBody = h.onOpenLine ? (
          /* (P-07) on the touch grid the amount is the press that opens the rest of the line in the pane (the name, the words, cost and
             markup, the labels…); the words a line prints in place of its amount stay in the pane's own row */
          <button type="button" className={styles.totalOpen} data-testid="total-open" aria-label={`Open ${item.name || (isGroup ? 'section' : 'item')} — every field`} onClick={() => h.onOpenLine?.(item)}>
            <span className={styles.total} data-struck={fromSection ? '' : undefined}>{word && item.printAs !== 'behalf' ? word : money2(total)}</span>
          </button>
        ) : fromSection ? (
          /* (S44I — M17) a line in a section that prints a word: its figure stays the studio's, struck — the section's word stands for it */
          <Tooltip label={`In “${fromSection.name}”, which prints “${printAsWord(fromSection)}” — ${money2(total)} not counted`}>
            <span className={styles.totalWord} tabIndex={0} data-testid="line-under-word"><span className={styles.total} data-struck="">{money2(total)}</span><span className={styles.totalUnder}>{printAsWord(fromSection)}</span></span>
          </Tooltip>
        ) : word && item.printAs !== 'behalf' ? (
          /* (REG-555) The word the client reads stands where the amount would; the line's own figure stays under it for the studio —
             struck through, as it leaves the totals (REG-623: "S$1,950.00 · not counted" needed 160 px of the cell's 100 and lost its
             start; the words moved to the tooltip). */
          <Tooltip label={`Prints “${word}” — ${money2(total)} not counted`}>
            <span className={styles.totalWord} tabIndex={0}><span className={styles.total}>{word}</span><span className={styles.totalUnder} data-struck="">{money2(total)}</span></span>
          </Tooltip>
        ) : isGroup && item.printAsText ? (
          /* (REG-576) The sub-total's label with its cue — a bare word read as a stray. */
          <span className={styles.totalWord}><span className={styles.total}>{money2(total)}</span><span className={styles.totalUnder}>prints “{item.printAsText}”</span></span>
        ) : item.printAs === 'behalf' ? (
          /* The name's tag already says On behalf; the cell keeps what differs — no GST on it. */
          <span className={styles.totalWord}>{totalFigure(<span className={styles.total}>{money2(total)}</span>)}<span className={styles.totalUnder}>no GST</span></span>
        ) : totalFigure(<span className={styles.total} data-built={built || undefined}>{money2(total)}</span>)
  return (
    <div className={styles.row} role="row" data-item-id={item.id} data-density={density} data-group={item.kind === 'group' || undefined} data-change={!isGroup && change ? change.kind : undefined} data-child={child || undefined} data-depth={depth || undefined} data-selected={selected || undefined}
         data-part={isPartRow || undefined} data-sub-line={(!!lineAbove && !isPartRow) || undefined} data-built={built || undefined} data-holds={holds || undefined}
         data-highlight={hl ? HIGHLIGHT_KIND[hl] : undefined} style={hl || dragStyle ? ({ ...(hl ? { '--hl': brandColors[hl] } : {}), ...dragStyle } as CSSProperties) : undefined}
         data-active={editing || menu === 'unit' || menu === 'room' || menu === 'category' || menu === 'section' || menu === 'vendor' || undefined}
         data-dragging={dragging || undefined} data-drop-depth={dropDepth ?? undefined} data-shift={shift ? '' : undefined} data-fresh={fresh || undefined} data-full={showFull || undefined}
         data-carried={carried || undefined} data-drop-into={dropInto || undefined} data-chained={chained || undefined}
         onFocusCapture={onFocusCapture} onBlurCapture={onBlurCapture}
         onPointerMove={(e) => {
           const el = e.currentTarget, r = el.getBoundingClientRect()
           el.style.setProperty('--ix', `${Math.round(e.clientX - r.left)}px`)
           /* (REG-2536) the edge + shows only while the pointer is on the row's bottom line — its last 8px, or on the + hanging under it */
           if (r.bottom - e.clientY <= EDGE_NEAR) el.dataset.edgeNear = ''; else delete el.dataset.edgeNear
         }}
         onPointerLeave={(e) => { delete e.currentTarget.dataset.edgeNear }}>
      {/* (REG-527, owner 2026-09-18) A + on the row's bottom edge that follows the pointer, so adding a line below never means
          travelling to the leading +. Bottom only (owner: "remove the top one"). Hover only — a finger keeps the leading + and the kebab. */}
      {locked ? null : <><Tooltip label="Add item below"><button type="button" className={styles.edgeAdd} data-edge="bottom" aria-label={`Add item below ${item.name}`} tabIndex={-1} onClick={() => h.onInsertBelow(item)}><Icon name="add" size={16} /></button></Tooltip>
      <span className={styles.edgeLine} data-edge="bottom" aria-hidden /></>}
      <div role="cell" className={`${styles.cell} ${styles.colSel}`}>
        {/* (card c06, the drawing) no handle, no + on a confirmed or signed quote — the checkbox stays (Copy) */}
        {locked ? <span className={styles.lockGap} aria-hidden /> : <>
        <Tooltip label={sortRule ?? 'Drag to reorder'}>
          {/* (REG-571) The pointer drag starts here — a finger lifts a row too. (Cut 8 — c3) While the Items are sorted it says why nothing moves. */}
          <button type="button" className={styles.handle} aria-label={sortRule ? `${sortRule} — ${item.name}` : `Drag to reorder ${item.name}`} data-sorted={sortRule ? '' : undefined} onPointerDown={(e) => h.onDragPointerDown(item.id, e)}>
            <Icon name="drag_indicator" size={20} weight={300} />
          </button>
        </Tooltip>
        {/* (REG-2533 — reverses REG-441's one press and the prototype review's C3) the + opens ⋮'s Add Item list: Above · Below (a section:
            At the top) · Several… · From Price book… · Paste lines… — words and glyphs since REG-2534 */}
        <Tooltip label="Add items" disabled={menu === 'add'}>
          <button ref={plusRef} type="button" className={styles.plus} aria-label={`Add items near ${item.name}`} aria-haspopup="menu" aria-expanded={menu === 'add'} onClick={() => toggle('add')}>
            <Icon name="add" size={20} weight={300} />
          </button>
        </Tooltip>
        <RowMenu addOnly open={menu === 'add'} anchor={plusRef} item={item} groups={groups} all={all} selectedCount={selected ? selectedCount : 1} brandColors={brandColors}
                 onClose={() => setMenu(null)} onAction={(a) => h.onMenu(item, a)} onChooseGroup={(g) => h.onChooseGroup(item, g)}
                 onPrintAs={(v) => h.onPrintAs(item, v)} onHighlight={(v) => h.onHighlight(item, v)} onAddSeveral={(n, where) => h.onAddSeveral(item, n, where)} />
        </>}
        {/* The DS Checkbox reports the next state, not the event, so Shift is read off the press on its way in (the Tasks table's rule). */}
        <span className={styles.check} onClickCapture={(e) => { shiftHeld.current = e.shiftKey }} onKeyDownCapture={(e) => { shiftHeld.current = e.shiftKey }}>
          <Checkbox isSelected={selected} onChange={(on: boolean) => h.onSelect(item.id, on, shiftHeld.current)} aria-label={`Select ${item.name}`} />
        </span>
      </div>
      {details.autonumber && !touchGrid ? <div role="cell" className={`${styles.cell} ${styles.colNum}`}>{noNumber === 'part' ? <Tooltip label={NO_NUMBER_WHY.part}><span className={styles.partMark} data-testid="part-mark" tabIndex={0}>part</span></Tooltip> : noNumber === 'sub' ? null : noNumber ? <Tooltip label={NO_NUMBER_WHY[noNumber]}><span className={styles.muted} aria-label="No number" tabIndex={0}>–</span></Tooltip> : number}</div> : null}   {/* (items 3 · 4) "part" where the number stands — the proposal's drawing; a sub-line, nothing */}
      <RevisionCell change={isGroup ? null : change} unit={item.unit} />
      <div role="cell" className={`${styles.cell} ${styles.colItem}`} style={colW.item ? { width: colW.item } : undefined}>
        {/* (S44I, B11 — call C1 as recommended, his ask 2026-10-15; REVERSES REG-457 / REG-440's child half) a section keeps its 4px bar and its
            band; its lines sit on white and the tree's guides say whose they are */}
        {tree ? <Guides tree={tree} /> : null}
        {/* (P-07) the number rides in the Item cell on the touch grid — on its own line, so no whitespace text node reaches the desktop's cell */}
        {touchGrid && details.autonumber && number ? <span className={styles.numInline} data-testid="num-inline">{number}</span> : null}
        {count ? <span className={styles.liftCount} data-testid="lift-count"><MetaChip>{count} lines</MetaChip></span> : null}
        {holds ? (
          /* (items 3 · 4) a line that holds lines folds them, as a section does — its fold leads the row, over the guide its rows hang from */
          <Tooltip label={item.collapsed ? 'Expand' : 'Collapse'}>
            <button type="button" className={styles.fold} data-folded={item.collapsed || undefined} data-testid="line-fold" aria-label={item.collapsed ? `Expand ${item.name}` : `Collapse ${item.name}`} aria-expanded={!item.collapsed} onClick={() => patch({ collapsed: !item.collapsed })}>
              <Icon name="keyboard_arrow_down" size={20} />
            </button>
          </Tooltip>
        ) : null}
        {/* (Dane UAT 6.11, g-photowell) A section or sub-section never prints a picture (slices.tsx prints line photos only) — no well on its
            row, so its name has the room; a line keeps the mock's well (1260:31253), as the phone's cards already do. (REG-7801, the mock wins)
            Every line, with a photo or without: Dane's round (0fde7483) drew it only with a photo, and the line lost its "Image for…" door. */}
        {details.images && !isGroup && locked ? (
          /* (card c06) the line's picture as it stands — no Upload, no icon to pick */
          <span className={styles.thumbBtn} data-locked="">
            <span className={styles.thumb} data-empty={item.thumb || kind ? undefined : ''}>
              {item.thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.thumb} alt="" />
              ) : kind ? <Icon name={ITEM_KIND_ICON[kind]} size={24} weight={300} /> : null}
            </span>
          </span>
        ) : details.images && !isGroup ? (
          <Tooltip label="Image" disabled={menu === 'thumb'}>
            <button ref={thumbRef} type="button" className={styles.thumbBtn} aria-haspopup="menu" aria-expanded={menu === 'thumb'} aria-label={`Image for ${item.name}`} onClick={() => toggle('thumb')}>
              <span className={styles.thumb} data-empty={item.thumb || kind ? undefined : ''}>
                {item.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.thumb} alt="" />
                ) : kind ? <Icon name={ITEM_KIND_ICON[kind]} size={24} weight={300} /> : <Icon name="add_photo_alternate" size={20} weight={300} />}
              </span>
              {item.thumb && item.thumbCount > 1 ? <span className={styles.badge}>1/{item.thumbCount}</span> : null}
            </button>
          </Tooltip>
        ) : null}
        {isGroup ? null : <ThumbMenu open={menu === 'thumb'} anchor={details.images ? thumbRef : kebabRef} icon={kind} onClose={() => setMenu(null)}
                   onUpload={() => h.onUploadImage(item)} onIcon={(k) => patch({ icon: k, thumb: null, thumbCount: 0 })} onRemove={item.thumb ? () => h.onRemoveImage(item) : undefined} />}
        {isGroup ? (
          /* (REG-2526, the team's sections prototype) the fold leads the row, pointing down while open and turned −90° when folded */
          <Tooltip label={item.collapsed ? 'Expand section' : 'Collapse section'}>
            <button type="button" className={styles.fold} data-folded={item.collapsed || undefined} aria-label={item.collapsed ? `Expand ${item.name}` : `Collapse ${item.name}`} aria-expanded={!item.collapsed} onClick={() => patch({ collapsed: !item.collapsed })}>
              <Icon name="keyboard_arrow_down" size={20} />
            </button>
          </Tooltip>
        ) : null}
        <div className={styles.itemText}>
          {/* The name is text-wide; a press on the row's remaining width still lands the caret in it. */}
          <div className={styles.nameRow} onClick={(e) => { if (e.target === e.currentTarget) { if (richName) setDescOpen(true); else nameRef.current?.focus() } }}>
            {richName ? (
              /* (S44I — call C2) the name as it prints — its emphasis, its breaks, its kit colour — opening Words on this line */
              locked ? <span className={styles.nameRich} data-testid="name-rich" dangerouslySetInnerHTML={{ __html: nameShown }} /> : <button type="button" className={styles.nameRich} data-testid="name-rich" aria-label={`${item.name} — edit the words on this line`} onClick={() => setDescOpen(true)} dangerouslySetInnerHTML={{ __html: nameShown }} />
            ) : (
              <TextCell value={item.name} kind="name" inputRef={nameRef} placeholder={isGroup ? (depth ? 'New sub-section' : 'New section') : 'Type item name'} tidy={capitalFirst} onCommit={(v) => patch({ name: v })} ariaLabel={isGroup ? 'Section name' : isPartRow ? 'Part name' : 'Item name'} readOnly={locked}
                        onEscape={chained ? (v) => h.onChainKey(item, 'escape', v) : undefined}
                        suggest={isGroup && labels.trades.length ? { title: 'Your trades', help: 'Its lines file under this trade', options: (typed) => tradesFor(labels.trades, typed, item.name), onPick: (t) => h.onTradePick(item, t) } : undefined} />
            )}
            {isGroup ? <SectionNoteMark item={item} /> : null}   {/* (SN — Yash's INV-115, REG-5084) beside the name while it holds a note of its own */}
            {isGroup ? <SectionPictureMark item={item} /> : null}   {/* (Urban Home's sheet 2026-11-21 — UHD-154) …and its picture, while it holds one */}
            {isGroup ? <span className={styles.groupTag}><Tag appearance="outlined" color="blue">{depth ? 'Sub-section' : 'Section'}</Tag></span> : null}   {/* (REG-567) the mock's "Group" reads "Section", as the templates say · (the restore 2026-10-31, R-177) back on every section row */}
            {isGroup && grades.offer && sectionGraded(all, item.id) ? <span className={styles.groupTag} data-testid="section-graded"><Tooltip label={`Its graded lines carry ${aGrade(grades.offer.names[0])} ${grades.offer.names[0]} and ${aGrade(grades.offer.names[1])} ${grades.offer.names[1]} price`}><span tabIndex={0}><Tag appearance="outlined">Two grades</Tag></span></Tooltip></span> : null}   {/* (UAT round 2026-11-01, wave C — item 1) the drawing's tag on the graded band */}
            {isGroup && item.pricedAfter ? <span className={styles.groupTag} data-testid="priced-after"><Tooltip label="Priced after the contract — out of the quote’s total and its payment split; printed after the items as an estimate"><span tabIndex={0}><Tag appearance="outlined" color="yellow">Priced after</Tag></span></Tooltip></span> : null}   {/* (S44T — call C1) */}
            {isGroup && item.printOneLine ? <span className={styles.groupTag}><Tooltip label="Prints for the client as one line — the section’s name and its total. The lines stay yours."><span><Tag appearance="outlined">One line</Tag></span></Tooltip></span> : null}   {/* (REG-585) */}
            {word ? <span className={styles.groupTag} data-testid={isGroup ? 'section-word' : undefined}><Tooltip label={item.printAs === 'behalf' ? 'Paid on the client’s behalf — counts, no GST' : isGroup ? `Prints “${word}” in place of its amount — its lines print no amounts and aren’t counted` : `Prints “${word}” in place of the amount — not counted`}><span><Tag appearance="outlined">{word}</Tag></span></Tooltip></span> : null}   {/* (REG-555) · (S44I — M17) a section's word */}
            {built ? <span className={styles.groupTag} data-testid="parts-tag"><Tooltip label={PARTS_RULE}><span tabIndex={0}><Tag appearance="outlined">{partRows.length === 1 ? '1 part' : `${partRows.length} parts`}</Tag></span></Tooltip></span> : null}   {/* (item 3) the drawing's chip */}
            {!isGroup && item.printAs === 'package' ? <span className={styles.groupTag} data-testid="package-tag"><Tooltip label="Prints as a package — its description as the scope, then its total in a box; counted"><span><Tag appearance="outlined">Package</Tag></span></Tooltip></span> : null}   {/* (UAT row 521, wave A) */}
            {!isGroup && item.optional ? <span className={styles.groupTag}><Tag appearance="outlined">Optional</Tag></span> : null}   {/* (REG-492) */}
            {!isGroup && item.optional && item.clientChoice ? <span className={styles.groupTag} data-testid="client-choice"><Tooltip label={item.clientChoice === 'want' ? 'Ticked on the confirmation link — clear its Optional mark to add it to the totals' : 'Left unticked on the confirmation link'}><span><Tag appearance="outlined" color={item.clientChoice === 'want' ? 'green' : undefined}>{item.clientChoice === 'want' ? 'Client wants it' : 'Client said no'}</Tag></span></Tooltip></span> : null}   {/* (REG-626, parity Q-32) */}
            {isGroup ? null : <TierMark item={item} className={styles.groupTag} />}   {/* (Cut 8 — Yash's INV-111) Tier price · Own price */}
            {under ? <span className={styles.groupTag} data-testid="below-cost"><Tooltip label={`Sells for ${money2(lineTotalMinor(item))}, costs ${money2(lineCostMinor(item))} — ${money2(lineCostMinor(item) - lineTotalMinor(item))} under its cost`}><span><Tag appearance="outlined" color="red">Below cost</Tag></span></Tooltip></span> : null}   {/* (REG-623) */}
            {!isGroup && change && touchGrid ? <span className={styles.groupTag}><RevisionTags change={change} unit={item.unit} /></span> : null}   {/* (UX audit Q10) · (UAT round 2026-11-01, wave A — item 5) the desk's tags stand in the Revision column; the touch grid keeps them here */}
            {!isGroup && comments > 0 ? <Tooltip label={`${comments} ${comments === 1 ? 'comment' : 'comments'} — open the thread`}><button type="button" className={styles.commentCount} data-testid="line-comment-count" aria-label={`${comments} ${comments === 1 ? 'comment' : 'comments'} on ${item.name}`} onClick={() => h.onComments(item)}><Icon name="comment" size={16} weight={300} />{comments}</button></Tooltip> : null}   {/* (REG-627) */}
            {isGroup && childCount > 0 ? <span className={styles.groupCount} data-testid={shownOf !== null ? 'rev-shown-of' : undefined}>{shownOf !== null ? `${shownOf} of ${childCount} ${childCount === 1 ? 'line' : 'lines'} shown` : `${childCount} ${childCount === 1 ? 'item' : 'items'}`}</span> : null}   {/* (item 5, row 570) one revision's lines: "1 of 5 lines shown" */}   {/* (REG-463) only once the group holds something */}   {/* a word, not a glyph nobody could read (owner 2026-09-16, REG-445) */}
            {(child || vis !== 'visible') && !isPartRow && locked ? (
              /* (card c06) what the client sees of the line, as it stands — the eye reads, no menu */
              <Tooltip label={`Client visibility: ${vis}`}><span className={styles.eye} tabIndex={0} aria-label={`Client visibility: ${vis}`}><Icon name={vis === 'hidden' ? 'visibility_off' : 'visibility'} size={20} weight={300} fill /></span></Tooltip>
            ) : (child || vis !== 'visible') && !isPartRow ? (   /* (sweep S1) a top-level line that isn't fully shown keeps its eye too — its state and the way back · (item 3) a part never reaches the client: no eye */
              <>
                <Tooltip label="Client visibility" disabled={menu === 'vis'}>
                  <button ref={eyeRef} type="button" className={styles.eye} aria-haspopup="menu" aria-expanded={menu === 'vis'} aria-label={`Client visibility: ${vis}`} onClick={() => toggle('vis')}>
                    <Icon name={vis === 'hidden' ? 'visibility_off' : 'visibility'} size={20} weight={300} fill />
                  </button>
                </Tooltip>
                <VisibilityMenu open={menu === 'vis'} anchor={eyeRef} value={vis} onClose={() => setMenu(null)} onPick={(v) => patch({ visibility: v })} />
              </>
            ) : null}
          </div>
          {revMoves ? <span className={styles.desc} data-testid="rev-moves">{revMoves}</span> : chained ? (   /* (item 5, row 570) one revision shown: what moved on the line, in its description's place */
            /* (S44I, B10 — call C4 as recommended) while a line an add press just made holds the caret: Enter adds another, Esc finishes */
            <span className={styles.chainHint} data-testid="chain-hint"><Keys spec="enter" /> adds another · <Keys spec="esc" /> to finish</span>
          ) : !details.description || (isGroup && !rich && !item.description) ? null : locked ? (
            /* (card c06) the line's words as they stand; Show full content opens them whole */
            (rich ? htmlToPlain(item.descriptionHtml!) : item.description) ? <span className={styles.desc} data-full={showFull || undefined} data-testid="desc-locked">{rich ? htmlToPlain(item.descriptionHtml!) : item.description}</span> : null
          ) : showFull || rich ? (   /* (REG-2526) a section without a note shows none — ⋮ › Section note… adds one */
            /* (REG-557) A formatted description shows its plain text (bullets kept) and opens the editor on a press — the one-line box cannot hold the formatting. */
            <button type="button" className={`${styles.desc} ${styles.descBtn}`} data-rich={rich || undefined} data-full={showFull || undefined} onClick={() => setDescOpen(true)}>{(rich ? htmlToPlain(item.descriptionHtml!) : item.description) || (rich && /<img\b/i.test(item.descriptionHtml!) ? 'A picture' : 'Add a description')}</button>
          ) : (
            <>
              {/* At rest the description is text clamped to the density's lines (1260:31372: the base state is two); while the
                  row is active it is the 24px field (1271:40867) — the stylesheet swaps the two on :focus-within. */}
              {/* A press on the text opens its field: the row goes active first (the field is hidden at rest), then takes the caret. */}
              <span className={styles.descText} data-placeholder={item.description ? undefined : ''} aria-hidden
                    onMouseDown={(e) => { e.preventDefault(); setEditing(true); requestAnimationFrame(() => descRef.current?.focus()) }}>
                {item.description || 'Add a description'}
              </span>
              <TextCell value={item.description ?? ''} kind="desc" tidy={capitalFirst} inputRef={descRef} placeholder="Add a description" onCommit={(v) => patch({ description: v })} ariaLabel="Description" />
            </>
          )}
          {!isGroup && details.description && !chained && !locked ? (
            /* (owner 2026-09-17, REG-478) The icon alone, hanging under the description box's right end as the ✕ / ✓ pair does
               (REG-472) — the mock's chip carried the word (1271:40880). mousedown swallowed: the box keeps its focus, so the
               row stays active through the press (the button only shows on an active row). */
            <Tooltip label="Expand">
              <button type="button" className={styles.expand} data-expand aria-label="Expand description" onMouseDown={(e) => e.preventDefault()} onClick={() => setDescOpen(true)}>
                <Icon name="expand_content" size={20} className={styles.expandGlyph} />
              </button>
            </Tooltip>
          ) : null}
        </div>
        {/* Expand = the S 400 modal with a bigger box (REG-444) — the in-house rich editor since REG-557 (bullets · numbers · bold · underline);
            Save writes through the row's patch, so it autosaves and undoes like a cell. A section's dialog edits its note under the band. */}
        <DescriptionDialog open={descOpen} name={item.name} nameHtml={item.nameHtml} kind={isGroup ? 'section' : 'item'} value={item.description ?? ''} html={item.descriptionHtml} onClose={() => setDescOpen(false)} tradeNote={isGroup ? labels.tradeNotes?.[item.name.trim().toLowerCase()] : undefined} line={{ priceBookItemId: item.priceBookItemId, category: item.category }} brandColors={brandColors}
                           tradeNoteHtml={noteDialog.tradeNoteHtml} onClear={noteDialog.onClear} onSave={noteDialog.onSave ?? ((p) => patch(p))} />
      </div>
      {(layout?.split ? layout.split.client : columns).map(cell)}
      {/* (UAT round 2026-11-01 — item 6a, the proposal's drawing) split: the Total ends the client's block, the internal block follows, the row's ⋮
          stays frozen at the right edge */}
      {layout?.split ? <div role="cell" className={`${styles.cell} ${styles.colTotalIn}`} data-below={under || undefined} data-col="total" data-grade={grades.offer ? '1' : undefined} style={decoStyle(layout.deco('total'), colW.total ? { width: colW.total } : undefined)} {...decoProps(layout.deco('total'))} {...totalMarks}>{totalBody}{totalHandle}</div> : null}
      {layout?.split && grades.offer ? <div role="cell" className={`${styles.cell} ${styles.colTotalIn}`} data-col="total2" data-grade="2" style={decoStyle(layout.deco('total'), colW.total ? { width: colW.total } : undefined)} {...decoProps(layout.deco('total'))}>{total2Body}</div> : null}   {/* (wave C — item 1) */}
      {layout?.split ? layout.split.internal.map(cell) : null}
      <div role="cell" className={`${styles.cell} ${styles.colAdd}`} {...decoProps(layout?.deco('add'))} />
      {/* (Dane UAT 6.15, g-expanded) A line selling under its cost: its Unit Price and Total figures turn the error red beside the tag (REG-623) —
          only while the Cost column is on, as the tag. */}
      <div role="cell" className={`${styles.cell} ${styles.colTotal}`} data-below={(under && !layout?.split) || undefined} data-actions={layout?.split ? '' : undefined} data-grades={!layout?.split && grades.offer ? '' : undefined} data-col={layout?.split || grades.offer ? undefined : 'total'} {...(layout?.split ? {} : totalMarks)}>
        {layout?.split ? null : grades.offer ? <span className={styles.gradeTotals}><span data-grade="1" data-col="total">{totalBody}</span><span data-grade="2" data-col="total2">{total2Body}</span></span> : totalBody}   {/* (wave C — item 1) the frozen Total holds both grades side by side */}
        {layout?.split ? null : totalHandle}
        <span ref={kebabRef} className={styles.kebab} data-open={menu === 'row' || undefined}>
          <Tooltip label="More options" disabled={menu === 'row'}>
            <span className={styles.float}>
              <IconButton icon="more_vert" label={`More options for ${item.name}`} variant="primary" aria-haspopup="menu" aria-expanded={menu === 'row'} onClick={() => toggle('row')} />
            </span>
          </Tooltip>
        </span>
        <RowMenu open={menu === 'row'} anchor={kebabRef} item={item} groups={groups} all={all} selectedCount={selected ? selectedCount : 1} brandColors={brandColors} compact={touchGrid}
                 onClose={() => setMenu(null)} onAction={(a) => { if (a === 'description') setDescOpen(true); else if (a === 'image') setMenu('thumb'); else if (a === 'edit') h.onOpenLine?.(item); else if (a === 'editAll') h.onEditAll?.(item); else h.onMenu(item, a) }} onChooseGroup={(g) => h.onChooseGroup(item, g)}
                 onPrintAs={(v) => h.onPrintAs(item, v)} onHighlight={(v) => h.onHighlight(item, v)} onAddSeveral={(n, where) => h.onAddSeveral(item, n, where)} />
      </div>
    </div>
  )
}

/** (S44I — row 290) The studio's trades that fit a section's name as it is typed: all of them while it still says New section (a new one —
    its words selected, REG-573), else those holding what is typed; never the name it already has. */
function tradesFor(trades: string[], typed: string, current: string): string[] {
  const t = typed.trim().toLowerCase()
  const fresh = /^new (sub-)?section$/i.test(t || current.trim())
  return trades.filter((x) => x.toLowerCase() !== t && (fresh || (t !== '' && x.toLowerCase().includes(t)))).slice(0, 8)
}

/** (REG-2536) How close to a row's bottom line, in px, the pointer brings up the edge +. */
const EDGE_NEAR = 8

/** (S44I — row 308) Why the # cell is empty: the print passes over the row too. */
const NO_NUMBER_WHY = {
  skip: 'No number — the numbering skips this line',
  hidden: 'Hidden from the client — the numbering passes over it, as the print does',
  empty: 'No number while it’s empty — the print leaves out an empty sub-section',
  /* (UAT round 2026-11-01 — items 3 · 4, REG-3916) (invented copy) */
  part: 'A part of the line above — never printed; the line’s price is its parts’ sum',
  sub: 'Prints under the line above, without a number',
} as const
/** (Cut 9 2026-11-07) A Total or a Profit that reads only here: the figure as it was, and why, in the house tooltip — a hover, a keyboard focus, a finger's tap. */
function FigureRest({ why, children }: { why: string; children: ReactNode }) {
  return <Tooltip label={why}><span className={styles.figureRest} tabIndex={0} data-testid="figure-rest">{children}</span></Tooltip>
}
/** (item 3) A built-up line's figure in a cost / markup / unit price cell: its parts' sums per unit, with the drawing's "from parts" under it. */
function FromParts({ text, count }: { text: string; count: number }) {
  return (
    <Tooltip label={`${PARTS_RULE} · ${count === 1 ? '1 part' : `${count} parts`}`}>
      <span className={styles.fromParts} data-testid="from-parts" tabIndex={0}><span>{text}</span><span className={styles.fromPartsWord}>from parts</span></span>
    </Tooltip>
  )
}

/** (S44I, B11 — the team's sections prototype, Branches) The tree in a row's ITEM cell: a line through each ancestor whose branch runs on, this
    row's tee or (the last child) elbow, and an open section's stem down to its first row. Drawn only — never read aloud. */
export function Guides({ tree }: { tree: Tree }) {
  const level = tree.guides.length + 1
  return (
    <span className={styles.guides} aria-hidden data-guides="">
      {tree.guides.map((on, k) => (on ? <span key={k} className={styles.gPass} data-level={k + 1} /> : null))}
      {tree.branch ? <span className={styles.gBranch} data-level={level} data-branch={tree.branch} /> : null}
      {tree.branch === 'tee' ? <span className={styles.gPass} data-level={level} data-own="" /> : null}
      {tree.stem ? <span className={styles.gStem} data-level={tree.branch ? level + 1 : 1} /> : null}
    </span>
  )
}

/**
 * (the pending calls build 2026-11-03 — card p1-c1, PLG's flat line discount; his "As recommended") A line's Discount: the Additional discount's own
 * % ▾ / S$ ▾ select, then its value — a % of the line (today's, the default), or S$ off the whole line. Switching keeps the line's total as it is
 * (the discount it gives, said the other way); typing then sets it. (card c02-r175) The default — nothing off — reads in the grey of "None".
 */
function DiscountCell({ item, onPatch, locked = false }: { item: QuoteItem; onPatch: (p: ItemPatch) => void; locked?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  const amount = discountsAmount(item)
  const none = amount ? !(item.discountMinor > 0) : !(item.discountPct > 0)
  const choose = (m: 'pct' | 'amount') => {
    setOpen(false)
    if ((m === 'amount') === amount) return
    const gross = lineGrossMinor(item)
    if (m === 'amount') onPatch({ discountMode: 'amount', discountMinor: Math.max(0, Math.abs(gross) - Math.abs(lineTotalMinor(item))), discountPct: 0 })
    else onPatch({ discountMode: 'pct', discountPct: gross !== 0 ? Math.min(100, Math.round((item.discountMinor / Math.abs(gross)) * 10000) / 100) : 0, discountMinor: 0 })
  }
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, ''))
  if (locked) return <span className={none ? styles.muted : undefined} data-testid="discount-value">{amount ? (item.discountMinor / 100).toFixed(2) : `${fmt(item.discountPct)}%`}</span>
  return (
    <span className={styles.discCell}>
      <button ref={ref} type="button" className={`${sec.mini} ${sec.miniSelect}`} aria-haspopup="menu" aria-expanded={open} aria-label={`Discount unit of ${item.name}: ${amount ? 'S$' : '%'}`} data-testid="discount-mode" onClick={() => setOpen((o) => !o)}>
        {amount ? 'S$' : '%'}<Icon name="expand_more" size={16} />
      </button>
      {/* (REG-728) the standard 200, as the Additional discount's */}
      <PortalMenu open={open} anchor={ref} onClose={() => setOpen(false)} role="menu" width={MENU_WIDTH.standard} sheetTitle="Discount">
        <DropdownItem role="menuitemradio" checked={!amount} onSelect={() => choose('pct')}>%</DropdownItem>
        <DropdownItem role="menuitemradio" checked={amount} onSelect={() => choose('amount')}>S$</DropdownItem>
      </PortalMenu>
      {amount ? (
        /* the drawing's "S$200.00 off this line" */
        <Tooltip label={`${money2(item.discountMinor)} off this line`} disabled={none}>
          <span className={styles.discValue}><MoneyCell minor={item.discountMinor} bare muted={none} onCommit={(v) => onPatch({ discountMinor: Math.max(0, v) })} ariaLabel={`Discount of ${item.name} in S$`} /></span>
        </Tooltip>
      ) : <span className={styles.discValue}><NumberCell value={item.discountPct} suffix="%" max={100} muted={none} onCommit={(v) => onPatch({ discountPct: v })} ariaLabel={`Discount of ${item.name}`} /></span>}
    </span>
  )
}

/** (card c06) A graded line's second-grade figure on a confirmed or signed quote, as text. */
function LockedSecond({ k, item }: { k: ColumnKey; item: QuoteItem }) {
  const g = useItemsGrades()
  const two = g.second.get(item.id)
  if (!two || item.kind === 'group') return null
  if (k === 'cost') return <>{money2(two.costMinor)}</>
  if (k === 'markup') return <>{money2(two.markupMinor)}</>
  if (k === 'unitPrice') return <>{money2(two.costMinor + two.markupMinor)}</>
  return null
}
