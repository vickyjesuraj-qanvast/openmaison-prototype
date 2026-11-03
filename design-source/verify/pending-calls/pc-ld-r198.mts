// The pending calls build 2026-11-03 · LD — card c21's helper for verify-pc-ld.cjs, on the DB in DATABASE_URL (a scratch copy, never local.db):
//   figures <lead name>   the AI brief's figures for that lead, by the app's own rule (lib/leads/brief-figures-queries.ts) — JSON
//   has                   1 when R198's past record is in the DB, else 0
//   write <sidecar.json>  writes R198 (scripts/repair-r198-past-record.ts) where it is missing, keeping what it changes in the sidecar
//   remove <sidecar.json> takes R198's records out again and puts the setting it moved back — the DB as the probe found it
// Usage: DATABASE_URL=file:<scratch.db> npx tsx --conditions=react-server design-source/verify/pending-calls/pc-ld-r198.mts <mode> [arg]
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { createClient } from '@libsql/client'
import { PAST_KEYS, pastLeadId, repairPastRecord } from '../../../scripts/repair-r198-past-record'

process.env.TZ = process.env.TZ ?? 'Asia/Kolkata'   // as the repair runs
const url = process.env.DATABASE_URL ?? ''
if (!url.startsWith('file:') || /local\.db$/.test(url)) { console.error('a scratch DB in DATABASE_URL — never local.db'); process.exit(2) }
const sid = (seed: string, kind: string) => { const h = createHash('sha256').update(`${seed}:${kind}`).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}` }
const [mode, arg] = process.argv.slice(2)
const client = createClient({ url, timeout: 30_000 } as never)
const ids = PAST_KEYS.map((k) => pastLeadId(sid, k))
const inList = (xs: string[]) => (xs.length ? xs.map((x) => `'${x}'`).join(', ') : "''")
const rows = async <T>(sql: string) => (await client.execute(sql)).rows as unknown as T[]

if (mode === 'figures') {
  const { db } = await import('../../../lib/db')
  const { leads } = await import('../../../lib/db/schema')
  const { eq } = await import('drizzle-orm')
  const { fetchBriefFigures } = await import('../../../lib/leads/brief-figures-queries')
  const [l] = await db.select().from(leads).where(eq(leads.name, arg ?? ''))
  console.log(JSON.stringify(l ? await fetchBriefFigures({ id: l.id, stage: l.stage, propertyType: l.propertyType, budgetMinor: l.budgetMinor }) : null))
} else if (mode === 'has') {
  const n = (await rows<{ n: number }>(`SELECT count(*) AS n FROM leads WHERE id IN (${inList(ids)})`))[0]?.n ?? 0
  console.log(Number(n) === ids.length ? '1' : '0')
} else if (mode === 'write') {
  const [given] = await rows<{ value: string; updated_at: number }>(`SELECT value, updated_at FROM settings WHERE key = 'project_numbers_given'`)
  writeFileSync(arg!, JSON.stringify({ given: given ?? null }))
  await repairPastRecord({ client, sid, note: (s) => console.log(s) })
} else if (mode === 'remove') {
  const side = JSON.parse(readFileSync(arg!, 'utf8')) as { given: { value: string; updated_at: number } | null }
  const projects = (await rows<{ id: string }>(`SELECT id FROM projects WHERE lead_id IN (${inList(ids)})`)).map((r) => r.id)
  const files = (await rows<{ id: string }>(`SELECT id FROM lead_files WHERE lead_id IN (${inList(ids)})`)).map((r) => r.id)
  const stmts = [
    `DELETE FROM commission_payouts WHERE project_id IN (${inList(projects)})`,
    `DELETE FROM project_payments WHERE project_id IN (${inList(projects)})`,
    `DELETE FROM project_invoices WHERE project_id IN (${inList(projects)})`,
    `DELETE FROM projects WHERE id IN (${inList(projects)})`,
    `DELETE FROM lead_file_images WHERE file_id IN (${inList(files)})`,
    `DELETE FROM lead_files WHERE id IN (${inList(files)})`,
    `DELETE FROM contracts WHERE lead_id IN (${inList(ids)})`,
    `DELETE FROM lead_events WHERE lead_id IN (${inList(ids)})`,
    `DELETE FROM notifications WHERE lead_id IN (${inList(ids)})`,
    `DELETE FROM stage_logs WHERE lead_id IN (${inList(ids)})`,
    `DELETE FROM lead_assignees WHERE lead_id IN (${inList(ids)})`,
    `DELETE FROM leads WHERE id IN (${inList(ids)})`,
  ]
  for (const s of stmts) await client.execute(s)
  if (side.given) await client.execute({ sql: `UPDATE settings SET value = ?, updated_at = ? WHERE key = 'project_numbers_given'`, args: [side.given.value, side.given.updated_at] })
  else await client.execute(`DELETE FROM settings WHERE key = 'project_numbers_given'`)
  console.log(`removed ${ids.length} past leads · ${projects.length} projects`)
} else { console.error('mode: figures | has | write | remove'); process.exit(2) }
client.close()
process.exit(0)
