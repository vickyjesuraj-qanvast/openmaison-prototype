// UX audit build, package P3 — Tasks, Files, Questionnaire, Activity (T1 · T2 · T4 · T5 · T6 · T7 · T8 · T9 · T10 · T11 · T12).
// (the menu 2026-11-19, a deliberate change) REG-5473 · 5478: the probe's to-do words are the app's
// (the menu 2026-11-19, a deliberate change) REG-5473: Blank to-do · To-do title
// Run against a production build (`next start -p 3023`) on a FRESH scratch copy of the demo DB — the probe writes (tasks completed,
// files uploaded, comments, an ask). Usage:
//   DB=<scratch.db> NODE_PATH=$PWD/node_modules node verify-p3.cjs [shotDir]
// It reads and writes the scratch DB with the sqlite3 CLI (set-up and checks) — never local.db.
const { chromium, request } = require('playwright')
const { execFileSync } = require('child_process')
const path = require('path')
const fs = require('fs')

const BASE = process.env.BASE || 'http://localhost:3023'
const DB = process.env.DB
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!DB || /\/local\.db$/.test(DB)) { console.error('Set DB to a scratch copy of the demo DB (never local.db).'); process.exit(2) }
const dir = process.argv[2] || __dirname
const ROOT = path.resolve(__dirname, '../../../..')
const IMG = [path.join(ROOT, 'public/uat-files/kitchen-moodboard.jpg'), path.join(ROOT, 'public/uat-files/sophia-living-room.jpg'), path.join(ROOT, 'public/uat-files/fluted-panel.jpg')]
const PDF = path.join(ROOT, 'public/uat-files/sophia-floor-plan.pdf')

const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', DB, q], { encoding: 'utf8' }).trim()   // waits for the server's lock (the harness's rule for every sqlite3 call — its patch reaches only the string form; the lead page reads a little more since Leads on the move L1)
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }

const OLIVIA = '2bc08444-0409-47c3-9675-0750977c5838'   // New, no members, 12 files, 4 unanswered questions
const FARAH = 'c9691890-3132-4902-9c2a-d251f6bfda9a'    // members Dane + Sarah
const KEVIN = '1f12cbd1-b09b-47f4-89e4-454a1a5e333b'    // files, members Dane + James + Michelle
/* (the sales demo 2026-12-01, a deliberate change) members carry surnames and every notice and label names them in full: the name is read from the records */
const SARAH = sql(`select name from members where id = 'sarah'`)
const taskId = (title, lead) => one(`select id from lead_tasks where title = '${title.replace(/'/g, "''")}'${lead ? ` and lead_id = '${lead}'` : ''} limit 1`)

