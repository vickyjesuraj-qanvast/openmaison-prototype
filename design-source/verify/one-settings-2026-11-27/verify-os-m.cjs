// One Settings (2026-11-27) — lane M, the menu. Vicky picked Option B for every studio and marked all 15 calls "as recommended"
// (https://claude.ai/artifact/7bLTCcWrykmiwLHnMRAf8J). The rules this probe asserts — handles and rules, not display words where a rule will do:
//   C10  Finance and Reports are places of their own: on OpenMaison's menu after Marketplace, before Settings; in a studio's saved menu (Urban
//        Home's) they take Company's place and Company's ticks at read time — on/off, roles, dot — so nobody reaches more or less than before
//        (every role's reach over a fixed list of addresses equals the base's, `os-m-reach-base.json`, taken on the base build e55693bb)
//   C1·C2 Company's item (key `company`) reads Settings, in Company's place, with no panel; Settings stays in the studio menu above Sign out
//   C3   its door: the row this browser last opened, else Profile (a member who can't open Profile: `/settings`); on a phone the list
//   C13  G then S takes the door, G then F Finance, G then R Reports (new, listed only for a role that opens Reports)
//   C14  Urban Home's knob keeps Settings off the menu: the studio menu holds Marketplace, then ONE Settings row (with what waits there), and the
//        studio block wears Settings' dot; Finance and Reports sit on their menu in Company's place; the knob's words "Marketplace and Settings"
//   C15  Accounting's and Marketing's phone docks are the base's
//   the dots: Settings' = templates awaiting + Price book proposals + AI credits asks (the records'); Finance's = Finance's own Approvals figure
//   Settings › Menu: Settings / Finance / Reports rows with ticks and ⋮; "In the studio menu" never lists Settings twice; a nudge keeps the studio
//   menu's places where they are stored; See it as draws the new rail
// (Studio menu 2026-11-28, a deliberate change — REG-7194, Vicky: "I just want one [Settings] and that should be inside the popover … remove from
// the sidebar. Also, move the marketplace and report inside the popover window") EVERY studio: Settings (Company's key), Marketplace and Reports
// leave the rail, the phone's dock and More for the studio menu — Your profile · Marketplace · Reports · Settings · Sign out, its Settings row
// wearing what waits there, the studio block (the phone's avatar) its count; Finance stays on the rail; Settings › Menu lists the three under "In
// the studio menu"; the knob is retired. Who reaches what (step 0) is unchanged — only where the doors sit.
// Writes: `members.is_you` of each studio (put back), the demo's `menu` row (only while a step needs a saved menu — removed after, it had none)
// and Urban Home's `menu` row (a nudge — put back byte for byte). Never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-os-m.cjs <port> <scratch.db> [shotDir]      (OS_M_WRITE_REACH=1: write the base table instead)
const { chromium, request } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-os-m.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const UH_DB = `${DB}.studios/urban-home.db`
const REACH_FILE = path.join(__dirname, 'os-m-reach-base.json')
const WRITE = process.env.OS_M_WRITE_REACH === '1'
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (db) => (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const demo = sqlOn(DB), uh = sqlOn(UH_DB)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1100) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms)
  for (const t of ['Got it', 'Not now']) { const b = page.getByRole('button', { name: t }); if (await b.count()) await b.first().click().catch(() => {}) } }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const here = (page) => { const u = new URL(page.url()); return `${u.pathname}${u.search}` }

