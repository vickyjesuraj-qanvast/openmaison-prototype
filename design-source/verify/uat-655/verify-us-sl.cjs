// The simplify pass 2026-11-02 — package SL, Leads: a list that fits the screen (Urban Home's L-1 "I see so many things. Please simplify." · G-2;
// his pick on the simplify proposal, Q2 "i agree with your recommendations"). Each rule of .claude/calm-build/uq/brief8.md §2 SL, asserted as the rule:
//  1 · a new browser's desk opens on six columns — Lead name · Stage · Tasks · Members · Last contact · Budget (S$) — in that order; Column settings
//      lists Source · Property type · Created right after them, off, then In stage · Address · District · Next follow-up, off; one switch brings a
//      column back; at 1440 the six fit with no sideways scroll; a browser that saved its own set (`om.columns.leads`) keeps it, untouched.
//  2 · "+ Add task" on a lead with no task: with a mouse it is out of sight at rest (opacity 0 — never display: none, its label kept, still pressed),
//      shows on the row under the pointer, on the row holding focus (Tab) and while its popover is open; a finger keeps it on every row (768 and
//      1024 touch with the tablet's Tasks column on, the phone's cards).
//  3 · unchanged: the touch tablet's own set and Column settings order (om.columns.leads.tablet), the phone's cards, the kanban (its Add task at
//      rest), the stage menu, Assign, the selection's bulk bar.
//  4 · Export › Columns › As the list shows writes the six (the Name column carries the phone, Tasks the open count); Everything is unchanged.
//  5 · the ghost draws the six: its head columns stand where the page's land at 1440, the old eight's 1410 gone.
// Run against `next start` on a scratch copy of the base — never local.db. It writes nothing but a lead's `seen_at` if a press lands on an unseen
// row, and puts every `seen_at` back in `finally`.
// Usage: BASE=http://localhost:3913 NODE_PATH=<repo>/node_modules node verify-us-sl.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'us-sl')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3913'
const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', DB, q]).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, got) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, got !== undefined ? `— got ${typeof got === 'string' ? got : JSON.stringify(got)}` : '') } }
const settle = (p, ms = 500) => p.waitForTimeout(ms)
const pick = async (page, field, option) => { await field.click(); await settle(page, 300); await page.getByRole('option', { name: option, exact: true }).last().click(); await settle(page, 300) }

const SIX = ['name', 'stage', 'tasks', 'assignees', 'lastContact', 'budget']
// (the menu 2026-11-19, a deliberate change) REG-5478: the column is called To-dos
const SETTINGS_ORDER = ['Lead name', 'Stage', 'To-dos', 'Members', 'Last contact', 'Budget (S$)', 'Source', 'Property type', 'Created', 'In stage', 'Address', 'District', 'Next follow-up']
const TABLET_SET = ['name', 'stage', 'lastContact', 'nextFollowUp']   // (the sales demo 2026-12-01, a deliberate change) A1-17: Members rests on a touch tablet's first screen (was the fifth); one tick in Column settings brings it back
const TABLET_ORDER = ['Lead name', 'Stage', 'Last contact', 'Next follow-up', 'Members', 'In stage', 'To-dos', 'Source', 'Budget (S$)', 'Property type', 'Created', 'Address', 'District']
/* the old desk set as the mock drew it — what a browser that saved its columns before this pass holds */
const OLD = ['name', 'stage', 'inStage', 'tasks', 'assignees', 'source', 'budget', 'propertyType', 'created', 'address', 'lastContact', 'district', 'nextFollowUp']
const OLD_SHOWN = ['name', 'stage', 'tasks', 'assignees', 'source', 'budget', 'propertyType', 'created']

