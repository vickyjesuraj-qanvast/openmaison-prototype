// Round 6 · lane H — one drag for the boards (REG-5970…5973; Vicky 2026-11-22: "go with your recommendations" — the r4-D outcome's question 6,
// a house hook `useLiftDrag` for the boards' drags), and its follow-ups (REG-5974…5979, the lane's six questions built as recommended: the
// Leads board on the hook, the column snap resting under a lift, reduced motion, one page mark, one edge speed, Escape then a late release).
// One block per board:
//  H · the hook       all three boards lift through components/om/use-lift-drag.ts — none carries its own pointer lifecycle any more (no
//                     capture, no clone, no settle of its own); one page mark (html.om-row-dragging, no html[data-dragging] rule); one edge speed
//  L · the Leads board (1440, a mouse): lifted — the clone follows at 1.03, the slot dims, the page wears html.om-row-dragging, the columns the
//                     lead may not reach dim; over Contacted it rings; a drop there opens the Move stage window with the clone held dimmed, and
//                     closing it springs the clone back in full (no write); a drop on Met is refused with its reason, nothing moves and the
//                     clone settles back; a release on its own column settles back; Escape mid-drag puts it back and a move after it neither
//                     lifts the card again nor keeps the page mark; the board rides its right edge sideways to Lost (the snap rests while a
//                     card is lifted, back after); (no keyboard move on this board — its stage menu); 768 under a finger: a swipe pans the
//                     board and lifts nothing
//  R · reduced motion (1440): a release that moves nothing ends with the clone gone at once on the Leads and the To-dos boards and the Dashboard
//  T · the To-dos board (1440): a drop on Today writes the day (DB) + Undo puts it back; a drop on Overdue springs back (no write); Escape
//                     mid-drag puts it back (no write) and a release long after it opens nothing; the pointed column's cards scroll under a
//                     pointer riding its foot; the board rides its right edge sideways; ⋮ › Move to… by the keyboard moves it (DB) + Undo;
//                     768 under a finger: a swipe pans, nothing lifts
//  D · the Dashboard's Arrange cards (1440): a drag moves Projects (the record) — put back; a drop where it was writes nothing (no refused
//                     place on this page); Escape mid-drag puts it back; the page rides the window's foot; the keyboard grip (Space ↓ Space)
//                     moves it (the record) — put back; 768 under a finger: a swipe on a card scrolls the page and lifts nothing, a finger on
//                     the grip lifts the card
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every value it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-r6h.cjs <port | base URL> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-r6h.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots-r6h')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const ROOT = process.env.R6H_ROOT || path.resolve(__dirname, '../../..')   // R6H_ROOT: read another checkout's sources (the base, to see block H fail there)
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `r6h-${name}.png`), animations: 'disabled' }).catch(() => {})
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const center = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + Math.min(b.height / 2, 60) } }
const snack = (page) => page.locator('[data-om-snackbar]')
const snackWords = async (page) => (await snack(page).allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ')
/** the clone on screen: a fixed copy of the card the pointer carries */
const clones = (page) => page.evaluate(() => [...document.querySelectorAll('body > [aria-hidden="true"][class*="ghost"], body > [class*="__ghost"], [class*="__lift"]')]
  .filter((el) => getComputedStyle(el).position === 'fixed').map((el) => ({ t: el.style.transform, pending: el.hasAttribute('data-pending'), op: getComputedStyle(el).opacity })))
const pageMark = (page) => page.evaluate(() => ({ attr: document.documentElement.hasAttribute('data-dragging'), cls: document.documentElement.classList.contains('om-row-dragging') }))
/** press, travel past the lift, then over (x, y) in steps — the mouse stays down */
async function lift(page, from, to, steps = 12) {
  await page.mouse.move(from.x, from.y); await page.mouse.down()
  await page.mouse.move(from.x + 12, from.y + 6, { steps: 3 })
  await page.mouse.move(to.x, to.y, { steps }); await page.waitForTimeout(150)
}
/** a finger's swipe through the browser's own touch events (a real pan, as a phone sends it) */
async function swipe(ctx, page, from, to, n = 12) {
  const cdp = await ctx.newCDPSession(page)
  const at = (x, y) => [{ x, y, id: 1 }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from.x, from.y) })
  let mid = null
  for (let i = 1; i <= n; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(from.x + ((to.x - from.x) * i) / n, from.y + ((to.y - from.y) * i) / n) })
    await page.waitForTimeout(30)
    if (i === Math.round(n * 0.7)) mid = await page.evaluate(() => ({ lifted: document.querySelectorAll('[data-lifted]').length, mark: document.documentElement.hasAttribute('data-dragging') || document.documentElement.classList.contains('om-row-dragging') }))
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForTimeout(500)
  return { mid, clones: await clones(page) }
}

