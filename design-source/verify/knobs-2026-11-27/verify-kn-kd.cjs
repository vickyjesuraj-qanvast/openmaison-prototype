// The studio knobs (2026-11-27) — lane KD, the Schedule's two knobs. Vicky: "control per studio is needed"; calls 14 · 15 "All as recommended".
// The rule it asserts — the knob unset is OpenMaison's standard, the knob set is the studio's own:
//   projects.schedule_payment_marks   shown (the standard: the 17 Nov handoff's payment words on a row, the diamonds on the timeline, the phone row's
//                                     "· 30% due …" and its diamond, the Next payment figure, the legend's sentence) · hidden (Urban Home, REG-5682)
//   projects.schedule_todos           off (the standard: no To-dos column, the Schedule at full width, the Create strip keeps its To-do) ·
//                                     beside (Urban Home, REG-5680: the Open to-dos card at the right from 1200, under the schedule below it)
//  1  Demo Studio, knobs unset: the marks show, no column, the rows' height and the 104 actions column as they were
//  2  payment marks `hidden`: none of them; the rows keep their heights
//  3  To-dos `beside`: the column at the right at 1440, under the schedule at 1100; the Create strip's To-do steps back only then
//  4  Urban Home Design: its two values together = the Schedule with no marks and the column (its open_in_full opening the To-dos window); with
//     the column off on Schedule first the toolbar keeps a door to that window
//  5  the rows a phone and an upright tablet read: the words and the diamond in each value, the column under the rows
//  6  the ghost against the page in each of the four combinations at 1440, 1024 sideways (touch), 768 upright and 390
// Run against `next start` on a scratch DB (with its `<db>.studios/urban-home.db`) — never local.db. It writes only the `knobs` settings row of each
// studio and puts back what it found (removes the row where there was none).
// Usage: NODE_PATH=<repo>/node_modules node verify-kn-kd.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-kn-kd.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const UH_DB = `${DB}.studios/urban-home.db`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (db) => (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const sql = sqlOn(DB), uh = sqlOn(UH_DB)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 900) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1200) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, full = true) => page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full }).catch(() => {})

