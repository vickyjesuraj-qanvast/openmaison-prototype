// The to-do doors (2026-11-23 — REG-6100…6109; Vicky: "yes go ahead and build it", on the narrow fix): for to-dos only, a door stays open when the
// person can reach the to-do some other way — the record's To-dos tab, else the To-dos place (lib/menu/todo-door.ts). Found shooting Urban Home's
// set-up: Settings › Menu hides a project's To-dos · Client · Design tabs from Designers, keeps the To-dos place, and opens a project on Schedule.
//  1 · the Schedule       as Germaine, Benjamin Han's project opens on Schedule WITH its to-dos column; a row opens its panel in place, Open in
//                          To-dos lands on the To-dos place with it open; "n more in …" lands on the place narrowed to the project's lead
//  1b · Create › To-do  the project's Create strip (and ⋮ › Create) To-do opens the To-dos place's add row on the project (REG-6109)
//  2 · the addresses      the project's closed To-dos tab lands on the place (narrowed; a to-do asked for open; the add row on the project when
//                          asked); a Won lead's to-do address too; Compliance, Client and Design keep the 19 Nov rule (they land on Schedule)
//  3 · the Overview       the Open to-dos card is there, its head opens the place narrowed to the project
//  4 · the bell           her to-dos' rows open the to-do on the To-dos place (no "it's not yours to open now"); a Client row stays closed
//  5 · ⌘K                 a to-do result is there and opens the to-do on the place
//  6 · a new notice       with a lead's To-dos hidden too, a to-do Dane adds on her project notifies her, not the Owners and Admins instead, and
//                          its row opens it; a lead's own Overview keeps MY TASKS, whose head opens the place
//  7 · Dane               nothing changes under the same menu
//  8 · OpenMaison's menu  nothing changes for Germaine with every tab open
//  + the pure rule (td-door-pure.mts) and the Calm count of the screens that changed (logged, for the outcome)
// It fails on the base for 1 · 2 · 3 · 4 · 5 · 6. Run against `next start` on a scratch copy of the demo DB — never local.db. Every value it
// changes is put back (the menu setting, who is signed in, the to-do it adds and its notices).
// Usage: NODE_PATH=<repo>/node_modules node verify-td-door.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('usage: verify-td-door.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = `http://localhost:${PORT}`
const REPO = path.join(__dirname, '..', '..', '..')
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: q, encoding: 'utf8' }).trim()
/* (the studio knobs 2026-11-27, a deliberate change) the To-dos column beside the Schedule (REG-5680) is — a studio's knob now, unset on OpenMaison's standard
   (lib/studios/knobs.ts). This probe tests the studio's behaviour, so it sets the knob on its scratch studio and puts the `knobs` row back as found. */
