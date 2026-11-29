// (REG-7173) One Settings landing — Settings › Menu's ⓘ beside Settings' row: its bubble on one line inside the window at 1440 and 1280, both studios; the row at rest.
const { chromium } = require('playwright')
const path = require('path'), fs = require('fs'), { execSync } = require('child_process')
const [PORT, DB, dir] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) process.exit(2)
const BASE = `http://localhost:${PORT}`
fs.mkdirSync(dir, { recursive: true })
let pass = 0, fail = 0
const ok = (c, n, m) => { if (c) { pass++; console.log('  ✓', n) } else { fail++; console.log('  ✗', n, m ?? '') } }
;(async () => {
  const b = await chromium.launch()
  for (const [s, inUh] of [['demo', false], ['uh', true]]) for (const w of [1440, 1280]) {
    const c = await b.newContext({ viewport: { width: w, height: 900 } })
    if (inUh) await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    const p = await c.newPage()
    await p.goto(`${BASE}/settings?section=menu`, { waitUntil: 'networkidle' }); await p.waitForTimeout(900)
    for (const t of ['Got it', 'Not now']) { const x = p.getByRole('button', { name: t }); if (await x.count()) await x.first().click().catch(() => {}) }
    const tip = p.locator('[data-testid="menu-settings-ticks-tip"]').first()
    await tip.scrollIntoViewIfNeeded(); await p.mouse.move(5, 5); await p.waitForTimeout(300)
    const row = p.locator('[data-testid="menu-row-company"]').first()
    const rb = await row.boundingBox()
    if (rb) await p.screenshot({ path: path.join(dir, `${s}-row-rest-${w}.png`), clip: { x: Math.max(0, rb.x - 8), y: rb.y - 8, width: Math.min(w - rb.x + 8, rb.width + 16), height: rb.height + 16 } })
    const ib = await tip.boundingBox(), lb = await row.locator('span').first().boundingBox()
    ok(ib && lb && ib.y + ib.height / 2 >= lb.y && ib.y + ib.height / 2 <= lb.y + lb.height + 2, `${s} ${w}: the ⓘ sits on the name's line`, JSON.stringify({ ib, lb }))
    await tip.hover(); await p.waitForTimeout(700)
    const bub = p.locator('[role="tooltip"]').last()
    const bb = await bub.boundingBox()
    ok(bb && bb.x >= 0 && bb.x + bb.width <= w, `${s} ${w}: the bubble sits inside the window`, JSON.stringify(bb))
    // (Studio menu 2026-11-28, a deliberate change — REG-7196: every bubble is as wide as its words up to 320, then wraps; this ⓘ wraps too)
    ok(bb && bb.width <= 320.5 && bb.height > 40, `${s} ${w}: …as wide as 320 at most, its words wrapping inside it`, JSON.stringify(bb))
    if (bb) await p.screenshot({ path: path.join(dir, `${s}-tip-${w}.png`), clip: { x: 0, y: Math.max(0, bb.y - 90), width: w, height: 160 } })
    await c.close()
  }
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0)
})()
