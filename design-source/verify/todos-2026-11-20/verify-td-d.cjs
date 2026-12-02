// To-dos round 2 · lane D (2026-11-20, REG-5550…) — **your usual to-dos** (D12), built on Vicky's word ("go with all your recommendations and
// build it") on the Urban Home report's tab "2 · To-dos". One block per piece, each asserting its rule:
//  A · the gallery   Company › Templates › To-dos: a template's ⋮ › "Use as my usual to-dos" marks it (settings `usual_todos`, the member's
//                    entry only), the card wears "Your usual", its ⋮ then says "Stop using as my usual"; the snackbar's Undo puts the one
//                    before back; a template with no steps can't be it (the row rests with the rule);
//  B · phone + tablet  under a finger (390 · 768): New to-do ▾'s sheet opens on "Your usual to-dos · n"; the empty card carries "Add your
//                    usual to-dos" with its two others, wrapping, nothing sideways; Choose a template's "Make it my usual" shows at rest;
//  C · the menu      a lead's New to-do ▾ (1440): first row "Your usual to-dos · 3" over the titles, a rule, then Blank to-do · From a
//                    template; the menu is the house 320; the row adds the template's to-dos, From a template's snackbar;
//  D · the empty tab "Add your usual to-dos" beside From a template and Add a to-do; it adds them;
//  E · where else    a project's New to-do ▾ offers it; the To-dos place never does; another member (the Owner) has none of it;
//  F · Choose a template  the marked row wears "Your usual"; another row's "Make it my usual" waits for the pointer, marks it, Undo puts it back;
//                    a press on the row still picks it;
//  G · Save as a template  "Make it my usual to-dos", unticked on every opening; ticked, the saved template is the member's usual set;
//  H · the server    setUsualTodos refuses `{ error }`: a template not the studio's, one in the trash, one with no steps, a role that never
//                    adds to-dos on a record (Accounting); null clears it.
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every row it adds is taken away, every value put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-td-d.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-td-d.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots-d')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, "") : `http://localhost:${PORT}`   // a port, or the regression runner's $BASE
const REPO = path.resolve(__dirname, '../../..')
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
const snack = async (page) => (await page.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const youAre = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end`)
/* the route's loading ghost as first painted: the streamed HTML with its scripts removed, so the Suspense fallback stays (ghosts-same's way) */
const loaderOf = async (ctx, url) => {
  const pg = await ctx.newPage()
  await pg.route((u) => u.href === BASE + url, async (route) => {
    const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, '')
    await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } })
  })
  await pg.goto(BASE + url, { waitUntil: 'load' }).catch(() => {}); await pg.waitForTimeout(900)
  const bones = await pg.evaluate(() => { const g = [...document.querySelectorAll('[aria-hidden="true"] [class*="buttons"]')].find((e) => e.getBoundingClientRect().height > 0 && e.children.length >= 2); return g ? [...g.children].map((c) => { const r = c.getBoundingClientRect(); return { top: Math.round(r.top), w: Math.round(r.width) } }) : null })
  return { pg, bones }
}
const usualMap = () => { const v = one(`select value from settings where key='usual_todos'`); try { return v ? JSON.parse(v) : {} } catch { return {} } }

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
const USUAL = 'app/leads/usual-todos-actions.ts'

/* the demo's records this probe reads (today's baseline) */
const KELVIN = '3c1b7221-d4ed-4d1c-aba8-d2549e58f9ff'   // Germaine's, New, one to-do — the drawing's lead
const LIM = '4b13c35b-58f9-47ad-ab57-5aa0a7a8c32d'      // Germaine's, New, no to-dos — the empty tab
const PROJECT = 'a3f655a3-c603-42b0-af12-2767a0500138'  // P-2026-002 Benjamin Han, Germaine's
const LEADS_TPL = 'a7a7581e-4b45-4a64-ab90-7b3f118d8798' // the template with three steps (named "Leads Template" before the sales demo)
const LEADS_NAME = sql(`select name from task_templates where id = '${LEADS_TPL}'`)   // (the sales demo 2026-12-01, a deliberate change) the demo's three-step template is "New lead follow-up" now — its name is read from the record
const TPL1 = '53a859ef-9545-4228-8cc3-11f2183ddff9'      // the one-step template (named "Template 1" before the sales demo)
const TPL1_NAME = sql(`select name from task_templates where id = '${TPL1}'`)   // (the sales demo 2026-12-01, a deliberate change) its name is read from the record
/* (the sales demo 2026-12-01, a deliberate change) the two names no longer share the word "Template": the search that reaches every folder is a letter both names hold, read from the records */
const SEARCH = [...LEADS_NAME.toLowerCase()].find((ch) => /[a-z]/.test(ch) && TPL1_NAME.toLowerCase().includes(ch)) ?? 'e'

/* what the probe puts back: the rows it adds (by rowid), the leads it opens (seen), who "you" are, the setting */
const TABLES = ['lead_tasks', 'task_assignees', 'task_tags', 'task_templates', 'template_tasks', 'notifications', 'lead_events']
const maxRow = Object.fromEntries(TABLES.map((t) => [t, Number(one(`select coalesce(max(rowid), 0) from ${t}`)) || 0]))
const seenBefore = Object.fromEntries([KELVIN, LIM].map((id) => [id, one(`select coalesce(seen_at, 'NULL') from leads where id='${id}'`)]))
const youBefore = one(`select id from members where is_you=1`)
const usualBefore = one(`select value from settings where key='usual_todos'`)
const putBack = () => {
  for (const t of [...TABLES].reverse()) sql(`delete from ${t} where rowid > ${maxRow[t]}`)
  for (const [id, v] of Object.entries(seenBefore)) sql(`update leads set seen_at = ${v === 'NULL' ? 'NULL' : v} where id='${id}'`)
  if (usualBefore) sql(`update settings set value='${usualBefore.replace(/'/g, "''")}' where key='usual_todos'`); else sql(`delete from settings where key='usual_todos'`)
  youAre(youBefore || 'germaine')
}
const tasksOn = (lead) => Number(one(`select count(*) from lead_tasks where lead_id='${lead}'`))

