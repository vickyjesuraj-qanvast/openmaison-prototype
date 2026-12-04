// The studio menu for every studio + the open list (REG-7194…7198, 2026-11-28). Vicky: "there are two settings: one outside and one inside the
// studio popover. I just want one and that should be inside the popover as it is today and remove from the sidebar. Also, move the marketplace and
// report inside the popover window" — and "go with your recommendations on the open list". The rules it asserts, in both studios:
//   A · the rail has no Settings, Marketplace or Reports (Finance stays); the studio menu reads Your profile · Marketplace · Reports · Settings ·
//       Sign out — ONE Settings row, wearing what waits there, the studio block its count; Marketplace and Reports go to their pages
//   B · a Designer: no Reports row where no report opens for them (REG-7165), Marketplace by the menu's ticks, one Settings row
//   C · Accounting: Finance on the rail, Reports in the studio menu; on a phone Reports stays on their dock and the You sheet doesn't repeat it
//   D · the phone: More leaves the three out; the You sheet holds them
//   E · Settings › Menu: the top list leaves them out; "In the studio menu" lists Marketplace · Reports · Settings (once); Settings' line
//       "Ticks: who opens its pages" (the words it had on the rail) in one line at 1440 and 1280, two at most at 1024 and 768 (REG-7195)
//   F · Qanvast Ops › Studios no longer lists "The studio menu holds" (the knob is retired)
//   G · a long tooltip wraps inside the screen under a pointer (≤ 320 + its marker); a short one stays one line (REG-7196)
//   H · a project's own ⋮ says "Project rules" and opens Settings › Project rules (REG-7197)
//   I · each studio gates by its own member: the demo viewing as Marketing leaves Urban Home's Owner on Finance, and the other way (REG-7198)
// Usage: NODE_PATH=<repo>/node_modules node verify-sm2.cjs <port> <scratch.db> [shotDir] — never local.db; it moves `members.is_you` in each
// studio and puts it back.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-sm2.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const UH_DB = `${DB}.studios/urban-home.db`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sq = (db, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`).toString().trim()
const DBS = { demo: DB, uh: UH_DB }
const YOU0 = { demo: sq(DB, 'select id from members where is_you = 1'), uh: sq(UH_DB, 'select id from members where is_you = 1') }
const as = (studio, id) => sq(DBS[studio], `update members set is_you = (id = '${id}')`)
const putBack = () => { as('demo', YOU0.demo); as('uh', YOU0.uh) }
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1300) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms)
  for (const t of ['Got it', 'Not now']) { const b = page.getByRole('button', { name: t }); if (await b.count()) await b.first().click().catch(() => {}) } }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const railKeys = (page) => page.$$eval('nav[aria-label="Workspace"] [data-place]', (els) => els.map((e) => e.getAttribute('data-place')))
