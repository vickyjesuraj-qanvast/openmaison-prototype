// UAT round 2026-11-01 · wave C · package C — item 1 of the proposal, "Two grades on one quote (E1 / E0)": Urban Home's rows 412 · 614 · 615 · 499
// · 590 · 513 · 580 and their owner's note Q-N5, built as option B with his answer a and his note "It's not the same [as Optional]. It is the two
// different grades added to the clients." One block per row, each asserting its rule:
//  412  two grades side by side on the graded trade, two totals (subtotal, GST 9%, grand total) that add up, each payment stage per grade.
//  614  only the trades the studio ticks (Settings › Quotes & pricing › Two grades — Carpentry): every other line reads "Same".
//  615 · Q-N5  not the same as Optional: an optional line in a graded trade carries a price per grade and stays out of BOTH totals.
//  499  findable: the Items card offers *Offer two grades*; Change grades › Stop offering asks first and Undo puts the second grade back.
//  590 · 513  a cost per grade: the E0 cost typed in its own column, the E0 price follows by its rule, each grade's margin; a client page never
//       receives a grade's cost.
//  580  the payment terms: each stage's amount per grade, the shares shared, each column adding up to its own grand total.
//  · the client picks before confirming (/confirm at 390): required, the Confirm names the grade, the pick becomes the quote (its amount), the
//    Activity and the bell say "Vivien chose E0 board"; the signed copy prints the chosen grade alone and says so.
//  · the studio records a pick by hand (Mark as confirmed asks which grade); lists show both figures until the pick; the phone's cards read
//    "E1 S$3,700 · E0 S$4,050"; the template editor's sample offers both; no sideways scroll at 390; no page errors.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`. The regression's base never
// runs repairs, so the probe seeds R193's records itself when they are missing (the studio's rule, OM-10008's E0 prices) and takes them out again.
// Usage: BASE=http://localhost:3752 NODE_PATH=<repo>/node_modules node verify-uq-c.cjs <scratch.db> [shotDir] [base]
const { chromium, devices } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-c')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3752'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 800) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (q, test, ms = 9000) => { const t = Date.now(); let v = one(q); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const money = (minor) => `S$${(Number(minor) / 100).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const whole = (minor) => `S$${Math.round(Number(minor) / 100).toLocaleString('en-SG')}`
const digits = (t) => Number(String(t).replace(/[^0-9.]/g, '')) || 0

/* the demo's records, read by name: Vivien Lee's OM-10008 (Approved — repair R193 offers it two grades) and Harpreet Kaur's OM-10006 */
const Q = one(`select id from quotes where number = 'OM-10008' and kind = 'quote' and deleted_at is null`)
const LEAD = one(`select lead_id from quotes where id = '${Q}'`)
const Q6 = one(`select id from quotes where number = 'OM-10006' and kind = 'quote' and deleted_at is null`)
const RULE = { on: true, names: ['E1', 'E0'], noun: 'board', trades: ['Carpentry'] }
const E0 = [['Kitchen carpentry, top and bottom cabinets', 210, 275], ['Wardrobe, master bedroom', 285, 375], ['TV console and feature wall', 3040, 4050], ['Kitchen countertop, quartz', 150, 200], ['Study desk and shelving', 230, 310], ['Bathroom vanity with basin', 1200, 1590]]
const lineOf = (name) => one(`select id from quote_items where quote_id = '${Q}' and name = '${name}'`)
/* the quote's totals, worked here the app's way (lib/quotes/math.ts, the rate rule: GST once per rate on what is left) — a grade's figures */
function totalsOf(grade) {
  const rows = sql(`select i.id, coalesce(i.parent_id, ''), i.kind, i.status, i.qty, i.cost_minor, i.markup_minor, coalesce(i.cost2_minor, ''), coalesce(i.markup2_minor, ''), i.discount_pct, i.gst_pct, i.optional, coalesce(i.print_as, ''), i.priced_after from quote_items i where i.quote_id = '${Q}'`).split('\n').filter(Boolean).map((r) => r.split('|'))
  const groups = new Set(rows.filter((r) => r[2] === 'group' && (r[3] === 'Declined' || r[13] === '1')).map((r) => r[0]))
  let sub = 0; const byRate = new Map()
  for (const r of rows) {
    if (r[2] !== 'item' || r[3] === 'Declined' || r[11] === '1' || (r[12] && r[12] !== 'behalf' && r[12] !== 'package') || groups.has(r[1])) continue
    const cost = grade === 2 && r[7] !== '' ? Number(r[7]) : Number(r[5]), mk = grade === 2 && r[7] !== '' ? Number(r[8] || r[6]) : Number(r[6])
    const t = Math.round(Number(r[4]) * (cost + mk) * (1 - Number(r[9]) / 100))
    sub += t; if (r[12] !== 'behalf') byRate.set(Number(r[10]), (byRate.get(Number(r[10])) ?? 0) + t)
  }
  let gst = 0; for (const [rate, net] of byRate) gst += Math.round(net * rate / 100)
  return { sub, gst, total: sub + gst }
}

/* R193's records, when the base has none (the regression's base never runs repairs): the studio's rule, OM-10008's offer and its E0 prices */
const SEED = (() => {
  const rule = one(`select count(*) from settings where key = 'two_grades'`) === '0'
  if (rule) sql(`insert into settings (key, value, updated_at) values ('two_grades', '${JSON.stringify(RULE)}', ${Date.now()})`)
  const offer = !!Q && one(`select coalesce(grades_json, '') from quotes where id = '${Q}'`) === ''
  if (offer) {
    sql(`update quotes set grades_json = '${JSON.stringify({ names: RULE.names, noun: RULE.noun, trades: RULE.trades })}' where id = '${Q}'`)
    for (const [name, cost, price] of E0) sql(`update quote_items set cost2_minor = ${cost * 100}, markup2_minor = ${(price - cost) * 100}, markup2_pct = null where quote_id = '${Q}' and name = '${name}' and kind = 'item' and category = 'Carpentry'`)
    sql(`update quotes set amount2_minor = ${totalsOf(2).total} where id = '${Q}'`)
  }
  return { rule, offer }
})()

;(async () => {
  if (!Q || !LEAD) { console.error('OM-10008 on Vivien Lee’s lead is needed'); process.exit(2) }
  const START = Math.floor(Date.now() / 1000) - 5
  const dump = (table, where) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".mode insert ${table}" "select * from ${table} where ${where}"`).toString()
  const keepFile = path.join(os.tmpdir(), `uq-c-${process.pid}.sql`)
  fs.writeFileSync(keepFile, dump('quote_items', `quote_id in ('${Q}', '${Q6}')`) + dump('quotes', `id in ('${Q}', '${Q6}')`) + dump('quote_payments', `quote_id in ('${Q}', '${Q6}')`) + dump('lead_tasks', `lead_id = '${LEAD}'`))   // a confirmation closes the quote's follow-up
  const KEEP = { you: one(`select id from members where is_you = 1`), stages: sql(`select count(*) from stage_logs`), leads: sql(`select group_concat(stage) from (select stage from leads order by id)`), rule: one(`select value from settings where key = 'two_grades'`) }
  const T1 = totalsOf(1), T2 = totalsOf(2)
  const browser = await chromium.launch()
  const errors = []
  const desk = await browser.newPage({ viewport: { width: 1440, height: 1024 } })
  desk.on('pageerror', (e) => errors.push(`desk: ${e.message}`))
  const phoneCtx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 } })
  const phone = await phoneCtx.newPage()
  phone.on('pageerror', (e) => errors.push(`phone: ${e.message}`))
  const row = (page, name) => page.locator(`[role="row"][data-item-id="${lineOf(name)}"]`)
  try {
    await step('412 — two grades on the graded trade, two totals that add up', async () => {
      ok(one(`select amount_minor from quotes where id = '${Q}'`) === String(T1.total) && one(`select amount2_minor from quotes where id = '${Q}'`) === String(T2.total), `the quote keeps both grades' totals (${money(T1.total)} · ${money(T2.total)})`)
      ok(T1.gst === Math.round(T1.sub * 0.09) && T2.gst === Math.round(T2.sub * 0.09), 'GST is 9% of each grade’s subtotal')
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1500)
      const strip = desk.getByTestId('grades-row')
      ok(await strip.isVisible() && /Two grades · E1 \/ E0/i.test(await strip.innerText()) && /Graded: Carpentry/.test(await strip.innerText()), 'the Items card says it: Two grades · E1 / E0 · Graded: Carpentry · Change grades', await strip.innerText().catch(() => ''))
      const heads = (await desk.locator('[role="columnheader"][data-grade]').allInnerTexts()).map((t) => t.trim().toUpperCase())
      ok(heads.includes('TOTAL E1') && heads.includes('TOTAL E0') && heads.includes('COST E1') && heads.includes('COST E0'), 'the price columns split per grade: Total E1 · Total E0, Cost E1 · Cost E0', heads.join(' | '))
      const tv = row(desk, 'TV console and feature wall')
      ok(/3,700\.00/.test(await tv.locator('[data-col="total"]').innerText()) && /4,050\.00/.test(await tv.locator('[data-col="total2"]').innerText()), 'a graded line prints both: TV console 3,700.00 · 4,050.00')
      ok(await row(desk, 'TV console and feature wall').locator('[data-col="cost2"]').locator('input').inputValue().then((v) => digits(v) === 3040), 'its second cost is its own: 3,040.00')
      const totals = desk.getByTestId('quote-totals')
      await totals.scrollIntoViewIfNeeded()
      const tt = await totals.innerText()
      ok(/WITH E1/i.test(tt) && /WITH E0/i.test(tt), 'the totals card heads its columns With E1 · With E0')
      ok(tt.includes(money(T1.sub)) && tt.includes(money(T2.sub)) && tt.includes(money(T1.gst)) && tt.includes(money(T2.gst)) && tt.includes(money(T1.total)) && tt.includes(money(T2.total)), 'subtotal, GST and total per grade, as the lines add up', tt.replace(/\n/g, ' · '))
      await shot(desk, '412-desk-totals-1440')
      await desk.locator('#section-items').scrollIntoViewIfNeeded(); await desk.waitForTimeout(300)
      await shot(desk, '412-desk-items-1440')
    })

    await step('614 — only the trades the studio ticks: Carpentry', async () => {
      const vinyl = row(desk, 'Vinyl flooring, supply and install')
      ok(/Same/.test(await vinyl.locator('[data-col="total2"]').innerText()) && /Same/.test(await vinyl.locator('[data-col="cost2"]').innerText()), 'a line in another trade reads “Same” in the second grade’s cells')
      const back = row(desk, 'Kitchen backsplash, glass')
      ok(/Same/.test(await back.locator('[data-col="total2"]').innerText()), 'so does a Fittings line inside the Kitchen section — the trade decides, not the section')
      ok(one(`select count(*) from quote_items where quote_id = '${Q}' and cost2_minor is not null and coalesce(category, '') <> 'Carpentry'`) === '0', 'no line outside Carpentry carries a second price')
      await desk.goto(`${BASE}/settings?section=quotes`); await settle(desk, 1200)
      const card = desk.getByTestId('two-grades')
      await card.scrollIntoViewIfNeeded()
      const ticked = await card.getByTestId('two-grades-trades').locator('[aria-pressed="true"]').allInnerTexts()
      ok(await card.isVisible() && ticked.length === 1 && ticked[0].trim() === 'Carpentry', 'Settings › Quotes & pricing › Two grades: on, E1 · E0, Carpentry ticked alone', ticked.join(','))
      ok(/E1 board · E0 board/.test(await card.getByTestId('two-grades-example').innerText()), 'the card says how a quote reads it: E1 board · E0 board')
      await card.screenshot({ path: path.join(dir, '614-settings-card-1440.png') }).catch(() => {})
    })

    await step('615 · Q-N5 — not the same as Optional: an optional line in a graded trade carries both prices and leaves both totals', async () => {
      const id = lineOf('Study desk and shelving')
      sql(`update quote_items set optional = 1 where id = '${id}'`)
      try {
        const a1 = totalsOf(1), a2 = totalsOf(2)
        await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1500)
        const sd = row(desk, 'Study desk and shelving')
        ok(/2,520\.00/.test(await sd.locator('[data-col="total"]').innerText()) && /2,790\.00/.test(await sd.locator('[data-col="total2"]').innerText()), 'the optional line keeps its E1 and E0 prices')
        const tt = await desk.getByTestId('quote-totals').innerText()
        ok(a1.total === T1.total - Math.round(252000 * 1.09) && a2.total === T2.total - Math.round(279000 * 1.09) && tt.includes(money(a1.total)) && tt.includes(money(a2.total)), 'and both totals leave it out', `${money(a1.total)} · ${money(a2.total)}`)
      } finally { sql(`update quote_items set optional = 0 where id = '${id}'`) }
    })

    await step('590 · 513 — a cost per grade: the E0 cost in its own column, each grade’s margin', async () => {
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1500)
      const sd = row(desk, 'Study desk and shelving')
      const box = sd.locator('[data-col="cost2"] input')
      await box.click(); await box.fill('250'); await box.press('Tab')
      const c2 = await until(`select cost2_minor from quote_items where id = '${lineOf('Study desk and shelving')}'`, (v) => v === '25000')
      ok(c2 === '25000', 'typed into Cost E0: the line’s second cost is 250.00', c2)
      ok(one(`select cost_minor from quote_items where id = '${lineOf('Study desk and shelving')}'`) === '21000', '…and its first grade’s cost is untouched')
      ok(/E1 [\d.]+%.*E0 [\d.]+%/.test(await desk.getByTestId('quote-totals').innerText()), 'each grade’s margin, owners only')
      await until(`select amount2_minor from quotes where id = '${Q}'`, (v) => v === String(totalsOf(2).total))
      ok(one(`select amount2_minor from quotes where id = '${Q}'`) === String(totalsOf(2).total), 'the second total follows the new E0 price')
      sql(`update quote_items set cost2_minor = 23000, markup2_minor = 8000 where id = '${lineOf('Study desk and shelving')}'`)
      sql(`update quotes set amount2_minor = ${T2.total} where id = '${Q}'`)
      const html = await (await fetch(`${BASE}/confirm/${one(`select coalesce(confirm_token, id) from quotes where id = '${Q}'`)}`)).text()
      ok(!/cost2Minor|markup2Minor|markup2Pct/.test(html) && !/"cost2_minor"/.test(html), 'a client page never receives a grade’s cost')
    })

    await step('580 — the payment terms per grade, each column adding up to its own grand total', async () => {
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1500)
      const head = desk.locator('button[aria-expanded="false"]').filter({ hasText: /^Payment schedule/ }).first()
      if (await head.count()) { await head.click(); await desk.waitForTimeout(600) }
      const second = await desk.getByTestId('payment-grade2').allInnerTexts()
      const sum2 = second.reduce((s, t) => s + Math.round(digits(t.replace(/^E0\s*/, '')) * 100), 0)
      ok(second.length >= 2 && sum2 === T2.total, `each stage reads its E0 amount, and they add up to E0’s ${money(T2.total)}`, `${second.join(' | ')} = ${sum2}`)
      await desk.goto(`${BASE}/quotes/${Q}/preview`); await settle(desk, 2500)
      const body = await desk.locator('body').innerText()
      ok(/E1 board/.test(body) && /E0 board/.test(body) && body.includes(money(T1.total).replace('S$', 'S$')) && body.includes(money(T2.total)), 'the print offers both: E1 board · E0 board, each grand total')
      await shot(desk, '580-preview-1440')
    })

    await step('499 — findable: Change grades › Stop offering asks first, Undo puts the second grade back; Offer two grades on another quote', async () => {
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1500)
      await desk.getByTestId('grades-change').click()
      const dlg = desk.getByTestId('grades-dialog')
      ok(await dlg.isVisible(), 'Change grades opens the quote’s two grades')
      await desk.getByTestId('grades-stop').click()
      const ask = desk.getByRole('alertdialog').or(desk.getByRole('dialog', { name: /Stop offering two grades/ })).last()
      ok(/Stop offering two grades\?/.test(await ask.innerText()), 'Stop offering asks first')
      await ask.getByRole('button', { name: 'Stop offering' }).click()
      const off = await until(`select coalesce(grades_json, '') || '|' || (select count(*) from quote_items where quote_id = '${Q}' and cost2_minor is not null) from quotes where id = '${Q}'`, (v) => v === '|0')
      ok(off === '|0', 'off: the quote offers one price and the second grade’s prices go', off)
      await settle(desk, 600)
      ok(await desk.getByTestId('grades-offer').isVisible().catch(() => false), 'the Items card offers it again: Offer two grades')
      await desk.getByRole('button', { name: 'Undo' }).last().click()
      const back = await until(`select cost2_minor from quote_items where id = '${lineOf('TV console and feature wall')}'`, (v) => v === '304000')
      ok(back === '304000' && one(`select amount2_minor from quotes where id = '${Q}'`) === String(T2.total), 'Undo puts the E0 prices back, not a copy of E1', back)
      if (Q6 && one(`select count(*) from quote_items where quote_id = '${Q6}' and category = 'Carpentry'`) !== '0') {
        await desk.goto(`${BASE}/quotes/${Q6}`); await settle(desk, 1500)
        await desk.getByTestId('grades-offer').click()
        const copied = await until(`select count(*) from quote_items where quote_id = '${Q6}' and category = 'Carpentry' and cost2_minor = cost_minor and markup2_minor = markup_minor`, (v) => Number(v) > 0)
        ok(Number(copied) > 0 && one(`select count(*) from quote_items where quote_id = '${Q6}' and cost2_minor is not null and coalesce(category, '') <> 'Carpentry'`) === '0', 'Offer two grades: each Carpentry line’s E0 starts as a copy of its E1, nothing else', copied)
        await shot(desk, '499-offered-1440')
      }
    })

    await step('the phone: cards read both grades, the strip both totals', async () => {
      await phone.goto(`${BASE}/quotes/${Q}?edit=items`); await settle(phone, 1500)
      const card = phone.locator('[data-testid="item-card"]').filter({ hasText: 'TV console and feature wall' }).first()
      await card.scrollIntoViewIfNeeded()
      ok((await card.getByTestId('card-grades').innerText()).replace(/\s+/g, ' ') === 'E1 S$3,700 · E0 S$4,050', 'a graded card reads “E1 S$3,700 · E0 S$4,050”')
      ok(/E1 .*E0 /.test(await phone.getByTestId('touch-total').innerText()), 'the totals strip shows two totals')
      await shot(phone, 'phone-items-390')
      ok(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll at 390')
    })

    await step('lists show both figures until the pick', async () => {
      await desk.goto(`${BASE}/leads/${LEAD}/quotes`); await settle(desk, 1500)
      const fig = desk.getByTestId('quote-grade-figures').first()
      const t = (await fig.innerText()).replace(/\s+/g, ' ')
      ok(t.includes(`E1 ${whole(T1.total)}`) && t.includes(`E0 ${whole(T2.total)}`), `the lead’s Quotes tab reads E1 ${whole(T1.total)} · E0 ${whole(T2.total)}`, t)
    })

    await step('the client picks on /confirm (390): required, named, and the pick becomes the quote', async () => {
      const token = one(`select coalesce(confirm_token, id) from quotes where id = '${Q}'`)
      await phone.goto(`${BASE}/confirm/${token}`); await settle(phone, 1500)
      const card = phone.getByTestId('confirm-grade-phone')
      ok(await card.isVisible() && /Choose your board grade/.test(await phone.getByTestId('confirm-grade-card').innerText()), 'the grade cards come first: Choose your board grade')
      ok((await phone.getByTestId('confirm-grade-phone-1-amount').innerText()).includes(money(T1.total)) && (await phone.getByTestId('confirm-grade-phone-2-amount').innerText()).includes(money(T2.total)), 'each card its grand total with GST')
      ok(await phone.getByTestId('confirm-bar-primary').isDisabled(), 'Confirm waits for the pick')
      await shot(phone, 'confirm-before-390')
      await phone.getByTestId('confirm-grade-phone-2').click(); await phone.waitForTimeout(300)
      ok(/Confirm with E0/.test(await phone.getByTestId('confirm-bar-primary').innerText()) && (await phone.getByTestId('confirm-bar-total').innerText()).includes(money(T2.total)), 'the Confirm names the grade, the bar says Total with E0, GST included')
      ok(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll at 390')
      await shot(phone, 'confirm-picked-390')
      await phone.getByTestId('confirm-bar-primary').click(); await phone.waitForTimeout(500)
      await phone.getByLabel('Your full name').last().fill('Vivien Lee')
      await phone.getByTestId('confirm-sheet-confirm').click()
      const picked = await until(`select coalesce(grade_pick, '') || '|' || status || '|' || amount_minor || '|' || coalesce(amount2_minor, '') from quotes where id = '${Q}'`, (v) => v === `2|Confirmed|${T2.total}|`)   // the pick, the status and the amounts land one after the other
      ok(picked === `2|Confirmed|${T2.total}|`, 'the pick becomes the quote: E0, Confirmed, its amount E0’s, no second amount', picked)
      const bell = one(`select count(*) from notifications where quote_id = '${Q}' and created_at >= ${START} and (title || ' ' || coalesce(body, '')) like '%chose E0 board%'`)
      ok(Number(bell) > 0, 'the bell to the quote’s members says “Vivien chose E0 board”')
      await desk.goto(`${BASE}/leads/${LEAD}/activity`); await settle(desk, 1500)
      ok(/chose E0 board/.test(await desk.locator('main').innerText()), 'the lead’s Activity says who chose what')
      await desk.goto(`${BASE}/quotes/${Q}/preview`); await settle(desk, 2500)
      const body = await desk.locator('body').innerText()
      ok(/Chosen: E0 board/.test(body) && !/E1 board/.test(body), 'the paper prints the chosen grade alone and says so: Chosen: E0 board')
      await shot(desk, 'chosen-preview-1440')
    })

    await step('the studio records a pick by hand: Mark as confirmed asks which grade', async () => {
      sql(`update quotes set status = 'Approved', confirmed_at = null, confirmed_by = null, confirmed_via = null, grade_pick = null, grade_picked_at = null, grade_picked_by = null, grade_marked_by = null, amount_minor = ${T1.total}, amount2_minor = ${T2.total} where id = '${Q}'`)
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1500)
      await desk.getByRole('button', { name: /^Approved/ }).first().click()
      await desk.getByRole('menuitemradio', { name: /Confirmed/ }).first().click()
      const sure = desk.getByRole('button', { name: /^Mark “Confirmed”/ })
      if (await sure.isVisible().catch(() => false)) await sure.click()   // the house "nothing reaches the client" question first
      await desk.waitForTimeout(1200)
      const pick = desk.getByTestId('grade-pick')
      ok(await pick.isVisible().catch(() => false), 'a grade is asked for — no default')
      ok(await desk.getByTestId('grade-pick-mark').isDisabled(), 'the mark waits for it')
      await desk.getByTestId('grade-pick-1').click()
      await desk.getByTestId('grade-pick-mark').click()
      const marked = await until(`select coalesce(grade_pick, '') || '|' || (grade_marked_by is not null) || '|' || status from quotes where id = '${Q}'`, (v) => v === '1|1|Confirmed')   // the pick is kept first, then the status
      ok(marked === '1|1|Confirmed', 'recorded: E1, marked by the member, Confirmed', marked)
      await shot(desk, 'marked-1440')
    })

    await step('the template editor’s sample offers both', async () => {
      const tpl = one(`select id from quote_templates where is_default = 1 and status <> 'archived' limit 1`)
      if (!tpl) { ok(true, 'no default template to look at'); return }
      await desk.goto(`${BASE}/templates/${tpl}`); await settle(desk, 2500)
      ok(/E0 board/.test(await desk.locator('body').innerText()), 'the sample prints E1 board · E0 board while the studio’s rule is on')
      await shot(desk, 'template-sample-1440')
    })

    ok(errors.length === 0, 'no page errors', errors.join(' / '))
  } finally {
    /* put everything back */
    sql(`delete from quote_items where quote_id in ('${Q}', '${Q6}'); delete from quote_payments where quote_id in ('${Q}', '${Q6}'); delete from quotes where id in ('${Q}', '${Q6}'); delete from lead_tasks where lead_id = '${LEAD}'`)
    execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${keepFile}"`)
    sql(`delete from lead_events where at >= ${START} and lead_id = '${LEAD}'`)
    sql(`delete from notification_outbox where notification_id in (select id from notifications where created_at >= ${START} and (quote_id in ('${Q}', '${Q6}') or lead_id = '${LEAD}'))`)
    sql(`delete from notifications where created_at >= ${START} and (quote_id in ('${Q}', '${Q6}') or lead_id = '${LEAD}')`)
    sql(`update members set is_you = (id = '${KEEP.you}')`)
    if (KEEP.rule) sql(`update settings set value = '${KEEP.rule.replace(/'/g, "''")}' where key = 'two_grades'`)
    fs.rmSync(keepFile, { force: true })
    /* what the probe seeded for a base without R193 goes again */
    if (SEED.offer) { sql(`update quote_items set cost2_minor = null, markup2_minor = null, markup2_pct = null where quote_id = '${Q}'`); sql(`update quotes set grades_json = null, amount2_minor = null where id = '${Q}'`) }
    if (SEED.rule) sql(`delete from settings where key = 'two_grades'`)
    ok(sql(`select count(*) from stage_logs`) === KEEP.stages && sql(`select group_concat(stage) from (select stage from leads order by id)`) === KEEP.leads, 'the DB as found: stages and stage logs')
    ok(one(`select coalesce(grades_json, '') <> '' from quotes where id = '${Q}'`) === (SEED.offer ? '0' : '1') && one(`select count(*) from settings where key = 'two_grades'`) === (SEED.rule ? '0' : '1'), 'the DB as found: the studio’s rule and OM-10008’s offer')
    await browser.close()
    console.log(`\n${pass} ok · ${fail} fail`)
    process.exit(fail ? 1 : 0)
  }
})()
