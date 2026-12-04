// Projects (and Finance) on the move — PK3, the Schedule (the Gantt), the floor plan and conversations (2026-11-02; Urban Home's UAT rows 604 · 627
// and note P-1 — "a mobile view for Projects, especially the Gantt chart" —, his "build the recommendations"). Each check asserts the rule:
//   1 · P-12  a phone's rows (and a tablet held upright's): every row's bar on ONE track (the same left and width), 8 tall; a ruler pinned under the
//             tab strip with the months, the weeks and Today; today's line drawn once through the card, under the flag; Mark done the row's text
//             verb (44) on the name's line, opening the Mark done sheet; the done milestones folded into "Done · n", opened in place and
//             remembered; the name 16 and the line 14, whole; the summary one line (late · handover · days · done) with Details for the sentence
//             and the figures; the ask band steps back on a phone when the header carries the same ask (the desk keeps it); who sees it and ⋮ stay
//   2 · P-13  a phone held sideways reads the rows; a tablet held sideways opens on them, Rows · Timeline (44) first in the toolbar, the timeline
//             (scale · Today · full screen) one press away and remembered, the ruler's weeks with their day there; the desk keeps the timeline alone
//   3 · P-14  a phone's floor plan reads first: the plan fit to the width, the page scrolling under a finger (pan-y), a tap opening it in the
//             paper viewer; Mark up opens the frame (?markup=1 — Back closes it): ← · Mark up · Done, one tool row of 44 (Select · Pen · Box ·
//             Arrow · Text · More ▾ with the rest), the canvas `touch-action: none` there alone, no Maison AI button over it; tablets keep the tools
//   4 · P-15  a phone's conversation is the screen's height — the project's Messages and /chat's: the pane ends at the dock or the screen's foot,
//             the composer on screen at rest, the lines scrolling inside it from the newest, the head's three icons 44 a side; tablets keep the card
//   5 · ghosts draw the new shapes: the rows' ruler on a phone, Rows · Timeline at 1024, the plan read first on a phone
//   6 · ≥1025 byte-identical: 1440 and 1025 pixels of the pages these touch against REF (the base build on the same data), when given
//   7 · no page these touch scrolls sideways at 320 or on a phone held sideways
// Run against `next start` on a scratch copy of the demo (DATABASE_URL on the same command) — never local.db. What a visit stamps is put back in
// `finally`. Usage: NODE_PATH=$PWD/node_modules node verify-rp-pk3.cjs <scratch.db> [shotDir] [base]   (env REF=<the base build's URL> for § 6)
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const REPO = process.cwd()
const dir = dirArg || path.join(REPO, 'design-source/verify/responsive-projects/rp-pk3')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || baseArg || 'http://localhost:3895'
const REF = process.env.REF || ''
const esc = (q) => q.replace(/["$`\\]/g, (c) => `\\${c}`)
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${esc(q)}"`).toString().trim()
const json = (q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${esc(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `rp-pk3-${process.pid}-${Date.now()}.sql`); fs.writeFileSync(f, text); try { execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`) } finally { fs.unlinkSync(f) } }
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
let pass = 0, fail = 0
const ok = (cond, name, extra = '') => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, extra) } }
const info = (line) => console.log('  ·', line)

/* what a visit may stamp — kept, compared, and put back where it changed */
const TOUCHED = ['notifications', 'chat_reads', 'floor_plan_seen', 'lead_tasks', 'leads', 'project_updates', 'project_tickets', 'studio_sessions', 'lead_events',
  'settings', 'members', 'maison_questions', 'project_milestones', 'portal_sessions', 'conversation_reads']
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
const RYAN = P('P-2026-001'), BEN = P('P-2026-002')
const count = (id, where) => Number(sql(`select count(*) from project_milestones where project_id='${id}' and deleted_at is null${where ? ` and ${where}` : ''}`))
const RYAN_ALL = count(RYAN), RYAN_DONE = count(RYAN, "status='done'")
const RYAN_RUNNING = count(RYAN, "status in ('in_progress', 'blocked')")   // (round 15 2026-11-27, call 8) the rows the desk ticks
const BEN_ALL = count(BEN), BEN_DONE = count(BEN, "status='done'")
const PLAN = sql(`select id from project_floor_plans where project_id='${RYAN}' and put_away_at is null order by is_main desc, created_at limit 1`)
const MSGS_BEN = Number(sql(`select count(*) from project_messages where project_id='${BEN}' and channel='client'`) || 0)

const PHONE_320 = { viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const SIDEWAYS = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
const UPRIGHT = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const TABLET_SIDE = { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }
const DESK = { viewport: { width: 1440, height: 1024 } }
const DESK_1025 = { viewport: { width: 1025, height: 900 } }
/* the page's own ghost held (its first paint never "lands") — the loader's and the reveal's ghost stays on screen to be read */
const HOLD_GHOST = () => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const ctxOf = (o, init) => b.newContext({ ...o, reducedMotion: 'reduce' }).then(async (c) => { if (init) await c.addInitScript(init); return c })
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 1400, base = BASE) => { await p.goto(base + url, { waitUntil: 'networkidle' }); await settle(p, ms) }
  const shot = (p, name, full = false) => p.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full })
  const watch = (p, tag) => p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 160)}`))
  const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  /* the effective press box of a control: walked out from its centre with elementFromPoint (what a finger actually lands on) */
  const hitBox = (p, sel) => p.evaluate((s) => {
    const el = document.querySelector(s); if (!el) return null
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2
    const hit = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && (el === t || el.contains(t)) }
    let u = 0, d = 0, l = 0, g = 0
    while (u < 40 && hit(cx, cy - u - 1)) u++
    while (d < 40 && hit(cx, cy + d + 1)) d++
    while (l < 40 && hit(cx - l - 1, cy)) l++
    while (g < 40 && hit(cx + g + 1, cy)) g++
    return { w: l + g + 1, h: u + d + 1 }
  }, sel)
  const stripBottom = (p) => p.evaluate(() => { const t = document.querySelector('[role="tablist"]'); const s = t && (t.closest('[class*="stickyTabs"]') || t); return s ? s.getBoundingClientRect().bottom : 0 })

  try {
    // ── 1 · P-12 — the rows on one scale ──────────────────────────────────────────────────────────────────────────────────────────────
    console.log('1 · P-12 (rows 627 · P-1) — a phone’s rows on one scale')
    for (const [tag, o] of [['390', PHONE], ['320', PHONE_320], ['768 upright', UPRIGHT]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `rows-${tag}`)
      await go(p, `/projects/${RYAN}/schedule`, 1600)
      ok(await p.getByTestId('schedule-phone').count() === 1 && await p.getByTestId('schedule-timeline').count() === 0, `${tag}: the rows, not the timeline`)
      /* (4) the done ones folded — "Done · n", the rows still to do open */
      const fold = p.getByTestId('phone-done-fold')
      ok(await fold.count() === 1 && await fold.getAttribute('aria-expanded') === 'false' && (await fold.innerText()).includes(`Done · ${RYAN_DONE}`), `${tag}: the done milestones fold into one row, "Done · ${RYAN_DONE}", closed`)
      ok(await p.getByTestId('phone-milestone').count() === RYAN_ALL - RYAN_DONE, `${tag}: late, running and next stay open — ${RYAN_ALL - RYAN_DONE} rows`)
      await fold.tap(); await settle(p, 500)
      ok(await fold.getAttribute('aria-expanded') === 'true' && await p.getByTestId('phone-milestone').count() === RYAN_ALL, `${tag}: opened in place — all ${RYAN_ALL} rows`)
      /* (1) one track for every row; bars 8 tall */
      const geo = await p.evaluate(() => {
        const card = document.querySelector('[data-testid="schedule-phone"]').getBoundingClientRect()
        const tracks = [...document.querySelectorAll('[data-testid="phone-track"]')].map((t) => { const r = t.getBoundingClientRect(); return { l: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) } })
        const bars = [...document.querySelectorAll('[data-testid="phone-bar"]')].map((t) => Math.round(t.getBoundingClientRect().height))
        const lines = document.querySelectorAll('[data-testid="schedule-today-line"]')
        const line = lines[0]?.getBoundingClientRect(), flag = document.querySelector('[data-testid="schedule-today-flag"]')?.getBoundingClientRect()
        const names = [...document.querySelectorAll('[data-testid="phone-milestone"] [class*="__name"]')].map((e) => ({ fs: getComputedStyle(e).fontSize, cut: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 }))
        const words = [...document.querySelectorAll('[data-testid="phone-milestone"] [class*="__line"]')].map((e) => { const cs = getComputedStyle(e); return { fs: cs.fontSize, clamp: cs.webkitLineClamp, cut: e.scrollHeight > e.clientHeight + 1 || cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1 } })
        const ticks = [...lines].map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, h: r.height, inTrack: !!e.closest('[data-testid="phone-track"]') } })   // (r19 2026-12-03) today's mark in each row's bar lane
        return { card: { l: card.left, r: card.right, t: card.top, b: card.bottom }, tracks, bars, lines: lines.length, line: line && { x: line.left + line.width / 2, t: line.top, b: line.bottom }, flag: flag && flag.left + flag.width / 2, names, words, ticks }
      })
      const t0 = geo.tracks[0]
      ok(geo.tracks.length === RYAN_ALL + 1 && geo.tracks.every((t) => t.l === t0.l && t.w === t0.w), `${tag}: every row's bar on one track — ${geo.tracks.length} tracks at ${t0.l} · ${t0.w}px (PM-14)`, JSON.stringify(geo.tracks))
      ok(Math.round(t0.l - geo.card.l) === 52 && Math.round(geo.card.r - (t0.l + t0.w)) === 16, `${tag}: the track runs from the names' start to the card's right padding (${Math.round(t0.l - geo.card.l)} · ${Math.round(geo.card.r - t0.l - t0.w)})`)
      ok(geo.bars.length >= RYAN_ALL && geo.bars.every((h) => h === 8) && geo.tracks.every((t) => t.h === 8), `${tag}: the bars are 8 tall (were a 4 px hairline)`)
      /* (r19 2026-12-03, a deliberate change — REG-8263 · PRJ-19: today is a tick in each row's bar lane, behind the bars, never one line across the card over the rows' words) */
      ok(geo.ticks.length === geo.tracks.length && geo.ticks.every((k) => k.inTrack && Math.abs(k.x - geo.flag) <= 1 && k.x >= t0.l && k.x <= t0.l + t0.w), `${tag}: today's mark on every row's track, under the ruler's Today flag (${geo.ticks.length} of ${geo.tracks.length} · ${geo.ticks.map((k) => Math.round(k.x)).join(',')} · flag ${geo.flag && Math.round(geo.flag)})`)
      ok(geo.ticks.every((k) => k.h <= 24), `${tag}: …and no line through the whole card (${geo.ticks.map((k) => Math.round(k.h)).join(',')})`)
      ok(geo.names.every((n) => n.fs === '16px' && !n.cut), `${tag}: every name 16 and whole`, JSON.stringify(geo.names))
      ok(geo.words.every((w) => w.fs === '14px' && !w.cut), `${tag}: every row's line 14 and whole — it wraps, never cut`, JSON.stringify(geo.words.filter((w) => w.cut || w.fs !== '14px')))
      /* (3) Mark done: the row's text verb on the name's line, 44 */
      const notDone = RYAN_ALL - RYAN_DONE
      const verbs = await p.evaluate(() => [...document.querySelectorAll('[data-testid="phone-milestone"]')].map((row) => {
        const v = row.querySelector('[data-testid="phone-done"]'), a = row.querySelector('[data-testid="phone-done-asked"]'), n = row.querySelector('[class*="__name"]')
        if (!v) return { asked: !!a }
        const r = v.getBoundingClientRect(), nr = n.getBoundingClientRect(), cy = r.top + r.height / 2
        /* (the phone pass 2026-11-29, a deliberate change — REG-7335) a phone puts it on the row's foot line, at the name's start: its words below the
           name's first line and its text button's words in the name's column */
        const words = document.createRange(); words.selectNodeContents(v); const wr = words.getBoundingClientRect()
        return { h: Math.round(r.height), outlined: v.getAttribute('data-appearance') === 'outlined' || getComputedStyle(v).borderTopWidth !== '0px', onName: Math.abs(cy - (nr.top + 12)) <= 2, right: r.right,
                 onFoot: cy > nr.top + 24 && Math.abs(wr.left - nr.left) <= 12 }
      }))
      const shown = verbs.filter((v) => v.h)
      /* (round 15 2026-11-27, a deliberate change — call 8) Mark done stands where the desk ticks: a running milestone (in progress or blocked); a
         milestone not started keeps its › (R-128's "every row not done" reversed) */
      ok(shown.length + verbs.filter((v) => v.asked).length === RYAN_RUNNING && shown.length >= 1, `${tag}: Mark done on every running row, as the desk's tick (${shown.length} + ${verbs.filter((v) => v.asked).length} asked of ${RYAN_RUNNING} running; ${notDone} not done) (round 15 2026-11-27, a deliberate change)`)
      if (tag === '768 upright') ok(shown.every((v) => v.h >= 44 && !v.outlined && v.onName), `${tag}: …each the row's text verb, 44 tall, centred on the name's first line (no outlined box — PM-16)`, JSON.stringify(shown))
      else ok(shown.every((v) => v.h >= 44 && !v.outlined && v.onFoot), `${tag}: …each the row's text verb, 44 tall, on the row's foot line at the name's start (no outlined box — PM-16) (the phone pass 2026-11-29, a deliberate change)`, JSON.stringify(shown))
      /* (2) the ruler: pinned under the tab strip once the page scrolls */
      ok(await p.locator('[data-testid="schedule-ruler"] [class*="__rulerMonth"]').count() >= 2 && await p.locator('[data-testid="schedule-ruler"] [class*="__rulerWeek"]:not([class*="__rulerWeeks"])').count() >= 4, `${tag}: the ruler names the months and ticks the weeks`)
      /* scrolled until the card's top has passed the strip: the ruler stays under it (room added under the page where it is too short to scroll
         that far — a tablet's page can end first) */
      await p.evaluate(() => { const room = document.createElement('div'); room.id = 'rp-pk3-room'; room.style.height = '1600px'; document.querySelector('[data-testid="project-schedule"]').append(room); const card = document.querySelector('[data-testid="schedule-phone"]').getBoundingClientRect(); window.scrollBy(0, Math.max(0, card.top) + 240) }); await settle(p, 400)
      const pinned = await p.evaluate(() => document.querySelector('[data-testid="schedule-ruler"]').getBoundingClientRect().top)
      const strip = await stripBottom(p)
      ok(Math.abs(pinned - strip) <= 1, `${tag}: the ruler pins under the tab strip as the rows scroll (${Math.round(pinned)} · strip ${Math.round(strip)})`)
      if (tag === '390') await shot(p, '01-390-rows-scrolled')
      await p.evaluate(() => { document.getElementById('rp-pk3-room')?.remove(); window.scrollTo(0, 0) }); await settle(p, 300)
      /* remembered per browser */
      await p.reload({ waitUntil: 'networkidle' }); await settle(p, 1200)
      ok(await p.getByTestId('phone-done-fold').getAttribute('aria-expanded') === 'true' && await p.evaluate(() => localStorage.getItem('om.schedule.doneOpen')) === '1', `${tag}: the fold stays open on the next visit (om.schedule.doneOpen)`)
      /* Mark done opens the Mark done sheet */
      if (tag === '390') {
        await p.getByTestId('phone-done').first().tap(); await settle(p, 1400)
        ok(await p.getByTestId('done-sheet').isVisible(), '390: Mark done opens the Mark done sheet, as before')
        await p.getByRole('button', { name: 'Cancel' }).last().tap(); await settle(p, 600)
      }
      /* (5) the first screen — a phone's summary in one line, Details for the rest */
      if (tag !== '768 upright') {
        const facts = (await p.getByTestId('schedule-facts').innerText()).replace(/\s+/g, ' ').trim()
        const late = await p.locator('[data-testid="phone-milestone"] [data-late]').count()
        ok(facts.includes(`${RYAN_DONE} of ${RYAN_ALL} done`) && (late ? facts.includes(`${late} overdue`) : /On track|On hold|\d+ days? (later|earlier)/.test(facts) /* (the sales demo 2026-12-01, a deliberate change) A3-04: a handover that moved since the client last saw it reads "15 days later" — never "On track" under a headline that says it moved; the demo's shared plan differs now (R209) */) && /handover|ends/i.test(facts) /* (r19 2026-12-03, a deliberate change — PRJ-34: "Handover 4 Jan ’27 · …", each fact with its noun) */ && / days?( past)?/.test(facts), `${tag}: the summary is one line of facts — "${facts}"`)   // (Overdue again 2026-11-25, a deliberate change)
        ok(await p.getByTestId('schedule-details-body').count() === 0, `${tag}: …the sentence and the figures folded behind Details`)
        await p.getByTestId('schedule-details').tap(); await settle(p, 400)
        const body = await p.getByTestId('schedule-details-body').innerText()
        /* (the consistency round 2026-11-25, a deliberate change — A3-04) opened, Details is the headline and the progress line: Done n of m and the days
           to go are the folded line's own facts, said once */
        /* (the standard page 2026-11-25, a deliberate change) the progress line ("In progress for …") is the Overview's Progress card's on the standard page — the Schedule draws it
           only on Schedule first (no Overview there): opened, Details is the headline alone */
        ok(await p.getByTestId('schedule-details').getAttribute('aria-expanded') === 'true' && /overdue|Handover|handover|On track|finish/.test(body) && !/In progress for/.test(body) && await p.getByTestId('schedule-progress').count() === 0 && !/To handover|To the finish/.test(body) && !/Next payment/.test(body), `${tag}: Details opens the headline in place — no figure said again, the progress line the Overview's (the standard page 2026-11-25, a deliberate change)`, body.replace(/\s+/g, ' ').slice(0, 200))   // (Overdue again 2026-11-25, a deliberate change)
        ok(await p.getByTestId('client-sees').isVisible() && await p.getByTestId('schedule-kebab').isVisible(), `${tag}: who sees the schedule and its ⋮ stay`)
        /* the ask said once: the band steps back where the header carries the same ask */
        const primary = (await p.getByTestId('project-primary').innerText().catch(() => '')).trim()
        const band = await p.getByTestId('schedule-asks').count()
        const header = /ask for more time|Review/i.test(primary)
        ok(header ? band === 0 : true, `${tag}: the ask is said once — ${header ? `the header carries it ("${primary}"), the band steps back` : 'the header carries another step'}`)
        if (tag === '390') await shot(p, '01-390-details')
      }
      if (tag === '768 upright') {
        ok(await p.getByTestId('schedule-facts').count() === 0 && await p.getByTestId('schedule-summary').locator('dl').isVisible() && await p.getByTestId('next-payment').count() === 1, '768 upright: the desk\'s summary — the sentence and its figures, Next payment among them again: the standard\'s payment marks (the studio knobs 2026-11-27, a deliberate change)')
        ok(await p.getByTestId('schedule-asks').count() === 0, '768 upright: no ask band above the rows — the ask is said once, by its row (r19 2026-12-03, a deliberate change — REG-8255)')
        await shot(p, '01-768-rows')
      }
      await c.close()
    }

    // ── 2 · P-13 — a phone held sideways, a tablet held sideways ──────────────────────────────────────────────────────────────────────
    console.log('2 · P-13 — a phone held sideways reads the rows; a tablet held sideways opens on them')
    {
      const c = await ctxOf(SIDEWAYS); const p = await c.newPage(); watch(p, 'sideways')
      await go(p, `/projects/${RYAN}/schedule`, 1600)
      ok(await p.getByTestId('schedule-phone').count() === 1 && await p.getByTestId('schedule-timeline').count() === 0 && await p.getByTestId('schedule-view').count() === 0, '844×390: the rows (was a 146 px timeline window — PM-18), no switch')
      ok(await p.getByTestId('schedule-facts').count() === 1, '844×390: the summary is the phone\'s one line')
      const t = await p.evaluate(() => [...document.querySelectorAll('[data-testid="phone-track"]')].map((e) => Math.round(e.getBoundingClientRect().width)))
      ok(t.length >= 2 && t.every((w) => w === t[0]) && t[0] > 500, `844×390: one track, wider (${t[0]}px)`)
      await shot(p, '02-844-rows')
      await c.close()
    }
    {
      const c = await ctxOf(TABLET_SIDE); const p = await c.newPage(); watch(p, 'tablet-side')
      await go(p, `/projects/${RYAN}/schedule`, 1600)
      ok(await p.getByTestId('schedule-phone').count() === 1 && await p.getByTestId('schedule-timeline').count() === 0, '1024 sideways: opens on the rows (PM-19)')
      const seg = await p.locator('[data-testid="schedule-view"] button').evaluateAll((els) => els.map((e) => ({ t: e.textContent.trim(), h: Math.round(e.getBoundingClientRect().height), on: e.getAttribute('aria-checked') === 'true' || e.hasAttribute('data-selected') })))
      /* (the consistency round 2026-11-25, a deliberate change — Q8) the switch reads Rows · Bars; "Timeline" is the view's name above it */
      ok(seg.length === 2 && seg[0].t === 'Rows' && seg[1].t === 'Bars' && seg.every((s) => s.h >= 44), `1024 sideways: Rows · Bars in the toolbar's start, 44 tall (${seg.map((s) => `${s.t} ${s.h}`).join(' · ')})`)
      const labelled = await p.locator('[data-testid="schedule-ruler"] [data-labelled]').allInnerTexts()
      ok(labelled.length >= 3 && labelled.every((l) => /^\d{1,2} [A-Z][a-z]{2}$/.test(l.trim())), `1024 sideways: the ruler's weeks carry their day (${labelled.slice(0, 4).join(' · ')}…)`)
      await shot(p, '02-1024-rows')
      await p.locator('[data-testid="schedule-view"] button', { hasText: 'Bars' }).tap(); await settle(p, 900)   // (the consistency round 2026-11-25, a deliberate change) Rows · Bars
      ok(await p.getByTestId('schedule-timeline').count() === 1 && await p.getByTestId('schedule-phone').count() === 0 && await p.getByTestId('schedule-scale').count() === 1 && await p.getByTestId('schedule-full').count() === 1 && await p.getByTestId('schedule-today').count() === 1,
        '1024 sideways: Timeline is today\'s timeline — the scale\'s dropdown (Day · Week · Month) · Today · full screen (Vicky 2026-11-25, a deliberate change)')
      await p.reload({ waitUntil: 'networkidle' }); await settle(p, 1400)
      ok(await p.getByTestId('schedule-timeline').count() === 1 && await p.evaluate(() => localStorage.getItem('om.schedule.view')) === '1', '1024 sideways: the pick is remembered (om.schedule.view)')
      await shot(p, '02-1024-timeline')
      await p.locator('[data-testid="schedule-view"] button', { hasText: 'Rows' }).tap(); await settle(p, 900)
      ok(await p.getByTestId('schedule-phone').count() === 1, '1024 sideways: Rows brings the rows back')
      await c.close()
    }
    for (const [tag, o] of [['1440', DESK], ['1025', DESK_1025]]) {
      const c = await ctxOf(o, () => { try { localStorage.setItem('om.schedule.view', '0'); localStorage.setItem('om.schedule.doneOpen', '1') } catch { /* */ } }); const p = await c.newPage(); watch(p, `desk-${tag}`)
      await go(p, `/projects/${RYAN}/schedule`, 1400)
      ok(await p.getByTestId('schedule-timeline').count() === 1 && await p.getByTestId('schedule-view').count() === 0 && await p.getByTestId('schedule-phone').count() === 0 && await p.getByTestId('schedule-asks').count() === 0, `${tag}: the timeline alone, no switch, no ask band (r19 2026-12-03, a deliberate change — REG-8255: the row says the ask)`)   // no Schedule top on the demo
      await c.close()
    }

    // ── 3 · P-14 — the floor plan on a phone ─────────────────────────────────────────────────────────────────────────────────────────
    console.log('3 · P-14 — the floor plan reads first; Mark up is a frame of its own')
    if (!PLAN) info('no floor plan on P-2026-001 — skipped')
    for (const [tag, o] of PLAN ? [['390', PHONE], ['844×390', SIDEWAYS]] : []) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `plan-${tag}`)
      await go(p, `/projects/${RYAN}/floor-plan`, 1600)
      const g = await p.evaluate(() => { const e = document.querySelector('[data-testid="plan-glance-open"]'); if (!e) return null; const r = e.getBoundingClientRect(), w = e.closest('[data-testid="plan-glance"]').getBoundingClientRect(); return { ta: getComputedStyle(e).touchAction, w: r.width, col: w.width, img: !!e.querySelector('img'), svg: !!e.querySelector('svg') } })
      ok(g && /pan-y/.test(g.ta) && g.img && g.svg, `${tag}: the plan reads first, its marks on it — a finger scrolls the page over it (touch-action ${g && g.ta}) (PM-23)`)
      ok(await p.getByTestId('plan-tools').count() === 0 && await p.getByTestId('plan-markup').isVisible(), `${tag}: Mark up where the tool rail was (the 900 px rail is gone from the page)`)
      await p.getByTestId('plan-glance-open').tap(); await settle(p, 1000)
      ok(await p.getByTestId('paper-viewer').isVisible() && await p.getByTestId('plan-viewer-page').count() === 1, `${tag}: a tap opens it larger in the house paper viewer`)
      if (tag === '390') await shot(p, '03-390-viewer')
      await p.getByTestId('paper-viewer-back').tap(); await settle(p, 500)
      ok(await p.getByTestId('paper-viewer').count() === 0, `${tag}: ← comes back to the page`)
      await p.getByTestId('plan-markup').tap(); await settle(p, 1300)
      ok(/[?&]markup=1/.test(p.url()) && await p.getByTestId('plan-markup-frame').isVisible(), `${tag}: Mark up opens the frame (?markup=1)`)
      const f = await p.evaluate(() => {
        const fr = document.querySelector('[data-testid="plan-markup-frame"]'), r = fr.getBoundingClientRect()
        const stage = fr.querySelector('[role="img"]')
        const chips = [...fr.querySelectorAll('[data-testid="plan-tool-chips"] button')].map((e) => { const b = e.getBoundingClientRect(); return { t: e.textContent.trim(), h: Math.round(b.height), l: b.left, r: b.right } })
        const more = fr.querySelector('[data-testid="plan-tools-more"]')?.getBoundingClientRect()
        const fab = document.querySelector('[data-maison-fab]')?.getBoundingClientRect()
        const onFab = fab && fab.width ? document.elementFromPoint(fab.left + fab.width / 2, fab.top + fab.height / 2) : null
        return { full: r.left === 0 && r.top === 0 && Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight, bar: !!fr.querySelector('[data-screen-bar]'), title: fr.querySelector('[data-screen-bar] h1')?.textContent,
          ta: stage && getComputedStyle(stage).touchAction, chips, more: more && { h: Math.round(more.height), r: more.right }, compact: !!fr.querySelector('[data-testid="plan-tools"][data-compact]'), fabCovered: !onFab || !!onFab.closest('[data-testid="plan-markup-frame"]'), vw: innerWidth }
      })
      ok(f.full && f.bar && f.title === 'Mark up' && await p.getByTestId('plan-markup-back').count() === 1 && await p.getByTestId('plan-markup-done').count() === 1, `${tag}: the frame fills the screen — its bar ← · Mark up · Done`)
      ok(f.compact && f.chips.map((x) => x.t).join(' · ') === 'Select · Pen · Box · Arrow · Text' && f.chips.every((x) => x.h >= 44) && f.more && f.more.h >= 44 && f.more.r <= f.vw, `${tag}: one tool row at 44 — ${f.chips.map((x) => x.t).join(' · ')} · More ▾`)
      ok(f.ta === 'none', `${tag}: the canvas takes a finger here alone (touch-action ${f.ta})`)
      ok(f.fabCovered, `${tag}: no Maison AI button over the frame (REG-2602's rule)`)
      await p.getByTestId('plan-tools-more').tap(); await settle(p, 700)
      const items = await p.getByRole('menuitemradio').allInnerTexts().catch(() => [])
      const rest = await p.getByRole('menuitem').allInnerTexts().catch(() => [])
      ok(['Pin', 'Photo', 'Zone', 'Cloud', 'Callout', 'Stamp', 'Measure', 'Erase'].every((t) => items.some((i) => i.trim() === t)) && rest.some((i) => /Colour and thickness/.test(i)) && rest.some((i) => /New marks go on/.test(i)) && rest.some((i) => /Undo your last mark/.test(i)) && rest.some((i) => /Set the scale/.test(i)),
        `${tag}: More ▾ holds every other tool, the colour and thickness, the layer, Undo and the scale — nothing the desk's rows carry is lost`, JSON.stringify(items.concat(rest)))
      await p.getByRole('menuitemradio', { name: 'Pin' }).tap(); await settle(p, 500)
      ok((await p.getByTestId('plan-tools-more').innerText()).trim().startsWith('Pin'), `${tag}: a tool picked under More names itself there`)
      if (tag === '390') await shot(p, '03-390-markup')
      await p.goBack(); await settle(p, 1100)
      ok(await p.getByTestId('plan-markup-frame').count() === 0 && !/markup=1/.test(p.url()), `${tag}: Back closes the frame`)
      await p.getByTestId('plan-markup').tap(); await settle(p, 1100)
      await p.getByTestId('plan-markup-done').tap(); await settle(p, 1100)
      ok(await p.getByTestId('plan-markup-frame').count() === 0 && !/markup=1/.test(p.url()) && await p.getByTestId('plan-glance-open').isVisible(), `${tag}: Done closes it too`)
      await c.close()
    }
    if (PLAN) {
      const c = await ctxOf(UPRIGHT); const p = await c.newPage(); watch(p, 'plan-768')
      await go(p, `/projects/${RYAN}/floor-plan?markup=1`, 1600)
      ok(await p.getByTestId('plan-tools').count() === 1 && await p.locator('[data-testid="plan-tools"][data-compact]').count() === 0 && await p.getByTestId('plan-markup').count() === 0 && await p.getByTestId('plan-markup-frame').count() === 0, '768 upright: the tools over the canvas as before (?markup=1 means nothing there)')
      await c.close()
    }

    // ── 4 · P-15 — a conversation on a phone is the screen's height ─────────────────────────────────────────────────────────────────────
    console.log('4 · P-15 — a conversation on a phone is the screen\'s height')
    for (const [tag, o, url] of [['390 project', PHONE, `/projects/${RYAN}/messages`], ['320 project', PHONE_320, `/projects/${BEN}/messages`], ['390 /chat', PHONE, `/chat?open=${encodeURIComponent(`project:${RYAN}`)}`], ['320 /chat', PHONE_320, `/chat?open=${encodeURIComponent(`project:${BEN}`)}`]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `conv-${tag}`)
      await go(p, url, 1800)
      const m = await p.evaluate(() => {
        const card = document.querySelector('[data-testid="project-conversation"]'), r = card.getBoundingClientRect()
        const sc = card.querySelector('[data-testid="conversation-scroll"]'), comp = card.querySelector('[data-testid="conversation-composer"]')?.getBoundingClientRect()
        const dock = document.querySelector('nav[aria-label="Primary"]')?.getBoundingClientRect()
        const site = document.querySelector('[data-testid="project-site-bar"]')?.getBoundingClientRect()
        const floor = Math.min(innerHeight, dock && dock.height ? dock.top : innerHeight, site && site.height ? site.top : innerHeight)
        return { top: r.top, bottom: r.bottom, floor, vh: innerHeight, pane: card.hasAttribute('data-pane'), comp: comp && { t: comp.top, b: comp.bottom }, oy: getComputedStyle(sc).overflowY, gap: sc.scrollHeight - sc.clientHeight - sc.scrollTop, scrolls: sc.scrollHeight > sc.clientHeight + 1, pageScroll: document.documentElement.scrollTop }
      })
      ok(m.pane && m.bottom <= m.floor + 1 && m.bottom >= m.floor - 24, `${tag}: the pane ends at ${m.floor === m.vh ? 'the screen\'s foot' : 'the bar under it'} (${Math.round(m.bottom)} · ${Math.round(m.floor)}) (PM-22)`)
      ok(m.comp && m.comp.t >= m.top && m.comp.b <= m.floor, `${tag}: the composer is on screen at rest, at the pane's foot (${m.comp && Math.round(m.comp.t)}–${m.comp && Math.round(m.comp.b)})`)
      ok(m.oy === 'auto' && m.gap <= 2, `${tag}: the lines scroll inside the pane, opened at the newest${m.scrolls ? ' (this thread overflows it)' : ''}`)
      for (const id of ['conversation-search', 'conversation-details', 'conversation-menu']) {
        const h = await hitBox(p, `[data-testid="${id}"]`)
        ok(h && h.w >= 44 && h.h >= 44, `${tag}: ${id.replace('conversation-', '')} is a 44 press (${h && `${h.w}×${h.h}`})`)
      }
      if (tag.startsWith('390')) await shot(p, `04-${tag.replace(/[^a-z0-9]+/gi, '-')}`)
      await c.close()
    }
    {
      const c = await ctxOf(UPRIGHT); const p = await c.newPage(); watch(p, 'conv-768')
      await go(p, `/projects/${RYAN}/messages`, 1600)
      ok(await p.locator('[data-testid="project-conversation"][data-pane]').count() === 0, '768 upright: the conversation keeps its card (tablets unchanged)')
      await c.close()
    }
    info(`Ben's client thread: ${MSGS_BEN} messages`)

    // ── 5 · ghosts ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('5 · the ghosts draw the new shapes')
    {
      const ghostOf = (p) => p.evaluate(() => {
        const reveal = [...document.querySelectorAll('[class*="page-reveal-module__"]')].find((e) => [...e.classList].some((c) => /__reveal$/.test(c)))
        const ghost = reveal && [...reveal.children].find((e) => [...e.classList].some((c) => /__ghost$/.test(c)))
        if (!ghost) return null
        const vis = (sel) => [...ghost.querySelectorAll(sel)].some((e) => e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none')
        return { ruler: vis('[class*="schedule-module__"][class*="__ruler"]'), facts: vis('[class*="schedule-module__"][class*="__facts"]'), grid: vis('[class*="schedule-module__"][class*="__grid"]'), rows: vis('[class*="schedule-module__"][class*="__phoneList"]'),
          markup: vis('[class*="floor-plan-module__"][class*="__markupRow"]'), tools: vis('[class*="floor-plan-module__"][class*="__tools"]') }
      })
      for (const [tag, o, url, want] of [['390 schedule', PHONE, `/projects/${RYAN}/schedule`, (g) => g.rows && g.ruler && g.facts && !g.grid], ['1024 schedule', TABLET_SIDE, `/projects/${RYAN}/schedule`, (g) => g.rows && g.ruler && !g.grid],
        ['390 floor plan', PHONE, `/projects/${RYAN}/floor-plan`, (g) => g.markup && !g.tools], ['768 floor plan', UPRIGHT, `/projects/${RYAN}/floor-plan`, (g) => !g.markup && g.tools]]) {
        const c = await ctxOf(o, HOLD_GHOST); const p = await c.newPage(); watch(p, `ghost-${tag}`)
        await go(p, url, 1800)
        const g = await ghostOf(p)
        ok(g && want(g), `${tag}: the held ghost draws the page's new shape`, JSON.stringify(g))
        await c.close()
      }
    }

    // ── 6 · ≥1025 byte-identical against the base build ────────────────────────────────────────────────────────────────────────────────
    console.log('6 · ≥1025 — the desk byte-identical')
    if (!REF) info('no REF (the base build on the same data) — the pixel comparison is skipped; the desk checks above still hold')
    else {
      putBack()   // the same data as REF's: what this probe's own visits stamped goes back first
      const sharp = require('sharp')
      const raw = async (buf) => { const { data, info: i } = await sharp(buf).raw().toBuffer({ resolveWithObject: true }); return { data, w: i.width, h: i.height } }
      const diff = async (a, b2) => { const [x, y] = [await raw(a), await raw(b2)]; if (x.w !== y.w || x.h !== y.h) return Infinity; let n = 0; for (let i = 0; i < x.data.length; i += 4) if (x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2]) n++; return n }
      const PAGES = [`/projects/${RYAN}/schedule`, `/projects/${BEN}/schedule`, `/projects/${RYAN}/schedule?scale=months`, ...(PLAN ? [`/projects/${RYAN}/floor-plan`, `/projects/${RYAN}/floor-plan?markup=1`] : []), `/projects/${RYAN}/messages`, `/projects/${BEN}/messages`,
        `/chat?open=${encodeURIComponent(`project:${RYAN}`)}`, '/chat']
      for (const [tag, o] of [['1440', DESK], ['1025', DESK_1025]]) {
        const bad = []
        const pair = async (url, full) => {
          const shots = []
          for (const base of [BASE, REF]) {
            /* what a phone or a tablet stored never reaches the desk: the switch's pick and the fold */
            const c = await ctxOf(o, () => { try { localStorage.setItem('om.schedule.view', '1'); localStorage.setItem('om.schedule.doneOpen', '1') } catch { /* */ } })
            const p = await c.newPage()
            await go(p, url, 2200, base)
            await p.mouse.move(1, 1)
            shots.push(await p.screenshot({ animations: 'disabled', fullPage: full })); await c.close()
          }
          return { n: await diff(shots[0], shots[1]), shots }
        }
        for (const url of PAGES) {
          for (const full of [false, true]) {
            /* a page caught mid-crossfade differs by a shade somewhere — a difference has to hold on a second take */
            let r = await pair(url, full)
            if (r.n) r = await pair(url, full)
            if (r.n) { bad.push(`${url}${full ? ' (full)' : ''} (${r.n} px)`); const k = `${tag}-${url.replace(/[^a-z0-9]+/gi, '_')}${full ? '-full' : ''}`; fs.writeFileSync(path.join(dir, `06-${k}-mine.png`), r.shots[0]); fs.writeFileSync(path.join(dir, `06-${k}-base.png`), r.shots[1]) }
          }
        }
        ok(bad.length === 0, `${tag}: ${PAGES.length} pages (the first screen and the whole page) pixel-identical to the base build`, bad.join(' | '))
      }
    }

    // ── 7 · nothing scrolls sideways ───────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('7 · no sideways scroll')
    for (const [tag, o] of [['320', PHONE_320], ['844 sideways', SIDEWAYS]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `side-${tag}`)
      const out = []
      for (const url of [`/projects/${RYAN}/schedule`, `/projects/${BEN}/schedule`, `/projects/${RYAN}/floor-plan`, `/projects/${RYAN}/floor-plan?markup=1`, `/projects/${RYAN}/messages`, `/projects/${BEN}/messages`, `/chat?open=${encodeURIComponent(`project:${RYAN}`)}`]) {
        await go(p, url, 1400); const s = await sideways(p); if (s > 1) out.push(`${url} ${s}`)
      }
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
