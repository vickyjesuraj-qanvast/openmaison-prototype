'use client'

import { moduleLabel } from '@/lib/settings/modules'   // (One Settings 2026-11-28) the row's name in the studio's word (Quote rules · Quotation rules)
import { useTiers } from './tier-context'   // (Cut 8 — Yash's INV-111, REG-5300…)
import { takeTierHelp, takeTierLabel } from '@/lib/quotes/tiers'
import { usePlanLock } from '@/components/credits/credits-client'
import { ProTag } from '@/components/credits/pro-tag'
import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { SearchBar } from '@/components/ds'
import { CountStepper } from '@/components/om/count-stepper'
import field from '@/components/om/text-field.module.css'
import { BOOK_RULE, PERSONAL_SHORT, SECTION_RULE } from '@/lib/company/price-book-rules'
import { Icon } from '@/components/om/icon'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownDivider, DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import type { QuoteItem } from '@/lib/db/schema'
import { highlightLabel, highlightOptions, isHighlight, isPrintAs, ITEM_KINDS, ITEM_KIND_ICON, ITEM_KIND_LABEL, PRINT_AS, PRINT_AS_HELP, PRINT_AS_LABEL, printAsWord, VISIBILITIES, VISIBILITY_LABEL, type Highlight, type ItemKind, type PrintAs, type RowMenuAction, type Visibility } from '@/lib/quotes/items-model'
import { KitColorDoorItem } from '@/components/templates/kit-color-door'   // (pending calls 2026-11-03, v1-hex)
import { ancestorIds, GROUP_DEPTH_RULE, groupLevel, lineOf } from '@/lib/quotes/math'
import { holdsPicture, PICTURE_ADD, PICTURE_CHANGE, PICTURE_REMOVE } from '@/lib/quotes/section-picture'   // (Urban Home's sheet 2026-11-21 — UHD-154)
import { useVariation } from './variation-context'   // (S44T — call C1) a variation order has no work priced after the contract
import { lockRuleOf, useQuoteLock } from './lock-context'
import { TradeBucketContext } from './trade-bucket'   // (RBI1 — Yash's INV-110) a line's lump sum row
import { useLineSource } from './line-book'   // (RBI2 — Yash's INV-119) the names a line's source points at
import { sourceHead } from '@/lib/quotes/line-source'
import { bucketTradeOf } from '@/lib/quotes/trade-vendors'   // (the pending calls build 2026-11-03 — card c06) a confirmed or signed quote's line keeps three rows
import styles from './items-section.module.css'
import { useSortRule } from './items-sort'   // (Cut 8 — c3, Yash's INV-118)

type Anchor = RefObject<HTMLElement | null>

/**
 * A menu that drills down in place (the thumbnail menu's Use Icon, the row menu's Add / Move / Move to section) unmounts
 * the row that had focus, which used to strand keyboard focus on <body> (REG-417). Focus moves onto the new level's first
 * row whenever the level changes — the first open is left to the menu's own policy (components/om/surface.ts).
 */
export function useLevelFocus(level: unknown) {
  const ref = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    ref.current?.querySelector<HTMLElement>('[role="menuitem"], [role="menuitemradio"]')?.focus({ preventScroll: true })
  }, [level])
  return ref
}

/** Unit picker (1271:40890 "Add Unit Type"): the studio's unit types; "Clear unit" removes.
    (S44I — M9, UAT rows 350 · 325; as recommended, his ask 2026-10-15) The studio's OWN units (Settings › Quotes & pricing › Units, seeded with
    the seven it always had) and the units this quote's lines already carry. The menu opens on every unit and narrows as you type (the vendor
    menu's search box); a unit nobody listed is *Use “…”* — this line takes it, as a pasted unit always could. ↓ from the box steps into the
    rows, Enter takes the first match. */
export function UnitMenu({ open, anchor, value, units, onClose, onPick }: { open: boolean; anchor: Anchor; value: string | null; units: readonly string[]; onClose: () => void; onPick: (u: string | null) => void }) {
  const [query, setQuery] = useState('')
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) { setWasOpen(open); if (open) setQuery('') }   // every opening starts with an empty box (render-phase adjust)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const r = requestAnimationFrame(() => box.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(r)
  }, [open])
  const typed = query.trim()
  const list = [...new Map([...units, ...(value ? [value] : [])].map((u) => [u.toLowerCase(), u] as const)).values()]
  const matches = typed ? list.filter((u) => u.toLowerCase().includes(typed.toLowerCase())) : list
  const exact = typed ? list.find((u) => u.toLowerCase() === typed.toLowerCase()) : undefined
  const take = (u: string | null) => { onClose(); onPick(u) }
  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); box.current?.parentElement?.querySelector<HTMLElement>('[role="menuitem"], [role="menuitemradio"]')?.focus(); return }
    if (e.key === 'Home' || e.key === 'End') e.nativeEvent.stopImmediatePropagation()   // the caret's, not the menu's walk
  }
  const submit = () => { if (exact) take(exact); else if (matches[0]) take(matches[0]); else if (typed) take(typed.slice(0, 40)) }
  return (
    <PortalMenu open={open} anchor={anchor} onClose={onClose} role="menu" width={MENU_WIDTH.wide} sheetTitle="Unit" autoFocus={false}>
      <div ref={box} className={field.menuSearch} data-testid="unit-search">
        <SearchBar size="md" appearance="filled" placeholder="Search or type a unit" aria-label="Search units" value={query} onChange={setQuery} onKeyDown={onSearchKey} onSubmit={submit} />
      </div>
      {matches.map((u) => <DropdownItem key={u} role="menuitemradio" checked={u === value} onSelect={() => take(u)}>{u}</DropdownItem>)}
      {typed && !exact ? <DropdownItem onSelect={() => take(typed.slice(0, 40))} help={`For this line — your units are in Settings › ${moduleLabel('quotes')}`}><span className={styles.menuIcon}><Icon name="add" size={20} /></span>{`Use “${typed.slice(0, 40)}”`}</DropdownItem> : null}
      {value ? <><DropdownDivider /><DropdownItem onSelect={() => take(null)}>Clear unit</DropdownItem></> : null}
    </PortalMenu>
  )
}

