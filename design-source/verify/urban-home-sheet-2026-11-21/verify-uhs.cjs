// Urban Home's sheet (2026-11-21) — Vicky: "go with your recommendations and build them and make sure nothing breaks" on the report's tab
// "8 · Urban Home's sheet" (record design-source/context/feedback/07-urban-home-sheet-2026-11-21/). Four fixes, generic for every studio; one
// block per rule, each asserting the rule it builds:
//  A · UHD-135  the Items block's "Let a line's words run across its empty price cells": unset / off prints exactly as before (the page's HTML
//               the same with it off as unset, every line row as many cells as the heading); on, a line whose price cells right after Item
//               print nothing (a header-less Optional column it has no figure for; with the zero rule, its money) gives the Item cell their
//               width — the run stops at a cell that prints something or isn't a price; a description running on across pages runs across
//               the same cells; on the template editor's canvas, Preview, the client's /confirm and the print
//  B · UHD-154  a top section's one picture from its ⋮ (Add a picture… → the line photo's picker → the lead's file; Change picture… · Remove
//               picture, each with Undo; the snackbar says where it prints); the template's "Section pictures: Beside the lines · Off" and its
//               width; the print: beside the section's lines in a column of their own, only that section's rows, the price columns where the
//               heading says, the next row below the picture; Off = the page as with no picture and the client's page never gets it; /confirm
//               at a desk (a press opens it larger) and on a phone (the card's head, a tap opens it larger); the editor's phone card at its head
//  C · UHD-060  the phone's log sheet: a log that moves the lead (New → Contacted · Contacted → Met) offers the Move stage window's own
//               Suggested to-dos step — Save adds the ticked one with the move, "Move without to-dos" moves without it, ✕ goes back to the log
//               with nothing saved; a log that doesn't move the lead saves as before
//  D · schedule templates say "n days", never weeks (the card, the table's "Works start to handover", the editor's laid-out line)
// The follow-ups the same day (Vicky: "go with your recommendations" on the lane's questions 5 · 6 · 8):
//  E · the desk's Move stage window offers the same Suggested to-dos step after a Met (visit) log — ✕ back to the window, Save with the ticked one
//  F · a project's Schedule speaks in days: the Start sheet's "Handover around …, n days after works start."; a milestone's push buttons
//      "+1 day · +3 days · +7 days" (no weeks)
//  G · the studio's Quote screen (≤1024: a phone, a tablet upright): a section's picture at its section's head, a press opens it larger
// 1440 with a mouse and 390 under a finger. Run against `next start` on a scratch copy of the demo DB — never local.db. Everything it writes is
// put back. Usage: NODE_PATH=<repo>/node_modules node verify-uhs.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-uhs.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const sqlJson = (q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const near = (a, b, tol = 2) => Math.abs(a - b) <= tol
const mmPx = (mm) => mm * 96 / 25.4
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'uhs-'))
const writeJson = (name, v) => { const f = path.join(TMP, name); fs.writeFileSync(f, JSON.stringify(v)); return f }

/* the demo's records (fixed ids) */
const Q = '39e4c832-bf4a-409e-bf41-bfc8d19b4340'          // OM-10001, Draft — Bathrooms · Bedrooms and loose lines (Olivia Martinez's lead)
const Q_SENT = 'f529ab6d-5c59-4cb9-abf3-4e79385d20fb'     // OM-10007, Sent to Client — its confirmation link
const LEAD_Q = '2bc08444-0409-47c3-9675-0750977c5838'
const BATH = 'd4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9', BED = 'dfbc7290-d9f5-494c-a91c-fac411c3d9ee', KITCHEN = '4463d803-fd72-402a-a509-651902e92c94'
const TILES = 'e4b890c5-b34c-4757-ad4d-8f5f1d5d9110', VANITY = 'f7e9ff9d-f715-4dfb-af6a-87da60c2ecf1', WARDROBE = '434b5f15-2d22-48c3-ac7e-dc19903f7cac'
const HACKING = '0cb8c19f-8a0b-40db-a41c-d54786d8a4ef'   // a line in no section
const BATH_LINES = [TILES, '718f08ab-5f51-43bb-a34e-1fb5db244dd4', '5d64a95b-c698-4631-a75c-e090d1bb5694', VANITY]
const TPL = 'probe-uhs-template'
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
seedDraft(Q, 'uhs')
const PICTURE = '/uat-files/kitchen-moodboard.jpg'

