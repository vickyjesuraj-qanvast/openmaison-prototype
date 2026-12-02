/*
 * ── R209 e · The thin lists a presenter opens (the sales demo, round 16 — the Price book first; the rest follow in this file's other parts) ──
 * Every part is idempotent (INSERT OR IGNORE on ids made by `sid`, or a count check) and keeps its trail (a History row for each item).
 */
import { rowsOf, type R209Ctx } from './r209-kit'

/** [name, description, kind, unit, cost S$, markup S$, trade (the quotes' category), sub-category | '', vendor | '', folder] */
type Item = [string, string, 'purchase' | 'labour' | 'design', string, number, number, string, string, string, string]

const WET = 'lf-items-wet', KIT = 'lf-items-kitchen', CARP = 'lf-items-carpentry', ELEC = 'lf-items-electrical', FLOOR = 'lf-items-flooring', PAINT = 'lf-items-painting', FIT = 'lf-items-fittings', SERV = 'lf-items-services'
const FOLDERS: [string, string][] = [[CARP, 'Carpentry'], [ELEC, 'Electrical and lighting'], [FLOOR, 'Flooring and ceilings'], [PAINT, 'Painting and finishes'], [FIT, 'Fittings and glass'], [SERV, 'Design and services']]

const WOOD = 'Woodcraft Carpentry Pte Ltd', FLR = 'Underfoot Flooring Pte Ltd', ELE = 'Bright Spark Electrical', PLB = 'AquaFlow Plumbing Works', MAS = 'Stone & Tile Masonry Pte Ltd', GLS = 'ClearView Glass & Aluminium',
  PNT = 'ColourPro Painting Services', LOG = 'Lim Brothers Haulage', TILE = 'Tanglin Tile House', HACK = 'Keng Huat Hacking & Dismantling', CEIL = 'Skyline Ceiling & Partition'

