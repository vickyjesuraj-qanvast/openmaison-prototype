import { isDueKind, splitWord, type DueKind, type PaymentRow } from './payments'

/**
 * (UAT round 2026-11-01, rows 554 · 642 — Style ID's "a formal change request workflow requiring admin or management approval before any payment
 * schedule modifications can be applied", Urban Home's Q-B2 "they can only pick from options an admin sets … changing them needs approval")
 * What a quote's payment schedule went through that a member could not simply do by hand (table `quote_payment_changes`): an ask to change it
 * while the studio locks it, a pick of one of the studio's schedules, a rule's move (row 414). Client-safe: the shapes and the words.
 */
export type ChangeKind = 'ask' | 'pick' | 'rule'
export type AskStatus = 'pending' | 'approved' | 'sent_back' | 'withdrawn'
/** One payment as a change keeps it — the schedule's own row, its day as a number. */
export type ChangeRow = { name: string; description: string | null; pct: number; dueKind: DueKind; dueAt: number | null; fixedMinor: number | null; fixedLabel: string | null }
/** An ask, as the quote shows it: what was asked and what it replaces, who asked and why, and the answer once there is one. */
export type PaymentAsk = {
  id: string; status: AskStatus; rows: ChangeRow[]; prev: ChangeRow[]; note: string | null
  byId: string | null; by: string | null; at: number
  answeredById: string | null; answeredBy: string | null; answeredAt: number | null; answerNote: string | null
}
/** What the quote needs about asks: the one waiting (or the asker's latest answer), and whether this member answers asks. */
export type PaymentAskView = { ask: PaymentAsk | null; canAnswer: boolean; meId: string | null; locked: boolean }
export const NO_ASK: PaymentAskView = { ask: null, canAnswer: false, meId: null, locked: false }

/* ── rows in and out ─────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo)
const words = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '')
/** Rows from anywhere (the dialog, a stored change) bounded as the schedule's own cells are: at most twelve, a fixed fee first only. */
export function cleanChangeRows(raw: unknown): ChangeRow[] {
  if (!Array.isArray(raw)) return []
  return raw.slice(0, 12).map((r, i) => {
    const x = (r ?? {}) as Record<string, unknown>
    const fixed = i === 0 && typeof x.fixedMinor === 'number' && x.fixedMinor > 0 ? Math.round(num(x.fixedMinor, 0, 1e11)) : null
    const dueKind: DueKind = typeof x.dueKind === 'string' && isDueKind(x.dueKind) ? x.dueKind : i === 0 ? 'approval' : 'estimate'
    const dueAt = dueKind === 'approval' ? null : typeof x.dueAt === 'number' && Number.isFinite(x.dueAt) ? x.dueAt : null
    return { name: words(x.name, 120) || 'Payment', description: words(x.description, 300) || null, pct: fixed ? 0 : Number(num(x.pct, 0, 100).toFixed(2)), dueKind: dueKind === 'fixed' && !dueAt ? 'estimate' : dueKind, dueAt,
      fixedMinor: fixed, fixedLabel: fixed ? words(x.fixedLabel, 30) || null : null }
  })
}
export function parseChangeRows(json: string | null | undefined): ChangeRow[] {
  if (!json) return []
  try { return cleanChangeRows(JSON.parse(json)) } catch { return [] }
}
/** A schedule's rows as a change keeps them. */
export const changeRowsOf = (rows: (Pick<PaymentRow, 'name' | 'description' | 'pct'> & { dueKind: string; dueAt: Date | number | null; fixedMinor?: number | null; fixedLabel?: string | null })[]): ChangeRow[] =>
  rows.map((r) => ({ name: r.name, description: r.description, pct: r.pct, dueKind: isDueKind(r.dueKind) ? r.dueKind : 'estimate', dueAt: r.dueAt ? new Date(r.dueAt).getTime() : null, fixedMinor: r.fixedMinor ?? null, fixedLabel: r.fixedLabel ?? null }))
/** …and back as schedule rows (a day as a date). */
export const paymentRowsOf = (rows: ChangeRow[]): PaymentRow[] => rows.map((r) => ({ name: r.name, description: r.description, pct: r.pct, dueKind: r.dueKind, dueAt: r.dueAt ? new Date(r.dueAt) : null, fixedMinor: r.fixedMinor, fixedLabel: r.fixedLabel }))
/** Whether two schedules are the same — names, shares, fees and the days set by hand, in order (an estimate's day moves with the lead). */
export function sameSchedule(a: ChangeRow[], b: ChangeRow[]): boolean {
  if (a.length !== b.length) return false
  return a.every((r, i) => { const o = b[i]!; return r.name === o.name && Math.abs(r.pct - o.pct) < 0.005 && (r.fixedMinor ?? 0) === (o.fixedMinor ?? 0) && r.dueKind === o.dueKind && (r.dueKind !== 'fixed' || r.dueAt === o.dueAt) })
}
/** The shares an ask adds up to — a fixed fee first is not a share; they must make 100% (of what the fee leaves). */
export const askShares = (rows: ChangeRow[]) => Number(rows.reduce((s, r, i) => s + (i === 0 && r.fixedMinor ? 0 : r.pct), 0).toFixed(2))

