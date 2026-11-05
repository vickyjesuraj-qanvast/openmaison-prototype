// Cut 8 · K3 — volume tiers on a Price book item, applied when a linked quote line's quantity changes (Yash's INV-111, the c2 answer A on the Cut 7
// page, built on Vicky's word 2026-11-05: "studio asked for the volume tiers"; REG-5300…). One block per rule, each asserting it:
//  A · the item (Company › Price book): migration 0126; the dialog's Volume tiers — Add a tier, From (unit) · Unit price (S$) · Cost (S$), the line
//      before the rows, the checks under their boxes (more than 1, above the tier before, a price), a removed row's Undo; the save is the one stored
//      form, sorted; History says the tiers; the server refuses a list that breaks the rules; Duplicate keeps them; Bring back;
//  B · a quote line from it (OM-10001, 1440): a quantity typed past a tier takes its price (its own cost too) with "Price is now S$10.50 — the 500+
//      tier from the Price book" and Undo (quantity and price back together); Tier price on the row with its tooltip; back under the first tier; a
//      price typed by hand stays (Own price) and ⋮ › Price book › Use the tier price brings it back, with Undo; a price typed AT the tier's follows
//      again; the drawer's Price book block lists the tiers; the book's tier moved → "The Price book’s price changed" → Update this line takes it;
//      a new pick at a quantity on a tier lands at its price; a line in another unit is left alone;
//  C · the home's areas (OM-10008 as a Draft): a room that grows moves a linked line onto its tier; the areas' Undo puts quantity and price back;
//  D · a signed quote (OM-10004): Use the tier price rests with the lock's words, the server refuses the quantity and Update this line;
//  E · cost sight (Yash's rbi2-7 kind of condition, for tiers): a member who doesn't see costs — the Price book page, the quote page, the History and
//      the line write's answer carry no tier cost; their dialog has no Cost box; their tier save keeps the stored costs;
//  F · a phone at 390 and a tablet at 768 (touch): the card's Tier price, the line sheet's Unit price helper, the item dialog's tier rows, no sideways;
//  G · the demo (R201): the Hafary tiles carry two tiers with their History row, when the base has them.
// Run against `next start` on a scratch copy of the demo DB (migrated to 0126) — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-k3.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots', 'k3')   // K1 / K2 bank beside it
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3083'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const until = async (fn, test, ms = 9000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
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
const ITEMS = 'app/quotes/items-actions.ts', BOOK = 'app/company/price-book-actions.ts', AREAS = 'app/leads/areas-actions.ts'

/* the demo's records */
const OM1 = '39e4c832-bf4a-409e-bf41-bfc8d19b4340', OM4 = '1f598389-4008-4079-a956-5dff071fb708', OM8 = 'd751c689-287e-4e9c-aeb3-0db38219fda1'
const SBH = 'pb-tiles-sbh', HAFARY = 'pb-tiles-hafary', HACK_BOOK = 'd962133c-b692-415d-ad0a-ee93b40e2127', VINYL_BOOK = '99f1bb1b-4d7b-47ae-aafb-732231981717'
const OM4_HACK = one(`select id from quote_items where quote_id = '${OM4}' and price_book_item_id = '${HACK_BOOK}' limit 1`)
const OM8_VINYL = one(`select id from quote_items where quote_id = '${OM8}' and price_book_item_id = '${VINYL_BOOK}' and qty_ref is not null limit 1`)
const OM8_LEAD = one(`select lead_id from quotes where id = '${OM8}'`)
const SIGNED_RULE = 'A signed quote keeps what the client signed'
const col = (id, c) => one(`select ifnull(${c}, '') from quote_items where id = '${id}'`)
const price = (id) => Number(one(`select cost_minor + markup_minor from quote_items where id = '${id}'`))
const URL1 = `/quotes/${OM1}`
const SBH_TIERS = '[{"from":500,"priceMinor":1050,"costMinor":null},{"from":1000,"priceMinor":1000,"costMinor":750}]'

