// The pending calls build (2026-11-03) · package QP — Quotes: the print, templates and the brand kit. Vicky answered the drawn report's 98 cards
// "As recommended" and said "go ahead and build"; one block per card, each asserting its rule (never a count from another round):
//  c02-r225     a details row whose fields all come out empty leaves the client's paper (the Preview, the paper viewer at 390); the template
//               editor's canvas keeps every row (REG-3257 again, on the paper only).
//  c30          a trade's note takes the rich editor (bold, lists, the kit's colours, no picture) and prints formatted under its section; the
//               Trades table's "On the print" reads its plain words; a plain note prints as before.
//  c31          Save as template builds the quote's What your client sees into the new template's design, and the dialog says so.
//  c32          Items table › More options › Text styles › "Bold the spec words in descriptions", off by default; on, the print bolds 1.0's patterns.
//  c34          a S$0 line's Unit price follows "A line that costs nothing prints" (Nothing / Inclusive leave it blank, 0.00 prints 0.00).
//  v1-hex       Brand kit › Colours › "+ Add a colour" (Gold, #B8860B); the line's Highlight › lists "Gold text" and ends with "Add a colour to the
//               kit…"; the print follows the kit; the template editor's kit-only pickers list it and end with the door; a Designer reads the rule.
//  v1x-date-zero  Dates print as › "07 September 2026": a single-digit day prints with two digits.
//  v1x-pay-mark   The percentage › "Before the words, unless they say it": a stage whose words carry its share skips it; another keeps it.
//  p1-c7        a payment schedule template may open with a fixed fee (Bill Deposit as % · S$, "Fixed fee (S$)", "Fee + 100%"); a quote that takes it
//               starts with the fee; the quote's "Save this split as a template" no longer rests on a fee.
// Run against `next start` on a scratch copy of the demo DB — never local.db. Everything it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3934 NODE_PATH=<repo>/node_modules node verify-pc-qp.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'qp')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3934'
/* every statement goes in on stdin — a design's JSON holds "$" and quotes a shell would read */
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: q, maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const esc = (s) => String(s).replace(/'/g, "''")
const dump = (table, where) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: `.mode insert ${table}\nselect * from ${table} where ${where};` }).toString()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 800) => {
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms)
  /* (the sales demo 2026-12-01, a deliberate change) audit F10: a Settings card past the module's first rests folded under its head and count — the probe opens every closed card so the controls it reads are drawn */
  if (/\/settings/.test(page.url())) { await page.evaluate(() => document.querySelectorAll('[data-fold-card]:not([data-open]) button[aria-expanded="false"], [data-testid$="-fold"][data-open="false"] button[aria-expanded="false"]').forEach((b) => b.click())).catch(() => {}); await page.waitForTimeout(300) }
}
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (q, test, ms = 9000) => { const t = Date.now(); let v = one(q); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }

/* the demo's records, read by what they are */
const TPL_EMAIL = one(`select id from quote_templates where deleted_at is null and status = 'published' and design_json like '%{client_email}%' and design_json like '%"kind":"kv"%' order by name limit 1`)   // 4-Room BTO
let Q_NO_EMAIL = one(`select q.id from quotes q join leads l on l.id = q.lead_id where q.kind = 'quote' and q.deleted_at is null and q.template_id = '${TPL_EMAIL}' and coalesce(l.email, '') = '' order by q.number limit 1`)   // Vivien Lee's OM-10008
/* (the sales demo 2026-12-01, a deliberate change) every lead whose quote sits on that template has an email now (R209): the probe takes that lead's email off for the run (the state it needs) and puts it back in `finally` */
let EMAIL_WAS = null
if (!Q_NO_EMAIL) {
  const r = one(`select q.id || '|' || l.id || '|' || coalesce(l.email, '') from quotes q join leads l on l.id = q.lead_id where q.kind = 'quote' and q.deleted_at is null and q.template_id = '${TPL_EMAIL}' order by q.number limit 1`).split('|')
  if (r[0]) { EMAIL_WAS = { lead: r[1], email: r[2] }; sql(`update leads set email = null where id = '${r[1]}'`); Q_NO_EMAIL = r[0] }
}
/* (the sales demo 2026-12-01, a deliberate change) R209 made "Demo Studio Quotation" the studio's default template and put the demo's quotes on "Default Quote PDF" / "4-Room BTO": the template the probe prints its quotes through is the published one most live quotes sit on (the default one when quotes sit on it) */
const TPL_DEF = one(`select t.id from quote_templates t where t.deleted_at is null and t.status = 'published' order by (select count(*) from quotes q where q.template_id = t.id and q.kind = 'quote' and q.deleted_at is null) desc, t.is_default desc, t.name limit 1`)   // Default Quote PDF
const ON_DEF = sql(`select id || '|' || number || '|' || created_at from quotes where kind = 'quote' and deleted_at is null and template_id = '${TPL_DEF}' and status not in ('Confirmed', 'Signed') order by number`).split('\n').filter(Boolean).map((r) => r.split('|'))
const Q_ZERO = one(`select q.id from quotes q where q.template_id = '${TPL_DEF}' and q.kind = 'quote' and q.deleted_at is null and q.status not in ('Confirmed', 'Signed') and exists (select 1 from quote_items i where i.quote_id = q.id and i.name like 'Haulage%') and exists (select 1 from quote_items i where i.quote_id = q.id and i.category = 'Carpentry') order by q.number limit 1`)   // OM-10006
const LINE_ZERO = one(`select id from quote_items where quote_id = '${Q_ZERO}' and name like 'Haulage%' limit 1`)
const LINE_TILES = one(`select id from quote_items where quote_id = '${Q_ZERO}' and kind = 'item' and name like '%tiles%' order by position limit 1`)
/* (the sales demo 2026-12-01, a deliberate change) the demo's quote on the default template has no Painting line now (R209): the probe takes a plain priced line of it — its name read off the record — where it used the painting one */
const LINE_PAINT = one(`select id from quote_items where quote_id = '${Q_ZERO}' and kind = 'item' and parent_id is null and name not like 'Haulage%' and cost_minor > 0 order by position limit 1`)
const PAINT_NAME = one(`select name from quote_items where id = '${LINE_PAINT}'`)
/* a quote on the default template dated on a day under 10, and one whose schedule the probe may reword */
/* (2026-11-19, a probe fix) the demo's days move with the day of a restore: when no quote on the default template falls before the 10th, the
   first one that isn't a Draft is dated the 7th of its own month on this scratch copy — put back in `finally` */
