// Vicky's pending calls, 25 Nov (round 12, lane C — "answered everything check do it accordingly"): eight calls on projects.
//  OD-3  the Schedule row's line clamps at two lines again, the milestone column 380 (was 360) — "overdue" whole on Ryan's two overdue rows, 1440 · 1280
//  OD-2  the finance reports' ageing words read "Days overdue" (the table's title and its column; the Dashboard tile's breakdown)
//  R10-12 a milestone not started wears an outlined clock (`schedule`), never the to-do's empty ring — the Schedule's rows (desk · 390), Projects ›
//        Timeline, the client portal's schedule; a state, never a button
//  STD-5 Activity follows the project's reach on both pages: a Designer whose Files & notes tab is off still opens it (the ⋮'s row, /activity, the
//        server's read); Settings › Menu's Files & notes row no longer says it governs Activity
//  STD-6 a money row held upright (768 touch): its amount on the title's line, not centred beside the verb
//  STD-8 round 9's Notes & logs popup is gone (`NotesPopup`, `readProjectNotes`) — the project's Notes & logs view and a lead's Notes tab still work
//  R9-12 Ask for a review on a completed project records the ask: "Asked for a review · {day}" on the standard Overview's brief and Schedule first's
//        line, its Activity line, the button there to ask again ("Asked on {day} — this asks again.")
//  R9-17 a project being set up with no schedule: Create schedule is the page's one filled button (the header's step stays stepped back) — both pages
// Run against `next start` on a scratch DB (with its `<db>.studios/urban-home.db`) — never local.db. What it writes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-pc12-c.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-pc12-c.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const REPO = path.join(__dirname, '..', '..', '..')
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, full = false) => page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full }).catch(() => {})
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }

const RYAN = one(`select id from projects where number = 'P-2026-001'`)
const BEN = one(`select id from projects where number = 'P-2026-002'`)
const MARCUS = one(`select id from projects where number = 'P-2026-004'`)
const SHALINI = one(`select id from projects where number = 'P-2025-001'`)
const BEN_LEAD = one(`select lead_id from projects where id = '${BEN}'`)
const T0 = Math.floor(Date.now() / 1000)
const you0 = one(`select id from members where is_you = 1`) || 'dane'
const menu0 = one(`select value from settings where key = 'menu'`)
const as = (m) => sql(`update members set is_you = (id = '${m}')`)
/* (the sales demo 2026-12-01, a deliberate change) the new base's Ryan has no milestone past its last day (the demo's schedule runs ahead of today on purpose). The rule (the Schedule row's line clamps at
   two and "overdue" shows whole) reads two overdue rows, so the probe moves two of his unfinished milestones' last days a few days back in its own copy of each
   studio's database and puts them back in `finally`. */
