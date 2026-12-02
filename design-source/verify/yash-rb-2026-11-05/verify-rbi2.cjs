// RBI2 — Yash's Items-table designs (INV-112 · 119 · 120 · 122 · 123), built in 2.0 on Vicky's word (2026-11-05, REG-5180…).
// One block per rule, each asserting it:
//  A · where a line came from (INV-119): migration 0125's columns; every writer stamps it — Paste lines (paste), a Price book pick (book + when it took
//      the price), a template's starter sections (template + its id), Upload a quote (upload), Draft with Maison AI (maison); Duplicate and Undo keep
//      it; the ⋮'s head says it on the menu's first level (none for a typed line) and Price book › keeps its own; the optional Source column (off to
//      start) — the short word, a Maison AI line still to price in the warning tone;
//  B · the line's drawer at the desk (INV-112): ⋮ › Edit all details after Show full content (never Enter); every field; the Price book block — From
//      the Price book · {item}, Open in the Price book with the way back, the item's SKU · Internal note · Waste (%) read only; Unlink + Undo; the book's
//      price moved → "The Price book’s price changed on …" · Update this line (the server writes the book's figures) + Undo; an unlinked line's foot:
//      Save to Price book (+ Undo); a signed quote rests Edit all details and the server refuses Update / Unlink;
//  C · items without a price (INV-120): the send checks' own rule; the body's note row "2 without a price" · Previous · Next (wrapping, a folded
//      section opened first, the line pulsed); the Subtotal's InfoTip; "Every item has a price"; none on a signed quote;
//  D · a range across columns (INV-122): Shift+click in another column and Shift+→ from a box's edge make a rectangle; ⌘C copies it as a sheet's rows;
//      Esc lets it go first, the box keeping its words; ⌘D fills each column down, one Undo step; the corner square continues each column's series;
//  E · Remove all items (INV-123): the desk's bulk bar's Delete reads Remove all once every item is ticked; the confirm's words; the snackbar's Undo
//      brings every line back with its source; the server refuses it on a signed quote;
//  F · a phone at 390 and a tablet at 768 / 1024 (touch): the Items ⋮'s Next without a price (n) and Remove all items (none on a signed quote); the
//      card's Add a price and its source word with the column on; the sheet's head; the touch grid's drawer takes the Price book block.
// Run against `next start` on a scratch copy of the demo DB (migrated to 0125) — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-rbi2.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots-rbi2')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3079'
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
const ITEMS = 'app/quotes/items-actions.ts', LEADQ = 'app/leads/quotes-actions.ts', DRAFT = 'app/quotes/draft-actions.ts'

/* the demo's records: OM-10001 (Olivia Martinez, Draft) and OM-10004 (Ryan D’Souza, Signed); the 4-Room BTO template (six starter sections) */
const OM1 = '39e4c832-bf4a-409e-bf41-bfc8d19b4340', OM4 = '1f598389-4008-4079-a956-5dff071fb708'
const LEAD = one(`select lead_id from quotes where id = '${OM1}'`)
const TPL = '9f3a6a9b-5309-4d36-a27a-cee983e91028'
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
seedDraft(OM1, 'rbi2')
const lineOf = (q, name) => one(`select id from quote_items where quote_id = '${q}' and name = '${name.replace(/'/g, "''")}' limit 1`)
const VINYL = lineOf(OM1, 'Vinyl flooring, supply and install'), PAINT = lineOf(OM1, 'Painting, whole unit'), HAUL = lineOf(OM1, 'Haulage and debris disposal')
const GLASS = lineOf(OM1, 'Glass shower screen'), HACK = lineOf(OM1, 'Hacking of existing floor and wall tiles'), SCREED = lineOf(OM1, 'Cement screeding and waterproofing')
const CEIL = lineOf(OM1, 'False ceiling with cove lighting'), BATH = lineOf(OM1, 'Bathrooms')
const VINYL_BOOK = one(`select price_book_item_id from quote_items where id = '${VINYL}'`), PAINT_BOOK = one(`select price_book_item_id from quote_items where id = '${PAINT}'`)
const OM4_LINE = one(`select id from quote_items where quote_id = '${OM4}' and price_book_item_id is not null and kind = 'item' limit 1`)
const SIGNED_RULE = 'A signed quote keeps what the client signed'
const col = (id, c) => one(`select ifnull(${c}, '') from quote_items where id = '${id}'`)
const URL1 = `/quotes/${OM1}`

