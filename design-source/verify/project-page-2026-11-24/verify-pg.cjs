// The project page (2026-11-24) — lane PG of round 9, Vicky: "go with your recommendations and build it" on the IA review of the project page
// (the Urban Home report, tab "11 · Project page review"): the frame and its structure.
//  P1   no Overview: /projects/<id> lands on Schedule for an Owner (Dane) and a Designer (Germaine), on Payments for Accounting (Priya Tan), its
//       query kept (?edit=1 opens Edit details on the landing tab)
//  P2-4 five tabs in one order — Schedule · Client · Design · Payments · Files — and Schedule's three views Timeline · To-dos · Compliance
//  P5   the client's number with Copy and WhatsApp after the header's chips; Client details' popup (the info column, Scope in Other info, no
//       Project info, Edit details in its foot)
//  P6   Notes & logs · n (n = the notes + logs the popup lists, against the DB): search, the kind chips, a note opening in place with its back
//       arrow, New ▾ in the foot writes a note there; a contact log being written asks the leave guard before the popup closes
//  P7   Activity: "Show: All ▾", the feed by day, Show older in the foot
//       the three popups: one at a time, Esc and a press outside close them, the button lit while open; /notes and /activity open their popup
//  P8   the project's Create strip writes a short word under each glyph (To-do · Note · Log · Meeting · Update · VO · Visualizer · 3D)
//  P9   a tab's count says what it counts on a pointer ("n need(s) your attention")
//  P12  the page ⋮ in captioned groups Project · Client · Money, then Complete handover · Delete; no signed quote / contract rows
//  Settings › Menu: the project rows Schedule (always) · To-dos (its view) · Client · Design · Payments · Files; no Overview; "A project opens on"
//       offers the five tabs
//  P18  with Urban Home's ticks (tasks · client · design off for Designers) Germaine sees Schedule · Payments · Files, no To-dos view
//  390: the ⋮'s own group opens the popups as sheets; 1024 touch: the buttons and anchored popups; the loader and the reveal draw the same ghost.
// (the standard page 2026-11-25, a deliberate change) Schedule first is now a studio setting (Settings › Menu › A project's page) — the demo is
// OpenMaison's standard page again. This probe tests Schedule first, so it puts its DB copy on it (the `menu` row, put back at the end) and reads
// today's additions there: SIX tabs Schedule · Payments · Files · Design · Client · Notes & logs; the Schedule ONE view (To-dos and Compliance in
// its modal, `?todos=`); no popup buttons on the tab row — Client details is the header's client name, Activity a row of the header's ⋮, Notes &
// logs a tab (P6 is read on the tab: its search, chips, New note ▾, a note that saves itself; the popup's leave guard went with the popup).
// Run against `next start` on a scratch DB — never local.db. What it writes is put back from a copy taken at the start.
// Usage: NODE_PATH=<worktree>/node_modules node verify-pg.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-pg.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
/* (the studio knobs 2026-11-27, a deliberate change) the To-dos column beside the Schedule (REG-5680) is — a studio's knob now, unset on OpenMaison's standard
   (lib/studios/knobs.ts). This probe tests the studio's behaviour, so it sets the knob on its scratch studio and puts the `knobs` row back as found. */
