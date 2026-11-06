/**
 * (Dane, 2026-11-06 — the Measurements table follows the Items table) Rooms from a spreadsheet, and sums typed in a cell. Pure, client-safe.
 *
 * - `readSum`: a cell's text as a number — "3,600" · "3000+600" · "=3000+600" · "(2400*2)+600" (the Items table's arithmetic, lib/quotes/arith.ts).
 * - `roomsFromBlock`: the "Paste rooms…" window — a block copied from Excel / Sheets (tab-separated, lib/quotes/clipboard.ts `parseBlock`) read
 *   as rooms: a header row is found by its words (Room · Area · Name · Length · Width · Height · Level); without one, the first column holding
 *   words is the name and the number columns are length, width, height in that order. A figure under 100 is in metres (6.0 → 6,000 mm);
 *   "6,000 × 4,400" in one cell is both sides.
 */
import { evalArithmetic } from '@/lib/quotes/arith'
import { parseBlock } from '@/lib/quotes/clipboard'
import { cleanName } from './model'
import type { ProposedRoom } from './sizes'

const OPS = /[+\-*/x×÷()]/i
/** A cell's text as a number: null = empty, undefined = not a number. A sum is worked out (with or without a leading "="). */
export function readSum(text: string): number | null | undefined {
  const t = text.replace(/,/g, '').trim()
  if (!t) return null
  const body = t.replace(/^=/, '')
  if (OPS.test(body.replace(/^[+-]/, '')) || t.startsWith('=')) {
    const v = evalArithmetic(body)
    return v !== null && v >= 0 && v <= 1e12 ? v : undefined
  }
  const n = Number(body)
  return Number.isFinite(n) && n >= 0 && n <= 1e12 ? n : undefined
}
/** What a figure box lets through as it is typed: digits, a decimal point, commas, and a sum's characters (junk is dropped, REG-150). */
export const sumTyped = (v: string) => v.replace(/[^0-9.,+\-*/()x×÷= ]/gi, '')

/** A pasted length as mm: metres when under 100 (6 · 6.0 · 6.25), mm otherwise; null when it is not a length. */
export function pastedMm(text: string): number | null {
  const v = readSum(text.replace(/\s*(mm|m)\s*$/i, ''))
  if (typeof v !== 'number' || v <= 0) return null
  const mm = /m\s*$/i.test(text) && !/mm\s*$/i.test(text) ? v * 1000 : v < 100 ? v * 1000 : v
  return mm >= 100 && mm <= 100_000 ? Math.round(mm) : null
}
/** "6,000 × 4,400" (or 6 x 4.4, 6000*4400) in one cell — both sides. */
function bothSides(text: string): [number, number] | null {
  const m = /^\s*([\d.,]+)\s*(?:mm|m)?\s*[x×*]\s*([\d.,]+)\s*(?:mm|m)?\s*$/i.exec(text)
  if (!m) return null
  const a = pastedMm(m[1]!), b = pastedMm(m[2]!)
  return a !== null && b !== null ? [a, b] : null
}

type Field = 'name' | 'level' | 'length' | 'width' | 'height' | 'size' | 'skip'
const HEAD: [RegExp, Field][] = [[/^(room|area|space|name|room\s*\/\s*area|room name)\b/i, 'name'], [/^(level|floor level|storey)\b/i, 'level'], [/^(length|l)\b/i, 'length'], [/^(width|w|breadth)\b/i, 'width'], [/^(height|h|ceiling)\b/i, 'height'], [/^(size|dimensions?)\b/i, 'size']]
const isNum = (c: string) => c.trim() !== '' && (pastedMm(c) !== null || bothSides(c) !== null)

/** The columns of a block: from its header row when it has one, else guessed from the cells. */
function columnsOf(rows: string[][]): { map: Field[]; header: boolean } {
  const first = rows[0] ?? []
  const fromHead = first.map((c) => HEAD.find(([re]) => re.test(c.trim()))?.[1] ?? 'skip')
  if (fromHead.filter((f) => f !== 'skip').length >= 2 || (fromHead.includes('name') && first.every((c) => !isNum(c)))) return { map: fromHead, header: true }
  const width = first.length
  const body = rows.slice(0, 20)
  const wordy = (i: number) => body.filter((r) => (r[i] ?? '').trim() && !isNum(r[i] ?? '')).length
  const numeric = (i: number) => body.filter((r) => isNum(r[i] ?? '')).length
  const map: Field[] = Array.from({ length: width }, () => 'skip')
  const nameAt = Array.from({ length: width }, (_, i) => i).find((i) => wordy(i) > 0)
  if (nameAt !== undefined) map[nameAt] = 'name'
  const order: Field[] = ['length', 'width', 'height']
  for (let i = 0; i < width && order.length; i++) {
    if (map[i] !== 'skip' || !numeric(i)) continue
    if (body.some((r) => bothSides(r[i] ?? '')) && order[0] === 'length') { map[i] = 'size'; order.splice(0, 2); continue }
    map[i] = order.shift()!
  }
  return { map, header: false }
}

/** The "Paste rooms…" window's reading: one proposal per row that names a room or gives a size. */
export function roomsFromBlock(text: string): (ProposedRoom & { level?: string | null })[] {
  const rows = parseBlock(text).filter((r) => r.some((c) => c.trim()))
  if (!rows.length) return []
  const { map, header } = columnsOf(rows)
  const out: (ProposedRoom & { level?: string | null })[] = []
  for (const r of header ? rows.slice(1) : rows) {
    let name = '', level: string | null = null, L: number | null = null, W: number | null = null, H: number | null = null
    map.forEach((f, i) => {
      const c = (r[i] ?? '').trim()
      if (!c) return
      if (f === 'name') name = cleanName(c)
      else if (f === 'level') level = cleanName(c, 30) || null
      else if (f === 'length') L = pastedMm(c)
      else if (f === 'width') W = pastedMm(c)
      else if (f === 'height') H = pastedMm(c)
      else if (f === 'size') { const s = bothSides(c); if (s) { L = s[0]; W = s[1] } }
    })
    if (!name && L === null && W === null) continue
    out.push({ name, kind: null, lengthMm: L, widthMm: W, heightMm: H, floorM2: null, openingsM2: null, source: null, level })
    if (out.length >= 60) break
  }
  return out
}
