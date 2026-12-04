// Round 18, lane F (REG-7980…7986, 2026-12-03) — Vicky: "fix everything" on the faults the presenter's-kit walk found, and the last brand words.
//  1 · a studio that isn't a Qanvast partner (knob `qanvastPartner` off, set here and removed after) reads no "Qanvast" anywhere a member goes —
//      the main places, every Qanvast-sourced lead's pages, the Hangout leads' pages, Meetings, To-dos, Settings and Studio health; nothing stored
//      changes (the sources and to-dos keep their words). A partner studio (the standard) still reads them.
//  2 · a suggested to-do's day reads in the house's words (no d/m/yyyy, no this-year year) — Move to Contacted › Auto fill › Save; nothing is saved.
//  3 · the next project number follows the highest one given (Settings › Projects' example; the counter never runs ahead of a number given).
//  5 · the Visualizer's example note is one that renders well (no flat saturated paint colour on the walls).
//  6 · no real paint brand in the Visualizer's picker (the stored category keys stay) and no Houzz on the public site (the article's address stays).
// Rules, not today's words. Leaves the DB as found. Usage: NODE_PATH=<repo>/node_modules node verify-r18-f.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'r18-f')
fs.mkdirSync(dir, { recursive: true })
const BASE = `http://localhost:${PORT || 4103}`
const REPO = fs.existsSync(path.resolve(__dirname, '../../../lib')) ? path.resolve(__dirname, '../../..') : process.cwd()
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, detail) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, detail ?? '') } }
const settle = (p, ms = 700) => p.waitForTimeout(ms)