const KNOBS0 = sql(`select value from settings where key = 'knobs'`)
sql(`insert into settings (key, value, updated_at) values ('knobs', '${JSON.stringify({ ...(KNOBS0 ? JSON.parse(KNOBS0) : {}), 'projects.schedule_todos': 'beside' })}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
process.on('exit', () => { try { if (KNOBS0) sql(`update settings set value = '${KNOBS0}' where key = 'knobs'`); else sql(`delete from settings where key = 'knobs'`) } catch { /* the scratch DB is gone */ } })
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1300) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const here = (page) => { const u = new URL(page.url()); return { path: u.pathname, q: u.searchParams } }
const esc = (s) => s.replace(/'/g, "''")

/* the records, read — never hard-coded */
const [BEN, BENLEAD] = one(`select id || '|' || lead_id from projects where number = 'P-2026-002' and deleted_at is null`).split('|')
const KELVIN = one(`select id from leads where name = 'Kelvin Goh' and deleted_at is null`)
const GERMAINE = 'germaine', DANE = 'dane', HUIMIN = one(`select id from members where role = 'Admin' and is_active = 1 limit 1`)
const benTodo = (title) => one(`select id from lead_tasks where lead_id = '${BENLEAD}' and title = '${esc(title)}'`)
/* (the sales demo 2026-12-01, a deliberate change) "Order the kitchen cabinets" is done in the new base (it no longer reaches the bell or the open lists). The rule needs an open to-do of
   Benjamin's project with a day on it, so the probe reads the soonest-due open one from the records. */
const ORDER = one(`select id from lead_tasks where lead_id = '${BENLEAD}' and done = 0 and due_at is not null and external_name is null order by due_at, created_at limit 1`)
const ORDER_TITLE = one(`select title from lead_tasks where id = '${ORDER}'`)

/* what the probe writes, as found */
const you0 = one(`select id from members where is_you = 1`)
const menu0 = sql(`select value from settings where key = 'menu'`)
const count = (t) => Number(one(`select count(*) from ${t}`))
const COUNTS = ['notifications', 'lead_tasks', 'task_assignees', 'notification_outbox', 'lead_events', 'stage_logs']
const counts0 = Object.fromEntries(COUNTS.map((t) => [t, count(t)]))
/* …and what the app itself writes while the probe looks: the bell's read delivers the derived reminders' WhatsApp / email once (keyed, the
   outbox) and lets held mail go; opening a to-do's panel stamps it seen */
const outbox0 = Number(one(`select coalesce(max(rowid), 0) from notification_outbox`))
const outboxState0 = sql(`select id || '|' || status || '|' || coalesce(attempts, 0) from notification_outbox order by id`)
const seen0 = sql(`select id || '|' || coalesce(seen_at, '') from lead_tasks order by id`).split('\n').filter(Boolean).map((l) => l.split('|'))
const stages0 = sql(`select stage, count(*) from leads group by stage order by stage`)
const as = (id) => sql(`update members set is_you = case when id = '${id}' then 1 else 0 end;`)
const setMenu = (v) => (v === null ? sql(`delete from settings where key = 'menu';`) : sql(`insert into settings (key, value, updated_at) values ('menu', '${esc(JSON.stringify(v))}', ${Date.now()}) on conflict(key) do update set value = excluded.value, updated_at = excluded.updated_at;`))
/* Urban Home's set-up (.claude/calm-build/uh-r7/OLIVA/shots/notes.md): Designers lose Dashboard · Company · Tools · Chat and a project's To-dos ·
   Client · Design tabs; a project opens on Schedule for them */
const UH = { roles: { dashboard: { Designer: false }, company: { Designer: false }, tools: { Designer: false }, messages: { Designer: false } },
  tabs: { lead: {}, project: { tasks: { Designer: false }, client: { Designer: false }, design: { Designer: false } } }, opensOn: { lead: {}, project: { Designer: 'schedule' } } }
const UH_LEAD = { ...UH, tabs: { ...UH.tabs, lead: { tasks: { Designer: false } } } }
const PROBE_TITLE = 'Probe — the to-do door'

/* the Calm count (the git-ignored tool beside the build records — `MEASURE` names another copy); logged only, for the outcome */
const MEASURE_AT = [process.env.MEASURE, path.join(REPO, '.claude/calm-build/uh-r3/tools/measure.js')].find((f) => f && fs.existsSync(f))
const MEASURE = MEASURE_AT ? fs.readFileSync(MEASURE_AT, 'utf8') : null
const calm = async (page, label) => { if (!MEASURE) return; await page.mouse.move(1430, 1010); await page.waitForTimeout(300); const m = await page.evaluate(`${MEASURE}; UHM()`).catch(() => null); if (m) console.log(`    · calm count ${label}: ${m.press} to press · ${m.purple} purple · ${m.words} words`) }

;(async () => {
  const b = await chromium.launch()
  const ctx = async () => { const c = await b.newContext({ viewport: { width: 1440, height: 1024 } }); await c.addInitScript(() => { try { localStorage.setItem('om.kb.tipsSeen', '1'); localStorage.setItem('om.rail.expanded', '0') } catch {} }); const p = await c.newPage(); return { c, p } }
  const strip = async (p) => (await p.locator('[role="tablist"]').first().innerText().catch(() => '')).replace(/\s+/g, ' ')
  const panelTitle = async (p) => { await p.waitForTimeout(400); const t = p.locator('[data-testid="panel-title"]').first(); return (await t.count()) ? (await t.inputValue().catch(() => '')) || (await t.innerText().catch(() => '')) : '' }
  const openBell = async (p) => { await p.locator('[data-notifications-tile]').first().click(); await p.waitForTimeout(1800) }
  const bellRows = (p) => p.evaluate(() => [...document.querySelectorAll('[data-testid="notification-row"]')].map((r, i) => ({ i, title: r.querySelector('[class*="__title"]')?.textContent.trim() ?? '', meta: r.querySelector('[class*="__meta"]')?.textContent.trim() ?? '', closed: r.getAttribute('data-closed') })))
  const pressBellRow = async (p, i) => { await p.locator('[data-testid="notification-row"]').nth(i).locator('button').first().click(); await p.waitForURL((u) => !u.pathname.startsWith('/leads') || u.search.includes('open='), { timeout: 8000 }).catch(() => {}); await settle(p, 1200) }
  try {
    await step('0 · the pure rule (td-door-pure.mts)', async () => {
      let out = ''
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/todo-doors-2026-11-23/td-door-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
      const m = /(\d+) passed, (\d+) failed/.exec(out)
      ok(!!m && m[2] === '0' && Number(m[1]) >= 40, `td-door-pure: ${m ? m[0] : out.slice(-200)}`)
    })
    ok(!!BEN && !!BENLEAD && !!ORDER && !!KELVIN, 'the records: Benjamin Han’s project and lead, “Order the kitchen cabinets”, Kelvin Goh', { BEN, BENLEAD, ORDER, KELVIN })

    setMenu(UH); as(GERMAINE)
    const { c: G, p: g } = await ctx()
    await step('1 · the Schedule: Germaine’s project opens on Schedule with its to-dos', async () => {
      await go(g, `/projects/${BEN}`, 1800)
      ok(here(g).path === `/projects/${BEN}/schedule`, `the project opens on Schedule (${here(g).path})`)
      const s = await strip(g)
      ok(!/To-dos|Client|Design/.test(s), `her strip keeps no To-dos · Client · Design tab — the 19 Nov rule (${s})`)
      const col = g.locator('[data-testid="schedule-todos"]')
      ok(await col.count() === 1 && await col.isVisible(), 'the Schedule has its to-dos column (Urban Home’s U-39)')
      const rows = await g.locator('[data-testid="schedule-todo"]').count()
      ok(rows >= 1, `…listing the project’s open to-dos (${rows} shown)`)
      await calm(g, 'Germaine · Schedule · Urban Home’s menu')
      await shot(g, '1-germaine-schedule-1440')
      if (!rows) return
      const first = g.locator('[data-testid="schedule-todo"]').first()
      const title = (await first.locator('[data-testid="schedule-todo-open"]').first().innerText()).trim()
      await first.locator('[data-testid="schedule-todo-open"]').first().click(); await g.waitForTimeout(900)
      const pt = await panelTitle(g)
      ok(pt === title, `a row opens its panel in place (“${pt}”)`, title)
      await shot(g, '1-germaine-schedule-panel-1440')
      await g.getByRole('button', { name: 'Open in To-dos' }).first().click(); await g.waitForURL(/\/tasks\?/, { timeout: 8000 }).catch(() => {}); await settle(g, 1400)
      const h = here(g)
      ok(h.path === '/tasks' && h.q.get('open') === benTodo(title), `Open in To-dos lands on the To-dos place with it open (${h.path}?${h.q})`)
      ok(await panelTitle(g) === title, '…its panel open there')
      await go(g, `/projects/${BEN}/schedule`, 1500)
      const more = g.locator('[data-testid="schedule-todos-more"]').first()
      if (await more.count()) {
        const href = await more.getAttribute('href')
        ok(href === `/tasks?scope=all&lead=${BENLEAD}`, `“${(await more.innerText()).trim()}” opens the place narrowed to the project (${href})`)
        await more.click(); await g.waitForURL(/\/tasks\?/, { timeout: 8000 }).catch(() => {}); await settle(g, 1500)
        const fors = await g.evaluate(() => [...document.querySelectorAll('[role="row"][data-kb-row]')].map((r) => r.textContent ?? ''))
        ok(fors.length > 0 && fors.every((t) => t.includes('Benjamin Han')), `…every row there is Benjamin Han’s (${fors.length})`)
        await shot(g, '1-germaine-todos-narrowed-1440')
      } else ok(true, '(no “n more” today — the column shows them all)')
    })

    await step('1b · the Create strip’s To-do (REG-6109): it opens the To-dos place’s add row on the project', async () => {
      await go(g, `/projects/${BEN}/files`, 1300)   // (the standard page 2026-11-25, a deliberate change) REG-6497: on the Schedule the card's "+ New to-do" is the one way — the strip keeps its To-do on every other tab
      const link = g.locator('aside[aria-label="Create"]').getByRole('button', { name: 'To-do', exact: true }).first()
      ok(await link.count() === 1, 'the Create strip keeps its To-do')
      if (!(await link.count())) return
      await link.click(); await g.waitForURL(/\/tasks\?/, { timeout: 8000 }).catch(() => {}); await settle(g, 1500)
      const h = here(g)
      const lead = (await g.locator('[data-testid="task-add-lead"]').first().innerText().catch(() => '')).replace(/\s+/g, ' ')
      ok(h.path === '/tasks' && h.q.get('lead') === BENLEAD && h.q.get('scope') === 'all' && /Benjamin Han/.test(lead), `…on the To-dos place, its add row open on Benjamin Han (${h.path}?${h.q} · ${lead})`)
      await shot(g, '1b-germaine-create-todo-1440')
    })

    await step('2 · the addresses: a closed To-dos tab lands on the To-dos place; Compliance, Client and Design keep the 19 Nov rule', async () => {
      await go(g, `/projects/${BEN}/tasks`)
      let h = here(g)
      ok(h.path === '/tasks' && h.q.get('scope') === 'all' && h.q.get('lead') === BENLEAD, `the project’s To-dos address → the place, narrowed (${h.path}?${h.q})`)
      await go(g, `/projects/${BEN}/tasks?open=${ORDER}`)
      h = here(g)
      ok(h.path === '/tasks' && h.q.get('open') === ORDER && await panelTitle(g) === ORDER_TITLE, `…with a to-do asked for: it opens there (${h.path}?${h.q})`)
      await go(g, `/leads/${BENLEAD}/tasks?open=${ORDER}&panel=comments`)
      h = here(g)
      ok(h.path === '/tasks' && h.q.get('open') === ORDER && h.q.get('panel') === 'comments', `a Won lead’s to-do address (a notice’s) lands there too, its comments kept (${h.path}?${h.q})`)
      await go(g, `/projects/${BEN}/tasks?new=1`)
      h = here(g)
      const lead = await g.locator('[data-testid="task-add-lead"]').first().innerText().catch(() => '')
      ok(h.path === '/tasks' && h.q.get('add') === null && /Benjamin Han/.test(lead), `New to-do on the project → the place’s add row, on Benjamin Han (${lead.replace(/\s+/g, ' ')})`)
      for (const v of ['compliance', 'messages', 'tickets', 'floor-plan']) {   // (the standard page 2026-11-25, a deliberate change) back to the pre-24-Nov reading: the demo is OpenMaison's standard page again (Compliance is To-dos' second view, closed with it)
        await go(g, `/projects/${BEN}/${v}`, 900)
        ok(here(g).path === `/projects/${BEN}/schedule`, `${v} still lands where her project opens (${here(g).path})`)
      }
    })

    await step('3 · the Overview: the Open to-dos card', async () => {
      /* (the standard page 2026-11-25, a deliberate change) the demo's project has its Overview again — its Open to-dos card is read as before 24 Nov */
      await go(g, `/projects/${BEN}/schedule`, 1200)
      await g.locator('[role="tablist"] a, [role="tablist"] [role="tab"]').filter({ hasText: 'Overview' }).first().click(); await g.waitForURL((u) => u.pathname === `/projects/${BEN}`, { timeout: 8000 }).catch(() => {}); await settle(g, 1800)
      const card = g.locator('[data-card="my-work"]').first()
      ok(await card.count() === 1, 'the Overview keeps its Open to-dos card')
      await calm(g, 'Germaine · Overview · Urban Home’s menu')
      await shot(g, '3-germaine-overview-1440')
      if (!(await card.count())) return
      await card.getByRole('button', { name: 'Open the to-dos' }).first().click(); await g.waitForURL(/\/tasks\?/, { timeout: 8000 }).catch(() => {}); await settle(g, 1200)
      const h = here(g)
      ok(h.path === '/tasks' && h.q.get('lead') === BENLEAD, `its head opens the place narrowed to the project (${h.path}?${h.q})`)
    })

    await step('4 · the bell: her to-dos open on the To-dos place; a Client row stays closed', async () => {
      await go(g, '/leads', 1000)
      await openBell(g)
      /* (the consistency round 2026-11-25, a deliberate change) REG-6386: the rows the menu closes fold under one line at the notices' foot — opened here */
      const fold = g.getByTestId('notifications-menu-fold')
      if (await fold.count()) { await fold.click(); await g.waitForTimeout(500) }
      const rows = await bellRows(g)
      const order = rows.find((r) => r.title === ORDER_TITLE)
      ok(!!order && !order.closed && !/not yours|off your menu/.test(order.meta), `“Order the kitchen cabinets” is open (${order ? order.meta : 'missing'})`)
      const client = rows.find((r) => /replied on T-|reported an issue|sent a message/.test(r.title))
      ok(!!client && client.closed === 'menu' && await fold.count() === 1, `a Client tab’s row stays closed — the 19 Nov rule — folded under the menu’s line (“${client?.title}”: ${client?.meta})`)   // (the consistency round 2026-11-25, a deliberate change) REG-6386: 'menu', was 'reach'
      await shot(g, '4-germaine-bell-1440')
      if (!order) return
      await pressBellRow(g, order.i)
      const h = here(g)
      ok(h.path === '/tasks' && h.q.get('open') === ORDER && await panelTitle(g) === ORDER_TITLE, `its press opens the to-do on the place (${h.path}?${h.q})`)
      /* the same page, again: a door that lands on the place while it is open is read as an arrival */
      await g.keyboard.press('Escape'); await g.waitForTimeout(500)
      /* (the sales demo 2026-12-01, a deliberate change) the soonest open to-do is Meet Benjamin — site visit now, the very one the first press opened: the second row is another Ben to-do the bell lists, read from the records */
      await openBell(g)
      const again = (await bellRows(g)).find((r) => r.title !== ORDER_TITLE && benTodo(r.title))
      const meet = again ? benTodo(again.title) : null
      if (again && meet) { await pressBellRow(g, again.i); await g.waitForTimeout(800); ok(here(g).q.get('open') === meet && await panelTitle(g) === again.title, 'from the To-dos place itself, a second row opens its to-do too') }
    })

    await step('5 · ⌘K: a to-do result opens on the To-dos place', async () => {
      await go(g, '/leads', 900)
      await g.keyboard.press('Meta+k'); await g.waitForTimeout(500)
      await g.getByRole('combobox', { name: 'Search the studio' }).fill(ORDER_TITLE.split(' ').slice(0, 2).join(' ')); await g.waitForTimeout(1400)
      const opt = g.getByRole('dialog', { name: 'Search' }).getByRole('option').filter({ hasText: ORDER_TITLE }).first()
      ok(await opt.count() === 1, 'the to-do is a result')
      await shot(g, '5-germaine-search-1440')
      if (!(await opt.count())) return
      await opt.click(); await g.waitForURL(/\/tasks\?/, { timeout: 8000 }).catch(() => {}); await settle(g, 1300)
      const h = here(g)
      ok(h.path === '/tasks' && h.q.get('open') === ORDER, `it opens on the place (${h.path}?${h.q})`)
    })
    await G.close()

    await step('6 · a new notice: with a lead’s To-dos hidden too, a to-do Dane adds on her project reaches her', async () => {
      setMenu(UH_LEAD); as(DANE)
      const { c: D, p: d } = await ctx()
      await go(d, `/projects/${BEN}/schedule`, 1500)
      await d.getByTestId('schedule-todos-new').click(); await d.waitForTimeout(400)
      await d.keyboard.type(PROBE_TITLE); await d.keyboard.press('Enter'); await d.waitForTimeout(2500)
      await D.close()
      const made = one(`select id from lead_tasks where lead_id = '${BENLEAD}' and title = '${esc(PROBE_TITLE)}'`)
      ok(!!made, 'Dane added a to-do on the project (the Schedule’s + New to-do)')
      const to = sql(`select member_id from notifications where kind = 'task_assigned' and href like '%${made}%' order by member_id`).split('\n').filter(Boolean)
      ok(to.includes(GERMAINE), `it notifies Germaine (${to.join(', ') || 'nobody'})`)
      ok(!to.includes(HUIMIN), `…not the Owners and Admins instead (${HUIMIN} has ${to.includes(HUIMIN) ? 'it' : 'none'})`)
      as(GERMAINE)
      const { c: G2, p: g2 } = await ctx()
      await go(g2, '/leads', 1000)
      await openBell(g2)
      const row = (await bellRows(g2)).find((r) => r.title.includes(PROBE_TITLE))
      ok(!!row && !row.closed, `her row is open (${row ? row.meta : 'missing'})`)
      if (row && made) { await pressBellRow(g2, row.i); const h = here(g2); ok(h.path === '/tasks' && h.q.get('open') === made && await panelTitle(g2) === PROBE_TITLE, `…and opens the to-do (${h.path}?${h.q})`) }
      /* a lead's own Overview (Kelvin Goh, New) keeps MY TASKS while its To-dos tab is closed; its head opens the place narrowed to him */
      await go(g2, `/leads/${KELVIN}`, 1500)
      ok(!/To-dos/.test(await strip(g2)), 'Kelvin Goh’s strip keeps no To-dos tab — the 19 Nov rule')
      const card = g2.locator('[data-card="my-work"]').first()
      ok(await card.count() === 1, 'his Overview keeps its Open to-dos card')
      await shot(g2, '6-germaine-lead-overview-1440')
      if (await card.count()) {
        await card.getByRole('button', { name: 'Open the to-dos' }).first().click(); await g2.waitForURL(/\/tasks\?/, { timeout: 8000 }).catch(() => {}); await settle(g2, 1200)
        ok(here(g2).path === '/tasks' && here(g2).q.get('lead') === KELVIN, `its head opens the place narrowed to him (${here(g2).path}?${here(g2).q})`)
      }
      await go(g2, `/leads/${KELVIN}/tasks`)
      ok(here(g2).path === '/tasks' && here(g2).q.get('lead') === KELVIN, `his To-dos address lands on the place (${here(g2).path}?${here(g2).q})`)
      await G2.close()
      if (made) sql(`delete from notification_outbox where notification_id in (select id from notifications where href like '%${made}%'); delete from notifications where href like '%${made}%'; delete from task_assignees where task_id = '${made}'; delete from lead_events where detail like '%${made}%'; delete from lead_tasks where id = '${made}';`)
    })

    await step('7 · Dane: nothing changes under Urban Home’s menu', async () => {
      setMenu(UH); as(DANE)
      const { c: D, p: d } = await ctx()
      await go(d, `/projects/${BEN}/tasks?open=${ORDER}`, 1500)
      ok(here(d).path === `/projects/${BEN}/tasks` && await panelTitle(d) === ORDER_TITLE, `his project’s To-dos tab opens the to-do as before (${here(d).path})`)
      ok(/To-dos/.test(await strip(d)) && /Client/.test(await strip(d)), 'his strip keeps every tab')   // (the standard page 2026-11-25, a deliberate change) back to the pre-24-Nov reading: the demo is OpenMaison's standard page again
      await go(d, `/projects/${BEN}/schedule`, 1300)
      ok(await d.locator('[data-testid="schedule-todos-more"]').first().getAttribute('href').then((h) => h === null || h.startsWith(`/projects/${BEN}/tasks`)).catch(() => true), 'his Schedule column’s “n more” opens the project’s tab')
      await calm(d, 'Dane · Schedule · Urban Home’s menu')
      await go(d, `/projects/${BEN}/files`, 1300)   // (the standard page 2026-11-25, a deliberate change) REG-6497: the strip's To-do on a tab other than the Schedule
      await d.locator('aside[aria-label="Create"]').getByRole('button', { name: 'To-do', exact: true }).first().click().catch(() => {}); await d.waitForURL((u) => u.pathname.endsWith('/tasks'), { timeout: 8000 }).catch(() => {}); await settle(d, 1200)
      ok(here(d).path === `/projects/${BEN}/tasks`, `his Create strip’s To-do opens the project’s tab, as before (${here(d).path})`)
      await go(d, '/leads', 1000); await openBell(d)
      const row = (await bellRows(d)).find((r) => r.title === ORDER_TITLE)
      if (row) { await pressBellRow(d, row.i); ok(here(d).path === `/projects/${BEN}/tasks` && here(d).q.get('open') === ORDER, `his bell row opens the project’s tab (${here(d).path}?${here(d).q})`) }
      else ok(true, '(his bell has no row for it today)')
      await D.close()
    })

    await step('8 · OpenMaison’s menu: nothing changes for Germaine', async () => {
      setMenu(null); as(GERMAINE)
      const { c: N, p: n } = await ctx()
      await go(n, `/projects/${BEN}`, 1500)
      ok(here(n).path === `/projects/${BEN}` && await n.locator('[data-card="my-work"]').count() >= 1, `the project opens on its Overview with the Open to-dos card (${here(n).path})`)   // (the standard page 2026-11-25, a deliberate change) back to the pre-24-Nov reading: the demo is OpenMaison's standard page again
      await go(n, `/projects/${BEN}/tasks`, 1300)
      ok(here(n).path === `/projects/${BEN}/tasks`, 'its To-dos tab is its own')
      await go(n, `/projects/${BEN}/files`, 1300)   // (the standard page 2026-11-25, a deliberate change) REG-6497: the strip's To-do from a tab other than the Schedule (its card is the one way there)
      await n.locator('aside[aria-label="Create"]').getByRole('button', { name: 'To-do', exact: true }).first().click().catch(() => {}); await n.waitForURL((u) => u.pathname.endsWith('/tasks'), { timeout: 8000 }).catch(() => {}); await settle(n, 1200)
      ok(here(n).path === `/projects/${BEN}/tasks`, `the Create strip’s To-do opens the project’s tab (${here(n).path})`)
      await go(n, `/projects/${BEN}/schedule`, 1300)
      const more = n.locator('[data-testid="schedule-todos-more"]').first()
      ok(await n.locator('[data-testid="schedule-todos"]').count() === 1 && (!(await more.count()) || (await more.getAttribute('href')).startsWith(`/projects/${BEN}/tasks`)), 'the Schedule’s column, its doors to the tab')
      await go(n, '/leads', 1000); await openBell(n)
      const row = (await bellRows(n)).find((r) => r.title === ORDER_TITLE)
      ok(!!row && !row.closed, 'the bell row is open')
      if (row) { await pressBellRow(n, row.i); ok(here(n).path === `/projects/${BEN}/tasks` && here(n).q.get('open') === ORDER, `…and opens on the project’s tab (${here(n).path}?${here(n).q})`) }
      await go(n, '/leads', 900)
      await n.keyboard.press('Meta+k'); await n.waitForTimeout(500)
      await n.getByRole('combobox', { name: 'Search the studio' }).fill(ORDER_TITLE.split(' ').slice(0, 2).join(' ')); await n.waitForTimeout(1400)
      const opt = n.getByRole('dialog', { name: 'Search' }).getByRole('option').filter({ hasText: ORDER_TITLE }).first()
      if (await opt.count()) { await opt.click(); await n.waitForURL(/\/projects\//, { timeout: 8000 }).catch(() => {}); await settle(n, 1200); ok(here(n).path === `/projects/${BEN}/tasks` && here(n).q.get('open') === ORDER, `⌘K opens it on the project’s tab (${here(n).path})`) }
      else ok(false, '⌘K finds the to-do')
      await N.close()
    })
  } finally {
    /* put back what was written */
    if (menu0) sql(`insert into settings (key, value, updated_at) values ('menu', '${esc(menu0)}', ${Date.now()}) on conflict(key) do update set value = excluded.value;`); else setMenu(null)
    const left = one(`select id from lead_tasks where title = '${esc(PROBE_TITLE)}'`)
    if (left) sql(`delete from notification_outbox where notification_id in (select id from notifications where href like '%${left}%'); delete from notifications where href like '%${left}%'; delete from task_assignees where task_id = '${left}'; delete from lead_events where detail like '%${left}%'; delete from lead_tasks where id = '${left}';`)
    if (you0) as(you0)
    await b.close()
    sql(`delete from notification_outbox where rowid > ${outbox0};`)
    for (const l of outboxState0.split('\n').filter(Boolean)) { const [id, status, attempts] = l.split('|'); sql(`update notification_outbox set status = '${esc(status)}', attempts = ${Number(attempts)} where id = '${esc(id)}' and (status <> '${esc(status)}' or attempts <> ${Number(attempts)});`) }
    sql(seen0.map(([id, at]) => `update lead_tasks set seen_at = ${at === '' ? 'null' : Number(at)} where id = '${esc(id)}' and coalesce(seen_at, '') <> '${esc(at)}';`).join('\n'))
    const counts1 = Object.fromEntries(COUNTS.map((t) => [t, count(t)]))
    const outboxState1 = sql(`select id || '|' || status || '|' || coalesce(attempts, 0) from notification_outbox order by id`)
    const seen1 = sql(`select id || '|' || coalesce(seen_at, '') from lead_tasks order by id`)
    ok(JSON.stringify(counts1) === JSON.stringify(counts0) && sql(`select stage, count(*) from leads group by stage order by stage`) === stages0 && outboxState1 === outboxState0 && seen1 === seen0.map((x) => x.join('|')).join('\n') && sql(`select value from settings where key = 'menu'`) === menu0,
      'the database is as found (the menu, who is signed in, the to-do and its notices, the outbox, the to-dos’ seen marks)', { counts0, counts1 })
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
