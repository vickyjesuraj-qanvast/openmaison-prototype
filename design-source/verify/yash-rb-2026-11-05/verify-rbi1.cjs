// RBI1 — Yash's trade-bucket designs (INV-110 · 114 · 116 · 121 and the shared bucket kebab), built in 2.0 on Vicky's word (2026-11-05, REG-5140…).
// One block per rule, each asserting it:
//  A · the trade bucket's ⋮ in View by: Trade — on every trade's bucket, never on No trade; faint at rest, the pill on hover (REG-575's rule);
//      its rows: Rename trade… · Section note… (resting with why while no section is named after the trade) · Set a lump sum…;
//  B · Set a lump sum… (INV-110): the dialog's words, a sum like =48000/4, the line written as A package (no number, 1 Lot, at the trade's end),
//      the trade's priced line printed "Packaged", the quote's amount; Undo; Edit lump sum… keeps the line and moves its markup; Remove lump sum
//      with Undo; from a line's ⋮ in View by: None;
//  C · Rename trade… (INV-116): this quote's lines, its labels and its trade's vendor follow; the Settings link for an Owner; Undo; onto a
//      trade the quote has: the merge question with the items it holds, Merge, Undo; a studio trade with no items rests; a graded trade refuses;
//  D · Section note… on a trade whose name a section carries opens that section's note dialog (SN's), saved with its snackbar;
//  E · Add trade (INV-114): a name already here says so and Save waits; the studio's trades take it with the switch on, the quote alone with it
//      off (and the bucket's ⋮ › Add to the studio’s trades then adds it); from a line's Trade cell the line takes a name already here;
//  F · the bulk bar's Move to section › Move to trade / Move to room (INV-121), with Undo; none in View by: None;
//  G · a variation order's line ⋮ › Omit / Restore (INV-121), with the bulk bar's snackbars and Undo;
//  H · a locked quote (Signed · a Confirmed VO): every new verb rests with the lock's words, and the server refuses each write with the rule;
//  I · a Designer: no studio switch in Add trade, Add to the studio’s trades rests with the rule;
//  J · a phone at 390 and a tablet at 768 / 1024 sideways (touch): the bucket's ⋮ always there, the sheet, the lump sum dialog inside the screen.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-rbi1.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3078'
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
const inside = (loc, w) => loc.evaluate((el, W) => { const r = el.getBoundingClientRect(); return r.left >= -1 && r.right <= W + 1 && r.width > 0 }, w)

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
  const resolve = (v, depth = 0) => {
    if (depth > 6) return v
    if (typeof v === 'string') { const m = /^\$@?([0-9a-f]+)$/.exec(v); if (m && rows.has(m[1])) return resolve(parse(rows.get(m[1])), depth + 1); return v }
    if (Array.isArray(v)) return v.map((x) => resolve(x, depth + 1))
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolve(x, depth + 1)]))
    return v
  }
  const head = parse(rows.get('0') ?? 'null')
  return { status: r.status, result: resolve(head?.a ?? parse(rows.get('1') ?? 'null')) }
}
const ACTIONS = 'app/quotes/items-actions.ts'

/* the demo's records: OM-10001 (Olivia Martinez, Draft) · OM-10004 (Ryan D’Souza, Signed) · OM-10008 (two grades on Carpentry) · a variation
   order with the client (VO-1, Sent to Client) and a confirmed one */
const OM1 = '39e4c832-bf4a-409e-bf41-bfc8d19b4340', OM4 = '1f598389-4008-4079-a956-5dff071fb708', OM8 = 'd751c689-287e-4e9c-aeb3-0db38219fda1'
const VO = '06e186f7-cb3b-4518-ac6b-078c551a829d', VOC = 'ddba4856-4a52-4401-a792-0fdea94062e1'
const QUOTES = [OM1, OM4, OM8, VO, VOC]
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
seedDraft(OM1, 'rbi1')
const lineOf = (q, name) => one(`select id from quote_items where quote_id = '${q}' and name = '${name.replace(/'/g, "''")}' limit 1`)
const PAINT = lineOf(OM1, 'Painting, whole unit'), HACK = lineOf(OM1, 'Hacking of existing floor and wall tiles'), ELEC = lineOf(OM1, 'Electrical point, new')
const BED = lineOf(OM1, 'Bedrooms')
const VO_LINE = lineOf(VO, 'Shoe cabinet with bench, 1.2 m')
const VOC_LINE = one(`select id from quote_items where quote_id = '${VOC}' and kind = 'item' and qty > 0 order by position limit 1`)
const SIGNED_RULE = 'A signed quote keeps what the client signed'
const VO_RULE = 'An approved variation order keeps what the client approved'
const col = (id, c) => one(`select ifnull(${c}, '') from quote_items where id = '${id}'`)
const amount = (q) => Number(one(`select amount_minor from quotes where id = '${q}'`))
const URL1 = `/quotes/${OM1}`

