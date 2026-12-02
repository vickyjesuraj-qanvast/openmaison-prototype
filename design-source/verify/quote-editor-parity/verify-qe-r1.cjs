// Quote editor parity round 1 (REG-623) — Playwright against :3011 on a test copy of the DB.
// (one-home N-16) The vendor steps pick from Company › Finance › Vendors and add to it — the probe adds Hafary and Kim Hock Builders to the
// test copy's directory (never run it on local.db).
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const S = process.env.S, DB = process.env.TESTDB, BASE = 'http://localhost:3011'
const sql = (q) => execSync(`sqlite3 "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
const OM1 = sql(`select id from quotes where number='OM-10001'`)
/* (the sales demo 2026-12-01, a deliberate change) the demo's OM-10001 was rebuilt (its lines, names and ids changed): the probe's five plain lines are the quote's top-level items in the order they sit, and
   its section and a line inside it are read by state — never by an id or a name the demo may change. Their names are read from the records too. */
const _top = sql(`select id from quote_items where quote_id='${OM1}' and parent_id is null and kind='item' order by position`).split('\n').filter(Boolean)
const _sec = sql(`select id from quote_items where quote_id='${OM1}' and kind='group' order by position limit 1`)
const L = { vinyl: _top[0], tv: _top[1], elec: _top[2], haul: _top[3], paint: _top[4], glass: sql(`select id from quote_items where parent_id='${_sec}' order by position limit 1`), bath: _sec }
const NM = (id) => sql(`select name from quote_items where id='${id}'`)
const N = { vinyl: NM(L.vinyl), tv: NM(L.tv), elec: NM(L.elec), haul: NM(L.haul), paint: NM(L.paint) }
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const ELEC_QTY0 = sql(`select qty from quote_items where id='${L.elec}'`)
// the line "from the Price book" carries the vendor the book holds for its trade (the demo's lines carry none of their own)
const VINYL_VENDOR = sql(`select vendor from price_book_items where lower(category) = lower((select category from quote_items where id='${L.vinyl}')) and ifnull(vendor,'') <> '' limit 1`) || sql(`select vendor from price_book_items where ifnull(vendor,'') <> '' limit 1`)
const TV_COST = Number(sql(`select cost_minor from quote_items where id='${L.tv}'`)) / 100, TV_SELL = Math.floor(TV_COST * 50) / 100
/* (the sales demo 2026-12-01, a deliberate change) the line's quantity is not 1 any more: the tooltip speaks in the line's totals (the sell price × its quantity against the cost × its quantity) */
const TV_QTY = Number(sql(`select qty from quote_items where id='${L.tv}'`))
const sgd2 = (n) => n.toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const results = []
const ok = (name, pass, note = '') => { results.push({ name, pass, note }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? ' — ' + note : ''}`) }
async function step(name, fn) { try { await fn() } catch (e) { ok(name, false, e.message.split('\n')[0]) } }
async function ready(page) { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(900) }
async function snack(page, text, timeout = 6000) { await page.getByText(text, { exact: false }).first().waitFor({ timeout }) }
const row = (page, id) => page.locator(`[data-item-id="${id}"]`).first()
async function drawerSwitch(page, label, on) {
  await page.getByRole('button', { name: 'Column settings' }).first().click()   // (the restore 2026-10-31, a deliberate change) R-165: Column settings is the toolbar's tune again
  const sw = page.getByRole('switch', { name: `Show ${label} column` }).first()
  await sw.waitFor()
  if ((await sw.isChecked()) !== on) await sw.locator('xpath=ancestor::label[1]').click().catch(async () => { await sw.click({ force: true }) })
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Done' }).last().click()
  await page.waitForTimeout(500)
}
const waitSave = (page) => page.waitForTimeout(1600)   // the 600 ms autosave + the write

