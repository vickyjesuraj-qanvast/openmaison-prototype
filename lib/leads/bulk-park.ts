/**
 * (UAT round 2026-11-02 — row 458, Urban Home: "All 2000+ leads are appearing under New. Either apply an auto-filter or archive old leads") The
 * listing's bulk bar parks many leads at once — Put on hold · Mark as lost — through the same two dialogs a single lead's move opens: one reason
 * (On Hold: when to follow up; Lost: the competitor or the expected restart) for the whole selection, each lead its own stage log with that
 * payload, its Activity line and its stage-changed notice (`parkLeads` in app/leads/actions.ts), one Undo for all of them (`undoParkLeads`).
 * Leads the stage rule leaves where they are (already there, or a live project that keeps them Won — `stageIntent`) are counted, never moved.
 *
 * Pure — the words the bar, the dialog, the snackbar and the bell share, so the screen and the server say the same thing. INVENTED COPY.
 */
import { stageLabel } from '@/lib/leads/enums'   // (Vicky's pending calls 2026-11-25, R10-6) "On hold" in every line below

export type ParkStage = 'On Hold' | 'Lost'
export const isParkStage = (s: unknown): s is ParkStage => s === 'On Hold' || s === 'Lost'

/** What stayed where it was, and why: already in the stage · a live project keeps it Won · not this member's to move (Who sees leads), gone, or
    past the cap. */
export type ParkSkipped = { already: number; project: number; other: number }
export const NO_SKIP: ParkSkipped = { already: 0, project: 0, other: 0 }
export const skippedCount = (k: ParkSkipped) => k.already + k.project + k.other

/** One press moves at most this many (1.0's bulk cap was 2,000; a migrated backlog is larger) — the rest are counted as left. */
export const PARK_MAX = 5000

/** The bulk bar's two verbs — the dialogs' own titles (the calm UI build, 2-29: "the button says what happens"). */
export const PARK_VERB: Record<ParkStage, string> = { 'On Hold': 'Put on hold', Lost: 'Mark as lost' }

const leads = (n: number) => `${n} lead${n === 1 ? '' : 's'}`

/** "3 were already Lost" · "2 have projects and stay Won" · "4 left as they were" — null when nothing stayed. */
export function skipPhrase(k: ParkSkipped, stage: ParkStage): string | null {
  const n = skippedCount(k)
  if (!n) return null
  if (k.already === n) return `${n} ${n === 1 ? 'was' : 'were'} already ${stageLabel(stage)}`
  if (k.project === n) return `${n} ${n === 1 ? 'has a project and stays' : 'have projects and stay'} Won`
  return `${n} left as ${n === 1 ? 'it was' : 'they were'}`
}

/** The dialog's line under its title: "Moving 12 leads to Lost · 3 were already Lost". */
export const parkSubtitle = (n: number, stage: ParkStage, k: ParkSkipped): string => {
  const skip = skipPhrase(k, stage)
  return `Moving ${leads(n)} to ${stageLabel(stage)}${skip ? ` · ${skip}` : ''}`
}

/** The snackbar once it landed: "Moved to Lost" for one, "12 leads moved to Lost · 3 were already Lost" for several. */
export const parkedLine = (moved: number, stage: ParkStage, k: ParkSkipped): string => {
  const skip = skipPhrase(k, stage)
  const head = moved === 1 && !skip ? `Moved to ${stageLabel(stage)}` : `${leads(moved)} moved to ${stageLabel(stage)}`
  return skip ? `${head} · ${skip}` : head
}

/** Nothing in the selection can move: the reason, in one line ("These leads were already Lost"). */
export function noneLine(k: ParkSkipped, stage: ParkStage): string {
  const n = skippedCount(k)
  if (k.already === n) return n === 1 ? `This lead is already ${stageLabel(stage)}` : `These leads are already ${stageLabel(stage)}`
  if (k.project === n) return n === 1 ? 'This lead has a project — it stays Won' : 'These leads have projects — they stay Won'
  return `None of these leads can move to ${stageLabel(stage)}`
}

/** The Undo's answer when some leads had moved on since (another member, a later move): "10 of 12 leads moved back — 2 had moved on since". */
export const undoneLine = (back: number, of: number): string | null =>
  back >= of ? null : back === 0 ? 'None of these leads moved back — they had moved on since' : `${back} of ${leads(of)} moved back — ${of - back} had moved on since`

/** The bell's row for a member who hears about several of the moved leads at once (one row, never one per lead). */
export const parkedNoticeTitle = (n: number, stage: ParkStage) => `${leads(n)} moved to ${stageLabel(stage)}`