/* ── the words (invented copy) ───────────────────────────────────────────────────────────────────────────────────────────────────── */

/** "20/75/5" — the split as the schedule's own label reads it. */
export const askSplitWord = (rows: ChangeRow[]) => splitWord(rows)
/** The rule the server refuses with, and the screens say. */
export const PAYMENT_LOCK_RULE = 'While the studio locks the payment schedule, only an Owner or an Admin changes it — pick one of the studio’s schedules, or ask for a change'
export const NOT_STUDIO_SPLIT = 'While the payment schedule is locked, you can pick a schedule an Owner or an Admin made'
export const ASK_ANSWER_RULE = 'Only an Owner or an Admin answers an ask to change the payment schedule'
export const ASK_WAITING = (by: string) => `${by}’s ask to change the schedule is waiting — an Owner or an Admin answers it first`
export const ASK_GONE = 'This ask has been answered or withdrawn — reload to see the schedule as it is'
export const ASK_SHARES = 'The payments must add up to 100% — change the shares so they do'
export const ASK_NOTE = 'Say why — the Owner or Admin who answers reads it'
export const CHANGED_SINCE = 'The schedule has changed since — nothing to undo'
/** A status as a sentence's verb. */
export const ASK_STATUS_WORD: Record<AskStatus, string> = { pending: 'waiting', approved: 'approved', sent_back: 'sent back', withdrawn: 'withdrawn' }

/* ── the trail (Activity — the quote's own and its lead's; invented copy) ─────────────────────────────────────────────────────────── */

type StoredChange = { id: string; kind: string; status: string; rowsJson: string; note: string | null; byId: string | null; at: Date; answeredBy: string | null; answeredAt: Date | null; answerNote: string | null }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/**
 * The lines a schedule's changes make, newest last: an ask and its answer (approved · sent back · withdrawn), a locked member's pick of the
 * studio's schedules, a rule's move as the total crossed its line. A pick or a move that was undone leaves no line. `quote` names the quote in
 * the sentence ("the quote", or "“OM-10023”" on the lead's feed).
 */
export function paymentChangeLines(changes: StoredChange[], who: (id: string | null) => string, o: { quote: string }): { id: string; at: Date; text: string; by: string | null }[] {
  const out: { id: string; at: Date; text: string; by: string | null }[] = []
  for (const c of changes) {
    const split = askSplitWord(parseChangeRows(c.rowsJson))
    if (c.kind === 'ask') {
      out.push({ id: `${c.id}-asked`, at: c.at, by: c.byId, text: `${who(c.byId)} asked to change ${o.quote}’s payment schedule to ${split}${c.note ? ` — “${c.note}”` : ''}` })
      if (c.answeredAt && c.status === 'approved') out.push({ id: `${c.id}-approved`, at: c.answeredAt, by: c.answeredBy, text: `${who(c.answeredBy)} approved the change — ${o.quote}’s payment schedule is ${split} now` })
      else if (c.answeredAt && c.status === 'sent_back') out.push({ id: `${c.id}-back`, at: c.answeredAt, by: c.answeredBy, text: `${who(c.answeredBy)} sent back the change to ${o.quote}’s payment schedule${c.answerNote ? ` — “${c.answerNote}”` : ''}` })
      else if (c.answeredAt && c.status === 'withdrawn') out.push({ id: `${c.id}-withdrawn`, at: c.answeredAt, by: c.byId, text: `${who(c.byId)} withdrew the ask to change ${o.quote}’s payment schedule` })
    } else if (c.status === 'done' && c.kind === 'pick') out.push({ id: c.id, at: c.at, by: c.byId, text: `${who(c.byId)} picked the studio’s ${split} for ${o.quote}’s payment schedule` })
    else if (c.status === 'done' && c.kind === 'rule') out.push({ id: c.id, at: c.at, by: c.byId, text: `${cap(o.quote)}’s payment schedule moved to ${split} — the studio’s schedule for its total` })
  }
  return out
}
