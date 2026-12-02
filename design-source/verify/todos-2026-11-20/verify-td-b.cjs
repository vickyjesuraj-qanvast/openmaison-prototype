// To-dos round 2 · lane B — the calm Kanban (D10), built on Vicky's "go with all your recommendations and build it" (2026-11-20, REG-5520…).
// One block per rule:
//  A · the board at 1440 (a mouse, the Designer): the due-date columns in order (Overdue · Today · Next 7 days · Later), each card in the column
//      its date says, the counts, Overdue's red word, neutral columns with no rule under the head, "Add a to-do" at the end of every column but
//      Overdue, the card's client line, ring + title, the due words (dueChip — late in red, nothing else red), the faces; at rest no ⋮ and no
//      person_add beside faces, under the pointer both, nobody-on-it's grey person_add always; the unseen band + bold title; the board fills the
//      page's height and the page doesn't scroll; a press on the card opens the to-do; ↵ on the focused title opens it; the ⋮'s rows.
//  B · moving: a drag to Today sets today at the card's own time (DB) + "Due today · Undo" (Undo puts the date back, DB); while lifted Overdue
//      dims and the pointed column rings; Escape mid-drag puts it back (no write); a drop on Overdue springs back (no write); a drop on Later
//      opens the date picker beside the card (no write until a day is picked); ⋮ › Move to… lists the columns it may go to (not Overdue) with
//      its own ticked, and moves it (DB) + Undo.
//  C · the tick on a card: it stays in its column, the ring fills green, the title is struck through; the ring again reopens it (DB both ways).
//  D · Add a to-do in Today: a to-do due today is made (DB) and its panel opens — removed again by the probe.
//  E · grouped by client (the To-dos place): one column per client, the record under the name, "n overdue" in red, Go to project with ?from=,
//      no client line on the cards, no drag and no Move to…, the board scrolls sideways (pagers) when the columns don't fit.
//  F · a project's tab grouped by milestone: a drag into another milestone moves it (DB) + Undo; the due-date board names each card's milestone.
//  G · the Owner: the same board, a drag to Today + Undo.
//  H · 1280 (a mouse): the four due-date columns fit side by side.  I · 1024 × 768 a touch tablet held sideways: the ⋮ and the person_add at
//      rest, 44 targets, Move to… moves it (no drag under a finger).
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-td-b.cjs <port | base URL> <scratch.db> [shotDir]
// Registry line for the landing (design-source/verify/regression/probes.cjs): add('td-b', 'todos-2026-11-20/verify-td-b.cjs', { args: ['$BASE', '$DB', '$L/shots'] })
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-td-b.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots-b')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`   // a port, or the regression runner's $BASE
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const as = (member) => sql(`update members set is_you = case when id = '${member}' then 1 else 0 end`)
const WAS_YOU = one(`select id from members where is_you = 1`)

/* the host's clock is this machine's: the board's buckets, worked out here from the records (task-groups.ts dueBucketOf) */
const DAY = 86400000
/* (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7) the app's one clock (lib/format.ts): today is the studio's day (Singapore); a due with a time falls on the studio's day it
   happens in, a date with no time is its own date — so between 21:30 and midnight in India the board's Today is the studio's next day */
const dayNo = (ms) => { const d = new Date(ms); return d.getHours() || d.getMinutes() ? Math.floor((ms + 8 * 3_600_000) / DAY) : Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY) }
const todayNo = () => Math.floor((Date.now() + 8 * 3_600_000) / DAY)
const bucketOf = (dueSec, done) => { if (done) return 'done'; if (!dueSec) return 'later'; const d = dayNo(Number(dueSec) * 1000), t = todayNo(); if (d < t) return 'overdue'; if (d === t) return 'today'; return d - t <= 7 ? 'week' : 'later' }
const dueOf = (id) => one(`select ifnull(due_at, '') from lead_tasks where id = '${id}'`)
const doneOf = (id) => one(`select done from lead_tasks where id = '${id}'`)
const titleOf = (id) => one(`select title from lead_tasks where id = '${id}'`)

const P2 = 'a3f655a3-c603-42b0-af12-2767a0500138'   // P-2026-002 · Benjamin Han
const BOARD = '[data-testid="tasks-board"]'
const col = (page, key) => page.locator(`[data-testid="task-board-column"][data-group="${key}"]`)
const card = (page, id) => page.locator(`[data-testid="task-board-card"][data-kb-id="${id}"]`)
const colOfCard = (page, id) => card(page, id).evaluate((el) => el.closest('[data-group]')?.getAttribute('data-group') ?? null).catch(() => null)
const snack = (page) => page.locator('[data-om-snackbar]')
const undo = (page) => snack(page).getByRole('button', { name: 'Undo' }).last()
const center = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + Math.min(b.height / 2, 60) } }
/** A mouse drag, the Leads board's way: down on the card, a few steps out, over the target, up. */
async function dragTo(page, from, to, { release = true, escape = false } = {}) {
  await from.scrollIntoViewIfNeeded(); await page.waitForTimeout(150)
  const a = await center(from), b = await center(to)
  await page.mouse.move(a.x, a.y); await page.mouse.down()
  await page.mouse.move(a.x + 12, a.y + 6, { steps: 3 })
  await page.mouse.move(b.x, b.y, { steps: 12 }); await page.waitForTimeout(120)
  if (escape) { await page.keyboard.press('Escape'); await page.mouse.up(); return }
  if (release) await page.mouse.up()
}
const restores = []   // what the probe changed, put back in finally
/* every record a press here can touch — the to-dos, their members, the Activity lines and the bell's rows a tick or a date writes — copied aside
   first and put back whole at the end (opening a to-do stamps it seen; a tick writes Activity) */
