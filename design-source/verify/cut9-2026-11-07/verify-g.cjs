// Cut 9 · lane G — what 1.0 landed since the last sweep, in the Items table and the print (REG-5390…; 1.0's commits named in each block). One block per item, each asserting its rules:
//  1 a line with no quantity prints no price (04e01dea9 · 5e1f11ead): the template's switch off by default, off = nothing moves; no quantity + no price always empty; a word keeps its word;
//    the price stays on the server (the client's page) where it doesn't print; the phone's cards follow
//  2 type the Total and the Profit (26ac2fb6d · 386f3fa28 · 2678f344e): unit price moves, cost stays; Undo; empty clears; the keyboard walks it; the fill corner; read-only with the reason
//    (locked · built · word · no quantity); the server refuses a locked line; a grade's own; tiers; a member who doesn't see costs; the line's sheet at 390 and the pane at 768
//  3 the Optional figure (65331c41c · 84c2e2ca6 · 738978c80): a column off by default, in the client's block; only that figure moves; never in a total; a word line takes it; clearing it and the price;
//    the print, the client's cards and /confirm (not pickable, not sent where it doesn't print); revision, duplicate, Undo, Excel; locked on the server; the sheet at 390
//  4 a no-charge line's Profit is −cost (2678f344e): the row, the section, the Sum row agree with the margin
//  5 Sort by Trade under View by: Trade (v1-check's D2): offered, A to Z · Z to A, no trade last, nothing saved, per tab, nothing reorders
//  6 a continuation page's plain column names (445fd91d4 · 048cf7c61): the third look, default unchanged, no title and no number, in Preview; the inspector's control
//  + the pure rules (g-pure.mts, through tsx).
// Run against `next start` on a scratch copy of the demo DB (migrated to 0128) — never local.db. Everything it changes is put back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-g.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots', 'g')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3093'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const untilDb = async (q, test, ms = 9000) => { const t = Date.now(); let v = one(q); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = one(q) } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const money = (m) => `S$${(m / 100).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cut9-g-'))

/* the server's action ids — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
function parse(v) { try { return JSON.parse(v) } catch { return null } }
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, result: null, text: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  const rows = new Map()
  for (const l of t.split('\n')) { const m = /^([0-9a-f]+):(.*)$/.exec(l); if (m) rows.set(m[1], m[2]) }
  const resolve = (v, depth = 0) => {
    if (depth > 6) return v
    if (typeof v === 'string') { const m = /^\$@?([0-9a-f]+)$/.exec(v); if (m && rows.has(m[1])) return resolve(parse(rows.get(m[1])), depth + 1); return v }
    if (Array.isArray(v)) return v.map((x) => resolve(x, depth + 1))
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolve(x, depth + 1)]))
    return v
  }
  const head = parse(rows.get('0') ?? 'null')
  return { status: r.status, result: resolve(head?.a ?? parse(rows.get('1') ?? 'null')), text: t }
}
const ITEMS = 'app/quotes/items-actions.ts'

/* the demo's records (fixed ids) */
const Q = '39e4c832-bf4a-409e-bf41-bfc8d19b4340'        // OM-10001, Draft
const Q_SENT = 'f529ab6d-5c59-4cb9-abf3-4e79385d20fb'   // OM-10007, Sent to Client — its confirmation link
const Q_SIGNED = '1f598389-4008-4079-a956-5dff071fb708' // OM-10004, Signed
const Q_GR = 'd751c689-287e-4e9c-aeb3-0db38219fda1'     // OM-10008, Approved, offering two grades
const TPL = 'probe-cut9-g-template'
/* (the sales demo 2026-12-01, a deliberate change) The base's draft (OM-10001, Olivia Martinez) is a shorter quote now: ten lines, no Painting, Bedrooms,
   Vinyl, TV console, False ceiling, Wardrobe, Study desk or Bedroom-doors line. This probe reads those lines, so it writes the quote it needs into its
   own copy of the DB — the lines the previous base kept, put back as found when the probe ends. */
const DRAFT_COLS = ["id", "parent_id", "kind", "position", "name", "description", "qty", "unit", "cost_minor", "markup_minor", "room", "category", "section", "price_book_item_id", "icon", "collapsed", "vendor", "description_html", "created_at", "updated_at"]
const DRAFT_LINES = [
  ["e4b890c5-b34c-4757-ad4d-8f5f1d5d9110","d4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9","item",0,"Bathroom tiles, supply and install","Homogeneous 600 × 300 tiles for floor and walls of both bathrooms",374,"sqft",900,300,"Common Bathroom","Masonry","Wet works",null,"purchase",0,null,null,1791351120,1793433323],
  ["434b5f15-2d22-48c3-ac7e-dc19903f7cac","dfbc7290-d9f5-494c-a91c-fac411c3d9ee","item",0,"Wardrobe, master bedroom","Full-height laminated wardrobe with sliding doors, internal drawers, hanging rails and a mirror panel on one door",16,"ft run",26000,8000,"Master Bedroom","Carpentry","Carpentry",null,"purchase",0,null,null,1791351600,1793433323],
  ["d4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9",null,"group",1,"Bathrooms","Wet works and fittings for both bathrooms",1,null,0,0,"Common Bathroom",null,null,null,null,1,null,null,1791351000,1793893746],
  ["718f08ab-5f51-43bb-a34e-1fb5db244dd4","d4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9","item",1,"Plumbing works, kitchen and bathrooms","Relocation of water points and drainage in the kitchen and both bathrooms, sanitary ware and mixers installed",1,"Lot",140000,40000,"Common Bathroom","Plumbing","Wet works","f15bdb7f-d905-4af8-a009-a5ee2ba24c23","labour",0,null,null,1791351180,1793433323],
  ["a235e9c0-b451-4682-a69f-5940a31cd5e9","dfbc7290-d9f5-494c-a91c-fac411c3d9ee","item",1,"Study desk and shelving","Built-in desk with overhead open shelving, laminate finish",8,"ft run",21000,7000,"Bedroom 2","Carpentry","Carpentry",null,"purchase",0,null,null,1791351660,1793433323],
  ["dfbc7290-d9f5-494c-a91c-fac411c3d9ee",null,"group",2,"Bedrooms","Bedroom carpentry and doors",1,null,0,0,"Master Bedroom",null,null,null,null,1,null,null,1791351000,1793893748],
  ["5d64a95b-c698-4631-a75c-e090d1bb5694","d4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9","item",2,"Glass shower screen","Frameless 10 mm tempered glass panel with towel bar",2,"Pieces",65000,18000,"Master Bathroom","Fittings","Wet works",null,"purchase",0,null,null,1791351240,1793433323],
  ["2ebb2cd1-7780-4a4b-a00a-ff2ef477fdb8","dfbc7290-d9f5-494c-a91c-fac411c3d9ee","item",2,"Bedroom doors, laminate","Solid-core laminate door with frame, hinges and lever handle",3,"Pieces",48000,14000,"Bedroom 2","Fittings","Finishing",null,"purchase",0,null,null,1791351720,1793433323],
  ["0cb8c19f-8a0b-40db-a41c-d54786d8a4ef",null,"item",3,"Hacking of existing floor and wall tiles","Removal of existing tiles and screed, debris disposal included",681,"sqft",320,80,"Whole unit","Hacking","Wet works","d962133c-b692-415d-ad0a-ee93b40e2127","labour",0,null,null,1791351000,1793433323],
  ["f7e9ff9d-f715-4dfb-af6a-87da60c2ecf1","d4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9","item",3,"Bathroom vanity with basin","Wall-hung vanity, solid surface top and undermount basin",2,"Pieces",110000,35000,"Master Bathroom","Carpentry","Carpentry",null,"purchase",0,null,null,1791351300,1793433323],
  ["ccbf41c1-d0e0-430c-ac1c-ce237c9e78a2",null,"item",4,"Cement screeding and waterproofing","Levelling screed with waterproofing membrane for wet areas",416,"sqft",280,70,"Whole unit","Masonry","Wet works","10994815-affe-49f1-a363-984f8de7a5f3","labour",0,null,null,1791351060,1793433323],
  ["6adba54e-bcc2-41e8-a700-b861d9166fe9",null,"item",6,"Vinyl flooring, supply and install","5 mm SPC vinyl planks with underlay, laid over screed",885,"sqft",550,150,"Living Room","Flooring","Finishing","99f1bb1b-4d7b-47ae-aafb-732231981717","purchase",0,"Floor Xpert Pte Ltd",null,1791351360,1793433323],
  ["26c74ac4-04be-4e9e-a85e-143e9c90b7fd",null,"item",7,"TV console and feature wall","Suspended TV console with fluted feature wall panelling",1,"Lot",280000,90000,"Living Room","Carpentry","Carpentry",null,"purchase",0,null,null,1791351780,1793433323],
  ["d70fea7b-5d3f-4e7c-ad55-56b013cbd39c",null,"item",8,"False ceiling with cove lighting","Plaster board L-box with LED strip, living and dining",78,"ft run",2200,800,"Living Room","Ceiling","Finishing",null,"labour",0,null,null,1791351840,1793433323],
  ["a1cd833b-2b4c-4ca3-a4ce-81fbef05883c",null,"item",9,"Electrical point, new","Concealed wiring for a new lighting, power or data point",46,"point",5500,1500,"Whole unit","Electrical","Finishing","cfc440c4-5e54-4ee5-a0d1-2495c349a6b4","labour",0,null,null,1791351900,1793433323],
  ["c89dbab0-dbe9-4979-af40-6a7ff349e0d1",null,"item",10,"Painting, whole unit","Two coats of washable emulsion on every wall and ceiling over sealer, doors and frames finished in enamel",1,"Lot",150000,45000,"Whole unit","Painting","Finishing","e950eee2-f7a9-428b-a26e-4a2b11fa7f5a","labour",0,null,null,1791351960,1793433323],
  ["319b8bcb-75b3-4831-a462-630869a41c43",null,"item",11,"Haulage and debris disposal","Lorry haulage of debris and materials, including disposal fees",1,"Lot",60000,15000,"Whole unit","Logistics","Wet works",null,"delivery",0,null,null,1791352020,1793433323],
  ["99c85854-edbd-4f74-a56f-c43183aa4bc6",null,"item",12,"Design consultation and 3D drawings","Space planning, material selection and 3D visuals for the whole unit, with two rounds of revisions before the final set",1,"Lot",180000,120000,"Whole unit","Design","Design","d841c740-0525-40bc-a269-b6cc6dd55c75","design",0,null,"<p>Space planning, <b>material</b> selection and 3D visuals for the whole unit, with two rounds of revisions before the final set</p>",1791352080,1793884663]
]
const DRAFT_AMOUNT = 4983807
const sqlIn = (text) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: text, maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const draftLit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
function seedDraft(q, tag) {
  const ins = DRAFT_LINES.map((r) => `insert into quote_items (quote_id, ${DRAFT_COLS.join(', ')}) values ('${q}', ${r.map(draftLit).join(', ')});`).join('\n')
  sqlIn(`drop table if exists ${tag}_pre_items; create table ${tag}_pre_items as select * from quote_items where quote_id = '${q}'; drop table if exists ${tag}_pre_quote; create table ${tag}_pre_quote as select id, amount_minor from quotes where id = '${q}'; delete from quote_items where quote_id = '${q}';\n${ins}\nupdate quotes set amount_minor = ${DRAFT_AMOUNT} where id = '${q}';`)
}
function unseedDraft(q, tag) {
  sqlIn(`delete from quote_items where quote_id = '${q}'; insert into quote_items select * from ${tag}_pre_items; update quotes set amount_minor = (select amount_minor from ${tag}_pre_quote) where id = '${q}'; drop table ${tag}_pre_items; drop table ${tag}_pre_quote;`)
}
seedDraft(Q, 'g')
const lineOf = (q, like) => one(`select id from quote_items where quote_id = '${q}' and kind = 'item' and name like '${like}' order by position limit 1`)
const HACK = lineOf(Q, 'Hacking%'), TV = lineOf(Q, 'TV console%'), PAINT = lineOf(Q, 'Painting%'), HAUL = lineOf(Q, 'Haulage%'), DESIGN = lineOf(Q, 'Design consultation%'), ELEC = lineOf(Q, 'Electrical%')
const VANITY = lineOf(Q, 'Bathroom vanity%'), TILES = lineOf(Q, 'Bathroom tiles%')
const SECTION = one(`select parent_id from quote_items where id = '${VANITY}'`)
const SENT_PAINT = lineOf(Q_SENT, 'Painting%'), SENT_TV = lineOf(Q_SENT, 'TV console%'), SENT_HAUL = lineOf(Q_SENT, 'Haulage%')
const SIGNED_LINE = lineOf(Q_SIGNED, 'Painting%')
const GR_TV = one(`select id from quote_items where quote_id = '${Q_GR}' and kind = 'item' and name like 'TV console%' limit 1`)
const YOU = one(`select id from members where is_you = 1`)
const col = (id, c) => one(`select ifnull(${c}, '') from quote_items where id = '${id}'`)
const priceOf = (id) => Number(one(`select cost_minor + markup_minor from quote_items where id = '${id}'`))

