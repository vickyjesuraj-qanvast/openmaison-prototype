// The pending calls build (2026-11-03) · package PX — Projects, money and contracts. Vicky answered the drawn report's 98 cards "As recommended";
// these seven are this package's, each block asserting its card's rule (the card is the spec — pending-proposal-2026-11-03/items/<id>.json):
//  c01b  Company › Finance › Client payments: each verb shows to whoever may do it by the project's Payments tab's rule — under the default
//        ("the project's designer confirms") Michelle (Designer) keeps Confirm on Ryan's payment and Send / Remind on her projects; with the
//        studio's rule set to "Studio owner confirms" her row reads Open only (no Confirm), while Send stays hers; Dane (Owner) keeps Confirm.
//  c28   Settings › Finance › Invoice paper: "Layout: Standard · Like an accounting package" (Standard the default) and "GST line reads";
//        chosen, the invoice page, its print (?print=1) and the client's /invoice/<token> print the accounting layout — the title, the strip
//        (Amount due · Due date · Issue date · Invoice number), Quantity · Price columns, the GST line in the studio's words with its rate,
//        Less amount paid, the band at the foot; a Draft prints "Draft tax invoice"; Standard prints as before.
//  c02-r114  A project's Needs your attention says each milestone once: an ask for more time on a late milestone carries its Mark done (or
//        Start) as a text button in the same row; a contractor gap on a milestone that should have started carries its Start, its title
//        "{m} should have started {day}" and "No contractor booked yet · was to start {day}"; no separate late row for either milestone.
//  c10   A touch tablet held upright: the Schedule's ⋮ leads with "Show as timeline", which opens the timeline (Weeks · Months, Today); on it the
//        row reads "Show as rows"; the pick is remembered (`om.schedule.view`); a phone's ⋮ has no such row; held sideways the switch stays.
//  p1-d7 The timeline's "Critical path" chip after Today: on, the milestones that set the handover keep an outline (data-critical), the others
//        fade and say "{n} days to spare" (a milestone running beside the chain), the legend's second line names the handover's day; remembered.
//  v1-add-contractor  Projects › Workload › Contractors: "+ New contractor" before Vendors opens the house New vendor dialog with Works on site
//        on; Add puts the contractor in the list (a vendor marked contractor); with no contractors the empty state's filled button is New
//        contractor, Open Vendors outlined beside it.
//  c33   A contract whose recipient number isn't its lead's: Send for signature's "Before it goes" says "{first}’s number on the lead is now
//        {new}. This contract still sends the code to {old}." with "Use {new}" (it fills the phone box); the details row's note and its press make
//        the lead's number the contract's; a live link's Remind with the new number moves its code there and keeps the same link.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3938 NODE_PATH=<repo>/node_modules node verify-pc-px.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'px')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3938'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const dump = (table, where) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".mode insert ${table}" "select * from ${table} where ${where}"`).toString()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 800) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (q, test, ms = 9000) => { const t = Date.now(); let v = one(q); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const esc = (s) => String(s).replace(/'/g, "''")
const phoneTyped = (d) => `${d.slice(0, 4)} ${d.slice(4)}`

/* the demo's records, read by what they are */
/* an invoice with a client's payment waiting, on a project with a Designer on its team (Ryan's INV-2026-002 — Michelle) */
const CONFIRM_INV = one(`select i.id || '|' || i.project_id || '|' || coalesce(i.number, '') || '|' || (select la.member_id from lead_assignees la join members m on m.id = la.member_id where la.lead_id = p.lead_id and m.role = 'Designer' and m.is_active = 1 order by m.name limit 1)
  from project_invoices i join projects p on p.id = i.project_id where p.deleted_at is null and i.status = 'sent'
  and exists (select 1 from project_payments y where y.invoice_id = i.id and y.status = 'to_confirm')
  and exists (select 1 from lead_assignees la join members m on m.id = la.member_id where la.lead_id = p.lead_id and m.role = 'Designer' and m.is_active = 1) order by i.number limit 1`).split('|')
const DESIGNER = CONFIRM_INV[3] ?? ''
const DESIGNER_NAME = one(`select name from members where id = '${DESIGNER}'`)
const OWNER = one(`select id from members where role = 'Owner' and is_active = 1 order by name limit 1`)
const START = Math.floor(Date.now() / 1000)
const NEW_PHONE = '88123456'

