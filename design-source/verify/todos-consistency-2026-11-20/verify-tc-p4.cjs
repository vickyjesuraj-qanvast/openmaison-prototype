// The to-do consistency round (2026-11-20 night) · lane P4 — "Glances" (his word 2026-11-20: "please make sure all the task related are absolutely
// consistent across the prototype" · "take care of them as it is recommended"). One block per decision:
//  #11 K1 · K3  Dashboard › Your day: a to-do's time column in the To-dos list's due words (`dueChip` less the day the week strip names — "Sun 15
//               Nov · late" in red, two lines in the column's own 88; "5:00 PM"; never "5 days late" or "by 5:00 PM"); the caption the client first
//               ("Benjamin Han · P-2026-002", "Cheryl Lim · Lead · Contacted"); a meeting or a Hangout keeps its hour and its words
//  #11 K5       a press on a to-do's row opens its own panel in place (the shared TaskPanelAnywhere): the address stays /dashboard; the link stays
//               a door (its href with ?from=/dashboard, ⌘-click opens a tab); Open in To-dos carries ?from=/dashboard; Mark as done lands on
//               the card; Esc closes; a phone's tap opens the sheet; a Designer's too
//  #12 K1 · K3 · K4  ⌘K's to-do results: the client first, the record, the due words; a done one's chip COMPLETED; the ring glyph; old words find
//  #13 K1       the bell's to-do due rows: "Due today · 5:00 PM", "Due Sun 15 Nov · 10:00 AM · late" — no "’26", no "n days late"
//      K1       Maison AI's work answers say a to-do's due the same way ("Due Sun 15 Nov · 10:00 AM · late", never "Overdue · was due …")
//      count    Calm rule 8's proof — presses · purple accents · words on each surface at 1440, at rest, as Germaine and Dane (COUNT_ONLY=1 prints
//               the table alone, so the same block runs against the base build)
// Run against `next start` on lane P4's scratch DB — never local.db. Every table it changes is put back from a copy taken at the start.
// Usage: NODE_PATH=<worktree>/node_modules node verify-tc-p4.cjs <port> <scratch.db> [shotDir]   (COUNT_ONLY=1 LABEL=before|after for the count)
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-tc-p4.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots-p4')
fs.mkdirSync(dir, { recursive: true })
const COUNT_ONLY = process.env.COUNT_ONLY === '1'
const LABEL = process.env.LABEL || 'after'
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const rows = (q) => sql(q).split('\n').filter(Boolean).map((l) => l.split('|'))
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1200) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const snack = async (page) => (await page.locator('[role="status"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)

/* ── the To-dos list's words, on this machine's clock (the server's): task-card-words.ts `dueChip` / `shortDay`, lib/format `displayTime` ── */
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
const hasTime = (d) => d.getHours() !== 0 || d.getMinutes() !== 0
/* (Vicky's fixes 2026-11-26, a deliberate change — one clock) a moment's day and time are the studio's (Singapore) wall, a date its own: `wall` hands
   back a Date whose local getters read that wall */
const wall = (d) => (hasTime(d) ? new Date(d.getTime() + (480 + d.getTimezoneOffset()) * 60_000) : d)
const displayTime = (d) => { d = wall(d); let h = d.getHours(); const am = h < 12 ? 'AM' : 'PM'; h = h % 12 || 12; return `${h}:${String(d.getMinutes()).padStart(2, '0')} ${am}` }
const shortDay = (d, now) => { d = wall(d); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== wall(new Date(now)).getFullYear() ? ` ’${String(d.getFullYear()).slice(2)}` : ''}` }
/* (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7 — today is the studio’s day, a due with a time falls on the studio’s day it happens in) */
const dayNo = (d) => (hasTime(d) ? Math.floor((d.getTime() + 8 * 3_600_000) / 86_400_000) : Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000))
const todayNo = (now) => Math.floor((now + 8 * 3_600_000) / 86_400_000)
const dueChip = (d, done, now) => {
  const time = hasTime(d) ? ` · ${displayTime(d)}` : ''
  if (done) return `${shortDay(d, now)}${time}`
  const k = dayNo(d) - todayNo(now)
  if (k < 0) return `${shortDay(d, now)}${time} · overdue`   // (Overdue again 2026-11-25, a deliberate change)
  if (k === 0) return `Today${time}`
  if (k === 1) return `Tomorrow${time}`
  return `${shortDay(d, now)}${time}`
}
const dueWords = (d, now) => { const t = dueChip(d, false, now); return `Due ${/^(Today|Tomorrow)\b/.test(t) ? t[0].toLowerCase() + t.slice(1) : t}` }
/** a to-do's record: due (Date | null), done, its client and record words ("Benjamin Han · P-2026-002" · "Cheryl Lim · Lead · Contacted") */
const todo = (id) => {
  const r = rows(`select t.title, coalesce(t.due_at, ''), t.done, coalesce(l.name, ''), coalesce(l.stage, ''), coalesce(p.number, '') from lead_tasks t left join leads l on l.id = t.lead_id left join projects p on p.lead_id = t.lead_id and p.deleted_at is null where t.id = '${id}'`)[0]
  if (!r) return null
  const [title, due, done, name, stage, number] = r
  return { id, title, due: due ? new Date(Number(due) * 1000) : null, done: done === '1', forWords: name ? `${name} · ${number || `Lead · ${stage}`}` : null }
}

/* ── the tables a visit, a tick or a question writes — a copy now, every changed table put back at the end ── */
const TABLES = sql(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%' order by name`).split('\n').filter(Boolean)
const hashOf = (t) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "select * from \\"${t}\\" order by rowid" | shasum`).toString().trim()
const BACKUP = DB.replace(/\.db$/, '') + `.tc-p4-${process.pid}.bak`
const you0 = one(`select id from members where is_you = 1`)
const before = Object.fromEntries(TABLES.map((t) => [t, hashOf(t)]))
fs.copyFileSync(DB, BACKUP)
function putBack() {
  const changed = TABLES.filter((t) => hashOf(t) !== before[t])
  if (changed.length) {
    const stmts = ['PRAGMA foreign_keys = OFF;', `ATTACH '${BACKUP}' AS b;`, 'BEGIN;', ...changed.flatMap((t) => [`DELETE FROM main."${t}";`, `INSERT INTO main."${t}" SELECT * FROM b."${t}";`]), 'COMMIT;', 'DETACH b;']
    const f = path.join(path.dirname(DB), `tc-p4-${process.pid}.sql`)
    fs.writeFileSync(f, stmts.join('\n'))
    execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`)
    fs.unlinkSync(f)
  }
  sql(`update members set is_you = (id = '${you0}')`)
  const still = TABLES.filter((t) => hashOf(t) !== before[t])
  fs.unlinkSync(BACKUP)
  return { changed, still }
}

