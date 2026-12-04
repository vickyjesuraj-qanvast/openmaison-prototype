// Vicky's pending calls 2026-11-25 · lane B (round 12) — his picks on the page "Pending calls, 25 Nov", all "as recommended":
//  R10-7  one clock for "today": every today / tomorrow / overdue / week decision reads the studio's day (Singapore). The probe sets the clock at
//         22:30 in India — the studio's day has already turned — on the server (a preload that moves Date, TZ=Asia/Kolkata, the probe's own
//         `next start` on its port) and in the browser (Asia/Kolkata, `page.clock`), then checks that the To-dos groups, a due chip, the add row's
//         Today, a lead's Open to-dos and the bell all name the studio's day.
//  OD-8   inside the Overdue group a row's due says its day alone, still red; "overdue" stays in what a screen reader hears, and on every row
//         outside the group (Not grouped).
//  R10-2  "Title · n": the To-dos group heads, both Kanbans' column heads, the Dashboard's card heads and its Needs chips, the Schedule's to-dos
//         groups, Workload › Contractors' heads, a to-do template's head — the house dot between a title and its count; tab count badges as they were.
// It fails on the base (the browser's / the server's own day, "Title n") and passes after. Every row it adds is removed at the end.
// Usage: NODE_PATH=<repo>/node_modules node verify-pc12-b.cjs <port> <scratch.db> [shotDir] — it restarts `next start` on <port> itself (run it
// from the repo, after `next build`); never local.db.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync, spawn } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB) || !/^\d+$/.test(PORT)) { console.error('Usage: verify-pc12-b.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots-b')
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1200) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await sleep(200); v = await fn() } return v }
/** an element's words as the eye reads them: the visually hidden words left out */
const seen = (loc) => loc.first().evaluate((el) => { const c = el.cloneNode(true); c.querySelectorAll('.visually-hidden').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim() }).catch(() => '')
const before = (loc) => loc.first().evaluate((el) => getComputedStyle(el, '::before').content).catch(() => '')

/* ── the clock: 22:30 in India on today's Indian date — the studio's (Singapore) day is already the next one ── */
const IST = 330 * 60_000, DAY = 86_400_000
const istNow = new Date(Date.now() + IST)
const Y = istNow.getUTCFullYear(), M = istNow.getUTCMonth(), D = istNow.getUTCDate()
const TARGET = Date.UTC(Y, M, D, 17, 0)   // 22:30 IST = 17:00 UTC
const OFFSET = TARGET - Date.now()
/** local (IST) midnight of D + n, in seconds — a date-only due, as a member's browser in India stamps it */
const istMidnight = (n) => Math.floor((Date.UTC(Y, M, D + n) - IST) / 1000)
/** the Indian calendar date (y-m-d) of a stored second */
const istDay = (sec) => { const d = new Date(sec * 1000 + IST); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}` }
const dayKey = (n) => { const d = new Date(Date.UTC(Y, M, D + n)); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}` }
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dayWords = (n) => { const d = new Date(Date.UTC(Y, M, D + n)); return `${WD[d.getUTCDay()]} ${d.getUTCDate()} ${MO[d.getUTCMonth()]}` }

/* ── the probe's own server, on its port, with the clock moved (a preload written beside the shots) ── */
const FAKE = path.join(dir, 'fake-now.cjs')
fs.writeFileSync(FAKE, `// written by verify-pc12-b.cjs — moves this process's clock by OM_FAKE_OFFSET_MS (the server's "now" at 22:30 in India)
const OFF = Number(process.env.OM_FAKE_OFFSET_MS || 0)
if (OFF) {
  const Real = Date
  /* a plain function (Date() without new still answers a string), with every static of its own — a sandbox that copies the global's own
     properties (the proxy's runtime) keeps parse, UTC and now */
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
let server = null
async function startServer(offset) {
  killPort(); await sleep(1200)
  const env = { ...process.env, DATABASE_URL: `file:${DB}`, TZ: 'Asia/Kolkata', OM_FAKE_OFFSET_MS: String(offset), NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --require ${FAKE}`.trim() }
  server = spawn('zsh', ['-c', `exec npx next start -p ${PORT}`], { cwd: process.cwd(), env, detached: true, stdio: ['ignore', fs.openSync(path.join(dir, 'server.log'), 'w'), fs.openSync(path.join(dir, 'server.log'), 'a')] })
  server.unref()
  for (let i = 0; i < 90; i++) { try { const r = await fetch(`${BASE}/leads`); if (r.status < 500) return true } catch {} await sleep(1000) }
  return false
}

