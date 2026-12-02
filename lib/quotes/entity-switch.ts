/**
 * (Cut 8 2026-11-05 — c5, Yash's INV-050 answered A on the Cut 7 page, built on Vicky's word; an offer on top of REG-2297, which stays: each quote
 * is issued from its own entity) When Issued by changes on a quote whose lead has other open quotes under another entity, the editor asks:
 * **This quote only** (the default) · **Switch all {n}**. Open = not confirmed or signed (those keep what the client agreed, card c06) and not
 * the quote a project bills from (REG-2387 — its invoices are issued from it). Archived and deleted quotes are none of the lead's open quotes.
 * Pure, client-safe: the editor's question and the server's check read the same rule.
 */
import { keepsItsLines } from './policy'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/** One of the lead's other quotes, as the question needs it. `entity` null = the studio's own name. */
export type EntityPeer = { id: string; number: string; status: string; entity: string | null; billsProject: string | null }

/** The studio's name stands for a null entity — compared by name, case kept as stored. */
const nameOf = (entity: string | null, studio: string) => (entity?.trim() ? entity.trim() : studio)
/** Whether the peer may move with this quote: open, and no project bills from it. */
export const peerMoves = (p: Pick<EntityPeer, 'status' | 'billsProject'>) => !keepsItsLines(p.status) && !p.billsProject

/** What a switch to `to` would do on the lead: the other open quotes under another entity (`moves`) and those that keep theirs (`keeps`). */
export function entitySwitchPlan(peers: readonly EntityPeer[], to: string | null, studio: string): { moves: EntityPeer[]; keeps: EntityPeer[] } {
  const target = nameOf(to, studio)
  const other = peers.filter((p) => nameOf(p.entity, studio) !== target)
  return { moves: other.filter(peerMoves), keeps: other.filter((p) => !peerMoves(p)) }
}

/* ── the words (invented copy, on the audit's C5 and Yash's design) ── */
export const SWITCH_TITLE = 'Switch the issuing entity?'
export const THIS_ONLY = 'This quote only'
export const switchAllLabel = (moves: number) => `Switch all ${moves + 1}`
/** "Ryan’s lead has 2 other quotes issued by Acme Interiors. Beta Design will issue this one." + what keeps its own. */
export function switchMessage(o: { first: string; moves: readonly EntityPeer[]; keeps: readonly EntityPeer[]; to: string | null; studio: string }): string {
  const froms = [...new Set(o.moves.map((p) => nameOf(p.entity, o.studio)))]
  const by = froms.length === 1 ? froms[0] : 'other entities'
  const n = o.moves.length
  const head = `${possessive(o.first)} lead has ${n} other ${n === 1 ? 'quote' : 'quotes'} issued by ${by}. ${nameOf(o.to, o.studio)} will issue this one.`
  const agreed = o.keeps.filter((p) => !p.billsProject).length
  const billed = o.keeps.find((p) => p.billsProject)?.billsProject ?? null
  const tail = agreed && billed ? ` Confirmed and signed quotes keep theirs, and so does the quote ${billed} bills from.`
    : agreed ? ' Confirmed and signed quotes keep theirs.'
    : billed ? ` The quote ${billed} bills from keeps its own.` : ''
  return head + tail
}
/** The snackbar after Switch all: "3 quotes now issued by Beta Design — 1 confirmed or signed quote keeps its own". */
export function switchedWords(o: { switched: number; kept: number; to: string | null; studio: string }): string {
  if (!o.switched) return `${nameOf(o.to, o.studio)} issues this quote — the others keep their own`   // they moved on since the page opened
  const head = `${o.switched + 1} quotes now issued by ${nameOf(o.to, o.studio)}`
  return o.kept ? `${head} — ${o.kept} ${o.kept === 1 ? 'quote keeps its own' : 'quotes keep their own'}` : head
}
