// The studio menu (REG-7084, Vicky 2026-11-27: "for urban home the company tab can be inside the studio pop over window, just above the setting
// tab" · "also for urban home move the marketplace tab within the studio popover window") — the knob `menu.studio_menu`: unset (OpenMaison's
// standard, Demo Studio) Company and Marketplace stay on the rail; `marketplace_company` (Urban Home Design) moves them into the studio block's
// menu above Settings — Company › opens its panel from the block, Marketplace goes to its page — and off the rail, the phone's More and Settings ›
// Menu's top list (listed under "In the studio menu"); their pages still open. A Designer the studio unticked for Company sees no Company row.
// (One Settings 2026-11-27, a deliberate change — Vicky's C1 · C2 · C10 · C14 "as recommended") Company's item is Settings (its key `company` stays)
// and Finance and Reports are places of their own: Demo keeps Settings (in Company's place), Finance and Reports on the rail and the studio menu
// ends Settings · Sign out; Urban Home's knob keeps Settings and Marketplace off the rail — the studio menu reads Marketplace · Settings · Sign
// out, ONE Settings row (Company's panel went: the row opens Settings' door) — and Finance and Reports sit on their rail in Company's place.
// (Studio menu 2026-11-28, a deliberate change — REG-7194, Vicky: "I just want one [Settings] and that should be inside the popover … remove from
// the sidebar. Also, move the marketplace and report inside the popover window") EVERY studio's studio menu now reads Marketplace · Reports ·
// Settings · Sign out, none of the three on the rail, More or Settings › Menu's top list; Finance stays on the rail; the knob is retired.
// Usage: NODE_PATH=<repo>/node_modules node verify-studio-menu.cjs <port> <scratch.db> [shotDir] — never local.db; what it writes is put back.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-studio-menu.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const UH_DB = `${DB}.studios/urban-home.db`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const uh = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${UH_DB}" "${shq(q)}"`).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1300) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms)
  for (const t of ['Got it', 'Not now']) { const b = page.getByRole('button', { name: t }); if (await b.count()) await b.first().click().catch(() => {}) } }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const KNOBS0 = uh(`select value from settings where key = 'knobs'`)
