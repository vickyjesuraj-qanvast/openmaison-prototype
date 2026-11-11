// Cut 9 · Lane M — Dane's Measurements questions, Vicky's "all as recommended" (2026-11-07, REG-5350…). One block per rule:
//  1 · a warning at Send: lines that follow a room on typical measurements (Q-05) — the approval dialog, the approval bar, the Quote screen's sheet, the Preview,
//      "Before it goes" on Ask to confirm, Send together and a contract's Send, the Dashboard's review; never a block; live with the rooms; a dismissed note
//      doesn't silence it; a member who doesn't see costs gets it, with no figure; a quote with no linked line says nothing
//  2 · the dismissed note comes back only for a new typical room, for that room alone; Undo takes it away; the old stored format reads; a refused storage lasts the visit
//  3 · "Ground floor" in the Level pills (the table, the bulk bar's dialog, the phone's sheet); a home's own "Ground Floor" gets no second pill
//  4 · a room's first own wall exclusion, said in the action's one snackbar with its Undo; the rule stays Dane's option 2 (REG-5340): the estimate AND the exclusion come off
//  5 · A-04, room names to pick from while typing a new room (the Level box's pills; the phone's sheet)
//  6 · C-05, the quiet line under the table: only what is true, only with a keyboard, never on a locked quote
//  7 · C-06, the desk says what the phone's sheet says, on a quote past Draft
//  9 · a measure that isn't an exclusion (Take off › Nothing): its own band group, no minus, off nothing, no working line, a line follows it; Table settings, fill, Copy,
//      the phone's card and sheet, the lead's rooms line, Activity, ⋮ › Take off…, Delete and Undo (reverses part of REG-5340, restores REG-3954)
//  + bug fixes on the way: ⋮ › Set level with Level hidden; the how-to band on a locked quote; the sheet's Level pills under a half-typed level
//  + the lead page's rooms line; no page errors; no sideways scroll; the pure rules (m-pure.mts, through tsx)
// Run against `next start` on a scratch copy of the demo DB (migrated to 0127) — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-m.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3091'
const REPO = path.resolve(__dirname, '../../..')
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : typeof more === 'string' ? more : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const snack = (p) => p.locator('[class*="snackbar-module"][class*="__message"], [class*="snackbar-module"] [class*="message"]').last()
const undoOf = (p) => p.getByRole('button', { name: 'Undo' }).last()
const TYPICAL = /typical measurements/

/* the demo's records, read by name */
const Q8 = one(`select id from quotes where number = 'OM-10008' and kind = 'quote' and deleted_at is null`)   // Vivien Lee — her six rooms (R192), three linked lines
const LEAD8 = one(`select lead_id from quotes where id = '${Q8}'`)
const Q1 = one(`select id from quotes where number = 'OM-10001' and kind = 'quote' and deleted_at is null`)   // Olivia Martinez — an HDB 4-Room with no rooms yet, a Draft
const LEAD1 = one(`select lead_id from quotes where id = '${Q1}'`)
const room8 = (name) => one(`select id from lead_rooms where lead_id = '${LEAD8}' and name = '${name}'`)
const KITCHEN = room8('Kitchen'), COMMON = room8('Common bathroom')
const QCOLS = ['status', 'approved_at', 'approved_by', 'approver_id', 'submit_note', 'submitted_at', 'submitted_by', 'review_note', 'reviewed_by', 'reviewed_at', 'sent_at', 'client_sent_at', 'visibility', 'updated_at', 'link_sent_at', 'sections', 'confirmed_at', 'signed_at']
const statusOf = (id, status) => sql(`update quotes set status = '${status}', sections = null where id = '${id}'`)
const putSetting = (key, value) => (value ? sql(`insert or replace into settings (key, value, updated_at) values ('${key}', '${value.replace(/'/g, "''")}', strftime('%s','now'))`) : sql(`delete from settings where key = '${key}'`))
const typicalIn = (leadId) => Number(one(`select count(*) from lead_rooms where lead_id = '${leadId}' and source = 'usual'`))