const ITEMS: Item[] = [
  /* hacking and dismantling */
  ['Hacking of kitchen wall tiles', 'Hacking of existing wall tiles to the slab, debris bagged and cleared', 'labour', 'sqft', 2.6, 0.8, 'Hacking', '', HACK, WET],
  ['Hacking of bathroom floor tiles', 'Floor tiles and screed hacked, waterproofing layer taken out', 'labour', 'sqft', 3.2, 0.9, 'Hacking', '', HACK, WET],
  ['Dismantling of existing kitchen cabinets', 'Existing cabinets, countertop and sink taken out and carted away', 'labour', 'Lot', 650, 180, 'Hacking', '', HACK, KIT],
  ['Dismantling of false ceiling', 'Existing ceiling boards and frames removed, bulkheads made good', 'labour', 'sqft', 1.4, 0.4, 'Hacking', '', HACK, FLOOR],
  ['Removal of existing doors and frames', 'Doors, frames and ironmongery removed and the opening made good', 'labour', 'Pieces', 55, 18, 'Hacking', '', HACK, WET],
  ['Hacking of non-structural wall', 'Brick wall hacked out where the plan opens two rooms into one', 'labour', 'Lot', 1250, 380, 'Hacking', '', HACK, WET],
  /* masonry and tiling */
  ['Waterproofing, bathroom floor and walls', 'Two coats of cementitious waterproofing, 48-hour ponding test', 'labour', 'sqft', 2.2, 0.7, 'Masonry', '', MAS, WET],
  ['Wall tiles, supply and lay', 'Glazed ceramic 300 × 600, bonded with tile adhesive', 'purchase', 'sqft', 7.2, 2.3, 'Tiling', 'Wall tiles', TILE, WET],
  ['Bathroom floor tiles, anti-slip', 'Matt anti-slip porcelain 300 × 300, laid to falls', 'purchase', 'sqft', 8.4, 2.6, 'Tiling', 'Bathroom tiles', TILE, WET],
  ['Feature wall tiles, living room', 'Large-format porcelain 800 × 800 in a stone look, rectified edges', 'purchase', 'sqft', 12.5, 3.9, 'Tiling', 'Wall tiles', TILE, WET],
  ['Kitchen backsplash tiles', 'Glazed 75 × 300 subway tiles with grout in a matching tone', 'purchase', 'sqft', 9.2, 2.9, 'Tiling', 'Wall tiles', TILE, KIT],
  ['Floor tiles 800×800, supply and lay', 'Large-format porcelain, laid with 2 mm joints on levelled screed', 'purchase', 'sqft', 9.8, 3.1, 'Tiling', 'Floor tiles', TILE, WET],
  ['Floor tiles 600×600, living and dining', 'Polished porcelain 600 × 600 with a spacer-tight finish', 'purchase', 'sqft', 7.6, 2.4, 'Tiling', 'Floor tiles', TILE, WET],
  ['Tile skirting, 100 mm', 'Cut from the floor tile, glued and grouted', 'purchase', 'ft run', 2.4, 0.8, 'Tiling', 'Floor tiles', TILE, WET],
  ['Marble threshold strip', 'Polished marble strip across the bathroom and balcony doors', 'purchase', 'Pieces', 36, 12, 'Masonry', '', MAS, WET],
  ['Floor levelling screed', 'Self-levelling compound over the existing floor, up to 20 mm', 'labour', 'sqft', 1.6, 0.5, 'Masonry', '', MAS, WET],
  ['Cement plastering of new wall', 'Brick wall plastered smooth and ready for paint', 'labour', 'sqft', 3.6, 1.1, 'Masonry', '', MAS, WET],
  ['New half-height brick wall', 'Lightweight brick, plastered both sides, up to 1.2 m', 'labour', 'ft run', 38, 12, 'Masonry', '', MAS, WET],
  ['Raised platform, tiled', 'Bedroom or balcony platform in brick and screed with tile top', 'labour', 'sqft', 14, 4.4, 'Masonry', '', MAS, WET],
  ['Grouting and silicone sealing', 'Epoxy grout across every wet area, silicone to corners and fixtures', 'labour', 'Lot', 320, 100, 'Masonry', '', MAS, WET],
  /* carpentry */
  ['Wardrobe, built-in, sliding doors', 'Floor to ceiling carcass in laminate with sliding doors, soft-close hardware', 'purchase', 'ft run', 210, 68, 'Carpentry', 'Wardrobes', WOOD, CARP],
  ['Wardrobe, built-in, hinged doors', 'Carcass in laminate with hinged shutters, internal drawers and hanging rail', 'purchase', 'ft run', 195, 62, 'Carpentry', 'Wardrobes', WOOD, CARP],
  ['Kitchen carpentry, wall cabinets', 'Laminate carcass with soft-close hinges, to the ceiling', 'purchase', 'ft run', 150, 48, 'Carpentry', 'Kitchen cabinets', WOOD, KIT],
  ['Kitchen island with storage', 'Island in laminate with a quartz top and two drawers', 'purchase', 'Lot', 2400, 760, 'Carpentry', 'Kitchen cabinets', WOOD, KIT],
  ['Pantry cabinet, tall', 'Full-height cabinet with pull-out racks for dry goods', 'purchase', 'Pieces', 1450, 460, 'Carpentry', 'Kitchen cabinets', WOOD, KIT],
  ['TV console, floating', 'Wall-hung console in laminate with a drawer and open niche', 'purchase', 'ft run', 175, 56, 'Carpentry', 'TV consoles', WOOD, CARP],
  ['Feature wall, timber slats', 'Painted timber slats over a plywood backing with a hidden light', 'purchase', 'sqft', 24, 7.6, 'Carpentry', 'Feature walls', WOOD, CARP],
  ['Shoe cabinet, full height', 'Flip-down drawers in laminate, vented sides', 'purchase', 'ft run', 165, 52, 'Carpentry', '', WOOD, CARP],
  ['Study desk and overhead shelves', 'Built-in desk with a cable cut-out and open shelves above', 'purchase', 'ft run', 140, 44, 'Carpentry', '', WOOD, CARP],
  ['Bedside table, wall-hung', 'Floating table with a drawer, finished to match the bed wall', 'purchase', 'Pieces', 240, 76, 'Carpentry', '', WOOD, CARP],
  ['Bed frame with storage', 'Queen bed in plywood and laminate, gas-lift storage underneath', 'purchase', 'Pieces', 1250, 400, 'Carpentry', '', WOOD, CARP],
  ['Headboard panel, upholstered', 'Fabric over foam on a plywood panel, up to 5 ft wide', 'purchase', 'Pieces', 480, 150, 'Carpentry', '', WOOD, CARP],
  ['Vanity cabinet, bathroom', 'Moisture-resistant carcass with a solid surface top', 'purchase', 'Pieces', 780, 250, 'Carpentry', '', WOOD, CARP],
  ['Bay window seat with drawers', 'Window seat with storage drawers beneath and a cushion', 'purchase', 'ft run', 130, 42, 'Carpentry', '', WOOD, CARP],
  ['Display shelving, living room', 'Open shelving with concealed LED strip, matched to the TV wall', 'purchase', 'ft run', 118, 38, 'Carpentry', '', WOOD, CARP],
  ['Laminate doors, bedroom', 'Hollow-core door, laminated both faces, with frame and lock', 'purchase', 'Pieces', 360, 115, 'Carpentry', '', WOOD, CARP],
  ['Folding door, bathroom', 'Water-resistant folding door in PVC with a frame', 'purchase', 'Pieces', 290, 92, 'Carpentry', '', WOOD, CARP],
  ['Solid timber main door, laminated', 'Fire-rated main door finished in veneer, with the frame made good', 'purchase', 'Pieces', 920, 290, 'Carpentry', '', WOOD, CARP],
  ['Window frame boxing and curtain pelmet', 'Boxed-in window edges with a pelmet to hide the rail', 'purchase', 'ft run', 62, 20, 'Carpentry', '', WOOD, CARP],
  ['Cabinet handles and hardware upgrade', 'Soft-close runners and handles in brushed steel, per drawer', 'purchase', 'Pieces', 18, 6, 'Carpentry', '', WOOD, CARP],
  /* flooring and ceilings */
  ['Engineered timber flooring', 'Engineered oak, 14 mm, glued down with an acoustic underlay', 'purchase', 'sqft', 9.4, 3.0, 'Flooring', 'Timber', FLR, FLOOR],
  ['Vinyl flooring, wet-area rated', 'SPC vinyl planks rated for kitchens and entrances', 'purchase', 'sqft', 5.8, 1.7, 'Flooring', 'Vinyl', FLR, FLOOR],
  ['Timber skirting, 100 mm', 'Painted MDF skirting with mitred corners', 'purchase', 'ft run', 3.4, 1.1, 'Flooring', 'Skirting', FLR, FLOOR],
  ['Carpet tiles, study', 'Loop-pile carpet tiles, glued, in a neutral grey', 'purchase', 'sqft', 4.4, 1.4, 'Flooring', '', FLR, FLOOR],
  ['Floor protection during works', 'Boards and film over finished floors until handover', 'labour', 'Lot', 280, 85, 'Flooring', '', FLR, FLOOR],
  ['False ceiling, flat, with L-box', 'Gypsum board on a steel frame with a shadow gap', 'purchase', 'sqft', 4.8, 1.5, 'Ceiling', '', CEIL, FLOOR],
  ['Cove lighting channel', 'Box-up cove with LED strip, driver and switch', 'purchase', 'ft run', 22, 7, 'Ceiling', '', CEIL, FLOOR],
  ['Curtain pelmet, plaster', 'Plaster pelmet with a recessed track, painted to match', 'purchase', 'ft run', 18, 6, 'Ceiling', '', CEIL, FLOOR],
  ['Ceiling access hatch', 'Painted hatch to the air-con trunking', 'purchase', 'Pieces', 140, 45, 'Ceiling', '', CEIL, FLOOR],
  ['Partition wall, gypsum', 'Metal studs, board both sides, insulated, up to the ceiling', 'purchase', 'sqft', 9.6, 3.0, 'Ceiling', '', CEIL, FLOOR],
  /* electrical */
  ['Electrical point, double socket', 'Additional double 13 A socket with wiring from the DB', 'labour', 'point', 62, 20, 'Electrical', '', ELE, ELEC],
  ['Light point, ceiling', 'Wiring and switch for a new ceiling light', 'labour', 'point', 48, 15, 'Electrical', '', ELE, ELEC],
  ['Data and TV point', 'Cat6 and coax run to a new outlet', 'labour', 'point', 78, 25, 'Electrical', '', ELE, ELEC],
  ['Air-con power point, isolator', 'Dedicated 20 A line with isolator for a split unit', 'labour', 'point', 165, 52, 'Electrical', '', ELE, ELEC],
  ['Rewiring of DB board', 'New DB with MCBs and ELCB, labelled, tested', 'labour', 'Lot', 1250, 390, 'Electrical', '', ELE, ELEC],
  ['LED downlights, supply and install', '9 W warm white, recessed, with driver', 'purchase', 'Pieces', 18, 6, 'Electrical', '', ELE, ELEC],
  ['LED strip, concealed', 'Warm white 3000 K strip in an aluminium channel', 'purchase', 'ft run', 11, 3.6, 'Electrical', '', ELE, ELEC],
  ['Pendant lights, dining', 'Set of three pendants, wiring and hanging included', 'purchase', 'Lot', 520, 165, 'Electrical', '', ELE, ELEC],
  ['Ceiling fan, DC motor', 'Quiet DC fan with light kit, installed', 'purchase', 'Pieces', 420, 130, 'Electrical', '', ELE, ELEC],
  ['Video door bell and intercom', 'Wi-Fi door viewer with indoor monitor', 'purchase', 'Pieces', 360, 115, 'Electrical', '', ELE, ELEC],
  ['Water heater, storage, 30 L', 'Installed with a new isolator and pressure valve', 'purchase', 'Pieces', 410, 130, 'Electrical', '', ELE, ELEC],
  ['Cooker hood and hob, wiring', 'Dedicated points and venting made good', 'labour', 'Lot', 260, 80, 'Electrical', '', ELE, ELEC],
  /* plumbing */
  ['Water point, new', 'Hot and cold supply with a stop valve', 'labour', 'point', 145, 46, 'Plumbing', '', PLB, WET],
  ['Floor trap and drainage, relocation', 'Gully trap and pipe re-run to the new layout', 'labour', 'point', 220, 70, 'Plumbing', '', PLB, WET],
  ['Toilet bowl, wall-hung', 'Concealed cistern with a frame, installed', 'purchase', 'Pieces', 760, 240, 'Plumbing', '', PLB, WET],
  ['Rain shower set, concealed mixer', 'Concealed thermostatic mixer with a 250 mm head', 'purchase', 'Pieces', 540, 170, 'Plumbing', '', PLB, WET],
  ['Kitchen sink, double bowl, with mixer', 'Under-mount stainless steel with a pull-out mixer', 'purchase', 'Pieces', 620, 195, 'Plumbing', '', PLB, KIT],
  ['Water filter, under-sink', 'Three-stage filter with its own tap', 'purchase', 'Pieces', 380, 120, 'Plumbing', '', PLB, KIT],
  ['Bidet spray and angle valves', 'Per bathroom, chrome', 'purchase', 'Pieces', 62, 20, 'Plumbing', '', PLB, WET],
  ['Washing machine inlet and outlet', 'Valve and waste point at the service yard', 'labour', 'point', 130, 42, 'Plumbing', '', PLB, WET],
  /* painting and finishes */
  ['Painting, bedroom (per room)', 'Two coats of emulsion on walls and ceiling over sealer', 'labour', 'Pieces', 420, 130, 'Painting', '', PNT, PAINT],
  ['Painting, feature wall', 'Accent colour with sealer and two coats', 'labour', 'Pieces', 180, 56, 'Painting', '', PNT, PAINT],
  ['Painting, external facade', 'Weather-resistant paint in two coats on the exterior walls', 'labour', 'sqft', 1.2, 0.4, 'Painting', '', PNT, PAINT],
  ['Wallpaper, feature wall', 'Washable vinyl, joints matched, supplied and hung', 'purchase', 'sqft', 4.2, 1.3, 'Painting', '', PNT, PAINT],
  ['Textured paint, living room', 'Limewash-effect finish in two coats', 'labour', 'sqft', 2.8, 0.9, 'Painting', '', PNT, PAINT],
  ['Skim coat and crack repair', 'Cracks filled and walls skimmed ahead of painting', 'labour', 'sqft', 1.1, 0.35, 'Painting', '', PNT, PAINT],
  ['Epoxy paint, balcony floor', 'Primer and two coats of epoxy, non-slip', 'labour', 'sqft', 2.4, 0.8, 'Painting', '', PNT, PAINT],
  ['Varnish, timber door and frame', 'Sanded and varnished, two coats', 'labour', 'Pieces', 85, 27, 'Painting', '', PNT, PAINT],
  /* fittings and glass */
  ['Frameless shower screen', '10 mm tempered glass with a hinge and a towel bar', 'purchase', 'Pieces', 780, 245, 'Fittings', '', GLS, FIT],
  ['Mirror, bathroom, with LED', 'Backlit mirror with demister, wired to the vanity switch', 'purchase', 'Pieces', 360, 115, 'Fittings', '', GLS, FIT],
  ['Aluminium window, casement', 'Powder-coated casement with a mosquito screen', 'purchase', 'Pieces', 580, 185, 'Fittings', '', GLS, FIT],
  ['Sliding balcony door', 'Double-glazed sliding door, 2.4 m wide', 'purchase', 'Pieces', 1850, 590, 'Fittings', '', GLS, FIT],
  ['Glass partition, kitchen', 'Fixed glass panel in a black frame with a sliding door', 'purchase', 'Lot', 1650, 520, 'Fittings', '', GLS, FIT],
  ['Roller blinds, blackout', 'Made to size, chain-operated, in a neutral weave', 'purchase', 'sqft', 4.4, 1.4, 'Fittings', '', GLS, FIT],
  ['Curtain, double layer, with track', 'Sheer and blackout layers on a ceiling track', 'purchase', 'ft run', 38, 12, 'Fittings', '', GLS, FIT],
  ['Digital door lock, main door', 'Fingerprint and PIN lock, installed and programmed', 'purchase', 'Pieces', 420, 135, 'Fittings', '', GLS, FIT],
  ['Clothes drying rack, ceiling', 'Motorised retractable rack at the service yard', 'purchase', 'Pieces', 340, 108, 'Fittings', '', GLS, FIT],
  ['Grille, main gate and door', 'Powder-coated mild steel grille, made to measure', 'purchase', 'Pieces', 980, 310, 'Fittings', '', GLS, FIT],
  /* design and services */
  ['Design consultation, site measure', 'Site visit, measurements and a short brief to start', 'design', 'Lot', 350, 250, 'Design', '', '', SERV],
  ['3D renders, per room', 'Two photorealistic views per room, one round of changes', 'design', 'Pieces', 220, 160, 'Design', '', '', SERV],
  ['Project management fee', 'A named coordinator, weekly updates and a site schedule', 'design', 'Lot', 2400, 1700, 'Design', '', '', SERV],
  ['Material board and sampling', 'A board of finishes with samples for each room', 'design', 'Lot', 260, 190, 'Design', '', '', SERV],
  ['Debris disposal, additional trip', 'One lorry trip to the disposal point', 'labour', 'Pieces', 280, 80, 'Logistics', '', LOG, SERV],
  ['Lift protection and site cleaning', 'Lift padding, notices and a final builder’s clean', 'labour', 'Lot', 420, 130, 'Logistics', '', LOG, SERV],
  ['Material delivery and carry-up', 'Delivery of tiles, boards and fittings, carried to the unit', 'labour', 'Lot', 380, 120, 'Logistics', '', LOG, SERV],
  ['Defects check and touch-up', 'A walk-through with a list, repaired within seven days', 'labour', 'Lot', 320, 100, 'Logistics', '', LOG, SERV],
]

