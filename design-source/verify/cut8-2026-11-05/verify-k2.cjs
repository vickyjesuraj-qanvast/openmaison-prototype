// Cut 8 · K2 — the Items grid: Yash's INV-118 · INV-122 · INV-105, built in 2.0 on Vicky's word (2026-11-05, REG-5270…). One block per rule:
//  A · c3 the Items sorted as a VIEW (View by › Sort by ›, never a head press — REG-483 stands): the fields, each way; sections never move, the
//      lines between them sort; every line keeps its number; the saved order untouched in the records; the chip "Sorted by Total" + ✕ and its
//      words; a drag, the handle, Move › Up / Down say "Clear the sort to reorder" and move nothing; a line typed into holds its place until the
//      focus leaves the table; the grid's keys walk the sorted order; New item lands in the saved order and the view keeps sorting; the paper never
//      sorts; the tab's session keeps it, a new visit doesn't; View by on the sort's own field lets it go; Cost only for who sees costs;
//  B · c4 a block pasted onto a selected range of its exact shape writes in place ("6 cells pasted" + Undo, one step), the range stays and its box
//      shows the new value; any other shape opens Paste lines as before; words in a figure's place, a section's row, are skipped and said; a signed
//      quote has no range and its writes are refused;
//  C · c1 costs that look like line totals (1.0's narrow rule): the note row + Review, Maison AI's row (and they leave "below cost"); Fix line-total
//      costs — the rows, "Cost S$1,300.00 → S$650.00 · ÷ 2", the margin it leaves, untick one, Divide by quantity holds the client's price, the
//      snackbar's Undo, ⌘Z; the lines no reading saves + Show lines; none of it for a member who doesn't see costs; a signed quote: the note, no Review;
//  D · a phone at 390 and a tablet at 768 (touch): the Items ⋮'s Sort by, the chip, the cards in the view's order; the note + the review sheet.
//  + the pure rules (k2-pure.mts, through tsx).
// Run against `next start` on a scratch copy of the demo DB (migrated to 0125) — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-k2.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3082'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
function parse(v) { try { return JSON.parse(v) } catch { return null } }
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, result: null }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  const rows = new Map()
  for (const l of t.split('\n')) { const m = /^([0-9a-f]+):(.*)$/.exec(l); if (m) rows.set(m[1], m[2]) }
  const head = parse(rows.get('0') ?? 'null')
  const v = head?.a ?? parse(rows.get('1') ?? 'null')
  return { status: r.status, result: typeof v === 'string' && /^\$@?([0-9a-f]+)$/.test(v) ? parse(rows.get(/^\$@?([0-9a-f]+)$/.exec(v)[1]) ?? 'null') : v }
}
const ITEMS = 'app/quotes/items-actions.ts'

/* the demo's records: OM-10001 (Olivia Martinez, Draft) and OM-10004 (Ryan D’Souza, Signed) */
const OM1 = '39e4c832-bf4a-409e-bf41-bfc8d19b4340', OM4 = '1f598389-4008-4079-a956-5dff071fb708'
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
seedDraft(OM1, 'k2')
const lineOf = (q, name) => one(`select id from quote_items where quote_id = '${q}' and name = '${name.replace(/'/g, "''")}' limit 1`)
const VINYL = lineOf(OM1, 'Vinyl flooring, supply and install'), HAUL = lineOf(OM1, 'Haulage and debris disposal'), GLASS = lineOf(OM1, 'Glass shower screen')
const HACK = lineOf(OM1, 'Hacking of existing floor and wall tiles'), SCREED = lineOf(OM1, 'Cement screeding and waterproofing'), TILES = lineOf(OM1, 'Bathroom tiles, supply and install')
const BATH = lineOf(OM1, 'Bathrooms'), DESIGN = lineOf(OM1, 'Design consultation and 3D drawings')
const OM4_LINE = one(`select id from quote_items where quote_id = '${OM4}' and kind = 'item' and qty > 1 limit 1`) || one(`select id from quote_items where quote_id = '${OM4}' and kind = 'item' limit 1`)
const SIGNED_RULE = 'A signed quote keeps what the client signed'
const col = (id, c) => one(`select ifnull(${c}, '') from quote_items where id = '${id}'`)
const URL1 = `/quotes/${OM1}`
const as = (member) => sql(`update members set is_you = (id = '${member}')`)

/* the saved order and the view's, worked out here from the records (the rule: sections stay, the lines between them sort; ties keep the saved order) */
const rowsOf = (q) => sql(`select id, ifnull(parent_id, ''), kind, position, qty, cost_minor, markup_minor, discount_pct, ifnull(priced_after, 0) from quote_items where quote_id = '${q}'`).split('\n').filter(Boolean)
  .map((l) => { const [id, parent, kind, position, qty, cost, markup, disc, after] = l.split('|'); return { id, parent, kind, position: Number(position), qty: Number(qty), cost: Number(cost), markup: Number(markup), disc: Number(disc), after: Number(after) } })
