// One Settings (2026-11-27) — lane F, the frame. Vicky: studios can't tell Company from Settings; he picked Option B for every studio and marked
// the 15 calls and the 7 groups "as recommended". What this probe asserts — the rules, in both studios and for the roles:
//  1  every one of the 17 rows opens in the frame: Settings' list on the left ("Settings", the search, the groups), the row marked (aria-current),
//     its address unchanged, its header its own name (a module's says "Lead management", never "Settings"), its own tabs kept; no module strip;
//     the module's title said once (the head's h2 is not drawn); each row remembers itself for Settings' door (`om.settings.last`)
//  2  the list's widths: 240 at a desk, 200 at 768–1024; sticky with the page
//  3  the search finds a row and a card by today's word and an old one, ↓ walks, Enter opens the card at its anchor and focuses it, Esc clears,
//     nothing found says so
//  4  a phone (390 and 844×390): /settings is the list as a page; a row is its own screen with Back to the list; ?from= keeps its own Back;
//     a desk's /settings is Roles & access (as today)
//  5  Related: (was "Kept in Company:") — the same doors; one opens its row with Back to the module, the list still beside it on a desk
//  6  crumbs and Back: "… / Settings", a module's Back names its row; Reports' crumb is its origin alone
//  7  ⌘K: "Settings › …" sub-lines, Finance's and Reports' rows their own; the modules by their list names; old words still find them
//  8  Finance's ⋮ › Finance settings (Owners, Admins, Accounting — not a Designer), with ?from= the tab
//  9  Finance, Reports, the Compliance Navigator and Your profile draw no list
// 10  roles: a Designer's list (Urban Home Design keeps Company from Designers: the Settings rows alone, read only), Marketing's two rows,
//     Accounting's one (no list, "Finance rules")
// 11  no sideways scroll at 320; the ghost draws the list where the page does, at 1440 and 390
// Run against `next start` on a scratch DB (with its `<db>.studios/urban-home.db`) — never local.db. It writes only `members.is_you` (to sign in as
// a role) and puts it back.
// Usage: NODE_PATH=<repo>/node_modules node verify-os-f.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-os-f.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const UH_DB = `${DB}.studios/urban-home.db`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (db) => (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const sql = sqlOn(DB), uh = sqlOn(UH_DB)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 900) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, full = false) => page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full }).catch(() => {})
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }

