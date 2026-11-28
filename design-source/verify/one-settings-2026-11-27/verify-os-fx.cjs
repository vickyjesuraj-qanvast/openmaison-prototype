// (One Settings 2026-11-28, fx13-f + sw-r4 — Vicky: "go with your recommendations", option 1) Settings' list beside a row leaves its tables a
// 1074 frame at 1440: each table rests its lowest columns where that frame is narrower than it needs, read as the window less the list
// (`DeskInset`, components/om/table-columns.ts); the bank's tools take their own line where its card is narrower than its tracks. Asserts:
//  A · at 1440 with a mouse, both studios: the ten Settings tables (Members, the Price book's Items and Sections, Templates' six libraries,
//      Materials) fit their frame in list view, each resting exactly its columns
//  B · the rests follow the frame, not a number: at 1680 (a 1314 frame) every default column is back and every table still fits
//  C · nothing lost: a rested column waits unticked in Column settings; ticked, it shows and stays (a saved set wins)
//  D · 1280 and 1025 with a mouse: the same rests; where a table still runs past, its band draws nothing at rest
//  E · a touch tablet's set is untouched (1024 × 768 touch: Items keeps Markup and Trade)
//  F · 768 touch: the question bank's tools on a line of their own, Delete inside its card, the switches in their columns; from 1025 one line
//  G · 390 phone: no page runs sideways
//  H · the ghost (the server's markup, scripts held) rests what its page rests, and fits the same frame; at 1680 and on a touch tablet it draws all
// Run against `next start` on a scratch copy of the demo DB — never local.db. It writes nothing to the DB.
// Usage: NODE_PATH=<repo>/node_modules node verify-os-fx.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-os-fx.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more).slice(0, 1400)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const go = async (page, url, ms = 1200) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const away = async (page) => { await page.mouse.move(720, 4).catch(() => {}); await page.evaluate(() => document.activeElement?.blur?.()); await page.waitForTimeout(300) }
const listView = async (page) => {
  const t = page.getByRole('radio', { name: 'List view' }).or(page.getByRole('button', { name: 'List view' })).first()
  if (await t.count()) { await t.click().catch(() => {}); await page.waitForTimeout(900) }
}

/* [name, url, list view?, the columns that rest at 1440 in the frame, the columns that must stay] */
const TABLES = [
  ['Members', '/company/members', false, [], ['member', 'role', 'reportsTo']],
  ['Items', '/company/price-book', false, ['markup', 'category'], ['name', 'status', 'unit', 'cost', 'price', 'subCategory']],
  ['Sections', '/company/price-book/sections', false, ['tags', 'items'], ['name', 'property', 'total', 'used', 'updated', 'by']],
  ['Templates › Quotes', '/company/templates/quotes', true, ['by'], ['name', 'status', 'used', 'paper', 'updated']],
  ['Templates › Contracts', '/company/templates/contracts', true, ['by'], ['name', 'excerpt', 'used', 'updated']],
  ['Templates › To-dos', '/company/templates/tasks', true, ['by'], ['name', 'steps', 'keeps', 'used', 'updated']],
  ['Templates › T&Cs', '/company/templates/terms', true, ['by', 'updated'], ['name', 'kind', 'excerpt', 'used']],
  ['Templates › Payments', '/company/templates/payments', true, ['by'], ['name', 'split', 'milestones', 'used', 'updated']],
  ['Templates › Schedules', '/company/templates/schedules', true, ['by', 'updated'], ['name', 'milestones', 'span', 'used']],
  ['Materials', '/company/materials', true, ['updated'], ['name', 'colour', 'category', 'finish', 'book']],
]
/* the page's band tables: the scroller's client and scroll widths, the head's column keys, the band's shadow at rest */
const tablesOn = (page) => page.evaluate(() => {
  const out = []
  for (const t of document.querySelectorAll('[role="table"]')) {
    if (!t.getBoundingClientRect().width) continue
    let s = t; while (s && s !== document.body) { const ox = getComputedStyle(s).overflowX; if (ox === 'auto' || ox === 'scroll') break; s = s.parentElement }
    if (!s || s === document.body) s = t
    const head = t.querySelector('[role="row"]')
    const keys = head ? [...head.children].filter((c) => c.getBoundingClientRect().width > 0).map((c) => c.getAttribute('data-col')).filter(Boolean) : []
    const isBand = (el) => [...el.classList].some((c) => /table-core-module__\w+__band$/.test(c))
    const shadows = [...t.querySelectorAll('[role="row"]')].filter((r) => isBand(r) && getComputedStyle(r, '::after').boxShadow !== 'none').length
    out.push({ label: t.getAttribute('aria-label'), client: s.clientWidth, scroll: s.scrollWidth, keys, shadows })
  }
  return out
})
const firstTable = async (page) => (await tablesOn(page))[0] ?? { keys: [], client: 0, scroll: 0, shadows: 0 }
const ctxFor = (browser, studio, width, height, touch) => browser.newContext({ viewport: { width, height }, ...(touch ? { isMobile: true, hasTouch: true } : {}) })
  .then(async (c) => { if (studio === 'urban-home') await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }]); return c })

