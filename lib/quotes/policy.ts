/**
 * (REG-625, quote editor parity Q-28 · Q-29) Who may delete a quote, and whether its validity has run out — pure, client-safe.
 */
import { milestoneOf } from '@/lib/leads/journey'   // (lead stages 2026-11-04)
import { daysFromToday } from '@/lib/format'
import { allows } from '@/lib/settings/role-resolve'   // (the pending calls build 2026-11-03, card p1-b1) the one resolver

/** Owners, Admins and the member who created the quote delete it, restore it, and delete it forever. */
export const canDeleteQuote = (viewer: { id: string | null; role: string | null | undefined }, q: { createdBy: string | null }) =>
  allows(viewer, 'delete-quote', viewer.role === 'Owner' || viewer.role === 'Admin' || (!!viewer.id && q.createdBy === viewer.id))   // (p1-b1) a role's tick or the member's exception first
export const DELETE_RULE = 'Only an Owner, an Admin or whoever created a quote deletes it'

/**
 * A quote out with the client whose Valid until has passed: the studio sees it marked (nothing is blocked — 1.0 never enforced its
 * date either). Passed = the day after the date, in the demo's own day (a date is a whole day).
 */
export function validityPassed(q: { status: string; validUntil: Date | number | null }, now: number): boolean {
  if (q.status !== 'Sent to Client' || q.validUntil == null) return false
  return daysFromToday(q.validUntil, now) < 0   // (Vicky's fixes 2026-11-26 — one clock) the day after its date, on the studio's calendar
}

/* ── (Cut 8 2026-11-05 — c9, Yash's answer on the Cut 7 page, built on Vicky's word; partly reverses REG-625 Q-28 — "any quote may be deleted
   softly") A Confirmed or Signed quote holds the client's agreement, so it is archived, never deleted: Archive takes Delete's place in every ⋮ and
   bulk bar that offers it, and the server refuses the delete with the rule (an approved variation order keeps its own, MI-104). ── */
/** Whether a quote is archived instead of deleted: a quote (not a variation order) the client confirmed or signed. */
export const archivesInstead = (q: { status: string; kind?: string | null }) => q.kind !== 'variation' && (q.status === 'Signed' || q.status === 'Confirmed')
/** The server's words for a refused delete (invented copy). */
export const agreedDeleteRule = (status: string) => (status === 'Signed' ? 'A signed quote holds the client’s signature — archive it instead' : 'A confirmed quote holds the client’s agreement — archive it instead')
/** The snackbar after a Delete: how many went, and why any stayed. (Cut 8 — c9) `agreed`: confirmed or signed quotes the delete left — archive them. */
export function deletedLine(r: { deleted: number; refused: number; agreed?: number }): string {
  const agreed = r.agreed ?? 0, others = Math.max(0, r.refused - agreed)
  if (!r.deleted) return agreed && !others ? `Nothing was deleted — ${agreed === 1 ? 'a confirmed or signed quote is' : 'confirmed and signed quotes are'} archived instead` : r.refused ? `${DELETE_RULE}.` : 'Nothing to delete'
  const done = r.deleted === 1 ? 'Quote deleted' : `${r.deleted} quotes deleted`
  if (agreed && !others) return `${done} — ${agreed} confirmed or signed ${agreed === 1 ? 'quote stays: archive it' : 'quotes stay: archive them'} instead`
  return r.refused ? `${done} — ${r.refused} left: only its creator, an Owner or an Admin deletes a quote${agreed ? ', and a confirmed or signed one is archived instead' : ''}` : done
}
/** (Cut 8 — c9) The snackbar after an Archive of several. */
export const archivedLine = (n: number) => (n === 1 ? 'Quote archived' : `${n} quotes archived`)

/* ── (the close-out round 2026-10-31 — the calm UI build's "found on the way") A signed quote keeps its paper ── */

/** The Template card's test (the calm UI build's 4-10): a signed quote keeps the template it was signed with — the card offers no Change, the
    Preview and the editor offer no picker, and `setQuoteTemplate` refuses it on the server. */
