/**
 * (Dane's Home & areas round, 2026-11-05) READ A FLOOR PLAN — the rule, pure and client-safe, no model. The words come from the PDF's own text
 * (lib/pdf-text.ts) or, for a photo or a scanned PDF, from the picture reader (lib/pictures/read.ts, in the browser); this file says what they
 * mean. A Singapore plan names its rooms in a small set of words (LIVING/DINING · MBR · BEDROOM 2 · M.BATH · WC · KITCHEN · YARD · HS) and
 * prints sizes in a few fixed forms ("3300 x 4000", "3.3m x 4.0m", "10'10\" x 13'1\"", "13.2 m²", "142 sq ft"); a brochure prints the flat's
 * total ("Approx. floor area 90 sqm"). Each room label takes the nearest size not already taken — on its own line, else the line under it
 * (a picture's boxes: the closest below or beside it). A room whose size isn't printed is still offered; the review fills it from the usual
 * flat and says so. Measuring rooms off the drawing itself (no printed size) is the developers' model slot (`readRooms`,
 * lib/floorplan-3d/service.ts) — not done here.
 */

import type { RoomKind } from '@/lib/planner/model'
import { FT2_PER_M2 } from './model'

/** A line of the plan's words; a picture's lines carry their box (pixels), a PDF's don't. */
export type PlanLine = { text: string; box?: { x0: number; y0: number; x1: number; y1: number } }
/** A room the plan names, with what it prints for it. */
export type PlanRoom = { name: string; kind: RoomKind; lengthMm: number | null; widthMm: number | null; floorM2: number | null; /** the words it was read from */ label: string; sizeText: string | null }
export type PlanRead = { rooms: PlanRoom[]; totalM2: number | null; ceilingMm: number | null }

/** The room words, most specific first. `n` = the label carries a number ("BEDROOM 2"). */
const LABELS: { re: RegExp; name: string; kind: RoomKind; n?: boolean }[] = [
  { re: /\b(living\s*(?:\/|&|and|\+)?\s*dining|l\s*\/\s*d)\b/i, name: 'Living and dining', kind: 'living' },
  { re: /\b(master\s*bath(?:room)?|m\.?\s*bath(?:room)?|mbath|en[-\s]?suite|m\.?\s*wc)\b/i, name: 'Master bathroom', kind: 'bathroom' },
  { re: /\b(master\s*bed(?:room)?|m\.?\s*bed(?:room)?|mbr|m\.?\s*b\.?\s*r\.?)\b/i, name: 'Master bedroom', kind: 'master' },
  { re: /\b(?:bed(?:room)?|br|rm)\s*(\d)\b/i, name: 'Bedroom', kind: 'bedroom', n: true },
  { re: /\bbed(?:room)?s?\b/i, name: 'Bedroom', kind: 'bedroom' },
  { re: /\b(common\s*bath(?:room)?|c\.?\s*bath|bath(?:room)?|wc|toilet|lavatory|powder\s*room)\b/i, name: 'Bathroom', kind: 'bathroom' },
  { re: /\b(walk[-\s]?in\s*(?:wardrobe|closet)|w\.?i\.?r\.?)\b/i, name: 'Walk-in wardrobe', kind: 'store' },
  { re: /\b(household\s*shelter|bomb\s*shelter|h\.?\s*s\.?)\b/i, name: 'Household shelter', kind: 'store' },
  { re: /\b(service\s*yard|yard|utility)\b/i, name: 'Service yard', kind: 'yard' },
  { re: /\b(kitchen|kit\.?|dry\s*kitchen|wet\s*kitchen)\b/i, name: 'Kitchen', kind: 'kitchen' },
  { re: /\bliving(?:\s*room)?\b/i, name: 'Living room', kind: 'living' },
  { re: /\bdining(?:\s*room)?\b/i, name: 'Dining', kind: 'dining' },
  { re: /\b(store(?:\s*room)?)\b/i, name: 'Store', kind: 'store' },
  { re: /\b(balcony|bal\.?|planter)\b/i, name: 'Balcony', kind: 'balcony' },
  { re: /\b(study)\b/i, name: 'Study', kind: 'study' },
  { re: /\b(foyer|entrance)\b/i, name: 'Foyer', kind: 'foyer' },
  { re: /\b(corridor|hallway|passage)\b/i, name: 'Corridor', kind: 'corridor' },
]

