'use client'

import { createContext, useContext, useId, type MouseEvent } from 'react'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import type { QuoteItem } from '@/lib/db/schema'
import type { ItemPatch } from '@/app/quotes/items-actions'
import { CLEARED_NOTE, hasOwnNote, noteMarkWords, type NotePlace } from '@/lib/quotes/section-note'
import styles from './items-table.module.css'

/**
 * (SN — Yash's INV-115, built in 2.0 on Vicky's word 2026-11-05; REG-5082…) What the Items table and its cards know about a section's own note:
 * where each section's note stands on the paper (the quote editor works it out from the template the quote prints through, with the print's own
 * `sections()`), the trades' notes as written (the dialog's *Use the trade’s note* keeps their formatting), and the one save that says what it
 * did — the dialog's Save and Clear, each with its snackbar and Undo (items-section.tsx).
 */
export type SectionNotes = {
  /** by section id; a section not in it (just added) reads as printing — the next render has it */
  places: Readonly<Record<string, NotePlace>>
  /** the trades' notes as stored — plain words or the rich editor's HTML — by the trade's name in lower case */
  tradeNotesRaw: Readonly<Record<string, string>>
  /** a section's note saved or cleared from its dialog */
  save: (item: QuoteItem, patch: ItemPatch, how: 'save' | 'clear') => void
}
export const SectionNotesContext = createContext<SectionNotes | null>(null)

export const placeOf = (notes: SectionNotes | null, id: string): NotePlace => notes?.places[id] ?? 'prints'

/**
 * The Section note dialog's extra props for a section — the trade's note as written, Save and (with a note of its own) Clear through the
 * Items card's save. `onPatch` is the plain row patch, kept for a host with no Items card around it. A line gets nothing.
 */
export function useSectionNoteDialog(item: QuoteItem, onPatch: (p: ItemPatch) => void): { tradeNoteHtml?: string; onSave?: (p: ItemPatch) => void; onClear?: () => void } {
  const notes = useContext(SectionNotesContext)
  if (item.kind !== 'group') return {}
  const key = item.name.trim().toLowerCase()
  return {
    tradeNoteHtml: notes?.tradeNotesRaw[key],
    onSave: (p) => { if (notes) notes.save(item, p, 'save'); else onPatch(p) },
    onClear: hasOwnNote(item) ? () => { if (notes) notes.save(item, { ...CLEARED_NOTE }, 'clear'); else onPatch({ ...CLEARED_NOTE }) } : undefined,
  }
}

/**
 * The mark beside a section's name while it holds a note of its own (Yash's `notes` glyph): the house tooltip says whether it prints — "Prints
 * a note", or what keeps it off the paper — on a hover, a keyboard stop or a finger's tap. `inButton`: on the phone's card the name sits in the
 * card's press (a section folds on the tap), so the mark takes no tab stop there (the card's press describes it instead) and its tap opens the
 * bubble without folding the section.
 */
export function SectionNoteMark({ item, inButton = false, describedBy }: { item: QuoteItem; inButton?: boolean; describedBy?: string }) {
  const notes = useContext(SectionNotesContext)
  if (item.kind !== 'group' || !hasOwnNote(item)) return null
  const place = placeOf(notes, item.id)
  const words = noteMarkWords(place)
  const mark = (
    <Tooltip label={words} tap={inButton}>
      <span className={styles.noteMark} data-testid="section-note-mark" data-prints={place === 'prints' || undefined} {...(inButton ? { 'aria-hidden': true } : { tabIndex: 0, role: 'img', 'aria-label': words })}>
        <Icon name="notes" size={16} weight={300} />
      </span>
    </Tooltip>
  )
  if (!inButton) return mark
  /* inside the card's press: the tap is the bubble's, never the fold's */
  return (
    <span className={styles.noteMarkHold} onClick={(e: MouseEvent) => e.stopPropagation()}>
      {mark}
      {describedBy ? <span id={describedBy} hidden>{words}</span> : null}
    </span>
  )
}

/** An id for the card's press to point at the mark's words. */
export const useNoteMarkId = () => `note-mark-${useId().replace(/:/g, '')}`