const YOU0 = uh(`select id from members where is_you = 1`)
const RAIL = 'nav[aria-label="Primary"], aside, nav'
const railHas = (page, label) => page.evaluate((l) => {
  const rail = document.querySelector('[data-testid="studio-block"]')?.closest('nav') ?? document.querySelector('nav')
  return !![...rail.querySelectorAll('a, button')].find((e) => e.getAttribute('data-testid') !== 'studio-block' && (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().startsWith(l))
}, label)
const menuOrder = (page) => page.$$eval('[role="menu"] [data-testid]', (els) => els.map((e) => e.getAttribute('data-testid')).filter((t) => /^(studio-menu-(company|marketplace|reports)|open-settings|sign-out|open-profile)$/.test(t)))   // (Studio menu 2026-11-28, a deliberate change): Reports too
/* (One Settings 2026-11-27, a deliberate change) the rail's places by their key — `company` is the menu's Settings */
const railKeys = (page) => page.$$eval('nav[aria-label="Workspace"] [data-place]', (els) => els.map((e) => e.getAttribute('data-place')))

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const ctx = async (o = {}) => {
    const { uh: inUh, ...rest } = o
    const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...rest })
    if (inUh) await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return { c, p }
  }
  try {
    /* (Studio menu 2026-11-28, a deliberate change) the knob `menu.studio_menu` is retired: a stored value is no longer read — both studios draw the same studio menu (steps 1 · 2) */

    const D = await ctx()
    await step('1 · Demo Studio (the standard): Finance on the rail; Marketplace · Reports · Settings · Sign out in the studio menu (Studio menu 2026-11-28, a deliberate change)', async () => {
      const page = D.p
      await go(page, '/leads')
      const keys = await railKeys(page)
      ok(!keys.includes('company') && !(await railHas(page, 'Settings')) && !(await railHas(page, 'Company')), 'no Settings (Company’s key) on the rail, no "Company" ((Studio menu 2026-11-28, a deliberate change))', keys.join(' · '))
      ok(keys.includes('finance') && !keys.includes('reports'), 'Finance on the rail, Reports in the studio menu ((Studio menu 2026-11-28, a deliberate change))', keys.join(' · '))
      ok(!(await railHas(page, 'Marketplace')), 'no Marketplace on the rail ((Studio menu 2026-11-28, a deliberate change))')
      await page.locator('[data-testid="studio-block"]').click(); await settle(page, 500)
      const order = await menuOrder(page)
      const want = ['open-settings', 'studio-menu-reports', 'studio-menu-marketplace', 'sign-out']   // (r19 2026-12-03, a deliberate change — REG-8197) the menu by frequency
      ok(JSON.stringify(order.filter((t) => want.includes(t) || t === 'studio-menu-company')) === JSON.stringify(want), 'the studio menu: Settings · Reports · Marketplace · Sign out — one Settings row, no Company row ((Studio menu 2026-11-28, a deliberate change); (r19 2026-12-03, a deliberate change — by frequency))', order.join(' · '))
      await shot(page, 'sm-01-demo-studio-menu-1440')
      await page.keyboard.press('Escape')
    })

    const U = await ctx({ uh: true })
    await step('2 · Urban Home Design: Settings and Marketplace off the rail; Marketplace · Settings · Sign out in the studio menu', async () => {
      const page = U.p
      await go(page, '/leads')
      const keys = await railKeys(page)
      ok(!keys.includes('company') && !(await railHas(page, 'Company')) && !(await railHas(page, 'Settings')), 'no Settings (Company’s key) on the rail (One Settings 2026-11-27, a deliberate change)', keys.join(' · '))
      ok(!(await railHas(page, 'Marketplace')), 'no Marketplace on the rail')
      ok(keys.includes('finance') && !keys.includes('reports'), 'Finance on their rail, Reports in the studio menu ((Studio menu 2026-11-28, a deliberate change))', keys.join(' · '))
      await shot(page, 'sm-02-uh-rail-1440', { clip: { x: 0, y: 0, width: 260, height: 1024 } })
      await page.locator('[data-testid="studio-block"]').click(); await settle(page, 500)
      const order = await menuOrder(page)
      const want = ['open-settings', 'studio-menu-reports', 'studio-menu-marketplace', 'sign-out']   // (r19 2026-12-03, a deliberate change — REG-8197) the menu by frequency
      ok(JSON.stringify(order.filter((t) => want.includes(t) || t === 'studio-menu-company')) === JSON.stringify(want), 'Settings · Reports · Marketplace · Sign out — one Settings row, no Company row ((Studio menu 2026-11-28, a deliberate change); (r19 2026-12-03, a deliberate change — by frequency))', order.join(' · '))
      await shot(page, 'sm-03-uh-studio-menu-1440')
      // (One Settings 2026-11-27, a deliberate change) Company's panel went — the studio menu's Settings opens Settings' door (a row of its list)
      await page.locator('[data-testid="open-settings"]').click(); await settle(page, 1200)
      const at = new URL(page.url()).pathname
      ok(/^\/(company\/|settings)/.test(at) && !/^\/company\/(finance|reports)/.test(at), `Settings opens a row of its list (${at}) (One Settings 2026-11-27, a deliberate change)`)
      // Marketplace from the studio menu
      await page.locator('[data-testid="studio-block"]').click(); await settle(page, 400)
      await page.locator('[data-testid="studio-menu-marketplace"]').click(); await settle(page, 1400)
      ok(new URL(page.url()).pathname === '/marketplace', 'Marketplace goes to its page', page.url())
      ok(!(await page.getByText('isn’t on your menu', { exact: false }).count()), '…which opens (the page is not closed)')
      await shot(page, 'sm-05-uh-marketplace-1440')
    })

    await step('3 · Settings › Menu: Marketplace, Reports and Settings under "In the studio menu", not in the top list ((Studio menu 2026-11-28, a deliberate change))', async () => {
      const page = U.p
      await go(page, '/settings?section=menu', 1800)
      const groups = await page.$$eval('[data-testid="menu-places"] [role="rowgroup"]', (gs) => gs.map((g) => ({ label: g.getAttribute('aria-label'), rows: [...g.querySelectorAll('[role="row"]')].map((r) => r.textContent.trim()) })))
      const top = groups.find((g) => g.label === 'Top of the menu'), inMenu = groups.find((g) => g.label === 'In the studio menu')
      ok(!!top && !top.rows.some((r) => /^.?(Company|Marketplace|Reports|Settings)/.test(r.replace(/^[^A-Z]*/, ''))), 'the top list leaves them out ((Studio menu 2026-11-28, a deliberate change): Reports too)', top?.rows.map((r) => r.slice(0, 24)).join(' | '))
      const names = (inMenu?.rows ?? []).map((r) => /^(Marketplace|Reports|Settings|Company)/.exec(r.replace(/^[^A-Z]*/, ''))?.[1]).filter(Boolean)
      ok(JSON.stringify(names) === JSON.stringify(['Settings', 'Reports', 'Marketplace']), 'In the studio menu: Settings, Reports, Marketplace — once, the menu\'s own order ((Studio menu 2026-11-28, a deliberate change); (r19 2026-12-03, a deliberate change — REG-8197))', inMenu?.rows.map((r) => r.slice(0, 40)).join(' | '))
      ok(!!inMenu && inMenu.rows.some((r) => /Marketplace.*Below Settings/.test(r)) && inMenu.rows.some((r) => /Reports.*Below Settings/.test(r)) && inMenu.rows.some((r) => /Settings.*Ticks: who opens its pages/.test(r)), '…each says where it is — Marketplace and Reports below Settings (r19 2026-12-03, a deliberate change), Settings who its ticks open ((Studio menu 2026-11-28, a deliberate change): REG-7195)')
      const prev = await page.$$eval('[data-testid="menu-preview-rail"] li', (ls) => ls.map((l) => l.textContent.trim()))
      /* (One Settings 2026-11-27, a deliberate change) a row's text starts with its glyph's ligature — read from the first capital (the line before this
         read it whole, so it could never match) */
      ok(!prev.some((t) => /^(Company|Marketplace|Reports|Settings)/.test(t.replace(/^[^A-Z]*/, ''))), 'See it as: the rail without them — no Company, Marketplace, Reports or Settings ((Studio menu 2026-11-28, a deliberate change))', prev.join(' · '))
      const g = page.locator('[data-testid="menu-places"] [role="rowgroup"][aria-label="In the studio menu"]')
      await g.scrollIntoViewIfNeeded(); await shot(page, 'sm-06-uh-settings-menu-1440', { fullPage: true })
    })

    await step('4 · Qanvast Ops › Studios: the retired knob is gone from the console ((Studio menu 2026-11-28, a deliberate change))', async () => {
      const page = U.p
      await go(page, '/qanvast-ops/studios', 1500)
      ok(await page.locator('[data-testid="qanvast-knob"]').count() > 0, 'the console lists knobs')
      ok(await page.locator('[data-testid="qanvast-knob"]').filter({ hasText: 'The studio menu holds' }).count() === 0, 'no row "The studio menu holds" — every studio’s studio menu holds Marketplace, Reports and Settings ((Studio menu 2026-11-28, a deliberate change))')
      await shot(page, 'sm-07-uh-console')
    })

    await step('5 · a Designer, whom Urban Home’s menu unticks for Company and Marketplace: neither row — who sees a place moves with it', async () => {
      uh(`update members set is_you = (id = 'germaine')`)
      const page = U.p
      await go(page, '/leads')
      await page.locator('[data-testid="studio-block"]').click(); await settle(page, 500)
      const order = await menuOrder(page)
      const ticks = JSON.parse(uh(`select value from settings where key = 'menu'`)).roles ?? {}
      const sees = (k) => ticks[k]?.Designer !== false
      ok(order.includes('studio-menu-marketplace') === sees('marketplace') && !order.includes('studio-menu-company') && order.includes('open-settings'), `Germaine (Designer): Marketplace only if Designers are ticked for it (${sees('marketplace')}), then Settings — always, never a Company row (One Settings 2026-11-27, a deliberate change)`, order.join(' · '))
      ok(!(await railHas(page, 'Company')) && !(await railHas(page, 'Settings')) && !(await railHas(page, 'Marketplace')), '…and none on the rail')
      await shot(page, 'sm-08-uh-designer-studio-menu-1440')
      await page.keyboard.press('Escape')
      uh(`update members set is_you = (id = '${YOU0}')`)
    })

    for (const [studio, inUh] of [['demo', false], ['uh', true]]) {
      await step(`6 · the phone (${studio}): More and the You sheet`, async () => {
        const P = await ctx({ uh: inUh, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
        const page = P.p
        await go(page, '/leads')
        await page.getByRole('button', { name: /^More/ }).first().click(); await settle(page, 600)
        const more = await page.$$eval('[role="dialog"] a, [role="dialog"] button', (els) => els.map((e) => (e.getAttribute('aria-label') ?? e.textContent).trim()))
        /* (One Settings 2026-11-27, a deliberate change) More's Company row is Settings */
        const hasCo = more.some((t) => /^(Company|Settings)/.test(t)), hasMk = more.some((t) => /^Marketplace/.test(t)), hasRp = more.some((t) => /^Reports/.test(t))
        ok(!hasCo && !hasMk && !hasRp, 'More leaves out Settings, Marketplace and Reports ((Studio menu 2026-11-28, a deliberate change): both studios)', more.join(' · ').slice(0, 300))
        await shot(page, `sm-09-${studio}-390-more`)
        await page.keyboard.press('Escape'); await settle(page, 400)
        await page.locator('[data-testid="phone-avatar"]').click(); await settle(page, 600)
        const order = await menuOrder(page).catch(() => [])
        const youRows = await page.$$eval('[data-testid="studio-menu-marketplace"], [data-testid="studio-menu-reports"], [data-testid="studio-menu-company"], [data-testid="open-settings"]', (els) => els.map((e) => e.getAttribute('data-testid')))
        ok(JSON.stringify(youRows.slice(0, 3)) === JSON.stringify(['open-settings', 'studio-menu-reports', 'studio-menu-marketplace']) && !youRows.includes('studio-menu-company'), 'You: Settings · Reports · Marketplace, no Company row ((Studio menu 2026-11-28, a deliberate change): both studios; (r19 2026-12-03, a deliberate change — REG-8208, by frequency))', youRows.join(' · '))
        if (inUh) {
          await shot(page, 'sm-10-uh-390-you')
          /* (One Settings 2026-11-27, a deliberate change) Company's sheet went: Settings opens Settings' list on a phone */
          await page.locator('[data-testid="open-settings"]').click(); await settle(page, 1200)
          ok(new URL(page.url()).pathname === '/settings', 'Settings opens its list (/settings) (One Settings 2026-11-27, a deliberate change)', page.url())
          await shot(page, 'sm-11-uh-390-settings-list')
        }
        void order
        ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'no sideways scroll')
        await P.c.close()
      })
    }

    await step('7 · the pages stay open in Urban Home Design', async () => {
      const page = U.p
      for (const url of ['/company/profile', '/marketplace']) {
        await go(page, url, 1200)
        ok(new URL(page.url()).pathname === url && !(await page.getByText('isn’t on your menu', { exact: false }).count()), `${url} opens`, page.url())
      }
    })
  } finally {
    uh(`update members set is_you = (id = '${YOU0}')`)
    await browser.close()
    ok(uh(`select value from settings where key = 'knobs'`) === KNOBS0 && uh(`select id from members where is_you = 1`) === YOU0, 'Urban Home’s copy left as found')
    ok(!errs.length, 'no page errors', errs.join(' | '))
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
