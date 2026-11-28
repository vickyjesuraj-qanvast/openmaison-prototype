// The Cut 3 follow-ups 2026-11-03 · FC — a studio's own roles, the next round (his "As recommended" on ro2 and ro3). One block per question,
// each asserting its rule:
//  ro2  the rows of Settings › Roles & access that follow who works on the project are boxes now: every gate of the shared project check reads
//       the one resolver with its row's key, so a role's tick and one member's exception change what the server allows — checked on four rows
//       (Put a project on hold · Complete a project's handover · Start a variation order · Start a project …) and on a milestone's Done, each by
//       a crafted call with that member's own code-signed session; a tick never reaches a project the member isn't on; the refusal says it is
//       the tick ("An Owner turned this off …"); the project page's verb follows (the stage menu's On hold row rests with the tick's words).
//  ro3  Client payments' record · confirm · reverse are boxes too: with nothing customised the server refuses as before; a role's tick takes
//       Confirm away (server, the Money tab and Finance › Client payments alike) and an exception gives it to a Manager on his team's project;
//       a tick to reverse reaches the member's own projects only.
//  And with nothing customised every answer is the one the app gave before (the table's cells, the server's refusals in their own words).
// Run against `next start` on a scratch copy of the demo DB — never local.db. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3955 NODE_PATH=<repo>/node_modules node verify-pc-fc.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'fc')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3955'
const REPO = path.resolve(__dirname, '../../..')
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const json = (q) => { const out = execSync(`sqlite3 -cmd ".timeout 30000" -json "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const one = (q) => sql(q).split('\n')[0] ?? ''
const soon = async (q, want, ms = 10000) => { const t = Date.now(); let v = one(q); while (v !== want && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `pc-fc-${process.pid}.sql`); fs.writeFileSync(f, text); execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 256 * 1024 * 1024 }); fs.unlinkSync(f) }
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

/* the server's action ids (the build's manifest) — a crafted call, as a request made by hand would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args, cookie = '') {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: `(no action ${file} · ${name})` }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}
const PROJ = 'app/projects/actions.ts', ENDING = 'app/projects/ending-actions.ts', SCHED = 'app/projects/schedule-actions.ts', MONEY = 'app/projects/money-actions.ts'
const PAY = 'app/projects/payment-actions.ts', SETTINGS = 'app/settings/actions.ts'
const ROLE_TICK = 'An Owner turned this off for your role in Settings › Roles & access'
const MEMBER_TICK = 'An Owner turned this off for you on Settings › Members'   // (One Settings 2026-11-28, a deliberate change) the place's new name
const CHANGE = 'Only the project’s team, their Managers, Owners and Admins change a project'
const CONFIRM = 'Only whoever confirms the studio’s payments, an Owner, an Admin or Accounting confirms a client’s payment'
const REVERSE = 'Only an Owner, an Admin or Accounting reverses a payment'
const refused = (r, words) => /"error"/.test(r.value) && r.value.includes(words)
const allowed = (r) => !r.missing && r.status === 200 && !!r.value && !/"error"/.test(r.value)
/* the Owner (the standing session — no cookie) sets a role's tick or a member's exception, as the editor's press does */
const tick = (role, key, allowed_) => call(SETTINGS, 'setRoleTick', '/settings', [{ role, key, allowed: allowed_ }])
const except = (memberId, key, allowed_) => call(SETTINGS, 'setMemberException', '/company/members', [{ memberId, key, allowed: allowed_ }])

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const P1 = one(`select id from projects where number = 'P-2026-001'`), P2 = one(`select id from projects where number = 'P-2026-002'`)
  const P1lead = one(`select lead_id from projects where id = '${P1}'`), P2lead = one(`select lead_id from projects where id = '${P2}'`)
  const team1 = sql(`select member_id from lead_assignees where lead_id = '${P1lead}' order by member_id`).split('\n').filter(Boolean)
  const team2 = sql(`select member_id from lead_assignees where lead_id = '${P2lead}' order by member_id`).split('\n').filter(Boolean)
  const mgr = one(`select manager_id from members where id = 'michelle'`)
  const MS1 = one(`select id from project_milestones where project_id = '${P1}' and deleted_at is null and status = 'in_progress' order by position limit 1`)
  const MS2 = one(`select id from project_milestones where project_id = '${P2}' and deleted_at is null and status = 'in_progress' order by position limit 1`)
  const TO_CONFIRM = one(`select id from project_payments where project_id = '${P1}' and status = 'to_confirm' order by created_at limit 1`)
  const CONFIRMED = one(`select id from project_payments where project_id = '${P1}' and status = 'confirmed' order by created_at limit 1`)
  const held = one(`select on_hold_at is not null from projects where id = '${P1}'`)
  const confirmer = one(`select value from settings where key = 'project_payments'`)   // unset = the project's designer confirms
  /* the records the run reads, as the demo's base has them — a probe on another base says what it lacks instead of guessing */
  if (!P1 || !P2 || team1.join(',') !== 'michelle' || !team2.includes('germaine') || team2.includes('michelle') || mgr !== 'james' || !MS1 || !MS2 || !TO_CONFIRM || !CONFIRMED || held !== '0' || /"owner"|"member"/.test(confirmer)) {
    console.log('  ✗ the demo’s P-2026-001 (Michelle’s, running, a payment to confirm and one confirmed, a milestone under way) or P-2026-002 (Germaine’s) is not as the base has it',
      JSON.stringify({ P1, P2, team1, team2, mgr, MS1, MS2, TO_CONFIRM, CONFIRMED, held, confirmer }))
    process.exit(1)
  }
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
  const signIn = async (contact, phone = false) => {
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
    const cookies = await ctx.cookies()
    let ph = null
    if (phone) { const pc = await phoneCtx(); await pc.addCookies(cookies); ph = await page(pc, `phone ${contact}`) }
    return { ctx, p, ph, cookie: cookies.map((c) => `${c.name}=${c.value}`).join('; ') }
  }
  const openRoles = async (p) => { await go(p, '/settings?section=studio', 1200); await p.getByTestId('roles-open-all').click().catch(() => {}); await settle(p, 400) }
  const box = (p, key, col) => p.locator(`[data-testid="tick-${key}-${col}"]`)
  const ticked = async (p, key, col) => (await box(p, key, col).getAttribute('data-selected')) === 'true'
  const cell = (p, key, col) => p.locator(`[data-testid="may-${key}"] [data-col="${col}"]`)
  const grant = (role, key) => one(`select allowed from role_permissions where role_key = '${role}' and perm_key = '${key}'`)
  const holdP1 = (cookie) => call(PROJ, 'putProjectOnHold', `/projects/${P1}`, [P1, { reason: 'FC probe' }], cookie)
  const resumeP1 = (cookie) => call(PROJ, 'resumeProject', `/projects/${P1}`, [P1], cookie)

  try {
    const M = await signIn(one(`select email from members where id = 'michelle'`), true)
    const G = await signIn(one(`select email from members where id = 'germaine'`))
    const J = await signIn(one(`select email from members where id = 'james'`))

    // ── nothing customised: the server answers as it always has ──────────────────────────────────────────────────────────────────────────
    console.log('ro2 · ro3 · nothing customised — the server answers as before')
    ok(one(`select count(*) from role_permissions`) === '0' && one(`select count(*) from member_permission_exceptions`) === '0', 'the base customises nothing (no ticks, no exceptions)')
    { const r = await call(PROJ, 'readProjectContracts', `/projects/${P1}`, [P1], M.cookie); ok(allowed(r), 'Michelle (a Designer on P-2026-001) reads its contracts — the change row, her own project', r.value.slice(0, 160)) }
    { const r = await call(PROJ, 'readProjectContracts', `/projects/${P1}`, [P1], G.cookie); ok(refused(r, CHANGE), 'Germaine (a Designer, not on it) is refused in the rule’s own words', r.value.slice(0, 200)) }
    { const r = await call(ENDING, 'readHandover', `/projects/${P1}`, [P1], J.cookie); ok(allowed(r), 'James (Michelle’s Manager) opens its handover — his team’s project', r.value.slice(0, 160)) }
    { const r = await call(SCHED, 'readMarkDone', `/projects/${P1}/schedule`, [MS1], M.cookie); ok(allowed(r), 'Michelle opens a milestone’s Mark done on it', r.value.slice(0, 160)) }
    { const r = await call(PAY, 'confirmPayment', `/projects/${P1}/money`, [TO_CONFIRM], J.cookie); ok(refused(r, CONFIRM), 'James (a Manager, not the confirmer) is refused a client’s payment to confirm — as before', r.value.slice(0, 200)) }
    { const r = await call(PAY, 'reversePayment', `/projects/${P1}/money`, [CONFIRMED, { reason: 'FC probe' }], M.cookie); ok(refused(r, REVERSE), 'Michelle is refused reversing a confirmed payment — as before', r.value.slice(0, 200)) }

    // ── ro2 · the boxes, for an Owner ───────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('ro2 · ro3 · the project-team rows and Client payments’ three are boxes')
    const O = await desk(); const o = await page(O, 'owner')
    await openRoles(o)
    const rows = ['project-change', 'project-schedule', 'project-update', 'project-choices', 'project-vo', 'project-handover', 'project-hold', 'project-client', 'project-milestone-done',
      'project-schedule-share', 'project-milestone-more', 'project-floor-plan', 'project-tickets', 'project-messages', 'project-compliance', 'layout-project', 'crew-assign', 'portal-access',
      'project-money', 'invoice-send', 'cost-see', 'po-prepare', 'po-send', 'bill-record', 'bill-check', 'expense-log', 'commission-ask', 'project-handover-anyway', 'project-handover-withdraw']
    const boxed = []; for (const k of rows) if (await box(o, k, 'Designer').count()) boxed.push(k)
    ok(boxed.length === rows.length, `every project-team row takes a box in the Designer’s column (${boxed.length} of ${rows.length})`, rows.filter((k) => !boxed.includes(k)).join(', '))
    ok(await box(o, 'payment-record', 'Designer').count() === 1 && await box(o, 'payment-confirm', 'Designer').count() === 1 && await box(o, 'payment-reverse', 'Designer').count() === 1, 'Client payments’ record · confirm · reverse take boxes too')
    ok(await ticked(o, 'project-change', 'Designer') && /Their own/.test(await text(cell(o, 'project-change', 'Designer'))), 'uncustomised, a Designer’s box reads as the app’s rule: ticked, “Their own”', await text(cell(o, 'project-change', 'Designer')))
    ok(await ticked(o, 'project-change', 'Manager') && /Their team’s/.test(await text(cell(o, 'project-change', 'Manager'))), '…a Manager’s “Their team’s”')
    ok(await ticked(o, 'payment-confirm', 'Designer') && !(await ticked(o, 'payment-confirm', 'Manager')) && !(await ticked(o, 'payment-reverse', 'Designer')), '…confirm: a Designer’s own (the confirmer), a Manager none; reverse: a Designer none')
    await cell(o, 'commission-pay', 'Designer').locator('[data-rest]').hover(); await settle(o, 900)
    ok(/The app’s own rule decides this one\./.test(await text(o.locator('[role="tooltip"]'))), 'the books’ rows rest as his ro4 keeps them — “The app’s own rule decides this one.”', await text(o.locator('[role="tooltip"]')))
    await o.mouse.move(5, 5); await settle(o, 300)
    await o.getByTestId('may-project-hold').scrollIntoViewIfNeeded(); await settle(o, 300)
    await shot(o, 'fc-roles-projects-1440')

    // ── ro2 · a role's tick ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('ro2 · a role’s tick changes what the server allows')
    await box(o, 'project-hold', 'Designer').click()
    ok(/Saved for every Designer/.test(await waitSnack(o, /Saved for every Designer/)), 'unticking “Put a project on hold” saves at once — “Saved for every Designer”')
    ok(await soon(`select allowed from role_permissions where role_key = 'Designer' and perm_key = 'project-hold'`, '0') === '0' && !(await ticked(o, 'project-hold', 'Designer')), '…kept as a difference from the app’s rule; the box reads unticked (No)')
    { const r = await holdP1(M.cookie); ok(refused(r, ROLE_TICK), 'Michelle can’t put her own project on hold now — the server says it is the tick', r.value.slice(0, 200)) }
    { const r = await call(PROJ, 'putProjectOnHold', `/projects/${P2}`, [P2, { reason: 'FC probe' }], G.cookie); ok(refused(r, ROLE_TICK), '…nor Germaine hers (every Designer)', r.value.slice(0, 200)) }
    { const r = await holdP1(J.cookie); ok(allowed(r), 'James, a Manager, still holds his team’s project', r.value.slice(0, 160)); const u = await resumeP1(J.cookie); ok(allowed(u), '…and resumes it', u.value.slice(0, 160)) }
    /* the page's verb follows: the stage menu's On hold row rests with the tick's words */
    await go(M.p, `/projects/${P1}`, 1500)
    await M.p.getByTestId('project-stage').locator('button').first().click(); await settle(M.p, 600)
    { const row = M.p.locator('[role="menuitem"]', { has: M.p.getByTestId('project-stage-row-on_hold') })
      ok((await row.getAttribute('aria-disabled')) === 'true' && (await text(row)).includes(ROLE_TICK), 'Michelle’s stage menu: On hold rests and says it is the tick', await text(row))
      await shot(M.p, 'fc-stage-menu-tick-1440') }
    await M.p.keyboard.press('Escape'); await settle(M.p, 300)
    await o.locator('[role="status"]').getByRole('button', { name: 'Undo' }).first().click(); await settle(o, 1200)
    ok(grant('Designer', 'project-hold') === '' && await ticked(o, 'project-hold', 'Designer'), 'Undo puts the app’s rule back — the row goes, the box ticked again')
    { const r = await holdP1(M.cookie); ok(allowed(r), 'Michelle holds her project again', r.value.slice(0, 160)); const u = await resumeP1(M.cookie); ok(allowed(u), '…and resumes it') }

    /* three more rows, each by the Owner's tick (the editor's own action) */
    await tick('Designer', 'project-handover', false)
    { const r = await call(ENDING, 'readHandover', `/projects/${P1}`, [P1], M.cookie); ok(refused(r, ROLE_TICK), '“Complete a project’s handover” unticked: Michelle’s handover is refused', r.value.slice(0, 200)) }
    { const r = await call(ENDING, 'readHandover', `/projects/${P1}`, [P1], J.cookie); ok(allowed(r), '…James’s isn’t (a Manager’s own box)') }
    await tick('Designer', 'project-handover', null)
    { const r = await call(ENDING, 'readHandover', `/projects/${P1}`, [P1], M.cookie); ok(allowed(r), '…put back, Michelle opens it again') }
    await tick('Designer', 'project-vo', false)
    { const r = await call(MONEY, 'createVariationOrder', `/projects/${P1}/money`, [P1], M.cookie); ok(refused(r, ROLE_TICK), '“Start a variation order” unticked: Michelle can’t start one', r.value.slice(0, 200)) }
    await tick('Designer', 'project-vo', null)
    { const r = await call(MONEY, 'createVariationOrder', `/projects/${P1}/money`, [P1], M.cookie); ok(allowed(r) && /"number":"VO-/.test(r.value), '…put back, she starts one', r.value.slice(0, 160)) }
    await tick('Designer', 'project-change', false)
    { const r = await call(PROJ, 'readProjectContracts', `/projects/${P1}`, [P1], M.cookie); ok(refused(r, ROLE_TICK), '“Start a project, rename it and set its dates and value” unticked: refused', r.value.slice(0, 200)) }
    { const r = await call(PROJ, 'readProjectContracts', `/projects/${P1}`, [P1], J.cookie); ok(allowed(r), '…the Manager’s column is its own') }
    await tick('Designer', 'project-change', null)
    /* a tick that grants keeps to the projects the member works on */
    await tick('Designer', 'payment-reverse', true)
    { const r = await call(PAY, 'reversePayment', `/projects/${P1}/money`, [CONFIRMED, { reason: 'FC probe' }], G.cookie); ok(/"error"/.test(r.value) && one(`select status from project_payments where id = '${CONFIRMED}'`) === 'confirmed', '“Reverse a confirmed payment” ticked for Designers: Germaine still can’t on a project she isn’t on (its money isn’t hers to open)', r.value.slice(0, 200)) }
    { const r = await call(PAY, 'reversePayment', `/projects/${P1}/money`, [CONFIRMED, { reason: 'FC probe' }], M.cookie); ok(allowed(r), '…Michelle reverses one on her own project', r.value.slice(0, 160))
      ok(one(`select status from project_payments where id = '${CONFIRMED}'`) === 'reversed', '…the payment reads Reversed')
      const u = await call(PAY, 'undoReversePayment', `/projects/${P1}/money`, [CONFIRMED], M.cookie); ok(allowed(u), '…and its Undo puts it back') }
    await tick('Designer', 'payment-reverse', null)

    // ── ro2 · one member's exception ────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('ro2 · one member’s exception')
    { const r = await except('michelle', 'project-milestone-done', false); ok(/"previous":null/.test(r.value), 'the Owner takes “Mark a milestone done” away from Michelle alone', r.value) }
    { const r = await call(SCHED, 'readMarkDone', `/projects/${P1}/schedule`, [MS1], M.cookie); ok(refused(r, MEMBER_TICK), '…her Mark done is refused, and the refusal says it is hers', r.value.slice(0, 200)) }
    { const r = await call(SCHED, 'readMarkDone', `/projects/${P2}/schedule`, [MS2], G.cookie); ok(allowed(r), '…Germaine, a Designer, still marks hers done') }
    await except('michelle', 'project-milestone-done', null)
    { const r = await call(SCHED, 'readMarkDone', `/projects/${P1}/schedule`, [MS1], M.cookie); ok(allowed(r), '…put back, Michelle’s opens again') }
    await except('michelle', 'project-hold', false)
    { const r = await holdP1(M.cookie); ok(refused(r, MEMBER_TICK), '“Put a project on hold” taken from Michelle alone: refused, in her words', r.value.slice(0, 200)) }
    { const r = await call(PROJ, 'putProjectOnHold', `/projects/${P2}`, [P2, { reason: 'FC probe' }], G.cookie); ok(allowed(r), '…Germaine still holds hers', r.value.slice(0, 160))
      const u = await call(PROJ, 'resumeProject', `/projects/${P2}`, [P2], G.cookie); ok(allowed(u), '…and resumes it') }
    await except('michelle', 'project-hold', null)
    await except('michelle', 'project-handover', false)
    { const r = await call(ENDING, 'readHandover', `/projects/${P1}`, [P1], M.cookie); ok(refused(r, MEMBER_TICK), '“Complete a project’s handover” taken from Michelle alone: refused', r.value.slice(0, 200)) }
    { const r = await call(ENDING, 'readHandover', `/projects/${P1}`, [P1], J.cookie); ok(allowed(r), '…her Manager still opens it') }
    await except('michelle', 'project-handover', null)
    /* a tick that lifts a wait — and the member's own exception wins over their role's tick */
    const post = (cookie, title) => call('app/projects/updates-actions.ts', 'saveProjectUpdate', `/projects/${P1}/updates`, [P1, { title, html: '<p>FC probe</p>', fileIds: [], intent: 'post' }], cookie)
    const statusOf = (r) => (/"status":"([a-z_]+)"/.exec(r.value) ?? [])[1] ?? ''
    { const r = await post(M.cookie, 'FC probe 1'); ok(statusOf(r) === 'in_review', 'uncustomised, Michelle’s post waits In review (the studio reviews updates)', r.value.slice(0, 160)) }
    await except('michelle', 'project-update', true)
    { const r = await post(M.cookie, 'FC probe 2'); ok(statusOf(r) === 'published', 'her exception “posts an update” — on her own project it reaches the client at once', r.value.slice(0, 160)) }
    await tick('Designer', 'project-update', false)
    { const r = await call('app/projects/updates-actions.ts', 'saveProjectUpdate', `/projects/${P2}/updates`, [P2, { title: 'FC probe 3', html: '<p>FC probe</p>', fileIds: [], intent: 'post' }], G.cookie); ok(refused(r, ROLE_TICK), 'unticked for every Designer: Germaine can’t post at all', r.value.slice(0, 200)) }
    { const r = await post(M.cookie, 'FC probe 4'); ok(statusOf(r) === 'published', '…while Michelle’s own exception still wins (the most specific answer)', r.value.slice(0, 160)) }
    await tick('Designer', 'project-update', null); await except('michelle', 'project-update', null)

    // ── ro3 · confirm a payment: the server and the page together ───────────────────────────────────────────────────────────────────────
    console.log('ro3 · Confirm a payment a client says they made')
    await go(M.p, `/projects/${P1}/money`, 1500)
    ok(await M.p.locator('[data-testid="payment-confirm"], [data-testid="payment-row-confirm"]').count() > 0, 'uncustomised, Michelle’s Payments tab offers Confirm (she is the confirmer)')
    await go(M.p, '/company/finance/money-in?kind=payments', 1500)
    const listConfirm = await M.p.getByTestId('money-in-confirm').count()
    ok(listConfirm > 0, '…and Finance › Client payments does too')
    await tick('Designer', 'payment-confirm', false)
    { const r = await call(PAY, 'confirmPayment', `/projects/${P1}/money`, [TO_CONFIRM], M.cookie); ok(refused(r, ROLE_TICK), 'unticked for Designers: the server refuses Michelle’s Confirm — the tick’s words', r.value.slice(0, 200)) }
    await go(M.p, `/projects/${P1}/money`, 1500)
    ok(await M.p.locator('[data-testid="payment-confirm"], [data-testid="payment-row-confirm"]').count() === 0, '…her Payments tab no longer offers it')
    await shot(M.p, 'fc-money-no-confirm-1440')
    await go(M.p, '/company/finance/money-in?kind=payments', 1500)
    ok(await M.p.getByTestId('money-in-confirm').count() === 0, '…nor Finance › Client payments (the row reads Open)')
    await tick('Designer', 'payment-confirm', null)
    await go(M.p, `/projects/${P1}/money`, 1500)
    ok(await M.p.locator('[data-testid="payment-confirm"], [data-testid="payment-row-confirm"]').count() > 0, 'put back, Confirm is hers again')
    /* an exception gives it within the team only */
    await except('germaine', 'payment-confirm', true)
    { const r = await call(PAY, 'confirmPayment', `/projects/${P1}/money`, [TO_CONFIRM], G.cookie); ok(/"error"/.test(r.value) && one(`select status from project_payments where id = '${TO_CONFIRM}'`) === 'to_confirm', 'Germaine’s exception “confirms payments” never reaches a project she isn’t on', r.value.slice(0, 200)) }
    await except('james', 'payment-confirm', true)
    { const r = await call(PAY, 'confirmPayment', `/projects/${P1}/money`, [TO_CONFIRM], J.cookie); ok(allowed(r), 'James’s exception: he confirms the payment on his team’s project — the server allows it', r.value.slice(0, 160))
      ok(await soon(`select status from project_payments where id = '${TO_CONFIRM}'`, 'confirmed') === 'confirmed', '…the payment reads Confirmed')
      const u = await call(PAY, 'undoConfirmPayment', `/projects/${P1}/money`, [TO_CONFIRM], J.cookie); ok(allowed(u), '…and his Undo puts it back to confirm', u.value.slice(0, 160)) }
    await except('james', 'payment-confirm', null); await except('germaine', 'payment-confirm', null)
    { const r = await call(PAY, 'confirmPayment', `/projects/${P1}/money`, [TO_CONFIRM], J.cookie); ok(refused(r, CONFIRM), '…taken off, he is refused again — in the rule’s own words') }

    // ── the phone ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('390 · the phone')
    const P = await phoneCtx(); const ph = await page(P, 'phone')
    await go(ph, '/settings?section=studio', 1200)
    ok(await sideways(ph) <= 1, 'Roles & access at 390: no sideways scroll')
    await ph.getByTestId('may-fold-projects').click(); await settle(ph, 400)
    await ph.getByTestId('may-project-hold').scrollIntoViewIfNeeded(); await settle(ph, 300)
    ok(await box(ph, 'project-hold', 'Designer').isVisible(), 'a project-team row’s box sits in its stacked row, under the finger')
    await shot(ph, 'fc-roles-projects-390')
    await go(M.ph, `/projects/${P1}/money`, 1500)
    ok(await sideways(M.ph) <= 1, 'Michelle’s Payments tab at 390: no sideways scroll')
    await shot(M.ph, 'fc-money-390')
    ok(errors.length === 0, 'no page errors', errors.join(' | '))
  } catch (e) {
    fail++; console.log('  ✗ the run stopped:', String(e).slice(0, 400))
  } finally {
    const changed = putBack()
    const left = TABLES.filter((t) => hashOf(t) !== before.get(t))
    ok(left.length === 0, `the DB is as it was found (${changed.length} tables put back)`, left.join(', '))
    await b.close()
    console.log(`\npc-fc: ${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
