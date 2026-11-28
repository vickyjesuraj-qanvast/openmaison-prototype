// The calm project (2026-11-21) — Vicky: "continue with the next set of pending modules as per the ideation we did earlier"; the Calm screens round
// for a project, Urban Home's screen 6 (Jerrold's U-27…U-39), as a Designer (Germaine) on Benjamin Han's project:
//  P1  the Schedule's To-dos column — 320 beside the timeline at 1440 (under it at 1024, under the rows at 390): "To-dos · n open" against the DB,
//      "+ New to-do" (Enter adds, the lead's members on it), the open to-dos grouped Overdue · Today · Next 7 days · Later with their counts, each
//      the list's line (due words, faces), the first eight then "n more in <group>" opening the To-dos tab with the way back; a tick with the house
//      Undo keeps the line in place; a press opens the to-do's own panel in place
//  P2  up to two 32 × 32 photos (r4) of the milestone's published updates on its row, "+n" past two, a press opens the file viewer with ?from=
//  P3  no payment words, diamonds, Next payment or the legend's diamond sentence on the Schedule (Payments still has them)
//  P4  Today · Contractors · New milestone in the house secondary look, Share n changes the one outlined primary; a row's ⋮ waits for the pointer
//      (Mark done stays at rest); "+1 week" in secondary ink
//  P5  the Overview's brief draws no button a Needs your attention row offers; "This week" in plain secondary words
//  P6  a Needs row keeps one verb — the second in its ⋮, which waits for the pointer
//  P7  the Overview's dates without this year's year
//  + no sideways scroll at 1280 · 1440 · 390, the shots the outcome names.
// Run against `next start` on a scratch DB — never local.db. What it writes is put back from a copy taken at the start.
// Usage: NODE_PATH=<worktree>/node_modules node verify-cp.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-cp.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
/* (the studio knobs 2026-11-27, a deliberate change) the To-dos column beside the Schedule (REG-5680) and the Schedule without its payment marks (REG-5682) are — a studio's knob now, unset on OpenMaison's standard
   (lib/studios/knobs.ts). This probe tests the studio's behaviour, so it sets the knob on its scratch studio and puts the `knobs` row back as found. */
const KNOBS0 = sql(`select value from settings where key = 'knobs'`)
sql(`insert into settings (key, value, updated_at) values ('knobs', '${JSON.stringify({ ...(KNOBS0 ? JSON.parse(KNOBS0) : {}), 'projects.schedule_todos': 'beside', 'projects.schedule_payment_marks': 'hidden' })}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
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
/* the purple the Calm count reads (measure.js): a blue channel well over the others */
const purple = (c) => { const m = String(c).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m) return false; const [r, g, b, a] = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]; return a >= 0.5 && b > 180 && r < 150 && g < 110 && b - g > 90 }
const DUE_WORDS = /^(Today|Tomorrow|(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)( ’\d\d)?)( · \d{1,2}:\d{2} (AM|PM))?( · overdue)?$/   // (Overdue again 2026-11-25, a deliberate change)
const YEAR_NOW = String(new Date().getFullYear()).slice(2)

const P = 'a3f655a3-c603-42b0-af12-2767a0500138'
const LEAD = one(`select lead_id from projects where id = '${P}'`)
const TABLES = ['lead_tasks', 'task_assignees', 'task_tags', 'task_attachments', 'lead_events', 'notifications', 'notification_outbox', 'project_compliance']
const BACKUP = DB.replace(/\.db$/, '') + `.cp-${process.pid}.bak`
const you0 = one(`select id from members where is_you = 1`)
fs.copyFileSync(DB, BACKUP)
function putBack() {
  const stmts = ['PRAGMA foreign_keys = OFF;', `ATTACH '${BACKUP}' AS b;`, 'BEGIN;', ...TABLES.flatMap((t) => [`DELETE FROM main.${t};`, `INSERT INTO main.${t} SELECT * FROM b.${t};`]), `UPDATE members SET is_you = (id = '${you0}');`, 'COMMIT;', 'DETACH b;']
  const f = path.join(path.dirname(DB), `cp-${process.pid}.sql`)
  fs.writeFileSync(f, stmts.join('\n'))
  execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`)
  fs.unlinkSync(f); fs.unlinkSync(BACKUP)
}
const sig = () => sql(`select count(*), sum(done) from lead_tasks`) + '|' + sql(`select count(*) from lead_events`)
const sig0 = sig()
const as = (member) => sql(`update members set is_you = (id = '${member}')`)

