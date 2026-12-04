// The project page (2026-11-24) — lane PC: what the project Overview said, in its own tab. Vicky: "go with your recommendations and build it"
// (the IA review of the project page, P1 · P10 · P11 · P12's moved items · P13 · P14 · P15). As Dane (Owner) unless said:
//  P11  Benjamin Han's Schedule opens with Maison AI's one line, an OFFER the page doesn't already make ("Maison AI can draft this week’s update
//       for Benjamin." · Draft the update) — never the Painting row's wait again; its press opens the proposal under the line, Back folds it
//  P1   the summary's progress line from the records: "In progress for n days, after m days setting up · started <day>" (the start opens the
//       dates dialog); Share n changes stays the toolbar's alone (no Share row on the top)
//  P1   Ryan D’Souza's Schedule: Needs your attention with the Schedule's rows (more time · a wait · a VO's days · a contractor gap), folded after
//       three; the asks band steps back (the ask said once); the VO's days are words in the summary while the row is their door; Approve in the
//       row with the Schedule's own sentence and Undo — Undo puts the ask back
//  P13  Marcus Teo (Setting up): "Before work starts" leads the Schedule, above Set up the schedule — the signed contract, Start, the deposit
//       invoice; Start opens the Start sheet
//  P14  Aisha Rahman (On hold): the summary says the hold — since, resumes, the reason, "Nothing counts as late while the project is on hold" — and
//       never "On track"; no row on the Schedule reads late; no Needs card of paused rows
//  P15  Shalini Menon (Completed): Maison AI's line carries the closing words with Ask for a review, Summarise the project in its ⋮
//  P1   Client: Updates opens with With Benjamin — his message to answer first (Reply), then what waits on him (Remind) — each once; the update in
//       review is its own card's, not a row
//  P10  Updates' states are the house "Show: All ▾" pill; In review narrows the feed, All brings it back
//  P12  Payments' contract line: the value, the signed quote OM-10005 ↗, the contract signed ↗, its quotes and contracts ↗ (each with the way back);
//       a Designer, whose Contract value tile says the figure, reads the line without it
//  ·    Design's top: the floor plan's mark to answer
//  ·    the tops leave no sideways scroll at 1440 · 390 · 320
// Fails on the base (b190504d): no Maison AI line, no progress line, no tops, "On track" on hold, the chips, no contract line.
// (the standard page 2026-11-25, a deliberate change) the tabs' tops are Schedule first's (round 9's page), a studio setting since 25 Nov — the demo is
// OpenMaison's standard page again (its Overview says these things). This probe tests the tops, so it puts its DB copy on Schedule first (the `menu`
// row, taken off again by putBack).
// Run against a server on a scratch DB — never local.db; every table is put back from a copy taken at the start.
// Usage: NODE_PATH=<worktree>/node_modules node verify-pc9.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-pc9.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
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
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1600) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

const PROJECT = (n) => one(`select id from projects where number = '${n}'`)
const BEN = PROJECT('P-2026-002'), RYAN = PROJECT('P-2026-001'), AISHA = PROJECT('P-2026-003'), MARCUS = PROJECT('P-2026-004'), SHALINI = PROJECT('P-2025-001')
const BEN_LEAD = one(`select lead_id from projects where id = '${BEN}'`)

