// (the sales demo 2026-11-30, lane P) projects · portal · Finance · Reports · Meetings · the Dashboard — the rules, not the words
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const [,, PORT, DB, SHOTS] = process.argv
const BASE = `http://localhost:${PORT}`
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q}"`).toString().trim()
const counts = () => sql(`select group_concat(name) from sqlite_master where type='table' and name not like 'sqlite_%'`).split(',').map((t) => `${t}:${sql(`select count(*) from ${t}`)}`).join('|')
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`) }
const num = (s) => Number(String(s).replace(/[^0-9.]/g, ''))
;(async () => {
  const before = counts(), maxSess = Number(sql('select coalesce(max(rowid),0) from portal_sessions')), maxPrev = Number(sql('select coalesce(max(rowid),0) from portal_previews'))
  const browser = await chromium.launch({ channel: 'chrome' })
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const p = await desk.newPage()
  const go = async (pg, path) => { await pg.goto(BASE + path, { waitUntil: 'networkidle' }); for (const t of ['Got it', 'Not now']) { const b = pg.getByRole('button', { name: t }).first(); if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}) } await pg.waitForTimeout(700) }
  const body = async (pg) => (await pg.locator('body').innerText()).replace(/\u00a0/g, ' ')
  const BEN = sql(`select id from projects where number='P-2026-002'`), AISHA = sql(`select id from projects where number='P-2026-003'`), MARC = sql(`select id from projects where number='P-2026-004'`), RYAN = sql(`select id from projects where number='P-2026-001'`)

  // F3 — one "to collect", one "overdue"
  await go(p, '/dashboard'); const dash = await body(p)
  const dTile = dash.match(/To collect\s+S\$ ([0-9.]+)K\s+(\d+) invoices? · S\$ ([0-9.]+)K overdue/)
  await go(p, '/company/finance/todo'); const fin = await body(p)
  const fHead = fin.match(/S\$ ([0-9,]+) to collect on (\d+) invoices? · S\$ ([0-9,]+) overdue/)
  ok(!!dTile && !!fHead, 'F3 the Dashboard tile and Finance’s collect head both read "to collect on n invoices · overdue"')
  if (dTile && fHead) {
    ok(Math.abs(num(dTile[1]) * 1000 - num(fHead[1])) < 100 && dTile[2] === fHead[2], `F3 one to-collect figure (${dTile[1]}K · ${dTile[2]} = ${fHead[1]} · ${fHead[2]})`)
    ok(Math.abs(num(dTile[3]) * 1000 - num(fHead[3])) < 100, `F3 one overdue figure (${dTile[3]}K = ${fHead[3]})`)
  }
  ok(/ready to send/.test(fin.slice(fin.indexOf('to collect on'), fin.indexOf('to collect on') + 160)), 'F3 drafts ready to send are their own line, not in to collect')

  // F4 — the Overview's Collected is the Payments tab's figure; outside-contract said apart
  await go(p, `/projects/${BEN}/money`); const bm = (await body(p)).match(/S\$ ([0-9,]+) collected of/)
  await go(p, `/projects/${BEN}`); const bo = await body(p)
  ok(!!bm && bo.replace(/\u00a0/g, ' ').includes(`S$ ${bm[1]}`), 'F4 Overview’s Collected = the Payments tab’s figure')
  await go(p, `/projects/${AISHA}`); ok(/outside the\s+contract/.test(await body(p)), 'F4 outside-contract invoices are said apart')

  // F7 — All to-dos carries no count
  await go(p, `/projects/${BEN}/tasks`); ok(!/All to-dos\s*·\s*\d/.test(await body(p)), 'F7 "All to-dos" carries no count')

  // F14 — Esc with nothing open never leaves a record page
  await go(p, `/projects/${BEN}`); const here = p.url(); await p.locator('body').click({ position: { x: 700, y: 300 } }); await p.keyboard.press('Escape'); await p.waitForTimeout(800)
  ok(p.url() === here, 'F14 Esc with nothing open stays on the project')

  // F16 — on hold, say the hold
  await go(p, '/projects'); const hold = p.getByTestId('stage-hold').first()
  ok(await hold.isVisible().catch(() => false), 'F16 an on-hold project’s row has its hold tag')
  const holdRow = await p.locator('tr, [role="row"], [data-kb-row]').filter({ has: hold }).first().innerText().catch(() => '')
  ok(/On hold/.test(holdRow) && !/in \d+ days/.test(holdRow), 'F16 the held row names no "Next milestone in n days"')

  // F26 — the milestone drawer folds colour / payment / waiting under More
  await go(p, `/projects/${RYAN}/schedule`); await p.getByText('Painting', { exact: true }).first().click(); await p.waitForTimeout(1200)
  const fold = p.getByTestId('panel-more-fold')
  ok((await fold.count()) === 1 && (await fold.getAttribute('aria-expanded')) === 'false', 'F26 the drawer has one "More", closed when nothing is set')
  await fold.click(); await p.waitForTimeout(400); ok(/Bar colour/.test(await body(p)), 'F26 More opens the bar colour')
  await p.screenshot({ path: `${SHOTS}/p-milestone.png` }); await p.keyboard.press('Escape')

  // F21 — Write with AI on an untouched message says one line
  await go(p, `/projects/${MARC}/money`); await p.getByRole('button', { name: 'Send', exact: true }).first().click(); await p.waitForTimeout(1200)
  await p.getByRole('button', { name: /Write with AI/ }).first().click(); await p.waitForTimeout(600)
  const menu = await p.getByRole('menu').innerText().catch(() => '')
  ok(/already reads well/.test(menu) && !/Nothing to fix/.test(menu), 'F21 an untouched message gets one line, not three greyed rows')
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape')

  // F10 · F13 · W-13 — Meeting Copilot: a sample, no "prototype", the checklist under the notes
  const held = sql(`select id from meetings where status='held' limit 1`)
  await go(p, `/meetings/${held}`); const mt = await body(p)
  /* the sample is in the LIVE room's notes bar; starting a meeting spends credits and writes the ledger, so the probe checks the handle in the room and the ghost (the live play was walked by hand) */
  const room = require('fs').readFileSync(require('path').join(__dirname, '../../../components/meetings/room/meeting-room.tsx'), 'utf8')
  ok(/data-testid="notes-sample"/.test(room) && /playSample/.test(room), 'F10 the live room carries a one-press "Play a sample conversation" (notes-sample)')
  ok(!/prototype/i.test(mt), 'F10 no "prototype" in the Copilot room')
  await p.screenshot({ path: `${SHOTS}/p-copilot.png`, fullPage: true })

  // A1-11 — going quiet opens the list filtered to exactly those leads; open = Reports › Sales' open
  await go(p, '/dashboard'); const pipe = await body(p)
  const quiet = pipe.match(/(\d+) going quiet/), open = pipe.match(/Pipeline\s+(\d+) open/)
  /* (the landing 2026-12-01) the rule, whatever the base holds: R210 re-dated the open leads' contacts, so the base may hold no quiet lead —
     then the card says nothing of it and the scope lists none */
  ok(!!open, 'A1-11 the Pipeline shows "n open"')
  if (quiet) {
    await p.getByText(/going quiet/).first().click(); await p.waitForTimeout(1500)
    ok(/scope=quiet/.test(p.url()), 'A1-11 "n going quiet" opens the Leads list filtered to quiet')
    const rows = await p.locator('[data-kb-row], tbody tr').count()
    ok(rows >= 1 && rows >= Number(quiet[1]) && rows <= Number(quiet[1]) + 1, `A1-11 the list holds the ${quiet[1]} the card counts`)
  } else {
    await go(p, '/leads?scope=quiet')
    ok((await p.locator('[data-kb-row]').count()) === 0, 'A1-11 no quiet line on the card = no lead in the Going quiet scope')
  }
  await go(p, '/company/reports/leads?report=sales&range=all'); const sales = (await body(p)).match(/(\d+) open ·/)
  ok(!!sales && !!open && sales[1] === open[1], `A1-11 Pipeline "n open" = Reports › Sales "n open" (${open && open[1]} = ${sales && sales[1]})`)

  // F12 · F19 — Reports
  await go(p, '/company/reports/meetings'); const rm = await body(p)
  const coach = rm.match(/Dane (\d+)% · studio (\d+)% · best (\d+)%/)
  ok(!coach || Number(coach[3]) >= Number(coach[2]), 'F12 "best" is never below the studio’s')
  await go(p, '/company/reports/finance?report=profitability'); ok(!/(^|\s)--(\s|$)/m.test(await body(p)), 'F19 Profitability prints "—", never "--"')
  await go(p, '/company/reports/projects'); ok(/By member/.test(await body(p)) && !/By team member/.test(await body(p)), 'W-06 "By member"')

  // F19 — the receipt says PayNow
  const tok = sql(`select share_token from project_payments where method='paynow' and share_token is not null limit 1`)
  await go(p, `/receipt/${tok}`); const rc = await body(p); ok(/by PayNow/.test(rc) && !/by paynow/.test(rc), 'F19 the receipt says "by PayNow"')

  // §5 — the client's "I have paid": the bank's file is optional
  const phone = (sql(`select phone from leads where id=(select lead_id from projects where id='${BEN}')`) || '97731968').replace(/\D/g, '').slice(-8)
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const c = await m.newPage()
  await c.goto(`${BASE}/my/demo-studio/login`, { waitUntil: 'networkidle' }); await c.waitForTimeout(1500)
  await c.getByLabel(/Your mobile number/).click(); await c.keyboard.type(phone, { delay: 100 }); await c.getByRole('button', { name: 'Send me a code' }).click(); await c.waitForTimeout(1500)
  const code = await body(c)
  ok(!/We sent/.test(code) && /In this demo, any six digits/.test(code), 'F23 the demo sign-in says nothing was sent, in the quiet voice')
  await c.locator('input').first().click(); await c.keyboard.type('123456', { delay: 100 }); await c.getByRole('button', { name: 'Open my project' }).click(); await c.waitForTimeout(3000)
  const home = await body(c); ok(/Hello Benjamin Han/.test(home), 'F6 the client is greeted by their full name')
  await c.goto(c.url().replace(/(\/my\/[^/?]+).*/, '$1/money'), { waitUntil: 'networkidle' }); await c.waitForTimeout(1000)
  const pm = await body(c); ok(!/Mid-Project/.test(pm), 'F19 one casing of the stage name on the portal ("Mid-project")')
  await c.getByRole('button', { name: 'I have paid' }).first().click(); await c.waitForTimeout(1200)
  const dlg = await c.getByRole('dialog').innerText(); ok(/The bank’s confirmation \(optional\)/.test(dlg) && !/confirmation \*/.test(dlg), 'I-have-paid: the bank’s confirmation is optional')
  await c.keyboard.press('Escape')
  // F11 — the portal's Floor plan on a phone folds the technical marks
  await c.goto(c.url().replace(/(\/my\/[^/?]+).*/, '$1/floor-plan'), { waitUntil: 'networkidle' }); await c.waitForTimeout(1200)
  await m.close()
  const pv = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const f = await pv.newPage()
  const lead = sql(`select lead_id from projects where id='${RYAN}'`)
  await f.goto(`${BASE}/my/demo-studio/preview?client=${lead}`, { waitUntil: 'networkidle' }); await f.waitForTimeout(800)
  await f.goto(f.url().replace(/(\/my\/[^/?]+).*/, '$1/floor-plan'), { waitUntil: 'networkidle' }); await f.waitForTimeout(1200)
  const all = f.getByTestId('portal-plan-all-marks'); ok(await all.isVisible().catch(() => false) && /All marks · \d+/.test(await all.textContent()), 'F11 a phone folds the technical marks under "All marks · n"')
  const w0 = await f.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1); ok(w0, 'F11 no sideways overflow at 390')
  await f.screenshot({ path: `${SHOTS}/p-plan-390.png`, fullPage: true }); await all.click(); await f.waitForTimeout(400)
  ok(/Fewer marks/.test(await all.textContent()), 'F11 All marks opens them, and offers "Fewer marks"')
  await pv.close()

  await browser.close()
  // leave the DB as found
  sql(`delete from portal_previews where rowid > ${maxPrev}`); sql(`delete from portal_sessions where rowid > ${maxSess}`)
  const after = counts()
  const diff = before.split('|').filter((x, i) => x !== after.split('|')[i])
  ok(diff.length === 0, `the database is left as found${diff.length ? ' — ' + diff.join(', ') : ''}`)
  console.log(`\n${pass} ok · ${fail} fail`); process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