/* ── the records: three to-dos on one lead, for Dane, due the day before the studio's, the studio's, and the day after ── */
const you0 = one(`select id from members where is_you = 1`)
const LEAD = one(`select id from leads where name = 'Gerald Tan' and deleted_at is null`)
const BEN = one(`select id from leads where name = 'Benjamin Han'`)
const BEN_P = one(`select id from projects where lead_id = '${BEN}' and deleted_at is null`)
const TPL = one(`select id from task_templates where deleted_at is null order by created_at limit 1`)
const T = { d0: 'PC12B due India today', d1: 'PC12B due studio today', d2: 'PC12B due studio tomorrow' }
const ids = []
const made = () => sql(`select id from lead_tasks where title like 'PC12B%'`).split('\n').filter(Boolean)
function seed() {
  const now = Math.floor(Date.now() / 1000)
  ;[[T.d0, 0], [T.d1, 1], [T.d2, 2]].forEach(([title, n], i) => {
    const id = `pc12b-${i}`; ids.push(id)
    sql(`insert into lead_tasks (id, lead_id, title, kind, due_at, done, created_at, creator_id, seen_at, updated_at) values ('${id}', '${LEAD}', '${title}', 'General', ${istMidnight(n)}, 0, ${now}, 'dane', ${now}, ${now}); insert into task_assignees (task_id, member_id) values ('${id}', 'dane')`)
  })
}
function putBack() {
  const all = made()
  if (all.length) sql(`delete from task_assignees where task_id in (${all.map((x) => `'${x}'`).join(',')}); delete from lead_events where detail like '%PC12B%'; delete from lead_tasks where id in (${all.map((x) => `'${x}'`).join(',')})`)
  sql(`update members set is_you = (id = '${you0 || 'dane'}')`)
}
const sig = () => sql(`select count(*) from lead_tasks; select count(*) from task_assignees; select count(*) from lead_events`)