;(async () => {
  const b = await chromium.launch()
  const errors = []
  /* ── what the probe changes, kept to put back ── */
  const QUOTES = [OM1, OM4, OM8]
  const qlist = QUOTES.map((q) => `'${q}'`).join(',')
  const BOOKS = [SBH, HAFARY, HACK_BOOK, VINYL_BOOK]
  const blist = BOOKS.map((x) => `'${x}'`).join(',')
  const ids0 = (t) => new Set(sql(`select ${t === 'settings' ? 'key' : 'id'} from ${t}`).split('\n'))
  const book0 = ids0('price_book_items'), changes0 = ids0('price_book_changes'), notes0 = ids0('notifications'), events0 = ids0('lead_events'), quotes0 = ids0('quotes')
  const kept0 = new Set(sql(`select line_id from kept_line_costs`).split('\n'))
  sql(`drop table if exists k3_bak_items; create table k3_bak_items as select * from quote_items where quote_id in (${qlist})`)
  sql(`drop table if exists k3_bak_quotes; create table k3_bak_quotes as select * from quotes where id in (${qlist})`)
  sql(`drop table if exists k3_bak_book; create table k3_bak_book as select * from price_book_items where id in (${blist})`)
  sql(`drop table if exists k3_bak_rooms; create table k3_bak_rooms as select * from lead_rooms where lead_id = '${OM8_LEAD}'`)
  sql(`drop table if exists k3_bak_lead; create table k3_bak_lead as select id, area_sqft, area_rooms, area_measures, updated_at from leads where id = '${OM8_LEAD}'`)
  const cost0 = one(`select value from settings where key = 'cost_visibility'`)
  const you0 = one(`select id from members where is_you = 1`)
  const as = (member) => sql(`update members set is_you = (id = '${member}')`)
  const putBack = () => {
    sql(`delete from quote_items where quote_id in (${qlist}); insert into quote_items select * from k3_bak_items`)
    sql(`delete from quotes where id in (${qlist}); insert into quotes select * from k3_bak_quotes`)
    sql(`delete from price_book_items where id in (${blist}); insert into price_book_items select * from k3_bak_book`)
    sql(`delete from lead_rooms where lead_id = '${OM8_LEAD}'; insert into lead_rooms select * from k3_bak_rooms`)
    sql(`update leads set area_sqft = (select area_sqft from k3_bak_lead), area_rooms = (select area_rooms from k3_bak_lead), area_measures = (select area_measures from k3_bak_lead), updated_at = (select updated_at from k3_bak_lead) where id = '${OM8_LEAD}'`)
    const gone = (t, before, key = 'id') => { const made = sql(`select ${key} from ${t}`).split('\n').filter((x) => x && !before.has(x)); if (made.length) sql(`delete from ${t} where ${key} in (${made.map((x) => `'${x}'`).join(',')})`) }
    gone('price_book_items', book0); gone('price_book_changes', changes0); gone('notifications', notes0); gone('lead_events', events0); gone('kept_line_costs', kept0, 'line_id')
    const madeQ = sql(`select id from quotes`).split('\n').filter((x) => x && !quotes0.has(x)); if (madeQ.length) { sql(`delete from quote_items where quote_id in (${madeQ.map((x) => `'${x}'`).join(',')})`); sql(`delete from quotes where id in (${madeQ.map((x) => `'${x}'`).join(',')})`) }
    if (cost0) sql(`insert into settings (key, value, updated_at) values ('cost_visibility', '${cost0.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); else sql(`delete from settings where key = 'cost_visibility'`)
    as(you0)
    sql(`drop table if exists k3_bak_items; drop table if exists k3_bak_quotes; drop table if exists k3_bak_book; drop table if exists k3_bak_rooms; drop table if exists k3_bak_lead`)
  }

  const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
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
  const cell = (id, c, p = page) => row(id, p).locator(`[data-col="${c}"]`).first()
  const box = (id, c, p = page) => cell(id, c, p).locator('[data-edit]').first()
  const typeCell = async (id, c, v) => { const x = box(id, c); await x.scrollIntoViewIfNeeded(); await x.click(); await page.waitForTimeout(150); await x.fill(v); await x.press('Tab'); await page.waitForTimeout(250) }
  const kebab = async (id) => { await row(id).scrollIntoViewIfNeeded(); await row(id).hover(); await row(id).getByRole('button', { name: /^More options for/ }).click(); await page.waitForTimeout(350) }
  const menu = () => page.locator('[data-om-menu]').last()
  const dialog = (p = page) => p.getByTestId('item-dialog')
  const openItem = async (id, p = page) => { await p.goto(`${BASE}/company/price-book?open=${encodeURIComponent(id)}`, { waitUntil: 'networkidle' }); await settle(p, 900); await dialog(p).waitFor() }
  const tierRows = (p = page) => dialog(p).getByTestId('item-tier')
  const tierBox = (i, label, p = page) => tierRows(p).nth(i).getByLabel(label, { exact: false }).first()

  let line = ''
  try {
    await step('A · the item’s Volume tiers (Company › Price book)', async () => {
      const cols = sql(`select name from pragma_table_info('price_book_items') where name = 'tiers_json' union all select name from pragma_table_info('quote_items') where name = 'price_typed_at'`).split('\n').join(',')
      ok(cols === 'tiers_json,price_typed_at', 'migration 0126 adds price_book_items.tiers_json and quote_items.price_typed_at', cols)
      sql(`update price_book_items set tiers_json = null where id = '${SBH}'`)
      await openItem(SBH)
      const block = dialog().getByTestId('item-tiers')
      ok(await block.count() === 1 && /Volume tiers/i.test(await words(block)) && /A lower unit price from a quantity up/.test(await words(block)), 'the dialog has Volume tiers, with what a tier does, under the prices', await words(block))
      await dialog().getByTestId('item-tier-add').click(); await page.waitForTimeout(200)
      ok(await tierRows().count() === 1 && (await tierBox(0, 'From (sqft)').inputValue()) === '10' && (await tierBox(0, 'Unit price (S$)').inputValue()) === '11.00', 'Add a tier: a row From (sqft) 10 at the item’s S$11.00, to type over', `${await tierBox(0, 'From (sqft)').inputValue().catch(() => '?')} · ${await tierBox(0, 'Unit price (S$)').inputValue().catch(() => '?')}`)
      ok(await tierRows().nth(0).getByLabel('Cost (S$)').count() === 1, 'an Owner (who sees costs) gets the tier’s own Cost box')
      ok(/Under 10 sqft: S\$11\.00 — the unit price above/.test(await words(dialog().getByTestId('item-tiers-base'))), 'the line before the rows says what applies under the first tier', await words(dialog().getByTestId('item-tiers-base')))
      /* the checks, said under their boxes on Save */
      await tierBox(0, 'From (sqft)').fill('1'); await tierBox(0, 'Unit price (S$)').fill('')
      await dialog().getByTestId('item-tier-add').click(); await page.waitForTimeout(150)
      await tierBox(1, 'From (sqft)').fill('1')
      await page.getByRole('button', { name: /^Save$/ }).click(); await page.waitForTimeout(500)
      const t = await words(dialog().getByTestId('item-tiers'))
      ok(/More than 1/.test(t) && /required/i.test(t), 'Save refuses: a tier that starts at 1, a missing price — said under the boxes', t)
      ok(one(`select ifnull(tiers_json, '') from price_book_items where id = '${SBH}'`) === '', '…and nothing is written')
      await tierBox(0, 'From (sqft)').fill('1000'); await tierBox(0, 'Unit price (S$)').fill('10.00'); await tierRows().nth(0).getByLabel('Cost (S$)').fill('7.50')
      await tierBox(1, 'From (sqft)').fill('800'); await tierBox(1, 'Unit price (S$)').fill('10.50')
      await page.getByRole('button', { name: /^Save$/ }).click(); await page.waitForTimeout(500)
      ok(/More than 1,000/.test(await words(tierRows().nth(1))), 'a tier that starts below the one before it: “More than 1,000”', await words(tierRows().nth(1)))
      await tierBox(1, 'From (sqft)').fill('500')
      /* the order as typed is refused — put the rows in order: remove the second (with Undo), re-add it first */
      await tierRows().nth(1).getByTestId('item-tier-remove').click(); await page.waitForTimeout(250)
      ok(/The 500\+ tier removed/.test(await snack()) && await tierRows().count() === 1, 'a removed tier says so, with Undo', await snack())
      await undo(); await page.waitForTimeout(250)
      ok(await tierRows().count() === 2 && (await tierBox(1, 'From (sqft)').inputValue()) === '500', 'Undo puts the row back where it was')
      ok(/More than 1,000/.test(await words(tierRows().nth(1))), '…still out of order', await words(tierRows().nth(1)))
      await tierBox(0, 'From (sqft)').fill('500'); await tierBox(0, 'Unit price (S$)').fill('10.50'); await tierRows().nth(0).getByLabel('Cost (S$)').fill('')
      await tierBox(1, 'From (sqft)').fill('1000'); await tierBox(1, 'Unit price (S$)').fill('10.00'); await tierRows().nth(1).getByLabel('Cost (S$)').fill('7.50')
      await page.keyboard.press('Tab'); await page.waitForTimeout(300)
      await dialog().getByTestId('item-tiers').scrollIntoViewIfNeeded()
      await shot(page, '01-item-dialog-tiers')
      await page.getByRole('button', { name: /^Save$/ }).click()
      const saved = await until(() => one(`select ifnull(tiers_json, '') from price_book_items where id = '${SBH}'`), (v) => v === SBH_TIERS)
      ok(saved === SBH_TIERS, 'Save writes the one stored form: 500+ S$10.50 (the item’s cost) · 1,000+ S$10.00 (its own cost S$7.50)', saved)
      const hist = one(`select changes from price_book_changes where item_id = '${SBH}' and changes like '%tiersJson%' order by at desc limit 1`)
      ok(/"tiersJson":\[null,/.test(hist), 'History keeps the change (before → after)', hist.slice(0, 80))
      await openItem(SBH)
      const histText = await words(dialog().getByTestId('item-history'))
      ok(/Volume tiers — → 500\+ · S\$10\.50 · 1,000\+ · S\$10\.00 \(cost S\$7\.50\)/.test(histText), 'the dialog’s History reads it: “Volume tiers — → 500+ · S$10.50 · 1,000+ · S$10.00 (cost S$7.50)”', histText.slice(0, 200))
      ok(await tierRows().count() === 2 && (await tierBox(0, 'From (sqft)').inputValue()) === '500' && (await tierRows().nth(1).getByLabel('Cost (S$)').inputValue()) === '7.50', 'the dialog opens on the tiers it saved')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      /* the server's own rules */
      const r1 = await call(BOOK, 'updatePriceBookItem', '/company/price-book', [SBH, { tiers: [{ from: 1, priceMinor: 900, costMinor: null }] }])
      ok(r1.result?.error === 'A tier starts above 1 — up to the first tier, the item’s unit price applies', 'the server refuses a tier from 1 with the rule', JSON.stringify(r1.result).slice(0, 120))
      const r2 = await call(BOOK, 'updatePriceBookItem', '/company/price-book', [SBH, { tiers: [{ from: 50, priceMinor: 900, costMinor: null }, { from: 20, priceMinor: 800, costMinor: null }] }])
      ok(r2.result?.error === 'Each tier starts above the one before it', 'the server refuses tiers out of order', JSON.stringify(r2.result).slice(0, 120))
      const r3 = await call(BOOK, 'updatePriceBookItem', '/company/price-book', [SBH, { tiers: [{ from: 50, priceMinor: 0, costMinor: null }] }])
      ok(r3.result?.error === 'Each tier has a price above S$0', 'the server refuses a tier at S$0', JSON.stringify(r3.result).slice(0, 120))
      ok(one(`select tiers_json from price_book_items where id = '${SBH}'`) === SBH_TIERS, '…and the tiers stay as saved')
      const dup = await call(BOOK, 'duplicatePriceBookItem', '/company/price-book', [SBH])
      ok(typeof dup.result === 'string' && one(`select tiers_json from price_book_items where id = '${dup.result}'`) === SBH_TIERS, 'Duplicate keeps the tiers')
      /* Bring back: the History entry's tiers before (none) */
      const chId = one(`select id from price_book_changes where item_id = '${SBH}' and changes like '%tiersJson%' order by at desc limit 1`)
      const bb = await call(BOOK, 'bringBackPriceBookItem', '/company/price-book', [SBH, chId])
      ok(!bb.result?.error && one(`select ifnull(tiers_json, '') from price_book_items where id = '${SBH}'`) === '', 'History › Bring back takes the tiers back to none', JSON.stringify(bb.result).slice(0, 100))
      const bb2 = await call(BOOK, 'bringBackPriceBookItem', '/company/price-book', [SBH, bb.result?.changeId, 'Undo'])
      ok(!bb2.result?.error && one(`select tiers_json from price_book_items where id = '${SBH}'`) === SBH_TIERS, '…and its Undo puts them back')
    })

    await step('B · a quote line from it (OM-10001 at 1440)', async () => {
      const add = await call(ITEMS, 'addQuoteItem', URL1, [OM1, { priceBookItemId: SBH }])
      line = add.result?.id ?? ''
      ok(!!line && price(line) === 1100 && Number(col(line, 'qty')) === 1, 'a pick at 1 sqft takes the item’s own S$11.00', `${price(line)} · ${col(line, 'qty')}`)
      await open()
      ok(await row(line).getByTestId('tier-price').count() === 0, 'under the first tier the line wears nothing')
      await typeCell(line, 'qty', '600')
      ok(/Price is now S\$10\.50 — the 500\+ tier from the Price book/.test(await snack()), 'a quantity past 500: “Price is now S$10.50 — the 500+ tier from the Price book”, with Undo', await snack())
      const p600 = await until(() => `${price(line)}|${col(line, 'cost_minor')}|${col(line, 'markup_from')}|${col(line, 'price_typed_at')}`, (v) => v.startsWith('1050|'))
      ok(p600 === '1050|820|book|', 'the server keeps S$10.50 on the item’s cost, the book’s amount, not typed by hand', p600)
      const tag = row(line).getByTestId('tier-price')
      ok(await tag.count() === 1 && /tier price/i.test(await words(tag)), 'the row wears Tier price')
      await tag.locator('[tabindex="0"]').first().hover(); await page.waitForTimeout(700)
      const tip = (await page.locator('[role="tooltip"]').allInnerTexts().catch(() => [])).join(' ')
      ok(/500\+ · S\$10\.50 — from the Price book/.test(tip), 'its tooltip: “500+ · S$10.50 — from the Price book”', tip)
      await shot(page, '02-row-tier-price')
      await undo()
      const back = await until(() => `${col(line, 'qty')}|${price(line)}`, (v) => v === '1.0|1100')
      ok(back === '1.0|1100', 'Undo puts the quantity and the price back together', back)
      await page.waitForTimeout(400)
      await typeCell(line, 'qty', '1200')
      const p1200 = await until(() => `${price(line)}|${col(line, 'cost_minor')}`, (v) => v.startsWith('1000|'))
      ok(p1200 === '1000|750', 'past 1,000: S$10.00 on the tier’s own cost S$7.50', p1200)
      await typeCell(line, 'qty', '50')
      ok(/Price is back to S\$11\.00 — the Price book’s price under 500/.test(await snack()), 'back under the first tier: “Price is back to S$11.00 — the Price book’s price under 500”', await snack())
      const p50 = await until(() => `${price(line)}|${col(line, 'cost_minor')}`, (v) => v.startsWith('1100|'))
      ok(p50 === '1100|820', '…the item’s own price and cost again', p50)
      /* a price typed by hand stays */
      await typeCell(line, 'unitPrice', '10.80')
      const typed = await until(() => `${price(line)}|${col(line, 'price_typed_at') !== ''}`, (v) => v === '1080|true')
      ok(typed === '1080|true', 'a unit price typed by hand is kept and stamped (price_typed_at)', typed)
      ok(await row(line).getByTestId('tier-own-price').count() === 1, 'the row wears Own price')
      await typeCell(line, 'qty', '600')
      await page.waitForTimeout(1200)
      ok(price(line) === 1080 && !/Price is now/.test(await snack()), 'a quantity past 500 leaves the hand price alone (Yash’s guard)', `${price(line)} · ${await snack()}`)
      await kebab(line)
      await menu().getByTestId('row-price-book').click(); await page.waitForTimeout(250)
      const use = menu().getByTestId('row-use-tier')
      ok(await use.count() === 1 && /Use the tier price/.test(await words(use)) && /500\+ · S\$10\.50/.test(await words(use)), '⋮ › Price book › Use the tier price, its help “500+ · S$10.50”', await words(use))
      await shot(page, '03-menu-use-tier')
      await use.click()
      const took = await until(() => `${price(line)}|${col(line, 'price_typed_at')}`, (v) => v === '1050|')
      ok(took === '1050|', 'it takes the tier’s price and follows the tiers again', took)
      const said = await until(() => snack(), (v) => /The line takes the 500\+ tier price — S\$10\.50/.test(v))
      ok(/The line takes the 500\+ tier price — S\$10\.50/.test(said), '“The line takes the 500+ tier price — S$10.50”, with Undo', said)
      await undo()
      const unt = await until(() => `${price(line)}|${col(line, 'price_typed_at') !== ''}`, (v) => v === '1080|true')
      ok(unt === '1080|true', 'its Undo puts the hand price back, still typed', unt)
      await open()
      await typeCell(line, 'unitPrice', '10.50')
      const at = await until(() => `${price(line)}|${col(line, 'price_typed_at')}`, (v) => v === '1050|')
      ok(at === '1050|', 'a price typed AT the tier’s price follows the tiers again', at)
      /* the server's answer for a line on a tiered item */
      const w = await call(ITEMS, 'updateQuoteItem', URL1, [line, { qty: 1500 }])
      ok(w.result?.line && w.result.line.costMinor === 750 && w.result.line.markupMinor === 250 && w.result.line.priceTypedAt === null, 'a quantity written answers the line as the server priced it (cost S$7.50 for an Owner)', JSON.stringify(w.result?.line))
      /* the drawer lists the tiers */
      await open()
      await kebab(line); await menu().getByTestId('row-edit-all').click(); await page.waitForTimeout(500)
      const facts = await words(page.getByTestId('line-book-facts'))
      ok(/Volume tiers/.test(facts) && /Under 500 · S\$11\.00 · 500\+ · S\$10\.50 · 1,000\+ · S\$10\.00/.test(facts), 'the drawer’s Price book block lists the tiers, read only', facts)
      ok(/1,000\+ · S\$10\.00 — from the Price book/.test(await words(page.getByTestId('line-pane'))), 'its Unit price says the tier', '')
      await shot(page, '04-drawer-tiers')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      /* the book's tier moved after the line took it → "The Price book's price changed" → Update this line */
      sql(`update quote_items set book_priced_at = strftime('%s','now') - 86400 where id = '${line}'`)
      const mv = await call(BOOK, 'updatePriceBookItem', '/company/price-book', [SBH, { tiers: [{ from: 500, priceMinor: 1050, costMinor: null }, { from: 1000, priceMinor: 980, costMinor: 750 }] }])
      ok(!mv.result?.error, 'the Owner lowers the 1,000+ tier to S$9.80')
      await open()
      ok(await row(line).getByTestId('tier-price').count() === 0, 'the line, still at S$10.00, no longer wears Tier price')
      await kebab(line); await menu().getByTestId('row-edit-all').click(); await page.waitForTimeout(500)
      ok(await page.getByTestId('line-book-moved').count() === 1, 'the drawer says the Price book’s price changed')
      await page.getByTestId('line-book-update').click()
      const upd = await until(() => `${price(line)}|${col(line, 'cost_minor')}`, (v) => v.startsWith('980|'))
      ok(upd === '980|750', 'Update this line takes the tier the quantity sits on — S$9.80', upd)
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      /* a new pick at a quantity on a tier; a line in another unit */
      const pick = await call(ITEMS, 'addQuoteItem', URL1, [OM1, { priceBookItemId: SBH, qty: 640 }])
      ok(pick.result?.id && price(pick.result.id) === 1050 && col(pick.result.id, 'markup_from') === 'book', 'a pick at 640 sqft lands at the 500+ tier’s S$10.50', pick.result?.id ? price(pick.result.id) : '')
      sql(`update quote_items set unit = 'sqm', qty = 10 where id = '${pick.result?.id}'`)
      await call(ITEMS, 'updateQuoteItem', URL1, [pick.result?.id, { qty: 700 }])
      ok(price(pick.result?.id) === 1050, 'a line in another unit (sqm on a sqft item) is not moved by the item’s tiers', price(pick.result?.id))
      ok(errors.length === 0, 'no page errors', errors.join(' | '))
    })

    await step('C · the home’s areas move a linked line onto its tier (OM-10008 as a Draft)', async () => {
      if (!OM8_VINYL) { ok(false, 'OM-10008’s vinyl line follows the areas'); return }
      sql(`update quotes set status = 'Draft' where id = '${OM8}'`)
      sql(`update price_book_items set tiers_json = '[{"from":1100,"priceMinor":650,"costMinor":null}]' where id = '${VINYL_BOOK}'`)
      const q0 = Number(col(OM8_VINYL, 'qty')), p0 = price(OM8_VINYL)
      ok(q0 < 1100 && p0 === 700, 'the vinyl line follows its rooms at 1,032 sqft, S$7.00', `${q0} · ${p0}`)
      const ref = JSON.parse(col(OM8_VINYL, 'qty_ref'))
      const roomId = ref.parts[0].room
      const m2 = Number(one(`select floor_m2 from lead_rooms where id = '${roomId}'`))
      const up = await call(AREAS, 'updateRoom', `/quotes/${OM8}`, [roomId, { set: { m: 'floor', unit: 'm2', value: m2 + 10 } }, OM8])
      ok(!up.result?.error, 'a room grows by 10 m²', JSON.stringify(up.result).slice(0, 120))
      const moved = await until(() => `${Number(col(OM8_VINYL, 'qty')) >= 1100}|${price(OM8_VINYL)}`, (v) => v === 'true|650')
      ok(moved === 'true|650', 'the line’s quantity passes 1,100 and it takes the tier’s S$6.50', `${col(OM8_VINYL, 'qty')} · ${price(OM8_VINYL)}`)
      const un = await call(AREAS, 'undoAreas', `/quotes/${OM8}`, [up.result?.undo, OM8])
      const back = await until(() => `${Number(col(OM8_VINYL, 'qty'))}|${price(OM8_VINYL)}`, (v) => v === `${q0}|700`)
      ok(!un.result?.error && back === `${q0}|700`, 'the areas’ Undo puts the quantity and the price back', back)
    })

    await step('D · a signed quote never reprices (OM-10004)', async () => {
      sql(`update price_book_items set tiers_json = '[{"from":500,"priceMinor":350,"costMinor":null}]' where id = '${HACK_BOOK}'`)
      ok(Number(col(OM4_HACK, 'qty')) >= 500 && price(OM4_HACK) === 400, 'its hacking line sits past the new 500+ tier at the price the client signed (S$4.00)')
      await open(`/quotes/${OM4}`)
      await kebab(OM4_HACK)
      const rest = menu().getByTestId('row-use-tier')
      ok(await rest.count() === 1 && (await rest.getAttribute('aria-disabled')) === 'true', 'the locked ⋮ rests Use the tier price', await rest.getAttribute('aria-disabled').catch(() => ''))
      await page.keyboard.press('Escape')
      const w = await call(ITEMS, 'updateQuoteItem', `/quotes/${OM4}`, [OM4_HACK, { qty: 900 }])
      const t = await call(ITEMS, 'takeBookPrice', `/quotes/${OM4}`, [OM4_HACK])
      ok(w.result?.error === SIGNED_RULE && t.result?.error === SIGNED_RULE && price(OM4_HACK) === 400, 'the server refuses the quantity and Update this line with the lock’s rule', `${JSON.stringify(w.result)} · ${JSON.stringify(t.result)}`)
    })

    await step('E · a member who doesn’t see costs (Sarah, Designer, costs hidden)', async () => {
      sql(`insert into settings (key, value, updated_at) values ('cost_visibility', '{"admin":true,"manager":true,"designer":false,"accounting":true}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
      as('sarah')
      const leak = (s) => /costMinor\\*"?:\\*"?750\b/.test(s) || /\\"costMinor\\":750/.test(s) || /"costMinor":750/.test(s)
      const pb = await (await fetch(`${BASE}/company/price-book`)).text()
      ok(/priceMinor/.test(pb) && !leak(pb), 'the Price book page sends each tier’s price, never its cost')
      const qp = await (await fetch(`${BASE}${URL1}`)).text()
      ok(/priceMinor/.test(qp) && !leak(qp), 'the quote editor’s Price book payload carries no tier cost')
      const h = await call(BOOK, 'listItemHistory', '/company/price-book', [SBH])
      const ht = JSON.stringify(h.result)
      ok(Array.isArray(h.result) && /tiersJson/.test(ht) && !leak(ht), 'History reaches them with the tiers’ costs taken out')
      const w = await call(ITEMS, 'updateQuoteItem', URL1, [line, { qty: 1300 }])
      /* the raw body: the answer, and the page's refresh — every copy of this line in it folded (cost 0); no tier's cost anywhere (the refresh also
         carries the templates' fictional sample quote, lib/templates/data.ts SAMPLE_DATA, which is not the studio's) */
      const copies = [...w.text.matchAll(new RegExp(`\\\\?"id\\\\?":\\\\?"${line}\\\\?"[^{}]{0,900}?costMinor\\\\?":(\\d+)`, 'g'))].map((m) => m[1])
      ok(w.result?.line?.costMinor === 0 && w.result.line.markupMinor === 980 && !leak(w.text) && copies.every((c) => c === '0'), 'a line write answers their line folded: cost 0, the price S$9.80 — no cost of it, nor a tier’s, in the body', `${JSON.stringify(w.result?.line)} · copies ${copies.join(',')}`)
      ok(col(line, 'cost_minor') === '750' && price(line) === 980, '…while the server keeps the tier’s own cost')
      await openItem(SBH)
      ok(await tierRows().count() === 2 && await tierRows().nth(0).getByLabel('Cost (S$)').count() === 0, 'their dialog shows the tiers without a Cost box (read only — the book is the Owners’)')
      await shot(page, '05-item-dialog-no-cost')
      as('dane')
      sql(`update members set role = 'Admin' where id = 'sarah'`)   // an Admin runs the book; costs hidden for this check only
      sql(`update settings set value = '{"admin":false,"manager":true,"designer":false,"accounting":true}' where key = 'cost_visibility'`)
      as('sarah')
      const keep = await call(BOOK, 'updatePriceBookItem', '/company/price-book', [SBH, { tiers: [{ from: 500, priceMinor: 1040, costMinor: null }, { from: 1000, priceMinor: 980, costMinor: null }] }])
      ok(!keep.result?.error && one(`select tiers_json from price_book_items where id = '${SBH}'`) === '[{"from":500,"priceMinor":1040,"costMinor":null},{"from":1000,"priceMinor":980,"costMinor":750}]', 'their tier save keeps each kept tier’s stored cost', one(`select tiers_json from price_book_items where id = '${SBH}'`))
      ok(!/costMinor\\*"?:[1-9]/.test(keep.text), '…and its answer carries no cost, a tier’s included', keep.text.slice(0, 200))
      sql(`update members set role = 'Designer' where id = 'sarah'`)
      as('dane')
      if (cost0) sql(`update settings set value = '${cost0.replace(/'/g, "''")}' where key = 'cost_visibility'`); else sql(`delete from settings where key = 'cost_visibility'`)
    })

    await step('F · a phone at 390 and a tablet at 768 (touch)', async () => {
      sql(`update quote_items set qty = 600, cost_minor = 820, markup_minor = 230, markup_from = 'book', markup_pct = null, price_typed_at = null where id = '${line}'`)
      sql(`update price_book_items set tiers_json = '${SBH_TIERS}' where id = '${SBH}'`)
      for (const [w, h] of [[390, 844], [768, 1024]]) {
        const c2 = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        const p2 = await c2.newPage(); p2.setDefaultTimeout(12000)
        p2.on('pageerror', (e) => errors.push(`${w}: ${e.message}`))
        await p2.goto(BASE + URL1 + '?edit=items', { waitUntil: 'networkidle' }); await settle(p2, 1200)   // on ≤1024 the Items section is its own screen
        const card = p2.locator(`[data-testid="item-card"][data-item-id="${line}"]`).first()
        await card.scrollIntoViewIfNeeded().catch(() => {})
        const tg = card.getByTestId('tier-price')
        ok(await tg.count() === 1 && /500\+ · S\$10\.50 — from the Price book/.test(await tg.getAttribute('aria-label') ?? ''), `${w}: the card wears Tier price, its words for a screen reader`, await tg.getAttribute('aria-label').catch(() => ''))
        await shot(p2, `06-card-${w}`)
        if (w === 390) {
          await card.getByRole('button', { name: /^Edit Homogeneous tiles/ }).click(); await p2.waitForTimeout(700)
          const sheet = await words(p2.getByRole('dialog').last())
          ok(/500\+ · S\$10\.50 — from the Price book/.test(sheet), '390: the line sheet’s Unit price says the tier under its box', sheet.slice(0, 160))
          await shot(p2, '07-sheet-390')
          await p2.keyboard.press('Escape').catch(() => {})
        }
        ok(!(await sideways(p2)), `${w}: no sideways scroll`)
        await p2.goto(`${BASE}/company/price-book?open=${SBH}`, { waitUntil: 'networkidle' }); await settle(p2, 1000)
        ok(await p2.getByTestId('item-tier').count() === 2, `${w}: the item dialog shows its two tiers`)
        await p2.getByTestId('item-tiers').scrollIntoViewIfNeeded().catch(() => {}); await p2.waitForTimeout(300)
        const rowBox = await p2.getByTestId('item-tier').first().boundingBox()
        ok(!!rowBox && rowBox.x >= 0 && rowBox.x + rowBox.width <= w + 1, `${w}: a tier's row fits the width`, JSON.stringify(rowBox))
        ok(!(await sideways(p2)), `${w}: the dialog has no sideways scroll`)
        await shot(p2, `08-item-dialog-${w}`)
        await c2.close()
      }
    })

    await step('G · the demo’s tiers (R201)', async () => {
      const t = one(`select ifnull(tiers_json, '') from k3_bak_book where id = '${HAFARY}'`)
      if (!t) { console.log('  · the base has no R201 tiers (a base from before the repair) — skipped'); return }
      ok(t === '[{"from":500,"priceMinor":1050,"costMinor":null},{"from":1000,"priceMinor":1000,"costMinor":null}]', 'R201: the Hafary tiles sell at S$10.50 from 500 sqft and S$10.00 from 1,000', t)
      ok(one(`select count(*) from price_book_changes where item_id = '${HAFARY}' and changes like '%tiersJson%'`) === '1', '…with their History row')
      ok(one(`select count(*) from quote_items where price_book_item_id = '${HAFARY}'`) === '0', '…and no line of the demo is linked to them, so no figure moves')
    })
  } finally {
    putBack()
    await b.close()
  }
  const same = sql(`select count(*) from quote_items where quote_id in (${qlist})`)
  console.log(`\n${pass} passed, ${fail} failed${errors.length ? ` · page errors: ${errors.join(' | ')}` : ''} · OM-1/4/8 lines after: ${same}`)
  process.exit(fail ? 1 : 0)
})()