const KNOBS0 = sql(`select value from settings where key = 'knobs'`)
sql(`insert into settings (key, value, updated_at) values ('knobs', '${JSON.stringify({ ...(KNOBS0 ? JSON.parse(KNOBS0) : {}), 'projects.schedule_todos': 'beside' })}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
process.on('exit', () => { try { if (KNOBS0) sql(`update settings set value = '${KNOBS0}' where key = 'knobs'`); else sql(`delete from settings where key = 'knobs'`) } catch { /* the scratch DB is gone */ } })
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

const P = 'a3f655a3-c603-42b0-af12-2767a0500138'   // HDB 5-Room — Benjamin Han
const LEAD = one(`select lead_id from projects where id = '${P}'`)
const PHONE = one(`select phone from leads where id = '${LEAD}'`).replace(/\D/g, '').slice(-8)
const TABLES = ['lead_notes', 'note_attachments', 'lead_events', 'notifications', 'notification_outbox', 'lead_tasks', 'settings']
const BACKUP = DB.replace(/\.db$/, '') + `.pg-${process.pid}.bak`
const you0 = one(`select id from members where is_you = 1`)
fs.copyFileSync(DB, BACKUP)
function putBack() {
  const stmts = ['PRAGMA foreign_keys = OFF;', `ATTACH '${BACKUP}' AS b;`, 'BEGIN;', ...TABLES.flatMap((t) => [`DELETE FROM main.${t};`, `INSERT INTO main.${t} SELECT * FROM b.${t};`]), `UPDATE members SET is_you = (id = '${you0}');`, 'COMMIT;', 'DETACH b;']
  const f = path.join(path.dirname(DB), `pg-${process.pid}.sql`)
  fs.writeFileSync(f, stmts.join('\n'))
  execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`)
  fs.unlinkSync(f); fs.unlinkSync(BACKUP)
}
const sig = () => sql(`select count(*) from lead_notes`) + '|' + sql(`select count(*) from lead_tasks`) + '|' + sql(`select coalesce(value, '') from settings where key = 'menu'`)
const sig0 = sig()
/* (the standard page 2026-11-25, a deliberate change) Schedule first on this copy — taken after the backup, so putBack's settings table takes it off */
sql(`insert into settings (key, value, updated_at) values ('menu', '{"projectPage":"schedule","listsOpenOn":"all"}', strftime('%s','now')) on conflict(key) do update set value = json_set(value, '$.projectPage', 'schedule', '$.listsOpenOn', 'all')`)
/* the strip's tab names, its count left off (the house Tabs) */
const tabNames = (pg) => pg.$$eval('[aria-label="Project sections"] [role="tab"]', (els) => els.map((e) => (e.childNodes[0]?.textContent ?? e.textContent).replace(/\d+$/, '').replace(/\s+/g, ' ').trim()))
const STRIP = '[aria-label="Project sections"]'
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
/* the notes and logs the popup lists: the lead's notes + the Contacted / Met steps' logs (lib/leads/notes.ts) — the count the button wears */
const notesCount = () => {
  const own = Number(one(`select count(*) from lead_notes where lead_id = '${LEAD}'`))
  const ids = new Set(sql(`select id from lead_notes where lead_id = '${LEAD}'`).split('\n').filter(Boolean))
  const logs = (to, field) => { const raw = one(`select payload from stage_logs where lead_id = '${LEAD}' and to_stage = '${to}' and payload like '%"${field}"%' order by created_at desc limit 1`); try { return (JSON.parse(raw)[field] ?? []) } catch { return [] } }
  const contacted = logs('Contacted', 'logs').filter((l) => !(l.noteId && ids.has(l.noteId))).length
  const met = logs('Met', 'meetings').filter((m) => m.where || m.when).length
  return own + contacted + met
}

