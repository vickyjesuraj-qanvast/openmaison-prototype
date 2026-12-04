'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { DropdownDivider, DropdownItem } from '@/components/leads/dropdown'
import { useRun } from '@/components/leads/tasks/use-run'
import { useSnackbar } from '@/components/om/snackbar'
import { Icon } from '@/components/om/icon'
import { MetaChip } from '@/components/om/meta-chip'
import { ApprovalMark } from '@/components/om/approval-mark'   // (Round 19, ASK-C — REG-8079)
import { NoteDialog } from '@/components/templates/editor/review-bar'
import { money2 } from '@/lib/quotes/math'
import { BOOK_RULE, PERSONAL_SHORT, isPersonal, itemChangeBlock } from '@/lib/company/price-book-rules'
import { ITEM_KINDS, ITEM_KIND_ICON, ITEM_KIND_LABEL, isItemKind, type ItemKind } from '@/lib/quotes/items-model'
import { PRICE_BOOK_KINDS, PRICE_BOOK_TABS } from '@/lib/company/sections'
import type { PriceBookData, PriceBookItemRow } from '@/lib/company/price-book'
import { approvePriceBookItem, bringBackPriceBookItem, bulkUpdatePriceBookItems, undoBulkPriceBook, createPriceBookItem, deletePriceBookItems, deletePriceBookItemsForever, duplicatePriceBookItem, emptyPriceBookItemTrash, importPriceBookItems, renamePriceBookItem, restorePriceBookItems, sendBackPriceBookItem, undoPriceBookImport, updatePriceBookItem, setPriceBookSubCategories, undoPriceBookSubCategories, type ImportBatch, type PriceBookItemInput, type SubUndo } from '@/app/company/price-book-actions'
import { SuggestSubCategoriesDialog } from './suggest-sub-categories-dialog'   // (sub-categories 2026-11-04)
import { knownSubs, subsFor } from '@/lib/company/subcategory-suggest'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { BulkEditDialog, type BulkEdit } from './bulk-edit-dialog'
import { LibraryGallery, settle, type LibraryItem } from '@/components/company/templates/library-gallery'
import { ItemDialog } from './item-dialog'
import { ImportItemsDialog } from './import-items-dialog'
import { ExportDialog } from '@/components/leads/export-dialog'
import { buildTable, downloadBlob, type ExportFormat } from '@/lib/leads/export'
import styles from './price-book.module.css'
import table from '@/components/company/templates/templates-table.module.css'
import { LIBRARY_ROOT, folderBlock, type Folder } from '@/lib/company/folder-libraries'
import { changedFieldsWord, type ItemChange } from '@/lib/company/price-book-changes'
import type { PriceBookItem } from '@/lib/db/schema'
import { ITEMS_TODO_KEY, PriceBookItemsGhost } from './price-book-ghost'
import { setCountPref } from '@/lib/prefs'
import { oneSpelling, sameName } from '@/lib/settings/trades'

type Row = PriceBookItemRow & LibraryItem
const toRow = (i: PriceBookItemRow): Row => ({ ...i, title: i.name, updatedAt: i.updatedAt ?? i.createdAt })
/** (REG-653) In the Deleted sheet, *Made by* is who added the item — its last change there is the delete. */
const toDeletedRow = (i: PriceBookItemRow): Row => ({ ...toRow(i), author: i.maker, authorColor: i.makerColor })
/** (REG-653, price book parity Q-11) An item a live quote came from waits in the trash — the libraries' rule. */
const inUseReason = (t: PriceBookItemRow) => (t.usedBy > 0 ? `On ${t.usedBy} ${t.usedBy === 1 ? 'quote' : 'quotes'} — restore it instead` : null)
/** A rule after a dash: "that folder is gone" (its first letter lowered, its full stop dropped — the house `couldnt` reads them so). */
const lowerRule = (why: string) => `${why.charAt(0).toLowerCase()}${why.slice(1).replace(/\.$/, '')}`
const kindOf = (i: PriceBookItemRow): ItemKind => (isItemKind(i.kind) ? i.kind : 'purchase')
const unitPrice = (i: PriceBookItemRow) => i.costMinor + i.markupMinor
/** (the calm UI build 2026-10-27, the UI audit's 4-25) "S$60 (32%)" — whole dollars lose their ".00", the share of the cost rounds to a whole
    per cent; an item at no cost shows the amount alone. Display only. */
const markupWords = (i: PriceBookItemRow) => {
  const amount = money2(i.markupMinor).replace(/\.00$/, '')
  return i.costMinor > 0 ? `${amount} (${Math.round((i.markupMinor / i.costMinor) * 100)}%)` : amount
}
const SHELL = { title: 'Price book', tabs: [...PRICE_BOOK_TABS], skeleton: <PriceBookItemsGhost /> }   /* (REG-708) the ghost its loading.tsx draws — (UX audit S8) the list, or the member's own grid */

