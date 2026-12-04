// The consistency round (2026-11-25 — lane W, words, dates and the lead's own pages; Vicky: "I noticed a lot of UI inconsistency and repeats
// again — can you please fix all of them without any issues"). As Dane (Owner), 1440 × 1024 unless said:
//  R1   no this-year year and no comma after a weekday on: the Notes list (a lead's tab and a project's Notes & logs popup), Meetings (a lead's,
//       a project's and Meeting Copilot — today and tomorrow named), the Activity popup's sentences ("due 4 Dec"), Files' day heads, the lead's
//       Overview cards (the Open to-dos head on the studio's day), the Leads Kanban's hold line and the Dashboard
//  R2   the To-dos' "Late" group (a lead's tab), the Dashboard's Late tab, no "overdue" on the Dashboard's rows, "n to-dos late" on Open to-dos
//  A4-05 the Dashboard's "See all" without its number (the greeting and the card head keep theirs)
//  A4-30 "Time to first contact" — the Dashboard's figure and the Lead stages card's line; the starter folder "Tickets" reads "Issues"; "New
//       to-do" (not "Add a to-do") on an empty Open to-dos card
//  A4-26 a project's Files: "All files" on the left, the tools on the right — as the lead's own Files
//  A4-16 · A4-38 the lead's empty Quotes / Contracts: "From a template" outlined (the header holds the one filled button); the Contracts copy
//       "Create a contract and share it with your client" · "For OM-10008 · S$ 68,176"
//  A4-18 the Lead stages card's Next follow-up in the to-dos' words, the same as Open to-dos says it, never "overdue"
//  A1-31 a won lead's Maison AI brief offers "Summarise the project" only (the header's "Open project" is the door)
//  A1-36 a project's Meetings rest Deal score in Column settings; a lead's Meetings keep it
// Fails on the base (round 9, b190504d + uncommitted): the years and commas, "Overdue", "See all 51", "First reply to new leads", "Response time",
// "Tickets", the left toolbar, filled "From a template", the old copy, "overdue · Tue 24 Nov", "Open project" in the brief, Deal score on a project.
// (the standard page 2026-11-25, a deliberate change) read on the demo, OpenMaison's standard page again: a project's Notes & logs is a view of Files & notes (no popup), and its Files
// view sits under the group's view switch (Files · Notes & logs) — "All files" on the toolbar's left is read where Files is a tab alone, on Schedule
// first (the copy's `menu` row set for that check and put back).
// Run against a server on a scratch DB — never local.db; every table is put back from a copy taken at the start.
// Usage: NODE_PATH=<worktree>/node_modules node verify-cw.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-cw.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `cw-${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const allWords = async (loc) => (await loc.allInnerTexts().catch(() => [])).map((t) => t.replace(/\s+/g, ' ').trim())

/* the house words: this year's ’yy never on screen, never a comma after a weekday */
const YY = String(new Date().getFullYear()).slice(2)
const THIS_YEAR = new RegExp(`\\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) ’${YY}(?!\\d)`)
const COMMA = /\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d/
const clean = (t) => !THIS_YEAR.test(t) && !COMMA.test(t)
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/* the studio's day (Singapore, UTC+8): its weekday and date — "Wed 25 Nov" */
const studio = new Date(Date.now() + 8 * 3_600_000)
const STUDIO_DAY = `${DAYS[studio.getUTCDay()]} ${studio.getUTCDate()} ${MON[studio.getUTCMonth()]}`

const lead = (name) => one(`select id from leads where name = '${name.replace(/'/g, "''")}' and deleted_at is null`)
const project = (n) => one(`select id from projects where number = '${n}'`)
const VIVIEN = lead('Vivien Lee'), KEVIN = lead('Kevin Ng'), RAHUL = lead('Rahul Menon')
const RYAN_P = project('P-2026-001'), BEN_P = project('P-2026-002'), AISHA_P = project('P-2026-003')
const RYAN_L = one(`select lead_id from projects where id = '${RYAN_P}'`)

