// (Vicky's pending calls 2026-11-25 — round 12, lane D, REG-6600…6603; his "answered everything check do it accordingly") Args: <port> <scratch.db>
// <shots>. Each call asserted as the rule it builds, in both studios where it shows:
//   R10-16 · Settings › Menu's Apps row says its tools still open from a lead or a project; unticked for Designers, a Designer's rail has no Apps
//            and Quote X-Ray and the AI Visualizer still open from their address, no gate
//   R10-18 · one studio mark: the demo's rail block and the phone's avatar corner wear the brand kit's arch (/demo-studio/logo.svg), as its portal
//            does — never the mocked cube; a demo kit with no logo wears its initial; Urban Home Design keeps its "U"
//   R10-23 · the Dashboard's greeting says what needs your attention without the figure (the Needs card's head keeps it), for an Owner, a
//            Designer and Accounting, on a phone, and in the page's ghost
//   R9-31  · Since you were last here: "Open the n in Leads" carries the exact moment (`?since=<ms>`), the listing holds exactly the n — a lead
//            added the same day before the mark stays out — and its pill names the moment; an old `date=custom&start=` link still filters by
//            the day; a pick from the pill lets the moment go; the pill fits a phone
// It puts back what it changes (the standing member, every member's Dashboard marks, the menu and brand settings, the one lead it moves).
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const path = require('path'), fs = require('fs')
const [PORT = '4096', DB = process.env.DB, OUT = process.env.OUT || '/tmp'] = process.argv.slice(2)
const BASE = `http://localhost:${PORT}`
fs.mkdirSync(OUT, { recursive: true })
const UH = `${path.resolve(DB)}.studios/urban-home.db`
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: q }).toString().trim()
let pass = 0, fail = 0
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗', m, d === undefined ? '' : `— ${typeof d === 'string' ? d : JSON.stringify(d)}`) } }
const settle = (p, ms = 900) => p.waitForTimeout(ms)
async function go(p, url, ms = 1300) {
  await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {})
  await settle(p, ms)
  for (const t of ['Got it', 'Not now']) { const l = p.getByRole('button', { name: t, exact: true }); if (await l.count().catch(() => 0)) await l.first().click({ timeout: 800 }).catch(() => {}) }
  await p.mouse.move(1430, 1010).catch(() => {})
}
const shot = (p, n, full = false) => p.screenshot({ path: path.join(OUT, `pc12-d-${n}.png`), fullPage: full }).catch(() => {})
const text = (l) => l.innerText({ timeout: 3000 }).catch(() => '')
const asMember = (id) => sql(`update members set is_you = case when id = '${id}' then 1 else 0 end;`)
const listRows = (p) => p.locator('[role="table"][aria-label="Leads"] [role="row"][data-kb-row]').count()
/* the leads listing's scope pill: the toolbar's first menu button that ends in "· n" */
const pillText = (p) => p.evaluate(() => { const ls = [...document.querySelectorAll('button[aria-haspopup="menu"] > [class*="label"]')].map((x) => (x.textContent || '').replace(/\s+/g, ' ').trim()); return ls.find((t) => /·\s*\d+$/.test(t)) ?? '' })
/** the start of a moment's day on this machine's clock — the browser's, as the listing's day filter reads it (`parseDMY`, local midnight) */
const dayStartOf = (sec) => { const d = new Date(sec * 1000); d.setHours(0, 0, 0, 0); return Math.floor(d.getTime() / 1000) }

