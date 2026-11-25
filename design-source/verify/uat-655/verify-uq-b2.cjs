// UAT round 2026-11-01 · wave B · B2 — item 2 of the proposal, "The home's areas, kept on the lead" (Urban Home's rows 500 · 588 · 572 · 577 · 644
// and their owner's note Q-N6), built as the page recommends with his answers b and 572. One block per row, each asserting its rule:
//  572  Home & areas is a section of its own in the quote editor, right after General info (not the left panel) — the tab strip says so too.
//  500  one key per HOME: rooms × Floor (mm² · m² · ft²) and Wall (m² · ft²); type in any unit and the others follow (m² = mm² ÷ 1,000,000,
//       ft² = m² × 10.764); a named measure ("Add a measure"); the lead's Area size is the rooms' floor total (answer b).
//  577  a measure's ⋮ hides Floor or Wall (they come back from Add a measure) and deletes one the studio added, with Undo.
//  588  a line's Qty points at areas: "=" lists them in the line's unit, ↵ picks, + adds another, × adds waste; the cell keeps a link mark and
//       its hover says what it reads; a plain number unlinks it.
//  644  no drawer: the list opens in the cell itself.
//  · drafts follow: an area changed moves the linked lines of the home's DRAFT quotes, with an Undo; a quote past Draft keeps its figures until
//    it is revised — and its revision then marks the quantity change "from the areas".
//  · the lead's page shows the rooms read-only, its Edit lead's Area size is read-only while the home has rooms; a project's Project info too.
//  · Activity says it; ⌘K finds the lead by its areas; a client's page never receives the key; the phone's room cards and sheet, the line
//    sheet's "From the home's areas"; the touch tablet; no sideways scroll at 390; no page errors.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`. (the wave B landing,
// 2026-11-02) The regression's base is the curated baseline, which has no rooms until R192 runs: on a base without Vivien Lee's rooms the probe
// seeds them — and OM-10008's three links — as R192 does, and takes them out again at the end.
// Usage: BASE=http://localhost:3722 NODE_PATH=<repo>/node_modules node verify-uq-b2.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-b2')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3722'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (q, test, ms = 8000) => { const t = Date.now(); let v = one(q); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const FT2 = 10.764
const near = (a, b, e = 0.006) => Math.abs(Number(a) - Number(b)) < e
const DANE = "(Dane's Measurements round 2026-11-06, a deliberate change)"

/* the demo's records, read by name: Vivien Lee's home (repair R192) and her quote OM-10008 */
const Q = one(`select id from quotes where number = 'OM-10008' and deleted_at is null`)
const LEAD = one(`select lead_id from quotes where id = '${Q}'`)
const room = (name) => one(`select id from lead_rooms where lead_id = '${LEAD}' and name = '${name}'`)
/* (the wave B landing) R192's seed, when the base has none: Vivien Lee's six rooms in ft² as her studio measures (a 1,227 ft² condo), and the
   three OM-10008 lines whose quantity already IS those areas linked to them — the same figures and links as the repair */
const SEED = (() => {
  if (!LEAD || one(`select count(*) from lead_rooms where lead_id = '${LEAD}'`) !== '0') return null
  const was = sql(`select coalesce(area_sqft, ''), area_rooms from leads where id = '${LEAD}'`).split('|')
  const at = Number(one(`select created_at from quotes where id = '${Q}'`)) + 60
  const ROOMS = [['living', 'Living and dining', 430, 520], ['kitchen', 'Kitchen', 100, 259], ['master', 'Master bedroom', 360, 380], ['bed2', 'Bedroom 2', 242, 300], ['common-bath', 'Common bathroom', 45, 175], ['master-bath', 'Master bathroom', 50, 166]]
  const rid = (k) => `uq-b2-seed-${k}`
  sql(ROOMS.map(([k, name, floor, wall], i) => `insert into lead_rooms (id, lead_id, position, name, level, floor_m2, wall_m2, extra_json, created_at, updated_at) values ('${rid(k)}', '${LEAD}', ${i}, '${name}', null, ${floor / 10.764}, ${wall / 10.764}, null, ${at}, ${at});`).join(' '))
  const both = (k) => [{ room: rid(k), m: 'floor' }, { room: rid(k), m: 'wall' }]
  const LINKS = [['Vinyl flooring, supply and install', [{ room: rid('living'), m: 'floor' }, { room: rid('master'), m: 'floor' }, { room: rid('bed2'), m: 'floor' }]],
    ['Bathroom tiles, supply and install', [...both('common-bath'), ...both('master-bath')]], ['Hacking of existing floor and wall tiles', [...both('kitchen'), ...both('common-bath'), ...both('master-bath')]]]
  for (const [name, parts] of LINKS) sql(`update quote_items set qty_ref = '${JSON.stringify({ parts, factor: 1, unit: 'ft2' })}' where quote_id = '${Q}' and name = '${name}' and qty_ref is null`)
  sql(`update leads set area_rooms = 6, area_sqft = 1227 where id = '${LEAD}'`)
  return { was, rooms: ROOMS.map(([k]) => rid(k)), lines: LINKS.map(([name]) => name) }
})()
const KITCHEN = room('Kitchen'), LIVING = room('Living and dining')
const line = (quoteId, name) => one(`select id from quote_items where quote_id = '${quoteId}' and name = '${name}'`)
const HACK = 'Hacking of existing floor and wall tiles', VINYL = 'Vinyl flooring, supply and install', PAINT = 'Painting, whole unit', SCREED = 'Cement screeding and waterproofing'

