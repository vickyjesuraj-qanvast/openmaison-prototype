// Round 15 (2026-11-27) — lane B: round 14's open calls 9 · 13 · 17 · 18 · 21, built as recommended (Vicky: "go ahead with as you recommend").
// One block per call, each asserting the rule as built:
//  C9  · a lead's tabs end with their create, as a project's views and the lead's To-dos tab: Files · Notes & logs · Quotes · Contracts · Meetings —
//        search · Filters · the columns · the view · "+ New … (▾)" · ⋮, the create wearing its "+" (desk) — at 1440, 1024 / 768 under a finger, 390,
//        and nothing runs sideways at 320; the places (Apps › Quotes · Contracts · Meeting Copilot) keep New in their page header and their toolbars
//        as they were
//  C13 · a money Needs row's title doesn't repeat the sum its row shows (a project's Payments and the Dashboard): the refund row's title carries no
//        "S$", its amount does
//  C17 · Meeting Copilot fits at a desk: Deal score rests at 1440 and 1280 (one tick in Column settings), Members rests below 1366, the table fits
//        its frame, Status's line and every place of 40 letters or fewer read whole; a phone's card keeps its deal score; a lead's Meetings keeps its
//        Deal score column
//  C18 · the floor plan's mark-up frame (the studio's and the client's) on a phone — 390, 320, 844 × 390 — draws its zoom bar under the plan, at
//        the caption's row end, off the plan; the desk and a tablet keep it over the plan's corner
//  C21 · Finance › Costs' own lists (purchase orders, bills, expenses, payments made) — and Client payments, To do — print this year's days without
//        the year and never break a record number at its hyphen, at 1440 · 1280 · 1024 sideways · 390
// Run against `next start` on a scratch copy of the demo DB (+ <db>.studios/ for Urban Home) — never local.db. What a visit stamps (a lead's
// seen mark, the portal's session, a plan's seen) is put back at the end, and every table is compared with how it was found.
// Usage: NODE_PATH=<repo>/node_modules node verify-c15b.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const crypto = require('crypto')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-c15b.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || (/^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`)
const UH_DB = path.join(`${DB}.studios`, 'urban-home.db')
const esc = (q) => q.replace(/["$`\\]/g, (c) => `\\${c}`)
const sqlOn = (db, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${esc(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const jsonOn = (db, q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${db}" "${esc(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sql = (q) => sqlOn(DB, q)
const one = (q) => sql(q).split('\n')[0] ?? ''
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more).slice(0, 900)) } }
/** `ONLY=C9,C13 node verify-c15b.cjs …` runs those blocks alone (the DB check always runs) */
const want = (id) => !process.env.ONLY || process.env.ONLY.split(',').includes(id)
const step = async (name, fn) => { if (!want(name.split(' ')[0])) return; console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }

/* ── the DB as found: every table's rows, hashed; the tables a visit may stamp, kept whole to put back ─────────────────────────────────────────── */
const TOUCHED = ['portal_sessions', 'portal_previews', 'homeowner_lead_links', 'homeowner_household_links', 'portal_bell_reads', 'notifications', 'chat_reads',
  'floor_plan_seen', 'lead_tasks', 'leads', 'project_updates', 'project_tickets', 'render_share_links', 'space_layout_shares', 'studio_sessions', 'lead_events', 'settings',
  'members']   // the Dashboard's visit stamps its member's dashboard_seen_at / dashboard_since_at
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
    if (k) { const file = path.join(os.tmpdir(), `c15b-${process.pid}-${Date.now()}.sql`); fs.writeFileSync(file, text); try { execSync(`sqlite3 -cmd ".timeout 30000" "${f.db}" < "${file}"`) } finally { fs.unlinkSync(file) } }
    n += k
  }
  return n
}

/* ── the demo's records ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const BEN = one(`select id from projects where number = 'P-2026-002' and deleted_at is null limit 1`)
const OLIVIA = one(`select id from leads where name = 'Olivia Martinez' and deleted_at is null limit 1`)   // New: quotes, contracts, files, notes on the lead itself
const KEVIN = one(`select id from leads where name = 'Kevin Ng' and deleted_at is null limit 1`)   // Met: a meeting on the lead
const CLIENT_PHONE = sql(`select phone from leads where id=(select lead_id from projects where id='${BEN}')`).replace(/\D/g, '').slice(-8)
const YY = `’${String(Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Singapore', year: 'numeric' }).format(new Date()))).slice(2)}`   // this year, as a list would print it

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
const box = async (loc) => ((await loc.count()) ? loc.first().boundingBox() : null)
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

;(async () => {
  if (!BEN || !OLIVIA || !KEVIN) { console.log('  ✗ the demo records are missing', { BEN, OLIVIA, KEVIN }); process.exit(1) }
  const browser = await chromium.launch()
  const errors = []
  const ctx = async (w, studio = 'demo') => {
    const c = await browser.newContext({ ...W[w], reducedMotion: 'reduce' })
    if (studio === 'uh') await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    return c
  }
  const pageOf = async (c, tag) => { const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 160)}`)); return p }

  /* the tab toolbar's pieces, by handle, on the search box's line (the box at a desk, its glyph under a finger) */
  const toolbarOf = (page) => page.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' }
    const main = document.querySelector('main') ?? document.body
    const search = [...main.querySelectorAll('[class*="toolbar-search-module"]')].find(vis)
    if (!search) return null
    const sr = search.getBoundingClientRect(), mid = sr.top + sr.height / 2
    const onLine = (el) => { const r = el.getBoundingClientRect(); return vis(el) && Math.abs(r.top + r.height / 2 - mid) <= 10 }
    const bar = search.closest('[class*="toolbar-module__"][class*="__bar"], [class*="tab-toolbar-module__"][class*="__bar"]') ?? search.parentElement?.parentElement ?? main
    const pick = (sel) => [...bar.querySelectorAll(sel)].filter(onLine).map((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), r: Math.round(r.right), plus: [...el.querySelectorAll('*')].some((k) => k.children.length === 0 && k.textContent.trim() === 'add') } })
    const elsewhere = [...document.querySelectorAll('[data-kb="create"]')].filter((el) => vis(el) && !bar.contains(el)).length   // a place's New, in its page header
    return { search: { x: Math.round(sr.left), r: Math.round(sr.right) }, create: pick('[data-kb="create"]'), filters: pick('[data-kb="filters"]'), view: pick('[data-kb="view"]'), columns: pick('button[aria-label="Column settings"]'), more: pick('button[aria-label="More options"]'), elsewhere }
  })

  try {
    /* ── C9 · a lead's tabs end with their create ───────────────────────────────────────────────────────────────────────────────────────────── */
    const TABS = [['files', OLIVIA], ['notes', OLIVIA], ['quotes', OLIVIA], ['contracts', OLIVIA], ['meetings', KEVIN]]
    for (const w of [1440, '1024t', '768t', 390]) {
      await step(`C9 · ${w} · a lead's tabs: search · tools · + New … · ⋮`, async () => {
        const c = await ctx(w); const page = await pageOf(c, `c9-${w}`)
        for (const [t, id] of TABS) {
          await go(page, `/leads/${id}/${t}`)
          const tb = await toolbarOf(page)
          const add = tb?.create.at(-1)
          const tools = tb ? [...tb.filters, ...tb.view, ...tb.columns] : []
          const more = tb?.more.at(-1)
          ok(!!tb && tb.create.length === 1 && !!add, `${t}: one create on the toolbar's line`, tb)
          if (!tb || !add) continue
          ok(add.x > tb.search.x, `${t}: the create follows the search`, tb)
          ok(tools.every((x) => add.x > x.x), `${t}: and Filters, the columns and the view`, tb)
          ok(!more || add.r <= more.x, `${t}: the ⋮ (where it stands) is last`, tb)
          if (w === 1440) ok(add.plus, `${t}: the create wears its "+", as its project twin's`, tb)
          if (w === 1440 || w === 390) await shot(page, `c9-${w}-lead-${t}`)
        }
        await c.close()
      })
    }
    await step('C9 · 320: no lead tab runs sideways', async () => {
      const c = await ctx(320); const page = await pageOf(c, 'c9-320')
      for (const [t, id] of TABS) { await go(page, `/leads/${id}/${t}`); ok(await sideways(page) <= 0, `${t}: no sideways scroll at 320`) }
      await shot(page, 'c9-320-lead-meetings')
      await c.close()
    })
    await step('C9 · the places keep New in their page header: Apps › Quotes · Contracts · Meeting Copilot', async () => {
      const c = await ctx(1440); const page = await pageOf(c, 'c9-places')
      for (const url of ['/quotes', '/contracts', '/meetings']) {
        await go(page, url)
        const tb = await toolbarOf(page)
        ok(!!tb && tb.create.length === 0 && tb.elsewhere >= 1, `${url}: no create on the toolbar's line, New in the page header`, tb)
      }
      await c.close()
      const p = await ctx(390); const phone = await pageOf(p, 'c9-places-390')
      for (const url of ['/quotes', '/contracts']) {
        await go(phone, url)
        const tb = await toolbarOf(phone)
        ok(!!tb && tb.create.length === 1 && tb.create[0].x < tb.search.x, `${url} at 390: its + glyph still leads the row (unchanged)`, tb)
      }
      await p.close()
    })

    /* ── C13 · a money row's title doesn't say its own sum ───────────────────────────────────────────────────────────────────────────────── */
    await step('C13 · Payments: the refund row says its sum once — in its amount', async () => {
      const c = await ctx(1440); const page = await pageOf(c, 'c13')
      await go(page, `/projects/${BEN}/money`)
      const more = page.getByTestId('money-needs-more')
      if (await more.count()) { await more.first().click(); await page.waitForTimeout(500) }
      const row = page.getByTestId('money-to-refund')
      ok(await row.count() === 1, 'the demo\'s refund row stands (Benjamin\'s credit note)')
      if (await row.count()) {
        const t = await row.first().evaluate((el) => ({ title: el.querySelector('[class*="needWords"]')?.textContent ?? '', amount: el.querySelector('[class*="needAmount"]')?.textContent ?? '' }))
        ok(/S\$/.test(t.amount), 'its amount shows the sum', t)
        ok(!/S\$|\d,\d{3}/.test(t.title) && /[A-Z]{2}-\d{4}-\d+/.test(t.title), 'its title names the client and the credit note, without the sum', t)
        await row.first().scrollIntoViewIfNeeded(); await shot(page, 'c13-1440-money-refund')
      }
      const credit = page.getByTestId('money-to-credit')
      if (await credit.count()) { const t = await credit.first().evaluate((el) => el.querySelector('[class*="needWords"]')?.textContent ?? ''); ok(!/S\$/.test(t), 'a billed-above row\'s title says no sum either', t) }
      await go(page, '/dashboard')
      const dash = page.locator('[data-testid="need-need-money-to-refund"]')
      if (await dash.count()) {
        const t = await dash.first().evaluate((el) => ({ title: el.querySelector('[class*="__title"]')?.textContent ?? '', text: el.textContent }))
        ok(!/S\$/.test(t.title) && /S\$/.test(t.text), 'the Dashboard\'s refund row: the title without the sum, the row with it', t)
      } else ok(true, 'the Dashboard holds no refund row today (nothing to compare)')
      await c.close()
    })

    /* ── C17 · Meeting Copilot fits at a desk ─────────────────────────────────────────────────────────────────────────────────────────────── */
    const copilot = (page) => page.getByTestId('meetings-table').evaluate((t) => {
      const heads = [...t.querySelectorAll('[role="columnheader"][data-col]')].map((h) => h.getAttribute('data-col'))
      const cutPlaces = [], cutWaits = []
      for (const cell of t.querySelectorAll('[role="cell"][data-col="where"]')) {
        for (const el of cell.querySelectorAll('span')) { if (el.children.length) continue; const txt = el.textContent.trim(); if (txt.length <= 40 && el.scrollWidth > el.clientWidth + 1) cutPlaces.push(txt) }
      }
      for (const el of t.querySelectorAll('[data-testid="meeting-waits"]')) if (el.scrollWidth > el.clientWidth + 1) cutWaits.push(el.textContent)
      return { heads, client: t.clientWidth, scroll: t.scrollWidth, cutPlaces, cutWaits }
    })
    for (const studio of ['demo', 'uh']) {
      for (const w of [1440, 1280]) {
        await step(`C17 · ${studio} · ${w} · Meeting Copilot`, async () => {
          const c = await ctx(w, studio); const page = await pageOf(c, `c17-${studio}-${w}`)
          await go(page, '/meetings')
          const m = await copilot(page)
          ok(!m.heads.includes('score'), 'Deal score rests at a desk', m.heads)
          ok(w === 1280 ? !m.heads.includes('people') : m.heads.includes('people'), w === 1280 ? 'Members rests below 1366' : 'Members shows at 1440', m.heads)
          ok(m.heads.includes('where') && m.heads.includes('status') && m.heads.includes('lead') && m.heads.includes('when'), 'Lead · When · Where · Status stay', m.heads)
          ok(m.scroll <= m.client + 1, 'the table fits its frame', m)
          ok(m.cutWaits.length === 0, 'Status\'s line reads whole', m.cutWaits)
          ok(m.cutPlaces.length === 0, 'every place of 40 letters or fewer reads whole', m.cutPlaces)
          await shot(page, `c17-${studio}-${w}-copilot`)
          if (w === 1440 && studio === 'demo') {
            await page.locator('button[aria-label="Column settings"]').first().click(); await page.waitForTimeout(700)
            const row = page.getByRole('dialog').getByText('Deal score', { exact: true })
            ok(await row.count() >= 1, 'Column settings lists Deal score — one tick brings it back')
            await shot(page, 'c17-demo-1440-columns'); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
          }
          await c.close()
        })
      }
    }
    await step('C17 · a phone\'s card keeps its deal score; a lead\'s Meetings keeps its column', async () => {
      const p = await ctx(390); const phone = await pageOf(p, 'c17-390')
      await go(phone, '/meetings')
      ok(await phone.getByTestId('meeting-score').count() > 0, 'a phone\'s Meeting Copilot card still says its deal score')
      await p.close()
      const c = await ctx(1440); const page = await pageOf(c, 'c17-lead')
      await go(page, `/leads/${KEVIN}/meetings`)
      const heads = await page.getByTestId('meetings-table').evaluate((t) => [...t.querySelectorAll('[role="columnheader"][data-col]')].map((h) => h.getAttribute('data-col')))
      ok(heads.includes('score') && heads.includes('people'), 'a lead\'s Meetings: Deal score and Members as before', heads)
      await c.close()
    })

    /* ── C18 · the mark-up frame's zoom bar under the plan on a phone ─────────────────────────────────────────────────────────────────────── */
    const markupGeometry = (page, caption) => page.evaluate((cap) => {
      const zoom = document.querySelector('[data-testid="plan-zoom"]')?.closest('[role="toolbar"]')
      const frame = document.querySelector('[data-testid="plan-markup-frame"]')
      const stage = frame?.querySelector('[role="img"]')
      const capEl = document.querySelector(`[data-testid="${cap}"]`)
      if (!zoom || !stage || !capEl) return null
      const z = zoom.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = capEl.getBoundingClientRect()
      return { inStage: stage.contains(zoom), inSlot: !!zoom.closest('[data-testid="plan-markup-zoom"]'), zTop: Math.round(z.top), zBottom: Math.round(z.bottom), zRight: Math.round(z.right), sBottom: Math.round(s.bottom),
        zMid: Math.round(z.top + z.height / 2), kTop: Math.round(k.top), kBottom: Math.round(k.bottom), kRight: Math.round(k.right), zLeft: Math.round(z.left), vw: document.documentElement.clientWidth }
    }, caption)
    const underThePlan = (g, tag) => {
      ok(!!g, `${tag}: the frame, the plan, its caption and its zoom bar`, g)
      if (!g) return
      ok(!g.inStage && g.inSlot, `${tag}: the zoom bar is off the plan, in the frame's row under it`, g)
      ok(g.zTop >= g.sBottom, `${tag}: it starts below the plan's bottom edge`, g)
      ok(g.zMid >= g.kTop - 2 && g.zMid <= g.kBottom + 26 && g.zLeft >= g.kRight - 1, `${tag}: on the caption's row, at its end`, g)
      ok(g.zRight <= g.vw, `${tag}: inside the screen`, g)
    }
    for (const w of [390, 320, '844x390']) {
      await step(`C18 · ${w} · the studio's mark-up frame`, async () => {
        const c = await ctx(w); const page = await pageOf(c, `c18-${w}`)
        await go(page, `/projects/${BEN}/floor-plan?markup=1`, 1800)
        underThePlan(await markupGeometry(page, 'plan-markup-caption'), `studio ${w}`)
        ok(await sideways(page) <= 0, `studio ${w}: no sideways scroll`)
        const body = await page.locator('[data-testid="plan-markup-frame"] > div').last().evaluate((b) => ({ scroll: b.scrollHeight, client: b.clientHeight })).catch(() => null)
        ok(!!body && body.scroll <= body.client + 1, `studio ${w}: the frame's body fits the screen — nothing scrolls to reach the zoom`, body)
        await shot(page, `c18-${w}-studio-markup`)
        await c.close()
      })
    }
    for (const w of [1440, '1024t']) {
      await step(`C18 · ${w} · the desk and a tablet keep the bar over the plan's corner`, async () => {
        const c = await ctx(w); const page = await pageOf(c, `c18-${w}`)
        await go(page, `/projects/${BEN}/floor-plan`, 1800)
        const inStage = await page.evaluate(() => { const z = document.querySelector('[data-testid="plan-zoom"]'); return z ? !!z.closest('[role="img"]') : null })
        ok(inStage === true, `${w}: the zoom bar sits over the plan, as before`, inStage)
        await c.close()
      })
    }
    for (const w of [390, '844x390']) {
      await step(`C18 · ${w} · the client portal's mark-up frame`, async () => {
        const c = await ctx(w); const page = await pageOf(c, `c18-portal-${w}`)
        await go(page, '/my/demo-studio/login')
        await page.locator('input[type="tel"]').tap(); await page.keyboard.type(CLIENT_PHONE, { delay: 20 })
        await page.getByRole('button', { name: 'Send me a code' }).tap(); await settle(page, 1200)
        await page.locator('[data-testid="portal-digit"]').first().tap(); await page.keyboard.type('482913', { delay: 20 })
        await page.getByRole('button', { name: 'Open my project' }).tap()
        await page.waitForURL((u) => !/\/login/.test(String(u)), { timeout: 15000 }).catch(() => {}); await settle(page)
        await go(page, '/my/demo-studio/floor-plan', 1500)
        const open = page.getByTestId('portal-plan-markup')
        ok(await open.count() > 0, `portal ${w}: Mark up stands`)
        if (await open.count()) { await open.first().tap(); await settle(page, 1500) }
        underThePlan(await markupGeometry(page, 'portal-plan-markup-caption'), `portal ${w}`)
        ok(await sideways(page) <= 0, `portal ${w}: no sideways scroll`)
        await shot(page, `c18-${w}-portal-markup`)
        await c.close()
      })
    }

    /* ── C21 · Finance's own lists: near days, whole record numbers ──────────────────────────────────────────────────────────────────────── */
    const finCheck = (page, yy) => page.evaluate((yy) => {
      const root = document.querySelector('main') ?? document.body
      const lists = [...root.querySelectorAll('[role="table"], [data-testid^="costs-"], [data-testid*="money-in"], [data-testid*="todo"]')]
      const scope = lists.length ? lists : [root]
      const years = [], broken = [], seen = new Set()
      const RE = /\b[A-Z]{1,4}(?:-\d+)+\b/g
      for (const l of scope) {
        const walker = document.createTreeWalker(l, NodeFilter.SHOW_TEXT)
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          if (seen.has(n)) continue; seen.add(n)
          const el = n.parentElement; if (!el) continue
          const r0 = el.getBoundingClientRect(); if (!r0.width || !r0.height) continue
          if (el.closest('[role="dialog"], [role="menu"]')) continue
          const text = n.textContent
          if (new RegExp(`\\d{1,2} [A-Z][a-z]{2} ${yy}`).test(text)) years.push(text.trim().slice(0, 60))
          for (const m of text.matchAll(RE)) {
            const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length)
            const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)))
            if (tops.size > 1) broken.push(m[0])
          }
        }
      }
      return { lists: lists.length, years, broken }
    }, yy)
    for (const w of [1440, 1280, '1024t', 390]) {
      await step(`C21 · ${w} · Finance › Costs, Client payments, To do`, async () => {
        const c = await ctx(w); const page = await pageOf(c, `c21-${w}`)
        for (const [url, name] of [['/company/finance/money-out', 'purchase orders'], ['/company/finance/money-out?kind=bills', 'supplier bills'], ['/company/finance/money-out?kind=expenses', 'expenses'], ['/company/finance/money-out?kind=paid', 'payments made'], ['/company/finance/money-in', 'client payments'], ['/company/finance/todo', 'to do']]) {
          await go(page, url, 1500)
          const m = await finCheck(page, YY)
          ok(m.years.length === 0, `${name}: no day carries this year's year (${YY})`, m.years.slice(0, 5))
          ok(m.broken.length === 0, `${name}: no record number breaks at its hyphen`, m.broken.slice(0, 5))
          if (name === 'purchase orders') await page.screenshot({ path: path.join(dir, `c21-${w}-pos.png`), fullPage: !W[w].isMobile }).catch(() => {})
        }
        ok(await sideways(page) <= 0, `${w}: no sideways scroll`)
        await c.close()
      })
    }
  } finally {
    await browser.close()
    const n = putBack()
    const after = found.map((f) => ({ db: path.basename(f.db), moved: Object.entries(hashOf(f.db)).filter(([t, h]) => f.hash[t] !== h).map(([t]) => t) }))
    ok(after.every((a) => a.moved.length === 0), `the DB as found (${n} stamped table${n === 1 ? '' : 's'} put back)`, after)
  }
  ok(errors.length === 0, 'no page errors', errors.slice(0, 4))
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