;(async () => {
  const b = await chromium.launch()
  const errors = []
  /* ── what the probe changes, kept to put back ── */
  sql(`drop table if exists rbi_bak_items; create table rbi_bak_items as select * from quote_items where quote_id in (${QUOTES.map((q) => `'${q}'`).join(',')})`)
  sql(`drop table if exists rbi_bak_quotes; create table rbi_bak_quotes as select id, items_view, items_labels, trade_vendors_json, amount_minor, amount2_minor, updated_at from quotes where id in (${QUOTES.map((q) => `'${q}'`).join(',')})`)
  const trades0 = one(`select quote(value) from settings where key = 'trades'`)
  const notes0 = one(`select quote(value) from settings where key = 'trade_notes'`)
  const you0 = one(`select id from members where is_you = 1`)
  const putBack = () => {
    sql(`delete from quote_items where quote_id in (${QUOTES.map((q) => `'${q}'`).join(',')}); insert into quote_items select * from rbi_bak_items`)
    sql(`update quotes set items_view = (select b.items_view from rbi_bak_quotes b where b.id = quotes.id), items_labels = (select b.items_labels from rbi_bak_quotes b where b.id = quotes.id), trade_vendors_json = (select b.trade_vendors_json from rbi_bak_quotes b where b.id = quotes.id), amount_minor = (select b.amount_minor from rbi_bak_quotes b where b.id = quotes.id), amount2_minor = (select b.amount2_minor from rbi_bak_quotes b where b.id = quotes.id), updated_at = (select b.updated_at from rbi_bak_quotes b where b.id = quotes.id) where id in (${QUOTES.map((q) => `'${q}'`).join(',')})`)
    sql(`delete from settings where key = 'trades'`); if (trades0) sql(`insert into settings (key, value, updated_at) values ('trades', ${trades0}, ${Date.now()})`)
    sql(`delete from settings where key = 'trade_notes'`); if (notes0) sql(`insert into settings (key, value, updated_at) values ('trade_notes', ${notes0}, ${Date.now()})`)
    if (you0) sql(`update members set is_you = case when id = '${you0}' then 1 else 0 end`)
  }
  const restoreItems = (q) => { sql(`delete from quote_items where quote_id = '${q}'; insert into quote_items select * from rbi_bak_items where quote_id = '${q}'`); sql(`update quotes set items_labels = (select b.items_labels from rbi_bak_quotes b where b.id = quotes.id), trade_vendors_json = (select b.trade_vendors_json from rbi_bak_quotes b where b.id = quotes.id), amount_minor = (select b.amount_minor from rbi_bak_quotes b where b.id = quotes.id) where id = '${q}'`) }
  const view = (q, v) => sql(`update quotes set items_view = '${v}' where id = '${q}'`)

  const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  const snack = async (p = page) => (await p.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
  const undo = (p = page) => p.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).last().click()
  const open = async (url = URL1) => {
    await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, 900)
    await page.evaluate(() => { const el = document.querySelector('#section-items'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130) })
    await page.waitForTimeout(300)
  }
  const bucket = (k, p = page) => p.locator(`#section-items [data-bucket="${k}"]`).first()
  const bucketMenu = async (k) => { await bucket(k).scrollIntoViewIfNeeded(); await bucket(k).hover(); await bucket(k).getByRole('button', { name: `More options for ${k}` }).click(); await page.getByTestId('bucket-menu').waitFor(); await page.waitForTimeout(250) }
  const row = (id) => page.locator(`#section-items [role="row"][data-item-id="${id}"]`).first()
  const kebab = async (id) => { await row(id).scrollIntoViewIfNeeded(); await row(id).hover(); await row(id).getByRole('button', { name: /^More options for/ }).click(); await page.waitForTimeout(350) }
  const lumpDlg = () => page.getByTestId('lump-dialog')
  const tick = async (id) => { await row(id).scrollIntoViewIfNeeded(); await row(id).locator('label').first().click(); await page.waitForTimeout(200) }
  const lumpLine = (q = OM1) => one(`select id from quote_items where quote_id = '${q}' and print_as = 'package' and category = 'Painting' limit 1`)

  try {
    await step('A · the trade bucket’s ⋮ in View by: Trade', async () => {
      view(OM1, 'category'); await open()
      const trades = await page.locator('#section-items [data-bucket]').evaluateAll((els) => els.map((e) => e.getAttribute('data-bucket')))
      const withMenu = await page.locator('#section-items [data-bucket]').evaluateAll((els) => els.filter((e) => e.querySelector('[data-testid="bucket-more"]')).map((e) => e.getAttribute('data-bucket')))
      ok(withMenu.length === trades.filter((t) => t !== 'No trade').length && !withMenu.includes('No trade'), 'every trade’s bucket carries a ⋮ — No trade none', `${withMenu.length} of ${trades.length}: ${trades.join(' · ')}`)
      await page.mouse.move(5, 5); await page.waitForTimeout(250)
      const rest = Number(await bucket('Painting').getByTestId('bucket-more').evaluate((el) => getComputedStyle(el).opacity))
      await bucket('Painting').hover(); await page.waitForTimeout(250)
      const hover = Number(await bucket('Painting').getByTestId('bucket-more').evaluate((el) => getComputedStyle(el).opacity))
      ok(rest < 0.6 && hover === 1, 'faint at rest, the pill on hover — the line rows’ own (REG-575)', `${rest} → ${hover}`)
      const bb = await bucket('Painting').boundingBox()
      await shot(page, '01-bucket-hover-1440', { clip: { x: 0, y: bb.y - 120, width: 1440, height: 300 } })
      await bucketMenu('Painting')
      const rows = await page.getByTestId('bucket-menu').getByRole('menuitem').allInnerTexts()
      ok(/^Rename trade…/.test(rows[0] ?? '') && /^Section note…/.test(rows[1] ?? '') && /^Set a lump sum…/.test(rows[2] ?? '') && rows.length === 3, 'its rows: Rename trade… · Section note… · Set a lump sum… (a studio trade: no Add to the studio’s trades)', rows.join(' | '))
      const note = page.getByTestId('bucket-note')
      ok((await note.getAttribute('aria-disabled')) === 'true' && (await words(note)).includes('Name a section “Painting” to give the trade a note on this quote'), 'Section note… rests, saying why — no section is named after the trade', await words(note))
      await shot(page, '02-bucket-menu-1440', { clip: { x: 700, y: bb.y - 60, width: 740, height: 340 } })
      await page.keyboard.press('Escape')
      /* (REG-5160, a bug fix) the toolbar's Collapse all folds No trade too — it folded "Uncategorized", a bucket no longer drawn */
      await page.locator('#section-items').getByTestId('toolbar-fold').click(); await page.waitForTimeout(500)
      const openAfter = await page.locator('#section-items [data-bucket] button[aria-expanded="true"]').count()
      ok(openAfter === 0, 'the toolbar’s Collapse all folds every bucket — No trade too', `${openAfter} open`)
      ok(/Expand all$/.test(await words(page.locator('#section-items').getByTestId('toolbar-fold'))), '…and then reads Expand all', await words(page.locator('#section-items').getByTestId('toolbar-fold')))
      await page.locator('#section-items').getByTestId('toolbar-fold').click(); await page.waitForTimeout(500)
    })

    await step('B · Set a lump sum for a trade (INV-110)', async () => {
      const amt0 = amount(OM1)
      const gst = Number(one(`select gst_pct from quote_items where id = '${PAINT}'`))
      const paintTotal = Number(col(PAINT, 'cost_minor')) + Number(col(PAINT, 'markup_minor'))
      await bucketMenu('Painting'); await page.getByTestId('bucket-lump').click(); await lumpDlg().waitFor(); await page.waitForTimeout(300)
      const dlg = page.getByRole('dialog', { name: 'Lump sum for “Painting”' })
      ok(await dlg.count() === 1, 'the dialog: “Lump sum for “Painting””')
      ok((await words(page.getByTestId('lump-help'))) === 'Prints as one line at the end of Painting. Its items stay listed and print “Packaged”.', 'its helper says where it prints and what its items print')
      ok((await dlg.getByRole('textbox', { name: 'Label' }).inputValue()) === 'Lump sum', 'Label starts as “Lump sum”')
      ok((await words(page.getByTestId('lump-priced'))) === '1 item has its own price — it prints “Packaged” and leaves the total.', 'a line with a price of its own is named', await words(page.getByTestId('lump-priced')))
      ok(await dlg.getByRole('button', { name: 'Remove lump sum' }).count() === 0, 'no Remove lump sum before there is one')
      await dlg.getByRole('textbox', { name: 'Amount (S$)' }).fill('=48000/4')
      await shot(page, '03-lump-dialog-1440')
      await page.getByTestId('lump-save').click()
      const s1 = await until(() => snack(), (t) => /Painting is priced as a lump sum/.test(t))
      ok(/Painting is priced as a lump sum — S\$12,000\.00/.test(s1) && /Undo/.test(s1), 'the snackbar: “Painting is priced as a lump sum — S$12,000.00”, with Undo', s1)
      const L = await until(() => lumpLine(), (v) => !!v)
      ok(!!L, 'a line printed as A package joins Painting')
      const f = sql(`select name, qty, unit, cost_minor, markup_minor, no_number, category, ifnull(parent_id, '-') from quote_items where id = '${L}'`)
      ok(f === `Lump sum|1.0|Lot|1200000|0|1|Painting|-`, '…“Lump sum”, 1 Lot, S$12,000 as its cost with no markup, no number, filed under Painting, beside its line', f)
      const at = Number(col(L, 'position')), pAt = Number(col(PAINT, 'position'))
      ok(at === pAt + 1, '…right after the trade’s last line', `${pAt} → ${at}`)
      ok(col(PAINT, 'print_as') === 'packaged', 'the trade’s priced line prints “Packaged”')
      const want = amt0 - Math.round(paintTotal * (1 + gst / 100)) + Math.round(1200000 * (1 + gst / 100))
      const amt1 = await until(() => amount(OM1), (v) => v !== amt0)
      ok(Math.abs(amt1 - want) <= 2, 'the quote’s amount counts the lump sum once and the packaged line not at all', `${amt0} → ${amt1} (want ≈ ${want})`)
      await page.waitForTimeout(400)
      const lb = await row(L).boundingBox().catch(() => null)
      if (lb) await shot(page, '04-lump-line-1440', { clip: { x: 0, y: Math.max(0, lb.y - 200), width: 1440, height: 320 } })
      ok(await row(L).getByTestId('package-tag').count() === 1, 'the line reads as a package in the table (its Package tag)')
      /* the paper: the package's total row and the packaged line, as Print as › A package prints them (UAT row 521) */
      const pv = await b.newPage({ viewport: { width: 1440, height: 1024 } })
      await pv.goto(`${BASE}/quotes/${OM1}/preview`, { waitUntil: 'networkidle' }); await pv.waitForTimeout(1200)
      const paper = (await pv.locator('[data-page]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
      ok(/Total Painting Cost:/.test(paper) && /12,000\.00/.test(paper), 'the Preview prints “Total Painting Cost:” with the lump sum', paper.slice(paper.indexOf('Painting'), paper.indexOf('Painting') + 200))
      ok(/Packaged/.test(paper), '…and the trade’s line prints “Packaged”')
      await pv.close()
      await page.bringToFront()
      await undo(); await page.waitForTimeout(1500)
      ok(await until(() => lumpLine(), (v) => !v) === '' && col(PAINT, 'print_as') === '', 'Undo takes the lump sum back — the line prints its price again')
      /* again, then Edit lump sum… */
      await bucketMenu('Painting'); await page.getByTestId('bucket-lump').click(); await lumpDlg().waitFor()
      await page.getByRole('dialog').getByRole('textbox', { name: 'Amount (S$)' }).fill('12000'); await page.getByTestId('lump-save').click()
      const L2 = await until(() => lumpLine(), (v) => !!v)
      await page.waitForTimeout(800)
      await bucketMenu('Painting')
      ok((await words(page.getByTestId('bucket-lump'))) === 'Edit lump sum…', 'with one there the row reads Edit lump sum…')
      await page.getByTestId('bucket-lump').click(); await lumpDlg().waitFor(); await page.waitForTimeout(300)
      const d2 = page.getByRole('dialog', { name: 'Lump sum for “Painting”' })
      ok((await d2.getByRole('textbox', { name: 'Amount (S$)' }).inputValue()) === '12000', 'it opens on the lump sum as it is')
      ok(await page.getByTestId('lump-priced').count() === 0, '…with no line left to name (the trade’s line prints Packaged already)')
      await d2.getByRole('textbox', { name: 'Amount (S$)' }).fill('15000'); await d2.getByRole('textbox', { name: 'Label' }).fill('Painting package')
      await page.getByTestId('lump-save').click()
      await until(() => col(L2, 'markup_minor'), (v) => v === '300000')
      ok(lumpLine() === L2 && col(L2, 'cost_minor') === '1200000' && col(L2, 'markup_minor') === '300000' && col(L2, 'name') === 'Painting package', 'Edit keeps the line and its cost — the markup takes the change, the label renames it', sql(`select cost_minor, markup_minor, name from quote_items where id = '${L2}'`))
      await page.waitForTimeout(800)
      /* Remove lump sum */
      await bucketMenu('Painting'); await page.getByTestId('bucket-lump').click(); await lumpDlg().waitFor(); await page.waitForTimeout(300)
      await page.getByTestId('lump-remove').click()
      const s3 = await until(() => snack(), (t) => /Lump sum removed/.test(t))
      ok(/Lump sum removed/.test(s3) && /Undo/.test(s3), 'Remove lump sum: “Lump sum removed”, with Undo', s3)
      ok(await until(() => lumpLine(), (v) => !v) === '' && col(PAINT, 'print_as') === '', '…the line goes and the trade’s line prints its price again')
      await undo(); await page.waitForTimeout(1500)
      ok(await until(() => lumpLine(), (v) => !!v) === L2 && col(PAINT, 'print_as') === 'packaged', 'Undo puts the lump sum and the Packaged mark back')
      restoreItems(OM1)
      /* from a line's ⋮ in View by: None */
      view(OM1, 'none'); await open()
      await kebab(PAINT)
      const r = page.getByTestId('row-lump')
      ok((await words(r)) === 'Set a lump sum for “Painting”…', 'View by: None — a line’s ⋮ › Set a lump sum for “Painting”…', await words(r))
      await r.click(); await lumpDlg().waitFor()
      ok(await page.getByRole('dialog', { name: 'Lump sum for “Painting”' }).count() === 1, '…opens the same dialog')
      await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(300)
      await kebab(BED)
      ok(await page.getByTestId('row-lump').count() === 0, 'a section’s ⋮ has no lump sum row')
      await page.keyboard.press('Escape')
    })

    await step('C · Rename a trade on this quote (INV-116)', async () => {
      restoreItems(OM1); view(OM1, 'category')
      sql(`update quotes set trade_vendors_json = '{"painting":"Brush & Co"}' where id = '${OM1}'`)
      await open()
      await bucketMenu('Painting'); await page.getByTestId('bucket-rename').click(); await page.getByTestId('rename-trade-dialog').waitFor(); await page.waitForTimeout(300)
      const d = page.getByRole('dialog', { name: 'Rename trade' })
      const box = d.getByRole('textbox', { name: /Trade name/ })
      ok((await box.inputValue()) === 'Painting', 'the dialog: “Rename trade”, its field “Trade name” holding the name')
      ok((await words(page.getByTestId('rename-trade-help'))) === 'This renames it on this quote. To rename it for every quote, use Settings › Quote rules › Trades.', 'a studio trade: the help says where to rename it for every quote', await words(page.getByTestId('rename-trade-help')))   // (One Settings 2026-11-28, a deliberate change) the place's new name
      ok(/\/settings\?section=quotes/.test((await page.getByTestId('rename-trade-settings').getAttribute('href')) ?? '') && /#trades$/.test((await page.getByTestId('rename-trade-settings').getAttribute('href')) ?? ''), '…as a link for an Owner, to Settings › Quotes & pricing › Trades (with the way back)', await page.getByTestId('rename-trade-settings').getAttribute('href'))
      ok(await page.getByTestId('rename-trade-save').isDisabled(), 'Save waits while the name is unchanged')
      await box.fill('Wall painting'); await shot(page, '05-rename-dialog-1440')
      await page.getByTestId('rename-trade-save').click()
      const s = await until(() => snack(), (t) => /Renamed to/.test(t))
      ok(/Renamed to “Wall painting”/.test(s) && /Undo/.test(s), 'the snackbar: “Renamed to “Wall painting””, with Undo', s)
      ok(await until(() => col(PAINT, 'category'), (v) => v === 'Wall painting') === 'Wall painting', 'the trade’s line now files under Wall painting')
      ok(/"wall painting":"Brush & Co"/.test(one(`select trade_vendors_json from quotes where id = '${OM1}'`)), 'the trade’s vendor on this quote follows the name')
      ok(await bucket('Wall painting').count() === 1, 'its bucket reads Wall painting')
      const otherQuote = one(`select count(*) from quote_items where quote_id = '${OM4}' and category = 'Painting'`)
      ok(Number(otherQuote) > 0, 'another quote keeps its Painting — this quote only', otherQuote)
      await undo()
      ok(await until(() => col(PAINT, 'category'), (v) => v === 'Painting') === 'Painting' && /"painting":"Brush & Co"/.test(one(`select trade_vendors_json from quotes where id = '${OM1}'`)), 'Undo gives the lines and the vendor their old name')
      await page.waitForTimeout(800)
      /* onto a trade the quote has: the merge */
      const masonryN = Number(one(`select count(*) from quote_items where quote_id = '${OM1}' and kind = 'item' and category in ('Masonry', 'Hacking')`))
      await bucketMenu('Hacking'); await page.getByTestId('bucket-rename').click(); await page.getByTestId('rename-trade-dialog').waitFor(); await page.waitForTimeout(200)
      await page.getByRole('dialog', { name: 'Rename trade' }).getByRole('textbox', { name: /Trade name/ }).fill('masonry')
      await page.getByTestId('rename-trade-save').click(); await page.waitForTimeout(500)
      const q = page.getByRole('dialog', { name: 'Merge into “Masonry”?' })
      ok(await q.count() === 1, 'a name the quote has asks first: “Merge into “Masonry”?” (its own spelling)')
      ok((await words(q)).includes(`“Hacking” and “Masonry” become one trade. Their ${masonryN} items stay together.`), 'it says what merges and how many items the two hold', await words(q))
      await shot(page, '06-merge-confirm-1440')
      await page.getByTestId('merge-trade').click()
      const s2 = await until(() => snack(), (t) => /Merged into/.test(t))
      ok(/Merged into “Masonry”/.test(s2) && /Undo/.test(s2), 'Merge: “Merged into “Masonry””, with Undo', s2)
      ok(await until(() => col(HACK, 'category'), (v) => v === 'Masonry') === 'Masonry', 'Hacking’s line is a Masonry line now')
      await undo()
      ok(await until(() => col(HACK, 'category'), (v) => v === 'Hacking') === 'Hacking', 'Undo gives it back its own trade')
      await page.waitForTimeout(800)
      /* a studio trade with no items here rests */
      const empty = await page.locator('#section-items [data-bucket]').evaluateAll((els) => els.filter((e) => !e.nextElementSibling || e.nextElementSibling.hasAttribute('data-bucket') || !e.nextElementSibling.getAttribute('data-item-id')).map((e) => e.getAttribute('data-bucket')).filter((k) => k !== 'No trade'))
      const emptyOne = empty.find((k) => Number(one(`select count(*) from quote_items where quote_id = '${OM1}' and category = '${k.replace(/'/g, "''")}'`)) === 0)
      if (emptyOne) {
        await bucketMenu(emptyOne)
        const r = page.getByTestId('bucket-rename')
        ok((await r.getAttribute('aria-disabled')) === 'true' && (await words(r)).includes(`${emptyOne} has no items on this quote`), `a studio trade this quote doesn’t use (${emptyOne}) — Rename rests, saying why`, await words(r))
        await page.keyboard.press('Escape')
      } else ok(true, '(no empty studio trade bucket on this quote — checked on the server below)')
      const e1 = await call(ACTIONS, 'renameQuoteTrade', URL1, [OM1, { from: 'Tiling works', to: 'Tiles' }])
      ok(e1.result?.error === 'Tiling works has no items on this quote', '…and the server says the same', JSON.stringify(e1.result))
      const g = await call(ACTIONS, 'renameQuoteTrade', `/quotes/${OM8}`, [OM8, { from: 'Carpentry', to: 'Joinery' }])
      ok(g.result?.error === 'Carpentry is priced in two grades on this quote — change the grades first', 'a trade priced in two grades keeps its name, with the rule', JSON.stringify(g.result))
      sql(`update quotes set trade_vendors_json = (select b.trade_vendors_json from rbi_bak_quotes b where b.id = quotes.id) where id = '${OM1}'`)
    })

    await step('D · Section note… on a trade a section is named after', async () => {
      restoreItems(OM1); sql(`update quote_items set name = 'Painting', description = '', description_html = null where id = '${BED}'`)
      view(OM1, 'category'); await open()
      await bucketMenu('Painting')
      const n = page.getByTestId('bucket-note')
      ok((await n.getAttribute('aria-disabled')) !== 'true', 'with a section named Painting, Section note… is live')
      await n.click()
      const d = page.getByRole('dialog', { name: 'Section note' }); await d.waitFor(); await page.waitForTimeout(400)
      ok((await words(d)).includes('Painting'), 'it opens that section’s note dialog (SN’s)')
      await d.getByTestId('words-description').locator('[contenteditable]').click(); await page.keyboard.type('Two coats on every wall')
      await d.getByRole('button', { name: 'Save' }).click()
      const s = await until(() => snack(), (t) => /Section note saved/.test(t))
      ok(/Section note saved — it prints under “Painting”/.test(s), 'Save says where the note prints — the trade’s band', s)
      ok((await until(() => col(BED, 'description'), (v) => /Two coats/.test(v))).includes('Two coats'), 'the note is the section’s own')
      await page.waitForTimeout(800)
      const m = bucket('Painting').getByTestId('section-note-mark')
      ok(await m.count() === 1, 'the trade’s bucket now shows the note’s mark (Yash: “a small notes icon … when one is set”)')
      if (await m.count()) { await m.hover(); await page.waitForTimeout(450); ok((await words(page.locator('[role="tooltip"]').last())) === 'Prints a note', '…its words: “Prints a note”'); await page.mouse.move(5, 5) }
      restoreItems(OM1)
    })

    await step('E · Add trade, also for the studio (INV-114)', async () => {
      view(OM1, 'category'); await open()
      const add = page.locator('#section-items').getByRole('button', { name: 'Add trade', exact: true }).first()
      await add.click(); await page.getByTestId('add-trade-dialog').waitFor(); await page.waitForTimeout(250)
      const d = page.getByRole('dialog', { name: 'Add trade' })
      ok(await d.getByRole('textbox', { name: /Trade name/ }).count() === 1, 'its field reads “Trade name”')
      ok((await words(page.getByTestId('add-trade-studio'))).includes('Also add to the studio’s trades') && (await words(page.getByTestId('add-trade-studio'))).includes('Every quote can pick it'), 'an Owner sees “Also add to the studio’s trades — Every quote can pick it”')
      ok(await page.getByTestId('add-trade-studio').getByRole('switch').isChecked().catch(async () => (await page.getByTestId('add-trade-studio').locator('input').isChecked())), '…on to start')
      await d.getByRole('textbox', { name: /Trade name/ }).fill('painting'); await page.waitForTimeout(200)
      ok((await words(d)).includes('“Painting” is already on this quote.') && await page.getByTestId('add-trade-save').isDisabled(), 'a name already here says so as it is typed — Save waits', await words(d))
      await shot(page, '07-add-trade-taken-1440')
      await d.getByRole('textbox', { name: /Trade name/ }).fill('Waterproofing'); await page.waitForTimeout(150)
      await page.getByTestId('add-trade-save').click()
      const s = await until(() => snack(), (t) => /Waterproofing/.test(t))
      ok(/Trade “Waterproofing” added/.test(s), 'switch on: “Trade “Waterproofing” added”', s)
      ok(/Waterproofing/.test(one(`select value from settings where key = 'trades'`)), '…and the studio’s trades take it')
      ok(/Waterproofing/.test(one(`select items_labels from quotes where id = '${OM1}'`)) && await bucket('Waterproofing').count() === 1, '…and the quote shows its bucket')
      await page.waitForTimeout(600)
      await add.click(); await page.getByTestId('add-trade-dialog').waitFor(); await page.waitForTimeout(250)
      await page.getByRole('dialog', { name: 'Add trade' }).getByRole('textbox', { name: /Trade name/ }).fill('Glass works')
      await page.getByTestId('add-trade-studio').click(); await page.waitForTimeout(150)
      await page.getByTestId('add-trade-save').click()
      const s2 = await until(() => snack(), (t) => /this quote only/.test(t))
      ok(/Added to this quote only/.test(s2) && !/Glass works/.test(one(`select value from settings where key = 'trades'`)), 'switch off: “Added to this quote only” — the studio’s list doesn’t change', s2)
      await page.waitForTimeout(600)
      await bucketMenu('Glass works')
      const a = page.getByTestId('bucket-add-studio')
      ok((await words(a)) === 'Add to the studio’s trades', 'a trade the studio doesn’t list: the bucket’s ⋮ › Add to the studio’s trades')
      await shot(page, '08-bucket-add-studio-1440', { clip: { x: 700, y: Math.max(0, (await bucket('Glass works').boundingBox()).y - 60), width: 740, height: 340 } })
      await a.click()
      const s3 = await until(() => snack(), (t) => /one of the studio’s trades/.test(t))
      ok(/“Glass works” is now one of the studio’s trades/.test(s3) && /Glass works/.test(one(`select value from settings where key = 'trades'`)), '…“Glass works” is now one of the studio’s trades', s3)
      await page.waitForTimeout(500)
      await bucketMenu('Glass works')
      ok(await page.getByTestId('bucket-add-studio').count() === 0, '…and the row is gone from its ⋮')
      await page.keyboard.press('Escape')
      /* from a line's Trade cell (the house one-name rule, S44I — M14) */
      view(OM1, 'none'); await open()
      const cell = row(ELEC).locator('[data-col="category"] button').first()
      if (await cell.count()) {
        await cell.click(); await page.waitForTimeout(300)
        await page.getByRole('menuitem', { name: 'Add trade' }).last().click(); await page.getByTestId('add-trade-dialog').waitFor(); await page.waitForTimeout(200)
        await page.getByRole('dialog', { name: 'Add trade' }).getByRole('textbox', { name: /Trade name/ }).fill('carpentry'); await page.waitForTimeout(150)
        ok((await words(page.getByRole('dialog', { name: 'Add trade' }))).includes('“Carpentry” is already on this quote — the line takes it.') && !(await page.getByTestId('add-trade-save').isDisabled()), 'from a line’s Trade cell a name already here is the one the line takes — Save stays live')
        await page.getByTestId('add-trade-save').click()
        ok(await until(() => col(ELEC, 'category'), (v) => v === 'Carpentry') === 'Carpentry', '…the line takes “Carpentry”')
      } else ok(true, '(the Trade column is off on this quote)')
      restoreItems(OM1)
      sql(`delete from settings where key = 'trades'`); if (trades0) sql(`insert into settings (key, value, updated_at) values ('trades', ${trades0}, ${Date.now()})`)
    })

    await step('F · Move to a trade or a room — the bulk bar (INV-121)', async () => {
      restoreItems(OM1); view(OM1, 'category'); await open()
      for (const id of [HACK, ELEC]) await tick(id)
      await page.getByRole('button', { name: 'Move to section' }).click(); await page.waitForTimeout(400)
      const m = page.getByTestId('bulk-move-menu')
      ok((await words(m.getByTestId('bulk-move-buckets'))) === 'Move to trade', 'View by: Trade — the menu opens on “Move to trade”')
      const items = await m.getByRole('menuitemradio').allInnerTexts()
      ok(items.includes('Masonry') && items.includes('No trade') && /Into a section/.test(await words(m)) && /Bathrooms/.test(await words(m)), '…the trades (No trade last), then Into a section with the sections', items.slice(0, 12).join(' · '))
      await shot(page, '09-bulk-move-trade-1440')
      await m.getByRole('menuitemradio', { name: 'Masonry', exact: true }).click()
      const s = await until(() => snack(), (t) => /moved to/.test(t))
      ok(/2 items moved to “Masonry”/.test(s) && /Undo/.test(s), '“2 items moved to “Masonry””, with Undo', s)
      ok(await until(() => col(HACK, 'category') + col(ELEC, 'category'), (v) => v === 'MasonryMasonry') === 'MasonryMasonry', 'both lines are Masonry lines')
      await undo()
      ok(await until(() => col(HACK, 'category') + '|' + col(ELEC, 'category'), (v) => v === 'Hacking|Electrical') === 'Hacking|Electrical', 'Undo gives each its own trade back')
      await page.waitForTimeout(600)
      /* View by: Room */
      view(OM1, 'room'); await open()
      const room0 = col(HACK, 'room')
      await tick(HACK)
      await page.getByRole('button', { name: 'Move to section' }).click(); await page.waitForTimeout(400)
      ok((await words(page.getByTestId('bulk-move-buckets'))) === 'Move to room', 'View by: Room — “Move to room”')
      await page.getByTestId('bulk-move-menu').getByRole('menuitemradio', { name: 'Living Room', exact: true }).click()
      const s2 = await until(() => snack(), (t) => /moved to “Living Room”/.test(t))
      ok(/1 item moved to “Living Room”/.test(s2) && (await until(() => col(HACK, 'room'), (v) => v === 'Living Room')) === 'Living Room', '“1 item moved to “Living Room”” — the line’s room', s2)
      await undo(); ok(await until(() => col(HACK, 'room'), (v) => v === room0) === room0, 'Undo gives it back its room')
      /* View by: None — the sections alone */
      view(OM1, 'none'); await open()
      await tick(HACK)
      await page.getByRole('button', { name: 'Move to section' }).click(); await page.waitForTimeout(400)
      ok(await page.getByTestId('bulk-move-buckets').count() === 0, 'View by: None — the sections alone, as before')
      await page.keyboard.press('Escape')
      restoreItems(OM1)
    })

    await step('G · Omit / Restore on one variation-order line (INV-121)', async () => {
      await open(`/quotes/${VO}`)
      const q0 = col(VO_LINE, 'qty')
      await kebab(VO_LINE)
      const r = page.getByTestId('row-sign')
      ok((await words(r)) === 'Omit', 'a variation order’s line ⋮ › Omit', await words(r))
      await shot(page, '10-vo-omit-row-1440')
      await r.click()
      const s = await until(() => snack(), (t) => /omitted/.test(t))
      ok(/1 line is omitted — credits on the order/.test(s) && /Undo/.test(s), 'the bulk bar’s words: “1 line is omitted — credits on the order”, with Undo', s)
      ok(Number(await until(() => col(VO_LINE, 'qty'), (v) => Number(v) < 0)) < 0, 'its quantity is a credit now')
      await undo(); ok(await until(() => col(VO_LINE, 'qty'), (v) => v === q0) === q0, 'Undo gives it back')
      await page.waitForTimeout(700)
      sql(`update quote_items set qty = -abs(qty) where id = '${VO_LINE}'`); await open(`/quotes/${VO}`)
      await kebab(VO_LINE)
      ok((await words(page.getByTestId('row-sign'))) === 'Restore', 'an omission’s ⋮ › Restore')
      await page.getByTestId('row-sign').click()
      const s2 = await until(() => snack(), (t) => /addition again/.test(t))
      ok(/1 line is an addition again/.test(s2), '“1 line is an addition again”', s2)
      ok(Number(await until(() => col(VO_LINE, 'qty'), (v) => Number(v) > 0)) > 0, 'its quantity adds again')
      restoreItems(VO)
      await open(URL1); await kebab(PAINT)
      ok(await page.getByTestId('row-sign').count() === 0, 'a quote’s line has no Omit')
      await page.keyboard.press('Escape')
    })

    await step('H · A locked quote — every new verb rests, the server refuses', async () => {
      view(OM4, 'category'); await open(`/quotes/${OM4}`)
      const k = (await page.locator('#section-items [data-bucket]').evaluateAll((els) => els.map((e) => e.getAttribute('data-bucket')))).find((x) => x === 'Painting') ?? 'Painting'
      await bucketMenu(k)
      for (const id of ['bucket-rename', 'bucket-note', 'bucket-lump']) {
        const it = page.getByTestId(id)
        ok((await it.getAttribute('aria-disabled')) === 'true' && (await words(it)).includes(SIGNED_RULE), `${await it.locator('span').first().innerText().catch(() => id)} rests with “${SIGNED_RULE}”`, await words(it))
      }
      await shot(page, '11-locked-bucket-menu-1440')
      await page.getByTestId('bucket-lump').click({ force: true }); await page.waitForTimeout(300)
      ok(await lumpDlg().count() === 0, 'a press opens nothing')
      await page.keyboard.press('Escape')
      const PAINT4 = lineOf(OM4, 'Painting, whole unit')
      view(OM4, 'none'); await open(`/quotes/${OM4}`)
      await kebab(PAINT4)
      const lr = page.getByTestId('row-lump')
      ok((await lr.getAttribute('aria-disabled')) === 'true' && (await words(lr)).includes(SIGNED_RULE), 'a line’s Set a lump sum for “Painting”… rests too')
      await page.keyboard.press('Escape')
      const snap = () => one(`select group_concat(id || ':' || ifnull(category,'') || ':' || ifnull(print_as,'') || ':' || qty || ':' || cost_minor || ':' || markup_minor, ',') from (select * from quote_items where quote_id = '${OM4}' order by id)`)
      const before = snap()
      const r1 = await call(ACTIONS, 'setTradeLumpSum', `/quotes/${OM4}`, [OM4, { trade: 'Painting', amountMinor: 100000, name: 'Lump sum' }])
      ok(r1.result?.error === SIGNED_RULE, 'setTradeLumpSum is refused with the rule', JSON.stringify(r1.result))
      const r2 = await call(ACTIONS, 'removeTradeLumpSum', `/quotes/${OM4}`, [OM4, { lineId: PAINT4 }])
      ok(r2.result?.error === SIGNED_RULE, 'removeTradeLumpSum is refused with the rule', JSON.stringify(r2.result))
      const r3 = await call(ACTIONS, 'renameQuoteTrade', `/quotes/${OM4}`, [OM4, { from: 'Painting', to: 'Wall painting' }])
      ok(r3.result?.error === SIGNED_RULE, 'renameQuoteTrade is refused with the rule', JSON.stringify(r3.result))
      const r4 = await call(ACTIONS, 'undoRenameQuoteTrade', `/quotes/${OM4}`, [OM4, { was: [{ id: PAINT4, category: 'Hacking' }], to: 'Painting', labelsJson: null, tradeVendorsJson: null }])
      ok(r4.result?.error === SIGNED_RULE, 'undoRenameQuoteTrade is refused with the rule', JSON.stringify(r4.result))
      ok(snap() === before, '…and nothing on the signed quote changed')
      /* a confirmed variation order's line: Omit rests */
      await open(`/quotes/${VOC}`)
      await kebab(VOC_LINE)
      const sr = page.getByTestId('row-sign')
      ok((await sr.getAttribute('aria-disabled')) === 'true' && (await words(sr)).includes(VO_RULE), `a confirmed variation order’s Omit rests with “${VO_RULE}”`, await words(sr))
      await page.keyboard.press('Escape')
      view(OM4, 'none')
    })

    await step('I · A Designer', async () => {
      sql(`update members set is_you = case when id = 'sarah' then 1 else 0 end`)
      view(OM1, 'category'); sql(`update quotes set items_labels = '{"categories":["Glass works"],"rooms":[],"sections":[],"vendors":[]}' where id = '${OM1}'`)
      await open()
      await page.locator('#section-items').getByRole('button', { name: 'Add trade', exact: true }).first().click(); await page.getByTestId('add-trade-dialog').waitFor(); await page.waitForTimeout(200)
      ok(await page.getByTestId('add-trade-studio').count() === 0, 'Add trade has no studio switch — a Designer adds to this quote')
      await page.getByRole('dialog', { name: 'Add trade' }).getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(300)
      await bucketMenu('Glass works')
      const a = page.getByTestId('bucket-add-studio')
      ok((await a.getAttribute('aria-disabled')) === 'true' && (await words(a)).includes('Only an Owner or an Admin changes the studio’s trades'), 'Add to the studio’s trades rests with the rule', await words(a))
      await page.keyboard.press('Escape')
      const r = await call('app/settings/trades-actions.ts', 'addTrade', URL1, ['Glass works'])
      ok(r.result?.error === 'Only an Owner or an Admin changes the studio’s trades', '…and the server refuses it with the rule', JSON.stringify(r.result))
      sql(`update members set is_you = case when id = '${you0}' then 1 else 0 end`)
      restoreItems(OM1)
    })

    await step('J · A phone at 390, a tablet at 768 and 1024 sideways (touch)', async () => {
      view(OM1, 'category')
      const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const p = await phone.newPage(); p.setDefaultTimeout(12000)
      p.on('pageerror', (e) => errors.push(`390: ${e.message}`))
      await p.goto(`${BASE}/quotes/${OM1}?edit=items`, { waitUntil: 'networkidle' }); await settle(p, 1000)
      const pb = p.locator('[data-testid="item-cards"] [data-bucket="Painting"]').first()
      await pb.scrollIntoViewIfNeeded()
      const k = pb.getByRole('button', { name: 'More options for Painting' })
      ok(await k.isVisible() && Number(await pb.getByTestId('bucket-more').evaluate((el) => getComputedStyle(el).opacity)) === 1, 'the bucket heading carries its ⋮, always there')
      const kb = await k.boundingBox()
      ok(kb && kb.width >= 36, 'the house 36 kebab (its 44 box is the IconButton’s own)', JSON.stringify(kb))
      await shot(p, '12-phone-bucket')
      await k.tap(); await p.waitForTimeout(500)
      ok(await p.getByTestId('bucket-menu').isVisible(), 'a tap opens its rows in the sheet')
      await shot(p, '13-phone-bucket-sheet')
      await p.getByTestId('bucket-lump').tap(); await p.getByTestId('lump-dialog').waitFor(); await p.waitForTimeout(500)
      const d = p.getByRole('dialog', { name: 'Lump sum for “Painting”' })
      ok(await inside(p.getByTestId('lump-save'), 390) && await inside(d.getByRole('button', { name: 'Cancel' }), 390), 'the lump sum dialog — Cancel · Save inside the screen')
      await d.getByRole('textbox', { name: 'Amount (S$)' }).fill('12000'); await shot(p, '14-phone-lump-dialog')
      await p.getByTestId('lump-save').tap()
      ok(!!(await until(() => lumpLine(), (v) => !!v)), 'Save writes the lump sum')
      await p.waitForTimeout(800)
      ok(!(await sideways(p)), 'nothing sideways at 390')
      await phone.close()
      restoreItems(OM1)
      const tab = await b.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const t = await tab.newPage(); t.setDefaultTimeout(12000)
      t.on('pageerror', (e) => errors.push(`768: ${e.message}`))
      await t.goto(`${BASE}/quotes/${OM1}?edit=items`, { waitUntil: 'networkidle' }); await settle(t, 1000)
      const tb = t.locator('[data-testid="item-cards"] [data-bucket="Painting"]').first()
      await tb.scrollIntoViewIfNeeded()
      ok(await tb.getByRole('button', { name: 'More options for Painting' }).isVisible(), '768 upright: the bucket card’s ⋮')
      await tb.getByRole('button', { name: 'More options for Painting' }).tap(); await t.waitForTimeout(400)
      ok(await t.getByTestId('bucket-menu').isVisible(), '…and its menu')
      await shot(t, '15-tablet-bucket-menu')
      await tab.close()
      const side = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
      const s = await side.newPage(); s.setDefaultTimeout(12000)
      s.on('pageerror', (e) => errors.push(`1024: ${e.message}`))
      await s.goto(`${BASE}/quotes/${OM1}?edit=items`, { waitUntil: 'networkidle' }); await settle(s, 1000)
      const sb = s.locator('[data-bucket="Painting"]').first()
      await sb.scrollIntoViewIfNeeded()
      const sk = sb.getByTestId('bucket-more')
      ok(await sk.count() === 1 && Number(await sk.evaluate((el) => getComputedStyle(el).opacity)) === 1, '1024 sideways (the touch grid): the bucket row’s ⋮ shows at rest')
      await shot(s, '16-tablet-sideways-bucket')
      await side.close()
    })
  } finally {
    putBack()
    unseedDraft(OM1, 'rbi1')
    sql(`drop table if exists rbi_bak_items; drop table if exists rbi_bak_quotes`)
    await b.close()
  }
  const real = errors.filter((e) => !/ResizeObserver|hydrat/i.test(e))
  ok(real.length === 0, 'no page errors', real.slice(0, 3).join(' | '))
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
