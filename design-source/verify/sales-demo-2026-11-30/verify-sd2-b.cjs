// The sales demo, round 17, lane B (2026-12-01) — money words, the receipt, Maison AI's overdue, a variation order's door, a possessive.
// Asserts the RULES: Maison AI's sum is collectOf's · a receipt for an invoice with a credit note prints the credit line and the net · a To pay row that
// waits says why in the row · New ▾ › Variation order opens a draft in the quote editor (Owner and Designer, 1440 and 390) · the Payments badge and
// the Dashboard's head count are the rows their lists show · a possessive of a name ending in s · sentence case on buttons and menu items.
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const fs = require('fs'), path = require('path')
const [,, PORT, DB, SHOTS] = process.argv
const BASE = `http://localhost:${PORT}`
const ROOT = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q}"`).toString().trim()
const as = (m) => sql(`update members set is_you = (id = '${m}')`)
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`) }
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const walk = (d, out = []) => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const r = `${d}/${e.name}`; e.isDirectory() ? walk(r, out) : /\.tsx?$/.test(e.name) && out.push(r) } return out }
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const money = (s) => Number(String(s).replace(/[^0-9.]/g, ''))
;(async () => {
  const before = new Set(sql(`select id from quotes where kind='variation'`).split('\n').filter(Boolean))
  const meBefore = sql(`select id from members where is_you = 1`)
  const browser = await chromium.launch({ channel: 'chrome' })
  const ctx = (w, h, touch = false) => browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch })
  const settle = async (pg) => { for (const t of ['Got it', 'Not now']) { const b = pg.getByRole('button', { name: t }).first(); if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}) } }
  const go = async (pg, p) => { await pg.goto(BASE + p, { waitUntil: 'networkidle' }); await settle(pg) }
  try {
    // 1 · Maison AI's "what is owed" is the one helper's sum (the Dashboard's and Finance's figure)
    ok(/collectOf/.test(read('lib/maison-ai/answer.ts')), '1 · Maison AI’s owed answer reads `collectOf` — no sum of its own')
    const ryan = sql(`select id from projects where number='P-2026-001'`)
    as('michelle')
    { const c = await ctx(1440, 1024); const p = await c.newPage()
      await go(p, `/projects/${ryan}/money`)
      const tile = money((await p.locator('body').innerText()).match(/To collect\s*\n?\s*S\$\s*([0-9,]+)/)?.[1])
      await go(p, '/leads')
      await p.getByRole('button', { name: 'Maison AI' }).click(); await p.waitForTimeout(500)
      const sheet = p.locator('[role="dialog"][aria-label="Maison AI suggestions"]')
      const i = sheet.locator('[data-testid="maison-ask"] input'); await i.fill('Who owes us money?'); await i.press('Enter'); await p.waitForTimeout(2800)
      const ans = (await sheet.locator('[data-testid="maison-answer"]').allInnerTexts()).join(' | ')
      const said = money(ans.match(/S\$\s*([0-9,]+(?:\.[0-9]+)?) to collect/)?.[1])
      ok(tile > 0 && Math.round(said) === tile, `1 · a Designer’s Maison AI says the project’s To collect (${said} against the tile ${tile})`)
      await c.close() }
    as('dane')

    // 2 · a receipt for an invoice with a credit note prints the credit line and the net
    const ben = sql(`select id from projects where number='P-2026-002'`)
    const pay = sql(`select p.id from project_payments p join project_invoices i on i.id = p.invoice_id where p.receipt_number = 'RCT-2026-004'`)
    const cn = sql(`select c.number || '|' || c.amount_minor from credit_notes c join project_invoices i on i.id = c.invoice_id join project_payments p on p.invoice_id = i.id where p.receipt_number = 'RCT-2026-004' and c.status = 'issued' and c.kind = 'credit'`).split('|')
    for (const [w, h, tag] of [[1440, 1024, '1440'], [390, 844, '390']]) {
      const c = await ctx(w, h, w < 768); const p = await c.newPage()
      await go(p, `/projects/${ben}/receipts/${pay}`)
      const line = p.getByTestId('receipt-credit-line'), amt = p.getByTestId('receipt-credit-amount'), bal = p.getByTestId('receipt-balance')
      ok(await line.count() === 1 && (await line.innerText()).includes(cn[0]), `2 · ${tag}: the receipt names the credit note (${cn[0]}) on its invoice`)
      ok(money(await amt.innerText()) === Number(cn[1]) / 100, `2 · ${tag}: …with its amount, as the invoice prints it`)
      ok(/S\$\s*0\.00/.test(await bal.innerText()), `2 · ${tag}: …and the balance it leaves (${(await bal.innerText()).trim()}) — cents on the paper`)
      await p.waitForTimeout(1500); await p.screenshot({ path: `${SHOTS}/sd2b-receipt-${tag}.png`, fullPage: true }); await c.close()
    }
    // a receipt with no credit note is as it was
    { const c = await ctx(1440, 1024); const p = await c.newPage()
      const pid2 = sql(`select p.id || '|' || i.project_id from project_payments p join project_invoices i on i.id = p.invoice_id where p.receipt_number = 'RCT-2026-001'`).split('|')
      await go(p, `/projects/${pid2[1]}/receipts/${pid2[0]}`)
      ok(await p.getByTestId('receipt-credit-line').count() === 0, '2 · a receipt whose invoice has no credit note prints no credit line'); await c.close() }

    // 3 · a To pay row that waits (no verb) says why in the row
    for (const [w, h, touch, tag] of [[1440, 1024, false, '1440'], [1280, 800, false, '1280'], [768, 1024, true, '768'], [390, 844, true, '390']]) {
      const c = await ctx(w, h, touch); const p = await c.newPage()
      await go(p, '/company/finance/todo')
      const row = p.locator('[data-todo]').filter({ hasText: 'Woodcraft' }).first()
      const text = (await row.innerText()).replace(/\n/g, ' · ')
      ok(/Waiting on .+ check/.test(text), `3 · ${tag}: the waiting Woodcraft bill’s row says why — “${text.match(/Waiting on [^·]*check/)?.[0] ?? text.slice(0, 60)}”`)
      await row.scrollIntoViewIfNeeded().catch(() => {}); await p.screenshot({ path: `${SHOTS}/sd2b-pay-row-${tag}.png` }); await c.close()
    }
    { const c = await ctx(1440, 1024); const p = await c.newPage(); await go(p, '/company/finance/todo')
      const rows = p.locator('[data-todo^="bill-"]'); const n = await rows.count(); let bare = 0
      for (let i = 0; i < n; i++) { const r = rows.nth(i); const verbs = await r.getByRole('button', { name: /^(Pay|Approve|Review|Confirm|Remind|Record)/ }).count(); if (!verbs && await r.getByTestId('todo-why').count() === 0) bare++ }
      ok(n > 0 && bare === 0, `3 · every To pay bill row has its verb or its reason (${n} rows, ${bare} bare)`); await c.close() }

    // 4 · New ▾ › Variation order opens a draft in the quote editor — Owner and Designer, 1440 and 390
    for (const [who, w, h, touch] of [['dane', 1440, 1024, false], ['michelle', 1440, 1024, false], ['dane', 390, 844, true], ['michelle', 390, 844, true]]) {
      as(who)
      const c = await ctx(w, h, touch); const p = await c.newPage()
      await go(p, `/projects/${ryan}/money`)
      const nb = p.getByRole('button', { name: /^New/ }).first()
      await (touch ? nb.tap() : nb.click()); await p.waitForTimeout(500)
      const vo = p.getByRole('menuitem', { name: /^Variation order/ }).first()
      await (touch ? vo.tap() : vo.click()); await p.waitForURL(/\/quotes\//, { timeout: 15000 }).catch(() => {})
      ok(/\/quotes\/[0-9a-f-]{36}/.test(p.url()), `4 · ${who} at ${w}: Variation order opens the new draft in the quote editor`)
      await p.screenshot({ path: `${SHOTS}/sd2b-vo-${who}-${w}.png` }); await c.close()
    }
    as('dane')

    // 5 · a view counts exactly the rows its top lists (checked, no change): the Payments badge = Needs your attention · n; the Dashboard's head = See all's rows
    { const c = await ctx(1440, 1024); const p = await c.newPage(); await go(p, `/projects/${ryan}/money`)
      const badge = Number((await p.locator('[role="tab"]').filter({ hasText: /^Payments/ }).innerText()).replace(/\D/g, ''))
      const head = Number((await p.locator('body').innerText()).match(/Needs your attention\s*·\s*(\d+)/)?.[1])
      ok(badge > 0 && badge === head, `5 · the Payments tab’s badge (${badge}) is its Needs your attention (${head}), after drafting variation orders too`)
      await go(p, '/dashboard')
      const dhead = Number((await p.locator('body').innerText()).match(/Needs your attention\s*·\s*(\d+)/)?.[1])
      await p.getByRole('button', { name: 'See all' }).first().click(); await p.waitForTimeout(800)
      const dr = p.locator('[role="dialog"]').first(); await dr.getByTestId('needs-standing-more').click().catch(() => {}); await p.waitForTimeout(400)
      const rowsN = await dr.locator('[data-kb-row]').count()
      ok(dhead > 0 && dhead === rowsN, `5 · the Dashboard’s Needs your attention · ${dhead} is See all’s ${rowsN} rows`); await c.close() }

    // 6 · one possessive helper: "Interiors’", never "Interiors’s"
    { const out = execSync(`cd "${ROOT}" && npx tsx -e "import { possessive as p } from './lib/format'; console.log([p('Kopi Lane Interiors'), p('Benjamin Han'), p('Chris'), p('Wong Ltd')].join('|'))"`).toString().trim()
      ok(out === 'Kopi Lane Interiors’|Benjamin Han’s|Chris’|Wong Ltd’s', `6 · possessive(): ${out}`) }
    { const roots = ['components/projects', 'components/finance', 'components/portal', 'components/dashboard', 'components/quotes', 'components/xray', 'components/maison-ai', 'app/projects', 'app/receipt', 'app/invoice', 'lib/projects', 'lib/finance', 'lib/dashboard', 'lib/maison-ai']
      const names = /\$\{(?:[^{}`]*\b(?:client|first|name|who|vendor|studio|entity|otherStudio|person|clientFirst|firstName)\b[^{}`]*)\}’s\b/
      const bad = []
      for (const r of roots) for (const f of walk(r)) { const s = stripComments(read(f)); const m = s.match(names); if (m) bad.push(`${f}: ${m[0]}`) }
      ok(bad.length === 0, `6 · no name is glued to ’s in these files (${bad.length} left${bad.length ? ': ' + bad.slice(0, 3).join(' · ') : ''})`)
      const xr = read('lib/xray/compare.ts'); ok(/possessive\(O\)/.test(xr) && !/\$\{O\}’s/.test(xr), '6 · the X-Ray’s evidence lines say "Interiors’ quote" through possessive()') }

    // 7 · sentence case on buttons and menu items (names of places stay)
    { const c = await ctx(1440, 1024); const p = await c.newPage(); await go(p, '/projects')
      await p.getByRole('button', { name: /^Filters/ }).first().click(); await p.waitForTimeout(500)
      const clear = p.getByRole('dialog').getByRole('button', { name: /^clear all$/i })
      ok(await clear.count() === 1 && (await clear.innerText()).trim() === 'Clear all', '7 · Projects’ Filters: “Clear all”, never “Clear All”'); await p.screenshot({ path: `${SHOTS}/sd2b-filters-1440.png` }); await c.close() }
    { const c = await ctx(390, 844, true); const p = await c.newPage(); await go(p, `/projects/${ben}/schedule`)
      const verbs = (await p.locator('[data-testid="phone-done"]').allInnerTexts()).map((s) => s.trim())
      ok(verbs.length > 0 && verbs.every((v) => v === 'Mark as done'), `7 · 390: a milestone’s verb reads “Mark as done” (${verbs.length})`); await p.screenshot({ path: `${SHOTS}/sd2b-schedule-390.png` }); await c.close() }
    { const bad = []
      for (const r of ['components/projects', 'lib/projects', 'app/projects']) for (const f of walk(r)) if (/(['"`>])Mark done(['"`<])/.test(stripComments(read(f)))) bad.push(f)
      ok(bad.length === 0, `7 · no “Mark done” is left in projects (${bad.join(', ') || 'none'})`) }
  } finally {
    as(meBefore)
    // leave the db as found: the variation orders this probe started
    const after = sql(`select id from quotes where kind='variation'`).split('\n').filter(Boolean).filter((id) => !before.has(id))
    if (after.length) sql(`delete from quotes where id in (${after.map((x) => `'${x}'`).join(',')})`)
    await browser.close()
  }
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
