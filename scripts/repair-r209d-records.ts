/*
 * ── R209 d · The audit's record rows (the sales demo, round 16 — D-11 · 13 · 14 · 16 · 17 · 18 · 19 · 20 · 21 · 22 · 24 · 25) ──
 * Small, each idempotent: a placeholder name becomes a real one, a contradiction between two records goes, a real brand becomes an invented one,
 * a pattern-shaped number becomes an ordinary one. Words only travel through `replaceEverywhere`; nothing is deleted that a record points at.
 */
import { holders, one, replaceEverywhere, rowsOf, type R209Ctx } from './r209-kit'

/** [from, to] pairs of plain words, replaced wherever a column holds them. */
const WORDS: readonly (readonly [string, string])[] = [
  /* D-19 real brands as vendors and in words (invented names; Vicky took the recommended answer) */
  ['Floor Xpert Pte Ltd', 'Underfoot Flooring Pte Ltd'], ['Floor Xpert', 'Underfoot Flooring'], ['Hafary', 'Tanglin Tile House'], ['Soon Bee Huat', 'Pasir Panjang Timber Trading'],
  ['Jason Lim (Lamitak)', 'Jason Lim (Oakfield Laminates)'], ['Lamitak', 'Oakfield Laminates'],
  ['bring the Niro and the Nippon samples', 'bring the two paint samples'],
  /* D-18 a semi-detached house is on a landed street, not in a condominium */
  ['Watten House', 'Watten Estate Road'],
  /* D-16 the webhook log names a lead the studio has */
  ['Hafiz Rahman', 'Jonathan Teo'],
  /* D-17 a stored email's link is the app's own address */
  ['http://localhost:3000', 'https://openmaison.ai'],
  /* D-24 words that say what the demo is, said once and quietly */
  ['Illustrative figures for the demo', 'Demo data — illustrative figures'], [' — invented for this sample —', ''], ['the demo’s Marketplace', 'OpenMaison’s Marketplace'],
  ['> This is the demo’s own news: Lumen Lane is an invented brand on OpenMaison’s Marketplace.', ''], ['Sample case study: ', 'Case study: '], ['QANVAST12', 'STUDIO12'],
  /* D-22 pattern-shaped numbers (the demo's vendors) */
  ['98765432', '98274510'], ['88812345', '88307196'], ['91234401', '91846327'], ['62220199', '63387142'], ['201812345D', '201807926D'], ['201534567K', '201536281K'], ['123-45678-9', '014-27816-3'],
  /* D-10 payment references that read as dates */
  ['IBG 280726-5512', 'IBG 7390-5512'], ['FAST 080826-0193', 'FAST 2618-0193'], ['TXN 210826-7740', 'TXN 8043-7740'], ['FAST 120926-3308', 'FAST 5517-3308'], ['FAST 280926-6602', 'FAST 3902-6602'],
  ['TXN 300926-1184', 'TXN 6671-1184'], ['TXN 151026-4417', 'TXN 1459-4417'],
  /* D-20 a member's bio says what their specialty says */
  ['Kitchens and storage that make small flats feel bigger. Ten years with the studio.', 'Landed homes and penthouses, finished with care. Ten years with the studio.'],
  ['Looks after our handovers and the warranty visits that come after.', 'Makes compact HDB and BTO layouts work harder, and looks after our handovers and the warranty visits.'],
  /* D-25 Marcus Teo's scope is a kitchen and two bathrooms */
  ['Booked early — vinyl planks for the bedrooms', 'Booked early — floor tiles for the kitchen and two bathrooms'],
]

const QANVAST_PHONES: Record<string, string> = { '91234568': '96204731', '91234569': '82615093', '91234570': '97340826', '91234571': '93158472', '91234572': '84027659' }

