// Leads and Projects open on All (2026-11-24 — round 9, lane PL; Vicky: "go with your recommendations and build it", proposals P16 · P17 of the
// project page review). Both listings open on All for every studio, the open ones first, a quiet divider row before the closed ones; a column's
// head sort sorts everything together and the divider goes. One block per rule, each asserting it:
//  P1 · Projects          /projects lands on "All projects · n" (the DB's count), no applied dot, no scope in the address; the menu's first row is
//                         All projects (checked), Open projects the second; the rows: every open project, then the divider "Completed · n" (a row
//                         of the table: role row, no keyboard row, across the table), then every completed one
//  P2 · a head's sort     Contract value's head sorts every project together — no divider, the values in order, a completed one among the open;
//                         the head pressed back to rest → the divider again
//  P3 · ?scope=open       Open projects: its count, the dot, only open rows, no divider; a tile pressed twice comes back to All
//  L1 · Leads             /leads lands on "All leads · n", no dot, no scope; the menu: All leads then Open leads; open leads first, the divider
//                         "Won, on hold and lost · n", the closed ones after it
//  L2 · a head's sort     Lead name's head sorts every lead together — no divider, names in order, a closed lead before an open one
//  L3 · ?scope=open       Open leads: its count, the dot, only open stages, no divider; a search there narrows within it (a Lost lead isn't found);
//                         a search on All finds it
//  L4 · the Kanban        `?view=kanban` keeps "All leads · n" with no dot, draws no divider
//  D  · the Dashboard     its Projects card's "n running" opens `/projects?scope=open` — the list it counts
//  T  · touch and phone   390: the lead cards and the project cards show the divider after the open ones; 768 upright and 1024 sideways touch:
//                         both tables show the divider row, its words whole; 1280 mouse: no sideways page scroll; 320: no sideways page scroll
//  G  · the ghosts        the loaders' pills read the All widths; the Projects desk ghost draws the divider row after the open rows
//  S  · the demo's own    the standard page 2026-11-25, a deliberate change: where the lists open is a studio setting (Settings › Menu › "Leads and Projects open on",
//         standard       REG-6464) — the demo is OpenMaison's standard (no `menu` row): /projects on "Open projects · n" and /leads on "Open leads · n",
//                        no dot, no divider, the menu's first row the open ones; `?scope=all` there is All with its dot and the divider. Then the probe
//                        puts its own copy on Urban Home's option (`menu` = {"listsOpenOn":"all"}) and every block above runs on it; the row goes back
// Run against `next start` on a scratch copy of the demo DB — never local.db. It puts back the one row it changes (the `menu` setting).
// Usage: NODE_PATH=<repo>/node_modules node verify-pl.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-pl.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 600) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name, full = false) => page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full }).catch(() => {})
const away = async (page) => { await page.mouse.move(720, 12); await page.evaluate(() => document.activeElement?.blur?.()); await page.waitForTimeout(400) }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

/* the records (whoever is signed in on the base: Dane, the Owner — he sees every lead and project) */
const PROJECTS = sql(`select id || '|' || stage from projects where deleted_at is null`).split('\n').filter(Boolean).map((l) => { const [id, stage] = l.split('|'); return { id, stage } })
const projectStage = new Map(PROJECTS.map((p) => [p.id, p.stage]))
const openP = PROJECTS.filter((p) => p.stage !== 'completed').length, closedP = PROJECTS.length - openP
const LEADS = sql(`select id || '|' || stage || '|' || name from leads where deleted_at is null and direct = 0`).split('\n').filter(Boolean).map((l) => { const [id, stage, name] = l.split('|'); return { id, stage, name } })
const leadStage = new Map(LEADS.map((l) => [l.id, l.stage]))
const CLOSED = new Set(['Won', 'On Hold', 'Lost'])
const openL = LEADS.filter((l) => !CLOSED.has(l.stage)).length, closedL = LEADS.length - openL
const LOST = LEADS.find((l) => l.stage === 'Lost')

