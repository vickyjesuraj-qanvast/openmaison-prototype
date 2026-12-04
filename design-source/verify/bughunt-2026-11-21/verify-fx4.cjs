// The bug-hunt over 19–21 Nov's builds (2026-11-21), fix lane FX4 — the leftovers the earlier fix lanes recommended, one block each, asserted
// by real presses and real requests (every block fails on the base `3e10a0d9` and passes after):
//  T1 · row tools        a mouse press on a row's tool (the quote editor's Items and Measurements ⋮, the Schedule's row ⋮, a Dashboard card's
//                        head and its Needs rows' ⋮, the Visualizer's version tile, the to-do template editor's ⋮) leaves it at rest once the
//                        pointer goes — keyboard focus still lights it (Tab · Shift+Tab); under a finger the tools stay at rest (shown)
//  T2 · project seeds    no shell page carries a project's ghost seed; a project's page carries its own (Tasks / Files first runs, Money band,
//                        Open to-dos) and no other project's; a client-side visit's loader draws the Open to-dos card as the page does
//                        (Shalini Menon's completed project: none; Ryan D’Souza's: its one row) — it drew three overdue rows for every project
//  T3 · two grades       a list holding a quote that offers two grades ("Standard" · "Premium") reads both names whole in its Total column (160
//                        at a desk); every other column keeps its width; a list with no such quote keeps 120 — a touch tablet keeps 100 and a
//                        cut name says itself on a tap (REG-5894, the closing regression's restatement)
//  T4 · Hangout words    How it went: "… booked a chat — each one a lead." (no "source Hangout" — a booked number already on a lead keeps its own)
//  T5 · the snackbar     while the Dashboard is arranged at a desk, a ⋮ move's Undo starts where the cards start — over none of the left
//                        column's grips; Done puts it back at the rail + 32; a touch tablet keeps it where it was
//  T6 · /confirm files   "Files from …" links the file itself at its share address (no `?thumb=1`) — the PDF opens, signed out
//  T7 · milestone ring   a member who may not change the schedule opens a milestone: its to-do's ring ticks (the to-do's own rule), as on the
//                        project's To-dos tab — it was disabled while the line opened a live to-do panel
//  T8 · Existing template Save as a template › Existing template lists only the templates this member may change (a Designer: their own)
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every row it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-fx4.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-fx4.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (p, ms = 600) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
const go = async (p, url, ms = 1200) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, ms) }
const shot = (p, name, full = false) => p.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full }).catch(() => {})
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 120)); v = await fn() } return v }
const fetchHtml = async (url) => (await fetch(BASE + url)).text()

