// (the consistency round 2026-11-25 — lane S, REG-6380…; Vicky: "fix all of them without any issues … and also check the default studio vs Urban
// Home studio views") Args: <port> <scratch.db> <shots>. Each item asserted as the rule it builds, in both studios:
//   1 · the gate speaks for the menu: a Urban Home Designer at /dashboard reads "Urban Home Design keeps Dashboard off the menu for Designers",
//       one outlined "Go to Leads" that lands there; Reports' lock line is the same gate look (the house empty state, one outlined press)
//   2 · a door only where it opens: Settings' "Kept in Company" doors, Your profile's public profile and Lead preferences, Quotes' ⋮ Manage
//       templates — none for her; the demo's Designer keeps them
//   3 · G then …: her hint lists her places (Leads · Projects · To-dos · Quotes), never the Dashboard, Price book, Finance, Issues, Chat or an
//       Apps tool; G then D says why and stays; ⌘K's Create has no Company › Finance rows for her
//   4 · nothing lost: Your profile carries "Your commission" (it opens), ⌘K finds "Your commission"
//   5 · the bell folds the notices about places the menu keeps from her under one line; making Urban Home Design marks them read
//   6 · the phone: Urban Home's Owner's dock starts with the Dashboard (their home); a Designer's More has no AI credits card; the avatar wears
//       the open studio's mark
//   7 · Apps' Quotes tile only while Quotes isn't on the menu (gone in Urban Home Design, there in the demo)
//   8 · a code-signed-in Germaine reads "Germaine · Designer", never "Viewing as"
//   9 · Urban Home's quote paper names the studio on page 1 (no logo of theirs); the demo's prints its logo
//  10 · /my/demo-studio opens the demo's portal in a Urban Home browser
//  11 · Urban Home's own sign-in names Germaine by mobile and has no "Start your studio"; the plain sign-in keeps it
//  12 · the studio menu's Studio plan group: its title + "Demo only" (the Studio / View as anatomy), lines without "in the rail", none cut at 320
//  13 · the menu opens the place: the rail's Leads goes to /leads (no ?scope=unseen) with its dot's set named in its tooltip
// It puts back what it changes (the sessions its sign-ins start, the bell's sends, the scratch copy it makes).
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const path = require('path'), fs = require('fs')
const [PORT = '4040', DB = process.env.DB, OUT = process.env.OUT || '/tmp'] = process.argv.slice(2)
const BASE = `http://localhost:${PORT}`
const REPO = path.resolve(__dirname, '../../..')
fs.mkdirSync(OUT, { recursive: true })
const UH = `${path.resolve(DB)}.studios/urban-home.db`
const sqlOn = (file, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${file}"`, { input: q }).toString().trim()
const sql = (q) => sqlOn(DB, q), uh = (q) => sqlOn(UH, q)
let pass = 0, fail = 0
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗', m, d === undefined ? '' : `— ${typeof d === 'string' ? d : JSON.stringify(d)}`) } }
const settle = (p, ms = 900) => p.waitForTimeout(ms)
async function go(p, url, ms = 1200) {
  await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {})
  await settle(p, ms)
  for (const t of ['Got it', 'Not now']) { const l = p.getByRole('button', { name: t, exact: true }); if (await l.count().catch(() => 0)) await l.first().click({ timeout: 800 }).catch(() => {}) }
  await p.mouse.move(1430, 1010).catch(() => {})
}
const shot = (p, n, full = false) => p.screenshot({ path: path.join(OUT, `cs-${n}.png`), fullPage: full }).catch(() => {})
const pathOf = (p) => new URL(p.url()).pathname
const text = (l) => l.innerText({ timeout: 3000 }).catch(() => '')

