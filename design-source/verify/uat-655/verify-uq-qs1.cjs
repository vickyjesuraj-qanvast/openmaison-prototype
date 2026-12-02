// UAT round 2026-11-01 · QS1 — payment terms, numbering and a new line's quantity (the studios' UAT rows; his picks and decisions in the round's
// brief §3). One block per row, each asserting its rule — never a count from another round:
//  522 · Style ID's "SQ/RES/2506016R6" (1.0's per-studio reference format, port/styleid-uat-2026-10-26): a separator of the studio's choice ("/"),
//        a prefix that carries it ("SQ/RES"), the month as YYMM, the running number straight after it, starting again each month (a number of
//        last month's never counts), and a revision's mark on the number (R1 = the second version) — Settings' example, a new quote and two
//        revisions read the rule; Undo of a variation order's revise is not part of this round.
//  494 · Urban Home's "keep the unit and qty blank" (1.0's blank_item_defaults, port/urbanhome-ready-2026-10-15): Settings › Quotes & pricing ›
//        New lines; with "No quantity" a new line is 0 (blank) and reads blank in the grid and the phone's cards, a cleared one stays blank;
//        with "A quantity of 1" a new line is 1 and a 0 reads 0, as it always has.
//  414 · Urban Home's "the alternate schedule for projects below $10,000": a payment template's "use it under S$ X", its basis picked in the
//        rule (before GST · with GST — never assumed), an Owner's or an Admin's to set; a new quote starts on it; crossing the line in the
//        editor moves a schedule that still is the split — with a sentence and Undo; New quotes start with lists it.
//  554 · 642 · Style ID's change request / Urban Home's "only admin and owners can change": with the lock on, a Designer picks one of the studio's
//        schedules (Undo), can't pick a Designer's own, is refused by the server when writing rows by hand; asks to change it with a note; the
//        Owner sees the bar, the panel, the bell and the Dashboard's Approvals, approves (Undo) or sends back with a note; the Designer reads
//        the answer; Who may do what and Activity say it; a studio split is read-only to a Designer while locked.
//  · no page errors; no sideways scroll at 390.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3632 NODE_PATH=<repo>/node_modules node verify-uq-qs1.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'qs1')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3632'
const REPO = process.env.REPO || path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
/* (the sales demo 2026-12-01, a deliberate change) members carry their surnames now (R210): the bar, the answer and Activity say the member's name as the record holds it */
const SARAH = one(`select name from members where id = 'sarah'`), DANE = one(`select name from members where id = 'dane'`)
let pass = 0, fail = 0
const ok = (name, cond, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const ready = async (page) => {
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(700)
  /* (the sales demo 2026-12-01, a deliberate change) audit F10: a Settings card past the module's first rests folded under its head and count — the probe opens every closed card (a press on its head) so the controls it reads are drawn */
  if (/\/settings/.test(page.url())) { await page.evaluate(() => document.querySelectorAll('[data-fold-card]:not([data-open]) button[aria-expanded="false"], [data-testid$="-fold"][data-open="false"] button[aria-expanded="false"]').forEach((b) => b.click())).catch(() => {}); await page.waitForTimeout(300) }
}
/* the snackbar's own Undo — the Items toolbar has an "Undo" icon button of its own */
const snackUndo = (page) => page.locator('button[class*="snackbar"][class*="action"]', { hasText: 'Undo' }).last()
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})

/* the demo's records */
const GERALD = 'bed4ded0-1ac7-48fd-a7c4-639a7a00f02f'   // a Met lead every member sees (Who sees leads: everyone)
const DEFAULT_TPL = sql(`select id from quote_templates where is_default = 1 and deleted_at is null`)

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { status: 0, value: '', missing: true }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}
const parse = (v) => { try { return JSON.parse(v) } catch { return null } }
const yymm = (d) => `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}`

