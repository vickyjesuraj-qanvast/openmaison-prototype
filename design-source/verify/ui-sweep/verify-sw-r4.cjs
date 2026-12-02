// UI sweep round S4 (REG-658) — Settings and the Company records: Members shows its own results and names what a deactivation lets go
// (Undo gives it back); the rows, the event table and the bank fit 768; the stacked Who and the message cards at 320–390; Insert a
// field at the caret; a taken name said on its field; the rounding and numbering words; a retired entity; the webhook's secrets never
// reach a member who may not manage them; the lead forms on the house switch table; the bell's due rows; the read-only lines; the
// Profile checks; the one-column ghosts.
const { chromium } = require('playwright')
/* (the sales demo 2026-12-01, a deliberate change) F10: Settings' long modules fold by card — closed except the first, one press (or an address's #id) opens one. This probe tests the cards' controls, not the
   fold: every page it opens in Settings has its cards opened as it loads (the card's own `data-open` attribute, which a re-render never closes). */
{ const _open = () => { if (!location.pathname.startsWith('/settings')) return; const go = () => document.querySelectorAll('[data-fold-card]:not([data-open])').forEach((c) => c.setAttribute('data-open', '')); new MutationObserver(go).observe(document, { childList: true, subtree: true }); document.addEventListener('DOMContentLoaded', go); go() }
  const _launch = chromium.launch.bind(chromium)
  chromium.launch = async (...a) => { const b = await _launch(...a); const nc = b.newContext.bind(b); b.newContext = async (...x) => { const c = await nc(...x); await c.addInitScript(_open); return c }; return b } }
