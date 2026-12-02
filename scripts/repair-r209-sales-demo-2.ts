/*
 * ── R209 · The sales demo, the second half (round 16, 2026-11-30 — Vicky: "build all the pending items as recommended", on the demo-readiness
 *    audit's data rows D-01…D-25 and the thin lists a presenter opens) ──
 * R208 made the base safe for a sales room; R209 makes it read as a studio a prospect would like to be. Every part is idempotent (a second run finds
 * nothing to do), writes only the demo's own rows, keeps every row's trail (REG-343) and puts its moments on the studio's clock (`S0` + hours).
 * Run the repair twice when retaking the base (R93's vendors, R198's purge, R208's costs all hang off each other).
 *
 *   a · The first screen's two weak tiles. "Won in the last 90 days · 2 of 30 leads" and "Time to first contact · 26 hours" read R198's past record
 *       and the stage logs. The two Won leads R198 wrote 215–230 days back come in and are won inside the 90 days (scripts/repair-r198-past-record.ts);
 *       Ryan D'Souza (three days outside it) comes in; the leads the studio gave up on, put on hold or has been quoting for months are dated by when
 *       they really came in; and a lead's first contact follows its member within a working day (a few hours).
 */
import type { Client } from '@libsql/client'
import { parseInputDate, parseInputDateTime } from '../lib/format'
import { D, H, fmt, rowsOf, sgtHour, type R209Ctx } from './r209-kit'
import { repairHero, heroChecks } from './repair-r209b-hero'
import { repairQuotes, quoteChecks } from './repair-r209c-quotes'
import { repairRecords, recordChecks } from './repair-r209d-records'
import { repairLists, listChecks } from './repair-r209e-lists'
import { repairMeetings, meetingChecks } from './repair-r209f-meetings'
import { repairStudio, studioChecks } from './repair-r209g-studio'

export type { R209Ctx }

/** The leads' stage logs, payloads carrying the contact's own "when" as the window saves it. */
async function replaceWhen(client: Client, leadId: string, from: string, to: string): Promise<void> {
  if (!from || from === to) return
  await client.execute({ sql: `UPDATE stage_logs SET payload = replace(payload, ?, ?) WHERE lead_id = ? AND instr(payload, ?) > 0`, args: [`"when":"${from}"`, `"when":"${to}"`, leadId, `"when":"${from}"`] })
}

export async function repairSalesDemo2(ctx: R209Ctx): Promise<void> {
  await partWindow(ctx)
  await partFirstContact(ctx)
  await repairHero(ctx)
  await repairQuotes(ctx)
  await repairRecords(ctx)
  await repairLists(ctx)
  await repairMeetings(ctx)
  await repairStudio(ctx)
}

/* ── a · the 90 days ── */
const RYAN = '5e8b9c29'   // Ryan D'Souza (lead id prefix) — won 11 Sep, but came in 29 Aug: three days outside the window

