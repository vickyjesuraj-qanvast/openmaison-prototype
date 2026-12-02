// UAT round 2026-11-01 · wave A · R7 — item 7 of the proposal, "A second pair of eyes before sending" (rows 618 · 651 and Urban Home's owner
// note Q-B5; his call: keep the word "approval", build who checks it and what is checked; answer d: "Another member on the lead", Owners and
// Admins still approve any quote). One block per rule, each asserting the rule — never a count from another round:
//  · Settings › Quotes & pricing › Quote approval › Who approves (Owners and Admins · Another member on the lead), Undo; Checks before sending
//    (the margin floor, 15% to start); Who may do what › Approve a quote reads the choice.
//  · two on the lead: Send for approval names the other member, the checks come before the button, a note rides along; the bell goes to them
//    alone; the bar says "to you" with the checks folded open and Show lines; they approve it; another Designer is refused in the rule's words;
//    an Owner sees it waiting and may approve it, but it isn't counted as theirs to do (the Dashboard's Approvals, the lists' chip).
//  · three or more: the sender picks (no pick = the rule said); alone: the red warning, Approve it myself (on the record as alone) or Send it to an
//    Owner or Admin (they are told).
//  · the checks: lines with no price, at cost, under the floor, the overall margin; a line that prints a word is never "empty"; a member who
//    doesn't see costs gets the price check only; a Draft going straight to the client lists them under "Before it goes".
//  · the phone: the Quote screen's Next line names who and the checks; Approve opens the checks as a sheet with Approve in its foot.
//  · a status menu's "Waiting for approval" routes to the one other member; Marketing is refused; Activity says who it went to and a self-approval.
//  · no page errors; no sideways scroll at 390. The pure rules: uq-r7-pure.mts.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3692 NODE_PATH=<repo>/node_modules node verify-uq-r7.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-r7')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3692'
const REPO = process.env.REPO || path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
/* (the sales demo 2026-12-01, a deliberate change) members carry surnames (R210): the rule's words, the bar and Activity name a member whole, the dialog's approvers whole; "only Alex" and "Note for Alex" keep the given name — all read from the record */
const nm = (id) => sql(`select name from members where id = '${id}'`), gv = (id) => nm(id).split(/\s+/)[0]
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (name, cond, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const ready = async (page) => {
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(800)
  /* (the sales demo 2026-12-01, a deliberate change) audit F10: a Settings card past the module's first rests folded under its head and count — the probe opens every closed card (a press on its head) so the controls it reads are drawn */
  if (/\/settings/.test(page.url())) { await page.evaluate(() => document.querySelectorAll('[data-fold-card]:not([data-open]) button[aria-expanded="false"], [data-testid$="-fold"][data-open="false"] button[aria-expanded="false"]').forEach((b) => b.click())).catch(() => {}); await page.waitForTimeout(300) }
}
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ')   // a flex row's children come back a line each
const until = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 250)) } return fn() }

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

