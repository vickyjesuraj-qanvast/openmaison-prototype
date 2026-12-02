/*
 * ── R209 f · Meetings (the sales demo, round 16 — reviewer 3's F12) ──
 * The Met step's log was the only record of 14 meetings: "From the Met step", 12:00 PM, no faces, no summary. Each becomes a meeting the studio
 * held — its time (a morning slot, never all noon), its members' faces, its notes — and the Met log names it (`meetingId`), as the Move stage window
 * does. Four of them were run with the Meeting Copilot (source "live", a length, a saved summary, a score, a checklist, the objections it logged), so
 * Reports › Meetings has figures to read. Nothing the logs said is lost: their notes stay on the log and on the meeting.
 */
import { parseInputDateTime } from '../lib/format'
import { H, fmt, one, rowsOf, type R209Ctx } from './r209-kit'

/** The morning slots a first meeting is given (a log written at 2 PM leaves them room). */
const SLOTS = [10, 10.5, 11, 9.5, 11.5, 10.25, 9.75, 11.25]
const DISCLOSURE = 'I’m using an assistant in our meeting to help me give you the best ideas. It follows what we discuss and suggests things to me. What we say stays with our studio — it’s only used for this meeting and never shared with anyone else.'

/** The four run with the Copilot: [lead, minutes, score, checklist done, tags, objection kinds, tip rules acted on]. */
const LIVE: Record<string, { min: number; score: number; done: number; tags: string[]; objections: string[]; seen: string[]; acted: string[] }> = {
  'Benjamin Han': { min: 29, score: 78, done: 11, tags: ['Premium client', 'Wants kitchen', 'Wants bathroom', 'Likes modern'], objections: ['price'], seen: ['price_pushback', 'visual_reference', 'decision_deferred'], acted: ['price_pushback', 'visual_reference'] },
  'Lionel Tay': { min: 28, score: 81, done: 12, tags: ['Condo owner', 'Wants kitchen', 'Likes modern'], objections: [], seen: ['visual_reference', 'timeline_urgent'], acted: ['visual_reference', 'timeline_urgent'] },
  'Harpreet Kaur': { min: 26, score: 66, done: 10, tags: ['Budget concern', 'Comparing IDs', 'Wants bathroom'], objections: ['competition', 'price'], seen: ['competitor_mention', 'price_pushback', 'hesitation'], acted: ['competitor_mention'] },
  'Vivien Lee': { min: 24, score: 61, done: 9, tags: ['Price sensitive', 'Spouse absent', 'First renovation'], objections: ['price', 'commitment'], seen: ['price_pushback', 'decision_deferred', 'hesitation'], acted: [] },
}

type Json = Record<string, unknown>
/** What was said at a first meeting, as the notes the member typed (a few lines in the house's "Name: said" form), from what the lead's record holds. */
function talk(first: string, member: string, r: Record<string, unknown>): string {
  const who = member.charAt(0).toUpperCase() + member.slice(1)
  const budget = r.budget_minor ? `around S$ ${Math.round(Number(r.budget_minor) / 100 / 1000)}k` : 'still being worked out'
  return [`${first}: We have a ${r.property_type ? String(r.property_type) : 'home'} and we want to renovate the parts we use every day.`,
    `${who}: What budget are you working with?`, `${first}: Our budget is ${budget}.`,
    `${first}: We like ${r.style ? String(r.style).toLowerCase() : 'a calm, practical'} look, nothing too busy.`,
    `${who}: Let’s walk the rooms, then I’ll send a quote and a mood board this week.`].join('\n')
}
const ids = (s: unknown): string[] => { try { const v = JSON.parse(String(s)); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [] } catch { return [] } }

