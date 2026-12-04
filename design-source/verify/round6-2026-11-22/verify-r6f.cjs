// Round 6 (2026-11-22) · lane F — the held small ones, built to their written recommendations (Vicky: "go with your recommendations").
// One block per item; each fails on the lane's base (c885371e) and passes after:
//  1  the Quotes table under a finger held upright (768 · 820, and a phone held sideways): the row's mark (Expired · Link closed · To countersign)
//     sits under the status in its cell, so the line under the title reads whole ("OM-10008 · Private") and Tools › Quotes keeps its title;
//     1024 held sideways and 1440 keep the mark at the line's end, as before; the status still opens its menu
//  2  the bell's Due rows in the to-dos' words: a bill's, an invoice's, a lead's and a milestone's "Due Tue 17 Nov · late" / "Due tomorrow" (no
//     "’26", no "n days late"); red exactly where the words say late
//  3  the Leads listing's to-do popover: each to-do's members as faces at the row's end (two then "+n", the names one hover away); the ring and the
//     words as before
//  4  the template editor's Section picture width: the box spans the pane (its label whole) and says "Gives way on a table of many columns"
//  5  the Hangout ghosts draw what their pages will: How it went's line under the tiles (390 · 320 · 1440) and a homeowner's own page (1440 · 390 ·
//     320 — the designer's lines in their own words; the page's 720 column order-proof)
//  6  repair R80 says "7 days more" (days, never weeks) and rewrites a stored "1 week more" row and its emails; a second run changes nothing — on a
//     scratch copy of this database, never the server's
// Run against `next start` on a scratch DB — never local.db. What it writes is put back.
// Usage: NODE_PATH=<worktree>/node_modules node verify-r6f.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-r6f.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots-r6f')
fs.mkdirSync(dir, { recursive: true })
const REPO = process.cwd()   // the regression runner runs a probe from the checkout; run it from the checkout by hand too
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (db, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const sql = (q) => sqlOn(DB, q)
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => ((await loc.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim()

/* what the probe writes, as found: who is signed in */
const you0 = one(`select id from members where is_you = 1`)
const as = (id) => sql(`update members set is_you = case when id = '${id}' then 1 else 0 end`)
/* (the sales demo 2026-12-01, a deliberate change) the new base has no quote past its Valid until (the sent ones are dated ahead on purpose) and no milestone
   of Michelle's about to end — the two states the rules below read. The probe writes them into its own copy (OM-10008's Valid until a while back; the
   soonest unfinished milestone of a running project Michelle is on, ending tomorrow) and puts both back in `finally`. */
const EXPIRING = one(`select id from quotes where number = 'OM-10008' and kind = 'quote'`), valid0 = one(`select coalesce(valid_until, '') from quotes where id = '${EXPIRING}'`)
sql(`update quotes set valid_until = strftime('%s','now') - 20 * 86400 where id = '${EXPIRING}'`)
const MS_SOON = one(`select m.id from project_milestones m join projects p on p.id = m.project_id join lead_assignees a on a.lead_id = p.lead_id and a.member_id = 'michelle' where p.deleted_at is null and p.stage = 'in_progress' and p.on_hold_at is null and m.deleted_at is null and m.status <> 'done' order by m.end_date limit 1`)
const ms0 = MS_SOON ? one(`select end_date from project_milestones where id = '${MS_SOON}'`) : ''
if (MS_SOON) sql(`update project_milestones set end_date = strftime('%s','now') + 86400 where id = '${MS_SOON}'`)
const stages0 = sql(`select stage, count(*) from leads group by stage order by stage`)
const logs0 = Number(one(`select count(*) from stage_logs`))

/* the to-dos' due words (components/leads/tasks/task-card-words.ts `dueChip`, lib/notifications/due-line.ts), on this machine's clock */
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const sod = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
const NOW = Date.now()
const shortDay = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}${d.getFullYear() !== new Date(NOW).getFullYear() ? ` ’${String(d.getFullYear()).slice(2)}` : ''}`
/** "Due today" · "Due tomorrow" · "Due Mon 23 Nov" · "Due Tue 17 Nov · late" — a day-dated record (no time) */
const dueDay = (ms) => { const d = new Date(ms), days = Math.round((sod(ms) - sod(NOW)) / 86_400_000); return days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due ${shortDay(d)}${days < 0 ? ' · overdue' : ''}` }   // (Overdue again 2026-11-25, a deliberate change)
const HOUSE = /^(Due (today|tomorrow|in \d+ min|(Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{1,2} [A-Z][a-z]{2}( ’\d\d)?)( · \d{1,2}:\d\d (AM|PM))?( · overdue)?|Ready since (today|yesterday|(Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{1,2} [A-Z][a-z]{2}( · \d+ days)?|\d{1,2} [A-Z][a-z]{2} ’\d\d( · \d+ days)?))( · also by .*| · in your daily summary)?( · it.*)?$/   // (Overdue again 2026-11-25, a deliberate change)

;(async () => {
  const b = await chromium.launch()
  const ctx = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); const p = await c.newPage(); return { c, p } }
  try {
    // ───────────────────────────────────────────── 1 · the Quotes table's mark, under a finger held upright ─────────────────────────────────────────
    await step('1 · the mark under the status at 768 · 820 upright and a phone held sideways; at the line’s end at 1024 sideways and 1440', async () => {
      const read = (p) => p.evaluate(() => [...document.querySelectorAll('[role="table"][aria-label="Quotes"] [role="row"][data-kb-row]')].map((row) => {
        const sub = row.querySelector('[class*="__sub"]'), st = row.querySelector('[data-col="status"]')
        const mark = row.querySelector('[data-testid="validity-passed"], [data-testid="link-closed"], [data-testid="to-countersign"]')
        const lead = row.querySelector('[data-testid="quote-row-title"]')
        const box = (e) => e.getBoundingClientRect()
        return {
          id: row.getAttribute('data-kb-id'), sub: sub ? sub.innerText.replace(/\s+/g, ' ').trim() : '', subWhole: sub ? sub.scrollWidth <= sub.clientWidth + 1 : true,
          mark: mark ? mark.textContent.trim() : null, markIn: mark ? mark.closest('[data-col]')?.getAttribute('data-col') : null, under: !!(mark && mark.closest('[data-testid="quote-status-marks"]')),
          markWhole: mark ? box(mark).right <= box(mark.closest('[data-col]')).right + 0.5 && mark.scrollWidth <= mark.clientWidth + 1 : true,
          markBelow: mark && st ? box(mark).top >= (st.querySelector('button, [data-testid="quote-status-plain"]') ? box(st.querySelector('button, [data-testid="quote-status-plain"]')).top : 0) : null,
          rowH: Math.round(box(row).height), title: lead ? (lead.getClientRects().length ? Math.round(box(lead).width) : 0) : null,
        }
      }))
      const leads = sql(`select id || '|' || name from leads where name in ('Vivien Lee', 'Serena Koh', 'Harpreet Kaur') and deleted_at is null`).split('\n').filter(Boolean).map((l) => l.split('|'))
      /* the lead whose tab carries a mark at a desk (the demo's days move with the restore — whichever it is today) */
      const { c: D, p: d } = await ctx()
      let lead = null
      for (const [id, name] of leads) { await go(d, `/leads/${id}/quotes`, 900); if ((await read(d)).some((r) => r.mark)) { lead = { id, name }; break } }
      ok(!!lead, 'a lead’s Quotes tab carries a marked quote (Expired · Link closed · To countersign)', leads.map((l) => l[1]))
      if (!lead) { await D.close(); return }
      /* 1440: as before — the mark at the line's end, the row its 64 */
      const desk = (await read(d)).filter((r) => r.mark)
      ok(desk.every((r) => r.markIn === 'title' && !r.under && r.subWhole && new RegExp(`· ${r.mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`).test(r.sub) && r.rowH <= 65), `1440: the mark ends the line under the title, whole ("${desk[0]?.sub}") — unchanged`, desk)
      ok(await d.locator('[data-testid="quote-status-marks"]').count() === 0, '1440: no mark in the Status cell')
      await shot(d, '1-lead-quotes-1440')
      await go(d, '/quotes?scope=all', 1200)
      const toolsDesk = (await read(d)).filter((r) => r.mark)
      ok(toolsDesk.length > 0 && toolsDesk.every((r) => r.markIn === 'title' && r.title > 40), '1440 Tools › Quotes: the mark ends the line, the title before it (unchanged)', toolsDesk.map((r) => r.sub))
      await D.close()
      for (const [w, h, label] of [[768, 1024, '768 upright'], [820, 1180, '820 upright'], [844, 390, 'a phone held sideways (844)'], [1024, 768, '1024 held sideways']]) {
        const { c, p } = await ctx({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        await go(p, `/leads/${lead.id}/quotes`, 1100)
        const rows = (await read(p)).filter((r) => r.mark)
        const sideways = w === 1024
        if (sideways) {
          ok(rows.length > 0 && rows.every((r) => r.markIn === 'title' && !r.under && r.subWhole && r.markWhole), `${label}: the mark stays at the line's end, whole — as before`, rows)
        } else {
          ok(rows.length > 0 && rows.every((r) => r.markIn === 'status' && r.under && r.markWhole && r.markBelow), `${label}: the mark sits under the status in its cell, whole`, rows)
          ok(rows.every((r) => r.subWhole && /^OM-\d+ · (Private|Shared)$/.test(r.sub)), `${label}: the line under the title reads whole — "${rows[0]?.sub}" (it cut "· ${rows[0]?.mark}")`, rows.map((r) => r.sub))
          ok(rows.every((r) => r.rowH <= 66), `${label}: the row keeps its 64`, rows.map((r) => r.rowH))
        }
        if (w === 768) {
          await shot(p, '1-lead-quotes-768')
          /* the status still opens its menu under a finger, its words and press unchanged */
          const btn = p.locator('[role="row"][data-kb-row]').filter({ has: p.locator('[data-testid="quote-status-marks"]') }).first().locator('[data-col="status"] button[aria-haspopup="menu"]')
          if (await btn.count()) {
            const bb = await btn.boundingBox()
            ok(bb && bb.height >= 44, '768: the status keeps its 44 press', bb)
            await btn.tap(); await p.waitForTimeout(500)
            ok((await btn.getAttribute('aria-expanded')) === 'true' && await p.locator('[role="menu"], [role="dialog"]').filter({ hasText: /current/ }).count() > 0, '768: a tap on the status opens its menu')
            await p.keyboard.press('Escape'); await p.waitForTimeout(300)
          }
        }
        if (!sideways) {
          await go(p, '/quotes?scope=all', 1200)
          const tools = (await read(p)).filter((r) => r.mark)
          ok(tools.length > 0 && tools.every((r) => r.markIn === 'status' && r.title >= 40 && r.subWhole), `${label}: Tools › Quotes keeps every marked row's title (${tools.map((r) => r.title).join(' · ')}px) — the mark under the status`, tools)
          if (w === 768) await shot(p, '1-tools-quotes-768')
        }
        ok(!(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)), `${label}: nothing runs sideways`)
        await c.close()
      }
    })

    // ───────────────────────────────────────────── 2 · the bell's Due rows in the to-dos' words ─────────────────────────────────────────────────────
    await step('2 · the bell’s Due rows: a bill’s, an invoice’s, a lead’s, a milestone’s — in the to-dos’ words; red where they say late', async () => {
      const readBell = async (p) => {
        await p.locator('[data-notifications-tile]').first().click(); await p.waitForTimeout(1600)
        const rows = await p.evaluate(() => [...document.querySelectorAll('[data-testid="notifications-due"] [data-testid="notification-row"]')].map((r) => {
          const due = r.querySelector('[class*="__due"]')
          return { title: r.querySelector('[class*="__title"]')?.textContent.trim() ?? '', meta: r.querySelector('[class*="__meta"]')?.textContent.replace(/\s+/g, ' ').trim() ?? '', when: due?.textContent.trim() ?? '', late: due?.hasAttribute('data-late') ?? false, color: due ? getComputedStyle(due).color : '' }
        }))
        /* (r19 2026-12-03, a deliberate change — REG-8190: the bell's All pins Waiting on you on top) the order is read after the pinned approvals */
        const first = await p.evaluate(() => [...document.querySelectorAll('[data-testid="notifications-panel"] section')].map((x) => x.getAttribute('data-testid')).find((t) => t !== 'notifications-waiting'))
        const red = await p.evaluate(() => document.querySelector('[data-testid="notifications-panel"]')?.hasAttribute('data-late') ?? false)
        return { rows, first, red }
      }
      const RED = /^rgb\((2[0-9]{2}|1[5-9][0-9]), (\d{1,2}|1[01]\d), (\d{1,2}|1[01]\d)\)$/
      for (const who of ['dane', 'michelle']) {
        as(who)
        const { c, p } = await ctx()
        await go(p, '/leads', 900)
        const { rows, first, red } = await readBell(p)
        ok(rows.length > 0, `${who}: the bell has Due rows (${rows.length})`)
        ok(rows.every((r) => HOUSE.test(r.when)), `${who}: every Due row in the house words — no “’26”, no “n days late”`, rows.filter((r) => !HOUSE.test(r.when)).map((r) => `${r.title} — ${r.when}`).slice(0, 4))
        ok(rows.every((r) => r.late === / · overdue$/.test(r.when)), `${who}: red exactly where the words say overdue`, rows.filter((r) => r.late !== / · overdue$/.test(r.when)).map((r) => r.when))   // (Overdue again 2026-11-25, a deliberate change)
        ok(rows.filter((r) => r.late).every((r) => RED.test(r.color)), `${who}: the late ones in red words`, rows.filter((r) => r.late).map((r) => r.color).slice(0, 2))
        /* (r19 2026-12-03, a deliberate change — REG-8190: the chips replace the reversal) Due leads nowhere: the panel marks itself late (the Due chip red) while a row is overdue */
        void first
        ok(red === rows.some((r) => r.late) || !rows.length, `${who}: the bell says it is late — the Due chip red — while a row is overdue (${red}) (r19 2026-12-03, a deliberate change)`)
        if (who === 'dane') {
          /* a bill's rows from its record: due on a day, said as that day */
          const bills = sql(`select b.reference || '|' || b.due_on from supplier_bills b where b.deleted_at is null and b.due_on is not null and b.reference in ('WC-2391', 'KC-1009', 'AF-7781')`).split('\n').filter(Boolean).map((l) => l.split('|'))
          for (const [ref, due] of bills) {
            const row = rows.find((r) => r.title.includes(`bill ${ref}`))
            if (!row) continue
            ok(row.when === dueDay(Number(due) * 1000), `the bill ${ref}: "${dueDay(Number(due) * 1000)}" (was "Due Tue, 17 Nov ’26 · 5 days late")`, row.when)
          }
          ok(bills.some(([ref]) => rows.some((r) => r.title.includes(`bill ${ref}`))), 'a bill’s row is in the bell')
          const inv = rows.find((r) => /^(Overdue: )?INV-/.test(r.title) && r.late)   // (r19 2026-12-03, a deliberate change — REG-8192: "overdue" said once a row, in its due words)   // (the consistency round 2026-11-25, a deliberate change — R2, REG-6441: the bell's derived row says "Late:")   // (Overdue again 2026-11-25, a deliberate change)
          if (inv) {
            const num = inv.title.match(/INV-[\d-]+/)[0]
            const due = Number(one(`select due_at from project_invoices where number = '${num}'`)) * 1000
            ok(inv.when === dueDay(due), `the invoice ${num}: "${dueDay(due)}"`, inv.when)
          } else ok(false, 'an overdue invoice’s row is in the bell')
          const untouched = rows.find((r) => /has had no contact yet$/.test(r.title))
          if (untouched) ok(/^Due [A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}( ’\d\d)? · \d{1,2}:\d\d (AM|PM) · overdue$|^Due today · \d{1,2}:\d\d (AM|PM)$/.test(untouched.when), `a lead untouched since it arrived keeps its moment: "${untouched.when}"`, untouched.when)   // (Overdue again 2026-11-25, a deliberate change)
          await shot(p, '2-bell-dane-1440')
        } else {
          const ms = rows.filter((r) => /^(Overdue|Ends (today|in \d+ days?)):/.test(r.title))
          ok(ms.length > 0, 'michelle: a milestone’s row is in the bell')
          for (const r of ms) {
            const title = r.title.replace(/^(Overdue|Ends (today|in \d+ days?)): /, '')
            const end = Number(one(`select m.end_date from project_milestones m join projects p on p.id = m.project_id join lead_assignees a on a.lead_id = p.lead_id and a.member_id = 'michelle' where m.title = '${title.replace(/'/g, "''")}' and m.deleted_at is null and m.status <> 'done' and p.deleted_at is null order by m.end_date limit 1`)) * 1000
            ok(r.when === dueDay(end), `the milestone “${title}”: "${dueDay(end)}" — its day, never 11:59 PM`, r.when)
          }
          await shot(p, '2-bell-michelle-1440')
        }
        await c.close()
      }
      as(you0)
    })

    // ───────────────────────────────────────────── 3 · faces in the Leads listing's to-do popover ───────────────────────────────────────────────────
    await step('3 · the listing’s to-do popover: who each to-do is for, as faces at the row’s end', async () => {
      const { c, p } = await ctx()
      const FARAH = one(`select id from leads where name = 'Farah Ahmad'`)
      await go(p, '/leads?view=table&scope=all&q=Farah', 1400)
      await p.locator(`[role="row"][data-kb-id="${FARAH}"] button[class*="taskBox"]`).first().click(); await p.waitForTimeout(900)
      const pop = p.getByRole('dialog', { name: /^To-dos for / })
      await pop.waitFor({ timeout: 8000 }); await p.mouse.move(2, 2); await p.waitForTimeout(300)
      const want = Object.fromEntries(sql(`select t.id || '|' || ifnull(group_concat(m.name, ', '), '') from lead_tasks t left join task_assignees a on a.task_id = t.id left join members m on m.id = a.member_id where t.lead_id = '${FARAH}' and t.done = 0 group by t.id`).split('\n').filter(Boolean).map((l) => l.split('|')))
      const rows = await pop.evaluate((el) => [...el.querySelectorAll('[data-task-id]')].map((r) => {
        const faces = r.querySelector('[data-testid="todo-line-faces"]'), chev = r.querySelector('button[aria-label^="Open "]'), ring = r.querySelector('[data-testid="tasks-pop-tick"]')
        return { id: r.getAttribute('data-task-id'), faces: faces ? faces.querySelectorAll('[class*="avatar"]').length : 0, label: faces?.getAttribute('aria-label') ?? null,
          last: faces && chev ? faces.getBoundingClientRect().right <= chev.getBoundingClientRect().left + 0.5 && faces.getBoundingClientRect().left >= r.querySelector('[class*="rowMain"]').getBoundingClientRect().right - 0.5 : null,
          ring: ring ? Math.round(ring.querySelector('.msr, .mso, [class*="icon"]')?.getBoundingClientRect().width ?? 0) : 0, meta: r.querySelector('[data-testid="tasks-pop-due"]')?.textContent.replace(/\s+/g, ' ').trim() ?? null, h: Math.round(r.getBoundingClientRect().height) }
      }))
      ok(rows.length === Object.keys(want).length, `every open to-do listed (${rows.length})`)
      for (const r of rows) {
        const names = want[r.id] ? want[r.id].split(', ') : []
        if (names.length) ok(r.faces === Math.min(2, names.length) && r.label === `To-do for ${names.join(', ')}` && r.last, `a to-do for ${names.join(' and ')}: ${r.faces} faces at the row’s end, named “${r.label}”`, r)
        else ok(r.faces === 0 && r.label === null, 'a to-do with nobody on it: no faces', r)
      }
      ok(rows.some((r) => r.faces > 0), 'at least one row carries faces')
      ok(rows.every((r) => r.ring === 20 && r.h <= 60), 'the popover’s own 20 ring and its row height kept (779:24722)', rows.map((r) => [r.ring, r.h]))
      const faced = pop.locator('[data-testid="todo-line-faces"]').first()
      if (await faced.count()) { await faced.hover(); await p.waitForTimeout(800); ok(/,|^[A-Z]/.test(await words(p.locator('[role="tooltip"]'))), 'the names one hover away (the house Tooltip)', await words(p.locator('[role="tooltip"]'))) }
      const box = await pop.boundingBox()
      await shot(p, '3-popover-1440', { clip: { x: Math.max(0, box.x - 16), y: Math.max(0, box.y - 16), width: Math.min(1440, box.width + 32), height: Math.min(1000, box.height + 32) } })
      await c.close()
      /* a finger: the phone's to-dos sheet — the caption never runs under the faces (it takes the next line); a touch tablet's table shows no To-dos column by default */
      for (const [w, h] of [[390, 844]]) {
        const t = await ctx({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        await go(t.p, '/leads?view=table&scope=all&q=Farah', 1400)
        await t.p.locator('button[class*="taskBox"]').filter({ hasText: /Follow up on WhatsApp|Send moodboard|Prepare space/ }).first().click(); await t.p.waitForTimeout(1200)
        const m = await t.p.evaluate(() => [...document.querySelectorAll('[data-task-id]')].filter((r) => r.querySelector('[data-testid="todo-line-faces"]')).map((r) => {
          const f = r.querySelector('[data-testid="todo-line-faces"]').getBoundingClientRect(), meta = r.querySelector('[data-testid="tasks-pop-due"]')
          const runs = meta ? [...meta.querySelectorAll('*')].some((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > f.left + 0.5 && b.bottom > f.top && b.top < f.bottom }) : false
          return { runs, faces: r.querySelectorAll('[data-testid="todo-line-faces"] [class*="avatar"]').length }
        }))
        ok(m.length > 0 && m.every((r) => !r.runs && r.faces > 0), `${w} touch: the faces at the row's end, the caption clear of them`, m)
        ok(!(await t.p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)), `${w} touch: nothing runs sideways`)
        if (w === 390) await shot(t.p, '3-popover-390')
        await t.c.close()
      }
    })

    // ───────────────────────────────────────────── 4 · the Section picture width box's line ─────────────────────────────────────────────────────────
    await step('4 · the template editor’s Section picture width: across the pane, its label whole and its line', async () => {
      const { c, p } = await ctx()
      const tpl = one(`select id from quote_templates where deleted_at is null and is_default = 1 limit 1`) || one(`select id from quote_templates where deleted_at is null limit 1`)
      await go(p, `/templates/${tpl}`, 1800)
      await p.getByRole('button', { name: /Items table/ }).first().click(); await p.waitForTimeout(500)
      const pane = p.locator('[data-testid="inspector"]')
      await pane.getByRole('button', { name: 'More options' }).first().click(); await p.waitForTimeout(500)
      const box = pane.getByLabel(/Section picture width/).first()
      await box.scrollIntoViewIfNeeded(); await p.waitForTimeout(300)
      const f = await box.evaluate((inp) => {
        const field = inp.closest('[class*="inspector-module__"][class*="__field"]:not([class*="__fieldLabel"])'), pane = inp.closest('[data-testid="inspector"]')
        const label = [...field.querySelectorAll('label, [class*="label"]')].reverse().find((e) => /Section picture width/.test(e.textContent))
        const sel = [...pane.querySelectorAll('[class*="inspector-module__"][class*="__field"]:not([class*="__fieldLabel"])')].find((e) => /Section pictures/.test(e.textContent) && !/width/.test(e.textContent))
        return { text: field.innerText.replace(/\s+/g, ' '), wide: field.getAttribute('data-wide'), labelWhole: label ? label.scrollWidth <= label.clientWidth + 1 : null, w: Math.round(field.getBoundingClientRect().width), selW: sel ? Math.round(sel.getBoundingClientRect().width) : null }
      })
      ok(/Gives way on a table of many columns/.test(f.text), 'the line under the box: “Gives way on a table of many columns”', f.text)
      ok(f.wide !== null && f.w === f.selW && f.labelWhole !== false, `the box spans the pane as Section pictures above it does (${f.w}px) and its label reads whole — "Section picture width (mm)"`, f)
      const r = await box.evaluate((inp) => { const b = inp.closest('[class*="inspector-module__"][class*="__field"]:not([class*="__fieldLabel"])').getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height } })
      await shot(p, '4-width-box-1440', { clip: { x: Math.max(0, r.x - 24), y: Math.max(0, r.y - 110), width: r.width + 48, height: r.height + 160 } })
      await c.close()
    })

    // ───────────────────────────────────────────── 5 · the Hangout ghosts draw what their pages will ────────────────────────────────────────────────
    await step('5 · the Hangout ghosts land where their pages do: How it went’s line, a homeowner’s own page', async () => {
      /* pm2-s27's ghost-vs-page measure: in the held reveal every element carrying a page module's class in both, index by index after aligning the
         lists — the first screen only — and every Words sentence the ghost sets in a page class against that page's */
      const measure = async (opts, url, blocks) => {
        const c = await b.newContext(opts)
        await c.addInitScript(() => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) })
        const p = await c.newPage()
        await p.goto(BASE + url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(2400)
        const out = await p.evaluate(({ blocks }) => {
          const reveal = [...document.querySelectorAll('[class*="page-reveal-module__"]')].find((e) => [...e.classList].some((c) => /__reveal$/.test(c)))
          if (!reveal) return { none: true }
          const content = reveal.querySelector(':scope > [data-ready]'), ghost = [...reveal.children].find((e) => [...e.classList].some((c) => /__ghost$/.test(c)))
          if (!ghost || !content) return { none: true }
          const keyOf = (el) => [...el.classList].filter((c) => /-module__/.test(c) && !/^(ghost-kit|skeleton|page-reveal|tab-ghosts)-module/.test(c)).map((c) => c.replace(/-module__[A-Za-z0-9_-]{6}__/, '.'))
          const collect = (root) => { const map = new Map(); for (const el of root.querySelectorAll('*')) { const ks = keyOf(el); if (!ks.length) continue; const r = el.getBoundingClientRect(); if (!r.width && !r.height) continue; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue; for (const k of ks) { if (!blocks.some((x) => (x.endsWith('.') ? k.startsWith(x) : k === x))) continue; if (!map.has(k)) map.set(k, []); map.get(k).push([Math.round(r.left), Math.round(r.top + scrollY)]) } } return map }
          const g = collect(ghost), q = collect(content), rows = []
          for (const [k, gs] of g) {
            const ps = q.get(k); if (!ps) continue
            let best = 0, bestCost = Infinity
            for (let o = -2; o <= 2; o++) { let cost = 0, n = 0; for (let i = 0; i < gs.length && n < 4; i++) { const pp = ps[i + o]; if (!pp) continue; cost += Math.abs(pp[1] - gs[i][1]) + Math.abs(pp[0] - gs[i][0]); n++ } if (n && cost / n + Math.abs(o) * 2 < bestCost) { bestCost = cost / n + Math.abs(o) * 2; best = o } }
            for (let i = 0; i < Math.min(gs.length, 16); i++) { const a = gs[i], pp = ps[i + best]; if (!pp || a[1] > innerHeight) continue; rows.push({ k, i, dy: pp[1] - a[1], dx: pp[0] - a[0] }) }
          }
          const pageText = new Map()
          for (const el of content.querySelectorAll('*')) for (const k of keyOf(el)) { if (!pageText.has(k)) pageText.set(k, []); pageText.get(k).push(el.textContent.replace(/\s+/g, ' ').trim()) }
          const words = []
          for (const el of ghost.querySelectorAll('[class*="ghost-kit-module__"][class*="__words"]')) { const ks = keyOf(el); if (!ks.length) continue; const t = el.textContent.replace(/\s+/g, ' ').trim(); if (!ks.some((k) => (pageText.get(k) || []).includes(t))) words.push(`[${ks[0]}] “${t.slice(0, 90)}”`) }
          const col = content.querySelector('[class*="public-module__"][class*="__column"]')
          return { rows, words, column: col ? getComputedStyle(col).maxWidth : null }
        }, { blocks })
        await c.close()
        return out
      }
      const PAGE = one(`select page_token from hangout_participations where event_id = 'hge-qh-2026-marina'`)
      const HOME = one(`select token from hangout_registrations where name = 'Lim Wei Ling'`)
      const desk = { viewport: { width: 1440, height: 1024 } }, phone = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
      for (const [url, o, tag, blocks] of [
        ['/qanvast-ops/hangouts/hge-qh-2026-suntec?view=results', phone(390, 844), '390', ['hangouts.', 'card.card', 'stat-tile.']],
        ['/qanvast-ops/hangouts/hge-qh-2026-suntec?view=results', phone(320, 640), '320', ['hangouts.', 'card.card', 'stat-tile.']],
        ['/qanvast-ops/hangouts/hge-qh-2026-suntec?view=results', desk, '1440', ['hangouts.', 'card.card', 'stat-tile.']],
        [`/hangout/${PAGE}/${HOME}`, desk, '1440', ['public.', 'signing-page.top', 'designer-card.']],
        [`/hangout/${PAGE}/${HOME}`, phone(390, 844), '390', ['public.', 'signing-page.top', 'designer-card.']],
        [`/hangout/${PAGE}/${HOME}`, phone(320, 640), '320', ['public.', 'signing-page.top', 'designer-card.']],
      ]) {
        const r = await measure(o, url, blocks)
        if (r.none) { ok(false, `the ghost of ${url} at ${tag} held`); continue }
        const off = r.rows.filter((x) => Math.abs(x.dy) > 2 || Math.abs(x.dx) > 2)
        ok(off.length === 0 && r.rows.length > 3, `the ghost of ${url.replace(/\/hangout\/[^/]+\/[^/?]+/, '/hangout/<page>/<home>')} at ${tag} lands where the page does`, off.slice(0, 4).map((x) => `${x.k}#${x.i} dx${x.dx} dy${x.dy}`).join(' · ') || `${r.rows.length} measured`)
        ok(r.words.length === 0, `…its words are the page’s at ${tag}`, r.words.slice(0, 3).join(' · '))
        if (/^\/hangout\//.test(url) && tag === '1440') ok(r.column === '720px', 'the homeowner’s page stands in its 720 column whatever the stylesheets’ order', r.column)
      }
      /* the seeds carry no more than the page shows: the own page's layout reads the booking's own records only (a stranger's token pair reads nothing) */
      const { c, p } = await ctx()
      await go(p, `/hangout/${PAGE}/x${HOME.slice(1)}`, 900)
      ok(await p.locator('[data-testid="hangout-own"]').count() === 0, 'a wrong booking token opens no one’s page (and seeds no ghost)')
      await c.close()
    })

    // ───────────────────────────────────────────── 6 · repair R80 in days, on a scratch copy ────────────────────────────────────────────────────────
    await step('6 · repair R80: “7 days more”, the stored row and its emails rewritten, a second run a no-op — on a scratch copy', async () => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r6f-')), copy = path.join(tmp, 'repair.db')
      try {
        sqlOn(DB, `.backup '${copy}'`)
        /* (the sales demo 2026-12-01, a deliberate change) the probe's own seeds (an expired quote, a milestone ending tomorrow) are taken out of the copy: the repair's checks — no quote past its validity — read the demo as it is */
        sqlOn(copy, `update quotes set valid_until = ${valid0 === '' ? 'null' : Number(valid0)} where id = '${EXPIRING}'`)
        if (MS_SOON) sqlOn(copy, `update project_milestones set end_date = ${Number(ms0)} where id = '${MS_SOON}'`)
        const before = sqlOn(copy, `select count(*) from notifications where kind = 'schedule_ask'`)
        const repair = () => execSync(`npx tsx scripts/repair-demo-data.ts`, { cwd: REPO, env: { ...process.env, DATABASE_URL: `file:${copy}` }, maxBuffer: 64 * 1024 * 1024, timeout: 300_000 }).toString()
        const out1 = repair()
        const rows = sqlOn(copy, `select title from notifications where kind = 'schedule_ask'`).split('\n').filter(Boolean)
        const mails = sqlOn(copy, `select subject || ' ' || replace(body, char(10), ' ') from notification_outbox where event = 'schedule_ask'`).split('\n').filter(Boolean)
        ok(rows.length > 0 && rows.length === Number(before) && rows.every((t) => t === 'Michelle asks for 7 days more on Carpentry fabrication'), `the ask's bell rows: "Michelle asks for 7 days more on Carpentry fabrication" (${rows.length})`, rows)
        ok(mails.length > 0 && mails.every((m) => /asks for 7 days more on/.test(m) && !/week/.test(m)), `…and the emails sent from them (${mails.length})`, mails.map((m) => m.slice(0, 80)))
        ok(Number(sqlOn(copy, `select count(*) from notifications where title like '%1 week more%' or body like '%1 week more%'`)) === 0 && Number(sqlOn(copy, `select count(*) from notification_outbox where subject like '%1 week more%' or body like '%1 week more%'`)) === 0, 'no stored row says “1 week more”')
        ok(/all checks pass/.test(out1), 'the repair’s own checks pass')
        const snap = sqlOn(copy, `select group_concat(id || ':' || title, '|') from (select id, title from notifications where kind = 'schedule_ask' order by id)`) + sqlOn(copy, `select group_concat(id || ':' || subject || ':' || length(body), '|') from (select * from notification_outbox where event = 'schedule_ask' order by id)`)
        const out2 = repair()
        const r80 = (out2.split('\n').findIndex((l) => /^R80 /.test(l)))
        ok(r80 >= 0 && /^\s*0 change\(s\)/.test(out2.split('\n')[r80 + 1] ?? ''), 'a second run: R80 changes nothing', out2.split('\n')[r80 + 1])
        ok(snap === sqlOn(copy, `select group_concat(id || ':' || title, '|') from (select id, title from notifications where kind = 'schedule_ask' order by id)`) + sqlOn(copy, `select group_concat(id || ':' || subject || ':' || length(body), '|') from (select * from notification_outbox where event = 'schedule_ask' order by id)`), '…and the rows are as the first run left them')
        const src = fs.readFileSync(path.join(REPO, 'scripts/repair-demo-data.ts'), 'utf8')
        ok(!/args: \[[^\]]*'[^']*\b1 week more\b/.test(src), 'R80 writes no “1 week more” any more (the words only in the rule that rewrites them)')
      } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
    })
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', String(e).slice(0, 400))
  } finally {
    as(you0)
    sql(`update quotes set valid_until = ${valid0 === '' ? 'null' : Number(valid0)} where id = '${EXPIRING}'`)
    if (MS_SOON) sql(`update project_milestones set end_date = ${Number(ms0)} where id = '${MS_SOON}'`)
    ok(sql(`select stage, count(*) from leads group by stage order by stage`) === stages0 && Number(one(`select count(*) from stage_logs`)) === logs0 && one(`select id from members where is_you = 1`) === you0, 'the database as found (stages, stage logs, who is signed in)')
    await b.close()
    console.log(`\n${pass} ok · ${fail} fail`)
    process.exit(fail ? 1 : 0)
  }
})()
