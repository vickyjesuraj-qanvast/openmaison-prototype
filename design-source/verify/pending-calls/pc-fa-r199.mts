// Cut 3 follow-ups 2026-11-03 · FA — question qe5's helper for verify-pc-fa.cjs, on the DB in DATABASE_URL (a scratch copy, never local.db):
//   has                     1 when the duplicate vendor "Wood Craft Carpentry" is in the DB, else 0
//   snapshot <sidecar.json> keeps every row R199 would change (the duplicate's own rows whole, the rest column by column)
//   run                     runs R199 (scripts/repair-r199-one-woodcraft.ts) — prints its notes, then one JSON line { notes }
//   checks                  R199's closing checks — one JSON line [{ label, rows }]
//   restore <sidecar.json>  puts every kept row back — the DB as the probe found it
//   pure                    the pure rules this package leans on (the bundle's line, a blank task's name) — one JSON line
// Usage: DATABASE_URL=file:<scratch.db> npx tsx design-source/verify/pending-calls/pc-fa-r199.mts <mode> [arg]
import { readFileSync, writeFileSync } from 'node:fs'
import { createClient, type InValue } from '@libsql/client'
import { DUPLICATE_VENDOR, oneWoodcraftChecks, repairOneWoodcraft } from '../../../scripts/repair-r199-one-woodcraft'

const url = process.env.DATABASE_URL ?? ''
const [mode, arg] = process.argv.slice(2)
if (mode !== 'pure' && (!url.startsWith('file:') || /local\.db$/.test(url))) { console.error('a scratch DB in DATABASE_URL — never local.db'); process.exit(2) }
const client = mode === 'pure' ? null : createClient({ url, timeout: 30_000 } as never)
const rows = async <T>(sql: string, args: InValue[] = []) => (await client!.execute({ sql, args })).rows as unknown as T[]

/* what R199 touches — kept in step with scripts/repair-r199-one-woodcraft.ts */
const BY_ID = ['purchase_orders', 'supplier_bills', 'expenses', 'payments_out', 'project_contractors']
const TEXT: [string, string][] = [['quote_items', 'vendor'], ['price_book_items', 'vendor'], ['project_selection_options', 'vendor'], ['quotes', 'trade_vendors_json'], ['price_book_items', 'lines_json'],
  ['quote_versions', 'snapshot_json'], ['price_book_changes', 'changes'], ['lead_events', 'detail'], ['notifications', 'title'], ['notifications', 'body'], ['notifications', 'href'],
  ['notification_outbox', 'subject'], ['notification_outbox', 'body'], ['notification_outbox', 'href']]
type Side = { vendors: Record<string, unknown>[]; xero: Record<string, unknown>[]; cells: { t: string; id: string; c: string; v: unknown }[] }
const dupIds = async () => (await rows<{ id: string }>(`SELECT id FROM vendors WHERE lower(trim(name)) = lower(?)`, [DUPLICATE_VENDOR])).map((r) => r.id)
const has = async (t: string, c: string) => (await rows<{ name: string }>(`SELECT name FROM pragma_table_info(?)`, [t])).some((r) => r.name === c)

async function putRow(table: string, row: Record<string, unknown>) {
  const cols = Object.keys(row)
  await client!.execute({ sql: `INSERT OR REPLACE INTO ${table} (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, args: cols.map((c) => row[c] as InValue) })
}

if (mode === 'has') {
  console.log((await dupIds()).length ? '1' : '0')
} else if (mode === 'snapshot') {
  const ids = await dupIds()
  const side: Side = { vendors: [], xero: [], cells: [] }
  if (ids.length) {
    const inIds = ids.map(() => '?').join(', ')
    side.vendors = await rows(`SELECT * FROM vendors WHERE id IN (${inIds}) OR merged_into IN (${inIds})`, [...ids, ...ids])
    if (await has('xero_links', 'record_id')) side.xero = await rows(`SELECT * FROM xero_links WHERE record_kind = 'vendor'`)
    for (const t of BY_ID) if (await has(t, 'vendor_id')) for (const r of await rows<{ id: string; vendor_id: string }>(`SELECT id, vendor_id FROM ${t} WHERE vendor_id IN (${inIds})`, ids)) side.cells.push({ t, id: r.id, c: 'vendor_id', v: r.vendor_id })
    for (const [t, c] of TEXT) {
      if (!(await has(t, c))) continue
      const where = [`instr(${c}, ?) > 0`, ...ids.map(() => `instr(${c}, ?) > 0`)].join(' OR ')
      for (const r of await rows<{ id: string; v: unknown }>(`SELECT id, ${c} AS v FROM ${t} WHERE ${where}`, [DUPLICATE_VENDOR, ...ids])) side.cells.push({ t, id: r.id, c, v: r.v })
      if (c === 'vendor') for (const r of await rows<{ id: string; v: unknown }>(`SELECT id, ${c} AS v FROM ${t} WHERE lower(trim(${c})) = lower(?) AND instr(${c}, ?) = 0`, [DUPLICATE_VENDOR, DUPLICATE_VENDOR])) side.cells.push({ t, id: r.id, c, v: r.v })
    }
  }
  writeFileSync(arg!, JSON.stringify(side))
  console.log(JSON.stringify({ vendors: side.vendors.length, cells: side.cells.length }))
} else if (mode === 'run') {
  const notes: string[] = []
  await repairOneWoodcraft({ client: client!, note: (s) => { notes.push(s); console.log(s) } })
  console.log(JSON.stringify({ notes }))
} else if (mode === 'checks') {
  const out: { label: string; rows: number }[] = []
  for (const [label, sql] of oneWoodcraftChecks()) out.push({ label, rows: (await client!.execute(sql)).rows.length })
  console.log(JSON.stringify(out))
} else if (mode === 'restore') {
  const side = JSON.parse(readFileSync(arg!, 'utf8')) as Side
  for (const v of side.vendors) await putRow('vendors', v)
  if (side.xero.length) { await client!.execute(`DELETE FROM xero_links WHERE record_kind = 'vendor'`); for (const x of side.xero) await putRow('xero_links', x) }
  for (const x of side.cells) await client!.execute({ sql: `UPDATE ${x.t} SET ${x.c} = ? WHERE id = ?`, args: [x.v as InValue, x.id] })
  console.log(JSON.stringify({ vendors: side.vendors.length, cells: side.cells.length }))
} else if (mode === 'pure') {
  const { numberChangeOf, numberChangeLine, numberChangeParts, numberUseLabel } = await import('../../../lib/contracts/recipient')
  const { taskTitleOf, BLANK_TASK_TITLE } = await import('../../../lib/leads/task-title')
  const c = numberChangeOf({ recipientPhone: '81239876', leadPhone: '91234567', name: 'Olivia Martinez' })
  console.log(JSON.stringify({
    contract: c ? numberChangeLine(c) : null, documents: c ? numberChangeLine(c, 'documents') : null, use: c ? numberUseLabel(c) : null,
    bold: c ? numberChangeParts(c, 'documents').now : null, same: numberChangeOf({ recipientPhone: '91234567', leadPhone: '9123 4567', name: 'Olivia' }),
    blank: taskTitleOf('   '), typed: taskTitleOf('  Order the tiles '), word: BLANK_TASK_TITLE,
  }))
} else { console.error('mode: has · snapshot · run · checks · restore · pure'); process.exit(2) }
client?.close()
