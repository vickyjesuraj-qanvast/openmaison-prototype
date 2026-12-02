// The phone pass, lane C (REG-7320…7334, 2026-11-29) — projects, the portal's composer, Finance, Reports, Compliance on a phone. Vicky: "fix all the
// pages, components, layouts … purely from the mobile experience pov". The rules it asserts (rules and handles, not today's words):
//   A · the Projects listing's card: its ⋮ in the head line's top-right corner (bare), none in the foot; every desk tile is a chip (0 too)
//   B · Workload on a phone: a project's block takes its line whole
//   C · a project's To-dos: the two-view switch across the row, the group pill and the tools share ONE line under it (two lines of chrome, not three)
//   D · a project's Compliance: the Navigator's door is a glyph on the switch's line
//   E · an invoice's and a receipt's page: ← · the number and its state · the icons on one row; the crumb and the Back button's words rest
//   F · Finance's lists: the pills and the search glyph on one row, the kinds under it; a card's ⋮ in its head; a long help folds to More
//   G · Reports: the range is one pill with Export's glyph on its row; the chips rest on a phone
//   H · the Compliance Navigator: the intro folds to its first sentence + More; a card's agency tag under its title
//   I · the project's Messages composer: + · the box · Send on one row
//   J · the Schedule on a phone: the ⋮ beside who-sees, Share under it
//   K · the 320 overflow gate and 844×390 on every route above; 768 touch keeps the switch's own width; 1440 keeps the desk (crumb, words,
//       chips, tables) and shows none of the phone's pieces
//   L · the phone's feet are declared to the shell (`data-page-foot`, lane A's contract)
//   M · (REG-7335) the Schedule on a phone: a milestone's Mark done on the row's foot line under its bar; a tablet upright keeps it on the name's line
//   N · (REG-7336) the marked plan's page on a phone: ← · name · Download PDF · ⋮ on one row; "Include Studio only" is the ⋮'s tick
//   O · (REG-7337) a project's Compliance rows on a phone: Mark done is the house text button; the desk keeps the outlined box
//   P · a phone's Mark up frame reaches every markup tool (the row + More tools: Pin · Photo · Zone · Cloud · Callout · Stamp · Measure · Erase,
//       colour and thickness, Undo, the scale) and zoom — parity, built in P-14
// Usage: NODE_PATH=<repo>/node_modules node verify-ph-c.cjs <port> <scratch.db> [shotDir] — it signs no client in; the one write the pages make (a
// conversation's lines marked read, `chat_reads`) is put back as found.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-ph-c.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = process.env.BASE || `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const { execSync } = require('child_process')
const sq = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim()
const P = sq("select id from projects where name like 'HDB 5-Room — Benjamin%' and deleted_at is null limit 1") || 'a3f655a3-c603-42b0-af12-2767a0500138'
const INV = sq(`select id from project_invoices where project_id='${P}' and status='sent' order by number limit 1`)
const RCT = sq(`select id from project_payments where project_id='${P}' and share_token is not null limit 1`)
const PLAN = sq(`select id from project_floor_plans where project_id='${P}' and put_away_at is null order by is_main desc limit 1`)
/* opening a conversation marks its lines read (the app's own rule) — the probe puts `chat_reads` back as it found it */
const READS0 = execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".mode insert chat_reads" "select * from chat_reads"`).toString()
const putBack = () => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: `BEGIN; DELETE FROM chat_reads; ${READS0}\nCOMMIT;` })
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (p, ms = 900) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
const go = async (p, url, ms = 1300) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, ms)
  for (const t of ['Got it', 'Not now']) { const b = p.getByRole('button', { name: t }); if (await b.count()) await b.first().click().catch(() => {}) } }
const shot = (p, name) => p.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const P320 = { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }
const SIDE = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
const TAB = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const DESK = { viewport: { width: 1440, height: 1024 } }
const box = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width || r.height ? { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom } : null }, sel)
const shown = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }), sel)
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const ROUTES = ['/projects?view=list', '/projects?view=workload', `/projects/${P}`, ...['tasks', 'compliance', 'schedule', 'messages', 'tickets', 'choices', 'money', 'files'].map((t) => `/projects/${P}/${t}`),
  ...(INV ? [`/projects/${P}/invoices/${INV}`] : []), ...(PLAN ? [`/projects/${P}/floor-plan/${PLAN}`] : []), ...(RCT ? [`/projects/${P}/receipts/${RCT}`] : []), '/compliance',
  ...['todo', 'money-in', 'money-out', 'vendors', 'commissions'].map((t) => `/company/finance/${t}`), ...['projects', 'meetings', 'finance', 'health'].map((t) => `/company/reports/${t}`)]

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const ctx = async (o, uh = false) => { const c = await browser.newContext({ ...o, reducedMotion: 'reduce' }); if (uh) await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }]); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 140))); return { c, p } }
  try {
    for (const [studio, uh] of [['demo', false], ['uh', true]]) {
      await step(`A · ${studio} · 390: the Projects card's ⋮ in its head's top-right corner; every desk tile a chip`, async () => {
        const { c, p } = await ctx(PHONE, uh)
        await go(p, '/projects?view=list')
        const cards = await p.evaluate(() => [...document.querySelectorAll('[data-testid="projects-workspace"] article[data-kb-row]')].map((a) => {
          const r = a.getBoundingClientRect()
          const k = [...a.querySelectorAll('button[aria-label^="More actions for"]')].map((b) => b.getBoundingClientRect())
          const foot = a.querySelector('hr') ? a.querySelector('hr').getBoundingClientRect().bottom : r.bottom
          return { top: r.top, right: r.right, kebabs: k.map((b) => ({ top: b.top - r.top, right: r.right - b.right, belowRule: b.top > foot, border: 0 })) }
        }))
        ok(cards.length > 0, 'cards on the phone', String(cards.length))
        ok(cards.every((cd) => cd.kebabs.length === 1), 'one ⋮ per card', JSON.stringify(cards.map((cd) => cd.kebabs.length)))
        ok(cards.every((cd) => cd.kebabs[0] && cd.kebabs[0].top < 40 && cd.kebabs[0].right < 24 && !cd.kebabs[0].belowRule), '…at the head line’s top-right, never in the foot', JSON.stringify(cards.map((cd) => cd.kebabs[0])))
        const bare = await p.evaluate(() => { const b = document.querySelector('[data-testid="projects-workspace"] article button[aria-label^="More actions for"]'); return b ? getComputedStyle(b).borderTopWidth : null })
        ok(bare === '0px', 'the card’s ⋮ is bare (no square of its own)', bare)
        if (!uh) {
          const chips = await p.evaluate(() => ['attention', 'waiting', 'month', 'in_progress'].map((s) => !!document.querySelector(`[data-testid="project-tiles"] [data-testid="tile-${s}"]`)))
          ok(chips.every(Boolean), 'every desk tile is a chip on the phone — Completing this month too', JSON.stringify(chips))
        }
        await shot(p, `a-${studio}-projects-390`)
        await c.close()
      })
    }

    await step('B · 390: Workload — a project block takes its line whole', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, '/projects?view=workload')
      const r = await p.evaluate(() => [...document.querySelectorAll('[data-testid="workload-block"]')].map((b) => { const bar = b.closest('[data-people]'); return bar ? b.getBoundingClientRect().width / bar.getBoundingClientRect().width : 0 }))
      ok(r.length > 0 && r.every((x) => x > 0.95), 'each block is its bar’s width', JSON.stringify(r.map((x) => x.toFixed(2))))
      await shot(p, 'b-workload-390')
      await c.close()
    })

    await step('C · 390: a project’s To-dos — the switch across the row, the pill and the tools on one line under it', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, `/projects/${P}/tasks`)
      const v = await box(p, '[data-project-views]'), bar = await p.evaluate(() => { const v = document.querySelector('[data-project-views]'); let b = v && v.parentElement; while (b && getComputedStyle(b).display === 'contents') b = b.parentElement; const r = b ? b.getBoundingClientRect() : null; return r ? { w: r.width, x: r.x } : null })
      ok(v && bar && v.w >= bar.w - 1, 'the switch takes the toolbar’s row', JSON.stringify({ v, bar }))
      /* (the phone pass landing 2026-11-29, a deliberate change — lane B's REG-7264 moved "Grouped by" into the toolbar's ⋮ on a phone, so no
         group pill shares the line: the tools sit on one line under the switch) */
      const g = await box(p, '[data-testid="todo-group"]'), s = await box(p, 'button[aria-label="Search to-dos"]'), m = await box(p, '[data-testid="todo-more"]')
      ok(!g && s && m && Math.abs(m.y + m.h / 2 - (s.y + s.h / 2)) < 8 && s.y > v.y + v.h - 1, 'the tools share one line under the switch (Grouped by is in the ⋮ on a phone)', JSON.stringify({ g, s, m, v }))
      const lines = await p.evaluate(() => { const v = document.querySelector('[data-project-views]'); let b = v.parentElement; while (getComputedStyle(b).display === 'contents') b = b.parentElement
        const items = [...b.querySelectorAll('button, [role="radiogroup"]')].filter((e) => e.getBoundingClientRect().height > 0)
        return [...new Set(items.map((e) => Math.round((e.getBoundingClientRect().top + e.getBoundingClientRect().bottom) / 2 / 12)))].length })
      ok(lines <= 2, 'two lines of chrome (it was three)', String(lines))
      await shot(p, 'c-todos-390')
      await c.close()
    })

    await step('D · 390: Compliance — the Navigator’s door is a glyph on the switch’s line', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, `/projects/${P}/compliance`)
      const n = await box(p, '[data-testid="compliance-navigator"]'), v = await box(p, '[data-project-views]')
      ok(n && v && Math.abs(n.y + n.h / 2 - (v.y + v.h / 2)) < 8, 'the door shares the switch’s line', JSON.stringify({ n, v }))
      ok(n && n.w <= 48, 'as its glyph', JSON.stringify(n))
      ok(await p.getByRole('button', { name: 'Compliance Navigator' }).count() >= 1, 'it keeps its name (label)')
      await shot(p, 'd-compliance-390')
      await c.close()
    })

    for (const [tag, url, link] of [['invoice', INV && `/projects/${P}/invoices/${INV}`, 'invoice-copy-link'], ['receipt', RCT && `/projects/${P}/receipts/${RCT}`, 'receipt-copy-link']]) {
      if (!url) continue
      await step(`E · 390: the ${tag}'s page — ← · number and state · icons on one row`, async () => {
        const { c, p } = await ctx(PHONE)
        await go(p, url)
        const back = await box(p, '[data-testid="paper-back"]'), icon = await box(p, `[data-testid="${link}"]`), h1 = await box(p, 'header h1')
        ok(!!back, 'the ← shows')
        ok(back && icon && h1 && Math.abs(back.y + back.h / 2 - (icon.y + icon.h / 2)) < 10 && Math.abs(h1.y + h1.h / 2 - (back.y + back.h / 2)) < 12, '← · the number · the icons share the row', JSON.stringify({ back, icon, h1 }))
        ok(!(await shown(p, 'header nav, header [class*="crumb"]')), 'the crumb rests')
        ok(!(await p.evaluate(() => [...document.querySelectorAll('header button')].some((b) => (b.textContent || '').includes('Back to') && b.getBoundingClientRect().width > 0))), 'the Back button’s words rest (the ← is the door)')
        await shot(p, `e-${tag}-390`)
        await p.locator('[data-testid="paper-back"]').tap()
        await p.waitForURL((u) => /\/money/.test(String(u)), { timeout: 10000 }).catch(() => {})
        ok(/\/projects\/[^/]+\/money/.test(p.url()), '← goes where Back went (the project’s Payments)', p.url())
        await c.close()
      })
    }

    await step('F · 390: Finance — the pills and the search glyph on one row, the kinds under it; a card’s ⋮ in its head; help folds', async () => {
      const { c, p } = await ctx(PHONE)
      for (const [tab, pill] of [['money-out', 'Status:'], ['money-in', 'Status:']]) {
        await go(p, `/company/finance/${tab}`)
        const s = await box(p, `[data-testid="finance-${tab}"] button[aria-label^="Search"]`), st = await p.evaluate((w) => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim().startsWith(w)); if (!b) return null; const r = b.getBoundingClientRect(); return { y: r.y, h: r.height } }, pill)
        ok(s && st && Math.abs(s.y + s.h / 2 - (st.y + st.h / 2)) < 8, `${tab}: Status and the search glyph on one row`, JSON.stringify({ s, st }))
        ok(!(await shown(p, 'input[type="search"], [role="searchbox"]')), `${tab}: no search box at rest (its glyph)`)
        const k = await box(p, `[data-testid="${tab}-kinds"]`)
        ok(k && st && k.y > st.y + st.h - 2, `${tab}: the kinds under the row`, JSON.stringify({ k, st }))
        const heads = await p.evaluate(() => [...document.querySelectorAll('[data-card]')].slice(0, 6).map((cd) => { const r = cd.getBoundingClientRect(); const m = cd.querySelector('[data-testid="row-kebab"]'); if (!m) return null; const b = m.getBoundingClientRect(); return { top: b.top - r.top, right: r.right - b.right } }).filter(Boolean))
        ok((tab !== 'money-out' || heads.length > 0) && heads.every((h) => h.top < 40 && h.right < 28), `${tab}: each card's ⋮ in its head's corner`, JSON.stringify(heads))
      }
      await go(p, '/company/finance/money-in')
      const more = p.locator('[data-testid="finance-help-more"]').first()
      if (await more.count()) {
        const before = (await p.locator('[data-testid="finance-help"]').first().innerText()).length
        await more.tap(); await settle(p, 300)
        const after = (await p.locator('[data-testid="finance-help"]').first().innerText()).length
        ok(after > before, 'a long help reads its first sentence and More opens the rest in place', `${before} → ${after}`)
      } else ok(false, 'a long help folds to More (Client payments’ Invoices)')
      await go(p, '/company/finance/vendors')
      const vs = await box(p, 'button[aria-label^="Search vendors"]'), vc = await box(p, '[data-testid="finance-chips"]')
      ok(vs && vc && Math.abs(vs.y + vs.h / 2 - (vc.y + vc.h / 2)) < 10, 'Vendors: the chips and the search glyph on one row', JSON.stringify({ vs, vc }))
      const vk = await p.evaluate(() => [...document.querySelectorAll('[data-card]')].slice(0, 4).map((cd) => { const r = cd.getBoundingClientRect(); const m = cd.querySelector('[data-testid="row-kebab"]'); if (!m) return null; const b = m.getBoundingClientRect(); return { top: b.top - r.top, right: r.right - b.right } }).filter(Boolean))
      ok(vk.length > 0 && vk.every((h) => h.top < 40 && h.right < 28), 'Vendors: a card’s ⋮ in its head’s corner, never alone on a line', JSON.stringify(vk))
      await go(p, '/company/finance/todo')
      const ts = await box(p, 'button[aria-label="Search Needs your attention"]'), tc = await box(p, '[data-testid="todo-chips"]')
      ok(ts && tc && Math.abs(ts.y + ts.h / 2 - (tc.y + tc.h / 2)) < 10, 'Needs your attention: the chips and the search glyph on one row', JSON.stringify({ ts, tc }))
      await shot(p, 'f-todo-390')
      await c.close()
    })

    await step('G · 390: Reports — the range is a pill with Export’s glyph on its row; the chips rest', async () => {
      const { c, p } = await ctx(PHONE)
      for (const [tab, id, exp] of [['projects', 'project-insights-range-pill', 'project-insights-export'], ['meetings', 'meeting-report-range-pill', 'meeting-report-export'], ['health', 'health-range-pill', 'health-export']]) {
        await go(p, `/company/reports/${tab}`)
        const pill = await box(p, `[data-testid="${id}"]`), e = await box(p, `[data-testid="${exp}"]`)
        ok(pill && e && Math.abs(pill.y + pill.h / 2 - (e.y + e.h / 2)) < 8 && e.w <= 48, `${tab}: the pill and Export's glyph on one row`, JSON.stringify({ pill, e }))
        ok(!(await shown(p, '[role="radiogroup"][aria-label="Range"]')), `${tab}: the range chips rest on a phone`)
        if (tab === 'projects') {
          await p.locator(`[data-testid="${id}"] button`).tap(); await settle(p, 400)
          ok(await p.getByRole('menuitemradio').count() >= 4, `${tab}: the pill's sheet lists every range`)
          await p.keyboard.press('Escape'); await settle(p, 300)
          const over = await p.evaluate(() => [...document.querySelectorAll('[data-testid="project-insights-tiles"] > *')].filter((t) => { const r = t.getBoundingClientRect(); return [...t.querySelectorAll('*')].some((x) => x.getBoundingClientRect().right > r.right + 1) }).length)
          ok(over === 0, `${tab}: nothing runs past its tile (the change tag wraps)`, String(over))
        }
        await shot(p, `g-${tab}-390`)
      }
      await go(p, '/company/reports/finance')
      const pp = await box(p, '[data-testid="report-period"]'), fe = await box(p, '[data-testid="report-export"]')
      ok(pp && fe && Math.abs(pp.y + pp.h / 2 - (fe.y + fe.h / 2)) < 8, 'finance: Period and Export’s glyph on one row', JSON.stringify({ pp, fe }))
      await c.close()
    })

    await step('H · 390: the Compliance Navigator — the intro folds to More; the agency tag under the title', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, '/compliance')
      const more = p.locator('[data-testid="navigator-intro-more"]')
      ok(await more.isVisible(), 'More shows on a phone')
      const h0 = (await box(p, '[data-testid="navigator-progress"]')).h
      await more.tap(); await settle(p, 300)
      const h1 = (await box(p, '[data-testid="navigator-progress"]')).h
      ok(h1 > h0, 'More opens the rest in place', `${h0} → ${h1}`)
      /* (REG-7803, bug fix — 2026-12-01) opened, the phone's fold reads the desk's words letter for letter: the paragraph holds the desk's run (hidden
         here) and the phone's split (shown); with the press taken out, the two read the same — no word run into the link ("…fromSettings") */
      const words = await p.$eval('[data-testid="navigator-progress"]', (el) => {
        const norm = (s) => (s || '').replace(/\s+/g, ' ').trim()
        const kids = [...el.children]
        const whole = kids.find((k) => getComputedStyle(k).display === 'none'), split = kids.find((k) => getComputedStyle(k).display !== 'none')
        if (!whole || !split) return null
        const c = split.cloneNode(true); c.querySelectorAll('[data-testid="navigator-intro-more"]').forEach((b) => b.remove())
        return { desk: norm(whole.textContent), phone: norm(c.textContent) }
      })
      ok(words && words.desk && words.desk === words.phone, 'opened, the fold reads the desk’s words letter for letter', JSON.stringify(words))
      const t = await p.evaluate(() => { const a = document.querySelector('[data-testid="navigator-action"]'); const ti = a.querySelector('[data-testid="navigator-steps-toggle"]'); const ag = a.querySelector('[data-testid="navigator-agency"]'); return { title: ti.firstElementChild.getBoundingClientRect().bottom, agency: ag.getBoundingClientRect().top } })
      ok(t.agency >= t.title - 1, 'the agency tag sits under the title', JSON.stringify(t))
      await shot(p, 'h-navigator-390')
      await c.close()
    })

    await step('I · 390: the Messages composer is one row — + · the box · Send', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, `/projects/${P}/messages`)
      const add = await box(p, '[data-testid="conversation-composer"] [data-testid="thread-add"]'), field = await box(p, '[data-testid="conversation-composer"] textarea'), send = await box(p, '[data-testid="conversation-composer"] [data-testid="thread-send"]')
      ok(add && field && send && add.b <= field.b + 2 && send.b <= field.b + 2 && add.b > field.y && send.b > field.y && add.r <= field.x + 2 && send.x >= field.r - 2, '+ · the box · Send share the row', JSON.stringify({ add, field, send }))
      ok(await p.evaluate(() => !!document.querySelector('[data-testid="conversation-composer"]').closest('[data-page-foot]')), 'L · the composer is declared to the shell (data-page-foot)')
      await shot(p, 'i-messages-390')
      await c.close()
    })

    await step('J · 390: the Schedule — the ⋮ beside who sees it, Share under the words', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, `/projects/${P}/schedule`)
      const sees = await box(p, '[data-testid="client-sees"]'), k = await box(p, '[data-testid="schedule-kebab"]'), sh = await box(p, '[data-testid="schedule-share"]')
      ok(sees && k && k.y < sees.b && k.b > sees.y, 'the ⋮ shares the who-sees line', JSON.stringify({ sees, k }))
      if (sh) ok(sh.y >= sees.b - 2 && sh.x < sees.x + 40, 'Share n changes under the words, at their start', JSON.stringify({ sees, sh }))
      ok(await p.evaluate(() => [...document.querySelectorAll('[data-testid="add-milestone"]')].some((b) => !!b.closest('[data-page-foot]'))), 'L · the New milestone foot is declared to the shell')
      await shot(p, 'j-schedule-390')
      await c.close()
    })

    await step('L · 390: the project’s site bar is declared to the shell', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, `/projects/${P}/files`)
      const bar = await p.evaluate(() => { const n = document.querySelector('[data-testid="project-site-bar"]'); return n ? n.hasAttribute('data-page-foot') : null })
      ok(bar !== false, 'the site bar wears data-page-foot (or isn’t drawn for this project)', String(bar))
      await c.close()
    })

    await step('M · 390: the Schedule — a milestone’s Mark done on its row’s foot line, under its bar', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, `/projects/${P}/schedule`)
      const r = await p.evaluate(() => { const it = [...document.querySelectorAll('[data-testid="phone-milestone"]')].find((x) => x.querySelector('[data-testid="phone-done"]')); if (!it) return null
        const btn = it.querySelector('[data-testid="phone-done"]'), d = btn.getBoundingClientRect(), bar = it.querySelector('[data-testid="phone-track"]').getBoundingClientRect(), name = it.querySelector(':scope > button > span:nth-of-type(2)').getBoundingClientRect()
        const word = document.createRange(); word.selectNodeContents(btn); const w = word.getBoundingClientRect()
        return { doneMid: d.top + d.height / 2, bar: bar.bottom, nameX: name.left, wordX: w.left } })
      ok(r && r.doneMid > r.bar + 8, 'Mark done sits under the row’s bar (its foot line)', JSON.stringify(r))
      ok(r && Math.abs(r.wordX - r.nameX) < 6, '…its word starting where the name starts', JSON.stringify(r))
      await shot(p, 'm-schedule-390')
      await c.close()
      const t = await ctx(TAB)
      await go(t.p, `/projects/${P}/schedule`)
      const u = await t.p.evaluate(() => { const it = [...document.querySelectorAll('[data-testid="phone-milestone"]')].find((x) => x.querySelector('[data-testid="phone-done"]')); if (!it) return 'no rows'
        const d = it.querySelector('[data-testid="phone-done"]').getBoundingClientRect(), bar = it.querySelector('[data-testid="phone-track"]').getBoundingClientRect(); return d.bottom <= bar.top ? 'on the name line' : 'moved' })
      ok(u !== 'moved', '768 upright: the rows keep Mark done on the name’s line (or show the timeline)', u)
      await t.c.close()
    })

    if (PLAN) await step('N · 390: the marked plan’s page — ← · name · Download PDF · ⋮ on one row; Include Studio only in the ⋮', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, `/projects/${P}/floor-plan/${PLAN}`, 1800)
      const back = await box(p, '[data-testid="paper-back"]'), dl = await box(p, '[data-testid="plan-print-download"]'), menu = await box(p, '[data-testid="plan-print-menu"]'), h1 = await box(p, 'header h1')
      ok(back && dl && menu && h1 && [dl, menu, h1].every((b) => Math.abs(b.y + b.h / 2 - (back.y + back.h / 2)) < 12), '← · the name · Download PDF · ⋮ share the row', JSON.stringify({ back, dl, menu, h1 }))
      ok(!(await shown(p, 'header label')) && !(await p.evaluate(() => [...document.querySelectorAll('header button')].some((b) => (b.textContent || '').includes('Back to') && b.getBoundingClientRect().width > 0))), 'the switch and Back’s words rest on a phone')
      await p.locator('[data-testid="plan-print-menu"]').tap(); await settle(p, 500)
      const item = p.locator('[data-testid="plan-print-studio-only"]')
      ok(await item.getAttribute('aria-checked') === 'true', 'the ⋮ holds Include Studio only, ticked (the switch’s state)')
      await item.tap(); await settle(p, 500)
      await p.locator('[data-testid="plan-print-menu"]').tap(); await settle(p, 500)
      ok(await p.locator('[data-testid="plan-print-studio-only"]').getAttribute('aria-checked') === 'false', 'a tap unticks it — the same state the desk’s switch holds')
      await shot(p, 'n-plan-print-390')
      await c.close()
      const d = await ctx(DESK)
      await go(d.p, `/projects/${P}/floor-plan/${PLAN}`, 1800)
      ok(await shown(d.p, 'header label') && !(await shown(d.p, '[data-testid="plan-print-menu"]')), '1440: the switch, no ⋮')
      await d.c.close()
    })

    await step('O · 390: Compliance rows — Mark done is the house text button on a phone, the box at a desk', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, `/projects/${P}/compliance`)
      const a = await p.evaluate(() => [...document.querySelectorAll('[data-testid="compliance-done"]')].map((b) => b.getAttribute('data-appearance')))
      ok(a.length > 0 && a.every((x) => x === 'text'), 'every Mark done is a text button on a phone', JSON.stringify(a))
      await c.close()
      const d = await ctx(DESK)
      await go(d.p, `/projects/${P}/compliance`)
      const b = await d.p.evaluate(() => [...document.querySelectorAll('[data-testid="compliance-done"]')].map((x) => x.getAttribute('data-appearance')))
      ok(b.length > 0 && b.every((x) => x === 'outlined'), '1440: the outlined box, as before', JSON.stringify(b))
      await d.c.close()
    })

    if (PLAN) await step('P · 390: Mark up on a phone reaches every markup tool', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, `/projects/${P}/floor-plan?plan=${PLAN}&markup=1`, 1800)
      const row = await p.evaluate(() => [...document.querySelectorAll('[data-testid="plan-tools"] [role="radio"]')].map((e) => (e.textContent || '').trim()))
      ok(['Select', 'Pen', 'Box', 'Arrow', 'Text'].every((t) => row.includes(t)), 'the row: Select · Pen · Box · Arrow · Text', JSON.stringify(row))
      await p.locator('[data-testid="plan-tools-more"]').tap(); await settle(p, 600)
      const more = await p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role^="menuitem"]')].map((e) => (e.textContent || '').trim()))
      const want = ['Pin', 'Photo', 'Zone', 'Cloud', 'Callout', 'Stamp', 'Measure', 'Erase', 'Colour and thickness', 'Undo your last mark', 'Set the scale']
      ok(want.every((w) => more.some((m) => m.startsWith(w))), 'More tools: every other tool, colour and thickness, Undo, the scale', JSON.stringify(more))
      await p.keyboard.press('Escape'); await settle(p, 300)
      ok(await p.getByRole('button', { name: 'Zoom in' }).count() > 0, 'zoom on the frame')
      await shot(p, 'p-markup-390')
      await c.close()
    })

    for (const [tag, o] of [['320', P320], ['844×390', SIDE]]) {
      await step(`K · ${tag}: every route holds the screen's width`, async () => {
        const { c, p } = await ctx(o)
        const wide = []
        for (const u of ROUTES) { await go(p, u, 900); const s = await overflow(p); if (s > 1) wide.push(`${u} +${s}`) }
        ok(wide.length === 0, `${tag}: no page runs sideways`, wide.join(' | '))
        await c.close()
      })
    }

    await step('K · 768 touch: a tablet keeps the switch at its own width (the phone’s row is the phone’s)', async () => {
      const { c, p } = await ctx(TAB)
      await go(p, `/projects/${P}/tasks`)
      ok(!(await p.evaluate(() => !!document.querySelector('[data-project-views][data-full]'))), 'no full-row switch at 768')
      await go(p, '/company/reports/projects')
      ok(await shown(p, '[role="radiogroup"][aria-label="Range"]') && !(await shown(p, '[data-testid="project-insights-range-pill"]')), 'the range chips, not the pill, at 768')
      await c.close()
    })

    await step('K · 1440: the desk keeps its pieces and shows none of the phone’s', async () => {
      const { c, p } = await ctx(DESK)
      if (INV) {
        await go(p, `/projects/${P}/invoices/${INV}`)
        ok(!(await shown(p, '[data-testid="paper-back"]')), 'invoice: no ← at a desk')
        ok(await p.getByRole('button', { name: 'Back to Payments' }).isVisible() && await shown(p, 'header nav, header [class*="crumb"]'), 'invoice: the crumb and Back to Payments, as before')
      }
      await go(p, '/projects?view=list')
      ok(!(await p.evaluate(() => !!document.querySelector('[data-testid="card-menu"]'))), 'projects: the table, no cards')
      await go(p, '/company/reports/projects')
      ok(await shown(p, '[role="radiogroup"][aria-label="Range"]') && !(await shown(p, '[data-testid="project-insights-range-pill"]')), 'reports: the range chips and the outlined Export')
      await go(p, '/compliance')
      ok(!(await p.locator('[data-testid="navigator-intro-more"]').isVisible()), 'navigator: the intro reads whole, no More')
      await go(p, `/projects/${P}/compliance`)
      ok(await p.getByRole('button', { name: 'Compliance Navigator' }).evaluate((b) => (b.textContent || '').includes('Compliance Navigator')), 'compliance: the Navigator keeps its words at a desk')
      await shot(p, 'k-compliance-1440')
      await c.close()
    })
  } finally {
    await browser.close()
    putBack()
  }
  if (errs.length) console.log('page errors:', [...new Set(errs)].slice(0, 6).join(' | '))
  console.log(`\nph-c: ${pass} ok · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
