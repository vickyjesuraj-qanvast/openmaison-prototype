// The calm Quotes list (2026-11-21) — the Calm screens round on the Quotes TABLE at a desk (Vicky: "Go for dashboard and quotes"; drawn in the
// Urban Home report's tab "6 · Quotes"). The calm Leads listing's rules, on Tools › Quotes and a lead's Quotes tab (the same table): with a mouse
// a row at rest shows the quote, its client, where it stands, who made it, its total and its days; its tools wait for the pointer, the row's
// keyboard focus or one of its pickers; under a finger nothing changes. One block per rule, each asserting it:
//  Q1 · the tick boxes      invisible at rest (opacity only — their place kept, still in the page); on the row's hover, its keyboard focus, a selected
//                           row, every row while anything is selected; the head's on the head's hover / keyboard focus / while selecting
//  Q2 · the client          in ink at rest, underlined in ink on the row's hover (not purple); the same press opens the lead's Quotes tab
//  Q3 · the status chevron  hidden at rest; the row's hover / keyboard focus / its status menu open; the word stays and still opens the menu
//  Q4 · the follow-up add   hidden at rest on a quote with none; the row's hover / keyboard focus (a Tab onto it) / its date picker open;
//                           a set follow-up shows its day at rest ("Wed 28 May", red when overdue)
//  Q5 · the sort arrows     only on the sorted column at rest; every sortable head's on the head's hover or its button's keyboard focus
//  Q6 · the dates           this year's without the year at a desk ("5 Oct", "Expired 24 Oct", "Sat 24 Oct"), another year's with it; the
//                           search finds a follow-up by its new words and its old "Tue, 24 Nov ’26"
//  M  · a mouse press       a tick and its untick leave the row calm once the pointer goes (keyboard focus only)
//  T  · a finger            768×1024 and 1024×768 touch: every box, chevron and follow-up add at rest, the client purple, the dates with their year;
//                           390: the cards
//  G  · the ghost           the desk ghost draws no tick box, no status chevron, no follow-up add (their room kept); the touch tablet's keeps them
//  N  · nothing moves       a hovered row's cells keep their boxes; no sideways scroll at 1280 and 1440
//  C  · the Calm count      press · purple · words at rest as Germaine (Designer) and Dane (Owner), on Tools › Quotes and the lead's tab
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every value it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-cq.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-cq.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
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

const TABLE = '[role="table"][aria-label="Quotes"]'
const rowOf = (p, id) => p.locator(`${TABLE} [role="row"][data-kb-id="${id}"]`)
const headOf = (p) => p.locator(`${TABLE} [role="row"]`).first()
/* the demo's records this probe reads (today's baseline) */
const quoteId = (num) => sql(`select id from quotes where number = '${num}' and kind = 'quote'`)
const VIVIEN = 'bb054aa5-7284-492e-b232-607bd4cfb0f6'   // a lead with one quote (OM-10008, Approved, its Valid until passed)
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const Y = new Date().getFullYear(), YY = String(Y).slice(2)
const full = (d) => `${d.getDate()} ${MON[d.getMonth()]} ’${String(d.getFullYear()).slice(2)}`
const near = (d) => (d.getFullYear() === Y ? `${d.getDate()} ${MON[d.getMonth()]}` : full(d))
const dayNear = (d) => `${DAYS[d.getDay()]} ${near(d)}`
const longOld = (d) => `${DAYS[d.getDay()]}, ${full(d)}`   // displayDateLong, the old words

