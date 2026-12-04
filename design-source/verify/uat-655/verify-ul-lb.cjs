// UAT round 2026-11-02 — Leads & tasks, package LB: the studios' rows 458 · 388 (+ 389) · 436 · 631 (+ 365), each asserted as the rule it builds
// (the menu 2026-11-19, a deliberate change) REG-5473 · 5478: the probe's to-do words are the app's
// (Vicky's marks of 2026-11-01, .claude/calm-build/uq/brief5.md §3 — every recommendation built, the open choices held to the end):
//  458 · a migrated backlog: Filters › Quick filters › "Untouched for 90 days" (still New, never contacted, added 90+ days ago) finds it; the bulk
//        bar's Mark as lost / Put on hold park the selection through the single move's dialogs ("Moving n leads to Lost · 1 was already Lost"),
//        each lead its own stage log with that payload and its mover, ONE bell row a member (a member who hears of one lead reads that lead's
//        row; an Admin who hears of all reads "n leads moved to Lost"), the mover none; leads the rule keeps (already there, a live project)
//        are counted and left; one Undo takes back exactly the logs and the bell rows; the phone holds a card to select and parks from the bar.
//  388 · a task ticked in the listing's Tasks popover stays in its place ticked and a second press reopens it ("Task completed" / "Task
//        reopened" with Undo, as the Tasks tab); the Undo takes the press's Activity line out; MY TASKS on the lead's Overview answers the same.
//  389 · the tick completes the task it sits on — never its neighbour.
//  436 · the lead's AI brief says nothing about keys while Key collection is blank, "keys in 3 months" once it is set; a Won lead with nothing
//        signed on record reads "Won.", never "Signed and won."; a project on hold with no reason never says the client "reads the reason".
//  631 · the rail's Tasks and a lead's Tasks tab read again when the window takes the focus back after a while away — a task a teammate added
//        appears without a reload; a return inside the throttle reads nothing again.
// Run against `next start` on a scratch copy of the curated base — never local.db. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3872 NODE_PATH=<repo>/node_modules node verify-ul-lb.cjs <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')
const [DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'ul-lb')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || 'http://localhost:3872'
const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', DB, q]).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const one = (q) => sql(q).split('\n')[0] ?? ''
const NOW = Math.floor(Date.now() / 1000)
const DAY = 86400

/* the probe's own records — five leads that answer the search "ProbeLB" (their address), two tasks */
const L = { A: 'probe-lb-a', B: 'probe-lb-b', C: 'probe-lb-c', D: 'probe-lb-d', E: 'probe-lb-e', W: 'probe-lb-won' }
const NAME = { A: 'Probelb Alpha', B: 'Probelb Bravo', C: 'Probelb Charlie', D: 'Probelb Delta', E: 'Probelb Echo', W: 'Probelb Whiskey' }
const T1 = 'probe-lb-task-1', T2 = 'probe-lb-task-2', T_NEW = 'probe-lb-task-fresh'
const ADDR = 'ProbeLB Street 1'
/* a lead whose project is live, from the records (it stays Won) */
const HELD = one(`select l.id || '|' || l.name || '|' || coalesce(l.property_address, '') from leads l join projects p on p.lead_id = l.id where p.deleted_at is null and l.deleted_at is null and l.stage = 'Won' and l.direct = 0 limit 1`).split('|')
/* a project in progress, for the hold brief */
const PROJ = one(`select id || '|' || quote(on_hold_at) || '|' || quote(on_hold_reason) || '|' || quote(on_hold_until) || '|' || quote(on_hold_by) from projects where deleted_at is null and stage = 'in_progress' limit 1`).split('|')

const insertLead = (id, name, stage, createdDaysAgo, keyCollection = null) => sql(`insert into leads (id, name, phone, source, property_type, budget_minor, stage, created_at, updated_at, direct, area_rooms, property_address, key_collection, seen_at)
  values ('${id}', '${name}', '9${String(1000000 + Math.floor(Math.random() * 8999999)).slice(0, 7)}', 'Website', 'HDB 4-Room', 0, '${stage}', ${NOW - createdDaysAgo * DAY}, ${NOW - createdDaysAgo * DAY}, 0, 0, '${ADDR}', ${keyCollection ? `'${keyCollection}'` : 'null'}, ${NOW})`)