/* the whole DB is put back from a copy taken now — every table, as it was */
const BACKUP = DB.replace(/\.db$/, '') + `.pc9-${process.pid}.bak`
const you0 = one(`select id from members where is_you = 1`)
fs.copyFileSync(DB, BACKUP)
function putBack() {
  const tables = sql(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%' and name not like '_litestream%'`).split('\n').filter(Boolean)
  const stmts = ['PRAGMA foreign_keys = OFF;', `ATTACH '${BACKUP}' AS b;`, 'BEGIN;', ...tables.flatMap((t) => [`DELETE FROM main."${t}";`, `INSERT INTO main."${t}" SELECT * FROM b."${t}";`]), `UPDATE members SET is_you = (id = '${you0}');`, 'COMMIT;', 'DETACH b;']
  const f = path.join(path.dirname(DB), `pc9-${process.pid}.sql`)
  fs.writeFileSync(f, stmts.join('\n'))
  execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`)
  fs.unlinkSync(f); fs.unlinkSync(BACKUP)
}
const sig = () => [sql(`select count(*), sum(case when status = 'pending' then 1 else 0 end) from project_milestone_extensions`), sql(`select count(*) from lead_events`), sql(`select stage from projects order by id`).replace(/\n/g, ',')].join('|')
const sig0 = sig()
/* (the standard page 2026-11-25, a deliberate change) Schedule first on this copy — after the backup, so putBack takes it off */
sql(`insert into settings (key, value, updated_at) values ('menu', '{"projectPage":"schedule","listsOpenOn":"all"}', strftime('%s','now')) on conflict(key) do update set value = json_set(value, '$.projectPage', 'schedule', '$.listsOpenOn', 'all')`)
const as = (member) => sql(`update members set is_you = (id = '${member}')`)

/* the house day words: "n days" (calendar days), "Thu 1 Oct" this year */
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const sod = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime() }
const between = (a, b) => Math.max(0, Math.round((sod(b) - sod(a)) / 86_400_000))
const dayWords = (n) => `${n} ${n === 1 ? 'day' : 'days'}`
const dayNear = (ms) => { const d = new Date(ms); return `${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? '' : ` ’${String(d.getFullYear()).slice(2)}`}` }

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const p = await ctx.newPage()
  try {
    as('dane')

    await step('P11 · P1 — Benjamin Han’s Schedule: Maison AI’s one line, the progress line, Share stays the toolbar’s', async () => {
      await go(p, `/projects/${BEN}/schedule`)
      /* (Vicky's Schedule layout 2026-11-25, REG-6500 — a deliberate change) Maison AI's to-do offer lives in the Open to-dos card beside "+ New to-do";
         the band above the summary is gone while it offers a to-do */
      const offer = p.getByTestId('schedule-todos-suggest')
      ok(await p.getByTestId('maison-line').count() === 0 && await p.getByTestId('schedule-todos').locator('[data-testid="schedule-todos-suggest"]').count() === 1, 'Maison AI’s to-do offer sits in the Open to-dos card, no band above the summary (Vicky’s Schedule layout 2026-11-25, a deliberate change)')
      /* (the consistency round 2026-11-25, a deliberate change — A1-09 / A3-12) Germaine's update waits for review on Benjamin's project: Maison AI never
         drafts a second one over it — it offers the next to-do instead */
      ok(await words(offer) === 'Suggest a to-do', 'its one action: Suggest a to-do — no draft while an update waits for review')
      ok(await p.getByTestId('schedule-top').count() === 0, 'nothing else on the Schedule’s top for Benjamin — the top steps back')
      ok(await p.getByTestId('schedule-share').count() === 1 && await p.getByTestId('schedule-summary-sees').locator('[data-testid="schedule-share"]').count() === 1, 'Share n changes at the end of the summary’s “still sees” line (Vicky’s Schedule layout 2026-11-25, a deliberate change)')
      /* the progress line from the records */
      const created = Number(one(`select created_at from projects where id = '${BEN}'`)) * 1000, started = Number(one(`select started_at from projects where id = '${BEN}'`)) * 1000
      const want = `In progress for ${dayWords(between(started, Date.now()))}, after ${dayWords(between(created, started))} setting up · started ${dayNear(started)}`
      const prog = await words(p.getByTestId('schedule-progress'))
      ok(prog.startsWith(want), `the progress line: "${want}"`, prog)
      await shot(p, 'p11-benjamin-schedule')
      /* the offer's press: the proposal under the line, Back folds it — nothing saved */
      const card = p.getByTestId('schedule-todos')
      await offer.click()
      const prop = await until(() => card.locator('[data-testid="maison-proposal"], [data-testid="maison-answer"]').count(), (n) => n > 0, 15000)
      ok(prop > 0, 'Suggest a to-do opens Maison AI’s proposal inside the to-dos card (Vicky’s Schedule layout 2026-11-25, a deliberate change)')
      await shot(p, 'p11-benjamin-suggest')
      await card.getByTestId('maison-back').first().click().catch(() => {})
      await p.waitForTimeout(400)
      ok(await card.locator('[data-testid="maison-proposal"]').count() === 0, 'Back folds it again')
      /* the start date opens the dates dialog */
      await p.getByTestId('schedule-started').click()
      ok(await until(() => p.getByRole('dialog').count(), (n) => n > 0) > 0 && /Start date/.test(await words(p.getByRole('dialog'))), '"started …" opens the dates dialog (Start date · Target end date)')
      await p.keyboard.press('Escape'); await p.waitForTimeout(400)
    })

    await step('P1 — Ryan D’Souza’s Schedule: Needs your attention with the Schedule’s rows, each said once; Approve in the row and Undo', async () => {
      /* (the sales demo 2026-12-01, a deliberate change) Ryan's schedule in the rebuilt demo has the more-time ask and VO-1's days but no wait and no crew gap: the probe writes the other two into its own DB, as the old demo had them — Electrical & plumbing waits on the plumber (past its day), and Painting starts in four days with nobody of ColourPro on it — and puts both back */
      const WAIT = one(`select id || '|' || status || '|' || coalesce(waiting_on, '') || '|' || coalesce(waiting_name, '') || '|' || coalesce(waiting_since, '') from project_milestones where project_id = '${RYAN}' and title = 'Electrical & plumbing'`).split('|')
      const PAINT = one(`select id || '|' || start_date from project_milestones where project_id = '${RYAN}' and title = 'Painting'`).split('|')
      sql(`update project_milestones set status = 'in_progress', waiting_on = 'supplier', waiting_name = 'the plumber', waiting_since = end_date - 3 * 86400 where id = '${WAIT[0]}'`)
      sql(`update project_milestones set start_date = ((strftime('%s','now') + 8 * 3600) / 86400) * 86400 - 8 * 3600 + 4 * 86400 where id = '${PAINT[0]}'`)
      const putSeedsBack = () => { sql(`update project_milestones set status = '${WAIT[1]}', waiting_on = ${WAIT[2] ? `'${WAIT[2]}'` : 'null'}, waiting_name = ${WAIT[3] ? `'${WAIT[3]}'` : 'null'}, waiting_since = ${WAIT[4] || 'null'} where id = '${WAIT[0]}'`); sql(`update project_milestones set start_date = ${PAINT[1]} where id = '${PAINT[0]}'`) }
      process.on('exit', () => { try { putSeedsBack() } catch { /* the scratch DB is gone */ } })   // (a throw inside the step still puts them back)
      await go(p, `/projects/${RYAN}/schedule`)
      const top = p.getByTestId('schedule-top')
      const card = top.locator('section[data-card="needs"]')
      ok(await card.count() === 1, 'Needs your attention on the Schedule’s top')
      ok(/^Needs your attention · 4/.test(await words(card.locator('[class*="head"]').first())), 'its head counts the four rows', await words(card.locator('[class*="head"]').first()))
      ok(await card.getByTestId('need-approve-more-time').count() === 1 && await card.getByTestId('need-milestone-waiting').count() === 1 && await card.getByTestId('need-vo-days').count() === 1, 'more time · the plumber’s wait · VO-1’s days — three at rest')
      ok(await card.getByTestId('need-crew-gap').count() === 0 && /Show 1 more/.test(await words(card.getByTestId('needs-more'))), 'folded after three: "Show 1 more"')
      await card.getByTestId('needs-more').click(); await p.waitForTimeout(300)
      ok(await card.getByTestId('need-crew-gap').count() === 1, 'Show 1 more opens the contractor gap')
      ok(await p.getByTestId('schedule-asks').count() === 0, 'the asks band steps back — the ask is said once, in the row')
      /* (the consistency round 2026-11-25, a deliberate change) while the VO row is the days' door, the summary doesn't say them again (said once) */
      ok(await p.locator('[data-testid="vo-days"]').count() === 0, 'the summary leaves VO-1’s days to their row — said once')
      /* (the sales demo 2026-12-01, a deliberate change) with the four rows in place the page may have nothing left for Maison AI to offer: its offer is one, or none, never a line, and never one a Needs row already says (a brief never repeats a Needs row's action) */
      const suggest = p.getByTestId('schedule-todos-suggest'), suggestN = await suggest.count()
      ok(suggestN <= 1 && await p.getByTestId('maison-line').count() === 0 && (suggestN === 0 || !(await words(card)).includes(await words(suggest))), 'Maison AI offers what no row does (this week’s update is the Client tab’s row): a to-do, in the to-dos card when it has one — never a line, never a row’s own action (Vicky’s Schedule layout 2026-11-25, a deliberate change)')
      await shot(p, 'p1-ryan-schedule')
      /* Approve in place — the Schedule's sentence and Undo */
      const pending0 = Number(one(`select count(*) from project_milestone_extensions where project_id = '${RYAN}' and status = 'pending'`))
      await card.getByTestId('need-approve-more-time').getByTestId('need-approve').click()
      const left = await until(() => Number(one(`select count(*) from project_milestone_extensions where project_id = '${RYAN}' and status = 'pending'`)), (n) => n < pending0, 10000)
      ok(left < pending0, 'Approve answers the ask in the row (the record moves)')
      const undo = p.getByRole('button', { name: 'Undo' }).last()
      ok(await until(() => undo.count(), (n) => n > 0) > 0, 'the Schedule’s own sentence with Undo')
      await undo.click()
      ok(await until(() => Number(one(`select count(*) from project_milestone_extensions where project_id = '${RYAN}' and status = 'pending'`)), (n) => n === pending0, 10000) === pending0, 'Undo puts the ask back')
      await settle(p, 900)
      putSeedsBack()   // (the sales demo 2026-12-01) the wait and the gap leave with this step
    })

    await step('P13 — Marcus Teo (Setting up): Before work starts leads the Schedule; Start opens the Start sheet', async () => {
      await go(p, `/projects/${MARCUS}/schedule`)
      const card = p.locator('[data-testid="schedule-top"] section[data-card="needs"]')
      ok(await card.count() === 1 && /^Before work starts · 3/.test(await words(card.locator('[class*="head"]').first())), '"Before work starts · 3"', await words(card))
      const ids = await card.locator('[data-testid^="need-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')).filter((t) => /^need-(setup|start|money)/.test(t)))
      ok(ids.join(',') === 'need-setup-contract,need-start,need-money-ready', 'the signed contract · Start the project · the Deposit invoice', ids.join(','))
      const above = await p.evaluate(() => { const t = document.querySelector('[data-testid="schedule-top"]'), s = document.querySelector('[data-testid="project-schedule"] section[class*="start"]'); return !!t && !!s && t.getBoundingClientRect().bottom <= s.getBoundingClientRect().top })
      ok(above, 'above Set up the schedule')
      ok(await p.getByTestId('maison-line').count() === 0, 'no Maison AI line while set up — Before work starts says what the page needs')
      await shot(p, 'p13-marcus-schedule')
      await card.getByTestId('need-start').getByTestId('need-action').click()
      ok(await until(() => p.getByRole('dialog', { name: /Start the project/ }).count(), (n) => n > 0, 10000) > 0, 'Start opens the Start sheet')
      await shot(p, 'p13-marcus-start-sheet')
      await p.keyboard.press('Escape'); await p.waitForTimeout(500)
      ok(one(`select stage from projects where id = '${MARCUS}'`) === 'setting_up', 'nothing started without the sheet’s own press')
    })

    await step('P14 — Aisha Rahman (On hold): the summary says the hold; nothing on the Schedule reads overdue', async () => {   // (Overdue again 2026-11-25, a deliberate change)
      await go(p, `/projects/${AISHA}/schedule`)
      const sum = await words(p.getByTestId('schedule-summary'))
      const since = new Date(Number(one(`select on_hold_at from projects where id = '${AISHA}'`))), until_ = new Date(Number(one(`select on_hold_until from projects where id = '${AISHA}'`)))
      const yr = (d) => d.getFullYear() !== new Date().getFullYear() ? ` ’${String(d.getFullYear()).slice(2)}` : ''   // (r19 2026-12-03, a deliberate change — PRJ-15: a day of another year carries its year, the `…Near` rule)
      const want = `On hold since ${since.getDate()} ${MON[since.getMonth()]}${yr(since)}, resumes ${DAYS[until_.getDay()]} ${until_.getDate()} ${MON[until_.getMonth()]}${yr(until_)}.`
      ok(sum.startsWith(want), `"${want}"`, sum.slice(0, 120))
      const holdWhy = one(`select on_hold_reason from projects where id = '${AISHA}'`).replace(/\s+/g, ' ')   // (the sales demo 2026-12-01, a deliberate change) the reason is the record's ("Aisha is away until the new year — the works pause"), not the old demo's mid-November
      ok(holdWhy.length > 0 && sum.includes(holdWhy.replace(/[.]$/, '')) && sum.includes('Nothing counts as overdue while the project is on hold.'), 'the reason, and "Nothing counts as overdue while the project is on hold."')   // (Overdue again 2026-11-25, a deliberate change)
      ok(!/On track/i.test(sum), 'never "On track" while the works are paused (the bug)')
      ok(await p.locator('[data-testid="schedule-timeline"] [data-late], [data-testid="schedule-timeline"] [data-alert], [data-testid="schedule-timeline"] [data-warn]').count() === 0 && await p.locator('[data-testid="schedule-summary"] [data-alert]').count() === 0, 'no late glyph, bar, red or amber line on the Schedule')
      ok(!/Should have started|days (late|overdue)/.test(await words(p.getByTestId('schedule-timeline'))) && /Was to start /.test(await words(p.getByTestId('schedule-timeline'))), 'a missed start reads "Was to start …", never overdue')   // (Overdue again 2026-11-25, a deliberate change)
      ok(await p.getByTestId('schedule-top').count() === 0, 'no Needs card of paused rows alone — Resume is the header’s button')
      await shot(p, 'p14-aisha-schedule')
    })

    await step('P15 — Shalini Menon (Completed): the closing words with Ask for a review; Summarise the project in its ⋮', async () => {
      await go(p, `/projects/${SHALINI}/schedule`)
      const text = await words(p.getByTestId('maison-line-text'))
      ok(/^Handed over \d+ days? (later|earlier) than planned, and all of the S\$ ?43,053 is collected\./.test(text), '"Handed over 2 days later than planned, and all of the S$ 43,053 is collected."', text)
      ok(await words(p.getByTestId('maison-line-action')) === 'Ask for a review', 'Ask for a review')
      await p.getByTestId('maison-line-more').click()
      ok(/Summarise the project/.test(await words(p.locator('[role="menu"]'))), '⋮ › Summarise the project')
      await p.locator('[role="menu"]').getByText('Summarise the project').click()
      const ans = await until(() => p.locator('[data-testid="maison-line"] [data-testid="maison-answer"]').innerText().catch(() => ''), (t) => /closing summary/.test(t), 10000)
      ok(/Contract value/.test(ans) && /Collected/.test(ans) && /Milestones finished late/.test(ans), 'its answer holds every figure of the closing summary', ans.slice(0, 120))
      await shot(p, 'p15-shalini-schedule')
      await p.locator('[data-testid="maison-line"] [data-testid="maison-back"]').click().catch(() => {})
      /* (the consistency round 2026-11-25, a deliberate change) the completed day is the headline's ("Handed over on Sun 8 Nov.") — said once */
      ok(/In progress for \d+ days?, after \d+ days? setting up$/.test(await words(p.getByTestId('schedule-progress'))), 'the progress line: how long in progress and how long set up — the day it completed is the headline’s')
    })

    await step('P1 · P10 — Client: With Benjamin on Updates, each fact once; the "Show: All ▾" pill', async () => {
      await go(p, `/projects/${BEN}/updates`)
      const card = p.locator('[data-testid="client-top"] section[data-card="with-client"]')
      ok(await card.count() === 1 && /^With Benjamin/.test(await words(card)), 'With Benjamin opens Updates')
      const kinds = await card.locator('[data-testid]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')).filter((t) => /^(need-[a-z-]+|with-[a-z-]+)$/.test(t) && !['need-action', 'need-approve', 'need-send-back', 'need-secondary', 'need-also', 'need-more', 'with-remind', 'with-post'].includes(t)))
      ok(kinds[0] === 'need-message', 'his message to answer first (Reply)', kinds.join(','))
      ok(kinds.filter((k) => k === 'need-message').length === 1 && kinds.filter((k) => k === 'with-waiting').length >= 2, 'then what waits on him (Remind) — each once', kinds.join(','))
      ok(!kinds.includes('need-review-update') && await p.locator('[data-testid="client-top"] [data-testid="need-review-update"]').count() === 0, 'the update in review is not a row — its own card in the feed answers it')
      ok(await p.locator('[data-testid="project-updates"] [role="feed"]').getByText(/sent this for review/).count() > 0, '…and that card says it, with Approve · Send back')
      ok(/Reply/.test(await words(card.getByTestId('need-message'))) && await card.getByTestId('with-remind').count() >= 2, 'Reply and Remind in place')
      /* P10 */
      const pill = p.getByTestId('update-chips')
      ok(/^Show: All/.test(await words(pill)) && await pill.locator('button[aria-haspopup="menu"]').count() === 1, 'the states are one "Show: All ▾" pill')
      ok(await p.locator('[data-testid="project-updates"] [role="radiogroup"][aria-label="Show"], [data-testid="project-updates"] [aria-label="Show"][role="group"]').count() === 0, 'no chips under the view switch')
      const all = await p.locator('[role="feed"] article, [role="feed"] [data-testid="update-card"]').count()
      await pill.locator('button').click()
      await p.getByTestId('update-show-in_review').click()
      await p.waitForTimeout(400)
      ok(/^Show: In review/.test(await words(pill)), 'In review: the pill says it')
      const reviewing = await p.locator('[role="feed"] article, [role="feed"] [data-testid="update-card"]').count()
      ok(reviewing >= 1 && (all === 0 || reviewing <= all), 'the feed narrows to what waits for review', `${reviewing} of ${all}`)
      await pill.locator('button').click(); await p.getByTestId('update-show-all').click(); await p.waitForTimeout(300)
      ok(/^Show: All/.test(await words(pill)), 'All brings it back')
      await shot(p, 'p10-benjamin-updates')
    })

    await step('Remind from the moved card — the reminder recorded, WhatsApp opened on the press', async () => {
      const before = Number(one(`select count(*) from lead_events where lead_id = '${BEN_LEAD}'`)) + Number(one(`select count(*) from notifications`))
      const pop = p.waitForEvent('popup', { timeout: 8000 }).catch(() => null)
      await p.locator('[data-testid="client-top"]').getByTestId('with-remind').first().click()
      const w = await pop
      ok(!!w && /wa\.me|whatsapp/.test(w.url()), 'Remind opens WhatsApp on the press', w ? w.url().slice(0, 40) : 'no popup')
      if (w) await w.close().catch(() => {})
      await p.waitForTimeout(1200)
      const reminded = await words(p.locator('[data-testid="client-top"]').getByTestId('with-waiting').first())
      ok(/reminded/.test(reminded), 'the row says it was reminded', reminded)
      void before
    })

    await step('P12 — Payments: the contract line, its doors with the way back', async () => {
      await go(p, `/projects/${BEN}/money`)
      const line = p.getByTestId('money-contract')
      const t = await words(line)
      ok(/^Contract value S\$\s?69,283\b/.test(t), '"Contract value S$ 69,283" — the record cards\' shape (the consistency round 2026-11-25, a deliberate change)', t)
      const q = await p.getByTestId('money-contract-quote').getAttribute('href')
      ok(/^\/quotes\/[^?]+\?from=/.test(q ?? '') && /OM-10005/.test(await words(p.getByTestId('money-contract-quote'))), 'from the signed quote OM-10005 ↗ — with the way back', q)
      const c = await p.getByTestId('money-contract-contract').getAttribute('href')
      ok(/^\/contracts\//.test(c ?? '') && /^contract signed \d+ \w{3}\b/.test(await words(p.getByTestId('money-contract-contract'))), 'contract signed 18 Sep ↗', await words(p.getByTestId('money-contract-contract')))
      const docs = await p.getByTestId('money-contract-docs').getAttribute('href')
      ok((docs ?? '').startsWith(`/leads/${BEN_LEAD}/quotes?from=`), 'its quotes and contracts ↗ — the lead’s record', docs)
      ok(!/Overview/.test(await words(p.getByTestId('project-money'))), 'nothing on Payments says "Overview"')
      await shot(p, 'p12-benjamin-payments', { clip: { x: 0, y: 0, width: 1440, height: 520 } })
      as('germaine')
      await go(p, `/projects/${BEN}/money`)
      ok(await p.getByTestId('tile-contract').count() === 1 && await p.getByTestId('money-contract-value').count() === 0 && /^From the signed quote OM-10005/.test(await words(p.getByTestId('money-contract'))), 'a Designer: the tile says the figure, the line its source (the consistency round 2026-11-25, a deliberate change: it starts with a capital)')
      await shot(p, 'p12-benjamin-payments-designer', { clip: { x: 0, y: 0, width: 1440, height: 520 } })
      as('dane')
    })

    await step('Design — the floor plan’s mark on Choices’ top; a declined choice stays its own card’s', async () => {
      await go(p, `/projects/${BEN}/choices`)
      ok(await p.locator('[data-testid="design-top"] [data-testid="need-mark"]').count() === 1, 'the mark to answer, with Open')
      await go(p, `/projects/${RYAN}/choices`)
      ok(await p.locator('[data-testid="design-top"] [data-testid="need-choice-declined"]').count() === 0, 'Ryan’s "no" to the tiles is its card’s banner, not a row above it')
    })

    await step('no sideways scroll — 1440 · 390 · 320', async () => {
      for (const u of [`/projects/${BEN}/schedule`, `/projects/${BEN}/updates`, `/projects/${BEN}/money`]) ok(!(await (async () => { await go(p, u, 900); return sideways(p) })()), `1440 ${u.split('/').pop()}`)
      for (const w of [390, 320]) {
        const m = await browser.newContext({ viewport: { width: w, height: 844 }, isMobile: true, hasTouch: true })
        const q = await m.newPage()
        for (const u of [`/projects/${RYAN}/schedule`, `/projects/${BEN}/updates`, `/projects/${BEN}/money`]) { await q.goto(BASE + u, { waitUntil: 'networkidle' }); await q.waitForTimeout(1200); ok(!(await sideways(q)), `${w} ${u.split('/').pop()}`) }
        await q.screenshot({ path: path.join(dir, `phone-${w}-money.png`) }).catch(() => {})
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