;(async () => {
  const browser = await chromium.launch()
  try {
    youAre('germaine')
    sql(`delete from settings where key='usual_todos'`)
    const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
    desk.setDefaultTimeout(8000)
    const d = await desk.newPage()

    await step('A · Company › Templates › To-dos marks your usual set', async () => {
      await go(d, '/company/templates/tasks')
      /* the demo files both templates in folders (R59): the gallery's search looks in every folder */
      await d.getByPlaceholder('Search templates').fill(SEARCH); await settle(d, 600)
      const kebab = d.getByRole('button', { name: `More options for ${LEADS_NAME}` }).first()
      await kebab.click(); await settle(d, 300)
      const menu = d.locator('[role="menu"]').last()
      ok(await menu.getByRole('menuitem', { name: 'Use as my usual to-dos' }).isVisible(), 'a template’s ⋮ offers “Use as my usual to-dos”')
      await shot(d, 'td-d-01-gallery-menu-1440')
      await menu.getByRole('menuitem', { name: 'Use as my usual to-dos' }).click(); await settle(d, 900)
      ok(usualMap().germaine === LEADS_TPL, 'the setting holds Germaine’s entry → Leads Template', JSON.stringify(usualMap()))
      ok(/Now your usual to-dos/.test(await snack(d)) && /Undo/.test(await snack(d)), 'the snackbar says so, with Undo', await snack(d))
      const card = d.locator('[data-testid="library-card"], [data-testid="library-row"]').filter({ hasText: LEADS_NAME }).first()
      ok(/Your usual/.test(await until(() => words(card), (w) => /Your usual/.test(w))), 'the card wears “Your usual”')
      ok(!/Your usual/.test(await words(d.locator('[data-testid="library-card"], [data-testid="library-row"]').filter({ hasText: TPL1_NAME }))), 'no other card does')
      await shot(d, 'td-d-02-gallery-marked-1440')
      await kebab.click(); await settle(d, 300)
      ok(await d.locator('[role="menu"]').last().getByRole('menuitem', { name: 'Stop using as my usual' }).isVisible(), 'its ⋮ now says “Stop using as my usual”')
      await d.keyboard.press('Escape'); await settle(d, 300)
      // another template, then Undo puts Leads Template back
      await d.getByRole('button', { name: `More options for ${TPL1_NAME}` }).first().click(); await settle(d, 300)
      await d.locator('[role="menu"]').last().getByRole('menuitem', { name: 'Use as my usual to-dos' }).click(); await settle(d, 900)
      ok(usualMap().germaine === TPL1, 'one usual set a member: Template 1 takes its place')
      await d.locator('[role="status"]').getByRole('button', { name: 'Undo' }).last().click(); await settle(d, 900)
      ok(usualMap().germaine === LEADS_TPL, 'Undo puts the one before back (Leads Template)', JSON.stringify(usualMap()))
      // stop, and Undo
      await kebab.click(); await settle(d, 300)
      await d.locator('[role="menu"]').last().getByRole('menuitem', { name: 'Stop using as my usual' }).click(); await settle(d, 900)
      ok(!usualMap().germaine && /No longer your usual to-dos/.test(await snack(d)), 'Stop using clears it, said', await snack(d))
      await d.locator('[role="status"]').getByRole('button', { name: 'Undo' }).last().click(); await settle(d, 900)
      ok(usualMap().germaine === LEADS_TPL, 'its Undo marks it again')
    })

    await step('B · under a finger (390 · 768): the sheet’s first row, the empty card, the dialog’s mark at rest', async () => {
      const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
      phone.setDefaultTimeout(8000)
      const p = await phone.newPage()
      await go(p, `/leads/${KELVIN}/tasks`)
      await p.getByRole('button', { name: 'New to-do' }).first().click(); await settle(p, 500)
      const row = p.getByTestId('usual-todos-row')
      ok(await row.isVisible(), 'the phone’s New to-do sheet opens on your usual to-dos')
      ok(/^Your usual to-dos · 3/.test(await words(row)), 'it reads “Your usual to-dos · 3”', await words(row))
      await shot(p, 'td-d-03-sheet-390')
      await p.keyboard.press('Escape').catch(() => {}); await go(p, `/leads/${LIM}/tasks`)
      const empty = p.getByTestId('tasks-empty')
      ok(await empty.getByTestId('tasks-empty-usual').isVisible() && /Add your usual to-dos/.test(await words(empty.getByTestId('tasks-empty-usual'))), 'the empty card offers “Add your usual to-dos”')
      ok(await empty.getByRole('button', { name: 'From a template' }).isVisible() && await empty.getByRole('button', { name: /New to-do/ }).isVisible(), 'its two others stay')   // (the consistency round 2026-11-25, a deliberate change) "New to-do", R10
      ok(!(await sideways(p)), 'nothing goes sideways at 390')
      const boxes = await empty.locator('button').evaluateAll((bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return { top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } }))
      ok(new Set(boxes.map((b) => b.top)).size === 3 && new Set(boxes.map((b) => b.w)).size === 1 && boxes[0].w > 280, 'the three stack full width (the house rule for an empty card’s three ways in, REG-377)', JSON.stringify(boxes))
      ok(new Set(boxes.map((b) => b.h)).size === 1, 'the button is its two neighbours’ height', boxes.map((b) => b.h).join(','))
      const inset = await empty.evaluate((c) => { const r = c.getBoundingClientRect(), b = c.querySelector('button').getBoundingClientRect(); return [Math.round(b.left - r.left), Math.round(r.right - b.right)] })
      ok(inset[0] >= 24 && inset[1] >= 24 && Math.abs(inset[0] - inset[1]) <= 1, 'they keep off the card’s sides (24 or more, centred)', inset.join(','))
      await shot(p, 'td-d-04-empty-390')
      // the empty tab's loading ghost draws the same three, stacked
      { const { pg, bones } = await loaderOf(phone, `/leads/${LIM}/tasks`)
        ok(!!bones && bones.length === 3 && new Set(bones.map((x) => x.top)).size === 3 && new Set(bones.map((x) => x.w)).size === 1, 'the loading ghost draws three buttons, stacked', JSON.stringify(bones))
        await shot(pg, 'td-d-04b-empty-ghost-390'); await pg.close() }
      // Choose a template: under a finger the mark shows at rest
      await go(p, `/leads/${KELVIN}/tasks`)
      await p.getByRole('button', { name: 'New to-do' }).first().click(); await settle(p, 400)
      await p.getByRole('menuitem', { name: 'From a template' }).click(); await settle(p, 600)
      const dlg = p.getByRole('dialog', { name: 'Choose a template' })
      await dlg.locator('input').first().fill(SEARCH); await settle(p, 400)
      const make = dlg.getByTestId('tpl-make-usual').first()
      ok(await make.isVisible() && Number(await make.evaluate((b) => getComputedStyle(b.parentElement).opacity)) === 1, '“Make it my usual” shows at rest under a finger')
      ok(await make.evaluate((b) => b.getBoundingClientRect().height >= 44), 'its target is 44 under a finger')
      ok(/Your usual/.test(await words(dlg.locator('[class*="tplItem"]').filter({ hasText: LEADS_NAME }))), 'the marked one wears “Your usual”')
      await shot(p, 'td-d-05-choose-390')
      await phone.close()
      const tab = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      tab.setDefaultTimeout(8000)
      const t = await tab.newPage()
      await go(t, `/leads/${KELVIN}/tasks`)
      await t.getByRole('button', { name: /^New to-do/ }).first().click(); await settle(t, 500)
      ok(await t.getByTestId('usual-todos-row').isVisible(), '768 touch: New to-do ▾ opens on your usual to-dos')
      await shot(t, 'td-d-06-menu-768')
      await tab.close()
    })

    await step('C · a lead’s New to-do ▾ (1440): the first row, its titles, the rule; it adds the to-dos', async () => {
      await go(d, `/leads/${KELVIN}/tasks`)
      const before = tasksOn(KELVIN)
      await d.getByRole('button', { name: /^New to-do/ }).first().click(); await settle(d, 400)
      const menu = d.locator('[role="menu"]').last()
      const items = await menu.locator('[role="menuitem"], [role="separator"]').evaluateAll((els) => els.map((e) => (e.getAttribute('role') === 'separator' ? '—' : e.textContent.replace(/\s+/g, ' ').trim())))
      ok(/^Your usual to-dos · 3/.test(items[0] ?? '') && items[1] === '—' && /^Blank to-do/.test(items[2] ?? '') && /^From a template/.test(items[3] ?? ''), 'the order: Your usual to-dos · 3 · a rule · Blank to-do · From a template', items.join(' | '))
      ok(/Call or WhatsApp the lead within 24h, Schedule a meeting with the client, Send the quote for approval/.test(items[0] ?? ''), 'its second line lists the titles', items[0])
      const w = await menu.evaluate((m) => Math.round(m.getBoundingClientRect().width))
      ok(w === 320, 'the menu is the house width for rows with a description (320)', String(w))
      const help = menu.getByTestId('usual-todos-row').locator('[class*="itemHelp"]')
      ok(await help.evaluate((e) => getComputedStyle(e).fontSize === '12px'), 'the titles are the house help line (12)')
      await shot(d, 'td-d-07-menu-1440')
      await menu.getByTestId('usual-todos-row').click(); await settle(d, 1200)
      ok(/3 to-dos added from the template/.test(await snack(d)), 'From a template’s own snackbar: “3 to-dos added from the template”', await snack(d))
      ok(tasksOn(KELVIN) === before + 3, 'three to-dos on the lead', `${before} → ${tasksOn(KELVIN)}`)
      ok(Number(one(`select count(*) from lead_tasks where lead_id='${KELVIN}' and template_id='${LEADS_TPL}' and rowid > ${maxRow.lead_tasks}`)) === 3, 'stamped with the template, as From a template does')
      for (const title of ['Call or WhatsApp the lead within 24h', 'Schedule a meeting with the client', 'Send the quote for approval'])
        ok(await d.getByText(title, { exact: true }).first().isVisible(), `the list shows “${title}”`)
      await shot(d, 'td-d-08-added-1440')
    })

    await step('D · the empty tab’s button (1440)', async () => {
      { const { pg, bones } = await loaderOf(desk, `/leads/${LIM}/tasks`)
        ok(!!bones && bones.length === 3 && new Set(bones.map((x) => x.top)).size === 1 && bones[0].w === 182, 'the loading ghost draws the three in a row, the first at the button’s width', JSON.stringify(bones))
        await shot(pg, 'td-d-09a-empty-ghost-1440'); await pg.close() }
      { youAre('dane'); const { pg, bones } = await loaderOf(desk, `/leads/${LIM}/tasks`); youAre('germaine')
        ok(!!bones && bones.length === 2, 'a member with no usual set: the ghost keeps today’s two', JSON.stringify(bones)); await pg.close() }
      await go(d, `/leads/${LIM}/tasks`)
      const empty = d.getByTestId('tasks-empty')
      const labels = await empty.locator('button').allInnerTexts()
      ok(labels.length === 3 && /Add your usual to-dos/.test(labels[0] ?? '') && /From a template/.test(labels[1] ?? '') && /New to-do/.test(labels[2] ?? ''), 'Add your usual to-dos · From a template · Add a to-do', labels.join(' | '))
      const tops = await empty.locator('button').evaluateAll((bs) => bs.map((b) => Math.round(b.getBoundingClientRect().top)))
      ok(new Set(tops).size === 1, 'one row at a desk')
      const gap = await empty.locator('button').evaluateAll((bs) => { const r = bs.map((b) => b.getBoundingClientRect()); return [Math.round(r[1].left - r[0].right), Math.round(r[2].left - r[1].right)] })
      ok(gap[0] === 12 && gap[1] === 12, 'the house 12 between them', gap.join(','))
      const filled = await empty.locator('button').evaluateAll((bs) => bs.filter((b) => getComputedStyle(b).backgroundColor !== 'rgba(0, 0, 0, 0)' && getComputedStyle(b).backgroundColor !== 'transparent').length)
      ok(filled === 0, 'none filled on a record’s page (the header has the one)')
      await empty.getByTestId('tasks-empty-usual').hover(); await settle(d, 900)
      ok(/Call or WhatsApp the lead within 24h/.test(await words(d.locator('[role="tooltip"]'))), 'its hover lists the titles', await words(d.locator('[role="tooltip"]')))
      await shot(d, 'td-d-09-empty-1440')
      await empty.getByTestId('tasks-empty-usual').click(); await settle(d, 1400)
      ok(/3 to-dos added from the template/.test(await snack(d)) && tasksOn(LIM) === 3, 'it adds the three', `${await snack(d)} · ${tasksOn(LIM)}`)
      ok(!(await d.getByTestId('tasks-empty').isVisible().catch(() => false)), 'the list takes the empty card’s place')
    })

    await step('E · a project offers it; the To-dos place doesn’t; the Owner has none of Germaine’s', async () => {
      await go(d, `/projects/${PROJECT}/tasks`)
      await d.getByRole('button', { name: /^New to-do/ }).first().click(); await settle(d, 400)
      ok(await d.getByTestId('usual-todos-row').isVisible(), 'a project’s New to-do ▾ opens on your usual to-dos')
      await d.keyboard.press('Escape'); await settle(d, 200)
      await go(d, '/tasks')
      await d.getByRole('button', { name: /^New to-do/ }).first().click(); await settle(d, 400)
      ok(await d.getByRole('menuitem', { name: /^Blank to-do/ }).isVisible() && !(await d.getByTestId('usual-todos-row').isVisible().catch(() => false)), 'the To-dos place never offers it')
      await d.keyboard.press('Escape'); await settle(d, 200)
      youAre('dane')
      await go(d, `/leads/${KELVIN}/tasks`)
      await d.getByRole('button', { name: /^New to-do/ }).first().click(); await settle(d, 400)
      ok(!(await d.getByTestId('usual-todos-row').isVisible().catch(() => false)), 'the Owner sees no usual row — the set is Germaine’s own')
      await d.keyboard.press('Escape'); await settle(d, 200)
      await go(d, '/company/templates/tasks')
      ok(!/Your usual/.test(await words(d.locator('main'))), 'nor her “Your usual” mark in the gallery')
      youAre('germaine')
    })

    await step('F · Choose a template: the mark on the row', async () => {
      await go(d, `/leads/${KELVIN}/tasks`)
      await d.getByRole('button', { name: /^New to-do/ }).first().click(); await settle(d, 400)
      await d.getByRole('menuitem', { name: 'From a template' }).click(); await settle(d, 600)
      const dlg = d.getByRole('dialog', { name: 'Choose a template' })
      await dlg.locator('input').first().fill(SEARCH); await settle(d, 400)   // the rows sit in folders; a search looks in every one
      const mine = dlg.locator('[class*="tplItem"]').filter({ hasText: LEADS_NAME })
      const other = dlg.locator('[class*="tplItem"]').filter({ hasText: TPL1_NAME }).filter({ hasNotText: LEADS_NAME })
      ok(/Your usual/.test(await words(mine)), 'the marked row wears “Your usual” at rest')
      const make = other.getByTestId('tpl-make-usual')
      ok(Number(await make.evaluate((b) => getComputedStyle(b.parentElement).opacity)) === 0, '“Make it my usual” rests unseen at a desk')
      ok(await make.evaluate((b) => getComputedStyle(b.parentElement).pointerEvents) === 'none', '…and takes no press while unseen')
      await other.hover(); await settle(d, 400)
      ok(Number(await make.evaluate((b) => getComputedStyle(b.parentElement).opacity)) === 1, 'it shows under the pointer')
      const markLeft = await make.evaluate((e) => e.getBoundingClientRect().left)
      const textRight = await other.locator('[class*="tplText"]').evaluate((e) => { const r = e.getBoundingClientRect(); return r.right - parseFloat(getComputedStyle(e).paddingRight) })
      ok(textRight <= markLeft + 1, 'the row’s words end before the mark begins', `${Math.round(textRight)} ≤ ${Math.round(markLeft)}`)
      await shot(d, 'td-d-10-choose-1440')
      await make.click(); await settle(d, 900)
      ok(usualMap().germaine === TPL1, 'a press marks Template 1', JSON.stringify(usualMap()))
      ok(/Your usual/.test(await until(() => words(other), (w) => /Your usual/.test(w))), 'the mark moves to its row at once')
      ok(await dlg.getByRole('radio', { name: TPL1_NAME }).first().getAttribute('aria-checked') === 'false', 'marking never picks the row')
      await d.locator('[role="status"]').getByRole('button', { name: 'Undo' }).last().click(); await settle(d, 900)
      ok(usualMap().germaine === LEADS_TPL, 'Undo puts Leads Template back')
      await dlg.getByRole('radio', { name: TPL1_NAME }).first().click(); await settle(d, 200)
      ok(await dlg.getByRole('radio', { name: TPL1_NAME }).first().getAttribute('aria-checked') === 'true', 'a press on the row still picks it')
      await dlg.getByRole('button', { name: 'Cancel' }).click(); await settle(d, 300)
    })

    let savedId = ''
    await step('G · Save as a template: “Make it my usual to-dos”', async () => {
      await go(d, `/leads/${KELVIN}/tasks`)
      const more = d.getByRole('button', { name: 'More options', exact: true }).last()   // the toolbar's ⋮ (the page header's is first)
      await more.click(); await settle(d, 300)
      await d.getByRole('menuitem', { name: 'Save as template' }).click(); await settle(d, 500) /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      const dlg = d.getByRole('dialog', { name: 'Save as template' }) /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      const box = dlg.getByRole('checkbox', { name: 'Make it my usual to-dos' })
      ok(await box.count() === 1 && !(await box.isChecked()), 'the box is there, unticked')
      await dlg.getByLabel(/to-do template name/i).fill('Probe usual set'); await settle(d, 200)
      await dlg.locator('label').filter({ hasText: 'Make it my usual to-dos' }).click(); await settle(d, 200)
      ok(await box.isChecked(), 'a press ticks it')
      await shot(d, 'td-d-11-save-1440')
      await dlg.getByRole('button', { name: 'Save' }).click(); await settle(d, 1500)
      savedId = one(`select id from task_templates where name='Probe usual set' and rowid > ${maxRow.task_templates}`)
      ok(!!savedId && usualMap().germaine === savedId, 'the saved template is Germaine’s usual set', JSON.stringify(usualMap()))
      const n = Number(one(`select count(*) from template_tasks where template_id='${savedId}'`))
      await d.getByRole('button', { name: /^New to-do/ }).first().click(); await settle(d, 400)
      ok(new RegExp(`^Your usual to-dos · ${n}`).test(await words(d.getByTestId('usual-todos-row'))), `New to-do ▾ now offers it (· ${n})`, await words(d.getByTestId('usual-todos-row')))
      await d.keyboard.press('Escape'); await settle(d, 200)
      // the box starts unticked on the next opening
      await more.click(); await settle(d, 300)
      await d.getByRole('menuitem', { name: 'Save as template' }).click(); await settle(d, 500) /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      ok(!(await d.getByRole('dialog', { name: 'Save as template' }).getByRole('checkbox', { name: 'Make it my usual to-dos' }).isChecked()), 'it opens unticked again') /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      await d.getByRole('dialog', { name: 'Save as template' }).getByRole('button', { name: 'Cancel' }).click(); await settle(d, 300) /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
    })

    await step('H · the server refuses with the rule', async () => {
      const at = `/leads/${KELVIN}/tasks`
      ok(errorOf(await call(USUAL, 'setUsualTodos', at, ['not-a-template'])) === 'That template is gone', 'a template not the studio’s: “That template is gone”')
      sql(`insert into task_templates (id, name, keep_members, keep_description, created_at, created_by, updated_at, deleted_at) values ('probe-deleted', 'Probe deleted', 1, 1, 0, 'germaine', 0, 1)`)
      sql(`insert into template_tasks (id, template_id, title, kind, sort_order) values ('probe-deleted-1', 'probe-deleted', 'A step', 'General', 0)`)
      ok(errorOf(await call(USUAL, 'setUsualTodos', at, ['probe-deleted'])) === 'The template is deleted — restore it first', 'one in the trash: the house line')
      sql(`insert into task_templates (id, name, keep_members, keep_description, created_at, created_by, updated_at) values ('probe-empty', 'Probe empty', 1, 1, 0, 'germaine', 0)`)
      ok(errorOf(await call(USUAL, 'setUsualTodos', at, ['probe-empty'])) === 'Add a to-do first', 'one with no to-dos: “Add a to-do first”')   // (the to-do consistency round 2026-11-20, a deliberate change) REG-5591, steps → to-dos
      youAre('priya')
      ok(/^Your role doesn’t add to-dos to leads or projects$/.test(errorOf(await call(USUAL, 'setUsualTodos', at, [LEADS_TPL]))), 'Accounting: “Your role doesn’t add to-dos to leads or projects”')
      youAre('germaine')
      const before = usualMap().germaine
      ok(before && !errorOf(await call(USUAL, 'setUsualTodos', at, [null])) && !usualMap().germaine, 'null clears the member’s own entry')
      ok(!errorOf(await call(USUAL, 'setUsualTodos', at, [LEADS_TPL])) && usualMap().germaine === LEADS_TPL, 'a live template with steps is taken')
      sql(`delete from template_tasks where template_id in ('probe-deleted', 'probe-empty')`); sql(`delete from task_templates where id in ('probe-deleted', 'probe-empty')`)
      // the member's entry only: another member's mark stays where it was
      sql(`update settings set value = json_set(value, '$."sarah"', '${TPL1}') where key='usual_todos'`)
      await call(USUAL, 'setUsualTodos', at, [null])
      ok(usualMap().sarah === TPL1 && !usualMap().germaine, 'writing one member’s entry never touches another’s', JSON.stringify(usualMap()))
    })
  } finally {
    putBack()
    await browser.close()
  }
  ok(Number(one(`select count(*) from lead_tasks`)) > 0 && one(`select id from members where is_you=1`) === (youBefore || 'germaine'), 'the probe put everything back')
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