const lateKeep = []
for (const file of [DB, `${DB}.studios/urban-home.db`]) {
  try {
    const rows = execSync(`sqlite3 -cmd ".timeout 30000" "${file}" "select id || '|' || start_date || '|' || end_date from project_milestones where project_id = '${RYAN}' and deleted_at is null and status <> 'done' order by end_date limit 2"`).toString().trim().split('\n').filter(Boolean)
    rows.forEach((r, i) => {
      const [id, st, en] = r.split('|'); lateKeep.push({ file, id, st, en })
      execSync(`sqlite3 -cmd ".timeout 30000" "${file}" "update project_milestones set end_date = strftime('%s','now') - ${3 + 2 * i} * 86400, start_date = min(start_date, strftime('%s','now') - ${12 + 2 * i} * 86400) where id = '${id}'"`)
    })
  } catch { /* a studio with no copy */ }
}
const putMenu = () => { if (menu0) sql(`update settings set value = '${menu0.replace(/'/g, "''")}' where key = 'menu'`); else sql(`delete from settings where key = 'menu'`) }
const link0 = one(`select coalesce(opened_at,'null') || '|' || coalesce(last_opened_at,'null') from homeowner_lead_links where lead_id = '${BEN_LEAD}' limit 1`)
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }
const STUB = `(() => { window.__wa = []; const o = window.open.bind(window); window.open = (u, ...a) => { if (String(u).startsWith('https://wa.me')) { window.__wa.push(String(u)); return null } return o(u, ...a) } })()`
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const ctx = async (o = {}) => {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...o })
    if (o.uh) await c.addCookies([UH])
    await c.addInitScript(STUB)
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return p
  }
  /* the Schedule's rows whose line says "overdue": the clamp, and the word's own box inside the line's */
  const overdueLines = (p) => p.$$eval('[data-testid="project-schedule"] [class*="line"]', (els) => els.filter((e) => /overdue/.test(e.textContent || '') && getComputedStyle(e).webkitLineClamp !== 'none').map((e) => {
    const r = e.getBoundingClientRect()
    const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let whole = false
    for (let n = walker.nextNode(); n; n = walker.nextNode()) { const i = n.textContent.indexOf('overdue'); if (i >= 0) { const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 7); const rr = rg.getBoundingClientRect(); whole = rr.height > 0 && rr.bottom <= r.bottom + 0.5 && rr.right <= r.right + 0.5; break } }
    return { clamp: getComputedStyle(e).webkitLineClamp, whole, text: e.textContent.trim().slice(0, 70) }
  }))
  /* a milestone's state glyphs, by status, and whether any is pressable */
  const glyphs = (p, scope) => p.$$eval(`${scope} [data-s]`, (els) => els.filter((e) => /glyph/.test(e.className)).map((e) => ({ s: e.getAttribute('data-s'), late: e.hasAttribute('data-late'), icon: (e.querySelector('[class*="ms"], .msr, .mso')?.textContent ?? e.textContent).trim().split(/\s/)[0], pressable: !!e.closest('button, a') && !e.closest('[data-testid="project-schedule"] [class*="nameBtn"]') })))

  try {
    as('dane')

    await step('OD-3 · the Schedule row: two lines, the milestone column 380, "overdue" whole (Ryan, both studios, 1440 · 1280)', async () => {
      for (const [w, uh] of [[1440, false], [1280, false], [1440, true], [1280, true]]) {
        const p = await ctx({ viewport: { width: w, height: 1024 }, uh })
        await go(p, `/projects/${RYAN}/schedule`)
        const head = await p.$eval('[data-testid="project-schedule"] [class*="nameHead"]', (e) => Math.round(e.getBoundingClientRect().width)).catch(() => 0)
        ok(head === 380, `${uh ? 'uh' : 'demo'} ${w}: the milestone column is 380`, head)
        const lines = await overdueLines(p)
        ok(lines.length >= 2 && lines.every((l) => l.clamp === '2'), `${uh ? 'uh' : 'demo'} ${w}: the rows' lines clamp at two (${lines.length} overdue rows)`, JSON.stringify(lines.map((l) => l.clamp)))
        ok(lines.length >= 2 && lines.every((l) => l.whole), `${uh ? 'uh' : 'demo'} ${w}: "overdue" shows whole on each`, JSON.stringify(lines))
        if (w === 1440) { await p.locator('[data-testid="project-schedule"] [class*="nameHead"]').scrollIntoViewIfNeeded().catch(() => {}); await shot(p, `pc12c-od3-ryan-${uh ? 'uh' : 'demo'}-${w}`) }
        await p.context().close()
      }
    })

    await step('OD-2 · Reports › Finance and the Dashboard: "Days overdue"', async () => {
      const p = await ctx()
      for (const r of ['ar', 'ap']) {
        await go(p, `/company/reports/finance?report=${r}`, 1800)
        const words = await p.locator('main').innerText()
        ok(/Days overdue/.test(words) && !/By how overdue|Overdue by/.test(words), `${r}: the ageing table's title and column read "Days overdue"`, words.match(/(By how overdue|Overdue by)/)?.[0])
        if (r === 'ar') await shot(p, 'pc12c-od2-reports-ar', true)
      }
      await go(p, '/dashboard', 2500)
      const tile = p.locator('[data-testid="figure-owed"]')
      if (await tile.count()) {
        await tile.hover(); await p.waitForTimeout(1200)
        const t = await p.locator('[data-testid="breakdown-owed"]').innerText().catch(() => '')
        ok(/^Days overdue/.test(t.trim()), 'the Dashboard’s To collect breakdown is titled "Days overdue"', t.split('\n')[0])
      } else ok(true, '(the Dashboard shows no To collect tile for this viewer)')
      await p.context().close()
    })

    await step('R10-12 · a milestone not started: an outlined clock, never the ring — desk, 390, Timeline, portal', async () => {
      const p = await ctx()
      await go(p, `/projects/${BEN}/schedule`)
      let g = await glyphs(p, '[data-testid="project-schedule"]')
      const ns = g.filter((x) => x.s === 'not_started' && !x.late)
      ok(ns.length > 0 && ns.every((x) => x.icon === 'schedule'), `desk: ${ns.length} not-started milestones wear the clock`, JSON.stringify(ns.map((x) => x.icon)))
      ok(!g.some((x) => x.icon === 'radio_button_unchecked'), 'desk: no milestone wears the empty ring', JSON.stringify(g.map((x) => x.icon)))
      ok(!ns.some((x) => x.pressable), 'desk: the clock is a state — no button of its own')
      await shot(p, 'pc12c-r1012-schedule-1440')
      await p.context().close()
      const m = await ctx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      /* Projects › Timeline draws its milestones' glyphs where it reads as rows (a phone, a tablet held upright) — the desk draws bars */
      await go(m, '/projects?view=timeline', 2000)
      g = await glyphs(m, 'main')
      const tns = g.filter((x) => x.s === 'not_started' && !x.late)
      ok(tns.length > 0 && tns.every((x) => x.icon === 'schedule') && !g.some((x) => x.icon === 'radio_button_unchecked'), `Projects › Timeline (390): the clock on ${tns.length} not-started milestones`, JSON.stringify(g.map((x) => x.icon).slice(0, 12)))
      await shot(m, 'pc12c-r1012-timeline-390', true)
      await go(m, `/projects/${BEN}/schedule`)
      g = await glyphs(m, '[data-testid="project-schedule"]')
      const mns = g.filter((x) => x.s === 'not_started' && !x.late)
      ok(mns.length > 0 && mns.every((x) => x.icon === 'schedule') && !g.some((x) => x.icon === 'radio_button_unchecked'), `390: the phone's rows wear the clock (${mns.length})`, JSON.stringify(g.map((x) => x.icon)))
      ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), '390: no sideways scroll')
      await shot(m, 'pc12c-r1012-schedule-390', true)
      /* the client's portal (Benjamin): a stage not started yet wears the clock in its dot, no ring round it */
      await go(m, '/my/demo-studio/login')
      await m.locator('input[type="tel"]').fill('97731968')
      await m.getByRole('button', { name: 'Send me a code' }).click(); await m.waitForTimeout(1000)
      await m.locator('[data-testid="portal-digit"]').first().fill('482913'); await m.getByRole('button', { name: 'Open my project' }).click()
      await m.waitForURL((u) => !/\/login/.test(String(u)), { timeout: 10000 }).catch(() => {}); await settle(m, 1400)
      await go(m, '/my/demo-studio/schedule', 1800)
      const dots = await m.$$eval('[data-testid="portal-stage"][data-tone="next"] [class*="dot"]', (els) => els.map((e) => ({ icon: e.textContent.trim(), ring: getComputedStyle(e).boxShadow })))
      ok(dots.length > 0 && dots.every((d) => d.icon === 'schedule' && d.ring === 'none'), `portal: ${dots.length} stages not started wear the clock, no ring`, JSON.stringify(dots.slice(0, 3)))
      await shot(m, 'pc12c-r1012-portal-390', true)
      await m.context().close()
    })

    await step('STD-5 · Activity follows the project’s reach on the standard page — a Designer with Files & notes off', async () => {
      sql(`insert or replace into settings (key, value, updated_at) values ('menu', '${JSON.stringify({ tabs: { project: { files: { Designer: false } }, lead: {} } }).replace(/'/g, "''")}', ${T0})`)
      as('germaine')
      const p = await ctx()
      await go(p, `/projects/${BEN}`)
      const strip = await p.$$eval('[aria-label="Project sections"] [role="tab"]', (els) => els.map((e) => e.textContent.trim()))
      ok(!strip.some((t) => /^Files/.test(t)), 'the Designer has no Files & notes tab (the studio’s tick)', JSON.stringify(strip))
      await p.getByRole('button', { name: 'More options' }).first().click(); await p.waitForTimeout(600)
      ok(await p.locator('[data-testid="menu-panel-activity"]').count() === 1, 'the ⋮ keeps its Activity row')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      await go(p, `/projects/${BEN}/activity`, 2000)
      ok(!new URL(p.url()).searchParams.get('closed'), '/activity is not a closed tab for the Designer (no ?closed=)', p.url())
      const pop = p.locator('[data-testid="activity-popup"]')
      ok(await until(() => pop.isVisible(), (v) => v), 'the Activity popup opens')
      const feed = await until(() => pop.innerText().catch(() => ''), (t) => !/Loading the activity/.test(t))
      ok(!/Couldn’t/.test(feed) && feed.split('\n').length > 4, 'the server reads its feed for the Designer (no refusal)', feed.slice(0, 120))
      await shot(p, 'pc12c-std5-designer-activity')
      await p.context().close()
      as('dane'); putMenu()
      const s = await ctx()
      await go(s, '/settings?section=menu', 2000)
      const words = await s.locator('main').innerText()
      ok(!/and Activity, in the ⋮/.test(words), 'Settings › Menu: the Files & notes row no longer says it governs Activity')
      ok(/Files · Notes & logs/.test(words), '…it names its two views', words.match(/Files · Notes & logs[^\n]*/)?.[0])
      await s.context().close()
    })

    await step('STD-6 · a money row held upright: the amount on the title’s line (768 touch) — 1024 sideways unchanged', async () => {
      for (const uh of [false, true]) {
        const p = await ctx({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true, uh })
        await go(p, `/projects/${BEN}/money`, 2000)
        const rows = await p.$$eval('[data-card="needs"] [data-two][data-testid]', (rs) => rs.map((r) => { const name = r.querySelector('[class*="name"]'), meta = r.querySelector('[class*="label"] > [class*="meta"]'); if (!name || !meta || !/S\$/.test(meta.textContent)) return null
          const a = name.getBoundingClientRect(), m = meta.getBoundingClientRect(), lh = parseFloat(getComputedStyle(name).lineHeight) || 24
          return { amt: meta.textContent.trim(), onTitleLine: m.top >= a.top - 1 && m.bottom <= a.top + lh + 1 } }).filter(Boolean))
        ok(rows.length > 0 && rows.every((r) => r.onTitleLine), `${uh ? 'uh' : 'demo'}: ${rows.length} money rows carry their amount on the title’s line`, JSON.stringify(rows))
        await shot(p, `pc12c-std6-payments-${uh ? 'uh' : 'demo'}-768`)
        await p.context().close()
      }
      const o = await ctx({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      await go(o, `/projects/${BEN}`, 2000)
      const ov = await o.$$eval('[data-card="needs"] [data-two][data-testid]', (rs) => rs.map((r) => { const name = r.querySelector('[class*="name"]'), meta = r.querySelector('[class*="label"] > [class*="meta"]'); if (!name || !meta || !/S\$/.test(meta.textContent)) return null
        const a = name.getBoundingClientRect(), m = meta.getBoundingClientRect(); return m.top >= a.top - 1 && m.bottom <= a.top + 25 }).filter((x) => x !== null))
      ok(ov.every(Boolean), `the standard Overview’s Needs card the same (${ov.length} money rows)`)
      await shot(o, 'pc12c-std6-overview-demo-768')
      await o.context().close()
      const l = await ctx({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
      await go(l, `/projects/${BEN}/money`, 2000)
      const side = await l.$$eval('[data-card="needs"] [data-two][data-testid] [class*="label"] > [class*="meta"]', (ms) => ms.map((m) => getComputedStyle(m).alignSelf))
      ok(side.every((a) => a !== 'flex-start'), '1024 sideways keeps its row as it was', JSON.stringify(side))
      await l.context().close()
    })

    await step('STD-8 · the Notes & logs popup code is gone; Notes & logs still works on a project and a lead', async () => {
      const pop = fs.readFileSync(path.join(REPO, 'components/projects/record-popups.tsx'), 'utf8')
      const act = fs.readFileSync(path.join(REPO, 'app/projects/panel-actions.ts'), 'utf8')
      const notes = fs.readFileSync(path.join(REPO, 'components/leads/notes/lead-notes.tsx'), 'utf8')
      ok(!/export function NotesPopup/.test(pop) && !/export async function readProjectNotes/.test(act), 'NotesPopup and readProjectNotes are removed')
      ok(!/variant === 'popup'/.test(notes), '…and the Notes tab’s popup-only variant with them')
      const p = await ctx()
      await go(p, `/projects/${BEN}/notes`, 1800)
      ok(new URL(p.url()).pathname === `/projects/${BEN}/notes` && await p.locator('main').getByText(/Notes & logs/).first().isVisible(), 'the project’s Notes & logs view renders')
      await go(p, `/leads/${BEN_LEAD}/notes`, 1800)
      ok(await p.locator('main').isVisible(), 'a lead’s Notes tab still answers (or hands to its project)', p.url())
      await p.context().close()
    })

    await step('R9-12 · Ask for a review is recorded: "Asked for a review · {day}", its Activity line, ask again', async () => {
      as('dane')
      const before = Number(one(`select count(*) from lead_events where kind = 'project_review_asked'`))
      const p = await ctx()
      await go(p, `/projects/${SHALINI}`, 2000)
      ok(!/Asked for a review ·/.test(await p.locator('main').innerText()), 'before: the closing words say nothing of a review ask')
      await p.getByRole('button', { name: 'Ask for a review', exact: true }).first().click()
      const ans = p.locator('[data-testid="brief-answer"]')
      await until(() => ans.innerText().catch(() => ''), (t) => /without a link|Open WhatsApp/.test(t))
      /* the demo keeps no review link: the answer's row "Ask without a link" opens WhatsApp; with a link, the proposal's Open WhatsApp */
      const row = ans.locator('[data-testid="maison-row"]', { hasText: 'Ask without a link' })
      if (await row.count()) await row.first().click()
      else await ans.locator('[data-testid="maison-confirm"]').click()
      await p.waitForTimeout(1500)
      const wa = await p.evaluate(() => window.__wa)
      ok(wa.length === 1 && /^https:\/\/wa\.me\//.test(wa[0]), 'WhatsApp opens on the press', JSON.stringify(wa))
      const after = await until(() => Number(one(`select count(*) from lead_events where kind = 'project_review_asked' and project_id = '${SHALINI}'`)), (n) => n > 0)
      ok(after === before + 1, 'one project_review_asked line is recorded on the project', after)
      /* the day on the studio's clock (Singapore), as the page says it whatever zone this machine is in */
      const sg = new Date(Date.now() + (480 + new Date().getTimezoneOffset()) * 60_000)
      const today = `${DAYS[sg.getDay()]} ${sg.getDate()} ${sg.toLocaleString('en-GB', { month: 'short' })}`
      await go(p, `/projects/${SHALINI}`, 2000)
      const text = await p.locator('main').innerText()
      ok(text.includes(`Asked for a review · ${today}`), `the standard Overview's closing words: "Asked for a review · ${today}"`, text.match(/Asked for a review[^\n]*/)?.[0])
      ok(await p.getByRole('button', { name: 'Ask for a review', exact: true }).count() >= 1, '…and its button stays, to ask again')
      await shot(p, 'pc12c-r912-overview-asked')
      await p.getByRole('button', { name: 'Ask for a review', exact: true }).first().click()
      const again = await until(() => ans.innerText().catch(() => ''), (t) => /Asked on/.test(t))
      ok(/Asked on .+ — this asks again\./.test(again), 'asked again: the proposal says "Asked on {day} — this asks again."', again.slice(0, 160))
      await go(p, `/projects/${SHALINI}/activity`, 2000)
      const pop = p.locator('[data-testid="activity-popup"]')
      const feed = await until(() => pop.innerText().catch(() => ''), (t) => /for a review on WhatsApp/.test(t))
      ok(/asked Shalini Menon for a review on WhatsApp/.test(feed), 'Activity: "You asked Shalini Menon for a review on WhatsApp."', feed.match(/[^\n]*for a review[^\n]*/)?.[0])
      await shot(p, 'pc12c-r912-activity')
      await p.context().close()
      const u = await ctx({ uh: true })
      /* Urban Home Design's copy has its own records: the ask is recorded there through its own page (the same action) */
      await go(u, `/projects/${SHALINI}/schedule`, 2000)
      const lineBtn = u.locator('[data-testid="maison-line-action"]')
      ok(await lineBtn.innerText().catch(() => '') === 'Ask for a review', 'Schedule first: the line offers Ask for a review')
      await lineBtn.click()
      await until(() => u.locator('[data-testid="brief-answer"]').innerText().catch(() => ''), (t) => /without a link|Open WhatsApp/.test(t))
      const rowU = u.locator('[data-testid="brief-answer"] [data-testid="maison-row"]', { hasText: 'Ask without a link' })
      if (await rowU.count()) await rowU.first().click(); else await u.locator('[data-testid="brief-answer"] [data-testid="maison-confirm"]').first().click()
      await u.waitForTimeout(1800)
      await go(u, `/projects/${SHALINI}/schedule`, 2000)
      const lt = await u.locator('[data-testid="maison-line-text"]').innerText().catch(() => '')
      ok(lt.includes(`Asked for a review · ${today}`) && await lineBtn.innerText().catch(() => '') === 'Ask for a review', 'Schedule first: the line says "Asked for a review · {day}" and still offers the ask', lt)
      await shot(u, 'pc12c-r912-uh-schedule-asked')
      await u.context().close()
    })

    await step('R9-17 · a project set up with no schedule: Create schedule is the one filled button (both pages)', async () => {
      for (const uh of [false, true]) {
        const p = await ctx({ uh })
        await go(p, `/projects/${MARCUS}/schedule`, 1800)
        const btn = p.locator('[data-testid="create-schedule"]')
        const bg = await btn.evaluate((e) => getComputedStyle(e).backgroundColor).catch(() => null)
        ok(bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent', `${uh ? 'uh' : 'demo'}: Create schedule is filled`, bg)
        ok(await p.locator('[data-testid="project-primary"]').count() === 0, `${uh ? 'uh' : 'demo'}: the header's step stays stepped back`)
        const filled = await p.$$eval('main button', (bs) => bs.filter((b) => { const c = getComputedStyle(b).backgroundColor; return c === getComputedStyle(document.querySelector('[data-testid="create-schedule"]')).backgroundColor && b.getBoundingClientRect().width > 0 }).length)
        ok(filled === 1, `${uh ? 'uh' : 'demo'}: one filled button on the page`, filled)
        await shot(p, `pc12c-r917-marcus-${uh ? 'uh' : 'demo'}`)
        await p.context().close()
      }
    })
  } finally {
    putMenu(); as(you0)
    for (const k of lateKeep) { try { execSync(`sqlite3 -cmd ".timeout 30000" "${k.file}" "update project_milestones set start_date = ${k.st}, end_date = ${k.en} where id = '${k.id}'"`) } catch { /* gone with its copy */ } }
    sql(`delete from lead_events where kind = 'project_review_asked' and at >= ${T0}`)
    /* the Urban Home copy: the same */
    try { execSync(`sqlite3 -cmd ".timeout 30000" "${DB}.studios/urban-home.db" "delete from lead_events where kind = 'project_review_asked' and at >= ${T0}"`) } catch { /* no copy */ }
    sql(`delete from lead_events where at >= ${T0} and kind in ('portal_opened','household_opened')`)
    sql(`delete from notifications where created_at >= ${T0} and kind in ('portal_opened')`)
    sql(`delete from portal_sessions where created_at >= ${T0}`)
    sql(`delete from portal_bell_reads where read_at >= ${T0}`)
    if (link0) { const [o, l] = link0.split('|'); sql(`update homeowner_lead_links set opened_at = ${o}, last_opened_at = ${l} where lead_id = '${BEN_LEAD}'`) }
    await browser.close()
    if (errs.length) { console.log('page errors:'); errs.forEach((x) => console.log('   ', x)) }
    console.log(`\n${pass}/${pass + fail} passed`)
    process.exit(fail || errs.length ? 1 : 0)
  }
})()
