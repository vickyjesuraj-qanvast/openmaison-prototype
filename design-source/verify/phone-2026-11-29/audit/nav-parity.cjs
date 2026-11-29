// Nav parity: what the desk's rail + studio menu + Apps popover offer vs what the phone's bar + dock + More + You + Apps sheets offer, per role, both studios.
// Usage: NODE_PATH=<repo>/node_modules node nav-parity.cjs <port> <scratch.db> <out.json>
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const fs = require('fs')
const [PORT, DB, OUT] = process.argv.slice(2)
if (/local\.db$/.test(DB)) process.exit(2)
const BASE = `http://localhost:${PORT}`
const sqlOn = (db) => (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${q.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim()
const STUDIOS = { demo: sqlOn(DB), uh: sqlOn(`${DB}.studios/urban-home.db`) }
const YOU0 = Object.fromEntries(Object.entries(STUDIOS).map(([k, run]) => [k, run(`select id from members where is_you = 1`)]))
const ROLES = ['Owner', 'Admin', 'Manager', 'Designer', 'Marketing', 'Accounting']
const norm = (s) => (s || '').replace(/^[a-z_]+ (?=[A-Z0-9])/, '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/\d+\+?/g, '').replace(/\s+/g, ' ').replace(/ — coming soon.*$/i, '').trim()
const settle = (p, ms = 600) => p.waitForLoadState('networkidle').catch(() => {}).then(() => p.waitForTimeout(ms))
const collect = (p, sel) => p.evaluate((sel) => {
  const out = []
  for (const root of document.querySelectorAll(sel)) for (const el of root.querySelectorAll('a[href], button, [role="menuitem"], [role="menuitemcheckbox"]')) {
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden') continue
    const name = (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim()
    if (!name) continue
    out.push({ name, href: el.getAttribute('href') || '' })
  }
  return out
}, sel)
const openAndCollect = async (p, trigger, sel) => {
  const t = p.locator(trigger).first(); if (!(await t.count())) return null
  await t.click().catch(() => {}); await p.waitForTimeout(700)
  const items = await collect(p, sel)
  await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(400)
  return items
}
;(async () => {
  const b = await chromium.launch()
  const result = {}
  try {
    for (const [studio, run] of Object.entries(STUDIOS)) for (const role of ROLES) {
      const id = run(`select id from members where role = '${role}' and is_active = 1 order by id limit 1`)
      if (!id) continue
      run(`update members set is_you = (id = '${id}')`)
      const key = `${studio}/${role}`; result[key] = {}
      const cookies = studio === 'uh' ? [{ name: 'om_open_studio', value: 'urban-home', url: BASE }] : []
      /* desk */
      { const c = await b.newContext({ viewport: { width: 1440, height: 1024 } }); if (cookies.length) await c.addCookies(cookies)
        const p = await c.newPage(); await p.goto(BASE + '/dashboard', { waitUntil: 'networkidle' }); await settle(p)
        for (const t of ['Got it', 'Not now']) { const x = p.getByRole('button', { name: t }); if (await x.count()) await x.first().click().catch(() => {}) }
        result[key].rail = await collect(p, 'nav[aria-label="Workspace"]')
        result[key].studioMenu = await openAndCollect(p, '[data-testid="studio-block"]', '[role="menu"], [role="dialog"]')
        result[key].apps = await openAndCollect(p, 'nav[aria-label="Workspace"] [data-place="tools"]', '[role="menu"], [role="dialog"]')
        await c.close() }
      /* phone */
      { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); if (cookies.length) await c.addCookies(cookies)
        const p = await c.newPage(); await p.goto(BASE + '/dashboard', { waitUntil: 'networkidle' }); await settle(p)
        for (const t of ['Got it', 'Not now']) { const x = p.getByRole('button', { name: t }); if (await x.count()) await x.first().click().catch(() => {}) }
        result[key].bar = await p.evaluate(() => [...document.querySelectorAll('header a[href], header button')].filter((e) => e.getBoundingClientRect().width > 2 && e.getBoundingClientRect().top < 70).map((e) => ({ name: (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim(), href: e.getAttribute('href') || '' })))
        result[key].dock = await collect(p, 'nav[aria-label="Primary"]')
        result[key].more = await openAndCollect(p, 'nav[aria-label="Primary"] button[aria-haspopup="dialog"]', '[role="dialog"][aria-label="More"]')
        result[key].you = await openAndCollect(p, '[data-testid="phone-avatar"]', '[role="menu"], [role="dialog"]')
        result[key].appsSheet = await openAndCollect(p, 'nav[aria-label="Primary"] [data-place="tools"]', '[role="menu"], [role="dialog"]')
        if (!result[key].appsSheet) { await p.locator('nav[aria-label="Primary"] button[aria-haspopup="dialog"]').first().click().catch(() => {}); await p.waitForTimeout(600)
          const row = p.locator('[role="dialog"][aria-label="More"] [data-place="tools"], [role="dialog"][aria-label="More"] button:has-text("Apps")').first()
          if (await row.count()) { await row.click().catch(() => {}); await p.waitForTimeout(800); result[key].appsSheet = await collect(p, '[role="menu"], [role="dialog"]'); await p.keyboard.press('Escape').catch(() => {}) } }
        await c.close() }
      const desk = new Set([...(result[key].rail || []), ...(result[key].studioMenu || []), ...(result[key].apps || [])].map((x) => norm(x.name)))
      const phone = new Set([...(result[key].bar || []), ...(result[key].dock || []), ...(result[key].more || []), ...(result[key].you || []), ...(result[key].appsSheet || [])].map((x) => norm(x.name)))
      result[key].deskOnly = [...desk].filter((n) => !phone.has(n))
      result[key].phoneOnly = [...phone].filter((n) => !desk.has(n))
      console.log(key, '\n  desk only:', result[key].deskOnly.join(' | '), '\n  phone only:', result[key].phoneOnly.join(' | '))
    }
  } finally {
    for (const [s, run] of Object.entries(STUDIOS)) run(`update members set is_you = (id = '${YOU0[s]}')`)
    fs.writeFileSync(OUT, JSON.stringify(result, null, 1)); await b.close()
  }
})()
