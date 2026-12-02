/*
 * ── R210 b · Stale waiting records, settled with their trail (round 17 — "Needs your attention · 48" → a Monday a presenter can open on) ──
 * What a studio would already have dealt with: the client reminded about the two quotes (and the variation order) that sat unanswered, a held meeting's
 * brief saved to its lead long ago, the weekly update on the project nobody had told in a month, a lead that never answered closed as Lost. Each is
 * one record the app writes itself, written the same way (and its Activity line with it); nothing is deleted. Money rows — invoices to send, a payment
 * to confirm, bills and POs — are real work waiting and stay (their settling moves To collect, the P&L and the hero's profit).
 */
import { D, H, one, rowsOf, type R209Ctx } from './r209-kit'

export async function repairSettle({ client, note, S0 }: R209Ctx): Promise<void> {
  const say: string[] = []
  /* the variation order Ryan hasn't answered in 12 days: the studio reminded him yesterday (the Dashboard's Remind writes this Activity line) */
  const vo = await one(client, `SELECT q.id, q.lead_id, q.number, q.created_by, l.name FROM quotes q JOIN leads l ON l.id = q.lead_id WHERE q.number = 'VO-2' AND q.kind = 'variation' AND q.status = 'Sent to Client' AND q.deleted_at IS NULL AND l.name LIKE 'Ryan%'`)
  if (vo && !(await one(client, `SELECT 1 AS x FROM lead_events WHERE lead_id = ? AND kind = 'portal_reminded' AND json_extract(detail, '$.id') = ?`, [String(vo.lead_id), `quote:${vo.id}`]))) {
    await client.execute({ sql: `INSERT INTO lead_events (id, lead_id, kind, actor_id, at, detail) VALUES (?, ?, 'portal_reminded', ?, ?, ?)`, args: [`r210-remind-${String(vo.id).slice(0, 8)}`, String(vo.lead_id), String(vo.created_by ?? 'michelle'), S0 - D + 14 * H, JSON.stringify({ id: `quote:${vo.id}`, title: `Variation order ${vo.number}`, name: String(vo.name) })] })
    say.push('Ryan reminded about VO-2')
  }

  /* a meeting held two months ago, its summary never saved to the lead: saved the day it was written (the lead's fields already say what it says) */
  const stale = await rowsOf(client, `SELECT m.id, m.brief_at, m.member_ids FROM meetings m WHERE m.deleted_at IS NULL AND m.status = 'held' AND m.brief_at IS NOT NULL AND m.brief_saved_at IS NULL AND m.starts_at < ?`, [(S0 - 30 * D) * 1000])
  for (const m of stale) {
    const by = (JSON.parse(String(m.member_ids || '[]')) as string[])[0] ?? 'dane'
    const at = Number(m.brief_at) + 25 * 60_000
    await client.execute({ sql: `UPDATE meetings SET brief_saved_at = ?, brief_saved_by = ?, updated_at = ? WHERE id = ?`, args: [at, by, at, String(m.id)] })
    say.push('a stale meeting summary saved to its lead')
  }

  /* Ryan's project was last told about a month ago: Michelle wrote, Dane approved, it was posted three days ago (Activity: submitted · approved) */
  const ryan = await one(client, `SELECT p.id, p.lead_id, p.name, p.number FROM projects p WHERE p.number = 'P-2026-001' AND p.stage = 'in_progress'`)
  if (ryan) {
    const last = Number((await one(client, `SELECT max(published_at) AS t FROM project_updates WHERE project_id = ? AND status = 'published' AND deleted_at IS NULL`, [String(ryan.id)]))?.t ?? 0)
    if (S0 - last > 14 * D) {
      const ms = await one(client, `SELECT id FROM project_milestones WHERE project_id = ? AND title = 'Carpentry fabrication'`, [String(ryan.id)])
      const id = 'r210-update-ryan-carpentry', title = 'Carpentry fabrication is under way'
      const posted = S0 - 3 * D + 11 * H, sub = posted - 3 * H, appr = posted   // (R125: an update’s Activity line sits on its own moment)
      await client.execute({ sql: `INSERT OR IGNORE INTO project_updates (id, project_id, title, body, milestone_id, status, author_id, created_at, updated_at, submitted_by, submitted_at, reviewed_by, reviewed_at, published_by, published_at) VALUES (?, ?, ?, ?, ?, 'published', 'michelle', ?, ?, 'michelle', ?, 'dane', ?, 'dane', ?)`,
        args: [id, String(ryan.id), title, '<p>The workshop has started cutting the kitchen cabinets and the wardrobes. We have asked for a little more time so the finish is done properly; we will share the new dates once they are agreed.</p>', ms ? String(ms.id) : null, sub - 3 * H, posted, sub, appr, posted] })
      const detail = JSON.stringify({ id, title, name: String(ryan.name), number: String(ryan.number) })
      for (const [kind, actor, at] of [['project_update_submitted', 'michelle', sub], ['project_update_approved', 'dane', appr]] as const) {
        await client.execute({ sql: `INSERT OR IGNORE INTO lead_events (id, lead_id, kind, actor_id, at, detail, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)`, args: [`r210-${kind}-ryan`, String(ryan.lead_id), kind, actor, at, detail, String(ryan.id)] })
      }
      say.push('Ryan’s project told about the carpentry')
    }
  }

  /* a lead that came in by email 50 days ago and never answered the studio's call: closed as Lost, with its reason, two days ago */
  const marcus = await one(client, `SELECT id FROM leads WHERE name = 'Marcus Chen' AND stage = 'New' AND deleted_at IS NULL AND created_at < ?`, [S0 - 30 * D])
  if (marcus) {
    const at = S0 - 2 * D + 10 * H
    await client.batch([
      { sql: `UPDATE leads SET stage = 'Lost', updated_at = ? WHERE id = ?`, args: [at, String(marcus.id)] },
      { sql: `INSERT OR IGNORE INTO stage_logs (id, lead_id, from_stage, to_stage, payload, created_at, moved_by) VALUES (?, ?, 'New', 'Lost', ?, ?, 'dane')`, args: ['r210-lost-marcus-chen', String(marcus.id), JSON.stringify({ reason: 'No reply after three tries by email' }), at] },
    ], 'write')
    say.push('Marcus Chen closed as Lost')
  }
  note(say.length ? `b · ${say.join(' · ')}` : 'b · the stale waiting records are already settled')
}

export function settleChecks(): [string, string][] {
  return [
    ['the sales demo (R210 b): no held meeting from before last month still waits for its summary to be saved', `SELECT id FROM meetings WHERE deleted_at IS NULL AND status = 'held' AND brief_at IS NOT NULL AND brief_saved_at IS NULL AND starts_at < (strftime('%s','now') - 30 * 86400) * 1000`],
    ['the sales demo (R210 b): no lead sits in New for over a month', `SELECT name FROM leads WHERE stage = 'New' AND deleted_at IS NULL AND direct = 0 AND created_at < strftime('%s','now') - 30 * 86400`],
    ['the sales demo (R210 b): every lead moved to Lost has its stage log and a reason', `SELECT l.name FROM leads l WHERE l.stage = 'Lost' AND l.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM stage_logs s WHERE s.lead_id = l.id AND s.to_stage = 'Lost' AND json_extract(s.payload, '$.reason') IS NOT NULL)`],
  ]
}
