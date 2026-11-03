import { CATALOGUE, searchCatalogue, suggestMaterials, type CatalogueItem } from '@/lib/visualizer/catalogue'
import { DESIGN_STYLES, RENDERED_STYLES, styleByName, styleForLead, type DesignStyle } from '@/lib/visualizer/styles'

/*
 * (UAT round 2026-11-02, row 650 — Urban Home: "When they asked it to generate a moodboard, it returned only text, with no images or visual
 * layout, which isn't what a designer expects from a moodboard.") What a moodboard ask names, read by rule — the look (one of the AI
 * Visualizer's 25 styles, by its name, the lead form's words for it, or the materials and the warmth the words ask for), the room, and the
 * materials it names. Pure and client-safe: the answer (lib/maison-ai/answers/board.ts) builds the picture board from it, and the pure probe
 * reads it. A model plugged in at `readQuestion` (lib/maison-ai/answer.ts) would read the same three things.
 */

/** The sample rooms a board shows the look in (lib/visualizer/sample-rooms — the owner's photos, each made ahead in every look: 1.0's five, then
    the other 20 by the same engine restyle in the pending pass 2026-11-03, B-T1). */
export type BoardRoom = 'living-room' | 'bedroom' | 'kitchen'
export const BOARD_ROOM_NAME: Record<BoardRoom, string> = { 'living-room': 'Living room', bedroom: 'Bedroom', kitchen: 'Kitchen' }

const norm = (q: string) => ` ${q.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9'&\s-]/g, ' ').replace(/\s+/g, ' ').trim()} `
/** Other words a studio uses for a look — the lead form's (lib/visualizer/styles.ts `styleForLead`) and the short ones people type. */
const ALIASES: [RegExp, string][] = [
  [/ (boho|bohemian) /, 'Bohemian'], [/ scandi(navian)? /, 'Scandinavian'], [/ mid[- ]?century /, 'Mid-Century Modern'], [/ wabi[- ]?sabi /, 'Wabi-Sabi'],
  [/ (contemporary) /, 'Modern'], [/ (eclectic) /, 'Bohemian'], [/ (hollywood|glam) /, 'Hollywood Glam'], [/ art[- ]?deco /, 'Art Deco'],
  [/ hamptons? /, 'Hampton'], [/ (dubai|opulent) /, 'Dubai Luxury'], [/ japanese /, 'Japandi'],
]
/** A look the words name outright — its own name (the longest first: "Mid-Century Modern" before "Modern") or a word people use for it. */
export function styleNamed(question: string): DesignStyle | null {
  const q = norm(question)
  const byName = [...DESIGN_STYLES].sort((a, b) => b.name.length - a.name.length).find((s) => q.includes(` ${s.name.toLowerCase()} `))
  if (byName) return byName
  for (const [re, name] of ALIASES) if (re.test(q)) return styleByName(name)
  return null
}

/** Words that ask for a board, a room or nothing in particular — never a material. */
const NOT_MATERIAL = new Set(['show', 'me', 'make', 'create', 'give', 'find', 'pull', 'put', 'together', 'some', 'any', 'moodboard', 'mood', 'board', 'boards', 'moodboards',
  'finishes', 'finish', 'materials', 'material', 'colours', 'colour', 'colors', 'color', 'palette', 'palettes', 'swatches', 'swatch', 'textures', 'texture', 'look', 'looks',
  'style', 'styles', 'vibe', 'feel', 'inspiration', 'ideas', 'idea', 'for', 'the', 'and', 'with', 'room', 'rooms', 'living', 'bedroom', 'kitchen', 'home', 'flat', 'condo',
  'hdb', 'house', 'apartment', 'client', 'their', 'our', 'his', 'her', 'warm', 'cool', 'cold', 'dark', 'light', 'bright', 'what', 'which', 'how', 'can', 'you', 'please',
  'need', 'want', 'like', 'that', 'this', 'into', 'from', 'lounge', 'master', 'interior', 'design', 'designs', 'new', 'nice', 'good', 'best',
  /* the looks' other names (ALIASES) */ 'scandi', 'boho', 'japanese', 'contemporary', 'eclectic', 'glam', 'hollywood', 'dubai', 'opulent', 'mid', 'century', 'hamptons', 'deco'])
