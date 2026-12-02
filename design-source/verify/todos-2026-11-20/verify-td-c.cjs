// (To-dos round 2 — lane C, the read-first panel · D11 · REG-5540…5549, Vicky 2026-11-20 "go with all your recommendations and build it")
// Opens a to-do's panel on a project's To-dos tab, a lead's To-dos tab and the To-dos place; reads every row (the title as the heading, For · Due ·
// Members · Tags · Milestone · Created, Notes, Outside the studio, Attachments, Mark as done); edits the title (Enter saves, Escape puts it back),
// the due (the same picker with its time), the members (the same Assign popover), the tags (the same picker, hung under the row), the notes
// (a box only while typed; Escape keeps them) and the milestone (the table cell's menu) — each checked in the DB; then the touch panel at 390 and
// 768 (the presets under Due, 44 targets, the pencil at rest), as the Owner (Dane) and a Designer (Germaine). Every write is put back at the end.
// Run: NODE_PATH=<repo>/node_modules node verify-td-c.cjs <port|base URL> <db> <shots dir>   (or the registry's $DB $L/shots $BASE, any order)
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const fs = require('fs')

let BASE = 'http://localhost:3011', DB = process.env.DB || '', OUT = process.env.OUT || '/tmp/td-c'
for (const a of process.argv.slice(2)) {
  if (/^\d+$/.test(a)) BASE = `http://localhost:${a}`
  else if (/^https?:/.test(a)) BASE = a.replace(/\/$/, '')
  else if (/\.db$/.test(a)) DB = a
  else OUT = a
}
if (!DB) { console.error('a DB path is required'); process.exit(2) }
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
fs.mkdirSync(OUT, { recursive: true })

const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
const asMember = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end;`)
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗', m) } }

const PROJECT = 'a3f655a3-c603-42b0-af12-2767a0500138'   // P-2026-002 · HDB 5-Room — Benjamin Han
const BEN = '2b6d6bfc-5d25-48c8-904a-6f7a7c85cec3'       // its lead
const OLIVIA = '2bc08444-0409-47c3-9675-0750977c5838'    // a lead in New with to-dos
const MEET = sql(`select id from lead_tasks where lead_id='${BEN}' and title='Meet Benjamin — site visit'`)
const OLIVIA_TASK = sql(`select id from lead_tasks where lead_id='${OLIVIA}' and done=0 order by created_at limit 1`)
const GENERAL = sql(`select id from lead_tasks where lead_id is null and done=0 order by created_at limit 1`)
const MILESTONE = sql(`select id||'|'||title from project_milestones where project_id='${PROJECT}' and deleted_at is null order by position limit 1`).split('|')
const TAG = sql(`select id||'|'||name from tags order by created_at limit 1`).split('|')
const YOU = sql(`select id from members where is_you=1`)

/* What is put back at the end: a consistent copy of the DB is taken first (sqlite's .backup), and the rows the edits touch — the to-dos, their
   members and tags, Activity's lines, the bell's rows and their outbox, who is signed in — are copied back from it when the run ends, however
   it ends. */
const BAK = `${DB}.td-c-before`
sql(`.backup '${BAK}'`)
const TABLES = ['task_assignees', 'task_tags', 'lead_events', 'notifications', 'notification_outbox', 'members']
const hash = (db, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${q}" | md5`).toString().trim()
const putBackAll = () => {
  const cols = sql(`select group_concat(name, ',') from pragma_table_info('lead_tasks')`)
  sql(`attach '${BAK}' as b; pragma foreign_keys=off; begin; ${TABLES.map((t) => `delete from main.${t}; insert into main.${t} select * from b.${t};`).join(' ')} delete from main.lead_tasks where id in (select id from b.lead_tasks); insert into main.lead_tasks (${cols}) select ${cols} from b.lead_tasks; delete from main.lead_tasks where id not in (select id from b.lead_tasks); commit;`)
}
const asFound = () => ['lead_tasks', 'stage_logs', 'leads', ...TABLES].every((t) => hash(DB, `select * from ${t} order by rowid`) === hash(BAK, `select * from ${t} order by rowid`))
const touched = [MEET, OLIVIA_TASK, GENERAL].filter(Boolean)
/** the caret at the end of a field's words (End scrolls the page on a Mac, it never moves the caret) */
const toEnd = (l) => l.evaluate((el) => { el.setSelectionRange(el.value.length, el.value.length) })