;(async () => {
  /* what the probe changes, kept to put back */
  const KEEP = {
    rules: one(`select value from settings where key = 'quote_rules'`), numbering: one(`select value from settings where key = 'quote_numbering'`),
    you: one(`select id from members where is_you = 1`), maxNotif: one(`select coalesce(max(rowid), 0) from notifications`), changes: one(`select count(*) from quote_payment_changes`),
  }
  const made = []   // quotes the probe made
  const putSetting = (key, value) => (value ? sql(`insert or replace into settings (key, value, updated_at) values ('${key}', '${value.replace(/'/g, "''")}', strftime('%s','now'))`) : sql(`delete from settings where key = '${key}'`))
  const browser = await chromium.launch()
  const errors = []
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const tablet = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
  for (const c of [desk, phone, tablet]) c.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
  const page = await desk.newPage()
  try {
    as('dane')

    /* ── 522 · the studio's numbering ── */
    await step('522 · numbering: separator, YYMM, a running number after the month that starts again each month, a revision mark', async () => {
      await page.goto(`${BASE}/settings?section=quotes`); await ready(page)
      const card = page.getByTestId('numbering'); await card.scrollIntoViewIfNeeded()
      await card.getByLabel('Prefix').fill('SQ/RES')
      ok('the prefix keeps its slash', (await card.getByLabel('Prefix').inputValue()) === 'SQ/RES')
      await card.getByLabel('Digits').fill('3')
      const pick = async (label, option) => { await card.getByLabel(label).click(); await page.getByRole('option', { name: option }).first().click(); await page.waitForTimeout(200) }
      await pick('Separator', '/ (slash)')
      await card.getByLabel('Year and month').click({ force: true }).catch(() => card.locator('label', { hasText: 'Year and month' }).click())
      await page.waitForTimeout(200)
      await card.getByTestId('numbering-month').waitFor()
      await card.getByTestId('numbering-month').getByRole('radio', { name: /YYMM/ }).filter({ hasNotText: 'YYYYMM' }).click()
      await card.locator('label', { hasText: 'The running number right after the month' }).click()
      await card.locator('label', { hasText: 'Start the running number again each month' }).click()
      await pick('Revisions', 'Add R1, R2 …')
      /* a quote numbered last month in this pattern never raises this month's running number */
      const now = new Date(), last = new Date(now.getFullYear(), now.getMonth() - 1, 15)
      const theirs = sql(`select id from quotes where number = 'OM-10006'`)
      sql(`update quotes set number = 'SQ/RES/${yymm(last)}047' where id = '${theirs}'`)
      await page.reload(); await ready(page)
      await card.scrollIntoViewIfNeeded()
      const highest = sql(`select number from quotes`).split('\n').map((n) => new RegExp(`^SQ/RES/${yymm(now)}(\\d+)`).exec(n.replace(/-?R\d+$/, ''))).filter(Boolean).reduce((m, x) => Math.max(m, Number(x[1])), 0)
      // (the reload dropped the unsaved pattern — save it, as the studio would, then read the example)
      await page.goto(`${BASE}/settings?section=quotes`); await ready(page)
      sql(`insert or replace into settings (key, value, updated_at) values ('quote_numbering', '{"prefix":"SQ/RES","initials":false,"yearMonth":true,"next":0,"digits":3,"separator":"/","shortYear":true,"joinDate":true,"monthly":true,"nextMonth":null,"revision":"R","commercial":{"on":false,"prefix":"COM","next":0}}', strftime('%s','now'))`)
      await page.reload(); await ready(page); await page.getByTestId('numbering').scrollIntoViewIfNeeded()
      const expect1 = `SQ/RES/${yymm(now)}${String(highest + 1).padStart(3, '0')}`
      ok('the example is the pattern’s next number — last month’s 047 does not count', (await page.getByTestId('number-example').innerText()) === expect1, await page.getByTestId('number-example').innerText())
      ok('…and its revision reads R1', (await page.getByTestId('number-example-revision').innerText()) === `${expect1}R1`)
      await shot(page, '522-numbering-1440', { clip: await page.getByTestId('numbering').boundingBox() })
      sql(`update quotes set number = 'OM-10006' where id = '${theirs}'`)
      /* a new quote takes it; two revisions mark it R1, R2 — the kept versions keep theirs */
      const id = parse((await call('app/leads/quotes-actions.ts', 'createQuote', `/leads/${GERALD}`, [GERALD, null])).value)
      if (typeof id === 'string') made.push(id)
      ok('a new quote is numbered by the pattern', one(`select number from quotes where id = '${id}'`) === expect1, one(`select number from quotes where id = '${id}'`))
      sql(`update quotes set status = 'Sent to Client', sent_at = strftime('%s','now'), client_sent_at = strftime('%s','now'), visibility = 'Shared' where id = '${id}'`)
      await call('app/quotes/actions.ts', 'reviseQuote', `/quotes/${id}`, [id])
      ok('its first revision is …R1', one(`select number from quotes where id = '${id}'`) === `${expect1}R1`)
      sql(`update quotes set status = 'Sent to Client', sent_at = strftime('%s','now') where id = '${id}'`)
      await call('app/quotes/actions.ts', 'reviseQuote', `/quotes/${id}`, [id])
      ok('its second is …R2 — R1 never stacks', one(`select number from quotes where id = '${id}'`) === `${expect1}R2`)
      ok('the kept version 1 keeps the number it went out with', one(`select json_extract(snapshot_json, '$.quote.number') from quote_versions where quote_id = '${id}' and version = 1`) === expect1)
      /* the next one counts past the revised number */
      const id2 = parse((await call('app/leads/quotes-actions.ts', 'createQuote', `/leads/${GERALD}`, [GERALD, null])).value)
      if (typeof id2 === 'string') made.push(id2)
      ok('the next quote counts past a revised one', one(`select number from quotes where id = '${id2}'`) === `SQ/RES/${yymm(now)}${String(highest + 2).padStart(3, '0')}`, one(`select number from quotes where id = '${id2}'`))
      /* the default stays the default: no pattern set, a revise leaves the number */
      putSetting('quote_numbering', KEEP.numbering)
      const id3 = parse((await call('app/leads/quotes-actions.ts', 'createQuote', `/leads/${GERALD}`, [GERALD, null])).value)
      if (typeof id3 === 'string') made.push(id3)
      ok('unset, a new quote is OM-…', /^OM-\d+$/.test(one(`select number from quotes where id = '${id3}'`)), one(`select number from quotes where id = '${id3}'`))
      sql(`update quotes set status = 'Sent to Client', sent_at = strftime('%s','now') where id = '${id3}'`)
      await call('app/quotes/actions.ts', 'reviseQuote', `/quotes/${id3}`, [id3])
      ok('…and its revision keeps its number (no mark set)', /^OM-\d+$/.test(one(`select number from quotes where id = '${id3}'`)))
      const p = await phone.newPage(); await p.goto(`${BASE}/settings?section=quotes`); await ready(p)
      ok('390: no sideways scroll on Quotes & pricing', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
      await p.getByTestId('numbering').scrollIntoViewIfNeeded(); await shot(p, '522-numbering-390', { fullPage: false }); await p.close()
    })

    /* ── 494 · a new line's quantity ── */
    let q494 = ''
    await step('494 · New lines: a quantity of 1, or none — blank in the grid and the cards, a cleared one stays blank', async () => {
      await page.goto(`${BASE}/settings?section=quotes`); await ready(page)
      const card = page.getByTestId('new-line-qty'); await card.scrollIntoViewIfNeeded()
      ok('the card says what it does and that the unit starts blank', /unit starts blank either way/.test(await card.innerText()))
      await card.getByLabel('A new line starts with').click(); await page.getByRole('option', { name: /No quantity/ }).click(); await page.waitForTimeout(800)
      ok('the choice is the studio’s rule', JSON.parse(one(`select value from settings where key = 'quote_rules'`) || '{}').newLineQty === 'blank')
      await shot(page, '494-setting-1440', { clip: await card.boundingBox() })
      q494 = parse((await call('app/leads/quotes-actions.ts', 'createQuote', `/leads/${GERALD}`, [GERALD, null])).value); made.push(q494)
      const a = parse((await call('app/quotes/items-actions.ts', 'addQuoteItem', `/quotes/${q494}`, [q494, { name: 'Probe blank line' }])).value)
      void a
      const qtyOf = (name) => one(`select cast(qty as integer) from quote_items where quote_id = '${q494}' and name = '${name}'`)
      ok('a new line starts with no quantity (0)', qtyOf('Probe blank line') === '0', qtyOf('Probe blank line'))
      const b = parse((await call('app/quotes/items-actions.ts', 'addQuoteItem', `/quotes/${q494}`, [q494, { name: 'Probe typed line', qty: 3 }])).value)
      ok('a quantity given (Maison AI’s “6 downlights”) is kept', qtyOf('Probe typed line') === '3')
      const several = parse((await call('app/quotes/items-actions.ts', 'addQuoteItems', `/quotes/${q494}`, [q494, [{ name: 'Item' }, { name: 'Item' }], {}])).value)
      void several
      ok('Add several… starts blank too', sql(`select cast(qty as integer) from quote_items where quote_id = '${q494}' and name = 'Item'`).split('\n').join(',') === '0,0')
      const pasted = parse((await call('app/quotes/items-actions.ts', 'addQuoteItems', `/quotes/${q494}`, [q494, [{ name: 'Pasted rate', costMinor: 5000 }], {}])).value)
      void pasted
      ok('a pasted priced line with no quantity is one of it, as always', qtyOf('Pasted rate') === '1')
      await page.goto(`${BASE}/quotes/${q494}`); await ready(page)
      const box = page.getByLabel('Quantity of Probe blank line')
      ok('the grid reads it blank', (await box.inputValue()) === '')
      ok('…and the typed one 3', (await page.getByLabel('Quantity of Probe typed line').inputValue()) === '3')
      await page.getByLabel('Quantity of Probe typed line').fill(''); await page.keyboard.press('Tab'); await page.waitForTimeout(900)
      ok('a cleared quantity stays blank and is 0', (await page.getByLabel('Quantity of Probe typed line').inputValue()) === '' && qtyOf('Probe typed line') === '0')
      await box.focus(); await page.keyboard.press('Tab'); await page.waitForTimeout(500)
      ok('leaving a blank box blank is no edit', qtyOf('Probe blank line') === '0')
      await shot(page, '494-grid-1440', { clip: await page.locator('#section-items').boundingBox() })
      const p = await phone.newPage(); await p.goto(`${BASE}/quotes/${q494}?edit=items`); await ready(p)
      const cardText = await p.getByTestId('item-card').filter({ hasText: 'Probe blank line' }).innerText().catch(() => '')
      ok('390: the card says no “0 ×” for a blank quantity', !!cardText && !/\b0 ×/.test(cardText), cardText.replace(/\n/g, ' · '))
      ok('390: no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
      await shot(p, '494-cards-390'); await p.close()
      /* back to a quantity of 1: a new line is 1, a 0 reads 0 as it always has */
      putSetting('quote_rules', JSON.stringify({ ...(JSON.parse(one(`select value from settings where key = 'quote_rules'`) || '{}')), newLineQty: 'one' }))
      const c = parse((await call('app/quotes/items-actions.ts', 'addQuoteItem', `/quotes/${q494}`, [q494, { name: 'Probe one line' }])).value)
      void c
      ok('“A quantity of 1”: a new line is 1', qtyOf('Probe one line') === '1')
      await page.goto(`${BASE}/quotes/${q494}`); await ready(page)
      ok('…and a 0 reads 0, as it always has', (await page.getByLabel('Quantity of Probe blank line').inputValue()) === '0')
    })

    /* ── 414 · a payment template's "use it under S$ X" ── */
    let qRule = ''
    await step('414 · the rule: under S$10,000, its basis picked; a new quote starts on it; crossing the line moves it with Undo', async () => {
      await page.goto(`${BASE}/templates/payments/20-40-40`); await ready(page)
      const card = page.getByTestId('split-rule'); await card.scrollIntoViewIfNeeded()
      ok('off, it says it is only used when picked', /Not used on its own/.test(await card.getByTestId('split-rule-line').innerText()))
      await card.locator('label', { hasText: 'Use it for quotes under an amount' }).click()
      await card.getByLabel('Quote total under (S$)').fill('10000')
      await page.waitForTimeout(900)
      ok('no basis yet: the rule waits, and says so — nothing is assumed', /before or with GST/.test(await card.getByTestId('split-rule-line').innerText()) && !one(`select under_basis from payment_templates where id = '20-40-40'`))
      await card.getByTestId('split-rule-basis').getByRole('radio', { name: 'Before GST' }).click(); await page.waitForTimeout(1200)
      ok('picked: the rule reads plainly', (await card.getByTestId('split-rule-line').innerText()) === 'Used for quotes under S$10,000 before GST.')
      ok('…and is kept on the template', one(`select under_minor || ':' || under_basis from payment_templates where id = '20-40-40'`) === '1000000:net')
      await shot(page, '414-template-rule-1440')
      as('sarah'); await page.reload(); await ready(page)
      ok('a Designer reads the rule, and why they can’t set it', /Only an Owner or an Admin sets when a payment schedule is used/.test(await page.getByTestId('split-rule').innerText()) && /under S\$10,000 before GST/.test(await page.getByTestId('split-rule').innerText()))
      as('dane')
      await page.goto(`${BASE}/settings?section=quotes`); await ready(page)
      ok('New quotes start with lists the rule', /Quotes under S\$10,000 before GST/.test(await page.getByTestId('new-quote-defaults').innerText()))
      qRule = parse((await call('app/leads/quotes-actions.ts', 'createQuote', `/leads/${GERALD}`, [GERALD, null])).value); made.push(qRule)
      ok('a new quote (S$0) starts on the rule’s split', sql(`select cast(pct as integer) from quote_payments where quote_id = '${qRule}' order by position`).split('\n').join('/') === '20/40/40')
      const line = parse((await call('app/quotes/items-actions.ts', 'addQuoteItem', `/quotes/${qRule}`, [qRule, { name: 'Probe big line' }])).value)
      await page.goto(`${BASE}/quotes/${qRule}?section=payment`); await ready(page)
      ok('the section opens on arrival and says why the split is there', /20\/40\/40 is the studio’s schedule for quotes under S\$10,000 before GST/.test(await page.getByTestId('payment-rule-line').innerText().catch(() => '')))
      const price = page.getByLabel('Unit price of Probe big line'); await price.scrollIntoViewIfNeeded()
      await price.click(); await page.waitForTimeout(150); await page.keyboard.type('12000'); await page.keyboard.press('Enter')   // the grid's own keys: Enter commits (Tab is the grid's)
      const snack = await page.getByText(/Payment schedule set to Default: 10\/30\/30\/30|Payment schedule set to 10\/30\/30\/30/).first().innerText({ timeout: 8000 }).catch(() => '')
      ok('crossing S$10,000: the schedule moves, said in a sentence', /S\$10,000 or more before GST/.test(snack), snack)
      await page.waitForTimeout(800)
      ok('…the quote holds the template’s own split', sql(`select cast(pct as integer) from quote_payments where quote_id = '${qRule}' order by position`).split('\n').join('/') === '10/30/30/30')
      ok('…kept as the rule’s move', one(`select kind || ':' || status from quote_payment_changes where quote_id = '${qRule}' order by at desc limit 1`) === 'rule:done')
      await page.locator('#section-payment').scrollIntoViewIfNeeded(); await shot(page, '414-crossed-1440')
      await snackUndo(page).click(); await page.waitForTimeout(1200)
      ok('Undo puts the split back', sql(`select cast(pct as integer) from quote_payments where quote_id = '${qRule}' order by position`).split('\n').join('/') === '20/40/40')
      ok('…and offers the rule’s split in the section, with its button', /The studio uses 10\/30\/30\/30|is the studio’s schedule for quotes under S\$10,000 before GST — this quote is S\$10,000 or more/.test(await page.getByTestId('payment-rule-line').innerText().catch(() => '')))
      void line
    })

    /* ── 554 · 642 · the lock: picks, asks and answers ── */
    let qLock = ''
    await step('554 · locked: a Designer picks the studio’s schedules, asks to change one; an Owner approves or sends back', async () => {
      putSetting('quote_rules', JSON.stringify({ ...(JSON.parse(one(`select value from settings where key = 'quote_rules'`) || '{}')), paymentLock: true }))
      sql(`update payment_templates set under_minor = null, under_basis = null where id = '20-40-40'`)
      sql(`insert or replace into payment_templates (id, name, rows_json, is_preset, created_by, created_at, updated_at) values ('probe-sarah-split', 'Sarah’s 40/60', '[{"name":"Deposit","description":"Upon signing","pct":40},{"name":"Completion","description":"Handover","pct":60}]', 0, 'sarah', strftime('%s','now'), strftime('%s','now'))`)
      qLock = parse((await call('app/leads/quotes-actions.ts', 'createQuote', `/leads/${GERALD}`, [GERALD, null])).value); made.push(qLock)
      as('sarah')
      /* the server keeps the lock: a schedule written by hand is refused, in the rule's words */
      const before = sql(`select cast(pct as integer) from quote_payments where quote_id = '${qLock}' order by position`)
      const r = parse((await call('app/quotes/payments-actions.ts', 'replaceQuotePayments', `/quotes/${qLock}`, [qLock, [{ name: 'All', description: null, pct: 100, dueKind: 'approval', dueAt: null }]])).value)
      ok('a Designer’s hand-written schedule is refused with the rule', /only an Owner or an Admin changes it — pick one of the studio’s schedules, or ask for a change/.test(r?.error ?? ''), JSON.stringify(r))
      ok('…and nothing changed', sql(`select cast(pct as integer) from quote_payments where quote_id = '${qLock}' order by position`) === before)
      const own = parse((await call('app/quotes/payment-change-actions.ts', 'applyPaymentSplit', `/quotes/${qLock}`, [qLock, 'probe-sarah-split', 'pick'])).value)
      ok('a Designer’s own split isn’t the studio’s — refused while locked', /schedule an Owner or an Admin made/.test(own?.error ?? ''), JSON.stringify(own))
      await page.goto(`${BASE}/quotes/${qLock}?section=payment`); await ready(page)
      await page.getByTestId('payment-preset').click(); await page.waitForTimeout(300)
      ok('the menu says it’s locked and offers the studio’s schedules', await page.getByText('Locked — an Owner or an Admin changes it').isVisible())
      const sarahRow = page.getByRole('menuitemradio', { name: /Sarah’s 40\/60/ })
      ok('a Designer’s own split reads, with why it can’t be picked', (await sarahRow.getAttribute('aria-disabled')) === 'true' && /only an Owner’s or an Admin’s schedules/.test(await sarahRow.innerText()))
      await shot(page, '554-locked-menu-1440')
      await page.getByRole('menuitemradio', { name: /^20\/40\/40/ }).click(); await page.waitForTimeout(1200)
      ok('picking the studio’s 20/40/40 is kept', sql(`select cast(pct as integer) from quote_payments where quote_id = '${qLock}' order by position`).split('\n').join('/') === '20/40/40' && one(`select kind from quote_payment_changes where quote_id = '${qLock}' order by at desc limit 1`) === 'pick')
      await snackUndo(page).click(); await page.waitForTimeout(1200)
      ok('Undo puts the schedule back, lock or not', sql(`select cast(pct as integer) from quote_payments where quote_id = '${qLock}' order by position`).split('\n').join('/') === '10/30/30/30')
      /* the ask */
      await page.getByTestId('payment-preset').click(); await page.getByTestId('payment-ask-open').click()
      const dlg = page.getByTestId('payment-ask-dialog'); await dlg.waitFor()
      await dlg.getByLabel('Share of Deposit (%)').fill('20'); await dlg.getByLabel('Share of Completion (%)').fill('20')
      await page.getByTestId('payment-ask-send').click(); await page.waitForTimeout(400)
      ok('no note: the ask waits for one, and says why', /Say why/.test(await dlg.innerText()))
      await dlg.getByLabel('Why').fill('The client wants a bigger deposit')
      await shot(page, '554-ask-dialog-1440')
      await page.getByTestId('payment-ask-send').click(); await page.waitForTimeout(1500)
      const ask = one(`select id || '|' || status || '|' || note from quote_payment_changes where quote_id = '${qLock}' and kind = 'ask'`)
      ok('the ask is kept, waiting, with its note', /\|pending\|The client wants a bigger deposit$/.test(ask), ask)
      ok('…the quote keeps its schedule until it is answered', sql(`select cast(pct as integer) from quote_payments where quote_id = '${qLock}' order by position`).split('\n').join('/') === '10/30/30/30')
      ok('the Owners and Admins hear it', Number(one(`select count(*) from notifications where kind = 'payment_change_asked' and quote_id = '${qLock}' and member_id in ('dane','huimin')`)) === 2)
      ok('the asker reads their ask in the section', /Waiting for an Owner or an Admin/.test(await page.getByTestId('payment-ask-panel').innerText()))
      await shot(page, '554-asked-designer-1440')
      as('dane')
      await page.goto(`${BASE}/quotes/${qLock}`); await ready(page)
      ok('the Owner sees the bar under the tabs', new RegExp(`${SARAH} asks to change the payment schedule to 20/30/30/20`).test(await page.getByTestId('payment-ask-bar').innerText()))
      await shot(page, '554-bar-owner-1440', { clip: { x: 0, y: 0, width: 1440, height: 260 } })
      await page.getByTestId('payment-ask-review').click(); await page.waitForTimeout(800)
      const panel = page.getByTestId('payment-ask-panel')
      ok('the panel shows what was asked against what stands', /was 10%/.test(await panel.innerText()) && /The client wants a bigger deposit/.test(await panel.innerText()))
      await panel.scrollIntoViewIfNeeded(); await shot(page, '554-panel-owner-1440')
      const dash = await desk.newPage(); await dash.goto(`${BASE}/dashboard`); await ready(dash)
      await dash.getByText(/^Approvals( ·)? \d+/).first().click()   /* (Vicky's pending calls 2026-11-25, a deliberate change) R10-2: "Approvals · 3" */; await dash.waitForTimeout(600)
      await dash.getByText(/^See all/).first().click().catch(() => {}); await dash.waitForTimeout(900)
      const askRow = dash.locator('[data-inbox-row^="payment-ask:"]')
      ok('Needs your attention lists it with the Approvals', (await askRow.count()) === 1 && /Sarah asks to change .*’s payment schedule/.test(await askRow.innerText()), await askRow.innerText().catch(() => 'none'))
      await askRow.scrollIntoViewIfNeeded().catch(() => {}); await shot(dash, '554-dashboard-approvals-1440')
      await dash.close()
      await panel.getByTestId('payment-ask-approve').click(); await page.waitForTimeout(1500)
      ok('approved: the schedule is the one asked for', sql(`select cast(pct as integer) from quote_payments where quote_id = '${qLock}' order by position`).split('\n').join('/') === '20/30/30/20')
      ok('…the ask is answered, and Sarah hears it', one(`select status from quote_payment_changes where quote_id = '${qLock}' and kind = 'ask'`) === 'approved' && one(`select count(*) from notifications where kind = 'payment_change_answered' and member_id = 'sarah'`) !== '0')
      await snackUndo(page).click(); await page.waitForTimeout(1500)
      ok('Undo: the schedule back, the ask waiting again', sql(`select cast(pct as integer) from quote_payments where quote_id = '${qLock}' order by position`).split('\n').join('/') === '10/30/30/30' && one(`select status from quote_payment_changes where quote_id = '${qLock}' and kind = 'ask'`) === 'pending')
      await page.reload(); await ready(page)
      await page.getByTestId('payment-ask-review').click(); await page.waitForTimeout(600)
      await page.getByTestId('payment-ask-send-back').click()
      await page.getByRole('dialog', { name: 'Send back' }).getByRole('textbox').fill('Keep the deposit at 10% — the studio’s rule')
      await page.getByRole('dialog', { name: 'Send back' }).getByRole('button', { name: 'Send back' }).click(); await page.waitForTimeout(1500)
      ok('sent back with a note — the schedule stays', one(`select status || '|' || answer_note from quote_payment_changes where quote_id = '${qLock}' and kind = 'ask'`) === 'sent_back|Keep the deposit at 10% — the studio’s rule' && sql(`select cast(pct as integer) from quote_payments where quote_id = '${qLock}' order by position`).split('\n').join('/') === '10/30/30/30')
      as('sarah'); await page.goto(`${BASE}/quotes/${qLock}`); await ready(page)
      ok('the asker reads the answer on the quote', new RegExp(`${DANE} sent back your change to the payment schedule`).test(await page.getByTestId('payment-ask-answer').innerText()) && /Keep the deposit at 10%/.test(await page.getByTestId('payment-ask-answer').innerText()))
      await shot(page, '554-answer-designer-1440', { clip: { x: 0, y: 0, width: 1440, height: 260 } })
      /* a studio split is the Owner's and Admins' to change while locked */
      await page.goto(`${BASE}/templates/payments/20-40-40`); await ready(page)
      ok('a Designer reads a studio split, and why', /only an Owner or an Admin changes the studio’s payment schedules/.test(await page.locator('[data-testid="read-only-line"]').first().innerText()))
      await shot(page, '554-template-locked-1440')
      const save = parse((await call('app/company/payment-templates-actions.ts', 'savePaymentTemplate', '/templates/payments/20-40-40', ['20-40-40', { rows: [{ name: 'All', description: null, pct: 100 }] }])).value)
      ok('…and the server refuses a change', /only an Owner or an Admin changes/.test(save?.error ?? ''), JSON.stringify(save))
      /* phone: the section screen carries the ask panel and the locked menu */
      const p = await phone.newPage()
      await call('app/quotes/payment-change-actions.ts', 'askPaymentChange', `/quotes/${qLock}`, [qLock, { rows: [{ name: 'Deposit', description: 'Upon signing', pct: 50, dueKind: 'approval', dueAt: null, fixedMinor: null, fixedLabel: null }, { name: 'Completion', description: 'Handover', pct: 50, dueKind: 'estimate', dueAt: null, fixedMinor: null, fixedLabel: null }], note: 'Half now, half at handover' }])
      await p.goto(`${BASE}/quotes/${qLock}?edit=payment`); await ready(p)
      ok('390: the section screen shows the ask', /Half now, half at handover/.test(await p.getByTestId('payment-ask-panel').innerText().catch(() => '')))
      ok('390: no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
      await shot(p, '554-section-screen-390')
      await p.getByRole('button', { name: 'More options for Payment Schedule' }).first().click(); await p.waitForTimeout(500)
      await p.getByTestId('payment-ask-open').click(); await p.waitForTimeout(700)
      ok('390: the ask opens as the house sheet, the asker’s own rows in it', await p.getByTestId('payment-ask-dialog').isVisible() && (await p.getByTestId('payment-ask-row').count()) === 2)
      await shot(p, '554-ask-sheet-390'); await p.close()
      const t = await tablet.newPage(); await t.goto(`${BASE}/quotes/${qLock}?edit=payment`); await ready(t)
      ok('768 touch: the section screen shows the ask, no sideways scroll', /Half now, half at handover/.test(await t.getByTestId('payment-ask-panel').innerText().catch(() => '')) && await t.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
      await shot(t, '554-section-screen-768'); await t.close()
      /* Who may do what */
      as('dane'); await page.goto(`${BASE}/settings?section=studio`); await ready(page)
      const reach = (key) => page.getByTestId(`may-${key}`).locator('[data-reach]').evaluateAll((els) => els.map((e) => e.getAttribute('data-reach')))
      ok('Who may do what: a Designer submits a change', JSON.stringify(await reach('payments')) === '["yes","yes","submit","submit","no","no"]', JSON.stringify(await reach('payments')))
      ok('…an Owner or an Admin approves it', JSON.stringify(await reach('payments-approve')) === '["yes","yes","no","no","no","no"]')
      /* Activity says it */
      await page.goto(`${BASE}/leads/${GERALD}/activity`); await ready(page)
      ok('Activity: the ask and its answer, each with who', new RegExp(`${SARAH} asked to change .*payment schedule to 20/30/30/20`).test(await page.locator('main').innerText()) && /sent back the change to .*payment schedule/.test(await page.locator('main').innerText()))
    })

    ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '))
  } finally {
    /* everything back: the quotes it made (their schedules, changes and versions go with them), the settings, the templates, the bell */
    if (made.length) {
      const ids = `('${made.filter(Boolean).join("','")}')`
      for (const t of ['quote_payment_changes', 'quote_payments', 'quote_items', 'quote_versions', 'quote_files', 'quote_item_comments', 'notifications', 'lead_tasks']) sql(`delete from ${t} where quote_id in ${ids}`)   // the CLI keeps no foreign keys: each child by hand
      sql(`delete from quotes where id in ${ids}`)
    }
    sql(`delete from payment_templates where id = 'probe-sarah-split'`)
    sql(`update payment_templates set under_minor = null, under_basis = null where id = '20-40-40'`)
    putSetting('quote_rules', KEEP.rules); putSetting('quote_numbering', KEEP.numbering)
    sql(`delete from notifications where rowid > ${KEEP.maxNotif}`)
    sql(`update quotes set number = 'OM-10006' where number like 'SQ/RES/%047'`)
    as(KEEP.you || 'dane')
    ok('the DB is as it was: no payment changes left', one(`select count(*) from quote_payment_changes`) === KEEP.changes)
    await browser.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
