// Company › Members, calm (2026-11-22 — Vicky: "this members page looks soo overwhelming and out of our design standard compared to other listing
// and edit detailed/edit pages. Fix this as well."). The house's list and edit panel, one block per rule, each asserting it:
//  A · the page at rest      the title with its ⓘ (the roles paragraph word for word), Add member the one filled button (Owners / Admins), the
//                            scope pill "Active · n", Column settings, the house listing table (Member · Role · Reports to · Leads · Projects · New
//                            leads), one quiet row a member — no field, switch or button at rest; the foot's two doors; the Calm count
//  B · per role              Hui Min (Admin) as Dane; James (Manager): Projects for himself and his team only; Germaine (Designer): Member · Role ·
//                            Reports to, the read-only line, no Add member, no Projects
//  C · the row's tools       the ⋮ waits for the pointer (a finger keeps it); its rows (Open · Public profile · Copy email · Deactivate…); a
//                            refused Deactivate… says why in the row; Copy email copies
//  D · the panel             a press on a row opens the member's panel (the house Drawer), the row lit; every control the row carried: Role
//                            (Exceptions…), Reports to, Open to new leads, Max projects, Preferences, PayNow, Signature, About page, Public
//                            profile, Edit details, Deactivate — each with its rule, save and words (put back after)
//  E · Deactivate · Undo     the foot's Deactivate asks, deactivates (the panel closes), Undo brings them back; refused for an Admin on the Owner
//  F · invited · deactivated Add member (Accounting, no seat) invites: "Invited" beside the name, the Invited scope lists them, the row's Send
//                            again on the pointer, the panel's invitation line with Send again · Copy link · Cancel invitation (no Deactivate);
//                            Cancel → the Deactivated scope ("… · invitation cancelled …", its help line, Invite again); `?scope=deactivated`
//  G · Column settings       the tune opens the house drawer; Signature shown → its column; Reset
//  H · doors                 `?open=<id>` opens their panel and lights the row; `?open=me`; `?new=1` opens Add member; Set who they report to
//  I · widths                1024 / 768 touch (the tablet set, the ⋮ at rest, no sideways page), 390 cards + the panel as a sheet, 320 no sideways
//  J · the ghost             the loader draws the page: the scope pill, the table's head and nine rows, no field or switch
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every table it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-mb.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-mb.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const json = (q) => { const out = execSync(`sqlite3 -cmd ".timeout 30000" -json "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `mb-${process.pid}.sql`); fs.writeFileSync(f, text); execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 256 * 1024 * 1024 }); fs.unlinkSync(f) }
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (p, ms = 600) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
const go = async (p, url, ms = 1500) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, ms) }
const shot = (p, name, full = false) => p.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full }).catch(() => {})
const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '')
const youAre = (id) => sql(`update members set is_you = (id = '${id}')`)
const snackText = async (p) => (await p.locator('[role="status"][aria-live="polite"]').last().innerText().catch(() => '')).replace(/\s+/g, ' ')
const snack = async (p, re) => { for (let i = 0; i < 30; i++) { const t = await snackText(p); if (re.test(t)) return t; await p.waitForTimeout(200) } return snackText(p) }
const tip = async (p) => { for (let i = 0; i < 15; i++) { const t = await text(p.locator('[role="tooltip"]')); if (t) return t; await p.waitForTimeout(150) } return '' }
const until = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 250)) } return false }
const eff = (loc) => loc.evaluate((el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return Math.round(o * 100) / 100 })

const TABLE = '[data-testid="members-table"]'
const row = (p, id) => p.locator(`${TABLE} [data-testid="member-row"][data-member-id="${id}"]`)
const panel = (p) => p.getByTestId('member-panel')
const heads = (p) => p.locator(`${TABLE} [role="columnheader"]`).allTextContents().then((xs) => xs.map((x) => x.trim()).filter(Boolean))
const cellOf = (p, id, key) => row(p, id).locator(`[role="cell"][data-col="${key}"]`)
const scopeWords = (p) => text(p.locator('[data-testid="members-scope"] button [class*="__label"]'))
const openPanel = async (p, id) => { await p.locator(`[role="table"] [data-member-id="${id}"] [role="cell"][data-col="role"]`).click(); await panel(p).waitFor({ timeout: 5000 }); await p.waitForTimeout(450) }
const closePanel = async (p) => { await p.getByRole('dialog').filter({ has: p.getByTestId('member-panel') }).getByRole('button', { name: 'Close' }).first().click().catch(() => {}); await p.waitForTimeout(450) }
/* (the sales demo 2026-12-01, a deliberate change) members carry surnames now ("Dane Lim"): the probe reads each member's name from its own DB — FN the full name, GN the given name (the snackbars' word, `firstNameOf`) */
const FN = (id) => sql(`select name from members where id = '${id}'`)
const GN = (id) => FN(id).trim().split(/\s+/)[0]
const ESC = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const pick = async (p, combo, option) => { await combo.click(); await p.waitForTimeout(250); await p.getByRole('option', { name: option, exact: true }).first().click(); await p.waitForTimeout(300) }
const RULES = 'Owners and Admins run the studio and assign any lead; only an Owner makes another Owner, and nobody changes their own role. A Manager assigns within their team — the Designers who report to them. A Designer keeps the leads assigned to them. Accounting keeps the books — Finance and each project’s money, never a lead. Who sees which leads is set under Settings › Roles & access.'

/* the Calm count — the uh-r3 tools' measure.js (UHM), carried here so the probe stands alone: press · purple accents · words, the menu left out */
const UHM = () => {
  const root = document.body
  const nav = [...document.querySelectorAll('nav[aria-label="Workspace"], [data-rail], aside[class*="rail"], [data-testid="settings-list"]')]   // (One Settings 2026-11-28, a deliberate change) Settings' list is a menu too — left out as the rail is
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
/* the page before this round, counted by the same rule on the same base (base 26bb47d0, lane.db, 2026-11-22, 1440×1024, a mouse) */
const BEFORE = { dane: { press: 68, purple: 29, words: 353 }, germaine: { press: 34, purple: 6, words: 290 } }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  { const w = await b.newPage(); await w.goto(BASE + '/leads', { waitUntil: 'networkidle' }).catch(() => {}); await w.waitForTimeout(2000); await w.close() }   // the app's own lazy writes first
  const you0 = sql(`select id from members where is_you = 1`).split('\n')[0] || 'dane'
  const TABLES = sql(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%' order by name`).split('\n').filter(Boolean)
  const hashOf = (t) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "select * from \\"${t}\\" order by rowid" | shasum`).toString().trim()
  const before = new Map(TABLES.map((t) => [t, hashOf(t)]))
  const kept = new Map(TABLES.map((t) => [t, json(`select * from "${t}"`)]))
  const putBack = () => {
    const changed = TABLES.filter((t) => hashOf(t) !== before.get(t))
    if (!changed.length) return changed
    let q = 'PRAGMA foreign_keys = OFF;\nBEGIN;\n'
    for (const t of changed) {
      q += `DELETE FROM "${t}";\n`
      for (const r of kept.get(t)) q += `INSERT INTO "${t}" (${Object.keys(r).map((k) => `"${k}"`).join(',')}) VALUES (${Object.values(r).map(lit).join(',')});\n`
    }
    q += `UPDATE members SET is_you = (id = '${you0}');\nCOMMIT;\n`
    sqlFile(q)
    return changed
  }
  const ctxs = []
  const desk = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); ctxs.push(c); await c.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('om.columns.members')) localStorage.removeItem(k) } catch {} }); return c }
  const touch = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); ctxs.push(c); return c }
  const page = async (c, tag) => { const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  const active = Number(sql(`select count(*) from members where is_active = 1`))
  try {
    // ── A · the page at rest (Dane, the Owner) ───────────────────────────────────────────────────────────────────────────────────────────────
    await step('A · the page at rest', async () => {
      youAre('dane')
      const c = await desk(); const p = await page(c, 'A')
      await go(p, '/company/members', 1800)
      ok(await p.getByTestId('members').count() === 1 && await p.locator(TABLE).count() === 1, 'the house listing table (members-table) inside the page')
      ok(JSON.stringify(await heads(p)) === JSON.stringify(['Member', 'Role', 'Reports to', 'Leads', 'Projects', 'New leads']), 'the heads: Member · Role · Reports to · Leads · Projects · New leads', await heads(p))
      ok(await p.locator(`${TABLE} [data-testid="member-row"]`).count() === active, `a row for every active member (${active})`)
      ok(await p.locator(`${TABLE} [role="combobox"], ${TABLE} [role="switch"], ${TABLE} input`).count() === 0, 'no field, switch or input in the list at rest')
      ok(await p.getByTestId('members-rules').count() === 1, 'the ⓘ beside the title')
      ok(await text(p.locator('section[aria-labelledby="members-title"] h2')) === 'People and roles', 'the list\'s title, People and roles (R-254), at the start of its bar')
      await p.getByTestId('members-rules').hover(); ok((await tip(p)) === RULES, '…its words are the roles paragraph, word for word', await tip(p)); await p.mouse.move(700, 900)
      ok(await p.locator('header').getByRole('button', { name: 'Add member' }).count() === 1, 'Add member in the header')
      ok(new RegExp(`^Active · ${active}$`).test(await scopeWords(p)), `the scope pill "Active · ${active}"`, await scopeWords(p))
      ok(await p.getByTestId('members-columns').count() === 1, 'Column settings (tune)')
      ok(await p.getByTestId('members-visibility-link').count() === 1 && await p.getByTestId('members-roles-link').count() === 1, 'the foot: Who sees which leads · What can each role do?')
      ok(/Who sees which leads is set under Settings › Roles & access\./.test(await text(p.locator('p').filter({ has: p.getByTestId('members-visibility-link') }))), '…its sentence kept')
      ok(new RegExp(`${ESC(GN('dane'))}.*\\(you\\)`).test(await text(cellOf(p, 'dane', 'member'))) && /dane@/.test(await text(cellOf(p, 'dane', 'member'))), 'Dane (you) with his email')
      ok(await text(cellOf(p, 'dane', 'role')) === 'Owner' && await text(cellOf(p, 'dane', 'reportsTo')) === '—', 'Owner · —')
      const team = sql(`select id from members where manager_id = 'james' and is_active = 1`).split('\n').filter(Boolean)
      const teamCell = await text(cellOf(p, 'james', 'reportsTo'))
      ok(/^Team: /.test(teamCell) && team.length >= 2 && team.every((id) => teamCell.includes(GN(id))), `James: Team: ${team.map(GN).join(', ')}`, teamCell)
      ok((await text(cellOf(p, 'michelle', 'reportsTo'))).includes(GN('james')) && await text(cellOf(p, 'alex', 'reportsTo')) === 'No manager', 'Michelle reports to James; Alex: No manager')
      ok(await text(cellOf(p, 'huimin', 'newLeads')) === 'Not taking' && await text(cellOf(p, 'sarah', 'newLeads')) === 'Open', 'New leads: Hui Min Not taking, Sarah Open')
      const cap = Number(sql(`select coalesce(project_capacity, 0) from members where id = 'michelle'`))
      ok(new RegExp(`^\\d+ of ${cap}$`).test(await text(cellOf(p, 'michelle', 'projects'))), `Projects "n of ${cap}" (Michelle's own capacity)`, await text(cellOf(p, 'michelle', 'projects')))
      ok(await text(cellOf(p, 'priya', 'projects')) === '—' && await text(cellOf(p, 'priya', 'newLeads')) === '—', 'Accounting: no projects, no new leads (—)')
      ok(String(await text(cellOf(p, 'sarah', 'leads'))) === sql(`select count(*) from lead_assignees a join leads l on l.id = a.lead_id where a.member_id = 'sarah' and l.deleted_at is null and l.direct = 0`), 'Leads: the listing\'s count')
      const got = await p.evaluate(UHM)
      ok(got.press <= Math.round(BEFORE.dane.press * 0.5) && got.purple <= 6 && got.words < BEFORE.dane.words, `the Calm count as Dane: ${JSON.stringify(got)} (was ${JSON.stringify(BEFORE.dane)})`)
      await shot(p, 'a-dane-1440')
    })

    // ── B · per role ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('B · per role', async () => {
      youAre('germaine')
      const c = await desk(); const p = await page(c, 'B-germaine')
      await go(p, '/company/members', 1800)
      ok(JSON.stringify(await heads(p)) === JSON.stringify(['Member', 'Role', 'Reports to']), 'Germaine (Designer): Member · Role · Reports to — Leads and New leads in Column settings, no Projects', await heads(p))
      ok(await p.getByRole('button', { name: 'Add member' }).count() === 0 && await p.getByTestId('read-only-line').count() === 1, '…no Add member; the read-only line')
      ok(new RegExp(`${ESC(GN('germaine'))}.*\\(you\\)`).test(await text(cellOf(p, 'germaine', 'member'))), '…her own row says (you)')
      const got = await p.evaluate(UHM)
      ok(got.press <= BEFORE.germaine.press && got.words < BEFORE.germaine.words, `the Calm count as Germaine: ${JSON.stringify(got)} (was ${JSON.stringify(BEFORE.germaine)})`)
      await shot(p, 'b-germaine-1440')
      /* her own panel: the switch, the preferences, her PayNow and her signature are hers; the role, reporting line and capacity are not */
      await openPanel(p, 'germaine')
      const pn = panel(p)
      ok(await pn.getByRole('switch', { name: new RegExp(`^${ESC(GN('germaine'))}.* open to new leads$`) }).isEnabled(), 'her own panel: Open to new leads is hers')
      ok(await pn.getByTestId('member-role').locator('button, input').first().isDisabled() && await pn.getByTestId('member-capacity').locator('button, input').first().isDisabled(), '…Role and Max projects read only')
      ok(await pn.getByRole('button', { name: 'Preferences' }).count() === 1 && await pn.getByTestId('member-paynow-edit').count() === 1 && await pn.getByTestId('member-about').count() === 1, '…Preferences, her PayNow, her Public profile')
      ok(await p.getByTestId('member-your-profile').count() === 1 && await p.getByTestId('member-deactivate').count() === 0, '…the pencil opens Your profile; no Deactivate')
      await closePanel(p)
      await openPanel(p, 'dane')
      ok(await panel(p).getByRole('switch', { name: new RegExp(`^${ESC(GN('dane'))}.* open to new leads$`) }).isDisabled() && await p.getByTestId('member-edit').count() === 0 && await panel(p).getByTestId('member-paynow').count() === 0, 'Dane\'s panel for her: read only, no pencil, no PayNow')
      ok(await panel(p).getByText('On the About page').count() === 1 && await panel(p).getByTestId('member-about').count() === 0, '…the About page said, Public profile not hers to open')
      await shot(p, 'b-germaine-panel-dane-1440')
      await c.close()

      youAre('james')
      const c2 = await desk(); const p2 = await page(c2, 'B-james')
      await go(p2, '/company/members', 1800)
      ok(JSON.stringify(await heads(p2)) === JSON.stringify(['Member', 'Role', 'Reports to', 'Leads', 'Projects', 'New leads']), 'James (Manager): the six columns')
      ok(/^\d+ of \d+$/.test(await text(cellOf(p2, 'sarah', 'projects'))) && await text(cellOf(p2, 'alex', 'projects')) === '—' && /^\d+ of \d+$/.test(await text(cellOf(p2, 'james', 'projects'))), '…Projects for himself and his team (Sarah), not for Alex — the Workload\'s own reach')
      await c2.close()

      youAre('huimin')
      const c3 = await desk(); const p3 = await page(c3, 'B-huimin')
      await go(p3, '/company/members', 1800)
      ok(await p3.locator('header').getByRole('button', { name: 'Add member' }).count() === 1, 'Hui Min (Admin): Add member')
      await openPanel(p3, 'dane')
      ok(await panel(p3).getByTestId('member-role').locator('button, input').first().isDisabled(), '…the Owner\'s role is not hers to change')
      ok(await p3.getByRole('dialog').getByRole('button', { name: 'Deactivate' }).isDisabled(), '…nor to deactivate the Owner (the foot rests)')
      await p3.getByRole('dialog').getByRole('button', { name: 'Deactivate' }).locator('..').hover({ force: true }); ok(/Only an Owner deactivates an Owner/.test(await tip(p3)), '…and says why', await tip(p3))
      await c3.close()
      youAre('dane')
    })

    // ── C · the row's tools ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('C · the row\'s tools', async () => {
      youAre('dane')
      const c = await desk({ permissions: ['clipboard-read', 'clipboard-write'] }); const p = await page(c, 'C')
      await go(p, '/company/members', 1800)
      const more = row(p, 'sarah').getByTestId('member-more')
      await p.mouse.move(700, 960); await p.waitForTimeout(300)
      ok(await eff(more) === 0, 'the ⋮ waits for the pointer (opacity 0 at rest)')
      await cellOf(p, 'sarah', 'leads').hover(); await p.waitForTimeout(350)
      ok(await eff(more) === 1, '…and shows on the row\'s hover')
      await more.click(); await p.waitForTimeout(400)
      const items = await p.getByRole('menu').getByRole('menuitem').allInnerTexts()
      ok(['Open', 'Public profile', 'Copy email', 'Deactivate…'].every((x) => items.some((i) => i.startsWith(x))), 'its rows: Open · Public profile · Copy email · Deactivate…', items)
      await p.getByRole('menuitem', { name: /^Copy email/ }).click()
      ok(/Email copied/.test(await snack(p, /Email copied/)) && (await p.evaluate(() => navigator.clipboard.readText().catch(() => ''))) === 'sarah@demostudio.sg', 'Copy email copies it')
      await cellOf(p, 'dane', 'leads').hover(); await row(p, 'dane').getByTestId('member-more').click(); await p.waitForTimeout(400)
      const own = await p.getByRole('menu').getByRole('menuitem').allInnerTexts()
      ok(!own.some((i) => /Deactivate/.test(i)), 'your own row offers no Deactivate', own)
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      /* the ⋮'s Open opens the panel */
      await cellOf(p, 'alex', 'leads').hover(); await row(p, 'alex').getByTestId('member-more').click(); await p.waitForTimeout(300)
      await p.getByRole('menuitem', { name: /^Open/ }).click(); await p.waitForTimeout(600)
      ok(await panel(p).count() === 1 && (await panel(p).getAttribute('data-panel-member')) === 'alex', '⋮ › Open opens Alex\'s panel')
      await c.close()
    })

    // ── D · the panel: every control, its rule, its save ───────────────────────────────────────────────────────────────────────────────────
    await step('D · the panel', async () => {
      youAre('dane')
      const c = await desk(); const p = await page(c, 'D')
      await go(p, '/company/members', 1800)
      await openPanel(p, 'michelle')
      const pn = panel(p)
      ok(await p.getByRole('dialog', { name: new RegExp(`^${ESC(GN('michelle'))}.* — member$`) }).count() === 1, 'a press on Michelle\'s row opens her panel (the house Drawer)')
      ok(await row(p, 'michelle').getAttribute('data-selected') !== null, '…her row lit while it is open')
      ok(/michelle@demostudio\.sg/.test(await text(pn)) && /9772 6315/.test(await text(pn)) && /\d+ leads · \d+ of 2 projects/.test(await text(pn)), 'her head: email, phone, leads · projects')
      ok(await pn.getByRole('heading', { name: 'Role & team' }).count() === 1 && await pn.getByRole('heading', { name: 'New leads' }).count() === 1 && await pn.getByRole('heading', { name: 'Payments' }).count() === 1 && await pn.getByRole('heading', { name: 'Client portal' }).count() === 1, '…Role & team · New leads · Payments · Client portal')
      await shot(p, 'd-panel-michelle-1440')
      /* Reports to */
      await pick(p, pn.locator('[data-reports-to="michelle"] [role="combobox"]'), 'No manager')
      ok(new RegExp(`${ESC(FN('michelle'))} has no manager now`).test(await snack(p, /no manager/)) && await until(async () => sql(`select coalesce(manager_id, 'none') from members where id = 'michelle'`) === 'none'), 'Reports to → No manager: saved, said')
      await settle(p, 900)
      ok(await text(cellOf(p, 'michelle', 'reportsTo')) === 'No manager', '…the row follows')
      await pick(p, pn.locator('[data-reports-to="michelle"] [role="combobox"]'), FN('james'))
      ok(await until(async () => sql(`select manager_id from members where id = 'michelle'`) === 'james'), '…and back to James')
      /* Open to new leads */
      await pn.getByRole('switch', { name: new RegExp(`^${ESC(GN('michelle'))}.* open to new leads$`) }).click({ force: true }); await p.waitForTimeout(300)
      ok(new RegExp(`${ESC(FN('michelle'))} isn’t taking new leads`).test(await snack(p, /taking new leads/)) && sql(`select accepting_leads from members where id = 'michelle'`) === '0', 'Open to new leads off: saved, said')
      await settle(p, 900)
      ok(await pn.getByTestId('member-closed').count() === 1 && await text(cellOf(p, 'michelle', 'newLeads')) === 'Not taking', '…"Not taking new leads" in the panel, "Not taking" in the row')
      await pn.getByRole('switch', { name: new RegExp(`^${ESC(GN('michelle'))}.* open to new leads$`) }).click({ force: true }); await settle(p, 900)
      ok(sql(`select accepting_leads from members where id = 'michelle'`) === '1', '…and on again')
      /* Max projects */
      await pick(p, pn.getByTestId('member-capacity').getByRole('combobox'), '3 projects')
      ok(new RegExp(`${ESC(FN('michelle'))} takes up to 3 projects`).test(await snack(p, /takes up to/)) && sql(`select project_capacity from members where id = 'michelle'`) === '3', 'Max projects → 3: saved, said')
      await settle(p, 900)
      ok(/ of 3$/.test(await text(cellOf(p, 'michelle', 'projects'))), '…the row\'s Projects follows ("n of 3")')
      await pick(p, pn.getByTestId('member-capacity').getByRole('combobox'), '2 projects')
      /* Role (and its Exceptions…) */
      await pn.getByTestId('member-role').getByRole('combobox').click(); await p.waitForTimeout(300)
      ok(await p.getByTestId('member-exceptions').count() === 1, 'the Role menu\'s Exceptions… (the Owner\'s)')
      await p.getByRole('option', { name: 'Manager', exact: true }).click()
      ok(new RegExp(`${ESC(FN('michelle'))} is now a Manager`).test(await snack(p, /is now/)) && sql(`select role from members where id = 'michelle'`) === 'Manager', 'Role → Manager: saved, said')
      await settle(p, 1000)
      ok(await text(cellOf(p, 'michelle', 'role')) === 'Manager' && /^Team: |No designers report/.test(await text(cellOf(p, 'michelle', 'reportsTo'))), '…the row says Manager and her team')
      await pn.getByTestId('member-role').getByRole('combobox').click(); await p.waitForTimeout(300)
      await p.getByRole('option', { name: 'Designer', exact: true }).click(); await settle(p, 900)
      sql(`update members set manager_id = 'james' where id = 'michelle'`)
      /* Preferences · PayNow · Signature · Public profile · Edit details */
      await pn.getByRole('button', { name: 'Preferences' }).click(); await p.waitForTimeout(600)
      ok(await p.getByRole('dialog').filter({ hasText: /Specialty|Must match|preferences/i }).count() >= 1, 'Preferences opens the lead preferences dialog')
      await p.keyboard.press('Escape'); await p.waitForTimeout(400)
      await pn.getByTestId('member-paynow-edit').click(); await p.waitForTimeout(600)
      ok(await p.getByRole('dialog').filter({ hasText: /PayNow/ }).count() >= 1, 'PayNow\'s Change opens the PayNow dialog')
      await p.keyboard.press('Escape'); await p.waitForTimeout(400)
      ok(await pn.getByTestId('member-signature').filter({ hasText: 'Signature: not set' }).count() === 1, '"Signature: not set" for a member who hasn\'t drawn it')
      await pn.getByTestId('member-signature').hover(); ok(/adds it from Signature on any quote they prepare/.test(await tip(p)), '…and how they add it, on a hover')
      await p.getByTestId('member-edit').click(); await p.waitForTimeout(600)
      ok(await p.getByTestId('member-edit-dialog').count() === 1, 'the head\'s pencil opens Edit details')
      await p.getByRole('dialog', { name: new RegExp(`Edit ${ESC(GN('michelle'))}`) }).getByRole('button', { name: 'Cancel' }).click(); await p.waitForTimeout(400)
      await pn.getByTestId('member-about').click(); await p.waitForURL(/\/company\/members\/michelle\/profile/, { timeout: 8000 }).catch(() => {})
      ok(/\/company\/members\/michelle\/profile/.test(p.url()), 'Public profile opens her page')
      await go(p, '/company/members', 1500)
      /* your own panel: Add your signature when it isn't set, Your profile from the pencil */
      const sig = sql(`select coalesce(signature_kind, '') from members where id = 'dane'`)
      sql(`update members set signature_kind = null where id = 'dane'`)
      await go(p, '/company/members', 1500)
      await openPanel(p, 'dane')
      ok(await panel(p).getByTestId('member-signature').getByRole('button', { name: 'Add your signature' }).count() === 1 && await p.getByTestId('member-your-profile').count() === 1, 'your own panel: Add your signature, the pencil to Your profile')
      ok(await panel(p).getByTestId('member-role').locator('button, input').first().isDisabled(), '…your own role rests')
      await panel(p).getByTestId('member-role').locator('span').first().hover({ force: true }); ok(/You’re the studio’s Owner — make another member an Owner/.test(await tip(p)), '…and says how ownership passes', await tip(p))
      sql(`update members set signature_kind = ${sig ? `'${sig}'` : 'null'} where id = 'dane'`)
      await c.close()
    })

    // ── E · Deactivate · Undo ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('E · Deactivate and Undo', async () => {
      youAre('dane')
      const c = await desk(); const p = await page(c, 'E')
      await go(p, '/company/members', 1800)
      await openPanel(p, 'alex')
      await p.getByTestId('member-deactivate').click(); await p.waitForTimeout(500)
      const dlg = p.getByRole('dialog', { name: new RegExp(`^Deactivate ${ESC(GN('alex'))}.*\\?$`) })
      ok(await dlg.count() === 1 && /leaves every picker/.test(await text(dlg)), 'the foot\'s Deactivate asks, naming what it lets go')
      await dlg.getByRole('button', { name: 'Deactivate' }).click()
      const s = await snack(p, new RegExp(`${ESC(FN('alex'))} deactivated`))
      ok(new RegExp(`${ESC(FN('alex'))} deactivated`).test(s) && sql(`select is_active from members where id = 'alex'`) === '0', 'Alex deactivated (snackbar with Undo)')
      ok(await until(async () => await panel(p).count() === 0 && await row(p, 'alex').count() === 0), '…the panel closes, the row leaves the Active list')
      await p.locator('[role="status"]').getByRole('button', { name: 'Undo' }).click()
      ok(new RegExp(`${ESC(FN('alex'))} is back`).test(await snack(p, /is back/)) && sql(`select is_active from members where id = 'alex'`) === '1', 'Undo brings Alex back')
      await settle(p, 1000)
      ok(await row(p, 'alex').count() === 1, '…in the list again')
      await c.close()
    })

    // ── F · invited and deactivated ────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('F · invited and deactivated', async () => {
      youAre('dane')
      const c = await desk(); const p = await page(c, 'F')
      await go(p, '/company/members', 1800)
      await p.locator('header').getByRole('button', { name: 'Add member' }).click(); await p.waitForTimeout(500)
      const add = p.getByRole('dialog', { name: 'Add member' })
      await add.getByLabel('Name').fill('Probe Invitee')
      await add.getByRole('combobox', { name: 'Role' }).click(); await p.getByRole('option', { name: 'Accounting', exact: true }).click(); await p.waitForTimeout(200)
      await add.getByLabel('Phone').fill('91230095')
      await add.getByRole('button', { name: 'Add member' }).click()
      await snack(p, /Probe Invitee added/); await settle(p, 1400)
      const id = sql(`select id from members where name = 'Probe Invitee'`)
      ok(!!id && await until(async () => /invited/i.test(await text(cellOf(p, id, 'member').locator('span[class*="__name"]')))), 'Add member invites: "Invited" beside the new name')
      await p.locator('[data-testid="members-scope"] button').click(); await p.getByTestId('members-scope-invited').waitFor({ timeout: 5000 }).catch(() => {})
      ok(/Invited/.test(await text(p.getByTestId('members-scope-invited'))) && /1/.test(await text(p.getByTestId('members-scope-invited'))), 'the scope pill\'s Invited · 1', await text(p.getByTestId('members-scope-invited')))
      await p.getByTestId('members-scope-invited').click()
      ok(await until(async () => await p.locator(`${TABLE} [data-testid="member-row"]`).count() === 1 && /scope=invited/.test(p.url())), '…lists them alone (?scope=invited)')
      await cellOf(p, id, 'leads').hover().catch(() => cellOf(p, id, 'role').hover()); await p.waitForTimeout(300)
      ok(await row(p, id).getByTestId('member-invite-send').count() === 1, 'the row\'s Send again on the pointer')
      await openPanel(p, id)
      ok(new RegExp(`Invited by ${ESC(GN('dane'))}.* on`).test(await text(panel(p).getByTestId('member-invite'))) && await panel(p).getByTestId('member-invite-copy').count() === 1 && await panel(p).getByTestId('member-invite-cancel').count() === 1, 'the panel: the invitation\'s line with Send again · Copy link · Cancel invitation')
      ok(await p.getByTestId('member-deactivate').count() === 0, '…no Deactivate while they are invited')
      await shot(p, 'f-invited-panel-1440')
      await panel(p).getByTestId('member-invite-cancel').click()
      ok(/Invitation to Probe Invitee cancelled/.test(await snack(p, /cancelled/)), 'Cancel invitation (with Undo)')
      await go(p, '/company/members?scope=deactivated', 1600)
      ok(/^Deactivated · \d+$/.test(await scopeWords(p)), '?scope=deactivated lands on the Deactivated list', await scopeWords(p))
      ok(/Out of every picker and every team/.test(await text(p.getByTestId('members'))), '…with its line')
      const gone = p.locator(`[data-testid="members-inactive"] [data-member-id="${id}"]`)
      ok(/Invitation cancelled \d+ /.test(await text(gone)) && /Accounting/.test(await text(gone)) && await gone.getByTestId('member-invite-again').count() === 1, '…"Invitation cancelled …" (Accounting in its Role column) with Invite again')
      await openPanel(p, id).catch(() => {})
      ok(/Invitation cancelled/.test(await text(panel(p))) && await p.getByRole('dialog').getByTestId('member-invite-again').count() >= 1, 'their panel says when, with Invite again at its foot')
      await shot(p, 'f-deactivated-1440')
      await c.close()
    })

    // ── G · Column settings ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('G · Column settings', async () => {
      youAre('dane')
      const c = await desk(); const p = await page(c, 'G')
      await go(p, '/company/members', 1800)
      await p.getByTestId('members-columns').click(); await p.waitForTimeout(600)
      const dr = p.getByRole('dialog', { name: 'Column settings' })
      ok(await dr.count() === 1 && /Signature/.test(await text(dr)) && /About page/.test(await text(dr)), 'the house Column settings drawer, Signature and About page among its columns')
      await dr.getByRole('switch', { name: 'Show Signature column' }).click({ force: true })
      await p.waitForTimeout(400)
      await dr.getByRole('button', { name: 'Done' }).click().catch(() => {}); await p.waitForTimeout(400)
      ok((await heads(p)).includes('Signature'), 'Signature shown → its column')
      ok(/^(Set|Not set)$/.test(await text(cellOf(p, 'sarah', 'signature'))), '…"Set" / "Not set"')
      await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('om.columns.members')) localStorage.removeItem(k) })
      await c.close()
    })

    // ── H · doors into the page ────────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('H · doors', async () => {
      youAre('dane')
      const c = await desk(); const p = await page(c, 'H')
      await p.goto(`${BASE}/company/members?open=germaine`, { waitUntil: 'domcontentloaded' })
      const lit = await p.waitForSelector('[data-member-id="germaine"][data-fresh]', { timeout: 5000 }).then(() => true, () => false)
      await settle(p, 1400)
      ok(lit && (await panel(p).getAttribute('data-panel-member')) === 'germaine', '?open=<id> lights the row and opens their panel')
      await go(p, '/company/members?open=me', 1800)
      ok((await panel(p).getAttribute('data-panel-member')) === 'dane', '?open=me opens your own')
      await go(p, '/company/members?new=1', 1800)
      ok(await p.getByRole('dialog', { name: 'Add member' }).count() === 1, '?new=1 opens Add member')
      await c.close()
    })

    // ── I · widths ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('I · widths', async () => {
      youAre('dane')
      for (const [w, h] of [[1024, 768], [768, 1024]]) {
        const c = await touch(w, h); const p = await page(c, `I-${w}`)
        await go(p, '/company/members', 1800)
        const hs = await heads(p)
        ok(!hs.includes('Projects') && hs.includes('New leads'), `${w} touch: the tablet set (no Projects)`, hs)
        ok(await eff(row(p, 'sarah').getByTestId('member-more')) === 1, `${w} touch: the ⋮ at rest under a finger`)
        ok((await sideways(p)) <= 0, `${w} touch: no sideways page`)
        await shot(p, `i-touch-${w}`)
        await c.close()
      }
      const c = await touch(390, 844); const p = await page(c, 'I-390')
      await go(p, '/company/members', 1800)
      ok(await p.locator(TABLE).count() === 1 && await p.locator(`${TABLE} li[data-testid="member-row"]`).count() === active && await p.locator('[role="table"]').count() === 0, '390: the house phone cards, no table')
      ok(/Designer/.test(await text(p.locator('[data-testid="member-row"][data-member-id="sarah"]'))), '…a card: the name, the role, one line of state')
      ok((await sideways(p)) <= 0, '390: no sideways page')
      await shot(p, 'i-390')
      await p.locator('[data-member-id="michelle"]').getByTestId('member-open').tap(); await p.waitForTimeout(900)
      const sheet = await panel(p).evaluate((el) => { const d = el.closest('[role="dialog"]').getBoundingClientRect(); return { left: d.left, w: d.width, bottom: Math.round(d.bottom) } }).catch(() => null)
      ok(!!sheet && sheet.left === 0 && sheet.w === 390 && sheet.bottom === 844, '390: the panel is the house sheet, the screen\'s width at its foot', sheet)
      await shot(p, 'i-390-panel')
      await c.close()
      const c2 = await touch(320, 700); const p2 = await page(c2, 'I-320')
      await go(p2, '/company/members', 1600)
      ok((await sideways(p2)) <= 0, '320: no sideways page')
      await c2.close()
    })

    // ── J · the ghost ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('J · the ghost', async () => {
      youAre('dane')
      const c = await desk()
      await c.addInitScript(() => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) })
      const p = await page(c, 'J')
      await p.goto(BASE + '/company/members', { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(2000)
      const g = await p.evaluate(() => {
        const ghost = document.querySelector('[aria-label="Loading members"]')
        if (!ghost) return null
        const rows = ghost.querySelectorAll('[class*="ghost-kit-module__"][class*="__tRow"]').length
        const pill = ghost.querySelectorAll('[class*="members-view-module__"][class*="__bar"] [class*="ghost-kit-module__"][class*="__btn"]').length   /* the scope pill's bone in the list's bar */
        const fields = ghost.querySelectorAll('[class*="ghost-kit-module__"][class*="__fieldS"], [class*="ghost-kit-module__"][class*="__switch"]').length
        const head = ghost.querySelector('[class*="ghost-kit-module__"][class*="__tHead"]')?.getBoundingClientRect().top ?? null
        const page = document.querySelector('[data-testid="members-table"] [role="row"]')?.getBoundingClientRect().top ?? null
        return { rows, pill, fields, head: head && Math.round(head), page: page && Math.round(page) }
      })
      ok(!!g && g.rows === 9 && g.pill === 1 && g.fields === 0, 'the ghost draws the page: the scope pill, nine quiet rows, no field or switch', g)
      ok(!!g && g.head !== null && g.page !== null && Math.abs(g.head - g.page) <= 4, '…its table head where the page\'s stands (≤ 4px)', g)
      await shot(p, 'j-ghost-1440')
      await c.close()
    })
    ok(errors.length === 0, 'no page errors', errors.slice(0, 3))
  } finally {
    for (const c of ctxs) await c.close().catch(() => {})
    const changed = putBack()
    console.log(changed.length ? `  (put back: ${changed.join(', ')})` : '  (nothing to put back)')
    await b.close()
    console.log(`\n${pass} / ${pass + fail}`)
    process.exit(fail ? 1 : 0)
  }
})().catch((e) => { console.error(e); process.exit(1) })