;(async () => {
  if (!Q8 || !Q1 || !KITCHEN) { console.error('OM-10008 with Vivien Lee’s rooms and OM-10001 are needed'); process.exit(2) }
  const dump = (table, where) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".mode insert ${table}" "select * from ${table} where ${where}"`, { maxBuffer: 64 * 1024 * 1024 }).toString()
  const keepFile = path.join(os.tmpdir(), `c9-m-${process.pid}.sql`)
  fs.writeFileSync(keepFile, dump('quote_items', `quote_id in ('${Q8}', '${Q1}')`) + dump('lead_rooms', `lead_id in ('${LEAD8}', '${LEAD1}')`))
  const KEEP = {
    you: one(`select id from members where is_you = 1`),
    approval: one(`select value from settings where key = 'quote_approval'`), costs: one(`select value from settings where key = 'cost_visibility'`),
    leads: execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select id, area_measures, ceiling_mm, area_sqft, area_rooms, updated_at from leads where id in ('${LEAD8}', '${LEAD1}')"`).toString(),
    quotes: execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select id, amount_minor, ${QCOLS.join(', ')} from quotes where id in ('${Q8}', '${Q1}')"`).toString(),
    events: one(`select coalesce(max(rowid), 0) from lead_events`), notes: one(`select coalesce(max(rowid), 0) from notifications`),
  }
  const browser = await chromium.launch()
  const errors = []
  const fresh = async (o) => { const c = await browser.newContext(o); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${o.viewport.width}: ${e.message}`)); return p }
  const DESK = { viewport: { width: 1440, height: 1024 } }
  const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
  const TABLET = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
  const BIG_TOUCH = { viewport: { width: 1280, height: 900 }, hasTouch: true, isMobile: true }
  const desk = await fresh(DESK)
  const openAreas = async (p) => { const t = p.locator('#section-areas button[aria-controls="section-areas-body"]').first(); if ((await t.getAttribute('aria-expanded').catch(() => 'true')) === 'false') { await t.click(); await settle(p, 500) } }
  const goQuote = async (p, id, extra = '') => { await p.goto(`${BASE}/quotes/${id}${extra}`); await settle(p, 900) }
  const typeCell = async (p, label, v) => { const c = p.locator(`[data-testid="areas-table"] input[aria-label="${label}"]`); await c.scrollIntoViewIfNeeded(); await c.click(); await p.waitForTimeout(120); await c.fill(v); await c.press('Tab'); await settle(p, 700) }
  const addMenu = async (p, testId) => { await p.getByTestId('areas-create').click(); await p.waitForTimeout(250); await p.getByTestId(testId).click(); await p.waitForTimeout(400) }
  const addExclusion = async (p, name, area = 'Wall area') => {
    await addMenu(p, 'areas-add-measure')
    const d = p.getByRole('dialog', { name: 'Add exclusion' }); await d.getByLabel('What to exclude').fill(name)
    if (area !== 'Wall area') await d.getByRole('radio', { name: area }).click()
    await p.getByTestId('areas-measure-save').click(); await settle(p, 800)
  }
  const tableSettings = async (p, fn) => {
    await p.getByTestId('areas-columns').click(); await p.waitForTimeout(400)
    const d = p.getByRole('dialog', { name: 'Table settings' }); await d.waitFor({ timeout: 5000 })
    await fn(d); await p.waitForTimeout(300)
    await d.getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(500)
  }
  const flip = async (d, label, on) => { const sw = d.getByRole('switch', { name: `Show ${label} column` }); if ((await sw.isChecked()) !== on) await sw.locator('xpath=ancestor::label[1]').click().catch(async () => { await sw.click({ force: true }) }) }   // the DS Switch's input is hidden — its label takes the press
  const flipOn = async (d, name) => { const sw = d.getByRole('switch', { name }); await sw.locator('xpath=ancestor::label[1]').click().catch(async () => { await sw.click({ force: true }) }) }

  try {
    await step('the pure rules (m-pure.mts)', async () => {
      let out = ''
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/cut9-2026-11-07/m-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? e.message) }
      const m = /(\d+) passed, (\d+) failed/.exec(out)
      ok(!!m && Number(m[2]) === 0 && Number(m[1]) >= 70, `the pure rules hold (${m?.[1]} checks)`, out.split('\n').filter((l) => /✗/.test(l)).join(' | ') || out.slice(-300))
    })

    /* ── 1 · the send check ── */
    await step('1 · Q-05: the check at Send — a warning, in the approval dialog', async () => {
      putSetting('quote_approval', '"required"'); statusOf(Q8, 'Draft'); as('sarah')
      await goQuote(desk, Q8); await desk.getByTestId('quote-send').click(); await desk.waitForTimeout(800)
      let dlg = desk.getByTestId('approval-dialog')
      ok(await dlg.isVisible() && await dlg.locator('[data-check="typical"]').count() === 0, 'with every room measured, no such check and no ✓ row')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      sql(`update lead_rooms set source = 'usual' where id = '${KITCHEN}'`)
      await goQuote(desk, Q8); await desk.getByTestId('quote-send').click(); await desk.waitForTimeout(800)
      dlg = desk.getByTestId('approval-dialog')
      const c1 = dlg.locator('[data-check="typical"]')
      ok(/1 line follows a room on typical measurements — measure it on site/.test(await words(c1)), 'one line, through one typical room of a link over several: the approved words', await words(c1))
      ok(await c1.getAttribute('data-tone') === 'warn', 'a warning')
      ok(/Hacking of existing floor and wall tiles/.test(await words(c1)), 'it names the line')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      sql(`update lead_rooms set source = 'usual' where id = '${COMMON}'`)
      await goQuote(desk, Q8); await desk.getByTestId('quote-send').click(); await desk.waitForTimeout(800)
      dlg = desk.getByTestId('approval-dialog')
      const c2 = dlg.locator('[data-check="typical"]')
      ok(/2 lines follow rooms on typical measurements — measure them on site/.test(await words(c2)), 'two lines (one a section’s line): the approved words', await words(c2))
      ok(await desk.getByTestId('approval-send').isEnabled(), 'the sender can still send')
      await shot(desk, 'm1-approval-dialog-1440')
      await desk.getByTestId('show-lines-typical').click(); await settle(desk, 900)
      ok(await desk.getByTestId('approval-dialog').count() === 0 && await desk.getByTestId('items-only').isVisible(), 'Show lines shows them in the Items table, as the other checks do')
      const shown = await desk.locator('#section-items [data-item-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-item-id')))
      const lineId = (name) => one(`select id from quote_items where quote_id = '${Q8}' and name = '${name}'`)
      ok(shown.includes(lineId('Hacking of existing floor and wall tiles')) && shown.includes(lineId('Bathroom tiles, supply and install')) && !shown.includes(lineId('Vinyl flooring, supply and install')), '…those lines, not the one on measured rooms', shown)
      await desk.getByTestId('items-only-clear').click().catch(() => {}); await desk.waitForTimeout(300)
    })

    await step('1 · it follows the rooms live, and a dismissed note doesn’t silence it', async () => {
      sql(`update lead_rooms set source = null where id = '${COMMON}'`)
      await goQuote(desk, Q8, '?section=areas'); await openAreas(desk)
      await desk.getByTestId('areas-check-dismiss').click(); await desk.waitForTimeout(300)
      ok(await desk.getByTestId('areas-check-reminder').count() === 0, 'Okay hides the note')
      await desk.getByTestId('quote-send').click(); await desk.waitForTimeout(800)
      ok(/1 line follows/.test(await words(desk.getByTestId('approval-dialog').locator('[data-check="typical"]'))), 'the check still says it: it is about what goes to the client')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      await typeCell(desk, 'Length of Kitchen in mm', '3000')
      ok(one(`select coalesce(source, 'null') from lead_rooms where id = '${KITCHEN}'`) === 'null', 'typing the room’s length measures it')
      await desk.getByTestId('quote-send').click(); await desk.waitForTimeout(800)
      ok(await desk.getByTestId('approval-dialog').locator('[data-check="typical"]').count() === 0, '…and the check is gone, with no reload')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      sql(`update lead_rooms set source = 'usual', length_mm = null where id = '${KITCHEN}'`)
    })

    await step('1 · a member who doesn’t see costs gets it, with no figure', async () => {
      putSetting('cost_visibility', JSON.stringify({ admin: true, manager: true, designer: false, accounting: true }))
      await goQuote(desk, Q8); await desk.getByTestId('quote-send').click(); await desk.waitForTimeout(800)
      const dlg = desk.getByTestId('approval-dialog')
      ok(await dlg.locator('[data-check="typical"]').count() === 1 && await dlg.locator('[data-check="at-cost"], [data-check="under-floor"], [data-check="margin"]').count() === 0, 'the typical check beside the price check, none of the cost ones')
      ok(!/S\$|cost|margin|markup/i.test(await words(dlg.locator('[data-check="typical"]'))), 'it says no price and no cost')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      putSetting('cost_visibility', KEEP.costs)
    })

    await step('1 · the Preview’s Send, "Before it goes" on Ask to confirm', async () => {
      await desk.goto(`${BASE}/quotes/${Q8}/preview`); await settle(desk, 1200)
      await desk.getByTestId('quote-send').first().click(); await desk.waitForTimeout(800)
      ok(/1 line follows/.test(await words(desk.getByTestId('approval-dialog').locator('[data-check="typical"]'))), 'the Preview’s Send for approval carries it (the printed lines hold no links: read from the records)')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      as('dane')
      await goQuote(desk, Q8); await desk.getByTestId('quote-send').click(); await desk.waitForTimeout(400)
      await desk.getByRole('menuitem', { name: /Ask to confirm/ }).click(); await desk.waitForTimeout(800)
      const notes = desk.getByTestId('send-notes')
      ok(/1 line follows a room on typical measurements — measure it on site/.test(await words(notes)), 'an approver’s Ask to confirm on a Draft: in Before it goes', await words(notes))
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
    })

    await step('1 · the approval bar, the Quote screen’s sheet, the Dashboard’s review', async () => {
      sql(`update quotes set status = 'Sent for Approval', submitted_by = 'sarah', submitted_at = strftime('%s','now'), sections = null where id = '${Q8}'`)
      as('dane')
      await goQuote(desk, Q8)
      const strip = desk.getByTestId('strip-typical')
      ok(/1 on typical measurements/.test(await words(strip)), 'the approval bar’s strip', await words(desk.getByTestId('approval-checks-strip')))
      await shot(desk, 'm1-approval-bar-1440')
      const phone = await fresh(PHONE)
      await goQuote(phone, Q8)
      const approve = phone.getByRole('button', { name: 'Approve', exact: true }).last()
      await approve.click(); await phone.waitForTimeout(800)
      const sheet = phone.getByTestId('checks-sheet')
      ok(/1 line follows a room on typical measurements — measure it on site/.test(await words(sheet.locator('[data-check="typical"]'))), 'a phone’s checks sheet for whoever approves it')
      await shot(phone, 'm1-checks-sheet-390')
      ok(!(await sideways(phone)), 'no sideways scroll at 390')
      await phone.context().close()
      await desk.goto(`${BASE}/dashboard`); await settle(desk, 1200)
      const tab = desk.getByRole('tab', { name: /Approvals/ }).first()
      if (await tab.count()) { await tab.click(); await desk.waitForTimeout(400) }
      await desk.goto(`${BASE}/dashboard?review=${Q8}`); await settle(desk, 1200)   // the record's own address, as the bell opens it (its row may sit past the list's first five)
      ok(/OM-10008/.test(await words(desk.getByTestId('review-pane'))), 'the Dashboard’s review opens on the quote', (await words(desk.getByTestId('review-pane'))).slice(0, 200))
      ok(/1 on typical measurements/.test(await words(desk.getByTestId('review-pane'))), 'its review pane says it under Checks', (await words(desk.getByTestId('review-pane'))).slice(0, 300))
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
    })

    await step('1 · Send together and a contract’s Send: Before it goes', async () => {
      statusOf(Q8, 'Approved'); as('dane')
      const src = one(`select id from contracts where body like '%client-signature%' and status = 'Draft' and deleted_at is null limit 1`)
      const cols = sql(`select group_concat(name) from pragma_table_info('contracts')`)
      for (const [id, title] of [['c9m-a', 'Agreement A'], ['c9m-b', 'Agreement B']]) {
        sql(`create temp table t as select * from contracts where id = '${src}'; update t set id = '${id}', lead_id = '${LEAD8}', from_quote_id = '${Q8}', title = '${title}', sign_token = null; insert into contracts (${cols}) select ${cols} from t; drop table t;`)
      }
      await desk.goto(`${BASE}/leads/${LEAD8}/contracts?bundle=c9m-a`); await settle(desk, 1200)
      const notes = desk.getByTestId('send-notes')
      await notes.waitFor({ timeout: 6000 }).catch(() => {})
      ok(/1 line follows a room on typical measurements — measure it on site/.test(await words(notes)), 'Send together, for the documents ticked', await words(notes))
      await shot(desk, 'm1-send-together-1440')
      const phone = await fresh(PHONE)
      await phone.goto(`${BASE}/leads/${LEAD8}/contracts?bundle=c9m-a`); await settle(phone, 1200)
      await phone.getByTestId('send-notes').waitFor({ timeout: 6000 }).catch(() => {})
      ok(/1 line follows/.test(await words(phone.getByTestId('send-notes'))), 'Send together on a phone')
      await shot(phone, 'm1-send-together-390')
      ok(!(await sideways(phone)), 'no sideways scroll at 390')
      await phone.context().close()
      await desk.goto(`${BASE}/contracts/c9m-a`); await settle(desk, 1200)
      await desk.getByRole('button', { name: 'Send', exact: true }).first().click(); await desk.waitForTimeout(900)
      await desk.getByTestId('send-notes').waitFor({ timeout: 6000 }).catch(() => {})
      ok(/1 line follows/.test(await words(desk.getByTestId('send-notes'))), 'a contract’s own Send')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      sql(`update lead_rooms set source = null where id = '${KITCHEN}'`)
      await desk.goto(`${BASE}/contracts/c9m-a`); await settle(desk, 1200)
      await desk.getByRole('button', { name: 'Send', exact: true }).first().click(); await desk.waitForTimeout(1200)
      ok(!/typical measurements/.test(await words(desk.getByRole('dialog').first())), 'every room measured: nothing said')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      sql(`delete from contracts where id in ('c9m-a', 'c9m-b')`)
    })

    /* ── 2 · the note ── */
    const startHome = async (p) => {
      await goQuote(p, Q1, '?section=areas'); await openAreas(p)
      if (await p.getByTestId('areas-door-usual').count()) {
        await p.getByTestId('areas-door-usual').getByRole('button', { name: 'Use these rooms' }).click(); await p.waitForTimeout(500)
        await p.getByTestId('areas-review-save').click(); await settle(p, 1000)
      }
    }
    const reviewOne = async (p, name) => {   // Add ▾ › Typical measurements: every row "Already in the list"; one ticked and named, so a new typical room joins
      await addMenu(p, 'areas-from-usual')
      const row = p.getByTestId('areas-review-row').first()
      await row.getByRole('checkbox').check({ force: true }); await row.getByLabel('Room name').fill(name)
      await p.getByTestId('areas-review-save').click(); await settle(p, 1000)
    }
    await step('2 · Okay covers the rooms typical at that moment', async () => {
      as('dane')
      await startHome(desk)
      const n = typicalIn(LEAD1)
      ok(n >= 8, `the home starts from its ${n} typical rooms`)
      ok(new RegExp(`${n} areas use typical measurements`).test(await words(desk.getByTestId('areas-check-reminder'))) && await desk.getByTestId('areas-typical').count() === n, 'the note counts them, a ⚠ by each')
      ok(await desk.locator('[data-testid="areas-table"] input[data-est]').count() > 0, 'their figures in the note’s yellow-brown')
      await shot(desk, 'm2-note-all-1440')
      await desk.getByTestId('areas-check-dismiss').click(); await desk.waitForTimeout(300)
      ok(await desk.getByTestId('areas-check-reminder').count() === 0 && await desk.getByTestId('areas-typical').count() === 0 && await desk.locator('[data-testid="areas-table"] input[data-est]').count() === 0, 'Okay: the note, the ⚠ and the yellow go')
      await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
      ok(await desk.getByTestId('areas-check-reminder').count() === 0 && await desk.getByTestId('areas-typical').count() === 0, 'a reload stays quiet')
      const stored = await desk.evaluate(() => JSON.parse(localStorage.getItem('om.areas.noteHidden') ?? 'null'))
      ok(Array.isArray(stored?.[LEAD1]) && stored[LEAD1].length === n, 'the browser keeps the rooms it covered', stored)
    })

    await step('2 · a typical room added afterwards brings it back, for that room alone', async () => {
      await reviewOne(desk, 'Spare room')
      const spare = one(`select id from lead_rooms where lead_id = '${LEAD1}' and name = 'Spare room'`)
      ok(!!spare && one(`select source from lead_rooms where id = '${spare}'`) === 'usual', 'the new room is on typical measurements')
      ok(/1 area uses typical measurements, check it on site and adjust where needed\./.test(await words(desk.getByTestId('areas-check-reminder'))), 'the note counts only that room', await words(desk.getByTestId('areas-check-reminder')))
      ok(await desk.getByTestId('areas-typical').count() === 1 && await desk.locator(`[data-room-id="${spare}"] [data-testid="areas-typical"]`).count() === 1, 'the ⚠ on it alone')
      const yellow = await desk.locator('[data-testid="areas-table"] input[data-est]').evaluateAll((els) => [...new Set(els.map((e) => e.closest('[data-room-id]')?.getAttribute('data-room-id')))])
      ok(yellow.length === 1 && yellow[0] === spare, 'the yellow figures on it alone', yellow)
      await shot(desk, 'm2-note-one-1440')
      await undoOf(desk).click(); await settle(desk, 900)
      ok(await desk.getByTestId('areas-check-reminder').count() === 0 && await desk.getByTestId('areas-typical').count() === 0, 'Undo takes the room and the note away again')
      await reviewOne(desk, 'Spare room')
      await desk.getByTestId('areas-check-dismiss').click(); await desk.waitForTimeout(300)
      ok(await desk.getByTestId('areas-check-reminder').count() === 0 && await desk.getByTestId('areas-typical').count() === 0, 'Okay again covers it')
      await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
      ok(await desk.getByTestId('areas-check-reminder').count() === 0, '…and it stays covered')
      const covered = one(`select id from lead_rooms where lead_id = '${LEAD1}' and name = 'Kitchen'`)
      await typeCell(desk, 'Length of Kitchen in mm', one(`select length_mm from lead_rooms where id = '${covered}'`))
      ok(one(`select coalesce(source, 'null') from lead_rooms where id = '${covered}'`) === 'null', 'a retype of a covered room still counts as measured (the old logic, unchanged)')
    })

    await step('2 · the old stored format still reads', async () => {
      sql(`update lead_rooms set source = 'usual' where lead_id = '${LEAD1}' and name = 'Kitchen'`)
      const old = await fresh(DESK)
      await old.addInitScript((lead) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('om.areas.noteHidden', JSON.stringify([lead])); sessionStorage.setItem('seeded', '1') } }, LEAD1)
      await goQuote(old, Q1, '?section=areas'); await openAreas(old)
      ok(await old.getByTestId('areas-check-reminder').count() === 0 && await old.getByTestId('areas-typical').count() === 0, 'a home dismissed in the old format: its rooms stay quiet')
      const stored = await until(() => old.evaluate(() => JSON.parse(localStorage.getItem('om.areas.noteHidden') ?? 'null')), (v) => Array.isArray(v?.[LEAD1]))
      ok(Array.isArray(stored?.[LEAD1]) && stored[LEAD1].length === Number(one(`select count(*) from lead_rooms where lead_id = '${LEAD1}'`)), 'its rooms present at first read count as covered', stored)
      await reviewOne(old, 'Attic')
      ok(/1 area uses/.test(await words(old.getByTestId('areas-check-reminder'))) && await old.getByTestId('areas-typical').count() === 1, 'a typical room added afterwards: the note for it alone')
      await old.context().close()
      sql(`delete from lead_rooms where lead_id = '${LEAD1}' and name = 'Attic'`)
    })

    await step('2 · a refused storage lasts the visit; a phone and a tablet alike', async () => {
      const refused = await fresh(DESK)
      await refused.addInitScript(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'om.areas.noteHidden') throw new Error('refused'); return o.call(this, k, v) } })
      await goQuote(refused, Q1, '?section=areas'); await openAreas(refused)
      ok(await refused.getByTestId('areas-check-reminder').count() === 1, 'nothing stored: the note shows')
      await refused.getByTestId('areas-check-dismiss').click(); await refused.waitForTimeout(300)
      ok(await refused.getByTestId('areas-check-reminder').count() === 0, 'Okay holds in memory with storage refused')
      await refused.context().close()
      for (const [o, n] of [[PHONE, '390'], [TABLET, '768']]) {
        const p = await fresh(o)
        await goQuote(p, Q1, '?edit=areas')
        const count = await p.getByTestId('areas-card').count()
        const typical = typicalIn(LEAD1)
        ok(count > 0 && new RegExp(`${typical} areas? use`).test(await words(p.getByTestId('areas-check-reminder'))) && await p.getByTestId('areas-typical').count() === typical, `${n}: the note and the ⚠ on the cards`, await words(p.getByTestId('areas-check-reminder')))
        await p.getByTestId('areas-check-dismiss').click(); await p.waitForTimeout(300)
        ok(await p.getByTestId('areas-check-reminder').count() === 0 && await p.getByTestId('areas-typical').count() === 0, `${n}: Okay covers them`)
        ok(!(await sideways(p)), `${n}: no sideways scroll`)
        await p.context().close()
      }
    })

    /* ── 3 · Ground floor ── */
    await step('3 · "Ground floor" wherever a level is offered', async () => {
      await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
      const first = desk.locator('[data-testid="areas-row"]').first()
      await first.getByTestId('areas-room-more').click(); await desk.waitForTimeout(300)
      await desk.getByRole('menuitem', { name: 'Set level' }).click(); await desk.waitForTimeout(500)
      const pills = desk.getByTestId('areas-level-pills')
      ok(await pills.getByRole('radio', { name: 'Ground floor', exact: true }).count() === 1 && await pills.getByRole('radio', { name: 'Ground Floor', exact: true }).count() === 0, 'the Level box’s pills', await words(pills))
      await shot(desk, 'm3-level-pills-1440')
      await pills.getByRole('radio', { name: 'Ground floor', exact: true }).click(); await settle(desk, 700)
      const id = await first.getAttribute('data-room-id')
      ok(one(`select level from lead_rooms where id = '${id}'`) === 'Ground floor', 'a press sets it')
      sql(`update lead_rooms set level = 'Ground Floor' where id = '${id}'`)
      await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
      const second = desk.locator('[data-testid="areas-row"]').nth(1)
      await second.locator('input[data-col="level"]').click(); await desk.waitForTimeout(400)
      const texts = (await desk.getByTestId('areas-level-pills').getByRole('radio').allInnerTexts()).map((t) => t.trim())
      ok(texts.filter((t) => /ground/i.test(t)).length === 1 && texts[0] === 'Ground Floor', 'a home using “Ground Floor” keeps its own and gets no second pill', texts)
      await desk.keyboard.press('Escape'); await desk.keyboard.press('Escape'); await desk.waitForTimeout(200)
      await second.locator('label').first().click(); await desk.waitForTimeout(200)
      await desk.getByRole('button', { name: 'Set level', exact: true }).click(); await desk.waitForTimeout(400)
      const dlg = desk.getByRole('dialog', { name: /Set level for/ })
      ok(/Ground Floor/.test(await words(dlg)) && !/Ground floor/.test(await words(dlg)), 'the bulk bar’s Set level dialog reads the same')
      await dlg.getByRole('button', { name: 'Cancel' }).click(); await desk.waitForTimeout(200)
      await second.locator('label').first().click(); await desk.waitForTimeout(200)
      sql(`update lead_rooms set level = null where lead_id = '${LEAD1}'`)
      const p = await fresh(PHONE)
      await goQuote(p, Q1, '?edit=areas')
      await p.getByTestId('areas-card').first().getByTestId('areas-room-more').click(); await p.waitForTimeout(400)
      await p.getByRole('menuitem', { name: 'Set level' }).click(); await p.waitForTimeout(600)
      ok(await p.getByTestId('areas-sheet').getByRole('radio', { name: 'Ground floor', exact: true }).count() === 1, 'the phone’s room sheet')
      await shot(p, 'm3-level-sheet-390')
      await p.getByRole('textbox', { name: 'Level' }).fill('Lev'); await p.waitForTimeout(200)
      await p.getByTestId('areas-sheet').getByRole('radio', { name: 'Level 2', exact: true }).click(); await settle(p, 800)
      const firstId = await p.getByTestId('areas-card').first().getAttribute('data-room-id')
      ok(one(`select level from lead_rooms where id = '${firstId}'`) === 'Level 2', 'a tap under a half-typed level sets the level pressed, not the half (a bug fix)', one(`select level from lead_rooms where id = '${firstId}'`))
      await p.context().close()
      sql(`update lead_rooms set level = null where lead_id = '${LEAD1}'`)
    })

    /* ── 4 · the first wall exclusion ── */
    await step('4 · a room’s first own wall exclusion: said in the one snackbar, with its Undo', async () => {
      const name = 'Living / Dining'
      const livingId = one(`select id from lead_rooms where lead_id = '${LEAD1}' and name = '${name}'`)
      const wallBefore = Number(one(`select wall_m2 from lead_rooms where id = '${livingId}'`)), openings = Number(one(`select openings_m2 from lead_rooms where id = '${livingId}'`))
      ok(wallBefore > 0 && openings > 0, `a typical room: wall ${wallBefore.toFixed(2)} with ${openings.toFixed(2)} of doors and windows off it`)
      await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
      await addExclusion(desk, 'Windows')
      await typeCell(desk, `Windows of ${name} in m²`, '1.2')
      const say = 'The door and window estimate comes off too'   // (REG-5433, a deliberate change)
      await desk.getByText(say).first().waitFor({ timeout: 5000 }).catch(() => {})
      ok(await desk.getByText(say).count() === 1, 'the snackbar says what the rule does — one snackbar')
      ok(await undoOf(desk).isVisible(), 'with an Undo')
      await shot(desk, 'm4-first-exclusion-1440')
      await undoOf(desk).click(); await settle(desk, 800)
      ok(one(`select coalesce(extra_json, '') from lead_rooms where id = '${livingId}'`) === '', 'Undo takes the figure back')
      await typeCell(desk, `Windows of ${name} in m²`, '1.2')
      ok(Math.abs(Number(one(`select wall_m2 from lead_rooms where id = '${livingId}'`)) - wallBefore) < 0.001, 'the rule stays (REG-5340): the worked wall is as it was, the estimate still in it')
      const shown = await desk.locator(`[data-room-id="${livingId}"] input[data-col="wall-m2"]`).inputValue()
      ok(Math.abs(Number(shown.replace(/,/g, '')) - (wallBefore - 1.2)) < 0.01, 'and the table shows that wall less the exclusion', shown)
      await desk.locator(`[data-room-id="${livingId}"]`).hover()
      await desk.locator(`[data-room-id="${livingId}"] [data-key="m:wall"] [data-testid="areas-working"]`).hover(); await desk.waitForTimeout(350)   // a mouse opens it by pointing
      const work = await words(desk.getByTestId('areas-working-lines').first())
      ok(/Doors and windows \(estimate · typical measurements\) − 20\.58 m²/.test(work) && /Windows − 1\.20 m²/.test(work), 'the working panel shows both lines, in order', work)
      await shot(desk, 'm4-working-1440')
      await desk.mouse.move(0, 0); await desk.waitForTimeout(200)
      const before = await desk.getByText(say).count()
      await desk.reload(); await settle(desk, 900); await openAreas(desk)
      await typeCell(desk, `Windows of ${name} in m²`, '2')
      await desk.waitForTimeout(600)
      ok(before === 1 && await desk.getByText(say).count() === 0, 'a second figure in it: not said again')
      await addExclusion(desk, 'Island', 'Floor area')
      await typeCell(desk, 'Island of Kitchen in m²', '1')
      await desk.waitForTimeout(600)
      ok(await desk.getByText(say).count() === 0, 'a floor exclusion doesn’t trigger it')
      /* the estimate off: nothing comes off, nothing to say */
      await desk.getByTestId('areas-columns').click(); await desk.waitForTimeout(300)
      const d = desk.getByRole('dialog', { name: 'Table settings' })
      await flipOn(d, 'Door and window estimates'); await settle(desk, 700)
      await d.getByRole('button', { name: 'Done' }).click(); await desk.waitForTimeout(400)
      await typeCell(desk, 'Windows of Bathroom in m²', '0.5')
      await desk.waitForTimeout(500)
      ok(await desk.getByText(say).count() === 0, 'with the estimate switched off: nothing to say')
      await desk.getByTestId('areas-columns').click(); await desk.waitForTimeout(300)
      await flipOn(desk.getByRole('dialog', { name: 'Table settings' }), 'Door and window estimates'); await settle(desk, 700)
      await desk.getByRole('dialog', { name: 'Table settings' }).getByRole('button', { name: 'Done' }).click(); await desk.waitForTimeout(400)
      /* a floor exclusion moved to the wall can be a room's first wall exclusion */
      await desk.locator('[data-testid^="areas-measure-m-"]').last().click(); await desk.waitForTimeout(300)
      await desk.locator('[data-testid^="areas-measure-move-"]').click(); await settle(desk, 700)
      const moved = await words(desk.getByText(/is taken off the wall area now/).first())
      ok(/Island is taken off the wall area now · The door and window estimate comes off too/.test(moved), 'a floor exclusion moved to the wall, a room’s first there: the same snackbar', moved)
      await undoOf(desk).click(); await settle(desk, 800)
    })

    await step('4 · the phone’s sheet alike', async () => {
      const p = await fresh(PHONE)
      await goQuote(p, Q1, '?edit=areas')
      const card = p.getByTestId('areas-card').filter({ hasText: 'Service yard' }).first()
      await card.locator('button').first().click(); await p.waitForTimeout(700)
      const sheet = p.getByTestId('areas-sheet')
      await sheet.getByRole('region', { name: 'Exclude' }).getByLabel(/Windows/).fill('0.8')   /* (Dane's Measurements follow-up 2026-11-09, a deliberate change): the sheet's Exclude group, no − in the label */; await p.waitForTimeout(200)
      await p.getByTestId('areas-sheet-done').click(); await settle(p, 800)
      ok(await p.getByText('The door and window estimate comes off too').count() === 1, 'the same words on a phone')
      await shot(p, 'm4-first-exclusion-390')
      await p.getByRole('button', { name: 'Undo' }).last().click(); await settle(p, 700)
      ok(one(`select coalesce(extra_json, '') from lead_rooms where lead_id = '${LEAD1}' and name = 'Service yard'`) === '', 'its Undo')
      await card.locator('button').first().click(); await p.waitForTimeout(700)
      ok(/Doors and windows/.test(await words(p.getByTestId('areas-sheet'))), 'the sheet’s working keeps the estimate’s line')
      await p.getByTestId('areas-sheet-done').click(); await p.waitForTimeout(300)
      await p.context().close()
      /* the exclusions out of the way */
      sql(`update leads set area_measures = null where id = '${LEAD1}'; update lead_rooms set extra_json = null where lead_id = '${LEAD1}'`)
    })

    /* ── 5 · the names ── */
    await step('5 · A-04: a new room’s box offers the names', async () => {
      await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
      const namedBox = desk.locator('[data-testid="areas-row"]').first().locator('input[data-col="name"]')
      await namedBox.click(); await desk.waitForTimeout(300)
      ok(await desk.getByTestId('areas-name-pills').count() === 0, 'a named room’s box offers nothing')
      await namedBox.fill(''); await desk.waitForTimeout(250)
      ok(await desk.getByTestId('areas-name-pills').count() === 1, 'its box emptied: they come')
      await namedBox.press('Escape'); await desk.waitForTimeout(150); await namedBox.press('Escape'); await desk.waitForTimeout(250)
      ok(await namedBox.inputValue() !== '', 'Esc puts the name back')
      await addMenu(desk, 'areas-add-room'); await settle(desk, 800)
      const pills = desk.getByTestId('areas-name-pills')
      ok(await pills.count() === 1, 'Add ▾ › New room: the pills open under its box')
      const focused = await desk.evaluate(() => ({ col: document.activeElement?.getAttribute('data-col'), value: document.activeElement?.value, sel: window.getSelection()?.toString() }))
      ok(focused.col === 'name' && /^Room \d+$/.test(focused.value ?? ''), 'the caret stays in the box', focused)
      const all = (await pills.getByRole('radio').allInnerTexts()).map((t) => t.trim())
      ok(all.includes('Bedroom 4') || all.includes('Study'), 'the planner’s names', all)
      ok(all.every((x) => x === x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()), 'in sentence case', all)
      ok(!all.includes('Bedroom 2') && !all.includes('Bedroom 3'), 'a name the home holds gives way to its next number', all)
      await shot(desk, 'm5-name-pills-1440')
      const box = desk.locator('input[data-col="name"]:focus')
      await box.pressSequentially('stud', { delay: 15 }); await desk.waitForTimeout(250)
      const narrowed = (await pills.getByRole('radio').allInnerTexts()).map((t) => t.trim())
      ok(narrowed.join() === 'Study', 'they narrow as it types', narrowed)
      const rowId = await box.evaluate((el) => el.closest('[data-room-id]').getAttribute('data-room-id'))
      await pills.getByRole('radio', { name: 'Study', exact: true }).click(); await settle(desk, 700)
      ok(one(`select name from lead_rooms where id = '${rowId}'`) === 'Study', 'one press sets the name')
      ok(await desk.evaluate(() => document.activeElement?.getAttribute('data-col')) === 'length', 'and the caret goes on to Length')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(150)
      /* own words; Enter adds another */
      const lastName = desk.locator('[data-testid="areas-row"]').last().locator('input[data-col="name"]')
      await lastName.click(); await desk.waitForTimeout(150)
      const roomsBefore = Number(one(`select count(*) from lead_rooms where lead_id = '${LEAD1}'`))
      await desk.keyboard.press('Enter'); await settle(desk, 900)
      ok(Number(one(`select count(*) from lead_rooms where lead_id = '${LEAD1}'`)) === roomsBefore + 1, 'Enter on the last room adds another (the hint’s fact)')
      await desk.keyboard.type('Wine cellar with a very long name for its box'); await desk.waitForTimeout(150)
      ok(await desk.getByTestId('areas-name-pills').count() === 0, 'words of its own: no pills in the way')
      await desk.keyboard.press('Tab'); await settle(desk, 700)
      ok(Number(one(`select count(*) from lead_rooms where lead_id = '${LEAD1}' and name = 'Wine cellar with a very long name for its box'`)) === 1, 'typed and left, it is the name')
      ok(!/Living/.test(one(`select name from lead_rooms where lead_id = '${LEAD1}' order by position desc limit 1`)), 'nothing else moved')
      await desk.keyboard.press('Escape')
    })

    await step('5 · the phone’s and the tablet’s sheet alike', async () => {
      for (const [o, n] of [[PHONE, '390'], [TABLET, '768']]) {
        const p = await fresh(o)
        await goQuote(p, Q1, '?edit=areas')
        const cards = await p.getByTestId('areas-card').count()
        await p.getByRole('button', { name: 'Add room' }).last().click(); await settle(p, 900)
        const sheet = p.getByTestId('areas-sheet')
        const pills = sheet.getByTestId('areas-name-pills')
        ok(await pills.count() === 1, `${n}: the room’s sheet offers them under its name`)
        await shot(p, `m5-name-sheet-${n}`)
        const field = sheet.getByLabel('Room', { exact: true })
        await field.fill('bal'); await p.waitForTimeout(200)
        const narrowed = (await pills.getByRole('radio').allInnerTexts()).map((t) => t.trim())
        ok(narrowed.length >= 1 && narrowed.every((t) => /bal/i.test(t)), `${n}: they narrow as it types`, narrowed)
        await pills.getByRole('radio').first().click(); await settle(p, 800)
        const named = one(`select name from lead_rooms where lead_id = '${LEAD1}' order by position desc limit 1`)
        ok(/^Balcony/.test(named), `${n}: a tap under a half-typed name sets the name tapped, not the half`, named)
        ok(await sheet.getByTestId('areas-name-pills').count() === 0, `${n}: named, the pills go`)
        ok(await sheet.getByLabel('Length', { exact: true }).isVisible(), `${n}: its length is next`)   /* (Dane's Measurements follow-up 2026-11-09, a deliberate change): (mm) is the Dimensions group's caption */
        ok(!(await sideways(p)), `${n}: no sideways scroll`)
        await p.getByTestId('areas-sheet-done').click(); await p.waitForTimeout(300)
        ok(await p.getByTestId('areas-card').count() === cards + 1, `${n}: one room added`)
        await p.context().close()
      }
      /* a room named by hand: no pills */
      const p = await fresh(PHONE)
      await goQuote(p, Q1, '?edit=areas')
      await p.getByTestId('areas-card').first().locator('button').first().click(); await p.waitForTimeout(600)
      ok(await p.getByTestId('areas-name-pills').count() === 0, 'a named room’s sheet offers nothing')
      await p.context().close()
    })

    /* ── 6 · the hint ── */
    await step('6 · C-05: the quiet line under the table, only what is true', async () => {
      statusOf(Q1, 'Draft'); sql(`update lead_rooms set level = null where lead_id = '${LEAD1}'`)
      await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
      const hint = desk.getByTestId('areas-hint')
      ok(await words(hint) === 'Enter adds another room', 'no room has a level: Level isn’t in Table settings, so the line doesn’t say it', await words(hint))
      await desk.getByTestId('areas-columns').click(); await desk.waitForTimeout(300)
      let d = desk.getByRole('dialog', { name: 'Table settings' })
      ok(await d.getByRole('switch', { name: 'Show Level column' }).count() === 0, '…the fact checked: no Level switch in there')
      await d.getByRole('button', { name: 'Done' }).click(); await desk.waitForTimeout(300)
      await shot(desk, 'm6-hint-1440', { clip: undefined })
      const firstRoom = await desk.locator('[data-testid="areas-row"]').first().getAttribute('data-room-id')
      sql(`update lead_rooms set level = 'Level 1' where id = '${firstRoom}'`)
      await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
      ok(await words(hint) === 'Enter adds another room', 'a level used, its column shown: the same')
      await tableSettings(desk, async (dd) => { await flip(dd, 'Level', false) })
      ok(await words(hint) === 'Enter adds another room · Level is in Table settings', 'Level hidden: the approved line', await words(hint))
      await desk.locator('#section-areas').scrollIntoViewIfNeeded(); await shot(desk, 'm6-hint-level-1440')
      const big = await fresh(BIG_TOUCH)
      await big.addInitScript(() => { const k = 'om.columns.quote-areas'; try { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify([{ key: 'name', visible: true, pinned: true }, { key: 'level', visible: false, pinned: false }, { key: 'length', visible: true, pinned: false }, { key: 'width', visible: true, pinned: false }, { key: 'height', visible: true, pinned: false }, { key: 'm:floor', visible: true, pinned: false }, { key: 'm:wall', visible: true, pinned: false }])) } catch {} })
      await goQuote(big, Q1, '?section=areas'); await openAreas(big)
      ok(await words(big.getByTestId('areas-hint')) === 'Level is in Table settings', 'under a finger at a desk’s width: no Enter words', await words(big.getByTestId('areas-hint')))
      await big.context().close()
      /* ⋮ › Set level with the column hidden (a bug fix): the press lands */
      const row = desk.locator('[data-testid="areas-row"]').nth(1)
      await row.getByTestId('areas-room-more').click(); await desk.waitForTimeout(250)
      await desk.getByRole('menuitem', { name: 'Set level' }).click(); await settle(desk, 600)
      ok(await desk.locator('input[data-col="level"]').count() > 0 && await desk.evaluate(() => document.activeElement?.getAttribute('data-col')) === 'level', 'Set level with Level hidden brings the column back, the caret in the room’s box')
      ok(await words(hint) === 'Enter adds another room', '…and the line stops saying it’s hidden')
      await desk.keyboard.press('Escape'); await desk.keyboard.press('Escape'); await desk.waitForTimeout(250)
      /* under a finger the cards have no Table settings and no Enter */
      for (const [o, n] of [[PHONE, '390'], [TABLET, '768']]) {
        const p = await fresh(o)
        await goQuote(p, Q1, '?edit=areas')
        ok(await p.getByTestId('areas-hint').count() === 0, `${n}: no line under the cards`)
        await p.context().close()
      }
      /* locked: no line, no how-to band */
      for (const st of ['Confirmed', 'Signed']) {
        statusOf(Q1, st)
        await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
        ok(await desk.getByTestId('areas-hint').count() === 0, `${st}: not on a locked quote`)
        ok(await desk.getByTestId('areas-tip').count() === 0, `${st}: nor the how-to band — its Qty cells take nothing typed (a bug fix)`)
      }
      statusOf(Q1, 'Draft')
      await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
      ok(await desk.getByTestId('areas-tip').count() === 1, 'a Draft keeps the how-to band')
      sql(`update lead_rooms set level = null where lead_id = '${LEAD1}'`)
    })

    /* ── 7 · the desk says what the phone says ── */
    await step('7 · C-06: a quote past Draft keeps its figures, said at the desk', async () => {
      const note = desk.getByTestId('section-areas-note')
      statusOf(Q8, 'Draft'); as('dane')
      await goQuote(desk, Q8, '?section=areas'); await openAreas(desk)
      ok(await note.count() === 0, 'a Draft follows its rooms: nothing said')
      for (const st of ['Sent to Client', 'Confirmed', 'Signed']) {
        statusOf(Q8, st)
        await goQuote(desk, Q8, '?section=areas'); await openAreas(desk)
        ok(await words(note) === '3 lines here keep their figures until the quote is revised.', `${st}: the sheet’s words, in the section’s note place`, await words(note))
        if (st === 'Sent to Client') await shot(desk, 'm7-kept-note-1440')
      }
      await desk.locator('#section-areas button[aria-controls="section-areas-body"]').first().click(); await settle(desk, 500)
      ok(/^6 rooms · floor area/.test(await words(note)), 'folded, the head’s summary as before', await words(note))
      statusOf(Q1, 'Sent to Client')
      await goQuote(desk, Q1, '?section=areas'); await openAreas(desk)
      ok(await note.count() === 0, 'a quote past Draft with no linked line: nothing to keep, nothing said')
      statusOf(Q1, 'Draft')
      statusOf(Q8, 'Sent to Client')
      const p = await fresh(PHONE)
      await goQuote(p, Q8, '?edit=areas')
      await p.getByTestId('areas-card').filter({ hasText: 'Living and dining' }).first().locator('button').first().click(); await p.waitForTimeout(600)
      await p.getByTestId('areas-sheet').getByLabel(/^Floor/).click(); await p.waitForTimeout(400)
      ok(/1 line here keeps its figure until the quote is revised\./.test(await words(p.getByTestId('areas-sheet'))), 'the phone’s sheet: the same words, one list', (await words(p.getByTestId('areas-sheet'))).slice(0, 300))
      await p.getByTestId('areas-sheet-done').click(); await p.waitForTimeout(200)
      await p.context().close()
    })

    /* ── 9 · a measure of its own ── */
    await step('9 · Take off › Nothing: a measure that isn’t an exclusion', async () => {
      statusOf(Q8, 'Draft'); as('dane')
      sql(`update lead_rooms set source = null where lead_id = '${LEAD8}'`)
      await goQuote(desk, Q8, '?section=areas'); await openAreas(desk)
      await desk.getByTestId('areas-create').click(); await desk.waitForTimeout(250)
      ok(await words(desk.getByTestId('areas-add-measure')) === 'Other measurements', 'the Add ▾ row reads “Other measurements”')
      await desk.getByTestId('areas-add-measure').click(); await desk.waitForTimeout(400)
      let d = desk.getByRole('dialog', { name: 'Add exclusion' })
      ok(await d.getByRole('radio', { name: 'Wall area' }).getAttribute('aria-checked') === 'true', 'Wall is still the default, the dialog “Add exclusion”')
      await d.getByRole('radio', { name: 'Nothing' }).click(); await desk.waitForTimeout(200)
      d = desk.getByRole('dialog', { name: 'Add measurement' })
      ok(await d.isVisible() && await d.getByLabel('What to measure').isVisible() && await words(desk.getByTestId('areas-measure-save')) === 'Add measurement' && /Ceiling or Skirting/.test(await words(d)), 'Nothing: the title, the field and the button say a measurement')
      await shot(desk, 'm9-dialog-1440')
      await d.getByLabel('What to measure').fill('Ceiling'); await desk.getByTestId('areas-measure-save').click(); await settle(desk, 900)
      const shape = () => JSON.parse(one(`select area_measures from leads where id = '${LEAD8}'`) || '{"named":[]}')
      const m = shape().named.find((x) => x.name === 'Ceiling')
      ok(m?.from === 'none', 'stored in the shape as `from: none`, no migration', shape())
      const band = (await desk.getByTestId('areas-band').innerText()).replace(/\s+/g, ' ').toUpperCase()
      ok(/AREA \(M²\) OTHER \(M²\) (INFO )?EXCLUDE \(M²\)/.test(band)   /* (Dane's Measurements follow-up 2026-11-09, a deliberate change): Exclude's ⓘ glyph sits in the band */, 'its own band group, with its unit, between Area and Exclude', band)
      const wall0 = await desk.locator(`[data-room-id="${KITCHEN}"] input[data-col="wall-m2"]`).inputValue(), floor0 = await desk.locator(`[data-room-id="${KITCHEN}"] input[data-col="floor-m2"]`).inputValue()
      await typeCell(desk, 'Ceiling of Kitchen in m²', '9.5')
      ok(await desk.getByText('The door and window estimate').count() === 0, 'no word about the estimate')
      const box = desk.locator(`[data-room-id="${KITCHEN}"] input[data-col="${m.id}-m2"]`)
      ok(await box.inputValue() === '9.50', 'it reads as its own figure, with no minus', await box.inputValue())
      ok(await desk.locator(`[data-room-id="${KITCHEN}"] input[data-col="wall-m2"]`).inputValue() === wall0 && await desk.locator(`[data-room-id="${KITCHEN}"] input[data-col="floor-m2"]`).inputValue() === floor0, 'Floor and Wall don’t move')
      ok(await desk.locator(`[data-room-id="${KITCHEN}"] [data-testid="areas-less"]`).count() === 0, 'nothing “taken off” under them')
      ok(/^Total/.test(await words(desk.getByTestId('areas-total'))) && /9\.50/.test(await words(desk.getByTestId('areas-total'))) && !/− 9\.50/.test(await words(desk.getByTestId('areas-total'))), 'its total, no minus', await words(desk.getByTestId('areas-total')))
      await desk.locator('#section-areas').scrollIntoViewIfNeeded(); await shot(desk, 'm9-table-1440')
      await tableSettings(desk, async (dd) => { ok(await dd.getByRole('switch', { name: 'Show Ceiling column' }).count() === 1 && await dd.getByRole('switch', { name: /Ceiling \(excluded\)/ }).count() === 0, 'Table settings names it plainly, no “(excluded)”') })
      /* a line follows it */
      const line = one(`select id from quote_items where quote_id = '${Q8}' and name = 'Painting, whole unit'`) || one(`select id from quote_items where quote_id = '${Q8}' and kind = 'item' and qty_ref is null limit 1`)
      sql(`update quote_items set qty_ref = '${JSON.stringify({ parts: [{ room: KITCHEN, m: m.id }], factor: 1, unit: 'm2' })}', unit = 'sqm' where id = '${line}'`)
      await typeCell(desk, 'Ceiling of Kitchen in m²', '11')
      ok(Number(one(`select qty from quote_items where id = '${line}'`)) === 11, 'a line’s Qty follows it through its link on a Draft', one(`select qty, qty_ref from quote_items where id = '${line}'`))
      await undoOf(desk).click(); await settle(desk, 800)
      ok(Number(one(`select qty from quote_items where id = '${line}'`)) !== 11, 'Undo takes the line back with the figure')
      await typeCell(desk, 'Ceiling of Kitchen in m²', '11'); await desk.waitForTimeout(500)
      ok(Number(one(`select qty from quote_items where id = '${line}'`)) === 11, 'typed again, it follows again')
      /* fill down · Copy */
      await desk.locator(`[data-room-id="${room8('Master bedroom')}"] input[data-col="${m.id}-m2"]`).click(); await desk.waitForTimeout(100)
      await desk.keyboard.press(process.platform === 'darwin' ? 'Meta+d' : 'Control+d'); await settle(desk, 800)
      ok(Number(JSON.parse(one(`select extra_json from lead_rooms where id = '${room8('Master bedroom')}'`) || '{}')[m.id]) === 11, '⌘D takes the room above’s figure', one(`select extra_json from lead_rooms where id = '${room8('Master bedroom')}'`))
      await desk.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {})
      await desk.locator(`[data-room-id="${KITCHEN}"]`).locator('label').first().click(); await desk.waitForTimeout(200)
      await desk.getByRole('button', { name: 'Copy', exact: true }).click(); await desk.waitForTimeout(400)
      const copied = await desk.evaluate(() => navigator.clipboard.readText()).catch(() => '')
      ok(/Ceiling \(m²\)/.test(copied) && /\t11(\t|$|\n)/.test(copied) && !/-11/.test(copied), 'Copy writes it positive, an exclusion stays negative', copied.slice(0, 200))
      await desk.getByRole('button', { name: /Clear|Deselect/ }).first().click().catch(() => {}); await desk.waitForTimeout(200)
      /* a sum in the box; a block pasted from a sheet */
      await typeCell(desk, 'Ceiling of Kitchen in m²', '3+2'); await desk.waitForTimeout(300)
      ok(Number(JSON.parse(one(`select extra_json from lead_rooms where id = '${KITCHEN}'`) || '{}')[m.id]) === 5, 'a sum in its box', one(`select extra_json from lead_rooms where id = '${KITCHEN}'`))
      await desk.locator(`[data-room-id="${room8('Bedroom 2')}"] input[data-col="${m.id}-m2"]`).evaluate((el) => { el.focus(); const dt = new DataTransfer(); dt.setData('text/plain', '7\n8'); el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })) }); await settle(desk, 900)
      ok(Number(JSON.parse(one(`select extra_json from lead_rooms where id = '${room8('Bedroom 2')}'`) || '{}')[m.id]) === 7 && Number(JSON.parse(one(`select extra_json from lead_rooms where id = '${COMMON}'`) || '{}')[m.id]) === 8, 'a block pasted down its column', one(`select extra_json from lead_rooms where id = '${COMMON}'`))
      await typeCell(desk, 'Ceiling of Kitchen in m²', '11'); await desk.waitForTimeout(300)
      /* the "=" list */
      await goQuote(desk, Q8, '?section=items')
      const qty = desk.locator(`[role="row"][data-item-id="${one(`select id from quote_items where quote_id = '${Q8}' and name = 'Cement screeding and waterproofing'`)}"] [data-testid="qty-cell"]`)
      await qty.scrollIntoViewIfNeeded(); await qty.click(); await desk.waitForTimeout(150); await qty.fill('='); await desk.waitForTimeout(400)
      ok(/Kitchen · Ceiling/.test(await words(desk.getByTestId('areas-list'))), 'the Qty cell’s “=” list offers it', (await words(desk.getByTestId('areas-list'))).slice(0, 200))
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(150); await desk.keyboard.press('Escape'); await desk.waitForTimeout(200)
    })

    await step('9 · ⋮ › Take off…, Delete, Undo; the lead’s line, Activity, a phone', async () => {
      await goQuote(desk, Q8, '?section=areas'); await openAreas(desk)
      const shape = () => JSON.parse(one(`select area_measures from leads where id = '${LEAD8}'`) || '{"named":[]}')
      const id = shape().named.find((x) => x.name === 'Ceiling').id
      const floorOf = () => desk.locator(`[data-room-id="${KITCHEN}"] input[data-col="floor-m2"]`).inputValue()
      const floor0 = await floorOf()
      await desk.getByTestId(`areas-measure-${id}`).click(); await desk.waitForTimeout(250)
      await desk.getByTestId(`areas-measure-move-${id}`).click(); await settle(desk, 800)
      ok(shape().named.find((x) => x.id === id).from === 'floor', '⋮ › Take off the floor area: it becomes an exclusion')
      ok(Number((await floorOf()).replace(/,/g, '')) < Number(floor0.replace(/,/g, '')) && /− /.test(await desk.locator(`[data-room-id="${KITCHEN}"] input[data-col="${id}-m2"]`).inputValue()), 'Floor comes down, its figure with a minus')
      await undoOf(desk).click(); await settle(desk, 800)
      ok(shape().named.find((x) => x.id === id).from === 'none' && await floorOf() === floor0, 'Undo: its own measure again, Floor back')
      /* a name already there is refused in the dialog's own place: it stays open, what was typed kept (a bug fix) */
      await addMenu(desk, 'areas-add-measure')
      const dlg = desk.getByRole('dialog', { name: 'Add exclusion' })
      await dlg.getByLabel('What to exclude').fill('Ceiling'); await desk.getByTestId('areas-measure-save').click(); await settle(desk, 800)
      ok(await dlg.isVisible() && await dlg.getByLabel('What to exclude').inputValue() === 'Ceiling', 'a name already there: refused, the dialog stays with what was typed')
      ok(/ceiling is already a measure of this home/i.test(await words(desk.locator('body'))), '…and says why')
      await dlg.getByRole('button', { name: 'Cancel' }).click(); await desk.waitForTimeout(300)
      /* an exclusion can stop */
      await addExclusion(desk, 'Windows')
      const win = shape().named.find((x) => x.name === 'Windows')
      ok(win && win.from === undefined, 'a new exclusion on the default: Wall, said by saying nothing')
      await desk.getByTestId(`areas-measure-${win.id}`).click(); await desk.waitForTimeout(250)
      await desk.getByTestId(`areas-measure-none-${win.id}`).click(); await settle(desk, 800)
      ok(shape().named.find((x) => x.id === win.id).from === 'none', '⋮ › Take nothing off: an exclusion stops coming off')
      const note = await words(desk.getByText(/no longer comes off an area/).first())
      ok(/Windows no longer comes off an area/.test(note), 'the snackbar says so', note)
      /* Delete and its Undo */
      await desk.getByTestId(`areas-measure-${id}`).click(); await desk.waitForTimeout(250)
      await desk.getByRole('menuitem', { name: 'Remove', exact: true }).click()   /* (Dane's Measurements follow-up 2026-11-09, a deliberate change): the ⋮ reads Remove */; await settle(desk, 800)
      ok(!shape().named.some((x) => x.id === id) && !/Ceiling/.test(await words(desk.getByTestId('areas-table'))), 'Delete takes the column')
      const unlinked = one(`select count(*) from quote_items where quote_id = '${Q8}' and qty_ref like '%${id}%'`)
      ok(unlinked === '0', 'a line that followed it keeps its figure and stops following')
      await undoOf(desk).click(); await settle(desk, 900)
      ok(shape().named.find((x) => x.id === id)?.from === 'none' && JSON.parse(one(`select extra_json from lead_rooms where id = '${KITCHEN}'`) || '{}')[id] === 11, 'Undo brings the column and its figures back')
      ok(one(`select count(*) from quote_items where quote_id = '${Q8}' and qty_ref like '%${id}%'`) === '1', '…and the line’s link')
      /* the lead's line */
      await desk.goto(`${BASE}/leads/${LEAD8}`); await settle(desk, 1000)
      const lead = await words(desk.getByTestId('info-home-areas').first())
      ok(/Ceiling 118\s*ft²/.test(lead) && !/Ceiling −/.test(lead), 'the lead page’s rooms line: its own figure, no minus', lead.slice(0, 200))
      /* Activity */
      await desk.goto(`${BASE}/leads/${LEAD8}/activity`); await settle(desk, 1000)
      ok(/changed Measurements|added the measure/.test(await words(desk.locator('main'))), 'Activity tells it', (await words(desk.locator('main'))).slice(0, 200))
      /* a phone's card and sheet */
      const p = await fresh(PHONE)
      await goQuote(p, Q8, '?edit=areas')
      const card = p.getByTestId('areas-card').filter({ hasText: 'Kitchen' }).first()
      const text = await words(card)
      ok(/Ceiling 11\.00 m²/.test(text) && !/Excluded:.*Ceiling/.test(text), 'the phone’s card: a line like Floor’s, not under Excluded', text)
      await shot(p, 'm9-cards-390')
      await card.locator('button').first().click(); await p.waitForTimeout(600)
      const sheet = p.getByTestId('areas-sheet')
      ok(await sheet.getByLabel(/^Ceiling · m²/).count() === 1 && await sheet.getByLabel(/^− Ceiling/).count() === 0, 'the sheet’s field, no minus')
      ok(!/Ceiling\s*− /.test(await words(sheet.getByTestId('areas-working-lines').first())), 'no working line for it')
      await shot(p, 'm9-sheet-390')
      ok(!(await sideways(p)), 'no sideways scroll at 390')
      await p.getByTestId('areas-sheet-done').click(); await p.waitForTimeout(200)
      await p.getByTestId('areas-more').click(); await p.waitForTimeout(400)
      ok(await p.getByRole('menuitem', { name: 'Other measurements' }).count() === 1 || /Other measurements/.test(await words(p.locator('body'))), 'the phone’s ⋮ row reads the same')
      await p.context().close()
    })

    /* ── the lead page ── */
    await step('the lead page’s rooms line, at every width', async () => {
      sql(`update leads set area_measures = null where id = '${LEAD8}'; update lead_rooms set extra_json = null where lead_id = '${LEAD8}'`)
      for (const [o, n] of [[DESK, '1440'], [PHONE, '390'], [TABLET, '768']]) {
        const p = await fresh(o)
        await p.goto(`${BASE}/leads/${LEAD8}`); await settle(p, 1000)
        const line = p.getByTestId('info-home-areas').first()
        if (!(await line.isVisible().catch(() => false))) { const more = p.getByRole('button', { name: /View details/ }).first(); if (await more.count()) { await more.click(); await p.waitForTimeout(500) } }
        ok(/6 rooms/.test(await words(p.getByTestId('info-home-areas').first())) && /Changed in a quote’s Measurements section/.test(await words(p.getByTestId('info-home-areas').first())), `${n}: its words`, await words(p.getByTestId('info-home-areas').first()))
        await p.context().close()
      }
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 3))
  } finally {
    /* put back what it changed */
    try { sql(`delete from contracts where id in ('c9m-a', 'c9m-b')`) } catch { /* nothing inserted */ }
    sql(`delete from lead_rooms where lead_id in ('${LEAD8}', '${LEAD1}'); delete from quote_items where quote_id in ('${Q8}', '${Q1}');`)
    execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${keepFile}"`); fs.unlinkSync(keepFile)
    const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
    for (const l of JSON.parse(KEEP.leads || '[]')) sql(`update leads set ${Object.entries(l).filter(([k]) => k !== 'id').map(([k, v]) => `${k} = ${lit(v)}`).join(', ')} where id = '${l.id}'`)
    for (const q of JSON.parse(KEEP.quotes || '[]')) sql(`update quotes set ${Object.entries(q).filter(([k]) => k !== 'id').map(([k, v]) => `${k} = ${lit(v)}`).join(', ')} where id = '${q.id}'`)
    sql(`delete from lead_events where rowid > ${KEEP.events}; delete from notifications where rowid > ${KEEP.notes};`)
    as(KEEP.you); putSetting('quote_approval', KEEP.approval); putSetting('cost_visibility', KEEP.costs)
    await browser.close()
  }
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
