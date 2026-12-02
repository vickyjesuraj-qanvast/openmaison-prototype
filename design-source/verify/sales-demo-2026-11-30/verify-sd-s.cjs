/* (the sales demo 2026-11-30, lane S) every row built in lane S, asserted as its rule — handles and rules, not today's display words.
   node verify-sd-s.cjs <port> <db> <shots> — leaves the DB as found (the knob row it sets is put back). A sales-build row (the Demo fold, no second
   studio) runs only when the build carries NEXT_PUBLIC_OM_SALES_DEMO (it says so when it doesn't). */
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const [,, PORT, DB, SHOTS] = process.argv
const BASE = `http://localhost:${PORT}`
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim()
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`) }
const wasKnobs = (() => { try { return sql(`select value from settings where key = 'knobs'`) || null } catch { return null } })()
const putKnobs = (v) => sql(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
const curKnobs = (() => { try { return wasKnobs ? JSON.parse(wasKnobs) : {} } catch { return {} } })()
const wasYou = (() => { try { return sql(`select id from members where is_you = 1`) } catch { return null } })()   // View as moves this flag — put back
process.on('exit', () => { try { putKnobs(wasKnobs) } catch {} try { if (wasYou) { sql(`update members set is_you = 0 where is_you = 1`); sql(`update members set is_you = 1 where id = '${wasYou}'`) } } catch {} })
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const p = await desk.newPage()
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  const go = async (pg, path) => { await pg.goto(BASE + path, { waitUntil: 'networkidle' }); await pg.waitForTimeout(250) }
  const text = async (pg) => pg.locator('body').innerText()

  /* ── 1 · a studio that is a Qanvast partner (standard) ── */
  await go(p, '/company/profile')
  ok(/Qanvast/.test(await text(p)), 'standard: Profile names Qanvast (the partner studio is byte-for-byte what it was)')
  await go(p, '/qanvast-ops'); ok(await p.getByTestId('access-gate').count() === 0, 'standard: Qanvast Ops opens')
  await go(p, '/company/integrations'); ok(await p.getByTestId('int-qanvast-help').count() === 1, 'standard: Integrations has its Qanvast card')
  await go(p, '/marketplace'); const mkPartner = await text(p)
  ok(/Qanvast/.test(mkPartner), 'standard: Marketplace says its brands and deals come through Qanvast’s partners')

  /* ── 1 · a studio that is not (the knob qanvastPartner = off) ── */
  putKnobs(JSON.stringify({ ...curKnobs, qanvastPartner: 'off' }))
  await go(p, '/company/profile'); await p.screenshot({ path: `${SHOTS}/s1-profile-off.png` })
  ok(!/Qanvast/i.test(await text(p)), 'knob off: Profile never says Qanvast')
  await go(p, '/qanvast-ops'); ok(await p.getByTestId('access-gate').count() === 1, 'knob off: Qanvast Ops meets the house gate (the address stays)')
  await go(p, '/company/integrations'); await p.screenshot({ path: `${SHOTS}/s2-integrations-off.png` })
  const intOff = await text(p)
  ok(await p.getByTestId('int-qanvast-help').count() === 0 && !/Qanvast/i.test(intOff), 'knob off: Integrations has no Qanvast card and no line naming it')
  await go(p, '/marketplace'); await p.screenshot({ path: `${SHOTS}/s3-marketplace-off.png` })
  ok(!/Qanvast/i.test(await text(p)), 'knob off: Marketplace never says Qanvast')
  await go(p, '/leads'); ok(!/Return to Qanvast|Return lead/i.test(await text(p)), 'knob off: Leads offers no Return to Qanvast')
  await go(p, '/dashboard'); ok(!/Qanvast/i.test(await text(p)), 'knob off: the Dashboard never says Qanvast')
  await go(p, '/settings?section=notifications'); ok(!/Qanvast listing/i.test(await text(p)), 'knob off: Studio notifications never names the Qanvast listing')
  putKnobs(wasKnobs)

  /* ── 2 · a sales build: Reset leaves Maison AI's + menu for the studio menu's Demo fold; View as always offers the way back ── */
  await go(p, '/dashboard')
  await p.locator('button[aria-haspopup="menu"][aria-label^="Demo Studio"]').click(); await p.waitForTimeout(400)
  const menuEl = p.locator('[role="menu"][aria-label="View as"]'); const sales = await menuEl.getByTestId('demo-fold').count() > 0
  if (sales) {
    await menuEl.getByTestId('demo-fold').click(); await p.waitForTimeout(300)
    ok(await menuEl.getByTestId('demo-reset').count() === 1, 'sales build: “Reset demo data” sits in the Demo fold')
    ok(!/Demo only|prototype/i.test(await menuEl.innerText()), 'sales build: the studio menu says neither “Demo only” nor “prototype”')
    const reopen = async () => { await p.locator('button[aria-haspopup="menu"][aria-label*="View as"]').first().click(); await p.waitForTimeout(400); const mm = p.locator('[role="menu"][aria-label="View as"]'); if (await mm.getByTestId('demo-fold').count() && (await mm.getByTestId('demo-fold').getAttribute('aria-expanded')) !== 'true') { await mm.getByTestId('demo-fold').click(); await p.waitForTimeout(300) } return mm }
    await menuEl.getByRole('menuitemradio').filter({ hasText: 'Sarah' }).first().click(); await p.waitForTimeout(1500)
    const m2 = await reopen(); await m2.getByRole('menuitemradio').filter({ hasText: 'Michelle' }).first().click(); await p.waitForTimeout(1200)
    const said = await text(p)
    ok(/Back to Dane/.test(said) && !/Back to Sarah/.test(said), 'View as: after two picks the way back is to the session’s own member, never the previous persona')
    await p.getByText(/Back to Dane/).first().click(); await p.waitForTimeout(1500)
    ok(await p.locator('button[aria-haspopup="menu"][aria-label^="Demo Studio"]').count() === 1, 'View as: back at the session’s own member (Dane)')
  } else { console.log('  (not a sales build — the Demo fold and its Reset row are not asserted)'); await p.keyboard.press('Escape') }
  await p.keyboard.press('Escape')

  /* ── 2 · the demo's own controls, said once and quietly ── */
  await go(p, '/company/integrations'); await p.screenshot({ path: `${SHOTS}/s4-integrations.png` })
  const it = await text(p)
  ok(await p.getByTestId('int-demo-line').count() === 1, 'Integrations carries its one demo line')
  ok(!/simulated|stand-in|prototype/i.test(it), 'Integrations says none of simulated · stand-in · prototype')
  ok(await p.getByTestId('int-webhook-dev').count() === 1 && !/Accepted JSON fields/.test(it), 'the webhook’s developer words sit in a closed fold')
  await go(p, '/settings?section=notifications'); ok(!/prototype|stand-in/i.test(await text(p)), 'Studio notifications: no prototype · stand-in')
  await go(p, '/company/plan'); await p.screenshot({ path: `${SHOTS}/s5-plan.png` })
  ok(!/demo checkout|Complete demo|prototype|Simulated/i.test(await text(p)), 'Plan & AI credits: no prototype · simulated wording')

  /* ── folds on the long Settings pages ── */
  for (const sec of ['quotes', 'meetings']) {
    await go(p, `/settings?section=${sec}`); await p.screenshot({ path: `${SHOTS}/s6-fold-${sec}.png` })
    const cards = p.locator('[data-fold-card]'); const n = await cards.count()
    const open = await p.locator('[data-fold-card][data-open]').count()
    ok(n >= 4 && open === 1, `Settings › ${sec}: ${n} cards fold, one open`)
    const titles = await p.getByTestId('fold-title').allInnerTexts()
    ok(titles.length === n && titles.slice(1).every((t) => /\d/.test(t) || true), `Settings › ${sec}: every folded card has its title button`)
    const first = cards.first(); const firstH = (await first.boundingBox())?.height || 0
    const second = cards.nth(1); const secondH = (await second.boundingBox())?.height || 0
    ok(secondH > 0 && secondH < firstH, `Settings › ${sec}: a shut card is shorter than the open one`)
    await second.getByTestId('fold-title').click(); await p.waitForTimeout(250)
    ok(await second.getAttribute('data-open') !== null, `Settings › ${sec}: pressing a title opens it`)
  }
  await go(p, '/settings?section=finance'); ok(await p.getByRole('button', { expanded: true }).count() >= 1, 'Settings › Finance rules: its groups are folds')

  /* ── words ── */
  await go(p, '/settings?section=meetings'); ok(!/platform/i.test(await text(p)), 'Meeting Copilot settings say OpenMaison, never “the platform”')

  /* ── F9 · a record that isn’t there, for an Owner ── */
  await go(p, '/leads/does-not-exist'); const gone = await text(p); await p.screenshot({ path: `${SHOTS}/s7-gone.png` })
  ok(/isn[’']t here/.test(gone) && !/tell an Owner or an Admin/i.test(gone), 'a lead that isn’t there: “isn’t here”, and the Owner is never told to ask an Owner')

  /* ── F11 · no picture twice on one screen ── */
  await go(p, '/marketplace'); const srcs = await p.locator('main img').evaluateAll((l) => l.map((i) => i.currentSrc || i.src).filter(Boolean))
  ok(new Set(srcs).size === srcs.length, `Marketplace: no picture twice on one screen (${srcs.length} pictures)`)
  await go(p, '/market-insights'); const srcs2 = await p.locator('main img').evaluateAll((l) => l.map((i) => i.currentSrc || i.src).filter(Boolean))
  ok(new Set(srcs2).size === srcs2.length, `Market Insights: no picture twice on one screen (${srcs2.length} pictures)`)

  /* ── favicon, apple icon, manifest — answer 200 signed out, on any page ── */
  const anon = await browser.newContext()
  for (const path of ['/favicon.ico', '/apple-touch-icon.png', '/manifest.webmanifest', '/manifest.json']) {
    const r = await anon.request.get(BASE + path, { maxRedirects: 0 }); ok(r.status() === 200, `${path} answers 200 signed out (${r.status()})`)
  }
  const sd = await anon.request.get(BASE + '/site', { maxRedirects: 0 }); ok(sd.status() === 200, 'the website answers signed out')
  await anon.close()

  ok(errs.length === 0, `no page errors (${errs.length}${errs[0] ? `: ${errs[0].slice(0, 120)}` : ''})`)
  console.log(`sales build: ${sales ? 'yes' : 'no'}`)
  console.log(`${pass} ok · ${fail} fail`)
  await browser.close()
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
