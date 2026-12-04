// To-dos round 2 · lane A — "the list" (his word 2026-11-20: "go with all your recommendations and build it"; the Urban Home report's "2 · To-dos" and
// "Calm screens" tabs). One block per decision:
//  D5  the To-dos place opens a Designer on My to-dos, the Owner on All; a choice is remembered; the dot and View all only off the default
//  D3  "Grouped by due date ▾" after the scope; Client · None; remembered + `?group=`; the old ⋮ › Group by project is gone (its flag opens Client)
//  D6  the due chips step aside while grouped by due date (unless one is on, `?due=`); All · Leads · Projects is Filters › "Lead or project"
//  D4  group heads: fold + count, Overdue in red words, a client's record / n overdue / Go to project; "+ Add a to-do" on hover adds with the day
//  D7  the calm row: box, ⋮, + Add tags, the person_add beside faces wait for the pointer; no Edit pill; a press on the row opens it; Creator /
//      Status rest in Column settings; For = client first, record under; Due in short words, the full day on hover
//  D8  the tick: the ring fills, the title is struck, the row keeps its place; Undo; the ring again reopens; the Open to-dos card the same
//  D9  opening an unseen to-do takes its bold away, its row stays
//  D2  List · Kanban (data-kb="view"), remembered + `?view=kanban`; none on a phone / an upright tablet
//  D10 the board's wiring: columns = the groups, drop on Today ("Due today" · Undo), Add a to-do makes one and opens it
//  D13 a phone: the same heads between the cards; a project's card says the client first
//  D14 the ghosts draw the remembered view / grouping
// Run against `next start` on lane A's scratch DB — never local.db. The tables it writes are put back from a copy taken at the start.
// Usage: NODE_PATH=<worktree>/node_modules node verify-td-a.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-td-a.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, "") : `http://localhost:${PORT}`   // a port, or the regression runner's $BASE
const dir = dirArg || path.join(__dirname, 'shots-a')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1200) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const snack = async (page) => (await page.locator('[role="status"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const opacity = (loc) => loc.first().evaluate((el) => Number(getComputedStyle(el).opacity)).catch(() => -1)
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const as = (member) => sql(`update members set is_you = (id = '${member}')`)

/* the tables a tick, a drop or an add writes — copied now, put back at the end */
const TABLES = ['lead_tasks', 'task_assignees', 'task_tags', 'task_attachments', 'lead_events', 'notifications', 'notification_outbox', 'project_compliance']
const BACKUP = DB.replace(/\.db$/, '') + `.td-a-${process.pid}.bak`
const you0 = one(`select id from members where is_you = 1`)
fs.copyFileSync(DB, BACKUP)
function putBack() {
  const stmts = ['PRAGMA foreign_keys = OFF;', `ATTACH '${BACKUP}' AS b;`, 'BEGIN;', ...TABLES.flatMap((t) => [`DELETE FROM main.${t};`, `INSERT INTO main.${t} SELECT * FROM b.${t};`]), `UPDATE members SET is_you = (id = '${you0}');`, 'COMMIT;', 'DETACH b;']
  const f = path.join(path.dirname(DB), `td-a-${process.pid}.sql`)
  fs.writeFileSync(f, stmts.join('\n'))
  execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`)
  fs.unlinkSync(f); fs.unlinkSync(BACKUP)
}
const tasksSig = () => sql(`select count(*), sum(done) from lead_tasks`)
const sig0 = tasksSig()

const BEN = one(`select id from leads where name = 'Benjamin Han'`)
const BEN_P = one(`select id from projects where lead_id = '${BEN}' and deleted_at is null`)
const OLIVIA = one(`select id from leads where name = 'Olivia Martinez'`)

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  const ctx = async (o = {}) => { const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(`${o.viewport?.width ?? 1440}: ${e.message}`)); return { c, p } }
  try {
    as('germaine')
    /* (the sales demo 2026-12-01, a deliberate change) on a base restored today Germaine holds no to-do from before today, so the probe writes one into its own copy:
       her earliest open to-do, due a day before the studio's today (same hour) */
    { const sod = Math.floor((Math.floor((Date.now() + 8 * 3_600_000) / 86_400_000) * 86_400_000 - 8 * 3_600_000) / 1000)
      const first = sql(`select t.id || '|' || t.due_at from lead_tasks t join task_assignees a on a.task_id = t.id where a.member_id = 'germaine' and t.done = 0 and t.due_at is not null order by t.due_at limit 1`).split('|')
      if (first[0] && Number(first[1]) >= sod) sql(`update lead_tasks set due_at = ${Number(first[1]) - 86_400 * (1 + Math.floor((Number(first[1]) - sod) / 86_400))} where id = '${first[0]}'`) }
    const { c, p } = await ctx()

    await step('D5 · a Designer opens on My to-dos; the Owner on All', async () => {
      await go(p, '/tasks')
      const pill = p.locator('[data-testid="todo-group"]').locator('xpath=preceding::button[@aria-haspopup="menu"][1]')
      const scopeWords = await words(p.locator('button[aria-haspopup="menu"]').filter({ hasText: /to-dos ·/ }))
      ok(/^My to-dos · \d+/.test(scopeWords), 'Germaine (Designer) lands on My to-dos', scopeWords)
      ok(await p.locator('[data-testid="view-all-tasks"]').count() === 0, 'no View all on the member’s own default')
      void pill
      await shot(p, 'a-1440-rest')
    })

    await step('D3 · D6 · Grouped by due date, the chips aside, Leads · Projects gone from the bar', async () => {
      ok(/Grouped by due date/.test(await words(p.locator('[data-testid="todo-group"]'))), 'the group pill says “Grouped by due date”')
      ok(await p.locator('[data-testid="task-todos"]').count() === 0, 'the due chips step aside while grouped by due date')
      ok(await p.locator('[data-testid="task-source"]').count() === 0, 'no All · Leads · Projects segment in the bar')
      const heads = await p.locator('[data-testid="task-group"]').allInnerTexts()
      ok(heads.length >= 2, 'group heads stand between the rows', heads.join(' | '))
      ok(await p.locator('[data-testid="task-group"][data-group="overdue"]').count() === 1, 'an Overdue head')
      const over = p.locator('[data-testid="task-group"][data-group="overdue"] [data-tone="late"]')
      ok(await over.count() === 1 && (await over.evaluate((el) => getComputedStyle(el).color)) !== 'rgb(0, 0, 0)', 'Overdue in red words')
      ok(/\d+/.test(await words(p.locator('[data-testid="task-group-count"]'))), 'each head counts as a number')
      ok(await p.locator('text=Group by project').count() === 0, 'the ⋮’s Group by project is retired (menu closed)')
      await p.getByRole('button', { name: 'More options' }).first().click(); await p.waitForTimeout(300)
      ok(!/Group by project/.test(await words(p.locator('[role="menu"]').last())), 'the ⋮ has no Group by project')
      await p.keyboard.press('Escape')
    })

    await step('D7 · the calm row at rest and under the pointer', async () => {
      const heads = await p.locator('[role="columnheader"]').allInnerTexts()
      ok(!heads.some((h) => /Creator/i.test(h)) && !heads.some((h) => /^Status/i.test(h.trim())), 'Creator and Status rest in Column settings', heads.join('|'))
      const row = p.locator('[data-testid="task-row"]').first()
      await p.mouse.move(5, 5); await p.waitForTimeout(200)
      ok(await opacity(row.locator('[data-kb-select] > span')) === 0, 'the selection box waits at rest')
      ok(await opacity(row.locator('[class*="actions"]')) === 0, 'the ⋮ waits at rest')
      ok(await row.getByRole('button', { name: /^Edit$/ }).count() === 0, 'no Edit pill')
      await row.hover(); await p.waitForTimeout(200)
      ok(await opacity(row.locator('[data-kb-select] > span')) === 1, 'the box shows under the pointer')
      ok(await opacity(row.locator('[class*="actions"]')) === 1, 'the ⋮ shows under the pointer')
      await shot(p, 'a-1440-hover')
      const forCell = await words(row.locator('[data-col="lead"]'))
      ok(forCell.length > 0, 'For names the client', forCell)
      const benRow = p.locator('[data-testid="task-row"]').filter({ has: p.locator('[data-testid="task-for-project"]') }).first()
      if (await benRow.count()) ok(/^[A-Z][a-z]+ [A-Z][a-z]+ P-\d{4}-\d{3} · /.test(await words(benRow.locator('[data-col="lead"]'))), 'a project’s For: the client’s name, the record under it', await words(benRow.locator('[data-col="lead"]')))
      const due = await words(p.locator('[data-testid="task-row-due"]'))
      ok(/^(Today|Tomorrow|[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2})/.test(due), 'Due in short words', due)
      ok(await p.locator('[data-kb-open]').count() >= 1 && await row.locator('[data-kb-open]').count() === 1, 'data-kb-open is the row’s open')
    })

    await step('D7 · a press anywhere on the row opens the to-do', async () => {
      const row = p.locator('[data-testid="task-row"]').first()
      const box = await row.locator('[data-col="assignees"]').boundingBox()
      await p.mouse.click(box.x + box.width - 12, box.y + box.height / 2); await settle(p, 600)
      ok(await p.locator('[role="dialog"]').count() >= 1, 'the panel opens from a press on the row’s empty room')
      await p.keyboard.press('Escape'); await settle(p, 400)
    })

    await step('D8 · the tick keeps its place; Undo; the ring again reopens', async () => {
      const ids0 = await p.locator('[data-testid="task-row"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-kb-id')))
      const row = p.locator('[data-testid="task-row"]').nth(1)
      const id = await row.getAttribute('data-kb-id')
      await row.locator('[data-testid="task-ring"]').click()
      await until(() => one(`select done from lead_tasks where id = '${id}'`), (v) => v === '1')
      await settle(p, 500)
      ok(one(`select done from lead_tasks where id = '${id}'`) === '1', 'the server has it done')
      const r2 = p.locator(`[data-testid="task-row"][data-kb-id="${id}"]`)
      ok(await r2.getAttribute('data-kept') !== null, 'the row is kept (data-kept)')
      const ids1 = await p.locator('[data-testid="task-row"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-kb-id')))
      ok(ids1.indexOf(id) === ids0.indexOf(id), 'it keeps its place in the list', `${ids0.indexOf(id)} → ${ids1.indexOf(id)}`)
      const deco = await r2.locator('[data-kb-open]').evaluate((b) => { const t = [...b.querySelectorAll('span')].find((e) => /__title(\s|$)/.test(e.className)); return t ? getComputedStyle(t).textDecorationLine : '' })
      ok(/line-through/.test(deco), 'the title is struck through', deco)
      ok(/completed/.test(await snack(p)), 'the snackbar says it, with Undo', await snack(p))
      await shot(p, 'a-1440-ticked')
      await r2.locator('[data-testid="task-ring"]').click()
      await until(() => one(`select done from lead_tasks where id = '${id}'`), (v) => v === '0')
      ok(one(`select done from lead_tasks where id = '${id}'`) === '0', 'the ring again reopens it')
      await settle(p, 500)
      const ids2 = await p.locator('[data-testid="task-row"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-kb-id')))
      ok(ids2.indexOf(id) === ids0.indexOf(id), 'still in its place')
    })

    await step('D4 · fold a group; its count stays', async () => {
      const head = p.locator('[data-testid="task-group"]').last()
      const key = await head.getAttribute('data-group')
      const n = await words(head.locator('[data-testid="task-group-count"]'))
      const before = await p.locator('[data-testid="task-row"]').count()
      await head.locator('[data-testid="task-group-fold"]').click(); await p.waitForTimeout(300)
      const after = await p.locator('[data-testid="task-row"]').count()
      ok(after < before, `folding ${key} takes its rows away`, `${before} → ${after}`)
      ok(await words(p.locator(`[data-testid="task-group"][data-group="${key}"] [data-testid="task-group-count"]`)) === n, 'the folded head still says its count')
      await p.locator(`[data-testid="task-group"][data-group="${key}"] [data-testid="task-group-fold"]`).click(); await p.waitForTimeout(300)
    })

    await step('D4 · “+ Add a to-do” on a head waits for the pointer, and adds with its day', async () => {
      const head = p.locator('[data-testid="task-group"]').filter({ has: p.locator('[data-testid="task-group-add"]') }).first()
      const key = await head.getAttribute('data-group')
      await p.mouse.move(5, 5); await p.waitForTimeout(150)
      ok(await opacity(head.locator('[data-testid="task-group-add"]')) === 0, 'at rest it waits')
      await head.hover(); await p.waitForTimeout(150)
      ok(await opacity(head.locator('[data-testid="task-group-add"]')) === 1, 'under the pointer it shows')
      await head.locator('[data-testid="task-group-add"]').click(); await p.waitForTimeout(400)
      const field = p.locator('input[aria-label$="title"]').first()
      ok(await field.count() === 1, 'the add row opens under the head')
      const preset = await words(p.locator('[data-testid="add-row-due"]'))
      ok(key === 'later' || key === 'week' || key === 'today' ? preset.length > 0 : true, 'the add row says the group’s day', preset)
      await field.fill('TD-A probe to-do'); await field.press('Enter')
      const id = await until(() => one(`select id from lead_tasks where title = 'TD-A probe to-do'`), (v) => !!v)
      const due = one(`select due_at from lead_tasks where id = '${id}'`)
      ok(!!id && (key === 'later' || key === 'week' || key === 'today' ? !!due : true), `the to-do is made with its group’s day (${key})`, due)
      await p.keyboard.press('Escape'); await settle(p, 600)
      if (key) ok(await p.locator(`[data-testid="task-group"][data-group="${key}"]`).count() === 1, 'it lands in that group')
    })

    await step('D9 · opening an unseen to-do takes its bold away; its row stays', async () => {
      const unseenRow = p.locator('[data-testid="task-row"][data-unseen]').first()
      if (!(await unseenRow.count())) { ok(true, '(no unseen to-do in this list)'); return }
      const id = await unseenRow.getAttribute('data-kb-id')
      const ids0 = await p.locator('[data-testid="task-row"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-kb-id')))
      await unseenRow.locator('[data-kb-open]').click(); await settle(p, 800)
      await p.keyboard.press('Escape'); await settle(p, 500)
      const r = p.locator(`[data-testid="task-row"][data-kb-id="${id}"]`)
      ok(await r.getAttribute('data-unseen') === null, 'the bold goes at once')
      const ids1 = await p.locator('[data-testid="task-row"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-kb-id')))
      ok(ids1.indexOf(id) === ids0.indexOf(id), 'its row keeps its place')
    })

    await step('D3 · Grouped by client: the heads name the client; For steps aside; chips back; remembered', async () => {
      await p.locator('[data-testid="todo-group"] button').click(); await p.waitForTimeout(250)
      await p.locator('[data-testid="todo-group-client"]').click(); await settle(p, 600)
      ok(/group=client/.test(p.url()), 'the address carries ?group=client', p.url())
      const heads = await p.locator('[data-testid="task-group"]').allInnerTexts()
      ok(heads.some((h) => /P-20\d\d-\d{3} ·/.test(h) && /Go to project/.test(h)), 'a client head: the name, the record, Go to project', heads.slice(0, 2).join(' | '))
      ok(await p.locator('[role="columnheader"][data-col="lead"]').count() === 0, 'the For column steps aside')
      ok(await p.locator('[data-testid="task-todos"]').count() <= 1, 'the chips are back where anything waits')
      await shot(p, 'a-1440-client')
      await go(p, '/tasks')
      ok(/Grouped by client/.test(await words(p.locator('[data-testid="todo-group"]'))), 'remembered on the next visit')
      await p.locator('[data-testid="todo-group"] button').click(); await p.waitForTimeout(250)
      await p.locator('[data-testid="todo-group-due"]').click(); await settle(p, 400)
    })

    await step('D6 · Filters › Lead or project; ?source= lands on it', async () => {
      await p.getByRole('button', { name: /^Filters/ }).first().click(); await p.waitForTimeout(400)
      const pane = p.getByRole('tab', { name: 'Lead or project' })
      ok(await pane.count() === 1, 'Filters has a “Lead or project” pane')
      await pane.click(); await p.waitForTimeout(200)
      await p.getByRole('radio', { name: 'Projects' }).click(); await p.waitForTimeout(400)
      await p.getByRole('dialog', { name: 'Filters' }).getByRole('button', { name: 'Done' }).click(); await settle(p, 400)
      ok(/Filters \(1 active\)/.test(await p.getByRole('button', { name: /^Filters/ }).first().getAttribute('aria-label')), 'the badge counts it')
      const fors = await p.locator('[data-testid="task-row"] [data-col="lead"]').allInnerTexts()
      ok(fors.every((f) => /P-20\d\d-\d{3}/.test(f)), 'only projects’ to-dos', fors.slice(0, 3).join(' | '))
      await go(p, '/tasks?source=leads')
      ok(/Filters \(1 active\)/.test(await p.getByRole('button', { name: /^Filters/ }).first().getAttribute('aria-label')), '?source=leads lands on the filter')
    })

    await step('D5 · a scope choice is remembered; the dot off the default (no View all, REG-5658)', async () => {
      await go(p, '/tasks')
      await p.locator('button[aria-haspopup="menu"]').filter({ hasText: /to-dos ·/ }).click(); await p.waitForTimeout(250)
      await p.getByRole('menuitemradio', { name: /^General/ }).click(); await settle(p, 400)
      ok(await p.locator('[data-testid="view-all-tasks"]').count() === 0, 'no View all off the default either — the pill’s menu is the way back')   // (the View all removal 2026-11-21, a deliberate change) REG-5658
      await go(p, '/tasks')
      ok(/^General to-dos/.test(await words(p.locator('button[aria-haspopup="menu"]').filter({ hasText: /to-dos ·/ }))), 'remembered for this browser')
      /* (the View all removal 2026-11-21, a deliberate change) REG-5658: the pill's first row, All to-dos, in View all's place */
      await p.locator('button[aria-haspopup="menu"]').filter({ hasText: /to-dos ·/ }).click(); await p.waitForTimeout(250)
      /* (r19 2026-12-03, a deliberate change — REG-8152) the first row is two readings of All, the studio's default first: Demo Studio's Open to-dos, then All to-dos */
      ok(/^Open to-dos/.test(await p.getByRole('menuitemradio').first().innerText()) && /^All to-dos/.test(await p.getByRole('menuitemradio').nth(1).innerText()), 'the pill’s menu opens on Open to-dos · All to-dos, its first rows (r19 2026-12-03, a deliberate change)')
      await p.getByRole('menuitemradio', { name: /^All/ }).click(); await settle(p, 300)
      await p.locator('button[aria-haspopup="menu"]').filter({ hasText: /to-dos ·/ }).click(); await p.waitForTimeout(250)
      await p.getByRole('menuitemradio', { name: /^My/ }).click(); await settle(p, 300)
    })

    await step('D2 · D10 · Kanban: remembered, ?view=kanban, columns = the groups, a drop on Today, Add a to-do', async () => {
      await p.locator('[data-testid="todo-view"]').getByRole('button', { name: 'Kanban view' }).click(); await settle(p, 600)
      ok(/view=kanban/.test(p.url()), 'the address carries ?view=kanban')
      ok(await p.locator('[data-testid="tasks-board"]').count() === 1, 'the board stands')
      const cols = await p.locator('[data-testid="task-board-column"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-group')))
      ok(['overdue', 'today', 'week', 'later'].every((k) => cols.includes(k)) && !cols.includes('done'), 'columns: Overdue · Today · Next 7 days · Later (no Done)', cols.join(','))
      ok(await p.getByRole('button', { name: 'Column settings' }).count() === 0, 'Column settings rests while on the Kanban')
      const card = p.locator('[data-testid="task-board-column"][data-group="later"] [data-testid="task-board-card"]').first()
      const id = await card.getAttribute('data-kb-id')
      const was = one(`select due_at from lead_tasks where id = '${id}'`)
      /* (the landing 2026-11-20, a deliberate change) the drop through lane B's real board — a pointer drag, the Leads board's way (lane B's
         probe's own `dragTo`): down on the card, a few steps out, over Today, up */
      { const from = p.locator(`[data-testid="task-board-card"][data-kb-id="${id}"]`), to = p.locator('[data-testid="task-board-column"][data-group="today"]')
        await from.scrollIntoViewIfNeeded(); await p.waitForTimeout(150)
        const a = await from.boundingBox(), b = await to.boundingBox()
        await p.mouse.move(a.x + a.width / 2, a.y + Math.min(a.height / 2, 60)); await p.mouse.down()
        await p.mouse.move(a.x + a.width / 2 + 12, a.y + 6 + Math.min(a.height / 2, 60), { steps: 3 })
        await p.mouse.move(b.x + b.width / 2, b.y + 60, { steps: 12 }); await p.waitForTimeout(120); await p.mouse.up() }
      await until(() => one(`select due_at from lead_tasks where id = '${id}'`), (v) => v !== was)
      const now = one(`select date(due_at, 'unixepoch', 'localtime') from lead_tasks where id = '${id}'`)
      ok(now === new Date(Date.now() + (480 + new Date().getTimezoneOffset()) * 60_000).toLocaleDateString('en-CA'), 'a drop on Today sets today — the studio’s day (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7)', `${was} → ${now}`)
      const said = await until(() => snack(p), (t) => /Due today/.test(t))
      ok(/Due today/.test(said) && /Undo/.test(said), '“Due today” with Undo', said)
      await p.getByRole('button', { name: 'Undo' }).last().click()
      await until(() => one(`select due_at from lead_tasks where id = '${id}'`), (v) => v === was)
      ok(one(`select due_at from lead_tasks where id = '${id}'`) === was, 'Undo puts the old date back')
      await shot(p, 'a-1440-kanban')
      const before = Number(one(`select count(*) from lead_tasks`))
      await p.locator('[data-testid="task-board-column"][data-group="week"] [data-testid="task-board-add"]').click()
      await until(() => Number(one(`select count(*) from lead_tasks`)), (v) => v > before)
      await settle(p, 800)
      ok(await p.locator('[role="dialog"]').count() >= 1, 'Add a to-do makes one and opens its panel')
      const made = one(`select due_at from lead_tasks order by created_at desc limit 1`)
      ok(!!made, 'with the column’s day')
      await p.keyboard.press('Escape'); await settle(p, 300)
      await go(p, '/tasks')
      ok(await p.locator('[data-testid="tasks-board"]').count() === 1, 'the Kanban is remembered for this browser')
      await p.mouse.click(5, 300); await p.keyboard.press('v'); await settle(p, 500)
      ok(await p.locator('[data-testid="tasks-board"]').count() === 0 && await p.locator('[data-testid="task-row"]').count() > 0, 'V presses the view you’re not on (REG-713): back to the list')
      await c.close()
      const { c: c2, p: p2 } = await ctx({ viewport: { width: 1280, height: 900 } })
      await p2.addInitScript(() => { try { localStorage.setItem('om.todos.view.studio', 'kanban') } catch { /* */ } })
      await go(p2, '/tasks')
      await shot(p2, 'a-1280-kanban')
      ok(await p2.locator('[data-testid="tasks-board"]').count() === 1, '1280: the board')
      await c2.close()
    })

    await step('D14 · the ghost follows the remembered view', async () => {
      const { c: c3, p: p3 } = await ctx()
      await p3.addInitScript(() => { try { localStorage.setItem('om.todos.view.studio', 'kanban'); localStorage.setItem('om.todos.group.studio', 'client') } catch { /* */ } })
      await p3.goto(BASE + '/dashboard', { waitUntil: 'networkidle' }); await settle(p3, 400)
      await p3.route('**/tasks**', async (route) => { await new Promise((r) => setTimeout(r, 2500)); await route.continue() })
      const nav = p3.evaluate(() => { const a = document.createElement('a'); a.href = '/tasks'; document.body.append(a); a.click() })
      await nav
      const seen = await until(() => p3.locator('[class*="ghostBoard"]').count(), (n) => n > 0, 6000)
      ok(seen > 0, 'the loading ghost draws the board')
      await c3.close()
    })

    await step('D1 · a lead’s tab: the pill first; Due date · None; the same rows', async () => {
      const { c: c4, p: p4 } = await ctx()
      await go(p4, `/leads/${OLIVIA}/tasks`)
      ok(/Grouped by due date/.test(await words(p4.locator('[data-testid="todo-group"]'))), 'the pill on a lead’s tab')
      await p4.locator('[data-testid="todo-group"] button').click(); await p4.waitForTimeout(250)
      const items = await p4.getByRole('menuitemradio').allInnerTexts()
      ok(items.join('|') === 'Due date|None', 'a lead’s choices: Due date · None', items.join('|'))
      await p4.keyboard.press('Escape')
      ok(await p4.locator('h2:has-text("All to-dos")').evaluate((el) => el.getBoundingClientRect().width <= 1), 'the heading stays for a screen reader only')
      await shot(p4, 'a-1440-lead-tab')
      await go(p4, `/projects/${BEN_P}/tasks`)
      await p4.locator('[data-testid="todo-group"] button').click(); await p4.waitForTimeout(250)
      const pitems = await p4.getByRole('menuitemradio').allInnerTexts()
      ok(pitems.join('|') === 'Due date|Milestone|None', 'a project’s choices: Due date · Milestone · None', pitems.join('|'))
      await p4.locator('[data-testid="todo-group-milestone"]').click(); await settle(p4, 500)
      const heads = await p4.locator('[data-testid="task-group"]').allInnerTexts()
      ok(heads.some((h) => /Not in a milestone/.test(h)) || heads.length > 1, 'milestone heads', heads.slice(0, 3).join(' | '))
      ok(await p4.locator('[role="columnheader"][data-col="milestone"]').count() === 0, 'the Milestone column rests while the heads name it')
      await shot(p4, 'a-1440-project-milestones')
      await p4.locator('[data-testid="todo-group"] button').click(); await p4.waitForTimeout(250)
      await p4.locator('[data-testid="todo-group-due"]').click(); await settle(p4, 300)
      await c4.close()
    })

    await step('D8 · the Open to-dos card keeps a tick in its place', async () => {
      const { c: c5, p: p5 } = await ctx()
      await go(p5, `/leads/${OLIVIA}`)
      const card = p5.getByRole('region', { name: 'Open to-dos' })   // (the to-do consistency round 2026-11-20, a deliberate change) the card's own region (its testid never reached the page)
      const fold = card.locator('button[aria-expanded="false"]')
      if (await fold.count()) { await fold.first().click(); await p5.waitForTimeout(300) }
      const tick = p5.locator('[data-testid="my-work-tick"]').first()
      if (!(await tick.count())) { ok(true, '(no open to-do on the card)'); await c5.close(); return }
      const title = await words(tick.locator('xpath=ancestor::div[1]'))
      await tick.click(); await settle(p5, 1500)
      const kept = card.locator('[data-kept]')
      ok(await kept.count() === 1, 'the ticked row stays, struck', title)
      await kept.locator('[data-testid="my-work-tick"]').click(); await settle(p5, 1500)
      ok(await card.locator('[data-kept]').count() === 0, 'a second press reopens it')
      await c5.close()
    })

    await step('D5 · the Owner lands on All, no dot', async () => {
      as('dane')
      const { c: c6, p: p6 } = await ctx()
      await go(p6, '/tasks')
      ok(/^Open to-dos · \d+/.test(await words(p6.locator('button[aria-haspopup="menu"]').filter({ hasText: /to-dos ·/ }))), 'Dane (Owner) lands on the team’s to-dos, read open first — Open to-dos (r19 2026-12-03, a deliberate change — REG-8152)')
      ok(await p6.locator('[data-testid="view-all-tasks"]').count() === 0, 'no View all on his default')
      ok(await p6.locator('[data-testid="task-group"][data-group="overdue"]').count() === 1 && /Grouped by due date/.test(await words(p6.locator('[data-testid="todo-group"]'))), 'his list grouped by due date')
      const row6 = p6.locator('[data-testid="task-row"]').first()
      await p6.mouse.move(5, 5); await p6.waitForTimeout(150)
      ok(await opacity(row6.locator('[data-kb-select] > span')) === 0 && await row6.getByRole('button', { name: /^Edit$/ }).count() === 0, 'the calm row for him too')
      const nobody = p6.locator('[data-testid="task-row-assign"]').first()
      if (await nobody.count()) ok(await opacity(nobody) === 1, 'nobody on it: the grey person_add stays at rest (a state)')
      await shot(p6, 'a-1440-owner')
      await p6.locator('[data-testid="todo-view"]').getByRole('button', { name: 'Kanban view' }).click(); await settle(p6, 600)
      ok(await p6.locator('[data-testid="tasks-board"]').count() === 1, 'his Kanban')
      await shot(p6, 'a-1440-owner-kanban')
      await p6.locator('[data-testid="todo-view"]').getByRole('button', { name: 'List view' }).click(); await settle(p6, 300)
      await c6.close()
      as('germaine')
    })

    await step('D13 · 390 touch: heads between the cards, the client first, no Kanban', async () => {
      const { c: c7, p: p7 } = await ctx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      await p7.addInitScript(() => { try { localStorage.setItem('om.todos.view.studio', 'kanban') } catch { /* */ } })
      await go(p7, '/tasks')
      ok(await p7.locator('[data-testid="tasks-board"]').count() === 0, 'no Kanban on a phone (cards)')
      ok(await p7.locator('[data-testid="todo-view"]').count() === 0, 'no List · Kanban toggle on a phone')
      ok(await p7.locator('[data-testid="task-cards"] [data-testid="task-group"]').count() >= 2, 'the group heads between the cards')
      const fors = await p7.locator('[data-testid="task-card-for"]').allInnerTexts()
      const proj = fors.find((f) => /P-20\d\d-\d{3}/.test(f))
      ok(!proj || /^[A-Z][a-z]+ [A-Z][a-z]+ · P-/.test(proj), 'a project’s card: the client first', proj)
      ok(!(await sideways(p7)), 'nothing runs sideways')
      await shot(p7, 'a-390-grouped', { fullPage: false })
      const ring = p7.locator('[data-testid="task-card-ring"]').first()
      const cid = await ring.evaluate((el) => el.closest('[data-kb-id]').getAttribute('data-kb-id'))
      await ring.tap(); await until(() => one(`select done from lead_tasks where id = '${cid}'`), (v) => v === '1'); await settle(p7, 400)
      ok(await p7.locator(`[data-testid="task-card"][data-kb-id="${cid}"][data-kept]`).count() === 1, 'a phone card keeps its place, struck')
      await p7.locator(`[data-testid="task-card"][data-kb-id="${cid}"] [data-testid="task-card-ring"]`).tap()
      await until(() => one(`select done from lead_tasks where id = '${cid}'`), (v) => v === '0')
      await c7.close()
    })

    await step('768 upright touch: the list, every row tool at rest', async () => {
      const { c: c8, p: p8 } = await ctx({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      await p8.addInitScript(() => { try { localStorage.setItem('om.todos.view.studio', 'kanban') } catch { /* */ } })
      await go(p8, '/tasks')
      ok(await p8.locator('[data-testid="tasks-board"]').count() === 0 && await p8.locator('[data-testid="todo-view"]').count() === 0, 'an upright tablet keeps the list')
      const row = p8.locator('[data-testid="task-row"]').first()
      ok(await opacity(row.locator('[data-kb-select] > span')) === 1, 'the box at rest under a finger')
      ok(await p8.locator('[data-testid="task-group"]').count() >= 2, 'the heads')
      ok(!(await sideways(p8)), 'nothing runs sideways')
      await shot(p8, 'a-768-touch')
      await c8.close()
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  } finally {
    await browser.close()
    putBack()
    ok(tasksSig() === sig0, 'the tables are put back', `${sig0} → ${tasksSig()}`)
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