;(async () => {
  const b = await chromium.launch()
  const errors = []
  /* ── what the probe changes, kept to put back ── */
  const QUOTES = [OM1, OM4]
  const quotes0 = sql(`select id from quotes`).split('\n')
  const book0 = sql(`select id from price_book_items`).split('\n')
  const changes0 = sql(`select id from price_book_changes`).split('\n')
  sql(`drop table if exists rbi2_bak_items; create table rbi2_bak_items as select * from quote_items where quote_id in (${QUOTES.map((q) => `'${q}'`).join(',')})`)
  sql(`drop table if exists rbi2_bak_quotes; create table rbi2_bak_quotes as select id, items_view, items_columns, items_labels, amount_minor, amount2_minor, updated_at from quotes where id in (${QUOTES.map((q) => `'${q}'`).join(',')})`)
  sql(`drop table if exists rbi2_bak_book; create table rbi2_bak_book as select * from price_book_items where id in ('${VINYL_BOOK}', '${PAINT_BOOK}')`)
  const quoteTables = sql(`select m.name from sqlite_master m join pragma_table_info(m.name) p where m.type = 'table' and p.name = 'quote_id' and m.name not like 'rbi2_%'`).split('\n').filter(Boolean)
  const restoreItems = (q) => {
    sql(`delete from quote_items where quote_id = '${q}'; insert into quote_items select * from rbi2_bak_items where quote_id = '${q}'`)
    sql(`update quotes set items_view = (select b.items_view from rbi2_bak_quotes b where b.id = quotes.id), items_columns = (select b.items_columns from rbi2_bak_quotes b where b.id = quotes.id), items_labels = (select b.items_labels from rbi2_bak_quotes b where b.id = quotes.id), amount_minor = (select b.amount_minor from rbi2_bak_quotes b where b.id = quotes.id), amount2_minor = (select b.amount2_minor from rbi2_bak_quotes b where b.id = quotes.id), updated_at = (select b.updated_at from rbi2_bak_quotes b where b.id = quotes.id) where id = '${q}'`)
  }
  const putBack = () => {
    for (const q of QUOTES) restoreItems(q)
    const made = sql(`select id from quotes`).split('\n').filter((id) => id && !quotes0.includes(id))
    if (made.length) { const list = made.map((x) => `'${x}'`).join(','); for (const t of quoteTables) sql(`delete from ${t} where quote_id in (${list})`); sql(`delete from quotes where id in (${list})`) }
    const madeBook = sql(`select id from price_book_items`).split('\n').filter((id) => id && !book0.includes(id))
    if (madeBook.length) sql(`delete from price_book_items where id in (${madeBook.map((x) => `'${x}'`).join(',')})`)
    sql(`delete from price_book_items where id in ('${VINYL_BOOK}', '${PAINT_BOOK}'); insert into price_book_items select * from rbi2_bak_book`)
    const madeCh = sql(`select id from price_book_changes`).split('\n').filter((id) => id && !changes0.includes(id))
    if (madeCh.length) sql(`delete from price_book_changes where id in (${madeCh.map((x) => `'${x}'`).join(',')})`)
  }

  const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE })
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  const snack = async (p = page) => (await p.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
  const undo = (p = page) => p.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).last().click()
  const open = async (url = URL1, p = page) => {
    await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, 900)
    await p.evaluate(() => { const el = document.querySelector('#section-items'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130) })
    await p.waitForTimeout(300)
  }
  const row = (id, p = page) => p.locator(`#section-items [role="row"][data-item-id="${id}"]`).first()
  const kebab = async (id) => { await row(id).scrollIntoViewIfNeeded(); await row(id).hover(); await row(id).getByRole('button', { name: /^More options for/ }).click(); await page.waitForTimeout(350) }
  const menu = () => page.locator('[data-om-menu]').last()
  const cell = (id, c, p = page) => row(id, p).locator(`[data-col="${c}"]`).first()
  const box = (id, c, p = page) => cell(id, c, p).locator('[data-edit]').first()
  const drawer = () => page.getByTestId('line-pane')
  const closeDrawer = async () => { const d = page.locator('aside[role="dialog"]'); if (await d.count()) { await d.getByRole('button', { name: 'Done' }).click().catch(() => {}); await page.waitForTimeout(400) } }

  try {
    let pasted = ''
    await step('A · where a line came from (INV-119)', async () => {
      const cols = sql(`select name from pragma_table_info('quote_items') where name in ('source', 'source_ref', 'book_priced_at') order by name`).split('\n').join(',')
      ok(cols === 'book_priced_at,source,source_ref', 'migration 0125 adds quote_items.source · source_ref · book_priced_at', cols)
      ok(col(VINYL, 'source') === '' && col(HAUL, 'source') === '', 'the demo’s lines keep no source of their own (no repair: a linked line reads as the Price book’s)')
      /* Paste lines — the editor's own path: a sheet's block pasted into a cell, through the mapping dialog */
      await open()
      const before = new Set(sql(`select id from quote_items where quote_id = '${OM1}'`).split('\n'))
      await box(HAUL, 'qty').click()
      await page.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'Probe skirting\t12\tm\t8\nProbe sealant\t4\tPieces\t15'); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })) })
      const dlg = page.getByRole('dialog', { name: 'Paste from a spreadsheet' })
      await dlg.waitFor(); await page.waitForTimeout(300)
      await dlg.getByRole('button', { name: /^Add 2 items$/ }).click()
      const made = await until(() => sql(`select id || '|' || ifnull(source, '') from quote_items where quote_id = '${OM1}'`).split('\n').filter((x) => !before.has(x.split('|')[0])), (v) => v.length === 2)
      ok(made.length === 2 && made.every((x) => x.endsWith('|paste')), 'Paste lines stamps both lines “paste”', made.join(' · '))
      pasted = made[0]?.split('|')[0] ?? ''
      /* a Price book pick */
      const pick = await call(ITEMS, 'addQuoteItem', URL1, [OM1, { priceBookItemId: PAINT_BOOK }])
      const pid = pick.result?.id
      ok(!!pid && col(pid, 'source') === 'book' && Math.abs(Number(col(pid, 'book_priced_at')) - Date.now() / 1000) < 120, 'a Price book pick is “book”, with when it took the price', `${col(pid ?? '', 'source')} · ${col(pid ?? '', 'book_priced_at')}`)
      /* a typed line */
      const typed = await call(ITEMS, 'addQuoteItem', URL1, [OM1, { name: 'Probe typed line' }])
      ok(!!typed.result?.id && col(typed.result.id, 'source') === '' && col(typed.result.id, 'book_priced_at') === '', 'a typed line has none')
      /* Duplicate keeps it */
      const dup = await call(ITEMS, 'duplicateQuoteItem', URL1, [pasted])
      ok(!!dup.result?.id && col(dup.result.id, 'source') === 'paste', 'Duplicate keeps where the line came from')
      /* Undo writes every line back whole — with its source */
      const lines = (await call(ITEMS, 'listQuoteItems', URL1, [OM1])).result
      const rep = await call(ITEMS, 'replaceQuoteItems', URL1, [OM1, lines])
      ok(!rep.result?.error && col(pasted, 'source') === 'paste' && col(pid, 'source') === 'book' && col(pid, 'book_priced_at') !== '', 'Undo (replaceQuoteItems) keeps the source and the book’s stamp', JSON.stringify(rep.result).slice(0, 120))
      /* a template's starter sections, an upload, a Maison AI draft */
      const tq = (await call(LEADQ, 'createQuote', '/leads', [LEAD, TPL, {}])).result
      const tRows = typeof tq === 'string' ? sql(`select ifnull(source, '') || '|' || ifnull(source_ref, '') from quote_items where quote_id = '${tq}'`).split('\n') : []
      ok(tRows.length === 6 && tRows.every((x) => x === `template|${TPL}`), 'a template’s starter sections are “template”, with the template’s id', tRows.join(' · '))
      const uq = (await call(LEADQ, 'createQuoteFromUpload', '/leads', [LEAD, null, [{ name: 'Probe kitchen', lines: [{ name: 'Probe cabinets', qty: 1, costMinor: 120000 }] }, { name: null, lines: [{ name: 'Probe haulage', qty: 1, costMinor: 30000 }] }]])).result
      const uRows = uq?.id ? sql(`select kind || ':' || ifnull(source, '') from quote_items where quote_id = '${uq.id}'`).split('\n') : []
      ok(uRows.length >= 3 && uRows.every((x) => x.endsWith(':upload')), 'Upload a quote: its lines and the section it made are “upload”', uRows.join(' · '))
      const dq = (await call(DRAFT, 'createQuoteFromDraft', '/leads', [{ leadId: LEAD, brief: 'paint the whole flat and new kitchen cabinets' }])).result
      const dRows = dq?.id ? sql(`select ifnull(source, '') from quote_items where quote_id = '${dq.id}'`).split('\n') : []
      ok(dRows.length >= 2 && dRows.every((x) => x === 'maison'), 'Draft with Maison AI: every row it wrote is “maison”', `${dRows.length}: ${[...new Set(dRows)].join(' · ')}`)
      /* the ⋮'s head */
      await open()
      await kebab(PAINT)
      ok((await words(menu().getByTestId('line-source'))) === 'From the Price book · Painting, whole unit', 'a Price book line’s ⋮ opens on “From the Price book · Painting, whole unit”', await words(menu().getByTestId('line-source')))
      await shot(page, '01-menu-head-book')
      await menu().getByTestId('row-price-book').click(); await page.waitForTimeout(250)
      ok((await words(menu().getByTestId('line-source'))) === 'From the Price book · Painting, whole unit' && await menu().getByRole('menuitem', { name: 'Update the item from this line' }).count() === 1, 'Price book › keeps its own head for its saves')
      await page.keyboard.press('Escape'); await page.waitForTimeout(250)
      await kebab(pasted)
      ok((await words(menu().getByTestId('line-source'))) === 'Pasted from a sheet', 'a pasted line: “Pasted from a sheet”')
      await page.keyboard.press('Escape'); await page.waitForTimeout(250)
      await kebab(HAUL)
      ok(await menu().getByTestId('line-source').count() === 0, 'a typed line: no head')
      await page.keyboard.press('Escape'); await page.waitForTimeout(250)
      await open(`/quotes/${tq}`)
      const tg = one(`select id from quote_items where quote_id = '${tq}' order by position limit 1`)
      await kebab(tg)
      ok((await words(menu().getByTestId('line-source'))) === 'From the “4-Room BTO” template', 'a starter section: “From the “4-Room BTO” template”', await words(menu().getByTestId('line-source')))
      await page.keyboard.press('Escape')
      await open(`/quotes/${uq.id}`)
      await kebab(one(`select id from quote_items where quote_id = '${uq.id}' and kind = 'item' limit 1`))
      ok((await words(menu().getByTestId('line-source'))) === 'Read from your uploaded quote', 'an uploaded line: “Read from your uploaded quote”')
      await page.keyboard.press('Escape')
      /* the Source column, off to start; a Maison AI line still to price in the warning tone */
      await open(`/quotes/${dq.id}`)
      await page.locator('#section-items').getByRole('button', { name: 'Column settings' }).click(); await page.waitForTimeout(600)
      const cs = page.locator('[role="dialog"]', { hasText: 'Column settings' })
      const sw = cs.locator('li', { has: page.locator('span', { hasText: /^Source$/ }) }).locator('input[type="checkbox"], [role="switch"]').first()
      ok(await sw.count() === 1 && !(await sw.isChecked()), 'Column settings lists Source, off to start')
      await cs.locator('li', { has: page.locator('span', { hasText: /^Source$/ }) }).locator('label').first().click(); await page.waitForTimeout(800)
      await cs.getByRole('button', { name: 'Done' }).click(); await page.waitForTimeout(500)
      const srcWords = await page.locator('#section-items [role="row"][data-item-id] [data-col="source"]').evaluateAll((els) => els.map((e) => e.textContent.trim()).filter(Boolean))
      ok(srcWords.length >= 2 && srcWords.every((w) => w === 'Maison AI'), 'the column: “Maison AI” on every drafted row — plain words', srcWords.join(' · '))
      const priced = one(`select id from quote_items where quote_id = '${dq.id}' and kind = 'item' and cost_minor + markup_minor > 0 limit 1`)
      let zero = one(`select id from quote_items where quote_id = '${dq.id}' and kind = 'item' and cost_minor + markup_minor = 0 limit 1`)
      if (!zero) { zero = one(`select id from quote_items where quote_id = '${dq.id}' and kind = 'item' and id <> '${priced}' limit 1`); if (zero) { sql(`update quote_items set cost_minor = 0, markup_minor = 0 where id = '${zero}'`); await open(`/quotes/${dq.id}`) } }
      if (zero) ok(await cell(zero, 'source').getByTestId('line-source-word').getAttribute('data-warn') !== null, 'a drafted line still to price reads in the warning tone')
      if (priced) ok(await cell(priced, 'source').getByTestId('line-source-word').getAttribute('data-warn') === null, '…a priced one in the plain secondary ink')
      ok(!!zero || !!priced, 'the draft has lines to read')
      await shot(page, '02-source-column')
      /* the template's New quotes columns never offer it — a working view, not a template's start */
      const pv = await b.newPage({ viewport: { width: 1440, height: 1024 } })
      await pv.goto(`${BASE}/templates/${TPL}?tab=new-quotes`, { waitUntil: 'networkidle' }); await pv.waitForTimeout(1200)
      const chips = await pv.locator('button, [role="checkbox"]', { hasText: /^Source$/ }).count()
      ok(chips === 0, 'a template’s New quotes tab never offers the Source column')
      await pv.close()
    })

    await step('B · the line’s drawer at the desk (INV-112)', async () => {
      restoreItems(OM1)
      sql(`update price_book_items set sku = 'VF-205', internal_note = 'Order two weeks ahead' where id = '${VINYL_BOOK}'`)
      await open()
      await kebab(VINYL)
      const rows = await menu().getByRole('menuitem').allInnerTexts()
      const k = rows.findIndex((r) => /^Show full content/.test(r))
      /* (Dane's Items review, approved 2026-12-01, a deliberate change) REG-7807: the line's image row (row-image, "Add image…" / "Change image…")
         sits right after Show full content, and Edit all details (row-edit-all) right after it */
      const handles = await menu().getByRole('menuitem').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid') ?? ''))
      ok(k >= 0 && /^(Add|Change) image…/.test(rows[k + 1] ?? '') && handles[k + 1] === 'row-image' && /^Edit all details/.test(rows[k + 2] ?? '') && handles[k + 2] === 'row-edit-all',
         "the ⋮: the image row right after Show full content, Edit all details right after it (Dane's Items review, approved 2026-12-01, a deliberate change)", rows.join(' | '))
      await menu().getByTestId('row-edit-all').click(); await page.waitForTimeout(700)
      const aside = page.locator('aside[role="dialog"]')
      ok(await drawer().isVisible() && (await words(aside.locator('h2, [class*="title"]').first())).startsWith('Vinyl flooring'), 'it opens the house drawer, titled with the item’s name')
      ok(await drawer().getByTestId('line-fields').getAttribute('data-mode') === 'all', '…with every field of the line')
      const blk = page.getByTestId('line-book')
      ok((await words(page.getByTestId('line-book-from'))) === 'From the Price book · Vinyl flooring, supply and install', 'the Price book block: “From the Price book · Vinyl flooring, supply and install”')
      const href = await page.getByTestId('line-book-open').getAttribute('href')
      ok(href === `/company/price-book?open=${VINYL_BOOK}&from=${encodeURIComponent(URL1)}`, 'Open in the Price book: the item in Company › Price book, with the way back', href)
      const facts = await words(page.getByTestId('line-book-facts'))
      ok(/SKU VF-205/.test(facts) && /Internal note Order two weeks ahead/.test(facts) && /Waste \(%\) 5/.test(facts), 'the item’s SKU, internal note and — a purchase — its waste share, read only', facts)
      ok(await blk.locator('input, textarea').count() === 0, '…nothing to type in them (they are the book’s)')
      ok(await page.getByTestId('line-book-moved').count() === 0, 'no price note while the book’s price hasn’t moved')
      ok(await aside.getByTestId('line-book-save').count() === 0 && await aside.getByTestId('line-delete').count() === 1 && await aside.getByRole('button', { name: 'Done' }).count() === 1, 'its foot: Delete · Done (a line from the book offers no Save)')
      await shot(page, '03-drawer-book-1440')
      /* Unlink, with Undo */
      await page.getByTestId('line-book-unlink').click()
      ok(/Unlinked from the Price book/.test(await until(() => snack(), (t) => /Unlinked/.test(t))), 'Unlink: “Unlinked from the Price book”, with Undo')
      ok(await until(() => col(VINYL, 'price_book_item_id'), (v) => v === '') === '' && col(VINYL, 'book_priced_at') === '', '…the link and its stamp go')
      ok(await page.getByTestId('line-book').count() === 0 && await aside.getByTestId('line-book-save').count() === 1, '…the block leaves and the foot offers Save to Price book')
      await undo(); ok(await until(() => col(VINYL, 'price_book_item_id'), (v) => v === VINYL_BOOK) === VINYL_BOOK, 'Undo links it again')
      await closeDrawer()
      /* the book's price moved after the line took it */
      const cost0 = Number(col(VINYL, 'cost_minor'))
      sql(`update price_book_items set cost_minor = cost_minor + 50, updated_at = ${Math.floor(Date.now() / 1000)} where id = '${VINYL_BOOK}'`)
      sql(`insert into price_book_changes (id, item_id, kind, changes, note, by, at) values ('rbi2-change', '${VINYL_BOOK}', 'edited', '{"costMinor":[${cost0},${cost0 + 50}]}', null, 'dane', ${Math.floor(Date.now() / 1000)})`)
      await open()
      await kebab(VINYL); await menu().getByTestId('row-edit-all').click(); await page.waitForTimeout(700)
      const moved = await words(page.getByTestId('line-book-moved'))
      const d = new Date(); const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      ok(moved.startsWith(`The Price book’s price changed on ${d.getDate()} ${MON[d.getMonth()]}`) && /Update this line/.test(moved), 'the note: “The Price book’s price changed on {day} — Update this line”', moved)
      await shot(page, '04-drawer-price-moved')
      await page.getByTestId('line-book-update').click()
      const s2 = await until(() => snack(), (t) => /takes the Price book’s price/.test(t))
      ok(/takes the Price book’s price now/.test(s2) && /Undo/.test(s2), 'Update this line: the snackbar with Undo', s2)
      ok(Number(await until(() => col(VINYL, 'cost_minor'), (v) => Number(v) === cost0 + 50)) === cost0 + 50 && col(VINYL, 'book_priced_at') !== '', '…the server writes the book’s cost and the moment it took it')
      ok(await until(() => page.getByTestId('line-book-moved').count(), (n) => n === 0) === 0, '…and the note goes')
      await undo(); ok(Number(await until(() => col(VINYL, 'cost_minor'), (v) => Number(v) === cost0)) === cost0, 'Undo puts the line’s own price back')
      await closeDrawer()
      /* an unlinked line: Save to Price book, with Undo */
      await kebab(HAUL); await menu().getByTestId('row-edit-all').click(); await page.waitForTimeout(600)
      ok(await page.getByTestId('line-book').count() === 0 && (await words(page.getByTestId('line-book-save'))) === 'Save to Price book', 'a line not from the book: no block, and Save to Price book at the foot’s start')
      await shot(page, '05-drawer-unlinked')
      const bookN = Number(one(`select count(*) from price_book_items`))
      await page.getByTestId('line-book-save').click()
      ok(/Saved to the Price book as a new item/.test(await until(() => snack(), (t) => /Saved to the Price book/.test(t))), 'Save: “Saved to the Price book as a new item”, with Undo')
      ok(await until(() => col(HAUL, 'price_book_item_id'), (v) => v !== '') !== '' && col(HAUL, 'book_priced_at') !== '', '…the line points at its new item, priced from it now')
      await undo(); ok(Number(await until(() => one(`select count(*) from price_book_items`), (v) => Number(v) === bookN)) === bookN, 'Undo takes the item back out of the Price book')
      await closeDrawer()
      /* never Enter: it walks the column (REG-475) */
      await box(HACK, 'qty').click(); await page.keyboard.press('Enter'); await page.waitForTimeout(400)
      ok(await page.locator('aside[role="dialog"]').count() === 0, 'Enter in a cell walks the column — the drawer stays shut')
      /* a signed quote: the row rests, the server refuses */
      await open(`/quotes/${OM4}`)
      await kebab(OM4_LINE)
      const ea = menu().getByTestId('row-edit-all')
      ok((await ea.getAttribute('aria-disabled')) === 'true' && (await words(ea)).includes(SIGNED_RULE), `a signed quote’s Edit all details rests with “${SIGNED_RULE}”`, await words(ea))
      await page.keyboard.press('Escape')
      const t1 = await call(ITEMS, 'takeBookPrice', `/quotes/${OM4}`, [OM4_LINE])
      ok(t1.result?.error === SIGNED_RULE, 'takeBookPrice is refused with the rule', JSON.stringify(t1.result))
      const t2 = await call(ITEMS, 'updateQuoteItem', `/quotes/${OM4}`, [OM4_LINE, { priceBookItemId: null }])
      ok(t2.result?.error === SIGNED_RULE && col(OM4_LINE, 'price_book_item_id') !== '', 'an Unlink sent by hand is refused with the rule — the link stays', JSON.stringify(t2.result))
    })

    await step('C · items without a price (INV-120)', async () => {
      restoreItems(OM1)
      sql(`update quote_items set cost_minor = 0, markup_minor = 0 where id in ('${HAUL}', '${GLASS}'); update quote_items set print_as = 'foc' where id = '${CEIL}'; update quote_items set collapsed = 1 where id = '${BATH}'`)
      await open()
      const note = page.getByTestId('no-price')
      ok((await words(page.getByTestId('no-price-count'))) === '2 without a price', 'the body’s note row: “2 without a price” (the send checks’ own words)', await words(note))
      const tools = await page.locator('#section-items [class*="tools"]').first().boundingBox()
      ok(tools && tools.height <= 40, 'the toolbar keeps its one row (36)', JSON.stringify(tools))
      ok(await page.getByRole('button', { name: 'Previous item without a price' }).count() === 1 && await page.getByRole('button', { name: 'Next item without a price' }).count() === 1, 'Previous · Next, named')
      await shot(page, '06-no-price-row')
      const fresh = async () => (await page.locator('#section-items [data-fresh]').evaluateAll((els) => els.map((e) => e.getAttribute('data-item-id'))))
      await page.getByTestId('no-price-next').click(); await page.waitForTimeout(500)
      const f1 = await until(fresh, (v) => v.length > 0)
      ok(f1.includes(GLASS) && Number(await until(() => col(BATH, 'collapsed'), (v) => v === '0')) === 0, 'Next: the first in the table’s order — inside the folded Bathrooms, which opens — pulses', f1.join(','))
      const r = await row(GLASS).boundingBox()
      ok(r && r.y > 150 && r.y < 1000, '…centred in view', JSON.stringify(r))
      await shot(page, '07-no-price-next')
      await page.waitForTimeout(1600)
      await page.getByTestId('no-price-next').click(); ok((await until(fresh, (v) => v.length > 0)).includes(HAUL), 'Next again: the next one')
      await page.waitForTimeout(1600)
      await page.getByTestId('no-price-next').click(); ok((await until(fresh, (v) => v.length > 0)).includes(GLASS), '…and it wraps round to the first')
      await page.waitForTimeout(1600)
      await page.getByTestId('no-price-prev').click(); ok((await until(fresh, (v) => v.length > 0)).includes(HAUL), 'Previous steps back, wrapping round')
      /* the Subtotal's note */
      const tip = page.getByTestId('subtotal-worded')
      await tip.scrollIntoViewIfNeeded(); await tip.hover(); await page.waitForTimeout(700)
      const tt = await words(page.locator('[role="tooltip"]').last())
      ok(/^1 of \d+ items has no amount\. It prints a word \(FOC\) and stays out of the subtotal\.$/.test(tt), 'beside Subtotal: “1 of n items has no amount. It prints a word (FOC) and stays out of the subtotal.”', tt)
      await shot(page, '08-subtotal-tip')
      /* pricing them — the last one says so */
      /* (the final regression 2026-11-28, a probe fix) the price is typed once the cell's input holds the caret, and the count read when it settles —
         a click followed at once by Meta+A, the keys and Tab raced the cell's focus, and a fixed 900 ms raced the count (the One Settings session's trace) */
      const typeInto = async (id, name, v) => {
        await box(id, 'unitPrice').click()
        await page.waitForFunction((n) => document.activeElement?.getAttribute('aria-label') === `Unit price of ${n}`, name, { timeout: 5000 })
        await page.keyboard.press('Meta+a'); await page.keyboard.type(v); await page.keyboard.press('Tab')
      }
      await typeInto(GLASS, 'Glass shower screen', '500')
      ok(await until(() => words(page.getByTestId('no-price-count')), (t) => t === '1 without a price') === '1 without a price', 'a price typed: “1 without a price”')
      await typeInto(HAUL, 'Haulage and debris disposal', '750')
      ok(/Every item has a price/.test(await until(() => snack(), (t) => /Every item has a price/.test(t))), 'the last one priced: “Every item has a price”')
      ok(await until(() => page.getByTestId('no-price').count(), (n) => n === 0) === 0, '…and the row goes')
      await page.waitForTimeout(800)
      /* a signed quote: its lines take no price */
      sql(`update quote_items set cost_minor = 0, markup_minor = 0 where id = '${OM4_LINE}'`)
      await open(`/quotes/${OM4}`)
      ok(await page.getByTestId('no-price').count() === 0, 'a signed quote shows no such row, even with a line at S$0')
      restoreItems(OM4)
    })

    await step('D · a range across columns (INV-122)', async () => {
      restoreItems(OM1)
      await open()
      const runs = async () => (await page.locator('#section-items [data-run]').evaluateAll((els) => els.map((e) => `${e.closest('[data-item-id]').getAttribute('data-item-id')}:${e.getAttribute('data-col')}`)))
      await box(HACK, 'qty').click(); await page.waitForTimeout(150)
      await cell(VINYL, 'unit').click({ modifiers: ['Shift'] }); await page.waitForTimeout(300)
      const r1 = await runs()
      const want = [HACK, SCREED, VINYL].flatMap((id) => [`${id}:qty`, `${id}:unit`])
      ok(r1.length === 6 && want.every((x) => r1.includes(x)), 'Shift+click in another column: a range of 2 columns × 3 lines', r1.length)
      ok((await page.locator(`#section-items [role="row"][data-item-id="${VINYL}"] [data-col="unit"][data-run-end]`).count()) === 1, '…its corner square on its last cell')
      ok(await page.evaluate(() => document.activeElement?.closest('[data-col]')?.getAttribute('data-col')) === 'qty', '…the focus stays where it was')
      await shot(page, '09-range')
      await page.keyboard.press('Shift+ArrowRight'); await page.waitForTimeout(200)
      ok((await runs()).length === 9 && (await runs()).includes(`${VINYL}:cost`), 'Shift+→ from the box’s edge takes the next column (Cost)')
      await page.keyboard.press('Shift+ArrowLeft'); await page.waitForTimeout(200)
      ok((await runs()).length === 6, 'Shift+← gives it back')
      await page.keyboard.press('Meta+c'); await page.waitForTimeout(600)
      const clip = await page.evaluate(() => navigator.clipboard.readText())
      const exp = [HACK, SCREED, VINYL].map((id) => `${Number(col(id, 'qty'))}\t${col(id, 'unit')}`).join('\n')
      ok(clip === exp, '⌘C: the range as a sheet’s rows, tab-separated', JSON.stringify(clip))
      ok(/6 cells copied — paste them into a sheet/.test(await snack()), '…“6 cells copied — paste them into a sheet”')
      ok((await runs()).length === 6, '…and the range stays, as a sheet’s does')
      const v0 = await box(HACK, 'qty').inputValue()
      await page.keyboard.press('Escape'); await page.waitForTimeout(250)
      ok((await runs()).length === 0, 'Esc lets the range go first')
      ok(await page.evaluate(() => document.activeElement?.closest('[data-col]')?.getAttribute('data-col')) === 'qty' && (await box(HACK, 'qty').inputValue()) === v0, '…the box keeps the focus and its words (a second Esc is the cell’s own)')
      /* ⌘D on a range: each column's first cell into the rest, one Undo step */
      await cell(VINYL, 'unit').click({ modifiers: ['Shift'] }); await page.waitForTimeout(250)
      await page.keyboard.press('Meta+d')
      ok(/4 cells filled/.test(await until(() => snack(), (t) => /cells filled/.test(t))), '⌘D: “4 cells filled”')
      const q0 = col(HACK, 'qty'), u0 = col(HACK, 'unit')
      ok(await until(() => `${col(SCREED, 'qty')}|${col(VINYL, 'qty')}`, (v) => v === `${q0}|${q0}`) === `${q0}|${q0}` && col(VINYL, 'unit') === u0, '…each column down from its first cell, written')
      await page.locator('body').click({ position: { x: 5, y: 600 } }); await page.waitForTimeout(200)
      await page.keyboard.press('Meta+z')
      ok(await until(() => col(SCREED, 'qty'), (v) => v === one(`select qty from rbi2_bak_items where id = '${SCREED}'`)) === one(`select qty from rbi2_bak_items where id = '${SCREED}'`), '⌘Z takes the whole fill back in one step')
      await page.waitForTimeout(800)
      /* the corner square continues each column's series */
      await open()
      await box(HACK, 'qty').click(); await cell(SCREED, 'unit').click({ modifiers: ['Shift'] }); await page.waitForTimeout(300)
      const h = await page.locator(`#section-items [role="row"][data-item-id="${SCREED}"] [data-col="unit"] [data-fill-handle]`).boundingBox()
      const tgt = await row(VINYL).boundingBox()
      await page.mouse.move(h.x + 4, h.y + 4); await page.mouse.down(); await page.mouse.move(h.x + 4, tgt.y + tgt.height / 2, { steps: 8 }); await page.waitForTimeout(200)
      ok(await page.locator(`#section-items [role="row"][data-item-id="${VINYL}"] [data-fill]`).count() === 2, 'dragging the corner marks both columns on the row it reaches')
      await page.mouse.up(); await page.waitForTimeout(300)
      const step0 = Number(col(SCREED, 'qty')) - Number(col(HACK, 'qty'))
      const wantQty = Number(col(SCREED, 'qty')) + step0
      ok(Number(await until(() => col(VINYL, 'qty'), (v) => Number(v) === wantQty)) === wantQty && col(VINYL, 'unit') === col(SCREED, 'unit'), 'each column continues its own series (Qty by its step; Unit in turn)', `${col(VINYL, 'qty')} vs ${wantQty}`)
      ok(/2 cells filled/.test(await snack()), '…“2 cells filled”, one Undo step')
      await shot(page, '10-range-filled')
    })

    await step('E · Remove all items (INV-123)', async () => {
      restoreItems(OM1)
      sql(`update quote_items set source = 'paste' where id = '${HAUL}'`)
      await open()
      const n = Number(one(`select count(*) from quote_items where quote_id = '${OM1}'`)), lines = Number(one(`select count(*) from quote_items where quote_id = '${OM1}' and kind = 'item'`))
      await page.locator('label', { has: page.getByRole('checkbox', { name: 'Select all items' }) }).first().click(); await page.waitForTimeout(400)
      ok(await page.getByRole('button', { name: 'Remove all' }).count() === 1 && await page.getByRole('button', { name: /^Delete$/ }).count() === 0, 'every item ticked: the bulk bar’s Delete reads Remove all')
      await shot(page, '11-bulk-remove-all')
      await page.getByRole('button', { name: 'Remove all' }).click(); await page.waitForTimeout(400)
      const dlg = page.getByRole('dialog', { name: 'Remove all items?' })
      ok(await dlg.count() === 1 && (await words(dlg)).includes(`All ${lines} items leave the quote and its totals. The quote’s details, payments and files stay. You can undo this straight after.`), 'the confirm: “Remove all items?” and what stays', await words(dlg))
      await shot(page, '12-remove-all-confirm')
      await dlg.getByRole('button', { name: 'Remove all' }).click()
      ok(Number(await until(() => one(`select count(*) from quote_items where quote_id = '${OM1}'`), (v) => v === '0')) === 0, 'Remove all: every item leaves the quote')
      ok(new RegExp(`All ${lines} items removed`).test(await until(() => snack(), (t) => /items removed/.test(t))), `the snackbar: “All ${lines} items removed”, with Undo`)
      ok(Number(await until(() => one(`select amount_minor from quotes where id = '${OM1}'`), (v) => v === '0')) === 0, '…and the quote’s amount is S$0')
      await undo()
      ok(Number(await until(() => one(`select count(*) from quote_items where quote_id = '${OM1}'`), (v) => Number(v) === n)) === n, 'Undo brings every line back')
      ok(col(HAUL, 'source') === 'paste' && col(VINYL, 'price_book_item_id') === VINYL_BOOK, '…each with its source and its link to the Price book')
      /* not every item ticked: Delete */
      await page.waitForTimeout(800)
      await row(HACK).locator('label').first().click(); await page.waitForTimeout(250)
      ok(await page.getByRole('button', { name: /^Delete$/ }).count() === 1 && await page.getByRole('button', { name: 'Remove all' }).count() === 0, 'one item ticked: Delete, as before')
      const r = await call(ITEMS, 'deleteQuoteItems', `/quotes/${OM4}`, [sql(`select id from quote_items where quote_id = '${OM4}' and parent_id is null`).split('\n')])
      ok(r.result?.error === SIGNED_RULE && Number(one(`select count(*) from quote_items where quote_id = '${OM4}'`)) > 0, 'a signed quote’s Remove all, sent by hand, is refused with the rule', JSON.stringify(r.result))
    })

    await step('F · a phone at 390 and tablets at 768 / 1024 (touch)', async () => {
      restoreItems(OM1)
      sql(`update quote_items set cost_minor = 0, markup_minor = 0 where id = '${HAUL}'`)
      const tab = await b.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const t = await tab.newPage(); t.setDefaultTimeout(12000)
      t.on('pageerror', (e) => errors.push(`768: ${e.message}`))
      await t.goto(`${BASE}/quotes/${OM1}?edit=items`, { waitUntil: 'networkidle' }); await settle(t, 1000)
      await t.getByTestId('items-more').tap(); await t.waitForTimeout(500)
      const rows = await t.locator('[data-om-menu]').last().getByRole('menuitem').allInnerTexts()
      const texts = rows.map((x) => x.split('\n').pop().trim())   // a row's glyph is a ligature before its words
      ok(texts.includes('Next without a price (1)'), '768: the Items ⋮ — “Next without a price (1)”', texts.join(' | '))
      ok(texts[texts.length - 1] === 'Remove all items', '…and its last row, after a rule: Remove all items', texts[texts.length - 1])
      await shot(t, '13-tablet-items-menu')
      await t.getByTestId('items-next-no-price').tap(); await t.waitForTimeout(900)
      const card = t.locator(`[data-testid="item-card"][data-item-id="${HAUL}"]`)
      const cb = await card.boundingBox()
      ok(cb && cb.y >= 0 && cb.y + cb.height <= 1024, '…a press brings the line into view')
      ok((await words(card.getByTestId('card-add-price'))) === 'Add a price', 'the card says “Add a price”')
      await t.getByTestId('items-more').tap(); await t.waitForTimeout(400)
      await t.getByTestId('items-remove-all').tap(); await t.waitForTimeout(400)
      ok(await t.getByRole('dialog', { name: 'Remove all items?' }).count() === 1, '…Remove all items asks first')
      await shot(t, '14-tablet-remove-all')
      await t.getByRole('dialog', { name: 'Remove all items?' }).getByRole('button', { name: 'Cancel' }).tap(); await t.waitForTimeout(300)
      ok(Number(one(`select count(*) from quote_items where quote_id = '${OM1}'`)) > 0, '…Cancel keeps every line')
      await t.goto(`${BASE}/quotes/${OM4}?edit=items`, { waitUntil: 'networkidle' }); await settle(t, 1000)
      await t.getByTestId('items-more').tap(); await t.waitForTimeout(400)
      ok(await t.getByTestId('items-remove-all').count() === 0, 'a signed quote’s Items ⋮ offers no Remove all items')
      await tab.close()
      /* the phone: the card's word with the Source column on, Add a price, the sheet's head */
      sql(`update quotes set items_columns = json_set(coalesce(items_columns, '{"details":{"description":true,"images":true,"autonumber":true},"columns":[]}'), '$.columns', json('[{"key":"qty","on":true},{"key":"unit","on":true},{"key":"cost","on":true},{"key":"markup","on":true},{"key":"unitPrice","on":true},{"key":"source","on":true}]')) where id = '${OM1}'`)
      const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const p = await phone.newPage(); p.setDefaultTimeout(12000)
      p.on('pageerror', (e) => errors.push(`390: ${e.message}`))
      await p.goto(`${BASE}/quotes/${OM1}?edit=items`, { waitUntil: 'networkidle' }); await settle(p, 1000)
      const pc = p.locator(`[data-testid="item-card"][data-item-id="${PAINT}"]`)
      await pc.scrollIntoViewIfNeeded()
      ok(/· Price book$/.test(await words(pc.locator('[class*="sub"]').first())), 'the card’s figures line ends in its source while the column is on', await words(pc.locator('[class*="sub"]').first()))
      const hc = p.locator(`[data-testid="item-card"][data-item-id="${HAUL}"]`)
      await hc.scrollIntoViewIfNeeded()
      ok((await words(hc.getByTestId('card-add-price'))) === 'Add a price', 'a S$0 line’s card: “Add a price”')
      await shot(p, '15-phone-cards')
      await pc.getByRole('button', { name: /^More options for/ }).tap(); await p.waitForTimeout(500)
      ok((await words(p.getByTestId('line-source'))) === 'From the Price book · Painting, whole unit', 'the sheet carries the same head')
      await shot(p, '16-phone-sheet-head')
      ok(!(await sideways(p)), 'nothing sideways at 390')
      await phone.close()
      /* a tablet held sideways (the touch grid): its drawer takes the Price book block */
      restoreItems(OM1)
      const side = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
      const s = await side.newPage(); s.setDefaultTimeout(12000)
      s.on('pageerror', (e) => errors.push(`1024: ${e.message}`))
      await s.goto(`${BASE}/quotes/${OM1}?edit=items`, { waitUntil: 'networkidle' }); await settle(s, 1000)
      const tot = s.locator(`[role="row"][data-item-id="${VINYL}"]`).getByTestId('total-open')
      await tot.scrollIntoViewIfNeeded(); await tot.tap(); await s.waitForTimeout(700)
      ok((await words(s.getByTestId('line-book-from'))) === 'From the Price book · Vinyl flooring, supply and install', '1024 sideways: the drawer a Total opens carries the Price book block')
      await shot(s, '17-tablet-sideways-drawer')
      await side.close()
    })
  } finally {
    putBack()
    unseedDraft(OM1, 'rbi2')
    sql(`drop table if exists rbi2_bak_items; drop table if exists rbi2_bak_quotes; drop table if exists rbi2_bak_book`)
    await b.close()
  }
  const real = errors.filter((e) => !/ResizeObserver|hydrat/i.test(e))
  ok(real.length === 0, 'no page errors', real.slice(0, 3).join(' | '))
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
