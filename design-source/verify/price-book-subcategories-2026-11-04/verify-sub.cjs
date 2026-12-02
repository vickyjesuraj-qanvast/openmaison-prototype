// Sub-categories 2026-11-04 (REG-5060…) — 1.0's per-category sub-categories and "Suggest subcategories", in 2.0. One block per rule, each
// asserting it — never a count from another round:
//  · the pure rules (sub-pure.mts): the setting, the name rules, the known names, the rule on the demo's book;
//  · R200's records: three of the studio's trades with a list, two items filed by the Owner, each with its History row;
//  · Settings › Quotes & pricing › Trades: each trade's sub-categories under its row; Add (the name rules on the field and on the server —
//    taken in any case, over 40, a trade that isn't there), remove with Undo back in its place, a trade's rename carries its list, a member
//    who doesn't change the trades reads them and is refused on the server;
//  · the item dialog's Sub-category: its trade's names under it as you type, a pick, a new one says it joins and joins on Save (a proposal's
//    waits for its approval);
//  · Suggest sub-categories from the bulk bar: the skipped counted, proposals that only name what the trade already uses, an item with no match
//    gets none, a proposal edited (a new name joins the list on Apply), a row unticked, Apply (one History row each, the snackbar), Undo (the
//    items back, the joined name off the list);
//  · the refusals on the server: Marketing, a Designer on the studio's items (her own proposal is hers), no trade, nothing picked;
//  · a phone at 390 and a tablet at 768 (touch): the Trades card’s line and the review inside the screen, nothing sideways;
//  · (the sub-category in the list, REG-5071…, Vicky's s8 "B") the Items list: the Sub-category column after Trade (shown, its cells, sorted,
//    in Column settings, a saved layout from before keeps its choices and takes the column after Trade), search by its words, the
//    Sub-category filter (its choices, one spelling, not narrowed by Trade — the house filters never are), the export's column after Category
//    (CSV and Excel, read from the file) and the import that leaves it aside; a 390 card's trade line and a 768 touch list (sub2-pure.mts too).
// Run against `next start` on a scratch copy of the demo DB (base + R200) — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-sub.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3073'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url) => {
  await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page)
  /* (the sales demo 2026-12-01, a deliberate change) audit F10: a Settings card past the module's first rests folded under its head and count — the probe opens every closed card so the controls it reads are drawn */
  if (/\/settings/.test(page.url())) { await page.evaluate(() => document.querySelectorAll('[data-fold-card]:not([data-open]) button[aria-expanded="false"], [data-testid$="-fold"][data-open="false"] button[aria-expanded="false"]').forEach((b) => b.click())).catch(() => {}); await page.waitForTimeout(300) }
}
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const snack = async (page) => (await page.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const inside = (loc, w) => loc.evaluate((el, W) => { const r = el.getBoundingClientRect(); return r.left >= -1 && r.right <= W + 1 }, w)
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
/* a row's (or a card's) tick, pressed on its own input — a force-press at its place could land on the bulk bar risen over it */
const tick = (page, id) => page.locator(`[data-kb-id="${id}"] [data-kb-select] input`).first().evaluate((el) => el.click())

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '', result: null }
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
  const result = resolve(head?.a ?? parse(rows.get('1') ?? 'null'))
  return { status: r.status, result, value: JSON.stringify(result ?? null) }
}
function parse(v) { try { return JSON.parse(v) } catch { return null } }
const errorOf = (r) => (r.result && typeof r.result === 'object' && typeof r.result.error === 'string' ? r.result.error : '')
const PB = 'app/company/price-book-actions.ts', SUBS = 'app/settings/trade-subcategories-actions.ts', SET = 'app/settings/actions.ts'

/* the demo's records */
const subsRow = () => parse(one(`select value from settings where key = 'trade_subcategories'`)) ?? {}
const listOf = (trade) => subsRow()[trade.toLowerCase()] ?? []
const subOf = (id) => one(`select ifnull(sub_category, 'null') from price_book_items where id = '${id}'`)
const item = (name, extra = '') => one(`select id from price_book_items where name = '${name.replace(/'/g, "''")}' and deleted_at is null ${extra} order by created_at limit 1`)
const KITCHEN = item('Kitchen carpentry, top and bottom cabinets'), PAINT = item('Painting, whole unit'), ELEC = item('Electrical point, new'), DESIGN = item('Design consultation and 3D drawings')
const HAFARY = 'pb-tiles-hafary', SBH = 'pb-tiles-sbh', SKIRT = 'pb-proposal-skirting', VINYL = item('Vinyl flooring, supply and install')
const HAF_VENDOR = one(`select vendor from price_book_items where id = '${HAFARY}'`)   // (the sales demo 2026-12-01, a deliberate change) the item's supplier is read off the record (the demo's suppliers were renamed)
const BOOK_RULE = 'Only an Owner or an Admin changes the price book', TRADES_RULE = 'Only an Owner or an Admin changes the studio’s trades'