/* who is signed in: the scratch studio's `is_you`, put back after */
const youOf = (run) => run(`select id from members where is_you = 1`)
const you0 = youOf(sql), uhYou0 = youOf(uh)
const signAs = (run, role) => { const id = run(`select id from members where role = '${role}' and is_active = 1 order by id limit 1`); run(`update members set is_you = (id = '${id}')`); return id }
const putBack = () => { sql(`update members set is_you = (id = '${you0}')`); uh(`update members set is_you = (id = '${uhYou0}')`) }
/* what the probe must leave as it found: every table's row count, in each studio */
const tally = (run) => run(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%'`).split('\n').filter(Boolean).map((t) => `${t}:${run(`select count(*) from "${t}"`)}`).join(',')
const before = tally(sql), uhBefore = tally(uh)
/* the Client portal's set-up page opens a preview session as it draws (its frame) — the probe takes back the ones its visits made */
const previews0 = sql(`select id from portal_previews`).split('\n').filter(Boolean), uhPreviews0 = uh(`select id from portal_previews`).split('\n').filter(Boolean)
const dropPreviews = () => {
  const keep = (ids) => (ids.length ? ids.map((i) => `'${i}'`).join(',') : `''`)
  sql(`delete from portal_previews where id not in (${keep(previews0)})`); uh(`delete from portal_previews where id not in (${keep(uhPreviews0)})`)
}

/* the 17 rows, their addresses (unchanged) and their own tabs */
const ROWS = [
  ['profile', '/company/profile', 'Profile', 0], ['plan', '/company/plan', 'Plan & AI credits', 2], ['portal', '/company/portal', 'Client portal', 2], ['integrations', '/company/integrations', 'Integrations', 0],
  ['members', '/company/members', 'Members', 0], ['roles', '/settings?section=studio', 'Roles & access', 0], ['menu', '/settings?section=menu', 'Menu', 0],
  ['leads', '/settings?section=leads', 'Lead management', 0], ['questionnaire', '/company/questionnaire', 'Questionnaire', 0], ['meetings', '/settings?section=meetings', 'Meetings', 0],
  ['quotes', '/settings?section=quotes', 'Quote rules', 0], ['templates', '/company/templates/quotes', 'Templates', 7], ['price-book', '/company/price-book', 'Price book', 2], ['materials', '/company/materials', 'Materials', 0],
  ['projects', '/settings?section=projects', 'Project rules', 0], ['finance', '/settings?section=finance', 'Finance rules', 0], ['notifications', '/settings?section=notifications', 'Studio notifications', 0],
]
const GROUPS = ['Your studio', 'Team', 'Leads', 'Quotes & contracts', 'Projects', 'Money', 'Notifications']

const frame = (page) => page.evaluate(() => {
  const vis = (e) => !!e && e.getClientRects().length > 0
  const box = (e) => { if (!e || !vis(e)) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } }
  const list = document.querySelector('[data-testid="settings-list"][data-variant="pane"]')
  const main = document.querySelector('[data-settings-row]')
  const h1 = [...document.querySelectorAll('h1')].filter(vis).map((e) => e.textContent.trim())
  const tablists = [...document.querySelectorAll('[role="tablist"]')].filter(vis)
  return {
    list: box(list), row: main?.getAttribute('data-settings-row') ?? null,
    current: list ? [...list.querySelectorAll('[aria-current="page"]')].map((a) => a.getAttribute('data-row')) : [],
    rows: list ? [...list.querySelectorAll('[data-testid="settings-row"]')].map((a) => a.getAttribute('data-row')) : [],
    groups: list ? [...list.querySelectorAll('[role="group"] > [role="presentation"]')].map((e) => e.textContent.trim()) : [],
    head: list?.querySelector('h2')?.textContent ?? null,
    search: vis(list?.querySelector('[data-om-search-glyph], input[type="search"], input')),   // (r19 2026-12-03, a deliberate change — REG-8312) the head's search is a glyph that unfolds the field
    h1, tabs: tablists.map((t) => [t.getAttribute('aria-label'), t.querySelectorAll('[role="tab"]').length]),
    strip: tablists.some((t) => t.getAttribute('aria-label') === 'Settings sections'),
    twice: [...document.querySelectorAll('h2')].filter((e) => vis(e) && e.getBoundingClientRect().width > 1 && h1.includes(e.textContent.trim())).length,   // a title kept for assistive tech (visually hidden) is not said twice
    back: document.querySelector('a[data-kb="back"]')?.getAttribute('href') ?? null,
    backLabel: document.querySelector('a[data-kb="back"]')?.getAttribute('aria-label') ?? null,
    crumb: (() => { const h = document.querySelector('header:has(a[data-kb="back"])'); return h ? (h.querySelector('nav, [class*="crumb"]')?.textContent ?? '').replace(/\s+/g, ' ').trim() : null })(),
    l1: !!document.querySelector('header[data-om-l1-header]'),
    listPage: vis(document.querySelector('[data-testid="settings-list-page"]')),
    named: [...document.querySelectorAll('h2.visually-hidden')].map((e) => e.textContent.trim()),   // a module head's title, kept for assistive tech
    /* (r19 2026-12-03, a deliberate change — REG-8320) the count is a badge beside its row (a door of its own where it has one): [row, the number, the row's name with the words] */
    counts: [...document.querySelectorAll('[data-testid="settings-row-count"]')].filter(vis).map((e) => { const r = e.parentElement?.querySelector('[data-row]'); return [r?.getAttribute('data-row'), e.textContent.trim(), r?.getAttribute('aria-label') ?? ''] }),
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    last: (() => { try { return localStorage.getItem('om.settings.last') } catch { return null } })(),
  }
})