export async function repairMeetings({ client, sid, note }: R209Ctx): Promise<void> {
  const logs = await rowsOf(client, `SELECT l.id AS lead_id, l.name, l.property_type, l.property_address, l.budget_minor, l.style, l.area_sqft, l.key_collection, s.id AS log_id, s.created_at AS logged_at, s.moved_by, s.payload
    FROM leads l JOIN stage_logs s ON s.lead_id = l.id AND s.to_stage = 'Met' WHERE l.deleted_at IS NULL ORDER BY s.created_at`)
  /* the latest Met row of each lead, the way `metEntries` reads it */
  const latest = new Map<string, (typeof logs)[number]>()
  for (const r of logs) latest.set(String(r.lead_id), r)
  const [kevinBrief] = await rowsOf(client, `SELECT m.brief_json FROM meetings m JOIN leads l ON l.id = m.lead_id WHERE m.brief_json IS NOT NULL AND l.name = 'Kevin Ng' LIMIT 1`)
  const template = kevinBrief?.brief_json ? (JSON.parse(String(kevinBrief.brief_json)) as Json) : null
  let made = 0, live = 0, retimed = 0, i = 0
  for (const [leadId, r] of latest) {
    const payload = JSON.parse(String(r.payload || '{}')) as { meetings?: { where?: string; when?: string; notes?: string; meetingId?: string }[] }
    const m0 = payload.meetings?.[0]
    if (!m0?.when || m0.meetingId) continue
    const base = parseInputDateTime(m0.when)
    if (!base) continue
    const id = sid(leadId, 'meeting_r209')
    let whenSec = Math.floor(base.getTime() / 1000)
    /* noon, the default, becomes a morning slot — only when the log was written after it */
    if (m0.when.endsWith('12:00 PM') && Number(r.logged_at) >= whenSec + H) {
      whenSec = whenSec - 12 * H + Math.round(SLOTS[i % SLOTS.length]! * H)
      retimed++
    }
    i++
    const whenText = fmt(whenSec)
    const members = (await rowsOf(client, `SELECT member_id FROM lead_assignees WHERE lead_id = ? ORDER BY assigned_at, member_id`, [leadId])).map((a) => String(a.member_id))
    const by = String(r.moved_by || members[0] || 'dane')
    const lead = String(r.name), first = lead.split(' ')[0]!
    const plan = LIVE[lead]
    const startsMs = whenSec * 1000
    const lengthMin = plan?.min ?? 45
    const endsMs = startsMs + lengthMin * 60_000
    const place = r.property_address ? String(r.property_address) : null
    const project = ((await one(client, `SELECT id FROM projects WHERE lead_id = ? AND deleted_at IS NULL`, [leadId]))?.id as string | undefined) ?? null
    const common = { id, place, startsMs, endsMs, members: JSON.stringify(members.length ? members : [by]), by, notes: String(m0.notes ?? '').trim() || talk(first, String(members[0] ?? by), r) }
    if (!plan) {
      made += (await client.execute({ sql: `INSERT OR IGNORE INTO meetings (id, lead_id, project_id, aim, where_kind, place, starts_at, ends_at, status, member_ids, source, notes, created_by, created_at, updated_at) VALUES (?, ?, ?, 'first_consultation', ?, ?, ?, ?, 'held', ?, 'notes', ?, ?, ?, ?)`,
        args: [common.id, leadId, project, 'In person', place, startsMs, endsMs, common.members, common.notes, by, startsMs - 2 * 86_400_000, endsMs] })).rowsAffected
    } else if (template) {
      const t = template as Json & { profile: Json; objections: Json[] }
      const brief: Json = { ...t,
        summary: `Met ${first} in person for a first consultation at the property. ${common.notes ? common.notes.split(/(?<=\.)\s/)[0] ?? '' : ''} ${plan.objections.length ? 'They raised ' + plan.objections.map((o) => (o === 'price' ? 'the price' : o === 'competition' ? 'another studio' : 'taking time to decide')).join(' and ') + ' and the next step was agreed.' : 'They were ready to go ahead and the next step was agreed.'}`.replace(/\s+/g, ' ').trim(),
        profile: { ...t.profile, propertyType: r.property_type ? String(r.property_type) : null, areaSqft: r.area_sqft == null ? null : Number(r.area_sqft), budgetMinor: r.budget_minor == null ? null : { min: Number(r.budget_minor), max: Number(r.budget_minor) }, styles: r.style ? [String(r.style)] : [], timeline: null, keyCollection: r.key_collection ? String(r.key_collection) : null, decisionMakers: null, concerns: plan.objections.map((o) => (o === 'price' ? 'Price' : o === 'competition' ? 'Competition' : 'Decision')), competitors: [] },
        followUp: `Hi ${first}, thank you for meeting us today. We’ll prepare the quote from what we measured and send it to you shortly.`,
        actions: ['Prepare the quote for the rooms we walked through', `Send ${first} a summary and a mood board`, 'Set the next meeting'],
        objections: (t.objections ?? []).filter((o) => plan.objections.includes(String(o.kind))),
        score: plan.score, checklist: { done: plan.done, total: 13, missed: [] }, tags: plan.tags, madeFrom: 'live', edited: [] }
      const seen: Record<string, number> = {}
      plan.seen.forEach((k, n) => { seen[`${k}:${n + 4}`] = startsMs + (6 + n * 5) * 60_000 })
      const state = { hand: {}, tickedAt: {}, dismissed: [], acted: plan.acted.map((k) => `${k}:${plan.seen.indexOf(k) + 4}`), seen, tags: [], removedTags: [], boards: [], scores: [{ at: startsMs + 10 * 60_000, score: Math.max(30, plan.score - 18) }, { at: endsMs - 60_000, score: plan.score }] }
      const added = (await client.execute({ sql: `INSERT OR IGNORE INTO meetings (id, lead_id, project_id, aim, where_kind, place, starts_at, ends_at, status, member_ids, consent_kind, consent_at, consent_by, disclosure_text, started_at, started_by, ended_at, blocks, free_blocks, source, notes, state_json, brief_json, brief_at, brief_saved_at, brief_saved_by, created_by, created_at, updated_at) VALUES (?, ?, ?, 'first_consultation', 'In person', ?, ?, ?, 'held', ?, 'told', ?, ?, ?, ?, ?, ?, 3, 3, 'live', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [id, leadId, project, place, startsMs, endsMs, common.members, startsMs, by, DISCLOSURE, startsMs, by, endsMs, common.notes, JSON.stringify(state), JSON.stringify(brief), endsMs + 120_000, endsMs + 900_000, by, by, startsMs - 2 * 86_400_000, endsMs + 900_000] })).rowsAffected
      live += added
      made += added
      if (added) for (const [n, kind] of plan.objections.entries()) {
        const o = (t.objections ?? []).find((x) => String(x.kind) === kind)
        await client.execute({ sql: `INSERT OR IGNORE INTO copilot_objection_log (id, meeting_id, lead_id, member_id, objection_type, objection_description, competitor_name, recommended_response, detected_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
          args: [sid(`${id}:${kind}`, 'objection_r209'), id, leadId, by, kind, String(o?.said ?? 'Honestly the price feels a bit high compared with what we expected.'), o?.answer == null ? null : String(o.answer), startsMs + (8 + n * 6) * 60_000] })
      }
    }
    /* the Met rows name the meeting and say its time; the later rows copy the same list */
    for (const s of await rowsOf(client, `SELECT id, payload FROM stage_logs WHERE lead_id = ? AND instr(payload, '"meetings"') > 0`, [leadId])) {
      const p = JSON.parse(String(s.payload)) as { meetings?: { when?: string; meetingId?: string }[] }
      const m = p.meetings?.[0]
      if (!m || !m.when || m.meetingId) continue
      m.when = whenText
      m.meetingId = id
      await client.execute({ sql: `UPDATE stage_logs SET payload = ? WHERE id = ?`, args: [JSON.stringify(p), String(s.id)] })
    }
  }
  note(made || retimed ? `f · ${made} Met-step meetings are meetings the studio held (${live} run with the Copilot) · ${retimed} at a real time of day` : 'f · every Met log names a meeting')
}

export function meetingChecks(): [string, string][] {
  return [
    ['the sales demo (R209 f): no live lead’s Met log is left without its meeting, and no two meetings of a lead start at the same minute', `SELECT l.name FROM leads l JOIN stage_logs s ON s.lead_id = l.id AND s.to_stage = 'Met' WHERE l.deleted_at IS NULL AND json_extract(s.payload, '$.meetings[0].when') IS NOT NULL AND json_extract(s.payload, '$.meetings[0].meetingId') IS NULL AND s.id = (SELECT id FROM stage_logs x WHERE x.lead_id = l.id AND x.to_stage = 'Met' ORDER BY x.created_at DESC LIMIT 1) UNION ALL SELECT lead_id FROM meetings WHERE deleted_at IS NULL GROUP BY lead_id, starts_at HAVING count(*) > 1`],
    ['the sales demo (R209 f): at least three held meetings were run with the Copilot, each with a length, a saved summary and a score', `SELECT 'few' WHERE (SELECT count(*) FROM meetings WHERE source = 'live' AND status = 'held' AND ended_at > started_at AND brief_saved_at IS NOT NULL AND json_extract(brief_json, '$.score') > 0) < 3`],
  ]
}
void ids
