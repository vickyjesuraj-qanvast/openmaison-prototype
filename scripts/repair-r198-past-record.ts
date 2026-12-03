/*
 * ── R198 · A past record the AI brief can read (the pending calls build 2026-11-03 — card c21, REG-4899; his "As recommended") ─────────────
 * The AI brief on a lead quotes a figure only when the studio's won and lost leads support it (lib/leads/brief-figures.ts: at least 10 decided
 * leads, at least 3 on each side, more than 1.0×). The demo had 10 decided leads, none contacted on its first day, so every brief gave its advice
 * with no figure. This writes a believable past — 19 leads the studio decided between March and July, every one dated more than 90 days before
 * the run day so the Dashboard's 90-day tiles and every 30 / 90-day report read as before — each with its whole trail (REG-343)
 * (the sales demo 2026-11-30, R209 a — the one change: the two Won, Lionel Tay and Priscilla Ho, now come in and are won inside the 90 days, so the
 * Dashboard's "Won in the last 90 days" reads a win rate and not 2 of 30):
 *   · the lead, seen, its member put on it (`assigned_at` · `assigned_by`), its New → Contacted log with the contact's own "when" (three of them
 *     for the leads the studio gave up on as Unresponsive), a Met log with its meeting for the eight that met, a Quote Sent log naming the
 *     uploaded quote and its amount for the seven that got there, and the Won or Lost move with its reason (and the firm it went to) — each
 *     move by its member (`moved_by`); Activity reads every line of it from these records;
 *   · the two Won (Lionel Tay and Priscilla Ho, both a Landed — Terrace over S$100K): the Won step's uploaded signed quote and paper agreement —
 *     a Signed contract on the lead (REG-632) keeping its copy (REG-631) and the "Signed quote — …" file —, their project made at the Won move
 *     (P-2026-006 · -007, the next numbers; its starter folders), 30 / 70 billed — the Deposit sent at signing, the Completion at handover, each
 *     paid by the client two days later and recorded with its receipt in Files › Payments —, the designer's 3% commission paid out after, and the
 *     handover completed once the last payment was in (REG-1020). Their works ran between April and July; nothing is still to collect.
 * What the record then says, by the rule itself (no new words): leads contacted the day they came in reach Met 2.3× more often; a Landed —
 * Terrace over S$100K sits in the studio's sweet spot and books a meet 3.1× more often; leads met within 7 days of first contact are won 2.0×
 * more often; quotes sent within 5 days of the meeting win 1.7× more often; half of the won or lost quotes had their answer within 10 days.
 * Times are the run day's (local), so a restore moves them with the demo day (lib/db/demo-day.ts). Idempotent: every id from `sid`, every
 * insert OR IGNORE, a lead written once by its fixed id; the numbers are given only when its project is first written.
 */
import type { Client } from '@libsql/client'
import { emptyWizardData, type WizardData } from '../lib/leads/stage-data'
import { displayDate, formatInputDateTime } from '../lib/format'
import { snapshotColumns, type ContractLead } from '../lib/contracts/snapshot'
import type { Contract } from '../lib/db/schema'
import { DEFAULT_BRAND_SETTING, parseBrandSetting } from '../lib/templates/brand'
import { STARTER_FOLDERS, CLIENT_STARTER_FOLDER } from '../lib/leads/file-model'

type Ctx = { client: Client; sid: (seed: string, kind: string) => string; note: (s: string) => void }

