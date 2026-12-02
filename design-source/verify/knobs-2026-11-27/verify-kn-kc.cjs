// The studio knobs (2026-11-27) — lane KC: calls 13 and 16 of the plan (Vicky: "All as recommended").
//  C13 · Apps › Quotes and Apps › Contracts draw the 17 Nov handoff's row again, for EVERY studio (no knob): the title heads the row and is the
//        press that opens it, the Client column stands beside it at rest, the row's ⋮ still opens the lead, and at 1440 each list fits its frame
//        with its default columns — no sideways scroll, no band at rest — in Demo Studio and in Urban Home Design. A lead's own tabs keep their
//        title and have no Client column. The loader's ghost draws the same columns at 1440 and the same cards at 390. A touch tablet shows the
//        Client column too; a phone's card still leads with the client; nothing runs sideways at 320.
//  C16 · `leads.suggest_todos_after_log`: unset (`contacted_desk`, OpenMaison's standard) a log that moves a lead on a phone or an upright tablet
//        saves and moves at once — no Suggested to-dos step — and the desk's Met save moves at once; set to `every_move` (Urban Home's ask) both
//        offer the step first. The desk's Contacted save offers it in both.
// The probe writes the studio's `knobs` settings row for the "set" half and puts back what it found (no row = it deletes its own); the lead
// tables its moves write are kept whole and put back, and every table is compared with how it was found.
// Run against `next start` on a scratch copy of the demo DB (+ <db>.studios/ for Urban Home) — never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-kn-kc.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const crypto = require('crypto')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-kn-kc.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || (/^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`)
const UH_DB = path.join(`${DB}.studios`, 'urban-home.db')
const esc = (q) => q.replace(/["$`\\]/g, (c) => `\\${c}`)
const sqlOn = (db, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${esc(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const jsonOn = (db, q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${db}" "${esc(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sql = (q) => sqlOn(DB, q)
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more).slice(0, 900)) } }
/** `ONLY=C13 node verify-kn-kc.cjs …` runs those blocks alone (the DB check always runs) */
const want = (id) => !process.env.ONLY || process.env.ONLY.split(',').includes(id)
const step = async (name, fn) => { if (!want(name.split(' ')[0])) return; console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }

/* ── the DB as found: every table hashed; the tables a visit stamps or a log's move writes, kept whole to put back ───────────────────────────── */
const TOUCHED = ['leads', 'lead_tasks', 'task_assignees', 'stage_logs', 'lead_assignees', 'lead_notes', 'lead_events', 'meetings', 'notifications', 'notification_outbox',
  'project_milestones', 'settings', 'members', 'studio_sessions', 'chat_reads']
const dbs = [DB, ...(fs.existsSync(UH_DB) ? [UH_DB] : [])]
const tablesOf = (db) => sqlOn(db, "select name from sqlite_master where type='table' and name not like 'sqlite_%' and name not like '__drizzle%' order by name").split('\n').filter(Boolean)
const hashOf = (db) => Object.fromEntries(tablesOf(db).map((t) => [t, crypto.createHash('md5').update(JSON.stringify(jsonOn(db, `select * from "${t}"`))).digest('hex')]))
const found = dbs.map((db) => ({ db, hash: hashOf(db), kept: TOUCHED.filter((t) => tablesOf(db).includes(t)).map((t) => [t, jsonOn(db, `select * from "${t}"`)]) }))
const putBack = () => {
  let n = 0
  for (const f of found) {
    let text = 'PRAGMA foreign_keys=OFF;\nBEGIN;\n', k = 0
    for (const [t, rows] of f.kept) {
      if (JSON.stringify(jsonOn(f.db, `select * from "${t}"`)) === JSON.stringify(rows)) continue
      k++; text += `DELETE FROM "${t}";\n`
      for (const r of rows) text += `INSERT INTO "${t}" (${Object.keys(r).map((c) => `"${c}"`).join(',')}) VALUES (${Object.values(r).map(lit).join(',')});\n`
    }
    text += 'COMMIT;\n'
    if (k) { const file = path.join(os.tmpdir(), `kn-kc-${process.pid}-${Date.now()}.sql`); fs.writeFileSync(file, text); try { execSync(`sqlite3 -cmd ".timeout 30000" "${f.db}" < "${file}"`) } finally { fs.unlinkSync(file) } }
    n += k
  }
  return n
}

/* ── the knob: the studio's `knobs` settings row, written beside whatever else the row holds and put back as found ─────────────────────────── */
const KNOB = 'leads.suggest_todos_after_log'
const KNOBS_FOUND = sql(`select value from settings where key = 'knobs'`)   // '' = no row (Demo Studio stores none)
const knobsObj = () => { try { const v = JSON.parse(KNOBS_FOUND || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {} } catch { return {} } }
const writeKnobs = (o) => (Object.keys(o).length
  ? sql(`insert into settings (key, value, updated_at) values ('knobs', '${JSON.stringify(o).replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
  : sql(`delete from settings where key = 'knobs'`))
/** `value` null = the knob unset (the standard) */
const setKnob = (value) => { const o = knobsObj(); delete o[KNOB]; if (value) o[KNOB] = value; writeKnobs(o) }

const QTABLE = '[role="table"][aria-label="Quotes"]', CTABLE = '[role="table"][aria-label="Contracts"]'
const LISTS = [
  { name: 'Apps › Quotes', url: '/quotes', table: QTABLE, clientCol: 'client', title: 'quote-row-title', client: 'quote-row-client', open: 'quote-open-lead', tab: 'quotes',
    facts: (db, id) => sqlOn(db, `select q.title || '|' || l.name || '|' || l.id from quotes q join leads l on l.id = q.lead_id where q.id = '${id}'`).split('|') },
  { name: 'Apps › Contracts', url: '/contracts', table: CTABLE, clientCol: 'lead', title: 'contract-row-title', client: 'contract-row-client', open: 'contract-open-lead', tab: 'contracts',
    facts: (db, id) => sqlOn(db, `select c.title || '|' || l.name || '|' || l.id from contracts c join leads l on l.id = c.lead_id where c.id = '${id}'`).split('|') },
]
const W = {
  1440: { viewport: { width: 1440, height: 1024 } },
  1280: { viewport: { width: 1280, height: 800 } },
  '1024t': { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true },
  '768t': { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true },
  390: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  '844x390': { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
  320: { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true },
}
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1300) => { await page.goto(BASE + url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const rect = (l) => l.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, width: r.width, height: r.height } })

/* a list's table as drawn: its heads in their order, each row's open press, title and client, and the band (fx13-f's measure: the frame's
   overflow and the band's shadow at rest) */
const readList = (page, sel, L) => page.evaluate(({ sel, L }) => {
  const t = document.querySelector(sel); if (!t || !t.getBoundingClientRect().width) return null
  const shown = (e) => !!e && e.getClientRects().length > 0
  const isBand = (el) => [...el.classList].some((c) => /table-core-module__\w+__band$/.test(c))
  let s = t.querySelector('[role="row"]')?.parentElement ?? t
  while (s && s !== document.body) { const ox = getComputedStyle(s).overflowX; if (ox === 'auto' || ox === 'scroll') break; s = s.parentElement }
  if (!s || s === document.body) s = t
  const rows = [...t.querySelectorAll('[role="row"][data-kb-row]')]
  return {
    heads: [...t.querySelectorAll('[role="columnheader"]')].filter(shown).map((h) => ({ col: h.getAttribute('data-col'), x: Math.round(h.getBoundingClientRect().left), w: Math.round(h.getBoundingClientRect().width) })).sort((a, b) => a.x - b.x),
    client: s.clientWidth, scroll: s.scrollWidth, shadow: [...t.querySelectorAll('[role="row"]')].filter((r) => isBand(r) && getComputedStyle(r, '::after').boxShadow !== 'none').length,
    rowTops: rows.slice(0, 3).map((r) => Math.round(r.getBoundingClientRect().top)), rowH: rows[0] ? Math.round(rows[0].getBoundingClientRect().height) : 0,
    rows: rows.map((r) => {
      const open = r.querySelector('[data-kb-open]'), title = r.querySelector(`[data-testid="${L.title}"]`), client = r.querySelector(`[data-testid="${L.client}"]`)
      return {
        id: r.getAttribute('data-kb-id'), openIs: open?.getAttribute('data-testid') ?? null, openIn: open?.closest('[data-col]')?.getAttribute('data-col') ?? null,
        openSays: open?.getAttribute('aria-label') ?? open?.textContent ?? '',
        title: shown(title) ? title.textContent.trim() : null, titleCut: shown(title) ? title.scrollWidth > title.clientWidth + 1 : null, titleX: shown(title) ? Math.round(title.getBoundingClientRect().left) : null,
        client: shown(client) ? client.textContent.trim() : null, clientCol: client?.getAttribute('data-col') ?? null, clientX: shown(client) ? Math.round(client.getBoundingClientRect().left) : null,
        clientCut: shown(client) ? [client, ...client.querySelectorAll('*')].some((e) => e.scrollWidth > e.clientWidth + 1) : null,
      }
    }),
  }
}, { sel, L: { title: L.title, client: L.client } })

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  const ctx = async (w, studio = 'demo') => {
    const c = await browser.newContext({ ...W[w], reducedMotion: 'reduce' })
    if (studio === 'uh') await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    /* this browser's own layouts never decide what a list opens on (each context starts clean; said once for the reader) */
    return c
  }
  const pageOf = async (c, tag) => { const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 160)}`)); return p }
  const dbOf = (studio) => (studio === 'uh' ? UH_DB : DB)
  const snackText = async (p) => (await p.locator('[data-om-snackbar] > *').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ')
  const waitFor = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 250)) } return false }
  const SUGGESTED = (p) => p.locator('[role="dialog"]').filter({ has: p.locator('[data-testid="suggested-row"]') })

  try {
    setKnob(null)
    /* ── C13 · the handoff's row, every studio ───────────────────────────────────────────────────────────────────────────────────────────────── */
    for (const studio of ['demo', ...(fs.existsSync(UH_DB) ? ['uh'] : [])]) {
      await step(`C13 · ${studio} · 1440: the title heads the row, the Client column at rest, the list fits its frame — no band at rest`, async () => {
        const c = await ctx(1440, studio); const page = await pageOf(c, `c13-${studio}-1440`)
        for (const L of LISTS) {
          await go(page, L.url); await page.mouse.move(720, 8); await page.waitForTimeout(400)
          const t = await readList(page, L.table, L)
          if (!t) { ok(false, `${L.name}: its table`); continue }
          const cols = t.heads.map((h) => h.col).filter((k) => k && k !== 'sel' && k !== 'actions')
          ok(cols[0] === 'title' && cols[1] === L.clientCol, `${L.name}: the Title column first, the Client column next to it at rest (${cols.join(' · ')})`, t.heads)
          ok(t.rows.length >= 4, `${L.name}: ${t.rows.length} rows listed`)
          let named = 0
          for (const r of t.rows) { const [title, lead] = L.facts(dbOf(studio), r.id); if (r.openIs === L.title && r.openIn === 'title' && r.title === title && r.client === lead && r.clientCol === L.clientCol && r.clientX > r.titleX) named++ }
          ok(named === t.rows.length, `${L.name}: every row's heading — its open press — is the record's title, its client in the Client cell (${named}/${t.rows.length})`, t.rows.slice(0, 2))
          ok(t.rows.every((r) => r.titleCut === false && r.clientCut === false), `${L.name}: no title and no client's name is cut`, t.rows.filter((r) => r.titleCut || r.clientCut).map((r) => [r.title, r.client]))
          ok(new Set(t.rows.map((r) => r.openSays)).size === t.rows.length && t.rows.every((r) => r.openSays.startsWith(r.title ?? '\u0000')), `${L.name}: each open press says which row it is, starting with the title it shows`, t.rows.slice(0, 2).map((r) => r.openSays))
          ok(t.scroll <= t.client + 1 && t.shadow === 0, `${L.name}: fits its frame (${t.scroll} in ${t.client}), no band shadow at rest`, { scroll: t.scroll, client: t.client, shadow: t.shadow })
          ok(await sideways(page) <= 0, `${L.name}: no sideways scroll on the page`)
          await shot(page, `c13-${studio}-1440-${L.tab}`)
          /* the row's ⋮ still opens the lead */
          const r0 = t.rows[0]; const [, , leadId] = L.facts(dbOf(studio), r0.id)
          const row = page.locator(`${L.table} [role="row"][data-kb-id="${r0.id}"]`)
          await row.hover(); await page.waitForTimeout(350)
          await row.getByRole('button', { name: /More/ }).last().click(); await page.waitForTimeout(450)
          const item = page.getByTestId(L.open)
          ok(await item.count() === 1, `${L.name}: the row's ⋮ carries the way to the lead (${L.open})`)
          if (await item.count()) { await item.click(); await settle(page, 1200); ok(new URL(page.url()).pathname === `/leads/${leadId}/${L.tab}`, `${L.name}: …and it opens the lead's ${L.tab} tab (${new URL(page.url()).pathname})`) }
          /* the title's press opens the record */
          await go(page, L.url)
          await page.locator(`${L.table} [role="row"][data-kb-id="${r0.id}"] [data-testid="${L.title}"]`).click(); await settle(page, 1200)
          ok(new URL(page.url()).pathname === `/${L.tab}/${r0.id}`, `${L.name}: the title opens the record (${new URL(page.url()).pathname})`)
          /* a lead's own tab: the title heads the row, no Client column — as it was */
          await go(page, `/leads/${leadId}/${L.tab}`); await page.mouse.move(720, 8); await page.waitForTimeout(300)
          const tab = await readList(page, L.table, L)
          const [t0] = tab?.rows[0] ? L.facts(dbOf(studio), tab.rows[0].id) : []
          const openText = await page.locator(`${L.table} [role="row"][data-kb-row] [data-kb-open]`).first().innerText().catch(() => '')
          ok(!!tab && !tab.heads.some((h) => h.col === L.clientCol) && tab.rows.every((r) => r.client === null) && openText.trim() === t0, `${L.name}: the lead's tab keeps its title and has no Client column`, tab?.heads.map((h) => h.col))
          ok(!!tab && tab.scroll <= tab.client + 1 && tab.shadow === 0, `${L.name}: …and still fits its frame, no band at rest (${tab?.scroll} in ${tab?.client})`)
        }
        await c.close()
      })
    }

    await step('C13 · the loader’s ghost draws the same columns at 1440 and the same cards at 390', async () => {
      for (const w of [1440, 390]) {
        for (const L of LISTS) {
          const c = await ctx(w)
          const p0 = await pageOf(c, `c13-real-${w}`); await go(p0, L.url); await p0.mouse.move(720, 8).catch(() => {})
          const real = await readList(p0, L.table, L)
          if (real) real.cardHs = await p0.locator(`${L.table} [role="row"][data-kb-row]`).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height))).catch(() => [])
          await p0.close()
          /* the reveal held (fx13-f's way): first paint reported far ahead, so PageReveal keeps the ghost up */
          await c.addInitScript(() => { const orig = performance.getEntriesByType.bind(performance); performance.getEntriesByType = function (t) { return t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : orig(t) } })
          const p = await pageOf(c, `c13-ghost-${w}`); await p.goto(BASE + L.url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(1500)
          const g = await p.evaluate(() => {
            const t = [...document.querySelectorAll('[data-band-fit]')][0]; if (!t) return null
            const box = (e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), w: Math.round(r.width), y: Math.round(r.top), h: Math.round(r.height) } }
            const cards = t.previousElementSibling ? [...t.previousElementSibling.children].map(box).filter((b) => b.h > 0) : []
            return { table: t.getBoundingClientRect().width > 0, heads: [...t.firstElementChild.children].map(box), rows: [...t.children].slice(1, 4).map(box), cards }
          })
          if (!g || !real) { ok(false, `${L.name} at ${w}: the ghost and the page`, { g: !!g, real: !!real }); await c.close(); continue }
          if (w === 1440) {
            /* (the sales demo 2026-12-02, a deliberate change) Apps › Quotes' Valid until rests below 1500 with a mouse, and the ghost hides it by its CSS media — a head that draws nothing is not a column */
            const gh = g.heads.filter((h) => h.w > 0).slice(0, real.heads.length)
            ok(g.table && g.heads.filter((h) => h.w > 0).length === real.heads.length + 1 && real.heads.every((h, i) => Math.abs(h.x - gh[i].x) <= 2 && Math.abs(h.w - gh[i].w) <= 2), `${L.name} at 1440: the ghost's columns are the page's (${real.heads.map((h) => h.col).join(' · ')}) and the pair's band`, { real: real.heads, ghost: g.heads })
            ok(g.rows.every((r, i) => Math.abs(r.y - real.rowTops[i]) <= 2 && Math.abs(r.h - real.rowH) <= 1), `${L.name} at 1440: its rows stand where the page's do`, { real: real.rowTops, ghost: g.rows.map((r) => r.y) })
          } else {
            ok(!g.table && g.cards.length > 0 && Math.abs(g.cards[0].y - real.rowTops[0]) <= 2 && (Math.abs(g.cards[0].h - real.rowH) <= 2 || (real.cardHs ?? []).some((h) => Math.abs(g.cards[0].h - h) <= 2)),   /* (the sales demo 2026-12-01, a deliberate change) a card is as tall as its story: the first quote is With client (a third line — sent · not opened · valid until), a signed one has two — the ghost draws a plain card, which one of the page's cards is */
             `${L.name} at 390: the ghost draws cards where the page's cards are (${g.cards[0]?.h} tall)`, { real: [real.rowTops[0], real.rowH], ghost: g.cards[0] })
          }
          await shot(p, `c13-ghost-${w}-${L.tab}`)
          await c.close()
        }
      }
    })

    await step('C13 · a touch tablet shows the Client column; a phone’s card leads with the client; 1280, 844 × 390 and 320 hold', async () => {
      for (const w of ['1024t', '768t', '844x390']) {
        const c = await ctx(w); const page = await pageOf(c, `c13-${w}`)
        for (const L of LISTS) {
          await go(page, L.url)
          const t = await readList(page, L.table, L)
          const cols = (t?.heads ?? []).map((h) => h.col).filter((k) => k && k !== 'sel' && k !== 'actions')
          ok(cols[0] === 'title' && cols[1] === L.clientCol && t.rows.every((r) => r.openIs === L.title && r.client), `${L.name} at ${w}: Title, then Client — the title the open press`, cols)
          ok(await sideways(page) <= 0, `${L.name} at ${w}: the page doesn't run sideways`)
          if (w !== '844x390') await shot(page, `c13-${w}-${L.tab}`)
        }
        await c.close()
      }
      { const c = await ctx(1280); const page = await pageOf(c, 'c13-1280')
        for (const L of LISTS) {
          await go(page, L.url); await page.mouse.move(640, 8); await page.waitForTimeout(300)
          const t = await readList(page, L.table, L)
          ok(!!t && t.shadow === 0 && t.rows.every((r) => r.openIs === L.title && r.client) && await sideways(page) <= 0, `${L.name} at 1280: the same row, no band at rest (${t?.scroll} in ${t?.client})`)
          await shot(page, `c13-1280-${L.tab}`)
        }
        await c.close() }
      for (const w of [390, 320]) {
        const c = await ctx(w); const page = await pageOf(c, `c13-${w}`)
        for (const L of LISTS) {
          await go(page, L.url)
          const cards = await page.getByTestId(L.tab === 'quotes' ? 'quote-card-name' : 'contract-card-name').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()))
          const first = await page.locator(`${L.table} [role="row"][data-kb-row]`).first().getAttribute('data-kb-id')
          const [, lead] = first ? L.facts(DB, first) : []
          ok(cards.length > 0 && cards[0] === lead, `${L.name} at ${w}: each card leads with its client, as before (${cards[0]})`)
          ok(await sideways(page) <= 0, `${L.name} at ${w}: nothing runs sideways`)
          if (w === 390) await shot(page, `c13-390-${L.tab}`)
        }
        await c.close()
      }
    })

    /* ── C16 · Suggested to-dos after a log, by the studio's knob ────────────────────────────────────────────────────────────────────────────── */
    const NEW_LEAD = () => jsonOn(DB, `select l.id, l.name from leads l where l.stage = 'New' and l.deleted_at is null and exists (select 1 from lead_assignees a where a.lead_id = l.id) and not exists (select 1 from projects p where p.lead_id = l.id) order by l.created_at limit 1`)[0]
    const CONTACTED_LEAD = () => jsonOn(DB, `select l.id, l.name from leads l where l.stage = 'Contacted' and l.deleted_at is null and exists (select 1 from lead_assignees a where a.lead_id = l.id) and not exists (select 1 from projects p where p.lead_id = l.id) and not exists (select 1 from meetings m where m.lead_id = l.id) order by l.created_at limit 1`)[0]
    const stageOf = (id) => sql(`select stage from leads where id = '${id}'`)
    /* the log sheet on a touch screen: New › Contact Log, a call back asked for tomorrow, Save */
    const sheetSave = async (w, tag) => {
      const lead = NEW_LEAD(); if (!lead) return { lead: null }
      const c = await ctx(w); const m = await pageOf(c, tag)
      const tap = async (loc) => { const l = loc.first(); await l.scrollIntoViewIfNeeded(); const r = await rect(l); await m.touchscreen.tap(r.left + r.width / 2, r.top + r.height / 2) }
      await go(m, `/leads/${lead.id}/notes`, 1500)
      await tap(m.locator('[data-kb="create"]').locator('visible=true')); await m.waitForTimeout(500)
      await tap(m.getByRole('menuitem').filter({ hasText: /log/i })); await m.getByTestId('log-sheet').waitFor({ timeout: 10000 }); await m.waitForTimeout(800)
      await tap(m.getByTestId('log-outcome').getByRole('radio').nth(1)); await m.waitForTimeout(400)   // the second outcome asks a call back
      const next = m.getByTestId('log-next').getByRole('radio')
      if (await next.count()) { await tap(next.nth(1)); await m.waitForTimeout(400) }
      const tasks0 = Number(sql(`select count(*) from lead_tasks where lead_id = '${lead.id}'`))
      await tap(m.getByTestId('log-save')); await m.waitForTimeout(900)
      return { lead, c, m, tap, tasks0 }
    }
    for (const w of [390, '768t']) {
      await step(`C16 · ${w} touch · the log sheet on a New lead: unset, the log saves and moves at once; set, Suggested to-dos first`, async () => {
        setKnob(null)
        const a = await sheetSave(w, `c16-${w}-unset`)
        if (!a.lead) { ok(false, 'a New lead with a member'); return }
        const moved = await waitFor(() => stageOf(a.lead.id) === 'Contacted')
        ok(moved && !(await SUGGESTED(a.m).isVisible().catch(() => false)), `unset (the standard): Save moves ${a.lead.name} to Contacted with no Suggested to-dos step ("${await snackText(a.m)}")`, { stage: stageOf(a.lead.id) })
        ok(!(await a.m.getByTestId('log-sheet').isVisible().catch(() => false)), '…and the sheet closes')
        ok(Number(sql(`select count(*) from lead_tasks where lead_id = '${a.lead.id}' and kind = 'Follow-up'`)) >= 1 && Number(sql(`select count(*) from lead_tasks where lead_id = '${a.lead.id}'`)) === a.tasks0 + 1, '…its call-back raised as the one to-do (the sheet’s own preset, Leads on the move)')
        await shot(a.m, `c16-${w}-unset-saved`)
        await a.c.close()
        putBack()
        setKnob('every_move')
        const b = await sheetSave(w, `c16-${w}-set`)
        const dlg = SUGGESTED(b.m)
        ok(await dlg.isVisible().catch(() => false) && stageOf(b.lead.id) === 'New', `set (every_move): Save offers Suggested to-dos first — ${b.lead.name} not moved yet`, { stage: stageOf(b.lead.id), snack: await snackText(b.m) })
        ok(await dlg.getByTestId('suggested-row').count() >= 1, '…the step lists its to-dos')
        await shot(b.m, `c16-${w}-set-suggested`)
        await b.c.close()
        setKnob(null)
      })
    }

    /* the desk's Move stage window */
    const openWizard = async (d, lead) => {
      await go(d, `/leads/${lead.id}`, 1600)
      await d.locator('[data-testid="header-primary"] button').first().click(); await d.waitForTimeout(900)
      const wiz = d.locator('[role="dialog"][aria-label="Move stage"]')
      const when = wiz.getByRole('button', { name: /^When/ }).first()
      const pickWhen = async () => {
        if (/\d/.test(await when.innerText().catch(() => ''))) return
        await when.click().catch(async () => { await wiz.getByText('When', { exact: true }).first().click() })
        await d.getByRole('button', { name: 'Today' }).click(); await d.getByRole('button', { name: 'Done' }).click(); await d.waitForTimeout(300)
      }
      return { wiz, pickWhen, save: async () => { await wiz.getByRole('button', { name: 'Save', exact: true }).click(); await d.waitForTimeout(900) } }
    }
    for (const value of [null, 'every_move']) {
      const says = value ?? 'unset'
      await step(`C16 · desk · ${says}: the Met save ${value ? 'offers Suggested to-dos first' : 'moves at once'}; the Contacted save offers them`, async () => {
        setKnob(value)
        const c = await ctx(1440); const d = await pageOf(c, `c16-desk-${says}`)
        /* Contacted — the step in both */
        const n = NEW_LEAD()
        if (!n) ok(false, 'a New lead for the Contacted save')
        else {
          const { wiz, pickWhen, save } = await openWizard(d, n)
          await wiz.getByRole('radio').first().click(); await d.waitForTimeout(200)   // How: the first channel
          await pickWhen()
          await wiz.getByRole('radiogroup').last().getByRole('radio').first().click().catch(async () => { await wiz.getByRole('radio', { name: 'Connected', exact: true }).click() }); await d.waitForTimeout(200)
          await save()
          ok(await SUGGESTED(d).isVisible().catch(() => false) && stageOf(n.id) === 'New', `${says}: the Contacted save offers Suggested to-dos first (nothing moved yet)`, { stage: stageOf(n.id) })
          if (value === null) await shot(d, 'c16-desk-unset-contacted-suggested')
        }
        /* Met */
        const l = CONTACTED_LEAD()
        if (!l) ok(false, 'a Contacted lead for the Met save')
        else {
          const { wiz, pickWhen, save } = await openWizard(d, l)
          await wiz.getByRole('combobox', { name: /Where/ }).first().click(); await d.getByRole('option').first().click(); await d.waitForTimeout(200)
          await pickWhen()
          await save()
          if (value) {
            ok(await SUGGESTED(d).isVisible().catch(() => false) && stageOf(l.id) === 'Contacted', `${says}: the Met save offers Suggested to-dos first — ${l.name} not moved yet`, { stage: stageOf(l.id) })
            await shot(d, 'c16-desk-set-met-suggested')
          } else {
            const moved = await waitFor(() => stageOf(l.id) === 'Met')
            ok(moved && !(await SUGGESTED(d).isVisible().catch(() => false)), `${says} (the standard): the Met save moves ${l.name} at once, no Suggested to-dos step`, { stage: stageOf(l.id) })
            await shot(d, 'c16-desk-unset-met-saved')
          }
        }
        await c.close()
        putBack(); setKnob(null)
      })
    }
  } finally {
    await browser.close()
    writeKnobs(knobsObj())   // the row as found (none found = none left)
    if (!KNOBS_FOUND) sql(`delete from settings where key = 'knobs'`)
    const n = putBack()
    const after = found.map((f) => ({ db: path.basename(f.db), moved: Object.entries(hashOf(f.db)).filter(([t, h]) => f.hash[t] !== h).map(([t]) => t) }))
    ok(after.every((a) => a.moved.length === 0), `the DB as found (${n} table${n === 1 ? '' : 's'} put back)`, after)
  }
  ok(errors.length === 0, 'no page errors', errors.slice(0, 4))
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
