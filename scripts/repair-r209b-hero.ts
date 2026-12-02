/*
 * ── R209 b · A hero to follow end to end (the sales demo, round 16) ──
 * Benjamin Han (lead 2b6d6bfc…, P-2026-002) is the project a presenter follows from the first call to the client's portal. Every stage log said
 * `"notes":""` and carried a "Q-101" attachment from the first mocks; his Files folders read 0 items, his Notes and Questionnaire were empty, District
 * and Area size "—", and his site updates' photos did not show what their captions said.
 *
 *   b1 · Every open and won lead's contact logs and meetings carry a short note in a member's words (Lost leads stay as R198 wrote them); the
 *        "Q-101" attachment and the mock's "Contract_OliviaM_signed.pdf" are gone from the stage logs.
 *   b2 · Benjamin: his email, District and Area size; two notes and a contact log on the Notes tab; the Questionnaire answered.
 *   b3 · His Files: the signed agreement in Contract & VOs, the before photo in Site photos, the floor plan and the proposed layout in Shared with
 *        client, two renders in Renders — every file a record that exists.
 *   b4 · His site updates: each photo shows what its caption says (public/ pictures, each once), the wardrobe update says what its photo shows,
 *        "Water test report.pdf" has a real size, and no update is stamped before dawn.
 */
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { D, H, dataBytes, fmt, one, pdfData, replaceEverywhere, rowsOf, sgtHour, type R209Ctx } from './r209-kit'

const BENJAMIN = '2b6d6bfc-5d25-48c8-904a-6f7a7c85cec3'
const PUBLIC = join(process.cwd(), 'public')

/* ── b1 · what the member wrote on each log ── */
/** Contact notes by outcome (invented words — every one fits any renovation lead). `{who}` is the lead's given name, or "the client". */
const CONTACT: Record<string, string[]> = {
  'Meeting scheduled': [
    'Spoke for about ten minutes. {who} wants a designer to walk the unit — agreed a site visit and sent the confirmation on WhatsApp.',
    'Replied the same day and asked to meet before deciding. Sent two slots; {who} will pick one.',
    'Warm call. They have seen our work online and want to see the space with us first.',
  ],
  Connected: [
    'Went through what {who} wants done and a rough budget. Sent the portfolio and the price guide; will call back after the weekend.',
    'Short call — comparing two studios. Asked what the design fee covers; sent the one-page summary.',
    'Talked through the timeline. Works to start after the keys and the defects check; we will plan around it.',
  ],
  'Callback requested': ['In a meeting — asked us to call back after 6 PM. Reminder set.', 'Travelling this week. Asked for a call on Monday morning.'],
  'No response': ['No answer. Left a message and a WhatsApp; trying again tomorrow.'],
  'Not interested': ['Politely declined — already decided on another studio.'],
}
const MEET: Record<string, string[]> = {
  'In person': [
    'Walked the unit with them. Measured the main rooms, photographed the kitchen and bathrooms and noted what stays.',
    'Met at the unit. They showed the problem areas — storage and the kitchen layout. Agreed to send two layout options with the quote.',
    'Site visit done. Checked the ceiling height and the wet areas; they want the budget kept honest and itemised.',
  ],
  Online: ['Video call. Went through the brief and the reference photos; will send the proposed layout.'],
}
const SURNAMES = new Set(['tan', 'lim', 'lee', 'ng', 'koh', 'teo', 'goh', 'wong', 'zhang', 'chua', 'ho', 'yeo', 'low', 'han', 'quek', 'lau', 'foo', 'sim', 'see', 'seah', 'chen', 'ong', 'yap', 'tay', 'kaur', 'menon', 'kumar'])
const pick = <T,>(xs: readonly T[], seed: string): T => { let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 1_000_003; return xs[h % xs.length]! }
const whoOf = (name: string) => { const w = name.split(/\s+/)[0] ?? ''; return !w || SURNAMES.has(w.toLowerCase()) ? 'the client' : w }
const say = (text: string, name: string) => text.replace('{who}', whoOf(name)).replace(/^the client/, 'The client')

