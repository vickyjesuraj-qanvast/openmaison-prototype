// The studio knobs (2026-11-27) — lane KB, To-dos: four knobs (Vicky's calls 8 · 9 · 10 · 11, "All as recommended"). Each knob unset = OpenMaison's
// standard (the 17 Nov handoff's behaviour), set = the studio's own (Urban Home Design's, To-dos round 2). The probe writes the studio's `knobs`
// settings row in the scratch db, reads each place, and puts the row back as it found it. Rules, not words:
//   8  todos.group_by         none → the To-dos place, a lead's tab and a project's open with no group heads, the due chips stand in the bar and a
//                              `?due=` landing narrows the list; due → they open grouped, the chips aside. The address carries `?group=` only off
//                              the studio's default; a member's own choice (om.todos.group.<place>) wins in both.
//   9  todos.designer_scope   all → a Designer's To-dos place opens on the same scope as `?scope=all`; mine → on `?scope=mine`'s; the Owner on All
//                              in both; a member's own pick (om.todos.scope) wins.
//  10  todos.source_control   bar → All · Leads · Projects is in the bar (task-source) and not in Filters; filters → the reverse; never both;
//                              `?source=` lands on whichever it is; a phone's bar holds it in the scope pill's sheet; no sideways scroll at 390 / 320.
//  11  todos.columns_at_rest  shown → Creator and Status are columns at rest; calm → neither; a saved layout (om.columns.*) wins in both; every
//                              to-do table fits its frame at 1440 in both values.
//  The loader's ghost draws what the page draws in both values, at 1440 and 390 (the bar's switch and chips, the table's columns, the group heads).
// Fails on the base (0565b45d) for every "unset" rule above. Leaves the DB as found.
// Usage: NODE_PATH=<worktree>/node_modules node verify-kn-kb.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-kn-kb.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : process.env.BASE || `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q, db = DB) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q, db) => sql(q, db).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1300) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})

