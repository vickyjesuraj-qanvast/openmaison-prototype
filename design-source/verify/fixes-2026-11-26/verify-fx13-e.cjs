// Vicky's fixes 2026-11-26 · round 13 lane E — "fix these", round 12 lane B's Needs Vicky 1–4: ONE clock. Since R10-7 the day was the studio's
// (Singapore) everywhere but times still printed on the reader's own clock, so between 21:30 and midnight in India a moment sat on the studio's
// next day with an Indian evening time beside it ("Today · 10:00 PM" for a call at 00:30 in Singapore). Now every time is printed, picked and
// stamped on the studio's clock, as every day already is; a date with no time keeps its own date.
// The probe runs its own `next start` (TZ=Asia/Kolkata, a preload that moves the server's clock) and moves the browser's clock too — first to
// 22:30 in India (the studio's next day, 01:00), then to 10:00 the next morning in India (12:30 in Singapore) — and checks that a call logged at
// 22:00 in India (00:30 in Singapore) prints Singapore's time with Singapore's day in the lead's Notes & logs, its Activity, the Leads listing's
// Last contact; that a to-do due at that moment does so in the To-dos list, the bell and the Dashboard's Your day; that a date-only due keeps
// its date; that the date picker set to "Today · 11:00 PM" stores 23:00 in Singapore and reads it back; that the add row's Today is the
// studio's next hour; and (fx13-e-pure.mts, under four machine zones) that the helpers give one answer anywhere. It fails on the base (an
// Indian time beside Singapore's day) and passes after. Every row it adds is removed at the end.
// Usage: NODE_PATH=<repo>/node_modules node verify-fx13-e.cjs <port> <scratch.db> [shotDir] — it starts `next start` on <port> itself (run it
// from the repo, after `next build`); never local.db.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync, spawn, spawnSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB) || !/^\d+$/.test(PORT)) { console.error('Usage: verify-fx13-e.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots-fx13-e')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1200) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await sleep(200); v = await fn() } return v }
/** an element's words as the eye reads them: the visually hidden words and the icons' ligature names left out */
const seen = (loc) => loc.first().evaluate((el) => { const c = el.cloneNode(true); c.querySelectorAll('.visually-hidden, .msr, .mso').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim() }).catch(() => '')

/* ── the clocks: today's Indian date D; 22:30 that evening in India (01:00 on D+1 in Singapore) and 10:00 the next morning (12:30 in Singapore) ── */
const IST = 330 * 60_000
const istNow = new Date(Date.now() + IST)
const Y = istNow.getUTCFullYear(), M = istNow.getUTCMonth(), D = istNow.getUTCDate()
const EVENING = Date.UTC(Y, M, D, 17, 0)        // 22:30 IST on D
const MORNING = Date.UTC(Y, M, D + 1, 4, 30)    // 10:00 IST on D+1
const CALL = Date.UTC(Y, M, D, 16, 30)          // 22:00 IST on D = 00:30 on D+1 in Singapore
const sgt = (n, h, mi = 0) => Date.UTC(Y, M, D + n, h - 8, mi)   // h:mi in Singapore on D+n
/** local (IST) midnight of D + n, in seconds — a date-only due, as a member's browser in India stamps it */
const istMidnight = (n) => Math.floor((Date.UTC(Y, M, D + n) - IST) / 1000)
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dayWords = (n) => { const d = new Date(Date.UTC(Y, M, D + n)); return `${WD[d.getUTCDay()]} ${d.getUTCDate()} ${MO[d.getUTCMonth()]}` }