let Q_DAY = (ON_DEF.find((r) => new Date(Number(r[2]) * 1000).getDate() < 10) ?? [])[0] ?? ''
let DAY_WAS = null
if (!Q_DAY) {
  const r = ON_DEF.find((x) => one(`select status from quotes where id = '${x[0]}'`) !== 'Draft') ?? ON_DEF[0]
  if (r) { const d = new Date(Number(r[2]) * 1000); d.setDate(7); DAY_WAS = { id: r[0], at: r[2] }; sql(`update quotes set created_at = ${Math.floor(d.getTime() / 1000)} where id = '${r[0]}'`); Q_DAY = r[0] }
}
const Q_PAY = (ON_DEF.find((r) => one(`select count(*) from quote_payments where quote_id = '${r[0]}'`) !== '0' && one(`select status from quotes where id = '${r[0]}'`) === 'Draft') ?? [])[0] ?? ''
const FIRST_PAY = one(`select id from quote_payments where quote_id = '${Q_PAY}' order by position limit 1`)
const SPLIT = one(`select id from payment_templates where deleted_at is null and rows_json like '%"pct":20%' and rows_json like '%"pct":40%' limit 1`)   // 20/40/40
const SPLIT_NAME = one(`select name from payment_templates where id = '${SPLIT}'`)
const YOU = one(`select id from members where is_you = 1`)
const DESIGNER = one(`select id from members where role = 'Designer' and is_active = 1 order by name limit 1`)
const NEW_TPL_NAME = 'Probe — what the client sees'

const designOf = (tid) => JSON.parse(one(`select design_json from quote_templates where id = '${tid}'`))
const putDesign = (tid, d) => sql(`update quote_templates set design_json = '${esc(JSON.stringify(d))}' where id = '${tid}';`)
const editDesign = (tid, fn) => { const d = designOf(tid); fn(d); putDesign(tid, d) }
const itemsOf = (d) => d.blocks.find((b) => b.kind === 'items')
const paymentsOf = (d) => d.blocks.find((b) => b.kind === 'payments')

