/*
 * ── R210 c · The data rows the code lanes left for wave 2, and the brand words stored in the demo (round 17) ──
 *   c1 · Review imported leads: a handful, not a pile — five new leads waiting and three that collide with a lead the studio already has (the
 *        queue shows the row each one collided with); the file's own counts say so. Skipped rows are left (the imports history shows them).
 *   c2 · A meeting's stored summary says the client's name where the new brief writes it ("Kevin wants…", not "They want…" for one named client).
 *   c3 · A commission reference no longer carries a date that disagrees with its record ("COMM-0930-SARAH" paid in November).
 *   c4 · X-Ray's recent comparisons name the invented brands the code now names (R210 e: the engine's notes were renamed, the stored readings not).
 */
import { one, replaceEverywhere, rowsOf, type R209Ctx } from './r209-kit'

const KEEP = ['Daniel James', 'Hannah Lee', 'Wei Ling Chua', 'Arif Rahman', 'Charlotte Ng']
/** Collisions with leads the studio already has: the lead, the name as the file spells it, and what matched. */
const COLLISIONS: { lead: string; as: string; on: 'phone' | 'email'; source: string }[] = [
  { lead: 'Vivien Lee', as: 'Viv Lee', on: 'phone', source: 'Instagram' },
  { lead: 'Harpreet Kaur', as: 'Harpreet K.', on: 'email', source: 'Website' },
]

export async function repairLists({ client, note }: R209Ctx): Promise<void> {
  const say: string[] = []
  /* c1 */
  const imp = await one(client, `SELECT id FROM imports WHERE file_name = 'import-leads.csv'`)
  if (imp) {
    const id = String(imp.id)
    const gone = (await client.execute({ sql: `DELETE FROM import_rows WHERE import_id = ? AND status = 'pending' AND json_extract(data, '$."Lead Name"') NOT IN (${KEEP.map(() => '?').join(', ')})`, args: [id, ...KEEP] })).rowsAffected
    await client.execute({ sql: `UPDATE import_rows SET data = json_set(data, '$.Notes', '') WHERE import_id = ? AND json_extract(data, '$.Notes') = 'Duplicate check row'`, args: [id] })
    let added = 0
    for (const c of COLLISIONS) {
      const lead = await one(client, `SELECT id, phone, email, property_type FROM leads WHERE name = ? AND deleted_at IS NULL`, [c.lead])
      if (!lead) continue
      const rid = `r210-dup-${String(lead.id).slice(0, 8)}`
      const data = { 'Lead Name': c.as, 'Lead Phone Number': String(lead.phone ?? ''), ...(c.on === 'email' ? { 'Lead Email': String(lead.email ?? '') } : {}), 'Lead Source': c.source, 'Property Type': String(lead.property_type ?? ''), 'Property Address': '', 'Estimated Budget (S$)': '', 'Lead Stage': 'New', Notes: '' }
      added += (await client.execute({ sql: `INSERT OR IGNORE INTO import_rows (id, import_id, data, status, duplicate_of_lead_id, matched_on) VALUES (?, ?, ?, 'duplicate', ?, ?)`, args: [rid, id, JSON.stringify(data), String(lead.id), c.on] })).rowsAffected
    }
    const n = Number((await one(client, `SELECT count(*) AS n FROM import_rows WHERE import_id = ?`, [id]))?.n ?? 0)
    const skipped = Number((await one(client, `SELECT count(*) AS n FROM import_rows WHERE import_id = ? AND status = 'skipped'`, [id]))?.n ?? 0)
    await client.execute({ sql: `UPDATE imports SET total_rows = ?, imported_rows = ?, skipped_rows = ? WHERE id = ?`, args: [n, n - skipped, skipped, id] })
    if (gone || added) say.push(`the import queue is ${KEEP.length} waiting and ${COLLISIONS.length + 1} that collide`)
  }
  /* c2 */
  const briefs = await rowsOf(client, `SELECT m.id, l.name, m.brief_json FROM meetings m JOIN leads l ON l.id = m.lead_id WHERE m.brief_json LIKE '%They %'`)
  let said = 0
  for (const m of briefs) {
    const first = String(m.name).split(' ')[0]!
    let b: { summary?: string }
    try { b = JSON.parse(String(m.brief_json)) } catch { continue }
    if (typeof b.summary !== 'string') continue
    const s = b.summary
      .replace(/(^|[.!?] )They want /g, `$1${first} wants `)
      .replace(/(^|[.!?] )They were /g, `$1${first} was `)
      .replace(/(^|[.!?] )They’ll decide /g, `$1${first} will decide `)
      .replace(/(^|[.!?] )They (raised|talked) /g, `$1${first} $2 `)
      .replace(/ and are comparing studios/g, ' and is comparing studios')
    if (s === b.summary) continue
    b.summary = s
    await client.execute({ sql: `UPDATE meetings SET brief_json = ? WHERE id = ?`, args: [JSON.stringify(b), String(m.id)] })
    said++
  }
  if (said) say.push(`${said} stored meeting summaries name their client`)
  /* c3 */
  const refs = [['PN-0831-MICHELLE', 'PN-MICHELLE-003'], ['COMM-0930-SARAH', 'COMM-SARAH-005']] as const
  let moved = 0
  for (const [from, to] of refs) moved += await replaceEverywhere(client, from, to, ['commission_payouts', 'lead_events', 'notifications', 'notification_outbox'])
  if (moved) say.push('commission references carry no date')
  /* c4 */
  const brands: [string, string][] = [['Blum Aventos', 'Hingewell Lift'], ['Blum', 'Hingewell'], ['Nippon Vinilex 5000', 'Brightcoat Vinyl Matt 5000'], ['Nippon Paint', 'Brightcoat Paint'], ['Nippon', 'Brightcoat Paint'],
    ['KDK', 'Windhaven'], ['Hafele', 'Marlowe Hardware'], ['Hafary', 'Tanglin Tile House'], ['Dulux', 'Evercoat'],
    ['forums.hardwarezone.com.sg', 'renovation-talk.example'], ['renotalk.com', 'owners-forum.example'], ['uchify.com', 'home-guide.example']]
  let brandRows = 0
  for (const [from, to] of brands) brandRows += await replaceEverywhere(client, from, to, ['quote_comparisons'])
  brandRows += await replaceEverywhere(client, 'floorxpert', 'underfootflooring', ['vendors'])   // the vendor's address matches the name R209 d gave it
  if (brandRows) say.push('X-Ray’s stored readings and a vendor’s address name the invented brands')
  note(say.length ? `c · ${say.join(' · ')}` : 'c · the lists, the commission references and X-Ray’s stored readings are already as they should be')
}