/** Benjamin's own words (the hero reads end to end). */
const BEN_CONTACT = 'Answered his email enquiry the same afternoon. A 5-room flat at SkyOasis @ Dawson, keys collected, nobody living there yet. Wants the kitchen opened up and a full-height wardrobe in the master bedroom. Budget about S$74,000.'
const BEN_MEET = 'Site visit with Dane and Germaine. Measured the whole flat, checked the wet areas and the service yard. Benjamin wants light oak laminate, a quartz top and a white kitchen; agreed to send a quote with the carpentry itemised.'

async function stageNotes({ client }: R209Ctx): Promise<number> {
  let changed = 0
  const logs = await rowsOf(client, `SELECT s.id, s.lead_id, s.payload, l.name, l.stage FROM stage_logs s JOIN leads l ON l.id = s.lead_id WHERE l.deleted_at IS NULL AND l.stage <> 'Lost' ORDER BY s.created_at`)
  for (const s of logs) {
    const raw = String(s.payload)
    if (!raw.includes('"notes":""') && !raw.includes('Q-101') && !raw.includes('Contract_OliviaM_signed.pdf')) continue
    const p = JSON.parse(raw) as { logs?: { notes?: string; outcome?: string; files?: string[] }[]; meetings?: { notes?: string; where?: string; files?: string[] }[] }
    const lead = String(s.lead_id), name = String(s.name), ben = lead === BENJAMIN
    for (const [i, l] of (p.logs ?? []).entries()) {
      if (!l.notes) l.notes = ben ? BEN_CONTACT : say(pick(CONTACT[l.outcome ?? ''] ?? CONTACT.Connected!, `${lead}:c${i}`), name)
      if (l.files?.includes('Q-101')) l.files = l.files.filter((f) => f !== 'Q-101')
    }
    for (const [i, m] of (p.meetings ?? []).entries()) {
      if (!m.notes) m.notes = ben ? BEN_MEET : say(pick(MEET[m.where ?? ''] ?? MEET['In person']!, `${lead}:m${i}`), name)
      if (m.files?.includes('Q-101')) m.files = m.files.filter((f) => f !== 'Q-101')
    }
    const next = JSON.stringify(p).replaceAll('Contract_OliviaM_signed.pdf', 'Interior Design Service Agreement.pdf')
    if (next !== raw) { await client.execute({ sql: `UPDATE stage_logs SET payload = ? WHERE id = ?`, args: [next, String(s.id)] }); changed++ }
  }
  /* the same "Q-101" on the Lost leads' logs (an attachment that was never a file) */
  const lost = await client.execute(`UPDATE stage_logs SET payload = replace(replace(payload, '"files":["Q-101"]', '"files":[]'), 'Contract_OliviaM_signed.pdf', 'Interior Design Service Agreement.pdf') WHERE instr(payload, 'Q-101') > 0 OR instr(payload, 'OliviaM') > 0`)
  return changed + lost.rowsAffected
}

/* ── b2 · Benjamin's record ── */
const BEN_QUESTIONS: { text: string; type: string; options?: string[]; answer: string }[] = [
  { text: 'Do you have pets?', type: 'text', answer: 'No pets' },
  { text: 'Alternative phone number', type: 'number', answer: '86420357' },
  { text: 'When do you want to move in?', type: 'text', answer: 'As soon as the handover is done' },
  { text: 'Are the keys collected?', type: 'single', options: ['Yes', 'No'], answer: 'Yes' },
  { text: 'Which rooms are in scope?', type: 'multi', options: ['Living room', 'Kitchen', 'Master bedroom', 'Bathrooms'], answer: JSON.stringify(['Living room', 'Kitchen', 'Master bedroom', 'Bathrooms']) },
  { text: 'Preferred interior style', type: 'text', answer: 'Contemporary — light oak and white' },
  { text: 'Total renovation budget (S$)', type: 'number', answer: '74000' },
  { text: 'Is the flat currently occupied?', type: 'single', options: ['Yes', 'No'], answer: 'No' },
  { text: 'Any structural changes planned?', type: 'text', answer: 'Take down the half-wall between the kitchen and the dining area' },
  { text: 'Which appliances are you keeping?', type: 'multi', options: ['Fridge', 'Hob & hood', 'Washer', 'Oven'], answer: JSON.stringify(['Fridge', 'Washer']) },
  { text: 'Best time to reach you', type: 'text', answer: 'Weekday evenings after 7 PM' },
]

