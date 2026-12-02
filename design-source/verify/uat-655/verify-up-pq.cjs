// The pending pass (2026-11-03, overnight) · package PQ — Quotes and the papers. Vicky: "go through all the pending things and fix it as you
// recommended." Each item is a recommendation already written down in a build record; one block per item, each asserting its rule:
//  1  B-Q1 (wave C's "one dialog later — the grade choice inside the first"): Mark as confirmed · Mark as signed on a quote offering two grades
//     asks which grade the client chose INSIDE the first (house) dialog — the grade dialog's words and cards, its primary pressable only once
//     a grade is picked, never a second dialog — from the editor's pill (1440), the Quote screen (390), the lead's Quotes tab and Tools › Quotes;
//     the mark records the grade, Undo puts it back; a quote with one price asks as before; the contract's Mark as signed carries the same
//     question from its first view (the lead's Contracts tab and the contract editor).
//  2  B-Q2 (the build-ups round's Q3): Company › Price book — an item saved with its parts says "Built from n parts", read-only, the parts folded
//     under it (name · qty · unit, and cost for a member who sees costs) with one line on where parts change; in the read-only dialog too; at 390.
//  3  quote-editor.tsx's three react-hooks lint errors are gone (eslint on the file), with no change in behaviour: a mark from the pill still
//     stamps the header's "Saved just now".
//  4  B-H3: the other papers print at A4 with the desk's layout — the studio's invoice, receipt, purchase order, selection receipt and credit
//     note, the client's invoice and receipt links, the vendor's PO link and a contract's preview, printed at A4 at the browser's own margins
//     (10 mm): every page carries words, the letterhead sits right as at the desk, the parties side by side; the screen keeps the phone's layout
//     at 390; the lead's info column under print keeps the screen's default; the four own `matchMedia` stores read through `screenOnly`.
//  5  the Price book's empty states name the path a person finds: "the line’s ⋮ › Save to Price book" (Company › Price book › Items and the
//     quote's Price book dialog), "a section’s ⋮ › Save to Price book" (Sections) — and that path is real (the line's and the section's ⋮).
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3921 NODE_PATH=<repo>/node_modules node verify-up-pq.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'pending', 'pq')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3921'
const REPO = path.join(__dirname, '..', '..', '..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const dump = (table, where) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".mode insert ${table}" "select * from ${table} where ${where}"`).toString()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 800) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (q, test, ms = 9000) => { const t = Date.now(); let v = one(q); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const pdfPages = async (buf) => {
  const lib = await import(require('url').pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.mjs')).href)
  const doc = await lib.getDocument({ data: new Uint8Array(buf), useSystemFonts: true }).promise
  const out = []
  for (let i = 1; i <= doc.numPages; i++) {
    const pg = await doc.getPage(i)
    const w = pg.getViewport({ scale: 1 }).width
    const items = (await pg.getTextContent()).items.filter((x) => x.str && x.str.trim()).map((x) => ({ s: x.str.trim(), x: x.transform[4], y: x.transform[5], w: x.width }))
    out.push({ w, items, text: items.map((x) => x.s).join(' ') })
  }
  return out
}

/* the demo's records, read by what they are */
const Q = one(`select id from quotes where kind = 'quote' and grades_json is not null and grade_pick is null and status in ('Approved', 'Sent to Client') and deleted_at is null order by number limit 1`)   // (the sales demo 2026-12-01, a deliberate change) the demo has no Approved quote now (R209: a sent one waits on its client) — the probe marks the two it needs Approved for the run and puts them back. Vivien Lee's OM-10008 (R193 offers it two grades)
const QNUM = one(`select number from quotes where id = '${Q}'`)
const LEAD = one(`select lead_id from quotes where id = '${Q}'`)
const CLIENT_FIRST = (one(`select name from leads where id = '${LEAD}'`).split(/\s+/)[0]) || ''
const PLAIN = one(`select id || '|' || number || '|' || lead_id from quotes where kind = 'quote' and grades_json is null and status in ('Approved', 'Sent to Client') and deleted_at is null and archived_at is null order by (status = 'Approved') desc, number limit 1`).split('|')
const PLAIN_WAS = PLAIN.length === 3 ? one(`select status from quotes where id = '${PLAIN[0]}'`) : ''
const STUDIO = one(`select json_extract(value, '$.details.name') from settings where key = 'brand'`) || 'Demo Studio Pte Ltd'
const START = Math.floor(Date.now() / 1000)
const PART_ITEM = 'probe-pq-built-up'
const CONTRACT = 'probe-pq-contract'
const PORTAL_SID = 'probe-pq-portal-session'
let HOME_KEPT = ''
const MARGIN = { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' }   // the browser's own print margins (Chrome's Default ≈ 1 cm)
/* the Price book as found — item 5 empties it for a moment and puts exactly these back */
const LIVE_ITEMS = sql(`select id from price_book_items where deleted_at is null`).split('\n').filter(Boolean)
const LIVE_SECTIONS = sql(`select id from price_book_sections where deleted_at is null`).split('\n').filter(Boolean)
const LIVE_FOLDERS = sql(`select id from library_folders where deleted_at is null and library in ('book-items', 'book-sections')`).split('\n').filter(Boolean)
const idList = (ids) => ids.map((i) => `'${i.replace(/'/g, "''")}'`).join(',')

;(async () => {
  ok(!!Q && !!LEAD && !!QNUM, `the demo has a quote offering two grades whose client hasn't chosen (${QNUM})`)
  const keepFile = path.join(os.tmpdir(), `up-pq-${process.pid}.sql`)
  fs.writeFileSync(keepFile, dump('quotes', `id = '${Q}'`) + dump('quote_items', `quote_id = '${Q}'`) + dump('quote_payments', `quote_id = '${Q}'`) + dump('lead_tasks', `lead_id = '${LEAD}'`))
  const KEEP = { you: one(`select id from members where is_you = 1`), stages: sql(`select count(*) from stage_logs`), leads: sql(`select group_concat(stage) from (select stage from leads order by id)`),
    costs: one(`select value from settings where key = 'cost_visibility'`), quoteRow: sql(`select status || '|' || coalesce(grade_pick, '') || '|' || amount_minor || '|' || coalesce(amount2_minor, '') from quotes where id = '${Q}'`) }
  if (PLAIN_WAS && PLAIN_WAS !== 'Approved') sql(`update quotes set status = 'Approved' where id = '${PLAIN[0]}'`)
  if (KEEP.quoteRow.split('|')[0] !== 'Approved') sql(`update quotes set status = 'Approved' where id = '${Q}'`)
  const errors = []
  const browser = await chromium.launch()
  const desk = await (await browser.newContext({ viewport: { width: 1440, height: 1024 } })).newPage()
  desk.on('pageerror', (e) => errors.push(e.message))
  const phoneCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const phone = await phoneCtx.newPage()
  phone.on('pageerror', (e) => errors.push(e.message))
  const dialogs = (p) => p.getByRole('dialog').count()
  try {
    /* ── 1 · B-Q1: one dialog ── */
    await step('1 · the editor’s pill (1440): Mark as confirmed asks which grade inside the one dialog', async () => {
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1500)
      const savedBefore = await desk.locator('body').innerText()
      await desk.getByRole('button', { name: /^Approved/ }).first().click(); await desk.waitForTimeout(400)
      await desk.getByRole('menuitemradio', { name: /Confirmed/ }).first().click()
      const dlg = desk.getByRole('dialog', { name: `Mark ${QNUM} “Confirmed”?` })
      await dlg.waitFor({ timeout: 8000 })
      const words = await dlg.innerText()
      ok(/Nothing reaches the client/.test(words), 'the house question as before: “Nothing reaches the client — … Mark it anyway?”')
      ok(words.includes(`Which grade did ${CLIENT_FIRST} choose?`) && /This quote offers two grades\. The one they chose becomes the quote/.test(words), 'the grade dialog’s own words inside it: the question and its line', words.slice(0, 200))
      ok(await dlg.getByTestId('grade-pick-1').isVisible() && await dlg.getByTestId('grade-pick-2').isVisible(), 'the two grades as the house radio cards, each with its total')
      ok(await desk.getByTestId('grade-pick-mark').isDisabled() && (await desk.getByTestId('grade-pick-mark').innerText()).trim() === 'Mark as confirmed', 'its primary waits for a pick: “Mark as confirmed”, not pressable')
      ok(await dialogs(desk) === 1, 'one dialog — no second one behind or after it')
      await shot(desk, 'bq1-editor-dialog-1440')
      await dlg.getByTestId('grade-pick-2').click(); await desk.waitForTimeout(250)
      const label = (await desk.getByTestId('grade-pick-mark').innerText()).trim()
      ok(/^Mark as confirmed · \S+/.test(label) && !(await desk.getByTestId('grade-pick-mark').isDisabled()), `picked, the primary names the grade, as the grade dialog did (“${label}”)`)
      await shot(desk, 'bq1-editor-dialog-picked-1440')
      await desk.getByTestId('grade-pick-mark').click()
      let most = 1; const t0 = Date.now(); while (Date.now() - t0 < 2500) { most = Math.max(most, await dialogs(desk)); if (await dialogs(desk) === 0) break; await desk.waitForTimeout(100) }
      ok(most === 1, 'no second dialog opens while it marks')
      const marked = await until(`select coalesce(grade_pick, '') || '|' || (grade_marked_by is not null) || '|' || status from quotes where id = '${Q}'`, (v) => v === '2|1|Confirmed')
      ok(marked === '2|1|Confirmed', 'the mark records the grade (the second), marked by the member, and the status', marked)
      await desk.waitForTimeout(600)
      ok(await dialogs(desk) === 0, 'the dialog closes once the mark lands')
      /* 3 · no change in behaviour: the header's saved words follow the mark (the clock now rides with the change) */
      const savedAfter = await desk.locator('body').innerText()
      ok(/Saved just now/.test(savedAfter), `3 · the header says “Saved just now” after the mark (was: ${/Saved [^\n]*/.exec(savedBefore)?.[0] ?? '—'})`)
      const snack = desk.getByRole('button', { name: 'Undo' }).last()
      ok(await snack.isVisible().catch(() => false), 'the snackbar offers Undo, as today')
      await snack.click()
      const back = await until(`select status || '|' || coalesce(grade_pick, '') from quotes where id = '${Q}'`, (v) => v === 'Approved|')
      ok(back === 'Approved|', 'Undo puts the status and the grade back', back)
    })

    await step('1 · the Quote screen (390): the same one dialog', async () => {
      await phone.goto(`${BASE}/quotes/${Q}`); await settle(phone, 1500)
      await phone.getByRole('button', { name: /^Approved/ }).first().click(); await phone.waitForTimeout(600)
      await phone.getByRole('menuitemradio', { name: /Confirmed/ }).first().click()
      const dlg = phone.getByRole('dialog', { name: `Mark ${QNUM} “Confirmed”?` }); await dlg.waitFor({ timeout: 8000 }); await phone.waitForTimeout(400)
      ok(await dlg.getByTestId('grade-pick-ask').isVisible() && await phone.getByTestId('grade-pick-mark').isDisabled(), 'the question and the two cards in the one dialog; Mark as confirmed waits')
      const box = await dlg.boundingBox()
      ok(!!box && box.x >= 0 && box.x + box.width <= 390, 'the dialog fits the phone’s width')
      ok(await phone.evaluate(() => document.documentElement.scrollWidth <= 390), 'no sideways scroll at 390')
      await shot(phone, 'bq1-screen-dialog-390')
      await dlg.getByRole('button', { name: 'Cancel' }).click(); await phone.waitForTimeout(400)
      ok(one(`select status from quotes where id = '${Q}'`) === 'Approved', 'Cancel writes nothing')
    })

    await step('1 · the lead’s Quotes tab and Tools › Quotes: the row’s status menu asks in the one dialog', async () => {
      for (const [where, url, to] of [['the lead’s Quotes tab', `/leads/${LEAD}/quotes`, 'Confirmed'], ['Tools › Quotes', '/quotes', 'Signed']]) {
        await desk.goto(`${BASE}${url}`); await settle(desk, 1500)
        await desk.locator('[role="row"]').filter({ hasText: QNUM }).first().getByRole('button', { name: /— change status$/ }).click(); await desk.waitForTimeout(400)
        await desk.getByRole('menuitem', { name: new RegExp(`^${to}`) }).first().click()
        const dlg = desk.getByRole('dialog').first(); await dlg.waitFor({ timeout: 8000 }); await desk.waitForTimeout(400)
        const words = await dlg.innerText()
        ok(words.includes(`Which grade did ${CLIENT_FIRST} choose?`) && await desk.getByTestId('grade-pick-mark').isDisabled() && await dialogs(desk) === 1, `${where}: the grade question inside the one dialog, its primary waiting`)
        ok((await desk.getByTestId('grade-pick-mark').innerText()).trim() === `Mark as ${to === 'Signed' ? 'signed' : 'confirmed'}`, `${where}: the primary reads “Mark as ${to === 'Signed' ? 'signed' : 'confirmed'}”`)
        await shot(desk, `bq1-${to === 'Signed' ? 'tools' : 'lead-tab'}-dialog-1440`)
        await dlg.getByRole('button', { name: 'Cancel' }).click(); await desk.waitForTimeout(300)
      }
      ok(one(`select status from quotes where id = '${Q}'`) === 'Approved', 'nothing written by asking')
    })

    await step('1 · a quote with one price asks as before', async () => {
      if (PLAIN.length < 3) { ok(true, 'no plain Approved quote in the demo to look at'); return }
      await desk.goto(`${BASE}/leads/${PLAIN[2]}/quotes`); await settle(desk, 1500)
      await desk.locator('[role="row"]').filter({ hasText: PLAIN[1] }).first().getByRole('button', { name: /— change status$/ }).click(); await desk.waitForTimeout(400)
      await desk.getByRole('menuitem', { name: /^Confirmed/ }).first().click()
      const dlg = desk.getByRole('dialog', { name: `Mark ${PLAIN[1]} “Confirmed”?` }); await dlg.waitFor({ timeout: 8000 })
      ok(!(await dlg.getByTestId('grade-pick-ask').count()) && await dlg.getByRole('button', { name: 'Mark “Confirmed”' }).isEnabled(), 'no grade question; “Mark “Confirmed”” pressable at once')
      await dlg.getByRole('button', { name: 'Cancel' }).click(); await desk.waitForTimeout(300)
    })

    await step('1 · the contract’s Mark as signed carries the same question from its first view', async () => {
      sql(`insert into contracts (id, lead_id, title, status, created_at, from_quote_id) values ('${CONTRACT}', '${LEAD}', 'Probe agreement — two grades', 'Draft', ${START}, '${Q}')`)
      await desk.goto(`${BASE}/leads/${LEAD}/contracts`); await settle(desk, 1500)
      await desk.locator(`[data-kb-id="${CONTRACT}"]`).first().hover().catch(() => {})
      await desk.getByRole('button', { name: 'More actions for Probe agreement — two grades' }).first().click(); await desk.waitForTimeout(300)
      await desk.getByRole('menuitem', { name: 'Mark as signed…' }).click()
      const dlg = desk.getByRole('dialog', { name: 'Mark as signed' }); await dlg.waitFor({ timeout: 8000 }); await desk.waitForTimeout(300)
      ok(await dlg.getByTestId('mark-signed-grade-ask').isVisible() && (await dlg.innerText()).includes(`Which grade did ${CLIENT_FIRST} choose?`), 'the lead’s Contracts tab: the grade question is there as the dialog opens — the same words and cards, naming the client (the lead, while the contract has no recipient)')
      ok(await dlg.getByTestId('mark-signed-save').isDisabled(), 'Mark as signed waits for a pick (it asked only after a first press before)')
      await shot(desk, 'bq1-contract-dialog-1440')
      await dlg.getByTestId('mark-signed-grade-1').click(); await desk.waitForTimeout(200)
      ok(/^Mark as signed · \S+/.test((await dlg.getByTestId('mark-signed-save').innerText()).trim()), 'picked, it names the grade')
      await dlg.getByRole('button', { name: 'Cancel' }).click(); await desk.waitForTimeout(300)
      await desk.goto(`${BASE}/contracts/${CONTRACT}`); await settle(desk, 2000)
      await desk.getByRole('button', { name: 'More options' }).first().click(); await desk.waitForTimeout(300)
      await desk.getByRole('menuitem', { name: 'Mark as signed…' }).click()
      const d2 = desk.getByRole('dialog', { name: 'Mark as signed' }); await d2.waitFor({ timeout: 8000 }); await desk.waitForTimeout(300)
      ok(await d2.getByTestId('mark-signed-grade-ask').isVisible() && await d2.getByTestId('mark-signed-save').isDisabled(), 'the contract editor: the same, from the first view')
      await d2.getByRole('button', { name: 'Cancel' }).click(); await desk.waitForTimeout(300)
      ok(one(`select status from contracts where id = '${CONTRACT}'`) === 'Draft' && one(`select coalesce(grade_pick, '') from quotes where id = '${Q}'`) === '', 'nothing written by asking')
    })

    /* ── 2 · B-Q2: Built from n parts ── */
    const part = (name, qty, unit, cost, markup) => ({ name, description: null, descriptionHtml: null, qty, unit, costMinor: cost, markupMinor: markup, discountPct: 0, gstPct: 9, room: null, category: 'Carpentry', section: null, printAs: null, printAsText: null, highlight: null, icon: null })
    const PARTS = [part('Plywood carcass, 18 mm', 3, 'Sheets', 8500, 2500), part('Soft-close hinges', 12, 'Pieces', 450, 150), part('Laminate finish', 2.5, 'm2', 6000, 1800)]
    sql(`insert into price_book_items (id, name, kind, unit, cost_minor, markup_minor, created_at, status, category, lines_json) values ('${PART_ITEM}', 'Probe wardrobe, built up', 'item', 'ft run', 0, 0, ${START}, 'live', 'Carpentry', '${JSON.stringify({ partLines: PARTS }).replace(/'/g, "''")}')`)
    const plainItem = one(`select id from price_book_items where deleted_at is null and lines_json is null and status = 'live' order by name limit 1`)
    await step('2 · Company › Price book (1440, an Owner): Built from 3 parts, folded, with costs', async () => {
      await desk.goto(`${BASE}/company/price-book?open=${PART_ITEM}`); await settle(desk, 1800)
      const dlg = desk.getByTestId('item-dialog')
      await dlg.waitFor({ timeout: 8000 })
      const toggle = desk.getByTestId('item-parts-toggle')
      ok(await toggle.isVisible() && (await toggle.innerText()).includes('Built from 3 parts'), 'the item says “Built from 3 parts” under its price')
      ok(await desk.getByTestId('item-part').count() === 0 && (await toggle.getAttribute('aria-expanded')) === 'false', 'folded until pressed')
      await toggle.click(); await desk.waitForTimeout(300)
      const rows = desk.getByTestId('item-part')
      ok(await rows.count() === 3, 'pressed, its three parts show')
      const first = (await rows.first().innerText()).replace(/\s+/g, ' ')
      ok(/Plywood carcass, 18 mm/.test(first) && /\b3\b/.test(first) && /Sheets/.test(first) && /S\$85\.00/.test(first), `a part reads name · qty · unit · cost (“${first}”)`)
      ok(await desk.getByRole('table', { name: 'Parts' }).getByRole('columnheader', { name: 'Cost' }).count() === 1, 'an Owner sees the Cost column')
      ok(/Parts change on a quote’s Items/.test(await dlg.innerText()), 'one line says where parts change: a quote’s Items')
      ok(await desk.getByRole('table', { name: 'Parts' }).locator('input, textarea, [contenteditable="true"]').count() === 0, 'read-only: nothing in it to type into')
      await shot(desk, 'bq2-item-parts-1440')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      if (plainItem) {
        await desk.goto(`${BASE}/company/price-book?open=${plainItem}`); await settle(desk, 1500)
        ok(await desk.getByTestId('item-dialog').isVisible() && await desk.getByTestId('item-parts-toggle').count() === 0, 'an item with no parts says nothing about parts')
        await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      }
    })
    await step('2 · the read-only dialog (a Designer) — and no cost for a member who doesn’t see costs', async () => {
      sql(`update members set is_you = (id = 'sarah')`)
      try {
      await desk.goto(`${BASE}/company/price-book?open=${PART_ITEM}`); await settle(desk, 1800)
      const dlg = desk.getByTestId('item-dialog'); await dlg.waitFor({ timeout: 8000 })
      ok(/Item details/.test(await desk.getByRole('dialog').first().innerText()), 'a Designer reads the item (Item details, read-only)')
      const toggle = desk.getByTestId('item-parts-toggle')
      ok(await toggle.isEnabled(), 'the fold still opens in the read-only dialog')
      await toggle.click(); await desk.waitForTimeout(300)
      ok(await desk.getByTestId('item-part').count() === 3, 'its parts show')
      await shot(desk, 'bq2-item-parts-readonly-1440')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      sql(`insert into settings (key, value, updated_at) values ('cost_visibility', '{"admin":true,"manager":true,"designer":false,"accounting":true}', ${START}) on conflict(key) do update set value = excluded.value`)
      await desk.goto(`${BASE}/company/price-book?open=${PART_ITEM}`); await settle(desk, 1800)
      await desk.getByTestId('item-parts-toggle').click(); await desk.waitForTimeout(300)
      const t = desk.getByRole('table', { name: 'Parts' })
      ok(await t.getByRole('columnheader', { name: 'Cost' }).count() === 0 && !/S\$85\.00/.test(await t.innerText()), 'with the Designer’s costs switched off: no Cost column, no cost anywhere in the parts')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      } finally {
        if (KEEP.costs) sql(`update settings set value = '${KEEP.costs.replace(/'/g, "''")}' where key = 'cost_visibility'`); else sql(`delete from settings where key = 'cost_visibility'`)
        sql(`update members set is_you = (id = '${KEEP.you}')`)
      }
    })
    await step('2 · at 390 (touch): the fold and its parts fit', async () => {
      await phone.goto(`${BASE}/company/price-book?open=${PART_ITEM}`); await settle(phone, 1800)
      await phone.getByTestId('item-parts-toggle').scrollIntoViewIfNeeded(); await phone.getByTestId('item-parts-toggle').click(); await phone.waitForTimeout(400)
      await phone.getByRole('table', { name: 'Parts' }).scrollIntoViewIfNeeded()
      const rows = phone.getByTestId('item-part')
      ok(await rows.count() === 3, 'the three parts show on a phone')
      const r = await phone.getByRole('table', { name: 'Parts' }).boundingBox()
      ok(!!r && r.x >= 0 && r.x + r.width <= 390, 'the parts table fits the phone’s width')
      await shot(phone, 'bq2-item-parts-390')
      await phone.keyboard.press('Escape').catch(() => {}); await phone.waitForTimeout(300)
    })

    /* ── 3 · the editor's lint ── */
    await step('3 · quote-editor.tsx lints clean (react-hooks), behaviour as before', async () => {
      let out = ''
      try { out = execSync('npx eslint components/quotes/editor/quote-editor.tsx', { cwd: REPO, stdio: 'pipe' }).toString() } catch (e) { out = `${e.stdout ?? ''}${e.stderr ?? ''}` }
      ok(!/\berror\b/.test(out), 'eslint: no error in components/quotes/editor/quote-editor.tsx', out.split('\n').filter((l) => /error/.test(l)).slice(0, 3).join(' / '))
      /* the mark's saved stamp was checked in item 1 ("Saved just now") */
    })

    /* ── 4 · B-H3: the other papers print at A4 with the desk's layout ── */
    const P1 = one(`select project_id from project_invoices where status = 'sent' and share_token is not null order by created_at limit 1`)
    const INV = one(`select id || '|' || share_token from project_invoices where project_id = '${P1}' and status = 'sent' and share_token is not null order by created_at limit 1`).split('|')
    const PAY = one(`select id || '|' || project_id || '|' || share_token from project_payments where receipt_number is not null and share_token is not null order by created_at limit 1`).split('|')
    const PO = one(`select id || '|' || project_id || '|' || vendor_token from purchase_orders where vendor_token is not null and deleted_at is null and status = 'sent' order by number limit 1`).split('|')
    const SEL = one(`select id || '|' || project_id from project_selections where chosen_option_id is not null order by chosen_at limit 1`).split('|')
    const CN = one(`select id || '|' || project_id from credit_notes order by number limit 1`).split('|')
    const SIGNED = one(`select id from contracts where status = 'Signed' and signed_body is not null and deleted_at is null order by signed_at limit 1`)
    /* the client's own copies in the portal: a session for the project's client (put back in finally — the visit's stamps too) */
    const SLUG = one(`select slug from portal_addresses where retired_at is null order by created_at desc limit 1`)
    const HOME = one(`select homeowner_id from homeowner_lead_links where lead_id = (select lead_id from projects where id = '${P1}') limit 1`)
    if (SLUG && HOME) {
      fs.appendFileSync(keepFile, dump('homeowner_lead_links', `homeowner_id = '${HOME}'`)); HOME_KEPT = HOME
      sql(`insert into portal_sessions (id, homeowner_id, kind, created_at, expires_at) values ('${PORTAL_SID}', '${HOME}', 'client', ${START}, ${START + 3600})`)
      await desk.context().addCookies([{ name: 'om_portal', value: PORTAL_SID, domain: 'localhost', path: '/my' }])
    }
    const papers = [
      { name: 'the studio’s invoice', url: `/projects/${P1}/invoices/${INV[0]}`, parties: ['BILL TO', 'PROJECT'], shot: 'invoice' },
      { name: 'the client’s invoice link', url: `/invoice/${INV[1]}`, parties: ['BILL TO', 'PROJECT'], shot: 'invoice-link' },
      { name: 'the studio’s receipt', url: `/projects/${PAY[1]}/receipts/${PAY[0]}`, shot: 'receipt' },
      { name: 'the client’s receipt link', url: `/receipt/${PAY[2]}`, shot: 'receipt-link' },
      { name: 'the studio’s purchase order', url: `/projects/${PO[1]}/purchase-orders/${PO[0]}`, parties: ['TO', 'DELIVER TO'], shot: 'po' },
      { name: 'the vendor’s PO link', url: `/po/${PO[2]}`, parties: ['TO', 'DELIVER TO'], shot: 'po-link' },
      { name: 'the selection receipt', url: `/projects/${SEL[1]}/selection-receipts/${SEL[0]}`, shot: 'selection-receipt' },
      { name: 'the credit note', url: `/projects/${CN[1]}/credit-notes/${CN[0]}`, shot: 'credit-note' },
      ...(SIGNED ? [{ name: 'a contract’s preview', url: `/contracts/${SIGNED}/preview`, shot: 'contract-preview' }] : []),
      ...(SLUG && HOME ? [{ name: 'the portal’s invoice', url: `/my/${SLUG}/money/invoice/${INV[0]}`, parties: ['BILL TO', 'PROJECT'], shot: 'portal-invoice' }] : []),
    ]
    await step('4 · every paper printed at A4 at the browser’s margins keeps the desk’s layout', async () => {
      for (const p of papers) {
        const r = await desk.goto(`${BASE}${p.url}`, { waitUntil: 'networkidle' }).catch(() => null)
        await desk.waitForTimeout(1200)
        if (!r || r.status() >= 400) { ok(false, `${p.name}: opens (${r?.status() ?? 'no answer'})`); continue }
        await shot(desk, `bh3-${p.shot}-1440`)
        const buf = await desk.pdf({ format: 'A4', printBackground: true, margin: MARGIN })
        fs.writeFileSync(path.join(dir, `bh3-${p.shot}-a4.pdf`), buf)
        const pages = await pdfPages(buf)
        const blank = pages.map((g, i) => (g.text.replace(/[\s·—-]/g, '').length < 12 ? i + 1 : 0)).filter(Boolean)
        ok(pages.length > 0 && blank.length === 0, `${p.name} · A4: ${pages.length} page${pages.length === 1 ? '' : 's'}, none blank${blank.length ? ` (blank: ${blank.join(', ')})` : ''}`)
        const first = pages[0]
        const name = first?.items.find((x) => x.s.startsWith(STUDIO.slice(0, 12)))
        ok(!!name && name.x > first.w / 2, `${p.name} · A4: the letterhead sits right, as at the desk (the studio’s name at ${name ? Math.round(name.x) : '—'} of ${first ? Math.round(first.w) : '—'})`)
        if (p.parties) {
          const a = first.items.find((x) => x.s === p.parties[0]), b = first.items.find((x) => x.s === p.parties[1])
          ok(!!a && !!b && Math.abs(a.y - b.y) < 2 && b.x > a.x, `${p.name} · A4: ${p.parties[0]} and ${p.parties[1]} side by side, as at the desk`)
        }
      }
    })
    await step('4 · the screen keeps its own layouts (a phone’s paper is the phone’s)', async () => {
      const inv = papers[0]
      await phone.goto(`${BASE}${inv.url}`); await settle(phone, 1500)
      const dirPhone = await phone.evaluate(() => { const h = document.querySelector('[data-testid="invoice-page"] header:not([class*="bar"])'); return h ? getComputedStyle(h).flexDirection : null })
      ok(dirPhone === 'column', `390 (touch): the invoice’s letterhead stacks, as a phone’s did (${dirPhone})`)
      await shot(phone, 'bh3-invoice-390')
      await desk.goto(`${BASE}${inv.url}`); await settle(desk, 1200)
      const dirDesk = await desk.evaluate(() => { const h = document.querySelector('[data-testid="invoice-page"] header:not([class*="bar"])'); return h ? getComputedStyle(h).flexDirection : null })
      ok(dirDesk === 'row', `1440: the letterhead in a row, as before (${dirDesk})`)
    })
    await step('4 · the JS stores ask the screen, never the paper', async () => {
      const pc = await browser.newContext({ viewport: { width: 718, height: 1000 } })
      const pp = await pc.newPage()
      await pp.goto(`${BASE}/leads/${LEAD}`); await settle(pp, 400)
      await pp.evaluate(() => { try { localStorage.removeItem('om.detail.infoColumn') } catch {} })
      await pp.emulateMedia({ media: 'print' })
      await pp.reload(); await settle(pp, 1500)
      const state = await pp.locator('aside[aria-label="Lead info"]').first().getAttribute('data-state').catch(() => null)
      ok(state === 'expanded', `under print at the paper’s width, the lead’s info column keeps the screen’s default (${state})`)
      await pc.close()
      const read = (f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf8') } catch { return '' } }
      const files = ['components/leads/detail/info-column.tsx', 'components/projects/choices/project-choices.tsx', 'components/visualizer/editor/describe-box.tsx', 'components/shell/shortcuts/shortcuts-layer.tsx']
      const raw = files.filter((f) => /window\.matchMedia\((?!screenOnly\()/.test(read(f)))
      ok(files.every((f) => read(f).length > 0) && raw.length === 0, `the four own matchMedia stores read through screenOnly${raw.length ? ` (not yet: ${raw.join(', ')})` : ''}`)
    })

    /* ── 5 · the Price book's empty states name the path ── */
    await step('5 · the path is real: Save to Price book sits in a line’s and a section’s ⋮', async () => {
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1800)
      const line = one(`select name from quote_items where quote_id = '${Q}' and kind = 'item' and parent_id is not null and price_book_item_id is null order by position limit 1`)   // a line from the Price book offers "Save as a new item" in its place
      const section = one(`select name from quote_items where quote_id = '${Q}' and kind = 'group' order by position limit 1`)
      ok(one(`select role from members where is_you = 1`) === 'Owner', 'read as an Owner (who runs the book)')
      await desk.getByRole('button', { name: `More options for ${line}` }).first().click(); await desk.waitForTimeout(400)
      /* (the pending calls build 2026-11-03, a deliberate change — card c02-r178) a line's saves sit under ⋮ › Price book */
      await desk.getByRole('menuitem', { name: /^Price book/ }).first().click(); await desk.waitForTimeout(250)
      ok(await desk.getByRole('menuitem', { name: 'Save to Price book' }).first().isVisible(), `a line’s ⋮ › Price book has “Save to Price book” (${line})`)
      await shot(desk, 'p5-line-menu-1440')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      await desk.getByRole('button', { name: `More options for ${section}` }).first().click(); await desk.waitForTimeout(400)
      ok(await desk.getByRole('menuitem', { name: 'Save to Price book' }).first().isVisible(), `a section’s ⋮ has “Save to Price book” at its top level (${section})`)
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
    })
    await step('5 · the empty states say “⋮ › Save to Price book”', async () => {
      if (LIVE_ITEMS.length) sql(`update price_book_items set deleted_at = ${START} where id in (${idList(LIVE_ITEMS)})`)
      if (LIVE_SECTIONS.length) sql(`update price_book_sections set deleted_at = ${START} where id in (${idList(LIVE_SECTIONS)})`)
      if (LIVE_FOLDERS.length) sql(`update library_folders set deleted_at = ${START} where id in (${idList(LIVE_FOLDERS)})`)   // an empty book shows no folders either
      sql(`update price_book_items set deleted_at = ${START} where id = '${PART_ITEM}'`)
      await desk.goto(`${BASE}/company/price-book`); await settle(desk, 1800)
      const items = await desk.locator('main').innerText()
      ok(/the line’s ⋮ › Price book › Save to Price book/.test(items) && !/⋯ › Price book › Save to Price book/.test(items), 'Price book › Items: “… (the line’s ⋮ › Price book › Save to Price book)”')   // (the pending calls build 2026-11-03, a deliberate change — card c02-r178)
      await shot(desk, 'p5-items-empty-1440')
      await desk.goto(`${BASE}/company/price-book/sections`); await settle(desk, 1800)
      const secs = await desk.locator('main').innerText()
      ok(/a section’s ⋮ › Save to Price book/.test(secs) && !/section’s ⋯/.test(secs), 'Price book › Sections: “a section’s ⋮ › Save to Price book”')
      await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1800)
      await desk.getByRole('button', { name: /^Price book$/ }).first().click(); await desk.waitForTimeout(800)
      const dlg = await desk.getByRole('dialog').first().innerText().catch(() => '')
      ok(/the line’s ⋮ › Price book › Save to Price book/.test(dlg) && !/⋯ › Price book ›/.test(dlg), 'the quote’s Price book dialog, empty: the same path')   // (the pending calls build 2026-11-03, a deliberate change — card c02-r178)
      await shot(desk, 'p5-quote-dialog-empty-1440')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' / '))
  } finally {
    /* put everything back */
    if (LIVE_ITEMS.length) sql(`update price_book_items set deleted_at = null where id in (${idList(LIVE_ITEMS)})`)
    if (LIVE_SECTIONS.length) sql(`update price_book_sections set deleted_at = null where id in (${idList(LIVE_SECTIONS)})`)
    if (LIVE_FOLDERS.length) sql(`update library_folders set deleted_at = null where id in (${idList(LIVE_FOLDERS)})`)
    sql(`delete from price_book_items where id = '${PART_ITEM}'; delete from price_book_changes where item_id = '${PART_ITEM}'`)
    sql(`delete from contracts where id = '${CONTRACT}'; delete from portal_sessions where id = '${PORTAL_SID}'`)
    if (HOME_KEPT) sql(`delete from homeowner_lead_links where homeowner_id = '${HOME_KEPT}'`)   // its rows come back from the keep file, as found (the portal visit stamps them)
    if (PLAIN_WAS) sql(`update quotes set status = '${PLAIN_WAS}' where id = '${PLAIN[0]}'`)
    sql(`delete from quote_items where quote_id = '${Q}'; delete from quote_payments where quote_id = '${Q}'; delete from quotes where id = '${Q}'; delete from lead_tasks where lead_id = '${LEAD}'`)
    execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${keepFile}"`)
    fs.rmSync(keepFile, { force: true })
    sql(`delete from lead_events where at >= ${START} and lead_id = '${LEAD}'`)
    sql(`delete from lead_events where at >= ${START} and kind = 'portal_opened'`)   // the client's first open of the portal, if the visit was one
    sql(`delete from notification_outbox where notification_id in (select id from notifications where created_at >= ${START} and (quote_id = '${Q}' or lead_id = '${LEAD}'))`)
    sql(`delete from notifications where created_at >= ${START} and (quote_id = '${Q}' or lead_id = '${LEAD}')`)
    sql(`update members set is_you = (id = '${KEEP.you}')`)
    if (KEEP.costs) sql(`update settings set value = '${KEEP.costs.replace(/'/g, "''")}' where key = 'cost_visibility'`); else sql(`delete from settings where key = 'cost_visibility'`)
    await browser.close()
    ok(sql(`select status || '|' || coalesce(grade_pick, '') || '|' || amount_minor || '|' || coalesce(amount2_minor, '') from quotes where id = '${Q}'`) === KEEP.quoteRow, 'the quote as found')
    ok(sql(`select count(*) from stage_logs`) === KEEP.stages && sql(`select group_concat(stage) from (select stage from leads order by id)`) === KEEP.leads, 'the DB as found: stages and stage logs')
    ok(sql(`select count(*) from price_book_items where deleted_at is null`) === String(LIVE_ITEMS.length) && sql(`select count(*) from price_book_sections where deleted_at is null`) === String(LIVE_SECTIONS.length) && sql(`select count(*) from library_folders where deleted_at is null and library in ('book-items', 'book-sections')`) === String(LIVE_FOLDERS.length), 'the Price book as found')
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