/* the whole DB is put back from a copy taken now — every table, as it was (a visit stamps seen_at, a ghost remembers its shape) */
const BACKUP = DB.replace(/\.db$/, '') + `.cw-${process.pid}.bak`
const you0 = one(`select id from members where is_you = 1`)
fs.copyFileSync(DB, BACKUP)
function putBack() {
  const tables = sql(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%' and name not like '_litestream%'`).split('\n').filter(Boolean)
  const stmts = ['PRAGMA foreign_keys = OFF;', `ATTACH '${BACKUP}' AS b;`, 'BEGIN;', ...tables.flatMap((t) => [`DELETE FROM main."${t}";`, `INSERT INTO main."${t}" SELECT * FROM b."${t}";`]), `UPDATE members SET is_you = (id = '${you0}');`, 'COMMIT;', 'DETACH b;']
  const f = path.join(path.dirname(DB), `cw-${process.pid}.sql`)
  fs.writeFileSync(f, stmts.join('\n'))
  execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`)
  fs.unlinkSync(f); fs.unlinkSync(BACKUP)
}
const sig = () => [sql(`select stage, count(*) from leads group by stage`).replace(/\n/g, ','), sql(`select count(*) from stage_logs`), sql(`select count(*) from lead_events`), sql(`select count(*) from lead_tasks`)].join('|')
const sig0 = sig()

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const p = await ctx.newPage()
  try {
    await step('0 — the pure words (cw-pure.mts): nearText, the day words, the studio clock, Late, the folder map, the Dashboard’s words, the line’s order', async () => {
      const REPO = path.resolve(__dirname, '../../..')
      let out = '', code = 0
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/consistency-2026-11-25/cw-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? ''); code = e.status ?? 1 }
      const passed = Number((/(\d+) passed, (\d+) failed/.exec(out) ?? [0, 0, 1])[1]), failed = Number((/(\d+) passed, (\d+) failed/.exec(out) ?? [0, 0, 1])[2])
      ok(code === 0 && passed > 0 && failed === 0, `the pure words hold (${passed} passed, ${failed} failed)`, out.split('\n').filter((l) => /✗/.test(l)).join(' | '))
    })

    await step('R1 — the Notes list: "Sat 26 Sep · 12:00 PM", no comma, no this year’s year', async () => {
      await go(p, `/leads/${VIVIEN}/notes`)
      const dates = await allWords(p.locator('[data-testid="note-item"] [class*="__date"]'))
      ok(dates.length > 0, 'the list has rows with their moments', String(dates.length))
      ok(dates.every(clean) && dates.every((d) => /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} [A-Z][a-z]{2}( ’\d\d)? · \d{1,2}:\d\d (AM|PM)$/.test(d)), 'each reads "Sat 26 Sep · 12:00 PM"', dates.join(' | '))
      await shot(p, 'notes-list', { clip: { x: 0, y: 0, width: 1440, height: 700 } })
    })

    await step('R1 — a project’s Notes & logs — a view of Files & notes (the standard page 2026-11-25, a deliberate change)', async () => {
      await go(p, `/projects/${BEN_P}/schedule?panel=notes`, 2000)
      ok(new URL(p.url()).pathname === `/projects/${BEN_P}/notes`, '?panel=notes lands on the Notes & logs view (the standard page 2026-11-25, a deliberate change)', p.url())
      const dates = await allWords(p.locator('[data-testid="note-item"] [class*="__date"]'))
      ok(dates.length > 0 && dates.every(clean), 'its rows read in the house words', dates.join(' | '))
    })

    await step('R1 — the Activity popup’s sentences: "due 4 Dec", never "due 4 Dec ’26"', async () => {
      await go(p, `/projects/${RYAN_P}/schedule?panel=activity`, 2200)
      const pop = p.getByTestId('activity-popup')
      const text = await words(pop)
      ok(text.length > 40, 'the popup reads its lines')
      ok(clean(text), 'no line carries this year’s year or a weekday’s comma', (text.match(THIS_YEAR) ?? text.match(COMMA) ?? [''])[0])
      ok(!/folder “Tickets”/.test(text), 'a folder line names "Issues", never “Tickets”')
      await shot(p, 'activity-popup')
    })

    await step('R1 — Meetings: a lead’s, a project’s, Meeting Copilot — "Tue 24 Nov · 10:00 AM", today and tomorrow named', async () => {
      const all = []
      for (const u of [`/leads/${VIVIEN}/meetings`, `/projects/${BEN_P}/meetings`, '/meetings']) {
        await go(p, u)
        all.push(...await allWords(p.locator('[data-testid="meeting-when"]')))
      }
      ok(all.length > 2, 'the tables list their meetings', String(all.length))
      ok(all.every(clean), 'no when carries this year’s year or a comma', all.filter((t) => !clean(t)).join(' | '))
      ok(all.every((t) => /^(Today|Tomorrow|(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} [A-Z][a-z]{2}( ’\d\d)?)( · \d{1,2}:\d\d (AM|PM))?$/.test(t) || t === '—'), 'each is the to-dos’ words', all.join(' | '))
      const start = new Date(); start.setHours(0, 0, 0, 0)
      const tomorrow = Number(one(`select count(*) from meetings where deleted_at is null and status = 'planned' and starts_at >= ${start.getTime() + 86_400_000} and starts_at < ${start.getTime() + 2 * 86_400_000}`))
      if (tomorrow > 0) ok(all.some((t) => t.startsWith('Tomorrow · ')), 'a meeting planned for tomorrow reads "Tomorrow · …"', all.join(' | '))
    })

    await step('A1-36 — a project’s Meetings rest Deal score in Column settings; a lead’s keep it', async () => {
      await go(p, `/projects/${BEN_P}/meetings`)
      const heads = (await allWords(p.locator('[data-testid="meetings-table"] [role="columnheader"]'))).join(' · ')
      ok(heads.length > 0 && !/Deal score/i.test(heads), 'no Deal score column on the project', heads)
      await go(p, `/leads/${KEVIN}/meetings`)
      const leadHeads = (await allWords(p.locator('[data-testid="meetings-table"] [role="columnheader"]'))).join(' · ')
      ok(/Deal score/i.test(leadHeads), 'a lead’s Meetings keep Deal score', leadHeads)
    })

    await step('R1 · A4-30 · A4-26 — a project’s Files: day heads, "Issues", "All files" left and the tools right', async () => {
      await go(p, `/projects/${RYAN_P}/files`)
      const body = await words(p.locator('main'))
      ok(/\bIssues\b/.test(body) && !/\bTickets\b/.test(body), 'the starter folder made as "Tickets" reads "Issues"', body.slice(0, 200))
      /* (the standard page 2026-11-25, a deliberate change) the standard page: Files is a view of Files & notes — the switch on its own row names it, the toolbar's tools on the right */
      const views = await allWords(p.locator('[data-testid="project-views"] [role="radio"]'))
      const sbox = await p.locator('[data-testid="project-views"]').boundingBox().catch(() => null)
      const search0 = await p.getByPlaceholder('Search name, owner, type…').first().boundingBox().catch(() => null)
      /* (the Projects polish 2026-11-26, a deliberate change — D1) the switch is the toolbar's title again: on the left, the search on its line at the right */
      ok(JSON.stringify(views) === JSON.stringify(['Files', 'Notes & logs']) && !!sbox && sbox.x < 200 && !!search0 && Math.abs((search0.y + search0.height / 2) - (sbox.y + sbox.height / 2)) < 8 && search0.x > sbox.x + sbox.width, 'the standard page: the switch “Files · Notes & logs” names the view on the toolbar’s left, the tools on its line at the right (the Projects polish 2026-11-26, a deliberate change)', JSON.stringify({ views, sbox, search0 }))
      ok(!!search0 && search0.x > 700, 'the tools sit on the right', JSON.stringify({ search: search0?.x }))
      await shot(p, 'project-files', { clip: { x: 0, y: 0, width: 1440, height: 520 } })
      /* (the standard page 2026-11-25, a deliberate change) A4-26 where Files is a tab alone — Schedule first: "All files" on the toolbar's left, the tools on the right */
      const m0 = one(`select value from settings where key = 'menu'`)
      sql(`insert into settings (key, value, updated_at) values ('menu', '{"projectPage":"schedule","listsOpenOn":"all"}', strftime('%s','now')) on conflict(key) do update set value = json_set(value, '$.projectPage', 'schedule', '$.listsOpenOn', 'all')`)
      try {
        await go(p, `/projects/${RYAN_P}/files`)
        const title = p.locator('h2', { hasText: /^All files$/ })
        ok(await title.count() >= 1, 'Schedule first: "All files" stands on the toolbar’s left, as the lead’s own Files (the standard page 2026-11-25, a deliberate change)')
        const search = p.getByPlaceholder('Search name, owner, type…').first()
        const box = await search.boundingBox().catch(() => null)
        const tbox = await title.first().boundingBox().catch(() => null)
        ok(!!box && box.x > 700 && !!tbox && tbox.x < 200, '…the tools sit on the right', JSON.stringify({ search: box?.x, title: tbox?.x }))
        await shot(p, 'project-files-schedule-first', { clip: { x: 0, y: 0, width: 1440, height: 520 } })
      } finally { if (m0) sql(`update settings set value = '${m0.replace(/'/g, "''")}' where key = 'menu'`); else sql(`delete from settings where key = 'menu'`) }
      await go(p, `/projects/${BEN_P}/files`)
      const heads = await allWords(p.locator('[class*="__groupHead"]'))
      ok(heads.length > 0 && heads.every(clean), 'the grid’s day heads read "Wed 23 Sep"', heads.join(' | '))
    })

    await step('the lead’s Overview — the Open to-dos head on the studio’s day, Late, "n late", the follow-up in the to-dos’ words, the figure’s name', async () => {
      await go(p, `/leads/${VIVIEN}`)
      const head = await words(p.getByTestId('my-work-date'))
      ok(head === '' && await p.getByTestId('my-work-count').count() === 1, `the head names no date — it is "Open to-dos · n" (LD-12) (r19 2026-12-03, a deliberate change)`, head)
      const card = await words(p.locator('[data-card="my-work"]'))
      ok(!/\blate\b/i.test(card), 'the card says "overdue", never "late"', card.slice(0, 160))   // (Overdue again 2026-11-25, a deliberate change)
      const fu = p.getByTestId('next-follow-up')
      const fuText = await words(fu)
      ok(fuText.length > 0 && !/\blate\b/i.test(fuText) && !/overdue ·/i.test(fuText) && clean(fuText), 'Next follow-up has no "late", no "overdue ·" in front, and the house words', fuText)   // (Overdue again 2026-11-25, a deliberate change)
      const dueWords = await words(fu.locator('[class*="__meta"]'))
      const fuTitle = await words(fu.locator('[class*="__till"]'))
      const row = (await allWords(p.locator('[data-testid="my-work-row"]'))).find((r) => r.includes(fuTitle))
      ok(!!dueWords && !!row && row.includes(dueWords.replace(/ · overdue$/, '')), `Next follow-up says the day as Open to-dos says it for the same to-do ("${dueWords}") — inside Open to-dos' Overdue group the line drops its own “· overdue” (Vicky’s pending calls 2026-11-25, a deliberate change: OD-8)`, `${fuTitle}: ${dueWords} || ${row}`)
      const rt = await words(p.getByTestId('response-time'))
      ok(/Time to first contact/.test(rt) && !/Response time/.test(rt) && !/first reply/.test(rt), 'the Lead stages line is "Time to first contact", its figure first', rt)
      ok(clean(await words(p.locator('main'))), 'no card on the Overview carries this year’s year or a weekday’s comma', ((await words(p.locator('main'))).match(THIS_YEAR) ?? (await words(p.locator('main'))).match(COMMA) ?? [''])[0])
      await shot(p, 'lead-overview', { clip: { x: 0, y: 0, width: 1440, height: 900 } })
    })

    await step('R2 — a lead’s To-dos: the Overdue group', async () => {   // (Overdue again 2026-11-25, a deliberate change)
      /* (the landing 2026-11-25) a to-do past its day for certain, whatever the hour the base was restored — the demo's own may still be today's;
         put back below */
      sql(`insert into lead_tasks (id, lead_id, title, kind, due_at, done, created_at) values ('cw-late', '${VIVIEN}', 'cw probe late to-do', 'Follow-up', strftime('%s','now','-2 days'), 0, strftime('%s','now','-3 days'))`)
      try {
        await go(p, `/leads/${VIVIEN}/tasks`)
        const groups = await allWords(p.locator('[data-testid="task-group"][data-group="overdue"] [class*="__groupLabel"]'))
        ok(groups.length === 1 && groups[0] === 'Overdue', 'the group past its day reads "Overdue"', groups.join(' | '))   // (Overdue again 2026-11-25, a deliberate change)
      } finally { sql(`delete from lead_tasks where id = 'cw-late'`) }
    })

    await step('A1-31 — a won lead’s brief: Summarise the project, the header holds Open project', async () => {
      await go(p, `/leads/${RYAN_L}`)
      const brief = p.locator('[data-testid="ai-brief"], [class*="ai-brief"]').first()
      const btns = await allWords(p.locator('main button').filter({ hasText: /^(Open project|Summarise the project)$/ }))
      ok(btns.filter((b) => b === 'Open project').length === 1, 'one "Open project" — the header’s', btns.join(' | '))
      ok(btns.includes('Summarise the project'), 'the brief keeps "Summarise the project"')
      void brief
    })

    await step('A4-16 · A4-38 — the lead’s empty Quotes / Contracts: the first way in outlined, the copy', async () => {
      const filled = async () => p.evaluate(() => {
        const btns = [...document.querySelectorAll('main button, header button')]
        return btns.filter((b) => { const c = getComputedStyle(b).backgroundColor; const m = c.match(/\d+/g); return m && Number(m[3] ?? 1) > 0 && !(m[0] === m[1] && m[1] === m[2]) && b.offsetParent }).map((b) => b.innerText.trim())
      })
      await go(p, `/leads/${RAHUL}/quotes`)
      let f = await filled()
      ok(await p.getByTestId('quotes-empty').count() === 1 && !f.includes('From a template'), 'Quotes: "From a template" is outlined', f.join(' | '))
      await go(p, `/leads/${VIVIEN}/contracts`)
      f = await filled()
      ok(await p.getByTestId('contracts-empty').count() === 1 && !f.includes('From a template'), 'Contracts: "From a template" is outlined', f.join(' | '))
      const card = await words(p.getByTestId('contracts-empty'))
      ok(card.includes('Create a contract and share it with your client'), 'the copy: "Create a contract and share it with your client"', card)
      const names = (await words(p.getByTestId('contracts-empty-quote'))).replace(/^request_quote\s*/, '')
      ok(/^For OM-\d+ · S\$ [\d,]+$/.test(names), 'the quote it is for: "For OM-10008 · S$ 68,176"', names)
      await shot(p, 'lead-contracts-empty', { clip: { x: 0, y: 0, width: 1440, height: 760 } })
    })

    await step('R1 — the Leads Kanban’s hold line', async () => {
      await go(p, '/leads?view=kanban', 1800)
      const holds = (await words(p.locator('main'))).match(/On hold till: [^·]+/g) ?? []
      ok(holds.length > 0 && holds.every((h) => clean(h) && /^On hold till: (Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} [A-Z][a-z]{2}/.test(h)), 'each reads "On hold till: Fri 11 Dec"', holds.join(' | '))
    })

    await step('the Dashboard — See all, the Overdue tab, no "late", the figure’s name, the house days', async () => {   // (Overdue again 2026-11-25, a deliberate change)
      await go(p, '/dashboard', 2200)
      ok(await words(p.getByTestId('needs-more')) === 'See all', '"See all" without its number', await words(p.getByTestId('needs-more')))
      const main = await words(p.locator('main'))
      ok(/\bOverdue( ·)? \d+/.test(main) && !/\bLate( ·)? \d+/.test(main), 'the tab reads "Overdue · n"')   /* (Vicky's pending calls 2026-11-25, a deliberate change) R10-2 "Title · n" */   // (Overdue again 2026-11-25, a deliberate change)
      ok(!/\blate\b/i.test(main), 'no row says "late"', (main.match(/.{30}\blate\b.{10}/i) ?? [''])[0])   // (Overdue again 2026-11-25, a deliberate change)
      ok(clean(main), 'no row carries this year’s year or a weekday’s comma', (main.match(THIS_YEAR) ?? main.match(COMMA) ?? [''])[0])
      ok(/Time to first contact/.test(main) && !/First reply to new leads/.test(main), 'the key number is "Time to first contact"')
      await shot(p, 'dashboard')
      await p.getByTestId('needs-more').click(); await settle(p, 1200)
      const all = await words(p.getByRole('dialog').first())
      ok(all.length > 100, 'See all opens every row')
      ok(!/\blate\b/i.test(all), 'See all: no row says "late"', (all.match(/.{30}\blate\b.{10}/i) ?? [''])[0])   // (Overdue again 2026-11-25, a deliberate change)
      ok(clean(all), 'See all: no row carries this year’s year or a weekday’s comma', (all.match(THIS_YEAR) ?? all.match(COMMA) ?? [''])[0])
      ok(!/S\$\s?[\d,]+\.\d\d\b/.test(all), 'See all: a row’s sum in whole dollars', (all.match(/.{20}S\$\s?[\d,]+\.\d\d\b/) ?? [''])[0])
      await shot(p, 'dashboard-see-all')
      await p.keyboard.press('Escape')
    })

    await step('R1 — the empty Open to-dos card says "New to-do"', async () => {
      const bare = one(`select l.id from leads l where l.deleted_at is null and l.direct = 0 and l.stage in ('New','Contacted','Met') and not exists (select 1 from lead_tasks t where t.lead_id = l.id and t.done = 0) and not exists (select 1 from projects p where p.lead_id = l.id) limit 1`)
      if (!bare) { ok(true, 'no lead without an open to-do here — skipped'); return }
      await go(p, `/leads/${bare}`)
      const card = await words(p.locator('[data-card="my-work"]'))
      ok(/New to-do/.test(card) && !/Add a to-do/.test(card), 'the empty card’s button reads "New to-do"', card)
    })

    await step('no sideways scroll — 390 · 320', async () => {
      for (const w of [390, 320]) {
        const m = await browser.newContext({ viewport: { width: w, height: 844 }, isMobile: true, hasTouch: true })
        const q = await m.newPage()
        for (const u of [`/leads/${VIVIEN}`, `/leads/${VIVIEN}/notes`, `/projects/${RYAN_P}/files`, '/dashboard']) {
          await q.goto(BASE + u, { waitUntil: 'networkidle' }); await q.waitForTimeout(1200)
          ok(!(await q.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)), `${w} ${u.replace(/[0-9a-f-]{36}/, 'x')}`)
        }
        await q.screenshot({ path: path.join(dir, `cw-phone-${w}-files.png`) }).catch(() => {})
        await m.close()
      }
    })
  } finally {
    await browser.close()
    putBack()
    ok(sig() === sig0, 'the DB is left as found', `${sig0} → ${sig()}`)
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