const SHORT_DUE = /^(Today|Tomorrow|(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)( ’\d\d)?)( · \d{1,2}:\d\d [AP]M)?( · overdue)?$/   // (Overdue again 2026-11-25, a deliberate change)
const FULL_DUE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} \w{3} ’\d\d( · \d{1,2}:\d\d [AP]M)?$/

async function go(page, path) {
  await page.goto(BASE + path, { waitUntil: 'networkidle' }).catch(() => {})
  await page.waitForTimeout(1200)
  for (const t of ['Got it', 'Not now']) { const l = page.getByRole('button', { name: t, exact: true }); if (await l.count().catch(() => 0)) await l.first().click({ timeout: 800 }).catch(() => {}) }
}
const panelOf = (page) => page.locator('[role="dialog"][aria-label="To-do"]').last()
const snack = async (page) => { await page.waitForTimeout(1100); return (await page.locator('[role=status], [class*="snackbar"]').allInnerTexts().catch(() => [])).join(' | ') }
const keys = (panel) => panel.locator('dl dt').allInnerTexts()
const valueOf = (panel, key) => panel.locator('dl > div').filter({ has: panel.page().locator('dt', { hasText: new RegExp(`^${key}$`) }) }).locator('dd').first()
const rect = (l) => l.boundingBox()
const style = (l, p) => l.evaluate((el, p) => getComputedStyle(el)[p], p)