/* who each role is, in each studio (the base's members), and who the studio was before the probe */
const STUDIOS = { demo: { run: demo, uh: false }, uh: { run: uh, uh: true } }
const ROLES = ['Owner', 'Admin', 'Manager', 'Designer', 'Marketing', 'Accounting']
const memberOf = (run, role) => run(`select id from members where role = '${role}' and is_active = 1 order by id limit 1`)
const YOU0 = { demo: demo(`select id from members where is_you = 1`), uh: uh(`select id from members where is_you = 1`) }
const asRole = (s, role) => STUDIOS[s].run(`update members set is_you = (id = '${memberOf(STUDIOS[s].run, role)}')`)
const putBack = () => { for (const s of ['demo', 'uh']) STUDIOS[s].run(`update members set is_you = (id = '${YOU0[s]}')`) }
const MENU0 = { demo: demo(`select value from settings where key = 'menu'`), uh: uh(`select value from settings where key = 'menu'`) }
const putMenu = (run, v) => { if (v) run(`insert into settings (key, value, updated_at) values ('menu', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); else run(`delete from settings where key = 'menu'`) }

/* the addresses whose reach must not move (Company's pages, Finance's and Reports', Settings' modules and a few places around them) */
const ADDRESSES = ['/company/profile', '/company/members', '/company/plan', '/company/portal', '/company/integrations', '/company/questionnaire', '/company/templates/quotes',
  '/company/templates/brand', '/company/price-book', '/company/materials', '/company/finance', '/company/finance/vendors', '/company/finance/commissions', '/company/reports',
  '/company/reports/leads', '/company/reports/finance', '/settings', '/settings?section=menu', '/settings?section=leads', '/settings?section=finance', '/marketplace',
  '/dashboard', '/leads', '/tasks', '/qanvast-ops', '/profile']

/* the rail, as drawn: each place's key, name, address, popup, mark, key and dot */
const rail = (page) => page.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="Workspace"]')
  if (!nav) return { items: [], names: [] }
  const w = (e) => { const c = e.cloneNode(true); c.querySelectorAll('.msr, .mso').forEach((x) => x.remove()); return (c.textContent ?? '').trim() }   // a place's words, its glyph's ligature left out
  const items = [...nav.querySelectorAll('[data-place]')].map((e) => ({ key: e.getAttribute('data-place'), label: w(e), aria: e.getAttribute('aria-label') ?? '', href: e.getAttribute('href'), popup: e.getAttribute('aria-haspopup'), current: e.getAttribute('aria-current'), kb: e.getAttribute('data-kb'), dot: !!e.querySelector('[data-badge]') }))
  const names = [...nav.querySelectorAll('a, button')].filter((e) => e.getAttribute('data-testid') !== 'studio-block').map((e) => (e.getAttribute('aria-label') ?? e.textContent ?? '').trim())
  return { items, names }
})
const countIn = (aria, name) => { const m = new RegExp(`^${name} \\((\\d+) approvals?\\)`).exec(aria ?? ''); return m ? Number(m[1]) : 0 }
const studioMenuIds = (page) => page.$$eval('[role="menu"] [data-testid], [role="dialog"] [data-testid]', (els) => els.map((e) => e.getAttribute('data-testid')).filter((t) => /^(studio-menu-(company|marketplace|reports)|open-settings|sign-out|open-profile)$/.test(t)))   // (Studio menu 2026-11-28, a deliberate change) Reports too
const HELD = ['open-settings', 'studio-menu-reports', 'studio-menu-marketplace', 'sign-out']   // (Studio menu 2026-11-28, a deliberate change) every studio's studio menu, after Your profile — (r19 2026-12-03, a deliberate change — REG-8197) by frequency: Settings · Reports · Marketplace
const lastRow = (page, v) => page.evaluate((x) => { if (x === null) localStorage.removeItem('om.settings.last'); else localStorage.setItem('om.settings.last', x) }, v)
const gated = (page) => page.locator('[data-testid="access-gate"]').count().then((n) => n > 0)
const waitAway = async (page, from) => { await page.waitForURL((u) => `${u.pathname}${u.search}` !== from, { timeout: 10000 }).catch(() => {}); await settle(page, 600) }

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const ctx = async (o = {}) => {
    const { inUh, ...rest } = o
    const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...rest })
    if (inUh) await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return { c, p }
  }
  /* what the base must equal: each role's reach in each studio, the Owner's approvals on Company, the books' phone docks */
  const collect = async () => {
    const out = { reach: {}, approvals: {}, docks: {} }
    for (const s of ['demo', 'uh']) {
      const rq = await request.newContext({ baseURL: BASE, extraHTTPHeaders: STUDIOS[s].uh ? { cookie: 'om_open_studio=urban-home' } : {} })
      for (const role of ROLES) {
        asRole(s, role)
        for (const a of ADDRESSES) {
          const r = await rq.get(a, { maxRedirects: 10 })
          const u = new URL(r.url()), html = await r.text()
          out.reach[`${s}|${role}|${a}`] = `${u.pathname}${u.search} ${/data-testid="access-gate"/.test(html) ? 'GATE' : 'open'}`
        }
      }
      await rq.dispose()
      asRole(s, 'Owner')
      const D = await ctx({ inUh: STUDIOS[s].uh }); await go(D.p, '/leads')
      out.approvals[s] = await D.p.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="Workspace"]')
        const a = [...nav.querySelectorAll('a, button')].map((e) => e.getAttribute('aria-label') ?? '')
        const block = document.querySelector('[data-testid="studio-block"]')?.getAttribute('aria-label') ?? ''
        const num = (re, t) => { const m = re.exec(t); return m ? Number(m[1]) : 0 }
        return a.reduce((n, t) => n + num(/^(?:Company|Settings|Finance) \((\d+) approvals?\)/, t), 0) + num(/\((?:Company|Settings): (\d+) approvals?\)/, block)
      })
      await D.c.close()
      for (const role of ['Accounting', 'Marketing']) {
        asRole(s, role)
        const P = await ctx({ inUh: STUDIOS[s].uh, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await go(P.p, '/tasks')
        out.docks[`${s}|${role}`] = await P.p.$$eval('nav[aria-label="Primary"] > a, nav[aria-label="Primary"] > button', (els) => els.map((e) => (e.textContent ?? '').trim()))
        await P.c.close()
      }
      /* each studio back on its own member before the next is read — (found 2026-11-27, on the base too) a redirect inside Urban Home Design
         (/company/finance → its To do) gates by the DEMO's member, so the demo's View as must not leak into the other studio's reach */
      putBack()
    }
    return out
  }

  try {
    if (WRITE) {
      const t = await collect()
      fs.writeFileSync(REACH_FILE, JSON.stringify({ taken: 'the base build e55693bb (One Settings 2026-11-27, lane M) on a scratch copy of the base', addresses: ADDRESSES, ...t }, null, 1))
      console.log(`wrote ${REACH_FILE}: ${Object.keys(t.reach).length} reach rows, approvals ${JSON.stringify(t.approvals)}, ${Object.keys(t.docks).length} docks`)
      return
    }
    const BASEJ = JSON.parse(fs.readFileSync(REACH_FILE, 'utf8'))
    /* (One Settings 2026-11-28, a deliberate change) a studio made since the knobs round stores its parsed menu (personas-make, REG-7008) —
       Finance and Reports already in Company's place, with Company's ticks; an older studio's row predates them and gets them on read */
    const uhTop0 = JSON.parse(MENU0.uh || '{}').top ?? []
    ok(MENU0.demo === '' && /"company"/.test(MENU0.uh) && (!/"finance"/.test(MENU0.uh) || uhTop0.indexOf('reports') === uhTop0.indexOf('finance') + 1 && uhTop0.indexOf('company') === uhTop0.indexOf('reports') + 1), 'the scratch base: the demo on OpenMaison’s menu (no row), Urban Home’s saved menu — predating Finance and Reports, or holding them in Company’s place (One Settings 2026-11-28, a deliberate change)', MENU0.uh.slice(0, 120))
    /* (Studio menu 2026-11-28, a deliberate change) the knob `menu.studio_menu` is retired — a stored value is no longer read; both studios draw the same studio menu */

    let NOW = null
    await step('0 · reach: every role, both studios, every address — exactly the base’s (Finance and Reports took Company’s ticks)', async () => {
      NOW = await collect()
      /* (One Settings 2026-11-27 landing, REG-7165, a deliberate change) Reports opens only for a role that reads one of its tabs: a Designer's
         Reports, which opened to the tabs' gates alone, now answers with the house gate — the one move allowed, and it must be a gate */
      const deliberate = (k) => /\|Designer\|\/company\/reports(\/|$)/.test(k) && NOW.reach[k]?.endsWith('GATE')
      const diff = Object.keys(BASEJ.reach).filter((k) => BASEJ.reach[k] !== NOW.reach[k] && !deliberate(k))
      ok(Object.keys(NOW.reach).length === Object.keys(BASEJ.reach).length && !diff.length, `${Object.keys(NOW.reach).length} addresses × roles × studios reach as on the base`, diff.slice(0, 8).map((k) => `${k}: ${BASEJ.reach[k]} → ${NOW.reach[k]}`).join(' | '))
      ok(NOW.reach['demo|Designer|/company/finance/commissions'].endsWith('open') && NOW.reach['uh|Designer|/company/finance/commissions'].endsWith('open'), 'a member’s own commission opens whatever the menu shows (REG-6385 kept)')
      /* (r19 2026-12-03, a deliberate change — REG-8208) More holds places only: where it would be empty (the books' roles), the dock drops it */
      for (const k of ['demo|Accounting', 'demo|Marketing', 'uh|Accounting', 'uh|Marketing']) ok(JSON.stringify(NOW.docks[k]) === JSON.stringify((BASEJ.docks[k] ?? []).filter((x) => !/\bMore$/.test(x.trim()))), `the phone dock of ${k.replace('|', ' · ')} is the base’s, no empty More (${(NOW.docks[k] ?? []).join(' · ')}) (r19 2026-12-03, a deliberate change)`, JSON.stringify(BASEJ.docks[k]))
    })
    const opens = (s, role, a) => (NOW ? NOW.reach : BASEJ.reach)[`${s}|${role}|${a}`]?.endsWith('open')

    for (const s of ['demo', 'uh']) {
      await step(`1 · the rail (${s}) for every role: Finance by the role’s reach; Settings, Marketplace and Reports in the studio menu ((Studio menu 2026-11-28, a deliberate change))`, async () => {
        for (const role of ROLES) {
          asRole(s, role)
          const D = await ctx({ inUh: STUDIOS[s].uh }); const page = D.p
          await go(page, role === 'Accounting' ? '/tasks' : '/leads')
          const { items, names } = await rail(page)
          const keys = items.map((i) => i.key)
          const has = (k) => keys.includes(k)
          ok(!names.some((n) => /^Company\b/.test(n)), `${role}: no "Company" on the rail`, names.join(' · '))
          ok(has('finance') === opens(s, role, '/company/finance'), `${role}: Finance on the rail exactly when the role opens Finance (${has('finance')})`)
          ok(!has('company') && !has('marketplace') && !has('reports') && !names.some((n) => /^(Settings|Marketplace|Reports)\b/.test(n)), `${role}: no Settings, Marketplace or Reports on the rail ((Studio menu 2026-11-28, a deliberate change))`, keys.join(' · '))
          /* (Studio menu 2026-11-28, a deliberate change) Reports' door moved with the rule: in the studio menu exactly when the role opens Reports */
          await page.locator('[data-testid="studio-block"]').click(); await settle(page, 400)
          const ids = await studioMenuIds(page)
          ok(ids.includes('studio-menu-reports') === opens(s, role, '/company/reports'), `${role}: Reports in the studio menu exactly when the role opens Reports (${ids.includes('studio-menu-reports')}) ((Studio menu 2026-11-28, a deliberate change))`, ids.join(' · '))
          ok(ids.filter((t) => t === 'open-settings').length === 1 && !ids.includes('studio-menu-company'), `${role}: one Settings row in the studio menu ((Studio menu 2026-11-28, a deliberate change))`, ids.join(' · '))
          await page.keyboard.press('Escape'); await settle(page, 300)
          if (s === 'demo' && has('finance') && has('qanvast-ops')) ok(keys.indexOf('finance') < keys.indexOf('qanvast-ops'), `${role}: Finance before Qanvast Ops, in Company’s old place ((Studio menu 2026-11-28, a deliberate change))`, keys.join(' · '))
          for (const k of ['finance']) { const it = items.find((i) => i.key === k); if (it) ok(it.kb === 'go.finance' && it.href === `/company/${k}`, `${role}: ${k}’s link and key (${it.href}, ${it.kb})`) }   // (Studio menu 2026-11-28, a deliberate change) Reports' key G R: step 4
          if (role === 'Owner') {
            await shot(page, `m-01-${s}-rail-owner-1440`, { clip: { x: 0, y: 0, width: 240, height: 1024 } })
            /* the rail pinned open: the words */
            await page.evaluate(() => localStorage.setItem('om.rail.expanded', '1')); await go(page, '/leads', 900)
            await shot(page, `m-01-${s}-rail-owner-wide-1440`, { clip: { x: 0, y: 0, width: 300, height: 1024 } })
            await page.evaluate(() => localStorage.removeItem('om.rail.expanded'))
          }
          if (role === 'Designer' || role === 'Accounting' || role === 'Marketing') await shot(page, `m-01-${s}-rail-${role.toLowerCase()}-1440`, { clip: { x: 0, y: 0, width: 240, height: 1024 } })
          await D.c.close()
        }
        putBack()
      })
    }

    await step('2 · the dots: Settings’ = the set-up’s approvals (the records), Finance’s = Finance’s own Approvals figure', async () => {
      for (const s of ['demo', 'uh']) {
        asRole(s, 'Owner')
        const run = STUDIOS[s].run
        const setup = Number(run(`select count(*) from quote_templates where submitted_at is not null and deleted_at is null`)) + Number(run(`select count(*) from price_book_items where status = 'proposed' and deleted_at is null`)) + Number(run(`select count(*) from credit_requests where status = 'open'`))
        const D = await ctx({ inUh: STUDIOS[s].uh }); const page = D.p
        await go(page, '/leads')
        const { items } = await rail(page)
        const block = await page.locator('[data-testid="studio-block"]').getAttribute('aria-label')
        const nSettings = (() => { const m = /\(Settings: (\d+) approvals?\)/.exec(block ?? ''); return m ? Number(m[1]) : 0 })()   // (Studio menu 2026-11-28, a deliberate change) both studios: the studio block says it
        const nFinance = countIn(items.find((i) => i.key === 'finance')?.aria, 'Finance')
        ok(nSettings === setup, `${s}: Settings counts ${nSettings} = templates awaiting + proposals + asks (${setup})`)
        console.log(`    (${s}: Settings ${nSettings} + Finance ${nFinance}; Company counted ${BASEJ.approvals[s]} on the base the table was taken from)`)
        ok((nFinance > 0) === (await page.locator('nav[aria-label="Workspace"] [data-testid="company-finance-badge"]').count() > 0), `${s}: Finance’s dot carries the panel’s old handle (company-finance-badge)`)
        ok(!items.some((i) => i.key === 'company') && /\(Settings: \d+ approvals?\)/.test(block ?? '') === (setup > 0), `${s}: the studio block says Settings’ count, the rail has no Settings ((Studio menu 2026-11-28, a deliberate change))`, block)
        /* a tile gets its listing's own figure: Finance's dot is the To do's "Approvals · n" */
        await go(page, '/company/finance/todo', 1200)
        const chip = /Approvals · (\d+)/.exec(await page.locator('[data-testid="todo-chips"]').innerText().catch(() => ''))
        ok(nFinance === (chip ? Number(chip[1]) : 0), `${s}: Finance counts ${nFinance} = Finance › To do’s Approvals (${chip ? chip[1] : 'none'})`)
        await go(page, '/leads')
        await page.locator('[data-testid="studio-block"]').click(); await settle(page, 500)
        const ids = await studioMenuIds(page)
        const note = page.locator('[data-testid="studio-menu-company-note"]')
        ok(JSON.stringify(ids.filter((t) => t !== 'open-profile')) === JSON.stringify(HELD), `${s}: Settings · Reports · Marketplace · Sign out (r19 2026-12-03, a deliberate change) — one Settings row, no Company row ((Studio menu 2026-11-28, a deliberate change))`, ids.join(' · '))
        ok(setup === 0 || (await note.count() && (await note.innerText()).startsWith(`${setup} approval`)), `${s}: the Settings row says what waits there (${setup}) ((Studio menu 2026-11-28, a deliberate change))`, await note.count() ? await note.innerText() : 'no note')
        const settingsRows = await page.$$eval('[role="menu"] [role="menuitem"]', (els) => { const w = (e) => { const c = e.cloneNode(true); c.querySelectorAll('.msr, .mso').forEach((x) => x.remove()); return (c.textContent ?? '').trim() }; return els.filter((e) => /^Settings/.test(w(e))).length })
        ok(settingsRows === 1, `${s}: one "Settings" row in the studio menu`, String(settingsRows))
        await shot(page, `m-02-${s}-studio-menu-1440`)
        await D.c.close()
      }
      putBack()
    })

    await step('3 · the door (desk): the last row, else Profile — a member who can’t open Profile lands on /settings; the item lights on its rows only', async () => {
      asRole('demo', 'Owner')
      const D = await ctx(); const page = D.p
      /* (Studio menu 2026-11-28, a deliberate change) the rail has no Settings: every press is the studio menu's Settings row */
      const press = async (start, last, want, name) => {
        await go(page, start)
        await lastRow(page, last)
        await page.locator('[data-testid="studio-block"]').click(); await settle(page, 400); await page.locator('[data-testid="open-settings"]').click()
        await waitAway(page, start)
        ok(here(page) === want && !(await gated(page)), `${name} → ${want}`, here(page))
      }
      await press('/leads', null, '/company/profile', 'Owner, nothing opened yet: Profile')
      await press('/leads', '/settings?section=leads', '/settings?section=leads', 'Owner, Lead management last: there')
      await press('/leads', '/company/templates/quotes', '/company/templates/quotes', 'Owner, Templates last: there')
      await press('/leads', '/company/finance', '/company/profile', 'Owner, a remembered Finance is no row: Profile')
      await press('/leads', '/settings?section=menu', '/settings?section=menu', 'Owner, from the studio menu: the same door')
      /* a new tab: the address freshens as the pointer reaches it */
      await go(page, '/leads'); await lastRow(page, '/settings?section=quotes')
      await page.locator('[data-testid="studio-block"]').click(); await settle(page, 400)   // (Studio menu 2026-11-28, a deliberate change) the studio menu's Settings row
      const item = page.locator('[data-testid="open-settings"]')
      await item.hover(); await page.waitForTimeout(200)
      ok(await item.evaluate((a) => new URL(a.href).pathname + new URL(a.href).search) === '/settings?section=quotes', 'a new tab (middle press) takes the door too')
      await page.keyboard.press('Escape'); await settle(page, 300)
      /* where it lights — (Studio menu 2026-11-28, a deliberate change) a Settings row lights the studio menu's Settings row; Reports' page lights nothing on the rail */
      for (const [url, lit] of [['/company/profile', 'settings'], ['/settings?section=menu', 'settings'], ['/company/templates/brand', 'settings'], ['/company/finance', 'finance'], ['/company/reports/leads', null], ['/leads', 'leads']]) {
        await go(page, url, 900)
        const cur = (await rail(page)).items.filter((i) => i.current === 'page').map((i) => i.key)
        ok(JSON.stringify(cur) === JSON.stringify(lit && lit !== 'settings' ? [lit] : []), `on ${url} the rail marks ${lit && lit !== 'settings' ? lit : 'nothing'} ((Studio menu 2026-11-28, a deliberate change))`, cur.join(' · '))
        await page.locator('[data-testid="studio-block"]').click(); await settle(page, 400)
        const stLit = await page.locator('[data-testid="open-settings"]').getAttribute('aria-current')
        ok((stLit === 'page') === (lit === 'settings'), `on ${url} the studio menu’s Settings is ${lit === 'settings' ? '' : 'not '}the place you’re on ((Studio menu 2026-11-28, a deliberate change))`, String(stLit))
        await page.keyboard.press('Escape'); await settle(page, 300)
      }
      await go(page, '/company/members'); await shot(page, 'm-03-demo-settings-lit-1440')
      await D.c.close()
      for (const [role, last, want] of [['Accounting', null, '/settings'], ['Marketing', '/company/integrations', '/company/integrations'], ['Marketing', '/company/members', '/settings'], ['Designer', '/company/price-book', '/company/price-book']]) {
        asRole('demo', role)
        const R = await ctx(); await go(R.p, '/tasks'); await lastRow(R.p, last)
        await R.p.locator('[data-testid="studio-block"]').click(); await settle(R.p, 400); await R.p.locator('[data-testid="open-settings"]').click(); await waitAway(R.p, '/tasks')   // (Studio menu 2026-11-28, a deliberate change)
        ok(here(R.p) === want && !(await gated(R.p)), `${role}${last ? `, ${last} last` : ''}: lands on ${want}, a page they open`, here(R.p))
        if (role === 'Accounting') await shot(R.p, 'm-03-demo-accounting-door-1440')
        await R.c.close()
      }
      asRole('uh', 'Designer')
      const U = await ctx({ inUh: true }); await go(U.p, '/leads'); await lastRow(U.p, null)
      await U.p.locator('[data-testid="studio-block"]').click(); await settle(U.p, 400)
      ok(!(await U.p.locator('[data-testid="studio-menu-marketplace"]').count()), 'uh Designer: no Marketplace row (unticked), Settings stays')
      await U.p.locator('[data-testid="open-settings"]').click(); await waitAway(U.p, '/leads')
      ok(here(U.p) === '/settings' && !(await gated(U.p)), 'uh Designer (Company unticked): Settings lands on /settings, never a gate', here(U.p))
      await U.c.close()
      putBack()
    })

    await step('4 · keys: G then S takes the door, G then F Finance, G then R Reports — listed only where the role opens Reports', async () => {
      asRole('demo', 'Owner')
      const D = await ctx(); const page = D.p
      const chord = async (k) => { await page.mouse.click(700, 8).catch(() => {}); await page.keyboard.press('Escape'); await page.keyboard.press('g'); await page.keyboard.press(k) }
      await go(page, '/leads'); await chord('r'); await waitAway(page, '/leads')
      ok(/^\/company\/reports(\/|$)/.test(new URL(page.url()).pathname), 'G R → Reports', here(page))
      await go(page, '/leads'); await chord('f'); await waitAway(page, '/leads')
      ok(/^\/company\/finance(\/|$)/.test(new URL(page.url()).pathname), 'G F → Finance', here(page))
      await go(page, '/leads'); await lastRow(page, '/settings?section=leads'); await chord('s'); await waitAway(page, '/leads')
      ok(here(page) === '/settings?section=leads', 'G S → the row last opened', here(page))
      await go(page, '/leads'); await page.keyboard.press('?'); await settle(page, 500)
      const panel = await page.locator('[data-kb-panel]').first().innerText().catch(() => '')
      ok(/Go to Reports/.test(panel) && /Go to Settings/.test(panel) && /Go to Finance/.test(panel), 'the ? panel lists Go to Reports beside Finance and Settings')
      await shot(page, 'm-04-demo-keys-panel-1440')
      await D.c.close()
      asRole('uh', 'Designer')
      const U = await ctx({ inUh: true }); await go(U.p, '/leads')
      await U.p.keyboard.press('?'); await settle(U.p, 500)
      const p2 = await U.p.locator('[data-kb-panel]').first().innerText().catch(() => '')
      ok(!/Go to Reports/.test(p2) && /Go to Settings/.test(p2), 'uh Designer (Reports unticked): no Go to Reports in the panel; Go to Settings stays')
      await U.p.keyboard.press('Escape'); await U.p.mouse.click(700, 8).catch(() => {})
      await U.p.keyboard.press('g'); await U.p.keyboard.press('r'); await settle(U.p, 900)
      ok(new URL(U.p.url()).pathname === '/leads', 'uh Designer: G R stays put and says why (never the gate)', here(U.p))
      await U.c.close()
      putBack()
    })

    for (const s of ['demo', 'uh']) {
      await step(`5 · the phone (${s}, Owner): More holds Finance; You holds Marketplace · Reports · Settings above Sign out ((Studio menu 2026-11-28, a deliberate change))`, async () => {
        asRole(s, 'Owner')
        const P = await ctx({ inUh: STUDIOS[s].uh, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const page = P.p
        await go(page, '/leads')
        const moreBtn = page.locator('nav[aria-label="Primary"] button[aria-haspopup="dialog"]')
        const moreAria = await moreBtn.getAttribute('aria-label')
        await moreBtn.click(); await settle(page, 600)
        const rows = await page.$$eval('[role="dialog"][aria-label="More"] a, [role="dialog"][aria-label="More"] button', (els) => { const w = (e) => { const c = e.cloneNode(true); c.querySelectorAll('.msr, .mso').forEach((x) => x.remove()); return (c.textContent ?? '').trim() }; return els.map((e) => ({ t: w(e), aria: e.getAttribute('aria-label') ?? '', href: e.getAttribute('href'), place: e.getAttribute('data-place') })) })
        const names = rows.map((r) => r.t)
        const at = (n) => names.findIndex((t) => t.startsWith(n))
        ok(!names.some((t) => /^Company/.test(t)), 'More: no Company row', names.join(' · '))
        ok(at('Finance') >= 0 && at('Reports') < 0, 'More: Finance; Reports in the You sheet ((Studio menu 2026-11-28, a deliberate change))', names.join(' · '))
        ok(!rows.some((r) => r.place === 'company') && at('Marketplace') < 0 && at('Settings') < 0, 'More: neither Settings nor Marketplace (the studio menu holds them) ((Studio menu 2026-11-28, a deliberate change): both studios)', names.join(' · '))
        ok(!/Settings \d/.test(moreAria ?? ''), 'More doesn’t count Settings (the avatar does) ((Studio menu 2026-11-28, a deliberate change))', moreAria)
        await shot(page, `m-05-${s}-390-more`)
        await page.keyboard.press('Escape')
        await settle(page, 400)
        const avatar = await page.locator('[data-testid="phone-avatar"]').getAttribute('aria-label')
        await page.locator('[data-testid="phone-avatar"]').click(); await settle(page, 600)
        const ids = await studioMenuIds(page)
        ok(JSON.stringify(ids.filter((t) => t !== 'open-profile')) === JSON.stringify(HELD), 'You: Settings · Reports · Marketplace · Sign out ((Studio menu 2026-11-28, a deliberate change); (r19 2026-12-03, a deliberate change))', ids.join(' · '))
        ok(/\(Settings: \d+ approvals?\)/.test(avatar ?? '') && await page.locator('[data-testid="studio-menu-company-note"]').count() === 1, 'the avatar and You’s Settings row say what waits in Settings ((Studio menu 2026-11-28, a deliberate change): both studios)', avatar)
        await shot(page, `m-06-${s}-390-you`)
        await page.locator('[data-testid="open-settings"]').click(); await waitAway(page, '/leads')
        ok(here(page) === '/settings', 'You › Settings opens the list on a phone', here(page))
        ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'no sideways scroll at 390')
        await P.c.close()
        putBack()
      })
    }

    await step('6 · the books on a phone: no Settings in More — the You sheet holds it ((Studio menu 2026-11-28, a deliberate change): both studios)', async () => {
      for (const s of ['demo', 'uh']) for (const role of ['Accounting', 'Marketing']) {
        asRole(s, role)
        const P = await ctx({ inUh: STUDIOS[s].uh, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const page = P.p
        await go(page, '/tasks')
        /* (r19 2026-12-03, a deliberate change — REG-8208) the books' roles have no More (it would hold nothing): the dock and More hold no Settings */
        const moreB = page.locator('nav[aria-label="Primary"] button[aria-haspopup="dialog"]')
        if (await moreB.count()) { await moreB.click(); await settle(page, 600) }
        const dockWords = await page.$$eval('nav[aria-label="Primary"] a, nav[aria-label="Primary"] button', (els) => els.map((e) => (e.textContent ?? '').trim()))
        ok(!dockWords.some((t) => /Settings|Company/.test(t)), `${s} ${role}: no Settings on the dock (r19 2026-12-03, a deliberate change)`, dockWords.join(' · '))
        const rows = await page.$$eval('[role="dialog"][aria-label="More"] a, [role="dialog"][aria-label="More"] button', (els) => { const w = (e) => { const c = e.cloneNode(true); c.querySelectorAll('.msr, .mso').forEach((x) => x.remove()); return (c.textContent ?? '').trim() }; return els.map((e) => ({ t: w(e), href: e.getAttribute('href') })) })
        const st = rows.find((r) => /^Settings/.test(r.t))
        ok(!rows.some((r) => /^Company/.test(r.t)) && !st, `${s} ${role}: no Settings in More (the You sheet has it) ((Studio menu 2026-11-28, a deliberate change))`, rows.map((r) => r.t).join(' · '))
        if (role === 'Accounting' && s === 'demo') await shot(page, 'm-07-demo-390-accounting-more')
        await P.c.close()
      }
      putBack()
    })

    await step('7 · a saved menu that hides Company from Designers and its dot: Finance and Reports follow it (read, never written)', async () => {
      const TOP0 = ['dashboard', 'todo', 'issues', 'projects', 'contractors', 'leads', 'quotes', 'marketplace', 'company', 'qanvast-ops']
      putMenu(demo, JSON.stringify({ top: TOP0, foot: ['credits', 'tools', 'messages', 'notifications', 'settings'], roles: { company: { Designer: false } }, on: { dashboard: true, quotes: false }, dashboardAuto: false, homes: {}, noDot: ['company'], names: {}, tabs: { lead: {}, project: {} }, opensOn: { lead: {}, project: {} } }))
      try {
        asRole('demo', 'Designer')
        const D = await ctx(); await go(D.p, '/leads')
        const keys = (await rail(D.p)).items.map((i) => i.key)
        ok(!keys.includes('company') && !keys.includes('finance') && !keys.includes('reports'), 'a Designer: no Settings, Finance or Reports on the rail', keys.join(' · '))
        await go(D.p, '/company/finance'); ok(await gated(D.p), '…and Finance closed, as Company’s section was')
        await go(D.p, '/company/finance/commissions'); ok(!(await gated(D.p)), '…their own commission still opens')
        await D.c.close()
        asRole('demo', 'Owner')
        const O = await ctx(); await go(O.p, '/leads')
        const items = (await rail(O.p)).items
        const blockO = await O.p.locator('[data-testid="studio-block"]').getAttribute('aria-label')
        ok(!!items.find((i) => i.key === 'finance') && !items.find((i) => i.key === 'finance').dot && !/\(Settings:/.test(blockO ?? ''), 'an Owner: Finance wears no dot, nor the studio block Settings’ count (Company’s was off) ((Studio menu 2026-11-28, a deliberate change))', `${items.filter((i) => i.key === 'finance').map((i) => `${i.key}:${i.dot}`).join(' ')} | ${blockO}`)
        ok(JSON.stringify(items.map((i) => i.key).filter((k) => ['marketplace', 'finance', 'reports', 'company'].includes(k))) === JSON.stringify(['finance']), 'the rail: Finance alone of them — Marketplace, Reports and Settings in the studio menu ((Studio menu 2026-11-28, a deliberate change))', items.map((i) => i.key).join(' · '))
        ok(demo(`select value from settings where key = 'menu'`).indexOf('"finance"') < 0, 'nothing was written: the stored menu still lacks them')
        await O.c.close()
      } finally { putMenu(demo, MENU0.demo); putBack() }
    })

    for (const s of ['demo', 'uh']) {
      await step(`8 · Settings › Menu (${s}, Owner): Settings, Finance and Reports rows; the studio menu’s group never says Settings twice; See it as`, async () => {
        asRole(s, 'Owner')
        const D = await ctx({ inUh: STUDIOS[s].uh }); const page = D.p
        await go(page, '/settings?section=menu', 1600)
        const groups = await page.$$eval('[data-testid="menu-places"] [role="rowgroup"]', (gs) => { const w = (e) => { const c = e.cloneNode(true); c.querySelectorAll('.msr, .mso').forEach((x) => x.remove()); return (c.textContent ?? '').trim() }; return gs.map((g) => ({ label: g.getAttribute('aria-label'), rows: [...g.querySelectorAll('[role="row"][data-testid]')].map((r) => ({ id: r.getAttribute('data-testid'), t: r.querySelector('[role="cell"]') ? w(r.querySelector('[role="cell"]')) : '' })) })) })
        const g = (l) => groups.find((x) => x.label === l)?.rows ?? []
        const top = g('Top of the menu'), held = g('In the studio menu')
        for (const k of ['finance', 'reports']) {
          ok((k === 'finance' ? top : held).some((r) => r.id === `menu-row-${k}`), `${k}: a row ${k === 'finance' ? 'in the top list' : 'under In the studio menu ((Studio menu 2026-11-28, a deliberate change))'}`)
          ok(await page.locator(`[data-testid="menu-more-${k}"]`).count() === 1 && await page.locator(`[data-testid="menu-tick-${k}-Designer"]`).count() === 1, `${k}: its ⋮ and its ticks`)
        }
        ok(held.filter((r) => /^Settings/.test(r.t)).length === 1, 'In the studio menu: one Settings row', held.map((r) => r.t.slice(0, 60)).join(' | '))
        const all = [...top, ...held].filter((r) => /^Settings/.test(r.t))
        ok(all.length <= 2 && new Set(all.map((r) => r.t)).size === all.length, 'every "Settings" row on the page has its own line saying which it is', all.map((r) => r.t).join(' | '))
        /* (Studio menu 2026-11-28, a deliberate change) both studios as Urban Home was: Marketplace, Reports and the menu's Settings held in the studio menu; Settings' line says what its
           ticks open (REG-7195), its ⓘ names the pages */
        ok(!top.some((r) => ['menu-row-company', 'menu-row-marketplace', 'menu-row-reports'].includes(r.id)), 'the top list leaves out Settings, Marketplace and Reports (the studio menu holds them) ((Studio menu 2026-11-28, a deliberate change))', top.map((r) => r.id).join(' · '))
        ok(JSON.stringify(held.map((r) => r.id)) === JSON.stringify(['menu-row-company', 'menu-row-reports', 'menu-row-marketplace']), 'In the studio menu: Settings (the menu’s, held there), Reports, Marketplace — the menu’s own order ((Studio menu 2026-11-28, a deliberate change); (r19 2026-12-03, a deliberate change — REG-8197))', held.map((r) => r.id).join(' · '))
        ok(/Ticks: who opens its pages/.test(held.find((r) => r.id === 'menu-row-company')?.t ?? ''), '…its line says what its ticks open ((Studio menu 2026-11-28, a deliberate change): REG-7195)', held.find((r) => r.id === 'menu-row-company')?.t)
        ok(await page.locator('[data-testid="menu-row-company"] [data-testid="menu-settings-ticks-tip"]').count() === 1, 'Settings’ row carries the ⓘ naming its pages')
        if (s === 'uh') {
          for (const k of ['finance', 'reports']) ok(!(await page.locator(`[data-testid="menu-tick-${k}-Designer"]`).isChecked()) && await page.locator(`[data-testid="menu-tick-${k}-Admin"]`).isChecked(), `${k} took Company’s ticks: Designers off, Admins on`)
        }
        await page.locator('[data-testid="menu-preview-role"]').getByText('Owner', { exact: true }).click().catch(() => {})
        await settle(page, 300)
        const prev = await page.$$eval('[data-testid="menu-preview-rail"] li', (ls) => { const w = (e) => { const c = e.cloneNode(true); c.querySelectorAll('.msr, .mso').forEach((x) => x.remove()); return (c.textContent ?? '').trim() }; return ls.map(w).filter(Boolean) })
        const ix = (n) => prev.findIndex((t) => t.startsWith(n))
        ok(ix('Finance') >= 0 && ix('Reports') < 0 && ix('Settings') < 0 && ix('Marketplace') < 0 && ix('Company') < 0, 'See it as (Owner): Finance; no Reports, Settings or Marketplace ((Studio menu 2026-11-28, a deliberate change))', prev.join(' · '))
        await page.locator('[data-testid="menu-places"]').scrollIntoViewIfNeeded()
        await shot(page, `m-08-${s}-settings-menu-1440`, { fullPage: true })
        if (s === 'uh') {
          /* a nudge of Finance keeps the studio menu's two where they are stored, and stores Finance and Reports with Company's ticks */
          const parsedTop = await page.evaluate(() => [...document.querySelectorAll('[data-testid="menu-places"] [role="rowgroup"][aria-label="Top of the menu"] [role="row"][data-testid]')].map((r) => r.getAttribute('data-testid').replace('menu-row-', '')))
          const handle = page.locator('[data-testid="menu-row-finance"] button[aria-label^="Drag to move"]')
          await handle.focus(); await page.keyboard.press('ArrowUp'); await settle(page, 1500)
          const stored = JSON.parse(uh(`select value from settings where key = 'menu'`))
          /* (Studio menu 2026-11-28, a deliberate change) the rule, derived: the order as read (Finance and Reports just before Company where the row predates them), Finance one place up among
             the shown slots, the studio menu's three (Marketplace, Reports, Settings) kept in their stored slots */
          const HELDK = ['marketplace', 'reports', 'company']
          const t0 = JSON.parse(MENU0.uh).top.filter((k) => k !== 'finance' && k !== 'reports'); t0.splice(t0.indexOf('company'), 0, 'finance', 'reports')
          const shown = t0.filter((k) => !HELDK.includes(k)); const fi = shown.indexOf('finance'); if (fi > 0) [shown[fi - 1], shown[fi]] = [shown[fi], shown[fi - 1]]
          const want = t0.map((k) => (HELDK.includes(k) ? k : shown.shift()))
          ok(JSON.stringify(stored.top) === JSON.stringify(want), 'a nudge up: Finance one place up, Marketplace, Reports and Settings kept in their stored places ((Studio menu 2026-11-28, a deliberate change))', `${stored.top.join(' ')} (shown ${parsedTop.join(' ')}; want ${want.join(' ')})`)
          ok(stored.roles?.finance?.Designer === false && stored.roles?.reports?.Designer === false, 'the save stores Finance’s and Reports’ ticks — Company’s')
          putMenu(uh, MENU0.uh)
          ok(uh(`select value from settings where key = 'menu'`) === MENU0.uh, 'Urban Home’s menu put back')
        }
        await D.c.close()
        putBack()
      })
    }

    /* (the coordinator 2026-11-27: "make it read in one line at 1440 and 1280 and at most two at 1024 and 768 … never by shrinking type") the lines this
       round wrote under Settings › Menu's places — Settings', the studio menu's Settings', Finance's and a held place's */
    await step('8b · Settings › Menu’s new lines: one line at 1440 and 1280, two at most at 1024 and 768 (touch), both studios', async () => {
      const OURS = ['company', 'settings', 'finance', 'reports', 'marketplace']
      /* (r19 2026-12-03, a deliberate change — REG-8334) under a finger at ≤1024 a Settings help is a 14 sentence (never under 14): three lines at most there */
      for (const s of ['demo', 'uh']) for (const [w, h, touch, most] of [[1440, 1024, false, 1], [1280, 900, false, 1], [1024, 768, true, 3], [768, 1024, true, 3]]) {
        asRole(s, 'Owner')
        const P = await ctx({ inUh: STUDIOS[s].uh, viewport: { width: w, height: h }, ...(touch ? { isMobile: true, hasTouch: true } : {}) }); const page = P.p
        await go(page, '/settings?section=menu', 1400)
        const lines = await page.$$eval('[data-testid="menu-places"] [role="row"][data-testid^="menu-row-"]', (rs) => rs.map((r) => { const e = r.querySelector('[role="cell"] [class*="eventHelp"]'); if (!e) return null; const lh = parseFloat(getComputedStyle(e).lineHeight) || 16; return { id: r.getAttribute('data-testid').replace('menu-row-', ''), n: Math.round(e.getBoundingClientRect().height / lh), px: getComputedStyle(e).fontSize } }).filter(Boolean))
        const ours = lines.filter((l) => OURS.includes(l.id))
        ok(ours.length >= (s === 'demo' ? 3 : 3) && ours.every((l) => l.n <= most && l.px === (touch ? '14px' : '12px')), `${s} ${w}: ${ours.map((l) => `${l.id} ${l.n}`).join(' · ')} — at most ${most} line${most > 1 ? 's' : ''}, the type unshrunk`)
        if (w === 1280 || w === 768) { await page.locator('[data-testid="menu-places"]').scrollIntoViewIfNeeded(); await shot(page, `m-08b-${s}-settings-menu-${w}`) }
        await P.c.close()
      }
      putBack()
    })

    await step('9 · Qanvast Ops › Studios: the retired knob is gone ((Studio menu 2026-11-28, a deliberate change))', async () => {
      asRole('uh', 'Owner')
      const U = await ctx({ inUh: true }); await go(U.p, '/qanvast-ops/studios', 1500)
      ok(await U.p.locator('[data-testid="qanvast-knob"]').count() > 0 && await U.p.locator('[data-testid="qanvast-knob"]').filter({ hasText: 'The studio menu holds' }).count() === 0, 'the console lists knobs, none of them "The studio menu holds" ((Studio menu 2026-11-28, a deliberate change))')
      ok(!/Company/.test(await U.p.locator('[data-testid="qanvast-knobs-shell"]').innerText().catch(() => '')), '…and nowhere Company')
      await U.c.close()
      putBack()
    })

    await step('10 · every width (demo Owner): 1280 · 1024 sideways · 768 upright (touch) · 844×390 · 320 — the new places drawn, nothing sideways', async () => {
      asRole('demo', 'Owner')
      for (const [w, h, touch] of [[1280, 900, false], [1024, 768, true], [768, 1024, true], [844, 390, true], [320, 640, true]]) {
        const P = await ctx({ viewport: { width: w, height: h }, ...(touch ? { isMobile: true, hasTouch: true } : {}) }); const page = P.p
        await go(page, '/leads')
        const keys = (await rail(page)).items.map((i) => i.key)
        const phone = w <= 767
        if (!phone) ok(keys.includes('finance') && !['reports', 'company', 'marketplace'].some((k) => keys.includes(k)), `${w}×${h}: Finance on the rail; Reports, Settings and Marketplace in the studio menu ((Studio menu 2026-11-28, a deliberate change))`, keys.join(' · '))
        else {
          await page.locator('nav[aria-label="Primary"] button[aria-haspopup="dialog"]').click(); await settle(page, 600)
          const more = await page.$$eval('[role="dialog"][aria-label="More"] a', (els) => els.map((e) => e.getAttribute('data-place')).filter(Boolean))
          ok(more.includes('finance') && !['reports', 'company', 'marketplace'].some((k) => more.includes(k)), `${w}×${h}: Finance in More; Reports, Settings and Marketplace in the You sheet ((Studio menu 2026-11-28, a deliberate change))`, more.join(' · '))
          await page.keyboard.press('Escape'); await settle(page, 300)
        }
        ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${w}×${h}: no sideways scroll`)
        await shot(page, `m-10-demo-${w}x${h}`)
        await P.c.close()
      }
      putBack()
    })
  } finally {
    putBack()
    if (!WRITE) { putMenu(demo, MENU0.demo); putMenu(uh, MENU0.uh) }
    await browser.close()
    ok(demo(`select id from members where is_you = 1`) === YOU0.demo && uh(`select id from members where is_you = 1`) === YOU0.uh, 'both studios left on the member they had')
    ok(demo(`select value from settings where key = 'menu'`) === MENU0.demo && uh(`select value from settings where key = 'menu'`) === MENU0.uh, 'both studios’ menus left as found')
    if (!WRITE) ok(!errs.length, 'no page errors', errs.slice(0, 5).join(' | '))
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