/**
 * Company › Price book › My Items (REG-594; Mavid / Urban Home: "a price book page", "import our item list", "the same item
 * from different vendors"): the studio's items on the libraries' gallery (REG-538) — a card per item with its kind, unit price
 * and vendor, or the listing-model table with Kind · Unit · Cost · Markup · Unit price · Category · Vendor · Used by; New ▾
 * (New item · Import from a spreadsheet… · Export My Items… — REG-627), the kind segments, search that reads vendors too, Edit / Duplicate / Rename / Delete,
 * Deleted Items. The quote editor's Price book modal › Manage Price book (REG-662) lands here with the way back.
 * (REG-652, price book parity Q-03…Q-05) Owners and Admins change the book; anyone else reads it — items open read-only, the changing
 * rows say why — and proposes an item; a proposal carries its chip, the Proposed segment gathers them, an Owner or an Admin approves
 * one or sends it back with a note (the kebab and the dialog's bar); every item keeps its History; the list names who changed each.
 */
/** (Vicky's fixes 2026-11-26, F1) the list's built-in Updated · Updated by rest in Column settings at a desk (see the columns below) */
const ITEMS_DESK_REST = ['updated', 'by'] as const
/* (One Settings 2026-11-28, fx13-f — Vicky: "go with your recommendations") Settings' list leaves the list a 1074 frame at 1440, and with costs it
   needs 1288: Markup rests there (the price less the cost, said by both), and Trade too below 1168 (the card's line and Filters keep it) — each one
   press away in Column settings. The widths are the window it fits with nothing beside the page (its need + the 126 of rail and gutters), read
   less the list inside the frame. A member who sees no costs has 1048 to fit and rests nothing. The ghost rests the same (price-book-ghost.tsx). */
export const ITEMS_REST_BELOW = { markup: 1414, category: 1294 } as const

