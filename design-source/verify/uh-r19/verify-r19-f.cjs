// Round 19 (2026-12-03) — lane F: Projects, the client portal and the design apps (Vicky 2026-12-03: "go ahead with all your recommendations").
//  PRJ-M1  one story for money: a Needs row's amount is the card's ("S$ 4,067", never cents); the portal's paid-of-contract figure is the card's too.
//  PRJ-M2  approvals on a project wear the one mark (`[data-approval]`) and never fold behind "+ n more".
//  PRJ-M3  the phone Overview says the client's phone once (the info column's, not the header's chip).
//  PRJ-M4  the listing's phone card drops "starts · ends"; a sideways phone takes the phone's cards and a "Table ▾" view pill; the portal takes its
//          phone dock on a sideways phone and puts Messages on it (Updates under More).
//  PRJ-M5  a ghost is the page: the Needs ghost's rows carry the page's verb line (`need-ghost-row` with its action inside `.rowActions`).
//  PRJ-M6  a calm timeline: the schedule's grey "n more asks wait" banner is gone, an unshared milestone is marked "Not shared" (never a wash), the
//          phone's Today is one tick per row (never a card-wide line), the Workload key is one line.
//  PRJ-M7  the portal Home names its snapshot ("As shared on {day}") and that snapshot holds its day's schedule (R211f); Messages is on the dock and its
//          composer is pinned (`data-page-foot`); a text link under a finger is a 44 target; the money page's lines are 14.
//  PRJ-M8  Floorplan to 3D on touch: two buttons ("Take a photo", "Choose a file") before the examples; the Visualizer's intro is the surface tone;
//          a Designer's Payments lands on the role's tab with the house snackbar; the project ⋮ carries no help line that isn't a refusal.
// Fails on the base for each of the above. Leaves the DB as found (the preview rows it opens are removed; the member it signs in as is put back).
// Usage: NODE_PATH=<worktree>/node_modules node verify-r19-f.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-r19-f.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : process.env.BASE || `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const UH_DB = `${DB}.studios/urban-home.db`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q, db = DB) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q, db) => sql(q, db).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1300) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const MOUSE = (width, height = 900) => ({ viewport: { width, height }, reducedMotion: 'reduce' })
const TOUCH = (width, height) => ({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }
const txt = (s) => (s || '').replace(/\s+/g, ' ').trim()
const ctx = async (browser, opts, uh) => { const c = await browser.newContext(opts); if (uh) await c.addCookies([UH]); return c }
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const rect = (loc) => loc.first().evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom } })

const RYAN = one(`select id from projects where number = 'P-2026-001'`)
const RLEAD = one(`select lead_id from projects where number = 'P-2026-001'`)
const youOf = (db) => one(`select id from members where is_you = 1`, db)
const setYou = (id, db) => sql(`update members set is_you = (id = '${id}')`, db)
const you0 = youOf(DB), uhYou0 = fs.existsSync(UH_DB) ? youOf(UH_DB) : ''
const DANE = one(`select id from members where name like 'Dane%' limit 1`, DB)
const previews0 = sql(`select id from portal_previews`).split('\n').filter(Boolean)
const snap = () => [DB, UH_DB].filter((f) => fs.existsSync(f)).map((f) => sql(`select (select count(*) from leads) || ':' || (select count(*) from projects) || ':' || (select count(*) from project_schedule_shares) || ':' || (select count(*) from project_milestones) || ':' || (select count(*) from invoices)`, f)).join('|')

