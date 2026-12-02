// UAT round 2026-11-01 · wave A · R6 — item 6 of the proposal, "What the client sees, and what stays internal" (6a) and "markup that behaves"
// (6b), built as recommended (his "Go with all your recommendations"). One block per row, each asserting its rule — never a count from another
// round:
//  498 · 575 (Urban Home) the internal workspace's worked figures as columns, off until wanted: Total cost (Qty × Cost), GST on cost (None · 9% ·
//        Included, from the vendor until the line picks), Total cost after GST, Profit (Total − cost before GST), Profit %; the Cost cell stays
//        the editable one, Total cost follows it.
//  574 · 609 (Urban Home) the table in two blocks: what the template prints first under "Your client sees" (the Total ending it), then
//        "Internal · never printed" on the light grey after a 2px rule; the ⋮ stays at the right edge.
//  509 · 568 · 593 (Urban Home) Client qty: words printed in place of the quantity ("8+8 ft"), a dash prints nothing; the number keeps the maths;
//        the print and the client's page read it; nothing internal reaches the client's page.
//  502 (Urban Home) a column's tint from the kit (Light · Band), per quote in Column settings, and the template's New quotes default.
//  645 (Urban Home) the calmer default set kept: the new columns start off.
//  349 (Spaces) the Markup cell takes "33%", "×1.25" or "S$95"; a typed % holds when the cost changes (the drift ended); "Back to the trade's".
//  613 (Urban Home) a default markup per trade in Settings › Quotes & pricing › Trades; new lines in the trade start at it; a section sets its own
//        for the quote, its lines on the default follow and a line a designer changed keeps its own (Undo); a line off its default is bold.
//  · cost sight: a member who doesn't see costs gets no internal block, no held % and no default markups; Settings shows no markup column.
//  · the phone's line sheet keeps the two groups; the touch tablet's grid stays client-first; Export Items carries Client qty.
//  · no page errors; no sideways scroll at 390.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3702 NODE_PATH=<repo>/node_modules node verify-uq-r6.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-r6')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3702'
const REPO = process.env.REPO || path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (name, cond, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const ready = async (page) => {
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(700)
  /* (the sales demo 2026-12-01, a deliberate change) audit F10: a Settings card past the module's first rests folded under its head and count — the probe opens every closed card (a press on its head) so the controls it reads are drawn */
  if (/\/settings/.test(page.url())) { await page.evaluate(() => document.querySelectorAll('[data-fold-card]:not([data-open]) button[aria-expanded="false"], [data-testid$="-fold"][data-open="false"] button[aria-expanded="false"]').forEach((b) => b.click())).catch(() => {}); await page.waitForTimeout(300) }
}
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (q, want, ms = 6000) => { const t = Date.now(); let v = one(q); while (v !== want && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const money = (minor) => `S$${(minor / 100).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/* the demo's records, read by name */
const Q = one(`select id from quotes where number = 'OM-10008' and deleted_at is null`)   // Vivien Lee's 4-Room BTO quote: its template prints Qty · Unit and the Total
const TPL = one(`select template_id from quotes where id = '${Q}'`)
const lineId = (name) => one(`select id from quote_items where quote_id = '${Q}' and name = '${name}'`)
const W = lineId('Wardrobe, master bedroom')
const DESK = lineId('Study desk and shelving')
const BEDROOMS = one(`select id from quote_items where quote_id = '${Q}' and kind = 'group' and name = 'Bedrooms'`)
const KITCHEN = one(`select id from quote_items where quote_id = '${Q}' and kind = 'group' and name = 'Kitchen'`)
const OWNER = 'dane', DESIGNER = 'sarah'
const ON = ['qty', 'unit', 'clientQty', 'cost', 'markup', 'unitPrice', 'totalCost', 'costGst', 'costAfterGst', 'profit', 'profitPct']
const colsJson = (on, tints) => JSON.stringify({ details: { description: true, images: true, autonumber: true }, columns: ['type', 'category', 'section', 'qty', 'unit', 'clientQty', 'cost', 'msrp', 'markup', 'margin', 'unitPrice', 'totalCost', 'costGst', 'costAfterGst', 'profit', 'profitPct', 'discount', 'gst', 'room', 'sku', 'color', 'dimensions', 'materials', 'shipping', 'shippingMarkup', 'taxable', 'vendor', 'website', 'rebate'].map((key) => ({ key, on: on.includes(key) })), ...(tints ? { tints } : {}) })

;(async () => {
  if (!Q || !W || !BEDROOMS) { console.error('OM-10008 and its Bedrooms / Wardrobe lines are needed'); process.exit(2) }
  /* what the probe changes, kept to put back */
  const START = Math.floor(Date.now() / 1000) - 5
  const dumpFile = path.join(os.tmpdir(), `uq-r6-${process.pid}.sql`)
  fs.writeFileSync(dumpFile, execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".mode insert quote_items" "select * from quote_items where quote_id = '${Q}'"`).toString())
  const KEEP = {
    quote: sql(`select items_columns, amount_minor, updated_at, status, client_sent_at, link_sent_at from quotes where id = '${Q}'`).split('|'),
    markups: one(`select value from settings where key = 'trade_markups'`) || null,
    costVis: one(`select value from settings where key = 'cost_visibility'`) || null,
    you: one(`select id from members where is_you = 1`),
    tpl: sql(`select draft_json, draft_updated_at from quote_templates where id = '${TPL}'`).split('|'),
    book: sql(`select id, markup_follows_trade, cost_minor, markup_minor, updated_at, updated_by from price_book_items where deleted_at is null and lower(category) = 'carpentry' and status = 'live' limit 1`).split('|'),
  }
  const browser = await chromium.launch()
  const errors = []
  const desk = async (w = 1440, h = 1024) => { const p = await browser.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', (e) => errors.push(`${w}: ${e.message}`)); return p }
  const phone = async (w = 390, h = 844) => { const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${w}t: ${e.message}`)); return p }
  const openEditor = async (p) => {
    await p.goto(`${BASE}/quotes/${Q}`); await ready(p)
    const fold = p.locator('[data-testid="fold-all"]')
    if ((await fold.count()) && (await fold.getAttribute('aria-label')) === 'Expand all') { await fold.click(); await p.waitForTimeout(700) }
    await p.locator('[data-testid="items-band"]').scrollIntoViewIfNeeded().catch(() => {})
  }
  const row = (p, id) => p.locator(`[role="row"][data-item-id="${id}"]`)
  const typeIn = async (p, loc, text) => { await loc.click({ force: true }); await loc.fill(text); await p.keyboard.press('Enter'); await p.waitForTimeout(150) }
  try {
    as(OWNER)
    sql(`delete from settings where key = 'trade_markups'`)
    sql(`update quotes set items_columns = '${colsJson(ON)}' where id = '${Q}'`)

    await step('613 · Settings › Quotes & pricing › Trades: a default markup per trade, typed as a % or a multiplier', async () => {
      const p = await desk()
      await p.goto(`${BASE}/settings?section=quotes`); await ready(p)
      const t = p.locator('[data-testid="trades-table"]')
      await t.scrollIntoViewIfNeeded()
      ok('the trades are the card table with a Default markup column', (await t.getAttribute('data-card-table')) === '' && (await t.locator('[role="columnheader"]', { hasText: 'Default markup' }).count()) === 1)
      const box = (name) => t.locator('[data-testid="trade"]', { hasText: name }).locator('input')
      await box('Carpentry').click(); await box('Carpentry').fill('33%'); await p.keyboard.press('Enter')
      const m1 = await until(`select json_extract(value, '$.carpentry') from settings where key = 'trade_markups'`, '33.0')
      ok('"33%" is kept as Carpentry’s default', m1 === '33.0' || m1 === '33', m1)
      await box('Masonry').click(); await box('Masonry').fill('×1.25'); await p.keyboard.press('Enter')
      const m2 = await until(`select json_extract(value, '$.masonry') from settings where key = 'trade_markups'`, '25.0')
      ok('"×1.25" is kept as Masonry’s 25%', m2 === '25.0' || m2 === '25', m2)
      await box('Electrical').click(); await box('Electrical').fill('lots'); await p.keyboard.press('Enter'); await p.waitForTimeout(800)
      ok('something that is not a markup is refused with the rule', (await t.locator('text=Type a markup like 33% or ×1.33').count()) >= 1 && !one(`select json_extract(value, '$.electrical') from settings where key = 'trade_markups'`))
      await box('Electrical').fill(''); await p.keyboard.press('Enter'); await p.waitForTimeout(500)
      ok('the foot says what a default does', (await p.locator('text=New lines in a trade start with its markup. A section or a line can change it.').count()) === 1)
      await shot(p, 'r6-settings-trades-1440')
      await p.close()
      as(DESIGNER)
      const d = await desk()
      await d.goto(`${BASE}/settings?section=quotes`); await ready(d)
      const dbox = d.locator('[data-testid="trades-table"] [data-testid="trade"]', { hasText: 'Carpentry' }).locator('input')
      ok('a Designer reads the defaults, the box disabled (Owners and Admins change them)', (await dbox.count()) === 1 && (await dbox.isDisabled()))
      await d.close()
      as(OWNER)
    })

    await step('574 · 609 · 498 — the two blocks: what prints first, the internal working after the rule, on the grey', async () => {
      const p = await desk()
      await openEditor(p)
      ok('the band names the two blocks', (await p.locator('[data-testid="band-client"]').textContent()) === 'Your client sees' && (await p.locator('[data-testid="band-internal"]').textContent()) === 'Internal · never printed')
      const head = p.locator('[role="columnheader"]')
      const x = async (sel) => (await p.locator(sel).first().boundingBox())?.x ?? -1
      const clientEnd = await x('[role="columnheader"][data-col="total"]'), firstInternal = await x('[role="columnheader"][data-split]')
      ok('the Total ends the client block, before the rule', clientEnd > 0 && firstInternal > clientEnd, `${clientEnd} / ${firstInternal}`)
      ok('Qty, Unit and Client qty print with this template — the client block', (await head.filter({ hasText: /^Qty/ }).first().getAttribute('data-internal')) === null && (await p.locator('[role="columnheader"][data-col="clientQty"]').getAttribute('data-internal')) === null)
      const bg = await p.locator('[role="columnheader"][data-col="cost"]').evaluate((el) => getComputedStyle(el).backgroundColor)
      ok('Cost sits in the internal block on the light grey', (await p.locator('[role="columnheader"][data-col="cost"]').getAttribute('data-internal')) === '' && bg === 'rgb(242, 242, 242)', bg)
      const split = await p.locator('[role="columnheader"][data-split]').evaluate((el) => getComputedStyle(el).borderLeftWidth)
      ok('a 2px rule between the blocks', split === '2px', split)
      const cell = await row(p, W).locator('[data-col="cost"]').evaluate((el) => getComputedStyle(el).backgroundColor)
      ok('a line’s internal cells wear the grey too', cell === 'rgb(242, 242, 242)', cell)
      ok('the row’s ⋮ stays at the right edge, the Total no longer frozen', (await row(p, W).locator('[data-actions] button[aria-label^="More options"]').count()) === 1)
      await shot(p, 'r6-split-1440')
      /* the worked figures (498 · 575) */
      const qty = Number(one(`select qty from quote_items where id = '${W}'`)), cost = Number(one(`select cost_minor from quote_items where id = '${W}'`))
      const tc = (await row(p, W).locator('[data-col="totalCost"]').textContent()).trim()
      ok('Total cost = Qty × Cost', tc === money(Math.round(qty * cost)), `${tc} vs ${money(Math.round(qty * cost))}`)
      await typeIn(p, row(p, W).locator('input[aria-label^="Cost of"]'), '270')
      const c2 = await until(`select cost_minor from quote_items where id = '${W}'`, '27000')
      ok('the Cost cell is the one typed into', c2 === '27000', c2)
      await p.waitForTimeout(400)
      ok('Total cost follows it', (await row(p, W).locator('[data-col="totalCost"]').textContent()).trim() === money(Math.round(qty * 27000)))
      const total = Number(one(`select round(qty * (cost_minor + markup_minor) * (1 - discount_pct / 100)) from quote_items where id = '${W}'`))
      const vendorGst = (await row(p, W).locator('[data-testid="cost-gst"]').textContent()).trim()
      ok('GST on cost reads None with no vendor', vendorGst.startsWith('None'), vendorGst)
      ok('Profit = Total − cost before GST', (await row(p, W).locator('[data-col="profit"]').textContent()).trim() === money(total - Math.round(qty * 27000)))
      /* the supplier's GST: Included backs it out of the cost, on top adds it */
      await row(p, W).locator('[data-testid="cost-gst"]').click(); await p.locator('[role="menuitemradio"]', { hasText: /^Included/ }).click()
      ok('GST on cost is the line’s own choice', (await until(`select cost_gst from quote_items where id = '${W}'`, 'included')) === 'included')
      await p.waitForTimeout(400)
      const tcost = Math.round(qty * 27000), before = Math.round(tcost / 1.09)
      ok('Included: Total cost after GST is the cost; the profit is on the cost before GST', (await row(p, W).locator('[data-col="costAfterGst"]').textContent()).trim() === money(tcost) && (await row(p, W).locator('[data-col="profit"]').textContent()).trim() === money(total - before))
      await row(p, W).locator('[data-testid="cost-gst"]').click(); await p.locator('[role="menuitemradio"]', { hasText: /^9%/ }).click()
      await until(`select cost_gst from quote_items where id = '${W}'`, 'gst'); await p.waitForTimeout(400)
      ok('9% on top: the cost after GST adds it', (await row(p, W).locator('[data-col="costAfterGst"]').textContent()).trim() === money(tcost + Math.round(tcost * 0.09)))
      await p.close()
    })

    await step('349 · 613 — Markup typed "33%", "×1.25" or "S$95"; a % holds when the cost changes; new lines take the trade’s', async () => {
      const p = await desk()
      await openEditor(p)
      const mk = () => row(p, W).locator('[data-testid="markup-input"]')
      await mk().click()
      ok('the box says how to type it and that a % holds', (await p.locator('[data-testid="markup-hint"]').textContent()).includes('Type 33% · ×1.33 · S$95') && (await p.locator('[data-testid="markup-hint"]').textContent()).includes('A % holds when the cost changes'))
      await mk().fill('40%'); await p.keyboard.press('Tab')
      ok('"40%" is held as the line’s own', (await until(`select markup_pct || '|' || markup_from from quote_items where id = '${W}'`, '40.0|own')) === '40.0|own')
      ok('…its amount worked from the cost', one(`select markup_minor from quote_items where id = '${W}'`) === String(Math.round(27000 * 0.4)))
      await p.waitForTimeout(400)
      ok('a line off its trade’s default reads bold (item 7’s checker sees it)', (await row(p, W).locator('[data-col="markup"] [data-own]').count()) === 1)
      await typeIn(p, row(p, W).locator('input[aria-label^="Cost of"]'), '300')
      { const m = await until(`select markup_minor || '|' || cost_minor || '|' || ifnull(markup_pct,'n') from quote_items where id = '${W}'`, '12000|30000|40.0'); ok('the cost changes and the 40% holds — the drift is gone', m === '12000|30000|40.0', m) }
      await mk().click(); await mk().fill('×1.25'); await p.keyboard.press('Tab')
      ok('"×1.25" is 25%', (await until(`select markup_pct from quote_items where id = '${W}'`, '25.0')) === '25.0')
      await mk().click(); await mk().fill('S$95'); await p.keyboard.press('Tab')
      ok('"S$95" is the line’s own amount — no % held', (await until(`select markup_minor || '|' || ifnull(markup_pct, 'none') from quote_items where id = '${W}'`, '9500|none')) === '9500|none')
      await mk().click()
      await p.waitForTimeout(300)
      const back = p.locator('[data-testid="markup-back"]').last()
      ok('the way back names the trade’s %', (await back.textContent()).trim() === 'Back to the trade’s 33%')
      await back.click()
      ok('Back to the trade’s 33%: on the default again', (await until(`select markup_pct || '|' || markup_from from quote_items where id = '${W}'`, '33.0|default')) === '33.0|default')
      await p.waitForTimeout(400)
      ok('…and the cell says where it comes from', (await row(p, W).locator('[data-testid="markup-from"]').textContent()).trim() === 'trade default')
      /* a new line in a section that stands for the trade starts at its default */
      sql(`update quote_items set category = 'Carpentry' where id = '${KITCHEN}'`)
      await p.reload(); await ready(p)
      const before = new Set(sql(`select id from quote_items where quote_id = '${Q}'`).split('\n'))
      await p.locator(`[data-section-foot="${KITCHEN}"] [data-testid="foot-add-item"]`).click(); await p.waitForTimeout(1500)
      const fresh = sql(`select id from quote_items where quote_id = '${Q}' and kind = 'item'`).split('\n').find((id) => !before.has(id))
      ok('a new line in Carpentry starts on its 33%', !!fresh && one(`select markup_pct || '|' || markup_from from quote_items where id = '${fresh}'`) === '33.0|default')
      if (fresh) {
        await row(p, fresh).locator('input[aria-label="Item name"]').fill('Shoe cabinet'); await p.waitForTimeout(200)
        await typeIn(p, row(p, fresh).locator('input[aria-label^="Cost of"]'), '100')
        ok('its cost typed, the markup is 33% of it', (await until(`select markup_minor from quote_items where id = '${fresh}'`, '3300')) === '3300')
      }
      await shot(p, 'r6-markup-1440')
      await p.close()
    })

    await step('613 · a section’s own markup — its lines on the default follow, a changed line keeps its own, Undo', async () => {
      sql(`update quote_items set markup_pct = 20, markup_from = 'own', markup_minor = round(cost_minor * 0.2) where id = '${DESK}'`)
      const p = await desk()
      await openEditor(p)
      await row(p, BEDROOMS).locator('[data-testid="section-markup"]').click()
      const dlg = p.locator('[role="dialog"]', { hasText: 'Section markup' })
      await dlg.locator('input').fill('35%'); await dlg.locator('[data-testid="section-markup-save"]').click()
      ok('the section keeps its own 35%', (await until(`select markup_pct from quote_items where id = '${BEDROOMS}'`, '35.0')) === '35.0')
      ok('its line on the default follows', (await until(`select markup_pct from quote_items where id = '${W}'`, '35.0')) === '35.0')
      ok('the line a designer changed keeps its 20%', one(`select markup_pct from quote_items where id = '${DESK}'`) === '20.0')
      await p.waitForTimeout(300)
      ok('the snackbar says what it left alone', (await p.locator('text=/kept their own/').count()) >= 1, (await p.locator('[role="status"], [aria-live]').allTextContents()).join(' | ').slice(0, 200))
      await shot(p, 'r6-section-markup-1440')
      await p.locator('button[class*="snackbar"][class*="action"]', { hasText: 'Undo' }).last().click()
      ok('Undo takes the section’s markup back', (await until(`select ifnull(markup_pct, 'none') from quote_items where id = '${BEDROOMS}'`, 'none')) === 'none' && (await until(`select markup_pct from quote_items where id = '${W}'`, '33.0')) === '33.0')
      await p.close()
    })

    await step('509 · 568 · 593 — Client qty prints in the quantity’s place; a dash prints nothing; the number keeps the maths', async () => {
      const p = await desk()
      await openEditor(p)
      const qty = one(`select qty from quote_items where id = '${W}'`)
      const cq = row(p, W).locator('[data-testid="client-qty"]')
      ok('an empty Client qty shows the quantity that prints, grey', (await cq.getAttribute('placeholder')) === String(Number(qty)))
      await typeIn(p, cq, '8+8 ft')
      ok('the words are kept apart from the number', (await until(`select qty_text from quote_items where id = '${W}'`, '8+8 ft')) === '8+8 ft' && one(`select qty from quote_items where id = '${W}'`) === qty)
      await p.close()
      const v = await desk()
      await v.goto(`${BASE}/quotes/${Q}/preview`); await ready(v); await v.waitForTimeout(1200)
      const line = v.locator(`tr[data-line-id="${W}"]`).first()
      const text = (await line.textContent()) ?? ''
      ok('the print reads "8+8 ft" where the quantity was (Qty · Unit column)', text.includes('8+8 ft') && !text.includes(`${Number(qty)} ft run`), text.slice(0, 120))
      await line.scrollIntoViewIfNeeded(); await shot(v, 'r6-preview-client-qty-1440')
      sql(`update quote_items set qty_text = '—' where id = '${W}'`)
      await v.reload(); await ready(v); await v.waitForTimeout(1200)
      const t2 = (await v.locator(`tr[data-line-id="${W}"]`).first().textContent()) ?? ''
      ok('a dash prints nothing in the quantity’s place', !t2.includes('ft run') && !t2.includes('8+8') && !t2.includes('—'), t2.slice(0, 120))
      await v.close()
      sql(`update quote_items set qty_text = '8+8 ft' where id = '${W}'`)
      /* the client's own page — only what prints, nothing internal */
      sql(`update quotes set status = 'Sent to Client', client_sent_at = strftime('%s','now'), link_sent_at = strftime('%s','now') where id = '${Q}'`)
      const c = await phone()
      await c.goto(`${BASE}/confirm/${Q}`); await ready(c); await c.waitForTimeout(800)
      const html = await c.content()
      ok('the client’s page reads the Client qty', html.includes('8+8 ft'))
      ok('…and is sent no held %, rule or supplier’s GST', !/markupPct|markupFrom|costGst/.test(html))
      await c.locator('text=8+8 ft >> visible=true').first().scrollIntoViewIfNeeded().catch(() => {})
      await shot(c, 'r6-client-confirm-390')
      await c.context().close()
    })

    await step('502 · 645 — a column’s tint from the kit, per quote and as the template’s default; the new columns start off', async () => {
      sql(`update quotes set items_columns = null where id = '${Q}'`)
      const p = await desk()
      await openEditor(p)
      await p.locator('button[aria-label="Add column"]').first().click(); await p.waitForTimeout(600)
      const drawer = p.locator('[role="dialog"]', { hasText: 'Column settings' })
      for (const name of ['Client qty', 'Total cost', 'GST on cost', 'Total cost after GST', 'Profit', 'Profit %']) {
        const sw = drawer.locator('li', { has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) }).locator('input[type="checkbox"], [role="switch"]').first()
        ok(`645 · ${name} is in Column settings, off until wanted`, (await sw.count()) === 1 && !(await sw.isChecked()))
      }
      const tints = drawer.locator('[data-testid="column-tints"]')
      await tints.locator('[role="checkbox"], button', { hasText: /^Unit price$/ }).first().click()
      await tints.locator('[role="checkbox"], button', { hasText: /^Total$/ }).first().click()
      await tints.locator('[role="radio"], button', { hasText: /^Band$/ }).first().click()
      await p.waitForTimeout(900)
      const t = await until(`select json_extract(items_columns, '$.tints.unitPrice') || '|' || json_extract(items_columns, '$.tints.total') from quotes where id = '${Q}'`, 'band|band')
      ok('the quote keeps its tinted columns', t === 'band|band', t)
      await drawer.locator('button', { hasText: 'Done' }).click(); await p.waitForTimeout(400)
      const band = one(`select json_extract(value, '$.kit.colors.band') from settings where key = 'brand'`) || one(`select json_extract(value, '$.colors.band') from settings where key = 'brand'`)
      const bg = await p.locator('[role="columnheader"][data-col="total"]').evaluate((el) => getComputedStyle(el).backgroundColor)
      const hex = (rgb) => '#' + rgb.match(/\d+/g).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase()
      ok('the Total wears the kit’s Band fill', !!band && hex(bg) === band.toUpperCase(), `${bg} vs ${band}`)
      await shot(p, 'r6-tint-1440')
      await p.close()
      /* the template's New quotes tab: the studio's default */
      const e = await desk()
      await e.goto(`${BASE}/templates/${TPL}?tab=new-quotes`); await ready(e); await e.waitForTimeout(800)
      const pick = e.locator('[data-testid="column-tints"]')
      ok('the template’s New quotes tab offers the tints', (await pick.count()) === 1)
      await pick.locator('[role="checkbox"], button', { hasText: /^Total$/ }).first().click(); await e.waitForTimeout(1800)
      const dj = one(`select json_extract(draft_json, '$.defaults.tints.total') from quote_templates where id = '${TPL}'`)
      ok('…kept as the template’s default (it reaches new quotes once published)', dj === 'light', dj)
      await shot(e, 'r6-template-tints-1440')
      await e.close()
    })

    await step('cost sight — a member who doesn’t see costs gets no internal block, no held %, no defaults', async () => {
      sql(`update quotes set items_columns = '${colsJson(ON)}' where id = '${Q}'`)
      sql(`update quote_items set markup_pct = 40, markup_from = 'own', markup_minor = round(cost_minor * 0.4) where id = '${W}'`)
      sql(`insert into settings(key, value, updated_at) values('cost_visibility', '{"designer":false,"manager":false}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
      as(DESIGNER)
      const p = await desk()
      await p.goto(`${BASE}/quotes/${Q}`); await ready(p)
      const html = await p.content()
      ok('no Cost, Total cost or Profit column', (await p.locator('[role="columnheader"][data-col="cost"], [role="columnheader"][data-col="profit"], [role="columnheader"][data-col="totalCost"]').count()) === 0)
      ok('the held % never reaches their browser (a % beside a price gives the cost away)', !/"markupPct":40/.test(html))
      await p.goto(`${BASE}/settings?section=quotes`); await ready(p)
      ok('Settings › Trades shows them no default markups', (await p.locator('[data-testid="trades-table"]').getAttribute('data-no-markup')) === '')
      await p.close()
      as(OWNER)
      if (KEEP.costVis) sql(`update settings set value = '${KEEP.costVis}' where key = 'cost_visibility'`); else sql(`delete from settings where key = 'cost_visibility'`)
    })

    await step('the phone’s line sheet keeps the two groups; the touch tablet stays client-first; no sideways scroll', async () => {
      const p = await phone()
      await p.goto(`${BASE}/quotes/${Q}?edit=items`); await ready(p)
      await p.locator(`[data-testid="item-card"][data-item-id="${W}"] button[aria-label^="Edit"]`).click(); await p.waitForTimeout(700)
      const sheet = p.locator('[data-testid="line-sheet"]')
      ok('"Your client sees" with Qty, Unit and Client qty', (await sheet.locator('[data-testid="sheet-client"]').textContent()).includes('Client qty'))
      ok('"Internal · never printed" on its tint, with the profit', (await sheet.locator('[data-testid="sheet-internal"]').textContent()).includes('Profit'))
      const mk = sheet.locator('[data-testid="sheet-internal"] input').nth(1)
      await mk.click(); await mk.fill('30%'); await p.keyboard.press('Enter')
      ok('the sheet’s Markup takes "30%"', (await until(`select markup_pct from quote_items where id = '${W}'`, '30.0')) === '30.0')
      await shot(p, 'r6-sheet-390')
      const sw = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      ok('no sideways scroll at 390', sw <= 0, sw)
      await p.context().close()
      const t = await phone(1024, 768)
      await t.goto(`${BASE}/quotes/${Q}?edit=items`); await ready(t)
      ok('the touch tablet’s grid has no split — its five columns are the client’s', (await t.locator('[data-testid="items-band"]').count()) === 0)
      await t.context().close()
    })

    await step('the Price book: an item follows its trade’s default markup, or keeps its own', async () => {
      if (!KEEP.book[0]) { ok('a live Carpentry item to open', false); return }
      sql(`insert into settings(key, value, updated_at) values('trade_markups', '{"carpentry":33}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
      const p = await desk()
      await p.goto(`${BASE}/company/price-book?open=${KEEP.book[0]}`); await ready(p); await p.waitForTimeout(600)
      const dlg = p.locator('[role="dialog"]').last()
      const row = dlg.locator('[data-testid="book-follows-trade"]')
      ok('the item dialog offers its trade’s markup', (await row.count()) === 1 && (await row.textContent()).includes('Follow the Carpentry markup · 33%'))
      await row.locator('label, input').first().click({ force: true }); await p.waitForTimeout(200)
      await dlg.locator('button', { hasText: /^Save$/ }).first().click()
      ok('…kept on the item', (await until(`select markup_follows_trade from price_book_items where id = '${KEEP.book[0]}'`, '1')) === '1')
      ok('…its markup 33% of its cost', one(`select markup_minor = round(cost_minor * 0.33) from price_book_items where id = '${KEEP.book[0]}'`) === '1')
      await p.close()
    })

    await step('Export Items carries the Client qty', async () => {
      const p = await desk()
      await openEditor(p)
      await p.locator('button', { hasText: /^Export…$/ }).first().click(); await p.waitForTimeout(500)
      const dlg = p.locator('[role="dialog"]').last()
      /* CSV is the dialog's own first format */
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), dlg.locator('button', { hasText: /^Export$/ }).click()])
      const file = await dl.path()
      const body = fs.readFileSync(file, 'utf8')
      ok('the sheet has a Client qty column with the words', /Client qty/.test(body) && body.includes('8+8 ft'), body.slice(0, 160))
      await p.close()
    })

    ok('no page errors', errors.length === 0, errors.join(' | '))
  } finally {
    /* put back what was changed */
    sql(`delete from quote_items where quote_id = '${Q}'`)
    execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${dumpFile}"`)
    fs.rmSync(dumpFile, { force: true })
    const [cols, amount, upd, status, csent, lsent] = KEEP.quote
    const v = (x) => (x === '' ? 'null' : `'${x.replace(/'/g, "''")}'`)
    sql(`update quotes set items_columns = ${v(cols)}, amount_minor = ${amount || 0}, updated_at = ${upd || 'null'}, status = ${v(status)}, client_sent_at = ${csent || 'null'}, link_sent_at = ${lsent || 'null'} where id = '${Q}'`)
    if (KEEP.markups) sql(`update settings set value = ${v(KEEP.markups)} where key = 'trade_markups'`); else sql(`delete from settings where key = 'trade_markups'`)
    if (KEEP.costVis) sql(`update settings set value = ${v(KEEP.costVis)} where key = 'cost_visibility'`); else sql(`delete from settings where key = 'cost_visibility'`)
    sql(`update quote_templates set draft_json = ${v(KEEP.tpl[0] ?? '')}, draft_updated_at = ${KEEP.tpl[1] || 'null'} where id = '${TPL}'`)
    if (KEEP.you) as(KEEP.you)
    if (KEEP.book[0]) { sql(`update price_book_items set markup_follows_trade = ${KEEP.book[1] || 0}, cost_minor = ${KEEP.book[2]}, markup_minor = ${KEEP.book[3]}, updated_at = ${KEEP.book[4] || 'null'}, updated_by = ${v(KEEP.book[5] ?? '')} where id = '${KEEP.book[0]}'`); sql(`delete from price_book_changes where item_id = '${KEEP.book[0]}' and at >= ${START}`) }
    await browser.close()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