const H = 3600, D = 86_400
const rows = <T>(r: { rows: unknown[] }): T[] => r.rows as T[]
const money = (minor: number) => `S$${new Intl.NumberFormat('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100)}`
const when = (sec: number) => formatInputDateTime(new Date(sec * 1000))
/** A one-page PDF — a title and its lines (R82's writer): the bytes an uploaded paper keeps (every upload keeps its bytes, gaps build E). */
function onePagePdf(title: string, lines: string[]): string {
  const esc = (t: string) => t.replace(/[\\()]/g, (c) => `\\${c}`).replace(/[^\x20-\x7e]/g, (c) => (c === '’' ? "'" : c === '—' || c === '–' || c === '·' ? '-' : ' '))
  let content = `BT /F1 18 Tf 56 780 Td (${esc(title)}) Tj ET\n`
  lines.forEach((l, i) => { content += `BT /F1 11 Tf 56 ${748 - i * 16} Td (${esc(l)}) Tj ET\n` })
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}endstream`]
  let out = '%PDF-1.4\n'
  const offs: number[] = []
  objs.forEach((o, i) => { offs.push(Buffer.byteLength(out, 'latin1')); out += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const xref = Buffer.byteLength(out, 'latin1')
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return `data:application/pdf;base64,${Buffer.from(out, 'latin1').toString('base64')}`
}

/** One past lead. Days are whole days AFTER the step before; `contact: 0` = the day it came in, three hours later. */
type Past = {
  key: string; name: string; phone: string; email: string | null; source: string; type: string; address: string; district: string
  budget: number; style: string; keys: string; condition: string; member: string; by: 'dane' | 'james'
  /** days before the run day it came in, and the hour */
  ago: number; hour: number
  contact: { after: number; channel: string; outcome: string; times?: number }
  met?: { after: number; where: string }
  quote?: { after: number; amount: number }
  decide: { after: number } & ({ won: { amount: number; start: number; weeks: number } } | { lost: string; competitor?: string })
}

/* The 19, by design (the card's sketch: ~20 decided, the won ones with their projects). Same-day contact: Lionel, Desmond, Hannah, Wei Jie, Ravi. */
const PAST: Past[] = [
  { key: 'lionel-tay', name: 'Lionel Tay', phone: '96184027', email: 'lionel.tay@example.com', source: 'Referral', type: 'Landed — Terrace', address: '27 Jalan Kechubong, Serangoon Gardens', district: 'North East', budget: 15_000_000, style: 'Contemporary', keys: 'Collected', condition: 'Resale', member: 'sarah', by: 'dane',
    ago: 86, hour: 10, contact: { after: 0, channel: 'Call', outcome: 'Meeting scheduled' }, met: { after: 3, where: 'In person' }, quote: { after: 2, amount: 14_800_000 },
    decide: { after: 8, won: { amount: 14_800_000, start: 5, weeks: 8 } } },
  { key: 'priscilla-ho', name: 'Priscilla Ho', phone: '91736502', email: 'priscilla.ho@example.com', source: 'Website', type: 'Landed — Terrace', address: '14 Siglap Hill, Siglap', district: 'East', budget: 12_000_000, style: 'Japandi', keys: 'Collected', condition: 'Resale', member: 'germaine', by: 'james',
    ago: 80, hour: 11, contact: { after: 0, channel: 'WhatsApp', outcome: 'Connected' }, met: { after: 4, where: 'In person' }, quote: { after: 3, amount: 11_800_000 },
    decide: { after: 7, won: { amount: 11_800_000, start: 5, weeks: 6 } } },
  { key: 'desmond-quek', name: 'Desmond Quek', phone: '98425163', email: 'desmond.quek@example.com', source: 'Referral', type: 'Landed — Terrace', address: '6 Jalan Tari Lilin, Bedok', district: 'East', budget: 13_000_000, style: 'Modern', keys: 'in 3 months', condition: 'Resale', member: 'michelle', by: 'dane',
    ago: 200, hour: 9, contact: { after: 0, channel: 'Call', outcome: 'Meeting scheduled' }, met: { after: 3, where: 'In person' }, quote: { after: 4, amount: 12_600_000 },
    decide: { after: 21, lost: 'Went with another firm', competitor: 'Kopi Lane Interiors' } },
  { key: 'hannah-goh', name: 'Hannah Goh', phone: '83617094', email: null, source: 'Instagram', type: 'Condo 3-bedder', address: 'Parc Esta, Eunos', district: 'East', budget: 9_500_000, style: 'Scandinavian', keys: 'in 3 months', condition: 'New', member: 'alex', by: 'james',
    ago: 190, hour: 12, contact: { after: 0, channel: 'WhatsApp', outcome: 'Meeting scheduled' }, met: { after: 2, where: 'In person' }, quote: { after: 3, amount: 10_400_000 },
    decide: { after: 14, lost: 'Budget mismatch' } },
  { key: 'wei-jie-tan', name: 'Wei Jie Tan', phone: '92047381', email: 'weijie.tan@example.com', source: 'Facebook', type: 'HDB 5-Room', address: 'Blk 512B Punggol Way', district: 'North East', budget: 7_800_000, style: 'Minimalist', keys: 'Collected', condition: 'New', member: 'sarah', by: 'james',
    ago: 175, hour: 10, contact: { after: 0, channel: 'WhatsApp', outcome: 'Meeting scheduled' }, met: { after: 5, where: 'In person' }, quote: { after: 4, amount: 8_100_000 },
    decide: { after: 10, lost: 'Went with another firm', competitor: 'Tembusu Loft Design' } },
  { key: 'siti-rahmah', name: 'Siti Rahmah', phone: '97302648', email: null, source: 'Google Ads', type: 'HDB 4-Room', address: 'Blk 683 Woodlands Drive 75', district: 'North', budget: 6_200_000, style: 'Modern', keys: 'Collected', condition: 'Resale', member: 'germaine', by: 'dane',
    ago: 160, hour: 15, contact: { after: 1, channel: 'WhatsApp', outcome: 'No response', times: 3 }, met: { after: 12, where: 'In person' }, quote: { after: 8, amount: 6_500_000 },
    decide: { after: 25, lost: 'Unresponsive' } },
  { key: 'gabriel-ng', name: 'Gabriel Ng', phone: '81946273', email: 'gabriel.ng@example.com', source: 'Website', type: 'Condo 2-bedder', address: 'The Florence Residences, Hougang', district: 'North East', budget: 7_000_000, style: 'Contemporary', keys: 'in 6 months', condition: 'New', member: 'michelle', by: 'james',
    ago: 150, hour: 9, contact: { after: 2, channel: 'Email', outcome: 'Connected' }, met: { after: 9, where: 'In person' }, quote: { after: 7, amount: 7_300_000 },
    decide: { after: 18, lost: 'Cancelled by client' } },
  { key: 'felicia-chua', name: 'Felicia Chua', phone: '93518206', email: null, source: 'Meta Ads', type: 'Executive Condo', address: 'Piermont Grand, Sumang Walk', district: 'North East', budget: 8_500_000, style: 'Japandi', keys: 'in 3 months', condition: 'New', member: 'alex', by: 'dane',
    ago: 140, hour: 14, contact: { after: 3, channel: 'WhatsApp', outcome: 'Connected' }, met: { after: 8, where: 'In person' },
    decide: { after: 12, lost: 'Not a fit' } },
  { key: 'ravi-kumar', name: 'Ravi Kumar', phone: '90627415', email: null, source: 'Walk-in', type: 'HDB 3-Room', address: 'Blk 21 Toa Payoh Lorong 7', district: 'Central', budget: 4_500_000, style: 'Modern', keys: 'Collected', condition: 'Resale', member: 'sarah', by: 'dane',
    ago: 225, hour: 11, contact: { after: 0, channel: 'Call', outcome: 'Connected' }, decide: { after: 9, lost: 'Budget mismatch' } },
  { key: 'joanne-seah', name: 'Joanne Seah', phone: '88134920', email: 'joanne.seah@example.com', source: 'Instagram', type: 'Condo 2-bedder', address: 'Treasure at Tampines', district: 'East', budget: 5_500_000, style: 'Scandinavian', keys: 'in 6 months', condition: 'New', member: 'michelle', by: 'james',
    ago: 210, hour: 16, contact: { after: 1, channel: 'WhatsApp', outcome: 'No response', times: 3 }, decide: { after: 12, lost: 'Unresponsive' } },
  { key: 'zhang-wei', name: 'Zhang Wei', phone: '94861037', email: null, source: 'Facebook', type: 'HDB 4-Room', address: 'Blk 438A Fernvale Road', district: 'North East', budget: 6_800_000, style: 'Contemporary', keys: 'Collected', condition: 'New', member: 'germaine', by: 'dane',
    ago: 198, hour: 10, contact: { after: 2, channel: 'WhatsApp', outcome: 'Connected' }, decide: { after: 8, lost: 'Went with another firm', competitor: 'Tembusu Loft Design' } },
  { key: 'nadia-ismail', name: 'Nadia Ismail', phone: '82705614', email: 'nadia.ismail@example.com', source: 'Organic', type: 'BTO 4-Room', address: 'Blk 269B Tengah Garden Avenue', district: 'West', budget: 5_200_000, style: 'Minimalist', keys: 'in 3 months', condition: 'New', member: 'alex', by: 'james',
    ago: 185, hour: 13, contact: { after: 1, channel: 'Call', outcome: 'Connected' }, decide: { after: 10, lost: 'Property too far' } },
  { key: 'bryan-lau', name: 'Bryan Lau', phone: '97518360', email: null, source: 'Google Ads', type: 'Condo 3-bedder', address: 'Normanton Park, Kent Ridge', district: 'West', budget: 11_000_000, style: 'Classic', keys: 'Collected', condition: 'Resale', member: 'sarah', by: 'dane',
    ago: 170, hour: 9, contact: { after: 2, channel: 'Email', outcome: 'Connected' }, decide: { after: 7, lost: 'Budget mismatch' } },
  { key: 'stephanie-yeo', name: 'Stephanie Yeo', phone: '91240987', email: 'stephanie.yeo@example.com', source: 'Referral', type: 'HDB 5-Room', address: 'Blk 174C Bukit Batok West Avenue 8', district: 'West', budget: 7_200_000, style: 'Japandi', keys: 'Collected', condition: 'Resale', member: 'germaine', by: 'james',
    ago: 162, hour: 11, contact: { after: 1, channel: 'Call', outcome: 'Callback requested' }, decide: { after: 14, lost: 'Cancelled by client' } },
  { key: 'ethan-sim', name: 'Ethan Sim', phone: '86392051', email: null, source: 'Website', type: 'Executive Condo', address: 'Parc Canberra, Sembawang', district: 'North', budget: 9_000_000, style: 'Modern', keys: 'in 9 months', condition: 'New', member: 'michelle', by: 'dane',
    ago: 155, hour: 17, contact: { after: 3, channel: 'WhatsApp', outcome: 'No response', times: 3 }, decide: { after: 9, lost: 'Unresponsive' } },
  { key: 'melissa-wong', name: 'Melissa Wong', phone: '93074628', email: 'melissa.wong@example.com', source: 'Meta Ads', type: 'HDB 4-Room', address: 'Blk 115 Commonwealth Crescent', district: 'Central', budget: 6_000_000, style: 'Contemporary', keys: 'Collected', condition: 'Resale', member: 'alex', by: 'james',
    ago: 145, hour: 10, contact: { after: 1, channel: 'WhatsApp', outcome: 'Not interested' }, decide: { after: 11, lost: 'Not a fit' } },
  { key: 'hafiz-osman', name: 'Hafiz Osman', phone: '98651302', email: null, source: 'Instagram', type: 'BTO 5-Room', address: 'Blk 327C Sumang Walk', district: 'North East', budget: 5_800_000, style: 'Industrial', keys: 'in 3 months', condition: 'New', member: 'sarah', by: 'dane',
    ago: 135, hour: 12, contact: { after: 2, channel: 'WhatsApp', outcome: 'Connected' }, decide: { after: 8, lost: 'Went with another firm', competitor: 'Kopi Lane Interiors' } },
  { key: 'clara-foo', name: 'Clara Foo', phone: '84290716', email: 'clara.foo@example.com', source: 'Email', type: 'Condo 2-bedder', address: 'Riverfront Residences, Hougang', district: 'North East', budget: 4_800_000, style: 'Scandinavian', keys: 'Collected', condition: 'Resale', member: 'germaine', by: 'james',
    ago: 128, hour: 9, contact: { after: 1, channel: 'Email', outcome: 'Connected' }, decide: { after: 10, lost: 'Budget mismatch' } },
  { key: 'terence-low', name: 'Terence Low', phone: '92938145', email: null, source: 'Walk-in', type: 'Landed — Semi-D', address: '3 Jalan Lim Tai See, Bukit Timah', district: 'Central', budget: 9_000_000, style: 'Classic', keys: 'Later', condition: 'Resale', member: 'michelle', by: 'dane',
    ago: 118, hour: 15, contact: { after: 2, channel: 'Call', outcome: 'Connected' }, decide: { after: 9, lost: 'Property too far' } },
]

/** Each lead's own fixed id (the seed every record of it hangs off). */
export const pastLeadId = (sid: Ctx['sid'], key: string) => sid(`r198:${key}`, 'lead')
/** (2026-11-04, his mark y3 — the Cut 4 landing's ghost) An older studio was slower to assign: a past lead's member is put on it two hours after it
    came in (today's leads: half an hour, R3). It keeps Reports › Leads' "Time to assign" change against the span before there every day, so
    the page draws the chip its ghost draws; under three hours, so it still comes before a same-day first contact. R3 stamps the same. */
export const PAST_ASSIGN_AFTER = 2 * 3600
export const PAST_KEYS = PAST.map((p) => p.key)

/** (the sales demo 2026-11-30 — R209 a) The two won leads sat 215–230 days back, outside every 90-day tile; they are now won inside the 90 days
    (the studio's win rate reads 5 of about 20 instead of 2 of 30). A base taken before holds them at the old dates: their whole trail is removed
    here (every row of the lead and of its project) and written again below at the new ones — the project keeps the number it had. */
const REDATED = ['lionel-tay', 'priscilla-ho']
const KEEP_NUMBER = new Map<string, string>()
async function purgeRedated(client: Client, sid: Ctx['sid'], day0: number): Promise<number> {
  const exec = (sql: string, args: unknown[] = []) => client.execute({ sql, args: args as never })
  const tablesWith = async (column: string) => rows<{ t: string }>(await exec(`SELECT m.name AS t FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type = 'table' AND p.name = ?`, [column])).map((r) => r.t)
  let purged = 0
  for (const p of PAST.filter((x) => REDATED.includes(x.key))) {
    const lead = pastLeadId(sid, p.key), pid = sid(lead, 'r198:project')
    const [had] = rows<{ created_at: number }>(await exec(`SELECT created_at FROM leads WHERE id = ?`, [lead]))
    if (!had || Math.abs(had.created_at - (day0 - p.ago * D + p.hour * H)) < 20 * D) continue
    const [proj] = rows<{ number: string }>(await exec(`SELECT number FROM projects WHERE id = ?`, [pid]))
    if (proj) KEEP_NUMBER.set(pid, proj.number)
    await exec('PRAGMA foreign_keys = OFF')
    const files = rows<{ id: string }>(await exec(`SELECT id FROM lead_files WHERE lead_id = ?`, [lead])).map((r) => r.id)
    await exec(`DELETE FROM purchase_order_lines WHERE po_id IN (SELECT id FROM purchase_orders WHERE project_id = ?)`, [pid])
    if (files.length) for (const t of await tablesWith('file_id')) await exec(`DELETE FROM "${t}" WHERE file_id IN (${files.map(() => '?').join(', ')})`, files)
    for (const t of await tablesWith('project_id')) await exec(`DELETE FROM "${t}" WHERE project_id = ?`, [pid])
    for (const t of await tablesWith('lead_id')) await exec(`DELETE FROM "${t}" WHERE lead_id = ?`, [lead])
    await exec(`DELETE FROM leads WHERE id = ?`, [lead])
    purged++
  }
  return purged
}

export async function repairPastRecord({ client, sid, note }: Ctx): Promise<void> {
  const DAY0 = Math.floor(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime() / 1000)
  const exec = (sql: string, args: unknown[] = []) => client.execute({ sql, args: args as never })
  const ev = (id: string, leadId: string, projectId: string | null, kind: string, actor: string | null, at: number, detail: Record<string, unknown>) =>
    exec(`INSERT OR IGNORE INTO lead_events (id, lead_id, kind, actor_id, at, detail, project_id) VALUES (?,?,?,?,?,?,?)`, [id, leadId, kind, actor, at, JSON.stringify(detail), projectId])
  const [st] = rows<{ value: string }>(await client.execute(`SELECT value FROM settings WHERE key = 'studio'`))
  const studioRec = st ? (JSON.parse(st.value) as { gstRegistered?: boolean; gstPct?: number }) : {}
  const rate = studioRec.gstRegistered === false ? 0 : typeof studioRec.gstPct === 'number' ? studioRec.gstPct : 9
  const gstOf = (total: number) => (rate ? Math.round((total * rate) / (100 + rate)) : 0)   // GST inside a stage's amount (lib/projects/money.ts gstOf)
  let leadsMade = 0, projectsMade = 0
  /* (round 18 lane F, REG-7983) The counter the redating raised by two (below) put back: the demo never purged a project (no `project_purged`
     event), so every number it gave is one a project still holds — the counter is the highest of those. A purge would keep it above. Before the
     purge below, which lifts the redated projects out for a moment. Idempotent. */
  {
    const [givenRow] = rows<{ value: string }>(await client.execute(`SELECT value FROM settings WHERE key = 'project_numbers_given'`))
    const given = givenRow ? (JSON.parse(givenRow.value) as Record<string, number>) : {}
    const held = Math.max(0, ...rows<{ number: string }>(await client.execute(`SELECT number FROM projects WHERE number LIKE 'P-%'`)).map((r) => Number(/(\d+)$/.exec(r.number)?.[1] ?? 0)))
    const [purge] = rows<{ n: number }>(await client.execute(`SELECT COUNT(*) AS n FROM lead_events WHERE kind = 'project_purged'`))
    if (givenRow && (given.P ?? 0) > held && !purge?.n) {
      await exec(`UPDATE settings SET value = ?, updated_at = ? WHERE key = 'project_numbers_given'`, [JSON.stringify({ ...given, P: held }), Math.floor(Date.now() / 1000)])
      note(`R198: the project counter put back to ${held} (the redating had counted two numbers it never gave)`)
    }
  }
  const redated = await purgeRedated(client, sid, DAY0)

  for (const p of PAST) {
    const lead = pastLeadId(sid, p.key)
    const [had] = rows<{ id: string }>(await exec(`SELECT id FROM leads WHERE id = ?`, [lead]))   // every write below is OR IGNORE by a fixed id: a second run adds nothing
    /* ── the moments ── */
    const created = DAY0 - p.ago * D + p.hour * H
    const contactAt = p.contact.after === 0 ? created + 3 * H : DAY0 - (p.ago - p.contact.after) * D + (p.hour + 1) * H
    const tries = p.contact.times ?? 1
    const contactTimes = Array.from({ length: tries }, (_, i) => contactAt + i * 2 * D)   // an unanswered lead: tried three times, two days apart
    const contacted = contactTimes[contactTimes.length - 1]! + 20 * 60
    const metAt = p.met ? contactAt + p.met.after * D - 2 * H : null
    const metLogged = metAt ? metAt + 3 * H : null
    const quotedAt = p.quote && metAt ? metAt + p.quote.after * D + 5 * H : null
    const last = quotedAt ?? metLogged ?? contacted
    const decidedAt = last + p.decide.after * D + 2 * H
    const assignedAt = created + PAST_ASSIGN_AFTER
    /* ── the lead, seen, its member ── */
    await exec(`INSERT OR IGNORE INTO leads (id, name, phone, email, source, property_type, property_address, budget_minor, stage, style, key_collection, condition, area, created_at, updated_at, seen_at, direct, area_rooms) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,0)`,
      [lead, p.name, p.phone, p.email, p.source, p.type, p.address, p.budget, 'won' in p.decide ? 'Won' : 'Lost', p.style, p.keys, p.condition, p.district, created, decidedAt, created + 30 * 60])
    await exec(`INSERT OR IGNORE INTO lead_assignees (id, lead_id, member_id, assigned_at, assigned_by) VALUES (?,?,?,?,?)`, [sid(lead, 'r198:assignee'), lead, p.member, assignedAt, p.by])
    /* ── the stage trail: each log carries the window's whole step data so far, as the window saves it ── */
    const data: WizardData = emptyWizardData([p.member])
    data.logs = contactTimes.map((t, i) => ({ channel: p.contact.channel, when: when(t), outcome: i === contactTimes.length - 1 ? p.contact.outcome : 'No response', nextStepWhen: '', nextStepMode: '', files: [], notes: '' }))
    const log = (from: string, to: string, at: number, payload: unknown) =>
      exec(`INSERT OR IGNORE INTO stage_logs (id, lead_id, from_stage, to_stage, payload, created_at, moved_by) VALUES (?,?,?,?,?,?,?)`, [sid(lead, `r198:log:${to}`), lead, from, to, JSON.stringify(payload), at, p.member])
    await log('New', 'Contacted', contacted, data)
    let stage = 'Contacted'
    if (p.met && metAt && metLogged) {
      data.meetings = [{ where: p.met.where, when: when(metAt), files: [], notes: '' }]
      await log('Contacted', 'Met', metLogged, data)
      stage = 'Met'
    }
    if (p.quote && quotedAt) {
      data.quoteTab = 'upload'; data.quoteSelected = null
      data.quoteUploaded = `Quotation — ${p.name}.pdf`
      data.quoteAmount = new Intl.NumberFormat('en-SG').format(p.quote.amount / 100)
      await log('Met', 'Quote Sent', quotedAt, data)
      stage = 'Quote Sent'
    }
    if ('lost' in p.decide) {
      await log(stage, 'Lost', decidedAt, { reason: p.decide.lost, ...(p.decide.competitor ? { competitor: p.decide.competitor } : {}) })
      if (!had) leadsMade++
      continue
    }
    /* ── Won: the signed quote and the paper agreement uploaded, 30 / 70, its project ── */
    const won = p.decide.won
    const signedQuote = `Signed quotation — ${p.name}.pdf`, agreement = `Signed agreement — ${p.name}.pdf`
    const wonData: WizardData = { ...data, wonQuoteTab: 'upload', wonQuote: null, wonQuoteUploaded: signedQuote, wonQuoteAmount: new Intl.NumberFormat('en-SG').format(won.amount / 100),
      wonContractTab: 'upload', wonContract: null, wonContractUploaded: agreement,
      milestones: [{ name: 'Deposit', meta: 'Upon signing', pct: 30 }, { name: 'Completion', meta: 'Handover', pct: 70 }], projectType: 'Whole-home renovation' }
    await log(stage, 'Won', decidedAt, wonData)
    if (!had) leadsMade++
    /* the paper agreement, a Signed contract on the lead (lib/contracts/won.ts recordWonUpload), keeping the copy it was signed as (REG-631) */
    const contractId = sid(lead, 'r198:contract')
    const title = agreement.replace(/\.pdf$/i, '')
    await exec(`INSERT OR IGNORE INTO contracts (id, lead_id, title, status, created_at, sent_at, signed_at, signed_copy, updated_at, recipient_name, recipient_phone, contract_date, source, file_name, reminders, thank_you, created_by, requires_scroll, requires_accept, marked_by, sign_token, ask_deposit, to_read) VALUES (?,?,?,'Signed',?,?,?,?,?,?,?,?,'uploaded',?,0,0,?,0,0,?,?,0,0)`,
      [contractId, lead, title, decidedAt, decidedAt, decidedAt, agreement, decidedAt, p.name, p.phone, decidedAt, agreement, p.member, p.member, sid(contractId, 'r198:sign-token')])
    const [c] = rows<Record<string, string | number | null>>(await exec(`SELECT * FROM contracts WHERE id = ?`, [contractId]))
    if (c && !c.document_hash) {
      const [brandRow] = rows<{ value: string }>(await client.execute(`SELECT value FROM settings WHERE key = 'brand'`))
      const studio = brandRow ? parseBrandSetting(JSON.parse(brandRow.value)).details : DEFAULT_BRAND_SETTING.details
      const team = rows<{ id: string; name: string; signatureKind: string | null; signatureName: string | null; signatureData: string | null }>(await client.execute(`SELECT id, name, signature_kind AS signatureKind, signature_name AS signatureName, signature_data AS signatureData FROM members`))
      const [l] = rows<ContractLead>(await exec(`SELECT id, name, phone, email, property_type AS propertyType, property_address AS propertyAddress, lead_address AS leadAddress FROM leads WHERE id = ?`, [lead]))
      const at = new Date(decidedAt * 1000)
      const contract = { id: contractId, leadId: lead, title, status: 'Signed', createdAt: at, body: null, recipientName: p.name, recipientPhone: p.phone, contractDate: at, templateId: null, fromQuoteId: null, source: 'uploaded', fileName: agreement, issuingEntity: null, createdBy: p.member } as unknown as Contract
      const snap = snapshotColumns(contract, { lead: l ?? null, studio, quotes: [], team, sessionId: p.member, at })
      await exec(`UPDATE contracts SET signed_body = ?, signed_letterhead = ?, signed_studio_signature = ?, document_hash = ? WHERE id = ?`, [snap.signedBody, snap.signedLetterhead, snap.signedStudioSignature, snap.documentHash, contractId])
    }
    /* the project, made at the Won move (lib/projects/create.ts): the next number, its starter folders, the signed quote kept in Files */
    const pid = sid(lead, 'r198:project')
    const [pHad] = rows<{ number: string }>(await exec(`SELECT number FROM projects WHERE id = ?`, [pid]))
    const numbers = rows<{ number: string }>(await client.execute(`SELECT number FROM projects`)).map((r) => r.number)
    const [givenRow] = rows<{ value: string }>(await client.execute(`SELECT value FROM settings WHERE key = 'project_numbers_given'`))
    const given = givenRow ? (JSON.parse(givenRow.value) as Record<string, number>) : {}
    const seq = Math.max(given.P ?? 0, ...numbers.filter((n) => n.startsWith('P-')).map((n) => Number(/(\d+)$/.exec(n)?.[1] ?? 0))) + 1
    const number = pHad?.number ?? KEEP_NUMBER.get(pid) ?? `P-${new Date(decidedAt * 1000).getFullYear()}-${String(seq).padStart(3, '0')}`   // the next number, given once
    const name = `${p.type} — ${p.name}`
    const start = decidedAt + won.start * D, end = start + won.weeks * 7 * D
    const split = { template: '30-70', rows: [{ name: 'Deposit', pct: 30 }, { name: 'Completion', pct: 70 }] }
    const depositSent = decidedAt + 2 * H, completionSent = end + 10 * H
    const depositPaid = depositSent + 2 * D + 3 * H, completionPaid = completionSent + 2 * D + 3 * H
    const completedAt = completionPaid + D + 5 * H
    await exec(`INSERT OR IGNORE INTO projects (id, lead_id, number, name, stage, project_type, quote_id, contract_id, agreed_value_minor, payment_template, start_date, target_end_date, started_at, completed_at, created_by, created_at, updated_at, completed_by, complete_note) VALUES (?,?,?,?,'completed','Whole-home renovation',NULL,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [pid, lead, number, name, contractId, won.amount, JSON.stringify(split), start, end, start + 9 * H, completedAt, p.member, decidedAt, completedAt, p.member, 'Keys handed back; the defect list signed off on site.'])
    /* (fix-A, A-06) a number is given once — the setting remembers the highest. (round 18 lane F, REG-7983) Only a number given HERE: a redated
       project keeps the number it had (KEEP_NUMBER), so it gives none — counting its `seq` made the next real project skip two (P-2026-010). */
    if (!pHad && !KEEP_NUMBER.has(pid)) {
      const value = JSON.stringify({ ...given, P: Math.max(given.P ?? 0, seq) })
      if (givenRow) await exec(`UPDATE settings SET value = ?, updated_at = ? WHERE key = 'project_numbers_given'`, [value, Math.floor(Date.now() / 1000)])
      else await exec(`INSERT INTO settings (key, value, updated_at) VALUES ('project_numbers_given', ?, ?)`, [value, Math.floor(Date.now() / 1000)])
    }
    await ev(sid(pid, 'r198:ev:created'), lead, pid, 'project_created', p.member, decidedAt, { name, number, direct: false })
    for (const f of [...STARTER_FOLDERS.map((s) => s.name), CLIENT_STARTER_FOLDER.name]) {
      await exec(`INSERT OR IGNORE INTO lead_files (id, lead_id, kind, name, thumb, created_at, parent_id, owner_id, size_bytes, mime, updated_at, shown_to_client_at) VALUES (?,?,'folder',?,NULL,?,NULL,?,NULL,NULL,?,?)`,
        [sid(lead, `starter:${f}`), lead, f, decidedAt, p.member, decidedAt, f === CLIENT_STARTER_FOLDER.name ? decidedAt : null])
    }
    /* the Won step's uploaded signed quote, kept with its bytes (lib/projects/create.ts fileWonQuote — its name, the lead's root) */
    const sqFile = sid(lead, 'r198:signed-quote')
    const sqData = onePagePdf(`Quotation - ${p.name}`, [p.address, `Whole-home renovation - ${money(won.amount)}`, `Payment: 30% deposit on signing, 70% on handover`, `Accepted and signed by ${p.name} on ${displayDate(new Date(decidedAt * 1000))}`])
    await exec(`INSERT OR IGNORE INTO lead_files (id, lead_id, kind, name, thumb, created_at, parent_id, owner_id, size_bytes, mime, updated_at) VALUES (?,?,'pdf',?,NULL,?,NULL,?,?,'application/pdf',?)`,
      [sqFile, lead, `Signed quote — ${signedQuote.replace(/\.pdf$/i, '')}.pdf`, decidedAt, p.member, Buffer.byteLength(sqData.slice(sqData.indexOf(',') + 1), 'base64'), decidedAt])
    await exec(`INSERT OR IGNORE INTO lead_file_images (file_id, data) VALUES (?, ?)`, [sqFile, sqData])
    /* ── the money: 30 / 70, each invoice sent, paid two days later, recorded with its receipt (R72 · R75's shape) ── */
    const deposit = Math.round(won.amount * 0.3), completion = won.amount - deposit
    const invNos = rows<{ number: string }>(await client.execute(`SELECT number FROM project_invoices WHERE number IS NOT NULL`)).map((r) => r.number)
    const nextNo = (prefix: string, list: string[]) => { const n = list.filter((x) => x.startsWith(prefix)).reduce((m, x) => Math.max(m, Number(x.slice(prefix.length)) || 0), 0) + 1; const no = `${prefix}${String(n).padStart(3, '0')}`; list.push(no); return no }
    const rctNos = rows<{ n: string }>(await client.execute(`SELECT receipt_number AS n FROM project_payments WHERE receipt_number IS NOT NULL`)).map((r) => r.n)
    const payFolder = sid(lead, 'files:payments')   // R75's folder id: Files › Payments, made with the first invoice filed there
    await exec(`INSERT OR IGNORE INTO lead_files (id, lead_id, kind, name, thumb, created_at, parent_id, owner_id, size_bytes, mime, updated_at) VALUES (?,?,'folder','Payments',NULL,?,NULL,?,NULL,NULL,?)`, [payFolder, lead, depositSent, p.member, depositSent])
    const stages = [
      { i: 0, name: 'Deposit', pct: 30, amount: deposit, sent: depositSent, paid: depositPaid, method: 'bank_transfer', ref: `FAST ${p.phone.slice(0, 4)} ${p.phone.slice(4)}` },
      { i: 1, name: 'Completion', pct: 70, amount: completion, sent: completionSent, paid: completionPaid, method: 'paynow', ref: `PayNow ${p.phone.slice(-4)}` },
    ]
    let earned = 0
    for (const s of stages) {
      const inv = sid(`${pid}:split:${s.i}`, 'r198:invoice')
      const [invHad] = rows<{ number: string }>(await exec(`SELECT number FROM project_invoices WHERE id = ?`, [inv]))
      const no = invHad?.number ?? nextNo(`INV-${new Date(s.sent * 1000).getFullYear()}-`, invNos)
      const dayStart = (sec: number) => { const d = new Date(sec * 1000); return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 1000) }
      const due = dayStart(s.sent + 7 * D)
      const invFile = sid(inv, 'file:invoice')   // filed in Files › Payments as "{number} · {stage}.pdf" (R79's way — its paper is drawn from the record)
      await exec(`INSERT OR IGNORE INTO lead_files (id, lead_id, kind, name, thumb, created_at, parent_id, owner_id, size_bytes, mime, updated_at) VALUES (?,?,'pdf',?,NULL,?,?,?,NULL,'application/pdf',?)`, [invFile, lead, `${no} · ${s.name}.pdf`, s.sent, payFolder, p.member, s.sent])
      await exec(`INSERT OR IGNORE INTO project_invoices (id, project_id, stage_ref, stage_name, pct, position, number, status, amount_minor, gst_minor, issuing_entity, created_by, created_at, updated_at, sent_by, sent_at, due_at, kind, share_token, contract_minor, base_minor, variations_minor, file_id) VALUES (?,?,?,?,?,?,?,'sent',?,?,NULL,?,?,?,?,?,?,'stage',?,?,?,0,?)`,
        [inv, pid, `split:${s.i}`, s.name, s.pct, s.i, no, s.amount, gstOf(s.amount), p.member, decidedAt, s.sent, p.member, s.sent, due, sid(inv, 'r198:share'), won.amount, won.amount, invFile])
      await ev(sid(inv, 'r198:ev:sent'), lead, pid, 'project_invoice_sent', p.member, s.sent, { id: inv, stage: s.name, title: no, to: money(s.amount), due: displayDate(new Date(due * 1000)), name, number })
      const pay = sid(inv, 'r198:payment'), recorded = s.paid + H
      const [payHad] = rows<{ n: string | null }>(await exec(`SELECT receipt_number AS n FROM project_payments WHERE id = ?`, [pay]))
      const rct = payHad?.n ?? nextNo(`RCT-${new Date(recorded * 1000).getFullYear()}-`, rctNos)
      const file = sid(pay, 'r198:file:receipt')
      await exec(`INSERT OR IGNORE INTO lead_files (id, lead_id, kind, name, thumb, created_at, parent_id, owner_id, size_bytes, mime, updated_at) VALUES (?,?,'pdf',?,NULL,?,?,?,NULL,'application/pdf',?)`, [file, lead, `${rct} · ${s.name}.pdf`, recorded, payFolder, p.member, recorded])
      await exec(`INSERT OR IGNORE INTO project_payments (id, project_id, invoice_id, amount_minor, paid_on, method, reference, note, proof_file_id, source, status, trusted, recorded_by, submitted_by, confirmed_by, confirmed_at, receipt_number, receipt_file_id, created_at, updated_at, share_token) VALUES (?,?,?,?,?,?,?,NULL,NULL,'studio','confirmed',0,?,NULL,?,?,?,?,?,?,?)`,
        [pay, pid, inv, s.amount, dayStart(s.paid), s.method, s.ref, p.member, p.member, recorded, rct, file, recorded, recorded, sid(pay, 'r198:share')])
      await ev(sid(pay, 'r198:ev:recorded'), lead, pid, 'project_payment_recorded', p.member, recorded, { id: pay, invoice: inv, stage: s.name, title: no, to: money(s.amount), method: s.method, receipt: rct, name, number })
      earned += Math.round((s.amount - gstOf(s.amount)) * 0.03)   // the studio's 3% of what the client paid, before GST (lib/finance/commission.ts commissionsOf, R84's rule)
    }
    /* the handover, once the last payment was in (REG-1020), and the designer's commission paid out the week after */
    await ev(sid(pid, 'r198:ev:completed'), lead, pid, 'project_completed', p.member, completedAt, { name, number, note: 'Keys handed back; the defect list signed off on site.' })
    if (earned > 0) {
      const payout = sid(pid, 'r198:payout'), paidOn = completedAt + 6 * D
      await exec(`INSERT OR IGNORE INTO commission_payouts (id, member_id, project_id, amount_minor, paid_on, method, reference, note, created_by, created_at) VALUES (?,?,?,?,?,'bank_transfer',?,NULL,'dane',?)`,
        [payout, p.member, pid, earned, paidOn, `COMM-${p.member.toUpperCase()}-${number.slice(-3)}`, paidOn + 10 * H])
      const [m] = rows<{ name: string }>(await exec(`SELECT name FROM members WHERE id = ?`, [p.member]))
      await ev(sid(payout, 'r198:ev:paid'), lead, pid, 'project_commission_paid', 'dane', paidOn + 10 * H, { name, id: payout, memberId: p.member, title: m?.name ?? 'A member', to: money(earned), method: 'Bank transfer' })
      await exec(`INSERT OR IGNORE INTO notifications (id, member_id, kind, title, body, href, lead_id, quote_id, channels, actor_id, created_at, read_at) VALUES (?,?,'commission_paid',?,?,'/company/finance/commissions',?,NULL,'in_app','dane',?,?)`,
        [sid(payout, 'r198:bell'), p.member, `${money(earned)} commission paid to you`, `For ${name}`, lead, paidOn + 10 * H, paidOn + 12 * H])
    }
    if (!pHad) projectsMade++
  }
  note(leadsMade ? `${leadsMade} past lead(s) written with their trails · ${projectsMade} won project(s) completed and paid${redated ? ` (${redated} won lead(s) moved inside the 90 days)` : ''}` : 'the past record is in place')
}