export function PriceBookItems({ data, from, folders = [] }: { data: PriceBookData; from?: string; folders?: Folder[] }) {
  const { items, deletedItems, now, viewer, runsBook } = data
  /* (pending modules S41b-1 — 1.0's Cost & Margin Visibility) a member who doesn't see costs: the items came with their cost folded into their
     price (lib/company/price-book.ts), and the Cost and Markup columns, the export's two, Set markup and the dialog's two boxes are left out */
  const costs = data.costs !== false
  const router = useRouter()
  const snackbar = useSnackbar()
  const { run } = useRun()
  /* (REG-709) `?open=<id>` — an item the global search found — opens its dialog on arrival */
  const opening = useSearchParams().get('open')
  /* (Dane UAT 3.03) `folderId` = the folder open when New item was pressed — the new item is filed there (audit F118: what's new lands there) */
  const [edit, setEdit] = useState<{ open: boolean; item: PriceBookItemRow | null; folderId?: string | null; /** (UAT round 2026-11-01, row 551) a new personal item */ personal?: boolean }>(() => { const it = opening ? items.find((i) => i.id === opening) ?? null : null; return { open: !!it, item: it } })
  /* (Dane UAT 3.10) the open item as the book holds it now — a Bring back (or its Undo) changes it under the open dialog */
  const editItem = edit.item ? items.find((i) => i.id === edit.item!.id) ?? edit.item : null
  /* (UX audit V11) a bell notice pressed while this page is already open changes only `?open=` — the item it names opens then too */
  const [seenOpening, setSeenOpening] = useState(opening)
  if (opening !== seenOpening) { setSeenOpening(opening); const it = opening ? items.find((i) => i.id === opening) ?? null : null; if (it) setEdit({ open: true, item: it }) }
  /* (UX audit S7) What the last import touched — added and updated — as the list's "just imported" to-do: the list narrows to them when the
     import lands (the "Show them"), a press on the chip gives the whole book back; the snackbar's Undo takes the import back. */
  const [imported, setImported] = useState<Set<string> | null>(null)
  const [focus, setFocus] = useState<{ key: string } | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [exportShown, setExportShown] = useState<PriceBookItemRow[] | null>(null)
  /* (Dane UAT 3.11) A proposal waits for its approval — the export leaves it out unless the member ticks it in, and then says which is which
     (a Status column, the list's words, REG-820). */
  const [withProposed, setWithProposed] = useState(false)
  const exportable = (list: PriceBookItemRow[]) => (withProposed ? list : list.filter((i) => i.status !== 'proposed'))
  /* (REG-627, parity Q-18) The export's sheet: the list's own columns plus the description, money with its two decimals.
     (REG-653, price book parity Q-14) Every item or what the list shows; Kind and Link come back on an import (the columns map by name). */
  const downloadItems = (format: ExportFormat, scope: 'all' | 'shown' = 'all') => {
    /* (pending modules S12) + Waste % after the price — 1.0's CSV column; the import maps it back by name */
    /* (the sub-category in the list 2026-11-04, REG-5075) + Sub-category after the trade (Category) — the import leaves it aside, as it does Status */
    const head = ['Item', 'Kind', 'Description', 'Unit', ...(costs ? ['Cost', 'Markup'] : []), 'Unit price', 'Waste %', 'Category', 'Sub-category', 'Vendor', 'Website link', 'Used by', ...(withProposed ? ['Status'] : [])]   // (sweep S5 #29) the dialog's names; the import reads them back (Status it leaves aside)
    const d2 = (m: number) => (m / 100).toFixed(2)
    const list = exportable(scope === 'shown' && exportShown ? exportShown : items)
    const body = list.map((i) => [i.name, ITEM_KIND_LABEL[kindOf(i)], i.description ?? '', i.unit, ...(costs ? [d2(i.costMinor), d2(i.markupMinor)] : []), d2(unitPrice(i)), String(i.wastePct ?? 0), i.category ?? '', i.subCategory ?? '', i.vendor ?? '', i.link ?? '', String(i.usedBy), ...(withProposed ? [i.status === 'proposed' ? 'Proposed' : isPersonal(i) ? 'Personal' : 'Approved'] : [])])   // (row 551) a personal item says so
    return downloadBlob(buildTable('OpenMaison — Price book items', head, body, format), `price-book-items.${format.toLowerCase()}`)
  }
  /* (REG-653, price book parity Q-15) The list's bulk changes: Set category · Set vendor · Set markup · Delete — the Owners' and Admins'. */
  const [bulkEdit, setBulkEdit] = useState<{ kind: BulkEdit; ids: string[]; clear: () => void } | null>(null)
  const [bulkDelete, setBulkDelete] = useState<{ ids: string[]; clear: () => void } | null>(null)
  /* (sub-categories 2026-11-04 — 1.0's bulk bar: Set category · Suggest subcategories · …) the review of the ticked items' sub-categories; it
     closes once the server has written them, and the snackbar's Undo puts each back */
  const [suggest, setSuggest] = useState<{ ids: string[]; clear: () => void } | null>(null)
  const [suggestBusy, setSuggestBusy] = useState(false)
  const applySubs = async (picks: { id: string; subCategory: string }[]) => {
    const b = suggest; if (!b || suggestBusy) return
    setSuggestBusy(true)
    const got: { changed: number; refused: { id: string; name: string; why: string }[]; undo: SubUndo | null } = { changed: 0, refused: [], undo: null }
    try {
      const ok = await run('file the items under their sub-categories', async () => { const r = (await settle(setPriceBookSubCategories({ picks }))) as typeof got; Object.assign(got, r); router.refresh() })
      if (!ok) return   // the refusal said; the review stays with what was picked
      setSuggest(null); b.clear()
      const undo = got.undo
      /* (invented copy, 1.0's "n items filed under a subcategory") a refused row says why, after the count */
      const first = got.refused[0]
      const more = first ? ` — ${got.refused.length === 1 ? `${first.name} wasn’t (${lowerRule(first.why)})` : `${got.refused.length} weren’t (${lowerRule(first.why)})`}` : ''
      snackbar({ key: 'price-book-subs', message: `${got.changed} ${got.changed === 1 ? 'item' : 'items'} filed under a sub-category${more}`,
        ...(undo && undo.items.length ? { actionLabel: 'Undo', onAction: () => { void run('undo the change', async () => { await settle(undoPriceBookSubCategories(undo)); router.refresh() }, { key: 'price-book-subs', message: 'Change undone' }) } } : {}) })
    } finally { setSuggestBusy(false) }
  }
  /* (sub-categories 2026-11-04) a trade's names for the item dialog's Sub-category: its list (Settings), then every name its items carry */
  const subNames = (trade: string) => ({ options: knownSubs(trade, data.subs, items), list: subsFor(data.subs, trade) })
  /* (S44P, M14 — row 341, triage §12.12) a category typed in two cases is one entry — the trades' own spelling first, else the first item's */
  const categories = useMemo(() => oneSpelling(data.trades, items.map((i) => i.category)), [data.trades, items])
  /* (the sub-category in the list 2026-11-04, REG-5074) the Sub-category filter's choices: the names on the studio's items, one spelling each —
     the trades' lists' first (Settings › Trades), else the first item's — A–Z, as the Trade filter's */
  const subCategories = useMemo(() => oneSpelling(Object.values(data.subs).flat(), items.map((i) => i.subCategory)).filter((s) => items.some((i) => !!i.subCategory && sameName(i.subCategory, s))), [data.subs, items])
  const kindsPresent = useMemo(() => ITEM_KINDS.filter((k) => items.some((i) => kindOf(i) === k)), [items])
  const proposedCount = items.filter((i) => i.status === 'proposed').length
  const personalCount = items.filter(isPersonal).length   // (UAT round 2026-11-01, row 551) the viewer's own — no one else's ever reaches this page
  /* (the calm UI build 2026-10-27 — the closing regression) the reveal's ghost draws the to-do chip the page draws ("n approvals"), and the
     loader remembers it for next time */
  const shell = useMemo(() => ({ ...SHELL, skeleton: <PriceBookItemsGhost todo={proposedCount} /> }), [proposedCount])
  useEffect(() => { setCountPref(ITEMS_TODO_KEY, proposedCount) }, [proposedCount])
  const block = (t: PriceBookItemRow) => itemChangeBlock(viewer, t)
  const [sendBack, setSendBack] = useState<PriceBookItemRow | null>(null)

  /* (sweep S5 #3) The dialog stays until the server has the item — a failure keeps everything typed; (#1) an Owner's edits to a proposal
     are saved before it is approved (Approve threw them away). */
  const folderName = (id: string | null | undefined) => (id ? folders.find((f) => f.id === id)?.name ?? null : null)
  const save = async (input: PriceBookItemInput) => {
    const cur = edit.item
    /* (Dane UAT 3.03) a new item is filed in the folder that was open; the snackbar names where it went — and, when it went to the top
       instead (the folder gone meanwhile), why */
    const asked = cur ? null : edit.folderId ?? null
    const landed: { folderId: string | null; refused: string | null } = { folderId: null, refused: null }
    const mine = !cur && !!edit.personal   // (row 551)
    const ok = await run(cur ? 'save the item' : mine ? 'save the personal item' : runsBook ? 'add the item' : 'propose the item', async () => {   /* (wave E, E7) a refusal is said, the dialog stays */
      if (cur) await settle(updatePriceBookItem(cur.id, input))
      else { const r = (await settle(createPriceBookItem({ ...input, folderId: asked }))) as PriceBookItem & { refused: string | null }; landed.folderId = r.folderId ?? null; landed.refused = r.refused ?? null }
      router.refresh()
    }, cur ? 'Item saved' : undefined)
    if (!ok) return
    if (!cur) {
      const place = folderName(landed.folderId) ?? LIBRARY_ROOT['book-items']
      const missed = asked && !landed.folderId ? ` — ${lowerRule(landed.refused ?? 'That folder is gone')}` : ''
      snackbar({ message: mine ? `${input.name} saved as your personal item${landed.folderId ? ` in ${place}` : ''}${missed} — only you see it`   /* (row 551) */
        : runsBook ? `${input.name} added to ${place}${missed}`
        : missed ? `${input.name} proposed in ${place}${missed}`
        : landed.folderId ? `${input.name} proposed in ${place} — it’s on your quotes now; an Owner or an Admin approves it for the studio` : `${input.name} proposed — it’s on your quotes now; an Owner or an Admin approves it for the studio` })
    }
    setEdit({ open: false, item: null })
  }
  /* (Dane UAT 3.10) History › Bring back: that entry's earlier values, through the item's own write (the book's rule, History); the
     snackbar's Undo brings back what the Bring back changed. */
  const bringBack = async (t: PriceBookItemRow, h: ItemChange) => {
    const answer: { changeId: string | null } = { changeId: null }
    const ok = await run('bring the values back', async () => { const r = (await settle(bringBackPriceBookItem(t.id, h.id))) as { changeId: string | null }; answer.changeId = r.changeId; router.refresh() })
    if (!ok) return
    const undoId = answer.changeId
    snackbar({ key: 'price-book-bring-back', message: `${changedFieldsWord(Object.keys(h.changes))} brought back`,
      ...(undoId ? { actionLabel: 'Undo', onAction: () => { void run('undo the change', async () => { await settle(bringBackPriceBookItem(t.id, undoId, 'Undo')); router.refresh() }, { key: 'price-book-bring-back', message: 'Change undone' }) } } : {}) })
  }
  const approve = async (t: PriceBookItemRow, edited: PriceBookItemInput | null = null) => {
    const ok = await run('approve the item', async () => { if (edited) await settle(updatePriceBookItem(t.id, edited)); await settle(approvePriceBookItem(t.id)); router.refresh() }, `${edited?.name ?? t.name} ${edited ? 'saved and approved' : 'approved'} — it’s in the Price book for the studio`)
    if (ok) setEdit({ open: false, item: null })
  }
  const askSendBack = (t: PriceBookItemRow) => { setEdit({ open: false, item: null }); setSendBack(t) }
  /* (UAT round 2026-11-01, row 551) whose it is, changed by its maker: a personal item offered to the studio (an Owner's or an Admin's joins the book,
     anyone else's is proposed), or one's own proposal kept for oneself — with Undo */
  const moveTo = (t: PriceBookItemRow, personal: boolean) => run(personal ? 'keep the item for yourself' : 'offer the item to the studio', async () => { await settle(updatePriceBookItem(t.id, { personal })); router.refresh() },
    { message: personal ? `${t.name} is your personal item now — only you see it` : runsBook ? `${t.name} added to the studio’s Price book` : `${t.name} proposed to the studio — an Owner or an Admin approves it`,
      /* an Owner's or an Admin's item that joined the book is the studio's now — taken out like any other, from Delete; the rest undo here */
      ...(!personal && runsBook ? {} : { actionLabel: 'Undo', onAction: () => { void run('undo the change', async () => { await settle(updatePriceBookItem(t.id, { personal: !personal })); router.refresh() }, 'Change undone') } }) })
  const moveRows = (t: PriceBookItemRow) => (t.createdBy !== viewer.id ? []
    : isPersonal(t) ? [{ label: runsBook ? 'Add to the studio’s Price book' : 'Propose to the studio', onSelect: () => { void moveTo(t, false) } }]
    : t.status === 'proposed' ? [{ label: 'Keep it for myself', onSelect: () => { void moveTo(t, true) } }] : [])
  return (
    <LibraryGallery<Row> kind={PRICE_BOOK_KINDS.items} shell={shell} noun={{ one: 'item', many: 'items' }} nameLabel="Item" deletedLabel="Deleted items"
      deskRest={ITEMS_DESK_REST} restBelow={costs ? ITEMS_REST_BELOW : undefined} from={from} folders={{ library: 'book-items', list: folders, block: folderBlock(data.viewer) }} items={items.map(toRow)} deleted={deletedItems.map(toDeletedRow)} keepReason={inUseReason} now={now} ariaLabel="Items" tableKey="price-book-items"
      newMenu={(close, place) => (<>
        <DropdownItem onSelect={() => { close(); setEdit({ open: true, item: null, folderId: place.folderId }) }}>{runsBook ? 'New item' : 'Propose an item'}</DropdownItem>
        {/* (UAT round 2026-11-01, row 551 — Style ID) any member keeps items of their own: on their quotes, never in the studio's book */}
        <DropdownItem onSelect={() => { close(); setEdit({ open: true, item: null, folderId: place.folderId, personal: true }) }} help={PERSONAL_SHORT}><span data-testid="new-personal-item">New personal item</span></DropdownItem>
        <DropdownDivider />
        <DropdownItem onSelect={() => { close(); setImportOpen(true) }} disabled={!runsBook} help={runsBook ? undefined : BOOK_RULE}>Import from a spreadsheet</DropdownItem>   {/* (REG-728) the reason in the row, not a native title */}
      </>)}
      pageMenu={(shown) => [{ label: 'Export items…', onSelect: () => { setWithProposed(false); setExportShown(shown) } }]}   /* (REG-653, Q-14 · E-73) export sits in the page kebab, as on the Leads listing and the Tasks tab */
      facets={[
        { key: 'category', label: 'Trade', options: categories.filter((c) => items.some((i) => (i.category ?? '').toLowerCase() === c.toLowerCase())), test: (t, v) => (t.category ?? '').toLowerCase() === v.toLowerCase() },
        { key: 'subCategory', label: 'Sub-category', options: subCategories, test: (t, v) => !!t.subCategory && sameName(t.subCategory, v) },   /* (REG-5074) after Trade, as the column */
        { key: 'vendor', label: 'Vendor', options: data.vendors, test: (t, v) => t.vendor === v },
      ]}
      bulk={runsBook ? (ids, clear) => [
        { label: 'Set trade', onClick: () => setBulkEdit({ kind: 'category', ids, clear }) },
        { label: 'Suggest sub-categories', onClick: () => setSuggest({ ids, clear }) },   /* (sub-categories 2026-11-04) 1.0's place, after Set category */
        { label: 'Set vendor', onClick: () => setBulkEdit({ kind: 'vendor', ids, clear }) },
        ...(costs ? [{ label: 'Set markup', onClick: () => setBulkEdit({ kind: 'markup', ids, clear }) }] : []),
        { label: 'Delete', tone: 'danger', onClick: () => setBulkDelete({ ids, clear }) },
      ] : undefined}
      filters={[...(imported && imported.size ? [{ key: 'imported', label: 'Just imported', test: (t: Row) => imported.has(t.id), attention: (n: number) => `${n} just imported`, icon: 'upload_file' }] : []), ...(proposedCount ? [{ key: 'proposed', label: 'Waiting for approval', test: (t: Row) => t.status === 'proposed', attention: (n: number) => `${n} ${n === 1 ? 'approval' : 'approvals'}` }] : []), ...(personalCount ? [{ key: 'personal', label: 'Personal', test: (t: Row) => isPersonal(t) }] : []), ...kindsPresent.map((k) => ({ key: k, label: ITEM_KIND_LABEL[k], test: (t: Row) => t.status !== 'proposed' && !isPersonal(t) && kindOf(t) === k }))]}   /* (row 551) a personal item counts once, under Personal — the kinds still add up to All */
      focusFilter={focus} defaultView="list"   /* (UX audit S8) a member who never picked a view gets the list — the listing's table model */
      filterLabel="Type"   /* (the calm UI build 2026-10-27, W-536) the quote’s Items table calls the field Type. (REG-666) a proposal counts once — under Proposed, the to-do — so the kinds add up to All */
      chips={(t) => (t.status === 'proposed' ? <ApprovalMark who={runsBook ? 'you' : null} /> :   /* (Round 19, ASK-C — REG-8079) the house mark, filled for whoever approves it */ isPersonal(t) ? <MetaChip>Personal</MetaChip> : null)}   /* (row 551) */
      listChips={() => null}   /* (REG-820) the list says it in its Status column — the chip in the name cell cut "Skirting, PVC 80 mm" to "Skirting, PVC 8…" (the restore 2026-10-31, R-236: the column is a default again, so the name cell's chip left) */
      byColumn openLabel={(t) => (block(t) ? 'Open' : 'Edit')} mayChange={block} duplicateBlock={(t) => (isPersonal(t) ? block(t) : runsBook ? null : BOOK_RULE)}   /* (row 551) a personal item's maker copies it */
      restoreBlock={block} purgeBlock={runsBook ? null : BOOK_RULE}
      kebab={(t) => (runsBook && t.status === 'proposed' ? [{ label: 'Approve', onSelect: () => { void approve(t) } }, { label: 'Send back…', onSelect: () => askSendBack(t) }] : moveRows(t))}
      searchText={(t) => [t.description, t.category, t.vendor, ITEM_KIND_LABEL[kindOf(t)], t.sku /* (the pending calls build 2026-11-03, card p1-c8) its own code finds it */, t.subCategory /* (REG-5073) its sub-category's words, as its trade's */].filter(Boolean).join(' ')}
      thumb={(t) => (
        <span className={styles.itemThumb} data-kind={kindOf(t)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {t.thumb ? <img className={styles.itemPhoto} src={t.thumb} alt="" /> : <Icon name={ITEM_KIND_ICON[kindOf(t)]} size={40} weight={300} />}   {/* (REG-653, Q-08 · E-77) the photo it carries */}
          <span className={styles.itemPrice}>{money2(unitPrice(t))}</span>
          <span className={styles.itemUnit}>per {t.unit}</span>
        </span>
      )}
      // eslint-disable-next-line @next/next/no-img-element
      glyph={(t) => <span className={styles.glyph}>{t.thumb ? <img src={t.thumb} alt="" /> : <Icon name={ITEM_KIND_ICON[kindOf(t)]} size={20} weight={300} />}</span>}
      meta={(t) => [t.vendor ? `by ${t.vendor}` : null, t.category, t.subCategory].filter(Boolean).join(' · ')}   /* (REG-5077, REG-5081 — his t6 "B") every card's trade line carries the item's sub-category ("by Hafary · Tiling · Floor tiles"), at every width */   /* the vendor leads: the same tile from two suppliers must read apart at a glance — (Dane UAT 3.04) the price and the unit are the picture's, said once */
      usage={(t) => (t.usedBy === 0 ? 'Not on a quote yet' : `On ${t.usedBy} ${t.usedBy === 1 ? 'quote' : 'quotes'}`)}
      usageWord={(t) => (t.usedBy === 0 ? 'Not on a quote yet' : `${t.usedBy} quote${t.usedBy === 1 ? '' : 's'}`)}   /* (REG-653, Q-18) zero use, said one way */
      columns={[
        /* (REG-820) Status, as Templates › Quotes lists it (the status word and its note): 1.0's words — an item is Approved unless it waits */
        /* (the restore 2026-10-31, R-236) a default column again, with the proposer's name, as before the calm build */
        { key: 'status', label: 'Status', track: '176px' /* (Cut 9 2026-11-07, f1 — REG-5377) "Waiting for approval" whole: 16 · 133 · 24 (150 cut it to "Waiting for app…") */, sortable: (t) => (t.status === 'proposed' ? 0 : isPersonal(t) ? 1 : 2),
          cell: (t) => <span className={table.status}>{t.status === 'proposed' ? <ApprovalMark who={runsBook ? 'you' : null} /> : <span className={table.statusWord}>{isPersonal(t) ? 'Personal' : 'Approved'}</span>}   {/* (Round 19, ASK-C — REG-8079 · DOC-26) the outlined Tag in the waiting tone, never purple link text */}{t.status === 'proposed' && t.proposer ? <span className={table.statusNote}>by {t.proposer}</span> : isPersonal(t) ? <span className={table.statusNote}>Only you</span> : null}</span> },   /* (UAT round 2026-11-01, row 551) */
        /* (Vicky's fixes 2026-11-26, F1 — "fewer default columns so they fit 1440") at a desk the list opens on Item · Status · Unit · (Cost · Markup) ·
           Unit price · Trade · Sub-category so a 1314 frame at 1440 holds them and the ⋮'s band with no sideways scroll (it ran 766 past); Type, Vendor,
           Used by, Updated and Updated by rest in Column settings (`deskHidden`, `deskRest`), one press away. A phone's cards and a touch tablet's set are
           as before. */
        { key: 'kind', label: 'Type', track: '110px', deskHidden: true, cell: (t) => <span>{ITEM_KIND_LABEL[kindOf(t)]}</span> },
        { key: 'unit', label: 'Unit', track: '80px', /* (F1) 96 → 80: the unit and the head (75 measured) */ cell: (t) => <span className={styles.oneLine}>{t.unit}</span> },
        ...(costs ? [
          { key: 'cost', label: 'Cost', track: '120px', sortable: (t: Row) => t.costMinor, cell: (t: Row) => <span className={styles.num}>{money2(t.costMinor)}</span> },
          /* (the calm UI build 2026-10-27, the UI audit's 4-25) the markup as the quote shows it — the amount and its share of the cost ("S$60 (32%)") */
          { key: 'markup', label: 'Markup', track: '120px', sortable: (t: Row) => t.markupMinor, cell: (t: Row) => <span className={styles.num}>{markupWords(t)}</span> },
        ] : []),
        { key: 'price', label: 'Unit price', track: '130px', sortable: (t) => unitPrice(t), cell: (t) => <span className={styles.num}>{money2(unitPrice(t))}</span> },
        /* (pending modules S12) the share a purchase order from the quote orders on top — off until Column settings turns it on (a purchasing detail).
           (the calm UI build 2026-10-27, the UI audit's 4-12 · T-08 — sweep S5 #33's "--" retired in this list) an empty cell is quiet */
        { key: 'waste', label: 'Waste', track: '96px', hidden: true, sortable: (t) => t.wastePct ?? 0, cell: (t) => (t.wastePct ? <span className={styles.num}>{`${t.wastePct}%`}</span> : null) },
        /* (the calm UI build 2026-10-27, the UI audit's 4-01) the item's grouping is its Trade — Settings' Trades, the print's "by trade" */
        { key: 'category', label: 'Trade', track: '136px', /* (F1) 150 → 136 (101 measured) */ sortable: (t) => (t.category ?? '\uffff').toLowerCase(), cell: (t) => (t.category ? <span className={styles.oneLine}>{t.category}</span> : null) },
        /* (the sub-category in the list 2026-11-04, REG-5071 — Vicky's s8 "B") the item's sub-category inside its trade, right after it, shown by default;
           sorted as its neighbours (the empty ones last); an empty cell is quiet, as Trade's */
        { key: 'subCategory', label: 'Sub-category', track: '160px', sortable: (t) => (t.subCategory ?? '\uffff').toLowerCase(), cell: (t) => (t.subCategory ? <span className={styles.oneLine}>{t.subCategory}</span> : null) },
        { key: 'vendor', label: 'Vendor', track: '160px', deskHidden: true, sortable: (t) => (t.vendor ?? '\uffff').toLowerCase(), cell: (t) => (t.vendor ? <span className={styles.oneLine}>{t.vendor}</span> : null) },
        { key: 'used', label: 'Used by', track: '160px', deskHidden: true, sortable: true, cell: (t) => (t.usedBy > 0 ? <span className={styles.oneLine}>{t.usedBy} quote{t.usedBy === 1 ? '' : 's'}</span> : <span className={`${styles.oneLine} ${styles.muted}`}>Not on a quote yet</span>) },   /* (sweep S5 #9) one line, never cut */
      ]}
      onOpen={(t) => setEdit({ open: true, item: t })}
      onDuplicate={async (t) => { await settle(duplicatePriceBookItem(t.id)); snackbar({ message: `${t.name} duplicated` }); router.refresh() }}   /* (wave E, E7) a refusal throws its rule for the gallery to say */
      onRename={(t, name) => renamePriceBookItem(t.id, name)}
      onDelete={(t) => deletePriceBookItems([t.id])}
      deleteMessage={(t) => (t.usedBy > 1 ? `It’s on ${t.usedBy} quotes — they keep their lines. New quotes can’t pick it until you restore it from Deleted items.`   /* (Dane UAT 3.14) what stays, and what a delete stops */
        : t.usedBy === 1 ? 'It’s on 1 quote — it keeps its line. New quotes can’t pick it until you restore it from Deleted items.' : 'You can restore it from Deleted items.')}
      onRestore={(ids) => restorePriceBookItems(ids)} onDeleteForever={(ids) => deletePriceBookItemsForever(ids)} onEmptyTrash={() => emptyPriceBookItemTrash()}
      deletedMeta={{ label: 'Unit price', value: (t) => `${money2(unitPrice(t))} / ${t.unit}` }}
      empty={{ title: 'No items yet', help: runsBook ? 'Add an item, import your list from a spreadsheet, or save a line from a quote’s Items table (the line’s ⋮ › Price book › Save to Price book).' : 'Propose an item — an Owner or an Admin approves it for the studio.',
        /* (REG-735) the first run carries New ▾'s rows: a studio moving in has its list already, so Import leads; a Designer proposes */
        start: (place) => (runsBook
          ? { primary: { label: 'Import from a spreadsheet', icon: 'upload_file', onPress: () => setImportOpen(true) }, secondary: { label: 'New item', icon: 'add', onPress: () => setEdit({ open: true, item: null, folderId: place.folderId }) } }
          : { primary: { label: 'Propose an item', icon: 'add', onPress: () => setEdit({ open: true, item: null, folderId: place.folderId }) } }) }}>   {/* (sweep S5 #22) the help offers what this member can do */}
      <ItemDialog open={edit.open} item={editItem} onClose={() => setEdit({ open: false, item: null })} onSave={save} trades={data.trades} units={data.units} now={now} costs={costs} canAddTrade={runsBook} canAddUnit={runsBook} tradeMarkups={data.tradeMarkups} subNames={subNames}
                  proposing={!runsBook} personal={!!edit.personal} readOnly={editItem ? block(editItem) : null}
                  onBringBack={editItem && !block(editItem) ? (h) => bringBack(editItem, h) : undefined}
                  proposal={editItem && editItem.status === 'proposed' ? { by: editItem.proposer, at: editItem.createdAt.getTime(), canReview: runsBook, onApprove: (edited) => { if (editItem) return approve(editItem, edited) }, onSendBack: () => { if (editItem) askSendBack(editItem) } } : null} />
      {/* (REG-652, price book parity Q-04) Sending a proposal back needs its reason — it reaches the proposer in the bell and stays in the item's History. */}
      <NoteDialog open={!!sendBack} title="Send back" label="What should change?" action="Send back" busy={false} required maxLength={300}
                  help={`Goes to ${sendBack?.proposer ?? 'whoever proposed it'} in the bell. The item leaves the Price book; lines already on their quotes keep their figures.`}
                  onClose={() => setSendBack(null)} onSubmit={(note) => { const t = sendBack; setSendBack(null); if (t) void run('send the item back', async () => { await settle(sendBackPriceBookItem(t.id, note)); router.refresh() }, `${t.name} sent back to ${t.proposer ?? 'its proposer'}`) }} />
      {/* (REG-627, parity Q-18) Export My Items — 1.0's CSV export, on the house Export dialog: every live item with the columns the list shows. */}
      <ExportDialog open={!!exportShown} title="Export items" download={downloadItems} onClose={() => setExportShown(null)} scope={exportShown ? { all: exportable(items).length, shown: exportable(exportShown).length, noun: 'items' } : undefined}
                    option={proposedCount ? { label: 'Include items waiting for approval', checked: withProposed, onChange: setWithProposed } : undefined}
                    onDone={(name, format, count) => snackbar({ message: `Exported ${count ?? items.length} ${(count ?? items.length) === 1 ? 'item' : 'items'} as ${format} · ${name}` })} />
      <ImportItemsDialog open={importOpen} onClose={() => setImportOpen(false)} book={items} trades={data.trades} units={data.units} costs={costs}
                         onImport={(lines, vendor, match, kind) => { setImportOpen(false); void run('import the items', async () => {
                           const r = (await settle(importPriceBookItems(lines, vendor, match, kind))) as { added: number; updated: number; skipped: number; batch: ImportBatch; touched: string[] }; router.refresh()
                           const said = [r.added ? `${r.added} ${r.added === 1 ? 'item' : 'items'} added` : null, r.updated ? `${r.updated} updated` : null, r.skipped ? `${r.skipped} skipped` : null].filter(Boolean).join(' · ') || 'Nothing imported'
                           /* (UX audit S7) the list shows what came in (the "just imported" chip), and Undo takes the import back — added rows go,
                              updated rows take their old values from History */
                           if (r.touched.length) { setImported(new Set(r.touched)); setFocus({ key: 'imported' }) }
                           const undoable = r.batch.added.length + r.batch.changes.length > 0
                           snackbar({ key: 'price-book-import', message: said, ...(undoable ? { actionLabel: 'Undo', onAction: () => { void run('undo the import', async () => {
                             const u = (await settle(undoPriceBookImport(r.batch))) as { removed: number; restored: number }; setImported(null); router.refresh()
                             snackbar({ key: 'price-book-import', message: `Import undone${[u.removed ? ` — ${u.removed} ${u.removed === 1 ? 'item' : 'items'} removed` : '', u.restored ? `${u.removed ? ',' : ' —'} ${u.restored} put back as ${u.restored === 1 ? 'it was' : 'they were'}` : ''].join('')}` })
                           }) } } : {}) })
                         }) }} />
      <BulkEditDialog open={!!bulkEdit} kind={bulkEdit?.kind ?? 'category'} count={bulkEdit?.ids.length ?? 0} categories={data.trades} vendors={data.vendors} onClose={() => setBulkEdit(null)}
                      onApply={(change) => {
                        const b = bulkEdit; setBulkEdit(null); if (!b) return
                        /* (sweep S5 #11) the page's Undo: the one field changed, put back on each item as it was */
                        const prev = items.filter((i) => b.ids.includes(i.id)).map((i) => ({ id: i.id, ...(change.category !== undefined ? { category: i.category ?? null } : {}), ...(change.vendor !== undefined ? { vendor: i.vendor ?? null } : {}), ...(change.markupPct !== undefined ? { markupMinor: i.markupMinor } : {}) }))
                        void run('change the items', async () => { const v = await settle(bulkUpdatePriceBookItems(b.ids, change)); const n = typeof v === 'number' ? v : b.ids.length; b.clear(); router.refresh()
                          snackbar({ message: `${n} ${n === 1 ? 'item' : 'items'} changed`, actionLabel: 'Undo', onAction: () => { void run('undo the change', async () => { await settle(undoBulkPriceBook(prev)); router.refresh() }, 'Change undone') } }) })
                      }} />
      <SuggestSubCategoriesDialog open={!!suggest} ids={suggest?.ids ?? []} busy={suggestBusy} onClose={() => { if (!suggestBusy) setSuggest(null) }} onApply={(picks) => { void applySubs(picks) }} />
      <ConfirmDialog open={!!bulkDelete} title={`Delete ${bulkDelete?.ids.length ?? 0} ${bulkDelete?.ids.length === 1 ? 'item' : 'items'}?`} confirmLabel="Delete"
                     message="Quotes already carrying them keep their lines. New quotes can’t pick them until you restore them from Deleted items."
                     onCancel={() => setBulkDelete(null)} onConfirm={() => { const b = bulkDelete; setBulkDelete(null); if (b) void run('delete the items', async () => { await settle(deletePriceBookItems(b.ids)); b.clear(); router.refresh() }, { message: `${b.ids.length} ${b.ids.length === 1 ? 'item' : 'items'} deleted`, actionLabel: 'Undo', onAction: () => { void run('restore the items', async () => { await settle(restorePriceBookItems(b.ids)); router.refresh() }, 'Items restored') } }) }} />
    </LibraryGallery>
  )
}
