/**
 * (UAT round 2026-11-02 — Urban Home's rows 369 · 607, his pick) A picture's words, laid out as the picture laid them out: a screenshot of a chat
 * (WhatsApp, Messages), an enquiry, an email, a photo of written notes. `lib/pictures/read.ts` reads the words and where each line sits; this reads
 * what those lines ARE — pure, no browser, no model, by rule:
 *   · the phone's status bar ("9:41  5G") is not the chat's — a time alone in the top strip is dropped;
 *   · the chat's header — the line above "online" · "last seen …" · "typing…" · "tap here for contact info" — is who the chat is with (a name, or
 *     the number of someone not saved yet); the back arrow and the round photo in front of it read as ")" or "O" and are taken off;
 *   · the day chips — "Today" · "Yesterday" · a weekday · "12 October 2026" · "Sat, 18 Oct" — set the day of the messages under them;
 *   · a message ends at its time ("10:41 AM", "19:45") — on its own line or at the end of a short one; a message's side is where its first line
 *     starts: from the left edge, the person the chat is with; further in, the studio (the bubbles on the right);
 *   · the channel only from what the picture plainly shows: WhatsApp's own words, Messages' "Text Message" / "iMessage", an email's From / Subject.
 * What can't be told is left out: no day chip, no day; no clear side, no side. Nothing is guessed.
 */

import { stampOn, wallDate, wallOf } from '@/lib/format'

export type PicLine = { text: string; conf: number; x0: number; y0: number; x1: number; y1: number }
/** Below this (0–100) the reader's words come out unreliable: the read is taken as no words — said so, never filled from. */
export const MIN_CONFIDENCE = 45
/** What a picture reader answers: its words, how sure it is (0–100), and every line with its box (in the picture's pixels). */
export type PicturePage = { text: string; confidence: number; width: number; height: number; lines: PicLine[] }

export type ChatSide = 'them' | 'us'
export type ChatMessage = { at: Date | null; side: ChatSide | null; text: string }
export type ChatChannel = 'WhatsApp' | 'SMS' | 'Email'
export type ChatRead = {
  /** the channel the picture shows — null when it shows none plainly */
  channel: ChatChannel | null
  /** who the chat is with, as the header says it (a name, or a number) — null when there is no header */
  title: string | null
  messages: ChatMessage[]
  /** whether a day chip dated the messages (else their `at` is null) */
  dated: boolean
}

/* ── tidy what OCR gives: a lone "|" is an "I", curly quotes straight, the ticks and stray marks at a line's end off ── */
export function tidyLine(s: string): string {
  return s
    .replace(/[‘’]/g, '\'').replace(/[“”]/g, '"')
    .replace(/(^|\s)\|(?=\s)/g, '$1I')            // "Hi, | am Priya" — a lone bar between words is the pronoun
    .replace(/\s+[✓✔√vV]{2}\s*$/u, '')              // WhatsApp's read ticks after a time
    .replace(/\s+/g, ' ')
    .trim()
}