const wasKnobs = (() => { try { return sql(`select value from settings where key = 'knobs'`) || null } catch { return null } })()
const putKnobs = (v) => sql(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
const curKnobs = (() => { try { return wasKnobs ? JSON.parse(wasKnobs) : {} } catch { return {} } })()
const count = (t, w = '1=1') => Number(sql(`select count(*) from ${t} where ${w}`))
const was = { tasks: count('lead_tasks'), files: count('lead_files'), logs: count('stage_logs'), ledger: count('credit_ledger'), qSource: count('leads', "source = 'Qanvast'"), qTodos: count('lead_tasks', "title like '%Qanvast%'"), meetings: sql('select group_concat(place) from meetings') }
process.on('exit', () => { try { putKnobs(wasKnobs) } catch {} })

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
  const p = await ctx.newPage()
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  const go = async (url, ms = 400) => { await p.goto(BASE + url, { waitUntil: 'networkidle', timeout: 45000 }); await settle(p, ms) }
  const body = () => p.locator('body').innerText()
  const qLeads = sql(`select id from leads where source = 'Qanvast' and deleted_at is null`).split('\n').filter(Boolean)
  const hLeads = sql(`select id from leads where source = 'Hangout' and deleted_at is null`).split('\n').filter(Boolean)
  try {
    /* ── 1 · the standard: a partner studio reads Qanvast as before ── */
    console.log('1 · a Qanvast partner (the standard)')
    putKnobs(JSON.stringify({ ...curKnobs, qanvastPartner: 'on' }))
    await go(`/leads/${qLeads[0]}`)
    ok(/Qanvast/.test(await body()), 'standard: a Qanvast-sourced lead names its source')

    /* ── 1 · a studio that is not ── */
    console.log('1 · not a Qanvast partner (knob off) — no "Qanvast" anywhere a member goes')
    putKnobs(JSON.stringify({ ...curKnobs, qanvastPartner: 'off' }))
    const places = ['/dashboard', '/leads', '/tasks', '/meetings', '/projects', '/quotes', '/chat', '/settings', '/settings?section=leads', '/settings?section=studio',
      '/settings?section=team', '/settings?section=notifications', '/settings?section=projects', '/company/reports/health', '/company/reports/leads', '/company/profile', '/company/integrations', '/marketplace']
    const leadPages = [...qLeads, ...hLeads].flatMap((id) => ['', '/activity', '/tasks', '/meetings'].map((t) => `/leads/${id}${t}`))
    const said = []
    for (const url of [...places, ...leadPages]) {
      await go(url, 250)
      const lines = (await body()).split('\n').filter((l) => /qanvast/i.test(l))
      if (lines.length) said.push(`${url}: ${lines[0].trim().slice(0, 90)}`)
      if (url === '/meetings' || url === `/leads/${qLeads[0]}` || url === `/leads/${hLeads[0]}/activity`) await p.screenshot({ path: `${dir}/f1-off${url.replace(/[/?=]+/g, '-')}.png` })
    }
    ok(said.length === 0, `knob off: ${places.length} places and ${leadPages.length} lead pages (${qLeads.length} Qanvast-sourced, ${hLeads.length} Hangout leads) never say “Qanvast”`, said.slice(0, 8).join('\n      '))
    await go(`/leads/${qLeads[0]}`)
    ok(await p.locator('[data-card="lead-returned"]').count() === 0, 'knob off: a return is Qanvast’s own — no returned card')
    await go('/settings?section=leads')
    ok(await p.getByTestId('lead-source').filter({ hasText: /^Qanvast$/ }).count() === 0, 'knob off: Settings › Lead sources does not list the platform’s source')
    putKnobs(wasKnobs)
    ok(count('leads', "source = 'Qanvast'") === was.qSource && count('lead_tasks', "title like '%Qanvast%'") === was.qTodos && sql('select group_concat(place) from meetings') === was.meetings,
      'nothing stored changed: the sources, the to-dos’ titles and the meetings’ places keep their words (read-time words)')

    /* ── 2 · a suggested to-do's day in the house's words ── */
    console.log('2 · Move to Contacted › Auto fill › Save: the reminder’s day in words')
    const rahul = sql(`select l.id from leads l where l.stage = 'New' and l.deleted_at is null and exists (select 1 from lead_assignees a where a.lead_id = l.id) order by (l.name like 'Rahul Menon%') desc limit 1`)   // the walk's lead first; any New lead with an owner does
    await go(`/leads/${rahul}?move=contacted`, 1500)
    const w = p.getByRole('dialog', { name: 'Move stage' })
    ok(await w.isVisible(), 'the Move stage window opens at Contacted')
    await w.getByRole('button', { name: /Auto fill/i }).first().click(); await settle(p, 500)
    const af = p.locator('[role="dialog"]').filter({ hasText: 'Drop in the conversation' }).last()
    await af.getByTestId('auto-fill-input').setInputFiles(path.join(REPO, 'public/uat-files/whatsapp-chat-joanne-pereira.png')); await settle(p, 3500)
    await w.getByTestId('move-primary').click(); await settle(p, 1200)   // (r19 2026-12-03, a deliberate change — REG-8137: the desk's primary names the move, "Save & move")
    const sugg = p.locator('[role="dialog"]').filter({ hasText: /Suggested/ }).last()
    const row = (await sugg.locator('[data-auto="true"]').innerText().catch(() => '')).split('\n')[0] ?? ''
    await p.screenshot({ path: `${dir}/f2-suggested-1440.png` })
    const year = new Date().getFullYear()
    ok(/ on /.test(row), 'Auto fill raised the reminder for the call back it read', row)
    ok(!/\d{1,2}\/\d{1,2}\/\d{4}/.test(row) && !new RegExp(`\\b${year}\\b|’${String(year).slice(2)}`).test(row), 'the reminder’s title has no numeric date and no this-year year', row)
    ok(/ on (Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)( ’\d\d)?( · \d{1,2}:\d{2} (AM|PM))?$/.test(row), 'it says the day as the house does — “Sat 5 Dec · 3:00 PM”', row)
    await sugg.getByRole('button', { name: /close/i }).first().click().catch(() => p.keyboard.press('Escape')); await settle(p, 400)
    await p.keyboard.press('Escape'); await settle(p, 400)
    const discard = p.getByRole('button', { name: /^(Discard|Leave|Close without saving)/ }); if (await discard.count()) { await discard.first().click(); await settle(p, 400) }
    ok(count('lead_tasks') === was.tasks && count('lead_files') === was.files && count('stage_logs') === was.logs && sql(`select stage from leads where id = '${rahul}'`) === 'New', 'nothing was saved: the lead is still New, no to-do, no file, no stage log')

    /* ── 3 · the next project number ── */
    console.log('3 · project numbers follow the highest one given')
    const held = Math.max(0, ...sql(`select number from projects where number like 'P-%'`).split('\n').filter(Boolean).map((n) => Number(/(\d+)$/.exec(n)?.[1] ?? 0)))
    const purged = count('lead_events', "kind = 'project_purged'")
    const given = (() => { try { return JSON.parse(sql(`select value from settings where key = 'project_numbers_given'`) || '{}').P ?? 0 } catch { return 0 } })()
    ok(purged > 0 || given <= held, `the counter never runs ahead of a number a project holds when none was purged (given ${given}, highest held ${held})`)
    await go('/settings?section=projects', 800)
    const ex = (await p.getByTestId('project-number-example').first().innerText().catch(() => '')).trim()
    const want = `P-${new Date().getFullYear()}-${String(Math.max(held, purged ? given : 0) + 1).padStart(3, '0')}`
    ok(ex === want, `Settings › Projects: the next project is the one after the highest (${want})`, ex)

    /* ── 5 · the Visualizer's example note ── */
    console.log('5 · the Visualizer’s example note')
    const design = sql(`select id from visualizer_designs where id like 'r209-vis-benjamin%' or name like 'Benjamin%' limit 1`) || sql(`select id from visualizer_designs limit 1`)
    await go(`/visualizer/${design}`, 2000)
    await p.getByRole('button', { name: 'Got it' }).click().catch(() => {})
    const ph = (await p.getByTestId('viz-describe-input').getAttribute('placeholder')) ?? ''
    ok(/^e\.g\. /.test(ph) && !/\b(sage|green|navy|blue|red|pink|yellow|teal|mint)\b/i.test(ph), 'the example names no saturated paint for the walls (it laid a flat colour over the walls and their cornice)', ph)

    /* ── 6 · brand words: the picker's brand books, the site ── */
    console.log('6 · no real brand in the picker or on the public site')
    await p.getByTestId('viz-surface-group').first().click().catch(() => {}); await settle(p, 900)
    const picker = await body()
    ok(/Paints/.test(picker) && !/\bGush\b/.test(picker), 'the Visualizer’s picker shows the paint books by an invented name', picker.match(/\b\w+ (Paints|Enamel)\b/g)?.slice(0, 4).join(' · '))
    await p.screenshot({ path: `${dir}/f6-picker-1440.png` })
    const cat = fs.readFileSync(path.join(REPO, 'lib/visualizer/catalogue.ts'), 'utf8')
    ok(/'Gush Paints', 'Gush Enamel'/.test(cat), 'the stored category keys stay (lose nothing)')
    const sitePages = ['/site', '/site/platform/leads', '/site/blog', '/site/blog/open-maison-vs-houzz-pro', '/site/blog/interior-design-studio-tech-stack-2026']
    const hz = []
    for (const u of sitePages) { const r = await p.goto(BASE + u, { waitUntil: 'networkidle' }); if (!r || r.status() !== 200) hz.push(`${u}: ${r?.status()}`); else if (/houzz/i.test(await body())) hz.push(`${u}: Houzz`) }
    await p.screenshot({ path: `${dir}/f6-site-article-1440.png` })
    ok(hz.length === 0, 'the public site’s pages open (the article keeps its address) and never name Houzz', hz.join(' · '))

    ok(errs.length === 0, 'no page error', errs.slice(0, 3).join(' | '))
  } finally {
    putKnobs(wasKnobs)
    await browser.close()
  }
  ok(count('credit_ledger') === was.ledger, 'credits untouched')
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
