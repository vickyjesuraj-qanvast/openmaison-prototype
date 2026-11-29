// Page-level parity: every control a page offers at 1440 (a mouse) vs at 390 (touch), plus what each page-level menu (⋮, New ▾, View ▾ …) holds.
// Usage: NODE_PATH=<repo>/node_modules node page-parity.cjs <port> <out.json> [workers] [filter]
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const [PORT, OUT, WORKERS = '3', FILTER = ''] = process.argv.slice(2)
const BASE = `http://localhost:${PORT}`
const ROUTES = require('./routes.cjs').filter((r) => !FILTER || r.includes(FILTER))
const ICONS = new Set(fs.readFileSync(path.join(process.env.REPO || process.cwd(), 'public/fonts/ICONS.txt'), 'utf8').split('\n').map((s) => s.trim()).filter(Boolean))
const norm = (s) => (s || '').split(/\s+/).filter((w) => !(ICONS.has(w) || /^[a-z]+_[a-z_]+$/.test(w))).join(' ')
  .replace(/\(\d[^)]*\)/g, '').replace(/\b\d+\+?\b/g, '#').replace(/ — coming soon.*$/i, '').replace(/[·•]/g, ' ').replace(/\s+/g, ' ').trim()

function collectPage() {
  const SKIP = 'nav[aria-label="Workspace"], nav[aria-label="Primary"], [data-testid="phone-logo"], [class*="mobile-nav-module"], [class*="maison-fab"], [aria-hidden="true"], [inert]'
  const out = []
  for (const el of document.querySelectorAll('a[href], button, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"], input:not([type="hidden"]), select, textarea, summary')) {
    if (el.closest(SKIP)) continue
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue
    const name = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('placeholder') || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 80)
    if (!name) continue
    const inRow = !!el.closest('tr, [role="row"], [data-kb-row], [data-kb-list] > *')
    out.push({ name, inRow, popup: el.getAttribute('aria-haspopup') || '', top: Math.round(r.top) })
  }
  return out
}
function triggers() {
  const SKIP = 'nav[aria-label="Workspace"], nav[aria-label="Primary"], [class*="mobile-nav-module"], [class*="maison-fab"], tr, [role="row"], [data-kb-row], [aria-hidden="true"]'
  const els = [...document.querySelectorAll('button[aria-haspopup], [role="button"][aria-haspopup]')].filter((el) => !el.closest(SKIP) && el.getAttribute('aria-haspopup') !== 'false')
    .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden' })
  els.forEach((el, i) => el.setAttribute('data-parity-trigger', String(i)))
  return els.map((el) => (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60))
}
function collectMenu() {
  const out = []
  for (const root of document.querySelectorAll('[role="menu"], [role="listbox"], [role="dialog"]')) {
    if (root.closest('nav[aria-label="Primary"]')) continue
    for (const el of root.querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], a[href], button')) {
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue
      const name = (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80)
      if (name) out.push(name)
    }
  }
  return out
}
;(async () => {
  const b = await chromium.launch()
  const results = {}
  const jobs = ROUTES.map((r) => r)
  let i = 0
  const run = async (ctx, route) => {
    const p = await ctx.newPage()
    try {
      await p.goto(BASE + route, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1200)
      for (const t of ['Got it', 'Not now']) { const x = p.getByRole('button', { name: t }); if (await x.count()) await x.first().click().catch(() => {}) }
      const controls = await p.evaluate(collectPage)
      const names = await p.evaluate(triggers)
      const menus = {}
      for (let k = 0; k < Math.min(names.length, 10); k++) {
        const t = p.locator(`[data-parity-trigger="${k}"]`)
        if (!(await t.count())) continue
        await t.first().scrollIntoViewIfNeeded().catch(() => {})
        await t.first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(600)
        menus[names[k] || `#${k}`] = await p.evaluate(collectMenu)
        await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(350)
        if (new URL(p.url()).pathname !== new URL(BASE + route).pathname) { await p.goto(BASE + route, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(800); await p.evaluate(triggers) }
      }
      return { final: new URL(p.url()).pathname + new URL(p.url()).search, controls, menus }
    } catch (e) { return { failed: String(e).slice(0, 200) } } finally { await p.close() }
  }
  const worker = async () => {
    const desk = await b.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
    const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    while (i < jobs.length) {
      const route = jobs[i++]
      const d = await run(desk, route), m = await run(phone, route)
      const set = (x) => new Set([...(x.controls || []).map((c) => norm(c.name)), ...Object.values(x.menus || {}).flat().map(norm)].filter(Boolean))
      const ds = set(d), ms = set(m)
      results[route] = { deskOnly: [...ds].filter((n) => !ms.has(n)), phoneOnly: [...ms].filter((n) => !ds.has(n)), desk: d, phone: m }
      console.log(`${Object.keys(results).length}/${jobs.length} ${route} desk-only ${results[route].deskOnly.length}`)
    }
  }
  await Promise.all(Array.from({ length: +WORKERS }, worker))
  fs.writeFileSync(OUT, JSON.stringify(results, null, 1))
  await b.close()
})()