/** R198's own checks: every past lead decided more than 90 days ago, contacted with its own "when", its member on it, its move by them; a won one
    with its project completed, nothing to collect, its commission paid. */
export function pastRecordChecks(sid: Ctx['sid']): [string, string][] {
  const ids = PAST.map((p) => `'${pastLeadId(sid, p.key)}'`).join(', ')
  return [
    ['past lead (R198) decided within the last 90 days, or not decided', `SELECT name FROM leads WHERE id IN (${ids}) AND (stage NOT IN ('Won','Lost') OR (updated_at > strftime('%s','now') - 90 * 86400 AND name NOT IN ('Lionel Tay', 'Priscilla Ho')))`],
    ['past lead (R198) with no member put on it before its first move, or a move by someone else', `SELECT l.name FROM leads l WHERE l.id IN (${ids}) AND (NOT EXISTS (SELECT 1 FROM lead_assignees a WHERE a.lead_id = l.id AND a.assigned_at IS NOT NULL AND a.assigned_by IS NOT NULL AND a.assigned_at < (SELECT min(s.created_at) FROM stage_logs s WHERE s.lead_id = l.id)) OR EXISTS (SELECT 1 FROM stage_logs s WHERE s.lead_id = l.id AND s.moved_by NOT IN (SELECT member_id FROM lead_assignees a WHERE a.lead_id = l.id)))`],
    ['past lead (R198) whose Contacted log has no "when", or whose stage is not its last move', `SELECT l.name FROM leads l WHERE l.id IN (${ids}) AND (NOT EXISTS (SELECT 1 FROM stage_logs s WHERE s.lead_id = l.id AND s.to_stage = 'Contacted' AND json_extract(s.payload, '$.logs[0].when') <> '') OR l.stage <> (SELECT s.to_stage FROM stage_logs s WHERE s.lead_id = l.id ORDER BY s.created_at DESC LIMIT 1))`],
    ['past lead (R198) Lost with no reason', `SELECT l.name FROM leads l JOIN stage_logs s ON s.lead_id = l.id AND s.to_stage = 'Lost' WHERE l.id IN (${ids}) AND coalesce(json_extract(s.payload, '$.reason'), '') = ''`],
    ['past won lead (R198) whose project is not completed, has money to collect or commission unpaid', `SELECT l.name FROM leads l LEFT JOIN projects p ON p.lead_id = l.id WHERE l.id IN (${ids}) AND l.stage = 'Won' AND (p.id IS NULL OR p.stage <> 'completed' OR EXISTS (SELECT 1 FROM project_invoices i WHERE i.project_id = p.id AND i.status <> 'void' AND i.amount_minor > (SELECT coalesce(sum(y.amount_minor), 0) FROM project_payments y WHERE y.invoice_id = i.id AND y.status = 'confirmed')) OR NOT EXISTS (SELECT 1 FROM commission_payouts x WHERE x.project_id = p.id))`],
  ]
}