;(async () => {
  const KEEP = { you: one(`select id from members where is_you = 1`), stages: sql(`select count(*) from stage_logs`), leads: sql(`select group_concat(stage) from (select stage from leads order by id)`) }
  const keepFile = path.join(os.tmpdir(), `pc-px-${process.pid}.sql`)
  fs.writeFileSync(keepFile, dump('settings', `key in ('project_payments', 'invoice_paper')`))
  const hadRules = one(`select count(*) from settings where key = 'project_payments'`) === '1'
  const hadPaper = one(`select count(*) from settings where key = 'invoice_paper'`) === '1'
  const browser = await chromium.launch()
  const errors = []
  const newPage = async (o) => { const ctx = await browser.newContext(o); const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); return p }
  const desk = await newPage({ viewport: { width: 1440, height: 1024 } })
  const phone = await newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const tablet = await newPage({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
  const viewAs = (id) => sql(`update members set is_you = case when id = '${id}' then 1 else 0 end`)
  /* p1-d7: a project with a milestone running beside the chain — the card's own example, made on this copy and put back */
  /* Aisha's: a running job whose Electrical, Carpentry and Painting are all still to come (the card's example) */
  const AISHA = one(`select p.id from projects p where p.deleted_at is null and p.stage = 'in_progress' and (select count(*) from project_milestones m where m.project_id = p.id and m.deleted_at is null and m.status = 'not_started'
    and (m.title like 'Electrical%' or m.title like 'Carpentry%' or m.title like 'Painting%')) = 3 order by p.number limit 1`)
  const ms = sql(`select id || '|' || title || '|' || coalesce(follows_id, '') || '|' || gap_days || '|' || start_date || '|' || end_date || '|' || status from project_milestones where project_id = '${AISHA}' and deleted_at is null order by position`).split('\n').filter(Boolean).map((r) => { const [id, title, follows, gap, start, end, status] = r.split('|'); return { id, title, follows, gap: +gap, start: +start, end: +end, status } })
  const elec = ms.find((m) => /^Electrical/.test(m.title)), carp = ms.find((m) => /^Carpentry/.test(m.title)), paint = ms.find((m) => /^Painting/.test(m.title))
  const msKeep = dump('project_milestones', `project_id = '${AISHA}'`) + dump('project_milestone_links', `project_id = '${AISHA}'`)
  try {
    /* ── c01b ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    await step('c01b — Client payments: a verb only for whoever may do it', async () => {
      ok(!!DESIGNER && CONFIRM_INV.length === 4, `the demo has a Designer (${DESIGNER_NAME}) on a project with a client's payment to confirm (${CONFIRM_INV[2]})`)
      const [inv] = CONFIRM_INV
      const row = (p) => p.locator(`[data-row="${inv}"]`).first()
      viewAs(DESIGNER)
      sql(`delete from settings where key = 'project_payments'`)   // the studio's default: the project's designer confirms
      await desk.goto(`${BASE}/company/finance/money-in`); await settle(desk)
      ok(await row(desk).locator('[data-testid="money-in-confirm"]').count() === 1, `${DESIGNER_NAME} confirms by the default rule — Confirm on ${CONFIRM_INV[2]}`)
      const sends = await desk.locator('[data-testid="money-in-send"], [data-testid="money-in-remind"]').count()
      await shot(desk, 'c01b-1440-designer-default')
      sql(`insert into settings (key, value, updated_at) values ('project_payments', '{"confirmer":"owner","memberId":null,"trust":false}', ${START}) on conflict(key) do update set value = excluded.value`)
      await desk.reload(); await settle(desk)
      ok(await row(desk).locator('[data-testid="money-in-confirm"]').count() === 0, 'with "Studio owner confirms" her row has no Confirm')
      ok(await row(desk).locator('[data-testid="money-in-open"]').count() >= 1, '…and keeps Open')
      ok(await desk.locator('[data-testid="money-in-send"], [data-testid="money-in-remind"]').count() === sends, 'Send and Remind stay hers — she is on the projects’ team')
      await shot(desk, 'c01b-1440-designer-owner-rule')
      await desk.goto(`${BASE}/company/finance/money-in?kind=payments`); await settle(desk)
      ok(await desk.locator('[data-testid="money-in-confirm"]').count() === 0, 'Client payments › Payments: no Confirm for her either')
      await phone.goto(`${BASE}/company/finance/money-in`); await settle(phone)
      ok(await phone.locator('[data-testid="money-in-confirm"]').count() === 0, 'a phone’s cards follow (390)')
      await shot(phone, 'c01b-390-designer-owner-rule', { fullPage: false })
      viewAs(OWNER)
      await desk.goto(`${BASE}/company/finance/money-in`); await settle(desk)
      ok(await row(desk).locator('[data-testid="money-in-confirm"]').count() === 1, 'the Owner confirms — Confirm stays on the row')
      sql(`delete from settings where key = 'project_payments'`)
    })

    /* ── c02-r114 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    await step('c02-r114 — Needs your attention says each milestone once', async () => {
      viewAs(OWNER)
      /* a project whose Overview carries an ask for more time on a late milestone, or a contractor gap on one that should have started */
      const projects = sql(`select id from projects where deleted_at is null and stage = 'in_progress' order by number`).split('\n').filter(Boolean)
      let found = false
      /* (the sales demo 2026-12-01, a deliberate change) the demo's carpentry (with Michelle's ask for more time) is not yet late (R209's days): the probe writes the state it needs — that milestone's last day two days gone — and puts its end back after */
      const askRow = one(`select x.milestone_id || '|' || m.end_date || '|' || m.status from project_milestone_extensions x join project_milestones m on m.id = x.milestone_id where x.status = 'pending' and m.status <> 'done' and m.deleted_at is null order by x.requested_at limit 1`).split('|')
      if (askRow[0]) sql(`update project_milestones set end_date = ((cast(strftime('%s','now','+8 hours') as integer) / 86400) * 86400 - 28800) - 2 * 86400 where id = '${askRow[0]}' and end_date >= ((cast(strftime('%s','now','+8 hours') as integer) / 86400) * 86400 - 28800)`)
      try {
      for (const pid of projects) {
        await desk.goto(`${BASE}/projects/${pid}`); await settle(desk)
        const more = desk.locator('[data-testid="needs-more"]').first()
        if (await more.count()) { const t = await more.textContent(); if (/Show \d+ more/.test(t ?? '')) { await more.click(); await desk.waitForTimeout(300) } }
        /* (the calm project 2026-11-21, a deliberate change) P6: at a desk too a merged row keeps one verb and its other step waits in its ⋮ (a menu
           in a portal) — each candidate's ⋮ is opened to find the rows that carry another milestone row's step */
        const cands = desk.locator('[data-testid="need-approve-more-time"]:has([data-testid="need-more"]), [data-testid="need-crew-gap"]:has([data-testid="need-more"])')
        const merged = []
        for (const r of await cands.all()) {
          await r.locator('[data-testid="need-more"]').click(); await desk.waitForTimeout(350)
          const also = (await desk.locator('[role="menu"] [data-testid="need-also"]').allTextContents()).join(' · ')
          await desk.keyboard.press('Escape'); await desk.waitForTimeout(250)
          if (also) merged.push({ r, also, gap: (await r.getAttribute('data-testid')) === 'need-crew-gap' })
        }
        if (!merged.length) continue
        found = true
        const words = (el) => el.evaluate((n) => { const c = n.cloneNode(true); c.querySelectorAll('.msr, .mso, [aria-hidden="true"]').forEach((x) => x.remove()); return (c.textContent ?? '').trim() })
        const names = await Promise.all((await desk.locator('[data-testid="need-milestone-done"], [data-testid="need-milestone-start"]').all()).map(words))
        for (const { r, also } of merged) {
          const t = await words(r)
          const m = /on (.+?)(?:\d+ days? (?:late|overdue)| — |To end|to end|$)/.exec(t)?.[1]?.trim() ?? /^(.+?) should have started/.exec(t)?.[1]?.trim() ?? ''   // (Overdue again 2026-11-25, a deliberate change)
          ok(!!m && !names.some((n) => n.startsWith(m)), `"${t.slice(0, 70)}…" — no second row for ${m}`)
          ok(/Mark (as )?done|Start/.test(also) && await r.locator('[data-testid="need-also"]').count() === 0, `its other step waits in the row’s ⋮ (the calm project 2026-11-21, a deliberate change): ${also}`)   // (the sales demo 2026-12-01, a deliberate change) Interiors’ / Mark as done
        }
        const gap = merged.find((x) => x.gap)?.r
        if (gap) {
          const t = await words(gap)
          /* (the consistency round 2026-11-25, a deliberate change — F2 `oneRowAMilestone`) the caption never restates its title's date: the day is the
             title's ("should have started Sat 21 Nov"), the caption says the gap alone ("No contractor booked yet") */
          ok(/should have started \w{3} \d{1,2} \w{3}/.test(t) && /No contractor booked yet/.test(t) && !/No contractor booked yet · (was to start|was due)/.test(t), `the gap row reads its calm-build words, its date said once (the consistency round 2026-11-25, a deliberate change): ${t.slice(0, 110)}`)
        }
        await desk.locator('[data-card="needs"]').first().screenshot({ path: path.join(dir, 'c02-r114-1440.png') }).catch(() => {})
        await phone.goto(`${BASE}/projects/${pid}`); await settle(phone)
        const pr = phone.locator('[data-testid="need-approve-more-time"], [data-testid="need-crew-gap"]').first()
        if (await pr.count()) {
          ok(await pr.locator('[data-testid="need-also"]').count() === 0 && await pr.locator('[data-testid="need-more"]').count() === 1, 'on a phone the row keeps one verb and folds the rest into its ⋮')
          await pr.locator('[data-testid="need-more"]').click(); await phone.waitForTimeout(400)
          ok(await phone.locator('[data-testid="need-also"]').count() >= 1, '…the merged step is one of its ⋮ rows')
          await shot(phone, 'c02-r114-390-fold')
          await phone.keyboard.press('Escape')
        }
        break
      }
      ok(found, 'a project shows a merged milestone row (an ask for more time on a late milestone, or a gap on one that should have started)')
      } finally { if (askRow[0]) sql(`update project_milestones set end_date = ${askRow[1]} where id = '${askRow[0]}'`) }
    })

    /* ── c10 + p1-d7 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    const RYAN = one(`select p.id from projects p where p.deleted_at is null and exists (select 1 from project_milestones m where m.project_id = p.id) and p.stage = 'in_progress' order by p.number limit 1`)
    await step('c10 — an upright tablet reaches the timeline from ⋮', async () => {
      await tablet.goto(`${BASE}/projects/${RYAN}/schedule`); await settle(tablet)
      await tablet.evaluate(() => { try { localStorage.removeItem('om.schedule.view') } catch {} }); await tablet.reload(); await settle(tablet)
      ok(await tablet.locator('[data-testid="schedule-timeline"]').count() === 0, 'upright, the Schedule opens as rows')
      await tablet.locator('[data-testid="schedule-kebab"]').click(); await tablet.waitForTimeout(400)
      const first = tablet.locator('[role="menu"] [role="menuitem"], [data-testid="schedule-show-as"]').first()
      ok(((await first.textContent()) ?? '').includes('Show as timeline'), '⋮ leads with "Show as timeline"')
      await shot(tablet, 'c10-768-menu')
      await tablet.locator('[data-testid="schedule-show-as"]').click(); await settle(tablet, 600)
      ok(await tablet.locator('[data-testid="schedule-timeline"]').count() === 1, 'it opens the timeline')
      ok(await tablet.locator('[data-testid="schedule-today"]').count() === 1, '…with Weeks · Months and Today')
      ok(await tablet.evaluate(() => localStorage.getItem('om.schedule.view')) === '1', 'the pick is remembered in this browser')
      await shot(tablet, 'c10-768-timeline')
      await tablet.reload(); await settle(tablet)
      ok(await tablet.locator('[data-testid="schedule-timeline"]').count() === 1, 'a reload keeps the timeline')
      await tablet.locator('[data-testid="schedule-kebab"]').click(); await tablet.waitForTimeout(400)
      ok(((await tablet.locator('[data-testid="schedule-show-as"]').textContent()) ?? '').includes('Show as rows'), 'on the timeline the row reads "Show as rows"')
      await tablet.locator('[data-testid="schedule-show-as"]').click(); await settle(tablet, 600)
      ok(await tablet.locator('[data-testid="schedule-timeline"]').count() === 0, '…and brings the rows back')
      await phone.goto(`${BASE}/projects/${RYAN}/schedule`); await settle(phone)
      await phone.locator('[data-testid="schedule-kebab"]').click(); await phone.waitForTimeout(400)
      ok(await phone.locator('[data-testid="schedule-show-as"]').count() === 0, 'a phone’s ⋮ has no such row')
      await phone.keyboard.press('Escape')
      await desk.goto(`${BASE}/projects/${RYAN}/schedule`); await settle(desk)
      await desk.locator('[data-testid="schedule-kebab"]').click(); await desk.waitForTimeout(300)
      ok(await desk.locator('[data-testid="schedule-show-as"]').count() === 0, 'nor the desk’s')
      await desk.keyboard.press('Escape')
    })

    await step('p1-d7 — the critical path on the timeline', async () => {
      ok(!!(elec && carp && paint), 'the project has Electrical, Carpentry and Painting')
      const pre = ms.find((m) => m.id === elec.follows)
      /* Carpentry starts beside Electrical (it follows what Electrical follows) and Painting waits on both — Electrical then ends before Carpentry */
      const day = 86400
      sql(`update project_milestones set follows_id = '${pre.id}', gap_days = ${elec.gap}, start_date = ${elec.start}, end_date = ${elec.start + (carp.end - carp.start)} where id = '${carp.id}'`)
      const carpEnd = elec.start + (carp.end - carp.start)
      sql(`update project_milestones set follows_id = '${carp.id}', gap_days = ${Math.round((paint.start - carpEnd) / day)} where id = '${paint.id}'`)
      sql(`insert into project_milestone_links (id, project_id, milestone_id, after_id, gap_days, created_at) values ('probe-pc-px-link', '${AISHA}', '${paint.id}', '${elec.id}', ${Math.round((paint.start - carpEnd) / day)}, ${START})`)
      await desk.goto(`${BASE}/projects/${AISHA}/schedule`); await settle(desk)
      await desk.evaluate(() => { try { localStorage.removeItem('om.schedule.critical') } catch {} }); await desk.reload(); await settle(desk)
      /* (Vicky 2026-11-25, a deliberate change — REG-6503's frequency rule) the critical path is a tick row in the Schedule's ⋮, no toggle in the toolbar */
      const toggle = async () => { await desk.getByTestId('schedule-kebab').click(); await desk.waitForTimeout(400); await desk.getByTestId('schedule-critical').click(); await settle(desk, 500) }
      ok(await desk.locator('[data-testid="schedule-critical"]').count() === 0, 'no Critical path toggle in the toolbar (it is in the ⋮)')
      await desk.getByTestId('schedule-kebab').click(); await desk.waitForTimeout(400)
      ok(await desk.getByTestId('schedule-critical').count() === 1 && /Show the critical path/.test((await desk.getByTestId('schedule-critical').textContent()) ?? ''), 'the ⋮ has “Show the critical path”')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      ok(await desk.locator('.bar, [data-testid="milestone-bar"][data-critical]').locator('xpath=self::*[@data-critical]').count() === 0, 'off, no outline')
      await toggle()
      const rowOf = (id) => desk.locator(`[data-kb-row][data-kb-id="${id}"]`)
      ok(await rowOf(carp.id).locator('[data-testid="milestone-bar"][data-critical]').count() === 1, 'Carpentry sets the handover — outlined')
      ok(await rowOf(ms[ms.length - 1].id).locator('[data-testid="milestone-bar"][data-critical]').count() === 1, 'so does the handover itself')
      ok(await rowOf(elec.id).locator('[data-testid="milestone-bar"][data-faded]').count() === 1, 'Electrical, running beside it, fades')
      const spare = (await rowOf(elec.id).locator('[data-testid="milestone-spare"]').textContent()) ?? ''
      const expect = Math.round((carpEnd - elec.end) / day)
      ok(spare === `${expect} days to spare`, `…and says how long it can slip: "${spare}" (expected ${expect} days)`)
      ok(await desk.locator('[data-testid="schedule-link"][data-critical]').count() >= 2, 'the chain’s links are drawn critical')
      const legend = (await desk.locator('[data-testid="schedule-critical-legend"]').textContent()) ?? ''
      ok(/^Critical path: the outlined milestones set the handover on \w{3} \d{1,2} \w{3} — a day late on any of them is a day late handing over\. A faded one says how long it can slip\.$/.test(legend), `the legend's line: ${legend}`)
      await desk.locator('[data-testid="schedule-timeline"]').screenshot({ path: path.join(dir, 'p1-d7-1440.png') }).catch(() => {})
      await shot(desk, 'p1-d7-1440-page')
      await desk.reload(); await settle(desk)
      ok(await desk.locator('[data-testid="schedule-critical-legend"]').count() === 1, 'remembered per browser')
      await toggle()
      ok(await desk.locator('[data-testid="schedule-critical-legend"]').count() === 0, 'off again, the timeline as it was')
      /* the client's schedule never shows it */
      ok(await desk.locator('[data-testid="client-pane"] [data-critical]').count() === 0, 'the client’s copy carries no critical marks')
      await phone.goto(`${BASE}/projects/${AISHA}/schedule`); await settle(phone)
      await phone.getByTestId('schedule-kebab').click().catch(() => {}); await phone.waitForTimeout(400)
      ok(await phone.locator('[data-testid="schedule-critical"]').count() === 0, 'a phone’s rows have no critical path (its ⋮ offers none — the timeline’s)')
      await shot(phone, 'p1-d7-390')
    })

    /* ── v1-add-contractor ──────────────────────────────────────────────────────────────────────────────────────────────────────── */
    await step('v1-add-contractor — New contractor from Workload › Contractors', async () => {
      viewAs(OWNER)
      await desk.goto(`${BASE}/projects?view=workload&of=contractors`); await settle(desk)
      const nw = desk.locator('[data-testid="contractors-new"]')
      ok(await nw.count() === 1 && ((await nw.textContent()) ?? '').includes('New contractor'), '"New contractor" in the toolbar')
      const before = await desk.evaluate(() => { const n = document.querySelector('[data-testid="contractors-new"]'); const v = document.querySelector('[data-testid="contractors-vendors"]'); return !!(n && v && (n.compareDocumentPosition(v) & Node.DOCUMENT_POSITION_FOLLOWING)) })
      ok(before, '…before Vendors')
      await shot(desk, 'v1-add-contractor-1440-toolbar')
      await nw.click(); await desk.waitForTimeout(500)
      const dlg = desk.locator('[data-testid="vendor-dialog"]')
      ok(await dlg.count() === 1, 'the house New vendor dialog opens in place')
      ok(await desk.locator('[data-testid="vendor-contractor"] input').isChecked(), 'Works on site already on')
      ok(await desk.locator('[data-testid="vendor-crew-trades"]').count() === 1 && await desk.locator('[data-testid="vendor-capacity"]').count() === 1, '…so its trades, Sites at once and code show')
      await shot(desk, 'v1-add-contractor-1440-dialog')
      const name = `Probe Crew ${process.pid}`
      await desk.locator('[data-testid="vendor-dialog"] input').first().fill(name)
      await desk.locator('[data-testid="vendor-crew-trades"] button').first().click()
      await desk.locator('[data-testid="vendor-save"]').click()
      const made = await until(`select count(*) from vendors where name = '${esc(name)}' and is_contractor = 1`, (v) => v === '1')
      ok(made === '1', 'Add makes a Finance › Vendors record marked contractor')
      await settle(desk, 800)
      ok(((await desk.locator('[data-testid="contractor-lines"]').textContent()) ?? '').includes(name.split(' ').slice(0, 2).join(' ')), '…and it is in the list at once')
      sql(`delete from vendors where name = '${esc(name)}'`)
      /* the empty state: no contractors on this copy for a moment */
      const crew = sql(`select id from vendors where is_contractor = 1`).split('\n').filter(Boolean)
      const crewRows = dump('project_contractors', '1=1')
      sql(`delete from project_contractors`); sql(`update vendors set is_contractor = 0 where is_contractor = 1`)
      try {
        await desk.reload(); await settle(desk)
        const empty = desk.locator('[data-testid="contractors-empty"]')
        ok(await empty.count() === 1, 'no contractors: the empty state')
        const btns = await empty.locator('button').allTextContents()
        ok(btns[0]?.includes('New contractor') && btns[1]?.includes('Open Vendors'), `its buttons: ${btns.join(' · ')}`)
        await shot(desk, 'v1-add-contractor-1440-empty')
        await phone.goto(`${BASE}/projects?view=workload&of=contractors`); await settle(phone)
        await shot(phone, 'v1-add-contractor-390-empty')
      } finally {
        if (crew.length) sql(`update vendors set is_contractor = 1 where id in (${crew.map((i) => `'${i}'`).join(',')})`)
        if (crewRows.trim()) { const f = path.join(os.tmpdir(), `pc-px-crew-${process.pid}.sql`); fs.writeFileSync(f, crewRows); execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".read ${f}"`) }
      }
      await phone.goto(`${BASE}/projects?view=workload&of=contractors`); await settle(phone)
      await shot(phone, 'v1-add-contractor-390')
    })

    /* ── c33 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    await step('c33 — the client’s number changed after the contract was made', async () => {
      viewAs(OWNER)
      const C = one(`select c.id || '|' || c.lead_id || '|' || c.recipient_phone || '|' || l.phone || '|' || coalesce(c.recipient_name, l.name) from contracts c join leads l on l.id = c.lead_id
        where c.deleted_at is null and c.archived_at is null and c.status = 'Draft' and c.to_read is not 1 and c.recipient_phone is not null and l.deleted_at is null order by c.created_at limit 1`).split('|')
      const [cid, lid, recip, leadPhone, rname] = C
      ok(!!cid, `a Draft contract with its own recipient number (${rname} · ${recip})`)
      const fromQuote = one(`select coalesce(from_quote_id, '') from contracts where id = '${cid}'`)
      const keep = dump('contracts', `id = '${cid}'`)
      const quoteSent = fromQuote ? one(`select coalesce(link_sent_at, 'null') from quotes where id = '${fromQuote}'`) : ''   // a reminder stamps the quote it signs as sent (rows 514 · 515)
      sql(`update leads set phone = '${NEW_PHONE}' where id = '${lid}'`)
      try {
        await desk.goto(`${BASE}/contracts/${cid}`); await settle(desk, 1200)
        const first = rname.split(/\s+/)[0]
        ok(await desk.locator('[data-testid="contract-number-note"]').count() === 1, 'the details row’s recipient shows the note')
        await shot(desk, 'c33-1440-details')
        /* Send for signature: the header's Send */
        await desk.getByRole('button', { name: 'Send', exact: true }).first().click(); await desk.waitForTimeout(700)
        const line = (await desk.locator('[data-testid="send-number-change"]').textContent()) ?? ''
        ok(line.startsWith(`${first}’s number on the lead is now ${phoneTyped(NEW_PHONE)}. This contract still sends the code to ${phoneTyped(recip)}.`), `"Before it goes" says it: ${line}`)
        await shot(desk, 'c33-1440-send')
        await desk.locator('[data-testid="send-number-use"]').click(); await desk.waitForTimeout(300)
        const box = await desk.locator('input[type="tel"]').first().inputValue()
        ok(box.replace(/\D/g, '') === NEW_PHONE, `"Use ${phoneTyped(NEW_PHONE)}" puts it in the phone box (${box})`)
        ok(await desk.locator('[data-testid="send-number-change"]').count() === 0, '…and the line has said what it had to')
        ok(one(`select recipient_phone from contracts where id = '${cid}'`) === recip, 'nothing changed on the contract until it is sent')
        await desk.keyboard.press('Escape'); await desk.waitForTimeout(400)
        /* the details row's press */
        await desk.locator('[data-testid="contract-number-use"]').click()
        const now = await until(`select recipient_phone from contracts where id = '${cid}'`, (v) => v === NEW_PHONE)
        ok(now === NEW_PHONE, 'the details row’s "Use …" makes the lead’s number the contract’s')
        await settle(desk, 600)
        ok(await desk.locator('[data-testid="contract-number-note"]').count() === 0, '…and its note goes')
        /* a live link: Remind moves its code with the same link */
        sql(`update contracts set recipient_phone = '${recip}', status = 'Sent to Client', sent_at = ${START}, sign_token = coalesce(sign_token, 'probe-pc-px-token-${process.pid}'), sign_expires_at = ${START + 7 * 86400} where id = '${cid}'`)
        const token = one(`select sign_token from contracts where id = '${cid}'`)
        await phone.goto(`${BASE}/contracts/${cid}`); await settle(phone, 1200)
        ok(await phone.locator('[data-testid="contract-number-note"]').count() === 1, 'the Contract screen (390) says it under the client')
        await shot(phone, 'c33-390-screen')
        const primary = phone.locator('[data-testid="contract-primary"], [data-testid="contract-foot"] button').filter({ hasText: /Remind|Send again/ }).first()
        if (await primary.count()) {
          await primary.click(); await phone.waitForTimeout(700)
          ok(await phone.locator('[data-testid="send-number-change"]').count() === 1, 'Remind says it too')
          await shot(phone, 'c33-390-remind')
          await phone.locator('[data-testid="send-number-use"]').click(); await phone.waitForTimeout(200)
          const popup = phone.context().waitForEvent('page', { timeout: 4000 }).catch(() => null)
          await phone.getByRole('button', { name: 'Send on WhatsApp' }).click()
          const p = await popup; if (p) await p.close().catch(() => {})
          const moved = await until(`select recipient_phone from contracts where id = '${cid}'`, (v) => v === NEW_PHONE)
          ok(moved === NEW_PHONE, 'the reminder moves the live link’s code to the new number')
          ok(one(`select sign_token from contracts where id = '${cid}'`) === token, '…with the same link')
        } else ok(false, 'the Contract screen offers Remind on a contract out for signature')
      } finally {
        sql(`update leads set phone = '${esc(leadPhone)}' where id = '${lid}'`)
        sql(`delete from contracts where id = '${cid}'`)
        if (fromQuote) sql(`update quotes set link_sent_at = ${quoteSent} where id = '${fromQuote}'`)
        const f = path.join(os.tmpdir(), `pc-px-c33-${process.pid}.sql`); fs.writeFileSync(f, keep); execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".read ${f}"`)
        sql(`delete from lead_events where lead_id = '${lid}' and at >= ${START}`)
      }
    })

    /* ── c28 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    await step('c28 — a tax invoice laid out like the studio’s accounting package', async () => {
      viewAs(OWNER)
      await desk.goto(`${BASE}/settings?section=finance#invoice-paper`); await settle(desk, 1200)
      const card = desk.locator('[data-testid="invoice-paper-settings"]')
      await card.scrollIntoViewIfNeeded()
      const chips = card.locator('[data-testid="invoice-paper-layout-choice"] [role="radio"]')
      ok((await chips.allTextContents()).join(' · ') === 'Standard · Like an accounting package', 'Layout: Standard · Like an accounting package')
      ok(await chips.first().getAttribute('aria-checked') === 'true', 'Standard is the default')
      ok(await desk.locator('[data-testid="invoice-paper-preview"] [data-layout="accounting"]').count() === 0, 'the preview prints the standard paper')
      await chips.nth(1).click(); await desk.waitForTimeout(300)
      await card.locator('[data-testid="invoice-paper-gst-line"]').fill('Total Local supply of goods and services {rate}%')
      await desk.waitForTimeout(300)
      ok(await desk.locator('[data-testid="invoice-paper-preview"] [data-layout="accounting"]').count() === 1, 'the live preview follows the choice')
      await card.screenshot({ path: path.join(dir, 'c28-1440-settings.png') }).catch(() => {})
      await desk.locator('[data-testid="invoice-paper-save"]').click()
      const saved = await until(`select json_extract(value, '$.studio.layout') from settings where key = 'invoice_paper'`, (v) => v === 'accounting')
      ok(saved === 'accounting', 'saved in the paper settings’ JSON (layout · gstLine)')
      ok(one(`select json_extract(value, '$.studio.gstLine') from settings where key = 'invoice_paper'`) === 'Total Local supply of goods and services {rate}%', '…with the GST line')
      /* the invoice page, its print and the client's link */
      const inv = one(`select i.id || '|' || i.project_id || '|' || i.number || '|' || coalesce(i.share_token, '') from project_invoices i join projects p on p.id = i.project_id where p.deleted_at is null and i.status = 'sent' and i.number is not null
        and (select coalesce(sum(y.amount_minor), 0) from project_payments y where y.invoice_id = i.id and y.status = 'confirmed') between 1 and i.amount_minor - 1 order by i.number desc limit 1`).split('|')   // part paid (Ryan's INV-2026-002)
      const rate = one(`select coalesce(json_extract(value, '$.details.gstPct'), json_extract(value, '$.gstPct')) from settings where key = 'studio'`) || '9'
      await desk.goto(`${BASE}/projects/${inv[1]}/invoices/${inv[0]}`); await settle(desk, 1000)
      const paper = desk.locator('[data-testid="invoice-paper"]').first()
      ok(await paper.getAttribute('data-layout') === 'accounting', `${inv[2]} prints the accounting layout`)
      ok(((await paper.locator('[data-testid="invoice-title"]').textContent()) ?? '') === 'Tax invoice', '…its title top left')
      const strip = (await paper.locator('[data-testid="invoice-strip"]').textContent()) ?? ''
      ok(/Amount due/.test(strip) && /Due date/.test(strip) && /Issue date/.test(strip) && strip.includes(inv[2]), 'the strip: Amount due · Due date · Issue date · Invoice number')
      ok(await paper.locator('th').allTextContents().then((h) => h.join('·') === 'Description·Quantity·Price·Amount'), 'Description · Quantity · Price · Amount')
      const gst = (await paper.locator('[data-testid="invoice-gst-line"]').textContent()) ?? ''
      ok(/^Total Local supply of goods and services \d+(\.\d+)?%$/.test(gst), `the GST line in the studio's words with its rate: ${gst}`)
      ok(await paper.locator('[data-testid="invoice-paid"]').count() === 1 && /Less amount paid/.test((await paper.textContent()) ?? ''), 'Less amount paid')
      ok(await paper.locator('[data-testid="invoice-band"]').count() === 1, 'a band at the foot')
      await paper.screenshot({ path: path.join(dir, 'c28-1440-invoice.png') }).catch(() => {})
      await desk.goto(`${BASE}/projects/${inv[1]}/invoices/${inv[0]}?print=1`); await settle(desk, 1000)
      ok(await desk.locator('[data-testid="invoice-paper"][data-layout="accounting"]').count() === 1, 'the print (?print=1) too')
      await phone.goto(`${BASE}/projects/${inv[1]}/invoices/${inv[0]}`); await settle(phone, 1000)
      await shot(phone, 'c28-390-invoice', { fullPage: true })
      if (inv[3]) {
        const client = await newPage({ viewport: { width: 1440, height: 1024 } })
        await client.goto(`${BASE}/invoice/${inv[3]}`); await settle(client, 1000)
        ok(await client.locator('[data-testid="invoice-paper"][data-layout="accounting"]').count() === 1, 'the client’s /invoice/<token> too')
        await shot(client, 'c28-1440-public', { fullPage: true })
        await client.context().close()
      } else console.log('    (no share token on the invoice — the public page is read through the same paper)')
      /* a Draft prints "Draft tax invoice" */
      const draftInv = one(`select i.id || '|' || i.project_id from project_invoices i join projects p on p.id = i.project_id where p.deleted_at is null and i.status = 'draft' and i.gst_minor > 0 order by i.created_at limit 1`).split('|')
      if (draftInv[0]) {
        await desk.goto(`${BASE}/projects/${draftInv[1]}/invoices/${draftInv[0]}`); await settle(desk, 1000)
        ok(((await desk.locator('[data-testid="invoice-title"]').first().textContent()) ?? '') === 'Draft tax invoice', 'a Draft prints "Draft tax invoice"')
      }
      /* Standard prints as before */
      sql(`update settings set value = json_set(value, '$.studio.layout', 'standard') where key = 'invoice_paper'`)
      await desk.goto(`${BASE}/projects/${inv[1]}/invoices/${inv[0]}`); await settle(desk, 1000)
      ok(await desk.locator('[data-testid="invoice-paper"]').first().getAttribute('data-layout') === null, 'Standard prints the standard paper, as before')
    })
  } finally {
    viewAs(KEEP.you)
    sql(`delete from settings where key in ('project_payments', 'invoice_paper')`)
    if (hadRules || hadPaper) execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".read ${keepFile}"`)
    try {
      sql(`delete from project_milestone_links where id = 'probe-pc-px-link'`)
      sql(`delete from project_milestones where project_id = '${AISHA}'`); sql(`delete from project_milestone_links where project_id = '${AISHA}'`)
      const f = path.join(os.tmpdir(), `pc-px-ms-${process.pid}.sql`); fs.writeFileSync(f, msKeep); execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".read ${f}"`)
    } catch (e) { console.log('  ✗ could not put the schedule back:', e.message) ; fail++ }
    await browser.close()
    ok(sql(`select count(*) from stage_logs`) === KEEP.stages, 'stage logs as found')
    ok(sql(`select group_concat(stage) from (select stage from leads order by id)`) === KEEP.leads, 'lead stages as found')
    ok(!errors.length, `no page errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`)
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
