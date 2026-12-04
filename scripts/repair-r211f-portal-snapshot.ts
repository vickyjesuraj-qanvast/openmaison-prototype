/*
 * ── R211 f · A share's snapshot holds the schedule of its day (round 19, lane F — PRJ-02, REG-343) ──
 * The portal reads the newest share's snapshot, never the live rows. The demo's 19 Nov share of Ryan's schedule said "Electrical & plumbing is under
 * way" although that milestone had ended on 7 Nov — twelve days before the studio shared it — so the client's Home read "Electrical is under way · 2 of 7
 * done" beside an update about Carpentry. A snapshot holds what the schedule held on the day it was shared: a row that had ended before that day is
 * done; a row that had not started by then is coming up. Only a row's `state` is rewritten, from the snapshot's own dates (they move with the restore
 * day through `lib/db/demo-day.ts`), so the repair is idempotent and a second run finds nothing to do.
 * Tables that move: `project_schedule_shares` (the `snapshot` column of a share that contradicts its own day) — nothing else.
 */
import { rowsOf, H, type R209Ctx } from './r209-kit'

const isoOf = (sec: number) => new Date((sec + 8 * H) * 1000).toISOString().slice(0, 10)   // the studio's (Singapore) calendar day of a moment

export async function repairPortalSnapshot({ client, note }: R209Ctx): Promise<void> {
  const shares = await rowsOf(client, `SELECT id, shared_at AS at, snapshot FROM project_schedule_shares`)
  let fixed = 0
  for (const s of shares) {
    const snap = JSON.parse(String(s.snapshot)) as { rows?: { start: string; end: string; state: string }[] }
    const day = isoOf(Number(s.at))
    let changed = false
    for (const r of snap.rows ?? []) {
      const want = r.end < day ? 'done' : r.start > day ? 'coming_up' : 'in_progress'
      if (r.state === 'blocked' || r.state === want) continue   // a paused row keeps its word
      if (want === 'in_progress' && r.state === 'done') continue   // finished early, shared as done: the studio's own call
      r.state = want
      changed = true
    }
    if (!changed) continue
    await client.execute({ sql: `UPDATE project_schedule_shares SET snapshot = ? WHERE id = ?`, args: [JSON.stringify(snap), String(s.id)] })
    fixed++
  }
  if (fixed) note(`R211f ${fixed} share snapshot${fixed === 1 ? '' : 's'} hold the schedule of their day`)
}

/** The checks the main repair prints: [label, a query that returns the offending rows]. */
export function portalSnapshotChecks(): [string, string][] {
  return [
    ['share snapshot with a row not done that had ended before its share day (R211f)', `SELECT s.id FROM project_schedule_shares s, json_each(s.snapshot, '$.rows') r WHERE json_extract(r.value, '$.end') < date(s.shared_at, 'unixepoch', '+8 hours') AND json_extract(r.value, '$.state') NOT IN ('done', 'blocked')`],
  ]
}