/* the open to-dos by the list's due groups, on this machine's clock (the server's): Overdue · Today · Next 7 days · Later */
const DAY = 86_400_000
const sod = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime() }
function expectedGroups() {
  const rows = sql(`select id, coalesce(due_at, '') from lead_tasks where lead_id = '${LEAD}' and done = 0`).split('\n').filter(Boolean).map((l) => { const [id, due] = l.split('|'); return { id, due: due ? Number(due) * 1000 : null } })
  /* (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7 — today is the studio’s day; a due with a time falls on the studio’s day it happens in) */
  const dayNo = (ms) => { const d = new Date(ms); return d.getHours() || d.getMinutes() ? Math.floor((ms + 8 * 3_600_000) / DAY) : Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY) }
  const today = Math.floor((Date.now() + 8 * 3_600_000) / DAY)
  const g = { Overdue: 0, Today: 0, 'Next 7 days': 0, Later: 0 }   // (the consistency round 2026-11-25, a deliberate change — W, R2) the to-dos' "Late" group (its key stays `overdue`)   // (Overdue again 2026-11-25, a deliberate change)
  for (const r of rows) {
    if (r.due === null) { g.Later++; continue }
    const d = dayNo(r.due)
    if (d < today) g.Overdue++   // (Overdue again 2026-11-25, a deliberate change)
    else if (d === today) g.Today++
    else if (d - today <= 7) g['Next 7 days']++
    else g.Later++
  }
  return { total: rows.length, groups: Object.entries(g).filter(([, n]) => n > 0) }
}
/* each milestone's photos in its published updates — the row's thumbnails */
const photosOf = () => {
  const out = {}
  for (const l of sql(`select m.title, count(*) from project_updates u join project_milestones m on m.id = u.milestone_id join project_update_files uf on uf.update_id = u.id join lead_files f on f.id = uf.file_id where u.project_id = '${P}' and u.status = 'published' and u.deleted_at is null and f.deleted_at is null and f.kind in ('image', 'photo') and f.thumb is not null group by m.id`).split('\n').filter(Boolean)) { const [t, n] = l.split('|'); out[t] = Number(n) }
  return out
}

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  const ctx = async (o = {}) => { const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); await c.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('om.')) localStorage.removeItem(k) } catch {} }); const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(`${o.viewport?.width ?? 1440}: ${e.message}`)); return { c, p } }
  const col = (p) => p.locator('[data-testid="schedule-todos"]')
  const todoPanel = (p) => p.locator('aside[role="dialog"][aria-label="To-do"]')
  try {
    as('germaine')
    ok(one(`select role from members where id = 'germaine'`) === 'Designer', 'Germaine is a Designer')
    const { c, p } = await ctx()

    await step('the pages at rest, before anything is written (the shots)', async () => {
      await go(p, `/projects/${P}`)
      await p.mouse.move(5, 1000); await settle(p, 400)
      await shot(p, 'cp-overview-1440')
      for (const [w, h, o, name] of [[1024, 768, {}, 'cp-schedule-1024'], [390, 844, { isMobile: true, hasTouch: true }, 'cp-schedule-390']]) {
        const { c: cx, p: px } = await ctx({ viewport: { width: w, height: h }, ...o })
        await go(px, `/projects/${P}/schedule`)
        await shot(px, name, { fullPage: true })
        await cx.close()
      }
      ok(true, 'the Overview at 1440, the Schedule at 1024 and 390 at rest, shot')
    })

    await step('P1 · the To-dos column beside the timeline (1440)', async () => {
      await go(p, `/projects/${P}/schedule`)
      await p.mouse.move(5, 1000)
      ok(await col(p).count() === 1, 'the Schedule draws the project’s To-dos column')
      const cb = await col(p).boundingBox(), tl = await p.locator('[data-testid="schedule-timeline"]').boundingBox(), sm = await p.locator('[data-testid="schedule-summary"]').boundingBox()   // (the standard page 2026-11-25, a deliberate change) the demo's Schedule has no top again
      ok(cb && Math.abs(cb.width - 320) <= 1, `the column is 320 wide (${cb && Math.round(cb.width)})`)
      ok(cb && tl && cb.x >= tl.x + tl.width + 16 && Math.abs(cb.y - (sm?.y ?? 0)) <= 2, 'beside the schedule, at the right, its top on the summary’s', JSON.stringify({ cb, tl, sm }))
      const exp = expectedGroups()
      const head = await words(col(p).locator('[data-card="schedule-todos-card"] > div').first())
      /* (the consistency round 2026-11-25, a deliberate change) the lead's card words "Open to-dos · 13", and the group heads in the To-dos table's look
         — the name, then its count in secondary ink (no "·") */
      ok(head.startsWith('Open to-dos') && !/·\s*\d/.test(head), `the head says “Open to-dos” — no sum: every group counts itself (Vicky 2026-11-25, a deliberate change — main's patch 4; the standard page 2026-11-25) (${head})`)
      const heads = (await col(p).locator('[data-testid="schedule-todos-group"]').allInnerTexts()).map((h) => h.replace(/\s+/g, ' ').trim())
      ok(JSON.stringify(heads) === JSON.stringify(exp.groups.map(([g, n]) => `${g} · ${n}`)), `the groups and their counts are the list’s, against the DB — “Title · n” (Vicky's pending calls 2026-11-25, a deliberate change) R10-2: ${heads.join(' | ')}`, JSON.stringify(exp.groups))
      const overdueHead = col(p).locator('[data-testid="schedule-todos-group"][data-group="overdue"] > span').first()
      if (await overdueHead.count()) ok(/rgb\(2\d\d, \d+, \d+\)/.test(await overdueHead.evaluate((el) => getComputedStyle(el).color)), 'Overdue in red words')
      const lines = col(p).locator('[data-testid="schedule-todo"]')
      const n = await lines.count()
      ok(n === Math.min(8, exp.total), `the first eight lines show (${n} of ${exp.total})`)
      const dues = await col(p).locator('[data-testid="todo-line-due"]').allInnerTexts()
      ok(dues.length > 0 && dues.every((d) => DUE_WORDS.test(d.replace(/\s+/g, ' ').trim())), 'each due in the list’s short words', dues.join(' | '))
      ok(await col(p).locator('[data-testid="todo-line-faces"]').count() >= 1, 'who is on them, as faces')
      /* "n more in <group>": the rest of the group the eight cut short, a door to the To-dos tab with the way back */
      const more = col(p).locator('[data-testid="schedule-todos-more"]')
      if (exp.total > 8) {
        const t = await words(more)
        const g = exp.groups[exp.groups.length - 1]
        const shownLast = await col(p).locator('[data-testid="schedule-todos-group"]').last().evaluate((el) => el.nextElementSibling?.querySelectorAll('[data-testid="schedule-todo"]').length ?? 0)
        ok(t === `${g[1] - shownLast} more in ${g[0]}`, `“${t}” counts what the group holds past the eight`)
        const href = await more.first().getAttribute('href')
        ok(href && href.startsWith(`/projects/${P}/tasks`) && decodeURIComponent(href).includes(`from=/projects/${P}/schedule`), `it opens the project’s To-dos tab with the way back (${href})`)
        ok(!purple(await more.first().evaluate((el) => getComputedStyle(el).color)), 'a quiet door at rest (secondary ink)')
      } else ok(await more.count() === 0, 'every to-do shows — no “more” line')
      ok(await col(p).locator('[data-testid="schedule-todos-new"]').count() === 1, '“+ New to-do” under the head')
      await shot(p, 'cp-schedule-1440-rest')
      await col(p).screenshot({ path: path.join(dir, 'cp-schedule-1440-column.png') }).catch(() => {})
    })

    await step('P1 · a tick keeps its place, the house Undo puts it back', async () => {
      const first = col(p).locator('[data-testid="schedule-todo"]').first()
      const title = (await first.locator('[data-testid="schedule-todo-open"]').innerText()).trim()
      const id = one(`select id from lead_tasks where lead_id = '${LEAD}' and done = 0 and title = '${title.replace(/'/g, "''")}'`)
      const n0 = await col(p).locator('[data-testid="schedule-todo"]').count()
      await first.locator('[data-testid="schedule-todo-tick"]').click()
      ok(await until(() => one(`select done from lead_tasks where id = '${id}'`), (v) => v === '1') === '1', `the tick lands (${title})`)
      await settle(p, 900)
      ok(await col(p).locator('[data-testid="schedule-todo"][data-kept]').count() === 1 && await col(p).locator('[data-testid="schedule-todo"]').count() === n0, 'the ticked line keeps its place, struck through')
      const snack = p.locator('button', { hasText: /^Undo$/ }).last()
      ok(await snack.isVisible().catch(() => false) && /completed/.test(await words(p.locator('text=/completed/').last())), 'the house snackbar: “To-do completed” · Undo')
      await snack.click()
      ok(await until(() => one(`select done from lead_tasks where id = '${id}'`), (v) => v === '0') === '0', 'Undo opens it again')
      await settle(p, 900)
      ok(await col(p).locator('[data-testid="schedule-todo"][data-kept]').count() === 0 && await col(p).locator('[data-testid="schedule-todo"]').count() === n0, '…and it is an open line in its place again')
    })

    await step('P1 · a press opens the to-do in place; + New to-do adds', async () => {
      await col(p).locator('[data-testid="schedule-todo"]').nth(1).locator('[data-testid="todo-line-due"]').click(); await settle(p, 900)
      ok(await todoPanel(p).isVisible() && new URL(p.url()).pathname === `/projects/${P}/schedule`, 'a press on the line opens the to-do’s own panel over the Schedule')
      await p.keyboard.press('Escape'); await settle(p, 500)
      ok(!(await todoPanel(p).isVisible()), 'Esc closes it, the Schedule stays')
      const before = Number(one(`select count(*) from lead_tasks where lead_id = '${LEAD}'`))
      await col(p).locator('[data-testid="schedule-todos-new"]').click(); await settle(p, 300)
      const box = col(p).locator('[data-testid="todo-add-line"] input')
      ok(await box.isVisible() && await box.evaluate((el) => el === document.activeElement), 'the list’s add row opens, the caret in it')
      await box.fill('Probe — check the site photos'); await box.press('Enter')
      const id = await until(() => one(`select id from lead_tasks where lead_id = '${LEAD}' and title = 'Probe — check the site photos'`), (v) => !!v)
      ok(!!id && Number(one(`select count(*) from lead_tasks where lead_id = '${LEAD}'`)) === before + 1, 'Enter adds it to the project')
      const members = sql(`select member_id from task_assignees where task_id = '${id}' order by member_id`).split('\n').filter(Boolean)
      const leadMembers = sql(`select member_id from lead_assignees where lead_id = '${LEAD}' order by member_id`).split('\n').filter(Boolean)
      ok(JSON.stringify(members) === JSON.stringify(leadMembers), `the lead’s members on it, as the To-dos tab starts them (${members.join(', ')})`)
      await p.keyboard.press('Escape'); await settle(p, 1200)
      ok(await col(p).locator('[data-testid="schedule-todo"]', { hasText: 'Probe — check the site photos' }).count() === 1, 'the new to-do shows in the column, even past the first eight')
      const exp = expectedGroups()
      { const g = (await col(p).locator('[data-testid="schedule-todos-group"]').allInnerTexts()).reduce((n, h) => n + Number((/(\d+)\s*$/.exec(h.trim()) ?? [0, 0])[1]), 0)
        ok(g === exp.total, `the groups' counts follow (${g} of ${exp.total} open) (Vicky 2026-11-25, a deliberate change — the head has no sum; the standard page 2026-11-25)`) }
    })

    await step('P2 · a milestone’s photos on its row', async () => {
      await go(p, `/projects/${P}/schedule`)
      const want = photosOf()
      ok(Object.keys(want).length >= 1, `the demo’s published updates carry photos (${JSON.stringify(want)})`)
      for (const [title, total] of Object.entries(want)) {
        const row = p.locator('[data-kb-row]', { has: p.locator('[data-testid="milestone-name"]', { hasText: title }) }).first()
        const thumbs = row.locator('[data-testid="milestone-photo"]')
        const more = row.locator('[data-testid="milestone-photos-more"]')
        const shown = await thumbs.count()
        ok(shown === Math.min(2, total) && (total > 2 ? (await words(more)) === `+${total - 2}` : await more.count() === 0), `${title}: ${shown} of ${total} photos${total > 2 ? ` and +${total - 2}` : ''}`)
      }
      const rowsWithout = await p.locator('[data-kb-row]').evaluateAll((rs) => rs.filter((r) => !r.querySelector('[data-testid="milestone-photo"]')).length)
      ok(rowsWithout === Number(one(`select count(*) from project_milestones where project_id = '${P}' and deleted_at is null`)) - Object.keys(want).length, 'nothing on a row with none')
      const t = p.locator('[data-testid="milestone-photo"]').first()
      const b = await t.boundingBox()
      const r = await t.evaluate((el) => getComputedStyle(el).borderRadius)
      ok(b && Math.round(b.width) === 32 && Math.round(b.height) === 32 && r === '4px', `32 × 32, radius 4 (${b && Math.round(b.width)} × ${b && Math.round(b.height)}, ${r})`)
      const href = await t.getAttribute('href')
      ok(href && new RegExp(`^/projects/${P}/files/[^?]+\\?from=`).test(href) && decodeURIComponent(href).includes(`/projects/${P}/schedule`), `a press opens the file viewer with the way back (${href})`)
      await t.click(); await p.waitForURL(/\/files\//, { timeout: 8000 }).catch(() => {}); await settle(p, 900)
      ok(/\/projects\/[^/]+\/files\//.test(new URL(p.url()).pathname), 'the house file viewer opens on that photo')
    })

    await step('P3 · the payment marks leave the Schedule', async () => {
      await go(p, `/projects/${P}/schedule`)
      for (const id of ['milestone-pay', 'payment-diamond', 'next-payment', 'phone-payment']) ok(await p.locator(`[data-testid="${id}"]`).count() === 0, `no ${id}`)
      /* (Vicky 2026-11-25, a deliberate change) the legend's sentence waits behind its ⓘ — a press says it */
      await p.getByTestId('schedule-legend-info').click(); await p.waitForTimeout(500)
      const leg = await words(p.getByText(/The line marks today/).first())
      ok(/The line marks today/.test(leg) && !/diamond/i.test(leg), 'the legend (behind its ⓘ) says nothing of diamonds')
      ok(!/Next payment/.test(await words(p.locator('[data-testid="schedule-summary"]'))), 'the summary has no Next payment')
      await go(p, `/projects/${P}/money`)
      ok(/30%|Mid-Project|payment/i.test(await words(p.locator('main'))), 'Payments still has the payments')
    })

    await step('P4 · a quieter toolbar and rows', async () => {
      await go(p, `/projects/${P}/schedule`)
      await p.mouse.move(5, 1000); await settle(p, 300)
      const colorOf = (sel) => p.locator(sel).first().evaluate((el) => { const s = getComputedStyle(el); return { c: s.color, b: s.borderTopColor, bw: s.borderTopWidth } })
      const today = await colorOf('[data-testid="schedule-today"]')
      ok(!purple(today.c), `Today in the secondary look (${today.c})`)
      if (await p.locator('[data-testid="schedule-crew"]').count()) { const k = await colorOf('[data-testid="schedule-crew"]'); ok(!purple(k.c), `Contractors in the secondary look (${k.c})`) }
      const nm = await colorOf('[data-testid="add-milestone"]')
      ok(purple(nm.c) && purple(nm.b), `New milestone outlined primary — a record tab's create, R8 (${nm.c} · ${nm.b}) (the consistency round 2026-11-25, a deliberate change)`)
      if (await p.locator('[data-testid="schedule-share"]').count()) { const s = await colorOf('[data-testid="schedule-share"]'); ok(purple(s.c) && purple(s.b), `Share n changes keeps the outlined primary (${s.c})`) }
      const kebabs = p.locator('[data-kb-row] [data-testid="milestone-kebab"]')
      const rest = await kebabs.evaluateAll((ks) => ks.map((k) => Number(getComputedStyle(k.closest('[class*="rowKebab"]') ?? k).opacity)))
      ok(rest.length > 0 && rest.every((o) => o === 0), `every row’s ⋮ waits at rest (${rest.join(',')})`)
      ok(await p.locator('[data-testid="mark-done"]').first().isVisible(), 'the current milestone’s Mark done stays at rest')
      const row = p.locator('[data-kb-row]').nth(2)
      await row.locator('[data-testid="milestone-name"]').hover(); await settle(p, 400)
      const hovered = await row.locator('[data-testid="milestone-kebab"]').evaluate((k) => Number(getComputedStyle(k.closest('[class*="rowKebab"]') ?? k).opacity))
      ok(hovered === 1, 'its ⋮ shows under the pointer')
      await shot(p, 'cp-schedule-1440-hover')
      await row.locator('[data-testid="milestone-kebab"]').click(); await settle(p, 400)
      await p.mouse.move(5, 1000); await settle(p, 300)
      ok(await p.locator('[role="menu"]').first().isVisible() && Number(await row.locator('[class*="rowKebab"]').evaluate((e) => getComputedStyle(e).opacity)) === 1, 'it stays while its menu is open')
      await p.keyboard.press('Escape'); await settle(p, 300)
      const shift = p.locator('[data-testid="milestone-shift"]')
      if (await shift.count()) { const c = await shift.first().evaluate((el) => getComputedStyle(el).color); ok(!/rgb\(\d+, \d+, (1[5-9]\d|2\d\d)\)/.test(c) || !purple(c), `"${await words(shift)}" in secondary ink (${c})`) ; ok(/^\+\d+ (day|days|week|weeks)$/.test(await words(shift)), 'its words kept') }
    })

    await step('P5 · P6 · P7 · the Overview', async () => {
      /* (the standard page 2026-11-25, a deliberate change) back to the pre-24-Nov reading: the demo's project has its Overview again — the brief, Needs your attention, the info column,
         Progress and Recent activity (Schedule first's tops are read by the project page's own probes) */
      await go(p, `/projects/${P}`)
      await p.mouse.move(5, 1000); await settle(p, 300)
      const needs = p.locator('[data-card="needs"]')
      const needWords = (await needs.locator('[data-row-actions] > span:not([class*="rowMore"]) button').allInnerTexts()).map((t) => t.trim())
      const brief = p.locator('section[aria-label="Maison AI brief"]')
      const briefButtons = (await brief.locator('button').allInnerTexts()).map((t) => t.trim()).filter((t) => t && !/^Show (more|less)$/.test(t))
      const weekRow = await needs.locator('[data-testid="need-week-update"]').count() > 0
      ok(briefButtons.every((b) => !needWords.includes(b) && !(weekRow && b === 'Draft an update about this week')), `the brief draws no step a Needs row offers (brief: ${JSON.stringify(briefButtons)} · rows: ${JSON.stringify(needWords)})`)
      ok(!briefButtons.includes('Record a payment'), '“Record a payment” is not in the brief (the Needs row and the header have it)')
      const tag = brief.locator('[data-testid="brief-tag"]')
      ok(await tag.count() === 1 && (await tag.innerText()).trim() === 'This week' && await tag.evaluate((el) => getComputedStyle(el).textTransform) === 'none' && !purple(await tag.evaluate((el) => getComputedStyle(el).color)), 'the brief names its week in plain words: “This week”')
      ok(/\./.test(await words(brief)), 'the brief keeps its sentence')
      const inv = needs.locator('[data-testid^="need-"]').filter({ hasText: /INV-/ }).first()
      ok(await inv.count() === 1, 'the invoice row is on the card')
      const verbs = (await inv.locator('[data-row-actions] > span:not([class*="rowMore"]) button').allInnerTexts()).map((t) => t.trim()).filter(Boolean)
      ok(JSON.stringify(verbs) === JSON.stringify(['Record a payment']), `the invoice row keeps one verb (${verbs.join(' · ')})`)
      const more = inv.locator('[data-testid="need-more"]')
      ok(await more.count() === 1 && Number(await more.evaluate((el) => getComputedStyle(el.closest('[class*="rowMore"]') ?? el).opacity)) === 0, 'its ⋮ waits for the pointer')
      await inv.hover(); await settle(p, 400)
      ok(Number(await more.evaluate((el) => getComputedStyle(el.closest('[class*="rowMore"]') ?? el).opacity)) === 1, 'under the pointer the ⋮ shows')
      await more.click(); await settle(p, 400)
      ok(await p.locator('[role="menu"] [data-testid="need-secondary"]', { hasText: 'Remind on WhatsApp' }).count() === 1, '“Remind on WhatsApp” waits in the row’s ⋮, its handle kept')
      await p.keyboard.press('Escape'); await settle(p, 300)
      const rowsTwo = await needs.locator('[data-testid^="need-"][data-two]').evaluateAll((rs) => rs.map((r) => r.querySelectorAll('[data-row-actions] > span > button').length))
      ok(rowsTwo.every((n) => n <= 1), `every Needs row keeps one verb (${rowsTwo.join(',')})`)
      /* P7: this year's dates without their year */
      const text = await p.locator('main').innerText()
      const info = await words(p.locator('[data-testid="info-project-start"]'))
      ok(!info.includes(`’${YEAR_NOW}`) && /\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.test(info), `Start date without this year (${info})`)
      ok(!(await words(p.locator('[data-testid="info-project-end"]'))).includes(`’${YEAR_NOW}`), 'Target end too')
      ok(!(await words(p.locator('[data-testid="doc-contract"]'))).includes(`’${YEAR_NOW}`), `the contract “Signed …” too (${await words(p.locator('[data-testid="doc-contract"]'))})`)
      ok(!(await words(p.locator('[data-testid="status-start"]'))).includes(`’${YEAR_NOW}`) && !(await words(p.locator('[data-testid="status-end"]'))).includes(`’${YEAR_NOW}`), 'Progress’s dates too')
      ok(!(await words(brief)).includes(`’${YEAR_NOW}`), 'the brief’s dates too')
      const act = await p.locator('[data-card="recent-activity"] [class*="date"]').allInnerTexts()
      ok(act.length > 0 && act.every((d) => d === 'Today' || d === 'Yesterday' /* (the standard page 2026-11-25, a deliberate change) the house timeline's own word, as round 9 read it */ || /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)( ’\d\d)?$/.test(d.trim())), `Recent activity’s days as people say them (${act.join(' | ')})`)
      void text
    })

    await step('the layouts — 1024 · 390 · no sideways scroll at 1280 · 1440 · 390', async () => {
      await go(p, `/projects/${P}/schedule`)
      ok(!(await sideways(p)), 'no sideways scroll at 1440')
      await p.setViewportSize({ width: 1280, height: 900 }); await settle(p, 600)
      /* (the Projects polish 2026-11-26, a deliberate change — REG-6761) the column stands beside the timeline from 1400: at 1280 it stands under the
         schedule, which takes the page's width (the timeline had a 250px window beside it) */
      { const tl = await p.locator('[data-testid="schedule-timeline"]').first().boundingBox(), cb = await col(p).boundingBox()
        ok(!(await sideways(p)) && !!tl && !!cb && cb.y >= tl.y + tl.height - 1 && cb.width > 320, 'at 1280: the column under the schedule, the timeline the page’s width, no sideways scroll') }
      await go(p, `/projects/${P}`)
      ok(!(await sideways(p)), 'the Overview at 1280: no sideways scroll')
      await c.close()
      const { c: c2, p: t } = await ctx({ viewport: { width: 1024, height: 768 } })
      await go(t, `/projects/${P}/schedule`)
      const tl = await t.locator('[data-testid="schedule-timeline"], [data-testid="schedule-phone"]').first().boundingBox(), cb = await col(t).boundingBox()
      ok(tl && cb && cb.y >= tl.y + tl.height && Math.abs(cb.width - tl.width) <= 2, `at 1024 the column drops under the timeline at its width (${cb && Math.round(cb.width)} · ${tl && Math.round(tl.width)})`)
      ok(!(await sideways(t)), 'no sideways scroll at 1024')
      await c2.close()
      const { c: c3, p: m } = await ctx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      await go(m, `/projects/${P}/schedule`)
      const rows = await m.locator('[data-testid="schedule-phone"]').boundingBox(), cm = await col(m).boundingBox()
      ok(rows && cm && cm.y >= rows.y + rows.height && cm.width >= 340, `on a phone the same card under the rows (${cm && Math.round(cm.width)} wide)`)
      ok(await m.locator('[data-testid="phone-payment"]').count() === 0, 'no payment diamonds on the phone’s rows either')
      ok(!(await sideways(m)), 'no sideways scroll at 390')
      await go(m, `/projects/${P}`)
      ok(!(await sideways(m)), 'the Overview at 390: no sideways scroll')
      await c3.close()
    })
  } finally {
    await browser.close()
    putBack()
  }
  ok(sig() === sig0, 'the scratch DB is as it was found')
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
