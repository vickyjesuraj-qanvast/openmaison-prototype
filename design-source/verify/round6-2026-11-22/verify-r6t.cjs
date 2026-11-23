// Round 6 (2026-11-22) · lane T — Projects › Timeline (`/projects?view=timeline`): Urban Home's U-35 · U-37, the Analysis tab's screen 7 "Every
// project on one timeline", built on Vicky's "go with your recommendations". Read from the records, never hard-coded dates:
//  1 · the view switch     Table · Timeline · Workload (the Timeline between, its calendar glyph); the Timeline opens, the address keeps it, the
//                          browser remembers it, the address wins
//  2 · the rows            the list's rows in the list's order (the scope pill and the search narrow both); each project's name and "P-… · stage";
//                          a bar per milestone, on its dates, "· {contractor}" where one is on it; "No schedule yet" where none (Marcus Teo)
//  3 · today and clashes   today's line in view on arrival; the clash line says where and when a contractor is on more sites than it runs, by the
//                          contractors model's one rule — derived here again from the records; the clash bars outlined; Open Contractors lands
//                          on Workload › Contractors, which reads the same contractor Over capacity
//  4 · the presses         a bar opens its project's Schedule on that milestone, a name the project, each with the way back; a bar's tooltip
//  5 · the ghost           the loader and the reveal draw the same; the reveal (as remembered) stands where the page lands — the clash line, the rows
//  6 · who                 Germaine (Designer) as Dane; a Designer without the contractors' workload: no names, no clash line, no Open Contractors
//  7 · the widths          1024 held sideways = the timeline, its project column frozen, 44 targets; 768 upright, 390 = the Schedule's rows on one
//                          scale; 320: no sideways scroll, the toolbar's pill clear of the search
//  8 · ⌘K                  "Timeline", "All projects timeline", "Gantt" open it
//  + the Calm count (things to press · purple accents · words) of the list and the Timeline as Dane and Germaine; the pure rules (r6t-pure.mts)
// The follow-ups (Vicky's "if any questions are pending please go ahead with your recommendations"):
// 10 · Q10                 a project's Schedule: "See every project", the toolbar's quiet text button (no fill, not purple) — the Calm count within
//                          one press — lands on the Timeline with the way back to the schedule (`?from=`) and the browser's Back returns; a Designer
//                          has it, and loses it when the studio's menu hides Projects from Designers (the schedule still opens); on a phone it is
//                          the Schedule ⋮'s row; under a finger a 44 press; the Schedule's ghost draws it where the page does
// 11 · Q11                 the Projects listing ghost's tiles stand where the page's do at 1440 — five for Dane, four for Germaine — on the list's
//                          ghost and the Timeline's
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every value it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-r6t.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-r6t.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const REPO = path.resolve(__dirname, '../../..')
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 600) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1500) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const youAre = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end`)
const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const firstOf = (name) => name.trim().split(/\s+/)[0]

/* ── the records: days as the app counts them (a stored day = local midnight, `dayOfStored`; today = the local date) ── */
const DAY = 86400000
const today = Math.round(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / DAY)
const storedDay = (sec) => Math.round(Number(sec) * 1000 / DAY)
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dm = (n) => { const u = new Date(n * DAY); return `${u.getUTCDate()} ${MON[u.getUTCMonth()]}` }
const STAGE = { setting_up: 'Setting up', in_progress: 'In progress', completed: 'Completed' }
const purple = (c) => { const m = String(c).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m) return false; const [r, g, b2, a] = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]; return a >= 0.5 && b2 > 180 && r < 150 && g < 110 && b2 - g > 90 }   // the Calm count's purple (measure.js)
const clear = (c) => /rgba\([^)]*,\s*0\)|transparent/.test(String(c))
/* the reveal drawn "as remembered": the page's first paint pushed far off, so its PageReveal keeps the ghost */
const heldGhost = async (ctx, url) => { const p = await ctx.newPage(); await p.addInitScript(() => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) }); await p.goto(BASE + url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(1600); return p }
/* a tiles row's tiles, left and right, the first visible match */
const tilesAt = (p, sel) => p.evaluate((sel) => { const t = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length); if (!t) return null; return [...t.children].filter((c) => c.getClientRects().length).map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)] }) }, sel)
const sameTiles = (a, z) => !!a && !!z && a.length === z.length && a.every(([l, r], i) => Math.abs(l - z[i][0]) <= 2 && Math.abs(r - z[i][1]) <= 2)
const rowsOf = (q) => sql(q).split('\n').filter(Boolean).map((l) => l.split('|'))

const SEL = { tl: '[data-testid="projects-timeline"]', row: '[data-testid="timeline-row"]', bar: '[data-testid="timeline-bar"]', clash: '[data-testid="timeline-clashes"]', door: '[data-testid="timeline-open-contractors"]', view: '[data-testid="projects-view"]' }
const timelineIds = (p) => p.locator(SEL.row).evaluateAll((rs) => rs.map((r) => r.getAttribute('data-project')))

/** The clashes the records say, by the contractors model's rule re-derived: per active contractor, each crew row holds it on its window (a milestone's
    dates, else its own), a row running late (or with no end) up to today + 6; nobody on a done row, a done milestone, a completed or held site; a
    day over capacity when more sites hold it than it runs. Returned as each contractor's runs of the same sites. */
function expectedClashes() {
  const vs = rowsOf(`select id, name, coalesce(crew_capacity, 1) from vendors where is_contractor = 1 and is_active = 1 and merged_into is null`)
  const out = []
  for (const [vid, vname, capS] of vs) {
    const cap = Math.max(1, Number(capS))
    const rs = rowsOf(`select pc.project_id, l.name, coalesce(m.id, ''), coalesce(m.start_date, pc.start_date, ''), coalesce(m.end_date, pc.end_date, ''), coalesce(m.status, ''), pc.status, p.stage, coalesce(p.on_hold_at, '')
      from project_contractors pc join projects p on p.id = pc.project_id join leads l on l.id = p.lead_id left join project_milestones m on m.id = pc.milestone_id and m.deleted_at is null
      where pc.vendor_id = '${vid}' and pc.removed_at is null and p.deleted_at is null and l.deleted_at is null`)
    const held = rs.map(([pid, client, mid, s, e, ms, cs, stage, hold]) => {
      if (stage === 'completed' || hold || cs === 'done' || ms === 'done') return null
      const start = s ? storedDay(s) : today, end = e ? storedDay(e) : null
      const late = end !== null && end < today
      return { pid, client: firstOf(client), mid, from: start, to: late || end === null ? Math.max(today + 6, start) : end, late }
    }).filter(Boolean)
    if (new Set(held.map((h) => h.pid)).size <= cap) continue
    let run = null
    const lo = Math.min(...held.map((h) => h.from)), hi = Math.max(...held.map((h) => h.to))
    for (let d = lo; d <= hi + 1; d++) {
      const on = d <= hi ? held.filter((h) => h.from <= d && d <= h.to) : []
      const sites = [...new Set(on.map((h) => h.pid))].sort().join(',')
      if (new Set(on.map((h) => h.pid)).size > cap) {
        if (run && run.sites === sites) { run.to = d; on.forEach((h) => run.jobs.add(h)) } else { if (run) out.push(run); run = { vendor: vname, cap, sites, from: d, to: d, jobs: new Set(on) } }
      } else if (run) { out.push(run); run = null }
    }
  }
  return out.map((r) => ({ ...r, jobs: [...r.jobs], now: r.from <= today && today <= r.to }))
}

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const you0 = sql(`select id from members where is_you = 1`).split('\n')[0] || 'dane'
  const exc0 = sql(`select count(*) from member_permission_exceptions`)
  const counts = () => sql(`select (select count(*) from projects) || '|' || (select count(*) from project_milestones) || '|' || (select count(*) from project_contractors) || '|' || (select group_concat(stage) from projects) || '|' || (select count(*) from stage_logs)`)
  const counts0 = counts()
  const calm = {}
  let UHM = ''
  try { UHM = fs.readFileSync('/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/uh-r3/tools/measure.js', 'utf8') } catch { /* the Calm count's tool lives in the owner's checkout only */ }
  const measure = async (p) => { if (!UHM) return null; await p.mouse.move(720, 4); await p.evaluate(() => document.activeElement?.blur?.()); await p.waitForTimeout(400); await p.addScriptTag({ content: UHM }).catch(() => {}); return p.evaluate(() => window.UHM && window.UHM()) }
  try {
    youAre('dane')
    const D = await b.newContext({ viewport: { width: 1440, height: 1024 } })
    /* the browser starts clean once — a second tab in it (the remembered ghost, step 5) keeps what the first one stored */
    await D.addInitScript(() => { try { if (!localStorage.getItem('r6t.cleared')) { localStorage.clear(); localStorage.setItem('r6t.cleared', '1') } } catch {} })
    const d = await D.newPage(); d.on('pageerror', (e) => errors.push(`1440: ${e.message}`))

    /* the shown projects (Open projects: not completed), in the list's order — read from the table, then the records */
    let listIds = []
    await step('1 · the view switch: Table · Timeline · Workload, the Timeline between', async () => {
      await go(d, '/projects?view=list')
      listIds = await d.locator('[role="table"] [role="row"][data-kb-id]').evaluateAll((rs) => rs.map((r) => r.getAttribute('data-kb-id')))
      const segs = await d.locator(`${SEL.view} button`).evaluateAll((bs) => bs.map((x) => ({ label: x.getAttribute('aria-label'), icon: x.textContent.trim(), on: x.getAttribute('aria-pressed') })))
      ok(segs.map((s) => s.label).join(' · ') === 'Table view · Timeline view · Workload view', `the switch reads Table · Timeline · Workload (${segs.map((s) => s.label).join(' · ')})`)
      ok(segs[1]?.icon === 'calendar_month', `the Timeline's glyph is the calendar (${segs[1]?.icon})`)
      ok(await d.locator(SEL.tl).count() === 0, 'the list shows no timeline')
      calm.listDane = await measure(d)
      await d.locator(SEL.view).getByRole('button', { name: 'Timeline view' }).click(); await settle(d, 1200)
      ok(new URL(d.url()).searchParams.get('view') === 'timeline', `the address keeps it (${d.url().replace(BASE, '')})`)
      ok(await d.locator(SEL.tl).getAttribute('data-model') === 'timeline', 'a desk draws the timeline')
      ok(await d.locator(SEL.view).getByRole('button', { name: 'Timeline view' }).getAttribute('aria-pressed') === 'true', 'the Timeline segment is pressed')
      ok(await d.getByRole('button', { name: 'Column settings' }).count() === 0, 'Column settings steps away (a timeline has no columns), as on Workload')
      await shot(d, '1-1440-dane-timeline')
    })

    await step('2 · the rows: the list’s, in its order; a bar per milestone; "No schedule yet"', async () => {
      const ids = await timelineIds(d)
      ok(ids.length === listIds.length && ids.every((id, i) => id === listIds[i]), `a row per listed project, in the list's order (${ids.length})`, { ids, listIds })
      const pill = norm(await d.getByRole('button', { name: /^Open projects/ }).first().getAttribute('aria-label'))
      ok(pill === `Open projects · ${ids.length}`, `the scope pill counts them ("${pill}")`)
      for (const id of ids) {
        const [name, number, stage, hold] = sql(`select name || '|' || number || '|' || stage || '|' || coalesce(on_hold_at, '') from projects where id = '${id}'`).split('|')
        const row = d.locator(`${SEL.row}[data-project="${id}"]`)
        const words = norm(await row.locator('[data-testid="timeline-project"]').innerText())
        ok(words === `${name} ${number} · ${STAGE[stage]}${hold ? ' · On hold' : ''}`, `${number}: "${words}"`)
        const ms = rowsOf(`select id, title, start_date, end_date, status from project_milestones where project_id = '${id}' and deleted_at is null and (variation_id is null or variation_id in (select id from quotes where deleted_at is null and status in ('Confirmed', 'Signed')))`)
        const bars = await row.locator(SEL.bar).evaluateAll((bs) => bs.map((x) => ({ id: x.getAttribute('data-milestone'), left: x.style.left, aria: x.getAttribute('aria-label') })))
        ok(bars.length === ms.length, `${number}: a bar for each of its ${ms.length} milestones (${bars.length})`)
        if (!ms.length) ok(norm(await row.locator('[data-testid="timeline-no-schedule"]').innerText()) === 'No schedule yet', `${number}: "No schedule yet"`)
        /* a contractor on a milestone: "· {contractor}" in its bar's words */
        const crew = rowsOf(`select pc.milestone_id, v.name from project_contractors pc join vendors v on v.id = pc.vendor_id where pc.project_id = '${id}' and pc.removed_at is null and pc.milestone_id is not null and v.is_active = 1`)
        for (const [mid, vname] of crew) {
          const short = vname.replace(/\b(pte\.?|ltd\.?)(?=\s|$)/gi, '').replace(/\s+/g, ' ').trim()
          const bar = bars.find((x) => x.id === mid)
          ok(!!bar && bar.aria.includes(short), `${number}: its "${sql(`select title from project_milestones where id = '${mid}'`)}" bar names ${short}`, bar?.aria)
        }
      }
      const marcus = sql(`select p.id || '|' || p.stage from projects p where p.deleted_at is null and p.name like '%Marcus Teo%'`).split('|')
      ok(marcus[1] === 'setting_up' && sql(`select count(*) from project_milestones where project_id = '${marcus[0]}' and deleted_at is null`) === '0' && await d.locator(`${SEL.row}[data-project="${marcus[0]}"] [data-testid="timeline-no-schedule"]`).count() === 1, 'Marcus Teo’s project, Setting up with no milestone, says "No schedule yet"')
      const full = await d.locator('[data-testid="timeline-bar-label"]').evaluateAll((ls) => ls.map((l) => l.textContent))
      ok(full.some((t) => t === 'Carpentry · Woodcraft Carpentry'), 'a bar wide enough says "Carpentry · Woodcraft Carpentry" whole')
      ok(!full.some((t) => /^.{1,2}…$|^.{1,2}\.\.\.$/.test(t)), 'no bar is a stub ("H…") — too narrow, its words are its tooltip’s')
    })

    let clashes = []
    await step('3 · today’s line in view; the clash line from the records; the outlines', async () => {
      const inView = await d.evaluate(() => {
        const sc = document.querySelector('[data-testid="timeline-scroller"]').getBoundingClientRect()
        const head = document.querySelector('[data-proj-head]').getBoundingClientRect()
        const t = document.querySelector('[data-testid="timeline-today"]').getBoundingClientRect()
        return { x: t.x, from: head.right, to: sc.right }
      })
      ok(inView.x > inView.from && inView.x < inView.to, `today's line stands in the visible timeline on arrival (x ${Math.round(inView.x)} in ${Math.round(inView.from)}–${Math.round(inView.to)})`)
      clashes = expectedClashes()
      const shownIds = new Set(await timelineIds(d))
      const said = clashes.filter((k) => k.sites.split(',').some((s) => shownIds.has(s)))
      const line = norm(await d.locator(SEL.clash).innerText().catch(() => ''))
      ok(said.length > 0 && said.some((k) => /^Woodcraft/.test(k.vendor)), `the records hold a Woodcraft clash (${said.map((k) => `${k.jobs.map((j) => j.client).join('+')} ${dm(k.from)}–${dm(k.to)}`).join('; ')})`)
      ok(line.includes(`${said.length} ${said.length === 1 ? 'clash' : 'clashes'}.`), `the line counts ${said.length}`, line)
      ok(line.includes('Woodcraft Carpentry runs one site at a time:'), 'it names Woodcraft Carpentry and how many sites it runs', line)
      for (const k of said) {
        const names = [...new Set(k.jobs.map((j) => j.client))]
        ok(names.every((n) => line.includes(`${n}’s`)), `it names ${names.map((n) => `${n}’s`).join(' and ')}`, line)
        ok(k.now ? line.includes('overlap now') : line.includes(k.from === k.to ? `on ${dm(k.from)}` : (dm(k.from).split(' ')[1] === dm(k.to).split(' ')[1] ? `${dm(k.from).split(' ')[0]} – ${dm(k.to)}` : `${dm(k.from)} – ${dm(k.to)}`)), k.now ? 'the one under way "overlap now"' : `when: ${dm(k.from)} – ${dm(k.to)}`, line)
        if (k.jobs.some((j) => j.late)) ok(line.includes(`(${k.jobs.find((j) => j.late).client}’s runs late)`), 'and whose runs late', line)
      }
      const outlined = await d.locator(`${SEL.bar}[data-clash]`).evaluateAll((bs) => bs.map((x) => x.getAttribute('data-milestone')).sort())
      const expectOutlined = [...new Set(said.flatMap((k) => k.jobs.filter((j) => j.mid && shownIds.has(j.pid)).map((j) => j.mid)))].sort()
      ok(outlined.join() === expectOutlined.join(), `the clash bars wear the red outline (${outlined.length})`, { outlined, expectOutlined })
      const red = await d.locator(`${SEL.bar}[data-clash] span[data-clash]`).first().evaluate((el) => getComputedStyle(el).borderTopColor)
      const RED = await d.evaluate(() => { const e = document.createElement('span'); e.style.color = 'var(--om-color-tertiary-red-default)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c })
      ok(red === RED, 'the outline is the house red', { red, RED })
      const bg = await d.locator(SEL.clash).evaluate((el) => getComputedStyle(el).backgroundColor)
      const TINT = await d.evaluate(() => { const e = document.createElement('span'); e.style.color = 'var(--om-color-tertiary-red-variant2)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c })
      ok(bg === TINT, 'the line is the quiet alert (the red tint), not a red slab', { bg, TINT })
      ok(await d.locator(SEL.door).count() === 1 && norm(await d.locator(SEL.door).innerText()) === 'Open Contractors', 'Open Contractors at its end, a text link')
      const legend = norm(await d.locator('[data-testid="timeline-legend"]').innerText())
      ok(/^Done In progress Waiting Not started Late or a clash The line marks today, (Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{1,2} [A-Z][a-z]{2}\.$/.test(legend), `the legend ("${legend}")`)
      /* purple only for what's on: the In progress bars, the current view's segment, the door (an action) */
      const PURPLE = await d.evaluate(() => { const e = document.createElement('span'); e.style.color = 'var(--om-color-primary-default)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c })
      const filled = await d.locator(`${SEL.tl} a, ${SEL.tl} button`).evaluateAll((els, P) => els.filter((e) => getComputedStyle(e).backgroundColor === P).length, PURPLE)
      ok(filled === 0, 'no filled button added on the view')
      await shot(d, '3-1440-dane-clash')
    })

    await step('4 · a bar opens the project’s Schedule on its milestone; Back returns; its tooltip', async () => {
      const clashBar = d.locator(`${SEL.bar}[data-clash]`).first()
      const mid = await clashBar.getAttribute('data-milestone')
      const [title, start, end, pid] = sql(`select title || '|' || start_date || '|' || end_date || '|' || project_id from project_milestones where id = '${mid}'`).split('|')
      await clashBar.hover(); await d.waitForTimeout(900)
      const tip = norm(await d.locator('[role="tooltip"]').first().innerText().catch(() => ''))
      const s = storedDay(start), e = storedDay(end)
      ok(tip.startsWith(`${title} · `) && tip.includes(dm(e)) && /Woodcraft Carpentry/.test(tip) && /Clashes with/.test(tip), `its tooltip: name · dates · state · contractor · the clash ("${tip}")`)
      void s
      await d.mouse.move(720, 4)
      await clashBar.click(); await settle(d, 2000)
      const u = new URL(d.url())
      ok(u.pathname === `/projects/${pid}/schedule` && u.searchParams.get('open') === mid, `it opens the Schedule on that milestone (${u.pathname}?open=…)`)
      ok(/^\/projects\?view=timeline/.test(u.searchParams.get('from') ?? ''), `with the way back (${u.searchParams.get('from')})`)
      await shot(d, '4-1440-bar-schedule')
      await d.locator('[data-kb="back"]').first().click(); await settle(d, 1800)
      ok(new URL(d.url()).pathname === '/projects' && new URL(d.url()).searchParams.get('view') === 'timeline' && await d.locator(SEL.tl).count() === 1, `Back returns to the Timeline (${d.url().replace(BASE, '')})`)
      const first = d.locator('[data-testid="timeline-project"]').first()
      const fid = await d.locator(SEL.row).first().getAttribute('data-project')
      await first.click(); await settle(d, 1800)
      ok(new URL(d.url()).pathname === `/projects/${fid}` && /view=timeline/.test(new URL(d.url()).searchParams.get('from') ?? ''), `a project's name opens it, with the way back (${d.url().replace(BASE, '').slice(0, 80)})`)
      await d.locator('[data-kb="back"]').first().click(); await settle(d, 1800)
      ok(await d.locator(SEL.tl).count() === 1, 'and Back returns to the Timeline')
    })

    await step('2b · the scope pill and the search narrow the rows; the address survives a reload; the browser remembers the view', async () => {
      const search = d.getByPlaceholder('Search project, client, number…').first()
      await search.fill('Benjamin'); await settle(d, 1000)
      let ids = await timelineIds(d)
      ok(ids.length === 1 && sql(`select name from projects where id = '${ids[0]}'`).includes('Benjamin'), `the search narrows to Benjamin’s (${ids.length})`)
      await d.reload({ waitUntil: 'networkidle' }); await settle(d, 1500)
      const u = new URL(d.url())
      ok(u.searchParams.get('view') === 'timeline' && u.searchParams.get('q') === 'Benjamin' && (await timelineIds(d)).length === 1, `a reload keeps the Timeline and the search (${d.url().replace(BASE, '')})`)
      await d.getByPlaceholder('Search project, client, number…').first().fill(''); await settle(d, 1000)
      await d.getByRole('button', { name: /^Open projects/ }).first().click(); await d.waitForTimeout(400)
      await d.getByRole('menuitemradio', { name: /^All projects/ }).first().click(); await settle(d, 1000)
      ids = await timelineIds(d)
      const all = Number(sql(`select count(*) from projects p join leads l on l.id = p.lead_id where p.deleted_at is null and l.deleted_at is null`))
      ok(ids.length === all && ids.length > listIds.length, `All projects shows every one, completed ones too (${ids.length} of ${all})`)
      await shot(d, '2b-1440-all-projects')
      await d.getByRole('button', { name: /^All projects/ }).first().click(); await d.waitForTimeout(400)
      await d.getByRole('menuitemradio', { name: /^Open projects/ }).first().click(); await settle(d, 1000)
      await go(d, '/projects')
      ok(await d.locator(SEL.tl).count() === 1 && new URL(d.url()).searchParams.get('view') === 'timeline', 'the browser remembers the Timeline (/projects opens on it, and writes it in the address)')
      await go(d, '/projects?view=list')
      ok(await d.locator(SEL.tl).count() === 0, 'the address wins (?view=list)')
      await go(d, '/projects?view=timeline')
    })

    await step('3b · Open Contractors lands on Workload › Contractors, which reads Woodcraft Over capacity this week', async () => {
      await d.locator(SEL.door).click(); await settle(d, 1500)
      const u = new URL(d.url())
      ok(u.searchParams.get('view') === 'workload' && u.searchParams.get('of') === 'contractors' && await d.locator('[data-testid="contractors-view"]').count() === 1, `Workload › Contractors (${d.url().replace(BASE, '')})`)
      const nowK = clashes.filter((k) => k.now || (k.from <= today + 6 && k.to >= today))
      const txt = norm(await d.locator('[data-testid="contractors-view"]').innerText())
      for (const k of nowK) ok(new RegExp(`Over capacity[\\s\\S]*${k.vendor.split(' ')[0]}`).test(txt), `${k.vendor.split(' ')[0]} reads Over capacity there too — one rule`)
      await go(d, '/projects?view=timeline')
    })

    await step('5 · the ghost: the loader and the reveal the same; the reveal where the page lands', async () => {
      const url = `${BASE}/projects?view=timeline`
      const shotOf = async (ctxOpts, strip) => {
        const c = await b.newContext({ ...ctxOpts, reducedMotion: 'reduce' }); const p = await c.newPage()
        if (strip) await p.route((u) => u.href === url, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
        else await p.addInitScript(() => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) })
        await p.goto(url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(strip ? 900 : 1600)
        const png = (await p.screenshot()).toString('base64'); await c.close(); return png
      }
      const cmp = await b.newPage()
      const diff = async (a, z) => cmp.evaluate(async ({ a, z }) => {
        const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = `data:image/png;base64,${src}` })
        const [ia, ib] = await Promise.all([load(a), load(z)])
        const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height; const x = c.getContext('2d')
        x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data; x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data
        let n = 0; for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 24) n++
        return n / (c.width * c.height)
      }, { a, z })
      for (const [label, o] of [['1440', { viewport: { width: 1440, height: 1024 } }], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
        const A = await shotOf(o, true), B = await shotOf(o, false)
        const n = await diff(A, B)
        ok(n <= 0.005, `${label}: the loader and the reveal draw the same ghost (${(n * 100).toFixed(2)}% differ)`)
        fs.writeFileSync(path.join(dir, `5-ghost-${label}-loader.png`), Buffer.from(A, 'base64'))
      }
      await cmp.close()
      /* as remembered: this browser saw the Timeline — the reveal draws its clash line and its rows' lanes where the page lands */
      const held = await D.newPage()
      await held.addInitScript(() => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) })
      await held.goto(url, { waitUntil: 'load' }).catch(() => {}); await held.waitForTimeout(1600)
      const g = await held.evaluate(() => { const v = document.querySelector('[data-testid="timeline-ghost"]'); if (!v) return null; const kids = [...v.children].filter((e) => getComputedStyle(e).display !== 'none'); const rows = [...v.querySelectorAll('section [class*="__row"]')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().height)); return { top: Math.round(v.getBoundingClientRect().top), first: Math.round(kids[0].getBoundingClientRect().height), frame: Math.round(kids[1].getBoundingClientRect().top), rows } })
      await shot(held, '5-ghost-1440-remembered'); await held.close()
      const pg = await d.evaluate(() => { const v = document.querySelector('[data-testid="projects-timeline"]'); const c = v.querySelector('[data-testid="timeline-clashes"]'); const f = v.querySelector('[data-testid="timeline-grid"]'); const rows = [...v.querySelectorAll('[data-testid="timeline-row"]')].map((e) => Math.round(e.getBoundingClientRect().height)); return { top: Math.round(v.getBoundingClientRect().top), first: c ? Math.round(c.getBoundingClientRect().height) : 0, frame: Math.round(f.getBoundingClientRect().top), rows } })
      ok(!!g && Math.abs(g.top - pg.top) <= 2 && Math.abs(g.first - pg.first) <= 2 && Math.abs(g.frame - pg.frame) <= 2, `the reveal's clash line and frame stand where the page's do (ghost ${JSON.stringify(g && { top: g.top, first: g.first, frame: g.frame })} · page ${JSON.stringify({ top: pg.top, first: pg.first, frame: pg.frame })})`)
      ok(!!g && g.rows.length === pg.rows.length && g.rows.every((h, i) => Math.abs(h - pg.rows[i]) <= 2), `…and its rows have the page's heights (${g?.rows} · ${pg.rows})`)
    })

    calm.timelineDane = await measure(d)
    await D.close()

    await step('6 · Germaine (Designer) at 1440: the same timeline, her Open Contractors', async () => {
      youAre('germaine')
      const G = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const g = await G.newPage(); g.on('pageerror', (e) => errors.push(`germaine: ${e.message}`))
      await go(g, '/projects?view=list')
      calm.listGermaine = await measure(g)
      const segs = await g.locator(`${SEL.view} button`).evaluateAll((bs) => bs.map((x) => x.getAttribute('aria-label')))
      ok(segs.includes('Timeline view'), `her switch offers the Timeline (${segs.join(' · ')})`)
      await g.locator(SEL.view).getByRole('button', { name: 'Timeline view' }).click(); await settle(g, 1200)
      const visible = sql(`select count(*) from projects p join leads l on l.id = p.lead_id where p.deleted_at is null and l.deleted_at is null and p.stage <> 'completed'`)
      ok((await timelineIds(g)).length === Number(visible), `her rows are the projects she sees (${(await timelineIds(g)).length})`)
      ok(/Woodcraft Carpentry runs one site at a time/.test(await g.locator(SEL.clash).innerText().catch(() => '')), 'the clash line names Woodcraft')
      ok(await g.locator(SEL.door).count() === (segs.includes('Workload view') ? 1 : 0), 'Open Contractors as she sees Workload › Contractors')
      calm.timelineGermaine = await measure(g)
      await shot(g, '6-1440-germaine')
      /* a Designer without the contractors' workload (Roles & access, one member's exception): the Timeline, no names, no clash line, no door */
      sql(`insert into member_permission_exceptions (id, member_id, perm_key, allowed, updated_by, updated_at) values ('r6t-crew-see', 'germaine', 'crew-see', 0, 'dane', ${Date.now()})`)
      await go(g, '/projects?view=timeline')
      const segs2 = await g.locator(`${SEL.view} button`).evaluateAll((bs) => bs.map((x) => x.getAttribute('aria-label')))
      ok(segs2.join(' · ') === 'Table view · Timeline view' && await g.locator(SEL.tl).count() === 1, `without the contractors' workload: Table · Timeline (${segs2.join(' · ')})`)
      ok(await g.locator(SEL.clash).count() === 0 && await g.locator(SEL.door).count() === 0, 'no clash line, no Open Contractors')
      const labels = await g.locator('[data-testid="timeline-bar"]').evaluateAll((bs) => bs.map((x) => x.getAttribute('aria-label')))
      ok(labels.length > 0 && !labels.some((l) => /Woodcraft|Stone & Tile|Bright Spark|AquaFlow/.test(l)), 'no contractor on a bar')
      await shot(g, '6-1440-germaine-no-crew')
      sql(`delete from member_permission_exceptions where id = 'r6t-crew-see'`)
      await G.close()
      youAre('dane')
    })

    await step('7 · 1024 held sideways (touch): the timeline, its project column frozen, 44 targets', async () => {
      const T = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); const t = await T.newPage(); t.on('pageerror', (e) => errors.push(`1024: ${e.message}`))
      await go(t, '/projects?view=timeline')
      ok(await t.locator(SEL.tl).getAttribute('data-model') === 'timeline', 'the timeline, as at a desk')
      ok(!(await sideways(t)), 'no sideways scroll on the page')
      const before = await t.locator('[data-testid="timeline-project"]').first().boundingBox()
      await t.locator('[data-testid="timeline-scroller"]').evaluate((el) => { el.scrollLeft += 300 }); await t.waitForTimeout(300)
      const after = await t.locator('[data-testid="timeline-project"]').first().boundingBox()
      ok(before && after && Math.abs(before.x - after.x) < 1, 'the project column stays put while the timeline scrolls sideways (frozen)')
      const targets = await t.evaluate(() => [...document.querySelectorAll('[data-testid="timeline-bar"], [data-testid="timeline-project"], [data-testid="timeline-open-contractors"], [data-testid="projects-view"] button')].filter((e) => e.getClientRects().length).map((e) => {
        const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after')
        const w = Math.max(r.width, a.content !== 'none' ? parseFloat(a.width) || 0 : 0), h = Math.max(r.height, a.content !== 'none' ? parseFloat(a.height) || 0 : 0)
        return { id: e.getAttribute('data-testid') || e.getAttribute('aria-label'), w: Math.round(w), h: Math.round(h) }
      }))
      const small = targets.filter((x) => x.w < 44 || x.h < 44)
      ok(targets.length > 10 && small.length === 0, `every press is 44 under a finger (${targets.length} checked)`, small.slice(0, 5))
      await shot(t, '7-1024-touch')
      await T.close()
    })

    await step('7 · 768 upright and 390: the Schedule’s rows on one scale; 320: no sideways scroll, the pill clear of the search', async () => {
      for (const [w, h] of [[768, 1024], [390, 844]]) {
        const C = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await C.newPage(); p.on('pageerror', (e) => errors.push(`${w}: ${e.message}`))
        await go(p, '/projects?view=timeline')
        ok(await p.locator(SEL.tl).getAttribute('data-model') === 'rows', `${w}: the rows`)
        ok(await p.locator('[data-testid="timeline-rows"] [data-testid="schedule-ruler"]').count() === 1 && await p.locator('[data-testid="timeline-today-line"]').count() === 1, `${w}: one ruler for every project, today's line through them`)
        const heads = await p.locator('[data-testid="timeline-project-head"]').evaluateAll((hs) => hs.map((x) => x.getAttribute('data-project')))
        ok(heads.join() === listIds.join(), `${w}: a project's head for each listed project, in order`)
        ok(await p.locator(SEL.clash).count() === 1, `${w}: the clash line above`)
        const small = await p.evaluate(() => [...document.querySelectorAll('[data-testid="timeline-rows"] a, [data-testid="timeline-done-fold"]')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && (r.height < 44 || r.width < 44)).length)
        ok(small === 0, `${w}: every row is a 44 press`)
        ok(!(await sideways(p)), `${w}: no sideways scroll`)
        const link = p.locator('[data-testid="timeline-milestone"][data-clash] a').first()
        ok(/\/projects\/[^/]+\/schedule\?open=/.test(await link.getAttribute('href') ?? ''), `${w}: a clash row opens its Schedule on that milestone`)
        await shot(p, `7-${w}-rows`)
        await C.close()
      }
      const N = await b.newContext({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true }); const n = await N.newPage()
      await go(n, '/projects?view=timeline')
      ok(!(await sideways(n)), '320: no sideways scroll')
      const clear = await n.evaluate(() => {
        const pill = [...document.querySelectorAll('[data-testid="projects-workspace"] button')].find((x) => /^Open projects/.test(x.getAttribute('aria-label') ?? x.textContent.trim()))?.getBoundingClientRect()
        const glyph = [...document.querySelectorAll('[data-testid="projects-workspace"] button')].find((x) => /Search projects/i.test(x.getAttribute('aria-label') ?? ''))?.getBoundingClientRect()
        if (!pill || !glyph) return null
        return pill.right <= glyph.left + 0.5 || pill.bottom <= glyph.top + 0.5
      })
      ok(clear === true, '320: the scope pill stays clear of the search glyph (the switch takes the next line)', clear)
      await shot(n, '7-320')
      await N.close()
    })

    await step('8 · ⌘K: "Timeline", "All projects timeline", "Gantt" open it', async () => {
      const K = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const k = await K.newPage()
      await go(k, '/leads')
      const panel = k.getByRole('dialog', { name: 'Search' }), input = k.getByRole('combobox', { name: 'Search the studio' })
      for (const q of ['Timeline', 'All projects timeline', 'Gantt']) {
        await k.keyboard.press('Meta+k'); await k.waitForTimeout(400)
        await input.fill(q); await k.waitForTimeout(900)
        const first = norm(await panel.locator('[role="option"]').first().innerText().catch(() => '')).replace(/^[a-z0-9_]+\s+/, '')   // its glyph's ligature first
        ok(/^Timeline\b/.test(first), `"${q}" finds the Timeline first ("${first.slice(0, 60)}")`)
        await k.keyboard.press('Escape'); await k.keyboard.press('Escape'); await k.waitForTimeout(300)
      }
      await k.keyboard.press('Meta+k'); await k.waitForTimeout(400); await input.fill('Gantt'); await k.waitForTimeout(900)
      await k.keyboard.press('Enter'); await settle(k, 2400)
      await shot(k, '8-1440-cmdk-landed')
      ok(new URL(k.url()).pathname === '/projects' && new URL(k.url()).searchParams.get('view') === 'timeline' && await k.locator(SEL.tl).count() === 1, `↵ lands on the Timeline (${k.url().replace(BASE, '').slice(0, 60)})`)
      await K.close()
    })

    const benjamin = sql(`select p.id from projects p join leads l on l.id = p.lead_id where l.name = 'Benjamin Han' and p.deleted_at is null limit 1`)
    const schedule = `/projects/${benjamin}/schedule`
    const DOOR = '[data-testid="schedule-every-project"]'
    await step('10 · Q10: the Schedule’s quiet door "See every project" — the Timeline with the way back', async () => {
      const S = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const s = await S.newPage(); s.on('pageerror', (e) => errors.push(`schedule: ${e.message}`))
      await s.addInitScript(() => { const o = history.pushState; history.pushState = function (...a) { (window.__pushed ||= []).push(String(a[2])); return o.apply(this, a) } })
      await go(s, schedule, 2000)
      const door = s.locator(`[data-testid="project-schedule"] ${DOOR}`)
      ok(await door.count() === 1 && norm(await door.innerText().catch(() => '')).endsWith('See every project'), `Dane: "See every project" in the Schedule's toolbar (${norm(await door.innerText().catch(() => ''))})`)
      const look = await door.evaluate((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, ink: c.color, bw: c.borderTopWidth, w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) } })
      ok(clear(look.bg) && look.bw === '0px' && !purple(look.ink), `the house text button: no fill, no outline, not purple (${JSON.stringify(look)})`)
      const toolbar = await s.evaluate(() => { const end = document.querySelector('[data-testid="project-schedule"] [data-testid="schedule-every-project"]').parentElement; return [...end.children].map((e) => e.getAttribute('data-testid') ?? e.textContent.trim().slice(0, 20)) })
      ok(toolbar[0] === 'schedule-every-project', `first in the toolbar's end, before Contractors (${toolbar.join(' · ')})`)
      /* the Calm count: with the door and without it (the same page, the door taken out) */
      const withDoor = await measure(s)
      if (withDoor) {
        await s.evaluate(() => document.querySelector('[data-testid="project-schedule"] [data-testid="schedule-every-project"]')?.remove())
        const without = await measure(s)
        calm.scheduleDaneBefore = without; calm.scheduleDane = withDoor
        ok(withDoor.press - without.press <= 1 && withDoor.purple === without.purple, `the Schedule's Calm count within one press, no purple (${without.press} · ${without.purple} · ${without.words} → ${withDoor.press} · ${withDoor.purple} · ${withDoor.words})`)
        await go(s, schedule, 2000)
      }
      await shot(s, '10-1440-schedule-door')
      /* the Schedule's ghost as remembered draws the door where the page does (the toolbar's end, its rows) */
      /* the toolbar's height (it wraps the same) and the door's own slot: first in the toolbar's end, the door's width */
      const pageBar = await s.evaluate(() => { const d = document.querySelector('[data-testid="project-schedule"] [data-testid="schedule-every-project"]'); const t = d.closest('[class*="__toolbar"]'); const r = t.getBoundingClientRect(); const e = d.getBoundingClientRect(); return { h: Math.round(r.height), doorL: Math.round(e.left), doorW: Math.round(e.width) } })
      const gs = await heldGhost(S, schedule)
      const ghostBar = await gs.evaluate(() => { const t = [...document.querySelectorAll('[role="status"] [class*="__toolbar"]')].find((x) => x.getClientRects().length); if (!t) return null; const r = t.getBoundingClientRect(); const e = t.lastElementChild.firstElementChild.getBoundingClientRect(); return { h: Math.round(r.height), doorL: Math.round(e.left), doorW: Math.round(e.width) } })
      await shot(gs, '10-1440-schedule-ghost'); await gs.close()
      ok(!!ghostBar && Math.abs(ghostBar.h - pageBar.h) <= 2 && Math.abs(ghostBar.doorL - pageBar.doorL) <= 2 && Math.abs(ghostBar.doorW - pageBar.doorW) <= 2, `the Schedule's ghost draws the door where the page does, the toolbar as tall (ghost ${JSON.stringify(ghostBar)} · page ${JSON.stringify(pageBar)})`)
      /* the press: the Timeline, the way back in the address it was sent, the browser's Back returns */
      await s.locator(`[data-testid="project-schedule"] ${DOOR}`).click(); await settle(s, 2400)
      const u = new URL(s.url())
      ok(u.pathname === '/projects' && u.searchParams.get('view') === 'timeline' && await s.locator(SEL.tl).count() === 1, `it opens Projects › Timeline (${s.url().replace(BASE, '')})`)
      const pushed = await s.evaluate(() => window.__pushed ?? [])
      ok(pushed.some((x) => { const q = new URL(x, BASE); return q.pathname === '/projects' && q.searchParams.get('view') === 'timeline' && q.searchParams.get('from') === schedule }), `…sent with ?from= the schedule (${pushed.join(' ').slice(0, 140)})`)
      await s.goBack(); await settle(s, 1600)
      ok(new URL(s.url()).pathname === schedule, `the browser's Back returns to the schedule (${s.url().replace(BASE, '')})`)
      await S.close()

      /* Germaine (Designer) opens Projects: she has the door; the studio's menu hides Projects from Designers: no door, the schedule still opens */
      const menu0 = sql(`select value from settings where key='menu'`)
      youAre('germaine')
      try {
        const G = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const g = await G.newPage(); g.on('pageerror', (e) => errors.push(`germaine schedule: ${e.message}`))
        await go(g, schedule, 2000)
        ok(await g.locator(`[data-testid="project-schedule"] ${DOOR}`).count() === 1, 'Germaine (Designer): the door, as Projects opens to her')
        const gw = await measure(g)
        if (gw) { await g.evaluate(() => document.querySelector('[data-testid="project-schedule"] [data-testid="schedule-every-project"]')?.remove()); const gwo = await measure(g); calm.scheduleGermaineBefore = gwo; calm.scheduleGermaine = gw; ok(gw.press - gwo.press <= 1 && gw.purple === gwo.purple, `her Schedule's Calm count within one press (${gwo.press} · ${gwo.purple} · ${gwo.words} → ${gw.press} · ${gw.purple} · ${gw.words})`) }
        sql(`insert into settings (key, value, updated_at) values ('menu', '{"roles":{"projects":{"Designer":false}}}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
        await go(g, schedule, 2000)
        ok(await g.locator('[data-testid="project-schedule"]').count() === 1 && await g.locator(DOOR).count() === 0, 'the menu hides Projects from Designers: the schedule opens, no door (nor in its ⋮)')
        await g.locator('[data-testid="schedule-kebab"]').click(); await g.waitForTimeout(400)
        ok(await g.locator(DOOR).count() === 0, '…none in the Schedule ⋮ either')
        await G.close()
      } finally {
        if (menu0) sql(`update settings set value = '${menu0.replace(/'/g, "''")}' where key = 'menu'`); else sql(`delete from settings where key = 'menu'`)
        youAre('dane')
      }

      /* a phone: the Schedule ⋮'s row; under a finger, the toolbar's 44 press */
      const P = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const ph = await P.newPage(); ph.on('pageerror', (e) => errors.push(`390 schedule: ${e.message}`))
      await go(ph, schedule, 2000)
      ok(await ph.locator(DOOR).count() === 0, '390: not in the toolbar at rest')
      await ph.locator('[data-testid="schedule-kebab"]').click(); await ph.waitForTimeout(600)
      const row = ph.locator(DOOR)
      ok(await row.count() === 1 && /See every project/.test(norm(await row.innerText().catch(() => ''))), `390: the Schedule ⋮'s row (${norm(await row.innerText().catch(() => '')).slice(0, 80)})`)
      await shot(ph, '10-390-schedule-menu')
      await row.click(); await settle(ph, 2400)
      ok(new URL(ph.url()).pathname === '/projects' && new URL(ph.url()).searchParams.get('view') === 'timeline' && await ph.locator(SEL.tl).getAttribute('data-model') === 'rows', `390: it opens the Timeline's rows (${ph.url().replace(BASE, '')})`)
      await P.close()
      for (const [w, hgt] of [[1024, 768], [768, 1024]]) {
        const C = await b.newContext({ viewport: { width: w, height: hgt }, isMobile: true, hasTouch: true }); const c = await C.newPage()
        await go(c, schedule, 2000)
        /* the house touch target (globals.css, REG-344): the DS button keeps its drawn 36 and a centred 44 overlay carries the finger */
        const r = await c.locator(DOOR).first().evaluate((e) => { const x = e.getBoundingClientRect(); const a = getComputedStyle(e, '::after'); const on = a.content !== 'none' && a.position === 'absolute'; return { w: Math.round(x.width), h: Math.round(x.height), tw: on ? Math.max(x.width, parseFloat(a.width)) : x.width, th: on ? Math.max(x.height, parseFloat(a.height)) : x.height } }).catch(() => null)
        ok(!!r && r.th >= 44 && r.tw >= 44, `${w} (touch): in the toolbar, a 44 press (${JSON.stringify(r)})`)
        ok(!(await sideways(c)), `${w}: no sideways scroll`)
        await shot(c, `10-${w}-schedule-door`)
        await C.close()
      }
    })

    await step('11 · Q11: the listing ghost’s tiles stand where the page’s do at 1440 — on the list’s ghost and the Timeline’s', async () => {
      const GHOST_TILES = '[role="status"][aria-label="Loading projects"] [class*="__tiles"]'
      for (const who of ['dane', 'germaine']) {
        youAre(who)
        const C = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const c = await C.newPage()
        await go(c, '/projects?view=list', 1600)
        const page = await tilesAt(c, '[data-testid="project-tiles"]')
        for (const view of ['list', 'timeline']) {
          const gp = await heldGhost(C, `/projects?view=${view}`)
          const ghost = await tilesAt(gp, GHOST_TILES)
          await shot(gp, `11-1440-${who}-${view}-ghost`); await gp.close()
          ok(sameTiles(ghost, page), `${who}, ${view}: the ghost's ${ghost?.length} tiles stand where the page's ${page?.length} do (ghost ${JSON.stringify(ghost)} · page ${JSON.stringify(page)})`)
        }
        await C.close()
      }
      youAre('dane')
    })

    await step('9 · the pure rules (the clash finder one with the board, the words)', async () => {
      let out = ''
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/round6-2026-11-22/r6t-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
      const m = out.match(/(\d+) passed, (\d+) failed/)
      ok(!!m && m[2] === '0' && Number(m[1]) >= 20, `r6t-pure: ${m ? m[0] : out.slice(-200)}`)
    })
  } finally {
    sql(`delete from member_permission_exceptions where id = 'r6t-crew-see'`)
    youAre(you0)
  }
  console.log('— the Calm count (press · purple · words, at rest, 1440)')
  for (const [k, v] of Object.entries(calm)) console.log(`  ${k}: ${v ? `${v.press} · ${v.purple} · ${v.words}` : '—'}`)
  fs.writeFileSync(path.join(dir, 'calm-count.json'), JSON.stringify(calm, null, 2))
  ok(counts() === counts0, 'the records are as found (projects, milestones, crew rows, stages, stage logs)')
  ok(sql(`select count(*) from member_permission_exceptions`) === exc0, 'no permission exception left behind')
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3))
  await b.close()
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
