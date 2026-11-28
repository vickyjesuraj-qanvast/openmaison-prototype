// Round 6 (2026-11-22) · lane A — Settings › Studio notifications: **What reaches email and WhatsApp** (Urban Home U-40 · U-41, question 6;
// the Analysis tab's screen 8). Vicky: "go with your recommendations". Each block asserts its rule, by real presses and the stored rules:
//  0  the pure rules (r6a-pure.mts): the reminders, the presets, the choice read from the switches, the stored field, the words
//  1  1440 as Dane (Owner): the choice sits in the Events and channels card over its table — three house choice cards in order, the studio's
//     current one checked (the demo never chose → What OpenMaison suggests); the pending pass's "Use the quieter defaults" button is gone
//  2  Reminders only: the switches follow at once (new_lead's email / WhatsApp off, task_due_soon's on, an On Hold date on), In app untouched,
//     the snackbar "Reminders only — n switches changed" with Undo; Undo puts every switch and the choice back
//  3  a hand switch on an email → Your own choice ("… · now Your own choice"), its caption counts where it differs from what OpenMaison suggests
//  4  What OpenMaison suggests → the defaults' email and WhatsApp (13 on WhatsApp), the count leaves; Your own choice on those same switches holds
//     after a reload
//  5  as Germaine (Designer): the choice reads only (disabled), a press changes nothing; the server refuses her save in the rule's words
//  6  390 and 768 with touch: the three cards stack full width, no sideways scroll; the ghost draws the choice
//  7  ⌘K finds Studio notifications by "reminders only", "WhatsApp", "email alerts"
//  8  a new studio (made through createStudio by the sign-up) starts on Reminders only
// Run against `next start` on a scratch copy of the demo DB — never local.db. It writes the studio's notification rules and who "you" are, and
// makes one studio beside the scratch DB; all are put back in `finally` (the demo's rules exactly as found).
// Usage: NODE_PATH=<repo>/node_modules node verify-r6a.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-r6a.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots-r6a')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const REPO = path.resolve(__dirname, '../../..')
const HOME = `${path.resolve(DB)}.studios`   // where the server keeps the studios started on it
/* (the consistency round 2026-11-25, a deliberate change) the regression's base carries Urban Home Design beside it now (run.cjs copies
   `<db>.studios/`): the studio THIS probe makes is the .db that wasn't there at the start, and only what it made goes at the end */
const FOUND = (() => { try { return fs.readdirSync(HOME) } catch { return [] } })()
const PERSONAS = ['urban-home.db']
const newDbs = () => (fs.existsSync(HOME) ? fs.readdirSync(HOME).filter((f) => /\.db$/.test(f) && !FOUND.includes(f)) : [])
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (file, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${file}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const sql = (q) => sqlOn(DB, q)
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more).slice(0, 300)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (p, ms = 600) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
const go = async (p, url, ms = 1000) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, ms) }
const shot = (p, name, o = {}) => p.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const snack = async (p) => (await p.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 9000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }
const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
const youAre = (id) => sql(`update members set is_you = case when id = '${id}' then 1 else 0 end`)
const parse = (v) => { try { return JSON.parse(v) } catch { return null } }
const rules = () => parse(one(`select value from settings where key = 'notification_rules'`))

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}

/* the page's handles */
const group = (p) => p.locator('[data-testid="notification-reach"]')
const card = (p, k) => p.locator(`[data-testid="${k === 'suggested' ? 'notifications-quieter' : `notification-reach-${k}`}"]`)
const checked = async (p) => { for (const k of ['reminders', 'suggested', 'own']) if ((await card(p, k).getAttribute('aria-checked').catch(() => null)) === 'true') return k; return null }
const switchOn = (p, label) => p.locator(`input[aria-label="${label}"]`).first().evaluate((el) => el.checked).catch(() => null)
const REMINDERS = ['task_due_soon', 'task_due', 'hold_due', 'project_hold_due']
const IN_APP_ONLY = ['upgrade_offer']

