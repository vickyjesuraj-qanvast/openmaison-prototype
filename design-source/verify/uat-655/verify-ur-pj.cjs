// UAT round 4 (2026-11-02) · package PJ — Projects: Contractors, compliance, VOs on the plan. One block per row, each asserting its rule:
//  408        Contractors › By site's Qty · Leader checked · Remarks — declared on the house table model, hidden by default (his call: Urban Home's
//             C-2), shown from Column settings right after Project; each a summary of the site's crew rows; never on a phone's cards.
//  468 (+583) a studio registration on record reads Done on every project that lists its item — "On record since {date} · {who}", the item's
//             answers refused with the reason and the record one press away; recording one on Company › Profile closes the item's starter task
//             and says so in Activity, its Undo takes both back; ACRA reads done while a UEN is on Profile ("UEN on record") and Profile's switch
//             can't take it off.
//  583        the Compliance Navigator opens a done registration on its record — who, when, the note — with the guide and the portal folded
//             under "How it was done"; Rules by home reads the record too.
//  559 (+624) an approved variation order's work on the plan: its dialog offers Add its work (a "VO-1 · …" milestone after its stage's, From
//             VO-1, what followed waits for it) and Take days off (its omitted work), each with one Undo; the milestone leaves while the order is
//             no longer approved; an order with no days of its own still waits (Needs you, the Schedule); Maison AI's draft reads the order.
// Run against `next start` on a scratch copy of the demo DB — never local.db — migrated with this round's column (project_milestones.variation_id).
// What it changes it puts back in `finally`; it seeds the studio's CaseTrust record itself when the base has none.
// Usage: BASE=http://localhost:3902 NODE_PATH=<repo>/node_modules node verify-ur-pj.cjs <scratch.db> [shotDir] [base]
const { chromium, devices } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'pj')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3902'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 800) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (q, test, ms = 9000) => { const t = Date.now(); let v = one(q); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const DAY = 86400

