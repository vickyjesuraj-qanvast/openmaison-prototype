/*
 * (the pending pass 2026-11-03 — PL item 1, B-L1; LB's held question 9, "the scripted figures ('3.1× more often', 'sits in your studio's sweet
 * spot', 'Budget fit · strong match') are the mock's voice, not the record's … a later pass makes them read the studio's own records (or drop
 * the figures)"; his overnight word "fix it as you recommended") **What the New lead's AI brief may say about the studio's own record.** Each
 * figure is worked out from the studio's DECIDED leads — the ones it won or lost — and said only when the record says it:
 *   · "leads contacted same-day reach Met 3.1× more often" — the decided leads someone contacted, split by whether the first contact (Response
 *     time's rule, `factsFrom`) fell on the calendar day the lead was added; "reach Met" is the Sales funnel's rule (`reachedOf`: Met, Quote
 *     sent or Won, by a move, the stage or what only a later step leaves);
 *   · "S$70.5K on a HDB 4-Room sits in your studio's sweet spot" and its tag "Budget fit · strong match" — leads like this one (the same
 *     property type and the same budget band, `budgetBand`) were won more often than the studio's other decided leads;
 *   · "leads like this one book a meet 2.2× more often" — the same leads against the rest, reaching Met. (The mock's sentence was about leads
 *     "shown a like-for-like project on the first call": no record holds what a client was shown, so the figure says what the record holds.)
 * Too few to say it — fewer than MIN_DECIDED decided leads in the comparison, or fewer than MIN_SIDE on either side of it — and the figure is
 * left out (the sentence, or the whole Budget fit brief), never made up. A figure that would not read "more often" (1.0× or less) is left out
 * too. Pure and client-safe: the server hands the facts (lib/leads/brief-figures-queries.ts).
 * (the pending pass 2026-11-03, PL item 1 — extended to every stage on the coordinator's word: "the brief says nothing that isn't on record")
 * The other stages' figures the record can hold, by the same minimums:
 *   · Contacted — "leads met within 7 days of first contact are won 2.4× more often": the decided leads that reached Met, split by the
 *     calendar days from their first contact to their first meeting (a Met log's own "when", else the move; a meeting held);
 *   · Met — "quotes sent inside the window win 1.8× more often": the decided leads with a meeting and a quote sent (the Quote Sent move or
 *     the quote's own first send), split by whether it went within 5 days of the meeting — the brief's own window;
 *   · Quote Sent — "half of your won or lost quotes had their answer within 9 days of sending": the median calendar days from the quote
 *     sent to the Won or Lost move, over at least MIN_DECIDED decided leads;
 *   · On Hold — "parked leads that hear from you resume 3× more often than ones left alone": the decided leads that were put on hold, split
 *     by whether a contact was logged while they were parked (a Notes contact log, a Contacted log's entry, a meeting held), and whether the
 *     hold ended in a move back to the pipeline rather than Lost.
 * The rest of the briefs' figures name what no record holds (a meeting's length, a renegotiation, a moodboard seen, a review's effect, a star
 * rating, a referral) — they were dropped in lib/leads/briefs.ts, the advice kept.
 */
import { budgetBand } from './budget-bands'
import { calendarDaysBetween } from '@/lib/format'

/** The fewest decided leads a comparison must hold before a brief quotes it (the pending pass's rule). */
export const MIN_DECIDED = 10
/** The fewest on each side of it — one lead on a side would make a "3×" out of a single client. */
export const MIN_SIDE = 3

/** One lead the studio won or lost, as the brief's figures read it. */
export type DecidedLead = {
  id: string
  won: boolean
  /** It reached Met, or further (the Sales funnel's rule). */
  met: boolean
  /** Its first contact fell on the calendar day it was added — null when nobody contacted it. */
  sameDay: boolean | null
  propertyType: string
  budgetMinor: number
  /** (every stage) epoch ms, each null when the record has none: the first contact, the first meeting, the quote first sent, the Won / Lost move */
  contactedAt?: number | null
  metAt?: number | null
  quotedAt?: number | null
  decidedAt?: number | null
  /** (every stage) its first hold: a contact logged while it was parked, and whether the hold ended in a move back to the pipeline */
  hold?: { heard: boolean; resumed: boolean } | null
}

/** What the New brief may say — each null / false when the record can't say it. */
export type BriefFigures = {
  /** "3.1" — leads contacted same-day reach Met this many times more often */
  sameDayMet: string | null
  /** this budget on this property type wins more often than the studio's other leads */
  sweetSpot: boolean
  /** "2.2" — leads like this one book a meet this many times more often */
  likeMet: string | null
  /** (Contacted) "2.4" — leads met within MET_SOON_DAYS of first contact are won this many times more often */
  metSoonWon: string | null
  /** (Met) "1.8" — quotes sent within QUOTE_SOON_DAYS of the meeting win this many times more often */
  quickQuoteWon: string | null
  /** (Quote Sent) half of the won or lost quotes had their answer within this many days of sending */
  decideDays: number | null
  /** (On Hold) "3.0" — parked leads that heard from the studio resume this many times more often */
  heardResume: string | null
  /** how many decided leads the studio has — for the outcome's words, never printed */
  decided: number
}
export const NO_FIGURES: BriefFigures = { sameDayMet: null, sweetSpot: false, likeMet: null, metSoonWon: null, quickQuoteWon: null, decideDays: null, heardResume: null, decided: 0 }
/** The briefs' own windows — "lock one in" within a week, "Send the quote within 5 days". */
export const MET_SOON_DAYS = 7
export const QUOTE_SOON_DAYS = 5