const { execSync } = require('child_process')
const S = process.env.S, DB = process.env.TESTDB, BASE = 'http://localhost:3011'
const results = []
const ok = (name, pass, note = '') => { results.push({ name, pass, note }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? ' — ' + note : ''}`) }
const sql = (q) => execSync(`sqlite3 "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
const as = (id) => sql(`update members set is_you = case id when '${id}' then 1 else 0 end`)
async function step(name, fn) { try { await fn() } catch (e) { ok(name, false, e.message.split('\n').filter((l) => /waiting for|intercepts|Timeout|Error|expected/.test(l)).slice(0, 4).join(' | ')) } finally { as('dane') } }
async function ready(page) { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(900) }
const snack = (page) => page.locator('[role="status"][aria-live="polite"]').innerText().catch(() => '')
const TOKEN = sql(`select json_extract(value,'$.webhooks[0].token') from settings where key='lead_capture'`)

;(async () => {
  const browser = await chromium.launch()
  const shot = (p, n) => p.screenshot({ path: `${S}/shots-sw4/${n}.png` })
  const desk = async () => { const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } }); const page = await ctx.newPage(); page.setDefaultTimeout(12000); return { ctx, page } }

  await step('members', async () => {
    const { ctx, page } = await desk()
    /* (the pending calls build 2026-11-03, a deliberate change) p1-a5: Add member is refused once every seat on the plan is used — the studio adds a seat first, as Change seats does, so this step can add */
    sql(`update subscriptions set seats = seats + 20 where cancelled_at is null`)
    sql(`insert or replace into settings (key, value, updated_at) values ('quote_rules', '{\"roundStep\":0,\"paymentLock\":false,\"backupApproverId\":\"james\",\"preparedBy\":\"member\"}', strftime('%s','now'))`)
    await page.goto(`${BASE}/company/members`); await ready(page)
    // #1 Add member shows at once
    await page.getByRole('button', { name: 'Add member' }).first().click()
    const dlg = page.getByRole('dialog', { name: 'Add member' }); await dlg.waitFor()
    await dlg.getByRole('button', { name: 'Add member' }).click(); await page.waitForTimeout(300)
    ok('an empty name says so on the field', await dlg.getByText('This field is required').isVisible())
    await dlg.getByRole('textbox').first().fill('Probe Person'); await dlg.getByRole('button', { name: 'Add member' }).click(); await page.waitForTimeout(1500)
    ok('a new member shows without a reload', await page.getByTestId('member-row').filter({ hasText: 'Probe Person' }).count() === 1)
    // #6 the confirm names the team and the backup seat; Undo gives them back
    const james = page.locator('[data-testid="member-row"][data-role="Manager"]')   // James is the one Manager; his Designers' rows name him too
    await james.locator('[role="cell"][data-col="role"]').click(); await page.waitForTimeout(800)   // (Members calm 2026-11-22, a deliberate change) Deactivate is the member's panel's foot
    await page.getByTestId('member-deactivate').click()
    /* (the sales demo 2026-12-01, a deliberate change) members carry surnames and the confirm names them in full: the Manager's and the team's names are read from the records */
    const MGR = sql(`select name from members where role = 'Manager' and is_active = 1 limit 1`), MGR_TEAM = sql(`select name from members where manager_id = (select id from members where name = '${MGR}') and is_active = 1`).split('\n').filter(Boolean)
    const conf = page.getByRole('dialog', { name: `Deactivate ${MGR}?` }); await conf.waitFor()
    const msg = await conf.innerText()
    ok('the confirm names the team it lets go', MGR_TEAM.length > 0 && MGR_TEAM.every((n) => msg.includes(n)) && /will report to nobody/.test(msg), msg.replace(/\n/g, ' ').slice(0, 160))
    ok('and the backup approver seat', /backup approver/.test(msg))
    await shot(page, '01-deactivate-confirm')
    await conf.getByRole('button', { name: 'Deactivate' }).click(); await page.waitForTimeout(1500)
    ok('the deactivated member moves at once', await james.count() === 0)   // (Members calm 2026-11-22, a deliberate change) out of the Active list (the Deactivated list is the scope pill's)
    await page.locator('[data-testid="members-scope"] button').click(); await page.waitForTimeout(300); await page.getByTestId('members-scope-deactivated').click(); await page.waitForTimeout(600)
    ok('…into the Deactivated list', await page.getByTestId('member-inactive').filter({ hasText: MGR }).count() === 1)
    ok('the team and the seat were let go', sql(`select count(*) from members where manager_id='james'`) === '0' && !/james/.test(sql(`select value from settings where key='quote_rules'`)))
    await page.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).click(); await page.waitForTimeout(1800)
    ok('Undo gives the team and the seat back', sql(`select count(*) from members where manager_id='james'`) === '2' && /"backupApproverId":"james"/.test(sql(`select value from settings where key='quote_rules'`)))
    ok('and the row is back in the list', await page.getByTestId('member-inactive').filter({ hasText: MGR }).count() === 0)   // (Members calm 2026-11-22, a deliberate change) gone from the Deactivated list
    await page.locator('[data-testid="members-scope"] button').click(); await page.waitForTimeout(300); await page.getByTestId('members-scope-active').click(); await page.waitForTimeout(600)
    ok('…and back in the Active list', await james.count() === 1)
    await ctx.close()
  })

  await step('members read-only + 768', async () => {
    as('sarah')
    const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); page.setDefaultTimeout(12000)
    await page.goto(`${BASE}/company/members`); await ready(page)
    ok('a Designer reads the read-only line', await page.getByTestId('read-only-line').isVisible())
    /* (Members calm 2026-11-22, a deliberate change) the house listing table: the table scrolls inside its frame, the page never does */
    const spill = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    ok('768: every row stays inside its card', spill <= 0 && await page.getByTestId('member-row').count() > 0, `${spill}px sideways`)
    await shot(page, '02-members-768')
    await page.goto(`${BASE}/company/questionnaire`); await ready(page)
    ok('the bank says it is read-only for a Designer', await page.getByTestId('read-only-line').isVisible())
    await page.goto(`${BASE}/company/integrations`); await ready(page)
    ok('Integrations: the read-only line', await page.getByTestId('read-only-line').isVisible())
    ok('a Designer is never sent the webhook token', !(await page.content()).includes(TOKEN) && await page.getByRole('button', { name: /^Copy (URL|link)$/ }).count() === 0)   // (the calm UI build 2026-10-27, a deliberate change) 5-15: the press reads Copy link — neither name may show for a Designer
    as('dane')
    await page.goto(`${BASE}/company/questionnaire`); await ready(page)
    const del = page.getByRole('button', { name: /^Delete “/ }).first()   // (the restore 2026-10-31, a deliberate change) R-266: a question's four tools are on its row again (the house list's, RS1)
    const out = await del.evaluate((b) => { const t = b.closest('[role="table"]').getBoundingClientRect(); const r = b.getBoundingClientRect(); return r.right - t.right }).catch(() => 99)
    ok('768: the bank’s Delete is fully in view', out <= 0, `${Math.round(out)}px`)
    await shot(page, '09-bank-768')
    await ctx.close()
  })

  await step('settings', async () => {
    const { ctx, page } = await desk()
    await page.goto(`${BASE}/settings?section=leads`); await ready(page)
    ok('Settings never ships the webhook token', !(await page.content()).includes(TOKEN))
    const add = page.getByTestId('lead-sources').getByRole('textbox', { name: /Add a source/ }).first()
    const existing = sql(`select source from leads where source is not null limit 1`)
    await add.fill(existing); await page.waitForTimeout(200)
    ok('a source already in the list says so as it is typed', await page.getByText(`${existing} is already in the list`).first().isVisible())
    ok('and Add waits', await page.getByTestId('lead-sources').getByRole('button', { name: 'Add', exact: true }).isDisabled())
    await add.fill('')
    await page.goto(`${BASE}/settings?section=quotes`); await ready(page)
    const trades = page.getByTestId('trade')
    const t0 = (await trades.nth(0).innerText()).trim().split('\n')[0], t1btn = trades.nth(1).getByRole('button').first()
    await t1btn.click(); const tdlg = page.getByTestId('trade-dialog'); await tdlg.waitFor()
    const nameBox = tdlg.getByRole('textbox').first(); await nameBox.fill(t0)
    await page.getByRole('dialog', { name: 'Trade' }).getByRole('button', { name: 'Save' }).click(); await page.waitForTimeout(900)
    // (S44P, row 340 — pending modules, a deliberate change of this rule: a name already in the list asks to merge the two trades; Cancel keeps the dialog)
    const merge = page.getByRole('dialog', { name: new RegExp(`^Merge .+ into ${t0.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\?$`) })
    ok('a taken trade name asks to merge the two, the dialog kept', await merge.isVisible() && await tdlg.isVisible())
    await merge.getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(300)
    ok('the name box takes 40 characters, as the server', (await nameBox.getAttribute('maxlength')) === '40')
    await shot(page, '03-trade-taken')
    await page.getByRole('dialog', { name: 'Trade' }).getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(300)
    const round = page.getByTestId('rounding').getByRole('combobox').first()
    await round.click().catch(async () => page.getByLabel('Round selling prices to').click()); await page.waitForTimeout(250)
    await page.getByRole('option', { name: 'The nearest S$5' }).click(); await page.waitForTimeout(900)
    ok('the rounding line keeps S$', /round to the nearest S\$5/.test(await snack(page)), await snack(page))
    await page.goto(`${BASE}/settings?section=notifications`); await ready(page)
    // (Studio notifications as 1.0 has it 2026-11-30, a deliberate change) a message's own Edit sits in its area's drawer
    await page.getByTestId('area-door-leads').click(); await page.waitForTimeout(500)
    await page.getByTestId('wording-open-new_lead').click(); await page.waitForTimeout(300)
    await page.getByTestId('wording-message-new_lead-whatsapp').getByRole('button', { name: 'Edit' }).click()
    const mdlg = page.getByRole('dialog').filter({ has: page.getByRole('textbox', { name: 'Message' }) }); await mdlg.waitFor()
    const ta = mdlg.getByRole('textbox', { name: 'Message' })
    await ta.evaluate((t) => { t.focus(); t.setSelectionRange(0, 0) }); await page.keyboard.press('Shift')
    await mdlg.getByRole('button', { name: 'Insert a field' }).click(); await page.waitForTimeout(250)
    await page.getByRole('menuitem', { name: 'The lead’s name' }).click(); await page.waitForTimeout(300)
    ok('Insert a field puts it at the caret', (await ta.inputValue()).startsWith('{lead_name} '), (await ta.inputValue()).slice(0, 40))
    await shot(page, '04-insert-field')
    await mdlg.getByRole('button', { name: 'Cancel' }).click()
    await ctx.close()
  })

  await step('studio + integrations', async () => {
    const { ctx, page } = await desk()
    sql(`update settings set value = json_insert(value, '$.details.entities[#]', json('{\"id\":\"old-co\",\"name\":\"Old Co Pte Ltd\",\"uen\":\"201900001A\",\"gstRegistered\":false,\"bankName\":\"\",\"accountName\":\"\",\"accountNo\":\"\",\"swift\":\"\",\"payNow\":\"\",\"retired\":true}')) where key='brand'`)
    // (one-home N-06, a deliberate change of this rule) Settings › Studio no longer lists the entities — Company › Profile says Retired.
    await page.goto(`${BASE}/company/profile`); await ready(page)   // (the restore 2026-10-31, a deliberate change) R-259: Profile is one page again
    ok('a retired entity says so on Company › Profile', (await page.getByTestId('entity-retired').count()) >= 1)
    sql(`update settings set value = json_set(value, '$.meta.connected', json('true'), '$.meta.page', 'Demo Studio · Facebook page') where key='lead_capture'`)
    await page.goto(`${BASE}/company/integrations`); await ready(page)
    ok('an Owner copies the webhook URL', await page.getByRole('button', { name: 'Copy link' }).count() >= 1)   // (the calm UI build 2026-10-27, a deliberate change) 5-15: a webhook is "a link" — Copy link
    ok('the lead forms are the house switch table', await page.getByRole('table', { name: 'Lead forms' }).getByRole('columnheader', { name: 'Sends leads' }).count() === 1)
    ok('no “dupes”', !/\bdupes\b/.test(await page.getByTestId('integrations').innerText()))
    await shot(page, '05-integrations')
    await ctx.close()
  })

  await step('bell', async () => {
    const { ctx, page } = await desk()
    await page.goto(`${BASE}/leads`); await ready(page)
    await page.getByRole('button', { name: /^Notifications/ }).first().click(); await page.waitForTimeout(1200)
    /* (the restore 2026-10-31, a deliberate change — R-09) the due rows are their own group again, in sight — counted and read as before */
    const due = await page.locator('[data-testid="notification-row"][data-derived]').count()
    ok('a due follow-up wears Due, never the unread dot', await page.locator('[data-testid="notification-row"][data-derived] [aria-label="Unread"]').count() === 0, `${due} due`)
    const mark = page.getByRole('button', { name: 'Mark all as read' })
    if (await mark.count()) {
      await mark.click(); await page.waitForTimeout(1200)
      const s = await snack(page)
      ok('Mark all as read says what stays', due ? /follow-ups? (is|are) due/.test(s) : /All caught up/.test(s), s)
    } else ok('Mark all as read says what stays', true, 'nothing unread to mark')
    await shot(page, '06-bell')
    await ctx.close()
  })

  await step('profile', async () => {
    const { ctx, page } = await desk()
    await page.goto(`${BASE}/company/profile`); await ready(page)
    const phone = page.locator('#details').getByLabel('Phone', { exact: true })
    await phone.fill('123'); await page.getByRole('button', { name: /^Save/ }).first().click(); await page.waitForTimeout(500)
    ok('a phone that is not a Singapore number says so', await page.getByText('Enter a valid 8-digit Singapore number').first().isVisible())
    await phone.fill('+65 6222 0188'); await page.waitForTimeout(200)
    ok('+65 and spaces are kept and pass', await page.getByText('Enter a valid 8-digit Singapore number').count() === 0)
    await ctx.close()
  })

  await step('phones and ghosts', async () => {
    sql(`insert into lead_custom_fields (id, label, field_type, options, is_required, order_index, is_active, created_at) values ('probe-cf', 'Probe field', 'text', null, 1, 0, 1, strftime('%s','now'))`)
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); page.setDefaultTimeout(12000)
    await page.goto(`${BASE}/settings?section=notifications`); await ready(page)
    /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change) the rows are areas, no Who column — each stacked switch says its channel */
    const labels = await page.getByTestId('area-leads').locator('[data-label]').evaluateAll((els) => els.map((e) => getComputedStyle(e, '::before').content).join(' '))
    ok('390: the stacked switches are labelled', /In app/.test(labels) && /Email/.test(labels) && /WhatsApp/.test(labels), labels)
    await page.goto(`${BASE}/settings?section=leads`); await ready(page)
    const nameW = await page.getByTestId('add-reason-lost').getByRole('textbox').first().evaluate((e) => e.closest('[class*="field"]')?.getBoundingClientRect().width ?? e.getBoundingClientRect().width)
    ok('390: the Lost reason’s name box has room', nameW > 150, `${Math.round(nameW)}px`)
    /* (the phone pass 2026-11-29, a deliberate change — REG-7385) a phone draws the custom fields as one card a field, each switch beside its word —
       the table's head isn't needed to say which is which */
    const cards = await page.getByTestId('custom-field-card').evaluateAll((cs) => cs.map((c) => [...c.querySelectorAll('label')].map((l) => l.innerText.trim()).filter(Boolean).join(' · ')))
    ok('390: the custom fields are one card a field, Required · Active labelled on each (the phone pass 2026-11-29, a deliberate change)', cards.length >= 1 && cards.every((t) => /Required/.test(t) && /Active/.test(t)), JSON.stringify(cards.slice(0, 3)))
    await shot(page, '07-leads-390')
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(`${BASE}/settings?section=notifications`); await ready(page)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    ok('320: the message cards fit', over <= 0, `${over}px`)
    await page.goto(`${BASE}/company/integrations`, { waitUntil: 'commit' })
    /* (REG-708) the ghost is the page's own layout now, labelled for the page — its cards stand in one column as the page's do */
    const g = page.locator('[aria-label="Loading integrations"]').first()
    const ghost = await g.waitFor({ state: 'attached', timeout: 5000 }).then(() => true, () => false)
    const xs = ghost ? await g.locator('[class*="__card"]').evaluateAll((els) => els.filter((e) => [...e.classList].some((c) => /__card$/.test(c)))   // the cards, not their __cardHead / __cardTitle
      .map((e) => Math.round(e.getBoundingClientRect().x))).catch(() => []) : []
    ok('Integrations’ ghost is one column', ghost && new Set(xs).size <= 1, `${xs.length} cards at x ${[...new Set(xs)].join(',')}`)
    await ctx.close()
  })

  await step('768 tables', async () => {
    const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); page.setDefaultTimeout(12000)
    await page.goto(`${BASE}/settings?section=notifications`); await ready(page)
    const wa = await page.getByRole('table', { name: 'Your team' /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change) the table's name */ }).evaluate((t) => { const h = [...t.querySelectorAll('[role="columnheader"]')].pop().getBoundingClientRect(); return h.right - t.getBoundingClientRect().right })
    ok('768: the WhatsApp column is in view', wa <= 0, `${Math.round(wa)}px`)
    await shot(page, '08-notifications-768')
    await ctx.close()
  })

  await browser.close()
  const passed = results.filter((r) => r.pass).length
  console.log(`${passed}/${results.length} passed`)
})()
