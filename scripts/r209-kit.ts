/*
 * R209's shared helpers (the sales demo, round 16) — small, pure, and used by scripts/repair-r209*.ts only.
 */
import type { Client } from '@libsql/client'
import { formatInputDateTime } from '../lib/format'

export type R209Ctx = { client: Client; sid: (seed: string, kind: string) => string; note: (s: string) => void; S0: number }
export type Row = Record<string, unknown>
export type Arg = string | number | null
export const H = 3600
export const D = 86_400
export const rowsOf = async (client: Client, sql: string, args: Arg[] = []): Promise<Row[]> => (await client.execute({ sql, args })).rows as unknown as Row[]
export const one = async (client: Client, sql: string, args: Arg[] = []): Promise<Row | undefined> => (await rowsOf(client, sql, args))[0]
/** A moment as the Move stage window writes it ("30/8/2026, 1:45 PM"), on the studio's clock. */
export const fmt = (sec: number) => formatInputDateTime(new Date(sec * 1000))
/** The studio's wall hour (0–23) of a moment. */
export const sgtHour = (sec: number) => Math.floor(((sec + 8 * H) % D) / H)
export const hasColumn = async (client: Client, table: string, column: string) => (await rowsOf(client, `SELECT 1 AS x FROM pragma_table_info(?) WHERE name = ?`, [table, column])).length > 0
export const hasTable = async (client: Client, table: string) => (await rowsOf(client, `SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?`, [table])).length > 0
export const tablesWith = async (client: Client, column: string): Promise<string[]> =>
  (await rowsOf(client, `SELECT m.name AS t FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type = 'table' AND p.name = ?`, [column])).map((x) => String(x.t))

/** Tables whose text columns hold pictures or whole files — never read for a word. */
const SKIP_TABLES = new Set(['lead_file_images', 'render_images', 'lead_file_thumbs', 'cost_documents', 'floor_plan_pictures', 'studio_pictures', 'contract_template_files', 'studio_fonts', 'import_rows'])
let textColumns: [string, string][] | null = null
/** Every TEXT column of the demo's tables that can carry a word, found once per run. */
export async function wordColumns(client: Client): Promise<[string, string][]> {
  if (textColumns) return textColumns
  const r = await rowsOf(client, `SELECT m.name AS t, p.name AS c FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%' AND (p.type LIKE '%TEXT%' OR p.type = '') AND p.pk = 0`)
  textColumns = r.map((x) => [String(x.t), String(x.c)] as [string, string]).filter(([t]) => !SKIP_TABLES.has(t))
  return textColumns
}
/** `from` → `to` in every text column that holds it, optionally limited to some tables. Returns the rows changed. Plain text only (no quote marks). */
export async function replaceEverywhere(client: Client, from: string, to: string, only?: readonly string[]): Promise<number> {
  let n = 0
  for (const [t, c] of await wordColumns(client)) {
    if (only && !only.includes(t)) continue
    n += (await client.execute({ sql: `UPDATE "${t}" SET "${c}" = replace("${c}", ?, ?) WHERE instr("${c}", ?) > 0`, args: [from, to, from] })).rowsAffected
  }
  return n
}
/** The rows (table.column) that still hold a word — for a repair's own check. */
export async function holders(client: Client, word: string): Promise<string[]> {
  const out: string[] = []
  for (const [t, c] of await wordColumns(client)) if ((await rowsOf(client, `SELECT 1 AS x FROM "${t}" WHERE instr("${c}", ?) > 0 LIMIT 1`, [word])).length) out.push(`${t}.${c}`)
  return out
}

/** A one-page PDF — a title and its lines — as a data address (R82's writer, the bytes an uploaded paper keeps). `image` embeds one JPEG (a photo of the work). */
export function pdfData(title: string, lines: string[], image?: { jpeg: Buffer; w: number; h: number }): string {
  const esc = (t: string) => t.replace(/[\\()]/g, (c) => `\\${c}`).replace(/[^\x20-\x7e]/g, (c) => (c === '’' ? "'" : c === '—' || c === '–' || c === '·' ? '-' : ' '))
  let content = `BT /F1 18 Tf 56 780 Td (${esc(title)}) Tj ET\n`
  lines.forEach((l, i) => { content += `BT /F1 11 Tf 56 ${748 - i * 16} Td (${esc(l)}) Tj ET\n` })
  if (image) { const w = 400, h = Math.round((400 * image.h) / image.w); content += `q ${w} 0 0 ${h} 56 ${Math.max(60, 748 - lines.length * 16 - h - 20)} cm /Im1 Do Q\n` }
  const objs: (string | Buffer)[] = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >>${image ? ' /XObject << /Im1 6 0 R >>' : ''} >> /Contents 5 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}endstream`]
  const parts: Buffer[] = [Buffer.from('%PDF-1.4\n', 'latin1')]
  const offs: number[] = []
  let at = parts[0]!.length
  const push = (b: Buffer) => { parts.push(b); at += b.length }
  objs.forEach((o, i) => { offs.push(at); push(Buffer.from(`${i + 1} 0 obj\n${o}\nendobj\n`, 'latin1')) })
  if (image) {
    offs.push(at)
    push(Buffer.concat([Buffer.from(`6 0 obj\n<< /Type /XObject /Subtype /Image /Width ${image.w} /Height ${image.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.jpeg.length} >>\nstream\n`, 'latin1'), image.jpeg, Buffer.from('\nendstream\nendobj\n', 'latin1')]))
  }
  const count = objs.length + (image ? 1 : 0)
  push(Buffer.from(`xref\n0 ${count + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${count + 1} /Root 1 0 R >>\nstartxref\n${at}\n%%EOF`, 'latin1'))
  return `data:application/pdf;base64,${Buffer.concat(parts).toString('base64')}`
}
export const dataBytes = (data: string) => Buffer.byteLength(data.slice(data.indexOf(',') + 1), 'base64')
