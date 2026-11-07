'use client'

import { createContext, useContext, useRef, useState } from 'react'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { Tooltip } from '@/components/om/tooltip'
import { DropdownDivider, DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import type { QuoteItem } from '@/lib/db/schema'
import type { ItemPatch } from '@/app/quotes/items-actions'
import type { ItemsView } from '@/lib/quotes/items-model'
import { TRADES_RULE } from '@/lib/settings/trades'
import { ADD_TO_STUDIO, NO_TRADE, noteHolderWhy } from '@/lib/quotes/trade-bucket'
import { DescriptionDialog } from './description-dialog'
import { SectionNoteMark, useSectionNoteDialog } from './section-note'
import { lockRuleOf, useQuoteLock } from './lock-context'
import tableStyles from './items-table.module.css'
import cardStyles from './item-cards.module.css'

/**
 * (RBI1 — Yash's shared "bucket kebab", built in 2.0 on Vicky's word 2026-11-05; REG-5140…) A trade's bucket in View by: Trade carries a ⋮ —
 * the house row kebab (faint at rest and the pill on hover or focus at a desk, REG-575; always there under a finger, REG-273) on the bucket's
 * frozen Total, the cards' 36 kebab on a phone's or an upright tablet's bucket heading — with Yash's four rows in 2.0's words:
 * **Rename trade…** (B7) · **Section note…** (the section the trade's band prints its note from) · **Set a lump sum…** / **Edit lump sum…**
 * (B4) · **Add to the studio’s trades** (B6, a trade the studio doesn't list). A confirmed or signed quote rests every row that would change
 * its lines with the lock's words in the row (REG-728); adding a trade to the studio's list changes no quote, so it stays. Not on "No trade".
 */
export type TradeBucketInfo = {
  /** why Rename trade… rests (a studio trade this quote doesn't use) — null when it is live */
  renameWhy: string | null
  /** the section whose note the trade's band prints — the first named after it (the print's rule) */
  noteSection: QuoteItem | null
  /** the trade's lump sum, when it has one */
  lump: QuoteItem | null
  /** the studio lists the trade (Settings › Quotes & pricing › Trades) */
  listed: boolean
}
export type TradeBucket = {
  /** the table's View by — the ⋮ is View by: Trade's; a line's lump sum row is the other views' */
  view: ItemsView
  info: (trade: string) => TradeBucketInfo
  /** the section whose note the trade's band prints (the bucket's note mark reads it on every render — `info` is read when a menu opens) */
  noteSection: (trade: string) => QuoteItem | null
  /** an Owner or an Admin — the studio's trades are theirs to change */
  runsStudio: boolean
  onRename: (trade: string) => void
  onLumpSum: (trade: string) => void
  onAddToStudio: (trade: string) => void
  /** the section note's patch (its dialog saves through the Items card's own save — SN) */
  onPatch: (id: string, patch: ItemPatch) => void
  tradeNotes?: Record<string, string>
  brandColors: Record<string, string>
}
export const TradeBucketContext = createContext<TradeBucket | null>(null)

/** The bucket's ⋮ and its menu. `look`: the grid's row kebab (`row`) or the cards' heading (`card`). */
export function BucketMenu({ trade, look = 'row' }: { trade: string; look?: 'row' | 'card' }) {
  const ctx = useContext(TradeBucketContext)
  const lock = useQuoteLock()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  if (!ctx || ctx.view !== 'category' || trade === NO_TRADE) return null
  const info = open || note ? ctx.info(trade) : null   // read when the menu or the note opens — never on every row's render
  const rule = lock ? lockRuleOf(lock) : null
  const pick = (run: () => void) => { setOpen(false); run() }
  return (
    <>
      <span ref={anchor} className={look === 'row' ? tableStyles.kebab : cardStyles.kebab} data-open={open || undefined} data-testid="bucket-more">
        {look === 'row' ? (
          <Tooltip label="More options" disabled={open}>
            <span className={tableStyles.float}>
              <IconButton icon="more_vert" label={`More options for ${trade}`} variant="primary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} />
            </span>
          </Tooltip>
        ) : (
          <Tooltip label="More options" disabled={open}><IconButton icon="more_vert" label={`More options for ${trade}`} variant="bare" iconSize={24} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} /></Tooltip>
        )}
      </span>
      <PortalMenu open={open && !!info} anchor={anchor} onClose={() => setOpen(false)} role="menu" width={MENU_WIDTH.wide} align="right" sheetTitle={trade}>
        {info ? <div data-testid="bucket-menu">
          <DropdownItem testId="bucket-rename" disabled={!!rule || !!info.renameWhy} title={rule ?? info.renameWhy ?? undefined} onSelect={() => pick(() => ctx.onRename(trade))}>Rename trade…</DropdownItem>
          <DropdownItem testId="bucket-note" disabled={!!rule || !info.noteSection} title={rule ?? (info.noteSection ? undefined : noteHolderWhy(trade))} onSelect={() => pick(() => setNote(true))}>Section note…</DropdownItem>
          <DropdownItem testId="bucket-lump" disabled={!!rule} title={rule ?? undefined} onSelect={() => pick(() => ctx.onLumpSum(trade))}>{info.lump ? 'Edit lump sum…' : 'Set a lump sum…'}</DropdownItem>
          {info.listed || lock?.review ? null : (
            <>
              <DropdownDivider />
              <DropdownItem testId="bucket-add-studio" disabled={!ctx.runsStudio} title={ctx.runsStudio ? undefined : TRADES_RULE} onSelect={() => pick(() => ctx.onAddToStudio(trade))}>{ADD_TO_STUDIO}</DropdownItem>
            </>
          )}
        </div> : null}
      </PortalMenu>
      {info?.noteSection ? <BucketNote section={info.noteSection} open={note} onClose={() => setNote(false)} /> : null}
    </>
  )
}

/** (REG-5149, Yash's INV-115 on the bucket: "the bucket row shows a small notes icon … when one is set") the mark beside the trade's name while the
    section its band prints from holds a note of its own — SN's own mark and words ("Prints a note", or why it doesn't). */
export function BucketNoteMark({ trade, inButton = false }: { trade: string; inButton?: boolean }) {
  const ctx = useContext(TradeBucketContext)
  if (!ctx || ctx.view !== 'category' || trade === NO_TRADE) return null
  const section = ctx.noteSection(trade)
  return section ? <SectionNoteMark item={section} inButton={inButton} /> : null
}

/** The Section note dialog of the section the trade's band prints its note from — SN's own (Use the trade’s note, Clear, its snackbars, Undo). */
function BucketNote({ section, open, onClose }: { section: QuoteItem; open: boolean; onClose: () => void }) {
  const ctx = useContext(TradeBucketContext)
  const patch = (p: ItemPatch) => ctx?.onPatch(section.id, p)
  const d = useSectionNoteDialog(section, patch)
  return (
    <DescriptionDialog open={open} name={section.name} nameHtml={section.nameHtml} kind="section" value={section.description ?? ''} html={section.descriptionHtml} onClose={onClose}
                       tradeNote={ctx?.tradeNotes?.[section.name.trim().toLowerCase()]} line={{ priceBookItemId: section.priceBookItemId, category: section.category }} brandColors={ctx?.brandColors ?? {}}
                       tradeNoteHtml={d.tradeNoteHtml} onClear={d.onClear} onSave={d.onSave ?? patch} />
  )
}