const NUM = String.raw`(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)`
const X = String.raw`\s*[x×X*]\s*`
const SIZE_MM = new RegExp(`${NUM}\\s*(?:mm)?${X}${NUM}\\s*(?:mm)?`, 'i')
const SIZE_M = new RegExp(`${NUM}\\s*m${X}${NUM}\\s*m\\b`, 'i')
const SIZE_FT = /(\d{1,2})\s*['’]\s*-?\s*(\d{1,2})?\s*(?:["”])?\s*[x×X*]\s*(\d{1,2})\s*['’]\s*-?\s*(\d{1,2})?\s*(?:["”])?/
const AREA_M2 = new RegExp(`${NUM}\\s*(?:m²|m2|sqm|sq\\.?\\s*m(?:etres?|eters?)?)\\b`, 'i')
const AREA_FT2 = new RegExp(`${NUM}\\s*(?:ft²|ft2|sq\\.?\\s*ft|sqft|square\\s*feet|psf)\\b`, 'i')
const TOTAL = new RegExp(`(?:approx(?:imate)?\\.?|total|gross|nett?|strata)?\\s*(?:floor\\s*)?area[^0-9]{0,16}${NUM}\\s*(sqm|m²|m2|sq\\.?\\s*m|sq\\.?\\s*ft|sqft|ft²|ft2)`, 'i')
const CEILING = /\b(?:clg|ceiling)\.?\s*(?:ht|height|hgt)?\.?\s*[:=]?\s*(\d{4}|\d(?:\.\d{1,2})\s*m)\b/i

const num = (s: string) => Number(s.replace(/,/g, ''))
/** A pair of lengths in a text, in mm — the longer first; null when none (or not a room's size). */
export function readSize(text: string): { lengthMm: number; widthMm: number; text: string } | null {
  const ok = (a: number, b: number) => a >= 600 && b >= 600 && a <= 30_000 && b <= 30_000
  const out = (a: number, b: number, t: string) => ({ lengthMm: Math.round(Math.max(a, b)), widthMm: Math.round(Math.min(a, b)), text: t.trim() })
  const ft = SIZE_FT.exec(text)
  if (ft) { const a = num(ft[1]!) * 304.8 + num(ft[2] ?? '0') * 25.4, b = num(ft[3]!) * 304.8 + num(ft[4] ?? '0') * 25.4; if (ok(a, b)) return out(a, b, ft[0]) }
  const m = SIZE_M.exec(text)
  if (m) { const a = num(m[1]!) * 1000, b = num(m[2]!) * 1000; if (ok(a, b)) return out(a, b, m[0]) }
  const mm = SIZE_MM.exec(text)
  if (mm) {
    let a = num(mm[1]!), b = num(mm[2]!)
    if (a < 30 && b < 30) { a *= 1000; b *= 1000 }   // "3.3 x 4.0" with the m left off
    if (ok(a, b)) return out(a, b, mm[0])
  }
  return null
}
/** A room's printed area in m² — null when none. */
export function readArea(text: string): { m2: number; text: string } | null {
  if (TOTAL.test(text)) return null
  const a = AREA_M2.exec(text); if (a) { const v = num(a[1]!); if (v > 0.5 && v < 300) return { m2: v, text: a[0].trim() } }
  const f = AREA_FT2.exec(text); if (f) { const v = num(f[1]!) / FT2_PER_M2; if (v > 0.5 && v < 300) return { m2: v, text: f[0].trim() } }
  return null
}
function readLabel(text: string): { name: string; kind: RoomKind; at: number; len: number } | null {
  for (const l of LABELS) {
    const m = l.re.exec(text)
    if (!m) continue
    const name = l.n && m[1] ? `${l.name} ${m[1]}` : l.name
    return { name, kind: l.kind, at: m.index, len: m[0].length }
  }
  return null
}

/** Read a plan's words into its rooms, its total and its ceiling height. */
export function readPlan(lines: readonly PlanLine[]): PlanRead {
  const clean = lines.map((l) => ({ ...l, text: l.text.replace(/[\t\u00a0]/g, '  ').trim() })).filter((l) => l.text)   // wide gaps kept: they split a line's rooms
  let totalM2: number | null = null
  let ceilingMm: number | null = null
  type Tok = { i: number; kind: 'label' | 'size' | 'area'; label?: ReturnType<typeof readLabel>; size?: ReturnType<typeof readSize>; area?: ReturnType<typeof readArea>; taken?: boolean }
  const toks: Tok[] = []
  clean.forEach((l, i) => {
    const t = TOTAL.exec(l.text)
    if (t && totalM2 === null) { const v = num(t[1]!); totalM2 = /ft/i.test(t[2]!) ? v / FT2_PER_M2 : v }
    const c = CEILING.exec(l.text)
    if (c && ceilingMm === null) { const v = /m/i.test(c[1]!) ? Math.round(num(c[1]!.replace(/m/i, '')) * 1000) : num(c[1]!); if (v >= 2000 && v <= 10_000) ceilingMm = v }
    // a line may hold several rooms ("MBR 3300x4000   BEDROOM 2 3000x3300" — the PDF reader's wide gaps): read it in pieces
    for (const raw of l.text.split(/\s{2,}|\s\|\s/)) {
      const piece = raw.replace(/\s+/g, ' ').trim()
      if (!piece) continue
      if (TOTAL.test(piece) || CEILING.test(piece)) continue
      const label = readLabel(piece)
      const rest = label ? piece.slice(0, label.at) + ' ' + piece.slice(label.at + label.len) : piece
      const size = readSize(rest)
      const area = size ? null : readArea(rest)
      if (label) toks.push({ i, kind: 'label', label })
      if (size) toks.push({ i, kind: 'size', size, taken: false })
      if (area) toks.push({ i, kind: 'area', area, taken: false })
    }
  })
  const centre = (i: number) => { const b = clean[i]?.box; return b ? { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, h: Math.max(1, b.y1 - b.y0) } : null }
  const rooms: PlanRoom[] = []
  const labels = toks.filter((t) => t.kind === 'label')
  for (const lt of labels) {
    const figures = toks.filter((t) => (t.kind === 'size' || t.kind === 'area') && !t.taken)
    let best: Tok | null = null
    let bestD = Infinity
    const c0 = centre(lt.i)
    const at = toks.indexOf(lt)
    const nextLabel = toks.findIndex((t, k) => k > at && t.kind === 'label')
    for (const f of figures) {
      // on its own line: a figure after the label and before the next label wins; a line's last label may take one before it
      if (f.i === lt.i) {
        const k = toks.indexOf(f)
        const after = k > at && (nextLabel < 0 || k < nextLabel)
        const before = k < at && !toks.some((t, j) => t.kind === 'label' && j > at && t.i === lt.i)
        const d = after ? 0 : before ? 0.5 : Infinity
        if (d < bestD) { best = f; bestD = d }
        continue
      }
      const c1 = centre(f.i)
      if (c0 && c1) {
        const dy = c1.y - c0.y, dx = Math.abs(c1.x - c0.x)
        if (dy < -c0.h * 0.5 || dy > c0.h * 4 || dx > c0.h * 8) continue   // below or beside the label, close by
        const d = 1 + Math.hypot(dx, dy) / c0.h
        if (d < bestD) { best = f; bestD = d }
      } else if (f.i > lt.i && f.i - lt.i <= 2 && !labels.some((o) => o.i > lt.i && o.i <= f.i && o !== lt)) {
        const d = 1 + (f.i - lt.i)
        if (d < bestD) { best = f; bestD = d }
      }
    }
    if (best) best.taken = true
    rooms.push({
      name: lt.label!.name, kind: lt.label!.kind, label: clean[lt.i]!.text.replace(/\s+/g, ' '),
      lengthMm: best?.size?.lengthMm ?? null, widthMm: best?.size?.widthMm ?? null,
      floorM2: best?.size ? (best.size.lengthMm * best.size.widthMm) / 1_000_000 : best?.area?.m2 ?? null,
      sizeText: best?.size?.text ?? best?.area?.text ?? null,
    })
  }
  return { rooms: numbered(rooms), totalM2, ceilingMm }
}

/** The same name twice reads "Bedroom", "Bedroom 2"… ("Bathroom", "Bathroom 2"); a numbered one keeps its number. */
function numbered(rooms: PlanRoom[]): PlanRoom[] {
  const seen = new Map<string, number>()
  const taken = new Set(rooms.map((r) => r.name.toLowerCase()))
  return rooms.map((r) => {
    const k = r.name.toLowerCase()
    const n = (seen.get(k) ?? 0) + 1
    seen.set(k, n)
    if (n === 1) return r
    let i = n
    while (taken.has(`${k} ${i}`)) i++
    taken.add(`${k} ${i}`)
    return { ...r, name: `${r.name} ${i}` }
  })
}
