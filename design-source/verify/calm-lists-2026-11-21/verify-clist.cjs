// The calm lists (2026-11-21) — Vicky: "go with your recommendations and build them and make sure nothing breaks" (the Urban Home report's tab
// "6 · Quotes" and the calm round's held list). Five pieces, one block each:
//  1 · Tools › Quotes, the client first   the row's heading is the client's name (the press that opens the quote), the line under it "Whole-home
//                                         renovation · OM-10009 · Shared" (then "Expired …"); the first head names the quote; the Client column
//                                         rests off by default, still in Column settings (shown, its link opens the lead); a lead's tab keeps its title;
//                                         the row's ⋮ says "Open {first}’s lead" (desk, touch tablet, a phone card) — the lead one press away, as before
//  2 · the Contracts lists, calm          the status chevron and the sort arrows wait for the pointer (its hover, KEYBOARD focus, a picker open);
//                                         the client's link and the Signed copy's file name in ink; this year's days without the year (a touch tablet
//                                         too); Tools › Contracts names each row by its client
//  3 · the table core, keyboard only      a ⋮ pressed with the mouse and closed again no longer stays lit once the pointer goes (Tools › Quotes,
//                                         Tools › Contracts, Projects); a Tab still shows it; a finger keeps it at rest
//  4 · a touch tablet's dates             the Leads listing's Last contact and Created as the desk says them ("Wed 28 Oct · 10:45 AM", "Mon 16 Nov"),
//                                         whole at 1024 held sideways and 768 upright; the Quotes table's "Expired 24 Oct" whole at 1024 held sideways
//  5 · the lead Overview's ghost          its brief's Show more and its Open to-dos rows are the lead's own — the cold loader (the server's seed), the
//                                         reveal and the page draw the same; the page remembers them per lead
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every value it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-clist.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-clist.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 600) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const away = async (page) => { await page.mouse.move(720, 12); await page.evaluate(() => document.activeElement?.blur?.()); await page.waitForTimeout(450) }
const pointerAway = async (p) => { await p.mouse.move(720, 12); await p.waitForTimeout(450) }   // the pointer only — the focus stays where the press left it
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const youAre = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end`)
const norm = (s) => s.replace(/\s+/g, ' ').trim()
const token = (p, name) => p.evaluate((n) => { const e = document.createElement('span'); e.style.color = `var(${n})`; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c }, name)
/* an element's effective opacity, its ancestors' too */
const effOf = (loc) => loc.evaluate((el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return Math.round(o * 100) / 100 })
/* keyboard modality onto an element: focus it, then Shift+Tab and Tab back (a key press, so `:focus-visible` and react-aria's data-focus-visible say yes) */
const keyOnto = async (p, loc) => { await loc.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(400) }

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const Y = new Date().getFullYear()
const full = (d) => `${d.getDate()} ${MON[d.getMonth()]} ’${String(d.getFullYear()).slice(2)}`
const near = (d) => (d.getFullYear() === Y ? `${d.getDate()} ${MON[d.getMonth()]}` : full(d))
const PAST_WHEN = /^(Today|Yesterday|(Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{1,2} [A-Z][a-z]{2}|\d{1,2} [A-Z][a-z]{2} ’\d\d) · \d{1,2}:\d\d [AP]M$/
const PAST_DAY = /^((Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{1,2} [A-Z][a-z]{2}|\d{1,2} [A-Z][a-z]{2} ’\d\d)$/

const QTABLE = '[role="table"][aria-label="Quotes"]', CTABLE = '[role="table"][aria-label="Contracts"]', LTABLE = '[role="table"][aria-label="Leads"]'
const LEADS = { kelvin: '3c1b7221-d4ed-4d1c-aba8-d2549e58f9ff', olivia: '2bc08444-0409-47c3-9675-0750977c5838', kevin: '1f12cbd1-b09b-47f4-89e4-454a1a5e333b', farah: 'c9691890-3132-4902-9c2a-d251f6bfda9a', vivien: 'bb054aa5-7284-492e-b232-607bd4cfb0f6', aisha: '9c661403-0dad-4c85-bd33-6af68865ea8a', cheryl: '9b9eb718-4be6-4cf2-9ab6-017bba61f57a' }
/* the Open to-dos card's groups by the card's own rule (lib/leads/task-groups.ts dueBucketOf), on this machine's clock */
const sod = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
const bucketOf = (dueSec, now) => {
  if (!dueSec) return 'later'
  const d = new Date(Number(dueSec) * 1000), t = sod(new Date(now))
  if (sod(d) < t) return 'overdue'
  if (sod(d) === t) return 'today'
  return Math.round((sod(d) - t) / 86400000) <= 7 ? 'week' : 'later'
}

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const you0 = sql(`select id from members where is_you = 1`).split('\n')[0] || 'dane'
  const seen0 = sql(`select id || '|' || coalesce(seen_at, 'null') from leads`).split('\n').filter(Boolean)
  const counts = () => ({ quotes: sql(`select group_concat(status || ':' || coalesce(due_at, '-') || ':' || coalesce(deleted_at, '-')) from (select * from quotes order by id)`), contracts: sql(`select group_concat(status || ':' || coalesce(deleted_at, '-')) from (select * from contracts order by id)`), tasks: sql(`select count(*) from lead_tasks`), logs: sql(`select count(*) from stage_logs`), notes: sql(`select count(*) from lead_notes`) })
  const counts0 = counts()
  const NOTE = 'clist-probe-contact'
  /* (the sales demo 2026-12-01, a deliberate change) no quote in the new base is past its Valid until (the sent ones are dated ahead on purpose). The rule
     ("Expired 24 Oct" whole, in the desk's words) needs one, so the probe dates OM-10008's a while back in its own copy and puts it back in `finally`. */
  const EXPIRING = sql(`select id from quotes where number = 'OM-10008' and kind = 'quote'`), valid0 = sql(`select coalesce(valid_until, '') from quotes where id = '${EXPIRING}'`)
  sql(`update quotes set valid_until = strftime('%s','now') - 20 * 86400 where id = '${EXPIRING}'`)
  try {
    youAre('dane')
    const D = await b.newContext({ viewport: { width: 1440, height: 1024 } })
    await D.addInitScript(() => { try { if (!sessionStorage.getItem('clist.cleared')) { localStorage.clear(); sessionStorage.setItem('clist.cleared', '1') } } catch {} })
    const d = await D.newPage(); d.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
    await go(d, '/quotes'); await away(d)
    const INK = await token(d, '--om-color-on-surface-default'), PURPLE = await token(d, '--om-color-primary-default')

    /* ─────────────────────────────── 1 · Tools › Quotes, the client first ─────────────────────────────── */
    await step('1 · Tools › Quotes at 1440: the title heads each row, the client beside it (the studio knobs 2026-11-27, a deliberate change)', async () => {
      const head = norm(await d.locator(`${QTABLE} [role="columnheader"][data-col="title"]`).innerText()).replace(/unfold_more|arrow_\w+/g, '').trim()
      /* (the studio knobs 2026-11-27, a deliberate change) call 13: Apps › Quotes draws the handoff's row for every studio — the title heads the row (the open press,
         `quote-row-title`), the Client column stands beside it at rest (`quote-row-client` is its cell) and the line under the title starts with the
         number; the first head is the handoff's "Title" */
      ok(/^Title$/i.test(head), `the first head is the handoff's ("${head}")`, head)
      ok(await d.locator(`${QTABLE} [role="columnheader"][data-col="client"]`).count() === 1, 'the Client column shows at rest')
      const rows = await d.locator(`${QTABLE} [role="row"][data-kb-id]`).evaluateAll((rs) => rs.map((r) => ({
        id: r.getAttribute('data-kb-id'),
        head: r.querySelector('[data-testid="quote-row-client"]')?.textContent.trim() ?? null,
        kbOpen: r.querySelector('[data-kb-open]')?.getAttribute('data-testid') ?? null,
        title: r.querySelector('[data-testid="quote-row-title"]')?.textContent.trim() ?? null,
        sub: (r.querySelector('[class*="__sub"]')?.innerText ?? '').replace(/\s+/g, ' ').trim(),
        cut: [...r.querySelectorAll('[class*="__sub"] > span, [data-testid="validity-passed"]')].filter((e) => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
      })))
      ok(rows.length >= 5, `${rows.length} quotes listed`)
      let named = 0, lines = 0
      for (const r of rows) {
        const [title, number, vis, lead, valid] = sql(`select q.title || '|' || q.number || '|' || q.visibility || '|' || l.name || '|' || coalesce(q.valid_until, '') from quotes q join leads l on l.id = q.lead_id where q.id = '${r.id}'`).split('|')
        if (r.head === lead && r.kbOpen === 'quote-row-title' && r.title === title) named++   // (the studio knobs 2026-11-27, a deliberate change)
        if (r.sub.startsWith(`${number} · ${vis}`)) lines++   // (the studio knobs 2026-11-27, a deliberate change)
        if (/Expired/.test(r.sub) && valid) ok(r.sub.endsWith(`Expired ${near(new Date(Number(valid) * 1000))}`), `${number}: "… · Expired ${near(new Date(Number(valid) * 1000))}" ends its line`, r.sub)
      }
      ok(named === rows.length, `every row's heading is its title, the row's open press, its client in the Client cell (${named}/${rows.length})`)   // (the studio knobs 2026-11-27, a deliberate change)
      ok(lines === rows.length, `every row's second line reads number · Shared / Private (${lines}/${rows.length})`, rows.find((r) => !r.sub.includes(' · '))?.sub)   // (the studio knobs 2026-11-27, a deliberate change)
      ok(rows.every((r) => r.cut.length === 0), 'nothing on the line is cut at 1440 — the title, the number, Shared / Private, Expired', rows.filter((r) => r.cut.length).map((r) => r.cut))
      ok(!(await sideways(d)), 'no sideways scroll on the page at 1440')
      await shot(d, '1-1440-tools-quotes')
      // the heading's press opens the quote
      const first = rows[0]
      await d.locator(`${QTABLE} [role="row"][data-kb-id="${first.id}"] [data-testid="quote-row-title"]`).click(); await settle(d, 1500)   // (the studio knobs 2026-11-27, a deliberate change)
      ok(new URL(d.url()).pathname === `/quotes/${first.id}`, `the title opens the quote (${new URL(d.url()).pathname})`)
    })

    /* (the studio knobs 2026-11-27, a deliberate change) call 13: the Client column is on by default again; a member who switches it off keeps that */
    await step('1 · the Client column: on by default, its link opens the lead; switched off in Column settings it stays off', async () => {
      await go(d, '/quotes'); await away(d)
      await d.getByRole('button', { name: 'Column settings' }).first().click(); await settle(d, 500)
      const sw = d.getByRole('switch', { name: 'Show Client column' })
      ok(await sw.count() === 1 && await sw.isChecked(), 'Column settings lists Client, switched on')
      await d.keyboard.press('Escape'); await settle(d, 500)
      const link = d.locator(`${QTABLE} [role="row"][data-kb-id] [data-col="client"] a`).first()
      ok(await link.count() === 1, 'the Client column stands at rest')
      const href = await link.getAttribute('href').catch(() => '')
      ok(/^\/leads\/[^/]+\/quotes/.test(href ?? ''), `…its name links to the lead's Quotes tab (${href})`)
      ok(await link.evaluate((e) => getComputedStyle(e).color) !== PURPLE, '…in ink at a desk (the calm Quotes list)')
      await d.getByRole('button', { name: 'Column settings' }).first().click(); await settle(d, 500)
      await sw.locator('xpath=ancestor::label[1]').click().catch(async () => sw.click({ force: true })); await settle(d, 500)
      await d.keyboard.press('Escape'); await settle(d, 500)
      ok(await d.evaluate(() => (localStorage.getItem('om.columns.studio-quotes') ?? '').includes('"client","visible":false')), 'switched off, the saved layout rests it')
      await go(d, '/quotes'); await away(d)
      ok(await d.locator(`${QTABLE} [role="columnheader"][data-col="client"]`).count() === 0, '…after a reload too (a member\'s own layout wins)')
      await d.evaluate(() => localStorage.removeItem('om.columns.studio-quotes'))
      await go(d, '/quotes'); await away(d)
      ok(await d.locator(`${QTABLE} [role="columnheader"][data-col="client"]`).count() === 1, 'the default again: on')
    })

    await step("1 · a lead's Quotes tab keeps its title as the heading", async () => {
      await go(d, `/leads/${LEADS.vivien}/quotes`); await away(d)
      ok(await d.locator(`${QTABLE} [data-testid="quote-row-client"]`).count() === 0 && await d.locator(`${QTABLE} [data-testid="quote-row-title"]`).count() === 0, 'no client heading, no leading title on the tab')
      const t = norm(await d.locator(`${QTABLE} [role="row"][data-kb-id] [data-kb-open]`).first().innerText())
      ok(t === sql(`select title from quotes where lead_id = '${LEADS.vivien}' and kind = 'quote' and deleted_at is null limit 1`), `the heading is the quote's title ("${t}")`)
      const head = norm(await d.locator(`${QTABLE} [role="columnheader"][data-col="title"]`).innerText()).replace(/unfold_more|arrow_\w+/g, '').trim()
      ok(/^Title$/i.test(head), `the tab's first head still reads Title ("${head}")`)
    })

    /* ─────────────────────────────── 2 · the Contracts lists, calm ─────────────────────────────── */
    await step('2 · Tools › Contracts at 1440: the title heads each row; the Client column at rest (the studio knobs 2026-11-27, a deliberate change)', async () => {
      await go(d, '/contracts'); await away(d)
      const head = norm(await d.locator(`${CTABLE} [role="columnheader"][data-col="title"]`).innerText()).replace(/unfold_more|arrow_\w+/g, '').trim()
      /* (the studio knobs 2026-11-27, a deliberate change) call 13: Apps › Contracts draws the handoff's row for every studio — the title heads the row
         (`contract-row-title`, the open press) with "for OM-…" beside it, the Client column stands at rest (`contract-row-client` is its cell) */
      ok(/^Title$/i.test(head), `the first head is the handoff's ("${head}")`)
      ok(await d.locator(`${CTABLE} [role="columnheader"][data-col="lead"]`).count() === 1, 'the Client column shows at rest')
      /* (the consistency round 2026-11-25, a deliberate change) REG-6345: Apps › Contracts takes its twin's selection column (a lead's tab keeps REG-177's
         table) — its tick boxes wait for the pointer, as Quotes' */
      await d.mouse.move(720, 8); await d.waitForTimeout(400)
      ok(await d.locator(`${CTABLE} [role="columnheader"][data-col="sel"]`).count() === 1 && await d.locator(`${CTABLE} [role="row"][data-kb-row] [data-col="sel"] [class*="selBox"]`).first().evaluate((e) => getComputedStyle(e).opacity) === '0', 'Apps › Contracts: the selection column, its boxes resting at a desk')
      const rows = await d.locator(`${CTABLE} [role="row"][data-kb-id]`).evaluateAll((rs) => rs.map((r) => ({
        id: r.getAttribute('data-kb-id'), head: r.querySelector('[data-testid="contract-row-client"]')?.textContent.trim() ?? null,
        title: r.querySelector('[data-testid="contract-row-title"]')?.textContent.trim() ?? null, forQ: r.querySelector('[data-testid="contract-for-quote"]')?.textContent.trim() ?? null,
        cut: [...r.querySelectorAll('[data-testid="contract-row-title"], [data-testid="contract-for-quote"], [data-testid="contract-row-client"]')].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
        dates: [...r.querySelectorAll('[data-testid="contract-date"]')].map((e) => e.textContent.trim()),
      })))
      let named = 0
      for (const r of rows) {
        const [title, lead, num] = sql(`select c.title || '|' || l.name || '|' || coalesce(q.number, '') from contracts c join leads l on l.id = c.lead_id left join quotes q on q.id = c.from_quote_id where c.id = '${r.id}'`).split('|')
        if (r.head === lead && r.title === title && (num ? r.forQ === `for ${num}` : true)) named++
      }
      ok(rows.length >= 4 && named === rows.length, `every row's heading is its title with "for OM-…", its client in the Client cell (${named}/${rows.length})`, rows.slice(0, 2))   // (the studio knobs 2026-11-27, a deliberate change)
      ok(rows.every((r) => r.cut === 0), 'nothing in the title cell is cut at 1440')
      const c0 = rows[0]
      const created = new Date(Number(sql(`select created_at from contracts where id = '${c0.id}'`)) * 1000)
      ok(c0.dates[0] === near(created), `Created reads "${near(created)}" — this year's day without its year (${c0.dates[0]})`)
      ok(rows.every((r) => r.dates.every((x) => /^\d{1,2} [A-Z][a-z]{2}( ’\d\d)?$/.test(x))), 'every date in the day-month words', rows.map((r) => r.dates.join(',')).slice(0, 3))
      await shot(d, '2-1440-tools-contracts')
      await d.locator(`${CTABLE} [role="row"][data-kb-id="${c0.id}"] [data-testid="contract-row-title"]`).click(); await settle(d, 1500)   // (the studio knobs 2026-11-27, a deliberate change)
      ok(new URL(d.url()).pathname === `/contracts/${c0.id}`, `the title opens the contract (${new URL(d.url()).pathname})`)
      await go(d, '/contracts'); await away(d)
      await d.getByRole('button', { name: 'Column settings' }).first().click(); await settle(d, 500)
      const sw = d.getByRole('switch', { name: 'Show Client column' })
      ok(await sw.count() === 1 && await sw.isChecked(), 'Column settings lists Client, switched on')   // (the studio knobs 2026-11-27, a deliberate change)
      await d.keyboard.press('Escape'); await settle(d, 300)
    })

    await step('2 · the chevron, the sort arrows and the client link wait for the pointer (Tools › Contracts)', async () => {
      await d.evaluate(() => localStorage.setItem('om.columns.studio-contracts', JSON.stringify([{ key: 'title', visible: true, pinned: true }, { key: 'lead', visible: true, pinned: false }])))
      await go(d, '/contracts'); await away(d)
      const row = d.locator(`${CTABLE} [role="row"][data-kb-id]`).first()
      const chevs = await d.locator(`${CTABLE} [class*="__statusBtn"] [class*="__chev"]`).evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).opacity)))
      ok(chevs.length > 0 && chevs.every((o) => o === 0), `every status chevron waits at rest (${chevs.length})`)
      const link = row.locator('[data-col="lead"] a')
      ok(await link.evaluate((e) => getComputedStyle(e).color) === INK, 'the client link is ink at rest (not purple)')
      ok(await link.evaluate((e) => getComputedStyle(e).textDecorationLine) === 'none', '…no underline at rest')
      await row.hover(); await d.waitForTimeout(450)
      ok(await effOf(row.locator('[class*="__statusBtn"] [class*="__chev"]')) === 1, 'the row under the pointer shows its chevron')
      ok(await link.evaluate((e) => getComputedStyle(e).textDecorationLine) === 'underline' && await link.evaluate((e) => getComputedStyle(e).color) === INK, '…and underlines its client, in ink')
      await pointerAway(d)
      ok(await effOf(row.locator('[class*="__statusBtn"] [class*="__chev"]')) === 0, 'the pointer gone, it waits again')
      // keyboard focus
      await keyOnto(d, row.locator('[class*="__statusBtn"]')); await pointerAway(d)
      ok(await effOf(row.locator('[class*="__statusBtn"] [class*="__chev"]')) === 1, 'a Tab onto the status shows its chevron')
      await away(d)
      // a mouse press: the status menu open holds it (data-picking); closed, a mouse press leaves the row calm
      await row.locator('[class*="__statusBtn"]').click(); await d.waitForTimeout(400); await d.mouse.move(720, 1000); await d.waitForTimeout(450)
      ok(await row.getAttribute('data-picking') !== null && await effOf(row.locator('[class*="__statusBtn"] [class*="__chev"]')) === 1, 'its menu open (data-picking), the chevron stays while the pointer is away')
      await row.locator('[class*="__statusBtn"]').click(); await d.waitForTimeout(400); await pointerAway(d)
      ok(await row.getAttribute('data-picking') === null && await effOf(row.locator('[class*="__statusBtn"] [class*="__chev"]')) === 0, 'closed by a mouse press, the row is calm again once the pointer goes')
      // sort arrows
      const glyphs = async () => d.locator(`${CTABLE} [role="columnheader"]`).evaluateAll((hs) => hs.map((h) => { const g = h.querySelector('[class*="__sortGlyph"]'); return g ? { col: h.getAttribute('data-col'), o: Number(getComputedStyle(g).opacity), sorted: !!h.querySelector('[data-sorted]') } : null }).filter(Boolean))
      const g0 = await glyphs()
      ok(g0.length >= 3 && g0.every((g) => g.sorted || g.o === 0), `at rest no sort arrow shows on an unsorted head (${g0.length} sortable)`)
      await d.locator(`${CTABLE} [role="row"]`).first().hover(); await d.waitForTimeout(450)
      ok((await glyphs()).every((g) => g.o === 1), 'the head row under the pointer shows every arrow')
      await d.locator(`${CTABLE} [role="columnheader"][data-col="created"] button`).click(); await settle(d, 500); await pointerAway(d)
      const g1 = await glyphs()
      ok(g1.find((g) => g.col === 'created')?.o === 1 && g1.filter((g) => g.col !== 'created').every((g) => g.o === 0), 'the sorted column keeps its arrow; the others wait', g1)
      await d.evaluate(() => localStorage.removeItem('om.columns.studio-contracts'))
    })

    await step("2 · a lead's Contracts tab: its title heads the row, the chevron waits, the days drop this year's year", async () => {
      await go(d, `/leads/${LEADS.aisha}/contracts`); await away(d)
      const row = d.locator(`${CTABLE} [role="row"][data-kb-id]`).first()
      ok(await row.count() === 1, 'the tab lists a contract')
      ok(await d.locator(`${CTABLE} [data-testid="contract-row-client"]`).count() === 0, 'no client heading on the tab')
      const t = norm(await row.locator('[data-kb-open]').innerText())
      ok(t === sql(`select title from contracts where id = '${await row.getAttribute('data-kb-id')}'`), `the heading is the contract's title ("${t}")`)
      ok(await effOf(row.locator('[class*="__statusBtn"] [class*="__chev"]')) === 0, 'the chevron waits at rest')
      const dates = await row.locator('[data-testid="contract-date"]').allInnerTexts()
      ok(dates.length > 0 && dates.every((x) => /^\d{1,2} [A-Z][a-z]{2}( ’\d\d)?$/.test(x.trim())) && dates.some((x) => !x.includes('’')), `this year's days without their year (${dates.join(' · ')})`)
      await shot(d, '2-1440-lead-contracts')
    })

    await step("2 · the Signed copy's file name in ink at a desk, underlined on the row's hover; purple under a finger", async () => {
      await go(d, '/contracts'); await away(d)
      const row = d.locator(`${CTABLE} [role="row"][data-kb-id]`).filter({ has: d.getByTestId('contract-signed-copy-cell') }).first()
      const copy = row.getByTestId('contract-signed-copy-cell')
      ok(await copy.count() === 1, 'a signed contract shows its copy')
      ok(await copy.evaluate((e) => getComputedStyle(e).color) === INK && await copy.evaluate((e) => getComputedStyle(e).textDecorationLine) === 'none', 'its file name is ink at rest, no underline (not purple)')
      await row.hover(); await d.waitForTimeout(400)
      ok(await copy.evaluate((e) => getComputedStyle(e).color) === INK && await copy.evaluate((e) => getComputedStyle(e).textDecorationLine) === 'underline', '…underlined in ink on the row\'s hover')
      await away(d)
      const T = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); const t = await T.newPage()
      await t.addInitScript(() => { try { localStorage.setItem('om.columns.studio-contracts.tablet', JSON.stringify(['title', 'status', 'signedCopy', 'sent'].map((k) => ({ key: k, visible: true, pinned: k === 'title' })))) } catch {} })
      await go(t, '/contracts')
      const tc = t.getByTestId('contract-signed-copy-cell').first()
      ok(await tc.count() === 1 && await tc.evaluate((e) => getComputedStyle(e).color) === PURPLE, 'under a finger it keeps the house text link\'s purple')
      await T.close()
    })

    /* (the coordinator's follow-up 1 — "nothing lost") the lead one press away again: Open {first}’s lead in the row's ⋮ on Tools › Quotes and
       Tools › Contracts, at a desk, on a touch tablet and in a phone card's menu; the client link's own address, back to the list; never on a lead's tab */
    for (const [label, url, table, testId, tab] of [['Tools › Quotes', '/quotes', QTABLE, 'quote-open-lead', 'quotes'], ['Tools › Contracts', '/contracts', CTABLE, 'contract-open-lead', 'contracts']]) {
      await step(`1 · 2 · ${label}: the row's ⋮ opens the client's lead`, async () => {
        await go(d, url); await away(d)
        const row = d.locator(`${table} [role="row"][data-kb-id]`).first()
        const id = await row.getAttribute('data-kb-id')
        const [leadId, name] = sql(url === '/quotes' ? `select l.id || '|' || l.name from quotes q join leads l on l.id = q.lead_id where q.id = '${id}'` : `select l.id || '|' || l.name from contracts c join leads l on l.id = c.lead_id where c.id = '${id}'`).split('|')
        const first = name.split(/\s+/)[0]
        await row.hover(); await row.getByRole('button', { name: /^More actions for/ }).click(); await d.waitForTimeout(400)
        const item = d.getByTestId(testId)
        ok(await item.count() === 1 && norm(await item.innerText()) === `Open ${first}’s lead`, `1440: the ⋮ offers "Open ${first}’s lead"`, await item.innerText().catch(() => ''))
        const rows = await d.locator('[role="menu"] [role="menuitem"]').allInnerTexts()
        ok(rows.length > 2 && norm(rows[0]) === `Open ${first}’s lead`, `…its first row, the quote's own actions after it (${rows.slice(0, 3).map(norm).join(' · ')})`)
        await item.click(); await settle(d, 1500)
        const u = new URL(d.url())
        ok(u.pathname === `/leads/${leadId}/${tab}` && u.searchParams.get('from') === url, `…a press opens the lead's ${tab} tab, back to the list (${u.pathname}${u.search})`)
        // touch tablet
        const T = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); const t = await T.newPage()
        await go(t, url)
        await t.locator(`${table} [role="row"][data-kb-id="${id}"]`).getByRole('button', { name: /^More actions for/ }).click(); await t.waitForTimeout(500)
        const rt = await t.locator('[role="menu"] [role="menuitem"]').allInnerTexts()
        ok(norm(rt[0] ?? '') === 'Open' && norm(rt[1] ?? '') === `Open ${first}’s lead`, `1024 touch: Open, then "Open ${first}’s lead" (${rt.slice(0, 3).map(norm).join(' · ')})`)
        await T.close()
        // a phone card's ⋮ (a sheet)
        const M = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const m = await M.newPage()
        await go(m, url)
        await m.locator(`[role="row"][data-kb-id="${id}"]`).getByRole('button', { name: /^More actions for/ }).click(); await m.waitForTimeout(600)
        const pm = m.getByTestId(testId)
        ok(await pm.count() === 1 && await pm.isVisible() && norm(await pm.innerText()) === `Open ${first}’s lead`, `390: the card's menu offers it too`)
        await M.close()
        // never on a lead's own tab
        await go(d, `/leads/${leadId}/${tab}`); await away(d)
        const own = d.locator(`${table} [role="row"][data-kb-id]`).first()
        if (await own.count()) { await own.hover(); await own.getByRole('button', { name: /^More actions for/ }).click(); await d.waitForTimeout(400) }
        ok(await d.getByTestId(testId).count() === 0, `a lead's ${tab} tab has no such row (the page is the lead)`)
        await d.keyboard.press('Escape')
      })
    }

    /* ─────────────────────────────── 3 · the table core, keyboard only ─────────────────────────────── */
    for (const [label, url, table] of [['Tools › Quotes', '/quotes', QTABLE], ['Tools › Contracts', '/contracts', CTABLE], ['Projects', '/projects', '[role="table"][aria-label="Projects"]']]) {
      await step(`3 · ${label}: a ⋮ pressed with the mouse no longer stays lit; a Tab shows it`, async () => {
        await go(d, url); await away(d)
        const row = d.locator(`${table} [role="row"][data-kb-id]`).first()
        const actions = row.locator('[class*="__actions"]').first()
        const more = actions.getByRole('button', { name: /^More actions for/ })
        ok(await effOf(actions) === 0, 'the row\'s View + ⋮ wait at rest')
        await row.hover(); await d.waitForTimeout(400)
        ok(await effOf(actions) === 1, '…the row under the pointer shows them')
        await more.click(); await d.waitForTimeout(400)
        ok(await actions.getAttribute('data-open') !== null, '…its menu opens (data-open)')
        await more.click(); await d.waitForTimeout(400)
        await pointerAway(d)
        const held = await more.evaluate((e) => document.activeElement === e)
        ok(await effOf(actions) === 0, `closed by a mouse press and the pointer gone, the ⋮ waits again (focus still on it: ${held})`)
        await keyOnto(d, more); await pointerAway(d)
        ok(await effOf(actions) === 1, 'a Tab onto the ⋮ shows the row\'s tools')
        await away(d)
      })
    }

    await step('3 · under a finger the tools stay at rest (1024 held sideways)', async () => {
      const T = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); const t = await T.newPage()
      for (const [url, table] of [['/quotes', QTABLE], ['/contracts', CTABLE]]) {
        await go(t, url)
        const all = await t.locator(`${table} [role="row"][data-kb-id] [class*="__actions"]`).evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).opacity)))
        ok(all.length > 0 && all.every((o) => o === 1), `${url}: every row's ⋮ at rest under a finger (${all.length})`)
        const chev = await t.locator(`${table} [class*="__statusBtn"] [class*="__chev"]`).evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).opacity)))
        ok(chev.every((o) => o === 1), `${url}: every status chevron at rest under a finger`)
      }
      await T.close()
    })

    /* ─────────────────────────────── 4 · a touch tablet's dates ─────────────────────────────── */
    await step('4 · the Leads listing: a touch tablet says Last contact and Created as the desk does, whole', async () => {
      // the widest kind of day and time, on a lead's latest contact: a Wednesday with a two-digit day, 10:45 AM — the latest one at least eight days ago
      // (so never "Today" / "Yesterday"), written as a contact note on Cheryl Lim and taken away after
      /* (Vicky's fixes 2026-11-26, a deliberate change — one clock) 10:45 AM on the Wednesday in Singapore: `wed` is a Date whose fields are that wall */
      const sgNow = new Date(Date.now() + 8 * 3_600_000)
      let wd = Date.UTC(sgNow.getUTCFullYear(), sgNow.getUTCMonth(), sgNow.getUTCDate() - 8, 10, 45)
      while (new Date(wd).getUTCDay() !== 3 || new Date(wd).getUTCDate() < 10) wd -= 86_400_000
      const wed = new Date(new Date(wd).getUTCFullYear(), new Date(wd).getUTCMonth(), new Date(wd).getUTCDate(), 10, 45)
      const sec = Math.floor((wd - 8 * 3_600_000) / 1000)
      /* (the sales demo 2026-12-01, a deliberate change) Cheryl has a later contact now (a call three days ago, repair R208) — the probe moves her contacts
         newer than the Wednesday back a day behind it, in its own copy, so the note below is her latest; they go back in `finally` */
      sql(`drop table if exists clist_bak_notes; create table clist_bak_notes as select id, contacted_at from lead_notes where lead_id = '${LEADS.cheryl}' and kind = 'contact' and contacted_at > ${sec}; update lead_notes set contacted_at = ${sec} - 86400 where id in (select id from clist_bak_notes)`)
      sql(`insert into lead_notes (id, lead_id, kind, title, body, channel, contacted_at, outcome, created_at) values ('${NOTE}', '${LEADS.cheryl}', 'contact', '', '', 'Call', ${sec}, 'Callback requested', ${sec})`)
      const want = `${wed.getFullYear() === Y ? `Wed ${wed.getDate()} ${MON[wed.getMonth()]}` : full(wed)} · 10:45 AM`
      await go(d, '/leads?view=table&scope=all'); await away(d)
      const desk = Object.fromEntries(await d.locator(`${LTABLE} [role="row"][data-kb-id]`).evaluateAll((rs) => rs.map((r) => [r.getAttribute('data-kb-id'), r.querySelector('[data-testid="lead-last-when"]')?.textContent.trim() ?? null])))
      for (const [w, h] of [[1024, 768], [768, 1024]]) {
        const T = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const t = await T.newPage(); t.on('pageerror', (e) => errors.push(`${w} touch: ${e.message}`))
        await go(t, '/leads?view=table&scope=all')
        const rows = await t.locator(`${LTABLE} [role="row"][data-kb-id]`).evaluateAll((rs) => rs.map((r) => { const e = r.querySelector('[data-testid="lead-last-when"]'); return e ? { id: r.getAttribute('data-kb-id'), text: e.textContent.trim(), whole: e.scrollWidth <= e.clientWidth + 1 } : null }).filter(Boolean))
        ok(rows.length > 5 && rows.every((r) => PAST_WHEN.test(r.text) && !r.text.includes('・')), `${w} touch: every Last contact in the desk's words (${rows.slice(0, 2).map((r) => r.text).join(' · ')})`, rows.find((r) => !PAST_WHEN.test(r.text)))
        ok(rows.every((r) => desk[r.id] === r.text), `${w} touch: …the very words the desk shows`, rows.filter((r) => desk[r.id] !== r.text).slice(0, 2).map((r) => [r.text, desk[r.id]]))
        ok(rows.every((r) => r.whole), `${w} touch: …each whole in its column`, rows.filter((r) => !r.whole).map((r) => r.text))
        const ch = rows.find((r) => r.id === LEADS.cheryl)
        ok(ch?.text === want && ch.whole, `${w} touch: the widest kind, "${want}", reads whole`, ch)
        if (w === 1024) {
          const m = await t.evaluate(() => { const box = document.querySelector('[data-scroll-box]'); const tb = box.querySelector('[role="table"]'); const band = tb.querySelector('[class*="__rowActions"]').getBoundingClientRect().left; return { ends: [...tb.querySelectorAll('[role="columnheader"]')].map((h) => h.getBoundingClientRect().right <= band + 0.5), sideways: box.scrollWidth - box.clientWidth, hold: [...tb.querySelectorAll('[class*="__holdLine"]')].filter((e) => e.scrollWidth > e.clientWidth + 1).length, name: [...tb.querySelectorAll('[class*="__name"]')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) } })
          ok(m.ends.length === 4 && m.ends.every(Boolean) && m.sideways <= 1, '1024 held sideways: the four still end beside the frozen Edit · ⋮ (K-12)', m)   // (the sales demo 2026-12-01, a deliberate change) A1-17: Members rests off a touch tablet's first screen — the set is four, one tick in Column settings brings it back
          ok(m.hold === 0, '1024: …the Name column still holds a hold line whole', m)
          await shot(t, '4-1024-touch-leads')
        }
        // Created, switched on for the tablet
        await t.evaluate(() => localStorage.setItem('om.columns.leads.tablet', JSON.stringify(['name', 'stage', 'lastContact', 'created'].map((k) => ({ key: k, visible: true, pinned: k === 'name' })))))
        await go(t, '/leads?view=table&scope=all')
        const cr = await t.locator(`${LTABLE} [data-testid="lead-created-when"]`).evaluateAll((els) => els.map((e) => ({ text: e.textContent.trim(), whole: e.scrollWidth <= e.clientWidth + 1 })))
        ok(cr.length > 5 && cr.every((c) => PAST_DAY.test(c.text) && c.whole), `${w} touch: Created as the desk says it ("${cr[0]?.text}"), each whole`, cr.find((c) => !PAST_DAY.test(c.text) || !c.whole))
        await t.evaluate(() => localStorage.removeItem('om.columns.leads.tablet'))
        ok(!(await sideways(t)), `${w} touch: nothing runs sideways`)
        await T.close()
      }
    })

    await step('4 · the Quotes table at 1024 held sideways: the desk\'s days, "Expired 24 Oct" whole', async () => {
      const T = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); const t = await T.newPage()
      for (const url of ['/quotes', `/leads/${LEADS.vivien}/quotes`]) {
        await go(t, url)
        const marks = await t.locator(`${QTABLE} [data-testid="validity-passed"]`).evaluateAll((els) => els.map((e) => { const s = e.closest('[class*="__sub"]').getBoundingClientRect(), r = e.getBoundingClientRect(); return { text: e.textContent.trim(), whole: e.scrollWidth <= e.clientWidth + 1 && r.right <= s.right + 0.5 } }))
        ok(marks.length > 0 && marks.every((m) => /^Expired \d{1,2} [A-Z][a-z]{2}$/.test(m.text) && m.whole), `${url}: every "Expired …" in this year's words, whole (${marks.map((m) => m.text).join(' · ')})`, marks)
        const cut = await t.locator(`${QTABLE} [class*="__sub"] > span`).evaluateAll((els) => els.filter((e) => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))
        ok(cut.length === 0, `${url}: nothing on the line under the heading is cut`, cut)
        if (url === '/quotes') {
          ok(await t.locator(`${QTABLE} [data-testid="quote-row-client"]`).count() > 0, '/quotes: the Client column stands on a tablet too')   // (the studio knobs 2026-11-27, a deliberate change)
          await shot(t, '4-1024-touch-quotes')
        }
      }
      /* (the coordinator's follow-up 2) the Contracts twin on a touch tablet says its days as the desk does too, whole */
      for (const url of ['/contracts', `/leads/${LEADS.aisha}/contracts`]) {
        await t.evaluate(() => localStorage.setItem('om.columns.studio-contracts.tablet', JSON.stringify(['title', 'status', 'created', 'sent', 'updated'].map((k) => ({ key: k, visible: true, pinned: k === 'title' })))))
        await t.evaluate(() => localStorage.setItem('om.columns.lead-contracts.tablet', JSON.stringify(['title', 'status', 'created', 'sent', 'updated'].map((k) => ({ key: k, visible: true, pinned: k === 'title' })))))
        await go(t, url)
        const cd = await t.locator(`${CTABLE} [data-testid="contract-date"]`).evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => ({ text: e.textContent.trim(), whole: e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= e.closest('[role="cell"]').getBoundingClientRect().right + 0.5 })))
        ok(cd.length > 0 && cd.every((x) => /^\d{1,2} [A-Z][a-z]{2}( ’\d\d)?$/.test(x.text) && x.whole) && cd.some((x) => !x.text.includes('’')), `${url} at 1024 touch: the days in the desk's words, each whole (${cd.slice(0, 3).map((x) => x.text).join(' · ')})`, cd.find((x) => !x.whole))
        if (url === '/contracts') await shot(t, '4-1024-touch-contracts')
      }
      await t.evaluate(() => { localStorage.removeItem('om.columns.studio-contracts.tablet'); localStorage.removeItem('om.columns.lead-contracts.tablet') })
      await T.close()
    })

    await step('4 · a phone: the cards as before (390)', async () => {
      const M = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const m = await M.newPage()
      await go(m, '/quotes')
      const names = await m.getByTestId('quote-card-name').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()))
      ok(names.length > 0 && names.includes('Aisha Rahman'), `/quotes: each card leads with the client (${names.slice(0, 2).join(' · ')})`)
      ok(await m.locator('[data-testid="quote-row-title"]').evaluateAll((els) => els.every((e) => !e.getClientRects().length)), '/quotes: the desk\'s leading title steps out on a card')
      const sub = norm(await m.locator(`[class*="__sub"]`).first().innerText())
      /* (the sales demo 2026-12-01, a deliberate change) the demo's quotes carry their own titles now ("Condo 2-bedder — open kitchen…"), not "Whole-home
         renovation" — the second line is the number, then the quote's title, read from its record */
      const subM = /^(OM-\d+)\s*·\s*(.+)$/.exec(sub)
      ok(!!subM && sql(`select title from quotes where number = '${subM[1]}' and kind = 'quote'`).startsWith(subM[2].trim()), `/quotes: the card's second line keeps "OM-… · title" ("${sub}")`)
      await go(m, '/contracts')
      ok(await m.getByTestId('contract-card-name').count() > 0 && await m.locator('[data-testid="contract-row-title"]').evaluateAll((els) => els.every((e) => !e.getClientRects().length)), '/contracts: the cards as before, the desk\'s title steps out')   // (the studio knobs 2026-11-27, a deliberate change) the line under the client's name (`contract-row-sub`) is gone with the client-first row
      ok(!(await sideways(m)), '390: nothing runs sideways')
      await shot(m, '4-390-quotes')
      await M.close()
    })

    /* ─────────────────────────────── 5 · the lead Overview's ghost ─────────────────────────────── */
    const shapeOf = (p, scope) => p.evaluate((sc) => {
      const vis = (e) => e.getClientRects().length > 0
      const root = [...document.querySelectorAll(sc)].find(vis)
      if (!root) return null
      const q = (s) => [...root.querySelectorAll(s)].filter(vis)
      const card = q('[data-card="my-work"]')[0]
      return {
        more: q('[class*="ai-brief-module__"][class*="__toggleRow"]').length,
        rows: card ? [...card.querySelectorAll('[class*="my-work-card-module__"][class*="__row"], [data-testid="my-work-row"]')].filter(vis).length : null,
        labels: card ? [...card.querySelectorAll('[class*="my-work-card-module__"][class*="__groupLabel"]')].filter(vis).length : null,
        empty: card ? !!card.querySelector('[class*="card-module__"][class*="__empty"]') : null,
      }
    }, scope)
    for (const [name, id] of [['Kelvin Goh', LEADS.kelvin], ['Olivia Martinez', LEADS.olivia], ['Kevin Ng', LEADS.kevin], ['Farah Ahmad', LEADS.farah]]) {
      await step(`5 · ${name}: the loader, the reveal and the page draw the same brief and to-do rows`, async () => {
        const url = `${BASE}/leads/${id}`
        const now = Date.now()
        const tasks = sql(`select coalesce(due_at, 'none') from lead_tasks where lead_id = '${id}' and done = 0`).split('\n').filter(Boolean)
        const groups = { overdue: 0, today: 0, week: 0, later: 0 }
        for (const t of tasks) groups[bucketOf(t === 'none' ? null : t, now)]++
        const shown = ['overdue', 'today', 'week', 'later'].filter((g) => groups[g] > 0)
        const wantRows = shown.filter((g) => g !== 'later').reduce((n, g) => n + groups[g], 0)   // Later folds by default
        // the page
        const P = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await P.newPage()
        await p.goto(url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, 1800)
        const page = await shapeOf(p, '#om-main')
        ok(page && page.rows === wantRows && page.labels === shown.length, `the page: ${shown.length} group(s), ${wantRows} row(s) (Later folded) — ${shown.map((g) => `${g} ${groups[g]}`).join(' · ') || 'none'}`, page)
        const remembered = await p.evaluate((lid) => ({ more: localStorage.getItem(`om.shape.lead.${lid}.brief-more`), todo: ['overdue', 'today', 'week', 'later'].map((g) => localStorage.getItem(`om.shape.lead.${lid}.todo-${g}`)) }), id)
        ok(remembered.more === (page.more ? '1' : '0') && remembered.todo.join(',') === ['overdue', 'today', 'week', 'later'].map((g) => String(groups[g])).join(','), 'the page remembers its brief\'s Show more and its rows per group for the loader', remembered)
        await P.close()
        // the cold loader — the streamed fallback, scripts removed (what a browser that never saw the lead draws: the server's seed)
        const A = await b.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' }); const a = await A.newPage()
        await a.route((u) => u.href === url, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
        await a.goto(url, { waitUntil: 'load' }).catch(() => {}); await a.waitForTimeout(900)
        const loader = await shapeOf(a, '[role="status"][aria-label="Loading lead"]')
        await A.close()
        ok(loader && loader.more === page.more && (page.empty ? loader.empty : loader.rows === page.rows && loader.labels === page.labels), `the cold loader draws the same: Show more ${loader?.more ? 'yes' : 'no'}, ${loader?.rows} row(s), ${loader?.labels} group(s)`, { loader, page })
        // the reveal — the page's PageReveal ghost, held (its first paint faked days away)
        const B = await b.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
        await B.addInitScript(() => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) })
        const r = await B.newPage(); await r.goto(url, { waitUntil: 'load' }).catch(() => {}); await r.waitForTimeout(1600)
        const reveal = await shapeOf(r, '[class*="page-reveal-module__"][class*="__ghost"] [role="status"]')
        if (name === 'Kelvin Goh') await shot(r, '5-1440-kelvin-reveal')
        await B.close()
        ok(reveal && reveal.more === page.more && (page.empty ? reveal.empty : reveal.rows === page.rows && reveal.labels === page.labels), `the reveal draws the same (${reveal?.rows} row(s), Show more ${reveal?.more ? 'yes' : 'no'})`, { reveal, page })
      })
    }
    await step('5 · the brief\'s Show more follows the brief: one card for a lead met already, a stack otherwise', async () => {
      const P = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await P.newPage()
      await p.goto(`${BASE}/leads/${LEADS.kelvin}`, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, 1500)
      const k = await shapeOf(p, '#om-main')
      const tag = await p.locator('[aria-label="Maison AI brief"]').innerText().catch(() => '')
      ok(/Met already/.test(tag) ? k.more === 0 : k.more === 1, `Kelvin Goh: ${/Met already/.test(tag) ? '"Met already" is one card, no Show more' : 'a stack, its Show more'}`, k)
      await p.goto(`${BASE}/leads/${LEADS.kevin}`, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, 1500)
      ok((await shapeOf(p, '#om-main')).more === 1, 'Kevin Ng (Met): a stack, its Show more')
      await P.close()
    })

    await step('nothing broke: no page error', async () => { ok(errors.length === 0, 'no page errors', errors.slice(0, 3)) })
  } finally {
    sql(`delete from lead_notes where id = '${NOTE}'`)
    sql(`update quotes set valid_until = ${valid0 === '' ? 'null' : Number(valid0)} where id = '${EXPIRING}'`)
    sql(`update lead_notes set contacted_at = (select b.contacted_at from clist_bak_notes b where b.id = lead_notes.id) where id in (select id from clist_bak_notes)`); sql(`drop table if exists clist_bak_notes`)
    for (const line of seen0) { const [id, at] = line.split('|'); sql(`update leads set seen_at = ${at === 'null' ? 'null' : at} where id = '${id}'`) }
    youAre(you0)
    const c1 = counts()
    ok(JSON.stringify(c1) === JSON.stringify(counts0), 'the scratch DB is as found (quotes · contracts · to-dos · stage logs · notes)', { before: counts0, after: c1 })
    await b.close()
  }
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
