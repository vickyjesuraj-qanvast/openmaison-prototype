// Lead stages 2026-11-04 (REG-4990…5032) — a studio's own lead stages between the seven. One block per rule, each asserting it:
//  · with no studio stage every screen is the one it was (the same DOM, the same pixels, before and after the run's stages are gone);
//  · Settings › Lead management › Lead stages: Add a stage (Name + Comes after), the name rules (the dialog and the server), Rename (the lead,
//    its logs and Activity follow, Undo), Move (Undo), Remove refused while a lead sits in it ("See them"), then removed with Undo;
//  · the listing's pill and stage menu, the kanban's column, the lead page's LEAD STAGES card and header ("Move to Site measured");
//  · a Linear move into a studio stage through its one short step (When defaults to now, never after now), and on past it ("Move to Met");
//  · "Complete Site measured first" in the stage menu and on the server; the server refusing an out-of-order and a backwards move;
//  · a Flexible quick move into a studio stage, with Undo; Marketing refused after Quote Sent (a studio stage after it too);
//  · REG-5005: after a Flexible quick move into Contacted the untouched placeholder log no longer blocks Save;
//  · Sales' Open pipeline and the Dashboard's Pipeline list the studio stage as its own row; Sales' funnel counts it under its milestone;
//  · 390 touch (the Settings card, the step screen) and 768 touch (the listing, the step screen): nothing scrolls sideways.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-stg.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3072'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
/* (the sales demo 2026-12-01, a deliberate change) audit F10: a Settings card past the module's first rests folded under its head and count — on a Settings page the probe opens every closed card (a press on its head) so the controls it reads are drawn */
const go = async (page, url) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page); if (/^\/settings/.test(url)) { await page.evaluate(() => document.querySelectorAll('[data-fold-card]:not([data-open]) button[aria-expanded="false"], [data-testid$="-fold"][data-open="false"] button[aria-expanded="false"]').forEach((b) => b.click())).catch(() => {}); await settle(page, 400) } }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const snack = async (page) => (await page.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  /* the Flight rows by id: a value may point at another row ("$5", "$@5") — followed */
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
  const result = resolve(head?.a ?? parse(rows.get('1') ?? 'null'))
  return { status: r.status, result, value: JSON.stringify(result ?? null), raw: t }
}
function parse(v) { try { return JSON.parse(v) } catch { return null } }
const errorOf = (r) => (r.result && typeof r.result === 'object' && typeof r.result.error === 'string' ? r.result.error : '')
const ACT = 'app/leads/actions.ts', SET = 'app/settings/lead-stages-actions.ts'

/* the demo's records, read by name */
const lead = (name) => one(`select id from leads where name = '${name}' and deleted_at is null and direct = 0`)
const FARAH = lead('Farah Ahmad'), PRIYA = lead('Priya Nair'), JONATHAN = lead('Jonathan Teo'), VIVIEN = lead('Vivien Lee')
/* (the sales demo 2026-12-01, a deliberate change) Marcus Chen is a Lost lead in today's demo (R209): the lead the quick move into Contacted runs on is any New lead with an owner (a lead needs one before it leaves New), picked by that state */
const MARCUS = one(`select l.id from leads l where l.stage = 'New' and l.deleted_at is null and exists (select 1 from lead_assignees a where a.lead_id = l.id) order by l.name limit 1`)
const stageOf = (id) => one(`select stage from leads where id = '${id}'`)
const STAGES_ROW = () => parse(one(`select value from settings where key = 'lead_stages'`))
const ownStage = (name) => (STAGES_ROW()?.custom ?? []).find((c) => c.name === name)
const SITE = 'Site measured', SITE2 = 'Site visit done', REVIEW = 'Design review'
const pad = (n) => String(n).padStart(2, '0')
const inputNow = () => { const d = new Date(); const h = d.getHours() % 12 || 12; return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}, ${h}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}` }
const inputLater = () => { const d = new Date(Date.now() + 3 * 86_400_000); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}, 10:00 AM` }