/* ── times and days ── */
/** A line that is only a time ("10:41 AM", "19:45", "7:45 pm", "10:44 AM ✓✓", "edited 10:41") — its hours and minutes. */
export function timeOnly(s: string): [number, number] | null {
  const m = /^(?:edited\s+)?(\d{1,2})[:.](\d{2})(?:\s*([AaPp])\.?\s*[Mm]\.?)?$/.exec(s.trim())
  return m ? clock(m[1]!, m[2]!, m[3]) : null
}
/** A line ending with a time after its words ("Ok 10:44 AM") — the words and the time; null when it doesn't. */
export function trailingTime(s: string): { text: string; t: [number, number] } | null {
  const m = /^(.*\S)\s+(\d{1,2})[:.](\d{2})(?:\s*([AaPp])\.?\s*[Mm]\.?)?$/.exec(s.trim())
  if (!m) return null
  const t = clock(m[2]!, m[3]!, m[4])
  if (!t) return null
  /* a sentence that ends with its own time ("see you at 3:30") is a message, not a stamp — only an am / pm stamp or a 24-hour one after a short line */
  if (!m[4] && m[1]!.split(/\s+/).length > 4) return null
  if (/\b(?:at|by|around|before|after|from|till|until|to)$/i.test(m[1]!)) return null
  return { text: m[1]!, t }
}
function clock(h: string, mi: string, ap: string | undefined): [number, number] | null {
  let hh = Number(h); const mm = Number(mi)
  if (!Number.isFinite(hh) || mm > 59) return null
  if (ap) { if (hh < 1 || hh > 12) return null; hh = (hh % 12) + (/p/i.test(ap) ? 12 : 0) }
  else if (hh > 23) return null
  return [hh, mm]
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const monthOf = (w: string) => { const i = MONTHS.indexOf(w.slice(0, 3).toLowerCase()); return i < 0 ? null : i }
const startOf = (d: Date) => wallDate(d)   // (Vicky's fixes 2026-11-26 — one clock) a moment's day in Singapore, a date's own
const plusDays = (d: Date, n: number) => { const x = startOf(d); x.setDate(x.getDate() + n); return x }
const real = (y: number, mo: number, d: number) => { const x = new Date(y, mo, d); return x.getFullYear() === y && x.getMonth() === mo && x.getDate() === d ? x : null }

/** A day chip — the whole line is a day: "Today", "Yesterday", "Monday", "12 October 2026", "Oct 12, 2026", "Sat, 18 Oct", "18/10/2026". */
export function dayChip(raw: string, now: Date): Date | null {
  const s = raw.trim().replace(/[.,]+$/, '')
  const low = s.toLowerCase()
  if (low === 'today') return startOf(now)
  if (low === 'yesterday') return plusDays(now, -1)
  const wd = WEEKDAYS.indexOf(low)
  if (wd >= 0) { const back = (wallOf(now).weekday - wd + 7) % 7 || 7; return plusDays(now, -back) }   // a weekday chip is a day this past week
  /* "Sat, 18 Oct 2026" · "18 October 2026" · "18 Oct" */
  let m = /^(?:[a-z]{3,9},?\s+)?(\d{1,2})\s+([a-z]{3,9})\.?(?:,?\s+(\d{4}))?$/i.exec(s)
  if (m && monthOf(m[2]!) != null) return dated(Number(m[3] ?? 0), monthOf(m[2]!)!, Number(m[1]), now)
  /* "October 12, 2026" · "Sat, Oct 18" */
  m = /^(?:[a-z]{3,9},?\s+)?([a-z]{3,9})\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/i.exec(s)
  if (m && monthOf(m[1]!) != null) return dated(Number(m[3] ?? 0), monthOf(m[1]!)!, Number(m[2]), now)
  /* "18/10/2026" — the day first, as Singapore writes it */
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(s)
  if (m) { const y = m[3]!.length <= 2 ? 2000 + Number(m[3]) : Number(m[3]); return real(y, Number(m[2]) - 1, Number(m[1])) }
  return null
}
/** A day with no year is this year's — or last year's when this year's is still ahead. */
function dated(y: number, mo: number, d: number, now: Date): Date | null {
  if (y) return real(y, mo, d)
  const yNow = wallOf(now).year   // (one clock) the studio's year
  const here = real(yNow, mo, d)
  if (!here) return null
  return here.getTime() > wallDate(now).getTime() ? real(yNow - 1, mo, d) : here   // ahead of the studio's today
}

/* ── the chrome round a chat ── */
const HEADER_CUE = /^(?:online|typing(?:\.\.\.|…)?|last seen\b.*|tap here for contact info|click here for contact info|tap here for group info|business account|contact info)$/i
const WHATSAPP_CUE = /\bwhats\s?app\b|end-to-end encrypted|tap here for contact info|\blast seen\b|business account/i
const SMS_CUE = /\b(?:text message|imessage|sms)\b/i
const EMAIL_CUE = /^(?:from|to|cc|subject)\s*:/i
/** The back arrow and the round photo in front of a header's name read as one-letter marks — taken off; a name keeps its own words. */
const headerName = (s: string) => s.replace(/^(?:[^A-Za-z0-9+]+|\b[Oo0Q]\s+)+/, '').replace(/^[)(<‹>|]+\s*/, '').trim()

/**
 * Read a picture's lines as a chat — or null when they aren't one (a photo of notes, a page, an enquiry form): a chat has at least one message
 * that ends at its time, and a header or a day chip around it.
 */
export function readChatPicture(page: PicturePage, now: Date): ChatRead | null {
  const W = page.width || 1, H = page.height || 1
  const lines = page.lines
    .map((l) => ({ ...l, text: tidyLine(l.text) }))
    .filter((l) => l.text && /[A-Za-z0-9]/.test(l.text))
    .sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
  /* the phone's own status bar: a time at the very top, with the signal and the battery beside it */
  const body = lines.filter((l) => !(l.y1 < H * 0.06 && /^\d{1,2}[:.]\d{2}\b/.test(l.text) && l.text.split(' ').length <= 5))
  /* the header: the cue line in the top fifth, and the line just above it */
  const cueAt = body.findIndex((l) => l.y0 < H * 0.22 && HEADER_CUE.test(l.text))
  let title: string | null = null
  let start = 0
  if (cueAt >= 0) {
    const cue = body[cueAt]!
    /* the name starts above the cue and close to it — its box can reach below the cue's top when the round photo beside it is read with it */
    const above = body.slice(0, cueAt).filter((l) => l.y0 < cue.y0 && cue.y0 - l.y0 < (cue.y1 - cue.y0) * 4)
    const nameLine = above[above.length - 1]
    const name = nameLine ? headerName(nameLine.text) : ''
    if (name) title = name.slice(0, 80)
    start = cueAt + 1
  }
  const all = lines.map((l) => l.text).join('\n')
  const cues = [WHATSAPP_CUE.test(all) || (cueAt >= 0 && /online|last seen|typing/i.test(body[cueAt]!.text)) ? 'WhatsApp' : null, SMS_CUE.test(all) ? 'SMS' : null,
    lines.some((l) => EMAIL_CUE.test(l.text)) ? 'Email' : null].filter(Boolean) as ChatChannel[]
  const channel = cues.length === 1 ? cues[0]! : null

  /* the messages: lines up to each one's time, the day chips between them */
  const messages: ChatMessage[] = []
  let day: Date | null = null
  let dated = false
  let timed = 0
  let cur: typeof body = []
  const close = (t: [number, number] | null) => {
    if (!cur.length) return
    /* the side: where the bubble's first line starts — the left edge is the person the chat is with, further in the studio's own */
    const left = cur[0]!.x0 / W
    const side: ChatSide | null = left < 0.14 ? 'them' : left > 0.2 ? 'us' : null
    const at = t && day ? stampOn(day, t[0], t[1]) : null   // (one clock) the chat's time is Singapore's wall time
    messages.push({ at, side, text: cur.map((l) => l.text).join(' ').trim() })
    if (t) timed++
    cur = []
  }
  for (const l of body.slice(start)) {
    /* a day chip sits in the middle of the picture, alone on its line */
    const d = Math.abs((l.x0 + l.x1) / 2 - W / 2) < W * 0.16 ? dayChip(l.text, now) : null
    if (d) { close(null); day = d; dated = true; continue }
    const only = timeOnly(l.text)
    if (only) { close(only); continue }
    const tail = trailingTime(l.text)
    if (tail && (cur.length === 0 || l.x1 / W > 0.6)) { cur.push({ ...l, text: tail.text }); close(tail.t); continue }
    cur.push(l)
  }
  close(null)
  if (timed < 1 || (cueAt < 0 && !dated)) return null
  return { channel, title, messages, dated }
}
