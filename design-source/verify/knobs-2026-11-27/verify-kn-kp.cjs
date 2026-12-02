// The studio knobs (2026-11-27) · lane KP — Vicky: "control per studio is needed"; the plan's 16 calls "All as recommended". Demo Studio and every
// new studio show OpenMaison's standard (no `knobs` row); a studio's own ask is a knob set for that studio alone (Urban Home Design holds its own).
// This probe asserts the rules, not today's words:
//  1  the console (Qanvast Ops › Studios): every knob listed with its standard; Demo Studio follows the standard on all of them, stores no row
//  2  a pick writes the studio's `knobs` row, says so with Undo; Undo removes it (the demo keeps no row); Back to the standard does the same
//  3  the knob a studio's Owner sets is read on the console; anyone but an Owner reads the console
//  4  the server: a studio's own action refuses a knob OpenMaison sets; the console's refuses the Owner's knob, an unknown key and a wrong value
//  5  Settings › Menu: a project's page is read only (who sets it, no control); the lists' choice writes the knob with Undo; a Designer reads
//  6  Urban Home Design: its console shows its knobs off the standard; Settings › Menu reads its page
//  7  what Designers see: every place of the menu for a Demo Designer; Urban Home's Designers keep theirs closed
//  8  Issues opens on the open ones for Demo and on All for Urban Home; the pill's first row and the address follow
//  9  a restore: Urban Home holds a value for every knob, the demo none, its menu carries no project page / lists / dashboardAuto (a scratch copy)
// 10  repair R207 on an Urban Home made before the knobs: the knobs, the menu's own choices kept, idempotent; a demo row of defaults is cleaned
// 11  (last) a new studio (through the sign-up) stores no notification rules and no knobs — the quiet start, as Demo Studio (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)
// 12  every width: no sideways scroll on the console, Settings › Menu and Issues — both studios; 320 is the gate
// Run against `next start` on a scratch DB (with its `<db>.studios/urban-home.db`, holding this round's knobs — a restore or R207) — never local.db.
// What it writes is put back. Usage: NODE_PATH=<repo>/node_modules node verify-kn-kp.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-kn-kp.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = process.env.BASE || (/^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`)
const REPO = path.resolve(__dirname, '../../..')
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const HOME = `${path.resolve(DB)}.studios`
const UH_DB = path.join(HOME, 'urban-home.db')
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (db) => (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const sql = sqlOn(DB), uh = sqlOn(UH_DB)
const setting = (run, key) => run(`select value from settings where key = '${key}'`)
const put = (run, key, v) => { if (v) run(`insert into settings (key, value, updated_at) values ('${key}', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); else run(`delete from settings where key = '${key}'`) }
const parse = (s) => { try { return JSON.parse(s) } catch { return null } }
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1300) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)

/* a server action called as a browser would (the build's own manifest names it) */
const MANIFEST = (() => { try { return JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node } catch { return {} } })()
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args, cookie = '') {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: `(no action ${file} · ${name})` }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}

/* what the probe puts back */
const KEEP = { you: sql(`select id from members where is_you = 1`), uhYou: uh(`select id from members where is_you = 1`), knobs: setting(sql, 'knobs'), menu: setting(sql, 'menu'), uhKnobs: setting(uh, 'knobs'), uhMenu: setting(uh, 'menu') }
const FOUND = (() => { try { return fs.readdirSync(HOME) } catch { return [] } })()
const newDbs = () => (fs.existsSync(HOME) ? fs.readdirSync(HOME).filter((f) => /\.db$/.test(f) && !FOUND.includes(f)) : [])
const as = (m) => sql(`update members set is_you = (id = '${m}')`)
const uhAs = (m) => uh(`update members set is_you = (id = '${m}')`)
const OWNER = sql(`select id from members where role = 'Owner' limit 1`)
const DESIGNER = sql(`select id from members where role = 'Designer' and coalesce(is_active, 1) = 1 limit 1`)
const ADMIN = sql(`select id from members where role = 'Admin' and coalesce(is_active, 1) = 1 limit 1`)
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'kn-kp-'))
/* a scratch copy of the base with its studios, for the script steps (a restore, a repair) — the served database is never restored */
const copyBase = (name) => {
  const f = path.join(TMP, `${name}.db`)
  sql(`vacuum into '${f}'`)
  fs.mkdirSync(`${f}.studios`, { recursive: true })
  uh(`vacuum into '${f}.studios/urban-home.db'`)
  return f
}
const run = (cmd, db) => execSync(cmd, { cwd: REPO, env: { ...process.env, DATABASE_URL: `file:${db}` }, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }).toString()

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const ctx = async (o = {}) => {
    const { uh: isUh, ...rest } = o
    const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...rest })
    if (isUh) await c.addCookies([UH])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return { c, p }
  }
  const knobRows = (p) => p.$$eval('[data-testid="qanvast-knob"]', (els) => els.map((e) => ({ key: e.dataset.knob, value: e.dataset.value, standard: e.dataset.standard, set: e.hasAttribute('data-set'), by: e.dataset.setBy, first: e.querySelector('[role="radio"]')?.getAttribute('aria-checked') === 'true', chips: e.querySelectorAll('[role="radio"]').length, live: [...e.querySelectorAll('[role="radio"]')].filter((b) => !b.disabled).length })))
  const knob = (p, key) => p.locator(`[data-testid="qanvast-knob"][data-knob="${key}"]`)
  let KEYS = [], PLATFORM = null, OWNED = null
  try {
    if (!KEEP.uhKnobs) { console.log('  ✗ the base’s Urban Home Design holds no knobs — restore the base (or run repair R207) first'); fail++; return }
    if (KEEP.knobs) { console.log('  ✗ the base’s demo already stores knobs — start from a clean scratch copy'); fail++; return }
    as(OWNER); uhAs(OWNER)
    const D = await ctx()
    const page = D.p

    await step('1 · the console: every knob with its standard; Demo Studio follows the standard and stores no row', async () => {
      await go(page, '/qanvast-ops/studios')
      const rows = await knobRows(page)
      KEYS = rows.map((r) => r.key)
      /* (the sales demo 2026-12-01, a deliberate change) `qanvastPartner` is a platform knob too now, but turning it off closes Qanvast Ops — the very console this probe presses in — for the studio (REG sales demo W-01), so the knob this probe flips is another one */
      const flippable = rows.filter((r) => r.by === 'platform' && r.key !== 'qanvastPartner')
      PLATFORM = flippable.find((r) => r.chips === 2) ?? flippable[0]
      OWNED = rows.find((r) => r.by === 'owner')
      ok(rows.length >= 9 && new Set(KEYS).size === rows.length, `the console lists every knob once (${rows.length})`)
      ok(rows.every((r) => r.chips >= 2 && r.standard), 'each with its values as chips and its standard named')
      ok(rows.every((r) => r.value === r.standard && r.first && !r.set), 'Demo Studio: every knob on OpenMaison’s standard — the first chip, the picked one', rows.filter((r) => r.value !== r.standard).map((r) => r.key))
      ok(await page.locator('[data-testid="qanvast-studio-knobs"]').getAttribute('data-off') === '0' && await page.locator('[data-testid="qanvast-knob-standard"]').count() === 0, '…nothing off the standard, no Back to the standard at rest')
      ok(!setting(sql, 'knobs'), 'the demo stores no knobs row')
      ok(!!PLATFORM && !!OWNED, 'knobs OpenMaison sets, and one the studio’s Owner sets')
      const firsts = await page.$$eval('[data-testid="qanvast-knob"]', (els) => els.map((e) => [...e.querySelectorAll('[role="radio"]')].map((b) => b.textContent.trim())))
      ok(firsts.every((l) => /standard/i.test(l[0]) && l.slice(1).every((x) => !/standard/i.test(x))), 'the first chip of each says it is the standard — it alone')
      await shot(page, 'kp-01-demo-console-1440', { fullPage: true })
    })

    await step('2 · a pick writes the studio’s row and says so with Undo; Undo and Back to the standard remove it', async () => {
      const k = PLATFORM.key, row = knob(page, k)
      await row.locator('[role="radio"]').nth(1).click()
      const stored = await until(() => parse(setting(sql, 'knobs')), (v) => !!v && !!v[k])
      ok(!!stored && Object.keys(stored).length === 1 && stored[k] && stored[k] !== PLATFORM.standard, `the demo’s knobs row holds the pick alone (${k})`, JSON.stringify(stored))
      ok(await row.getAttribute('data-set') !== null && await page.locator('[data-testid="qanvast-studio-knobs"]').getAttribute('data-off') === '1', 'the row reads as set — one off the standard')
      const undo = page.getByRole('button', { name: 'Undo' }).first()
      await undo.waitFor({ timeout: 6000 }).catch(() => {})
      ok(await undo.isVisible(), 'a snackbar with Undo')
      await shot(page, 'kp-02-demo-console-set-1440')
      await undo.click()
      ok(await until(() => setting(sql, 'knobs'), (v) => !v) === '', 'Undo puts the studio back on the standard — the demo’s row is gone')
      await page.waitForTimeout(600)
      ok(await row.getAttribute('data-value') === PLATFORM.standard, '…and the chips with it')
      await row.locator('[role="radio"]').nth(1).click()
      await until(() => parse(setting(sql, 'knobs')), (v) => !!v && !!v[k])
      await page.waitForTimeout(700)
      const back = row.locator('[data-testid="qanvast-knob-standard"]')
      ok(await back.count() === 1, 'a set knob offers Back to the standard')
      await back.locator('button').first().click().catch(() => back.click())
      ok(await until(() => setting(sql, 'knobs'), (v) => !v) === '', 'Back to the standard removes it')
      await page.waitForTimeout(700)
    })

    await step('3 · the Owner’s knob is read on the console; anyone but an Owner reads all of it', async () => {
      const own = knob(page, OWNED.key)
      ok(OWNED.live === 0, 'the Owner’s knob: its chips don’t press here')
      ok(await own.locator('[data-testid="qanvast-knob-owner"]').isVisible(), '…with where it is set')
      const others = [ADMIN, DESIGNER].filter(Boolean)
      for (const m of others) {
        as(m); await go(page, '/qanvast-ops/studios')
        const rows = await knobRows(page)
        const role = sql(`select role from members where id = '${m}'`)
        if (!rows.length) { ok(await page.locator('[data-testid="qanvast-studio-knobs"]').count() === 0, `${role}: the page’s own gate keeps the console closed`); continue }
        ok(rows.every((r) => r.live === 0) && await page.locator('[data-testid="qanvast-studio-knobs-read"]').isVisible() && await page.locator('[data-testid="qanvast-knob-standard"]').count() === 0, `${role}: reads the knobs — no chip presses, the rule in a line`)
        if (role === 'Admin') await shot(page, 'kp-03-demo-console-admin-1440', { fullPage: true })
      }
      as(OWNER)
    })

    await step('4 · the server refuses: a studio’s own action a platform knob; the console the Owner’s knob, an unknown key, a wrong value, a non-Owner', async () => {
      const err = (r) => (parse(r.value) ?? {}).error
      const a = await call('app/settings/knob-actions.ts', 'setOwnKnob', '/settings?section=menu', [{ key: PLATFORM.key, value: 'x' }])
      ok(!a.missing && typeof err(a) === 'string' && err(a).length > 0, 'Settings’ action refuses a knob OpenMaison sets, with its rule', a.value)
      const a2 = await call('app/settings/knob-actions.ts', 'setOwnKnob', '/settings?section=menu', [{ key: PLATFORM.key, value: (await knobRows(page)).find((r) => r.key === PLATFORM.key) ? 'schedule_first' : 'x' }])
      ok(typeof err(a2) === 'string', '…whatever value it is handed', a2.value)
      const b = await call('app/qanvast-ops/studios/actions.ts', 'setStudioKnob', '/qanvast-ops/studios', [{ studioId: 'this-studio', key: OWNED.key, value: 'all' }])
      ok(!b.missing && typeof err(b) === 'string', 'the console’s action refuses the Owner’s knob', b.value)
      const c = await call('app/qanvast-ops/studios/actions.ts', 'setStudioKnob', '/qanvast-ops/studios', [{ studioId: 'this-studio', key: 'not.a.knob', value: 'x' }])
      ok(typeof err(c) === 'string', '…an unknown key', c.value)
      const d = await call('app/qanvast-ops/studios/actions.ts', 'setStudioKnob', '/qanvast-ops/studios', [{ studioId: 'this-studio', key: PLATFORM.key, value: 'not-a-value' }])
      ok(typeof err(d) === 'string', '…a value that isn’t one of the knob’s', d.value)
      if (DESIGNER) {
        as(DESIGNER)
        const e = await call('app/qanvast-ops/studios/actions.ts', 'setStudioKnob', '/qanvast-ops/studios', [{ studioId: 'this-studio', key: PLATFORM.key, value: null }])
        ok(typeof err(e) === 'string', '…and a Designer', e.value)
        const f = await call('app/settings/knob-actions.ts', 'setOwnKnob', '/settings?section=menu', [{ key: OWNED.key, value: 'all' }])
        ok(typeof err(f) === 'string', 'Settings’ action refuses a Designer the Owner’s knob too', f.value)
        as(OWNER)
      }
      ok(!setting(sql, 'knobs'), 'nothing was written by a refused call')
    })

    await step('5 · Settings › Menu: a project’s page is read only; the lists’ choice writes the knob with Undo; a Designer reads', async () => {
      await go(page, '/settings?section=menu')
      const pg = page.locator('[data-testid="menu-project-page"]')
      ok(await pg.getAttribute('data-read-only') !== null && await pg.locator('button, [role="radio"], input').count() === 0, 'A project’s page: no control — read only')
      ok(await pg.getAttribute('data-value') === 'standard' && await page.locator('[data-testid="menu-project-page-standard"]').isVisible(), '…the studio’s page shown (Demo: the standard)')
      ok(await page.locator('[data-testid="menu-project-page-set-by"]').isVisible() && await pg.locator('[title]').count() === 0, '…with one line of who sets it — no native title')
      const lists = page.locator('[data-testid="menu-lists-open-on"]')
      ok(await lists.getAttribute('data-value') === 'open', 'the lists open on the open ones — the standard')
      await shot(page, 'kp-05-demo-settings-menu-1440', { fullPage: true })
      const menuBefore = setting(sql, 'menu')
      await page.locator('[data-testid="menu-lists-open-on-chips"] [role="radio"]').nth(1).click()
      const stored = await until(() => parse(setting(sql, 'knobs')), (v) => !!v && !!v[OWNED.key])
      ok(!!stored && stored[OWNED.key] === 'all' && Object.keys(stored).length === 1, 'the lists’ choice is the studio’s knob, in its knobs row', JSON.stringify(stored))
      ok(setting(sql, 'menu') === menuBefore, '…the saved menu untouched')
      ok(await until(() => lists.getAttribute('data-value'), (v) => v === 'all') === 'all', 'the chips follow')
      await page.getByRole('button', { name: 'Undo' }).first().waitFor({ timeout: 6000 }).catch(() => {})
      await page.getByRole('button', { name: 'Undo' }).first().click()
      ok(await until(() => setting(sql, 'knobs'), (v) => !v) === '', 'Undo puts it back — the demo stores no row again')
      if (DESIGNER) {
        as(DESIGNER); await go(page, '/settings?section=menu')
        const chips = page.locator('[data-testid="menu-lists-open-on-chips"] [role="radio"]')
        if (await chips.count()) ok(await chips.evaluateAll((els) => els.every((e) => e.disabled || e.getAttribute('aria-disabled') === 'true')), 'a Designer reads the lists’ choice, can’t change it')
        else ok(true, 'a Designer doesn’t open Settings › Menu')
        as(OWNER)
      }
    })

    const U = await ctx({ uh: true })
    const up = U.p
    await step('6 · Urban Home Design: its knobs off the standard on its console; Settings › Menu reads its page', async () => {
      await go(up, '/qanvast-ops/studios')
      const rows = await knobRows(up)
      const stored = parse(KEEP.uhKnobs) ?? {}
      ok(rows.length === KEYS.length && rows.every((r) => (stored[r.key] ?? r.standard) === r.value), 'each knob reads the studio’s stored value, else the standard', rows.filter((r) => (stored[r.key] ?? r.standard) !== r.value).map((r) => r.key))
      ok(rows.filter((r) => r.set).length === Object.keys(stored).length && Object.keys(stored).length > 0, `its knobs off the standard are counted (${Object.keys(stored).length})`)
      ok(await up.locator('[data-testid="qanvast-knob-standard"]').count() === rows.filter((r) => r.set && r.by === 'platform').length, 'Back to the standard on each set knob OpenMaison sets')
      await shot(up, 'kp-06-uh-console-1440', { fullPage: true })
      await go(up, '/settings?section=menu')
      const want = stored['projects.page'] === 'schedule_first' ? 'schedule' : 'standard'
      ok(await up.locator('[data-testid="menu-project-page"]').getAttribute('data-value') === want && await up.locator(`[data-testid="menu-project-page-${want}"]`).isVisible(), `Settings › Menu reads its page from the knob (${want})`)
      ok(await up.locator('[data-testid="menu-lists-open-on"]').getAttribute('data-value') === (stored['lists.open_on'] ?? 'open'), '…and its lists')
      await shot(up, 'kp-06-uh-settings-menu-1440', { fullPage: true })
      ok(!setting(sql, 'knobs'), 'the demo still stores none')
    })

    await step('7 · what Designers see: every place for a Demo Designer; Urban Home’s keep theirs closed', async () => {
      if (!DESIGNER) { ok(false, 'the base has a Designer'); return }
      const places = async (p) => p.$$eval('[data-place]', (els) => [...new Set(els.map((e) => e.getAttribute('data-place')))])
      as(OWNER); await go(page, '/leads')
      const owner = await places(page)
      as(DESIGNER); await go(page, '/leads')
      const demo = await places(page)
      /* (Studio menu 2026-11-28, a deliberate change — REG-7194) Marketplace moved into the studio menu: the rail shows Issues and Qanvast Ops, the studio block's menu Marketplace */
      const WANT = ['issues', 'qanvast-ops']
      await page.locator('[data-testid="studio-block"]').click(); await page.waitForTimeout(500)
      const inMenu = await page.locator('[data-testid="studio-menu-marketplace"]').count()
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      ok(WANT.every((k) => demo.includes(k)) && inMenu === 1, 'a Demo Designer’s menu shows Issues and Qanvast Ops again (the rail before 19 Nov), Marketplace in the studio menu (Studio menu 2026-11-28, a deliberate change)', `${demo.join(' · ')} | studio menu Marketplace ${inMenu}`)
      ok(owner.filter((k) => !demo.includes(k)).every((k) => k === 'contractors' || k === 'settings' || k === 'reports'), '…every place the Owner’s shows, bar what a studio turns on or the role’s own reach closes', owner.filter((k) => !demo.includes(k)).join(' · '))   // (One Settings 2026-11-28, a deliberate change) REG-7165: Reports opens only for a role that reads one of its tabs — a Designer's reach closes it
      await shot(page, 'kp-07-demo-designer-rail-1440')
      await go(page, '/tickets')
      ok(await page.locator('[data-testid="studio-tickets"]').count() === 1, 'a Demo Designer opens Issues')
      await go(page, '/marketplace')
      ok(!(await page.getByText('isn’t on your menu').count()) && new URL(page.url()).pathname === '/marketplace', '…and Marketplace')
      uhAs(DESIGNER); await go(up, '/leads')
      const theirs = await places(up)
      ok(WANT.every((k) => !theirs.includes(k)), 'an Urban Home Designer’s menu keeps the three closed, as before', theirs.join(' · '))
      await shot(up, 'kp-07-uh-designer-rail-1440')
      await go(up, '/tickets')
      ok(await up.locator('[data-testid="studio-tickets"]').count() === 0, '…and Issues stays behind its gate there')
      as(OWNER); uhAs(OWNER)
    })

    await step('8 · Issues opens on the open ones for Demo and on All for Urban Home; the first row and the address follow', async () => {
      for (const [name, p, run2, wantOn] of [['demo', page, sql, 'open'], ['uh', up, uh, 'all']]) {
        await go(p, '/tickets')
        const pill = p.locator('[data-testid="ticket-scope"]')
        if (!(await pill.count())) { ok(Number(run2(`select count(*) from tickets`)) === 0, `${name}: no issue yet — the first-run card`); continue }
        ok(await pill.getAttribute('data-opens-on') === wantOn && await pill.getAttribute('data-scope') === wantOn, `${name}: Issues opens on ${wantOn === 'open' ? 'the open ones' : 'All'}`, await pill.getAttribute('data-scope'))
        const cards = await p.locator('[data-testid="ticket-list"] > *').count()
        const said = Number(((await pill.innerText()).match(/·\s*(\d+)/) ?? [])[1] ?? -1)
        ok(said === cards, `${name}: the pill’s count is the list’s (${said})`, cards)
        await pill.locator('button').first().click(); await p.waitForTimeout(400)
        const order = await p.$$eval('[data-testid^="ticket-scope-"]', (els) => els.map((e) => e.getAttribute('data-testid').replace('ticket-scope-', '')))
        ok(order[0] === wantOn && order.length === 3 && ['all', 'open', 'done'].every((k) => order.includes(k)), `${name}: the list it opens on is the menu’s first row; All · Open · Closed all there`, order.join(' · '))
        await shot(p, `kp-08-${name}-issues-menu-1440`)
        await p.keyboard.press('Escape'); await p.waitForTimeout(300)
        const other = wantOn === 'open' ? 'all' : 'open'
        await go(p, `/tickets?scope=${other}`)
        ok(await p.locator('[data-testid="ticket-scope"]').getAttribute('data-scope') === other, `${name}: the address still asks for the other list (?scope=${other})`)
        await go(p, '/tickets')
      }
      await shot(page, 'kp-08-demo-issues-1440'); await shot(up, 'kp-08-uh-issues-1440')
      /* the ghost draws the page: the loader (the page's HTML with its scripts held back) */
      for (const [name, isUh] of [['demo', false], ['uh', true]]) {
        const G = await ctx({ uh: isUh, reducedMotion: 'reduce' })
        const full = BASE + '/tickets'
        await G.p.route((u) => u.href === full, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
        await G.p.goto(full, { waitUntil: 'commit' }).catch(() => {}); await G.p.waitForTimeout(1200)
        await shot(G.p, `kp-08-${name}-issues-ghost-1440`)
        await G.c.close()
      }
    })

    await step('9 · a restore (on a scratch copy): Urban Home holds a value for every knob it runs, the demo none', async () => {
      const f = copyBase('restore')
      run('npx tsx scripts/restore-baseline.ts', f)
      const d = sqlOn(f), u = sqlOn(`${f}.studios/urban-home.db`)
      ok(!setting(d, 'knobs'), 'the restored demo stores no knobs row')
      const k = parse(setting(u, 'knobs')) ?? {}
      /* (the sales demo 2026-12-01, a deliberate change) `qanvastPartner` (W-01) is stored only by a studio that is NOT a partner: its standard (on) is Urban Home's, so it holds no value of its own */
      ok(KEYS.length > 0 && KEYS.filter((key) => key !== 'qanvastPartner').every((key) => typeof k[key] === 'string') && (k.qanvastPartner ?? 'on') === 'on', `the restored Urban Home Design holds a value for every knob but the partner one, which stays the standard (${Object.keys(k).length})`, KEYS.filter((key) => !k[key]))
      const m = parse(setting(u, 'menu')) ?? {}
      ok(!('projectPage' in m) && !('listsOpenOn' in m), '…its saved menu carries no project page or lists of its own (they are knobs)')
      ok(m.dashboardAuto === false && m.on && m.on.dashboard === true, '…and no “Dashboard with the first project” — the Dashboard from the first day')
      ok(['issues', 'marketplace', 'qanvast-ops', 'credits'].every((p) => m.roles && m.roles[p] && m.roles[p].Designer === false), '…its Designers unticked for the four places the standard shows again')
      const rules = parse(setting(u, 'notification_rules')) ?? {}
      ok(rules.reach === 'reminders', '…and Reminders only stays theirs')
    })

    await step('10 · repair R207 on an Urban Home made before the knobs: its knobs, the menu’s own choice kept, idempotent', async () => {
      const f = copyBase('r207')
      const d = sqlOn(f), u = sqlOn(`${f}.studios/urban-home.db`)
      /* an older file: no knobs row; the menu still says its page and lists (the Owner chose the open ones), dashboardAuto on, no Designer ticks stored */
      const old = parse(setting(u, 'menu')) ?? {}
      for (const p of ['issues', 'marketplace', 'qanvast-ops', 'credits']) if (old.roles) delete old.roles[p]
      Object.assign(old, { projectPage: 'schedule', listsOpenOn: 'open', dashboardAuto: true })
      put(u, 'menu', JSON.stringify(old)); put(u, 'knobs', '')
      put(d, 'knobs', JSON.stringify({ [PLATFORM.key]: PLATFORM.standard }))   // a demo row holding only a default
      const out1 = run('npx tsx design-source/verify/knobs-2026-11-27/kn-kp-r207.mts', f)
      const k1 = setting(u, 'knobs'), m1 = setting(u, 'menu')
      const k = parse(k1) ?? {}, m = parse(m1) ?? {}
      ok(!setting(d, 'knobs'), 'the demo’s row of defaults is cleaned', out1)
      ok(k['projects.page'] === 'schedule_first' && !('lists.open_on' in k), 'the menu’s own page and lists win: Schedule first kept, the open ones stay the standard', k1)
      /* (the sales demo 2026-12-01, a deliberate change) the partner knob is not stored for a partner studio (see step 9) */
      ok(KEYS.filter((key) => key !== 'lists.open_on' && key !== 'qanvastPartner').every((key) => typeof k[key] === 'string'), '…and every other knob of theirs is set')
      ok(!('projectPage' in m) && !('listsOpenOn' in m) && m.dashboardAuto === false && m.on && m.on.dashboard === true, 'its menu: the two fields retired, dashboardAuto dropped', m1.slice(0, 200))
      ok(['issues', 'marketplace', 'qanvast-ops', 'credits'].every((p) => m.roles && m.roles[p] && m.roles[p].Designer === false), '…its Designers keep today’s reach')
      const out2 = run('npx tsx design-source/verify/knobs-2026-11-27/kn-kp-r207.mts', f)
      ok(setting(u, 'knobs') === k1 && setting(u, 'menu') === m1 && !setting(d, 'knobs'), 'a second run changes nothing', out2)
      /* a knob the console put back to the standard stays back: the row is there, so nothing is added */
      put(u, 'knobs', JSON.stringify({ 'todos.group_by': 'due' }))
      run('npx tsx design-source/verify/knobs-2026-11-27/kn-kp-r207.mts', f)
      ok(setting(u, 'knobs') === JSON.stringify({ 'todos.group_by': 'due' }), 'a studio of this round keeps exactly the knobs it stores — none added back')
    })

    await step('12 · every width, both studios: no sideways scroll on the console, Settings › Menu and Issues', async () => {
      const sizes = [['1280', { viewport: { width: 1280, height: 900 } }], ['1024t', { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }], ['768t', { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }],
        ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['844x390', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }], ['320', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }]]
      for (const [name, o] of sizes) {
        for (const isUh of [false, true]) {
          const X = await ctx({ ...o, uh: isUh })
          const who = isUh ? 'uh' : 'demo'
          for (const [what, url] of [['console', '/qanvast-ops/studios'], ['settings-menu', '/settings?section=menu'], ['issues', '/tickets']]) {
            await go(X.p, url, 900)
            ok(await noSideways(X.p), `${name} · ${who} · ${what}: no sideways scroll`)
            if (what === 'console') {
              const cut = await X.p.$$eval('[data-testid="qanvast-knob"] [role="radio"]', (els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.right > window.innerWidth + 1 || r.left < -1 }).length)
              ok(cut === 0, `${name} · ${who}: every chip inside the screen`, cut)
              await X.p.locator('[data-testid="qanvast-studio-knobs"]').scrollIntoViewIfNeeded().catch(() => {})
            }
            if (name !== '320' || what === 'console') await shot(X.p, `kp-12-${who}-${what}-${name}`, what === 'issues' ? {} : { fullPage: name !== '844x390' })
          }
          await X.c.close()
        }
      }
    })

    await step('11 · a new studio (through the sign-up) stores no notification rules and no knobs', async () => {
      const C = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
      await C.addCookies([{ name: 'om_seen', value: 'out', url: BASE }])
      const p = await C.newPage()
      await go(p, '/sign-up', 600)
      await p.locator('[data-testid="sign-up-kind"][data-kind="studio"] button').click(); await p.getByTestId('sign-up-continue').click(); await settle(p, 500)
      for (const [label, v] of [['Studio name', 'Probe Knobs Interiors'], ['Your name', 'Probe Owner'], ['Mobile number', '90007711']]) { const f = p.getByLabel(label, { exact: true }); await f.fill(''); await f.fill(v) }
      await p.getByTestId('sign-up-send').click(); await settle(p, 1200)
      await p.getByTestId('sign-up-digit').first().click(); await p.keyboard.type('123456'); await settle(p, 200)
      await p.getByTestId('sign-up-go').click()
      await p.waitForURL((u) => !/\/sign-up/.test(String(u)), { timeout: 20000 }).catch(() => {})
      await settle(p, 1500)
      const made = newDbs()
      ok(made.length === 1, `the studio is made in a database of its own (${made.join(', ') || 'none'})`)
      if (made[0]) {
        const n = sqlOn(path.join(HOME, made[0]))
        ok(n(`select count(*) from settings where key in ('notification_rules', 'knobs')`) === '0', 'its first records: no notification rules, no knobs — OpenMaison’s standard')
        await go(p, '/settings?section=notifications', 1500)
        const dlg = p.getByRole('dialog').filter({ hasText: /^Welcome,/ }); if (await dlg.count()) { await dlg.getByRole('button', { name: 'Not now' }).click().catch(() => {}); await settle(p, 400) }
        const row = (a, ch) => p.locator(`[data-testid="area-${a}"]`).getByRole('switch', { name: new RegExp(`— ${ch}$`) }).isChecked().catch(() => null)
        ok(await row('reminders', 'Email') === true && await row('leads', 'Email') === false && await row('quotes', 'WhatsApp') === false, 'its Settings › Studio notifications reads the quiet start, as Demo Studio’s (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)')
        await shot(p, 'kp-11-new-studio-notifications-1440')
        await go(p, '/qanvast-ops/studios')
        const rows = await knobRows(p)
        ok(rows.length === 0 || rows.every((r) => r.value === r.standard), 'every knob of a new studio on the standard')
      }
      await C.close()
    })

    ok(!errs.length, 'no page errors', errs.slice(0, 4).join(' · '))
    await D.c.close(); await U.c.close()
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', String(e && e.message || e).split('\n')[0])
  } finally {
    /* put back: who you are, each studio's knobs and menu; the studio the sign-up made and the scratch copies go */
    try {
      sql(`update members set is_you = (id = '${KEEP.you}')`); uh(`update members set is_you = (id = '${KEEP.uhYou}')`)
      put(sql, 'knobs', KEEP.knobs); put(sql, 'menu', KEEP.menu); put(uh, 'knobs', KEEP.uhKnobs); put(uh, 'menu', KEEP.uhMenu)
      /* the server back on the demo before the new studio's file goes (the sign-up opens the studio it made — r6a's rule) */
      if (newDbs().length) {
        try {
          const C = await browser.newContext({ viewport: { width: 1440, height: 1024 } }); const c = await C.newPage()
          await c.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await c.waitForTimeout(800)
          if ((await c.getByTestId('studio-name').innerText().catch(() => '')) !== 'Demo Studio') {
            const dlg = c.getByRole('dialog').filter({ hasText: /^Welcome,/ }); if (await dlg.count()) await dlg.getByRole('button', { name: 'Not now' }).click().catch(() => {})
            await c.getByTestId('studio-block').click(); await c.waitForTimeout(500)
            const m = c.locator('[role="menu"][aria-label="View as"]').first(); await m.waitFor({ timeout: 8000 }).catch(() => {})
            const f = m.getByTestId('demo-fold'); if (await f.count() && (await f.getAttribute('aria-expanded')) !== 'true') { await f.click(); await c.waitForTimeout(300) }
            await m.getByTestId('demo-studios').getByRole('menuitemradio').filter({ hasText: 'Demo Studio' }).click(); await c.waitForTimeout(2500)
          }
          await c.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await c.waitForTimeout(600)
          ok((await c.getByTestId('studio-name').innerText().catch(() => '')) === 'Demo Studio', 'the server is back on the demo studio')
          await C.close()
        } catch (e) { console.log('  ! could not switch the server back to the demo — restart it:', String(e).slice(0, 120)) }
      }
      for (const f of fs.existsSync(HOME) ? fs.readdirSync(HOME) : []) if (!FOUND.includes(f)) fs.rmSync(path.join(HOME, f), { recursive: true, force: true })
      fs.rmSync(TMP, { recursive: true, force: true })
      ok(setting(sql, 'knobs') === KEEP.knobs && setting(sql, 'menu') === KEEP.menu && setting(uh, 'knobs') === KEEP.uhKnobs && setting(uh, 'menu') === KEEP.uhMenu && sql(`select id from members where is_you = 1`) === KEEP.you && newDbs().length === 0, 'the knobs, the menus and who you are put back as found; nothing left beside the base')
    } catch (e) { fail++; console.log('  ✗ put back:', e.message) }
    await browser.close()
    console.log(`\nkn-kp: ${pass} ✓ · ${fail} ✗`)
    process.exit(fail ? 1 : 0)
  }
})()