/* every row this probe touches, whole — put back column by column (S44T's pattern) */
const BK = []
const backup = (table, where, key = 'id') => { const t = `fx4_bk_${BK.length}`; sql(`drop table if exists ${t}; create table ${t} as select * from ${table} where ${where}`); BK.push({ t, table, where, key }) }
const restoreAll = () => {
  for (const { t, table, where, key } of BK.slice().reverse()) {
    const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('${table}')`)
    sql(`delete from ${table} where (${where}) and ${key} not in (select ${key} from ${t})`)
    sql(`update ${table} set (${cols}) = (select ${cols} from ${t} where ${t}.${key} = ${table}.${key}) where ${key} in (select ${key} from ${t}); insert or ignore into ${table} select * from ${t}; drop table ${t}`)
  }
  BK.length = 0
}
const youAre = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end`)

/* the records */
const Q_DRAFT = '39e4c832-bf4a-409e-bf41-bfc8d19b4340'   // OM-10001, Olivia Martinez — Items
const Q_GRADED = 'd751c689-287e-4e9c-aeb3-0db38219fda1'  // OM-10008, Vivien Lee — two grades, the home's rooms
const Q_CONFIRM = 'f529ab6d-5c59-4cb9-abf3-4e79385d20fb' // OM-10007, Serena Koh — Sent to Client (its confirmation link)
const P_RUN = 'e920e218-7c5b-4ff9-a27b-e62d73c99367'     // P-2026-001, Ryan D’Souza — one open to-do
const P_SCHED = 'a3f655a3-c603-42b0-af12-2767a0500138'   // P-2026-002, Benjamin Han
const P_DONE = '9e7a3ddd-eb39-4fb1-aaf6-7e019bbc09ea'    // P-2025-001, Shalini Menon — completed, nothing open
const PAINTING = '419afd6f-5a47-494c-a9b2-44c531c8fe7c'   // P-2026-002's Painting, three open to-dos
const DESIGN = 'b46000d1-1638-4c7c-af20-bebbcc3b9744'     // Kevin Ng's design
const TPL = '53a859ef-9545-4228-8cc3-11f2183ddff9'        // Template 1 (Dane's)
const OLIVIA = '2bc08444-0409-47c3-9675-0750977c5838'
const PDF_FROM = '045b7466-26e0-4a4f-a849-2cc1847dc388', PDF = 'fx4-probe-drawing-0001'
const PROJECT_IDS = sql(`select id from projects`).split('\n').filter(Boolean)
const projectSeeds = (html) => {
  const out = []
  for (const m of html.matchAll(/(lead|project)\.([A-Za-z0-9-]+)\.(tasks|files|money|my-work|todo-overdue|todo-today|todo-week|todo-later)\\?"\s*:\s*(true|false|\d+)/g)) {
    if (PROJECT_IDS.includes(m[2])) out.push({ id: m[2], key: `${m[1]}.${m[3]}`, value: m[4] })
  }
  return out
}

;(async () => {
  const you0 = one(`select id from members where is_you = 1`)
  const prefs0 = one(`select ifnull(dashboard_prefs, '') from members where id = 'dane'`)
  /* a Dashboard visit stamps the member's marks (Since you were last here) — put back as found */
  const marks0 = JSON.parse(sql(`select json_group_array(json_object('id', id, 'seen', dashboard_seen_at, 'since', dashboard_since_at)) from members`))
  const b = await chromium.launch()
  const errors = []
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  const opacity = (loc) => loc.evaluate((el) => Number(getComputedStyle(el).opacity))
  try {
    youAre('dane')

    await step('T1 · a row tool pressed with the mouse rests once the pointer goes; the keyboard still lights it', async () => {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await page(ctx, 't1')
      /** press `btn` with the mouse (its row hovered first) and close what it opened with a press on the page's empty top; the house menu hands the
          focus back to its trigger as it closes (a pick, a second press on the ⋮) — here put there by the page's script after the mouse press, the
          state that hand-back leaves (no keyboard, so no :focus-visible); move the pointer away. Then Tab · Shift+Tab back to it with the keyboard.
          `tool` is what fades. A control the press itself keeps focused (the Visualizer's version tile) needs no hand-back. */
      const cycle = async (label, { hover, btn, tool, rest }) => {
        await btn.scrollIntoViewIfNeeded().catch(() => {})
        if (hover) await hover.hover().catch(() => {})
        await btn.click(); await p.waitForTimeout(450)
        if (await p.locator('[role="menu"]').count()) { await p.mouse.click(720, 2); await p.waitForTimeout(350) }
        if (!(await btn.evaluate((el) => el === document.activeElement))) await btn.evaluate((el) => el.focus({ preventScroll: true }))
        await p.mouse.move(720, 2); await p.waitForTimeout(550)
        const focused = await btn.evaluate((el) => el === document.activeElement)
        const away = await opacity(tool)
        ok(focused && away <= rest + 0.01, `${label}: after a mouse press it rests once the pointer goes, the focus still on it (opacity ${away}, rest ${rest})`, { away, focused })
        await p.keyboard.press('Tab'); await p.waitForTimeout(120); await p.keyboard.press('Shift+Tab'); await p.waitForTimeout(450)
        const back = await btn.evaluate((el) => el === document.activeElement)
        const lit = await opacity(tool)
        ok(back && lit > 0.99, `${label}: the keyboard's focus lights it (opacity ${lit})`, { back, lit })
        await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(150)
      }

      await go(p, `/quotes/${Q_DRAFT}`, 1800)
      const ik = p.locator('button[aria-label^="More options for"]').first()
      await cycle('Items ⋮', { hover: ik.locator('xpath=ancestor::*[@role="row"][1]'), btn: ik, tool: ik.locator('xpath=ancestor::*[contains(@class,"__kebab")][1]'), rest: 0.45 })
      await shot(p, 'fx4-t1-items-after-press')

      await go(p, `/quotes/${Q_GRADED}?section=areas`, 2000)
      const ak = p.locator('[class*="areas-module"][class*="__kebab"] button').first()
      await cycle('Measurements ⋮', { hover: ak.locator('xpath=ancestor::*[@role="row"][1]'), btn: ak, tool: ak.locator('xpath=ancestor::*[contains(@class,"__kebab")][1]'), rest: 0.45 })

      await go(p, `/projects/${P_SCHED}/schedule`, 2000)
      const sk = p.locator('[class*="rowKebab"] button').nth(1)
      await cycle('Schedule row ⋮', { hover: sk.locator('xpath=ancestor::*[contains(@class,"__row")][1]'), btn: sk, tool: sk.locator('xpath=ancestor::*[contains(@class,"__rowKebab")][1]'), rest: 0 })

      await go(p, '/dashboard', 2000)
      const dk = p.getByTestId('menu-pipeline')
      await cycle('Dashboard card ⋮', { hover: dk.locator('xpath=ancestor::*[contains(@class,"__head")][1]'), btn: dk, tool: dk.locator('xpath=ancestor::*[contains(@class,"__tools")][1]'), rest: 0 })
      const nk = p.locator('[class*="inbox-module"][class*="__more"] button').first()
      await cycle('Needs row ⋮', { hover: nk.locator('xpath=ancestor::*[contains(@class,"__row")][1]'), btn: nk, tool: nk.locator('xpath=ancestor::*[contains(@class,"__more")][1]'), rest: 0 })

      await go(p, `/visualizer/${DESIGN}`, 3000)
      const vt = p.locator('[data-testid="viz-version"][aria-pressed="true"]').first()
      await cycle('Visualizer tile', { btn: vt, tool: vt.locator('xpath=ancestor::*[contains(@class,"__tile")][1]').locator('[class*="__kebab"]').first(), rest: 0 })

      await go(p, `/templates/tasks/${TPL}`, 2000)
      const row = p.locator('[data-testid="template-step"]').first()
      const tm = row.getByTestId('template-step-menu')
      const handle = row.getByTestId('template-step-handle')
      await cycle('To-do template ⋮ (the drag handle in the ring’s place)', { hover: row, btn: tm, tool: handle, rest: 0 })
      await ctx.close()

      /* under a finger the tools stay at rest (shown) */
      const t = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); const q = await page(t, 't1-touch')
      await go(q, '/dashboard', 2000)
      const tt = q.locator('[class*="cards-module"][class*="__tools"]').first()
      ok((await tt.count()) && (await opacity(tt)) > 0.99, 'a touch tablet: a Dashboard card’s ⋮ shows at rest')
      const tn = q.locator('[class*="inbox-module"][class*="__more"]').first()
      ok((await tn.count()) && (await opacity(tn)) > 0.99, 'a touch tablet: a Needs row’s ⋮ shows at rest')
      await go(q, `/templates/tasks/${TPL}`, 2000)
      const th = q.getByTestId('template-step-handle').first()
      ok((await th.count()) && (await opacity(th)) > 0.99, 'a touch tablet: the to-do template’s drag handle shows at rest')
      await t.close()
    })

    await step('T2 · a project’s ghost seed comes with its own page, never with every shell page', async () => {
      for (const url of ['/dashboard', '/quotes', '/tasks', '/projects']) {
        const seeds = projectSeeds(await fetchHtml(url))
        ok(seeds.length === 0, `${url}: no project-keyed seed (was one set per visible project)`, { found: seeds.length, projects: new Set(seeds.map((s) => s.id)).size })
      }
      for (const [label, pid] of [['P-2026-001 (running, one open)', P_RUN], ['P-2025-001 (completed, nothing open)', P_DONE]]) {
        const seeds = projectSeeds(await fetchHtml(`/projects/${pid}`))
        const others = seeds.filter((s) => s.id !== pid)
        const own = Object.fromEntries(seeds.filter((s) => s.id === pid).map((s) => [s.key, s.value]))
        const leadId = one(`select lead_id from projects where id = '${pid}'`)
        const tasks = Number(one(`select count(*) from lead_tasks where lead_id = '${leadId}'`)), open = Number(one(`select count(*) from lead_tasks where lead_id = '${leadId}' and done = 0`))
        const files = Number(one(`select count(*) from lead_files where lead_id = '${leadId}' and deleted_at is null`)), stage = one(`select stage from projects where id = '${pid}'`)
        ok(others.length === 0, `${label}: no other project’s keys on its page`, { others: others.length })
        ok(own['lead.tasks'] === String(tasks === 0) && own['lead.files'] === String(files === 0) && own['lead.money'] === String(stage !== 'completed'), `${label}: its Tasks / Files first runs and Money band are seeded`, own)
        ok(own['project.my-work'] === String(stage !== 'completed' || open > 0), `${label}: its Open to-dos card — ${stage !== 'completed' || open > 0 ? 'drawn' : 'none'}`, own)
        const counted = ['overdue', 'today', 'week', 'later'].reduce((n, g) => n + Number(own[`project.todo-${g}`] ?? 0), 0)
        ok(counted === open, `${label}: its ${open} open to-do(s) by group`, own)
      }
      /* a client-side visit's loader, on a browser that never saw the project */
      for (const [label, name, pid, want] of [['P-2025-001', 'Shalini', P_DONE, 'none'], ['P-2026-001', 'Ryan', P_RUN, 'one']]) {
        const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' }); const p = await page(c, `t2-${name}`)
        await go(p, '/projects?scope=all', 1500)
        const cdp = await c.newCDPSession(p)
        await cdp.send('Network.enable')
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 24 * 1024, uploadThroughput: 1024 * 1024 })
        await p.locator('[role="row"][data-kb-row]', { hasText: name }).first().locator('[data-kb-open]').first().click()
        const loader = await until(() => p.evaluate(() => {
          const vis = (e) => e.getClientRects().length > 0
          const root = [...document.querySelectorAll('[role="status"][aria-label="Loading project"]')].find((e) => vis(e) && !e.closest('[class*="page-reveal-module__"]'))
          if (!root) return null
          const card = root.querySelector('[data-card="my-work"]')
          return { card: !!card, rows: card ? [...card.querySelectorAll('[class*="my-work-card-module__"][class*="__row"]')].filter(vis).length : 0 }
        }), (v) => v !== null, 15000)
        await shot(p, `fx4-t2-loader-${name.toLowerCase()}`)
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
        ok(loader !== null, `${label}: the loader streamed on the client-side visit`)
        if (want === 'none') ok(loader && loader.card === false, `${label}: the loader draws no Open to-dos card, as the page (it drew three overdue rows)`, loader)
        else ok(loader && loader.card && loader.rows === 1, `${label}: the loader draws its one open to-do (it drew three)`, loader)   // (the standard page 2026-11-25, a deliberate change) back to the pre-24-Nov reading: the demo's project address is its Overview again
        await c.close()
      }
    })

    await step('T3 · a two-grade quote’s names read whole in the lists’ Total column; nothing else moves', async () => {
      backup('quotes', `id = '${Q_GRADED}'`)
      sql(`update quotes set grades_json = '{"names":["Standard","Premium"],"noun":"board","trades":["Carpentry"]}' where id = '${Q_GRADED}'`)
      const vivien = one(`select lead_id from quotes where id = '${Q_GRADED}'`)
      const heads = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[role="table"][aria-label="Quotes"] [role="columnheader"][data-col]')].map((h) => [h.getAttribute('data-col'), Math.round(h.getBoundingClientRect().width)])))
      const names = (p) => p.evaluate(() => [...document.querySelectorAll('[data-testid="quote-grade-figures"] [class*="figName"]')].map((n) => ({ t: n.textContent, cut: n.scrollWidth > n.clientWidth + 0.5 })))
      /* (the bug-hunt's closing regression 2026-11-22, REG-5894 — a deliberate change) a touch tablet keeps its 100: the 136 ran the amount under
         the frozen ⋮ at 768 (rq-k4, P-11) and cut the title's line at 1024 held sideways (clist). There a cut name says itself in full on a tap. */
      for (const [w, h, touch, total] of [[1440, 1024, false, 160], [1024, 768, true, 100], [768, 1024, true, 100]]) {
        const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch }); const p = await page(c, `t3-${w}`)
        await go(p, `/leads/${OLIVIA}/quotes`, 1500)
        const plain = await heads(p)
        for (const url of ['/quotes?scope=all', `/leads/${vivien}/quotes`]) {
          await go(p, url, 1500)
          const n = await names(p), hd = await heads(p)
          const where = url.startsWith('/quotes') ? 'Tools › Quotes' : 'the lead’s Quotes tab'
          if (!touch) ok(n.length >= 2 && n.every((x) => !x.cut), `${w} ${where}: ${n.map((x) => x.t).join(' · ')} read whole`, n)
          else {
            /* a cut name: a tap on it shows the whole name in the house tooltip */
            const i = n.findIndex((x) => x.cut)
            ok(n.length >= 2 && i >= 0, `${w} ${where}: a name too long for the 100 is cut (${n.map((x) => `${x.t}${x.cut ? ' cut' : ''}`).join(' · ')})`, n)
            if (i >= 0) {
              const nm = p.locator('[data-testid="quote-grade-figures"] [class*="figName"]').nth(i)
              await nm.scrollIntoViewIfNeeded().catch(() => {}); await nm.tap(); await p.waitForTimeout(500)
              const tip = p.locator('[role="tooltip"]').last()
              const tt = (await tip.count()) ? (await tip.innerText()).trim() : ''
              ok(tt === n[i].t || (tt.includes(n[i].t) && /grades — .*; the client picks$/.test(tt)), `${w} ${where}: a tap on the cut “${n[i].t}” shows it whole (“${tt}”) — in the pair's own tooltip, which names both grades (r19 2026-12-03, a deliberate change — REG-8102)`)
              await p.mouse.click(5, 5).catch(() => {}); await p.waitForTimeout(250)
            }
          }
          ok(hd.total === total, `${w}: the Total column is ${total} (${hd.total})`, hd)
          const moved = Object.keys(plain).filter((k) => k !== 'total' && k !== 'title' && !(url.startsWith('/quotes') && (k === 'due' || k === 'valid')) && plain[k] !== hd[k] && hd[k] !== undefined)   // (the studio knobs 2026-11-27, a deliberate change) Apps › Quotes' Follow up · Valid until are 148 (REG-7050)
          ok(moved.length === 0, `${w}: every other column keeps its width`, { moved, plain, hd })
          if (w === 1440 && url.startsWith('/quotes')) await p.locator('[data-testid="quote-grade-figures"]').first().screenshot({ path: path.join(dir, 'fx4-t3-grades-1440.png') }).catch(() => {})
        }
        ok(plain.total === (touch ? 100 : 120), `${w}: a list with no two-grade quote keeps ${touch ? 100 : 120}`, plain)
        await c.close()
      }
      restoreAll()
      ok(one(`select grades_json from quotes where id = '${Q_GRADED}'`).includes('"E1"'), 'put back: OM-10008’s grade names')
    })

    await step('T4 · How it went says each booking is a lead — not "source Hangout"', async () => {
      const c = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await page(c, 't4')
      await go(p, '/qanvast-ops/hangouts/hge-qh-2026-marina?view=results', 1500)
      const line = (await p.getByTestId('hangout-leads-line').innerText().catch(() => '')).replace(/\s+/g, ' ')
      ok(/booked a chat — each one a lead\. /.test(line + ' ') && !/source Hangout/.test(line), `the line: “${line}”`)
      await c.close()
    })

    await step('T5 · the Undo snackbar while arranging the Dashboard starts where the cards start', async () => {
      const rect = (p) => p.evaluate(() => {
        const r = (e) => { if (!e) return null; const x = e.getBoundingClientRect(); return { l: Math.round(x.left), t: Math.round(x.top), r: Math.round(x.right), b: Math.round(x.bottom) } }
        const page = document.querySelector('[data-testid="dashboard"]')
        return { bar: r(document.querySelector('[data-om-snackbar] > *')), act: r(page?.querySelector('[class*="grid"]')?.children[0]), grips: [...document.querySelectorAll('[class*="cards-module"][class*="__grip"]')].map(r) }
      })
      const hits = (a, g) => a && g.some((x) => x && x.l < a.r && x.r > a.l && x.t < a.b && x.b > a.t)
      backup('members', `id = 'dane'`)   // the ⋮ moves write Dane's own order
      for (const [w, h, touch] of [[1440, 1024, false], [1280, 800, false], [1024, 768, true]]) {
        const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch }); const p = await page(c, `t5-${w}`)
        sql(`update members set dashboard_prefs = null where id = 'dane'`)
        await go(p, '/dashboard', 2000)
        await p.getByTestId('page-menu').click(); await p.waitForTimeout(350)
        await p.locator('[role="menuitem"]', { hasText: 'Arrange' }).first().click(); await p.waitForTimeout(700)
        await p.getByTestId('menu-site').click(); await p.waitForTimeout(350)
        await p.locator('[role="menuitem"]', { hasText: /^Move (up|down)$/ }).first().click(); await p.waitForTimeout(1500)
        const m = await rect(p)
        if (!touch) {
          ok(m.bar && m.act && m.bar.l >= m.act.l - 1, `${w}: arranging, the bar starts where the cards start (${m.bar?.l} · cards ${m.act?.l})`, m)
          /* the left column's grips, scrolled under the bar's line: none is covered */
          const lefts = m.grips.filter((g) => g && g.l < (m.act?.l ?? 0))
          ok(lefts.length > 0 && lefts.every((g) => g.r <= m.bar.l), `${w}: every grip of the left column stays clear of it`, { bar: m.bar, lefts })
          await shot(p, `fx4-t5-arranging-${w}`)
          await p.getByRole('button', { name: /^Done$/ }).first().click().catch(() => {}); await p.waitForTimeout(700)
          await p.getByTestId('menu-site').click(); await p.waitForTimeout(350)
          await p.locator('[role="menuitem"]', { hasText: /^Move (up|down)$/ }).first().click(); await p.waitForTimeout(1500)
          const m2 = await rect(p)
          ok(m2.bar && m2.bar.l === 84, `${w}: out of arranging, the bar is back at the rail + 32 (${m2.bar?.l})`, m2)
        } else {
          ok(m.bar && m.bar.l === 84, `${w} touch: the bar keeps its place (${m.bar?.l})`, m)
        }
        await c.close()
      }
      restoreAll()
      ok(one(`select ifnull(dashboard_prefs, '') from members where id = 'dane'`) === prefs0, 'put back: Dane’s own Dashboard order')
    })

    await step('T6 · /confirm’s "Files from …" opens the file itself', async () => {
      const lead = one(`select lead_id from quotes where id = '${Q_CONFIRM}'`)
      backup('quotes', `id = '${Q_CONFIRM}'`)
      backup('quote_files', `quote_id = '${Q_CONFIRM}'`, 'file_id')
      sql(`insert into lead_files (id, lead_id, kind, name, thumb, created_at, parent_id, owner_id, size_bytes, mime, updated_at) select '${PDF}', '${lead}', kind, 'Probe drawing.pdf', '/files/thumb/${PDF}', created_at, null, owner_id, size_bytes, mime, updated_at from lead_files where id = '${PDF_FROM}'`)
      sql(`insert or replace into lead_file_images (file_id, data) select '${PDF}', data from lead_file_images where file_id = '${PDF_FROM}'`)
      sql(`insert or replace into lead_file_thumbs (file_id, data) select '${PDF}', data from lead_file_thumbs where file_id = '${PDF_FROM}'`)
      sql(`update quotes set files_visible = 1 where id = '${Q_CONFIRM}'; delete from quote_files where quote_id = '${Q_CONFIRM}'; insert into quote_files (quote_id, file_id, created_at) values ('${Q_CONFIRM}', '${PDF}', strftime('%s','now'))`)
      const out = await b.newContext({ viewport: { width: 1440, height: 1100 } })
      await out.addCookies([{ name: 'om_seen', value: 'out', domain: 'localhost', path: '/' }])
      const c = await page(out, 't6')
      await go(c, `/confirm/${Q_CONFIRM}`, 2000)
      const href = await c.locator('[data-testid="confirm-files"] a').first().getAttribute('href').catch(() => null)
      ok(href && href.startsWith(`/f/${PDF}.`) && !href.includes('thumb'), `“Files from …” links the file itself at its share address (${href})`)
      if (href) {
        const r = await c.request.get(BASE + href)
        const type = r.headers()['content-type'] ?? ''
        ok(r.status() === 200 && /pdf/.test(type), `…and the PDF opens signed out (${r.status()} ${type})`)
      }
      await out.close()
      restoreAll()
      sql(`delete from lead_file_images where file_id = '${PDF}'; delete from lead_file_thumbs where file_id = '${PDF}'; delete from lead_files where id = '${PDF}'`)
      ok(one(`select count(*) from lead_files where id = '${PDF}'`) === '0' && one(`select files_visible from quotes where id = '${Q_CONFIRM}'`) === '1' && one(`select count(*) from quote_files where quote_id = '${Q_CONFIRM}'`) === '0', 'put back: the probe’s file and the quote')
    })

    await step('T7 · a read-only milestone’s to-do ticks by its own rule', async () => {
      const lead = one(`select lead_id from projects where id = '${P_SCHED}'`)
      backup('lead_tasks', `lead_id = '${lead}'`)
      backup('lead_events', `lead_id = '${lead}'`)
      backup('leads', `id = '${lead}'`)
      backup('notifications', '1 = 1')
      youAre('michelle')   // a Designer who isn't on the project: its schedule reads only for her
      const c = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await page(c, 't7')
      await go(p, `/projects/${P_SCHED}/schedule?open=${PAINTING}`, 2200)
      const ro = await p.locator('[role="dialog"]').first().innerText().catch(() => '')
      const tick = p.getByTestId('panel-task-tick').first()
      ok((await tick.count()) > 0, 'the Painting panel lists its to-dos', { panel: ro.slice(0, 120) })
      const disabled = await tick.isDisabled().catch(() => true)
      ok(!disabled, 'its first to-do’s ring is pressable (it was disabled)')
      const openBefore = Number(one(`select count(*) from lead_tasks where milestone_id = '${PAINTING}' and done = 0`))
      if (!disabled) { await tick.click(); await p.waitForTimeout(1500) }
      const openAfter = Number(one(`select count(*) from lead_tasks where milestone_id = '${PAINTING}' and done = 0`))
      ok(openAfter === openBefore - 1, `a press marks it done on the record (${openBefore} → ${openAfter} open)`)
      await shot(p, 'fx4-t7-readonly-milestone')
      await c.close()
      youAre('dane')
      restoreAll()
      ok(Number(one(`select count(*) from lead_tasks where milestone_id = '${PAINTING}' and done = 0`)) === openBefore, 'put back: the to-do, its Activity line, the lead and the bell')
    })

    await step('T8 · Save as a template › Existing template lists only the templates this member may change', async () => {
      backup('task_templates', '1 = 1')
      sql(`insert into task_templates (id, name, keep_members, keep_description, created_at, created_by, updated_at) values ('fx4-probe-tpl', 'Probe Michelle template', 1, 1, strftime('%s','now'), 'michelle', strftime('%s','now'))`)
      const optionsAs = async (who) => {
        youAre(who)
        const c = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await page(c, `t8-${who}`)
        await go(p, `/leads/${OLIVIA}/tasks`, 1800)
        const row = p.locator('[role="row"][data-kb-row]').first()
        await row.hover()
        await row.locator('button[aria-label^="More actions for"]').first().click(); await p.waitForTimeout(350)
        await p.locator('[role="menuitem"]', { hasText: 'Save as template' }).first().click(); await p.waitForTimeout(500) /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
        await p.getByRole('radio', { name: 'Existing template' }).check({ force: true }).catch(async () => { await p.getByText('Existing template', { exact: true }).click() })
        await p.waitForTimeout(300)
        await p.getByRole('combobox', { name: /Choose template/ }).first().click(); await p.waitForTimeout(400)
        const opts = (await p.locator('[role="option"]').allInnerTexts()).map((t) => t.trim()).filter(Boolean)
        await shot(p, `fx4-t8-existing-${who}`)
        await c.close()
        return opts
      }
      const designer = await optionsAs('michelle')
      ok(designer.length === 1 && designer[0] === 'Probe Michelle template', `a Designer is offered her own template only (${designer.join(' · ')})`)
      const owner = await optionsAs('dane')
      ok(sql(`select name from task_templates where deleted_at is null`).split('\n').filter(Boolean).every((n) => owner.includes(n)) && owner.includes('Probe Michelle template'), `an Owner is offered every one (${owner.join(' · ')})`)   // (the sales demo 2026-12-01, a deliberate change) the demo's templates carry real names now (not "Template 1" · "Leads Template") — every live template is read from the records
      youAre('dane')
      restoreAll()
      ok(one(`select count(*) from task_templates where id = 'fx4-probe-tpl'`) === '0', 'put back: the probe’s template')
    })

    await step('nothing broke: no page error', async () => { ok(errors.length === 0, 'no page errors', errors.slice(0, 3)) })
  } finally {
    try { restoreAll() } catch (e) { console.log('restore failed', e.message) }
    try { youAre(you0 || 'dane') } catch { /* */ }
    try { for (const m of marks0) sql(`update members set dashboard_seen_at = ${m.seen ?? 'null'}, dashboard_since_at = ${m.since ?? 'null'} where id = '${m.id}'`) } catch { /* */ }
    try { sql(`delete from lead_file_images where file_id = '${PDF}'; delete from lead_file_thumbs where file_id = '${PDF}'; delete from lead_files where id = '${PDF}'; delete from task_templates where id = 'fx4-probe-tpl'`) } catch { /* */ }
    await b.close()
  }
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
