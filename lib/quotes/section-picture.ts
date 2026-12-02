/**
 * (Urban Home's sheet 2026-11-21 — UHD-154, Urban Home's row 518: "one larger room picture spanning several lines"; Vicky: "go with your
 * recommendations and build them") A section's one picture, in words: what the Items table's mark beside the section's name and the ⋮'s snackbars
 * say about it. Where a picture prints is worked out by the print's own function (`sectionPicturePlaces` in lib/templates/item-sections.ts) — never
 * guessed. The picture is the section row's `thumb` (a section row is a `quote_items` row — no new column), chosen from the lead's files or an
 * upload through the line photo's own picker. Pure, client safe. *(invented copy: every sentence here)*
 */
import type { PicturePlace } from '@/lib/templates/item-sections'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/** Whether a section row may carry a picture: a top section — a sub-section prints inside its section's run and carries none. */
export const holdsPicture = (i: { kind: string; parentId?: string | null }) => i.kind === 'group' && !i.parentId

const BY: Record<'category' | 'room' | 'section', string> = { category: 'trade', room: 'room', section: 'print group' }

/** Why a picture doesn't print, as the end of a sentence; null when it prints. */
export function whyPictureStays(place: PicturePlace): string | null {
  switch (place) {
    case 'prints': return null
    case 'template': return 'this template prints no section pictures'
    case 'one-line': return 'the section prints as one line, so its picture doesn’t'
    case 'declined': return 'a declined section doesn’t print'
    case 'no-lines': return 'none of its lines prints in it, so its picture doesn’t'
    default: return `this template prints by ${BY[place]}, so it doesn’t print`
  }
}

/** The mark's tooltip beside a section's name while it holds a picture. */
export const pictureMarkWords = (place: PicturePlace) => { const why = whyPictureStays(place); return why ? `Has a picture — ${why}` : 'Prints its picture beside its lines' }

/** The snackbar after a picture is added or changed: "Picture added to “Kitchen” — it prints beside its lines", or why it doesn't print. */
export const pictureSavedWords = (place: PicturePlace, name: string, changed: boolean) => {
  const why = whyPictureStays(place)
  const who = `“${name.trim() || 'New section'}”`
  return `${changed ? `${possessive(who)} picture changed` : `Picture added to ${who}`} — ${why ?? 'it prints beside its lines'}`
}

/** The snackbar after Remove picture. */
export const pictureRemovedWords = (name: string) => `Picture removed from “${name.trim() || 'New section'}”`

/** The menu's rows: Add a picture… while it has none, then Change picture… · Remove picture. */
export const PICTURE_ADD = 'Add a picture…'
export const PICTURE_CHANGE = 'Change picture…'
export const PICTURE_REMOVE = 'Remove picture'

/** The picker's refusal of a file that isn't a picture, for a section. */
export const NOT_A_PICTURE = 'Choose a picture — a section shows a photo'

/** An Undo pressed after the picture changed again (the house "Couldn’t undo — … changed since"). */
export const PICTURE_UNDO_STALE = 'Couldn’t undo — the picture changed since'
