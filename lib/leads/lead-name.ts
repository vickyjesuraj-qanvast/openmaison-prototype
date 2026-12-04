import { titleCaseName } from '@/lib/format'

/**
 * (Round 19 — the whole-app audit 2026-12-03, LD-23; Vicky: "go ahead with all your recommendations". REG-329 (2026-09-04) had every lead's name read
 * as "Farah Ahmad", "whatever case the user types"; the audit found a hand-typed "AUDIT-LD Moves" announced as added, then listed as "Audit-Ld Moves".)
 * **A name typed by hand is kept as typed.** Only a name that is all lower-case or all upper-case — a sheet's import, a caps-lock slip — is
 * title-cased, which is what REG-329 was for; anything with a capital where a person put one stays exactly as they wrote it.
 * Reads and writes both go through it, so the snackbar names what the list shows.
 */
export function leadNameOf(input: string): string {
  const name = input.trim().replace(/\s+/g, ' ')
  const letters = name.replace(/[^\p{L}]/gu, '')
  if (!letters) return name
  return letters === letters.toLowerCase() || letters === letters.toUpperCase() ? titleCaseName(name) : name
}