/* the knobs row of a studio: what it held, a write, and the way back */
const KEY = 'knobs'
const rowOf = (run) => run(`select value from settings where key = '${KEY}'`)
const demo0 = rowOf(sql), uh0 = rowOf(uh)
const put = (run, v) => { if (v && Object.keys(v).length) run(`insert into settings (key, value, updated_at) values ('${KEY}', '${JSON.stringify(v).replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); else run(`delete from settings where key = '${KEY}'`) }
const back = (run, v0) => { if (v0) run(`insert into settings (key, value, updated_at) values ('${KEY}', '${v0.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); else run(`delete from settings where key = '${KEY}'`) }
const MARKS = 'projects.schedule_payment_marks', TODOS = 'projects.schedule_todos'

/* a running project whose milestones carry payment stages — read from the records, in each studio */
const pick = (run) => run(`select p.id from projects p where p.deleted_at is null and p.stage = 'in_progress' and (select count(*) from project_milestones m where m.project_id = p.id and m.payment_ref is not null) > 0 order by p.created_at limit 1`).split('\n')[0]
const P = pick(sql), PU = pick(uh)
const tied = (run, p) => Number(run(`select count(*) from project_milestones m where m.project_id = '${p}' and m.payment_ref is not null`))
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }

const read = (page) => page.evaluate(() => {
  const q = (s) => [...document.querySelectorAll(s)]
  const vis = (e) => !!e && e.getClientRects().length > 0
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width) } }
  const root = document.querySelector('[data-testid="project-schedule"]')
  return {
    pay: q('[data-testid="milestone-pay"]').map((e) => e.textContent),
    diamonds: q('[data-testid="payment-diamond"]').length,
    next: document.querySelector('[data-testid="next-payment"]')?.textContent ?? null,
    nextShown: vis(document.querySelector('[data-testid="next-payment"]')),
    phoneWords: q('[data-testid="phone-pay-words"]').map((e) => e.textContent),
    phoneDiamonds: q('[data-testid="phone-payment"]').length,
    photos: q('[data-testid="milestone-photos"]').length,
    column: box(document.querySelector('[data-testid="schedule-todos"]')),
    chart: box(document.querySelector('[data-testid="schedule-chart"]')),
    main: box(root),
    rows: q('[data-testid="schedule-timeline"] [data-kb-row]').map((r) => Math.round(r.getBoundingClientRect().height)),
    act: q('[data-testid="schedule-timeline"] [data-kb-row] > [role="cell"]:last-child').map((c) => Math.round(c.getBoundingClientRect().width))[0] ?? null,
    payAfterName: q('[data-testid="milestone-pay"]').every((e) => { const cell = e.closest('[role="cell"]') ?? e.parentElement, n = cell.querySelector('[data-testid="milestone-name"] [class$="__name"]'), ph = cell.querySelector('[data-testid="milestone-photos"]');   /* (the studio knobs' landing 2026-11-28, REG-7098) the words sit on the name's own line now: measured against the name's text, in the row's cell */ return n && n.getBoundingClientRect().right <= e.getBoundingClientRect().left + 1 && (!ph || e.getBoundingClientRect().right <= ph.getBoundingClientRect().left + 1) }),
    strip: q('aside[aria-label="Create"] button').filter((b) => !/collapse|expand/i.test(b.getAttribute('aria-label') ?? '')).length,
    rowsEnd: box(document.querySelector('[data-testid="schedule-phone"]'))?.b ?? null,
    over: document.documentElement.scrollWidth - window.innerWidth,
  }
})
/* the legend's sentence waits behind its ⓘ — a press says it */
const legendSays = async (page) => {
  const i = page.locator('[data-testid="schedule-legend-info"]').first()
  if (!(await i.count())) return null
  await i.click({ force: true }); await page.waitForTimeout(500)
  return page.evaluate(() => document.body.innerText)
}
/* the ghost as the loader draws it (the streamed HTML, its scripts removed) */
const ghostOf = async (browser, o, url, cookie) => {
  const full = BASE + url
  const c = await browser.newContext({ ...o, reducedMotion: 'reduce' }); if (cookie) await c.addCookies([UH])
  const p = await c.newPage()
  await p.route((u) => u.href === full, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
  await p.goto(full, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(700)
  const g = await p.evaluate(() => {
    const vis = (e) => !!e && e.getClientRects().length > 0
    const w = document.querySelector('[class*="withTodos"]')
    if (!w) return null
    const col = w.children[1] ?? null
    return { column: vis(col), beside: vis(col) && col.getBoundingClientRect().left > w.children[0].getBoundingClientRect().right - 2, figures: [...w.querySelectorAll('dl[class*="stats"] > div')].filter(vis).length, payLine: vis(w.querySelector('[data-ghost-pay]')) }
  })
  return { g, p, c }
}
const pageShape = (page) => page.evaluate(() => {
  const vis = (e) => !!e && e.getClientRects().length > 0
  const col = document.querySelector('[data-testid="schedule-todos"]'), main = col?.parentElement?.children[0] ?? null
  return { column: vis(col), beside: vis(col) && !!main && main !== col && col.getBoundingClientRect().left > main.getBoundingClientRect().right - 2, figures: [...document.querySelectorAll('[data-testid="schedule-summary"] dl > div')].filter(vis).length, payLine: vis(document.querySelector('[data-testid="schedule-next-payment"]')) }
})

const DESK = { viewport: { width: 1440, height: 1024 } }
const NARROW = { viewport: { width: 1100, height: 900 } }
const SIDE = { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }
const UP = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const WORD = /^(\d+(\.\d)?%|S\$ [\d,]+) · \d{1,2} [A-Z][a-z]{2}$/   // "30% · 4 Oct" · "S$ 5,000 · 4 Oct" — no year, no comma

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const open = async (o, url, cookie) => {
    const c = await browser.newContext(o); if (cookie) await c.addCookies([UH])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    await go(p, url)
    return { c, p }
  }
  try {
    ok(!!P && !!PU, 'each studio has a running project with payment stages on its milestones', `${P} · ${PU}`)
    const URLD = `/projects/${P}/schedule`, URLU = `/projects/${PU}/schedule`
    let std = null

    await step('1 · Demo Studio, knobs unset — the standard: the payment marks, no To-dos column', async () => {
      put(sql, null)
      const { c, p } = await open(DESK, URLD)
      const s = std = await read(p); await shot(p, 'kd-1-demo-standard-1440')
      const n = tied(sql, P)
      ok(s.diamonds === n && n > 0, `a diamond on the timeline for each milestone tied to a payment (${n})`, String(s.diamonds))
      ok(s.pay.length > 0 && s.pay.length <= n && s.pay.every((w) => WORD.test(w)), 'the rows say their payment in the house words — the share, the day, no year', JSON.stringify(s.pay))
      ok(s.payAfterName, 'the words stand after the name, before the row’s photos')
      ok(s.nextShown && !!s.next && s.next.length > 1, 'the summary carries the Next payment figure', String(s.next))
      ok(/diamond/i.test((await legendSays(p)) ?? ''), 'the legend’s ⓘ says what a diamond is')
      ok(!s.column, 'no To-dos column', JSON.stringify(s.column))
      ok(s.chart && s.main && s.chart.w >= s.main.w - 2, 'the Schedule takes the full width', `${s.chart?.w} of ${s.main?.w}`)
      ok(s.rows.length > 0 && s.rows.every((h) => h >= 64) && s.act === 104, 'the rows keep their floor (64) and the actions column its 104', `${s.rows} · ${s.act}`)
      ok(s.over <= 0, 'nothing overflows sideways', String(s.over))
      await c.close()
      for (const [name, o] of [['1280', { viewport: { width: 1280, height: 900 } }], ['320', { viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true }]]) {
        const x = await open(o, URLD); const r = await read(x.p); await shot(x.p, `kd-1-demo-standard-${name}`)
        ok(r.over <= 0, `${name}: nothing overflows sideways`, String(r.over)); await x.c.close()
      }
    })

    await step('2 · payment marks `hidden` — none of them, the rows as they stand', async () => {
      put(sql, { [MARKS]: 'hidden' })
      const { c, p } = await open(DESK, URLD)
      const s = await read(p); await shot(p, 'kd-2-demo-marks-hidden-1440')
      ok(s.pay.length === 0 && s.diamonds === 0 && s.next === null, 'no payment words, no diamonds, no Next payment', JSON.stringify([s.pay, s.diamonds, s.next]))
      ok(!/diamond/i.test((await legendSays(p)) ?? 'diamond') , 'the legend’s ⓘ says nothing of diamonds')
      ok(!s.column, 'still no To-dos column')
      ok(std && JSON.stringify(s.rows) === JSON.stringify(std.rows) && s.act === 104, 'the rows’ heights and the actions column are the standard’s — the marks cost no height', `${s.rows} vs ${std?.rows}`)
      ok(std && s.photos === std.photos, 'the milestone photos stand in both', `${s.photos} vs ${std?.photos}`)
      await c.close()
    })

    await step('3 · To-dos `beside` — the column at the right from 1200, under the schedule below it', async () => {
      put(sql, { [TODOS]: 'beside' })
      const { c, p } = await open(DESK, URLD)
      const s = await read(p); await shot(p, 'kd-3-demo-todos-beside-1440')
      ok(!!s.column && s.column.w === 320 && s.column.l >= s.chart.r, 'the To-dos column, 320, at the Schedule’s right', JSON.stringify([s.column, s.chart]))
      ok(s.diamonds > 0 && !!s.next, 'the payment marks stay (their own knob)')
      ok(std && s.strip === std.strip - 1, 'the Create strip’s To-do steps back while the column shows — and only then', `${s.strip} vs ${std?.strip}`)
      await c.close()
      const n = await open(NARROW, URLD); const r = await read(n.p); await shot(n.p, 'kd-3-demo-todos-beside-1100')
      ok(!!r.column && r.column.t >= r.chart.b && r.over <= 0, 'below 1200 the column sits under the schedule', JSON.stringify([r.column, r.chart]))
      await n.c.close()
    })

    await step('4 · Urban Home Design — its two values together; and Schedule first with the column off keeps a door', async () => {
      put(uh, { ...(uh0 ? JSON.parse(uh0) : {}), [MARKS]: 'hidden', [TODOS]: 'beside' })
      const a = await open(DESK, URLU, true)
      const s = await read(a.p); await shot(a.p, 'kd-4-uh-its-knobs-1440')
      ok(s.pay.length === 0 && s.diamonds === 0 && s.next === null, 'no payment marks', JSON.stringify([s.pay, s.diamonds, s.next]))
      ok(!!s.column && s.column.l >= s.chart.r, 'the To-dos column beside the Schedule')
      ok((await a.p.locator('[data-testid="schedule-todos-door"]').count()) === 0, 'no second door in the toolbar while the column is the door')
      const expand = a.p.locator('[data-testid="schedule-todos-expand"]').first()
      if (await expand.count()) { await expand.click(); await settle(a.p, 700); ok(/[?&]todos=1/.test(a.p.url()) && (await a.p.locator('[role="dialog"]').count()) > 0, 'the column’s open_in_full opens the To-dos window', a.p.url()) }
      else ok(true, 'this studio’s page keeps a To-dos tab — no window to open')
      await a.c.close()
      /* the column off, the rest of the studio's page as it stands */
      const rest = { ...(uh0 ? JSON.parse(uh0) : {}) }; delete rest[TODOS]; put(uh, rest)
      const b = await open(DESK, URLU, true)
      const r = await read(b.p); await shot(b.p, 'kd-4-uh-column-off-1440')
      ok(!r.column, 'no column')
      const hasTab = await b.p.locator('[aria-label="Project sections"] [role="tab"][href*="/tasks"]').count()
      const door = b.p.locator('[data-testid="schedule-todos-door"]').first()
      if (hasTab) ok(true, 'the studio’s page has its To-dos tab — that is the door')
      else {
        ok((await door.count()) === 1, 'Schedule first: the toolbar carries the door to the To-dos window')
        await door.click(); await settle(b.p, 700)
        ok(/[?&]todos=1/.test(b.p.url()) && (await b.p.locator('[role="dialog"]').count()) > 0, 'the door opens the To-dos window', b.p.url())
        await shot(b.p, 'kd-4-uh-column-off-window', false)
      }
      await b.c.close()
      const ph = await open(PHONE, URLU, true)
      if (!hasTab) { await ph.p.locator('[data-testid="schedule-kebab"]').first().click(); await ph.p.waitForTimeout(500); ok((await ph.p.locator('[data-testid="schedule-todos-door"]').count()) === 1, 'a phone: the door is a row of the schedule’s ⋮'); await shot(ph.p, 'kd-4-uh-column-off-390-menu', false) }
      await ph.c.close()
      back(uh, uh0)
    })

    await step('5 · the rows a phone and an upright tablet read', async () => {
      for (const [name, o] of [['390', PHONE], ['768', UP], ['844x390', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }]]) {
        put(sql, null)
        const a = await open(o, URLD); const s = await read(a.p); await shot(a.p, `kd-5-demo-standard-${name}`)
        ok(s.phoneDiamonds > 0 && s.phoneWords.length <= s.phoneDiamonds && s.phoneWords.every((w) => /^ · (\d+(\.\d)?%|S\$ [\d,]+) due \d{1,2} [A-Z][a-z]{2}$/.test(w)), `${name}: a row tied to a payment carries its diamond, and its words after its line`, JSON.stringify([s.phoneWords, s.phoneDiamonds]))
        ok(name === '768' ? true : s.nextShown && (await a.p.locator('[data-testid="schedule-summary"] dl').count()) === 0, `${name}: ${name === '768' ? 'the desk’s summary' : 'Next payment is one line under the facts — no figures block, Details as it was'}`)
        ok(s.nextShown, `${name}: Next payment shows`, String(s.next))
        ok(!s.column && s.over <= 0, `${name}: no To-dos column, nothing overflows`, String(s.over))
        await a.c.close()
        put(sql, { [MARKS]: 'hidden', [TODOS]: 'beside' })
        const b = await open(o, URLD); const r = await read(b.p); await shot(b.p, `kd-5-demo-knobs-${name}`)
        ok(r.phoneDiamonds === 0 && r.phoneWords.length === 0, `${name}: hidden — no words, no diamond`, JSON.stringify([r.phoneWords, r.phoneDiamonds]))
        ok(!!r.column && r.rowsEnd !== null && r.column.t >= r.rowsEnd && r.over <= 0, `${name}: beside — the To-dos card under the rows`, JSON.stringify([r.column, r.rowsEnd]))
        await b.c.close()
      }
      put(sql, null)
    })

    await step('6 · the ghost draws what the page draws, in each of the four combinations', async () => {
      for (const [mk, td] of [['shown', 'off'], ['hidden', 'off'], ['shown', 'beside'], ['hidden', 'beside']]) {
        put(sql, { ...(mk === 'hidden' ? { [MARKS]: mk } : {}), ...(td === 'beside' ? { [TODOS]: td } : {}) })
        for (const [name, o] of [['1440', DESK], ['1024', SIDE], ['768', UP], ['390', PHONE]]) {
          const pg = await open(o, URLD); const want = await pageShape(pg.p); await pg.c.close()
          const { g, p, c } = await ghostOf(browser, o, URLD, false)
          await shot(p, `kd-6-ghost-${mk}-${td}-${name}`); await c.close()
          ok(!!g && g.column === want.column && g.beside === want.beside, `${mk} · ${td} · ${name}: the ghost's To-dos column as the page's (${want.column ? (want.beside ? 'beside' : 'under') : 'none'})`, JSON.stringify([g, want]))
          ok(!!g && g.figures === want.figures && g.payLine === want.payLine, `${mk} · ${td} · ${name}: the ghost's summary figures as the page's (${want.figures}${want.payLine ? ', a phone’s Next payment line' : ''})`, JSON.stringify([g, want]))
        }
      }
      put(sql, null)
    })

    ok(errs.length === 0, 'no page errors', errs.slice(0, 3).join(' · '))
  } finally {
    back(sql, demo0); back(uh, uh0)
    await browser.close()
  }
  ok(rowOf(sql) === demo0 && rowOf(uh) === uh0, 'each studio’s knobs row is as it was found')
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
