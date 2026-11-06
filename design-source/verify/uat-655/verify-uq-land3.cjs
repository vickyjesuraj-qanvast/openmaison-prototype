// UAT round 2026-11-01 · wave B's landing (2026-11-02) — where B34 (a line that holds lines: parts and sub-lines) meets B2 (the home's areas,
// kept on the lead). The two packages never saw each other; each block asserts the rule where they meet:
//  · Break into parts on a line whose quantity follows the areas: the line keeps its link and its first part takes the same one (REG-4039).
//  · a part follows an area; its built-up line settles to its parts in the same write; the snackbar and Activity count it once (REG-4038).
//  · "=" in a part's own Qty cell (floor tiles = the floor); its line settles.
//  · a built-up line's own Qty linked: the total stays its parts', never multiplied (row 419).
//  · a sub-line linked: it counts in its section and the quote, never in its parent's amount.
//  · "Used by n lines" counts a built-up line and its parts once; its filter shows parts and sub-lines under their line.
//  · the phone: a part's sheet offers "From the home's areas" under "A part · never printed".
//  · the client never receives a link, a part or the areas: /confirm/<token>, /quote/<token>, /sign/<token> and its quote.
//  · the Price book: a built-up line saved to My Items keeps its parts and drops their links (a Price book item has no home).
//  · a revision: a quote past Draft keeps its figures; Revise follows; the part and its line are marked "from the areas"; the print marks the line.
// Run against `next start` on a scratch copy of the demo DB (migrated to 0119) — never local.db. On a base without repair R192 it seeds Vivien
// Lee's rooms and OM-10008's three links as R192 does. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3741 NODE_PATH=<repo>/node_modules node verify-uq-land3.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'land3')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3741'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const json = (q) => { const o = execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return o ? JSON.parse(o) : [] }
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (c, n, more) => { if (c) { pass++; console.log('  ✓', n) } else { fail++; console.log('  ✗', n, more ?? '') } }
const step = async (n, fn) => { console.log(`— ${n}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e.message).split('\n')[0]) } }
const until = async (q, t, ms = 9000) => { const s = Date.now(); let v = one(q); while (!t(v) && Date.now() - s < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }

/* every row this probe touches, whole — put back column by column (B34's pattern) */
const BK = []
const backup = (table, where, key = 'id') => { const t = `uqland3_bk_${BK.length}`; sql(`drop table if exists ${t}; create table ${t} as select * from ${table} where ${where}`); BK.push({ t, table, where, key }) }
const restoreAll = () => {
  for (const { t, table, where, key } of BK.slice().reverse()) {
    const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('${table}')`)
    sql(`delete from ${table} where (${where}) and ${key} not in (select ${key} from ${t})`)
    sql(`update ${table} set (${cols}) = (select ${cols} from ${t} where ${t}.${key} = ${table}.${key}) where ${key} in (select ${key} from ${t}); insert or ignore into ${table} select * from ${t}; drop table ${t}`)
  }
}

/* the demo's records, read by name: Vivien Lee's home and her quote OM-10008 */
const Q = one(`select id from quotes where number = 'OM-10008' and deleted_at is null`)
const LEAD = one(`select lead_id from quotes where id = '${Q}'`)
const line = (name) => one(`select id from quote_items where quote_id = '${Q}' and name = '${name}' and kind = 'item'`)
const VINYL = line('Vinyl flooring, supply and install'), PAINT = line('Painting, whole unit'), SCREED = line('Cement screeding and waterproofing'), TILES = line('Bathroom tiles, supply and install')
const parts = (id) => json(`select id, name, qty, unit, cost_minor, markup_minor, qty_ref from quote_items where parent_id = '${id}' and kind = 'part' order by position`)
const fig = (id) => json(`select qty, cost_minor, markup_minor, qty_ref, markup_from from quote_items where id = '${id}'`)[0]
const partsTotal = (id) => parts(id).reduce((s, p) => s + Math.round(p.qty * (p.cost_minor + p.markup_minor)), 0)