;(async () => {
  const KEEP = {
    you: one(`select id from members where is_you = 1`), subs: one(`select ifnull(value, '') from settings where key = 'trade_subcategories'`), trades: one(`select ifnull(value, '') from settings where key = 'trades'`),
    subsAt: one(`select updated_at from settings where key = 'trade_subcategories'`), tradesAt: one(`select updated_at from settings where key = 'trades'`),
    items: Object.fromEntries(sql(`select id || '|' || ifnull(sub_category, '') || '|' || ifnull(category, '') || '|' || ifnull(updated_at, '') || '|' || ifnull(updated_by, '') || '|' || ifnull(folder_id, '') from price_book_items`).split('\n').filter(Boolean).map((l) => { const [id, sub, cat, at, by, folder] = l.split('|'); return [id, { sub, cat, at, by, folder }] })),
    maxChange: Number(one(`select ifnull(max(rowid), 0) from price_book_changes`)), maxNotif: Number(one(`select ifnull(max(rowid), 0) from notifications`)),
  }
  /* (the sales demo 2026-12-01, a deliberate change) the demo's Price book files 19 items under their trades' lists now (R209), where this probe reads the two the Owner filed (Hafary's tiles, the vinyl) and everything else unfiled: it unfiles the rest for the run — the KEEP rows put every sub-category back in finally */
  sql(`update price_book_items set sub_category = null where id not in ('${HAFARY}', '${VINYL}') and sub_category is not null`)
  const browser = await chromium.launch()
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await desk.newPage(); page.setDefaultTimeout(12000)
  const errors = []; page.on('pageerror', (e) => errors.push(e.message))
  try {
    as('dane')

    /* ── 0 · the pure rules ── */
    await step('the pure rules (sub-pure.mts)', async () => {
      let out = ''
      try { out = execSync(`npx tsx --tsconfig tsconfig.json "${path.join(REPO, 'design-source/verify/price-book-subcategories-2026-11-04/sub-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
      const m = /(\d+) passed, (\d+) failed/.exec(out)
      ok(!!m && m[2] === '0' && Number(m[1]) > 15, `sub-pure.mts — ${m ? `${m[1]} passed, ${m[2]} failed` : 'did not run'}`, m ? out.split('\n').filter((l) => l.startsWith('FAIL')).join(' | ') : out.slice(0, 300))
      /* (REG-5072 · REG-5076) a saved column layout meets a new column; the import's header reads Sub-category apart from the trade */
      let out2 = ''
      try { out2 = execSync(`npx tsx --tsconfig tsconfig.json "${path.join(REPO, 'design-source/verify/price-book-subcategories-2026-11-04/sub2-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out2 = String(e.stdout ?? '') + String(e.stderr ?? '') }
      const m2 = /(\d+) passed, (\d+) failed/.exec(out2)
      ok(!!m2 && m2[2] === '0' && Number(m2[1]) >= 18, `sub2-pure.mts — ${m2 ? `${m2[1]} passed, ${m2[2]} failed` : 'did not run'}`, m2 ? out2.split('\n').filter((l) => l.startsWith('FAIL')).join(' | ') : out2.slice(0, 300))
    })

    /* ── 1 · R200 ── */
    await step('R200: three trades with a list, two items filed by the Owner — each with its History row', async () => {
      const s = subsRow()
      ok(JSON.stringify(s.carpentry) === JSON.stringify(['Kitchen cabinets', 'Wardrobes', 'Feature walls', 'TV consoles']) && JSON.stringify(s.tiling) === JSON.stringify(['Floor tiles', 'Wall tiles', 'Bathroom tiles']) && JSON.stringify(s.flooring) === JSON.stringify(['Vinyl', 'Timber', 'Skirting']), 'Carpentry · Tiling · Flooring carry their lists', JSON.stringify(s))
      ok(subOf(HAFARY) === 'Floor tiles' && subOf(VINYL) === 'Vinyl', 'Hafary’s tiles are under Floor tiles, the vinyl under Vinyl')
      ok(one(`select count(*) from price_book_changes where item_id in ('${HAFARY}', '${VINYL}') and changes like '%"subCategory":[null,%' and by = 'dane'`) === '2' && one(`select count(*) from price_book_items where id in ('${HAFARY}', '${VINYL}') and updated_by = 'dane'`) === '2', 'each with its History row, by Dane')
      ok(one(`select count(*) from price_book_items where sub_category is not null`) === '2', 'everything else is unfiled — Suggest has work')
      ok(one(`select count(*) from price_book_changes c join price_book_items i on i.id = c.item_id where c.id like 'pbc-r200-%' and c.at < i.created_at`) === '0', 'no History row before its item was made')
    })

    /* ── 2 · Settings › Trades ── */
    await step('Settings › Quotes & pricing › Trades: a trade’s sub-categories, added and removed with Undo', async () => {
      await go(page, '/settings?section=quotes')
      const card = page.getByTestId('trades'); await card.scrollIntoViewIfNeeded()
      const row = (t) => card.locator('[data-testid="trade"]').filter({ has: page.locator(`button:text-is("${t}"), span:text-is("${t}")`) }).first()
      const carp = row('Carpentry')
      const tokens = await carp.locator('[data-testid="trade-sub"] > span:first-child').allInnerTexts().then((x) => x.map((t) => t.trim()))
      ok(JSON.stringify(tokens) === JSON.stringify(['Kitchen cabinets', 'Wardrobes', 'Feature walls', 'TV consoles']), 'Carpentry’s row lists its four, in their order', JSON.stringify(tokens))
      ok(/Sub-categories/.test(await words(carp.getByTestId('trade-subs'))), '…under a quiet “Sub-categories”')
      const paint = row('Painting')
      const opener = paint.getByTestId('trade-sub-open')
      ok(await paint.getByTestId('trade-subs').count() === 0 && await opener.count() === 1 && (await opener.getAttribute('aria-label')) === 'Add a sub-category to Painting', 'a trade with none keeps one line — “+ Sub-category” beside its name')
      const fade = async () => Number(await opener.evaluate((el) => getComputedStyle(el).opacity))
      await page.mouse.move(5, 5); await settle(page, 300)
      const rest = await fade()
      await paint.hover(); await settle(page, 300)
      ok(rest === 0 && await fade() === 1, 'at a desk it rests unseen until the row is under the pointer', `${rest} → ${await fade()}`)
      await opener.click(); await settle(page, 300)
      ok(await paint.getByTestId('trade-sub-input').count() === 1, '…and opens the add box on its own line')
      await paint.getByTestId('trade-sub-input').press('Escape'); await settle(page, 300)
      ok(await paint.getByTestId('trade-subs').count() === 0 && await paint.getByTestId('trade-sub-open').count() === 1, 'Esc folds it back to one line')
      await carp.getByTestId('trade-sub').first().scrollIntoViewIfNeeded(); await shot(page, '01-trades-1440', { clip: await card.boundingBox().then((b) => ({ x: 0, y: Math.max(0, b.y - 10), width: 1440, height: Math.min(900, b.height + 20) })) })
      /* add */
      await carp.getByTestId('trade-sub-open').click(); await settle(page, 300)
      const input = carp.getByTestId('trade-sub-input')
      await input.fill('wardrobes'); await settle(page, 200)
      ok(/Already in the list as “Wardrobes”/.test(await words(carp.getByTestId('trade-sub-add'))), 'a name already there in another case names the entry, as it is typed')
      await input.fill('Shoe cabinets'); await input.press('Enter')
      ok(await until(() => listOf('Carpentry'), (l) => l.includes('Shoe cabinets')).then((l) => l[l.length - 1] === 'Shoe cabinets'), 'Enter adds it at the list’s end')
      ok(/Shoe cabinets added to Carpentry’s sub-categories/.test(await until(() => snack(page), (t) => /Shoe cabinets added/.test(t))), '…said in the snackbar')
      ok(await carp.getByTestId('trade-sub-input').count() === 1 && await carp.getByTestId('trade-sub-input').inputValue() === '', 'the box stays open, empty, for the next')
      await carp.getByTestId('trade-sub-input').press('Escape'); await settle(page, 300)
      ok(await carp.getByTestId('trade-sub-input').count() === 0, 'Esc closes it')
      await shot(page, '02-trades-added-1440')
      /* remove + Undo */
      const before = listOf('Carpentry')
      await carp.getByRole('button', { name: 'Remove Wardrobes from Carpentry' }).click()
      ok(await until(() => listOf('Carpentry'), (l) => !l.includes('Wardrobes')).then((l) => !l.includes('Wardrobes')), '✕ removes Wardrobes')
      ok(/Wardrobes removed from Carpentry — items filed under it keep it/.test(await until(() => snack(page), (t) => /Wardrobes removed/.test(t))), '…saying the items keep it, with Undo')
      await page.locator('[role="status"]').getByRole('button', { name: 'Undo' }).first().click()
      ok(JSON.stringify(await until(() => listOf('Carpentry'), (l) => l.includes('Wardrobes'))) === JSON.stringify(before), 'Undo puts it back where it was')
      /* the server's own rules */
      const r1 = await call(SUBS, 'addTradeSubCategory', '/settings', ['Carpentry', 'KITCHEN CABINETS'])
      ok(errorOf(r1) === 'Already in the list as “Kitchen cabinets”', 'the server refuses a name already there, in any case', errorOf(r1))
      const r2 = await call(SUBS, 'addTradeSubCategory', '/settings', ['Carpentry', 'x'.repeat(41)])
      ok(errorOf(r2) === 'A sub-category’s name takes up to 40 characters', 'the server refuses over 40 characters', errorOf(r2))
      const r3 = await call(SUBS, 'addTradeSubCategory', '/settings', ['No such trade', 'Anything'])
      ok(/That trade is gone from the list/.test(errorOf(r3)), 'and a trade the studio doesn’t have', errorOf(r3))
      const r4 = await call(SUBS, 'addTradeSubCategory', '/settings', ['Carpentry', '   '])
      ok(errorOf(r4) === 'A sub-category needs a name', 'and an empty name', errorOf(r4))
      /* a rename carries the list */
      const list = listOf('Carpentry')
      await call(SET, 'renameTrade', '/settings', ['Carpentry', 'Carpentry Works'])
      ok(JSON.stringify(listOf('Carpentry Works')) === JSON.stringify(list) && !subsRow().carpentry, 'a trade’s rename carries its list to the new name')
      await call(SET, 'renameTrade', '/settings', ['Carpentry Works', 'Carpentry'])
      ok(JSON.stringify(listOf('Carpentry')) === JSON.stringify(list), '…and back')
      /* someone who doesn't change the trades */
      as('sarah')
      await go(page, '/settings?section=quotes')
      const c2 = page.getByTestId('trades'); await c2.scrollIntoViewIfNeeded()
      const carp2 = c2.locator('[data-testid="trade"]').filter({ hasText: 'Carpentry' }).first()
      ok(await carp2.getByTestId('trade-sub').count() === list.length && await carp2.getByRole('button', { name: /^Remove / }).count() === 0 && await c2.getByTestId('trade-sub-open').count() === 0, 'a Designer reads the lists — no ✕, no Add')
      ok(await c2.locator('[data-testid="trade"]').filter({ hasText: 'Painting' }).getByTestId('trade-subs').count() === 0, '…and a trade with none shows nothing to her')
      const r5 = await call(SUBS, 'addTradeSubCategory', '/settings', ['Carpentry', 'Anything'])
      const r6 = await call(SUBS, 'removeTradeSubCategory', '/settings', ['Carpentry', 'Wardrobes'])
      const r7 = await call(SUBS, 'putBackTradeSubCategory', '/settings', [{ trade: 'Carpentry', name: 'Anything', at: 0 }])
      ok(errorOf(r5) === TRADES_RULE && errorOf(r6) === TRADES_RULE && errorOf(r7) === TRADES_RULE && JSON.stringify(listOf('Carpentry')) === JSON.stringify(list), 'the server refuses her add, remove and put back with the trades’ rule', [errorOf(r5), errorOf(r6), errorOf(r7)].join(' / '))
      as('dane')
      /* back as it was for the blocks below */
      await call(SUBS, 'removeTradeSubCategory', '/settings', ['Carpentry', 'Shoe cabinets'])
    })

    /* ── 3 · the item dialog ── */
    await step('the item dialog’s Sub-category: the trade’s names, a pick, a new one that joins on Save', async () => {
      await go(page, `/company/price-book?open=${KITCHEN}`)
      const dlg = page.getByTestId('item-dialog'); await dlg.waitFor()
      await page.getByTestId('item-more-toggle').click(); await settle(page, 300)
      const field = page.getByTestId('item-sub-category').locator('input')
      await field.click(); await settle(page, 300)
      const listed = (await page.getByTestId('item-sub-category-list').getByRole('menuitemradio').allInnerTexts()).map((s) => s.trim())
      ok(JSON.stringify(listed) === JSON.stringify(['Kitchen cabinets', 'Wardrobes', 'Feature walls', 'TV consoles']), 'focus shows Carpentry’s names', JSON.stringify(listed))
      await field.fill('ward'); await settle(page, 200)
      ok(JSON.stringify((await page.getByTestId('item-sub-category-list').getByRole('menuitemradio').allInnerTexts()).map((s) => s.trim())) === '["Wardrobes"]', 'typing narrows them')
      await shot(page, '03-item-field-1440')
      await page.getByTestId('item-sub-category-list').getByRole('menuitemradio', { name: 'Wardrobes' }).click(); await settle(page, 200)
      ok(await field.inputValue() === 'Wardrobes' && !/Not on Carpentry’s list/.test(await words(page.getByTestId('item-sub-category'))), 'a pick takes the list’s name — nothing new said')
      await field.fill('kitchen CABINETS'); await page.getByTestId('item-dialog').getByLabel('SKU').click(); await settle(page, 200)
      ok(await field.inputValue() === 'Kitchen cabinets', 'a case variant takes the list’s spelling as the field is left')
      await field.fill('Pantry cabinets'); await settle(page, 200)
      ok(/Not on Carpentry’s list yet — it joins the list when you save/.test(await words(page.getByTestId('item-sub-category'))), 'a new name says it joins the list on Save')
      await page.locator('[role="dialog"] button', { hasText: /^Save$/ }).click()
      ok(await until(() => subOf(KITCHEN), (v) => v === 'Pantry cabinets') === 'Pantry cabinets', 'saved on the item')
      ok(await until(() => listOf('Carpentry'), (l) => l.includes('Pantry cabinets')).then((l) => l[l.length - 1] === 'Pantry cabinets'), '…and it joined Carpentry’s list')
      ok(/"subCategory":\[null,"Pantry cabinets"\]/.test(one(`select changes from price_book_changes where item_id = '${KITCHEN}' and rowid > ${KEEP.maxChange} order by rowid desc`)), 'History keeps the change')
      /* an item with no trade: a free field */
      sql(`update price_book_items set category = null where id = '${DESIGN}'`)
      await go(page, `/company/price-book?open=${DESIGN}`)
      await page.getByTestId('item-more-toggle').click(); await settle(page, 300)
      await page.getByTestId('item-sub-category').locator('input').click(); await settle(page, 300)
      ok(await page.getByTestId('item-sub-category-list').count() === 0 && /A line from this item lands under it in its trade’s section/.test(await words(page.getByTestId('item-sub-category'))), 'no trade: no list, the field’s own line')
      await page.keyboard.press('Escape'); await settle(page, 300)
      sql(`update price_book_items set category = '${KEEP.items[DESIGN].cat}' where id = '${DESIGN}'`)
      /* a proposal's new name waits for its approval */
      as('sarah')
      const r = await call(PB, 'updatePriceBookItem', '/company/price-book', [SKIRT, { subCategory: 'Coving' }])
      ok(!errorOf(r) && subOf(SKIRT) === 'Coving' && !listOf('Flooring').includes('Coving'), 'Sarah files her own proposal — the name waits off the list', errorOf(r))
      as('dane')
      await call(PB, 'approvePriceBookItem', '/company/price-book', [SKIRT])
      ok(listOf('Flooring').includes('Coving'), '…and joins Flooring’s list at its approval')
      /* back */
      sql(`update price_book_items set status = 'proposed', reviewed_by = null, reviewed_at = null, sub_category = null where id = '${SKIRT}'`)
      sql(`update price_book_items set sub_category = null where id = '${KITCHEN}'`)
      sql(`update settings set value = '${KEEP.subs.replace(/'/g, "''")}' where key = 'trade_subcategories'`)
    })

    /* ── 4 · Suggest sub-categories ── */
    let undoSnack = ''
    await step('Suggest sub-categories: skipped counted, proposals from the trade only, none when nothing matches, edit, untick, Apply, Undo', async () => {
      sql(`update price_book_items set category = null where id = '${DESIGN}'`)   // one ticked item with no trade
      sql(`update price_book_items set folder_id = null`)   // every item at the top level, so the six can be ticked together (the demo files some in Wet works · Kitchen; put back in finally)
      await go(page, '/company/price-book')
      await page.getByRole('radio', { name: 'List view' }).click().catch(() => {}); await settle(page, 400)
      ok(await page.getByText('Suggest sub-categories', { exact: true }).count() === 0, 'nothing new on the list at rest')
      for (const id of [KITCHEN, SBH, SKIRT, PAINT, HAFARY, DESIGN]) await tick(page, id)
      await settle(page, 300)
      const bar = page.getByRole('toolbar', { name: '6 selected' })
      const labels = (await bar.locator('button').allInnerTexts()).map((s) => s.trim()).filter(Boolean)
      ok(labels[labels.indexOf('Set trade') + 1] === 'Suggest sub-categories' && labels.indexOf('Set trade') >= 0, 'the bulk bar: Suggest sub-categories right after Set trade (1.0’s place)', labels.join(' · '))
      await bar.getByText('Suggest sub-categories', { exact: true }).click()
      const dlg = page.getByRole('dialog', { name: 'Suggest sub-categories' }); await dlg.waitFor()
      await until(() => dlg.getByTestId('sub-row').count(), (n) => n > 0)
      ok(/4 items without a sub-category · 2 skipped \(already filed, no trade\)\. Nothing changes until you apply\./.test(await words(dlg)), 'the head counts the four it read and the two it left alone (filed · no trade)', (await words(dlg)).slice(0, 200))
      const rowOf = (id) => dlg.locator(`[data-testid="sub-row"][data-item="${id}"]`)
      const valueOf = (id) => rowOf(id).getByTestId('sub-field').locator('input').inputValue()
      const ticked = async (id) => (await rowOf(id).getAttribute('data-selected')) !== null
      ok(await valueOf(SBH) === 'Floor tiles' && await ticked(SBH) && /Reads like “Homogeneous tiles 600×600, supply and lay”/.test(await words(rowOf(SBH))), 'SBH’s tiles: Floor tiles, ticked — read like Hafary’s, filed under it')
      ok(await valueOf(KITCHEN) === 'Kitchen cabinets' && await ticked(KITCHEN) && /Its name matches Carpentry’s list/.test(await words(rowOf(KITCHEN))), 'the kitchen carpentry: Kitchen cabinets, from the list')
      ok(await valueOf(SKIRT) === 'Skirting' && await ticked(SKIRT), 'Sarah’s skirting proposal: Skirting')
      ok(await valueOf(PAINT) === '' && !(await ticked(PAINT)) && /Nothing in Painting reads like it — type one, or leave it/.test(await words(rowOf(PAINT))), 'Painting: no proposal, unticked, said')
      const known = (trade) => [...(subsRow()[trade.toLowerCase()] ?? []), ...sql(`select distinct sub_category from price_book_items where lower(category) = lower('${trade}') and sub_category is not null and deleted_at is null`).split('\n').filter(Boolean)]
      ok((await valueOf(SBH) === '' || known('Tiling').includes(await valueOf(SBH))) && known('Carpentry').includes(await valueOf(KITCHEN)) && known('Flooring').includes(await valueOf(SKIRT)), 'every proposal is a name the trade already uses — none invented')
      await shot(page, '04-suggest-1440')
      /* edit one to a new name, untick another */
      const f = rowOf(SBH).getByTestId('sub-field').locator('input')
      await f.fill('Porcelain floor'); await settle(page, 200)
      ok(/Not on Tiling’s list yet — it joins the list when you apply/.test(await words(rowOf(SBH))), 'a new name says it joins the list on Apply')
      await rowOf(SKIRT).locator('[data-testid="sub-why"]').click(); await settle(page, 200)
      ok(!(await ticked(SKIRT)), 'a press on a row unticks it')
      const apply = dlg.getByTestId('sub-apply')
      ok((await apply.innerText()).trim() === 'Apply to 2 items', 'Apply counts what is ticked', await apply.innerText())
      await shot(page, '05-suggest-edited-1440')
      await apply.click()
      undoSnack = await until(() => snack(page), (t) => /filed under a sub-category/.test(t))
      ok(/2 items filed under a sub-category/.test(undoSnack), 'the snackbar: “2 items filed under a sub-category”, with Undo', undoSnack)
      ok(await until(async () => (await dlg.count()) === 0 || !(await dlg.isVisible()), (v) => v, 4000), 'the review closes once the server has it')
      ok(subOf(KITCHEN) === 'Kitchen cabinets' && subOf(SBH) === 'Porcelain floor' && subOf(SKIRT) === 'null' && subOf(PAINT) === 'null' && subOf(HAFARY) === 'Floor tiles', 'the two ticked are filed; the unticked, the empty and the skipped are not')
      ok(listOf('Tiling').includes('Porcelain floor') && listOf('Carpentry').filter((x) => x === 'Kitchen cabinets').length === 1, 'the new name joined Tiling’s list; a listed one isn’t added twice')
      ok(one(`select count(*) from price_book_changes where rowid > ${KEEP.maxChange} and note = 'Suggest sub-categories' and kind = 'edited' and item_id in ('${KITCHEN}', '${SBH}') and by = 'dane'`) === '2', 'one History row each, by Dane')
      await shot(page, '06-applied-1440')
      await page.locator('[role="status"]').getByRole('button', { name: 'Undo' }).first().click()
      ok(await until(() => subOf(SBH), (v) => v === 'null') === 'null' && subOf(KITCHEN) === 'null', 'Undo puts both back as they were')
      ok(!listOf('Tiling').includes('Porcelain floor') && listOf('Carpentry').includes('Kitchen cabinets'), '…the name that joined leaves the list; the listed one stays')
      ok(one(`select count(*) from price_book_changes where rowid > ${KEEP.maxChange} and note = 'Undo' and item_id in ('${KITCHEN}', '${SBH}')`) === '2', 'History keeps both steps')
      /* nothing left to suggest */
      await go(page, '/company/price-book'); await page.getByRole('radio', { name: 'List view' }).click().catch(() => {}); await settle(page, 400)
      await tick(page, HAFARY); await settle(page, 300)
      await page.getByRole('toolbar', { name: '1 selected' }).getByText('Suggest sub-categories', { exact: true }).click()
      const d2 = page.getByRole('dialog', { name: 'Suggest sub-categories' }); await d2.waitFor()
      ok(await until(() => d2.getByTestId('sub-empty').count(), (n) => n === 1) === 1 && /Nothing to suggest/.test(await words(d2)) && await d2.getByTestId('sub-apply').isDisabled(), 'only filed items ticked: “Nothing to suggest”, Apply resting')
      await d2.getByRole('button', { name: 'Cancel' }).click(); await settle(page, 300)
      sql(`update price_book_items set category = '${KEEP.items[DESIGN].cat}' where id = '${DESIGN}'`)
    })

    /* ── 5 · the server's refusals ── */
    await step('the refusals on the server: Marketing, a Designer on the studio’s items, no trade, nothing picked', async () => {
      const bell = Number(one(`select ifnull(max(rowid), 0) from notifications`))
      as('nurul')
      const m1 = await call(PB, 'suggestPriceBookSubCategories', '/company/price-book', [[KITCHEN]])
      const m2 = await call(PB, 'setPriceBookSubCategories', '/company/price-book', [{ picks: [{ id: KITCHEN, subCategory: 'Wardrobes' }] }])
      ok(/^Marketing looks after the studio’s leads/.test(errorOf(m1)) && /^Marketing looks after the studio’s leads/.test(errorOf(m2)) && subOf(KITCHEN) === 'null', 'Marketing: both refused with the workspace’s rule, nothing written', [errorOf(m1), errorOf(m2)].join(' / '))
      as('sarah')
      const s1 = await call(PB, 'suggestPriceBookSubCategories', '/company/price-book', [[KITCHEN, SKIRT]])
      ok(s1.result && s1.result.rows?.length === 1 && s1.result.rows[0].id === SKIRT && s1.result.skipped?.blocked === 1, 'a Designer’s Suggest reads only what she may change (her proposal); the studio’s item is counted as skipped', s1.value.slice(0, 200))
      const s2 = await call(PB, 'setPriceBookSubCategories', '/company/price-book', [{ picks: [{ id: KITCHEN, subCategory: 'Wardrobes' }, { id: SKIRT, subCategory: 'Skirting' }] }])
      ok(s2.result && s2.result.changed === 1 && s2.result.refused?.length === 1 && s2.result.refused[0].why === BOOK_RULE && subOf(KITCHEN) === 'null' && subOf(SKIRT) === 'Skirting', 'her Apply: the studio’s item refused with the book’s rule, her own proposal filed', s2.value.slice(0, 240))
      sql(`update price_book_items set sub_category = null where id = '${SKIRT}'`)
      as('dane')
      sql(`update price_book_items set category = null where id = '${DESIGN}'`)
      const o1 = await call(PB, 'setPriceBookSubCategories', '/company/price-book', [{ picks: [{ id: DESIGN, subCategory: 'Drawings' }] }])
      ok(o1.result && o1.result.changed === 0 && /It has no trade/.test(o1.result.refused?.[0]?.why ?? '') && subOf(DESIGN) === 'null', 'an item with no trade is refused, said', o1.value.slice(0, 200))
      sql(`update price_book_items set category = '${KEEP.items[DESIGN].cat}' where id = '${DESIGN}'`)
      const o2 = await call(PB, 'setPriceBookSubCategories', '/company/price-book', [{ picks: [] }])
      ok(errorOf(o2) === 'Pick a sub-category for at least one item', 'nothing picked: refused', errorOf(o2))
      ok(one(`select count(*) from notifications where rowid > ${bell}`) === '0', 'none of it rings the bell (not metered, nothing to approve)')
    })

    /* ── 6 · a phone and a tablet ── */
    for (const [w, h] of [[390, 844], [768, 1024]]) {
      await step(`${w} touch: the Trades card’s line and the review inside the screen`, async () => {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        const p = await ctx.newPage(); p.setDefaultTimeout(12000)
        await go(p, '/settings?section=quotes')
        const card = p.getByTestId('trades'); await card.scrollIntoViewIfNeeded()
        const carp = card.locator('[data-testid="trade"]').filter({ hasText: 'Carpentry' }).first()
        await carp.getByTestId('trade-subs').scrollIntoViewIfNeeded()
        ok(await carp.getByTestId('trade-sub').count() === 4 && await inside(carp.getByTestId('trade-subs'), w), `${w}: Carpentry’s four inside the screen`)
        const x = carp.getByRole('button', { name: 'Remove Kitchen cabinets from Carpentry' })
        const box = await x.evaluate((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el, '::after'); return { w: r.width, h: r.height, after: s.width } })
        ok(box.w >= 24, `${w}: each token keeps its ✕ (the house touch box)`, JSON.stringify(box))
        const op = card.locator('[data-testid="trade"]').filter({ hasText: 'Painting' }).first().getByTestId('trade-sub-open')
        ok(Number(await op.evaluate((el) => getComputedStyle(el).opacity)) === 1, `${w}: under a finger “+ Sub-category” is always there`)
        await carp.getByTestId('trade-sub-open').tap(); await settle(p, 300)
        ok(await inside(carp.getByTestId('trade-sub-add'), w), `${w}: the add box opens inside the screen`)
        await shot(p, `07-trades-${w}`)
        await carp.getByTestId('trade-sub-input').press('Escape').catch(() => {})
        ok(!(await sideways(p)), `${w}: Settings never scrolls sideways`)
        /* the review */
        await go(p, '/company/price-book')
        if (w >= 768) await p.getByRole('radio', { name: 'List view' }).click().catch(() => {})
        await settle(p, 400)
        await tick(p, KITCHEN); await tick(p, SBH); await settle(p, 400)
        const bar = p.getByRole('toolbar', { name: '2 selected' })
        const sug = bar.getByText('Suggest sub-categories', { exact: true })
        await sug.scrollIntoViewIfNeeded().catch(() => {})
        ok(await sug.count() === 1, `${w}: the bulk bar carries Suggest sub-categories`)
        await sug.click()
        const dlg = p.getByRole('dialog', { name: 'Suggest sub-categories' }); await dlg.waitFor()
        await until(() => dlg.getByTestId('sub-row').count(), (n) => n === 2)
        ok(await inside(dlg, w), `${w}: the review inside the screen${w < 768 ? ' (the house sheet)' : ''}`)
        const r = dlg.locator(`[data-testid="sub-row"][data-item="${SBH}"]`)
        const geo = await r.evaluate((el) => { const f = el.querySelector('[data-testid="sub-field"]').getBoundingClientRect(); const t = el.querySelector('[class*="text"]').getBoundingClientRect(); return { below: f.top >= t.bottom - 1, beside: f.left >= t.right - 1, fw: f.width } })
        ok(w < 768 ? geo.below : geo.beside, `${w}: the box ${w < 768 ? 'under the words' : 'beside the words'}`, JSON.stringify(geo))
        const fieldH = await r.getByTestId('sub-field').locator('input').evaluate((el) => { const s = getComputedStyle(el); return { size: parseFloat(s.fontSize), h: el.closest('[data-kind]')?.getBoundingClientRect().height ?? 0 } })
        ok(fieldH.h >= 44, `${w}: the box takes a finger (the house field, ${Math.round(fieldH.h)} tall)`, JSON.stringify(fieldH))
        await settle(p, 900); await shot(p, `08-suggest-${w}`)
        ok(!(await sideways(p)), `${w}: nothing sideways`)
        await dlg.getByRole('button', { name: 'Cancel' }).click(); await settle(p, 300)
        ok(subOf(KITCHEN) === 'null' && subOf(SBH) === 'null', `${w}: Cancel writes nothing`)
        await ctx.close()
      })
    }

    /* ── 7 · the Items list: the column, search, the filter, the export (the sub-category in the list, REG-5071…5078) ── */
    const subCells = (p) => p.getByTestId('library-row').evaluateAll((rows) => rows.map((r) => r.querySelector('[data-col="subCategory"]')?.textContent?.trim() ?? null))
    const headCols = (p) => p.locator('[role="columnheader"][data-col]').evaluateAll((els) => els.map((e) => e.dataset.col).filter((k) => k !== 'sel' && k !== 'actions'))
    const rowIds = (p) => p.getByTestId('library-row').evaluateAll((rows) => rows.map((r) => r.dataset.kbId))
    const rowOf = (p, id) => p.locator(`[data-testid="library-row"][data-kb-id="${id}"]`)
    const listView = async (p) => { await p.getByRole('radio', { name: 'List view' }).click().catch(() => {}); await settle(p, 400) }
    const optionNames = (p) => p.getByRole('option').evaluateAll((els) => els.map((e) => (e.getAttribute('aria-label') || e.textContent || '').replace(/\b(check|done)\b/g, '').trim()))
    const parseCsv = (t) => { const rows = []; let row = [], cell = '', q = false; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += ch } else if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = '' } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' } else cell += ch } if (cell || row.length) { row.push(cell); rows.push(row) } return rows }
    const KEY = 'om.columns.price-book-items'
    await step('the Items list: a Sub-category column after Trade — shown, its cells, sorted, in Column settings, a layout saved before it', async () => {
      sql(`update price_book_items set folder_id = null`)   // every item at the top level (put back in finally)
      await go(page, '/company/price-book'); await page.evaluate((k) => { try { localStorage.removeItem(k) } catch {} }, KEY); await go(page, '/company/price-book'); await listView(page)
      const cols = await headCols(page)
      ok(cols.includes('subCategory') && (cols.indexOf('category') < 0 || cols[cols.indexOf('category') + 1] === 'subCategory'), 'shown by default at a desk, right after Trade where Trade shows', cols.join(' · '))   // (Settings' tables 2026-11-28, a deliberate change) REG-7182: inside Settings at 1440 the Items table rests Markup and Trade (a press away in Column settings); the saved layout's line below still checks the order
      ok(await page.locator('[role="columnheader"][data-col="subCategory"] [class*="hLabel"]').textContent() === 'Sub-category', 'its head: “Sub-category”')
      ok(await words(rowOf(page, HAFARY).locator('[data-col="subCategory"]')) === 'Floor tiles' && await words(rowOf(page, VINYL).locator('[data-col="subCategory"]')) === 'Vinyl', 'its cells: Hafary’s tiles under Floor tiles, the vinyl under Vinyl (R200)')
      ok(await rowOf(page, PAINT).locator('[data-col="subCategory"]').count() === 1 && await words(rowOf(page, PAINT).locator('[data-col="subCategory"]')) === '', 'an unfiled item’s cell is quiet — the house blank, as Trade’s')
      await page.locator('[role="columnheader"][data-col="subCategory"]').scrollIntoViewIfNeeded(); await shot(page, '09-column-1440')
      const head = page.locator('[role="columnheader"][data-col="subCategory"]')
      await head.getByRole('button').click(); await settle(page, 300)
      let c = await subCells(page)
      ok((await head.getAttribute('aria-sort')) === 'ascending' && JSON.stringify(c.slice(0, 2)) === '["Floor tiles","Vinyl"]' && c.slice(2).every((v) => !v) && c.length > 4, 'sorted ↑: A–Z, the unfiled after', JSON.stringify(c))
      await head.getByRole('button').click(); await settle(page, 300)
      c = await subCells(page)
      ok((await head.getAttribute('aria-sort')) === 'descending' && JSON.stringify(c.slice(-2)) === '["Vinyl","Floor tiles"]' && c.slice(0, -2).every((v) => !v), 'sorted ↓: Z–A, the unfiled first', JSON.stringify(c))
      await head.getByRole('button').click(); await settle(page, 300)
      ok((await head.getAttribute('aria-sort')) === null, 'a third press leaves it unsorted, as its neighbours')
      /* Column settings */
      await page.getByRole('button', { name: 'Column settings' }).first().click(); await settle(page, 500)
      const drawer = page.getByRole('dialog', { name: 'Column settings' }); await drawer.waitFor()
      const labels = (await drawer.locator('li').evaluateAll((lis) => lis.map((li) => li.querySelector('[class*="label"]')?.textContent?.trim() ?? ''))).filter(Boolean)
      ok(labels[labels.indexOf('Trade') + 1] === 'Sub-category', 'Column settings lists it after Trade', labels.join(' · '))
      const sw = () => drawer.locator('label').filter({ has: drawer.locator('[aria-label="Show Sub-category column"]') }).first().click().catch(async () => { await drawer.locator('[aria-label="Show Sub-category column"]').first().click({ force: true }) })
      await sw(); await settle(page, 500)
      ok(!(await headCols(page)).includes('subCategory'), 'one switch takes it off the table, at once (REG-464)')
      await sw(); await settle(page, 500)
      ok((await headCols(page)).includes('subCategory'), '…and puts it back')
      await drawer.getByRole('button', { name: 'Done' }).click(); await settle(page, 300)
      /* a layout saved before the column existed — Vendor moved before Trade, Type off: the member's choices stay, the column joins after Trade */
      const OLD = ['name', 'status', 'kind', 'unit', 'cost', 'markup', 'price', 'waste', 'vendor', 'category', 'used', 'updated', 'by']
      const oldSet = JSON.stringify(OLD.map((k) => ({ key: k, visible: k !== 'waste' && k !== 'kind', pinned: k === 'name' })))
      await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, oldSet])
      await go(page, '/company/price-book'); await listView(page)
      const c2 = await headCols(page)
      ok(JSON.stringify(c2) === JSON.stringify(['name', 'status', 'unit', 'cost', 'markup', 'price', 'vendor', 'category', 'subCategory', 'used', 'updated', 'by']), 'a layout saved before it keeps its choices and takes Sub-category right after Trade (not at the end)', c2.join(' · '))
      ok(await page.evaluate((k) => localStorage.getItem(k), KEY) === oldSet, '…its stored value untouched')
      await page.evaluate((k) => localStorage.removeItem(k), KEY)
    })

    await step('search finds an item by its sub-category’s words, as by its trade', async () => {
      const search = async (q) => { await page.getByRole('button', { name: /^Search items/ }).click().catch(() => {}); await page.getByRole('searchbox').and(page.locator(':not([aria-label="Search settings"])')).first().fill(q); await settle(page, 450); return rowIds(page) }   // (One Settings 2026-11-28, a deliberate change) Settings' list has its own search at the frame's left — the Price book's is the other one
      await go(page, '/company/price-book'); await listView(page)
      ok((await search('zebrawood')).length === 0, 'before: “zebrawood” finds nothing')
      sql(`update price_book_items set sub_category = 'Zebrawood fronts' where id = '${KITCHEN}'`)
      await go(page, '/company/price-book'); await listView(page)
      const r = await search('zebrawood')
      ok(r.length === 1 && r[0] === KITCHEN, 'filed under “Zebrawood fronts”, the kitchen carpentry is found by “zebrawood”', JSON.stringify(r))
      ok((await search('wood fron')).includes(KITCHEN), '…by any part of its words, as the rest of the search reads')
      await shot(page, '10-search-1440')
      ok((await search('flooring')).includes(VINYL), 'its trade still finds an item')
    })

    let csvText = ''
    await step('the Filters: a Sub-category filter after Trade — its choices, one spelling, applied as picked, never narrowed by Trade', async () => {
      sql(`update price_book_items set sub_category = 'floor TILES' where id = '${SBH}'`)   // a listed name in another case
      await go(page, '/company/price-book'); await listView(page)
      await page.getByRole('button', { name: 'Filters', exact: true }).click()
      const f = page.getByTestId('library-facets'); await f.waitFor()
      const y = async (n) => (await f.getByRole('combobox', { name: n }).boundingBox())?.y ?? -1
      ok(await f.getByRole('combobox', { name: 'Sub-category' }).count() === 1 && await y('Trade') < await y('Sub-category') && await y('Sub-category') < await y('Vendor'), 'Filters: Trade · Sub-category · Vendor')
      ok(/^Any sub-category/.test(await words(f.getByRole('combobox', { name: 'Sub-category' }))), 'at rest: “Any sub-category” (the house “Any …”)')
      await f.getByRole('combobox', { name: 'Sub-category' }).click(); await settle(page, 250)
      const opts = await optionNames(page)
      ok(JSON.stringify(opts) === JSON.stringify(['Any sub-category', 'Floor tiles', 'Vinyl', 'Zebrawood fronts']), 'its choices: the names on the studio’s items, A–Z, one spelling each (the trade list’s)', JSON.stringify(opts))
      await page.getByRole('option', { name: 'Floor tiles', exact: true }).click(); await settle(page, 400)
      const ids = await rowIds(page)
      ok(ids.length === 2 && ids.includes(HAFARY) && ids.includes(SBH), 'Floor tiles: Hafary’s and SBH’s (filed “floor TILES”) — applied as picked', JSON.stringify(ids))
      ok(await page.getByRole('button', { name: 'Filters (1 active)' }).count() === 1 && /2 items shown/.test(await words(f)), 'the Filters button counts it; the dialog says “2 items shown”, as for every filter')
      await shot(page, '11-filter-1440')
      await f.getByRole('combobox', { name: 'Trade' }).click(); await page.getByRole('option', { name: 'Carpentry', exact: true }).click(); await settle(page, 350)
      ok((await rowIds(page)).length === 0, 'with Trade: Carpentry the two apply together — nothing')
      await f.getByRole('combobox', { name: 'Sub-category' }).click(); await settle(page, 250)
      ok(JSON.stringify(await optionNames(page)) === JSON.stringify(opts), 'its choices stay all of them with a Trade picked — the house filters never narrow one another')
      await page.getByRole('option', { name: 'Floor tiles', exact: true }).click(); await settle(page, 250)
      await f.getByRole('combobox', { name: 'Trade' }).click(); await page.getByRole('option', { name: 'Tiling', exact: true }).click(); await settle(page, 350)
      const both = await rowIds(page)
      ok(both.length === 2 && both.includes(HAFARY) && both.includes(SBH) && await page.getByRole('button', { name: 'Filters (2 active)' }).count() === 1, 'Trade: Tiling with Floor tiles: the same two, two filters on')
      await page.getByRole('dialog', { name: 'Filters' }).getByRole('button', { name: 'Done' }).click(); await settle(page, 300)
      /* the export — what the list shows: CSV */
      await page.getByRole('button', { name: 'More options', exact: true }).last().click(); await page.getByRole('menuitem', { name: 'Export items…' }).click()
      const dlg = page.getByRole('dialog', { name: 'Export items' }); await dlg.waitFor()
      await dlg.getByText('What the list shows (2)').click()
      const [dl] = await Promise.all([page.waitForEvent('download'), dlg.getByRole('button', { name: 'Export' }).click()])
      csvText = fs.readFileSync(await dl.path(), 'utf8').replace(/^﻿/, '')
      const rows = parseCsv(csvText.trim()); const hd = rows[0] ?? []; const ci = hd.indexOf('Category')
      ok(ci > 0 && hd[ci + 1] === 'Sub-category' && hd[ci + 2] === 'Vendor', 'the export (CSV): Category · Sub-category · Vendor', hd.join(','))
      const byVendor = Object.fromEntries(rows.slice(1).map((r) => [r[ci + 2], r]))
      ok(rows.length === 3 && byVendor[HAF_VENDOR]?.[ci] === 'Tiling' && byVendor[HAF_VENDOR]?.[ci + 1] === 'Floor tiles' && /floor TILES/.test(rows.slice(1).map((r) => r[ci + 1]).join('|')), 'its rows: Hafary’s “Tiling, Floor tiles”, SBH’s sub-category as filed', JSON.stringify(rows.slice(1).map((r) => [r[ci], r[ci + 1], r[ci + 2]])))
      await settle(page, 400)
      /* every item: Excel */
      await page.getByRole('button', { name: 'More options', exact: true }).last().click(); await page.getByRole('menuitem', { name: 'Export items…' }).click()
      const d2 = page.getByRole('dialog', { name: 'Export items' }); await d2.waitFor()
      await d2.getByText(/^All items \(\d+\)/).click()
      await d2.getByRole('combobox', { name: 'Choose file format' }).click(); await page.getByRole('option', { name: 'XLSX', exact: true }).click(); await settle(page, 200)
      const [dx] = await Promise.all([page.waitForEvent('download'), d2.getByRole('button', { name: 'Export' }).click()])
      const xml = fs.readFileSync(await dx.path()).toString('utf8')
      const at = (t) => xml.indexOf(`>${t}</t>`)
      ok(/\.xlsx$/.test(dx.suggestedFilename()) && at('Category') > 0 && at('Category') < at('Sub-category') && at('Sub-category') < at('Vendor'), 'the export (Excel): the header’s Category · Sub-category · Vendor', `${at('Category')} ${at('Sub-category')} ${at('Vendor')}`)
      ok(at('Zebrawood fronts') > 0 && at('Vinyl') > 0 && at('Floor tiles') > 0, '…every item’s sub-category in its cell')
      await settle(page, 400)
    })

    await step('the import leaves the export’s Sub-category column aside — the trade stays the trade', async () => {
      const file = path.join(dir, 'sub2-export.csv'); fs.writeFileSync(file, csvText)
      await page.getByTestId('new-template').click(); await page.getByRole('menuitem', { name: 'Import from a spreadsheet' } /* (the sales demo 2026-12-01, a deliberate change) a ⋮'s verbs carry no “…” */).click(); await page.getByTestId('import-dialog').waitFor()
      await page.getByTestId('import-dialog').locator('input[type=file]').setInputFiles(file)
      const map = page.getByRole('dialog', { name: 'Import into the Price book' }); await map.waitFor(); await settle(page, 500)
      const pick = (n) => words(map.getByRole('combobox', { name: n, exact: true }))
      ok(/^Category/.test(await pick('Category')) && /^Skip this column/.test(await pick('Sub-category')), 'the mapping: Category → Category, Sub-category → Skip this column (it was read as a second Category)', `${await pick('Category')} / ${await pick('Sub-category')}`)
      ok(/2 rows match items already in the Price book/.test(await words(page.getByTestId('import-notes'))), 'the two rows still match their items')
      await shot(page, '12-import-map-1440')
      await map.getByRole('button', { name: 'Cancel' }).click(); await settle(page, 300)
    })

    /* ── 7b · (REG-5081 — his t6 "B") the desk's cards say it too ── */
    await step('1440: a grid card says the sub-category on the trade’s line', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
      const p = await ctx.newPage(); p.setDefaultTimeout(12000)
      await go(p, '/company/price-book')
      await p.getByRole('radio', { name: 'Grid view' }).or(p.getByRole('button', { name: 'Grid view' })).first().click(); await settle(p, 600)
      const card = (id) => p.locator(`[data-testid="library-card"][data-kb-id="${id}"]`)
      await card(HAFARY).scrollIntoViewIfNeeded()
      const meta = await words(card(HAFARY).locator('[class*="cardMeta"]'))
      ok(/Tiling · Floor tiles$/.test(meta), '1440: Hafary’s grid card — “… Tiling · Floor tiles”', meta)
      ok(/Painting$/.test(await words(card(PAINT).locator('[class*="cardMeta"]'))), '1440: an unfiled item’s line ends at its trade', await words(card(PAINT).locator('[class*="cardMeta"]')))
      await shot(p, '12b-card-1440')
      await p.getByRole('radio', { name: 'List view' }).or(p.getByRole('button', { name: 'List view' })).first().click(); await settle(p, 400)   // leave the browser's view as found
      await ctx.close()
    })

    /* ── 8 · the Items list on a phone and a tablet ── */
    await step('390 touch: the card says the sub-category on the trade’s line', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const p = await ctx.newPage(); p.setDefaultTimeout(12000)
      await go(p, '/company/price-book')
      const card = (id) => p.locator(`[data-testid="library-card"][data-kb-id="${id}"]`)
      await card(HAFARY).scrollIntoViewIfNeeded()
      const meta = await words(card(HAFARY).locator('[class*="cardMeta"]'))
      ok(/Tiling · Floor tiles$/.test(meta), '390: Hafary’s card — “… Tiling · Floor tiles”', meta)
      ok(/Painting$/.test(await words(card(PAINT).locator('[class*="cardMeta"]'))), '390: an unfiled item’s line ends at its trade', await words(card(PAINT).locator('[class*="cardMeta"]')))
      await shot(p, '13-card-390')
      ok(!(await sideways(p)), '390: nothing sideways')
      const filters = p.getByRole('button', { name: 'Filters', exact: true })
      if (await filters.count()) {
        await filters.first().tap(); await settle(p, 500)
        const f = p.getByTestId('library-facets')
        ok(await f.getByRole('combobox', { name: 'Sub-category' }).count() === 1 && await inside(f.getByRole('combobox', { name: 'Sub-category' }), 390), '390: the Filters hold Sub-category, inside the screen')
        await shot(p, '14-filters-390')
      } else ok(false, '390: the Filters button is there')
      await ctx.close()
    })
    await step('768 touch: the list carries the column after Trade (this table has no tablet set — the desk’s columns, scrolled sideways inside the list)', async () => {
      const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const p = await ctx.newPage(); p.setDefaultTimeout(12000)
      await go(p, '/company/price-book'); await listView(p)
      const cols = await headCols(p)
      ok(cols[cols.indexOf('category') + 1] === 'subCategory', '768: Sub-category after Trade', cols.join(' · '))
      const h = p.locator('[role="columnheader"][data-col="subCategory"]'); await h.scrollIntoViewIfNeeded(); await settle(p, 300)
      ok(await inside(h, 768) && await words(rowOf(p, VINYL).locator('[data-col="subCategory"]')) === 'Vinyl', '768: scrolled to, its head inside the screen and its cells read')
      const sortBox = await h.getByRole('button').evaluate((el) => { const r = el.getBoundingClientRect(); return Math.round(r.height) })
      ok(sortBox > 0, `768: its head sorts under a finger (${sortBox} tall, the house head)`)
      ok(!(await sideways(p)), '768: the page never scrolls sideways — the list does, inside itself')
      await shot(p, '15-list-768')
      await ctx.close()
    })

    ok(errors.length === 0, 'no page errors at 1440', errors.slice(0, 3).join(' | '))
  } finally {
    /* put everything back */
    sql(`update members set is_you = (id = '${KEEP.you}')`)
    if (KEEP.subs) sql(`update settings set value = '${KEEP.subs.replace(/'/g, "''")}', updated_at = ${KEEP.subsAt} where key = 'trade_subcategories'`); else sql(`delete from settings where key = 'trade_subcategories'`)
    if (KEEP.trades) sql(`update settings set value = '${KEEP.trades.replace(/'/g, "''")}', updated_at = ${KEEP.tradesAt} where key = 'trades'`); else sql(`delete from settings where key = 'trades'`)
    for (const [id, v] of Object.entries(KEEP.items)) sql(`update price_book_items set sub_category = ${v.sub ? `'${v.sub.replace(/'/g, "''")}'` : 'null'}, category = ${v.cat ? `'${v.cat.replace(/'/g, "''")}'` : 'null'}, updated_at = ${v.at || 'null'}, updated_by = ${v.by ? `'${v.by}'` : 'null'}, folder_id = ${v.folder ? `'${v.folder}'` : 'null'} where id = '${id}'`)
    sql(`update price_book_items set status = 'proposed', reviewed_by = null, reviewed_at = null where id = '${SKIRT}'`)
    sql(`delete from price_book_changes where rowid > ${KEEP.maxChange}`)
    sql(`delete from notifications where rowid > ${KEEP.maxNotif}`)
    await browser.close()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
