// The Cut 3 follow-ups 2026-11-03 · FB — Company, Settings and the website. Vicky answered the Cut 3 build's 49 questions "As recommended"; these
// are FB's four that build something, one block each, asserting the answer's rule (never another round's count), its numbers read from the records:
//  1 · sx6  Reactivate is refused past the plan's seats in Add member's words — the verb rests and says the whole line on a hover or a tap, Change
//           seats beside it for the Owner on Pro — Studio, an Admin reads who changes them; a seat free brings it back; the server refuses the same
//           way (a page that still thought a seat was free); Deactivate's Undo is not a Reactivate — it brings the member back even past the seats
//           (REG-4965)
//  2 · sx6  a role change from Accounting / Marketing into a role that takes a seat is refused the same way — said in the snackbar with Change seats,
//           never sent, the role kept; the server refuses it too; a move between two seat-taking roles, or with a seat free, goes through (REG-4965)
//  3 · sx9  Qanvast Ops › Hangouts › Invite someone new shows Add member's seat line and rests its Invite ("Add a seat first"), Change seats beside the
//           line; a seat free: no line, Invite live; the server still refuses through addMember; an Admin reads who changes the seats (REG-4968)
//  4 · sx7  Your profile › Your notifications: the news consent sign-up asks for — "News and offers from OpenMaison", Off / On since {date} / Off since
//           {date} — with a switch that withdraws or gives it, stored with its moment; only the member's own; a member who was never asked has no
//           line, one whose record holds a choice does (REG-4966)
//  5 · sx8  Company › Profile › About: the founding year's helper shows the typed year ("Shown as “Est. 2014”"); an empty or half-typed box keeps the
//           example (REG-4967)
// Run against `next start` on a scratch copy of the demo (DATABASE_URL on the same command) — never local.db. Every table it changes is put back
// in `finally`. Usage: NODE_PATH=$PWD/node_modules node verify-pc-fb.cjs <scratch.db> [shotDir] [base]   (ONLY=1,4 runs those blocks)
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const REPO = path.resolve(__dirname, '../../..')
const dir = dirArg || path.join(REPO, 'design-source/verify/pending-calls/fb')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || baseArg || 'http://localhost:3954'
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean)
const want = (n) => !ONLY.length || ONLY.includes(String(n))
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const json = (q) => { const out = execSync(`sqlite3 -cmd ".timeout 30000" -json "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const one = (q) => sql(q).split('\n')[0] ?? ''
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `pc-fb-${process.pid}.sql`); fs.writeFileSync(f, text); try { execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 256 * 1024 * 1024 }) } finally { fs.unlinkSync(f) } }
let pass = 0, fail = 0
const ok = (cond, name, more = '') => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more) } }

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const DESK = { viewport: { width: 1440, height: 1024 } }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const houseDate = (ms) => { const d = new Date(ms); return `${d.getDate()} ${MONTHS[d.getMonth()]} ’${String(d.getFullYear()).slice(2)}` }   // lib/format.ts displayDate
const first = (name) => name.trim().split(/\s+/)[0]

;(async () => {
  const b = await chromium.launch()
  const errors = []
  { const w = await b.newPage(); await w.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await w.waitForTimeout(2000); await w.close() }   // the app's own lazy writes first
  const you0 = one(`select id from members where is_you = 1`)
  const TABLES = sql(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%' order by name`).split('\n').filter(Boolean)
  const hashOf = (t) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "select * from \\"${t}\\" order by rowid" | shasum`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
  const before = new Map(TABLES.map((t) => [t, hashOf(t)]))
  const kept = new Map(TABLES.map((t) => [t, json(`select * from "${t}"`)]))
  const putBack = () => {
    const changed = TABLES.filter((t) => hashOf(t) !== before.get(t))
    if (!changed.length) return changed
    let text = 'PRAGMA foreign_keys = OFF;\nBEGIN;\n'
    for (const t of changed) {
      text += `DELETE FROM "${t}";\n`
      for (const r of kept.get(t)) text += `INSERT INTO "${t}" (${Object.keys(r).map((k) => `"${k}"`).join(',')}) VALUES (${Object.values(r).map(lit).join(',')});\n`
    }
    sqlFile(text + `UPDATE members SET is_you = (id = '${you0}');\nCOMMIT;\n`)
    return changed
  }
  const as = (id) => sql(`update members set is_you = (id = '${id}')`)
  const ctxOf = (o) => b.newContext({ ...o, reducedMotion: 'reduce' })
  const page = async (c, tag) => { const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 160)}`)); return p }
  const settle = (p, ms = 800) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 1500) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, ms) }
  const shot = (p, name, o = {}) => p.screenshot({ path: path.join(dir, `${name}.png`), ...o })
  const text = (l) => l.innerText().then((t) => t.replace(/\s+/g, ' ').trim()).catch(() => '')
  const statuses = (p) => p.locator('[role="status"]').allInnerTexts().then((a) => a.join(' | ').replace(/\s+/g, ' ')).catch(() => '')
  const snack = async (p, re) => { for (let i = 0; i < 30; i++) { const t = await statuses(p); if (re.test(t)) return t; await p.waitForTimeout(200) } return statuses(p) }
  const tip = async (p) => { for (let i = 0; i < 15; i++) { const t = await text(p.locator('[role="tooltip"]').first()); if (t) return t; await p.waitForTimeout(150) } return '' }
  /* (Members calm 2026-11-22, a deliberate change) Company › Members is the house list and edit panel: Role and Deactivate are in the member's panel (a press on their row opens it — a
     tap on a phone card's name), and the Deactivated are the scope pill's own list (`?scope=deactivated`), their Reactivate on the row's pointer */
  const panelOfName = async (p, name, phone = false) => { const r = p.getByTestId('member-row').filter({ hasText: name }).first(); await r.scrollIntoViewIfNeeded(); if (phone) await r.getByTestId('member-open').tap(); else await r.locator('[role="cell"][data-col="role"]').click(); const d = p.getByRole('dialog', { name: `${name} — member` }); await d.waitFor({ timeout: 6000 }); await p.waitForTimeout(450); return d }
  const OWNER = one(`select id from members where role = 'Owner' and is_active = 1 order by name limit 1`)
  const OWNER_NAME = one(`select name from members where id = '${OWNER}'`)
  const ADMIN = one(`select id from members where role = 'Admin' and is_active = 1 order by name limit 1`)
  const DESIGNER = one(`select id from members where role = 'Designer' and is_active = 1 order by name limit 1`)
  const DESIGNER_NAME = one(`select name from members where id = '${DESIGNER}'`)
  const SEATLESS = json(`select id, name, role from members where is_active = 1 and role in ('Accounting', 'Marketing') order by name limit 1`)[0] ?? null
  const sub = json(`select id, plan_id, seats from subscriptions where cancelled_at is null order by created_at desc limit 1`)[0]
  const takers = () => Number(one(`select count(*) from members where is_active = 1 and role not in ('Accounting', 'Marketing')`))
  const setSeats = (n) => sql(`update subscriptions set seats = ${n} where id = '${sub.id}'`)
  const counted = sub && ['pro_studio', 'max'].includes(sub.plan_id)   // plans whose bought seats are counted (lib/company/member-rules.ts seatLimitOf)
  const tailOwner = sub?.plan_id === 'pro_studio' ? 'A seat more is S$35 a month.' : 'Seats are changed in Plans.'
  const line = (n, who) => `${n === 1 ? 'Your plan’s one seat is used' : `All ${n} seats on your plan are used`} — add a seat for ${who} first.`

  try {
    // ── 1 · sx6 — Reactivate past the plan's seats ───────────────────────────────────────────────────────────────────────────────────
    if (want(1)) {
      console.log('1 · sx6 — Reactivate is refused past the plan’s seats, in Add member’s words')
      if (!counted) ok(true, `the plan (${sub?.plan_id ?? 'none'}) counts no bought seats — nothing to refuse`)
      else {
        as(OWNER)
        /* a Designer deactivated (as Deactivate does), then their seat taken: every seat in use while they wait */
        sql(`update members set is_active = 0, deactivated_at = ${Math.floor(Date.now() / 1000)} where id = '${DESIGNER}'`)
        const n = takers(); setSeats(n)
        const c = await ctxOf(DESK); const p = await page(c, 'sx6-reactivate')
        await go(p, '/company/members?scope=deactivated', 2000)   // (Members calm 2026-11-22, a deliberate change)
        const row = p.getByTestId('member-inactive').filter({ hasText: DESIGNER_NAME })
        await row.scrollIntoViewIfNeeded(); await row.hover()
        ok(await row.getByTestId('member-reactivate-seat-rest').count() === 1 && await row.getByRole('button', { name: 'Reactivate' }).isDisabled(), `${DESIGNER_NAME} with every seat in use: Reactivate rests`)
        await row.getByTestId('member-reactivate-seat-rest').hover(); await settle(p, 900)
        const said = await tip(p)
        ok(said === `${line(n, first(DESIGNER_NAME))} ${tailOwner}`, '…and says Add member’s line on a hover', said)
        ok(await row.getByTestId('member-reactivate-seat-rest-change').count() === (sub.plan_id === 'pro_studio' ? 1 : 0), '…with Change seats beside it where Add member offers it (the Owner on Pro — Studio)')
        await shot(p, 'sx6-reactivate-refused-1440')
        /* the server refuses in the same words: the page thought a seat was free, then it was taken */
        setSeats(n + 1)
        await go(p, '/company/members?scope=deactivated', 1800)   // (Members calm 2026-11-22, a deliberate change)
        const row2 = p.getByTestId('member-inactive').filter({ hasText: DESIGNER_NAME }); await row2.hover()
        ok(await row2.getByTestId('member-reactivate-seat-rest').count() === 0 && !(await row2.getByRole('button', { name: 'Reactivate' }).isDisabled()), 'a seat free: Reactivate is live')
        setSeats(n)
        await row2.getByRole('button', { name: 'Reactivate' }).click()
        const s1 = await snack(p, /seats on your plan are used/)
        ok(s1.includes(line(n, first(DESIGNER_NAME))) && one(`select is_active from members where id = '${DESIGNER}'`) === '0', 'the server refuses in the same words — they stay deactivated', s1)
        setSeats(n + 1)
        await go(p, '/company/members?scope=deactivated', 1800)   // (Members calm 2026-11-22, a deliberate change)
        await p.getByTestId('member-inactive').filter({ hasText: DESIGNER_NAME }).hover(); await p.getByTestId('member-inactive').filter({ hasText: DESIGNER_NAME }).getByRole('button', { name: 'Reactivate' }).click()
        const s2 = await snack(p, /reactivated/)
        ok(/reactivated — back in every picker/.test(s2) && one(`select is_active from members where id = '${DESIGNER}'`) === '1', 'with the seat there, Reactivate brings them back', s2)
        await c.close()
        /* an Admin reads who changes the seats, and gets no Change seats */
        sql(`update members set is_active = 0 where id = '${DESIGNER}'`); setSeats(n)
        if (ADMIN) {
          as(ADMIN)
          const a = await ctxOf(DESK); const q = await page(a, 'sx6-admin')
          await go(q, '/company/members?scope=deactivated', 2000)   // (Members calm 2026-11-22, a deliberate change)
          const r = q.getByTestId('member-inactive').filter({ hasText: DESIGNER_NAME })
          await r.hover(); await r.getByTestId('member-reactivate-seat-rest').hover(); await settle(q, 900)
          ok((await tip(q)) === `${line(n, first(DESIGNER_NAME))} ${OWNER_NAME} changes the plan’s seats.` && await r.getByTestId('member-reactivate-seat-rest-change').count() === 0, `an Admin reads "${OWNER_NAME} changes the plan’s seats." — no Change seats`)
          await a.close()
          as(OWNER)
        }
        /* a phone: the verb rests, and a tap says why */
        const m = await ctxOf(PHONE); const mp = await page(m, 'sx6-390')
        await go(mp, '/company/members?scope=deactivated', 2000)   // (Members calm 2026-11-22, a deliberate change)
        const mr = mp.getByTestId('member-inactive').filter({ hasText: DESIGNER_NAME })
        await mr.scrollIntoViewIfNeeded()
        ok(await mr.getByTestId('member-reactivate-seat-rest').count() === 1, '390: Reactivate rests on the phone too')
        /* REG-273's second channel: a tap on a refused control says why in the snackbar (the house Tooltip on touch) */
        await mr.evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(mp, 500)   // clear of the phone's dock
        const bb = await mr.getByRole('button', { name: 'Reactivate' }).boundingBox()
        await mp.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await settle(mp, 700)
        const tapped = (await mp.locator('[data-om-snackbar]').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ')
        ok(tapped.includes(`${line(n, first(DESIGNER_NAME))} ${tailOwner}`), '…and a tap says the whole line in the snackbar (REG-273’s second channel)', tapped.slice(0, 160))
        await shot(mp, 'sx6-reactivate-refused-390')
        await m.close()
        sql(`update members set is_active = 1, deactivated_at = NULL where id = '${DESIGNER}'`)
        /* an Undo is not a Reactivate: in a studio already past its seats (REG-4875 removes nobody), Deactivate's Undo puts the member back;
           a Reactivate pressed later on the Deactivated list asks the seats */
        const T = takers(); setSeats(Math.max(1, T - 2))
        const u = await ctxOf(DESK); const up = await page(u, 'sx6-undo')
        await go(up, '/company/members', 2000)
        const dr = await panelOfName(up, DESIGNER_NAME)   // (Members calm 2026-11-22, a deliberate change) the panel's foot
        await dr.getByRole('button', { name: 'Deactivate' }).click(); await settle(up, 500)
        await up.getByRole('dialog').filter({ hasText: /Deactivate/ }).getByRole('button', { name: /^Deactivate/ }).last().click()
        await snack(up, new RegExp(`${DESIGNER_NAME} deactivated`))
        await up.locator('[data-om-snackbar]').first().hover().catch(() => {})
        await up.locator('[data-om-snackbar]').getByRole('button', { name: 'Undo' }).first().click()
        const s3 = await snack(up, /is back|seats on your plan/)
        ok(/is back/.test(s3) && one(`select is_active from members where id = '${DESIGNER}'`) === '1', `past its seats (${T} on ${Math.max(1, T - 2)}): Deactivate’s Undo brings ${DESIGNER_NAME} back`, s3)
        sql(`update members set is_active = 0, deactivated_at = ${Math.floor(Date.now() / 1000) - 3600} where id = '${DESIGNER}'`)   // deactivated an hour ago — no Undo moment left
        await go(up, '/company/members?scope=deactivated', 1800)   // (Members calm 2026-11-22, a deliberate change)
        ok(await up.getByTestId('member-inactive').filter({ hasText: DESIGNER_NAME }).getByTestId('member-reactivate-seat-rest').count() === 1, '…while a Reactivate from the Deactivated list asks the seats — it rests')
        await u.close()
        sql(`update members set is_active = 1, deactivated_at = NULL where id = '${DESIGNER}'`); setSeats(sub.seats)
      }
    }

    // ── 2 · sx6 — a role change into a seat ──────────────────────────────────────────────────────────────────────────────────────────
    if (want(2)) {
      console.log('2 · sx6 — a role change from Accounting / Marketing into a seat is refused the same way')
      if (!counted || !SEATLESS) ok(true, `nothing to refuse here (plan ${sub?.plan_id ?? 'none'}, ${SEATLESS ? 'a seatless member' : 'no member in Accounting or Marketing'})`)
      else {
        as(OWNER)
        const n = takers(); setSeats(n)
        const c = await ctxOf(DESK); const p = await page(c, 'sx6-role')
        await go(p, '/company/members', 2000)
        const row = await panelOfName(p, SEATLESS.name)   // (Members calm 2026-11-22, a deliberate change) the Role field in the member's panel
        await row.getByTestId('member-role').getByRole('combobox').click(); await settle(p, 400)
        await p.getByRole('option', { name: 'Designer', exact: true }).click()
        const s1 = await snack(p, /seats on your plan are used/)
        ok(s1.includes(`${line(n, first(SEATLESS.name))} ${tailOwner}`) && one(`select role from members where id = '${SEATLESS.id}'`) === SEATLESS.role, `${SEATLESS.name} (${SEATLESS.role}) to Designer with every seat in use: said in Add member’s words, never sent — still ${SEATLESS.role}`, s1)
        ok(sub.plan_id !== 'pro_studio' || await p.locator('[role="status"]').getByRole('button', { name: 'Change seats' }).count() === 1, '…with Change seats on the snackbar for the Owner on Pro — Studio')
        ok((await text(row.getByTestId('member-role'))).includes(SEATLESS.role), '…the Role box keeps their role')
        await settle(p, 700); await shot(p, 'sx6-role-refused-1440')
        /* the server refuses too: the page thought a seat was free */
        setSeats(n + 1)
        await go(p, '/company/members', 1800)
        setSeats(n)
        const row2 = await panelOfName(p, SEATLESS.name)   // (Members calm 2026-11-22, a deliberate change)
        await row2.getByTestId('member-role').getByRole('combobox').click(); await settle(p, 400)
        await p.getByRole('option', { name: 'Designer', exact: true }).click()
        const s2 = await snack(p, /seats on your plan are used/)
        ok(s2.includes(line(n, first(SEATLESS.name))) && one(`select role from members where id = '${SEATLESS.id}'`) === SEATLESS.role, 'the server refuses in the same words — the role kept', s2)
        /* a move between two seat-taking roles changes no seat — never refused for it */
        const D2 = one(`select id from members where role = 'Designer' and is_active = 1 and id <> '${OWNER}' order by name limit 1`)
        const D2N = one(`select name from members where id = '${D2}'`)
        await go(p, '/company/members', 1800)
        const row3 = await panelOfName(p, D2N)   // (Members calm 2026-11-22, a deliberate change)
        await row3.getByTestId('member-role').getByRole('combobox').click(); await settle(p, 400)
        await p.getByRole('option', { name: 'Admin', exact: true }).click()
        const s3 = await snack(p, /is now an Admin|Couldn’t|seats/)
        ok(/is now an Admin/.test(s3) && one(`select role from members where id = '${D2}'`) === 'Admin', `${D2N}, Designer to Admin with every seat in use: goes through (no new seat)`, s3)
        sql(`update members set role = 'Designer' where id = '${D2}'`)
        /* a seat free: the move into a seat goes through */
        setSeats(n + 1)
        await go(p, '/company/members', 1800)
        const row4 = await panelOfName(p, SEATLESS.name)   // (Members calm 2026-11-22, a deliberate change)
        await row4.getByTestId('member-role').getByRole('combobox').click(); await settle(p, 400)
        await p.getByRole('option', { name: 'Designer', exact: true }).click()
        const s4 = await snack(p, /is now a Designer|Couldn’t|seats/)
        ok(/is now a Designer/.test(s4) && one(`select role from members where id = '${SEATLESS.id}'`) === 'Designer', `a seat free: ${SEATLESS.name} becomes a Designer`, s4)
        sql(`update members set role = '${SEATLESS.role}' where id = '${SEATLESS.id}'`)
        await c.close()
        /* a phone: the same words */
        setSeats(n)
        const m = await ctxOf(PHONE); const mp = await page(m, 'sx6-role-390')
        await go(mp, '/company/members', 2000)
        const mr = await panelOfName(mp, SEATLESS.name, true)   // (Members calm 2026-11-22, a deliberate change) the member's sheet
        await mr.getByTestId('member-role').getByRole('combobox').tap(); await settle(mp, 600)
        await mp.getByRole('option', { name: 'Designer', exact: true }).tap()
        const s5 = await snack(mp, /seats on your plan are used/)
        ok(s5.includes(line(n, first(SEATLESS.name))) && one(`select role from members where id = '${SEATLESS.id}'`) === SEATLESS.role, '390: the same refusal', s5)
        await settle(mp, 700); await shot(mp, 'sx6-role-refused-390')
        await m.close()
        setSeats(sub.seats)
      }
    }

    // ── 3 · sx9 — Hangouts' Invite someone new ───────────────────────────────────────────────────────────────────────────────────────
    if (want(3)) {
      console.log('3 · sx9 — Hangouts’ Invite someone new shows the seat line and rests its Invite')
      const EV = one(`select id from hangout_events order by starts_on desc limit 1`)
      if (!counted || !EV) ok(true, `nothing to refuse here (plan ${sub?.plan_id ?? 'none'}, ${EV ? 'a Hangout' : 'no Hangout'})`)
      else {
        as(OWNER)
        /* the studio takes part in the latest Hangout (Qanvast's confirmation, as its feed writes it) — the plan opens, with Invite someone new */
        const t = Date.now()
        sql(`insert into hangout_participations (id, event_id, status, tables, applied_at, applied_by, confirmed_at, page_token, updated_at) values ('probe-fb-part', '${EV}', 'confirmed', '[31,32]', ${t}, '${OWNER}', ${t}, 'probeFbPageToken0000001', ${t}) on conflict(event_id) do update set status = 'confirmed', tables = '[31,32]', confirmed_at = ${t}, page_token = coalesce(hangout_participations.page_token, 'probeFbPageToken0000001')`)
        const n = takers(); setSeats(n)
        const c = await ctxOf(DESK); const p = await page(c, 'sx9')
        await go(p, `/qanvast-ops/hangouts/${EV}?view=plan`, 2000)
        await p.getByTestId('hangout-invite').click(); await settle(p, 600)
        const dlg = p.getByRole('dialog', { name: 'Invite someone new' })
        await dlg.getByLabel('Name').fill('nadia rahim'); await settle(p, 300)
        const said = (await text(dlg.getByTestId('hangout-invite-seats'))).replace(/^info /, '')
        ok(said === `${line(n, 'Nadia')} ${tailOwner}${sub.plan_id === 'pro_studio' ? ' Change seats' : ''}`, 'every seat in use: Add member’s line in the dialog, with Change seats', said)
        ok(await dlg.getByTestId('hangout-invite-seats').getAttribute('data-refused') === '', '…marked as the reason (data-refused), as Add member’s')
        ok(await p.getByTestId('hangout-invite-seat-rest').count() === 1 && await dlg.getByRole('button', { name: 'Invite', exact: true }).isDisabled() && await p.getByTestId('hangout-invite-send').count() === 0, '…and Invite rests')
        await p.getByTestId('hangout-invite-seat-rest').hover(); await settle(p, 900)
        ok((await tip(p)) === 'Add a seat first', '…saying "Add a seat first" on a hover')
        await shot(p, 'sx9-invite-refused-1440')
        /* a seat free: no line, Invite live — and the server refuses through addMember when it is taken meanwhile */
        setSeats(n + 1)
        await go(p, `/qanvast-ops/hangouts/${EV}?view=plan`, 1800)
        await p.getByTestId('hangout-invite').click(); await settle(p, 600)
        const d2 = p.getByRole('dialog', { name: 'Invite someone new' })
        await d2.getByLabel('Name').fill('Nadia Rahim'); await settle(p, 300)
        ok(await d2.getByTestId('hangout-invite-seats').count() === 0 && !(await p.getByTestId('hangout-invite-send').isDisabled()), 'a seat free: no line, Invite live')
        setSeats(n)
        await p.getByTestId('hangout-invite-send').click()
        const s1 = await snack(p, /seats on your plan are used/)
        /* the house `couldnt` says a reason that already holds its own " — " as the whole line (components/leads/tasks/use-run.ts) */
        ok(s1.includes(line(n, 'Nadia').replace(/\.$/, '')) && !one(`select id from members where name = 'Nadia Rahim'`), 'the server still refuses through addMember, in the same words — nobody added', s1)
        await c.close()
        if (ADMIN) {
          as(ADMIN)
          const a = await ctxOf(DESK); const q = await page(a, 'sx9-admin')
          await go(q, `/qanvast-ops/hangouts/${EV}?view=plan`, 2000)
          await q.getByTestId('hangout-invite').click(); await settle(q, 600)
          const d3 = q.getByRole('dialog', { name: 'Invite someone new' })
          await d3.getByLabel('Name').fill('Nadia Rahim'); await settle(q, 300)
          ok((await text(d3.getByTestId('hangout-invite-seats'))).replace(/^info /, '') === `${line(n, 'Nadia')} ${OWNER_NAME} changes the plan’s seats.`, `an Admin reads "${OWNER_NAME} changes the plan’s seats."`)
          await a.close()
          as(OWNER)
        }
        const m = await ctxOf(PHONE); const mp = await page(m, 'sx9-390')
        await go(mp, `/qanvast-ops/hangouts/${EV}?view=plan`, 2000)
        await mp.getByTestId('hangout-invite').scrollIntoViewIfNeeded(); await mp.getByTestId('hangout-invite').tap(); await settle(mp, 700)
        const d4 = mp.getByRole('dialog', { name: 'Invite someone new' })
        await d4.getByLabel('Name').fill('Nadia Rahim'); await settle(mp, 300)
        await d4.getByTestId('hangout-invite-seats').scrollIntoViewIfNeeded().catch(() => {})
        ok(await d4.getByTestId('hangout-invite-seats').count() === 1 && await mp.getByTestId('hangout-invite-seat-rest').count() === 1, '390: the same line and resting Invite in the sheet')
        const w = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        ok(w <= 0, '390: nothing runs past the screen', String(w))
        await shot(mp, 'sx9-invite-refused-390')
        await m.close()
        setSeats(sub.seats)
      }
    }

    // ── 4 · sx7 — the news consent on Your notifications ─────────────────────────────────────────────────────────────────────────────
    if (want(4)) {
      console.log('4 · sx7 — Your notifications: the news consent, seen and changed')
      as(OWNER)
      const was = json(`select marketing_opt_in as on_, marketing_opt_in_at as at from members where id = '${OWNER}'`)[0]
      const c = await ctxOf(DESK); const p = await page(c, 'sx7')
      await go(p, '/profile', 1800)
      const row = p.getByTestId('notices-news')
      await row.scrollIntoViewIfNeeded()
      const expect0 = was.on_ ? `On since ${houseDate(Number(was.at) * 1000)} · by WhatsApp and email` : was.at ? `Off since ${houseDate(Number(was.at) * 1000)}` : 'Off'
      ok(await row.count() === 1 && (await text(row)) === `News and offers from OpenMaison ${expect0}`, `the Owner reads "News and offers from OpenMaison" — ${expect0} (from the record)`, await text(row))
      ok(await row.getByRole('switch', { name: 'News and offers from OpenMaison' }).isChecked() === !!was.on_, '…the switch as the record has it')
      await shot(p, 'sx7-news-off-1440')
      /* give it */
      await row.click()   // the row is the switch's label (the DS Switch's input is hidden)
      const s1 = await snack(p, /OpenMaison’s news and offers|No more news/)
      const on = json(`select marketing_opt_in as on_, marketing_opt_in_at as at from members where id = '${OWNER}'`)[0]
      ok(/You’ll get OpenMaison’s news and offers by WhatsApp and email/.test(s1) && on.on_ === 1 && Number(on.at) > 0, 'switched on: the consent is stored with its moment', `${s1} · ${JSON.stringify(on)}`)
      ok(Math.abs(Number(on.at) * 1000 - Date.now()) < 5 * 60 * 1000, '…the moment is now (the server’s clock)')
      await go(p, '/profile', 1500)
      const row2 = p.getByTestId('notices-news'); await row2.scrollIntoViewIfNeeded()
      ok((await text(p.getByTestId('notices-news-line'))) === `On since ${houseDate(Number(on.at) * 1000)} · by WhatsApp and email`, '…and reads "On since {date} · by WhatsApp and email" — the record’s date', await text(p.getByTestId('notices-news-line')))
      await shot(p, 'sx7-news-on-1440')
      /* withdraw it */
      await row2.click()
      const s2 = await snack(p, /No more news and offers from OpenMaison/)
      const off = json(`select marketing_opt_in as on_, marketing_opt_in_at as at from members where id = '${OWNER}'`)[0]
      ok(/No more news and offers from OpenMaison/.test(s2) && off.on_ === 0 && Number(off.at) >= Number(on.at), 'switched off: withdrawn, stored with its moment', `${s2} · ${JSON.stringify(off)}`)
      await go(p, '/profile', 1500)
      ok((await text(p.getByTestId('notices-news-line'))) === `Off since ${houseDate(Number(off.at) * 1000)}`, '…and reads "Off since {date}"', await text(p.getByTestId('notices-news-line')))
      /* nobody else sees it: Company › Members never says it */
      await go(p, '/company/members', 1500)
      ok(!/News and offers/.test(await text(p.locator('main').first())), 'Company › Members never shows anyone’s consent')
      await c.close()
      /* a member who was never asked has no line; one whose record holds a choice has it, and can withdraw it */
      if (DESIGNER) {
        sql(`update members set marketing_opt_in = 0, marketing_opt_in_at = NULL where id = '${DESIGNER}'`)
        as(DESIGNER)
        const d = await ctxOf(DESK); const q = await page(d, 'sx7-designer')
        await go(q, '/profile', 1500)
        ok(await q.getByTestId('profile-notifications').count() === 1 && await q.getByTestId('notices-news').count() === 0, `${DESIGNER_NAME} (a Designer, never asked): no news line`)
        const at = Math.floor(Date.now() / 1000) - 86400 * 3
        sql(`update members set marketing_opt_in = 1, marketing_opt_in_at = ${at} where id = '${DESIGNER}'`)
        await go(q, '/profile', 1500)
        ok((await text(q.getByTestId('notices-news-line'))) === `On since ${houseDate(at * 1000)} · by WhatsApp and email`, `…a record holding a consent: ${DESIGNER_NAME} sees it, with its date`)
        await q.getByTestId('notices-news').scrollIntoViewIfNeeded()
        await q.getByTestId('notices-news').click()
        await snack(q, /No more news/)
        ok(one(`select marketing_opt_in from members where id = '${DESIGNER}'`) === '0', '…and withdraws it')
        await d.close()
        as(OWNER)
      }
      /* a phone */
      const m = await ctxOf(PHONE); const mp = await page(m, 'sx7-390')
      await go(mp, '/profile', 1800)
      await mp.getByTestId('notices-news').scrollIntoViewIfNeeded()
      ok(await mp.getByTestId('notices-news').count() === 1 && await mp.getByTestId('notices-news').getByRole('switch').count() === 1, '390: the line and its switch')
      const w = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      ok(w <= 0, '390: nothing runs past the screen', String(w))
      await shot(mp, 'sx7-news-390')
      await m.close()
      sql(`update members set marketing_opt_in = ${was.on_ ? 1 : 0}, marketing_opt_in_at = ${was.at ?? 'NULL'} where id = '${OWNER}'`)
    }

    // ── 5 · sx8 — the founding year's helper ─────────────────────────────────────────────────────────────────────────────────────────
    if (want(5)) {
      console.log('5 · sx8 — Company › Profile › About: the year helper shows the typed year')
      as(OWNER)
      const about = (() => { try { return JSON.parse(one(`select value from settings where key = 'studio_about'`) || '{}') } catch { return {} } })()
      for (const [tag, o] of [['1440', DESK], ['390', PHONE]]) {
        const c = await ctxOf(o); const p = await page(c, `sx8-${tag}`)
        await go(p, '/company/profile', 2000)
        const box = p.getByRole('textbox', { name: 'The year the studio began' })
        await box.scrollIntoViewIfNeeded()
        const help = () => text(p.getByTestId('profile-about').locator('text=/^Shown as/').first())
        if (about.year) ok((await help()) === `Shown as “Est. ${about.year}”`, `${tag}: the saved year (${about.year}) is the one shown`, await help())
        await box.fill('2009'); await settle(p, 300)
        ok((await help()) === 'Shown as “Est. 2009”', `${tag}: typing 2009 → "Shown as “Est. 2009”"`, await help())
        await shot(p, `sx8-year-${tag}`)
        await box.fill('20'); await settle(p, 300)
        ok((await help()) === 'Shown as “Est. 2012”', `${tag}: half a year keeps the example`, await help())
        await box.fill(''); await settle(p, 300)
        ok((await help()) === 'Shown as “Est. 2012”', `${tag}: an empty box keeps the example`, await help())
        await c.close()
      }
    }

    ok(errors.length === 0, `no page errors${errors.length ? ` (${errors.slice(0, 3).join(' | ')})` : ''}`)
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', e && e.message ? e.message.split('\n')[0] : e)
  } finally {
    const changed = putBack()
    console.log(`\nput back: ${changed.length ? changed.join(', ') : 'nothing changed'}`)
    const still = TABLES.filter((t) => hashOf(t) !== before.get(t))
    console.log(still.length ? `  ✗ not as found: ${still.join(', ')}` : '  ✓ the scratch DB is as it was found')
    if (still.length) fail++
    await b.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