;(async () => {
  // The rebate + one-line marks are set before the page loads, so the editor's own state carries them into its undo snapshots.
  sql(`update quote_items set rebate_minor = 500 where id = '${L.glass}'`)
  sql(`update quote_items set print_one_line = 1 where id = '${L.bath}'`)
  sql(`update quote_items set vendor = '${VINYL_VENDOR.replace(/'/g, "''")}' where id = '${L.vinyl}'`)
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  const shot = (n) => page.screenshot({ path: `${S}/shots-qe/${n}.png` })

  await page.goto(`${BASE}/quotes/${OM1}`); await page.locator('#section-items').waitFor(); await ready(page)

  /* (the restore 2026-10-31) what the calm UI build had taken off the editor's desk, back where it was (R-164 … R-191 — removed-list.md) */
  await step('the restore 2026-10-31: the editor at rest, as before the calm UI build', async () => {
    const head = page.locator('header').first()
    ok('R-183 · R-184: the header carries the Client view eye and the Comments icon at rest', await head.getByRole('button', { name: 'Client view', exact: true }).isVisible() && await head.getByRole('button', { name: 'Comments', exact: true }).isVisible())
    ok('R-185: the state is a tag in the title row', /\bdraft\b/i.test(await head.locator('[class*="chips"]').first().innerText()))
    await head.getByRole('button', { name: 'More options', exact: true }).click(); await page.waitForTimeout(300)
    const rows = (await page.getByRole('menuitem').allInnerTexts()).map((t) => t.split('\n')[0])
    ok('…and the header ⋮ no longer repeats them on the desk', !rows.includes('Comments') && !rows.some((r) => /^Client view/.test(r)) && rows.includes('Edit template'), rows.join(' · '))
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    const card = page.getByTestId('template-card'), cardText = await card.innerText()
    ok('R-188: the Template card says what the template started the quote with', /By trade|Your own sections/.test(cardText) && /Valid for \d+ days/.test(cardText) && /Starts with /.test(cardText), cardText.replace(/\s+/g, ' ').slice(0, 160))
    ok('R-186 · R-187: …with Change · Edit template · Save as template', await card.getByRole('button', { name: 'Change', exact: true }).count() === 1 && await card.getByRole('button', { name: /^Edit template/ }).count() === 1 && await card.getByRole('button', { name: 'Save as template' }).count() === 1) // (the sales demo 2026-11-30, a deliberate change) (W-08) one wording for the act
    const items = page.locator('#section-items')
    await items.scrollIntoViewIfNeeded()
    const tools = ['Undo', 'Redo', 'Column settings', 'Row density', 'Maison AI', 'Expand']
    const seen = await Promise.all(tools.map((n) => items.getByRole('button', { name: n, exact: true }).first().isVisible().catch(() => false)))
    ok('R-164 … R-170: the Items toolbar at rest — Undo · Redo · Column settings · Row density · View by · Maison AI · Expand', seen.every(Boolean) && await items.getByRole('button', { name: /^View by: / }).isVisible() && await items.getByTestId('toolbar-fold').evaluate((el) => el.tagName === 'BUTTON'), tools.filter((_, i) => !seen[i]).join(' · ') || 'all there')
    ok('…and no Items ⋮ on the desk (every row it held is at rest)', await items.getByRole('button', { name: 'More options for Items' }).count() === 0)
    ok('R-177: every section row wears its Section tag', await items.locator('[role="row"][data-group]').count() > 0 && await items.locator('[role="row"][data-group]').filter({ hasText: /SECTION|Section/ }).count() === await items.locator('[role="row"][data-group]').count())
    ok('R-171: the "Price book" link under the table', await items.getByRole('button', { name: 'Price book', exact: true }).isVisible())
    const totals = await page.getByTestId('quote-totals').innerText()
    ok('R-172 · R-173 · R-174: the totals card — Discount, Additional discount, Round prices beside Total', /Discount\s*S\$/.test(totals) && /Additional discount/.test(totals) && await page.getByTestId('quote-totals').getByRole('button', { name: 'Round prices' }).count() === 1, totals.replace(/\s+/g, ' ').slice(0, 140))
    ok('R-181: By trade says what the bars are', /By trade\s*·\s*\d+\s*·\s*share of the subtotal/i.test(await page.getByTestId('items-by-category').innerText()))
    const sumCells = await page.getByRole('row', { name: 'Sum' }).locator('[role="cell"]').allInnerTexts()
    /* (the pending calls build 2026-11-03, a deliberate change — card c02-r182) the sum row keeps every figure; Qty adds up only what shares a unit:
       units that mix read "Mixed units" with each unit's sum in its tooltip, one unit reads its sum and the unit */
    ok('R-182: the sum row keeps its sums — Qty per unit ("Mixed units" when they mix)', sumCells.some((t) => /^S\$[\d,.]+/.test(t.trim())) && (sumCells.some((t) => t.trim() === 'Mixed units') || sumCells.some((t) => /^\d[\d,.]*$/.test(t.trim()))), sumCells.filter((t) => t.trim()).join(' | '))
  })

  await step('columns: Vendor/Sub and Website Link switch on (no coming soon)', async () => {
    await drawerSwitch(page, 'Vendor', true)   // (the calm UI build 2026-10-27, a deliberate change) W-422
    await drawerSwitch(page, 'Website Link', true)
    const heads = await page.getByRole('columnheader').allInnerTexts()
    ok('both heads drawn', heads.some((h) => /^Vendor/i.test(h)) && heads.some((h) => /Website Link/i.test(h)), heads.filter((h) => /vendor|website/i.test(h)).join(' · '))
    ok('the quote keeps them on', /"key":"vendor","on":true/.test(sql(`select items_columns from quotes where id='${OM1}'`)) && /"key":"website","on":true/.test(sql(`select items_columns from quotes where id='${OM1}'`)))
  })

  await step('vendor: a line from My Items shows its vendor (R46)', async () => {
    const t = await row(page, L.vinyl).locator('[data-col="vendor"]').innerText()
    ok(`a line from the Price book reads its vendor (${VINYL_VENDOR})`, t.includes(VINYL_VENDOR), t)
  })

  /* (one-home N-16, a deliberate change of this rule) The cell picks from Company › Finance › Vendors — type-ahead over the directory — not
     from My Items' own list; a name the directory doesn't hold is added to it (F1-Q4: anyone adds a vendor) and lands on the line. */
  await step('vendor: pick one from the vendor directory, type-ahead', async () => {
    const r = row(page, L.elec); await r.scrollIntoViewIfNeeded()
    await r.getByRole('button', { name: `Add a vendor to ${N.elec}` }).click()
    const menu = page.getByRole('menu').last()
    const opts = await menu.getByRole('menuitemradio').allInnerTexts()
    const dir = sql(`select name from vendors where is_active = 1 and merged_into is null order by name`).split('\n').filter(Boolean)
    ok('the menu lists Company › Finance › Vendors', dir.length > 0 && dir.every((v) => opts.some((o) => o.startsWith(v))), opts.join(' · '))
    await shot('01-vendor-menu')
    await menu.locator('input').first().fill('Hafary'); await page.waitForTimeout(250)
    if (dir.includes('Hafary')) await menu.getByRole('menuitemradio', { name: /^Hafary/ }).click()
    else await menu.getByRole('menuitem', { name: 'Add Hafary as a vendor' }).click()
    await waitSave(page)
    ok('stored on the line', sql(`select vendor from quote_items where id='${L.elec}'`) === 'Hafary')
    ok('and Hafary is in the directory', sql(`select count(*) from vendors where name = 'Hafary' and is_active = 1 and merged_into is null`) === '1')
  })

  await step('vendor: Add vendor names a new one — into the directory', async () => {
    const r = row(page, L.tv); await r.scrollIntoViewIfNeeded()
    await r.getByRole('button', { name: `Add a vendor to ${N.tv}` }).click()
    await page.getByRole('menu').last().getByRole('menuitem', { name: /Add vendor/ }).click()
    const dlg = page.getByRole('dialog', { name: 'Add vendor' }); await dlg.waitFor()
    await dlg.getByRole('textbox').first().fill('Kim Hock Builders')
    await dlg.getByRole('button', { name: /Save|Add|Done/ }).last().click()
    await waitSave(page)
    // (sweep S1 · U-04) the vendor added from a line lands on that line at once — no second pick
    ok('and lands on the line', sql(`select vendor from quote_items where id='${L.tv}'`) === 'Kim Hock Builders')
    ok('and in Company › Finance › Vendors', sql(`select count(*) from vendors where name = 'Kim Hock Builders' and is_active = 1`) === '1')
    await r.getByRole('button', { name: new RegExp('^Vendor of ' + esc(N.tv)) }).click()
    const opts = await page.getByRole('menu').last().getByRole('menuitemradio').allInnerTexts()
    ok('the new vendor is offered', opts.some((o) => o.startsWith('Kim Hock Builders')), opts.join(' · '))
    await page.keyboard.press('Escape')
  })

  await step('link: a bare address becomes https and opens', async () => {
    const r = row(page, L.haul); await r.scrollIntoViewIfNeeded()
    const input = r.getByLabel(`Link for ${N.haul}`)
    await input.click(); await input.fill('hafary.com.sg/products/tiles'); await input.press('Tab')
    await waitSave(page)
    ok('stored with https://', sql(`select link from quote_items where id='${L.haul}'`) === 'https://hafary.com.sg/products/tiles')
    const shown = await input.inputValue()
    const open = r.getByRole('link', { name: /^Open hafary\.com\.sg/ })
    ok('the cell shows the short address and an Open link', shown === 'hafary.com.sg/products/…' && (await open.getAttribute('href')) === 'https://hafary.com.sg/products/tiles' && (await open.getAttribute('target')) === '_blank', shown)
  })

  await step('link: text that is not an address is refused, and says why', async () => {
    const r = row(page, L.paint); await r.scrollIntoViewIfNeeded()
    const input = r.getByLabel(`Link for ${N.paint}`)
    await input.click(); await input.fill('see the brochure'); await input.press('Tab')
    await snack(page, 'Not a web address')
    await waitSave(page)
    ok('nothing stored', sql(`select ifnull(link,'') from quote_items where id='${L.paint}'`) === '')
    await shot('02-vendor-link-columns')
  })

  await step('Print as › By client', async () => {
    const before = await page.getByTestId('quote-totals').innerText()
    const r = row(page, L.paint); await r.scrollIntoViewIfNeeded(); await r.hover()
    await r.getByRole('button', { name: `More options for ${N.paint}` }).click()
    const menu = page.getByRole('menu').last()
    await menu.getByRole('menuitem', { name: /^Print as/ }).click()
    await shot('03-print-as-by-client')
    await menu.getByRole('menuitemradio', { name: /By client/ }).click()
    await snack(page, 'The line prints as By client — not counted')
    await waitSave(page)
    ok('stored as client', sql(`select print_as from quote_items where id='${L.paint}'`) === 'client')
    /* (UAT round 2026-11-01, a deliberate change — item 6a) with the table in two blocks the amount is the client block's Total (colTotalIn); the frozen colTotal holds the ⋮ only */
    const totalCell = r.locator('[class*="colTotal"]:not([data-actions])').first()
    const total = await totalCell.innerText()
    const struck = await r.locator('[data-struck]').first().evaluate((e) => getComputedStyle(e).textDecorationLine)
    const FIG = Number((total.match(/S\$([\d,]+\.\d\d)/) || [])[1]?.replace(/,/g, ''))   // (the sales demo 2026-12-01, a deliberate change) the line's total is read from its cell, not a number of the old demo
    ok('the Total cell reads By client over the struck figure', /By client/.test(total) && FIG > 0 && struck === 'line-through', total.replace(/\n/g, ' '))
    const box = await r.locator('[data-struck]').first().boundingBox(), cell = await totalCell.boundingBox()
    ok('the figure sits inside its cell (nothing clipped)', box.x >= cell.x + 4, `${Math.round(box.x)} ≥ ${Math.round(cell.x + 4)}`)
    const after = await page.getByTestId('quote-totals').innerText()
    const sub = (t) => Number((t.match(/Subtotal[\s\S]*?S\$([\d,]+\.\d\d)/) || [])[1]?.replace(/,/g, ''))
    ok('the subtotal drops by the line (its struck total)', Math.abs(sub(before) - sub(after) - FIG) < 0.005, `${sub(before)} → ${sub(after)}`)
  })

  await step('below cost: the tag shows while the Cost column is on', async () => {
    const r = row(page, L.tv); await r.scrollIntoViewIfNeeded()
    const price = r.getByLabel(`Unit price of ${N.tv}`)
    await price.click(); await price.fill(String(TV_SELL)); await price.press('Tab')
    await waitSave(page)
    const tag = r.getByTestId('below-cost')
    ok('Below cost on a line sold under its cost', await tag.isVisible())
    await tag.hover(); await page.waitForTimeout(500)
    await shot('04-below-cost')
    const tip = await page.getByRole('tooltip').last().innerText().catch(() => '')
    ok('its tooltip gives the figures', new RegExp(`Sells for S\\$${esc(sgd2(TV_SELL * TV_QTY))}, costs S\\$${esc(sgd2(TV_COST * TV_QTY))} — S\\$${esc(sgd2((TV_COST - TV_SELL) * TV_QTY))} under its cost`).test(tip), tip)
    ok('no other line wears it', (await page.getByTestId('below-cost').count()) === 1)
    await drawerSwitch(page, 'Cost', false)
    ok('gone with the Cost column', (await r.getByTestId('below-cost').count()) === 0)
    await drawerSwitch(page, 'Cost', true)
    ok('back with it', (await r.getByTestId('below-cost').count()) === 1)
  })

  await step('By category: Share · Margin for the owner', async () => {
    const box = page.getByTestId('items-by-category'); await box.scrollIntoViewIfNeeded()
    const chips = box.getByTestId('bycat-mode')
    ok('the owner has the Share · Margin chips', await chips.isVisible())
    await chips.getByRole('radio', { name: 'Margin' }).click(); await page.waitForTimeout(300)
    const meta = await box.innerText()
    ok('the head says what the margin is', /margin before the quote’s discounts/.test(meta))   // (the restore 2026-10-31, a deliberate change) R-181: the head says what the bars are
    // Carpentry by the lines as stored now (own category on every line): the maths' rule.
    const rows = sql(`select qty, cost_minor, markup_minor, discount_pct, rebate_minor, ifnull(print_as,''), optional, status from quote_items where quote_id='${OM1}' and kind='item' and category='Carpentry'`).split('\n').filter(Boolean).map((l) => l.split('|'))
    let rev = 0, cost = 0
    for (const [q, c, m, d, rb, pa, opt, st] of rows) {
      if (st === 'Declined' || opt === '1' || (pa && pa !== 'behalf')) continue
      const total = Math.round(Number(q) * (Number(c) + Number(m)) * (1 - Number(d) / 100)); const lc = Math.round(Number(q) * Number(c))
      rev += total; cost += lc - Math.min(lc, Math.round(Number(q) * Number(rb)))
    }
    const p = (rev - cost) / rev * 100
    const want = `${p < 10 ? p.toFixed(1) : Math.round(p)}%`
    const carp = box.getByTestId('items-share').filter({ has: page.getByText('Carpentry', { exact: true }) })
    const got = await carp.getByTestId('items-share-margin').innerText()
    ok('Carpentry’s margin matches the lines', got === want, `${got} (want ${want})`)
    await shot('05-by-category-margin')
    await chips.getByRole('radio', { name: 'Share' }).click()
  })

  await step('undo keeps one-line sections, rebates, vendors and links (§8.2 · E-32)', async () => {
    const r = row(page, L.elec); await r.scrollIntoViewIfNeeded()
    const qty = r.getByLabel(`Quantity of ${N.elec}`)
    await qty.click(); await qty.fill('47'); await qty.press('Tab')
    await waitSave(page)
    ok('the edit landed', sql(`select qty from quote_items where id='${L.elec}'`) === '47.0')
    await page.getByRole('button', { name: 'Undo', exact: true }).first().click()   // (the restore 2026-10-31, a deliberate change) R-164
    await page.waitForTimeout(2500)
    const q = sql(`select qty from quote_items where id='${L.elec}'`)
    const one = sql(`select print_one_line from quote_items where id='${L.bath}'`)
    const reb = sql(`select rebate_minor from quote_items where id='${L.glass}'`)
    const ven = sql(`select vendor from quote_items where id='${L.elec}'`)
    const link = sql(`select link from quote_items where id='${L.haul}'`)
    ok('undo wrote the lines back whole', q === ELEC_QTY0 && one === '1' && reb === '500' && ven === 'Hafary' && link === 'https://hafary.com.sg/products/tiles', `qty ${q} · one line ${one} · rebate ${reb} · vendor ${ven} · link ${link}`)
  })

  await step('Preview prints By client and no vendor or link', async () => {
    await page.goto(`${BASE}/quotes/${OM1}/preview`); await ready(page)
    const txt = await page.locator('body').innerText()
    ok('By client prints in place of the amount', /By client/.test(txt))
    ok('the vendor and the link never print', !new RegExp(esc(VINYL_VENDOR) + '|Hafary|hafary\\.com').test(txt))
    await shot('06-preview-by-client')
  })

  await step('bulk Print as offers By client', async () => {
    await page.goto(`${BASE}/quotes/${OM1}`); await page.locator('#section-items').waitFor(); await ready(page)
    const r = row(page, L.haul); await r.scrollIntoViewIfNeeded()
    await r.getByRole('checkbox', { name: new RegExp('Select ' + esc(N.haul)) }).click({ force: true })
    await page.getByRole('button', { name: 'Print as', exact: true }).click()
    const dlg = page.getByRole('dialog').last(); await dlg.waitFor()
    await dlg.getByRole('combobox', { name: /^In place of the amount/ }).click()
    const opts = await page.getByRole('option').allInnerTexts()
    ok('the dialog lists By client', opts.some((o) => /By client/.test(o)), opts.join(' · '))
    await page.keyboard.press('Escape')
    await dlg.getByRole('button', { name: 'Cancel' }).click().catch(async () => { await page.keyboard.press('Escape') })
  })

  /* ── the phone ── */
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const pp = await phone.newPage(); pp.setDefaultTimeout(12000)
  await step('phone: the card and the line sheet', async () => {
    await pp.goto(`${BASE}/quotes/${OM1}?edit=items`); await pp.getByTestId('item-cards').waitFor(); await ready(pp)   // (quotes on the move, a deliberate change of this rule) a phone opens the Quote screen; the cards are the Items screen
    const card = pp.locator(`[data-testid="item-card"][data-item-id="${L.tv}"]`); await card.scrollIntoViewIfNeeded()
    ok('the TV console card says Below cost', (await card.getByTestId('below-cost').count()) === 1)
    await pp.screenshot({ path: `${S}/shots-qe/07-phone-card.png` })
    const el = pp.locator(`[data-testid="item-card"][data-item-id="${L.elec}"]`); await el.scrollIntoViewIfNeeded()
    await el.getByRole('button', { name: `Edit ${N.elec}` }).click()
    const sheet = pp.getByTestId('line-sheet'); await sheet.waitFor(); await pp.waitForTimeout(400)
    await sheet.getByTestId('line-more').click(); await pp.waitForTimeout(300)   // (quotes on the move, a deliberate change of this rule) the vendor, the link and the description sit under the sheet's More
    await sheet.getByLabel('Website Link').scrollIntoViewIfNeeded()
    const vendorVal = await sheet.getByRole('combobox', { name: /^Vendor/ }).innerText().catch(() => '')   // (the calm UI build 2026-10-27, a deliberate change) W-422
    ok('the sheet has Vendor/Sub (Hafary) and Website Link', /Hafary/.test(vendorVal) && (await sheet.getByLabel('Website Link').count()) === 1, vendorVal)
    const d = await sheet.getByRole('button', { name: /^Description/ }).boundingBox()
    ok('the sheet keeps the 16px gutter', Math.round(d.x) === 16 && Math.round(d.x + d.width) === 390 - 16, `${Math.round(d.x)} … ${Math.round(d.x + d.width)}`)
    await pp.screenshot({ path: `${S}/shots-qe/08-phone-line-sheet.png` })
  })
  const narrow = await browser.newContext({ viewport: { width: 320, height: 800 }, isMobile: true, hasTouch: true })
  const np = await narrow.newPage()
  await step('320: no sideways scroll', async () => {
    await np.goto(`${BASE}/quotes/${OM1}?edit=items`); await np.getByTestId('item-cards').waitFor(); await ready(np)   // (quotes on the move, a deliberate change of this rule)
    const w = await np.evaluate(() => document.documentElement.scrollWidth)
    ok('page width ≤ 320', w <= 320, String(w))
  })
  /* (quotes on the move, a deliberate change of this rule) a tablet held sideways shows the working grid on its own column set — Item · Qty · Unit ·
     Unit price · Total, remembered per browser; the desktop's Vendor/Sub and Website Link choice stays the desktop's. Held upright it shows the cards. */
  const tab = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
  const tp = await tab.newPage()
  await step('1024 touch: the working grid on the tablet’s own columns', async () => {
    await tp.goto(`${BASE}/quotes/${OM1}?edit=items`); await tp.locator('#section-items').waitFor(); await ready(tp)   // (quotes on the move, a deliberate change of this rule) a touch tablet opens the Quote screen; Items is its own screen, opened by ?edit=items
    await tp.locator(`[data-item-id="${L.haul}"]`).first().scrollIntoViewIfNeeded()
    await tp.screenshot({ path: `${S}/shots-qe/09-tablet.png` })
    const heads = await tp.locator('[data-touch-grid] [role="columnheader"]').allInnerTexts()
    ok('tablet renders the touch grid with Qty · Unit · Unit Price, no Website Link', heads.some((h) => /Unit Price/i.test(h)) && !heads.some((h) => /Website/i.test(h)), heads.join(' · '))
  })
  await browser.close()
  const failed = results.filter((r) => !r.pass)
  console.log(`\n${results.length - failed.length}/${results.length} passed`)
  process.exit(failed.length ? 1 : 0)
})()
