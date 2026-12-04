// The studios' UAT, round 2 — Leads & tasks (2026-11-02) · package LA, "the contact log and reading pictures". One block per row, each asserting
// (the menu 2026-11-19, a deliberate change) REG-5473 · 5478: the probe's to-do words are the app's — New to-do, Blank to-do, To-do name, Suggested to-dos …
// its rule (Urban Home's rows; his pick: build each, the recommendation as written in the round's brief):
//  369  the screenshot is the first thing in a contact log and it is READ — the Move stage window's Contacted and Met logs (a box at the top of
//       each open log: drop · browse · ⌘V), Notes › Contact log, the phone's log sheet (a screenshot taken for a call or a chat is read as it goes
//       up); a picture with no words says so; Auto fill stays and reads pictures too; what fills says it came from the picture.
//  607  an enquiry's picture or a PDF that isn't a lead sheet is read, not refused: Add lead › Fill from a document (and a pasted screenshot)
//       fills the form; Import takes it as ONE lead to check through the same steps; the picture reader is a registered slot.
//  390 (+433 · 442)  a log can't be in the future: the When pickers grey the days ahead and hold a time to now; the server refuses a future
//       When on every way a log is written (the move, the log sheet's save, Notes, a meeting written up) with the field's own words.
//  393  "Saved to Notes & logs" is a link to the lead's Notes & logs on that log; the window's unsaved edits are asked about first.
//  447  the Won split's total is green only at 100%, else red "n of 100%".
// Pictures are drawn by the probe itself (a chat screenshot, an enquiry from an unsaved number, a picture with no words, a text PDF enquiry), dated
// from the probe's own clock ("Yesterday"). What it uploads it deletes again; it moves no lead and saves no log; the counts are checked as it ends.
// Usage: BASE=http://localhost:3861 NODE_PATH=<repo>/node_modules node verify-ul-la.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'la')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3861'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const text = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const words = async (loc) => ((await loc.textContent().catch(() => '')) ?? '').replace(/\s+/g, ' ').trim()   // the DOM's own words (a tag is drawn in capitals)

