// The pending calls build 2026-11-03 · SX — the shell, Settings, Company and the website. Vicky answered every card "As recommended"; one block
// per card, each asserting the card's rule (never another round's count), its numbers read from the records:
//  1 · c08       a dialog's subtitle reads 14/20 on a phone, 12/16 from 768 (the house head, REG-4860)
//  2 · c03       Your profile's switch is "Open to new leads" (its line kept); ⌘K names the row so and still finds "take new leads" (REG-4861)
//  3 · c04       Company › Profile's header button reads "Save changes"; the About card keeps its own Save (REG-4862); a phone saves from its foot (the phone pass 2026-11-29, a deliberate change — REG-7204)
//  4 · c02-r08   Team workload's key explains the bar's two marks — a filled dash "projects", a faint one "room"; the rows keep their words (REG-4863)
//  5 · c02-r05   See all's All view gathers the projects' to-dos at its end under "Project to-dos · n · …", the first three with their verbs, then
//                "Show m more project to-dos" opens the rest in place; every other row keeps its rank; a tab other than All lists as before (REG-4864)
//  6 · c02-r16   at a desk the Maison AI button slides 28 px into the margin while words or a control sit under its corner — in sight, the count
//                under it pressable — whole again with the pointer on it and on a keyboard focus (REG-4865)
//  7 · c02-r73   the prototype's notes sit in the house Demo chip: a meeting's listening line keeps the studio's half; Hangouts' sample line is
//                one chip beside the search (no "Sample" on a card) and a Hangout's page wears the chip; Lead credits' and Reviews' stand-in
//                line is the chip in the view's bar; a tap opens the chip's sentence on a phone (REG-4866…4868)
//  8 · c02-rs6   (a) the whose chip sits above the name in the 3D Space Planner and the AI Visualizer, the name whole; (b) a phone's
//                Visualizer card foot wraps whole; (c) a deal's words wrap in the ribbon, under Featured; (d) the deal dialog says the end in its
//                chip and only the start in its line; (e) "Rules for" and the kind chips on one line (REG-4869…4873)
//  9 · c02-pages Studio notifications folds by area: eleven heads whose counts are every event, the first open, the rest hidden but on the
//                page; Open all / Close all; Message wording folds by the same areas; Messages to clients folds its words; a reader opens the
//                folds too (REG-4874)
// 10 · p1-a5     Add member is refused once every seat on the plan is used — the line is the reason, the button rests and says "Add a seat
//                first"; a member who takes no seat is never refused; the server refuses in the same words; an Admin reads who changes the
//                seats (REG-4875)
// 11 · c16       the viewport asks for interactive-widget=resizes-content; with the keys up on a resized page (a phone at 390×524 after a field
//                takes focus) the dock frame, the site bar and the Maison AI button step away and the field stays in sight; nothing at rest
//                changes; the keys down puts everything back (REG-4877)
// 12 · c35       sign-up's code step has the news box, unticked; a studio started with it ticked keeps its Owner's consent and the moment; one
//                started without keeps nothing (REG-4876) — runs last: a sign-up opens its new studio; the probe opens the demo again and
//                removes the studios it made
// Run against `next start` on a scratch copy of the demo (DATABASE_URL on the same command) — never local.db. Every table it changes is put back
// in `finally`. Usage: NODE_PATH=$PWD/node_modules node verify-pc-sx.cjs <scratch.db> [shotDir] [base]   (ONLY=1,5 runs those blocks)
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const REPO = path.resolve(__dirname, '../../..')
const dir = dirArg || path.join(REPO, 'design-source/verify/pending-calls/sx')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || baseArg || 'http://localhost:3940'
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean)
const want = (n) => !ONLY.length || ONLY.includes(String(n))
const HOME = `${path.resolve(DB)}.studios`   // where the server keeps the studios a sign-up starts (lib/studios/registry.ts)
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (file, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${file}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const jsonOn = (file, q) => { const out = execSync(`sqlite3 -cmd ".timeout 30000" -json "${file}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sql = (q) => sqlOn(DB, q)
const json = (q) => jsonOn(DB, q)
const one = (q) => sql(q).split('\n')[0] ?? ''
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `pc-sx-${process.pid}.sql`); fs.writeFileSync(f, text); try { execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 256 * 1024 * 1024 }) } finally { fs.unlinkSync(f) } }
let pass = 0, fail = 0
const ok = (cond, name, more = '') => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more) } }
/* (the consistency round 2026-11-25, a deliberate change) the regression now copies Urban Home Design (the demo's persona studio, `<db>.studios/urban-home.db`) beside each
   probe's DB: a studio found there is the base's, not one this probe started — it is never counted as made, and it stays */
const FOUND = (() => { try { return fs.readdirSync(HOME) } catch { return [] } })()
const foundStudio = (f) => FOUND.some((k) => f === k || (/\.db$/.test(k) && f.startsWith(k)))   // a found studio and its -wal / -shm
const made = () => { try { return fs.readdirSync(HOME).filter((f) => /\.db$/.test(f) && !foundStudio(f)) } catch { return [] } }

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const DESK = { viewport: { width: 1440, height: 1024 } }
const ROOM = 524   // a 390 × 844 phone with a 320 px keyboard up, on a page the keyboard resized (Android, resizes-content)

;(async () => {
  if (made().length) { console.log(`  ✗ ${HOME} already holds studios — start from a clean scratch copy`); process.exit(1) }
  const b = await chromium.launch()
  const errors = []
  { const w = await b.newPage(); await w.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await w.waitForTimeout(2000); await w.close() }   // the app's own lazy writes first
  const you0 = one(`select id from members where is_you = 1`)
  const TABLES = sql(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%' order by name`).split('\n').filter(Boolean)
  const hashOf = (t) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "select * from \\"${t}\\" order by rowid" | shasum`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
  const before = new Map(TABLES.map((t) => [t, hashOf(t)]))
  const kept = new Map(TABLES.map((t) => [t, json(`select * from "${t}"`)]))
  const putBack = () => {
    const changed = TABLES.filter((t) => hashOf(t) !== before.get(t))
    if (!changed.length) return changed
    let text = 'PRAGMA foreign_keys = OFF;\nBEGIN;\n'
    for (const t of changed) {
      text += `DELETE FROM "${t}";\n`
      for (const r of kept.get(t)) text += `INSERT INTO "${t}" (${Object.keys(r).map((k) => `"${k}"`).join(',')}) VALUES (${Object.values(r).map(lit).join(',')});\n`
    }
    sqlFile(text + `UPDATE members SET is_you = (id = '${you0}');\nCOMMIT;\n`)
    return changed
  }
  const as = (id) => sql(`update members set is_you = (id = '${id}')`)
  const ctxOf = (o) => b.newContext({ ...o, reducedMotion: 'reduce' })
  const page = async (c, tag) => { const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 160)}`)); return p }
  const settle = (p, ms = 800) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 1500) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, ms) }
  const shot = (p, name, o = {}) => p.screenshot({ path: path.join(dir, `${name}.png`), ...o })
  const text = (l) => l.innerText().then((t) => t.replace(/\s+/g, ' ').trim()).catch(() => '')
  const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - screen.width)
  const snack = async (p, re) => { for (let i = 0; i < 30; i++) { const t = (await p.locator('[role="status"]').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' '); if (re.test(t)) return t; await p.waitForTimeout(200) } return (await p.locator('[role="status"]').allInnerTexts().catch(() => [])).join(' | ') }
  const OWNER = one(`select id from members where role = 'Owner' and is_active = 1 order by name limit 1`)
  const OWNER_NAME = one(`select name from members where id = '${OWNER}'`)
  const ADMIN = one(`select id from members where role = 'Admin' and is_active = 1 order by name limit 1`)
  const DESIGNER = one(`select id from members where role = 'Designer' and is_active = 1 order by name limit 1`)

  try {
    // ── 1 · c08 — a dialog's subtitle on a phone ──────────────────────────────────────────────────────────────────────────────────────
    if (want(1)) {
      console.log('1 · c08 — a dialog’s subtitle reads 14/20 on a phone')
      as(OWNER)
      for (const [tag, o, size] of [['390', PHONE, '14px/20px'], ['1440', DESK, '12px/16px']]) {
        const c = await ctxOf(o); const p = await page(c, `c08-${tag}`)
        await go(p, '/settings?section=notifications', 1800)
        const edit = p.getByTestId('message-new_lead-whatsapp').getByRole('button', { name: 'Edit' })
        if (tag === '390') await edit.tap(); else await edit.click()
        await settle(p, 700)
        const sub = p.locator('[role="dialog"] [data-surface-head] h2 + span').first()
        const got = await sub.evaluate((e) => `${getComputedStyle(e).fontSize}/${getComputedStyle(e).lineHeight}`).catch(() => '')
        ok(got === size, `${tag}: the subtitle under "${await text(p.locator('[role="dialog"] [data-surface-head] h2').first())}" reads ${size}`, got)
        const title = await p.locator('[role="dialog"] [data-surface-head] h2').first().evaluate((e) => getComputedStyle(e).fontSize).catch(() => '')
        ok(title === '20px', `${tag}: the title stays 20`, title)
        await shot(p, `c08-subtitle-${tag}`)
        await c.close()
      }
    }

    // ── 2 · c03 — one name for the switch ────────────────────────────────────────────────────────────────────────────────────────────
    if (want(2)) {
      console.log('2 · c03 — "Open to new leads" on Your profile and in ⌘K')
      as(OWNER)
      const c = await ctxOf(DESK); const p = await page(c, 'c03')
      await go(p, '/profile', 1500)
      const row = p.getByTestId('profile-accepting')
      ok(/^Open to new leads New leads can be assigned to you$/.test(await text(row)), 'Your profile › New leads: "Open to new leads" over its line, unchanged', await text(row))
      ok(await row.getByRole('switch', { name: 'Open to new leads' }).count() === 1, '…the switch carries the same name')
      ok(!/Take new leads/.test(await text(p.locator('main, body').first())), '"Take new leads" is said nowhere on the page')
      await row.scrollIntoViewIfNeeded(); await shot(p, 'c03-profile-1440')
      await p.keyboard.press('Meta+k'); await settle(p, 500)
      const box = p.getByRole('combobox', { name: 'Search the studio' })
      if (!(await box.isVisible().catch(() => false))) { await p.keyboard.press('Control+k'); await settle(p, 500) }
      await box.fill('take new leads'); await settle(p, 1200)
      ok(await p.locator('[id^="gs-opt-"]').filter({ hasText: 'Open to new leads' }).count() >= 1 && await p.locator('[id^="gs-opt-"]').filter({ hasText: 'Take new leads' }).count() === 0, '⌘K: "take new leads" finds the row, named "Open to new leads"')
      await shot(p, 'c03-search-1440')
      await c.close()
      const q = await ctxOf(PHONE); const m = await page(q, 'c03-390')
      await go(m, '/profile', 1500)
      ok(/^Open to new leads/.test(await text(m.getByTestId('profile-accepting'))), '390: the same name')
      await m.getByTestId('profile-new-leads').scrollIntoViewIfNeeded(); await shot(m, 'c03-profile-390')
      await q.close()
    }

    // ── 3 · c04 — Company › Profile's Save changes ───────────────────────────────────────────────────────────────────────────────────
    if (want(3)) {
      console.log('3 · c04 — Company › Profile: Discard · Save changes; the About card keeps its Save')
      as(OWNER)
      for (const [tag, o] of [['1440', DESK], ['390', PHONE]]) {
        const c = await ctxOf(o); const p = await page(c, `c04-${tag}`)
        await go(p, '/company/profile', 1800)
        const head = p.locator('header').first()
        if (tag === '1440') {
          ok(await p.getByRole('button', { name: 'Save changes', exact: true }).count() === 1 && await p.getByRole('button', { name: 'Save', exact: true }).count() === 0, `${tag}: the header's button reads "Save changes" (and no bare "Save" is left beside it)`)
          ok(await p.getByRole('button', { name: 'Save the About page' }).count() === 1, `${tag}: the About card keeps its own Save ("Save the About page" to a screen reader)`)
          ok(await p.getByRole('button', { name: 'Save changes', exact: true }).isDisabled(), `${tag}: …greyed out while nothing in the company details changed`)
        } else {
          /* (the phone pass 2026-11-29, a deliberate change — REG-7204) a phone saves from its foot: at rest no Save changes shows; a change brings
             the save bar (Discard · Save changes), and Discard puts it away. The About card keeps its own Save. */
          ok(await p.getByRole('button', { name: 'Save changes', exact: true }).count() === 0 && await p.getByRole('button', { name: 'Save', exact: true }).count() === 0 && await p.getByTestId('save-bar').count() === 0, `${tag}: at rest no Save changes and no bare "Save" — the phone saves from its foot (the phone pass 2026-11-29, a deliberate change)`)
          ok(await p.getByRole('button', { name: 'Save the About page' }).count() === 1, `${tag}: the About card keeps its own Save ("Save the About page" to a screen reader)`)
          const nameBox = p.getByRole('textbox', { name: 'Company name' }).first()
          const was = await nameBox.inputValue()
          await nameBox.fill(was + ' x'); await p.waitForTimeout(500)
          const bar = p.getByTestId('save-bar')
          ok(await bar.count() === 1 && await bar.getByRole('button', { name: 'Save changes', exact: true }).isEnabled() && await bar.getByRole('button', { name: 'Discard', exact: true }).count() === 1, `${tag}: a change brings the foot's Discard · Save changes (the phone pass 2026-11-29, a deliberate change)`)
          await bar.getByRole('button', { name: 'Discard', exact: true }).click(); await p.waitForTimeout(600)
          ok(await p.getByTestId('save-bar').count() === 0 && await nameBox.inputValue() === was, `${tag}: …Discard puts the name back and the bar away (the phone pass 2026-11-29, a deliberate change)`)
        }
        void head
        await shot(p, `c04-profile-${tag}`)
        await c.close()
      }
    }

    // ── 4 · c02-r08 — Team workload's key ────────────────────────────────────────────────────────────────────────────────────────────
    if (want(4)) {
      console.log('4 · c02-r08 — Team workload’s key explains the bar')
      as(OWNER)
      const c = await ctxOf(DESK); const p = await page(c, 'c02-r08')
      await go(p, '/dashboard', 2500)
      const card = p.locator('[data-card="team"]').first()
      if (await card.count()) {
        const key = p.getByTestId('team-legend')
        ok((await text(key)) === 'projects room', 'the head\'s key reads its two marks\' words: "projects" · "room"', await text(key))
        const marks = await key.locator('i').evaluateAll((els) => els.map((e) => ({ s: e.getAttribute('data-s'), bg: getComputedStyle(e).backgroundColor })))
        const row = await card.locator('[data-testid="team-segments"] i').evaluateAll((els) => Object.fromEntries(els.map((e) => [e.getAttribute('data-s'), getComputedStyle(e).backgroundColor])))
        ok(marks.length === 2 && marks[0].s === 'filled' && marks[1].s === 'empty' && (!row.filled || marks[0].bg === row.filled) && (!row.empty || marks[1].bg === row.empty), 'its marks are the bar\'s own: the filled one and the faint one', JSON.stringify({ marks, row }))
        const loads = await card.getByTestId('team-load').allInnerTexts()
        ok(loads.length > 0 && loads.every((t) => /^(\d+ of \d+ projects?|Full \(\d+ of \d+\)|\d+ over)$/.test(t.trim())), 'the rows keep their words ("2 of 3 projects", "Full (2 of 2)")', loads.join(' · '))
        await card.scrollIntoViewIfNeeded(); await card.screenshot({ path: path.join(dir, 'c02-r08-team-1440.png') })
      } else ok(true, 'no Team workload card for this viewer (nothing to read)')
      await c.close()
      const q = await ctxOf(PHONE); const m = await page(q, 'c02-r08-390')
      await go(m, '/dashboard', 2500)
      const k2 = m.getByTestId('team-legend')
      if (await k2.count()) { ok((await text(k2)) === 'projects room', '390: the same key'); await m.locator('[data-card="team"]').first().scrollIntoViewIfNeeded(); await shot(m, 'c02-r08-team-390') }
      await q.close()
    }

    // ── 5 · c02-r05 — See all gathers the projects' to-dos ───────────────────────────────────────────────────────────────────────────
    if (want(5)) {
      console.log('5 · c02-r05 — See all: the projects’ to-dos at the end')
      as(OWNER)
      for (const [tag, o] of [['1440', DESK], ['390', PHONE]]) {
        const c = await ctxOf(o); const p = await page(c, `c02-r05-${tag}`)
        await go(p, '/dashboard', 2500)
        const more = p.locator('[data-card="needs"] [data-testid="needs-more"]')
        if (!(await more.count())) { ok(true, `${tag}: no See all (the list fits the card)`); await c.close(); continue }
        const n = Number((await text(p.locator('[data-card="needs"] [data-testid="needs-count"]'))).replace(/[^0-9]/g, '') || 0)   // (the consistency round 2026-11-25, a deliberate change) A4-05: "See all" says no number — the head's count is what it opens
        const cardRows = await p.locator('[data-card="needs"] [data-inbox-row]').count()
        if (tag === '390') await more.tap(); else await more.click()
        await settle(p, 900)
        const list = p.getByTestId('needs-all-list')
        const standing = p.getByTestId('needs-standing')
        if (!(await standing.count())) { ok(true, `${tag}: no project to-do waits (nothing to gather)`); await c.close(); continue }
        const head = await text(p.getByTestId('needs-standing-head'))
        const m = /^Project to-dos · (\d+) · set-up steps, starts, a schedule to share, a weekly update, a contractor to book, compliance$/.exec(head)
        ok(!!m, `${tag}: the heading "Project to-dos · n · …" with its caption`, head)
        const total = Number(m?.[1] ?? 0)
        const shown = await standing.locator('[data-inbox-row]').count()
        ok(shown === Math.min(3, total), `${tag}: the first three show with their own verbs (${shown} of ${total})`)
        ok(await standing.locator('[data-inbox-row]').evaluateAll((els) => els.every((e) => e.querySelectorAll('[data-row-actions] button').length >= 1)), `${tag}: …each with its verb`)
        const lastChild = await list.evaluate((e) => e.lastElementChild?.getAttribute('data-testid'))
        ok(lastChild === 'needs-standing', `${tag}: the heading and its rows are the list's end — every decision reads first`)
        if (total > 3) {
          const sm = p.getByTestId('needs-standing-more')
          ok((await text(sm)) === `Show ${total - 3} more project ${total - 3 === 1 ? 'to-do' : 'to-dos'}`, `${tag}: "Show ${total - 3} more project to-dos"`, await text(sm))
          await shot(p, `c02-r05-see-all-${tag}`)
          if (tag === '390') await sm.tap(); else await sm.click()
          await settle(p, 600)
          ok(await standing.locator('[data-inbox-row]').count() === total, `${tag}: …which opens the rest in place`)
        } else await shot(p, `c02-r05-see-all-${tag}`)
        const all = await list.locator('[data-inbox-row]').count()
        ok(all === n, `${tag}: every one of the head's ${n} is in the drawer (${all})`)
        ok(cardRows > 0 && cardRows <= 5 && cardRows < n, `${tag}: the card itself is as it was — its first ${cardRows} rows, then See all (${n})`)
        /* a tab other than All lists as before — no gathering */
        const tab = p.getByTestId('needs-all').locator('[data-testid="needs-chips"] [role="radio"]').nth(1)
        if (await tab.count()) {
          if (tag === '390') await tab.tap(); else await tab.click()
          await settle(p, 500)
          ok(await p.getByTestId('needs-standing').count() === 0, `${tag}: a tab other than All lists as before (no gathering)`)
        }
        await c.close()
      }
    }

    // ── 6 · c02-r16 — the Maison AI button slides into the margin at a desk ─────────────────────────────────────────────────────────
    if (want(6)) {
      console.log('6 · c02-r16 — at a desk the button slides into the margin while something sits under it')
      as(OWNER)
      const c = await ctxOf({ ...DESK, reducedMotion: 'no-preference' }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`c02-r16: ${String(e).slice(0, 160)}`))
      /* (Members calm 2026-11-22, a deliberate change) Company › Members is one quiet screen now — nothing sits under the button's corner there; Finance › Vendors' list keeps its row tools under it */
      await go(p, '/company/finance/vendors', 2200)
      await p.mouse.move(4, 4); await settle(p, 1600)
      const fab = p.locator('[data-maison-fab]').first()
      const read = () => fab.evaluate((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return { aside: e.getAttribute('data-aside'), t: cs.transform, op: cs.opacity, left: Math.round(r.left), right: Math.round(r.right), restLeft: Math.round(parseFloat(cs.left)), top: Math.round(parseFloat(cs.top)), w: e.offsetWidth, h: e.offsetHeight, vw: innerWidth } })
      /* (the consistency round 2026-11-25, a deliberate change — F2 REG-6317, R5) Finance's row ⋮ now waits for the pointer, and a control nobody can
         see is passed over (the FAB's `seen`, To-dos round 2's landing): at rest the button stays whole over the hidden ⋮; the moment the row is pointed at, the ⋮
         shows and the button slides 28 px into the margin so the ⋮ takes its press — the same rule, read on the row's hover */
      const st0 = await read()
      ok(st0.aside === null && st0.t === 'none', `Company › Finance › Vendors: at rest the row's ⋮ under its corner waits for the pointer — the button rests whole (the consistency round 2026-11-25, a deliberate change)`, JSON.stringify(st0))
      const rowAt = await p.evaluate(({ l, t, w, h }) => { const n = document.elementsFromPoint(l + w / 2, t + h / 2).find((x) => !x.closest('[data-maison-fab]') && x.closest('[role="row"]')); const r = n && n.closest('[role="row"]').getBoundingClientRect(); return r ? { x: Math.round(r.left + 100), y: Math.round(r.top + r.height / 2) } : null }, { l: st0.restLeft, t: st0.top, w: st0.w, h: st0.h })
      if (rowAt) { await p.mouse.move(rowAt.x, rowAt.y); await settle(p, 1400) }
      const st = await read()
      /* something of the page under its resting corner — the rule's condition, read from the page */
      const under = await p.evaluate(({ l, t, w, h }) => { const el = document.elementsFromPoint(l + w / 2, t + h / 2).find((n) => !n.closest('[data-maison-fab]')); return el ? (el.textContent || '').trim().slice(0, 40) : '' }, { l: st.restLeft, t: st.top, w: st.w, h: st.h })
      ok(!!rowAt && st.aside === 'edge' && /matrix\(1, 0, 0, 1, 28, 0\)/.test(st.t) && st.op === '1', 'Company › Finance › Vendors: the row pointed at, its ⋮ under the corner shows and the button slides 28 px out, in full colour (the consistency round 2026-11-25, a deliberate change)', JSON.stringify(st))   // (Members calm 2026-11-22, a deliberate change)
      ok(st.left < st.vw && st.left + 32 <= st.vw, '…in sight: two thirds of it on the screen, the spark pressable', `${st.left} of ${st.vw}`)
      const hit = await p.evaluate(({ l, t, h }) => { const el = document.elementFromPoint(l + 8, t + h / 2); return el ? !!el.closest('[data-maison-fab]') : true }, { l: st.restLeft, t: st.top, h: st.h })
      ok(!hit, `…and what sat under its corner is reached by the pointer there ("${under}")`)
      await shot(p, 'c02-r16-vendors-1440', { clip: { x: 760, y: 700, width: 680, height: 324 } })
      await p.mouse.move(st.vw - 16, st.top + st.h / 2); await settle(p, 700)
      ok(await fab.evaluate((e) => e.getAttribute('data-aside')) === null, 'the pointer on it: it slides back whole')
      if (rowAt) { await p.mouse.move(rowAt.x, rowAt.y); await settle(p, 1400) }
      ok(await fab.evaluate((e) => e.getAttribute('data-aside')) === 'edge', '…and out again when the pointer leaves it for the row (the consistency round 2026-11-25, a deliberate change)')
      await p.mouse.move(4, 4); await settle(p, 1400)
      await fab.locator('button').focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await settle(p, 500)
      const kb = await fab.evaluate((e) => ({ focus: e.querySelector('button')?.matches(':focus-visible'), t: getComputedStyle(e).transform }))
      ok(kb.focus && kb.t === 'none', 'a keyboard focus holds it whole in its corner', JSON.stringify(kb))
      await c.close()
    }

    // ── 7 · c02-r73 — the prototype's notes in the Demo chip ─────────────────────────────────────────────────────────────────────────
    if (want(7)) {
      console.log('7 · c02-r73 — the prototype’s notes sit in the Demo chip')
      as(OWNER)
      const LISTENING = 'Listening isn’t connected in this prototype — the words come from what you type or paste.'
      const meeting = one(`select m.id from meetings m join leads l on l.id = m.lead_id where m.status = 'planned' and l.deleted_at is null order by m.starts_at limit 1`)
      const sampleEvent = one(`select id from hangout_events where sample = 1 order by starts_on limit 1`)
      const c = await ctxOf(DESK); const p = await page(c, 'c02-r73')
      if (meeting) {
        await go(p, `/meetings/${meeting}`, 2200)
        const line = p.getByTestId('room-stand-in').first()
        ok(/^(info )?Type what’s said, or paste a transcript — Meeting Copilot reads it as you go\./.test(await text(line)), 'a planned meeting: the line keeps the studio’s half', await text(line))
        ok(!/Listening isn’t connected/.test(await text(line)), '…the prototype’s half is not on the line')
        const chip = line.getByTestId('room-stand-in-demo')
        ok(await chip.getAttribute('role') === 'note' && await chip.getAttribute('aria-label') === LISTENING && /DEMO|Demo/.test(await text(chip)), '…it is the Demo chip at the line’s end, its sentence the chip’s')
        await chip.hover(); await settle(p, 900)
        ok((await text(p.locator('[role="tooltip"]').first())) === LISTENING, '…which opens on a hover')
        await line.scrollIntoViewIfNeeded(); await shot(p, 'c02-r73-meeting-1440')
      } else ok(true, 'no planned meeting in this base (nothing to read)')
      await go(p, '/qanvast-ops/hangouts', 1800)
      const sample = json(`select count(*) n from hangout_events where sample = 1`)[0]?.n > 0
      const hchip = p.getByTestId('hangouts-sample')
      if (sample) {
        ok(await hchip.getAttribute('role') === 'note' && await hchip.getAttribute('aria-label') === 'Sample Hangouts written for the demo — Qanvast’s own events come through its feed.', 'Hangouts: one Demo chip carries the sample sentence, word for word')
        const box = await hchip.boundingBox(), search = await p.locator('input[placeholder="Search Hangouts"]').first().boundingBox({ timeout: 5000 }).catch(() => null)
        ok(!!box && !!search && Math.abs((box.y + box.height / 2) - (search.y + search.height / 2)) < 8 && box.x < search.x, '…beside the search, on its row')
        const sampled = await p.locator('[data-card="hangout-card"]').evaluateAll((els) => els.filter((e) => /\bSample\b/.test(e.innerText)).length)
        ok(sampled === 0, 'no card says "Sample" any more — the chip says it once')
        ok(!/Sample Hangouts written for the demo/.test(await text(p.locator('main').first())), 'the sentence is not a line under the list')
        await hchip.hover(); await settle(p, 900); await shot(p, 'c02-r73-hangouts-1440')
      } else ok(await hchip.count() === 0, 'a real feed: no Demo chip')
      if (sampleEvent) {
        await go(p, `/qanvast-ops/hangouts/${sampleEvent}`, 1800)
        const pc = p.getByTestId('hangout-sample')
        ok(await pc.getAttribute('role') === 'note' && /A sample Hangout written for the demo/.test(await pc.getAttribute('aria-label') ?? ''), 'a sample Hangout\'s page wears the Demo chip by its status')
        await shot(p, 'c02-r73-hangout-1440', { clip: { x: 0, y: 0, width: 1440, height: 200 } })
      }
      for (const [url, tag] of [['/qanvast-ops/credits', 'credits'], ['/qanvast-ops/reviews', 'reviews']]) {
        await go(p, url, 2200)
        const ac = p.getByTestId('qanvast-account-sample')
        if (await ac.count()) {
          ok(await ac.getAttribute('role') === 'note' && /^Simulated on this prototype — the credits follow your Qanvast leads/.test(await ac.getAttribute('aria-label') ?? '') && await p.getByTestId('qanvast-account-bar').locator('[data-testid="qanvast-account-sample"]').count() === 1, `${tag}: the stand-in's sentence is the Demo chip in the view's bar`)
          ok(!/Simulated on this prototype — the credits follow/.test(await text(p.locator('main').first())), `${tag}: …not a line at the foot`)
          await shot(p, `c02-r73-${tag}-1440`)
        } else ok(true, `${tag}: Qanvast connected — no chip (nothing to read)`)
      }
      await c.close()
      /* a finger: the chip answers a tap (the house tooltip, RS1) */
      const q = await ctxOf(PHONE); const m = await page(q, 'c02-r73-390')
      await go(m, '/qanvast-ops/hangouts', 1800)
      if (await m.getByTestId('hangouts-sample').count()) {
        await m.getByTestId('hangouts-sample').tap(); await settle(m, 700)
        ok(/Sample Hangouts written for the demo/.test(await text(m.locator('[role="tooltip"]').first())), '390: a tap on the Demo chip opens its sentence')
        ok(await sideways(m) <= 1, '390: no sideways scroll')
        await shot(m, 'c02-r73-hangouts-390')
      }
      await q.close()
    }

    // ── 8 · c02-rs6 — five cut-offs and repeats ──────────────────────────────────────────────────────────────────────────────────────
    if (want(8)) {
      console.log('8 · c02-rs6 — five spots read whole and once')
      as(OWNER)
      const c = await ctxOf(DESK); const p = await page(c, 'c02-rs6')
      const layout = one(`select l.id from space_layouts l where l.deleted_at is null and l.lead_id is not null order by length(l.name) desc limit 1`) || one(`select id from space_layouts where deleted_at is null limit 1`)
      const design = one(`select id from visualizer_designs where deleted_at is null and lead_id is not null limit 1`)
      const stacked = async (bar, chipSel) => p.evaluate(({ bar, chipSel }) => {
        const root = document.querySelector(`[data-testid="${bar}"]`); if (!root) return null
        const h1 = root.querySelector('h1'), chip = chipSel ? root.querySelector(chipSel) : h1?.parentElement?.parentElement?.querySelector('[class*="whose"]') ?? root.querySelector('[class*="whose"]')
        const box = (chip?.firstElementChild ?? chip)?.getBoundingClientRect(), t = h1?.getBoundingClientRect()
        return box && t ? { above: box.bottom <= t.top + 1, whole: h1.scrollWidth <= h1.clientWidth + 1, name: h1.textContent } : null
      }, { bar, chipSel })
      if (layout) {
        await go(p, `/planner/${layout}`, 3000)
        const s = await stacked('planner-topbar', null)
        ok(!!s && s.above && s.whole, `(a) 3D Space Planner: the whose chip above "${s?.name}", the name whole`, JSON.stringify(s))
        await shot(p, 'c02-rs6-a-planner-1440', { clip: { x: 0, y: 0, width: 1440, height: 120 } })
      }
      if (design) {
        await go(p, `/visualizer/${design}`, 3200)
        const s = await stacked('viz-topbar', '[data-testid="viz-kind-chip"]')
        ok(!!s && s.above && s.whole, `(a) AI Visualizer: the kind chip above "${s?.name}", the name whole`, JSON.stringify(s))
        await shot(p, 'c02-rs6-a-visualizer-1440', { clip: { x: 0, y: 0, width: 1440, height: 120 } })
      }
      await go(p, '/marketplace', 2200)
      const ribbons = await p.locator('[data-testid="brand-deal"]').evaluateAll((els) => els.map((e) => { const f = e.closest('[class*="ribbons"]')?.querySelector('[data-testid="brand-featured"]'); const r = e.getBoundingClientRect(); return { whole: e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1, lines: Math.round(r.height / 16), under: f ? f.getBoundingClientRect().bottom <= r.top + 1 : true } }))
      ok(ribbons.length > 0 && ribbons.every((r) => r.whole && r.lines <= 3), `(c) Marketplace: every deal's words read whole in its ribbon, on up to two lines (${ribbons.length})`, JSON.stringify(ribbons.filter((r) => !r.whole)))
      ok(ribbons.every((r) => r.under), '(c) …under Featured where there is one')
      await shot(p, 'c02-rs6-c-marketplace-1440', { clip: { x: 0, y: 330, width: 1440, height: 320 } })
      if (await p.getByTestId('brand-deal').count()) {
        await p.getByTestId('brand-deal').first().click(); await settle(p, 1000)
        const dlg = p.getByTestId('deal-dialog')
        const run = await text(dlg.getByTestId('deal-run'))
        const chip = (await dlg.locator('[class*="dealMeta"]').innerText().catch(() => '')).replace(/\s+/g, ' ')
        ok(/^(Started|Starts) \d{1,2} [A-Z][a-z]{2}( ’\d\d)?$/.test(run) && !/Runs|–/.test(run), `(d) the deal's line says only its start ("${run}")`)
        ok(/UNTIL|Until|ENDS|Ends/i.test(chip) && !/STARTS|Starts/.test(chip), `(d) …and its chip the end ("${chip.trim()}")`)
        await shot(p, 'c02-rs6-d-deal-1440')
        await p.keyboard.press('Escape'); await settle(p, 400)
      }
      await go(p, '/compliance?tab=rules', 2000)
      const title = p.getByTestId('navigator-rules-title')
      const row = await p.evaluate(() => { const t = document.querySelector('[data-testid="navigator-rules-title"]')?.getBoundingClientRect(); const k = document.querySelector('[data-testid="navigator-kind"]')?.getBoundingClientRect(); return t && k ? { dy: Math.abs((t.top + t.height / 2) - (k.top + k.height / 2)), after: k.left > t.right } : null })
      ok((await text(title)) === 'Rules for' && /^Rules for (an HDB flat|a condo|a landed home)$/.test(await title.getAttribute('aria-label') ?? ''), '(e) the head reads "Rules for" (a screen reader hears the whole sentence)')
      ok(!!row && row.dy < 8 && row.after, '(e) …and the kind chips continue it on its line', JSON.stringify(row))
      await shot(p, 'c02-rs6-e-rules-1440', { clip: { x: 0, y: 0, width: 1440, height: 320 } })
      await c.close()
      /* (b) a phone's Visualizer card foot wraps whole */
      const q = await ctxOf(PHONE); const m = await page(q, 'c02-rs6-390')
      await go(m, '/visualizer', 2400)
      const foot = m.locator('[class*="footLine"]').first()
      if (await foot.count()) {
        await foot.scrollIntoViewIfNeeded(); await settle(m, 300)
        const f = await foot.evaluate((e) => { const u = e.parentElement; return { ws: getComputedStyle(e).whiteSpace, lines: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight || '20')), cut: u ? u.scrollWidth > u.clientWidth + 1 : false, words: e.textContent } })
        ok(f.ws === 'normal' && !f.cut && /edited/.test(f.words), `(b) 390: the card's rooms · edited line wraps whole (${f.lines} lines: "${f.words}")`, JSON.stringify(f))
        await m.evaluate(() => window.scrollBy(0, 120)); await settle(m, 300)
        await shot(m, 'c02-rs6-b-visualizer-390')
      } else ok(true, '(b) no design on the Visualizer (nothing to read)')
      ok(await sideways(m) <= 1, '390: the Visualizer has no sideways scroll')
      await go(m, '/compliance?tab=rules', 1800)
      ok(await sideways(m) <= 1, '390: Rules by home has no sideways scroll'); await shot(m, 'c02-rs6-e-rules-390')
      await go(m, '/marketplace', 2000); await shot(m, 'c02-rs6-c-marketplace-390')
      await q.close()
    }

    // ── 9 · c02-pages — Studio notifications folds by area ───────────────────────────────────────────────────────────────────────────
    if (want(9)) {
      console.log('9 · c02-pages — Studio notifications folds by area')
      as(OWNER)
      const c = await ctxOf(DESK); const p = await page(c, 'c02-pages')
      await go(p, '/settings?section=notifications', 2200)
      const heads = p.locator('[data-testid^="events-area-"]')
      const nHeads = await heads.count()
      const counts = (await heads.allInnerTexts()).map((t) => Number(/· (\d+) events?/.exec(t)?.[1] ?? 0))
      const rows = await p.locator('[data-testid="notification-channels"] [data-testid^="event-"]').count()
      ok(nHeads === 11 && counts.reduce((a, x) => a + x, 0) === rows, `eleven area heads whose counts are every event on the page (${counts.join(' + ')} = ${rows})`)
      ok(/^Leads · \d+ events?$/.test((await heads.first().innerText()).replace(/\s+/g, ' ').replace(/^expand_less /, '').trim()) && await heads.first().getAttribute('aria-expanded') === 'true', 'Leads first, open')
      const visible = await p.locator('[data-testid="notification-channels"] [data-testid^="event-"]:visible').count()
      ok(visible === counts[0], `only the open area's events are drawn (${visible} of ${rows}) — the rest are on the page, hidden, one press away`)
      const h0 = await p.evaluate(() => document.documentElement.scrollHeight)
      ok(h0 < 12000, `the page is folded (${h0} px at 1440; 27,792 before)`)
      await shot(p, 'c02-pages-notifications-1440', { fullPage: true, clip: { x: 0, y: 0, width: 1440, height: Math.min(h0, 2400) } })
      /* a closed area opens in place */
      const tasks = p.getByTestId('events-area-tasks')
      await tasks.click(); await settle(p, 300)
      ok(await tasks.getAttribute('aria-expanded') === 'true' && await p.getByTestId('event-task_comment').isVisible(), 'a press opens Tasks and files in place — its events with their switches')
      await p.getByTestId('events-open-all').click(); await settle(p, 400)
      ok(await p.locator('[data-testid="notification-channels"] [data-testid^="event-"]:visible').count() === rows && /Close all/.test(await text(p.getByTestId('events-open-all'))), 'Open all draws every event; the press then reads "Close all"')
      await p.getByTestId('events-open-all').click(); await settle(p, 400)
      ok(await p.locator('[data-testid="notification-channels"] [data-testid^="event-"]:visible').count() === 0, 'Close all folds every area')
      /* Message wording by the same areas */
      const wheads = p.locator('[data-testid^="words-area-"]')
      const wn = await wheads.count()
      const msgs = (await wheads.allInnerTexts()).map((t) => Number(/· (\d+) messages?, WhatsApp and email/.exec(t.replace(/\s+/g, ' '))?.[1] ?? 0))
      const allMsgs = await p.locator('[data-testid="notification-messages"] [data-testid^="message-"]').count()
      ok(wn >= 10 && msgs.reduce((a, x) => a + x, 0) === allMsgs, `Message wording folds by the same areas, each "n messages, WhatsApp and email" (${msgs.join(' + ')} = ${allMsgs})`)
      ok(await wheads.first().getAttribute('aria-expanded') === 'true' && await p.getByTestId('message-new_lead-whatsapp').isVisible() && !(await p.getByTestId('message-project_created-email').isVisible()), '…its first area open, the others folded')
      const proj = p.getByTestId('words-area-projects'); await proj.click(); await settle(p, 300)
      ok(await p.getByTestId('message-project_created-email').isVisible(), '…a press opens Projects\' messages, each with its Edit')
      /* Messages to clients: its table as it was, its words folded into one row */
      const cm = p.getByTestId('client-messages')
      if (await cm.count()) {
        const fold = p.getByTestId('client-words-fold')
        const events = await cm.locator('[data-testid^="client-event-"]').count()
        ok(events > 0 && await cm.locator('[data-testid^="client-event-"]:visible').count() === events, `Messages to clients keeps its table (${events} events)`)
        ok(/^The words of these messages · \d+ messages, WhatsApp and email$/.test((await fold.innerText()).replace(/\s+/g, ' ').replace(/^\S+ /, '').trim()) && await fold.getAttribute('aria-expanded') === 'false' && await cm.locator('[data-testid^="client-message-"]:visible').count() === 0, '…and folds its messages\' words into one row: "The words of these messages · n messages, WhatsApp and email"')
        await fold.click(); await settle(p, 300)
        ok(await cm.locator('[data-testid^="client-message-"]:visible').count() === events * 2, '…one press opens every one')
      }
      await c.close()
      /* a reader opens the folds too (their switches and Edit still say no) */
      if (DESIGNER) {
        as(DESIGNER)
        const r = await ctxOf(DESK); const d = await page(r, 'c02-pages-reader')
        await go(d, '/settings?section=notifications', 2000)
        await d.getByTestId('events-area-projects').click(); await settle(d, 300)
        await d.getByTestId('words-area-projects').click(); await settle(d, 300)
        ok(await d.getByTestId('events-area-projects').getAttribute('aria-expanded') === 'true' && await d.getByTestId('words-area-projects').getAttribute('aria-expanded') === 'true' && await d.getByTestId('message-project_created-email').isVisible(), 'a Designer (a reader) opens the events\' and the wording\'s folds')
        ok(await d.getByTestId('event-project_created').locator('input').first().isDisabled() && await d.getByTestId('message-project_created-email').getByRole('button', { name: 'Edit' }).count() === 0, '…their switches stay off-limits and no Edit is offered')
        await r.close()
        as(OWNER)
      }
      const q = await ctxOf(PHONE); const m = await page(q, 'c02-pages-390')
      await go(m, '/settings?section=notifications', 2000)
      ok(await sideways(m) <= 1, '390: no sideways scroll')
      const hh = await m.getByTestId('events-area-leads').evaluate((e) => Math.round(e.getBoundingClientRect().height))
      ok(hh >= 44, `390: an area's head is a 44 target (${hh})`)
      await shot(m, 'c02-pages-notifications-390')
      await q.close()
    }

    // ── 10 · p1-a5 — Add member refused once every seat is used ──────────────────────────────────────────────────────────────────────
    if (want(10)) {
      console.log('10 · p1-a5 — Add member is refused once every seat on the plan is used')
      as(OWNER)
      const sub = json(`select id, plan_id, seats from subscriptions where cancelled_at is null order by created_at desc limit 1`)[0]
      const takers = Number(one(`select count(*) from members where is_active = 1 and role not in ('Accounting', 'Marketing')`))
      if (!sub || !['pro_studio', 'max'].includes(sub.plan_id)) ok(true, `the plan (${sub?.plan_id ?? 'none'}) counts no bought seats here — nothing to refuse`)
      else {
        const setSeats = (n) => sql(`update subscriptions set seats = ${n} where id = '${sub.id}'`)
        setSeats(takers)   // every seat in use — the rule's condition, whatever the base holds
        const c = await ctxOf(DESK); const p = await page(c, 'p1-a5')
        await go(p, '/company/members', 2000)
        await p.getByRole('button', { name: 'Add member' }).first().click(); await settle(p, 600)
        const dlg = p.getByRole('dialog', { name: 'Add member' })
        await dlg.getByLabel('Name').fill('Nadia Rahim'); await settle(p, 300)
        const line = (await text(dlg.getByTestId('add-member-seats'))).replace(/^info /, '')
        ok(line === `All ${takers} seats on your plan are used — add a seat for Nadia first. A seat more is S$35 a month. Change seats` || (sub.plan_id !== 'pro_studio' && line.startsWith(`All ${takers} seats on your plan are used — add a seat for Nadia first.`)), 'a Designer with every seat used: the line is the reason, with Change seats', line)
        ok(await p.getByTestId('add-member-seat-rest').count() === 1 && await dlg.getByRole('button', { name: 'Add member' }).isDisabled(), '…Add member rests')
        await p.getByTestId('add-member-seat-rest').hover(); await settle(p, 900)
        ok((await text(p.locator('[role="tooltip"]').first())) === 'Add a seat first', '…and says "Add a seat first"')
        await shot(p, 'p1-a5-refused-1440')
        await dlg.getByLabel('Role').click(); await p.getByRole('option', { name: 'Accounting', exact: true }).click(); await settle(p, 300)
        ok(await dlg.getByTestId('add-member-seats').count() === 0 && !(await dlg.getByRole('button', { name: 'Add member' }).isDisabled()), 'Accounting takes no seat: Add member is back at once')
        await dlg.getByLabel('Role').click(); await p.getByRole('option', { name: 'Designer', exact: true }).click(); await settle(p, 300)
        ok(await dlg.getByRole('button', { name: 'Add member' }).isDisabled(), '…Designer again: it rests again')
        await dlg.getByRole('button', { name: 'Cancel' }).click(); await settle(p, 400)
        /* the server refuses in the same words: a page that still thinks a seat is free */
        setSeats(takers + 1)
        await go(p, '/company/members', 2000)
        await p.getByRole('button', { name: 'Add member' }).first().click(); await settle(p, 600)
        const d2 = p.getByRole('dialog', { name: 'Add member' })
        await d2.getByLabel('Name').fill('Nadia Rahim'); await settle(p, 300)
        ok(await d2.getByTestId('add-member-seats').count() === 0, 'a seat free: no line, Add member live')
        setSeats(takers)   // the seat taken elsewhere meanwhile
        await d2.getByRole('button', { name: 'Add member' }).click()
        const said = await snack(p, /seats on your plan are used/)
        ok(new RegExp(`All ${takers} seats on your plan are used — add a seat for Nadia first\\.`).test(said) && !one(`select id from members where name = 'Nadia Rahim'`), 'the server refuses in the same words — nobody added', said)
        /* People and roles keeps its line and Change seats — a studio already past its seats (grandfathered: nobody is removed) */
        if (takers > 1) {
          setSeats(takers - 1)
          await go(p, '/company/members', 1800)
          ok((await text(p.getByTestId('members-seats'))).includes(`${takers} members use the AI tools and your plan has ${takers - 1} seats.`) && await p.getByTestId('members-seats-change').count() === 1, 'past its seats, People and roles keeps its line and Change seats (nobody removed)')
          await p.getByRole('button', { name: 'Add member' }).first().click(); await settle(p, 500)
          await p.getByRole('dialog', { name: 'Add member' }).getByLabel('Name').fill('Nadia Rahim'); await settle(p, 300)
          ok(await p.getByTestId('add-member-seat-rest').count() === 1, '…and adding another seat-taker is refused there too')
        }
        setSeats(takers)
        await c.close()
        /* an Admin reads who changes the seats */
        if (ADMIN) {
          as(ADMIN)
          const a = await ctxOf(DESK); const q = await page(a, 'p1-a5-admin')
          await go(q, '/company/members', 2000)
          await q.getByRole('button', { name: 'Add member' }).first().click(); await settle(q, 600)
          const d3 = q.getByRole('dialog', { name: 'Add member' })
          await d3.getByLabel('Name').fill('Nadia Rahim'); await settle(q, 300)
          ok((await text(d3.getByTestId('add-member-seats'))).replace(/^info /, '') === `All ${takers} seats on your plan are used — add a seat for Nadia first. ${OWNER_NAME} changes the plan’s seats.`, `an Admin reads "${OWNER_NAME} changes the plan’s seats."`)
          await a.close()
          as(OWNER)
        }
        const r = await ctxOf(PHONE); const m = await page(r, 'p1-a5-390')
        await go(m, '/company/members', 2000)
        await m.getByRole('button', { name: 'Add member' }).first().tap(); await settle(m, 700)
        await m.getByRole('dialog', { name: 'Add member' }).getByLabel('Name').fill('Nadia Rahim'); await settle(m, 300)
        await m.getByTestId('add-member-seats').scrollIntoViewIfNeeded().catch(() => {})
        ok(await m.getByTestId('add-member-seat-rest').count() === 1, '390: the same refusal in the sheet'); await shot(m, 'p1-a5-refused-390')
        await r.close()
        setSeats(sub.seats)
      }
    }

    // ── 11 · c16 — the page fits above the keyboard ──────────────────────────────────────────────────────────────────────────────────
    if (want(11)) {
      console.log('11 · c16 — the page fits above the keyboard (Android)')
      as(OWNER)
      const c = await ctxOf(PHONE); const p = await page(c, 'c16')
      await go(p, '/leads', 1800)
      ok(/interactive-widget=resizes-content/.test(await p.evaluate(() => document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? '')), 'the viewport asks for interactive-widget=resizes-content')
      const dockVis = () => p.evaluate(() => { const n = [...document.querySelectorAll('nav')].find((e) => getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().bottom >= innerHeight - 1); return n ? getComputedStyle(n).visibility : 'none' })
      const fabVis = () => p.locator('[data-maison-fab]').first().evaluate((e) => getComputedStyle(e).visibility).catch(() => 'none')
      ok(await dockVis() === 'visible' && !(await p.evaluate(() => document.documentElement.hasAttribute('data-om-typing'))), 'at rest: the dock in place, nothing marked')
      await p.getByRole('button', { name: 'Search leads' }).first().tap(); await settle(p, 500)
      const field = p.locator('input:visible').first()
      await field.focus(); await settle(p, 200)
      ok(!(await p.evaluate(() => document.documentElement.hasAttribute('data-om-typing'))), 'a field focused while the window keeps its height (an iPhone): nothing changes')
      await p.setViewportSize({ width: 390, height: ROOM }); await settle(p, 900)
      ok(await p.evaluate(() => document.documentElement.hasAttribute('data-om-typing')) && await dockVis() === 'hidden' && await fabVis() === 'hidden', 'the keys up on a resized page: the dock and the Maison AI button step away')
      const fb = await field.boundingBox()
      ok(!!fb && fb.y >= 0 && fb.y + fb.height <= ROOM, 'the field stays in sight above the keys')
      await shot(p, 'c16-leads-keys-390')
      await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.setViewportSize({ width: 390, height: 844 }); await settle(p, 900)
      ok(!(await p.evaluate(() => document.documentElement.hasAttribute('data-om-typing'))) && await dockVis() === 'visible' && await fabVis() === 'visible' && await p.locator('[data-om-keys-away]').count() === 0, 'the keys down: everything back as it was')
      /* a project's site bar steps away while its Notes take the keys; the composer that holds the field stays */
      const prj = one(`select id from projects where stage = 'in_progress' and deleted_at is null and on_hold_at is null order by number limit 1`) || one(`select id from projects where stage = 'in_progress' and deleted_at is null order by number limit 1`)
      if (prj) {
        await go(p, `/projects/${prj}/notes`, 2200)
        const bar = p.getByTestId('project-site-bar')
        const ed = p.locator('[contenteditable="true"]:visible, textarea:visible').first()
        if (await bar.count() && await bar.isVisible() && await ed.count()) {
          await ed.focus(); await settle(p, 200)
          await p.setViewportSize({ width: 390, height: ROOM }); await settle(p, 900)
          const away = await bar.evaluate((e) => getComputedStyle(e).visibility)
          const eb = await ed.boundingBox()
          ok(away === 'hidden' && !!eb && eb.y + Math.min(eb.height, 40) <= ROOM, 'a project\'s Notes: the site bar steps away, the note being written stays in sight', `${away} ${JSON.stringify(eb)}`)
          await shot(p, 'c16-project-notes-keys-390')
          await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.setViewportSize({ width: 390, height: 844 }); await settle(p, 900)
          ok(await bar.evaluate((e) => getComputedStyle(e).visibility) === 'visible', '…and comes back with the keys down')
        } else ok(true, 'no site bar on this project (nothing to step away)')
        /* the Messages pane at the keys: its name and tabs at the top, Send above the keys */
        await go(p, `/projects/${prj}/messages`, 2200)
        const ta = p.locator('[data-testid="project-conversation"] textarea').first()
        if (await ta.count()) {
          await ta.focus(); await p.setViewportSize({ width: 390, height: ROOM }); await settle(p, 1000)
          const m = await p.evaluate(() => { const s = [...document.querySelectorAll('[data-testid="project-conversation"] button')].find((x) => /^\s*Send\s*$/.test(x.textContent || '')); const h = document.querySelector('h1'); return { send: s ? s.getBoundingClientRect().bottom : null, h1: h ? h.getBoundingClientRect().top : null, ih: innerHeight } })
          ok(m.send !== null && m.send <= m.ih && m.h1 !== null && m.h1 >= 0, 'Messages at 390 × 524: the project\'s name at the top, Send above the keys', JSON.stringify(m))
          await shot(p, 'c16-messages-keys-390')
          await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.setViewportSize({ width: 390, height: 844 }); await settle(p, 600)
        }
      }
      await c.close()
      /* a sheet's pinned foot sits above the keys (wanted) */
      const s = await ctxOf(PHONE); const q = await page(s, 'c16-sheet')
      await go(q, '/company/members', 1800)
      await q.getByRole('button', { name: 'Add member' }).first().tap(); await settle(q, 700)
      await q.getByRole('dialog', { name: 'Add member' }).getByLabel('Name').focus()
      await q.setViewportSize({ width: 390, height: ROOM }); await settle(q, 900)
      const foot = await q.getByRole('dialog', { name: 'Add member' }).getByRole('button', { name: 'Cancel' }).boundingBox()
      ok(!!foot && foot.y + foot.height <= ROOM, 'a sheet\'s pinned foot stays above the keys (Cancel · Add member in reach)')
      await shot(q, 'c16-sheet-keys-390')
      await s.close()
    }

    // ── 12 · c35 — sign-up's news box (last: a sign-up opens its new studio) ─────────────────────────────────────────────────────────
    if (want(12)) {
      console.log('12 · c35 — sign-up asks "send me news", unticked')
      const signUp = async (o, d, tick, tag) => {
        const c = await ctxOf(o); await c.addCookies([{ name: 'om_seen', value: 'out', url: BASE }])
        const p = await page(c, `c35-${tag}`)
        await go(p, '/sign-up', 600)
        await p.locator('[data-testid="sign-up-kind"][data-kind="studio"] button').click(); await p.getByTestId('sign-up-continue').click(); await settle(p, 500)
        for (const [label, v] of [['Studio name', d.studio], ['Your name', d.name], ['Mobile number', d.phone]]) await p.getByLabel(label, { exact: true }).fill(v)
        await p.getByTestId('sign-up-send').click(); await settle(p, 1200)
        const box = p.getByTestId('sign-up-news')
        ok((await text(box)) === 'Send me OpenMaison’s news and offers on WhatsApp and email' && !(await box.locator('input[type="checkbox"]').isChecked()), `${tag}: the code step asks "Send me OpenMaison’s news and offers on WhatsApp and email", unticked`)
        const order = await p.evaluate(() => { const r = document.querySelector('[data-testid="sign-up-remember"]')?.getBoundingClientRect(), n = document.querySelector('[data-testid="sign-up-news"]')?.getBoundingClientRect(), g = document.querySelector('[data-testid="sign-up-go"]')?.getBoundingClientRect(); return r && n && g ? r.bottom <= n.top + 1 && n.bottom <= g.top + 1 : false })
        ok(order, `${tag}: …under Keep me signed in, above Start my studio`)
        ok(await p.getByTestId('sign-up-terms').count() === 1, `${tag}: the terms line stays`)
        if (tick) { await box.locator('label').first().click().catch(async () => { await box.click() }); await settle(p, 200) }
        await shot(p, `c35-code-${tag}`)
        if (!d.start) { await c.close(); return }
        await p.getByTestId('sign-up-digit').first().click(); await p.keyboard.type('123456'); await settle(p, 200)
        const t0 = Math.floor(Date.now() / 1000)
        await p.getByTestId('sign-up-go').click()
        await p.waitForURL((u) => !/\/sign-up/.test(String(u)), { timeout: 20000 }).catch(() => {})
        await p.waitForLoadState('networkidle').catch(() => {}); await settle(p, 1200)
        const file = made().map((f) => path.join(HOME, f)).find((f) => jsonOn(f, `select id from members where phone = '${d.phone}'`).length)
        const owner = file ? jsonOn(file, `select marketing_opt_in, marketing_opt_in_at from members where phone = '${d.phone}'`)[0] : null
        if (tick) ok(!!owner && owner.marketing_opt_in === 1 && owner.marketing_opt_in_at >= t0 - 5 && owner.marketing_opt_in_at <= t0 + 120, `${tag}: ticked — the new studio's Owner keeps the consent and its moment`, JSON.stringify(owner))
        else ok(!!owner && owner.marketing_opt_in === 0 && owner.marketing_opt_in_at === null, `${tag}: left unticked — nothing is kept`, JSON.stringify(owner))
        ok(Number(one(`select count(*) from members where marketing_opt_in = 1`)) === 0, `${tag}: the demo's own members are never written`)
        await c.close()
      }
      await signUp(PHONE, { studio: 'Probe Unticked Studio', name: 'Una Probe', phone: '91239901' }, false, '390')
      await signUp(DESK, { studio: 'Probe News Studio', name: 'Nia Probe', phone: '91239902', start: true }, true, '1440')
      await signUp(DESK, { studio: 'Probe Quiet Studio', name: 'Quinn Probe', phone: '91239903', start: true }, false, '1440-quiet')
    }

    ok(errors.length === 0, `no page errors${errors.length ? ` (${errors.slice(0, 3).join(' | ')})` : ''}`)
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', e && e.message ? e.message.split('\n')[0] : e)
  } finally {
    /* the server back on the demo before the studios' files go (a studio left open would answer every later probe) */
    if (made().length) {
      try {
        const C = await b.newContext(DESK); const c = await C.newPage(); await c.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await c.waitForTimeout(800)
        if ((await c.getByTestId('studio-name').innerText().catch(() => '')) !== 'Demo Studio') {
          const dlg = c.getByRole('dialog').filter({ hasText: /^Welcome,/ }); if (await dlg.count()) await dlg.getByRole('button', { name: 'Not now' }).click().catch(() => {})
          await c.getByTestId('studio-block').click(); await c.waitForTimeout(500)
          const m = c.locator('[role="menu"][aria-label="View as"], [role="dialog"][aria-label="View as"]').first()
          const f = m.getByTestId('demo-fold'); if (await f.count() && (await f.getAttribute('aria-expanded')) !== 'true') { await f.click(); await c.waitForTimeout(300) }
          await m.getByTestId('demo-studios').getByRole('menuitemradio').filter({ hasText: 'Demo Studio' }).click(); await c.waitForTimeout(2500)
        }
        await C.close()
      } catch (e) { console.log('  ! could not switch the server back to the demo — restart it:', String(e).slice(0, 120)) }
    }
    if (FOUND.length) { for (const f of (() => { try { return fs.readdirSync(HOME) } catch { return [] } })()) if (!foundStudio(f)) fs.rmSync(path.join(HOME, f), { recursive: true, force: true }) }   // (the consistency round 2026-11-25, a deliberate change) only the studios it started
    else fs.rmSync(HOME, { recursive: true, force: true })
    const changed = putBack()
    console.log(`\nput back: ${changed.length ? changed.join(', ') : 'nothing changed'}`)
    const still = TABLES.filter((t) => hashOf(t) !== before.get(t))
    console.log(still.length ? `  ✗ not as found: ${still.join(', ')}` : '  ✓ the scratch DB is as it was found')
    if (still.length) fail++
    await b.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