;(async () => {
  if (!Q || !LEAD || !KITCHEN) { console.error('OM-10008 and Vivien Lee’s rooms (repair R192) are needed'); process.exit(2) }
  const START = Math.floor(Date.now() / 1000) - 5
  /* what the probe changes, kept to put back */
  const dump = (table, where) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".mode insert ${table}" "select * from ${table} where ${where}"`).toString()
  const keepFile = path.join(os.tmpdir(), `uq-b2-${process.pid}.sql`)
  fs.writeFileSync(keepFile, dump('quote_items', `quote_id = '${Q}'`) + dump('lead_rooms', `lead_id = '${LEAD}'`))
  const KEEP = {
    lead: sql(`select coalesce(area_measures, ''), coalesce(area_sqft, ''), area_rooms, updated_at from leads where id = '${LEAD}'`).split('|'),
    quote: sql(`select amount_minor, updated_at from quotes where id = '${Q}'`).split('|'),
    you: one(`select id from members where is_you = 1`),
    stages: sql(`select count(*) from stage_logs`), leads: sql(`select group_concat(stage) from (select stage from leads order by id)`),
  }
  const quotesBefore = new Set(sql(`select id from quotes where lead_id = '${LEAD}'`).split('\n').filter(Boolean))
  /* a Draft on a home with no rooms yet — the section's first run */
  const EQ = one(`select q.id from quotes q join leads l on l.id = q.lead_id where q.status = 'Draft' and q.kind = 'quote' and q.deleted_at is null and l.area_rooms = 0 and l.deleted_at is null order by q.created_at limit 1`)
  const ELEAD = EQ ? one(`select lead_id from quotes where id = '${EQ}'`) : ''
  const EKEEP = ELEAD ? { lead: sql(`select coalesce(area_sqft, ''), area_rooms, updated_at from leads where id = '${ELEAD}'`).split('|'), sections: one(`select coalesce(sections, '') from quotes where id = '${EQ}'`), upd: one(`select updated_at from quotes where id = '${EQ}'`) } : null
  const PROJECT = one(`select p.id from projects p join leads l on l.id = p.lead_id where p.deleted_at is null and l.area_rooms = 0 limit 1`)
  const PLEAD = PROJECT ? one(`select lead_id from projects where id = '${PROJECT}'`) : ''
  const PKEEP = PLEAD ? sql(`select coalesce(area_sqft, ''), area_rooms, updated_at from leads where id = '${PLEAD}'`).split('|') : null
  sql(`update members set is_you = (id = 'dane')`)   // an Owner: every way in is offered
  const browser = await chromium.launch()
  const errors = []
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const desk = await ctx.newPage(); desk.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  const touch = async (w, h) => { const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${w}t: ${e.message}`)); return p }
  const undo = async (p) => { const b = p.getByRole('button', { name: 'Undo' }).last(); await b.waitFor({ timeout: 5000 }); await b.click(); await settle(p, 900) }
  /* (the simplify pass 2026-11-02, a deliberate change) a quote with lines and no saved layout opens with Home & areas folded to its line (REG-4560): the steps that type into
     the rooms' table open it first, as a member does */
  const toggleAreas = async (p) => { await p.locator('#section-areas button[aria-controls="section-areas-body"]').first().click(); await settle(p, 600) }
  const openAreas = async (p) => { const t = p.locator('#section-areas button[aria-controls="section-areas-body"]').first(); if ((await t.getAttribute('aria-expanded').catch(() => 'true')) === 'false') { await t.click(); await settle(p, 600) } }
  const cellBox = (p, label) => p.locator(`[data-testid="areas-table"] input[aria-label="${label}"]`)
  /* (Dane's Measurements round 2026-11-06, a deliberate change — items 7 · 42 · 46 · 47) one column per measure, in the unit picked in Table settings'
     Area unit preference (per browser, `om.areas.unit`; m² until picked); Floor area / Wall area show or hide there too, per member. A box named
     "… in ft²" is reached by picking ft² there first, as a member does. */
  const tableSettings = async (p, fn) => {
    await openAreas(p); await p.getByTestId('areas-columns').click(); await p.waitForTimeout(400)
    const d = p.getByRole('dialog', { name: 'Table settings' }); await d.waitFor({ timeout: 5000 })
    await fn(d); await p.waitForTimeout(300)
    await d.getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(500)
  }
  const setUnit = (p, u) => tableSettings(p, async (d) => { await d.getByTestId('areas-unit').getByText(u, { exact: true }).click() })
  const showColumn = (p, label, on) => tableSettings(p, async (d) => { const sw = d.getByRole('switch', { name: `Show ${label} column` }); if ((await sw.isChecked()) !== on) await sw.locator('xpath=ancestor::label[1]').click().catch(async () => { await sw.click({ force: true }) }) })   // the DS Switch's input is hidden — its label takes the press
  const unitFor = async (p, label) => { const u = label.match(/ in (m²|ft²|mm²)$/)?.[1]; if (!u) return; await openAreas(p); if (await cellBox(p, label).count()) return; await setUnit(p, u) }
  const typeCell = async (p, label, v) => { await openAreas(p); await unitFor(p, label); const c = cellBox(p, label); await c.scrollIntoViewIfNeeded(); await c.click(); await p.waitForTimeout(150); await c.fill(v); await c.press('Tab'); await p.waitForTimeout(300) }   // the box selects its figure a frame after the press (useSelectOnPress)
  let D = ''
  try {
    await step('572 · Home & areas is its own section, right after General info', async () => {
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1200)
      const y = async (id) => (await desk.locator(`#${id}`).boundingBox())?.y ?? -1
      const [g, a, i] = [await y('section-general'), await y('section-areas'), await y('section-items')]
      ok(g >= 0 && a > g && i > a, 'the editor reads General info → Home & areas → Items', `${g} ${a} ${i}`)
      const tabs = (await desk.locator('[role="tab"]').allInnerTexts()).map((t) => t.trim())
      ok(tabs[0] === 'General info' && tabs[1] === 'Measurements' && /^Items/.test(tabs[2] ?? ''), `the tab strip names it after General info — "Measurements" ${DANE}`, tabs.slice(0, 3).join(' | '))
      /* (Dane's Measurements round 2026-11-06, a deliberate change — items 11 · 41 · 55) the head's line is "6 rooms · floor area 113.99 m²", in the
         member's unit, and only while the section is folded (as General info's) — "kept with Vivien Lee's home" went with item 11 */
      const floorM2 = Number(one(`select sum(floor_m2) from lead_rooms where lead_id = '${LEAD}'`))
      const two = (n) => (Math.round((n + Number.EPSILON) * 100) / 100).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      const folded = (await desk.locator('[data-testid="section-areas-note"]').innerText().catch(() => '')).trim()
      ok(folded === `6 rooms · floor area ${two(floorM2)} m²`, `folded, its head says the rooms and the floor total, in m² until another unit is picked ${DANE}`, folded)
      await openAreas(desk)
      /* (Cut 9 2026-11-07, a deliberate change — Dane's C-06, REG-5357) open, the rooms' line steps aside; on this quote, past Draft, the note place says what the phone's sheet says */
      const openLine = (await desk.locator('[data-testid="section-areas-note"]').innerText().catch(() => '')).trim()
      ok(/lines? here keeps? (its figure|their figures) until the quote is revised\.$/.test(openLine) && !/rooms ·/.test(openLine), `open, the line steps aside — the table says it ${DANE}`, openLine)   // (the simplify pass 2026-11-02, a deliberate change) folded to its line on arrival (REG-4560) — opened, it is the table
      ok(await desk.locator('#section-areas [data-testid="areas-table"]').count() === 1, 'the section is a table typed into, in the page — not the left panel')
      await desk.locator('#section-areas').scrollIntoViewIfNeeded(); await shot(desk, '572-section-1440')
    })

    await step('500 · one key per home, in every unit, the lead’s Area size their floor total', async () => {
      /* (Dane's Measurements round 2026-11-06, a deliberate change — items 7 · 46 · 47 · 57) the five unit columns are one column per measure —
         Floor area · Wall area — under the band's "AREA (m²)", the unit switched in Table settings */
      const heads = (await desk.locator('[data-testid="areas-table"] [role="columnheader"] [class*="hLabel"]').allInnerTexts()).map((t) => t.trim().toUpperCase())
      const band = (await desk.getByTestId('areas-band').innerText()).replace(/\s+/g, ' ').toUpperCase()
      ok(['FLOOR AREA', 'WALL AREA', 'USED BY'].every((h) => heads.includes(h)) && heads.filter((h) => /FLOOR|WALL/.test(h)).length === 2 && /AREA \(M²\)/.test(band), `one column per measure — Floor area, Wall area — in the band's unit (m²), Used by ${DANE}`, `${heads.join(' | ')} · ${band}`)
      const read = async (u) => { await setUnit(desk, u); return cellBox(desk, `Floor of Kitchen in ${u}`).inputValue() }
      const inM2 = await cellBox(desk, 'Floor of Kitchen in m²').inputValue()
      const [inFt2, inMm2] = [await read('ft²'), await read('mm²')]
      ok(inM2 === (100 / FT2).toFixed(2) && inFt2 === '100.00' && inMm2 === Math.round(100 / FT2 * 1e6).toLocaleString('en-SG'), `a figure kept in m² reads in each unit, switched in Table settings (m² 9.29 · ft² 100.00 ↔ mm² 9,290,227) ${DANE}`, `${inM2} · ${inFt2} · ${inMm2}`)
      ok(await desk.locator('[data-testid="areas-table"] input[aria-label^="Floor of Kitchen in "]').count() === 1, `…one Floor box a room, whatever the unit ${DANE}`)
      await typeCell(desk, 'Floor of Kitchen in m²', '9.8')
      const m2 = await until(`select floor_m2 from lead_rooms where id = '${KITCHEN}'`, (v) => near(v, 9.8))
      ok(near(m2, 9.8), 'typed in m² — kept as typed', m2)
      const [ft2After, mm2After] = [await read('ft²'), await read('mm²')]
      ok(ft2After === (9.8 * FT2).toFixed(2) && mm2After === '9,800,000', `the others follow: ft² = m² × 10.764, mm² = m² × 1,000,000 ${DANE}`, `${ft2After} · ${mm2After}`)
      await typeCell(desk, 'Floor of Kitchen in mm²', '10500000')
      ok(near(await until(`select floor_m2 from lead_rooms where id = '${KITCHEN}'`, (v) => near(v, 10.5)), 10.5), 'typed in mm² — m² = mm² ÷ 1,000,000')
      const total = Number(one(`select sum(floor_m2) from lead_rooms where lead_id = '${LEAD}'`))
      ok(Number(await until(`select area_sqft from leads where id = '${LEAD}'`, (v) => Number(v) === Math.round(total * FT2))) === Math.round(total * FT2), 'answer b: the lead’s Area size is the rooms’ floor total, whole ft²', one(`select area_sqft from leads where id = '${LEAD}'`))
      ok(Number(one(`select area_rooms from leads where id = '${LEAD}'`)) === 6, 'the lead knows its key holds 6 rooms')
      await typeCell(desk, 'Floor of Kitchen in ft²', '100')
      await until(`select floor_m2 from lead_rooms where id = '${KITCHEN}'`, (v) => near(v, 100 / FT2))
      /* (Dane's Measurements round 2026-11-06, a deliberate change — items 11 · 41 · 55) folded, the head's line reads the floor total in the unit picked */
      await toggleAreas(desk)
      const ftLine = (await desk.locator('[data-testid="section-areas-note"]').innerText().catch(() => '')).trim()
      ok(ftLine === '6 rooms · floor area 1,227.00 ft²', `folded, the head's line follows the unit picked (ft²) ${DANE}`, ftLine)
      await openAreas(desk)
      /* a named measure — (Dane's Measurements round 2026-11-06, a deliberate change — items 30 · 56) an added column is an exclusion: Add ▾ ›
         Add exclusion, "What to exclude", taken off the wall area unless said; its head is its name under the band's "EXCLUDE (m²)" */
      await setUnit(desk, 'm²')
      await desk.getByTestId('areas-create').click(); await desk.waitForTimeout(300); await desk.getByTestId('areas-add-measure').click(); await settle(desk, 400)
      await desk.getByRole('dialog').getByLabel('What to exclude').fill('Windows'); await desk.getByTestId('areas-measure-save').click(); await settle(desk, 1200)
      const shape = JSON.parse(one(`select area_measures from leads where id = '${LEAD}'`) || '{}')
      const windows = shape.named?.find((m) => m.name === 'Windows')?.id
      ok(!!windows && await desk.locator('[data-testid="areas-table"] [role="columnheader"]', { hasText: 'Windows' }).count() === 1 && /EXCLUDE \(M²\)/.test((await desk.getByTestId('areas-band').innerText()).replace(/\s+/g, ' ').toUpperCase()), `"Add exclusion" adds Windows to every room, in the unit picked ${DANE}`)
      await typeCell(desk, 'Windows of Kitchen in m²', '9.3')
      ok(near(JSON.parse(await until(`select coalesce(extra_json, '{}') from lead_rooms where id = '${KITCHEN}'`, (v) => v.includes(windows ?? 'x')) || '{}')[windows], 9.3), `a named measure keeps its figure in m² ${DANE}`)
      await desk.locator('#section-areas').scrollIntoViewIfNeeded(); await shot(desk, '500-measure-1440')
    })

    await step('577 · a measure’s ⋮ hides Floor or Wall, deletes one added — with Undo', async () => {
      const shape = JSON.parse(one(`select area_measures from leads where id = '${LEAD}'`) || '{}')
      const windows = shape.named?.find((m) => m.name === 'Windows')?.id   // (Dane's Measurements round 2026-11-06, a deliberate change) the added column is an exclusion
      await desk.getByTestId(`areas-measure-${windows}`).click(); await desk.getByRole('menuitem', { name: 'Remove', exact: true })   /* (Dane's Measurements follow-up 2026-11-09, a deliberate change): the ⋮ reads Remove */.click(); await settle(desk, 1200)
      ok(!one(`select coalesce(area_measures, '') from leads where id = '${LEAD}'`).includes('Windows') && !one(`select coalesce(extra_json, '') from lead_rooms where id = '${KITCHEN}'`).includes(windows), `Delete Windows takes the column and its figures away ${DANE}`)
      ok(await desk.getByRole('button', { name: 'Undo' }).count() > 0, 'a snackbar offers the Undo')
      await undo(desk)
      ok(one(`select coalesce(area_measures, '') from leads where id = '${LEAD}'`).includes('Windows') && one(`select coalesce(extra_json, '') from lead_rooms where id = '${KITCHEN}'`).includes(windows), `Undo brings the measure back with its figures ${DANE}`)
      await desk.getByTestId(`areas-measure-${windows}`).click(); await desk.getByRole('menuitem', { name: 'Remove', exact: true })   /* (Dane's Measurements follow-up 2026-11-09, a deliberate change): the ⋮ reads Remove */.click(); await settle(desk, 1000)
      /* (Dane's Measurements round 2026-11-06, a deliberate change — item 42, his pick) Floor area and Wall area hide in Table settings, per member —
         no longer from a measure's ⋮ or Add a measure's "Show Wall again" (those are the phone's) */
      ok(await desk.getByTestId('areas-measure-wall').count() === 0, `Wall area's head carries no ⋮ — it hides in Table settings ${DANE}`)
      await showColumn(desk, 'Wall area', false); await settle(desk, 600)
      ok(await desk.locator('[data-testid="areas-table"] [role="columnheader"]', { hasText: /Wall/ }).count() === 0, `Table settings › Wall area off: its column leaves the table ${DANE}`)
      ok(near(one(`select wall_m2 from lead_rooms where id = '${KITCHEN}'`), 259 / FT2), '…and its figures stay (a line reading one keeps following)')
      await openAreas(desk); await desk.getByTestId('areas-columns').click(); await desk.waitForTimeout(400)
      const wallSwitch = desk.getByRole('dialog', { name: 'Table settings' }).getByRole('switch', { name: 'Show Wall area column' })
      ok(await wallSwitch.count() === 1 && !(await wallSwitch.isChecked()), `Table settings offers Wall area again ${DANE}`)
      await desk.getByRole('dialog', { name: 'Table settings' }).getByRole('button', { name: 'Done' }).click(); await desk.waitForTimeout(400)
      await showColumn(desk, 'Wall area', true); await settle(desk, 600)
      ok(await desk.locator('[data-testid="areas-table"] [role="columnheader"]', { hasText: 'Wall area' }).count() === 1, `Wall area comes back ${DANE}`)
    })

    await step('Enter past the last room adds one, typed into like the Items table; Remove room with Undo', async () => {
      await unitFor(desk, 'Floor of Master bathroom in ft²')   // (Dane's Measurements round 2026-11-06, a deliberate change) the unit picked in Table settings
      const last = cellBox(desk, 'Floor of Master bathroom in ft²')
      await last.scrollIntoViewIfNeeded(); await last.click(); await last.press('Enter')
      const made = await until(`select count(*) from lead_rooms where lead_id = '${LEAD}'`, (v) => v === '7')
      ok(made === '7', 'Enter in the last room adds a room after it', made)
      await desk.waitForTimeout(800)
      ok(await desk.evaluate(() => document.activeElement?.getAttribute('data-col') === 'name'), 'the new room’s name takes the caret')
      await desk.keyboard.type('Study'); await desk.keyboard.press('Tab'); await desk.waitForTimeout(300)
      /* (Dane's Measurements round 2026-11-06, a deliberate change — item 5) a room's row reads name · Length · Width · Height · Floor area · Wall area */
      ok(await desk.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Length of Study in mm', `Tab walks the row: the name, then Length ${DANE}`, await desk.evaluate(() => document.activeElement?.getAttribute('aria-label')))
      await typeCell(desk, 'Floor of Study in ft²', '80')
      const study = await until(`select name || '|' || floor_m2 from lead_rooms where lead_id = '${LEAD}' and position = 6`, (v) => v.startsWith('Study|'))
      ok(/^Study\|/.test(study) && near(study.split('|')[1], 80 / FT2, 0.001), 'typed in: its name, then its floor in ft²', study)
      const SID = one(`select id from lead_rooms where lead_id = '${LEAD}' and name = 'Study'`)
      const row = desk.locator(`[data-testid="areas-row"][data-room-id="${SID}"]`)
      await row.getByTestId('areas-room-more').click(); await desk.getByTestId('areas-remove-room').click(); await settle(desk, 1000)
      ok(one(`select count(*) from lead_rooms where lead_id = '${LEAD}'`) === '6', 'Remove room takes it away')
      await undo(desk)
      ok(one(`select count(*) from lead_rooms where lead_id = '${LEAD}' and name = 'Study'`) === '1', 'Undo brings the room back')
      await row.getByTestId('areas-room-more').click(); await desk.getByTestId('areas-remove-room').click(); await settle(desk, 1000)
    })

    await step('The first run: a home with no rooms', async () => {
      if (!EQ) { ok(true, 'no Draft on a home without rooms (nothing to check)'); return }
      await desk.goto(`${BASE}/quotes/${EQ}`); await settle(desk, 1200)
      const sec = desk.locator('#section-areas')
      ok(await sec.locator('[aria-expanded="false"]').count() === 1, 'a home with no rooms keeps the section folded — its head says it is there')
      await sec.locator('button[aria-expanded]').first().click(); await settle(desk, 600)
      ok(await desk.getByTestId('areas-empty').count() === 1 && await desk.getByTestId('areas-add-room').count() === 0, 'open, it is a first run that carries its one action (the head’s buttons step back)')
      await sec.scrollIntoViewIfNeeded(); await shot(desk, 'first-run-1440')
      await desk.getByTestId('areas-first-room').click()
      const n = await until(`select count(*) from lead_rooms where lead_id = '${ELEAD}'`, (v) => v === '1')
      ok(n === '1' && one(`select area_rooms from leads where id = '${ELEAD}'`) === '1', 'Add room makes the home’s first room, on its lead')
      await desk.waitForTimeout(800)
      await desk.keyboard.type('Living room'); await desk.keyboard.press('Tab')
      await typeCell(desk, 'Floor of Living room in ft²', '300')
      ok(await until(`select area_sqft from leads where id = '${ELEAD}'`, (v) => v === '300') === '300', 'its floor becomes the lead’s Area size (300 sq ft)')
    })

    await step('588 · 644 · "=" in a Qty cell picks areas, in the line’s unit — no drawer', async () => {
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1200)
      const P = line(Q, PAINT)
      const cell = desk.locator(`[role="row"][data-item-id="${P}"] [data-testid="qty-cell"]`)
      await cell.scrollIntoViewIfNeeded(); await cell.click(); await desk.waitForTimeout(150); await cell.fill('='); await desk.waitForTimeout(400)
      const list = desk.getByTestId('areas-list')
      ok(await list.count() === 1 && /Areas of this home, in ft²/.test(await list.innerText()), 'typing = lists the home’s areas right in the cell (a line in Lot picks its unit in the list’s head)')
      ok(await desk.locator('[role="dialog"]').count() === 0, 'no drawer or dialog opens')
      await shot(desk, '588-list-1440')
      await desk.keyboard.type('kitch'); await desk.waitForTimeout(250)
      const opts = await list.locator('[role="option"]').allInnerTexts()
      ok(opts.length === 2 && opts.every((t) => /Kitchen/.test(t)), 'typed words narrow the list', opts.join(' / '))
      await desk.keyboard.press('ArrowDown'); await desk.keyboard.press('Enter'); await desk.waitForTimeout(200)
      await desk.keyboard.type(' + liv'); await desk.waitForTimeout(250); await desk.keyboard.press('Enter'); await desk.waitForTimeout(200)
      await desk.keyboard.type(' × 1.05'); await desk.waitForTimeout(200)
      ok(await cell.inputValue() === '= Kitchen wall + Living and dining floor × 1.05', '↵ picks · + adds another · × 1.05 adds waste', await cell.inputValue())
      await shot(desk, '588-built-1440')
      await desk.keyboard.press('Enter'); await desk.waitForTimeout(400)
      const want = Math.round((259 + 430) * 1.05 * 100) / 100
      const got = await until(`select qty || '|' || coalesce(unit, '') || '|' || coalesce(qty_ref, '') from quote_items where id = '${P}'`, (v) => v.startsWith(String(want)))
      ok(got.startsWith(`${want}|sqft|`) && /"factor":1.05/.test(got), `the line takes the areas’ figure (${want} sqft) and keeps its link`, got.slice(0, 80))
      const row = desk.locator(`[role="row"][data-item-id="${P}"]`)
      await row.scrollIntoViewIfNeeded(); await desk.waitForTimeout(400)
      ok(await row.getByTestId('qty-link').count() === 1, 'the cell shows a link mark')
      await row.getByTestId('qty-link').hover(); await desk.waitForTimeout(700)
      const tip = await desk.locator('[role="tooltip"]').last().innerText().catch(() => '')
      ok(/Kitchen wall \+ Living and dining floor × 1\.05/.test(tip), 'its hover says what it reads', tip)
      await shot(desk, '588-hover-1440')
      await cell.click(); await desk.waitForTimeout(150); await cell.fill('2'); await cell.press('Enter'); await desk.waitForTimeout(300)
      const plain = await until(`select qty || '|' || coalesce(qty_ref, 'none') from quote_items where id = '${P}'`, (v) => v.startsWith('2'))
      ok(plain === '2.0|none' || plain === '2|none', 'a plain number unlinks it', plain)
      const sum = desk.locator(`[role="row"][data-item-id="${line(Q, SCREED)}"] [data-testid="qty-cell"]`)
      await sum.click(); await desk.waitForTimeout(150); await sum.fill('=400+86'); await sum.press('Enter'); await desk.waitForTimeout(300)
      ok(one(`select qty from quote_items where id = '${line(Q, SCREED)}'`) === '486.0', '"=400+86" is still a sum (REG-477)')
    })

    await step('Drafts follow, with Undo; a quote past Draft keeps its figures', async () => {
      await desk.locator('button[aria-label="More options"]').first().click(); await desk.getByRole('menuitem', { name: 'Duplicate and edit' }).click()
      await desk.waitForURL((u) => /\/quotes\//.test(u.pathname) && !u.pathname.endsWith(Q), { timeout: 10000 }); await settle(desk, 1500)
      D = desk.url().split('/quotes/')[1].split(/[?#/]/)[0]
      ok(!!D && one(`select status from quotes where id = '${D}'`) === 'Draft' && one(`select qty_ref is not null from quote_items where quote_id = '${D}' and name = '${HACK}'`) === '1', 'a duplicate of the home’s quote is a Draft and keeps its links')
      const amountBefore = Number(one(`select amount_minor from quotes where id = '${D}'`))
      await typeCell(desk, 'Floor of Kitchen in ft²', '120')
      const moved = await until(`select qty from quote_items where quote_id = '${D}' and name = '${HACK}'`, (v) => v === '815.0')
      ok(moved === '815.0', 'the draft’s linked line moves with the area (795 → 815)', moved)
      ok(one(`select qty from quote_items where id = '${line(Q, HACK)}'`) === '795.0', 'OM-10008 (Approved) keeps its figure')
      ok(Number(one(`select amount_minor from quotes where id = '${D}'`)) > amountBefore, 'the draft re-totals with its moved line', `${amountBefore} → ${one(`select amount_minor from quotes where id = '${D}'`)}`)
      await desk.waitForTimeout(600)
      const snack = await desk.locator('[role="status"], [role="alert"]').allInnerTexts().catch(() => [])
      ok(snack.some((t) => /Kitchen floor 100\.00 → 120\.00 ft²/.test(t) && /1 line moved here/.test(t) && /OM-10008 keeps its figures until revised/.test(t)), 'the snackbar says the change, what moved and what kept', snack.join(' / ').slice(0, 200))
      const hackRow = desk.locator(`[role="row"][data-item-id="${line(D, HACK)}"]`)
      await hackRow.scrollIntoViewIfNeeded(); await desk.waitForTimeout(800)
      ok(/815/.test(await hackRow.locator('[data-testid="qty-cell"]').inputValue()), 'the Items table shows the moved figure at once')
      await shot(desk, 'follow-1440')
      await undo(desk)
      ok(near(one(`select floor_m2 from lead_rooms where id = '${KITCHEN}'`), 100 / FT2) && one(`select qty from quote_items where quote_id = '${D}' and name = '${HACK}'`) === '795.0', 'Undo puts the area and the moved line back')
      ok(Number(one(`select area_sqft from leads where id = '${LEAD}'`)) === 1227, 'and the lead’s Area size')
    })

    await step('Revisions: a quote the client has follows once revised — marked "from the areas"', async () => {
      sql(`update quotes set status = 'Approved' where id = '${D}'`)
      await desk.goto(`${BASE}/quotes/${D}`); await settle(desk, 1200)
      await typeCell(desk, 'Floor of Kitchen in ft²', '120')
      await until(`select floor_m2 from lead_rooms where id = '${KITCHEN}'`, (v) => near(v, 120 / FT2))
      await desk.waitForTimeout(500)
      ok(one(`select qty from quote_items where quote_id = '${D}' and name = '${HACK}'`) === '795.0', 'a quote past Draft keeps 795 while the area says 815')
      await desk.locator('button[aria-label="More options"]').first().click(); await desk.getByRole('menuitem', { name: /^Revise/ }).click(); await settle(desk, 400)
      await desk.getByTestId('revise-confirm').click()
      const rev = await until(`select qty from quote_items where quote_id = '${D}' and name = '${HACK}'`, (v) => v === '815.0')
      ok(rev === '815.0' && one(`select version || status from quotes where id = '${D}'`) === '2Draft', 'its revision is a Draft and takes the areas’ figure', rev)
      await settle(desk, 1500)
      const hackRow = desk.locator(`[role="row"][data-item-id="${line(D, HACK)}"]`)
      await hackRow.scrollIntoViewIfNeeded(); await desk.waitForTimeout(600)
      ok(/815/.test(await hackRow.locator('[data-testid="qty-cell"]').inputValue()), 'the table reads the revision’s figure')
      const tag = hackRow.locator('[data-testid="line-change"] > *').first()
      if (await tag.count()) { await tag.hover(); await desk.waitForTimeout(700) }
      const tip = await desk.locator('[role="tooltip"]').last().innerText().catch(() => '')
      ok(/Qty 795 → 815 sqft from the areas/.test(tip), 'the revision marks the quantity change "from the areas"', tip)
      await shot(desk, 'revision-1440')
      await typeCell(desk, 'Floor of Kitchen in ft²', '100')
      await until(`select qty from quote_items where quote_id = '${D}' and name = '${HACK}'`, (v) => v === '795.0')
    })

    await step('The lead’s page shows the rooms read-only; its Area size is theirs', async () => {
      await desk.goto(`${BASE}/leads/${LEAD}`); await settle(desk, 1200)
      const home = desk.getByTestId('info-home-areas')
      ok(await home.count() === 1 && /6 rooms · 1,227 ft²/.test(await home.innerText()) && /Living and dining/.test(await home.innerText()), 'Property info: "Home & areas · 6 rooms · 1,227 ft²" and each room')
      ok(await home.locator('input, button').count() === 0, '…read-only: editing is in a quote')
      await home.scrollIntoViewIfNeeded(); await shot(desk, 'lead-rooms-1440')
      await desk.getByRole('button', { name: 'Edit lead' }).first().click(); await settle(desk, 700)
      const area = desk.getByRole('dialog').getByLabel('Area size (sq ft)')
      ok(await area.count() === 1 && await area.isDisabled() && /floor total of the home’s 6 rooms/.test(await desk.getByRole('dialog').innerText()), 'Edit lead: Area size is read-only, and says it is the rooms’ floor total')
      await desk.keyboard.press('Escape'); await settle(desk, 400)
      const act = await (async () => { await desk.goto(`${BASE}/leads/${LEAD}/activity`); await settle(desk, 1200); return desk.locator('main').innerText() })()
      ok(/changed Measurements — Kitchen floor/.test(act) || /Measurements/.test(act), `Activity tells the change to the key — "changed Measurements — …" ${DANE}`, (act.match(/[^\n]*Measurements[^\n]*/) ?? [''])[0])
    })

    await step('A project’s Project info shows the same key', async () => {
      if (!PROJECT) { ok(true, 'no project to read (nothing to check)'); return }
      const now = Math.floor(Date.now() / 1000)
      sql(`insert into lead_rooms (id, lead_id, position, name, level, floor_m2, wall_m2, extra_json, created_at, updated_at) values ('uq-b2-room', '${PLEAD}', 0, 'Living room', null, 20, 30, null, ${now}, ${now})`)
      sql(`update leads set area_rooms = 1, area_sqft = 215 where id = '${PLEAD}'`)
      await desk.goto(`${BASE}/projects/${PROJECT}`); await settle(desk, 1500)   // (the standard page 2026-11-25, a deliberate change) the demo's Overview again — the home's rooms are in its info column
      const home = desk.getByTestId('info-home-areas')
      ok(await home.count() === 1 && /Living room/.test(await home.innerText()), 'Project info reads the home’s rooms, read-only, for the site team')
    })

    await step('⌘K finds the lead by its areas; the client never receives the key', async () => {
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1000)
      await desk.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+K'); await desk.waitForTimeout(500)
      await desk.keyboard.type('vivien areas'); await desk.waitForTimeout(1500)
      ok(/Vivien Lee/.test(await desk.locator('[role="dialog"], [data-testid="global-search"]').last().innerText().catch(() => '')), '"vivien areas" finds Vivien Lee')
      await desk.keyboard.press('Escape')
      const key = one(`select coalesce(confirm_token, id) from quotes where id = '${Q}'`)
      const res = await desk.request.get(`${BASE}/confirm/${key}`)
      const html = await res.text()
      ok(res.ok() && !/qty_?[Rr]ef|lead_rooms|"parts":\[/.test(html) && !html.includes(KITCHEN), 'the confirmation page carries no link, no room id, no key')
    })

    await step('The phone: room cards, the room’s sheet, the line sheet’s areas', async () => {
      const p = await touch(390, 844)
      await p.goto(`${BASE}/quotes/${Q}?edit=1`); await settle(p, 1200)
      ok(/Measurements\s*6 rooms · floor/.test(await p.locator('body').innerText()), `the section list names Measurements with its rooms ${DANE}`)
      await p.goto(`${BASE}/quotes/${Q}?edit=areas`); await settle(p, 1200)
      ok(await p.getByTestId('areas-card').count() === 6, 'the section screen: a card per room')
      ok(/Measurements\s*6 rooms · floor 1,227\.00 ft²/.test(await p.locator('[data-testid="section-screen"]').innerText()), `its bar: "Measurements" over "6 rooms · floor 1,227.00 ft²" ${DANE}`)
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll at 390')
      await shot(p, 'phone-cards-390')
      await p.getByRole('button', { name: 'Edit Kitchen' }).tap(); await settle(p, 600)
      const sheet = p.getByTestId('areas-sheet')
      await sheet.getByLabel(/^Floor/).tap(); await p.waitForTimeout(400)
      ok(await sheet.getByRole('radio').count() === 3 && /= [\d.,]+ ft² · [\d.,]+ mm²\./.test(await p.getByRole('dialog').innerText()), 'the unit is picked beside the figure; the other units said under it')
      await shot(p, 'phone-sheet-390')
      await p.getByTestId('areas-sheet-done').tap(); await settle(p, 500)
      await p.goto(`${BASE}/quotes/${Q}?edit=items`); await settle(p, 1500)
      const S = line(Q, SCREED)
      const card = p.locator(`[data-testid="item-card"][data-item-id="${S}"]`)
      await card.scrollIntoViewIfNeeded(); await card.getByRole('button', { name: `Edit ${SCREED}` }).tap(); await settle(p, 700)
      const row = p.getByTestId('sheet-areas')
      ok(await row.count() === 1, 'the line sheet offers "From the home’s areas" under the quantity')
      await row.tap(); await settle(p, 500)
      await p.getByTestId('sheet-areas-pick').getByText('Kitchen · Floor', { exact: true }).tap(); await p.waitForTimeout(200)
      await shot(p, 'phone-pick-390')
      await p.getByTestId('sheet-areas-done').tap(); await settle(p, 1200)
      const got = await until(`select qty || '|' || (qty_ref is not null) from quote_items where id = '${S}'`, (v) => v.startsWith('100'))
      ok(got === '100.0|1', 'a tick and Done: the line follows Kitchen floor (100 sqft)', got)
      await p.context().close()
    })

    await step('A touch tablet: the cards and the linked Qty in the working grid', async () => {
      const t = await touch(1024, 768)
      await t.goto(`${BASE}/quotes/${Q}?edit=areas`); await settle(t, 1500)
      ok(await t.getByTestId('areas-card').count() === 6, '1024 sideways: the rooms as cards beside the section list')
      await shot(t, 'tablet-areas-1024')
      await t.goto(`${BASE}/quotes/${Q}?edit=items`); await settle(t, 1500)
      ok(await t.locator(`[role="row"][data-item-id="${line(Q, VINYL)}"] [data-testid="qty-link"]`).count() === 1, 'the touch grid shows the link mark on a linked quantity')
      await t.context().close()
    })

    ok(errors.length === 0, 'no page errors', errors.join(' / '))
  } finally {
    /* put everything back */
    sql(`update quotes set sections = null where id = '${Q}'`)   // (the simplify pass 2026-11-02, a deliberate change) the opens above save OM-10008's layout; the base has none
    if (D) sql(`delete from task_assignees where task_id in (select id from lead_tasks where quote_id = '${D}'); delete from lead_tasks where quote_id = '${D}'`)
    if (D) sql(`delete from quote_item_comments where quote_id = '${D}'; delete from quote_versions where quote_id = '${D}'; delete from quote_payments where quote_id = '${D}'; delete from quote_files where quote_id = '${D}'; delete from quote_items where quote_id = '${D}'; delete from quotes where id = '${D}'`)
    for (const id of sql(`select id from quotes where lead_id = '${LEAD}'`).split('\n').filter(Boolean)) if (!quotesBefore.has(id)) sql(`delete from quote_items where quote_id = '${id}'; delete from quote_versions where quote_id = '${id}'; delete from quote_payments where quote_id = '${id}'; delete from quotes where id = '${id}'`)
    sql(`delete from quote_items where quote_id = '${Q}'; delete from lead_rooms where lead_id = '${LEAD}'`)
    execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${keepFile}"`)
    sql(`update leads set area_measures = nullif('${KEEP.lead[0]}', ''), area_sqft = nullif('${KEEP.lead[1]}', ''), area_rooms = ${KEEP.lead[2]}, updated_at = ${KEEP.lead[3]} where id = '${LEAD}'`)
    sql(`update quotes set amount_minor = ${KEEP.quote[0]}, updated_at = ${KEEP.quote[1]} where id = '${Q}'`)
    sql(`delete from lead_events where at >= ${START} and lead_id in ('${LEAD}'${PLEAD ? `, '${PLEAD}'` : ''})`)
    sql(`delete from notifications where created_at >= ${START} and lead_id = '${LEAD}'`)
    if (ELEAD && EKEEP) { sql(`delete from lead_rooms where lead_id = '${ELEAD}'`); sql(`update leads set area_sqft = nullif('${EKEEP.lead[0]}', ''), area_rooms = ${EKEEP.lead[1]}, updated_at = ${EKEEP.lead[2]} where id = '${ELEAD}'`); sql(`update quotes set sections = nullif('${EKEEP.sections.replace(/'/g, "''")}', ''), updated_at = ${EKEEP.upd} where id = '${EQ}'`); sql(`delete from lead_events where at >= ${START} and lead_id = '${ELEAD}'`) }
    if (PLEAD && PKEEP) { sql(`delete from lead_rooms where id = 'uq-b2-room'`); sql(`update leads set area_sqft = nullif('${PKEEP[0]}', ''), area_rooms = ${PKEEP[1]}, updated_at = ${PKEEP[2]} where id = '${PLEAD}'`) }
    sql(`update members set is_you = (id = '${KEEP.you}')`)
    fs.rmSync(keepFile, { force: true })
    /* (the wave B landing) what the probe seeded for a base without R192 goes again */
    if (SEED) {
      sql(`delete from lead_rooms where id in (${SEED.rooms.map((r) => `'${r}'`).join(', ')})`)
      for (const name of SEED.lines) sql(`update quote_items set qty_ref = null where quote_id = '${Q}' and name = '${name.replace(/'/g, "''")}'`)
      sql(`update leads set area_sqft = nullif('${SEED.was[0]}', ''), area_rooms = ${SEED.was[1]} where id = '${LEAD}'`)
    }
    ok(sql(`select count(*) from stage_logs`) === KEEP.stages && sql(`select group_concat(stage) from (select stage from leads order by id)`) === KEEP.leads, 'the DB as found: stages and stage logs')
    ok(sql(`select count(*) from lead_rooms where lead_id = '${LEAD}'`) === (SEED ? '0' : '6') && one(`select coalesce(area_sqft, '') from leads where id = '${LEAD}'`) === (SEED ? SEED.was[0] : KEEP.lead[1]), 'the DB as found: Vivien Lee’s rooms and Area size')
    await browser.close()
    console.log(`\n${pass} ok · ${fail} fail`)
    process.exit(fail ? 1 : 0)
  }
})()