;(async () => {
  const browser = await chromium.launch()
  try {
    await step('A · at 1440 with a mouse every Settings table fits its frame, each resting exactly its columns (both studios)', async () => {
      for (const studio of ['demo', 'urban-home']) {
        const ctx = await ctxFor(browser, studio, 1440, 1000); const p = await ctx.newPage()
        for (const [name, url, list, rests, stays] of TABLES) {
          await go(p, url); if (list) await listView(p); await away(p)
          const t = await firstTable(p)
          ok(t.scroll <= t.client + 1 && t.shadows === 0, `${studio} · ${name}: fits its frame (${t.scroll} in ${t.client}), no band at rest`, t)
          ok(rests.every((k) => !t.keys.includes(k)) && stays.every((k) => t.keys.includes(k)), `${studio} · ${name}: rests ${rests.join(' · ') || 'nothing'}, keeps ${stays.join(' · ')}`, t.keys)
          if (studio === 'demo' && ['Items', 'Sections', 'Templates › T&Cs', 'Members'].includes(name)) await shot(p, `osfx-1440-${name.replace(/\W+/g, '-').toLowerCase()}`)
        }
        await ctx.close()
      }
    })

    await step('B · the rests follow the frame: at 1680 (a 1314 frame) every default column is back and each table still fits', async () => {
      const ctx = await ctxFor(browser, 'demo', 1680, 1000); const p = await ctx.newPage()
      for (const [name, url, list, rests] of TABLES) {
        if (!rests.length) continue
        await go(p, url); if (list) await listView(p); await away(p)
        const t = await firstTable(p)
        ok(rests.every((k) => t.keys.includes(k)) && t.scroll <= t.client + 1, `1680 · ${name}: ${rests.join(' · ')} back, fits (${t.scroll} in ${t.client})`, t)
      }
      await go(p, '/company/price-book'); await away(p); await shot(p, 'osfx-1680-items')
      await ctx.close()
    })

    await step('C · nothing lost: Items’ Markup and Trade wait unticked in Column settings; ticked, Markup shows and stays', async () => {
      const ctx = await ctxFor(browser, 'demo', 1440, 1000); const p = await ctx.newPage()
      await go(p, '/company/price-book')
      await p.getByRole('button', { name: 'Column settings' }).first().click(); await p.waitForTimeout(600)
      const drawer = p.getByRole('dialog').last()
      const box = (label) => drawer.getByRole('switch', { name: `Show ${label} column`, exact: true }).first()   // the DS Switch (column-settings.tsx)
      const markup = box('Markup'), trade = box('Trade')
      ok((await markup.count()) === 1 && !(await markup.isChecked()) && (await trade.count()) === 1 && !(await trade.isChecked()), 'Column settings lists Markup and Trade, unticked', [await markup.count(), await trade.count()])
      await markup.locator('xpath=ancestor::label[1]').click().catch(() => markup.click({ force: true })); await p.waitForTimeout(500)   // the DS Switch's input is hidden: its label takes the press
      await p.getByRole('button', { name: 'Done' }).last().click().catch(() => {}); await p.waitForTimeout(600)
      ok((await firstTable(p)).keys.includes('markup'), 'ticked, Markup shows at 1440')
      await go(p, '/company/price-book')
      ok((await firstTable(p)).keys.includes('markup'), 'and stays after a reload: a saved set wins over the rest')
      await ctx.close()
    })

    await step('D · 1280 and 1025 with a mouse: the same rests, and where a table still runs past its band draws nothing at rest', async () => {
      for (const w of [1280, 1025]) {
        const ctx = await ctxFor(browser, 'demo', w, 900); const p = await ctx.newPage()
        for (const [name, url, list, rests] of TABLES) {
          await go(p, url); if (list) await listView(p); await away(p)
          const t = await firstTable(p)
          ok(rests.every((k) => !t.keys.includes(k)) && t.shadows === 0, `${w} · ${name}: rests ${rests.join(' · ') || 'nothing'}, no band at rest (${t.scroll} in ${t.client})`, t)
        }
        await ctx.close()
      }
    })

    await step('E · a touch tablet’s set is untouched: 1024 × 768 touch, Items keeps Markup and Trade', async () => {
      const ctx = await ctxFor(browser, 'demo', 1024, 768, true); const p = await ctx.newPage()
      await go(p, '/company/price-book')
      const t = await firstTable(p)
      ok(t.keys.includes('markup') && t.keys.includes('category'), 'touch 1024: Markup and Trade shown', t.keys)
      await ctx.close()
    })

    await step('F · the question bank: 768 touch, its tools on a line of their own inside the card; from 1025 the one line', async () => {
      const bank = (p) => p.evaluate(() => {
        const t = document.querySelector('[role="table"][aria-label="Questions"]'); if (!t) return null
        const tr = t.getBoundingClientRect()
        const rows = [...t.querySelectorAll('[data-testid="bank-question"]')]
        const row = rows[0]; if (!row) return { rows: 0 }
        const del = row.querySelector('button[aria-label^="Delete “"]')
        const cells = [...row.children]
        const lead = cells[0].getBoundingClientRect(), tools = cells[cells.length - 1].getBoundingClientRect(), req = row.querySelector('[aria-label$=" required"]')?.closest('[role="cell"]')?.getBoundingClientRect()
        return { rows: rows.length, delOut: del ? Math.round(del.getBoundingClientRect().right - tr.right) : null, ownLine: tools.top >= lead.bottom - 1, reqIn: !!req && req.right <= tr.right + 0.5 && req.top < lead.bottom }
      })
      const ctx = await ctxFor(browser, 'demo', 768, 1024, true); const p = await ctx.newPage()
      await go(p, '/company/questionnaire')
      const b = await bank(p)
      ok(b && b.rows > 0 && b.delOut !== null && b.delOut <= 0 && b.ownLine && b.reqIn, '768 touch: Delete inside the card, the tools on their own line, Required beside the question', b)
      await shot(p, 'osfx-bank-768')
      await ctx.close()
      for (const w of [1025, 1440]) {
        const c2 = await ctxFor(browser, 'demo', w, 900); const p2 = await c2.newPage()
        await go(p2, '/company/questionnaire')
        const d = await bank(p2)
        ok(d && d.rows > 0 && d.delOut <= 0 && !d.ownLine, `${w}: the bank's row is one line, Delete inside`, d)
        await c2.close()
      }
    })

    await step('G · 390 phone: no Settings page runs sideways', async () => {
      const ctx = await ctxFor(browser, 'demo', 390, 844, true); const p = await ctx.newPage()
      const bad = []
      for (const [name, url] of [...TABLES.map(([n, u]) => [n, u]), ['Bank', '/company/questionnaire']]) {
        await go(p, url, 900)
        const over = await p.evaluate(() => document.scrollingElement.scrollWidth - innerWidth)
        if (over > 0) bad.push({ name, over })
      }
      ok(bad.length === 0, '390: every page within the screen', bad)
      await ctx.close()
    })

    await step('H · the ghost (the server’s markup) rests what its page rests and fits the same frame; at 1680 and on a touch tablet it draws all', async () => {
      const ghostOf = async (url, width, height, touch) => {
        const ctx = await ctxFor(browser, 'demo', width, height, touch); const p = await ctx.newPage()
        await p.route((u) => u.href === BASE + url, async (route) => {
          const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, '')
          await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } })
        })
        await p.goto(BASE + url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(900)
        const g = await p.evaluate(() => {
          const card = [...document.querySelectorAll('[data-band-fit][aria-hidden]')].find((c) => c.getBoundingClientRect().width > 0)
          if (!card) return null
          const head = card.firstElementChild
          return { cells: [...head.children].filter((c) => getComputedStyle(c).display !== 'none').length, client: card.clientWidth, scroll: card.scrollWidth, rests: card.getAttribute('data-ghost-rests') }
        })
        if (width === 1440 && !touch) await shot(p, `osfx-ghost-${url.split('/').pop()}-1440`)
        await ctx.close()
        return g
      }
      const pageCells = async (url, width) => { const ctx = await ctxFor(browser, 'demo', width, 1000); const p = await ctx.newPage(); await go(p, url); const t = await firstTable(p); await ctx.close(); return t.keys.length }
      for (const [name, url, all] of [['Items', '/company/price-book', 8], ['Sections', '/company/price-book/sections', 8]]) {
        const g = await ghostOf(url, 1440, 1000, false), n = await pageCells(url, 1440)
        ok(g && g.rests && g.cells === n && g.scroll <= g.client + 1, `${name} 1440: the ghost draws the page's ${n} columns and fits (${g?.scroll} in ${g?.client})`, { g, n })
        const w = await ghostOf(url, 1680, 1000, false)
        ok(w && w.cells === all, `${name} 1680: the ghost draws all ${all}`, w)
        const t = await ghostOf(url, 1024, 768, true)
        ok(t && t.cells === all, `${name} touch 1024: the ghost draws all ${all}, as the tablet's set`, t)
      }
    })
  } finally {
    await browser.close()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
