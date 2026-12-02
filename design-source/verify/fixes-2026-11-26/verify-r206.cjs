// (round 13's follow-up 2026-11-26 — R206, REG-6697…6699) Args: <port> <scratch.db> <shots>. The demo's moments on the studio's clock: the base was
// seeded on an Indian machine; round 13 prints every time on Singapore's clock, so R206 moved each moment 2½ hours earlier and the base was retaken.
// Asserted as rules over the restored base:
//   1 · the marker is on record, and a date with no time still sits on this machine's midnight (the house's date-only rule, lib/format.ts hasTime)
//   2 · the demo's day reads as seeded: Your day's site visit at 10:00 AM, before the Hangout at 11:00 AM; a lead's logged call at 10:00 AM
//   3 · Reports › Leads › Response time's second figure reads as before round 13 (31 hours), and its ghost draws the same caption
//   4 · on a phone the Dashboard's ghost draws Your day as tall as the page (its sample rows are the page's order again)
// Reads only; writes nothing.
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const path = require('path'), fs = require('fs')
const [PORT = '4085', DB = process.env.DB, OUT = process.env.OUT || '/tmp'] = process.argv.slice(2)
const BASE = `http://localhost:${PORT}`
fs.mkdirSync(OUT, { recursive: true })
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: q }).toString().trim()
let pass = 0, fail = 0
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗', m, d === undefined ? '' : `— ${typeof d === 'string' ? d : JSON.stringify(d)}`) } }
const settle = (p, ms = 900) => p.waitForTimeout(ms)
async function go(p, url, ms = 1600) {
  await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {})
  await settle(p, ms)
  for (const t of ['Got it', 'Not now']) { const l = p.getByRole('button', { name: t, exact: true }); if (await l.count().catch(() => 0)) await l.first().click({ timeout: 800 }).catch(() => {}) }
}
const machineMidnight = (v) => { const d = new Date(v > 1e12 ? v : v * 1000); return d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0 }

;(async () => {
  console.log('1 · the record')
  ok(sql(`select value from settings where key = 'demo_clock';`) === '"singapore"', 'the demo carries R206’s marker')
  /* the demo's days with no time: an expense's day and a Hangout shift's day — every one still on this machine's midnight (R206 left them) */
  const dateOnly = sql(`select spent_on from expenses where spent_on is not null union all select day_at from hangout_shifts where day_at is not null;`).split('\n').filter(Boolean).map(Number)
  const midnights = dateOnly.filter(machineMidnight)
  ok(dateOnly.length > 0 && midnights.length === dateOnly.length, `dates with no time still sit on this machine’s midnight (${midnights.length} of ${dateOnly.length} expense and shift days)`)

  let avgWords = ''   // the page's own "n hours on average" (read below)
  const b = await chromium.launch()
  const errs = []
  try {
    console.log('2 · the demo’s day as seeded')
    {
      const c = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)))
      await go(p, '/dashboard', 2200)
      const rows = await p.locator('[data-card="day"] [data-testid="day-row"]').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()))
      const visit = rows.findIndex((r) => /Site visit · Benjamin Han/.test(r)), hang = rows.findIndex((r) => /Qanvast Hangout/.test(r))
      ok(visit >= 0 && /^10:00 AM\b/.test(rows[visit]), `the site visit reads 10:00 AM (“${rows[visit]?.slice(0, 40)}”)`)
      ok(hang >= 0 && /^11:00 AM\b/.test(rows[hang]) && visit < hang, 'the Hangout at 11:00 AM comes after it', rows.map((r) => r.slice(0, 30)))
      await p.screenshot({ path: path.join(OUT, 'r206-dashboard-1440.png') })
      const lead = sql(`select id from leads where name = 'Olivia Martinez' and deleted_at is null limit 1;`)
      await go(p, `/leads/${lead}/notes`, 1800)
      const times = ((await p.locator('main').innerText()).match(/\d{1,2}:\d{2} [AP]M/g) ?? [])
      ok(times.includes('10:00 AM') && !times.includes('12:30 PM'), `a lead’s logged calls read as seeded (${times.slice(0, 4).join(' · ')})`)
      await p.screenshot({ path: path.join(OUT, 'r206-notes-1440.png') })
      console.log('3 · Response time')
      await go(p, '/company/reports/leads?report=response', 2200)
      const tiles = ((await p.locator('main').innerText()).match(/Usually[^\n]*/g) ?? [])
      ok(/^Usually · \d+ hours? on average/.test(tiles[1] ?? ''), `the second figure: “${tiles[1]}”`)   // (the sales demo 2026-12-01, a deliberate change) the demo's leads were re-dated (repair R208), so the average is its own number — the rule is the unit: hours, on the studio's clock, not the machine's
      avgWords = ((tiles[1] ?? '').match(/\d+ (?:min|hours?|days?) on average/) ?? [''])[0]
      await p.screenshot({ path: path.join(OUT, 'r206-response-1440.png') })
      await c.close()
    }
    {
      const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
      await c.addInitScript(() => { const g = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : g(t)) })
      const p = await c.newPage(); await p.goto(BASE + '/company/reports/leads?report=response', { waitUntil: 'load' }); await settle(p, 2200)
      const ghost = await p.evaluate(() => { const r = [...document.querySelectorAll('[class*="page-reveal-module__"]')].find((e) => [...e.classList].some((c) => /__reveal$/.test(c))); const g = r && [...r.children].find((e) => [...e.classList].some((c) => /__ghost$/.test(c))); return g ? g.textContent : null })
      /* (the sales demo 2026-12-02, a deliberate change) the caption is the page's own — the demo's leads were re-dated (R208), so its average is no longer 31 hours; the rule is that the ghost draws what the page draws */
      ok(!ghost || (avgWords !== '' && ghost.includes(avgWords)), `the ghost draws the same caption (${avgWords})`, ghost ? ghost.slice(0, 120) : 'no held ghost')
      await c.close()
    }
    console.log('4 · the phone’s ghost of Your day')
    {
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
      const p0 = await c.newPage(); await go(p0, '/dashboard', 1400); await p0.goto(BASE + '/tasks', { waitUntil: 'networkidle' }); await settle(p0, 500)
      await c.addInitScript(() => { const g = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : g(t)) })
      const p = await c.newPage(); await p.goto(BASE + '/dashboard', { waitUntil: 'load' }); await settle(p, 2200)
      const m = await p.evaluate(() => {
        const reveal = [...document.querySelectorAll('[class*="page-reveal-module__"]')].find((e) => [...e.classList].some((c) => /__reveal$/.test(c)))
        const ghost = reveal && [...reveal.children].find((e) => [...e.classList].some((c) => /__ghost$/.test(c)))
        const page = reveal && reveal.querySelector(':scope > [data-ready] [data-testid="dashboard"]')
        const h = (root) => { const d = root && root.querySelector('[data-slot="day"]'); return d ? Math.round(d.getBoundingClientRect().height) : null }
        return { g: h(ghost), p: h(page) }
      })
      ok(m.g !== null && m.p !== null && Math.abs(m.g - m.p) <= 6, `Your day: the ghost ${m.g} tall, the page ${m.p}`, m)
      await p.screenshot({ path: path.join(OUT, 'r206-ghost-390.png') })
      await c.close()
    }
    ok(errs.length === 0, 'no page errors', errs)
  } finally {
    await b.close()
  }
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
