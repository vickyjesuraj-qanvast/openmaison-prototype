/*
 * ── R210 a · The three quotes the studio is still waiting on were sent last week, not two months ago (round 17 — Vicky 2026-12-01: "build all the
 *    pending items as recommended"; lane D's Needs, lane L's "Data for wave 2") ──
 * Vivien Lee, Serena Koh and Harpreet Kaur sit in Quote Sent; their quotes read as sent 56–64 days ago, so the Dashboard said "Serena hasn't answered
 * quote OM-10007 — 62 days" and a brief said "Follow up · day 61". Each lead's whole quote story — the meeting, the Met step, the quote made and
 * sent, the Quote Sent step, the client's invitation and questionnaire — moves by whole days (the hours stay the hours the story was written at), so
 * that the send is 5–9 days old and every later record (the client's chat, the contact notes) still comes after it. Their Contacted logs stay where
 * they are: those leads came in 100+ days ago, and the first screen's 90-day figures read when a lead came in (REG: Vicky took "leave it" at 26%).
 * A reminder the studio already sent (the client's Activity line `portal_reminded`, as the Dashboard's Remind writes it) rests the row for two days.
 * Idempotent: a lead whose quote went out within 10 days is left as it is.
 */
import { formatInputDateTime, parseInputDate, parseInputDateTime } from '../lib/format'
import { D, H, one, rowsOf, type R209Ctx } from './r209-kit'

/** Each lead: how old its send should read (days, studio clock), and who already reminded the client. */
const SENDS = [
  { lead: 'Serena Koh', number: 'OM-10007', age: 8.4, reminded: { by: 'germaine', daysAgo: 1, hour: 11 } },
  { lead: 'Harpreet Kaur', number: 'OM-10006', age: 7.2, reminded: { by: 'alex', daysAgo: 1, hour: 16 } },
  { lead: 'Vivien Lee', number: 'OM-10008', age: 5.2 },
] as const

const weekday = (sec: number) => new Date((sec + 8 * H) * 1000).getUTCDay()   // the studio's weekday (0 Sun … 6 Sat)
const working = (sec: number) => { const d = weekday(sec); return d >= 1 && d <= 5 }

