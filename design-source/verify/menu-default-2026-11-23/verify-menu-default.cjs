// (the menu default, 2026-11-23 — REG-6110…6118, Vicky: "let our old menu be for the new studio by default" · "let the quotes be inside the tool …
// change the Tools to Apps") A studio with no saved menu starts on the rail as it was before the menu round; the demo keeps its Leads-first menu
// (repair R202). Args: <port> <scratch.db> <shots dir>. Each item asserted as the rule it builds:
//   · no saved menu: Dane's and Germaine's (Designer) menus in the old order — Dashboard · To-dos · Issues · Projects · Leads · Marketplace ·
//     Company › · Qanvast Ops, no lines (the roles' defaults kept: a Designer has no Issues, Marketplace, Qanvast Ops or AI credits) — the foot
//     AI credits · Apps › · Chat · Notifications; Quotes and Contractors off; every role lands on the Dashboard; the Dashboard there from the first
//     day (the studio's projects soft-deleted for a moment, then put back); Quotes in Apps (its tile opens /quotes); Settings › Menu reads it as
//     OpenMaison's (Put back can't be pressed, Quotes "Off for the studio", the Dashboard's line) and its ghost draws the same rows
//   · the demo's saved Leads-first menu (R202): Leads · Quotes · Projects · To-dos | Dashboard · Issues | Company › · Marketplace · Qanvast Ops for
//     Dane, Germaine on Leads, the dashboard behind its switch, Put back pressable — (the studio switch 2026-11-24, a deliberate change) the
//     Leads-first menu is Urban Home Design's now (REG-6220…; the demo shows OpenMaison's — R203): these lines open Urban Home Design, made
//     beside the scratch database by scripts/make-personas.ts, through this browser's `om_open_studio` cookie
//   · "Apps" in the rail, the panel's head and name, a page's crumb; ⌘K finds "tools" and says Apps; the phone's dock at 390 for both menus
//     (OpenMaison's: Dashboard · Leads · Apps · Projects · More, Apps opening its sheet; the demo's: Leads · Quotes · Projects · To-dos · More)
//   · Quotes off the menu sits in Apps: its page opens from its tile (never the gate) for every role ticked; Settings › Menu says "In Apps"
//   + the model's rules, pure (menu-default-pure.mts, through tsx)
// It puts back what it changes: the saved menu, the projects, who you are.
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const path = require('path'), fs = require('fs')
const [PORT = '3970', DB = process.env.DB, OUT = process.env.OUT || '/tmp'] = process.argv.slice(2)
const BASE = `http://localhost:${PORT}`
const REPO = path.resolve(__dirname, '../../..')
fs.mkdirSync(OUT, { recursive: true })
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: q }).toString().trim()
const asMember = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end;`)
/* (the studio switch 2026-11-24, a deliberate change) Urban Home Design — the Leads-first menu's studio now — beside the scratch database */
const UH = `${path.resolve(DB)}.studios/urban-home.db`
const uhSql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${UH}"`, { input: q }).toString().trim()
const uhAs = (id) => uhSql(`update members set is_you = case when id='${id}' then 1 else 0 end;`)
const inUH = (c) => c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
let pass = 0, fail = 0
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗', m, d === undefined ? '' : `— ${typeof d === 'string' ? d : JSON.stringify(d)}`) } }
const settle = (p, ms = 900) => p.waitForTimeout(ms)
async function go(p, url) {
  await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {})
  await settle(p, 1100)
  for (const t of ['Got it', 'Not now']) { const l = p.getByRole('button', { name: t, exact: true }); if (await l.count().catch(() => 0)) await l.first().click({ timeout: 800 }).catch(() => {}) }
  await p.mouse.move(1430, 1010).catch(() => {})
}
const rail = (p) => p.locator('nav[aria-label="Workspace"]')
const places = (p) => rail(p).locator('[data-place], button[aria-haspopup="menu"][aria-label^="Company"], [role="separator"]').evaluateAll((els) => els.map((e) => (e.getAttribute('role') === 'separator' ? '|' : e.getAttribute('data-place') ?? 'company')))
const topOf = (all) => all.slice(0, all.findIndex((k) => k === 'tools' || k === 'messages') < 0 ? all.length : all.findIndex((k) => k === 'tools' || k === 'messages'))
const dockWords = (p) => p.locator('nav[aria-label="Primary"] > *').evaluateAll((els) => els.map((e) => (e.querySelector('[class*="dockLabel"]')?.textContent ?? '').trim()).filter(Boolean))
/** the loader's own words, in order — its word bars (drawn as bars, so read as text) */
const ghostWords = (p) => p.locator('[aria-label="Loading settings"]').first().locator('[class*="wordBars"]').evaluateAll((els) => els.map((e) => (e.textContent || '').trim()).join(' ')).catch(() => '')
const shot = (p, n, full = false) => p.screenshot({ path: path.join(OUT, `${n}.png`), fullPage: full }).catch(() => {})

