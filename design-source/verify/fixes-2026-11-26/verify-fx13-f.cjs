// Vicky's fixes (2026-11-26) — round 13, lane F: round 12's "your call" 2 · 3 · 4 · 5 · 7, his "fix these". One block per item, each asserting the
// rule as built:
//  F1 · at 1440 with a mouse, every table that wears the parked actions' band fits its frame with its default columns — no sideways scroll, no
//       band shadow at rest (Meeting Copilot and Projects first; Apps › Quotes and Contracts, a lead's tabs, Files, the Price book, the galleries,
//       X-Ray, the Planner), both studios; the band still comes where the frame is narrower (1280); the columns that left the default set wait,
//       unticked, in Column settings; a ghost's band casts its shadow only below the width its page's table needs
//  F2 · the report tiles stand at their height before round 12 (the compact size: 12/16 in, 4 between lines, the figure h3, captions 12) in the one
//       look (white, the hairline, radius 8); the Projects listing keeps the listing's tile; no figure runs out of its tile
//  F3 · a studio's own long stage reads whole in its chip — the Leads listing's column grows to it (desk and touch tablet), a phone's card wraps
//       its words rather than cut them, the Kanban's head and the lead's header too; a stage of ~20 capitals still lets the six fit 1440
//  F4 · the Kanban's column heads are the stage chip in its tone with "· n" after it; a touch tablet's card carries the chip; the lead's and the
//       project's header button reads "Stage:" + the chip + the chevron (its name, its press and its menu unchanged)
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it writes (a studio stage, one lead moved into it) is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-fx13-f.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-fx13-f.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more).slice(0, 900)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 600) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const away = async (page) => { await page.mouse.move(720, 4).catch(() => {}); await page.evaluate(() => document.activeElement?.blur?.()); await page.waitForTimeout(400) }
const one = (q) => sql(q).split('\n')[0] ?? ''

const OLIVIA = one(`select id from leads where name = 'Olivia Martinez' and deleted_at is null limit 1`)
const PRIYA = one(`select l.id from leads l join meetings m on m.lead_id = l.id where l.deleted_at is null and l.direct = 0 and l.stage <> 'Won' limit 1`)
const PROJ = one(`select id from projects where deleted_at is null and stage = 'in_progress' order by number limit 1`)
const XRAY = one(`select id from quote_comparisons where deleted_at is null order by created_at limit 1`)
const MEI = one(`select id from leads where stage = 'On Hold' and deleted_at is null and direct = 0 order by name desc limit 1`)