/** A label picker (Room · Category · Section): the labels in use on this quote plus the ones the studio added; "Clear" removes. */
export function LabelMenu({ open, anchor, options, value, onClose, onPick, addLabel, onAdd, title }: {
  open: boolean; anchor: Anchor; options: string[]; value: string | null; onClose: () => void; onPick: (v: string | null) => void; addLabel: string; onAdd: () => void; title: string
}) {
  /* (REG-728) the standard 200 */
  return (
    <PortalMenu open={open} anchor={anchor} onClose={onClose} role="menu" width={MENU_WIDTH.standard} sheetTitle={title}>
      {options.map((o) => <DropdownItem key={o} role="menuitemradio" checked={o === value} onSelect={() => { onClose(); onPick(o) }}>{o}</DropdownItem>)}
      {options.length ? <DropdownDivider /> : null}
      <DropdownItem onSelect={() => { onClose(); onAdd() }}><span className={styles.menuIcon}><Icon name="add" size={20} /></span>{addLabel}</DropdownItem>
      {value ? <DropdownItem onSelect={() => { onClose(); onPick(null) }}>Clear</DropdownItem> : null}
    </PortalMenu>
  )
}

/** Client visibility (1271:40931): "Customize visibility for your client" over three radio rows. (REG-728) 240 on the scale, the
 *  instruction line in the menus' one style. */
export function VisibilityMenu({ open, anchor, value, onClose, onPick }: { open: boolean; anchor: Anchor; value: Visibility; onClose: () => void; onPick: (v: Visibility) => void }) {
  return (
    <PortalMenu open={open} anchor={anchor} onClose={onClose} role="menu" width={MENU_WIDTH.wide} sheetTitle="Client visibility">
      <div className={styles.menuHead}>Customise visibility for your client</div>
      {VISIBILITIES.map((v) => (
        <DropdownItem key={v} role="menuitemradio" checked={v === value} onSelect={() => { onClose(); onPick(v) }}>
          <span className={styles.menuIcon} data-on={v === value || undefined}><Icon name={v === value ? 'radio_button_checked' : 'radio_button_unchecked'} size={20} /></span>{VISIBILITY_LABEL[v]}
        </DropdownItem>
      ))}
    </PortalMenu>
  )
}

/**
 * Thumbnail menu (1271:41015): Upload Image › · Use Icon ›. The submenus open in place — the menu drills down and a "‹ Back" row returns (the
 * anchored menu has no side panels). (pending modules S04 — card held:quotes, "Upload Logo … Coming soon · 1.0 had neither · revisit: drop or
 * define") The mock's third row, Upload Logo, is dropped: a line's picture is Upload Image's, and nothing in 1.0 or 2.0 gave a line a logo.
 */