/* ── the probe's own server, on its port, its clock moved (a preload written beside the shots, pc12-b's) ── */
const FAKE = path.join(dir, 'fake-now.cjs')
fs.writeFileSync(FAKE, `// written by verify-fx13-e.cjs — moves this process's clock by OM_FAKE_OFFSET_MS
const OFF = Number(process.env.OM_FAKE_OFFSET_MS || 0)
if (OFF) {
  const Real = Date
  function FakeDate(...a) {
    if (!new.target) return new Real(Real.now() + OFF).toString()
    return a.length === 0 ? new Real(Real.now() + OFF) : new Real(...a)
  }
  for (const k of Object.getOwnPropertyNames(Real)) if (!['prototype', 'name', 'length'].includes(k)) FakeDate[k] = Real[k]
  FakeDate.now = () => Real.now() + OFF
  FakeDate.prototype = Real.prototype
  globalThis.Date = FakeDate
}
`)
const killPort = () => { try { execSync(`lsof -ti tcp:${PORT} -sTCP:LISTEN | xargs kill 2>/dev/null`, { stdio: 'ignore' }) } catch {} }
async function startServer(at) {
  killPort(); await sleep(1500)
  const env = { ...process.env, DATABASE_URL: `file:${DB}`, TZ: 'Asia/Kolkata', OM_FAKE_OFFSET_MS: String(at - Date.now()), NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --require ${FAKE}`.trim() }
  const log = path.join(dir, 'server.log')
  const s = spawn('zsh', ['-c', `exec npx next start -p ${PORT}`], { cwd: process.cwd(), env, detached: true, stdio: ['ignore', fs.openSync(log, 'a'), fs.openSync(log, 'a')] })
  s.unref()
  for (let i = 0; i < 90; i++) { try { const r = await fetch(`${BASE}/leads`); if (r.status < 500) return true } catch {} await sleep(1000) }
  return false
}

/* ── the records ── */
const you0 = one(`select id from members where is_you = 1`)
const LEAD = one(`select id from leads where name = 'Gerald Tan' and deleted_at is null`)
const T = { call: 'FX13E due at 22:00 India', date: 'FX13E date only', pick: 'FX13E set with the picker', add: 'FX13E added to Today' }
const TABLES = ['lead_tasks', 'task_assignees', 'lead_events', 'lead_notes', 'notifications', 'notification_outbox', 'dashboard_snoozes']
const top = Object.fromEntries(TABLES.map((t) => [t, Number(one(`select coalesce(max(rowid), 0) from ${t}`) || 0)]))
const dane0 = one(`select coalesce(dashboard_seen_at, 'null') || '|' || coalesce(dashboard_since_at, 'null') from members where id = 'dane'`)
const sig = () => TABLES.map((t) => `${t}:${one(`select count(*) from ${t}`)}`).join(' ') + ` dane:${one(`select coalesce(dashboard_seen_at, 'null') || '|' || coalesce(dashboard_since_at, 'null') from members where id = 'dane'`)}`
function seed() {
  const now = Math.floor(CALL / 1000)
  sql(`insert into lead_notes (id, lead_id, kind, title, body, channel, contacted_at, outcome, author_id, created_at, updated_at) values ('fx13e-note', '${LEAD}', 'contact', '', 'FX13E the call at 22:00 in India', 'Call', ${now}, 'Callback requested', 'dane', ${now}, ${now})`)
  const task = (id, title, due) => sql(`insert into lead_tasks (id, lead_id, title, kind, due_at, done, created_at, creator_id, seen_at, updated_at) values ('${id}', '${LEAD}', '${title}', 'General', ${due === null ? 'null' : due}, 0, ${now}, 'dane', ${now}, ${now}); insert into task_assignees (task_id, member_id) values ('${id}', 'dane')`)
  task('fx13e-call', T.call, Math.floor(CALL / 1000))      // a moment: 22:00 in India, 00:30 in Singapore
  task('fx13e-date', T.date, istMidnight(3))               // a date with no time: D+3, as a browser in India stamps it
  task('fx13e-pick', T.pick, null)
}
function putBack() {
  for (const t of TABLES) sql(`delete from ${t} where rowid > ${top[t]}`)
  sql(`delete from task_assignees where task_id like 'fx13e-%'; delete from lead_tasks where id like 'fx13e-%' or title like 'FX13E%'; delete from lead_notes where id = 'fx13e-note'; delete from lead_events where detail like '%FX13E%'`)
  const [seenAt, sinceAt] = dane0.split('|')
  sql(`update members set dashboard_seen_at = ${seenAt}, dashboard_since_at = ${sinceAt} where id = 'dane'`)
  sql(`update members set is_you = (id = '${you0 || 'dane'}')`)
}

;(async () => {
  const sig0 = sig()
  ok(!!LEAD, 'the demo’s Gerald Tan is here')
  putBack(); seed()
  sql(`update members set is_you = (id = 'dane')`)
  const browser = await chromium.launch()
  const errors = []
  const ctx = async (at, o = {}) => {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, timezoneId: 'Asia/Kolkata', ...o })
    const p = await c.newPage(); p.setDefaultTimeout(12000)
    await p.clock.setFixedTime(new Date(at))
    p.on('pageerror', (e) => errors.push(e.message))
    return { c, p }
  }
  const rows = (p) => p.evaluate(() => [...document.querySelectorAll('[data-testid="task-row"], [data-testid="task-card"]')].map((el) => {
    const due = el.querySelector('[data-testid="task-row-due"], [data-testid="task-card-due"]')
    const c = due ? due.cloneNode(true) : null; c?.querySelectorAll('.visually-hidden').forEach((x) => x.remove())
    return { title: (el.querySelector('[data-kb-open]')?.textContent ?? '').trim(), due: c ? c.textContent.replace(/\s+/g, ' ').trim() : '' }
  }))
  /** the moment's words everywhere it shows, read at `label` */
  const everywhere = async (p, label, tag) => {
    await step(`${label} · the lead’s Notes & logs`, async () => {
      await go(p, `/leads/${LEAD}/notes`, 1500)
      const t = words(await p.locator('[data-testid="note-item"][data-kb-id="fx13e-note"]').first().innerText().catch(() => ''))
      ok(t.includes(`${dayWords(1)} · 12:30 AM`), `the call reads Singapore’s “${dayWords(1)} · 12:30 AM” (“${t}”)`)
      ok(!/10:00 PM/.test(t), '…never India’s 10:00 PM beside it')
      await shot(p, `${tag}-1-notes-1440`)
    })
    await step(`${label} · its Activity`, async () => {
      await go(p, `/leads/${LEAD}/activity`, 1500)
      const all = (await p.locator('[data-testid="activity-row"]').allInnerTexts()).map(words)
      const r = all.find((x) => /logged a call — callback requested/i.test(x) && /12:30 AM/.test(x))
      ok(!!r, `its line reads 12:30 AM (“${r ?? all.filter((x) => /logged a call/i.test(x)).slice(0, 2).join(' | ')}”)`)
      ok(!all.some((x) => /logged a call — callback requested/i.test(x) && /10:00 PM/.test(x)), '…never 10:00 PM')
      await shot(p, `${tag}-2-activity-1440`)
    })
    await step(`${label} · the Leads listing’s Last contact`, async () => {
      await go(p, '/leads?scope=all', 1800)
      const t = words(await p.locator(`[data-kb-id="${LEAD}"] [data-testid="lead-last-when"]`).first().innerText().catch(() => ''))
      ok(t === 'Today · 12:30 AM', `Gerald Tan’s Last contact: “Today · 12:30 AM” (“${t}”)`)
      await shot(p, `${tag}-3-listing-1440`)
    })
    await step(`${label} · the To-dos list`, async () => {
      await go(p, '/tasks?group=none&scope=all', 1600)
      const r = await rows(p)
      const call = r.find((x) => x.title === T.call), date = r.find((x) => x.title === T.date)
      ok(call?.due === 'Today · 12:30 AM', `the to-do due at that moment: “Today · 12:30 AM” (“${call?.due}”)`)
      ok(date?.due === dayWords(3), `a date-only due keeps its date and no time: “${dayWords(3)}” (“${date?.due}”)`)
      ok(Number(one(`select due_at from lead_tasks where id = 'fx13e-date'`)) === istMidnight(3), '…and its stored day is untouched')
      await shot(p, `${tag}-4-todos-1440`)
    })
    await step(`${label} · the bell`, async () => {
      await go(p, '/tasks', 1000)
      await p.locator('[data-notifications-tile]').first().click().catch(() => {})
      await p.waitForTimeout(1000)
      const t = words(await p.locator('li', { hasText: T.call }).first().innerText().catch(() => ''))
      ok(/12:30 AM/.test(t) && !/10:00 PM/.test(t), `the bell’s row says 12:30 AM (“${t}”)`)
      await shot(p, `${tag}-5-bell-1440`)
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
    })
    await step(`${label} · the Dashboard’s Your day`, async () => {
      await go(p, '/dashboard', 2400)
      const t = words(await p.locator('[data-testid="day-row"]', { hasText: T.call }).first().innerText().catch(() => ''))
      ok(/12:30 AM/.test(t) && !/10:00 PM/.test(t), `Your day’s row says 12:30 AM (“${t}”)`)
      await shot(p, `${tag}-6-dashboard-1440`)
    })
  }

  try {
    /* ── 22:30 in India: the studio's day has turned ── */
    ok(await startServer(EVENING), `the probe's server is up on :${PORT}, its clock at 22:30 in India (${dayWords(0)}) — 01:00 on ${dayWords(1)} in Singapore`)
    let s = await ctx(EVENING)
    await everywhere(s.p, '22:30 in India', 'a')
    await s.c.close()

    /* ── 10:00 the next morning in India (12:30 in Singapore) ── */
    ok(await startServer(MORNING), `the server again, its clock at 10:00 in India on ${dayWords(1)} — 12:30 in Singapore`)
    s = await ctx(MORNING)
    const p = s.p
    await everywhere(p, '10:00 in India', 'b')

    await step('the date picker writes Singapore’s wall clock — “Today · 11:00 PM” is 23:00 there', async () => {
      await go(p, '/tasks?group=none&scope=all&open=fx13e-pick', 1600)
      await p.locator('[data-testid="panel-due"]').first().click(); await p.waitForTimeout(500)
      const picker = p.locator('#om-date-picker')
      await picker.locator('button[aria-label="Today"]').click(); await p.waitForTimeout(700)
      const pick = async (label, value) => {
        await picker.locator(`button[aria-label="${label}"]`).click(); await p.waitForTimeout(300)
        await p.locator('[data-om-menu] [role="option"]', { hasText: new RegExp(`^${value}$`) }).first().click(); await p.waitForTimeout(700)
      }
      await pick('Hour', '11'); await pick('AM or PM', 'PM')
      const due = Number(await until(() => one(`select due_at from lead_tasks where id = 'fx13e-pick'`), (v) => Number(v) === sgt(1, 23) / 1000))
      ok(due === sgt(1, 23) / 1000, `stored: 23:00 on ${dayWords(1)} in Singapore (${new Date(due * 1000).toISOString()})`)
      const hour = await seen(picker.locator('button[aria-label="Hour"]')), period = await seen(picker.locator('button[aria-label="AM or PM"]')), minute = await seen(picker.locator('button[aria-label="Minute"]'))
      ok(hour === '11' && minute === '00' && period === 'PM', `the time row reads it back: ${hour}:${minute} ${period}`)
      const ring = words(await picker.locator('button[aria-current="date"]').first().innerText().catch(() => ''))
      ok(ring === String(new Date(Date.UTC(Y, M, D + 1)).getUTCDate()), `the ring is the studio’s today (${ring})`)
      await shot(p, 'b-7-picker-1440')
      await picker.getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(600)
      const shown = await seen(p.locator('[data-testid="panel-due"]'))
      ok(shown === 'Today · 11:00 PM', `the panel says “Today · 11:00 PM” (“${shown}”)`)
      await p.keyboard.press('Escape'); await settle(p, 600)
      await go(p, '/tasks?group=none&scope=all', 1400)
      const r = (await rows(p)).find((x) => x.title === T.pick)
      ok(r?.due === 'Today · 11:00 PM', `…and so does the list (“${r?.due}”)`)
    })

    await step('the add row’s Today follows the studio’s time of day (B’s Needs Vicky 2)', async () => {
      await go(p, '/tasks?group=due&scope=all', 1400)
      const head = p.locator('[data-testid="task-group"][data-group="today"]')
      await head.hover(); await p.waitForTimeout(200)
      await head.locator('[data-testid="task-group-add"]').click({ force: true }); await p.waitForTimeout(500)
      const preset = words(await p.locator('[data-testid="add-row-due"]').first().innerText().catch(() => ''))
      ok(/^Today · 1:00 PM/.test(preset), `at 12:30 in Singapore the add row says “Today · 1:00 PM” (“${preset}”)`)
      const field = p.locator('input[aria-label$="title"]').first()
      await field.fill(T.add); await field.press('Enter')
      const due = Number(await until(() => one(`select due_at from lead_tasks where title = '${T.add}'`), (v) => !!v))
      ok(due === sgt(1, 13) / 1000, `…stored at 13:00 in Singapore (${due ? new Date(due * 1000).toISOString() : 'none'})`)
      await p.keyboard.press('Escape'); await settle(p, 400)
    })
    await s.c.close()

    await step('the helpers give one answer on any machine (fx13-e-pure.mts under four zones)', async () => {
      const pure = path.join(process.cwd(), 'design-source/verify/fixes-2026-11-26/fx13-e-pure.mts')   // from the repo (the runner copies this probe into its lane)
      for (const z of ['Asia/Kolkata', 'Asia/Singapore', 'UTC', 'America/New_York']) {
        const r = spawnSync('npx', ['tsx', pure], { cwd: process.cwd(), env: { ...process.env, TZ: z }, encoding: 'utf8' })
        const line = (r.stdout || '').trim().split('\n').at(-1) ?? ''
        ok(r.status === 0, `${z}: ${line || (r.stderr || '').split('\n')[0]}`)
      }
    })
    ok(!errors.filter((e) => !/Hydration|hydrat|did not match|Minified React error #4(18|25)/i.test(e)).length, 'no page errors', errors.slice(0, 3).join(' | '))
  } finally {
    await browser.close().catch(() => {})
    putBack()
    killPort()
    ok(sig() === sig0, 'the DB is as it was (to-dos, notes, events, the bell, Dane’s Dashboard marks)', `${sig0} → ${sig()}`)
    console.log(`\n${pass} ok · ${fail} fail`)
    process.exit(fail ? 1 : 0)
  }
})()
