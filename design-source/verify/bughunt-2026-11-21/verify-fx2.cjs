// The bug-hunt over 19–21 Nov's builds (2026-11-21) · fix lane FX2 — the Leads listing, the lead Overview, the Quotes / Contracts lists, the ghosts
// and their seeds (reviewer R2's findings R2-1 … R2-8, and the two older defects R2 noted on the way). One block per finding; each fails on the
// lane's base (509fccf2) and passes after:
//  R2-1  a shell page carries no lead's ghost seed; a lead's own page carries its own and no other lead's — and a client-side visit's loader
//        still draws the lead's seeded shape
//  R2-2  a Hangout's "n people booked a chat — See them in Leads" lands on that Hangout's n leads; a pick from the pill lets the narrowing go
//  R2-3  the Dashboard's Since, under Just me: "Open the n in Leads" lands on the n
//  R2-4  the Dashboard's First response › By member: a member's row lands on all their leads (Won and Lost too)
//  R2-5  Tools › Quotes on a touch tablet held upright: no title sliver beside a mark; the mark reads whole
//  R2-6  a studio whose leads are all Won / On Hold / Lost opens the listing on All leads, never on "No results found"
//  R2-7  Tools › Quotes and Tools › Contracts: the row's open button and tick box say which quote / contract
//  R2-8  a project's Overview ghost draws the Open to-dos card as the page does: none on a completed project, its own rows otherwise
//  F-1   (found on the way) a two-grade quote's Total reads both names whole ("E0", never "E.")
// Run against `next start` on a scratch DB — never local.db. What it writes is put back.
// Usage: NODE_PATH=<worktree>/node_modules node verify-fx2.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-fx2.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots-fx2')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 150)); v = await fn() } return v }

/* every table the probe writes, as found */
const you0 = one(`select id from members where is_you = 1`)
const marks0 = sql(`select id || '|' || coalesce(dashboard_seen_at, 'null') || '|' || coalesce(dashboard_since_at, 'null') from members`).split('\n').filter(Boolean)
const assignees0 = Number(one(`select count(*) from lead_assignees`))
const stages0 = sql(`select stage, count(*) from leads group by stage order by stage`)
const logs0 = Number(one(`select count(*) from stage_logs`))

