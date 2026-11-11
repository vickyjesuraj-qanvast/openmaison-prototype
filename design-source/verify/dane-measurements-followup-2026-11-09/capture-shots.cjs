// Screenshots of Dane's Measurements follow-up (e2bf3b3b) on a scratch build — Duplicate, the tint, the exclusion's ⋮ and Rename, the phone sheet.
const { chromium } = require('playwright')
const BASE = 'http://localhost:3011', Q = 'd751c689-287e-4e9c-aeb3-0db38219fda1'
const OUT = process.argv[2]
const settle = async (p, ms = 700) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
const log = (...a) => console.log(...a)
;(async () => {
  const browser = await chromium.launch()
  const errors = []
  const desk = await (await browser.newContext({ viewport: { width: 1440, height: 1024 } })).newPage()
  desk.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  await desk.goto(`${BASE}/quotes/${Q}`); await settle(desk, 1500)
  const t = desk.locator('#section-areas button[aria-controls="section-areas-body"]').first()
  if ((await t.getAttribute('aria-expanded').catch(() => 'true')) === 'false') { await t.click(); await settle(desk, 600) }
  // an exclusion, Windows, off the wall area
  await desk.getByTestId('areas-create').click(); await desk.waitForTimeout(300); await desk.getByTestId('areas-add-measure').click(); await settle(desk, 400)
  await desk.getByRole('dialog').getByLabel('What to exclude').fill('Windows')
  await desk.screenshot({ path: `${OUT}/d1-add-exclusion-dialog-1440.png` })
  await desk.getByTestId('areas-measure-save').click(); await settle(desk, 1200)
  const cell = desk.getByLabel(/^Windows of Kitchen in/).first()
  await cell.scrollIntoViewIfNeeded(); await cell.click(); await desk.waitForTimeout(150); await cell.fill('1.2'); await cell.press('Tab'); await settle(desk, 1200)
  await desk.mouse.move(5, 5); await desk.waitForTimeout(300)
  await desk.getByTestId('areas-table').scrollIntoViewIfNeeded()
  await desk.locator('#section-areas').screenshot({ path: `${OUT}/d2-tint-and-info-1440.png` })
  // the exclusion's head ⋮
  const key = await desk.locator('[data-testid^="areas-measure-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')).find((x) => /^areas-measure-[^-]+$/.test(x) || /^areas-measure-m/.test(x)))
  log('measure button', key)
  const more = desk.getByRole('button', { name: 'Windows options' }).first()
  await more.click(); await desk.waitForTimeout(400)
  log('menu:', (await desk.getByRole('menuitem').allInnerTexts()).map((s) => s.trim()).join(' | '))
  await desk.screenshot({ path: `${OUT}/d3-exclusion-menu-1440.png` })
  await desk.getByRole('menuitem', { name: 'Rename', exact: true }).click(); await desk.waitForTimeout(500)
  await desk.screenshot({ path: `${OUT}/d4-rename-dialog-1440.png` })
  await desk.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click(); await desk.waitForTimeout(400)
  // tick two rooms → the bulk bar
  const boxes = desk.getByRole('checkbox', { name: /^Select (?!all)/ })
  await boxes.nth(0).click({ force: true }); await boxes.nth(1).click({ force: true }); await desk.waitForTimeout(500)
  log('bar:', await desk.getByRole('button', { name: 'Duplicate' }).count())
  await desk.screenshot({ path: `${OUT}/d5-bulk-bar-1440.png` })
  // phone: the room's sheet in groups
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage()
  phone.on('pageerror', (e) => errors.push(`390: ${e.message}`))
  await phone.goto(`${BASE}/quotes/${Q}?edit=areas`); await settle(phone, 1500)
  await phone.getByTestId('areas-card').filter({ hasText: 'Kitchen' }).first().locator('button').first().click(); await phone.waitForTimeout(800)
  const sheet = phone.getByTestId('areas-sheet')
  log('sheet groups:', (await sheet.locator('h3').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim()).join(' | '))
  await phone.screenshot({ path: `${OUT}/p1-room-sheet-390.png` })
  await sheet.evaluate((el) => { const s = el.querySelector('[class*="body"]') || el; s.scrollTop = s.scrollHeight })
  await phone.waitForTimeout(400)
  await phone.screenshot({ path: `${OUT}/p2-room-sheet-end-390.png` })
  log('errors:', errors.length ? errors.join(' / ') : 'none')
  await browser.close()
})().catch((e) => { console.error('FAILED', e.message); process.exit(1) })
