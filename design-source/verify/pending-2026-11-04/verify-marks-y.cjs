/* (2026-11-04, his marks y1 · y2 · y3 on the "Pending from 1.0" page) Run against `next start` on a scratch DB restored from the base:
     node verify-marks-y.cjs <scratch.db> <shots dir> [BASE]
   y1 — Roles & access: "Ask for another commission rate on a project" reads "Their own" for Admin, Manager and Designer.
   y2 — with the Designer's "Send a purchase order over the limit" off, Michelle's PO dialog rests "Save…" over the limit with the tick's words,
        and presses under it.
   y3 — Reports › Leads: each of the three Response time tiles shows its change against the span before ("vs prior"). */
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3011'
const REPO = path.resolve(__dirname, '../../..')
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (c, name, more) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args, cookie = '') {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: `(no action ${file} · ${name})` }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}
const ROLE_TICK = 'An Owner turned this off for your role in Settings › Roles & access'

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const desk = () => b.newContext({ viewport: { width: 1440, height: 1024 } })
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 900) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, ms) }
  const shot = (p, n, o = {}) => p.screenshot({ path: path.join(dir, `${n}.png`), ...o }).catch(() => {})
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '')
  const signIn = async (contact) => {
    const ctx = await desk()
    await ctx.addCookies([{ name: 'om_seen', value: 'out', url: BASE }])
    const p = await page(ctx, `sign-in ${contact}`)
    await go(p, '/sign-in', 500)
    await p.waitForFunction(() => { const e = document.querySelector('[data-testid="sign-in"]'); return !!e && !e.closest('[inert]') }, null, { timeout: 15000 }).catch(() => {})
    await p.getByLabel(/^Mobile number or (work )?email/).fill(contact); await p.getByTestId('sign-in-send').click(); await settle(p, 1000)
    await p.getByTestId('sign-in-digit').first().click(); await p.keyboard.type('123456'); await settle(p, 200)
    await p.getByTestId('sign-in-go').click()
    await p.waitForURL((u) => !/\/sign-in/.test(String(u)), { timeout: 20000 }).catch(() => {}); await settle(p, 1200)
    return { ctx, p, cookie: (await ctx.cookies()).map((c) => `${c.name}=${c.value}`).join('; ') }
  }
  try {
    const P1 = one(`select id from projects where number = 'P-2026-001'`)
    const team1 = sql(`select member_id from lead_assignees where lead_id = (select lead_id from projects where id = '${P1}')`)
    if (!P1 || team1 !== 'michelle') { console.log('  ✗ the base’s P-2026-001 is not Michelle’s alone', P1, team1); process.exit(1) }
    { const w = await b.newPage(); await w.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await settle(w, 1500); await w.close() }

    console.log('y1 · Roles & access — the commission-rate row')
    const O = await desk(); const o = await page(O, 'owner')
    await go(o, '/settings?section=studio', 1200); await o.getByTestId('roles-open-all').click().catch(() => {}); await settle(o, 500)
    const row = o.locator('[data-testid="may-commission-ask"]')
    ok(await row.count() === 1, 'the row is on the table')
    for (const col of ['Admin', 'Manager', 'Designer']) {
      const t = await text(row.locator(`[data-col="${col}"]`))
      ok(/Their own/.test(t), `${col}: “Their own”`, t)
    }
    await row.scrollIntoViewIfNeeded(); await settle(o, 300)
    const bb = await row.boundingBox()
    if (bb) await shot(o, 'y1-commission-row-1440', { clip: { x: 0, y: Math.max(0, bb.y - 120), width: 1440, height: Math.min(1024, bb.height + 240) } })

    console.log('y2 · the PO dialog rests “Save…” for a member who can’t send over the limit')
    const before = one(`select count(*) from role_permissions`)
    { const r = await call('app/settings/actions.ts', 'setRoleTick', '/settings', [{ role: 'Designer', key: 'po-send', allowed: false }]); ok(!r.missing && !/"error"/.test(r.value), 'the Owner unticks the Designer’s “Send a purchase order over the limit”', r.value.slice(0, 160)) }
    const M = await signIn(one(`select email from members where id = 'michelle'`))
    await go(M.p, `/projects/${P1}/money?new=po`, 2500)
    const dlg = M.p.getByTestId('po-dialog')
    ok(await dlg.count() === 1, 'Michelle’s New purchase order opens on her project')
    await M.p.getByTestId('po-vendor').click(); await settle(M.p, 500)
    await M.p.locator('[role="option"]').first().click(); await settle(M.p, 400)
    const line = M.p.getByTestId('po-line').first()
    await line.getByLabel('What it is').fill('Carpentry works — probe'); await line.getByLabel('Qty').fill('1'); await line.getByLabel('Price (S$)').fill('6000'); await settle(M.p, 500)
    const btn = M.p.getByTestId('po-save-send')
    const rested = (await btn.getAttribute('disabled')) !== null || (await btn.getAttribute('aria-disabled')) === 'true' || (await btn.getAttribute('data-disabled')) !== null
    ok(rested, 'over S$5,000: the button rests', await btn.getAttribute('class'))
    await btn.locator('xpath=..').hover(); await settle(M.p, 900)
    const tip = await text(M.p.locator('[role="tooltip"]'))
    ok(tip.includes(ROLE_TICK), '…and says it is the tick, in the server’s words', tip)
    await shot(M.p, 'y2-po-rested-1440')
    await M.p.mouse.move(5, 5); await settle(M.p, 300)
    await line.getByLabel('Price (S$)').fill('100'); await settle(M.p, 500)
    const free = (await btn.getAttribute('disabled')) === null && (await btn.getAttribute('aria-disabled')) !== 'true' && (await btn.getAttribute('data-disabled')) === null
    ok(free, 'under the limit: it presses again — “Save and send”', await text(btn))
    ok(/Save and send/.test(await text(btn)), '…its words', await text(btn))
    await M.p.getByRole('button', { name: 'Cancel' }).click(); await settle(M.p, 500)
    await call('app/settings/actions.ts', 'setRoleTick', '/settings', [{ role: 'Designer', key: 'po-send', allowed: true }])
    sql(`delete from role_permissions where role_key = 'Designer' and perm_key = 'po-send'`)
    ok(one(`select count(*) from role_permissions`) === before, 'the tick is put back as found')

    console.log('y3 · Reports › Leads — every Response time tile says its change')
    await go(o, '/company/reports/leads', 2500)
    const body = await text(o.locator('main'))
    const chips = (body.match(/vs prior/gi) || []).length   // the chip prints in capitals
    ok(chips >= 3, `three “vs prior” changes (${chips})`, body.slice(0, 300))
    ok(/Time to assign/.test(body), '“Time to assign” is one of them')
    await shot(o, 'y3-reports-leads-1440')
  } catch (e) { fail++; console.log('  ✗ run stopped:', String(e).slice(0, 300)) }
  ok(errors.length === 0, 'no page errors', errors.join(' | '))
  await b.close()
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