const railWords = (page) => page.$$eval('nav[aria-label="Workspace"] a, nav[aria-label="Workspace"] button', (els) => els.filter((e) => e.getAttribute('data-testid') !== 'studio-block').map((e) => (e.getAttribute('aria-label') ?? e.textContent ?? '').trim()))
const menuOrder = (page) => page.$$eval('[data-testid]', (els) => els.map((e) => e.getAttribute('data-testid')).filter((t) => /^(studio-menu-(company|marketplace|reports)|open-settings|sign-out|open-profile)$/.test(t)))
const settingsRows = (page) => page.$$eval('[role="menu"] [role="menuitem"], [role="dialog"] a, [role="dialog"] button', (els) => els.filter((e) => /^(settings)?Settings/.test((e.textContent ?? '').trim())).length)
const STUDIOS = { demo: { uh: false, designer: 'sarah' }, uh: { uh: true, designer: 'germaine' } }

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
    for (const [studio, S] of Object.entries(STUDIOS)) {
      await step(`A · ${studio}, Owner, 1440: the rail without Settings, Marketplace and Reports; the studio menu holds them, one Settings row`, async () => {
        const { c, p } = await ctx({ uh: S.uh })
        await go(p, '/leads')
        const keys = await railKeys(p), words = await railWords(p)
        ok(!keys.some((k) => ['company', 'marketplace', 'reports', 'settings'].includes(k)), 'no Settings, Marketplace or Reports on the rail', keys.join(' · '))
        ok(!words.some((w) => /^(Settings|Marketplace|Reports)\b/.test(w)), '…by their words either', words.join(' · ').slice(0, 300))
        ok(keys.includes('finance'), 'Finance stays on the rail', keys.join(' · '))
        await shot(p, `sm2-a-${studio}-rail-1440`, { clip: { x: 0, y: 0, width: 280, height: 1024 } })
        const block = p.locator('[data-testid="studio-block"]')
        const blockLabel = await block.getAttribute('aria-label')
        await block.click(); await settle(p, 500)
        const order = await menuOrder(p)
        const want = ['open-profile', 'open-settings', 'studio-menu-reports', 'studio-menu-marketplace', 'sign-out']   // (r19 2026-12-03, a deliberate change — REG-8197) by frequency
        ok(JSON.stringify(order) === JSON.stringify(want), 'Your profile · Settings · Reports · Marketplace · Sign out (r19 2026-12-03, a deliberate change)', order.join(' · '))
        ok(await settingsRows(p) === 1, 'one Settings row', String(await settingsRows(p)))
        const settingsText = (await p.locator('[data-testid="open-settings"]').innerText()).replace(/\s+/g, ' ')
        const n = /(\d+) approvals?/.exec(settingsText)?.[1]
        ok(!!n && new RegExp(`\\(Settings: ${n} approvals?\\)`).test(blockLabel ?? ''), `Settings' row wears what waits (${n}), the studio block says it`, `${settingsText} | ${blockLabel}`)
        await shot(p, `sm2-a-${studio}-studio-menu-1440`)
        await p.locator('[data-testid="studio-menu-reports"]').click(); await settle(p, 1400)
        ok(/^\/company\/reports(\/|$)/.test(new URL(p.url()).pathname) && !(await p.getByTestId('access-gate').count()), 'Reports goes to its page, open', p.url())
        await p.locator('[data-testid="studio-block"]').click(); await settle(p, 400)
        await p.locator('[data-testid="studio-menu-marketplace"]').click(); await settle(p, 1400)
        ok(new URL(p.url()).pathname === '/marketplace' && !(await p.getByTestId('access-gate').count()), 'Marketplace goes to its page, open', p.url())
        await p.locator('[data-testid="studio-block"]').click(); await settle(p, 400)
        await p.locator('[data-testid="open-settings"]').click(); await settle(p, 1400)
        ok(/^\/(company\/(?!finance|reports)|settings)/.test(new URL(p.url()).pathname), 'Settings opens a row of its list', p.url())
        await c.close()
      })

      await step(`B · ${studio}, a Designer: one Settings row; Reports only where a report opens; Marketplace by the ticks`, async () => {
        as(studio, S.designer)
        try {
          const { c, p } = await ctx({ uh: S.uh })
          await go(p, '/leads')
          const keys = await railKeys(p)
          ok(!keys.some((k) => ['company', 'marketplace', 'reports'].includes(k)), 'none of them on the rail', keys.join(' · '))
          await p.locator('[data-testid="studio-block"]').click(); await settle(p, 500)
          const order = await menuOrder(p)
          const ticks = JSON.parse(sq(DBS[studio], `select coalesce((select value from settings where key = 'menu'), '{}')`) || '{}').roles ?? {}
          ok(order.includes('studio-menu-marketplace') === (ticks.marketplace?.Designer !== false), `Marketplace only where Designers are ticked (${ticks.marketplace?.Designer !== false})`, order.join(' · '))
          const reportsOpen = await (async () => { const q = await ctx({ uh: S.uh }); await go(q.p, '/company/reports', 900); const open = !(await q.p.getByTestId('access-gate').count()); await q.c.close(); return open })()
          ok(order.includes('studio-menu-reports') === reportsOpen, `Reports only where a report opens for them (${reportsOpen})`, order.join(' · '))
          ok(order.includes('open-settings') && await settingsRows(p) === 1, 'one Settings row', order.join(' · '))
          await shot(p, `sm2-b-${studio}-designer-studio-menu-1440`)
          await c.close()
        } finally { putBack() }
      })

      await step(`C · ${studio}, Accounting: Finance on the rail, Reports in the studio menu; a phone keeps Reports on the dock, not twice`, async () => {
        as(studio, 'priya')
        try {
          const { c, p } = await ctx({ uh: S.uh })
          await go(p, '/company/finance')
          const keys = await railKeys(p)
          ok(keys.includes('finance') && !keys.includes('reports') && !keys.includes('company'), 'Finance on the rail, no Reports or Settings there', keys.join(' · '))
          await p.locator('[data-testid="studio-block"]').click(); await settle(p, 500)
          const order = await menuOrder(p)
          ok(order.includes('studio-menu-reports') && order.includes('open-settings'), 'the studio menu: Reports, Settings', order.join(' · '))
          await c.close()
          const P = await ctx({ uh: S.uh, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
          await go(P.p, '/company/finance')
          const dock = await P.p.$$eval('nav[aria-label="Primary"] > a, nav[aria-label="Primary"] > button', (els) => els.map((e) => (e.textContent ?? '').trim()))
          ok(dock.some((t) => /Reports/.test(t)), 'their dock keeps Reports (C15)', dock.join(' · '))
          await P.p.locator('[data-testid="phone-avatar"]').click(); await settle(P.p, 600)
          const you = await menuOrder(P.p)
          ok(!you.includes('studio-menu-reports') && you.includes('open-settings'), 'the You sheet: Settings, no second Reports', you.join(' · '))
          await shot(P.p, `sm2-c-${studio}-accounting-390-you`)
          await P.c.close()
        } finally { putBack() }
      })

      await step(`D · ${studio}, the phone: More leaves them out, the You sheet holds them`, async () => {
        const P = await ctx({ uh: S.uh, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
        const page = P.p
        await go(page, '/leads')
        await page.getByRole('button', { name: /^More/ }).first().click(); await settle(page, 600)
        const more = await page.$$eval('[role="dialog"] a, [role="dialog"] button', (els) => els.map((e) => (e.getAttribute('aria-label') ?? e.textContent).trim()))
        ok(!more.some((t) => /^(Settings|Marketplace|Reports)\b/.test(t)), 'More: no Settings, Marketplace or Reports', more.join(' · ').slice(0, 300))
        await page.keyboard.press('Escape'); await settle(page, 400)
        await page.locator('[data-testid="phone-avatar"]').click(); await settle(page, 600)
        const you = await menuOrder(page)
        ok(JSON.stringify(you.filter((t) => t !== 'open-profile' && t !== 'sign-out')) === JSON.stringify(['open-settings', 'studio-menu-reports', 'studio-menu-marketplace']), 'You: Settings · Reports · Marketplace (r19 2026-12-03, a deliberate change — REG-8208)', you.join(' · '))
        await shot(page, `sm2-d-${studio}-390-you`)
        ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'no sideways scroll at 390')
        await P.c.close()
      })

      await step(`E · ${studio}, Settings › Menu: "In the studio menu" holds Marketplace · Reports · Settings; Settings' line fits`, async () => {
        /* (r19 2026-12-03, a deliberate change — REG-8334) under a finger at ≤1024 a Settings help is a 14 sentence (never under 14), so the
           narrow name cell takes "Ticks: who opens its pages" on three lines there */
        for (const [w, most] of [[1440, 1], [1280, 1], [1024, 3], [768, 3]]) {
          const touch = w <= 1024
          const { c, p } = await ctx({ uh: S.uh, viewport: { width: w, height: 1024 }, ...(touch ? { isMobile: true, hasTouch: true } : {}) })
          await go(p, '/settings?section=menu', 1800)
          const groups = await p.$$eval('[data-testid="menu-places"] [role="rowgroup"]', (gs) => gs.map((g) => ({ label: g.getAttribute('aria-label'), rows: [...g.querySelectorAll('[role="row"]')].map((r) => r.textContent.trim().replace(/^[^A-Z]*/, '')) })))
          const top = groups.find((g) => g.label === 'Top of the menu'), inMenu = groups.find((g) => g.label === 'In the studio menu')
          if (w === 1440) {
            ok(!!top && !top.rows.some((r) => /^(Settings|Marketplace|Reports)/.test(r)), 'the top list leaves them out', top?.rows.map((r) => r.slice(0, 20)).join(' | '))
            const names = (inMenu?.rows ?? []).map((r) => /^(Marketplace|Reports|Settings)/.exec(r)?.[1]).filter(Boolean)
            ok(JSON.stringify(names) === JSON.stringify(['Settings', 'Reports', 'Marketplace']), 'In the studio menu: Settings · Reports · Marketplace — the menu\'s own order, Settings once (r19 2026-12-03, a deliberate change — REG-8197)', (inMenu?.rows ?? []).map((r) => r.slice(0, 50)).join(' | '))
            ok((inMenu?.rows ?? []).some((r) => /^Settings.*Ticks: who opens its pages/.test(r)) && !(inMenu?.rows ?? []).some((r) => /ticks: its pages/.test(r)), 'Settings: "Ticks: who opens its pages" (no more "ticks: its pages")')
            ok(await p.locator('[data-testid="menu-settings-ticks-tip"]').count() === 1, '…with its ⓘ')
          }
          const line = p.locator('[data-testid="menu-places"] [role="rowgroup"][aria-label="In the studio menu"] [role="row"]').filter({ hasText: 'who opens its pages' }).first()
          const lines = await line.evaluate((r) => { const h = [...r.querySelectorAll('span')].find((s) => /^Ticks: who opens its pages/.test(s.textContent.trim())); if (!h) return -1; const lh = parseFloat(getComputedStyle(h).lineHeight) || 16; return Math.round(h.getBoundingClientRect().height / lh) }).catch(() => -1)
          ok(lines >= 1 && lines <= most, `${w}: Settings' line in ${lines} line(s), ${most} at most`)
          if (w === 1440 || w === 768) { const g = p.locator('[data-testid="menu-places"] [role="rowgroup"][aria-label="In the studio menu"]'); await g.scrollIntoViewIfNeeded().catch(() => {}); await shot(p, `sm2-e-${studio}-settings-menu-${w}`) }
          await c.close()
        }
      })
    }

    await step('F · Qanvast Ops › Studios: the retired knob is gone from the console', async () => {
      const { c, p } = await ctx({ uh: true })
      await go(p, '/qanvast-ops/studios', 1500)
      ok(await p.locator('[data-testid="qanvast-knob"]').count() > 0, 'the console lists knobs')
      ok(await p.locator('[data-testid="qanvast-knob"]').filter({ hasText: 'The studio menu holds' }).count() === 0, 'no "The studio menu holds" row')
      await c.close()
    })

    await step('G · a long tooltip wraps inside the screen under a pointer; a short one keeps one line', async () => {
      for (const w of [1440, 1024]) {
        const { c, p } = await ctx({ viewport: { width: w, height: 900 } })
        await go(p, '/company/finance/vendors', 1500)
        for (const id of ['vendor-chips-tip', 'vendor-to-pay-tip']) {
          const t = p.getByTestId(id).first()
          if (!(await t.count())) { ok(false, `${w}: ${id} on the page`); continue }
          await t.scrollIntoViewIfNeeded(); await t.hover(); await p.waitForTimeout(900)
          const r = await p.locator('[role="tooltip"]').last().evaluate((e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, w: b.width, h: b.height } })
          ok(r.l >= 0 && r.r <= w && r.w <= 328 && r.h > 40, `${w}: ${id}'s bubble wraps inside the screen (${Math.round(r.l)}…${Math.round(r.r)}, ${Math.round(r.w)} × ${Math.round(r.h)})`)
          if (id === 'vendor-to-pay-tip') await shot(p, `sm2-g-tip-${w}`)
          await p.mouse.move(2, 2); await p.waitForTimeout(400)
        }
        await c.close()
      }
      const { c, p } = await ctx()
      await go(p, '/leads')
      const tile = p.locator('[data-search-tile]').first()
      await tile.hover(); await p.waitForTimeout(900)
      const short = p.locator('[role="tooltip"]').last()
      if (await short.count()) {
        const r = await short.evaluate((e) => { const b = e.querySelector('span'); const lh = parseFloat(getComputedStyle(b).lineHeight) || 16; return { lines: Math.round((b.getBoundingClientRect().height - 8) / lh), text: b.textContent } })
        ok(r.lines === 1, `a short bubble ("${r.text}") keeps one line`, JSON.stringify(r))
      } else ok(true, 'the search tile shows no bubble (nothing to compare)')
      await c.close()
    })

    for (const [studio, S] of Object.entries(STUDIOS)) {
      await step(`H · ${studio}: a project's own ⋮ says "Project rules" and opens Settings › Project rules`, async () => {
        const id = sq(DBS[studio], 'select id from projects where deleted_at is null order by created_at limit 1')
        const { c, p } = await ctx({ uh: S.uh })
        await go(p, `/projects/${id}`, 1600)
        await p.locator('button[aria-label="More options"]').first().click(); await settle(p, 500)
        const door = p.locator('[data-testid="settings-door"]')
        ok(await door.count() === 1 && (await door.innerText()).trim() === 'Project rules', 'the door reads "Project rules"', await door.count() ? await door.innerText() : 'none')
        ok(await p.locator('[role="menuitem"]').filter({ hasText: /^Project settings$/ }).count() === 0, 'no "Project settings" on a project’s own ⋮')
        await shot(p, `sm2-h-${studio}-project-kebab-1440`)
        await door.click(); await settle(p, 1500)
        const u = new URL(p.url())
        ok(u.pathname === '/settings' && u.searchParams.get('section') === 'projects' && (u.searchParams.get('from') ?? '').startsWith(`/projects/${id}`), 'it opens Settings › Project rules with Back to the project', p.url())
        await c.close()
      })
    }

    await step('I · each studio gates by its own member (View as never crosses studios)', async () => {
      for (const [viewing, other] of [['demo', 'uh'], ['uh', 'demo']]) {
        as(viewing, 'nurul')   // Marketing: Finance is closed to them
        try {
          const { c, p } = await ctx({ uh: other === 'uh' })
          await go(p, '/company/finance', 1000)
          ok(/^\/company\/finance\//.test(new URL(p.url()).pathname) && !(await p.getByTestId('access-gate').count()), `${viewing} viewing as Marketing: ${other}'s Owner still opens Finance`, p.url())
          await c.close()
          const V = await ctx({ uh: viewing === 'uh' })
          await go(V.p, '/company/finance', 1000)
          ok(await V.p.getByTestId('access-gate').count() === 1, `…and ${viewing} itself shows Marketing the gate`)
          await V.c.close()
        } finally { putBack() }
      }
    })
  } finally {
    putBack()
    await browser.close()
    ok(sq(DB, 'select id from members where is_you = 1') === YOU0.demo && sq(UH_DB, 'select id from members where is_you = 1') === YOU0.uh, 'both studios left on their own member')
    ok(!errs.length, 'no page errors', errs.join(' | '))
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
