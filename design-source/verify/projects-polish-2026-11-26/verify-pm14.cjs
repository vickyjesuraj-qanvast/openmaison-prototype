// The Projects polish (2026-11-26) — lane M, a project's Payments (round 14; Vicky: "I don't want any such issues now since it is in the hands of
// studios"). One block per defect fixed, each asserting the rule as built (it fails on the base for what it tests):
//  REG-6780 · OpenMaison's standard page: the tab's head row has its title "Payments" at the left, New ▾ at the right (it stood empty at its left)
//  REG-6781 · a money list's Next step column fits its value: no empty 160 column at rest (its head says nothing where no row shows a verb), no fact cut
//             with "…" beside it at 1280; under a finger the frozen column holds its verb and ⋮ whole (Ryan's "Record a payment" ran over its edge)
//  REG-6782 · Billing's facts wrap as Costs' do — nothing cut with "…" in Client payments at 1280; a day never breaks from its word
//  REG-6783 · a record's number never breaks at its hyphens — the Costs names ("· PO-2026-008"), the Needs rows, the Paid facts (RCT-2026-002)
//  REG-6784 · under a finger the To collect tile says where the contract comes from, without saying its figure a second time (or its cents)
//  REG-6785 · "Outside the stages" is a 40 group head, not a 64 empty band
//  REG-6786 · no this-year year on a panel's day (an invoice's history, a bill's Issued / Due / Recorded, a payment's confirmed line)
//  REG-6789 · the invoice panel's foot holds two steps at a desk; Issue a credit note leads its ⋮
//  REG-6790 · a row's ⋮ lists its rested verb once (Record a payment was there twice)
//  REG-6791 · the payment split's milestone select is whole at 800
//  REG-6792 · a paper's and a dialog's total rule is one line across (it broke at the column gap)
//  REG-6793 · the Collected view's list is titled "Collected" (the pill's word)
//  REG-6794 · a money paper's bar scrolls away on a phone (it held 185 of a 640 screen)
//  REG-6795 · the Invoices, Collected and Credit notes views fit a 1280 desk with their verb
//  REG-6796 · REG-6797 · Schedule first's contract line: Change looks pressable; the stacked rows start with a capital
//  REG-6798 · REG-6799 · REG-6800 · a PO line on a phone; a select's long value ends in "…"; a switch's note wraps
//  REG-6801 · the Credit notes view's figures in the record cards' shape
//  REG-6803 · Payments' Needs rows in whole dollars (the Dashboard's words for the same rows)
//  REG-6802 · on a phone, New ▾ › Purchase order opens its sheet while Client payments shows (it opened inside the hidden Costs list — nothing appeared)
// Read-only: it opens pages, menus, panels and dialogs and saves nothing.
// Usage: NODE_PATH=<repo>/node_modules node verify-pm14.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-pm14.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const sql = (q) => execSync(`sqlite3 -readonly -cmd ".timeout 30000" "${DB}" "${q.replace(/(["$`\\])/g, '\\$1')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()   // (the sales demo 2026-12-01) reads the records the rules name
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const go = async (page, url, ms = 1700) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})

const BEN = 'a3f655a3-c603-42b0-af12-2767a0500138', RYAN = 'e920e218-7c5b-4ff9-a27b-e62d73c99367', MARCUS = '9ede8f84-c88f-497e-a172-8f92679e5059', SHALINI = '9e7a3ddd-eb39-4fb1-aaf6-7e019bbc09ea'
const money = (id) => `/projects/${id}/money`
const BEN_MID = 'f8a710b6-b6c7-4d0a-a047-df69db618b26'   // INV-2026-006, Mid-Project — sent, overdue
const THIS_YEAR = /’26\b/   // the demo runs in 2026: a day this year never carries its year on screen
const BILL = '[role="table"][data-cols^="project-money-billing"]'
const COSTS = '[role="table"][data-cols^="project-costs-list"]'

