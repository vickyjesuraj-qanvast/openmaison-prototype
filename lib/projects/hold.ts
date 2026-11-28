/**
 * (gaps build, package A — M-01, the owner's "build everything" of 2026-10-07) On hold: a MARK on a project that has not ended — never a stage
 * (Q-03 keeps Setting up · In progress · Completed, and a cancelled job ends through Complete anyway with its reason). It says since when, why
 * (the client reads the reason on their schedule — package D reads `holdOf`), and the day it should resume (optional). While a project is on
 * hold its attention reasons pause (lib/projects/attention.ts), its one filled action is Resume (lib/projects/next-step.ts), its schedule's
 * reminders stop, and the resume date passing raises a bell row (`project_hold_due`). Pure and client-safe.
 *
 * The columns (the contract between packages): `projects.on_hold_at` (timestamp ms, null = not on hold) · `on_hold_reason` (text, shown to
 * the client) · `on_hold_until` (a day's ms, may be null) · `on_hold_by` (member id).
 */
import { displayDate, displayDateNear, daysFromToday, daysSince, startOfDay } from '@/lib/format'

export type Hold = { since: number; reason: string; until: number | null; by: string | null }
type HoldColumns = { onHoldAt: Date | number | null; onHoldReason: string | null; onHoldUntil: number | null; onHoldBy?: string | null }

/** The project's hold, or null when it runs. */
export function holdOf(p: HoldColumns): Hold | null {
  if (p.onHoldAt === null || p.onHoldAt === undefined) return null
  const since = typeof p.onHoldAt === 'number' ? p.onHoldAt : p.onHoldAt.getTime()
  if (!Number.isFinite(since)) return null
  return { since, reason: (p.onHoldReason ?? '').trim(), until: typeof p.onHoldUntil === 'number' && Number.isFinite(p.onHoldUntil) ? p.onHoldUntil : null, by: p.onHoldBy ?? null }
}

/** The reason's length — one line the client reads on their schedule. */
export const HOLD_REASON_MAX = 200
/** The resume presets (the lead's On Hold dialog's, REG-453) — and Custom, which alone reveals the date; "No date yet" keeps none. */
export const HOLD_PRESETS = ['1 month', '3 months', '6 months'] as const
export const HOLD_PRESET_DAYS: Record<(typeof HOLD_PRESETS)[number], number> = { '1 month': 30, '3 months': 90, '6 months': 180 }

/** Local midnight of a moment, in ms — the day a resume date names. */
export const dayStart = (t: number): number => startOfDay(new Date(t))   // (Vicky's fixes 2026-11-26 — one clock) a moment's day in Singapore, a date's own

/** The resume day has come round (today or before) — the bell row, the attention reason and the Status card's alert. */
export const resumeDue = (h: Hold | null, now: number): boolean => !!h && h.until !== null && daysFromToday(h.until, now) <= 0   // (Vicky's pending calls 2026-11-25, R10-7)

/** "On hold since 2 Oct ’26" — the Status card's row and the listing's tooltip. (the Projects polish 2026-11-26 — R1) Given `now`, a day of this
    year says no year ("On hold since 14 Nov"): the brief, the Needs row and Progress read "14 Nov ’26" in November ’26. */
export const holdSince = (h: Hold, now?: number): string => `On hold since ${now === undefined ? displayDate(new Date(h.since)) : displayDateNear(new Date(h.since), now)}`
/** "Resumes 16 Nov" · "Was to resume 16 Nov" · "No resume date yet" — (R1) this year's day without its year. */
export function resumeLine(h: Hold, now: number): string {
  if (h.until === null) return 'No resume date yet'
  const day = displayDateNear(new Date(h.until), now)
  return resumeDue(h, now) && daysSince(h.until, now) > 0 ? `Was to resume ${day}` : `Resumes ${day}`
}
/** The listing's tooltip and the menu's help: since when, why, and when it resumes. */
export const holdSummary = (h: Hold, now: number): string => `${holdSince(h, now)}${h.reason ? ` — ${h.reason.replace(/[.!?]+$/, '')}` : ''}. ${resumeLine(h, now)}.`

/** A refusal while on hold: what can't happen until it resumes. */
export const ON_HOLD_START = 'This project is on hold — resume it before it starts'
export const NOT_ON_HOLD = 'This project is not on hold'
export const HOLD_ENDED = 'This project is completed — a completed project can’t be put on hold'
