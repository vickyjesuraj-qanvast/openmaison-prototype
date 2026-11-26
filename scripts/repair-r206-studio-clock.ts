/*
 * ── R206 · The demo's moments on the studio's clock (round 13's follow-up, 2026-11-26 — REG-6697, Vicky's "Re-stamp the demo") ──
 * Round 13 (REG-6630) prints, picks and stamps every time on the studio's (Singapore) clock. The demo was seeded on an Indian machine, so every
 * moment it holds was written as an Indian wall time — a meeting at 10:00 there is 12:30 in Singapore — and after round 13 every one of them read
 * 2½ hours later than it was meant to. This rule moves each MOMENT 2½ hours earlier (Singapore is 2:30 ahead of India), so it reads on Singapore's
 * clock exactly as it read on the Indian clock before: same wall time, same day, every gap between two records kept to the second.
 *
 * What moves — the places a restore's day move reaches (lib/db/demo-day.ts), moments only:
 *  · every timestamp column the schema types (`timeColumns`) and the plain-integer moments (`PLAIN_TIMES`);
 *  · inside JSON (`EMBEDDED` kind `json`): epoch numbers under a time key (or every epoch number, `anyNumber`) and ISO instants ("…Z");
 *  · a derived row's key ending in its moment (`rowKey`), so a read row stays read.
 * What stays: a date with no time (stored at an exact midnight — India's, Singapore's or UTC's: the house's date-only rule), typed wall times
 * ("14/10/2026, 3:00 PM", "2026-10-14T10:00" — they already read as Singapore's wall time), dates spelled out in words, a signed copy's words,
 * the AI credits' own month stamps (`credit_alerts`, as a restore leaves them to lib/credits/demo-month.ts).
 *
 * Idempotent: one transaction moves everything and writes the marker `settings.demo_clock`; a database with the marker is left as it is. Repairs
 * run on the demo's database; Urban Home Design's file beside it (R204) is re-stamped the same way when it predates the rule.
 */
import { existsSync } from 'node:fs'
import { createClient, type Client, type Transaction } from '@libsql/client'
import { BUSY_WAIT_MS, guardLocalFile } from '../lib/db/local-file'
import { EMBEDDED, PLAIN_TIMES } from '../lib/db/demo-day'
import { timeColumns } from '../lib/db/time-columns'
import { URBAN_HOME_KEY } from '../lib/studios/personas'
import { demoFileOf, personaFile } from '../lib/studios/personas-make'

export const STUDIO_CLOCK_KEY = 'demo_clock'
/** India (UTC+5:30) to Singapore (UTC+8): a wall time written in India reads 2½ hours later in Singapore. */
const SHIFT_S = 9_000
const MIDNIGHT_OFFSETS_S = [19_800, 28_800, 0]   // India's, Singapore's and UTC's midnight — a date with no time

type Ctx = { client: Client; note: (s: string) => void; url: string }

const epochUnit = (n: number): 's' | 'ms' | null => (n >= 1.58e12 && n <= 2.21e12 ? 'ms' : n >= 1.58e9 && n <= 2.21e9 ? 's' : null)
const TIME_KEY = /^(at|when)$|At$|On$/   // lib/db/demo-day.ts's
const midnightS = (s: number) => Number.isInteger(s) && MIDNIGHT_OFFSETS_S.some((o) => (((s + o) % 86_400) + 86_400) % 86_400 === 0)
/** A moment (ms) moved onto the studio's clock — a date with no time stays where it is. */
export const restampMs = (ms: number): number => (ms % 1000 === 0 && midnightS(ms / 1000) ? ms : ms - SHIFT_S * 1000)
const restampS = (s: number): number => (midnightS(s) ? s : s - SHIFT_S)

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(\.\d{3})?)?Z$/
function restampJson(v: unknown, anyNumber: boolean, key: string | null): unknown {
  if (typeof v === 'string') {
    if (!ISO_INSTANT.test(v)) return v
    const t = Date.parse(v)
    if (!Number.isFinite(t)) return v
    const moved = restampMs(t)
    if (moved === t) return v
    const iso = new Date(moved).toISOString()
    return /\.\d{3}Z$/.test(v) ? iso : v.length === 20 ? iso.replace('.000Z', 'Z') : `${iso.slice(0, 16)}Z`
  }
  if (typeof v === 'number') {
    const unit = (anyNumber || (key !== null && TIME_KEY.test(key))) ? epochUnit(v) : null
    return unit === 'ms' ? restampMs(v) : unit === 's' ? restampS(v) : v
  }
  if (Array.isArray(v)) return v.map((x) => restampJson(x, anyNumber, key))
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, restampJson(x, anyNumber, k)]))
  return v
}
/** A text column holding JSON, re-stamped — byte for byte as it was when nothing inside it moved. */
export function restampJsonText(text: unknown, anyNumber = false): unknown {
  if (typeof text !== 'string' || !text) return text
  try {
    const parsed = JSON.parse(text) as unknown
    if (parsed === null || typeof parsed !== 'object') return text
    const moved = JSON.stringify(restampJson(parsed, anyNumber, null))
    return moved === JSON.stringify(parsed) ? text : moved
  } catch { return text }
}
const restampRowKey = (key: unknown): unknown => {
  if (typeof key !== 'string') return key
  const m = /^(.*:)(\d{13})$/.exec(key)
  return m && epochUnit(Number(m[2])) === 'ms' ? `${m[1]}${restampMs(Number(m[2]))}` : key
}