/* every table on the page that wears the band (the table core's `.band`): its scroller's overflow and the band's shadow at rest */
const bandTables = (page) => page.evaluate(() => {
  const isBand = (el) => [...el.classList].some((c) => /table-core-module__\w+__band$/.test(c))
  const out = new Map()
  for (const el of document.querySelectorAll('[role="row"]')) {
    if (!isBand(el) || !el.getBoundingClientRect().width) continue
    /* the frame: the table core's card turns its overflow on only once it runs past (use-overflow-x), so the nearest scroller above the row, or
       the table itself (whose scrollWidth still counts what runs past it) */
    const table = el.closest('[role="table"]')
    let s = el.parentElement
    while (s && s !== document.body) { const ox = getComputedStyle(s).overflowX; if (ox === 'auto' || ox === 'scroll') break; s = s.parentElement }
    if (!s || s === document.body) s = table
    if (!s) continue
    const t = out.get(s) ?? { label: (s.closest('[role="table"]') ?? s.querySelector('[role="table"]'))?.getAttribute('aria-label') ?? '?', client: s.clientWidth, scroll: s.scrollWidth, shadow: 0, rows: 0 }
    t.rows++
    if (getComputedStyle(el, '::after').boxShadow !== 'none') t.shadow++
    out.set(s, t)
  }
  return [...out.values()]
})
const listView = async (page) => {
  const t = page.getByRole('radio', { name: 'List view' }).or(page.getByRole('button', { name: 'List view' })).first()
  if (await t.count()) { await t.click().catch(() => {}); await page.waitForTimeout(900) }
}
/* the band tables a desk opens, both studios — [name, url, list view?] */
const BAND_PAGES = () => [
  ['Leads', '/leads?view=table'], ['To-dos', '/tasks'], ['Apps › Quotes', '/quotes'], ['Apps › Contracts', '/contracts'], ['Meeting Copilot', '/meetings'],
  ['Projects', '/projects'], ['Members', '/company/members'],
  ['a lead\'s Quotes', `/leads/${OLIVIA}/quotes`], ['a lead\'s Contracts', `/leads/${OLIVIA}/contracts`], ['a lead\'s Files', `/leads/${OLIVIA}/files`, true],
  ...(PRIYA ? [['a lead\'s Meetings', `/leads/${PRIYA}/meetings`]] : []),
  ['a project\'s Meetings', `/projects/${PROJ}/meetings`], ['a project\'s Files', `/projects/${PROJ}/files`, true],
  ['Price book › Items', '/company/price-book'], ['Price book › Sections', '/company/price-book/sections'],
  ['Templates › Quotes', '/company/templates/quotes', true], ['Templates › Contracts', '/company/templates/contracts', true], ['Templates › To-dos', '/company/templates/tasks', true],
  ['Templates › T&Cs', '/company/templates/terms', true], ['Templates › Payments', '/company/templates/payments', true], ['Templates › Schedules', '/company/templates/schedules', true],
  ['Materials', '/company/materials', true], ['AI Visualizer', '/visualizer', true], ['Space Planner', '/planner', true],
  ...(XRAY ? [['an X-Ray reading', `/quote-x-ray/${XRAY}`]] : []),
]

/* every StatTile: its look, size and metrics */
const tiles = (page) => page.evaluate(() => {
  const isTile = (e) => [...e.classList].some((c) => /stat-tile-module__\w+__tile$/.test(c))
  return [...document.querySelectorAll('[class*="stat-tile-module__"]')].filter((e) => isTile(e) && e.getBoundingClientRect().height > 0).map((t) => {
    const cs = getComputedStyle(t)
    const v = [...t.children].find((c) => [...c.classList].some((x) => /__value$/.test(x)))
    const helps = [...t.querySelectorAll('[class*="__help"]')].filter((c) => [...c.classList].some((x) => /__help$/.test(x)))
    const r = t.getBoundingClientRect(), vr = v?.getBoundingClientRect()
    return { size: t.dataset.size ?? null, look: t.dataset.look ?? null, tone: t.dataset.tone ?? null, fit: t.dataset.fit ?? null, pad: `${cs.paddingTop} ${cs.paddingLeft}`, gap: cs.rowGap, bg: cs.backgroundColor, ring: cs.boxShadow !== 'none', radius: cs.borderTopLeftRadius, valuePx: v ? parseFloat(getComputedStyle(v).fontSize) : null, helpPx: helps.map((h) => parseFloat(getComputedStyle(h).fontSize)), h: Math.round(r.height), fits: !vr || (vr.right <= r.right + 0.5 && (v.scrollWidth <= v.clientWidth + 1)) }
  })
})

/* a chip (the DS Tag) inside `sel`: whole (no word cut), and inside its box */
const chipsIn = (page, sel, boxSel) => page.locator(sel).evaluateAll((els, boxSel) => els.map((el) => {
  const t = el.matches('[class*="_tag_"]') ? el : el.querySelector('[class*="_tag_"][data-appearance]')
  if (!t) return null
  const span = t.querySelector('span') ?? t
  const box = boxSel ? el.closest(boxSel) : null
  const tr = t.getBoundingClientRect(), br = box?.getBoundingClientRect()
  return { text: t.textContent.trim(), color: t.dataset.color ?? null, whole: span.scrollWidth <= span.clientWidth + 1 && t.scrollWidth <= t.clientWidth + 1, inBox: !br || (tr.right <= br.right + 0.5 && tr.left >= br.left - 0.5), lines: Math.round(tr.height / 12 - 0.6) || 1, h: Math.round(tr.height) }
}), boxSel)