/** The materials the words name — each a word the Visualizer's catalogue knows ("wood", "marble", "terrazzo", "rattan", "brass"). */
export function materialWords(question: string): string[] {
  const words = norm(question).trim().split(' ').filter((w) => w.length >= 3 && !NOT_MATERIAL.has(w) && !DESIGN_STYLES.some((s) => s.name.toLowerCase().split(/[\s-]+/).includes(w)))
  return [...new Set(words)].filter((w) => searchCatalogue(w).length > 0).slice(0, 4)
}
/** The warmth the words ask for. */
export function warmthOf(question: string): 'warm' | 'cool' | null {
  const q = norm(question)
  return / (warm|cosy|cozy|earthy) /.test(q) ? 'warm' : / (cool|cold|crisp|icy) /.test(q) ? 'cool' : null
}
/** The room the words name, of the sample rooms. */
export function roomNamed(question: string): BoardRoom | null {
  const q = norm(question)
  if (/ (living|lounge|living room|hall) /.test(q)) return 'living-room'
  if (/ (bedroom|bed room|master|bedrooms) /.test(q)) return 'bedroom'
  if (/ (kitchen|kitchens|pantry) /.test(q)) return 'kitchen'
  return null
}

/** The look closest to what the words ask for — its tags the materials name (a material few looks name weighs more, up to 3), its warmth (2),
    1.0's five sample looks first on a tie (they had the only pictures until the pending pass 2026-11-03 made every look's; kept so an answer
    stays the one it was). Null when nothing in the words points at a look. */
export function styleForWords(materials: readonly string[], warmth: 'warm' | 'cool' | null): DesignStyle | null {
  if (!materials.length && !warmth) return null
  const hay = (s: DesignStyle) => `${s.affinities.tags.join(' ')} ${s.description.toLowerCase()}`
  /* a material few looks name says more than one many do: "concrete" is Industrial's, "white" is half the list's */
  const weight = (m: string) => Math.min(3, 6 / Math.max(1, DESIGN_STYLES.filter((s) => hay(s).includes(m)).length))
  const scored = DESIGN_STYLES.map((s, i) => {
    const tags = materials.filter((m) => hay(s).includes(m)).reduce((n, m) => n + weight(m), 0)
    const warm = warmth && s.colorTemperature === warmth ? 2 : 0
    return { s, score: tags + warm, rendered: (RENDERED_STYLES as readonly string[]).includes(s.name) ? 1 : 0, i }
  }).filter((x) => x.score >= 1)
  scored.sort((a, b) => b.score - a.score || b.rendered - a.rendered || a.i - b.i)
  return scored[0]?.s ?? null
}

/** What a moodboard ask names: the look (and whether it came from the words, the lead's own style, or the name), the room, the materials. */
export type BoardAsk = { style: DesignStyle | null; from: 'named' | 'words' | 'lead' | null; room: BoardRoom | null; materials: string[]; warmth: 'warm' | 'cool' | null }
export function readBoardAsk(question: string, leadStyle?: string | null): BoardAsk {
  const materials = materialWords(question), warmth = warmthOf(question), room = roomNamed(question)
  const named = styleNamed(question)
  if (named) return { style: named, from: 'named', room, materials, warmth }
  const byWords = styleForWords(materials, warmth)
  if (byWords) return { style: byWords, from: 'words', room, materials, warmth }
  const lead = styleForLead(leadStyle)
  if (lead) return { style: lead, from: 'lead', room, materials, warmth }
  return { style: null, from: null, room, materials, warmth }
}

