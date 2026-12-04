// Projects (and Finance) on the move — PK2, the project page's frame, the Overview and the listing (2026-11-02; Urban Home's UAT rows 604 · 627
// and note P-1, his "build the recommendations"). Each check asserts the rule, under a finger where a finger is the point:
//   1 · P-05  on a phone the header's filled action shows only on the view where its work is done — never on the Overview, never on a view that
//             isn't its own — and there on its own line under Stage ▾, 48 tall, one line of words (320 too), the press staying on that view;
//             a phone held sideways the same; a touch tablet and the desk keep it on every tab
//   2 · P-06  the views switch is 44 under a finger up to 1024; on a phone a group of three or more views is one "View: X ▾" pill whose sheet
//             lists every view with its count and a tick on the current one, a pick going to that view's address; (the pending pass 2026-11-03) views that
//             don't fit take the pill whatever their count — Tasks' two at 390 — and views that fit stay segmented (Tasks' two at 430)
//   3 · P-07  under a finger up to 1024 (a phone held sideways too) the project page draws no Create strip and its ⋮ opens with the Create
//             group (the strip's own links, in order) before the record rows; a mouse at 768 keeps the strip; the LEAD page too since c14 (the pending calls build 2026-11-03)
//             under a finger (REG-2734)
//   4 · P-08  held upright (and a phone held sideways) the Overview's info column is the phone's form across the page above the cards —
//             identity + View details (its sheet holds the sections) — and the cards take the width; a tablet held sideways keeps the 300
//             column; the lead page keeps its column (REG-2734)
//   5 · P-09  the site bar steps off Messages (on Files and Tasks it stays)
//   6 · P-10  Needs your attention on a phone and held upright: the words across the row (title 16, detail 14), the amount at the title's
//             line, ONE verb on its own line — the row's own step first — and its ⋮ holding the rest (a folded verb presses as it did);
//             a tablet held sideways and the desk keep every verb on the row
//   7 · P-11  the phone card: the name wraps (never cut), "n of N · Next: …" from the records over a 4 px bar ("No schedule yet" without
//             milestones), WhatsApp beside the number, the reasons at 14; the summary one row of 44 chips (the same doors); a touch tablet's
//             table Project · Stage · Next milestone · Progress · Members with the ⋮ frozen at the right, remembered apart; five tiles in one
//             row on a tablet; Workload › Contractors on a phone: words, booked sites only (the empty slots from 768 up)
//   8 · ghosts: the page's held ghost draws the new shapes (the compact column and no strip held upright; no action off its view)
//   9 · ≥1025 byte-identical: 1440 and 1025 pixels of the pages these touch against REF (the base build on the same data), when given
//  10 · no page these touch scrolls sideways at 320 or on a phone held sideways
// Run against `next start` on a scratch copy of the demo (DATABASE_URL on the same command) — never local.db. What a visit stamps is put back in
// `finally`. Usage: NODE_PATH=$PWD/node_modules node verify-rp-pk2.cjs <scratch.db> [shotDir] [base]   (env REF=<the base build's URL> for § 9)
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const REPO = process.cwd()
const dir = dirArg || path.join(REPO, 'design-source/verify/responsive-projects/rp-pk2')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || baseArg || 'http://localhost:3893'
const REF = process.env.REF || ''
const esc = (q) => q.replace(/["$`\\]/g, (c) => `\\${c}`)
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${esc(q)}"`).toString().trim()
const json = (q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${esc(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `rp-pk2-${process.pid}-${Date.now()}.sql`); fs.writeFileSync(f, text); try { execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`) } finally { fs.unlinkSync(f) } }
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
let pass = 0, fail = 0
const ok = (cond, name, extra = '') => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, extra) } }
const info = (line) => console.log('  ·', line)

/* what a visit may stamp — kept, compared, and put back where it changed */
const TOUCHED = ['notifications', 'chat_reads', 'floor_plan_seen', 'lead_tasks', 'leads', 'project_updates', 'project_tickets', 'studio_sessions', 'lead_events',
  'settings', 'members', 'maison_questions', 'project_milestones', 'portal_sessions', 'conversation_prefs']
  .filter((t) => sql(`select count(*) from sqlite_master where type='table' and name='${t}'`) === '1')
const kept = TOUCHED.map((t) => [t, json(`select * from ${t}`)])
const putBack = () => {
  let text = 'PRAGMA foreign_keys=OFF;\nBEGIN;\n', n = 0
  for (const [t, rows] of kept) {
    if (JSON.stringify(json(`select * from ${t}`)) === JSON.stringify(rows)) continue
    n++; text += `DELETE FROM ${t};\n`
    for (const r of rows) text += `INSERT INTO ${t} (${Object.keys(r).map((k) => `"${k}"`).join(',')}) VALUES (${Object.values(r).map(lit).join(',')});\n`
  }
  text += 'COMMIT;\n'
  if (n) sqlFile(text)
  return n
}

/* the records the checks read — never a count from another round */
const P = (n) => sql(`select id from projects where number='${n}'`)
const RYAN = P('P-2026-001'), BEN = P('P-2026-002'), MARCUS = P('P-2026-004')
const LEAD = sql(`select l.id from leads l where l.deleted_at is null and l.direct = 0 and not exists (select 1 from projects p where p.lead_id = l.id) and exists (select 1 from lead_assignees a where a.lead_id = l.id) order by l.created_at limit 1`)
/* each live project's milestones, done of all — the card's "n of N" */
const SCHED = Object.fromEntries(json(`select p.number as n, (select count(*) from project_milestones m where m.project_id = p.id and m.deleted_at is null) as total, (select count(*) from project_milestones m where m.project_id = p.id and m.deleted_at is null and m.status = 'done') as done, (p.on_hold_at is not null) as held from projects p where p.deleted_at is null`).map((r) => [r.n, r]))
const PHONES = Object.fromEntries(json(`select p.number as n, l.phone as phone, l.name as name from projects p join leads l on l.id = p.lead_id where p.deleted_at is null`).map((r) => [r.n, r]))
/* (r19 2026-12-03, a deliberate change — REG-8258) the phone card no longer prints its number (it is Project info): its records are found by the project's name */
const NUMBER_OF = Object.fromEntries(json(`select p.number as n, p.name as name from projects p where p.deleted_at is null`).map((r) => [r.name, r.n]))

const PHONE_320 = { viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const SIDEWAYS = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
const UPRIGHT = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const TABLET_SIDE = { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }
const MOUSE_768 = { viewport: { width: 768, height: 1024 } }
const DESK = { viewport: { width: 1440, height: 1024 } }
const DESK_1025 = { viewport: { width: 1025, height: 900 } }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const ctxOf = (o, motion = 'reduce') => b.newContext({ ...o, reducedMotion: motion })
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 1400, base = BASE) => { await p.goto(base + url, { waitUntil: 'networkidle' }); await settle(p, ms) }
  const shot = (p, name) => p.screenshot({ path: path.join(dir, `${name}.png`) })
  const watch = (p, tag) => p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 160)}`))
  const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const box = (l) => l.boundingBox().then((r) => (r ? { x: r.x, y: r.y, w: r.width, h: r.height, r: r.x + r.width, b: r.y + r.height } : null))
  const shown = (l) => l.isVisible().catch(() => false)
  const primary = (p) => p.locator('[data-testid="project-primary"]')
  const ryanHere = (slug) => `/projects/${RYAN}${slug ? `/${slug}` : ''}`
  /* an element's words without its glyphs (a Material Symbols ligature reads as its name) */
  const words = (l) => l.evaluateAll((els) => els.map((e) => { const c = e.cloneNode(true); c.querySelectorAll('.msr, .mso').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim() }))

  try {
    // ── 1 · P-05 — the header's filled action on a phone ─────────────────────────────────────────────────────────────────────────────────
    console.log('1 · P-05 — on a phone the header’s filled action is only where its work is')
    const VIEWS = ['', 'tasks', 'schedule', 'messages', 'money', 'files', 'updates']   // (the standard page 2026-11-25, a deliberate change) the Overview is back; Activity is the ⋮'s popup, no longer a view
    let homeOfPrimary = null
    {
      /* the desk names the action and shows it on every tab (unchanged) */
      const c = await ctxOf(DESK); const p = await c.newPage(); watch(p, 'p05-1440')
      await go(p, ryanHere('tasks'))
      const words = (await primary(p).innerText().catch(() => '')).trim()
      ok(words.length > 0 && await shown(primary(p)), `1440: Ryan's header carries its one filled action on Tasks ("${words}")`)
      await c.close()
      const t = await ctxOf(UPRIGHT); const q = await t.newPage(); watch(q, 'p05-768')
      await go(q, ryanHere('tasks'))
      ok(await shown(primary(q)), '768 touch: a tablet keeps the action in the header on Tasks')
      await t.close()
    }
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'p05-390')
      /* (the standard page 2026-11-25, a deliberate change) on OpenMaison's standard page the Overview's Needs card draws Ryan's step with its verb (round 10's one door a screen:
         no header button there); the Schedule draws no row of it, so on a phone its own view keeps the header's button, as before 24 Nov */
      const where = []
      for (const v of VIEWS) { await go(p, ryanHere(v), 1200); if (await shown(primary(p))) where.push(v) }
      ok(where.length === 1 && where[0] !== '', `390: the action shows on exactly one view, not the Overview (${JSON.stringify(where)}) (the standard page 2026-11-25, a deliberate change)`)
      homeOfPrimary = where[0] ?? null
      if (homeOfPrimary !== null) {
        await go(p, ryanHere(homeOfPrimary))
        const btn = primary(p).locator('button'), stage = p.getByTestId('project-stage'), head = p.locator('[data-testid="project-page"] > header')
        const [bb, sb, hb] = [await box(btn), await box(stage), await box(head)]
        ok(bb && sb && bb.y >= sb.b - 1, `390 ${homeOfPrimary}: on its own line under Stage ▾ (${bb && Math.round(bb.y)} ≥ ${sb && Math.round(sb.b)})`)
        ok(bb && hb && bb.w >= hb.w - 32 - 2, `390 ${homeOfPrimary}: across the header (${bb && Math.round(bb.w)} of ${hb && Math.round(hb.w - 32)})`)
        ok(bb && Math.round(bb.h) === 48, `390 ${homeOfPrimary}: 48 tall (${bb && Math.round(bb.h)})`)
        const lines = await btn.evaluate((e) => { const l = e.querySelector('span[class*="primaryLabel"]') || e; return Math.round(l.getBoundingClientRect().height / (parseFloat(getComputedStyle(l).lineHeight) || 20)) })
        ok(lines === 1, `390 ${homeOfPrimary}: one line of words (${lines})`)
        await shot(p, '01-primary-390')
        const before = new URL(p.url()).pathname
        await btn.tap(); await settle(p, 1400)
        ok(new URL(p.url()).pathname === before, `390: its press works on the view it shows on (${new URL(p.url()).pathname})`)
      }
      await c.close()
    }
    if (homeOfPrimary !== null) {
      const c = await ctxOf(PHONE_320); const p = await c.newPage(); watch(p, 'p05-320')
      await go(p, ryanHere(homeOfPrimary))
      const btn = primary(p).locator('button')
      const bb = await box(btn)
      const lines = await btn.evaluate((e) => { const l = e.querySelector('span[class*="primaryLabel"]') || e; return Math.round(l.getBoundingClientRect().height / (parseFloat(getComputedStyle(l).lineHeight) || 20)) })
      ok(bb && bb.r <= 320 && Math.round(bb.h) === 48 && lines === 1, `320: one line, 48 tall, on the screen (${bb && Math.round(bb.w)}×${bb && Math.round(bb.h)}, ${lines} line)`)
      await shot(p, '01-primary-320')
      await go(p, ryanHere('money'))
      ok(homeOfPrimary === 'money' || !(await shown(primary(p))), '320: Payments carries no action that isn’t its own')
      await c.close()
      const s = await ctxOf(SIDEWAYS); const q = await s.newPage(); watch(q, 'p05-844')
      await go(q, ryanHere(''))
      ok(!(await shown(primary(q))), '844×390: none on the Overview (the brief leads with it)')
      await go(q, ryanHere(homeOfPrimary === 'tasks' ? 'files' : 'tasks'))
      ok(!(await shown(primary(q))), '844×390: none on a view that isn’t its own')
      await go(q, ryanHere(homeOfPrimary))
      ok(await shown(primary(q)), `844×390: shown on its own view (${homeOfPrimary})`)
      await s.close()
    }

    // ── 2 · P-06 — the views switch ──────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('2 · P-06 — one views control that names every view')
    const radios = (p) => p.locator('[data-testid="project-views"] [role="radiogroup"] > [role="radio"]')
    const hOf = async (p) => Math.round((await box(radios(p).first()))?.h ?? 0)
    /* the desk's labels, counts and all — what the phone's sheet must name */
    let deskViews = []
    {
      const c = await ctxOf(DESK); const p = await c.newPage(); watch(p, 'p06-1440')
      await go(p, ryanHere('messages'))
      deskViews = (await radios(p).allInnerTexts()).map((t) => t.trim())
      ok(deskViews.length >= 3 && await hOf(p) === 36, `1440: the Client views stay the segmented switch at 36 (${deskViews.join(' · ')})`)
      await c.close()
    }
    {
      const c = await ctxOf(TABLET_SIDE); const p = await c.newPage(); watch(p, 'p06-1024 touch')
      await go(p, ryanHere('messages'))
      ok(await radios(p).count() === deskViews.length && await hOf(p) === 44, `1024 touch: the switch keeps every view, 44 tall (${await hOf(p)})`)
      await c.close()
    }
    /* (the pending pass 2026-11-03, a deliberate change — REG-4704) held upright, Client's five views ran under the rail's fade — the pill;
       a group that fits (Tasks' two) keeps the switch at 44 */
    {
      const c = await ctxOf(UPRIGHT); const p = await c.newPage(); watch(p, 'p06-768 touch')
      await go(p, ryanHere('messages'))
      const pillWords = (await words(p.locator('[data-testid="project-views"][data-pill] button[aria-haspopup="menu"]')))[0] ?? ''
      /* (the consistency round 2026-11-25, a deliberate change — F1 A3-47) the pill also says what waits in the views it folds: "View: Messages · 1 more" */
      const MORE = (v) => new RegExp(`^View: ${v}( · \\d+ more)?$`)
      ok(await radios(p).count() === 0 && MORE('Messages').test(pillWords), `768 touch: Client's five views don't fit upright — one pill, "${pillWords}" (the pending pass 2026-11-03, a deliberate change) (the consistency round 2026-11-25, a deliberate change)`)
      await go(p, ryanHere('tasks'))   // (the standard page 2026-11-25, a deliberate change) To-dos is its own tab again, with two views
      ok(await radios(p).count() === 2 && await hOf(p) === 44, `768 touch: Tasks' two views fit — the switch, 44 tall (${await hOf(p)}) (the standard page 2026-11-25, a deliberate change)`)
      await c.close()
    }
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'p06-390')
      await go(p, ryanHere('messages'))
      const pill = p.locator('[data-testid="project-views"][data-pill] button[aria-haspopup="menu"]')
      const pillWords = (await words(pill))[0] ?? ''
      /* (the consistency round 2026-11-25, a deliberate change — F1 A3-47) "· 1 more" — (the phone pass's calls, 2026-12-01, a deliberate change —
         REG-7817, q19) a phone's pill says the view alone: "Messages · 1 more"; 768 under a finger keeps "View:" (above) */
      const MORE = (v) => new RegExp(`^${v}( · \\d+ more)?$`)
      ok(await radios(p).count() === 0 && MORE('Messages').test(pillWords), `390: Client's views are one pill — "${pillWords}" (the consistency round 2026-11-25, a deliberate change) (the phone pass's calls, 2026-12-01, a deliberate change)`)
      const pb = await pill.evaluate((e) => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); return { h: r.height, after: a.content !== 'none' ? parseFloat(a.top) : null } })
      ok(pb.h >= 36 && pb.after !== null, '390: the pill is the house ScopePill (36 drawn, its 44 overlay)')
      await pill.tap(); await settle(p, 800)
      const items = p.getByRole('menuitemradio')
      const names = await words(items)
      const want = deskViews.map((t) => { const m = /^(.*?)(?:\s·\s(\d+))?$/.exec(t); return m[2] ? `${m[1]} ${m[2]}` : m[1] })
      /* (the consistency round 2026-11-25, a deliberate change) the views now carry counts (F1's one count set — "Updates · 1"): a row's count is its own
         meta span beside the name, so the words are read without the joining space */
      const bare = (t) => t.replace(/\s+/g, '')
      ok(names.length === deskViews.length && names.every((n, i) => bare(n) === bare(want[i])), `390: the sheet names every view with its count, as the desk's switch (${names.join(' | ')}) (the consistency round 2026-11-25, a deliberate change)`, `want ${want.join(' | ')}`)
      ok(await p.getByRole('menuitemradio', { checked: true }).count() === 1 && /^Messages/.test(await p.getByRole('menuitemradio', { checked: true }).innerText()), '390: the tick is on Messages, the view you are on')
      await shot(p, '02-views-sheet-390')
      await p.getByRole('menuitemradio', { name: /^Issues/ }).tap()
      await p.waitForURL(/\/tickets/, { timeout: 15000 }).catch(() => {}); await settle(p, 1300)
      ok(/\/projects\/[^/]+\/tickets/.test(p.url()) && MORE('Issues').test((await words(p.locator('[data-testid="project-views"] button').first()))[0] ?? ''), '390: a pick goes to its own address, and the pill names it (the consistency round 2026-11-25, a deliberate change)')
      /* (the pending pass 2026-11-03, a deliberate change — REG-4665) whether the views fit decides, not how many: at 390 Tasks' two don't fit
         beside the tools (Compliance sat under the fade) — the pill; where they fit (430) they stay segmented, 44 tall */
      await go(p, ryanHere('tasks'))
      /* (the standard page 2026-11-25, a deliberate change) the To-dos tab's two views again — and since round 10 (the consistency round 2026-11-25, F1) a grouped tab's view switch
         stands on a row of its own above the tools, so at 390 the two fit whole: whether they fit decides (REG-4665) — the switch, 44 tall */
      ok(await radios(p).count() === 2 && await p.locator('[data-testid="project-views"][data-pill]').count() === 0 && await hOf(p) === 44, `390: To-dos’ two views fit their own row — the switch, 44 tall (${await hOf(p)}) (the standard page 2026-11-25, a deliberate change)`)
      await c.close()
      /* (the menu 2026-11-19, a deliberate change) REG-5478: “All to-dos” is wider than “All tasks” — at 430 the two views no longer fit beside the tools (the pill, as at 390); where two views
         stay segmented — an upright touch tablet (REG-4720) — they are 44 tall */
      const w = await ctxOf({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }); const q = await w.newPage(); watch(q, 'p06-768')
      await go(q, ryanHere('tasks'))
      ok(await radios(q).count() === 2 && await hOf(q) === 44, `768 upright: To-dos' two views stay segmented, 44 tall (${await hOf(q)}) (the pending pass 2026-11-03, a deliberate change) (the standard page 2026-11-25, a deliberate change)`)
      await w.close()
    }

    // ── 3 · P-07 — Create in ⋮ under a finger ─────────────────────────────────────────────────────────────────────────────────────────────
    console.log('3 · P-07 — Create lives in ⋮ on a touch tablet (the project’s page only)')
    const strip = (p) => p.locator('[data-testid="project-page"] aside[aria-label="Create"]')
    let deskLinks = []
    {
      const c = await ctxOf(DESK); const p = await c.newPage(); watch(p, 'p07-1440')
      await go(p, ryanHere('tasks'))
      deskLinks = await strip(p).locator('button[aria-label]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')).filter((l) => !/^(Expand|Collapse)/.test(l)))
      ok(await shown(strip(p)) && deskLinks.length >= 7, `1440: the strip stays on the desk (${deskLinks.join(' · ')})`)
      await p.getByRole('button', { name: 'More options' }).first().click(); await settle(p, 600)
      ok(!(await p.locator('[role="menu"] [data-menu-label]', { hasText: 'Create' }).count()), '1440: the desk ⋮ carries no Create group')
      await c.close()
    }
    for (const [tag, o] of [['768 touch', UPRIGHT], ['1024 touch', TABLET_SIDE], ['844×390', SIDEWAYS]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `p07-${tag}`)
      await go(p, ryanHere('tasks'))
      ok(!(await strip(p).count()), `${tag}: no Create strip on the project's page`)
      await p.getByRole('button', { name: 'More options' }).first().tap(); await settle(p, 800)
      const menu = p.locator('[role="menu"]').last()
      const first = (await menu.locator('[data-menu-label]').first().innerText().catch(() => '')).trim()
      const rows = (await menu.getByRole('menuitem').allInnerTexts()).map((t) => t.split('\n')[0].trim())
      const createRows = rows.slice(0, deskLinks.length)
      ok(/^create$/i.test(first) && createRows.every((r, i) => r.toLowerCase() === deskLinks[i].toLowerCase()), `${tag}: ⋮ opens with Create — the strip's links, in its order (${createRows.join(' · ')})`, `strip ${deskLinks.join(' · ')}`)
      ok(rows.length > deskLinks.length, `${tag}: …then the record rows (${rows.slice(deskLinks.length, deskLinks.length + 2).join(' · ')} …)`)
      if (tag === '768 touch') {
        await shot(p, '03-create-in-menu-768')
        await menu.getByRole('menuitem', { name: 'Note' }).first().tap(); await settle(p, 1400)
        ok(/\/notes/.test(p.url()), `768 touch: Create › Note goes where the strip's Note went (${new URL(p.url()).pathname}) (the standard page 2026-11-25, a deliberate change)`)   // Notes & logs is a view again
      }
      await c.close()
    }
    {
      const c = await ctxOf(MOUSE_768); const p = await c.newPage(); watch(p, 'p07-768-mouse')
      await go(p, ryanHere('tasks'))
      ok(await shown(strip(p)), '768 with a mouse: the strip stays (the rule is a finger’s)')
      await c.close()
    }
    if (LEAD) {
      const c = await ctxOf(UPRIGHT); const p = await c.newPage(); watch(p, 'p07-lead')
      await go(p, `/leads/${LEAD}`)
      /* (the pending calls build 2026-11-03, a deliberate change — card c14, REG-4895, reversing REG-4275's "the lead page keeps its strip") the lead's
         page follows the project's rule: no strip under a finger, its ⋮ opens with the Create group */
      ok(!(await shown(p.locator('aside[aria-label="Create"]').first())), '768 touch: a LEAD page draws no Create strip either (c14)')
      await p.getByRole('button', { name: 'More options' }).first().click(); await p.waitForTimeout(400)
      ok((await p.locator('[role="menu"]').first().innerText()).trim().startsWith('Create'), '768 touch: …its ⋮ opens with the Create group (c14)')
      await p.keyboard.press('Escape').catch(() => {})
      ok(!(await p.locator('aside[aria-label="Lead info"][data-compact]').count()) && await shown(p.locator('aside[aria-label="Lead info"]').first()), '768 touch: …and its info column as it was (no compact form)')
      await c.close()
    }

    // ── 4 · P-08 — the Overview held upright ─────────────────────────────────────────────────────────────────────────────────────────────
    console.log('4 · P-08 — a tablet held upright reads the Overview like the phone')
    /* (the standard page 2026-11-25, a deliberate change) the demo's Overview is back with its info column — held upright its phone form (REG-4276), as before 24 Nov */
    const column = (p) => p.locator('[data-testid="project-page"] aside[aria-label="Project info"]')
    for (const [tag, o] of [['768 touch', UPRIGHT], ['768 mouse', MOUSE_768], ['844×390', SIDEWAYS]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `p08-${tag}`)
      await go(p, ryanHere(''))
      const col = await box(column(p)), grid = await box(p.getByTestId('project-overview')), page = await box(p.getByTestId('project-page'))
      ok(await column(p).getAttribute('data-compact') !== null, `${tag}: the column is in its phone form (the standard page 2026-11-25, a deliberate change)`)
      ok(col && page && col.w >= page.w - 2 && grid && grid.y >= col.b - 1, `${tag}: across the page, above the cards (${col && Math.round(col.w)} of ${page && Math.round(page.w)}; cards from ${grid && Math.round(grid.y)})`)
      const stripW = tag === '768 mouse' ? 72 : 0   // a mouse keeps the Create strip (P-07 is a finger's)
      ok(grid && grid.w >= page.w - 2 * 24 - stripW - 2, `${tag}: the cards take the width (${grid && Math.round(grid.w)})`)
      ok(!(await column(p).locator('section[aria-label="Members"]').count()), `${tag}: the sections are not inline`)
      if (tag === '768 touch') {
        await shot(p, '04-overview-768')
        await column(p).getByRole('button', { name: 'View details' }).tap(); await settle(p, 900)
        const sheet = p.getByRole('dialog', { name: 'Project details' })
        ok(await shown(sheet) && await sheet.locator('section[aria-label="Project info"]').count() === 1 && await sheet.locator('section[aria-label="Members"]').count() === 1, '768 touch: View details opens the sheet with the sections (Members, Project info …) (the standard page 2026-11-25, a deliberate change)')
        await shot(p, '04-details-sheet-768'); await p.keyboard.press('Escape'); await settle(p, 500)
        /* the Needs titles keep a reading width (PM-08: ~110 px, five lines) */
        const t = await p.locator('[data-card="needs"] [data-testid^="need-"] [class*="__name"]').first().evaluate((e) => ({ w: e.getBoundingClientRect().width, lines: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) }))
        ok(t.w >= 400 && t.lines <= 2, `768 touch: a Needs title reads across (${Math.round(t.w)} wide, ${t.lines} line${t.lines === 1 ? '' : 's'})`)
      }
      await c.close()
    }
    {
      const c = await ctxOf(TABLET_SIDE); const p = await c.newPage(); watch(p, 'p08-1024')
      await go(p, ryanHere(''))
      const col = await box(column(p))
      ok(await column(p).getAttribute('data-compact') === null && col && Math.round(col.w) === 300, `1024 touch: a tablet held sideways keeps the 300 column (${col && Math.round(col.w)}) (the standard page 2026-11-25, a deliberate change)`)
      await c.close()
    }

    // ── 5 · P-09 — the site bar off Messages ─────────────────────────────────────────────────────────────────────────────────────────────
    console.log('5 · P-09 — the site bar steps off the Messages view')
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'p09-390')
      const bar = () => p.getByTestId('project-site-bar')
      await go(p, ryanHere('messages'))
      ok(!(await bar().count()), '390: no site bar on Messages — the conversation’s composer owns the foot')
      await shot(p, '05-messages-390')
      for (const v of ['files', 'tasks']) { await go(p, ryanHere(v)); ok(await shown(bar()), `390: ${v} keeps the site bar`) }
      await c.close()
    }

    // ── 6 · P-10 — Needs your attention rows ─────────────────────────────────────────────────────────────────────────────────────────────
    console.log('6 · P-10 — the words first, one verb a row')
    const needRows = (p) => p.evaluate(() => [...document.querySelectorAll('[data-card="needs"] [data-testid^="need-"][data-two]')].filter((e) => e.querySelector('[data-row-actions]')).map((e) => {
      const verbs = [...e.querySelectorAll('[data-row-actions] > span > button')], more = e.querySelector('[data-row-actions] [aria-haspopup="menu"]')
      const name = e.querySelector('[class*="__name"]'), till = e.querySelector('[class*="__till"]'), meta = e.querySelector('[class*="__meta"]'), label = e.querySelector('[class*="__label"]')
      const nb = name.getBoundingClientRect(), row = e.getBoundingClientRect()
      return { id: e.getAttribute('data-testid'), verbs: verbs.map((v) => v.textContent.trim()), more: !!more, labelW: label.getBoundingClientRect().width, rowW: row.width,
        nameSize: parseFloat(getComputedStyle(name).fontSize), tillSize: till ? parseFloat(getComputedStyle(till).fontSize) : null,
        metaSize: meta ? parseFloat(getComputedStyle(meta).fontSize) : null, metaTop: meta ? meta.getBoundingClientRect().top : null, metaMid: meta ? meta.getBoundingClientRect().top + meta.getBoundingClientRect().height / 2 : null /* (the standard page 2026-11-25, a deliberate change) */, nameTop: nb.top, nameBottom: nb.bottom,
        verbTop: verbs[0] ? verbs[0].getBoundingClientRect().top : null, verbH: verbs[0] ? e.querySelector('[data-row-actions]').getBoundingClientRect().height : null,
        /* (the consistency round 2026-11-25) where the verb sits beside the words (from 768 up), and its tap box under a finger (22 above and below its middle) */
        labelR: label.getBoundingClientRect().right, verbL: verbs[0] ? verbs[0].getBoundingClientRect().left : null, verbW: verbs[0] ? verbs[0].getBoundingClientRect().width : 0,
        rowMid: row.top + row.height / 2, verbMid: verbs[0] ? verbs[0].getBoundingClientRect().top + verbs[0].getBoundingClientRect().height / 2 : null,   // (the landing 2026-11-25) the verb centred on its row
        hit44: verbs[0] ? (() => { const v = verbs[0], b = v.getBoundingClientRect(), x = b.left + b.width / 2, m = b.top + b.height / 2; /* (the sales demo 2026-12-01, a deliberate change) the demo's Needs card runs past the first screen: a verb whose 44 press isn't wholly on screen can't be read by a point test, so only the rows in view are read */ if (m - 21 < 0 || m + 21 > innerHeight) return true; return [-21, 21].every((dy) => { const at = document.elementFromPoint(x, m + dy); return !!at && (at === v || v.contains(at)) }) })() : false }
    }))
    let deskRows = []
    {
      const c = await ctxOf(DESK); const p = await c.newPage(); watch(p, 'p10-1440')
      await go(p, ryanHere(''))
      deskRows = await needRows(p)
      ok(deskRows.length > 0 && deskRows.every((r) => r.verbs.length === 1) && deskRows.some((r) => r.more), `1440: every row keeps one verb, a second step in its ⋮ (the calm project 2026-11-21, a deliberate change) (${deskRows.map((r) => r.verbs.join('+') + (r.more ? '+⋮' : '')).join(' · ')})`)
      await c.close()
      const t = await ctxOf(TABLET_SIDE); const q = await t.newPage(); watch(q, 'p10-1024')
      await go(q, ryanHere(''))
      ok((await needRows(q)).every((r) => r.verbs.length === 1), '1024 touch: a tablet held sideways keeps one verb a row too (the calm project 2026-11-21, a deliberate change)')
      await t.close()
    }
    const twoKeys = new Set(deskRows.filter((r) => r.more).map((r) => r.id))   // (the calm project 2026-11-21, a deliberate change) the rows whose second step waits in the ⋮ at a desk too
    for (const [tag, o] of [['390', PHONE], ['768 touch', UPRIGHT]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `p10-${tag}`)
      await go(p, ryanHere(''))
      const rows = await needRows(p)
      const folded = rows.filter((r) => twoKeys.has(r.id))
      ok(rows.length > 0 && rows.every((r) => r.verbs.length === 1), `${tag}: every row shows ONE verb (${rows.map((r) => r.verbs.join('+')).join(' · ')})`)
      ok(folded.length > 0 && folded.every((r) => r.more), `${tag}: a row that had two keeps the other in its ⋮ (${folded.length})`)
      ok(rows.every((r, i) => { const d = deskRows.find((x) => x.id === r.id && x.verbs[0] === r.verbs[0]); return !!d || !twoKeys.has(r.id) }), `${tag}: the verb kept is the row's own step (the desk's first)`)
      /* (the consistency round 2026-11-25, a deliberate change — F2 REG-6325, A3-28) from 768 up the verb keeps the row's right end; a phone (and one held
         sideways) folds it under the words: on a phone the words run across the row, held upright they run up to the verb */
      if (tag === '390') ok(rows.every((r) => r.labelW >= r.rowW - 20 - 8 - 16 - 2), `${tag}: the words run across the row (${rows.map((r) => Math.round(r.labelW)).join(' · ')} of ~${Math.round(rows[0]?.rowW ?? 0)})`)
      else ok(rows.every((r) => r.verbL !== null && r.labelR <= r.verbL + 1 && r.labelW >= r.rowW - r.verbW - 20 - 8 - 16 - 16 - 48 - 2), `${tag}: the words run up to the verb at the row's right (${rows.map((r) => `${Math.round(r.labelW)}+${Math.round(r.verbW)}`).join(' · ')} of ~${Math.round(rows[0]?.rowW ?? 0)}) (the consistency round 2026-11-25, a deliberate change)`)
      ok(rows.every((r) => r.nameSize === 16 && (r.tillSize === null || r.tillSize === 14)), `${tag}: title 16, detail 14`)
      /* (the standard page 2026-11-25, a deliberate change) the Overview's Needs card is back on the demo, with its money rows: held upright the verb keeps the row's right, centred on
         the row as at a desk (round 10's A3-28 · REG-6325), and the amount sits with it — centred beside the verb, as at a desk; a phone keeps it on
         the title's line (its verb folds under the words). Round 10's tops had no money row at 768, so this was first read here (a call for Vicky) */
      /* (Vicky's pending calls 2026-11-25, a deliberate change — STD-6, REG-6584) held upright the amount moves to the title's line, as on a phone (Urban
         Home's rows 604 · 627); the verb keeps the row's right end, centred (A3-28, the line below) */
      if (tag === '390') ok(rows.filter((r) => r.metaSize !== null).every((r) => r.metaSize === 14 && Math.abs(r.metaTop - r.nameTop) <= 4), `${tag}: the amount at 14 on the title's line`)
      else ok(rows.filter((r) => r.metaSize !== null).length > 0 && rows.filter((r) => r.metaSize !== null).every((r) => r.metaSize === 14 && Math.abs(r.metaTop - r.nameTop) <= 4), `${tag}: the amount at 14 on the title's line (${rows.filter((r) => r.metaSize !== null).map((r) => Math.round(r.metaTop - r.nameTop)).join(' · ')}) (Vicky's pending calls 2026-11-25, a deliberate change)`)
      if (tag === '390') ok(rows.every((r) => r.verbTop >= r.nameBottom - 1 && r.verbH >= 44), `${tag}: the verb on a line of its own, 44 tall`)
      else ok(rows.every((r) => r.verbMid !== null && Math.abs(r.verbMid - r.rowMid) <= 4 && r.hit44), `${tag}: the verb at the row's right, centred on the row as at a desk, a 44 press under a finger (${rows.map((r) => Math.round((r.verbMid ?? 0) - r.rowMid)).join(' · ')}) (the consistency round 2026-11-25, a deliberate change — the title 16 / detail 14 held upright, REG-6443)`)   // F2 REG-6325, A3-28
      if (tag === '390') {
        await p.locator('[data-card="needs"]').first().scrollIntoViewIfNeeded(); await shot(p, '06-needs-390')
        /* a folded verb presses as it did: an approval's Decline / Send back opens its answer, nothing written */
        const id = folded.find((r) => /approve|more-time|ok/i.test(r.id))?.id ?? folded[0]?.id
        if (id) {
          const row = p.locator(`[data-testid="${id}"]`).first()
          await row.locator('[data-row-actions] [aria-haspopup="menu"]').tap(); await settle(p, 800)
          const items = (await p.getByRole('menuitem').allInnerTexts()).map((t) => t.trim())
          const want = deskRows.find((r) => r.id === id)?.verbs.slice(1) ?? []
          ok(want.every((w) => items.some((i) => i.startsWith(w))), `390: ${id}'s ⋮ holds ${want.join(' · ')} (${items.join(' · ')})`)
          await p.getByRole('menuitem').first().tap(); await settle(p, 900)
          ok(await p.getByRole('dialog').count() > 0 || /\/projects\//.test(p.url()), `390: …and it presses as it did (a dialog or its page)`)
          await shot(p, '06-folded-press-390')
          await p.keyboard.press('Escape'); await settle(p, 500)
        }
      }
      await c.close()
    }

    // ── 7 · P-11 — the listing ───────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('7 · P-11 — the listing on a phone and a tablet')
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'p11-390')
      await go(p, '/projects?scope=all')
      const cards = await p.locator('article[data-kb-row]').evaluateAll((els) => els.map((e) => {
        const name = e.querySelector('[class*="__name"]'), sched = e.querySelector('[data-testid="card-schedule"]'), why = e.querySelector('[data-testid="card-attention"]'), wa = e.querySelector('[data-testid="card-whatsapp"]'), bar = sched?.querySelector('[role="progressbar"]')
        return { name: name.textContent, cut: name.scrollWidth > name.clientWidth + 1 || getComputedStyle(name).textOverflow === 'ellipsis' && getComputedStyle(name).whiteSpace === 'nowrap', line: sched?.querySelector('p')?.textContent ?? null, lineSize: sched ? parseFloat(getComputedStyle(sched.querySelector('p')).fontSize) : null,
          bar: bar ? { h: bar.getBoundingClientRect().height, now: Number(bar.getAttribute('aria-valuenow')) } : null, wa: wa?.getAttribute('href') ?? null, whySize: why ? parseFloat(getComputedStyle(why).fontSize) : null, number: [...e.querySelectorAll('p span')].map((s) => s.textContent).find((t) => /^P-\d{4}-\d{3}$/.test(t)) ?? null }
      }))
      ok(cards.length > 0 && cards.every((k) => !k.cut), `390: every card's name reads whole (${cards.length} cards)`)
      for (const k of cards) k.number = k.number ?? NUMBER_OF[k.name] ?? null
      /* (r19 2026-12-03, a deliberate change — REG-8258) the card's second line is its first attention reason (+ n more), else the hold, else the schedule
         bar — so a card that needs attention, or is on hold, draws no schedule line */
      const bad = cards.filter((k) => { const s = SCHED[k.number]; if (!s) return true; if (k.whySize !== null || s.held) return k.line !== null; return s.total ? !(k.line ?? '').startsWith(`${s.done} of ${s.total} · `) || !k.bar || Math.round(k.bar.h) !== 4 : k.line !== 'No schedule yet' })
      ok(bad.length === 0, `390: the line says done of all and what is next, from the records, over a 4px bar ("${cards.map((k) => k.line).join('" · "')}")`, JSON.stringify(bad))
      ok(cards.some((k) => k.line !== null) && cards.filter((k) => k.line !== null).every((k) => k.lineSize === 14), '390: …at 14')   // (r19 2026-12-03, a deliberate change — REG-8258) the cards that draw the line
      const waBad = cards.filter((k) => { const ph = PHONES[k.number]; const d = (ph?.phone ?? '').replace(/\D/g, ''); return d.length === 8 ? k.wa !== `https://wa.me/65${d}` : k.wa !== null })
      ok(waBad.length === 0, '390: WhatsApp beside each number, wa.me with the client’s', JSON.stringify(waBad))
      ok(cards.filter((k) => k.whySize !== null).length > 0 && cards.filter((k) => k.whySize !== null).every((k) => k.whySize === 14), '390: the reasons it needs attention at 14')
      /* the summary: one row of 44 chips, the same doors */
      const chips = p.locator('[data-testid="project-tiles"] button[data-testid^="tile-"]')
      const cb = await chips.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { id: e.getAttribute('data-testid'), t: r.top, h: r.height } }))
      ok(cb.length > 0 && cb.every((x) => Math.round(x.h) >= 44 && Math.abs(x.t - cb[0].t) <= 1), `390: the summary is one row of 44 chips (${cb.map((x) => `${x.id} ${Math.round(x.h)}`).join(' · ')})`)
      /* (the Projects polish 2026-11-26, a deliberate change — REG-6705) the line also starts with Table · Timeline · Workload (the DS
         SegmentedButton, its own role="group" "View"): the chips are the one ChipRail on it */
      ok(await p.locator('[data-testid="project-tiles"] [role="group"][aria-label="Projects at a glance"]').count() === 1 && await p.locator('[data-testid="project-tiles"] [data-testid="projects-view-pill"]').count() === 1, '390: …on the house ChipRail, after the view switch (the Projects polish 2026-11-26, a deliberate change)')   // (r19 2026-12-03, a deliberate change — PRJ-20: a phone says the view alone, "Table ▾", REG-7817's pill)
      await go(p, '/projects')
      await shot(p, '07-listing-390')
      const waiting = p.getByTestId('tile-waiting')
      if (await waiting.count()) {
        const n = Number(/\d+/.exec(await waiting.innerText())?.[0] ?? -1)
        await waiting.tap(); await settle(p, 900)
        ok(await waiting.getAttribute('aria-pressed') === 'true' && await p.locator('article[data-kb-row]').count() === n, `390: a chip is its scope's door (${n} wait on the client)`)
        await waiting.tap(); await settle(p, 700)
      }
      await c.close()
    }
    {
      const c = await ctxOf(UPRIGHT); const p = await c.newPage(); watch(p, 'p11-768')
      await go(p, '/projects')
      const heads = (await words(p.locator('[role="table"][aria-label="Projects"] [role="columnheader"]'))).map((t) => t.toLowerCase()).filter(Boolean)
      /* (the consistency round 2026-11-25, a deliberate change — L REG-6357, A3-25) held upright the name takes the room (it wraps, never cut) and Next
         milestone opens in Column settings, remembered apart from the tablet held sideways (`om.columns.projects.upright.tablet`) */
      ok(JSON.stringify(heads) === JSON.stringify(['project', 'stage', 'progress', 'members']), `768 touch: the tablet set held upright — ${heads.join(' · ')} (the consistency round 2026-11-25, a deliberate change)`)
      const frame = p.locator('[role="table"][aria-label="Projects"]')
      const fb = await box(frame)
      const kebab = async () => box(frame.locator('[role="row"]').nth(1).getByRole('button', { name: /^More actions for/ }))
      const k0 = await kebab()
      ok(k0 && fb && k0.r <= fb.r + 1 && k0.x >= fb.r - 60, `768 touch: the row's ⋮ at the frame's right edge (${k0 && Math.round(k0.r)} of ${fb && Math.round(fb.r)})`)
      await frame.evaluate((e) => { e.scrollLeft = e.scrollWidth }); await settle(p, 400)
      const k1 = await kebab()
      ok(k1 && k0 && Math.abs(k1.x - k0.x) <= 1, '768 touch: …frozen there while the table scrolls sideways')
      ok(await frame.evaluate((e) => e.hasAttribute('data-at-end')), '768 touch: at the end its shadow steps away (data-at-end)')
      await frame.evaluate((e) => { e.scrollLeft = 0 }); await settle(p, 300)
      const tiles = await p.locator('[data-testid="project-tiles"] > *').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { t: Math.round(r.top), r: r.right } }))
      const tb = await box(p.getByTestId('project-tiles'))
      ok(tiles.length >= 4 && tiles.every((x) => x.t === tiles[0].t), `768: the tiles in one row (${tiles.length})`)
      ok(tb && tiles.every((x) => x.r <= tb.r + 1), '768: …all five on the screen')
      const value = p.getByTestId('tile-value')
      if (await value.count()) { const lines = await value.evaluate((e) => { const v = [...e.querySelectorAll('span')].find((s) => /S\$/.test(s.textContent) && !s.querySelector('span')); return v ? Math.round(v.getBoundingClientRect().height / parseFloat(getComputedStyle(v).lineHeight)) : 0 }); ok(lines === 1, `768: the open value on one line (${lines})`) }
      await shot(p, '07-listing-768')
      /* Column settings brings any column back, remembered for the tablet apart */
      const before = await p.evaluate(() => localStorage.getItem('om.columns.projects'))
      await p.getByRole('button', { name: 'Column settings' }).first().tap(); await settle(p, 900)
      const drawer = p.getByRole('dialog', { name: 'Column settings' })
      await drawer.getByRole('switch', { name: 'Show Number column' }).locator('xpath=ancestor::label[1]').tap(); await settle(p, 600)
      await p.keyboard.press('Escape'); await settle(p, 600)
      const heads2 = (await words(p.locator('[role="table"][aria-label="Projects"] [role="columnheader"]'))).map((t) => t.toLowerCase())
      const saved = await p.evaluate(() => localStorage.getItem('om.columns.projects.upright.tablet'))   // (the consistency round 2026-11-25, a deliberate change — L REG-6357) the upright tablet's own set
      ok(heads2.includes('number') && saved && (await p.evaluate(() => localStorage.getItem('om.columns.projects'))) === before, `768 touch: Column settings brings Number back, remembered for the tablet held upright only (${saved ? 'om.columns.projects.upright.tablet' : 'not saved'}) (the consistency round 2026-11-25, a deliberate change)`)
      await c.close()
    }
    {
      const c = await ctxOf(TABLET_SIDE); const p = await c.newPage(); watch(p, 'p11-1024')
      await go(p, '/projects')
      const fit = await p.locator('[role="table"][aria-label="Projects"]').evaluate((e) => e.scrollWidth - e.clientWidth)
      ok(fit <= 1, `1024 touch: the five columns fit the frame (${fit}px over)`)
      await shot(p, '07-listing-1024')
      await c.close()
    }
    {
      const c = await ctxOf(DESK); const p = await c.newPage(); watch(p, 'p11-1440')
      await go(p, '/projects')
      const heads = (await words(p.locator('[role="table"][aria-label="Projects"] [role="columnheader"]'))).map((t) => t.toLowerCase()).filter(Boolean)
      /* (Vicky's fixes 2026-11-26, a deliberate change — REG-6664) the desk's default set fits 1440 now: Number rests in Column settings, Stage follows
         Project; still the desk's own set and order, not the tablet's five */
      ok(heads.length > 5 && heads[1] === 'stage' && heads[2] === 'members' && heads.includes('contract value') && heads.includes('target end'), `1440: the desk keeps its columns (${heads.slice(0, 4).join(' · ')} …)`)
      await c.close()
    }
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'p11-crew-390')
      await go(p, '/projects?view=workload&of=contractors', 1600)
      /* (the simplify pass 2026-11-02, a deliberate change — SC) a contractor's week of sites opens under its row on a press: the booked rows are
         opened first, then read as before */
      { const ts = p.locator('[data-testid="contractor-row"]:has([data-testid="contractor-block"]) [data-testid="contractor-toggle"]'); for (let i = 0; i < await ts.count(); i++) if ((await ts.nth(i).getAttribute('aria-expanded')) === 'false') { await ts.nth(i).click(); await p.waitForTimeout(150) } }
      const rows = await p.locator('[data-testid="contractor-row"]').evaluateAll((els) => els.map((e) => {
        const bar = e.querySelector('[class*="__bar"]'), blocks = [...e.querySelectorAll('[data-testid="contractor-block"]')], slots = [...(bar?.children ?? [])].filter((x) => x.tagName === 'SPAN' && !x.querySelector('button') && x.getAttribute('aria-hidden') === 'true')
        return { id: e.getAttribute('data-contractor'), jobs: blocks.length, barShown: !!bar && bar.getBoundingClientRect().height > 0, slotsShown: slots.filter((s) => s.getBoundingClientRect().height > 0).length, words: e.querySelector('[data-testid="contractor-load"]')?.textContent ?? '', named: blocks.every((x) => x.textContent.trim().length > 0 && x.getBoundingClientRect().height >= 44) }
      }))
      ok(rows.length > 0 && rows.every((r) => r.slotsShown === 0), `390: no empty slot is drawn (${rows.length} contractors)`)
      ok(rows.filter((r) => !r.jobs).every((r) => !r.barShown && r.words.length > 0), '390: a contractor with nothing booked is its words, no bar')
      ok(rows.filter((r) => r.jobs).length > 0 && rows.filter((r) => r.jobs).every((r) => r.barShown && r.named), '390: booked sites keep their named blocks, 44 tall')
      await p.locator('[data-testid="contractor-lines"]').scrollIntoViewIfNeeded(); await shot(p, '07-contractors-390')
      await c.close()
      const t = await ctxOf(UPRIGHT); const q = await t.newPage(); watch(q, 'p11-crew-768')
      await go(q, '/projects?view=workload&of=contractors', 1600)
      /* (the simplify pass 2026-11-02, a deliberate change — SC) the slots open under a row on a press: every row opened first */
      { const ts = q.locator('[data-testid="contractor-toggle"]'); for (let i = 0; i < await ts.count(); i++) if ((await ts.nth(i).getAttribute('aria-expanded')) === 'false') { await ts.nth(i).click(); await q.waitForTimeout(150) } }
      const slots = await q.locator('[data-testid="contractor-row"] [class*="__slot"]').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height > 0).length)
      ok(slots > 0, `768: the empty slots are drawn from 768 up (${slots})`)
      await t.close()
    }

    // ── 8 · the ghosts draw the new shapes ───────────────────────────────────────────────────────────────────────────────────────────────
    console.log('8 · the held ghost draws the new shapes')
    const held = async (o, url) => {
      const c = await ctxOf(o)
      await c.addInitScript(() => { const og = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : og(t)) })
      const p = await c.newPage()
      await p.goto(BASE + url, { waitUntil: 'load' }).catch(() => {}); await settle(p, 2200)
      return { c, p }
    }
    const ghostOf = (p) => p.evaluate(() => {
      const reveal = [...document.querySelectorAll('[class*="page-reveal-module__"]')].find((e) => [...e.classList].some((c) => /__reveal$/.test(c)))
      const ghost = reveal && [...reveal.children].find((e) => [...e.classList].some((c) => /__ghost$/.test(c)))
      if (!ghost || ghost.getBoundingClientRect().height === 0) return null
      const vis = (e) => !!e && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0
      const compact = ghost.querySelector('[data-compact]'), primary = ghost.querySelector('[class*="project-frame-module__"][class*="__primary"]')
      return { compact: vis(compact), strip: [...ghost.querySelectorAll('[class*="detail-skeleton-module__"][class*="__tools"]')].some(vis), primary: vis(primary) }
    })
    {
      const { c, p } = await held(UPRIGHT, ryanHere(''))
      const g = await ghostOf(p)
      if (g) { ok(g.compact && !g.strip, `768 touch: the Overview's ghost draws the column's phone form and no Create strip (${JSON.stringify(g)}) (the standard page 2026-11-25, a deliberate change)`); await shot(p, '08-ghost-768') }
      else info('768: no held reveal caught — the ghost check is skipped')
      await c.close()
    }
    if (homeOfPrimary !== null) {
      const { c, p } = await held(PHONE, ryanHere(homeOfPrimary === 'tasks' ? 'files' : 'tasks'))
      const g = await ghostOf(p)
      if (g) ok(!g.primary, `390: off its view the ghost draws no filled action either (${JSON.stringify(g)})`)
      else info('390: no held reveal caught — the ghost check is skipped')
      await c.close()
    }

    // ── 9 · ≥1025 byte-identical against the base build ──────────────────────────────────────────────────────────────────────────────────
    console.log('9 · ≥1025 — the desk byte-identical')
    if (!REF) info('no REF (the base build on the same data) — the pixel comparison is skipped; the desk checks above still hold')
    else {
      putBack()   // the same data as REF's: what this probe's own visits stamped goes back first
      const sharp = require('sharp')
      const raw = async (buf) => { const { data, info: i } = await sharp(buf).raw().toBuffer({ resolveWithObject: true }); return { data, w: i.width, h: i.height } }
      const diff = async (a, b2) => { const [x, y] = [await raw(a), await raw(b2)]; if (x.w !== y.w || x.h !== y.h) return Infinity; let n = 0; for (let i = 0; i < x.data.length; i += 4) if (x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2]) n++; return n }
      const PAGES = ['/projects', '/projects?view=workload&of=contractors', ryanHere(''), ryanHere('tasks'), ryanHere('messages'), ryanHere('files'), `/projects/${MARCUS}`, `/projects/${BEN}/updates`, ...(LEAD ? [`/leads/${LEAD}`] : [])]
      for (const [tag, o] of [['1440', DESK], ['1025', DESK_1025]]) {
        const bad = []
        const pair = async (url) => {
          const shots = []
          for (const base of [BASE, REF]) {
            const c = await ctxOf(o); const p = await c.newPage()
            await go(p, url, 2200, base)
            await p.mouse.move(1, 1)
            shots.push(await p.screenshot({ animations: 'disabled', fullPage: true })); await c.close()
          }
          return { n: await diff(shots[0], shots[1]), shots }
        }
        for (const url of PAGES) {
          let r = await pair(url)
          if (r.n) r = await pair(url)   // a page caught mid-crossfade differs by a shade — a difference has to hold on a second take
          if (r.n) { bad.push(`${url} (${r.n} px)`); fs.writeFileSync(path.join(dir, `09-${tag}-${url.replace(/[^a-z0-9]+/gi, '_')}-mine.png`), r.shots[0]); fs.writeFileSync(path.join(dir, `09-${tag}-${url.replace(/[^a-z0-9]+/gi, '_')}-base.png`), r.shots[1]) }
        }
        ok(bad.length === 0, `${tag}: ${PAGES.length} pages pixel-identical to the base build (full page)`, bad.join(' | '))
      }
    }

    // ── 10 · nothing scrolls sideways ────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('10 · no sideways scroll')
    for (const [tag, o] of [['320', PHONE_320], ['844 sideways', SIDEWAYS], ['768 touch', UPRIGHT]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `side-${tag}`)
      const out = []
      for (const url of ['/projects', '/projects?view=workload&of=contractors', ryanHere(''), ryanHere('messages'), ryanHere('tasks'), `/projects/${MARCUS}`]) { await go(p, url, 1200); const s = await sideways(p); if (s > 1) out.push(`${url} ${s}`) }
      ok(out.length === 0, `${tag}: no page scrolls sideways`, out.join(' | '))
      await c.close()
    }
    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  } catch (e) {
    fail++; console.log('  ✗ the run stopped:', String(e).split('\n')[0])
  } finally {
    const n = putBack()
    console.log(`  (put back: ${n} table${n === 1 ? '' : 's'} a visit had stamped)`)
    await b.close()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