const SNAP = ['lead_tasks', 'task_assignees', 'lead_events', 'notifications', 'notification_outbox']
const snapshot = () => { for (const t of SNAP) sql(`drop table if exists _tdb_${t}; create table _tdb_${t} as select * from ${t};`) }
const putBack = () => { for (const t of SNAP) sql(`delete from ${t}; insert into ${t} select * from _tdb_${t}; drop table _tdb_${t};`) }

async function main() {
  const browser = await chromium.launch()
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await desk.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  snapshot()
  try {
    as('germaine')

    await step('A · the board at 1440 (Designer)', async () => {
      await page.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(page, 1200)
      ok(await page.locator(BOARD).count() === 1, 'the board draws')
      const keys = await page.locator('[data-testid="task-board-column"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-group')))
      ok(JSON.stringify(keys) === JSON.stringify(['overdue', 'today', 'week', 'later']), 'Overdue · Today · Next 7 days · Later, in order', keys.join(','))
      const names = await page.locator('[data-testid="task-board-column"] h3').allInnerTexts()
      ok(names.join('|') === 'Overdue|Today|Next 7 days|Later', 'the heads name them', names.join('|'))   // (the consistency round 2026-11-25, a deliberate change) R2: Late   // (Overdue again 2026-11-25, a deliberate change)
      /* every card in the column its date says; the counts are the cards */
      let wrong = 0, total = 0
      for (const k of keys) {
        const ids = await col(page, k).locator('[data-testid="task-board-card"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-kb-id')))
        const count = Number(await col(page, k).locator('[data-testid="task-board-count"]').innerText())
        ok(count === ids.length, `${k}: the count says its ${ids.length} cards`, String(count))
        for (const id of ids) { total++; const [due, done] = sql(`select ifnull(due_at,''), done from lead_tasks where id = '${id}'`).split('|'); if (bucketOf(due, done === '1') !== k) wrong++ }
      }
      ok(total > 0 && wrong === 0, `${total} cards, each in the column its date says`, `${wrong} misplaced`)
      const openTotal = Number(one(`select count(*) from lead_tasks t left join leads l on l.id = t.lead_id where t.done = 0 and (t.lead_id is null or l.deleted_at is null)`))
      ok(total <= openTotal && total >= openTotal - 6, 'every open to-do in reach is on the board', `${total} of ${openTotal}`)
      /* the calm look */
      const look = await page.evaluate(() => {
        const cols = [...document.querySelectorAll('[data-testid="task-board-column"]')]
        const head = cols[0].firstElementChild
        const tok = getComputedStyle(document.documentElement).getPropertyValue('--om-color-surface-bg').trim()
        const probe = document.createElement('div'); probe.style.background = tok; document.body.appendChild(probe); const bg = getComputedStyle(probe).backgroundColor; probe.remove()
        const red = (() => { const p = document.createElement('div'); p.style.color = 'var(--om-color-tertiary-red-default)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c })()
        return { bgs: cols.map((c) => getComputedStyle(c).backgroundColor), bg, shadow: getComputedStyle(head).boxShadow, overdue: getComputedStyle(cols[0].querySelector('h3')).color, today: getComputedStyle(cols[1].querySelector('h3')).color, red }
      })
      ok(look.bgs.every((b) => b === look.bg), 'neutral columns (surface-bg)', look.bgs.join(' '))
      ok(look.shadow === 'none', 'no rule or shadow under a head', look.shadow)
      ok(look.overdue === look.red && look.today !== look.red, 'Overdue in red words, the others not')
      const adds = await page.locator('[data-testid="task-board-add"]').evaluateAll((els) => els.map((e) => e.closest('[data-group]').getAttribute('data-group')))
      ok(adds.join(',') === 'today,week,later', '"Add a to-do" ends every column but Overdue', adds.join(','))
      ok((await words(page.locator('[data-testid="task-board-add"]').first().locator('span').last())) === 'New to-do', 'its words: "New to-do"')   // (the consistency round 2026-11-25, a deliberate change) R10
      /* a project card: the client line, the ring, the title, the due words, the faces */
      const pid = one(`select t.id from lead_tasks t where t.lead_id = '2b6d6bfc-5d25-48c8-904a-6f7a7c85cec3' and t.done = 0 and t.due_at is not null order by t.due_at desc limit 1`)
      const c = card(page, pid)
      const clientWords = (loc) => words(loc.locator('[data-testid="task-board-client"] [class*="contextText"]'))
      ok((await clientWords(c)) === 'Benjamin Han · P-2026-002', 'the client line: "Benjamin Han · P-2026-002"', await clientWords(c))
      ok((await words(c.locator('[data-testid="task-board-title"]'))) === titleOf(pid), 'the title')
      const dueWords = await words(c.locator('[data-testid="task-board-due"]'))
      const d = new Date(Number(dueOf(pid)) * 1000)
      /* (the regression 2026-11-29, a probe fix) a due in another year carries its year (“Fri 1 Jan ’27”) — only this year's is left out (round 10 R1) */
      ok(new RegExp(`^(Today|Tomorrow|${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]} ${d.getDate()} [A-Z][a-z]{2}( ’\\d{2})?)( · \\d{1,2}:\\d{2} [AP]M)?$`).test(dueWords), 'the due day in short words', dueWords)
      ok(await c.locator('[data-testid="task-board-faces"] [role="img"]').count() >= 1, 'the members’ faces')
      /* a lead card: "Kelvin Goh · Lead · New" style */
      const lid = one(`select t.id from lead_tasks t join leads l on l.id = t.lead_id where t.done = 0 and l.deleted_at is null and not exists (select 1 from projects p where p.lead_id = l.id and p.deleted_at is null) limit 1`)
      if (lid) ok(/^.+ · Lead · .+$/.test(await clientWords(card(page, lid))), 'a lead’s card: "{name} · Lead · {stage}"', await clientWords(card(page, lid)))
      /* late in red, nothing else red */
      const late = page.locator('[data-group="overdue"] [data-testid="task-board-due"]').first()
      if (await late.count()) {
        ok(!/overdue/.test(await late.evaluate((e) => { const c = e.cloneNode(true); c.querySelectorAll('.visually-hidden').forEach((x) => x.remove()); return c.textContent })) && / · overdue$/.test(await words(late)), 'in the Overdue column a card says its day alone; its hidden words keep "· overdue" (Vicky’s pending calls 2026-11-25, a deliberate change) OD-8', await words(late))   // (Overdue again 2026-11-25, a deliberate change)
        ok(await late.evaluate((e) => getComputedStyle(e).color) === look.red, '…in red')
      }
      const todayDue = page.locator('[data-group="today"] [data-testid="task-board-due"]').first()
      if (await todayDue.count()) ok(await todayDue.evaluate((e) => getComputedStyle(e).color) !== look.red && /^Today/.test(await words(todayDue)), 'Today’s words quiet: "Today · …"', await words(todayDue))
      /* at rest: no ⋮, no person_add beside faces; under the pointer: both */
      const opacity = (loc) => loc.evaluate((e) => Number(getComputedStyle(e.closest('span[class*="menu"], span[class*="assign"]') ?? e).opacity))
      await page.mouse.move(5, 5); await page.waitForTimeout(250)
      ok(await opacity(c.locator('[data-testid="task-board-menu"]')) === 0, 'at rest the ⋮ waits')
      ok(await opacity(c.locator('[data-testid="task-board-assign"]')) === 0, 'at rest the person_add beside the faces waits')
      await shot(page, 'b-1440-due-rest')
      await c.hover(); await page.waitForTimeout(350)
      ok(await opacity(c.locator('[data-testid="task-board-menu"]')) === 1, 'under the pointer the ⋮ shows')
      ok(await opacity(c.locator('[data-testid="task-board-assign"]')) === 1, '…and the person_add beside the faces')
      await shot(page, 'b-1440-due-hover')
      /* nobody on it: the grey person_add at rest */
      const lone = one(`select t.id from lead_tasks t left join leads l on l.id = t.lead_id where t.done = 0 and (t.lead_id is null or l.deleted_at is null) and not exists (select 1 from task_assignees a where a.task_id = t.id) and ifnull(t.external_name, '') = '' limit 1`)
      if (lone) { await page.mouse.move(5, 5); await page.waitForTimeout(250); ok(await opacity(card(page, lone).locator('[data-testid="task-board-assign"]')) === 1, 'nobody on it: the person_add at rest (a state)') }
      /* the unseen band + bold title */
      const unseen = one(`select t.id from lead_tasks t left join leads l on l.id = t.lead_id where t.done = 0 and t.seen_at is null and (t.lead_id is null or l.deleted_at is null) limit 1`)
      if (unseen) {
        const u = await card(page, unseen).evaluate((e) => ({ band: getComputedStyle(e, '::before').width, weight: getComputedStyle(e.querySelector('[data-testid="task-board-title"]')).fontWeight }))
        ok(u.band === '4px' && Number(u.weight) >= 700, 'unseen: the 4px band and a bold title', JSON.stringify(u))
      }
      /* the board fills the page; the page doesn't scroll */
      const fill = await page.evaluate((sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return { bottom: b.bottom, vh: innerHeight, scroll: document.documentElement.scrollHeight - innerHeight } }, BOARD)
      ok(fill.bottom > fill.vh - 64 && fill.bottom <= fill.vh && fill.scroll <= 1, 'the board fills the page’s height; the page doesn’t scroll', JSON.stringify(fill))
      /* a press anywhere on the card opens the to-do */
      await c.locator('[data-testid="task-board-due"]').click()
      const panel = page.getByRole('dialog', { name: /To-do|Task/ })
      ok(await until(() => panel.count(), (n) => n > 0) > 0, 'a press on the card opens its to-do')
      const panelText = async () => `${await words(panel)} ${await panel.evaluate((e) => [...e.querySelectorAll('input, textarea')].map((i) => i.value).join(' ')).catch(() => '')}`
      ok((await until(panelText, (t) => t.includes(titleOf(pid)))).includes(titleOf(pid)), '…this one')
      await page.keyboard.press('Escape'); await page.waitForTimeout(400)
      if (await panel.count()) { await panel.getByRole('button', { name: /Close/ }).first().click().catch(() => {}); await page.waitForTimeout(400) }
      /* ↵ on the focused title opens it; focus shows the card's ⋮ */
      await c.locator('[data-testid="task-board-title"]').focus()
      ok(await opacity(c.locator('[data-testid="task-board-menu"]')) === 1, 'focus inside the card shows its ⋮')
      await page.keyboard.press('Enter')
      ok(await until(() => panel.count(), (n) => n > 0) > 0, '↵ on the title opens it')
      await page.keyboard.press('Escape'); await page.waitForTimeout(400)
      if (await panel.count()) { await panel.getByRole('button', { name: /Close/ }).first().click().catch(() => {}); await page.waitForTimeout(400) }
      /* the keyboard layer walks the cards (data-kb-list / row / open): J lands on the first card, ↵ opens it */
      await page.mouse.move(5, 5); await page.evaluate(() => { const a = document.activeElement; if (a instanceof HTMLElement) a.blur() })
      await page.keyboard.press('j'); await page.waitForTimeout(200); await page.keyboard.press('Enter')
      const firstId = await page.locator('[data-testid="task-board-card"]').first().getAttribute('data-kb-id')
      ok((await until(panelText, (t) => t.includes(titleOf(firstId)))).includes(titleOf(firstId)), 'J then ↵ opens the first card (the keyboard layer)')
      await page.keyboard.press('Escape'); await page.waitForTimeout(400)
      if (await panel.count()) { await panel.getByRole('button', { name: /Close/ }).first().click().catch(() => {}); await page.waitForTimeout(400) }
      /* the ⋮ by keyboard: ↵ opens it on its first row, ↓ walks to Move to…, ↵ opens that level on its first column */
      await c.locator('[data-testid="task-board-menu"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(250)
      for (let i = 0; i < 6; i++) { if ((await page.evaluate(() => document.activeElement?.textContent ?? '')).startsWith('Move to')) break; await page.keyboard.press('ArrowDown') }
      await page.keyboard.press('Enter'); await page.waitForTimeout(250)
      const focused = await page.evaluate(() => ({ role: document.activeElement?.getAttribute('role'), checked: document.activeElement?.getAttribute('aria-checked'), text: document.activeElement?.textContent?.trim() }))
      ok(focused.role === 'menuitemradio' && focused.checked === 'true', 'by keyboard: ⋮ › Move to… opens on the column the card is in, focused', JSON.stringify(focused))
      /* an arrow walks to the next column (↑ from the last one — ↓ there wraps to the level's ‹ row) */
      await page.keyboard.press(focused.text === 'Later' ? 'ArrowUp' : 'ArrowDown')
      const next = await page.evaluate(() => ({ role: document.activeElement?.getAttribute('role'), text: document.activeElement?.textContent?.trim() }))
      ok(next.role === 'menuitemradio' && next.text !== focused.text, '…an arrow walks to the next column', JSON.stringify(next))
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      /* the ⋮'s rows */
      await c.hover(); await c.locator('[data-testid="task-board-menu"]').click(); await page.waitForTimeout(250)
      const rows = (await page.getByRole('menu').last().locator('[role^="menuitem"]').allInnerTexts()).map((x) => x.replace(/chevron_(right|left)/g, '').trim())
      ok(['Edit', 'Mark as done', 'Move to…', 'Rename', 'Save as template', 'Duplicate', 'Delete'].every((r) => rows.some((x) => x.trim() === r)), 'the ⋮: Edit · Mark as done · Move to… · Rename · Save as template · Duplicate · Delete', rows.join(' | '))   // (the sales demo 2026-12-01, a deliberate change) REG-7592: "Save as template", one wording
      await page.getByRole('menu').last().getByRole('menuitem', { name: 'Move to…' }).click(); await page.waitForTimeout(200)
      const level = await page.getByRole('menu').last().locator('[role="menuitemradio"]').evaluateAll((els) => els.map((e) => `${e.textContent.trim()}${e.getAttribute('aria-checked') === 'true' ? '*' : ''}`))
      const here = await colOfCard(page, pid)
      const want = ['today', 'week', 'later'].map((k) => `${{ today: 'Today', week: 'Next 7 days', later: 'Later' }[k]}${k === here ? '*' : ''}`)
      ok(JSON.stringify(level) === JSON.stringify(want), 'Move to…: Today · Next 7 days · Later (never Overdue), its own ticked', level.join(','))
      await shot(page, 'b-1440-move-to')
      await page.keyboard.press('Escape'); await page.waitForTimeout(250)
      ok(errors.length === 0, 'no page errors', errors.join(' | '))
    })

    await step('B · moving a card', async () => {
      await page.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(page, 1000)
      /* a card in Next 7 days with a time of its own, dragged to Today */
      const id = await col(page, 'week').locator('[data-testid="task-board-card"]').first().getAttribute('data-kb-id')
      const was = dueOf(id); restores.push(`update lead_tasks set due_at = ${was || 'null'} where id = '${id}'`)
      const wasD = new Date(Number(was) * 1000)
      /* the lift: Overdue dims, Today rings */
      await dragTo(page, card(page, id), col(page, 'today'), { release: false })
      const drops = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-testid="task-board-column"]')].map((c) => [c.getAttribute('data-group'), c.getAttribute('data-drop')])))
      ok(drops.overdue === 'blocked' && drops.today === 'true' && drops.later !== 'blocked', 'while lifted: Overdue dims, the pointed Today rings', JSON.stringify(drops))
      ok(await card(page, id).getAttribute('data-lifted') !== null, '…the card’s slot dims')
      await shot(page, 'b-1440-drag')
      await page.mouse.up()
      const now = await until(() => dueOf(id), (v) => v !== was)
      const nd = new Date(Number(now) * 1000), today = new Date()
      ok(dayNo(nd.getTime()) === todayNo() && nd.getHours() === (wasD.getHours() || (wasD.getMinutes() ? 0 : 10)) && nd.getMinutes() === wasD.getMinutes(), 'dropped on Today: due today at its own time (DB)', `${wasD.toString()} → ${nd.toString()}`)
      ok(/Due today/.test(await until(() => words(snack(page)), (w) => /Due today/.test(w))), 'the snackbar: "Due today" + Undo', await words(snack(page)))
      ok(await until(() => colOfCard(page, id), (k) => k === 'today') === 'today', 'the card lands in Today')
      await page.waitForTimeout(400)
      ok(await page.locator('body > [aria-hidden="true"][class*="card"]').count() === 0, 'the clone is gone')
      await undo(page).click()
      ok(await until(() => dueOf(id), (v) => v === was) === was, 'Undo puts the date back (DB)')
      ok(await until(() => colOfCard(page, id), (k) => k === 'week') === 'week', '…and the card back in Next 7 days')
      /* Escape mid-drag: nothing moves */
      await dragTo(page, card(page, id), col(page, 'today'), { escape: true }); await page.waitForTimeout(700)
      ok(dueOf(id) === was && await colOfCard(page, id) === 'week' && await card(page, id).getAttribute('data-lifted') === null, 'Escape mid-drag puts it back (no write)')
      ok(await page.getByRole('dialog', { name: /To-do|Task/ }).count() === 0, '…and letting go after it opens nothing')
      /* a drop on Overdue springs back */
      await dragTo(page, card(page, id), col(page, 'overdue')); await page.waitForTimeout(800)
      ok(dueOf(id) === was && await colOfCard(page, id) === 'week', 'a drop on Overdue springs back (no write)')
      ok(await page.locator('body > [aria-hidden="true"][class*="card"]').count() === 0, '…and its clone goes')
      /* a drop on Later: the date picker beside the card, no write until a day is picked */
      await dragTo(page, card(page, id), col(page, 'later')); await page.waitForTimeout(500)
      const picker = page.getByRole('dialog', { name: 'Due date' })
      ok(await picker.count() === 1, 'a drop on Later opens the date picker')
      const pb = await picker.boundingBox(), cb = await card(page, id).boundingBox()
      ok(pb && cb && Math.abs(pb.x - cb.x) < 400 && (Math.abs(pb.y - cb.y - cb.height) < 40 || Math.abs(pb.y + pb.height - cb.y) < 40), '…beside the card', JSON.stringify({ pb, cb }))
      ok(dueOf(id) === was, '…nothing written yet')
      await page.waitForTimeout(400)
      ok(await page.locator('body > [aria-hidden="true"][class*="card"]').count() === 0 && await card(page, id).getAttribute('data-lifted') === null, '…the card is back in its slot beside the question')
      await shot(page, 'b-1440-drop-later-picker')
      await page.keyboard.press('Escape'); await page.waitForTimeout(400)
      ok(dueOf(id) === was, 'closing the picker leaves the date as it was')
      /* ⋮ › Move to… › Today (the keyboard's and a finger's drag) */
      const later = await col(page, 'later').locator('[data-testid="task-board-card"]').first().getAttribute('data-kb-id')
      const laterWas = dueOf(later); restores.push(`update lead_tasks set due_at = ${laterWas || 'null'} where id = '${later}'`)
      await card(page, later).hover(); await card(page, later).locator('[data-testid="task-board-menu"]').click()
      await page.getByRole('menu').last().getByRole('menuitem', { name: 'Move to…' }).click()
      await page.getByRole('menu').last().getByRole('menuitemradio', { name: 'Today' }).click()
      const moved = await until(() => dueOf(later), (v) => v !== laterWas)
      ok(dayNo(Number(moved) * 1000) === todayNo(), '⋮ › Move to… › Today moves it (DB)')
      ok(await until(() => colOfCard(page, later), (k) => k === 'today') === 'today', '…into Today')
      await undo(page).click()
      ok(await until(() => dueOf(later), (v) => v === laterWas) === laterWas, '…and Undo puts it back')
    })

    await step('C · the tick on a card', async () => {
      await page.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(page, 1000)
      const id = await col(page, 'later').locator('[data-testid="task-board-card"]').nth(1).getAttribute('data-kb-id')
      const pos = await col(page, 'later').locator('[data-testid="task-board-card"]').evaluateAll((els, x) => els.findIndex((e) => e.getAttribute('data-kb-id') === x), id)
      await card(page, id).locator('[data-testid="task-board-ring"]').click()
      ok(await until(() => doneOf(id), (v) => v === '1') === '1', 'the ring ticks it (DB)')
      await page.waitForTimeout(600)
      ok(await colOfCard(page, id) === 'later', 'it keeps its column')
      const pos2 = await col(page, 'later').locator('[data-testid="task-board-card"]').evaluateAll((els, x) => els.findIndex((e) => e.getAttribute('data-kb-id') === x), id)
      ok(pos2 === pos, '…and its place in it', `${pos} → ${pos2}`)
      const look = await card(page, id).evaluate((e) => ({ kept: e.hasAttribute('data-kept'), strike: getComputedStyle(e.querySelector('[class*="titleText"]')).textDecorationLine, ring: getComputedStyle(e.querySelector('[data-testid="task-board-ring"]')).color, glow: getComputedStyle(e, '::after').animationName }))
      const green = await page.evaluate(() => { const p = document.createElement('div'); p.style.color = 'var(--om-color-tertiary-green-default)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c })
      ok(look.kept && look.strike.includes('line-through') && look.ring === green, 'the ring green, the title struck through', JSON.stringify(look))
      ok(/keptGlow/.test(look.glow), '…the card glows green for a moment', look.glow)
      ok(await card(page, id).locator('[data-testid="task-board-ring"] [data-pop]').count() === 1, '…its check pops in')
      await card(page, id).scrollIntoViewIfNeeded(); await shot(page, 'b-1440-ticked')
      await card(page, id).locator('[data-testid="task-board-ring"]').click()
      ok(await until(() => doneOf(id), (v) => v === '0') === '0', 'the ring again reopens it (DB)')
    })

    await step('D · Add a to-do in Today', async () => {
      await page.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(page, 1000)
      const before = Number(one(`select count(*) from lead_tasks`))
      const newest = () => one(`select id from lead_tasks order by created_at desc limit 1`)
      const prior = newest()
      await col(page, 'today').locator('[data-testid="task-board-add"]').click()
      const id = await until(newest, (v) => v !== prior)
      if (id !== prior) restores.unshift(`delete from task_assignees where task_id = '${id}'`, `delete from lead_tasks where id = '${id}'`)
      ok(Number(one(`select count(*) from lead_tasks`)) === before + 1, 'Add a to-do makes one (DB)')
      ok(bucketOf(dueOf(id), false) === 'today', '…due today — the column’s day')
      const panel = page.getByRole('dialog', { name: /To-do|Task/ })
      ok(await until(() => panel.count(), (n) => n > 0) > 0, '…and opens it to name it')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      if (id !== prior) { sql(`delete from task_assignees where task_id = '${id}'; delete from lead_tasks where id = '${id}'`); restores.splice(0, 2) }
    })

    await step('E · grouped by client', async () => {
      await page.goto(`${BASE}/tasks?view=kanban&group=client&scope=all`); await settle(page, 1000)
      const benj = col(page, `p:${P2}`)
      ok(await benj.count() === 1, 'a column per client — Benjamin Han’s project')
      ok((await words(benj.locator('h3'))) === 'Benjamin Han', 'the client’s name first')
      const sub = await words(benj.locator('[data-testid="task-board-sub"]'))
      ok(/^P-2026-002 · HDB 5-Room/.test(sub), 'the record under it', sub)
      const late = sql(`select due_at from lead_tasks where lead_id = '2b6d6bfc-5d25-48c8-904a-6f7a7c85cec3' and done = 0 and due_at is not null`).split('\n').filter(Boolean).filter((x) => dayNo(Number(x) * 1000) < todayNo()).length   // (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7)
      if (late) ok(sub.endsWith(`${late} overdue`), `"${late} overdue" in red`, sub)
      const go = benj.locator('[data-testid="task-board-go"]')
      ok(/^\/projects\/a3f655a3-c603-42b0-af12-2767a0500138\/tasks\?from=%2Ftasks/.test(await go.getAttribute('href') ?? ''), 'Go to project, with the way back', await go.getAttribute('href'))
      ok(await page.locator('[data-testid="task-board-client"]').count() === 0, 'no client line on the cards — the columns are the clients')
      ok(await page.locator('[data-testid="task-board-card"][data-movable]').count() === 0, 'no drag between clients')
      const c1 = benj.locator('[data-testid="task-board-card"]').first()
      await c1.hover(); await c1.locator('[data-testid="task-board-menu"]').click(); await page.waitForTimeout(200)
      ok(await page.getByRole('menu').last().getByRole('menuitem', { name: 'Move to…' }).count() === 0, '…nor a Move to…')
      await page.keyboard.press('Escape'); await page.waitForTimeout(400)
      const general = await page.locator('[data-testid="task-board-column"]').last().getAttribute('data-group')
      ok(general === 'general' || !Number(one(`select count(*) from lead_tasks where lead_id is null and done = 0`)), 'General last')
      const sw = await page.evaluate(() => { const b = document.querySelector('[data-kb-list="task"]'); return { sw: b.scrollWidth, cw: b.clientWidth } })
      const ncol = await page.locator('[data-testid="task-board-column"]').count()
      if (ncol > 4) {
        ok(sw.sw > sw.cw, 'more clients than fit: the board scrolls sideways', JSON.stringify(sw))
        ok(await page.getByRole('button', { name: 'Scroll columns right' }).count() === 1, '…with the pager')
      }
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page itself never scrolls sideways')
      await shot(page, 'b-1440-client')
    })

    await step('F · a project’s tab', async () => {
      await page.goto(`${BASE}/projects/${P2}/tasks?view=kanban`); await settle(page, 1200)
      ok(await page.locator(BOARD).count() === 1, 'the board on the project’s To-dos')
      ok(await page.locator('[data-testid="task-board-client"]').count() === 0, 'one client: no client line')
      const ms = page.locator('[data-testid="task-board-milestone"]')
      ok(await ms.count() > 0, 'each card names its milestone')
      await shot(page, 'b-1440-project-due')
      await page.goto(`${BASE}/projects/${P2}/tasks?view=kanban&group=milestone`); await settle(page, 1200)
      const keys = await page.locator('[data-testid="task-board-column"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-group')))
      const order = sql(`select id from project_milestones where project_id = '${P2}' order by position`).split('\n').filter(Boolean)
      ok(keys.slice(0, -1).every((k, i) => k === order[i]) && keys[keys.length - 1] === 'none', 'the milestones in their order, then Not in a milestone', keys.join(','))
      ok(await page.locator('[data-testid="task-board-milestone"]').count() === 0, 'a milestone’s cards don’t repeat it')
      const src = page.locator('[data-testid="task-board-column"]').filter({ has: page.locator('[data-testid="task-board-card"]') }).first()
      const id = await src.locator('[data-testid="task-board-card"]').first().getAttribute('data-kb-id')
      const was = one(`select ifnull(milestone_id, '') from lead_tasks where id = '${id}'`)
      restores.push(`update lead_tasks set milestone_id = ${was ? `'${was}'` : 'null'} where id = '${id}'`)
      const target = keys.find((k) => k !== (was || 'none') && k !== 'none')
      await dragTo(page, card(page, id), col(page, target))
      ok(await until(() => one(`select ifnull(milestone_id, '') from lead_tasks where id = '${id}'`), (v) => v === target) === target, 'a drag into another milestone moves it (DB)')
      ok(/Moved into/.test(await until(() => words(snack(page)), (w) => /Moved into/.test(w))), 'the snackbar says where + Undo', await words(snack(page)))
      ok(await until(() => colOfCard(page, id), (k) => k === target) === target, '…and the card lands there')
      await shot(page, 'b-1440-project-milestone')
      await undo(page).click()
      ok(await until(() => one(`select ifnull(milestone_id, '') from lead_tasks where id = '${id}'`), (v) => v === was) === was, 'Undo puts it back (DB)')
    })

    await step('F2 · a lead\u2019s tab', async () => {
      await page.goto(`${BASE}/leads/2bc08444-0409-47c3-9675-0750977c5838/tasks?view=kanban`); await settle(page, 1200)
      ok(await page.locator(BOARD).count() === 1, 'the board on a lead\u2019s To-dos')
      const keys = await page.locator('[data-testid="task-board-column"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-group')))
      ok(['overdue', 'today', 'week', 'later'].every((k) => keys.includes(k)), 'the four due-date columns stand, empty ones too', keys.join(','))
      ok(await page.locator('[data-testid="task-board-client"]').count() === 0, 'one client: no client line')
      const n = Number(one(`select count(*) from lead_tasks where lead_id = '2bc08444-0409-47c3-9675-0750977c5838' and done = 0`))
      ok(await page.locator('[data-testid="task-board-card"]').count() === n, `its ${n} open to-dos`)
      const fill = await page.evaluate((sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return { bottom: b.bottom, vh: innerHeight, scroll: document.documentElement.scrollHeight - innerHeight } }, BOARD)
      /* the lead's page keeps 88 under its centre (the Maison AI button's room) and its quick-link rail sets the page's own height */
      ok(fill.bottom > fill.vh - 140 && fill.scroll <= 8, 'the board fills the page there too', JSON.stringify(fill))
      await shot(page, 'b-1440-lead')
    })

    await step('G · the Owner', async () => {
      as('dane')
      await page.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(page, 1000)
      ok(await page.locator(BOARD).count() === 1 && await page.locator('[data-testid="task-board-card"]').count() > 0, 'the board draws for the Owner')
      const id = await col(page, 'week').locator('[data-testid="task-board-card"]').last().getAttribute('data-kb-id')
      const was = dueOf(id); restores.push(`update lead_tasks set due_at = ${was || 'null'} where id = '${id}'`)
      await dragTo(page, card(page, id), col(page, 'today'))
      ok(dayNo(Number(await until(() => dueOf(id), (v) => v !== was)) * 1000) === todayNo(), 'the Owner drags one to Today (DB)')
      await undo(page).click()
      ok(await until(() => dueOf(id), (v) => v === was) === was, '…and Undo puts it back')
      await shot(page, 'b-1440-owner')
      as('germaine')
    })

    await step('H · 1280 (a mouse)', async () => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(page, 1000)
      const fit = await page.evaluate(() => { const b = document.querySelector('[data-kb-list="task"]'); return { sw: b.scrollWidth, cw: b.clientWidth } })
      ok(fit.sw <= fit.cw + 1, 'the four due-date columns fit side by side', JSON.stringify(fit))
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1), 'the page scrolls neither way')
      await shot(page, 'b-1280-due')
      await page.setViewportSize({ width: 1440, height: 1024 })
    })

    await step('I · a touch tablet held sideways (1024 × 768)', async () => {
      const tab = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
      const t = await tab.newPage()
      try {
        await t.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(t, 1200)
        ok(await t.locator(BOARD).count() === 1, 'the board on a touch tablet held sideways')
        const c = t.locator('[data-testid="task-board-card"]').filter({ has: t.locator('[data-testid="task-board-faces"]') }).first()
        const m = await c.evaluate((e) => {
          const op = (s) => Number(getComputedStyle(e.querySelector(s).closest('span[class*="menu"], span[class*="assign"]')).opacity)
          const box = (el) => { const r = el.getBoundingClientRect(); const a = getComputedStyle(el, '::after'); return { w: Math.max(r.width, parseFloat(a.width) || 0), h: Math.max(r.height, parseFloat(a.height) || 0) } }
          return { menu: op('[data-testid="task-board-menu"]'), assign: op('[data-testid="task-board-assign"]'), ring: box(e.querySelector('[data-testid="task-board-ring"]')), kebab: box(e.querySelector('[data-testid="task-board-menu"]')), faces: box(e.querySelector('[data-testid="task-board-faces"]')) }
        })
        ok(m.menu === 1 && m.assign === 1, 'under a finger the ⋮ and the person_add stand at rest', JSON.stringify(m))
        ok([m.ring, m.kebab, m.faces].every((b) => b.w >= 44 && b.h >= 44), 'the ring, the ⋮ and the faces are 44 under a finger', JSON.stringify(m))
        const add = await t.locator('[data-testid="task-board-add"]').first().boundingBox()
        ok(add && add.height >= 44, 'Add a to-do is 44 tall', JSON.stringify(add))
        ok(await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing runs off sideways')
        await shot(t, 'b-1024-touch')
        /* a finger moves a card through ⋮ › Move to… */
        const id = await t.locator('[data-group="week"] [data-testid="task-board-card"]').first().getAttribute('data-kb-id')
        const was = dueOf(id); restores.push(`update lead_tasks set due_at = ${was || 'null'} where id = '${id}'`)
        const tc = t.locator(`[data-testid="task-board-card"][data-kb-id="${id}"]`)
        await tc.locator('[data-testid="task-board-menu"]').tap()
        await t.getByRole('menu').last().getByRole('menuitem', { name: 'Move to…' }).tap()
        await t.getByRole('menu').last().getByRole('menuitemradio', { name: 'Today' }).tap()
        ok(dayNo(Number(await until(() => dueOf(id), (v) => v !== was)) * 1000) === todayNo(), 'a finger: ⋮ › Move to… › Today (DB)')
        await t.locator('[data-om-snackbar]').getByRole('button', { name: 'Undo' }).last().tap()
        ok(await until(() => dueOf(id), (v) => v === was) === was, '…Undo')
      } finally { await tab.close() }
    })
    await step('J · a phone (390): no Kanban — the cards stay', async () => {
      const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
      const t = await ph.newPage()
      try {
        await t.goto(`${BASE}/tasks?view=kanban&scope=all`); await settle(t, 1200)
        ok(await t.locator(BOARD).count() === 0 && await t.locator('[data-testid="task-card"]').count() > 0, 'below 768 the board isn\u2019t drawn; the phone keeps its cards (D2)')
        await shot(t, 'b-390-phone')
      } finally { await ph.close() }
    })
  } finally {
    for (const q of restores.reverse()) { try { sql(q) } catch (e) { console.log('  ! restore failed:', q, e.message) } }
    try { putBack() } catch (e) { console.log('  ! put back failed:', e.message) }
    as(WAS_YOU || 'germaine')
    await browser.close()
  }
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