const cleanup = () => {
  const ids = Object.values(L).map((x) => `'${x}'`).join(',')
  sql(`delete from notifications where lead_id in (${ids})`)
  sql(`delete from lead_events where lead_id in (${ids})`)
  sql(`delete from task_assignees where task_id in ('${T1}','${T2}','${T_NEW}')`)
  sql(`delete from lead_tasks where id in ('${T1}','${T2}','${T_NEW}') or lead_id in (${ids})`)
  sql(`delete from stage_logs where lead_id in (${ids})`)
  sql(`delete from lead_assignees where lead_id in (${ids})`)
  sql(`delete from leads where id in (${ids})`)
}

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const you0 = sql(`select id from members where is_you = 1`)
  const heldAddr0 = HELD[2] ?? ''
  const t0 = NOW
  const counts0 = { logs: sql(`select count(*) from stage_logs`), notes: sql(`select count(*) from notifications`), events: sql(`select count(*) from lead_events`) }
  cleanup()
  try {
    as('dane')
    insertLead(L.A, NAME.A, 'New', 120)
    insertLead(L.B, NAME.B, 'New', 200)
    insertLead(L.C, NAME.C, 'New', 95)
    insertLead(L.D, NAME.D, 'Lost', 150)
    insertLead(L.E, NAME.E, 'New', 2)
    sql(`insert into lead_assignees (id, lead_id, member_id, assigned_at, assigned_by) values ('probe-lb-as-b', '${L.B}', 'sarah', ${NOW - 100 * DAY}, 'dane')`)
    if (HELD[0]) sql(`update leads set property_address = '${ADDR}' where id = '${HELD[0]}'`)
    sql(`insert into lead_tasks (id, lead_id, title, kind, done, created_at, updated_at, creator_id) values ('${T1}', '${L.A}', 'Probe LB task one', 'General', 0, ${NOW - 3600}, ${NOW - 3600}, 'dane'), ('${T2}', '${L.A}', 'Probe LB task two', 'General', 0, ${NOW - 1800}, ${NOW - 1800}, 'dane')`)

    /* ── 458 · the backlog filter ───────────────────────────────────────────────────────────────────────────────────────────────────── */
    const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`desk: ${e.message}`))
    await p.goto(`${BASE}/leads?view=table&quick=untouched&q=ProbeLB`, { waitUntil: 'networkidle' })
    const shown = async () => (await p.locator('[role="row"][data-kb-id]').evaluateAll((rs) => rs.map((r) => r.getAttribute('data-kb-id')))).filter(Boolean).sort()
    ok(JSON.stringify(await shown()) === JSON.stringify([L.A, L.B, L.C].sort()), `458 · "Untouched for 90 days" finds the New leads never contacted and 90+ days old — not the Lost one, not this week's (${(await shown()).join(', ')})`)
    await p.getByRole('button', { name: /^Filters/ }).first().click()
    const chip = p.getByTestId('quick-untouched').first()
    ok(await chip.isVisible().catch(() => false) && /Untouched for 90 days/.test(await chip.innerText()), '458 · the Filters modal lists it among the Quick filters, with its rule')
    await p.waitForTimeout(400); await p.screenshot({ path: path.join(dir, '458-quick-filter-1440.png') })
    await p.keyboard.press('Escape')

    /* ── 458 · Mark as lost on a selection ───────────────────────────────────────────────────────────────────────────────────────────── */
    await p.goto(`${BASE}/leads?view=table&q=ProbeLB`, { waitUntil: 'networkidle' })
    const selectRow = async (id) => p.locator(`[role="row"][data-kb-id="${id}"]`).getByRole('checkbox').first().click({ force: true })
    for (const id of [L.A, L.B, L.C, L.D]) await selectRow(id)
    const bar = p.getByRole('toolbar', { name: /selected/ })
    ok(await bar.getByRole('button', { name: 'Put on hold' }).isVisible() && await bar.getByRole('button', { name: 'Mark as lost' }).isVisible(), '458 · the bulk bar offers Put on hold and Mark as lost (the dialogs’ own verbs)')
    await p.screenshot({ path: path.join(dir, '458-bulk-bar-1440.png') })
    await bar.getByRole('button', { name: 'Mark as lost' }).click()
    const dlg = p.getByRole('dialog', { name: 'Mark as lost' }); await dlg.waitFor({ timeout: 8000 })
    const dlgText = await dlg.innerText()
    ok(/Moving 3 leads to Lost · 1 was already Lost/.test(dlgText), `458 · the dialog says how many move and what stays ("${(dlgText.match(/Moving[^\n]*/) || [''])[0]}")`)
    await dlg.getByRole('combobox', { name: /Reason/ }).click(); await p.getByRole('option', { name: 'Unresponsive' }).click()
    ok(!/contacts logged/.test(await dlg.innerText()), '458 · no one lead’s contact count hints in a dialog for several')
    await p.waitForTimeout(400); await p.screenshot({ path: path.join(dir, '458-lost-dialog-1440.png') })
    await dlg.getByRole('button', { name: 'Mark as lost' }).click()
    const snack = p.getByText(/3 leads moved to Lost · 1 was already Lost/).first()
    ok(await snack.waitFor({ timeout: 10000 }).then(() => true, () => false), '458 · the snackbar counts the moved and the left ("3 leads moved to Lost · 1 was already Lost")')
    await p.waitForTimeout(300); await p.screenshot({ path: path.join(dir, '458-lost-snackbar-1440.png') })
    const stages = () => sql(`select id || ':' || stage from leads where id in ('${L.A}','${L.B}','${L.C}','${L.D}','${L.E}') order by id`)
    ok(stages() === [`${L.A}:Lost`, `${L.B}:Lost`, `${L.C}:Lost`, `${L.D}:Lost`, `${L.E}:New`].join('\n'), '458 · the three move to Lost; the one already Lost and the unselected stay')
    const logs = sql(`select lead_id || '|' || from_stage || '|' || to_stage || '|' || json_extract(payload, '$.reason') || '|' || moved_by from stage_logs where lead_id in ('${L.A}','${L.B}','${L.C}','${L.D}') order by lead_id`).split('\n')
    ok(logs.length === 3 && logs.every((l) => /\|New\|Lost\|Unresponsive\|dane$/.test(l)), `458 · each lead its own stage log: New → Lost, the reason, the mover (${logs.length})`)
    const huimin = sql(`select title || '|' || coalesce(lead_id, '') || '|' || coalesce(body, '') from notifications where member_id = 'huimin' and kind = 'stage_changed' and created_at >= ${t0} and (lead_id like 'probe-lb-%' or title like '% leads moved to Lost')`).split('\n').filter(Boolean)
    ok(huimin.length === 1 && /^3 leads moved to Lost\|\|Lost · Unresponsive$/.test(huimin[0]), `458 · an Admin hears it ONCE — "3 leads moved to Lost", the reason under it (${huimin.join(' ; ')})`)
    const sarah = sql(`select title || '|' || coalesce(lead_id, '') from notifications where member_id = 'sarah' and kind = 'stage_changed' and created_at >= ${t0}`).split('\n').filter(Boolean)
    ok(sarah.length === 1 && sarah[0] === `${NAME.B}: New → Lost|${L.B}`, `458 · the member on one of them reads that lead’s own row, as a single move writes it (${sarah.join(' ; ')})`)
    ok(sql(`select count(*) from notifications where member_id = 'dane' and kind = 'stage_changed' and created_at >= ${t0}`) === '0', '458 · the mover hears nothing of their own move')
    await p.goto(`${BASE}/leads/${L.B}/activity`, { waitUntil: 'networkidle' })
    /* (Vicky's fixes 2026-11-26, a deliberate change) the header's Stage button now shows the stage chip (REG-6677, "LOST" in the Tag's capitals), so
       the move is read from the Activity sentence itself */
    ok(/marked the lead as lost — “Unresponsive”/.test(await p.locator('main').innerText()), '458 · the lead’s Activity reads the move and its reason')
    /* Undo from the snackbar (a second run: the listing again, the same press) */
    await p.goto(`${BASE}/leads?view=table&q=ProbeLB`, { waitUntil: 'networkidle' })
    // the snackbar left with the page; Undo is exercised on a fresh press: put A·B·C back by hand first so the press can be repeated
    sql(`delete from notifications where kind = 'stage_changed' and created_at >= ${t0} and (lead_id like 'probe-lb-%' or title like '% leads moved to Lost')`)
    sql(`delete from stage_logs where lead_id in ('${L.A}','${L.B}','${L.C}')`)
    sql(`update leads set stage = 'New' where id in ('${L.A}','${L.B}','${L.C}')`)
    await p.reload({ waitUntil: 'networkidle' })
    for (const id of [L.A, L.B, L.C]) await selectRow(id)
    await bar.getByRole('button', { name: 'Mark as lost' }).click()
    await dlg.waitFor({ timeout: 8000 })
    await dlg.getByRole('combobox', { name: /Reason/ }).click(); await p.getByRole('option', { name: 'Not a fit' }).click()
    await dlg.getByRole('button', { name: 'Mark as lost' }).click()
    await p.getByText('3 leads moved to Lost').first().waitFor({ timeout: 10000 })
    ok(sql(`select count(*) from stage_logs where lead_id in ('${L.A}','${L.B}','${L.C}')`) === '3', '458 · the second press writes its three logs')
    await p.getByRole('button', { name: 'Undo' }).last().click()
    await p.waitForTimeout(2000)
    ok(stages() === [`${L.A}:New`, `${L.B}:New`, `${L.C}:New`, `${L.D}:Lost`, `${L.E}:New`].join('\n'), '458 · one Undo puts every lead back where it was')
    ok(sql(`select count(*) from stage_logs where lead_id in ('${L.A}','${L.B}','${L.C}')`) === '0', '458 · …and takes their logs out of the journey')
    ok(sql(`select count(*) from notifications where kind = 'stage_changed' and created_at >= ${t0} and (lead_id like 'probe-lb-%' or title like '% leads moved to Lost')`) === '0', '458 · …and the bell rows the press raised')
    await ctx.close()

    /* ── 458 · a phone: hold to select, Put on hold, a lead with a live project left Won ─────────────────────────────────────────────── */
    {
      const ph = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const m = await ph.newPage(); m.on('pageerror', (e) => errors.push(`phone: ${e.message}`))
      await m.goto(`${BASE}/leads?q=ProbeLB`, { waitUntil: 'networkidle' })
      const card = (id) => m.locator(`[data-lead-card="${id}"]`)
      const hold = async (id) => { await card(id).scrollIntoViewIfNeeded(); await m.waitForTimeout(300); const box = await card(id).getByTestId('card-lines').boundingBox(); await m.mouse.move(box.x + 8, box.y + 6); await m.mouse.down(); await m.waitForTimeout(700); await m.mouse.up(); await m.waitForTimeout(200) }
      await hold(L.A)
      ok(await card(L.A).getAttribute('data-selected') !== null, '458 · a hold selects the phone card (no checkbox to aim at)')
      ok(m.url().includes('/leads?') && !m.url().includes(`/leads/${L.A}`), '458 · …and the lift that ends the hold opens nothing')
      if (HELD[0]) { await card(HELD[0]).getByTestId('card-lines').click(); ok(await card(HELD[0]).getAttribute('data-selected') !== null, '458 · once something is selected a tap toggles a card instead of opening it') }
      const mbar = m.getByRole('toolbar', { name: /selected/ })
      ok(await mbar.isVisible(), '458 · the phone carries the bulk bar over the held cards')
      await m.screenshot({ path: path.join(dir, '458-phone-selected-390.png') })
      await mbar.getByRole('button', { name: 'Put on hold' }).click()
      const sheet = m.getByTestId('hold-sheet'); await sheet.waitFor({ timeout: 8000 })
      const sheetText = await m.getByRole('dialog').filter({ has: sheet }).innerText()
      ok(!HELD[0] || /Moving 1 lead to On hold · 1 has a project and stays Won/.test(sheetText), `458 · the phone's sheet says it under its title — a lead with a live project stays Won ("${(sheetText.match(/Moving[^\n]*/) || [''])[0]}")`)   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: "On hold"
      await m.getByTestId('park-reasons').getByText('Budget review').click()
      await m.getByTestId('hold-durations').getByText('3 months').click()
      await m.waitForTimeout(300); await m.screenshot({ path: path.join(dir, '458-phone-hold-sheet-390.png') })
      await m.getByTestId('hold-sheet-save').click()
      await m.getByText(/lead moved to On hold/).first().waitFor({ timeout: 10000 })   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: "On hold"
      await m.waitForTimeout(800)
      const holdLog = one(`select json_extract(payload, '$.reason') || '|' || json_extract(payload, '$.duration') || '|' || (json_extract(payload, '$.followUpAt') is not null) from stage_logs where lead_id = '${L.A}' and to_stage = 'On Hold'`)
      ok(holdLog === 'Budget review|3 months|1', `458 · On Hold's payload is the single move's — reason, duration, follow-up date (${holdLog})`)
      ok(!HELD[0] || sql(`select stage from leads where id = '${HELD[0]}'`) === 'Won', '458 · the lead whose project is live is left Won')
      await m.screenshot({ path: path.join(dir, '458-phone-snackbar-390.png') })
      await m.getByRole('button', { name: 'Undo' }).last().click()
      await m.waitForTimeout(1500)
      ok(sql(`select stage from leads where id = '${L.A}'`) === 'New' && sql(`select count(*) from stage_logs where lead_id = '${L.A}'`) === '0', '458 · the phone’s Undo puts it back')
      await ph.close()
    }

    /* ── 388 · 389 · the Tasks popover's tick toggles, with Undo ──────────────────────────────────────────────────────────────────────── */
    {
      const c2 = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const q = await c2.newPage(); q.on('pageerror', (e) => errors.push(`388: ${e.message}`))
      await q.goto(`${BASE}/leads?view=table&q=ProbeLB`, { waitUntil: 'networkidle' })
      const events0 = sql(`select count(*) from lead_events where lead_id = '${L.A}'`)
      await q.locator(`[role="row"][data-kb-id="${L.A}"]`).getByRole('button', { name: /Probe LB task/ }).first().click()
      const pop = q.getByRole('dialog', { name: `To-dos for ${NAME.A}` }); await pop.waitFor({ timeout: 8000 })
      const rowOf = (title) => pop.locator('[data-task-id]').filter({ hasText: title })
      await rowOf('Probe LB task one').getByTestId('tasks-pop-tick').click()
      await q.getByText('To-do completed', { exact: true }).first().waitFor({ timeout: 8000 })
      await q.waitForTimeout(800)
      ok(sql(`select done from lead_tasks where id = '${T1}'`) === '1' && sql(`select done from lead_tasks where id = '${T2}'`) === '0', '389 · the tick completes the task it sits on — never its neighbour')
      ok(await rowOf('Probe LB task one').isVisible() && await rowOf('Probe LB task one').getByTestId('tasks-pop-tick').getAttribute('aria-pressed') === 'true', '388 · the ticked task stays in the popover, ticked')
      ok(/Open to-dos\s*·\s*1/.test(await pop.innerText()), '388 · …and the open count says one is left')   // (the menu 2026-11-19, a deliberate change) REG-5473
      await q.screenshot({ path: path.join(dir, '388-popover-ticked-1440.png') })
      await rowOf('Probe LB task one').getByTestId('tasks-pop-tick').click()
      await q.getByText('To-do reopened', { exact: true }).first().waitFor({ timeout: 8000 })
      await q.waitForTimeout(800)
      ok(sql(`select done from lead_tasks where id = '${T1}'`) === '0', '388 · a second press reopens it ("Task reopened")')
      ok(await rowOf('Probe LB task one').getByTestId('tasks-pop-tick').getAttribute('aria-pressed') === 'false', '388 · …and the popover shows it open again')
      await rowOf('Probe LB task one').getByTestId('tasks-pop-tick').click()
      await q.getByText('To-do completed', { exact: true }).first().waitFor({ timeout: 8000 })
      await q.waitForTimeout(600)
      await q.getByRole('button', { name: 'Undo' }).last().click()
      await q.waitForTimeout(1500)
      ok(sql(`select done from lead_tasks where id = '${T1}'`) === '0', '388 · the snackbar’s Undo puts the task back open')
      const kinds = sql(`select kind || ':' || count(*) from lead_events where lead_id = '${L.A}' and kind in ('task_completed', 'task_reopened') group by kind order by kind`).replace(/\n/g, ' ')
      ok(events0 === '0' && kinds === 'task_completed:1 task_reopened:1', `388 · Activity keeps one "completed" and one "reopened" — the Undo took its own line out (${kinds})`)
      await c2.close()
      /* MY TASKS on the lead's Overview */
      const c3 = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const o = await c3.newPage(); o.on('pageerror', (e) => errors.push(`388-overview: ${e.message}`))
      await o.goto(`${BASE}/leads/${L.A}`, { waitUntil: 'networkidle' })
      const work = o.getByRole('region', { name: 'Open to-dos' })
      const upcoming = work.getByRole('button', { name: /Later/ }).first()   // (the to-do consistency round 2026-11-20, a deliberate change) undated to-dos sit in Later, folded
      if (await upcoming.getAttribute('aria-expanded') === 'false') await upcoming.click()   // the undated tasks sit in Upcoming, folded
      await work.getByRole('button', { name: 'Mark Probe LB task two as completed' }).first().click()   // (the to-do consistency round 2026-11-20, a deliberate change) the list's ring words
      ok(await o.getByText('To-do completed', { exact: true }).first().waitFor({ timeout: 8000 }).then(() => true, () => false), '388 · MY TASKS on the Overview answers "Task completed" with Undo')
      await o.waitForTimeout(500)
      ok(sql(`select done from lead_tasks where id = '${T2}'`) === '1', '388 · …and completed it')
      await o.getByRole('button', { name: 'Undo' }).last().click(); await o.waitForTimeout(1500)
      ok(sql(`select done from lead_tasks where id = '${T2}'`) === '0', '388 · …and its Undo reopens it')

      /* ── 436 · the brief says only what is on record ──────────────────────────────────────────────────────────────────────────────── */
      await o.reload({ waitUntil: 'networkidle' })
      const brief = async () => (await o.locator('section[aria-label="Maison AI brief"]').first().innerText().catch(() => ''))
      const b0 = await brief()
      ok(b0.length > 0 && !/keys/i.test(b0), `436 · a blank Key collection says nothing about keys ("${b0.split('\n').find((l) => /inquiry/.test(l)) ?? b0.slice(0, 90)}")`)
      await o.screenshot({ path: path.join(dir, '436-brief-blank-keys-1440.png') })
      sql(`update leads set key_collection = 'in 3 months' where id = '${L.A}'`)
      await o.reload({ waitUntil: 'networkidle' })
      ok(/keys in 3 months/.test(await brief()), '436 · a timed Key collection reads "keys in 3 months"')
      insertLead(L.W, NAME.W, 'Won', 40)
      await o.goto(`${BASE}/leads/${L.W}`, { waitUntil: 'networkidle' })
      const bw = await brief()
      ok(/\bWon\./.test(bw) && !/Signed and won/.test(bw), `436 · a Won lead with nothing signed on record reads "Won.", never "Signed and won." ("${(bw.match(/[^\n]*Won\.[^\n]*/) || [''])[0].slice(0, 80)}")`)
      await o.screenshot({ path: path.join(dir, '436-brief-won-unsigned-1440.png') })
      if (PROJ[0]) {
        sql(`update projects set on_hold_at = ${Date.now()}, on_hold_reason = '', on_hold_until = null, on_hold_by = 'dane' where id = '${PROJ[0]}'`)
        await o.goto(`${BASE}/projects/${PROJ[0]}`, { waitUntil: 'networkidle' })
        const bp = await brief()   // (the standard page 2026-11-25, a deliberate change) the demo's Overview and its brief card again
        /* (r19 2026-12-03, a deliberate change — REG-8257: say it once on the first screen) the hold's own Needs row says its day: the brief names the hold once and speaks to what is next */
        ok(/On hold/.test(bp) && !/reads the reason/.test(bp), '436 · a project on hold with no reason never says the client "reads the reason" (r19 2026-12-03, a deliberate change)')   // (the standard page 2026-11-25, a deliberate change)
        await o.screenshot({ path: path.join(dir, '436-project-hold-no-reason-1440.png') })
      }
      await c3.close()
    }

    /* ── 631 · Tasks read again when you come back ────────────────────────────────────────────────────────────────────────────────────── */
    {
      const c4 = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const t = await c4.newPage(); t.on('pageerror', (e) => errors.push(`631: ${e.message}`))
      for (const [where, url] of [['the rail’s Tasks', `${BASE}/tasks`], ['a lead’s Tasks tab', `${BASE}/leads/${L.A}/tasks`]]) {
        sql(`delete from lead_tasks where id = '${T_NEW}'`)
        await t.goto(url, { waitUntil: 'networkidle' })
        sql(`insert into lead_tasks (id, lead_id, title, kind, done, created_at, updated_at, creator_id) values ('${T_NEW}', '${L.A}', 'Probe LB teammate task', 'General', 0, ${Math.floor(Date.now() / 1000)}, ${Math.floor(Date.now() / 1000)}, 'sarah')`)
        await t.waitForTimeout(600)
        ok((await t.getByText('Probe LB teammate task', { exact: true }).count()) === 0, `631 · ${where}: a teammate's new task is not there before you come back`)
        await t.evaluate(() => window.dispatchEvent(new Event('blur')))
        await t.waitForTimeout(3500)
        await t.evaluate(() => window.dispatchEvent(new Event('focus')))
        const seen = await t.getByText('Probe LB teammate task', { exact: true }).first().waitFor({ timeout: 10000 }).then(() => true, () => false)
        ok(seen, `631 · ${where}: back after a while away, it reads again and the task is there`)
        if (where === 'the rail’s Tasks') await t.screenshot({ path: path.join(dir, '631-tasks-after-return-1440.png') })
        /* a quick second return inside the throttle reads nothing again */
        sql(`update lead_tasks set title = 'Probe LB teammate task renamed' where id = '${T_NEW}'`)
        await t.evaluate(() => window.dispatchEvent(new Event('blur')))
        await t.waitForTimeout(3500)
        await t.evaluate(() => window.dispatchEvent(new Event('focus')))
        await t.waitForTimeout(2500)
        ok((await t.getByText('Probe LB teammate task renamed', { exact: true }).count()) === 0, `631 · ${where}: a return inside the 15 s throttle doesn't read again`)
        await t.waitForTimeout(12000)
      }
      await c4.close()
    }

    ok(errors.length === 0, `no page errors (${errors.join(' | ').slice(0, 300)})`)
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', e.message.split('\n')[0])
  } finally {
    cleanup()
    sql(`delete from notifications where kind = 'stage_changed' and created_at >= ${t0} and title like '% leads moved to %'`)
    if (HELD[0]) sql(`update leads set property_address = ${heldAddr0 ? `'${heldAddr0.replace(/'/g, "''")}'` : 'null'} where id = '${HELD[0]}'`)
    if (PROJ[0]) sql(`update projects set on_hold_at = ${PROJ[1]}, on_hold_reason = ${PROJ[2]}, on_hold_until = ${PROJ[3]}, on_hold_by = ${PROJ[4]} where id = '${PROJ[0]}'`)
    as(you0 || 'dane')
    const counts1 = { logs: sql(`select count(*) from stage_logs`), notes: sql(`select count(*) from notifications`), events: sql(`select count(*) from lead_events`) }
    ok(JSON.stringify(counts0) === JSON.stringify(counts1), `the DB is as it was (stage_logs · notifications · lead_events ${JSON.stringify(counts1)})`)
    await b.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
