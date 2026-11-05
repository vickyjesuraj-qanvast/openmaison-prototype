/**
 * (Cut 8 2026-11-05 — Yash's condition on rbh2) What a quote editor's save says when the quote can no longer take it, and the header's words for
 * it. Pure, client-safe: the server's rules (lib/quotes/edit-guard.ts) and the editor's header read the same sentences.
 */

/** The quote went to Deleted Quotes (or was deleted for good) while the page was open — S44I's words (items-actions' GONE_QUOTE). */
export const QUOTE_DELETED_RULE = 'This quote was deleted since it was opened'
/** Its lead went to Deleted Leads (invented copy). */
export const QUOTE_LEAD_DELETED_RULE = 'This quote’s lead was deleted'
/** Archived — from a list, another tab, or opened by its address while archived (invented copy; the lists' "Archived quotes"). */
export const QUOTE_ARCHIVED_RULE = 'This quote is archived'
/** Who sees leads no longer lets this member open its lead — the house words (`canOpenLead`'s callers). */
export const QUOTE_REACH_RULE = 'This lead isn’t one you can open'
/** A line removed from under the page — S44I's words (items-actions' GONE_LINE). */
export const QUOTE_LINE_GONE_RULE = 'That line was removed since the quote was opened'

/** The header's line after a refusal: "Not saved — a signed quote keeps what the client signed" (the rule's first letter lowered, its full
    stop dropped). The template editor's "Not saved — …" pattern; the reason is the server's own rule. */
export const notSavedWords = (reason: string): string => `Not saved — ${reason.trim().replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}`
