// Round 15 (2026-11-27) — lane A, the Projects calls: round 14's open calls 8 · 10 · 11 · 12 · 14 · 15, built as recommended (Vicky: "go ahead
// with as you recommend"). As Dane (Owner), read-only — nothing is saved (the one sheet it opens is cancelled):
//  8  A phone (390) and a tablet held upright (768 touch): Mark done stands exactly on the rows the desk ticks (1440) — a running milestone (in
//     progress / blocked) while the project runs; a milestone not started keeps its › and no verb, and its panel's Status → Done still opens the
//     Mark done sheet; on hold no row offers it (Aisha)
// 10  Aisha (on hold), her Overview at 1440: Progress keeps its row "On hold since …" and drops its note; the hold's reason is said twice on the
//     page — the brief and the Needs row (Resume · Change) — not three times
// 11  Demo Studio (OpenMaison's standard page): on the Overview tab the title's client name is plain words — no door, no underline, no press — and
//     the ⋮ holds Client details, its popup under the ⋮ and clear of the rail; Payments (another tab) keeps the door; Urban Home Design (Schedule
//     first) keeps the door on its Schedule; a phone's ⋮ sheet keeps Client details
// 12  Ben's Overview with a mouse at 1280 and 1100: the glance stack (Progress · Payments · Recent activity) under the act stack — one card column
//     beside the info column — and no Needs title wraps past one line; at 1440 and 1366 the two columns stand side by side; the loader's ghost
//     lays out the same at 1280; the lead's Overview at 1280 keeps its two columns
// 14  A range across a year says its year once — "31 Dec – 3 Jan 2027", never "31 Dec 2026 – 3 Jan 2027": Ben's Handover and Aisha's Carpentry
//     bars (their labels), and no bar, tooltip or client preview says "<year> –"
// 15  A phone (390): the schedule's Details only when it adds to the folded line — none on Ben's (Demo Studio: the headline is the line again); it
//     stands and adds on Ryan's (the days changes add), Aisha's (the hold's reason) and Urban Home Design's (the progress line); the loader draws
//     Details as the page last did
// Fails on the base (b7a7d92b) for each of the above. Leaves the DB as found.
// Usage: NODE_PATH=<worktree>/node_modules node verify-c15a.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-c15a.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : process.env.BASE || `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q, db = DB) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q, db) => sql(q, db).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => ((await loc.first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim()

const PROJECT = (n) => one(`select id from projects where number = '${n}'`)
const RYAN = PROJECT('P-2026-001'), BEN = PROJECT('P-2026-002'), AISHA = PROJECT('P-2026-003')
const LEAD = '1f12cbd1-b09b-47f4-89e4-454a1a5e333b'   // Kevin Ng — a lead's own Overview (its mocked grid)
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }
const you0 = one(`select id from members where is_you = 1`)
const DANE = one(`select id from members where name like 'Dane%' limit 1`)
const setYou = (id) => sql(`update members set is_you = (id = '${id}')`)
const running = (id) => sql(`select id from project_milestones where project_id = '${id}' and deleted_at is null and status in ('in_progress', 'blocked') order by position`).split('\n').filter(Boolean)
const HOLD_REASON = one(`select on_hold_reason from projects where id = '${AISHA}'`).replace(/[.!?]+$/, '')
const snap = () => [DB, `${DB}.studios/urban-home.db`].filter((f) => fs.existsSync(f)).map((f) => sql(`select (select count(*) || ':' || coalesce(sum(length(status) + coalesce(done_at, 0) + updated_at), 0) from project_milestones) || '|' || (select count(*) from lead_events) || '|' || (select count(*) from projects where on_hold_at is not null) || '|' || (select coalesce(sum(updated_at), 0) from projects)`, f)).join(' / ')
const MOUSE = (width, height = 900) => ({ viewport: { width, height }, reducedMotion: 'reduce' })
const TOUCH = (width, height) => ({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })

;(async () => {
  const before = snap()
  const browser = await chromium.launch()
  if (DANE && DANE !== you0) setYou(DANE)
  try {
    await step('8 · a phone’s and an upright tablet’s Mark done stand where the desk ticks — a running milestone; one not started keeps its ›', async () => {
      const desk = await browser.newContext(MOUSE(1440, 1024)); const d = await desk.newPage()
      const deskTicks = {}
      for (const [name, id] of [['ryan', RYAN], ['ben', BEN]]) {
        await go(d, `/projects/${id}/schedule`)
        deskTicks[name] = await d.locator('[data-testid="mark-done"]').count()
        ok(deskTicks[name] === running(id).length, `1440 ${name}: the desk ticks its ${running(id).length} running milestone(s) (${deskTicks[name]})`)
      }
      await desk.close()
      for (const [tag, o] of [['390', TOUCH(390, 844)], ['768 upright', TOUCH(768, 1024)]]) {
        const c = await browser.newContext(o); const p = await c.newPage()
        for (const [name, id] of [['ryan', RYAN], ['ben', BEN]]) {
          await go(p, `/projects/${id}/schedule`, 1600)
          const rows = await p.evaluate(() => [...document.querySelectorAll('[data-testid="phone-milestone"]')].map((r) => ({
            status: r.getAttribute('data-status'), verb: !!r.querySelector('[data-testid="phone-done"], [data-testid="phone-done-asked"]'),
            chev: !!r.querySelector('[data-kb-open] [class*="__chev"]'), name: r.querySelector('[class*="__name"]')?.textContent ?? '' })))
          const run = rows.filter((r) => r.status === 'in_progress' || r.status === 'blocked')
          const later = rows.filter((r) => r.status === 'not_started')
          ok(run.length === running(id).length && run.every((r) => r.verb), `${tag} ${name}: every running milestone offers Mark done (${run.filter((r) => r.verb).length} of ${run.length}) — the desk’s ${deskTicks[name]}`)
          ok(later.length > 0 && later.every((r) => !r.verb && r.chev), `${tag} ${name}: a milestone not started carries no Mark done and keeps its › (${later.filter((r) => r.verb).length} verbs on ${later.length} rows)`, JSON.stringify(later.filter((r) => r.verb).map((r) => r.name)))
          ok(rows.filter((r) => r.verb).length === deskTicks[name], `${tag} ${name}: as many verbs as the desk’s ticks (${rows.filter((r) => r.verb).length} · ${deskTicks[name]})`)
          if (name === 'ryan' && tag === '390') await shot(p, 'c15a-08-390-ryan-rows')
        }
        if (tag === '390') {
          /* a not-started row's panel: Status → Done opens the same Mark done sheet (Cancel — nothing saved) */
          const row = p.locator('[data-testid="phone-milestone"][data-status="not_started"]').first()
          await row.locator('[data-kb-open]').tap(); await settle(p, 900)
          const panel = p.locator('[data-testid="milestone-panel"]')
          ok(await panel.isVisible(), '390: a not-started row opens its panel (its ›)')
          const done = panel.getByRole('radio', { name: 'Done', exact: true }).or(panel.getByRole('button', { name: 'Done', exact: true })).first()
          await done.tap(); await settle(p, 900)
          ok(await p.getByTestId('done-sheet').isVisible(), '…its Status → Done opens the Mark done sheet')
          await shot(p, 'c15a-08-390-panel-done-sheet')
          await p.getByTestId('done-sheet').getByRole('button', { name: 'Cancel' }).last().tap().catch(() => p.keyboard.press('Escape')); await settle(p, 500)
          /* on hold no row offers it */
          await go(p, `/projects/${AISHA}/schedule`, 1600)
          ok(await p.locator('[data-testid="phone-milestone"]').count() > 0 && await p.locator('[data-testid="phone-done"], [data-testid="phone-done-asked"]').count() === 0, '390 aisha (on hold): no row offers Mark done')
        }
        await c.close()
      }
    })

    await step('10 · on hold, the Overview says the hold’s reason once a card — the brief and the Needs row; Progress keeps its row', async () => {
      const c = await browser.newContext(MOUSE(1440, 1024)); const p = await c.newPage()
      await go(p, `/projects/${AISHA}`)
      const row = await words(p.getByTestId('status-hold-row'))
      ok(/On hold since \d+ [A-Z][a-z]{2}/.test(row) && await p.getByTestId('status-hold-row').count() === 1, `Progress keeps its row: "${row.replace(/^pending\s*/, '')}"`)
      ok(await p.getByTestId('status-hold-reason').count() === 0, 'Progress draws no note under it (the reason, the resume day, who reads it)')
      const text = (await p.locator('main, body').first().innerText()).replace(/\s+/g, ' ')
      const n = HOLD_REASON ? text.split(HOLD_REASON).length - 1 : -1
      /* (r19 2026-12-03, a deliberate change — REG-8257) the brief names the hold without its reason ("…when {client}'s project resumes"): the reason is said once, in the Needs row */
      ok(n === 1, `the reason "${HOLD_REASON.slice(0, 40)}…" is said once — the Needs row (${n}) (r19 2026-12-03, a deliberate change)`)
      ok((await words(p.getByTestId('need-hold'))).includes(HOLD_REASON.slice(0, 20)), 'the Needs row says it, with its Resume')
      await shot(p, 'c15a-10-1440-aisha-overview')
      await c.close()
    })

    await step('11 · the standard Overview: the client’s name is words, the ⋮ holds Client details; other tabs and Schedule first keep the door', async () => {
      const c = await browser.newContext(MOUSE(1440, 1024)); const p = await c.newPage()
      await go(p, `/projects/${BEN}`)
      const h1 = p.locator('h1:visible').first()
      ok(/Benjamin Han$/.test(await words(h1)), `the title still ends with the client’s name ("${await words(h1)}")`)
      ok(await p.locator('h1 [data-testid="project-client-door"], h1 button').count() === 0, 'the name is plain words — no door, no button in the title')
      ok(await p.locator('[data-testid="project-client-door"]').count() === 0, '…nor a door on the chips’ line')
      { const bb = await h1.boundingBox(); if (bb) await p.mouse.move(bb.x + bb.width - 20, bb.y + bb.height / 2); await p.waitForTimeout(250) }   // over the name's last words
      ok(!(await h1.evaluate((e) => [...e.querySelectorAll('*')].concat(e).some((x) => getComputedStyle(x).textDecorationLine.includes('underline')))), 'no underline under the pointer')
      await p.getByRole('button', { name: 'More options' }).first().click(); await p.waitForTimeout(400)
      const item = p.getByTestId('menu-panel-client')
      ok(await item.count() === 1, 'the ⋮ holds Client details')
      await shot(p, 'c15a-11-1440-overview-kebab')
      await item.click(); await p.waitForTimeout(700)
      const pop = p.getByTestId('client-details-popup')
      ok(await pop.isVisible(), '…which opens Client details')
      const geo = await p.evaluate(() => { const e = document.querySelector('[data-testid="client-details-popup"]'); const k = [...document.querySelectorAll('button[aria-label="More options"]')][0]; const pg = document.querySelector('[data-testid="project-page"]'); if (!e || !k || !pg) return null; const r = e.getBoundingClientRect(), kr = k.getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, kb: kr.bottom, kr: kr.right, page: pg.getBoundingClientRect().left } })
      ok(geo && geo.top >= geo.kb - 1 && Math.abs(geo.right - geo.kr) <= 24 && geo.left >= geo.page, 'its popup under the ⋮, clear of the rail', JSON.stringify(geo))
      await shot(p, 'c15a-11-1440-overview-client-details')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      await go(p, `/projects/${BEN}/money`)
      ok(await p.locator('h1 [data-testid="project-client-door"]').isVisible(), 'Payments keeps the door in the title')
      await c.close()
      const u = await browser.newContext(MOUSE(1440, 1024)); await u.addCookies([UH]); const q = await u.newPage()
      await go(q, `/projects/${BEN}`)
      ok(/\/schedule$/.test(new URL(q.url()).pathname) && await q.locator('h1 [data-testid="project-client-door"]').isVisible(), 'Urban Home Design (Schedule first): its landing keeps the door', q.url())
      await u.close()
      const ph = await browser.newContext(TOUCH(390, 844)); const r = await ph.newPage()
      await go(r, `/projects/${BEN}`)
      ok(await r.locator('h1 [data-testid="project-client-door"]').count() === 0, '390: the Overview’s name is words there too')
      await r.getByRole('button', { name: 'More options' }).first().tap(); await r.waitForTimeout(500)
      ok(await r.getByTestId('menu-panel-client').count() === 1, '390: the ⋮ sheet keeps Client details')
      await ph.close()
    })

    await step('12 · the project Overview at 1025–1365: the glance stack under the act stack; 1366 up two columns; the lead keeps its grid', async () => {
      const layout = (p) => p.evaluate(() => {
        const g = document.querySelector('[data-testid="project-overview"]'); if (!g) return null
        const cols = [...g.children].map((e) => e.getBoundingClientRect())
        const titles = [...g.querySelectorAll('[data-card="needs"] [data-testid] [class*="__two"] > [class*="__name"]')].filter((e) => e.getClientRects().length)
        const lines = titles.map((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)))
        return { act: cols[0] && { l: cols[0].left, t: cols[0].top, b: cols[0].bottom, w: cols[0].width }, glance: cols[1] && { l: cols[1].left, t: cols[1].top, w: cols[1].width }, grid: g.getBoundingClientRect().width, lines }
      })
      for (const w of [1280, 1100]) {
        const c = await browser.newContext(MOUSE(w)); const p = await c.newPage()
        await go(p, `/projects/${BEN}`)
        const L = await layout(p)
        ok(L && L.glance.t >= L.act.b - 1 && Math.abs(L.glance.l - L.act.l) <= 1, `${w}: Progress · Payments · Recent activity under the act stack`, JSON.stringify(L))
        ok(L && Math.abs(L.act.w - L.grid) <= 1 && Math.abs(L.glance.w - L.grid) <= 1, `${w}: one card column, the grid’s width (${L && Math.round(L.act.w)} of ${L && Math.round(L.grid)})`)
        /* 1280: every title on its one line; 1100 (the column ~540): none past two lines — on the base they ran to three at 1280 and five at 1100 */
        ok(L && L.lines.length >= 3 && L.lines.every((n) => n <= (w >= 1280 ? 1 : 2)) && L.lines.filter((n) => n === 1).length >= L.lines.length - 1, `${w}: the Needs titles keep ${w >= 1280 ? 'one line each' : 'one line, at most two'} (${L && L.lines.join(' · ')})`)
        await shot(p, `c15a-12-${w}-overview`, { fullPage: true })
        await c.close()
      }
      for (const w of [1440, 1366]) {
        const c = await browser.newContext(MOUSE(w)); const p = await c.newPage()
        await go(p, `/projects/${BEN}`)
        const L = await layout(p)
        ok(L && Math.abs(L.glance.t - L.act.t) <= 1 && L.glance.l > L.act.l + L.act.w, `${w}: the two columns side by side`, JSON.stringify(L))
        await c.close()
      }
      /* the loader (the streamed HTML, scripts removed) lays its ghost out the same at 1280 */
      {
        const full = `${BASE}/projects/${BEN}`
        const c = await browser.newContext(MOUSE(1280)); const p = await c.newPage()
        await p.route((u) => u.href === full, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
        await p.goto(full, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(900)
        const G = await p.evaluate(() => {
          const g = document.querySelector('[aria-label="Loading project"] [class*="project-overview-module"][class*="__grid"], [aria-label="Loading project"] [class*="__grid"]:has(> [class*="__glance"])'); if (!g) return null
          const [a, b] = [...g.children].map((e) => e.getBoundingClientRect())
          return a && b ? { at: a.top, ab: a.bottom, bt: b.top, al: a.left, bl: b.left } : null
        })
        ok(G && G.bt >= G.ab - 1 && Math.abs(G.al - G.bl) <= 1, '1280: the loader’s ghost stacks the glance cards under the act cards too', JSON.stringify(G))
        await shot(p, 'c15a-12-1280-loader', { fullPage: true })
        await c.close()
      }
      {
        const c = await browser.newContext(MOUSE(1280)); const p = await c.newPage()
        await go(p, `/leads/${LEAD}`)
        const L = await p.evaluate(() => { const g = [...document.querySelectorAll('[class*="__grid"]')].find((e) => e.querySelector('[data-card]')); if (!g) return null; const [a, b] = [...g.children].map((e) => e.getBoundingClientRect()); return a && b ? { at: a.top, bt: b.top, al: a.left, ar: a.right, bl: b.left } : null })
        ok(L && Math.abs(L.at - L.bt) <= 1 && L.bl > L.ar, '1280: the lead’s Overview keeps its two columns side by side (its mocked grid)', JSON.stringify(L))
        await c.close()
      }
    })

    await step('14 · a range across a year says its year once', async () => {
      const c = await browser.newContext(MOUSE(1440, 1024)); const p = await c.newPage()
      const YEAR_DASH = /\b20\d\d – /
      for (const [name, id, title] of [['ben', BEN, 'Handover & defect check'], ['aisha', AISHA, 'Carpentry fabrication']]) {
        await go(p, `/projects/${id}/schedule`)
        const labels = await p.locator('[data-testid="milestone-bar"]').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') || ''))
        /* (round 15's closing run 2026-11-28, a deliberate change) the demo's days move with the restore day (lib/db/demo-day.ts): on 27 Nov Ben's
           handover ran 31 Dec – 3 Jan, on 28 Nov 1 – 4 Jan — so the probe reads whichever bar crosses the year today (its own title first) and asserts
           the rule on it; a day with no crossing bar on the page asserts only "no <year> –" below */
        const crossing = labels.filter((l) => /\b\d{1,2} Dec – \d{1,2} Jan\b/.test(l))
        const it = labels.find((l) => l.startsWith(title) && crossing.includes(l)) || crossing[0] || labels.find((l) => l.startsWith(title)) || ''
        if (crossing.length) ok(/\b\d{1,2} Dec – \d{1,2} Jan 20\d\d\./.test(it), `${name}: ${it.split(',')[0]} reads "${(it.match(/\d{1,2} Dec – \d{1,2} Jan 20\d\d/) || [it.slice(0, 70)])[0]}" — the end’s year closes it`)
        else console.log(`  · ${name}: no bar crosses the year on today's demo days — the "no <year> –" checks stand alone`)
        ok(labels.length > 0 && !labels.some((l) => YEAR_DASH.test(l)), `${name}: no bar says "<year> –"`, labels.filter((l) => YEAR_DASH.test(l)).join(' | '))
        /* the bar's tooltip, and What {client} sees (the share preview the portal's rows match) */
        if (labels.indexOf(it) >= 0) { await p.locator('[data-testid="milestone-bar"]').nth(labels.indexOf(it)).scrollIntoViewIfNeeded().catch(() => {}); await p.locator('[data-testid="milestone-bar"]').nth(labels.indexOf(it)).hover({ force: true }).catch(() => {}) }
        await p.waitForTimeout(600)
        const tip = await words(p.locator('[role="tooltip"]'))
        await shot(p, `c15a-14-1440-${name}-tip`)
        ok(!YEAR_DASH.test(tip), `${name}: its tooltip says it once ("${tip.slice(0, 60)}")`)
        await p.getByTestId('client-sees').first().click(); await p.waitForTimeout(800)
        const pane = (await p.locator('body').innerText()).replace(/\s+/g, ' ')
        ok(!YEAR_DASH.test(pane), `${name}: nothing on the page — the client preview open — says "<year> –"`, (pane.match(/.{30}\b20\d\d – .{20}/) || [''])[0])
        if (name === 'ben') await shot(p, 'c15a-14-1440-ben-sees')
        await p.keyboard.press('Escape').catch(() => {})
      }
      await c.close()
    })

    await step('15 · a phone’s Details only when it adds to the folded line', async () => {
      for (const uh of [false, true]) {
        const c = await browser.newContext(TOUCH(390, 844)); if (uh) await c.addCookies([UH]); const p = await c.newPage()
        for (const [name, id] of [['ben', BEN], ['ryan', RYAN], ['aisha', AISHA]]) {
          await go(p, `/projects/${id}/schedule`, 1600)
          const facts = await words(p.getByTestId('schedule-facts'))
          const has = await p.getByTestId('schedule-details').count()
          const tag = `${uh ? 'uh' : 'demo'} ${name}`
          if (!uh && name === 'ben') {
            ok(facts && has === 0, `${tag}: no Details — its headline is the folded line again ("${facts}")`)
            await shot(p, 'c15a-15-390-demo-ben-facts')
            continue
          }
          ok(has === 1, `${tag}: Details stands`)
          if (!has) continue
          await p.getByTestId('schedule-details').tap(); await p.waitForTimeout(400)
          const body = p.getByTestId('schedule-details-body')
          const adds = (await body.locator('[data-testid="schedule-progress"], [data-testid="vo-days"]').count()) > 0 || (await body.locator('[class*="__headlineMore"]').count()) > 0
          ok(adds, `${tag}: …and adds to the line — ${uh ? 'the progress line' : name === 'ryan' ? 'the days changes add' : 'the hold’s reason'} ("${(await words(body)).slice(0, 90)}")`)
          if (uh && name === 'ben') await shot(p, 'c15a-15-390-uh-ben-details')
        }
        await c.close()
      }
      /* the ghost draws Details as the page last did: after Ben's page (no Details) the held reveal's facts row has no Details slot */
      {
        const c = await browser.newContext(TOUCH(390, 844)); const p = await c.newPage()
        await go(p, `/projects/${BEN}/schedule`, 1600)
        ok(await p.evaluate(() => localStorage.getItem('om.shape.schedule.details')) === '0', 'the page remembers its Details for the ghost (om.shape.schedule.details = 0 on Ben’s)')
        await c.close()
        const h = await browser.newContext(TOUCH(390, 844))
        await h.addInitScript(() => { try { localStorage.setItem('om.shape.schedule.details', '0') } catch {} ; const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) })
        const q = await h.newPage(); await q.goto(`${BASE}/projects/${BEN}/schedule`, { waitUntil: 'load' }).catch(() => {}); await q.waitForTimeout(1600)
        const g = await q.evaluate(() => { const r = document.querySelector('[aria-label="Loading project"] [class*="__factsRow"]'); return r ? r.children.length : -1 })
        ok(g === 1, `the held reveal’s ghost: the facts line with no Details slot (${g} pieces in its row)`)
        await shot(q, 'c15a-15-390-ghost')
        await h.close()
      }
    })
  } finally {
    if (DANE && DANE !== you0 && you0) setYou(you0)
    await browser.close()
    const after = snap()
    ok(after === before, 'the DB as found', `${before} → ${after}`)
    console.log(`\n${pass}/${pass + fail} passed`)
    process.exit(fail ? 1 : 0)
  }
})()