;(async () => {
  await step('0 · the pure rules (r6a-pure.mts)', async () => {
    let out = ''
    try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/round6-2026-11-22/r6a-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
    const m = /(\d+) passed · (\d+) failed/.exec(out)
    ok(!!m && m[2] === '0' && Number(m[1]) >= 25, `the pure rules hold (${m ? `${m[1]} passed · ${m[2]} failed` : 'no tally'})`, out.split('\n').filter((l) => l.includes('✗')).join(' | '))
  })

  if (FOUND.some((f) => f.endsWith('.db') && !PERSONAS.includes(f))) { console.log(`  ✗ ${HOME} already holds studios — start from a clean scratch copy`); process.exit(1) }   // (the consistency round 2026-11-25, a deliberate change) a persona's copy isn't a leftover
  const KEEP = { you: one(`select id from members where is_you = 1`) || 'dane', rules: one(`select value from settings where key = 'notification_rules'`), undo: one(`select value from settings where key = 'notification_rules_undo'`) }
  const putRules = (key, v) => (v ? sql(`insert into settings (key, value, updated_at) values ('${key}', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`) : sql(`delete from settings where key = '${key}'`))
  const b = await chromium.launch()
  const errors = []
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e.message || e).slice(0, 200)}`)); return p }
  let studioMade = false
  try {
    youAre('dane')
    putRules('notification_rules', null); putRules('notification_rules_undo', null)   // the demo's base: a studio that never chose
    const D = await b.newContext({ viewport: { width: 1440, height: 1024 } })
    const d = await page(D, 'desk')

    await step('1 · 1440 as Dane — the choice over the events table, the current one checked', async () => {
      await go(d, '/settings?section=notifications', 1500)
      ok(await group(d).count() === 1, 'What reaches email and WhatsApp is on the page')
      ok(await d.locator('[data-testid="notification-channels"] [data-testid="notification-reach"]').count() === 1, '…inside the Events and channels card')
      const order = await d.evaluate(() => { const g = document.querySelector('[data-testid="notification-reach"]'), t = document.querySelector('[data-testid="notification-channels"] [role="table"]'); return !!g && !!t && !!(g.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) })
      ok(order, '…above the events table it sets')
      ok((await group(d).innerText()).startsWith('What reaches email and WhatsApp'), 'its label: “What reaches email and WhatsApp”')
      /* each card's words — its title and its caption (the radio glyph's ligature name left out) */
      const radios = await group(d).locator('[role="radiogroup"] [role="radio"]').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('[class*="__title"], [class*="__help"]')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).join(' ')))
      ok(radios.length === 3 && /^Reminders only/.test(radios[0]) && /^What OpenMaison suggests/.test(radios[1]) && /^Your own choice/.test(radios[2]), 'three house choice cards in a radio group, in order', radios)
      ok(/A to-do coming due or overdue, and an On hold date\. Everything else stays in the bell\./.test(radios[0] ?? ''), 'Reminders only: “A to-do coming due or overdue, and an On hold date. Everything else stays in the bell.”', radios[0])   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: "On hold"
      ok(/Things addressed to one person by email, and the 13 events below on WhatsApp\./.test(radios[1] ?? ''), 'What OpenMaison suggests: “Things addressed to one person by email, and the 13 events below on WhatsApp.”', radios[1])
      ok(/Switch each event below\.$/.test(radios[2] ?? ''), 'Your own choice: “Switch each event below.”', radios[2])
      ok(await checked(d) === 'suggested', 'the demo never chose — its switches are the defaults → What OpenMaison suggests is checked')
      ok(await d.getByRole('button', { name: 'Use the quieter defaults' }).count() === 0 && await d.locator('[data-testid="notifications-differ"]').count() === 0, 'the pending pass’s button and line are now the choice (none in the head)')
      ok(await d.locator('[data-testid="notification-channels"] button[class*="__card"][data-selected]').count() === 1, 'one card marked as the choice (the house selected stroke)')
      await shot(d, '1-choice-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
    })

    let inApp0 = null
    await step('2 · Reminders only — the switches follow, In app untouched, Undo puts them back', async () => {
      inApp0 = await d.evaluate(() => Object.fromEntries([...document.querySelectorAll('input[aria-label$=" — In app"]')].map((i) => [i.getAttribute('aria-label'), i.checked])))
      ok(await switchOn(d, 'A new lead arrives — WhatsApp') === true, 'before: a new lead goes by WhatsApp (the defaults)')
      await card(d, 'reminders').click()
      ok(await checked(d) === 'reminders', 'Reminders only is checked at once')
      const s1 = await until(() => snack(d), (t) => /Reminders only — \d+ switches changed/.test(t))
      ok(/Reminders only — \d+ switches changed/.test(s1) && /Undo/.test(s1), 'the snackbar: “Reminders only — n switches changed”, with Undo', s1)
      const r = await until(() => Promise.resolve(rules()), (v) => v?.reach === 'reminders')
      ok(r?.reach === 'reminders', 'the choice is kept with the rules (reach: reminders)')
      const ev = Object.keys(r?.channels ?? {})
      const wrong = ev.filter((k) => !IN_APP_ONLY.includes(k) && ((r.channels[k].email !== REMINDERS.includes(k)) || (r.channels[k].whatsapp !== REMINDERS.includes(k))))
      ok(ev.length > 90 && wrong.length === 0, `email and WhatsApp on for the reminders alone (${ev.length} events)`, wrong)
      ok(r?.channels?.new_lead?.email === false && r?.channels?.new_lead?.whatsapp === false && r?.channels?.task_due_soon?.whatsapp === true && r?.channels?.task_due_soon?.email === true && r?.channels?.hold_due?.whatsapp === true, 'spot-check: new_lead off, task_due_soon on, hold_due on')
      ok(ev.every((k) => r.channels[k].in_app === true), 'In app untouched (every event still in the bell)')
      ok(await switchOn(d, 'A new lead arrives — WhatsApp') === false && await switchOn(d, 'A new lead arrives — Email') === false, 'the table follows: a new lead’s Email and WhatsApp switches off')
      ok(await switchOn(d, 'A task comes due — WhatsApp') === true && await switchOn(d, 'A task comes due — Email') === true && await switchOn(d, 'An On hold date is reached — Email') === true, '…a to-do coming due and an On Hold date on')   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: "On hold"
      const inApp1 = await d.evaluate(() => Object.fromEntries([...document.querySelectorAll('input[aria-label$=" — In app"]')].map((i) => [i.getAttribute('aria-label'), i.checked])))
      ok(JSON.stringify(inApp1) === JSON.stringify(inApp0), 'every In app switch on the page as it was')
      await shot(d, '2-reminders-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
      await d.getByRole('button', { name: 'Undo' }).last().click()
      const s2 = await until(() => snack(d), (t) => /back as they were/.test(t))
      ok(/Your notification rules are back as they were/.test(s2), 'Undo: “Your notification rules are back as they were”', s2)
      const back = await until(() => Promise.resolve(rules()), (v) => v && v.reach === undefined && v.channels?.new_lead?.whatsapp === true)
      ok(back && back.reach === undefined && back.channels.new_lead.whatsapp === true && back.channels.assigned.email === true && back.channels.task_due.whatsapp === false, '…every switch and the choice as they were (nothing kept as a choice — read from the switches again)')
      ok(!one(`select key from settings where key = 'notification_rules_undo'`), '…and the kept copy is spent')
      await settle(d, 300)
      ok(await checked(d) === 'suggested' && await switchOn(d, 'A new lead arrives — WhatsApp') === true, '…the page reads What OpenMaison suggests again, the switches with it')
    })

    await step('3 · a hand switch on an email → Your own choice, with its count', async () => {
      await card(d, 'reminders').click()
      await until(() => Promise.resolve(rules()), (v) => v?.reach === 'reminders')
      await settle(d, 400)
      await d.locator('label').filter({ has: d.locator('input[aria-label="A new lead arrives — Email"]') }).first().click({ force: true })
      const s = await until(() => snack(d), (t) => /A new lead arrives: Email on/.test(t))
      ok(/A new lead arrives: Email on · now Your own choice/.test(s), 'the switch’s snackbar says where the choice went: “… · now Your own choice”', s)
      const r = await until(() => Promise.resolve(rules()), (v) => v?.reach === 'own')
      ok(r?.reach === 'own' && r.channels.new_lead.email === true, 'kept: reach own, the switch on')
      ok(await checked(d) === 'own', 'Your own choice is checked')
      const n = Number(/in (\d+) places?/.exec(await d.locator('[data-testid="notifications-differ"]').innerText().catch(() => ''))?.[1] ?? NaN)
      ok(Number.isFinite(n) && n > 1, `Your own choice’s caption: “Switch each event below · differs from what OpenMaison suggests in ${n} places”`)
      await shot(d, '3-own-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
    })

    await step('4 · What OpenMaison suggests → the defaults; Your own choice on those switches holds', async () => {
      await card(d, 'suggested').click()
      const s = await until(() => snack(d), (t) => /What OpenMaison suggests — \d+ switch(es)? changed/.test(t))
      ok(/What OpenMaison suggests — \d+ switch(es)? changed/.test(s) && /Undo/.test(s), 'the snackbar: “What OpenMaison suggests — n switches changed”, with Undo (the pending pass’s press)', s)
      const r = await until(() => Promise.resolve(rules()), (v) => v?.reach === 'suggested')
      const wa = Object.values(r?.channels ?? {}).filter((c) => c.whatsapp).length
      ok(r?.reach === 'suggested' && wa === 13 && r.channels.new_lead.email === false && r.channels.new_lead.whatsapp === true && r.channels.assigned.email === true, `the defaults’ email and WhatsApp (${wa} on WhatsApp, a lead given to you by email)`)
      await settle(d, 300)
      ok(await checked(d) === 'suggested' && await d.locator('[data-testid="notifications-differ"]').count() === 0, 'checked, and the count leaves')
      await card(d, 'own').click()
      const s2 = await until(() => snack(d), (t) => /Your own choice — switch each event below/.test(t))
      ok(/Your own choice — switch each event below/.test(s2) && /Undo/.test(s2), 'Your own choice: “Your own choice — switch each event below”, with Undo', s2)
      const r2 = await until(() => Promise.resolve(rules()), (v) => v?.reach === 'own')
      ok(r2?.reach === 'own' && Object.values(r2.channels).filter((c) => c.whatsapp).length === 13, '…the switches left as they are (still the defaults’)')
      await go(d, '/settings?section=notifications', 1200)
      ok(await checked(d) === 'own', 'after a reload, Your own choice on switches that equal a preset still holds')
    })

    await step('5 · as Germaine (Designer) — the choice reads only; the server refuses her save', async () => {
      const before = one(`select value from settings where key = 'notification_rules'`)
      youAre('germaine')
      const G = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const g = await page(G, 'germaine')
      await go(g, '/settings?section=notifications', 1500)
      ok(await group(g).count() === 1 && await checked(g) === 'own', 'she sees the studio’s choice (Your own choice)')
      const dis = await group(g).locator('[role="radio"]').evaluateAll((els) => els.map((e) => e.matches(':disabled')))
      ok(dis.length === 3 && dis.every(Boolean), 'all three read only (disabled — the read-only look)', dis)
      await card(g, 'reminders').click({ force: true }).catch(() => {})
      await settle(g, 600)
      ok(await checked(g) === 'own' && one(`select value from settings where key = 'notification_rules'`) === before, '…a press changes nothing')
      await shot(g, '5-germaine-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
      const r = await call('app/notifications/actions.ts', 'setNotificationReach', '/settings', ['reminders'])
      ok(!r.missing && /Only Owners and Admins change the studio’s notifications/.test(r.value), 'the server refuses her save in the rule’s words', r.value.slice(0, 200))
      const q = await call('app/notifications/actions.ts', 'applyQuieterDefaults', '/settings', [])
      ok(!q.missing && /Only Owners and Admins change the studio’s notifications/.test(q.value), '…the old press too', q.value.slice(0, 200))
      ok(one(`select value from settings where key = 'notification_rules'`) === before, '…and the rules stay as the studio saved them')
      await G.close()
      youAre('dane')
    })

    await step('6 · 390 and 768 with touch — the cards stack full width, no sideways scroll; the ghost draws the choice', async () => {
      for (const [w, h, tag] of [[390, 844, 'phone'], [768, 1024, 'tablet']]) {
        const C = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await page(C, tag)
        await go(p, '/settings?section=notifications', 1500)
        const boxes = await group(p).locator('[role="radio"]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width) } }))
        const gw = await group(p).evaluate((e) => Math.round(e.getBoundingClientRect().width))
        ok(boxes.length === 3 && boxes.every((bx) => Math.abs(bx.w - gw) <= 2 && bx.x === boxes[0].x) && boxes[0].y < boxes[1].y && boxes[1].y < boxes[2].y, `at ${w}: the three cards stack, each the group’s width (${gw})`, boxes)
        ok(await sideways(p) <= 1, `at ${w}: no sideways scroll`)
        await group(p).scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(300)
        await shot(p, `6-choice-${w}`)
        await C.close()
      }
      /* the ghost: the route's loader and the page's reveal draw the settings ghost — its words read from lib/settings/copy.ts */
      const src = fs.readFileSync(path.join(REPO, 'app/settings/settings-ghost.tsx'), 'utf8')
      ok(/REACH_WORDS\.title/.test(src) && /reachOptions\(SUGGESTED_WHATSAPP\)/.test(src), 'the Settings ghost draws the choice in the page’s own words')
      /* the route's loader as first painted: the streamed HTML with its scripts removed, so the Suspense fallback stays (ghosts-same's way) */
      const C = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await C.newPage()
      const url = BASE + '/settings?section=notifications'
      await p.route((u) => u.href === url, async (route) => {
        const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, '')
        await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } })
      })
      await p.goto(url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(800)
      const ghostText = await p.evaluate(() => document.querySelector('[aria-label="Loading settings"]')?.textContent ?? '')
      ok(/What reaches email and WhatsApp/.test(ghostText) && /Reminders only/.test(ghostText) && /What OpenMaison suggests/.test(ghostText) && /Your own choice/.test(ghostText), 'the loader’s ghost says the choice’s words', ghostText.slice(0, 160))
      await shot(p, '6-ghost-1440')
      await C.close()
    })

    await step('7 · ⌘K finds Studio notifications by “reminders only”, “WhatsApp”, “email alerts”', async () => {
      for (const q of ['reminders only', 'WhatsApp', 'email alerts']) {
        await go(d, '/leads', 800)
        await d.keyboard.press('Meta+k'); await d.waitForTimeout(500)
        await d.keyboard.type(q); await d.waitForTimeout(1200)
        const hits = await d.locator('[role="dialog"] [role="option"], [role="dialog"] li a, [role="listbox"] [role="option"]').allInnerTexts().catch(() => [])
        ok(hits.some((h) => /Studio notifications/.test(h)), `“${q}” → Studio notifications`, hits.slice(0, 6))
        await d.keyboard.press('Escape'); await d.waitForTimeout(300)
      }
    })

    // (the studio knobs 2026-11-27, a deliberate change) call 5: a new studio starts like Demo Studio — no stored rules, "What OpenMaison suggests"
    // (REG-7011 reverses REG-5907 for the standard; Urban Home Design keeps Reminders only through its own stored rules)
    await step('8 · a new studio starts on What OpenMaison suggests, as Demo Studio (createStudio, through the sign-up)', async () => {
      const C = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      await C.addCookies([{ name: 'om_seen', value: 'out', url: BASE }])   // a browser that signed out — sign-up shows
      const p = await page(C, 'sign-up')
      await go(p, '/sign-up', 600)
      await p.locator('[data-testid="sign-up-kind"][data-kind="studio"] button').click(); await p.getByTestId('sign-up-continue').click(); await settle(p, 500)
      for (const [label, v] of [['Studio name', 'Probe Reach Interiors'], ['Your name', 'Probe Owner'], ['Mobile number', '90004455']]) { const f = p.getByLabel(label, { exact: true }); await f.fill(''); await f.fill(v) }
      await p.getByTestId('sign-up-send').click(); await settle(p, 1200)
      await p.getByTestId('sign-up-digit').first().click(); await p.keyboard.type('123456'); await settle(p, 200)
      await p.getByTestId('sign-up-go').click()
      await p.waitForURL((u) => !/\/sign-up/.test(String(u)), { timeout: 20000 }).catch(() => {})
      await settle(p, 1500)
      const made = newDbs()   // (the consistency round 2026-11-25, a deliberate change) the one this run made, never the persona beside the base
      studioMade = made.length > 0
      ok(made.length === 1, `the studio is made in a database of its own (${made.join(', ') || 'none'})`)
      if (made[0]) {
        const stored = sqlOn(path.join(HOME, made[0]), `select count(*) from settings where key in ('notification_rules', 'knobs')`)
        ok(stored === '0', 'its first records: no notification rules and no knobs stored — OpenMaison’s standard (the studio knobs 2026-11-27, a deliberate change)', stored)
      }
      await go(p, '/settings?section=notifications', 1500)
      const dlg = p.getByRole('dialog').filter({ hasText: /^Welcome,/ }); if (await dlg.count()) { await dlg.getByRole('button', { name: 'Not now' }).click().catch(() => {}); await settle(p, 400) }
      ok(await checked(p) === 'suggested', 'its Settings › Studio notifications reads What OpenMaison suggests (the studio knobs 2026-11-27, a deliberate change)')
      ok(await switchOn(p, 'A task comes due — Email') === false, '…its switches with it: the suggested set sends a task coming due by WhatsApp, not email (the studio knobs 2026-11-27, a deliberate change)')   // (the studio knobs 2026-11-27, a deliberate change) the suggested set, whatever it holds for a new lead
      await shot(p, '8-new-studio-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
      await C.close()
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 5))
    await D.close()
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', String(e && e.message || e).split('\n')[0])
  } finally {
    /* the server back on the demo before the studio's file goes (a studio left open would answer every later probe) */
    if (studioMade || newDbs().length) {   // (the consistency round 2026-11-25, a deliberate change)
      try {
        const C = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const c = await C.newPage()
        await c.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await c.waitForTimeout(800)
        if ((await c.getByTestId('studio-name').innerText().catch(() => '')) !== 'Demo Studio') {
          const dlg = c.getByRole('dialog').filter({ hasText: /^Welcome,/ }); if (await dlg.count()) await dlg.getByRole('button', { name: 'Not now' }).click().catch(() => {})
          await c.getByTestId('studio-block').click(); await c.waitForTimeout(500)
          const m = c.locator('[role="menu"][aria-label="View as"]').first(); await m.waitFor({ timeout: 8000 }).catch(() => {})
          const f = m.getByTestId('demo-fold'); if (await f.count() && (await f.getAttribute('aria-expanded')) !== 'true') { await f.click(); await c.waitForTimeout(300) }
          await m.getByTestId('demo-studios').getByRole('menuitemradio').filter({ hasText: 'Demo Studio' }).click(); await c.waitForTimeout(2500)
        }
        ok((await c.getByTestId('studio-name').innerText().catch(() => '')) === 'Demo Studio' || (await c.goto(BASE + '/leads').then(() => c.getByTestId('studio-name').innerText()).catch(() => '')) === 'Demo Studio', 'the server is back on the demo studio')
        await C.close()
      } catch (e) { console.log('  ! could not switch the server back to the demo — restart it:', String(e).slice(0, 120)) }
      if (FOUND.length) { for (const f of fs.readdirSync(HOME)) if (!FOUND.includes(f)) fs.rmSync(path.join(HOME, f), { recursive: true, force: true }) } else fs.rmSync(HOME, { recursive: true, force: true })   // (the consistency round 2026-11-25, a deliberate change) only what this run made
    }
    putRules('notification_rules', KEEP.rules || null); putRules('notification_rules_undo', KEEP.undo || null)
    youAre(KEEP.you)
    ok(one(`select value from settings where key = 'notification_rules'`) === KEEP.rules && one(`select id from members where is_you = 1`) === KEEP.you, 'the demo’s rules and who you are put back as found')
    await b.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
