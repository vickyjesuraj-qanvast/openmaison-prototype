/**
 * (UAT round 2026-11-01, wave C — item 1, his option B: "Until the client picks, lists and reports show both figures — 'E1 S$68,176 · E0
 * S$69,953'. Pipeline figures count the first grade.") A quote's figures as a list, a card, ⌘K, the Dashboard or a link card prints them —
 * pure, client-safe. While the client hasn't chosen, each grade's total by its name; once chosen (or with one price), the one figure. The
 * sums and the sorts keep reading `amount_minor` — the first grade's until the pick, then the chosen one's.
 */
import { bothFigures, gradeLabel, gradeName, gradesOf, pickOf } from './grades'

type Figured = { gradesJson?: string | null; gradePick?: number | null; kind?: string | null; amountMinor: number; amount2Minor?: number | null }

/** Each grade's figure by its short name — `[{ name: 'E1', minor }, { name: 'E0', minor }]` — while the client chooses; null otherwise. */
export function gradeFigures(q: Figured): { name: string; /** (the sales demo 2026-11-30 — A1-4) the grade as the client reads it — "E1 board" */ label: string; minor: number }[] | null {
  const g = gradesOf(q)
  if (!g || pickOf(q) || typeof q.amount2Minor !== 'number') return null
  return [{ name: gradeName(g, 1), label: gradeLabel(g, 1), minor: q.amountMinor }, { name: gradeName(g, 2), label: gradeLabel(g, 2), minor: q.amount2Minor }]
}

/** The quote's figure in a surface's own money words — "E1 S$68,176 · E0 S$69,953" while the client chooses, else the one figure. */
export const figureWords = (q: Figured, money: (minor: number) => string): string => bothFigures(q, money) ?? money(q.amountMinor)
