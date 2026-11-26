/**
 * (Vicky's fixes 2026-11-26, F3 — round 12's "your call" 4, his "fix these") How wide a stage's chip is — the outlined DS Tag every list draws a
 * stage with (caption-xs: Inter 500 at 10px, in capitals, 8 + 8 in) — worked out from its words, so the Leads listing's Stage column (and its
 * ghost) can grow to the studio's longest stage and say it whole, never "…". Pure and the same on the server and in the browser, so the first
 * render, the ghost and the hydrated page agree: each capital's advance measured in the house font (2026-11-26, Chromium, the Tag's own font);
 * a letter not in the table counts as the widest one, so a stage is never drawn narrower than it is. The seven built-in stages keep today's
 * widths (146 at a desk, 120 on a touch tablet) whenever no studio stage is longer.
 */
import { stageLabel } from './enums'

/** Each capital's advance at the Tag's 10px (Inter 500, uppercase), in px. */
const ADVANCE: Record<string, number> = {
  A: 7.22, B: 6.569, C: 7.336, D: 7.219, E: 6.033, F: 5.892, G: 7.477, H: 7.445, I: 2.727, J: 5.753, K: 6.877, L: 5.655, M: 9.128, N: 7.564,
  O: 7.667, P: 6.419, Q: 7.688, R: 6.48, S: 6.461, T: 6.53, U: 7.402, V: 7.22, W: 10.241, X: 7.009, Y: 6.963, Z: 6.408,
  '0': 6.453, '1': 4.15, '2': 6.166, '3': 6.27, '4': 6.563, '5': 6.03, '6': 6.3, '7': 5.888, '8': 6.295, '9': 6.3,
  ' ': 2.666, '&': 6.533, '-': 4.627, "'": 3.128, '’': 2.775, '.': 3.034, ',': 3.034, '/': 3.697, '(': 3.689, ')': 3.689, '+': 6.673, ':': 3.034,
  '#': 6.386, '!': 3.045, '?': 5.273, '"': 4.945, '“': 4.736, '”': 4.709, '@': 9.827, '%': 9.931, '*': 5.203, '_': 4.628, ';': 3.155,
}
const WIDEST = 10.241
/** The Tag's own 8 + 8 in. */
const TAG_PAD = 16

/** The chip's width, in px, for a stage's display words (capitals as the Tag sets them). */
export function stageChipWidth(stage: string): number {
  const words = stageLabel(stage).toUpperCase()
  let w = 0
  for (const ch of words) w += ADVANCE[ch] ?? WIDEST
  return Math.ceil(w + TAG_PAD)
}

/** The widest chip among the stages a list can show. */
export const widestStageChip = (stages: readonly string[]): number => Math.max(0, ...stages.map(stageChipWidth))

/** The Leads listing's Stage column at a desk: the cell's 16 + 24, the chip, its 4 and the 20 chevron — today's 146, which holds every built-in
    stage ("QUOTE SENT ▾"), unless a studio's own stage needs more. */
export const DESK_STAGE_COLUMN = 146
/** …and on a touch tablet: 8 + 8 in, the chip, its 4 and the chevron — today's 120 unless a studio's own stage needs more. */
export const TABLET_STAGE_COLUMN = 120
/** `own` = the studio's own live stages (the journey's `live` names): the seven are drawn at today's widths, so only a longer studio stage moves it. */
export function stageColumnWidth(own: readonly string[], tablet = false): number {
  if (!own.length) return tablet ? TABLET_STAGE_COLUMN : DESK_STAGE_COLUMN
  const chip = widestStageChip(own) + 1   // a pixel of room for the browser's rounding
  return tablet ? Math.max(TABLET_STAGE_COLUMN, chip + 4 + 20 + 16) : Math.max(DESK_STAGE_COLUMN, chip + 4 + 20 + 40)
}

/** At a desk the Leads listing's To-dos column gives a longer Stage column its room back, its box's floor with it, down to 200 (273 − 73) — so the
    six still fit a 1440 frame for a stage of up to ~22 capitals. How much it gives for a Stage column this wide. */
export const TASK_GIVE_MAX = 73
export const stageGive = (stageColumn: number): number => Math.min(TASK_GIVE_MAX, Math.max(0, stageColumn - DESK_STAGE_COLUMN))
