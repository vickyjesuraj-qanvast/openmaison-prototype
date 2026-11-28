// The standard page (2026-11-25) — Vicky: "our default should have default what we had earlier", his pick "Demo back to earlier": a project's page and
// where the listings open are studio settings (Settings › Menu). Demo Studio (and every new studio) shows OpenMaison's standard — the Overview first,
// seven tabs, Notes & logs a view of Files & notes, the lists on the open ones; Urban Home Design keeps Schedule first and All. With his five
// additions the same day: Schedule first has no To-dos / Compliance view (the Open to-dos card's open_in_full opens them in a large modal); the
// client's name in the header opens Client details; Activity is a row of the header's ⋮; Schedule first's tabs read Schedule · Payments · Files ·
// Design · Client · Notes & logs (Notes & logs a tab again); the header's phone is the lead's chip with Copy and WhatsApp.
//  1  the demo's project: the Overview at its own address, seven tabs, the info column; the Schedule with no top and no view switch
//  2  Notes & logs a view of Files & notes (Files · Notes & logs, no Activity); round 9's `?panel=notes` lands on it
//  3  Activity: `/activity` and the ⋮'s row open the popup, under the ⋮ — on both pages
//  4  the client's name in the title opens Client details (the title's type at rest); the phone is a chip with Copy and WhatsApp
//  5  the lists: Open leads / Open projects on the demo, All on Urban Home Design
//  6  Urban Home Design: the Schedule first, six tabs in his order, no popup buttons on the tab row, Notes & logs a tab, `/tasks` · `/compliance`
//     in the Schedule's modal (its switch, Esc, the card's open_in_full and its compliance line)
//  7  Settings › Menu: the two choices save with Undo, the tabs follow; a Designer reads them only
//  8  the loader and the reveal draw the same ghost on each page; 9  ⌘K and a to-do's door land where each studio's page has the thing
//  10 390: the name opens Client details as a sheet; the ⋮'s Activity row a sheet — both studios
// Run against `next start` on a scratch DB (with its `<db>.studios/urban-home.db`) — never local.db. What it writes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-std.cjs <port> <scratch.db> [shotDir]
const { chromium, devices } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-std.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const UH_DB = `${DB}.studios/urban-home.db`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (db) => (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const sql = sqlOn(DB), uh = sqlOn(UH_DB)
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const here = (page) => { const u = new URL(page.url()); return u.pathname + u.search }
const tabs = (page) => page.$$eval('[aria-label="Project sections"] [role="tab"]', (els) => els.map((e) => (e.querySelector('[data-tab-label]')?.textContent ?? e.childNodes[0]?.textContent ?? e.textContent).replace(/\d+$/, '').trim()))

const P = 'a3f655a3-c603-42b0-af12-2767a0500138'   // HDB 5-Room — Benjamin Han
const LEAD = one(`select lead_id from projects where id = '${P}'`)
const TASK = one(`select id from lead_tasks where lead_id = '${LEAD}' and done = 0 order by created_at limit 1`)
const OPEN_PROJECTS = Number(one(`select count(*) from projects where deleted_at is null and stage <> 'completed'`))
const you0 = one(`select id from members where is_you = 1`) || 'dane'
const menu0 = one(`select value from settings where key = 'menu'`)
const as = (m) => sql(`update members set is_you = (id = '${m}')`)
const putMenu = () => { if (menu0) sql(`update settings set value = '${menu0.replace(/'/g, "''")}' where key = 'menu'`); else sql(`delete from settings where key = 'menu'`) }
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const ctx = async (o = {}) => {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...o })
    if (o.uh) await c.addCookies([UH])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return { c, p }
  }
  try {
    const D = await ctx()
    const page = D.p
    as('dane')

    await step('1 · the demo: the Overview at the project’s own address, seven tabs, the info column', async () => {
      await go(page, `/projects/${P}`)
      ok(new URL(page.url()).pathname === `/projects/${P}`, 'the address stays the project’s own (no redirect to a tab)', page.url())
      const t = await tabs(page)
      ok(JSON.stringify(t) === JSON.stringify(['Overview', 'To-dos', 'Schedule', 'Client', 'Design', 'Payments', 'Files & notes']), 'seven tabs: Overview · To-dos · Schedule · Client · Design · Payments · Files & notes', JSON.stringify(t))
      ok(await page.locator('[data-testid="project-overview"]').isVisible(), 'the Overview’s cards')
      ok(await page.getByText('Project info', { exact: true }).first().isVisible(), 'the info column on its left (Project info)')
      ok(!(await page.locator('[data-testid="project-tab-row"]').count()), 'no popup buttons on the tab row (the house strip alone)')
      await shot(page, 'std-01-demo-overview-1440')
      await go(page, `/projects/${P}/schedule`)
      ok(!(await page.locator('[data-testid="schedule-top"]').count()), 'the Schedule draws no tab top (the Overview says it)')
      ok(!(await page.locator('[data-testid="schedule-progress"]').count()), '…nor the progress line (the Overview’s Progress card)')
      ok(!(await page.locator('[data-testid="project-views"]').count()), 'the Schedule is one view: no switch')
      /* (the studio knobs 2026-11-27, a deliberate change) the To-dos column beside the Schedule is a studio's knob (`projects.schedule_todos`); the standard
         draws none — the To-dos tab is the list — so the Create strip keeps its To-do there (REG-6497's step back holds only while the column shows) */
      ok(!(await page.locator('[data-testid="schedule-todos"]').count()) && !(await page.locator('[data-testid="schedule-todos-expand"]').count()), 'no Open to-dos card beside the Schedule, no expand (the To-dos tab is the list) (the studio knobs 2026-11-27, a deliberate change)')
      const stripTodo = () => page.locator('aside[aria-label="Create"]').getByRole('button', { name: 'To-do', exact: true }).count()
      ok(await stripTodo() === 1 && await page.locator('[data-testid="schedule-todos-new"]').count() === 0, 'on the Schedule the strip keeps its To-do — no card stands beside it (the studio knobs 2026-11-27, a deliberate change)')
      await shot(page, 'std-02-demo-schedule-1440')
      await go(page, `/projects/${P}/tasks`)
      ok(new URL(page.url()).pathname === `/projects/${P}/tasks`, 'To-dos is a tab of its own on the standard page', page.url())
      ok(await stripTodo() === 1, '…and the strip keeps its To-do on every other tab')
      const views = await page.$$eval('[data-testid="project-views"] [role="radio"]', (els) => els.map((e) => e.textContent.replace(/·\s*\d+/, '').trim()))
      ok(JSON.stringify(views) === JSON.stringify(['All to-dos', 'Compliance']), 'its views: All to-dos · Compliance', JSON.stringify(views))
    })

    await step('2 · Notes & logs: a view of Files & notes; round 9’s ?panel=notes lands on it', async () => {
      await go(page, `/projects/${P}/notes`)
      ok(new URL(page.url()).pathname === `/projects/${P}/notes`, '/notes renders the view', page.url())
      const views = await page.$$eval('[data-testid="project-views"] [role="radio"]', (els) => els.map((e) => e.textContent.trim()))
      ok(JSON.stringify(views) === JSON.stringify(['Files', 'Notes & logs']), 'Files & notes: Files · Notes & logs (Activity is the ⋮’s)', JSON.stringify(views))
      await go(page, `/projects/${P}?panel=notes`)
      ok(new URL(page.url()).pathname === `/projects/${P}/notes`, '?panel=notes lands on the view', page.url())
    })

    await step('3 · Activity: /activity and the ⋮ open the popup — the demo', async () => {
      await go(page, `/projects/${P}/activity`)
      ok(await until(() => page.locator('[data-testid="activity-popup"]').isVisible(), (v) => v), '/activity opens the popup', page.url())
      ok(new URL(page.url()).pathname === `/projects/${P}`, '…over the Overview (the role’s tab)', page.url())
      ok(!new URL(page.url()).searchParams.get('panel'), '…and the address lets ?panel go', page.url())
      await page.keyboard.press('Escape'); await page.waitForTimeout(400)
      ok(!(await page.locator('[data-testid="activity-popup"]').isVisible().catch(() => false)), 'Esc closes it')
      await page.getByRole('button', { name: 'More options' }).first().click(); await page.waitForTimeout(300)
      const row = page.locator('[data-testid="menu-panel-activity"]')
      ok(await row.isVisible(), 'the ⋮ has an Activity row')
      await shot(page, 'std-03-demo-kebab')
      await row.click(); await page.waitForTimeout(600)
      const pop = page.locator('[data-testid="activity-popup"]')
      ok(await pop.isVisible(), 'it opens the Activity popup')
      const [pb, kb] = await Promise.all([pop.boundingBox(), page.getByRole('button', { name: 'More options' }).first().boundingBox()])
      ok(pb && kb && pb.y >= kb.y + kb.height - 2 && pb.x + pb.width <= kb.x + kb.width + 24, 'anchored under the ⋮', JSON.stringify({ pb, kb }))
      await shot(page, 'std-04-demo-activity-popup')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    })

    await step('4 · the client’s name opens Client details; the phone is a chip with Copy and WhatsApp', async () => {
      await go(page, `/projects/${P}/money`)
      const door = page.locator('h1 [data-testid="project-client-door"]')
      ok((await door.innerText()) === 'Benjamin Han', 'the name in the title is the door', await door.innerText().catch(() => ''))
      const [fd, fh] = await Promise.all([door.evaluate((e) => getComputedStyle(e).fontSize + getComputedStyle(e).color), page.locator('h1').first().evaluate((e) => getComputedStyle(e).fontSize + getComputedStyle(e).color)])
      ok(fd === fh, 'at rest it keeps the title’s type and ink', `${fd} vs ${fh}`)
      const crumb = page.locator('header').getByRole('link', { name: 'Projects', exact: true }).first()
      const cb = await crumb.boundingBox()
      ok(cb && await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('a'), [cb.x + cb.width / 2, cb.y + cb.height * 0.8]), 'the title’s door never covers the crumb above it')
      /* (REG-6921, Vicky 2026-11-27, a deliberate change) the door's underline rests — it says the name opens Client details before a hover */
      ok((await door.evaluate((e) => getComputedStyle(e).textDecorationLine)).includes('underline'), 'underlined at rest')
      await door.hover(); await page.waitForTimeout(250)
      ok((await door.evaluate((e) => getComputedStyle(e).textDecorationLine)).includes('underline'), 'underlined under the pointer')
      await door.click(); await page.waitForTimeout(600)
      ok(await page.locator('[data-testid="client-details-popup"]').isVisible(), 'Client details opens')
      await shot(page, 'std-05-demo-client-details')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      const ph = page.locator('[data-testid="project-head-phone"]')
      ok(await ph.locator('[class*="chip"]').count() > 0, 'the phone is a chip', await ph.innerHTML().catch(() => ''))
      ok(/\d{4} \d{4}/.test(await ph.innerText()), '…with the number')
      ok((await ph.locator('button').count()) === 2, '…and its Copy and WhatsApp after it')
    })

    await step('5 · the lists open on the open ones — the demo', async () => {
      await go(page, '/leads')
      ok(await page.locator('button:has-text("Open leads ·")').first().isVisible(), 'Leads opens on Open leads')
      await go(page, '/projects')
      ok(await page.locator(`button:has-text("Open projects · ${OPEN_PROJECTS}")`).first().isVisible(), `Projects opens on Open projects · ${OPEN_PROJECTS}`)
      await shot(page, 'std-06-demo-projects')
    })

    const U = await ctx({ uh: true })
    await step('6 · Urban Home Design: Schedule first, six tabs, Notes & logs a tab, the To-dos modal', async () => {
      const up = U.p
      await go(up, `/projects/${P}`)
      ok(new URL(up.url()).pathname === `/projects/${P}/schedule`, 'its project opens on the Schedule', up.url())
      const t = await tabs(up)
      ok(JSON.stringify(t) === JSON.stringify(['Schedule', 'Payments', 'Files', 'Design', 'Client', 'Notes & logs']), 'six tabs: Schedule · Payments · Files · Design · Client · Notes & logs', JSON.stringify(t))
      ok(!(await up.locator('[data-testid="project-tab-row"], [data-testid^="panel-"]').count()), 'no popup buttons on the tab row')
      ok(!(await up.locator('[data-testid="project-views"]').count()), 'no Timeline · To-dos · Compliance switch')
      await shot(up, 'std-07-uh-schedule-1440')
      await go(up, `/projects/${P}/notes`)
      ok(new URL(up.url()).pathname === `/projects/${P}/notes`, 'Notes & logs is a tab', up.url())
      ok(await up.getByRole('button', { name: /^New/ }).first().isVisible(), '…with its editors’ New')
      await go(up, `/projects/${P}/schedule?panel=notes`)
      ok(new URL(up.url()).pathname === `/projects/${P}/notes`, '?panel=notes lands on the tab', up.url())
      await go(up, `/projects/${P}/tasks`)
      ok(here(up) === `/projects/${P}/schedule?todos=1`, '/tasks opens the Schedule with its To-dos modal', here(up))
      ok(await until(() => up.locator('[data-testid="todos-modal"]').isVisible(), (v) => v), 'the modal shows the to-dos')
      await shot(up, 'std-08-uh-todos-modal')
      await up.locator('[data-testid="todos-modal-views"] [role="radio"]', { hasText: 'Compliance' }).click(); await settle(up, 800)
      ok(new URL(up.url()).searchParams.get('todos') === 'compliance', 'its switch: Compliance in the address', up.url())
      await up.keyboard.press('Escape'); await settle(up, 600)
      ok(!(await up.locator('[data-testid="todos-modal"]').isVisible().catch(() => false)) && !new URL(up.url()).searchParams.get('todos'), 'Esc closes it and the address lets it go', up.url())
      await go(up, `/projects/${P}/compliance`)
      ok(new URL(up.url()).searchParams.get('todos') === 'compliance', '/compliance lands in it on Compliance', up.url())
      await go(up, `/projects/${P}/schedule`)
      await up.locator('[data-testid="schedule-todos-expand"]').click(); await settle(up, 800)
      ok(await up.locator('[data-testid="todos-modal"]').isVisible(), 'the Open to-dos card’s open_in_full opens it')
      await up.goBack(); await settle(up, 800)
      ok(!(await up.locator('[data-testid="todos-modal"]').isVisible().catch(() => false)), 'Back closes it')
      const line = up.locator('[data-testid="schedule-todos-compliance"]')
      ok(/^Compliance · \d+ to do$/.test(await line.innerText().catch(() => '')), 'the card’s foot: "Compliance · n to do"', await line.innerText().catch(() => ''))
      await go(up, `/projects/${P}/activity`)
      ok(await until(() => up.locator('[data-testid="activity-popup"]').isVisible(), (v) => v) && new URL(up.url()).pathname === `/projects/${P}/schedule`, '/activity opens the popup on the Schedule', up.url())
      await up.keyboard.press('Escape'); await up.waitForTimeout(300)
      await up.locator('h1 [data-testid="project-client-door"]').click(); await up.waitForTimeout(600)
      ok(await up.locator('[data-testid="client-details-popup"]').isVisible(), 'the client’s name opens Client details here too')
      await up.keyboard.press('Escape')
      await go(up, '/leads')
      ok(await up.locator('button:has-text("All leads ·")').first().isVisible(), 'Leads opens on All leads')
      await go(up, '/projects')
      ok(await up.locator('button:has-text("All projects ·")').first().isVisible(), 'Projects opens on All projects')
    })

    await step('7 · Settings › Menu: the two choices save with Undo; a Designer reads them', async () => {
      await go(page, '/settings?section=menu')
      ok((await page.locator('[data-testid="menu-project-page"]').getAttribute('data-value')) === 'standard', 'A project’s page: OpenMaison’s standard, by default')
      ok((await page.locator('[data-testid="menu-lists-open-on"]').getAttribute('data-value')) === 'open', 'Leads and Projects open on: Open ones, by default')
      await shot(page, 'std-09-settings-menu')
      // (the studio knobs 2026-11-27, a deliberate change) call 1: a project's page is OpenMaison's to set for a studio (the knob `projects.page`,
      // Qanvast Ops › Studios) — Settings › Menu reads it; the lists' choice is the Owner's knob `lists.open_on` in the `knobs` row (REG-7004 · 7005)
      const knobsRow = () => one(`select value from settings where key = 'knobs'`)
      ok(await page.locator('[data-testid="menu-project-page"][data-read-only]').count() === 1 && await page.locator('[data-testid="menu-project-page"] [role="radio"], [data-testid="menu-project-page"] button').count() === 0, 'A project’s page is read here: no control (the studio knobs 2026-11-27, a deliberate change)')
      ok(await page.locator('[data-testid="menu-project-page-set-by"]').isVisible(), '…with who sets it (the studio knobs 2026-11-27, a deliberate change)')
      await page.locator('[data-testid="menu-lists-open-on-chips"] [role="radio"]', { hasText: 'All' }).click(); await page.waitForTimeout(900)
      ok(/"lists\.open_on":"all"/.test(knobsRow()), 'the lists’ choice saves as the studio’s knob (the studio knobs 2026-11-27, a deliberate change)', knobsRow())
      await page.getByRole('button', { name: 'Undo' }).first().click(); await page.waitForTimeout(900)
      ok(!/"lists\.open_on":"all"/.test(knobsRow()), '…and Undo puts it back')
      sql(`delete from settings where key = 'knobs'`)   // the demo stores none
      putMenu()
      as('germaine'); await go(page, '/settings?section=menu')
      const dis = await page.locator('[data-testid="menu-lists-open-on-chips"] [role="radio"]').first().evaluate((e) => e.hasAttribute('disabled') || e.getAttribute('aria-disabled') === 'true')
      ok(dis, 'a Designer reads the choices, can’t change them (the studio knobs 2026-11-27, a deliberate change: the lists’ chips)')
      as('dane')
    })

    await step('8 · the loader and the reveal draw the same ghost on each page', async () => {
      for (const [name, url, uhc, n] of [['demo', `/projects/${P}`, false, 7], ['uh', `/projects/${P}/schedule`, true, 6]]) {
        const full = BASE + url
        const ca = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' }); if (uhc) await ca.addCookies([UH])
        const pa = await ca.newPage()
        await pa.route((u) => u.href === full, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
        await pa.goto(full, { waitUntil: 'load' }).catch(() => {}); await pa.waitForTimeout(900)
        const read = (p) => p.evaluate(() => {
          const g = document.querySelector('[aria-label="Loading project"]'); if (!g) return null
          const strip = g.querySelector('[class*="__tabs"]')
          return { tabs: strip ? strip.querySelectorAll('[class*="bone"]').length : -1, info: !!g.querySelector('[class*="infoDeskGhost"]'), rowTools: g.querySelectorAll('[class*="ghostPanelBtn"]').length, phone: !!g.querySelector('[class*="headPhone"]') }
        })
        const a = await read(pa); await shot(pa, `std-10-ghost-${name}-loader`); await ca.close()
        const cb = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' }); if (uhc) await cb.addCookies([UH])
        await cb.addInitScript(() => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) })
        const pb = await cb.newPage(); await pb.goto(full, { waitUntil: 'load' }).catch(() => {}); await pb.waitForTimeout(1600)
        const b = await read(pb); await shot(pb, `std-10-ghost-${name}-reveal`); await cb.close()
        ok(a && a.tabs === n && a.info === (name === 'demo') && a.rowTools === 0 && a.phone, `${name}: the loader draws ${n} tabs${name === 'demo' ? ', the Overview’s info column' : ''}, no popup buttons, the phone`, JSON.stringify(a))
        ok(b && JSON.stringify(a) === JSON.stringify(b), `${name}: the reveal draws the same`, JSON.stringify(b))
      }
    })

    await step('9 · ⌘K and a to-do’s door land where each studio’s page has the thing', async () => {
      for (const [name, c, land] of [['demo', D, `/projects/${P}`], ['uh', U, `/projects/${P}/schedule`]]) {
        const p = c.p
        await go(p, '/leads')
        await p.keyboard.press('Meta+k'); await p.waitForTimeout(500)
        await p.keyboard.type('HDB 5-Room — Benjamin'); await p.waitForTimeout(1500)
        const hit = p.getByRole('option', { name: /HDB 5-Room — Benjamin Han/ }).first()
        if (await hit.count()) await hit.click(); else await p.getByText('HDB 5-Room — Benjamin Han').first().click()
        await settle(p, 1200)
        ok(new URL(p.url()).pathname === land, `${name}: ⌘K’s project row lands on ${land.endsWith('schedule') ? 'its Schedule' : 'its Overview'}`, p.url())
        await go(p, `/projects/${P}/tasks?open=${TASK}`)
        const panel = await until(() => p.getByRole('dialog').filter({ hasText: /To-do/ }).count(), (v) => v > 0)
        ok(name === 'demo' ? new URL(p.url()).pathname === `/projects/${P}/tasks` : new URL(p.url()).searchParams.get('todos') === '1', `${name}: a to-do’s door lands ${name === 'demo' ? 'on the To-dos tab' : 'in the Schedule’s modal'}`, p.url())
        ok(panel > 0, `${name}: …with the to-do’s panel open`)
        await shot(p, `std-11-${name}-todo-door`)
      }
    })

    await step('10 · 390: the name and the ⋮’s Activity open sheets — both studios', async () => {
      for (const uhc of [false, true]) {
        const c = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 } }); if (uhc) await c.addCookies([UH])
        const p = await c.newPage(); p.on('pageerror', (e) => errs.push(`390: ${String(e).slice(0, 140)}`))
        await go(p, `/projects/${P}/files`)
        await p.locator('h1 [data-testid="project-client-door"]').tap(); await p.waitForTimeout(800)
        ok(await p.locator('[data-testid="client-details-popup"]').isVisible(), `${uhc ? 'uh' : 'demo'}: the name opens Client details as a sheet`)
        await shot(p, `std-12-${uhc ? 'uh' : 'demo'}-390-client`)
        await p.keyboard.press('Escape'); await p.waitForTimeout(500)
        await p.getByRole('button', { name: 'More options' }).first().tap(); await p.waitForTimeout(500)
        ok((await p.locator('[data-testid="menu-panel-activity"]').count()) === 1, `${uhc ? 'uh' : 'demo'}: one Activity row in the ⋮ sheet`)
        await p.locator('[data-testid="menu-panel-activity"]').tap(); await p.waitForTimeout(900)
        ok(await p.locator('[data-testid="activity-popup"]').isVisible(), `${uhc ? 'uh' : 'demo'}: it opens Activity as a sheet`)
        await shot(p, `std-13-${uhc ? 'uh' : 'demo'}-390-activity`)
        ok(!(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)), `${uhc ? 'uh' : 'demo'}: no sideways scroll at 390`)
        await c.close()
      }
    })

    ok(!errs.length, 'no page errors', errs.slice(0, 4).join(' · '))
  } finally {
    try { putMenu(); sql(`update members set is_you = (id = '${you0}')`); uh(`select 1`) } catch (e) { console.log('put back:', e.message) }
    await browser.close()
    console.log(`\nstd: ${pass} ✓ · ${fail} ✗`)
    process.exit(fail ? 1 : 0)
  }
})()