const DESK = { viewport: { width: 1440, height: 1024 } }
const D1280 = { viewport: { width: 1280, height: 900 } }
const SIDE = { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }
const UP = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const PSIDE = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
const P320 = { viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true }

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const open = async (o, url, cookie) => {
    const c = await browser.newContext(o); if (cookie) await c.addCookies([UH])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    await go(p, url)
    return { c, p }
  }
  /* the ghost as the loader draws it (the streamed HTML, its scripts removed) */
  const ghostOf = async (o, url, cookie) => {
    const full = BASE + url
    const c = await browser.newContext({ ...o, reducedMotion: 'reduce' }); if (cookie) await c.addCookies([UH])
    const p = await c.newPage()
    await p.route((u) => u.href === full, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
    await p.goto(full, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(600)
    const g = await p.evaluate(() => {
      const vis = (e) => !!e && e.getClientRects().length > 0
      /* the loader's ghost is the first status sheet in the page's main */
      const sheet = [...document.querySelectorAll('main [role="status"][aria-busy]')].find(vis)
      const pane = sheet ? [...sheet.querySelectorAll('[aria-hidden][data-variant="pane"]')].find(vis) : null
      const page = sheet ? [...sheet.querySelectorAll('[aria-hidden][data-variant="page"]')].find(vis) : null
      const b = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), w: Math.round(r.width) } }
      const counts = [...((pane ?? page)?.querySelectorAll('[data-ghost-row]') ?? [])].filter((r) => r.parentElement?.querySelector('[class*="__count"]')).map((r) => r.getAttribute('data-ghost-row'))   // (r19 2026-12-03, a deliberate change — REG-8320) the badge sits beside the row
      const list = pane ?? page
      return { sheet: !!sheet, pane: b(pane), page: !!page, rows: list?.querySelectorAll('[data-ghost-row]').length ?? 0, counts, l1: !!sheet?.hasAttribute('data-om-l1-header'),
        current: list?.querySelector('[data-ghost-row][aria-current="page"]')?.getAttribute('data-ghost-row') ?? null, text: (list?.innerText ?? '').replace(/\s+/g, ' '), inert: !!list?.hasAttribute('inert') }
    })
    await shot(p, `ghost-${url.replace(/[^a-z0-9]+/gi, '-')}-${o.viewport.width}`)
    await c.close()
    return g
  }
  try {
    /* ── 1 · every row in the frame, Demo Studio's Owner ── */
    await step('1 · Demo Studio, an Owner: the 17 rows, each in the frame with the list, marked, its address and its own tabs kept', async () => {
      signAs(sql, 'Owner')
      const { c, p } = await open(DESK, '/company/profile')
      for (const [key, href, label, tabs] of ROWS) {
        await go(p, href, 500)
        const f = await frame(p)
        const at = new URL(p.url()); const here = `${at.pathname}${at.search}`
        ok(here === href, `${label}: the address is ${href} (no redirect)`, here)
        ok(!!f.list && f.current.length === 1 && f.current[0] === key && f.row === key, `${label}: the list beside it, the row marked`, JSON.stringify([f.list, f.current, f.row]))
        ok(f.h1[0] === label && f.twice === 0, `${label}: the header names the row, said once`, JSON.stringify([f.h1, f.twice]))
        if (href.startsWith('/settings')) ok(f.named.length > 0 && f.named.every((n) => n === label) && !f.named.some((n) => /^(Quotes & pricing|Projects|Finance)$/.test(n)), `${label}: one name — the module's own title (for assistive tech) is the list's name too`, JSON.stringify(f.named))
        ok(!f.strip, `${label}: no module strip`)
        if (tabs) ok(f.tabs.some(([, n]) => n === tabs), `${label}: its own ${tabs} tabs kept`, JSON.stringify(f.tabs))
        ok(f.last === (href.startsWith('/settings') ? href : new URL(BASE + href).pathname), `${label}: remembered for Settings’ door`, f.last)
        if (key === 'leads' || key === 'templates' || key === 'profile') await shot(p, `1-${key}-1440`)
      }
      const f = await frame(p)
      ok(f.rows.length === 17 && JSON.stringify(f.groups) === JSON.stringify(GROUPS) && f.head === 'Settings' && f.search, 'the list: "Settings", its search, the seven groups and seventeen rows', JSON.stringify([f.rows.length, f.groups, f.head]))
      ok(f.list?.w === 240, 'the list is 240 wide at 1440', JSON.stringify(f.list))
      /* sticky with the page: scroll a long row and the list stays */
      await go(p, '/settings?section=quotes', 500)
      await p.evaluate(() => window.scrollTo(0, 1600)); await p.waitForTimeout(300)
      const s = await frame(p)
      ok(!!s.list && s.list.t === 8, 'the list stays in place while the row scrolls (sticky at 8)', JSON.stringify(s.list))
      await shot(p, '2-quotes-scrolled-1440')
      /* a desk's /settings with no module is Roles & access, as today */
      await go(p, '/settings', 500)
      const r = await frame(p)
      ok(r.current[0] === 'roles' && r.h1[0] === 'Roles & access' && !r.listPage, 'a desk’s /settings opens Roles & access, marked', JSON.stringify([r.current, r.h1]))
      await c.close()
    })

    await step('2 · widths: 1280 with a mouse 240; 1024 sideways and 768 upright with touch 200', async () => {
      for (const [name, o, w] of [['1280', D1280, 240], ['1024', SIDE, 200], ['768', UP, 200]]) {
        const { c, p } = await open(o, '/settings?section=leads')
        const f = await frame(p)
        ok(f.list?.w === w && f.current[0] === 'leads' && f.over <= 0, `${name}: the list ${w} wide, the row marked, no sideways scroll`, JSON.stringify([f.list, f.over]))
        await shot(p, `2-leads-${name}`)
        await go(p, '/company/members', 500)
        const m = await frame(p)
        ok(m.list?.w === w && m.over <= 0, `${name}: Members beside the list, no sideways scroll`, JSON.stringify([m.list, m.over]))
        await shot(p, `2-members-${name}`)
        await c.close()
      }
    })

    /* ── 3 · the search ── */
    await step('3 · the search: rows and cards by today’s words and old ones; ↓ · Enter opens the card and focuses it; Esc clears; nothing found', async () => {
      const { c, p } = await open(DESK, '/company/profile')
      const box = p.getByRole('searchbox', { name: 'Search settings' })
      /* (r19 2026-12-03, a deliberate change — REG-8312) the search rests as a glyph in the list's head: a press unfolds the field */
      const unfold = async () => { const g = p.locator('[data-testid="settings-head"] [data-om-search-glyph]'); if (await g.isVisible().catch(() => false)) { await g.click(); await p.waitForTimeout(200) } }
      const fillBox = async (v) => { await unfold(); await box.fill(v) }
      const hits = () => p.locator('[data-testid="settings-hit"]').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-hit'), href: e.getAttribute('data-href'), row: e.closest('[role="group"]')?.getAttribute('aria-label'), active: e.getAttribute('aria-selected') === 'true' })))
      await fillBox('lead sources'); await p.waitForTimeout(250)
      let h = await hits()
      ok(h[0]?.id === 'set-sources' && h[0]?.row === 'Lead management', 'today’s words find the card under its row (Lead sources › Lead management)', JSON.stringify(h.slice(0, 3)))
      ok(!(await p.locator('[data-testid="settings-row"]').count()), 'results replace the groups while typing')
      await shot(p, '3-search-lead-sources-1440')
      await fillBox('accounts'); await p.waitForTimeout(250)
      h = await hits()
      ok(h.some((x) => x.id === 'settings-studio' && x.row === 'Roles & access'), 'an old word finds its row (“accounts” → Roles & access)', JSON.stringify(h.slice(0, 4)))
      await fillBox('quotes & pricing'); await p.waitForTimeout(250)
      h = await hits()
      ok(h[0]?.id === 'settings-quotes' && h[0]?.row === 'Quote rules', 'the module’s old name finds it by its list name (“quotes & pricing” → Quote rules)', JSON.stringify(h.slice(0, 3)))
      await fillBox('company details'); await p.waitForTimeout(250)
      h = await hits()
      ok(h.some((x) => x.id === 'co-details' && x.row === 'Profile'), 'a card by its name (“company details” → Profile)', JSON.stringify(h.slice(0, 3)))
      await fillBox('zzqqxx'); await p.waitForTimeout(250)
      ok(await p.getByTestId('settings-search-empty').isVisible() && /Nothing matches/.test(await p.getByTestId('settings-search-empty').innerText()), 'nothing found says so')
      await fillBox('lead sources'); await p.waitForTimeout(250)
      await box.press('ArrowDown'); await p.waitForTimeout(100)
      h = await hits()
      ok(h[1]?.active && !h[0]?.active, '↓ walks the results', JSON.stringify(h.slice(0, 2)))
      await box.press('ArrowUp'); await p.waitForTimeout(100)
      await box.press('Enter')
      await p.waitForURL((u) => String(u).includes('/settings?section=leads'), { timeout: 10000 }).catch(() => {})
      await settle(p, 1800)
      const at = new URL(p.url())
      const focus = await p.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.getAttribute('data-testid')) : null })
      ok(`${at.pathname}${at.search}${at.hash}` === '/settings?section=leads#lead-sources' && focus === 'lead-sources', 'Enter opens the row at the card, and the card has the focus', JSON.stringify([p.url(), focus]))
      await shot(p, '3-search-opened-card-1440')
      /* a card on the row already open: only the hash moves, the focus lands on it */
      await fillBox('untouched'); await p.waitForTimeout(250)
      await p.locator('[data-testid="settings-hit"][data-hit="set-untouched"]').click(); await p.waitForTimeout(700)
      const f2 = await p.evaluate(() => [location.hash, document.activeElement?.id || document.activeElement?.getAttribute('data-testid')])
      ok(f2[0] === '#untouched-leads' && f2[1] === 'untouched-leads', 'a card on the open row: brought into view and focused, no navigation', JSON.stringify(f2))
      await fillBox('stages'); await p.waitForTimeout(200); await box.press('Escape'); await p.waitForTimeout(200)
      ok((await box.inputValue()) === '' && (await p.locator('[data-testid="settings-row"]').count()) === 17, 'Esc clears the search, the groups come back')
      await c.close()
    })

    /* ── 4 · the phone ── */
    await step('4 · a phone (390 · 844×390): /settings is the list as a page; a row is its own screen with Back to the list', async () => {
      for (const [name, o] of [['390', PHONE], ['844x390', PSIDE]]) {
        const { c, p } = await open(o, '/settings')
        let f = await frame(p)
        ok(f.listPage && !f.list && f.h1[0] === 'Settings' && f.l1, `${name}: the list as a page under the level-1 header “Settings”`, JSON.stringify([f.listPage, f.list, f.h1, f.l1]))
        const rows = await p.locator('[data-testid="settings-list-page"] [data-testid="settings-row"]').count()
        ok(rows === 17, `${name}: its 17 rows`, rows)
        ok(f.last === null || !/^\/settings$/.test(f.last), `${name}: the list itself is not remembered as a row`, f.last)
        await shot(p, `4-list-page-${name}`, true)
        await p.locator('[data-testid="settings-list-page"] [data-row="leads"]').click()
        await p.waitForURL((u) => String(u).includes('section=leads'), { timeout: 10000 }).catch(() => {}); await settle(p, 900)
        f = await frame(p)
        ok(!f.list && f.h1[0] === 'Lead management' && f.back === '/settings' && f.backLabel === 'Back to Settings' && !f.l1, `${name}: the row is its own screen — L2, Back to the list`, JSON.stringify([f.h1, f.back, f.backLabel, f.l1]))
        await shot(p, `4-row-leads-${name}`)
        await p.locator('a[data-kb="back"]').click()
        await p.waitForURL((u) => new URL(String(u)).pathname === '/settings' && !new URL(String(u)).search, { timeout: 10000 }).catch(() => {}); await settle(p, 700)
        f = await frame(p)
        ok(f.listPage, `${name}: Back returns to the list`)
        /* a Company row too, and ?from= keeps its own Back */
        await go(p, '/company/members?from=%2Fleads', 700)
        f = await frame(p)
        ok(!f.list && f.back === '/leads' && /Back to Leads/.test(f.backLabel ?? ''), `${name}: opened from Leads, Back returns there`, JSON.stringify([f.back, f.backLabel]))
        await c.close()
      }
      /* an upright tablet keeps the pane, and /settings is Roles & access */
      const { c, p } = await open(UP, '/settings')
      const f = await frame(p)
      ok(!f.listPage && f.current[0] === 'roles' && f.list?.w === 200, '768 upright: Roles & access with the list beside it', JSON.stringify([f.listPage, f.current, f.list]))
      await c.close()
    })

    /* ── 5 · Related ── */
    await step('5 · Related: the same doors; a row of the list opens as the list opens it (REG-7168)', async () => {
      const { c, p } = await open(DESK, '/settings?section=leads')
      const line = await p.getByTestId('module-links').innerText()
      ok(/^Related:/.test(line.trim()) && !/Kept in/.test(line) && /Integrations/.test(line) && /Questionnaire/.test(line) && /Members/.test(line), 'Lead management: “Related:” Integrations · Questionnaire · Members', line)
      ok(!(await p.locator('text=Kept in Company').count()), 'no “Kept in Company” on the page')
      await p.getByTestId('module-links').getByRole('button', { name: 'Questionnaire' }).click()
      await p.waitForURL(/\/company\/questionnaire/, { timeout: 10000 }).catch(() => {}); await settle(p, 900)
      const f = await frame(p)
      /* (One Settings landing 2026-11-28, REG-7168, a deliberate change) a Related row of the same list opens as the list opens it: its plain header,
         marked in the list, no Back — the list is the way between rows */
      ok(f.current[0] === 'questionnaire' && !!f.list && !f.back, 'Questionnaire opens marked in the list, with its own plain header (no Back)', JSON.stringify([f.current, f.back, f.backLabel]))
      ok(!/\/ Settings/.test(f.crumb ?? ''), 'no crumb through Lead management', f.crumb)
      await shot(p, '5-related-questionnaire-1440')
      await go(p, '/settings?section=finance', 600)
      const fin = await p.getByTestId('module-links').innerText()
      ok(/Vendors/.test(fin) && /Commission/.test(fin) && /^Related:/.test(fin.trim()), 'Finance rules: Related Vendors · Commission (Finance’s tabs)', fin)
      const vend = await p.getByTestId('module-links').evaluate(() => 0)
      void vend
      await c.close()
    })

    /* ── 6 · crumbs ── */
    await step('6 · crumbs and Back: “… / Settings /”; Reports’ crumb is its origin alone', async () => {
      const { c, p } = await open(DESK, '/company/templates/quotes?from=%2Fquotes')
      let f = await frame(p)
      ok(/^Quotes \/ Settings \//.test(f.crumb ?? '') && f.current[0] === 'templates', 'Templates from Quotes: “Quotes / Settings /”, the list beside it', JSON.stringify([f.crumb, f.current]))
      await go(p, '/company/members?from=%2Fsettings%3Fsection%3Dstudio', 600)
      f = await frame(p)
      ok(/^Roles & access \/ Settings \//.test(f.crumb ?? '') && f.backLabel === 'Back to Roles & access', 'Members from Roles & access: “Roles & access / Settings /”, Back to Roles & access', JSON.stringify([f.crumb, f.backLabel]))
      await go(p, '/company/reports/leads?from=%2Fleads', 600)
      f = await frame(p)
      ok(/^Leads \/$/.test(f.crumb ?? '') && !f.list && f.h1[0] === 'Reports', 'Reports from Leads: “Leads /”, no Company, no list', JSON.stringify([f.crumb, f.h1]))
      await c.close()
    })

    await step('6b · a project’s ⋮ › Project settings: Back names the project, the crumb two parts (the project / the row) — every width', async () => {
      signAs(sql, 'Owner')
      const [pid, pname] = sql(`select id, name from projects where deleted_at is null order by created_at limit 1`).split('|')
      const url = `/settings?section=projects&from=${encodeURIComponent(`/projects/${pid}/schedule`)}`
      for (const [name, o] of [['1440', DESK], ['1024', SIDE], ['390', PHONE]]) {
        const { c, p } = await open(o, url)
        const f = await frame(p)
        ok(f.backLabel === `Back to ${pname}` && f.back === `/projects/${pid}/schedule` && f.h1[0] === 'Project rules', `${name}: Back to ${pname}`, JSON.stringify([f.backLabel, f.back, f.h1]))
        if (name !== '390') ok(f.crumb === `${pname} /` && !/Settings|Project \//.test(f.crumb ?? ''), `${name}: the crumb is “${pname} /” then the row — two parts`, f.crumb)
        if (name === '1440') ok(f.current[0] === 'projects', '1440: the list beside it, Project rules marked')
        await shot(p, `6b-project-door-${name}`); await c.close()
      }
      /* a lead door names the lead the same way */
      const [lid, lname] = sql(`select id, name from leads where deleted_at is null and direct = 0 order by created_at limit 1`).split('|')
      const { c, p } = await open(DESK, `/settings?section=leads&from=${encodeURIComponent(`/leads/${lid}`)}`)
      const f = await frame(p)
      ok(f.backLabel === `Back to ${lname}` && f.crumb === `${lname} /`, `a lead’s door: Back to ${lname}, “${lname} /”`, JSON.stringify([f.backLabel, f.crumb]))
      await c.close()
    })

    /* ── 7 · ⌘K ── */
    await step('7 · ⌘K: Settings › … for the rows and cards, Finance’s and Reports’ rows their own, the modules by their list names', async () => {
      const { c, p } = await open(DESK, '/leads')
      const ask = async (q) => {
        await p.keyboard.press('Meta+k'); await p.waitForTimeout(300)
        const input = p.getByRole('combobox', { name: 'Search the studio' })
        await input.fill(q); await p.waitForTimeout(900)
        const got = await p.locator('#gs-list [role="option"]').allInnerTexts()
        await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(200)
        return got.map((t) => t.replace(/\s+/g, ' '))
      }
      let r = await ask('lead sources')
      ok(r.some((t) => /Lead sources/.test(t) && /Settings › Lead management ·/.test(t)), '“lead sources”: Settings › Lead management · …', r.slice(0, 3).join(' | '))
      r = await ask('company details')
      ok(r.some((t) => /Company details/.test(t) && /Settings › Profile ·/.test(t)), '“company details”: Settings › Profile · …', r.slice(0, 3).join(' | '))
      r = await ask('vendors')
      ok(r.some((t) => /Vendors/.test(t) && /Finance · sub-contractors/.test(t)) && !r.some((t) => /Company ›/.test(t)), '“vendors”: Finance · … — no “Company ›”', r.slice(0, 3).join(' | '))
      r = await ask('quotes & pricing')
      ok(r.some((t) => /Quote rules/.test(t)), '“quotes & pricing”: Quote rules', r.slice(0, 3).join(' | '))
      r = await ask('company')
      ok(r.length > 0 && !r.some((t) => /Company ›/.test(t)), '“company” still finds the moved rows, none says “Company ›”', r.slice(0, 4).join(' | '))
      await c.close()
    })

    /* ── 8 · Finance's ⋮ ── */
    await step('8 · Finance’s ⋮ › Finance settings — Owners and Accounting; a Designer has none', async () => {
      for (const role of ['Owner', 'Accounting', 'Designer']) {
        signAs(sql, role)
        const { c, p } = await open(DESK, '/company/finance/money-in')
        const kebab = p.getByTestId('finance-kebab')
        const has = await kebab.count() > 0
        if (role === 'Designer') { ok(!has, 'Designer: no ⋮ on Finance'); await c.close(); continue }
        ok(has, `${role}: Finance’s header has its ⋮`)
        await kebab.click(); await p.waitForTimeout(300)
        await shot(p, `8-finance-kebab-${role.toLowerCase()}-1440`)
        await p.getByTestId('finance-settings-door').click()
        await p.waitForURL(/section=finance/, { timeout: 10000 }).catch(() => {}); await settle(p, 900)
        const at = new URL(p.url()); const f = await frame(p)
        ok(at.pathname === '/settings' && at.searchParams.get('section') === 'finance' && at.searchParams.get('from') === '/company/finance/money-in', `${role}: Finance settings opens /settings?section=finance with ?from= the tab`, p.url())
        ok(f.h1[0] === 'Finance rules' && f.backLabel === 'Back to Finance', `${role}: “Finance rules”, Back to Finance`, JSON.stringify([f.h1, f.backLabel]))
        if (role === 'Accounting') ok(!f.list && (await p.locator('[data-testid="settings-finance"] [disabled], [data-testid="settings-finance"] [aria-disabled="true"]').count()) > 0, 'Accounting: one row — no list — and it reads only')
        await c.close()
      }
      signAs(sql, 'Owner')
    })

    /* ── 9 · no list on the places that are no row ── */
    await step('9 · Finance, Reports, the Compliance Navigator, Your profile and a member’s card draw no list', async () => {
      const { c, p } = await open(DESK, '/company/finance/todo')
      for (const url of ['/company/finance/todo', '/company/reports/leads', '/compliance', '/profile', '/company/members/germaine/profile']) {
        await go(p, url, 500)
        const f = await frame(p)
        ok(!f.list && !f.row, `${url}: no list`)
      }
      await c.close()
    })

    /* ── 10 · roles, both studios ── */
    await step('10 · roles: a Designer’s list, Marketing’s two rows, Accounting’s none — in both studios', async () => {
      for (const [studio, run, cookie] of [['Demo Studio', sql, false], ['Urban Home Design', uh, true]]) {
        signAs(run, 'Designer')
        let { c, p } = await open(DESK, '/settings?section=leads', cookie)
        let f = await frame(p)
        const want = studio === 'Demo Studio' ? 17 : 8   // Urban Home Design keeps Company from Designers (its menu): the Settings rows alone
        ok(f.rows.length === want && f.current[0] === 'leads', `${studio} · Designer: ${want} rows, the row marked`, JSON.stringify(f.rows))
        ok(await p.getByTestId('read-only-note').count() + await p.locator('[class*="note"]:has-text("Only Owners")').count() > 0, `${studio} · Designer: the row reads only, as today`)
        await shot(p, `10-${studio === 'Demo Studio' ? 'demo' : 'uh'}-designer-1440`)
        await c.close()
        signAs(run, 'Marketing')
        ;({ c, p } = await open(DESK, '/settings', cookie))
        f = await frame(p)
        ok(JSON.stringify(f.rows) === JSON.stringify(['integrations', 'leads']) && f.current[0] === 'leads' && f.h1[0] === 'Lead management', `${studio} · Marketing: Integrations and Lead management`, JSON.stringify([f.rows, f.h1]))
        await shot(p, `10-${studio === 'Demo Studio' ? 'demo' : 'uh'}-marketing-1440`)
        await go(p, '/company/integrations', 600)
        f = await frame(p)
        ok(f.current[0] === 'integrations', `${studio} · Marketing: Integrations marked`)
        await c.close()
        signAs(run, 'Accounting')
        ;({ c, p } = await open(DESK, '/settings', cookie))
        f = await frame(p)
        ok(!f.list && f.h1[0] === 'Finance rules', `${studio} · Accounting: Finance rules alone, no list`, JSON.stringify([f.list, f.h1]))
        await c.close()
        signAs(run, 'Owner')
        ;({ c, p } = await open(DESK, '/company/templates/quotes', cookie))
        f = await frame(p)
        ok(f.rows.length === 17 && f.current[0] === 'templates', `${studio} · Owner: 17 rows, Templates marked`, JSON.stringify(f.rows.length))
        const counts = (await frame(p)).counts
        ok(counts.length > 0 && counts.every(([, n, name]) => /^\d+$/.test(n) && new RegExp(`\\(${n} (approval|approvals|ask|asks)\\)$`).test(name)), `${studio} · Owner: what waits in a row — its number on the badge, the panel’s words in the row’s name (r19 2026-12-03, a deliberate change — REG-8320)`, JSON.stringify(counts))
        await shot(p, `10-${studio === 'Demo Studio' ? 'demo' : 'uh'}-owner-templates-1440`)
        await c.close()
      }
      putBack()
    })

    /* ── 11 · 320 and the ghosts ── */
    await step('11 · no sideways scroll at 320; the ghost draws the list where the page does (1440 · 390)', async () => {
      const { c, p } = await open(P320, '/settings')
      for (const url of ['/settings', '/settings?section=quotes', '/company/members', '/company/templates/quotes', '/company/finance/todo']) {
        await go(p, url, 500)
        const f = await frame(p)
        ok(f.over <= 0, `320 ${url}: no sideways scroll`, f.over)
      }
      await c.close()
      for (const url of ['/company/profile', '/settings?section=leads']) {
        const g = await ghostOf(DESK, url)
        const { c: c2, p: p2 } = await open(DESK, url); const f = await frame(p2); await c2.close()
        ok(g.sheet && !!g.pane && g.pane.l === f.list?.l && g.pane.w === f.list?.w && g.rows === 17, `1440 ${url}: the loader draws the list where the page does`, JSON.stringify([g.pane, g.rows, f.list]))
        /* (One Settings, the coordinator's ask) the list's ghost is the list itself — its words, the open row marked — so moving between rows never blinks */
        ok(g.current === f.current[0] && g.inert && ['Settings', ...GROUPS, 'Profile', 'Lead management', 'Quote rules', 'Studio notifications'].every((w) => g.text.includes(w)), `1440 ${url}: the ghost draws the list’s own words, ${f.current[0]} marked, inert`, JSON.stringify([g.current, g.inert, g.text.slice(0, 120)]))
        const gp = await ghostOf(PHONE, url)
        ok(gp.sheet && !gp.pane && !gp.l1, `390 ${url}: the loader draws no pane and no level-1 marker (a phone’s row is its own screen)`, JSON.stringify(gp))
      }
      const gl = await ghostOf(PHONE, '/settings')
      ok(gl.sheet && gl.page && gl.l1 && gl.rows === 17 && GROUPS.every((w) => gl.text.includes(w)) && !gl.current, '390 /settings: the loader draws the list as a page, in its own words, level 1', JSON.stringify([gl.page, gl.l1, gl.rows, gl.current]))
      /* what waits in a row: the page's counts (the Company panel's words, quiet), and the ghost gives each its room on the same rows */
      for (const [name, o, url] of [['1440', DESK, '/company/templates/quotes'], ['768', UP, '/company/templates/quotes'], ['390', PHONE, '/settings']]) {
        const { c: c3, p: p3 } = await open(o, url); const f3 = await frame(p3)
        /* (r19 2026-12-03, a deliberate change — REG-8320) the count wears the approval tone's disc, not the row's ink */
        const ink = await p3.locator('[data-testid="settings-row-count"]').first().evaluate((e) => { const pill = e.querySelector('span') ?? e; const row = e.parentElement?.querySelector('[data-row]'); return [getComputedStyle(pill).backgroundColor, row ? getComputedStyle(row).backgroundColor : null, getComputedStyle(pill).color, row ? getComputedStyle(row).color : null] }).catch(() => null)
        await shot(p3, `11-counts-${name}`); await c3.close()
        const g3 = await ghostOf(o, url)
        const rowsWith = f3.counts.map(([r]) => r).sort()
        ok(f3.counts.length > 0 && f3.counts.every(([, n, w]) => /^\d+$/.test(n) && new RegExp(`\\(${n} (approval|approvals|ask|asks)\\)$`).test(w)), `${name} ${url}: each row says what waits there — the number on its badge, the panel's words in its name (r19 2026-12-03, a deliberate change)`, JSON.stringify(f3.counts))
        ok(!!ink && ink[0] !== 'rgba(0, 0, 0, 0)' && ink[0] !== ink[1] && ink[2] !== ink[3], `${name}: the count on the approval tone's disc, not the row's ground or ink (r19 2026-12-03, a deliberate change — REG-8320)`, JSON.stringify(ink))
        ok(JSON.stringify(g3.counts.sort()) === JSON.stringify(rowsWith), `${name} ${url}: the ghost gives the same rows their count`, JSON.stringify([g3.counts, rowsWith]))
      }
      const gd = await ghostOf(DESK, '/settings')
      ok(gd.sheet && !!gd.pane && !gd.page, '1440 /settings: the loader draws Roles & access with the list beside it', JSON.stringify(gd))
      const gf = await ghostOf(DESK, '/company/finance/todo')
      ok(gf.sheet && !gf.pane, '1440 Finance: the loader draws no list', JSON.stringify(gf))
    })

    ok(errs.length === 0, 'no page errors', errs.slice(0, 3).join(' · '))
  } finally {
    putBack()
    await browser.close()
    dropPreviews()
  }
  ok(youOf(sql) === you0 && youOf(uh) === uhYou0, 'each studio’s signed-in member is as it was found')
  const after = tally(sql), uhAfter = tally(uh)
  const diff = (a, b) => { const m = new Map(a.split(',').map((x) => x.split(':'))); return b.split(',').map((x) => x.split(':')).filter(([k, v]) => m.get(k) !== v).map(([k, v]) => `${k} ${m.get(k)}→${v}`).join(' ') }
  ok(after === before && uhAfter === uhBefore, 'every table holds the rows it held, in each studio', `${diff(before, after)} | ${diff(uhBefore, uhAfter)}`)
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