async function heroRecord({ client, sid }: R209Ctx): Promise<string[]> {
  const out: string[] = []
  const [lead] = await rowsOf(client, `SELECT email, area, area_sqft, created_at FROM leads WHERE id = ? AND deleted_at IS NULL`, [BENJAMIN])
  if (!lead) return out
  if (!lead.email || !lead.area || !lead.area_sqft) {
    await client.execute({ sql: `UPDATE leads SET email = coalesce(nullif(email, ''), 'benjamin.han@example.com'), area = coalesce(nullif(area, ''), 'Central'), area_sqft = coalesce(area_sqft, 1180) WHERE id = ?`, args: [BENJAMIN] })
    out.push('his email, District and Area size')
  }
  const logAt = async (to: string) => Number((await one(client, `SELECT created_at AS t FROM stage_logs WHERE lead_id = ? AND to_stage = ?`, [BENJAMIN, to]))?.t ?? 0)
  const met = await logAt('Met'), sent = await logAt('Quote Sent')
  if (!(await rowsOf(client, `SELECT 1 AS x FROM lead_notes WHERE lead_id = ?`, [BENJAMIN])).length && met && sent) {
    const note = (id: string, kind: string, title: string | null, body: string, by: string, at: number, extra: Record<string, string | number | null> = {}) => ({
      sql: `INSERT OR IGNORE INTO lead_notes (id, lead_id, kind, title, body, channel, contacted_at, outcome, next_step_at, next_step_mode, author_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?)`,
      args: [id, BENJAMIN, kind, title, body, extra.channel ?? null, extra.contacted ?? null, extra.outcome ?? null, by, at, at] })
    await client.batch([
      note(sid(BENJAMIN, 'r209:note:brief'), 'note', 'The brief', 'Benjamin and Mei Ling want a bright, easy-to-clean home. Mei Ling decides the finishes; Benjamin signs. Budget about S$74,000 including GST, and they would like to move in as soon as the works are done.', 'dane', met + 3 * H),
      note(sid(BENJAMIN, 'r209:note:visit'), 'note', 'Site visit', 'Measured the flat with Germaine. The service yard is narrow, so the washer goes under the counter. The living room and the passage get new vinyl flooring; the bedroom floors stay.', 'germaine', met + 5 * H),
      note(sid(BENJAMIN, 'r209:note:log'), 'contact', null, 'Sent the three material boards. Benjamin picked the light oak laminate for the kitchen and a warm white for the walls.', 'dane', met + D + 4 * H, { channel: 'WhatsApp', contacted: met + D + 3 * H, outcome: 'Connected' }),
    ], 'write')
    out.push('two notes and a contact log')
  }
  if (!(await rowsOf(client, `SELECT 1 AS x FROM questions WHERE lead_id = ?`, [BENJAMIN])).length && met) {
    const at = met + 6 * H
    await client.batch([
      ...BEN_QUESTIONS.map((q, i) => ({
        sql: `INSERT OR IGNORE INTO questions (id, lead_id, text, type, options, answer, answered_by, answered_at, sort_order, created_at, required) VALUES (?, ?, ?, ?, ?, ?, 'studio', ?, ?, ?, 0)`,
        args: [sid(BENJAMIN, `r209:q:${i}`), BENJAMIN, q.text, q.type, q.options ? JSON.stringify(q.options) : null, q.answer, at + i * 60, i, at - 3600] })),
      { sql: `INSERT INTO lead_questionnaires (lead_id, total, client_answered, studio_answered, updated_at) VALUES (?, ?, 0, ?, ?) ON CONFLICT(lead_id) DO UPDATE SET total = excluded.total, studio_answered = excluded.studio_answered, updated_at = excluded.updated_at`, args: [BENJAMIN, BEN_QUESTIONS.length, BEN_QUESTIONS.length, at + 900] },
    ], 'write')
    out.push('the Questionnaire answered')
  }
  return out
}