const totalOf = (r) => Math.round(r.qty * (r.cost + r.markup) * (1 - r.disc / 100))
function orderOf(q, dir) {
  const rows = rowsOf(q), out = []
  const walk = (parent) => {
    const sib = rows.filter((r) => r.parent === parent).sort((a, b) => (!a.parent && !b.parent ? a.after - b.after : 0) || a.position - b.position)
    let run = []
    const flush = () => { if (dir) run = run.map((r, k) => ({ r, k })).sort((a, b) => (dir === 'desc' ? totalOf(b.r) - totalOf(a.r) : totalOf(a.r) - totalOf(b.r)) || a.k - b.k).map((x) => x.r); for (const r of run) { out.push(r.id); walk(r.id) } run = [] }
    for (const s of sib) { if (s.kind === 'group') { flush(); out.push(s.id); walk(s.id) } else run.push(s) }
    flush()
  }
  walk('')
  return out
}

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const QUOTES = [OM1, OM4]
  const quotes0 = sql(`select id from quotes`).split('\n')
  const you0 = one(`select id from members where is_you = 1`)
  const costVis0 = one(`select value from settings where key = 'cost_visibility'`)
  sql(`drop table if exists k2_bak_items; create table k2_bak_items as select * from quote_items where quote_id in (${QUOTES.map((q) => `'${q}'`).join(',')})`)
  sql(`drop table if exists k2_bak_quotes; create table k2_bak_quotes as select id, items_view, items_columns, items_labels, amount_minor, amount2_minor, updated_at from quotes where id in (${QUOTES.map((q) => `'${q}'`).join(',')})`)
  const restoreItems = (q) => {
    sql(`delete from quote_items where quote_id = '${q}'; insert into quote_items select * from k2_bak_items where quote_id = '${q}'`)
    sql(`update quotes set items_view = (select b.items_view from k2_bak_quotes b where b.id = quotes.id), items_columns = (select b.items_columns from k2_bak_quotes b where b.id = quotes.id), items_labels = (select b.items_labels from k2_bak_quotes b where b.id = quotes.id), amount_minor = (select b.amount_minor from k2_bak_quotes b where b.id = quotes.id), amount2_minor = (select b.amount2_minor from k2_bak_quotes b where b.id = quotes.id), updated_at = (select b.updated_at from k2_bak_quotes b where b.id = quotes.id) where id = '${q}'`)
  }
  const putBack = () => {
    for (const q of QUOTES) restoreItems(q)
    const made = sql(`select id from quotes`).split('\n').filter((id) => id && !quotes0.includes(id))
    if (made.length) sql(`delete from quotes where id in (${made.map((x) => `'${x}'`).join(',')})`)
    as(you0)
    if (costVis0) sql(`update settings set value = '${costVis0.replace(/'/g, "''")}' where key = 'cost_visibility'`); else sql(`delete from settings where key = 'cost_visibility'`)
  }
  const openSections = () => sql(`update quote_items set collapsed = 0 where quote_id = '${OM1}' and kind = 'group'`)
  const positions = () => sql(`select id || ':' || position || ':' || ifnull(parent_id, '') from quote_items where quote_id = '${OM1}' order by id`)

  const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE })
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  const snack = async (p = page) => (await p.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
  const snackUndo = (p = page) => p.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).last().click()
  const open = async (url = URL1, p = page) => {
    await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, 900)
    await p.evaluate(() => { const el = document.querySelector('#section-items'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130) })
    await p.waitForTimeout(300)
  }
  const row = (id, p = page) => p.locator(`#section-items [role="row"][data-item-id="${id}"]`).first()
  const cell = (id, c, p = page) => row(id, p).locator(`[data-col="${c}"]`).first()
  const box = (id, c, p = page) => cell(id, c, p).locator('[data-edit]').first()
  const menu = (p = page) => p.locator('[data-om-menu]').last()
  const shown = (p = page) => p.locator('#section-items [role="row"][data-item-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-item-id')))
  const runs = () => page.locator('#section-items [data-run]').count()
  const viewMenu = async () => { await page.getByRole('button', { name: /^View by:/ }).click(); await page.waitForTimeout(350) }
  const sortBy = async (testId) => { await viewMenu(); await menu().getByTestId('items-sort-by').click(); await page.waitForTimeout(300); await menu().getByTestId(testId).click(); await page.waitForTimeout(600) }
  const paste = async (text) => { await page.evaluate((t) => navigator.clipboard.writeText(t), text); await page.keyboard.press('Meta+v'); await page.waitForTimeout(900) }
  const outside = async () => { await page.locator('body').click({ position: { x: 5, y: 600 } }); await page.waitForTimeout(500) }

  try {
    await step('the pure rules (k2-pure.mts)', async () => {
      let out = ''
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/cut8-2026-11-05/k2-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
      const m = /(\d+) passed · (\d+) failed/.exec(out)
      ok(!!m && m[2] === '0' && Number(m[1]) >= 40, `the pure rules hold (${m ? `${m[1]} passed · ${m[2]} failed` : 'no tally'})`, out.split('\n').filter((l) => l.includes('✗')).join(' | '))
    })

    let paper0 = ''
    await step('A · c3 — the Items sorted as a view (INV-118)', async () => {
      restoreItems(OM1); openSections()
      await page.goto(BASE + `/quotes/${OM1}/preview`, { waitUntil: 'networkidle' }); await settle(page, 900)
      paper0 = await words(page.locator('main').first())
      await open()
      const saved = orderOf(OM1, null)
      ok(JSON.stringify(await shown()) === JSON.stringify(saved), 'at rest the table shows the saved order')
      ok(await page.locator('#section-items [role="columnheader"][aria-sort], #section-items [role="columnheader"] [aria-sort]').count() === 0, 'the heads stay plain labels — no sort on a head press (REG-483)')
      await viewMenu()
      ok(await menu().getByTestId('items-sort-by').count() === 1 && /Sort by: None/.test(await words(menu().getByTestId('items-sort-by'))), 'View by’s menu ends with “Sort by: None ›”')
      await menu().getByTestId('items-sort-by').click(); await page.waitForTimeout(300)
      const level = await words(menu())
      ok(['None', 'Item', 'Trade', 'Room', 'Qty', 'Cost', 'Unit price', 'Total'].every((w) => level.includes(w)) && /The saved order — as it prints/.test(level), 'Sort by ›: None (the saved order — as it prints) · Item · Trade · Room · Qty · Cost · Unit price · Total', level)
      await shot(page, 'k2-01-sort-by')
      const pos0 = positions()
      await menu().getByTestId('sort-total').click(); await page.waitForTimeout(700)
      const chipWords = async (p = page) => words(p.getByTestId('items-sort-chip').getByRole('radio'))
      ok((await chipWords()) === 'Sorted by Total' && await page.getByTestId('items-sort-clear').count() === 1, 'the chip: “Sorted by Total” with its ✕', await chipWords())
      ok((await words(page.getByTestId('items-sort-words'))) === 'High to low · prints in the saved order', '…“High to low · prints in the saved order”')
      const desc = orderOf(OM1, 'desc')
      ok(JSON.stringify(await shown()) === JSON.stringify(desc), 'high to low: the sections stay where they are; inside each and in the run between them the lines sort by their total', `${(await shown()).length} rows`)
      const nVinyl = await words(row(VINYL).locator('[class*="colNum"]'))
      ok(nVinyl === '5', 'each line keeps the number it prints with (Vinyl flooring stays 5)', nVinyl)
      ok(positions() === pos0, 'the saved order in the records is untouched')
      await shot(page, 'k2-02-sorted-total')
      /* the other way */
      await sortBy('sort-dir-asc')
      ok(JSON.stringify(await shown()) === JSON.stringify(orderOf(OM1, 'asc')), 'Low to high: the other way round')
      ok((await words(page.getByTestId('items-sort-words'))).startsWith('Low to high'), '…the chip row says it')
      await sortBy('sort-dir-desc')
      /* a drag while sorted */
      const handle = row(HACK).getByRole('button', { name: /^Clear the sort to reorder/ })
      ok(await handle.count() === 1, 'the handle’s name says “Clear the sort to reorder”')
      await handle.hover(); await page.waitForTimeout(700)
      ok(/Clear the sort to reorder/.test(await words(page.locator('[role="tooltip"]').last())), '…and its tooltip')
      const hb = await handle.boundingBox(), target = await row(VINYL).boundingBox()
      await page.mouse.move(hb.x + 6, hb.y + 6); await page.mouse.down(); await page.mouse.move(hb.x + 6, target.y + 4, { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(800)
      ok(/Clear the sort to reorder/.test(await snack()) && /Clear the sort/.test(await snack()), 'a drag: the snackbar “Clear the sort to reorder” with Clear the sort')
      ok(positions() === pos0 && JSON.stringify(await shown()) === JSON.stringify(desc), '…and nothing moved')
      await shot(page, 'k2-03-drag-refused')
      /* Move › Up / Down rest */
      await row(HACK).hover(); await row(HACK).getByRole('button', { name: /^More options for/ }).click(); await page.waitForTimeout(350)
      await menu().getByTestId('row-move').click(); await page.waitForTimeout(300)
      const up = menu().getByRole('menuitem', { name: /^Up/ })
      ok((await up.getAttribute('aria-disabled')) === 'true' && /Clear the sort to reorder/.test(await words(up)), 'Move › Up rests, saying “Clear the sort to reorder” in the row')
      ok((await menu().getByRole('menuitem', { name: /^Down/ }).getAttribute('aria-disabled')) === 'true', '…and Down')
      await shot(page, 'k2-04-move-rests')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      /* a line typed into holds its place while the focus is in the table */
      const at0 = desc.indexOf(HAUL)
      await box(HAUL, 'qty').click(); await page.waitForTimeout(250)   // the box selects its value a frame after the press (useSelectOnPress)
      await page.keyboard.press('Meta+a'); await page.keyboard.type('100'); await page.keyboard.press('Enter')
      ok(Number(await until(() => col(HAUL, 'qty'), (v) => Number(v) === 100)) === 100, 'Haulage’s quantity written (100)', col(HAUL, 'qty'))
      ok((await shown()).indexOf(HAUL) === at0, 'while the focus is in the table the line holds its place (no row moves under the caret)')
      const activeRow = await page.evaluate(() => document.activeElement?.closest('[data-item-id]')?.getAttribute('data-item-id'))
      ok(activeRow === desc[at0 + 1], 'Enter walked down the column the table shows', `${activeRow} vs ${desc[at0 + 1]}`)
      await outside()
      ok((await until(shown, (v) => v.indexOf(HAUL) !== at0)).indexOf(HAUL) === orderOf(OM1, 'desc').indexOf(HAUL), 'once the focus leaves the table the order catches up (Haulage climbs to its place)')
      restoreItems(OM1); openSections(); await open()
      /* the grid's keys walk the sorted order */
      const d2 = orderOf(OM1, 'desc')
      const lines = d2.filter((id) => rowsOf(OM1).find((r) => r.id === id)?.kind === 'item')
      await box(lines[0], 'qty').click(); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(250)
      ok(await page.evaluate(() => document.activeElement?.closest('[data-item-id]')?.getAttribute('data-item-id')) === lines[1], '↓ walks to the next line the sorted table shows')
      await outside()
      /* the tab's session keeps it; a reload too; a new visit doesn't */
      await open()
      ok(await page.getByTestId('items-sorted').count() === 1, 'a reload keeps the sort (this tab’s session)')
      const ctx2 = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p2 = await ctx2.newPage()
      await open(URL1, p2)
      ok(await p2.getByTestId('items-sorted').count() === 0 && JSON.stringify(await shown(p2)) === JSON.stringify(orderOf(OM1, null)), 'a new visit opens in the saved order')
      await ctx2.close()
      /* New item while sorted: the saved order says where; the view keeps sorting */
      const before = new Set(rowsOf(OM1).map((r) => r.id))
      await page.getByRole('button', { name: 'Create', exact: true }).click(); await page.waitForTimeout(300)
      await menu().getByRole('menuitem', { name: 'New item' }).click()
      const fresh = await until(() => rowsOf(OM1).filter((r) => !before.has(r.id)), (v) => v.length === 1)
      const tops = rowsOf(OM1).filter((r) => !r.parent).sort((a, c) => a.position - c.position)
      ok(fresh.length === 1 && !fresh[0].parent && tops[tops.length - 1]?.id === fresh[0].id, 'New item lands where the saved order says (the end)', JSON.stringify(fresh[0]))
      ok(await page.getByTestId('items-sorted').count() === 1, '…and the view keeps sorting')
      await outside()
      ok((await until(shown, (v) => v.includes(fresh[0]?.id))).includes(fresh[0]?.id), '…the new line shows in the sorted table')
      if (fresh[0]) sql(`delete from quote_items where id = '${fresh[0].id}'`)
      /* the paper never sorts */
      await page.goto(BASE + `/quotes/${OM1}/preview`, { waitUntil: 'networkidle' }); await settle(page, 900)
      ok((await words(page.locator('main').first())) === paper0, 'the Preview reads exactly as before — the paper never sorts')
      await open()
      /* the chip opens Sort by; ✕ clears it */
      await page.getByTestId('items-sort-chip').getByRole('radio').click(); await page.waitForTimeout(400)
      ok(/Sort by/.test(await words(menu())) && await menu().getByTestId('sort-none').count() === 1, 'a press on the chip opens Sort by ›')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      await page.getByTestId('items-sort-clear').click(); await page.waitForTimeout(600)
      ok(await page.getByTestId('items-sorted').count() === 0 && JSON.stringify(await shown()) === JSON.stringify(orderOf(OM1, null)), '✕ clears it — the saved order again')
      /* (Cut 9 2026-11-07, a deliberate change — v1-check's D2) View by: Trade offers Trade, sorting the trades' blocks; a sort by Room goes when View by: Room */
      await viewMenu(); await menu().getByRole('menuitemradio', { name: 'Trade' }).click(); await page.waitForTimeout(700)
      await viewMenu(); await menu().getByTestId('items-sort-by').click(); await page.waitForTimeout(300)
      ok(await menu().getByTestId('sort-category').count() === 1 && await menu().getByTestId('sort-room').count() === 1, 'View by: Trade — Sort by offers Trade (the trades’ blocks) and Room')
      await menu().getByTestId('sort-room').click(); await page.waitForTimeout(600)
      ok((await chipWords()) === 'Sorted by Room', '…sorted by Room inside each trade')
      await shot(page, 'k2-05-trade-by-room')
      await viewMenu(); await menu().getByRole('menuitemradio', { name: 'Room' }).click(); await page.waitForTimeout(700)
      ok(await page.getByTestId('items-sorted').count() === 0, 'View by: Room lets a sort by Room go')
      await viewMenu(); await menu().getByRole('menuitemradio', { name: 'None' }).click(); await page.waitForTimeout(600)
      sql(`update quotes set items_view = (select b.items_view from k2_bak_quotes b where b.id = quotes.id) where id = '${OM1}'`)
      /* Cost only for who sees costs */
      as('sarah'); sql(`insert into settings (key, value, updated_at) values ('cost_visibility', '{"designer":false}', strftime('%s', 'now')) on conflict(key) do update set value = excluded.value`)
      const pd = await (await b.newContext({ viewport: { width: 1440, height: 1024 } })).newPage()
      await open(URL1, pd)
      await pd.getByRole('button', { name: /^View by:/ }).click(); await pd.waitForTimeout(350)
      await menu(pd).getByTestId('items-sort-by').click(); await pd.waitForTimeout(300)
      ok(await menu(pd).getByTestId('sort-cost').count() === 0 && await menu(pd).getByTestId('sort-total').count() === 1, 'a Designer who doesn’t see costs: no Cost to sort by')
      await pd.context().close()
      as(you0); if (costVis0) sql(`update settings set value = '${costVis0.replace(/'/g, "''")}' where key = 'cost_visibility'`); else sql(`delete from settings where key = 'cost_visibility'`)
    })

    await step('B · c4 — a block pasted onto a range of its shape writes in place (INV-122)', async () => {
      restoreItems(OM1); openSections()
      await open()
      const q0 = [HACK, SCREED, VINYL].map((id) => `${col(id, 'qty')}|${col(id, 'unit')}`).join(' ')
      await box(HACK, 'qty').click(); await page.waitForTimeout(150)
      await cell(VINYL, 'unit').click({ modifiers: ['Shift'] }); await page.waitForTimeout(300)
      ok(await runs() === 6, 'a range: Qty · Unit over three lines')
      await paste('10\tm\n20\tm\n30\tm')
      ok(/6 cells pasted/.test(await snack()) && /Undo/.test(await snack()), '⌘V onto it: “6 cells pasted” + Undo', await snack())
      ok(await until(() => [HACK, SCREED, VINYL].map((id) => `${Number(col(id, 'qty'))}|${col(id, 'unit')}`).join(' '), (v) => v === '10|m 20|m 30|m') === '10|m 20|m 30|m', '…written in place, cell for cell')
      ok(await page.getByRole('dialog', { name: 'Paste from a spreadsheet' }).count() === 0, '…no Paste lines dialog')
      await page.waitForTimeout(400)
      ok(await runs() === 6, '…the range stays, as a sheet’s does')
      ok((await box(HACK, 'qty').inputValue()) === '10' && await page.evaluate(() => document.activeElement?.closest('[data-col]')?.getAttribute('data-col')) === 'qty', '…and its box holds the pasted value, the focus where it was')
      await shot(page, 'k2-06-pasted')
      await snackUndo(); await page.waitForTimeout(900)
      ok(await until(() => [HACK, SCREED, VINYL].map((id) => `${col(id, 'qty')}|${col(id, 'unit')}`).join(' '), (v) => v === q0) === q0, 'the snackbar’s Undo takes the whole paste back')
      /* another shape: the dialog, as ever (REG-476) */
      await open()
      await box(HACK, 'qty').click(); await cell(VINYL, 'unit').click({ modifiers: ['Shift'] }); await page.waitForTimeout(250)
      await paste('Probe a\t1\nProbe b\t2\nProbe c\t3\nProbe d\t4')
      const dlg = page.getByRole('dialog', { name: 'Paste from a spreadsheet' })
      ok(await dlg.count() === 1, 'a block of another shape opens Paste lines, as before')
      await dlg.getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(400)
      /* words in a figure's place */
      await box(HACK, 'qty').click(); await cell(VINYL, 'unit').click({ modifiers: ['Shift'] }); await page.waitForTimeout(250)
      await paste('abc\tm\n20\tm\n30\tm')
      ok(/5 of 6 cells pasted — skipped: 1 couldn’t be read/.test(await snack()), 'words in a Qty: “5 of 6 cells pasted — skipped: 1 couldn’t be read”', await snack())
      ok(col(HACK, 'qty') === q0.split(' ')[0].split('|')[0] && col(HACK, 'unit') === 'm', '…that cell left as it was, the rest written')
      await outside(); await page.keyboard.press('Meta+z'); await page.waitForTimeout(900)
      ok(await until(() => col(SCREED, 'unit'), (v) => v === q0.split(' ')[1].split('|')[1]) === q0.split(' ')[1].split('|')[1], '⌘Z takes it back in one step')
      /* a section's row in the range: its figures have no cell */
      restoreItems(OM1); openSections(); await open()
      await box(TILES, 'qty').click(); await page.waitForTimeout(150)
      await cell(BATH, 'section').click({ modifiers: ['Shift'] }); await page.waitForTimeout(300)
      ok(await runs() === 3, 'a range from a line’s Qty up to its section’s Print group: 3 cells (the section has no Qty)')
      await paste('Probe works\t5\nProbe works\t6')
      ok(/3 of 4 cells pasted — skipped: 1 in a section’s row/.test(await snack()), '“3 of 4 cells pasted — skipped: 1 in a section’s row”', await snack())
      ok(await until(() => `${col(BATH, 'section')}|${col(TILES, 'section')}|${Number(col(TILES, 'qty'))}`, (v) => v === 'Probe works|Probe works|6') === 'Probe works|Probe works|6', '…the section took its label, the line its label and quantity')
      await shot(page, 'k2-07-pasted-section')
      /* a sorted table: the range is the cells you see */
      restoreItems(OM1); openSections(); await open()
      await sortBy('sort-total')
      const d = orderOf(OM1, 'desc').filter((id) => rowsOf(OM1).find((r) => r.id === id && r.kind === 'item' && !r.parent))
      await box(d[0], 'qty').click(); await cell(d[1], 'qty').click({ modifiers: ['Shift'] }); await page.waitForTimeout(250)
      await paste('7\n8')
      ok(await until(() => `${Number(col(d[0], 'qty'))}|${Number(col(d[1], 'qty'))}`, (v) => v === '7|8') === '7|8', 'sorted: a one-column block lands on the two lines the range shows, top to bottom')
      await outside()
      await page.getByTestId('items-sort-clear').click(); await page.waitForTimeout(400)
      /* a signed quote: no range, and its writes are refused */
      await open(`/quotes/${OM4}`)
      ok(await page.locator('#section-items [data-fill-handle]').count() === 0, 'a signed quote: no cell takes a range (nothing to paste into)')
      const r = await call(ITEMS, 'updateQuoteItem', `/quotes/${OM4}`, [OM4_LINE, { qty: 3 }])
      ok(r.result?.error === SIGNED_RULE || /signed/.test(JSON.stringify(r.result ?? '')), 'a write sent by hand is refused with the rule', JSON.stringify(r.result))
    })

    await step('C · c1 — costs that look like line totals (INV-105)', async () => {
      restoreItems(OM1); openSections()
      sql(`update quote_items set cost_minor = 130000, markup_minor = -47000, markup_pct = null, markup_from = null where id = '${GLASS}'`)
      sql(`update quote_items set cost_minor = 217920, markup_minor = ${400 - 217920}, markup_pct = null, markup_from = null where id = '${HACK}'`)
      sql(`update quote_items set cost_minor = 200000, markup_minor = -125000, markup_pct = null, markup_from = null where id = '${HAUL}'`)
      await open()
      ok((await words(page.getByTestId('cost-totals-words'))) === '2 costs look like line totals, not unit costs.', 'the note over the table: “2 costs look like line totals, not unit costs.”', await words(page.getByTestId('cost-totals-words')))
      ok(await page.getByTestId('cost-totals-review').count() === 1, '…with Review')
      await shot(page, 'k2-08-note')
      /* Maison AI */
      await page.locator('button[aria-label="Maison AI"]').last().click(); await settle(page, 700)
      const sheet = page.getByRole('dialog', { name: 'Maison AI suggestions' })
      const sug = sheet.getByRole('button', { name: /2 costs look like line totals, not unit costs/ })
      ok(await sug.count() === 1, 'Maison AI: “2 costs look like line totals, not unit costs”')
      const st = await words(sheet)
      ok(/1 line sells below cost/.test(st) && !/3 lines sell below cost/.test(st), '…and those two leave “below cost” (Haulage alone stays there)', st.slice(0, 200))
      await shot(page, 'k2-09-maison')
      await sug.click(); await settle(page, 700)
      const dlg = page.getByRole('dialog', { name: 'Fix line-total costs' })
      ok(await dlg.count() === 1, 'its press opens Fix line-total costs')
      ok(/Cost is per unit/.test(await words(dlg)), '…its caption: “Cost is per unit — …”')
      const rows = dlg.getByTestId('cost-totals-row')
      ok(await rows.count() === 2, 'two rows, both ticked to start', await rows.count())
      const g = dlg.locator(`[data-testid="cost-totals-row"][data-line="${GLASS}"]`)
      ok((await words(g.getByTestId('cost-totals-change'))) === 'Cost S$1,300.00 → S$650.00 · ÷ 2' && /21\.7% margin/.test(await words(g)), 'Glass shower screen: “Cost S$1,300.00 → S$650.00 · ÷ 2” · 21.7% margin', await words(g))
      ok(/Cost more than they sell \(1\)/i.test(await words(dlg)) && await dlg.locator(`[data-line="${HAUL}"][data-odd]`).count() === 1 && await dlg.locator(`[data-line="${HAUL}"] input[type="checkbox"]`).count() === 0, 'the line no reading saves is named apart (Haulage), with no tick')
      ok((await words(dlg.getByTestId('cost-totals-apply'))) === 'Divide 2 costs by quantity', 'the button: “Divide 2 costs by quantity”')
      await shot(page, 'k2-10-review')
      /* Show lines */
      await dlg.getByTestId('cost-totals-show').click(); await page.waitForTimeout(800)
      ok(await page.getByTestId('items-only').count() === 1 && JSON.stringify(await shown()).includes(HAUL) && !(await shown()).includes(GLASS), 'Show lines: the table narrowed to the line that costs more than it sells')
      await page.getByTestId('items-only-clear').click(); await page.waitForTimeout(500)
      /* untick one, divide the other */
      await page.getByTestId('cost-totals-review').click(); await page.waitForTimeout(500)
      await dlg.locator(`[data-testid="cost-totals-row"][data-line="${HACK}"]`).click(); await page.waitForTimeout(200)
      ok((await words(dlg.getByTestId('cost-totals-apply'))) === 'Divide 1 cost by quantity', 'unticking one: “Divide 1 cost by quantity”')
      await dlg.getByTestId('cost-totals-apply').click(); await page.waitForTimeout(400)
      ok(/1 cost divided by its quantity/.test(await snack()) && /Undo/.test(await snack()), 'the snackbar: “1 cost divided by its quantity” + Undo', await snack())
      ok(await until(() => `${col(GLASS, 'cost_minor')}|${col(GLASS, 'markup_minor')}`, (v) => v === '65000|18000') === '65000|18000', 'Glass shower screen: cost S$650, markup S$180 — the client’s S$830 held')
      ok(col(HACK, 'cost_minor') === '217920', '…the unticked line left as it was')
      ok((await words(page.getByTestId('cost-totals-words'))) === '1 cost looks like a line total, not a unit cost.', 'the note counts down: “1 cost looks like a line total, not a unit cost.”')
      await snackUndo(); await page.waitForTimeout(900)
      ok(await until(() => col(GLASS, 'cost_minor'), (v) => v === '130000') === '130000', 'Undo puts the cost back')
      /* all, then ⌘Z */
      await page.getByTestId('cost-totals-review').click(); await page.waitForTimeout(500)
      await dlg.getByTestId('cost-totals-apply').click(); await page.waitForTimeout(400)
      ok(await until(() => `${col(GLASS, 'cost_minor')}|${col(HACK, 'cost_minor')}|${col(HACK, 'markup_minor')}`, (v) => v === '65000|320|80') === '65000|320|80', 'Divide 2 costs by quantity: both, every price held (Hacking S$3.20 + S$0.80 = S$4.00)')
      ok(await until(() => page.getByTestId('cost-totals').count(), (n) => n === 0) === 0, '…and the note goes')
      await shot(page, 'k2-11-divided')
      await outside(); await page.keyboard.press('Meta+z'); await page.waitForTimeout(900)
      ok(await until(() => `${col(GLASS, 'cost_minor')}|${col(HACK, 'cost_minor')}`, (v) => v === '130000|217920') === '130000|217920', '⌘Z takes the whole divide back in one step')
      /* a member who doesn't see costs: none of it */
      as('sarah'); sql(`insert into settings (key, value, updated_at) values ('cost_visibility', '{"designer":false}', strftime('%s', 'now')) on conflict(key) do update set value = excluded.value`)
      const pd = await (await b.newContext({ viewport: { width: 1440, height: 1024 } })).newPage()
      await open(URL1, pd)
      ok(await pd.getByTestId('cost-totals').count() === 0, 'a Designer who doesn’t see costs: no note')
      ok(!/look like line totals|looks like a line total/.test(await pd.content()), '…nor a word of it in the page')
      await pd.locator('button[aria-label="Maison AI"]').last().click(); await settle(pd, 700)
      ok(!/line totals/.test(await words(pd.getByRole('dialog', { name: 'Maison AI suggestions' }))), '…nor in Maison AI')
      await pd.context().close()
      as(you0); if (costVis0) sql(`update settings set value = '${costVis0.replace(/'/g, "''")}' where key = 'cost_visibility'`); else sql(`delete from settings where key = 'cost_visibility'`)
      /* a signed quote: the note says it, with no Review */
      const p0 = one(`select cost_minor + markup_minor from quote_items where id = '${OM4_LINE}'`), qn = Number(one(`select qty from quote_items where id = '${OM4_LINE}'`))
      if (qn > 1) {
        const tot = Number(p0) * qn
        sql(`update quote_items set cost_minor = ${tot - qn * 100}, markup_minor = ${Number(p0) - (tot - qn * 100)}, markup_pct = null, markup_from = null where id = '${OM4_LINE}'`)
        await open(`/quotes/${OM4}`)
        const noted = await page.getByTestId('cost-totals').count()
        ok(noted === 1 && await page.getByTestId('cost-totals-review').count() === 0, 'a signed quote: the note, without Review (its lines change through Revise)', `${noted}`)
      } else ok(true, 'a signed quote: (no line with a quantity over 1 to test — skipped)')
      restoreItems(OM4)
    })

    await step('D · a phone at 390 and a tablet at 768 (touch)', async () => {
      restoreItems(OM1); openSections()
      sql(`update quote_items set cost_minor = 130000, markup_minor = -47000, markup_pct = null, markup_from = null where id = '${GLASS}'`)
      for (const [w, h] of [[390, 844], [768, 1024]]) {
        const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        const p = await c.newPage()
        p.on('pageerror', (e) => errors.push(`${w}: ${e.message}`))
        await p.goto(BASE + `${URL1}?edit=items`, { waitUntil: 'networkidle' }); await settle(p, 900)   // ≤1024 the Items are their own screen
        await p.locator('[data-testid="items-more"]:visible').first().click(); await p.waitForTimeout(500)
        const sortRow = p.locator('[data-testid="items-sort-by"]:visible')
        ok(await sortRow.count() === 1 && /Sort by: None/.test(await words(sortRow)), `${w}: the Items ⋮ has “Sort by: None ›” beside View by`)
        await shot(p, `k2-12-${w}-menu`)
        await sortRow.click(); await p.waitForTimeout(400)
        await p.locator('[data-testid="sort-total"]:visible').click(); await p.waitForTimeout(900)
        ok(await p.getByTestId('items-sorted').count() === 1, `${w}: the chip “Sorted by Total”`)
        const cards = await p.locator('[data-testid="items-cards"] [data-testid="item-card"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-item-id')))
        const rowsShown = cards.length ? cards : await shown(p)
        const want = orderOf(OM1, 'desc').filter((id) => rowsShown.includes(id))
        ok(rowsShown.length > 4 && JSON.stringify(rowsShown) === JSON.stringify(want), `${w}: the ${cards.length ? 'cards' : 'rows'} in the view’s order`, `${rowsShown.length}`)
        ok(await p.getByTestId('cost-totals').count() === 1, `${w}: the note “1 cost looks like a line total…” with Review`)
        await shot(p, `k2-13-${w}-sorted`)
        await p.getByTestId('cost-totals-review').click(); await p.waitForTimeout(700)
        ok(await p.getByRole('dialog', { name: 'Fix line-total costs' }).count() === 1, `${w}: Review opens Fix line-total costs`)
        await shot(p, `k2-14-${w}-review`)
        ok(!(await sideways(p)), `${w}: no sideways scroll`)
        await c.close()
      }
    })
  } finally {
    putBack()
    unseedDraft(OM1, 'k2')
    for (const t of ['k2_bak_items', 'k2_bak_quotes']) sql(`drop table if exists ${t}`)
    ok(sql(`select count(*) from quote_items where quote_id in ('${OM1}', '${OM4}')`) !== '0', 'every record put back')
    if (errors.length) { fail++; console.log('  ✗ page errors:', errors.slice(0, 5).join(' | ')) }
    await b.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