/* every row this probe touches, whole — put back column by column (S44T's pattern) */
const BK = []
const backup = (table, where, key = 'id') => { const t = `uhs_bk_${BK.length}`; sql(`drop table if exists ${t}; create table ${t} as select * from ${table} where ${where}`); BK.push({ t, table, where, key }) }
const restoreAll = () => {
  for (const { t, table, where, key } of BK.slice().reverse()) {
    const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('${table}')`)
    sql(`delete from ${table} where (${where}) and ${key} not in (select ${key} from ${t})`)
    sql(`update ${table} set (${cols}) = (select ${cols} from ${t} where ${t}.${key} = ${table}.${key}) where ${key} in (select ${key} from ${t}); insert or ignore into ${table} select * from ${t}; drop table ${t}`)
  }
}

/* The probe's own template: a header, the Items table (the quote's own sections, a header-less Optional column right after Item), the Totals —
   every option of this round unset (a template saved before it). */
const col = (key, label, on, width, align, extra = {}) => ({ key, label, on, width, align, ...extra })
const COLS = () => [col('no', '#', true, 10, 'center'), col('item', 'Item', true, 0, 'left'), col('optional', '', true, 24, 'right'), col('qty', 'Qty', true, 14, 'right'), col('unit', 'Unit', true, 16, 'left'), col('qtyUnit', 'Qty · Unit', false, 20, 'right'), col('unitPrice', 'Rate', true, 22, 'right'), col('discount', 'Disc.', false, 14, 'right'), col('total', 'Amount', true, 26, 'right')]
const baseDesign = () => ({
  page: { paper: 'A4', margins: { top: 18, right: 18, bottom: 18, left: 18 }, watermark: '', dateFormat: 'short' },
  brand: {},
  blocks: [
    { id: 'hd', kind: 'header', height: 12, repeat: 'every', elements: [{ id: 'ht', kind: 'text', x: 0, y: 0, w: 120, text: '{studio_name}', style: { role: 'small' } }] },
    { id: 'it', kind: 'items', groupBy: 'none', subGroupBy: 'none', sectionLabel: 'letters', numbering: 'group', bandStyle: 'grey', groupNotes: false, groupNoteStyle: { role: 'small', italic: true, color: 'grey' }, areaStyle: { role: 'table', weight: 700, underline: true },
      columns: COLS(), headerRow: 'ruled', headerStyle: { role: 'small', weight: 700, color: 'grey' }, descriptions: 'full', descriptionStyle: { role: 'small', color: 'grey' }, photos: false,
      subtotals: true, subtotalLabel: 'Sub-total for {section}', lumpSum: false, zeroAmount: 'FOC', currency: 'none', grid: false, fillPage: false, ruled: true, zebra: false, density: 'normal', pageTotals: false, pageTotalLabel: 'Total for page {n}',
      keepGroups: false, groupNewPage: false, hiddenItems: 'omit', optionalSection: true, optionalTitle: 'Optional works', style: { role: 'table' } },
    { id: 'tt', kind: 'totals', layout: 'right', width: 76, rules: 'top', style: { role: 'body' }, totalStyle: { role: 'body', weight: 700 }, lines: [{ key: 'subtotal', label: 'Subtotal', on: true }, { key: 'gst', label: 'GST {gst_rate}', on: true }, { key: 'total', label: 'Grand total', on: true }] },
  ],
})
let design = baseDesign()
const items = () => design.blocks.find((x) => x.id === 'it')
const putDesign = () => { const f = writeJson('design.json', design); sql(`update quote_templates set design_json = cast(readfile('${f}') as text), draft_json = null, updated_at = strftime('%s','now') where id = '${TPL}'; update quote_template_versions set design_json = cast(readfile('${f}') as text) where template_id = '${TPL}'`) }
const thumbOf = (id) => sql(`select ifnull(thumb, '') from quote_items where id = '${id}'`)
const words = async (l) => ((await l.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim()
const rect = (l) => l.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height } })

;(async () => {
  const b = await chromium.launch()
  const errors = []
  backup('quotes', `id in ('${Q}', '${Q_SENT}')`)
  backup('quote_items', `quote_id in ('${Q}', '${Q_SENT}')`)
  backup('quote_templates', `id = '${TPL}'`)
  backup('quote_template_versions', `template_id = '${TPL}'`)
  /* the log sheet's moves write across the lead's tables — each kept whole and put back whole */
  const WHOLE = ['leads', 'lead_tasks', 'task_assignees', 'stage_logs', 'lead_assignees', 'lead_notes', 'lead_events', 'meetings', 'notifications', 'notification_outbox', 'project_milestones']
  for (const t of WHOLE) sql(`drop table if exists uhs_whole_${t}; create table uhs_whole_${t} as select * from ${t}`)
  const restoreWhole = () => { for (const t of WHOLE) sql(`delete from ${t}; insert into ${t} select * from uhs_whole_${t}; drop table uhs_whole_${t}`) }
  /* (the studio knobs 2026-11-27, a deliberate change) call 16: UHD-060's Suggested to-dos step after every log that moves a lead is the studio's knob now
     (`leads.suggest_todos_after_log` = every_move — Urban Home's; unset, OpenMaison's standard, the log saves and moves at once: verify-kn-kc.cjs).
     Steps C and E assert the step, so the probe sets the knob for its run and puts the `knobs` row back as found. */
  const KNOBS0 = sql(`select value from settings where key = 'knobs'`)
  const putKnobs = (v) => (v ? sql(`insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`) : sql(`delete from settings where key = 'knobs'`))
  putKnobs(JSON.stringify({ ...(KNOBS0 ? JSON.parse(KNOBS0) : {}), 'leads.suggest_todos_after_log': 'every_move' }))
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 900) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, ms) }
  const shot = (p, n, full = false) => p.screenshot({ path: path.join(dir, `${n}.png`), fullPage: full }).catch(() => {})
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  const preview = async (p, id = Q) => { await go(p, `/quotes/${id}/preview`); await p.waitForSelector('[data-page]', { timeout: 30000 }); await settle(p, 1500) }
  const pagesHtml = (p) => p.locator('[data-page]').evaluateAll((ps) => ps.map((x) => x.outerHTML).join('\n'))
  const snackText = async (p) => (await p.locator('[data-om-snackbar] > *').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ')
  const waitSnack = async (p, re, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await snackText(p))) return true; await settle(p, 200) } return false }
  const waitFor = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 250)) } return false }
  const lineRow = (p, id) => p.locator(`tr[data-line-id="${id}"]`).first()
  const headRow = (p) => p.locator('tr[data-head]').first()
  const tdCount = (loc) => loc.locator(':scope > td').count()

  try {
    /* the probe's template, published v1, and the two quotes printing through it */
    sql(`insert or replace into quote_templates (id, name, kind, is_default, created_at, status, version, paper, design_json, defaults_json, updated_at, updated_by, published_at) select '${TPL}', 'Probe Urban Home sheet', kind, 0, created_at, 'published', 1, 'A4', design_json, defaults_json, strftime('%s','now'), 'dane', strftime('%s','now') from quote_templates where is_default = 1 and deleted_at is null limit 1`)
    sql(`insert or replace into quote_template_versions (id, template_id, version, design_json, defaults_json, note, published_at, published_by) values ('probe-uhs-v1', '${TPL}', 1, '{}', '{}', 'probe', strftime('%s','now'), 'dane')`)
    sql(`update quotes set template_id = '${TPL}', template_version = 1, client_view_json = null where id in ('${Q}', '${Q_SENT}')`)
    /* one Bathrooms line holds an Optional figure; the others have none — so their Optional cell prints nothing */
    sql(`update quote_items set optional_minor = 45000 where id = '${VANITY}'; update quote_items set thumb = null where quote_id in ('${Q}', '${Q_SENT}')`)
    putDesign()
    const D = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const d = await page(D, 'desk')

    // ── A · UHD-135 — words across empty price cells ──────────────────────────────────────────────────────────────────────────────
    let unsetHtml = ''
    await step('A · UHD-135 — unset and off print exactly as before', async () => {
      await preview(d)
      unsetHtml = await pagesHtml(d)
      const head = await tdCount(headRow(d))
      const rows = await d.locator('tr[data-line]').evaluateAll((rs) => rs.map((r) => r.querySelectorAll(':scope > td').length))
      ok(rows.length > 5 && rows.every((n) => n === head), `unset: every line row has the heading's ${head} cells (${rows.length} lines)`)
      ok(await d.locator('[data-across]').count() === 0 && await d.locator('[data-section-picture]').count() === 0 && await d.locator('[data-picture-gap]').count() === 0, 'unset: no cell runs across, no section picture, no picture gap')
      items().wordsAcross = false; items().sectionPictures = 'off'; putDesign(); await preview(d)
      ok((await pagesHtml(d)) === unsetHtml, 'the options set Off print the very page they print unset (the HTML is the same)')
      delete items().wordsAcross; delete items().sectionPictures; putDesign()
      await shot(d, 'a1-unset-1440')
    })
    await step('A · UHD-135 — on, a line runs its words across its empty Optional cell', async () => {
      items().wordsAcross = true; putDesign(); await preview(d)
      const tiles = lineRow(d, TILES), vanity = lineRow(d, VANITY), head = headRow(d)
      const headN = await tdCount(head)
      const across = await tiles.locator('td[data-across]').getAttribute('data-across').catch(() => null)
      ok(across === '1' && (await tdCount(tiles)) === headN - 1 && (await tiles.locator('td[data-across]').getAttribute('colspan')) === '2', `a line with no Optional figure: its Item cell spans the Optional cell (data-across ${across}, colspan 2, one cell fewer)`)
      ok(await vanity.locator('td[data-across]').count() === 0 && (await tdCount(vanity)) === headN && /450\.00/.test(await words(vanity.locator('td').nth(2))), 'the line with a figure keeps its Optional cell, the figure in it (450.00)')
      const [hItem, hOpt, tItem] = [await rect(head.locator('td').nth(1)), await rect(head.locator('td').nth(2)), await rect(tiles.locator('td').nth(1))]
      ok(near(tItem.left, hItem.left) && near(tItem.right, hOpt.right), 'the Item cell now reaches the Optional column’s right edge', { tItem, hItem, hOpt })
      const [hQty, tQty] = [await rect(head.locator('td').nth(3)), await rect(tiles.locator('td').nth(2))]
      ok(near(hQty.left, tQty.left) && near(hQty.right, tQty.right), 'the run stops at Qty — the next cells stand under their headings')
      await shot(d, 'a2-on-1440')
      /* the zero rule: Optional · Rate · Amount after Item, Qty after them — a line with no quantity prints no money, so its words run across all three */
      Object.assign(items(), { zeroQtyNoPrice: true, columns: [col('no', '#', true, 10, 'center'), col('item', 'Item', true, 0, 'left'), col('optional', '', true, 24, 'right'), col('unitPrice', 'Rate', true, 22, 'right'), col('total', 'Amount', true, 26, 'right'), col('qty', 'Qty', true, 14, 'right'), col('unit', 'Unit', true, 16, 'left')] })
      sql(`update quote_items set qty = 0 where id = '${WARDROBE}'`)
      putDesign(); await preview(d)
      ok((await lineRow(d, WARDROBE).locator('td[data-across]').getAttribute('data-across').catch(() => null)) === '3', 'a line with no quantity (A line with no quantity prints no price): its words run across Optional · Rate · Amount — the run stops at Qty')
      ok((await lineRow(d, TILES).locator('td[data-across]').getAttribute('data-across').catch(() => null)) === '1', 'a priced line: only its empty Optional cell — the run stops at its Rate')
      await shot(d, 'a3-zero-rule-1440')
      sql(`update quote_items set qty = (select qty from uhs_bk_1 where id = '${WARDROBE}') where id = '${WARDROBE}'`)
      Object.assign(items(), { zeroQtyNoPrice: undefined, columns: COLS() }); delete items().zeroQtyNoPrice; putDesign()
    })
    await step('A · UHD-135 — the print, the client’s /confirm and the template editor’s canvas', async () => {
      await preview(d)
      await d.emulateMedia({ media: 'print' }); await settle(d, 600)
      ok(await lineRow(d, TILES).locator('td[data-across]').count() === 1, 'the print (media print): the words still run across')
      await d.emulateMedia({ media: 'screen' })
      const c = await page(D, 'confirm')
      await go(c, `/confirm/${Q_SENT}`, 1800)
      ok(await c.locator('[data-page] td[data-across]').count() > 0, 'the client’s /confirm prints the words across too')
      await shot(c, 'a4-confirm-1440'); await c.close()
      await go(d, `/templates/${TPL}`, 1800)
      ok(await d.locator('[data-page] td[data-across]').count() > 0, 'the template editor’s canvas draws it (the sample lines have no Optional figure)')
      await d.getByRole('button', { name: /Items table/ }).first().click(); await settle(d, 400)
      const pane = d.locator('[data-testid="inspector"]')
      await pane.getByRole('button', { name: 'More options' }).first().click(); await settle(d, 400)
      const sw = pane.locator('label').filter({ hasText: 'Let a line’s words run across its empty price cells' }).first()
      ok(await sw.count() === 1 && await sw.locator('input').isChecked(), 'the inspector: "Let a line’s words run across its empty price cells", on')
      ok(/Section pictures/.test(await words(pane)) && /Beside the lines/.test(await words(pane)) && /Section picture width \(mm\)/.test(await words(pane)), 'the inspector: "Section pictures: Beside the lines" and its width in mm')
      await sw.scrollIntoViewIfNeeded(); await pane.screenshot({ path: path.join(dir, 'a5-inspector-1440.png') }).catch(() => {})
      await sw.click(); await settle(d, 900)
      ok(await d.locator('[data-page] td[data-across]').count() === 0, 'switched off in the inspector: the canvas puts every cell back')
      sql(`update quote_templates set draft_json = null where id = '${TPL}'`)
      delete items().wordsAcross; putDesign()
    })

    // ── B · UHD-154 — a section's picture beside its lines ────────────────────────────────────────────────────────────────────────
    await step('B · UHD-154 — the editor: Add a picture… from the section’s ⋮, Undo, Change · Remove', async () => {
      const row = (id) => d.locator(`#section-items [role="row"][data-item-id="${id}"]`).first()
      const kebab = async (id) => { await row(id).hover(); await row(id).getByRole('button', { name: /^More options for/ }).click(); await settle(d, 400) }
      await go(d, `/quotes/${Q}`, 1500)
      await d.evaluate(() => { const el = document.querySelector('#section-items'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130) }); await settle(d, 300)
      ok(await row(BATH).getByTestId('section-picture-mark').count() === 0, 'a section without a picture keeps its name’s room — no mark')
      await kebab(BATH)
      const add = d.getByTestId('row-section-picture')
      ok((await words(add)) === 'Add a picture…' && await d.getByTestId('row-section-picture-remove').count() === 0, 'the section’s ⋮: "Add a picture…" (no Remove while it has none)')
      await shot(d, 'b1-section-menu-1440')
      await add.click(); await settle(d, 700)
      const modal = d.getByRole('dialog', { name: 'Add image' }) /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      ok(await modal.isVisible(), 'it opens the line photo’s own picker (Add Image)')
      const file = sqlJson(`select id, name, thumb from lead_files where lead_id = '${LEAD_Q}' and deleted_at is null and kind = 'image' and thumb is not null order by created_at desc limit 1`)[0]
      await modal.getByRole('button', { name: `Select ${file.name}` }).first().click(); await settle(d, 200)
      await modal.getByRole('button', { name: 'Add', exact: true }).click(); await settle(d, 600)
      ok(await waitSnack(d, /Picture added to “Bathrooms” — it prints beside its lines/), `the snackbar says where it prints: "${await snackText(d)}"`)
      ok(await waitFor(() => thumbOf(BATH) !== ''), 'the section keeps the picture (its row’s photo field — no new column)')
      ok(await row(BATH).getByTestId('section-picture-mark').count() === 1 && await row(BED).getByTestId('section-picture-mark').count() === 0, 'its mark beside its name — only Bathrooms')
      await row(BATH).getByTestId('section-picture-mark').hover(); await settle(d, 500)
      ok((await words(d.locator('[role="tooltip"]').last())) === 'Prints its picture beside its lines', 'the mark’s tooltip: "Prints its picture beside its lines"')
      await d.mouse.move(5, 5); await shot(d, 'b2-section-mark-1440')
      await d.locator('[data-om-snackbar]').getByRole('button', { name: 'Undo' }).last().click(); await settle(d, 400)
      ok(await waitFor(() => thumbOf(BATH) === ''), 'Undo takes the picture off again')
      ok(await row(BATH).getByTestId('section-picture-mark').count() === 0, '…and its mark')
      /* with a picture: Change picture… and Remove picture, Remove with Undo */
      sql(`update quote_items set thumb = '${PICTURE}', thumb_count = 1 where id = '${BATH}'`)
      await go(d, `/quotes/${Q}`, 1500)
      await d.evaluate(() => { const el = document.querySelector('#section-items'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130) }); await settle(d, 300)
      await kebab(BATH)
      ok((await words(d.getByTestId('row-section-picture'))) === 'Change picture…' && (await words(d.getByTestId('row-section-picture-remove'))) === 'Remove picture', 'with a picture: "Change picture…" · "Remove picture"')
      await d.getByTestId('row-section-picture-remove').click(); await settle(d, 400)
      ok(await waitSnack(d, /Picture removed from “Bathrooms”/) && await waitFor(() => thumbOf(BATH) === ''), 'Remove picture: "Picture removed from “Bathrooms”" — gone')
      await d.locator('[data-om-snackbar]').getByRole('button', { name: 'Undo' }).last().click(); await settle(d, 400)
      ok(await waitFor(() => thumbOf(BATH) === PICTURE), 'Undo puts the picture back')
      /* a line's ⋮ has none of these rows */
      await d.keyboard.press('Escape'); await settle(d, 300)
      await kebab(HACKING)
      ok(await d.getByTestId('row-section-picture').count() === 0, 'a line’s ⋮ has no section picture rows')
      await d.keyboard.press('Escape'); await settle(d, 300)
    })
    await step('B · UHD-154 — the print: beside the section’s lines, only that section’s rows, the next row below it', async () => {
      sql(`update quote_items set thumb = '${PICTURE}', thumb_count = 1 where id = '${BATH}'`)
      const scaleOf = () => d.locator('[data-page]').first().evaluate((el) => el.getBoundingClientRect().width / el.offsetWidth)
      /* a table of many columns: a 50 mm picture gives way so the words keep half their room (62 mm of Item here → 28 mm) */
      items().sectionPictureSize = 50; putDesign(); await preview(d)
      let s = await scaleOf()
      let pic = d.locator(`[data-section-picture="${BATH}"]`)
      ok(await pic.count() === 1 && await lineRow(d, TILES).locator(`[data-section-picture="${BATH}"]`).count() === 1, 'the picture sits in the section’s first line')
      ok(near((await rect(pic)).width, mmPx(28) * s, 2), `a 50 mm picture on a table of many columns gives way to 28 mm — the words keep half their room (${Math.round((await rect(pic)).width)} px)`)
      /* a shorter table, no descriptions: a 40 mm picture fits whole — on Bedrooms, whose three lines end before it does */
      sql(`update quote_items set thumb = null, thumb_count = 0 where id = '${BATH}'; update quote_items set thumb = '${PICTURE}', thumb_count = 1 where id = '${BED}'`)
      Object.assign(items(), { sectionPictureSize: 40, descriptions: 'none', density: 'compact', columns: COLS().map((c) => (c.key === 'optional' || c.key === 'unit' ? { ...c, on: false } : c)) }); putDesign(); await preview(d)
      s = await scaleOf(); pic = d.locator(`[data-section-picture="${BED}"]`)
      const pr = await rect(pic)
      ok(await lineRow(d, WARDROBE).locator(`[data-section-picture="${BED}"]`).count() === 1 && near(pr.width, mmPx(40) * s, 2) && near(pr.height, mmPx(30) * s, 2), `in Bedrooms’ first line, at its width (40 mm) and three quarters of it tall (${Math.round(pr.width)}×${Math.round(pr.height)})`)
      const headN = await tdCount(headRow(d))
      const BED_LINES = [WARDROBE, 'a235e9c0-b451-4682-a69f-5940a31cd5e9', '2ebb2cd1-7780-4a4b-a00a-ff2ef477fdb8']
      const bedCells = await Promise.all(BED_LINES.map((id) => tdCount(lineRow(d, id))))
      ok(bedCells.every((n) => n === headN + 1) && (await tdCount(lineRow(d, TILES))) === headN, `Bedrooms’ rows carry the picture’s column (${bedCells.join(' · ')} cells); Bathrooms’ keep the heading’s ${headN}`)
      const [hLast, tLast, wLast] = [await rect(headRow(d).locator('td').last()), await rect(lineRow(d, TILES).locator('td').last()), await rect(lineRow(d, WARDROBE).locator('td').last())]
      ok(near(hLast.left, wLast.left) && near(hLast.right, wLast.right) && near(tLast.left, hLast.left), 'the Amount column stands under its heading in both sections')
      const tItem = await rect(lineRow(d, TILES).locator('td').nth(1)), wItem = await rect(lineRow(d, WARDROBE).locator('td').nth(1))
      ok(near(tItem.width - wItem.width, mmPx(43) * s, 3) && pr.left >= wItem.right - 1, 'Bedrooms’ Item column gives the picture’s column its room — right after the words')
      const lastLine = await rect(lineRow(d, BED_LINES[2]))
      const sum = d.locator('tr[data-sum]').filter({ hasText: 'Sub-total for Bedrooms' }).first()
      const sr = await rect(sum)
      ok(lastLine.bottom < pr.bottom && sr.top >= pr.bottom - 1, `the section’s lines end before the picture does — its sub-total starts below it (${Math.round(lastLine.bottom)} < ${Math.round(pr.bottom)} ≤ ${Math.round(sr.top)})`)
      ok(await d.locator('[data-picture-gap]').count() === 1, '…the page left the picture its room after the section’s last line')
      ok(await d.locator('button[data-section-picture]').count() === 0, 'the studio’s Preview keeps it a picture (no press)')
      await shot(d, 'b3-print-picture-1440')
      await d.emulateMedia({ media: 'print' }); await settle(d, 500)
      ok(await pic.count() === 1, 'the print (media print) prints it'); await d.emulateMedia({ media: 'screen' })
      /* Off: the page as with no picture */
      design = baseDesign(); putDesign()
      sql(`update quote_items set thumb = null, thumb_count = 0 where id in ('${BATH}', '${BED}')`)
      await preview(d)
      const noPicture = await pagesHtml(d)
      ok(noPicture === unsetHtml, 'no section holds a picture: the very page as before this round')
      sql(`update quote_items set thumb = '${PICTURE}', thumb_count = 1 where id = '${BATH}'`)
      items().sectionPictures = 'off'; putDesign(); await preview(d)
      ok((await pagesHtml(d)) === noPicture, 'Section pictures: Off — the page exactly as with no picture')
      delete items().sectionPictures; putDesign()
    })
    await step('B · UHD-154 — the client’s /confirm: a press opens it larger; Off never sends it', async () => {
      sql(`update quote_items set thumb = '${PICTURE}', thumb_count = 1 where id = '${KITCHEN}'`)
      const c = await page(D, 'confirm-desk')
      await go(c, `/confirm/${Q_SENT}`, 1800)
      const tap = c.locator(`button[data-section-picture="${KITCHEN}"]`)
      ok(await tap.count() === 1, 'on the client’s link the section picture is a press')
      await tap.click(); await settle(c, 700)
      ok(await c.locator('[data-testid="photo-viewer"]').isVisible() && await c.locator('[role="dialog"]').filter({ hasText: 'Kitchen' }).count() > 0, 'a press opens it larger in the house viewer, named by its section')
      await shot(c, 'b4-confirm-viewer-1440')
      await c.keyboard.press('Escape'); await settle(c, 400)
      ok(!(await c.locator('[data-testid="photo-viewer"]').isVisible().catch(() => false)), 'Esc closes it')
      items().sectionPictures = 'off'; putDesign()
      const html = await (await fetch(`${BASE}/confirm/${Q_SENT}`)).text()
      ok(!html.includes(PICTURE), 'Section pictures: Off — the client’s page never receives the picture')
      delete items().sectionPictures; putDesign()
      await c.close()
      /* a phone: the picture at the section card's head; a tap opens it larger */
      const P = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const ph = await page(P, 'confirm-390')
      await go(ph, `/confirm/${Q_SENT}`, 1800)
      const head = ph.locator('[data-testid="reading-section-picture"]')
      ok(await head.count() === 1, 'the phone’s cards: the picture at the Kitchen card’s head')
      const hb = await rect(head.first())
      ok(hb.width >= 44 && hb.height >= 44, 'a 44 tap target')
      await head.first().scrollIntoViewIfNeeded(); await shot(ph, 'b5-confirm-cards-390')
      await head.first().tap(); await settle(ph, 700)
      ok(await ph.locator('[data-testid="photo-viewer"]').isVisible(), 'a tap opens it larger')
      await P.close()
    })
    await step('B · UHD-154 — the editor’s phone cards: the picture at the section card’s head', async () => {
      const P = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const ph = await page(P, 'editor-390')
      await go(ph, `/quotes/${Q}?edit=items`, 1600)
      const card = (id) => ph.locator(`[data-testid="item-card"][data-item-id="${id}"]`).first()
      ok(await card(BATH).getByTestId('card-section-picture').count() === 1 && await card(BED).getByTestId('card-section-picture').count() === 0, 'Bathrooms’ card shows its picture at its head; Bedrooms’ none')
      await card(BATH).scrollIntoViewIfNeeded(); await shot(ph, 'b6-editor-cards-390')
      ok(await ph.evaluate(() => document.documentElement.scrollWidth <= 390), 'no sideways scroll at 390')
      await P.close()
    })
    await step('G · UHD-154 — the studio’s Quote screen: the picture at its section’s head, a press opens it larger (390 · 768 touch)', async () => {
      sql(`update quote_items set thumb = '${PICTURE}', thumb_count = 1 where id = '${BATH}'`)
      for (const [w, h] of [[390, 844], [768, 1024]]) {
        const T = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const t = await page(T, `screen-${w}`)
        await go(t, `/quotes/${Q}`, 1800)
        const doc = t.getByTestId('quote-document')
        ok(await doc.isVisible(), `${w}: the Quote screen reads the quote as a document`)
        const bath = doc.locator('section').filter({ has: t.getByTestId('document-section').filter({ hasText: 'Bathrooms' }) }).first()
        const pic = bath.getByTestId('document-section-picture')
        ok(await pic.count() === 1 && await doc.getByTestId('document-section-picture').count() === 1, `${w}: Bathrooms’ head shows its picture — the other sections none`)
        const pb = await rect(pic), hb = await rect(bath.getByTestId('document-section'))
        ok(pb.width >= 44 && pb.height >= 44 && pb.right <= hb.left + 2 && near(pb.top + pb.height / 2, hb.top + hb.height / 2, 4), `${w}: a 44 press before the fold’s head, on its line`)
        await pic.scrollIntoViewIfNeeded(); await shot(t, `g1-quote-screen-${w}`)
        const open0 = await bath.getAttribute('data-open')
        await pic.tap(); await settle(t, 700)
        ok(await t.locator('[data-testid="photo-viewer"]').isVisible() && (await bath.getAttribute('data-open')) === open0, `${w}: a tap opens it larger — the section doesn’t fold`)
        await t.keyboard.press('Escape'); await settle(t, 400)
        ok(!(await t.locator('[data-testid="photo-viewer"]').isVisible().catch(() => false)), `${w}: Esc closes it`)
        ok(await t.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${w}: no sideways scroll`)
        await T.close()
      }
    })

    // ── C · UHD-060 — the phone's log sheet offers the Suggested to-dos ───────────────────────────────────────────────────────────
    await step('C · UHD-060 — a log that moves the lead offers Suggested to-dos: Save adds the ticked one, ✕ goes back', async () => {
      const lead = sqlJson(`select l.id, l.name from leads l where l.stage = 'New' and l.deleted_at is null and exists (select 1 from lead_assignees a where a.lead_id = l.id) and not exists (select 1 from projects p where p.lead_id = l.id) order by l.created_at limit 1`)[0]
      const first = lead.name.trim().split(/\s+/)[0]
      const P = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const m = await page(P, 'log-390')
      const tap = async (loc) => { const l = loc.first(); await l.scrollIntoViewIfNeeded(); const r = await rect(l); await m.touchscreen.tap(r.left + r.width / 2, r.top + r.height / 2) }
      await go(m, `/leads/${lead.id}/notes`, 1500)
      await tap(m.getByRole('button', { name: /^New/ }).locator('visible=true')); await settle(m, 500)
      await tap(m.getByRole('menuitem', { name: /Contact Log/i })); await m.getByTestId('log-sheet').waitFor({ timeout: 10000 }); await settle(m, 800)
      await tap(m.getByTestId('log-outcome').getByRole('radio', { name: 'Callback requested', exact: true })); await settle(m, 400)
      await tap(m.getByTestId('log-next').getByRole('radio', { name: /^Tomorrow/ })); await settle(m, 400)
      const tasks0 = Number(sql(`select count(*) from lead_tasks where lead_id = '${lead.id}'`))
      await tap(m.getByTestId('log-save')); await settle(m, 700)
      const dlg = m.getByRole('dialog', { name: 'Suggested to-dos' })
      ok(await dlg.isVisible(), 'Save on a New lead first offers the Move stage window’s own step: "Suggested to-dos"')
      ok(sql(`select stage from leads where id = '${lead.id}'`) === 'New', '…nothing moved yet')
      const rows = await dlg.getByTestId('suggested-row').allInnerTexts()
      ok(rows.length === 2 && new RegExp(`^Call ${first} back`).test(rows[0].trim()) && /Auto added · Tomorrow · 10:00 AM/.test(rows[0].replace(/\s+/g, ' ')) && /Prepare sample designs and floor plan illustrations for the client/.test(rows[1]), `the call-back added for you ("Auto added · Tomorrow · 10:00 AM"), then the window's suggestion`, rows)
      const choice = dlg.getByTestId('suggested-row').nth(1).locator('input[type="checkbox"]')
      ok(!(await choice.isChecked()), 'the suggestion starts unticked (REG-553)')
      ok((await dlg.getByRole('button').allInnerTexts()).map((t) => t.trim()).filter(Boolean).join(' · ').includes('Move without to-dos · Save'), 'its foot: "Move without to-dos" · Save — the window’s words')
      await shot(m, 'c1-suggested-390')
      /* ✕ goes back to the log, nothing saved */
      await tap(dlg.getByRole('button', { name: 'Close' })); await settle(m, 500)
      ok(!(await dlg.isVisible().catch(() => false)) && await m.getByTestId('log-sheet').isVisible() && sql(`select stage from leads where id = '${lead.id}'`) === 'New', '✕ goes back to the log — the sheet as it was, nothing saved')
      /* Save with the suggestion ticked */
      await tap(m.getByTestId('log-save')); await settle(m, 700)
      await tap(dlg.getByTestId('suggested-row').nth(1).locator('label').first()); await settle(m, 200)
      ok(await dlg.getByTestId('suggested-row').nth(1).locator('input[type="checkbox"]').isChecked(), 'a tap ticks the suggestion')
      await tap(dlg.getByRole('button', { name: 'Save', exact: true }))
      ok(await waitSnack(m, new RegExp(`Call logged — ${first} is in Contacted`)), `Save moves the lead: "${await snackText(m)}"`)
      ok(sql(`select stage from leads where id = '${lead.id}'`) === 'Contacted', `${first} is in Contacted`)
      const made = sqlJson(`select title, kind from lead_tasks where lead_id = '${lead.id}' order by created_at desc limit 5`)
      ok(Number(sql(`select count(*) from lead_tasks where lead_id = '${lead.id}'`)) === tasks0 + 2 && made.some((t) => t.title === 'Prepare sample designs and floor plan illustrations for the client') && made.some((t) => t.kind === 'Follow-up' && new RegExp(`^Call ${first} back`).test(t.title)), 'the ticked suggestion and the call-back are its to-dos — two, as the window adds them', made)
      await shot(m, 'c2-saved-390')
      await P.close()
    })
    await step('C · UHD-060 — "Move without to-dos" moves without them; a visit to Met too; a log that doesn’t move saves as before', async () => {
      const leadsNew = sqlJson(`select l.id, l.name from leads l where l.stage = 'New' and l.deleted_at is null and exists (select 1 from lead_assignees a where a.lead_id = l.id) and not exists (select 1 from projects p where p.lead_id = l.id) order by l.created_at limit 1`)
      const contacted = sqlJson(`select l.id, l.name from leads l where l.stage = 'Contacted' and l.deleted_at is null and not exists (select 1 from projects p where p.lead_id = l.id) order by l.created_at limit 2`)
      const P = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const m = await page(P, 'log-390b')
      const tap = async (loc) => { const l = loc.first(); await l.scrollIntoViewIfNeeded(); const r = await rect(l); await m.touchscreen.tap(r.left + r.width / 2, r.top + r.height / 2) }
      const openLog = async (id, channel) => {
        await go(m, `/leads/${id}/notes`, 1500)
        await tap(m.getByRole('button', { name: /^New/ }).locator('visible=true')); await settle(m, 500)
        await tap(m.getByRole('menuitem', { name: /Contact Log/i })); await m.getByTestId('log-sheet').waitFor({ timeout: 10000 }); await settle(m, 800)
        if (channel) { await tap(m.getByTestId('log-channel').getByRole('radio', { name: channel, exact: true })); await settle(m, 500) }
      }
      const dlg = m.getByRole('dialog', { name: 'Suggested to-dos' })
      if (leadsNew[0]) {
        const l = leadsNew[0], first = l.name.trim().split(/\s+/)[0]
        const tasks0 = Number(sql(`select count(*) from lead_tasks where lead_id = '${l.id}'`))
        await openLog(l.id)
        await tap(m.getByTestId('log-outcome').getByRole('radio', { name: 'Connected', exact: true })); await settle(m, 300)
        await tap(m.getByTestId('log-save')); await settle(m, 700)
        ok(await dlg.isVisible() && (await dlg.getByTestId('suggested-row').count()) === 1, 'no call-back asked: the step lists the suggestion alone')
        await tap(dlg.getByRole('button', { name: 'Move without to-dos' }))
        ok(await waitSnack(m, new RegExp(`Call logged — ${first} is in Contacted`)) && sql(`select stage from leads where id = '${l.id}'`) === 'Contacted' && Number(sql(`select count(*) from lead_tasks where lead_id = '${l.id}'`)) === tasks0, '"Move without to-dos" moves the lead and adds no to-do')
      } else ok(false, 'a New lead with an owner to log')
      const v = contacted[0]
      if (v) {
        const first = v.name.trim().split(/\s+/)[0]
        await openLog(v.id, 'Visit')
        ok((await m.getByTestId('log-save').innerText()).trim() === 'Save & move to Met', 'a visit on a Contacted lead: "Save & move to Met"')
        await tap(m.getByTestId('log-save')); await settle(m, 700)
        ok(await dlg.isVisible() && (await dlg.getByTestId('suggested-row').count()) === 1, 'Save & move to Met offers the same step (the suggestion alone — a visit asks no call-back)')
        await shot(m, 'c3-visit-suggested-390')
        await tap(dlg.getByRole('button', { name: 'Save', exact: true }))
        ok(await waitSnack(m, new RegExp(`Visit logged — ${first} is in Met`)) && sql(`select stage from leads where id = '${v.id}'`) === 'Met', `Save moves ${first} to Met`)
      } else ok(false, 'a Contacted lead for a visit')
      const n = contacted[1]
      if (n) {
        const notes0 = Number(sql(`select count(*) from lead_notes where lead_id = '${n.id}'`))
        await openLog(n.id)
        await tap(m.getByTestId('log-outcome').getByRole('radio', { name: 'Connected', exact: true })); await settle(m, 300)
        await tap(m.getByTestId('log-save'))
        ok(await waitSnack(m, /Call logged/) && !(await dlg.isVisible().catch(() => false)) && sql(`select stage from leads where id = '${n.id}'`) === 'Contacted' && Number(sql(`select count(*) from lead_notes where lead_id = '${n.id}'`)) === notes0 + 1, 'a call on a Contacted lead doesn’t move it — saved at once, no step, as before')
      } else ok(false, 'a second Contacted lead')
      ok(await m.evaluate(() => document.documentElement.scrollWidth <= 390), 'no sideways scroll at 390')
      await P.close()
    })

    // ── E · the desk's Met step offers the same Suggested to-dos ─────────────────────────────────────────────────────────────────
    await step('E · UHD-060 at the desk — the Move stage window’s Met step offers Suggested to-dos; ✕ back, Save with the ticked one', async () => {
      const l = sqlJson(`select l.id, l.name from leads l where l.stage = 'Contacted' and l.deleted_at is null and exists (select 1 from lead_assignees a where a.lead_id = l.id) and not exists (select 1 from projects p where p.lead_id = l.id) and not exists (select 1 from meetings m where m.lead_id = l.id) order by l.created_at limit 1`)[0]
      if (!l) { ok(false, 'a Contacted lead for the Met step'); return }
      const tasks0 = Number(sql(`select count(*) from lead_tasks where lead_id = '${l.id}'`))
      await go(d, `/leads/${l.id}`, 1600)
      const primary = d.locator('[data-testid="header-primary"] button').first()
      ok((await primary.innerText()).trim() === 'Move to Met', `${l.name}: the header reads "Move to Met"`)
      await primary.click(); await settle(d, 900)
      const wiz = d.locator('[role="dialog"][aria-label="Move stage"]')
      /* (r19 2026-12-03, a deliberate change — REG-8137: one Met log at every width) Where is chips, When opens at now */
      await wiz.getByTestId('log-where').getByRole('radio', { name: 'In person', exact: true }).click(); await settle(d, 200)
      ok(/^Now · /.test((await wiz.getByTestId('log-when').locator('[class*="whenValue"]').innerText()).trim()), 'the Met log opens at now — no day to pick (r19 2026-12-03, a deliberate change)')
      await wiz.getByTestId('move-primary').click() /* (r19 2026-12-03, a deliberate change — REG-8137: "Save & move") */; await settle(d, 700)
      const dlg = d.getByRole('dialog', { name: 'Suggested to-dos' })
      ok(await dlg.isVisible() && sql(`select stage from leads where id = '${l.id}'`) === 'Contacted', 'Save on the Met step offers "Suggested to-dos" first — nothing moved yet')
      const rows = await dlg.getByTestId('suggested-row').allInnerTexts()
      ok(rows.length === 1 && /Prepare sample designs and floor plan illustrations for the client/.test(rows[0]) && !(await dlg.getByTestId('suggested-row').first().locator('input[type="checkbox"]').isChecked()), 'the window’s suggestion alone (a meeting log asks no call-back), unticked', rows)
      ok((await dlg.getByRole('button').allInnerTexts()).map((t) => t.trim()).filter(Boolean).join(' · ').includes('Move without to-dos') && /^Add (\d+ )?to-dos? and move$/.test((await dlg.getByTestId('suggested-primary').innerText()).trim()), 'its foot: "Move without to-dos" · the primary that says what it does — the Contacted step’s own (r19 2026-12-03, a deliberate change — REG-8139)')
      await shot(d, 'e1-met-suggested-1440')
      await dlg.getByRole('button', { name: 'Close' }).click(); await settle(d, 500)
      ok(!(await dlg.isVisible().catch(() => false)) && await wiz.isVisible() && sql(`select stage from leads where id = '${l.id}'`) === 'Contacted', '✕ goes back to the window — the Met step as typed, nothing moved')
      await wiz.getByTestId('move-primary').click() /* (r19 2026-12-03, a deliberate change — REG-8137: "Save & move") */; await settle(d, 700)
      await dlg.getByTestId('suggested-row').first().locator('label').first().click(); await settle(d, 200)
      await dlg.getByTestId('suggested-primary').click() /* (r19 2026-12-03, a deliberate change — REG-8139) */
      ok(await waitSnack(d, /Moved to Met/) && sql(`select stage from leads where id = '${l.id}'`) === 'Met', `Save moves ${l.name} to Met`)
      ok(Number(sql(`select count(*) from lead_tasks where lead_id = '${l.id}'`)) === tasks0 + 1 && Number(sql(`select count(*) from lead_tasks where lead_id = '${l.id}' and title = 'Prepare sample designs and floor plan illustrations for the client'`)) >= 1, '…with the ticked suggestion as its to-do')
    })

    // ── F · a project's Schedule in days ──────────────────────────────────────────────────────────────────────────────────────────
    await step('F · a project’s Schedule says days: the Start sheet, a milestone’s push buttons', async () => {
      const marcus = sql(`select id from projects where number = 'P-2026-004'`), ryan = sql(`select id from projects where number = 'P-2026-001'`)
      await go(d, `/projects/${marcus}/schedule`, 1800)
      const st = d.locator('[data-testid="start-schedule"]')
      await d.getByRole('combobox', { name: 'Template' }).click(); await settle(d, 300)
      await d.getByRole('option', { name: 'Kitchen and bathroom refresh' }).click(); await settle(d, 500)
      const line = ((await st.innerText()).match(/Handover around [^.]*\./) || [''])[0]
      ok(/^Handover around .+, \d+ days after works start\.$/.test(line) && !/week/i.test(await st.innerText()), `the Start sheet: "${line}" — no weeks`)
      await shot(d, 'f1-start-sheet-1440')
      await go(d, `/projects/${ryan}/schedule`, 1800)
      await d.locator('[data-testid="schedule-timeline"] [data-kb-row]').filter({ hasText: 'Painting' }).first().locator('[data-testid="milestone-name"]').click(); await settle(d, 900)
      const panel = d.locator('[data-testid="milestone-panel"]')
      const pushes = (await panel.getByRole('button').allInnerTexts()).map((t) => t.trim()).filter((t) => /^\d+ (day|days|week|weeks)$/.test(t))
      ok(JSON.stringify(pushes) === JSON.stringify(['1 day', '3 days', '7 days']) && !/\bweeks?\b/i.test(await words(panel)), `the milestone’s "Push it later by" buttons: ${pushes.join(' · ')} — no weeks`)
      await shot(d, 'f2-milestone-panel-1440')
    })

    // ── D · schedule templates say days ───────────────────────────────────────────────────────────────────────────────────────────
    await step('D · schedule templates: "n days", never weeks', async () => {
      const tpls = sqlJson(`select id, name from schedule_templates where deleted_at is null order by name`)
      await go(d, '/company/templates/schedules', 1500)
      const main = await words(d.locator('main'))
      ok(!/\bweeks?\b/i.test(main) && /\d+ days?\b/.test(main), 'the gallery: its lengths in days — no weeks')
      await shot(d, 'd1-gallery-1440')
      /* the table view's "Works start to handover" */
      await d.getByRole('group', { name: 'View' }).getByRole('button', { name: 'List view' }).first().click(); await settle(d, 900)
      const spans = await d.locator('[role="row"]').filter({ hasText: tpls[0]?.name ?? '' }).first().innerText().catch(() => '')
      ok(/Works start to handover/i.test(await words(d.locator('main'))) && !/\bweeks?\b/i.test(spans) && /\d+ days?\b/.test(spans), `the list's "Works start to handover" in days (${spans.replace(/\s+/g, ' ').slice(0, 90)})`)
      await shot(d, 'd1-list-1440')
      await d.getByRole('group', { name: 'View' }).getByRole('button', { name: 'Grid view' }).first().click(); await settle(d, 800)
      ok(!/\bweeks?\b/i.test(await words(d.locator('main'))) && /\d+ milestones? · \d+ days?/.test(await words(d.locator('main'))), 'the cards: "n milestones · n days"')
      await shot(d, 'd1-cards-1440')
      await go(d, `/templates/schedules/${tpls[0].id}`, 1500)
      const line = await words(d.locator('[aria-label="How it lays out"]'))
      ok(/Handover \d+ days? after works start\./.test(line) && !/week/i.test(line), `the editor: "${line.match(/Handover[^.]*\./)?.[0]}"`)
      await shot(d, 'd2-editor-1440')
      await D.close()
    })

    ok(errors.length === 0, `no page errors${errors.length ? `: ${errors.join(' | ')}` : ''}`)
  } catch (e) {
    fail++; console.log('  ✗ threw:', e && e.message ? e.message.split('\n')[0] : e)
  } finally {
    try { restoreAll(); restoreWhole(); putKnobs(KNOBS0) } catch (e) { console.log('  ✗ restore failed:', e.message) }
    unseedDraft(Q, 'uhs')
    await b.close()
    fs.rmSync(TMP, { recursive: true, force: true })
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
