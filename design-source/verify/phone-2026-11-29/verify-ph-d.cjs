// (the phone pass 2026-11-29 — lane D, REG-7380…7403; Vicky: "fix all the pages … purely from the mobile experience pov") Settings, the Company
// pages, templates and the Apps tools on a phone. Asserts the RULES built, at 390 (touch) unless said, both studios where the page shows in both:
//  A · a Settings module's head folds: the first sentence and More; the pointer lines and "Your own details…" wait behind it; the doors are ONE
//      row of chips that scrolls sideways (never wraps), with Your profile in it; More opens the rest — and a desk (1440) draws the head as before
//  B · Members: each card's ⋮ is a bare glyph in the card's top-right corner (never a purple square on a row of its own)
//  C · Client portal › Clients: the ⋮ rides each card's corner, no card says "Actions ·", the title and the search share one line
//  D · Questionnaire: one card a question — Required and Active labelled on one line, the ⋮ holds Move up · Move down · Edit · Delete; the desk
//      table at 1440 is untouched
//  E · Materials: the bar is one row — "Folders · n" and its select-all at its left, the tools at its right; no "☐ Folders" row under it
//  F · the Price book's Items: the to-do chip, Type and the four tools share one row at 390
//  G · the Planner record: the name ends before Share (no overlap); the Visualizer record: the five dock tabs one line each, one height
//  H · headers: Market Insights' article says the place on a phone (the title once, as the headline) and the title at a desk; X-Ray's record and a
//      brand page and Settings › Client portal keep one header line — their buttons in the ⋮ (moved, never removed), still on the desk
//  I · a quote template's phone view opens the house paper viewer (See it as printed); a library editor's Done stands on the title's line
//  J · the brand kit's preview notes fold behind More; the plan's Used meter reads "Used · words" over the bar
//  K · the 320 overflow gate on every route of the lane, and 844×390 on a sample; 768 touch keeps the desk's head (no fold press)
//  L · (REG-7406) a rich-text format bar on a phone is ONE row that scrolls sideways, Write with AI · Insert a field at its end; a tablet keeps
//      REG-437's wrap, a desk its row
//  M · (REG-7407) Quote X-Ray's intro on a phone is the one line + How it works from the first visit; a desk keeps the box until dismissed
//  N · (REG-7408) every phone header ⋮ on the lane's pages (X-Ray record, a brand, Client portal, a library editor) is the lead header's ⋮ —
//      the same IconButton look and box
// Writes nothing: it reads the DB before and after (questions, members, settings) and fails if they moved. Never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-ph-d.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-ph-d.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const UH_DB = `${DB}.studios/urban-home.db`
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more).slice(0, 900)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const shq = (s) => s.replace(/"/g, '\\"')
const sqlOn = (db) => (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const SQL = { demo: sqlOn(DB), 'urban-home': sqlOn(UH_DB) }
const STUDIOS = ['demo', 'urban-home']
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const SMALL = { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }
const SIDE = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
const TAB = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const DESK = { viewport: { width: 1440, height: 1024 } }
const ctxFor = async (browser, studio, opts) => { const c = await browser.newContext({ ...opts, reducedMotion: 'reduce' }); if (studio === 'urban-home') await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }]); return c }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const box = (loc) => loc.boundingBox().catch(() => null)
/* a DB fingerprint: what a phone press could have moved */
const fingerprint = () => STUDIOS.map((s) => SQL[s](`select (select group_concat(id || is_required || is_enabled || sort_order, ',') from (select * from studio_scope_questions order by id)) || '|' || (select count(*) from members) || '|' || (select group_concat(key || length(value), ',') from (select * from settings order by key))`)).join('#')

const QUOTE_TPL = '1e658ceb-1764-4f8f-ab5e-43523bab9dc3', XRAY = '53f4f1a2-a5fa-42ba-aa6f-dde1a73af143', LAYOUT = '4a0a2cd8-1a5b-4a8e-ab2d-27fcfac3556d', VIZ = 'b46000d1-1638-4c7c-af20-bebbcc3b9744'
const ARTICLE = 'mi-demo-budget-benchmark', BRAND = 'mkb-4101', PAY_TPL = '20-40-40', TERMS_TPL = 'e7340d91-f043-4b96-aafd-6444a4a37183', LEAD = '1f12cbd1-b09b-47f4-89e4-454a1a5e333b'

