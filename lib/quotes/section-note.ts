/**
 * (SN — Yash's INV-115, built in 2.0 on Vicky's word, 2026-11-05; REG-5082…) A section's own note, in words: whether it reaches the paper as the
 * quote's template lays the lines out, and what the Items table's mark, the Section note dialog's saves and its Clear say about it. Pure, client
 * safe. Where a note prints is worked out by the print's own function (`sectionNotePlaces` in lib/templates/item-sections.ts) — never guessed.
 *
 * Yash says "the studio note"; 2.0 says **the trade’s note** (Settings › Quotes & pricing › Trades › Trade note), so the words here do.
 */
import { isBlankHtml } from './text'

/**
 * Where a section's own note stands on the paper:
 *  · `prints` — it prints under the section's band (or under a trade / room band named after the section);
 *  · `template` — no Items block of the template prints section notes;
 *  · `category` · `room` · `section` — the template files the lines by trade / room / print group and no band carries this section's name;
 *  · `one-line` — the section (or the section it sits in) prints as one line;
 *  · `declined` — the client declined it, so it doesn't print;
 *  · `no-lines` — none of its lines prints inside it (hidden from the client, optional works printed apart, declined).
 */
export type NotePlace = 'prints' | 'template' | 'category' | 'room' | 'section' | 'one-line' | 'declined' | 'no-lines'

/** The note a section holds of its own — its words or its formatted copy (a picture counts). The print's own test (`ownNote`), with a formatted
    copy that holds nothing read as none. */
export const hasOwnNote = (i: { description?: string | null; descriptionHtml?: string | null }) =>
  !!((i.description ?? '').trim() || (i.descriptionHtml && !isBlankHtml(i.descriptionHtml)))

/** What Clear writes: the note empty — the section prints its trade's note again, where the template prints notes. */
export const CLEARED_NOTE = { description: '', descriptionHtml: null } as const

const BY: Record<'category' | 'room' | 'section', string> = { category: 'trade', room: 'room', section: 'print group' }

/** Why a note doesn't print, as the end of a sentence (invented copy, SN); null when it prints. */
export function whyNoteStays(place: NotePlace): string | null {
  switch (place) {
    case 'prints': return null
    case 'template': return 'this template doesn’t print section notes'
    case 'one-line': return 'the section prints as one line, so its note doesn’t'
    case 'declined': return 'a declined section doesn’t print'
    case 'no-lines': return 'none of its lines prints in it, so its note doesn’t'
    default: return `this template prints by ${BY[place]}, so it doesn’t print`
  }
}

/** The mark's tooltip beside a section's name: "Prints a note" (Yash's words) — or what keeps it off the paper. */
export const noteMarkWords = (place: NotePlace) => { const why = whyNoteStays(place); return why ? `Has a note — ${why}` : 'Prints a note' }

/** The snackbar after the dialog's Save: "Section note saved — it prints under “Painting”" (Yash's words), or why it doesn't print. */
export const noteSavedWords = (place: NotePlace, name: string) => {
  const why = whyNoteStays(place)
  return `Section note saved — ${why ?? `it prints under “${name.trim() || 'New section'}”`}`
}

/** The snackbar after Clear: the trade's note prints in its place only where the trade has one and the section's note had a place to print. */
export const noteClearedWords = (place: NotePlace, tradeNote: string | null | undefined) =>
  place === 'prints' && tradeNote?.trim() ? 'Section note cleared — the trade’s note prints' : 'Section note cleared'

/** An Undo pressed after the note changed again (invented copy, the house "Couldn’t undo — the table changed since"). */
export const NOTE_UNDO_STALE = 'Couldn’t undo — the note changed since'
