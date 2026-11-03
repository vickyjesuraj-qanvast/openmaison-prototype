/**
 * (pending calls 2026-11-03 — card c30, his "As recommended"; 1.0's 299933f01, Urban Home's "formatted description" per category) A trade's note
 * (Settings › Quotes & pricing › Trades) takes the rich editor a quote's Section note uses — bold, italic, underline, strike, lists, alignment and
 * the kit's text colours (no picture). It is stored as the editor's HTML only when the words carry a shape plain text can't hold; otherwise as
 * plain words, so a note written before prints exactly as it did. Every save passes the house allowlist (`cleanRichHtml`), and the print cleans
 * it again. Readers that show a note as a line of words (the Trades table's tooltip, the Section note's "Left empty…" hint) read its plain
 * words. Pure: the server and the browser alike.
 */
import { cleanRichHtml } from '@/lib/rich-html'
import { htmlToPlain, keptText, plainToHtml } from '@/lib/quotes/items-model'
import { isBlankHtml } from '@/lib/quotes/text'
import { isNoteHtml, TRADE_NOTE_HTML_MAX, TRADE_NOTE_MAX } from './types'

/** A note as it is stored: '' for none, plain words, or the allowlist's HTML. (A stored or sent note is HTML only when it opens with its block;
    the editor's own words go through `tradeNoteFromEditor`.) */
export function cleanTradeNote(v: unknown): string {
  if (typeof v !== 'string' || !v.trim()) return ''
  if (!isNoteHtml(v)) return v.trim().slice(0, TRADE_NOTE_MAX)
  return tradeNoteFromEditor(v)
}
/** The rich editor's words as a note is stored — the editor's HTML may open with a bare line ("All carpentry in <b>…</b>"): plain words when
    nothing in it needs HTML, else the allowlist's HTML opening with its block. */
export function tradeNoteFromEditor(v: string): string {
  const html = cleanRichHtml(v, TRADE_NOTE_HTML_MAX)
  if (!html) return ''
  const kept = keptText(html, isBlankHtml(html))
  if (!kept.html) return kept.text.slice(0, TRADE_NOTE_MAX)
  /* the editor's first line may sit outside a paragraph ("All carpentry in <b>…</b>"): a stored formatted note always opens with its block, so
     it reads as HTML wherever a note is read (`isNoteHtml`) */
  if (isNoteHtml(kept.html)) return kept.html
  const at = kept.html.search(/<(p|div|ul|ol|h[1-4]|blockquote)\b/i)
  const lead = at < 0 ? kept.html : kept.html.slice(0, at), rest = at < 0 ? '' : kept.html.slice(at)
  return lead.trim() ? `<p>${lead}</p>${rest}` : rest
}
/** What the rich editor opens with: the note's HTML, or its plain words as paragraphs and bullets. */
export const tradeNoteHtml = (n: string | null | undefined): string => (!n ? '' : isNoteHtml(n) ? n : plainToHtml(n))
/** The note as a line of plain words. */
export const tradeNotePlain = (n: string | null | undefined): string => (!n ? '' : isNoteHtml(n) ? htmlToPlain(n) : n)
/** Every note in plain words — for the pieces that show a note as words (the quote editor's Section note hint). */
export const tradeNotesPlain = (notes: Record<string, string> | undefined): Record<string, string> =>
  Object.fromEntries(Object.entries(notes ?? {}).map(([k, n]) => [k, tradeNotePlain(n)]))