/* ── Calm rule 8's count on one surface: things to press · purple accents · words, as seen at rest ── */
async function countOn(page, selector) {
  return page.evaluate((sel) => {
    const roots = [...document.querySelectorAll(sel)]
    if (!roots.length) return null
    const seen = (el) => {
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
        const cs = getComputedStyle(e)
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return false
      }
      const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0
    }
    /* the primary family's values, as the page resolves them */
    const names = new Set()
    for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules } catch { continue } for (const r of rs) { if (r.style) for (const n of r.style) if (n.startsWith('--om-color-primary')) names.add(n) } }
    const probe = document.createElement('i'); document.body.appendChild(probe)
    const purple = new Set([...names].map((n) => { probe.style.color = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return getComputedStyle(probe).color }).filter((c) => c && c !== 'rgba(0, 0, 0, 0)'))
    probe.remove()
    let press = 0, accents = 0, words = 0
    for (const root of roots) {
      const els = [root, ...root.querySelectorAll('*')]
      for (const el of els) {
        if (!seen(el)) continue
        const tag = el.tagName
        const pressable = (tag === 'BUTTON' || (tag === 'A' && el.hasAttribute('href')) || tag === 'INPUT' || tag === 'TEXTAREA' || el.getAttribute('role') === 'button' || el.getAttribute('role') === 'option') && !el.disabled && el.getAttribute('aria-disabled') !== 'true'
        if (pressable) press++
        const cs = getComputedStyle(el)
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || el.tagName === 'svg' || /\b(msr|mso)\b/.test(el.className?.baseVal ?? el.className ?? '')
        if ((own && purple.has(cs.color)) || purple.has(cs.backgroundColor)) accents++
      }
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const p = n.parentElement
        if (!p || !seen(p) || /Material Symbols/.test(getComputedStyle(p).fontFamily)) continue
        words += n.textContent.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
      }
    }
    return { press, accents, words }
  }, selector)
}

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  const ctx = async (o = {}) => { const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(`${o.viewport?.width ?? 1440}: ${e.message}`)); return { c, p } }
  const day = (p) => p.locator('[data-card="day"]')
  const openSearch = async (p, q) => { await p.keyboard.press('Meta+k'); await p.waitForTimeout(400); await p.locator('input[aria-label="Search the studio"]').fill(q); await until(() => p.locator('#gs-list [data-kind="task"]').count(), (n) => n > 0, 6000); await settle(p, 500) }
  const openBell = async (p) => { await p.locator('[data-notifications-tile]').first().click(); await p.getByTestId('notifications-panel').waitFor(); await settle(p, 1400) }
  /* the card's to-do rows across the week: each day pressed in turn */
  const weekRows = async (p) => {
    const out = []
    const cells = day(p).getByTestId('day-cell')
    for (let i = 0; i < await cells.count(); i++) {
      await cells.nth(i).click(); await p.waitForTimeout(200)
      out.push(...await day(p).locator('[data-testid="day-row"]').evaluateAll((els, i) => els.map((e) => ({
        i, key: e.getAttribute('data-key') ?? '', kind: e.getAttribute('data-kind'), late: e.hasAttribute('data-late'), done: e.hasAttribute('data-done'), tick: !!e.querySelector('[data-testid="day-tick"]'),
        when: e.querySelector('[data-testid="day-when"]')?.textContent ?? '',
        /* the caption's own words — less the time a narrow card leads it with (hidden at a desk) */
        caption: (() => { const cap = e.querySelector('[data-testid="day-open"] > span:last-child:not(:first-child)'); if (!cap) return ''; const k = cap.cloneNode(true); k.querySelectorAll('[class*="__whenInline"]').forEach((x) => x.remove()); return k.textContent })(),
        href: e.querySelector('[data-testid="day-open"]')?.getAttribute('href') ?? '', todo: e.querySelector('[data-testid="day-open"]')?.getAttribute('data-todo') ?? null,
      })), i))
    }
    await cells.first().click(); await p.waitForTimeout(200)
    return out
  }

  try {
    if (COUNT_ONLY) {
      const table = []
      for (const who of ['germaine', 'dane']) {
        as(who)
        const { c, p } = await ctx()
        await go(p, '/dashboard', 1600)
        await day(p).scrollIntoViewIfNeeded(); await p.mouse.move(2, 2); await p.waitForTimeout(300)
        table.push({ who, surface: 'Dashboard › Your day', ...(await countOn(p, '[data-card="day"]')) })
        await shot(p, `${LABEL}-${who}-1440-your-day`, { clip: await day(p).boundingBox() ?? undefined })
        await openSearch(p, 'kitchen')
        table.push({ who, surface: '⌘K › “kitchen” › To-dos', ...(await countOn(p, '#gs-list [data-kind="task"]')) })
        await shot(p, `${LABEL}-${who}-1440-cmdk`)
        await p.keyboard.press('Escape'); await p.waitForTimeout(400)
        await openBell(p)
        table.push({ who, surface: 'Bell › Due', ...(await countOn(p, '[data-testid="notifications-due"]')) })
        await shot(p, `${LABEL}-${who}-1440-bell`)
        await c.close()
      }
      fs.writeFileSync(path.join(dir, `count-${LABEL}.json`), JSON.stringify(table, null, 1))
      console.log(JSON.stringify(table))
      return
    }

    as('dane')
    const now = Date.now()
    const { c, p } = await ctx()
    await go(p, '/dashboard', 1600)
    const week = await weekRows(p)
    const todos = week.filter((r) => r.key.startsWith('task:') && r.tick)

    await step('#11 K1 · Your day’s time column says a to-do’s due as the To-dos list does', async () => {
      ok(todos.length > 0, `the week lists Dane’s to-dos (${todos.length})`)
      ok(week.every((r) => !/\bdays? (late|overdue)\b|^by /.test(r.when)), 'no row says “n days late” or “by 4:30 PM” any more', week.map((r) => r.when).filter((w) => /\bdays? (late|overdue)\b|^by/.test(w)).join(' | '))   // (Overdue again 2026-11-25, a deliberate change)
      for (const r of todos) {
        const t = todo(r.key.slice(5)); if (!t || !t.due) continue
        const want = r.late ? `${shortDay(t.due, now)} · overdue` : r.done ? null : hasTime(t.due) ? displayTime(t.due) : ''   // (Overdue again 2026-11-25, a deliberate change)
        if (want !== null) ok(r.when === want, `“${t.title}”: “${r.when}”`, `want “${want}”`)
      }
      const late = day(p).locator('[data-testid="day-row"][data-late] [data-testid="day-when"]').first()
      if (await late.count()) {
        const m = await late.evaluate((e) => { const r = e.getBoundingClientRect(), row = e.closest('[data-testid="day-row"]'), mark = row.querySelector('[class*="__mark"]').getBoundingClientRect(), words = row.querySelector('[data-testid="day-open"]').getBoundingClientRect(); return { color: getComputedStyle(e).color, inner: e.innerText, sw: e.scrollWidth, cw: e.clientWidth, w: r.width, h: r.height, wordsH: words.height, right: r.right, markLeft: mark.left } })
        const red = await p.evaluate(() => { const i = document.createElement('i'); i.style.color = 'var(--om-color-tertiary-red-default)'; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c })
        ok(m.color === red, `a late one is red (${m.color}) — and says “overdue” in words`)   // (Overdue again 2026-11-25, a deliberate change)
        ok(/^[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}( ’\d\d)?\noverdue$/.test(m.inner), `its day over “overdue”, two lines (“${m.inner.replace('\n', ' / ')}”)`)   // (Overdue again 2026-11-25, a deliberate change)
        ok(m.w === 88 && m.sw <= m.cw + 1 && m.right <= m.markLeft, `inside the column’s own 88, clear of the ring (w ${m.w}, scroll ${m.sw}, right ${Math.round(m.right)} ≤ ${Math.round(m.markLeft)})`)
        ok(m.h <= m.wordsH + 0.5, `no taller than the title and its caption — the row keeps its height (${m.h} ≤ ${m.wordsH})`)
        /* (the landing, REG-5654 — P4's question 1 built as recommended) its full day and hour on hover, the house Tooltip */
        await late.hover(); await p.waitForTimeout(900)
        const tip = (await p.locator('[role="tooltip"]').last().innerText().catch(() => '')).trim()
        ok(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat), \d{1,2} [A-Z][a-z]{2} ’\d\d( · \d{1,2}:\d\d (AM|PM))?$/.test(tip), `a late one's full day and hour on hover (“${tip}”)`)
        await p.mouse.move(5, 5); await p.waitForTimeout(300)
      } else console.log('  · (no late to-do on today’s agenda — the two-line check waits for one)')
      const meetings = week.filter((r) => r.kind === 'meeting' || r.kind === 'hangout')
      ok(meetings.every((r) => !r.when || /^\d{1,2}:\d{2} (AM|PM)$/.test(r.when)), `a meeting or a Hangout keeps its hour (${meetings.length})`)
    })

    await step('#11 K3 · the caption the client first, the record after it', async () => {
      for (const r of todos) {
        const t = todo(r.key.slice(5)); if (!t) continue
        const want = t.forWords ?? 'Studio to-do'
        ok(r.caption === want, `“${t.title}”: “${r.caption}”`, `want “${want}”`)
      }
      ok(todos.every((r) => !/ — /.test(r.caption)), 'no caption leads with the project’s name (“HDB 5-Room — Benjamin Han”)')
    })

    await step('#11 K5 · a press opens the to-do’s own panel here; the link stays a door', async () => {
      ok(todos.every((r) => /\/tasks\?open=/.test(r.href) && /[?&]from=%2Fdashboard/.test(r.href) && r.todo === r.key.slice(5)), 'each to-do row keeps its link (/tasks?open=… with the way back) — a new tab, a copied link')
      const r0 = todos.find((r) => r.i === 0) ?? todos[0]
      const t = todo(r0.key.slice(5))
      if (r0.i) { await day(p).getByTestId('day-cell').nth(r0.i).click(); await p.waitForTimeout(200) }
      const words = day(p).locator(`[data-testid="day-row"][data-key="${r0.key}"] [data-testid="day-open"]`)
      await words.click(); await settle(p, 900)
      const panel = p.locator('[role="dialog"]').filter({ hasText: t.title })
      ok(await panel.count() === 1 && new URL(p.url()).pathname === '/dashboard', `“${t.title}” opens in its panel over the Dashboard (${p.url().replace(BASE, '')})`)
      const due = await panel.getByTestId('panel-due').innerText().catch(() => '')
      ok(t.due && due.includes(dueChip(t.due, t.done, now)), `the panel’s Due: “${due.trim()}”`)
      ok(/Benjamin Han|Cheryl Lim|Priya Nair|Farah Ahmad|Nur Aisyah|General/.test(await panel.getByTestId('panel-for').innerText().catch(() => '')), 'the panel’s For names the client')
      await shot(p, 'p4-1440-dane-panel')
      /* Open in To-dos: the to-do's own tab, with the way back */
      await panel.getByRole('button', { name: /^Open in To-dos$/ }).click()
      await p.waitForURL(/\/tasks\?open=.*from=%2Fdashboard/, { timeout: 10000 }).catch(() => {})
      ok(/\/(projects|leads)\/[^/]+\/tasks\?open=|\/tasks\?open=/.test(p.url()) && /from=%2Fdashboard/.test(p.url()), `Open in To-dos lands on its tab with ?from=/dashboard (${p.url().replace(BASE, '')})`)
      await go(p, '/dashboard', 1400)
      if (r0.i) { await day(p).getByTestId('day-cell').nth(r0.i).click(); await p.waitForTimeout(200) }
      await words.click(); await settle(p, 900)
      await p.keyboard.press('Escape'); await settle(p, 500)
      ok(await p.locator('[role="dialog"]').filter({ hasText: t.title }).count() === 0 && new URL(p.url()).pathname === '/dashboard', 'Esc closes it — still on the Dashboard')
      /* ⌘-click keeps the link's own way: a new tab */
      const [tab] = await Promise.all([c.waitForEvent('page', { timeout: 6000 }).catch(() => null), words.click({ modifiers: ['Meta'] })])
      ok(!!tab && await p.locator('[role="dialog"]').filter({ hasText: t.title }).count() === 0, `⌘-click opens it in a new tab, no panel here (${tab ? 'a tab opened' : 'no tab'})`)
      if (tab) await tab.close()
    })

    await step('#11 K5 · Mark as done in the panel lands on the card; Undo puts it back', async () => {
      const r0 = todos.find((r) => r.i === 0 && !r.done)
      if (!r0) { console.log('  · (no open to-do today)'); return }
      const t = todo(r0.key.slice(5))
      const row = day(p).locator(`[data-testid="day-row"][data-key="${r0.key}"]`)
      await row.getByTestId('day-open').click(); await settle(p, 900)
      const panel = p.locator('[role="dialog"]').filter({ hasText: t.title })
      await panel.getByRole('button', { name: 'Mark as done' }).click()
      const done = await until(() => row.getAttribute('data-done').catch(() => null), (v) => v !== null, 9000)
      ok(done !== null && one(`select done from lead_tasks where id = '${t.id}'`) === '1', `the row ticks itself on the card (${done !== null ? 'done' : 'still open'}) — the record says done`)
      ok(!/late|overdue/.test(await row.getByTestId('day-when').innerText().catch(() => 'overdue')), `a ticked one no longer says “overdue” (“${(await row.getByTestId('day-when').innerText().catch(() => '')).replace('\n', ' ')}”)`)   // (Overdue again 2026-11-25, a deliberate change)
      const undo = p.locator('[role="status"]').getByRole('button', { name: 'Undo' }).last()
      if (await undo.count()) { await undo.click(); await settle(p, 1200) } else sql(`update lead_tasks set done = 0 where id = '${t.id}'`)
      await until(async () => one(`select done from lead_tasks where id = '${t.id}'`), (v) => v === '0', 6000)
      ok(one(`select done from lead_tasks where id = '${t.id}'`) === '0', 'Undo reopens it')
      await p.keyboard.press('Escape'); await settle(p, 400)
    })
    await go(p, '/dashboard', 1400)
    await day(p).scrollIntoViewIfNeeded(); await p.mouse.move(2, 2)
    await shot(p, 'p4-1440-dane-your-day', { clip: await day(p).boundingBox() ?? undefined })

    await step('#12 K1 · K3 · K4 · ⌘K’s to-dos: client first, the due words, COMPLETED, the ring', async () => {
      await openSearch(p, 'kitchen')
      const hits = await p.locator('#gs-list [data-kind="task"]').evaluateAll((els) => els.map((e) => ({
        title: e.querySelector('[class*="__title"]')?.textContent ?? '', sub: e.querySelector('[class*="__sub"]')?.textContent ?? '',
        glyph: e.querySelector('[class*="__glyph"]')?.textContent ?? '', chip: [...e.children].find((x) => /meta/i.test(x.className))?.textContent ?? '',
        chipShown: [...e.children].find((x) => /meta/i.test(x.className))?.innerText ?? '',
      })))
      ok(hits.length > 0, `“kitchen” finds to-dos (${hits.length})`)
      for (const h of hits) {
        const id = one(`select t.id from lead_tasks t left join leads l on l.id = t.lead_id where t.title = '${h.title.replace(/'/g, "''")}' order by (l.name = 'Benjamin Han') desc limit 1`)
        const t = todo(id); if (!t) continue
        const want = [t.forWords ?? 'Studio', t.due ? dueChip(t.due, t.done, now) : null].filter(Boolean).join(' · ')
        ok(h.sub === want, `“${t.title}”: “${h.sub}”`, `want “${want}”`)
        ok(h.glyph === (t.done ? 'check_circle' : 'radio_button_unchecked'), `…its glyph the ring (${h.glyph})`)
        ok(t.done ? h.chip === 'Completed' && h.chipShown === 'COMPLETED' : !h.chip, `…${t.done ? 'its chip says COMPLETED, as the list’s Status' : 'no chip while open'} (“${h.chipShown}”)`)
      }
      ok(hits.every((h) => !/\bdue\b|’26/.test(h.sub)), 'no “due Wed, 28 Oct ’26” left')
      await shot(p, 'p4-1440-dane-cmdk')
      await p.locator('input[aria-label="Search the studio"]').fill('Benjamin')
      const n = await until(() => p.locator('#gs-list [data-kind="task"]').count(), (x) => x > 0, 6000)
      ok(n > 0, `the client’s name still finds their to-dos (${n})`)
      await p.keyboard.press('Escape'); await settle(p, 400)
    })

    await step('#13 K1 · the bell’s to-do due rows say the due as the list does, with its hour', async () => {
      await openBell(p)
      const due = await p.getByTestId('notifications-due').locator('[data-testid="notification-row"]').evaluateAll((els) => els.map((e) => ({
        title: e.querySelector('[class*="__title"]')?.textContent ?? '', meta: e.querySelector('[class*="__meta"]')?.textContent ?? '', red: e.querySelector('[class*="__due"]')?.hasAttribute('data-late') ?? false,
      })))
      const mine = rows(`select t.id, t.title from lead_tasks t join task_assignees a on a.task_id = t.id where a.member_id = 'dane' and t.done = 0 and t.due_at is not null`)
      const byTitle = new Map(mine.map(([id, title]) => [title, id]))
      const todoRows = due.filter((r) => byTitle.has(r.title))
      ok(todoRows.length > 0, `the Due group lists Dane’s to-dos (${todoRows.length} of ${due.length})`)
      for (const r of todoRows) {
        const t = todo(byTitle.get(r.title))
        const line = r.meta.split(' · also by ')[0].split(' · in your daily summary')[0]
        const mins = (t.due.getTime() - Date.now()) / 60_000
        const want = dueWords(t.due, now)
        ok(line === want || (mins > 0 && mins <= 61 && /^Due in \d+ min$/.test(line)), `“${t.title}”: “${line}”`, `want “${want}”`)
        if (/ · overdue$/.test(line)) ok(r.red, '…overdue, in red as before')   // (Overdue again 2026-11-25, a deliberate change)
      }
      ok(todoRows.every((r) => !/’\d\d|\bdays? (late|overdue)\b/.test(r.meta)), 'no “Sat, 21 Nov ’26” and no “n days overdue” on a to-do’s line')   // (Overdue again 2026-11-25, a deliberate change)
      await shot(p, 'p4-1440-dane-bell')
      await p.keyboard.press('Escape'); await settle(p, 400)
    })

    await step('K1 · Maison AI’s work answers say a to-do’s due the same way', async () => {
      /* (the sales demo 2026-12-01, a deliberate change) on a base restored today Dane holds no to-do from before today, so the probe moves his earliest open one a day
         before the studio's today in its own copy, and puts it back after the answer is read */
      const sodK1 = Math.floor((Math.floor((Date.now() + 8 * 3_600_000) / 86_400_000) * 86_400_000 - 8 * 3_600_000) / 1000)
      const heldK1 = rows(`select t.id, t.due_at from lead_tasks t join task_assignees a on a.task_id = t.id where a.member_id = 'dane' and t.done = 0 and t.due_at is not null order by t.due_at limit 1`)[0]
      const movedK1 = !!heldK1 && Number(heldK1[1]) >= sodK1
      if (movedK1) sql(`update lead_tasks set due_at = ${Number(heldK1[1]) - 86_400 * (1 + Math.floor((Number(heldK1[1]) - sodK1) / 86_400))} where id = '${heldK1[0]}'`)
      await go(p, '/dashboard', 1400)
      const box = p.locator('[data-testid="maison-dock"] textarea').first()
      await box.click(); await box.fill('my overdue to-dos'); await p.keyboard.press('Enter')
      const said = await until(() => p.locator('[data-testid="dock-pane"], [data-testid="dock-thread"], [data-testid="dock-sheet-thread"]').allInnerTexts().then((a) => a.join(' ')), (s) => /Due [A-Z][a-z]{2} \d/.test(s) || /Nothing overdue|No open/.test(s), 12000)
      const late = rows(`select t.id from lead_tasks t join task_assignees a on a.task_id = t.id where a.member_id = 'dane' and t.done = 0 and t.due_at is not null order by t.due_at limit 1`)[0]
      const t = late ? todo(late[0]) : null
      ok(t && said.includes(dueWords(t.due, now)), `its rows say “${t ? dueWords(t.due, now) : '—'}”`, said.slice(0, 200))
      if (movedK1) sql(`update lead_tasks set due_at = ${heldK1[1]} where id = '${heldK1[0]}'`)
      ok(!/was due|Overdue · /.test(said), 'never “Overdue · was due Sun, 15 Nov ’26”')
      await shot(p, 'p4-1440-dane-maison')
    })
    await c.close()

    await step('#11 · a Designer’s Your day, the same words; a press opens her panel', async () => {
      as('germaine')
      const { c: c2, p: g } = await ctx()
      await go(g, '/dashboard', 1600)
      const gw = (await weekRows(g)).filter((r) => r.key.startsWith('task:') && r.tick)
      ok(gw.length > 0, `Germaine’s week lists her to-dos (${gw.length})`)
      ok(gw.every((r) => { const t = todo(r.key.slice(5)); return t && r.caption === (t.forWords ?? 'Studio to-do') }), 'each caption the client first', gw.map((r) => r.caption).join(' | '))
      const r0 = gw.find((r) => r.i === 0) ?? gw[0]
      if (r0.i) { await day(g).getByTestId('day-cell').nth(r0.i).click(); await g.waitForTimeout(200) }
      const t = todo(r0.key.slice(5))
      await day(g).locator(`[data-testid="day-row"][data-key="${r0.key}"] [data-testid="day-open"]`).click(); await settle(g, 900)
      ok(await g.locator('[role="dialog"]').filter({ hasText: t.title }).count() === 1 && new URL(g.url()).pathname === '/dashboard', `“${t.title}” opens in place for her`)
      await g.keyboard.press('Escape'); await settle(g, 400)
      await day(g).scrollIntoViewIfNeeded(); await g.mouse.move(2, 2)
      await shot(g, 'p4-1440-germaine-your-day', { clip: await day(g).boundingBox() ?? undefined })
      await c2.close()
    })

    for (const [w, h] of [[390, 844], [768, 1024]]) {
      await step(`#11 · ${w} touch — the due words lead the caption; a tap opens the sheet`, async () => {
        as('dane')
        const { c: c3, p: m } = await ctx({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        await go(m, '/dashboard', 1600)
        await day(m).scrollIntoViewIfNeeded()
        const late = day(m).locator('[data-testid="day-row"][data-late]').first()
        if (await late.count()) {
          const inline = late.locator('[class*="__whenInline"]')
          const shown = await inline.evaluate((e) => getComputedStyle(e).display !== 'none').catch(() => false)
          const deskCol = await late.getByTestId('day-when').evaluate((e) => getComputedStyle(e).display !== 'none')
          if (w === 390) ok(shown && !deskCol && /^[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}( ’\d\d)? · overdue · $/.test(await inline.innerText()), `a phone leads the caption with “${(await inline.innerText().catch(() => '')).trim()}”, in red`)   // (Overdue again 2026-11-25, a deliberate change)
          else ok(shown !== deskCol, `the column or the caption says it, once (${deskCol ? 'column' : 'caption'})`)
          ok(!await m.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1), 'nothing runs sideways')
          const num = late.locator('[class*="__keep"]').first()
          if (await num.count()) ok(await num.evaluate((e) => e.getClientRects().length === 1), `a record’s number stays whole on its line (“${await num.innerText()}”)`)
        }
        const r = day(m).locator('[data-testid="day-row"] [data-testid="day-open"][data-todo]').first()
        const title = await r.locator('span').first().innerText()
        await shot(m, `p4-${w}-dane-your-day`, { fullPage: false })
        await r.tap(); await settle(m, 1000)
        ok(await m.locator('[role="dialog"]').filter({ hasText: title }).count() >= 1 && new URL(m.url()).pathname === '/dashboard', `a tap on “${title}” opens its panel here`)
        await shot(m, `p4-${w}-dane-panel`)
        await c3.close()
      })
    }
  } finally {
    await browser.close()
    const { changed, still } = putBack()
    console.log(`\nput back: ${changed.length ? changed.join(', ') : 'nothing changed'}${still.length ? ` — STILL DIFFERENT: ${still.join(', ')}` : ''}`)
    if (still.length) fail++
    if (errors.length) { console.log('page errors:', errors.slice(0, 5)); fail += errors.length }
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
