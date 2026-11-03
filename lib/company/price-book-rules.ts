/**
 * (REG-652, price book parity Q-03 · Q-04) Who changes the price book. Owners and Admins add, edit, delete, import and make bulk changes;
 * every member reads the book and uses it on quotes; a Designer (or a Manager) **proposes** a new item — it is on their own quotes at
 * once and offered to no one else until an Owner or an Admin approves it or sends it back with a note. My Sections are the Owners' and
 * Admins' to change. Pure, client-safe: the galleries, the quote editor and the actions read the same words.
 *
 * (UAT round 2026-11-01, row 551 — Style ID: "a personal line-item feature … for their individual use, automatically excluding these
 * entries from the master Price List so they remain visible only to the creator") A **personal** item (`status` 'personal'): any member
 * keeps one for themselves. Only its maker sees it, picks it onto a quote and changes it — never an Owner or an Admin, never the studio's
 * book, never a proposal. The shared book stays the Owners' and Admins' to change.
 */
type Viewer = { id: string | null; role: string | null | undefined }
import { allows } from '@/lib/settings/role-resolve'   // (the pending calls build 2026-11-03, card p1-b1) the one resolver
type Item = { status: string; createdBy: string | null }

export const BOOK_RULE = 'Only an Owner or an Admin changes the price book'
export const SECTION_RULE = 'Only an Owner or an Admin saves or changes the Price book’s sections'
export const PROPOSED_LINE = 'Proposed — an Owner or an Admin approves it before the studio uses it'
/** (row 551) A personal item's rule, said where it refuses — the maker's own, no one else's. */
export const PERSONAL_RULE = 'A personal item is its maker’s own — only they change it'
/** (row 551) What a personal item is, in one line — the dialog's, the menu's and the list's help. *(invented copy)* */
export const PERSONAL_LINE = 'Only you see it and add it to your quotes — it never joins the studio’s Price book'
/** (row 551) …the same, short — a menu row's help line under a narrow menu. *(invented copy)* */
export const PERSONAL_SHORT = 'Only you see it — never in the studio’s Price book'
export const PERSONAL = 'personal'
export const runsBook = (v: Viewer) => allows(v, 'price-book', v.role === 'Owner' || v.role === 'Admin')   // (p1-b1) a role's tick or the member's exception first — approving proposals and the sections follow it
const made = (v: Viewer, i: Item) => !!v.id && i.createdBy === v.id
const own = (v: Viewer, i: Item) => i.status === 'proposed' && made(v, i)
export const isPersonal = (i: { status: string }) => i.status === PERSONAL

/** Why `viewer` may not change this item, else null — a Designer changes only their own proposal; a personal item only its maker. */
export const itemChangeBlock = (v: Viewer, i: Item): string | null => (isPersonal(i) ? (made(v, i) ? null : PERSONAL_RULE) : runsBook(v) || own(v, i) ? null : BOOK_RULE)
/** Whether `viewer` sees and is offered the item: every live item, and their own proposals (an Owner or an Admin sees every proposal in the
    book); a personal item, its maker alone. */
export const itemVisible = (v: Viewer, i: Item) => (isPersonal(i) ? made(v, i) : i.status !== 'proposed' || runsBook(v) || own(v, i))
/** Whether a quote may take the item for `viewer`: live, or their own proposal or personal item — a proposal waits for its approval before
    anyone else uses it; a personal item is never anyone else's. */
export const itemPickable = (v: Viewer, i: Item) => (isPersonal(i) ? made(v, i) : i.status !== 'proposed' || own(v, i))
/** The status a new item from `viewer` starts in — (row 551) `personal` when they keep it for themselves. */
export const newItemStatus = (v: Viewer, personal = false) => (personal ? PERSONAL : runsBook(v) ? 'live' : 'proposed')