;(async () => {
  /* what the probe writes, to take back */
  execSync(`npx tsx scripts/make-personas.ts`, { cwd: REPO, env: { ...process.env, DATABASE_URL: `file:${path.resolve(DB)}` }, encoding: 'utf8' })
  const mark = (q) => ({ demo: sql(q), uh: uh(q) })
  const sess0 = mark(`select coalesce(max(rowid), 0) from studio_sessions;`)
  const out0 = mark(`select coalesce(max(rowid), 0) from notification_outbox;`)
  const notes0 = mark(`select coalesce(max(rowid), 0) from notifications;`)
  const read0 = mark(`select count(*) from notifications where read_at is null;`)
  const b = await chromium.launch()
  const errs = []
  const ctx = async (o = {}, cookies = []) => {
    const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, ...o })
    await c.addInitScript(() => { try { localStorage.setItem('om.rail.expanded', '1'); localStorage.setItem('om.kb.tipsSeen', '1') } catch {} })
    if (cookies.length) await c.addCookies(cookies.map((x) => ({ ...x, url: BASE })))
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)))
    return { c, p }
  }
  const signIn = async (p, studio, phone) => {
    await go(p, `/sign-in${studio ? `?studio=${studio}` : ''}`, 1200)
    await p.getByLabel(/^Mobile number or (work )?email/).fill(phone); await p.getByTestId('sign-in-send').click(); await settle(p, 1000)
    await p.getByTestId('sign-in-digit').first().click(); await p.keyboard.type('123456'); await settle(p, 200)
    await p.getByTestId('sign-in-go').click()
    await p.waitForURL((u) => !/\/sign-in/.test(String(u)), { timeout: 20000 }).catch(() => {}); await p.waitForLoadState('networkidle').catch(() => {}); await settle(p, 1500)
  }
  const UHC = [{ name: 'om_open_studio', value: 'urban-home' }]
  try {
    // ── 11 · Urban Home's own sign-in ─────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('11 · Urban Home’s own sign-in')
    const S = await ctx()
    await go(S.p, '/sign-in?studio=urban-home', 1500)
    ok(/^Germaine signs in with 9661\s4208\.$/.test(await text(S.p.getByTestId('sign-in-hint'))), 'its hint names Germaine by mobile', await text(S.p.getByTestId('sign-in-hint')))
    ok(await S.p.getByTestId('sign-in-sign-up').count() === 0, 'no “Start your studio” on a studio’s own sign-in')
    await shot(S.p, '11-uh-sign-in')
    const O = await ctx({}, [{ name: 'om_seen', value: 'out' }])
    await go(O.p, '/sign-in', 1200)
    ok(await O.p.getByTestId('sign-in-sign-up').count() === 1, 'the plain sign-in keeps its way to sign up')
    await O.c.close()

    // Germaine signs in to Urban Home Design with her code — a browser of her own
    await signIn(S.p, 'urban-home', '96614208')
    const G = S
    ok(pathOf(G.p) === '/leads', 'Germaine lands on Leads in Urban Home Design', pathOf(G.p))

    // ── 8 · "Viewing as" only for View as ─────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('8 · Signed in by herself, she is herself')
    const block = await text(G.p.getByTestId('studio-block'))
    ok(new RegExp(`${sql(`select name from members where id = 'germaine'`)} · Designer`).test(block) && !/Viewing as/.test(block), 'the studio block reads “Germaine · Designer”', block)   // (the sales demo 2026-12-01, a deliberate change) the block names the member in full ("Germaine Yeo · Designer"), read from the record

    // ── 1 · the gate speaks for the menu ──────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('1 · The gate speaks for the menu')
    await go(G.p, '/dashboard', 1500)
    const gate = G.p.getByTestId('access-gate')
    const gt = await text(gate)
    ok(await gate.count() === 1 && /Urban Home Design keeps Dashboard off the menu for Designers — an Owner or an Admin changes it in Settings › Menu/.test(gt) && !/Accounting/.test(gt), 'the menu’s words, never Accounting’s', gt.slice(0, 200))
    const home = G.p.getByTestId('access-gate-home')
    ok(/Go to Leads/.test(await text(home)) && (await home.getAttribute('data-appearance')) !== 'filled', 'one outlined press: Go to Leads', [await text(home), await home.getAttribute('data-appearance')])
    await shot(G.p, '01-uh-designer-dashboard-gate')
    await home.click(); await G.p.waitForURL(/\/leads/, { timeout: 15000 }).catch(() => {})
    ok(pathOf(G.p) === '/leads', 'it lands on Leads')
    await go(G.p, '/company/reports/leads', 1500)   // closed by her menu (Company) — the shell's gate
    ok(await G.p.getByTestId('access-gate').count() === 1 && /keeps Reports off the menu for Designers/.test(await text(G.p.getByTestId('access-gate'))), 'Reports’ pages: the same gate, Reports named', await text(G.p.getByTestId('access-gate')))   // (One Settings 2026-11-28, a deliberate change) REG-7100: Reports is a place of its own, closed by her menu by its own name

    // ── 2 · a door only where it opens ────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('2 · A door only where it opens')
    await go(G.p, '/settings', 1500)
    /* (r19 2026-12-03, a deliberate change — REG-8360) "Your profile" lives once, in the studio menu: a module's head keeps the line only on Studio notifications */
    ok(await G.p.getByTestId('module-links').count() === 0 && (await G.p.getByTestId('module-yours').count() === 0 || /section=notifications/.test(G.p.url())), 'Settings: no “Kept in Company” doors, and Your profile only in the studio menu (r19 2026-12-03, a deliberate change)', G.p.url())
    const closedLinks = await G.p.locator('a[href^="/company/members"]').count()
    ok(closedLinks === 0, 'no link into Company › Members on Settings', closedLinks)
    await go(G.p, '/profile', 1500)
    ok(await G.p.getByTestId('profile-public-link').count() === 0 && await G.p.getByTestId('profile-members-link').count() === 0, 'Your profile: no public-profile or Lead-preferences door into Company')
    await go(G.p, '/quotes', 1500)
    const more = G.p.getByRole('button', { name: 'More options' }).first()
    if (await more.count()) { await more.click(); await settle(G.p, 600) }
    ok(await G.p.getByRole('menuitem', { name: 'Manage templates' }).count() === 0 && await G.p.getByRole('menuitem', { name: 'Quote settings' }).count() === 1, 'Quotes’ ⋮: no Manage templates (Company), its other rows kept')
    await G.p.keyboard.press('Escape'); await settle(G.p, 300)

    // ── 4 · nothing lost: her commission ──────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('4 · Her commission, one press away')
    await go(G.p, '/profile', 1500)
    const com = G.p.getByTestId('profile-commission')
    ok(await com.count() === 1 && /Your commission/.test(await text(com)), 'Your PayNow carries “Your commission”')
    await shot(G.p, '04-uh-designer-profile')
    if (await com.count()) { await com.click(); await G.p.waitForURL(/\/company\/finance\/commissions/, { timeout: 15000 }).catch(() => {}); await settle(G.p, 1500) }
    ok(/\/company\/finance\/commissions/.test(G.p.url()) && await G.p.getByTestId('access-gate').count() === 0, 'it opens — her commission is hers whatever the menu shows', G.p.url())

    // ── 3 · G then … and ⌘K follow the role ───────────────────────────────────────────────────────────────────────────────────────────────
    console.log('3 · G then … and ⌘K follow the role')
    await go(G.p, '/leads', 1500)
    await G.p.locator('main').click({ position: { x: 5, y: 5 } }).catch(() => {})
    await G.p.keyboard.press('g'); await settle(G.p, 800)
    const hint = await text(G.p.locator('[role="status"]').filter({ hasText: 'then' }).first())
    ok(['Leads', 'Projects', 'To-dos', 'Quotes'].every((w) => hint.includes(w)) && !['Dashboard', 'Price book', 'Finance', 'Issues', 'Chat', 'Contracts', 'Quote X-Ray', 'AI Visualizer'].some((w) => hint.includes(w)), 'the hint lists her places only', hint)
    await shot(G.p, '03-uh-designer-g-hint')
    await G.p.keyboard.press('d'); await settle(G.p, 1200)
    const said = await text(G.p.locator('[data-om-snackbar]').last())
    ok(pathOf(G.p) === '/leads' && /keeps Dashboard off the menu for Designers/.test(said), 'G then D says why and stays on Leads', said)
    await G.p.keyboard.press('Escape').catch(() => {})
    await G.p.locator('[data-search-tile]').first().click(); await settle(G.p, 700)
    const input = G.p.getByRole('combobox', { name: 'Search the studio' })
    await input.fill('expense'); await settle(G.p, 1500)
    const creates = await G.p.locator('[data-kind="create"]').allInnerTexts()
    ok(!creates.some((t) => /Log an expense|purchase order|supplier bill/.test(t)), '⌘K: no Create rows into Company › Finance', creates)
    await input.fill('commission'); await settle(G.p, 1500)
    const pages = await G.p.locator('[data-kind="page"]').allInnerTexts()
    ok(pages.some((t) => /Your commission/.test(t)), '⌘K finds “Your commission”', pages.map((t) => t.split('\n')[0]))
    await G.p.keyboard.press('Escape'); await settle(G.p, 400)

    // ── 5 · the bell folds what the menu closed ───────────────────────────────────────────────────────────────────────────────────────────
    console.log('5 · The bell')
    await G.p.locator('[data-notifications-tile]').first().click(); await settle(G.p, 2500)
    const fold = G.p.getByTestId('notifications-menu-fold')
    const ft = await text(fold)
    ok(await fold.count() === 1 && /^\d+ notices? about places Urban Home Design keeps from Designers/.test(ft), 'one quiet line for the notices about places the menu keeps from her', ft)
    const listed = await G.p.getByTestId('notifications-panel').locator('[data-closed="menu"]').count()
    ok(listed === 0, 'none of them in the list until asked', listed)
    if (await fold.count()) { await fold.click(); await settle(G.p, 600) }
    ok(await G.p.getByTestId('notifications-menu-folded').locator('[data-testid="notification-row"]').count() > 0, 'a tap opens them — nothing lost')
    await shot(G.p, '05-uh-designer-bell')
    await G.p.keyboard.press('Escape'); await settle(G.p, 300)
    /* making Urban Home Design marks them read: a scratch copy, made again from its demo */
    const tmp = path.join(OUT, 'cs-make'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true })
    const copy = path.join(tmp, 'demo.db')
    execSync(`sqlite3 "${path.resolve(DB)}" ".backup '${copy}'"`)
    execSync(`npx tsx scripts/make-personas.ts --all`, { cwd: REPO, env: { ...process.env, DATABASE_URL: `file:${copy}` }, encoding: 'utf8' })
    const madeUh = `${copy}.studios/urban-home.db`
    const unreadClosed = sqlOn(madeUh, `select count(*) from notifications n join members m on m.id = n.member_id where n.read_at is null and m.role = 'Designer' and (n.href like '/tickets%' or n.href like '/chat%' or n.href like '/dashboard%' or n.href like '/company%' or n.href glob '/projects/*/client*' or n.href glob '/projects/*/updates*');`)
    const demoUnread = sqlOn(copy, `select count(*) from notifications n join members m on m.id = n.member_id where n.read_at is null and m.role = 'Designer' and (n.href like '/tickets%' or n.href like '/chat%' or n.href like '/dashboard%' or n.href like '/company%' or n.href glob '/projects/*/client*' or n.href glob '/projects/*/updates*');`)
    ok(unreadClosed === '0', `making it reads its Designers’ notices about places its menu closes (the demo keeps ${demoUnread} unread)`, unreadClosed)
    fs.rmSync(tmp, { recursive: true, force: true })

    // ── 12 · the studio menu's Studio plan group ──────────────────────────────────────────────────────────────────────────────────────────
    console.log('12 · The Studio plan group')
    const D = await ctx()
    await go(D.p, '/leads', 1500)
    await D.p.getByTestId('studio-block').click(); await settle(D.p, 700)
    /* (r19 2026-12-03, a deliberate change — REG-8197) the plan is one row, "Studio plan · {plan} ›", opening its own panel in the menu */
    const menu = D.p.locator('[data-testid="studio-menu"]')
    await menu.getByTestId('demo-plan-open').click(); await settle(D.p, 400)
    const pt = await text(menu.getByTestId('demo-plan-title'))
    ok(/Studio plan/.test(pt) && /Demo/.test(pt), 'its title and the house “Demo” tag — the Studio and View as groups’ anatomy', pt)   // (the sales demo 2026-12-01, a deliberate change) REG-7633: the group tags read "Demo"
    const lines = await menu.getByTestId('demo-plan').locator('[class*="__helpLine"]').allInnerTexts()
    ok(lines.length >= 5 && !lines.some((l) => /in the rail/.test(l)), 'its lines say what each plan is — never “in the rail”', lines)
    const cut = await menu.getByTestId('demo-plan').locator('[class*="__helpLine"]').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))
    ok(cut.length === 0, 'none cut in the 304 menu', cut)
    await shot(D.p, '12-studio-menu-plan')
    await D.p.keyboard.press('Escape'); await settle(D.p, 300)

    // ── 13 · the menu opens the place ─────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('13 · The menu opens the place, not a filter')
    const leads = D.p.locator('nav[aria-label="Workspace"] a[data-place="leads"]')
    const lab = await leads.getAttribute('aria-label')
    ok((await leads.getAttribute('href')) === '/leads', 'the rail’s Leads goes to the listing’s default — never ?scope=unseen', await leads.getAttribute('href'))
    if (/\(\d+ /.test(lab ?? '')) ok(/not opened yet/.test(lab), 'its dot’s set named: “not opened yet”', lab)
    await leads.click(); await D.p.waitForURL(/\/leads/, { timeout: 15000 }).catch(() => {}); await settle(D.p, 1000)
    ok(new URL(D.p.url()).search === '', 'pressing it opens /leads as it is', D.p.url())

    // ── 7 · Apps' Quotes tile ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('7 · Apps’ Quotes tile only while Quotes isn’t on the menu')
    await D.p.locator('nav[aria-label="Workspace"] [data-place="tools"]').click(); await settle(D.p, 700)
    const demoTile = await D.p.locator('[role="menu"]').getByRole('menuitem', { name: /^Quotes/ }).count()
    await D.p.keyboard.press('Escape'); await settle(D.p, 300)
    const U = await ctx({}, UHC)
    await go(U.p, '/leads', 1500)
    await U.p.locator('nav[aria-label="Workspace"] [data-place="tools"]').click(); await settle(U.p, 700)
    const uhTile = await U.p.locator('[role="menu"]').getByRole('menuitem', { name: /^Quotes/ }).count()
    ok(demoTile === 1 && uhTile === 0, 'the demo’s Apps has it (Quotes in Apps); Urban Home’s has none (Quotes on its menu)', [demoTile, uhTile])
    await shot(U.p, '07-uh-apps')
    await U.p.keyboard.press('Escape')

    // ── 9 · the quote paper names the studio ──────────────────────────────────────────────────────────────────────────────────────────────
    console.log('9 · Urban Home’s quote paper names the studio')
    const qid = sql(`select id from quotes where number = 'OM-10005' limit 1;`)
    await go(U.p, `/quotes/${qid}/preview`, 3000)
    const nameOnPaper = await text(U.p.getByTestId('paper-logo-name').first())
    ok(nameOnPaper === 'Urban Home Design', 'page 1 names Urban Home Design where its logo would be', nameOnPaper)
    await shot(U.p, '09-uh-quote-paper')
    await go(D.p, `/quotes/${qid}/preview`, 3000)
    ok(await D.p.getByTestId('paper-logo-name').count() === 0, 'the demo prints its logo')

    // ── 10 · the demo's portal address ────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('10 · /my/demo-studio in a Urban Home browser')
    await go(U.p, '/my/demo-studio', 2000)
    const portalText = await text(U.p.locator('body'))
    ok(pathOf(U.p).startsWith('/my/demo-studio') && /Demo Studio/.test(portalText) && !/Urban Home Design/.test(portalText), 'it opens the demo’s portal, never Urban Home’s', [pathOf(U.p), portalText.slice(0, 120)])

    // ── 6 · the phone follows the studio ──────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('6 · The phone')
    const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
    const UP = await ctx(phone, UHC)
    await go(UP.p, '/dashboard', 1800)
    const dock = await UP.p.locator('nav[aria-label="Primary"] > a, nav[aria-label="Primary"] > button').evaluateAll((els) => els.map((e) => e.querySelector('[class*="__dockLabel"]')?.textContent ?? ''))
    ok(dock[0] === 'Dashboard', 'Urban Home’s Owner: the dock starts with the Dashboard, their home', dock)
    const corner = UP.p.getByTestId('phone-studio-mark')
    ok(await corner.count() === 1 && (await text(corner)).trim() === 'U', 'the avatar wears the open studio’s mark (its “U”)', await text(corner))
    await shot(UP.p, '06-uh-owner-phone')
    const GP = await ctx(phone)
    await signIn(GP.p, 'urban-home', '96614208')
    /* (r19 2026-12-03, a deliberate change — REG-8208) More holds places only; where it would hold nothing the dock drops it */
    const gMore = GP.p.locator('nav[aria-label="Primary"]').getByRole('button', { name: /^More/ })
    if (await gMore.count()) { await gMore.click(); await settle(GP.p, 900) }
    ok(await GP.p.getByTestId('more-credits').count() + await GP.p.getByTestId('more-upgrade').count() === 0, 'a Designer’s More (or none): no AI credits card (the rail’s rule)')
    await shot(GP.p, '06-uh-designer-more')
    await GP.p.keyboard.press('Escape'); await settle(GP.p, 300)
    await UP.p.locator('nav[aria-label="Primary"]').getByRole('button', { name: /^More/ }).click(); await settle(UP.p, 900)
    ok(await UP.p.getByTestId('more-credits').count() + await UP.p.getByTestId('more-upgrade').count() === 1, '…an Owner’s keeps it')
    await UP.p.keyboard.press('Escape')
    /* the plan group at 320, in the phone's You sheet */
    const P3 = await ctx({ viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true })
    await go(P3.p, '/leads', 1500)
    await P3.p.getByTestId('phone-avatar').click(); await settle(P3.p, 900)
    await P3.p.getByTestId('demo-plan-open').click(); await settle(P3.p, 500)   // (r19 2026-12-03, a deliberate change — REG-8197) the plan's own panel
    const sheetCut = await P3.p.getByTestId('demo-plan').locator('[class*="__helpLine"]').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))
    ok(await P3.p.getByTestId('demo-plan-title').count() === 1 && sheetCut.length === 0, 'at 320 the plan group keeps its title and no line is cut', sheetCut)
    const sideways = await P3.p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    ok(!sideways, 'no sideways scroll at 320')
    await shot(P3.p, '12-plan-320', true)
    for (const x of [P3, GP, UP, U, D, G]) await x.c.close().catch(() => {})
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped —', String(e).slice(0, 300))
  } finally {
    await b.close()
    /* take back what it wrote: the sessions its sign-ins started, what the bell sent, any notice a page raised */
    for (const [k, file] of [['demo', path.resolve(DB)], ['uh', UH]]) {
      sqlOn(file, `delete from studio_sessions where rowid > ${sess0[k]}; delete from notification_outbox where rowid > ${out0[k]}; delete from notifications where rowid > ${notes0[k]};`)
    }
    const read1 = mark(`select count(*) from notifications where read_at is null;`)
    ok(read1.demo === read0.demo && read1.uh === read0.uh, 'the bells as they were (nothing marked read by the probe)', [read0, read1])
    if (errs.length) console.log('  page errors:', errs.slice(0, 5))
    console.log(`\n${pass} ok · ${fail} fail`)
    process.exit(fail ? 1 : 0)
  }
})()