;(async () => {
  const you0 = sql(`select id from members where is_you = 1;`) || 'dane'
  const marks0 = sql(`select id || '|' || coalesce(dashboard_seen_at, 'null') || '|' || coalesce(dashboard_since_at, 'null') from members;`).split('\n').filter(Boolean)
  const menu0 = sql(`select value from settings where key = 'menu';`)
  const brand0 = sql(`select value from settings where key = 'brand';`)
  const putMenu = (v) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: `insert into settings (key, value, updated_at) values ('menu', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value;` })
  let moved = null   // [leadId, created_at] put back at the end
  const b = await chromium.launch()
  const errs = []
  const ctx = async (o = {}, cookies = []) => {
    const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, ...o })
    await c.addInitScript(() => { try { localStorage.setItem('om.rail.expanded', '1'); localStorage.setItem('om.kb.tipsSeen', '1') } catch {} })
    if (cookies.length) await c.addCookies(cookies.map((x) => ({ ...x, url: BASE })))
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)))
    return { c, p }
  }
  const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
  try {
    asMember('dane')

    // ── R10-16 · the Apps row ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('R10-16 · Settings › Menu’s Apps row')
    {
      const { c, p } = await ctx()
      await go(p, '/settings?section=menu', 1800)
      const row = p.getByTestId('menu-row-tools')
      const words = await text(row)
      ok(/Its tools still open from a lead or a project/.test(words), 'the Apps row says its tools still open from a lead or a project', words.replace(/\s+/g, ' ').slice(0, 120))
      await row.scrollIntoViewIfNeeded().catch(() => {}); await settle(p, 300)
      await shot(p, 'r10-16-apps-row')
      await c.close()
      /* unticked for Designers: the panel goes from her rail, the tools still open */
      putMenu(JSON.stringify({ roles: { tools: { Designer: false } } }))
      const O = await ctx()
      await go(O.p, '/settings?section=menu', 1800)
      const tick = O.p.getByTestId('menu-tick-tools-Designer')
      ok(await tick.count() === 1 && !(await tick.isChecked().catch(() => true)) && /Its tools still open/.test(await text(O.p.getByTestId('menu-row-tools'))), 'unticked for Designers, the row keeps its line')
      await shot(O.p, 'r10-16-apps-unticked')
      await O.c.close()
      asMember('sarah')
      const D = await ctx()
      await go(D.p, '/leads', 1800)
      ok(await D.p.locator('[data-place="tools"]').count() === 0, 'a Designer’s rail has no Apps')
      for (const [url, name] of [['/quote-x-ray', /X-Ray/], ['/visualizer', /Visualizer/]]) {
        await go(D.p, url, 1800)
        const gate = await D.p.getByTestId('access-gate').count()
        ok(gate === 0 && new URL(D.p.url()).pathname === url && name.test(await text(D.p.locator('h1').first())), `…and ${url} still opens for her`, { gate, at: D.p.url().replace(BASE, ''), h1: await text(D.p.locator('h1').first()) })
      }
      await D.c.close()
      asMember('dane')
      if (menu0) putMenu(menu0); else sql(`delete from settings where key = 'menu';`)
    }

    // ── R10-18 · one studio mark ──────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('R10-18 · one studio mark')
    {
      const { c, p } = await ctx()
      await go(p, '/leads', 1800)
      const block = p.getByTestId('studio-block')
      const src = await block.locator('img').first().getAttribute('src').catch(() => null)
      ok(src === '/demo-studio/logo.svg', 'the demo’s rail block wears its brand kit’s arch', src)
      ok(await p.locator('img[src*="avatar-studio"]').count() === 0, '…and the mocked cube is drawn nowhere')
      ok(await block.getByTestId('studio-mark').count() === 1, '…drawn by the one piece (StudioMarkTile)')
      await block.scrollIntoViewIfNeeded().catch(() => {})
      await p.locator('[data-testid="studio-block"]').screenshot({ path: path.join(OUT, 'pc12-d-r10-18-rail-block.png') }).catch(() => {})
      await shot(p, 'r10-18-rail')
      /* the portal's own mark is the same picture */
      await go(p, '/my/demo-studio', 1500)
      ok(await p.locator('img[src="/demo-studio/logo.svg"]').count() >= 1, 'the demo’s portal wears the same arch')
      await c.close()
      const P = await ctx(phone)
      await go(P.p, '/leads', 1800)
      const corner = await P.p.getByTestId('phone-studio-mark').locator('img').first().getAttribute('src').catch(() => null)
      ok(corner === '/demo-studio/logo.svg', 'the phone’s avatar corner wears the arch', corner)
      await P.p.getByTestId('phone-avatar').screenshot({ path: path.join(OUT, 'pc12-d-r10-18-phone-avatar.png') }).catch(() => {})
      await shot(P.p, 'r10-18-phone')
      await P.c.close()
      /* a demo kit with no logo: its initial, in the rail and on the phone */
      sql(`update settings set value = json_set(value, '$.kit.logo', json('null')) where key = 'brand';`)
      const N = await ctx()
      await go(N.p, '/leads', 1500)
      ok(await N.p.getByTestId('studio-block').locator('img').count() === 0 && (await text(N.p.getByTestId('studio-mark'))).trim() === 'D', 'a kit with no logo: the house initial “D”', await text(N.p.getByTestId('studio-mark')))
      await N.c.close()
      execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: `update settings set value = '${brand0.replace(/'/g, "''")}' where key = 'brand';` })
      if (fs.existsSync(UH)) {
        const U = await ctx({}, [{ name: 'om_open_studio', value: 'urban-home' }])
        await go(U.p, '/leads', 1800)
        const ub = U.p.getByTestId('studio-block')
        ok(await ub.locator('img').count() === 0 && (await text(ub.getByTestId('studio-mark'))).trim() === 'U', 'Urban Home Design keeps its “U”', await text(ub))
        await U.p.locator('[data-testid="studio-block"]').screenshot({ path: path.join(OUT, 'pc12-d-r10-18-uh-block.png') }).catch(() => {})
        await U.c.close()
        const UP = await ctx(phone, [{ name: 'om_open_studio', value: 'urban-home' }])
        await go(UP.p, '/leads', 1800)
        ok((await text(UP.p.getByTestId('phone-studio-mark'))).trim() === 'U' && await UP.p.getByTestId('phone-studio-mark').locator('img').count() === 0, '…on the phone’s avatar too')
        await UP.c.close()
      } else console.log('  · no Urban Home Design beside this copy — its steps skipped')
    }

    // ── R10-23 · the greeting without its figure ──────────────────────────────────────────────────────────────────────────────────────────
    console.log('R10-23 · the greeting says it without the figure')
    const RIGHT = /^(Things need your attention|Something needs your attention|You’re all caught up)$/   // (Vicky's fixes 2026-11-26, a deliberate change) "Things need your attention"
    for (const [who, label] of [['dane', 'Owner'], ['sarah', 'Designer'], ['priya', 'Accounting']]) {
      asMember(who)
      const { c, p } = await ctx()
      await go(p, '/dashboard', 2200)
      if (new URL(p.url()).pathname !== '/dashboard') { console.log(`  · ${label} doesn’t land on the Dashboard (${p.url().replace(BASE, '')}) — skipped`); await c.close(); continue }
      const said = (await text(p.getByTestId('greeting-needs'))).replace(/\s+/g, ' ').trim()
      const head = Number((await text(p.locator('section[data-card="needs"]').first().getByTestId('needs-count').first())).replace(/[^0-9]/g, '') || 0)
      const want = head === 0 ? 'You’re all caught up' : head === 1 ? 'Something needs your attention' : 'Things need your attention'   // (Vicky's fixes 2026-11-26, a deliberate change) "Things need your attention"
      ok(RIGHT.test(said) && !/\d/.test(said) && said === want, `${label}: “${said}” — the card’s head keeps the figure (${head})`, { said, head })
      if (who === 'dane') await shot(p, 'r10-23-owner-1440')
      await c.close()
    }
    asMember('dane')
    {
      const P = await ctx(phone)
      await go(P.p, '/dashboard', 2200)
      const said = (await text(P.p.getByTestId('greeting-needs'))).replace(/\s+/g, ' ').trim()
      ok(RIGHT.test(said), `the phone’s greeting: “${said}”`)
      await shot(P.p, 'r10-23-phone')
      await P.c.close()
      /* the page's ghost (its streamed loader) says the same sentence, never "51 need your attention" */
      const G = await ctx()
      const html = await G.p.request.get(`${BASE}/dashboard`).then((r) => r.text()).catch(() => '')
      ok(/Things need your attention|You’re all caught up/.test(html) && !/51 need your attention/.test(html), 'the ghost draws the sentence without the figure')   // (Vicky's fixes 2026-11-26, a deliberate change) "Things need your attention"
      await G.c.close()
    }

    // ── R9-31 · the Since door carries the moment ─────────────────────────────────────────────────────────────────────────────────────────
    console.log('R9-31 · Since: the door carries the exact moment')
    {
      /* the newest two leads come in after Dane's mark; a third is moved to the same studio day, before the mark — the day filter took it too */
      const L = sql(`select id || '|' || created_at from leads where deleted_at is null and direct = 0 order by created_at desc limit 3;`).split('\n').map((l) => { const [id, at] = l.split('|'); return { id, at: Number(at) } })
      const now = Math.floor(Date.now() / 1000)
      const mark = L[1].at - 60
      const dayStart = dayStartOf(mark)
      const before = Math.max(dayStart + 60, mark - 3600)
      if (L.length < 3 || now - mark >= 7 * 86400 - 120 || before >= mark) { console.log('  · the base has no room for the scenario (newest leads a week old, or the mark at midnight) — skipped', { mark, now }); }
      else {
        moved = [L[2].id, L[2].at]
        sql(`update leads set created_at = ${before} where id = '${L[2].id}';`)
        sql(`update members set dashboard_seen_at = ${mark}, dashboard_since_at = ${mark} where id = 'dane';`)
        const after = Number(sql(`select count(*) from leads where deleted_at is null and direct = 0 and created_at > ${mark};`))
        const sameDay = Number(sql(`select count(*) from leads where deleted_at is null and direct = 0 and created_at >= ${dayStart};`))
        console.log(`  · mark ${new Date(mark * 1000).toISOString()} · ${after} after it · ${sameDay} since the day began`)
        const { c, p } = await ctx()
        await go(p, '/dashboard', 2200)
        await p.getByTestId('since-link').click(); await settle(p, 700)
        const chip = p.getByTestId('since-leads').first()
        const n = Number(await chip.getAttribute('data-count').catch(() => 'NaN'))
        ok(n === after && after >= 2, `the chip counts the ${after} added after the mark`, n)
        const all = chip.getByTestId('since-all')
        const allWords = (await text(all)).trim()
        ok(/^Open the \d+ in Leads$/.test(allWords), `its door: “${allWords}”`)
        await shot(p, 'r9-31-since-menu')
        await all.locator('[role="menuitem"]').first().click().catch(() => all.click())
        await p.waitForURL(/\/leads/, { timeout: 15000 }).catch(() => {}); await settle(p, 1800)
        const u = new URL(p.url())
        ok(u.searchParams.get('since') === String(mark * 1000) && u.searchParams.get('scope') === 'all' && !u.searchParams.get('date') && u.searchParams.get('from') === '/dashboard', 'the door carries the exact moment, on All leads, with the way back', u.search)
        const rows = await listRows(p)
        ok(rows === n, `the listing holds exactly the ${n} (the day held ${sameDay})`, { rows, sameDay })
        const pill = await pillText(p)
        ok(/^Added since (Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} [A-Z][a-z]{2} · \d{1,2}:\d{2} (AM|PM) · \d+$/.test(pill) && pill.endsWith(`· ${n}`), `the pill names the moment: “${pill}”`)
        await shot(p, 'r9-31-listing-1440')
        /* a pick from the pill lets the moment go */
        const pillBtn = p.locator('button[aria-haspopup="menu"]').filter({ hasText: /^Added since/ }).first()
        await pillBtn.click(); await settle(p, 600)
        await p.getByRole('menuitemradio', { name: /All leads/ }).or(p.getByRole('menuitem', { name: /All leads/ })).first().click().catch(() => {}); await settle(p, 900)
        const rowsAll = await listRows(p)
        ok(rowsAll > n && !/since=/.test(p.url()), `All leads from the pill lets it go: ${rowsAll} rows`, p.url().replace(BASE, ''))
        await c.close()
        /* an old link's day filter still works */
        const O = await ctx()
        const d = new Date(mark * 1000)
        await go(O.p, `/leads?scope=all&date=custom&start=${encodeURIComponent(`${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`)}`, 1800)
        const old = await listRows(O.p)
        ok(old === sameDay, `an old date=custom&start= link still filters by the day (${old} = ${sameDay})`)
        await O.c.close()
        /* the phone: the pill's narrow words, whole */
        for (const [w, h] of [[390, 844], [320, 720]]) {
          const P = await ctx({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
          await go(P.p, `/leads?scope=all&since=${mark * 1000}&from=%2Fdashboard`, 1800)
          const fit = await P.p.evaluate(() => {
            const b = [...document.querySelectorAll('button[aria-haspopup="menu"]')].find((x) => /^Added /.test((x.getAttribute('aria-label') || '').trim()))
            const s = b ? b.querySelector('[class*="short"]') : null
            return { label: b ? b.getAttribute('aria-label') : null, short: s ? s.textContent : null, cut: s ? s.scrollWidth > s.clientWidth + 1 : null, wide: document.scrollingElement.scrollWidth > window.innerWidth + 1, right: b ? Math.round(b.getBoundingClientRect().right) : null }
          })
          ok(!!fit.short && /^Added (since .+|this week) · \d+$/.test(fit.short) && fit.cut === false && !fit.wide && (fit.right ?? 9999) <= w, `${w}: the pill says “${fit.short}”, whole, nothing wider than the screen`, fit)
          await shot(P.p, `r9-31-phone-${w}`)
          await P.c.close()
        }
      }
    }
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', String(e).slice(0, 400))
  } finally {
    if (moved) sql(`update leads set created_at = ${moved[1]} where id = '${moved[0]}';`)
    for (const line of marks0) { const [id, seen, since] = line.split('|'); sql(`update members set dashboard_seen_at = ${seen}, dashboard_since_at = ${since} where id = '${id}';`) }
    if (menu0) putMenu(menu0); else sql(`delete from settings where key = 'menu';`)
    if (brand0) execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: `update settings set value = '${brand0.replace(/'/g, "''")}' where key = 'brand';` })
    asMember(you0)
    await b.close()
  }
  ok(errs.length === 0, 'no page errors', errs.slice(0, 3))
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