;(async () => {
  const browser = await chromium.launch()
  const KEEP = { stages: one(`select value from settings where key = 'lead_stages'`) }
  const putStages = (v) => (v ? sql(`insert or replace into settings (key, value, updated_at) values ('lead_stages', '${v.replace(/'/g, "''")}', strftime('%s','now'))`) : sql(`delete from settings where key = 'lead_stages'`))
  const MOVER = one(`select id from leads where stage = 'Met' and deleted_at is null and direct = 0 order by name limit 1`)
  const MOVER_STAGE = 'Met'
  try {
    await step('F1 · at 1440 with a mouse every band table fits its frame with its default columns — no sideways scroll, no band shadow at rest (both studios)', async () => {
      for (const studio of ['demo', 'urban-home']) {
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
        if (studio === 'urban-home') await ctx.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
        const p = await ctx.newPage()
        const bad = [], seen = []
        for (const [name, url, list] of BAND_PAGES()) {
          await go(p, url); if (list) await listView(p); await away(p)
          const ts = await bandTables(p)
          for (const t of ts) { seen.push(name); if (t.scroll > t.client + 1 || t.shadow > 0) bad.push({ name, ...t }) }
        }
        ok(seen.length >= 20, `${studio}: ${seen.length} band tables measured`, seen)
        ok(bad.length === 0, `${studio}: every one fits its frame at 1440, its band without a shadow at rest`, bad)
        if (studio === 'demo') { await go(p, '/meetings'); await away(p); await shot(p, 'fx13f-meetings-1440'); await go(p, '/projects'); await away(p); await shot(p, 'fx13f-projects-1440') }
        else { await go(p, '/projects'); await away(p); await shot(p, 'fx13f-projects-urban-home-1440') }
        await ctx.close()
      }
    })

    /* (the Projects polish 2026-11-26, a deliberate change — D2) the Projects listing fits its frame at every desk width now (columns rest below
       1350 and 1220), and where a table still runs past (Apps › Quotes at 1280) the band draws nothing at rest — its plate and shadow come on the
       row under the pointer (components/om/table-core.module.css) */
    await step('F1 · where the frame is narrower (Apps › Quotes at 1280) the table runs past; the band draws nothing at rest, its shadow on the row under the pointer; Projects fits', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage()
      await go(p, '/quotes'); await away(p)
      const ts = await bandTables(p)
      ok(ts.length === 1 && ts[0].scroll > ts[0].client + 1 && ts[0].shadow === 0, `/quotes at 1280: runs past (${ts[0]?.scroll} in ${ts[0]?.client}), no band at rest`, ts)
      await p.locator('[role="table"] [role="row"]').nth(1).hover(); await p.waitForTimeout(300)
      const hov = await bandTables(p)
      ok(hov.length === 1 && hov[0].shadow === 1, '/quotes at 1280: the hovered row\'s band casts its shadow', hov)
      await go(p, '/projects'); await away(p)
      const pj = await bandTables(p)
      ok(pj.length === 1 && pj[0].scroll <= pj[0].client + 1 && pj[0].shadow === 0, `/projects at 1280: fits its frame (${pj[0]?.scroll} in ${pj[0]?.client})`, pj)
      await shot(p, 'fx13f-projects-1280')
      await ctx.close()
    })

    await step('F1 · nothing lost: the columns that left a desk\'s default set wait unticked in Column settings — Projects, Apps › Quotes, the Price book', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage()
      const check = async (url, words) => {
        await go(p, url)
        await p.getByRole('button', { name: 'Column settings' }).first().click(); await p.waitForTimeout(600)
        const drawer = p.getByRole('dialog').last()
        const rows = await drawer.locator('[role="checkbox"], input[type="checkbox"], [role="switch"]').evaluateAll((els) => els.map((e) => ({ name: (e.getAttribute('aria-label') ?? e.closest('label')?.textContent ?? '').trim(), on: e.getAttribute('aria-checked') === 'true' || e.checked === true })))
        const txt = await drawer.innerText()
        for (const w of words) ok(txt.includes(w), `${url}: "${w}" is in Column settings`)
        const offs = rows.filter((r) => !r.on).map((r) => r.name).join(' | ')
        ok(words.every((w) => offs.includes(w)), `${url}: …unticked (${words.join(', ')})`, rows)
        await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      }
      await check('/projects', ['Number', 'Collected', 'Start date', 'Last activity', 'Last update'])
      await check('/quotes', ['Creator', 'Created', 'Sent to client', 'Updated'])
      await check('/company/price-book', ['Type', 'Vendor', 'Used by', 'Updated by'])
      await ctx.close()
    })

    await step('F1 · a phone\'s Projects and Quotes cards and a touch tablet\'s set read as before (the desk\'s rest is the desk\'s)', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage()
      await go(p, '/projects')
      const heads = await p.locator('[role="table"][aria-label="Projects"] [role="columnheader"]').allInnerTexts()
      ok(['Project', 'Stage', 'Next milestone', 'Progress', 'Members'].every((h) => heads.some((x) => x.toLowerCase().includes(h.toLowerCase()))), 'a touch tablet\'s Projects: its five', heads)
      await ctx.close()
    })

    await step('F1 · the ghost\'s band casts its shadow only below the width its page\'s table needs (none at 1440, where the page draws none)', async () => {
      const held = async (w, url) => {
        const ctx = await browser.newContext({ viewport: { width: w, height: 1000 } })
        await ctx.addInitScript(() => {
          const orig = performance.getEntriesByType.bind(performance)
          performance.getEntriesByType = function (t) { return t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : orig(t) }
        })
        const p = await ctx.newPage()
        await p.goto(BASE + url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(1500)
        const r = await p.evaluate(() => [...document.querySelectorAll('[data-ghost-band]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => getComputedStyle(e).boxShadow !== 'none'))
        if (w === 1440 && url === '/meetings') await shot(p, 'fx13f-meetings-ghost-1440')
        await ctx.close()
        return r
      }
      for (const url of ['/meetings', '/projects', '/quotes', '/leads?view=table']) {
        const at1440 = await held(1440, url)
        ok(at1440.length > 0 && at1440.every((s) => !s), `${url}'s ghost at 1440: ${at1440.length} band cells, no shadow`, at1440)
      }
      /* (the Projects polish 2026-11-26, a deliberate change — D2) the page's band draws nothing at rest, so its ghost casts no shadow at 1280 either */
      for (const url of ['/quotes', '/projects']) {
        const at1280 = await held(1280, url)
        ok(at1280.every((x) => !x), `${url}'s ghost at 1280: no band shadow, as the page's at rest`, at1280)
      }
    })

    await step('F2 · the report tiles at their old height: the compact size in the one look — 12/16 in, 4 apart, the figure 20, captions 12 — at 1440 · 1024 touch · 390', async () => {
      const PAGES = [['Reports › Leads', '/company/reports/leads'], ['Reports › Sales', '/company/reports/leads?report=sales'], ['Reports › Projects', '/company/reports/projects'], ['Reports › Finance', '/company/reports/finance'],
        ['Reports › Meetings', '/company/reports/meetings'], ['Reports › Studio health', '/company/reports/health'], ['Plan & AI credits', '/company/plan'], ['Finance › Commission', '/company/finance/commissions'],
        ['a project\'s Payments', `/projects/${PROJ}/money`], ['Qanvast Ops › Studios', '/qanvast-ops/studios'], ['Qanvast Ops › Lead credits', '/qanvast-ops/credits'], ...(XRAY ? [['an X-Ray reading', `/quote-x-ray/${XRAY}`]] : [])]
      for (const [w, h, touch] of [[1440, 1000, false], [1024, 768, true], [390, 844, true]]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch }); const p = await ctx.newPage()
        const bad = []; let n = 0
        for (const [name, url] of PAGES) {
          await go(p, url)
          for (const t of await tiles(p)) {
            if (t.look) continue
            n++
            /* the X-Ray's primary tile keeps its tint without the hairline (REG-6548); a long figure steps down to fit (REG-6549) — h4 · h5 */
            const right = t.size === 'compact' && t.pad === '12px 16px' && t.gap === '4px' && (t.ring || t.tone === 'primary') && t.radius === '8px' && (t.valuePx === 20 || (t.fit && t.valuePx < 20)) && t.helpPx.every((x) => x === 12 || (touch && name === 'a project\'s Payments' && x === 14)) && t.fits   /* a project's Payments keeps its own 14 under a finger (C-24), as before round 12 */
            if (!right) bad.push({ name, ...t })
          }
          if (w === 1440 && name === 'Reports › Finance') await shot(p, 'fx13f-reports-finance-1440')
          if (w === 390 && name === 'Reports › Leads') await shot(p, 'fx13f-reports-leads-390')
        }
        ok(n > 30 && bad.length === 0, `${w}${touch ? ' touch' : ''}: ${n} report tiles are compact, white, ringed, radius 8, 12/16 in, the figure 20, captions 12, every figure inside its tile`, bad.slice(0, 6))
        await ctx.close()
      }
      /* the heights a few steady pages stood at before round 12 (575fb6d6, measured 2026-11-26): one caption, one figure, one help line */
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage()
      for (const [url, want] of [['/company/reports/finance', 88], ['/company/reports/meetings', 88], ['/company/reports/health', 88], ...(XRAY ? [[`/quote-x-ray/${XRAY}`, 88]] : [])]) {
        await go(p, url)
        const hs = (await tiles(p)).filter((t) => !t.look).map((t) => t.h)
        ok(hs.length > 0 && hs.every((x) => Math.abs(x - want) <= 2), `${url}: its tiles stand ${want} (±2) as before round 12`, hs)
      }
      await go(p, '/projects')
      const lt = (await tiles(p)).filter((t) => !t.look)
      ok(lt.length >= 4 && lt.every((t) => t.size === null && t.pad === '16px 16px' && t.valuePx === 28), 'the Projects listing keeps the listing\'s tile (16 in, the figure 28)', lt)
      await ctx.close()
    })

    await step('F2 · REG-6549\'s fit still holds at the compact size: no figure runs out of its tile at 1280 · 768 · 320', async () => {
      for (const [w, h, touch] of [[1280, 900, false], [768, 1024, true], [320, 700, true]]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch }); const p = await ctx.newPage()
        const bad = []
        for (const url of ['/company/reports/leads?report=sales', '/company/reports/finance', '/company/plan', `/projects/${PROJ}/money`]) {
          await go(p, url)
          for (const t of await tiles(p)) if (!t.fits) bad.push({ url, ...t })
        }
        ok(bad.length === 0, `${w}: every figure inside its tile`, bad)
        await ctx.close()
      }
    })

    await step('F4 · the Kanban\'s heads are the stage chip in its tone, "· n" after it; a touch tablet\'s card carries the chip and its chevron', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage()
      await go(p, '/leads?view=kanban'); await away(p)
      const heads = await p.locator('[data-stage] > div').first().evaluate(() => 0).then(() => p.evaluate(() => [...document.querySelectorAll('[data-stage]')].map((col) => {
        const head = col.firstElementChild
        const tag = head?.querySelector('[class*="_tag_"][data-appearance]')
        const count = [...(head?.children ?? [])].find((c) => [...c.classList].some((x) => /__colCount$/.test(x)))
        return { stage: col.dataset.stage, tag: tag ? tag.textContent.trim() : null, color: tag?.dataset.color ?? null, appearance: tag?.dataset.appearance ?? null, count: count ? getComputedStyle(count, '::before').content + count.textContent : null }
      })))
      const TONE = { New: 'blue', 'Quote Sent': 'blue', Won: 'green', 'On Hold': 'yellow' }
      ok(heads.length >= 7 && heads.every((x) => x.tag && x.appearance === 'outlined'), `each of the ${heads.length} heads draws the outlined chip`, heads)
      ok(heads.every((x) => (TONE[x.stage] ?? 'default') === x.color), '…in its stage\'s tone (stageTone)', heads)
      ok(heads.find((x) => x.stage === 'On Hold')?.tag === 'On hold', '"On hold" in its words (stageLabel)', heads.find((x) => x.stage === 'On Hold'))
      ok(heads.every((x) => /^"·"\d+$/.test(x.count ?? '')), 'the count after it reads "· n"', heads.map((x) => x.count))
      await shot(p, 'fx13f-kanban-1440')
      await ctx.close()
      const t = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); const q = await t.newPage()
      await go(q, '/leads?view=kanban')
      const pills = await chipsIn(q, '[data-testid="kanban-stage-pill"] button', '[data-testid="kanban-stage-pill"]')
      ok(pills.length > 3 && pills.every((x) => x && x.whole), `a touch tablet's ${pills.length} cards carry the stage chip, whole`, pills.slice(0, 4))
      const pill = q.locator('[data-testid="kanban-stage-pill"] button').first()
      ok(await pill.locator('[class*="_tag_"]').count() === 1 && await pill.locator('.msr, .mso, [class*="icon"]').count() >= 1, '…with its chevron, on the same button')
      await pill.click(); await q.waitForTimeout(500)
      ok(await q.getByRole('menu').last().isVisible().catch(() => false) || await q.getByRole('dialog').last().isVisible().catch(() => false), '…which opens the stage menu as the pill did')
      await shot(q, 'fx13f-kanban-1024-touch')
      await t.close()
    })

    await step('F4 · the lead\'s and the project\'s header: "Stage:" + the chip + the chevron — the name, the press and the menu as before', async () => {
      for (const [w, h, touch] of [[1440, 1000, false], [390, 844, true]]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch }); const p = await ctx.newPage()
        await go(p, `/leads/${MEI}`)
        const btn = p.locator('[data-kb="move-stage"] button').first()
        const name = await btn.getAttribute('aria-label')
        const chip = await chipsIn(p, '[data-kb="move-stage"] button', '[data-kb="move-stage"] button')
        ok(name === 'Stage: On hold', `${w}: the lead's button is named "Stage: On hold"`, name)
        ok(chip[0] && chip[0].text === 'On hold' && chip[0].color === 'yellow' && chip[0].whole && chip[0].inBox, `${w}: …and draws "Stage:" then the yellow ON HOLD chip, whole`, chip)
        ok(/^Stage:/.test((await btn.innerText()).trim()), `${w}: …its words start "Stage:"`)
        const sw = await p.evaluate(() => document.documentElement.scrollWidth)
        ok(sw <= w, `${w}: the header stays inside the page`, sw)
        await btn.click(); await p.waitForTimeout(500)
        ok(await p.getByRole('menu').last().isVisible().catch(() => false) || await p.getByRole('dialog').last().isVisible().catch(() => false), `${w}: the press opens the stage menu`)
        await shot(p, `fx13f-lead-header-${w}`)
        await p.keyboard.press('Escape'); await p.waitForTimeout(300)
        await go(p, `/projects/${PROJ}/schedule`)
        const pbtn = p.locator('[data-testid="project-stage"] button').first()
        const pname = await pbtn.getAttribute('aria-label')
        const pchip = await chipsIn(p, '[data-testid="project-stage"] button', '[data-testid="project-stage"] button')
        ok(/^Stage: (In progress|Setting up|On hold|Completed)$/.test(pname ?? ''), `${w}: the project's button is named "${pname}"`)
        ok(pchip[0] && pchip[0].whole && pchip[0].inBox && ['green', 'yellow', 'default'].includes(pchip[0].color ?? 'default'), `${w}: …and draws the stage chip in its tone, whole, as the lead's`, pchip)
        await shot(p, `fx13f-project-header-${w}`)
        await ctx.close()
      }
    })

    await step('F3 · a studio\'s own long stage (30 characters) reads whole — the listing (desk and touch tablet), a phone\'s card, the Kanban\'s head, the lead\'s header', async () => {
      const LONG = 'Site visit and measurements ok'
      putStages(JSON.stringify({ custom: [{ id: 'st-fx13f-long', name: LONG, after: 'Met' }] }))
      sql(`update leads set stage = '${LONG}' where id = '${MOVER}'`)
      for (const [w, h, touch] of [[1440, 1000, false], [1280, 900, false], [1024, 768, true]]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch }); const p = await ctx.newPage()
        await go(p, '/leads?view=table&scope=all'); await away(p)
        const c = await chipsIn(p, `[role="row"][data-kb-id="${MOVER}"] [data-kb="move-stage"]`, '[data-kb="move-stage"]')
        ok(c[0] && c[0].text === LONG && c[0].whole && c[0].inBox, `${w}${touch ? ' touch' : ''}: the listing's chip says "${LONG}" whole, inside its column`, c)
        const builtIn = await chipsIn(p, '[role="row"] [data-kb="move-stage"]', '[data-kb="move-stage"]')
        ok(builtIn.every((x) => x && x.whole), `${w}: every chip in the column whole`)
        if (w === 1440) await shot(p, 'fx13f-long-stage-listing-1440')
        await ctx.close()
      }
      for (const [w, h] of [[390, 844], [320, 700]]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage()
        await go(p, '/leads?scope=all')
        await p.locator(`[data-testid="lead-card-stage"]`).filter({ hasText: /site visit/i }).first().scrollIntoViewIfNeeded().catch(() => {})
        const c = await chipsIn(p, '[data-testid="lead-card-stage"]', 'article')
        const mine = c.find((x) => x && x.text === LONG)
        ok(mine && mine.whole && mine.inBox, `${w}: the phone card's chip says it whole (${mine?.lines ?? '?'} line(s)), never "…", inside the card`, mine)
        ok(c.filter(Boolean).every((x) => x.whole), `${w}: every card's chip whole`)
        const sw = await p.evaluate(() => document.documentElement.scrollWidth)
        ok(sw <= w, `${w}: nothing runs past the screen`, sw)
        if (w === 390) await shot(p, 'fx13f-long-stage-card-390')
        await ctx.close()
      }
      {
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage()
        await go(p, '/leads?view=kanban'); await away(p)
        const c = await chipsIn(p, '[data-testid="kanban-col-stage"]', '[data-stage]')
        const mine = c.find((x) => x && x.text === LONG)
        ok(mine && mine.whole && mine.inBox, 'the Kanban\'s head says it whole', mine)
        await go(p, `/leads/${MOVER}`)
        const hc = await chipsIn(p, '[data-kb="move-stage"] button', '[data-kb="move-stage"] button')
        ok(hc[0] && hc[0].text === LONG && hc[0].whole && hc[0].inBox, 'the lead\'s header says it whole', hc)
        await shot(p, 'fx13f-long-stage-header-1440')
        await ctx.close()
      }
      /* a ~20-capital stage: the six still fit 1440 (the To-dos column gives the room) */
      const MID = 'Site measurements'
      putStages(JSON.stringify({ custom: [{ id: 'st-fx13f-mid', name: MID, after: 'Met' }] }))
      sql(`update leads set stage = '${MID}' where id = '${MOVER}'`)
      {
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage()
        await go(p, '/leads?view=table&scope=all'); await away(p)
        const c = await chipsIn(p, `[role="row"][data-kb-id="${MOVER}"] [data-kb="move-stage"]`, '[data-kb="move-stage"]')
        const ts = await bandTables(p)
        ok(c[0] && c[0].whole && c[0].inBox, `"${MID}" whole in its column`, c)
        ok(ts.length === 1 && ts[0].scroll <= ts[0].client + 1 && ts[0].shadow === 0, '…and the six still fit 1440, no band shadow at rest', ts)
        await ctx.close()
      }
    })
  } finally {
    if (MOVER) sql(`update leads set stage = '${MOVER_STAGE}' where id = '${MOVER}'`)
    putStages(KEEP.stages)
    await browser.close()
  }
  const left = one(`select count(*) from leads where stage in ('Site visit and measurements ok', 'Site measurements')`)
  ok(left === '0' && one(`select value from settings where key = 'lead_stages'`) === KEEP.stages, 'the DB as found: the lead back in Met, the studio\'s stages as they were')
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