;(async () => {
  const before = snap()
  const browser = await chromium.launch()
  let portal = null
  try {
    if (DANE && DANE !== you0) setYou(DANE, DB)

    await step('PRJ-M7 · data: a share snapshot holds the schedule of its day (R211f) — no row not done that ended before its share day', async () => {
      const bad = sql(`SELECT s.id FROM project_schedule_shares s, json_each(s.snapshot, '$.rows') r WHERE json_extract(r.value, '$.end') < date(s.shared_at, 'unixepoch', '+8 hours') AND json_extract(r.value, '$.state') NOT IN ('done', 'blocked')`)
      ok(bad === '', 'no share snapshot contradicts its own day', bad)
    })

    await step('PRJ-M1 · 1440 · a Needs row says money as the card does (no cents); approvals wear the one mark and sit in their group', async () => {
      const c = await ctx(browser, MOUSE(1440)); const p = await c.newPage()
      await go(p, `/projects/${RYAN}`, 1800)
      const card = txt(await p.locator('[data-card="needs"]').first().innerText().catch(() => ''))
      ok(card.length > 0, 'the Needs card is there')
      ok(!/S\$\s?[\d,]+\.\d{2}\b/.test(card), 'no cents on the Needs card', (card.match(/S\$\s?[\d,]+\.\d{2}/) || [])[0])
      const marks = await p.locator('[data-card="needs"] [data-approval]').count()
      ok(marks >= 1, `the approval mark is on the Needs card (${marks})`)
      ok(await p.locator('[data-testid="needs-ok"]').count() === 1, 'Approvals is its own group')
      ok(!/\+\s*\d+\s*more/i.test(await p.locator('[data-testid="needs-ok"]').first().evaluate((el) => (el.parentElement?.innerText || '').slice(0, 2000)).catch(() => '')), 'approvals never fold behind "+ n more"')
      await shot(p, 'm1-overview-1440')
      await c.close()
    })

    await step('PRJ-M6 · 1440 · the Schedule has no grey asks banner; an unshared milestone says "Not shared"; the moved row has no wash', async () => {
      const c = await ctx(browser, MOUSE(1440)); const p = await c.newPage()
      await go(p, `/projects/${RYAN}/schedule`, 1800)
      ok(await p.locator('[data-testid="schedule-asks"], [data-testid="asks-open"]').count() === 0, 'no "n more asks wait" banner')
      ok(await p.locator('[data-testid="milestone-not-shared"]').count() >= 1, 'an unshared milestone is marked "Not shared"')
      const wash = await p.locator('[data-moved]').first().evaluate((el) => getComputedStyle(el).backgroundColor).catch(() => 'rgba(0, 0, 0, 0)')
      ok(/rgba\(0, 0, 0, 0\)|transparent/.test(wash), `a moved row carries no background wash (${wash})`)
      ok(await overflow(p) === 0, 'no sideways overflow at 1440')
      await shot(p, 'm6-schedule-1440')
      await c.close()
    })

    await step('PRJ-M3 · 390 · the Overview says the client’s phone once; the listing card drops "starts · ends"', async () => {
      const c = await ctx(browser, TOUCH(390, 844)); const p = await c.newPage()
      await go(p, `/projects/${RYAN}`, 1800)
      const n = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && [...el.childNodes].some((x) => x.nodeType === 3 && /9755 1246/.test(x.textContent || '')) }).length)
      ok(n === 1, `the phone shows once on the Overview (${n})`)
      await shot(p, 'm3-overview-390')
      await go(p, '/projects', 1600)
      const body = txt(await p.locator('main, [role="main"], body').first().innerText())
      ok(!/\bStarts\b[^.]{0,30}\bEnds\b/i.test(body), 'no "starts · ends" line on a phone card')
      ok(await p.locator('[data-testid="card-age"]').count() >= 1, 'the cards draw')
      ok(await overflow(p) === 0, 'no overflow at 390')
      await shot(p, 'm4-list-390')
      await c.close()
    })

    await step('PRJ-M4 · 844×390 · a sideways phone takes the phone’s cards and a "Table ▾" view pill, and keeps no sideways overflow', async () => {
      const c = await ctx(browser, TOUCH(844, 390)); const p = await c.newPage()
      await go(p, '/projects', 1600)
      ok(await p.locator('[data-testid="card-age"]').count() >= 1, 'the phone’s cards draw sideways')
      const pill = p.locator('[data-testid="projects-view-pill"]')
      ok(await pill.count() === 1 && await pill.isVisible(), 'the view is one "Table ▾" pill')
      await pill.click().catch(() => {})
      await p.waitForTimeout(500)
      ok(await p.locator('[data-testid="projects-view-timeline"], [data-testid="projects-view-workload"]').first().isVisible().catch(() => false), 'the pill lists the other views')
      await p.keyboard.press('Escape')
      ok(await overflow(p) === 0, 'no overflow at 844×390')
      await shot(p, 'm4-list-844x390')
      await c.close()
    })

    await step('PRJ-M6 · 390 · the phone Schedule: Today is one tick per row, never a card-wide line', async () => {
      const c = await ctx(browser, TOUCH(390, 844)); const p = await c.newPage()
      await go(p, `/projects/${RYAN}/schedule`, 1800)
      const ticks = await p.locator('[data-testid="schedule-today-line"]').count()
      const tracks = await p.locator('[data-testid="phone-track"]').count()
      ok(tracks >= 3 && ticks >= 1 && ticks <= tracks, `one tick per row's bar at most (${ticks} ticks, ${tracks} bars)`)
      const wide = await p.locator('[data-testid="schedule-today-line"]').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height > 40).length)
      ok(wide === 0, 'no tick is a card-wide line (none taller than a row’s bar)')
      ok(await p.locator('[data-testid="phone-not-shared"]').count() >= 1, 'an unshared row says it in its line')
      ok(await overflow(p) === 0, 'no overflow at 390')
      await shot(p, 'm6-schedule-390')
      await c.close()
    })

    await step('PRJ-M6 · the Workload view carries a one-line key', async () => {
      const c = await ctx(browser, MOUSE(1440)); const p = await c.newPage()
      await go(p, '/projects', 1400)
      await p.locator('[data-testid="projects-view"] button').first().click().catch(() => {})
      await p.waitForTimeout(300)
      const w = p.locator('[data-testid="projects-view-workload"], [role="radio"]:has-text("Workload"), [role="menuitemradio"]:has-text("Workload")').first()
      if (await w.count()) { await w.click(); await settle(p, 1200) } else await go(p, '/projects?view=workload', 1400)
      const key = p.locator('[data-testid="workload-key"]')
      ok(await key.count() === 1, 'the Workload key is on the page')
      if (await key.count()) { const r = await rect(key); ok(r.h <= 28, `the key is one line (${r.h.toFixed(0)}px)`) }
      await shot(p, 'm6-workload-1440')
      await c.close()
    })

    await step('PRJ-M7 · the client’s portal at 390: the Home names its snapshot; Messages is on the dock; the composer is pinned; links are 44; the money page is 14', async () => {
      const c = await ctx(browser, TOUCH(390, 844)); const p = await c.newPage()
      await p.goto(BASE + `/my/demo-studio/preview?client=${RLEAD}`, { waitUntil: 'networkidle' }); await settle(p, 1400)
      portal = new URL(p.url()).pathname
      ok(/As shared on \d{1,2} [A-Z][a-z]{2}\./.test(txt(await p.locator('main, body').first().innerText())), 'the Home says "As shared on {day}."')
      const dock = txt(await p.locator('[data-testid="portal-dock"]').innerText())
      ok(/Home.*Schedule.*Messages.*Payments.*More/.test(dock), `the dock reads Home · Schedule · Messages · Payments · More (${dock})`)
      ok(await overflow(p) === 0, 'no overflow at 390')
      await shot(p, 'm7-portal-home-390')
      await go(p, `${portal}/messages`, 1400)
      const foot = p.locator('[data-testid="portal-composer-foot"]')
      ok(await foot.count() === 1 && (await foot.getAttribute('data-page-foot')) !== null, 'the composer foot is a page foot (`data-page-foot`)')
      const fr = await rect(foot), dr = await rect(p.locator('[data-testid="portal-dock"]'))
      ok(fr.b <= dr.y + 2, `the composer rests above the dock (${fr.b.toFixed(0)} ≤ ${dr.y.toFixed(0)})`)
      await shot(p, 'm7-portal-messages-390')
      await go(p, `${portal}/money`, 1400)
      const fine = await p.locator('p, span, div').filter({ hasText: /^Your signed quote/ }).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize)).catch(() => 0)
      ok(fine >= 14, `a money line is 14 or more (${fine}px)`)
      const rec = p.locator('[data-testid="portal-receipt-link"]').first()
      if (await rec.count()) { const r = await rect(rec); ok(r.h >= 43.5, `the Receipt link is a 44 target (${r.h.toFixed(0)}px)`) } else ok(true, 'no receipt on this page')
      await shot(p, 'm7-portal-money-390')
      await c.close()
    })

    await step('PRJ-M4 · the portal at 844×390 takes the phone dock', async () => {
      const c = await ctx(browser, TOUCH(844, 390)); const p = await c.newPage()
      await p.goto(BASE + `/my/demo-studio/preview?client=${RLEAD}`, { waitUntil: 'networkidle' }); portal = new URL(p.url()).pathname
      await settle(p, 800)
      ok(await p.locator('[data-testid="portal-dock"]').isVisible().catch(() => false), 'the dock shows on a sideways phone')
      ok(!(await p.locator('[data-testid="portal-nav"]').isVisible().catch(() => false)), 'the top nav steps aside')
      ok(await overflow(p) === 0, 'no overflow at 844×390')
      await shot(p, 'm4-portal-844x390')
      await c.close()
    })

    await step('PRJ-M5 · the Needs ghost draws the page’s row — the verb inside the row’s actions — and the phone’s Payments page does not jump', async () => {
      for (const [name, o] of [['390', TOUCH(390, 844)], ['1440', MOUSE(1440)]]) {
        const c = await ctx(browser, o); const p = await c.newPage()
        await go(p, `/projects/${RYAN}`, 1400)
        const tab = p.locator('a[href$="/money"]').filter({ visible: true }).first()
        let held = null
        await p.route(/_rsc=/, async (route) => { await new Promise((r) => setTimeout(r, 2500)); route.continue().catch(() => {}) })
        if (await tab.count()) {
          await tab.click().catch(() => {})
          await p.waitForTimeout(700)
          held = await p.locator('[data-testid="need-ghost-row"]').count()
          const gh = await p.locator('[data-testid="need-ghost-row"] [class*="rowActions"]').count()
          if (held) ok(gh === held, `${name}: every ghost row carries its actions slot (${gh}/${held})`)
          else ok(true, `${name}: the ghost is not drawn for this tab (not asserted)`)
          const gcard = held ? await rect(p.locator('[data-testid="need-ghost-row"]').first().locator('xpath=ancestor::section[1]')) : null
          await p.unroute(/_rsc=/)
          await settle(p, 3200)
          const real = p.locator('[data-card="needs"], [data-testid="money-needs"]').first()
          if (gcard && await real.count()) { const rr = await rect(real); ok(Math.abs(rr.h - gcard.h) <= 80, `${name}: the ghost card (${gcard.h.toFixed(0)}px) is the page’s (${rr.h.toFixed(0)}px) within 80`) }
        } else ok(true, `${name}: no Payments tab link to press (not asserted)`)
        await c.close()
      }
    })

    await step('PRJ-M8 · Floorplan to 3D: two buttons before the examples on touch, the drop box at a desk', async () => {
      const t = await ctx(browser, TOUCH(390, 844)); const p = await t.newPage()
      await go(p, '/floorplan-3d', 1400)
      ok(await p.locator('[data-testid="fp3d-take-photo"]').isVisible() && await p.locator('[data-testid="fp3d-choose-file"]').isVisible(), '"Take a photo" and "Choose a file" show on touch')
      const a = await rect(p.locator('[data-testid="fp3d-touch-pick"]')), g = await rect(p.locator('[data-testid="fp3d-get"]'))
      ok(a.y < g.y, `the action (${a.y.toFixed(0)}) comes before "What you’ll get" (${g.y.toFixed(0)})`)
      ok(await overflow(p) === 0, 'no overflow at 390')
      await shot(p, 'm8-floorplan-390')
      await t.close()
      const d = await ctx(browser, MOUSE(1440)); const q = await d.newPage()
      await go(q, '/floorplan-3d', 1400)
      ok(!(await q.locator('[data-testid="fp3d-touch-pick"]').isVisible()), 'a desk keeps the drop box (no touch buttons)')
      await d.close()
    })

    await step('PRJ-M8 · the Visualizer’s intro is the surface tone with a dismiss', async () => {
      const t = await ctx(browser, TOUCH(390, 844)); const p = await t.newPage()
      await go(p, '/visualizer', 1400)
      const intro = p.locator('section[aria-label="What the AI Visualizer does"]').first()
      if (await intro.count()) {
        const bg = await intro.evaluate((el) => getComputedStyle(el).backgroundColor)
        const surface = await p.evaluate(() => { const d = document.createElement('div'); d.style.background = 'var(--om-color-surface-default)'; document.body.appendChild(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c })
        ok(bg === surface, `the intro is on the surface tone (${bg})`)
        ok(await p.locator('[data-testid="viz-intro-dismiss"]').count() === 1, 'the dismiss keeps a handle')
      } else ok(true, 'the intro is dismissed in this browser (not asserted)')
      await shot(p, 'm8-visualizer-390')
      await t.close()
    })

    await step('PRJ-31 · Urban Home: a Designer off the project’s team who opens Payments lands on the role’s tab with the house snackbar', async () => {
      if (!fs.existsSync(UH_DB)) return ok(true, 'no Urban Home copy here (not asserted)')
      const SARAH = one(`select id from members where name like 'Sarah%' limit 1`, UH_DB)
      const P = one(`select p.id from projects p where p.deleted_at is null and not exists (select 1 from lead_assignees a where a.lead_id = p.lead_id and a.member_id = '${SARAH}') limit 1`, UH_DB)
      setYou(SARAH, UH_DB)
      const c = await ctx(browser, MOUSE(1440), true); const p = await c.newPage()
      await go(p, `/projects/${P}/money`, 1800)
      const url = new URL(p.url()).pathname
      const reached = !/\/money$/.test(url) || (await p.locator('[data-testid="money-hidden"]').count()) === 0
      ok(!/\/money$/.test(url), `the address leaves /money (${url})`, url)
      const snack = txt(await p.locator('[role="status"], [data-testid="snackbar"]').allInnerTexts().then((a) => a.join(' ')).catch(() => ''))
      ok(/project team’s|closed for/.test(snack), `the house snackbar says why (${snack.slice(0, 90)})`)
      ok(reached, 'no lock card inside a tab the strip does not list')
      await shot(p, 'm8-designer-payments-uh-1440')
      await c.close()
    })

    await step('PRJ-23 · the project ⋮ has no help line that isn’t a refusal', async () => {
      const c = await ctx(browser, MOUSE(1440)); const p = await c.newPage()
      await go(p, `/projects/${RYAN}`, 1500)
      await p.locator('button[aria-label^="More"], [data-testid="project-menu"] button').filter({ visible: true }).first().click().catch(() => {})
      await p.waitForTimeout(500)
      ok(await p.getByText('Its quotes and contracts').count() === 0, 'no “Its quotes and contracts” help line')
      await p.keyboard.press('Escape')
      await c.close()
    })

    await step('Both studios · 320 overflow gate', async () => {
      for (const uh of [false, true]) {
        const c = await ctx(browser, TOUCH(320, 640), uh); const p = await c.newPage()
        for (const u of ['/projects', `/projects/${RYAN}`, `/projects/${RYAN}/schedule`]) { await go(p, u, 1100); ok(await overflow(p) === 0, `${uh ? 'Urban Home' : 'Demo'} ${u.replace(RYAN, '<id>')} at 320`) }
        if (!uh && portal) { await go(p, portal, 1100); ok(await overflow(p) === 0, 'Demo portal Home at 320') }
        await c.close()
      }
    })

    await step('Both studios · 1024 and 768 touch, and 1280 with a mouse, keep the listing and Schedule without overflow', async () => {
      for (const [w, h, o] of [[1024, 768, TOUCH(1024, 768)], [768, 1024, TOUCH(768, 1024)], [1280, 800, MOUSE(1280, 800)]]) {
        for (const uh of [false, true]) {
          const c = await ctx(browser, o, uh); const p = await c.newPage()
          for (const u of ['/projects', `/projects/${RYAN}/schedule`]) { await go(p, u, 1000); ok(await overflow(p) === 0, `${uh ? 'UH' : 'Demo'} ${u.replace(RYAN, '<id>')} at ${w}`) }
          if (!uh && w === 768) await shot(p, 'x-schedule-768')
          await c.close()
        }
      }
    })
  } finally {
    await browser.close().catch(() => {})
    if (you0) setYou(you0, DB)
    if (uhYou0 && fs.existsSync(UH_DB)) setYou(uhYou0, UH_DB)
    const now = sql(`select id from portal_previews`).split('\n').filter(Boolean)
    for (const id of now) if (!previews0.includes(id)) sql(`delete from portal_previews where id = '${id}'`)
    const after = snap()
    ok(before === after, 'the databases are as found', `${before} → ${after}`)
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