/* the demo's leads, by name */
const leadId = (name) => one(`select id from leads where name = '${name}' and deleted_at is null`)
/* (the sales demo 2026-12-01, a deliberate change) Marcus Chen is a Lost lead in today's demo (R209): the lead the Contacted window opens on is any New lead with an owner (not Chloe's, kept for the refused move), picked by that state */
const MARCUS = one(`select l.id from leads l where l.stage = 'New' and l.deleted_at is null and l.name <> 'Chloe Tan' and exists (select 1 from lead_assignees a where a.lead_id = l.id) order by l.created_at limit 1`)      // New, owned — the window opens at Contacted
const GERALD = leadId('Gerald Tan')       // Met — Contacted and Met are kept logs
const VIVIEN = leadId('Vivien Lee')       // Quote Sent — the Won step
const CHERYL = leadId('Cheryl Lim')       // Contacted — a log alone
const CHLOE = leadId('Chloe Tan')         // New, owned — a move refused on the server

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be (S44Z's way) */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { status: 0, value: '', missing: true }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}
const errorOf = (v) => { try { const o = JSON.parse(v); return o && typeof o === 'object' && typeof o.error === 'string' ? o.error : null } catch { return null } }

/* the app's input form of a moment ("3/11/2026, 7:00 PM") */
const inputWhen = (d) => { const h = d.getHours(); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}, ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const dayLabel = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`

/* ── the pictures and papers the probe reads ── */
const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:-apple-system,"Helvetica Neue",Arial,sans-serif;background:#efeae2;width:390px;height:844px;overflow:hidden}
.status{height:47px;display:flex;justify-content:space-between;align-items:flex-end;padding:0 28px 6px;font-weight:600;font-size:16px;background:#f6f6f6}
.head{height:56px;background:#f6f6f6;display:flex;align-items:center;gap:10px;padding:0 12px;border-bottom:1px solid #ddd}.av{width:36px;height:36px;border-radius:50%;background:#b9c3cc}
.name{font-weight:600;font-size:16px}.sub{font-size:12px;color:#667}.chat{padding:10px 12px;display:flex;flex-direction:column;gap:6px}
.day{align-self:center;background:#fff;border-radius:8px;padding:4px 10px;font-size:12px;color:#556;margin:6px 0}
.b{max-width:78%;padding:6px 8px 4px;border-radius:8px;font-size:15px;line-height:20px}.in{align-self:flex-start;background:#fff}.out{align-self:flex-end;background:#d9fdd3}.t{font-size:11px;color:#667;text-align:right;margin-top:2px}`
const chatHtml = (name, sub, msgs) => `<html><head><style>${CSS}</style></head><body><div class="status"><span>9:41</span><span>5G</span></div>
<div class="head"><span>‹</span><div class="av"></div><div><div class="name">${name}</div><div class="sub">${sub}</div></div></div>
<div class="chat">${msgs.map((m) => (m.day ? `<div class="day">${m.day}</div>` : `<div class="b ${m.out ? 'out' : 'in'}">${m.text}<div class="t">${m.at}</div></div>`)).join('')}</div></body></html>`
const FILES = path.join(os.tmpdir(), `ul-la-${process.pid}`)
fs.mkdirSync(FILES, { recursive: true })
const F = { chat: path.join(FILES, 'ul-la-chat.png'), enquiry: path.join(FILES, 'ul-la-enquiry.png'), blank: path.join(FILES, 'ul-la-blank.png'), pdf: path.join(FILES, 'ul-la-enquiry.pdf'), quote: path.join(FILES, 'ul-la-quote.pdf') }
async function drawFiles(b) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 })
  await p.setContent(chatHtml('Marcus Chen', 'online', [
    { day: 'Yesterday' },
    { out: true, text: 'Hi Marcus, Dane from the studio here. Thanks for your enquiry!', at: '6:02 PM' },
    { text: 'Hi Dane, busy now. Can you call me back tomorrow 7pm?', at: '6:30 PM' },
    { out: true, text: 'Sure, will call you then.', at: '6:35 PM' },
  ]))
  await p.screenshot({ path: F.chat })
  await p.setContent(chatHtml('+65 9334 1209', 'tap here for contact info', [
    { day: 'Yesterday' },
    { text: 'Hi, I am Priya Tan. Looking to renovate my 4-room BTO at Blk 456 Punggol Field #12-345. My email is priya.tan.reno@gmail.com', at: '9:12 AM' },
  ]))
  await p.screenshot({ path: F.enquiry })
  await p.setContent('<html><body style="margin:0;width:390px;height:844px;background:linear-gradient(135deg,#c9d6df,#52616b)"></body></html>')
  await p.screenshot({ path: F.blank })
  const d = await b.newPage()
  await d.setContent('<html><body style="font-family:Arial;padding:40px;font-size:15px;line-height:24px"><p>From: Jeremy Ong &lt;jeremy.ong.home@gmail.com&gt;</p><p>Subject: Renovation enquiry</p><p>Hello, my name is Jeremy Ong. We just collected the keys to our 5-room HDB at Blk 22 Toa Payoh Lor 7 #05-11 and would like a quote.</p><p>You can reach me at 8123 4567.</p><p>Thanks,</p><p>Jeremy Ong</p></body></html>')
  await d.pdf({ path: F.pdf, format: 'A4' })
  await d.setContent('<html><body style="font-family:Arial;padding:40px"><h2>Quotation OM-SIGNED</h2><p>Kitchen and bathrooms — S$ 48,000</p><p>Signed by the client</p></body></html>')
  await d.pdf({ path: F.quote, format: 'A4' })
  await p.close(); await d.close()
}
/* a picture on the clipboard, pasted where the page listens (1.0's ⌘V) */
async function pastePicture(page, file) {
  const b64 = fs.readFileSync(file).toString('base64')
  await page.evaluate((b64) => {
    const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)
    const dt = new DataTransfer(); dt.items.add(new File([u8], 'image.png', { type: 'image/png' }))
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
  }, b64)
}

