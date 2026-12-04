// (REG-7173) One Settings landing — spot checks of the design review's fixes (REG-7165…7172) on the landing build. Writes members.is_you (put back).
const { chromium } = require('playwright')
const path = require('path'), fs = require('fs'), { execSync } = require('child_process')
const [PORT, DB, dir] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('usage: <port> <scratch.db> <shots>'); process.exit(2) }
const BASE = `http://localhost:${PORT}`
fs.mkdirSync(dir, { recursive: true })
const sqlOn = (db) => (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${q.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim()
const demo = sqlOn(DB), uh = sqlOn(`${DB}.studios/urban-home.db`)
let pass = 0, fail = 0
const ok = (c, n, m) => { if (c) { pass++; console.log('  ✓', n) } else { fail++; console.log('  ✗', n, m ?? '') } }
const step = async (n, fn) => { console.log(`— ${n}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e?.message || e).split('\n')[0]) } }
const YOU0 = { demo: demo(`select id from members where is_you = 1`), uh: uh(`select id from members where is_you = 1`) }
const asRole = (run, role) => run(`update members set is_you = (id = (select id from members where role = '${role}' and is_active = 1 order by id limit 1))`)
const putBack = () => { demo(`update members set is_you = (id = '${YOU0.demo}')`); uh(`update members set is_you = (id = '${YOU0.uh}')`) }
const go = async (page, url) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await page.waitForTimeout(900)
  for (const t of ['Got it', 'Not now']) { const b = page.getByRole('button', { name: t }); if (await b.count()) await b.first().click().catch(() => {}) } }
const shot = (page, n) => page.screenshot({ path: path.join(dir, `${n}.png`) }).catch(() => {})

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const open = async (o = {}) => { const { inUh, ...rest } = o
    const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...rest })
    if (inUh) await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e.message))); return { c, p } }
  try {
    for (const [s, run, inUh] of [['demo', demo, false], ['uh', uh, true]]) {
      await step(`${s} · Owner: titles, Templates' count, search finds Reports`, async () => {
        asRole(run, 'Owner')
        const { c, p } = await open({ inUh })
        await go(p, '/company/profile')
        ok(/^Settings · Profile/.test(await p.title()), `${s}: /company/profile's tab reads "Settings · Profile"`, await p.title())
        /* (r19 2026-12-03, a deliberate change — REG-8320) the count is a badge beside the row (Templates' a door of its own), its words in the row's name */
        const cnt = await p.locator('[data-testid="settings-row"][data-row="templates"]').locator('xpath=..').locator('[data-testid="settings-row-count"]').textContent().catch(() => null)
        const named = await p.locator('[data-testid="settings-row"][data-row="templates"]').getAttribute('aria-label').catch(() => null)
        ok(cnt && /1/.test(cnt) && /\(1 approvals?\)$/.test(named ?? ''), `${s}: the Owner sees Templates' approvals count (r19 2026-12-03, a deliberate change)`, `${cnt} · ${named}`)
        /* (r19 2026-12-03, a deliberate change — REG-8312) the search rests as a glyph in the list's head */
        await p.locator('[data-testid="settings-head"] [data-om-search-glyph]').click(); await p.waitForTimeout(200)
        await p.fill('[data-testid="settings-search"] input, input[aria-label="Search settings"]', 'reports')
        await p.waitForTimeout(500)
        const groups = await p.locator('[data-testid="settings-list"]').innerText()
        ok(/Reports · on the menu/.test(groups), `${s}: "reports" finds Reports' pages under "Reports · on the menu"`)
        await shot(p, `${s}-owner-search-reports-1440`)
        await go(p, '/settings?section=quotes')
        ok(/^Settings · (Quote|Quotation) rules/.test(await p.title()), `${s}: a module's tab reads "Settings · Quote rules"`, await p.title())
        await go(p, '/settings?section=menu')
        const tip = p.locator('[data-testid="menu-settings-ticks-tip"]').first()
        ok(await tip.count() > 0, `${s}: Settings › Menu carries the ⓘ beside Settings' row`)
        if (await tip.count()) { await tip.scrollIntoViewIfNeeded(); await tip.hover(); await p.waitForTimeout(700)
          const t = await p.locator('[role="tooltip"]').last().innerText().catch(() => '')
          ok(/Profile/.test(t) && /Materials/.test(t), `${s}: the ⓘ names the pages its ticks open`, t.slice(0, 120))
          await shot(p, `${s}-owner-menu-tip-1440`) }
        await c.close()
      })
      await step(`${s} · Designer: no Templates count, Reports not on the rail, its address gated`, async () => {
        asRole(run, 'Designer')
        const { c, p } = await open({ inUh })
        await go(p, '/company/profile')
        const n = await p.locator('[data-testid="settings-row"][data-row="templates"]').locator('xpath=..').locator('[data-testid="settings-row-count"]').count()   // (r19 2026-12-03, a deliberate change — REG-8320) beside the row
        ok(n === 0, `${s}: a Designer sees no approvals count on Templates`)
        const places = await p.$$eval('nav[aria-label="Workspace"] [data-place]', (els) => els.map((e) => e.getAttribute('data-place')))
        ok(!places.includes('reports'), `${s}: a Designer's rail has no Reports`, places.join(','))
        await go(p, '/company/reports')
        ok(await p.locator('[data-testid="access-gate"]').count() > 0, `${s}: /company/reports meets the house gate`)
        await shot(p, `${s}-designer-reports-gate-1440`)
        await c.close()
      })
    }
    await step('phone 390 · Owner: the list as a page', async () => {
      asRole(demo, 'Owner')
      const { c, p } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      await go(p, '/settings'); await shot(p, 'demo-owner-settings-list-390')
      ok(await p.locator('[data-testid="settings-list-page"]').count() > 0, 'the phone\'s /settings is the list as a page')
      ok(await p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), 'no sideways scroll at 390')
      await c.close()
    })
  } finally { putBack(); await browser.close() }
  ok(errs.length === 0, 'no page errors', errs.slice(0, 3).join(' | '))
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0)
})()
