// The bug-hunt over 19–21 Nov's builds · fix lane FX1 — the to-dos work (Vicky: "go through all the builds that we did and fix bugs and
// production ready"; the findings R1-1 … R1-21 in .claude/calm-build/bughunt/R1.md). One block per finding; each fails on the base and passes
// after the fix:
//  R1-1   the in-place panel's loader holds Accounting and Marketing to their To-dos' reach (never a record's whole list), and its Open in
//         To-dos lands where the role may go
//  R1-2   Your day lets go of a tick once the server agrees — a reopen in the to-do's own panel reads as open
//  R1-3   the Kanban's new to-do: Undo leaves no "deleted" line and no bell row behind
//  R1-4   folding a group lets go of the ticks inside it (the bulk bar never acts on rows out of sight)
//  R1-5   Company › Templates › To-dos keeps to Who sees leads (its pickers' list, "From a lead's to-dos" on the server)
//  R1-6   Save as a template › Existing template asks the template's own rule; a blank name is the default one
//  R1-8   ⌘K finds Marketing only what their To-dos shows (never a project's to-dos)
//  R1-9   the to-do chips count a to-do ticked this visit at once
//  R1-10  after 5 pm a Today add starts still ahead (pure, through tsx)
//  R1-11  a studio to-do's panel lists no file of a lead out of reach, and attachFiles refuses a file from another lead
//  R1-12  a write to a to-do deleted elsewhere says so (never "To-do updated")
//  R1-13  the tag actions refuse a blank name, keep one tag per name, cap the length
//  R1-14  Choose a template: a refused "Make it my usual" lets go of its chip
//  R1-15  the template editor's panel takes the Due focus only for the row whose Due was pressed
//  R1-16  Undo of "Use as my usual" after the old set was deleted clears the mark (never "Couldn't undo")
//  R1-17  applying a template gone, deleted or emptied answers its rule in words
//  R1-18  the Delete confirm never names a deactivated member as a template's usual user
//  R1-19  a template's 61st to-do is refused in words (the editor stops at 60) — never dropped after "Saved"
//  R1-20  Choose a template: the caret stays in the dialog after "Make it my usual"
//  R1-21  the "Lead or project" picker names a returning client's lead and project apart, and adds to the one picked
// Server actions are called by name through the build's own manifest (.next/server/server-reference-manifest.json) — a hand-made call, as the
// findings name them. Run against `next start` on the lane's scratch DB — never local.db. What it writes is put back from a copy taken at the start.
// R1-8 (⌘K for Marketing) proved not a defect: the search's carried-tab rewrite already sends a Won lead's to-do to its project's tab and the
// role's own gate drops it — its checks stay here as a guard, green before and after. R1-7 is a question for Vicky (not built).
// Usage: NODE_PATH=<repo>/node_modules node verify-fx1.cjs <port> <scratch.db> [shotDir]   (NEXT_DIR=<a build's .next> to read another build)
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-fx1.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const REPO = path.resolve(__dirname, '../../..')
const NEXT = process.env.NEXT_DIR || path.join(REPO, '.next')
const dir = dirArg || path.join(__dirname, 'shots-fx1')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const num = (q) => Number(one(q) || 0)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1200) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const secs = (d) => Math.floor(d.getTime() / 1000)
const today = (h, m = 0) => { const d = new Date(); d.setHours(h, m, 0, 0); return d }
/* the Dashboard's day is the studio's (Asia/Singapore — lib/dashboard/inbox.ts `studioDayStart`), whatever the machine's clock: noon of it */
const DAY_MS = 86_400_000, SGT_MS = 8 * 3_600_000
const studioNoon = () => new Date(Math.floor((Date.now() + SGT_MS) / DAY_MS) * DAY_MS - SGT_MS + 12 * 3_600_000)

/* the build's own action ids, by file and name — a call made by hand, as the findings describe */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(NEXT, 'server/server-reference-manifest.json'), 'utf8')).node
const aid = (file, name) => { const e = Object.entries(MANIFEST).find(([, v]) => v.filename === file && v.exportedName === name); if (!e) throw new Error(`no action ${file} ${name}`); return e[0] }
const TA = 'app/leads/tasks-actions.ts'
/** Call a server action from the page (its cookies are the signed-in member's); answers the status, the raw text and the value of row 1. */
async function call(page, file, name, args) {
  const r = await page.evaluate(async ({ id, args }) => {
    const res = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, 'Content-Type': 'text/plain;charset=UTF-8', Accept: 'text/x-component' }, body: JSON.stringify(args) })
    return { status: res.status, text: await res.text() }
  }, { id: aid(file, name), args })
  const line = r.text.split('\n').find((l) => l.startsWith('1:'))
  let value
  try { value = line ? JSON.parse(line.slice(2)) : undefined } catch { value = line ? line.slice(2) : undefined }
  return { ...r, value }
}
const refused = (r) => r.status === 200 && r.value && typeof r.value === 'object' && typeof r.value.error === 'string' && r.value.error.length > 0