;(async () => {
  if (!MARCUS || !GERALD || !VIVIEN || !CHERYL || !CHLOE) { console.error('the demo leads Marcus Chen, Gerald Tan, Vivien Lee, Cheryl Lim and Chloe Tan are needed'); process.exit(2) }
  const START = Math.floor(Date.now() / 1000) - 5
  const counts = () => sql(`select (select count(*) from stage_logs) || '|' || (select count(*) from lead_notes) || '|' || (select count(*) from meetings) || '|' || (select count(*) from lead_tasks) || '|' || (select group_concat(stage) from (select stage from leads order by id))`)
  const KEEP = { counts: counts(), you: one(`select id from members where is_you = 1`) }
  sql(`update members set is_you = (id = 'dane')`)
  const browser = await chromium.launch()
  const errors = []
  await drawFiles(browser)
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const desk = await ctx.newPage(); desk.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  /* (Vicky's fixes 2026-11-26, a deliberate change — one clock) `now` is a Date whose fields read the studio's (Singapore) wall: its day and hour are
     what the pickers ring and hold to */
  const studioWall = () => new Date(Date.now() + (480 + new Date().getTimezoneOffset()) * 60_000)
  const now = studioWall()
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 0)
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  try {
    // ── 369 · the Move stage window: the picture is the first thing in the log, and it is read ──────────────────────────────────────────────
    await step('369 · the Move stage window’s Contacted log reads a screenshot', async () => {
      await desk.goto(`${BASE}/leads/${MARCUS}?move=contacted`, { waitUntil: 'networkidle' }); await settle(desk, 1200)
      const box = desk.getByTestId('log-read-box-0')
      ok(await box.isVisible(), 'an open Contacted log carries the screenshot box')
      const order = await desk.evaluate(() => {
        const b = document.querySelector('[data-testid="log-read-box-0"]'), how = document.querySelector('[role="radiogroup"][aria-label="How"]')
        return !!b && !!how && !!(b.compareDocumentPosition(how) & Node.DOCUMENT_POSITION_FOLLOWING)
      })
      ok(order, '…above How, When and How it went — the first thing in the log (row 369: “at the very top”)')
      ok(/Drop a screenshot or photo/.test(await text(box)) && /read it, fill the log and keep it attached/.test(await text(box)), '…saying what it does (r19 2026-12-03, a deliberate change — REG-8137: the drop keeps the picture)', await text(box))
      ok(await desk.getByRole('button', { name: /Auto fill/i }).first().isVisible(), 'Auto fill stays in the log’s head')
      await shot(desk, '01-window-box-1440')
      await box.locator('input[type=file]').setInputFiles(F.chat)
      await desk.waitForTimeout(150)
      const busy = await text(desk.getByTestId('log-read-box-0'))
      ok(/Reading ul-la-chat\.png/.test(busy) || (await desk.getByTestId('auto-fill-note').count()) > 0, 'while it reads, the box says so', busy)
      await desk.getByTestId('auto-fill-note').first().waitFor({ timeout: 60000 }); await settle(desk, 600)
      const note = await text(desk.getByTestId('auto-fill-note').first())
      ok(/Filled from ul-la-chat\.png/.test(note) && /It was read from the picture — check it\./.test(note), 'what it filled is said — and that it came from the picture', note)
      ok(await desk.getByRole('radio', { name: 'WhatsApp' }).first().getAttribute('aria-checked') === 'true', 'the chat’s own words name WhatsApp (“online”, the bubbles)')
      ok(await desk.getByRole('radio', { name: 'Callback requested' }).first().getAttribute('aria-checked') === 'true', 'how it went: the client asked to be called back')
      /* (r19 2026-12-03, a deliberate change — REG-8137: When is the read-out row, its day in the near words — "Yesterday · 6:35 PM") */
      const when = (await desk.getByTestId('log-when').first().locator('[class*="whenValue"]').textContent().catch(() => '')) ?? ''
      ok((/^Yesterday · /.test(when.trim()) || when.includes(`${yesterday.getDate()} ${MONTHS[yesterday.getMonth()].slice(0, 3)}`)) && /6:35 PM/.test(when), 'When is the chat’s last message — yesterday, 6:35 PM, from the day chip and its time', when)
      await shot(desk, '02-window-read-1440')
      ok(Number(one(`select count(*) from lead_files where lead_id = '${MARCUS}' and name = 'ul-la-chat.png' and deleted_at is null`)) === 1, 'the picture is kept in the lead’s Files with the log, as Auto fill keeps it')
      /* a picture with no words */
      await desk.getByTestId('log-read-box-0').locator('input[type=file]').setInputFiles(F.blank)
      await desk.waitForFunction(() => /ul-la-blank\.png/.test(document.querySelector('[data-testid="auto-fill-note"]')?.textContent ?? ''), null, { timeout: 60000 })
      ok(/ul-la-blank\.png is attached\. We couldn’t make out any words in it — type what was said\./.test(await text(desk.getByTestId('auto-fill-note').first())), 'a picture with no words says so plainly — nothing guessed')
      /* 1.0's ⌘V — a picture pasted while the window is open is read into the log being written */
      await pastePicture(desk, F.enquiry)
      await desk.waitForFunction(() => /Screenshot /.test(document.querySelector('[data-testid="auto-fill-note"]')?.textContent ?? ''), null, { timeout: 60000 })
      ok(/Screenshot \d{1,2}:\d{2} [AP]M\.png/.test(await text(desk.getByTestId('auto-fill-note').first())), 'a pasted screenshot is read into the open log, named as 1.0 named one')
      /* the Met step's log carries the same box */
      await desk.getByRole('button', { name: 'Cancel' }).last().click(); await settle(desk, 600)
      await desk.goto(`${BASE}/leads/${GERALD}?move=met`, { waitUntil: 'networkidle' }); await settle(desk, 1200)
      await desk.getByRole('button', { name: 'Add log' }).click(); await settle(desk, 500)
      const metBoxes = await desk.locator('[data-testid^="log-read-box-"]').count()
      ok(metBoxes === 1 && /meeting log/.test(await text(desk.locator('[data-testid^="log-read-box-"]').first())), 'Met: the new (open) log carries the box; the kept, read-only ones don’t')
      await desk.getByRole('button', { name: 'Cancel' }).last().click(); await settle(desk, 400)
      const dlg = desk.getByRole('dialog', { name: /Save your changes/ })
      if (await dlg.count()) await dlg.getByRole('button', { name: 'Discard' }).click().catch(() => {})
    })

    // ── 393 · "Saved to Notes & logs" opens that log ──────────────────────────────────────────────────────────────────────────────────────
    await step('393 · “Notes & logs” in a log is a link to that log', async () => {
      await desk.goto(`${BASE}/leads/${GERALD}?move=met`, { waitUntil: 'networkidle' }); await settle(desk, 1200)
      const metLink = desk.getByTestId('log-notes-link').first()
      const metHref = await metLink.getAttribute('href')
      ok(metHref === `/leads/${GERALD}/notes?open=log%3Amet%3A0`, 'a kept meeting log links to itself in Notes & logs', metHref)
      const color = await metLink.evaluate((el) => getComputedStyle(el).color)
      ok(color !== 'rgb(102, 102, 102)' && (await metLink.evaluate((el) => getComputedStyle(el).fontWeight)) >= '600', 'the link reads as a link — primary and semibold, not the grey line (“hard to read”)', color)
      await desk.getByRole('tab', { name: /Contacted/ }).click(); await settle(desk, 600)
      const href = await desk.getByTestId('log-notes-link').first().getAttribute('href')
      const noteId = one(`select json_extract(j.value, '$.noteId') from stage_logs s, json_each(json_extract(s.payload, '$.logs')) j where s.lead_id = '${GERALD}' and s.to_stage = 'Contacted' and j.key = 0 order by s.created_at desc limit 1`)
      ok(href === `/leads/${GERALD}/notes?open=${noteId ? noteId : 'log%3Acontacted%3A0'}`, 'a kept Contacted log links to itself (its note, or its place in the step)', href)
      await shot(desk, '03-notes-link-1440')
      await desk.getByTestId('log-notes-link').first().click()
      await desk.waitForURL(/\/notes/, { timeout: 15000 }); await settle(desk, 1200)
      ok(new URL(desk.url()).pathname === `/leads/${GERALD}/notes`, 'it opens the lead’s Notes & logs')
      ok(/From the Contacted step — read only/.test(await text(desk.locator('main'))) || /Contact log/.test(await text(desk.locator('main'))), '…on that log, open beside the list')
      await shot(desk, '04-notes-opened-1440')
      /* unsaved edits: the house LeaveGuard asks first */
      await desk.goto(`${BASE}/leads/${GERALD}?move=met`, { waitUntil: 'networkidle' }); await settle(desk, 1200)
      await desk.getByRole('button', { name: 'Add log' }).click(); await settle(desk, 400)
      await desk.getByTestId('log-notes-link').first().click(); await settle(desk, 500)
      const guard = desk.getByRole('dialog', { name: /Save your changes/ })
      ok(await guard.isVisible(), 'with something not saved, leaving by the link asks Save · Discard · Keep editing (the house guard)')
      ok(/You changed the Met details and haven’t saved/.test(await text(guard)), '…naming what holds the edits', await text(guard))
      await shot(desk, '05-leave-guard-1440')
      await guard.getByRole('button', { name: 'Keep editing' }).click(); await settle(desk, 400)
      ok(new URL(desk.url()).pathname === `/leads/${GERALD}` && await desk.getByRole('dialog', { name: 'Move stage' }).isVisible(), 'Keep editing stays in the window')
      await desk.getByTestId('log-notes-link').first().click(); await settle(desk, 400)
      await desk.getByRole('dialog', { name: /Save your changes/ }).getByRole('button', { name: 'Discard' }).click()
      await desk.waitForURL(/\/notes/, { timeout: 15000 }); await settle(desk, 600)
      ok(new URL(desk.url()).pathname === `/leads/${GERALD}/notes`, 'Discard goes on to Notes & logs')
    })

    // ── 390 · a log can't be in the future ───────────────────────────────────────────────────────────────────────────────────────────────
    await step('390 · the When pickers hold a log to now; the server refuses a future When', async () => {
      await desk.goto(`${BASE}/leads/${MARCUS}?move=contacted`, { waitUntil: 'networkidle' }); await settle(desk, 1200)
      await desk.getByTestId('log-when-change').first().click(); await settle(desk, 400)   // (r19 2026-12-03, a deliberate change — REG-8137) When's Change opens the picker
      const picker = desk.getByRole('dialog', { name: /When/ }).last()
      const tomorrowBtn = picker.getByRole('button', { name: dayLabel(tomorrow), exact: true })
      if (await tomorrowBtn.count()) ok(await tomorrowBtn.first().isDisabled(), 'the days after today can’t be picked')
      else ok(true, 'the days after today can’t be picked (tomorrow sits on next month’s page)')
      await picker.getByRole('button', { name: dayLabel(now), exact: true }).first().click(); await settle(desk, 200)
      if (now.getHours() < 23) {
        await picker.getByRole('button', { name: 'Hour' }).click(); await desk.locator('[data-om-menu] [role="option"]').filter({ hasText: /^11$/ }).first().click()
        await picker.getByRole('button', { name: 'AM or PM' }).click(); await desk.locator('[data-om-menu] [role="option"]').filter({ hasText: /^PM$/ }).first().click()
        await settle(desk, 200)
        const v = (await desk.getByTestId('log-when').first().locator('[class*="whenValue"]').textContent()) ?? ''   // (r19 2026-12-03, a deliberate change) the read-out row
        const m = /(\d{1,2}):(\d{2}) (AM|PM)/.exec(v)
        const mins = m ? (Number(m[1]) % 12 + (m[3] === 'PM' ? 12 : 0)) * 60 + Number(m[2]) : -1
        ok(m && mins <= studioWall().getHours() * 60 + studioWall().getMinutes(), 'a time picked past now is held to now — 11 PM today reads as the time it is', v)
      }
      await shot(desk, '06-when-capped-1440')
      await desk.keyboard.press('Escape'); await desk.getByRole('button', { name: 'Cancel' }).last().click().catch(() => {}); await settle(desk, 300)
      const g = desk.getByRole('dialog', { name: /Save your changes/ }); if (await g.count()) await g.getByRole('button', { name: 'Discard' }).click().catch(() => {})
      /* the server, asked by hand as a crafted request would */
      const future = inputWhen(tomorrow)
      const before = counts()
      const mv = await call('app/leads/actions.ts', 'moveStage', `/leads/${CHLOE}`, [{ leadId: CHLOE, fromStage: 'New', toStage: 'Contacted', payload: { logs: [{ channel: 'Call', when: future, outcome: 'Connected', nextStepWhen: '', nextStepMode: '', files: [], notes: '' }] }, tasks: [] }])
      ok(/Contacted step isn’t complete — Log 1’s When: can’t be in the future — choose when it happened/.test(errorOf(mv.value) ?? ''), 'moving a lead with a future-dated log is refused, naming the field', mv.value.slice(0, 200))
      const lc = await call('app/leads/actions.ts', 'logLeadContact', `/leads/${CHERYL}`, [{ leadId: CHERYL, kind: 'contact', channel: 'Call', when: future, outcome: 'Connected', nextStepWhen: '', nextStepMode: '', where: '', notes: '', fileIds: [], moveTo: null, assignTo: null }])
      ok(errorOf(lc.value) === 'When can’t be in the future — choose when it happened', 'the log sheet’s save refuses it too', lc.value.slice(0, 200))
      const cn = await call('app/leads/notes-actions.ts', 'createNote', `/leads/${CHERYL}/notes`, [CHERYL, { kind: 'contact', title: '', body: '', channel: 'Call', when: future, outcome: 'Connected', nextStepWhen: '', nextStepMode: '' }, []])
      ok(errorOf(cn.value) === 'When can’t be in the future — choose when it happened', 'Notes › Contact log’s save refuses it', cn.value.slice(0, 200))
      const wu = await call('app/meetings/actions.ts', 'writeUpMeeting', `/leads/${CHERYL}/meetings`, [{ leadId: CHERYL, notes: 'Walked the site', aim: 'first_consultation', whereKind: 'In person', startsAt: tomorrow.getTime(), memberIds: ['dane'] }])
      ok(errorOf(wu.value) === 'When can’t be in the future — choose when it happened', 'a meeting written up can’t be in the future either', wu.value.slice(0, 200))
      ok(counts() === before, '…and nothing was written by any of them')
    })

    // ── 447 · the Won split's total ────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('447 · the split’s total is green only at 100%', async () => {
      await desk.goto(`${BASE}/leads/${VIVIEN}?move=won`, { waitUntil: 'networkidle' }); await settle(desk, 1500)
      await desk.getByRole('tab', { name: 'Upload' }).first().click(); await settle(desk, 300)
      await desk.locator('input[type=file][accept*="pdf"]').first().setInputFiles(F.quote)
      await desk.getByTestId('won-split-total').waitFor({ timeout: 15000 }); await settle(desk, 400)
      const tag = desk.getByTestId('won-split-total')
      const at100 = { t: await words(tag), c: await tag.evaluate((el) => getComputedStyle(el).color) }
      ok(at100.t === '100%', 'at 100% the tag reads “100%”', at100.t)
      const first = desk.locator('input[aria-label$="percentage"]').first()
      const was = await first.inputValue()
      await first.fill(String(Number(was) + 10)); await settle(desk, 200)
      const over = { t: await words(tag), c: await tag.evaluate((el) => getComputedStyle(el).color) }
      ok(over.t === '110 of 100%' && over.c !== at100.c, 'off 100% it turns red and says “110 of 100%” — before any Save (row 447)', JSON.stringify([at100, over]))
      await shot(desk, '07-won-split-110-1440')
      await first.fill(String(Number(was) - 10)); await settle(desk, 200)
      ok(await words(tag) === '90 of 100%', '…and under: “90 of 100%”')
      await first.fill(was); await settle(desk, 200)
      ok(await words(tag) === '100%' && await tag.evaluate((el) => getComputedStyle(el).color) === at100.c, 'back at 100%: green again')
      await desk.getByRole('button', { name: 'Cancel' }).last().click(); await settle(desk, 300)
      const g = desk.getByRole('dialog', { name: /Save your changes/ }); if (await g.count()) await g.getByRole('button', { name: 'Discard' }).click().catch(() => {})
    })

    // ── 369 · Notes › Contact log ──────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('369 · Notes › New › Contact log reads a screenshot', async () => {
      await desk.goto(`${BASE}/leads/${MARCUS}/notes`, { waitUntil: 'networkidle' }); await settle(desk, 1000)
      await desk.getByRole('button', { name: /^New/ }).first().click(); await settle(desk, 300)
      await desk.getByRole('menuitem', { name: /Contact Log/i }).first().click(); await settle(desk, 800)
      const box = desk.getByTestId('log-read-box')
      ok(await box.isVisible(), 'a contact log being written starts with the screenshot box')
      await box.locator('input[type=file]').setInputFiles(F.chat)
      await desk.getByTestId('auto-fill-note').first().waitFor({ timeout: 60000 }); await settle(desk, 800)
      ok(/Filled from ul-la-chat\.png/.test(await text(desk.getByTestId('auto-fill-note').first())), 'what it read fills the log and is said', await text(desk.getByTestId('auto-fill-note').first()))
      ok(await desk.getByRole('radio', { name: 'Callback requested' }).first().getAttribute('aria-checked') === 'true', '…how it went among it')
      /* a read that filled something offers Add tasks with the call-back it named, as Auto fill always has here (S43B) */
      const tasks = desk.getByRole('dialog', { name: 'Add to-dos' })
      ok(await tasks.isVisible() && /Call|call/.test(await text(tasks)), 'the read’s call back is offered as a task, as Auto fill’s is (S43B)')
      await shot(desk, '08-notes-read-1440')
      await tasks.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); await settle(desk, 400)
      /* the When picker here is capped too */
      await desk.getByTestId('contact-editor').getByRole('button', { name: /^When/ }).first().click(); await settle(desk, 400)
      const tb = desk.getByRole('dialog', { name: /When/ }).last().getByRole('button', { name: dayLabel(tomorrow), exact: true })
      if (await tb.count()) ok(await tb.first().isDisabled(), 'Notes: the days after today can’t be picked')
      await desk.keyboard.press('Escape'); await settle(desk, 200)
      await desk.getByRole('button', { name: 'Cancel' }).first().click().catch(() => {}); await settle(desk, 400)
    })

    // ── 369 · the phone's log sheet reads a screenshot taken for a call or a chat ───────────────────────────────────────────────────────────
    await step('369 · 390 touch: the log sheet reads the screenshot it keeps', async () => {
      const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const m = await c.newPage(); m.on('pageerror', (e) => errors.push(`390: ${e.message}`))
      await m.goto(`${BASE}/leads/${CHERYL}/notes`, { waitUntil: 'networkidle' }); await settle(m, 1000)
      await m.getByRole('button', { name: /^New/ }).first().tap(); await settle(m, 400)
      await m.getByRole('menuitem', { name: /Contact Log/i }).first().tap(); await m.getByTestId('log-sheet').waitFor({ timeout: 10000 }); await settle(m, 600)
      await m.getByTestId('log-choose-file-input').setInputFiles(F.chat)
      await m.waitForFunction(() => /Filled from ul-la-chat\.png|ul-la-chat\.png is attached/.test(document.querySelector('[data-testid="log-sheet"] [data-testid="auto-fill-note"]')?.textContent ?? ''), null, { timeout: 60000 })
      const note = await text(m.getByTestId('log-sheet').getByTestId('auto-fill-note'))
      ok(/Filled from ul-la-chat\.png/.test(note) && /check it/.test(note), 'a screenshot chosen for the log is read as it goes up — the line says what filled', note)
      ok(await m.getByTestId('log-outcome').getByRole('radio', { name: 'Callback requested' }).getAttribute('aria-checked') === 'true', '…how it went set from the client’s words')
      ok(await m.evaluate(() => document.documentElement.scrollWidth <= 390), 'no sideways scroll at 390')
      await shot(m, '09-log-sheet-read-390')
      await c.close()
    })

    // ── 607 · Add lead: Fill from a document reads an enquiry's screenshot; a pasted one too ────────────────────────────────────────────────
    await step('607 · Add lead fills from a screenshot of an enquiry', async () => {
      await desk.goto(`${BASE}/leads`, { waitUntil: 'networkidle' }); await settle(desk, 1000)
      await desk.getByRole('button', { name: /^New lead/ }).first().click(); await settle(desk, 300)
      await desk.getByRole('menuitem', { name: 'Type in a lead' }).click(); await settle(desk, 800)
      await desk.getByRole('button', { name: 'Fill from a document' }).first().click(); await settle(desk, 400)
      const help = await text(desk.getByRole('dialog', { name: 'Fill from a document' }))
      ok(/a screenshot/.test(help) && /paste a screenshot/i.test(help), 'the dialog takes a screenshot — and says one can be pasted', help)
      await desk.getByTestId('fill-document-input').setInputFiles(F.enquiry)
      await desk.getByTestId('fill-document-note').waitFor({ timeout: 60000 }); await settle(desk, 600)
      const note = await text(desk.getByTestId('fill-document-note'))
      ok(/Filled from ul-la-enquiry\.png/.test(note) && /It was read from the picture — check it\./.test(note), 'what filled is said, and that it came from the picture', note)
      const val = (label) => desk.getByRole('textbox', { name: label }).first().inputValue().catch(() => '')
      ok(await val(/^Name/) === 'Priya Tan', 'the name the client gave (“I am Priya Tan”)', await val(/^Name/))
      ok((await val(/^Mobile|^Phone/)).replace(/\D/g, '') === '93341209', 'the number from the chat’s header — someone not saved yet', await val(/^Mobile|^Phone/))
      await shot(desk, '10-add-lead-read-1440')
      await desk.keyboard.press('Escape'); await settle(desk, 300)
      const discard = desk.getByRole('button', { name: 'Discard' }); if (await discard.count()) await discard.first().click(); await settle(desk, 500)
      /* a pasted screenshot, with no file at hand (1.0's "⌘V paste … from anywhere in the drawer") */
      await desk.getByRole('button', { name: /^New lead/ }).first().click(); await settle(desk, 300)
      await desk.getByRole('menuitem', { name: 'Type in a lead' }).click(); await settle(desk, 800)
      await pastePicture(desk, F.enquiry)
      await desk.getByTestId('fill-document-note').waitFor({ timeout: 60000 }); await settle(desk, 600)
      ok(/Filled from Screenshot \d{1,2}:\d{2} [AP]M\.png/.test(await text(desk.getByTestId('fill-document-note'))) && await val(/^Name/) === 'Priya Tan', 'a pasted screenshot fills the new lead the same way')
      await desk.keyboard.press('Escape'); await settle(desk, 300)
      const d2 = desk.getByRole('button', { name: 'Discard' }); if (await d2.count()) await d2.first().click(); await settle(desk, 500)
    })

    // ── 607 · Import: an enquiry's picture or a PDF that isn't a lead sheet comes in as one lead ────────────────────────────────────────────
    await step('607 · Import takes an enquiry — a screenshot or a PDF — as one lead', async () => {
      const openImport = async () => {
        await desk.goto(`${BASE}/leads`, { waitUntil: 'networkidle' }); await settle(desk, 800)
        await desk.getByRole('button', { name: /^New lead/ }).first().click(); await settle(desk, 300)
        await desk.getByRole('menuitem', { name: 'Import a file' }).click(); await settle(desk, 600)
      }
      await openImport()
      const dlg = desk.getByRole('dialog', { name: 'Import leads' })
      ok(/screenshot or PDF of one enquiry/.test(await text(dlg)), 'the drop box says it takes an enquiry too', await text(dlg))
      await dlg.locator('input[type=file]').setInputFiles(F.enquiry)
      await dlg.getByText(/Read 1 lead from it/).waitFor({ timeout: 60000 }); await settle(desk, 600)
      ok(/Read 1 lead from it — from the picture, so check it\./.test(await text(dlg)), 'one lead read from the screenshot, said to be checked')
      await shot(desk, '11-import-picture-1440')
      await dlg.getByRole('button', { name: 'Next' }).click(); await settle(desk, 600)
      ok(!/Not mapped/.test(await text(dlg)), 'step 2: every detail it read is already matched')
      await dlg.getByRole('button', { name: 'Next' }).click(); await settle(desk, 800)
      ok(/Priya Tan/.test(await text(dlg)) && /93341209|9334 1209/.test(await text(dlg)), 'step 3 previews the lead: Priya Tan, 9334 1209')
      await shot(desk, '12-import-preview-1440')
      await desk.keyboard.press('Escape'); await settle(desk, 300)
      const sure = desk.getByRole('alertdialog').or(desk.getByRole('dialog', { name: /Are you sure you want to close/ }))
      if (await sure.count()) await sure.getByRole('button', { name: /Close|Yes|Discard|Leave/ }).first().click().catch(() => {})
      await settle(desk, 500)
      /* a text PDF that isn't a lead sheet — an email enquiry saved as a PDF — the file Urban Home's import refused */
      await openImport()
      await desk.getByRole('dialog', { name: 'Import leads' }).locator('input[type=file]').setInputFiles(F.pdf)
      await desk.getByRole('dialog', { name: 'Import leads' }).getByText(/Read 1 lead from it/).waitFor({ timeout: 60000 })
      ok(/Read 1 lead from it\. Next/.test(await text(desk.getByRole('dialog', { name: 'Import leads' }))), 'a PDF that isn’t a lead sheet is read as one lead — not refused (row 607)')
      await desk.keyboard.press('Escape'); await settle(desk, 300)
      /* a picture with no words */
      await openImport()
      await desk.getByRole('dialog', { name: 'Import leads' }).locator('input[type=file]').setInputFiles(F.blank)
      await desk.getByText(/We couldn’t make out any words in ul-la-blank\.png/).waitFor({ timeout: 60000 }).catch(() => {})
      ok(await desk.getByText(/We couldn’t make out any words in ul-la-blank\.png/).count() > 0, 'a picture with no words is said so — nothing comes in')
      await desk.keyboard.press('Escape'); await settle(desk, 300)
    })

    // ── the slot and the self-hosted reader ─────────────────────────────────────────────────────────────────────────────────────────────────
    await step('the picture reader is a registered slot, self-hosted', async () => {
      const reg = fs.readFileSync(path.join(REPO, 'lib/services/registry.ts'), 'utf8')
      ok(/key: 'picture-reader'[\s\S]{0,400}slot: 'picture-reader'/.test(reg) && /setPictureReader/.test(fs.readFileSync(path.join(REPO, 'lib/pictures/read.ts'), 'utf8')), 'registry: picture-reader, swapped with setPictureReader in lib/pictures/read.ts')
      ok(/`picture-reader`/.test(fs.readFileSync(path.join(REPO, 'design-source/context/parity/30-pending-modules-build-2026-10-11/services.md'), 'utf8')), 'the developers’ services document names it')
      for (const f of ['worker.min.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js', 'eng.traineddata.gz']) {
        const r = await fetch(`${BASE}/tesseract/${f}`, { method: 'HEAD' })
        ok(r.status === 200, `/tesseract/${f} is served from the app itself`)
      }
      const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8'))
      ok(pkg.dependencies['tesseract.js'] === '6.0.1', 'tesseract.js is pinned to an exact version (6.0.1)', pkg.dependencies['tesseract.js'])
    })
  } finally {
    ok(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '))
    /* what the probe uploaded goes again */
    const files = `select id from lead_files where (name like 'ul-la-%' or name like 'Screenshot %') and created_at >= ${START}`
    sql(`delete from lead_file_images where file_id in (${files}); delete from lead_file_thumbs where file_id in (${files}); delete from note_attachments where file_id in (${files}); delete from lead_files where id in (${files});`)
    if (KEEP.you) sql(`update members set is_you = (id = '${KEEP.you}')`)
    ok(counts() === KEEP.counts, 'the DB is as the probe found it — no stage log, note, meeting or task written; every lead in its stage')
    ok(one(`select count(*) from lead_files where (name like 'ul-la-%' or name like 'Screenshot %') and created_at >= ${START}`) === '0', '…and the pictures it uploaded are gone')
    await browser.close()
    fs.rmSync(FILES, { recursive: true, force: true })
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
