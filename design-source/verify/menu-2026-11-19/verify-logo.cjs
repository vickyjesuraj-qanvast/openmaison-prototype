const { chromium } = require('playwright'); const { execSync } = require('child_process')
const DB = process.env.SCRATCH_DB || process.env.DB; const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" ${DB} "${q}"`).toString().trim()
const asMember = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end;`)
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗', m) } }
;(async () => {
  const b = await chromium.launch()
  const c = await b.newContext({ viewport: { width: 1440, height: 1024 } })
  await c.addInitScript(() => { try { localStorage.setItem('om.rail.expanded', '1'); localStorage.setItem('om.kb.tipsSeen', '1') } catch {} })
  const p = await c.newPage()
  /* (the studio switch 2026-11-24, a deliberate change) the demo is on OpenMaison's menu (R203) — the Dashboard is every role's front door there
     (REG-6114); Germaine landed on Leads under the Leads-first menu, which is Urban Home Design's now */
  for (const [id, home] of [['dane', '/dashboard'], ['germaine', '/dashboard']]) {
    asMember(id)
    await p.goto('http://localhost:3011/settings', { waitUntil: 'networkidle' }); await p.waitForTimeout(1200)
    await p.getByTestId('rail-logo').click(); await p.waitForTimeout(1800)
    ok(new URL(p.url()).pathname === home, `${id}: the rail's logo opens ${home} (${new URL(p.url()).pathname})`)
  }
  sql(`insert into settings(key,value,updated_at) values('menu','{\\"homes\\":{\\"Designer\\":\\"projects\\"}}',strftime('%s','now')) on conflict(key) do update set value=excluded.value;`)
  await p.goto('http://localhost:3011/settings', { waitUntil: 'networkidle' }); await p.waitForTimeout(1200)
  console.log('   href:', await p.getByTestId('rail-logo').getAttribute('href'), '· html:', (await (await fetch('http://localhost:3011/settings')).text()).match(/data-testid="rail-logo" href="([^"]*)"/)?.[1])
  await p.getByTestId('rail-logo').click(); await p.waitForTimeout(1800)
  ok(new URL(p.url()).pathname === '/projects', `germaine: with Projects as Designers' home page, the logo follows (${new URL(p.url()).pathname})`)
  sql(`delete from settings where key='menu';`); asMember('dane')
  const ph = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const q = await ph.newPage(); await q.goto('http://localhost:3011/settings', { waitUntil: 'networkidle' }); await q.waitForTimeout(1200)
  await q.getByTestId('phone-logo').tap(); await q.waitForTimeout(1800)
  ok(new URL(q.url()).pathname === '/dashboard', `phone: the bar's logo opens the home page (${new URL(q.url()).pathname})`)
  console.log(`${pass} passed, ${fail} failed`); await b.close()
})()