export function ThumbMenu({ open, anchor, icon, onClose, onUpload, onIcon, onRemove }: {
  open: boolean; anchor: Anchor; icon: ItemKind | null; onClose: () => void; onUpload: () => void; onIcon: (k: ItemKind) => void
  /** (Dane's Items round 2026-11-10) the line has a photo: Remove image takes it off, with Undo */
  onRemove?: () => void
}) {
  const [sub, setSub] = useState<'icons' | null>(null)
  const level = useLevelFocus(sub)
  const close = () => { setSub(null); onClose() }
  /* (REG-728) One width for both levels: the icon grid (3 × 52 + 2 × 8 + 24 = 196) fits the standard 200. */
  return (
    <PortalMenu open={open} anchor={anchor} onClose={close} role="menu" width={MENU_WIDTH.standard} sheetTitle="Image">
      <div ref={level}>
        {sub === 'icons' ? (
          <>
            <DropdownItem onSelect={() => setSub(null)}><span className={styles.menuIcon}><Icon name="chevron_left" size={20} /></span>Use icon</DropdownItem>
            <div className={styles.iconGrid} role="group" aria-label="Icons">
              {ITEM_KINDS.map((k) => (
                <button key={k} type="button" role="menuitemradio" aria-checked={k === icon} className={styles.iconTile} data-on={k === icon || undefined} aria-label={ITEM_KIND_LABEL[k]} title={ITEM_KIND_LABEL[k]}
                        onClick={() => { close(); onIcon(k) }}>
                  <Icon name={ITEM_KIND_ICON[k]} size={24} />
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <DropdownItem onSelect={() => { close(); onUpload() }}>Upload image<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span></DropdownItem>
            <DropdownItem submenu onSelect={() => setSub('icons')}>Use icon<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span></DropdownItem>
            {onRemove ? <><DropdownDivider /><DropdownItem tone="danger" onSelect={() => { close(); onRemove() }} testId="thumb-remove">Remove image</DropdownItem></> : null}   {/* (Dane's Items round 2026-11-10, invented copy) */}
          </>
        )}
      </div>
    </PortalMenu>
  )
}

/**
 * The hovered row's kebab (reference screenshot, owner 2026-09-11; Create Document(s) dropped — REG-410):
 * Save to My Items (REG-653: or, on a line from an item, Update the item from this line · Save as a new item) · Duplicate · Copy Name · Section with n item(s) · ─ · Show Full Content · Mark as Optional · Print as › ·
 * Highlight › · Skip the number · ─ · Add Item › · Move Item › · Move to section › · ─ · Remove. A section's row trades the line-only
 * rows for Save section to My Sections · Label the sub-total… · Ungroup. Submenus drill down in place with a "‹" row back.
 * (Round 1 of the testers' asks: Print as REG-555 · Highlight REG-556 · Skip the number / Ungroup / sub-sections REG-558 ·
 * Save section REG-566 · "Section" for the mock's "Group" REG-567.)
 */
/** (REG-652, price book parity Q-03) Whether the viewer changes the price book — the row menu's saves read it. (REG-653, Q-09) And the
    My Items entry a line came from, while it is still in the book. */
export const BookRuleContext = createContext<{ runsBook: boolean; bookItem: (id: string | null) => { name: string; /** (UAT round 2026-11-01, row 551) a personal item is its maker's to update */ status?: string } | null }>({ runsBook: true, bookItem: () => null })
/** (S44I, B8) The ticked rows — the row menu's *Section with n items* reads what it would make of them. */
export const SelectedContext = createContext<ReadonlySet<string>>(new Set())
export function RowMenu({ open, anchor, item, groups, all, selectedCount: _selectedCount, brandColors, onClose, onAction, onChooseGroup, onPrintAs, onHighlight, onAddSeveral, compact = false, addOnly = false }: {
  open: boolean; anchor: Anchor; item: QuoteItem; groups: QuoteItem[]; all: QuoteItem[]; selectedCount: number
  /** The brand kit's colours by key — the Highlight swatches follow the kit (REG-556). */
  brandColors: Record<string, string>
  onClose: () => void; onAction: (a: RowMenuAction) => void; onChooseGroup: (groupId: string | null) => void
  onPrintAs: (v: PrintAs | null) => void; onHighlight: (v: Highlight | null) => void
  /** (S44I, B5) Add Item › Several…: n blank lines above or below (a section: at its top). */
  onAddSeveral: (n: number, where: 'above' | 'below') => void
  /** (Quotes on the move — P-03, C-06) The cards' ⋮: five rows a thumb reaches — Edit… · Duplicate · Mark as optional · Move to section › ·
   *  Remove — and More…, which opens the whole menu as its own level. Sixteen rows in a sheet left Remove below the fold. */
  compact?: boolean
  /** (REG-2533) The row's leading +: the Add Item list on its own — no way back to the rest of the menu, Several… returns to it. */
  addOnly?: boolean
}) {
  const bookRule = useContext(BookRuleContext)
  const sortRule = useSortRule()   // (Cut 8 — c3, Yash's INV-118) while sorted: "Clear the sort to reorder"
  const variation = !!useVariation()
  const sectionsLocked = usePlanLock('package_creation').locked   // (pending modules S19) My Sections are Pro
  const home = addOnly ? 'add' : null
  const [sub, setSub] = useState<'add' | 'several' | 'move' | 'group' | 'printAs' | 'highlight' | 'all' | 'book' | null>(home)   // (card c02-r178) 'book': Price book ›
  const lock = useQuoteLock()
  const locked = !!lock
  const [several, setSeveral] = useState(5)
  const level = useLevelFocus(sub)
  const close = () => { setSub(home); setSeveral(5); onClose() }
  const act = (a: RowMenuAction) => { close(); onAction(a) }
  const isItem = item.kind !== 'group'   // a line — (items 3 · 4) a sub-line or a part too
  /* (UAT round 2026-11-01 — items 3 · 4, REG-3917) a part or a sub-line hangs under its line: it moves and goes with it, holds nothing, never numbers;
     a part never prints, so it has no client marks (optional, a word, a highlight) */
  const under = isItem ? lineOf(all, item) : null
  const isPartRow = item.kind === 'part'
  const hasParts = isItem && !under && all.some((x) => x.parentId === item.id && x.kind === 'part')
  const source = isItem ? bookRule.bookItem(item.priceBookItemId) : null
  /* (RBI2 — Yash's INV-119, REG-5186) the ⋮'s head: where the line (or the section) came from — From the Price book · {item} · Read from your
     uploaded quote · Drafted by Maison AI · From the “{name}” template · Pasted from a sheet; nothing for a typed line. On the menu's first level, the
     locked one and the phone's; Price book › keeps its own head for its saves. */
  const lineSource = useLineSource()
  const head = open ? sourceHead(item, source?.name ?? null, lineSource.names) : null
  /* (Cut 8 — Yash's INV-111, REG-5300…) a line off its Price book item's volume tier (a price typed by hand, the book moved): Price book › brings the
     book's price for its quantity back — its help line says which */
  const tierState = useTiers()
  const tier = open && isItem ? tierState.stateOf(item) : null
  const tierRow = tier && tier.kind !== 'tier' && tier.target.costMinor + tier.target.markupMinor !== item.costMinor + item.markupMinor ? tier : tier?.kind === 'hand' ? tier : null
  const headRow = head ? <div className={styles.menuHead} data-testid="line-source">{head}</div> : null
  const hasSubs = !isItem && all.some((x) => x.parentId === item.id && x.kind === 'group')
  /* Where the row may move: a line into any section (a sub-section shown under its parent); a section without sub-sections into a top section.
     (S44T — call C1, S44I) a section priced after the contract stays at the top. */
  const marked = !isItem && !item.parentId && !!item.pricedAfter
  const targets = groups.filter((g) => g.id !== item.id && (isItem || (!g.parentId && !hasSubs && g.parentId !== item.id))).filter((g) => isItem || !ancestorIds(all, g.id).includes(item.id))
  const canMove = (isItem && !under) || (!isItem && !hasSubs && !marked)   // (items 3 · 4) a part or a sub-line moves with its line
  const nameOf = (id: string | null) => (id ? all.find((x) => x.id === id)?.name ?? '' : '')
  /* (S44I, B8) what *Section with n items* makes of the ticked lines (or this one): a section, a sub-section, or the rule that refuses */
  const ticked = useContext(SelectedContext)
  const groupList = ticked.has(item.id) && ticked.size > 1 ? [...ticked] : [item.id]
  const lvl = groupLevel(all, groupList)
  const top = !isItem && !item.parentId
  /* (S44I — M17) a section prints a word for all its lines — every word but On behalf, which is a line's (the amount prints and counts) ·
     (UAT row 521, wave A — his answer 1) and A package, which is a line's too: its scope, then its total */
  const printChoices = isItem ? PRINT_AS : PRINT_AS.filter((v) => v !== 'behalf' && v !== 'package')
  const ico = (name: string) => <span className={styles.menuIcon}><Icon name={name} size={20} /></span>
  const back = (label: string, to: typeof sub = null) => <DropdownItem onSelect={() => setSub(to)}><span className={styles.menuIcon}><Icon name="chevron_left" size={20} /></span>{label}</DropdownItem>
  const printAs = isPrintAs(item.printAs) ? item.printAs : null
  const highlight = isHighlight(item.highlight) ? item.highlight : null
  /* (RBI1 — Yash's INV-110, REG-5144) outside View by: Trade, a line of a trade sets (or edits) the trade's lump sum from its own ⋮ — in View by:
     Trade it is the bucket's ⋮ */
  const buckets = useContext(TradeBucketContext)
  const lineTrade = open && isItem && !under && !isPartRow && buckets && buckets.view !== 'category' ? bucketTradeOf(all, item) : null   // read when the menu opens — never on every row's render
  const lumpLabel = lineTrade ? `${buckets!.info(lineTrade).lump ? 'Edit lump sum' : 'Set a lump sum'} for “${lineTrade}”…` : null
  /* (RBI1 — Yash's INV-121, REG-5157) a variation order's line: Omit (a credit on the order) · Restore (an addition again) — the bulk bar's two */
  const signRow = variation && isItem && !isPartRow ? (item.qty < 0 ? 'restore' as const : 'omit' as const) : null
  /* (REG-728) The scale's two widths: 240 for the row menu (key hints, a locked save's rule under it), 320 for Print as — its rows carry a
     description. A section or a highlight picked wears the Selected fill: those rows lead with a glyph, so `checked` alone drew nothing. */
  return (
    <PortalMenu open={open} anchor={anchor} onClose={close} role="menu" width={sub === 'printAs' ? MENU_WIDTH.detail : MENU_WIDTH.wide} align={addOnly ? 'left' : 'right'} sheetTitle={addOnly ? 'Add item' : item.name}>
      <div ref={level}>
        {sub === 'add' ? (
          <>
            {addOnly ? null : back('Add item')}
            {/* (REG-2534) each row says what it adds, with a glyph (the team's sections prototype) · (items 3 · 4) a part adds parts, a sub-line its line's lines */}
            <DropdownItem onSelect={() => act('addAbove')}>{ico('vertical_align_top')}{isPartRow ? 'Add a part above' : under ? 'Add a line above' : isItem ? 'Add item above' : 'Add item before section'}</DropdownItem>
            {/* (S44I, B5) on a section, Below has always meant its first place — said so */}
            <DropdownItem onSelect={() => act('addBelow')}>{ico('vertical_align_bottom')}{isPartRow ? 'Add a part below' : under ? 'Add a line below' : isItem ? 'Add item below' : 'Add item inside section'}</DropdownItem>
            {/* (UAT round 2026-11-01 — items 4 · 3, rows 511 · 643; the proposal's drawing) the row's + names the two ways a line holds lines (invented copy, drawn) */}
            {isItem && !under ? <DropdownItem onSelect={() => act('addSubLine')} testId="add-sub-line">{ico('subject')}Add a line under this one</DropdownItem> : null}
            {isItem && !under ? <DropdownItem onSelect={() => act('addPart')} testId="add-part">{ico('layers')}Add a part (build-up)</DropdownItem> : null}
            {/* (the pending calls build 2026-11-03 — card c02-r178, the drawing) Add item › gains Break into parts and Add section — every row the ⋮ had, one level in */}
            {isItem && !under && !hasParts ? <DropdownItem onSelect={() => act('breakParts')} testId="break-parts" help="Its price becomes the first part — nothing changes for the client">{ico('layers')}Break into parts</DropdownItem> : null}
            {under ? null : <DropdownItem submenu onSelect={() => setSub('several')}>{ico('library_add')}Add several…<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span></DropdownItem>}
            {isItem && !under ? <DropdownItem onSelect={() => act('group')} disabled={typeof lvl === 'object'} title={typeof lvl === 'object' ? (lvl.refused || GROUP_DEPTH_RULE) : undefined}>{ico('create_new_folder')}{lvl === 'sub-section' ? 'Add sub-section' : 'Add section'}</DropdownItem> : null}   {/* (REG-2539) it makes the section of this line, or of the ticked lines */}
            {top ? <DropdownItem onSelect={() => act('addSub')}>{ico('create_new_folder')}Add sub-section</DropdownItem> : null}   {/* (S44I, B3) the way to start a sub-section in a section */}
            <DropdownDivider />
            {/* (S44I, B6 · B7) the Price book modal and Paste lines, landing where this row asks */}
            <DropdownItem onSelect={() => act('addFromBookHere')}>{ico('list_alt')}{isPartRow ? 'Add a part from Price book…' : 'Add from Price book…'}</DropdownItem>
            {under ? null : <DropdownItem onSelect={() => act('pasteHere')}>{ico('notes')}Paste lines…</DropdownItem>}
          </>
        ) : sub === 'several' ? (
          <>
            {back('Add several', home)}
            {/* (S44I, B5 — the team's sections prototype) 2 to 50 blank lines in one go, each ready to name */}
            <div className={styles.menuStepper} data-testid="several-stepper" data-menu-label="">   {/* data-menu-label: a sheet gives it its rows' gutter */}
              <span>Lines</span>
              <CountStepper value={several} min={2} max={50} onChange={setSeveral} less="Fewer lines" more="More lines" />
            </div>
            <DropdownItem onSelect={() => { const k = several; close(); onAddSeveral(k, 'above') }}>{ico('arrow_upward')}{isItem ? `Add ${several} above` : `Add ${several} before section`}</DropdownItem>
            <DropdownItem onSelect={() => { const k = several; close(); onAddSeveral(k, 'below') }}>{ico('arrow_downward')}{isItem ? `Add ${several} below` : `Add ${several} inside section`}</DropdownItem>
          </>
        ) : sub === 'move' ? (
          <>
            {/* (the pending calls build 2026-11-03 — card c02-r178, the drawing) Move › is Up, Down, then the sections it may go into ("Into a section") */}
            {back('Move')}
            {/* (Cut 8 — c3, Yash's INV-118) Up and Down move the saved order — while the Items are sorted they rest and say so in the row */}
            <DropdownItem onSelect={() => act('moveUp')} disabled={!!sortRule} title={sortRule ?? undefined}><span className={styles.menuIcon}><Icon name="arrow_upward" size={20} /></span>Up</DropdownItem>
            <DropdownItem onSelect={() => act('moveDown')} disabled={!!sortRule} title={sortRule ?? undefined}><span className={styles.menuIcon}><Icon name="arrow_downward" size={20} /></span>Down</DropdownItem>
            {canMove ? (
              <>
                <DropdownDivider />
                <div className={styles.menuHead} data-testid="move-into">Into a section</div>
                {targets.map((g) => (
                  <DropdownItem key={g.id} role="menuitemradio" checked={g.id === item.parentId} selected={g.id === item.parentId} help={g.parentId ? `in ${nameOf(g.parentId)}` : undefined} onSelect={() => { close(); onChooseGroup(g.id) }}>
                    <span className={styles.menuIcon} data-sub={g.parentId ? '' : undefined}><Icon name="folder" size={20} weight={g.parentId ? 300 : 400} /></span>{g.name}
                  </DropdownItem>
                ))}
                {item.parentId ? <DropdownItem onSelect={() => { close(); onChooseGroup(null) }}>No section</DropdownItem> : null}
                {targets.length === 0 && !item.parentId ? <div className={styles.menuHead}>No sections yet</div> : null}
              </>
            ) : null}
          </>
        ) : sub === 'book' ? (
          <>
            {/* (card c02-r178) Price book ›: the line's source, and its three saves */}
            {back('Price book')}
            {source ? <div className={styles.menuHead} data-testid="line-source">From the Price book · {source.name}</div> : null}
            {tierRow ? <DropdownItem onSelect={() => act('useTier')} help={takeTierHelp(tierRow.target)} testId="row-use-tier">{takeTierLabel(tierRow.target)}</DropdownItem> : null}   {/* (Cut 8 — Yash's "Use the tier price") */}
            {source ? <DropdownItem onSelect={() => act('libraryUpdate')} disabled={!bookRule.runsBook && source.status !== 'personal'} title={bookRule.runsBook || source.status === 'personal' ? undefined : BOOK_RULE}>Update the item from this line</DropdownItem> : null}
            <DropdownItem onSelect={() => act('library')}>{source ? (bookRule.runsBook ? 'Save as a new item' : 'Propose as a new item') : bookRule.runsBook ? 'Save to Price book' : 'Propose to Price book'}</DropdownItem>
            {/* (UAT round 2026-11-01, row 551 — Style ID) a line kept for the member alone: on their quotes, never in the studio's book */}
            <DropdownItem onSelect={() => act('libraryPersonal')} help={PERSONAL_SHORT}>Save as a personal item</DropdownItem>
          </>
        ) : sub === 'group' ? (
          <>
            {back('Move to section')}
            {targets.map((g) => (
              <DropdownItem key={g.id} role="menuitemradio" checked={g.id === item.parentId} selected={g.id === item.parentId} help={g.parentId ? `in ${nameOf(g.parentId)}` : undefined} onSelect={() => { close(); onChooseGroup(g.id) }}>   {/* (S44I, B9) a sub-section names its section */}
                <span className={styles.menuIcon} data-sub={g.parentId ? '' : undefined}><Icon name="folder" size={20} weight={g.parentId ? 300 : 400} /></span>{g.name}
              </DropdownItem>
            ))}
            {item.parentId ? <><DropdownDivider /><DropdownItem onSelect={() => { close(); onChooseGroup(null) }}>No section</DropdownItem></> : null}
            {targets.length === 0 && !item.parentId ? <div className={styles.menuHead}>No sections yet</div> : null}   {/* (REG-728) the menus' one note line, on the rows' 12 */}
          </>
        ) : sub === 'printAs' ? (
          <>
            {back('Print as')}
            <div className={styles.menuHead}>{isItem ? 'What the client reads in place of the amount' : 'What the client reads in place of the section’s amount — its lines print none'}</div>
            <DropdownItem role="menuitemradio" checked={!printAs} onSelect={() => { close(); onPrintAs(null) }}>
              <span className={styles.menuIcon} data-on={!printAs || undefined}><Icon name={!printAs ? 'radio_button_checked' : 'radio_button_unchecked'} size={20} /></span>
              <span className={styles.menuText}><span>The price</span><span className={styles.menuHelp}>The amount prints and counts</span></span>
            </DropdownItem>
            {printChoices.map((v) => (
              <DropdownItem key={v} role="menuitemradio" checked={printAs === v} onSelect={() => { close(); onPrintAs(v) }}>
                <span className={styles.menuIcon} data-on={printAs === v || undefined}><Icon name={printAs === v ? 'radio_button_checked' : 'radio_button_unchecked'} size={20} /></span>
                <span className={styles.menuText}><span>{v === 'custom' && printAs === 'custom' && item.printAsText ? `Custom word — ${item.printAsText}` : PRINT_AS_LABEL[v]}</span><span className={styles.menuHelp}>{PRINT_AS_HELP[v]}</span></span>
              </DropdownItem>
            ))}
            {/* (the pending calls build 2026-11-03 — card c02-r178) a section's other print rows, under its words */}
            {!isItem ? (
              <>
                <DropdownDivider />
                <DropdownItem onSelect={() => act('oneLine')}>{item.printOneLine ? 'Print every line' : 'Print as one line'}</DropdownItem>
                <DropdownItem onSelect={() => act('subtotalLabel')}>{item.printAsText ? `Sub-total label: ${item.printAsText}` : 'Label the sub-total…'}</DropdownItem>
                {item.printAsText ? <DropdownItem onSelect={() => act('subtotalClear')}>Remove the sub-total label</DropdownItem> : null}   {/* (sweep S1) the name dialog can't save an empty word */}
                {/* (S44T — call C1, Dyel's Estimation Direct) a top section's work priced once the contract is signed: out of the total, printed after the items */}
                {!item.parentId && !variation ? <DropdownItem onSelect={() => act('pricedAfter')} help={item.pricedAfter ? undefined : 'Out of the total — printed after the items'}>{item.pricedAfter ? 'Price with the contract' : 'Price after the contract'}</DropdownItem> : null}   {/* (REG-585) the client sees the section's name and its total; the lines stay the studio's */}
              </>
            ) : null}
          </>
        ) : sub === 'highlight' ? (
          <>
            {back('Highlight')}
            <DropdownItem role="menuitemradio" checked={!highlight} selected={!highlight} onSelect={() => { close(); onHighlight(null) }}>
              <span className={styles.menuIcon}><span className={styles.swatch} data-none="" /></span>None
            </DropdownItem>
            {/* (pending calls 2026-11-03, v1-hex) the kit's inks, the studio's own colours by name ("Gold text"), the two fills — then the door to the kit */}
            {highlightOptions(brandColors).map((o) => (
              <DropdownItem key={o.key} role="menuitemradio" checked={highlight === o.key} selected={highlight === o.key} onSelect={() => { close(); onHighlight(o.key) }}>
                <span className={styles.menuIcon}><span className={styles.swatch} style={{ background: o.swatch }} /></span>{o.label}
              </DropdownItem>
            ))}
            <DropdownDivider />
            <KitColorDoorItem onPick={close} />
          </>
        ) : locked ? (
          <>
            {/* (the pending calls build 2026-11-03 — card c06, his call 6) a confirmed or signed quote's line keeps three rows: nothing here changes it */}
            {headRow}
            <DropdownItem onSelect={() => act('copyName')}>Copy name</DropdownItem>
            <DropdownItem onSelect={() => act('showFull')}>Show full content</DropdownItem>
            {/* (RBI2 — Yash's INV-112, REG-5180) the desk's drawer rests with the lock's words — every field of it would rest */}
            {isItem && !compact && lock ? <DropdownItem disabled title={lockRuleOf(lock)} onSelect={() => {}} testId="row-edit-all">Edit all details</DropdownItem> : null}
            {isItem && !lock?.review ? <DropdownItem onSelect={() => act('comment')}>Comment</DropdownItem> : null}   {/* (Cut 9 — G1) a thread reads from the count beside the name, for a member who may only read it */}
            {/* (SN — Yash's INV-115, REG-5086) a section's note rests with the lock's words under it — Revise is the way to change it */}
            {isItem || !lock ? null : <DropdownItem disabled title={lockRuleOf(lock)} onSelect={() => {}} testId="row-section-note">Section note…</DropdownItem>}
            {/* (Urban Home's sheet 2026-11-21 — UHD-154) …and its picture the same way */}
            {lock && holdsPicture(item) ? <DropdownItem disabled title={lockRuleOf(lock)} onSelect={() => {}} testId="row-section-picture">{item.thumb ? PICTURE_CHANGE : PICTURE_ADD}</DropdownItem> : null}
            {/* (RBI1, REG-5144 · REG-5157) the new verbs rest the same way */}
            {lumpLabel && lock ? <DropdownItem disabled title={lockRuleOf(lock)} onSelect={() => {}} testId="row-lump">{lumpLabel}</DropdownItem> : null}
            {signRow && lock ? <DropdownItem disabled title={lockRuleOf(lock)} onSelect={() => {}} testId="row-sign">{signRow === 'omit' ? 'Omit' : 'Restore'}</DropdownItem> : null}
            {/* (Cut 8 — Yash's INV-111) a signed quote never reprices: Use the tier price rests with the lock's words */}
            {tierRow && lock ? <DropdownItem disabled title={lockRuleOf(lock)} onSelect={() => {}} testId="row-use-tier">{takeTierLabel(tierRow.target)}</DropdownItem> : null}
          </>
        ) : compact && sub === null ? (
          <>
            {/* (P-03) the phone's five, then everything else one level in */}
            {headRow}
            <DropdownItem onSelect={() => act('edit')}>{isItem ? 'Edit…' : 'Edit section…'}</DropdownItem>
            <DropdownItem onSelect={() => act('duplicate')}>Duplicate</DropdownItem>
            {isItem && !isPartRow ? <DropdownItem onSelect={() => act('optional')}>{item.optional ? 'Clear optional mark' : 'Mark as optional'}</DropdownItem> : null}
            {canMove ? <DropdownItem submenu onSelect={() => setSub('group')}>Move to section<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span></DropdownItem> : null}
            <DropdownItem tone="danger" onSelect={() => act('remove')}>Remove</DropdownItem>
            <DropdownDivider />
            <DropdownItem submenu onSelect={() => setSub('all')}>More…<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span></DropdownItem>
          </>
        ) : (
          <>
            {sub === 'all' ? back('More') : headRow}
            {/* (the restore 2026-10-31, R-178 · R-179 · R-180 — the calm UI build's 4-07 had put these under More ›, Price book › and Print as ›) the
                row's ⋮ as it was: every choice at its top level. (REG-653, price book parity Q-09 · Q-18) A line from the Price book says so, and its
                save names what it does — update that item (an Owner's or an Admin's) or add a new one; a Designer proposes. */}
            {/* (the pending calls build 2026-11-03 — card c02-r178, the drawing; REG-3210's "More ›" stays gone) a line's ⋮ in named groups: Price book ›
                holds the "From the Price book" note and the three saves, Add item › gains Add section and Break into parts, Move › joins Up · Down with
                "Into a section" — every row the restore brought back (R-178 · R-179 · R-180), one press from the top, Remove in view */}
            {isItem ? <DropdownItem submenu onSelect={() => setSub('book')} testId="row-price-book">Price book<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span></DropdownItem>
              : <DropdownItem onSelect={() => act('saveSection')} disabled={!bookRule.runsBook} title={bookRule.runsBook ? undefined : SECTION_RULE} meta={sectionsLocked && bookRule.runsBook ? <ProTag /> : undefined}>Save to Price book</DropdownItem>}
            <DropdownItem onSelect={() => act('duplicate')}>Duplicate</DropdownItem>
            <DropdownItem onSelect={() => act('copyName')}>Copy name</DropdownItem>
            <DropdownDivider />
            {/* (S44I — call C2 · the triage's §12.6) the line's words — its name and description — or the section's note, in their dialog */}
            <DropdownItem onSelect={() => act('description')} testId={isItem ? undefined : 'row-section-note'}>{isItem ? 'Words on this line…' : 'Section note…'}</DropdownItem>
            {/* (Urban Home's sheet 2026-11-21 — UHD-154, row 518) a top section's one picture, printed beside its lines: from the lead's files or an upload
                (the line photo's own picker), with Undo */}
            {holdsPicture(item) ? <DropdownItem onSelect={() => act('picture')} testId="row-section-picture">{item.thumb ? PICTURE_CHANGE : PICTURE_ADD}</DropdownItem> : null}
            {holdsPicture(item) && item.thumb ? <DropdownItem onSelect={() => act('removePicture')} testId="row-section-picture-remove">{PICTURE_REMOVE}</DropdownItem> : null}
            <DropdownItem onSelect={() => act('showFull')}>Show full content</DropdownItem>
            {/* (Dane's Items round 2026-11-10) a line shows its picture box only once it has a photo — this is the way in: Upload Image · Use Icon as the box gave (invented copy) */}
            {isItem ? <DropdownItem onSelect={() => act('image')} testId="row-image">{item.thumb ? 'Change image…' : 'Add image…'}</DropdownItem> : null}
            {/* (RBI2 — Yash's INV-112, REG-5180) the desk: every field of the line in the house drawer, with its Price book — never Enter (REG-475) */}
            {isItem && !compact ? <DropdownItem onSelect={() => act('editAll')} testId="row-edit-all">Edit all details</DropdownItem> : null}
            {isItem ? <DropdownItem onSelect={() => act('comment')}>Comment</DropdownItem> : null}   {/* (REG-627, parity Q-30) the line's thread */}
            {isItem && !isPartRow ? <DropdownItem onSelect={() => act('optional')}>{item.optional ? 'Clear optional mark' : 'Mark as optional'}</DropdownItem> : null}   {/* (REG-492) prints in its own section, out of the totals · (item 3) a part never prints */}
            {signRow ? <DropdownItem tone={signRow === 'omit' ? 'danger' : undefined} onSelect={() => act(signRow)} testId="row-sign">{signRow === 'omit' ? 'Omit' : 'Restore'}</DropdownItem> : null}   {/* (RBI1 — Yash's INV-121) */}
            {/* (S44I — M17, UAT row 323) a section prints a word too, its lines no amounts */}
            {isPartRow ? null : <DropdownItem submenu onSelect={() => setSub('printAs')}>Print as{printAs ? `: ${printAs === 'package' ? PRINT_AS_LABEL.package : printAsWord(item)}` : ''}<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span></DropdownItem>}
            {lumpLabel ? <DropdownItem onSelect={() => act('lumpSum')} testId="row-lump">{lumpLabel}</DropdownItem> : null}   {/* (RBI1 — Yash's INV-110) */}
            {isPartRow ? null : <DropdownItem submenu onSelect={() => setSub('highlight')}>Highlight{highlight ? `: ${highlightLabel(highlight, brandColors)}` : ''}<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span></DropdownItem>}
            {isItem && !under ? <DropdownItem onSelect={() => act('noNumber')}>{item.noNumber ? 'Number this line' : 'No number'}</DropdownItem> : null}   {/* (item 4) a sub-line never takes a number */}
            <DropdownDivider />
            <DropdownItem submenu onSelect={() => setSub('add')}>Add item<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span></DropdownItem>
            <DropdownItem submenu onSelect={() => setSub('move')} testId="row-move">Move<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span></DropdownItem>
            {!isItem ? <DropdownItem onSelect={() => act('ungroup')}>Ungroup — keep the lines</DropdownItem> : null}
            <DropdownDivider />
            <DropdownItem tone="danger" onSelect={() => act('remove')}>Remove</DropdownItem>
          </>
        )}
      </div>
    </PortalMenu>
  )
}
