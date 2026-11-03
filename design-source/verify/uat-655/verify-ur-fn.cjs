// UAT round 4 (2026-11-02) — the remaining modules, package FN (money): the studios' rows 560 · 561 (+ 361) · 409 (+ 383 · 455), each asserted as
// the rule it builds (Vicky's marks of 2026-11-01, .claude/calm-build/uq/brief7.md §3 FN — every recommendation built, the open choices held):
//  560 · a goodwill discount on an invoice — a credit note given as a percentage of the invoice's total (the amount it comes to is what is kept,
//        "Goodwill discount" among its reasons); the invoice then prints "Less: goodwill discount (CN-…)" and its new balance — the studio's
//        page, its no-login link and the client's portal copy alike; and the profit counts it: the Money tab's Profit tile reads "− credit notes"
//        and Company › Reports › Finance › Profitability its "Credit notes" column, the margin on what the contract brings in.
//  561 · a supplier bill checked by the project's person in charge — Finance › Costs › Supplier bills: the row's ⋮ asks the project's person in
//        charge (or the checklist "Ask for checks" sends several, each to its own project's), Undo; the row says "Waiting on Michelle’s check",
//        the Status pill filters "Waiting for a check"; Michelle's bell, her Dashboard and the project's Payments say "Check …’s bill" and its
//        Check it opens her answer: she changes the amount (the one before kept, struck in the panel, the change in its History) and says
//        Checked; the asker hears it; a Not right needs a remark and comes back to the asker's Needs your attention; a checked amount over its
//        PO's tolerance waits for an Owner's or an Admin's OK (C8 follows the check), and Undo puts the bill back as it was.
//  409 · Finance › Vendors explained — Committed and To pay say what they count on their heads (the head keeps its 56), the chips say what each
//        lists, a contractor's code reads "code …" (383); on a phone the figures' words ride the list's head.
// Run against `next start` on a scratch copy of the curated base (migrate + restore — no repairs needed: it makes its own records) — never
// local.db. Everything it writes is put back in `finally`, and the counts it touched are asserted as they were.
// Usage: BASE=http://localhost:3904 NODE_PATH=<repo>/node_modules node verify-ur-fn.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'fn')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || baseArg || 'http://localhost:3904'
const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', DB, q]).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const one = (q) => sql(q).split('\n')[0] ?? ''
const money = (minor) => `S$${(minor / 100).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p) }
  const shot = (p, n, full = false) => p.screenshot({ path: path.join(dir, `${n}.png`), fullPage: full })
  const snack = (p) => p.locator('[role="status"][aria-live="polite"]').last()
  const dialog = (p) => p.locator('[role="dialog"]').last()
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 160)}`)); return p }
  const menuItem = (p, re) => p.getByRole('menuitem', { name: re }).first()
  const text = async (l) => ((await l.count()) ? await l.first().innerText() : '')
  const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const desk = () => b.newContext({ viewport: { width: 1440, height: 1024 } })
  const phoneCtx = () => b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  /* the records it reads — from the database, never from another round's counts */
  const you0 = one(`select id from members where is_you = 1`)
  const ryan = one(`select id from projects where number = 'P-2026-001'`)
  const ryanLead = one(`select lead_id from projects where id = '${ryan}'`)
  const ryanTeam = sql(`select member_id from lead_assignees where lead_id = '${ryanLead}'`).split('\n').filter(Boolean)
  const inv2 = one(`select id from project_invoices where project_id = '${ryan}' and number = 'INV-2026-002'`)
  const inv2Amount = Number(one(`select amount_minor from project_invoices where id = '${inv2}'`))
  const inv2Token = one(`select share_token from project_invoices where id = '${inv2}'`)
  const inv2Paid = Number(one(`select coalesce(sum(amount_minor), 0) from project_payments where invoice_id = '${inv2}' and status = 'confirmed'`))
  const ryanPhone = one(`select l.phone from leads l where l.id = '${ryanLead}'`)
  /* a bill on Ryan's project with nothing paid on it — the check's bill; its PO for C8 */
  const bill = one(`select b.id from supplier_bills b where b.project_id = '${ryan}' and b.deleted_at is null and not exists (select 1 from payments_out p where p.bill_id = b.id and p.reversed_at is null) order by b.total_minor desc limit 1`)
  const billRow = one(`select reference || '|' || total_minor || '|' || subtotal_minor || '|' || gst_minor || '|' || coalesce(po_id, '') || '|' || coalesce(approval_why, '') || '|' || coalesce(approved_by, '') || '|' || coalesce(approved_at, '') from supplier_bills where id = '${bill}'`).split('|')
  const [ref, total0, sub0, gst0, poId] = [billRow[0], Number(billRow[1]), Number(billRow[2]), Number(billRow[3]), billRow[4]]
  /* (round 4's baseline 2026-11-02, a deliberate change) R195 leaves this bill waiting on Michelle's check: keep that check as it is in the base,
     start the probe from a bill nobody was asked of, and put the check back at the end */
  const CHECK_COLS = ['check_of', 'check_asked_by', 'check_asked_at', 'check_note', 'check_state', 'check_answered_at', 'check_remark', 'check_from_minor', 'check_log']
  const check0 = CHECK_COLS.map((c) => sql(`select quote(${c}) from supplier_bills where id = '${bill}'`))   // one column a read: the CLI prints a separator byte as ^_
  const checkBack = CHECK_COLS.map((c, i) => `${c} = ${check0[i]}`).join(', ')
  sql(`update supplier_bills set ${CHECK_COLS.map((c) => `${c} = NULL`).join(', ')} where id = '${bill}'`)
  sql(`drop table if exists _ur_fn_bell; create table _ur_fn_bell as select * from notifications where kind in ('bill_check', 'bill_checked')`)   // …and its bell row, which a take-back withdraws
  const vendor = one(`select v.name from vendors v join supplier_bills b on b.vendor_id = v.id where b.id = '${bill}'`)
  const poTotal = poId ? Number(one(`select total_minor from purchase_orders where id = '${poId}'`)) : 0
  const tolerance = Number(one(`select coalesce(json_extract(value, '$.billTolerancePct'), 10) from settings where key = 'cost_rules'`) || 10)
  const checker = one(`select a.member_id from lead_assignees a join members m on m.id = a.member_id where a.lead_id = '${ryanLead}' and m.role in ('Designer', 'Manager') and coalesce(m.is_active, 1) = 1 order by coalesce(a.assigned_at, 0), a.id limit 1`)
  const checkerName = one(`select name from members where id = '${checker}'`)
  const asker = 'huimin', askerName = one(`select name from members where id = '${asker}'`)
  const t0 = Math.floor(Date.now() / 1000) - 5
  const COUNTS = ['credit_notes', 'lead_files', 'lead_events', 'notifications', 'notification_outbox', 'supplier_bills', 'payments_out', 'xero_links']
  const before = Object.fromEntries(COUNTS.map((t) => [t, one(`select count(*) from ${t}`)]))

  try {
    ok(!!ryan && !!inv2 && !!bill && !!checker && ryanTeam.includes(checker), `the records it needs: Ryan’s project, INV-2026-002, a bill with nothing paid (${ref}) and its person in charge (${checkerName})`)

    /* ── 560 · a goodwill discount on an invoice ─────────────────────────────────────────────────────────────────────────────────────── */
    console.log('560 · a credit note as a percentage; the invoice prints it; the margin counts it')
    as('dane')
    const S = await desk(); const s = await page(S, 'studio')
    await go(s, `/projects/${ryan}/money`)
    const profitBefore = await text(s.getByTestId('tile-profit'))
    const row = s.locator(`[data-testid="money-stages"] [data-invoice="${inv2}"]`).first()
    await row.scrollIntoViewIfNeeded(); await row.getByRole('button', { name: /More actions/ }).click(); await settle(s, 400)
    await menuItem(s, /^Issue a credit note/).click(); await settle(s, 600)
    let d = dialog(s)
    ok(/A percentage/.test(await text(d.getByTestId('credit-mode'))) && /Goodwill discount/.test(await text(d.getByTestId('credit-reasons'))), 'Issue a credit note offers an amount or a percentage, and "Goodwill discount" among its reasons')
    await d.getByTestId('credit-mode').getByText('A percentage', { exact: true }).click(); await settle(s, 300)
    await d.getByTestId('credit-pct').fill('5'); await settle(s, 300)
    const want = Math.round(inv2Amount * 0.05)
    ok(new RegExp(`5% of the ${money(inv2Amount).replace(/[$.]/g, '\\$&')} total = ${money(want).replace(/[$.]/g, '\\$&')}`).test(await text(d)), `the share says what it comes to: 5% of ${money(inv2Amount)} = ${money(want)}`)
    await shot(s, 'fn-560-01-credit-pct')
    await d.getByTestId('credit-pct').fill('150'); await d.getByTestId('credit-reasons').getByText('Goodwill discount', { exact: true }).click(); await d.getByTestId('credit-issue-save').click(); await settle(s, 500)
    ok(/No more than 100%/.test(await text(d)), 'a share over 100% says so')
    await d.getByTestId('credit-pct').fill('5'); await settle(s, 200)
    await d.getByTestId('credit-issue-save').click(); await settle(s, 1600)
    const cn = one(`select id || '|' || number || '|' || amount_minor || '|' || reason from credit_notes where invoice_id = '${inv2}' and created_at >= ${t0} order by created_at desc limit 1`).split('|')
    ok(cn[2] === String(want) && cn[3] === 'Goodwill discount', `issued: the amount it comes to is what is kept (${cn[1]} · ${money(Number(cn[2]))} · “${cn[3]}”)`)
    const balance = Math.max(0, inv2Amount - want - inv2Paid)
    /* the studio's page of the invoice */
    await go(s, `/projects/${ryan}/invoices/${inv2}`)
    const totals = await text(s.getByTestId('invoice-totals'))
    ok(new RegExp(`Less: goodwill discount \\(${cn[1]}\\)`).test(totals) && totals.includes(`−${money(want)}`), `the invoice prints “Less: goodwill discount (${cn[1]})” −${money(want)}`)
    ok(totals.includes('Balance due') && totals.includes(money(balance)) && !/Total due/.test(totals), `and its new balance: ${money(balance)} (the total reads Total, not Total due)`)
    await s.getByTestId('invoice-paper').scrollIntoViewIfNeeded(); await shot(s, 'fn-560-02-invoice-page', true)
    /* its no-login link */
    if (inv2Token) {
      await go(s, `/invoice/${inv2Token}`)
      const pub = await text(s.getByTestId('invoice-totals'))
      ok(new RegExp(`Less: goodwill discount \\(${cn[1]}\\)`).test(pub) && pub.includes(money(balance)), 'the no-login link prints the same line and balance')
    }
    /* the margin: the Profit tile's sum and Reports' Credit notes column */
    await go(s, `/projects/${ryan}/money`)
    const tile = s.getByTestId('tile-profit')
    await tile.scrollIntoViewIfNeeded()
    const how = await tile.locator('[class*="tileValue"]').first().evaluate((el) => el.closest('[aria-describedby]')?.getAttribute('aria-describedby') ?? '').catch(() => '')
    void how
    await tile.locator('[class*="tileValue"]').first().hover().catch(() => {}); await settle(s, 700)
    const tip = await text(s.getByRole('tooltip'))
    ok(new RegExp(`credit notes ${money(want).replace(/[$.]/g, '\\$&')}`).test(tip) && /less its credit notes/.test(tip), `the Profit tile’s sum takes the credit note off: “${tip.slice(0, 120)}”`)
    ok(profitBefore !== (await text(tile)) || /--/.test(profitBefore), 'the profit figure moved (or waits as an early estimate)')
    await go(s, '/company/reports/finance?report=profitability')
    const projects = await text(s.getByTestId('report-table-projects'))
    ok(/Credit notes/i.test(projects) && projects.includes(`−${money(want)}`) || projects.includes(`-${money(want)}`), 'Reports › Finance › Profitability lists what credit notes gave back, by project')
    ok(/less credit notes|− credit notes given back/.test(await text(s.locator('body'))), 'its help line says profit is net of the credit notes given back')
    await shot(s, 'fn-560-03-profitability')
    /* the client's portal copy (Ryan, on a phone) */
    const C = await phoneCtx(); const c = await page(C, 'client')
    await go(c, '/my/demo-studio/login')
    await c.locator('input[type="tel"]').fill(ryanPhone)
    await c.getByRole('button', { name: 'Send me a code' }).click(); await settle(c, 1000)
    await c.locator('[data-testid="portal-digit"]').first().fill('482913'); await c.getByRole('button', { name: 'Open my project' }).click()
    await c.waitForURL((u) => !/\/login/.test(String(u)), { timeout: 10000 }).catch(() => {}); await settle(c, 1400)
    await go(c, `/my/demo-studio/money/invoice/${inv2}`)
    const portal = await text(c.getByTestId('invoice-totals'))
    ok(new RegExp(`Less: goodwill discount \\(${cn[1]}\\)`).test(portal) && portal.includes(money(balance)), 'the client’s portal copy prints the line and the new balance')
    ok(!/cost|margin|profit/i.test(await text(c.getByTestId('invoice-paper'))), 'the client’s paper says nothing of cost or margin')
    ok(await overflow(c) <= 1, 'the portal’s invoice: no sideways scroll at 390')
    await c.getByTestId('invoice-paper').scrollIntoViewIfNeeded(); await shot(c, 'fn-560-04-portal-390', true)
    await C.close()

    /* ── 561 · a supplier bill checked by the project's person in charge ──────────────────────────────────────────────────────────────── */
    console.log(`561 · ${askerName} asks ${checkerName} to check ${vendor}’s bill ${ref}`)
    as(asker)
    await go(s, '/company/finance/money-out?kind=bills')
    ok((await s.getByTestId('finance-ask-checks').count()) === 1, 'Supplier bills has its one central step: Ask for checks')
    await s.getByTestId('finance-ask-checks').click(); await settle(s, 700)
    d = dialog(s)
    ok((await d.locator('[data-bill-check]').count()) >= 1 && /person in charge of its project/.test(await text(d)), 'the checklist: each bill not paid or checked, each to its own project’s person in charge')
    await shot(s, 'fn-561-01-ask-for-checks')
    await s.keyboard.press('Escape'); await settle(s, 400)
    const billRowEl = s.locator(`[data-bill="${bill}"]`).first()
    await billRowEl.scrollIntoViewIfNeeded(); await billRowEl.getByRole('button', { name: /More actions/ }).click(); await settle(s, 400)
    ok(await menuItem(s, new RegExp(`^Ask ${checkerName} to check`)).count() === 1, `the bill’s ⋮ names its person in charge: “Ask ${checkerName} to check…”`)
    await menuItem(s, new RegExp(`^Ask ${checkerName} to check`)).click(); await settle(s, 700)
    d = dialog(s)
    ok(/The project’s person in charge/.test(await text(d)), 'the dialog says who it goes to by default')
    await d.getByTestId('bill-check-note').locator('textarea').fill('Check the cabinet count against the site'); await d.getByTestId('bill-check-ask-save').click(); await settle(s, 1500)
    ok(new RegExp(`Asked ${checkerName} to check`).test(await text(snack(s))), 'it says who was asked, with Undo')
    const st = () => one(`select coalesce(check_state, '') || '|' || coalesce(check_of, '') || '|' || coalesce(check_asked_by, '') || '|' || coalesce(json_array_length(check_log), 0) from supplier_bills where id = '${bill}'`)
    ok(st() === `asked|${checker}|${asker}|1`, 'on the record: asked, of the person in charge, by the asker, its history begun')
    ok(one(`select count(*) from lead_events where kind = 'project_bill_check_asked' and json_extract(detail, '$.id') = '${bill}' and at >= ${t0}`) === '1', 'one Activity line on the project')
    ok(one(`select count(*) from notifications where kind = 'bill_check' and member_id = '${checker}' and created_at >= ${t0}`) === '1', `${checkerName}’s bell has the ask`)
    await snack(s).getByRole('button', { name: 'Undo' }).click(); await settle(s, 1500)
    ok(st() === '|||0' && one(`select count(*) from notifications where kind = 'bill_check' and member_id = '${checker}' and created_at >= ${t0}`) === '0' && one(`select count(*) from lead_events where kind = 'project_bill_check_asked' and json_extract(detail, '$.id') = '${bill}' and at >= ${t0}`) === '0', 'Undo puts the bill back — no check, no line, no bell row')
    /* ask again, for the rest of the story */
    await go(s, '/company/finance/money-out?kind=bills')
    await s.locator(`[data-bill="${bill}"]`).first().getByRole('button', { name: /More actions/ }).click(); await settle(s, 400)
    await menuItem(s, new RegExp(`^Ask ${checkerName} to check`)).click(); await settle(s, 700)
    await dialog(s).getByTestId('bill-check-note').locator('textarea').fill('Check the cabinet count against the site'); await dialog(s).getByTestId('bill-check-ask-save').click(); await settle(s, 1600)
    await go(s, '/company/finance/money-out?kind=bills')
    ok(new RegExp(`Waiting on ${checkerName}’s check`).test(await text(s.locator(`[data-bill="${bill}"]`))), `the row says on whom it waits: “Waiting on ${checkerName}’s check”`)
    ok(!/^Pay$/m.test(await text(s.locator(`[data-bill="${bill}"]`))), 'Pay is not its next step while the check waits')
    await s.getByRole('button', { name: /^Status: / }).click(); await settle(s, 400)
    await s.getByRole('menuitemradio', { name: /^Waiting for a check/ }).click(); await settle(s, 500)
    ok((await s.locator('[data-bill]').count()) >= 1 && (await s.locator(`[data-bill="${bill}"]`).count()) === 1, 'the Status pill’s “Waiting for a check” lists it')
    await shot(s, 'fn-561-02-waiting-on')

    /* the member asked: the Dashboard, the project's Payments, Check it */
    as(checker)
    await go(s, '/dashboard')
    ok(new RegExp(`Check ${vendor.replace(/[.()]/g, '\\$&')}’s bill`).test(await text(s.locator('body'))), `${checkerName}’s Dashboard: Needs your attention says “Check ${vendor}’s bill”`)
    await go(s, `/projects/${ryan}/money?open=${bill}&do=check`)
    await settle(s, 900)
    d = dialog(s)
    ok(new RegExp(`Check ${vendor.replace(/[.()]/g, '\\$&')}’s bill ${ref}`).test(await text(d)), 'its link opens the check itself (the bell’s, the Overview’s and the Dashboard’s Check it)')
    ok(new RegExp(`${askerName} asked`).test(await text(d)) && /Check the cabinet count/.test(await text(d)), 'with who asked and their note')
    await shot(s, 'fn-561-03-check-dialog')
    /* C8 follows the check: an amount over its PO's tolerance waits for an OK; Undo puts the bill back */
    const over = poId ? Math.round(poTotal * (1 + tolerance / 100)) + 100_00 : 0
    if (poId) {
      await d.getByTestId('bill-check-amount').fill((over / 100).toFixed(2)); await d.getByTestId('bill-check-checked').click(); await settle(s, 1600)
      ok(one(`select coalesce(approval_why, '') || '|' || total_minor from supplier_bills where id = '${bill}'`) === `differs|${over}`, `checked at ${money(over)} — over ${money(poTotal)} by more than ${tolerance}%: it waits for an Owner’s or an Admin’s OK (C8 follows the check)`)
      ok(/now waits for an Owner’s or an Admin’s OK/.test(await text(snack(s))), 'the snackbar says the OK follows')
      ok(one(`select count(*) from notifications where kind = 'bill_review' and created_at >= ${t0}`) !== '0', 'the approvers hear it')
      await snack(s).getByRole('button', { name: 'Undo' }).click(); await settle(s, 1600)
      ok(one(`select total_minor || '|' || subtotal_minor || '|' || gst_minor || '|' || coalesce(approval_why, '') || '|' || coalesce(check_state, '')`
        + ` from supplier_bills where id = '${bill}'`) === `${total0}|${sub0}|${gst0}|${billRow[5]}|asked`, 'Undo puts the amount, its split and its OK back — and the check waits again')
      ok(one(`select count(*) from notifications where kind = 'bill_review' and created_at >= ${t0}`) === '0', 'and takes the approvers’ rows back')
      await go(s, `/projects/${ryan}/money?open=${bill}&do=check`); await settle(s, 900)
      d = dialog(s)
    }
    /* Not right needs a remark; then the real answer: a lower amount, Checked */
    await d.getByTestId('bill-check-not-right').click(); await settle(s, 300)
    ok(/Say what isn’t right/.test(await text(d)), 'Not right needs a remark')
    const fixed = total0 - 130_00
    await d.getByTestId('bill-check-amount').fill((fixed / 100).toFixed(2)); await d.getByTestId('bill-check-remark').locator('textarea').fill('Two cabinets fewer went up on site'); await settle(s, 200)
    ok(new RegExp(`Was ${money(total0).replace(/[$.]/g, '\\$&')}`).test(await text(d)), 'the field says the amount it was')
    await d.getByTestId('bill-check-checked').click(); await settle(s, 1600)
    const after = one(`select total_minor || '|' || coalesce(check_from_minor, '') || '|' || check_state || '|' || coalesce(check_remark, '') || '|' || (subtotal_minor + gst_minor) from supplier_bills where id = '${bill}'`).split('|')
    ok(after[0] === String(fixed) && after[1] === String(total0) && after[2] === 'checked' && after[4] === String(fixed), `checked at ${money(fixed)} — the ${money(total0)} kept on the record, the split adds up`)
    ok(one(`select count(*) from notifications where kind = 'bill_check' and member_id = '${checker}' and created_at >= ${t0}`) === '0', `${checkerName}’s ask leaves her bell once answered`)
    ok(one(`select count(*) from notifications where kind = 'bill_checked' and member_id = '${asker}' and created_at >= ${t0}`) === '1', `${askerName} hears the answer`)
    ok(one(`select json_extract(detail, '$.from') || '→' || json_extract(detail, '$.to') from lead_events where kind = 'project_bill_check_answered' and json_extract(detail, '$.id') = '${bill}' and at >= ${t0}`) === `${money(total0)}→${money(fixed)}`, 'one Activity line, with the change')
    /* the asker reads it: the row, the panel's struck amount and History */
    as(asker)
    await go(s, `/company/finance/money-out?kind=bills&open=${bill}`); await settle(s, 1400)
    const panel = s.getByTestId('bill-panel')
    ok(new RegExp(`Checked — ${checkerName}`).test(await text(panel.getByTestId('bill-check-fact'))) && /Two cabinets fewer/.test(await text(panel)), 'the panel: Checked, by whom, with the remark')
    ok((await text(panel.getByTestId('bill-check-amount-change'))).includes(money(total0)) && await panel.getByTestId('bill-check-amount-change').locator('[class*="void"]').count() === 1, 'the amount before, struck, beside the checked one')
    ok(/asked .* to check it/.test(await text(panel)) && /changed the amount from/.test(await text(panel)) && /checked it/.test(await text(panel)), 'History: the ask, the change and the answer')
    await shot(s, 'fn-561-04-panel-checked')
    /* Not right comes back to the asker */
    await s.keyboard.press('Escape'); await settle(s, 300)
    await s.locator(`[data-bill="${bill}"]`).first().getByRole('button', { name: /More actions/ }).click(); await settle(s, 400)
    await menuItem(s, new RegExp(`^Ask ${checkerName} to check`)).click(); await settle(s, 700)
    await dialog(s).getByTestId('bill-check-ask-save').click(); await settle(s, 1400)
    as(checker)
    await go(s, `/projects/${ryan}/money?open=${bill}&do=check`); await settle(s, 900)
    d = dialog(s)
    await d.getByTestId('bill-check-remark').locator('textarea').fill('The PO number on it is wrong'); await d.getByTestId('bill-check-not-right').click(); await settle(s, 1500)
    ok(one(`select check_state from supplier_bills where id = '${bill}'`) === 'not_right', 'answered Not right, with its remark')
    as(asker)
    await go(s, `/projects/${ryan}/money`)
    const more = s.locator('[data-testid="money-needs-more"]'); if (await more.count() && /more/.test(await more.innerText())) { await more.click(); await settle(s, 400) }
    ok(new RegExp(`${checkerName} says .*bill isn’t right`).test(await text(s.getByTestId('costs-bill-not-right'))) && /PO number on it is wrong/.test(await text(s.getByTestId('costs-bill-not-right'))), `${askerName}’s Needs your attention: “${checkerName} says … isn’t right” with the remark`)
    await shot(s, 'fn-561-05-not-right')

    /* a phone: the member asked checks from the Payments tab */
    await s.close(); await S.close()
    as(asker)
    const P = await desk(); const pd = await page(P, 'ask')
    await go(pd, '/company/finance/money-out?kind=bills')
    await pd.locator(`[data-bill="${bill}"]`).first().getByRole('button', { name: /More actions/ }).click(); await settle(pd, 400)
    await menuItem(pd, new RegExp(`^Ask ${checkerName} to check`)).click(); await settle(pd, 700)
    await dialog(pd).getByTestId('bill-check-ask-save').click(); await settle(pd, 1400)
    await P.close()
    as(checker)
    const M = await phoneCtx(); const m = await page(M, 'phone')
    await go(m, `/projects/${ryan}/money`)
    await m.evaluate(() => window.scrollTo(0, 0))
    const fold = m.locator('[data-testid="money-needs-more"]'); if (await fold.count() && /more/.test(await fold.innerText())) { await fold.click(); await settle(m, 500) }
    ok((await m.getByTestId('costs-bill-check').count()) === 1, 'on a phone the Payments tab’s Needs your attention has the check')
    await m.getByTestId('costs-bill-check').scrollIntoViewIfNeeded()
    ok(await overflow(m) <= 1, 'no sideways scroll at 390')
    await shot(m, 'fn-561-06-phone-needs', false)
    await go(m, `/projects/${ryan}/money?open=${bill}&do=check`); await settle(m, 1000)
    ok((await m.getByTestId('bill-check-dialog').count()) === 1 && await overflow(m) <= 1, 'Check it opens as the phone’s sheet, inside the screen')
    await shot(m, 'fn-561-07-phone-check', false)
    await M.close()

    /* ── 409 · Vendors explained ─────────────────────────────────────────────────────────────────────────────────────────────────────── */
    console.log('409 · Vendors: what Committed, To pay and the chips mean; a code reads as one (383)')
    as('dane')
    const V = await desk(); const v = await page(V, 'vendors')
    await go(v, '/company/finance/vendors')
    for (const [id, re] of [['vendor-committed-tip', /purchase orders from the day they’re sent/], ['vendor-to-pay-tip', /committed less what was paid/], ['vendor-chips-tip', /Contractors: the ones who work on site/]]) {
      const t = v.getByTestId(id)
      await t.hover(); await settle(v, 600)
      ok((await t.count()) === 1 && re.test(await text(v.getByRole('tooltip'))), `${id}: its words say what it counts`)
      await v.mouse.move(5, 5); await settle(v, 300)
    }
    const head = await v.locator('[data-testid="costs-vendors"] [role="row"]').first().evaluate((el) => Math.round(el.getBoundingClientRect().height))
    ok(head === 56, `the table head keeps its 56 with the two InfoTips (${head})`)
    const coded = one(`select code from vendors where code is not null and code <> '' and is_contractor = 1 limit 1`)
    if (coded) ok((await text(v.locator('[data-testid="costs-vendors"]'))).includes(`code ${coded}`), `a contractor’s code reads “code ${coded}” (row 383)`)
    await shot(v, 'fn-409-01-vendors')
    await V.close()
    const VP = await phoneCtx(); const vp = await page(VP, 'vendors-phone')
    await go(vp, '/company/finance/vendors')
    ok((await vp.getByTestId('vendor-figures-tip').count()) === 1 && await overflow(vp) <= 1, 'a phone: the figures’ words ride the list’s head; no sideways scroll at 390')
    await shot(vp, 'fn-409-02-vendors-390', false)
    await VP.close()
  } catch (e) {
    fail++; console.log('  ✗ threw:', String(e).slice(0, 400))
  } finally {
    /* put back everything the probe wrote */
    try {
      sql(`update supplier_bills set total_minor = ${total0}, subtotal_minor = ${sub0}, gst_minor = ${gst0}, approval_why = ${billRow[5] ? `'${billRow[5]}'` : 'NULL'}, approved_by = ${billRow[6] ? `'${billRow[6]}'` : 'NULL'}, approved_at = ${billRow[7] || 'NULL'},`
        + ` ${checkBack} where id = '${bill}'`)   // (round 4's baseline 2026-11-02, a deliberate change) the base's own check put back
      const made = sql(`select group_concat(quote(id)) from credit_notes where created_at >= ${t0}`)
      if (made) { sql(`delete from lead_files where id in (select file_id from credit_notes where id in (${made}))`); sql(`delete from xero_links where record_id in (${made})`); sql(`delete from credit_notes where id in (${made})`) }
      sql(`delete from lead_events where at >= ${t0} and (kind like 'project_credit_%' or kind like 'project_bill_%')`)
      sql(`delete from notification_outbox where notification_id in (select id from notifications where created_at >= ${t0})`)
      sql(`delete from notifications where created_at >= ${t0}`)
      sql(`insert or ignore into notifications select * from _ur_fn_bell; drop table _ur_fn_bell`)   // (round 4's baseline 2026-11-02, a deliberate change) the base's own ask back
      sql(`delete from notification_outbox where created_at >= ${t0}`)
      sql(`delete from portal_sessions where created_at >= ${t0}`)
      as(you0 || 'dane')
      const after = Object.fromEntries(COUNTS.map((t) => [t, one(`select count(*) from ${t}`)]))
      ok(JSON.stringify(after) === JSON.stringify(before), `the database is as it was (${JSON.stringify(after)})`)
    } catch (e) { fail++; console.log('  ✗ cleanup threw:', String(e).slice(0, 300)) }
    ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`)
    await b.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