;(async () => {
  ok(!!TPL_EMAIL && !!Q_NO_EMAIL, 'the demo has a template whose details print {client_email} and a quote on it whose lead has no email')
  ok(!!TPL_DEF && !!Q_ZERO && !!LINE_ZERO && !!Q_DAY && !!Q_PAY && !!SPLIT, 'the default template, a quote on it with a Haulage line, a quote dated before the 10th, a draft with a schedule, the 20/40/40 split')
  /* what the probe touches, as found */
  const keep = dump('quote_templates', `id in ('${TPL_DEF}', '${TPL_EMAIL}')`) + dump('quote_items', `quote_id = '${Q_ZERO}'`) + dump('quote_payments', `quote_id in ('${Q_PAY}', '${Q_ZERO}')`)
    + dump('payment_templates', `id = '${SPLIT}'`) + dump('settings', `key in ('brand', 'trade_notes', 'project_invoices')`)
  /* the quotes themselves are put back column by column (deleting a quote row would take what hangs from it) */
  const keepQuotes = sql(`select 'update quotes set client_view_json = ' || quote(client_view_json) || ', updated_at = ' || quote(updated_at) || ' where id = ' || quote(id) || ';' from quotes where id in ('${Q_NO_EMAIL}', '${Q_PAY}', '${Q_ZERO}');`)
  const KEEP = { stages: one(`select count(*) from stage_logs`), leads: one(`select group_concat(stage) from (select stage from leads order by id)`), you: YOU, templates: one(`select count(*) from quote_templates`), texts: one(`select count(*) from quote_text_templates`), splits: one(`select count(*) from payment_templates`) }
  const errors = []
  const browser = await chromium.launch()
  const desk = await (await browser.newContext({ viewport: { width: 1440, height: 1024 } })).newPage()
  desk.on('pageerror', (e) => errors.push(`${desk.url()} — ${e.message}`))
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage()
  phone.on('pageerror', (e) => errors.push(`${phone.url()} — ${e.message}`))
  const kvLabels = (page) => page.locator('table[data-lines] tr').evaluateAll((rows) => rows.map((r) => (r.querySelector('td')?.textContent ?? '').trim()))
  const lineRow = (page, words) => page.locator('tr[data-line]').filter({ hasText: words }).first()
  try {
    /* ── c02-r225 ── */
    await step('c02-r225 · the client’s paper leaves an empty details row off; the editor’s canvas keeps it', async () => {
      await desk.goto(`${BASE}/quotes/${Q_NO_EMAIL}/preview`); await settle(desk, 1800)
      const labels = await kvLabels(desk)
      ok(labels.length > 0 && !labels.includes('Email:'), 'the Preview (1440): no “Email:” row over a blank', labels.join(' · '))
      ok(labels.includes('IC No:') && labels.includes('Name:'), 'rows with a value stay; “IC No:” still prints its SXXXX (REG-3646)')
      await shot(desk, 'c02-r225-preview-1440', { clip: { x: 0, y: 0, width: 1440, height: 520 } })
      await desk.goto(`${BASE}/templates/${TPL_EMAIL}?quote=${Q_NO_EMAIL}`); await settle(desk, 2500)
      const edit = await kvLabels(desk)
      ok(edit.includes('Email:'), 'the template editor’s canvas, previewed with the same quote: the row stays, so it is still placed and edited', edit.join(' · '))
      await shot(desk, 'c02-r225-editor-1440')
      await phone.goto(`${BASE}/quotes/${Q_NO_EMAIL}/preview?paper=1`); await settle(phone, 2000)
      const ph = await kvLabels(phone)
      ok(!ph.includes('Email:'), 'the paper at 390 leaves it off too', ph.join(' · '))
      await shot(phone, 'c02-r225-paper-390')
    })

    /* ── c34 ── */
    await step('c34 · a S$0 line’s Unit price follows “A line that costs nothing prints”', async () => {
      sql(`update quote_items set cost_minor = 0, markup_minor = 0 where id = '${LINE_ZERO}';`)
      editDesign(TPL_DEF, (d) => { const b = itemsOf(d); const c = b.columns.find((x) => x.key === 'unitPrice'); if (c) c.on = true; else b.columns.splice(b.columns.length - 1, 0, { key: 'unitPrice', label: 'Rate', on: true, width: 24, align: 'right' }); b.zeroAmount = 'blank' })
      await desk.goto(`${BASE}/quotes/${Q_ZERO}/preview`); await settle(desk, 1800)
      const blank = (await lineRow(desk, 'Haulage').innerText()).replace(/\s+/g, ' ')
      const priced = (await lineRow(desk, PAINT_NAME).innerText()).replace(/\s+/g, ' ')
      ok(!/0\.00/.test(blank) && /\d,?\d*\.\d\d/.test(priced), `Nothing: the S$0 line prints no “0.00” under Rate (“${blank}”); a priced line keeps its Rate`)
      await lineRow(desk, 'Haulage').scrollIntoViewIfNeeded(); await shot(desk, 'c34-nothing-1440')
      await phone.goto(`${BASE}/quotes/${Q_ZERO}/preview?paper=1`); await settle(phone, 2000)
      ok(!/0\.00/.test((await lineRow(phone, 'Haulage').innerText().catch(() => '')).replace(/\s+/g, ' ')), 'the paper at 390: the same blank Rate')
      await lineRow(phone, 'Haulage').scrollIntoViewIfNeeded().catch(() => {}); await shot(phone, 'c34-paper-390')
      editDesign(TPL_DEF, (d) => { itemsOf(d).zeroAmount = 'Inclusive' })
      await desk.reload(); await settle(desk, 1500)
      const incl = (await lineRow(desk, 'Haulage').innerText()).replace(/\s+/g, ' ')
      ok((incl.match(/Inclusive/g) ?? []).length === 1 && !/0\.00/.test(incl), `Inclusive: the word once, in the amount column; the Rate blank (“${incl}”)`)
      editDesign(TPL_DEF, (d) => { itemsOf(d).zeroAmount = '0.00' })
      await desk.reload(); await settle(desk, 1500)
      const zero = (await lineRow(desk, 'Haulage').innerText()).replace(/\s+/g, ' ')
      ok((zero.match(/0\.00/g) ?? []).length >= 2, `“0.00” prints 0.00 under Rate and Amount (“${zero}”)`)
    })

    /* ── v1x-date-zero ── */
    await step('v1x-date-zero · Dates print as › “07 September 2026”', async () => {
      const at = new Date(Number(one(`select created_at from quotes where id = '${Q_DAY}'`)) * 1000)
      const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
      const long = `${at.getDate()} ${MONTHS[at.getMonth()]} ${at.getFullYear()}`
      editDesign(TPL_DEF, (d) => { d.page.dateFormat = 'longPad' })
      await desk.goto(`${BASE}/quotes/${Q_DAY}/preview`); await settle(desk, 1800)
      const text = await desk.locator('main, body').first().innerText()
      ok(text.includes(`0${long}`), `the quote of ${long} prints “0${long}”`)
      await shot(desk, 'v1x-date-zero-preview-1440', { clip: { x: 0, y: 0, width: 1440, height: 520 } })
      await phone.goto(`${BASE}/quotes/${Q_DAY}/preview?paper=1`); await settle(phone, 2000)
      ok((await phone.locator('body').innerText()).includes(`0${long}`), 'the paper at 390 reads the same')
      await shot(phone, 'v1x-date-zero-paper-390')
      editDesign(TPL_DEF, (d) => { d.page.dateFormat = 'long' })
      await desk.reload(); await settle(desk, 1500)
      const t2 = await desk.locator('main, body').first().innerText()
      ok(t2.includes(long) && !t2.includes(`0${long}`), `the long date as before: “${long}”`)
      await desk.goto(`${BASE}/templates/${TPL_DEF}`); await settle(desk, 2500)
      await desk.getByRole('button', { name: /^Page setup/ }).first().click().catch(() => {}); await desk.waitForTimeout(300)
      await desk.getByLabel('Dates print as').first().click(); await desk.waitForTimeout(300)
      ok(await desk.getByRole('option', { name: '07 September 2026' }).count() === 1, 'the editor’s Dates print as offers “07 September 2026”')
      await shot(desk, 'v1x-date-zero-editor-1440')
      await desk.keyboard.press('Escape')
    })

    /* ── v1x-pay-mark ── */
    await step('v1x-pay-mark · The percentage › “Before the words, unless they say it”', async () => {
      sql(`update quote_payments set description = '10% deposit upon signing' where id = '${FIRST_PAY}';`)
      editDesign(TPL_DEF, (d) => { paymentsOf(d).pctAt = 'auto' })
      await desk.goto(`${BASE}/quotes/${Q_PAY}/preview`); await settle(desk, 1800)
      const items = await desk.locator('li').evaluateAll((ls) => ls.map((l) => (l.textContent ?? '').replace(/\s+/g, ' ').trim()))
      const dep = items.find((t) => t.includes('deposit upon signing')) ?? ''
      const mid = items.find((t) => t.includes('50% completion')) ?? ''
      ok((dep.match(/10%/g) ?? []).length === 1, `the deposit worded with its 10% prints it once (“${dep}”)`)
      ok(/30%/.test(mid), `a stage whose words carry another figure keeps its share (“${mid}”)`)
      await desk.locator('li').filter({ hasText: 'deposit upon signing' }).first().scrollIntoViewIfNeeded().catch(() => {}); await shot(desk, 'v1x-pay-mark-preview-1440')
      await phone.goto(`${BASE}/quotes/${Q_PAY}/preview`); await settle(phone, 2000)
      const ph = (await phone.locator('body').innerText()).replace(/\s+/g, ' ')
      ok(ph.includes('10% deposit upon signing') && !/10% deposit upon signing\s*[-·]?\s*10%/.test(ph), 'the phone’s reading cards: the deposit’s share not repeated')
      await phone.getByText('10% deposit upon signing').first().scrollIntoViewIfNeeded().catch(() => {}); await shot(phone, 'v1x-pay-mark-reading-390')
      editDesign(TPL_DEF, (d) => { delete paymentsOf(d).pctAt })
      await desk.reload(); await settle(desk, 1500)
      const dep2 = (await desk.locator('li').evaluateAll((ls) => ls.map((l) => (l.textContent ?? '').replace(/\s+/g, ' ')))).find((t) => t.includes('deposit upon signing')) ?? ''
      ok((dep2.match(/10%/g) ?? []).length === 2, `a template that doesn’t pick it prints as today (“${dep2.trim()}”)`)
      await desk.goto(`${BASE}/templates/${TPL_DEF}`); await settle(desk, 2500)
      await desk.getByRole('button', { name: /^Payment schedule/ }).first().click(); await desk.waitForTimeout(500)
      await desk.getByLabel('The percentage').first().click(); await desk.waitForTimeout(300)
      ok(await desk.getByRole('option', { name: 'Before the words, unless they say it' }).count() === 1, 'the editor offers “Before the words, unless they say it”')
      await shot(desk, 'v1x-pay-mark-editor-1440')
      await desk.keyboard.press('Escape')
    })

    /* ── c32 ── */
    await step('c32 · “Bold the spec words in descriptions”, off by default', async () => {
      const add = (id, more) => sql(`update quote_items set description = coalesce(description, '') || '${esc(more)}', description_html = null where id = '${id}';`)
      add(LINE_TILES, '\n> Size: 600mm x 600mm\nUp to $4.20 psf allowance for your tile choice')
      add(LINE_PAINT, '\nNIPPON Odourless All-in-One, colour of your choice')
      editDesign(TPL_DEF, (d) => { const b = itemsOf(d); b.descriptions = 'full'; delete b.boldSpecs })
      await desk.goto(`${BASE}/quotes/${Q_ZERO}/preview`); await settle(desk, 1800)
      ok(await desk.locator('b[data-spec]').count() === 0, 'off (unset): plain descriptions print plain')
      editDesign(TPL_DEF, (d) => { itemsOf(d).boldSpecs = true })
      await desk.reload(); await settle(desk, 1800)
      const bold = await desk.locator('b[data-spec]').allInnerTexts()
      ok(bold.includes('600mm x 600mm'), 'on: the value after “> Size:” prints bold (not the words before it)', bold.join(' | '))
      ok(bold.some((t) => /^Up to \$4\.20 psf$/.test(t)), '“Up to $4.20 psf” prints bold')
      ok(bold.some((t) => t.startsWith('NIPPON Odourless')), 'a NIPPON line prints bold whole')
      await lineRow(desk, 'tiles').scrollIntoViewIfNeeded(); await shot(desk, 'c32-bold-1440')
      await phone.goto(`${BASE}/quotes/${Q_ZERO}/preview?paper=1`); await settle(phone, 2000)
      ok(await phone.locator('b[data-spec]').count() >= 3, 'the paper at 390 bolds them too')
      await phone.locator('b[data-spec]').first().scrollIntoViewIfNeeded().catch(() => {}); await shot(phone, 'c32-paper-390')
      ok(sql(`select description from quote_items where id = '${LINE_TILES}'`).includes('> Size: 600mm x 600mm') && !sql(`select coalesce(description_html, '') from quote_items where id = '${LINE_TILES}'`), 'the stored words are untouched (plain, no formatting written)')
      editDesign(TPL_DEF, (d) => { delete itemsOf(d).boldSpecs })
      await desk.goto(`${BASE}/templates/${TPL_DEF}`); await settle(desk, 2500)
      await desk.getByRole('button', { name: /^Items table/ }).first().click(); await desk.waitForTimeout(500)
      await desk.getByRole('button', { name: /^More options/ }).last().click(); await desk.waitForTimeout(400)
      const sw = desk.getByLabel('Bold the spec words in descriptions')
      ok(await sw.count() >= 1 && !(await sw.first().isChecked()), 'Items table › More options › Text styles: the switch, off')
      await desk.getByText('Bold the spec words in descriptions').first().scrollIntoViewIfNeeded(); await desk.waitForTimeout(300); await shot(desk, 'c32-switch-1440')
    })

    /* ── c30 ── */
    await step('c30 · a trade’s note takes bold, lists and kit colours, and prints formatted', async () => {
      await desk.goto(`${BASE}/settings?section=quotes`); await settle(desk, 2000)
      await desk.getByRole('button', { name: /^Carpentry$/ }).first().click(); await desk.waitForTimeout(500)
      const dlg = desk.getByTestId('trade-dialog')
      await dlg.waitFor({ timeout: 8000 })
      const box = desk.getByTestId('trade-note').locator('[contenteditable="true"]')
      ok(await box.count() === 1, 'the Note is the rich editor')
      ok(await desk.getByTestId('trade-note').getByRole('button', { name: 'Picture' }).count() === 0, 'no picture button')
      ok((await desk.getByRole('dialog').innerText()).includes('Bold, lists and your kit’s colours print as you see them here.'), 'the help line says what prints')
      await box.click(); await desk.keyboard.press('Meta+A'); await desk.keyboard.press('Backspace')
      await desk.keyboard.type('All carpentry in ')
      await desk.getByTestId('trade-note').getByRole('button', { name: 'Bold' }).click()
      await desk.keyboard.type('18 mm marine-grade plywood')
      await desk.getByTestId('trade-note').getByRole('button', { name: 'Bold' }).click()
      await desk.keyboard.type(' with laminate finish.')
      await shot(desk, 'c30-dialog-1440')
      await phone.goto(`${BASE}/settings?section=quotes`); await settle(phone, 2000)
      await phone.getByRole('button', { name: /^Carpentry$/ }).first().click().catch(() => {}); await phone.waitForTimeout(800)
      ok(await phone.getByTestId('trade-note').locator('[contenteditable="true"]').count() === 1 && await phone.evaluate(() => document.documentElement.scrollWidth <= 390), 'at 390: the same editor, no sideways scroll')
      await shot(phone, 'c30-dialog-390')
      await desk.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
      const note = await until(`select json_extract(value, '$.carpentry') from settings where key = 'trade_notes'`, (v) => /<(b|strong)>/.test(v))
      ok(/<(b|strong)>18 mm marine-grade plywood<\/(b|strong)>/.test(note), 'saved as the allowlist’s HTML, its bold kept', note)
      sql(`update settings set value = json_set(value, '$.plumbing', 'Plumbing note in plain words') where key = 'trade_notes';`)
      await desk.goto(`${BASE}/quotes/${Q_ZERO}/preview`); await settle(desk, 1800)
      const html = await desk.evaluate(() => { const el = [...document.querySelectorAll('div, td')].reverse().find((x) => x.textContent?.startsWith('All carpentry in') && x.innerHTML.includes('plywood')); return el?.innerHTML ?? '' })
      ok(/<(b|strong)[^>]*>18 mm marine-grade plywood/.test(html), 'the print: the note under Carpentry with its bold', html.slice(0, 160))
      ok((await desk.locator('body').innerText()).includes('Plumbing note in plain words'), 'a plain note prints as it did')
      await desk.getByText('All carpentry in').first().scrollIntoViewIfNeeded(); await shot(desk, 'c30-print-1440')
      await desk.goto(`${BASE}/settings?section=quotes`); await settle(desk, 2000)
      const onPrint = desk.locator('[data-testid="trade"]').filter({ hasText: 'Carpentry' }).first().getByText('On the print')
      await onPrint.hover(); await desk.waitForTimeout(700)
      const tip = (await desk.getByRole('tooltip').allInnerTexts()).join(' ')
      ok(tip.includes('18 mm marine-grade plywood') && !tip.includes('<'), `the Trades table’s “On the print” reads its plain words (“${tip.slice(0, 80)}”)`)
    })

    /* ── c31 ── */
    await step('c31 · Save as template keeps what the client sees on the quote', async () => {
      sql(`update quotes set client_view_json = '${esc(JSON.stringify({ columns: { qtyUnit: false }, descriptions: false }))}' where id = '${Q_NO_EMAIL}';`)
      const before = one(`select design_json from quote_templates where id = '${TPL_EMAIL}'`)
      await desk.goto(`${BASE}/quotes/${Q_NO_EMAIL}`); await settle(desk, 2500)
      await desk.getByRole('button', { name: 'More options', exact: true }).first().click(); await desk.waitForTimeout(300)
      await desk.getByRole('menuitem', { name: /^Save as template/ }).click()
      const dlg = desk.getByRole('dialog', { name: 'Save as template' }); await dlg.waitFor({ timeout: 8000 })
      const words = (await dlg.innerText()).replace(/\s+/g, ' ')
      ok(words.includes('as its defaults — and what your client sees on it: Qty · Unit hidden, no item descriptions.'), 'the help line names what the client sees', words.slice(0, 260))
      await desk.waitForTimeout(400); await shot(desk, 'c31-dialog-1440')
      await dlg.getByRole('textbox', { name: /Template name/ }).fill(NEW_TPL_NAME)
      await dlg.getByRole('button', { name: 'Save as template' }).click() // (the sales demo 2026-11-30, a deliberate change) (W-08) the payments dialog’s confirm
      const id = await until(`select id from quote_templates where name = '${esc(NEW_TPL_NAME)}'`, (v) => !!v)
      ok(!!id, 'the draft is made')
      const draft = JSON.parse(one(`select draft_json from quote_templates where id = '${id}'`) || '{}')
      const items = draft.design?.blocks?.find((b) => b.kind === 'items')
      ok(items && items.columns.find((c) => c.key === 'qtyUnit')?.on === false && items.descriptions === 'none', 'its Items table prints the way the quote did: Qty · Unit off, no descriptions')
      ok(one(`select design_json from quote_templates where id = '${TPL_EMAIL}'`) === before, 'the source template is untouched')
      await desk.goto(`${BASE}/templates/${id}`); await settle(desk, 2500)
      ok((await desk.locator('body').innerText()).includes('3 columns'), 'the new draft’s Items table reads “3 columns”')
      await shot(desk, 'c31-draft-1440')
      await phone.goto(`${BASE}/templates/${id}`); await settle(phone, 2500); await shot(phone, 'c31-draft-390')
    })

    /* ── v1-hex ── */
    await step('v1-hex · the studio’s own named colour in the kit, every kit colour menu, and the print', async () => {
      await desk.goto(`${BASE}/company/templates/brand`); await settle(desk, 2000)
      ok((await desk.locator('#colours').innerText()).includes('Seven named colours every template refers to by name, and your own'), 'the Colours card’s line names the studio’s own')
      await desk.getByTestId('add-own-colour').click()
      await desk.getByTestId('own-colour-name').fill('Gold'); await desk.getByTestId('own-colour-hex').fill('#B8860B')
      await shot(desk, 'v1-hex-add-1440')
      await desk.getByTestId('own-colour-save').click(); await desk.waitForTimeout(300)
      ok(await desk.getByTestId('own-colour').count() === 1, 'Gold stands after the seven')
      await desk.getByRole('button', { name: 'Save changes' }).click()
      const own = await until(`select json_extract(value, '$.kit.own') from settings where key = 'brand'`, (v) => v.includes('Gold'))
      ok(/"key":"own1".*"name":"Gold".*"hex":"#B8860B"/.test(own), 'saved with the kit as own1 · Gold · #B8860B', own)
      await desk.locator('#colours').scrollIntoViewIfNeeded(); await shot(desk, 'v1-hex-kit-1440')
      await desk.goto(`${BASE}/company/templates/brand?add=colour&from=%2Fquotes`); await settle(desk, 1500)
      ok(await desk.getByRole('dialog', { name: 'Add a colour' }).count() === 1, 'arriving from “Add a colour to the kit…”, the new colour’s dialog is open')
      await desk.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
      /* the line's Highlight › */
      await desk.goto(`${BASE}/quotes/${Q_ZERO}`); await settle(desk, 2500)
      await desk.getByRole('button', { name: `More options for ${PAINT_NAME}` }).first().click({ force: true }); await desk.waitForTimeout(300)
      await desk.getByRole('menuitem', { name: /^Highlight/ }).click(); await desk.waitForTimeout(300)
      ok(await desk.getByRole('menuitemradio', { name: 'Gold text' }).count() === 1, 'Highlight › lists “Gold text”')
      ok(await desk.getByTestId('add-kit-colour').count() === 1, 'and ends with “Add a colour to the kit…”')
      await shot(desk, 'v1-hex-highlight-1440')
      await desk.getByRole('menuitemradio', { name: 'Gold text' }).click()
      const hl = await until(`select highlight from quote_items where id = '${LINE_PAINT}'`, (v) => v === 'own1')
      ok(hl === 'own1', 'the line holds the kit key, never a hex', hl)
      await desk.goto(`${BASE}/quotes/${Q_ZERO}/preview`); await settle(desk, 1800)
      const color = await lineRow(desk, PAINT_NAME).evaluate((tr) => getComputedStyle(tr.querySelector('td')).color)
      ok(color === 'rgb(184, 134, 11)', `the print colours it Gold (${color})`)
      sql(`update settings set value = json_set(value, '$.kit.own[0].hex', '#2E7D32') where key = 'brand';`)
      await desk.reload(); await settle(desk, 1500)
      const after = await lineRow(desk, PAINT_NAME).evaluate((tr) => getComputedStyle(tr.querySelector('td')).color)
      ok(after === 'rgb(46, 125, 50)', `change it in the kit and the line follows (${after})`)
      /* the template editor's kit-only pickers */
      await desk.goto(`${BASE}/templates/${TPL_DEF}`); await settle(desk, 2500)
      await desk.getByRole('button', { name: /^Items table/ }).first().click(); await desk.waitForTimeout(500)
      await desk.getByRole('button', { name: /^More options/ }).last().click(); await desk.waitForTimeout(400)
      ok(await desk.locator('[data-own-colour="own1"]').count() >= 1, 'a kit colour picker lists the studio’s own')
      ok(await desk.getByTestId('add-kit-colour').count() >= 1, 'and ends with the door to the kit')
      await desk.locator('[data-own-colour="own1"]').first().scrollIntoViewIfNeeded(); await desk.waitForTimeout(300); await shot(desk, 'v1-hex-picker-1440')
      /* a Designer reads the rule */
      if (DESIGNER) {
        sql(`update members set is_you = 0; update members set is_you = 1 where id = '${DESIGNER}';`)
        await desk.reload(); await settle(desk, 2500)
        await desk.getByRole('button', { name: /^Items table/ }).first().click(); await desk.waitForTimeout(500)
        await desk.getByRole('button', { name: /^More options/ }).last().click(); await desk.waitForTimeout(400)
        const door = desk.getByTestId('add-kit-colour').first()
        ok((await door.getAttribute('aria-disabled')) === 'true', 'for a Designer the door is refused')
        await door.hover(); await desk.waitForTimeout(700)
        ok((await desk.getByRole('tooltip').allInnerTexts()).join(' ').includes('Only an Owner or an Admin changes the company details and the brand kit'), 'and says the brand kit’s rule')
        sql(`update members set is_you = 0; update members set is_you = 1 where id = '${YOU}';`)
      }
      /* the phone: the brand kit at 390 */
      await phone.goto(`${BASE}/company/templates/brand`); await settle(phone, 2000)
      await phone.locator('#colours').scrollIntoViewIfNeeded()
      ok(await phone.evaluate(() => document.documentElement.scrollWidth <= 390), 'no sideways scroll at 390')
      await shot(phone, 'v1-hex-kit-390')
    })

    /* ── p1-c7 ── */
    await step('p1-c7 · a fixed fee first in a payment schedule template', async () => {
      sql(`insert into settings (key, value, updated_at) values ('project_invoices', '{"feeFirst":true}', ${Math.floor(Date.now() / 1000)}) on conflict(key) do update set value = json_set(value, '$.feeFirst', json('true'));`)
      await desk.goto(`${BASE}/templates/payments/${SPLIT}`); await settle(desk, 2000)
      ok((await desk.locator('body').innerText()).includes('Shares of the quote’s total — or a fixed fee first, then shares of what it leaves.'), 'the card’s line says a fee may come first')
      const sw = desk.getByTestId('template-fee-switch')
      ok(await sw.count() === 1 && (await sw.innerText()).includes('%'), 'the first payment takes the quote’s “Bill Deposit as  % · S$”')
      await sw.getByRole('radio', { name: 'S$' }).click(); await desk.waitForTimeout(300)
      await desk.getByTestId('template-fee').fill('2000'); await desk.waitForTimeout(200)
      await desk.getByTestId('template-fee').blur()
      const rows = await until(`select rows_json from payment_templates where id = '${SPLIT}'`, (v) => v.includes('"fixedMinor":200000'))
      const parsed = JSON.parse(rows || '[]')
      ok(parsed[0]?.fixedMinor === 200000 && parsed.slice(1).every((r) => r.pct === 50), 'saved: a S$2,000 fee, the others sharing what it leaves (50 / 50)', rows)
      ok((await desk.getByTestId('template-total-pct').innerText()).trim() === 'Fee + 100%' && (await desk.locator('body').innerText()).includes('The fee, then the rest of the quote'), 'the Total reads “Fee + 100%” — “The fee, then the rest of the quote”')
      await shot(desk, 'p1-c7-editor-1440')
      await phone.goto(`${BASE}/templates/payments/${SPLIT}`); await settle(phone, 2000)
      ok(await phone.evaluate(() => document.documentElement.scrollWidth <= 390), 'the editor at 390: no sideways scroll')
      await shot(phone, 'p1-c7-editor-390')
      /* a quote that takes it starts with the fee */
      await desk.goto(`${BASE}/quotes/${Q_PAY}`); await settle(desk, 2500)
      await desk.getByTestId('payment-preset').first().scrollIntoViewIfNeeded(); await shot(desk, 'p1-c7-quote-before-1440')
      /* the page may refresh once as it settles (a save lands): open the schedule's menu until its row is there */
      const pick = desk.getByRole('menuitemradio', { name: new RegExp(`^${SPLIT_NAME.replace(/[/]/g, '\\/')}`) }).first()
      for (let i = 0; i < 3 && !(await pick.isVisible().catch(() => false)); i++) { await desk.getByTestId('payment-preset').first().click({ timeout: 8000 }); await pick.waitFor({ state: 'visible', timeout: 4000 }).catch(() => {}) }
      await pick.click({ timeout: 8000 })
      const fee = await until(`select coalesce(fixed_minor, 0) from quote_payments where quote_id = '${Q_PAY}' order by position limit 1`, (v) => v === '200000')
      ok(fee === '200000', 'the quote’s schedule opens with the S$2,000 fee', fee)
      await desk.getByRole('heading', { name: /Payment schedule/i }).first().scrollIntoViewIfNeeded().catch(() => {}); await shot(desk, 'p1-c7-quote-1440')
      /* a schedule of its own with a fee first: Save this split as a template is pressable (it rested before — "a template holds shares only") */
      sql(`update quote_payments set fixed_minor = 150000 where quote_id = '${Q_PAY}' and position = 0;`)
      await desk.reload(); await settle(desk, 2500)
      const save = desk.getByRole('menuitem', { name: /Save this split as a template/ })
      for (let i = 0; i < 3 && !(await save.first().isVisible().catch(() => false)); i++) { await desk.getByTestId('payment-preset').first().click({ timeout: 8000 }); await save.first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {}) }   // the desk's schedule menu holds it
      ok((await save.count()) === 1 && (await save.first().getAttribute('aria-disabled')) !== 'true', 'Save this split as a template no longer rests on a fee')
      await shot(desk, 'p1-c7-save-split-1440')
      await desk.keyboard.press('Escape')
    })

    ok(!errors.filter((e) => !/ResizeObserver|hydrat/i.test(e)).length, 'no page errors', errors.slice(0, 3).join(' | '))
  } finally {
    /* put back what was changed — the rows as found */
    const newT = sql(`select id from quote_templates where name = '${esc(NEW_TPL_NAME)}'`).split('\n').filter(Boolean)
    sql(`delete from quote_text_templates where title like '${esc(NEW_TPL_NAME)}%'; delete from payment_templates where name like '${esc(NEW_TPL_NAME)}%';` + (newT.length ? `delete from quote_templates where id in (${newT.map((x) => `'${x}'`).join(',')});` : ''))
    sql(`update members set is_you = 0; update members set is_you = 1 where id = '${YOU}';`)
    sql(`delete from quote_templates where id in ('${TPL_DEF}', '${TPL_EMAIL}'); delete from quote_items where quote_id = '${Q_ZERO}'; delete from quote_payments where quote_id in ('${Q_PAY}', '${Q_ZERO}');
         delete from payment_templates where id = '${SPLIT}'; delete from settings where key in ('brand', 'trade_notes', 'project_invoices');
         ${keep}
         ${keepQuotes}`)
    if (EMAIL_WAS) sql(`update leads set email = '${esc(EMAIL_WAS.email)}' where id = '${EMAIL_WAS.lead}'`)   // (the sales demo 2026-12-01) the email the probe took off
    if (DAY_WAS) sql(`update quotes set created_at = ${DAY_WAS.at} where id = '${DAY_WAS.id}'`)   // (2026-11-19) the date the probe moved — after the quotes' own put-back
    ok(one(`select count(*) from stage_logs`) === KEEP.stages && one(`select group_concat(stage) from (select stage from leads order by id)`) === KEEP.leads, 'the DB as found: stages and stage logs')
    ok(one(`select count(*) from quote_templates`) === KEEP.templates && one(`select count(*) from quote_text_templates`) === KEEP.texts && one(`select count(*) from payment_templates`) === KEEP.splits && one(`select id from members where is_you = 1`) === KEEP.you, 'the DB as found: templates, texts, splits, who is you')
    await browser.close()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