/** The surfaces a board shows a look on — a floor, the walls, the joinery, a counter, a splashback, the sofa's fabric. */
const BOARD_SURFACES = ['Floor', 'Walls', 'Cabinets', 'Countertop', 'Backsplash', 'Sofa'] as const
/** The catalogue's finishes for a board: the materials the words name (in the look's order, the warmth's family), else the look's own pick for
    each surface — six at most, one of a kind each. */
export function boardFinishes(ask: Pick<BoardAsk, 'style' | 'materials' | 'warmth'>, limit = 6): CatalogueItem[] {
  const out: CatalogueItem[] = []
  const add = (c: CatalogueItem | undefined) => { if (c && !out.some((x) => x.id === c.id) && out.filter((x) => x.category === c.category).length < 2) out.push(c) }
  if (ask.materials.length) {
    const fit = (c: CatalogueItem) => (ask.style ? ask.style.affinities.tags.filter((t) => c.tags.includes(t)).length * 3 + (ask.style.affinities.finishes.includes(c.finish) ? 2 : 0) + (ask.style.affinities.colorFamilies.includes(c.colorFamily) ? 1 : 0) : 0)
    const hay = (c: CatalogueItem) => `${c.name} ${c.category} ${c.subcategory} ${c.description} ${c.tags.join(' ')}`.toLowerCase()
    const warm = (c: CatalogueItem) => !ask.warmth || c.colorFamily === ask.warmth || c.colorFamily === 'neutral'
    /* every word named ("white marble"), else any of them */
    const all = CATALOGUE.filter((c) => warm(c) && ask.materials.every((w) => hay(c).includes(w)))
    const hits = (all.length >= 3 ? all : CATALOGUE.filter((c) => warm(c) && ask.materials.some((w) => hay(c).includes(w))))
      .map((c, i) => ({ c, f: fit(c), i })).sort((a, b) => b.f - a.f || a.i - b.i)
    for (const h of hits) { add(h.c); if (out.length >= limit) break }
  }
  if (ask.style && out.length < limit) for (const s of BOARD_SURFACES) { add(suggestMaterials(s, ask.style.name, 1)[0]); if (out.length >= limit) break }
  return out.slice(0, limit)
}

const rgb = (hex: string) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const }
/** 0 … 1: how close a colour sits to the nearest colour of a palette. */
export function nearPalette(hex: string, palette: readonly string[]): number {
  if (!/^#[0-9a-f]{6}$/i.test(hex) || !palette.length) return 0
  const c = rgb(hex)
  let min = Infinity
  for (const p of palette) { if (!/^#[0-9a-f]{6}$/i.test(p)) continue; const q = rgb(p); min = Math.min(min, Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2])) }
  return min === Infinity ? 0 : Math.max(0, 1 - min / 441.673)
}
/** The studio's own materials that belong on the board: those the words name, else those closest to the look's palette — three at most. */
export function ownForBoard<T extends { name: string; category: string; hex: string }>(own: readonly T[], ask: Pick<BoardAsk, 'style' | 'materials'>, limit = 3): T[] {
  if (ask.materials.length) {
    const named = own.filter((m) => ask.materials.some((w) => `${m.name} ${m.category}`.toLowerCase().includes(w)))
    if (named.length) return named.slice(0, limit)
  }
  if (!ask.style) return []
  return own.map((m) => ({ m, near: nearPalette(m.hex, ask.style!.colorPalette) })).filter((x) => x.near >= 0.82).sort((a, b) => b.near - a.near).slice(0, limit).map((x) => x.m)
}

/** The board's name as the file Save to Files keeps — "Moodboard — Japandi living room.jpg". */
export function boardFileName(title: string, ext = 'jpg'): string {
  return `Moodboard — ${title.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Maison AI'}.${ext}`
}
/** The words as a title — "warm wood finishes" → "Warm wood finishes". */
export const sentence = (words: string) => { const t = words.replace(/\s+/g, ' ').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : t }