;(async () => {
  const browser = await chromium.launch()
  const before = fingerprint()
  try {
    await step('A · a Settings module head folds on a phone; the doors are one row of chips; a desk is as before', async () => {
      for (const studio of STUDIOS) {
        const ctx = await ctxFor(browser, studio, PHONE); const p = await ctx.newPage()
        await go(p, '/settings?section=leads')
        const head = p.locator('[data-module-head]').first()
        const more = head.locator('[data-testid="phone-fold-more"]')
        ok(await more.isVisible(), `${studio}: the head's More shows`)
        const pointer = p.getByTestId('leads-visibility-pointer')
        ok(!(await pointer.isVisible()), `${studio}: the Who sees leads pointer waits behind More`)
        const doors = await p.evaluate(() => {
          const row = document.querySelector('[data-module-head] [role="group"]')
          if (!row) return null
          const btns = [...row.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0)
          const tops = btns.map((b) => Math.round(b.getBoundingClientRect().top))
          const labels = [...row.querySelectorAll('span')].filter((s) => /Related:|Your own details/.test(s.textContent || '') && s.getBoundingClientRect().width > 0)
          return { n: btns.length, oneRow: new Set(tops).size === 1, scrolls: row.scrollWidth > row.clientWidth, ox: getComputedStyle(row).overflowX, names: btns.map((b) => b.textContent.trim()), labels: labels.length, h: Math.min(...btns.map((b) => b.getBoundingClientRect().height)) }
        })
        /* (r19 2026-12-03, a deliberate change — REG-8360) Your profile lives once, in the studio menu: Lead management's head keeps Related's doors alone */
        ok(doors && doors.n >= 2 && doors.oneRow && doors.ox === 'auto' && doors.labels === 0 && doors.h >= 44 && !doors.names.some((n) => /Your profile/.test(n)), `${studio}: Related's doors are one row of 44 chips that scrolls sideways, no labels in it — no Your profile (r19 2026-12-03, a deliberate change)`, doors)
        ok(await sideways(p) <= 0, `${studio}: no page sideways scroll`)
        if (studio === 'demo') await shot(p, 'A1-settings-leads-390')
        await more.click(); await p.waitForTimeout(400)
        ok(await pointer.isVisible() && !/Your own details, signature and notifications/.test(await head.innerText()), `${studio}: More opens the pointer — the Your profile words live in the studio menu (r19 2026-12-03, a deliberate change)`)
        if (studio === 'demo') await shot(p, 'A2-settings-leads-390-more')
        await ctx.close()
      }
      /* every module's head folds */
      const ctx = await ctxFor(browser, 'demo', PHONE); const p = await ctx.newPage()
      for (const s of ['studio', 'menu', 'meetings', 'projects', 'quotes', 'finance', 'notifications']) {
        await go(p, `/settings?section=${s}`, 1000)
        ok(await p.locator('[data-module-head] [data-testid="phone-fold-more"]').first().isVisible(), `?section=${s}: the head folds behind More`)
      }
      await ctx.close()
      /* a desk and a touch tablet draw the head whole: no press, the Related label and the pointer in place */
      for (const [opts, w] of [[DESK, 1440], [TAB, 768]]) {
        const d = await ctxFor(browser, 'demo', opts); const q = await d.newPage()
        await go(q, '/settings?section=leads')
        const st = await q.evaluate(() => ({ press: [...document.querySelectorAll('[data-testid="phone-fold-more"]')].filter((b) => b.getBoundingClientRect().width > 0).length, related: !![...document.querySelectorAll('[data-testid="module-links"] span')].find((s) => /Related:/.test(s.textContent || '') && s.getBoundingClientRect().width > 0) }))
        ok(st.press === 0 && st.related && await q.getByTestId('leads-visibility-pointer').isVisible(), `${w}: no fold press, "Related:" and the pointer drawn as before`, st)
        await d.close()
      }
    })

    await step('B · Members: the card ⋮ is a bare glyph in its top-right corner', async () => {
      for (const studio of STUDIOS) {
        const ctx = await ctxFor(browser, studio, PHONE); const p = await ctx.newPage()
        await go(p, '/company/members')
        const r = await p.evaluate(() => [...document.querySelectorAll('li[data-member-id]')].filter((c) => c.getBoundingClientRect().width > 0).map((c) => {
          const card = c.getBoundingClientRect(); const k = c.querySelector('[data-testid="member-more"]'); if (!k) return { none: true }
          const b = k.getBoundingClientRect(); return { top: b.top - card.top, right: card.right - b.right, variant: k.getAttribute('data-variant'), name: c.querySelector('[data-testid="member-open"]')?.getBoundingClientRect().top - card.top }
        }))
        const cards = r.filter((x) => !x.none)
        ok(cards.length >= 3 && cards.every((x) => x.top <= 16 && x.right <= 16 && x.variant === 'bare'), `${studio}: every card's ⋮ sits in its top-right corner, bare (${cards.length} cards)`, cards.slice(0, 3))
        if (studio === 'demo') await shot(p, 'B-members-390')
        await ctx.close()
      }
    })

    await step('C · Client portal › Clients: the ⋮ in the corner, no "Actions ·", title and search on one line', async () => {
      const ctx = await ctxFor(browser, 'demo', PHONE); const p = await ctx.newPage()
      await go(p, '/company/portal/clients')
      const r = await p.evaluate(() => {
        const rows = [...document.querySelectorAll('[data-testid="portal-clients-table"] [role="row"]')].filter((x) => x.getBoundingClientRect().height > 60)
        const corner = rows.map((row) => { const c = row.querySelector('[data-corner]'); if (!c) return null; const a = row.getBoundingClientRect(), b = c.getBoundingClientRect(); const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { top: b.top - a.top, right: a.right - b.right, ours: !!hit && c.contains(hit) } }).filter(Boolean)
        const actionsWord = rows.some((row) => [...row.querySelectorAll('[data-label]')].some((c) => c.getAttribute('data-label') === 'Actions'))
        const t = document.querySelector('[data-testid="portal-clients-table"] h2')?.getBoundingClientRect()
        const s = document.querySelector('[data-testid="portal-clients-table"] [data-phone-corner] button, [data-testid="portal-clients-table"] > div button')?.getBoundingClientRect()
        return { corner: corner.slice(0, 4), n: corner.length, actionsWord, sameLine: t && s ? Math.abs((t.top + t.height / 2) - (s.top + s.height / 2)) <= 12 : false }
      })
      ok(r.n >= 2 && r.corner.every((c) => c.top <= 12 && c.right <= 12 && c.ours), 'each card\'s ⋮ in its top-right corner, on top (its own tap)', r.corner)
      ok(!r.actionsWord, 'no card line reads "Actions ·"')
      ok(r.sameLine, 'the title and the search share one line', r)
      await shot(p, 'C-portal-clients-390')
      await ctx.close()
    })

    await step('D · Questionnaire: cards on a phone, the table at a desk', async () => {
      for (const studio of STUDIOS) {
        const ctx = await ctxFor(browser, studio, PHONE); const p = await ctx.newPage()
        await go(p, '/company/questionnaire')
        const cards = p.getByTestId('bank-question-card')
        const n = await cards.count()
        const tableShown = await p.locator('[data-testid="bank-question"]').first().isVisible().catch(() => false)
        ok(n >= 3 && !tableShown, `${studio}: ${n} question cards, the desk's table not drawn`)
        const second = cards.nth(1)
        const flags = await second.evaluate((c) => { const ls = [...c.querySelectorAll('label')].filter((l) => /Required|Active/.test(l.textContent || '')); return { words: ls.map((l) => l.textContent.trim()), tops: ls.map((l) => Math.round(l.getBoundingClientRect().top)) } })
        ok(flags.words.join() === 'Required,Active' && new Set(flags.tops).size === 1, `${studio}: Required and Active labelled on one line`, flags)
        const menu = second.getByTestId('bank-question-card-menu')
        const k = await box(menu), c = await box(second)
        ok(k && c && k.y - c.y <= 16 && (c.x + c.width) - (k.x + k.width) <= 16, `${studio}: the ⋮ in the card's top-right corner`)
        await menu.click(); await p.waitForTimeout(500)
        const rows = await p.locator('[role="menuitem"]').allInnerTexts()
        ok(['Move up', 'Move down', 'Edit', 'Delete'].every((w) => rows.some((r) => r.trim() === w)), `${studio}: the ⋮ holds Move up · Move down · Edit · Delete`, rows)
        if (studio === 'demo') await shot(p, 'D-questionnaire-390-menu')
        await p.keyboard.press('Escape'); await p.waitForTimeout(300)
        await ctx.close()
      }
      const d = await ctxFor(browser, 'demo', DESK); const q = await d.newPage()
      await go(q, '/company/questionnaire')
      ok(await q.locator('[data-testid="bank-question"]').first().isVisible() && !(await q.getByTestId('bank-question-card').first().isVisible().catch(() => false)), '1440: the table, not the cards')
      await d.close()
    })

    await step('E · Materials: one row — "Folders · n" at the left, the tools at the right', async () => {
      for (const studio of STUDIOS) {
        const ctx = await ctxFor(browser, studio, PHONE); const p = await ctx.newPage()
        await go(p, '/company/materials')
        const r = await p.evaluate(() => {
          const head = document.querySelector('[data-testid="library-bar-folders"]')
          const bar = head?.closest('[class*="toolbar"]') ?? null
          const tools = bar ? [...bar.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0 && !head.contains(b)) : []
          const hb = head?.getBoundingClientRect()
          const groupHeads = [...document.querySelectorAll('[role="group"][aria-label^="Folders"] > div:first-child')].filter((h) => h.getBoundingClientRect().height > 0 && /Folders/.test(h.textContent || ''))
          return { head: head ? head.textContent.trim() : null, sameRow: !!hb && tools.length > 0 && tools.every((t) => Math.abs((t.getBoundingClientRect().top + t.getBoundingClientRect().height / 2) - (hb.top + hb.height / 2)) <= 12), tools: tools.length, groupHeads: groupHeads.length, folders: document.querySelectorAll('[role="group"][aria-label^="Folders"]').length }
        })
        if (r.folders) ok(r.head && /^Folders · \d+$/.test(r.head) && r.sameRow && r.groupHeads === 0, `${studio}: "${r.head}" and ${r.tools} tools share the bar's one row; no folder head row under it`, r)
        else ok(true, `${studio}: no folders here — the bar's left counts the materials`)
        ok(await sideways(p) <= 0, `${studio}: no sideways scroll`)
        if (studio === 'demo') await shot(p, 'E-materials-390')
        await ctx.close()
      }
    })

    await step('F · the Price book: the to-do chip, Type and the tools on one row at 390', async () => {
      const ctx = await ctxFor(browser, 'demo', PHONE); const p = await ctx.newPage()
      await go(p, '/company/price-book')
      const r = await p.evaluate(() => {
        const pill = [...document.querySelectorAll('button')].find((b) => /^Type:/.test((b.textContent || '').trim()) && b.getBoundingClientRect().width > 0)
        const bar = pill?.closest('[class*="toolbar"]')
        const btns = bar ? [...bar.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0) : []
        const mids = btns.map((b) => Math.round(b.getBoundingClientRect().top + b.getBoundingClientRect().height / 2))
        return { n: btns.length, spread: mids.length ? Math.max(...mids) - Math.min(...mids) : 99 }
      })
      ok(r.n >= 5 && r.spread <= 12, `the bar's ${r.n} controls share one row`, r)
      await shot(p, 'F-price-book-390')
      await ctx.close()
    })

    await step('G · the Planner and Visualizer records on a phone', async () => {
      const ctx = await ctxFor(browser, 'demo', PHONE); const p = await ctx.newPage()
      await go(p, `/planner/${LAYOUT}`, 2200)
      const r = await p.evaluate(() => {
        const t = document.querySelector('[data-testid="planner-topbar"] h1'); const s = document.querySelector('[data-testid="planner-share"]')
        if (!t || !s) return null
        const tr = t.getBoundingClientRect(), sr = s.getBoundingClientRect()
        /* what the eye sees: the name's box, cut by the nearest ancestor that clips it (the tooltip's anchor around it is a box of no size) */
        let clip = t.parentElement; while (clip && (getComputedStyle(clip).overflow === 'visible' || clip.getBoundingClientRect().width === 0)) clip = clip.parentElement
        const visibleRight = clip ? Math.min(tr.right, clip.getBoundingClientRect().right) : tr.right
        return { titleRight: Math.round(visibleRight), shareLeft: Math.round(sr.left), w: Math.round(tr.width), cut: t.scrollWidth > t.clientWidth }
      })
      ok(r && r.titleRight <= r.shareLeft && r.w >= 100, 'the layout\'s name ends before Share and keeps its room (an ellipsis, not under the button)', r)
      await shot(p, 'G1-planner-390')
      await go(p, `/visualizer/${VIZ}`, 2500)
      const v = await p.evaluate(() => {
        const tabs = [...document.querySelectorAll('[role="tablist"] [role="tab"]')].filter((t) => t.getBoundingClientRect().width > 0 && t.closest('[data-variant="dock"]'))
        return { n: tabs.length, heights: [...new Set(tabs.map((t) => Math.round(t.getBoundingClientRect().height)))], iconTops: [...new Set(tabs.map((t) => Math.round(t.querySelector('[class*="tabIcon"]')?.getBoundingClientRect().top ?? 0)))], labelHeights: tabs.map((t) => Math.round(t.querySelector('[class*="tabLabel"]')?.getBoundingClientRect().height ?? 0)) }
      })
      ok(v.n === 5 && v.heights.length === 1 && v.iconTops.length === 1 && v.labelHeights.every((h) => h <= 18), 'the five dock tabs: one height, glyphs level, each label on one line', v)
      await shot(p, 'G2-visualizer-390')
      await ctx.close()
    })

    await step('H · headers: one line on a phone, the buttons in the ⋮; a desk keeps them', async () => {
      const ctx = await ctxFor(browser, 'demo', PHONE); const p = await ctx.newPage()
      await go(p, `/market-insights/${ARTICLE}`)
      const headTitle = (await p.locator('header h1').first().innerText().catch(() => '')).trim()
      ok(headTitle === 'Market Insights', 'the article\'s phone header names the place', headTitle)
      await shot(p, 'H1-article-390')
      await go(p, `/quote-x-ray/${XRAY}`)
      ok(!(await p.getByRole('button', { name: 'New comparison' }).first().isVisible().catch(() => false)), 'X-Ray record: no New comparison button under the header')
      await p.getByRole('button', { name: 'More options' }).first().click(); await p.waitForTimeout(500)
      ok(await p.getByTestId('xray-new-comparison').isVisible(), 'X-Ray record: New comparison is the ⋮\'s row')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      await shot(p, 'H2-xray-390')
      await go(p, `/marketplace/${BRAND}`)
      const brand = await p.evaluate(() => ({ add: [...document.querySelectorAll('[data-testid="brand-add-vendor"]')].filter((b) => b.getBoundingClientRect().width > 0).length, wa: document.querySelector('[data-testid="brand-whatsapp"]')?.getBoundingClientRect().top ?? null, title: document.querySelector('header h1')?.getBoundingClientRect().top ?? null }))
      ok(brand.add === 0 && brand.wa !== null && brand.title !== null && Math.abs(brand.wa - brand.title) <= 24, 'a brand page: WhatsApp on the title\'s line, Add to my vendors not under it', brand)
      const more = p.getByTestId('brand-more')
      if (await more.isVisible().catch(() => false)) {
        await more.click(); await p.waitForTimeout(400)
        ok(await p.getByTestId('brand-add-vendor').isVisible(), 'a brand page: Add to my vendors is the ⋮\'s row')
        await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      } else ok(true, 'a brand page: already a vendor — no ⋮ needed')
      await shot(p, 'H3-brand-390')
      await ctx.close()
      for (const [opts, w] of [[PHONE, 390], [SMALL, 320]]) {
        const c = await ctxFor(browser, 'demo', opts); const q = await c.newPage()
        await go(q, '/company/portal')
        ok(!(await q.getByTestId('portal-pause').isVisible().catch(() => false)) && !(await q.getByTestId('portal-test').isVisible().catch(() => false)) && await q.getByTestId('portal-head-menu').isVisible() && await sideways(q) <= 0, `${w}: Client portal's header is one line, Pause and See it as in its ⋮, nothing past the screen`)
        if (w === 390) {
          await q.getByTestId('portal-head-menu').click(); await q.waitForTimeout(400)
          ok(await q.getByTestId('portal-pause').isVisible() && await q.getByTestId('portal-test').isVisible(), '390: the ⋮ holds Pause the portal and See it as …')
          await q.keyboard.press('Escape'); await q.waitForTimeout(300)
          await shot(q, 'H4-portal-390')
        }
        await c.close()
      }
      const d = await ctxFor(browser, 'demo', DESK); const k = await d.newPage()
      await go(k, `/market-insights/${ARTICLE}`)
      ok(!/^Market Insights$/.test((await k.locator('header h1').first().innerText().catch(() => '')).trim()), '1440: the article\'s header keeps its title')
      await go(k, `/quote-x-ray/${XRAY}`)
      ok(await k.getByRole('button', { name: 'New comparison' }).first().isVisible(), '1440: X-Ray keeps New comparison in its header')
      await go(k, `/marketplace/${BRAND}`)
      ok(await k.getByTestId('brand-whatsapp').isVisible(), '1440: the brand page keeps its buttons')
      await go(k, '/company/portal')
      ok(await k.getByTestId('portal-pause').isVisible() && !(await k.getByTestId('portal-head-menu').isVisible().catch(() => false)), '1440: Client portal keeps Pause in its header, no phone ⋮')
      await d.close()
    })

    await step('I · a quote template\'s phone view opens the paper viewer; a library editor\'s Done is on the title\'s line', async () => {
      const ctx = await ctxFor(browser, 'demo', PHONE); const p = await ctx.newPage()
      await go(p, `/templates/${QUOTE_TPL}`, 2200)
      await p.getByTestId('template-paper-open').click(); await p.waitForTimeout(900)
      const v = p.getByTestId('paper-viewer')
      ok(await v.isVisible() && Number(await v.getAttribute('data-scale')) === 1, 'See it as printed opens the house viewer, fit to the width')
      await shot(p, 'I1-template-viewer-390')
      await p.getByTestId('paper-viewer-back').click(); await p.waitForTimeout(400)
      await go(p, `/templates/payments/${PAY_TPL}`, 1800)
      const h = await p.evaluate(() => {
        const head = document.querySelector('[data-testid="contract-header"]'); const done = [...head.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Done'); const t = head.querySelector('h1, [class*="title"]')
        const close = [...head.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Close')
        return { done: done ? Math.round(done.getBoundingClientRect().top) : null, title: t ? Math.round(t.getBoundingClientRect().top) : null, closeShown: !!close && close.getBoundingClientRect().width > 0, doneW: done ? Math.round(done.getBoundingClientRect().width) : 0 }
      })
      ok(h.done !== null && h.title !== null && Math.abs(h.done - h.title) <= 24 && !h.closeShown && h.doneW < 200, 'Done stands on the title\'s line in the close\'s place (one door)', h)
      await shot(p, 'I2-payment-template-390')
      await ctx.close()
    })

    await step('J · the brand kit\'s notes fold; the plan\'s Used line reads over its bar', async () => {
      const ctx = await ctxFor(browser, 'demo', PHONE); const p = await ctx.newPage()
      await go(p, '/company/templates/brand', 1800)
      const aside = p.getByTestId('brand-kit-preview')
      const hint = aside.locator('[class*="previewHint"]')
      ok(!(await hint.isVisible()), 'the preview\'s notes wait behind More')
      await aside.getByTestId('phone-fold-more').click(); await p.waitForTimeout(300)
      ok(await hint.isVisible(), 'More opens them')
      await go(p, '/company/plan', 1800)
      const u = await p.evaluate(() => {
        const cell = [...document.querySelectorAll('[data-testid="usage-members"] [data-label="Used"]')].find((c) => c.getBoundingClientRect().width > 0)
        if (!cell) return null
        const line = cell.querySelector('[class*="usedLine"]')?.getBoundingClientRect(); const meter = cell.querySelector('[class*="meter"]')?.getBoundingClientRect(); const c = cell.getBoundingClientRect()
        return { lineAbove: line && meter ? line.bottom <= meter.top + 1 : false, meterWide: meter ? meter.width >= c.width - 4 : false }
      })
      ok(u && u.lineAbove && u.meterWide, 'Used · its words, the bar under them across the card', u)
      await shot(p, 'J-plan-390')
      await ctx.close()
    })

    await step('L · a rich-text format bar: one sideways row on a phone, REG-437 on a tablet', async () => {
      const bar = (p) => p.evaluate(() => {
        const t = [...document.querySelectorAll('[role="toolbar"][aria-label$="formatting"]')].find((x) => x.getBoundingClientRect().width > 0)
        if (!t) return null
        const ctl = [...t.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0)
        const mids = ctl.map((b) => Math.round(b.getBoundingClientRect().top + b.getBoundingClientRect().height / 2))
        const words = ctl.map((b) => (b.textContent || '').trim()).filter(Boolean)
        const tools = t.firstElementChild
        return { n: ctl.length, spread: Math.max(...mids) - Math.min(...mids), ox: getComputedStyle(t).overflowX, scrolls: t.scrollWidth > t.clientWidth, end: t.hasAttribute('data-more-end'), last: words[words.length - 1] ?? '', words, wrap: tools ? getComputedStyle(tools).flexWrap : null }
      })
      for (const studio of STUDIOS) {
        const ctx = await ctxFor(browser, studio, PHONE); const p = await ctx.newPage()
        await go(p, `/templates/terms/${TERMS_TPL}`, 1800)
        const b = await bar(p)
        ok(b && b.n >= 8 && b.spread <= 12 && b.ox === 'auto' && b.words.some((w) => /Write with AI/.test(w)) && /Insert a field/.test(b.last), `${studio}: one row of ${b?.n} controls, sideways, Write with AI · Insert a field at its end`, b)
        ok(b && (!b.scrolls || b.end), `${studio}: the edge with more is marked for its fade`, b)
        if (studio === 'demo') await shot(p, 'L-terms-editor-390')
        await ctx.close()
      }
      const t = await ctxFor(browser, 'demo', TAB); const q = await t.newPage()
      await go(q, `/templates/terms/${TERMS_TPL}`, 1800)
      const tb = await bar(q)
      ok(tb && tb.wrap === 'wrap' && tb.ox !== 'auto', '768 touch: REG-437 — the tools wrap, the bar does not scroll', tb)
      await t.close()
      const d = await ctxFor(browser, 'demo', DESK); const k = await d.newPage()
      await go(k, `/templates/terms/${TERMS_TPL}`, 1800)
      const db = await bar(k)
      ok(db && db.ox !== 'auto' && db.spread <= 12, '1440: the desk\'s one row, not a scroller', db)
      await d.close()
    })

    await step('M · Quote X-Ray\'s intro: the one line on a phone from the first visit; the box at a desk', async () => {
      for (const [opts, w] of [[PHONE, 390], [DESK, 1440]]) {
        const ctx = await ctxFor(browser, 'demo', opts); const p = await ctx.newPage()
        await go(p, '/quote-x-ray', 1600)
        const box = await p.locator('[aria-label="What Quote X-Ray does"]').first().isVisible().catch(() => false)
        const lede = await p.getByTestId('xray-lede').isVisible().catch(() => false)
        if (w === 390) {
          ok(!box && lede && await p.getByTestId('xray-how').isVisible(), '390: the one line and How it works, no box')
          await p.getByTestId('xray-how').click(); await p.waitForTimeout(600)
          ok(await p.getByRole('dialog').filter({ hasText: 'The real price difference' }).first().isVisible().catch(() => false), '390: How it works opens the three points')
          await shot(p, 'M-xray-390')
        } else ok(box && !lede, '1440: the box on a first visit, as R-348 restored it', { box, lede })
        await ctx.close()
      }
    })

    await step('N · every phone header ⋮ on the lane\'s pages is the lead header\'s ⋮', async () => {
      const ctx = await ctxFor(browser, 'demo', PHONE); const p = await ctx.newPage()
      const look = (sel) => p.evaluate((s) => {
        const b = document.querySelector(s); if (!b) return null
        const r = b.getBoundingClientRect(), cs = getComputedStyle(b)
        return { w: Math.round(r.width), h: Math.round(r.height), variant: b.getAttribute('data-variant'), size: b.getAttribute('data-size'), border: cs.boxShadow + '|' + cs.borderColor + '|' + cs.borderWidth, color: cs.color, radius: cs.borderRadius }
      }, sel)
      await go(p, `/leads/${LEAD}`, 1800)
      const lead = await look('header button[aria-label="More options"]')
      const pages = [[`/quote-x-ray/${XRAY}`, 'header button[aria-label="More options"]'], [`/marketplace/${BRAND}`, '[data-testid="brand-more"]'], ['/company/portal', '[data-testid="portal-head-menu"]'], [`/templates/payments/${PAY_TPL}`, '[data-testid="contract-header"] button[aria-label="More options"]']]
      for (const [url, sel] of pages) {
        await go(p, url, 1600)
        const it = await look(sel)
        ok(lead && it && it.w === lead.w && it.h === lead.h && it.variant === lead.variant && it.border === lead.border && it.color === lead.color && it.radius === lead.radius, `${url}: the header ⋮ looks as the lead's`, { lead, it })
      }
      await ctx.close()
    })

    await step('K · the 320 overflow gate on the lane\'s routes; 844×390 on a sample', async () => {
      const ROUTES = ['/settings', '/settings?section=leads', '/settings?section=studio', '/settings?section=quotes', '/settings?section=notifications', '/company/profile', '/company/plan', '/company/plan/billing', '/company/portal', '/company/portal/clients', '/company/members', '/company/questionnaire', '/company/integrations', '/company/materials', '/company/price-book', '/company/price-book/sections', '/company/templates/brand', '/company/templates/quotes', '/company/templates/contracts', `/templates/${QUOTE_TPL}`, `/templates/payments/${PAY_TPL}`, `/templates/terms/${TERMS_TPL}`, '/quotes', '/contracts', '/quote-x-ray', `/quote-x-ray/${XRAY}`, '/visualizer', '/planner', `/planner/${LAYOUT}`, '/marketplace', `/marketplace/${BRAND}`, '/market-insights', `/market-insights/${ARTICLE}`]
      const ctx = await ctxFor(browser, 'demo', SMALL); const p = await ctx.newPage()
      const over = []
      for (const r of ROUTES) { await go(p, r, 900); const s = await sideways(p); if (s > 0) over.push(`${r} ${s}px`) }
      ok(over.length === 0, `320: no page runs sideways (${ROUTES.length} routes)`, over)
      await ctx.close()
      const s = await ctxFor(browser, 'demo', SIDE); const q = await s.newPage()
      const over2 = []
      for (const r of ['/settings?section=leads', '/company/questionnaire', '/company/portal', '/company/members', '/company/materials']) { await go(q, r, 900); const w = await sideways(q); if (w > 0) over2.push(`${r} ${w}px`) }
      ok(over2.length === 0, '844×390: no page runs sideways', over2)
      await shot(q, 'K-844-materials')
      await s.close()
    })
  } finally {
    const after = fingerprint()
    ok(before === after, 'the DB is as found (questions, members, settings in both studios)')
    await browser.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