;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => console.log('  ! page error:', e.message))
  const go = async (u) => { await p.goto(BASE + u, { waitUntil: 'networkidle' }); await p.waitForTimeout(700) }
  const shot = (n) => p.screenshot({ path: path.join(dir, `${n}.png`) })
  const snack = (text) => p.locator('[role="status"]').filter({ hasText: text }).first()
  const seen = async (text, ms = 6000) => { try { await snack(text).waitFor({ state: 'visible', timeout: ms }); return true } catch { return false } }
  const undo = async (text) => { await snack(text).getByRole('button', { name: 'Undo' }).click() }
  const rowsShown = () => p.locator('[data-kb-list="task"] [data-kb-row]').count()
  const tick = (label) => p.locator(`label:has(input[aria-label="${label}"])`).first().click()

  /* ── T5 · the rail's badge is the viewer's own overdue, and lands on My Tasks + Overdue ── */
  console.log('T5 — the rail badge and the to-do chips')
  /* (the consistency round 2026-11-25 triage — a clock fix, not a change of the app) "late" is a day before today in the server's own day (`isOverdue`,
     lib/format.ts: local midnight) — the probe's day was UTC's, a day behind between 00:00 and 05:30 IST, so it counted fewer than the rail */
  const TODAY0 = `strftime('%s','now','+8 hours','start of day','-8 hours')`   // (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7) the moment the studio’s day began — overdue is before the studio’s today
  const overdue = one(`select t.id from lead_tasks t where t.done = 0 and t.due_at is not null and t.due_at < ${TODAY0} and t.lead_id is not null and not exists (select 1 from task_assignees a where a.task_id = t.id and a.member_id = 'dane') limit 1`)
  sql(`insert into task_assignees (task_id, member_id) values ('${overdue}', 'dane')`)
  const mineOverdue = Number(one(`select count(*) from lead_tasks t join task_assignees a on a.task_id = t.id and a.member_id = 'dane' where t.done = 0 and t.due_at is not null and t.due_at < ${TODAY0}`))
  await go('/leads')
  const railLink = p.locator('nav[aria-label="Workspace"] a[aria-label^="To-dos"]').first()   // (the menu 2026-11-19, a deliberate change) REG-5473 · 5478: the place is To-dos
  ok((await railLink.getAttribute('href')) === '/tasks', 'rail: To-dos with a badge opens the place itself — /tasks')   // (the consistency round 2026-11-25, a deliberate change) REG-6395: the menu opens the place, never a filter
  ok((await railLink.getAttribute('aria-label')) === `To-dos (${mineOverdue} overdue)`, `rail: the badge counts the viewer's own overdue to-dos (${mineOverdue})`)   // (the consistency round 2026-11-25, a deliberate change) REG-6395: "late", never "overdue"   // (Overdue again 2026-11-25, a deliberate change)
  await railLink.click(); await p.waitForURL(/\/tasks/); await p.waitForTimeout(600)
  ok(new URL(p.url()).search === '', 'the press opens /tasks as it is', p.url())   // (the consistency round 2026-11-25, a deliberate change) REG-6395
  await go('/tasks?scope=mine&due=overdue'); await p.waitForTimeout(900)   // (the consistency round 2026-11-25, a deliberate change) REG-6395: the old landing is still an address — the rest reads it as before
  await p.getByRole('button', { name: /^My to-dos/ }).first().waitFor({ timeout: 8000 }).catch(() => {})   // a loaded machine paints the pill after the list
  ok((await p.locator('[data-kb-list="task"]').count()) === 1 && (await p.getByRole('button', { name: /^My to-dos/ }).count()) === 1, 'landing: the scope pill reads My tasks')   // (the calm UI build 2026-10-27, a deliberate change)
  /* (the due-date landing 2026-11-21, a deliberate change) REG-5659: grouped by due date (the default) the landing narrows nothing and shows no chip — the Overdue group comes first and
     carries the count the dot showed; not grouped, the landing still narrows with its chip on */
  { const head = p.locator('[data-testid="task-group"]').first()
    ok(await p.locator('[data-testid^="task-todo-"]').count() === 0, 'landing grouped by due date: no Overdue chip — the group says it (r19 2026-12-03, a deliberate change — REG-8142: the to-do chips are the needs strip\'s pills, task-todo-<key>)')
    ok((await head.getAttribute('data-group')) === 'overdue' && Number(await head.getByTestId('task-group-count').innerText()) === mineOverdue, `…its first group is Overdue, counting the dot's ${mineOverdue}`)
    await shot('t5-landing-grouped') }
  await go('/tasks?scope=mine&due=overdue&group=none')
  const overdueChip = p.locator('[data-testid^="task-todo-"]', { hasText: 'Overdue' })
  ok((await overdueChip.getAttribute('aria-pressed')) === 'true', 'landing not grouped: the Overdue to-do chip is on')
  ok((await rowsShown()) === mineOverdue, `landing: the list is exactly the viewer's overdue tasks (${mineOverdue})`)
  await shot('t5-landing-my-overdue')
  await overdueChip.click(); await p.waitForTimeout(300)
  ok((await rowsShown()) > mineOverdue, 'a second press on the chip lets go — every My Task shows')
  await go('/tasks?group=none')   // (To-dos round 2 2026-11-20, a deliberate change) D6: grouped by due date (the default) the chips step aside — their counts are the heads; not grouped they're back
  const chips = (await p.locator('[data-testid^="task-todo-"]').allInnerTexts()).map((c) => c.trim().split('\n').pop())   // the icon's ligature is the first line
  ok(chips.some((c) => /^Overdue · \d+$/.test(c.trim())), 'All Tasks: an "Overdue · n" to-do chip')
  ok(chips.some((c) => /^Today · \d+$/.test(c.trim())), 'All Tasks: a "Today · n" to-do chip')   // (the calm UI build 2026-10-27, a deliberate change)
  ok(chips.some((c) => /^Unassigned · \d+$/.test(c.trim())), 'T4 · All Tasks: an "Unassigned · n" to-do chip')
  await shot('t5-tasks-todo-chips')
  await p.locator('[data-testid^="task-todo-"]', { hasText: 'Unassigned' }).click(); await p.waitForTimeout(300)
  /* (the calm UI build 2026-10-27, a deliberate change — 1-07) an unassigned row's Assign is the grey person-plus, not a purple "Assign" link */
  const unassignedCells = p.locator('[data-kb-list="task"] [data-kb-row] [data-col="assignees"]')
  const unassignedCount = await unassignedCells.count()
  ok(unassignedCount > 0 && (await unassignedCells.locator('[data-testid="task-row-assign"]').count()) === unassignedCount, 'Unassigned: every row shows the person-plus Assign — nobody on it')

  /* ── T6 · a title click opens the panel; a double-click selects its Task name ── */
  console.log('T6 — the title opens the task')
  await go(`/leads/${OLIVIA}/tasks`)
  const T_CALL = 'Call home owner as soon as possible'
  await p.locator(`button[aria-label="Open ${T_CALL}"]`).click(); await p.waitForTimeout(500)
  const drawer = p.locator('[role="dialog"][aria-label="To-do"]')   // (the menu 2026-11-19, a deliberate change) REG-5473
  ok(await drawer.isVisible(), 'click: the task panel opens')
  ok((await p.locator('[data-kb-list="task"] [data-editing]').count()) === 0, 'click: the row does not turn into a rename field')
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)
  await p.locator(`button[aria-label="Open ${T_CALL}"]`).dblclick(); await p.waitForTimeout(700)
  const sel = await p.evaluate(() => { const a = document.activeElement; return a instanceof HTMLTextAreaElement ? { v: a.value, s: a.selectionStart, e: a.selectionEnd } : null })
  ok(!!sel && sel.v === T_CALL && sel.s === 0 && sel.e === T_CALL.length, 'double-click: the panel\'s Task name has the caret, its text selected')
  await shot('t6-dblclick-panel-name')
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)   // one Escape closes the panel (a second would leave the lead — the house Esc)

  /* ── T7 · completing answers with Undo ── */
  console.log('T7 — Task completed · Undo')
  const callId = taskId(T_CALL, OLIVIA)
  await p.locator(`button[aria-label="Mark ${T_CALL} as completed"]`).click()
  ok(await seen('To-do completed'), 'the tick answers "Task completed"')
  ok((await snack('To-do completed').getByRole('button', { name: 'Undo' }).count()) === 1, '…with Undo on the snackbar')
  ok(one(`select done from lead_tasks where id = '${callId}'`) === '1', 'the task is completed on the record')
  ok(one(`select count(*) from lead_events where kind = 'task_completed' and json_extract(detail, '$.id') = '${callId}' and actor_id = 'dane'`) === '1', 'T10 · the completion is on the lead\'s event log with its actor (Dane)')
  await shot('t7-completed-undo')
  await undo('To-do completed')
  ok(await seen('To-do reopened'), 'Undo answers "To-do reopened"')   // (the menu 2026-11-19, a deliberate change) REG-5473
  await p.waitForTimeout(400)
  ok(one(`select done from lead_tasks where id = '${callId}'`) === '0', 'Undo reopens the task')
  ok(one(`select count(*) from lead_events where kind in ('task_completed','task_reopened') and json_extract(detail, '$.id') = '${callId}'`) === '0', 'Undo takes the completion\'s line out of Activity (no reopened line either)')

  /* ── T11 · the bulk bar's Assign and Mark as completed ── */
  console.log('T11 — bulk Assign and Mark as completed')
  const T_MAT = 'Send the revised material board to the client', T_SITE = 'Confirm site access for the measurement visit'
  await go(`/leads/${OLIVIA}/tasks`)
  await tick(`Select ${T_MAT}`); await tick(`Select ${T_SITE}`); await p.waitForTimeout(400)
  const bar = p.locator('[role="toolbar"][aria-label="2 selected"]')
  const barLabels = (await bar.locator('button').allInnerTexts()).map((s) => s.trim()).filter(Boolean)
  ok(barLabels[0] === 'Assign' && barLabels[1] === 'Mark as done', `the bar leads with Assign · Mark as done (${barLabels.join(' · ')})`)   // (the calm UI build 2026-10-27, a deliberate change)
  await bar.getByRole('button', { name: 'Assign', exact: true }).click(); await p.waitForTimeout(500)
  const pop = p.locator('[role="dialog"][aria-label="Assign members"]')
  const pb = await pop.boundingBox(), bb = await bar.boundingBox()
  ok(!!pb && !!bb && pb.y + pb.height <= bb.y, 'Assign opens the Assign popover above the bar, never over it')
  await shot('t11-bulk-assign-popover')
  await pop.locator(`label:has(input[aria-label="Assign ${SARAH}"])`).click()
  await pop.getByRole('button', { name: 'Assign', exact: true }).click()
  ok(await seen(`${SARAH} added to 2 to-dos`), `Assign answers "${SARAH} added to 2 to-dos"`)
  const matId = taskId(T_MAT, OLIVIA), siteId = taskId(T_SITE, OLIVIA)
  ok(one(`select count(*) from task_assignees where member_id = 'sarah' and task_id in ('${matId}','${siteId}')`) === '2', 'Sarah is on both tasks')
  ok(one(`select count(*) from notifications where member_id = 'sarah' and kind = 'task_assigned'`) !== '0', 'Sarah hears of it (task_assigned)')
  await undo(`${SARAH} added to 2 to-dos`); await p.waitForTimeout(900)
  ok(one(`select count(*) from task_assignees where member_id = 'sarah' and task_id in ('${matId}','${siteId}')`) === '0', 'Undo takes Sarah off both again')
  await tick(`Select ${T_MAT}`); await tick(`Select ${T_SITE}`); await p.waitForTimeout(300)
  await p.locator('[role="toolbar"][aria-label="2 selected"]').getByRole('button', { name: 'Mark as done' }).click()
  ok(await seen('2 to-dos completed'), 'Mark as completed answers "2 to-dos completed"')
  ok(one(`select count(*) from lead_tasks where done = 1 and id in ('${matId}','${siteId}')`) === '2', 'both tasks are completed')
  await undo('2 to-dos completed'); await p.waitForTimeout(900)
  ok(one(`select count(*) from lead_tasks where done = 0 and id in ('${matId}','${siteId}')`) === '2', 'Undo reopens both')

  /* ── T10 · another member's work is theirs in Activity; the chips ── */
  console.log('T10 — Activity names who did it; chips')
  sql(`update members set is_you = (id = 'sarah')`)   // View as Sarah
  await go(`/leads/${OLIVIA}/tasks`)
  await p.locator(`button[aria-label="Mark ${T_SITE} as completed"]`).click()
  ok(await seen('To-do completed'), 'Sarah completes a task')
  await p.waitForTimeout(500)
  sql(`update members set is_you = (id = 'dane')`)    // back to Dane
  await go(`/leads/${OLIVIA}/activity`)
  const acts = await p.locator('[data-testid="activity-row"]').allInnerTexts()
  ok(acts.some((t) => t.includes(`${SARAH} completed the to-do “${T_SITE}”.`)), 'Activity (seen as Dane): "Sarah completed the to-do …" — not "You"')   // (the menu 2026-11-19, a deliberate change) REG-5473
  ok(!acts.some((t) => t.includes(`You completed the task “${T_SITE}”`)), '…and no "You completed" line for it')
  ok(!acts.some((t) => t.includes(`“${T_MAT}” was updated`)), 'an undone press leaves no line behind (the task keeps its own last-change stamp)')
  /* (the close-out round 2026-10-31, a deliberate change) C-43 · 3-08: the kinds are one "Show: All ▾" pill (the house ScopePill) — its menu holds
     the same kinds, each with its count; a pick keeps the same lines the chip did */
  const showPill = p.locator('[data-testid="activity-chips"] button')
  const pillWords = async () => (await showPill.innerText()).split('\n')[0].trim()   // the pill's words (its chevron's glyph name and the applied dot's words follow)
  ok(await pillWords() === 'Show: All', `the kinds are one pill: “${await pillWords()}”`)   // (the close-out round 2026-10-31, a deliberate change)
  const pickKind = async (kind) => { await showPill.click(); await p.waitForTimeout(250); await p.getByRole('menuitemradio', { name: new RegExp(`^${kind} · \\d+$`) }).click(); await p.waitForTimeout(300) }
  await showPill.click(); await p.waitForTimeout(250)
  const kindRows = (await p.getByRole('menuitemradio').allInnerTexts()).map((s) => s.trim())
  const chipNames = kindRows.map((s) => s.replace(/ · \d+$/, ''))
  ok(chipNames.join(' · ') === 'All · To-dos · Files · Notes · Quotes · Stage' /* (the menu 2026-11-19, a deliberate change) REG-5473 */, `the Show pill's kinds: ${chipNames.join(' · ')}`)   // (the close-out round 2026-10-31, a deliberate change) — 2-50's Quotes kind, in the pill's menu
  ok(kindRows.length > 0 && kindRows.every((t) => / · \d+$/.test(t)), `…each with its count (${kindRows.join(' | ')})`)   // (the close-out round 2026-10-31, a deliberate change)
  const allCount = Number((kindRows[0] ?? '').replace(/^.* · /, ''))
  await shot('t10-activity-chips-all')
  await p.keyboard.press('Escape'); await p.waitForTimeout(200)
  ok(allCount === await p.locator('[data-testid="activity-row"]').count(), `…All's count is the rows the feed draws (${allCount})`)   // (the close-out round 2026-10-31, a deliberate change)
  const tasksCount = Number((kindRows.find((t) => t.startsWith('To-dos · ')) ?? '').replace(/^.* · /, ''))
  await pickKind('To-dos')   // (the menu 2026-11-19, a deliberate change) REG-5473
  const taskLines = await p.locator('[data-testid="activity-row"]').allInnerTexts()
  ok(taskLines.length > 0 && taskLines.every((t) => /to-do/i.test(t)), `To-dos keeps only to-do lines (${taskLines.length})`)
  ok(taskLines.length === tasksCount && await pillWords() === 'Show: To-dos', `…as many as its count (${tasksCount}), and the pill says “Show: To-dos”`)   // (the close-out round 2026-10-31, a deliberate change)
  await shot('t10-activity-chips-tasks')
  await pickKind('Files')
  const fileLines = await p.locator('[data-testid="activity-row"]').allInnerTexts()
  ok(fileLines.length > 0 && fileLines.every((t) => /file|folder|trash/i.test(t)), `Files keeps only file lines (${fileLines.length})`)

  /* ── T4 · the add row carries the lead's members; ?add=1 ── */
  console.log('T4 — a new task belongs to the lead\'s members')
  await go(`/leads/${FARAH}/tasks?add=1`)
  ok((await p.locator('[data-add]').count()) === 1, '?add=1 lands on the open add row')
  ok(!p.url().includes('add=1'), '…and the address drops ?add=1')
  const addAvatars = await p.locator('[data-add] [data-testid="add-row-members"] [aria-label], [data-add] [data-testid="add-row-members"] [title]').count()
  ok(addAvatars >= 2, 'the add row shows the lead\'s members (Dane · Sarah)')
  await shot('t4-add-row-members')
  await p.keyboard.type('Probe T4 task'); await p.keyboard.press('Enter')
  ok(await seen('To-do added'), '"To-do added"')   // (the menu 2026-11-19, a deliberate change)
  await p.waitForTimeout(600)
  ok(sql(`select group_concat(member_id) from (select member_id from task_assignees where task_id = (select id from lead_tasks where title = 'Probe T4 task') order by member_id)`) === 'dane,sarah', 'the new task carries Dane and Sarah')
  await p.locator('[data-add] [data-testid="add-row-members"] button[aria-label="Members of the new to-do"]').click(); await p.waitForTimeout(400)
  await p.locator(`[role="dialog"][aria-label="Assign members"] label:has(input[aria-label="Assign ${SARAH}"])`).click()
  await p.locator('[role="dialog"][aria-label="Assign members"]').getByRole('button', { name: 'Assign', exact: true }).click(); await p.waitForTimeout(300)
  await p.locator('[data-add] input[aria-label="To-do title"]').fill('Probe T4 task two'); await p.keyboard.press('Enter')
  await p.waitForTimeout(900)
  ok(sql(`select group_concat(member_id) from task_assignees where task_id = (select id from lead_tasks where title = 'Probe T4 task two')`) === 'dane', 'a member taken off in the add row stays off (Dane only)')
  await p.keyboard.press('Escape')
  await go(`/leads/${OLIVIA}/tasks?add=1`)
  ok((await p.locator('[data-add] [data-testid="add-row-members"] button[aria-label="Members of the new to-do"]').count()) === 1, 'a lead with nobody on it: the add row offers the person-plus to assign')   // (the calm UI build 2026-10-27, a deliberate change)
  await p.keyboard.press('Escape')

  /* ── T8 · comments are heard; the count; the file composer ── */
  console.log('T8 — comments')
  await go(`/leads/${FARAH}/tasks`)
  const T_WA = 'Follow up on WhatsApp'
  await p.locator(`button[aria-label="Open ${T_WA}"]`).click(); await p.waitForTimeout(500)
  await p.locator('[role="dialog"][aria-label="To-do"] button[aria-label^="Comments"]').click(); await p.waitForTimeout(500)
  const box = p.locator('[role="dialog"][aria-label="Comments"] textarea')
  ok((await box.count()) === 1, 'the task composer is a multi-line field')
  await box.click(); await p.keyboard.type('Probe comment: can we'); await p.keyboard.press('Shift+Enter'); await p.keyboard.type('meet on Friday?')
  await p.locator('[role="dialog"][aria-label="Comments"]').getByRole('button', { name: 'Submit' }).click(); await p.waitForTimeout(900)
  ok(one(`select count(*) from task_comments where body = 'Probe comment: can we' || char(10) || 'meet on Friday?'`) === '1', 'Shift+Enter keeps a new line; Submit posts')
  ok(one(`select count(*) from notifications where kind = 'task_comment' and member_id = 'sarah' and body like '%Probe comment%'`) === '1', 'Sarah (on the task) is notified with the comment\'s first words')
  ok(one(`select count(*) from notifications where kind = 'task_comment' and member_id = 'dane'`) === '0', 'the author (Dane) is not')
  await p.locator('[role="dialog"][aria-label="Comments"] button[aria-label="Back"], [role="dialog"][aria-label="Comments"] [aria-label^="Back"]').first().click().catch(() => {})
  await p.waitForTimeout(500)
  const count = await p.locator('[data-testid="panel-comment-count"]').innerText().catch(() => '')
  ok(Number(count) >= 1, `the panel's comment icon shows its count (${count})`)
  await shot('t8-panel-comment-count')
  const kevinFile = one(`select id from lead_files where lead_id = '${KEVIN}' and kind != 'folder' and deleted_at is null limit 1`)
  await go(`/leads/${KEVIN}/files/${kevinFile}?panel=comments`)
  const fbox = p.locator('aside[aria-label="Comments"] textarea')
  ok((await fbox.count()) === 1 && (await p.locator('aside[aria-label="Comments"]').getByRole('button', { name: 'Submit' }).count()) === 1, 'a file\'s comments take the task composer (multi-line + Submit)')
  await fbox.click(); await p.keyboard.type('Probe file comment for the team'); await p.keyboard.press('Enter'); await p.waitForTimeout(900)
  ok(one(`select count(*) from file_comments where body = 'Probe file comment for the team'`) === '1', 'Enter posts the file comment')
  ok(one(`select group_concat(member_id) from (select member_id from notifications where kind = 'file_comment' order by member_id)`) === 'james,michelle', 'the lead\'s team hears it (James · Michelle), not the author')
  await shot('t8-file-composer')

  /* ── T1 · T2 · attach: the photo goes to Files, comes back ticked; several at once ── */
  console.log('T1 · T2 — Attach files uploads for real')
  const before = Number(one(`select count(*) from lead_files where lead_id = '${OLIVIA}'`))
  await go(`/leads/${OLIVIA}/tasks`)
  await p.locator(`button[aria-label="Open ${T_MAT}"]`).click(); await p.waitForTimeout(500)
  await p.locator('[role="dialog"][aria-label="To-do"]').getByRole('button', { name: 'Attach files', exact: true }).last().click(); await p.waitForTimeout(500)   // (the calm UI build 2026-10-27, a deliberate change) — the panel's button is "Attach files" now, as its head glyph's name; the button is the last
  const modal = p.locator('[role="dialog"][aria-label="Attach files"]')
  await modal.locator('input[type="file"]').setInputFiles([IMG[0], IMG[1]])
  ok(await modal.getByText('Uploading 2 files').isVisible(), 'the toast reads "Uploading 2 files" — two files in one pick')
  await p.waitForFunction(() => document.querySelectorAll('[role="dialog"][aria-label="Attach files"] [data-state="done"]').length === 2, null, { timeout: 15000 }).catch(() => {})
  ok((await modal.locator('[data-state="done"]').count()) === 2, 'both rows finish')
  await shot('t1-attach-uploaded-ticked')
  const attachBtn = modal.getByRole('button', { name: 'Attach 2 Files' })
  ok((await attachBtn.count()) === 1, 'both uploads come back ticked — "Attach 2 Files"')
  await attachBtn.click()
  ok(await seen('2 files attached'), '"2 files attached"')
  await p.waitForTimeout(700)
  ok(Number(one(`select count(*) from lead_files where lead_id = '${OLIVIA}'`)) === before + 2, 'the photos reached the lead\'s Files')
  ok(one(`select count(*) from task_attachments ta join lead_files f on f.id = ta.file_id where ta.task_id = '${matId}' and f.name in ('kitchen-moodboard.jpg','sophia-living-room.jpg')`) === '2', 'the task holds both real files')
  ok(one(`select count(*) from lead_file_images i join lead_files f on f.id = i.file_id where f.lead_id = '${OLIVIA}' and f.name = 'kitchen-moodboard.jpg'`) === '1', 'the picture itself is kept (REG-684)')
  await shot('t1-panel-attachments')
  await p.keyboard.press('Escape'); await p.waitForTimeout(300)

  /* ── T2 · the Files tab: several per pick, and drops ── */
  console.log('T2 — Files takes several, and drops')
  await go(`/leads/${OLIVIA}/files`)
  const n0 = Number(one(`select count(*) from lead_files where lead_id = '${OLIVIA}'`))
  await p.locator('[data-testid="files-picker"]').setInputFiles([IMG[2], PDF])
  /* (UAT round 2026-11-02, a deliberate change — row 639) a pick first asks who sees it: Only the studio, then Upload */
  await p.locator('[data-testid="upload-who-studio"]').click(); await p.locator('[data-testid="upload-who-go"]').click(); await p.waitForTimeout(150)
  ok(await p.locator('[data-testid="upload-toast"]').getByText('Uploading 2 files').isVisible(), 'the Files toast reads "Uploading 2 files"')
  ok(await seen('2 files uploaded', 12000), '"2 files uploaded"')
  ok(Number(one(`select count(*) from lead_files where lead_id = '${OLIVIA}'`)) === n0 + 2, 'both landed in Files')
  await shot('t2-files-multi-upload')
  const b64 = fs.readFileSync(IMG[0]).toString('base64')
  await p.evaluate(async (data) => {
    const bin = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    const dt = new DataTransfer(); dt.items.add(new File([bin], 'dropped-photo.jpg', { type: 'image/jpeg' }))
    const target = document.querySelector('[data-kb-list="file"]') || document.querySelector('[data-testid="files-empty"]')
    target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }))
    window.__dt = dt
  }, b64)
  await p.waitForTimeout(300)
  ok(await p.getByText('Drop to upload to All files').isVisible(), 'dragging files over the grid shows where they will land')
  await shot('t2-files-drop-over')
  await p.evaluate(() => { const t = document.querySelector('[data-kb-list="file"]'); t.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: window.__dt })) })
  await p.waitForTimeout(400); await p.locator('[data-testid="upload-who-go"]').click()   // (UAT round 2026-11-02, a deliberate change — row 639) who sees it, then Upload
  ok(await seen('File uploaded', 12000), 'a drop uploads: "File uploaded"')
  ok(one(`select count(*) from lead_files where lead_id = '${OLIVIA}' and name = 'dropped-photo.jpg'`) === '1', 'the dropped photo is in Files')

  /* ── T9 · Filters are real; a file can be shared ── */
  console.log('T9 — Filters and sharing')
  await go(`/leads/${OLIVIA}/files`)
  await p.locator('button[aria-label="Filters"]').click(); await p.waitForTimeout(500)
  ok(await p.locator('[data-testid="files-filters"]').isVisible(), 'Filters opens the Files filters (no "Coming soon")')
  const tabs = (await p.locator('[data-testid="files-filters"] [role="tab"]').allInnerTexts()).map((s) => s.trim())
  ok(tabs.join(' · ') === 'Type · Who sees it · Owner · Updated', `its panes: ${tabs.join(' · ')} (UAT round 2026-11-02, a deliberate change — row 639: Who sees it)`)
  await p.locator('[data-testid="files-filters"] button', { hasText: /^PDF$/ }).click(); await p.waitForTimeout(400)
  await shot('t9-files-filters-type')
  await p.locator('[data-testid="files-filters"]').getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(400)
  const tiles = await p.locator('[data-testid="file-tile"]').count()
  const pdfs = Number(one(`select count(*) from lead_files where lead_id = '${OLIVIA}' and deleted_at is null and (kind = 'pdf' or mime = 'application/pdf')`))
  ok(tiles === pdfs && tiles > 0, `Type: PDF keeps the lead's PDFs only (${tiles})`)
  ok((await p.locator('button[aria-label="Filters (1 active)"]').count()) === 1, 'the Filters button wears its count')
  await shot('t9-files-filtered')
  await p.locator('button[aria-label="Filters (1 active)"]').click(); await p.waitForTimeout(300)
  await p.locator('[data-testid="files-filters"]').getByRole('button', { name: 'Clear', exact: true }).click()   // (the calm UI build 2026-10-27, a deliberate change) — W-010 "Clear"
  await p.locator('[data-testid="files-filters"]').getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(400)
  const shared = one(`select id from lead_files where lead_id = '${OLIVIA}' and name = 'kitchen-moodboard.jpg' limit 1`)
  await p.locator(`[data-kb-id="${shared}"] button[aria-label="Actions for kitchen-moodboard.jpg"]`).click(); await p.waitForTimeout(300)
  const menu = (await p.locator('[role="menu"]').last().locator('[role="menuitem"], button').allInnerTexts()).map((s) => s.trim())
  ok(menu.includes('Copy link') && menu.includes('Send on WhatsApp'), 'the tile menu offers Copy link · Send on WhatsApp')
  await shot('t9-tile-menu-share')
  await p.getByRole('menuitem', { name: 'Copy link' }).click().catch(async () => { await p.locator('[role="menu"] >> text=Copy link').click() })
  ok(await seen('Link to “kitchen-moodboard.jpg” copied'), '"Link to “kitchen-moodboard.jpg” copied"')
  const link = await p.evaluate(() => navigator.clipboard.readText())
  ok(new RegExp(`^${BASE.replace(/[.:/]/g, '\\$&')}/f/${shared}\\.[A-Za-z0-9_-]{32}$`).test(link), 'the link is the file\'s signed address')
  const anon = await request.newContext()   // no cookies — the client, not signed in
  const r = await anon.get(link)
  ok(r.status() === 200 && /^image\/jpeg/.test(r.headers()['content-type'] ?? ''), 'the client opens it without signing in (200, the picture itself)')
  const bad = await anon.get(link.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')))
  ok(bad.status() === 404, 'a changed signature finds nothing (404)')
  await p.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null } })
  await p.locator(`[data-kb-id="${shared}"] button[aria-label="Actions for kitchen-moodboard.jpg"]`).click(); await p.waitForTimeout(300)
  await p.locator('[role="menu"]').last().getByText('Send on WhatsApp').click()
  const wa = await p.evaluate(() => window.__opened[0] ?? '')
  const OLIVIA_PHONE = sql(`select phone from leads where id = '${OLIVIA}'`)   // (the sales demo 2026-12-01, a deliberate change) Olivia's number is the record's, not the old demo's
  ok(wa.startsWith(`https://wa.me/65${OLIVIA_PHONE}?text=`) && decodeURIComponent(wa).includes(link) && decodeURIComponent(wa).startsWith(`https://wa.me/65${OLIVIA_PHONE}?text=Hi Olivia`), 'Send on WhatsApp drafts to Olivia\'s number with the link')
  ok(await seen('Link to “kitchen-moodboard.jpg” is in WhatsApp'), 'and says so')
  await go(`/leads/${OLIVIA}/files/${shared}`)
  await p.locator('[data-testid="file-viewer"] button[aria-label="More options"]').click(); await p.waitForTimeout(300)
  const vmenu = (await p.locator('[role="menu"]').last().allInnerTexts()).join('\n')
  ok(vmenu.includes('Copy link') && vmenu.includes('Send on WhatsApp'), 'the viewer\'s menu offers Copy link · Send on WhatsApp')
  await shot('t9-viewer-menu-share')
  sql(`update lead_files set deleted_at = strftime('%s','now') where id = '${shared}'`)
  ok((await anon.get(link)).status() === 404, 'a file moved to the trash stops answering its link')
  sql(`update lead_files set deleted_at = null where id = '${shared}'`)
  await p.keyboard.press('Escape')

  /* ── T12 · Ask Client says what it asks ── */
  console.log('T12 — Ask Client')
  await go(`/leads/${OLIVIA}/questionnaire`)
  await p.locator('[data-testid="ask-client"]').click(); await p.waitForTimeout(500)   // (the calm UI build 2026-10-27, a deliberate change) — "Ask Olivia" 
  const ask = p.locator('[data-testid="ask-questions"]')
  const open = Number(one(`select count(*) from questions where lead_id = '${OLIVIA}' and answered_by is null`))
  ok((await ask.locator('input[type="checkbox"]').count()) === open, `the dialog lists the ${open} unanswered questions with ticks`)
  ok((await ask.locator('input[type="checkbox"]:checked').count()) === open, '…all ticked to start')
  const firstQ = (await ask.locator('label').first().innerText()).trim()
  await ask.locator('label').first().click(); await p.waitForTimeout(200)
  ok((await ask.innerText()).includes(`Questions to ask (${open - 1} of ${open})`), 'unticking one: "Questions to ask (n of m)"')
  await shot('t12-ask-dialog')
  await p.getByRole('button', { name: /^Send (via|on) WhatsApp/ }).click()   // (the calm UI build 2026-10-27, a deliberate change) W-058: "Send on WhatsApp"
  /* (parity map CP-110, a deliberate change of this rule) the snackbar says where the questions are now */
  ok(await seen(`Asked Olivia Martinez — ${open - 1} questions are on their page`), `"Asked Olivia Martinez — ${open - 1} questions are on their page"`)
  await p.waitForTimeout(900)
  const asked = await p.locator('[data-testid="question-asked"]').allInnerTexts()
  ok(asked.length === open - 1 && asked.every((t) => /^Asked · \d{1,2} [A-Z][a-z]{2}$/.test(t.trim())), `each asked card wears "Asked · d Mon" (${asked.length}: ${asked.map((t) => JSON.stringify(t)).join(' ')})`)
  const unticked = p.locator('[data-testid="question-card"]', { hasText: firstQ })
  ok((await unticked.locator('[data-testid="question-asked"]').count()) === 0, 'the unticked question wears none')
  const card = await p.locator('[data-testid="questionnaire-summary"]').boundingBox(), line = await p.locator('[data-testid="asked-on"]').boundingBox()
  ok(!!card && !!line && line.y + line.height <= card.y + card.height - 8, '"Client asked on …" sits inside the summary card')
  await shot('t12-asked-chips-summary')
  await go(`/leads/${OLIVIA}/activity`)
  ok((await p.locator('[data-testid="activity-row"]').allInnerTexts()).some((t) => t.includes(`You asked Olivia Martinez to answer ${open - 1} questions.`)), 'Activity: "You asked Olivia Martinez to answer n questions."')

  /* ── Ghosts (REG-708) · the loaders draw the new chips where the pages draw them ── */
  console.log('Ghosts — /tasks and the Activity tab')
  const ghostOf = async (url) => {
    const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' }); const g = await c.newPage()
    await g.route((u) => u.href === BASE + url, async (route) => { const res = await route.fetch(); const body = (await res.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
    await g.goto(BASE + url, { waitUntil: 'load' }).catch(() => {}); await g.waitForTimeout(900)
    return { c, g }
  }
  {
    const { c, g } = await ghostOf('/tasks')
    const bones = (await g.locator('[class*="todoGhost"]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.width)] }))).filter(([, w]) => w > 0)   // the painted ghost (the streamed page also carries PageReveal's, unpainted)
    await g.screenshot({ path: path.join(dir, 'ghost-tasks-loader.png') }); await c.close()
    await go('/tasks?group=due')   // (To-dos round 2 2026-11-20, a deliberate change) D6 · D14: a browser that remembers nothing opens grouped by due date — the chips step aside on the page and in its loader alike
    const real = await p.locator('[data-testid^="task-todo-"]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.width)] }))
    ok(bones.length === 0 && real.length === 0, `grouped by due date, the /tasks loader draws no to-do chips, as the page (${bones.length} · ${real.length})`)
    ok(bones.every((bx, i) => real[i] && Math.abs(bx[0] - real[i][0]) <= 4 && Math.abs(bx[1] - real[i][1]) <= 4), `…where the page draws them (ghost ${JSON.stringify(bones)} · page ${JSON.stringify(real)})`)
  }
  {
    const { c, g } = await ghostOf(`/leads/${OLIVIA}/activity`)
    /* (the close-out round 2026-10-31, a deliberate change) C-43: the loader draws the one Show pill where the page draws it — x, y and width */
    const bones = (await g.locator('[class*="lead-activity-module__"][class*="__show"] > *').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return r.width > 0 ? [Math.round(r.x), Math.round(r.y), Math.round(r.width)] : null }))).filter((x) => x !== null)
    await g.screenshot({ path: path.join(dir, 'ghost-activity-loader.png') }); await c.close()
    await go(`/leads/${OLIVIA}/activity`)
    const real = await p.locator('[data-testid="activity-chips"] button').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width)] }))
    ok(bones.length === 1, `the Activity loader draws the one Show pill (${bones.length})`)   // (the close-out round 2026-10-31, a deliberate change) — C-43, as the page
    ok(bones.length > 0 && real.length > 0 && bones[0].every((v, i) => Math.abs(v - real[0][i]) <= 4), `…where the page draws it (ghost ${JSON.stringify(bones[0])} · page ${JSON.stringify(real[0])})`)   // (the close-out round 2026-10-31, a deliberate change)
  }

  /* ── 390 · the to-do chips on a phone ── */
  console.log('Phone — /tasks at 390')
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const mp = await m.newPage()
  await mp.goto(BASE + '/tasks?group=none', { waitUntil: 'networkidle' }); await mp.waitForTimeout(900)   // (To-dos round 2 2026-11-20, a deliberate change) D6: the chips stand while not grouped by due date
  const short = (await mp.locator('[data-testid^="task-todo-"]').allInnerTexts()).map((s) => s.trim().split('\n').pop())
  /* (Dane's Tasks review, merged 2026-10-28 — change 4, and the calm UI build's 1-27) a finger can't hover for a tooltip: a phone's chips say their
     words and their count, on a row of their own that swipes sideways (was: their count alone) */
  ok(short.length === 3 && short.every((s) => /^(Overdue|Today|Upcoming|Unassigned) · \d+$/.test(s)), `the chips say their words and their count (${short.join(' · ')}) (Dane’s Tasks review, merged 2026-10-28)`)
  ok(await mp.evaluate(() => document.scrollingElement.scrollWidth <= 390), 'no sideways page scroll at 390')
  await mp.screenshot({ path: path.join(dir, 'phone-tasks-390.png') })
  await m.close()

  await b.close()
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
