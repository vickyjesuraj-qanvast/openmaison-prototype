// (the studio switch 2026-11-24 — lane PU, REG-6220…; Vicky: "create a studio persona so that we can easily switch to a studio and the whole thing
// changes as per the studio needs" · "Demo Studio = OpenMaison's default; Urban Home Design = their settings") Args: <port> <scratch.db> <shots>.
// Each item asserted as the rule it builds:
//   1 · Urban Home Design is beside the demo (scripts/make-personas.ts, as a restore and `db:repair` make it): the demo's records, its own name
//       on its record and its brand kit (no "Demo Studio" left anywhere in it), no logo, the Leads-first menu with Designers unticked for the
//       Dashboard · Company · Apps · Chat and a project's To-dos · Client · Design, Reminders only, its own portal address; the demo's file untouched
//   2 · the studio block's menu: "Studio" · "Demo only" above View as — Demo Studio "OpenMaison's standard" ✓ · Urban Home Design "Their settings"
//   3 · one press opens Urban Home Design on the page you were on: its name and initial in the block, its Leads-first rail; you stay Dane; this
//       browser's cookie names it; the other browser stays in the demo
//   4 · inside it: Germaine (View as works inside — the demo's member flag never moves) on Leads · Quotes · Projects · To-dos only, a project
//       without To-dos · Client · Design; Studio notifications on Reminders only; back to Demo Studio from the menu, on the same page
//   5 · two browsers at once — rounds of pages loaded together: each keeps its own studio's name, menu and records (the menu kept per studio)
//   6 · the demo shows OpenMaison's menu (Dashboard · To-dos · Issues · Projects · Leads · Marketplace · Company › · Qanvast Ops)
//   7 · Urban Home's own sign-in address (/sign-in?studio=urban-home): named, a fresh browser signs in straight to it (no Choose a studio); the
//       plain sign-in still asks which studio for someone in both; its client-portal address opens it from a phone that never picked a studio
//   8 · the phone's You sheet carries the Studio group
//   9 · Reset prototype to base puts both back: a change in each goes, Urban Home Design keeps its settings, the browser stays in it
// It puts back what it changes (the demo's member flag, the base's menu row after Reset).
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const path = require('path'), fs = require('fs')
const [PORT = '3960', DB = process.env.DB, OUT = process.env.OUT || '/tmp'] = process.argv.slice(2)
const BASE = `http://localhost:${PORT}`
const REPO = path.resolve(__dirname, '../../..')
fs.mkdirSync(OUT, { recursive: true })
const UH = `${path.resolve(DB)}.studios/urban-home.db`
const sqlOn = (file, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${file}"`, { input: q }).toString().trim()
const sql = (q) => sqlOn(DB, q), uh = (q) => sqlOn(UH, q)
let pass = 0, fail = 0
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗', m, d === undefined ? '' : `— ${typeof d === 'string' ? d : JSON.stringify(d)}`) } }
const settle = (p, ms = 900) => p.waitForTimeout(ms)
async function go(p, url, ms = 1100) {
  await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {})
  await settle(p, ms)
  for (const t of ['Got it', 'Not now']) { const l = p.getByRole('button', { name: t, exact: true }); if (await l.count().catch(() => 0)) await l.first().click({ timeout: 800 }).catch(() => {}) }
  await p.mouse.move(1430, 1010).catch(() => {})
}
const rail = (p) => p.locator('nav[aria-label="Workspace"]')
const places = (p) => rail(p).locator('[data-place], button[aria-haspopup="menu"][aria-label^="Company"], [role="separator"]').evaluateAll((els) => els.map((e) => (e.getAttribute('role') === 'separator' ? '|' : e.getAttribute('data-place') ?? 'company')))
const topOf = (all) => { const i = all.findIndex((k) => k === 'tools' || k === 'messages' || k === 'credits' || k === 'notifications'); return (i < 0 ? all : all.slice(0, i)).join(' ') }
const name = (p) => p.getByTestId('studio-name').innerText().catch(() => '')
const shot = (p, n, full = false) => p.screenshot({ path: path.join(OUT, `${n}.png`), fullPage: full }).catch(() => {})
const pathOf = (p) => new URL(p.url()).pathname
const studioMenu = async (p) => { await p.getByTestId('studio-block').click(); await settle(p, 700); return p.locator('[role="menu"][aria-label="View as"]') }
const studioRows = (m) => m.getByTestId('demo-studios').getByRole('menuitemradio').evaluateAll((els) => els.map((e) => [e.querySelector('[class*="__label"]')?.textContent, e.querySelector('[class*="__help"]')?.textContent, e.getAttribute('aria-checked')]))
const pick = async (p, label) => {
  const m = await studioMenu(p)
  await m.getByTestId('demo-studios').getByRole('menuitemradio').filter({ hasText: label }).click()
  await p.waitForURL(() => true).catch(() => {}); await p.waitForLoadState('networkidle').catch(() => {}); await settle(p, 2200)
}
/* (One Settings 2026-11-27, a deliberate change) Finance and Reports are places of their own, in Company's place; `company` is the menu's Settings — on Urban Home's menu the studio menu
   knob (REG-7084) holds it and Marketplace */
