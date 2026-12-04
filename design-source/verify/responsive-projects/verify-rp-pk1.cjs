// Projects (and Finance) on the move — PK1, the house pieces (2026-11-02; Urban Home's UAT rows 604 · 627 · 628 and note P-1, his "build the
// recommendations"). Each check asserts the rule, by a real touch where a finger is the point:
//   1 · P-01 (row 628)  the Maison AI button moves under a finger: a press that travels > 8 px drags it, it settles 16 in from the nearer side of a
//                       phone (24 in from the rail on a tablet, from the screen's edge where a page has no rail) at the height it was let go,
//                       kept under the top bar, resting on its floor when dropped near it; remembered per browser and per size class
//                       (`om.fab.place`); a press that doesn't travel still opens Maison AI; lifted, the phone's tuck slides it past its own
//                       edge; a phone held sideways is a tablet's class; a tablet's card opens beside it; the desk and a mouse at 900 keep the
//                       mock's corner whatever is stored
//   2 · P-01            "Hide this button" in the sheet's foot (≤1024, a finger): hidden with "Maison AI button hidden · Undo"; meanwhile More
//                       carries "Maison AI" (after Settings) and search lists it; the foot reads "Show the button"; the session ends it, the
//                       desk never offers it; an editor's button hides with it
//   3 · P-02            under a finger the button never rests on a control: a phone tucks it (and a tap reaches the control), an upward scroll
//                       mid-page brings it back, a tablet lets the tap through; where the member just dropped it, it stays until the page
//                       scrolls; one holding keyboard focus never leaves; the routes PM-01 measured
//   4 · P-03 (bug fix)  a worded tick under a finger sits at its start edge — Mark done's and Start the project's ticks share one column at the
//                       sheet's gutter, as at the desk; a bare tick stays centred in its 44, a switch keeps its 2 a side; a mouse never sees it
//   5 · P-04            `Row phoneFold` is opt-in: no row without it changes (the Overview's Needs rows keep their verbs on the row at 390);
//                       a row that opts in on a phone shows one verb and its ⋮ holds the rest (checked once a page passes it — PK2 · PK4)
//   6 · ≥1025           byte-identical: 1440 and 1025 pixels of the pages these touch against REF (the base build on the same data), when given
//   7 · no page these touch scrolls sideways at 320 or on a phone held sideways
// Run against `next start` on a scratch copy of the demo (DATABASE_URL on the same command) — never local.db. What a visit stamps is put back in
// `finally`. Usage: NODE_PATH=$PWD/node_modules node verify-rp-pk1.cjs <scratch.db> [shotDir] [base]   (env REF=<the base build's URL> for § 6)
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const REPO = process.cwd()
const dir = dirArg || path.join(REPO, 'design-source/verify/responsive-projects/rp-pk1')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || baseArg || 'http://localhost:3891'
const REF = process.env.REF || ''
const esc = (q) => q.replace(/["$`\\]/g, (c) => `\\${c}`)
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${esc(q)}"`).toString().trim()
const json = (q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${esc(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `rp-pk1-${process.pid}-${Date.now()}.sql`); fs.writeFileSync(f, text); try { execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`) } finally { fs.unlinkSync(f) } }
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
let pass = 0, fail = 0
const ok = (cond, name, extra = '') => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, extra) } }
const info = (line) => console.log('  ·', line)

/* what a visit may stamp — kept, compared, and put back where it changed */
const TOUCHED = ['notifications', 'chat_reads', 'floor_plan_seen', 'lead_tasks', 'leads', 'project_updates', 'project_tickets', 'studio_sessions', 'lead_events',
  'settings', 'members', 'maison_questions', 'project_milestones', 'portal_sessions']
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
const RYAN = P('P-2026-001'), MARCUS = P('P-2026-004')
const OPEN_MILESTONE = sql(`select id from project_milestones where project_id='${RYAN}' and deleted_at is null and status in ('in_progress','not_started','blocked') order by case status when 'in_progress' then 0 else 1 end, position limit 1`)
const QUOTE = sql(`select id from quotes where deleted_at is null and kind='quote' order by updated_at desc limit 1`)
const SEARCH_OPENS = fs.readFileSync(path.join(REPO, 'components/shell/global-search.tsx'), 'utf8').includes("'#maison-ai'")

const PHONE_320 = { viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const SIDEWAYS = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
const UPRIGHT = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const TABLET_SIDE = { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }
const MOUSE_900 = { viewport: { width: 900, height: 900 } }
const DESK = { viewport: { width: 1440, height: 1024 } }
const DESK_1025 = { viewport: { width: 1025, height: 900 } }
const FAB = '[data-maison-fab]'

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const ctxOf = (o, motion = 'reduce') => b.newContext({ ...o, reducedMotion: motion })
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  /* (To-dos round 2 2026-11-20, a deliberate change) the button's places are read over To-dos as this probe drew it — the list ungrouped (D3's Grouped by due date puts the
     phone's group heads, each with its fold, where the button rests, and the button rightly tucks for them — REG-4049) */
  const TASKS = '/tasks?group=none'
  const go = async (p, url, ms = 1400, base = BASE) => { await p.goto(base + url, { waitUntil: 'networkidle' }); await settle(p, ms) }
  const shot = (p, name) => p.screenshot({ path: path.join(dir, `${name}.png`) })
  const watch = (p, tag) => p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 160)}`))
  const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  /* the button: its box as drawn (transforms in), its place as laid out (left · top), and its marks */
  const fab = (p) => p.evaluate((sel) => {
    const e = document.querySelector(sel); if (!e) return null
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e)
    return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, vw: innerWidth, vh: innerHeight, shown: cs.display !== 'none' && Number(cs.opacity) > 0.5 && r.right > 0 && r.left < innerWidth && r.top < innerHeight && r.bottom > 0,
      display: cs.display, side: e.getAttribute('data-side'), lifted: e.hasAttribute('data-lifted'), aside: e.getAttribute('data-aside'), tucked: e.hasAttribute('data-tucked'),
      left: parseFloat(cs.left), top: parseFloat(cs.top), right: cs.right, bottom: cs.bottom, margin: cs.marginBottom, events: cs.pointerEvents }
  }, FAB)
  const stored = (p) => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('om.fab.place') || '{}') } catch { return {} } })
  const dockTop = (p) => p.evaluate(() => { const d = document.querySelector('nav[aria-label="Primary"]'); const r = d && d.getBoundingClientRect(); return r && r.height ? r.top : innerHeight })
  /* (the phone pass 2026-11-29, a deliberate change — REG-7203) the button's floor is the dock, or a page's declared foot above it (To-dos' pinned
     quick add): it rests 16 above whichever is higher */
  const floorTop = (p) => p.evaluate(() => {
    const d = document.querySelector('nav[aria-label="Primary"]'), r = d && d.getBoundingClientRect(); let top = r && r.height ? r.top : innerHeight
    if (document.body.hasAttribute('data-om-page-foot')) for (const f of document.querySelectorAll('[data-page-foot]')) { if (f.closest('[role="dialog"]')) continue; const b = f.getBoundingClientRect(); if (b.height && b.bottom >= innerHeight - 96 && b.top < innerHeight) top = Math.min(top, b.top) }
    return top
  })
  const railRight = (p) => p.evaluate(() => { const d = document.querySelector('nav[aria-label="Workspace"]'); const r = d && d.getBoundingClientRect(); return r && r.width ? r.right : 0 })
  /* a finger: touchStart → n moves → touchEnd, through the browser's own touch input (pointer events and the click it makes) */
  const touch = async (p, from, to, steps = 12) => {
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y }] })
    for (let i = 1; i <= steps; i++) { const t = i / steps; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }] }); await p.waitForTimeout(16) }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await cdp.detach()
  }
  const centre = (f) => ({ x: f.x + f.w / 2, y: f.y + f.w / 2 })
  const sheetOpen = (p) => p.getByTestId('maison-sheet').isVisible().catch(() => false)
  const cardOpen = (p) => p.locator('[role="dialog"][aria-label="Maison AI suggestions"]').isVisible().catch(() => false)
  /* closing the sheet hands focus back to the button (the house focus contract) — and a button holding focus never leaves; the probe's
     finger moves on, so the focus is let go as a tap elsewhere would */
  const closeSheet = async (p) => { await p.keyboard.press('Escape'); await settle(p, 600); await p.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); await settle(p, 300) }

  try {
    // ── 1 · P-01 — drag to either edge ─────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('1 · P-01 (row 628) — the button moves under a finger')
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'drag-390')
      await go(p, TASKS)
      /* (the phone pass 2026-11-29, a deliberate change — REG-7203) the button rides 16 above To-dos' pinned quick add, over the list's ⋮ column,
         where it rightly tucks for a card's ⋮ (REG-4049) — at the page's end the clearance under the last card is clear */
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(p, 900)
      let f = await fab(p)
      const dock = await floorTop(p)
      ok(f.shown && Math.round(f.vw - f.r) === 16 && Math.abs(dock - 16 - f.b) <= 1 && !f.side, `390: at rest at the mock's place — 16 in from the right, 16 above its floor (the dock, or the page's declared foot) (${Math.round(f.vw - f.r)} · ${Math.round(dock - f.b)}) (the phone pass 2026-11-29, a deliberate change)`)
      /* a press that doesn't travel is a tap; a 5 px wobble too */
      await touch(p, centre(f), { x: centre(f).x - 4, y: centre(f).y - 3 }, 3); await settle(p, 900)
      ok(await sheetOpen(p), '390: a press that travels under 8 px is a tap — Maison AI opens')
      await closeSheet(p)
      f = await fab(p)
      /* (To-dos round 2 2026-11-20, a deliberate change) the toolbar is a line taller (Grouped by …), so a fixed 420 put the button over the first card's ring — a control, which it
         rightly tucks for after a reload (REG-4049). It is dropped beside the first card's client line instead: nothing to press there, at any height */
      /* (the phone pass 2026-11-29, a deliberate change) read at the page's end: the last client line in sight */
      const forY = await p.evaluate(() => { const es = [...document.querySelectorAll('[data-testid="task-card-for"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.top > 120 && r.bottom < innerHeight - 160 }); const r = es[es.length - 1].getBoundingClientRect(); return Math.round(r.top + r.height / 2) })
      const drop = { x: 60, y: forY }
      await touch(p, centre(f), drop); await settle(p, 900)
      f = await fab(p)
      ok(f.side === 'left' && Math.round(f.x) === 16, `390: dropped on the left half, it settles 16 in from the left edge (${Math.round(f.x)})`)
      ok(Math.abs(centre(f).y - drop.y) <= 2 && f.lifted, `390: at the height it was let go (${Math.round(centre(f).y)} for ${drop.y})`)
      const fFloor = await floorTop(p)   // (r19 2026-12-03) the floor it was let go above
      ok(!(await sheetOpen(p)), '390: the drop is not a press — Maison AI stays closed')
      const s1 = await stored(p)
      ok(s1.phone?.side === 'left' && s1.phone.y > 0 && !s1.tablet, `390: remembered for the phone only — om.fab.place ${JSON.stringify(s1)}`)
      await shot(p, '01-390-left')
      /* lifted, the tuck slides it past its own edge, and it comes back on the way up — (the phone pass 2026-11-29, a deliberate change) from the
         list's top, since the checks above stood at its end */
      await p.evaluate(() => window.scrollTo(0, 0)); await settle(p, 900)
      await p.evaluate(() => window.scrollBy(0, 400)); await settle(p, 900)
      const down = await fab(p)
      ok(down.tucked && down.r <= 0, `390: scrolling down tucks it out past its left edge, not down across the page (right edge ${Math.round(down.r)})`)
      await p.evaluate(() => window.scrollBy(0, -200)); await settle(p, 900)
      const up = await fab(p)
      /* (r19 2026-12-03, a deliberate change — F-4, the one bottom inset) its place is kept from its floor (`--om-inset-bottom`: the dock, or the pinned
         quick add mid-list), so it comes back at the same height above whichever floor the list stands on now */
      const upFloor = await floorTop(p)
      ok(!up.tucked && Math.round(up.x) === 16 && Math.abs((upFloor - up.b) - (fFloor - f.b)) <= 1, '390: scrolling up brings it back to its place (its height above the floor) (r19 2026-12-03, a deliberate change)', JSON.stringify({ up: { x: up.x, b: up.b, floor: upFloor, tucked: up.tucked }, f: { x: f.x, b: f.b, floor: fFloor } }))
      await go(p, TASKS)
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(p, 900)   // (the phone pass 2026-11-29, a deliberate change) where it was dropped: the list's end
      const again = await fab(p)
      ok(again.side === 'left' && Math.abs(again.y - f.y) <= 1, `390: a reload keeps the place (${Math.round(again.x)} · ${Math.round(again.y)})`)
      /* dropped near the top: kept under the top bar + 16 */
      await touch(p, centre(again), { x: 300, y: 20 }); await settle(p, 900)
      const top = await fab(p)
      const bar = await p.evaluate(() => { const h = document.querySelector('header'); const r = h && h.getBoundingClientRect(); return r ? r.bottom : 0 })
      ok(!top.side && Math.round(top.vw - top.r) === 16 && top.y >= bar + 16 - 1, `390: dropped at the top on the right half — 16 in from the right, kept 16 under the top bar (${Math.round(top.y)} ≥ ${Math.round(bar + 16)})`)
      /* dropped near its floor: it rests on the floor, as the mock draws it */
      const floorAt = await floorTop(p)   // (the phone pass 2026-11-29, a deliberate change) the page's foot when it declares one
      await touch(p, centre(top), { x: 340, y: floorAt - 30 }); await settle(p, 900)
      const floor = await fab(p)
      ok(!floor.lifted && Math.abs(floorAt - 16 - floor.b) <= 1 && Math.round(floor.vw - floor.r) === 16, `390: dropped within 24 of its floor, it rests on it (${Math.round(floorAt - floor.b)} above its floor)`)
      ok((await stored(p)).phone?.y === 0, '390: the floor is remembered as y 0')
      await c.close()
    }
    {
      /* the spring: without reduced motion the drop travels to its place and lands there */
      const c = await ctxOf(PHONE, 'no-preference'); const p = await c.newPage(); watch(p, 'spring-390')
      await go(p, TASKS)
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(p, 900)   // (the phone pass 2026-11-29, a deliberate change) at rest clear of the cards' ⋮
      const f = await fab(p)
      await touch(p, centre(f), { x: 120, y: 380 }); await p.waitForTimeout(60)
      const mid = await fab(p)
      await settle(p, 1400)
      const end = await fab(p)
      ok(mid.x > 20 && Math.round(end.x) === 16 && !(await p.evaluate((s) => document.querySelector(s).hasAttribute('data-dragging'), FAB)), `390 (motion on): it springs from where it was let go (${Math.round(mid.x)}) to its place (${Math.round(end.x)})`)
      await c.close()
    }
    for (const [tag, o] of [['768 upright', UPRIGHT], ['844 sideways', SIDEWAYS], ['1024 sideways', TABLET_SIDE]]) {
      const c = await ctxOf(o); await c.addInitScript(() => { try { if (!localStorage.getItem('om.fab.seeded')) { localStorage.setItem('om.fab.place', JSON.stringify({ phone: { side: 'left', y: 200 } })); localStorage.setItem('om.fab.seeded', '1') } } catch { /* */ } })
      const p = await c.newPage(); watch(p, `drag-${tag}`)
      /* (the phone pass 2026-11-29, a deliberate change — REG-7203) To-dos' quick add is a declared foot: at the page's end it lifts the button onto the
         last row's ⋮ — the tablet's place is read on Projects, whose end is clear */
      await go(p, '/projects')
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(p, 900)   // a touch tablet shows it at the page's end
      let f = await fab(p)
      ok(f.shown && !f.side && Math.round(f.vw - f.r) === 24, `${tag}: a phone's stored place doesn't move a tablet's button — 24 in from the right (${Math.round(f.vw - f.r)})`)
      await touch(p, centre(f), { x: 120, y: Math.round(f.vh * 0.45) }); await settle(p, 900)
      f = await fab(p)
      const rail = await railRight(p)
      ok(f.side === 'left' && Math.round(f.x - rail) === 24 && f.shown, `${tag}: dropped left, it rests 24 in from the rail beside the page (${Math.round(f.x - rail)} past ${Math.round(rail)})`)
      ok((await stored(p)).tablet?.side === 'left', `${tag}: remembered as the tablet's place`)
      /* the card opens beside it */
      await p.locator(`${FAB} button`).tap(); await settle(p, 800)
      const card = await p.evaluate(() => { const d = document.querySelector('[role="dialog"][aria-label="Maison AI suggestions"]'); if (!d) return null; const r = d.getBoundingClientRect(); return { x: r.left, b: r.bottom, t: r.top } })
      /* (r19 2026-12-03, a deliberate change — REG-8033) a phone held sideways is a phone: Maison AI opens as the phone's bottom sheet there (the button keeps the tablet's place) */
      if (tag === '844 sideways') ok(card && card.x <= 1 && card.b >= f.vh - 1, `${tag}: Maison AI opens as the phone's sheet, on the screen's foot (${card && Math.round(card.x)} · ${card && Math.round(card.b)}) (r19 2026-12-03, a deliberate change)`)
      else ok(card && Math.abs(card.x - f.x) <= 1 && (card.b <= f.y - 11 || card.t >= f.b + 11), `${tag}: Maison AI's card opens beside the button, on its side (${card && Math.round(card.x)} · the button at ${Math.round(f.x)})`)
      if (tag === '768 upright') await shot(p, '01-768-left-card')
      await closeSheet(p)
      await c.close()
    }
    for (const [tag, o] of [['1440', DESK], ['900 mouse', MOUSE_900]]) {
      const c = await ctxOf(o); await c.addInitScript(() => { try { localStorage.setItem('om.fab.place', JSON.stringify({ phone: { side: 'left', y: 300 }, tablet: { side: 'left', y: 300 } })) } catch { /* */ } })
      const p = await c.newPage(); watch(p, `desk-${tag}`)
      await go(p, TASKS)
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(p, 1400)   // (To-dos round 2 2026-11-20, a deliberate change) at 900 a row's Due date (D7) sits under the corner mid-list; at the page's end nothing does
      const f = await fab(p)
      ok(f.shown && !f.side && f.right === '24px' && f.bottom === '24px' && f.margin === '0px', `${tag}: the mock's corner, 24 · 24, whatever is stored (${f.right} · ${f.bottom} · lift ${f.margin})`)
      await p.mouse.move(centre(f).x, centre(f).y); await p.mouse.down(); await p.mouse.move(200, 300, { steps: 8 }); await p.mouse.up(); await settle(p, 600)
      const g = await fab(p)
      ok(Math.abs(g.x - f.x) < 1 && Math.abs(g.y - f.y) < 1, `${tag}: a mouse doesn't carry it`)
      await c.close()
    }

    // ── 2 · P-01 — hide for the session ────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('2 · P-01 — hide it for this session')
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'hide-390')
      /* (the phone pass 2026-11-29, a deliberate change — REG-7203) on To-dos the button rides above the pinned quick add, over the cards' ⋮ where it
         tucks (REG-4049): it is pressed where it rests clear, at the list's end */
      const toRest = async (q) => { await q.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(q, 900) }
      await go(p, TASKS); await toRest(p)
      await p.locator(`${FAB} button`).tap(); await settle(p, 800)
      const rows = await p.locator('[role="dialog"]').filter({ has: p.getByTestId('maison-sheet') }).locator('button').allInnerTexts()
      const hi = rows.findIndex((t) => /Hide this button/.test(t)), re = rows.findIndex((t) => /Reset prototype to base/.test(t))
      /* (r19 2026-12-03, a deliberate change — REG-8197) Reset prototype to base moved to the studio menu's Demo group: the sheet's foot offers Hide this button alone */
      ok(hi >= 0 && re < 0, `390: the sheet's foot offers "Hide this button" — Reset lives in the studio menu (r19 2026-12-03, a deliberate change)`, rows.join(' · '))
      await p.getByTestId('maison-fab-hide').tap(); await settle(p, 900)
      let f = await fab(p)
      const snack = await p.locator('[data-om-snackbar]').first().innerText().catch(() => '')
      ok(f.display === 'none' && !(await sheetOpen(p)), '390: hidden — the button is gone and the sheet closed')
      ok(/Maison AI button hidden/.test(snack) && /Undo/.test(snack), `390: the house snackbar says so, with Undo ("${snack.replace(/\s+/g, ' ').trim()}")`)
      ok(await p.evaluate(() => sessionStorage.getItem('om.fab.hidden')) === '1', '390: kept for the session (sessionStorage)')
      await shot(p, '02-390-hidden')
      await p.locator('[data-om-snackbar]').getByRole('button', { name: 'Undo' }).tap(); await settle(p, 700)
      ok((await fab(p)).display !== 'none', '390: Undo puts it back')
      await p.locator(`${FAB} button`).tap(); await settle(p, 800)
      await p.getByTestId('maison-fab-hide').tap(); await settle(p, 900)
      await p.locator('nav[aria-label="Primary"] button[aria-haspopup="dialog"]').tap(); await settle(p, 800)
      const more = await p.getByRole('dialog', { name: 'More' }).locator('a, button').allInnerTexts()
      /* (the menu 2026-11-19, a deliberate change) REG-5476: Settings left More for the You sheet — Maison AI follows the places, before View as */
      const mi = more.findIndex((t) => /(^|\n)Maison AI$/.test(t.trim()))
      const vi = more.findIndex((t) => /View as/.test(t))
      /* (One Settings 2026-11-28, a deliberate change) REG-7100 · 7104: Company's item reads Settings now — More holds that one row (the menu's place), never a second */
      /* (r19 2026-12-03, a deliberate change — REG-8208) More holds places: View as is the You sheet's — Maison AI is More's last row, after the places */
      ok(mi >= 0 && mi === more.length - 1 && vi < 0 && more.filter((t) => /(^|\n)Settings$/.test(t.trim())).length <= 1, '390: while hidden, More carries "Maison AI" after the places, last (r19 2026-12-03, a deliberate change)', more.map((t) => t.trim().split('\n').pop()).join(' · '))
      await shot(p, '02-390-more')
      await p.getByTestId('more-maison-ai').tap(); await settle(p, 900)
      ok(await sheetOpen(p), '390: More › Maison AI opens the page’s sheet')
      ok(await p.getByTestId('maison-fab-show').isVisible() && !(await p.getByTestId('maison-fab-hide').isVisible().catch(() => false)), '390: its foot reads "Show the button"')
      await closeSheet(p)
      await go(p, '/leads')
      ok((await fab(p)).display === 'none', '390: still hidden on the next page')
      await p.getByRole('button', { name: 'Search', exact: true }).first().tap(); await settle(p, 600)
      await p.getByRole('combobox', { name: 'Search the studio' }).fill('maison ai'); await settle(p, 1000)
      const hit = p.getByRole('dialog', { name: 'Search' }).getByRole('option').filter({ hasText: 'Maison AI' }).first()
      ok(await hit.isVisible().catch(() => false), '390: search lists "Maison AI"')
      if (SEARCH_OPENS) {
        await hit.tap(); await settle(p, 1000)
        ok(await sheetOpen(p), '390: search’s "Maison AI" opens the sheet over the page')
        await closeSheet(p)
      } else { info('search’s row opens the sheet once global-search.tsx answers `#maison-ai` (PK1 request R-1) — not yet in this tree'); await p.keyboard.press('Escape'); await settle(p, 400) }
      if (QUOTE) {
        await go(p, `/quotes/${QUOTE}`, 1800)
        const ed = await fab(p)
        ok(!ed || ed.display === 'none', '390: an editor’s own button hides with it (the quote)')
      }
      await go(p, TASKS)
      await p.locator('nav[aria-label="Primary"] button[aria-haspopup="dialog"]').tap(); await settle(p, 800)
      await p.getByTestId('more-maison-ai').tap(); await settle(p, 900)
      await p.getByTestId('maison-fab-show').tap(); await settle(p, 900)
      ok((await fab(p)).display !== 'none' && await p.evaluate(() => sessionStorage.getItem('om.fab.hidden')) === null, '390: "Show the button" brings it back')
      await p.locator('nav[aria-label="Primary"] button[aria-haspopup="dialog"]').tap(); await settle(p, 800)
      ok(await p.getByTestId('more-maison-ai').count() === 0, '390: …and More no longer carries Maison AI')
      await p.keyboard.press('Escape'); await settle(p, 400)
      /* the session ends it */
      await toRest(p)
      await p.locator(`${FAB} button`).tap(); await settle(p, 800); await p.getByTestId('maison-fab-hide').tap(); await settle(p, 700)
      const c2 = await ctxOf(PHONE); const p2 = await c2.newPage(); await go(p2, TASKS)
      ok((await fab(p2)).display !== 'none', '390: a new session shows it again')
      await c2.close(); await c.close()
    }
    for (const [tag, o] of [['768 upright', UPRIGHT], ['1440', DESK]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `foot-${tag}`)
      await go(p, tag === '1440' ? TASKS : '/projects')   // (the phone pass 2026-11-29, a deliberate change) a touch tablet's on Projects, whose end is clear (To-dos' quick add lifts it onto the last row)
      if (tag !== '1440') { await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(p, 900) }
      await (tag === '1440' ? p.locator(`${FAB} button`).click() : p.locator(`${FAB} button`).tap()); await settle(p, 800)
      const hide = await p.getByTestId('maison-fab-hide').isVisible().catch(() => false)
      ok(tag === '1440' ? !hide && await cardOpen(p) : hide, tag === '1440' ? '1440: the desk’s card keeps its foot — no Hide row' : `${tag}: a touch tablet’s card offers it too`)
      await c.close()
    }

    // ── 3 · P-02 — never at rest on a control under a finger ───────────────────────────────────────────────────────────────────────────
    console.log('3 · P-02 — under a finger it never rests on a control')
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'aside-390')
      /* the rule, on a control put exactly under its resting place — (the phone pass 2026-11-29, a deliberate change) on Finance, where its resting
         place is clear: on To-dos it rides above the pinned quick add, over the cards' ⋮, and is tucked before the probe's own control comes */
      await go(p, '/finance')
      const f = await fab(p)
      await p.evaluate((b) => { const x = document.createElement('button'); x.textContent = 'Under'; x.setAttribute('data-probe-under', ''); x.style.cssText = `position:fixed;left:${b.x - 8}px;top:${b.y - 8}px;width:${b.w + 16}px;height:${b.w + 16}px;z-index:89`; document.body.appendChild(x); x.addEventListener('click', () => { x.dataset.pressed = '1' }) }, f)
      await settle(p, 1500)
      const g = await fab(p)
      ok(g.aside === 'tuck' && !g.shown && g.events === 'none', `390: a control under its resting place tucks it — out of sight, no press (aside ${g.aside})`)
      await p.touchscreen.tap(centre(f).x, centre(f).y); await settle(p, 500)
      ok(await p.evaluate(() => document.querySelector('[data-probe-under]').dataset.pressed === '1') && !(await sheetOpen(p)), '390: a tap there reaches the control')
      /* (the pending pass 2026-11-03, a deliberate change — B-H1, REG-4660) KEYBOARD focus holds it, not any focus: a script's focus after a tap
         (the house focus contract handing it back) no longer does; a Tab onto the button still does */
      await p.evaluate(() => { const x = document.querySelector('[data-probe-under]'); x.focus() }); await p.evaluate((s) => document.querySelector(`${s} button`).focus(), FAB); await settle(p, 1200)
      ok(!(await fab(p)).shown, '390: a focus that isn’t keyboard focus (a script’s, after a tap) no longer holds it (the pending pass 2026-11-03, a deliberate change)')
      await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await settle(p, 1200)
      ok(await p.evaluate((s) => document.querySelector(`${s} button`).matches(':focus-visible'), FAB) && (await fab(p)).shown, '390: one holding keyboard focus stays (the pending pass 2026-11-03, a deliberate change: a Tab onto it)')
      await p.evaluate(() => document.activeElement && document.activeElement.blur()); await settle(p, 1200)
      await p.evaluate(() => window.scrollBy(0, 500)); await settle(p, 700); await p.evaluate(() => window.scrollBy(0, -200)); await settle(p, 1300)
      ok((await fab(p)).shown, '390: an upward scroll mid-page brings it back (the member reaching for it)')
      await p.evaluate(() => window.scrollTo(0, 0)); await settle(p, 1300)
      ok(!(await fab(p)).shown, '390: back at the top, the control under it tucks it again')
      await p.evaluate(() => document.querySelector('[data-probe-under]').remove()); await settle(p, 1300)
      ok((await fab(p)).shown, '390: nothing under it — back in sight')
      /* dropped over a control by the member: it stays there until the page scrolls */
      const h = await fab(p)
      /* (the Leads round's landing 2026-11-02, a deliberate change — P-02 counts a control the button would hide, a quarter or more of it) the
         landing control is one it hides where it is dropped (64 square under its 48), not a 120 square it only overlaps */
      await p.evaluate(() => { const x = document.createElement('button'); x.textContent = 'Landing'; x.setAttribute('data-probe-land', ''); x.style.cssText = 'position:fixed;left:8px;top:388px;width:64px;height:64px;z-index:89'; document.body.appendChild(x) })
      await touch(p, centre(h), { x: 50, y: 420 }); await settle(p, 1500)
      const dropped = await fab(p)
      ok(dropped.shown && dropped.side === 'left', '390: dropped by the member over a control, it stays where they put it')
      await p.evaluate(() => window.scrollBy(0, 300)); await settle(p, 900); await p.evaluate(() => window.scrollTo(0, 0)); await settle(p, 1300)
      ok(!(await fab(p)).shown, '390: …until the page scrolls — then the rule holds')
      await c.close()
    }
    {
      const c = await ctxOf(UPRIGHT); const p = await c.newPage(); watch(p, 'aside-768')
      await go(p, '/projects')   // (the phone pass 2026-11-29, a deliberate change) its end is clear — To-dos' quick add lifts the button onto the last row
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(p, 900)
      const f = await fab(p)
      await p.evaluate((b) => { const x = document.createElement('a'); x.href = '#under'; x.textContent = 'Under'; x.style.cssText = `position:fixed;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.w}px;z-index:89`; document.body.appendChild(x) }, f)
      await settle(p, 1500)
      const g = await fab(p)
      ok(g.aside === 'pass' && g.events === 'none', `768 upright: a link under it — a touch tablet lets the tap through (aside ${g.aside})`)
      await c.close()
    }
    {
      /* the routes PM-01 measured: at rest, a button in sight has no control under its centre */
      const ROUTES = [[`/projects/${RYAN}`, 'overview'], [`/projects/${RYAN}/schedule`, 'schedule'], [`/projects/${RYAN}/floor-plan`, 'floor plan'], [`/projects/${RYAN}/choices`, 'choices'], [`/projects/${MARCUS}`, 'Marcus'], [`/projects/${RYAN}/compliance`, 'compliance'], [`/projects/${RYAN}/money`, 'payments']]
      for (const [o, w] of [[PHONE, 390], [PHONE_320, 320]]) {
        const c = await ctxOf(o); const p = await c.newPage(); watch(p, `pm01-${w}`)
        const bad = []
        for (const [url, name] of ROUTES) {
          await go(p, url, 1800)
          const r = await p.evaluate((sel) => {
            const e = document.querySelector(sel); const b = e.getBoundingClientRect(), cs = getComputedStyle(e)
            const shown = cs.display !== 'none' && Number(cs.opacity) > 0.5 && b.top < innerHeight && b.bottom > 0
            if (!shown) return { shown, under: null }
            const CONTROL = 'button, a[href], input, textarea, select, [role="button"], [role="link"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"]'
            const hit = document.elementsFromPoint(b.left + b.width / 2, b.top + b.height / 2).find((n) => !e.contains(n))
            const ctl = hit && hit.closest(CONTROL)
            /* (the Leads round's landing 2026-11-02, a deliberate change) a control it would hide — a quarter or more of it under the button; a
               whole card or row whose corner it rests on stays reachable */
            const r = ctl && ctl.getBoundingClientRect()
            const share = r && r.width * r.height > 0 ? Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top)) / (r.width * r.height) : 0
            return { shown, under: ctl && share >= 0.25 && !ctl.closest('[role="dialog"], [data-om-snackbar]') ? (ctl.getAttribute('aria-label') || ctl.textContent || ctl.tagName).trim().slice(0, 40) : null }
          }, FAB)
          if (r.under) bad.push(`${name}: ${r.under}`)
        }
        ok(bad.length === 0, `${w}: on the seven project routes PM-01 measured, the button at rest never sits on a control`, bad.join(' | '))
        await c.close()
      }
    }

    // ── 4 · P-03 — a worded tick keeps its place under a finger ─────────────────────────────────────────────────────────────────────────
    console.log('4 · P-03 (bug fix) — a worded tick sits at its start edge')
    const ticks = (p) => p.evaluate(() => {
      const d = [...document.querySelectorAll('[role="dialog"]')].pop()
      return [...d.querySelectorAll('label:has(input[type="checkbox"]):not(:has(label))')].filter((l) => l.textContent.trim() && !l.querySelector('input[role="switch"]')).map((l) => {
        const g = l.querySelector('svg').getBoundingClientRect(), body = d.getBoundingClientRect()
        return { text: l.textContent.trim().slice(0, 30), x: Math.round(g.left - body.left) }
      })
    })
    if (OPEN_MILESTONE) {
      const by = {}
      for (const [tag, o] of [['390', PHONE], ['768 upright', UPRIGHT], ['1440', DESK]]) {
        const c = await ctxOf(o); const p = await c.newPage(); watch(p, `ticks-${tag}`)
        await go(p, `/projects/${RYAN}/schedule?done=${OPEN_MILESTONE}`, 1800)
        const t = await ticks(p)
        by[tag] = t
        const xs = [...new Set(t.map((x) => x.x))]
        ok(t.length >= 2 && xs.length === 1, `${tag}: Mark done's ticks share one column (${t.map((x) => x.x).join(' · ')})`)
        if (tag === '390') await shot(p, '04-390-markdone')
        await c.close()
      }
      ok(by['390'][0] && by['390'][0].x === 19, `390: the column is the sheet's 16 gutter — the glyph 19 in, its 3 inside its box (${by['390'][0] && by['390'][0].x})`)
      ok(by['768 upright'][0] && by['1440'][0] && by['768 upright'][0].x === by['1440'][0].x, `768 upright: where the desk draws it (${by['768 upright'][0] && by['768 upright'][0].x} · desk ${by['1440'][0] && by['1440'][0].x})`)
    }
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'start-390')
      await go(p, `/projects/${MARCUS}`, 1800)
      const start = p.getByRole('button', { name: 'Start the project' }).first()
      if (await start.count()) {
        await start.tap(); await settle(p, 1300)
        const t = await ticks(p)
        ok(t.length >= 1 && new Set(t.map((x) => x.x)).size === 1 && t[0].x <= 24, `390: Start the project's ticks at the sheet's gutter (${t.map((x) => x.x).join(' · ')})`)
        await shot(p, '04-390-start')
      } else info('Marcus has no Start the project press on this data — skipped')
      await c.close()
    }
    for (const [tag, o, url] of [['768 upright', UPRIGHT, '/tasks'], ['768 upright', UPRIGHT, '/leads'], ['390', PHONE, '/settings?section=notifications']]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `bare-${tag}`)
      await go(p, url, 1600)
      const m = await p.evaluate(() => [...document.querySelectorAll('label:has(input[type="checkbox"]):not(:has(label))')].map((l) => {
        const sw = !!l.querySelector('input[role="switch"]'), lr = l.getBoundingClientRect()
        const g = (sw ? l.querySelector('[class*="track"], span[aria-hidden]') || l.querySelector('svg') : l.querySelector('svg'))
        const gr = g && g.getBoundingClientRect()
        return { sw, words: !!l.textContent.trim(), w: Math.round(lr.width), off: gr ? Math.round(gr.left - lr.left) : null, vis: lr.width > 0 }
      }).filter((x) => x.vis && !x.words))
      const bare = m.filter((x) => !x.sw), sws = m.filter((x) => x.sw)
      if (bare.length) ok(bare.every((x) => x.w === 44 && x.off === 13), `${url} ${tag}: every bare tick stays centred in its 44 (${bare.length}; glyph 13 in = 10 + its 3)`, JSON.stringify(bare.filter((x) => !(x.w === 44 && x.off === 13)).slice(0, 3)))
      if (sws.length) ok(sws.every((x) => x.w === 44), `${url} ${tag}: every switch keeps its 44 box, 2 a side (${sws.length})`, JSON.stringify(sws.slice(0, 3)))
      await c.close()
    }
    {
      const c = await ctxOf(DESK); const p = await c.newPage(); watch(p, 'ticks-desk-rule')
      await go(p, TASKS)
      const r = await p.evaluate(() => { const l = document.querySelector('label:has(input[type="checkbox"]):not(:has(label))'); const cs = l && getComputedStyle(l); return cs ? [cs.justifyContent, cs.paddingLeft, cs.marginLeft] : null })
      ok(r && r[1] === '0px' && r[2] === '0px', `1440: a mouse never sees the touch rule (${r})`)
      await c.close()
    }

    // ── 5 · P-04 — Row phoneFold is opt-in ─────────────────────────────────────────────────────────────────────────────────────────────
    console.log('5 · P-04 — the house Row folds its verbs on a phone, only where a page asks')
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'fold-390')
      await go(p, `/projects/${RYAN}`, 1800)
      const rows = await p.locator('[data-testid^="need-"]:has([data-row-actions])').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-testid'), verbs: e.querySelectorAll('[data-row-actions] > span > button').length, more: !!e.querySelector('[data-row-actions] [aria-haspopup="menu"]') })))
      const folded = rows.filter((r) => r.verbs === 1 && r.more), two = rows.filter((r) => r.verbs >= 2)
      ok(rows.length > 0, `390: the Overview's Needs rows are there (${rows.length})`)
      if (folded.length) {
        /* a page opted in (PK2's P-10): the ⋮ holds the other verbs */
        const row = p.locator(`[data-testid="${folded[0].id}"]:has([data-row-actions])`).first()
        const more = row.locator('[data-row-actions] [aria-haspopup="menu"]').first()
        await more.scrollIntoViewIfNeeded(); await more.tap(); await settle(p, 800)
        const items = await p.getByRole('menuitem').allInnerTexts().catch(() => [])
        ok(items.length >= 1, `390: a folded row shows one verb and its ⋮ holds the others (${items.join(' · ')})`)
        await p.keyboard.press('Escape'); await settle(p, 400)
      } else ok(two.length > 0, `390: no page passes phoneFold yet — a row with two verbs keeps both on the row, as before (${two.length} rows)`)
      await c.close()
    }

    // ── 6 · ≥1025 byte-identical against the base build ────────────────────────────────────────────────────────────────────────────────
    console.log('6 · ≥1025 — the desk byte-identical')
    if (!REF) info('no REF (the base build on the same data) — the pixel comparison is skipped; the desk checks above still hold')
    else {
      putBack()   // the same data as REF's: what this probe's own visits stamped goes back first
      const sharp = require('sharp')
      const raw = async (buf) => { const { data, info: i } = await sharp(buf).raw().toBuffer({ resolveWithObject: true }); return { data, w: i.width, h: i.height } }
      const diff = async (a, b2) => { const [x, y] = [await raw(a), await raw(b2)]; if (x.w !== y.w || x.h !== y.h) return Infinity; let n = 0; for (let i = 0; i < x.data.length; i += 4) if (x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2]) n++; return n }
      const PAGES = ['/tasks', '/leads', '/projects', `/projects/${RYAN}`, `/projects/${RYAN}/schedule`, `/projects/${RYAN}/schedule?done=${OPEN_MILESTONE}`, `/projects/${RYAN}/money`, '/settings?section=notifications', '/company/price-book', ...(QUOTE ? [`/quotes/${QUOTE}`] : [])]
      for (const [tag, o] of [['1440', DESK], ['1025', DESK_1025]]) {
        const bad = []
        const pair = async (url) => {
          const shots = []
          for (const base of [BASE, REF]) {
            const c = await ctxOf(o); await c.addInitScript(() => { try { localStorage.setItem('om.fab.place', JSON.stringify({ phone: { side: 'left', y: 300 }, tablet: { side: 'left', y: 300 } })) } catch { /* */ } })
            const p = await c.newPage()
            await go(p, url, 2200, base)
            await p.mouse.move(1, 1)
            shots.push(await p.screenshot({ animations: 'disabled' })); await c.close()
          }
          return { n: await diff(shots[0], shots[1]), shots }
        }
        for (const url of PAGES) {
          /* a page caught mid-crossfade differs by a shade somewhere — a difference has to hold on a second take */
          let r = await pair(url)
          if (r.n) r = await pair(url)
          if (r.n) { bad.push(`${url} (${r.n} px)`); fs.writeFileSync(path.join(dir, `06-${tag}-${url.replace(/[^a-z0-9]+/gi, '_')}-mine.png`), r.shots[0]); fs.writeFileSync(path.join(dir, `06-${tag}-${url.replace(/[^a-z0-9]+/gi, '_')}-base.png`), r.shots[1]) }
        }
        ok(bad.length === 0, `${tag}: ${PAGES.length} pages pixel-identical to the base build (a stored left place in the browser)`, bad.join(' | '))
        /* the open card at the desk: the foot as it was */
        const shots = []
        for (const base of [BASE, REF]) {
          const c = await ctxOf(o); const p = await c.newPage(); await go(p, '/tasks', 1600, base)
          await p.locator(`${FAB} button`).click(); await settle(p, 900); await p.mouse.move(1, 1); await settle(p, 300)
          shots.push(await p.screenshot({ animations: 'disabled' })); await c.close()
        }
        ok(await diff(shots[0], shots[1]) === 0, `${tag}: Maison AI's card at the desk, pixel-identical (its foot as it was)`)
      }
    }

    // ── 7 · nothing scrolls sideways ───────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('7 · no sideways scroll')
    for (const [tag, o] of [['320', PHONE_320], ['844 sideways', SIDEWAYS]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `side-${tag}`)
      const out = []
      for (const url of ['/tasks', `/projects/${RYAN}`, `/projects/${RYAN}/schedule?done=${OPEN_MILESTONE}`]) { await go(p, url, 1400); const s = await sideways(p); if (s > 1) out.push(`${url} ${s}`) }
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