async function partWindow({ client, note, S0 }: R209Ctx): Promise<void> {
  const say: string[] = []
  /* Ryan: came in 88 days ago (not 93), first spoken to the same afternoon, met the next day; his quote and his Quote Sent move stand */
  const [ryan] = await rowsOf(client, `SELECT id, created_at FROM leads WHERE id LIKE ? AND deleted_at IS NULL`, [`${RYAN}%`])
  if (ryan && Number(ryan.created_at) < S0 - 90 * D) {
    const id = String(ryan.id)
    const created = S0 - 88 * D + 11 * H, contact = created + 3 * H, met = S0 - 87 * D + 12 * H
    const logs = await rowsOf(client, `SELECT id, to_stage, payload FROM stage_logs WHERE lead_id = ? AND to_stage IN ('Contacted', 'Met') ORDER BY created_at`, [id])
    const old = new Map<string, string>()
    for (const l of logs) for (const x of (JSON.parse(String(l.payload)) as { logs?: { when?: string }[]; meetings?: { when?: string }[] })[l.to_stage === 'Met' ? 'meetings' : 'logs'] ?? []) if (x.when) old.set(`${l.to_stage}`, x.when)
    await client.batch([
      { sql: `UPDATE leads SET created_at = ?, seen_at = ? WHERE id = ?`, args: [created, created + 3 * H, id] },
      { sql: `UPDATE lead_assignees SET assigned_at = ? WHERE lead_id = ?`, args: [created + H / 2, id] },
      { sql: `UPDATE stage_logs SET created_at = ? WHERE lead_id = ? AND to_stage = 'Contacted'`, args: [contact + 900, id] },
      { sql: `UPDATE stage_logs SET created_at = ? WHERE lead_id = ? AND to_stage = 'Met'`, args: [met + 2 * H, id] },
      { sql: `UPDATE quotes SET created_at = max(created_at, ?) WHERE lead_id = ?`, args: [met + H, id] },
    ], 'write')
    await replaceWhen(client, id, old.get('Contacted') ?? '', fmt(contact))
    await replaceWhen(client, id, old.get('Met') ?? '', fmt(met))
    say.push('Ryan D’Souza came in inside the 90 days')
  }
  /* the leads a studio gave up on, put on hold, or has been quoting for a while: they came in when the records say a first contact was made —
     months before the decision, not the week of it. Dated back as a whole front (created · seen · assigned · the first Contacted log). */
  const cut = S0 - 90 * D
  const open = await rowsOf(client, `SELECT id, name, stage, created_at FROM leads WHERE deleted_at IS NULL AND direct = 0 AND created_at >= ? AND (stage IN ('Lost', 'On Hold', 'Quote Sent') OR (stage = 'Met' AND name <> 'Kevin Ng')) ORDER BY created_at, id`, [cut - 4 * D])
  let moved = 0
  for (const [i, l] of open.entries()) {
    const id = String(l.id), created = Number(l.created_at)
    const target = S0 - (96 + ((i * 3) % 19)) * D + (((created % D) + D) % D)   // the same hour of the day, 96–114 days back
    const k = Math.floor((created - target) / D)
    if (k < 1) continue
    const front = created + 3 * D
    const first = (await rowsOf(client, `SELECT id, created_at, payload FROM stage_logs WHERE lead_id = ? AND to_stage = 'Contacted' ORDER BY created_at LIMIT 1`, [id]))[0]
    const stmts = [
      { sql: `UPDATE leads SET created_at = created_at - ?, seen_at = CASE WHEN seen_at IS NULL THEN NULL ELSE seen_at - ? END WHERE id = ?`, args: [k * D, k * D, id] },
      { sql: `UPDATE lead_assignees SET assigned_at = assigned_at - ? WHERE lead_id = ? AND assigned_at IS NOT NULL AND assigned_at <= ?`, args: [k * D, id, front] },
    ]
    if (first && Number(first.created_at) <= front) {
      stmts.push({ sql: `UPDATE stage_logs SET created_at = created_at - ? WHERE id = ?`, args: [k * D, String(first.id)] })
      const whens = ((JSON.parse(String(first.payload)) as { logs?: { when?: string }[] }).logs ?? []).map((x) => x.when ?? '')
      for (const w of whens) {
        const at = w ? (parseInputDateTime(w) ?? parseInputDate(w)) : null
        if (at) await replaceWhen(client, id, w, fmt(at.getTime() / 1000 - k * D))
      }
    }
    await client.batch(stmts, 'write')
    moved++
  }
  if (moved) say.push(`${moved} leads the studio has been working for months are dated by when they came in`)
  note(say.length ? `a · ${say.join(' · ')}` : 'a · the 90 days read as a studio’s')
}

/* ── a · first contact ── */
/** A spread of hours between a member being put on a lead and the first contact (none under an hour, none over six). */
const HOURS = [2, 3, 1.5, 4, 2.5, 5, 3.5, 1, 6, 2, 4.5, 3]

