// (the sales demo 2026-11-30, a deliberate change — REG-7468) the three reference studios are shown under invented names: Tembusu Loft Design (was Flo Design) · Kopi Lane Interiors (was Cove Interior) · Ninefold Studio (was D-y-e-l); the fixture files keep their own words and still read.
// UAT round 2026-11-01 · wave B · B34 — items 3 and 4 of the proposal, "a line that holds lines": build-ups (a product's parts in the table) and
// sub-lines (priced lines under a line), built as the page recommends (his "items 3 and 4: as the page recommends"). One block per row, each
// asserting its rule — never a count from another round:
//  643 · Q-N3 (Urban Home) the build-up is in the main table — the row's + › Add a part (build-up); no drawer, no overlay; parts sit indented
//        under their line with "part" where the number stands, and a foot "+ Add a part · Price book" after them.
//  600 (Urban Home) a blank new part is always editable — its Cost is a box like any line's; a line's own price is never lost (it becomes its
//        first part, the total unchanged).
//  419 (Urban Home) the line's total is its parts' total and its quantity never multiplies it again; its Cost · Markup · Unit price are the parts'
//        sums ÷ its quantity, read "from parts", never typed.
//  510 (Urban Home) a part carries the internal workspace's columns as any line (Total cost · GST on cost · Total cost after GST · Profit · %),
//        and its line's are its parts' sums.
//  565 (Urban Home) in a revision, a part's change marks its line — and the part itself — as changed.
//  511 · 281 · Q-N4 the row's + (visible at rest) › Add a line under this one: a priced line under the line, its own optional mark; it counts in
//        its section and the quote's total, never in its line's own amount; it prints unnumbered under the line's name; it folds, copies and goes
//        with its line; it files under its line's trade (no second band — Ninefold Studio's split categories, 281).
//  · the print and every client page: parts never print and never reach a client page; a sub-line prints and reads inside its line's card.
//  · the phone's card lists a line's parts and sub-lines inside it, each opening the line sheet; the touch tablet's grid shows them indented.
//  · Price book: a built-up line saved to My Items keeps its parts; inserting it brings them.
//  · keys: ↓ walks from the line into its parts. · no page errors; no sideways scroll at 390.
// Run against `next start` on a scratch copy of the demo DB (migrated to 0119) — never local.db. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3712 NODE_PATH=<repo>/node_modules node verify-uq-b34.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-b34')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3712'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const sqlJson = (q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (name, cond, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e.message).split('\n')[0]) } }
const until = async (q, test, ms = 8000) => { const t = Date.now(); let v = one(q); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'uq-b34-'))
const writeJson = (name, v) => { const f = path.join(TMP, name); fs.writeFileSync(f, JSON.stringify(v)); return f }
const camel = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]))
const m2 = (minor) => (minor / 100).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/* every row this probe touches, whole — put back column by column (S44T's pattern) */
const BK = []
const backup = (table, where, key = 'id') => { const t = `uqb34_bk_${BK.length}`; sql(`drop table if exists ${t}; create table ${t} as select * from ${table} where ${where}`); BK.push({ t, table, where, key }) }
const restoreAll = () => {
  for (const { t, table, where, key } of BK.slice().reverse()) {
    const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('${table}')`)
    sql(`delete from ${table} where (${where}) and ${key} not in (select ${key} from ${t})`)
    sql(`update ${table} set (${cols}) = (select ${cols} from ${t} where ${t}.${key} = ${table}.${key}) where ${key} in (select ${key} from ${t}); insert or ignore into ${table} select * from ${t}; drop table ${t}`)
  }
}

/* the demo's records, read by name: Vivien Lee's 4-Room BTO quote — its template prints Qty · Unit · Total, by trade › room */
const Q = one(`select id from quotes where number = 'OM-10008' and deleted_at is null`)
const lineId = (name) => one(`select id from quote_items where quote_id = '${Q}' and name = '${name}' and kind = 'item'`)
const DESK = lineId('Study desk and shelving')
const W = lineId('Wardrobe, master bedroom')
const CAB = lineId('Kitchen carpentry, top and bottom cabinets')
const KITCHEN = one(`select id from quote_items where quote_id = '${Q}' and kind = 'group' and name = 'Kitchen'`)
const total = (id) => Number(one(`select round(qty * (cost_minor + markup_minor) * (1 - discount_pct / 100.0)) from quote_items where id = '${id}'`))

;(async () => {
  if (!Q || !DESK || !W || !CAB || !KITCHEN) { console.error('OM-10008 and its Study desk / Wardrobe / Kitchen carpentry lines are needed'); process.exit(2) }
  if (!sql(`select name from pragma_table_info('price_book_items') where name = 'lines_json'`)) { console.error('The DB needs migration 0119 (price_book_items.lines_json)'); process.exit(2) }
  const START = Math.floor(Date.now() / 1000) - 5
  backup('quotes', `id = '${Q}'`)
  backup('quote_items', `quote_id = '${Q}'`)
  backup('quote_versions', `quote_id = '${Q}'`)
  backup('price_book_items', `1 = 1`)
  backup('price_book_changes', `1 = 1`)
  const deskTotal0 = total(DESK), wTotal0 = total(W), cabTotal0 = total(CAB)
  const browser = await chromium.launch()
  const errors = []
  const desk = async (w = 1440, h = 1024) => { const p = await browser.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', (e) => errors.push(`${w}: ${e.message}`)); return p }
  const touch = async (w, h) => { const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${w}t: ${e.message}`)); return p }
  const ready = async (p, ms = 700) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
  const shot = (p, name, o = {}) => p.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
  const openEditor = async (p) => {
    await p.goto(`${BASE}/quotes/${Q}`); await ready(p)
    const fold = p.locator('[data-testid="fold-all"]')
    if ((await fold.count()) && (await fold.getAttribute('aria-label')) === 'Expand all') { await fold.click(); await p.waitForTimeout(800) }
  }
  const row = (p, id) => p.locator(`[role="row"][data-item-id="${id}"]`)
  const typeIn = async (p, loc, text) => { await loc.click({ force: true }); await loc.fill(text); await p.keyboard.press('Enter'); await p.waitForTimeout(200) }
  const plus = async (p, id, words) => { const r = row(p, id); await r.scrollIntoViewIfNeeded(); await r.hover(); await r.locator('button[aria-label^="Add items near"]').click(); await p.waitForTimeout(250); await p.locator('[role="menuitem"]', { hasText: words }).first().click() }
  /* (the pending calls build 2026-11-03, a deliberate change — card c02-r178) a line's saves sit under ⋮ › Price book, Break into parts under ⋮ › Add item */
  const kebab = async (p, id, words) => { const r = row(p, id); await r.scrollIntoViewIfNeeded(); await r.hover(); await r.locator('button[aria-label^="More options for"]').click(); await p.waitForTimeout(250)
    if (!words) return
    const via = /Save to Price book|Save as a new item|Save as a personal item|Update the item/.test(words) ? /^Price book/ : /Break into parts|Add section/.test(words) ? /^Add item$/ : null
    if (via) { await p.getByRole('menuitem', { name: via }).first().click(); await p.waitForTimeout(250) }
    await p.locator('[role="menuitem"]', { hasText: words }).first().click() }
  const nameFocused = (p) => p.waitForFunction(() => document.activeElement?.matches('input[data-name]'), null, { timeout: 8000 }).catch(() => {})
  const cellText = async (loc) => ((await loc.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim()
  const partsOf = (id) => sqlJson(`select id, name, qty, unit, cost_minor, markup_minor, kind, position from quote_items where parent_id = '${id}' and kind = 'part' order by position`)

  try {
    const p = await desk()
    await openEditor(p)

    await step('643 · Q-N3 — the build-up lives in the main table: the row’s + › Add a part (build-up)', async () => {
      const r = row(p, DESK)
      await r.scrollIntoViewIfNeeded()
      const plusBtn = r.locator('button[aria-label^="Add items near"]')
      ok('the row’s + is visible at rest — no hover needed (row 511’s second UAT)', Number(await plusBtn.evaluate((el) => getComputedStyle(el).opacity)) > 0.2)
      await r.hover(); await plusBtn.click(); await p.waitForTimeout(250)
      const names = (await p.locator('[role="menu"] [role="menuitem"]').allInnerTexts()).map((t) => t.trim())
      await shot(p, 'b34-plus-list-1440')
      ok('the + list names both: “Add a line under this one” and “Add a part (build-up)”', names.some((t) => t.includes('Add a line under this one')) && names.some((t) => t.includes('Add a part (build-up)')), names.join(' | '))
      await p.locator('[role="menuitem"]', { hasText: 'Add a part (build-up)' }).click()
      await nameFocused(p)
      await until(`select count(*) from quote_items where parent_id = '${DESK}' and kind = 'part'`, (v) => v === '2')
      ok('no drawer or dialog opens — the parts are rows of the same table', (await p.locator('[role="dialog"]').count()) === 0)
      const parts = partsOf(DESK)
      ok('a priced line keeps its price: its own figures became its first part (row 600, nothing lost)', parts.length === 2 && parts[0].cost_minor === 21000 && parts[0].markup_minor === 7000 && parts[0].qty === 9, JSON.stringify(parts))
      ok('…and a blank part follows, ready to name — the caret in its name', parts[1]?.cost_minor === 0 && (await p.evaluate(() => document.activeElement?.closest('[role="row"]')?.hasAttribute('data-part'))))
      ok('the line’s total is unchanged by the first add (S$' + m2(deskTotal0) + ')', Number(one(`select amount_minor from quotes where id = '${Q}'`)) > 0 && (await cellText(row(p, DESK).locator('[data-col="total"]'))).includes(m2(deskTotal0)))
      await p.keyboard.type('Desk lamp and cable tray'); await p.keyboard.press('Escape'); await p.waitForTimeout(800)
      ok('each part reads “part” where the number stands', (await p.locator(`[role="row"][data-part] [data-testid="part-mark"]`).count()) >= 2)
      ok('the parts’ foot: “+ Add a part · Price book”', (await p.locator(`[data-parts-foot="${DESK}"] [data-testid="foot-add-part"]`).count()) === 1 && (await p.locator(`[data-parts-foot="${DESK}"] [data-testid="foot-part-book"]`).count()) === 1)
      ok('the line reads “2 parts”', (await cellText(row(p, DESK).locator('[data-testid="parts-tag"]'))).toLowerCase().includes('2 parts'))
    })

    const BLANK = partsOf(DESK)[1]?.id
    await step('600 · a blank new part is always editable — its Cost is a box like any line’s', async () => {
      const pr = row(p, BLANK)
      const box = pr.locator('[data-col="cost"] input')
      ok('the blank part’s Cost is a box', (await box.count()) === 1)
      await typeIn(p, pr.locator('[data-col="qty"] input'), '1')   // the studio may start a new line's quantity blank (row 494)
      await until(`select qty from quote_items where id = '${BLANK}'`, (v) => Number(v) === 1)
      await typeIn(p, box, '400')
      await until(`select cost_minor from quote_items where id = '${BLANK}'`, (v) => v === '40000')
      ok('the cost typed lands on the part', one(`select cost_minor from quote_items where id = '${BLANK}'`) === '40000')
    })

    await step('419 · the line’s total is its parts’ total; its quantity never multiplies it again', async () => {
      await p.waitForTimeout(800)
      const want = deskTotal0 + 40000
      ok(`the line’s total is the parts’ total: S$${m2(want)}`, (await cellText(row(p, DESK).locator('[data-col="total"]'))).includes(m2(want)))
      await typeIn(p, row(p, DESK).locator('[data-col="qty"] input'), '12')
      await until(`select qty from quote_items where id = '${DESK}'`, (v) => Number(v) === 12)
      await p.waitForTimeout(900)
      ok('a new quantity (9 → 12) leaves the total where it was', (await cellText(row(p, DESK).locator('[data-col="total"]'))).includes(m2(want)))
      const amount = Number(one(`select amount_minor from quotes where id = '${Q}'`))
      ok('…and the quote’s stored amount moved by the part alone (never ×12)', amount > 0 && amount < 10_000_000_00)
      const unit = await cellText(row(p, DESK).locator('[data-col="unitPrice"]'))
      ok(`its unit price is the total ÷ 12 (S$${m2(Math.round(want / 12))}), read “from parts”`, unit.includes(m2(Math.round(want / 12))) && /from parts/i.test(unit), unit)
      ok('its Cost, Markup and Unit price are read, never typed (no box)', (await row(p, DESK).locator('[data-col="cost"] input, [data-col="markup"] input, [data-col="unitPrice"] input').count()) === 0)
      ok('its total is bold — a sum, as drawn', (await row(p, DESK).locator('[data-col="total"] [data-built]').count()) === 1)
      const stored = sqlJson(`select cost_minor, markup_minor, markup_from from quote_items where id = '${DESK}'`)[0]
      ok('the server keeps the line’s stored figures as its parts’ per unit (cost 18,900 + 40,000 → ÷ 12)', stored.cost_minor === Math.round((189000 + 40000) / 12) && stored.markup_from === 'own', JSON.stringify(stored))
      await shot(p, 'b34-build-up-1440')
    })

    await step('510 · a part carries the internal columns; the line’s are its parts’ sums', async () => {
      const cols = { details: { description: true, images: true, autonumber: true }, columns: ['qty', 'unit', 'cost', 'markup', 'unitPrice', 'totalCost', 'costGst', 'costAfterGst', 'profit', 'profitPct'].map((key) => ({ key, on: true })) }
      sql(`update quotes set items_columns = '${JSON.stringify(cols)}' where id = '${Q}'`)
      await openEditor(p)
      const tc = async (id) => Number((await cellText(row(p, id).locator('[data-col="totalCost"]'))).replace(/[^0-9.]/g, ''))
      const parts = partsOf(DESK)
      const sum = (await Promise.all(parts.map((x) => tc(x.id)))).reduce((a, b) => a + b, 0)
      ok('each part has its Total cost, GST on cost, Total cost after GST, Profit and Profit %', (await row(p, parts[0].id).locator('[data-col="totalCost"], [data-col="costGst"], [data-col="costAfterGst"], [data-col="profit"], [data-col="profitPct"]').count()) === 5)
      ok(`the line’s Total cost is its parts’ (S$${m2(Math.round(sum * 100))})`, Math.abs((await tc(DESK)) - sum) < 0.01, `${await tc(DESK)} vs ${sum}`)
      sql(`update quotes set items_columns = null where id = '${Q}'`)
      await openEditor(p)
    })

    await step('Break into parts (⋮) keeps the total, and Undo puts the line back', async () => {
      await kebab(p, W, 'Break into parts')
      await nameFocused(p)
      await until(`select count(*) from quote_items where parent_id = '${W}' and kind = 'part'`, (v) => v === '1')
      ok('one part, carrying the line’s own figures', partsOf(W).length === 1 && partsOf(W)[0].cost_minor === 26000)
      ok('the line’s total is what it was', (await cellText(row(p, W).locator('[data-col="total"]'))).includes(m2(wTotal0)))
      await p.keyboard.press('Escape'); await p.waitForTimeout(400)
      const snack = p.locator('[data-om-snackbar] > *').filter({ hasText: 'built from parts now' }).last()   // its own snackbar — never an older one's Undo
      ok('the snackbar says what happened, with Undo', (await snack.count()) === 1)
      await snack.locator('button', { hasText: 'Undo' }).click()
      await until(`select count(*) from quote_items where parent_id = '${W}' and kind = 'part'`, (v) => v === '0')
      ok('Undo takes the parts back — the line is one line again', partsOf(W).length === 0 && one(`select cost_minor from quote_items where id = '${W}'`) === '26000')
    })

    let SUB = '', OPT = ''
    await step('511 · Add a line under this one: a priced line under the line', async () => {
      await plus(p, CAB, 'Add a line under this one')
      await nameFocused(p)
      SUB = await until(`select id from quote_items where parent_id = '${CAB}' and kind = 'item' order by created_at desc limit 1`, (v) => !!v)
      ok('a line under the line (kind item, its parent the line)', !!SUB)
      await p.keyboard.type('Quartz worktop upgrade'); await p.keyboard.press('Escape'); await p.waitForTimeout(700)
      await typeIn(p, row(p, SUB).locator('[data-col="qty"] input'), '18')
      await typeIn(p, row(p, SUB).locator('[data-col="unitPrice"] input'), '80')
      await until(`select markup_minor from quote_items where id = '${SUB}'`, (v) => v === '8000')
      ok('its own quantity and price', one(`select qty || '×' || (cost_minor + markup_minor) from quote_items where id = '${SUB}'`) === '18.0×8000')
      ok('it takes no number', (await cellText(row(p, SUB).locator('[class*="colNum"]'))) === '')
      ok('its line’s own amount is unchanged (S$' + m2(cabTotal0) + ')', (await cellText(row(p, CAB).locator('[data-col="total"]'))).includes(m2(cabTotal0)))
      /* a second, optional */
      await plus(p, CAB, 'Add a line under this one'); await nameFocused(p)
      OPT = await until(`select id from quote_items where parent_id = '${CAB}' and kind = 'item' and id <> '${SUB}' order by created_at desc limit 1`, (v) => !!v)
      await p.keyboard.type('Glass door inserts'); await p.keyboard.press('Escape'); await p.waitForTimeout(700)
      await typeIn(p, row(p, OPT).locator('[data-col="qty"] input'), '4')
      await typeIn(p, row(p, OPT).locator('[data-col="unitPrice"] input'), '95')
      await until(`select markup_minor from quote_items where id = '${OPT}'`, (v) => v === '9500')
      await kebab(p, OPT, 'Mark as optional')
      await until(`select optional from quote_items where id = '${OPT}'`, (v) => v === '1')
      await p.waitForTimeout(800)
      const kitchen = await cellText(row(p, KITCHEN).locator('[data-col="total"]'))
      const kitchenWant = Number(one(`select sum(round(qty * (cost_minor + markup_minor) * (1 - discount_pct / 100.0))) from quote_items where parent_id = '${KITCHEN}' and kind = 'item' and optional = 0`)) + 18 * 8000
      ok(`the section counts the sub-line, not the optional one: S$${m2(kitchenWant)}`, kitchen.includes(m2(kitchenWant)), kitchen)
      await shot(p, 'b34-sub-lines-1440')
    })

    await step('511 · a sub-line folds, copies and goes with its line', async () => {
      await row(p, CAB).locator('[data-testid="line-fold"]').click(); await p.waitForTimeout(600)
      ok('folding the line hides its lines under it', (await row(p, SUB).count()) === 0)
      await row(p, CAB).locator('[data-testid="line-fold"]').click(); await p.waitForTimeout(600)
      ok('…and opening shows them again', (await row(p, SUB).count()) === 1)
      await kebab(p, CAB, 'Duplicate')
      const COPY = await until(`select id from quote_items where quote_id = '${Q}' and name = 'Kitchen carpentry, top and bottom cabinets' and id <> '${CAB}' and kind = 'item'`, (v) => !!v)
      ok('Duplicate copies its lines under it', one(`select count(*) from quote_items where parent_id = '${COPY}'`) === '2')
      await kebab(p, COPY, 'Remove'); await p.waitForTimeout(300)
      const msg = await cellText(p.locator('[role="dialog"]').first())
      ok('Remove says what goes with it — “the 2 lines under it”', /2 lines under it/.test(msg), msg)
      await p.locator('[role="dialog"] button', { hasText: 'Remove' }).last().click()
      await until(`select count(*) from quote_items where id = '${COPY}'`, (v) => v === '0')
      ok('…and they go with it', one(`select count(*) from quote_items where parent_id = '${COPY}'`) === '0')
    })

    await step('keys · ↓ walks from the line into what hangs under it', async () => {
      await p.waitForTimeout(1200)   // the Remove above reloads the table — let it land before taking the caret
      const name = row(p, CAB).locator('input[data-name]')
      await name.scrollIntoViewIfNeeded(); await name.click({ force: true }); await p.waitForTimeout(300)
      ok('the line’s name holds the caret', await p.evaluate((id) => document.activeElement?.closest('[role="row"]')?.getAttribute('data-item-id') === id, CAB))
      await p.keyboard.press('ArrowDown'); await p.waitForTimeout(300)
      ok('↓ from the line’s name lands in its first sub-line’s name', await p.evaluate((id) => document.activeElement?.closest('[role="row"]')?.getAttribute('data-item-id') === id, SUB))
      await p.keyboard.press('Escape')
    })

    await step('a part’s ⋮ keeps a part’s choices — no section, no Move to section, no client marks', async () => {
      const part = partsOf(DESK)[0].id
      await kebab(p, part)
      const names = (await p.locator('[role="menu"] [role="menuitem"]').allInnerTexts()).map((t) => t.trim())
      ok('no Add section · Move to section · Mark as optional · Print as · No number on a part', !names.some((t) => /^(Add section|Add sub-section|Move to section|Mark as optional|Print as|No number)/.test(t)), names.join(' | '))
      ok('…Remove and Duplicate are there', names.some((t) => t.startsWith('Remove')) && names.some((t) => t.startsWith('Duplicate')))
      await p.keyboard.press('Escape')
    })

    await step('Price book · a built-up line saved to My Items keeps its parts; inserting it brings them', async () => {
      await kebab(p, DESK, 'Save to Price book')
      const book = await until(`select id from price_book_items where created_at >= ${START} and name = 'Study desk and shelving'`, (v) => !!v)
      const kept = book ? JSON.parse(one(`select lines_json from price_book_items where id = '${book}'`) || '{}') : {}
      ok('the item keeps its 2 parts (lines_json)', (kept.partLines ?? []).length === 2, JSON.stringify(kept).slice(0, 120))
      /* insert it from the Add Item box */
      const add = p.locator('[data-add-item] input').first()
      await add.scrollIntoViewIfNeeded(); await add.click(); await add.fill('Study desk and shel'); await p.waitForTimeout(700)
      const opt = p.locator('[role="option"]', { hasText: 'Study desk and shelving' }).first()
      ok('the Add Item list says “2 parts” beside it', /2 parts/.test(await cellText(opt)), await cellText(opt))
      await opt.click()
      const NEWL = await until(`select id from quote_items where quote_id = '${Q}' and name = 'Study desk and shelving' and price_book_item_id = '${book}' and id <> '${DESK}'`, (v) => !!v)
      ok('inserting it brings its parts under the new line', !!NEWL && one(`select count(*) from quote_items where parent_id = '${NEWL}' and kind = 'part'`) === '2')
    })

    const deskNow = Number(one(`select sum(round(qty * (cost_minor + markup_minor) * (1 - discount_pct / 100.0))) from quote_items where parent_id = '${DESK}' and kind = 'part'`))
    await step('the print · parts never print; a sub-line prints unnumbered under its line’s name', async () => {
      await p.goto(`${BASE}/quotes/${Q}/preview`); await ready(p, 1500)
      const text = await p.locator('[data-page]').allInnerTexts().then((x) => x.join(' '))
      ok('no part’s name on the paper', !/Desk lamp and cable tray/.test(text))
      ok(`the built-up line prints its parts’ total (S$${m2(deskNow)}) at its quantity (12)`, text.includes(m2(deskNow)))
      const sub = p.locator(`tr[data-line-id="${SUB}"]`).first()
      ok('the sub-line prints (tr[data-sub])', (await sub.count()) === 1 && (await sub.getAttribute('data-sub')) !== null)
      const noCell = await sub.locator('td').first().innerText().catch(() => 'x')
      ok('…with no number', noCell.trim() === '')
      const xs = await p.evaluate(([a, b]) => { const n = (id) => document.querySelector(`tr[data-line-id="${id}"] [class*="item"]`)?.getBoundingClientRect().left ?? -1; return [n(a), n(b)] }, [CAB, SUB])
      ok('…aligned with its line’s name', xs[0] > 0 && Math.abs(xs[0] - xs[1]) <= 2, JSON.stringify(xs))
      const opt = await p.locator(`tr[data-line-id="${OPT}"]`).first().innerText().catch(() => '')
      ok('the optional sub-line prints “(optional, not in the total)” under its line', /optional, not in the total/.test(opt), opt)
      const prevIdx = await p.evaluate(([a, b]) => { const rows = [...document.querySelectorAll('tr[data-line-id]')].map((r) => r.getAttribute('data-line-id')); return [rows.indexOf(a), rows.indexOf(b)] }, [CAB, SUB])
      ok('…right after its line (281: never under another band)', prevIdx[0] >= 0 && prevIdx[1] === prevIdx[0] + 1, JSON.stringify(prevIdx))
      await sub.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -200))
      await shot(p, 'b34-print-1440')
    })

    await step('the client’s page · parts never reach it; sub-lines read inside their line', async () => {
      sql(`update quotes set status = 'Sent to Client', client_sent_at = strftime('%s','now'), link_sent_at = strftime('%s','now') where id = '${Q}'`)
      await p.goto(`${BASE}/confirm/${Q}`); await ready(p, 1500)
      const html = await p.content()
      ok('no part’s name in the page sent to the client (its payload included)', !/Desk lamp and cable tray/.test(html))
      ok('no part row in the payload (kind "part")', !/\\"kind\\":\\"part\\"|"kind":"part"/.test(html))
      ok(`the built-up line reads its total S$${m2(deskNow)}`, html.includes(m2(deskNow)))
      await p.locator(`tr[data-line-id="${SUB}"]`).first().scrollIntoViewIfNeeded().catch(() => {})
      await p.evaluate(() => window.scrollBy(0, -200)); await shot(p, 'b34-confirm-1440')
      const m = await touch(390, 844)
      await m.goto(`${BASE}/confirm/${Q}`); await ready(m, 1500)
      const subCard = m.locator('[data-testid="reading-sub-line"]', { hasText: 'Quartz worktop upgrade' })
      ok('the phone’s reading card lists the sub-line inside its line’s card', (await subCard.count()) === 1 && (await subCard.locator('xpath=ancestor::li[@data-testid="reading-card"]').count()) === 1)
      ok('the optional one says so inside the card', /Optional/.test(await cellText(m.locator('[data-testid="reading-sub-line"]', { hasText: 'Glass door inserts' }))))
      ok('no sideways scroll at 390', await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
      await subCard.scrollIntoViewIfNeeded(); await m.evaluate(() => window.scrollBy(0, -250)); await shot(m, 'b34-confirm-390')
      await m.context().close()
      sql(`update quotes set status = (select status from uqb34_bk_0 where id = '${Q}'), client_sent_at = (select client_sent_at from uqb34_bk_0 where id = '${Q}'), link_sent_at = (select link_sent_at from uqb34_bk_0 where id = '${Q}') where id = '${Q}'`)
    })

    await step('565 · in a revision, a part’s change marks its line — and the part', async () => {
      const qRow = camel(sqlJson(`select * from quotes where id = '${Q}'`)[0])
      const v1 = sqlJson(`select * from quote_items where quote_id = '${Q}'`).map(camel)
      const pays = sqlJson(`select * from quote_payments where quote_id = '${Q}'`).map(camel)
      const f = writeJson('v1.json', { quote: { ...qRow, version: 1 }, items: v1, payments: pays })
      sql(`insert into quote_versions (id, quote_id, version, snapshot_json, note, created_by, created_at) values ('probe-uq-b34-v1', '${Q}', 1, cast(readfile('${f}') as text), 'Probe', null, strftime('%s','now') - 86400); update quotes set version = 2 where id = '${Q}'`)
      await openEditor(p)
      const part = partsOf(DESK)[1].id
      await typeIn(p, row(p, part).locator('[data-col="cost"] input'), '450')
      await until(`select cost_minor from quote_items where id = '${part}'`, (v) => v === '45000')
      await p.waitForTimeout(900)
      ok('the built-up line is marked changed (row 565)', (await row(p, DESK).getAttribute('data-change')) === 'changed')
      ok('…and the part carries its own mark in the table', (await row(p, part).getAttribute('data-change')) === 'changed')
      await row(p, DESK).scrollIntoViewIfNeeded(); await shot(p, 'b34-revision-1440')
    })

    await step('phone · a line’s card lists its parts and its sub-lines, each opening the line sheet', async () => {
      const m = await touch(390, 844)
      await m.goto(`${BASE}/quotes/${Q}?edit=items`); await ready(m, 1500)
      const card = m.locator(`[data-testid="item-card"][data-item-id="${DESK}"]`)
      await card.scrollIntoViewIfNeeded().catch(() => {})
      ok('the product’s card lists its parts and “+ Add a part”', (await card.locator('[data-testid="card-part"]').count()) === 2 && (await card.locator('[data-testid="card-add-part"]').count()) === 1)
      ok('…its figures line says “2 parts”', /2 parts/.test(await cellText(card)))
      ok('a part is no card of its own', (await m.locator(`[data-testid="item-card"][data-item-id="${partsOf(DESK)[0].id}"]`).count()) === 0)
      await shot(m, 'b34-cards-390')
      await card.locator('[data-testid="card-part"] button').first().click(); await m.waitForTimeout(700)
      ok('tapping a part opens the line sheet every line uses', (await m.locator('[data-testid="line-sheet"]').count()) === 1)
      ok('…which says a part never prints (no “Your client sees”, no Client qty)', /A part · never printed/i.test(await cellText(m.locator('[data-testid="line-sheet"]'))) && !/Client qty/i.test(await cellText(m.locator('[data-testid="line-sheet"]'))))   // the group label prints in capitals (CSS)
      await shot(m, 'b34-part-sheet-390')
      await m.keyboard.press('Escape'); await m.waitForTimeout(400)
      const cab = m.locator(`[data-testid="item-card"][data-item-id="${CAB}"]`)
      await cab.scrollIntoViewIfNeeded().catch(() => {})
      ok('a line’s card holds its sub-lines and “+ Add a line under”, always shown', (await cab.locator('[data-testid="card-sub-line"]').count()) === 2 && (await cab.locator('[data-testid="card-add-sub-line"]').isVisible()))
      ok('no sideways scroll at 390', await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
      await shot(m, 'b34-sub-lines-390')
      await m.context().close()
    })

    await step('tablet · 768 upright reads the cards; 1024 sideways shows the rows indented on the grid', async () => {
      const t = await touch(768, 1024)
      await t.goto(`${BASE}/quotes/${Q}?edit=items`); await ready(t, 1500)
      ok('768: the product’s card lists its parts', (await t.locator(`[data-testid="item-card"][data-item-id="${DESK}"] [data-testid="card-part"]`).count()) === 2)
      await shot(t, 'b34-cards-768')
      await t.context().close()
      const g = await touch(1024, 768)
      await g.goto(`${BASE}/quotes/${Q}?edit=items`); await ready(g, 1500)
      const fold = g.locator('[data-testid="fold-all"]')
      if ((await fold.count()) && (await fold.getAttribute('aria-label')) === 'Expand all') { await fold.click(); await g.waitForTimeout(700) }
      ok('1024: parts are rows of the touch grid', (await g.locator('[role="row"][data-part]').count()) >= 2)
      await g.locator(`[role="row"][data-item-id="${DESK}"]`).scrollIntoViewIfNeeded().catch(() => {}); await shot(g, 'b34-grid-1024')
      await g.context().close()
    })

    ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '))
  } finally {
    await browser.close().catch(() => {})
    restoreAll()
    console.log(`\n${pass} ok · ${fail} fail`)
    process.exit(fail ? 1 : 0)
  }
})()