type Side = { hit: number; n: number }
const sideOf = (xs: DecidedLead[], hit: (x: DecidedLead) => boolean): Side => ({ hit: xs.filter(hit).length, n: xs.length })
/** Enough on both sides of a comparison to say anything about it. */
const enough = (a: Side, b: Side) => a.n + b.n >= MIN_DECIDED && a.n >= MIN_SIDE && b.n >= MIN_SIDE

/** "3.1" — how many times more often side `a` does it than side `b`, one decimal; null when the record is too thin to say it, when `b` never
    did it (no "N×" to quote), or when it isn't more often at all. */
export function timesMoreOften(a: Side, b: Side): string | null {
  if (!enough(a, b) || a.hit === 0 || b.hit === 0) return null
  const r = Math.round(((a.hit / a.n) / (b.hit / b.n)) * 10) / 10
  return r > 1 ? r.toFixed(1) : null
}
/** Side `a` does it more often than side `b` — with enough on both sides to say so. */
export function moreOften(a: Side, b: Side): boolean {
  return enough(a, b) && a.hit > 0 && a.hit / a.n > b.hit / b.n
}

const typeKey = (t: string | null | undefined) => (t ?? '').trim().toLowerCase()

/** "Half of them took n days or less" — the lower median of whole calendar days (never under 1); null below MIN_DECIDED. */
export function halfWithin(days: number[]): number | null {
  if (days.length < MIN_DECIDED) return null
  const sorted = [...days].map((d) => Math.max(0, d)).sort((a, b) => a - b)
  return Math.max(1, sorted[Math.ceil(sorted.length / 2) - 1]!)
}
/** A comparison split in two by `soon`, counted by `hit`. */
const split = (xs: DecidedLead[], soon: (d: DecidedLead) => boolean, hit: (d: DecidedLead) => boolean) =>
  timesMoreOften(sideOf(xs.filter(soon), hit), sideOf(xs.filter((d) => !soon(d)), hit))

/** The briefs' figures for one lead, from the studio's decided leads (the lead itself left out). */
export function briefFiguresFor(lead: { id: string; propertyType: string | null | undefined; budgetMinor: number }, decided: DecidedLead[]): BriefFigures {
  const others = decided.filter((d) => d.id !== lead.id)
  const contacted = others.filter((d) => d.sameDay !== null)
  const sameDayMet = timesMoreOften(sideOf(contacted.filter((d) => d.sameDay), (d) => d.met), sideOf(contacted.filter((d) => !d.sameDay), (d) => d.met))
  /* (every stage) the other stages' figures — each over the decided leads whose record holds both of its days */
  const met = others.filter((d) => d.contactedAt != null && d.metAt != null)
  const metSoonWon = split(met, (d) => calendarDaysBetween(d.contactedAt!, d.metAt!) <= MET_SOON_DAYS, (d) => d.won)
  const quoted = others.filter((d) => d.metAt != null && d.quotedAt != null)
  const quickQuoteWon = split(quoted, (d) => calendarDaysBetween(d.metAt!, d.quotedAt!) <= QUOTE_SOON_DAYS, (d) => d.won)
  const decideDays = halfWithin(others.filter((d) => d.quotedAt != null && d.decidedAt != null).map((d) => calendarDaysBetween(d.quotedAt!, d.decidedAt!)))
  const parked = others.filter((d) => d.hold)
  const heardResume = split(parked, (d) => d.hold!.heard, (d) => d.hold!.resumed)
  const stages = { metSoonWon, quickQuoteWon, decideDays, heardResume }
  const type = typeKey(lead.propertyType)
  if (!type || lead.budgetMinor <= 0) return { sameDayMet, sweetSpot: false, likeMet: null, ...stages, decided: others.length }
  const band = budgetBand(lead.budgetMinor)
  const like = others.filter((d) => typeKey(d.propertyType) === type && d.budgetMinor > 0 && budgetBand(d.budgetMinor) === band)
  const rest = others.filter((d) => !like.includes(d))
  const sweetSpot = moreOften(sideOf(like, (d) => d.won), sideOf(rest, (d) => d.won))
  const likeMet = sweetSpot ? timesMoreOften(sideOf(like, (d) => d.met), sideOf(rest, (d) => d.met)) : null
  return { sameDayMet, sweetSpot, likeMet, ...stages, decided: others.length }
}