export function listsChecks(): [string, string][] {
  return [
    ['the sales demo (R210 c): the import queue is a handful, and its counts agree with its rows', `SELECT i.file_name FROM imports i WHERE i.file_name = 'import-leads.csv' AND (i.total_rows <> (SELECT count(*) FROM import_rows r WHERE r.import_id = i.id) OR (SELECT count(*) FROM import_rows r WHERE r.import_id = i.id AND r.status = 'pending') > 6)`],
    ['the sales demo (R210 c): a queue row that collides names the lead it collided with', `SELECT id FROM import_rows WHERE status = 'duplicate' AND (duplicate_of_lead_id IS NULL OR matched_on IS NULL)`],
    ['the sales demo (R210 c): no stored meeting summary says "They" for one named client', `SELECT m.id FROM meetings m WHERE m.brief_json GLOB '*[.!?] They *'`],
    ['the sales demo (R210 c): no commission reference carries a date', `SELECT reference FROM commission_payouts WHERE reference GLOB '*[0-9][0-9][0-9][0-9]*'`],
    ['the sales demo (R210 c): no vendor’s address names a real firm', `SELECT name FROM vendors WHERE email LIKE '%floorxpert%'`],
    ['the sales demo (R210 c): X-Ray’s stored readings name no real brand', `SELECT id FROM quote_comparisons WHERE result_json LIKE '%Nippon%' OR result_json LIKE '%Dulux%' OR result_json LIKE '%Blum%' OR result_json LIKE '%Hafele%' OR result_json LIKE '%Hafary%' OR result_json LIKE '%KDK%' OR result_json LIKE '%hardwarezone%' OR result_json LIKE '%renotalk%'`],
  ]
}