/* ── b3 · his Files ── */
const jpeg = (rel: string) => readFileSync(join(PUBLIC, rel))
function jpegSize(b: Buffer): { w: number; h: number } {
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) { i++; continue }
    const m = b[i + 1]!
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }
    i += 2 + b.readUInt16BE(i + 2)
  }
  return { w: 480, h: 480 }
}

async function heroFiles({ client, sid }: R209Ctx): Promise<string[]> {
  const out: string[] = []
  const folder = async (name: string) => (await one(client, `SELECT id FROM lead_files WHERE lead_id = ? AND kind = 'folder' AND name = ? AND deleted_at IS NULL`, [BENJAMIN, name]))?.id as string | undefined
  const [contract, photos, shared, renders] = await Promise.all([folder('Contract & VOs'), folder('Site photos'), folder('Shared with client'), folder('Renders')])
  if (!contract || !photos || !shared || !renders) return out
  const items = async (parent: string) => Number((await one(client, `SELECT count(*) AS n FROM lead_files WHERE parent_id = ? AND deleted_at IS NULL`, [parent]))?.n ?? 0)
  const [signed] = await rowsOf(client, `SELECT id, title, signed_at FROM contracts WHERE lead_id = ? AND status = 'Signed' ORDER BY signed_at LIMIT 1`, [BENJAMIN])
  const [quote] = await rowsOf(client, `SELECT number, amount_minor, signed_at FROM quotes WHERE lead_id = ? AND kind = 'quote' AND status = 'Signed' LIMIT 1`, [BENJAMIN])
  const [proj] = await rowsOf(client, `SELECT agreed_value_minor FROM projects WHERE lead_id = ?`, [BENJAMIN])
  const [lead] = await rowsOf(client, `SELECT property_address FROM leads WHERE id = ?`, [BENJAMIN])
  /* the signed agreement, kept with its bytes in Contract & VOs */
  if (signed && !(await items(contract))) {
    const id = sid(BENJAMIN, 'r209:file:agreement'), at = Number(signed.signed_at)
    const data = pdfData('Interior Design Service Agreement', ['Demo Studio Pte Ltd and Benjamin Han', String(lead?.property_address ?? ''), `Contract sum: S$${(Number(proj?.agreed_value_minor ?? quote?.amount_minor ?? 0) / 100).toLocaleString('en-SG', { minimumFractionDigits: 2 })} including GST`,
      'Payment: 10% on signing, 30% on commencement, 30% mid-project, 30% on handover.', 'Signed by both parties through OpenMaison.'])
    await client.batch([
      { sql: `INSERT OR IGNORE INTO lead_files (id, lead_id, kind, name, thumb, created_at, parent_id, owner_id, size_bytes, mime, updated_at) VALUES (?, ?, 'pdf', 'Interior Design Service Agreement — signed.pdf', NULL, ?, ?, 'dane', ?, 'application/pdf', ?)`, args: [id, BENJAMIN, at, contract, dataBytes(data), at] },
      { sql: `INSERT OR IGNORE INTO lead_file_images (file_id, data) VALUES (?, ?)`, args: [id, data] },
    ], 'write')
    out.push('the signed agreement in Contract & VOs')
  }
  /* the before photo, from Floor plans to Site photos; the floor plan the client was shown, and the proposed layout, to Shared with client */
  if (!(await items(photos))) {
    await client.execute({ sql: `UPDATE lead_files SET parent_id = ? WHERE lead_id = ? AND name = 'Kitchen before the wall comes down.jpg' AND kind = 'image'`, args: [photos, BENJAMIN] })
    out.push('the before photo in Site photos')
  }
  if (!(await items(shared))) {
    const shown = Number((await one(client, `SELECT shown_to_client_at AS t FROM lead_files WHERE lead_id = ? AND name LIKE 'Floor plan — %' AND kind = 'pdf'`, [BENJAMIN]))?.t ?? 0)
    await client.execute({ sql: `UPDATE lead_files SET parent_id = ? WHERE lead_id = ? AND kind <> 'folder' AND (name LIKE 'Floor plan — %' OR name LIKE 'Proposed layout — %')`, args: [shared, BENJAMIN] })
    if (shown) await client.execute({ sql: `UPDATE lead_files SET shown_to_client_at = ? WHERE lead_id = ? AND name LIKE 'Proposed layout — %' AND shown_to_client_at IS NULL`, args: [shown, BENJAMIN] })
    out.push('the floor plan and the proposed layout in Shared with client')
  }
  /* two renders (the visualizer's own samples), each a file in Renders */
  if (!(await items(renders))) {
    const at = Number((await one(client, `SELECT created_at AS t FROM lead_files WHERE lead_id = ? AND name LIKE 'Proposed layout — %'`, [BENJAMIN]))?.t ?? 0) + 2 * D
    if (at) {
      const RENDERS = [['Living room — warm modern.jpg', '/visualizer/demo/living-room-edit.jpg'], ['Kitchen — light oak and white.jpg', '/visualizer/samples/kitchen/scandinavian.jpg']] as const
      await client.batch(RENDERS.map(([name, thumb], i) => ({
        sql: `INSERT OR IGNORE INTO lead_files (id, lead_id, kind, name, thumb, created_at, parent_id, owner_id, size_bytes, mime, updated_at) VALUES (?, ?, 'image', ?, ?, ?, ?, 'dane', ?, 'image/jpeg', ?)`,
        args: [sid(BENJAMIN, `r209:render:${i}`), BENJAMIN, name, thumb, at + i * 600, renders, statSync(join(PUBLIC, thumb)).size, at + i * 600] })), 'write')
      out.push('two renders in Renders')
    }
  }
  return out
}