export async function repairLists(ctx: R209Ctx): Promise<void> {
  const { client, sid, note, S0 } = ctx
  const say: string[] = []
  /* the Price book: items in folders by trade, each with a History row from its member */
  let folders = 0
  for (const [id, name] of FOLDERS) {
    folders += (await client.execute({ sql: `INSERT OR IGNORE INTO library_folders (id, library, name, parent_id, created_by, created_at, updated_at) VALUES (?, 'book-items', ?, NULL, 'dane', ?, ?)`, args: [id, name, S0 - 60 * 86_400, S0 - 60 * 86_400] })).rowsAffected
  }
  const known = new Set((await rowsOf(client, `SELECT name FROM vendors`)).map((v) => String(v.name)))
  let added = 0
  for (const [i, [name, description, kind, unit, cost, markup, category, sub, vendor, folder]] of ITEMS.entries()) {
    const id = sid(name, 'price_book_item_r209')
    const at = S0 - (58 - (i % 50)) * 86_400 + (9 + (i % 8)) * 3600
    const by = (['dane', 'james', 'sarah'] as const)[i % 3]!
    const r = await client.execute({ sql: `INSERT OR IGNORE INTO price_book_items (id, name, description, kind, unit, cost_minor, markup_minor, category, sub_category, vendor, created_at, updated_at, status, created_by, updated_by, folder_id, waste_pct, markup_follows_trade) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'live', ?, ?, ?, 0, 0)`,
      args: [id, name, description, kind, unit, Math.round(cost * 100), Math.round(markup * 100), category, sub || null, vendor && known.has(vendor) ? vendor : null, at, at, by, by, folder] })
    if (r.rowsAffected) {
      added++
      await client.execute({ sql: `INSERT OR IGNORE INTO price_book_changes (id, item_id, kind, changes, note, by, at) VALUES (?, ?, 'created', NULL, NULL, ?, ?)`, args: [`pbc-r209-${id}`, id, by, at] })
    }
  }
  if (added || folders) say.push(`the Price book holds ${added} more items in ${folders} new folders`)

  note(say.length ? `e · ${say.join(' · ')}` : 'e · the lists already read as a studio’s')
}

export function listChecks(): [string, string][] {
  return [
    ['the sales demo (R209 e): the Price book holds about 100 live items across at least eight trades, each with a cost, a markup and a History row', `SELECT 'size' FROM (SELECT count(*) n, count(DISTINCT category) t FROM price_book_items WHERE deleted_at IS NULL AND status = 'live') WHERE n < 95 OR t < 8 UNION ALL SELECT name FROM price_book_items i WHERE deleted_at IS NULL AND status = 'live' AND (cost_minor <= 0 OR markup_minor <= 0 OR NOT EXISTS (SELECT 1 FROM price_book_changes c WHERE c.item_id = i.id))`],
  ]
}