;(async () => {
  const T0 = Number(one(`select strftime('%s','now')`)) - 2
  const KEEP = {
    movement: one(`select value from settings where key = 'stage_movement'`), stages: one(`select value from settings where key = 'lead_stages'`), you: one(`select id from members where is_you = 1`),
    leads: Object.fromEntries([FARAH, PRIYA, JONATHAN, MARCUS, VIVIEN].map((id) => [id, stageOf(id)])),
    /* opening a lead clears its new mark, a move stamps its updated_at — both put back, so the pages compare pixel for pixel */
    marks: Object.fromEntries([FARAH, PRIYA, JONATHAN, MARCUS, VIVIEN].map((id) => [id, { seen: one(`select ifnull(seen_at, 'null') from leads where id = '${id}'`), updated: one(`select updated_at from leads where id = '${id}'`) }])),
    logs: one(`select count(*) from stage_logs`),
  }
  const putMarks = () => { for (const [id, m] of Object.entries(KEEP.marks)) sql(`update leads set seen_at = ${m.seen}, updated_at = ${m.updated} where id = '${id}'`) }
  const putSetting = (key, value) => (value ? sql(`insert or replace into settings (key, value, updated_at) values ('${key}', '${value.replace(/'/g, "''")}', strftime('%s','now'))`) : sql(`delete from settings where key = '${key}'`))
  sql(`update members set is_you = (id = 'dane')`)
  putSetting('stage_movement', '"linear"')
  putSetting('lead_stages', '')

  const browser = await chromium.launch()
  const errors = []
  const watch = (p) => { p.on('pageerror', (e) => errors.push(`${p.url()} · ${e.message}`)) }
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const p = await desk.newPage(); watch(p)
  const wizard = () => p.locator('[role="dialog"][aria-label="Move stage"]')
  const card = () => p.locator('#lead-stages')
  const stageRows = async () => (await card().locator('[role="row"][data-testid^="lead-stage-"]').evaluateAll((els) => els.map((e) => e.querySelector('[role="cell"]')?.textContent?.trim() ?? '')))
  const pillMenu = async () => {
    await p.getByRole('button', { name: /^(Open leads|All leads|Mine) · / }).first().click(); await p.waitForTimeout(400)   // (the calm Leads follow-ups 2026-11-21, a deliberate change) the listing opens on Open leads
    const items = (await p.locator('[role="menuitemradio"]').allInnerTexts()).map((t) => t.replace(/\s+\d+$/, '').trim())
    await p.keyboard.press('Escape'); await p.waitForTimeout(300)
    return items
  }
  const columns = () => p.locator('[data-stage]').evaluateAll((els) => els.map((e) => e.getAttribute('data-stage')))
  const stagesCard = () => p.locator('[data-card="lead-stages"]:visible').first()
  const leadStageRows = () => stagesCard().locator('button[data-state]').evaluateAll((els) => els.map((e) => e.querySelector('[class*="nameGroup"] > span')?.textContent?.trim() ?? ''))
  const primary = () => p.locator('[data-testid="header-primary"] button')
  const before = {}

  try {
    /* the pure rules first — the same build's lib, no server */
    await step('the pure rules (stg-pure.mts · stg-readers-pure.mts)', async () => {
      for (const f of ['stg-pure.mts', 'stg-readers-pure.mts']) {
        let out = ''
        try { out = execSync(`npx tsx --tsconfig tsconfig.json "${path.join(REPO, 'design-source/verify/lead-stages-2026-11-04', f)}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
        const fails = out.split('\n').filter((l) => /^FAIL/.test(l))
        const passes = out.split('\n').filter((l) => /^PASS/.test(l)).length
        ok(passes >= 10 && fails.length === 0, `${f}: ${passes} rules hold`, fails.join(' | '))
      }
    })

    /* ── 0 · with no studio stage — the record of every screen, to compare at the end ── */
    await step('no studio stage: the seven, as they were', async () => {
      await go(p, '/settings?section=leads')
      ok(JSON.stringify(await stageRows()) === JSON.stringify(['New', 'Contacted', 'Met', 'Quote Sent', 'Won', 'On hold', 'Lost']), 'Settings lists the seven, in their order', JSON.stringify(await stageRows()))   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: the stage reads "On hold"
      ok(await card().locator('[data-own]').count() === 0 && await card().getByTestId('lead-stage-add').isVisible(), 'the three tracks, and Add a stage under the active rows for an Owner')
      before.card = await card().screenshot()
      await go(p, '/leads?view=kanban')
      before.columns = await columns()
      ok(JSON.stringify(before.columns) === JSON.stringify(['New', 'Contacted', 'Met', 'Quote Sent', 'Won', 'On Hold', 'Lost']), 'the kanban: the seven columns')
      await go(p, '/leads')
      before.pill = await pillMenu()
      before.listing = await p.locator('main').screenshot()
      await go(p, `/leads/${FARAH}`)
      before.timeline = await leadStageRows()
      ok(JSON.stringify(before.timeline) === JSON.stringify(['New', 'Contacted', 'Met', 'Quote Sent', 'Won']), 'LEAD STAGES: five rows', JSON.stringify(before.timeline))
      ok((await primary().innerText()).trim() === 'Move to Met', 'the header reads "Move to Met"')
      before.stagesCard = await stagesCard().screenshot()
      await go(p, '/company/reports/leads?report=sales')
      before.funnel = (await p.getByTestId('sales-funnel').innerText().catch(() => '')).replace(/\s+/g, ' ')
      before.pipeline = (await p.getByTestId('sales-pipeline').innerText().catch(() => '')).replace(/\s+/g, ' ')
    })

    /* ── 1 · the name rules, in the dialog and on the server ── */
    await step('the name rules', async () => {
      await go(p, '/settings?section=leads')
      await card().getByTestId('lead-stage-add').click(); await p.waitForTimeout(400)
      const dlg = p.getByTestId('lead-stage-dialog')
      ok(await dlg.isVisible(), 'Add a stage opens the house dialog')
      const tryName = async (name) => { await dlg.getByLabel('Name').fill(name); await p.getByTestId('lead-stage-save').click(); await p.waitForTimeout(300); return (await dlg.innerText()).replace(/\s+/g, ' ') }
      ok((await tryName('contacted')).includes('Already a stage as “Contacted”'), 'a name of the seven (any case) is refused')
      ok((await tryName('Mine')).includes('a word the listing already uses'), 'a listing scope word is refused')
      ok((await tryName('A')).includes('2 to 30 characters'), 'a name under 2 characters is refused')
      const places = await (async () => { await dlg.getByLabel('Comes after').click(); await p.waitForTimeout(300); const t = await p.getByRole('option').allInnerTexts(); await p.keyboard.press('Escape'); await p.waitForTimeout(200); return t.map((x) => x.trim()) })()
      ok(JSON.stringify(places) === JSON.stringify(['New', 'Contacted', 'Met', 'Quote Sent']), 'Comes after offers New · Contacted · Met · Quote Sent — never Won, never the parked two', JSON.stringify(places))
      await shot(p, '01-name-rules')
      await p.locator('[role="dialog"]').filter({ has: p.getByTestId('lead-stage-dialog') }).getByRole('button', { name: 'Cancel', exact: true }).click(); await p.waitForTimeout(400)
      ok(errorOf(await call(SET, 'addLeadStage', '/settings', [{ name: 'Won', place: 'New' }])).includes('already a stage'), 'the server refuses a name of the seven')
      ok(errorOf(await call(SET, 'addLeadStage', '/settings', [{ name: 'Odd one', place: 'Won' }])).includes('Choose where the stage comes in'), 'the server refuses a stage after Won')
      ok(errorOf(await call(SET, 'addLeadStage', '/settings', [{ name: 'Odd one', place: 'On Hold' }])).includes('Choose where the stage comes in'), 'the server refuses a stage among the parked two')
      ok(!STAGES_ROW(), 'nothing was written')
    })

    /* ── 2 · Add a stage ── */
    await step('Add a stage — Site measured after Contacted', async () => {
      await card().getByTestId('lead-stage-add').click(); await p.waitForTimeout(400)
      await p.getByTestId('lead-stage-dialog').getByLabel('Name').fill(SITE)
      await p.getByTestId('lead-stage-save').click()
      await until(() => snack(p), (t) => t.includes('added'))
      ok((await snack(p)).includes(`${SITE} added after Contacted`), 'the snackbar says where it came in')
      await settle(p)
      ok(JSON.stringify(await stageRows()) === JSON.stringify(['New', 'Contacted', SITE, 'Met', 'Quote Sent', 'Won', 'On hold', 'Lost']), 'Settings lists it in place', JSON.stringify(await stageRows()))   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: the stage reads "On hold"
      ok(!!ownStage(SITE) && ownStage(SITE).after === 'Contacted', 'the setting keeps it after Contacted, with its id')
      ok(await card().locator('[data-own]').count() === 1 && await card().getByTestId('lead-stage-menu-site-measured').isVisible(), 'its row has its ⋮; the table takes its fourth track')
      await shot(p, '02-settings-own-stage')
      await card().screenshot({ path: path.join(dir, '02-settings-card-1440.png') })
    })

    /* ── 3 · the listing, the kanban ── */
    await step('the listing and the kanban list it in place', async () => {
      await go(p, '/leads')
      const items = await pillMenu()
      const at = items.indexOf(SITE)
      ok(at > items.indexOf('Contacted') && at < items.indexOf('Met'), 'the pill menu lists it between Contacted and Met', JSON.stringify(items))
      await go(p, '/leads?view=kanban')
      ok(JSON.stringify(await columns()) === JSON.stringify(['New', 'Contacted', SITE, 'Met', 'Quote Sent', 'Won', 'On Hold', 'Lost']), 'the kanban has its column in the Active band')
      await shot(p, '03-kanban-own-column')
      await go(p, '/leads?scope=site-measured')
      ok(await p.getByRole('button', { name: `${SITE} · 0` }).count() > 0 || (await p.locator('main').innerText()).includes(`${SITE} · 0`), 'the address scopes the listing to it (site-measured)')
    })

    /* ── 4 · a Linear move into it through its step, and on past it ── */
    await step('Linear: Farah moves into Site measured through its step', async () => {
      await go(p, `/leads/${FARAH}`)
      ok(JSON.stringify(await leadStageRows()) === JSON.stringify(['New', 'Contacted', SITE, 'Met', 'Quote Sent', 'Won']), 'LEAD STAGES lists it as its own row')
      ok((await primary().innerText()).trim() === `Move to ${SITE}`, 'the header reads "Move to Site measured"')
      await primary().click(); await p.waitForTimeout(900)
      ok(await wizard().getByTestId('studio-step').isVisible(), 'the window opens its one short step')
      const rail = await wizard().locator('[role="tab"]').allInnerTexts()
      ok(JSON.stringify(rail.map((t) => t.split('\n').pop().trim())) === JSON.stringify(['New', 'Contacted', SITE, 'Met', 'Quote Sent', 'Won']), 'the rail walks the studio’s journey', JSON.stringify(rail))
      ok(await wizard().getByText('Auto fill').count() === 0, 'no Auto Fill on a studio stage')
      const when = await wizard().locator('button[aria-haspopup="dialog"]').first().innerText()
      ok(/\d{1,2} \w{3} \d{4}/.test(when), 'When opens at now', when)
      await wizard().getByRole('textbox').first().fill('Measured the kitchen and both bathrooms')
      await shot(p, '04-move-window-step')
      await wizard().getByRole('button', { name: 'Save', exact: true }).click()
      await until(() => snack(p), (t) => t.includes('Moved to'))
      ok((await snack(p)).includes(`Moved to ${SITE}`), 'Save moves it — no suggested tasks')
      ok(stageOf(FARAH) === SITE, 'the lead is in Site measured')
      const pay = parse(one(`select payload from stage_logs where lead_id = '${FARAH}' and to_stage = '${SITE}' order by created_at desc limit 1`))
      const own = ownStage(SITE)
      ok(!!pay?.studio?.[own.id]?.when && pay.studio[own.id].notes.includes('kitchen'), 'the step is kept under the stage’s id (When and Notes)')
      await go(p, `/leads/${FARAH}`)
      ok((await primary().innerText()).trim() === 'Move to Met', 'past it, the header reads "Move to Met"')
      await shot(p, '04-lead-page-in-own-stage')
      await stagesCard().screenshot({ path: path.join(dir, '04-lead-stages-card-1440.png') })
    })

    /* ── 5 · "Complete Site measured first" — the menu, and the server ── */
    await step('Linear: Met waits for Site measured', async () => {
      await go(p, `/leads/${PRIYA}`)
      await p.getByRole('button', { name: /^Stage: / }).click(); await p.waitForTimeout(400)
      const met = p.locator('[role="menu"] [role="menuitem"]').filter({ hasText: /^Met/ }).first()
      ok(await met.getAttribute('aria-disabled') === 'true', 'the stage menu locks Met for a Contacted lead')
      await met.hover(); await p.waitForTimeout(700)
      ok((await p.locator('[role="tooltip"]').allInnerTexts()).join(' ').includes(`Complete ${SITE} first`), 'its tooltip says "Complete Site measured first"')
      await shot(p, '05-complete-first')
      await p.keyboard.press('Escape')
      const r = await call(ACT, 'quickMoveStage', `/leads/${PRIYA}`, [{ leadId: PRIYA, fromStage: 'Contacted', toStage: 'Met' }])
      ok(errorOf(r) === `Complete ${SITE} first`, 'the server refuses the out-of-order move in the gate’s words', errorOf(r))
      const r2 = await call(ACT, 'moveStage', `/leads/${PRIYA}`, [{ leadId: PRIYA, fromStage: 'Contacted', toStage: 'Quote Sent', payload: { quick: true }, tasks: [] }])
      ok(errorOf(r2) === `Complete ${SITE} first`, 'moveStage refuses it too', errorOf(r2))
      const back = await call(ACT, 'quickMoveStage', `/leads/${FARAH}`, [{ leadId: FARAH, fromStage: SITE, toStage: 'Contacted' }])
      ok(errorOf(back).includes('already completed — stages don’t move back'), 'the server refuses a backwards move', errorOf(back))
      ok(stageOf(PRIYA) === 'Contacted' && stageOf(FARAH) === SITE, 'nothing moved')
    })

    /* ── 6 · the step's checks on the server ── */
    await step('the step’s When — required, never after now — on the server', async () => {
      const id = ownStage(SITE).id
      const base = { logs: [], meetings: [], assignees: [] }
      const empty = await call(ACT, 'moveStage', `/leads/${PRIYA}`, [{ leadId: PRIYA, fromStage: 'Contacted', toStage: SITE, payload: { ...base, studio: {} }, tasks: [] }])
      ok(errorOf(empty).startsWith(`The ${SITE} step isn’t complete — When`), 'a step with no When is refused, named by its field', errorOf(empty))
      const later = await call(ACT, 'moveStage', `/leads/${PRIYA}`, [{ leadId: PRIYA, fromStage: 'Contacted', toStage: SITE, payload: { ...base, studio: { [id]: { when: inputLater(), notes: '', files: [] } } }, tasks: [] }])
      ok(errorOf(later).includes('When'), 'a When after now is refused', errorOf(later))
      ok(stageOf(PRIYA) === 'Contacted', 'Priya stays in Contacted')
    })

    /* ── 7 · Flexible: a quick move into it, with Undo ── */
    await step('Flexible: a quick move into Site measured, Undo puts it back', async () => {
      putSetting('stage_movement', '"flexible"')
      await go(p, '/leads')
      await p.locator(`[data-kb-id="${JONATHAN}"] [data-kb="move-stage"]`).click(); await p.waitForTimeout(400)
      await p.locator('[role="menu"] [role="menuitem"]').filter({ hasText: new RegExp(`^${SITE}`) }).first().click()
      await until(() => snack(p), (t) => t.includes('Moved to'))
      ok((await snack(p)).includes(`Moved to ${SITE}`) && stageOf(JONATHAN) === SITE, 'the lead moves at once, the snackbar says so')
      await shot(p, '07-flexible-quick-move')
      await p.locator('[role="status"]').getByRole('button', { name: 'Undo' }).click()
      ok((await until(() => stageOf(JONATHAN), (s) => s === 'Contacted')) === 'Contacted', 'Undo puts it back in Contacted')
    })

    /* ── 8 · REG-5005: the untouched placeholder log after a Flexible quick move ── */
    await step('REG-5005: a quick move into Contacted, then Add log and Save', async () => {
      const r = await call(ACT, 'quickMoveStage', '/leads', [{ leadId: MARCUS, fromStage: 'New', toStage: 'Contacted' }])
      ok(!errorOf(r) && stageOf(MARCUS) === 'Contacted', 'Marcus moves to Contacted at once (no window)', errorOf(r))
      await go(p, `/leads/${MARCUS}`)
      await stagesCard().locator('button[data-state]').filter({ hasText: 'Contacted' }).first().click(); await p.waitForTimeout(900)
      ok(await wizard().isVisible(), 'the Contacted step opens, completed')
      await wizard().getByRole('button', { name: 'Add log' }).click(); await p.waitForTimeout(400)
      const logs = wizard().locator('[class*="logCard"]')
      ok(await logs.count() === 2, 'the placeholder Log 1 and the new Log 2', String(await logs.count()))
      const log2 = logs.nth(1)
      await log2.getByRole('radio', { name: 'Call', exact: true }).click()
      await log2.locator('button[aria-haspopup="dialog"]').first().click(); await p.waitForTimeout(300)
      const today = new Date(); const dayLabel = `${today.getDate()} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][today.getMonth()]} ${today.getFullYear()}`
      await p.locator('#om-date-picker').getByRole('button', { name: dayLabel, exact: true }).click()
      await p.locator('#om-date-picker').getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(300)
      await log2.getByRole('radiogroup', { name: 'How it went', exact: true }).getByRole('radio', { name: 'Connected', exact: true }).click(); await p.waitForTimeout(300)
      await wizard().getByRole('button', { name: 'Save changes', exact: true }).click()
      await until(() => snack(p), (t) => t.includes('details updated'))
      ok((await snack(p)).includes('Contacted details updated'), 'Save lands — the untouched placeholder no longer blocks it', await snack(p))
      ok(await wizard().count() === 0, 'the window closes')
      const kept = parse(one(`select payload from stage_logs where lead_id = '${MARCUS}' and to_stage = 'Contacted' order by created_at desc limit 1`))
      ok(Array.isArray(kept?.logs) && kept.logs.length === 1 && kept.logs[0].channel === 'Call', 'only the written log is kept')
      putSetting('stage_movement', '"linear"')
      /* Marcus back in New (the funnel below compares figures with the run's start) */
      sql(`delete from stage_logs where lead_id = '${MARCUS}' and created_at >= ${T0}`)
      sql(`update leads set stage = '${KEEP.leads[MARCUS]}' where id = '${MARCUS}'`)
    })

    /* ── 9 · Marketing past Quote Sent ── */
    await step('Marketing: never Quote Sent, Won or a studio stage after Quote Sent', async () => {
      const add = await call(SET, 'addLeadStage', '/settings', [{ name: REVIEW, place: 'Quote Sent' }])
      ok(!errorOf(add) && !!ownStage(REVIEW), 'a second stage, after Quote Sent', errorOf(add))
      sql(`update members set is_you = (id = 'nurul')`)
      putSetting('stage_movement', '"flexible"')
      const r = await call(ACT, 'quickMoveStage', `/leads/${VIVIEN}`, [{ leadId: VIVIEN, fromStage: 'Quote Sent', toStage: REVIEW }])
      ok(errorOf(r) === `${REVIEW} comes after Quote Sent — the lead’s designer moves it there`, 'the server refuses Marketing a studio stage after Quote Sent', errorOf(r))
      await go(p, `/leads/${VIVIEN}`)
      await p.getByRole('button', { name: /^Stage: / }).click(); await p.waitForTimeout(400)
      const row = p.locator('[role="menu"] [role="menuitem"]').filter({ hasText: new RegExp(`^${REVIEW}`) }).first()
      ok(await row.getAttribute('aria-disabled') === 'true', 'the stage menu locks it for Marketing')
      await p.keyboard.press('Escape')
      const ok2 = await call(ACT, 'quickMoveStage', `/leads/${PRIYA}`, [{ leadId: PRIYA, fromStage: 'Contacted', toStage: SITE }])
      ok(!errorOf(ok2) && stageOf(PRIYA) === SITE, 'Marketing may still move a lead into a studio stage before Quote Sent', errorOf(ok2))
      sql(`update members set is_you = (id = 'dane')`)
      putSetting('stage_movement', '"linear"')
    })

    /* ── 10 · Sales and the Dashboard ── */
    await step('Sales and the Dashboard read it', async () => {
      await go(p, '/company/reports/leads?report=sales')
      const pipe = (await p.getByTestId('sales-pipeline').innerText().catch(() => '')).replace(/\s+/g, ' ')
      ok(pipe.includes(SITE), 'Sales’ Open pipeline lists Site measured as its own row', pipe.slice(0, 200))
      const funnel = (await p.getByTestId('sales-funnel').innerText().catch(() => '')).replace(/\s+/g, ' ')
      ok(funnel === before.funnel, 'Sales’ funnel counts it under its milestone (the figures unchanged)', `${before.funnel.slice(0, 120)} ≠ ${funnel.slice(0, 120)}`)
      await shot(p, '10-sales-pipeline')
      await go(p, '/dashboard')
      const bars = await p.getByTestId('pipeline-stage').evaluateAll((els) => els.map((e) => e.getAttribute('data-stage')))
      ok(bars.includes(SITE) && bars.indexOf(SITE) === bars.indexOf('Contacted') + 1, 'the Dashboard’s Pipeline has its bar after Contacted', JSON.stringify(bars))
      await shot(p, '10-dashboard-pipeline')
    })

    /* ── 11 · Rename — the records follow, Undo ── */
    await step('Rename: the lead, its logs and Activity follow; Undo renames it back', async () => {
      await go(p, '/settings?section=leads')
      await card().getByTestId('lead-stage-menu-site-measured').click(); await p.waitForTimeout(300)
      await p.locator('[role="menu"]').getByText('Rename', { exact: true }) /* (the sales demo 2026-12-01, a deliberate change) a ⋮'s verbs carry no “…” */.click(); await p.waitForTimeout(400)
      await p.getByTestId('lead-stage-dialog').getByLabel('Name').fill(SITE2)
      await p.getByTestId('lead-stage-save').click()
      await until(() => snack(p), (t) => t.includes('is now'))
      ok((await snack(p)).includes(`${SITE} is now ${SITE2} — its leads follow`), 'the snackbar says the leads follow')
      ok(stageOf(FARAH) === SITE2 && stageOf(PRIYA) === SITE2, 'the leads in it follow')
      ok(one(`select count(*) from stage_logs where to_stage = '${SITE}' or from_stage = '${SITE}'`) === '0' && Number(one(`select count(*) from stage_logs where to_stage = '${SITE2}'`)) >= 2, 'every stage log that named it follows')
      const p2 = await desk.newPage(); watch(p2)
      await go(p2, `/leads/${FARAH}/activity`)
      ok((await p2.locator('main').innerText()).includes(SITE2), 'Activity prints the new name')
      await p2.close()
      await p.locator('[role="status"]').getByRole('button', { name: 'Undo' }).click()
      ok((await until(() => stageOf(FARAH), (s) => s === SITE)) === SITE, 'Undo renames it back — the leads with it')
    })

    /* ── 12 · Move — Undo ── */
    await step('Move: Comes after Met, Undo puts it back', async () => {
      await go(p, '/settings?section=leads')
      await card().getByTestId('lead-stage-menu-site-measured').click(); await p.waitForTimeout(300)
      await p.locator('[role="menu"]').getByText('Move', { exact: true }) /* (the sales demo 2026-12-01, a deliberate change) a ⋮'s verbs carry no “…” */.click(); await p.waitForTimeout(400)
      await p.getByTestId('lead-stage-dialog').getByLabel('Comes after').click(); await p.waitForTimeout(300)
      await p.getByRole('option', { name: 'Met', exact: true }).click(); await p.waitForTimeout(200)
      await p.getByTestId('lead-stage-save').click()
      await until(() => snack(p), (t) => t.includes('now comes after'))
      ok(ownStage(SITE).after === 'Met', 'it now comes after Met')
      await settle(p)
      ok((await stageRows()).indexOf(SITE) === (await stageRows()).indexOf('Met') + 1, 'the card lists it after Met')
      await p.locator('[role="status"]').getByRole('button', { name: 'Undo' }).click()
      ok((await until(() => ownStage(SITE)?.after, (a) => a === 'Contacted')) === 'Contacted', 'Undo puts it back after Contacted')
    })

    /* ── 13 · Remove — refused while a lead sits in it, then removed with Undo ── */
    await step('Remove: refused while a lead sits in it; removed with Undo; its name stays taken', async () => {
      await go(p, '/settings?section=leads')
      await card().getByTestId('lead-stage-menu-site-measured').click(); await p.waitForTimeout(300)
      await p.locator('[role="menu"]').getByText('Remove').click()
      await until(() => snack(p), (t) => t.includes('Move them on first'))
      ok((await snack(p)).includes(`2 leads are in ${SITE}. Move them on first.`), 'refused, the leads counted', await snack(p))
      ok(await p.locator('[role="status"]').getByRole('button', { name: 'See them' }).isVisible(), 'with See them')
      await shot(p, '13-remove-refused')
      await p.locator('[role="status"]').getByRole('button', { name: 'See them' }).click(); await p.waitForURL(/\/leads\?scope=site-measured/, { timeout: 8000 }).catch(() => {})
      await settle(p)
      ok(p.url().includes('scope=site-measured'), 'See them opens the listing on that stage')
      /* the leads move on (as a studio would: on to Met) */
      sql(`update leads set stage = 'Met' where stage = '${SITE}'`)
      await go(p, '/settings?section=leads')
      await card().getByTestId('lead-stage-menu-site-measured').click(); await p.waitForTimeout(300)
      await p.locator('[role="menu"]').getByText('Remove').click()
      await until(() => snack(p), (t) => t.includes('removed'))
      ok((await snack(p)).includes(`${SITE} removed`) && !!ownStage(SITE)?.removedAt, 'removed — kept for history')
      await settle(p)
      ok(!(await stageRows()).includes(SITE), 'off the card')
      ok(errorOf(await call(SET, 'addLeadStage', '/settings', [{ name: 'site measured', place: 'New' }])).includes('was a stage'), 'its name stays taken')
      await p.locator('[role="status"]').getByRole('button', { name: 'Undo' }).click()
      ok(await until(() => !ownStage(SITE)?.removedAt, (v) => v === true), 'Undo puts it back on the journey')
      sql(`update leads set stage = '${SITE}' where id in ('${FARAH}', '${PRIYA}')`)
    })

    /* ── 14 · 390 touch: the Settings card and the step screen ── */
    await step('390 touch', async () => {
      const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const m = await ph.newPage(); watch(m)
      await go(m, '/settings?section=leads')
      const c = m.locator('#lead-stages')
      await c.scrollIntoViewIfNeeded()
      ok(!(await sideways(m)), 'the Settings page never scrolls sideways at 390')
      const menu = c.getByTestId('lead-stage-menu-site-measured')
      const box = await menu.boundingBox(), row = await c.locator('[data-testid="lead-stage-site-measured"]').boundingBox()
      ok(!!box && !!row && box.y < row.y + 40 && box.x + box.width <= row.x + row.width + 1, 'its ⋮ sits at the row’s top right')
      await c.screenshot({ path: path.join(dir, '14-settings-card-390.png') })
      await menu.tap(); await m.waitForTimeout(500)
      ok(await m.locator('[role="dialog"], [role="menu"]').filter({ hasText: /Rename/ /* (the sales demo 2026-12-01, a deliberate change) a ⋮'s verbs carry no “…” */ }).first().isVisible(), 'the ⋮ opens as a sheet')
      await m.keyboard.press('Escape').catch(() => {})
      await go(m, `/leads/${JONATHAN}`)
      await m.locator('[data-testid="header-primary"] button').first().tap().catch(() => {})
      await m.waitForTimeout(900)
      const screen = m.getByTestId('move-step-screen')
      ok(await screen.isVisible() && await screen.getByTestId('studio-step').isVisible(), 'the step is one screen, as the others')
      ok((await m.getByTestId('move-step-bar').innerText()).includes(`step 3 of 7`), 'the bar counts the studio’s journey (step 3 of 7: two of its own)', await m.getByTestId('move-step-bar').innerText())
      ok(!(await sideways(m)), 'no sideways scroll on the step screen')
      await shot(m, '14-step-screen-390')
      await ph.close()
    })

    /* ── 15 · 768 touch ── */
    await step('768 touch', async () => {
      const tb = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const t = await tb.newPage(); watch(t)
      await go(t, '/leads?view=kanban')
      ok(!(await sideways(t)), 'the listing never scrolls sideways at 768')
      ok((await t.locator('[data-stage]').evaluateAll((els) => els.map((e) => e.getAttribute('data-stage')))).includes(SITE), 'the kanban carries its column at 768')
      await shot(t, '15-kanban-768')
      await go(t, `/leads/${JONATHAN}`)
      await t.locator('[data-testid="header-primary"] button').first().tap().catch(() => {})
      await t.waitForTimeout(900)
      ok(await t.getByTestId('studio-step').isVisible(), 'the step opens upright as a step screen')
      await shot(t, '15-step-screen-768')
      await tb.close()
    })

    /* ── 16 · every screen as it was once the studio's stages are gone ── */
    await step('no studio stage again: every screen as it was', async () => {
      sql(`update leads set stage = 'Contacted' where id in ('${FARAH}', '${PRIYA}')`)
      for (const n of [SITE, REVIEW]) { const s = ownStage(n); if (s && !s.removedAt) { const r = await call(SET, 'removeLeadStage', '/settings', [s.id]); ok(!errorOf(r), `${n} removed`, errorOf(r)) } }
      /* the moves this run wrote leave Farah's and Priya's journeys as they were, so the pages compare pixel for pixel */
      sql(`delete from stage_logs where created_at >= ${T0}`)
      sql(`delete from notifications where created_at >= ${T0}`)
      for (const [id, st] of Object.entries(KEEP.leads)) sql(`update leads set stage = '${st}' where id = '${id}'`)
      putMarks()
      putSetting('lead_stages', '')
      await go(p, '/settings?section=leads')
      ok(JSON.stringify(await stageRows()) === JSON.stringify(['New', 'Contacted', 'Met', 'Quote Sent', 'Won', 'On hold', 'Lost']), 'Settings: the seven')   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: the stage reads "On hold"
      ok(Buffer.compare(await card().screenshot(), before.card) === 0, 'the Settings card, pixel for pixel')
      await go(p, '/leads?view=kanban')
      ok(JSON.stringify(await columns()) === JSON.stringify(before.columns), 'the kanban: the seven columns')
      await go(p, '/leads')
      putMarks()   // the kanban's visit read nothing, but the listing's own load stamps nothing either — kept for the next screen
      ok(JSON.stringify(await pillMenu()) === JSON.stringify(before.pill), 'the pill menu, as it was')
      { const now = await p.locator('main').screenshot(); const same = Buffer.compare(now, before.listing) === 0
        if (!same) { fs.writeFileSync(path.join(dir, '16-listing-before.png'), before.listing); fs.writeFileSync(path.join(dir, '16-listing-after.png'), now) }   // (the consistency round 2026-11-25 triage) a red keeps both pictures to compare
        ok(same, 'the listing, pixel for pixel') }
      await go(p, `/leads/${FARAH}`)
      ok(JSON.stringify(await leadStageRows()) === JSON.stringify(before.timeline), 'LEAD STAGES: five rows again')
      ok(Buffer.compare(await stagesCard().screenshot(), before.stagesCard) === 0, 'the LEAD STAGES card, pixel for pixel')
      await go(p, '/company/reports/leads?report=sales')
      ok((await p.getByTestId('sales-pipeline').innerText().catch(() => '')).replace(/\s+/g, ' ') === before.pipeline, 'Sales’ Open pipeline, as it was')
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  } finally {
    /* put back what the run changed */
    sql(`delete from stage_logs where created_at >= ${T0}`)
    sql(`delete from notifications where created_at >= ${T0}`)
    sql(`delete from lead_events where at >= ${T0}`)
    putMarks()
    for (const [id, st] of Object.entries(KEEP.leads)) sql(`update leads set stage = '${st}' where id = '${id}'`)
    putSetting('stage_movement', KEEP.movement)
    putSetting('lead_stages', KEEP.stages)
    if (KEEP.you) sql(`update members set is_you = (id = '${KEEP.you}')`)
    console.log(`  · stage logs ${KEEP.logs} → ${one(`select count(*) from stage_logs`)} (as found)`)
    await browser.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
