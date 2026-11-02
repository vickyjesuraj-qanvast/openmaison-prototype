/**
 * (REG-587) The confirmation link — Mavid's flow: the client reads the quote and confirms it first; the T&Cs and the signature
 * follow on the contract raised from it. Client-safe vocabulary shared by the editor's Send menu and the page.
 * (pending modules S04 — card held:quotes, "the client's link with a token") The address is `/confirm/<token>`: the quote's own
 * `confirm_token`, never its id. A quote made before S04 keeps its id as its token, so the links already in clients' chats keep opening;
 * a quote with no token yet (a port in flight) is opened by its id until it gets one. Pure: the address, the words, the key.
 */
import { usesRNames } from '@/lib/quotes/diff'   // (UAT round 2026-11-01, wave A — item 5) a number that carries R2 names the version itself
export const confirmPath = (token: string) => `/confirm/${token}`
export const confirmLink = (token: string) => (typeof window === 'undefined' ? confirmPath(token) : `${window.location.origin}${confirmPath(token)}`)
/** The key a quote's confirmation link carries — its token, else (no token yet) its id. */
export const confirmKeyOf = (q: { id: string; confirmToken?: string | null }) => q.confirmToken || q.id
/** A key as the address may carry it — 2.0's own token (22 characters), a quote id kept as one (36), or 1.0's; nothing else is looked up. */
export const isConfirmKey = (t: unknown): t is string => typeof t === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(t)

/** (Projects round 5, F-07) A variation order's draft: what it changes the contract by, and that the client approves it on the link. */
export function variationMessage(o: { clientFirst: string; studio: string; number: string; link: string; change: string }): string {
  return `Hi ${o.clientFirst}, here is variation order ${o.number} from ${o.studio} — it changes your contract by ${o.change}: ${o.link}\n\nOpen the link, check the changes, and tap Approve if you’re happy with them. Do let me know if anything needs a change first.`
}
/** The WhatsApp draft the Send menu opens with (invented copy, the contract's draft as its model — REG-534). */
/** (UX audit Q10) A revision (version 2 on) says so: "here is the revised quote OM-10023 (version 2)" — not the first send's words again. */
/** (S44F — NB-02 (b)) `changes` — on a revision, what changed since the last version (`summaryText`, the client's words), after the link. */
export function confirmMessage(o: { clientFirst: string; studio: string; number: string; link: string; version?: number; changes?: string | null }): string {
  const what = o.version && o.version > 1 ? (usesRNames(o.number, o.version) ? `the revised quote ${o.number}` : `the revised quote ${o.number} (version ${o.version})`) : `quote ${o.number}`   // (UAT round 2026-11-01, wave A — item 5) "OM-10023R1" already says it
  const changes = o.version && o.version > 1 && o.changes?.trim() ? `\n\n${o.changes.trim()}` : ''
  return `Hi ${o.clientFirst}, here is ${what} from ${o.studio} for your review: ${o.link}${changes}\n\nOpen the link, check the details, and tap Confirm if you’re happy to go ahead. The agreement and the signature follow once you have. Do let me know if anything needs a change first.`
}

/* ── (UAT round 2026-11-01, rows 514 · 515 — Urban Home: "Do we allow sending two quotes to the client? … only 1 version be signed, right?" ·
   "the links will remain active even if something else has been signed?" His call: once one quote on a lead is signed, or confirmed, the other
   quotes' client links close — their confirmation links, the signing links of the agreements that name them, and the sets that carry those. The
   client sees a plain notice; the studio sends one again to open it. A quote's own revisions are that quote — never closed by it. A variation
   order is the project's, never closed and never closing. 1.0 kept one live signing request per lead and cancelled the others ("This signing
   link has been cancelled. Please contact your designer for a new link."). Pure: the rule, the words. ── */

/** A moment a quote on the lead was decided — confirmed by the client (or marked so), or signed — and which quote it was. */
export type QuoteDecision = { quoteId: string; number: string; at: number; word: 'confirmed' | 'signed' }
/** Why a quote's client links are closed: the quote decided after this one last went out, and how. */
export type LinkClosure = { number: string; word: 'confirmed' | 'signed'; at: number }
export const isDecidedStatus = (status: string) => status === 'Confirmed' || status === 'Signed'
const ms = (d: Date | number | null | undefined) => (d == null ? null : typeof d === 'number' ? d : d.getTime())
/** When the quote last went to the client — its latest send (`link_sent_at`), else its first (`client_sent_at`); null = never. */
export function lastSentOf(q: { linkSentAt?: Date | number | null; clientSentAt?: Date | number | null }): number | null {
  const a = ms(q.linkSentAt), b = ms(q.clientSentAt)
  return a === null ? b : b === null ? a : Math.max(a, b)
}
/**
 * The closure on a quote's client links, else null: another quote on the lead decided after this one last went to the client. A quote that
 * never went out has no link in a client's hands to close (its first send opens it as ever); a variation order neither closes nor is closed.
 * `decisions` are the lead's (any quote's; this quote's own are passed over).
 */
export function closureOf(q: { id: string; kind: string; linkSentAt?: Date | number | null; clientSentAt?: Date | number | null }, decisions: readonly QuoteDecision[]): LinkClosure | null {
  if (q.kind !== 'quote') return null
  const sent = lastSentOf(q)
  if (sent === null) return null
  let by: QuoteDecision | null = null
  for (const d of decisions) if (d.quoteId !== q.id && d.at > sent && (!by || d.at > by.at)) by = d
  return by ? { number: by.number, word: by.word, at: by.at } : null
}
/** The confirmation link's own closure: a quote the client decided keeps its page as their record — only one still waiting is closed. */
export const confirmClosureOf = (q: { id: string; kind: string; status: string; linkSentAt?: Date | number | null; clientSentAt?: Date | number | null }, decisions: readonly QuoteDecision[]) =>
  (isDecidedStatus(q.status) ? null : closureOf(q, decisions))

/** What a closed link says to the client (invented copy, after 1.0's "cancelled" notice). `what`: this quote · this agreement · these documents. */
export function closedLinkWords(c: Pick<LinkClosure, 'word'>, studio: string, what: 'quote' | 'agreement' | 'set' = 'quote'): { title: string; body: string } {
  const it = what === 'set' ? 'these documents are' : what === 'agreement' ? 'this agreement is' : 'this one is'
  return { title: 'This link has been closed', body: `Another quote from ${studio} has already been ${c.word}, so ${it} closed. Please ask ${studio} if you’d like it sent to you again.` }
}
/** What the studio reads on a quote whose links are closed (the lists' note, the editor's line). */
export const closedForStudio = (c: Pick<LinkClosure, 'number' | 'word'>) => `Link closed — ${c.number} was ${c.word}`
/** The refusal a closed link's actions answer. */
export const LINK_CLOSED_RULE = 'This link has been closed — another quote was confirmed or signed'
