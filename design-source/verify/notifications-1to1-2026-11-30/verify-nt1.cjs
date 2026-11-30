// Studio notifications as 1.0 has it (2026-11-30 — REG-7443…7452, Vicky: "folks are too confused about the studio notification page … let's
// not overdo anything and build what is required and what's there in 1.0"; his picks: build now · quiet start · keep 2.0's recipients · keep
// the 18 client messages, made compact). Each rule asserted on the production build:
//  A · Your team is one row per area (1.0's categories), Reminders first: In app · Email · WhatsApp and Edit wording; no Who column, no single
//      events, no What reaches email and WhatsApp cards, no Message wording card, no Follow-ups head — Sent messages is the module's last card.
//  B · OpenMaison's standard (Demo Studio, no rules stored) is the quiet start: In app on every row; Email and WhatsApp on the Reminders row alone.
//  C · A row's switch sets that channel for every event in its area (read back from the stored rules), and back.
//  D · Edit wording opens the area's events — each its name, "Who · …" and its two messages with Edit.
//  E · Your clients: the messages with Email · WhatsApp and Edit wording (its drawer: the message's email and WhatsApp); no Who column, no fold.
//  F · The closed-lead rule sits under the team table.
//  G · A Designer reads it: every switch disabled, See wording opens the drawer, no Edit.
//  H · Urban Home Design (its stored Reminders only) reads the same rows; the phone stacks each row with its labels; nothing scrolls sideways at 320.
// (the same day, his "rest are all fine" — REG-7453…7460) I · each row says what is in it and the rows follow the journey; the area's name opens
//      its events and Edit wording rests for the pointer at a desk; the drawer is a list (an event a line, its messages one press away); an
//      area's switch offers Undo; WhatsApp on while members have no mobile says so; the closed-lead rule has its tip; Your clients sits under
//      its captions; Sent messages shows its latest five at rest.
// Usage: NODE_PATH=<repo>/node_modules node verify-nt1.cjs <port> <scratch.db> [shotDir] — never local.db. Everything written is put back.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-nt1.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = process.env.BASE || `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1300) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms)
  for (const t of ['Got it', 'Not now']) { const b = page.getByRole('button', { name: t, exact: true }); if (await b.count()) await b.first().click().catch(() => {}) } }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const sqlite = (q, db = DB) => require('child_process').execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${q.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim()
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
const NARROW = { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }
const DESK = { viewport: { width: 1440, height: 1024 } }
const PAGE = '/settings?section=notifications'
/* the areas' membership is the rule under test (lib/notifications/areas.ts) */
const LEADS = ['new_lead', 'assigned', 'untouched', 'stage_changed', 'question_answered', 'meeting_answered', 'hangout_registered', 'hangout_meeting_assigned', 'render_feedback', 'layout_viewed']
const RULES_KEY = 'notification_rules'
const storedRules = () => { const v = sqlite(`select value from settings where key = '${RULES_KEY}'`); return v ? JSON.parse(v) : null }

;(async () => {
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }))   // Playwright's own Chromium, else the Mac's Chrome
  const errs = []
  const ctx = async (o = {}, uh = false) => {
    const c = await browser.newContext({ reducedMotion: 'reduce', ...o })
    if (uh) await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return { c, p }
  }
  const before = sqlite(`select value from settings where key = '${RULES_KEY}'`)   // put back at the end (the demo has none)
  const you0 = sqlite('select id from members where is_you = 1')
  const sw = (page, row, ch) => page.locator(`[data-testid="area-${row}"]`).getByRole('switch', { name: new RegExp(`— ${ch}$`) })
  const press = async (s) => { await s.locator('xpath=ancestor::label[1]').click() }

  await step('A · B · F — the page as 1.0 draws it, Demo Studio at 1440', async () => {
    const { c, p } = await ctx(DESK)
    await go(p, PAGE, 1800)
    const rows = await p.$$eval('[data-testid^="area-"][role="row"]', (els) => els.map((e) => ({ key: e.getAttribute('data-testid').slice(5), name: e.querySelector('[role="cell"] button')?.textContent?.trim() })))
    ok(rows.length >= 10 && rows[0].key === 'reminders' && rows[0].name === 'Reminders', 'one row per area, Reminders first', JSON.stringify(rows.slice(0, 3)))
    const heads = await p.$$eval('[data-testid="notification-channels"] [role="columnheader"]', (els) => els.map((e) => e.textContent.trim()))
    ok(heads.slice(0, 4).join('|') === 'Area|In app|Email|WhatsApp' && !heads.includes('Who'), 'columns: Area · In app · Email · WhatsApp — no Who', heads.join('|'))
    ok(await p.locator('[data-testid^="event-"]').count() === 0, 'no single-event rows')
    ok(await p.locator('[data-testid="notification-reach"]').count() === 0, 'no What reaches email and WhatsApp cards')
    ok(await p.locator('[data-testid^="message-"]').count() === 0 && await p.getByText('Message wording', { exact: true }).count() === 0, 'no Message wording card')
    ok(await p.getByText('Follow-ups', { exact: true }).count() === 0 && await p.locator('[data-testid="untouched-pointer"]').count() === 0, 'no Follow-ups head or pointer')
    ok(await p.locator('[data-testid="stop-when-closed"]').count() === 1 && await p.locator('[data-testid="stop-when-closed-tip"]').count() === 1, 'the closed-lead rule under the team table, with its tip')
    /* I — what is in each row, the journey's order, the resting verb, the warning, the short log */
    ok(rows.slice(0, 4).map((r) => r.key).join('|') === 'reminders|leads|quotes|projects', 'the rows follow the journey', rows.map((r) => r.key).join('|'))
    const helps = await p.$$eval('[data-testid^="area-"][role="row"]', (els) => els.map((e) => e.querySelectorAll('[role="cell"]')[0].querySelectorAll('span span').length >= 1 && e.querySelectorAll('[role="cell"]')[0].innerText.split('\n').filter(Boolean).length))
    ok(helps.every((n) => n === 2), 'every row: its name over what is in it', helps.join(','))
    await p.mouse.move(700, 5)
    /* (REG-7461, a deliberate change the same day) the verb is always in sight: grey at rest, the action's purple under the pointer */
    const look = () => p.locator('[data-testid="wording-leads"]').evaluate((b) => { const cs = getComputedStyle(b); const c = cs.color.match(/[\d.]+/g).map(Number); return { seen: getComputedStyle(b.closest('[role="cell"]')).opacity === '1' && cs.visibility === 'visible', grey: Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 12 } })
    const rest = await look()
    await p.locator('[data-testid="area-leads"]').hover(); await p.waitForTimeout(350)
    const shown = await look()
    ok(rest.seen && rest.grey && shown.seen && !shown.grey, 'Edit wording is in sight at rest, grey — and purple under the pointer', JSON.stringify({ rest, shown }))
    const noMobile = Number(sqlite("select count(*) from members where is_active = 1 and coalesce(trim(phone), '') = ''"))
    const anyWa = (await Promise.all(rows.map((r) => sw(p, r.key, 'WhatsApp').isChecked()))).some(Boolean)
    ok((await p.locator('[data-testid="whatsapp-no-mobile"]').count() === 1) === (noMobile > 0 && anyWa), 'WhatsApp on with members who have no mobile number says so — and only then', `${noMobile} without, WhatsApp on: ${anyWa}`)
    const sentRows = await p.locator('[data-testid="notification-sent"] [role="row"]').count()
    ok(sentRows <= 6, 'Sent messages: the latest five at rest', String(sentRows - 1))
    ok(await p.locator('[data-testid="events-personal-link"]').count() === 0, 'one door to Your profile (the module line)')
    const order = await p.$$eval('[data-testid="settings-notifications"] [data-testid="notification-channels"], [data-testid="settings-notifications"] [data-testid="client-messages"], [data-testid="settings-notifications"] [data-testid="notification-sent"]', (els) => els.map((e) => e.getAttribute('data-testid')))
    ok(order.join('|') === 'notification-channels|client-messages|notification-sent', 'Your team · Your clients · Sent messages', order.join('|'))
    const locked = await p.locator('[data-testid="whatsapp-locked"]').count() > 0
    /* B — the quiet start: In app on every row; Email (and WhatsApp unless the plan locks it) on the Reminders row alone */
    let quiet = true; const off = []
    for (const r of rows) {
      const inApp = await sw(p, r.key, 'In app').isChecked(), email = await sw(p, r.key, 'Email').isChecked(), wa = await sw(p, r.key, 'WhatsApp').isChecked()
      const want = r.key === 'reminders'
      if (!inApp || email !== want || (!locked && wa !== want) || (locked && wa)) { quiet = false; off.push(`${r.key}:${+inApp}${+email}${+wa}`) }
    }
    ok(quiet, `the quiet start — Email${locked ? '' : ' and WhatsApp'} on the Reminders row alone, In app everywhere`, off.join(' '))
    await shot(p, 'desk-demo', { fullPage: true })
    await c.close()
  })

  await step('C — a row\'s switch sets every event in its area', async () => {
    const { c, p } = await ctx(DESK)
    await go(p, PAGE, 1800)
    await press(sw(p, 'leads', 'Email')); await settle(p, 1200)
    let r = storedRules()
    ok(r && LEADS.every((k) => r.channels[k]?.email === true), 'Leads: Email on → every Leads event emails', r ? LEADS.filter((k) => !r.channels[k]?.email).join(',') : 'no rules stored')
    ok(r && r.channels.task_due_soon?.email === true && r.channels.quote_approval?.email === false, 'other areas untouched')
    await shot(p, 'desk-leads-email-on', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
    await p.getByRole('button', { name: 'Undo', exact: true }).click(); await settle(p, 1200)
    r = storedRules()
    ok(r && LEADS.every((k) => r.channels[k]?.email === false) && !(await sw(p, 'leads', 'Email').isChecked()), 'Undo puts every one back')
    await c.close()
  })

  await step('D — Edit wording lists the area\'s events', async () => {
    const { c, p } = await ctx(DESK)
    await go(p, PAGE, 1800)
    await p.locator('[data-testid="area-door-leads"]').click(); await settle(p, 600)   // the area's name is the door
    const evs = await p.locator('[data-testid^="wording-event-"]').count()
    ok(evs === LEADS.length, `the drawer holds the area's ${LEADS.length} events`, String(evs))
    const who = await p.locator('[data-testid="wording-event-new_lead"]').innerText()
    ok(/Who · /.test(who) && await p.locator('[data-testid^="wording-message-"]').count() === 0, 'a list: each event its name and who, no message at rest', who.split('\n').slice(0, 2).join(' / '))
    await p.locator('[data-testid="wording-open-new_lead"]').click(); await settle(p, 300)
    ok(await p.locator('[data-testid="wording-message-new_lead-whatsapp"]').count() === 1 && await p.locator('[data-testid="wording-message-new_lead-email"]').count() === 1 && await p.locator('[data-testid^="wording-message-"]').count() === 2, 'a press opens that event\'s WhatsApp and Email')
    ok(await p.locator('[data-testid="notification-wording"]').getByRole('button', { name: 'Edit', exact: true }).count() === 2 && !/· off/.test(await p.locator('[data-testid="notification-wording"]').innerText()), 'each with its Edit, and no "off" marks')
    await shot(p, 'desk-leads-wording')
    await p.locator('[data-testid="notification-wording"]').getByRole('button', { name: 'Edit', exact: true }).first().click(); await settle(p, 500)
    ok(await p.getByRole('dialog').filter({ hasText: 'Insert a field' }).count() === 1, 'Edit opens the message dialog over the drawer')
    await c.close()
  })

  await step('E — Your clients, compact', async () => {
    const { c, p } = await ctx(DESK)
    await go(p, PAGE, 1800)
    const card = p.locator('[data-testid="client-messages"]')
    await card.scrollIntoViewIfNeeded()
    const heads = await card.locator('[role="columnheader"]').allInnerTexts()
    ok(!heads.map((h) => h.trim().toLowerCase()).includes('who') && heads[0].trim().toLowerCase() === 'message', 'columns: Message · Email · WhatsApp — no Who', heads.join('|'))   // the heads print in capitals (the card table's caption)
    ok(await p.locator('[data-testid="client-words-fold"]').count() === 0, 'no words fold')
    const groups = await card.locator('[data-testid="client-group"]').allInnerTexts()
    ok(groups.length >= 3 && groups[0].trim() === 'Payments', 'the messages sit under their captions', groups.join('|'))
    const rows = await card.locator('[data-testid^="client-event-"]').count()
    ok(rows >= 10 && await card.locator('[data-testid^="client-wording-"]').count() === rows, 'every message has its Edit wording', String(rows))
    await shot(p, 'desk-clients', { fullPage: false })
    await card.locator('[data-testid^="client-wording-"]').first().click(); await settle(p, 600)
    ok(await p.locator('[data-testid="client-wording"] [data-testid$="-email"]').count() === 1 && await p.locator('[data-testid="client-wording"] [data-testid$="-whatsapp"]').count() === 1, 'its drawer: the email and the WhatsApp')
    await shot(p, 'desk-client-wording')
    await c.close()
  })

  await step('G — a Designer reads it', async () => {
    const designer = sqlite("select id from members where role = 'Designer' and is_active = 1 order by name limit 1")
    sqlite(`update members set is_you = (id = '${designer}')`)
    try {
      const { c, p } = await ctx(DESK)
      await go(p, PAGE, 1800)
      const all = await p.locator('[data-testid="notification-channels"] [role="switch"]').count()
      const enabled = await p.locator('[data-testid="notification-channels"] [role="switch"]:not([disabled])').count()
      ok(all > 0 && enabled === 0, 'every team switch disabled', `${enabled} of ${all} enabled`)
      ok(await p.locator('[data-testid="wording-reminders"]').innerText() === 'See wording', 'the verb reads See wording')
      await p.locator('[data-testid="area-door-reminders"]').click(); await settle(p, 600)
      await p.locator('[data-testid^="wording-open-"]').first().click(); await settle(p, 300)
      ok(await p.locator('[data-testid^="wording-message-"]').count() === 2 && await p.locator('[data-testid="notification-wording"]').getByRole('button', { name: 'Edit', exact: true }).count() === 0, 'the drawer opens, its messages with no Edit')
      await shot(p, 'desk-designer')
      await c.close()
    } finally { sqlite(`update members set is_you = (id = '${you0}')`) }
  })

  await step('H — Urban Home Design, the phone, 320', async () => {
    if (fs.existsSync(`${DB}.studios/urban-home.db`)) {
      const { c, p } = await ctx(DESK, true)
      await go(p, PAGE, 1800)
      const rem = await sw(p, 'reminders', 'Email').isChecked(), leads = await sw(p, 'leads', 'Email').isChecked()
      ok(rem && !leads && await p.locator('[data-testid^="area-"]').count() >= 10, 'Urban Home: the same rows, its Reminders only on Email')
      await shot(p, 'desk-uh', { fullPage: true })
      await c.close()
    }
    const { c, p } = await ctx(PHONE)
    await go(p, PAGE, 1800)
    const row = p.locator('[data-testid="area-leads"]')
    await row.scrollIntoViewIfNeeded()
    const labels = await row.locator('[data-label]').evaluateAll((els) => els.map((e) => getComputedStyle(e, '::before').content))
    ok(labels.length === 3 && labels.every((l) => /In app|Email|WhatsApp/.test(l)), 'a phone stacks the row, each switch labelled', labels.join(' '))
    ok(await p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), '390: nothing scrolls sideways')
    await shot(p, 'phone-team', { fullPage: true })
    ok(await p.locator('[data-testid="wording-reminders"]').evaluate((b) => { const c = getComputedStyle(b).color.match(/[\d.]+/g).map(Number); return Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) > 60 }), 'under a finger Edit wording stays purple')
    await p.locator('[data-testid="wording-reminders"]').click(); await settle(p, 700)
    await shot(p, 'phone-reminders-wording')
    await c.close()
    const n = await ctx(NARROW)
    await go(n.p, PAGE, 1800)
    ok(await n.p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), '320: nothing scrolls sideways')
    await n.c.close()
  })

  /* put back what was written */
  if (before) sqlite(`update settings set value = '${before.replace(/'/g, "''")}' where key = '${RULES_KEY}'`)
  else sqlite(`delete from settings where key = '${RULES_KEY}'`)
  ok(sqlite(`select coalesce(value, '') from settings where key = '${RULES_KEY}'`) === (before || ''), 'the rules are as found')
  ok(errs.length === 0, 'no page errors', errs.slice(0, 3).join(' · '))
  await browser.close()
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