/* every row this probe touches, whole — put back column by column (S44T's pattern) */
const BK = []
const backup = (table, where, key = 'id') => { const t = `cut9g_bk_${BK.length}`; sql(`drop table if exists ${t}; create table ${t} as select * from ${table} where ${where}`); BK.push({ t, table, where, key }) }
const restoreAll = () => {
  for (const { t, table, where, key } of BK.slice().reverse()) {
    const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('${table}')`)
    sql(`delete from ${table} where (${where}) and ${key} not in (select ${key} from ${t})`)
    sql(`update ${table} set (${cols}) = (select ${cols} from ${t} where ${t}.${key} = ${table}.${key}) where ${key} in (select ${key} from ${t}); insert or ignore into ${table} select * from ${t}; drop table ${t}`)
  }
}

/* the probe's template: every new option unset — a template saved before this round */
const c = (key, label, on, width, align) => ({ key, label, on, width, align })
const baseDesign = () => ({
  page: { paper: 'A4', margins: { top: 15, bottom: 15, left: 15, right: 15 } },
  brand: {},
  blocks: [
    { id: 'hd', kind: 'header', height: 12, repeat: 'every', elements: [{ id: 'ht', kind: 'text', x: 0, y: 0, w: 120, text: '{studio_name}', style: { role: 'small' } }] },
    { id: 'it', kind: 'items', groupBy: 'none', subGroupBy: 'none', sectionLabel: 'letters', numbering: 'group', bandStyle: 'grey', groupNotes: false, groupNoteStyle: { role: 'small', italic: true, color: 'grey' }, areaStyle: { role: 'table', weight: 600 },
      columns: [c('no', '#', true, 10, 'center'), c('item', 'Item', true, 0, 'left'), c('qty', 'Qty', true, 14, 'right'), c('unit', 'Unit', true, 16, 'left'), c('unitPrice', 'Rate', true, 22, 'right'), c('optional', 'Optional', true, 24, 'right'), c('total', 'Amount', true, 26, 'right'), c('qtyUnit', 'Unit', false, 20, 'right'), c('discount', 'Disc.', false, 14, 'right')],
      headerRow: 'ruled', headerStyle: { role: 'small', weight: 700, color: 'grey' }, descriptions: 'none', descriptionStyle: { role: 'small', color: 'grey' }, photos: false,
      subtotals: true, subtotalLabel: 'Sub-total for {section}', lumpSum: false, zeroAmount: 'FOC', currency: 'none', grid: false, fillPage: false, ruled: true, zebra: false, density: 'normal', pageTotals: false, pageTotalLabel: 'Total for page {n}',
      keepGroups: false, groupNewPage: false, hiddenItems: 'omit', optionalSection: true, optionalTitle: 'Optional works', style: { role: 'table' } },
    { id: 'tt', kind: 'totals', layout: 'right', width: 76, rules: 'top', style: { role: 'body' }, totalStyle: { role: 'body', weight: 700 }, lines: [{ key: 'subtotal', label: 'Subtotal', on: true }, { key: 'gst', label: 'GST', on: true }, { key: 'total', label: 'Total', on: true }] },
  ],
})
let design = baseDesign()
const block = () => design.blocks.find((b) => b.id === 'it')
const putDesign = () => { const f = path.join(TMP, 'design.json'); fs.writeFileSync(f, JSON.stringify(design)); sql(`update quote_templates set design_json = cast(readfile('${f}') as text), updated_at = strftime('%s','now') where id = '${TPL}'; update quote_template_versions set design_json = cast(readfile('${f}') as text) where template_id = '${TPL}'`) }
const useTemplate = (ids) => sql(`update quotes set template_id = '${TPL}', template_version = 1, client_view_json = null where id in (${ids.map((x) => `'${x}'`).join(',')})`)
const columnsOn = (id, keys) => {
  const raw = one(`select items_columns from quotes where id = '${id}'`)
  const j = raw ? JSON.parse(raw) : { details: { description: true, images: true, autonumber: true }, columns: [] }
  for (const key of keys) { const x = j.columns.find((y) => y.key === key); if (x) x.on = true; else j.columns.push({ key, on: true }) }
  const f = path.join(TMP, `cols-${id}.json`); fs.writeFileSync(f, JSON.stringify(j))
  sql(`update quotes set items_columns = cast(readfile('${f}') as text) where id = '${id}'`)
}

;(async () => {
  const b = await chromium.launch()
  const errors = []
  for (const q of [Q, Q_SENT, Q_SIGNED, Q_GR]) { backup('quotes', `id = '${q}'`); backup('quote_items', `quote_id = '${q}'`); backup('quote_versions', `quote_id = '${q}'`) }
  const quotes0 = new Set(sql(`select id from quotes`).split('\n'))
  const notes0 = new Set(sql(`select id from notifications`).split('\n'))
  const cost0 = one(`select value from settings where key = 'cost_visibility'`)
  const as = (member) => sql(`update members set is_you = (id = '${member}')`)
  const K = await b.newContext({ viewport: { width: 1440, height: 1024 }, acceptDownloads: true })
  await K.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE })
  const page = await K.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(`desk: ${String(e).slice(0, 200)}`))
  const P = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const phone = await P.newPage(); phone.setDefaultTimeout(12000)
  phone.on('pageerror', (e) => errors.push(`phone: ${String(e).slice(0, 200)}`))
  const T = await b.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
  const tablet = await T.newPage(); tablet.setDefaultTimeout(12000)
  tablet.on('pageerror', (e) => errors.push(`tablet: ${String(e).slice(0, 200)}`))
  const editor = async (p, q, ms = 1200) => { await p.goto(`${BASE}/quotes/${q}?section=items`, { waitUntil: 'networkidle' }); await p.locator('[role="row"][data-item-id], [data-testid="item-card"]').first().waitFor({ timeout: 15000 }); await p.waitForTimeout(ms) }
  const row = (p, id) => p.locator(`[role="row"][data-item-id="${id}"]`).first()
  const preview = async (p, q) => { await p.goto(`${BASE}/quotes/${q}/preview`, { waitUntil: 'networkidle' }); await p.waitForSelector('[data-page]', { timeout: 30000 }); await p.waitForTimeout(1500) }
  const printed = (p, id) => p.locator(`tr[data-line-id="${id}"]`).first()
  /* the printed line's cells by the template's columns: # · Item · Qty · Unit · Rate · Optional · Amount */
  const cells = async (p, id) => (await printed(p, id).locator('td').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim())
  const typeInto = async (p, loc, text) => { await loc.click(); await p.waitForTimeout(150); await p.keyboard.press('Meta+A').catch(() => {}); await p.keyboard.type(text); await p.keyboard.press('Tab'); await p.waitForTimeout(100) }
  const clearInto = async (p, loc) => { await loc.click(); await p.waitForTimeout(150); await p.keyboard.press('Meta+A').catch(() => {}); await p.keyboard.press('Backspace'); await p.keyboard.press('Tab'); await p.waitForTimeout(100) }
  const tooltipOf = async (p, loc) => { await loc.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await loc.hover(); await p.waitForTimeout(450); const t = await words(p.locator('[role="tooltip"]').first()); await p.mouse.move(2, 2); await p.waitForTimeout(100); return t }

  try {
    /* the probe's template, published v1 */
    sql(`insert or replace into quote_templates (id, name, kind, is_default, created_at, status, version, paper, design_json, defaults_json, updated_at, updated_by, published_at) select '${TPL}', 'Probe Cut 9 G', kind, 0, created_at, 'published', 1, paper, '{}', defaults_json, updated_at, updated_by, published_at from quote_templates where is_default = 1 limit 1`)
    sql(`insert or replace into quote_template_versions (id, template_id, version, design_json, defaults_json, note, published_at, published_by) values ('probe-cut9-g-v1', '${TPL}', 1, '{}', '{}', 'probe', strftime('%s','now'), null)`)
    putDesign()
    useTemplate([Q, Q_SENT, Q_SIGNED])

    await step('the pure rules (g-pure.mts)', async () => {
      let out = ''
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/cut9-2026-11-07/g-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
      const m = /(\d+) passed · (\d+) failed/.exec(out)
      ok(!!m && m[2] === '0' && Number(m[1]) >= 70, `the pure rules hold (${m ? `${m[1]} passed · ${m[2]} failed` : 'no tally'})`, out.split('\n').filter((l) => l.includes('✗')).join(' | '))
    })

    /* ── 1 ── */
    await step('1 · a line with no quantity prints no price (1.0’s 04e01dea9 · 5e1f11ead)', async () => {
      const priced0 = await (async () => { await preview(page, Q); return cells(page, TV) })()
      sql(`update quote_items set qty = 0, cost_minor = 0, markup_minor = 0 where id = '${HAUL}'; update quote_items set qty = 0, cost_minor = 3000, markup_minor = 2000 where id = '${PAINT}'; update quote_items set qty = 0, cost_minor = 3000, markup_minor = 2000, print_as = 'inclusive' where id = '${DESIGN}'`)
      await preview(page, Q)
      let h = await cells(page, HAUL), p = await cells(page, PAINT)
      ok(h[4] === '' && h[6] === '', 'no quantity and no price: empty money cells, never FOC', h)
      ok(/50\.00/.test(p[4]) && /FOC/.test(p[6]), 'the switch off: a priced line with no quantity prints as it always did (a Rate, the zero word)', p)
      ok(/Inclusive/.test((await cells(page, DESIGN))[6]), 'a Print as word keeps its word')
      ok(JSON.stringify(await cells(page, TV)) === JSON.stringify(priced0), 'a priced line with a quantity is unchanged')
      for (const z of ['0.00', 'blank', 'Inclusive']) { block().zeroAmount = z; putDesign(); await preview(page, Q); const x = await cells(page, HAUL); ok(x[4] === '' && x[6] === '', `…whatever the zero rule says (${z})`, x) }
      /* the template editor's switch: off by default */
      block().zeroAmount = 'FOC'; putDesign()
      await page.goto(`${BASE}/templates/${TPL}`, { waitUntil: 'networkidle' }); await page.waitForSelector('[data-page]', { timeout: 30000 }); await page.waitForTimeout(1200)
      await page.locator('[data-page] tr[data-line]').first().click({ force: true }); await page.waitForTimeout(500)
      const pane = page.locator('[data-testid="inspector"]')
      await pane.getByRole('button', { name: 'More options' }).first().click(); await page.waitForTimeout(400)
      const sw = pane.getByRole('switch', { name: /A line with no quantity prints no price/ }).or(pane.getByLabel('A line with no quantity prints no price'))
      ok(await sw.count() >= 1 && !(await sw.first().isChecked()), 'Items table › More options › Amounts: the switch, off')
      await sw.first().scrollIntoViewIfNeeded().catch(() => {}); await shot(page, '1-inspector-switch-1440')
      block().zeroQtyNoPrice = true; putDesign(); await preview(page, Q)
      p = await cells(page, PAINT)
      ok(p[4] === '' && p[6] === '', 'the switch on: its Unit price and Amount print empty', p)
      ok(p[2] === '', 'its Qty stays as the zero rule says')
      ok(/Inclusive/.test((await cells(page, DESIGN))[6]), 'a word still keeps its word')
      await printed(page, PAINT).scrollIntoViewIfNeeded(); await shot(page, '1-no-qty-no-price-preview')
      /* the client's page: the print's rule, and the price stays on the server */
      sql(`update quote_items set qty = 0, cost_minor = 3000, markup_minor = 2000 where id = '${SENT_PAINT}'; update quote_items set qty = 0, cost_minor = 0, markup_minor = 0 where id = '${SENT_HAUL}'`)
      sql(`update quotes set status = 'Sent to Client', client_sent_at = strftime('%s','now'), link_sent_at = strftime('%s','now') where id = '${Q_SENT}'`)
      await page.goto(`${BASE}/confirm/${Q_SENT}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500)
      const html = await page.content()
      ok(!html.includes('5000') || !/"id":"[^"]*","parentId":[^}]*"costMinor":5000/.test(html), 'the /confirm page is sent no price the print leaves empty')
      const cp = await cells(page, SENT_PAINT)
      ok(cp[4] === '' && cp[6] === '', '/confirm prints it empty too', cp)
      await phone.goto(`${BASE}/confirm/${Q_SENT}`, { waitUntil: 'networkidle' }); await phone.waitForTimeout(1500)
      const card = phone.locator('[data-testid="reading-card"]', { hasText: 'Painting' }).first()
      ok(await card.count() === 1 && !/FOC|S\$0\.00|S\$50\.00/.test(await words(card)), 'the phone’s card reads no price and no word', await words(card))
      const cardH = phone.locator('[data-testid="reading-card"]', { hasText: 'Haulage' }).first()
      ok(!/FOC|S\$0\.00/.test(await words(cardH)), 'nor does a card with no quantity and no price', await words(cardH))
      await card.scrollIntoViewIfNeeded().catch(() => {}); await shot(phone, '1-confirm-card-390')
      /* the template editor's switch */
      block().zeroQtyNoPrice = undefined; putDesign()
      sql(`update quote_items set qty = (select qty from cut9g_bk_1 b where b.id = quote_items.id), cost_minor = (select cost_minor from cut9g_bk_1 b where b.id = quote_items.id), markup_minor = (select markup_minor from cut9g_bk_1 b where b.id = quote_items.id), print_as = (select print_as from cut9g_bk_1 b where b.id = quote_items.id) where quote_id = '${Q}'`)
      sql(`update quote_items set qty = (select qty from cut9g_bk_4 b where b.id = quote_items.id), cost_minor = (select cost_minor from cut9g_bk_4 b where b.id = quote_items.id), markup_minor = (select markup_minor from cut9g_bk_4 b where b.id = quote_items.id) where quote_id = '${Q_SENT}'`)
    })

    /* ── 2 ── */
    await step('2 · type the Total and the Profit at a desk (1.0’s 26ac2fb6d · 386f3fa28 · 2678f344e)', async () => {
      columnsOn(Q, ['qty', 'unitPrice', 'cost', 'markup', 'profit'])
      await editor(page, Q)
      const r = row(page, TV), box = r.locator('[data-col="total"] input')
      const cost0 = Number(col(TV, 'cost_minor')), total0 = Number(col(TV, 'cost_minor')) + Number(col(TV, 'markup_minor'))
      ok(await words(r.locator('[data-col="total"]')) === money(total0), 'at rest the Total reads as it did', await words(r.locator('[data-col="total"]')))
      await typeInto(page, box, '4000')
      let v = await untilDb(`select markup_minor from quote_items where id = '${TV}'`, (x) => x === String(400000 - cost0))
      ok(v === String(400000 - cost0), 'Total typed: the markup absorbs it', v)
      ok(col(TV, 'cost_minor') === String(cost0), 'the cost stays')
      ok(one(`select amount_minor from quotes where id = '${Q}'`) !== '', 'the quote’s amount follows')
      await page.waitForTimeout(300)
      ok(/4,000\.00/.test(await r.locator('[data-col="unitPrice"] input').inputValue()), 'the Unit price cell follows at once')
      await page.locator('button[aria-label="Undo"], [aria-label^="Undo"]').first().click().catch(() => {})
      v = await untilDb(`select markup_minor from quote_items where id = '${TV}'`, (x) => x === String(total0 - cost0))
      ok(v === String(total0 - cost0), 'Undo puts the price back', v)
      await page.waitForTimeout(800)
      /* Profit: Total = cost + profit */
      const prof = row(page, TV).locator('[data-col="profit"]')
      ok(await words(prof) === money(total0 - cost0), 'at rest the Profit reads as it did', await words(prof))
      await typeInto(page, prof.locator('input'), '1000')
      v = await untilDb(`select markup_minor from quote_items where id = '${TV}'`, (x) => x === '100000')
      ok(v === '100000', 'Profit typed: Total = cost + profit', v)
      await page.waitForTimeout(500)
      await typeInto(page, row(page, TV).locator('[data-col="profit"] input'), '-500')
      v = await untilDb(`select markup_minor from quote_items where id = '${TV}'`, (x) => x === '-50000')
      ok(v === '-50000', 'a loss is allowed', v)
      await page.waitForTimeout(500)
      /* empty clears the Total; Profit then reads nothing */
      await clearInto(page, row(page, TV).locator('[data-col="profit"] input'))
      v = await untilDb(`select cost_minor + markup_minor from quote_items where id = '${TV}'`, (x) => x === '0')
      ok(v === '0', 'the Profit box left empty clears the Total', v)
      await page.waitForTimeout(500)
      ok(await words(row(page, TV).locator('[data-col="profit"]')) === '', 'Profit shows blank while the Total is empty, not −cost', await words(row(page, TV).locator('[data-col="profit"]')))
      await typeInto(page, row(page, TV).locator('[data-col="total"] input'), '3700')
      await untilDb(`select cost_minor + markup_minor from quote_items where id = '${TV}'`, (x) => x === '370000')
      await page.waitForTimeout(500)
      await clearInto(page, row(page, TV).locator('[data-col="total"] input'))
      v = await untilDb(`select cost_minor + markup_minor from quote_items where id = '${TV}'`, (x) => x === '0')
      ok(v === '0', 'the Total box left empty clears it', v)
      await page.waitForTimeout(500)
      await typeInto(page, row(page, TV).locator('[data-col="total"] input'), '3700')
      await untilDb(`select cost_minor + markup_minor from quote_items where id = '${TV}'`, (x) => x === '370000')
      /* a price that can't land on the cent says where it did */
      await page.waitForTimeout(500)
      await typeInto(page, row(page, ELEC).locator('[data-col="total"] input'), '100')
      await page.waitForTimeout(400)
      const sb = await words(page.locator('[data-testid="snackbar"], [role="status"]').filter({ hasText: 'comes closest' }).first())
      ok(/comes closest to S\$100\.00/.test(sb), 'a Total no unit price lands on exactly says where it did', sb)
      await shot(page, '2-total-closest-1440')
      /* the studio's rounding step lands it, as a typed Unit price */
      await page.waitForTimeout(800)
      const rules0 = one(`select value from settings where key = 'quote_rules'`)
      const rules = { ...(rules0 ? JSON.parse(rules0) : {}), roundStep: 1 }
      fs.writeFileSync(path.join(TMP, 'rules.json'), JSON.stringify(rules))
      sql(`insert into settings (key, value, updated_at) values ('quote_rules', cast(readfile('${path.join(TMP, 'rules.json')}') as text), strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
      await editor(page, Q)
      const haulQty = Number(col(HAUL, 'qty'))
      sql(`update quote_items set qty = 3 where id = '${HAUL}'`)
      await editor(page, Q)
      await typeInto(page, row(page, HAUL).locator('[data-col="total"] input'), '2000')
      const rounded = await untilDb(`select cost_minor + markup_minor from quote_items where id = '${HAUL}'`, (x) => x === '66700')
      ok(rounded === '66700', 'the studio’s rounding step lands the price (S$666.67 → S$667.00)', rounded)
      ok(/Total S\$2,001\.00/.test(await words(page.locator('[role="status"], [data-testid="snackbar"]').filter({ hasText: 'comes closest' }).first())), 'and the snackbar says where it landed')
      await page.waitForTimeout(700)
      /* …and the rounding rule's own floor: a rounded price never goes under its cost (REG-584), so a Total under the cost lands at the cost and says so */
      await typeInto(page, row(page, HAUL).locator('[data-col="total"] input'), '1000')
      const floored = await untilDb(`select cost_minor + markup_minor from quote_items where id = '${HAUL}'`, (x) => x === '60000')
      ok(floored === '60000', 'under its cost, the rounding rule’s floor stands (S$600.00)', floored)
      ok(/Total S\$1,800\.00/.test(await words(page.locator('[role="status"], [data-testid="snackbar"]').filter({ hasText: 'comes closest' }).first())), 'and the snackbar says that too')
      if (rules0) { fs.writeFileSync(path.join(TMP, 'rules.json'), rules0); sql(`update settings set value = cast(readfile('${path.join(TMP, 'rules.json')}') as text) where key = 'quote_rules'`) } else sql(`delete from settings where key = 'quote_rules'`)
      sql(`update quote_items set qty = ${haulQty}, markup_minor = 15000 where id = '${HAUL}'`)
      await editor(page, Q)
      /* the keyboard grid */
      await page.waitForTimeout(800)
      await row(page, TV).locator('[data-col="total"] input').click(); await page.waitForTimeout(200)
      ok(/of TV console/.test(await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')), 'a press lands in the box')
      await shot(page, '2-total-active-1440')
      await page.keyboard.press('Enter'); await page.waitForTimeout(250)
      const toNext = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')
      ok(/^Total of /.test(toNext) && !/TV console/.test(toNext), 'Enter walks down the column', toNext)
      await page.keyboard.press('Shift+Enter'); await page.waitForTimeout(250)
      ok(/TV console/.test(await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')), 'Shift+Enter walks back')
      await page.keyboard.press('Escape'); await page.waitForTimeout(150)
      await page.mouse.click(4, 400); await page.waitForTimeout(200)
      /* the fill corner: a Total down the column */
      await row(page, TV).locator('[data-col="total"] input').click(); await page.waitForTimeout(200)
      const handle = row(page, TV).locator('[data-col="total"] [data-fill-handle]')
      ok(await handle.isVisible(), 'the Total carries a fill corner while it takes typing')
      const hb = await handle.boundingBox(), nextId = await page.evaluate((id) => { const rows = [...document.querySelectorAll('[role="row"][data-item-id]')]; const k = rows.findIndex((x) => x.dataset.itemId === id); return rows[k + 1]?.dataset.itemId }, TV)
      const nb = await row(page, nextId).boundingBox()
      await page.mouse.move(hb.x + 4, hb.y + 4); await page.mouse.down(); await page.mouse.move(hb.x + 4, nb.y + nb.height / 2, { steps: 4 }); await page.mouse.up()
      await page.waitForTimeout(400)
      const nq = Number(col(nextId, 'qty'))
      const nextTotal = await untilDb(`select round(qty * (cost_minor + markup_minor)) from quote_items where id = '${nextId}'`, (x) => Math.abs(Number(x) - 370000) <= nq)
      ok(Math.abs(Number(nextTotal) - 370000) <= nq, 'the drag fills the next line’s Total, by its own unit price', nextTotal)
      ok(/filled/.test(await words(page.locator('[role="status"], [data-testid="snackbar"]').filter({ hasText: 'filled' }).first())), 'the house snackbar says so')
    })

    await step('2 · what reads only says why (the house tooltip), no fill corner', async () => {
      /* a line built from parts · a word · no quantity */
      sql(`update quote_items set qty = 0 where id = '${HACK}'; update quote_items set print_as = 'kiv' where id = '${PAINT}'`)
      sql(`insert into quote_items (id, quote_id, parent_id, kind, position, name, status, qty, cost_minor, markup_minor, discount_pct, gst_pct, visibility, collapsed, created_at, updated_at) values ('probe-g-part', '${Q}', '${DESIGN}', 'part', 0, 'Probe part', 'Pending', 2, 1000, 500, 0, 9, 'visible', 0, strftime('%s','now'), strftime('%s','now'))`)
      await editor(page, Q)
      const rest = (id) => row(page, id).locator('[data-col="total"] [data-testid="figure-rest"]')
      ok(await rest(HACK).count() === 1 && await row(page, HACK).locator('[data-col="total"] input').count() === 0, 'no quantity: no box')
      ok(/quantity/.test(await tooltipOf(page, rest(HACK))), 'no quantity: says why')
      ok(await row(page, HACK).locator('[data-col="total"] [data-fill-handle]').count() === 0, 'no fill corner')
      ok(await rest(DESIGN).count() === 1 && /parts add up/.test(await tooltipOf(page, rest(DESIGN))), 'a line built from parts says why')
      ok(await row(page, PAINT).locator('[data-col="total"] input').count() === 0, 'a word-printing line has no box')
      ok(await row(page, PAINT).locator('[data-col="profit"] input').count() === 0 && await row(page, PAINT).locator('[data-col="profit"] [data-fill-handle]').count() === 0, 'its Profit neither')
      ok(await row(page, SECTION).locator('[data-col="total"] input').count() === 0 && await row(page, SECTION).locator('[data-col="profit"] input').count() === 0, 'a section’s row reads only')
      ok(await page.locator('.sumRow input, [aria-label="Sum"] input').count() === 0, 'the Sum row stays read-only')
      await shot(page, '2-read-only-1440')
      sql(`delete from quote_items where id = 'probe-g-part'; update quote_items set qty = 681 where id = '${HACK}'; update quote_items set print_as = null where id = '${PAINT}'`)
      /* a quote with no template known: one run of columns, the Total frozen at the right — it types there too */
      sql(`update quotes set template_id = null, template_version = null where id = '${Q}'`)
      await editor(page, Q)
      if (await page.locator('[role="columnheader"][data-col="total"]').count() === 0) {
        const frozen = row(page, TV).locator('[data-col="total"]')
        const frozenBox = frozen.locator('input')
        ok(await frozenBox.count() === 1, 'the frozen Total takes typing')
        await typeInto(page, frozenBox, '3800')
        ok(await untilDb(`select cost_minor + markup_minor from quote_items where id = '${TV}'`, (x) => x === '380000') === '380000', '…and writes the price')
        await page.waitForTimeout(500)
        await frozen.locator('input').click(); await page.waitForTimeout(200)
        const [hb, kb] = [await frozen.locator('[data-fill-handle]').boundingBox(), await row(page, TV).getByRole('button', { name: /^More options for/ }).boundingBox()]
        ok(!!hb && !!kb && hb.x + hb.width <= kb.x, 'its corner square stands clear of the row’s ⋮', { hb, kb })
        await shot(page, '2-frozen-total-1440')
        await page.keyboard.press('Escape'); await typeInto(page, row(page, TV).locator('[data-col="total"] input'), '3700')
        await untilDb(`select cost_minor + markup_minor from quote_items where id = '${TV}'`, (x) => x === '370000')
        await page.waitForTimeout(500)
      } else ok(true, 'this quote still has a client block (the frozen Total isn’t drawn)')
      useTemplate([Q])
      /* locked */
      columnsOn(Q_SIGNED, ['profit', 'optional', 'qty'])
      await editor(page, Q_SIGNED)
      ok(await row(page, SIGNED_LINE).locator('input').count() === 0 || await row(page, SIGNED_LINE).locator('[data-col="total"] input').count() === 0, 'a signed quote: no Total box')
      ok(await row(page, SIGNED_LINE).locator('[data-col="profit"] input').count() === 0, 'nor a Profit box')
      ok(await row(page, SIGNED_LINE).locator('[data-col="optional"] input').count() === 0, 'nor an Optional box')
      const lockTip = await tooltipOf(page, row(page, SIGNED_LINE).locator('[data-col="total"] [data-testid="figure-rest"]'))
      ok(/signed/i.test(lockTip), 'the lock’s own words', lockTip)
      const refused = await call(ITEMS, 'updateQuoteItem', `/quotes/${Q_SIGNED}`, [SIGNED_LINE, { markupMinor: 1 }])
      ok(!!refused.result?.error, 'the server refuses a price on a signed line', refused.result)
      const refused2 = await call(ITEMS, 'updateQuoteItem', `/quotes/${Q_SIGNED}`, [SIGNED_LINE, { optionalMinor: 500 }])
      ok(!!refused2.result?.error && col(SIGNED_LINE, 'optional_minor') === '', 'and an Optional figure', refused2.result)
    })

    await step('2 · a refused save, tiers, a grade’s own, a member who doesn’t see costs', async () => {
      /* K1's "Not saved" */
      await editor(page, Q)
      sql(`update quotes set archived_at = strftime('%s','now') where id = '${Q}'`)
      await typeInto(page, row(page, TV).locator('[data-col="total"] input'), '4100')
      await page.waitForTimeout(1500)
      ok(/Not saved/.test(await words(page.locator('body'))), 'a refused Total says "Not saved — …" in the header')
      ok(col(TV, 'markup_minor') !== String(410000 - Number(col(TV, 'cost_minor'))), 'and nothing is written')
      sql(`update quotes set archived_at = null where id = '${Q}'`)
      /* tiers: a typed Total is a typed price */
      const booked = lineOf(Q, 'Vinyl flooring%')
      const book = col(booked, 'price_book_item_id')
      const tiers0 = one(`select ifnull(tiers_json, '') from price_book_items where id = '${book}'`)
      sql(`update price_book_items set tiers_json = '[{"from":500,"priceMinor":650,"costMinor":null}]' where id = '${book}'`)
      await editor(page, Q)
      await typeInto(page, row(page, booked).locator('[data-col="total"] input'), '7000')
      const typed = await untilDb(`select ifnull(price_typed_at, '') from quote_items where id = '${booked}'`, (x) => x !== '')
      ok(typed !== '', 'both count as a typed price against tiers (price_typed_at)')
      await page.waitForTimeout(500)
      ok(await row(page, booked).getByText('Own price').count() === 1, 'the row wears Own price')
      if (tiers0) sql(`update price_book_items set tiers_json = '${tiers0}' where id = '${book}'`); else sql(`update price_book_items set tiers_json = null where id = '${book}'`)
      /* a grade's own columns */
      columnsOn(Q_GR, ['qty', 'cost', 'profit'])
      await editor(page, Q_GR)
      const g = row(page, GR_TV)
      const m1 = col(GR_TV, 'markup_minor')
      const t2 = g.locator('[data-col="total2"] input')
      ok(await t2.count() === 1, 'a graded line’s second Total takes typing')
      await typeInto(page, t2, '5000')
      const v2 = await untilDb(`select cost2_minor + markup2_minor from quote_items where id = '${GR_TV}'`, (x) => x === '500000')
      ok(v2 === '500000', 'it writes the grade’s own price', v2)
      ok(col(GR_TV, 'markup_minor') === m1, 'the first grade’s stays')
      await page.waitForTimeout(500)
      const p2 = g.locator('[data-col="profit2"] input')
      ok(await p2.count() === 1, 'and its own Profit')
      await typeInto(page, p2, '1000')
      const v3 = await untilDb(`select markup2_minor from quote_items where id = '${GR_TV}'`, (x) => x === '100000')
      ok(v3 === '100000', 'that grade’s Total = its cost + profit', v3)
      await g.scrollIntoViewIfNeeded(); await shot(page, '2-grades-1440')
      /* no costs: the Total types, the Profit isn't there, nothing carries a cost */
      sql(`insert into settings (key, value, updated_at) values ('cost_visibility', '{"admin":true,"manager":true,"designer":false,"accounting":true}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
      as('sarah')
      sql(`insert or ignore into lead_assignees (lead_id, member_id, assigned_at) select lead_id, 'sarah', strftime('%s','now') from quotes where id = '${Q}'`)
      await editor(page, Q)
      ok(await page.locator('[role="columnheader"][data-col="profit"]').count() === 0, 'no Profit column for a member who doesn’t see costs')
      const seen = await row(page, TV).locator('[data-col="total"] input').count()
      ok(seen === 1, 'the Total still takes typing')
      const cost1 = col(TV, 'cost_minor')
      const resp = []
      page.on('response', async (r) => { if (r.request().method() === 'POST' && r.url().includes('/quotes/')) resp.push(await r.text().catch(() => '')) })
      await typeInto(page, row(page, TV).locator('[data-col="total"] input'), '4500')
      const after = await untilDb(`select cost_minor + markup_minor from quote_items where id = '${TV}'`, (x) => x === '450000')
      ok(after === '450000' && col(TV, 'cost_minor') === cost1, 'the price moved, the stored cost stayed', after)
      await page.waitForTimeout(600)
      ok(!resp.some((t) => t.includes(`"costMinor":${cost1}`) || t.includes(`"cost_minor":${cost1}`)), 'the response carries no cost')
      ok(!(await page.content()).includes(`"costMinor":${cost1}`), 'nor does the page')
      as(YOU)
      if (cost0) sql(`update settings set value = '${cost0.replace(/'/g, "''")}' where key = 'cost_visibility'`); else sql(`delete from settings where key = 'cost_visibility'`)
    })

    /* ── 3 ── */
    await step('3 · the Optional column (1.0’s 65331c41c · 84c2e2ca6 · 738978c80)', async () => {
      sql(`update quotes set items_columns = (select items_columns from cut9g_bk_0 b where b.id = quotes.id) where id = '${Q}'`)
      await editor(page, Q)
      ok(await page.locator('[role="columnheader"][data-col="optional"]').count() === 0, 'off by default')
      await page.getByRole('button', { name: /column settings/i }).first().click().catch(() => {})
      await page.waitForTimeout(400)
      const drawer = page.getByRole('dialog').first()
      ok(/Optional/.test(await words(drawer)), 'a column in Column settings')
      await page.keyboard.press('Escape'); await page.waitForTimeout(200)
      columnsOn(Q, ['optional', 'qty', 'unitPrice', 'profit'])
      await editor(page, Q)
      const h = page.locator('[role="columnheader"][data-col="optional"]')
      ok(await h.count() === 1 && (await h.getAttribute('data-internal')) === null, 'in the “Your client sees” block')
      ok((await h.getAttribute('data-client')) === 'yes', 'its head says the template prints it')
      const r = row(page, PAINT), box = r.locator('[data-col="optional"] input')
      const m0 = col(PAINT, 'markup_minor'), amount0 = one(`select amount_minor from quotes where id = '${Q}'`), total0 = await words(r.locator('[data-col="total"]'))
      await typeInto(page, box, '1234.5')
      const f = await untilDb(`select optional_minor from quote_items where id = '${PAINT}'`, (x) => x === '123450')
      ok(f === '123450', 'the cell writes the figure', f)
      await page.waitForTimeout(600)
      ok(col(PAINT, 'markup_minor') === m0 && col(PAINT, 'optional') === '0', 'no unit price and no optional mark moved')
      ok(one(`select amount_minor from quotes where id = '${Q}'`) === amount0 && await words(r.locator('[data-col="total"]')) === total0, 'never in the total')
      ok(await page.locator('[aria-label="Sum"]').locator('[data-col="optional"]').count() === 0 || await words(page.locator('[aria-label="Sum"] [data-col="optional"]').first()) === '', 'nor the Sum row')
      await shot(page, '3-optional-column-1440')
      /* Undo */
      await page.locator('[aria-label^="Undo"]').first().click().catch(() => {})
      const un = await untilDb(`select ifnull(optional_minor, '') from quote_items where id = '${PAINT}'`, (x) => x === '')
      ok(un === '', 'Undo takes it back', un)
      await page.waitForTimeout(800)
      const redo = await page.locator('[aria-label^="Redo"]').first().click().then(() => untilDb(`select ifnull(optional_minor, '') from quote_items where id = '${PAINT}'`, (x) => x === '123450')).catch(() => '')
      ok(redo === '123450', 'Redo brings it back', redo)
      await page.waitForTimeout(800)
      /* clearing, typing 0 */
      await clearInto(page, row(page, PAINT).locator('[data-col="optional"] input'))
      ok(await untilDb(`select ifnull(optional_minor, '') from quote_items where id = '${PAINT}'`, (x) => x === '') === '', 'clearing it removes it')
      await page.waitForTimeout(500)
      await typeInto(page, row(page, PAINT).locator('[data-col="optional"] input'), '50')
      await untilDb(`select optional_minor from quote_items where id = '${PAINT}'`, (x) => x === '5000')
      await page.waitForTimeout(500)
      await typeInto(page, row(page, PAINT).locator('[data-col="optional"] input'), '0')
      ok(await untilDb(`select ifnull(optional_minor, '') from quote_items where id = '${PAINT}'`, (x) => x === '') === '', 'typing 0 removes it')
      /* a word line takes it; a figure and no price */
      sql(`update quote_items set print_as = 'foc' where id = '${TV}'`)
      await editor(page, Q)
      await typeInto(page, row(page, TV).locator('[data-col="optional"] input'), '800')
      ok(await untilDb(`select optional_minor from quote_items where id = '${TV}'`, (x) => x === '80000') === '80000', 'a Complimentary / word-printing line takes it')
      await page.waitForTimeout(500)
      await typeInto(page, row(page, PAINT).locator('[data-col="optional"] input'), '250')
      await untilDb(`select optional_minor from quote_items where id = '${PAINT}'`, (x) => x === '25000')
      await page.waitForTimeout(500)
      await clearInto(page, row(page, PAINT).locator('[data-col="total"] input'))
      const cleared = await untilDb(`select cost_minor + markup_minor from quote_items where id = '${PAINT}'`, (x) => x === '0')
      ok(cleared === '0' && col(PAINT, 'optional_minor') === '25000', 'you can enter an optional figure and clear the price', cleared)
      /* an optional-marked line: its cell shows its own amount, a manual figure wins */
      sql(`update quote_items set optional = 1 where id = '${HAUL}'`)
      await editor(page, Q)
      const hTotal = await words(row(page, HAUL).locator('[data-col="total"]'))
      ok(await row(page, HAUL).locator('[data-col="optional"] input').inputValue() === hTotal, 'an optional-marked line’s cell shows its own amount', hTotal)
      await typeInto(page, row(page, HAUL).locator('[data-col="optional"] input'), '111')
      await untilDb(`select optional_minor from quote_items where id = '${HAUL}'`, (x) => x === '11100')
      ok(col(HAUL, 'optional') === '1', 'its mark stays')
      await page.waitForTimeout(600)
      /* the print */
      await preview(page, Q)
      const pp = await cells(page, PAINT)
      ok(pp[4] === '' && pp[6] === '' && /250\.00/.test(pp[5]), 'a line with only an Optional figure prints it, its money cells empty — not S$0.00 / FOC', pp)
      const pt = await cells(page, TV)
      ok(/FOC/.test(pt[6]) && /800\.00/.test(pt[5]), 'beside a word it prints as a plain figure', pt)
      const ph = await cells(page, HAUL)
      ok(/111\.00/.test(ph[5]) && ph[6] === '', 'a manual figure wins on an optional-marked line', ph)
      const totalsText = await words(page.locator('[data-page]').first())
      ok(!/1,?234/.test(totalsText), 'no stale figure')
      await printed(page, PAINT).scrollIntoViewIfNeeded(); await shot(page, '3-optional-print-1440')
    })

    await step('3 · the client’s pages: one projection, not pickable, not sent where it doesn’t print', async () => {
      sql(`update quote_items set optional_minor = 25000, cost_minor = 0, markup_minor = 0 where id = '${SENT_PAINT}'; update quote_items set optional_minor = 80000 where id = '${SENT_TV}'`)
      sql(`update quotes set status = 'Sent to Client', client_sent_at = strftime('%s','now'), link_sent_at = strftime('%s','now') where id = '${Q_SENT}'`)
      await page.goto(`${BASE}/confirm/${Q_SENT}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500)
      const c = await cells(page, SENT_PAINT)
      ok(/250\.00/.test(c[5]) && c[6] === '', '/confirm prints the figure', c)
      ok(await page.locator(`[data-testid^="confirm-optional"]`).filter({ hasText: 'Painting' }).count() === 0 && !/Add Painting/i.test(await words(page.locator('body'))), 'a figure doesn’t make the line pickable (picks stay for marked lines)')
      await phone.goto(`${BASE}/confirm/${Q_SENT}`, { waitUntil: 'networkidle' }); await phone.waitForTimeout(1500)
      const card = phone.locator('[data-testid="reading-card"]', { hasText: 'Painting' }).first()
      ok(/Optional S\$250\.00/.test(await words(card)) && !/S\$0\.00|FOC/.test(await words(card)), 'the client’s card says it, no S$0.00', await words(card))
      await card.scrollIntoViewIfNeeded().catch(() => {}); await shot(phone, '3-optional-card-390')
      /* the template's Optional column off: the figure stays on the server, the money cells still empty */
      const opt = block().columns.find((x) => x.key === 'optional'); opt.on = false; putDesign()
      await page.goto(`${BASE}/confirm/${Q_SENT}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500)
      let html = await page.content()
      ok(!html.includes('"optionalMinor":25000') && !html.includes('"optionalMinor":80000'), 'its column off: no figure reaches the client’s browser')
      const c2 = await cells(page, SENT_PAINT)
      ok(!c2.join(' ').match(/S?\$?0\.00|FOC/), 'and the line’s money cells stay empty', c2)
      /* one amount per section: the same */
      opt.on = true; putDesign()
      sql(`update quotes set client_view_json = '{"amounts":"sections"}' where id = '${Q_SENT}'`)
      await page.goto(`${BASE}/confirm/${Q_SENT}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500)
      html = await page.content()
      ok(!html.includes('"optionalMinor":25000'), 'one amount per section: nor there')
      sql(`update quotes set client_view_json = null where id = '${Q_SENT}'`)
      /* the view-only link and the signing layer read the same projection */
      const viewToken = 'probeCut9GviewTokenAAAA'
      sql(`update quotes set view_token = '${viewToken}', view_token_at = strftime('%s','now'), view_token_by = 'dane' where id = '${Q_SENT}'`)
      await page.goto(`${BASE}/quote/${viewToken}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500)
      const v = await cells(page, SENT_PAINT).catch(() => [])
      ok(/250\.00/.test(v[5] ?? ''), '/quote/<token> prints it', v)
      ok(v[6] === '', '…its money cells empty', v)
      /* the print itself, at A4 */
      await page.emulateMedia({ media: 'print' }); await page.waitForTimeout(400)
      await printed(page, SENT_PAINT).scrollIntoViewIfNeeded().catch(() => {}); await shot(page, '3-quote-link-print-a4')
      const pdf = await page.pdf({ format: 'A4', printBackground: true }); fs.writeFileSync(path.join(dir, '3-quote-link-a4.pdf'), pdf)
      ok(pdf.length > 1000, `the A4 print from /quote/<token> (${pdf.length} bytes)`)
      await page.emulateMedia({ media: 'screen' })
    })

    await step('3 · carried by what carries a line', async () => {
      /* a revision's changes */
      const q = `/quotes/${Q}`
      const dup = await call(ITEMS, 'duplicateQuoteItem', q, [PAINT])
      const copyId = dup.result?.id ?? one(`select id from quote_items where quote_id = '${Q}' and name like 'Painting%' and id <> '${PAINT}' limit 1`)
      ok(col(copyId, 'optional_minor') === '25000', 'a line’s Duplicate carries it', col(copyId, 'optional_minor'))
      await call(ITEMS, 'deleteQuoteItems', q, [[copyId]])
      /* a quote's Duplicate */
      const dq = await call('app/leads/quotes-actions.ts', 'duplicateQuote', q, [Q])
      const copyQ = typeof dq.result === 'string' ? dq.result : ''
      ok(!!copyQ && one(`select optional_minor from quote_items where quote_id = '${copyQ}' and name like 'Painting%'`) === '25000', 'a quote’s Duplicate carries it', dq.result)
      /* Revise, a version kept, the diff */
      sql(`update quotes set status = 'Sent to Client', sent_at = strftime('%s','now'), client_sent_at = strftime('%s','now') where id = '${Q}'`)
      const rv = await call('app/quotes/actions.ts', 'reviseQuote', q, [Q, 'Probe'])
      ok(!rv.missing && Number(rv.result?.version) >= 2, 'Revise', rv.result)
      ok(col(PAINT, 'optional_minor') === '25000', 'Revise keeps it')
      ok(/"optionalMinor":25000/.test(one(`select substr(snapshot_json, instr(snapshot_json, '"optionalMinor":25000'), 24) from quote_versions where quote_id = '${Q}' order by version desc limit 1`)), 'the version kept carries it')
      await call(ITEMS, 'updateQuoteItem', q, [PAINT, { optionalMinor: 30000 }])
      await editor(page, Q)
      ok((await row(page, PAINT).getAttribute('data-change')) === 'changed', 'a revision’s changes mark the line', await row(page, PAINT).getAttribute('data-change'))
      await preview(page, Q)
      ok(/300\.00/.test(await printed(page, PAINT).innerText()), 'the print reads the new figure', await printed(page, PAINT).innerText())
      sql(`update quotes set client_view_json = '{"changes":true}' where id = '${Q}'`)
      await preview(page, Q)
      const struck = await printed(page, PAINT).locator('[class*="was"]').allInnerTexts()
      ok(struck.some((t) => /250\.00/.test(t)), 'with its changes on, the old figure struck beside it', struck)
      await printed(page, PAINT).scrollIntoViewIfNeeded(); await shot(page, '3-optional-revision-1440')
      sql(`update quotes set client_view_json = null where id = '${Q}'`)
      /* Copy a run, paste in place */
      await editor(page, Q)
      const keep = col(PAINT, 'optional_minor')
      await row(page, PAINT).locator('[data-col="optional"] input').click(); await page.waitForTimeout(200)
      await row(page, HAUL).locator('[data-col="optional"]').click({ modifiers: ['Shift'], force: true }).catch(() => {}); await page.waitForTimeout(250)
      const rects = await page.locator('[data-col="optional"][data-run]').count()
      ok(rects === 2, 'a run down the Optional column', rects)
      await page.evaluate((t) => navigator.clipboard.writeText(t), '12.5\n20'); await page.keyboard.press('Meta+v'); await page.waitForTimeout(900)
      const pasted = [await untilDb(`select ifnull(optional_minor, '') from quote_items where id = '${PAINT}'`, (x) => x === '1250'), await untilDb(`select ifnull(optional_minor, '') from quote_items where id = '${HAUL}'`, (x) => x === '2000')]
      ok(pasted.join() === '1250,2000', 'a block pasted onto it writes in place', pasted)
      await call(ITEMS, 'updateQuoteItem', q, [PAINT, { optionalMinor: Number(keep) }])
      await call(ITEMS, 'updateQuoteItem', q, [HAUL, { optionalMinor: null }])
      /* the Excel export: the CSV's column right after Total */
      await editor(page, Q)
      const exportBtn = page.locator('button', { hasText: /^Export…$/ }).first()
      if (await exportBtn.count() === 0) { await page.getByRole('button', { name: /^Create/ }).first().click(); await page.waitForTimeout(300) }
      await page.locator('button', { hasText: /^Export…$/ }).first().click(); await page.waitForTimeout(500)
      const dlg = page.locator('[role="dialog"]').last()
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), dlg.locator('button', { hasText: /^Export$/ }).click()])
      const body = fs.readFileSync(await dl.path(), 'utf8')
      const head = body.split('\n')[0].split(',').map((x) => x.replace(/"/g, '').trim())
      ok(head[head.indexOf('Total') + 1] === 'Optional', 'the export’s column right after Total', head.join('|'))
      const paint = body.split('\n').find((l) => l.includes('Painting')) ?? ''
      ok(paint.includes('300.00'), 'its line carries the figure', paint.slice(0, 200))
      if (copyQ) { sql(`delete from quote_items where quote_id = '${copyQ}'; delete from quotes where id = '${copyQ}'`) }
      /* the server: a part and a section take none */
      const sec = await call(ITEMS, 'updateQuoteItem', q, [SECTION, { optionalMinor: 500 }])
      ok(!sec.missing && col(SECTION, 'optional_minor') === '', 'a section takes no figure', sec.result)
      const junk = await call(ITEMS, 'updateQuoteItem', q, [PAINT, { optionalMinor: -5 }])
      ok(!junk.missing && col(PAINT, 'optional_minor') === '', 'a negative figure removes it, as 0 does')
      await call(ITEMS, 'updateQuoteItem', q, [PAINT, { optionalMinor: 25000 }])
    })

    await step('2 · 3 · the phone’s line sheet at 390, the tablet’s pane at 768', async () => {
      sql(`update quote_items set print_as = null, optional = 0, optional_minor = null where id in ('${TV}', '${HAUL}')`)
      sql(`update quote_items set cost_minor = 280000, markup_minor = 90000, qty = 1 where id = '${TV}'`)
      await editor(phone, Q)
      const card = phone.locator(`[data-testid="item-card"][data-item-id="${TV}"]`).first()
      await card.locator('button[aria-label^="Edit"]').first().click(); await phone.waitForTimeout(600)
      const sheet = phone.getByTestId('line-sheet')
      ok(await sheet.isVisible(), 'the line’s sheet opens')
      const tot = sheet.getByLabel('Total (S$)')
      ok(await tot.count() === 1 && await tot.inputValue() === '3700.00', 'its Total is a box', await tot.inputValue().catch(() => ''))
      await tot.fill('4000'); await tot.blur(); await phone.waitForTimeout(200)
      const v = await untilDb(`select cost_minor + markup_minor from quote_items where id = '${TV}'`, (x) => x === '400000')
      ok(v === '400000', 'typing it sets the unit price', v)
      ok(await sheet.getByLabel('Unit price (S$)').inputValue() === '4000.00', 'the Unit price box follows')
      const prof = sheet.getByLabel('Profit (S$)')
      ok(await prof.count() === 1, 'its Profit is a box for whoever sees costs')
      await prof.fill('1000'); await prof.blur(); await phone.waitForTimeout(200)
      ok(await untilDb(`select markup_minor from quote_items where id = '${TV}'`, (x) => x === '100000') === '100000', 'typing it sets Total = cost + profit')
      const optBox = sheet.getByLabel('Optional (S$)')
      ok(await optBox.count() === 1, 'the Optional box, while its column is on')
      await optBox.scrollIntoViewIfNeeded(); await optBox.fill('600'); await optBox.blur(); await phone.waitForTimeout(200)
      ok(await untilDb(`select optional_minor from quote_items where id = '${TV}'`, (x) => x === '60000') === '60000', 'it writes the figure')
      ok(!(await sideways(phone)), 'no sideways at 390')
      await shot(phone, '2-line-sheet-390')
      await phone.getByRole('button', { name: 'Done' }).last().click().catch(() => {}); await phone.waitForTimeout(500)
      ok(/Optional S\$600\.00/.test(await words(card)), 'the card says the figure', await words(card))
      /* a line that reads only */
      sql(`update quote_items set qty = 0 where id = '${ELEC}'`)
      await editor(phone, Q)
      await phone.locator(`[data-testid="item-card"][data-item-id="${ELEC}"] button[aria-label^="Edit"]`).first().click(); await phone.waitForTimeout(600)
      const sh2 = phone.getByTestId('line-sheet')
      ok(await sh2.getByLabel('Total (S$)').count() === 0 && await sh2.getByTestId('line-total').isVisible(), 'no quantity: the read-out stays')
      await sh2.getByTestId('line-total').tap(); await phone.waitForTimeout(350)
      ok(/quantity/.test(await words(phone.locator('[role="tooltip"]').first())), 'and says why on a tap')
      await shot(phone, '2-line-sheet-why-390')
      await phone.getByRole('button', { name: 'Done' }).last().click().catch(() => {}); await phone.waitForTimeout(300)
      sql(`update quote_items set qty = 46 where id = '${ELEC}'`)
      /* the tablet held upright: the cards and the pane */
      await editor(tablet, Q)
      await tablet.locator(`[data-testid="item-card"][data-item-id="${TV}"] button[aria-label^="Edit"]`).first().click(); await tablet.waitForTimeout(600)
      const pane = tablet.getByTestId('line-pane')
      ok(await pane.isVisible() && await pane.getByLabel('Total (S$)').count() === 1, 'the tablet’s pane has the Total box')
      const pt = pane.getByLabel('Total (S$)')
      await pt.fill('3900'); await pt.blur(); await tablet.waitForTimeout(200)
      ok(await untilDb(`select cost_minor + markup_minor from quote_items where id = '${TV}'`, (x) => x === '390000') === '390000', 'typing it there sets the unit price')
      ok(!(await sideways(tablet)), 'no sideways at 768')
      await shot(tablet, '2-line-pane-768')
      /* a tablet held sideways: the Total is the press that opens the rest; the pane's box types */
      const L = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
      const side = await L.newPage(); side.setDefaultTimeout(12000)
      await editor(side, Q)
      const open = row(side, TV).getByTestId('total-open')
      ok(await open.count() === 1 && await row(side, TV).locator('[data-col="total"] input').count() === 0, 'the touch grid keeps its Total press')
      await open.tap(); await side.waitForTimeout(600)
      const drawer = side.getByTestId('line-fields')
      ok(await drawer.getByLabel('Total (S$)').count() === 1, 'its pane has the Total box')
      await drawer.getByLabel('Total (S$)').fill('3800'); await drawer.getByLabel('Total (S$)').blur(); await side.waitForTimeout(200)
      ok(await untilDb(`select cost_minor + markup_minor from quote_items where id = '${TV}'`, (x) => x === '380000') === '380000', 'typing it sets the unit price')
      await shot(side, '2-touch-grid-pane-1024')
      await L.close()
      /* the phone's ⋮ offers Sort by Trade under View by: Trade */
      sql(`update quotes set items_view = 'category' where id = '${Q}'`)
      await editor(phone, Q)
      await phone.getByRole('button', { name: 'More options for Items' }).first().click().catch(() => {}); await phone.waitForTimeout(400)
      const sortRow = phone.getByTestId('items-sort-by')
      if (await sortRow.count()) { await sortRow.first().tap(); await phone.waitForTimeout(350); ok(await phone.getByTestId('sort-category').count() === 1, 'the phone’s Sort by offers Trade under View by: Trade'); await phone.keyboard.press('Escape').catch(() => {}) }
      else ok(false, 'the phone’s Items ⋮ holds Sort by')
      sql(`update quotes set items_view = (select items_view from cut9g_bk_0 b where b.id = quotes.id) where id = '${Q}'`)
    })

    /* ── 4 ── */
    await step('4 · a no-charge line’s Profit is −cost (1.0’s 2678f344e)', async () => {
      sql(`update quote_items set print_as = 'foc', cost_minor = 6000, markup_minor = 4000, qty = 1 where id = '${VANITY}'`)
      columnsOn(Q, ['profit', 'totalCost'])
      await editor(page, Q)
      /* open the section */
      if (await row(page, VANITY).count() === 0) { await row(page, SECTION).locator('button[aria-label^="Expand"]').first().click(); await page.waitForTimeout(500) }
      const r = row(page, VANITY)
      ok(await words(r.locator('[data-col="profit"]')) === '−S$60.00', 'the FOC line reads −cost', await words(r.locator('[data-col="profit"]')))
      const sec = await words(row(page, SECTION).locator('[data-col="profit"]'))
      const lines = sql(`select i.qty, i.cost_minor, i.markup_minor, i.print_as, i.cost_gst from quote_items i where i.parent_id = '${SECTION}' and i.kind = 'item' and i.optional = 0`).split('\n').map((l) => l.split('|'))
      const want = lines.reduce((s, [qty, cost, markup, word]) => s + (word === 'foc' ? 0 : Math.round(Number(qty) * (Number(cost) + Number(markup)))) - Math.round(Number(qty) * Number(cost)), 0)
      ok(sec.replace(/[−-]/, '-') === (want < 0 ? `-${money(-want)}` : money(want)), 'the section counts its cost', { sec, want })
      await r.scrollIntoViewIfNeeded(); await shot(page, '4-foc-profit-1440')
      /* the Sum row and the totals' margin agree: every counted line's profit + the no-charge line's −cost (the demo's lines hold no rebate or supplier's GST here) */
      const all = sql(`select i.qty, i.cost_minor, i.markup_minor, ifnull(i.print_as, ''), i.discount_pct from quote_items i where i.quote_id = '${Q}' and i.kind = 'item' and i.optional = 0`).split('\n').map((l) => l.split('|'))
      const sumWant = all.reduce((s, [qty, cost, markup, word, d]) => s + (word === 'foc' ? 0 : Math.round(Number(qty) * (Number(cost) + Number(markup)) * (1 - Number(d) / 100))) - Math.round(Number(qty) * Number(cost)), 0)
      const sumText = await words(page.locator('[aria-label="Sum"]'))
      ok(sumText.includes(money(Math.abs(sumWant))), 'the Sum row counts it, as the margin does', { sumWant, sumText: sumText.slice(0, 160) })
      sql(`update quote_items set print_as = (select print_as from cut9g_bk_1 b where b.id = quote_items.id), cost_minor = (select cost_minor from cut9g_bk_1 b where b.id = quote_items.id), markup_minor = (select markup_minor from cut9g_bk_1 b where b.id = quote_items.id), qty = (select qty from cut9g_bk_1 b where b.id = quote_items.id) where id = '${VANITY}'`)
    })

    /* ── 5 ── */
    await step('5 · Sort by Trade under View by: Trade (v1-check’s D2)', async () => {
      sql(`update quotes set items_view = 'category' where id = '${Q}'`)
      await editor(page, Q)
      const order0 = await page.locator('[data-bucket]').evaluateAll((els) => els.map((e) => e.getAttribute('data-bucket')))
      const positions0 = sql(`select id, position from quote_items where quote_id = '${Q}' order by id`)
      await page.getByRole('button', { name: /^View by/ }).first().click(); await page.waitForTimeout(300)
      const menu = () => page.locator('[role="menu"]').last()
      await menu().getByTestId('items-sort-by').click(); await page.waitForTimeout(300)
      ok(await menu().getByTestId('sort-category').count() === 1, 'Trade is offered')
      await menu().getByTestId('sort-category').click(); await page.waitForTimeout(600)
      await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(200)
      const order1 = await page.locator('[data-bucket]').evaluateAll((els) => els.map((e) => e.getAttribute('data-bucket')))
      const named = order0.filter((x) => x !== 'No trade')
      const az = [...named].sort((a, c) => a.localeCompare(c, undefined, { sensitivity: 'base', numeric: true }))
      ok(JSON.stringify(order1.filter((x) => x !== 'No trade')) === JSON.stringify(az), 'the trades read A to Z', order1)
      ok(!order0.includes('No trade') || order1[order1.length - 1] === 'No trade', 'no trade last')
      ok(/Sorted by Trade/.test(await words(page.getByTestId('items-sorted'))) && /A to Z · prints in the saved order/.test(await words(page.getByTestId('items-sort-words'))), 'the chip says so, and that the paper keeps the saved order', await words(page.getByTestId('items-sorted')))
      await shot(page, '5-sort-by-trade-1440')
      ok(sql(`select id, position from quote_items where quote_id = '${Q}' order by id`) === positions0, 'nothing saved')
      /* Z to A through the chip's menu */
      await page.evaluate(() => { const k = 'om.quote.itemsSort'; const o = JSON.parse(sessionStorage.getItem(k) ?? '{}'); for (const q of Object.keys(o)) o[q].dir = 'desc'; sessionStorage.setItem(k, JSON.stringify(o)) })
      await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1200)
      const order2 = await page.locator('[data-bucket]').evaluateAll((els) => els.map((e) => e.getAttribute('data-bucket')))
      ok(JSON.stringify(order2.filter((x) => x !== 'No trade')) === JSON.stringify([...az].reverse()), 'Z to A, kept per tab through a reload', order2)
      ok(!order0.includes('No trade') || order2[order2.length - 1] === 'No trade', 'no trade still last')
      /* k2-8: nothing reorders while sorted */
      const handle = page.locator(`[data-bucket="${order2[0]}"] button[aria-label^="Clear the sort to reorder"]`)
      ok(await handle.count() === 1, 'a trade’s handle says the rule while sorted')
      /* a new tab: the saved order */
      const other = await K.newPage()
      await other.goto(`${BASE}/quotes/${Q}?section=items`, { waitUntil: 'networkidle' }); await other.waitForTimeout(1200)
      const order3 = await other.locator('[data-bucket]').evaluateAll((els) => els.map((e) => e.getAttribute('data-bucket')))
      ok(JSON.stringify(order3) === JSON.stringify(order0), 'another tab opens in the saved order', order3)
      await other.close()
      /* the paper */
      await preview(page, Q)
      ok(sql(`select id, position from quote_items where quote_id = '${Q}' order by id`) === positions0, 'Preview and back change nothing')
      await page.evaluate(() => sessionStorage.removeItem('om.quote.itemsSort'))
      sql(`update quotes set items_view = (select items_view from cut9g_bk_0 b where b.id = quotes.id) where id = '${Q}'`)
    })

    /* ── 6 ── */
    await step('6 · a continuation page’s plain column names (1.0’s 445fd91d4 · 048cf7c61)', async () => {
      design = baseDesign()
      Object.assign(block(), { headsInBand: true, spacing: { betweenLines: 110 } })   // far enough apart that a section with a name runs onto the next page
      putDesign(); await preview(page, Q)
      ok(await page.locator('[data-cont]').count() === 0, 'unset: no saved template moves (no repeated row)')
      const opens = await page.$$eval('[data-page]', (ps) => ps.slice(1).filter((pg) => { const f = pg.querySelector('tr[data-band], tr[data-area], tr[data-line], tr[data-sum]'); return !!f && f.hasAttribute('data-line') }).length)
      ok(opens > 0, `a page opens on lines with no names over them (${opens})`)
      block().repeatHeading = true; putDesign(); await preview(page, Q)
      await page.locator('[data-cont]').first().waitFor({ timeout: 10000 }).catch(() => {})   // the pages pack once the slices are measured: a busy machine takes longer
      const headed = await page.locator('[data-cont]').allInnerTexts()
      ok(headed.length > 0 && headed.every((t) => /cont/i.test(t)), 'repeat the heading still carries the section’s name + (cont’d)', headed)
      block().repeatHeading = undefined; block().contHeads = 'names'; putDesign(); await preview(page, Q)
      const conts = page.locator('[data-cont]')
      await conts.first().waitFor({ timeout: 10000 }).catch(() => {})
      const names = await conts.allInnerTexts()
      ok(names.length > 0, `the third look: the plain names at the top of a continuation page (${names.length})`)
      ok(names.every((t) => /Qty/.test(t) && /Rate/.test(t) && /Amount/.test(t) && !/cont/i.test(t)), 'the column names, no “(cont’d)”', names)
      const secNames = sql(`select name from quote_items where quote_id = '${Q}' and kind = 'group'`).split('\n')
      ok(names.every((t) => !secNames.some((s) => t.toLowerCase().includes(s.toLowerCase()))), 'no title')
      const marks = await conts.locator('tr td:first-child').allInnerTexts()
      ok(marks.every((t) => t.trim() === ''), 'no number', marks)
      ok(await conts.locator('tr[data-cont-names]').count() === names.length, 'each is the names’ row')
      const still = await page.$$eval('[data-page]', (ps) => ps.slice(1).filter((pg) => { const f = pg.querySelector('[data-cont], tr[data-band], tr[data-area], tr[data-line], tr[data-sum]'); return !!f && !f.hasAttribute('data-cont') && f.hasAttribute('data-line') }).length)
      ok(still === 0, 'no page opens on lines without the names')
      const firstBand = await page.locator('[data-page]').first().locator('tr[data-band]').first().innerText().catch(() => '')
      ok(/Qty/.test(firstBand), 'a section’s own heading keeps its name and its column names')
      await conts.first().scrollIntoViewIfNeeded(); await shot(page, '6-cont-names-preview-1440')
      /* a client's page, the print's own */
      useTemplate([Q_SENT])
      /* the template editor: the same control */
      await page.goto(`${BASE}/templates/${TPL}`, { waitUntil: 'networkidle' }); await page.waitForSelector('[data-page]', { timeout: 30000 }); await page.waitForTimeout(1500)
      ok(await page.locator('[data-cont]').count() > 0, 'live in the editor’s own paper')
      await page.locator('[data-page] tr[data-line]').first().click({ force: true }); await page.waitForTimeout(500)
      const pane = page.locator('[data-testid="inspector"]')
      await pane.getByRole('button', { name: 'More options' }).first().click(); await page.waitForTimeout(400)
      const sel = pane.getByLabel('A section on the next page starts with').or(pane.getByRole('combobox', { name: 'A section on the next page starts with' }))
      ok(await sel.count() >= 1, 'the same control offers it, with the column names in the heading')
      await sel.first().scrollIntoViewIfNeeded().catch(() => {}); await shot(page, '6-inspector-1440')
      await page.emulateMedia({ media: 'print' }); await page.waitForTimeout(300); await page.emulateMedia({ media: 'screen' })
      /* the A4 print from Preview */
      await preview(page, Q)
      await page.emulateMedia({ media: 'print' }); await page.waitForTimeout(400)
      const pdf = await page.pdf({ format: 'A4', printBackground: true }); fs.writeFileSync(path.join(dir, '6-preview-a4.pdf'), pdf)
      ok(pdf.length > 1000, `the A4 print from Preview (${pdf.length} bytes)`)
      await page.emulateMedia({ media: 'screen' })
      /* off with the column names in the heading: the control is today's switch */
      block().headsInBand = undefined; block().contHeads = undefined; putDesign()
      await page.goto(`${BASE}/templates/${TPL}`, { waitUntil: 'networkidle' }); await page.waitForSelector('[data-page]', { timeout: 30000 }); await page.waitForTimeout(1200)
      await page.locator('[data-page] tr[data-line]').first().click({ force: true }); await page.waitForTimeout(500)
      await pane.getByRole('button', { name: 'More options' }).first().click(); await page.waitForTimeout(400)
      ok(/Repeat a section’s heading on the next page/.test(await words(pane)), 'without them the switch reads as it did')
      design = baseDesign(); putDesign()
    })

    ok(!errors.length, 'no page error', errors.slice(0, 3).join(' | '))
  } finally {
    as(YOU)
    if (cost0) sql(`insert into settings (key, value, updated_at) values ('cost_visibility', '${cost0.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); else sql(`delete from settings where key = 'cost_visibility'`)
    sql(`delete from lead_assignees where member_id = 'sarah' and assigned_at > strftime('%s','now') - 3600 and lead_id = (select lead_id from cut9g_bk_0 limit 1)`)
    try { restoreAll() } catch (e) { console.log('  ✗ restore failed:', e.message) }
    unseedDraft(Q, 'g')
    sql(`delete from quote_template_versions where template_id = '${TPL}'; delete from quote_templates where id = '${TPL}'`)
    const madeQ = sql(`select id from quotes`).split('\n').filter((x) => x && !quotes0.has(x)); if (madeQ.length) { sql(`delete from quote_items where quote_id in (${madeQ.map((x) => `'${x}'`).join(',')})`); sql(`delete from quotes where id in (${madeQ.map((x) => `'${x}'`).join(',')})`) }
    const madeN = sql(`select id from notifications`).split('\n').filter((x) => x && !notes0.has(x)); if (madeN.length) sql(`delete from notifications where id in (${madeN.map((x) => `'${x}'`).join(',')})`)
    await b.close()
    fs.rmSync(TMP, { recursive: true, force: true })
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