;(async () => {
  if (!Q || !LEAD || !VINYL || !PAINT || !SCREED || !TILES) { console.error('OM-10008 and its lines are needed'); process.exit(2) }
  if (!sql(`select name from pragma_table_info('quote_items') where name = 'qty_ref'`)) { console.error('The DB needs migration 0119'); process.exit(2) }
  const START = Math.floor(Date.now() / 1000) - 5
  const YOU = one(`select id from members where is_you = 1`)
  const STAGES = [sql(`select count(*) from stage_logs`), sql(`select group_concat(stage) from (select stage from leads order by id)`)]
  const FP = () => sql(`select count(*) || ':' || coalesce(group_concat(x, ','), '') from (select id || '|' || kind || '|' || qty || '|' || coalesce(qty_ref, '') || '|' || cost_minor || '|' || markup_minor as x from quote_items where quote_id = '${Q}' order by id)`) + '#' + sql(`select count(*) || ':' || coalesce(sum(floor_m2), 0) from lead_rooms where lead_id = '${LEAD}'`) + '#' + sql(`select status || version || amount_minor from quotes where id = '${Q}'`) + '#' + sql(`select count(*) from price_book_items`)
  const FP0 = FP()
  backup('quotes', `id = '${Q}'`); backup('quote_items', `quote_id = '${Q}'`); backup('quote_versions', `quote_id = '${Q}'`); backup('quote_payments', `quote_id = '${Q}'`)
  backup('leads', `id = '${LEAD}'`); backup('lead_rooms', `lead_id = '${LEAD}'`); backup('price_book_items', `1 = 1`); backup('price_book_changes', `1 = 1`)
  /* R192's seed, when the base has none (the regression's curated base): the same rooms and links as the repair */
  if (one(`select count(*) from lead_rooms where lead_id = '${LEAD}'`) === '0') {
    const at = Number(one(`select created_at from quotes where id = '${Q}'`)) + 60
    const ROOMS = [['living', 'Living and dining', 430, 520], ['kitchen', 'Kitchen', 100, 259], ['master', 'Master bedroom', 360, 380], ['bed2', 'Bedroom 2', 242, 300], ['common-bath', 'Common bathroom', 45, 175], ['master-bath', 'Master bathroom', 50, 166]]
    const rid = (k) => `uq-land3-${k}`
    sql(ROOMS.map(([k, name, floor, wall], i) => `insert into lead_rooms (id, lead_id, position, name, level, floor_m2, wall_m2, extra_json, created_at, updated_at) values ('${rid(k)}', '${LEAD}', ${i}, '${name}', null, ${floor / 10.764}, ${wall / 10.764}, null, ${at}, ${at});`).join(' '))
    const both = (k) => [{ room: rid(k), m: 'floor' }, { room: rid(k), m: 'wall' }]
    for (const [id, parts] of [[VINYL, [{ room: rid('living'), m: 'floor' }, { room: rid('master'), m: 'floor' }, { room: rid('bed2'), m: 'floor' }]], [TILES, [...both('common-bath'), ...both('master-bath')]], [line('Hacking of existing floor and wall tiles'), [...both('kitchen'), ...both('common-bath'), ...both('master-bath')]]])
      sql(`update quote_items set qty_ref = '${JSON.stringify({ parts, factor: 1, unit: 'ft2' })}' where id = '${id}'`)
    sql(`update leads set area_rooms = 6, area_sqft = 1227 where id = '${LEAD}'`)
  }
  const room = (name) => one(`select id from lead_rooms where lead_id = '${LEAD}' and name = '${name}'`)
  const MBATH = room('Master bathroom')
  sql(`update quotes set status = 'Draft' where id = '${Q}'`)   // a draft follows its areas
  sql(`update members set is_you = (id = 'dane')`)
  const browser = await chromium.launch()
  const errors = []
  const desk = await browser.newPage({ viewport: { width: 1440, height: 1024 } }); desk.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  const settle = async (p, ms = 700) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
  const shot = (p, n, o = {}) => p.screenshot({ path: path.join(dir, `${n}.png`), ...o }).catch(() => {})
  const row = (p, id) => p.locator(`[role="row"][data-item-id="${id}"]`)
  /* (the pending calls build 2026-11-03, a deliberate change — card c02-r178) a line's saves sit under ⋮ › Price book, Break into parts under ⋮ › Add item */
  const kebab = async (p, id, words) => { const r = row(p, id); await r.scrollIntoViewIfNeeded(); await r.hover(); await r.locator('button[aria-label^="More options for"]').click(); await p.waitForTimeout(250)
    const via = /Save to Price book|Save as a new item|Save as a personal item|Update the item/.test(words) ? /^Price book/ : /Break into parts|Add section/.test(words) ? /^Add item$/ : null
    if (via) { await p.getByRole('menuitem', { name: via }).first().click(); await p.waitForTimeout(250) }
    await p.locator('[role="menuitem"]', { hasText: words }).first().click() }
  const plus = async (p, id, words) => { const r = row(p, id); await r.scrollIntoViewIfNeeded(); await r.hover(); await r.locator('button[aria-label^="Add items near"]').click(); await p.waitForTimeout(250); await p.locator('[role="menuitem"]', { hasText: words }).first().click() }
  /* (Dane's Measurements round 2026-11-06, a deliberate change — items 7 · 46) one column per measure, in the unit picked in Table settings' Area unit
     preference (per browser; m² until picked): a box named "… in ft²" is reached by picking ft² there first, as a member does */
  const unitFor = async (p, label) => {
    const u = label.match(/ in (m²|ft²|mm²)$/)?.[1]
    if (!u || await p.locator(`[data-testid="areas-table"] input[aria-label="${label}"]`).count()) return
    await p.getByTestId('areas-columns').click(); const d = p.getByRole('dialog', { name: 'Table settings' }); await d.waitFor({ timeout: 5000 })
    await d.getByTestId('areas-unit').getByText(u, { exact: true }).click(); await p.waitForTimeout(300)
    await d.getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(500)
  }
  const typeCell = async (p, label, v) => { await unitFor(p, label); const c = p.locator(`[data-testid="areas-table"] input[aria-label="${label}"]`); await c.scrollIntoViewIfNeeded(); await c.click(); await p.waitForTimeout(150); await c.fill(v); await c.press('Tab'); await p.waitForTimeout(400) }
  const link = async (p, id, words) => {
    const c = row(p, id).locator('[data-testid="qty-cell"]'); await c.scrollIntoViewIfNeeded(); await c.click(); await p.waitForTimeout(150)
    await c.fill('='); await p.waitForTimeout(300); await p.keyboard.type(words); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await p.keyboard.press('Enter'); await p.waitForTimeout(600)
  }
  const snacks = async (p) => (await p.locator('[data-om-snackbar] > *').allInnerTexts().catch(() => [])).join(' / ')
  /* (the simplify pass 2026-11-02, a deliberate change) a quote with lines and no saved layout opens with Home & areas folded to its line (REG-4560): opened as a member does,
     so the rooms' table and its Used by are on the page as before */
  const open = async (p) => { await p.goto(`${BASE}/quotes/${Q}`); await settle(p, 1200); const t = p.locator('#section-areas button[aria-controls="section-areas-body"]').first(); if ((await t.getAttribute('aria-expanded').catch(() => 'true')) === 'false') { await t.click(); await settle(p, 600) } }
  let PART = '', SUB = ''
  try {
    await step('Break into parts on a linked line: the line keeps its link, its first part takes the same one', async () => {
      await open(desk)
      const before = fig(VINYL)
      await kebab(desk, VINYL, 'Break into parts'); await settle(desk, 1200); await desk.keyboard.press('Escape')
      const ps = parts(VINYL)
      ok(ps.length === 1 && !!before.qty_ref && ps[0].qty_ref === before.qty_ref && fig(VINYL).qty_ref === before.qty_ref, 'the line and its first part read the same areas', JSON.stringify(ps.map((x) => !!x.qty_ref)))
      ok(partsTotal(VINYL) === Math.round(before.qty * (before.cost_minor + before.markup_minor)), 'the total is what it was')
      await row(desk, VINYL).scrollIntoViewIfNeeded(); await shot(desk, 'break-linked-1440')
    })

    await step('A part follows the area; its line settles in the same write; the snackbar and Activity count it once', async () => {
      await typeCell(desk, 'Floor of Living and dining in ft²', '450')
      const q = await until(`select qty from quote_items where id = '${VINYL}'`, (v) => v === '1052.0')
      const p0 = parts(VINYL)[0]
      ok(q === '1052.0' && p0?.qty === 1052, `the line and its part both 1032 → 1052 (${q} / ${p0?.qty})`)
      const f = fig(VINYL)
      ok(f.cost_minor + f.markup_minor === Math.round(partsTotal(VINYL) / 1052) && f.markup_from === 'own', `the line's stored figures are its parts' ÷ its qty (${f.cost_minor} + ${f.markup_minor})`)
      await desk.waitForTimeout(500)
      const s = await snacks(desk)
      ok(/1 line moved here/.test(s) && !/2 lines/.test(s), 'the snackbar: "1 line moved here"', s.slice(0, 160))
      const act = json(`select detail from lead_events where lead_id = '${LEAD}' and kind = 'home_areas_changed' and at >= ${START} order by at desc limit 1`)[0]
      ok(!!act && JSON.parse(act.detail).areas.moved === 1, 'Activity counts it once too', act?.detail)
    })

    await step('"=" in a part’s own Qty cell (floor tiles = the floor)', async () => {
      await plus(desk, TILES, 'Add a part (build-up)'); await settle(desk, 1200)
      await desk.keyboard.type('Grout and spacers'); await desk.keyboard.press('Escape'); await settle(desk, 600)
      await until(`select count(*) from quote_items where parent_id = '${TILES}' and kind = 'part'`, (v) => v === '2')
      const ps = parts(TILES); PART = ps[1]?.id ?? ''
      ok(ps.length === 2 && !!ps[0].qty_ref && !ps[1].qty_ref, 'Add a part on a linked line: the carried part takes the link, the blank one none')
      sql(`update quote_items set cost_minor = 1200, markup_minor = 300 where id = '${PART}'`)
      await open(desk)
      await link(desk, PART, 'master bathroom fl')
      const got = await until(`select qty || '|' || (qty_ref is not null) from quote_items where id = '${PART}'`, (v) => v.endsWith('|1'))
      ok(got === '50.0|1', `the part reads Master bathroom floor (${got})`)
      const f = fig(TILES)
      ok(f.cost_minor + f.markup_minor === Math.round(partsTotal(TILES) / f.qty), 'its line settled to its parts in the same write')
      await row(desk, PART).scrollIntoViewIfNeeded(); await row(desk, PART).getByTestId('qty-link').hover(); await desk.waitForTimeout(600)
      ok(/Master bathroom floor — follows the home’s areas/.test(await desk.locator('[role="tooltip"]').last().innerText().catch(() => '')), 'its link mark says what it reads')
      await shot(desk, 'part-linked-1440')
    })

    await step('A built-up line’s own Qty linked: the total stays its parts’, never multiplied (row 419)', async () => {
      await kebab(desk, PAINT, 'Break into parts'); await settle(desk, 1200); await desk.keyboard.press('Escape'); await settle(desk, 500)
      const t0 = partsTotal(PAINT)
      await link(desk, PAINT, 'kitchen wa')
      const q = await until(`select qty from quote_items where id = '${PAINT}'`, (v) => v === '259.0')
      ok(q === '259.0' && partsTotal(PAINT) === t0, `the line's qty follows Kitchen wall (${q}), its part stays`)
      ok((await row(desk, PAINT).locator('[data-col="total"]').innerText()).includes((t0 / 100).toLocaleString('en-SG', { minimumFractionDigits: 2 })), 'the total is still its parts’ total')
      await typeCell(desk, 'Wall of Kitchen in ft²', '270'); await settle(desk, 800)
      ok(Number(one(`select qty from quote_items where id = '${PAINT}'`)) === 270 && partsTotal(PAINT) === t0, 'the area moves the line’s qty to 270 — the total stays')
      await row(desk, PAINT).scrollIntoViewIfNeeded(); await shot(desk, 'built-up-linked-1440')
    })

    await step('A sub-line linked: it counts in its section and the quote, never in its parent’s amount', async () => {
      const parentTotal = await row(desk, SCREED).locator('[data-col="total"]').innerText()
      const amount0 = Number(one(`select amount_minor from quotes where id = '${Q}'`))
      await plus(desk, SCREED, 'Add a line under this one'); await settle(desk, 1200)
      await desk.keyboard.type('Waterproof membrane, master bath'); await desk.keyboard.press('Escape'); await settle(desk, 700)
      SUB = one(`select id from quote_items where parent_id = '${SCREED}' and kind = 'item' order by created_at desc limit 1`)
      sql(`update quote_items set cost_minor = 800, markup_minor = 200, unit = 'sqft' where id = '${SUB}'`)
      await open(desk)
      await link(desk, SUB, 'master bathroom fl')
      ok(await until(`select qty || '|' || (qty_ref is not null) from quote_items where id = '${SUB}'`, (v) => v === '50.0|1') === '50.0|1', 'the sub-line reads Master bathroom floor (50 sqft)')
      ok((await row(desk, SCREED).locator('[data-col="total"]').innerText()) === parentTotal, 'its parent’s amount is unchanged')
      ok(Number(await until(`select amount_minor from quotes where id = '${Q}'`, (v) => Number(v) > amount0)) > amount0, 'the quote’s total takes it')
      await typeCell(desk, 'Floor of Master bathroom in ft²', '60'); await settle(desk, 800)
      ok(Number(one(`select qty from quote_items where id = '${SUB}'`)) === 60 && Number(one(`select qty from quote_items where id = '${PART}'`)) === 60, 'Master bathroom floor 50 → 60: the sub-line and the part both follow')
      ok((await row(desk, SCREED).locator('[data-col="total"]').innerText()) === parentTotal, '…the parent’s amount still unchanged')
      ok(/3 lines moved here/.test(await snacks(desk)), 'the snackbar counts lines — the tiles and their two parts once, Hacking, the sub-line')
      await row(desk, SCREED).scrollIntoViewIfNeeded(); await shot(desk, 'sub-line-linked-1440')
    })

    await step('"Used by n lines" and its filter: parts and sub-lines under their line, counted once', async () => {
      const r = desk.locator(`[data-testid="areas-row"][data-room-id="${MBATH}"]`)
      await r.scrollIntoViewIfNeeded()
      ok(/^3 lines$/.test((await r.getByTestId('areas-used').innerText()).trim()), '"Used by 3 lines" — Bathroom tiles (with its two parts), Hacking, the sub-line')
      await r.getByTestId('areas-used').click(); await settle(desk, 900)
      const shown = await desk.locator('[role="table"][aria-label="Quote items"] [role="row"][data-item-id]').evaluateAll((rs) => rs.map((x) => x.getAttribute('data-item-id')))
      ok(shown.includes(PART) && shown.indexOf(TILES) >= 0 && shown.indexOf(TILES) < shown.indexOf(PART), 'the tiles’ part shows under its line')
      ok(shown.includes(SUB) && shown.indexOf(SCREED) >= 0 && shown.indexOf(SCREED) < shown.indexOf(SUB), 'the sub-line shows under its line')
      await desk.locator('#section-items').scrollIntoViewIfNeeded(); await shot(desk, 'used-by-filter-1440')
    })

    await step('The phone: a part’s sheet offers the home’s areas', async () => {
      const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`390: ${e.message}`))
      await p.goto(`${BASE}/quotes/${Q}?edit=items`); await settle(p, 1500)
      const partBtn = p.locator(`[data-item-id="${PART}"]`).first()
      ok(await partBtn.count() > 0, 'the tiles’ part is inside its line’s card')
      await partBtn.scrollIntoViewIfNeeded(); await partBtn.click(); await settle(p, 800)
      ok(await p.getByTestId('sheet-areas').count() === 1 && /A part · never printed/i.test(await p.getByTestId('sheet-client').innerText().catch(() => '')), 'its sheet: "From the home’s areas" under "A part · never printed"')
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll at 390')
      await shot(p, 'part-sheet-390'); await c.close()
    })

    await step('The Price book: a built-up line saved to My Items keeps its parts, never their links', async () => {
      const before = new Set(json(`select id from price_book_items`).map((x) => x.id))
      await open(desk)
      await kebab(desk, TILES, 'Save to Price book'); await settle(desk, 900)
      const dlg = desk.getByRole('dialog')
      if (await dlg.count()) { const b = dlg.getByRole('button', { name: /^Save/ }).last(); if (await b.count()) { await b.click(); await settle(desk, 1200) } }
      const made = json(`select id, lines_json from price_book_items`).filter((x) => !before.has(x.id))
      const rooms = json(`select id from lead_rooms where lead_id = '${LEAD}'`).map((x) => x.id)
      ok(made.length === 1 && /"partLines"/.test(made[0].lines_json ?? ''), 'the item keeps its parts')
      ok(made.length === 1 && !/qtyRef|qty_ref|"m":"floor"|"m":"wall"/.test(made[0].lines_json ?? '') && !rooms.some((r) => (made[0].lines_json ?? '').includes(r)), 'no link to the home rides with it')
    })

    await step('The client never receives a link, a part or the areas', async () => {
      const vt = `uq-land3-${Date.now()}`
      sql(`update quotes set status = 'Approved', view_token = '${vt}' where id = '${Q}'`)
      const partNames = ['Grout and spacers']
      const rooms = json(`select id from lead_rooms where lead_id = '${LEAD}'`).map((x) => x.id)
      for (const url of [`/confirm/${one(`select coalesce(confirm_token, id) from quotes where id = '${Q}'`)}`, `/quote/${vt}`]) {
        const r = await desk.request.get(`${BASE}${url}`); const html = await r.text()
        const leaks = [/qty_?[Rr]ef/.test(html) && 'qtyRef', /lead_rooms|areaMeasures|area_measures/.test(html) && 'areas', rooms.some((id) => html.includes(id)) && 'room id', partNames.some((n) => html.includes(n)) && 'a part’s name'].filter(Boolean)
        ok(r.ok() && leaks.length === 0, `${url.split('/')[1]}: nothing of the key or the parts in its HTML`, leaks.join(', '))
      }
      /* the signing page and its quote: a contract's quote given a part and a link for the read, then taken back */
      const C = one(`select c.id from contracts c join quotes q on q.id = c.from_quote_id where c.deleted_at is null and c.status = 'Signed' order by c.created_at limit 1`)
      const Q4 = one(`select from_quote_id from contracts where id = '${C}'`), L4 = one(`select lead_id from quotes where id = '${Q4}'`)
      const host = one(`select id from quote_items where quote_id = '${Q4}' and kind = 'item' order by position limit 1`)
      const was = one(`select coalesce(qty_ref, '') from quote_items where id = '${host}'`), now = Math.floor(Date.now() / 1000)
      try {
        sql(`insert into lead_rooms (id, lead_id, position, name, floor_m2, wall_m2, created_at, updated_at) values ('uq-land3-room', '${L4}', 99, 'Zz probe room', 10, 20, ${now}, ${now})`)
        sql(`insert into quote_items (id, quote_id, parent_id, kind, position, name, qty, unit, cost_minor, markup_minor, discount_pct, gst_pct, status, visibility, collapsed, created_at, updated_at, qty_ref) select 'uq-land3-part', quote_id, id, 'part', 0, 'Zz probe part', 3, 'sqft', 100, 50, 0, gst_pct, status, 'visible', 0, created_at, updated_at, '{"parts":[{"room":"uq-land3-room","m":"floor"}],"factor":1,"unit":"ft2"}' from quote_items where id = '${host}'`)
        sql(`update quote_items set qty_ref = '{"parts":[{"room":"uq-land3-room","m":"floor"}],"factor":1,"unit":"ft2"}' where id = '${host}'`)
        const tok = one(`select coalesce(sign_token, id) from contracts where id = '${C}'`)
        for (const url of [`/sign/${tok}/quote`, `/sign/${tok}`]) {
          const r = await desk.request.get(`${BASE}${url}`); const html = await r.text()
          const leaks = [/qty_?[Rr]ef/.test(html) && 'qtyRef', html.includes('uq-land3-room') && 'room id', html.includes('Zz probe') && 'a part’s or a room’s name'].filter(Boolean)
          ok(r.status() < 500 && leaks.length === 0, `${url.replace(tok, '<token>')}: nothing of the key or the parts in its HTML`, leaks.join(', '))
        }
      } finally {
        sql(`delete from quote_items where id = 'uq-land3-part'; update quote_items set qty_ref = nullif('${was.replace(/'/g, "''")}', '') where id = '${host}'; delete from lead_rooms where id = 'uq-land3-room'`)
      }
    })

    await step('A revision: Revise follows the areas, marks the part and its line "from the areas", the print marks the line', async () => {
      await open(desk)
      await typeCell(desk, 'Floor of Master bathroom in ft²', '70'); await settle(desk, 900)
      ok(one(`select qty from quote_items where id = '${PART}'`) === '60.0', 'an Approved quote keeps its figures (the part at 60)')
      await desk.locator('button[aria-label="More options"]').first().click(); await desk.getByRole('menuitem', { name: /^Revise/ }).click(); await settle(desk, 400)
      await desk.getByTestId('revise-confirm').click()
      const v = await until(`select qty from quote_items where id = '${PART}'`, (x) => x === '70.0')
      ok(v === '70.0' && one(`select version || status from quotes where id = '${Q}'`) === '2Draft', 'its revision is a Draft and takes the part to 70')
      const f = fig(TILES)
      ok(f.cost_minor + f.markup_minor === Math.round(partsTotal(TILES) / f.qty), 'the line settled to its parts in the same write')
      await settle(desk, 1500)
      const tip = async (id) => { const t = row(desk, id).locator('[data-testid="line-change"] > *').first(); await row(desk, id).scrollIntoViewIfNeeded(); await desk.waitForTimeout(400); if (!(await t.count())) return ''; await t.hover(); await desk.waitForTimeout(700); return desk.locator('[role="tooltip"]').last().innerText().catch(() => '') }
      ok(/Qty 60 → 70 sqft from the areas/.test(await tip(PART)), 'the part is marked in the grid: "Qty 60 → 70 sqft from the areas"')
      const lt = await tip(TILES)
      ok(/Qty 446 → 456 sqft from the areas/.test(lt) && /S\$[\d,.]+ → S\$[\d,.]+/.test(lt), 'its line is marked: its quantity "from the areas" and its total', lt)
      await shot(desk, 'revision-1440')
      await desk.goto(`${BASE}/quotes/${Q}/preview`); await settle(desk, 2000)
      const tr = desk.locator('tr', { hasText: 'Bathroom tiles, supply and install' }).first()
      ok(await tr.count() === 1 && /446 sqft\s*456 sqft/.test(await tr.innerText()), 'the print marks the line (its old quantity struck beside the new); its parts never print')
      ok(await desk.locator('tr', { hasText: 'Grout and spacers' }).count() === 0, '…no part on the paper')
      await tr.scrollIntoViewIfNeeded(); await shot(desk, 'revision-print-1440')
    })

    ok(errors.length === 0, 'no page errors', errors.join(' / '))
  } finally {
    await browser.close()
    restoreAll()
    sql(`delete from lead_events where at >= ${START} and lead_id = '${LEAD}'`)
    sql(`delete from notifications where created_at >= ${START} and lead_id = '${LEAD}'`)
    sql(`update members set is_you = (id = '${YOU}')`)
    ok(sql(`select count(*) from stage_logs`) === STAGES[0] && sql(`select group_concat(stage) from (select stage from leads order by id)`) === STAGES[1], 'the DB as found: stages and stage logs')
    ok(FP() === FP0, 'the DB as found: OM-10008’s lines, Vivien Lee’s rooms, the quote, the Price book')
    console.log(`\n${pass} ok · ${fail} fail`)
    process.exit(fail ? 1 : 0)
  }
})()