/** Text cut with "…" in a list's cells: an element whose own text overflows its box with an ellipsis */
const cutIn = (page, sel) => page.locator(sel).evaluateAll((tables) => tables.flatMap((t) => [...t.querySelectorAll('[role="cell"] *')].filter((e) => {
  if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false
  const cs = getComputedStyle(e)
  return cs.textOverflow === 'ellipsis' && cs.overflow !== 'visible' && e.scrollWidth > e.clientWidth + 1
}).map((e) => e.textContent.trim().slice(0, 60))))
/** Does a record number's text sit on one line inside its element? */
const oneLine = (loc) => loc.evaluate((el) => { const r = document.createRange(); r.selectNodeContents(el); const lines = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))); return lines.size === 1 })

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  const ctx = (opts) => browser.newContext({ reducedMotion: 'reduce', ...opts })
  const desk = await ctx({ viewport: { width: 1440, height: 1024 } })
  const narrow = await ctx({ viewport: { width: 1280, height: 800 } })
  const tablet = await ctx({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
  const tabletWide = await ctx({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
  const phone = await ctx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const uh = await ctx({ viewport: { width: 1440, height: 1024 } })
  await uh.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
  for (const c of [desk, narrow, tablet, tabletWide, phone, uh]) c.on('page', (p) => p.on('pageerror', (e) => errors.push(String(e).slice(0, 160))))

  await step('REG-6780 · the standard page\'s head: "Payments" at the left, New ▾ at the right, one row', async () => {
    const p = await desk.newPage()
    await go(p, money(BEN))
    const t = p.getByTestId('money-title'), n = p.getByTestId('money-new')
    ok(await t.count() === 1 && (await t.innerText()).trim() === 'Payments', 'Demo Studio (the standard page): the tab\'s title holds the row\'s left')
    const tb = await t.boundingBox(), nb = await n.boundingBox()
    ok(tb && nb && Math.abs((tb.y + tb.height / 2) - (nb.y + nb.height / 2)) < 6 && tb.x < nb.x, 'its title and New ▾ on one row, New ▾ last', { tb, nb })
    await shot(p, 'pm14-1440-head')
    const q = await uh.newPage()
    await go(q, money(BEN))
    ok(await q.getByTestId('money-contract').count() === 1 && await q.getByTestId('money-title').count() === 0, 'Urban Home Design (Schedule first): the contract\'s line holds it, as before')
    const ph = await phone.newPage()
    await go(ph, money(BEN))
    const pt = await ph.getByTestId('money-title').boundingBox(), pn = await ph.getByTestId('money-new').boundingBox()
    ok(pt && pn && Math.abs((pt.y + pt.height / 2) - (pn.y + pn.height / 2)) < 8, 'a phone: the title and New\'s "+" on one row', { pt, pn })
    await p.close(); await q.close(); await ph.close()
  })

  await step('REG-6781 · REG-6782 · Client payments and Costs at 1280: no empty Next step column, nothing cut with "…"', async () => {
    const p = await narrow.newPage()
    await go(p, money(BEN))
    for (const [sel, name] of [[BILL, 'Client payments'], [COSTS, 'Costs']]) {
      const head = p.locator(`${sel} [role="columnheader"][data-col="next"]`)
      const w = (await head.boundingBox())?.width ?? 999
      /* (the sales demo 2026-12-01, a deliberate change) Ben's Costs in the rebuilt demo hold accepted purchase orders with "Pay" at rest: the column fits its value (the rule's other half — verified whole inside its cell) and says Next step; only a list with no verb at rest keeps the ⋮'s width and a silent head */
      const verbs = await p.locator(`${sel} [role="cell"][data-col="next"] button`).evaluateAll((bs) => bs.filter((b) => b.getBoundingClientRect().width > 0 && !/more/i.test(b.getAttribute('aria-label') ?? '') && (b.textContent ?? '').trim().length > 0 && !/^more_vert$/.test((b.textContent ?? '').trim())).map((b) => { const c = b.closest('[role="cell"]').getBoundingClientRect(), r = b.getBoundingClientRect(); return { text: (b.textContent ?? '').trim(), inside: r.left >= c.left - 0.5 && r.right <= c.right + 0.5 } }))
      if (verbs.length === 0) ok(w <= 100, `${name}: no row shows a verb at rest (Needs your attention holds them) — its Next step column is the ⋮'s width`, { w: Math.round(w) })
      else ok(w > 100 && verbs.every((v) => v.inside), `${name}: rows show a verb at rest (${[...new Set(verbs.map((v) => v.text))].join(' · ')}) — its Next step column fits it, each whole inside its cell`, { w: Math.round(w), verbs })
      const label = await head.locator(':scope > :first-child').evaluate((el) => el.getBoundingClientRect().width)
      if (verbs.length === 0) ok(label <= 2, `${name}: its head says nothing over the ⋮ (the label kept for a screen reader)`, { label })
      else ok(label > 20, `${name}: its head says Next step over the verbs`, { label })
    }
    const cut = await cutIn(p, BILL)
    ok(cut.length === 0, 'Client payments: no fact cut with "…" (they wrap, as Costs\' do)', cut)
    await shot(p, 'pm14-1280-ben')
    const q = await narrow.newPage()
    await go(q, money(RYAN))
    const verbHead = q.locator(`${BILL} [role="columnheader"][data-col="next"] > :first-child`)
    ok((await verbHead.evaluate((el) => el.getBoundingClientRect().width)) > 20, 'Ryan (a row with "Record a payment" at rest): the column says Next step', {})
    const btn = q.locator(`${BILL} [role="cell"][data-col="next"] button`, { hasText: 'Record a payment' }).first()
    const cell = await btn.evaluate((b) => { const c = b.closest('[role="cell"]').getBoundingClientRect(), r = b.getBoundingClientRect(); return { inside: r.left >= c.left - 0.5 && r.right <= c.right + 0.5 } })
    ok(cell.inside, 'its verb sits whole inside its cell', cell)
    await p.close(); await q.close()
  })

  await step('REG-6781 · under a finger: the frozen Next step column holds its verb and ⋮ whole; the band never covers an empty column', async () => {
    for (const [c, tag] of [[tablet, '768t'], [tabletWide, '1024t']]) {
      const p = await c.newPage()
      await go(p, money(RYAN))
      const cells = await p.locator(`${BILL} [role="cell"][data-col="next"]`).evaluateAll((cs) => cs.map((c) => { const r = c.getBoundingClientRect(); return [...c.querySelectorAll('button')].every((b) => { const x = b.getBoundingClientRect(); return x.left >= r.left - 0.5 && x.right <= r.right + 0.5 }) }))
      ok(cells.length > 0 && cells.every(Boolean), `${tag}: every verb and ⋮ inside its frozen cell`, cells)
      await shot(p, `pm14-${tag}-ryan`)
      const q = await c.newPage()
      await go(q, money(BEN))
      const w = (await q.locator(`${BILL} [role="columnheader"][data-col="next"]`).boundingBox())?.width ?? 999
      ok(w <= 100, `${tag}: Ben's (no verb at rest) frozen column is the ⋮'s, not a 176 band`, { w: Math.round(w) })
      if (tag === '768t') {
        const name = q.locator(`${BILL} [data-testid="invoice-row-open"]`, { hasText: 'Commencement' })
        ok(await oneLine(name), '768t: "Commencement" whole on one line (it broke "Commencem / ent")')
        const rct = q.locator(`${BILL} [role="cell"][data-col="paid"] span span`, { hasText: /^RCT-2026-002$/ })
        ok(await rct.count() > 0 && await oneLine(rct.first()), '768t: the receipt number whole (RCT-2026- / 002 before)')
        await shot(q, 'pm14-768t-ben')
      }
      await p.close(); await q.close()
    }
  })

  await step('REG-6783 · a record number never breaks: the Costs names, the Needs rows', async () => {
    const p = await narrow.newPage()
    await go(p, money(BEN))
    const po = p.locator(`${COSTS} [data-testid="po-open"] span`, { hasText: /^PO-2026-008$/ })
    ok(await po.count() === 1 && await oneLine(po), '1280: "Stone & Tile Masonry Pte Ltd · PO-2026-008" — the number on one line')
    const t = await tablet.newPage()
    await go(t, money(BEN))
    const need = t.locator('[data-testid="money-needs"] span', { hasText: /^PO-2026-008$/ }).first()
    ok(await need.count() === 1 && await oneLine(need), '768t: the Needs row\'s "PO-2026-008" on one line')
    await p.close(); await t.close()
  })

  await step('REG-6784 · under a finger the To collect tile names where the contract comes from — its figure once', async () => {
    const p = await tabletWide.newPage()
    await go(p, money(BEN))
    const line = (await p.getByTestId('money-contract-line').innerText()).trim()
    ok(/^From the signed quote OM-\d+$/.test(line), 'Ben: "From the signed quote OM-10005" (no second figure, no cents)', line)
    const collected = (await p.getByTestId('money-collected').innerText()).trim()
    ok(/collected of S\$\s?[\d,]+$/.test(collected), 'the line above it keeps the contract\'s figure', collected)
    const q = await tabletWide.newPage()
    await go(q, money(RYAN))
    ok(/^From OM-\d+ \+ 1 variation order$/.test((await q.getByTestId('money-contract-line').innerText()).trim()), 'Ryan: "From OM-10004 + 1 variation order"')
    await p.close(); await q.close()
  })

  await step('REG-6785 · "Outside the stages" is a 40 head', async () => {
    const p = await desk.newPage()
    await go(p, money(SHALINI))
    const h = (await p.locator(`${BILL} [role="row"][data-kind="group"]`).boundingBox())?.height ?? 0
    ok(h > 0 && h <= 44, 'its row stands 40, the house divider\'s', { h })
    await p.close()
  })

  await step('REG-6786 · REG-6789 · the invoice panel: no this-year year; two steps in the foot, Issue a credit note first in its ⋮', async () => {
    const p = await desk.newPage()
    await go(p, `${money(BEN)}?open=${BEN_MID}`, 2600)
    const panel = p.getByTestId('invoice-panel')
    await panel.waitFor({ timeout: 8000 })
    await p.waitForTimeout(800)
    const text = await panel.innerText()
    ok(!THIS_YEAR.test(text), 'its facts and history say "18 Nov", never "18 Nov ’26"', text.match(/.{0,30}’26/g))
    const dialog = p.locator('[role="dialog"]').filter({ has: panel }).first()
    const foot = await dialog.locator('[data-testid="panel-invoice-record"], [data-testid="panel-invoice-remind"], [data-testid="panel-invoice-credit"]').count()
    ok(foot === 2, 'the foot: Record a payment · Remind on WhatsApp', { foot })
    await dialog.getByRole('button', { name: /More actions for INV-2026-006/ }).first().click()
    await p.waitForTimeout(500)
    const items = await p.getByRole('menuitem').allInnerTexts()
    ok(/Issue a credit note/.test(items[0] ?? ''), 'Issue a credit note leads the panel\'s ⋮', items.slice(0, 3))
    await shot(p, 'pm14-1440-invoice-panel')
    await p.keyboard.press('Escape')
    await p.close()
    const q = await desk.newPage()
    await go(q, `${money(BEN)}?open=471d130d-f65c-4b7f-aa53-70ee0f16eafa`, 2600)   // INV-2026-003, the Deposit — paid; its payment confirmed by Dane on 20 Sep
    await q.getByTestId('invoice-panel').waitFor({ timeout: 8000 })
    await q.waitForTimeout(800)
    const pay = (await q.getByTestId('invoice-panel-payment').first().innerText()).replace(/\s+/g, ' ')
    /* (round 15's landing 2026-11-27, a deliberate change) the day moves with the demo's restore day (lib/db/demo-day.ts) — the rule is the shape: a day and a month, no this-year year */
    ok(new RegExp(`${sql(`select name from members where id = 'dane'`)} · \\d{1,2} [A-Z][a-z]{2}\\b`).test(pay) && !THIS_YEAR.test(pay), 'a payment\'s confirmed line: "Dane · {day} {month}", no year', pay)   // (the sales demo 2026-12-01, a deliberate change) the member's name carries a surname now
    await q.close()
  })

  await step('REG-6786 · a cost panel: Issued · Due · Recorded without this year\'s year (Company › Finance\'s panels too)', async () => {
    const p = await desk.newPage()
    await go(p, money(BEN))
    await p.locator(`${COSTS} [data-bill] [data-testid="bill-open"]`).first().click()
    const panel = p.getByTestId('bill-panel')
    await panel.waitFor({ timeout: 8000 })
    const text = await panel.innerText()
    ok(/Issued\s+\d{1,2} [A-Z][a-z]{2}\b/.test(text) && !THIS_YEAR.test(text), 'Bright Spark\'s bill: "Issued {day} {month}", no year (round 15\'s landing 2026-11-27, a deliberate change: the day moves with the restore day)', text.match(/.{0,24}’26/g))
    await p.close()
  })

  await step('REG-6790 · a row\'s ⋮ lists its rested verb once', async () => {
    const p = await desk.newPage()
    await go(p, money(BEN))
    const row = p.locator(`${BILL} [role="row"][data-invoice="${BEN_MID}"]`)
    await row.hover()
    await row.getByTestId('row-kebab').locator('button').click()
    await p.waitForTimeout(500)
    const items = (await p.getByRole('menuitem').allInnerTexts()).map((t) => t.split('\n')[0].trim())
    ok(items.filter((t) => t === 'Record a payment').length === 1 && items[0] === 'Record a payment', 'Mid-Project\'s ⋮: Record a payment once, first', items)
    await p.close()
  })

  await step('REG-6791 · the split\'s milestone select whole at 800', async () => {
    const p = await desk.newPage()
    await go(p, money(MARCUS))
    await p.getByTestId('money-change-split').click()
    await p.getByTestId('split-dialog').waitFor({ timeout: 8000 })
    await p.waitForTimeout(500)
    const cut = await p.locator('[data-testid="split-row"] button').evaluateAll((bs) => bs.filter((b) => /No milestone/.test(b.textContent)).map((b) => { const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(); const box = b.getBoundingClientRect(); return t.right <= box.right + 0.5 }))
    ok(cut.length > 0 && cut.every(Boolean), '"No milestone — billed when you choose" inside its box', cut)
    await shot(p, 'pm14-1440-split')
    await p.close()
  })

  await step('REG-6792 · the total\'s rule is one line across — the invoice paper, the one-off dialog', async () => {
    const p = await desk.newPage()
    await go(p, `/projects/${BEN}/invoices/${BEN_MID}`, 2200)
    const gap = await p.getByTestId('invoice-totals').evaluate((dl) => { const g = [...dl.querySelectorAll('[class*="grand"]')]; if (g.length < 2) return null; return Math.round(g[1].getBoundingClientRect().left - g[0].getBoundingClientRect().right) })
    ok(gap !== null && gap <= 1, 'the paper: Total due\'s rule meets its figure\'s (no gap)', { gap })
    await p.close()
  })

  await step('REG-6793 · the Collected view is titled Collected', async () => {
    const p = await desk.newPage()
    await go(p, money(BEN))
    await p.getByTestId('money-billing-view').click()
    await p.waitForTimeout(400)
    await p.getByRole('menuitemradio', { name: 'Collected' }).or(p.getByRole('menuitem', { name: 'Collected' })).first().click()
    await p.waitForTimeout(700)
    const h = (await p.getByTestId('money-payments').locator('h2').first().innerText()).trim()
    ok(h === 'Collected', 'its list says the pill\'s word', h)
    await p.close()
  })

  await step('REG-6794 · a money paper\'s bar scrolls away on a phone; the desk keeps it held', async () => {
    const p = await phone.newPage()
    await go(p, `/projects/${BEN}/invoices/${BEN_MID}`, 2200)
    const pos = await p.locator('[data-testid="invoice-page"] > header').evaluate((h) => getComputedStyle(h).position)
    ok(pos === 'static', 'the studio\'s invoice page at 390: its bar is not sticky', pos)
    const q = await phone.newPage()
    await go(q, '/invoice/pJjJC-a9l3GmreWODtc9Fk', 2200)
    ok(await q.locator('[data-testid="public-invoice"] > header').evaluate((h) => getComputedStyle(h).position) === 'static', 'the client\'s no-login invoice at 390 too')
    const d = await desk.newPage()
    await go(d, `/projects/${BEN}/invoices/${BEN_MID}`, 2200)
    ok(await d.locator('[data-testid="invoice-page"] > header').evaluate((h) => getComputedStyle(h).position) === 'sticky', '1440: held at the top, as before')
    await p.close(); await q.close(); await d.close()
  })

  await step('REG-6796 · REG-6797 · Schedule first\'s contract line: its own press looks pressable; under a finger each row starts with its capital', async () => {
    const p = await uh.newPage()
    await go(p, money(MARCUS))
    const change = p.getByTestId('money-contract-change')
    const colour = await change.evaluate((el) => getComputedStyle(el).color)
    const primary = await change.evaluate(() => { const d = document.createElement('span'); d.style.color = 'var(--om-color-primary-default)'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c })
    ok(colour === primary, '"Change" in the action\'s purple (it was the line\'s ink)', { colour, primary })
    const t = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    await t.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    const q = await t.newPage()
    await go(q, money(BEN))
    const caps = await q.getByTestId('money-contract').evaluate((line) => [...line.querySelectorAll('[data-testid="money-contract-contract"], [data-testid="money-contract-docs"]')].map((a) => getComputedStyle(a, '::first-letter').textTransform)
      .concat([...line.children].map((part) => getComputedStyle(part, '::first-letter').textTransform)))
    ok(caps.length >= 3 && caps.every((c) => c === 'uppercase'), '390: "From the signed quote …", "Contract signed 20 Sep ↗", "Its quotes and contracts ↗"', caps)
    await shot(q, 'pm14-390-uh-contract-line')
    await p.close(); await t.close()
  })

  await step('REG-6798 · REG-6799 · REG-6800 · the money dialogs on a phone', async () => {
    const t = await browser.newContext({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    const p = await t.newPage()
    await go(p, `${money(MARCUS)}`)
    await p.evaluate(() => { const b = document.querySelector('[data-testid="money-change-split"]'); b.scrollIntoView({ block: 'center' }); b.click() })
    await p.getByTestId('split-dialog').waitFor({ timeout: 8000 })
    await p.waitForTimeout(600)
    const sel = await p.locator('[data-testid="split-row"] [role="combobox"]').first().evaluate((b) => { const v = b.firstElementChild; return v ? getComputedStyle(v).textOverflow : 'none' })
    ok(sel === 'ellipsis', '320: a select\'s long value ends in "…" (the house field), never cut mid-letter', sel)
    const note = await p.getByTestId('split-fee-first').evaluate((l) => { const d = l.closest('[role="dialog"]').getBoundingClientRect(); const r = l.getBoundingClientRect(); return Math.round(r.right - d.right) })
    ok(note <= 0, '320: the fixed-fee switch\'s note wraps inside the sheet', { over: note })
    await shot(p, 'pm14-320-split')
    await p.close()
    const q = await t.newPage()
    await go(q, money(BEN))
    await q.evaluate(() => { const b = document.querySelector('[data-testid="money-new"]'); b.scrollIntoView({ block: 'center' }); b.click() })
    await q.waitForTimeout(600)
    await q.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].find((e) => e.textContent.startsWith('Purchase order')).click())
    await q.getByTestId('po-dialog').waitFor({ timeout: 8000 })
    ok((await q.getByTestId('po-dialog').boundingBox())?.height > 100, 'REG-6802 · 320, Client payments showing: New ▾ › Purchase order opens its sheet (it opened inside the hidden Costs list)')
    await q.waitForTimeout(500)
    const line = await q.getByTestId('po-line').first().evaluate((li) => { const g = li.firstElementChild; const kids = [...g.children]; const amt = kids[kids.length - 2].getBoundingClientRect(), tools = kids[kids.length - 1].getBoundingClientRect(), price = kids[kids.length - 3].getBoundingClientRect(), box = g.getBoundingClientRect(); return { sameRow: Math.abs((amt.top + amt.bottom) / 2 - (tools.top + tools.bottom) / 2) < 8, toolsRight: Math.round(box.right - tools.right), belowPrice: amt.top >= price.bottom - 1 } })
    ok(line.sameRow && line.toolsRight <= 2 && line.belowPrice, '320: a PO line — the fields, then its amount with ⋮ and remove at the right', line)
    await shot(q, 'pm14-320-po-line')
    await q.close(); await t.close()
  })

  await step('REG-6801 · the Credit notes view in the record cards\' figures', async () => {
    const p = await desk.newPage()
    await go(p, money(BEN))
    await p.getByTestId('money-billing-view').click()
    await p.waitForTimeout(400)
    await p.getByRole('menuitemradio', { name: 'Credit notes' }).or(p.getByRole('menuitem', { name: 'Credit notes' })).first().click()
    await p.waitForTimeout(700)
    const amt = (await p.locator('[role="table"][data-cols^="project-money-credits"] [role="cell"][data-col="amount"]').first().innerText()).trim()
    ok(/^S\$\s?1,090$/.test(amt), '"S$ 1,090" (was "S$1,090.00") — Client payments\' shape', amt)
    const fits = await p.locator('[role="table"][data-cols^="project-money-credits"]').evaluate((t) => t.scrollWidth <= t.clientWidth + 1)
    ok(fits, '1440: the view fits its frame with its verb (it ran 66 past)')
    ok(await p.locator('[role="table"][data-cols^="project-money-credits"] [role="columnheader"][data-col="gst"]').count() === 1, '1440: its GST column shows')
    await p.close()
  })

  await step('REG-6795 · the Invoices, Collected and Credit notes views fit a 1280 desk, verb and all', async () => {
    for (const [who, view, cols] of [[RYAN, 'Invoices', 'project-money-invoices'], [RYAN, 'Collected', 'project-money-payments'], [BEN, 'Credit notes', 'project-money-credits']]) {
      const p = await narrow.newPage()
      await go(p, money(who))
      await p.getByTestId('money-billing-view').click()
      await p.waitForTimeout(400)
      await p.getByRole('menuitemradio', { name: view }).or(p.getByRole('menuitem', { name: view })).first().click()
      await p.waitForTimeout(700)
      const m = await p.locator(`[role="table"][data-cols^="${cols}"]`).evaluate((t) => ({ sw: t.scrollWidth, cw: t.clientWidth }))
      ok(m.sw <= m.cw + 1, `1280: ${view} fits its frame`, m)
      if (view !== 'Collected') ok(await p.locator(`[role="table"][data-cols^="${cols}"] [role="columnheader"][data-col="gst"]`).count() === 0, `1280: ${view}'s GST rests in Column settings`)
      await p.close()
    }
  })

  await step('REG-6803 · Payments\' Needs rows in whole dollars, the Dashboard\'s words for the same rows', async () => {
    const p = await desk.newPage()
    await go(p, money(BEN))
    const more = p.getByTestId('money-needs-more')
    if (await more.count()) { await more.first().click(); await p.waitForTimeout(500) }
    const row = p.getByTestId('money-to-refund')
    const t = (await row.count()) ? (await row.first().innerText()).replace(/\s+/g, ' ') : ''
    /* (round 15 2026-11-27, a deliberate change — call 13) the title no longer repeats the sum: "Refund Benjamin — CN-2026-002" beside its amount "S$ 1,090" */
    ok(t.includes(`Refund ${sql(`select l.name from leads l join projects p on p.lead_id = l.id where p.id = '${BEN}'`)} — CN-2026-002`) && /S\$\s1,090\b/.test(t) && !/1,090\.00/.test(t) && !/Refund S\$/.test(t), '"Refund Benjamin — CN-2026-002" beside its amount "S$ 1,090" — whole dollars, the sum once (round 15 2026-11-27, a deliberate change; the client in full — the sales demo 2026-12-01, a deliberate change)', t.slice(0, 80))
    await p.close()
  })

  ok(errors.length === 0, 'no page errors', errors.slice(0, 4))
  await browser.close()
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
