// V1 (2026-11-02) — the new Items inspector: the cards close up, the drawer (≤1199), a touch tablet, a phone (read-only), dark tokens,
// one pick = one undo step, Reset this block + Undo, and the canvas for each Optional items look.  BASE=… OUT=… node verify-v1-items-pane.cjs
// (against `next start` on a fresh scratch copy of the baseline; 2026-11-02: 13/13)
const { chromium } = require('playwright')
const fs = require('fs')
const BASE = process.env.BASE, OUT = process.env.OUT
const TPL = '7ab7bfe7-3d8b-4e3c-a6ec-0285274c1de6'
fs.mkdirSync(OUT, { recursive: true })
const results = []
const ok = (name, pass, note = '') => { results.push({ name, pass }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? ' — ' + note : ''}`) }
const wait = (p, ms = 1100) => p.waitForTimeout(ms)
async function pick(page, scope, label, option) { await scope.getByRole('combobox', { name: new RegExp('^' + label) }).first().click(); await page.getByRole('option', { name: option, exact: true }).first().click() }
async function open(page, viaCanvas = false) {
  await page.goto(`${BASE}/templates/${TPL}`); await page.locator('[data-page]').first().waitFor({ timeout: 90000 }); await wait(page, 1500)
  const hint = page.getByRole('button', { name: 'Got it' }); if (await hint.count()) await hint.click()
  if (viaCanvas) { await page.getByRole('button', { name: 'Page', exact: true }).first().click(); await wait(page, 600); await page.locator('[role=list][aria-label="On the page"]').getByText('Items table', { exact: true }).first().click() }
  else await page.locator('[role=list][aria-label="On the page"]').getByText('Items table', { exact: true }).first().click()
  await wait(page, 900)
}
const look = (insp) => insp.getByRole('radiogroup', { name: 'Optional items' })
const checked = async (insp) => (await look(insp).getByRole('radio', { checked: true }).innerText()).trim()

;(async () => {
  const browser = await chromium.launch()
  /* ── 1440, at 2x: the cards close up, then undo / reset ── */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 }, deviceScaleFactor: 2 })
    const page = await ctx.newPage(); page.setDefaultTimeout(15000)
    await open(page)
    const insp = page.getByTestId('inspector')
    ok('the Optional items group is three radios, one checked', await look(insp).getByRole('radio').count() === 3 && await look(insp).getByRole('radio', { checked: true }).count() === 1, await checked(insp))
    ok('the old controls are gone from More options', await (async () => { await insp.getByRole('button', { name: /More options/ }).first().click(); await wait(page, 300); const t = await insp.innerText(); await insp.getByRole('button', { name: /More options/ }).first().click(); return !/Sub-total under each section|Sub-total sits|Optional works section|The Optional price column is on/.test(t) })())
    const pics = await look(insp).locator('img').evaluateAll((els) => els.map((e) => ({ w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, done: e.complete && e.naturalWidth > 0 })))
    ok('each card carries its drawing, 80 × 56, loaded', pics.length === 3 && pics.every((p) => p.w === 80 && p.h === 56 && p.done), JSON.stringify(pics))
    const heights = await look(insp).getByRole('radio').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
    ok('every card is a 36+ target', heights.every((h) => h >= 36), heights.join(' · '))
    await look(insp).screenshot({ path: `${OUT}/cards-1440@2x.png` })
    // one pick = one undo step
    await look(insp).getByRole('radio', { name: /Not printed/ }).click(); await wait(page)
    const afterPick = await checked(insp)
    await page.keyboard.press('Meta+z'); await wait(page)
    ok('⌘Z after a pick puts the previous look back in one step', /Not printed/.test(afterPick) && /A section at the end/.test(await checked(insp)), `${afterPick} → ${await checked(insp)}`)
    await pick(page, insp, 'Sub-totals', 'Both'); await wait(page)
    const subAfter = await insp.getByRole('combobox', { name: /^Sub-totals/ }).innerText()
    await page.keyboard.press('Meta+z'); await wait(page)
    ok('⌘Z after a Sub-totals pick puts None back in one step', /Both/.test(subAfter) && /None/.test(await insp.getByRole('combobox', { name: /^Sub-totals/ }).innerText()))
    // Reset this block, then Undo
    await look(insp).getByRole('radio', { name: /In the table/ }).click(); await wait(page)
    await pick(page, insp, 'Sub-totals', 'In the section heading'); await wait(page)
    await insp.getByRole('button', { name: /More options/ }).first().click(); await wait(page, 300)
    await insp.getByRole('button', { name: 'Reset this block' }).first().click(); await page.getByText('Items table reset', { exact: false }).first().waitFor(); await wait(page)
    const reset = { look: await checked(insp), sub: await insp.getByRole('combobox', { name: /^Sub-totals/ }).innerText() }
    await page.getByRole('button', { name: 'Undo' }).last().click(); await wait(page)
    const undone = { look: await checked(insp), sub: await insp.getByRole('combobox', { name: /^Sub-totals/ }).innerText() }
    ok('Reset this block puts a new block\'s looks back (A section at the end · After each section); Undo returns In the table · In the section heading',
      /A section at the end/.test(reset.look) && /After each section/.test(reset.sub) && /In the table/.test(undone.look) && /In the section heading/.test(undone.sub), `${JSON.stringify(reset)} → ${JSON.stringify(undone)}`)
    // the canvas for each look: the sample's optional lines (limewash · self-levelling)
    const canvasAt = async (name) => { const l = page.locator('[data-page]').getByText(/limewash|Optional Works/i).first(); if (await l.count()) { await l.scrollIntoViewIfNeeded(); await wait(page, 300) } await page.locator('main, body').first().screenshot({ path: `${OUT}/${name}.png` }) }
    await canvasAt('canvas-in-the-table-1440')
    await look(insp).getByRole('radio', { name: /A section at the end/ }).click(); await wait(page); await canvasAt('canvas-section-at-the-end-1440')
    await look(insp).getByRole('radio', { name: /Not printed/ }).click(); await wait(page)
    const lime = await page.locator('[data-page]').getByText(/limewash/i).count()
    ok('Not printed: no optional line on the page', lime === 0, `${lime}`)
    // (his review calls) the Optional price card only with In the table, no switch; the out-of-the-totals line
    const optCard = () => insp.getByTestId('column-card').filter({ hasText: 'Optional price' })
    const awayWhileNot = await optCard().count()
    await look(insp).getByRole('radio', { name: /In the table/ }).click(); await wait(page)
    const shownInTable = await optCard().count(), cardSwitch = await optCard().getByRole('switch').count()
    ok('the Optional price card shows only with In the table, with no switch of its own', awayWhileNot === 0 && shownInTable === 1 && cardSwitch === 0, `${awayWhileNot} → ${shownInTable}, switches ${cardSwitch}`)
    ok('one line says optional lines stay out of the totals', (await insp.getByText('Optional lines are always out of the totals.').count()) === 1)
    await page.locator('[data-page]').first().scrollIntoViewIfNeeded(); await page.screenshot({ path: `${OUT}/canvas-hidden-1440.png` })
    // dark tokens: the drawings carry their own paper
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await wait(page, 400)
    await look(insp).screenshot({ path: `${OUT}/cards-dark-1440@2x.png` })
    await ctx.close()
  }
  /* ── ≤1199: the inspector is a drawer (360) ── */
  {
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } })
    const page = await ctx.newPage(); page.setDefaultTimeout(15000)
    await open(page, true)
    const drawer = page.getByRole('dialog', { name: /Edit/ })
    const insp = page.getByTestId('inspector')
    ok('1100: the Items block opens in the drawer with Sub-totals and Optional items', await insp.getByRole('combobox', { name: /^Sub-totals/ }).count() === 1 && await look(insp).getByRole('radio').count() === 3)
    const overflow = await look(insp).evaluate((el) => el.scrollWidth > el.clientWidth + 1)
    ok('1100: the cards fit the drawer', !overflow)
    await look(insp).scrollIntoViewIfNeeded(); await wait(page, 300)
    await (await drawer.count() ? drawer.first() : insp).screenshot({ path: `${OUT}/drawer-1100.png` })
    await ctx.close()
  }
  /* ── a touch tablet, upright ── */
  {
    const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
    const page = await ctx.newPage(); page.setDefaultTimeout(15000)
    await open(page, true)
    const insp = page.getByTestId('inspector')
    const heights = await look(insp).getByRole('radio').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
    ok('768 touch: three cards, each 44+ tall', heights.length === 3 && heights.every((h) => h >= 44), heights.join(' · '))
    await look(insp).getByRole('radio', { name: /In the table/ }).tap(); await wait(page)
    ok('768 touch: a tap picks a look', /In the table/.test(await checked(insp)))
    await look(insp).scrollIntoViewIfNeeded(); await wait(page, 300)
    await page.screenshot({ path: `${OUT}/tablet-768-touch.png` })
    await ctx.close()
  }
  /* ── a phone: the editor is a view, no inspector ── */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const page = await ctx.newPage(); page.setDefaultTimeout(15000)
    await page.goto(`${BASE}/templates/${TPL}`); await page.locator('[data-page]').first().waitFor({ timeout: 90000 }); await wait(page, 1500)
    const note = await page.getByText('Templates are edited on a tablet or computer').count()
    ok('390: the editor is a view on a phone — no inspector to show', note >= 1 && await page.getByTestId('inspector').count() === 0)
    await page.screenshot({ path: `${OUT}/phone-390.png` })
    await ctx.close()
  }
  await browser.close()
  const failed = results.filter((r) => !r.pass).length
  console.log(`\n${results.length - failed}/${results.length} passed`)
  process.exit(failed ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