;(async () => {
  const menu0 = sql(`select value from settings where key='menu';`)
  const you0 = sql(`select id from members where is_you = 1 limit 1;`) || 'dane'
  execSync(`npx tsx scripts/make-personas.ts`, { cwd: REPO, env: { ...process.env, DATABASE_URL: `file:${path.resolve(DB)}` }, stdio: 'ignore' })   // (the studio switch 2026-11-24)
  const uhMenu0 = uhSql(`select value from settings where key='menu';`)
  const live = sql(`select id from projects where deleted_at is null;`).split('\n').filter(Boolean)
  const Q1 = sql(`select id from quotes where number = 'OM-10001' and deleted_at is null limit 1;`)
  const q1 = Q1 ? (([status, by, at]) => ({ status, by, at }))(sql(`select quote(status), quote(submitted_by), quote(submitted_at) from quotes where id = '${Q1}';`).split('|')) : null
  const uhQ1 = Q1 ? uhSql(`select quote(status) || '|' || quote(submitted_by) || '|' || quote(submitted_at) from quotes where id = '${Q1}';`) : ''
  const b = await chromium.launch()
  const errs = []
  const desk = async (uh = false) => { const c = await b.newContext({ viewport: { width: 1440, height: 1024 } }); if (uh) await inUH(c); await c.addInitScript(() => { try { localStorage.setItem('om.rail.expanded', '1'); localStorage.setItem('om.kb.tipsSeen', '1') } catch {} }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); return p }
  const phone = async (uh = false) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); if (uh) await inUH(c); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); return p }
  try {
    // ── 0 · The model's rules, pure (menu-default-pure.mts through tsx) ───────────────────────────────────────────────────────────────────
    console.log('0 · The rules, pure')
    let out = ''
    try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/menu-default-2026-11-23/menu-default-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
    const pm = out.match(/(\d+) passed, (\d+) failed/)
    ok(!!pm && pm[2] === '0', `menu-default-pure.mts: ${pm ? pm[0] : out.slice(-300)}`)
    // ── 1 · Urban Home Design: the Leads-first menu, its own saved menu (R202's, since 2026-11-24 — a deliberate change) ─────────────────────
    console.log('1 · Urban Home Design keeps the Leads-first menu (R202’s, moved there 2026-11-24)')
    ok(!menu0, 'the demo carries no saved menu — OpenMaison’s (R203, the studio switch 2026-11-24, a deliberate change)', menu0.slice(0, 120))
    ok(!!uhMenu0 && JSON.parse(uhMenu0).top?.[0] === 'leads' && JSON.parse(uhMenu0).dashboardAuto !== true, 'Urban Home Design carries the Leads-first menu, Leads first, the Dashboard from the first day — no ask of theirs kept it behind its switch, call 3 (the studio knobs 2026-11-27, a deliberate change)', uhMenu0.slice(0, 120))
    uhAs('dane')
    const du = await desk(true)
    await go(du, '/leads')
    let all = await places(du)
    /* (One Settings 2026-11-27, a deliberate change) Finance and Reports take Company's place; the studio menu knob (REG-7084) keeps Settings (Company's key) and Marketplace there */
    ok(topOf(all).join(' ') === 'leads quotes projects todo | dashboard issues | finance qanvast-ops', 'Dane’s rail in Urban Home Design: Leads · Quotes · Projects · To-dos | Dashboard · Issues | Finance · Qanvast Ops (One Settings 2026-11-27, a deliberate change) — Reports in the studio menu (Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings in the studio menu, for every studio)', all.join(' '))
    ok(all.includes('tools') && (await rail(du).locator('[data-place="tools"]').innerText()).includes('Apps'), 'the foot’s Apps (was Tools)')
    await shot(du, '01-demo-rail')
    await go(du, '/'); ok(new URL(du.url()).pathname === '/dashboard', `Dane lands on the Dashboard (${new URL(du.url()).pathname})`)
    uhAs('germaine'); await go(du, '/'); ok(new URL(du.url()).pathname === '/leads', `Germaine (Designer) lands on Leads, as before (${new URL(du.url()).pathname})`)
    uhAs('dane')
    await go(du, '/settings?section=menu')
    ok(!(await du.getByTestId('menu-reset').isDisabled()), 'Settings › Menu: Put back OpenMaison’s menu can be pressed — Urban Home Design’s menu is its own')
    {
      const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, javaScriptEnabled: false }); await inUH(c)
      const g = await c.newPage(); await g.goto(BASE + '/settings?section=menu', { waitUntil: 'load' }).catch(() => {})
      const w = await ghostWords(g); await c.close()
      const at = w.indexOf('Top of the menu')
      ok(w.slice(at).startsWith('Top of the menu Leads Quotes Projects To-dos Line Dashboard Contractors Issues Line Finance Qanvast Ops'), 'its loader’s ghost draws Urban Home Design’s rows — Finance in Company’s place (One Settings 2026-11-27, a deliberate change), the studio menu’s three left out (Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings in the studio menu, for every studio)', w.slice(at, at + 140))
    }
    const p1 = await phone(true); await go(p1, '/leads')
    ok((await dockWords(p1)).join(' · ') === 'Dashboard · Leads · Quotes · Projects · More', 'phone 390: Urban Home Design’s dock is its Owner’s home, then its first three', (await dockWords(p1)).join(' · '))   // (the consistency round 2026-11-25, a deliberate change) REG-6396: the role's home (the Dashboard) leads the dock when the menu's first four miss it
    await shot(p1, '02-demo-phone')

    const d = await desk()
    // ── 2 · A studio with no saved menu: OpenMaison's, the old rail ──────────────────────────────────────────────────────────────────────
    console.log('2 · No saved menu — OpenMaison’s menu is the old rail')
    sql(`delete from settings where key='menu';`)
    await go(d, '/leads')
    all = await places(d)
    ok(topOf(all).join(' ') === 'dashboard todo issues projects leads finance qanvast-ops', 'Dane’s rail: Dashboard · To-dos · Issues · Projects · Leads · Finance · Qanvast Ops (One Settings 2026-11-27, a deliberate change) — Marketplace · Reports · Settings in the studio menu (Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings in the studio menu, for every studio)', all.join(' '))
    ok(await rail(d).locator('[role="separator"]').count() === 0, 'no lines — the old rail had none')
    ok(!all.includes('quotes') && !all.includes('contractors'), 'Quotes and Contractors aren’t on the menu')
    ok(all.slice(topOf(all).length).join(' ') === 'tools messages', 'the foot: Apps · Chat (AI credits before them, the bell after)', all.slice(topOf(all).length).join(' '))
    const appsBtn = rail(d).locator('[data-place="tools"]')
    ok((await appsBtn.innerText()).split('\n').map((x) => x.trim()).includes('Apps') && /^Apps\b/.test(await appsBtn.getAttribute('aria-label')), `the menu says Apps (${await appsBtn.getAttribute('aria-label')})`)   // its glyphs' names ("apps", "chevron_right") are text too
    await shot(d, '03-default-rail')
    await appsBtn.click(); await settle(d, 600)
    const panel = d.getByRole('menu', { name: 'Apps', exact: true })
    ok(await panel.isVisible(), 'the panel is named Apps')
    ok(/^apps$/i.test((await panel.locator('[class*="eyebrow"]').innerText().catch(() => '')).trim()), 'its head reads APPS')
    const quotesTile = panel.getByRole('menuitem', { name: /^Quotes/ })
    ok(await quotesTile.count() === 1, 'Quotes is a tile inside Apps')
    await shot(d, '04-apps-panel')
    await quotesTile.click(); await d.waitForURL(/\/quotes/, { timeout: 10000 }).catch(() => {}); await settle(d, 1000)
    ok(new URL(d.url()).pathname === '/quotes' && await d.locator('[data-cols="lead-quotes"]').count() === 1 && await d.getByTestId('access-gate').count() === 0, 'its tile opens the studio’s Quotes — the list, never the gate (off the menu, its page stays open)')
    ok(await appsBtn.getAttribute('data-active') !== null, '…and Apps lights on it (Quotes isn’t on the menu)')
    for (const [who, role] of [['dane', 'Owner'], ['germaine', 'Designer'], ['james', 'Manager'], ['nurul', 'Marketing']]) {
      asMember(who); await go(d, '/')
      ok(new URL(d.url()).pathname === '/dashboard', `${role} lands on the Dashboard (${new URL(d.url()).pathname})`)
    }
    asMember('germaine'); await go(d, '/leads')
    all = await places(d)
    // (the studio knobs 2026-11-27, a deliberate change) call 6 — REG-7012: a Designer's defaults are the rail before 19 Nov — Issues, Marketplace, Qanvast Ops and the AI credits slot are hers again
    ok(topOf(all).join(' ') === 'dashboard todo issues projects leads finance qanvast-ops', 'Germaine’s rail: the old order, every place of it (the studio knobs 2026-11-27, a deliberate change) — Finance in Company’s place (One Settings 2026-11-27, a deliberate change), Marketplace and Settings in the studio menu (Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings in the studio menu, for every studio)', all.join(' '))
    ok(await rail(d).locator('[data-testid="rail-credits"], [data-testid="rail-upgrade"]').count() === 1, '…and the AI credits slot for a Designer (the studio knobs 2026-11-27, a deliberate change)')
    await go(d, '/quotes')
    ok(await d.locator('[data-cols="lead-quotes"]').count() === 1 && await d.getByTestId('access-gate').count() === 0, 'Germaine opens Quotes from Apps too — her tick stands')
    await shot(d, '05-default-rail-designer')
    asMember('dane')

    console.log('   the Dashboard from the first day')
    sql(`update projects set deleted_at = ${Date.now()} where deleted_at is null;`)
    await go(d, '/leads')
    ok((await places(d))[0] === 'dashboard', 'a studio with no project yet has the Dashboard on its menu')
    await go(d, '/'); ok(new URL(d.url()).pathname === '/dashboard', `…and lands on it (${new URL(d.url()).pathname})`)
    await go(d, '/settings?section=menu')
    const autoLine = (await d.getByTestId('menu-dashboard-auto').innerText()).replace(/\s+/g, ' ')
    ok(/The Dashboard is on from the first day\./.test(autoLine) && !(await d.getByTestId('menu-dashboard-auto').locator('input').isChecked()), 'Settings › Menu: the switch is off and says the Dashboard is on from the first day', autoLine)
    /* (REG-6120 — the coordinator's Q3) the switch's off means "from the first day": on, the Dashboard waits for the first project; off again, it's
       back — it hides only through its row's Hide for everyone */
    const snackText = async () => { await settle(d, 900); return (await d.locator('[role="status"]').allInnerTexts().catch(() => [])).join(' | ') }
    await d.getByTestId('menu-dashboard-auto').click()   // the DS Switch's input is hidden: its wrapping label
    let said = await snackText(); let saved = JSON.parse(sql(`select value from settings where key='menu';`) || '{}')
    ok(/The Dashboard comes in with the first project/.test(said) && saved.dashboardAuto === true && saved.on?.dashboard === undefined, 'the switch on: "The Dashboard comes in with the first project", stored as its switch', said)
    ok(!(await places(d)).includes('dashboard'), '…and with no project yet the Dashboard leaves the rail')
    await d.getByTestId('menu-dashboard-auto').click()   // the DS Switch's input is hidden: its wrapping label
    said = await snackText(); saved = JSON.parse(sql(`select value from settings where key='menu';`) || '{}')
    ok(/The Dashboard is on from the first day/.test(said) && saved.dashboardAuto === false && saved.on?.dashboard === true, 'the switch off again: "The Dashboard is on from the first day" — it is on for the studio, not off', said)
    ok((await places(d))[0] === 'dashboard', '…and it is back on the rail before any project')
    sql(`delete from settings where key='menu';`)
    sql(`update projects set deleted_at = null where id in (${live.map((x) => `'${x}'`).join(',') || "''"});`)

    console.log('   Settings › Menu reads it as OpenMaison’s')
    await go(d, '/settings?section=menu')
    ok(await d.getByTestId('menu-reset').isDisabled(), 'Put back OpenMaison’s menu can’t be pressed — this is it')
    const qrow = (await d.getByTestId('menu-row-quotes').innerText()).replace(/\s+/g, ' ')
    ok(/In Apps · Put on the menu/.test(qrow) && !/Off for the studio/.test(qrow), 'the Quotes row: In Apps · Put on the menu', qrow)
    ok(await d.getByTestId('menu-tick-quotes-Designer').count() === 1, '…and its ticks still say who opens it (a Designer’s box)')
    ok(/Off for the studio/.test(await d.getByTestId('menu-row-contractors').innerText()), 'Contractors: Off for the studio, as before')
    ok(/Apps/.test(await d.getByTestId('menu-row-tools').innerText()), 'the Apps row is named Apps')
    const rows = await d.locator('[data-testid^="menu-row-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid').replace('menu-row-', '')))
    ok(rows.slice(0, 9).join(' ') === 'dashboard todo issues projects contractors leads quotes finance qanvast-ops' && rows.slice(-3).join(' ') === 'company reports marketplace', 'the table lists the top in OpenMaison’s order, Contractors and Quotes in their places (One Settings 2026-11-27, a deliberate change); Settings · Reports · Marketplace its last group, In the studio menu, in the menu’s own order (r19 2026-12-03, a deliberate change — REG-8197 · REG-8456) (Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings in the studio menu, for every studio)', rows.join(' '))
    await shot(d, '06-settings-menu-default', true)
    /* the ghost: the loader (the streamed HTML read with JavaScript off, so the Suspense fallback stays — as the ghosts probes read it) draws
       the page's rows in the page's order — for OpenMaison's menu here and the demo's below */
    const ghostRows = async () => {
      const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, javaScriptEnabled: false })
      const g = await c.newPage(); await g.goto(BASE + '/settings?section=menu', { waitUntil: 'load' }).catch(() => {})
      const w = await ghostWords(g)
      await c.close(); return w.slice(w.indexOf('Top of the menu'), w.indexOf('Top of the menu') + 260)
    }
    const g1 = await ghostRows()
    ok(g1.startsWith('Top of the menu Dashboard To-dos Issues Projects Contractors Leads Quotes Finance Qanvast Ops'), 'the loader’s ghost draws the same rows in the same order (One Settings 2026-11-27; Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings in the studio menu, for every studio)', g1.slice(0, 140))
    console.log('   ⌘K and a crumb')
    await go(d, '/leads')
    await d.locator('[data-search-tile]').click(); await settle(d, 400)
    await d.getByLabel('Search the studio').fill('tools'); await settle(d, 1200)
    const res = (await d.locator('#gs-list').innerText().catch(() => '')).replace(/\s+/g, ' ')
    ok(/Quote X-Ray/.test(res) && /Apps ·/.test(res), '⌘K still finds “tools” — and says Apps', res.slice(0, 200))
    await d.getByLabel('Search the studio').fill('quotes'); await settle(d, 1200)
    ok(/Every quote in the studio/.test((await d.locator('#gs-list').innerText().catch(() => '')).replace(/\s+/g, ' ')), '…and the Quotes page while it sits in Apps')
    await d.keyboard.press('Escape'); await settle(d, 300)
    await go(d, '/compliance?from=%2Fleads')
    const crumbs = (await d.locator('nav[aria-label*="readcrumb"], [class*="crumb"]').first().innerText().catch(() => '')).replace(/\s+/g, ' ')
    ok(/Apps/.test(crumbs) && !/Tools/.test(crumbs), `a page in Apps says so in its crumb (${crumbs})`)
    await shot(d, '07-compliance-crumb')

    console.log('   the phone at 390')
    const p2 = await phone(); await go(p2, '/leads')
    ok((await dockWords(p2)).join(' · ') === 'Dashboard · Leads · Apps · Projects · More', 'the dock is the old one again: Dashboard · Leads · Apps · Projects · More', (await dockWords(p2)).join(' · '))
    /* (REG-6116 · 6121 — the coordinator's Q4) a quote waiting for Dane's approval: the rail's Apps and the dock's Apps wear the same dot */
    const dockApps = p2.locator('nav[aria-label="Primary"] [data-place="tools"]')
    ok(await dockApps.locator('[data-badge]').count() === 0, 'nothing waiting: the dock’s Apps wears no dot')
    sql(`update quotes set status = 'Sent for Approval', submitted_by = 'sarah', submitted_at = strftime('%s','now') where id = '${Q1}';`)
    await go(p2, '/leads')
    ok(await dockApps.locator('[data-badge="dot"]').count() === 1 && /^Apps \(1 quote is waiting for your approval\)$/.test(await dockApps.getAttribute('aria-label') || ''), `a quote waiting for Dane: the dock’s Apps wears the dot, its name the count (${await dockApps.getAttribute('aria-label')})`)
    await go(d, '/leads')
    ok(await appsBtn.locator('[data-badge="dot"]').count() === 1, '…as the rail’s Apps does')
    await shot(p2, '08b-default-phone-apps-dot')
    await shot(p2, '08-default-phone')
    await p2.locator('nav[aria-label="Primary"] button', { hasText: 'Apps' }).tap(); await settle(p2, 800)
    ok(await p2.getByRole('dialog', { name: 'Apps' }).or(p2.getByRole('menu', { name: 'Apps' })).first().isVisible(), 'Apps opens its sheet, named Apps')
    ok(await p2.getByRole('menuitem', { name: /^Quotes/ }).count() === 1, '…with Quotes in it')
    await shot(p2, '09-default-phone-apps')
    await p2.keyboard.press('Escape').catch(() => {}); await settle(p2, 400)
    await p2.locator('nav[aria-label="Primary"] button', { hasText: 'More' }).tap(); await settle(p2, 800)
    const more = (await p2.getByRole('dialog').last().innerText().catch(() => '')).replace(/\s+/g, ' ')
    ok(/To-dos.*Issues.*Finance.*Qanvast Ops/.test(more) && !/\b(Company|Marketplace|Reports|Settings)\b/.test(more), 'More: To-dos · Issues · Finance · Qanvast Ops (One Settings 2026-11-27, a deliberate change) — Marketplace · Reports · Settings in the You sheet (Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings in the studio menu, for every studio)', more.slice(0, 160))
    await shot(p2, '10-default-phone-more')
    ok(!/Apps/.test(more), 'Apps isn’t repeated in More — it is on the dock')
    ok(await p2.evaluate(() => document.documentElement.scrollWidth) <= 390, 'no sideways scroll at 390')
    console.log('   Urban Home Design’s phone, the same quote waiting (the studio switch 2026-11-24, a deliberate change — was the demo’s)')
    uhSql(`update quotes set status = 'Sent for Approval', submitted_by = 'sarah', submitted_at = strftime('%s','now') where id = '${Q1}';`)
    const p3 = await phone(true); await go(p3, '/leads')
    const dockQuotes = p3.locator('nav[aria-label="Primary"] a[href^="/quotes"]')
    ok(await dockQuotes.locator('[data-badge="dot"]').count() === 1, 'Urban Home Design’s dock: Quotes wears the dot (it is on its menu)')
    await p3.locator('nav[aria-label="Primary"] button', { hasText: 'More' }).tap(); await settle(p3, 800)
    const appsRow = p3.getByRole('dialog').last().locator('button', { hasText: 'Apps' })
    ok(await appsRow.count() === 1 && await appsRow.locator('[data-badge]').count() === 0, '…and Apps in More wears none — the count isn’t said twice')
    await shot(p3, '11-demo-phone-more')
    ok(errs.length === 0, `no page errors (${errs.join('; ')})`)
  } finally {
    if (menu0) sql(`insert into settings (key, value, updated_at) values ('menu', '${menu0.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value;`)
    else sql(`delete from settings where key='menu';`)
    if (live.length) sql(`update projects set deleted_at = null where id in (${live.map((x) => `'${x}'`).join(',')});`)
    if (q1) sql(`update quotes set status = ${q1.status}, submitted_by = ${q1.by}, submitted_at = ${q1.at} where id = '${Q1}';`)
    asMember(you0)
    try { if (uhQ1) { const [st, by, at] = uhQ1.split('|'); uhSql(`update quotes set status = ${st}, submitted_by = ${by}, submitted_at = ${at} where id = '${Q1}';`) } uhAs('dane') } catch {}
    await b.close()
  }
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