/* every waiting piece of one row, read in the page: its effective opacity (the ancestors' too) */
const READ_ROW = (row) => {
  const eff = (el) => { if (!el) return null; let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return Math.round(o * 100) / 100 }
  const q = (s) => row.querySelector(s)
  const client = q('[data-col="client"] a'), due = q('[data-col="due"] [class*="__dueBtn"]')
  return {
    sel: eff(q('[data-col="sel"] > *')), chev: eff(q('[class*="__statusBtn"] [class*="__chev"]')),
    add: eff(q('[data-col="due"] button[aria-label^="Set a follow-up date"]')),
    due: due ? { o: eff(due), text: due.textContent.trim(), color: getComputedStyle(due).color } : null,
    client: client ? { color: getComputedStyle(client).color, deco: getComputedStyle(client).textDecorationLine, href: client.getAttribute('href') } : null,
    actions: eff(q('[class*="__actions"]')),
  }
}
const readRow = (loc) => loc.evaluate(READ_ROW)
const readAll = (p) => p.locator(TABLE).evaluate((t, src) => {
  const read = eval(`(${src})`)
  return [...t.querySelectorAll('[role="row"][data-kb-id]')].map((r) => ({ id: r.getAttribute('data-kb-id'), ...read(r) }))
}, READ_ROW.toString())
const readHead = (p) => p.locator(`${TABLE} [role="columnheader"]`).evaluateAll((hs) => hs.map((h) => {
  const g = h.querySelector('[class*="__sortGlyph"]'), s = h.getAttribute('data-col') === 'sel' ? h.firstElementChild : null
  return { col: h.getAttribute('data-col'), glyph: g ? Number(getComputedStyle(g).opacity) : null, icon: g?.textContent ?? null, sel: s ? Number(getComputedStyle(s).opacity) : null }
}))
const token = (p, name) => p.evaluate((n) => { const e = document.createElement('span'); e.style.color = `var(${n})`; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c }, name)
const cellBoxes = (loc) => loc.evaluate((r) => [...r.querySelectorAll('[role="cell"]')].map((c) => { const b = c.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.width), Math.round(b.height)].join(':') }).join(' '))
const cellText = (loc, col) => loc.locator(`[data-col="${col}"]`).evaluate((c) => c.textContent.trim())

/* the Calm count — the uh-r3 tools' measure.js (UHM), carried here so the probe stands alone: press · purple accents · words, the menu left out */
const UHM = () => {
  const root = document.body
  const nav = [...document.querySelectorAll('nav[aria-label="Workspace"], [data-rail], aside[class*="rail"]')]
  const inNav = (el) => nav.some((n) => n.contains(el))
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false; const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || el.closest('[aria-hidden="true"],[inert]')) return false; let o = 1; for (let a = el; a && a !== document.documentElement; a = a.parentElement) o *= Number(getComputedStyle(a).opacity); return o > 0.05 }
  const press = [...root.querySelectorAll('a[href], button, [role="button"], [role="checkbox"], [role="switch"], [role="tab"], input:not([type="hidden"]), select, textarea, [tabindex="0"]')]
    .filter((el) => !inNav(el) && vis(el) && !el.parentElement.closest('a[href], button, [role="button"]'))
  const purple = (c) => { const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m) return false; const [r, g, b, a] = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]; if (a < 0.5) return false; return b > 180 && r < 150 && g < 110 && b - g > 90 }
  const accents = [...root.querySelectorAll('*')].filter((el) => !inNav(el) && vis(el) && (() => { const s = getComputedStyle(el); const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); return (own && purple(s.color)) || purple(s.backgroundColor) || (parseFloat(s.borderTopWidth) > 0 && purple(s.borderTopColor)) || (el.tagName === 'svg' && purple(s.fill)) || (el.matches('.msr,.mso,[class*="icon"]') && purple(s.color)) })())
  const acc = accents.filter((el) => !accents.some((o) => o !== el && o.contains(el)))
  let words = 0
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (tw.nextNode()) { const n = tw.currentNode; const p = n.parentElement; if (!p || inNav(p) || !vis(p) || p.closest('script,style,.msr,.mso,[class*="material"]')) continue; words += (n.textContent.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,:/-]*/gu) || []).length }
  return { press: press.length, purple: acc.length, words }
}
/* the count before this round, measured on the same base by the same rule (the build at 26190a6f, lane.db, 2026-11-21) — Tools › Quotes is the drawing's
   58 · 13 · 139 (its calm: 43 · 2 · 123) */