const TABLE = '[role="table"][aria-label="Leads"]'
const heads = (p) => p.locator(`${TABLE} [role="columnheader"]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-col')))
const opacityOf = (loc) => loc.evaluate((el) => Number(getComputedStyle(el).opacity))
const go = async (p, url, ms = 1400) => { await p.goto(`${BASE}${url}`, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, ms) }
const away = async (p) => { await p.mouse.move(720, 12); await settle(p, 450) }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const seen0 = sql(`select id || '|' || coalesce(seen_at, 'null') from leads`).split('\n').filter(Boolean)
  const counts0 = { logs: sql(`select count(*) from stage_logs`), tasks: sql(`select count(*) from lead_tasks`), stages: sql(`select group_concat(stage) from (select stage from leads order by id)`) }
  try {
    /* ── 1 · six columns, Column settings, the fit, a saved set kept ─────────────────────────────────────────────────────────────────── */
    console.log('1 · a new browser opens on six columns; a saved set is kept')
    const D = await b.newContext({ viewport: { width: 1440, height: 1024 }, acceptDownloads: true })
    const d = await D.newPage(); d.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
    await go(d, '/leads?view=table')
    await d.evaluate(() => { localStorage.removeItem('om.columns.leads'); localStorage.removeItem('om.columns.leads.tablet') })
    await go(d, '/leads?view=table')
    ok(JSON.stringify(await heads(d)) === JSON.stringify(SIX), 'a new browser: Lead name · Stage · Tasks · Members · Last contact · Budget (S$), in that order', (await heads(d)).join(' · '))
    const fit = await d.locator(TABLE).evaluate((t) => { const s = t.parentElement; return { over: s.scrollWidth - s.clientWidth, doc: document.documentElement.scrollWidth - innerWidth, right: Math.round(t.getBoundingClientRect().right), box: Math.round(s.getBoundingClientRect().right) } })
    ok(fit.over <= 0 && fit.doc <= 0, `at 1440 the six fit — no sideways scroll in the table (${fit.over}px) or the page (${fit.doc}px)`, fit)
    const lastRight = await d.locator(`${TABLE} [role="columnheader"]`).last().evaluate((h) => Math.round(h.getBoundingClientRect().right))
    ok(lastRight <= fit.box, `Budget (S$), the last of the six, ends inside the table (${lastRight} ≤ ${fit.box})`)
    /* Last contact answers in its own format — the day and time, then how and what came of it — or "No contact yet" */
    const lcIdx = SIX.indexOf('lastContact')
    const lcCells = await d.locator(`${TABLE} [role="row"][data-kb-id]`).evaluateAll((rows, i) => rows.map((r) => r.querySelectorAll('[role="cell"]')[i]?.innerText.trim() ?? ''), lcIdx)
    /* (the calm Leads listing 2026-11-21, a deliberate change) REG-5668: at a desk the day and time as people say them — "Mon 16 Nov · 11:30 AM",
       "Today · …", "Yesterday · …" — where they read "16 Nov ’26・11:30 AM" */
    ok(lcCells.length > 0 && lcCells.every((t) => /^(Today|Yesterday|(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} \w{3}( ’\d\d)?) · \d{1,2}:\d{2} [AP]M/.test(t) || t === 'No contact yet'), 'every Last contact cell reads its day and time (then channel · outcome) or "No contact yet"', lcCells.slice(0, 4))
    const dateWhole = await d.locator(`${TABLE} [role="row"][data-kb-id]`).evaluateAll((rows, i) => rows.every((r) => { const c = r.querySelectorAll('[role="cell"]')[i]; const first = c?.querySelector('span span') ?? c?.querySelector('span'); return !first || first.scrollWidth <= first.clientWidth + 1 }), lcIdx)
    ok(dateWhole, 'Last contact’s day and time stand whole at 1440 (never cut by the narrower floor)')
    await away(d); await d.screenshot({ path: path.join(dir, '1-six-1440.png') })

    // Column settings: the order, the switches, one switch away
    await d.getByRole('button', { name: 'Column settings' }).first().click(); await settle(d, 600)
    const drawer = d.getByRole('dialog', { name: 'Column settings' })
    const labels = (await drawer.locator('li').evaluateAll((lis) => lis.map((li) => li.querySelector('[class*="label"]')?.textContent?.trim() ?? ''))).filter(Boolean)
    ok(JSON.stringify(labels) === JSON.stringify(SETTINGS_ORDER), 'Column settings lists the six, then Source · Property type · Created, then In stage · Address · District · Next follow-up', labels.join(' · '))
    const on = async (label) => drawer.locator(`[aria-label="Show ${label} column"]`).first().evaluate((el) => { const i = el.matches('input') ? el : el.querySelector('input'); return i ? i.checked : el.getAttribute('aria-checked') === 'true' })
    const states = {}
    for (const l of SETTINGS_ORDER.slice(1)) states[l] = await on(l)
    ok(['Stage', 'To-dos', 'Members', 'Last contact', 'Budget (S$)'].every((l) => states[l]) && ['Source', 'Property type', 'Created', 'In stage', 'Address', 'District', 'Next follow-up'].every((l) => !states[l]), 'the six are on, the other seven off', states)
    await d.locator('label').filter({ has: d.locator('[aria-label="Show Source column"]') }).first().click().catch(async () => { await drawer.locator('[aria-label="Show Source column"]').first().click({ force: true }) })
    await settle(d, 600)
    ok((await heads(d)).includes('source'), 'one switch brings Source back to the table, at once (REG-464)', (await heads(d)).join(' · '))
    await d.screenshot({ path: path.join(dir, '1-column-settings-1440.png') })
    await drawer.getByRole('button', { name: 'Reset to default' }).click(); await settle(d, 600)
    ok(JSON.stringify(await heads(d)) === JSON.stringify(SIX), 'Reset to default comes back to the six', (await heads(d)).join(' · '))
    await drawer.getByRole('button', { name: 'Done' }).click(); await settle(d, 400)
    await d.evaluate(() => localStorage.removeItem('om.columns.leads'))

    // a browser that saved the old eight keeps them, in their order; its stored value is never rewritten
    const oldSet = JSON.stringify(OLD.map((k) => ({ key: k, visible: OLD_SHOWN.includes(k), pinned: k === 'name' })))
    await d.evaluate((v) => localStorage.setItem('om.columns.leads', v), oldSet)
    await go(d, '/leads?view=table')
    ok(JSON.stringify(await heads(d)) === JSON.stringify(OLD_SHOWN), 'a browser that saved the mock’s eight keeps them, in its order', (await heads(d)).join(' · '))
    ok(await d.evaluate(() => localStorage.getItem('om.columns.leads')) === oldSet, '…and its om.columns.leads is untouched')
    // a set of its own (Source on, Last contact off, Budget before Stage) stays its own
    const mine = [['name', true], ['budget', true], ['stage', true], ['source', true], ['lastContact', false], ['tasks', false], ['assignees', true]]
    const mineSet = JSON.stringify(mine.map(([k, v]) => ({ key: k, visible: v, pinned: k === 'name' })))
    await d.evaluate((v) => localStorage.setItem('om.columns.leads', v), mineSet)
    await go(d, '/leads?view=table')
    ok(JSON.stringify(await heads(d)) === JSON.stringify(['name', 'budget', 'stage', 'source', 'assignees']), 'a member’s own set — Budget before Stage, Source on, Last contact and Tasks off — stays theirs', (await heads(d)).join(' · '))
    ok(await d.evaluate(() => localStorage.getItem('om.columns.leads')) === mineSet, '…its stored value untouched')
    await d.evaluate(() => localStorage.removeItem('om.columns.leads'))

    /* ── 4 · Export follows what is shown ───────────────────────────────────────────────────────────────────────────────────────────── */
    console.log('4 · Export › As the list shows writes the six; Everything is unchanged')
    await go(d, '/leads?view=table')
    const exportWith = async (set) => {
      await d.getByRole('button', { name: 'More options' }).first().click(); await settle(d, 300)
      await d.getByRole('menuitem', { name: 'Export all…' }).click(); await settle(d, 600)
      const ed = d.locator('[role="dialog"]').filter({ hasText: 'Export leads' }).last() /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      await pick(d, ed.getByLabel('Columns'), set)
      await pick(d, ed.getByLabel('Choose file format'), 'CSV')
      const [dl] = await Promise.all([d.waitForEvent('download', { timeout: 15000 }), ed.getByRole('button', { name: 'Export', exact: true }).click()])
      await settle(d, 600)
      return fs.readFileSync(await dl.path(), 'utf8').replace(/^﻿/, '').split(/\r?\n/)[0]
    }
    const shownHead = await exportWith('As the list shows')
    ok(shownHead === 'Lead name,Phone,Stage,Open to-dos,Members,Last contact,Budget (S$)' /* (the menu 2026-11-19, a deliberate change) REG-5473 */, 'As the list shows: Lead name · Phone · Stage · Open to-dos · Members · Last contact · Budget (S$)', shownHead)
    const allHead = await exportWith('Everything')
    ok(['Lead name', 'Phone', 'Source', 'Property type', 'Created', 'Last contact', 'Budget (S$)'].every((h) => allHead.split(',').includes(h)), 'Everything still writes every column (Source · Property type · Created among them)', allHead.slice(0, 120))

    /* ── 2 · "+ Add a to-do" at a desk ──────────────────────────────────────────────────────────────────────────────────────────────── */
    /* (the menu 2026-11-19, a deliberate change) REG-5478 — Vicky: "instead of empty add keep the button 'Add a To-do'": the link is in sight at
       rest on every task-less row (the simplify pass's hover-only rule, REG-4581, reversed); the pointer, the focus and the popover change nothing */
    /* (the calm Leads listing 2026-11-21, a deliberate change) REG-5666: with a mouse the cell rests on the listing's blank "—" and "+ Add a to-do"
       takes its place on the row under the pointer, the row holding focus (a Tab onto it) and while its popover is open — never an empty cell */
    console.log('2 · "+ Add a to-do": the blank "—" at rest on every task-less row; the pointer, the focus and the popover show the link')
    await go(d, '/leads?view=table')
    const rowSel = `${TABLE} [role="row"][data-kb-id]:not([data-highlight]):has(button[aria-label^="New to-do for"])`   // (the consistency round 2026-11-25, a deliberate change)
    const rows = d.locator(rowSel)
    ok(await rows.count() >= 2, `the base has task-less leads already seen (${await rows.count()})`)
    const row = rows.nth(1)
    const add = row.locator('button[aria-label^="New to-do for"]')   // (the consistency round 2026-11-25, a deliberate change)
    const name = (await add.getAttribute('aria-label')).replace('New to-do for ', '')   // (the consistency round 2026-11-25, a deliberate change)
    await row.evaluate((r) => r.scrollIntoView({ block: 'center' })); await away(d)
    const rest = await add.evaluate((el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return { o: Number(cs.opacity), display: cs.display, pe: cs.pointerEvents, w: r.width, h: r.height, text: el.textContent.trim() } })
    ok(rest.o === 0, `at rest with a mouse it waits, out of sight (opacity ${rest.o})`)   // (the calm Leads listing 2026-11-21, a deliberate change) REG-5666
    const blankOf = (r) => r.getByTestId('lead-task-blank').evaluate((el) => ({ o: Number(getComputedStyle(el).opacity), t: el.textContent }))
    ok(JSON.stringify(await blankOf(row)) === JSON.stringify({ o: 1, t: '—' }), 'the cell rests on the listing\'s blank "—" — never empty')   // (the calm Leads listing 2026-11-21, a deliberate change) REG-5666
    ok(rest.display !== 'none' && rest.w > 0 && rest.h > 0 && rest.pe !== 'none', 'in the layout, its box kept, pressable', rest)
    ok(await d.getByRole('button', { name: `New to-do for ${name}`, exact: true }).count() === 1 && rest.text === 'addNew to-do', 'its label and words ("New to-do for {name}" · "New to-do")', rest.text)   // (the consistency round 2026-11-25, a deliberate change)
    ok(await d.locator(`${TABLE} button[aria-label^="New to-do for"]`).evaluateAll((els) => els.every((e) => Number(getComputedStyle(e).opacity) === 0 && Number(getComputedStyle(e.parentElement.querySelector('[data-testid="lead-task-blank"]')).opacity) === 1)), 'every task-less row rests on "—" — no cell reads empty')   // (the calm Leads listing 2026-11-21, a deliberate change) REG-5666
    await d.screenshot({ path: path.join(dir, '2-rest-1440.png') })
    await row.locator('[role="cell"]').nth(2).hover(); await settle(d, 450)
    ok(await opacityOf(add) === 1, 'the row under the pointer shows it')
    await away(d)
    ok(await opacityOf(add) === 0, 'the pointer gone, it waits again (the blank back)')   // (the calm Leads listing 2026-11-21, a deliberate change) REG-5666
    // keyboard: Tab reaches the link itself
    const prev = d.locator(`${TABLE} [role="row"][data-kb-id]`).nth(await row.evaluate((r) => [...r.parentElement.querySelectorAll('[role="row"][data-kb-id]')].indexOf(r)) - 1)
    await prev.locator('button[aria-label^="More actions for"]').focus()
    let reached = false
    for (let i = 0; i < 9 && !reached; i++) { await d.keyboard.press('Tab'); reached = await add.evaluate((el) => document.activeElement === el) }
    await d.waitForTimeout(450)   // (the calm Leads listing 2026-11-21, a deliberate change) REG-5666: it fades in from its resting blank (--motion-hover)
    ok(reached && await opacityOf(add) === 1, 'Tab reaches "+ Add a to-do" itself, in sight')
    await d.evaluate(() => document.activeElement?.blur()); await settle(d, 300)
    // the popover: open from the link
    await add.click(); await settle(d, 700)
    const pop = d.getByRole('dialog', { name: `To-dos for ${name}` })
    ok(await pop.isVisible(), 'pressed, it opens the to-dos popover (as today)')
    ok(await add.getAttribute('aria-expanded') === 'true', '…and says so (aria-expanded)')
    await d.screenshot({ path: path.join(dir, '2-popover-1440.png') })
    await pop.getByRole('button', { name: 'Close', exact: true }).first().click(); await settle(d, 600)
    await d.evaluate(() => document.activeElement?.blur()); await away(d)
    ok(await pop.count() === 0 && await opacityOf(add) === 0 && await add.getAttribute('aria-expanded') === 'false', 'closed, it waits again')   // (the calm Leads listing 2026-11-21, a deliberate change) REG-5666

    /* ── 3 · unchanged at a desk: stage menu, Assign, selection, the kanban ──────────────────────────────────────────────────────────── */
    console.log('3 · unchanged: the stage menu, Assign, the selection, the kanban')
    await row.locator('[data-kb="move-stage"]').click(); await settle(d, 500)
    ok(await d.getByRole('menu').count() >= 1, 'the stage menu opens from its cell')
    await d.keyboard.press('Escape'); await settle(d, 400)
    await row.getByRole('button', { name: /^Assign members to/ }).click(); await settle(d, 500)
    ok(await d.getByRole('dialog', { name: 'Assign members' }).count() === 1, 'Assign opens its popover')
    await d.keyboard.press('Escape'); await settle(d, 400)
    await row.getByRole('checkbox', { name: /^Select / }).click({ force: true }); await settle(d, 400)
    ok(await d.locator('[role="toolbar"][aria-label="1 selected"]').count() === 1, 'a ticked row raises the bulk bar')
    await row.getByRole('checkbox', { name: /^Select / }).click({ force: true }); await settle(d, 400)
    await go(d, '/leads?view=kanban')
    const kAdd = d.locator('button[aria-label^="New to-do for"]').first()   // (the consistency round 2026-11-25, a deliberate change) the Kanban card says it too
    /* (r19 2026-12-03, a deliberate change — REG-8145: a board card's tools rest) with a mouse "+ New to-do" waits for the pointer; under it, it shows */
    await d.mouse.move(2, 2); await settle(d, 300)
    const restOp = await opacityOf(kAdd)
    await kAdd.locator('xpath=ancestor::*[@data-lead-card or @data-kb-row or contains(@class, "card")][1]').hover().catch(() => {}); await settle(d, 300)
    ok(await kAdd.count() === 1 && restOp === 0 && await opacityOf(kAdd) === 1, 'the kanban card\'s "+ New to-do" rests with a mouse and shows under the pointer (r19 2026-12-03, a deliberate change)', `${restOp} → ${await opacityOf(kAdd)}`)
    await d.screenshot({ path: path.join(dir, '3-kanban-1440.png') })
    await go(d, '/leads?view=table')

    /* ── 5 · the ghost draws the six, where the page lands ──────────────────────────────────────────────────────────────────────────── */
    console.log('5 · the ghost: six columns where the page’s land')
    const pageCols = await d.locator(`${TABLE} [role="columnheader"]`).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)))
    const G = await b.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' }); const g = await G.newPage()
    const url = `${BASE}/leads?view=table`
    await g.route((u) => u.href === url, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
    await g.goto(url, { waitUntil: 'load' }).catch(() => {}); await settle(g, 900)
    const ghost = await g.evaluate(() => {
      const sheet = document.querySelector('[aria-label="Loading leads"]'); if (!sheet) return null
      const desk = [...sheet.querySelectorAll('[data-min]')].find((t) => getComputedStyle(t.parentElement).display !== 'none')
      const head = desk?.firstElementChild
      const cols = head ? [...head.children].filter((c) => c.getBoundingClientRect().width > 0) : []
      return { min: desk?.getAttribute('data-min'), lefts: cols.map((c) => Math.round(c.getBoundingClientRect().left)), widths: cols.map((c) => Math.round(c.getBoundingClientRect().width)) }
    })
    await g.screenshot({ path: path.join(dir, '5-ghost-1440.png') }); await G.close()
    ok(!!ghost && ghost.min === '1313' && ghost.lefts.length === 7, 'the ghost’s desk table: six columns and the actions band (the old eight’s 1410 gone)', ghost)
    ok(!!ghost && pageCols.every((x, i) => Math.abs(x - (ghost.lefts[i] ?? -99)) <= 2), 'each ghost column starts where the page’s does (±2px)', { page: pageCols, ghost: ghost?.lefts })
    await D.close()

    /* ── 2 · 3 · a finger: the touch tablet and the phone ───────────────────────────────────────────────────────────────────────────── */
    console.log('2 · 3 · a finger keeps "+ Add task" on every row; the tablet\'s set and the phone\'s cards are unchanged')
    for (const [w, h] of [[768, 1024], [1024, 768]]) {
      const T = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
      const t = await T.newPage(); t.on('pageerror', (e) => errors.push(`${w} touch: ${e.message}`))
      await go(t, '/leads?view=table')
      await t.evaluate(() => { localStorage.removeItem('om.columns.leads.tablet'); localStorage.removeItem('om.columns.leads') })
      await go(t, '/leads?view=table')
      // (the sales demo leftovers 2026-12-03, a deliberate change) REG-7951: a touch window up to 820 wide also rests Next follow-up; the 1024 held sideways keeps all four
      const want = w <= 820 ? TABLET_SET.filter((k) => k !== 'nextFollowUp') : TABLET_SET
      ok(JSON.stringify(await heads(t)) === JSON.stringify(want), `${w} touch: the tablet's own set — ${w <= 820 ? 'Name · Stage · Last contact (Next follow-up rests, REG-7951)' : 'Name · Stage · Last contact · Next follow-up'} (Members rests, A1-17)`, (await heads(t)).join(' · '))
      if (w === 768) {
        await t.getByRole('button', { name: 'Column settings' }).first().tap(); await settle(t, 700)
        const tl = (await t.getByRole('dialog', { name: 'Column settings' }).locator('li').evaluateAll((lis) => lis.map((li) => li.querySelector('[class*="label"]')?.textContent?.trim() ?? ''))).filter(Boolean)
        ok(JSON.stringify(tl) === JSON.stringify(TABLET_ORDER), '768 touch: the tablet\'s Column settings order, unchanged', tl.join(' · '))
        await t.getByRole('dialog', { name: 'Column settings' }).getByRole('button', { name: 'Done' }).tap(); await settle(t, 400)
        await t.screenshot({ path: path.join(dir, '3-tablet-768-touch.png') })
      }
      // the tablet with its Tasks column switched on: every task-less row shows "+ Add task" at rest
      await t.evaluate((set) => localStorage.setItem('om.columns.leads.tablet', JSON.stringify(set)), [...TABLET_SET, 'tasks'].map((k) => ({ key: k, visible: true, pinned: k === 'name' })))
      await go(t, '/leads?view=table')
      const tAdds = t.locator(`${TABLE} button[aria-label^="New to-do for"]`)   // (the consistency round 2026-11-25, a deliberate change)
      const allOn = await tAdds.evaluateAll((els) => els.length > 0 && els.every((e) => Number(getComputedStyle(e).opacity) === 1))
      ok(allOn, `${w} touch: with Tasks on, "+ Add task" stands on every task-less row at rest (${await tAdds.count()})`)
      if (w === 768) await t.screenshot({ path: path.join(dir, '2-tablet-tasks-768-touch.png') })
      await t.evaluate(() => localStorage.removeItem('om.columns.leads.tablet'))
      await T.close()
    }
    const M = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const m = await M.newPage(); m.on('pageerror', (e) => errors.push(`390: ${e.message}`))
    await go(m, '/leads')
    ok(await m.locator(TABLE).count() === 0 && await m.getByTestId('card-lines').count() > 0, '390 touch: the phone\'s cards, no table (unchanged)')
    const mAdd = m.locator('button[aria-label^="New to-do for"]').first()   // (the consistency round 2026-11-25, a deliberate change)
    ok(await mAdd.count() === 1 && await opacityOf(mAdd) === 1, '390 touch: a card\'s "+ Add task" in sight at rest (unchanged)')
    ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '390 touch: nothing runs sideways')
    await m.screenshot({ path: path.join(dir, '3-cards-390-touch.png') })
    await M.close()
  } catch (e) { fail++; console.log('  ✗ the run stopped:', String(e).slice(0, 600)) }
  finally {
    for (const line of seen0) { const [id, v] = line.split('|'); sql(`update leads set seen_at = ${v === 'null' ? 'null' : Number(v)} where id = '${id}' and coalesce(seen_at, -1) != coalesce(${v === 'null' ? 'null' : Number(v)}, -1)`) }
  }
  const counts1 = { logs: sql(`select count(*) from stage_logs`), tasks: sql(`select count(*) from lead_tasks`), stages: sql(`select group_concat(stage) from (select stage from leads order by id)`) }
  ok(JSON.stringify(counts0) === JSON.stringify(counts1), 'the DB is as it was (stages · stage logs · tasks)')
  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`)
  await b.close()
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
