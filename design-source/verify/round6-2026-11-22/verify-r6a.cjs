// Round 6 (2026-11-22) · lane A — Settings › Studio notifications: **What reaches email and WhatsApp** (Urban Home U-40 · U-41, question 6;
// the Analysis tab's screen 8). Vicky: "go with your recommendations".
// (Studio notifications as 1.0 has it 2026-11-30, a deliberate change — REG-7443 · 7444 · 7446) the three cards left the page: it is 1.0's one
// row per area now, the Reminders row first, and OpenMaison's standard is the quiet start. What round 6 built that still holds is asserted here:
// the presets as the server keeps them (setNotificationReach · applyQuieterDefaults · undoNotificationReach), what the page reads from them,
// the Owners-and-Admins rule, ⌘K's words and a new studio's start. The page's own rows, drawers and phone are nt1's.
//  0  the pure rules (r6a-pure.mts): the reminders, the standard, the presets, the choice read from the switches, the stored field
//  1  1440 as Dane: no choice cards on the page; the demo never chose → the Reminders row alone on Email and WhatsApp
//  2  the presets' actions are no longer served (nothing on the page calls them); a preset's stored rules read true on the page
//  3  a hand switch on a row's Email → the stored choice is the studio's own
//  5  as Germaine (Designer): every switch reads only; the server refuses her crafted save
//  6  390 and 768 with touch: no sideways scroll; the loader's ghost draws Your team and its rows
//  7  ⌘K finds Studio notifications by "reminders only", "WhatsApp", "email alerts"
//  8  a new studio (made through createStudio by the sign-up) stores no rules and reads the quiet start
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

/* the page's handles (Studio notifications as 1.0 has it 2026-11-30, a deliberate change: the area rows, nt1's) */
const areaSwitch = (p, area, ch) => p.locator(`[data-testid="area-${area}"]`).getByRole('switch', { name: new RegExp(`— ${ch}$`) })
const areaOn = (p, area, ch) => areaSwitch(p, area, ch).isChecked().catch(() => null)
const REMINDERS = ['task_due_soon', 'task_due', 'hold_due', 'project_hold_due']
const IN_APP_ONLY = ['upgrade_offer']
const value = (r) => { try { return JSON.parse(r.value) } catch { return null } }