const BEFORE = { tools: { press: 58, purple: 13, words: 139 }, tab: { press: 50, purple: 5, words: 66 } }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const you0 = sql(`select id from members where is_you = 1`).split('\n')[0] || 'dane'
  const seen0 = sql(`select id || '|' || coalesce(seen_at, 'null') from leads`).split('\n').filter(Boolean)
  const due0 = sql(`select id || '|' || coalesce(due_at, 'null') from quotes`).split('\n').filter(Boolean)
  const counts = () => ({ quotes: sql(`select group_concat(status || ':' || coalesce(due_at, '-') || ':' || coalesce(deleted_at, '-') || ':' || coalesce(archived_at, '-')) from (select * from quotes order by id)`), tasks: sql(`select count(*) from lead_tasks`), logs: sql(`select count(*) from stage_logs`) })
  const counts0 = counts()
  const OM1 = quoteId('OM-10001'), OM6 = quoteId('OM-10006'), OM7 = quoteId('OM-10007'), OM8 = quoteId('OM-10008')
  /* (the sales demo 2026-12-01, a deliberate change) no quote in the new base is past its Valid until (the sent ones are dated ahead on purpose). The rule
     (a quote out with the client past its date says "Expired 24 Oct") needs one, so the probe dates OM-10008's a while back in its own copy and puts it
     back in `finally`. */
  const valid8 = sql(`select valid_until from quotes where id = '${OM8}'`)
  sql(`update quotes set valid_until = strftime('%s','now') - 20 * 86400 where id = '${OM8}'`)
  try {
    youAre('germaine')
    const D = await b.newContext({ viewport: { width: 1440, height: 1024 } })
    await D.addInitScript(() => { try { if (!sessionStorage.getItem('cq.cleared')) { localStorage.clear(); sessionStorage.setItem('cq.cleared', '1') } } catch {} })
    const d = await D.newPage(); d.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
    await go(d, '/quotes'); await away(d)
    const INK = await token(d, '--om-color-on-surface-default'), PURPLE = await token(d, '--om-color-primary-default'), RED = await token(d, '--om-color-tertiary-red-default')

    await step('rest at 1440 with a mouse (Tools › Quotes, as Germaine): Q1 · Q2 · Q3 · Q4 · Q5', async () => {
      await rowOf(d, OM7).waitFor({ timeout: 8000 })
      const all = await readAll(d)
      ok(all.length >= 5, `the table's rows (${all.length})`)
      ok(all.every((r) => r.sel === 0), 'Q1 · no tick box in sight at rest (each still in the page)', all.filter((r) => r.sel !== 0).map((r) => r.id))
      ok(all.every((r) => r.chev === 0), 'Q3 · no status chevron in sight at rest', all.filter((r) => r.chev !== 0).map((r) => r.id))
      const adds = all.filter((r) => r.add !== null)
      ok(adds.length > 0 && adds.every((r) => r.add === 0), `Q4 · no follow-up add in sight at rest (${adds.length} quotes with none)`)
      const clients = all.filter((r) => r.client)
      ok(clients.length === all.length && clients.every((r) => r.client.color === INK && r.client.deco === 'none'), 'Q2 · every client in ink, not underlined, at rest', clients.slice(0, 2).map((r) => r.client))
      ok(all.every((r) => r.actions === 0), 'View + ⋮ wait for the pointer (unchanged)')
      const hh = await readHead(d)
      ok(hh.find((h) => h.col === 'sel')?.sel === 0, 'Q1 · the head\'s select-all waits too')
      const sortable = hh.filter((h) => h.glyph !== null)
      ok(sortable.length >= 3 && sortable.every((h) => h.glyph === 0), `Q5 · no sort arrow in sight at rest (${sortable.length} sortable heads)`)   // (the sales demo 2026-12-02, a deliberate change) Valid until rests below 1500 with a mouse (kn-kc), so 1440 draws three sortable heads   // (Vicky's fixes 2026-11-26, a deliberate change — REG-6661) the desk's five columns: Created, Sent to client, Updated and Approval date rest in Column settings
      ok(await d.getByRole('button', { name: /^Status .* — change status$/ }).count() === all.length && await d.getByRole('button', { name: /^Set a follow-up date for / }).count() === adds.length, 'every status button and follow-up add is still in the page, by its name (unchanged)')
      ok(!(await sideways(d)), 'N · no sideways scroll at 1440')
      await shot(d, '1440-rest')
    })

    await step('Q6 · the days at a desk: this year\'s without its year, another year\'s with it', async () => {
      const rows = sql(`select id, created_at, coalesce(valid_until, 0) from quotes where kind = 'quote' and deleted_at is null and archived_at is null`).split('\n').map((l) => l.split('|'))
      let created = 0, valid = 0
      for (const [id, c, v] of rows) {
        const row = rowOf(d, id)
        if (!(await row.count())) continue
        const ct = await cellText(row, 'created')
        if (ct === near(new Date(Number(c) * 1000))) created++; else ok(false, `Created of ${id}`, { ct, want: near(new Date(Number(c) * 1000)) })
        if (Number(v)) { const vt = await cellText(row, 'valid'); if (vt === dayNear(new Date(Number(v) * 1000))) valid++; else ok(false, `Valid until of ${id}`, { vt, want: dayNear(new Date(Number(v) * 1000)) }) }
      }
      ok(created > 0, `Created reads "5 Oct" (${created} rows, each against the DB)`)
      ok(valid > 0, `Valid until reads "Sat 24 Oct" (${valid} rows, each against the DB)`)
      const marks = await d.locator(`${TABLE} [data-testid="validity-passed"]`).evaluateAll((els) => els.map((e) => ({ id: e.closest('[data-kb-id]').getAttribute('data-kb-id'), t: e.textContent.trim() })))
      const want = (id) => `Expired ${near(new Date(Number(sql(`select valid_until from quotes where id='${id}'`)) * 1000))}`
      ok(marks.length > 0 && marks.every((m) => m.t === want(m.id)), `the title's "Expired 24 Oct" (${marks.length} marks, each against the DB)`, marks.slice(0, 3))
      const texts = await d.locator(`${TABLE} [data-kb-row] [data-col]`).evaluateAll((cs) => cs.filter((c) => ['created', 'sent', 'valid', 'updated', 'approval', 'due'].includes(c.getAttribute('data-col'))).map((c) => c.textContent.trim()))
      ok(texts.length > 0 && !texts.some((t) => t.includes(`’${YY}`)), `no date cell carries this year's ’${YY} (${texts.length} cells)`, texts.filter((t) => t.includes(`’${YY}`)).slice(0, 3))
    })

    await step('hover a row at 1440: its tools come, the client underlined in ink, nothing moves', async () => {
      const row = rowOf(d, OM7)
      await row.evaluate((r) => r.scrollIntoView({ block: 'center' })); await away(d)
      const before = await cellBoxes(row)
      await row.locator('[data-col="total"]').hover(); await d.waitForTimeout(450)   // (Vicky's fixes 2026-11-26, a deliberate change — REG-6661) Creator rests at a desk: the row's Total takes the hover
      const r = await readRow(row)
      ok(r.sel === 1, 'Q1 · the hovered row shows its tick box', r.sel)
      ok(r.chev === 1, 'Q3 · …its status chevron', r.chev)
      ok(r.add === 1, 'Q4 · …its follow-up add', r.add)
      ok(r.client && r.client.color === INK && r.client.deco === 'underline', 'Q2 · …its client underlined, in ink (not purple)', r.client)
      ok(r.actions === 1, '…and View + ⋮ (unchanged)')
      ok(await cellBoxes(row) === before, 'N · no cell moved or grew on hover', { before, after: await cellBoxes(row) })
      const others = (await readAll(d)).filter((x) => x.id !== OM7)
      ok(others.every((x) => x.sel === 0 && x.chev === 0 && (x.add === null || x.add === 0) && x.client.deco === 'none'), 'the other rows stay at rest')
      await shot(d, '1440-row-hovered')
      // the head: hover shows every arrow and the select-all box
      await headOf(d).locator('[data-col="total"]').hover(); await d.waitForTimeout(450)
      const hh = await readHead(d)
      ok(hh.filter((h) => h.glyph !== null).every((h) => h.glyph === 1), 'Q5 · on the head\'s hover every sortable head shows its arrow')
      ok(hh.find((h) => h.col === 'sel')?.sel === 1, 'Q1 · …and the select-all box')
      await away(d)
    })

    await step('Q2 · the client\'s press opens the lead\'s Quotes tab (as before)', async () => {
      const r = await readRow(rowOf(d, OM7))
      const leadId = sql(`select lead_id from quotes where id='${OM7}'`)
      ok(r.client && r.client.href.startsWith(`/leads/${leadId}/quotes`) && r.client.href.includes('from='), 'its link is the lead\'s Quotes tab, with the way back', r.client?.href)
      /* (the calm lists 2026-11-21, a deliberate change) Tools › Quotes names each row by its client and its Client column rests in Column settings:
         switched on (a saved layout), its name is the press to the lead */
      await d.evaluate(() => localStorage.setItem('om.columns.studio-quotes', JSON.stringify([{ key: 'title', visible: true, pinned: true }, { key: 'client', visible: true, pinned: false }])))
      await go(d, '/quotes'); await away(d)
      await rowOf(d, OM7).locator('[data-col="total"]').hover()
      await rowOf(d, OM7).locator('[data-col="client"] a').click()
      await d.waitForURL((u) => u.pathname === `/leads/${leadId}/quotes`, { timeout: 8000 }).catch(() => {})
      ok(new URL(d.url()).pathname === `/leads/${leadId}/quotes`, 'a press on the name lands there', d.url())
      await d.evaluate(() => localStorage.removeItem('om.columns.studio-quotes'))
      await go(d, '/quotes'); await away(d)
    })

    await step('Q5 · a sorted column keeps its arrow; a Tab onto an unsorted head shows its own', async () => {
      await headOf(d).locator('[data-col="total"] button').click(); await settle(d, 500)
      await away(d)
      const hs = await readHead(d)
      const tot = hs.find((h) => h.col === 'total')
      ok(tot && tot.glyph === 1 && tot.icon === 'arrow_upward', 'the sorted column shows its arrow at rest (Total ↑)', tot)
      ok(hs.filter((h) => h.glyph !== null && h.col !== 'total').every((h) => h.glyph === 0), 'the other heads\' arrows still wait')
      await go(d, '/quotes'); await away(d)
      await headOf(d).locator('[data-col="sel"] input').focus()
      let onStatus = false
      for (let i = 0; i < 6 && !onStatus; i++) { await d.keyboard.press('Tab'); onStatus = await d.evaluate(() => !!document.activeElement?.closest('[role="columnheader"][data-col="status"]') && document.activeElement.tagName === 'BUTTON') }
      await d.waitForTimeout(450)
      const hs2 = await readHead(d)
      ok(onStatus && hs2.find((h) => h.col === 'status')?.glyph === 1, 'a Tab onto an unsorted head\'s button shows its arrow', { onStatus, st: hs2.find((h) => h.col === 'status') })
      ok(hs2.filter((h) => h.glyph !== null && h.col !== 'status').every((h) => h.glyph === 0), '…the others\' still wait')
      await away(d)
    })

    await step('keyboard focus within a row shows its tools; a Tab onto the follow-up add shows it', async () => {
      const row = rowOf(d, OM7)
      await row.locator('button[data-kb-open]').focus(); await d.keyboard.press('Shift+Tab'); await d.keyboard.press('Tab'); await d.waitForTimeout(450)
      const r = await readRow(row)
      ok(r.sel === 1 && r.chev === 1 && r.add === 1, 'a keyboard focus within the row: the box, the chevron, the follow-up add', r)
      await away(d)
      const add = row.locator('[data-col="due"] button[aria-label^="Set a follow-up date"]')
      await row.locator('[class*="__statusBtn"]').focus()
      let reached = false
      for (let i = 0; i < 4 && !reached; i++) { await d.keyboard.press('Tab'); reached = await add.evaluate((el) => document.activeElement === el) }
      await d.waitForTimeout(450)
      ok(reached && (await readRow(row)).add === 1, 'Q4 · Tab reaches the follow-up add itself, in sight', reached)
      await away(d)
    })

    await step('M · a mouse press leaves the row calm (a tick and its untick)', async () => {
      const row = rowOf(d, OM7)
      await row.locator('[data-col="total"]').hover(); await d.waitForTimeout(300)
      const box = row.getByRole('checkbox', { name: /^Select / })
      await box.click({ force: true }); await d.waitForTimeout(250); await box.click({ force: true }); await d.waitForTimeout(250)
      await pointerAway(d)
      const inRow = await row.evaluate((r) => r.contains(document.activeElement))
      const r = await readRow(row)
      ok(inRow, 'the tick and the untick leave the focus in the row (the case the rule is for)')
      ok(r.sel === 0 && r.chev === 0 && r.add === 0, 'a mouse press leaves the row calm once the pointer goes', r)
      await away(d)
    })

    await step('while a row\'s picker is open its tools stay (the status menu · the follow-up picker · the ⋮)', async () => {
      const row = rowOf(d, OM7)
      await row.locator('[data-col="total"]').hover()
      await row.getByRole('button', { name: /^Status .* — change status$/ }).click(); await settle(d, 400)
      ok(await d.getByRole('menu').count() >= 1, 'Q3 · the status word still opens the status menu')
      await pointerAway(d)
      const s = await readRow(row)
      ok(s.chev === 1 && s.sel === 1, 'Q3 · the chevron (and the box) stay while the menu is open', s)
      await d.mouse.click(720, 960); await settle(d, 300); await away(d)
      ok(await d.getByRole('menu').count() === 0 && (await readRow(row)).chev === 0, '…closed by a press outside, the row rests again')
      // the follow-up add's picker
      await row.locator('[data-col="total"]').hover()
      await row.locator('[data-col="due"] button[aria-label^="Set a follow-up date"]').click(); await settle(d, 500)
      const picker = d.getByRole('dialog', { name: 'Due date' })
      ok(await picker.count() === 1, 'Q4 · the add opens the date picker (as before)', await d.getByRole('dialog').count())
      await pointerAway(d)
      ok((await readRow(row)).add === 1, 'Q4 · the add stays in sight while its picker is open')
      await d.keyboard.press('Escape'); await settle(d, 300); await away(d)
      ok(await picker.count() === 0 && (await readRow(row)).add === 0, '…closed, the add waits again')
      // the ⋮
      await row.locator('[data-col="total"]').hover()
      await row.getByRole('button', { name: /^More actions for/ }).click(); await settle(d, 400)
      await pointerAway(d)
      const m = await readRow(row)
      ok(await d.getByRole('menu').count() >= 1 && m.actions === 1 && m.chev === 1, 'the ⋮\'s menu open: View + ⋮ stay (unchanged), and the row\'s tools with them', m)
      await d.keyboard.press('Escape'); await settle(d, 300); await away(d)
    })

    await step('one row selected: every row\'s box shows, the head\'s too; the bulk bar (unchanged)', async () => {
      const row = rowOf(d, OM1)
      await row.locator('[data-col="total"]').hover()
      await row.getByRole('checkbox', { name: /^Select / }).click({ force: true }); await settle(d, 400)
      await pointerAway(d)
      const all = await readAll(d)
      ok(all.every((r) => r.sel === 1), `Q1 · while anything is selected every row shows its box (${all.filter((r) => r.sel === 1).length}/${all.length})`)
      ok((await readHead(d)).find((h) => h.col === 'sel')?.sel === 1, 'Q1 · …and the head\'s select-all box')
      ok(all.filter((r) => r.id !== OM1).every((r) => r.chev === 0 && (r.add === null || r.add === 0)), '…the other tools still wait')
      ok(await d.locator('[role="toolbar"][aria-label="1 selected"]').count() === 1, 'the bulk bar (unchanged)')
      await shot(d, '1440-one-selected')
      await row.getByRole('checkbox', { name: /^Select / }).click({ force: true }); await settle(d, 300); await away(d)
      ok((await readAll(d)).every((r) => r.sel === 0), 'unticked, the boxes rest again')
    })

    await step('Q4 · Q6 · a set follow-up shows its day at rest ("Tue 24 Nov", red when late, another year with it); the search finds both words', async () => {
      const DAY = 86400000, now = Date.now()
      let fut = new Date(now + 3 * DAY); if (fut.getFullYear() !== Y) fut = new Date(Y, 11, 31, 12)
      fut.setHours(12, 0, 0, 0)
      let past = new Date(now - 5 * DAY); if (past.getFullYear() !== Y) past = new Date(Y, 0, 1, 12)
      past.setHours(12, 0, 0, 0)
      const later = new Date(Y + 1, 2, 10, 12)
      const late = past.getTime() < new Date(new Date(now).setHours(0, 0, 0, 0)).getTime()
      sql(`update quotes set due_at = ${Math.floor(fut.getTime() / 1000)} where id='${OM1}'`)
      sql(`update quotes set due_at = ${Math.floor(past.getTime() / 1000)} where id='${OM7}'`)
      sql(`update quotes set due_at = ${Math.floor(later.getTime() / 1000)} where id='${OM6}'`)
      await go(d, '/quotes'); await away(d)
      const a = await readRow(rowOf(d, OM1)), c = await readRow(rowOf(d, OM7)), e = await readRow(rowOf(d, OM6))
      ok(a.due && a.due.o === 1 && a.due.text === dayNear(fut) && a.due.color === INK, `a follow-up this year reads "${dayNear(fut)}" at rest, in ink`, a.due)
      ok(c.due && c.due.o === 1 && c.due.text === dayNear(past) && (!late || c.due.color === RED), `a late one reads "${dayNear(past)}", red`, c.due)
      ok(e.due && e.due.o === 1 && e.due.text === dayNear(later) && e.due.text.endsWith(`’${String(Y + 1).slice(2)}`), `another year's keeps its year ("${dayNear(later)}")`, e.due)
      ok(await rowOf(d, OM1).getByRole('button', { name: new RegExp(`^Follow up ${longOld(fut)} — change the follow-up date$`) }).count() === 1, 'its button\'s name keeps the full date (unchanged)')
      await shot(d, '1440-follow-ups')
      const search = d.getByRole('searchbox', { name: 'Search quotes' }).or(d.locator('input[aria-label="Search quotes"]')).first()
      for (const words of [dayNear(fut), longOld(fut)]) {
        await search.fill(words); await settle(d, 500)
        const ids = await d.locator(`${TABLE} [role="row"][data-kb-id]`).evaluateAll((rs) => rs.map((r) => r.getAttribute('data-kb-id')))
        ok(ids.includes(OM1), `the search "${words}" finds that quote`, ids.length)
      }
      await search.fill(''); await settle(d, 400)
    })
    // the follow-ups back as they were
    for (const line of due0) { const [id, v] = line.split('|'); sql(`update quotes set due_at = ${v === 'null' ? 'null' : Number(v)} where id = '${id}'`) }

    await step('N · no sideways scroll at 1280', async () => {
      await d.setViewportSize({ width: 1280, height: 900 }); await go(d, '/quotes'); await away(d)
      ok(!(await sideways(d)), 'Tools › Quotes never runs sideways at 1280')
      await go(d, `/leads/${VIVIEN}/quotes`); await away(d)
      ok(!(await sideways(d)), 'a lead\'s Quotes tab never runs sideways at 1280')
      await d.setViewportSize({ width: 1440, height: 1024 })
    })

    await step('the lead\'s Quotes tab at 1440: the same rest, the same hover', async () => {
      await go(d, `/leads/${VIVIEN}/quotes`); await away(d)
      const row = rowOf(d, OM8)
      await row.waitFor({ timeout: 8000 })
      ok(await d.locator(`${TABLE} [data-col="client"]`).count() === 0, 'no Client column on a lead\'s tab (unchanged)')
      const r = await readRow(row)
      ok(r.sel === 0 && r.chev === 0 && r.add === 0 && r.actions === 0, 'at rest: no tick box, no chevron, no follow-up add, no View + ⋮', r)
      const hh = await readHead(d)
      ok(hh.find((h) => h.col === 'sel')?.sel === 0 && hh.filter((h) => h.glyph !== null).every((h) => h.glyph === 0), 'the head at rest: no select-all, no sort arrows')
      const created = await cellText(row, 'created'), mark = await row.getByTestId('validity-passed').innerText()
      const rec = sql(`select created_at || '|' || valid_until from quotes where id='${OM8}'`).split('|').map(Number)
      ok(created === near(new Date(rec[0] * 1000)) && mark.trim() === `Expired ${near(new Date(rec[1] * 1000))}`, `the days without this year's year ("${created}", "${mark.trim()}")`)
      ok(!(await sideways(d)), 'no sideways scroll at 1440')
      await shot(d, 'tab-1440-rest')
      await row.locator('[data-col="total"]').hover(); await d.waitForTimeout(450)
      const h = await readRow(row)
      ok(h.sel === 1 && h.chev === 1 && h.add === 1 && h.actions === 1, 'on hover: the box, the chevron, the follow-up add, View + ⋮', h)
      await shot(d, 'tab-1440-row-hovered')
      await row.getByRole('checkbox', { name: /^Select / }).click({ force: true }); await settle(d, 300); await pointerAway(d)
      ok((await readRow(row)).sel === 1 && await d.locator('[role="toolbar"][aria-label="1 selected"]').count() === 1, 'selected: its box stays, the bulk bar comes (unchanged)')
      await row.getByRole('checkbox', { name: /^Select / }).click({ force: true }); await settle(d, 300); await away(d)
    })
    await D.close()

    await step('G · the ghost draws the resting row: no tick box, chevron or follow-up add at a desk; the touch tablet\'s keeps them', async () => {
      const ghost = async (opts, url) => {
        const c = await b.newContext({ ...opts, reducedMotion: 'reduce' }); const p = await c.newPage()
        const full = `${BASE}${url}`
        await p.route((u) => u.href === full, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
        await p.goto(full, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(900)
        const g = await p.evaluate(() => {
          const rest = [...document.querySelectorAll('[class*="__ghostRest"]')]
          return { n: rest.length, hidden: rest.filter((e) => getComputedStyle(e).visibility === 'hidden').length, tableRows: document.querySelectorAll('[aria-hidden] [class*="__tRow"]').length }
        })
        await c.close(); return g
      }
      for (const [name, url] of [['Tools › Quotes', '/quotes'], ['a lead\'s Quotes tab', `/leads/${VIVIEN}/quotes`]]) {
        const dg = await ghost({ viewport: { width: 1440, height: 1024 } }, url)
        ok(dg.n > 0 && dg.hidden === dg.n, `${name}: the desk ghost draws no tick box, chevron or follow-up add (${dg.n} pieces, their room kept)`, dg)
        const tg = await ghost({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }, url)
        ok(tg.n > 0 && tg.hidden === 0, `${name}: the touch tablet's ghost keeps them (unchanged)`, tg)
      }
    })

    await step('T · a finger: 768×1024 and 1024×768 touch keep everything at rest; 390 the cards', async () => {
      for (const [w, h] of [[768, 1024], [1024, 768]]) {
        const T = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        const t = await T.newPage(); t.on('pageerror', (e) => errors.push(`${w} touch: ${e.message}`))
        await go(t, '/quotes')
        const all = await readAll(t)
        ok(all.length > 0 && all.every((r) => r.sel === 1 && r.chev === 1), `${w} touch: every row's tick box and status chevron at rest (unchanged)`, all.filter((r) => r.sel !== 1 || r.chev !== 1).slice(0, 2))
        ok(all.filter((r) => r.add !== null).every((r) => r.add === 1), `${w} touch: the follow-up add at rest (unchanged)`)
        ok(all.every((r) => r.client && r.client.color === PURPLE), `${w} touch: the client in purple (unchanged)`, all[0]?.client)
        const marks = await t.locator(`${TABLE} [data-testid="validity-passed"]`).allInnerTexts()
        /* (the calm lists 2026-11-21, a deliberate change) a touch tablet's table says its days as the desk does — "Expired 24 Oct" (it kept "’26" and cut at 1024) */
        ok(marks.length > 0 && marks.every((m) => /^Expired \d{1,2} [A-Z][a-z]{2}$/.test(m.trim())), `${w} touch: "Expired …" in the desk's words`, marks.slice(0, 2))
        ok(!(await sideways(t)), `${w} touch: nothing runs sideways`)
        if (w === 1024) await shot(t, '1024-touch-rest')
        await T.close()
      }
      const M = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const m = await M.newPage(); m.on('pageerror', (e) => errors.push(`390: ${e.message}`))
      await go(m, '/quotes')
      ok(await m.getByTestId('quote-card-name').first().isVisible() && await m.getByTestId('quote-card-status').first().isVisible(), '390 touch: the phone\'s cards (unchanged)')
      ok(await m.locator(`${TABLE} [role="columnheader"]`).first().isVisible() === false, '390 touch: no table head (unchanged)')
      ok(!(await sideways(m)), '390 touch: nothing runs sideways')
      await shot(m, '390-phone')
      await M.close()
    })

    await step('C · the Calm count at rest at 1440 (press · purple · words)', async () => {
      for (const who of ['germaine', 'dane']) {
        youAre(who)
        for (const [k, url] of [['tools', '/quotes'], ['tab', `/leads/${VIVIEN}/quotes`]]) {
          const c = await b.newContext({ viewport: { width: 1440, height: 1024 } })
          await c.addInitScript(() => { try { localStorage.clear() } catch {} })
          const p = await c.newPage(); await go(p, url, 1600); await p.mouse.move(720, 12); await p.waitForTimeout(450)
          const got = await p.evaluate(UHM)
          await c.close()
          const b0 = BEFORE[k]
          console.log(`  · ${who} · ${k}: ${JSON.stringify(got)}`)
          ok(got.press < b0.press && got.purple < b0.purple && got.words < b0.words, `${who}'s ${k === 'tools' ? 'Tools › Quotes' : 'lead\'s Quotes tab'} is calmer than before (${b0.press} · ${b0.purple} · ${b0.words} → ${got.press} · ${got.purple} · ${got.words})`, got)
        }
      }
      youAre('germaine')
    })
  } catch (e) { fail++; console.log('  ✗ the run stopped:', String(e).slice(0, 600)) }
  finally {
    youAre(you0)
    sql(`update quotes set valid_until = ${valid8 === '' ? 'null' : Number(valid8)} where id = '${OM8}'`)
    for (const line of due0) { const [id, v] = line.split('|'); sql(`update quotes set due_at = ${v === 'null' ? 'null' : Number(v)} where id = '${id}' and coalesce(due_at, -1) != coalesce(${v === 'null' ? 'null' : Number(v)}, -1)`) }
    for (const line of seen0) { const [id, v] = line.split('|'); sql(`update leads set seen_at = ${v === 'null' ? 'null' : Number(v)} where id = '${id}' and coalesce(seen_at, -1) != coalesce(${v === 'null' ? 'null' : Number(v)}, -1)`) }
  }
  ok(JSON.stringify(counts0) === JSON.stringify(counts()), 'the DB is as it was (quotes\' statuses and follow-ups · to-dos · stage logs)')
  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`)
  await b.close()
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