/* the tables a write here touches — copied now, put back at the end */
const TABLES = ['lead_tasks', 'task_assignees', 'task_tags', 'task_attachments', 'task_comments', 'lead_events', 'notifications', 'notification_outbox', 'tags', 'task_templates', 'template_tasks', 'settings', 'members', 'lead_files', 'leads', 'lead_assignees']
const BACKUP = DB.replace(/\.db$/, '') + `.fx1-${process.pid}.bak`
const you0 = one(`select id from members where is_you = 1`)
fs.copyFileSync(DB, BACKUP)
function putBack() {
  const stmts = ['PRAGMA foreign_keys = OFF;', `ATTACH '${BACKUP}' AS b;`, 'BEGIN;', ...TABLES.flatMap((t) => [`DELETE FROM main.${t};`, `INSERT INTO main.${t} SELECT * FROM b.${t};`]), `UPDATE members SET is_you = (id = '${you0}');`, 'COMMIT;', 'DETACH b;']
  const f = path.join(path.dirname(DB), `fx1-${process.pid}.sql`)
  fs.writeFileSync(f, stmts.join('\n'))
  execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`)
  fs.unlinkSync(f); fs.unlinkSync(BACKUP)
}
const sig = () => sql(`select count(*), sum(done) from lead_tasks`) + '|' + sql(`select count(*) from lead_events`) + '|' + sql(`select count(*) from task_templates`) + '|' + sql(`select count(*) from tags`)
const sig0 = sig()

const leadOf = (name) => one(`select id from leads where name = '${name}' and deleted_at is null and direct = 0 limit 1`)
const BEN = leadOf('Benjamin Han'), FARAH = leadOf('Farah Ahmad'), SERENA = leadOf('Serena Koh'), MUTHU = leadOf('Muthu Vinay')
const BEN_P = one(`select id from projects where lead_id = '${BEN}' and deleted_at is null`)
const BEN_NO = one(`select number from projects where id = '${BEN_P}'`)
const taskOf = (lead, title) => one(`select id from lead_tasks where lead_id = '${lead}' and title = '${title}'`)
const QUARTZ = taskOf(BEN, 'Install the quartz countertop'), WARDROBE = taskOf(BEN, 'Install the master wardrobe')
const SERENA_T = one(`select id from lead_tasks where lead_id = '${SERENA}' and done = 0 limit 1`)
const FARAH_T = one(`select id from lead_tasks where lead_id = '${FARAH}' and done = 0 limit 1`)
/* (the sales demo 2026-12-01, a deliberate change) the demo's task templates carry real names now ("New lead follow-up", "Book the first meeting"), no
   longer "Leads Template" and "Template 1" — the probe reads the three-step one and the one-step one by what they are, and uses their names */
const stepsTpl = (n) => one(`select t.id from task_templates t where t.deleted_at is null and (select count(*) from template_tasks s where s.template_id = t.id) = ${n} order by t.created_at limit 1`)
const LEADS_TPL = stepsTpl(3)
const TPL1 = stepsTpl(1)
const LEADS_NAME = one(`select name from task_templates where id = '${LEADS_TPL}'`), TPL1_NAME = one(`select name from task_templates where id = '${TPL1}'`)
/* (the sales demo 2026-12-01, a deliberate change) the names no longer share the word "Template": the search that reaches every folder is a letter both names hold */
const SEARCH = [...LEADS_NAME.toLowerCase()].find((ch) => /[a-z]/.test(ch) && TPL1_NAME.toLowerCase().includes(ch)) ?? 'e'
const STUDIO_T = 'studio-task-samples'
const now = () => Math.floor(Date.now() / 1000)
const addTask = (id, lead, title, due, members = ['dane'], done = 0) => {
  sql(`insert into lead_tasks (id, lead_id, title, kind, due_at, done, created_at, creator_id, seen_at, updated_at) values ('${id}', ${lead ? `'${lead}'` : 'null'}, '${title}', 'General', ${due == null ? 'null' : due}, ${done}, ${now()}, 'dane', ${now()}, ${now()})`)
  for (const m of members) sql(`insert into task_assignees (task_id, member_id) values ('${id}', '${m}')`)
}
const addTemplate = (id, name, steps) => {
  sql(`insert into task_templates (id, name, keep_members, keep_description, created_at, created_by, updated_at) values ('${id}', '${name}', 1, 1, ${now()}, 'dane', ${now()})`)
  for (let i = 0; i < steps; i++) sql(`insert into template_tasks (id, template_id, title, kind, sort_order, member_ids, tag_ids) values ('${id}-s${i}', '${id}', 'Step ${i + 1}', 'General', ${i}, '[]', '[]')`)
}

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  const ctx = async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(e.message)); return { c, p } }
  const panel = (p) => p.locator('aside[role="dialog"]').filter({ has: p.locator('[data-testid="panel-title"]') }).first()
  try {
    if (!BEN || !BEN_P || !QUARTZ || !WARDROBE || !FARAH || !SERENA || !MUTHU || !SERENA_T || !LEADS_TPL || !TPL1) throw new Error('the demo records the probe reads are missing')
    const { c, p } = await ctx()

    /* ── R1-1 · the in-place panel's loader, Accounting and Marketing ── */
    await step('R1-1 · Accounting reads only their own to-dos through the in-place panel', async () => {
      sql(`insert or ignore into task_assignees (task_id, member_id) values ('${QUARTZ}', 'priya')`)
      sql(`update lead_tasks set due_at = ${secs(studioNoon())}, done = 0 where id = '${QUARTZ}'`)
      as('priya')
      await go(p, '/dashboard')
      const other = await call(p, 'app/leads/task-panel-actions.ts', 'loadTaskPanel', [WARDROBE])
      ok(refused(other), 'a project to-do that isn’t theirs is refused', `${other.status} ${other.text.slice(0, 160)}`)
      ok(!other.text.includes('Hang the bedroom doors'), 'and none of the project’s list reaches the browser')
      const own = await call(p, 'app/leads/task-panel-actions.ts', 'loadTaskPanel', [QUARTZ])
      ok(own.status === 200 && !refused(own) && own.text.includes('Install the quartz countertop'), 'their own to-do opens', `${own.status} ${own.text.slice(0, 120)}`)
      ok(!own.text.includes('Install the master wardrobe') && !own.text.includes('Two coats, then the touch-up check'), 'its answer holds their to-dos only — never the project’s other 18')
      ok(/"home":"\/tasks"/.test(own.text), 'its home is the To-dos place (Accounting doesn’t open a project’s To-dos)', (own.text.match(/"home":"[^"]*"/) || ['no home'])[0])
      const row = p.locator(`[data-testid="day-open"][data-todo="${QUARTZ}"]`).first()
      ok(await row.count() > 0, 'Your day lists it')
      if (await row.count()) {
        await row.click()
        const pn = panel(p)
        await pn.waitFor({ state: 'visible' })
        await pn.getByRole('button', { name: /^Open in / }).click()
        await p.waitForURL((u) => u.pathname === '/tasks', { timeout: 8000 }).catch(() => {})
        await settle(p, 900)
        const u = new URL(p.url())
        ok(u.pathname === '/tasks' && u.searchParams.get('open') === QUARTZ, 'Open in To-dos lands on the To-dos place with the to-do open', p.url())
        ok(!(await p.getByText(/don’t have access/i).count()), 'never on the access gate')
        await shot(p, 'r1-1-accounting-open-in')
      }
    })
    await step('R1-1 · Marketing never reads a project’s to-dos; a lead’s still open', async () => {
      as('nurul')
      await go(p, '/dashboard')
      const proj = await call(p, 'app/leads/task-panel-actions.ts', 'loadTaskPanel', [WARDROBE])
      ok(refused(proj) && !proj.text.includes('Hang the bedroom doors'), 'a Won lead’s (a project’s) to-do is refused', `${proj.status} ${proj.text.slice(0, 120)}`)
      const lead = await call(p, 'app/leads/task-panel-actions.ts', 'loadTaskPanel', [FARAH_T])
      ok(lead.status === 200 && !refused(lead) && new RegExp(`"home":"/leads/${FARAH}/tasks"`).test(lead.text), 'a lead’s to-do opens, its home the lead’s To-dos', lead.text.slice(0, 160))
    })

    /* ── R1-8 · ⌘K for Marketing ── */
    await step('R1-8 · ⌘K finds Marketing a lead’s to-dos, never a project’s', async () => {
      as('nurul')
      const proj = await call(p, 'app/search/actions.ts', 'globalSearch', [{ query: 'master wardrobe', scope: 'all' }])
      ok(proj.status === 200 && !proj.text.includes('Install the master wardrobe'), 'a project’s to-do isn’t found', proj.text.slice(0, 200))
      const byName = await call(p, 'app/search/actions.ts', 'globalSearch', [{ query: 'HDB 5-Room', scope: 'all' }])
      ok(!/Install the (quartz|master)|Hang the bedroom doors/.test(byName.text), 'nor by the project’s name')
      const title = one(`select title from lead_tasks where id = '${SERENA_T}'`)
      const lead = await call(p, 'app/search/actions.ts', 'globalSearch', [{ query: title, scope: 'all' }])
      ok(lead.text.includes(title), 'a lead’s to-do is still found', title)
    })

    /* ── R1-2 · Your day after a reopen in the panel ── */
    await step('R1-2 · Your day reads a to-do reopened in its own panel as open', async () => {
      as('dane')
      addTask('fx1-day', BEN, 'FX1 day row', secs(studioNoon()))
      await go(p, '/dashboard')
      const R = () => p.locator('[data-testid="day-row"][data-key="task:fx1-day"]').first()
      ok(await R().count() > 0, 'the row is on Your day')
      await R().locator('[data-testid="day-tick"]').click()
      await until(async () => num(`select done from lead_tasks where id = 'fx1-day'`), (v) => v === 1)
      await settle(p, 900)
      ok((await R().getAttribute('data-done')) !== null, 'ticked: it reads done')
      await R().locator('[data-testid="day-open"]').click()
      const pn = panel(p)
      await pn.waitFor({ state: 'visible' })
      await pn.getByRole('button', { name: /^Completed$/ }).click()
      await until(async () => num(`select done from lead_tasks where id = 'fx1-day'`), (v) => v === 0)
      await settle(p, 1200)
      await p.keyboard.press('Escape'); await settle(p, 800)
      ok(num(`select done from lead_tasks where id = 'fx1-day'`) === 0, 'the panel reopened it on the record')
      ok((await R().getAttribute('data-done')) === null, 'the row reads open — no leftover tick', String(await R().getAttribute('data-done')))
      ok((await R().locator('[data-testid="day-tick"]').getAttribute('aria-pressed')) === 'false', 'its ring is not pressed')
      await shot(p, 'r1-2-your-day-reopened')
    })

    /* ── R1-3 · the Kanban's Undo ── */
    await step('R1-3 · Undo of the Kanban’s new to-do leaves nothing behind', async () => {
      as('dane')
      const deletedBefore = num(`select count(*) from lead_events where lead_id = '${FARAH}' and kind = 'task_deleted'`)
      await go(p, `/leads/${FARAH}/tasks?view=kanban`)
      const t0 = now() - 2
      await p.locator('[data-testid="task-board-add"]').first().click()
      const id = await until(async () => one(`select id from lead_tasks where lead_id = '${FARAH}' and created_at >= ${t0} and title = 'Follow up' order by created_at desc limit 1`), (v) => !!v)
      ok(!!id, 'a to-do is made at once')
      ok(num(`select count(*) from notifications where kind = 'task_assigned' and href like '%open=${id}%'`) > 0, 'the lead’s members heard of it (a bell row)')
      await p.keyboard.press('Escape'); await settle(p, 500)
      await p.getByRole('button', { name: 'Undo' }).first().click()
      await until(async () => num(`select count(*) from lead_tasks where id = '${id}'`), (v) => v === 0)
      await settle(p, 800)
      ok(num(`select count(*) from lead_tasks where id = '${id}'`) === 0, 'Undo took it away')
      ok(num(`select count(*) from lead_events where lead_id = '${FARAH}' and kind = 'task_deleted'`) === deletedBefore, 'no “deleted” line in Activity', `${deletedBefore} → ${num(`select count(*) from lead_events where lead_id = '${FARAH}' and kind = 'task_deleted'`)}`)
      ok(num(`select count(*) from notifications where href like '%open=${id}%'`) === 0, 'and the members’ bell rows went with it')
    })

    /* ── R1-4 · a fold lets go of its ticks ── */
    await step('R1-4 · folding a group lets go of the ticks inside it', async () => {
      as('dane')
      for (const k of ['a', 'b', 'c']) addTask(`fx1-late-${k}`, FARAH, `FX1 late ${k}`, secs(today(10)) - 3 * 86400)
      await go(p, '/tasks?group=due&scope=all')
      for (const k of ['a', 'b']) {
        const row = p.locator('[data-testid="task-row"]').filter({ hasText: `FX1 late ${k}` }).first()
        await row.hover()
        await row.getByRole('checkbox', { name: `Select FX1 late ${k}` }).click({ force: true })
        await settle(p, 200)
      }
      const bar = p.locator('[role="toolbar"][aria-label$="selected"]').first()
      ok((await bar.getAttribute('aria-label').catch(() => '')) === '2 selected', 'two ticked: the bar says so', await bar.getAttribute('aria-label').catch(() => 'no bar'))
      const g = await p.locator('[data-testid="task-row"]').filter({ hasText: 'FX1 late a' }).first().evaluate((el) => { let x = el.previousElementSibling; while (x && x.getAttribute('data-testid') !== 'task-group') x = x.previousElementSibling; return x?.getAttribute('data-group') ?? null })
      await p.locator(`[data-testid="task-group"][data-group="${g}"] [data-testid="task-group-fold"]`).click()
      await settle(p, 500)
      const left = await p.locator('[role="toolbar"][aria-label$="selected"]').count()
      ok(left === 0, 'folded: nothing out of sight stays ticked — the bar is gone', left ? await p.locator('[role="toolbar"][aria-label$="selected"]').first().getAttribute('aria-label') : '')
      await shot(p, 'r1-4-folded')
    })

    /* ── R1-9 · the chips count a tick at once ── */
    await step('R1-9 · a to-do chip counts a to-do ticked this visit at once', async () => {
      as('dane')
      await go(p, '/tasks?group=client&scope=all')
      /* (r19 2026-12-03, a deliberate change — REG-8142) the to-do chips are the needs strip's pills, spelled out: "Overdue · n" */
      const chip = p.getByTestId('task-todo-overdue').first()
      const read = async () => Number(((await chip.innerText().catch(() => '')) ?? '').match(/· (\d+)/)?.[1] ?? NaN)
      const n0 = await read()
      ok(Number.isFinite(n0) && n0 >= 1, 'the Overdue chip counts', String(n0))
      const ring = p.locator('[data-testid="task-row"]').filter({ hasText: 'FX1 late c' }).first().locator('[data-testid="task-ring"]')
      await ring.click()
      await until(async () => num(`select done from lead_tasks where id = 'fx1-late-c'`), (v) => v === 1)
      await settle(p, 900)
      const n1 = await read()
      ok(n1 === n0 - 1, 'ticked: the chip says one fewer at once', `${n0} → ${n1}`)
      ok(await p.locator('[data-testid="task-row"]').filter({ hasText: 'FX1 late c' }).count() === 1, 'and the ticked row keeps its place (D8)')
    })

    /* ── R1-5 · R1-11 · Who sees leads on the templates page and the studio to-do's panel ── */
    const visBefore = one(`select value from settings where key = 'lead_visibility'`)
    sql(`insert into settings (key, value, updated_at) values ('lead_visibility', '"assigned"', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
    sql(`insert into lead_files (id, lead_id, kind, name, created_at) values ('fx1-file', '${MUTHU}', 'pdf', 'FX1-secret-plan.pdf', ${now()})`)
    await step('R1-5 · Company › Templates › To-dos keeps to Who sees leads', async () => {
      as('germaine')
      await go(p, '/company/templates/tasks')
      const html = await p.content()
      ok(!html.includes('Muthu Vinay'), 'a lead Germaine can’t open isn’t in the page’s picker list')
      ok(html.includes('Serena Koh'), 'her own lead is')
      const n0 = num(`select count(*) from task_templates`)
      const r = await call(p, 'app/company/task-templates-actions.ts', 'createTaskTemplate', [{ source: { kind: 'lead', leadId: MUTHU } }])
      ok(refused(r), '“From a lead’s to-dos” on that lead is refused on the server', `${r.status} ${r.text.slice(0, 160)}`)
      ok(num(`select count(*) from task_templates`) === n0, 'and no template is made from it')
    })
    await step('R1-11 · a studio to-do lists no file of a lead out of reach; attachFiles refuses another lead’s file', async () => {
      as('germaine')
      await go(p, '/tasks')
      const r = await call(p, 'app/leads/task-panel-actions.ts', 'loadTaskPanel', [STUDIO_T])
      ok(r.status === 200 && !refused(r), 'the studio to-do opens')
      ok(!r.text.includes('FX1-secret-plan.pdf'), 'its answer names no file of Muthu Vinay’s')
      const a = await call(p, TA, 'attachFiles', [STUDIO_T, ['fx1-file']])
      ok(refused(a) && num(`select count(*) from task_attachments where file_id = 'fx1-file'`) === 0, 'attaching that file to the studio to-do is refused', a.text.slice(0, 160))
      const b = await call(p, TA, 'attachFiles', [SERENA_T, ['fx1-file']])
      ok(refused(b) && num(`select count(*) from task_attachments where file_id = 'fx1-file'`) === 0, 'and to Serena Koh’s to-do (another lead’s file)', b.text.slice(0, 160))
      const own = one(`select id from lead_files where lead_id = '${SERENA}' and deleted_at is null and kind != 'folder' limit 1`)
      if (own) {
        const c2 = await call(p, TA, 'attachFiles', [SERENA_T, [own]])
        ok(!refused(c2) && num(`select count(*) from task_attachments where task_id = '${SERENA_T}' and file_id = '${own}'`) === 1, 'her lead’s own file still attaches')
      }
    })
    if (visBefore) sql(`update settings set value = '${visBefore.replace(/'/g, "''")}' where key = 'lead_visibility'`); else sql(`delete from settings where key = 'lead_visibility'`)

    /* ── R1-6 · Save as a template › Existing template ── */
    await step('R1-6 · Save as a template into another’s template is refused by its rule; a blank name is the default', async () => {
      as('germaine')
      await go(p, '/tasks')
      const steps0 = num(`select count(*) from template_tasks where template_id = '${LEADS_TPL}'`)
      const r = await call(p, TA, 'saveTemplate', [{ taskIds: [SERENA_T], templateId: LEADS_TPL, keepMembers: false, keepDescription: false }])
      ok(refused(r) && /author, an Owner or an Admin/.test(r.value.error), 'refused in the template’s own words', r.text.slice(0, 160))
      ok(num(`select count(*) from template_tasks where template_id = '${LEADS_TPL}'`) === steps0 && num(`select keep_members from task_templates where id = '${LEADS_TPL}'`) === 1, 'its steps and switches are as they were')
      as('dane')
      const n = await call(p, TA, 'saveTemplate', [{ taskIds: [SERENA_T], name: '   ', keepMembers: true, keepDescription: true }])
      const name = typeof n.value === 'string' ? one(`select name from task_templates where id = '${n.value}'`) : '(none)'
      ok(name === 'Untitled template', 'a blank name saves as “Untitled template”', JSON.stringify(name))
    })

    /* ── R1-12 · a write to a deleted to-do ── */
    await step('R1-12 · a write to a to-do deleted elsewhere says so', async () => {
      as('dane')
      addTask('fx1-gone', FARAH, 'FX1 gone', null)
      sql(`delete from lead_tasks where id = 'fx1-gone'`)
      for (const [fn, args] of [['updateTask', ['fx1-gone', { title: 'x' }]], ['setTaskTags', ['fx1-gone', []]], ['setTaskAssignees', ['fx1-gone', ['dane']]], ['attachFiles', ['fx1-gone', ['x']]]]) {
        const r = await call(p, TA, fn, args)
        ok(refused(r) && /not there any more/.test(r.value.error), `${fn} answers “…is not there any more”`, r.text.slice(0, 120))
      }
    })

    /* ── R1-13 · tags ── */
    await step('R1-13 · the tag actions hold their names on the server', async () => {
      as('dane')
      const n0 = num(`select count(*) from tags`)
      const blank = await call(p, TA, 'createTag', ['   '])
      ok(refused(blank) && num(`select count(*) from tags`) === n0, 'a blank name is refused, nothing stored', blank.text.slice(0, 120))
      const generic = one(`select id from tags where name = 'Generic'`)
      const same = await call(p, TA, 'createTag', ['generic'])
      ok(same.value === generic && num(`select count(*) from tags`) === n0, '“generic” answers the studio’s Generic tag — never a second one', JSON.stringify(same.value))
      const long = await call(p, TA, 'createTag', ['x'.repeat(5000)])
      ok(typeof long.value === 'string' && num(`select length(name) from tags where id = '${long.value}'`) <= 60, 'a 5,000-character name is kept short')
      /* (the sales demo 2026-12-01, a deliberate change) the demo's tags are named for the work now ("Tag 1" is gone): any tag but Generic and Focus is the one renamed, read from the records */
      const tag1 = one(`select id from tags where name not in ('Generic', 'Focus') order by name limit 1`), tag1Name = one(`select name from tags where id = '${tag1}'`)
      const empty = await call(p, TA, 'renameTag', [tag1, ''])
      ok(refused(empty) && one(`select name from tags where id = '${tag1}'`) === tag1Name && !!tag1, 'a rename to nothing is refused', empty.text.slice(0, 120))
      const dup = await call(p, TA, 'renameTag', [tag1, 'FOCUS'])
      ok(refused(dup) && one(`select name from tags where id = '${tag1}'`) === tag1Name && !!tag1, 'a rename onto another tag’s name is refused', dup.text.slice(0, 120))
    })

    /* ── R1-16 · R1-17 · usual to-dos and templates gone ── */
    addTemplate('fx1-t1', 'FX1 one', 1); addTemplate('fx1-t2', 'FX1 two', 1); addTemplate('fx1-empty', 'FX1 empty', 0)
    await step('R1-16 · Undo of “Use as my usual” after the old set went to the trash clears the mark', async () => {
      as('dane')
      sql(`insert into settings (key, value, updated_at) values ('usual_todos', '{"dane":"fx1-t1"}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
      sql(`update task_templates set deleted_at = ${now()} where id = 'fx1-t1'`)
      const r = await call(p, 'app/leads/usual-todos-actions.ts', 'setUsualTodos', ['fx1-t2'])
      ok(r.value && r.value.ok === true && r.value.previous === null, 'the mark answers no set to put back (the old one is deleted)', JSON.stringify(r.value))
      const undo = await call(p, 'app/leads/usual-todos-actions.ts', 'setUsualTodos', [r.value?.previous ?? null])
      ok(!refused(undo) && !one(`select json_extract(value, '$.dane') from settings where key = 'usual_todos'`), 'its Undo lands: the mark is cleared', undo.text.slice(0, 120))
    })
    await step('R1-17 · a template gone, deleted or emptied answers its rule', async () => {
      as('dane')
      const del = await call(p, TA, 'applyTemplate', [FARAH, 'fx1-t1'])
      ok(refused(del) && del.value.error === 'The template is deleted — restore it first', 'a deleted one says so', `${del.status} ${del.text.slice(0, 120)}`)
      const gone = await call(p, TA, 'applyTemplate', [FARAH, 'fx1-nope'])
      ok(refused(gone) && gone.value.error === 'That template is gone', 'a gone one says so', `${gone.status} ${gone.text.slice(0, 120)}`)
      const empty = await call(p, TA, 'applyTemplate', [FARAH, 'fx1-empty'])
      ok(refused(empty) && /first/.test(empty.value.error), 'an emptied one asks for a to-do first — never “0 to-dos added”', `${empty.status} ${empty.text.slice(0, 120)}`)
      as('germaine')
      sql(`insert into settings (key, value, updated_at) values ('lead_visibility', '"assigned"', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
      const reach = await call(p, 'app/company/task-templates-actions.ts', 'addTaskTemplateToLead', ['fx1-t2', MUTHU])
      ok(refused(reach), 'a lead out of reach answers its rule (never “please try again”)', `${reach.status} ${reach.text.slice(0, 120)}`)
      if (visBefore) sql(`update settings set value = '${visBefore.replace(/'/g, "''")}' where key = 'lead_visibility'`); else sql(`delete from settings where key = 'lead_visibility'`)
      as('dane')
    })

    /* ── R1-19 · the 61st to-do ── */
    await step('R1-19 · a template’s 61st to-do is refused in words; the editor stops at 60', async () => {
      as('dane')
      const sixtyOne = Array.from({ length: 61 }, (_, i) => ({ title: `Row ${i + 1}` }))
      const r = await call(p, 'app/company/task-templates-actions.ts', 'saveTaskTemplate', ['fx1-t2', { steps: sixtyOne }])
      ok(refused(r) && /up to 60/.test(r.value.error), 'the save refuses it in words', r.text.slice(0, 140))
      ok(num(`select count(*) from template_tasks where template_id = 'fx1-t2'`) === 1, 'and nothing is dropped or kept half-way')
      const sixty = await call(p, 'app/company/task-templates-actions.ts', 'saveTaskTemplate', ['fx1-t2', { steps: sixtyOne.slice(0, 60) }])
      ok(typeof sixty.value === 'number' && num(`select count(*) from template_tasks where template_id = 'fx1-t2'`) === 60, 'sixty save')
      await go(p, '/templates/tasks/fx1-t2')
      await p.locator('[data-testid="template-add"] [role="link"]').first().click()
      await settle(p, 500)
      ok(await p.getByText('A template holds up to 60 to-dos').count() > 0, 'the editor’s add says the rule')
      ok(await p.locator('[data-testid="template-add-row"]').count() === 0, 'and opens no 61st row')
      await shot(p, 'r1-19-editor-full')
    })

    /* ── R1-18 · the Delete confirm's usual users ── */
    await step('R1-18 · the Delete confirm never names a deactivated member', async () => {
      as('dane')
      sql(`update members set is_active = 0 where id = 'alex'`)
      sql(`insert into settings (key, value, updated_at) values ('usual_todos', '{"dane":"fx1-t2","alex":"fx1-t2"}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
      await go(p, '/templates/tasks/fx1-t2')
      await p.getByRole('button', { name: 'More options' }).first().click()
      await p.getByRole('menuitem', { name: 'Delete' }).click().catch(async () => { await p.getByText('Delete', { exact: true }).last().click() })
      const dlg = p.getByRole('alertdialog').or(p.getByRole('dialog')).last()
      await dlg.waitFor({ state: 'visible' })
      const text = (await dlg.innerText()).replace(/\s+/g, ' ')
      ok(/usual to-dos/i.test(text), 'it says whose usual set it is', text.slice(0, 160))
      ok(!/Alex/.test(text), 'and never names Alex (deactivated)', text.slice(0, 160))
      await p.keyboard.press('Escape')
      sql(`update members set is_active = 1 where id = 'alex'`)
      sql(`delete from settings where key = 'usual_todos'`)
    })

    /* ── R1-15 · the editor's Due focus ── */
    await step('R1-15 · the editor’s panel takes the Due focus only for the row whose Due was pressed', async () => {
      as('dane')
      await go(p, `/templates/tasks/${LEADS_TPL}`)
      const rows = p.locator('[data-testid="template-step"]')
      await rows.nth(0).locator('[data-testid="template-step-due"]').click()
      await settle(p, 700)
      const inDue = () => p.evaluate(() => !!document.activeElement?.closest('[data-testid="template-panel-due-chips"]'))
      ok(await inDue(), 'Due pressed: the presets take the caret')
      await p.keyboard.press('Escape'); await settle(p, 600)
      await rows.nth(1).locator('[data-testid="template-step-title"]').click()
      await settle(p, 800)
      ok(!(await inDue()), 'another row opened by its title: the caret stays where it was put', await p.evaluate(() => document.activeElement?.outerHTML.slice(0, 120)))
    })

    /* ── R1-20 · R1-14 · Choose a template's "Make it my usual" ── */
    await step('R1-20 · R1-14 · Choose a template’s “Make it my usual”: the caret stays in the dialog; a refused mark lets go of its chip', async () => {
      as('dane')
      sql(`delete from settings where key = 'usual_todos'`)
      await go(p, `/leads/${FARAH}/tasks`)
      await p.getByRole('button', { name: /^New to-do/ }).first().click()
      await p.getByRole('menuitem', { name: 'From a template' }).click()
      const dlg = p.locator('[role="dialog"]').filter({ hasText: 'Choose a template' }).last()
      await dlg.waitFor({ state: 'visible' })
      await dlg.getByRole('searchbox').or(dlg.locator('input')).first().fill(SEARCH)   // the templates are filed in folders — a search looks in every one
      await settle(p, 500)
      const itemOf = (name) => dlg.locator('div').filter({ has: p.locator(`button[role="radio"][aria-label^="${name},"]`) }).last()
      const mk = itemOf(TPL1_NAME).locator('[data-testid="tpl-make-usual"]')
      await mk.focus()
      await p.keyboard.press('Enter')
      await settle(p, 900)
      const focus = await p.evaluate(() => ({ role: document.activeElement?.getAttribute('role'), label: document.activeElement?.getAttribute('aria-label') ?? '', body: document.activeElement === document.body }))
      ok(focus.role === 'radio' && focus.label.startsWith(TPL1_NAME), 'the caret moves to Template 1’s row — never the page’s body', JSON.stringify(focus))
      await until(async () => one(`select json_extract(value, '$.dane') from settings where key = 'usual_todos'`), (v) => v === TPL1)
      await settle(p, 900)
      sql(`update task_templates set deleted_at = ${now()} where id = '${LEADS_TPL}'`)   // deleted in another tab
      try {
        await itemOf(LEADS_NAME).locator('[data-testid="tpl-make-usual"]').focus()   // the row's quiet action — under the pointer or on focus
        await p.keyboard.press('Enter')
        await settle(p, 1500)
        ok(await p.getByText(/Couldn’t make it your usual to-dos|The template is deleted/).count() > 0, 'the mark is refused in words')
        ok(await itemOf(LEADS_NAME).getByText('Your usual').count() === 0, 'and its row doesn’t keep the chip')
        ok(await itemOf(TPL1_NAME).getByText('Your usual').count() === 1, 'the real usual set keeps it')
        await shot(p, 'r1-14-choose-template')
      } finally {
        sql(`update task_templates set deleted_at = null where id = '${LEADS_TPL}'`)
        sql(`delete from settings where key = 'usual_todos'`)
      }
    })

    /* ── R1-21 · a returning client's lead and project ── */
    await step('R1-21 · the “Lead or project” picker names a returning client’s two records apart and adds to the one picked', async () => {
      as('dane')
      sql(`create table fx1_lead as select * from leads where id = '${BEN}'; update fx1_lead set id = 'fx1-ben', stage = 'New', created_at = ${now()}, updated_at = ${now()}; insert into leads select * from fx1_lead; drop table fx1_lead`)
      await go(p, `/templates/tasks/${LEADS_TPL}`)
      await p.getByRole('button', { name: 'More options' }).first().click()
      await p.getByText('Add to a lead or project…', { exact: true }).click()
      const dlg = p.locator('[role="dialog"]').filter({ hasText: 'to which lead or project' }).last()
      await dlg.waitFor({ state: 'visible' })
      await dlg.getByRole('combobox').first().click()
      await settle(p, 400)
      const opts = (await p.locator('[role="option"]').allInnerTexts()).map((s) => s.trim())
      await shot(p, 'r1-21-picker-open')
      const bens = opts.filter((o) => o.startsWith('Benjamin Han'))
      ok(bens.length === 2 && new Set(bens).size === 2, 'two options, named apart', JSON.stringify(bens))
      ok(bens.includes(`Benjamin Han · ${BEN_NO}`), 'the project by its number', JSON.stringify(bens))
      const plain = p.locator('[role="option"]').filter({ hasText: /^Benjamin Han$/ }).first()
      if (await plain.count()) {
        await plain.click()
        await dlg.getByRole('button', { name: /^Add / }).click()
        await until(async () => num(`select count(*) from lead_tasks where lead_id = 'fx1-ben'`), (v) => v > 0)
        ok(num(`select count(*) from lead_tasks where lead_id = 'fx1-ben'`) === 3, 'the to-dos land on the lead picked — not the project', `${num(`select count(*) from lead_tasks where lead_id = 'fx1-ben'`)} on the new lead`)
      } else ok(false, 'the plain lead option is offered', JSON.stringify(bens))
    })

    /* ── R1-10 · pure ── */
    await step('R1-10 · after 5 pm a Today add starts still ahead (pure, through tsx)', async () => {
      let out = ''
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/bughunt-2026-11-21/fx1-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
      for (const l of out.split('\n').filter((x) => /^\s+[✓✗]/.test(x))) ok(l.trim().startsWith('✓'), l.trim().slice(2))
      ok(/✓/.test(out) && !/✗/.test(out), 'the pure checks ran', out.slice(-200))
    })

    ok(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '))
    await c.close()
  } catch (e) { fail++; console.log('  ✗ the probe stopped:', e.message.split('\n')[0]) }
  finally {
    await browser.close()
    putBack()
    ok(sig() === sig0, 'the scratch DB is as it was', `${sig0} → ${sig()}`)
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
