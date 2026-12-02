// The to-do consistency round · lane P2 — Overview & project to-dos (his word 2026-11-20: "please make sure all the task related are absolutely
// consistent across the prototype" · "take care of them as it is recommended"). One block per finding:
//  #8   the Open to-dos card (a lead's and a project's Overview — (the standard page 2026-11-25) the demo's project has its Overview again): the list's due groups Overdue · Today · Next 7 days · Later (Later folded, its
//       count said), no amber; each to-do the list's line — ring 24 · title · the kind when it isn't General · the due in short words (late in
//       red with its word) · faces; the chevron gone, a press anywhere on the line opens the to-do in place (the project's too — K5)
//  #5   a milestone panel's to-dos: the same line, open first, the done ones folded into "Done n"; a press opens the to-do's own panel OVER the
//       milestone's (Esc comes back); its writes reach the list; the inline form gone; the ring ticks and keeps its place; "+ New to-do" adds
//       (blank = "Follow up"), Esc leaves; Suggest to-dos stays
//  #14  the Mark done sheet's count is a link: from the panel it brings the panel's to-dos into view; from a row, the project's To-dos grouped by
//       milestone with the way back
//  #16  Duplicate project names the studio's word for its to-dos
// Run against `next start` on the lane's scratch DB — never local.db. What it writes is put back from a copy taken at the start.
// Usage: NODE_PATH=<worktree>/node_modules node verify-tc-p2.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-tc-p2.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots-p2')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
/* what a reader reads — the icon font's ligature names left out */
const read = (loc) => loc.first().evaluate((el) => { let t = el.innerText; for (const i of el.querySelectorAll('.msr, .mso')) t = t.replace(i.textContent ?? '', ' '); return t.replace(/\s+/g, ' ').replace(/ ?· ?/g, ' · ').trim() }).catch(() => '')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
/* K1's short words: "Today · 10:00 AM" · "Tomorrow" · "Wed 25 Nov · 5:00 PM" · "Sun 15 Nov · 10:00 AM · late" (a year only when it isn't this one) */
const DUE_WORDS = /^(Today|Tomorrow|(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)( ’\d\d)?)( · \d{1,2}:\d{2} (AM|PM))?( · overdue)?$/   // (Overdue again 2026-11-25, a deliberate change)