const q = (id: string) => `"${id.replace(/"/g, '""')}"`
const notMidnightSql = (x: string) => MIDNIGHT_OFFSETS_S.map((o) => `((${x}) + ${o}) % 86400 != 0`).join(' AND ')

async function tablesOf(tx: Transaction): Promise<Set<string>> {
  return new Set((await tx.execute(`SELECT name FROM sqlite_master WHERE type = 'table'`)).rows.map((r) => String(r.name)))
}

/** Every moment of one database moved onto the studio's clock, with the marker — or nothing, when the marker is there. */
async function restampDatabase(c: Client, label: string, note: (s: string) => void): Promise<void> {
  const [mark] = (await c.execute({ sql: `SELECT value FROM settings WHERE key = ?`, args: [STUDIO_CLOCK_KEY] })).rows
  if (mark) { note(`${label} already reads on the studio’s clock — kept as it is`); return }
  const tx = await c.transaction('write')
  try {
    const present = await tablesOf(tx)
    const cols = timeColumns()
    let columns = 0, values = 0, texts = 0
    for (const table of new Set([...Object.keys(cols), ...Object.keys(PLAIN_TIMES)])) {
      if (!present.has(table)) continue
      for (const col of [...(cols[table] ?? []), ...(PLAIN_TIMES[table] ?? [])]) {
        const x = q(col.column)
        const where = col.unit === 'ms'
          ? `typeof(${x}) = 'integer' AND NOT (${x} % 1000 = 0 AND NOT (${notMidnightSql(`${x} / 1000`)}))`
          : `typeof(${x}) = 'integer' AND ${notMidnightSql(x)}`
        const r = await tx.execute(`UPDATE ${q(table)} SET ${x} = ${x} - ${col.unit === 'ms' ? SHIFT_S * 1000 : SHIFT_S} WHERE ${where}`)
        columns++; values += r.rowsAffected
      }
    }
    for (const e of EMBEDDED) {
      if (e.kind !== 'json' && e.kind !== 'rowKey') continue
      if (!present.has(e.table)) continue
      const unless = e.unless ? ` WHERE ${q(e.unless.column)} NOT IN (${e.unless.values.map((v) => `'${v.replace(/'/g, "''")}'`).join(', ')})` : ''
      const rows = (await tx.execute(`SELECT rowid AS rid, ${q(e.column)} AS v FROM ${q(e.table)}${unless}`)).rows
      for (const row of rows) {
        const v = row.v
        const moved = e.kind === 'json' ? restampJsonText(v, !!e.anyNumber) : restampRowKey(v)
        if (moved === v) continue
        await tx.execute({ sql: `UPDATE ${q(e.table)} SET ${q(e.column)} = ? WHERE rowid = ?`, args: [moved as string, row.rid as number] })
        texts++
      }
    }
    await tx.execute({ sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, args: [STUDIO_CLOCK_KEY, JSON.stringify('singapore'), Math.floor(Date.now() / 1000)] })
    await tx.commit()
    note(`${label}: ${values} moments in ${columns} columns and ${texts} texts moved 2½ hours earlier — the demo’s Indian wall times read the same on Singapore’s clock`)
  } catch (e) {
    await tx.rollback().catch(() => {})
    throw e
  }
}

export async function restampStudioClock({ client, note, url }: Ctx): Promise<void> {
  await restampDatabase(client, 'the demo', note)
  const demoFile = demoFileOf(url)
  if (!demoFile) return
  const file = personaFile(demoFile, URBAN_HOME_KEY)
  if (!existsSync(file)) return
  const c = guardLocalFile(createClient({ url: `file:${file}`, timeout: BUSY_WAIT_MS }), `file:${file}`)
  try { await restampDatabase(c, 'Urban Home Design', note) } finally { c.close() }
}

/** (R206) the checks: the demo carries the marker. */
export function studioClockChecks(): [string, string][] {
  return [['the demo’s moments not on the studio’s clock (R206)', `SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key = '${STUDIO_CLOCK_KEY}')`]]
}