export async function repairRecords(ctx: R209Ctx): Promise<void> {
  const { client, note } = ctx
  const say: string[] = []
  let n = 0
  for (const [from, to] of WORDS) n += await replaceEverywhere(client, from, to)
  if (n) say.push(`${n} rows say their words in the demo’s own names`)

  /* D-13 placeholder names a prospect reads */
  let named = 0
  for (const [table, from, to] of [['task_templates', 'Template 1', 'Book the first meeting'], ['task_templates', 'Leads Template', 'New lead follow-up'], ['tags', 'Tag 1', 'Site visit'], ['tags', 'Tag 2', 'Waiting on client']] as const)
    named += (await client.execute({ sql: `UPDATE "${table}" SET name = ? WHERE name = ?`, args: [to, from] })).rowsAffected
  named += (await client.execute(`UPDATE quote_templates SET paper = 'A4' WHERE paper = 'Letter' AND deleted_at IS NULL`)).rowsAffected
  /* the two deleted templates that carry a placeholder name leave for good — unless a quote prints through one */
  for (const t of await rowsOf(client, `SELECT id FROM quote_templates WHERE deleted_at IS NOT NULL AND name IN ('Test', 'Copy of Default Quote PDF') AND NOT EXISTS (SELECT 1 FROM quotes q WHERE q.template_id = quote_templates.id)`)) {
    await client.execute({ sql: `DELETE FROM quote_template_versions WHERE template_id = ?`, args: [String(t.id)] })
    await client.execute({ sql: `DELETE FROM quote_templates WHERE id = ?`, args: [String(t.id)] })
    named++
  }
  if (named) say.push(`${named} placeholder names and papers fixed`)

  /* D-14 the One-North Hangout is at One-North, two weeks from a Saturday, not on Christmas; Kelvin Goh's meeting is a follow-up */
  const [ev] = await rowsOf(client, `SELECT starts_on, venue FROM hangout_events WHERE id = 'hge-qh-2026-onenorth'`)
  if (ev && String(ev.venue).startsWith('Singapore Expo')) {
    const now = new Date(), day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    let start = day0 + 16 * 86_400_000
    while (new Date(start).getDay() !== 6) start += 86_400_000
    await client.execute({ sql: `UPDATE hangout_events SET venue = 'Galaxis Atrium, one-north', address = '1 Fusionopolis Place, Singapore 138522', starts_on = ? WHERE id = 'hge-qh-2026-onenorth'`, args: [start] })
    say.push('the One-North Hangout is at One-North')
  }
  const kg = await client.execute(`UPDATE hangout_meetings SET outcome = 'follow-up', sub_status = 'Awaiting quote' WHERE outcome = 'converted' AND lead_id IN (SELECT id FROM leads WHERE name = 'Kelvin Goh' AND stage = 'New')`)
  if (kg.rowsAffected) say.push('Kelvin Goh’s meeting waits on a quote')

  /* D-16 the import history counts what the listing holds: 24 rows, 22 in; the second file's 14, 13 in */
  const imp = await client.execute(`UPDATE imports SET total_rows = 24, imported_rows = 22, skipped_rows = 2, error_note = '2 errors detected across 2 skipped leads' WHERE file_name = 'aug-leads.csv' AND total_rows = 243`)
  if (imp.rowsAffected) say.push('the import history counts what the listing holds')

  /* D-11 a project on hold has nobody on site */
  const hold = await client.execute(`UPDATE project_contractors SET status = 'planned' WHERE status = 'on_site' AND project_id IN (SELECT id FROM projects WHERE on_hold_at IS NOT NULL AND deleted_at IS NULL)`)
  if (hold.rowsAffected) say.push('no contractor is on site on a project on hold')

  /* D-21 look-alike phones; every open lead has an email */
  let phones = 0
  for (const [from, to] of Object.entries(QANVAST_PHONES)) {
    if (await one(client, `SELECT 1 AS x FROM leads WHERE phone = ?`, [to])) continue
    phones += (await client.execute({ sql: `UPDATE leads SET phone = ? WHERE phone = ?`, args: [to, from] })).rowsAffected
  }
  let mails = 0
  for (const l of await rowsOf(client, `SELECT id, name FROM leads WHERE deleted_at IS NULL AND stage IN ('New', 'Contacted', 'Met', 'Quote Sent', 'On Hold') AND (email IS NULL OR email = '')`)) {
    const slug = String(l.name).toLowerCase().normalize('NFKD').replace(/[^a-z ]/g, '').trim().replace(/\s+/g, '.')
    if (slug) mails += (await client.execute({ sql: `UPDATE leads SET email = ? WHERE id = ?`, args: [`${slug}@example.com`, String(l.id)] })).rowsAffected
  }
  if (phones || mails) say.push(`${phones} look-alike phones and ${mails} missing emails fixed`)

  note(say.length ? `d · ${say.join(' · ')}` : 'd · the records read as a studio’s')
}

export function recordChecks(): [string, string][] {
  return [
    ['the sales demo (R209 d): no placeholder name — Template 1, Leads Template, Tag 1, Tag 2 — and no live template on Letter paper', `SELECT name FROM task_templates WHERE name IN ('Template 1', 'Leads Template') UNION ALL SELECT name FROM tags WHERE name IN ('Tag 1', 'Tag 2') UNION ALL SELECT name FROM quote_templates WHERE paper = 'Letter' AND deleted_at IS NULL`],
    ['the sales demo (R209 d): no vendor or word names a real brand, and no stored link points at localhost', `SELECT name FROM vendors WHERE name IN ('Hafary', 'Soon Bee Huat') OR name LIKE 'Floor Xpert%' UNION ALL SELECT id FROM notification_outbox WHERE instr(body, 'localhost') > 0`],
    ['the sales demo (R209 d): a project on hold has no contractor on site', `SELECT c.id FROM project_contractors c JOIN projects p ON p.id = c.project_id WHERE c.status = 'on_site' AND p.on_hold_at IS NOT NULL AND p.deleted_at IS NULL`],
  ]
}
void holders