;(async () => {
  const browser = await chromium.launch()
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await desk.newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push(`${new URL(page.url()).pathname}${new URL(page.url()).search}: ${String(e).slice(0, 160)}`))
  try {
    await step('P1 · no Overview — /projects/<id> opens the role’s tab', async () => {
      as('dane'); await go(page, `/projects/${P}`)
      ok(new URL(page.url()).pathname === `/projects/${P}/schedule`, 'Dane (Owner) lands on Schedule', page.url())
      ok(!(await page.getByRole('tab', { name: /^Overview/ }).count()), 'no Overview tab')
      as('germaine'); await go(page, `/projects/${P}`)
      ok(new URL(page.url()).pathname === `/projects/${P}/schedule`, 'Germaine (Designer) lands on Schedule', page.url())
      as('priya'); await go(page, `/projects/${P}`)
      ok(new URL(page.url()).pathname === `/projects/${P}/money`, 'Priya Tan (Accounting) lands on Payments', page.url())
      as('dane'); await go(page, `/projects/${P}?edit=1`, 2000)
      ok(new URL(page.url()).pathname === `/projects/${P}/schedule`, '?edit=1 lands on Schedule')
      ok(await page.getByRole('dialog').filter({ hasText: /Edit details|Edit lead|Save/ }).first().isVisible().catch(() => false), '…and opens Edit details there')
      await page.keyboard.press('Escape'); await settle(page, 500)
    })

    await step('P2 · P3 · P4 · six tabs in one order, the Schedule one view, To-dos and Compliance in its modal (the standard page 2026-11-25, a deliberate change)', async () => {
      as('dane'); await go(page, `/projects/${P}/schedule`)
      const tabs = await tabNames(page)
      ok(JSON.stringify(tabs) === JSON.stringify(['Schedule', 'Payments', 'Files', 'Design', 'Client', 'Notes & logs']), 'Schedule · Payments · Files · Design · Client · Notes & logs (the standard page 2026-11-25, a deliberate change)', JSON.stringify(tabs))
      ok(!(await page.locator('[data-testid="project-view-chips"]').count()), 'the Schedule is one view — no Timeline · To-dos · Compliance switch (the standard page 2026-11-25, a deliberate change)')
      ok(await page.locator(`${STRIP} [role="tab"][aria-selected="true"]`).innerText().then((t) => t.startsWith('Schedule')), 'Schedule is lit')
      await shot(page, 'pg-01-schedule-1440')
      await go(page, `/projects/${P}/tasks`)
      const u1 = new URL(page.url())
      ok(u1.pathname === `/projects/${P}/schedule` && u1.searchParams.get('todos') === '1', '/tasks lands on the Schedule with ?todos=1 (the standard page 2026-11-25, a deliberate change)', page.url())
      ok(await until(() => page.locator('[data-testid="todos-modal"]').getAttribute('data-view').catch(() => null), (v) => v === 'tasks') === 'tasks', '…the To-dos modal open on its To-dos (the standard page 2026-11-25, a deliberate change)')
      ok(await page.locator(`${STRIP} [role="tab"][aria-selected="true"]`).innerText().then((t) => t.startsWith('Schedule')), '…Schedule lit under it')
      await shot(page, 'pg-02-todos-1440')
      await go(page, `/projects/${P}/compliance`)
      ok(new URL(page.url()).searchParams.get('todos') === 'compliance' && await until(() => page.locator('[data-testid="todos-modal"]').getAttribute('data-view').catch(() => null), (v) => v === 'compliance') === 'compliance', '/compliance opens the modal on Compliance (the standard page 2026-11-25, a deliberate change)', page.url())
      await go(page, `/projects/${P}/files`)
      ok(!(await page.locator('[data-testid="project-view-chips"]').count()), 'Files has no view switch')
      ok(await page.locator(`${STRIP} [role="tab"][aria-selected="true"]`).innerText().then((t) => t.trim().startsWith('Files')), 'Files is lit')
    })

    await step('P9 · a count says what it counts', async () => {
      await go(page, `/projects/${P}/schedule`)
      const counted = page.locator(`${STRIP} [role="tab"]`).filter({ has: page.locator('[data-testid="tab-count"]') }).first()   // (the standard page 2026-11-25, a deliberate change) the house strip — the tab row went
      ok(await counted.count(), 'a tab wears a count')
      const n = Number((await counted.locator('[data-testid="tab-count"]').innerText()).trim())
      await counted.hover(); await page.waitForTimeout(600)
      const tip = await words(page.locator('[role="tooltip"]'))
      ok(new RegExp(`^${n} needs? your attention`).test(tip), `its tooltip: "${n} need(s) your attention"`, tip)
      await shot(page, 'pg-03-count-tip')
      await page.mouse.move(5, 500)
    })

    await step('P5 · the header’s phone, Copy and WhatsApp', async () => {
      const head = page.locator('[data-testid="project-head-phone"]')
      ok(await head.isVisible(), 'the client’s number after the chips')
      ok((await head.innerText()).replace(/\D/g, '') === PHONE, 'it is the client’s number', await head.innerText())
      ok(await head.getByRole('button', { name: 'Copy phone number' }).count() === 1, 'Copy')
      ok(await head.getByRole('button', { name: 'Open WhatsApp' }).count() === 1, 'WhatsApp')
      const [popup] = await Promise.all([page.waitForEvent('popup', { timeout: 5000 }).catch(() => null), head.getByRole('button', { name: 'Open WhatsApp' }).click()])
      ok(!!popup && /(wa\.me\/65|api\.whatsapp\.com\/send\/\?phone=65)/.test(popup.url()), 'WhatsApp opens wa.me on the press', popup?.url())
      if (popup) await popup.close()
    })

    await step('P5 · P7 · Client details from the client’s name, Activity from the ⋮ — no buttons on the tab row (the standard page 2026-11-25, a deliberate change)', async () => {
      await go(page, `/projects/${P}/schedule`)
      ok(!(await page.locator('[data-testid="project-tab-row"], [data-testid="panel-client"], [data-testid="panel-notes"], [data-testid="panel-activity"]').count()), 'no popup buttons on the tab row — the house strip alone (the standard page 2026-11-25, a deliberate change)')
      const n = notesCount()
      const notesTab = page.locator(`${STRIP} [role="tab"]`).filter({ hasText: /^Notes & logs/ })
      ok(await notesTab.count() === 1 && !/\d/.test(await words(notesTab)), `Notes & logs is a tab and carries no record count (the DB’s ${n} are its list’s) (the standard page 2026-11-25, a deliberate change)`, await words(notesTab))
      // Client details — the client's name in the title
      const door = page.locator('h1 [data-testid="project-client-door"]')
      ok(await door.isVisible() && (await door.innerText()) === 'Benjamin Han', 'the client’s name in the title is the door (the standard page 2026-11-25, a deliberate change)', await door.innerText().catch(() => ''))
      await door.click(); await settle(page, 500)
      const client = page.locator('[data-testid="client-details-popup"]')
      ok(await client.isVisible(), 'Client details opens')
      ok(await door.getAttribute('aria-expanded') === 'true', '…the name lit while it is open (the standard page 2026-11-25, a deliberate change)')
      const cb = await client.boundingBox(), bb = await door.boundingBox()
      ok(cb && bb && Math.abs(cb.width - 400) <= 1 && cb.y >= bb.y + bb.height - 1, 'a 400 popup under the name (the standard page 2026-11-25, a deliberate change)', JSON.stringify(cb))
      ok(await client.getByText('Members').first().isVisible() && await client.getByText('Property info').first().isVisible() && await client.getByText('Other info').first().isVisible(), 'Members · Property info · Other info')
      ok(!(await client.getByText('Project info').count()), 'no Project info (its rows live elsewhere)')
      ok(await client.locator('[data-testid="info-project-scope"]').count() === 1, 'Scope in Other info')
      ok(await client.getByRole('button', { name: 'Edit details' }).isVisible(), 'Edit details in its foot')
      await shot(page, 'pg-04-client-details')
      // one at a time — Activity, a row of the header's ⋮
      await page.locator('header').getByRole('button', { name: 'More options' }).click(); await settle(page, 400)
      await page.getByTestId('menu-panel-activity').click(); await settle(page, 1200)
      ok(!(await client.isVisible()) && await page.locator('[data-testid="activity-popup"]').isVisible(), 'one at a time — Activity (the ⋮’s row) replaces Client details (the standard page 2026-11-25, a deliberate change)')
      const act = page.locator('[data-testid="activity-popup"]')
      ok((await words(act.locator('[data-testid="activity-chips"]'))).startsWith('Show: All'), '“Show: All ▾”')
      ok(await until(() => act.locator('[data-testid="activity-row"]').count(), (c) => c > 0) > 0, 'the project’s feed, by day')
      await shot(page, 'pg-05-activity')
      await page.keyboard.press('Escape'); await settle(page, 500)
      ok(!(await act.isVisible()), 'Esc closes it')
      await door.click(); await settle(page, 500)
      await page.mouse.click(700, 900); await settle(page, 500)
      ok(!(await client.isVisible()), 'a press outside closes Client details')
    })

    await step('P6 · Notes & logs — a tab: its search, the kind chips, New note ▾, a note that saves itself (the standard page 2026-11-25, a deliberate change: the popup went, Notes & logs is a tab again)', async () => {
      await go(page, `/projects/${P}/notes`, 1800)
      const n = notesCount()
      ok(await page.locator(`${STRIP} [role="tab"][aria-selected="true"]`).innerText().then((t) => t.trim().startsWith('Notes & logs')), 'Notes & logs is lit')
      ok(await page.locator('[aria-label="Search notes"]').count() > 0, 'its search')
      ok(JSON.stringify((await page.locator('[role="radiogroup"][aria-label="Filter notes"] [role="radio"]').allInnerTexts()).map((t) => t.split('\n').pop().trim())) === JSON.stringify(['All', 'Notes', 'Contact log', 'Meeting log']), 'the kind chips All · Notes · Contact log · Meeting log (the Projects polish 2026-11-26, a deliberate change: a chip for every kind the list holds)')
      ok(await page.getByRole('button', { name: 'New note' }).isVisible(), 'New note ▾ on the tab’s bar')
      ok(await until(() => page.locator('[data-testid="note-item"]').count(), (c) => c >= n) === n, `the tab lists the notes and logs the DB holds (${n})`)
      await shot(page, 'pg-06-notes')
      const before = Number(one(`select count(*) from lead_notes where lead_id = '${LEAD}'`))
      await page.getByRole('button', { name: 'New note' }).click(); await settle(page, 300)
      await page.getByRole('menuitem', { name: /^Note$/ }).click(); await settle(page, 600)
      await page.locator('input[aria-label="Title"]').fill('Probe note — kitchen handle finish')
      await page.locator('[role="textbox"][aria-label="Note"]').click(); await page.keyboard.type('Brushed brass, per Benjamin.')   // the editor's body, not the Create strip's Note
      const after = await until(() => Number(one(`select count(*) from lead_notes where lead_id = '${LEAD}'`)), (c) => c > before, 8000)
      ok(after === before + 1, 'the note saves itself on the tab')
      ok(await until(() => page.locator('[data-testid="note-item"]').filter({ hasText: 'Probe note — kitchen handle finish' }).count(), (c) => c > 0) > 0, 'it is listed beside its editor')
      await shot(page, 'pg-07-note-written')
      // a contact log being written: its own pane with Cancel · Save; Cancel leaves nothing saved
      await page.getByRole('button', { name: 'New note' }).click(); await settle(page, 300)
      await page.getByRole('menuitem', { name: /^Contact log$/ }).click(); await settle(page, 600)
      ok(await page.getByText('Contact log', { exact: true }).last().isVisible(), 'New note ▾ › Contact log opens the log under its kind header')
      await page.locator('button, [role="radio"]').filter({ hasText: /^\s*Call\s*$/ }).first().click().catch(() => {})
      await shot(page, 'pg-08-contact-log')
      await page.getByRole('button', { name: 'Cancel', exact: true }).last().click(); await settle(page, 600)
      ok(Number(one(`select count(*) from lead_notes where lead_id = '${LEAD}'`)) === before + 1, 'Cancel leaves the log unsaved — nothing else written')
    })

    await step('P6 · P7 · /notes is the tab; ?panel=notes lands there; /activity opens its popup on the Schedule (the standard page 2026-11-25, a deliberate change)', async () => {
      await go(page, `/projects/${P}/notes`, 2000)
      ok(new URL(page.url()).pathname === `/projects/${P}/notes`, '/notes renders the Notes & logs tab (the standard page 2026-11-25, a deliberate change)', page.url())
      await go(page, `/projects/${P}/schedule?panel=notes`, 2000)
      ok(new URL(page.url()).pathname === `/projects/${P}/notes`, '?panel=notes lands on the tab (the standard page 2026-11-25, a deliberate change)', page.url())
      await go(page, `/projects/${P}/activity`, 2000)
      ok(new URL(page.url()).pathname === `/projects/${P}/schedule` && await until(() => page.locator('[data-testid="activity-popup"]').isVisible(), (v) => v), '/activity lands on Schedule with Activity open')
      ok(!new URL(page.url()).searchParams.get('panel'), 'the address keeps no ?panel=', page.url())
    })

    await step('no page errors on the desk (a popup the address opens is drawn after hydration)', async () => {
      ok(errs.length === 0, 'no page errors', errs.join(' | '))
    })

    await step('P8 · the Create strip’s short words', async () => {
      /* (the standard page 2026-11-25, a deliberate change) REG-6497: on the Schedule, while its Open to-dos card is drawn, the strip's To-do steps back (the
         card's "+ New to-do" is the one way) — the eight words read on another tab, the Schedule's seven */
      await go(page, `/projects/${P}/schedule`)
      const ws = (await page.locator('aside[data-set="project"] [data-word]').allInnerTexts()).map((t) => t.split('\n').pop().trim())
      ok(JSON.stringify(ws) === JSON.stringify(['Note', 'Log', 'Meeting', 'Update', 'VO', 'Visualizer', '3D']) && await page.locator('[data-testid="schedule-todos-new"]').count() === 1, 'the Schedule: no To-do in the strip — the card’s “+ New to-do” is the one way (the standard page 2026-11-25, a deliberate change)', JSON.stringify(ws))
      await go(page, `/projects/${P}/files`)
      const w = (await page.locator('aside[data-set="project"] [data-word]').allInnerTexts()).map((t) => t.split('\n').pop().trim())
      ok(JSON.stringify(w) === JSON.stringify(['To-do', 'Note', 'Log', 'Meeting', 'Update', 'VO', 'Visualizer', '3D']), 'To-do · Note · Log · Meeting · Update · VO · Visualizer · 3D', JSON.stringify(w))
      const strip = await page.locator('aside[data-set="project"]').boundingBox()
      ok(strip && Math.round(strip.width) === 72, 'the strip keeps its 72', strip?.width)
      await shot(page, 'pg-09-strip', { clip: { x: 1340, y: 120, width: 100, height: 760 } })
    })

    await step('P12 · the page ⋮ in groups', async () => {
      await go(page, `/projects/${P}/schedule`)
      await page.locator('header').getByRole('button', { name: 'More options' }).click(); await settle(page, 400)
      const menu = page.locator('[role="menu"]').last()
      const caps = (await menu.locator('[data-menu-label]').allInnerTexts()).map((t) => t.trim().toLowerCase())
      ok(JSON.stringify(caps) === JSON.stringify(['project', 'client', 'money']), 'Project · Client · Money', JSON.stringify(caps))
      const rows = (await menu.locator('[role="menuitem"]').allInnerTexts()).map((t) => t.split('\n')[0].trim())
      ok(JSON.stringify(rows) === JSON.stringify(['Edit details', 'Duplicate project', 'Copy link', 'Activity', 'Client portal', `See it as ${one(`select l.name from leads l join projects p on p.lead_id = l.id where p.id = '${P}'`)}`, 'Open the lead’s record', 'Commission', 'Project rules', 'Complete handover', 'Delete']), 'the rows in order — Activity the Project group’s last (the standard page 2026-11-25, a deliberate change); Project settings its own block before the ending (One Settings 2026-11-27, a deliberate change — REG-7152), reading "Project rules" (Studio menu 2026-11-28, a deliberate change — REG-7197); the client is named in full (the sales demo 2026-12-01, a deliberate change — `greetName`)', JSON.stringify(rows))
      ok(!rows.some((r) => /signed quote|contract/i.test(r)), 'no Open the signed quote / Open the contract')
      ok(!(await menu.getByText('Its quotes and contracts').count()), 'no “Its quotes and contracts”')
      await shot(page, 'pg-10-kebab')
      await page.keyboard.press('Escape')
    })

    await step('Settings › Menu — the project’s rows and where it opens', async () => {
      await go(page, '/settings?section=menu', 1800)
      const ids = await page.locator('[data-testid="menu-tabs-project"] [data-testid^="menu-tab-project-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))
      ok(JSON.stringify(ids) === JSON.stringify(['menu-tab-project-schedule', 'menu-tab-project-tasks', 'menu-tab-project-money', 'menu-tab-project-files', 'menu-tab-project-design', 'menu-tab-project-client', 'menu-tab-project-notes']), 'Schedule · To-dos · Payments · Files · Design · Client · Notes & logs (the standard page 2026-11-25, a deliberate change)', JSON.stringify(ids))
      ok(await page.locator('[data-testid="menu-tab-project-tasks"][data-view]').count() === 1, 'To-dos set in under the Schedule (its card and modal)')
      ok(!(await page.locator('[data-testid="menu-tab-project-schedule"] input[type="checkbox"]').count()), 'Schedule is always there (no ticks)')
      ok(!(await page.locator('[data-testid="menu-tab-project-overview"]').count()), 'no Overview row for a project')
      const cell = page.locator('[data-testid="menu-home-Designer"] [data-label="A project opens on"]')
      ok((await cell.innerText()).includes('Schedule'), 'Designers’ projects open on Schedule by default', await cell.innerText())
      await cell.locator('button, [role="button"], input').first().click(); await settle(page, 400)
      const opts = (await page.locator('[role="listbox"] [role="option"]').allInnerTexts()).map((t) => t.trim())
      ok(JSON.stringify(opts) === JSON.stringify(['Schedule', 'Payments', 'Files', 'Design', 'Client', 'Notes & logs']), 'the choices: Schedule · Payments · Files · Design · Client · Notes & logs (the standard page 2026-11-25, a deliberate change)', JSON.stringify(opts))
      await page.keyboard.press('Escape')
      await shot(page, 'pg-11-settings-menu', { fullPage: true })
    })

    await step('P18 · Urban Home’s ticks — a Designer gets Schedule · Payments · Files', async () => {
      const menu0 = one(`select value from settings where key = 'menu'`)
      const cfg = menu0 ? JSON.parse(menu0) : {}
      cfg.tabs = { lead: cfg.tabs?.lead ?? {}, project: { tasks: { Designer: false }, client: { Designer: false }, design: { Designer: false } } }
      const v = JSON.stringify(cfg).replace(/'/g, "''")
      sql(menu0 ? `update settings set value = '${v}' where key = 'menu'` : `insert into settings (key, value, updated_at) values ('menu', '${v}', strftime('%s','now'))`)
      as('germaine'); await go(page, `/projects/${P}`)
      ok(new URL(page.url()).pathname === `/projects/${P}/schedule`, 'Germaine lands on Schedule')
      const tabs = await tabNames(page)
      ok(JSON.stringify(tabs) === JSON.stringify(['Schedule', 'Payments', 'Files', 'Notes & logs']), 'Schedule · Payments · Files · Notes & logs (the standard page 2026-11-25, a deliberate change: Notes & logs a tab of its own tick)', JSON.stringify(tabs))
      ok(await page.locator('[data-testid="schedule-todos"]').count() === 1 && !(await page.locator('[data-testid="schedule-todos-expand"]').count()), 'no To-dos for her: the Open to-dos card stays (its doors open the To-dos place, REG-6103) with no open_in_full — the modal is closed to her (the standard page 2026-11-25, a deliberate change)')
      ok(await page.locator('h1 [data-testid="project-client-door"]').isVisible(), 'the client’s name still opens Client details (the standard page 2026-11-25, a deliberate change)')
      await shot(page, 'pg-12-uh-designer')
      as('dane')
      if (menu0) sql(`update settings set value = '${menu0.replace(/'/g, "''")}' where key = 'menu'`); else sql(`delete from settings where key = 'menu'`)
    })

    await step('the loader and the reveal draw the same ghost (Schedule, and a project’s own address)', async () => {
      for (const [name, url] of [['schedule', `/projects/${P}/schedule`], ['address', `/projects/${P}`]]) {
        const full = BASE + url
        const ca = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' }); const pa = await ca.newPage()
        await pa.route((u) => u.href === full, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
        await pa.goto(full, { waitUntil: 'load' }).catch(() => {}); await pa.waitForTimeout(900)
        const read = (p) => p.evaluate(() => {
          const g = document.querySelector('[aria-label="Loading project"]'); if (!g) return null
          /* (the standard page 2026-11-25, a deliberate change) the house strip's ghost alone — no tab row, no popup buttons */
          const strip = g.querySelector('[class*="__tabs"]')
          return { tabs: strip ? strip.querySelectorAll('[class*="bone"]').length : -1, tools: g.querySelectorAll('[class*="ghostPanelBtn"]').length, phone: !!g.querySelector('[class*="headPhone"]'), views: !!g.querySelector('[class*="viewsRow"]') }
        })
        const a = await read(pa); await shot(pa, `pg-13-ghost-${name}-loader`); await ca.close()
        const cb = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
        await cb.addInitScript(() => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) })
        const pb = await cb.newPage(); await pb.goto(full, { waitUntil: 'load' }).catch(() => {}); await pb.waitForTimeout(1600)
        const b = await read(pb); await shot(pb, `pg-13-ghost-${name}-reveal`); await cb.close()
        ok(a && a.tabs === 6 && a.tools === 0 && a.phone && !a.views, `${name}: the loader draws six tabs, no popup buttons, the phone, and no row above the Schedule — Contractors is in its toolbar (Vicky 2026-11-25, REG-6512, a deliberate change)`, JSON.stringify(a))
        ok(b && JSON.stringify(a) === JSON.stringify(b), `${name}: the reveal draws the same`, JSON.stringify(b))
      }
    })

    await step('1280 · no sideways scroll; 1024 touch — the buttons and anchored popups', async () => {
      await page.setViewportSize({ width: 1280, height: 900 }); await go(page, `/projects/${P}/schedule`)
      ok(!(await sideways(page)), 'no sideways scroll at 1280')
      ok(await page.locator('h1 [data-testid="project-client-door"]').isVisible(), 'the client’s name, the door, at 1280 (the standard page 2026-11-25, a deliberate change)')
      await shot(page, 'pg-14-1280')
      const tab = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
      const t = await tab.newPage(); await go(t, `/projects/${P}/schedule`)
      ok(await t.locator('h1 [data-testid="project-client-door"]').isVisible(), 'the client’s name at 1024 sideways (the standard page 2026-11-25, a deliberate change)')
      ok(!(await sideways(t)), 'no sideways scroll at 1024')
      await t.locator('h1 [data-testid="project-client-door"]').tap(); await settle(t, 600)   // (the standard page 2026-11-25, a deliberate change)
      const pop = t.locator('[data-testid="client-details-popup"]')
      ok(await pop.isVisible() && (await pop.getAttribute('aria-modal')) !== 'true', 'an anchored popup, as at a desk')
      await shot(t, 'pg-15-1024-touch')
      await t.locator('[data-testid="client-details-popup"]').getByRole('button', { name: 'Close' }).tap(); await settle(t, 400)
      /* P9 under a finger: a tap on a tab's count says what it counts, and stays on the page */
      const before = t.url()
      const count = t.locator(`${STRIP} [data-testid="tab-count"]`).first()   // (the standard page 2026-11-25, a deliberate change) the house strip
      /* (r19 2026-12-03, a deliberate change — lane A: a tap on a tab's count opens the tab; a LONG press says what it counts and stays) */
      const cdp = await tab.newCDPSession(t), cb2 = await count.boundingBox(), at = { x: cb2.x + cb2.width / 2, y: cb2.y + cb2.height / 2 }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await t.waitForTimeout(800)
      const said = await words(t.locator('[role="tooltip"]'))
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await t.waitForTimeout(600)
      ok(/needs? your attention/.test(said) && t.url() === before, 'a long press on a count says what it counts, and stays (r19 2026-12-03, a deliberate change)', said)
      await tab.close()
      const up = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const u = await up.newPage(); await go(u, `/projects/${P}/schedule`)
      ok(!(await sideways(u)), 'no sideways scroll at 768 upright')
      ok(await u.locator('h1 [data-testid="project-client-door"]').isVisible(), 'the client’s name at 768 upright (the standard page 2026-11-25, a deliberate change)')
      await shot(u, 'pg-16-768-touch')
      await up.close()
    })

    await step('390 — the ⋮’s rows open the popups as sheets (the standard page 2026-11-25, a deliberate change: Client details and Activity; Notes & logs a tab)', async () => {
      const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const m = await ph.newPage(); await go(m, `/projects/${P}/schedule`)
      ok(!(await m.locator('[data-testid="panel-client"], [data-testid="panel-notes"], [data-testid="panel-activity"]').count()), 'no popup buttons on the tab row (the standard page 2026-11-25, a deliberate change)')
      ok(!(await sideways(m)), 'no sideways scroll at 390')
      await m.locator('header').getByRole('button', { name: 'More options' }).tap(); await settle(m, 500)
      ok(await m.getByTestId('menu-panel-client').isVisible() && await m.getByTestId('menu-panel-activity').isVisible() && !(await m.getByTestId('menu-panel-notes').count()), 'Client details · Activity in ⋮ — Notes & logs is a tab (the standard page 2026-11-25, a deliberate change)')
      await shot(m, 'pg-17-390-kebab')
      await m.getByTestId('menu-panel-client').tap(); await settle(m, 800)
      const sheet = m.locator('[role="dialog"][aria-modal="true"]').filter({ has: m.locator('[data-testid="client-details-popup"]') })
      ok(await sheet.isVisible(), 'Client details as a bottom sheet')
      await shot(m, 'pg-18-390-client')
      await ph.close()
      const narrow = await browser.newContext({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true })
      const n = await narrow.newPage(); await go(n, `/projects/${P}/schedule`)
      ok(!(await sideways(n)), 'no sideways scroll at 320')
      await narrow.close()
    })
  } finally {
    await browser.close()
    putBack()
    const s1 = sig()
    ok(s1 === sig0, 'the DB is as found', `${sig0} → ${s1}`)
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