/* the tables a tick, a done, an add write — copied now, put back at the end */
const TABLES = ['lead_tasks', 'task_assignees', 'task_tags', 'task_attachments', 'lead_events', 'notifications', 'notification_outbox', 'project_compliance', 'project_milestones']
const BACKUP = DB.replace(/\.db$/, '') + `.tc-p2-${process.pid}.bak`
const you0 = one(`select id from members where is_you = 1`)
fs.copyFileSync(DB, BACKUP)
function putBack() {
  const stmts = ['PRAGMA foreign_keys = OFF;', `ATTACH '${BACKUP}' AS b;`, 'BEGIN;', ...TABLES.flatMap((t) => [`DELETE FROM main.${t};`, `INSERT INTO main.${t} SELECT * FROM b.${t};`]), `UPDATE members SET is_you = (id = '${you0}');`, 'COMMIT;', 'DETACH b;']
  const f = path.join(path.dirname(DB), `tc-p2-${process.pid}.sql`)
  fs.writeFileSync(f, stmts.join('\n'))
  execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`)
  fs.unlinkSync(f); fs.unlinkSync(BACKUP)
}
const sig = () => sql(`select count(*), sum(done) from lead_tasks`) + '|' + sql(`select group_concat(status) from project_milestones order by id`)
const sig0 = sig()

const FARAH = one(`select id from leads where name = 'Farah Ahmad'`)
const SERENA = one(`select id from leads where name = 'Serena Koh'`)
const BEN = one(`select id from leads where name = 'Benjamin Han'`)
const BEN_P = one(`select id from projects where lead_id = '${BEN}' and deleted_at is null`)
const CARP = one(`select id from project_milestones where project_id = '${BEN_P}' and title = 'Carpentry fabrication' and deleted_at is null`)
const OUTSIDE = sql(`select title from lead_tasks where milestone_id = '${CARP}' and done = 0 and external_name is not null order by created_at limit 1`)   // (the sales demo 2026-12-01, a deliberate change) the quartz to-do is done in the new base (it sits in the Done fold) — the probe reads the milestone's open to-do that has an outside person
const carpOpen = () => Number(sql(`select count(*) from lead_tasks where milestone_id = '${CARP}' and done = 0`))
const carpAll = () => Number(sql(`select count(*) from lead_tasks where milestone_id = '${CARP}'`))
const namesOf = (taskId) => sql(`select m.name from task_assignees a join members m on m.id = a.member_id where a.task_id = '${taskId}'`).split('\n').filter(Boolean)

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  const ctx = async (o = {}) => { const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(`${o.viewport?.width ?? 1440}: ${e.message}`)); return { c, p } }
  const card = (p) => p.locator('[data-card="my-work"]').first()
  const todoPanel = (p) => p.locator('aside[role="dialog"][aria-label="To-do"]')
  const msPanel = (p) => p.locator('[data-testid="milestone-panel"]')
  try {
    as('dane')
    const { c, p } = await ctx()

    await step('#8 · the lead’s Open to-dos card speaks the list’s language', async () => {
      await go(p, `/leads/${FARAH}`)
      const heads = await card(p).locator('[class*="groupText"]').allInnerTexts()
      const names = heads.map((h) => h.replace(/\s+/g, ' ').replace(/ · \d+$/, '').trim())
      ok(names.length > 0 && names.every((n) => ['Overdue', 'Today', 'Next 7 days', 'Later'].includes(n)), 'its groups are the list’s: Overdue · Today · Next 7 days · Later (the consistency round 2026-11-25, a deliberate change)', JSON.stringify(heads))   // (Overdue again 2026-11-25, a deliberate change)
      ok(!/Due today|Upcoming/.test(await words(card(p))), 'no “Due today” / “Upcoming” left')
      const later = card(p).locator('[data-testid="my-work-later"]')
      if (await later.count()) {
        ok(/^Later · \d+$/.test(await read(later)), 'Later says its count', await read(later))
        if ((await later.getAttribute('aria-expanded')) === 'false') { await later.click(); await settle(p, 300) }
      }
      const rows = card(p).locator('[data-testid="my-work-row"]')
      ok(await rows.count() >= 1, `its to-dos are lines (${await rows.count()})`)
      ok(await card(p).locator('[data-testid="my-work-row"] button[aria-label^="Open \\""]').count() === await rows.count(), 'each line’s title is its keyboard way in (“Open “…””)')
      ok(await card(p).locator('.msr, .mso').filter({ hasText: /^keyboard_arrow_right$/ }).count() === 0, 'the chevron went (the line opens)')
      ok(!/\bGeneral\b/.test(await words(card(p))), 'no “General” on the lines (K6)')
      const dues = await card(p).locator('[data-testid="todo-line-due"]').allInnerTexts()
      ok(dues.length > 0 && dues.every((d) => DUE_WORDS.test(d.trim())), 'the due in short words (K1)', JSON.stringify(dues))
      const ringBox = await card(p).locator('[data-testid="my-work-tick"]').first().locator('.msr, .mso').first().boundingBox()
      ok(ringBox && Math.round(ringBox.width) === 24, `the ring is 24 (${ringBox && Math.round(ringBox.width)})`)
      /* faces: the line of a to-do with members says who, as faces */
      const withMembers = one(`select t.id from lead_tasks t join task_assignees a on a.task_id = t.id where t.lead_id = '${FARAH}' and t.done = 0 limit 1`)
      if (withMembers) {
        const title = one(`select title from lead_tasks where id = '${withMembers}'`)
        const line = rows.filter({ hasText: title }).first()
        const label = await line.locator('[data-testid="todo-line-faces"]').getAttribute('aria-label').catch(() => '')
        ok(namesOf(withMembers).every((n) => (label ?? '').includes(n)) && await line.locator('[data-testid="todo-line-faces"] [class*="avatar"]').count() >= 1, `faces, the names in the label (K2): ${label}`)
      } else ok(true, 'no to-do here has members (faces checked on the project)')
      await card(p).screenshot({ path: path.join(dir, 'p2-1440-lead-card.png') }).catch(() => {})
      /* a press on the caption (not the ring) opens the to-do in place */
      await rows.first().locator('[data-testid="todo-line-due"], [class*="meta"]').first().click(); await settle(p, 900)
      ok(await todoPanel(p).isVisible() && new URL(p.url()).pathname === `/leads/${FARAH}`, 'a press anywhere on the line opens the to-do’s panel over the Overview (K5)')
      await p.keyboard.press('Escape'); await settle(p, 500)
      ok(!(await todoPanel(p).isVisible()), 'Esc closes it')
    })

    await step('#8 · D8 · the ring ticks and the line keeps its place', async () => {
      await go(p, `/leads/${SERENA}`)
      const overdue = card(p).locator('[class*="groupLabel"]').filter({ hasText: /^Overdue/ })   // (the consistency round 2026-11-25, a deliberate change) R2   // (Overdue again 2026-11-25, a deliberate change)
      ok(await overdue.count() === 1 && /rgb\((219|21\d), (5\d|56), (4\d|42)\)/.test(await overdue.evaluate((el) => getComputedStyle(el).color)), 'Overdue in red words')
      const late = card(p).locator('[data-testid="todo-line-due"][data-tone="late"]').first()
      ok(!/overdue/.test(await words(late)) && /overdue/.test(await late.getAttribute('aria-label') ?? '') && /rgb\(2\d\d, \d+, \d+\)/.test(await late.evaluate((el) => getComputedStyle(el).color)), `inside Overdue an overdue due says its day alone, in red, “overdue” kept in its name (${await words(late)}) (Vicky's pending calls 2026-11-25, a deliberate change) OD-8`)   // (Overdue again 2026-11-25, a deliberate change)
      const n0 = await card(p).locator('[data-testid="my-work-row"]').count()
      const id = one(`select id from lead_tasks where lead_id = '${SERENA}' and done = 0 limit 1`)
      await card(p).locator('[data-testid="my-work-tick"]').first().click()
      ok(await until(() => one(`select done from lead_tasks where id = '${id}'`), (v) => v === '1') === '1', 'the tick lands')
      await settle(p, 800)
      ok(await card(p).locator('[data-testid="my-work-row"][data-kept]').count() === 1 && await card(p).locator('[data-testid="my-work-row"]').count() === n0, 'the ticked line keeps its place, struck through')
      await card(p).locator('[data-testid="my-work-row"][data-kept] [data-testid="my-work-tick"]').click()
      ok(await until(() => one(`select done from lead_tasks where id = '${id}'`), (v) => v === '0') === '0', 'a second press opens it again')
      await settle(p, 800)
      ok(await card(p).locator('[data-testid="my-work-row"][data-kept]').count() === 0, '…and it is an open line again')
    })

    await step('#8 · K5 · the project’s Open to-dos open in place', async () => {
      await go(p, `/projects/${BEN_P}`)   // (the standard page 2026-11-25, a deliberate change) the demo's project Overview again
      const rows = card(p).locator('[data-testid="my-work-row"]')
      ok(await rows.count() >= 2, `the project’s card has lines (${await rows.count()})`)
      ok(await rows.locator('[data-testid="todo-line-faces"]').count() >= 1, 'the faces are there (the page loads the to-dos’ members)')
      const txt = await words(card(p))
      ok(/Follow-up/.test(txt) && !/\bGeneral\b/.test(txt), 'a Follow-up says its kind; General says nothing (K6)')
      ok(!/days? (overdue|late)/.test(txt.replace(/\d+ to-dos? (overdue|late)/, '')), 'no “n days overdue” on a line — “· overdue” says it', txt.slice(0, 200))   // (the consistency round 2026-11-25) "n to-dos late"   // (Overdue again 2026-11-25, a deliberate change)
      await card(p).screenshot({ path: path.join(dir, 'p2-1440-project-card.png') }).catch(() => {})
      await shot(p, 'p2-1440-project-overview', { fullPage: true })
      const first = rows.first()
      const title = (await first.locator('button[aria-label^="Open \\""]').first().innerText()).trim()
      await first.locator('[data-testid="todo-line-due"]').click(); await settle(p, 1200)
      ok(await todoPanel(p).isVisible() && new URL(p.url()).pathname === `/projects/${BEN_P}`, 'a press opens the to-do’s own panel on the Overview — the address stays')   // (the standard page 2026-11-25, a deliberate change) the demo's project Overview again
      ok((await todoPanel(p).locator('textarea').first().inputValue().catch(() => '')) === title, `…the pressed one (${title})`)
      await shot(p, 'p2-1440-project-panel')
      await todoPanel(p).getByRole('button', { name: 'Open in To-dos' }).click()
      await p.waitForURL(new RegExp(`/projects/${BEN_P}/tasks\\?open=`)); await settle(p, 1000)
      ok(await todoPanel(p).isVisible(), 'Open in To-dos lands on the project’s To-dos with it open')
    })

    await step('#5 · the milestone panel’s to-dos are the list’s lines', async () => {
      await go(p, `/projects/${BEN_P}/schedule?open=${CARP}`, 1800)
      const sec = msPanel(p).locator('[data-testid="panel-todos"]')
      await sec.scrollIntoViewIfNeeded()
      const lines = sec.locator('[data-testid="panel-task"]')
      ok(await lines.count() === carpOpen(), `the open ones are lines (${await lines.count()} of ${carpOpen()} open)`)
      ok(await sec.locator('input[type="checkbox"]').count() === 0, 'no square checkboxes — the ring ticks (K4)')
      const fold = sec.locator('[data-testid="panel-done-fold"]')
      ok(await fold.getAttribute('aria-expanded') === 'false' && (await read(fold)) === `Done · ${carpAll() - carpOpen()}`, `the done ones folded into “Done · ${carpAll() - carpOpen()}” (Vicky’s pending calls 2026-11-25, a deliberate change: R10-2 “Title · n”)`, await read(fold))
      const dues = await sec.locator('[data-testid="todo-line-due"]').allInnerTexts()
      ok(dues.length > 0 && dues.every((d) => DUE_WORDS.test(d.trim())), 'the due in short words (K1)', JSON.stringify(dues.slice(0, 4)))
      ok(!/, \d{1,2} \w{3} ’\d\d/.test(await words(sec)) && !/Dane, Germaine/.test(await words(sec)), 'no full dates, no list of first names')
      const quartz = lines.filter({ hasText: OUTSIDE }).first()
      ok(await quartz.locator('[data-testid="outside-badge"]').count() === 1 && await quartz.locator('[class*="avatar"]').count() >= 1, 'the outside person’s badge stands in the faces (K2)')
      ok(!/Add a subcontractor or supplier/.test(await words(sec)) && await sec.locator('[data-testid="panel-task-send"]').count() === 0, 'the inline form went (its words and its Send)')
      ok(await sec.locator('[data-testid="panel-suggest-tasks"]').count() === 1 && /New to-do/.test(await words(sec.locator('[data-testid="panel-add-task"]'))), '“+ New to-do” · “Suggest to-dos”')
      await shot(p, 'p2-1440-milestone')
      await fold.click(); await settle(p, 300)
      ok(await sec.locator('[data-testid="panel-task"][data-done]').count() === carpAll() - carpOpen(), 'the fold opens on the done ones')
      await fold.click(); await settle(p, 200)
    })

    await step('#5 · K5 · a to-do opens its own panel over the milestone’s; its writes reach the list', async () => {
      const sec = msPanel(p).locator('[data-testid="panel-todos"]')
      const quartz = sec.locator('[data-testid="panel-task"]').filter({ hasText: OUTSIDE }).first()
      await quartz.locator('[data-testid="todo-line-due"]').click(); await settle(p, 1400)   // a press on its caption — not a control of its own
      ok(await todoPanel(p).isVisible() && await msPanel(p).isVisible(), 'the to-do’s panel opens over the milestone’s, both there')
      const tp = await todoPanel(p).boundingBox(), mp = await msPanel(p).locator('xpath=ancestor::aside[1]').boundingBox()
      ok(tp && mp && Math.round(tp.x + tp.width) === Math.round(mp.x + mp.width) && tp.width < mp.width, 'it stacks at the right edge', JSON.stringify({ tp, mp }))
      ok((await todoPanel(p).locator('textarea').first().inputValue().catch(() => '')) === OUTSIDE && await todoPanel(p).locator('dl dt', { hasText: /^Due$/ }).count() === 1 && await todoPanel(p).locator('dl dt', { hasText: /^Members$/ }).count() === 1, 'the house panel: its title, Due, Members…')
      await shot(p, 'p2-1440-milestone-todo-panel')
      await p.keyboard.press('Escape'); await settle(p, 500)
      ok(!(await todoPanel(p).isVisible()) && await msPanel(p).isVisible(), 'Esc closes the to-do’s panel only — back on the milestone')
      /* a done from the house panel: the list follows */
      const open0 = carpOpen()
      const target = sec.locator('[data-testid="panel-task"]').first()
      const tTitle = (await target.locator('[data-testid="panel-task-open"]').innerText()).trim()
      await target.locator('[data-testid="panel-task-open"]').click(); await settle(p, 1400)
      await todoPanel(p).getByRole('button', { name: 'Mark as done' }).click()
      ok(await until(() => carpOpen(), (v) => v === open0 - 1) === open0 - 1, 'Mark as done in the to-do’s panel lands')
      await settle(p, 1200)
      ok(await todoPanel(p).getByRole('button', { name: 'Completed' }).isVisible(), 'the panel reads it again (Completed)')
      await p.keyboard.press('Escape'); await settle(p, 600)
      ok(await sec.locator('[data-testid="panel-task"]:not([data-done])').filter({ hasText: tTitle }).count() === 0 && (await read(sec.locator('[data-testid="panel-done-fold"]'))) === `Done · ${carpAll() - carpOpen()}`, 'the milestone’s list follows: it left the open ones, the fold counts it (Vicky’s pending calls 2026-11-25, a deliberate change: R10-2 “Title · n”)')
      sql(`update lead_tasks set done = 0 where milestone_id = '${CARP}' and title = '${tTitle.replace(/'/g, "''")}'`)
    })

    await step('#5 · D8 · the ring in the panel ticks and keeps its place', async () => {
      await go(p, `/projects/${BEN_P}/schedule?open=${CARP}`, 1800)
      const sec = msPanel(p).locator('[data-testid="panel-todos"]')
      await sec.scrollIntoViewIfNeeded()
      const n0 = await sec.locator('[data-testid="panel-task"]').count()
      const t = sec.locator('[data-testid="panel-task"]').nth(1)
      const title = (await t.locator('[data-testid="panel-task-open"]').innerText()).trim()
      await t.locator('[data-testid="panel-task-tick"]').click()
      ok(await until(() => one(`select done from lead_tasks where milestone_id = '${CARP}' and title = '${title.replace(/'/g, "''")}'`), (v) => v === '1') === '1', 'the tick lands')
      await settle(p, 1000)
      const kept = sec.locator('[data-testid="panel-task"][data-kept]')
      ok(await kept.count() === 1 && await sec.locator('[data-testid="panel-task"]').count() === n0 && /line-through/.test(await kept.locator('[data-testid="panel-task-open"]').evaluate((el) => getComputedStyle(el).textDecorationLine)), 'it stays where it was, the check filled, the title struck through')
      await kept.locator('[data-testid="panel-task-tick"]').click()
      ok(await until(() => one(`select done from lead_tasks where milestone_id = '${CARP}' and title = '${title.replace(/'/g, "''")}'`), (v) => v === '0') === '0', 'a second press opens it again')
    })

    await step('#5 · the add row: “+ New to-do”, Enter adds, blank = “Follow up”, Esc leaves', async () => {
      const sec = msPanel(p).locator('[data-testid="panel-todos"]')
      await sec.locator('[data-testid="panel-add-task"]').click(); await settle(p, 300)
      const field = p.getByRole('textbox', { name: 'New to-do' })
      ok(await field.count() === 1 && (await field.getAttribute('placeholder')) === 'Follow up', 'the box says “Follow up” in grey')
      await shot(p, 'p2-1440-milestone-add')
      await field.fill('Probe — fix the hinge'); await field.press('Enter')
      ok(await until(() => one(`select count(*) from lead_tasks where milestone_id = '${CARP}' and title = 'Probe — fix the hinge'`), (v) => v === '1') === '1', 'Enter adds it to the milestone')
      await settle(p, 900)
      ok((await field.inputValue().catch(() => 'x')) === '' && await field.count() === 1, 'the box empties for the next one')
      ok(await sec.locator('[data-testid="panel-task"]').filter({ hasText: 'Probe — fix the hinge' }).count() === 1, 'the new one is a line in the list')
      await field.press('Enter')
      ok(await until(() => one(`select count(*) from lead_tasks where milestone_id = '${CARP}' and title = 'Follow up' and created_at >= strftime('%s','now') - 120`), (v) => Number(v) >= 1) !== '0', 'Enter with nothing typed adds “Follow up”')
      await settle(p, 600)
      const n1 = Number(sql(`select count(*) from lead_tasks where milestone_id = '${CARP}'`))
      await p.getByRole('textbox', { name: 'New to-do' }).fill('Typed then left')
      await p.getByRole('textbox', { name: 'New to-do' }).press('Escape'); await settle(p, 800)
      /* inside a panel Esc is the panel's too — the house rule (Esc closes the topmost layer), as the old box's Esc did */
      ok(await p.getByRole('textbox', { name: 'New to-do' }).count() === 0 && Number(sql(`select count(*) from lead_tasks where milestone_id = '${CARP}'`)) === n1, 'Esc leaves the box and adds nothing — not even what was typed')
      sql(`delete from task_assignees where task_id in (select id from lead_tasks where milestone_id = '${CARP}' and (title = 'Probe — fix the hinge' or (title = 'Follow up' and created_at >= strftime('%s','now') - 600)))`)
      sql(`delete from lead_tasks where milestone_id = '${CARP}' and (title = 'Probe — fix the hinge' or (title = 'Follow up' and created_at >= strftime('%s','now') - 600))`)
    })

    await step('#14 · the Mark done sheet’s count opens the to-dos', async () => {
      await go(p, `/projects/${BEN_P}/schedule?open=${CARP}`, 1800)
      const status0 = one(`select status from project_milestones where id = '${CARP}'`)
      await msPanel(p).getByRole('radio', { name: 'Done' }).click(); await settle(p, 1600)
      const sheet = p.locator('[data-testid="done-sheet"]')
      const link = sheet.locator('[data-testid="done-sheet-open-todos"]')
      ok(await link.count() === 1 && new RegExp(`^${carpOpen()} of ${carpAll()} to-dos$`).test(await words(link)), `the count is a link (“${await words(link)}”)`)
      ok(/inside are still open\. They stay open\./.test(await words(link.locator('xpath=..'))), 'the words around it are as they were')
      await shot(p, 'p2-1440-done-sheet')
      await link.click(); await settle(p, 1200)
      ok(!(await sheet.isVisible()) && await msPanel(p).isVisible(), 'the sheet steps aside; the milestone’s panel is there')
      const box = await msPanel(p).locator('[data-testid="panel-todos"]').boundingBox()
      ok(box && box.y >= 0 && box.y < 600, `its to-dos come into view (y ${box && Math.round(box.y)})`)
      ok(one(`select status from project_milestones where id = '${CARP}'`) === status0, 'nothing was marked done')
      await shot(p, 'p2-1440-done-sheet-todos')
      /* from a row's Mark done (no panel under the sheet): the milestone's panel opens on its to-dos (REG-5653 — the landing wired onOpenTodos) */
      await msPanel(p).locator('xpath=ancestor::aside[1]').getByRole('button', { name: /^Close/ }).first().click(); await settle(p, 800)
      const row = p.locator('[data-testid="schedule-timeline"] [data-kb-row]').filter({ hasText: 'Carpentry fabrication' }).first()
      await row.hover(); await row.locator('[data-testid="mark-done"]').click(); await settle(p, 1600)
      await p.locator('[data-testid="done-sheet-open-todos"]').click()
      await settle(p, 1600)
      const box2 = await msPanel(p).locator('[data-testid="panel-todos"]').boundingBox().catch(() => null)
      ok(await msPanel(p).isVisible() && !!box2 && box2.y >= 0 && box2.y < 700, `from a row: the milestone’s panel opens on its to-dos (y ${box2 && Math.round(box2.y)})`)
      ok(one(`select status from project_milestones where id = '${CARP}'`) === status0, '…and nothing was marked done')
    })

    await step('#16 · Duplicate project says the studio’s word', async () => {
      await go(p, `/projects/${BEN_P}`)
      await p.locator('[data-testid="project-page"] button[aria-label="More options"]').first().click(); await settle(p, 400)
      await p.getByRole('menuitem', { name: /^Duplicate project$/ }).click()
      await p.locator('[data-testid="duplicate-dialog"]').waitFor({ timeout: 8000 })
      const t = await words(p.locator('[data-testid="duplicate-dialog"]'))
      ok(/Its to-dos, files, updates and the money recorded stay with P-/.test(t) && !/Its tasks/.test(t), '“Its to-dos, files…”')
      await p.keyboard.press('Escape'); await settle(p, 400)
    })
    await c.close()

    await step('Germaine (a Designer on the project) · the card and the panel', async () => {
      as('germaine')
      const { c: cg, p: g } = await ctx()
      await go(g, `/projects/${BEN_P}`)   // (the standard page 2026-11-25, a deliberate change) the demo's project Overview again
      ok(await card(g).locator('[data-testid="my-work-row"] [data-testid="todo-line-faces"]').count() >= 1, 'her Overview’s lines carry their faces')
      await card(g).locator('[data-testid="my-work-row"]').first().click({ position: { x: 200, y: 30 } }); await settle(g, 1200)
      ok(await todoPanel(g).isVisible(), 'a press opens the to-do in place for her too')
      await g.keyboard.press('Escape'); await settle(g, 400)
      await go(g, `/projects/${BEN_P}/schedule?open=${CARP}`, 1800)
      ok(await msPanel(g).locator('[data-testid="panel-task"]').count() === carpOpen(), 'her milestone panel lists the same lines')
      await shot(g, 'p2-1440-germaine-milestone')
      await cg.close()
      as('dane')
    })

    await step('390 touch · the card and the milestone sheet', async () => {
      const { c: cp, p: q } = await ctx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
      await go(q, `/projects/${BEN_P}`)   // (the standard page 2026-11-25, a deliberate change) the demo's project Overview again
      const rows = card(q).locator('[data-testid="my-work-row"]')
      await rows.first().scrollIntoViewIfNeeded()
      ok(await rows.count() >= 2 && !(await sideways(q)), 'the card’s lines fit 390')
      const ring = await card(q).locator('[data-testid="my-work-tick"]').first().boundingBox()   // (the standard page 2026-11-25, a deliberate change) the demo's project Overview again
      ok(ring && ring.width >= 44 && ring.height >= 44, `the ring is a 44 target under a finger (${ring && `${Math.round(ring.width)}×${Math.round(ring.height)}`})`)
      await shot(q, 'p2-390-project-card', { fullPage: false })
      await rows.first().tap({ position: { x: 150, y: 20 } }); await settle(q, 1200)
      ok(await todoPanel(q).isVisible(), 'a tap opens the to-do as the house sheet')
      await shot(q, 'p2-390-project-todo-sheet')
      await todoPanel(q).getByRole('button', { name: /^Close/ }).first().tap(); await settle(q, 600)
      await go(q, `/projects/${BEN_P}/schedule?open=${CARP}`, 1800)
      const sec = msPanel(q).locator('[data-testid="panel-todos"]')
      await sec.scrollIntoViewIfNeeded(); await settle(q, 300)
      ok(await sec.locator('[data-testid="panel-task"]').count() === carpOpen() && !(await sideways(q)), 'the milestone sheet’s lines fit 390')
      await shot(q, 'p2-390-milestone')
      await sec.locator('[data-testid="panel-task"]').first().tap({ position: { x: 150, y: 20 } }); await settle(q, 1400)
      ok(await todoPanel(q).isVisible(), 'a tap opens the to-do’s sheet over the milestone’s')
      await shot(q, 'p2-390-milestone-todo-sheet')
      await todoPanel(q).getByRole('button', { name: /^Close/ }).first().tap(); await settle(q, 600)
      ok(!(await todoPanel(q).isVisible()) && await msPanel(q).isVisible(), '✕ comes back to the milestone')
      /* "+ New to-do" takes a finger's press (a global touch rule matched a container named "addLinks" and its overlay covered the links) */
      await sec.locator('[data-testid="panel-add-task"]').click({ timeout: 6000 }); await settle(q, 400)
      ok(await q.getByRole('textbox', { name: 'New to-do' }).count() === 1, '390: “+ New to-do” opens the box under a finger')
      await shot(q, 'p2-390-milestone-add')
      await cp.close()
    })

    await step('768 touch · the lead card', async () => {
      const { c: ct, p: t } = await ctx({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      await go(t, `/leads/${SERENA}`)
      const rows = card(t).locator('[data-testid="my-work-row"]')
      await rows.first().scrollIntoViewIfNeeded()
      ok(await rows.count() >= 1 && !(await sideways(t)), 'the lead’s card fits an upright tablet')
      await rows.first().tap({ position: { x: 200, y: 20 } }); await settle(t, 1200)
      ok(await todoPanel(t).isVisible(), 'a tap opens the to-do in place')
      await ct.close()
    })
  } finally {
    await browser.close()
    putBack()
  }
  ok(sig() === sig0, 'the scratch DB is as it was found')
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