;(async () => {
  await step('0 · the pure rules (r6a-pure.mts)', async () => {
    let out = ''
    try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/round6-2026-11-22/r6a-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
    const m = /(\d+) passed · (\d+) failed/.exec(out)
    ok(!!m && m[2] === '0' && Number(m[1]) >= 20, `the pure rules hold (${m ? `${m[1]} passed · ${m[2]} failed` : 'no tally'})`, out.split('\n').filter((l) => l.includes('✗')).join(' | '))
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

    await step('1 · 1440 as Dane — no choice cards; the demo never chose → the quiet start', async () => {
      await go(d, '/settings?section=notifications', 1500)
      ok(await d.locator('[data-testid="notification-reach"], [data-testid="notifications-quieter"], [data-testid^="notification-reach-"]').count() === 0, 'What reaches email and WhatsApp left the page (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)')
      ok(await d.locator('[data-testid^="area-"][role="row"]').first().getAttribute('data-testid') === 'area-reminders', 'the rows begin with Reminders')
      ok(await areaOn(d, 'reminders', 'Email') === true && await areaOn(d, 'reminders', 'WhatsApp') === true && await areaOn(d, 'leads', 'Email') === false && await areaOn(d, 'leads', 'WhatsApp') === false, 'the quiet start: the Reminders row on Email and WhatsApp, Leads off')
      await shot(d, '1-rows-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
    })

    /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change) nothing on the page calls the presets now, so Next no longer serves their actions: a crafted call finds none (the functions stay in
       app/notifications/actions.ts for the port). What the page still owes a studio whose stored rules were a preset: it reads them true. */
    await step('2 · the presets — unreachable from outside; a preset’s stored rules read true on the page', async () => {
      for (const name of ['setNotificationReach', 'applyQuieterDefaults', 'undoNotificationReach']) {
        const r = await call('app/notifications/actions.ts', name, '/settings', [])
        ok(r.missing === true, `a crafted ${name} call finds no action`)
      }
      /* What OpenMaison suggests as a studio stored it in round 6 (13 on WhatsApp, a lead given to you by email) */
      const fresh = JSON.parse(one(`select value from settings where key = 'notification_rules'`) || 'null')
      const sugg = { ...(fresh ?? {}), reach: 'suggested', channels: { ...(fresh?.channels ?? {}), new_lead: { in_app: true, email: false, whatsapp: true }, assigned: { in_app: true, email: true, whatsapp: true }, untouched: { in_app: true, email: false, whatsapp: true } } }
      putRules('notification_rules', JSON.stringify(sugg))
      await go(d, '/settings?section=notifications', 1200)
      ok(await areaOn(d, 'leads', 'WhatsApp') === true && await areaOn(d, 'leads', 'Email') === true && await areaOn(d, 'quotes', 'WhatsApp') === false, 'the page reads it: the Leads row on WhatsApp and Email (a row is on while any of its events is), Quotes and contracts off')
      putRules('notification_rules', KEEP.rules || null)
    })

    await step('3 · a hand switch on a row → the studio’s own choice', async () => {
      await go(d, '/settings?section=notifications', 1200)
      const was = await areaOn(d, 'quotes', 'Email')
      await areaSwitch(d, 'quotes', 'Email').locator('xpath=ancestor::label[1]').click()
      const r = await until(() => Promise.resolve(rules()), (v) => v?.reach === 'own')
      ok(r?.reach === 'own' && r.channels.quote_approval.email === !was && r.channels.quote_signed.email === !was, 'kept: reach own, every Quotes and contracts event’s Email switched with the row')
    })

    await step('5 · as Germaine (Designer) — the switches read only; the server refuses her', async () => {
      const before = one(`select value from settings where key = 'notification_rules'`)
      youAre('germaine')
      const G = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const g = await page(G, 'germaine')
      await go(g, '/settings?section=notifications', 1500)
      const all = await g.locator('[data-testid="notification-channels"] [role="switch"]').count()
      const enabled = await g.locator('[data-testid="notification-channels"] [role="switch"]:not([disabled])').count()
      ok(all > 0 && enabled === 0, 'every switch reads only (disabled)', `${enabled} of ${all}`)
      await shot(g, '5-germaine-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
      /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change) the row's save is the one action left — a crafted call of it as her changes nothing */
      const r = await call('app/notifications/actions.ts', 'setNotificationRules', '/settings', [{ channels: { new_lead: { in_app: true, email: true, whatsapp: true } } }])
      ok(!r.missing, 'her crafted save reaches the server')
      ok(one(`select value from settings where key = 'notification_rules'`) === before, '…which refuses it: the rules stay as the studio saved them')
      await G.close()
      youAre('dane')
    })

    await step('6 · 390 and 768 with touch — no sideways scroll; the ghost draws Your team', async () => {
      for (const [w, h, tag] of [[390, 844, 'phone'], [768, 1024, 'tablet']]) {
        const C = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await page(C, tag)
        await go(p, '/settings?section=notifications', 1500)
        ok(await sideways(p) <= 1, `at ${w}: no sideways scroll`)
        await shot(p, `6-rows-${w}`)
        await C.close()
      }
      /* the route's loader as first painted: the streamed HTML with its scripts removed, so the Suspense fallback stays (ghosts-same's way) */
      const C = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await C.newPage()
      const url = BASE + '/settings?section=notifications'
      await p.route((u) => u.href === url, async (route) => {
        const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, '')
        await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } })
      })
      await p.goto(url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(800)
      const ghostText = await p.evaluate(() => document.querySelector('[aria-label="Loading settings"]')?.textContent ?? '')
      ok(/Your team/.test(ghostText) && /Reminders/.test(ghostText) && /Stop reminders when a lead closes/.test(ghostText) && !/What reaches email and WhatsApp/.test(ghostText), 'the loader’s ghost draws Your team and its rows (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)', ghostText.slice(0, 160))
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
    // (Studio notifications as 1.0 has it 2026-11-30, a deliberate change) REG-7444: what no rules read is the quiet start now
    await step('8 · a new studio stores no rules and reads the quiet start, as Demo Studio (createStudio, through the sign-up)', async () => {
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
      ok(await areaOn(p, 'reminders', 'Email') === true && await areaOn(p, 'leads', 'WhatsApp') === false && await areaOn(p, 'quotes', 'Email') === false, 'its Settings › Studio notifications reads the quiet start: the Reminders row on, the others off (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)')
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