export const keepsItsTemplate = (status: string) => status === 'Signed'
export const SIGNED_TEMPLATE_RULE = 'A signed quote keeps the template it was signed with'

/** (the restore 2026-10-31 — Vicky's call: a signed quote keeps what the client signed) The client view's twin of `keepsItsTemplate` — the same
    test: on a signed quote "What your client sees" reads only (the Preview's panel, the editor's Client view pane) and `saveQuoteClientView`
    refuses it on the server. 1.0 locks a quote from Submitted and keeps the signed snapshot; 2.0 keeps a signed contract's copy. */
export const keepsItsClientView = (status: string) => keepsItsTemplate(status)
export const SIGNED_VIEW_RULE = 'A signed quote keeps what the client signed'
/** Where the refused control is: the way to show the client something else after signing. */
export const SIGNED_VIEW_HOW = 'To show your client something else, revise it — the signed version stays in Version history.'

/* ── (the pending calls build 2026-11-03 — card c06, his call 6; reverses REG-624 Q-04's "no hard lock" for Confirmed and Signed only) What the
   client signed or confirmed is what the studio keeps: the quote's lines (items, parts, sub-lines, sections, their quantities — an area's too —
   discounts, Price book inserts, paste, fill), its Terms and its Notes read only, on the screen and on the server. Revise is the one way to
   change them: it keeps the agreed version whole and opens the next. With client stays editable. The client-view lock (`keepsItsClientView`)
   is the same idea and stays. ── */
/** Whether the quote's lines, Terms and Notes stay as the client agreed them. */
export const keepsItsLines = (status: string) => status === 'Signed' || status === 'Confirmed'
/** (Yash's designs 2026-11-05 — found on the way #1, a bug fix against REG-4736) The same two statuses as a list, for a write that reaches many
    quotes' lines at once (Settings › Trades' rename and merge skip them, so a signed or confirmed quote's paper never changes after the client
    agreed — Yash's INV-116 safety rule). */
export const LINES_KEPT_STATUSES = ['Signed', 'Confirmed'] as const
/** The server's words for a refused write (invented copy, the card's): a signed quote keeps what the client signed — REG-3597's words. */
export function linesLockRule(status: string, variation = false): string {
  if (status === 'Signed') return SIGNED_VIEW_RULE
  return variation ? 'An approved variation order keeps what the client approved' : 'A confirmed quote keeps what the client confirmed'
}
/** (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`; invented copy) A member who reads a quote only because it waits on their answer: what a change they reach for says. */
export const REVIEW_RULE = 'You’re reading this quote to answer it — its lead’s members change it'
/** (Cut 9 — G1; invented copy) The lock line for that member, on every section that carries one. */
export const REVIEW_LINE = 'You’re reading this to answer it. It’s on a lead you aren’t on, so its members change it.'
/** How the lock says it: "signed" / "confirmed" (a variation order's Confirmed is "approved"). */
export const lockVerb = (status: string, variation = false) => (status === 'Signed' ? 'signed' : variation ? 'approved' : 'confirmed')
/** "Ryan" — the client's first name, as the lock lines say it; "the client" without one. */
export const lockWho = (name: string | null | undefined) => (name ?? '').trim().split(/\s+/)[0] || 'the client'
/** The Items card's lock line (card c06): "Signed — these lines stay as Ryan signed them. To change a line, revise." */
export const linesLockLine = (status: string, client: string | null | undefined, variation = false) =>
  `${status === 'Signed' ? 'Signed' : variation ? 'Approved' : 'Confirmed'} — these lines stay as ${lockWho(client)} ${lockVerb(status, variation)} them. To change a line, revise.`
/** Terms and Notes' lock line: "Signed — the terms stay as Ryan signed them. To change them, revise." (Yash's designs 2026-11-05, B14) General info's
    too: "Signed — the details stay as Ryan signed them. To change them, revise." (invented copy, on the card's pattern) */
