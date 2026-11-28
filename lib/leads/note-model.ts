import type { LeadNote } from '@/lib/db/schema'
import { MSG } from '@/lib/forms'
import { formatInputDateTime, parseInputDateTime } from '@/lib/format'
import { sanitizeRichHtml } from '@/lib/rich-html'
import { channelLabel } from './enums'
import { aheadOfNow } from './stage-data'

/* Lead Details › Notes (931-44865) — pure model shared by the list, the editors and the actions. */

export type NoteKind = 'note' | 'contact'
/** (the Projects polish 2026-11-26) `meeting`: the Met step's meeting logs — a contact-kind row the list titles "Meeting log" — a kind of its own in the
    list's chips, so every kind the list holds has its chip ("Contact log" no longer holds them) */
export type NoteFilter = 'all' | 'note' | 'contact' | 'meeting'

/** Editor draft — dates as the app's d/m/yyyy, h:mmAM input strings (never typed, REG-119). */
export type NoteDraft = {
  kind: NoteKind
  title: string
  body: string
  channel: string | null
  when: string
  outcome: string
  nextStepWhen: string
  nextStepMode: string
}

export const emptyDraft = (kind: NoteKind): NoteDraft => ({ kind, title: '', body: '', channel: null, when: '', outcome: '', nextStepWhen: '', nextStepMode: '' })

export const draftFrom = (n: LeadNote): NoteDraft => ({
  kind: n.kind === 'contact' ? 'contact' : 'note',
  title: n.title,
  /* (REG-291) A contact log's Remarks is a plain field now, not the rich body — so a log saved while the body
     WAS rich carries HTML, and a textarea would print its tags. Flatten it on the way into the draft; notes
     keep their HTML. Saving from here writes plain text, so each log converts once, the first time it is opened. */
  body: n.kind === 'contact' ? bodyText(n.body) : n.body,
  channel: n.channel,
  when: n.contactedAt ? formatInputDateTime(n.contactedAt) : '',
  outcome: n.outcome ?? '',
  nextStepWhen: n.nextStepAt ? formatInputDateTime(n.nextStepAt) : '',
  nextStepMode: n.nextStepMode ?? '',
})

/** (REG-319) Every outcome may carry a schedule now — kept for the callers that still ask, always true. */
export const nextStepFor = (_outcome: string): boolean => true

/** Contact-log rules = the Move stage window's Contacted log (lib/leads/stage-data.ts validateStage), minus the mandatory screenshot.
    `now` (UAT round 2026-11-02, rows 390 · 433): given, a When after it is refused — the window's own rule. */
export function validateDraft(d: NoteDraft, now?: Date): Record<string, string> {
  const e: Record<string, string> = {}
  if (d.kind !== 'contact') return e
  if (!d.channel) e.channel = MSG.choose
  if (!d.when) e.when = MSG.required; else if (!parseInputDateTime(d.when)) e.when = MSG.dateTime
  else if (now && aheadOfNow(d.when, now)) e.when = MSG.notFuture
  if (!d.outcome) e.outcome = MSG.required
  // (REG-319) The schedule pair is optional for every outcome; a date that IS entered must parse.
  if (d.nextStepWhen && !parseInputDateTime(d.nextStepWhen)) e.nextStepWhen = MSG.dateTime
  return e
}

/** What the list item shows (931:44895 / 931:45526): title "New" for a blank note; secondary = first body line / "No notes yet".
    (the calm UI build 2026-10-27 — 2-46, a deliberate change of the mock's "Contact log" title on every log) A log is titled by what tells it
    apart — how and how it went, "Call — callback requested" — the kind is its icon; "Contact log" only while neither is chosen yet. Its
    outcome lives in the title, so the second line never repeats it. */
export function listTitle(n: Pick<LeadNote, 'kind' | 'title'> & { channel?: string | null; outcome?: string | null }): string {
  if (n.kind === 'contact') {
    const how = channelLabel(n.channel)
    const went = (n.outcome ?? '').trim()
    return how && went ? `${how} — ${went.toLowerCase()}` : how || went || 'Contact log'
  }
  return n.title.trim() || 'New'
}
export function listSecondary(n: Pick<LeadNote, 'kind' | 'body' | 'outcome'>): string {
  const first = bodyText(n.body).split('\n').map((l) => l.trim()).find(Boolean)
  if (first) return first
  return 'No notes yet'
}

/* ── Rich note bodies (REG-252) ─────────────────────────────────────────────────────────────────────
   The pane toolbar formats for real, so a body saved since is the editor's HTML; a body saved before
   is plain text. `bodyHtml` is what the editor loads, `bodyText` what previews print — never parse. */
export const isHtmlBody = (body: string) => body.includes('<')
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** The rich editor's content: HTML as saved; legacy plain text escaped, its newlines as <br>. */
/* (S44Q, triage §12.1 — the same fault in a sibling) a note's own markup through the house allowlist: the editor draws it into the page */
export const bodyHtml = (body: string) => (isHtmlBody(body) ? sanitizeRichHtml(body) : escapeHtml(body).replace(/\n/g, '<br>'))
/** The body as plain lines, for the list's secondary text and anything else that prints a body. */
export function bodyText(body: string): string {
  if (!isHtmlBody(body)) return body
  return body
    .replace(/<(?:br|\/p|\/div|\/li)[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
}

/** The kind a row's chip names: a Met step's meeting log (`stageKind: 'Met'`, lib/leads/notes.ts) is a meeting log; the rest by their kind. */
export const noteKindOf = (n: Pick<LeadNote, 'kind'> & { stageKind?: string | null }): Exclude<NoteFilter, 'all'> => (n.stageKind === 'Met' ? 'meeting' : n.kind === 'contact' ? 'contact' : 'note')
export const filterNotes = <T extends LeadNote & { stageKind?: string | null }>(notes: T[], f: NoteFilter): T[] => (f === 'all' ? notes : notes.filter((n) => noteKindOf(n) === f))

/**
 * (UAT round 2026-11-02 — Urban Home's row 393: "put a button to See Old Logs and directly move to notes from that page") The Move stage window's
 * "Notes & logs" link opens the log it sits on: a log saved on the Notes tab by its own id, a step's log by where it is in the step —
 * `?open=log:contacted:<n>` · `?open=log:met:<n>` (n from 0) — which this turns into the row the list holds (`stage-<row>-<n>` ·
 * `stage-<row>-m<n>`, lib/leads/notes.ts). Any other value is an id as it is.
 */
export function openNoteId(raw: string | null, notes: readonly { id: string; origin?: string; stageKind?: string | null }[]): string | null {
  if (!raw) return null
  const m = /^log:(contacted|met):(\d+)$/.exec(raw)
  if (!m) return raw
  const met = m[1] === 'met'
  const tail = met ? `-m${m[2]}` : `-${m[2]}`
  return notes.find((n) => n.origin === 'stage' && n.stageKind === (met ? 'Met' : 'Contacted') && n.id.startsWith('stage-') && n.id.endsWith(tail))?.id ?? null
}
