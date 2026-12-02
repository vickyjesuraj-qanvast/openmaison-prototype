// The pending calls build 2026-11-03 · RO — a studio's own roles and one member's exceptions. One block per card, each asserting its rule:
//  p1-b1      Settings › Roles & access › What each role can do is the editor, for an Owner: a tick box per action the app checks through the one
//             resolver, the card's help line, New role, the pencil's menu; the Owner's column and the Owner-only / studio rows rest and say why;
//             every tick saves with Undo. And the server follows it — with nothing customised it refuses exactly as before; a built-in role's
//             tick, a studio role (made from a copy, held by a member) and one member's exception (both ways) change what it allows and refuses,
//             each checked by a crafted call to the server action with that member's own code-signed session; Company › Members' Role box reads
//             "Designer · 1 exception" and says it ("Also approves quotes — beyond a Designer"); an Admin reads the table, never edits it; the
//             Owner keeps everything (refused on the server too).
//  c02-pages  (Roles & access only) the areas fold: each caption a fold with "· n actions", Studio open, the rest folded, Open all; the page about
//             a third of its old length at 1440; 390 touch: no sideways scroll, the folds and the boxes in the stacked rows.
// Run against `next start` on a scratch copy of the demo DB — never local.db. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3943 NODE_PATH=<repo>/node_modules node verify-pc-ro.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'ro')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3943'
const REPO = path.resolve(__dirname, '../../..')
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const json = (q) => { const out = execSync(`sqlite3 -cmd ".timeout 30000" -json "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const one = (q) => sql(q).split('\n')[0] ?? ''
const soon = async (q, want, ms = 10000) => { const t = Date.now(); let v = one(q); while (v !== want && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `pc-ro-${process.pid}.sql`); fs.writeFileSync(f, text); execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 256 * 1024 * 1024 }); fs.unlinkSync(f) }
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

/* the server's action ids (the build's manifest) — a crafted call, as a request made by hand would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args, cookie = '') {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}
const FOLDERS = 'app/company/folder-actions.ts', SETTINGS = 'app/settings/actions.ts'
const FOLDER_RULE = 'Only an Owner or an Admin makes, renames and deletes folders'
const newFolder = (cookie, name) => call(FOLDERS, 'createLibraryFolder', '/company/templates', ['quotes', name, null], cookie)
const madeFolder = (r) => /^"[0-9a-f-]{36}"$/.test(r.value)
const HELP = 'What each role may do, as the app checks it. Tick a box to change it for every member with that role — the Owner keeps everything. A member’s own exceptions are on Settings › Members.'   // (One Settings 2026-11-28, a deliberate change) the place's new name

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const OWNER = one(`select id from members where role = 'Owner' and is_active = 1 order by id limit 1`)
  const SARAH = one(`select email from members where id = 'sarah'`), GERMAINE = one(`select email from members where id = 'germaine'`)
  const MICHELLE = one(`select email from members where id = 'michelle'`), HUI = one(`select email from members where id = 'huimin'`)
  if (!OWNER || !SARAH || !GERMAINE || !MICHELLE || !HUI) { console.log('  ✗ the demo’s Owner, Sarah, Germaine, Michelle or Hui Min is missing'); process.exit(1) }
  { const w = await b.newPage(); await w.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await w.waitForTimeout(2000); await w.close() }   // the app's own lazy writes first
  const you0 = sql(`select id from members where is_you = 1`)
  const TABLES = sql(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%' order by name`).split('\n').filter(Boolean)
  const hashOf = (t) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "select * from \\"${t}\\" order by rowid" | shasum`).toString().trim()
  const before = new Map(TABLES.map((t) => [t, hashOf(t)]))
  const kept = new Map(TABLES.map((t) => [t, json(`select * from "${t}"`)]))
  const putBack = () => {
    const changed = TABLES.filter((t) => hashOf(t) !== before.get(t))
    let text = 'PRAGMA foreign_keys = OFF;\nBEGIN;\n'
    for (const t of changed) {
      text += `DELETE FROM "${t}";\n`
      for (const r of kept.get(t)) text += `INSERT INTO "${t}" (${Object.keys(r).map((k) => `"${k}"`).join(',')}) VALUES (${Object.values(r).map(lit).join(',')});\n`
    }
    text += `UPDATE members SET is_you = (id = '${you0}');\nCOMMIT;\n`
    sqlFile(text)
    return changed
  }
  const desk = (o = {}) => b.newContext({ viewport: { width: 1440, height: 1024 }, ...o })
  const phoneCtx = () => b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 900) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, ms) }
  const shot = (p, n, o = {}) => p.screenshot({ path: path.join(dir, `${n}.png`), ...o }).catch(() => {})
  const snackText = async (p) => (await p.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ')
  const waitSnack = async (p, re) => { for (let i = 0; i < 40; i++) { const t = await snackText(p); if (re.test(t)) return t; await p.waitForTimeout(200) } return snackText(p) }
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '')
  const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  /* a member signs in by a code on a browser of their own (any six digits) — that browser's cookies are their session */
  const signIn = async (contact) => {
    const ctx = await desk()
    await ctx.addCookies([{ name: 'om_seen', value: 'out', url: BASE }])
    const p = await page(ctx, `sign-in ${contact}`)
    await go(p, '/sign-in', 500)
    await p.waitForFunction(() => { const e = document.querySelector('[data-testid="sign-in"]'); return !!e && !e.closest('[inert]') }, null, { timeout: 15000 }).catch(() => {})
    await p.getByLabel(/^Mobile number or (work )?email/).fill(contact); await p.getByTestId('sign-in-send').click(); await settle(p, 1000)
    await p.getByTestId('sign-in-digit').first().click(); await p.keyboard.type('123456'); await settle(p, 200)
    await p.getByTestId('sign-in-go').click()
    /* (the consistency round 2026-11-25, a deliberate change) the regression carries Urban Home Design beside the demo now (run.cjs copies
       `<db>.studios/`) and every demo member is in it too — a person in two studios meets "Choose a studio" after the code (row 648, the studio
       switch 2026-11-24): open Demo Studio there, the studio these lines are about */
    const choose = p.getByTestId('sign-in-studios')
    await Promise.race([p.waitForURL((u) => !/\/sign-in/.test(String(u)), { timeout: 20000 }).catch(() => {}), choose.waitFor({ timeout: 20000 }).catch(() => {})])
    if (await choose.isVisible().catch(() => false)) { await p.getByTestId('sign-in-studio-demo').click(); await settle(p, 200); await p.getByTestId('sign-in-open').click() }
    await p.waitForURL((u) => !/\/sign-in/.test(String(u)), { timeout: 20000 }).catch(() => {}); await settle(p, 1200)
    return { ctx, p, cookie: (await ctx.cookies()).map((c) => `${c.name}=${c.value}`).join('; ') }
  }
  const openRoles = async (p) => { await go(p, '/settings?section=studio', 1200) }
  const tickBox = (p, key, col) => p.locator(`[data-testid="tick-${key}-${col}"]`)
  const ticked = async (p, key, col) => (await tickBox(p, key, col).getAttribute('data-selected')) === 'true'
  const grant = (role, key) => one(`select allowed from role_permissions where role_key = '${role}' and perm_key = '${key}'`)

  try {
    // ── p1-b1 + c02-pages · the table is the editor, for an Owner; its areas fold ────────────────────────────────────────────────────────
    console.log('p1-b1 · c02-pages · the editor, for an Owner — and the areas fold')
    const O = await desk(); const o = await page(O, 'owner')
    await openRoles(o)
    ok((await text(o.getByTestId('roles-help'))) === HELP, 'the card’s help line, word for word', await text(o.getByTestId('roles-help')))
    ok(await o.getByTestId('new-role').isVisible(), 'New role sits under the help')
    ok(await o.locator('[role="cell"][data-col="Owner"] [data-testid^="tick-"]').count() === 0 && await o.locator('[data-testid="role-menu-Owner"]').count() === 0, 'the Owner’s column takes no box and no menu — the Owner keeps everything')
    ok(await o.locator('[role="columnheader"][data-col="Designer"] [data-testid="role-menu-Designer"]').count() === 1, 'a role’s column head carries its pencil (the drawing)')
    /* c02-pages: Studio open, the rest folded, each caption "· n actions" with its own count */
    const groups = await o.locator('[role="rowgroup"]').evaluateAll((els) => els.map((g) => ({ id: g.getAttribute('data-testid'), open: g.hasAttribute('data-open'), caption: g.querySelector('button[aria-expanded]')?.textContent ?? '', rows: g.querySelectorAll('[role="row"][data-testid^="may-"]').length, shown: [...g.querySelectorAll('[role="row"][data-testid^="may-"]')].filter((r) => !r.hidden).length })))
    ok(groups.length >= 8 && groups[0].id === 'may-group-studio' && groups[0].open && groups.slice(1).every((g) => !g.open && g.shown === 0), `Studio opens, every other area folds (${groups.filter((g) => g.open).length} open of ${groups.length})`)
    ok(groups.every((g) => new RegExp(`· ${g.rows} actions?$`).test(g.caption.trim())), 'each fold says how many actions it holds — “Projects · 31 actions”', groups.map((g) => g.caption).join(' / '))
    const tall = await o.evaluate(() => document.documentElement.scrollHeight)
    ok(tall < 3600, `the page is a fraction of its old length at 1440 (${tall} px; it was 8,292)`)
    await o.evaluate(() => { const el = document.querySelector('[data-testid="studio-roles"]'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 120) }); await settle(o, 300)
    await shot(o, 'p1b1-roles-editor-1440')
    /* a resting box says why on hover */
    await o.getByTestId('may-owner').locator('[data-col="Designer"] [data-rest]').hover(); await settle(o, 900)
    ok(/Only an Owner does this — the app keeps it to the Owner\./.test(await text(o.locator('[role="tooltip"]'))), 'an Owner-only row rests and says why on a hover', await text(o.locator('[role="tooltip"]')))
    await o.getByTestId('may-settings').locator('[data-col="Designer"] [data-rest]').hover(); await settle(o, 900)
    ok(/The studio’s rules and its team stay with Owners and Admins\./.test(await text(o.locator('[role="tooltip"]'))), 'the studio’s rules rest too, with their reason')
    /* Open all */
    await o.getByTestId('roles-open-all').click(); await settle(o, 400)
    ok(await o.locator('[role="rowgroup"]:not([data-open])').count() === 0 && await o.getByTestId('roles-open-all').count() === 0, 'Open all opens every area (and steps aside)')
    await o.getByTestId('may-fold-projects').click(); await settle(o, 200)
    ok(await o.getByTestId('may-project-delete').isHidden(), 'a caption folds its area again')
    await o.getByTestId('may-fold-projects').click(); await settle(o, 200)
    /* nothing customised: the server refuses as it always has */
    const S = await signIn(SARAH)
    { const r = await newFolder(S.cookie, 'RO probe 0'); ok(!madeFolder(r) && r.value.includes(FOLDER_RULE), 'with nothing customised a Designer’s New folder is refused, in the rule’s own words', r.value) }
    { const r = await call('app/leads/actions.ts', 'fetchQuoteSendRule', '/leads', [], S.cookie); ok(/"approver":false/.test(r.value), '…and a Designer is no approver', r.value) }
    /* a built-in role's tick: saved, Undo, saved again */
    await o.getByTestId('may-folders').scrollIntoViewIfNeeded()
    ok(!(await ticked(o, 'folders', 'Designer')), 'Designer · folders starts unticked (the app’s rule)')
    await tickBox(o, 'folders', 'Designer').click()
    ok(/Saved for every Designer/.test(await waitSnack(o, /Saved for every Designer/)), 'a tick saves at once: “Saved for every Designer” with Undo')
    ok(await soon(`select allowed from role_permissions where role_key = 'Designer' and perm_key = 'folders'`, '1') === '1', 'the tick is kept as a difference from the app’s rule (role_permissions)')
    await o.locator('[role="status"]').getByRole('button', { name: 'Undo' }).first().click(); await settle(o, 1200)
    ok(grant('Designer', 'folders') === '' && !(await ticked(o, 'folders', 'Designer')), 'Undo puts the app’s rule back — the row goes')
    await tickBox(o, 'folders', 'Designer').click(); await settle(o, 1200)
    ok(grant('Designer', 'folders') === '1', 'ticked again')
    await shot(o, 'p1b1-tick-saved-1440')

    // ── p1-b1 · the server follows a built-in role's tick ─────────────────────────────────────────────────────────────────────────────
    console.log('p1-b1 · the server follows the role’s tick')
    { const r = await newFolder(S.cookie, 'RO probe A'); ok(madeFolder(r), 'ticked: Sarah (a Designer, her own browser) makes a folder — the server allows it', r.value) }
    await tickBox(o, 'folders', 'Designer').click(); await settle(o, 1200)
    ok(grant('Designer', 'folders') === '', 'unticked: the Designers are back on the app’s rule')
    { const r = await newFolder(S.cookie, 'RO probe B'); ok(!madeFolder(r) && r.value.includes(FOLDER_RULE), '…and the server refuses her again', r.value) }

    // ── p1-b1 · a studio role: New role, a copy of another; held by a member ─────────────────────────────────────────────────────────
    console.log('p1-b1 · a studio role')
    await o.getByTestId('new-role').click(); await settle(o, 500)
    await o.getByTestId('new-role-form').getByLabel('Name').fill('Site lead')
    await shot(o, 'p1b1-new-role-1440')
    await o.getByTestId('new-role-add').click(); await settle(o, 1500)
    const SITE = one(`select id from studio_roles where name = 'Site lead'`)
    ok(!!SITE && one(`select base_role || '|' || copied_from from studio_roles where id = '${SITE}'`) === 'Designer|Designer', 'New role makes “Site lead” from a copy of the Designer (its own name, standing on Designer)')
    ok(/SITE LEAD|Site lead/.test(await text(o.locator(`[role="columnheader"][data-col="${SITE}"]`))), 'its column joins the table')
    await o.getByTestId('roles-open-all').click().catch(() => {}); await settle(o, 300)
    await tickBox(o, 'folders', SITE).click(); await settle(o, 1200)
    ok(grant(SITE, 'folders') === '1' && grant('Designer', 'folders') === '', 'Site lead · folders ticked — the Designer column untouched')
    /* Company › Members: give Germaine the role */
    const M = await page(O, 'members')
    await go(M, '/company/members', 1200)
    /* (Members calm 2026-11-22, a deliberate change) the Role box is in the member's panel: a press on her row opens it */
    await M.locator('[data-testid="member-row"][data-member-id="germaine"] [role="cell"][data-col="role"]').click(); await settle(M, 700)
    /* (the sales demo 2026-12-01, a deliberate change) members carry surnames (R210): the panel is named "Germaine Yeo — member" */
    const gRow = M.getByRole('dialog', { name: /^Germaine\b.* — member$/ })
    await gRow.getByTestId('member-role').locator('button').first().click(); await settle(M, 400)
    await M.getByRole('option', { name: 'Site lead' }).click(); await settle(M, 1800)
    ok(one(`select role || '|' || coalesce(custom_role_id, '') from members where id = 'germaine'`) === `Designer|${SITE}`, 'Company › Members gives Germaine “Site lead” — her role stays the Designer it stands on')
    ok(/Site lead/.test(await text(gRow.getByTestId('member-role'))) && !/Designer/.test(await text(gRow.getByTestId('member-role'))), 'her Role box reads “Site lead”', await text(gRow.getByTestId('member-role')))
    const G = await signIn(GERMAINE)
    { const r = await newFolder(G.cookie, 'RO probe C'); ok(madeFolder(r), 'Germaine (Site lead) makes a folder — the studio role’s tick reaches the server', r.value) }
    { const r = await newFolder(S.cookie, 'RO probe D'); ok(!madeFolder(r), '…while Sarah, a Designer, is still refused') }
    await openRoles(o); await o.getByTestId('roles-open-all').click().catch(() => {}); await settle(o, 300)
    await o.getByTestId(`role-menu-${SITE}`).click(); await settle(o, 400)
    const del = o.getByTestId(`role-delete-${SITE}`)
    ok((await del.getAttribute('aria-disabled')) === 'true' && /Give its members another role first/.test(await text(del)), 'a role a member holds can’t be deleted — its row says why')
    await o.keyboard.press('Escape'); await settle(o, 300)
    await shot(o, 'p1b1-site-lead-1440')

    // ── p1-b1 · one member's exceptions ─────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('p1-b1 · one member’s exceptions')
    await go(M, '/company/members', 1200)
    await M.locator('[data-testid="member-row"][data-member-id="michelle"] [role="cell"][data-col="role"]').click(); await settle(M, 700)   // (Members calm 2026-11-22, a deliberate change)
    const mRow = M.getByRole('dialog', { name: /^Michelle\b.* — member$/ })
    await mRow.getByTestId('member-role').locator('button').first().click(); await settle(M, 400)
    await M.getByTestId('member-exceptions').click(); await settle(M, 700)
    const dlg = M.getByTestId('member-exceptions-dialog')
    ok(await dlg.isVisible() && /Michelle’s exceptions/.test(await text(M.locator('[role="dialog"]').filter({ has: dlg }))), '“Exceptions…” in the same Role menu opens Michelle’s exceptions')   // (Members calm 2026-11-22, a deliberate change) (her panel is a dialog too)
    await dlg.getByRole('button', { name: /Quotes and contracts/ }).click(); await settle(M, 300)
    await M.getByTestId('exception-approve').locator('label').first().click(); await settle(M, 1200)
    ok(one(`select allowed from member_permission_exceptions where member_id = 'michelle' and perm_key = 'approve'`) === '1', 'her tick is kept for her alone (member_permission_exceptions)')
    ok(/Beyond a Designer/.test(await text(M.getByTestId('exception-approve'))), '…and the box says it differs: “Beyond a Designer”')
    await shot(M, 'p1b1-exceptions-1440')
    await M.getByTestId('member-exceptions-done').click(); await settle(M, 1800)
    ok(/Designer · 1 exception/.test(await text(mRow.getByTestId('member-role'))), 'her Role box reads “Designer · 1 exception”')
    await mRow.getByTestId('member-exception-words').hover(); await settle(M, 900)
    ok(/Also approves quotes — beyond a Designer/.test(await text(M.locator('[role="tooltip"]'))), '…and says it: “Also approves quotes — beyond a Designer”', await text(M.locator('[role="tooltip"]')))
    await shot(M, 'p1b1-members-exception-1440')   // (Members calm 2026-11-22, a deliberate change) the panel, whole
    const Mi = await signIn(MICHELLE)
    { const r = await call('app/leads/actions.ts', 'fetchQuoteSendRule', '/leads', [], Mi.cookie); ok(/"approver":true/.test(r.value), 'the server reads Michelle as an approver now', r.value) }
    { const r = await call('app/leads/actions.ts', 'fetchQuoteSendRule', '/leads', [], S.cookie); ok(/"approver":false/.test(r.value), '…and Sarah, a Designer, still not') }
    /* an exception that takes away: an Admin's folders */
    const H = await signIn(HUI)
    { const r = await newFolder(H.cookie, 'RO probe E'); ok(madeFolder(r), 'Hui Min (an Admin) makes folders by the app’s rule') }
    { const r = await call(SETTINGS, 'setMemberException', '/company/members', [{ memberId: 'huimin', key: 'folders', allowed: false }]); ok(/"previous":null/.test(r.value), 'the Owner takes folders away from Hui Min alone', r.value) }
    { const r = await newFolder(H.cookie, 'RO probe F'); ok(!madeFolder(r) && r.value.includes(FOLDER_RULE), '…and the server refuses her', r.value) }
    { const r = await newFolder('', 'RO probe G'); ok(madeFolder(r), '…while the Owner (and every other Admin) still may') }

    // ── p1-b1 · what nobody changes ─────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('p1-b1 · the Owner keeps everything; only an Owner edits')
    { const r = await call(SETTINGS, 'setRoleTick', '/settings', [{ role: 'Owner', key: 'folders', allowed: false }]); ok(r.value.includes('The Owner keeps everything.'), 'the Owner’s column is refused on the server', r.value) }
    { const r = await call(SETTINGS, 'setMemberException', '/company/members', [{ memberId: OWNER, key: 'folders', allowed: false }]); ok(r.value.includes('The Owner keeps everything.'), '…and so is an exception for an Owner') }
    { const r = await call(SETTINGS, 'setRoleTick', '/settings', [{ role: 'Designer', key: 'owner', allowed: true }]); ok(r.value.includes('Only an Owner does this — the app keeps it to the Owner.'), 'an Owner-only row is refused with the words the page rests it with') }
    { const r = await call(SETTINGS, 'setRoleTick', '/settings', [{ role: 'Designer', key: 'settings', allowed: true }]); ok(r.value.includes('The studio’s rules and its team stay with Owners and Admins.'), 'the studio’s rules too') }
    { const r = await call(SETTINGS, 'setRoleTick', '/settings', [{ role: 'Designer', key: 'folders', allowed: true }], H.cookie); ok(r.value.includes('Only an Owner changes what each role can do'), 'an Admin can’t tick a box — on the server') }
    const h = H.p
    await openRoles(h)
    ok(await h.locator('[data-testid^="tick-"]').count() === 0 && await h.getByTestId('new-role').count() === 0, 'an Admin reads the table — no boxes, no New role')
    ok(/an Owner’s ticks/.test(await text(h.locator('#studio-roles'))), '…under the reader’s line, which no longer says “Roles are fixed”')
    ok(!(/Roles are fixed/.test(await text(h.locator('#studio-roles')))), '…“Roles are fixed” is gone')
    ok((await h.locator(`[data-testid="may-folders"] [data-col="${SITE}"]`).getAttribute('data-reach')) === 'yes', '…and reads the studio role’s column as the app enforces it')
    await h.evaluate(() => { const el = document.querySelector('[data-testid="studio-roles"]'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 120) }); await settle(h, 300)
    await shot(h, 'p1b1-admin-reads-1440')

    // ── 390 touch ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('390 · the phone')
    const P = await phoneCtx(); const ph = await page(P, 'phone')
    await openRoles(ph)
    ok(await sideways(ph) <= 1, 'Roles & access at 390: no sideways scroll')
    ok(await ph.getByTestId('may-group-studio').getAttribute('data-open') !== null && await ph.getByTestId('may-group-leads').getAttribute('data-open') === null, 'the folds hold on a phone: Studio open, the rest folded')
    await ph.getByTestId('may-fold-quotes-and-contracts').click(); await settle(ph, 400)
    ok(await ph.locator('[data-testid="tick-delete-quote-Designer"]').isVisible(), 'a box in a stacked row, under the finger')
    ok(await ph.getByTestId('roles-phone-menus').isVisible(), 'a studio role’s menu sits under the card’s head (the head row steps aside)')
    await ph.getByTestId('studio-roles').scrollIntoViewIfNeeded(); await shot(ph, 'p1b1-roles-390')
    await go(ph, '/company/members', 1200)
    ok(await sideways(ph) <= 1, 'Company › Members at 390: no sideways scroll')
    const pCard = ph.locator('[data-testid="member-row"][data-member-id="michelle"]'); await pCard.scrollIntoViewIfNeeded(); await settle(ph, 300)
    ok(/Designer · 1 exception/.test(await text(pCard)), 'the card says it on a phone too')   // (Members calm 2026-11-22, a deliberate change) the card's role line is the Role box's words
    await pCard.getByTestId('member-open').tap(); await settle(ph, 900)
    const pRow = ph.getByRole('dialog', { name: /^Michelle\b.* — member$/ })
    ok(/Designer · 1 exception/.test(await text(pRow.getByTestId('member-role'))), 'the Role box says it on a phone too')
    await shot(ph, 'p1b1-members-390')
    /* a touch tablet held upright: every role's column — its name, its count and its pencil — inside the table */
    const T = await b.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }); const t = await page(T, 'tablet')
    await openRoles(t)
    const clip = await t.getByRole('table', { name: 'Who may do what' }).evaluate((e) => e.scrollWidth - e.clientWidth)
    ok(clip <= 0, `768 touch: every column fits the table, the studio role's too (${clip}px over)`)
    await t.evaluate(() => { const el = document.querySelector('[data-testid="studio-roles"]'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 80) }); await settle(t, 300)
    await shot(t, 'p1b1-roles-768')
    ok(errors.length === 0, 'no page errors', errors.join(' | '))
  } catch (e) {
    fail++; console.log('  ✗ the run stopped:', String(e).slice(0, 400))
  } finally {
    const changed = putBack()
    const left = TABLES.filter((t) => hashOf(t) !== before.get(t))
    ok(left.length === 0, `the DB is as it was found (${changed.length} tables put back)`, left.join(', '))
    await b.close()
    console.log(`\npc-ro: ${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