/* (Cut 8 2026-11-05 — c6p) …and the payment schedule's: "Signed — the payments stay as Ryan signed them. To change them, revise." (invented copy) */
export const textLockLine = (status: string, client: string | null | undefined, what: 'terms' | 'notes' | 'details' | 'payments', variation = false) =>
  `${status === 'Signed' ? 'Signed' : variation ? 'Approved' : 'Confirmed'} — the ${what} stay as ${lockWho(client)} ${lockVerb(status, variation)} them. To change them, revise.`

/* (the pending calls build 2026-11-03 — card c02-r197) A quote's follow-up closes itself when it is confirmed or signed (lib/quotes/follow-up.ts):
   on such a quote the empty Follow up cell's add stays, in grey, and says that a reminder set now is the studio's to close (invented copy). */
export function reminderWarning(status: string): string | null {
  if (status === 'Signed') return 'Set a reminder — a signed quote doesn’t close it for you'
  if (status === 'Confirmed') return 'Set a reminder — a confirmed quote doesn’t close it for you'
  return null
}

/* ── (UX audit 2026-09-30, Q1 · Q3) The quote's status and the lead's next stage ── */

/** The statuses the client holds the quote in — past the studio's own approval. */
export const CLIENT_STATUSES = ['Sent to Client', 'Confirmed', 'Signed'] as const
const isClientStatus = (s: string) => (CLIENT_STATUSES as readonly string[]).includes(s)

/**
 * (Q3, supersedes REG-176's one-tap menu for these rows · extends REG-590) With approval required, nothing reaches the client's statuses
 * before an approver's OK: a member who does not approve can't mark a Draft — or a quote still waiting for approval — Sent to Client,
 * Confirmed or Signed. `null` = allowed. The server holds the same rule (`setQuoteStatus`).
 */
export function statusBlock(o: { target: string; current: string; approval: string; approver: boolean; /** (Round 19, DOC-09) who a quote waiting for approval waits on */ waitsOn?: string | null }): string | null {
  if (o.approval !== 'required' || o.approver || !isClientStatus(o.target)) return null
  /* (Round 19, DOC-09 — REG-8085) a quote already sent for approval is not told to send it: it says whose OK it waits for */
  if (o.current === 'Sent for Approval') return `Waiting for ${o.waitsOn ?? 'an approver'}’s OK — it opens once it’s approved`
  return o.current === 'Draft' ? 'It needs an approver’s OK first — send it for approval' : null
}
/**
 * (the sales demo 2026-11-30, audit Q4) A Confirmed or Signed quote never goes back to Draft from a status menu — what the client agreed stays;
 * a change goes through Revise. `null` = allowed. The server holds the same rule (`setQuoteStatus`); a variation order has its own
 * (`variationStatusBlock`). Words: invented copy, in the lock lines' voice.
 */
export function revertBlock(o: { target: string; current: string; variation?: boolean }): string | null {
  if (o.variation || o.target !== 'Draft' || !keepsItsLines(o.current)) return null
  return `${o.current} — revise it to change it`
}
/** The status row's own reason, short enough for the row (the menu's meta). */
export const STATUS_BLOCK_META = 'needs approval'

/** Marked by hand from a status menu, these send nothing — the menu asks first (Q3). */
export const asksBeforeMarking = (s: string) => isClientStatus(s)

/** The lead's stages before Quote Sent: a quote that reaches the client there offers the lead's next stage (Q1). */
export const BEFORE_QUOTE_SENT = ['New', 'Contacted', 'Met'] as const
/** Whether a quote at `status` on a lead at `stage` offers "Move to Quote Sent" — sent to the client or confirmed, the lead not there yet. */
/* (lead stages 2026-11-04 — REG-5026) a studio's own stage before Quote Sent counts as the built-in stage before it (its milestone) */
export const offersQuoteSent = (stage: string | null | undefined, status: string) =>
  !!stage && (BEFORE_QUOTE_SENT as readonly string[]).includes(milestoneOf(stage) ?? stage) && (status === 'Sent to Client' || status === 'Confirmed')
