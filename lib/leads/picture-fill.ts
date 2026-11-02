/**
 * (UAT round 2026-11-02 — Urban Home's rows 369 · 607, his pick) A picture's words, read for what the studio needs from them — pure, by rule, the
 * same rules a chat export, an email or a pasted message go through:
 *   · the contact log (`readContactPicture`): a chat screenshot as its conversation — the channel it shows, the last message's day and time, how
 *     it went by the client's own words, a call back or a meeting they agreed; any other picture (written notes, an email) as its lines;
 *   · a lead (`readLeadPicture`): a chat with someone new — the header's name, or the number of someone not saved yet — and the client's own
 *     messages read as a pasted message is (`readLeadMessage`); an enquiry form or a business card as a document's labelled lines.
 * A picture whose words the reader could hardly make out (under `MIN_CONFIDENCE`, or no real words) fills nothing and says so. What fills is
 * marked `fromPicture`, so the line after it asks to check it.
 */
import { MIN_CONFIDENCE, readChatPicture, tidyLine, type PicturePage } from '@/lib/pictures/chat'
import { readContactText, type ContactContext, type ContactRead } from './contact-fill'
import { looksLikeName, type DocumentRead, type FillContext } from './document-fill'
import { readLeadMessage } from './message-fill'
import { isSgPhone } from '@/lib/format'

/** Words the reader made out: enough real words, read with enough confidence. */
export function hasWords(page: PicturePage): boolean {
  const words = page.lines.flatMap((l) => tidyLine(l.text).split(' ')).filter((w) => /[A-Za-z]{3,}/.test(w))
  return words.length >= 3 && page.confidence >= MIN_CONFIDENCE
}
/** The picture's lines, top to bottom, tidied. */
const linesOf = (page: PicturePage) => [...page.lines].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0).map((l) => tidyLine(l.text)).filter(Boolean)

/** The contact log's read of a picture. */
export function readContactPicture(page: PicturePage, ctx: ContactContext): ContactRead {
  if (!hasWords(page)) return { ok: false, reason: 'picture' }
  const chat = readChatPicture(page, ctx.now)
  const lines = linesOf(page)
  const r = chat
    ? readContactText(lines, ctx, { messages: chat.messages.map((m) => ({ at: m.at, sender: null, text: m.text, side: m.side })), channel: chat.channel })
    : readContactText(lines, ctx)
  return r.ok ? { ...r, fromPicture: true } : r
}

/** A chat's header as a Singapore number — "+65 9334 1209", "9334 1209" — or null. */
function headerPhone(title: string): string | null {
  const d = title.replace(/[^\d+]/g, '').replace(/^\+?65(?=\d{8}$)/, '')
  return /^\d{8}$/.test(d) && isSgPhone(d) ? d : null
}

/** A lead's read of a picture: a chat with someone new, or an enquiry's own lines. */
export function readLeadPicture(page: PicturePage, ctx: FillContext & { memberNames?: readonly string[] }, now: Date): DocumentRead {
  if (!hasWords(page)) return { ok: false, reason: 'picture' }
  const chat = readChatPicture(page, now)
  if (!chat) {
    const r = readLeadMessage(linesOf(page).join('\n'), ctx)
    return r.ok ? { ...r, fromPicture: true } : r
  }
  /* the client's own messages, as a pasted message is read — the studio's replies are not their details */
  const theirs = chat.messages.filter((m) => m.side !== 'us').map((m) => m.text)
  const r = theirs.length ? readLeadMessage(theirs.join('\n'), ctx) : ({ ok: false, reason: 'nothing' } as DocumentRead)
  if (!r.ok && r.reason === 'many') return r
  const fill = r.ok ? { ...r.fill } : {}
  /* the header: who the chat is with — a saved contact's name, or the number of someone not saved yet (never one of the studio's own) */
  const t = chat.title?.trim() ?? ''
  const own = new Set((ctx.memberNames ?? []).map((n) => n.trim().toLowerCase()))
  const phone = t ? headerPhone(t) : null
  if (phone && !fill.phone && !ctx.ownPhones.includes(phone)) fill.phone = phone
  else if (t && !phone && !fill.name && looksLikeName(t) && !own.has(t.toLowerCase())) fill.name = t
  return Object.keys(fill).length ? { ok: true, fill, fromPicture: true } : { ok: false, reason: 'nothing' }
}