async function partFirstContact({ client, note, S0 }: R209Ctx): Promise<void> {
  const cut = S0 - 90 * D
  const leads = await rowsOf(client, `SELECT id, created_at FROM leads WHERE deleted_at IS NULL AND direct = 0 AND created_at >= ? ORDER BY created_at, id`, [cut])
  let moved = 0, n = 0
  for (const l of leads) {
    const id = String(l.id)
    const assigns = (await rowsOf(client, `SELECT assigned_at FROM lead_assignees WHERE lead_id = ? ORDER BY assigned_at`, [id]))
    if (!assigns.length) continue
    const assigned = Number(assigns.find((a) => a.assigned_at)?.assigned_at ?? l.created_at)
    type Cand = { at: number; kind: 'log' | 'note' | 'meeting'; id: string; when?: string }
    const cands: Cand[] = []
    for (const g of await rowsOf(client, `SELECT id, payload, created_at FROM stage_logs WHERE lead_id = ? AND to_stage = 'Contacted'`, [id])) {
      const ws = (((JSON.parse(String(g.payload || '{}')) as { logs?: { when?: string }[] }).logs) ?? []).map((x) => x?.when ?? '').filter(Boolean)
        .map((w) => ({ w, t: (parseInputDateTime(w) ?? parseInputDate(w))?.getTime() ?? null })).filter((x): x is { w: string; t: number } => x.t !== null).sort((a, b) => a.t - b.t)
      cands.push(ws[0] ? { at: ws[0].t / 1000, kind: 'log', id: String(g.id), when: ws[0].w } : { at: Number(g.created_at), kind: 'log', id: String(g.id) })
    }
    for (const x of await rowsOf(client, `SELECT id, contacted_at, created_at FROM lead_notes WHERE lead_id = ? AND kind = 'contact'`, [id])) cands.push({ at: Number(x.contacted_at ?? x.created_at), kind: 'note', id: String(x.id) })
    for (const m of await rowsOf(client, `SELECT id, starts_at FROM meetings WHERE lead_id = ? AND status = 'held' AND deleted_at IS NULL`, [id])) cands.push({ at: Number(m.starts_at) / 1000, kind: 'meeting', id: String(m.id) })
    cands.sort((a, b) => a.at - b.at)
    const first = cands[0]
    if (!first) continue
    n++
    if (first.at - assigned < 8 * H || first.kind === 'meeting') continue
    let at = assigned + HOURS[n % HOURS.length]! * H
    if (sgtHour(at) >= 19) at = assigned + H
    if (sgtHour(at) >= 19 || sgtHour(at) < 9 || at >= first.at) continue
    if (first.kind === 'log') {
      const [next] = await rowsOf(client, `SELECT min(created_at) AS t FROM stage_logs WHERE lead_id = ? AND to_stage <> 'Contacted' AND created_at > ?`, [id, first.at])
      if (next?.t && Number(next.t) <= at + 900) continue
      await client.execute({ sql: `UPDATE stage_logs SET created_at = ? WHERE id = ?`, args: [Math.floor(at) + 900, first.id] })
      await replaceWhen(client, id, first.when ?? '', fmt(Math.floor(at)))
    } else await client.execute({ sql: `UPDATE lead_notes SET contacted_at = ?, created_at = ?, updated_at = ? WHERE id = ?`, args: [Math.floor(at), Math.floor(at) + 300, Math.floor(at) + 300, first.id] })
    moved++
  }
  note(moved ? `a · ${moved} leads’ first contact now follows their member within a working day` : 'a · every first contact follows its member within a working day')
}

/** The checks the main repair prints: [label, a query that returns the offending rows]. */
export function salesDemo2Checks(): [string, string][] {
  return [
    ['the sales demo (R209 a): the two won past leads are won inside the 90 days', `SELECT name FROM leads WHERE name IN ('Lionel Tay', 'Priscilla Ho') AND deleted_at IS NULL AND created_at < strftime('%s','now') - 90 * 86400`],
    ...heroChecks(),
    ...quoteChecks(),
    ...recordChecks(),
    ...listChecks(),
    ...meetingChecks(),
    ...studioChecks(),
  ]
}