/* ── b4 · his site updates ── */
const WARDROBE: [string, string][] = [
  ['Wardrobe carcass is up in the master bedroom', 'Wardrobe doors are on in the master bedroom'],
  ['The wardrobe carcass is up along the window wall. Doors and the laminate go on next week.', 'The wardrobe doors are on along the window wall. The handles go on next week.'],
  ['wardrobe carcass is up', 'wardrobe doors are on'],
]

async function heroUpdates({ client, S0 }: R209Ctx): Promise<string[]> {
  const out: string[] = []
  const [pr] = await rowsOf(client, `SELECT id FROM projects WHERE lead_id = ?`, [BENJAMIN])
  if (!pr) return out
  const pid = String(pr.id)
  let n = 0
  for (const [from, to] of WARDROBE) n += await replaceEverywhere(client, from, to)
  if (n) out.push('the wardrobe update says what its photo shows')
  /* the bathroom update shows tiles (a floor), not the kitchen again; the cabinets update keeps its one kitchen photo */
  const tiles = '/marketplace/products/marble-porcelain.jpg'
  const t = await client.execute({ sql: `UPDATE lead_files SET thumb = ?, name = 'bathroom-floor-after-the-test.jpg', size_bytes = ? WHERE lead_id = ? AND name = 'bathroom-water-test.jpg'`, args: [tiles, statSync(join(PUBLIC, tiles)).size, BENJAMIN] })
  const m = await client.execute({ sql: `DELETE FROM project_update_files WHERE file_id = (SELECT id FROM lead_files WHERE lead_id = ? AND name = 'kitchen-moodboard.jpg') AND update_id IN (SELECT id FROM project_updates WHERE project_id = ?)`, args: [BENJAMIN, pid] })
  if (t.rowsAffected || m.rowsAffected) out.push('each site photo shows what its caption says')
  /* "Water test report.pdf" — a report with the photo on it, a real size */
  const [rep] = await rowsOf(client, `SELECT f.id, f.size_bytes FROM lead_files f WHERE f.lead_id = ? AND f.name = 'Water test report.pdf'`, [BENJAMIN])
  if (rep && Number(rep.size_bytes) < 5000) {
    const buf = jpeg(tiles.slice(1)), { w, h } = jpegSize(buf)
    const data = pdfData('Water test report', ['HDB 5-room, SkyOasis @ Dawson - master bath and common bath', 'Membrane: 3 coats with 150 mm upturn, cured 7 days', 'Ponding test: 48 hours at 25 mm water depth',
      'Result: no drop in level and no seepage below. Passed in both bathrooms.', 'Tested by the site supervisor and witnessed by the client.'], { jpeg: buf, w, h })
    await client.batch([
      { sql: `UPDATE lead_file_images SET data = ? WHERE file_id = ?`, args: [data, String(rep.id)] },
      { sql: `UPDATE lead_files SET size_bytes = ? WHERE id = ?`, args: [dataBytes(data), String(rep.id)] },
    ], 'write')
    out.push('Water test report.pdf has a real size')
  }
  /* no update is stamped before working hours */
  for (const u of await rowsOf(client, `SELECT id, created_at, updated_at, submitted_at FROM project_updates WHERE project_id = ? AND deleted_at IS NULL`, [pid])) {
    const old = Number(u.created_at)
    if (sgtHour(old) >= 8) continue
    const day = Math.floor((old + 8 * H) / D) * D - 8 * H
    const next = day + 11 * H + 20 * 60 + 22
    for (const [table, col] of [['project_updates', 'created_at'], ['project_updates', 'updated_at'], ['project_updates', 'submitted_at'], ['lead_events', 'at'], ['lead_files', 'created_at'], ['lead_files', 'updated_at'], ['notifications', 'created_at'], ['project_update_files', 'created_at']] as const) {
      await client.execute({ sql: `UPDATE "${table}" SET "${col}" = ? WHERE "${col}" = ?`, args: [next, old] })
    }
    out.push('no update is stamped before dawn')
  }
  void S0
  return out
}

