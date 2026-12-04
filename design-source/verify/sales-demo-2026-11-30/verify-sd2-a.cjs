/* Round 17, lane A (the sales demo 2026-12-01) — leads, the tables' ⋮, Return Lead, Qanvast Ops, Hangouts.
   Rows asserted as RULES, not as today's words:
     1  A-17   a touch tablet's Leads table rests without Members (a saved layout wins; the desk keeps it)
     2  ⋮      a row's ⋮ is plain at the desk too — never purple (Leads, To-dos, Projects, Quotes)
     3  W-01   `returnLead` ANSWERS a refusal ({ error }), never throws (a studio that isn't a Qanvast partner; a reason off the list)
     4  A1-9   a lead Won on an uploaded signed quote: the quote it was sent as is Signed on the record (restored after)
     5  A1-12  Studios is the operator's: on a presenter build (NEXT_PUBLIC_OM_SALES_DEMO=1) no tab and the address meets the house gate; else all five
     6  note 7 Qanvast Ops › Hangouts reads at 1440 and 390 in both studios (/hangouts is no route)
     7  lane T (the sales demo 2026-12-03) a touch tablet held UPRIGHT (≤ 820) rests Next follow-up too, so no head is cut by the screen's edge — Name · Stage ·
            Last contact; the 1024 sideways set keeps it; a saved layout wins either way; rotating moves between the two; the ghost draws the page's heads
   Usage: [NEXT_PUBLIC_OM_SALES_DEMO=1] NODE_PATH=$PWD/node_modules node design-source/verify/sales-demo-2026-11-30/verify-sd2-a.cjs <port> <db> <shots> (run from the repo root) */
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const [,, PORT, DB, SHOTS] = process.argv
const BASE = `http://localhost:${PORT}`
const REPO = process.cwd()
const SALES = process.env.NEXT_PUBLIC_OM_SALES_DEMO === '1'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
let pass = 0, fail = 0
const ok = (c, m, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c ? '' : ' ' + x}`) }
const MANIFEST = (() => { try { return JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node } catch { return {} } })()
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, status: 0, value: `(no action ${file} · ${name})` }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: t.split('\n').find((l) => /^1:/.test(l))?.slice(2) ?? t.slice(0, 200) }
}
const knobsWas = (() => { try { return sql(`select value from settings where key = 'knobs'`) || null } catch { return null } })()
const putKnobs = (v) => sql(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  const go = async (pg, p) => { await pg.goto(BASE + p, { waitUntil: 'networkidle' }); for (const t of ['Got it', 'Not now']) { const b = pg.getByRole('button', { name: t }).first(); if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}) } await pg.waitForTimeout(700) }
  const errs = []
  const ctx = (o) => browser.newContext(o)
  try {
    // ── 1 · the Leads table on a touch tablet
    console.log('1 · a touch tablet’s Leads table')
    for (const [w, h] of [[768, 1024], [1024, 768]]) {
      const c = await ctx({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)))
      await go(p, '/leads?view=table'); await p.evaluate(() => { localStorage.removeItem('om.columns.leads.tablet') }); await go(p, '/leads?view=table')
      const heads = (await p.locator('[role="columnheader"]').allInnerTexts()).map((x) => x.replace(/unfold_more|\n/g, ' ').trim().toUpperCase())
      ok(heads.includes('LEAD NAME') && heads.includes('STAGE') && !heads.some((x) => /^MEMBERS/.test(x)), `${w} touch: the default set rests without Members`, heads.join(' | '))
      await p.screenshot({ path: `${SHOTS}/1-leads-${w}.png` })
      await p.evaluate(() => localStorage.setItem('om.columns.leads.tablet', JSON.stringify(['name', 'stage', 'lastContact', 'nextFollowUp', 'assignees'].map((k) => ({ key: k, visible: true, pinned: k === 'name' })))))
      await go(p, '/leads?view=table')
      const saved = (await p.locator('[role="columnheader"]').allInnerTexts()).map((x) => x.replace(/unfold_more|\n/g, ' ').trim().toUpperCase())
      ok(saved.some((x) => /^MEMBERS/.test(x)), `${w} touch: a saved layout that shows Members wins`, saved.join(' | '))
      await p.evaluate(() => localStorage.removeItem('om.columns.leads.tablet'))
      await c.close()
    }
    // ── 7 · lane T — upright rests Next follow-up (the rule is the width, so the words are read from the page)
    console.log('7 · a touch tablet held upright rests Next follow-up')
    const norm = (x) => x.replace(/unfold_more|\n/g, ' ').trim().toUpperCase()
    const headsOf = async (p) => (await p.locator('[role="columnheader"]').allInnerTexts()).map(norm).filter(Boolean)
    const FOLLOW = /^NEXT FOLLOW/
    // no head is cut by the screen's edge: every head ends inside the table's frame less the frozen Edit · ⋮ band (120) — read from the page, never counted
    /* (r19 2026-12-03, a deliberate change — REG-8144: a touch tablet's row keeps the ⋮ alone) the frozen band is read from the page, not assumed 120 */
    const cutHeads = (p) => p.evaluate(() => { const t = document.querySelector('[role="table"]'); const band = document.querySelector('[role="table"] [class*="rowActions"]'); const edge = band ? band.getBoundingClientRect().left : Math.min(window.innerWidth, t.getBoundingClientRect().right) - 120
      return [...document.querySelectorAll('[role="columnheader"]')].filter((h) => h.textContent.trim() && h.getBoundingClientRect().right > edge + 1).map((h) => h.textContent.trim()) })
    const ghostOf = async (browser, vp, who) => {   // the loader as first painted (the streamed HTML, scripts removed): the visible head cells of the tablet ghost
      const c = await ctx({ viewport: vp, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const g = await c.newPage(); const url = `${BASE}/leads?view=table`
      await g.route((u) => u.href === url, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
      await g.goto(url, { waitUntil: 'load' }).catch(() => {}); await g.waitForTimeout(900)
      const cells = await g.evaluate(() => [...document.querySelectorAll('[class*="touchTabletOnly"] [class*="headRow"] > [class*="col"]')].map((e) => { const r = e.getBoundingClientRect(); return r.width > 0 ? [Math.round(r.left), Math.round(r.right)] : null }).filter(Boolean))
      await c.close(); return cells }
    const pageCells = (p) => p.evaluate(() => [...document.querySelectorAll('[role="columnheader"]')].filter((h) => h.textContent.trim()).map((h) => { const r = h.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)] }))
    for (const [studio, cookie] of [['demo', null], ['urban-home', 'urban-home']]) {
      const c = await ctx({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }); if (cookie) await c.addCookies([{ name: 'om_open_studio', value: cookie, url: BASE }])
      const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e)))
      await go(p, '/leads?view=table'); await p.evaluate(() => localStorage.removeItem('om.columns.leads.tablet')); await go(p, '/leads?view=table')
      let h = await headsOf(p)
      ok(h.length === 3 && /^LEAD NAME|^NAME/.test(h[0]) && h[1] === 'STAGE' && /^LAST CONTACT/.test(h[2]) && !h.some((x) => FOLLOW.test(x)), `${studio} 768 upright touch: the heads are Name · Stage · Last contact, no Next follow-up`, h.join(' | '))
      const cut = await cutHeads(p); ok(cut.length === 0, `${studio} 768 upright touch: no head is cut by the screen's edge`, cut.join(' | '))
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${studio} 768 upright touch: overflow 0`)
      if (!cookie) {
        await p.screenshot({ path: `${SHOTS}/7-leads-768-upright.png` })
        const gh = await ghostOf(browser, { width: 768, height: 1024 }); const pc = await pageCells(p)
        ok(gh.length === pc.length && gh.every((g, i) => Math.abs((g[1] - g[0]) - (pc[i][1] - pc[i][0])) <= 8), `768 upright touch: the ghost draws the page's heads (${gh.length} · ${pc.length})`, JSON.stringify([gh, pc]))
        // rotating (nothing saved): the sideways set comes back with Next follow-up
        await p.setViewportSize({ width: 1024, height: 768 }); await p.waitForTimeout(500)
        h = await headsOf(p); ok(h.some((x) => FOLLOW.test(x)), 'rotating sideways brings Next follow-up back (nothing saved)', h.join(' | '))
        await p.setViewportSize({ width: 768, height: 1024 }); await p.waitForTimeout(500)
        h = await headsOf(p); ok(!h.some((x) => FOLLOW.test(x)), 'rotating upright again rests it', h.join(' | '))
        // a saved layout that shows Next follow-up wins upright
        await p.evaluate(() => localStorage.setItem('om.columns.leads.tablet', JSON.stringify(['name', 'stage', 'lastContact', 'nextFollowUp'].map((k) => ({ key: k, visible: true, pinned: k === 'name' })))))
        await go(p, '/leads?view=table'); h = await headsOf(p)
        ok(h.some((x) => FOLLOW.test(x)), '768 upright touch: a saved layout that shows Next follow-up wins', h.join(' | '))
        // one tick in Column settings brings it back (the key is in the drawer's list)
        await p.evaluate(() => localStorage.removeItem('om.columns.leads.tablet')); await go(p, '/leads?view=table')
        await p.locator('button[aria-label="Column settings"], button[aria-label^="Column"]').first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(500)
        const dlg = await p.locator('[role="dialog"], aside').filter({ hasText: /Next follow-up/i }).count()
        ok(dlg > 0, 'Column settings lists Next follow-up, one tick away', String(dlg))
        await p.keyboard.press('Escape')
      }
      await c.close()
    }
    for (const [studio, cookie] of [['demo', null], ['urban-home', 'urban-home']]) {
      const c = await ctx({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); if (cookie) await c.addCookies([{ name: 'om_open_studio', value: cookie, url: BASE }])
      const p = await c.newPage(); await go(p, '/leads?view=table'); await p.evaluate(() => localStorage.removeItem('om.columns.leads.tablet')); await go(p, '/leads?view=table')
      let h = await headsOf(p)
      ok(h.some((x) => FOLLOW.test(x)) && h.some((x) => /^LAST CONTACT/.test(x)), `${studio} 1024 sideways touch: Next follow-up is there`, h.join(' | '))
      const cut = await cutHeads(p); ok(cut.length === 0, `${studio} 1024 sideways touch: no head is cut`, cut.join(' | '))
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${studio} 1024 sideways touch: overflow 0`)
      if (!cookie) {
        await p.screenshot({ path: `${SHOTS}/7-leads-1024-sideways.png` })
        const gh = await ghostOf(browser, { width: 1024, height: 768 }); const pc = await pageCells(p)
        ok(gh.length === pc.length && gh.every((g, i) => Math.abs((g[1] - g[0]) - (pc[i][1] - pc[i][0])) <= 8), `1024 sideways touch: the ghost draws the page's heads (${gh.length} · ${pc.length})`, JSON.stringify([gh, pc]))
        // a saved layout that rests Next follow-up wins sideways
        await p.evaluate(() => localStorage.setItem('om.columns.leads.tablet', JSON.stringify(['name', 'stage', 'lastContact'].map((k) => ({ key: k, visible: true, pinned: k === 'name' })).concat([{ key: 'nextFollowUp', visible: false, pinned: false }]))))
        await go(p, '/leads?view=table'); h = await headsOf(p)
        ok(!h.some((x) => FOLLOW.test(x)), '1024 sideways touch: a saved layout that rests Next follow-up wins', h.join(' | '))
        await p.evaluate(() => localStorage.removeItem('om.columns.leads.tablet'))
      }
      await c.close()
    }
    { const c = await ctx({ viewport: { width: 1440, height: 1024 } }); const p = await c.newPage(); await go(p, '/leads?view=table')
      const heads = (await p.locator('[role="columnheader"]').allInnerTexts()).map((x) => x.replace(/unfold_more|\n/g, ' ').trim().toUpperCase())
      ok(heads.some((x) => /^MEMBERS/.test(x)), 'the desk keeps Members', heads.join(' | '))
      // ── 2 · a row's ⋮ is never purple
      console.log('2 · a row’s ⋮ at the desk')
      for (const [name, url] of [['Leads', '/leads?view=table'], ['To-dos', '/tasks'], ['Projects', '/projects'], ['Quotes', '/quotes']]) {
        await go(p, url)
        const k = p.locator('button[aria-label^="More actions for"]').first()
        const n = await p.locator('button[aria-label^="More actions for"]').count()
        const info = n ? await k.evaluate((e) => { const s = getComputedStyle(e); return { v: e.getAttribute('data-variant'), bw: s.borderTopWidth, color: s.color } }) : null
        ok(n > 0 && info.v !== 'primary' && info.bw === '0px', `${name}: the row ⋮ is the plain one (${info ? `${info.v} · border ${info.bw} · ${info.color}` : 'none found'})`)
      }
      await go(p, '/leads?view=table'); await p.locator('[role="row"]').nth(2).hover(); await p.waitForTimeout(300)
      await p.screenshot({ path: `${SHOTS}/2-leads-1440-hover.png` })
      await c.close() }

    // ── 3 · returnLead answers a refusal
    console.log('3 · returnLead refuses, never throws')
    const RA = 'app/leads/return-actions.ts'
    const lead = sql(`select id from leads where source = 'Qanvast' and deleted_at is null and id not in (select lead_id from projects where deleted_at is null) and id not in (select lead_id from lead_returns) limit 1`)
    const before = sql(`select (select count(*) from lead_returns) || '/' || (select count(*) from lead_tasks) || '/' || (select count(*) from stage_logs)`)
    if (!lead || !actionId(RA, 'returnLead')) ok(false, 'a Qanvast lead and the action exist', `${lead} ${actionId(RA, 'returnLead')}`)
    else {
      const input = { reason: 'x', subReasons: [], detail: '', firstOutreach: '', attempts: 1, comments: '', fileIds: [], appealOf: null }
      const a = await call(RA, 'returnLead', '/leads', [lead, input])
      ok(/"error":"[^"]+"/.test(a.value) && a.status === 200, 'a reason off the list is ANSWERED as { error: <rule> }', `${a.status} ${a.value}`)
      putKnobs('{"qanvastPartner":"off"}')
      const b = await call(RA, 'returnLead', '/leads', [lead, { ...input, reason: 'Wrong contact info' }])
      ok(/"error":"[^"]+"/.test(b.value) && b.status === 200, 'a studio that isn’t a Qanvast partner is ANSWERED { error: <rule> }', `${b.status} ${b.value}`)
      putKnobs(knobsWas)
      const u = await call(RA, 'undoReturn', '/leads', ['00000000-0000-0000-0000-000000000000'])
      ok(u.status === 200 && !/"error"/.test(u.value) && !/digest/i.test(u.value), 'undoReturn of a return that is gone answers quietly', `${u.status} ${u.value}`)
      ok(sql(`select (select count(*) from lead_returns) || '/' || (select count(*) from lead_tasks) || '/' || (select count(*) from stage_logs)`) === before, 'a refusal writes nothing')
    }

    // ── 4 · Won on an uploaded signed quote: the quote's record says Signed
    console.log('4 · the Won step’s uploaded signed quote signs the sent quote')
    const bk = path.join(require('os').tmpdir(), `sd2a-${Date.now()}.db`)
    sql(`vacuum into '${bk}'`)
    const restore = () => {
      const tables = execSync(`sqlite3 "${bk}" "select name from sqlite_master where type='table' and name not like 'sqlite_%'"`).toString().trim().split('\n')
      const script = ['.timeout 30000', 'pragma foreign_keys=off;', `attach '${bk}' as bk;`, 'begin;', ...tables.flatMap((t) => [`delete from main."${t}";`, `insert into main."${t}" select * from bk."${t}";`]), 'commit;'].join('\n')
      execSync(`sqlite3 "${DB}"`, { input: script, maxBuffer: 64 * 1024 * 1024 })
    }
    const sent = sql(`select l.id || '|' || q.id || '|' || q.title from leads l join quotes q on q.lead_id = l.id and q.deleted_at is null and q.kind = 'quote' and q.status = 'Sent to Client' and q.grades_json is null where l.stage = 'Quote Sent' and l.deleted_at is null and exists (select 1 from stage_logs s where s.lead_id = l.id and s.to_stage = 'Quote Sent' and json_extract(s.payload, '$.quoteTab') = 'system') limit 1`)
    if (!sent) ok(false, 'a lead in Quote Sent whose step sent a system quote exists')
    else {
      const [leadId, quoteId] = sent.split('|')
      const assignees = sql(`select group_concat(member_id) from lead_assignees where lead_id = '${leadId}'`).split(',').filter(Boolean)
      const LA = 'app/leads/actions.ts'
      const payload = { assignees, logs: [], meetings: [], quoteTab: 'system', quoteSelected: null, quoteUploaded: null, quoteAmount: '', wonQuoteTab: 'upload', wonQuoteUploaded: 'Signed quotation.pdf', wonQuoteAmount: '45000', wonContractTab: 'upload', wonContract: '', wonContractUploaded: 'Signed contract.pdf', milestones: [{ name: 'Deposit', pct: 50 }, { name: 'Completion', pct: 50 }], projectType: 'Whole-home renovation' }
      const r = await call(LA, 'moveStage', `/leads/${leadId}`, [{ leadId, fromStage: 'Quote Sent', toStage: 'Won', payload, tasks: [] }])
      const q = sql(`select status || '|' || coalesce(signed_at, '') || '|' || coalesce(signed_amount_minor, '') from quotes where id = '${quoteId}'`).split('|')
      const stage = sql(`select stage from leads where id = '${leadId}'`)
      ok(stage === 'Won' && q[0] === 'Signed' && !!q[1], 'the quote the Quote Sent step sent reads Signed on the record, signed_at stamped', `${stage} ${q.join('|')} ${r.value.slice(0, 160)}`)
      ok(Number(q[2]) > 0, 'its amount is frozen as signed (the quote’s own path ran)', q.join('|'))
      const c = await ctx({ viewport: { width: 1440, height: 1024 } }); const p = await c.newPage()
      await go(p, `/leads/${leadId}`); const t = await p.locator('body').innerText()
      await p.screenshot({ path: `${SHOTS}/4-won-signed-overview.png` })
      ok(/Signed/.test(t), 'the Overview’s quote card says Signed from the record')
      await go(p, `/leads/${leadId}/activity`); const at = await p.locator('body').innerText()
      ok(/signed/i.test(at), 'Activity shows the signing', at.slice(0, 120).replace(/\n/g, ' '))
      await c.close()
      restore()
      ok(sql(`select status from quotes where id = '${quoteId}'`) === 'Sent to Client' && sql(`select stage from leads where id = '${leadId}'`) === 'Quote Sent', 'the database is put back as found')
    }
    try { fs.unlinkSync(bk) } catch {}

    // ── 5 · Qanvast Ops: Studios is the operator's
    console.log(`5 · Qanvast Ops › Studios (${SALES ? 'presenter build' : 'ordinary build'})`)
    {
      const c = await ctx({ viewport: { width: 1440, height: 1024 } }); const p = await c.newPage()
      await go(p, '/qanvast-ops')
      const tabs = (await p.locator('[role="tab"]').allInnerTexts()).map((x) => x.trim())
      if (SALES) {
        ok(['Leads', 'Lead credits', 'Reviews', 'Hangouts'].every((t) => tabs.includes(t)) && !tabs.includes('Studios'), 'a studio’s Owner sees Leads · Lead credits · Reviews · Hangouts, no Studios', tabs.join(' · '))
        await go(p, '/qanvast-ops/studios')
        ok(await p.getByTestId('access-gate').isVisible().catch(() => false), 'the Studios address meets the house gate')
        await p.screenshot({ path: `${SHOTS}/5-studios-gate.png` })
      } else {
        ok(['Leads', 'Studios', 'Lead credits', 'Reviews', 'Hangouts'].every((t) => tabs.includes(t)), 'the ordinary build keeps all five tabs', tabs.join(' · '))
        await go(p, '/qanvast-ops/studios')
        ok(!(await p.getByTestId('access-gate').isVisible().catch(() => false)) && /Studios/.test(await p.locator('main').innerText()), 'the Studios console opens for the operator’s stand-in')
      }
      await c.close()
    }

    // ── 6 · Hangouts reads
    console.log('6 · Qanvast Ops › Hangouts')
    for (const [studio, cookie] of [['demo', null], ['urban-home', 'urban-home']]) for (const [vn, vp, mob] of [['1440', { width: 1440, height: 1024 }, false], ['390', { width: 390, height: 844 }, true]]) {
      const c = await ctx({ viewport: vp, isMobile: mob, hasTouch: mob }); if (cookie) await c.addCookies([{ name: 'om_open_studio', value: cookie, url: BASE }])
      const p = await c.newPage(); await go(p, '/qanvast-ops/hangouts'); await p.waitForTimeout(600)
      const t = await p.locator('main').innerText()
      ok(/Hangouts/.test(t) && /Qanvast Hangout/.test(t), `${studio} ${vn}: Hangouts has its tab and its events`, t.slice(0, 100).replace(/\n/g, ' '))
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${studio} ${vn}: nothing runs sideways`)
      if (vn === '390') await p.screenshot({ path: `${SHOTS}/6-hangouts-${studio}-390.png` })
      await c.close()
    }
    { const c = await ctx({ viewport: { width: 1440, height: 1024 } }); const p = await c.newPage(); const r = await p.goto(BASE + '/hangouts'); ok(r.status() === 404, '/hangouts is no route (the page is Qanvast Ops › Hangouts)') ; await c.close() }
  } finally {
    putKnobs(knobsWas)
    await browser.close()
  }
  ok(errs.length === 0, 'no page errors', errs.slice(0, 2).join(' · '))
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); try { putKnobs(knobsWas) } catch {} process.exit(2) })