;(async () => {
  const sig0 = sig()
  ok(!!LEAD && !!BEN_P, 'the demo’s records are here (Gerald Tan, Benjamin Han’s project)')
  putBack(); seed()
  sql(`update members set is_you = (id = 'dane')`)
  const up = await startServer(OFFSET)
  ok(up, `the probe's server is up on :${PORT}, its clock at 22:30 in India (${dayWords(0)}) — the studio's day is ${dayWords(1)}`)
  const browser = await chromium.launch()
  const errors = []
  const ctx = async (o = {}) => {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, timezoneId: 'Asia/Kolkata', ...o })
    const p = await c.newPage(); p.setDefaultTimeout(12000)
    await p.clock.setFixedTime(new Date(TARGET))
    p.on('pageerror', (e) => errors.push(e.message))
    return { c, p }
  }
  /** each row's group, in the order the list draws them: { title, group, dueSeen, dueName, overdueAttr } */
  const rowsByGroup = (p) => p.evaluate(() => {
    let g = null; const out = []
    for (const el of document.querySelectorAll('[data-testid="task-group"], [data-testid="task-row"], [data-testid="task-card"]')) {
      if (el.getAttribute('data-testid') === 'task-group') { g = el.getAttribute('data-group'); continue }
      const title = (el.querySelector('[data-kb-open]')?.textContent ?? '').trim()
      const due = el.querySelector('[data-testid="task-row-due"], [data-testid="task-card-due"]')
      const c = due ? due.cloneNode(true) : null; c?.querySelectorAll('.visually-hidden').forEach((x) => x.remove())
      out.push({ title, group: g, dueSeen: c ? c.textContent.replace(/\s+/g, ' ').trim() : '', dueAll: due ? due.textContent.replace(/\s+/g, ' ').trim() : '', dueName: due?.getAttribute('aria-label') ?? '', overdueAttr: due?.hasAttribute('data-overdue') ?? false, color: due ? getComputedStyle(due).color : '' })
    }
    return out
  })
  const red = (rgb) => { const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(rgb ?? ''); return !!m && Number(m[1]) > 150 && Number(m[2]) < 110 }
  try {
    const { c, p } = await ctx()

    await step('R10-7 · the To-dos place, grouped by due date, names the studio’s day', async () => {
      await go(p, '/tasks?group=due&scope=all', 1600)
      const rows = await rowsByGroup(p)
      const r0 = rows.find((r) => r.title === T.d0), r1 = rows.find((r) => r.title === T.d1), r2 = rows.find((r) => r.title === T.d2)
      ok(r0?.group === 'overdue', `a to-do due ${dayWords(0)} (India's today) sits in Overdue — the studio's day is ${dayWords(1)}`, JSON.stringify(r0))
      ok(r1?.group === 'today' && /^Today\b/.test(r1.dueSeen), `one due ${dayWords(1)} sits in Today and says “Today”`, JSON.stringify(r1))
      ok(r2?.group === 'week' && /^Tomorrow\b/.test(r2.dueSeen), `one due ${dayWords(2)} says “Tomorrow”, in Next 7 days`, JSON.stringify(r2))
      /* OD-8 inside Overdue */
      ok(!!r0 && !/overdue/i.test(r0.dueSeen) && r0.dueSeen.startsWith(dayWords(0)), `OD-8 · inside Overdue its due says its day alone (“${r0?.dueSeen}”)`)
      ok(!!r0 && r0.overdueAttr && red(r0.color), 'OD-8 · …still in red', r0?.color)
      ok(!!r0 && /overdue/i.test(r0.dueName), 'OD-8 · …and a screen reader still hears “overdue”', r0?.dueName)
      /* R10-2 the heads */
      const heads = (await p.locator('[data-testid="task-group"]').allInnerTexts()).map(words)
      ok(heads.length >= 3 && heads.every((h) => /^\S.*? · \d+\b/.test(h)), `R10-2 · every group head reads “Title · n” (${heads.join(' | ')})`)
      await shot(p, '1-tasks-grouped-1440')
    })

    await step('OD-8 · outside the Overdue group the word stays (Not grouped)', async () => {
      await go(p, '/tasks?group=none&scope=all', 1400)
      const rows = await rowsByGroup(p)
      const r0 = rows.find((r) => r.title === T.d0)
      ok(!!r0 && /· overdue$/.test(r0.dueSeen), `not grouped, the row ends “· overdue” (“${r0?.dueSeen}”)`)
    })

    await step('R10-7 · the add row’s Today stamps the studio’s day', async () => {
      await go(p, '/tasks?group=due&scope=all', 1400)
      const head = p.locator('[data-testid="task-group"][data-group="today"]')
      await head.hover(); await p.waitForTimeout(200)
      await head.locator('[data-testid="task-group-add"]').click({ force: true }); await p.waitForTimeout(500)
      const preset = words(await p.locator('[data-testid="add-row-due"]').first().innerText().catch(() => ''))
      ok(/^Today\b/.test(preset), `the add row says “${preset}”`)
      const field = p.locator('input[aria-label$="title"]').first()
      await field.fill('PC12B added to Today'); await field.press('Enter')
      const due = Number(await until(() => one(`select due_at from lead_tasks where title = 'PC12B added to Today'`), (v) => !!v))
      ok(!!due && istDay(due) === dayKey(1), `…and its due is stored on the studio's day (${istDay(due)} — the studio's is ${dayKey(1)})`)
      await p.keyboard.press('Escape'); await settle(p, 500)
    })

    await step('R10-7 · OD-8 · R10-2 · the Kanban by due date', async () => {
      await go(p, '/tasks?view=kanban&group=due&scope=all', 1600)
      const col = (k) => p.locator(`[data-testid="task-board-column"][data-group="${k}"]`)
      const card0 = col('overdue').locator('[data-testid="task-board-title"]', { hasText: T.d0 })
      ok(await card0.count() === 1, `the ${dayWords(0)} to-do is in the Overdue column`)
      const due0 = col('overdue').locator('[data-kb-id="pc12b-0"] [data-testid="task-board-due"]')
      const s = await seen(due0)
      ok(!!s && !/overdue/i.test(s) && s.startsWith(dayWords(0)), `OD-8 · its card says its day alone (“${s}”)`)
      ok(/overdue/.test(await due0.first().textContent().catch(() => '')), 'OD-8 · …a screen reader still hears “overdue”')
      ok(await col('today').locator('[data-testid="task-board-title"]', { hasText: T.d1 }).count() === 1, `the ${dayWords(1)} to-do is in Today`)
      const b = await before(col('overdue').locator('[data-testid="task-board-count"]'))
      ok(/·/.test(b), `R10-2 · a column head reads “Overdue · n” (the count's dot: ${b})`)
      await shot(p, '2-tasks-kanban-1440')
    })

    await step('R10-7 · OD-8 · a lead’s Open to-dos on the studio’s day', async () => {
      await go(p, `/leads/${LEAD}`, 1600)
      const card = p.locator('section[data-card="my-work"]')   // the house Card names itself by data-card
      const head = words(await card.locator('[data-testid="my-work-date"]').innerText().catch(() => ''))
      ok(head === '' && await card.locator('[data-testid="my-work-count"]').count() === 1, `the card's head names no date — it says its count (LD-12) (r19 2026-12-03, a deliberate change)`)
      const lines = await card.evaluate((el) => {
        let g = null; const out = []
        for (const x of el.querySelectorAll('[data-group], [data-testid="my-work-later"], [data-testid="my-work-row"]')) {
          if (x.getAttribute('data-testid') === 'my-work-row') { const d = x.querySelector('[data-testid="todo-line-due"]'); out.push({ title: (x.querySelector('[data-kb-open]')?.textContent ?? '').trim(), group: g, due: (d?.textContent ?? '').trim(), name: d?.getAttribute('aria-label') ?? '' }) }
          else g = x.getAttribute('data-group') ?? 'later'
        }
        return out
      })
      const l0 = lines.find((l) => l.title === T.d0), l1 = lines.find((l) => l.title === T.d1)
      ok(l0?.group === 'overdue' && l1?.group === 'today', `Overdue holds ${dayWords(0)}'s, Today ${dayWords(1)}'s`, JSON.stringify([l0, l1]))
      ok(!!l0 && !/overdue/i.test(l0.due) && /overdue/i.test(l0.name), `OD-8 · its Overdue line says “${l0?.due}”, its name keeps “overdue”`)
      await shot(p, '3-lead-open-todos-1440')
    })

    await step('R10-7 · the bell names it overdue', async () => {
      await go(p, '/tasks', 1000)
      await p.locator('[data-notifications-tile]').first().click().catch(() => {})
      await p.waitForTimeout(900)
      const row = p.locator('li', { hasText: T.d0 }).first()
      const text = words(await row.innerText().catch(() => ''))
      ok(/overdue/i.test(text), `the bell's row for the ${dayWords(0)} to-do says it is overdue (“${text}”)`)
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
    })

    await step('R10-2 · the Leads Kanban’s column heads', async () => {
      await go(p, '/leads?view=kanban', 1600)
      const b = await before(p.locator('[class*="colCount"]'))
      ok(/·/.test(b), `a stage column reads “Stage · n” (${b})`)
      await shot(p, '4-leads-kanban-1440')
    })

    await step('R10-2 · the Dashboard’s card heads and its Needs chips', async () => {
      await go(p, '/dashboard', 2200)
      const dots = await p.locator('[class*="headDot"]').evaluateAll((els) => els.map((e) => `${e.textContent}|${e.nextElementSibling?.getAttribute('data-testid') ?? ''}`))
      ok(dots.length > 0 && dots.every((d) => /^·\|.+-count$/.test(d)), `a card's head reads “Title · n” (${dots.slice(0, 4).join(' ')})`)
      const chips = (await p.locator('[data-testid="needs-chips"] [role="radio"]').allInnerTexts()).map(words).filter((t) => /\d/.test(t))
      ok(!chips.length || chips.every((t) => / · \d+$/.test(t)), `the Needs chips read “Approvals · n” (${chips.join(' | ')})`)
      await shot(p, '5-dashboard-1440')
    })

    await step('R10-2 · the Schedule’s to-dos groups, Workload › Contractors, a to-do template', async () => {
      await go(p, `/projects/${BEN_P}/schedule`, 1800)
      const g = (await p.locator('[data-testid="schedule-todos-group"]').allInnerTexts()).map(words)
      ok(!g.length || g.every((h) => /^\S.*? · \d+$/.test(h)), `the Schedule's to-dos groups read “Title · n” (${g.join(' | ') || 'none here'})`)
      await shot(p, '7-schedule-1440')
      await go(p, '/projects?view=workload&of=contractors', 1800)
      const h = (await p.locator('[data-testid="contractor-group"] h3').allInnerTexts()).map(words)
      ok(!h.length || h.every((x) => /^[^·]+ · \d+/.test(x)), `Contractors' heads read “Title · n” (${h.join(' | ') || 'none here'})`)
      await shot(p, '8-contractors-1440')
      if (TPL) {
        await go(p, `/templates/tasks/${TPL}`, 1600)
        const prev = await p.locator('[data-testid="template-count"]').first().evaluate((el) => el.previousElementSibling?.textContent ?? '').catch(() => '')
        ok(prev === '·', `a to-do template's head reads “To-dos · n” (${prev})`)
        await shot(p, '9-todo-template-1440')
      }
      await go(p, `/leads/${LEAD}`, 1200)
      const tabs = (await p.locator('[role="tab"]').allInnerTexts()).map(words)
      ok(tabs.length > 0 && tabs.every((t) => !/·/.test(t)), `the tabs' count badges are as they were — no dot (${tabs.join(' | ')})`)
    })

    await c.close()
    const ph = await ctx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await step('OD-8 · R10-2 · the phone’s cards', async () => {
      await go(ph.p, '/tasks?group=due&scope=all', 1600)
      const rows = await rowsByGroup(ph.p)
      const r0 = rows.find((r) => r.title === T.d0)
      ok(r0?.group === 'overdue' && !/overdue/i.test(r0.dueSeen) && /overdue/.test(r0.dueAll), `a card in Overdue says “${r0?.dueSeen}”; its hidden words keep “overdue”`, JSON.stringify(r0))
      const heads = (await ph.p.locator('[data-testid="task-group"]').allInnerTexts()).map(words)
      ok(heads.length > 0 && heads.every((x) => / · \d+\b/.test(x)), `the phone's group heads read “Title · n” (${heads.join(' | ')})`)
      ok(await ph.p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'nothing runs sideways at 390')
      await shot(ph.p, '6-tasks-phone-390')
    })
    await ph.c.close()
    ok(!errors.filter((e) => !/Hydration|hydrat|did not match|Minified React error #4(18|25)/i.test(e)).length, 'no page errors', errors.slice(0, 3).join(' | '))
  } finally {
    await browser.close().catch(() => {})
    putBack()
    killPort()
    ok(sig() === sig0, 'the DB is as it was (to-dos, members, events)', `${sig0} → ${sig()}`)
    console.log(`\n${pass} ok · ${fail} fail`)
    process.exit(fail ? 1 : 0)
  }
})()