/* the demo's records, by their numbers — read, never assumed */
const Q6 = one(`select id from quotes where number = 'OM-10006' and kind = 'quote' and deleted_at is null`)   // Harpreet Kaur — Alex and Sarah on the lead
const Q8 = one(`select id from quotes where number = 'OM-10008' and kind = 'quote' and deleted_at is null`)   // Vivien Lee — Sarah alone
const LEAD6 = one(`select lead_id from quotes where id = '${Q6}'`), LEAD8 = one(`select lead_id from quotes where id = '${Q8}'`)
const QCOLS = ['status', 'approved_at', 'approved_by', 'approver_id', 'submit_note', 'submitted_at', 'submitted_by', 'review_note', 'reviewed_by', 'reviewed_at', 'sent_at', 'client_sent_at', 'visibility', 'updated_at', 'link_sent_at']
const draft = (id) => sql(`update quotes set status = 'Draft', approved_at = null, approved_by = null, approver_id = null, submit_note = null, submitted_at = null, submitted_by = null, review_note = null, reviewed_by = null, reviewed_at = null where id = '${id}'`)
const rulesNow = () => JSON.parse(one(`select value from settings where key = 'quote_rules'`) || '{}')
const putRules = (patch) => { const v = JSON.stringify({ ...rulesNow(), ...patch }).replace(/'/g, "''"); sql(`insert or replace into settings (key, value, updated_at) values ('quote_rules', '${v}', strftime('%s','now'))`) }

;(async () => {
  const KEEP = {
    rules: one(`select value from settings where key = 'quote_rules'`), approval: one(`select value from settings where key = 'quote_approval'`), costs: one(`select value from settings where key = 'cost_visibility'`),
    you: one(`select id from members where is_you = 1`), maxNotif: one(`select coalesce(max(rowid), 0) from notifications`),
    quotes: Object.fromEntries([Q6, Q8].map((id) => [id, JSON.parse(execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select ${QCOLS.join(', ')} from quotes where id = '${id}'"`).toString() || '[{}]')[0]])),
    lines: JSON.parse(execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select id, cost_minor, markup_minor, print_as from quote_items where quote_id = '${Q6}'"`).toString() || '[]'),
    assignees: one(`select count(*) from lead_assignees where lead_id = '${LEAD6}'`),
  }
  const putSetting = (key, value) => (value ? sql(`insert or replace into settings (key, value, updated_at) values ('${key}', '${value.replace(/'/g, "''")}', strftime('%s','now'))`) : sql(`delete from settings where key = '${key}'`))
  const browser = await chromium.launch()
  const errors = []
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  for (const c of [desk, phone]) c.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
  const page = await desk.newPage()
  try {
    ok('the demo records are there (OM-10006 on Harpreet Kaur’s lead with Alex and Sarah, OM-10008 on Vivien Lee’s with Sarah alone)', !!Q6 && !!Q8 &&
      one(`select group_concat(member_id) from (select member_id from lead_assignees where lead_id = '${LEAD6}' order by member_id)`) === 'alex,sarah' && one(`select group_concat(member_id) from lead_assignees where lead_id = '${LEAD8}'`) === 'sarah')
    putSetting('quote_approval', '"required"')
    /* the lines the checks read (the drawing's): two at S$0, one at its cost, three under 15% */
    sql(`update quote_items set cost_minor = 0, markup_minor = 0 where quote_id = '${Q6}' and name in ('Haulage and debris disposal', 'Electrical point, new')`)
    sql(`update quote_items set markup_minor = 0 where quote_id = '${Q6}' and name = 'Glass shower screen'`)
    sql(`update quote_items set markup_minor = 11800 where quote_id = '${Q6}' and name = 'Bathroom vanity with basin'`)
    sql(`update quote_items set markup_minor = 1000 where quote_id = '${Q6}' and name = 'Kitchen backsplash, glass'`)
    sql(`update quote_items set markup_minor = 2500 where quote_id = '${Q6}' and name = 'Study desk and shelving'`)
    sql(`update quote_items set cost_minor = 0, markup_minor = 0, print_as = 'foc' where quote_id = '${Q6}' and name = 'Painting, whole unit'`)   // a word, never "empty"
    draft(Q6); draft(Q8)

    await step('Settings › Quote approval › Who approves, Undo · Checks before sending · Who may do what', async () => {
      as('dane'); putRules({ approver: 'studio', marginFloorPct: 15 })
      await page.goto(`${BASE}/settings?section=quotes`); await ready(page)
      const who = page.getByTestId('quote-approver')
      ok('under Required: Who approves — Owners and Admins (the default) · Another member on the lead', await who.isVisible() && /Owners and Admins/.test(await who.innerText()) && /Another member on the lead/.test(await who.innerText()))
      await page.getByTestId('quote-approver-lead').click()
      ok('picking it saves it', await until(() => rulesNow().approver === 'lead'))
      await page.locator('button[class*="snackbar"][class*="action"]', { hasText: 'Undo' }).last().click().catch(() => {})
      ok('Undo puts Owners and Admins back', await until(() => rulesNow().approver === 'studio'))
      await page.getByTestId('quote-approver-lead').click(); await until(() => rulesNow().approver === 'lead')
      await page.getByTestId('quote-approver').scrollIntoViewIfNeeded(); await shot(page, 'settings-who-approves-1440')
      const card = page.getByTestId('send-checks-setting'); await card.scrollIntoViewIfNeeded()
      ok('Checks before sending: the floor starts at 15%', (await card.getByLabel(/Flag a margin under/).inputValue()) === '15')
      await card.getByLabel(/Flag a margin under/).fill('20'); await card.getByTestId('send-checks-save').click()
      ok('…and saves the studio’s own', await until(() => rulesNow().marginFloorPct === 20))
      await card.getByLabel(/Flag a margin under/).fill('15'); await card.getByTestId('send-checks-save').click(); await until(() => rulesNow().marginFloorPct === 15)
      await page.goto(`${BASE}/settings?section=studio`); await ready(page)
      const reach = await page.getByTestId('may-approve').locator('[data-reach]').evaluateAll((els) => els.map((e) => e.getAttribute('data-reach')))
      ok('Who may do what › Approve a quote: Owners and Admins any; a Manager or a Designer “When sent to them”', JSON.stringify(reach) === '["yes","yes","peer","peer","no","no"]', JSON.stringify(reach))
    })

    await step('Two on the lead — Sarah sends, Alex is named, the checks come first', async () => {
      as('sarah')
      await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
      await page.getByTestId('quote-send').click(); await page.waitForTimeout(800)
      const dlg = page.getByTestId('approval-dialog')
      ok('Send opens Send for approval', await dlg.isVisible())
      ok('…naming Alex, the other member on Harpreet Kaur’s lead', /Alex/.test(await dlg.getByTestId('approval-who-member').innerText()) && /the other member on Harpreet Kaur/.test(await dlg.innerText()))
      ok('…with the way to an Owner or Admin instead', await dlg.getByTestId('approval-to-studio').isVisible())
      const check = (k) => dlg.locator(`[data-check="${k}"]`)
      ok('no price: the two lines at S$0 — never the FOC line', /2 lines have no price/.test(await check('no-price').innerText()) && !/Painting/.test(await check('no-price').innerText()))
      ok('CP = SP: the glass screen, its cost and price said', /1 line is priced at its cost/.test(await check('at-cost').innerText()) && /Glass shower screen/.test(await check('at-cost').innerText()))
      ok('under 15%: three lines, the lowest named with its margin', /3 lines are under your 15% margin/.test(await check('under-floor').innerText()) && /Bathroom vanity with basin.*margin 9\.7%/.test(await check('under-floor').innerText()))
      ok('the overall margin against the floor', /Overall margin \d/.test(await check('margin').innerText()))
      await shot(page, 'send-for-approval-1440')
      await dlg.getByLabel(/Note for Alex/).fill('Check the vanity — the supplier moved it')
      const before = one(`select coalesce(max(rowid), 0) from notifications`)
      await page.getByTestId('approval-send').click()
      ok('it waits for Alex, with the note', await until(() => one(`select status || '|' || coalesce(approver_id, '') || '|' || coalesce(submit_note, '') from quotes where id = '${Q6}'`) === 'Sent for Approval|alex|Check the vanity — the supplier moved it'))
      ok('the bell tells Alex alone', one(`select group_concat(member_id) from notifications where rowid > ${before} and kind = 'quote_approval'`) === 'alex')
    })

    await step('Alex approves it — the bar, the checks, Show lines; others are refused; the Owner may, but it isn’t theirs to do', async () => {
      as('michelle')
      const refused = await call('app/quotes/actions.ts', 'approveQuote', `/quotes/${Q6}`, [Q6])
      ok('another Designer is refused, in the rule’s words', refused.value.includes(`It was sent to ${nm('alex')}, so only ${gv('alex')}, an Owner or an Admin approves it`), refused.value.slice(0, 200))
      as('dane')
      await page.goto(`${BASE}/dashboard`); await ready(page)
      ok('the Owner’s Approvals don’t count a quote sent to Alex', !/OM-10006 is waiting for your approval/.test(await page.locator('main').innerText()))
      await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
      const barD = page.getByTestId('approval-bar')
      ok('…while the Owner sees it waiting for Alex, and may approve it (his answer d)', /sent this quote to Alex/.test(await barD.innerText()) && await barD.getByRole('button', { name: 'Approve' }).isVisible())
      as('alex')
      await page.goto(`${BASE}/quotes`); await ready(page)
      ok('Alex’s Tools › Quotes: the Approvals chip counts the one sent to him', /\b1 approval\b/.test(await words(page.locator('main'))))
      await page.goto(`${BASE}/dashboard`); await ready(page)
      ok('Alex’s Needs your attention lists it, Review first while it has checks', /OM-10006 is waiting for your approval/.test(await page.locator('main').innerText()))
      await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
      const bar = page.getByTestId('approval-bar')
      ok('the bar: “Sarah sent this quote to you”, the note, Approve', (await bar.innerText()).includes(`${nm('sarah')} sent this quote to you for approval`) && /Check the vanity/.test(await bar.innerText()) && await bar.getByRole('button', { name: 'Approve' }).isVisible())
      const strip = page.getByTestId('approval-checks-strip')
      const sw = await words(strip)
      ok('the checks open on their own for the approver, in the dialog’s words', await strip.isVisible() && /2 without a price/.test(sw) && /1 priced at cost/.test(sw) && /3 under 15% margin/.test(sw), sw)
      await shot(page, 'approval-bar-alex-1440')
      await page.getByTestId('strip-under-floor').click(); await page.waitForTimeout(1500)
      const only = page.getByTestId('items-only')
      if (await only.count()) {
        const rows = [...new Set(await page.locator('#section-items [data-item-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-item-id'))))]
        const names = rows.map((id) => one(`select name from quote_items where id = '${id}'`))
        ok('Show lines: the table shows only those lines, under their sections', /3 lines are under your 15% margin/.test(await words(only)) && names.filter((t) => /Bathroom vanity|Kitchen backsplash|Study desk/.test(t)).length === 3 && !names.some((t) => /Wardrobe|Haulage/.test(t)), names.join(' | '))
        await shot(page, 'show-lines-1440')
        await page.getByTestId('items-only-clear').click(); await page.waitForTimeout(600)
      } else {
        const vanity = one(`select id from quote_items where quote_id = '${Q6}' and name = 'Bathroom vanity with basin'`)
        const inView = await page.locator(`[data-item-id="${vanity}"]`).evaluateAll((els) => els.some((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top < window.innerHeight }))
        ok('Show lines: the Items open on the lines (the filter itself lands with R6’s Items — the request in R7’s outcome)', inView)
      }
      await page.getByTestId('approval-bar').getByRole('button', { name: 'Approve' }).click()
      ok('Alex approves it — on the record as his', await until(() => one(`select status || '|' || approved_by from quotes where id = '${Q6}'`) === 'Approved|alex'))
      await page.goto(`${BASE}/leads/${LEAD6}/activity`); await ready(page)
      const act = await words(page.locator('main'))
      ok('Activity: Sarah sent it to Alex (“you”, to Alex) for approval; Alex approved it', act.includes(`${nm('sarah')} sent the quote “OM-10006” to you for approval`) || new RegExp(`${nm('sarah')} sent the quote .OM-10006. to you for approval`).test(act) && /You approved the quote .OM-10006./.test(act), act.slice(0, 300))
    })

    await step('Three or more — the sender picks', async () => {
      sql(`insert or ignore into lead_assignees (id, lead_id, member_id, assigned_at) values ('probe-r7-michelle', '${LEAD6}', 'michelle', strftime('%s','now'))`)
      draft(Q6); as('sarah')
      const none = await call('app/quotes/actions.ts', 'sendQuote', `/quotes/${Q6}`, [Q6])
      ok('the server asks for a pick (a send made with none)', /Pick who approves it/.test(none.value), none.value.slice(0, 160))
      await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
      await page.getByTestId('quote-send').click(); await page.waitForTimeout(800)
      const pick = page.getByTestId('approval-pick')
      ok('the other members as choices, and an Owner or an Admin', await pick.isVisible() && /Alex/.test(await pick.innerText()) && /Michelle/.test(await pick.innerText()) && /An Owner or an Admin/.test(await pick.innerText()))
      await page.getByTestId('approval-send').click(); await page.waitForTimeout(400)
      ok('Send with no pick says so, nothing sent', /Pick who approves it/.test(await page.getByTestId('approval-dialog').innerText()) && one(`select status from quotes where id = '${Q6}'`) === 'Draft')
      await shot(page, 'pick-1440')
      await page.getByTestId('approval-pick-michelle').click(); await page.getByTestId('approval-send').click()
      ok('…Michelle picked, it waits for her', await until(() => one(`select status || '|' || approver_id from quotes where id = '${Q6}'`) === 'Sent for Approval|michelle'))
      sql(`delete from lead_assignees where id = 'probe-r7-michelle'`)
    })

    await step('Alone on the lead — the red warning; approve it myself, or send it to an Owner or Admin', async () => {
      as('sarah')
      await page.goto(`${BASE}/quotes/${Q8}`); await ready(page)
      await page.getByTestId('quote-send').click(); await page.waitForTimeout(800)
      const alone = page.getByTestId('approval-alone')
      ok('a red warning first: “You’re the only member on this lead”', await alone.isVisible() && /You’re the only member on this lead/.test(await alone.innerText()) && await alone.getAttribute('role') === 'alert')
      ok('…Send it to an Owner or Admin chosen to start (the Owner or Admin by name)', (await page.getByTestId('approval-alone-studio').innerText()).includes(`${nm('dane')} or ${nm('huimin')}`) && await page.getByTestId('approval-alone-studio').getAttribute('aria-checked') === 'true')
      await page.getByTestId('approval-self').click()
      ok('choosing Approve it myself makes the button Approve', (await page.getByTestId('approval-send').innerText()).trim() === 'Approve')
      await shot(page, 'alone-1440')
      await page.getByTestId('approval-send').click()
      ok('approved by Sarah, alone on the lead — on the record', await until(() => one(`select status || '|' || approver_id || '|' || submitted_by || '|' || approved_by from quotes where id = '${Q8}'`) === 'Approved|sarah|sarah|sarah'))
      await page.goto(`${BASE}/leads/${LEAD8}/activity`); await ready(page)
      const act8 = await words(page.locator('main'))
      ok('Activity says it: “approved the quote … alone on the lead”', /You approved the quote .OM-10008., alone on the lead/.test(act8), act8.slice(0, 300))
      draft(Q8)
      const before = one(`select coalesce(max(rowid), 0) from notifications`)
      const r = await call('app/quotes/actions.ts', 'sendQuote', `/quotes/${Q8}`, [Q8, { choice: { to: 'studio' } }])
      ok('Send it to an Owner or Admin: it waits for them, and they are told', /Sent for Approval/.test(r.value) && one(`select coalesce(approver_id, 'none') from quotes where id = '${Q8}'`) === 'none'
        && one(`select group_concat(member_id) from (select member_id from notifications where rowid > ${before} and kind = 'quote_approval' order by member_id)`) === 'dane,huimin')
      draft(Q8)
      const self = await call('app/quotes/actions.ts', 'sendQuote', `/quotes/${Q6}`, [Q6, { choice: { to: 'self' } }])
      ok('approving it yourself is refused where another member is on the lead', /Another member is on the lead/.test(self.value) || one(`select status from quotes where id = '${Q6}'`) !== 'Approved', self.value.slice(0, 160))
    })

    await step('The phone — the Next line names who and the checks; Approve opens them as a sheet', async () => {
      draft(Q6)
      sql(`update quotes set status = 'Sent for Approval', approver_id = 'alex', submitted_by = 'sarah', submitted_at = strftime('%s','now') where id = '${Q6}'`)
      as('alex')
      const p = await phone.newPage(); await p.goto(`${BASE}/quotes/${Q6}`); await ready(p)
      const next = await p.getByTestId('quote-next').innerText()
      ok('390: “Sarah sent it to you for approval … checks to look at first”', next.includes(`${nm('sarah')} sent it to you for approval`) && /3 checks to look at first/.test(next), next)
      await p.getByTestId('quote-primary').click(); await p.waitForTimeout(800)
      ok('390: Approve opens the checks as the house sheet, Approve in its foot', await p.getByTestId('checks-sheet').isVisible() && await p.getByTestId('checks-sheet-approve').isVisible())
      ok('390: no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
      await shot(p, 'checks-sheet-390')
      await p.getByTestId('checks-sheet-approve').click()
      ok('390: the sheet’s Approve approves it', await until(() => one(`select status || '|' || approved_by from quotes where id = '${Q6}'`) === 'Approved|alex'))
      await p.close()
      draft(Q8); as('sarah')
      const s = await phone.newPage(); await s.goto(`${BASE}/quotes/${Q8}`); await ready(s)
      await s.getByTestId('quote-send').first().click(); await s.waitForTimeout(800)
      ok('390: Send for approval is a bottom sheet, the warning in it', await s.getByTestId('approval-alone').isVisible() && await s.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
      await shot(s, 'alone-390'); await s.close()
    })

    await step('Cost sight, the client send’s checks, the status menu’s route, Marketing', async () => {
      draft(Q6); as('sarah')
      putSetting('cost_visibility', JSON.stringify({ admin: true, manager: true, designer: false, accounting: true }))
      await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
      await page.getByTestId('quote-send').click(); await page.waitForTimeout(800)
      const dlg = page.getByTestId('approval-dialog')
      ok('a Designer who doesn’t see costs gets the price check only', await dlg.locator('[data-check="no-price"]').count() === 1 && await dlg.locator('[data-check="at-cost"], [data-check="under-floor"], [data-check="margin"]').count() === 0)
      await page.keyboard.press('Escape')
      putSetting('cost_visibility', KEEP.costs)
      as('dane')
      await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
      await page.getByTestId('quote-send').click(); await page.waitForTimeout(400)
      await page.getByRole('menuitem', { name: /Ask to confirm/ }).click(); await page.waitForTimeout(800)
      ok('a Draft going to the client with no approver between lists the checks under “Before it goes”', /2 lines have no price/.test(await page.getByTestId('send-notes').innerText().catch(() => '')))
      await page.keyboard.press('Escape')
      as('sarah')
      const m = await call('app/quotes/actions.ts', 'markQuoteStatus', `/quotes/${Q6}`, [Q6, 'Sent for Approval'])
      ok('a status menu’s “Waiting for approval” routes to the one other member', /Sent for Approval/.test(m.value) && one(`select approver_id from quotes where id = '${Q6}'`) === 'alex')
      draft(Q6)
      as('nurul')
      const n = await call('app/quotes/actions.ts', 'sendQuote', `/quotes/${Q6}`, [Q6, { choice: { to: 'studio' } }])
      ok('Marketing is refused at the desk', /Marketing looks after the leads/.test(n.value) && one(`select status from quotes where id = '${Q6}'`) === 'Draft', n.value.slice(0, 160))
    })

    await step('Owners and Admins, as always — the studio’s rule', async () => {
      putRules({ approver: 'studio' }); draft(Q6); as('sarah')
      await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
      await page.getByTestId('quote-send').click(); await page.waitForTimeout(800)
      ok('the dialog names the studio’s approvers', (await page.getByTestId('approval-who-studio').innerText()).includes(`${nm('dane')} or ${nm('huimin')}`))
      const before = one(`select coalesce(max(rowid), 0) from notifications`)
      await page.getByTestId('approval-send').click()
      ok('…and it waits for them as before, each told', await until(() => one(`select status || '|' || coalesce(approver_id, 'none') from quotes where id = '${Q6}'`) === 'Sent for Approval|none')
        && one(`select group_concat(member_id) from (select member_id from notifications where rowid > ${before} and kind = 'quote_approval' order by member_id)`) === 'dane,huimin')
    })

    ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '))
  } finally {
    /* everything back: the two quotes' records, the lines, the settings, the bell, the team, who you are */
    for (const [id, row] of Object.entries(KEEP.quotes)) {
      const set = QCOLS.map((c) => `${c} = ${row[c] === null || row[c] === undefined ? 'null' : typeof row[c] === 'number' ? row[c] : `'${String(row[c]).replace(/'/g, "''")}'`}`).join(', ')
      sql(`update quotes set ${set} where id = '${id}'`)
    }
    for (const l of KEEP.lines) sql(`update quote_items set cost_minor = ${l.cost_minor}, markup_minor = ${l.markup_minor}, print_as = ${l.print_as === null ? 'null' : `'${l.print_as}'`} where id = '${l.id}'`)
    sql(`delete from lead_assignees where id = 'probe-r7-michelle'`)
    putSetting('quote_rules', KEEP.rules); putSetting('quote_approval', KEEP.approval); putSetting('cost_visibility', KEEP.costs)
    sql(`delete from notifications where rowid > ${KEEP.maxNotif}`)
    as(KEEP.you || 'dane')
    ok('the DB is as it was: the quotes’ records, the lead’s members', one(`select status from quotes where id = '${Q6}'`) === KEEP.quotes[Q6].status && one(`select count(*) from lead_assignees where lead_id = '${LEAD6}'`) === KEEP.assignees)
    await browser.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