export async function repairHero(ctx: R209Ctx): Promise<void> {
  const say: string[] = []
  const notes = await stageNotes(ctx)
  if (notes) say.push(`${notes} stage logs carry a member’s notes`)
  say.push(...(await heroRecord(ctx)), ...(await heroFiles(ctx)), ...(await heroUpdates(ctx)))
  ctx.note(say.length ? `b · Benjamin Han — ${say.join(' · ')}` : 'b · the hero reads end to end')
  void fmt
}

export function heroChecks(): [string, string][] {
  return [
    ['the sales demo (R209 b): no stage log carries the mock’s "Q-101" attachment, an empty note on a live open or won lead, or another lead’s contract name', `SELECT s.lead_id FROM stage_logs s JOIN leads l ON l.id = s.lead_id WHERE l.deleted_at IS NULL AND (instr(s.payload, 'Q-101') > 0 OR instr(s.payload, 'OliviaM') > 0 OR (l.stage <> 'Lost' AND instr(s.payload, '"notes":""') > 0))`],
    ['the sales demo (R209 b): Benjamin Han’s Files folders hold something, his Notes and Questionnaire are written, his District and Area size are set', `SELECT 'ben' FROM leads l WHERE l.id = '${BENJAMIN}' AND (l.area IS NULL OR l.area = '' OR l.area_sqft IS NULL OR NOT EXISTS (SELECT 1 FROM lead_notes n WHERE n.lead_id = l.id) OR NOT EXISTS (SELECT 1 FROM questions q WHERE q.lead_id = l.id AND q.answer IS NOT NULL)) UNION ALL SELECT f.name FROM lead_files f WHERE f.lead_id = '${BENJAMIN}' AND f.kind = 'folder' AND f.name IN ('Contract & VOs', 'Site photos', 'Shared with client', 'Renders') AND f.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM lead_files c WHERE c.parent_id = f.id AND c.deleted_at IS NULL)`],
    ['the sales demo (R209 b): no site update of Benjamin’s is stamped before 8 AM, and no file of his is a tiny report', `SELECT u.title FROM project_updates u JOIN projects p ON p.id = u.project_id WHERE p.lead_id = '${BENJAMIN}' AND ((u.created_at + 8 * 3600) % 86400) < 8 * 3600 UNION ALL SELECT name FROM lead_files WHERE lead_id = '${BENJAMIN}' AND name = 'Water test report.pdf' AND size_bytes < 5000`],
  ]
}