;(async () => {
  const b = await chromium.launch()
  const errs = []
  try {
    /* ───────────── 1440, a mouse, the Owner ───────────── */
    asMember('dane')
    const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
    await ctx.addInitScript(() => { try { localStorage.setItem('om.rail.expanded', '1'); localStorage.setItem('om.kb.tipsSeen', '1') } catch {} })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errs.push(String(e)))

    console.log('A project’s To-dos tab — the panel reads first (Owner, 1440)')
    await go(page, `/projects/${PROJECT}/tasks?open=${MEET}`)
    const panel = panelOf(page)
    ok(await panel.isVisible(), 'the to-do opens in its panel')
    const head = panel.locator('h3').first()
    const title = head.locator('textarea')
    ok(await title.count() === 1 && await title.inputValue() === 'Meet Benjamin — site visit', 'the title is the panel’s heading (its first heading), its words')
    ok(await style(title, 'fontWeight') === '700' && await style(title, 'fontSize') === '16px', 'the heading: 16 bold')
    ok(await style(title, 'borderTopColor') === 'rgba(0, 0, 0, 0)', 'no box round the title at rest')
    const k = await keys(panel)
    ok(k.join(' · ') === 'For · Due · Members · Tags · Milestone · Created', `one list: ${k.join(' · ')}`)
    const tr = await rect(title), fr = await rect(panel.locator('dl dt').first())
    ok(Math.abs((tr.x + 9) - fr.x) <= 1, `the title’s words line up with the keys (${Math.round(tr.x + 9)} · ${Math.round(fr.x)})`)
    const forV = valueOf(panel, 'For')
    ok((await forV.innerText()).replace(/\s+/g, ' ').trim() === 'Benjamin Han P-2026-002 · HDB 5-Room', `For: the client first, the record under it (${(await forV.innerText()).replace(/\s+/g, ' ')})`)
    ok(await forV.locator('a').count() === 0, 'on its own tab the client is words, not a link to the page you are on')
    const due = panel.getByTestId('panel-due')
    const dueText = (await due.innerText()).replace(/^\S+\s*/, '').trim()   // the glyph's ligature first
    ok(SHORT_DUE.test(dueText), `Due in short words (${dueText})`)
    await due.hover(); await page.waitForTimeout(900)
    const tip = (await page.locator('[role="tooltip"]').allInnerTexts().catch(() => [])).join(' ').trim()
    ok(FULL_DUE.test(tip), `the full date on the pointer (${tip})`)
    await page.mouse.move(10, 1000); await page.waitForTimeout(300)
    const members = valueOf(panel, 'Members')
    const nAssignees = Number(sql(`select count(*) from task_assignees where task_id='${MEET}'`))
    ok(await members.locator('[role="img"]').count() >= nAssignees && await members.getByRole('button', { name: 'Assign members' }).count() === 1, `Members: ${nAssignees} faces and person_add`)
    const tagsV = valueOf(panel, 'Tags')
    const nTags = Number(sql(`select count(*) from task_tags where task_id='${MEET}'`))
    ok(nTags ? ((await tagsV.getByTestId('panel-tags').getAttribute('aria-label')) ?? '').startsWith('Tags:') : (await tagsV.innerText()).includes('Add tag'), `Tags: ${nTags ? 'the words' : '“+ Add tag”'}`)
    ok((await valueOf(panel, 'Milestone').locator('[class*="__words"]').innerText()).trim() === 'Not in a milestone', 'Milestone: “Not in a milestone”')
    const created = (await valueOf(panel, 'Created').innerText()).trim()
    /* (the Projects polish 2026-11-26, a deliberate change — REG-6756, R1) this year's day says no year ("Germaine · 25 Nov"); another year's keeps it */
    const creator = sql(`select m.name from members m join lead_tasks t on t.creator_id = m.id where t.id = '${MEET}'`).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')   // (the sales demo 2026-12-01, a deliberate change) the member's name carries a surname now ("Germaine Yeo · 1 Dec"); the creator is read from the record
    ok(new RegExp(`^${creator} · \\d{1,2} \\w{3}( ’\\d\\d)?$`).test(created) && !created.endsWith(`’${String(new Date().getFullYear()).slice(2)}`), `Created: name · date, no this-year year (${created})`)
    const notes = panel.getByTestId('panel-notes')
    ok(await notes.getAttribute('placeholder') === 'Add notes: what to bring, what to ask, a link…' && await style(notes, 'borderTopColor') === 'rgba(0, 0, 0, 0)', 'Notes: the placeholder, no box at rest')
    ok(await panel.getByRole('heading', { name: 'Outside the studio' }).count() === 1 && await panel.getByRole('heading', { name: 'Attachments' }).count() === 1, 'Outside the studio and Attachments as they were')
    ok(await panel.getByRole('button', { name: 'Mark as done' }).count() === 1, 'Mark as done in the foot')
    for (const l of ['Comments', 'Attach files', 'More', 'Close']) ok(await panel.locator(`button[aria-label^="${l}"]`).count() >= 1, `the head’s ${l}`)
    ok(await panel.getByText('Creator', { exact: true }).count() === 0 && await panel.getByText('Created on', { exact: true }).count() === 0, 'the form is gone: no Creator / Created on rows')
    await page.screenshot({ path: `${OUT}/c-1440-project-panel.png` })

    console.log('The title — types in place')
    await title.click(); await page.waitForTimeout(250)
    ok(await style(title, 'borderTopColor') !== 'rgba(0, 0, 0, 0)', 'a press shows the field’s box')
    await toEnd(title); await page.keyboard.type(' (moved)')
    await page.screenshot({ path: `${OUT}/c-1440-title-typing.png` })
    await page.keyboard.press('Enter')
    let s = await snack(page)
    ok(sql(`select title from lead_tasks where id='${MEET}'`) === 'Meet Benjamin — site visit (moved)' && /To-do updated/.test(s), `Enter saves the title (${s.split('|')[0].trim()})`)
    await title.click(); await toEnd(title); await page.keyboard.type(' zzz'); await page.keyboard.press('Escape'); await page.waitForTimeout(700)
    ok(await panel.isVisible() && await title.inputValue() === 'Meet Benjamin — site visit (moved)' && sql(`select title from lead_tasks where id='${MEET}'`) === 'Meet Benjamin — site visit (moved)', 'Escape puts the name back and the panel stays open')
    await title.click(); await title.evaluate((el) => el.select()); await page.keyboard.press('Backspace'); await panel.getByRole('heading', { name: 'Notes' }).click(); await page.waitForTimeout(700)
    ok(await title.inputValue() === 'Meet Benjamin — site visit (moved)', 'an emptied title falls back to the saved one')

    console.log('Due — the same picker with its time')
    const dueBefore = Number(sql(`select due_at from lead_tasks where id='${MEET}'`))
    await due.click(); await page.waitForTimeout(500)
    const picker = page.locator('#om-date-picker')
    ok(await picker.isVisible() && await picker.getByRole('group', { name: 'Time' }).count() === 1, 'the due opens the house picker with its time row')
    await page.screenshot({ path: `${OUT}/c-1440-due-picker.png` })
    // a day two weeks after the saved one, in the picker's month (next page if it runs over)
    const target = new Date(dueBefore * 1000 + 14 * 86_400_000 + 8 * 3_600_000)   // (Vicky's fixes 2026-11-26, a deliberate change) its UTC getters read the studio's wall
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    const dayLabel = `${target.getUTCDate()} ${MONTHS[target.getUTCMonth()]} ${target.getUTCFullYear()}`
    if (!(await picker.locator(`button[aria-label="${dayLabel}"]`).count())) await picker.getByRole('button', { name: 'Next month' }).click()
    await picker.locator(`button[aria-label="${dayLabel}"]`).first().click(); await page.waitForTimeout(1200)
    const dueAfter = new Date(Number(sql(`select due_at from lead_tasks where id='${MEET}'`)) * 1000 + 8 * 3_600_000), was = new Date(dueBefore * 1000 + 8 * 3_600_000)   // (Vicky's fixes 2026-11-26, a deliberate change) on Singapore's wall
    ok(dueAfter.getUTCDate() === target.getUTCDate() && dueAfter.getUTCHours() === was.getUTCHours() && dueAfter.getUTCMinutes() === was.getUTCMinutes(), `a day picked saves and keeps its time (${dueAfter.toString().slice(0, 21)})`)
    await picker.getByRole('button', { name: 'Done' }).click(); await page.waitForTimeout(500)
    const dueText2 = (await due.innerText()).replace(/^\S+\s*/, '').trim()
    ok(SHORT_DUE.test(dueText2) && dueText2 !== dueText, `the row says the new day (${dueText2})`)

    console.log('Members — the same Assign popover')
    await members.getByRole('button', { name: 'Assign members' }).click(); await page.waitForTimeout(600)
    const pop = page.locator('[role="dialog"][aria-label="Assign members"]')
    ok(await pop.isVisible(), 'person_add opens the Assign popover')
    const pickName = sql(`select name from members where id not in (select member_id from task_assignees where task_id='${MEET}') and role='Designer' and is_active=1 order by name limit 1`)
    await pop.locator('label').filter({ has: page.locator(`input[aria-label="Assign ${pickName}"]`) }).first().click(); await page.waitForTimeout(200)
    await pop.getByRole('button', { name: 'Assign', exact: true }).click(); s = await snack(page)
    ok(Number(sql(`select count(*) from task_assignees where task_id='${MEET}'`)) === nAssignees + 1, `a member put on it saves (${pickName}; ${s.split('|')[0].trim()})`)
    ok(await members.locator('[role="img"]').count() >= nAssignees + 1, 'their face joins the row')

    console.log('Tags — the same picker, under the row')
    const addTag = panel.getByTestId('panel-tags')
    await addTag.click(); await page.waitForTimeout(500)
    const tagPick = panel.locator('[class*="tag-picker-module"][class*="__picker"]').first()
    const pr = await rect(tagPick), rowR = await rect(valueOf(panel, 'Tags').locator('xpath=..')), dlR = await rect(panel.locator('dl'))
    ok(!!pr && pr.y >= rowR.y + rowR.height && Math.abs(pr.width - dlR.width) <= 1, `the picker hangs under the Tags row, the body’s width (${pr && Math.round(pr.width)})`)
    await page.screenshot({ path: `${OUT}/c-1440-tag-picker.png` })
    await tagPick.getByText(TAG[1], { exact: true }).first().click(); s = await snack(page)
    ok(sql(`select count(*) from task_tags where task_id='${MEET}' and tag_id='${TAG[0]}'`) === '1', `a tag ticked saves (${TAG[1]}; ${s.split('|')[0].trim()})`)
    await page.keyboard.press('Escape'); await page.waitForTimeout(400)
    ok(await panel.isVisible() && (await panel.getByTestId('panel-tags').innerText()).includes(TAG[1]), `the row says its words (${(await panel.getByTestId('panel-tags').innerText()).replace(/expand_more/, '').trim()})`)
    await panel.getByTestId('panel-tags').click(); await page.waitForTimeout(400)
    ok(await tagPick.isVisible(), 'the words open the same picker')
    await tagPick.getByText(TAG[1], { exact: true }).first().click(); await snack(page)
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    ok(sql(`select count(*) from task_tags where task_id='${MEET}' and tag_id='${TAG[0]}'`) === '0', 'and untick it again')

    console.log('Notes — a box only while typed')
    await notes.click(); await page.waitForTimeout(200)
    ok(await style(notes, 'borderTopColor') !== 'rgba(0, 0, 0, 0)', 'a press shows the box')
    await page.keyboard.type('Bring the tile samples.\nAsk about the ceiling height.')
    const h1 = (await rect(notes)).height
    await panel.getByRole('heading', { name: 'Attachments' }).click(); s = await snack(page)
    ok(sql(`select description from lead_tasks where id='${MEET}'`) === 'Bring the tile samples.\nAsk about the ceiling height.' && /To-do updated/.test(s), 'leaving the notes saves them')
    ok(h1 >= 56 && await style(notes, 'borderTopColor') === 'rgba(0, 0, 0, 0)', `they read as text, two lines tall (${Math.round(h1)})`)
    await notes.click(); await toEnd(notes); await page.keyboard.type(' Bring the plan.'); await page.keyboard.press('Escape'); await page.waitForTimeout(1200)
    ok(await panel.isVisible() && /Bring the plan\.$/.test(sql(`select description from lead_tasks where id='${MEET}'`)), 'Escape keeps the notes typed (saved) and the panel open')
    await page.screenshot({ path: `${OUT}/c-1440-notes.png` })

    console.log('Milestone — the table cell’s menu')
    await valueOf(panel, 'Milestone').getByRole('button').click(); await page.waitForTimeout(400)
    const menu = page.locator('[data-om-menu][role="menu"]')
    const rows = await menu.getByRole('menuitemradio').allInnerTexts()
    ok(rows.length >= 2 && rows[rows.length - 1].trim() === 'Not in a milestone' && (await menu.getByRole('menuitemradio', { checked: true }).innerText()).trim() === 'Not in a milestone', `the menu: the milestones, then “Not in a milestone” (ticked) — ${rows.length} rows`)
    await menu.getByRole('menuitemradio', { name: MILESTONE[1] }).click(); s = await snack(page)
    ok(sql(`select milestone_id from lead_tasks where id='${MEET}'`) === MILESTONE[0] && (await valueOf(panel, 'Milestone').innerText()).includes(MILESTONE[1]), `a milestone picked saves (${MILESTONE[1]}; ${s.split('|')[0].trim()})`)
    await valueOf(panel, 'Milestone').getByRole('button').click(); await page.waitForTimeout(400)
    await menu.getByRole('menuitemradio', { name: 'Not in a milestone' }).click(); await snack(page)
    ok(sql(`select coalesce(milestone_id,'')  from lead_tasks where id='${MEET}'`) === '', 'and taken out again')
    await page.keyboard.press('Escape'); await page.waitForTimeout(500)
    ok(!(await panel.isVisible()), 'Escape outside a field closes the panel, as before')

    console.log('A double-click on a row’s title lands the caret in the panel’s title, selected (T6)')
    const t6 = sql(`select title from lead_tasks where id='${MEET}'`)
    const open = page.locator(`button[aria-label="Open ${t6}"]`).first()
    if (await open.count()) {
      await open.dblclick(); await page.waitForTimeout(800)
      const sel = await page.evaluate(() => { const a = document.activeElement; return a instanceof HTMLTextAreaElement ? { v: a.value, s: a.selectionStart, e: a.selectionEnd } : null })
      ok(!!sel && sel.v === t6 && sel.s === 0 && sel.e === t6.length, 'the title has the caret, its words selected')
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(400)
    } else ok(true, '(the row’s title button is lane A’s now — skipped)')

    console.log('The To-dos place — For is the link to the record’s To-dos')
    await go(page, `/tasks?open=${MEET}`)
    const p2 = panelOf(page)
    const link = valueOf(p2, 'For').locator('a')
    ok(await link.count() === 1 && (await link.innerText()).trim() === 'Benjamin Han' && /\/projects\/a3f655a3-[^?]+\/tasks\?from=%2Ftasks/.test(await link.getAttribute('href')), `the client’s name links to the project’s To-dos, with the way back (${await link.getAttribute('href')})`)
    ok(await p2.getByText('Milestone', { exact: true }).count() === 0, 'no Milestone row where the place has no milestones (as before)')
    await page.screenshot({ path: `${OUT}/c-1440-place-panel.png` })
    if (GENERAL) {
      await go(page, `/tasks?open=${GENERAL}`)
      const g = (await valueOf(panelOf(page), 'For').innerText()).replace(/\s+/g, ' ').trim()
      ok(g === 'General No lead or project', `a to-do on no record: “General”, “No lead or project” (${g})`)
    }

    console.log('A lead’s To-dos tab')
    await go(page, `/leads/${OLIVIA}/tasks?open=${OLIVIA_TASK}`)
    const p3 = panelOf(page)
    ok((await valueOf(p3, 'For').innerText()).replace(/\s+/g, ' ').trim() === `Olivia Martinez Lead · ${sql(`select stage from leads where id = '${OLIVIA}'`)}`, 'For: the lead, “Lead · <its stage>”')   // (the sales demo 2026-12-01, a deliberate change) Olivia is in Contacted in the new base — the stage is read from her record
    ok((await keys(p3)).join(' · ') === 'For · Due · Members · Tags · Created', 'no Milestone on a lead')
    await page.screenshot({ path: `${OUT}/c-1440-lead-panel.png` })

    console.log('An undated to-do with notes; a done one')
    const BEAM = sql(`select id from lead_tasks where lead_id='${BEN}' and due_at is null and done=0 and coalesce(description,'')<>'' order by created_at limit 1`)
    if (BEAM) {
      await go(page, `/projects/${PROJECT}/tasks?open=${BEAM}`)
      const pb = panelOf(page)
      ok((await pb.getByTestId('panel-due').innerText()).replace(/^\S+\s*/, '').trim() === 'Set due date', 'no date: “Set due date”, the calendar_add_on glyph first')
      const bn = pb.getByTestId('panel-notes')
      ok((await bn.inputValue()) === sql(`select description from lead_tasks where id='${BEAM}'`) && await style(bn, 'borderTopColor') === 'rgba(0, 0, 0, 0)', 'its notes read as text, no box')
      await page.screenshot({ path: `${OUT}/c-1440-undated-notes.png` })
    }
    const DONE = sql(`select id from lead_tasks where lead_id='${BEN}' and done=1 and due_at is not null order by created_at limit 1`)
    await go(page, `/projects/${PROJECT}/tasks?open=${DONE}`)
    const pdn = panelOf(page)
    ok(await pdn.getByTestId('panel-due').getAttribute('data-tone') === 'done' && await pdn.getByRole('button', { name: 'Completed' }).count() === 1, 'a done to-do: its day quiet, the foot says Completed')
    await ctx.close()

    /* ───────────── 1440, a Designer ───────────── */
    console.log('A Designer (Germaine) — the same panel, the same saves')
    putBackAll()   // each section starts from the DB as found
    asMember('germaine')
    const ctxD = await b.newContext({ viewport: { width: 1440, height: 1024 } })
    await ctxD.addInitScript(() => { try { localStorage.setItem('om.kb.tipsSeen', '1') } catch {} })
    const pd = await ctxD.newPage(); pd.on('pageerror', (e) => errs.push(String(e)))
    await go(pd, `/projects/${PROJECT}/tasks?open=${MEET}`)
    const pp = panelOf(pd)
    ok((await keys(pp)).join(' · ') === 'For · Due · Members · Tags · Milestone · Created', 'the list as the Owner’s')
    const td = pp.locator('h3 textarea').first()
    await td.click(); await toEnd(td); await pd.keyboard.type(' — G'); await pd.keyboard.press('Tab'); s = await snack(pd)
    ok(/ — G$/.test(sql(`select title from lead_tasks where id='${MEET}'`)), `Tab out of the title saves it (${s.split('|')[0].trim()})`)
    await pd.screenshot({ path: `${OUT}/c-1440-designer.png` })
    await go(pd, `/tasks?open=${MEET}`)
    ok(await valueOf(panelOf(pd), 'For').locator('a').count() === 1, 'the place’s link for a Designer too')
    await ctxD.close()

    /* ───────────── 390, touch ───────────── */
    console.log('390 touch — the sheet: the presets under Due, 44 targets, the pencil at rest')
    putBackAll()
    asMember('dane')
    const ctxP = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
    await ctxP.addInitScript(() => { try { localStorage.setItem('om.kb.tipsSeen', '1') } catch {} })
    const pm = await ctxP.newPage(); pm.on('pageerror', (e) => errs.push(String(e)))
    await go(pm, `/tasks?open=${MEET}`)
    const ps = panelOf(pm)
    ok(await ps.isVisible(), 'the to-do opens as the sheet')
    ok((await keys(ps)).join(' · ') === 'For · Due · Members · Tags · Created', `the same list (${(await keys(ps)).join(' · ')})`)
    const presets = ps.locator('[data-testid="panel-due-presets"] [role="radio"]')
    ok(await presets.count() === 4, 'Due keeps its four presets under it')
    const pen = ps.locator('[class*="task-panel-module"][class*="__pencil"]').first()
    ok(await style(pen, 'opacity') === '1', 'the title’s pencil at rest under a finger')
    const fl = await rect(valueOf(ps, 'For').locator('a'))
    const hitTall = await valueOf(ps, 'For').locator('a').evaluate((e) => { const r = e.getBoundingClientRect(); const x = r.left + Math.min(r.width / 2, 20), mid = r.top + r.height / 2; const on = (y) => { const h = document.elementFromPoint(x, y); return !!h && (h === e || e.contains(h)) }; return on(mid - 20) && on(mid + 20) })
    ok(fl && hitTall, 'the client’s link is a 44 target')
    const tagBtn = (await rect(ps.getByTestId('panel-tags'))), dueB = await rect(ps.getByTestId('panel-due'))
    ok(tagBtn.height >= 44 && dueB.height >= 20, `+ Add tag is 44 tall (${Math.round(tagBtn.height)})`)
    const rowHs = await ps.locator('dl > div').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
    ok(rowHs.every((h) => h >= 44), `every row ≥ 44 (${rowHs.join(' · ')})`)
    const wide = await pm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ok(wide, 'nothing runs off the screen sideways')
    await pm.screenshot({ path: `${OUT}/c-390-panel.png` })
    await presets.filter({ hasText: 'Tomorrow 10:00' }).tap(); await pm.waitForTimeout(1400)
    /* (Vicky's fixes 2026-11-26, a deliberate change — one clock) the preset is 10:00 on the studio's tomorrow, in Singapore: read on its wall */
    const sg = (ms) => new Date(ms + 8 * 3_600_000)   // UTC getters read Singapore's wall
    const tmr = sg(Date.now() + 86_400_000)
    const d390 = sg(Number(sql(`select due_at from lead_tasks where id='${MEET}'`)) * 1000)
    ok(d390.getUTCDate() === tmr.getUTCDate() && d390.getUTCHours() === 10 && d390.getUTCMinutes() === 0, 'a preset sets the day and its hour in one tap')
    ok(/^Tomorrow · 10:00 AM$/.test((await ps.getByTestId('panel-due').innerText()).replace(/^\S+\s*/, '').trim()), 'the row says “Tomorrow · 10:00 AM”')
    await ps.locator('h3 textarea').first().tap(); await pm.waitForTimeout(300)
    ok(await style(pen, 'opacity') === '0', 'typing, the pencil steps aside')
    await toEnd(ps.locator('h3 textarea').first()); await pm.keyboard.type(' 390'); await ps.getByRole('heading', { name: 'Notes' }).tap(); s = await snack(pm)
    ok(/ 390$/.test(sql(`select title from lead_tasks where id='${MEET}'`)), `a tap elsewhere saves the title (${s.split('|')[0].trim()})`)
    await ps.locator('dl').scrollIntoViewIfNeeded()
    await pm.screenshot({ path: `${OUT}/c-390-panel-after.png` })
    await ps.getByTestId('panel-notes').scrollIntoViewIfNeeded()
    await pm.screenshot({ path: `${OUT}/c-390-panel-notes.png` })
    await ctxP.close()

    /* ───────────── 768 touch, a project's tab ───────────── */
    console.log('768 touch — a project’s To-dos tab')
    putBackAll(); asMember('dane')
    const ctxT = await b.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
    const pt = await ctxT.newPage(); pt.on('pageerror', (e) => errs.push(String(e)))
    await go(pt, `/projects/${PROJECT}/tasks?open=${MEET}`)
    const pT = panelOf(pt)
    ok((await keys(pT)).join(' · ') === 'For · Due · Members · Tags · Milestone · Created' && await pT.locator('[data-testid="panel-due-presets"] [role="radio"]').count() === 4, 'the list, the presets under Due')
    const msB = await rect(valueOf(pT, 'Milestone').getByRole('button'))
    ok(msB.height >= 44 && await style(valueOf(pT, 'Milestone').locator('[class*="__caret"]'), 'opacity') === '1', `the Milestone value a 44 box, its caret at rest (${Math.round(msB.height)})`)
    await pt.screenshot({ path: `${OUT}/c-768-project-panel.png` })
    await ctxT.close()
  } finally {
    putBackAll()
    ok(asFound(), 'the DB is as it was found (the to-dos, their members and tags, Activity, the bell, who is signed in, stage logs, stages)')
    fs.rmSync(BAK, { force: true })
    ok(errs.length === 0, `no page errors${errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''}`)
    await b.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})().catch((e) => { console.error(e); process.exit(1) })