const LEAD_IDS = new Set(sql(`select id from leads`).split('\n').filter(Boolean))
const PROJECT_IDS = new Set(sql(`select id from projects`).split('\n').filter(Boolean))
const KEY = /lead\.([A-Za-z0-9-]+)\.(brief-more|empty-my-work|empty-quotes|empty-questionnaire|empty-files|todo-overdue|todo-today|todo-week|todo-later|quotes|contracts|tasks|files|project|noprimary)(?:\.(?:approval|waiting|expiring))?\\?"\s*:\s*(true|false|\d+)/g
/** the lead-keyed ghost seeds in a page's HTML (its RSC payload): [{ id, key, value }] — ids of leads only (a project's own keys are the shell's still) */
const leadSeeds = (html) => [...html.matchAll(KEY)].filter((m) => LEAD_IDS.has(m[1]) && !PROJECT_IDS.has(m[1])).map((m) => ({ id: m[1], key: m[0].replace(/\\?"\s*:.*$/, '').replace(/^lead\.[^.]+\./, ''), value: m[3] }))
const fetchHtml = async (url) => (await fetch(BASE + url)).text()

const KELVIN = one(`select id from leads where name = 'Kelvin Goh'`)
const FARAH = one(`select id from leads where name = 'Farah Ahmad'`)
const RAHUL = one(`select id from leads where name = 'Rahul Menon'`)
const CHLOE = one(`select id from leads where name = 'Chloe Tan'`)
const MARINA = 'hge-qh-2026-marina', SUNTEC = 'hge-qh-2026-suntec'
const P_DONE = one(`select id from projects where number = 'P-2025-001'`)
const P_RUN = one(`select id from projects where number = 'P-2026-001'`)
const ALL_LEADS = () => Number(one(`select count(*) from leads where deleted_at is null and direct = 0`))
const DAY = 86_400_000
/* the Overview card's due groups (lib/leads/task-groups.ts dueBucketOf), on this machine's clock */
const sod = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
const bucketOf = (due, now) => { if (due === null) return 'later'; const t = Number(due) < 1e12 ? Number(due) * 1000 : Number(due); if (t < now && sod(t) < sod(now)) return 'overdue'; if (sod(t) === sod(now)) return 'today'; return Math.round((sod(t) - sod(now)) / DAY) <= 7 ? 'week' : 'later' }

;(async () => {
  /* (the sales demo 2026-12-01, a deliberate change) no quote in the new base is past its Valid until (the sent ones are dated ahead on purpose), and none
     wears a mark. The rule (a marked row's title reads or steps out) needs one, so the probe dates OM-10008's a while back in its own copy; `finally` puts it back. */
  const EXPIRING = one(`select id from quotes where number = 'OM-10008' and kind = 'quote'`), valid0 = one(`select coalesce(valid_until, '') from quotes where id = '${EXPIRING}'`)
  sql(`update quotes set valid_until = strftime('%s','now') - 20 * 86400 where id = '${EXPIRING}'`)
  const b = await chromium.launch()
  const errors = []
  const ctx = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(`${o.viewport?.width ?? 1440}: ${e.message}`)); return { c, p } }
  /** the listing's rows as drawn (table at a desk) */
  const listRows = (p) => p.locator('[role="table"][aria-label="Leads"] [role="row"][data-kb-row]').count()
  const pill = (p) => p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Open leads|All leads|Mine|New|Contacted|Met|Quote Sent|Won|On Hold|Lost)\b.*·\s*\d+/.test(x.innerText.trim())); return b ? b.innerText.replace(/\s+/g, ' ').trim() : '' })
  try {
    sql(`update members set is_you = (id = 'dane')`)

    await step('R2-1 · a shell page carries no lead’s ghost seed', async () => {
      for (const url of ['/dashboard', '/quotes', '/tasks']) {
        const seeds = leadSeeds(await fetchHtml(url))
        ok(seeds.length === 0, `${url}: no lead-keyed seed (was one set per visible lead)`, { found: seeds.length, ids: new Set(seeds.map((s) => s.id)).size })
      }
      /* (the bug-hunt 2026-11-21, a deliberate change) a project's own seed (its Money band) left the shell too — its own layout carries it (FX4) */
      const html = await fetchHtml(`/projects/${P_RUN}`)
      ok(new RegExp(`lead\\.${P_RUN}\\.money\\\\?"\\s*:`).test(html), 'a project’s own page carries its own seed (its Money band)')
    })

    await step('R2-1 · a lead’s page carries its own seed and no other lead’s', async () => {
      for (const [name, id] of [['Kelvin Goh', KELVIN], ['Farah Ahmad', FARAH]]) {
        const seeds = leadSeeds(await fetchHtml(`/leads/${id}`))
        const others = seeds.filter((s) => s.id !== id)
        ok(others.length === 0, `${name}: no other lead’s keys on the page`, { others: others.length })
        const own = Object.fromEntries(seeds.filter((s) => s.id === id).map((s) => [s.key, s.value]))
        const open = sql(`select coalesce(due_at, 'none') from lead_tasks where lead_id = '${id}' and done = 0`).split('\n').filter(Boolean)
        const now = Date.now(), groups = { overdue: 0, today: 0, week: 0, later: 0 }
        for (const t of open) groups[bucketOf(t === 'none' ? null : t, now)]++
        const seeded = ['overdue', 'today', 'week', 'later'].map((g) => Number(own[`todo-${g}`] ?? 0))
        ok(['brief-more', 'empty-my-work', 'empty-quotes', 'empty-questionnaire', 'empty-files', 'quotes', 'contracts', 'tasks', 'files'].every((k) => own[k] === 'true' || own[k] === 'false'), `${name}: its list tabs, empty cards and brief are seeded`, own)
        ok(own['empty-my-work'] === String(open.length === 0) && seeded.join(',') === ['overdue', 'today', 'week', 'later'].map((g) => groups[g]).join(','), `${name}: its open to-dos by group — ${seeded.join(' · ')}`, { seeded, groups })
        const quotes = Number(one(`select count(*) from quotes where lead_id = '${id}' and deleted_at is null and archived_at is null and kind = 'quote'`))
        ok(own.quotes === String(quotes === 0) && own['empty-quotes'] === String(quotes === 0), `${name}: Quotes ${quotes ? 'holds' : 'has none'} — as seeded`)
      }
    })

    await step('R2-1 · a client-side visit’s loader still draws the lead’s own shape (Kelvin Goh: one brief card, its to-dos)', async () => {
      const { c, p } = await ctx({ reducedMotion: 'reduce' })
      await go(p, '/leads?scope=all&q=Kelvin')
      const cdp = await c.newCDPSession(p)
      await cdp.send('Network.enable')
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 24 * 1024, uploadThroughput: 1024 * 1024 })
      await p.locator('[role="table"][aria-label="Leads"] [role="row"][data-kb-row]').first().locator('[data-kb-open], button').first().click()
      const loader = await until(() => p.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0
        const root = [...document.querySelectorAll('[role="status"][aria-label="Loading lead"]')].find(vis)
        if (!root) return null
        const card = root.querySelector('[data-card="my-work"]')
        return { more: [...root.querySelectorAll('[class*="ai-brief-module__"][class*="__toggleRow"]')].filter(vis).length, rows: card ? [...card.querySelectorAll('[class*="my-work-card-module__"][class*="__row"]')].filter(vis).length : null, empty: card ? !!card.querySelector('[class*="card-module__"][class*="__empty"]') : null, groups: card ? [...card.querySelectorAll('[class*="my-work-card-module__"][class*="__groupLabel"]')].filter(vis).length : null }
      }), (v) => v !== null, 15000)
      await shot(p, 'r2-1-soft-loader')
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
      const met = /Met already/.test(await until(() => p.locator('[aria-label="Maison AI brief"]').innerText().catch(() => ''), (t) => !!t, 15000))
      const open = Number(one(`select count(*) from lead_tasks where lead_id = '${KELVIN}' and done = 0`))
      ok(loader !== null, 'the loader streamed on the client-side visit', loader)
      ok(loader && loader.more === (met ? 0 : 1), `the loader’s brief: ${met ? 'one card, no Show more' : 'a stack, its Show more'} (the seed, read by the lead’s layout)`, loader)
      /* (the sales demo 2026-12-01, a deliberate change) Kelvin's one open to-do is due later, so its group rests folded: the loader draws that group's label and no rows (the shape the page has), not rows */
      ok(loader && (open === 0 ? loader.empty === true : (loader.rows !== null && loader.rows > 0) || (loader.groups !== null && loader.groups > 0)), `the loader’s Open to-dos: ${open === 0 ? 'its empty line' : 'its rows, or its folded group'}`, { loader, open })
      await c.close()
    })

    await step('R2-2 · a Hangout’s "See them in Leads" lands on that Hangout’s leads', async () => {
      const { c, p } = await ctx()
      for (const [label, ev] of [['Marina Bay', MARINA], ['Suntec', SUNTEC]]) {
        const booked = Number(one(`select count(distinct lead_id) from hangout_registrations where event_id = '${ev}'`))
        await go(p, `/qanvast-ops/hangouts/${ev}?view=results`)
        const line = (await p.getByTestId('hangout-leads-line').innerText().catch(() => '')).replace(/\s+/g, ' ')
        const said = Number(/^(\d+) (?:people|person)/.exec(line)?.[1] ?? NaN)
        ok(said === booked, `${label}: the line says ${said} booked`, line)
        await p.getByTestId('hangout-leads-line').getByRole('link').click(); await settle(p, 1500)
        const rows = await listRows(p)
        ok(rows === said, `${label}: the listing shows the ${said} (was every Hangout lead)`, { rows, url: p.url().replace(BASE, '') })
        if (label === 'Marina Bay') {
          await shot(p, 'r2-2-marina-leads')
          const dot = await p.evaluate(() => !!document.querySelector('[data-applied], [class*="applied-dot"]'))
          ok(/hangout=/.test(p.url()) && dot, 'the address keeps the Hangout; the pill’s dot says the list is narrowed', { url: p.url().replace(BASE, ''), dot })
          await p.getByRole('button', { name: /All leads · \d+/ }).first().click(); await p.waitForTimeout(400)
          await p.getByRole('menuitemradio', { name: /All leads/ }).or(p.getByRole('menuitem', { name: /All leads/ })).first().click(); await settle(p, 900)
          const all = await listRows(p)
          ok(all === ALL_LEADS() && !/hangout=/.test(p.url()), `All leads from the pill lets it go: ${all} rows`, { all, want: ALL_LEADS(), url: p.url().replace(BASE, '') })
        }
      }
      await c.close()
    })

    await step('R2-3 · Since, under Just me: "Open the n in Leads" lands on the n', async () => {
      /* two more of the leads added since Dane's mark are his, for the run: three of his among the four */
      const stamp = Date.now()
      /* (round 6 2026-11-22, the base's day) a restore moves Dane's Friday mark with the day, so on some days Chloe came in before it and only
         Rahul is new to him: for this step his mark sits just before the earlier of the two (put back with every member's marks below) */
      const firstIn = Number(one(`select min(created_at) from leads where id in ('${RAHUL}', '${CHLOE}')`))
      sql(`update members set dashboard_seen_at = min(coalesce(dashboard_seen_at, ${firstIn - 60}), ${firstIn - 60}), dashboard_since_at = min(coalesce(dashboard_since_at, ${firstIn - 60}), ${firstIn - 60}) where id = 'dane'`)
      sql(`insert into lead_assignees (id, lead_id, member_id, assigned_at, assigned_by) values ('fx2-a1', '${RAHUL}', 'dane', ${stamp}, 'dane'), ('fx2-a2', '${CHLOE}', 'dane', ${stamp}, 'dane')`)
      try {
        const { c, p } = await ctx()
        await go(p, '/dashboard?scope=mine', 2000)
        await p.getByTestId('since-link').click(); await p.waitForTimeout(500)
        const leadsChip = p.getByTestId('since-leads').first()
        const n = Number(await leadsChip.getAttribute('data-count').catch(() => 'NaN'))
        const all = leadsChip.getByTestId('since-all')
        const allWords = await all.innerText().catch(() => '')
        ok(n >= 2 && /Open the \d+ in Leads/.test(allWords), `Just me: ${n} new leads — "${allWords.trim()}"`)
        await all.locator('[role="menuitem"]').first().click().catch(() => all.click())
        await settle(p, 1500)
        const rows = await listRows(p)
        ok(rows === n, `the listing shows the ${n} (was everyone’s)`, { rows, url: p.url().replace(BASE, '') })
        await shot(p, 'r2-3-since-mine')
        await c.close()
      } finally {
        sql(`delete from lead_assignees where id in ('fx2-a1', 'fx2-a2')`)
        for (const line of marks0) { const [id, seen, since] = line.split('|'); sql(`update members set dashboard_seen_at = ${seen}, dashboard_since_at = ${since} where id = '${id}'`) }
      }
    })

    await step('R2-4 · First response › By member lands on all of that member’s leads', async () => {
      const { c, p } = await ctx()
      await go(p, '/dashboard', 2000)
      const tile = p.getByTestId('figure-response')
      await tile.hover(); await p.waitForTimeout(900)
      let menu = p.getByTestId('breakdown-response')
      if (!(await menu.isVisible().catch(() => false))) { await tile.locator('a, button').first().focus(); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(600) }
      menu = p.getByTestId('breakdown-response')
      const names = (await menu.locator('[role="menuitem"]').allInnerTexts()).map((t) => t.split('\n')[0].trim())
      const members = Object.fromEntries(sql(`select name || '|' || id from members`).split('\n').map((l) => l.split('|')))
      const pick = names.find((nm) => members[nm] && Number(one(`select count(*) from lead_assignees a join leads l on l.id = a.lead_id where a.member_id = '${members[nm]}' and l.deleted_at is null and l.direct = 0 and l.stage in ('Won', 'Lost', 'On Hold')`)) > 0)
      ok(!!pick, `a member with closed leads is in the breakdown (${pick ?? 'none'})`, names)
      if (pick) {
        const total = Number(one(`select count(*) from lead_assignees a join leads l on l.id = a.lead_id where a.member_id = '${members[pick]}' and l.deleted_at is null and l.direct = 0`))
        await menu.locator('[role="menuitem"]', { hasText: pick }).first().click(); await settle(p, 1500)
        const rows = await listRows(p)
        ok(rows === total && /scope=all/.test(p.url()), `${pick}: all ${total} of their leads (was the open ones only)`, { rows, total, url: p.url().replace(BASE, '') })
      }
      await c.close()
    })

    await step('R2-5 · Tools › Quotes on a touch tablet held upright: no title sliver beside a mark', async () => {
      for (const [w, h] of [[768, 1024], [820, 1180], [1024, 768]]) {
        const { c, p } = await ctx({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        await go(p, '/quotes?scope=all', 1500)
        const rows = await p.evaluate(() => [...document.querySelectorAll('[role="table"][aria-label="Quotes"] [role="row"][data-kb-row]')].map((row) => {
          const t = row.querySelector('[data-testid="quote-row-title"]'), sub = t?.parentElement, mark = row.querySelector('[data-testid="validity-passed"], [data-testid="link-closed"], [data-testid="to-countersign"]')
          const shown = t && t.getClientRects().length > 0
          /* (round 6 2026-11-22, a deliberate change) held upright the mark sits under the status in its own cell (REG-5950): whole inside the cell it is in */
          const home = mark ? mark.closest('[data-col]') : null
          return { title: shown ? Math.round(t.getBoundingClientRect().width) : 0, shown, marked: !!mark, markWhole: mark ? mark.getBoundingClientRect().right <= (home?.getAttribute('data-col') === 'title' ? sub : home).getBoundingClientRect().right + 0.5 && mark.scrollWidth <= mark.clientWidth + 1 : true }
        }))
        const marked = rows.filter((r) => r.marked), plain = rows.filter((r) => !r.marked)
        ok(marked.length > 0 && marked.every((r) => !r.shown || r.title >= 40), `${w}: a marked row’s title reads or steps out — never a sliver`, marked.map((r) => (r.shown ? r.title : 'out')))
        ok(marked.every((r) => r.markWhole), `${w}: the mark reads whole`)
        ok(plain.every((r) => r.shown && r.title >= 40), `${w}: a row with no mark keeps its title`, plain.map((r) => r.title))
        if (w === 1024) ok(rows.every((r) => r.shown), '1024 held sideways: every title reads, as before')
        await shot(p, `r2-5-quotes-${w}`)
        await c.close()
      }
    })

    await step('R2-6 · no open lead: the listing opens on All leads, never "No results found"', async () => {
      const open = sql(`select id || '|' || stage from leads where deleted_at is null and stage not in ('Won', 'Lost', 'On Hold')`).split('\n').filter(Boolean)
      try {
        sql(`update leads set stage = 'Lost' where deleted_at is null and stage not in ('Won', 'Lost', 'On Hold')`)
        for (const [w, h, touch] of [[1440, 1024, false], [390, 844, true]]) {
          const { c, p } = await ctx({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch })
          await go(p, '/leads', 1500)
          const words = await pill(p)
          const empty = await p.getByText('No results found').count()
          ok(/^All leads · \d+/.test(words) && empty === 0, `${w}: the pill reads "${words}", no "No results found"`, { words, empty })
          if (w === 1440) {
            ok((await listRows(p)) === ALL_LEADS(), `1440: every lead listed (${ALL_LEADS()})`)
            await shot(p, 'r2-6-no-open-leads')
          }
          await c.close()
        }
      } finally {
        for (const line of open) { const [id, stage] = line.split('|'); sql(`update leads set stage = '${stage.replace(/'/g, "''")}' where id = '${id}'`) }
      }
    })

    await step('R2-7 · Tools › Quotes and Contracts: the open button and the tick box say which', async () => {
      const { c, p } = await ctx()
      await go(p, '/quotes?scope=all', 1500)
      const q = await p.evaluate(() => [...document.querySelectorAll('[role="table"][aria-label="Quotes"] [role="row"][data-kb-row]')].map((row) => ({
        /* (the studio knobs 2026-11-27, a deliberate change) call 13: the row's open press is its title again (`quote-row-title`); its spoken name still says which */
        id: row.getAttribute('data-kb-id'), name: row.querySelector('[data-testid="quote-row-title"]')?.getAttribute('aria-label') ?? row.querySelector('[data-testid="quote-row-title"]')?.textContent ?? '',
        box: row.querySelector('[data-col="sel"] input')?.getAttribute('aria-label') ?? '' })))
      const facts = Object.fromEntries(sql(`select id || '|' || title || '|' || number from quotes`).split('\n').map((l) => { const [id, title, number] = l.split('|'); return [id, { title, number }] }))
      ok(q.length > 0 && q.every((r) => facts[r.id] && r.name.includes(facts[r.id].title) && r.name.includes(facts[r.id].number)), 'each quote row’s open button names the quote, its title and number', q.slice(0, 2).map((r) => r.name))
      ok(new Set(q.map((r) => r.box)).size === q.length, 'every tick box names a different quote', q.slice(0, 3).map((r) => r.box))
      await go(p, '/contracts?scope=all', 1500)
      const k = await p.evaluate(() => [...document.querySelectorAll('[role="table"][aria-label="Contracts"] [role="row"][data-kb-row]')].map((row) => ({ id: row.getAttribute('data-kb-id'), name: row.querySelector('[data-testid="contract-row-title"]')?.getAttribute('aria-label') ?? row.querySelector('[data-testid="contract-row-title"]')?.textContent ?? '' })))   // (the studio knobs 2026-11-27, a deliberate change) call 13: the open press is the title (`contract-row-title`)
      const ct = Object.fromEntries(sql(`select id || '|' || title from contracts`).split('\n').map((l) => { const [id, title] = l.split('|'); return [id, title] }))
      ok(k.length > 0 && k.every((r) => ct[r.id] && r.name.includes(ct[r.id])), 'each contract row’s open button names the contract', k.slice(0, 2).map((r) => r.name))
      await c.close()
    })

    await step('R2-8 · a project’s Overview ghost draws the Open to-dos card as the page does', async () => {
      for (const [label, pid] of [['P-2025-001 (completed, nothing open)', P_DONE], ['P-2026-001 (running, one open)', P_RUN]]) {
        const leadId = one(`select lead_id from projects where id = '${pid}'`)
        const open = Number(one(`select count(*) from lead_tasks where lead_id = '${leadId}' and done = 0`))
        const { c, p } = await ctx()
        await go(p, `/projects/${pid}`, 1800)
        const page = await p.evaluate(() => { const card = document.querySelector('#om-main [data-card="my-work"]'); return card ? { rows: card.querySelectorAll('[data-testid="my-work-row"], [class*="my-work-card-module__"][class*="__row"]').length } : null })
        const mem = await p.evaluate((id) => ({ myWork: localStorage.getItem(`om.shape.project.${id}.myWork`), todo: ['overdue', 'today', 'week', 'later'].map((g) => localStorage.getItem(`om.shape.project.${id}.todo-${g}`)) }), pid)
        await c.close()
        /* the reveal — the page's PageReveal ghost, held (its first paint faked days away) */
        const B = await b.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
        await B.addInitScript(() => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) })
        const r = await B.newPage(); await r.goto(`${BASE}/projects/${pid}`, { waitUntil: 'load' }).catch(() => {}); await r.waitForTimeout(1800)
        const ghost = await r.evaluate(() => {
          const vis = (e) => e.getClientRects().length > 0
          const root = [...document.querySelectorAll('[class*="page-reveal-module__"][class*="__ghost"]')].find(vis)
          if (!root) return { found: false }
          const card = [...root.querySelectorAll('[data-card="my-work"]')].find(vis)
          return { found: true, card: !!card, rows: card ? [...card.querySelectorAll('[class*="my-work-card-module__"][class*="__row"]')].filter(vis).length : 0 }
        })
        await shot(r, `r2-8-${pid === P_DONE ? 'completed' : 'running'}-reveal`)
        await B.close()
        ok(ghost.found && ghost.card === !!page, `${label}: the reveal ${page ? 'draws' : 'draws no'} Open to-dos card, as the page`, { ghost, page })
        if (page) ok(ghost.rows === Math.min(open, page.rows || open), `${label}: its ${open} row(s), not three`, { ghost, page, open })
        ok(mem.myWork === (page ? '1' : '0') && (open === 0 || mem.todo.some((v) => Number(v) > 0)), `${label}: the loader remembers it (${mem.myWork === '1' ? 'the card' : 'no card'})`, mem)
      }
    })

    await step('F-1 · a two-grade quote’s Total reads both names whole', async () => {
      for (const [w, h, touch] of [[1440, 1024, false], [1024, 768, true], [768, 1024, true]]) {
        const { c, p } = await ctx({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch })
        await go(p, '/quotes?scope=all', 1500)
        const names = await p.evaluate(() => [...document.querySelectorAll('[data-testid="quote-grade-figures"] [class*="figName"]')].map((n) => ({ t: n.textContent, cut: n.scrollWidth > n.clientWidth + 0.5 })))
        const edges = await p.evaluate(() => [...document.querySelectorAll('[data-testid="quote-grade-figures"]')].map((f) => { const r = [...f.children].map((x) => Math.round(x.getBoundingClientRect().right)); const cell = f.closest('[role="cell"]').getBoundingClientRect().right; return { same: new Set(r).size === 1, inCell: Math.max(...r) <= cell + 0.5 } }))
        ok(names.length >= 2 && names.every((n) => !n.cut), `${w}: ${names.map((n) => n.t).join(' · ')} read whole`, names)
        ok(edges.every((e) => e.same && e.inCell), `${w}: both figures end on one edge, inside the cell`, edges)
        if (w === 1440) await p.locator('[data-testid="quote-grade-figures"]').first().screenshot({ path: path.join(dir, 'f1-grades-1440.png') }).catch(() => {})
        await c.close()
      }
    })

    await step('nothing broke: no page error', async () => { ok(errors.length === 0, 'no page errors', errors.slice(0, 3)) })
  } finally {
    sql(`delete from lead_assignees where id in ('fx2-a1', 'fx2-a2')`)
    sql(`update quotes set valid_until = ${valid0 === '' ? 'null' : Number(valid0)} where id = '${EXPIRING}'`)
    for (const line of marks0) { const [id, seen, since] = line.split('|'); sql(`update members set dashboard_seen_at = ${seen}, dashboard_since_at = ${since} where id = '${id}'`) }
    sql(`update members set is_you = (id = '${you0}')`)
    const after = { assignees: Number(one(`select count(*) from lead_assignees`)), stages: sql(`select stage, count(*) from leads group by stage order by stage`), logs: Number(one(`select count(*) from stage_logs`)) }
    ok(after.assignees === assignees0 && after.stages === stages0 && after.logs === logs0, 'the scratch DB is as found (assignees · stages · stage logs · marks)', { after, before: { assignees: assignees0, stages: stages0, logs: logs0 } })
    await b.close()
  }
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
