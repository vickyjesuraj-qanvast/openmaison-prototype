/**
 * (Yash's designs 2026-11-05, B16 — his INV-189) A quote's kept versions come in two kinds (`quote_versions.kind`):
 *  · 'revise' — Revise — new version kept the version as it stood (REG-565). One per version the quote has moved past.
 *  · 'send'   — the version as it first went to the client (With client), once per version (lib/quotes/sent-version.ts).
 * Every reader that counts versions — the revision marks, "what changed", Bring back, Activity's Revise line, the kept preview of an earlier
 * version — reads the revise rows: a version the quote moved past always has one, and it is that version as it was kept. Version History and
 * `?version=n` also read the send row of the version still being worked on — "Version 1 · sent", until Revise keeps that version itself; the
 * drawer then shows one row for it. Pure, client-safe.
 */
type Kept = { version: number; kind?: string | null; createdAt: Date | number }

/** The version as it first went to the client. */
export const isSentRow = (r: { kind?: string | null }) => r.kind === 'send'
/** The rows every version reader counts: Revise's own, one per version the quote moved past. */
export const revisedRows = <T extends { kind?: string | null }>(rows: readonly T[]): T[] => rows.filter((r) => !isSentRow(r))
/** The send row of the version still being worked on — null once that version is revised (or never went to the client). */
export function sentRowOf<T extends Kept>(rows: readonly T[], current: number): T | null {
  if (rows.some((r) => !isSentRow(r) && r.version === current)) return null
  return rows.find((r) => isSentRow(r) && r.version === current) ?? null
}
/** What `?version=n` opens: the version as Revise kept it — else, for the version still being worked on, as it went to the client. */
export function keptRowOf<T extends Kept>(rows: readonly T[], version: number, current: number): T | null {
  if (version < current) return rows.find((r) => !isSentRow(r) && r.version === version) ?? null
  if (version === current) return sentRowOf(rows, current)
  return null
}