/* the studio's knobs row — written whole, removed for "unset" */
const KNOBS0 = one(`select value from settings where key = 'knobs'`)
const HAD = one(`select count(*) from settings where key = 'knobs'`) === '1'
const setKnobs = (o) => { if (!o || !Object.keys(o).length) sql(`delete from settings where key = 'knobs'`); else sql(`insert into settings (key, value, updated_at) values ('knobs', '${JSON.stringify(o).replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`) }
const STUDIO = { 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' }
const you0 = one(`select id from members where is_you = 1`)
const OWNER = one(`select id from members where role = 'Owner' and is_active = 1 order by id limit 1`)
const DESIGNER = one(`select m.id from members m where m.role = 'Designer' and m.is_active = 1 and exists (select 1 from task_assignees a where a.member_id = m.id) order by m.id limit 1`)
const setYou = (id) => sql(`update members set is_you = (id = '${id}')`)
const LEAD = one(`select l.id from lead_tasks t join leads l on l.id = t.lead_id where l.deleted_at is null and l.id not in (select lead_id from projects) group by 1 order by count(*) desc limit 1`)
const PROJECT = one(`select p.id from projects p join lead_tasks t on t.lead_id = p.lead_id where p.deleted_at is null group by 1 order by count(*) desc limit 1`)
const snap = () => sql(`select (select count(*) || ':' || coalesce(sum(updated_at), 0) from lead_tasks) || '|' || (select count(*) from settings) || '|' || (select group_concat(id) from members where is_you = 1)`)
const MOUSE = (width, height = 1024) => ({ viewport: { width, height }, reducedMotion: 'reduce' })
const TOUCH = (width, height) => ({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
const PLACES = [['the To-dos place', '/tasks', 'studio'], ['a lead’s tab', `/leads/${LEAD}/tasks`, 'lead'], ['a project’s', `/projects/${PROJECT}/tasks`, 'project']]

/* what a to-do page shows, by its handles */
const read = (page) => page.evaluate(() => {
  const vis = (e) => !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden'
  const table = document.querySelector('[data-cols="lead-tasks"]')
  const scroller = table?.querySelector('[class*="scroller"]')
  const pill = [...document.querySelectorAll('[class*="pillWrap"] button[aria-haspopup="menu"]')].find(vis)
  return {
    heads: document.querySelectorAll('[data-testid="task-group"]').length,
    rows: document.querySelectorAll('[data-cols="lead-tasks"] [data-kb-row]').length,
    cards: document.querySelectorAll('[data-testid="task-card"]').length,
    /* (r19 2026-12-03, a deliberate change — REG-8142) the to-do chips are the needs strip's pills (`task-todo-<key>`) */
    chips: [...document.querySelectorAll('[data-testid^="task-todo-"]')].filter(vis).length,
    chipW: Math.round([...document.querySelectorAll('[data-testid^="task-todo-"]')].filter(vis)[0]?.getBoundingClientRect().width ?? 0),
    chipOn: [...document.querySelectorAll('[data-testid^="task-todo-"]')].filter((b) => b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-selected') === 'true' || b.hasAttribute('data-selected')).length,
    source: vis(document.querySelector('[data-testid="task-source"]')),
    sourceOn: document.querySelector('[data-testid="task-source"] [aria-checked="true"], [data-testid="task-source"] [aria-pressed="true"], [data-testid="task-source"] [data-selected="true"], [data-testid="task-source"] [data-selected]:not([data-selected="false"])')?.textContent?.trim() ?? null,
    cols: [...document.querySelectorAll('[data-cols="lead-tasks"] [role="columnheader"][data-col]')].filter(vis).map((c) => c.getAttribute('data-col')),
    rest: table?.getAttribute('data-rest') ?? null,
    fits: scroller ? scroller.scrollWidth <= scroller.clientWidth + 1 : null,
    over: scroller ? scroller.scrollWidth - scroller.clientWidth : null,
    scope: (pill?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    search: location.search,
  }
})
/* the Filters modal's groups (its tab keys are not in the DOM: the count of tabs is the rule — one more where the source lives there) */
const filterTabs = async (page) => {
  await page.locator('[data-kb="filters"], button[aria-label^="Filter"]').first().click(); await settle(page, 600)
  const n = await page.locator('[role="dialog"] [role="tab"]').count()
  await page.keyboard.press('Escape'); await settle(page, 400)
  return n
}
/* the route's loading ghost as first painted: the streamed HTML with its scripts removed, so the Suspense fallback stays (ghosts-same's way) */
const ghostOf = async (ctx, url, name) => {
  const pg = await ctx.newPage()
  await pg.route((u) => u.href === BASE + url, async (route) => {
    const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, '')
    await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } })
  })
  await pg.goto(BASE + url, { waitUntil: 'load' }).catch(() => {}); await pg.waitForTimeout(900)
  const g = await pg.evaluate(() => {
    const vis = (e) => !!e && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0
    const tables = [...document.querySelectorAll('[aria-hidden="true"][class*="table"]')].filter(vis)
    const head = tables.map((t) => t.firstElementChild).find((h) => h && vis(h))
    return {
      source: [...document.querySelectorAll('[class*="sourceGhost"]')].filter(vis).length,
      /* (r19 2026-12-03, a deliberate change — REG-8142) the ghost's to-do pills are the strip's bones after its Approvals bone */
      chips: [...document.querySelectorAll('[data-ghost-strip] > *')].filter(vis).slice(1).length,
      cols: head ? [...head.children].filter((c) => vis(c) && c.firstElementChild).length : 0,
      inside: head ? [...head.children].filter((c) => vis(c) && c.firstElementChild).every((c) => c.firstElementChild.getBoundingClientRect().right <= head.getBoundingClientRect().right + 1) : false,
      chipW: Math.round([...document.querySelectorAll('[data-ghost-strip] > *')].filter(vis)[1]?.getBoundingClientRect().width ?? 0),
    }
  })
  if (name) await shot(pg, name)
  await pg.close()
  return g
}

;(async () => {
  const before = snap()
  const browser = await chromium.launch()
  const fresh = async (o = MOUSE(1440)) => { const c = await browser.newContext(o); const p = await c.newPage(); p.setDefaultTimeout(12000); return { c, p } }
  const seen = { unset: {}, set: {} }
  try {
    setYou(OWNER)
    for (const [tag, knobs] of [['unset', null], ['set', STUDIO]]) {
      setKnobs(knobs)
      const std = tag === 'unset'
      const who = std ? 'the standard (no knob)' : 'the studio’s knobs set'
      await step(`${who} · the Owner at 1440: the three places`, async () => {
        const { c, p } = await fresh()
        for (const [name, url, key] of PLACES) {
          await go(p, url)
          const s = await read(p); seen[tag][key] = s
          ok(s.rows > 0, `${name}: the list draws (${s.rows} rows)`)
          ok(std ? s.heads === 0 : s.heads > 0, `${name}: ${std ? 'opens not grouped — no group heads' : 'opens grouped — its heads'} (${s.heads})`)
          ok(!/[?&]group=/.test(s.search), `${name}: the studio’s default leaves no group in the address (${s.search || '—'})`)
          /* a project's narrower frame holds Status at 1440 and Creator from a wider window (the band rule: the table fits before it shows more) */
          ok(s.cols.includes('status') === std && (key === 'project' || s.cols.includes('creator') === std), `${name}: ${key === 'project' ? 'Status' : 'Creator and Status'} ${std ? 'on the table at rest' : 'rest in Column settings'} (${s.cols.join(' · ')})`)
          ok(s.rest === (std ? 'shown' : 'calm'), `${name}: the table says its rest (${s.rest})`)
          ok(s.fits === true, `${name}: the table fits its frame at 1440 with its default columns (over by ${s.over})`)
          if (key === 'studio') {
            ok(std ? s.chips > 0 : s.chips === 0, `${name}: the due chips ${std ? 'stand in the bar' : 'step aside'} (${s.chips})`)
            ok(s.source === std, `${name}: All · Leads · Projects ${std ? 'is in the bar' : 'is not in the bar'}`)
          }
          await shot(p, `kn-kb-${tag}-1440-${key}`)
        }
        /* a wide desk (1720): a project's table has the room for Creator too — only where the studio shows it */
        { const w = await browser.newContext(MOUSE(1720, 1024)); const pw = await w.newPage(); await go(pw, PLACES[2][1]); const ws = await read(pw)
          ok(ws.cols.includes('creator') === std && ws.cols.includes('status') === std && ws.fits === true, `a project’s at 1720: Creator and Status ${std ? 'on the table' : 'resting'}, the table fitting (${ws.cols.join(' · ')})`); await w.close() }
        /* 1280: every to-do table still fits its frame */
        { const w = await browser.newContext(MOUSE(1280, 900)); const pw = await w.newPage()
          for (const [name, url] of PLACES) { await go(pw, url); const ws = await read(pw); ok(ws.fits === true, `1280 · ${name}: the table fits its frame (over by ${ws.over}; ${ws.cols.join(' · ')})`) }
          await w.close() }
        /* where the source lives: Filters has one more group when it is there */
        await go(p, '/tasks')
        seen[tag].tabs = await filterTabs(p)
        /* ?source= lands on whichever it is, and narrows */
        const all = seen[tag].studio.rows
        await go(p, '/tasks?source=projects')
        const src = await read(p)
        ok(src.rows > 0 && src.rows < all, `?source=projects narrows the list (${src.rows} of ${all})`)
        ok(src.source === std, `…and lands ${std ? 'on the bar’s control' : 'in Filters, not the bar'}`)
        const badge = await p.locator('[data-kb="filters"], button[aria-label^="Filter"]').first().evaluate((b) => /\d/.test(b.getAttribute('aria-label') ?? '') || /\d/.test(b.textContent ?? '') || /\d/.test(b.parentElement?.textContent ?? ''))
        ok(badge === !std, `the Filters badge counts it only where it lives in Filters (${badge})`)
        /* ?due= landing */
        await go(p, '/tasks?due=overdue')
        const due = await read(p)
        const overdue = await p.evaluate(() => document.querySelectorAll('[data-cols="lead-tasks"] [data-kb-row]').length)
        if (std) ok(due.heads === 0 && due.chips > 0 && overdue > 0 && overdue < all, `?due=overdue narrows the flat list, its chip standing (${overdue} of ${all}, ${due.chips} chips)`)
        else ok(due.heads > 0, `?due=overdue lands on the grouped list (${due.heads} heads)`)
        /* a member's own grouping wins, and is remembered; the address says it only off the default */
        await go(p, '/tasks')
        await p.locator('[data-testid="todo-group"] button').first().click(); await settle(p, 400)
        const other = std ? 'due' : 'none'
        await p.locator(`[data-testid="todo-group-${other}"]`).click(); await settle(p, 700)
        const chose = await read(p)
        ok(std ? chose.heads > 0 : chose.heads === 0, `a member’s own grouping (${other}) takes the list (${chose.heads} heads)`)
        ok(new RegExp(`[?&]group=${other}`).test(chose.search), `…and the address says it, off the studio’s default (${chose.search})`)
        await go(p, '/tasks')
        const back = await read(p)
        ok(std ? back.heads > 0 : back.heads === 0, `…and it is remembered over the knob on the next visit (${back.heads} heads)`)
        await p.locator('[data-testid="todo-group"] button').first().click(); await settle(p, 400)
        await p.locator(`[data-testid="todo-group-${std ? 'none' : 'due'}"]`).click(); await settle(p, 700)
        ok(!/[?&]group=/.test((await read(p)).search), 'back on the studio’s default the address lets the word go')
        await c.close()
        /* a saved column layout wins over the knob */
        const { c: c2, p: p2 } = await fresh()
        await go(p2, '/tasks')
        const flipped = seen[tag].studio.cols.filter((k) => k !== 'sel')
        const layout = ['title', 'lead', 'assignees', 'creator', 'due', 'status', 'tags'].map((key) => ({ key, visible: key === 'creator' || key === 'status' ? !std : flipped.includes(key), pinned: false }))
        await p2.evaluate((l) => localStorage.setItem('om.columns.studio-tasks', JSON.stringify(l)), layout)
        await go(p2, '/tasks')
        const saved = await read(p2)
        ok(saved.cols.includes('creator') === !std && saved.cols.includes('status') === !std, `a member’s saved columns win over the knob (${saved.cols.join(' · ')})`)
        await c2.close()
      })

      await step(`${who} · a Designer’s opening scope, the Owner’s, a member’s own pick`, async () => {
        const { c, p } = await fresh()
        await go(p, '/tasks'); const ownerOpens = (await read(p)).scope
        await go(p, '/tasks?scope=all'); const ownerAll = (await read(p)).scope
        ok(!!ownerOpens && ownerOpens === ownerAll, `the Owner opens on All (${ownerOpens})`)
        await c.close()
        setYou(DESIGNER)
        const { c: c2, p: p2 } = await fresh()
        await go(p2, '/tasks?scope=all'); const all = (await read(p2)).scope
        await go(p2, '/tasks?scope=mine'); const mine = (await read(p2)).scope
        const d = await browser.newContext(MOUSE(1440)); const pd = await d.newPage()
        await go(pd, '/tasks'); const opens = (await read(pd)).scope
        ok(all !== mine && !!opens, `a Designer’s All and Mine read differently (${all} | ${mine})`)
        ok(opens === (std ? all : mine), `a Designer opens on ${std ? 'All, as every role' : 'their own to-dos'} (${opens})`)
        const dot = await pd.locator('[class*="pillWrap"] button[aria-haspopup="menu"]').first().evaluate((b) => b.hasAttribute('data-scoped') || !!b.querySelector('[class*="dot"], [data-applied]') || b.getAttribute('data-applied') !== null)
        ok(dot === false, `…with no applied dot on the studio’s default (${dot})`)
        await shot(pd, `kn-kb-${tag}-1440-designer`)
        /* the member's own pick wins over the knob */
        await pd.evaluate((v) => localStorage.setItem('om.todos.scope', v), std ? 'mine' : 'all')
        await go(pd, '/tasks'); const own = (await read(pd)).scope
        ok(own === (std ? mine : all), `a member’s own pick (om.todos.scope) wins over the knob (${own})`)
        await d.close(); await c2.close()
        setYou(OWNER)
      })

      await step(`${who} · the ghost draws what the page draws — 1440 and 390`, async () => {
        const c = await browser.newContext(MOUSE(1440))
        const g = await ghostOf(c, '/tasks', `kn-kb-${tag}-1440-ghost`); seen[tag].ghost = g
        ok(g.cols === seen[tag].studio.cols.length - 1, `1440 ghost: a head for each of the page’s columns (${g.cols} · the page’s ${seen[tag].studio.cols.length} less the tick box)`)
        ok(g.inside, '1440 ghost: every column inside the frame')
        if (std) ok(Math.abs(g.chipW - seen[tag].studio.chipW) <= 8, `1440 ghost: the chips at the page’s width — counts where the bar folds them (${g.chipW} · ${seen[tag].studio.chipW})`)
        ok((g.source > 0) === std, `1440 ghost: the bar’s switch ${std ? 'drawn' : 'not drawn'} (${g.source})`)
        ok((g.chips > 0) === std, `1440 ghost: the due chips ${std ? 'drawn' : 'aside'} (${g.chips})`)
        await c.close()
        const m = await browser.newContext(TOUCH(390, 844)); const pm = await m.newPage()
        await go(pm, '/tasks', 1500)
        const page = await read(pm); seen[tag].phone = page
        const gm = await ghostOf(m, '/tasks', `kn-kb-${tag}-390-ghost`)
        ok(page.cards > 0 && !page.sideways, `390: the cards draw, no sideways scroll (${page.cards})`)
        ok(page.source === false, '390: the bar holds no switch (one row)')
        ok((page.chips > 0) === std, `390: the due chips ${std ? 'stand' : 'step aside'} (${page.chips})`)
        ok((gm.chips > 0) === (page.chips > 0) && gm.source === 0, `390 ghost: chips as the page (${gm.chips} · ${page.chips}), no switch`)
        /* a phone: whose to-dos is the scope pill's second group where the studio keeps it in the bar */
        await pm.locator('[class*="pillWrap"] button[aria-haspopup="menu"]').first().tap(); await settle(pm, 600)
        const inSheet = await pm.locator('[data-testid="task-source-menu"]').count()
        ok((inSheet > 0) === std, `390: the scope pill’s sheet ${std ? 'holds Leads · Projects' : 'holds scopes only'} (${inSheet})`)
        await shot(pm, `kn-kb-${tag}-390-scope-sheet`)
        await m.close()
        const n = await browser.newContext(TOUCH(320, 640)); const pn = await n.newPage()
        await go(pn, '/tasks', 1500)
        ok(!(await read(pn)).sideways, '320: no sideways scroll')
        await shot(pn, `kn-kb-${tag}-320`)
        await n.close()
      })

      await step(`${who} · the other widths: the bar fits, nothing scrolls the page sideways`, async () => {
        for (const [w, o] of [['1280', MOUSE(1280, 900)], ['1024 sideways', TOUCH(1024, 768)], ['768 upright', TOUCH(768, 1024)], ['844×390', TOUCH(844, 390)]]) {
          const c = await browser.newContext(o); const p = await c.newPage()
          await go(p, '/tasks', 1500)
          const s = await read(p)
          const bar = await p.evaluate(() => { const b = document.querySelector('[class*="scopeWrap"]'); return b ? b.scrollWidth <= b.clientWidth + 1 || getComputedStyle(b).display === 'contents' : true })
          ok(!s.sideways && bar, `${w}: the page and the bar hold (${s.sideways ? 'sideways' : 'ok'} · ${bar ? 'bar fits' : 'bar overflows'})`)
          if (!std || w === '768 upright') ok(s.source === false, `${w}: no switch in the bar${std ? ' — held upright it is in the scope pill' : ''}`)
          /* (r19 2026-12-03, a deliberate change — REG-8142) the to-do chips left the bar for the strip, so at 1280 the bar holds the switch too */
          else if (w !== '844×390') ok(s.source === true, `${w}: the switch stands in the bar (r19 2026-12-03, a deliberate change)`)
          if (std && w === '1280') { const g = await ghostOf(c, '/tasks'); ok(g.source === 1 && g.inside, `1280 ghost: the switch slot as the page, the columns inside the frame (${g.source}) (r19 2026-12-03, a deliberate change)`) }
          await shot(p, `kn-kb-${tag}-${w.replace(/[^0-9a-z]+/g, '-')}`)
          await c.close()
        }
      })
    }

    await step('the two values, side by side', async () => {
      ok(seen.set.tabs === seen.unset.tabs + 1, `Filters holds the source group only where the studio keeps it there (${seen.unset.tabs} tabs · ${seen.set.tabs})`)
      ok(seen.unset.lead.cols.length === seen.set.lead.cols.length + 2, `a lead’s tab: the standard’s table has two more columns at rest (${seen.unset.lead.cols.length} · ${seen.set.lead.cols.length})`)
    })
  } finally {
    if (HAD) sql(`insert into settings (key, value, updated_at) values ('knobs', '${KNOBS0.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); else setKnobs(null)
    if (you0) setYou(you0)
    await browser.close()
  }
  const after = snap()
  ok(HAD ? one(`select value from settings where key = 'knobs'`) === KNOBS0 : one(`select count(*) from settings where key = 'knobs'`) === '0', 'the knobs row is as found')
  ok(HAD || before === after, 'the DB is as found', `${before} → ${after}`)
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
