// The to-do consistency round (2026-11-20 night) · lane P1 — Templates (REG-5577…). His word: "the tasks template creation and the edit view
// looks totally off from the tasks ui that we created now … please make sure all the task related are absolutely consistent across the
// prototype" · on round 2's held questions "take care of them as it is recommended". One block per piece, each asserting its rule:
//  A · the editor reads like the list   the card says "To-dos" + its count and "From a template adds these…"; one quiet Keep line; the list's head
//                    (To-do · Members · Due · Tags); each to-do the list's row — the quiet ring (a picture), the title, faces + "+n", the due in
//                    the template's words ("1 day after", the sentence its tooltip), tags as words, a notes glyph; no field, number or trash at
//                    rest; the handle, "+ Add tags", the person_add beside faces and the ⋮ wait for the pointer; the row says "To-do n of m";
//  B · the panel     a press on a row opens the to-do panel's anatomy (the house Drawer): the title typed in place, Due (the presets as Chips,
//                    the digits box, No due date), Members, Tags, Notes typed in place; no foot; every change saved; ⋮ Duplicate · Remove;
//  C · adding        "+ New to-do": Enter adds and keeps the field, a blank Enter adds "Follow up", Esc leaves; the empty list's house empty state;
//  D · order         ⋮ Move up / Move down, the handle's ↑ / ↓ and a drag; Remove answers with Undo (REG-542's rule);
//  E · the Keep switches off   Members says "The lead’s members" (no picker), the notes glyph and the panel's Notes say "Not kept — …";
//  F · Maison AI     its answers count to-dos, never "steps";
//  G · the gallery   rings in the card's excerpt, "n to-dos · keeps …", the list's To-dos column, "Add to a lead or project…" → one Undo (D1);
//  H · D4            a template's Delete confirm names whose usual to-dos it is (gallery and editor);
//  I · Choose a template   each row: the name, its count, up to three titles "+n"; no "No templates match “”"; From a template → one Undo (D1)
//                    that takes exactly those away — no Activity line, no bell row left;
//  J · Save as a template   "Keep team members" · "Keep descriptions", the editor's words;
//  K · the server    undoApplyTemplate never reaches a to-do typed by hand or another member's; nothing → { removed: 0 };
//  L · 390 · 768 touch   the phone's cards (the handle at rest, a tap opens the panel as a sheet); a touch tablet's table (the handle at rest, the
//                    ⋮ a frozen column); no sideways scroll; the ghost draws rows, not boxes.
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every row it adds is taken away, every value put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-tc-p1.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-tc-p1.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots-p1')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const REPO = path.resolve(__dirname, '../../..')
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
const snack = async (page) => (await page.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const youAre = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end`)
const opacity = (loc) => loc.first().evaluate((el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o }).catch(() => -1)
const undoSnack = async (page) => { await page.locator('[role="status"]').getByRole('button', { name: 'Undo' }).last().click(); await settle(page, 1200) }
const addLink = (page) => page.getByTestId('template-add').getByRole('button').or(page.getByTestId('template-add').getByRole('link')).first()

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
function parse(v) { try { return JSON.parse(v) } catch { return null } }
function readFlight(t) {
  const rows = new Map()
  for (const l of t.split('\n')) { const m = /^([0-9a-f]+):(.*)$/.exec(l); if (m) rows.set(m[1], m[2]) }
  const resolve = (v, depth = 0) => {
    if (depth > 6) return v
    if (typeof v === 'string') { const m = /^\$@?([0-9a-f]+)$/.exec(v); if (m && rows.has(m[1])) return resolve(parse(rows.get(m[1])), depth + 1); return v }
    if (Array.isArray(v)) return v.map((x) => resolve(x, depth + 1))
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolve(x, depth + 1)]))
    return v
  }
  const head = parse(rows.get('0') ?? 'null')
  return resolve(head?.a ?? parse(rows.get('1') ?? 'null'))
}
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, result: null }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, result: r.status === 200 ? readFlight(t) : null }
}
const errorOf = (r) => (r.result && typeof r.result === 'object' && typeof r.result.error === 'string' ? r.result.error : '')
const TASKS = 'app/leads/tasks-actions.ts'

/* the demo's records this probe reads (today's baseline) */
const KELVIN = '3c1b7221-d4ed-4d1c-aba8-d2549e58f9ff'   // Germaine's, New, one to-do
const PROBE = 'tc-p1-probe-template'                     // made here, gone at the end
const TAG = one(`select id from tags order by created_at limit 1`)
const TAG_NAME = one(`select name from tags where id='${TAG}'`)

/* what the probe puts back: the rows it adds (by rowid), the leads it opens (seen), who "you" are, the setting */
const TABLES = ['lead_tasks', 'task_assignees', 'task_tags', 'task_templates', 'template_tasks', 'notifications', 'lead_events', 'tags']
const maxRow = Object.fromEntries(TABLES.map((t) => [t, Number(one(`select coalesce(max(rowid), 0) from ${t}`)) || 0]))
const seenBefore = one(`select coalesce(seen_at, 'NULL') from leads where id='${KELVIN}'`)
const youBefore = one(`select id from members where is_you=1`)
const usualBefore = one(`select value from settings where key='usual_todos'`)
const putBack = () => {
  sql(`delete from template_tasks where template_id like 'tc-p1-%' or template_id in (select id from task_templates where name like 'Probe checklist%')`)
  sql(`delete from task_templates where id like 'tc-p1-%' or name like 'Probe checklist%'`)
  for (const t of [...TABLES].reverse()) sql(`delete from ${t} where rowid > ${maxRow[t]}`)
  sql(`update leads set seen_at = ${seenBefore === 'NULL' ? 'NULL' : seenBefore} where id='${KELVIN}'`)
  if (usualBefore) sql(`update settings set value='${usualBefore.replace(/'/g, "''")}' where key='usual_todos'`); else sql(`delete from settings where key='usual_todos'`)
  youAre(youBefore || 'dane')
}
/* the probe's template: four to-dos — one with three members, a tag and notes, due a day after; one due 3 days after; one with no due; one 7 */
const seed = () => {
  sql(`delete from template_tasks where template_id='${PROBE}'`); sql(`delete from task_templates where id='${PROBE}'`)
  sql(`insert into task_templates (id, name, keep_members, keep_description, created_at, created_by, updated_at) values ('${PROBE}', 'Probe checklist', 1, 1, strftime('%s','now'), 'dane', strftime('%s','now'))`)
  const rows = [
    ['tc-p1-s1', 'Measure site', 'Bring the laser measure', '["dane","germaine","sarah"]', `["${TAG}"]`, 1],
    ['tc-p1-s2', 'Material board', null, '[]', '[]', 3],
    ['tc-p1-s3', 'First quotation', null, '["germaine"]', '[]', null],
    ['tc-p1-s4', 'Send the quote', null, '[]', '[]', 7],
  ]
  rows.forEach(([id, title, desc, m, t, due], i) => sql(`insert into template_tasks (id, template_id, title, description, kind, member_ids, tag_ids, due_days, sort_order) values ('${id}', '${PROBE}', '${title}', ${desc ? `'${desc}'` : 'NULL'}, 'General', '${m}', '${t}', ${due === null ? 'NULL' : due}, ${i})`))
}
const titles = () => sql(`select title from template_tasks where template_id='${PROBE}' order by sort_order`).split('\n').filter(Boolean)

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  try {
    youAre('dane')
    sql(`delete from settings where key='usual_todos'`)
    seed()
    const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
    desk.setDefaultTimeout(8000)
    const d = await desk.newPage()
    d.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
    const ED = `/templates/tasks/${PROBE}`

    await step('A · the editor reads like the list', async () => {
      await go(d, ED, 1800)
      const head = await words(d.locator('[class*="library-editor-module__"][class*="__cardHead"]'))
      ok(/^To-dos ?· ?4/.test(head), 'the card says “To-dos · 4”, the house group count (Vicky’s pending calls 2026-11-25, a deliberate change: R10-2 “Title · n”)', head)
      ok(/From a template adds these to a lead or a project as open to-dos, in this order\./.test(head) && !/Use Template/.test(head), 'its help names what exists: “From a template adds these…”')
      ok(/4 to-dos/.test(await words(d.locator('header').first())) && !/steps?\b/i.test(await words(d.locator('header').first())), 'the header’s chip: “4 to-dos”, never “steps”')
      ok(await d.getByTestId('task-template-keeps').getByRole('switch', { name: 'Keep members' }).count() === 1 && await d.getByTestId('task-template-keeps').getByRole('switch', { name: 'Keep descriptions' }).count() === 1, 'the two Keep switches stay, one line above the list') /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      const heads = (await d.locator('[role="table"] [role="columnheader"]').allInnerTexts()).map((t) => t.trim()).filter(Boolean)
      ok(heads.join('|') === 'TO-DO|MEMBERS|DUE|TAGS', 'the list’s head: To-do · Members · Due · Tags', heads.join('|'))
      const rows = d.getByTestId('template-step')
      ok(await rows.count() === 4, 'each to-do is a row (4)')
      ok(await rows.first().getAttribute('aria-label') === 'To-do 1 of 4: Measure site', 'the row’s name keeps its place: “To-do 1 of 4: …”', await rows.first().getAttribute('aria-label'))
      ok(await d.locator('[role="table"] input, [role="table"] textarea').count() === 0, 'no field at rest — the form went (title, description, due, members, tags boxes)')
      ok(!/\bStep\b|Add a step|Due in \(days\)/.test(await words(d.locator('body'))), 'no “Step”, “Add a step” or “Due in (days)” left on the page')
      const r1 = rows.nth(0), r2 = rows.nth(1), r3 = rows.nth(2)
      ok(await r1.locator('[class*="__ring"]').count() === 1 && await r1.locator('[class*="__ring"]').getAttribute('aria-hidden') === 'true', 'the leading ring is a picture (aria-hidden), not a button')
      ok((await r1.getByTestId('template-step-members').locator('[class*="avatar"]').count()) >= 2 && /\+1/.test(await words(r1.getByTestId('template-step-members'))), 'Members: two faces, then “+1”')
      ok(await words(r1.getByTestId('template-step-due')) === '1 day after' && await words(r2.getByTestId('template-step-due')) === '3 days after', 'Due in the template’s words: “1 day after” · “3 days after”')
      ok(/^Due 1 day after it’s added/.test(await r1.getByTestId('template-step-due').getAttribute('aria-label')), 'its sentence is its name (and its tooltip): “Due 1 day after it’s added”')
      ok(new RegExp(TAG_NAME).test(await words(r1.getByRole('button', { name: /^Tags/ }))), 'Tags as words', TAG_NAME)
      ok(await r1.getByTestId('template-step-notes').count() === 1 && await r2.getByTestId('template-step-notes').count() === 0, 'a notes glyph only where there are notes')
      await d.mouse.move(1430, 1010); await settle(d, 400)
      ok(await opacity(r2.getByTestId('template-step-handle')) === 0 && await opacity(r2.getByTestId('template-step-menu')) === 0, 'at rest the handle and the ⋮ wait for the pointer')
      ok(await opacity(r2.locator('[class*="tasks-table-module__"][class*="__link"]')) === 0, 'at rest “+ Add tags” waits too')
      ok(await opacity(r3.getByTestId('template-step-due')) === 0, 'an undated row’s calendar waits too (the list’s)')
      const overDesk = await d.evaluate(() => [...document.querySelectorAll('[data-testid="template-step"] [role="cell"]')].filter((c) => c.scrollWidth > c.clientWidth + 1 && !c.matches('[class*="__cTags"]')).map((c) => c.className.split('__').pop()))
      ok(!overDesk.length, 'no cell overflows at 1440 (two faces, +1 and person_add fit Members)', overDesk.join(','))
      await shot(d, 'p1-01-editor-rest-1440')
      await r2.hover(); await settle(d, 400)
      ok(await opacity(r2.getByTestId('template-step-handle')) === 1 && await opacity(r2.locator('[class*="__ring"]')) === 0, 'under the pointer the handle takes the ring’s place')
      ok(await opacity(r2.getByTestId('template-step-menu')) === 1 && await opacity(r2.locator('[class*="tasks-table-module__"][class*="__link"]')) === 1, '…and the ⋮ and “+ Add tags” come')
      await shot(d, 'p1-02-editor-hover-1440')
      /* the row's Tags open the house picker at its own 352, fixed (P2b's rule kept) */
      await r2.getByRole('button', { name: /^Tags/ }).click(); await settle(d, 400)
      const picker = d.getByRole('dialog', { name: 'Add Tag' })
      ok(await picker.isVisible() && Math.round((await picker.boundingBox()).width) === 352, 'the row’s Tags open the house picker (352, fixed)')
      await d.keyboard.press('Escape'); await settle(d, 300)
      await r2.getByTestId('template-step-assign').click(); await settle(d, 400)
      ok(await d.getByRole('dialog', { name: 'Assign Member' }).isVisible(), 'person_add opens the Assign Member card')
      await d.keyboard.press('Escape'); await settle(d, 300)
    })

    await step('B · the panel', async () => {
      await go(d, ED, 1800)
      const cell = d.getByTestId('template-step').nth(1).locator('[class*="__cTitle"]')
      const cb = await cell.boundingBox()
      await cell.click({ position: { x: Math.round(cb.width - 24), y: Math.round(cb.height / 2) } }); await settle(d, 600)
      const panel = d.getByTestId('template-panel')
      ok(await panel.isVisible(), 'a press on the row (beside its title) opens the panel')
      const drawer = d.locator('[role="dialog"]').filter({ has: panel }).first()
      ok(/^To-do\b/.test(await words(drawer)), 'the house Drawer, titled “To-do” as the to-do panel', (await words(drawer)).slice(0, 40))
      ok(await d.getByTestId('template-panel-title').inputValue() === 'Material board', 'the title is the heading, typed in place')
      ok(await drawer.getByRole('button', { name: /Mark as done|Completed/ }).count() === 0, 'no foot — a template’s to-do can’t be done (Done stays the page’s one filled button)')
      const chips = (await d.getByTestId('template-panel-due-chips').getByRole('radio').allInnerTexts()).map((t) => t.trim())
      ok(chips.join('|') === 'Same day|1 day after|3 days after|7 days after|No due date', 'Due: the presets as the house Chips', chips.join('|'))
      ok(await d.getByTestId('template-panel-due-chips').getByRole('radio', { name: '3 days after' }).getAttribute('aria-checked') === 'true', 'the to-do’s own day is picked')
      await shot(d, 'p1-03-panel-1440')
      await d.getByTestId('template-panel-due-chips').getByRole('radio', { name: '7 days after' }).click(); await settle(d, 1400)
      ok(one(`select due_days from template_tasks where template_id='${PROBE}' and title='Material board'`) === '7', 'a preset saves (7)')
      ok(await words(d.getByTestId('template-step').nth(1).getByTestId('template-step-due')) === '7 days after', 'the row follows: “7 days after”')
      const box = d.getByTestId('template-panel-due').getByRole('textbox', { name: 'Days after' })
      await box.fill('12'); await box.blur(); await settle(d, 1400)
      ok(one(`select due_days from template_tasks where template_id='${PROBE}' and title='Material board'`) === '12', 'the digits box takes any other day (12)')
      await d.getByTestId('template-panel-due-chips').getByRole('radio', { name: 'No due date' }).click(); await settle(d, 1400)
      ok(one(`select coalesce(due_days, 'NULL') from template_tasks where template_id='${PROBE}' and title='Material board'`) === 'NULL', 'No due date clears it')
      const title = d.getByTestId('template-panel-title')
      await title.click(); await title.fill('Material board — samples'); await title.press('Enter'); await settle(d, 1400)
      ok(titles().includes('Material board — samples'), 'the title typed in place saves')
      const notes = d.getByTestId('template-panel-notes')
      await notes.click(); await notes.fill('Tiles and laminates'); await notes.blur(); await settle(d, 1400)
      ok(one(`select description from template_tasks where template_id='${PROBE}' and title='Material board — samples'`) === 'Tiles and laminates', 'Notes typed in place save as its description')
      await d.getByTestId('template-panel-tags').click(); await settle(d, 400)
      ok(await d.getByRole('dialog', { name: 'Add Tag' }).isVisible(), 'Tags: “+ Add tag” opens the picker')
      await d.keyboard.press('Escape'); await settle(d, 300)
      await drawer.getByRole('button', { name: 'More' }).click(); await settle(d, 300)
      ok((await d.getByRole('menuitem').allInnerTexts()).map((t) => t.trim()).join('|') === 'Duplicate|Remove', 'the head’s ⋮: Duplicate · Remove')
      await d.getByRole('menuitem', { name: 'Duplicate' }).click(); await settle(d, 1400)
      ok(titles().filter((t) => t === 'Material board — samples').length === 2, 'Duplicate adds a copy after it')
      await d.keyboard.press('Escape'); await settle(d, 500)
      ok(!(await panel.isVisible()), 'Esc closes the panel')
    })

    await step('C · adding', async () => {
      await go(d, ED, 1800)
      await addLink(d).click(); await settle(d, 500)
      const field = d.getByTestId('template-add-row').getByRole('textbox')
      ok(await field.evaluate((el) => el === document.activeElement), '“+ New to-do” opens the add row, the caret in it')
      ok(await field.getAttribute('placeholder') === 'Follow up', 'its empty field says what a blank Enter adds: “Follow up”')
      await shot(d, 'p1-04-add-row-1440')
      await field.fill('Site photos'); await field.press('Enter'); await settle(d, 900)
      ok(await d.getByTestId('template-add-row').getByRole('textbox').evaluate((el) => el === document.activeElement && el.value === ''), 'Enter adds it and keeps the field for the next')
      await d.getByTestId('template-add-row').getByRole('textbox').press('Enter'); await settle(d, 1400)
      ok(titles().slice(-2).join('|') === 'Site photos|Follow up', 'a blank Enter adds “Follow up” (the house rule)', titles().join('|'))
      await d.getByTestId('template-add-row').getByRole('textbox').press('Escape'); await settle(d, 400)
      ok(await d.getByTestId('template-add-row').count() === 0, 'Esc leaves')
      /* an empty template: the house empty state, its way in outlined (Done stays the one filled button) */
      sql(`insert into task_templates (id, name, keep_members, keep_description, created_at, created_by, updated_at) values ('tc-p1-empty', 'Probe checklist (empty)', 1, 1, strftime('%s','now'), 'dane', strftime('%s','now'))`)
      await go(d, '/templates/tasks/tc-p1-empty', 1800)
      const empty = d.getByTestId('template-empty')
      ok(await empty.isVisible() && /No to-dos yet/.test(await words(empty)), 'an empty template: the house empty state, “No to-dos yet”')
      const filled = await d.evaluate(() => {
        const t = document.createElement('i'); t.style.color = 'var(--om-color-primary-default)'; document.body.appendChild(t); const primary = getComputedStyle(t).color; t.remove()
        return [...document.querySelectorAll('button, a')].filter((b) => b.offsetParent && getComputedStyle(b).backgroundColor === primary).map((b) => b.innerText.trim())
      })
      ok(filled.length === 1 && filled[0] === 'Done', 'one filled button on the page — Done', filled.join('|'))
      await shot(d, 'p1-04b-empty-1440')
      await d.getByTestId('template-empty-add').click(); await settle(d, 500)
      ok(await d.getByTestId('template-add-row').getByRole('textbox').evaluate((el) => el === document.activeElement), 'its “New to-do” opens the add row')
      await d.keyboard.press('Escape'); await settle(d, 300)
      sql(`delete from template_tasks where template_id='tc-p1-empty'`); sql(`delete from task_templates where id='tc-p1-empty'`)
    })

    await step('D · order and Remove with Undo', async () => {
      seed(); await go(d, ED, 1800)
      const r1 = d.getByTestId('template-step').nth(0)
      await r1.hover(); await r1.getByTestId('template-step-menu').click(); await settle(d, 300)
      ok((await d.getByRole('menuitem').allInnerTexts()).map((t) => t.trim()).join('|') === 'Edit|Move up|Move down|Duplicate|Remove', 'the row’s ⋮: Edit · Move up · Move down · Duplicate · Remove')
      ok(await d.getByRole('menuitem', { name: 'Move up' }).getAttribute('aria-disabled') === 'true', 'the first can’t move up')
      await d.getByRole('menuitem', { name: 'Move down' }).click(); await settle(d, 1400)
      ok(titles().slice(0, 2).join('|') === 'Material board|Measure site', '⋮ Move down saves the order', titles().join('|'))
      const h = d.getByTestId('template-step').nth(1).getByTestId('template-step-handle')
      await h.focus(); await d.keyboard.press('ArrowUp'); await settle(d, 1400)
      ok(titles().slice(0, 2).join('|') === 'Measure site|Material board', 'the handle’s ↑ moves it back', titles().join('|'))
      /* a drag by the handle */
      const a = await d.getByTestId('template-step').nth(0).getByTestId('template-step-handle').boundingBox()
      const b = await d.getByTestId('template-step').nth(2).boundingBox()
      await d.getByTestId('template-step').nth(0).hover()
      await d.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await d.mouse.down()
      for (let i = 1; i <= 12; i++) await d.mouse.move(a.x + a.width / 2, a.y + a.height / 2 + (b.y + b.height / 2 - a.y - a.height / 2) * i / 12 + 4)
      await d.mouse.up(); await settle(d, 1600)
      ok(titles()[0] !== 'Measure site', 'a drag by the handle reorders and saves', titles().join('|'))
      seed(); await go(d, ED, 1800)
      const r2 = d.getByTestId('template-step').nth(1)
      await r2.hover(); await r2.getByTestId('template-step-menu').click(); await settle(d, 300)
      await d.getByRole('menuitem', { name: 'Remove' }).click(); await settle(d, 1400)
      ok(!titles().includes('Material board') && await d.getByTestId('template-step').count() === 3, 'Remove takes it off (saved)')
      ok(/To-do removed/.test(await snack(d)) && /Undo/.test(await snack(d)), 'the snackbar says so, with Undo (REG-542’s rule)', await snack(d))
      await undoSnack(d); await settle(d, 900)
      ok(titles().join('|') === 'Measure site|Material board|First quotation|Send the quote', 'Undo puts it back in its place', titles().join('|'))
    })

    await step('E · the Keep switches off', async () => {
      seed(); await go(d, ED, 1800)
      await d.getByTestId('task-template-keeps').locator('label').filter({ hasText: 'Keep members' }).click(); await settle(d, 400) /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      await d.getByTestId('task-template-keeps').locator('label').filter({ hasText: 'Keep descriptions' }).click(); await settle(d, 1400)
      const r1 = d.getByTestId('template-step').nth(0)
      ok(await words(r1.getByTestId('template-step-members')) === 'The lead’s members' && await r1.getByTestId('template-step-assign').count() === 0, 'Members: “The lead’s members”, no picker')
      ok(await r1.getByTestId('template-step-notes').getAttribute('aria-label') === 'Not kept — switch Keep descriptions on', 'the notes glyph: “Not kept — switch Keep descriptions on”')
      ok(one(`select keep_members || keep_description from task_templates where id='${PROBE}'`) === '00', 'both switches saved')
      await shot(d, 'p1-05-keeps-off-1440')
      await r1.getByTestId('template-step-title').click(); await settle(d, 600)
      ok(/Not kept — switch Keep descriptions on/.test(await words(d.getByTestId('template-panel-notes-off'))) && await d.getByTestId('template-panel-notes').count() === 0, 'the panel’s Notes say so, read only')
      ok(/The lead’s members/.test(await words(d.getByTestId('template-panel-members'))) && await d.getByTestId('template-panel-members').getByRole('button').count() === 0, 'the panel’s Members too — the picker refused')
      await shot(d, 'p1-06-keeps-off-panel-1440')
      await d.keyboard.press('Escape'); await settle(d, 300)
      sql(`update task_templates set keep_members=1, keep_description=1 where id='${PROBE}'`)
    })

    await step('F · Maison AI', async () => {
      await go(d, ED, 1800)
      await d.locator('button[aria-label="Maison AI"]').last().click(); await settle(d, 600)
      const sheet = d.locator('[role="dialog"][aria-label="Maison AI suggestions"]')
      await sheet.locator('button[class*="suggestion"]').filter({ hasText: 'What will it add to a lead?' }).click(); await settle(d, 900)
      const a = await words(sheet)
      ok(/4 to-dos, in this order/.test(a) && /Due 1 day after it’s added/.test(a) && !/\bStep\b|steps?\b/.test(a), 'its answer counts to-dos, its dues in the template’s sentence, no “steps”', a.slice(0, 160))
      await d.keyboard.press('Escape'); await settle(d, 300)
    })

    await step('G · the gallery (D1 — one Undo)', async () => {
      await go(d, '/company/templates/tasks')
      await d.locator('input[placeholder^="Search"]:visible').first().fill('Probe checklist'); await settle(d, 800)   // (r19 2026-12-03, a deliberate change — REG-8310: the Settings list's own search waits folded in its head, first in the page; the gallery's is the one in sight)
      const card = d.locator('[data-testid="library-card"]').filter({ hasText: 'Probe checklist' }).first()
      ok(/4 to-dos · keeps members · descriptions · due dates/.test(await words(card)), 'the card: “4 to-dos · keeps …”', await words(card))
      const glyphs = await card.locator('[class*="__checkRow"] > :first-child').allInnerTexts()
      ok(glyphs.length >= 4 && glyphs.every((g) => /radio_button_unchecked/.test(g)), 'its excerpt draws the list’s ring, not a checkbox (K4)', glyphs.join(','))
      await shot(d, 'p1-07-gallery-1440')
      await d.getByRole('button', { name: 'More options for Probe checklist' }).first().click(); await settle(d, 300)
      ok(await d.getByRole('menuitem', { name: 'Add to a lead or project…' }).isVisible(), 'its ⋮: “Add to a lead or project…”')
      await d.getByRole('menuitem', { name: 'Add to a lead or project…' }).click(); await settle(d, 500)
      const which = d.locator('[role="dialog"]').filter({ hasText: 'which lead or project' }).last()
      ok(await which.isVisible(), 'the dialog asks “… to which lead or project?”')
      const before = Number(one(`select count(*) from lead_tasks where lead_id='${KELVIN}'`))
      const bells = Number(one(`select count(*) from notifications where kind='task_assigned'`))
      await which.getByRole('combobox', { name: /^Lead or project/ }).first().click(); await settle(d, 300)
      await d.getByRole('option', { name: 'Kelvin Goh' }).first().click(); await settle(d, 250)
      await which.getByTestId('pick-lead-confirm').click(); await settle(d, 1500)
      ok(Number(one(`select count(*) from lead_tasks where lead_id='${KELVIN}'`)) === before + 4, 'it adds the four to-dos')
      ok(/4 to-dos added to Kelvin Goh/.test(await snack(d)) && /Undo/.test(await snack(d)), '“4 to-dos added to Kelvin Goh”, with one Undo (D1)', await snack(d))
      ok(Number(one(`select count(*) from notifications where kind='task_assigned'`)) > bells, 'their members heard (the bell)')
      await shot(d, 'p1-08-gallery-added-1440')
      await undoSnack(d)
      ok(Number(one(`select count(*) from lead_tasks where lead_id='${KELVIN}'`)) === before, 'Undo takes exactly those away')
      ok(Number(one(`select count(*) from notifications where kind='task_assigned'`)) === bells, '…and the bell rows they raised')
      ok(Number(one(`select count(*) from lead_events where lead_id='${KELVIN}' and kind='task_deleted' and rowid > ${maxRow.lead_events}`)) === 0, '…with no “deleted” line in Activity (Undo means it never happened)')
      await d.getByRole('radio', { name: 'List view' }).or(d.getByRole('button', { name: 'List view' })).first().click(); await settle(d, 600)
      const cols = (await d.locator('[role="columnheader"]').allInnerTexts()).map((t) => t.replace(/unfold_more|arrow_upward|arrow_downward/g, '').trim())
      ok(cols.includes('TO-DOS') && !cols.includes('STEPS'), 'the list’s column: “To-dos”', cols.join('|'))
      await shot(d, 'p1-09-gallery-list-1440')
      await d.getByRole('radio', { name: 'Grid view' }).or(d.getByRole('button', { name: 'Grid view' })).first().click().catch(() => {}); await settle(d, 400)
    })

    await step('H · D4 — Delete names whose usual to-dos it is', async () => {
      const nameOf = (id) => sql(`select name from members where id = '${id}'`)
      sql(`insert into settings (key, value, updated_at) values ('usual_todos', '{"germaine":"${PROBE}","huimin":"${PROBE}"}', 0) on conflict(key) do update set value=excluded.value`)
      await go(d, '/company/templates/tasks')
      await d.locator('input[placeholder^="Search"]:visible').first().fill('Probe checklist'); await settle(d, 800)   // (r19 2026-12-03, a deliberate change — REG-8310: the Settings list's own search waits folded in its head, first in the page; the gallery's is the one in sight)
      await d.getByRole('button', { name: 'More options for Probe checklist' }).first().click(); await settle(d, 300)
      await d.getByRole('menuitem', { name: 'Delete' }).click(); await settle(d, 500)
      const dlg = d.getByRole('dialog').last()
      ok(new RegExp(`It’s the usual to-dos for ${nameOf('germaine')} and ${nameOf('huimin')}\\.`).test(await words(dlg)), 'the gallery’s confirm: “It’s the usual to-dos for Germaine and Hui Min.”', await words(dlg))   // (the sales demo 2026-12-01, a deliberate change) members carry surnames now — the names are read from the records
      await shot(d, 'p1-10-delete-usual-1440')
      await dlg.getByRole('button', { name: 'Cancel' }).click(); await settle(d, 300)
      sql(`update settings set value='{"dane":"${PROBE}","germaine":"${PROBE}"}' where key='usual_todos'`)
      await go(d, ED, 1800)
      await d.getByRole('button', { name: /^More/ }).first().click(); await settle(d, 300)
      await d.getByRole('menuitem', { name: 'Delete' }).click(); await settle(d, 500)
      ok(new RegExp(`It’s the usual to-dos for you and ${nameOf('germaine')}\\.`).test(await words(d.getByRole('dialog').last())), 'the editor’s confirm says it too, the viewer as “you”', await words(d.getByRole('dialog').last()))
      await d.getByRole('dialog').last().getByRole('button', { name: 'Cancel' }).click(); await settle(d, 300)
      sql(`delete from settings where key='usual_todos'`)
    })

    await step('I · Choose a template (D1 — one Undo)', async () => {
      youAre('germaine')
      await go(d, `/leads/${KELVIN}/tasks`)
      await d.getByRole('button', { name: /^New to-do/ }).first().click(); await settle(d, 300)
      await d.getByRole('menuitem', { name: /From a template/ }).click(); await settle(d, 700)
      const dlg = d.getByRole('dialog', { name: 'Choose a template' })
      ok(!/No templates match “”/.test(await words(dlg)), 'an empty search never says “No templates match “””')
      await dlg.getByRole('searchbox').or(dlg.getByPlaceholder('Search')).first().fill('zzqq'); await settle(d, 400)
      ok(/No templates match “zzqq”\./.test(await words(dlg)), 'a search that finds nothing says so')
      await dlg.getByRole('searchbox').or(dlg.getByPlaceholder('Search')).first().fill('Probe'); await settle(d, 500)
      const row = dlg.getByRole('radio', { name: /^Probe checklist,/ }).first()
      ok(await row.getAttribute('aria-label') === 'Probe checklist, 4 to-dos', 'the row’s name: “Probe checklist, 4 to-dos”')
      ok(await words(row.getByTestId('tpl-count')) === '4', 'its count beside the name, the house count')
      ok(/Measure site · Material board · First quotation \+1/.test(await words(row.getByTestId('tpl-titles'))), 'up to three titles, then “+1”', await words(row.getByTestId('tpl-titles')))
      ok(!/Number of/.test(await words(dlg)), '“Number of to-dos: n” went')
      await shot(d, 'p1-11-choose-1440')
      const before = Number(one(`select count(*) from lead_tasks where lead_id='${KELVIN}'`))
      await row.click(); await dlg.getByRole('button', { name: 'Select' }).click(); await settle(d, 1500)
      ok(Number(one(`select count(*) from lead_tasks where lead_id='${KELVIN}'`)) === before + 4, 'From a template adds them')
      ok(/4 to-dos added from the template/.test(await snack(d)) && /Undo/.test(await snack(d)), '“4 to-dos added from the template”, with one Undo', await snack(d))
      await shot(d, 'p1-12-applied-undo-1440')
      await undoSnack(d)
      ok(Number(one(`select count(*) from lead_tasks where lead_id='${KELVIN}'`)) === before, 'Undo takes exactly those away')
      ok(await until(() => d.getByTestId('task-row').count(), (n) => n === before) === before, 'the list follows')
    })

    await step('J · Save as a template', async () => {
      await go(d, `/leads/${KELVIN}/tasks`)
      await d.locator('[data-testid="task-row-menu"]').first().click({ force: true }); await settle(d, 300)
      await d.getByRole('menuitem', { name: 'Save as template' }).click(); await settle(d, 600) /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      const dlg = d.getByRole('dialog', { name: 'Save as template' }) /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      ok(await dlg.getByRole('switch', { name: 'Keep members' }).count() === 1 && await dlg.getByRole('switch', { name: 'Keep descriptions' }).count() === 1, 'its switches say the editor’s words: “Keep members” · “Keep descriptions”') /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      ok(/Keep members/.test(await words(dlg)) && /Keep descriptions/.test(await words(dlg)) && !/To-do description/.test(await words(dlg)), '…on screen too') /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      await shot(d, 'p1-13-save-1440')
      await dlg.getByRole('button', { name: 'Cancel' }).click(); await settle(d, 300)
      youAre('dane')
    })

    await step('K · the server', async () => {
      const at = `/leads/${KELVIN}/tasks`
      const r0 = await call(TASKS, 'undoApplyTemplate', at, [[]])
      ok(r0.result && r0.result.removed === 0, 'nothing to undo → { removed: 0 }', JSON.stringify(r0.result))
      const hand = one(`select id from lead_tasks where lead_id='${KELVIN}' and template_id is null limit 1`)
      const r1 = await call(TASKS, 'undoApplyTemplate', at, [[hand]])
      ok(!!errorOf(r1) && one(`select count(*) from lead_tasks where id='${hand}'`) === '1', 'a to-do typed by hand is never taken (an error, the row stays)', errorOf(r1))
      sql(`insert into lead_tasks (id, lead_id, title, kind, done, created_at, creator_id, template_id) values ('tc-p1-other', '${KELVIN}', 'Someone else’s', 'General', 0, 0, 'germaine', '${PROBE}')`)
      const r2 = await call(TASKS, 'undoApplyTemplate', at, [['tc-p1-other']])
      ok(!!errorOf(r2) && one(`select count(*) from lead_tasks where id='tc-p1-other'`) === '1', 'another member’s to-do from a template is never taken', errorOf(r2))
      sql(`delete from lead_tasks where id='tc-p1-other'`)
    })

    await step('L · 390 · 768 touch, the ghost', async () => {
      const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const p = await ph.newPage(); p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
      await go(p, ED, 1800)
      const cards = p.getByTestId('template-step')
      ok(await cards.count() === 4 && /task-card-module__/.test(await cards.first().getAttribute('class')), 'a phone: each to-do is the phone’s to-do card')
      ok(await opacity(cards.first().getByTestId('template-step-handle')) === 1, 'the handle at rest, under a finger')
      ok(/1 day after/.test(await words(cards.first())), 'the card says its due in the template’s words')
      ok(!(await sideways(p)), 'no sideways scroll at 390')
      await shot(p, 'p1-14-editor-390', { fullPage: true })
      await cards.nth(1).getByTestId('template-step-title').tap(); await settle(p, 900)
      ok(await p.getByTestId('template-panel').isVisible(), 'a tap opens the panel — the house sheet')
      await shot(p, 'p1-15-panel-390')
      await ph.close()
      const tb = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const t = await tb.newPage()
      await go(t, ED, 1800)
      const r = t.getByTestId('template-step').first()
      ok(await opacity(r.getByTestId('template-step-handle')) === 1 && await opacity(r.getByTestId('template-step-menu')) === 1, 'a touch tablet: the handle and the ⋮ at rest')
      const hb = await r.getByTestId('template-step-handle').boundingBox()
      ok(hb && hb.width >= 44 && hb.height >= 44, `the handle is a 44 target (${hb && Math.round(hb.width)}×${hb && Math.round(hb.height)})`)
      ok(!(await sideways(t)), 'no sideways scroll at 768')
      const over = await t.evaluate(() => [...document.querySelectorAll('[data-testid="template-step"] [role="cell"]')].filter((c) => c.scrollWidth > c.clientWidth + 1 && !c.matches('[class*="__cTags"]')).map((c) => c.className.split('__').pop()))
      ok(!over.length, 'no cell overflows at 768 (two faces, +1 and person_add fit Members)', over.join(','))
      await shot(t, 'p1-16-editor-768')
      await tb.close()
      /* the ghost (loading.tsx as first painted): rows, not boxes */
      const gctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } }); const g = await gctx.newPage()
      await g.route((u) => u.href === BASE + ED, async (route) => { const res = await route.fetch(); const body = (await res.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
      await g.goto(BASE + ED, { waitUntil: 'load' }).catch(() => {}); await g.waitForTimeout(900)
      const ghost = await g.evaluate(() => ({ circles: document.querySelectorAll('[class*="__ghostCircle"]').length, fields: document.querySelectorAll('[class*="ghost-kit"][class*="field"], [class*="__step"]').length }))
      ok(ghost.circles >= 3 && ghost.circles % 3 === 0 && ghost.fields === 0, 'the ghost draws the list’s rows (rings), not the old boxes (the loader’s and the reveal’s, three each)', JSON.stringify(ghost))
      await shot(g, 'p1-17-ghost-1440')
      await gctx.close()
    })
  } finally {
    putBack()
    await browser.close()
  }
  ok(!errors.length, 'no page errors', errors.join(' | '))
  ok(one(`select count(*) from task_templates where id='${PROBE}'`) === '0' && one(`select id from members where is_you=1`) === (youBefore || 'dane'), 'the probe put everything back')
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
