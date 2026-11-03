/*
 * 1.0's 3D-planner furniture, ported into 2.0's planner catalogue as DATA: writes lib/planner/catalogue-v1.ts (`V1_PIECES` · `V1_SAME_AS`).
 *
 * It reads 1.0's `src/data/floor-plan-furniture.ts` from the branch `origin/deployment/qanvast` of the 1.0 repo READ-ONLY (`git show` — no
 * checkout, fetch, install or edit there), transpiles it with this repo's `typescript` (CommonJS) and evaluates it in a `vm` context to get
 * `FURNITURE_CATALOG`, then maps every piece through the tables below. 1.0's GLB models (`modelUrl`) are deliberately not ported.
 *
 *   npx tsx scripts/planner/v1-furniture.mts            (1.0's repo: $V1_REPO, else ../qanvast-id-tool beside this checkout)
 *
 * Regenerate, never edit the output by hand. Deterministic: the same 1.0 file always writes the same output.
 */
import { execSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'
import { CATALOGUE, type CatalogueItem, type Group } from '../../lib/planner/catalogue.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const V1_REPO = process.env.V1_REPO ?? path.resolve(ROOT, '..', 'qanvast-id-tool')
const BRANCH = 'origin/deployment/qanvast'
const FILE = 'src/data/floor-plan-furniture.ts'
const OUT = path.join(ROOT, 'lib', 'planner', 'catalogue-v1.ts')

/* the two shapes 2.0 does not draw yet: the integrator adds them */
type Shape = CatalogueItem['shape'] | 'figure' | 'stairs'
type V1Group = Group | 'lighting' | 'outdoor'
type V1Piece = { id: string; name: string; category: string; dimensions: [number, number, number]; geometryType: string
  geometryConfig?: Record<string, unknown>; defaultColor: string; mountType?: 'floor' | 'ceiling' | 'wall'; attachmentSurface?: 'floor' | 'wall' | 'ceiling'
  verticalOffset?: number; isCustom?: boolean }
type Out = { key: string; name: string; group: V1Group; shape: Shape; w: number; d: number; h: number; color: string
  loose?: boolean; ceiling?: boolean; lift?: number; words?: string }

/* ── 1 · pieces 2.0 already has (rule 7) ───────────────────────────────────────────────────────────────────────────────────────────────
 * Only a true equivalent: the same kind of thing, which 2.0 already names (its name or its words), at roughly the same size. A named variant
 * (4-seater, compact, round, glass, modern, wide, tall…) is a new piece. 1.0's dining sets measure their chairs' room too, so they run wider. */
const SAME_AS: Record<string, string> = {
  'sofa-3-seater': 'sofa-3', 'sofa-2-seater': 'sofa-2', 'sofa-l-shaped': 'sofa-l', 'armchair': 'armchair',
  'dining-chair': 'dining-chair', 'office-chair': 'office-chair',
  'dining-table-6': 'dining-table',            // 160 × 90 × 75, the same table
  'coffee-table-rect': 'coffee-table', 'side-table': 'side-table', 'console-table': 'console',
  'study-desk': 'desk',                        // 2.0's desk: "study table work"
  'bedside-table': 'bedside', 'nightstand': 'bedside', // 2.0's bedside: "nightstand"
  'dressing-table': 'dresser',                 // 2.0's dresser: "vanity dressing table"
  'kitchen-island': 'island', 'kitchen-counter': 'counter',
  'dining-set-4': 'dining-4', 'dining-set-6': 'dining-6', 'dining-set-round-4': 'round-4',
  'wardrobe-2-door': 'wardrobe-2', 'wardrobe-3-door': 'wardrobe-3',
  'tv-console': 'tv-console', 'bookshelf-single': 'bookshelf', 'shoe-cabinet': 'shoe-cabinet', 'sideboard': 'sideboard',
  'pantry-cabinet-tall': 'tall-unit',          // 2.0's tall unit: "oven pantry larder"
  'filing-cabinet-2': 'drawers',               // 2.0's drawer cabinet: "filing pedestal", 45 × 55 × 70
  'bed-single': 'bed-single', 'bed-super-single': 'bed-ss', 'bed-queen': 'bed-queen', 'bed-king': 'bed-king',
  'toilet-bowl': 'toilet', 'vanity-cabinet': 'vanity', // 80 × 50 × 85, the same piece
  'shower-partition': 'shower', 'corner-shower': 'shower', 'shower-enclosure-square': 'shower', // all 90 × 90 × 200
  'bathtub': 'bathtub', 'refrigerator': 'fridge', 'washing-machine': 'washer',
  'area-rug': 'rug', 'floor-lamp': 'floor-lamp', 'potted-plant': 'plant', 'pendant-light-single': 'pendant',
}

/* ── 2 · the group (rule 5) ──────────────────────────────────────────────────────────────────────────────────────────────────────────
 * First by 1.0's category, then the id's own exceptions, then the first keyword rule that matches "<id> <name>", then the category's fallback. */
const GROUP_BY_CATEGORY: Record<string, V1Group> = { 'Lighting': 'lighting', 'Outdoor': 'outdoor', 'Human Figures': 'decor', 'Beds': 'bedroom' }
const GROUP_BY_ID: Record<string, V1Group> = {
  'stool-step': 'decor', 'plant-stand': 'decor',               // a step stool goes anywhere
  'bench-entryway': 'decor',           // the entrance, beside 2.0's shoe cabinet and console
  'shoe-rack-bench': 'decor', 'console-table-narrow': 'decor',
  'bedside-lamp-table': 'bedroom',     // a table, not a lamp
  'stool-vanity': 'bedroom',           // sits at a dressing table
  'kitchen-sink': 'kitchen', 'service-yard-sink': 'kitchen', 'laundry-tub': 'kitchen', // the service yard sits with the washer
  'laundry-basket': 'decor', 'storage-bench': 'living', 'prayer-altar': 'living',
  'water-heater-tank': 'bathroom', 'smart-home-hub': 'decor',
}
/** the building's own parts (1.0 files them under Storage and Fixtures): doors, partitions, columns, beams, stairs */
const STRUCTURE = /^(door-(?!mat)|partition|column|ceiling-beam|bomb-shelter|staircase)/
const GROUP_RULES: [RegExp, V1Group][] = [
  [STRUCTURE, 'decor'],
  [/\blamp\b|sconce/, 'lighting'],
  [/outdoor|garden|patio/, 'outdoor'],
  [/broom|utility-cabinet|pantry|pull-out-basket|ironing|drying-rack|washing-machine|washer|dryer/, 'kitchen'], // the service yard sits with the washer
  [/toilet|bidet|urinal|basin|shower|bathroom|bathtub|soaking|towel|soap|grab-bar|medicine|vanity-mirror|vanity-with-mirror|water-heater|floor-trap|exhaust|laundry-hamper/, 'bathroom'],
  [/kitchen|fridge|refrigerator|freezer|cooler|hob|oven|microwave|fryer|rice-cooker|kettle|coffee-machine|blender|mixer|bread|dishwasher|range-hood|garbage|water-dispenser/, 'kitchen'],
  [/dining|\bbar-|buffet|sideboard|wine-rack|chair-folding|chair-stackable|chair-high-child|stool-counter|folding-table/, 'dining'],
  [/wardrobe|nightstand|bedside|drawers|dressing|closet|toy-chest|under-bed|changing-table/, 'bedroom'],
  [/desk|office|gaming|filing|monitor|printer|workbench|laptop|kids-table|craft|cable-tray|footrest/, 'study'],
  [/sofa|loveseat|chaise|recliner|armchair|lounge|chair|ottoman|pouf|bean-bag|coffee-table|nesting|side-table|\btv\b|tv-|media|bookshelf|shelving|shelf-unit|display|speaker|soundbar|playstation|cushion|piano|window-seat|room-divider-shelf|pooja/, 'living'],
]
const GROUP_FALLBACK: Record<string, V1Group> = { Seating: 'living', Tables: 'living', Storage: 'decor', Fixtures: 'bathroom', Appliances: 'decor', Decor: 'decor' }

/* ── 3 · the shape (rule 6) ──────────────────────────────────────────────────────────────────────────────────────────────────────────
 * The 2.0 shape that DRAWS closest (components/planner/scene/build.ts · plan-drawing.tsx), by geometryType, geometryConfig and name. */
const SHAPE_BY_ID: Record<string, Shape> = {
  'futon-folded': 'sofa',                  // folded, it is a low couch
  'mattress-floor-queen': 'bed', 'mattress-floor-single': 'bed',
  'murphy-bed-folded': 'wardrobe',         // folded into its cabinet
  'lounge-chair-outdoor': 'bench',         // a sun lounger: a long low slab (2.0's armchair draws its arms 62 cm high)
  'desk-hutch': 'shelf',                   // open shelves over a desk
  'planter-box': 'plant', 'patio-umbrella': 'lamp', // a pole and a wide canopy: 2.0's lamp draws exactly that
  'coat-rack': 'lamp',                     // 1.0 draws it as a floor lamp: a pole on a base
  'bbq-grill': 'counter',                  // a cabinet with the grill on its top
  'laundry-tub': 'bath', 'kitchen-sink': 'bath', 'kitchen-sink-double': 'bath', 'kitchen-sink-large': 'bath', // a basin with water from above
  'floor-trap': 'rug',                     // flat on the floor
  'drying-rack-freestanding': 'shelf',
  'dressing-table-with-mirror': 'dresser', // 2.0's dresser carries its mirror
  'bar-counter': 'island', 'kitchen-prep-counter': 'island', 'kitchen-prep-counter-long': 'island', // a worktop without a hob
  'kitchen-stove-hob': 'counter', 'induction-hob-2-zone': 'counter', 'induction-hob-3-zone': 'counter', // 2.0's counter draws the hob
  'shower-bench': 'bench', 'hot-tub': 'bath', 'column-round-20': 'tall',
  'urinal': 'toilet',
}
const has = (c: V1Piece, re: RegExp) => re.test(`${c.id} ${c.name}`.toLowerCase())
const cfg = (c: V1Piece, k: string) => c.geometryConfig?.[k]
const mountOf = (c: V1Piece) => c.attachmentSurface ?? c.mountType ?? 'floor'
const wardrobeKind = (c: V1Piece) => c.geometryType === 'wardrobe'
const SHAPE_RULES: [(c: V1Piece) => boolean, Shape][] = [
  [(c) => cfg(c, 'type') === 'human-reference', 'figure'],
  [(c) => c.geometryType === 'staircase', 'stairs'],
  /* lights: a linear one is a box, a round one hangs (2.0's pendant: the only shape drawn at the ceiling today) */
  [(c) => c.geometryType === 'light-source' && (mountOf(c) === 'wall' || has(c, /track|strip|cove/)), 'cabinet'],
  [(c) => c.geometryType === 'light-source', 'pendant'],
  /* flat wall things are a plain box (mirrors, frames, wall TVs, wall shelves, aircons, clocks, curtains, wall cabinets…) */
  [(c) => mountOf(c) === 'wall', 'cabinet'],
  [(c) => cfg(c, 'type') === 'potted-plant', 'plant'],
  [(c) => mountOf(c) === 'ceiling', 'cabinet'],
  /* sofas */
  [(c) => c.geometryType === 'sofa' && !!cfg(c, 'lShape'), 'lsofa'],
  [(c) => c.geometryType === 'sofa' && c.dimensions[0] < 1, 'armchair'], // one seat: a chaise, a recliner
  [(c) => c.geometryType === 'sofa', 'sofa'],
  /* chairs */
  [(c) => c.geometryType === 'chair' && cfg(c, 'chairStyle') === 'office', 'officeChair'],
  [(c) => c.geometryType === 'chair' && has(c, /ottoman|pouf|bean-bag/), 'cabinet'], // a solid upholstered block
  [(c) => c.geometryType === 'chair' && has(c, /bench/), 'bench'],
  [(c) => c.geometryType === 'chair' && (cfg(c, 'chairStyle') === 'accent' || has(c, /lounge|rocking|egg/)), 'armchair'],
  [(c) => c.geometryType === 'chair', 'chair'], // dining, stools, folding, stackable, a high chair
  [(c) => c.geometryType === 'bed', 'bed'],
  /* tables */
  [(c) => c.geometryType === 'table' && cfg(c, 'comboChairs') === 1, 'desk'],
  [(c) => c.geometryType === 'table' && !!cfg(c, 'comboChairs') && !!cfg(c, 'round'), 'roundSet'],
  [(c) => (c.geometryType === 'table' && !!cfg(c, 'comboChairs')) || has(c, /dining-set/), 'diningSet'],
  [(c) => c.geometryType === 'table' && has(c, /desk/), 'desk'],
  [(c) => c.geometryType === 'table' && has(c, /coffee/), 'lowTable'],
  [(c) => c.geometryType === 'table', 'table'],
  /* the wardrobe builder: wardrobes, doors, partitions, columns, cabinets */
  [(c) => has(c, /column/), 'tall'],                                         // a column's X on the plan
  [(c) => wardrobeKind(c) && has(c, /wardrobe|linen-closet/), 'wardrobe'],
  [(c) => wardrobeKind(c) && Number(cfg(c, 'doorCount') ?? 1) >= 2, 'wardrobe'], // leaves drawn as panels
  [(c) => wardrobeKind(c) && /^(door-|partition|bomb-shelter|pet-gate)/.test(c.id), 'cabinet'], // one slab
  [(c) => wardrobeKind(c) && has(c, /bookshelf|shelving|shelf-unit|shelf-divider|display|wine-rack|shoe-rack-tall|room-divider-shelf/), 'shelf'],
  [(c) => wardrobeKind(c) && has(c, /media-unit|tv-console/), 'tv'],
  [(c) => wardrobeKind(c) && has(c, /pantry-cabinet-tall|pullout-pantry|utility-cabinet|broom/), 'tall'],
  [(c) => wardrobeKind(c) && has(c, /kitchen-cabinet|carousel/), 'counter'], // base cabinets with a worktop
  [(c) => wardrobeKind(c), 'cabinet'],
  /* fixtures */
  [(c) => String(cfg(c, 'type') ?? '').startsWith('toilet') || cfg(c, 'type') === 'bidet', 'toilet'],
  [(c) => String(cfg(c, 'type') ?? '').startsWith('basin') || has(c, /vanity-with-mirror/), 'vanity'],
  [(c) => String(cfg(c, 'type') ?? '').startsWith('shower'), 'shower'],
  [(c) => cfg(c, 'type') === 'bathtub', 'bath'],
  /* appliances */
  [(c) => String(cfg(c, 'type') ?? '').startsWith('fridge') || has(c, /refrigerator|wine-cooler|freezer/), 'fridge'],
  [(c) => has(c, /(^|[\s-])washer|dryer/), 'washer'], // not a dishwasher
  [(c) => cfg(c, 'type') === 'tv-standing', 'tv'],
  /* decor */
  [(c) => cfg(c, 'type') === 'rug', 'rug'],
  [(c) => cfg(c, 'type') === 'floor-lamp', 'lamp'],
  [() => true, 'cabinet'], // every other box: small appliances, speakers, vases, ottomans, mirrors on the floor…
]

/* ── 4 · ceiling and wall (rules 8 · 9) ──────────────────────────────────────────────────────────────────────────────────────────────
 * 1.0 keeps a wall piece's height in its position's y. Its wall builders (DecorGeometry, ApplianceGeometry) draw the piece CENTRED on that
 * y, its placement and drag clamp y to [h/2, wall − h/2], and auto-arrange calls it the "eye-level center" — so `geometryConfig.mountHeight`
 * (metres; the ghost's and the photo import's fallback is 1.5) is the piece's centre: underside = mountHeight − h/2, never below the floor.
 * No 1.0 piece carries `verticalOffset` (it is set only on custom AI pieces). Where 1.0 gives no mountHeight, the kind's usual underside: */
const LIFT_DEFAULT_CM: [RegExp, number][] = [
  [/kitchen-cabinet-upper|kitchen-open-shelf/, 150],   // over a 90 counter, 60 clear
  [/under-cabinet-light/, 147],                       // under that cabinet
  [/range-hood-wall/, 160],                           // 70 over the hob
  [/kitchen-backsplash/, 90],                         // from the worktop up
  [/tv-wall/, 100],                                   // a wall TV
  [/vanity-light-bar/, 190],                          // over the mirror
  [/mirror|medicine-cabinet|bathroom-shelf/, 120],     // over a basin
  [/air-conditioner-wall/, 220],                      // high on the wall
  [/exhaust-fan/, 200],
  [/water-heater-instant/, 150],
  [/heated-towel-rail|bidet-spray/, 50],
  [/towel-rack/, 110],
  [/rain-shower-panel/, 80],                          // a column panel, its top at 200
  [/shower-head-handheld/, 120],                      // on its rail, the top at 180
  [/shower-niche|soap-dispenser/, 100],
  [/toilet-paper-holder/, 65],
  [/grab-bar/, 85],
  [/urinal/, 30],
  [/desk-hutch/, 110],                                // over a 75 desk
  [/pooja-shelf-wall/, 150],
  [/closet-rod/, 170],
  [/curtain-sheer|curtain-blackout/, 0],              // floor-length, as 1.0's own floor-length curtain (mountHeight 0)
  [/roller-blind/, 70],                               // window dressings' tops at 220
  [/venetian-blind/, 100],
]
/* 1.0's mountHeight read as a centre gives one wrong answer: its short curtain (mountHeight 1, 120 tall) would hang 40–160. 1.0's elevation
 * reads the same number as the underside, which hangs it 100–220 like the blinds. */
const LIFT_FIX_CM: Record<string, number> = { 'curtain-short': 100 }

/* ── 5 · loose (2.0's `loose`: never counted in an overlap) ──────────────────────────────────────────────────────────────────────────
 * Besides every ceiling and wall piece (rules 8 · 9) and every rug-shaped one (2.0's rug is loose), the pieces 1.0's overlap check lets sit
 * ON or UNDER another (src/data/furniture-relationships.ts: on-top, layered-below, countertop-integrated). */
const LOOSE_IDS = new Set(['table-lamp', 'desk-lamp', 'indoor-plant-small', 'vase-tall', 'vase-wide', 'candle-holder', 'decorative-tray',
  'cushion', 'throw-blanket', 'under-bed-storage', 'soundbar', 'shoe-tray', 'kitchen-stove-hob', 'kitchen-sink', 'kitchen-sink-double', 'kitchen-sink-large',
  'induction-hob-2-zone', 'induction-hob-3-zone']) // 1.0's rule names 'kitchen-cooktop', which no piece carries: its induction hobs sit in the counter too

/* ── 6 · words (rule 10): 1.0's category in plain words, then the name's synonyms; never a word the name or the group already has ── */
const CATEGORY_WORDS: Record<string, string> = {
  Seating: 'seating seat', Tables: 'table', Storage: 'storage', Beds: 'bed', Fixtures: 'fixture fitting', Appliances: 'appliance',
  Lighting: 'lighting light', Decor: 'decor decoration', 'Human Figures': 'person people figure scale', Outdoor: 'outdoor',
}
const STRUCTURE_WORDS = 'structure building'   // for STRUCTURE, in place of 1.0's Storage / Fixtures
const SYNONYMS: [RegExp, string][] = [
  [/sofa|loveseat|sectional/, 'couch settee'], [/chaise/, 'daybed sofa'], [/recliner/, 'armchair lounge'], [/armchair|accent|wingback|tub-chair|chair-tub/, 'lounge'],
  [/ottoman/, 'footstool pouf'], [/pouf/, 'footstool ottoman'], [/bean-bag/, 'beanbag'], [/stool/, 'seat'], [/(^|[\s-])bench/, 'seat'],
  [/coffee-table/, 'centre center'], [/side-table|nesting/, 'end table'], [/console/, 'entrance hall'], [/desk/, 'work'],
  [/wardrobe|closet/, 'closet cupboard'], [/nightstand|bedside/, 'nightstand bedside'], [/drawers/, 'dresser'], [/sideboard|buffet/, 'credenza buffet sideboard'],
  [/display-cabinet/, 'showcase vitrine'], [/media-unit/, 'tv console television'], [/^(?!.*speaker).*shelf/, 'shelves'], [/^(?!.*speaker).*(bookshelf|cube-shelving|open-shelf-unit)/, 'bookcase'],
  [/pantry/, 'larder'], [/filing/, 'office'], [/kitchen-cabinet|carousel/, 'cupboard carpentry'], [/shoe/, 'entrance foyer'],
  [/\btv\b|tv-/, 'television'], [/refrigerator|fridge|freezer|cooler/, 'fridge refrigerator'], [/hob|stove/, 'cooktop stove'], [/oven/, 'cooker'],
  [/sink|basin/, 'sink basin'], [/toilet|bidet|urinal/, 'wc'], [/bathtub|soaking-tub|hot-tub|laundry-tub/, 'bath'], [/shower/, 'bathroom'],
  [/air-conditioner|aircon/, 'ac aircon'], [/range-hood/, 'cooker hood extractor'], [/(^|[\s-])washer|washing|dryer|drying|laundry/, 'laundry'],
  [/rug|mat\b/, 'carpet mat'], [/plant|planter/, 'greenery pot'], [/lamp|sconce/, 'light'], [/pendant|chandelier/, 'ceiling light'],
  [/downlight/, 'recessed spotlight'], [/spot-light/, 'spotlight'], [/track-light/, 'spotlight'], [/mirror/, 'looking glass'], [/curtain/, 'drapes window'], [/blind/, 'shade window'],
  [/partition|room-divider/, 'divider screen'], [/^door-(?!mat)/, 'doorway'], [/column/, 'pillar'], [/beam/, 'ceiling'], [/staircase/, 'stairs steps'], [/murphy/, 'wall foldaway'],
  [/crib|bassinet|cradle|toddler|changing/, 'baby cot'], [/bunk|loft|kids|toy/, 'children'], [/monitor/, 'screen display'],
  [/speaker|soundbar/, 'audio'], [/playstation/, 'console games gaming'], [/printer/, 'office'], [/prayer|pooja|altar/, 'altar shrine'],
  [/bomb-shelter/, 'household shelter'], [/pet-|dog|cat\b|litter/, 'pet animal'], [/wheelchair|walker|elderly/, 'accessibility senior'],
  [/baby|infant|child|kid/, 'children'], [/bbq|grill/, 'barbecue'], [/umbrella/, 'parasol shade'], [/hot-tub/, 'jacuzzi spa'], [/lounge-chair-outdoor/, 'sun lounger sunbed'],
  [/picture-frame|wall-art|photo-gallery/, 'picture painting art'], [/clock/, 'time'], [/vase|sculpture|candle|decorative-tray/, 'ornament'], [/(^|[\s-])fan\b/, 'ventilation'],
]

/* ── 7 · the name (rule 2): sentence case in 1.0's own words; "(x)" becomes ", x" ──────────────────────────────────────────────────── */
const KEEP_UPPER = new Set(['TV', 'LED', 'HDB', 'BTO', 'AC', 'DB', 'USB', 'BBQ'])
const KEEP_AS_IS = new Set(['PlayStation', 'French', 'Japanese', 'Eames', 'Murphy'])
function sentenceCase(name: string): string {
  const s = name.replace(/\s*\(([^)]*)\)/g, ', $1').replace(/\s+/g, ' ').trim()
  const words = s.split(' ').map((word, i) => {
    const lead = word.match(/^[^A-Za-z0-9]*/)?.[0] ?? '', tail = word.match(/[^A-Za-z0-9"]*$/)?.[0] ?? ''
    if (!/[A-Za-z0-9]/.test(word)) return word // "/" and "+" stay as they are
    const core = word.slice(lead.length, word.length - tail.length)
    if (KEEP_AS_IS.has(core) || KEEP_UPPER.has(core)) return word
    const parts = core.split('-').map((p, j, all) => {
      if (KEEP_AS_IS.has(p)) return p
      if (KEEP_UPPER.has(p.toUpperCase()) && p === p.toUpperCase() && p.length > 1) return p
      if (/^[LU]$/i.test(p) && j < all.length - 1 && /^shape/i.test(all[j + 1] ?? '')) return p.toUpperCase() // L-shaped, U-shaped
      return p.toLowerCase()
    })
    let out = parts.join('-')
    if (i === 0) out = out.charAt(0).toUpperCase() + out.slice(1)
    return lead + out + tail
  })
  /* (the integrator, card c24-8's drawn names) a trailing qualifier after the thing reads as 2.0's own names do ("Wardrobe, 2 doors"): "Coffee
     Table Round" → "Coffee table, round", "Sectional Sofa 5-Seater" → "Sectional sofa, 5-seater" — 1.0's words, 2.0's comma */
  const out = words.join(' ')
  return out.includes(',') ? out : out.replace(/ (round|oval|square|rectangular|single|\d+-seater)$/, ', $1')
}

/* ── 8 · colour (rule 4) ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const NAMED: Record<string, string> = { white: '#FFFFFF', black: '#000000', grey: '#808080', gray: '#808080', silver: '#C0C0C0', gold: '#FFD700', brown: '#8B4513', beige: '#F5F5DC', red: '#FF0000', green: '#008000', blue: '#0000FF' }
function hex(c: string): string {
  const v = (NAMED[c.toLowerCase()] ?? c).trim().replace(/^#/, '')
  const six = v.length === 3 ? v.split('').map((x) => x + x).join('') : v
  if (!/^[0-9a-fA-F]{6}$/.test(six)) throw new Error(`Unreadable colour ${c}`)
  return `#${six.toUpperCase()}`
}

/* ── the run ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const git = (args: string) => execSync(`git -C ${JSON.stringify(V1_REPO)} ${args}`, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
const source = git(`show ${BRANCH}:${FILE}`)
const blob = git(`rev-parse ${BRANCH}:${FILE}`).trim().slice(0, 12)
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
const mod: { exports: Record<string, unknown> } = { exports: {} }
vm.runInNewContext(js, { module: mod, exports: mod.exports, require: () => { throw new Error('1.0’s furniture file imports nothing') } })
const V1 = mod.exports.FURNITURE_CATALOG as V1Piece[]
if (!Array.isArray(V1) || !V1.length) throw new Error('FURNITURE_CATALOG not found')

const TWO_KEYS = new Set(CATALOGUE.map((c) => c.key))
for (const [id, key] of Object.entries(SAME_AS)) {
  if (!TWO_KEYS.has(key)) throw new Error(`SAME_AS ${id} → ${key}: not a 2.0 key`)
  if (!V1.some((c) => c.id === id)) throw new Error(`SAME_AS ${id}: not a 1.0 id`)
}

const seen = new Set<string>(), duplicated: string[] = [], skippedCustom: string[] = []
const pieces: Out[] = [], sameAs: [string, string][] = []
const used = new Set<string>()
for (const c of V1) {
  if (seen.has(c.id)) { duplicated.push(c.id); continue }
  seen.add(c.id)
  if (c.isCustom) { skippedCustom.push(c.id); continue }
  const same = SAME_AS[c.id]
  if (same) { sameAs.push([c.id, same]); continue }

  const name = sentenceCase(c.name)
  const hay = `${c.id} ${c.name}`.toLowerCase()
  const group = GROUP_BY_CATEGORY[c.category] ?? GROUP_BY_ID[c.id] ?? GROUP_RULES.find(([re]) => re.test(hay))?.[1] ?? GROUP_FALLBACK[c.category]
  if (!group) throw new Error(`No group for ${c.id} (${c.category})`)
  const shape = SHAPE_BY_ID[c.id] ?? SHAPE_RULES.find(([test]) => test(c))![1]
  const [mw, mh, md] = c.dimensions
  const cm = (m: number) => Math.max(1, Math.round(m * 100))
  const w = cm(mw), h = cm(mh), d = cm(md)

  const mount = mountOf(c)
  const piece: Out = { key: TWO_KEYS.has(c.id) ? `v1-${c.id}` : c.id, name, group, shape, w, d, h, color: hex(c.defaultColor) }
  if (used.has(piece.key)) throw new Error(`Key ${piece.key} twice`)
  used.add(piece.key)
  if (mount === 'ceiling') { piece.loose = true; piece.ceiling = true }
  if (mount === 'wall') {
    piece.loose = true
    const mountHeight = cfg(c, 'mountHeight')
    const fromV1 = typeof c.verticalOffset === 'number' ? Math.round(c.verticalOffset * 100)
      : typeof mountHeight === 'number' ? Math.max(0, Math.round(Math.round(mountHeight * 100) - h / 2)) : null
    const lift = LIFT_FIX_CM[c.id] ?? fromV1 ?? LIFT_DEFAULT_CM.find(([re]) => re.test(c.id))?.[1]
    if (lift == null) throw new Error(`No lift for the wall piece ${c.id}`)
    piece.lift = lift
  }
  if (shape === 'rug' || LOOSE_IDS.has(c.id)) piece.loose = true

  const taken = new Set([...name.toLowerCase().split(/[^a-z0-9]+/), group])
  const words: string[] = []
  for (const wd of `${STRUCTURE.test(c.id) ? STRUCTURE_WORDS : CATEGORY_WORDS[c.category] ?? ''} ${SYNONYMS.filter(([re]) => re.test(hay)).map(([, s]) => s).join(' ')}`.split(/\s+/)) {
    if (wd && !taken.has(wd) && !words.includes(wd)) words.push(wd)
  }
  if (words.length) piece.words = words.join(' ')
  pieces.push(piece)
}

/* ── write ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const ORDER: V1Group[] = ['living', 'dining', 'bedroom', 'study', 'kitchen', 'bathroom', 'decor', 'lighting', 'outdoor']
const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
const line = (p: Out) => {
  const f = [`key: ${q(p.key)}`, `name: ${q(p.name)}`, `group: ${q(p.group)}`, `shape: ${q(p.shape)}`, `w: ${p.w}`, `d: ${p.d}`, `h: ${p.h}`, `color: ${q(p.color)}`]
  if (p.loose) f.push('loose: true')
  if (p.ceiling) f.push('ceiling: true')
  if (p.lift != null) f.push(`lift: ${p.lift}`)
  if (p.words) f.push(`words: ${q(p.words)}`)
  return `  { ${f.join(', ')} },`
}
const byGroup = ORDER.map((g) => pieces.filter((p) => p.group === g)).filter((list) => list.length)
const counts = ORDER.map((g) => `${g} ${pieces.filter((p) => p.group === g).length}`).join(' · ')
const text = `/*
 * GENERATED by scripts/planner/v1-furniture.mts — regenerate, never edit by hand.
 *
 * 1.0's 3D-planner furniture catalogue, as data for 2.0's planner: \`FURNITURE_CATALOG\` in 1.0's ${FILE} on ${BRANCH.replace('origin/', '')}
 * as of 30 Oct 2026 (the same file on deployment/plg; blob ${blob}). ${V1.length} pieces in 1.0: ${pieces.length} here, ${sameAs.length} that 2.0's
 * catalogue already has (\`V1_SAME_AS\`, 1.0 id → 2.0 key), ${duplicated.length} duplicated ids, ${skippedCustom.length} custom pieces skipped.
 * By group: ${counts}.
 * Sizes in whole centimetres (1.0 keeps metres, [width, height, depth]); \`lift\` = centimetres from the floor to a wall piece's underside.
 * 1.0's model files (\`modelUrl\`, ~330 GLB files, 113 MB) are deliberately NOT ported: a later step loads them from storage.
 */
import type { CatalogueItem } from './catalogue'

export const V1_PIECES: CatalogueItem[] = [
${byGroup.map((list) => list.map(line).join('\n')).join('\n\n')}
]

/** 1.0 pieces 2.0's catalogue already has: a 1.0 layout's id → the 2.0 piece's key. */
export const V1_SAME_AS: Record<string, string> = {
${sameAs.map(([id, key]) => `  ${q(id)}: ${q(key)},`).join('\n')}
}
`
writeFileSync(OUT, text)

/* the report */
const tally = (k: (p: Out) => string) => Object.entries(pieces.reduce<Record<string, number>>((a, p) => ({ ...a, [k(p)]: (a[k(p)] ?? 0) + 1 }), {})).map(([a, n]) => `${a} ${n}`).join(' · ')
console.log(`1.0 entries ${V1.length} · added ${pieces.length} · same as 2.0 ${sameAs.length} · duplicated ${duplicated.length ? duplicated.join(', ') : 'none'} · custom skipped ${skippedCustom.length}`)
console.log(`groups: ${tally((p) => p.group)}`)
console.log(`shapes: ${tally((p) => p.shape)}`)
console.log(`wrote ${path.relative(ROOT, OUT)} (${Buffer.byteLength(text)} bytes)`)