export async function repairSends({ client, note, S0 }: R209Ctx): Promise<void> {
  const say: string[] = []
  const now = Math.floor(Date.now() / 1000)
  for (const s of SENDS) {
    const q = await one(client, `SELECT q.* FROM quotes q JOIN leads l ON l.id = q.lead_id WHERE q.number = ? AND l.name = ? AND l.deleted_at IS NULL AND q.deleted_at IS NULL`, [s.number, s.lead])
    if (!q || !q.client_sent_at) continue
    const sentAt = Number(q.client_sent_at)
    if (now - sentAt < 10 * D) continue   // already inside the week
    const leadId = String(q.lead_id)
    const qs = await one(client, `SELECT created_at FROM stage_logs WHERE lead_id = ? AND to_stage = 'Quote Sent' ORDER BY created_at LIMIT 1`, [leadId])
    const after = Number((await one(client, `SELECT min(contacted_at) AS t FROM lead_notes WHERE lead_id = ? AND kind = 'contact'`, [leadId]))?.t ?? now)
    const base = Math.round((now - sentAt) / D - s.age)   // whole days
    let delta = 0
    for (const [k, weekdays] of [[0, true], [1, true], [-1, true], [2, true], [-2, true], [3, true], [-3, true], [0, false], [1, false], [-1, false]] as const) {   // the nearest whole-day move that keeps the send on a working day (else any day) and ahead of what came after
      const d = (base + k) * D
      const moments = [sentAt, Number(qs?.created_at ?? sentAt)].map((t) => t + d)   // the send and the Quote Sent step on a working day (a site visit on a Saturday stands)
      if ((!weekdays || moments.every(working)) && sentAt + d < after - 2 * H && now - (sentAt + d) <= 9.6 * D && now - (sentAt + d) >= 3 * D) { delta = d; break }
    }
    if (!delta) continue
    const shift = (col: string) => `${col} = CASE WHEN ${col} IS NULL THEN NULL ELSE ${col} + ${delta} END`
    const shiftMs = (col: string) => `${col} = CASE WHEN ${col} IS NULL THEN NULL ELSE ${col} + ${delta * 1000} END`
    /* the moments written inside the Move stage window's payload: the meeting's "when" (every step's payload carries the whole journey) */
    const logs = await rowsOf(client, `SELECT payload FROM stage_logs WHERE lead_id = ? AND to_stage IN ('Met', 'Quote Sent') LIMIT 1`, [leadId])
    const when = ((JSON.parse(String(logs[0]?.payload ?? '{}')) as { meetings?: { when?: string }[] }).meetings ?? []).map((m) => m.when ?? '').filter(Boolean)
    for (const w of when) {
      const at = parseInputDateTime(w) ?? parseInputDate(w)
      if (at) await client.execute({ sql: `UPDATE stage_logs SET payload = replace(payload, ?, ?) WHERE lead_id = ? AND instr(payload, ?) > 0`, args: [`"when":"${w}"`, `"when":"${formatInputDateTime(new Date(at.getTime() + delta * 1000))}"`, leadId, `"when":"${w}"`] })
    }
    const qid = String(q.id)
    await client.batch([
      { sql: `UPDATE stage_logs SET ${shift('created_at')} WHERE lead_id = ? AND to_stage IN ('Met', 'Quote Sent')`, args: [leadId] },
      { sql: `UPDATE meetings SET ${shiftMs('starts_at')}, ${shiftMs('ends_at')}, ${shiftMs('created_at')}, ${shiftMs('updated_at')} WHERE lead_id = ? AND status = 'held' AND starts_at < ?`, args: [leadId, (sentAt + 1) * 1000] },
      { sql: `UPDATE quotes SET ${['created_at', 'sent_at', 'updated_at', 'approved_at', 'submitted_at', 'client_sent_at', 'reviewed_at', 'confirmed_at'].map(shift).join(', ')} WHERE id = ?`, args: [qid] },
      { sql: `UPDATE quote_items SET ${shift('created_at')}, ${shift('updated_at')} WHERE quote_id = ?`, args: [qid] },
      { sql: `UPDATE lead_events SET ${shift('at')} WHERE lead_id = ? AND kind IN ('invite_sent', 'questionnaire_asked', 'home_areas_changed') AND at <= ?`, args: [leadId, sentAt + D] },
      { sql: `UPDATE questions SET ${shift('created_at')} WHERE lead_id = ? AND created_at <= ?`, args: [leadId, sentAt + D] },
      { sql: `UPDATE homeowner_lead_links SET ${['invited_at', 'last_asked_at', 'created_at'].map(shift).join(', ')} WHERE lead_id = ? AND created_at <= ?`, args: [leadId, sentAt + D] },
    ], 'write')
    /* the client's chat about the quote comes after it went out (a question the day it arrived, not the day before) */
    const firstChat = Number((await one(client, `SELECT min(created_at) AS t FROM lead_messages WHERE lead_id = ?`, [leadId]))?.t ?? 0) / 1000
    if (firstChat && firstChat < sentAt + delta + 2 * H) {
      const days = Math.ceil((sentAt + delta + 3 * H - firstChat) / D)
      await client.execute({ sql: `UPDATE lead_messages SET created_at = created_at + ? WHERE lead_id = ?`, args: [days * D * 1000, leadId] })
    }
    /* the client's own reminder, kept as the Dashboard's Remind keeps it */
    if ('reminded' in s) {
      const has = await one(client, `SELECT 1 AS x FROM lead_events WHERE lead_id = ? AND kind = 'portal_reminded' AND json_extract(detail, '$.id') = ?`, [leadId, `quote:${qid}`])
      if (!has) await client.execute({ sql: `INSERT INTO lead_events (id, lead_id, kind, actor_id, at, detail) VALUES (?, ?, 'portal_reminded', ?, ?, ?)`, args: [`r210-remind-${qid.slice(0, 8)}`, leadId, s.reminded.by, S0 - s.reminded.daysAgo * D + s.reminded.hour * H, JSON.stringify({ id: `quote:${qid}`, title: `Quote ${s.number}`, name: s.lead })] })
    }
    say.push(`${s.lead}: quote ${s.number} sent ${Math.floor((now - (sentAt + delta)) / D)} days ago`)
  }
  note(say.length ? `a · ${say.join(' · ')}` : 'a · the quotes the studio waits on went out within the last ten days')
}

export function sendsChecks(): [string, string][] {
  return [
    ['the sales demo (R210 a): a Quote Sent lead’s quote went to the client within the last ten days, after its meeting and its Met step', `SELECT q.number FROM quotes q JOIN leads l ON l.id = q.lead_id WHERE l.stage = 'Quote Sent' AND l.deleted_at IS NULL AND q.kind = 'quote' AND q.deleted_at IS NULL AND (q.client_sent_at IS NULL OR q.client_sent_at < strftime('%s','now') - 10 * 86400 OR q.client_sent_at < (SELECT max(s.created_at) FROM stage_logs s WHERE s.lead_id = l.id AND s.to_stage = 'Met') OR (SELECT max(s.created_at) FROM stage_logs s WHERE s.lead_id = l.id AND s.to_stage = 'Quote Sent') < q.client_sent_at - 86400)`],
    ['the sales demo (R210 a): the client’s chat and contact notes come after the quote went out', `SELECT l.name FROM leads l JOIN quotes q ON q.lead_id = l.id WHERE l.stage = 'Quote Sent' AND l.deleted_at IS NULL AND q.kind = 'quote' AND q.deleted_at IS NULL AND (EXISTS (SELECT 1 FROM lead_messages m WHERE m.lead_id = l.id AND m.created_at / 1000 < q.client_sent_at) OR EXISTS (SELECT 1 FROM lead_notes n WHERE n.lead_id = l.id AND n.kind = 'contact' AND n.contacted_at < q.client_sent_at))`],
  ]
}
