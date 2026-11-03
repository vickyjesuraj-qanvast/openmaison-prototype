// V1 (2026-11-02) — the Items table's inspector, before (old controls) and after (new): shots + the canvas each state prints.
// MODE=old|new  BASE=http://localhost:PORT  OUT=<dir>   node states-v1-items-pane.cjs   (old = a server on the code before V1; each on a
// fresh scratch copy of the baseline — the editor autosaves a draft), then node compare-states.cjs <OUT>. Run 2026-11-02: all 7 states SAME.
const { chromium } = require('playwright')
const fs = require('fs')
const MODE = process.env.MODE || 'new', BASE = process.env.BASE, OUT = process.env.OUT
const TPL = process.env.TPL || '7ab7bfe7-3d8b-4e3c-a6ec-0285274c1de6'   // Default Quote PDF
fs.mkdirSync(OUT, { recursive: true })
const wait = (p, ms = 1100) => p.waitForTimeout(ms)
async function sw(scope, name) { const input = scope.getByRole('switch', { name }).first(); await input.locator('xpath=ancestor::label[1]').click().catch(async () => { await input.click({ force: true }) }) }
async function pick(page, scope, label, option) { await scope.getByRole('combobox', { name: new RegExp('^' + label) }).first().click(); await page.getByRole('option', { name: option, exact: true }).first().click() }

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await ctx.newPage()
  page.setDefaultTimeout(15000)
  await page.goto(`${BASE}/templates/${TPL}`); await page.locator('[data-page]').first().waitFor({ timeout: 90000 }); await wait(page, 1500)
  const hint = page.getByRole('button', { name: 'Got it' }); if (await hint.count()) await hint.click()
  await page.locator('[role=list][aria-label="On the page"]').getByText('Items table', { exact: true }).first().click()
  const insp = page.getByTestId('inspector'); await insp.waitFor(); await wait(page, 800)
  const more = async () => { const b = insp.getByRole('button', { name: /More options/ }).first(); if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click(); await wait(page, 300) }
  const sig = async () => {
    const text = (await page.locator('[data-page]').allInnerTexts()).join('\n')
    return { pages: await page.locator('[data-page]').count(), sums: await page.locator('[data-page] tr[data-sum]').count(), bandAmounts: await page.locator('[data-page] [data-band-amount]').count(),
      optHead: await page.locator('[data-page] tr[data-head] td').filter({ hasText: /^Optional$/ }).count(), optBand: /Optional Works/i.test(text) ? (text.match(/Optional Works/gi) || []).length : 0,
      limewash: (text.match(/limewash/gi) || []).length, text }
  }
  const out = {}
  await insp.screenshot({ path: `${OUT}/${MODE}-01-inspector-top.png` })
  if (MODE === 'old') {
    await more()
    const subSw = insp.getByRole('switch', { name: /Sub-total under each section/ }).first()
    await subSw.scrollIntoViewIfNeeded(); await wait(page, 300)
    await insp.screenshot({ path: `${OUT}/old-02-amounts.png` })
    // sub-totals: none (as stored) → after the items → in the heading → both → back to none
    out['sub:none'] = await sig()
    await sw(insp, /Sub-total under each section/); await wait(page)
    await insp.getByText('After the items', { exact: true }).first().click(); await wait(page); out['sub:row'] = await sig()
    await insp.getByText('In the heading', { exact: true }).first().click(); await wait(page); out['sub:band'] = await sig()
    await insp.getByText('Both', { exact: true }).first().click(); await wait(page); out['sub:both'] = await sig()
    await sw(insp, /Sub-total under each section/); await wait(page)
    // optional: a section at the end (as stored) → hidden → back on → the Optional price column
    const optSw = insp.getByRole('switch', { name: /Optional works section/ }).first()
    await optSw.scrollIntoViewIfNeeded(); await wait(page, 300)
    await insp.screenshot({ path: `${OUT}/old-03-optional.png` })
    out['opt:section'] = await sig()
    await sw(insp, /Optional works section/); await wait(page); out['opt:hidden'] = await sig()
    await sw(insp, /Optional works section/); await wait(page)
    const card = insp.getByTestId('column-card').filter({ hasText: 'Optional price' })
    await card.scrollIntoViewIfNeeded(); await sw(card, 'Print the Optional price column'); await wait(page); out['opt:table'] = await sig()
  } else {
    const group = insp.getByRole('radiogroup', { name: 'Optional items' })
    out['sub:none'] = await sig()
    await pick(page, insp, 'Sub-totals', 'After each section'); await wait(page); out['sub:row'] = await sig()
    await insp.screenshot({ path: `${OUT}/new-02-subtotals-row.png` })
    await pick(page, insp, 'Sub-totals', 'In the section heading'); await wait(page); out['sub:band'] = await sig()
    await insp.screenshot({ path: `${OUT}/new-03-subtotals-band.png` })
    await pick(page, insp, 'Sub-totals', 'Both'); await wait(page); out['sub:both'] = await sig()
    await pick(page, insp, 'Sub-totals', 'None'); await wait(page)
    await group.scrollIntoViewIfNeeded()
    out['opt:section'] = await sig()
    await insp.screenshot({ path: `${OUT}/new-04-optional-section.png` })
    await group.getByRole('radio', { name: /Not printed/ }).click(); await wait(page); out['opt:hidden'] = await sig()
    await insp.screenshot({ path: `${OUT}/new-05-optional-hidden.png` })
    await group.getByRole('radio', { name: /In the table/ }).click(); await wait(page); out['opt:table'] = await sig()
    await insp.screenshot({ path: `${OUT}/new-06-optional-table.png` })
    // the direct path the spec's "left as is" broke: Hidden → In the table prints the optional lines in the table
    await group.getByRole('radio', { name: /A section at the end/ }).click(); await wait(page); out['opt:section-again'] = await sig()
  }
  fs.writeFileSync(`${OUT}/${MODE}-states.json`, JSON.stringify(out, null, 1))
  for (const [k, v] of Object.entries(out)) console.log(MODE, k.padEnd(18), `pages ${v.pages} · sums ${v.sums} · band amounts ${v.bandAmounts} · Optional head ${v.optHead} · "Optional Works" ${v.optBand} · limewash ${v.limewash}`)
  await browser.close()
})().catch((e) => { console.error(e); process.exit(1) })