/* (Studio menu 2026-11-28, a deliberate change — REG-7194) Marketplace · Reports · Settings live in the studio menu for every studio, off the menu's top */
const OPENMAISON = 'dashboard todo issues projects leads finance qanvast-ops'
const LEADS_FIRST = 'leads quotes projects todo | dashboard issues | finance qanvast-ops'   // (Studio menu 2026-11-28, a deliberate change) Reports in the studio menu
const P2 = 'a3f655a3-c603-42b0-af12-2767a0500138'   // P-2026-002, Benjamin Han's — in both studios (one set of records)
/* (the standard page 2026-11-25, a deliberate change) a project's page is a studio setting (Settings › Menu › A project's page, REG-6462): the demo is OpenMaison's standard — the
   Overview and seven tabs; Urban Home Design is Schedule first — six tabs, no Overview */
const strip = async (p) => (await p.locator('[aria-label="Project sections"] [role="tab"]').allInnerTexts()).map((t) => t.replace(/\s*\d+\s*$/, '').replace(/\s+/g, ' ').trim())
const STANDARD_TABS = 'Overview · To-dos · Schedule · Client · Design · Payments · Files & notes'
const SCHEDULE_FIRST_TABS = 'Schedule · Payments · Files · Design · Client · Notes & logs'

;(async () => {
  const you0 = sql(`select id from members where is_you = 1 limit 1;`) || 'dane'
  const menu0 = sql(`select count(*) from settings where key = 'menu';`)
  const b = await chromium.launch()
  const errs = []
  const ctxs = []
  const desk = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); ctxs.push(c); await c.addInitScript(() => { try { localStorage.setItem('om.rail.expanded', '1'); localStorage.setItem('om.kb.tipsSeen', '1') } catch {} }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); return { c, p } }
  try {
    // ── 1 · Urban Home Design, beside the demo ───────────────────────────────────────────────────────────────────────────────────────────
    console.log('1 · Urban Home Design beside the demo')
    const demoHash = sql(`select count(*) || ':' || (select group_concat(name) from leads) from leads;`)
    const made = execSync(`npx tsx scripts/make-personas.ts`, { cwd: REPO, env: { ...process.env, DATABASE_URL: `file:${path.resolve(DB)}` }, encoding: 'utf8' }).trim()
    ok(fs.existsSync(UH), `its database beside the demo’s (${made})`)
    ok(uh(`select count(*) from leads;`) === sql(`select count(*) from leads;`) && uh(`select count(*) from projects;`) === sql(`select count(*) from projects;`) && uh(`select group_concat(id) from members order by id;`) === sql(`select group_concat(id) from members order by id;`), 'the demo’s records — its leads, projects and members (Dane its Owner too)')
    ok(JSON.parse(uh(`select value from settings where key = 'studio';`)).name === 'Urban Home Design', 'its name on its record')
    const brand = JSON.parse(uh(`select value from settings where key = 'brand';`))
    ok(brand.details.name === 'Urban Home Design' && brand.details.entities.every((e) => e.name === 'Urban Home Design') && brand.kit.logo === null && brand.kit.logoDark === null, 'its brand kit: its name, its entity’s, no logo of theirs yet')
    const leftover = Number(uh(`select (select count(*) from settings where value like '%Demo Studio%') + (select count(*) from quotes where terms_html like '%Demo Studio%') + (select count(*) from contracts where signed_body like '%Demo Studio%' or signed_letterhead like '%Demo Studio%') + (select count(*) from notification_outbox where body like '%Demo Studio%');`))
    ok(leftover === 0, `nowhere does it say “Demo Studio” — settings, quotes’ terms, signed copies, the messages sent (${leftover})`)
    const m = JSON.parse(uh(`select value from settings where key = 'menu';`))
    ok(m.top.join(' ') === 'leads quotes projects todo line:1 dashboard contractors issues line:2 finance reports company marketplace qanvast-ops', 'the Leads-first menu', m.top)   // (One Settings 2026-11-28, a deliberate change) REG-7100: a saved menu that predates Finance and Reports gets them as it is read, just before Company
    ok(['dashboard', 'company', 'tools', 'messages'].every((k) => m.roles?.[k]?.Designer === false) && ['tasks', 'client', 'design'].every((k) => m.tabs?.project?.[k]?.Designer === false), 'Designers unticked for the Dashboard, Company, Apps, Chat — and a project’s To-dos, Client, Design', { roles: m.roles, tabs: m.tabs })
    const rules = JSON.parse(uh(`select value from settings where key = 'notification_rules';`))
    ok(rules.reach === 'reminders' && rules.channels.new_lead.email === false && rules.channels.task_due_soon.whatsapp === true, 'Studio notifications: Reminders only')
    ok(uh(`select slug from portal_addresses where retired_at is null;`) === 'urban-home-design', 'its own client-portal address, the demo’s kept as an old one')
    ok(sql(`select count(*) from leads;`) + ':' + sql(`select group_concat(name) from leads;`) === demoHash && sql(`select count(*) from settings where key = 'studio' and value like '%Demo Studio%';`) === '1', 'the demo’s database untouched')

    // ── 2 · The studio menu ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('2 · The studio menu lists both')
    const A = await desk(); const a = A.p
    await go(a, `/projects/${P2}`)
    ok(await name(a) === 'Demo Studio', 'a browser opens the demo studio')
    ok(pathOf(a) === `/projects/${P2}` && (await strip(a)).join(' · ') === STANDARD_TABS, `the demo opens a project on its Overview — OpenMaison’s standard page, seven tabs (${pathOf(a)} · ${(await strip(a)).join(' · ')}) (the standard page 2026-11-25, a deliberate change)`)
    let menu = await studioMenu(a)
    const rows = await studioRows(menu)
    ok(rows.length === 2 && rows[0][0] === 'Demo Studio' && rows[0][1] === 'OpenMaison’s standard' && rows[0][2] === 'true' && rows[1][0] === 'Urban Home Design' && rows[1][1] === 'Their settings' && rows[1][2] === 'false', 'Demo Studio “OpenMaison’s standard” ✓ · Urban Home Design “Their settings”', rows)
    const title = await menu.getByTestId('demo-studios').locator('[class*="__titleRow"] > :first-child').first().innerText().catch(() => '')
    const chip = await menu.getByTestId('demo-studios').locator('[class*="__titleRow"] [class*="__soon"]').first().innerText().catch(() => '')
    ok(title === 'Studio' && chip === 'Demo', `under its title “Studio” · “Demo” (${title} · ${chip})`)   // (the sales demo 2026-12-01, a deliberate change) REG-7633: the group tags read "Demo"
    /* (r19 2026-12-03, a deliberate change — REG-8197) View as is one row now, "View as · {name} ›": the Studio group sits above it */
    const order = await menu.evaluate((el) => { const g = el.querySelector('[data-testid="demo-studios"]'); const v = el.querySelector('[data-testid="demo-viewas-open"]'); return g && v ? !!(g.compareDocumentPosition(v) & Node.DOCUMENT_POSITION_FOLLOWING) : false })
    ok(order, 'above View as (r19 2026-12-03, a deliberate change)')
    await shot(a, '02-menu-demo')
    await a.keyboard.press('Escape'); await settle(a, 300)

    // ── 3 · One press opens Urban Home Design ────────────────────────────────────────────────────────────────────────────────────────────
    console.log('3 · Switch to Urban Home Design')
    const B = await desk(); const bp = B.p
    await go(bp, '/leads')
    await pick(a, 'Urban Home Design')
    ok(pathOf(a) === `/projects/${P2}/schedule`, `on the page you were on — Benjamin Han’s project (${pathOf(a)})`)   // a project opens on its Schedule (the project page 2026-11-24, a deliberate change)
    ok(await name(a) === 'Urban Home Design', 'the block names Urban Home Design')
    ok(await a.getByTestId('studio-block').locator('img').count() === 0 && (await a.getByTestId('studio-block').locator('[class*="__studioInitial"]').innerText().catch(() => '')) === 'U', '…and wears its initial — no logo of theirs yet')
    ok(new RegExp(`${sql(`select name from members where id = 'dane'`)} · Owner`).test(await a.getByTestId('studio-block').innerText()), 'you stay Dane')   // (the sales demo 2026-12-01, a deliberate change) the block names the member in full ("Dane Lim · Owner"), read from the record
    ok(topOf(await places(a)) === LEADS_FIRST, 'its Leads-first menu', topOf(await places(a)))
    ok((await strip(a)).join(' · ') === SCHEDULE_FIRST_TABS && await a.locator('[aria-label="Project sections"] [role="tab"]').filter({ hasText: /^Overview/ }).count() === 0, `its project page is Schedule first — six tabs, no Overview (${(await strip(a)).join(' · ')}) (the standard page 2026-11-25, a deliberate change)`)
    ok(JSON.parse(uh(`select value from settings where key = 'knobs';`) || '{}')['projects.page'] === 'schedule_first' && JSON.parse(uh(`select value from settings where key = 'knobs';`) || '{}')['lists.open_on'] === 'all', 'its knobs keep Schedule first and the lists on All — moved from its menu row, REG-7008 (the studio knobs 2026-11-27, a deliberate change)')
    ok((await A.c.cookies()).some((x) => x.name === 'om_open_studio' && x.value === 'urban-home' && x.httpOnly), 'this browser’s own cookie names it (httpOnly)')
    await go(bp, '/leads')
    ok(await name(bp) === 'Demo Studio' && topOf(await places(bp)) === OPENMAISON, 'the other browser stays in the demo, on OpenMaison’s menu')
    await shot(a, '03-uh-project')
    menu = await studioMenu(a)
    const rowsUh = await studioRows(menu)
    ok(rowsUh[0]?.[2] === 'false' && rowsUh[1]?.[2] === 'true', 'the menu ticks Urban Home Design now', rowsUh)
    await a.keyboard.press('Escape'); await settle(a, 300)

    // ── 4 · Inside Urban Home Design ─────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('4 · Inside Urban Home Design')
    menu = await studioMenu(a)
    await menu.getByTestId('demo-viewas-open').click(); await settle(a, 400)   // (r19 2026-12-03, a deliberate change — REG-8197) View as's own panel
    await menu.getByRole('menuitemradio').filter({ hasText: 'Germaine' }).click(); await settle(a, 2500)
    ok(uh(`select id from members where is_you = 1;`) === 'germaine' && sql(`select id from members where is_you = 1;`) === you0, 'View as works inside it — Urban Home Design’s Germaine; the demo’s member flag never moves')
    await go(a, '/leads')
    ok(await name(a) === 'Urban Home Design' && topOf(await places(a)) === 'leads quotes projects todo', 'Germaine: Leads · Quotes · Projects · To-dos — no Dashboard, Company, Apps or Chat', topOf(await places(a)))
    ok(await rail(a).locator('[data-place="tools"], [data-place="messages"]').count() === 0, '…nothing of Apps or Chat at the foot')
    await go(a, `/projects/${P2}`)
    const tabs = await a.locator('[role="tablist"] [role="tab"]').allInnerTexts()
    const words = tabs.map((t) => t.replace(/\s*\d+$/, '').trim())
    ok(!words.some((t) => /^(To-dos|Client|Design)$/.test(t)) && ['Schedule', 'Payments'].every((t) => words.includes(t)) && words.some((t) => /^Files/.test(t)), `a project without To-dos · Client · Design (${words.join(' · ')})`)
    await shot(a, '04-uh-germaine-project')
    await go(bp, `/projects/${P2}`)
    const demoTabs = (await bp.locator('[role="tablist"] [role="tab"]').allInnerTexts()).map((t) => t.replace(/\s*\d+$/, '').trim())
    ok(demoTabs.length > words.length, `the demo’s Dane keeps every tab (${demoTabs.join(' · ')})`)
    ok(pathOf(bp) === `/projects/${P2}` && (await strip(bp)).join(' · ') === STANDARD_TABS, `…on the demo’s standard page: its Overview, seven tabs (${pathOf(bp)}) (the standard page 2026-11-25, a deliberate change)`)
    menu = await studioMenu(a)
    await menu.getByTestId('demo-viewas-open').click(); await settle(a, 400)   // (r19 2026-12-03, a deliberate change — REG-8197) View as's own panel
    await menu.getByRole('menuitemradio').filter({ hasText: 'Dane' }).click(); await settle(a, 2500)
    await go(a, '/settings?section=notifications')
    /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change) the choice cards left the page; Urban Home's stored Reminders only and OpenMaison's standard (the demo, nothing stored) are the same
       rows now — the quiet start (REG-7444) */
    const row = (pg, area, ch) => pg.locator(`[data-testid="area-${area}"]`).getByRole('switch', { name: new RegExp(`— ${ch}$`) }).isChecked().catch(() => null)
    ok(await row(a, 'reminders', 'Email') === true && await row(a, 'leads', 'Email') === false, 'Studio notifications: Reminders only — the Reminders row alone on Email')
    await go(bp, '/settings?section=notifications')
    ok(await row(bp, 'reminders', 'Email') === true && await row(bp, 'leads', 'Email') === false, 'the demo reads OpenMaison’s standard, the quiet start — the same rows')
    await go(a, '/company/profile')
    ok(/Urban Home Design/.test(await a.locator('main').innerText()) && !/Demo Studio/.test(await a.locator('main').innerText()), 'Company › Profile names Urban Home Design')
    await go(a, `/projects/${P2}`)
    await pick(a, 'Demo Studio')
    ok(pathOf(a) === `/projects/${P2}/schedule` && await name(a) === 'Demo Studio' && topOf(await places(a)) === OPENMAISON, 'back to Demo Studio, on the same page — OpenMaison’s menu again')   // its Schedule (the project page 2026-11-24, a deliberate change)
    ok((await A.c.cookies()).some((x) => x.name === 'om_open_studio' && x.value === 'demo'), '…the cookie says so')
    await pick(a, 'Urban Home Design')

    // ── 5 · Two browsers at once ─────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('5 · Two browsers at once')
    let clean = 0
    for (let i = 0; i < 4; i++) {
      const routes = ['/leads', '/projects', `/projects/${P2}`, '/tasks']
      await Promise.all([go(a, routes[i], 300), go(bp, routes[(i + 1) % 4], 300)])
      const [na, nb, ma, mb] = await Promise.all([name(a), name(bp), places(a), places(bp)])
      if (na === 'Urban Home Design' && nb === 'Demo Studio' && topOf(ma) === LEADS_FIRST && topOf(mb) === OPENMAISON) clean++
      else console.log('    round', i, na, nb, topOf(ma), '/', topOf(mb))
    }
    ok(clean === 4, `four rounds of pages loaded together — each browser its own studio’s name and menu every time (${clean}/4)`)
    await shot(bp, '05-demo-openmaison-menu')

    // ── 6 · The demo shows OpenMaison's menu ─────────────────────────────────────────────────────────────────────────────────────────────
    console.log('6 · The demo shows OpenMaison’s menu')
    ok(sql(`select count(*) from settings where key = 'menu';`) === '0', 'the demo has no saved menu (R203 took R202’s away)')
    ok(topOf(await places(bp)) === OPENMAISON, 'Dashboard · To-dos · Issues · Projects · Leads · Finance · Qanvast Ops (One Settings 2026-11-27; Studio menu 2026-11-28, a deliberate change — Marketplace · Reports · Settings in the studio menu)', topOf(await places(bp)))

    // ── 7 · Urban Home's own sign-in ─────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('7 · A sign-in address for Urban Home Design')
    const S = await desk(); const s = S.p
    await go(s, '/sign-in?studio=urban-home', 1500)
    ok(pathOf(s) === '/sign-in' && (await s.getByTestId('sign-in-heading').innerText()) === 'Sign in to Urban Home Design', 'a fresh browser (the demo’s own session) is shown sign-in, named for Urban Home Design')
    await shot(s, '07-sign-in-uh')
    await s.getByLabel(/^Mobile number or (work )?email/).fill('96614208'); await s.getByTestId('sign-in-send').click(); await settle(s, 1000)
    await s.getByTestId('sign-in-digit').first().click(); await s.keyboard.type('123456'); await settle(s, 200)
    await s.getByTestId('sign-in-go').click()
    await s.waitForURL((u) => !/\/sign-in/.test(String(u)), { timeout: 20000 }).catch(() => {}); await s.waitForLoadState('networkidle').catch(() => {}); await settle(s, 1500)
    ok(await name(s) === 'Urban Home Design' && /Germaine/.test(await s.getByTestId('studio-block').innerText()), `Germaine’s number lands straight in Urban Home Design, no Choose a studio (${pathOf(s)})`)
    ok(pathOf(s) === '/leads', `on her front door there — Leads (${pathOf(s)})`)
    ok((await S.c.cookies()).some((x) => x.name === 'om_open_studio' && x.value === 'urban-home'), 'the browser keeps Urban Home Design')
    await go(bp, '/leads', 400)
    ok(await name(bp) === 'Demo Studio', 'the demo’s browser is still the demo')
    const O = await desk(); const o = O.p
    await O.c.addCookies([{ name: 'om_seen', value: 'out', url: BASE }])
    await go(o, '/sign-in', 1200)
    ok((await o.getByTestId('sign-in-heading').innerText()) === 'Sign in to OpenMaison', 'the plain sign-in: “Sign in to OpenMaison”')
    await o.getByLabel(/^Mobile number or (work )?email/).fill('96614208'); await o.getByTestId('sign-in-send').click(); await settle(o, 1000)
    await o.getByTestId('sign-in-digit').first().click(); await o.keyboard.type('123456'); await settle(o, 200)
    await o.getByTestId('sign-in-go').click(); await o.getByTestId('sign-in-studios').waitFor({ timeout: 15000 }).catch(() => {}); await settle(o, 500)
    const choices = await o.getByTestId('sign-in-studios').getByRole('radio').allInnerTexts().catch(() => [])
    ok(choices.length === 2 && /Demo Studio/.test(choices.join()) && /Urban Home Design/.test(choices.join()), 'someone in both: Choose a studio — Demo Studio · Urban Home Design', choices)

    console.log('7b · Its client portal, from a phone that never picked a studio')
    const K = await desk({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await go(K.p, '/my/urban-home-design', 1200)
    const portalText = await K.p.locator('body').innerText().catch(() => '')
    ok(pathOf(K.p).startsWith('/my/urban-home-design') && /Urban Home Design/.test(portalText) && !/Demo Studio/.test(portalText), `its portal address opens Urban Home Design’s portal (${pathOf(K.p)})`)
    await shot(K.p, '07b-portal-uh')
    await go(K.p, '/my/demo-studio', 1200)
    ok(/Demo Studio/.test(await K.p.locator('body').innerText().catch(() => '')), 'the demo’s portal address stays the demo’s')

    // ── 8 · The phone's You sheet ────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('8 · The phone')
    const F = await desk({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await F.c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    await go(F.p, '/leads')
    await F.p.getByTestId('phone-avatar').click().catch(() => {}); await settle(F.p, 900)
    const sheetRows = await F.p.getByTestId('demo-studios').getByRole('menuitemradio').allInnerTexts().catch(() => [])
    ok(sheetRows.length === 2 && /Urban Home Design/.test(sheetRows[1] ?? ''), 'the You sheet carries the Studio group', sheetRows)
    await shot(F.p, '08-phone-you')

    // ── 9 · Reset puts both back ─────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('9 · Reset puts both back')
    const lead = sql(`select id from leads where deleted_at is null order by name limit 1;`)
    const was = sql(`select name from leads where id = '${lead}';`)
    uh(`update leads set name = 'PU probe in Urban Home' where id = '${lead}';`)
    sql(`update leads set name = 'PU probe in the demo' where id = '${lead}';`)
    uh(`update settings set value = json_set(value, '$.reach', 'own') where key = 'notification_rules';`)
    await go(a, '/leads', 600)
    /* (r19 2026-12-03, a deliberate change — REG-8197) Reset prototype to base left Maison AI's sheet for the studio menu's Demo group */
    await a.getByTestId('studio-block').click(); await settle(a, 600)
    await a.getByTestId('demo-reset').click(); await settle(a, 600)
    const dlg = a.getByRole('dialog', { name: 'Reset the prototype?' })
    await dlg.getByText(/for everyone using them/).waitFor({ timeout: 8000 }).catch(() => {})
    ok(/in Demo Studio and Urban Home Design, for everyone using them/.test(await dlg.innerText().catch(() => '')), 'the confirmation says both studios go back, for everyone using them')
    await dlg.getByRole('button', { name: 'Reset' }).click()
    await a.waitForLoadState('networkidle').catch(() => {}); await settle(a, 4000)
    ok(sql(`select name from leads where id = '${lead}';`) === was && uh(`select name from leads where id = '${lead}';`) === was, 'a change in each studio is gone')
    ok(JSON.parse(uh(`select value from settings where key = 'studio';`)).name === 'Urban Home Design' && JSON.parse(uh(`select value from settings where key = 'notification_rules';`)).reach === 'reminders' && JSON.parse(uh(`select value from settings where key = 'menu';`)).top[0] === 'leads', 'Urban Home Design keeps its name and its settings')
    await go(a, '/leads', 900)
    ok(await name(a) === 'Urban Home Design', 'the browser that pressed Reset is still in Urban Home Design')
    const base = JSON.parse(fs.readFileSync(path.join(REPO, 'fixtures/baseline.json'), 'utf8'))
    const fixtureMenu = (base.settings ?? []).some((r) => r.key === 'menu')
    ok(sql(`select count(*) from settings where key = 'menu';`) === (fixtureMenu ? '1' : '0'), `the demo back to the base’s own menu (${fixtureMenu ? 'the fixture still carries R202’s row — the landing retakes it' : 'none: OpenMaison’s'})`)
    ok(errs.length === 0, `no page errors (${errs.slice(0, 3).join(' | ')})`)
  } catch (e) {
    fail++; console.log('  ✗ threw', String(e).slice(0, 400))
  } finally {
    for (const c of ctxs) await c.close().catch(() => {})
    await b.close().catch(() => {})
    try { sql(`update members set is_you = case when id = '${you0}' then 1 else 0 end;`) } catch {}
    try { if (menu0 === '0') sql(`delete from settings where key = 'menu';`) } catch {}
    try { if (fs.existsSync(UH)) uh(`update members set is_you = case when id = 'dane' then 1 else 0 end;`) } catch {}
  }
  console.log(`\n${pass} ok, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