/* the demo's records, read by name */
const RYAN = one(`select id from projects where number = 'P-2026-001' and deleted_at is null`)
const RYAN_LEAD = one(`select lead_id from projects where id = '${RYAN}'`)
const MARCUS = one(`select id from projects where number = 'P-2026-004' and deleted_at is null`)
const MARCUS_LEAD = one(`select lead_id from projects where id = '${MARCUS}'`)
const VO = one(`select id from quotes where project_id = '${RYAN}' and kind = 'variation' and status in ('Confirmed', 'Signed') and deleted_at is null order by created_at limit 1`)
const VO_NUMBER = one(`select number from quotes where id = '${VO}'`)
const VO_TITLE = one(`select title from quotes where id = '${VO}'`)
const ms = (title) => one(`select id from project_milestones where project_id = '${RYAN}' and title = '${title}' and deleted_at is null`)
const msRow = (id) => { const [start, end, follows, deleted] = one(`select start_date, end_date, coalesce(follows_id, ''), coalesce(deleted_at, '') from project_milestones where id = '${id}'`).split('|'); return { start: Number(start), end: Number(end), follows, deleted } }
const dump = (table, where) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".mode insert ${table}" "select * from ${table} where ${where}"`).toString()
const studio = () => { try { return JSON.parse(one(`select value from settings where key = 'compliance_studio'`) || '{}') } catch { return {} } }

;(async () => {
  if (!RYAN || !MARCUS || !VO) { console.error('Ryan’s and Marcus’s projects and Ryan’s approved VO are needed'); process.exit(2) }
  const START = Date.now() - 5000
  const keepFile = path.join(os.tmpdir(), `ur-pj-${process.pid}.sql`)
  fs.writeFileSync(keepFile, dump('project_milestones', `project_id = '${RYAN}'`) + dump('quotes', `id = '${VO}'`) + dump('settings', `key = 'compliance_studio'`)
    + dump('lead_tasks', `lead_id in ('${RYAN_LEAD}', '${MARCUS_LEAD}')`))
  const KEEP = { you: one(`select id from members where is_you = 1`), stages: sql(`select count(*) from stage_logs`), leads: sql(`select group_concat(stage) from (select stage from leads order by id)`), studio: one(`select count(*) from settings where key = 'compliance_studio'`) }
  sql(`update members set is_you = (id = 'dane')`)
  /* the studio's CaseTrust on record (R116 in the baseline) — seeded when the base has none */
  if (!studio().CASETRUST_RENOVATION?.done) {
    const next = { ...studio(), CASETRUST_RENOVATION: { done: true, by: 'dane', at: Date.now() - 30 * DAY * 1000 } }
    sql(`insert into settings (key, value, updated_at) values ('compliance_studio', '${JSON.stringify(next)}', ${Math.floor(Date.now() / 1000)}) on conflict(key) do update set value = excluded.value`)
  }
  const browser = await chromium.launch()
  const errors = []
  const desk = await browser.newPage({ viewport: { width: 1440, height: 1024 } })
  desk.on('pageerror', (e) => errors.push(`desk: ${e.message}`))
  const phoneCtx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 } })
  const phone = await phoneCtx.newPage()
  phone.on('pageerror', (e) => errors.push(`phone: ${e.message}`))
  const snack = (p) => p.locator('[data-om-snackbar]')
  const undo = async (p) => { await snack(p).getByRole('button', { name: 'Undo' }).last().click(); await p.waitForTimeout(1800) }
  const dialog = (p) => p.locator('[role="dialog"]').last()
  /* a DS Switch's input is hidden — its wrapping label takes the press (CLAUDE.md's Playwright notes) */
  const switchIn = (p, scope, name) => scope.locator('label').filter({ has: p.locator(`input[aria-label="${name}"]`) }).first()
  try {
    await step('408 — By site: Qty · Leader checked · Remarks, hidden by default, shown from Column settings', async () => {
      await desk.goto(`${BASE}/projects?view=workload&of=contractors`); await settle(desk, 1200)
      await desk.evaluate(() => { try { localStorage.removeItem('om.columns.contractors-by-site') } catch {} })
      await desk.reload(); await settle(desk, 1200)
      await desk.getByTestId('contractors-by').getByText('By site', { exact: true }).click(); await settle(desk, 600)
      const table = desk.getByTestId('contractors-sites')
      const heads = async () => (await table.locator('[role="columnheader"]').allInnerTexts()).map((t) => t.trim().toLowerCase())
      const h0 = await heads()
      ok(h0[0] === 'project' && !h0.includes('qty') && !h0.includes('leader checked') && !h0.includes('remarks'), 'at rest the table keeps its columns — the three are hidden (Urban Home’s C-2)', h0.join(' | '))
      await table.getByRole('button', { name: 'Column settings' }).click(); await desk.waitForTimeout(700)
      const drawer = desk.locator('[role="dialog"]').last()
      for (const label of ['Qty', 'Leader checked', 'Remarks']) {
        const sw = drawer.locator(`input[aria-label="Show ${label} column"]`)
        ok(await sw.count() === 1 && !(await sw.isChecked()), `Column settings lists ${label}, off`)
        await switchIn(desk, drawer, `Show ${label} column`).click(); await desk.waitForTimeout(250)
      }
      const done = drawer.getByRole('button', { name: 'Done' })
      if (await done.count()) await done.click(); else await desk.keyboard.press('Escape')
      await desk.waitForTimeout(600)
      const h1 = await heads()
      ok(h1.slice(0, 4).join('|') === 'project|qty|leader checked|remarks', 'shown, they sit right after Project (where 1.0’s second fix put them)', h1.join(' | '))
      const n = Number(one(`select count(*) from project_contractors where project_id = '${RYAN}' and removed_at is null`))
      const checked = Number(one(`select count(*) from project_contractors where project_id = '${RYAN}' and removed_at is null and checked_at is not null`))
      const note = one(`select note from project_contractors where project_id = '${RYAN}' and removed_at is null and note is not null and trim(note) <> '' order by updated_at desc limit 1`)
      const row = table.locator('[role="row"]').filter({ has: desk.locator(`[data-testid="site-open"]`, { hasText: 'Ryan' }) })
      ok(await row.locator('[data-testid="site-qty"]').innerText() === String(n), `Qty = the site’s crew rows (${n})`)
      ok((await row.locator('[data-testid="site-checked"]').innerText()).trim() === `${checked} of ${n}`, `Leader checked = “${checked} of ${n}”`)
      const remark = row.locator('[data-testid="site-remarks"]')
      ok((await remark.innerText()).trim() === note && await remark.evaluate((el) => getComputedStyle(el).textOverflow === 'ellipsis' && getComputedStyle(el).whiteSpace === 'nowrap'), 'Remarks = the newest note, on one line with an ellipsis')
      await remark.hover(); await desk.waitForTimeout(700)
      const tip = desk.locator('[role="tooltip"]').last()
      ok(await tip.count() > 0 && (await tip.innerText()).includes(note.slice(0, 30)), 'the rest on hover, through the house tooltip, each named by its contractor', await tip.innerText().catch(() => ''))
      await shot(desk, '408-by-site-columns-1440')
      await phone.goto(`${BASE}/projects?view=workload&of=contractors`); await settle(phone, 1200)
      const byPhone = phone.getByTestId('contractors-by')
      if (await byPhone.count()) { await byPhone.getByText('By site', { exact: true }).click(); await settle(phone, 600) }
      ok(await phone.locator('[data-testid="contractors-sites"] [data-col="qty"]').count() === 0 && await phone.locator('[data-testid="site-remarks"]').count() === 0, 'a phone’s cards keep their default fields — none of the three')
      await shot(phone, '408-by-site-390', { fullPage: true })
    })

    await step('468 — a registration on record reads Done on every project that lists its item', async () => {
      const rec = studio().CASETRUST_RENOVATION
      const by = one(`select name from members where id = '${rec.by}'`)
      await desk.goto(`${BASE}/projects/${RYAN}/compliance?phase=design`); await settle(desk, 1200)
      const row = desk.locator('[data-testid="compliance-item"][data-item="CASETRUST_ACCREDITATION"]')
      await row.scrollIntoViewIfNeeded()
      ok(one(`select state from project_compliance where project_id = '${RYAN}' and item_id = 'CASETRUST_ACCREDITATION'`) !== 'done', 'the team had not marked CaseTrust done on this project (the studio’s report)')
      ok(await row.getAttribute('data-state') === 'done' && await row.getByTestId('compliance-done').count() === 0, 'it reads Done — never asks again (no Mark done)')
      const who = await row.locator('[data-testid="compliance-who"][data-record]').innerText()
      ok(new RegExp(`^On record since .+ · ${by}$`).test(who), `“On record since {date} · ${by}”`, who)
      await row.getByTestId('compliance-menu').click(); await desk.waitForTimeout(500)
      const menu = desk.locator('[role="menu"]').last()
      ok(await menu.getByRole('menuitem', { name: /Not needed/ }).getAttribute('aria-disabled') === 'true' && await menu.getByRole('menuitem', { name: /Back to to do/ }).getAttribute('aria-disabled') === 'true', 'its answers are the record’s: Not needed and Back to to do are refused')
      ok(/CaseTrust is on the studio’s record — change it on Settings › Profile/.test(await menu.innerText()), '…and say why')   // (One Settings 2026-11-28, a deliberate change) the place's new name
      await shot(desk, '468-project-item-menu-1440')
      await menu.getByTestId('compliance-open-record').click(); await desk.waitForURL(/\/company\/profile/, { timeout: 8000 }).catch(() => {})
      ok(/\/company\/profile/.test(desk.url()) && /#registrations/.test(desk.url()), 'Open the studio’s record → Company › Profile’s registrations', desk.url())
    })

    await step('468 — recording bizSAFE closes its starter task, says so in Activity; Undo takes both back', async () => {
      const task = `ur-pj-task-${process.pid}`
      const now = Math.floor(Date.now() / 1000)
      sql(`insert into lead_tasks (id, lead_id, title, kind, done, created_at, updated_at, compliance_item, description) values ('${task}', '${MARCUS_LEAD}', 'Maintain bizSAFE certification', 'General', 0, ${now - 100}, ${now - 100}, 'BIZSAFE_CERTIFICATION', 'probe')`)
      const before = studio().BIZSAFE_ENTERPRISE?.done === true
      if (before) { const s = studio(); delete s.BIZSAFE_ENTERPRISE; sql(`update settings set value = '${JSON.stringify(s)}' where key = 'compliance_studio'`) }
      await desk.goto(`${BASE}/projects/${MARCUS}/compliance?phase=design`); await settle(desk, 1200)
      const chipBefore = await desk.getByTestId('compliance-phases').innerText()
      await desk.goto(`${BASE}/company/profile`); await settle(desk, 1500)
      const reg = desk.locator('[data-testid="registration"][data-id="BIZSAFE_ENTERPRISE"]')
      await reg.scrollIntoViewIfNeeded()
      await switchIn(desk, reg, 'bizSAFE certificate: done').click()
      await until(`select json_extract(value, '$.BIZSAFE_ENTERPRISE.done') from settings where key = 'compliance_studio'`, (v) => v === '1')
      ok(studio().BIZSAFE_ENTERPRISE?.done === true, 'Company › Profile records bizSAFE')
      ok(await until(`select done from lead_tasks where id = '${task}'`, (v) => v === '1') === '1', 'its starter task on Marcus’s project closes')
      const line = one(`select json_extract(detail, '$.item') || '|' || json_extract(detail, '$.source') from lead_events where project_id = '${MARCUS}' and kind = 'project_compliance_on_record' and at >= ${Math.floor(START / 1000)}`)
      ok(line === 'BIZSAFE_CERTIFICATION|bizSAFE', 'Activity gets one line on that project: the item, by bizSAFE', line)
      ok(one(`select count(*) from lead_events where project_id = '${RYAN}' and kind = 'project_compliance_on_record' and at >= ${Math.floor(START / 1000)}`) === '0', '…none where the team had it done already (Ryan’s)')
      await undo(desk)
      ok(one(`select done from lead_tasks where id = '${task}'`) === '0' && one(`select count(*) from lead_events where kind = 'project_compliance_on_record' and at >= ${Math.floor(START / 1000)}`) === '0' && !studio().BIZSAFE_ENTERPRISE, 'Undo: the record, the task and the line, as they were')
      /* again, to read it on the project: Done on record, the tab's count one less, the Activity line */
      await desk.reload(); await settle(desk, 1200)
      await switchIn(desk, desk.locator('[data-testid="registration"][data-id="BIZSAFE_ENTERPRISE"]'), 'bizSAFE certificate: done').click()
      await until(`select done from lead_tasks where id = '${task}'`, (v) => v === '1')
      await desk.goto(`${BASE}/projects/${MARCUS}/compliance?phase=design`); await settle(desk, 1200)
      const biz = desk.locator('[data-testid="compliance-item"][data-item="BIZSAFE_CERTIFICATION"]')
      await biz.scrollIntoViewIfNeeded()
      ok(await biz.getAttribute('data-state') === 'done' && /^On record since /.test(await biz.locator('[data-testid="compliance-who"]').innerText()), 'Marcus’s bizSAFE item reads Done, on record')
      const chipAfter = await desk.getByTestId('compliance-phases').innerText()
      const n = (t) => Number((/Design · (\d+) to do/.exec(t) ?? [])[1] ?? 0)
      ok(n(chipAfter) === n(chipBefore) - 1, `the phase’s count follows (${n(chipBefore)} → ${n(chipAfter)} to do)`, `${chipBefore} → ${chipAfter}`)
      await shot(desk, '468-marcus-bizsafe-1440')
      await desk.goto(`${BASE}/projects/${MARCUS}/activity`); await settle(desk, 1500)
      ok(/“Maintain bizSAFE certification” is done on the compliance checklist — .+ put bizSAFE on the studio’s record\./.test(await desk.locator('body').innerText()), 'the project’s Activity says it')
      /* taken off: the item is to do again and the task the record closed opens again */
      await desk.goto(`${BASE}/company/profile`); await settle(desk, 1500)
      await switchIn(desk, desk.locator('[data-testid="registration"][data-id="BIZSAFE_ENTERPRISE"]'), 'bizSAFE certificate: done').click()
      ok(await until(`select done from lead_tasks where id = '${task}'`, (v) => v === '0') === '0' && one(`select count(*) from lead_events where project_id = '${MARCUS}' and kind = 'project_compliance_off_record' and at >= ${Math.floor(START / 1000)}`) === '1', 'taken off the record: the task opens again, and Activity says the item is to do again')
    })

    await step('583 — ACRA reads done while a UEN is on Profile; the switch can’t take it off', async () => {
      const uen = one(`select coalesce(json_extract(value, '$.details.uen'), '') from settings where key = 'brand'`)
      ok(!!uen, `the demo studio’s UEN is on Company › Profile (${uen})`)
      const reg = desk.locator('[data-testid="registration"][data-id="ACRA_BIZFILE"]')
      await reg.scrollIntoViewIfNeeded()
      ok(await reg.getAttribute('data-done') === '', 'Profile reads ACRA done')
      /* (UAT round 4 2026-11-02, a deliberate change — PJ's request R-1, REG-4540) the switch rests on instead of flipping and snapping back: the
         Recorded cell says what proves it, a hover gives the reason in the server's own words, and a press changes nothing */
      ok(/UEN on record/.test(await reg.locator('[data-label="Recorded"]').innerText()), 'its Recorded cell says what proves it (UEN on record)', await reg.locator('[data-label="Recorded"]').innerText())
      ok(await reg.locator('input[aria-label="ACRA business profile: done"]').isDisabled() && await reg.locator('input[aria-label="ACRA business profile: done"]').isChecked(), 'the switch rests on — it can’t be pressed off')
      await switchIn(desk, reg, 'ACRA business profile: done').hover(); await desk.waitForTimeout(1200)
      ok(/It reads done while its UEN is on Settings › Profile/.test(await desk.locator('[role="tooltip"]').innerText().catch(() => '')), 'a hover gives the reason in the server’s words', await desk.locator('[role="tooltip"]').innerText().catch(() => ''))   // (One Settings 2026-11-28, a deliberate change) the place's new name
      await switchIn(desk, reg, 'ACRA business profile: done').click({ force: true }); await desk.waitForTimeout(1200)
      ok(await reg.getAttribute('data-done') === '', 'a press changes nothing — it still reads done')
      ok(!studio().ACRA_BIZFILE, 'nothing is written to the record')
    })

    await step('583 — the Navigator opens a done registration on its record, the guide folded under “How it was done”', async () => {
      const s = studio()
      const by = one(`select name from members where id = '${s.CASETRUST_RENOVATION.by}'`)
      await desk.goto(`${BASE}/compliance`); await settle(desk, 1500)
      const done = ['HDB_DRC', 'CASETRUST_RENOVATION', 'BIZSAFE_ENTERPRISE', 'BCA_CONTRACTORS'].filter((k) => s[k]?.done).length + 1   // + ACRA, proven by the UEN
      ok(new RegExp(`${done} of 5 done`).test(await desk.getByTestId('navigator-progress').innerText()), `the intro counts what the record and the studio’s data prove (${done} of 5)`)
      const ct = desk.locator('#CASETRUST_RENOVATION')
      ok(new RegExp(`^On record since .+ · ${by}$`).test(await ct.getByTestId('navigator-record-line').innerText()), 'CaseTrust: Done, on record since, by whom — first')
      ok(await ct.getByTestId('navigator-portal').count() === 0 && await ct.getByTestId('navigator-steps').count() === 0, 'its guide and portal button are folded away')
      ok(/Open the record in Settings › Profile$/.test((await ct.getByTestId('navigator-record').innerText()).trim()), 'Mark not done stays where it was — the record’s door, on Profile', await ct.getByTestId('navigator-record').innerText())   // (One Settings 2026-11-28, a deliberate change) the place's new name
      await ct.getByTestId('navigator-how').click(); await desk.waitForTimeout(400)
      ok(await ct.getByTestId('navigator-steps').isVisible() && await ct.getByTestId('navigator-portal').isVisible(), '“How it was done” opens the steps and the portal')
      ok((await desk.locator('#ACRA_BIZFILE').getByTestId('navigator-record-line').innerText()) === 'UEN on record', 'ACRA: Done · UEN on record')
      const bca = desk.locator('#BCA_CONTRACTORS')
      ok(await bca.getByTestId('navigator-portal').isVisible(), 'a registration still to do keeps its guide open as before')
      await shot(desk, '583-navigator-1440', { fullPage: true })
      await desk.goto(`${BASE}/compliance?tab=rules&kind=condo`); await settle(desk, 1200)
      const rule = desk.locator('[data-testid="compliance-item"][data-item="CASETRUST_ACCREDITATION"]')
      await rule.scrollIntoViewIfNeeded()
      ok(await rule.getAttribute('data-state') === 'done' && /On record since/.test(await rule.innerText()), 'Rules by home: the rule the record answers reads Done')
      ok(/One is done on every project by the studio’s own record\./.test(await desk.getByTestId('navigator-count').innerText()), 'and the count line says so')
      await phone.goto(`${BASE}/compliance`); await settle(phone, 1500)
      ok(await phone.locator('#CASETRUST_RENOVATION [data-testid="navigator-record-line"]').isVisible(), 'the record first on a phone too')
      await shot(phone, '583-navigator-390', { fullPage: true })
    })

    await step('559 — an order with no days of its own still waits: Needs you and the Schedule', async () => {
      sql(`update quotes set timeline_days = null where id = '${VO}'`)
      await desk.goto(`${BASE}/projects/${RYAN}`); await settle(desk, 1500)
      const need = desk.locator('[data-testid="need-vo-days"]')
      if (await desk.getByTestId('needs-more').count() && !(await need.count())) { await desk.getByTestId('needs-more').click(); await desk.waitForTimeout(300) }
      ok(await need.count() === 1 && new RegExp(`${VO_NUMBER} adds work — update the schedule\\?`).test(await need.innerText()), `Needs you: “${VO_NUMBER} adds work — update the schedule?”`, await need.innerText().catch(() => ''))
      await desk.goto(`${BASE}/projects/${RYAN}/schedule`); await settle(desk, 1500)
      /* (the standard page 2026-11-25, a deliberate change) the demo's Schedule has no top again (the Overview's Needs card holds the row): its summary says it */
      ok(new RegExp(`${VO_NUMBER}’s work to put on the schedule`).test(await desk.getByTestId('vo-days').innerText()), `the Schedule: “${VO_NUMBER}’s work to put on the schedule”`)   // (the standard page 2026-11-25, a deliberate change)
      await desk.getByTestId('vo-days').click(); await desk.waitForTimeout(700)   // (the standard page 2026-11-25, a deliberate change)
      ok(await dialog(desk).getByTestId('vo-days-way-move').count() === 0 && await dialog(desk).getByTestId('vo-days-add').isVisible(), 'with no days of its own, its dialog opens on Add its work')
      await dialog(desk).getByRole('button', { name: 'Cancel' }).click(); await desk.waitForTimeout(400)
      sql(`update quotes set timeline_days = 3 where id = '${VO}'`)
    })

    await step('559 — Add its work to the schedule: a milestone after its stage’s, From VO-1, what followed waits; Undo', async () => {
      const carp = ms('Carpentry fabrication'), paint = ms('Painting')
      const c0 = msRow(carp), p0 = msRow(paint)
      ok(p0.follows === carp, 'Painting follows Carpentry fabrication before')
      await desk.goto(`${BASE}/projects/${RYAN}/schedule?vo=${VO}`); await settle(desk, 1500)
      const d = dialog(desk)
      ok(await d.getByTestId('vo-days-ways').isVisible() && await d.getByTestId('vo-days-move').isVisible(), 'the dialog offers its ways; an order with its own days opens on Move, as before')
      await d.getByTestId('vo-days-way-add').click(); await desk.waitForTimeout(400)
      ok(await d.locator('input[name="vo-days-length"]').inputValue() === '3', 'its days are the order’s own (3)')
      ok(new RegExp(`“${VO_NUMBER} · ${VO_TITLE}” runs .+, after Carpentry fabrication`).test(await d.getByTestId('vo-days-preview').innerText()), 'After: its stage’s milestone (carpentry) — said before the press', await d.getByTestId('vo-days-preview').innerText())
      await shot(desk, '559-add-1440')
      await d.getByTestId('vo-days-add').click(); await desk.waitForTimeout(1800)
      const id = one(`select id from project_milestones where project_id = '${RYAN}' and variation_id = '${VO}' and deleted_at is null`)
      const m = id ? msRow(id) : null
      const today = Math.floor(Date.now() / 1000 / DAY)
      ok(!!m && one(`select title from project_milestones where id = '${id}'`) === `${VO_NUMBER} · ${VO_TITLE}` && m.follows === carp && m.end - m.start === 2 * DAY && m.start / DAY >= Math.max(c0.end / DAY + 1, today - 1), 'the order’s milestone: named for it, 3 days, after Carpentry fabrication (never before today)')
      const p1 = msRow(paint)
      ok(p1.follows === id && p1.start >= m.end, 'Painting now waits for it — and moved when it had to')
      ok(one(`select json_extract(detail, '$.answer') from lead_events where project_id = '${RYAN}' and kind = 'parity_e_vo_days' and at >= ${Math.floor(START / 1000)}`) === 'added', 'the order’s answer is on the record (added)')
      ok(new RegExp(`${VO_NUMBER}’s work is on the schedule after Carpentry`).test(await snack(desk).innerText()), 'one sentence, with Undo')
      await desk.reload(); await settle(desk, 1500)
      const row = desk.locator('[data-testid="milestone-name"]', { hasText: `${VO_NUMBER} · ` })
      ok(await row.count() === 1 && new RegExp(`From ${VO_NUMBER}`).test(await row.innerText()), `its row says “From ${VO_NUMBER}”`)
      await shot(desk, '559-added-1440')
      await desk.goto(`${BASE}/projects/${RYAN}/activity`); await settle(desk, 1500)
      ok(new RegExp(`put ${VO_NUMBER}’s work on the schedule`).test(await desk.locator('body').innerText()), 'Activity says it')
      await desk.goto(`${BASE}/projects/${RYAN}/schedule`); await settle(desk, 1200)
      /* withdrawn: while the order is not approved, its milestone is off the schedule; approved again, it comes back */
      sql(`update quotes set status = 'Sent to Client' where id = '${VO}'`)
      await desk.reload(); await settle(desk, 1500)
      ok(await desk.locator('[data-testid="milestone-name"]', { hasText: `${VO_NUMBER} · ` }).count() === 0, 'the order no longer approved: its milestone leaves the schedule')
      sql(`update quotes set status = 'Confirmed' where id = '${VO}'`)
      await desk.reload(); await settle(desk, 1500)
      ok(await desk.locator('[data-testid="milestone-name"]', { hasText: `${VO_NUMBER} · ` }).count() === 1, 'approved again, it is back')
      /* Undo from a fresh add: the milestone goes, Painting follows Carpentry again on its own dates */
      sql(`delete from lead_events where project_id = '${RYAN}' and kind = 'parity_e_vo_days' and at >= ${Math.floor(START / 1000)}`)
      sql(`update project_milestones set deleted_at = ${Math.floor(Date.now() / 1000)} where id = '${id}'`)
      sql(`update project_milestones set follows_id = '${carp}', start_date = ${p0.start}, end_date = ${p0.end} where id = '${paint}'`)
      await desk.goto(`${BASE}/projects/${RYAN}/schedule?vo=${VO}`); await settle(desk, 1500)
      await dialog(desk).getByTestId('vo-days-way-add').click(); await desk.waitForTimeout(300)
      await dialog(desk).getByTestId('vo-days-add').click(); await desk.waitForTimeout(1800)
      const id2 = one(`select id from project_milestones where project_id = '${RYAN}' and variation_id = '${VO}' and deleted_at is null`)
      await undo(desk)
      const p2 = msRow(paint)
      ok(!!id2 && msRow(id2).deleted !== '' && p2.follows === carp && p2.start === p0.start && p2.end === p0.end && one(`select count(*) from lead_events where project_id = '${RYAN}' and kind = 'parity_e_vo_days' and at >= ${Math.floor(START / 1000)}`) === '0', 'Undo: its milestone goes, Painting follows Carpentry on its own dates again, the answer is gone')
    })

    await step('559 — Take days off: the stage its omitted lines leave runs shorter; Undo', async () => {
      const elec = ms('Electrical & plumbing')
      /* (the sales demo 2026-12-01, a deliberate change) the demo's electrical stage is finished now (R209 moved the site on), and a finished stage is never shortened — the probe has it under way for this step and puts its status back after */
      const elecWas = one(`select status from project_milestones where id = '${elec}'`)
      if (elecWas === 'done') sql(`update project_milestones set status = 'in_progress' where id = '${elec}'`)
      try {
      const e0 = msRow(elec)
      await desk.goto(`${BASE}/projects/${RYAN}/schedule?vo=${VO}`); await settle(desk, 1500)
      const d = dialog(desk)
      await d.getByTestId('vo-days-way-shorten').click(); await desk.waitForTimeout(400)
      ok(/Electrical & plumbing/.test(await d.locator('[data-testid="vo-days-dialog"]').innerText()) && /Electrical & plumbing ends .+ instead of/.test(await d.getByTestId('vo-days-preview').innerText()), 'it picks the stage its omitted line was on (electrical)')
      await shot(desk, '559-shorten-1440')
      const less = Number(await d.locator('input[name="vo-days-length"]').inputValue())
      await d.getByTestId('vo-days-shorten').click(); await desk.waitForTimeout(1800)
      ok(msRow(elec).end === e0.end - less * DAY && one(`select json_extract(detail, '$.answer') from lead_events where project_id = '${RYAN}' and kind = 'parity_e_vo_days' and at >= ${Math.floor(START / 1000)}`) === 'shortened', `Electrical & plumbing ends ${less} day${less === 1 ? '' : 's'} sooner; the answer is on the record`)
      await undo(desk)
      ok(msRow(elec).end === e0.end && one(`select count(*) from lead_events where project_id = '${RYAN}' and kind = 'parity_e_vo_days' and at >= ${Math.floor(START / 1000)}`) === '0', 'Undo: as it was')
      } finally { sql(`update project_milestones set status = '${elecWas}' where id = '${elec}'`) }
    })

    await step('559 — Maison AI’s draft reads the signed quote with the approved order', async () => {
      await desk.goto(`${BASE}/projects/${RYAN}/schedule?draft=ai`); await settle(desk, 1800)
      const draft = desk.getByTestId('ai-draft')
      ok(await draft.count() > 0 && new RegExp(`with ${VO_NUMBER}`).test(await draft.innerText()), `it says what it read: “… with ${VO_NUMBER}”`)
      ok(new RegExp(`from ${VO_NUMBER}\\)`).test(await draft.innerText()), `a stage the order adds to says “(n from ${VO_NUMBER})”`)
      await shot(desk, '559-ai-draft-1440')
      await phone.goto(`${BASE}/projects/${RYAN}/schedule?vo=${VO}`); await settle(phone, 1500)
      ok(await phone.getByTestId('vo-days-dialog').isVisible(), 'the dialog on a phone')
      ok(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll at 390')
      await shot(phone, '559-dialog-390')
    })

    ok(errors.length === 0, 'no page errors', errors.join(' · '))
  } finally {
    await browser.close()
    /* everything back as it was */
    sql(`delete from project_milestones where project_id = '${RYAN}'`)
    sql(`delete from quotes where id = '${VO}'`)
    sql(`delete from settings where key = 'compliance_studio'`)
    sql(`delete from lead_tasks where lead_id in ('${RYAN_LEAD}', '${MARCUS_LEAD}')`)
    execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${keepFile}"`)
    fs.rmSync(keepFile, { force: true })
    sql(`delete from lead_events where at >= ${Math.floor(START / 1000)} and kind in ('parity_e_vo_days', 'project_compliance_on_record', 'project_compliance_off_record')`)
    sql(`update members set is_you = (id = '${KEEP.you}')`)
    ok(sql(`select count(*) from stage_logs`) === KEEP.stages && sql(`select group_concat(stage) from (select stage from leads order by id)`) === KEEP.leads, 'the DB is as the probe found it (stages, stage logs)')
    ok(one(`select count(*) from settings where key = 'compliance_studio'`) === KEEP.studio, '…and the studio’s record of registrations')
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