const pill = (p) => p.locator('button[aria-haspopup="menu"]').filter({ hasText: / · \d+/ }).first()
const pillWords = async (p) => (await pill(p).locator('[class*="__label"]').innerText()).trim()
const dotted = async (p) => await pill(p).locator('.visually-hidden').count() === 1
const DIVIDER = '[data-testid="list-divider"]'
/** The table's rows in DOM order: a record's id, or "DIV" for the divider. */
const sequence = (p, table) => p.locator(table).first().evaluate((t) => [...t.querySelectorAll('[role="row"][data-kb-id], [data-testid="list-divider"]')].map((r) => (r.getAttribute('data-testid') === 'list-divider' ? 'DIV' : r.getAttribute('data-kb-id'))))
const PTABLE = '[role="table"][aria-label="Projects"]'
const LTABLE = '[role="table"][aria-label="Leads"]'
const menuRows = (p) => p.getByRole('menuitemradio').evaluateAll((els) => els.slice(0, 3).map((e) => ({ text: e.textContent.replace(/\s+/g, ' ').trim(), checked: e.getAttribute('aria-checked') })))
const divWords = (p) => p.locator(DIVIDER).first().evaluate((e) => e.textContent.replace(/\s+/g, ' ').trim())
/** a divider is a row of its table, across it, quiet: role row, no keyboard row, as wide as the table's rows, its words whole */
const divBox = (p, table) => p.locator(table).first().evaluate((t) => {
  const d = t.querySelector('[data-testid="list-divider"]'); const r = t.querySelector('[role="row"][data-kb-id]')
  if (!d || !r) return null
  const db = d.getBoundingClientRect(), rb = r.getBoundingClientRect(), label = d.querySelector('[data-testid="list-divider-label"]') ?? d
  const cut = label.scrollWidth > label.clientWidth + 1
  return { role: d.getAttribute('role'), kb: d.hasAttribute('data-kb-row'), w: Math.round(db.width), rowW: Math.round(rb.width), h: Math.round(db.height), cut, labelLeft: Math.round(label.getBoundingClientRect().left - t.getBoundingClientRect().left), bg: getComputedStyle(d).backgroundColor }
})

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const menu0 = sql(`select value from settings where key = 'menu'`)   // (the standard page 2026-11-25, a deliberate change) '' — the demo has none: OpenMaison's menu, its lists on the open ones
  try {
    const D = await b.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
    const d = await D.newPage(); d.on('pageerror', (e) => errors.push(`1440: ${e.message}`))

    /* ── (the standard page 2026-11-25, a deliberate change) S · the demo's own default: OpenMaison's standard, the lists open on the open ones ── */
    await step('S · the demo (OpenMaison’s standard): Open projects and Open leads first, All with its dot and the divider', async () => {
      ok(!menu0 || JSON.parse(menu0).listsOpenOn !== 'all', 'the demo keeps OpenMaison’s standard — no studio setting puts its lists on All', menu0.slice(0, 80))
      await go(d, '/projects?view=list'); await away(d)
      ok(await pillWords(d) === `Open projects · ${openP}` && !(await dotted(d)) && !/[?&]scope=/.test(d.url()), `/projects: "Open projects · ${openP}", no dot, no scope in the address`, await pillWords(d))
      let seq = await sequence(d, PTABLE)
      ok(seq.length === openP && !seq.includes('DIV') && seq.every((id) => projectStage.get(id) !== 'completed'), 'only the open projects, no divider', seq.length)
      await pill(d).click(); await d.waitForTimeout(400)
      let rows = await menuRows(d)
      ok(/^Open projects/.test(rows[0]?.text ?? '') && rows[0]?.checked === 'true' && /^All projects/.test(rows[1]?.text ?? '') && (rows[1]?.text ?? '').endsWith(String(PROJECTS.length)), 'the menu: Open projects (checked), then All projects with its count', rows)
      await d.keyboard.press('Escape'); await away(d)
      await go(d, '/projects?scope=all&view=list'); await away(d)
      ok(await pillWords(d) === `All projects · ${PROJECTS.length}` && await dotted(d), `?scope=all: "All projects · ${PROJECTS.length}" with the dot (off the default)`, await pillWords(d))
      seq = await sequence(d, PTABLE)
      ok(seq.indexOf('DIV') === openP && seq.slice(openP + 1).every((id) => projectStage.get(id) === 'completed'), `…open ones first, the divider, the ${closedP} completed`, seq.indexOf('DIV'))
      await go(d, '/leads?view=table'); await away(d)
      ok(await pillWords(d) === `Open leads · ${openL}` && !(await dotted(d)) && !/[?&]scope=/.test(d.url()), `/leads: "Open leads · ${openL}", no dot, no scope in the address`, await pillWords(d))
      seq = await sequence(d, LTABLE)
      ok(seq.length === openL && !seq.includes('DIV') && seq.every((id) => !CLOSED.has(leadStage.get(id))), 'only the open leads, no divider', seq.length)
      await pill(d).click(); await d.waitForTimeout(400)
      rows = await menuRows(d)
      ok(/^Open leads/.test(rows[0]?.text ?? '') && rows[0]?.checked === 'true' && /^All leads/.test(rows[1]?.text ?? '') && (rows[1]?.text ?? '').endsWith(String(LEADS.length)), 'the menu: Open leads (checked), then All leads with its count', rows)
      await d.keyboard.press('Escape'); await away(d)
      const box = d.locator('input[aria-label="Search leads"]').first()
      await box.fill(LOST.name); await settle(d, 600)
      ok(await d.locator(`${LTABLE} [role="row"][data-kb-id="${LOST.id}"]`).count() === 1, `a search on Open leads looks across every lead — the Lost lead "${LOST.name}" is found`)
      await box.fill(''); await settle(d, 400)
      await go(d, '/leads?scope=all&view=table'); await away(d)
      ok(await pillWords(d) === `All leads · ${LEADS.length}` && await dotted(d), `?scope=all: "All leads · ${LEADS.length}" with the dot`, await pillWords(d))
      seq = await sequence(d, LTABLE)
      ok(seq.indexOf('DIV') === openL && seq.slice(openL + 1).every((id) => CLOSED.has(leadStage.get(id))), '…open ones first, the divider, the closed ones', seq.indexOf('DIV'))
      await go(d, '/leads?view=kanban'); await away(d)
      ok(await pillWords(d) === `All leads · ${LEADS.length}` && !(await dotted(d)), 'the Kanban keeps All leads, no dot', await pillWords(d))
      await go(d, '/leads?view=table'); await away(d)
      await shot(d, 's-demo-open-leads-1440')
    })

    /* (the standard page 2026-11-25, a deliberate change) Urban Home's option, on this copy: the lists open on All (Settings › Menu › Leads and Projects open on) — every block below reads it */
    sql(`insert into settings (key, value, updated_at) values ('menu', '{"listsOpenOn":"all"}', strftime('%s','now')) on conflict(key) do update set value = json_set(value, '$.listsOpenOn', 'all')`)

    /* ── Projects ── */
    await step('P1 · Projects opens on All projects, the open ones first, the divider, the completed ones', async () => {
      await go(d, '/projects?view=list'); await away(d)
      ok(await pillWords(d) === `All projects · ${PROJECTS.length}`, `the pill reads "All projects · ${PROJECTS.length}"`, await pillWords(d))
      ok(!(await dotted(d)), '…without the applied dot (it is the default)')
      ok(!/[?&]scope=/.test(d.url()), 'no scope in the address', d.url())
      const seq = await sequence(d, PTABLE)
      const at = seq.indexOf('DIV')
      ok(at === openP, `the divider stands after the ${openP} open projects`, seq.map((x) => (x === 'DIV' ? 'DIV' : projectStage.get(x))))
      ok(seq.slice(0, Math.max(0, at)).every((id) => projectStage.get(id) !== 'completed'), 'every row before it is open')
      ok(at >= 0 && seq.slice(at + 1).length === closedP && seq.slice(at + 1).every((id) => projectStage.get(id) === 'completed'), `the ${closedP} after it are the completed ones`)
      ok(/^Completed · \d+$/.test(await divWords(d).catch(() => '')) && (await divWords(d)).endsWith(String(closedP)), `the divider says "Completed · ${closedP}"`, await divWords(d).catch(() => null))
      const box = await divBox(d, PTABLE)
      ok(!!box && box.role === 'row' && !box.kb, 'the divider is a row of the table, not a keyboard row (J / K step past it)', box)
      ok(!!box && Math.abs(box.w - box.rowW) <= 2 && box.h >= 32 && box.h <= 48 && !box.cut, 'it runs across the table, 32–48 tall, its words whole', box)
      await shot(d, 'p1-projects-all-1440')
      await pill(d).click(); await d.waitForTimeout(400)
      const rows = await menuRows(d)
      ok(/^All projects/.test(rows[0]?.text ?? '') && rows[0]?.checked === 'true', 'the menu\'s first row is All projects, checked', rows)
      ok(/^Open projects/.test(rows[1]?.text ?? '') && (rows[1]?.text ?? '').endsWith(String(openP)), 'Open projects is the second row, with its count', rows)
      await shot(d, 'p1-projects-menu-1440')
      await d.keyboard.press('Escape'); await away(d)
    })
    await step('P2 · a head\'s sort sorts every project together; back to rest, the divider again', async () => {
      const head = d.locator(`${PTABLE} [role="columnheader"][data-col="value"] button`).first()
      await head.click(); await settle(d, 500); await away(d)
      ok(await d.locator(`${PTABLE} ${DIVIDER}`).count() === 0, 'sorted by Contract value: no divider')
      ok(/[?&]col=value\b/.test(d.url()), 'the sort is in the address', d.url())
      const seq = await sequence(d, PTABLE)
      const stages = seq.map((id) => projectStage.get(id))
      const firstClosed = stages.indexOf('completed'), lastOpen = stages.map((s) => s !== 'completed').lastIndexOf(true)
      ok(seq.length === PROJECTS.length && firstClosed >= 0 && firstClosed < lastOpen, 'every project, a completed one sorted among the open ones', stages)
      await shot(d, 'p2-projects-sorted-1440')
      await head.click(); await settle(d, 300); await head.click(); await settle(d, 500); await away(d)
      ok(!/[?&]col=/.test(d.url()) && await d.locator(`${PTABLE} ${DIVIDER}`).count() === 1, 'the sort pressed back to rest: the divider again', d.url())
    })
    await step('P3 · ?scope=open: Open projects, the dot, only open rows; a tile pressed twice comes back to All', async () => {
      await go(d, '/projects?scope=open&view=list'); await away(d)
      ok(await pillWords(d) === `Open projects · ${openP}` && await dotted(d), `"Open projects · ${openP}" with the dot (off the default)`, await pillWords(d))
      const seq = await sequence(d, PTABLE)
      ok(seq.length === openP && !seq.includes('DIV') && seq.every((id) => projectStage.get(id) !== 'completed'), 'only the open projects, no divider', seq.length)
      await go(d, '/projects?view=list'); await away(d)
      const tile = d.locator('[data-testid="tile-in_progress"]').first()
      await tile.click(); await d.waitForURL(/[?&]scope=in_progress\b/, { timeout: 5000 }).catch(() => {}); await settle(d, 400)   // the address follows a beat after the press
      ok(/[?&]scope=in_progress\b/.test(d.url()), 'a tile scopes the list', d.url())
      await tile.click(); await d.waitForURL((u) => !/[?&]scope=/.test(u.href), { timeout: 5000 }).catch(() => {}); await settle(d, 400); await away(d)
      ok(!/[?&]scope=/.test(d.url()) && await pillWords(d) === `All projects · ${PROJECTS.length}`, 'pressed again: back to All projects', `${d.url()} · ${await pillWords(d)}`)
    })

    /* ── Leads ── */
    await step('L1 · Leads opens on All leads, the open ones first, the divider, the closed ones', async () => {
      await go(d, '/leads?view=table'); await away(d)
      ok(await pillWords(d) === `All leads · ${LEADS.length}`, `the pill reads "All leads · ${LEADS.length}"`, await pillWords(d))
      ok(!(await dotted(d)), '…without the applied dot')
      ok(!/[?&]scope=/.test(d.url()), 'no scope in the address', d.url())
      const seq = await sequence(d, LTABLE)
      const at = seq.indexOf('DIV')
      ok(at === openL, `the divider stands after the ${openL} open leads`, at)
      ok(seq.slice(0, Math.max(0, at)).every((id) => !CLOSED.has(leadStage.get(id))), 'every row before it is open (New … Quote Sent)')
      ok(at >= 0 && seq.slice(at + 1).length === closedL && seq.slice(at + 1).every((id) => CLOSED.has(leadStage.get(id))), `the ${closedL} after it are Won, On Hold or Lost`)
      ok(await divWords(d).catch(() => '') === `Won, on hold and lost · ${closedL}`, `the divider says "Won, on hold and lost · ${closedL}"`, await divWords(d).catch(() => null))
      const box = await divBox(d, LTABLE)
      ok(!!box && box.role === 'row' && !box.kb && Math.abs(box.w - box.rowW) <= 2 && box.h >= 32 && box.h <= 48 && !box.cut, 'a row of the table across it, not a keyboard row, its words whole', box)
      await d.locator(`${LTABLE} ${DIVIDER}`).first().scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {}); await d.waitForTimeout(300)
      await shot(d, 'l1-leads-divider-1440')
      await d.evaluate(() => window.scrollTo(0, 0)); await d.waitForTimeout(200)
      await pill(d).click(); await d.waitForTimeout(400)
      const rows = await menuRows(d)
      ok(/^All leads/.test(rows[0]?.text ?? '') && rows[0]?.checked === 'true', 'the menu\'s first row is All leads, checked', rows)
      ok(/^Open leads/.test(rows[1]?.text ?? '') && (rows[1]?.text ?? '').endsWith(String(openL)), 'Open leads is the second row, with its count', rows)
      await d.keyboard.press('Escape'); await away(d)
    })
    await step('L2 · Lead name\'s head sorts every lead together; back to rest, the divider again', async () => {
      const head = d.locator(`${LTABLE} [role="columnheader"][data-col="name"] button`).first()
      await head.click(); await settle(d, 500); await away(d)
      ok(await d.locator(`${LTABLE} ${DIVIDER}`).count() === 0, 'sorted by name: no divider')
      const seq = await sequence(d, LTABLE)
      const names = seq.map((id) => LEADS.find((l) => l.id === id)?.name.toLowerCase() ?? '')
      ok(seq.length === LEADS.length && names.every((n, i) => i === 0 || names[i - 1] <= n), 'every lead, by name', names.slice(0, 6))
      const closedAt = seq.findIndex((id) => CLOSED.has(leadStage.get(id))), openAfter = seq.findIndex((id, i) => i > closedAt && !CLOSED.has(leadStage.get(id)))
      ok(closedAt >= 0 && openAfter > closedAt, 'a closed lead sorted among the open ones')
      await head.click(); await settle(d, 300); await head.click(); await settle(d, 500); await away(d)
      ok(!/[?&]col=/.test(d.url()) && await d.locator(`${LTABLE} ${DIVIDER}`).count() === 1, 'the sort back to rest: the divider again', d.url())
    })
    await step('L3 · ?scope=open: Open leads, the dot, only open stages; a search there narrows within it; on All it finds every lead', async () => {
      await go(d, '/leads?scope=open&view=table'); await away(d)
      ok(await pillWords(d) === `Open leads · ${openL}` && await dotted(d), `"Open leads · ${openL}" with the dot`, await pillWords(d))
      const seq = await sequence(d, LTABLE)
      ok(seq.length === openL && !seq.includes('DIV') && seq.every((id) => !CLOSED.has(leadStage.get(id))), 'only open leads, no divider', seq.length)
      const box = d.locator('input[aria-label="Search leads"]').first()
      await box.fill(LOST.name); await settle(d, 600)
      ok(await d.locator(`${LTABLE} [role="row"][data-kb-id="${LOST.id}"]`).count() === 0, `a search for "${LOST.name}" on Open leads doesn't reach the Lost lead (it narrows, as every scope does)`)
      await go(d, `/leads?view=table&q=${encodeURIComponent(LOST.name)}`); await away(d)
      ok(await d.locator(`${LTABLE} [role="row"][data-kb-id="${LOST.id}"]`).count() === 1, '…on All leads it is found')
    })
    await step('L4 · the Kanban keeps All leads, no dot, no divider', async () => {
      await go(d, '/leads?view=kanban'); await away(d)
      ok(await pillWords(d) === `All leads · ${LEADS.length}` && !(await dotted(d)), `"All leads · ${LEADS.length}", no dot`, await pillWords(d))
      ok(await d.locator(DIVIDER).count() === 0, 'no divider on the board')
      await shot(d, 'l4-kanban-1440')
      await go(d, '/leads?view=table'); await away(d)   // the remembered view back to the table
    })
    await step('D · the Dashboard\'s "n running" opens Open projects (one fact, one number)', async () => {
      await go(d, '/dashboard', 1800)
      const link = d.getByTestId('projects-running').first()
      if (await link.count()) {
        const href = await link.getAttribute('href')
        const n = Number(/^(\d+) running/.exec((await link.innerText()).trim())?.[1] ?? -1)
        ok(/\/projects\?scope=open\b/.test(href ?? ''), 'its door names Open projects', href)
        ok(n === openP, `it counts the ${openP} open projects the door lands on`, n)
      } else ok(false, 'the Dashboard draws its Projects card for the Owner')
    })
    await step('W · 1280 with a mouse: no sideways page scroll on either listing', async () => {
      await d.setViewportSize({ width: 1280, height: 900 })
      for (const u of ['/projects?view=list', '/leads?view=table']) { await go(d, u); ok(!(await sideways(d)), `${u} at 1280: no sideways page scroll`) }
      await d.setViewportSize({ width: 1440, height: 1024 })
    })
    await D.close()

    /* ── Under a finger ── */
    await step('T · 390: the lead cards and the project cards show the divider after the open ones', async () => {
      const P = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
      const p = await P.newPage(); p.on('pageerror', (e) => errors.push(`390: ${e.message}`))
      await go(p, '/leads')
      ok(await pillWords(p) === `All leads · ${LEADS.length}`, `390: "All leads · ${LEADS.length}"`, await pillWords(p))
      const cards = await p.evaluate(() => [...document.querySelectorAll('[data-lead-card], [data-testid="list-divider"]')].map((e) => (e.getAttribute('data-testid') === 'list-divider' ? 'DIV' : e.getAttribute('data-lead-card'))))
      ok(cards.indexOf('DIV') === openL && cards.slice(cards.indexOf('DIV') + 1).every((id) => CLOSED.has(leadStage.get(id))), `the lead cards: ${openL} open, the divider, then the closed ones`, cards.indexOf('DIV'))
      ok(await divWords(p).catch(() => '') === `Won, on hold and lost · ${closedL}`, 'its words', await divWords(p).catch(() => null))
      await p.locator(DIVIDER).first().scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(300)
      await shot(p, 't-leads-cards-390')
      ok(!(await sideways(p)), '390 leads: no sideways page scroll')
      await go(p, '/projects')
      const pc = await p.evaluate(() => [...document.querySelectorAll('[data-testid="projects-workspace"] [data-kb-row], [data-testid="list-divider"]')].map((e) => (e.getAttribute('data-testid') === 'list-divider' ? 'DIV' : e.getAttribute('data-kb-id'))))
      ok(pc.indexOf('DIV') === openP && pc.slice(openP + 1).every((id) => projectStage.get(id) === 'completed'), `the project cards: ${openP} open, the divider, then the completed ones`, pc.map((x) => (x === 'DIV' ? 'DIV' : projectStage.get(x))))
      ok(/^Completed · \d+$/.test(await divWords(p).catch(() => '')), 'its words', await divWords(p).catch(() => null))
      await p.locator(DIVIDER).first().scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(300)
      await shot(p, 't-projects-cards-390')
      ok(!(await sideways(p)), '390 projects: no sideways page scroll')
      await p.setViewportSize({ width: 320, height: 700 })
      for (const u of ['/projects', '/leads']) { await go(p, u); ok(!(await sideways(p)), `${u} at 320: no sideways page scroll`) }
      await P.close()
    })
    await step('T · 768 upright and 1024 sideways under a finger: both tables show the divider row, words whole', async () => {
      for (const [w, h] of [[768, 1024], [1024, 768]]) {
        const T = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
        const t = await T.newPage(); t.on('pageerror', (e) => errors.push(`${w} touch: ${e.message}`))
        await go(t, '/projects?view=list')
        const pb = await divBox(t, PTABLE)
        ok(!!pb && pb.role === 'row' && Math.abs(pb.w - pb.rowW) <= 2 && !pb.cut, `${w} touch: the Projects table's divider row, across, words whole`, pb)
        await shot(t, `t-projects-${w}-touch`)
        await go(t, '/leads?view=table')
        const lb = await divBox(t, LTABLE)
        ok(!!lb && lb.role === 'row' && Math.abs(lb.w - lb.rowW) <= 2 && !lb.cut, `${w} touch: the Leads table's divider row, across, words whole`, lb)
        await t.locator(`${LTABLE} ${DIVIDER}`).first().scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {}); await t.waitForTimeout(300)
        await shot(t, `t-leads-${w}-touch`)
        ok(!(await sideways(t)), `${w} touch: no sideways page scroll`)
        await T.close()
      }
    })

    /* ── The ghosts ── */
    await step('G · the loaders: the pills at the All widths; the Projects desk ghost draws the divider after the open rows', async () => {
      const ghost = async (url, read) => {
        const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' }); const p = await c.newPage()
        await p.route((u) => u.href === BASE + url, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
        await p.goto(BASE + url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(800)
        const g = await p.evaluate(read); await shot(p, `g${url.replace(/[/?=&]/g, '-')}`); await c.close(); return g
      }
      const pg = await ghost('/projects?view=list', () => {
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' }
        const pillBone = [...document.querySelectorAll('[aria-label="Loading projects"] [class*="__bar"] > [class*="__left"] > *')].find(vis)
        const table = [...document.querySelectorAll('[aria-label="Loading projects"] [class*="deskTableGhost"]')].find(vis)
        const kids = table ? [...table.children].slice(1).map((e) => (e.hasAttribute('data-ghost-divider') ? 'DIV' : 'ROW')) : []
        return { pill: pillBone ? Math.round(pillBone.getBoundingClientRect().width) : null, kids }
      })
      ok(pg.kids.indexOf('DIV') === openP, `the Projects desk ghost: ${openP} rows, then the divider`, pg)
      ok(pg.pill !== null && pg.pill >= 140 && pg.pill <= 176, 'the Projects ghost\'s pill at "All projects · n"\'s width', pg.pill)
      const lg = await ghost('/leads?view=table', () => {
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' }
        const bar = [...document.querySelectorAll('[aria-label="Loading leads"] [class*="__toolbar"]')].find(vis)
        const pillBone = bar ? bar.firstElementChild : null
        return { pill: pillBone ? Math.round(pillBone.getBoundingClientRect().width) : null, div: [...document.querySelectorAll('[aria-label="Loading leads"] [data-ghost-divider]')].filter((e) => vis(e) && e.getBoundingClientRect().top < innerHeight).length }
      })
      ok(lg.pill !== null && lg.pill >= 130 && lg.pill <= 150, 'the Leads ghost\'s pill at "All leads · n"\'s width', lg)
      ok(lg.div === 0, `the Leads ghost draws no divider on its first screen (${openL} open leads come first)`, lg)
    })
  } finally {
    await b.close()
    /* (the standard page 2026-11-25, a deliberate change) the `menu` row back as found */
    if (menu0) sql(`update settings set value = '${menu0.replace(/'/g, "''")}' where key = 'menu'`); else sql(`delete from settings where key = 'menu'`)
  }
  if (errors.length) { fail++; console.log('  ✗ page errors', errors.slice(0, 5)) }
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