const restores = []
/* every record a press here can touch — a to-do's day and its stamps, a lead's stage, the Dashboard's order and its visit stamps, the Activity
   lines and the bell's rows a move writes — copied aside first and put back whole at the end */
const SNAP = ['lead_tasks', 'task_assignees', 'leads', 'stage_logs', 'lead_events', 'notifications', 'notification_outbox', 'members', 'dashboard_snoozes']
const snapshot = () => { for (const t of SNAP) sql(`drop table if exists _r6h_${t}; create table _r6h_${t} as select * from ${t};`) }
const putBack = () => { for (const t of SNAP) sql(`delete from ${t}; insert into ${t} select * from _r6h_${t}; drop table _r6h_${t};`) }

async function main() {
  const browser = await chromium.launch()
  const errors = []
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await desk.newPage()
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
  snapshot()
  try {
    await step('H · one drag: the Leads and To-dos boards and the Dashboard lift through the house hook', async () => {
      const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
      const hook = fs.existsSync(path.join(ROOT, 'components/om/use-lift-drag.ts')) ? read('components/om/use-lift-drag.ts') : ''
      ok(/export function useLiftDrag/.test(hook), 'components/om/use-lift-drag.ts holds the house lift (useLiftDrag)')
      ok(/setPointerCapture/.test(hook) && /cloneNode/.test(hook) && /spring\.settle/.test(hook) && /'Escape'/.test(hook) && /requestAnimationFrame/.test(hook),
        '…it owns the lifecycle: the capture, the clone, the frame loop, Escape, the settle')
      for (const f of ['components/leads/kanban/board.tsx', 'components/leads/tasks/tasks-board.tsx', 'components/dashboard/frame/arrange.tsx']) {   // the Leads board too (round 6 2026-11-22, a deliberate change)
        const src = read(f)
        ok(/from '@\/components\/om\/use-lift-drag'/.test(src) && /useLiftDrag</.test(src), `${f}: lifts through useLiftDrag`)
        ok(!/setPointerCapture|cloneNode|animate\(0, 1|onPointerMove=|onLostPointerCapture=|addEventListener\('pointermove'/.test(src), `${f}: no pointer lifecycle of its own (capture · clone · follow · settle)`)
        ok(!/mark:|dataset\.dragging|'up'\)/.test(src), `${f}: no page mark or edge rounding of its own`)
      }
      /* one page mark, one edge speed (REG-5977 · REG-5978) */
      const boardCss = read('components/leads/kanban/board.module.css')
      ok(/classList\.toggle\('om-row-dragging'/.test(hook) && !/dataset\.dragging|data-dragging/.test(hook), 'one page mark: the hook wears html.om-row-dragging only')
      ok(!/html\[data-dragging\]/.test(boardCss) && !/html\[data-dragging\]/.test(read('components/leads/tasks/tasks-board.module.css')), '…and no board stylesheet keeps an html[data-dragging] rule')
      ok(/export function edgeStep\(dist: number\)/.test(hook) && !/Math\.ceil/.test(hook), 'one edge speed: edgeStep rounds to the nearest px, one way')
      ok(/:global\(html\.om-row-dragging\) \.board \{ scroll-snap-type: none; \}/.test(boardCss), 'the Kanbans’ column snap rests while a card is lifted (board.module.css; the To-dos board composes it)')
      ok(/prefers-reduced-motion: reduce/.test(hook), 'reduced motion: the hook asks before it springs')
    })

    /* ── L · the Leads board ── */
    await step('L · the Leads board, 1440 (a mouse)', async () => {
      await page.goto(`${BASE}/leads?view=kanban`); await settle(page, 1500)
      await page.mouse.move(5, 5)
      const card = page.locator('[data-stage="New"] [data-kb-row]').first()
      const id = await card.getAttribute('data-kb-id')
      const stageOf = () => one(`select stage from leads where id = '${id}'`)
      const logs = () => one(`select count(*) from stage_logs where lead_id = '${id}'`)
      const was = stageOf(), logs0 = logs()
      const col = (s) => page.locator(`[data-stage="${s}"]`)
      const colOf = () => page.locator(`[data-kb-id="${id}"]`).first().evaluate((el) => el.closest('[data-stage]')?.getAttribute('data-stage')).catch(() => null)
      /* lifted, over a reachable column */
      await lift(page, await center(card), await center(col('Contacted')))
      const drops = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-stage]')].map((c) => [c.getAttribute('data-stage'), c.getAttribute('data-drop')])))
      const c1 = await clones(page)
      ok(c1.length === 1 && /scale\(1\.03\)/.test(c1[0].t), 'lifted: one clone follows the pointer at 1.03', c1)
      ok(await page.locator(`[data-kb-id="${id}"][data-lifted]`).count() === 1, '…its own slot dims')
      ok((await pageMark(page)).cls && !(await pageMark(page)).attr, '…the page wears html.om-row-dragging (the grab cursor, no text selection) (round 6 2026-11-22, a deliberate change)')
      ok(drops.Contacted === 'true' && drops.Met === 'blocked', '…Contacted (reachable) rings, Met (out of reach) dims', drops)
      await shot(page, 'leads-over-target')
      /* the drop: the Move stage window opens, the clone holds dimmed beside it; closing it puts the card back */
      await page.mouse.up(); await page.waitForTimeout(700)
      const held = await clones(page)
      const dialog = page.locator('[role="dialog"]').last()
      ok(await dialog.isVisible().catch(() => false), 'a drop on Contacted opens the Move stage window')
      ok(held.length === 1 && held[0].pending, '…the clone holds where it was dropped, dimmed (data-pending)', held)
      ok(!(await pageMark(page)).cls, '…the page mark is off once let go (round 6 2026-11-22, a deliberate change)')
      await shot(page, 'leads-held')
      await page.keyboard.press('Escape')
      const back = await until(() => clones(page), (c) => c.length === 0 || !c[0].pending, 1500)
      if (await page.locator('[role="dialog"]').count()) { const discard = page.getByRole('button', { name: /Discard|Leave|Close without/i }).first(); if (await discard.count()) await discard.click(); else await page.keyboard.press('Escape') }
      await until(() => clones(page), (c) => c.length === 0 || !c[0].pending, 1500)
      await page.waitForTimeout(220)   // the clone's opacity eases back over the house toggle (150ms) while it springs (~480ms)
      const seen = await clones(page)
      ok(seen.length === 1 && !seen[0].pending && Number(seen[0].op) > 0.95, 'closing the window springs the clone back in full (no longer at 55%) (round 6 2026-11-22, a deliberate change)', { back, seen })
      await until(() => clones(page), (c) => c.length === 0, 3000)
      ok((await clones(page)).length === 0 && await page.locator(`[data-kb-id="${id}"][data-lifted]`).count() === 0, 'closing the window puts the card back (the clone goes, the slot lights)')
      ok(stageOf() === was && logs() === logs0 && await colOf() === 'New', '…nothing moved (DB: stage and stage logs as they were)', { stage: stageOf(), was })
      /* a refused drop: Met */
      await page.waitForTimeout(300)
      await lift(page, await center(card), await center(col('Met')))
      await shot(page, 'leads-over-refused')
      await page.mouse.up(); await page.waitForTimeout(120)
      const settling = await clones(page)
      ok(settling.length === 1 && !settling[0].pending, '…let go there, the clone settles back onto its place (no longer gone the next frame) (round 6 2026-11-22, a deliberate change)', settling)
      await page.waitForTimeout(500)
      ok(/first/i.test(await until(() => snackWords(page), (w) => /first/i.test(w), 3000)), 'a drop on Met is refused with its reason (the snackbar)', await snackWords(page))
      ok(stageOf() === was && logs() === logs0 && await colOf() === 'New' && (await until(() => clones(page), (c) => c.length === 0, 2000)).length === 0, '…nothing moves, the clone goes')
      /* a release on its own column settles back too (round 6 2026-11-22, a deliberate change) */
      const nb0 = await col('New').boundingBox()
      await lift(page, await center(card), { x: nb0.x + nb0.width / 2, y: nb0.y + 160 }, 6)
      await page.mouse.up(); await page.waitForTimeout(120)
      const own = await clones(page)
      ok(own.length === 1 && !own[0].pending, 'a release on its own column: the clone settles back (round 6 2026-11-22, a deliberate change)', own)
      ok((await until(() => clones(page), (c) => c.length === 0, 2000)).length === 0 && stageOf() === was && logs() === logs0, '…then goes, nothing written')
      /* Escape mid-drag */
      await lift(page, await center(card), await center(col('Contacted')))
      await page.keyboard.press('Escape'); await page.waitForTimeout(900)
      /* the button still down: carry on moving — the card is not lifted again and the page mark stays off (round 6 2026-11-22, a deliberate change) */
      const cc = await center(col('Contacted'))
      await page.mouse.move(cc.x + 40, cc.y + 30, { steps: 6 }); await page.waitForTimeout(300)
      ok((await clones(page)).length === 0 && await page.locator(`[data-kb-id="${id}"][data-lifted]`).count() === 0 && !(await pageMark(page)).cls,
        'Escape, then a move with the button down: nothing lifts again, the page mark stays off (round 6 2026-11-22, a deliberate change)', { clones: await clones(page), mark: await pageMark(page) })
      const url0 = page.url()
      await page.mouse.up(); await page.waitForTimeout(700)
      ok(stageOf() === was && await page.locator('[role="dialog"]').count() === 0 && await colOf() === 'New' && page.url() === url0, 'Escape mid-drag puts it back (no window, no write, the release opens nothing)')
      ok(await page.locator(`[data-kb-id="${id}"][data-lifted]`).count() === 0 && (await clones(page)).length === 0, '…the slot lights, the clone goes')
      /* the pointed column's cards scroll under a pointer riding its foot (New holds more than it shows) */
      const nb = await col('New').locator('[data-col-body]').boundingBox()
      const st0 = await col('New').locator('[data-col-body]').evaluate((el) => el.scrollTop)
      await lift(page, await center(card), { x: nb.x + nb.width / 2, y: nb.y + nb.height - 6 }, 8)
      await page.waitForTimeout(700)
      const st1 = await col('New').locator('[data-col-body]').evaluate((el) => el.scrollTop)
      ok(st1 > st0 + 40, 'riding a column’s foot scrolls its cards', { st0, st1 })
      await page.keyboard.press('Escape'); await page.mouse.up(); await page.waitForTimeout(700)
      ok(stageOf() === was, '…and Escape there writes nothing')
      /* the sideways ride reaches the last column: the snap rests while a card is lifted (REG-5975) */
      const board = page.locator('[data-kb-list="lead"]')
      await board.evaluate((el) => { el.scrollLeft = 0 }); await col('New').locator('[data-col-body]').evaluate((el) => { el.scrollTop = 0 }); await page.waitForTimeout(300)   // the foot ride above scrolled New's cards
      const bb = await board.boundingBox()
      const max = await board.evaluate((el) => el.scrollWidth - el.clientWidth)
      await lift(page, await center(card), { x: bb.x + bb.width - 4, y: bb.y + 200 }, 10)
      const snapLifted = await board.evaluate((el) => getComputedStyle(el).scrollSnapType)
      await page.waitForTimeout(2200)
      const sl = await board.evaluate((el) => el.scrollLeft)
      const lostIn = await page.evaluate(() => { const b = document.querySelector('[data-kb-list="lead"]').getBoundingClientRect(); const c = document.querySelector('[data-stage="Lost"]')?.getBoundingClientRect(); return !!c && c.right <= b.right + 2 && c.left >= b.left - 2 })
      ok(max > 100 && sl >= max - 2 && lostIn, 'riding the board’s right edge carries it to the end — Lost in view (it stopped at the column edge before)', { max, sl, lostIn })
      ok(snapLifted === 'none', '…the column snap rests while the card is lifted', snapLifted)
      await page.keyboard.press('Escape'); await page.mouse.up(); await page.waitForTimeout(900)
      ok(stageOf() === was && /x/.test(await board.evaluate((el) => getComputedStyle(el).scrollSnapType)), '…Escape writes nothing, and the snap is back', await board.evaluate((el) => getComputedStyle(el).scrollSnapType))
      await board.evaluate((el) => { el.scrollLeft = 0 }); await page.waitForTimeout(300)
      console.log('  · no keyboard move on this board: a lead moves stage by its stage menu (the table’s cell, the lead’s pill)')
    })

    await step('L · the Leads board, 768 under a finger: a swipe pans the board, nothing lifts', async () => {
      const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const t = await ctx.newPage()
      await t.goto(`${BASE}/leads?view=kanban`); await settle(t, 1500)
      const card = t.locator('[data-stage="New"] [data-kb-row]').first()
      const b = await card.boundingBox()
      const sl0 = await t.locator('[data-kb-list="lead"]').evaluate((el) => el.scrollLeft)
      const r = await swipe(ctx, t, { x: b.x + b.width - 30, y: b.y + 40 }, { x: b.x - 120, y: b.y + 44 })
      const sl1 = await t.locator('[data-kb-list="lead"]').evaluate((el) => el.scrollLeft)
      ok(r.mid && r.mid.lifted === 0 && !r.mid.mark && r.clones.length === 0, 'mid-swipe: no card lifted, no page mark, no clone', r)
      ok(sl1 > sl0 + 40, '…the board pans sideways', { sl0, sl1 })
      await ctx.close()
    })

    /* ── T · the To-dos board ── */
    await step('T · the To-dos board, 1440 (a mouse)', async () => {
      await page.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(page, 1300)
      await page.mouse.move(5, 5)
      const col = (k) => page.locator(`[data-testid="task-board-column"][data-group="${k}"]`)
      const card = (tid) => page.locator(`[data-testid="task-board-card"][data-kb-id="${tid}"]`)
      const colOfCard = (tid) => card(tid).evaluate((el) => el.closest('[data-group]')?.getAttribute('data-group') ?? null).catch(() => null)
      const id = await col('week').locator('[data-testid="task-board-card"]').first().getAttribute('data-kb-id')
      const dueOf = (tid) => one(`select ifnull(due_at, '') from lead_tasks where id = '${tid}'`)
      const was = dueOf(id); restores.push(`update lead_tasks set due_at = ${was || 'null'} where id = '${id}'`)
      /* lifted over Today */
      await lift(page, await center(card(id)), await center(col('today')))
      const drops = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-testid="task-board-column"]')].map((c) => [c.getAttribute('data-group'), c.getAttribute('data-drop')])))
      const c1 = await clones(page)
      ok(c1.length === 1 && /scale\(1\.03\)/.test(c1[0].t) && await card(id).getAttribute('data-lifted') !== null && (await pageMark(page)).cls && !(await pageMark(page)).attr,
        'lifted: the clone at 1.03, the slot dims, html.om-row-dragging (round 6 2026-11-22, a deliberate change)', c1)
      ok(drops.overdue === 'blocked' && drops.today === 'true', '…Overdue dims, the pointed Today rings', drops)
      await shot(page, 'todos-over-target')
      await page.mouse.up()
      const now = await until(() => dueOf(id), (v) => v !== was)
      ok(now !== was && new Date(Number(now) * 1000).toDateString() === new Date().toDateString(), 'a drop on Today writes today (DB)', { was, now })
      ok(/Undo/.test(await until(() => snackWords(page), (w) => /Undo/.test(w), 3000)), '…with Undo', await snackWords(page))
      ok(await until(() => colOfCard(id), (k) => k === 'today') === 'today' && (await until(() => clones(page), (c) => c.length === 0, 3000)).length === 0, '…the card lands in Today, the clone goes')
      await snack(page).getByRole('button', { name: 'Undo' }).last().click()
      ok(await until(() => dueOf(id), (v) => v === was) === was && await until(() => colOfCard(id), (k) => k === 'week') === 'week', 'Undo puts the date back (DB) and the card in Next 7 days')
      /* a refused drop */
      await page.waitForTimeout(400)
      await lift(page, await center(card(id)), await center(col('overdue')))
      await shot(page, 'todos-over-refused')
      await page.mouse.up(); await page.waitForTimeout(250)
      const back = await clones(page)
      ok(back.length === 1 && !back[0].pending, 'a drop on Overdue: the clone springs back (in full, not held)', back)
      await page.waitForTimeout(700)
      ok(dueOf(id) === was && await colOfCard(id) === 'week' && (await clones(page)).length === 0, '…no write, the card where it was, the clone gone')
      /* Escape mid-drag */
      await lift(page, await center(card(id)), await center(col('today')))
      await page.keyboard.press('Escape'); await page.mouse.up(); await page.waitForTimeout(800)
      ok(dueOf(id) === was && await colOfCard(id) === 'week' && await card(id).getAttribute('data-lifted') === null, 'Escape mid-drag puts it back (no write)')
      ok(await page.getByRole('dialog').count() === 0, '…and letting go after it opens nothing')
      /* Escape, the settle long over, the button still down — then let go: nothing opens (REG-5979; it opened the to-do) */
      await lift(page, await center(card(id)), await center(col('today')))
      await page.keyboard.press('Escape'); await page.waitForTimeout(1200)
      await page.mouse.up(); await page.waitForTimeout(800)
      ok(await page.getByRole('dialog').count() === 0 && dueOf(id) === was, 'Escape, a long wait, then let go: the to-do does not open (no write)')
      if (await page.getByRole('dialog').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(500) }
      /* the sideways ride (REG-5975, the snap composed from the Leads board) — at 1100 (a desk window where the four columns are wider than it; they fit from 1280) */
      const nc = await browser.newContext({ viewport: { width: 1100, height: 900 } })
      const np = await nc.newPage()
      await np.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(np, 1300); await np.mouse.move(5, 5)
      const scroller = () => np.evaluate(() => { const el = document.querySelector('[data-testid="task-board-column"]').parentElement; const r = el.getBoundingClientRect(); return { sl: el.scrollLeft, max: el.scrollWidth - el.clientWidth, right: r.right, top: r.top, snap: getComputedStyle(el).scrollSnapType } })
      const t0 = await scroller()
      const nCard = np.locator(`[data-testid="task-board-card"][data-kb-id="${id}"]`)
      await lift(np, await center(nCard), { x: t0.right - 4, y: t0.top + 200 }, 10)
      const tLifted = await scroller()
      await np.waitForTimeout(2200)
      const t1 = await scroller()
      ok(t0.max > 100 && t1.sl >= t0.max - 2 && tLifted.snap === 'none', '1100: riding the board’s right edge carries it to its last column (the snap rests while lifted)', { t0, tLifted, t1 })
      await np.keyboard.press('Escape'); await np.mouse.up(); await np.waitForTimeout(900)
      ok(dueOf(id) === was && /x/.test((await scroller()).snap), '…Escape writes nothing, and the snap is back', await scroller())
      await nc.close()
      /* the column's cards scroll under a pointer riding its foot */
      const lb = await col('later').locator('[data-col-body]').boundingBox()
      const st0 = await col('later').locator('[data-col-body]').evaluate((el) => el.scrollTop)
      await lift(page, await center(card(id)), { x: lb.x + lb.width / 2, y: lb.y + lb.height - 6 }, 10)
      await page.waitForTimeout(600)
      const st1 = await col('later').locator('[data-col-body]').evaluate((el) => el.scrollTop)
      ok(st1 > st0 + 40, 'riding a column’s foot scrolls its cards', { st0, st1 })
      await page.keyboard.press('Escape'); await page.mouse.up(); await page.waitForTimeout(800)
      ok(dueOf(id) === was, '…Escape there writes nothing')
      /* the keyboard's move: ⋮ › Move to… › Today */
      await page.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(page, 1200)
      const k = await col('later').locator('[data-testid="task-board-card"]').first().getAttribute('data-kb-id')
      const kWas = dueOf(k); restores.push(`update lead_tasks set due_at = ${kWas || 'null'} where id = '${k}'`)
      await card(k).locator('[data-testid="task-board-menu"]').focus()
      await page.keyboard.press('Enter'); await page.waitForTimeout(300)
      const items = page.getByRole('menu').last().locator('[role="menuitem"]')
      const n = await items.count()
      let i = 0
      for (; i < n; i++) if (/Move to/.test(await items.nth(i).innerText())) break
      for (let s = 0; s < i; s++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(60) }
      await page.keyboard.press('Enter'); await page.waitForTimeout(300)
      const radios = page.getByRole('menu').last().locator('[role="menuitemradio"]')
      const names = await radios.allInnerTexts()
      const focusedName = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '')
      const ti = names.findIndex((x) => /Today/.test(x)), fi = names.findIndex((x) => x.trim() === focusedName)
      for (let s = fi; s > ti; s--) { await page.keyboard.press('ArrowUp'); await page.waitForTimeout(60) }
      for (let s = fi; s < ti; s++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(60) }
      await page.keyboard.press('Enter')
      const kNow = await until(() => dueOf(k), (v) => v !== kWas)
      ok(kNow !== kWas && new Date(Number(kNow) * 1000).toDateString() === new Date().toDateString(), 'the keyboard: ⋮ › Move to… › Today moves it (DB)', { kWas, kNow })
      await until(() => snackWords(page), (w) => /Undo/.test(w), 3000)
      await snack(page).getByRole('button', { name: 'Undo' }).last().click()
      ok(await until(() => dueOf(k), (v) => v === kWas) === kWas, '…Undo puts it back (DB)')
    })

    await step('T · the To-dos board under a finger (1024 held sideways — 768 upright lists cards, no board): a swipe pans a column, nothing lifts', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
      const t = await ctx.newPage()
      await t.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(t, 1500)
      const body = t.locator('[data-testid="task-board-column"][data-group="week"] [data-col-body]')   // a column whose cards stand in the window
      const c = t.locator('[data-testid="task-board-column"][data-group="week"] [data-testid="task-board-card"]').nth(1)
      const b = await c.boundingBox()
      const st0 = await body.evaluate((el) => el.scrollTop)
      const r = await swipe(ctx, t, { x: b.x + b.width / 2, y: b.y + b.height / 2 }, { x: b.x + b.width / 2 + 4, y: b.y + b.height / 2 - 220 })
      const st1 = await body.evaluate((el) => el.scrollTop)
      ok(r.mid && r.mid.lifted === 0 && !r.mid.mark && r.clones.length === 0, 'mid-swipe: no card lifted, no page mark, no clone', r)
      ok(st1 > st0 + 40, '…the column’s cards pan', { st0, st1 })
      await ctx.close()
    })

    /* ── D · the Dashboard's Arrange cards ── */
    const DANE = one(`select id from members where is_you = 1`)
    const prefs0 = one(`select ifnull(dashboard_prefs, '') from members where id = '${DANE}'`)
    restores.push(`update members set dashboard_prefs = ${prefs0 ? `'${prefs0.replace(/'/g, "''")}'` : 'null'} where id = '${DANE}'`)
    const prefsNow = () => one(`select ifnull(dashboard_prefs, '') from members where id = '${DANE}'`)
    const PAGE = '[data-testid="dashboard"]'
    const columns = (p) => p.evaluate((root) => {
      const pg = document.querySelector(root)
      const col = (i) => [...(pg?.querySelector('[class*="grid"]')?.children[i]?.children ?? [])].filter((el) => el.matches('[data-slot]') && el.getBoundingClientRect().height > 0).map((el) => el.getAttribute('data-slot'))
      return { act: col(0), glance: col(1) }
    }, PAGE)
    const arrange = async (p) => {
      await p.getByTestId('page-menu').click(); await p.waitForTimeout(350)
      await p.getByTestId('page-arrange').locator('[role="menuitem"]').first().click(); await p.waitForTimeout(700)
    }
    await step('D · the Dashboard’s Arrange cards, 1440 (a mouse)', async () => {
      await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' }); await settle(page, 1500)
      await arrange(page)
      await page.evaluate(() => window.scrollTo(0, 0)); await page.mouse.move(5, 5); await page.waitForTimeout(300)
      const before = await columns(page)
      const grip = page.getByTestId('grip-projects')
      /* lifted, carried above Pipeline (the studio's order has Pipeline first in the right column) */
      const pipe = page.locator(`${PAGE} [data-slot="pipeline"]`)
      const pb = await pipe.boundingBox()
      await lift(page, await center(grip), { x: pb.x + pb.width / 2, y: pb.y + 10 }, 14)
      await page.waitForTimeout(700)
      const c1 = await clones(page)
      const mid = await columns(page)
      ok(c1.length === 1 && /scale\(1\.03\)/.test(c1[0].t) && (await pageMark(page)).cls, 'lifted: the clone at 1.03, html.om-row-dragging', c1)
      ok(await page.locator(`${PAGE} [data-slot="projects"][data-lifted]`).count() === 1, '…its own place dims')
      ok(before.glance.indexOf('projects') > before.glance.indexOf('pipeline') && mid.glance.indexOf('projects') < mid.glance.indexOf('pipeline'), '…and travels above Pipeline as the pointer passes', { before, mid })
      await shot(page, 'dash-over-target')
      await page.mouse.up(); await page.waitForTimeout(1000)
      const after = await columns(page)
      ok(after.glance.indexOf('projects') < after.glance.indexOf('pipeline') && (await clones(page)).length === 0, 'let go: Projects stays above Pipeline, the clone settles and goes', after)
      ok(await until(() => prefsNow(), (v) => v !== prefs0) !== prefs0 && /projects/.test(prefsNow()), '…kept on the record (dashboard_prefs)')
      /* put back: Reset's Undo-free way — the record as it was */
      sql(restores[restores.length - 1])
      await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' }); await settle(page, 1500)
      await arrange(page); await page.evaluate(() => window.scrollTo(0, 0)); await page.mouse.move(5, 5); await page.waitForTimeout(300)
      ok(JSON.stringify(await columns(page)) === JSON.stringify(before), '…put back (the record restored, the order as it was)')
      /* a drop where it was writes nothing */
      const g = await center(page.getByTestId('grip-projects'))
      await lift(page, g, { x: g.x + 30, y: g.y + 20 }, 4)
      await page.mouse.up(); await page.waitForTimeout(900)
      ok(prefsNow() === prefs0 && JSON.stringify(await columns(page)) === JSON.stringify(before), 'a drop where it was writes nothing (no refused place on this page)')
      /* Escape mid-drag */
      await lift(page, await center(page.getByTestId('grip-projects')), { x: pb.x + pb.width / 2, y: pb.y + 10 }, 14)
      await page.waitForTimeout(500)
      ok((await columns(page)).glance.indexOf('projects') < (await columns(page)).glance.indexOf('pipeline'), '…(mid-drag, before Escape: it had travelled above Pipeline)')
      await page.keyboard.press('Escape'); await page.waitForTimeout(1000); await page.mouse.up(); await page.waitForTimeout(300)
      ok(JSON.stringify(await columns(page)) === JSON.stringify(before) && prefsNow() === prefs0, 'Escape mid-drag puts it back (no write)')
      ok(await page.getByTestId('arrange-bar').count() === 1 && (await clones(page)).length === 0 && !(await pageMark(page)).cls, '…the page stays in Arrange cards; the clone and the mark go')
      /* the page rides the window's foot */
      const y0 = await page.evaluate(() => scrollY)
      await lift(page, await center(page.getByTestId('grip-projects')), { x: 900, y: 1024 - 6 }, 10)
      await page.waitForTimeout(700)
      const y1 = await page.evaluate(() => scrollY)
      ok(y1 > y0 + 40, 'riding the window’s foot scrolls the page', { y0, y1 })
      await page.keyboard.press('Escape'); await page.waitForTimeout(1000); await page.mouse.up(); await page.waitForTimeout(300)
      ok(prefsNow() === prefs0, '…Escape there writes nothing')
      /* the keyboard grip */
      await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300)
      await page.getByTestId('grip-projects').focus()
      await page.keyboard.press('Space'); await page.waitForTimeout(200)
      ok(await page.getByTestId('grip-projects').getAttribute('aria-pressed') === 'true', 'the keyboard: Space lifts the card (aria-pressed)')
      await page.keyboard.press('ArrowDown'); await page.waitForTimeout(300)
      await page.keyboard.press('Space'); await page.waitForTimeout(600)
      const kb = await columns(page)
      ok(kb.glance.indexOf('projects') === before.glance.indexOf('projects') + 1 && /put down/.test(await page.getByTestId('arrange-said').innerText()), '…↓ moves it one down, Space puts it down (said)', kb)
      ok(await until(() => prefsNow(), (v) => v !== prefs0) !== prefs0, '…kept on the record')
      sql(restores[restores.length - 1])
      await page.getByTestId('arrange-done').click().catch(() => {}); await page.waitForTimeout(300)
    })

    await step('D · the Dashboard, 768 under a finger: a swipe on a card scrolls the page; a finger on the grip lifts', async () => {
      const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const t = await ctx.newPage()
      await t.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' }); await settle(t, 1500)
      await arrange(t)
      const body = await t.locator(`${PAGE} [data-slot="day"]`).boundingBox()
      const y0 = await t.evaluate(() => scrollY)
      const r = await swipe(ctx, t, { x: body.x + body.width / 2 + 60, y: Math.min(body.y + 120, 900) }, { x: body.x + body.width / 2 + 60, y: Math.min(body.y + 120, 900) - 300 })
      const y1 = await t.evaluate(() => scrollY)
      ok(r.mid && r.mid.lifted === 0 && !r.mid.mark && r.clones.length === 0, 'a swipe on a card: nothing lifts', r)
      ok(y1 > y0 + 40, '…the page scrolls', { y0, y1 })
      await t.getByTestId('grip-projects').scrollIntoViewIfNeeded(); await t.evaluate(() => window.scrollBy(0, -200)); await t.waitForTimeout(500)
      const g = await t.getByTestId('grip-projects').boundingBox()
      const cdp = await ctx.newCDPSession(t)
      const at = (x, y) => [{ x, y, id: 1 }]
      const x0 = g.x + g.width / 2, yy = g.y + g.height / 2
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(x0, yy) })
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(x0, yy + i * 6) }); await t.waitForTimeout(30) }
      await t.waitForTimeout(300)
      ok(await t.locator(`${PAGE} [data-slot="projects"][data-lifted]`).count() === 1 && (await clones(t)).length === 1, 'a finger on the grip lifts the card (the grip is a handle)')
      await t.keyboard.press('Escape'); await t.waitForTimeout(300)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await t.waitForTimeout(1000)
      ok(prefsNow() === prefs0 && (await clones(t)).length === 0, '…Escape puts it back (no write)')
      await ctx.close()
    })

    /* ── R · reduced motion: the clone settles at once (REG-5976) ── */
    await step('R · reduced motion, 1440: a release that moves nothing — the clone is gone at once', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
      const r = await ctx.newPage()
      r.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
      await r.goto(`${BASE}/leads?view=kanban`); await settle(r, 1500); await r.mouse.move(5, 5)
      const lc = r.locator('[data-stage="New"] [data-kb-row]').first()
      const nb = await r.locator('[data-stage="New"]').boundingBox()
      await lift(r, await center(lc), { x: nb.x + nb.width / 2, y: nb.y + 160 }, 6)
      ok((await clones(r)).length === 1, 'the Leads board: lifted, one clone (the lift itself is unchanged)')
      await r.mouse.up(); await r.waitForTimeout(60)
      ok((await clones(r)).length === 0 && await r.locator('[data-stage="New"] [data-lifted]').count() === 0, '…let go on its own column: the clone is gone at once, the slot lit (no spring)', await clones(r))
      await r.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(r, 1300); await r.mouse.move(5, 5)
      const tc = r.locator('[data-testid="task-board-column"][data-group="week"] [data-testid="task-board-card"]').first()
      await lift(r, await center(tc), await center(r.locator('[data-testid="task-board-column"][data-group="overdue"]')))
      await r.mouse.up(); await r.waitForTimeout(60)
      ok((await clones(r)).length === 0, 'the To-dos board: a drop on Overdue — the clone is gone at once', await clones(r))
      await r.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' }); await settle(r, 1500)
      await arrange(r); await r.evaluate(() => window.scrollTo(0, 0)); await r.mouse.move(5, 5); await r.waitForTimeout(300)
      const g = await center(r.getByTestId('grip-projects'))
      await lift(r, g, { x: g.x + 30, y: g.y + 20 }, 4)
      await r.mouse.up(); await r.waitForTimeout(120)
      ok((await clones(r)).length === 0 && prefsNow() === prefs0, 'the Dashboard: a drop where it was — the clone is gone within two frames (the order drawn first), nothing written', await clones(r))
      await r.getByTestId('arrange-done').click().catch(() => {})
      await ctx.close()
    })

    ok(errors.length === 0, 'no page errors', errors)
  } finally {
    for (const q of restores) { try { sql(q) } catch { /* best effort */ } }
    await browser.close()
    putBack()
  }
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
