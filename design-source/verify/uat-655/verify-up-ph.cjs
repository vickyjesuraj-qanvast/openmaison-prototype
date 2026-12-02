// The pending pass 2026-11-03 · PH — the shell and the house pieces. Vicky's overnight word ("fix it as you recommended"); one block per item,
// each asserting its rule at the widths it names:
//  1 · B-H1  the Maison AI button stays put only on KEYBOARD focus (`:has(:focus-visible)` for `:focus-within`) — a phone: after a tap opens and
//            closes Maison AI the button holds focus (the house focus contract) but not keyboard focus, and it tucks on the next scroll down
//            as any button does; a Tab to it keeps it in sight through a scroll; the desk's focus ring is drawn on a Tab (REG-286's reach kept)
//  2 · B-H2  a hand-written failure line says when the browser is offline — an inline error (the house TextField; a dialog's message) reads
//            "— you’re offline" offline and reads "— please try again" again the moment the connection is back, with no press; online, a
//            failed save reads exactly as before ("Couldn’t save the markup — please try again"); 1440 and 390 touch. The words themselves:
//            up-ph-pure.mts (every "try again" string before and after; online letter for letter)
//  3 · the money tables' frozen right column (a touch tablet): the 1px edge at rest, the house's mirrored shadow while there is table under it,
//            none once scrolled to the end; the desk draws no shadow and no frozen column
//  4 · the project's Tasks views at 390: two views take the "View: X ▾" pill too where their switch doesn't fit the row (Tasks' two at 390);
//            where they fit they keep the switch (430); three or more stay one pill on a phone (P-06); the desk keeps the switch; a pick from the
//            pill goes to the view
//  5 · B-F1  a phone's photo run: the first photo asks "Who sees it"; *Take another* goes with the run's answer, said in the run's line; Take a
//            photo starts a new run, which asks again
//  6 · nothing scrolls sideways at 390 on the pages these touch
// Run against `next start` on a scratch copy of the demo (DATABASE_URL on the same command) — never local.db. Every table it changes is put back
// in `finally`. Usage: NODE_PATH=$PWD/node_modules node verify-up-ph.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const REPO = path.resolve(__dirname, '../../..')
const dir = dirArg || path.join(REPO, 'design-source/verify/uat-655/pending/ph')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || baseArg || 'http://localhost:3925'
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const json = (q) => { const out = execSync(`sqlite3 -cmd ".timeout 30000" -json "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const one = (q) => sql(q).split('\n')[0] ?? ''
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `up-ph-${process.pid}.sql`); fs.writeFileSync(f, text); try { execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 256 * 1024 * 1024 }) } finally { fs.unlinkSync(f) } }
let pass = 0, fail = 0
const ok = (cond, name, more = '') => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more) } }
const info = (line) => console.log('  ·', line)

const OFF = 'you’re offline'
const RYAN = one(`select id from projects where number = 'P-2026-001' and deleted_at is null`)
const BEN_LEAD = one(`select id from leads where name = 'Benjamin Han' and deleted_at is null`)
const BEN = one(`select id from projects where lead_id = '${BEN_LEAD}' and deleted_at is null`)

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const PHONE_430 = { viewport: { width: 430, height: 932 }, isMobile: true, hasTouch: true }
const UPRIGHT = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const DESK = { viewport: { width: 1440, height: 1024 } }

;(async () => {
  if (!RYAN || !BEN) { console.log('  ✗ the demo’s P-2026-001 (Ryan) or Benjamin Han’s project is missing'); process.exit(1) }
  const b = await chromium.launch()
  const errors = []
  { const w = await b.newPage(); await w.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await w.waitForTimeout(2000); await w.close() }   // the app's own lazy writes first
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
    sqlFile(text + 'COMMIT;\n')
    return changed
  }
  const ctxOf = (o) => b.newContext({ ...o, reducedMotion: 'reduce' })
  const page = async (c, tag) => { const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 160)}`)); return p }
  const settle = (p, ms = 800) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 1300) => {
    await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, ms)
    /* (the sales demo 2026-12-01, a deliberate change) audit F10: a Settings card past the module's first rests folded under its head and count — the probe opens every closed card so the controls it reads are drawn */
    if (/\/settings/.test(p.url())) { await p.evaluate(() => document.querySelectorAll('[data-fold-card]:not([data-open]) button[aria-expanded="false"], [data-testid$="-fold"][data-open="false"] button[aria-expanded="false"]').forEach((b) => b.click())).catch(() => {}); await p.waitForTimeout(300) }
  }
  const shot = (p, name, full = false) => p.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full })
  const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const text = (l) => l.innerText().then((t) => t.replace(/\s+/g, ' ').trim()).catch(() => '')
  /* a server action that never arrives, the browser still online — the failure path's own words */
  const blockActions = (c) => c.route('**/*', (r) => (r.request().method() === 'POST' && r.request().headers()['next-action'] ? r.abort('failed') : r.continue()))
  const unblock = (c) => c.unroute('**/*')
  const fab = (p) => p.evaluate(() => {
    const w = document.querySelector('[data-maison-fab]'); const bt = w?.querySelector('button')
    if (!w || !bt) return null
    const cs = getComputedStyle(w)
    return { focused: document.activeElement === bt, keyboard: bt.matches(':focus-visible'), tucked: w.hasAttribute('data-tucked'), aside: w.getAttribute('data-aside'), opacity: Number(cs.opacity), moved: cs.transform !== 'none', ring: getComputedStyle(bt).outlineStyle !== 'none' && parseFloat(getComputedStyle(bt).outlineWidth) > 0 }
  })

  try {
    // ── 1 · B-H1 ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('1 · B-H1 — the Maison AI button stays put on keyboard focus only')
    {
      const c = await ctxOf(PHONE); const p = await page(c, 'bh1-390')
      await go(p, '/leads', 1500)
      await p.evaluate(() => window.scrollTo(0, 0)); await settle(p, 500)
      await p.evaluate(() => window.scrollTo(0, 500)); await p.waitForTimeout(500); await p.evaluate(() => window.scrollTo(0, 380)); await p.waitForTimeout(900)   /* (the sales demo 2026-12-01, a deliberate change) on a phone the button tucks while any control sits under its resting place (the demo's lists have one there at the top): the probe reaches for it — a scroll up mid-way brings it back, the house rule — before it presses it */
      await p.locator('[data-maison-fab] button').tap(); await settle(p, 900)
      const sheet = p.locator('[role="dialog"]').last()
      ok(await sheet.isVisible(), '390: a tap opens Maison AI')
      const ask = p.locator('[data-testid="maison-ask"] input')
      if (await ask.count()) { await ask.tap(); await settle(p, 300) }
      await sheet.locator('button[aria-label="Close"]').first().tap(); await settle(p, 900)
      const back = await fab(p)
      ok(!!back && back.focused && !back.keyboard, '390: closed by a tap — the button holds focus (the house focus contract), not keyboard focus', JSON.stringify(back))
      await p.evaluate(() => window.scrollTo(0, 700)); await settle(p, 800)
      const down = await fab(p)
      ok(!!down && down.focused && down.tucked && down.opacity === 0, '390: …and it tucks on the next scroll down as any button does (it stayed put before)', JSON.stringify(down))
      await shot(p, 'bh1-tucked-after-tap-390')
      await p.evaluate(() => window.scrollTo(0, 0)); await settle(p, 700)
      await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await settle(p, 300)
      if (!(await fab(p))?.focused) { await p.locator('[data-maison-fab] button').focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab') }
      const kb = await fab(p)
      ok(!!kb && kb.focused && kb.keyboard, '390: a Tab to the button is keyboard focus', JSON.stringify(kb))
      /* (the sales demo 2026-12-01, a deliberate change) Shift+Tab from the top lands on the page's last control, far down the demo's longer lists — the page is scrolled to its end there, where the button always shows: the probe goes back to the top before the scroll down it reads */
      await p.evaluate(() => window.scrollTo(0, 0)); await settle(p, 500)
      await p.evaluate(() => window.scrollTo(0, 700)); await settle(p, 800)
      const held = await fab(p)
      ok(!!held && held.tucked && held.opacity === 1 && !held.moved, '390: …and keyboard focus keeps it in sight through a scroll down (REG-286’s reach)', JSON.stringify(held))
      await shot(p, 'bh1-kept-on-keyboard-390')
      await c.close()
      const d = await ctxOf(DESK); const q = await page(d, 'bh1-1440')
      await go(q, '/leads', 1300)
      await q.locator('[data-maison-fab] button').focus(); await q.keyboard.press('Shift+Tab'); await q.keyboard.press('Tab'); await settle(q, 300)
      const desk = await fab(q)
      ok(!!desk && desk.keyboard && desk.ring && desk.opacity === 1, '1440: a Tab draws the focus ring on the button, in its corner', JSON.stringify(desk))
      await shot(q, 'bh1-keyboard-ring-1440')
      await d.close()
    }

    // ── 2 · B-H2 ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('2 · B-H2 — an inline failure says when the browser is offline, and reads again when it is back')
    for (const [tag, o] of [['1440', DESK], ['390', PHONE]]) {
      const c = await ctxOf(o); const p = await page(c, `bh2-${tag}`)
      await go(p, '/settings?section=quotes', 1600)
      const box = p.locator('[data-testid="trade-markup"]').first()
      await box.scrollIntoViewIfNeeded(); await settle(p, 300)
      const errorOf = () => p.locator('[role="alert"]').filter({ hasText: /Couldn’t save the markup/ }).first()
      await c.setOffline(true); await settle(p, 600)
      await box.click(); await box.fill('25'); await box.press('Enter'); await settle(p, 1200)
      const off = await text(errorOf())
      ok(off === `Couldn’t save the markup — ${OFF}`, `${tag}: offline, the field's error reads “Couldn’t save the markup — you’re offline” (it read “please try again”)`, off)
      ok(await p.locator('[data-testid="om-connection"]').count() === 1, `${tag}: …beside the connection notice`)
      await shot(p, `bh2-inline-offline-${tag}`)
      await c.setOffline(false); await settle(p, 900)
      const again = await text(errorOf())
      ok(again === 'Couldn’t save the markup — please try again', `${tag}: back online, the same line reads “— please try again” again, with no press`, again)
      await shot(p, `bh2-inline-back-online-${tag}`)
      /* online, a save that fails reads exactly as before */
      await blockActions(c)
      await box.click(); await box.fill('26'); await box.press('Enter'); await settle(p, 1200)
      const online = await text(errorOf())
      ok(online === 'Couldn’t save the markup — please try again', `${tag}: online, a failed save reads exactly as before`, online)
      await unblock(c)
      ok(await sideways(p) <= 1, `${tag}: nothing scrolls sideways`)
      await c.close()
    }
    {
      /* a dialog's message (the house DialogMessage): the project's Delete reads the project first */
      const c = await ctxOf(DESK); const p = await page(c, 'bh2-dialog')
      await go(p, `/projects/${RYAN}`, 1500)
      await c.setOffline(true); await settle(p, 500)
      await p.locator('[data-testid="project-page"] button[aria-label="More options"]').first().click(); await settle(p, 400)
      await p.getByRole('menuitem', { name: /^Delete\b/ }).click(); await settle(p, 1500)
      const msg = () => text(p.locator('[data-testid="delete-project-dialog"]'))
      const off = await msg()
      ok(off === `Couldn’t check the project — ${OFF}`, `1440: offline, the Delete dialog says “Couldn’t check the project — you’re offline”`, off)
      await shot(p, 'bh2-dialog-offline-1440')
      await c.setOffline(false); await settle(p, 900)
      const on = await msg()
      ok(on === 'Couldn’t check the project — please try again', '1440: back online it reads “— please try again”', on)
      await p.keyboard.press('Escape'); await settle(p, 500)
      await c.close()
    }

    // ── 3 · the money tables' frozen right column ────────────────────────────────────────────────────────────────────────────────────────
    console.log('3 · the money tables’ frozen right column takes the house’s scroll shadow')
    {
      const read = (p, label) => p.evaluate((label) => {
        const t = [...document.querySelectorAll('[role="table"]')].find((x) => x.getAttribute('aria-label') === label)
        if (!t) return null
        const n = t.querySelector('[role="row"]:nth-child(2) > [data-col="next"]')
        const cs = n ? getComputedStyle(n) : null
        return { over: t.hasAttribute('data-overflow'), end: t.hasAttribute('data-at-end'), sticky: cs?.position === 'sticky', edge: cs?.borderLeftWidth, shadow: cs?.boxShadow ?? 'none', left: t.scrollLeft, room: t.scrollWidth - t.clientWidth }
      }, label)
      const c = await ctxOf(UPRIGHT); const p = await page(c, 'money-768')
      await go(p, `/projects/${RYAN}/money`, 1600)
      const t0 = await read(p, 'Client payments')
      ok(!!t0 && t0.over && !t0.end && t0.sticky && t0.edge === '1px' && /-1px 0px 3px/.test(t0.shadow), '768 touch: Ryan’s Client payments run past the frame — the frozen Next step wears its 1px edge and the mirrored shadow', JSON.stringify(t0))
      await p.locator('[role="table"][aria-label="Client payments"]').scrollIntoViewIfNeeded()
      await shot(p, 'money-frozen-shadow-768')
      await p.evaluate(() => { const t = [...document.querySelectorAll('[role="table"]')].find((x) => x.getAttribute('aria-label') === 'Client payments'); if (t) { t.scrollLeft = t.scrollWidth; t.dispatchEvent(new Event('scroll')) } }); await settle(p, 400)
      const t1 = await read(p, 'Client payments')
      ok(!!t1 && t1.end && t1.shadow === 'none' && t1.edge === '1px', '768 touch: scrolled to its end, no table under it — the edge alone', JSON.stringify(t1))
      await shot(p, 'money-frozen-at-end-768')
      await p.evaluate(() => { const t = [...document.querySelectorAll('[role="table"]')].find((x) => x.getAttribute('aria-label') === 'Client payments'); if (t) { t.scrollLeft = 0; t.dispatchEvent(new Event('scroll')) } }); await settle(p, 400)
      const t2 = await read(p, 'Client payments')
      ok(!!t2 && !t2.end && /-1px 0px 3px/.test(t2.shadow), '768 touch: back at the start — the shadow again', JSON.stringify(t2))
      const fit = await read(p, 'Variation orders')
      ok(!fit || (!fit.over && fit.shadow === 'none'), '768 touch: a money table that fits its frame casts no shadow', JSON.stringify(fit))
      await go(p, '/company/finance/todo', 1500)
      const todo = await p.evaluate(() => [...document.querySelectorAll('[role="table"]')].map((t) => { const n = t.querySelector('[role="row"]:nth-child(2) > [data-col="next"]'); return { over: t.hasAttribute('data-overflow'), end: t.hasAttribute('data-at-end'), shadow: n ? getComputedStyle(n).boxShadow : 'none' } }))
      ok(todo.length > 0 && todo.every((r) => (r.over && !r.end) === /-1px 0px 3px/.test(r.shadow)), `768 touch: Finance › To do — every list casts the shadow exactly while there is table under it (${todo.length} lists)`, JSON.stringify(todo))
      await c.close()
      const d = await ctxOf(DESK); const q = await page(d, 'money-1440')
      await go(q, `/projects/${RYAN}/money`, 1500)
      const desk = await read(q, 'Client payments')
      ok(!!desk && !desk.sticky && desk.shadow === 'none', '1440: the desk draws the table as before — no frozen column, no shadow', JSON.stringify(desk))
      await d.close()
    }

    // ── 4 · the project's Tasks views ────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('4 · the project’s views on a phone: two views take the pill too where they don’t fit')
    {
      const views = (p) => p.evaluate(() => { const v = document.querySelector('[data-testid="project-views"]'); if (!v) return null; const g = v.querySelector('[role="group"]'); return { pill: v.hasAttribute('data-pill'), measuring: v.hasAttribute('data-measuring'), radios: v.querySelectorAll('[role="radio"]').length, cut: g ? g.scrollWidth - g.clientWidth : 0, words: v.textContent.replace(/\s+/g, ' ').trim() } })
      const c = await ctxOf(PHONE); const p = await page(c, 'views-390')
      await go(p, `/projects/${RYAN}/tasks`, 1600)
      const t = await views(p)
      /* (the standard page 2026-11-25, a deliberate change) the To-dos tab's two views again — and since round 10 (the consistency round 2026-11-25, F1) a grouped tab's view
         switch stands on a row of its own above the tools, so at 390 the two fit whole: whether they fit decides (REG-4665), so the switch, nothing cut */
      ok(!!t && !t.pill && t.radios === 2 && t.cut <= 1 && /All to-dos/.test(t.words) && /Compliance/.test(t.words), '390: To-dos’ two views fit their own row — the switch, nothing under a fade ' + '(the standard page 2026-11-25, a deliberate change)', JSON.stringify(t))
      await shot(p, 'views-tasks-switch-390')
      await p.locator('[data-testid="project-views"] [role="radio"]', { hasText: 'Compliance' }).tap(); await settle(p, 1800)
      ok(/\/compliance(\?|$)/.test(p.url()), '390: a pick goes to the view’s own address', p.url())
      const cv = await views(p)
      ok(!!cv && !cv.pill && cv.radios === 2 && await p.locator('[data-testid="project-views"] [role="radio"]:is([aria-checked="true"], [data-selected])', { hasText: 'Compliance' }).count() === 1, '390: on Compliance the switch marks it ' + '(the standard page 2026-11-25, a deliberate change)', JSON.stringify(cv))
      ok(await sideways(p) <= 1, '390: nothing scrolls sideways')
      await go(p, `/projects/${RYAN}/messages`, 1500)
      const m = await views(p)
      ok(!!m && m.pill, '390: three or more views (Client’s) keep their pill (P-06)', JSON.stringify(m))
      await go(p, `/projects/${RYAN}/choices`, 1500)   // (the standard page 2026-11-25, a deliberate change) Activity is the ⋮'s popup, no longer a view — Design's three views stand in
      const a = await views(p)
      ok(!!a && a.pill && a.radios === 0, '390: three views stay the pill even on a roomy row (Design) — P-06 unchanged', JSON.stringify(a))
      await c.close()
      const w = await ctxOf(PHONE_430); const q = await page(w, 'views-430')
      await go(q, `/projects/${RYAN}/tasks`, 1600)
      const wide = await views(q)
      /* (the menu 2026-11-19, a deliberate change) REG-5478: “All to-dos” is wider than “All tasks” — at 430 the two views no longer fit beside the tools, so the house rule takes the pill (REG-4704) —
         (the standard page 2026-11-25, a deliberate change) on their own row (round 10) they fit at 430 too: the switch */
      ok(!!wide && !wide.pill && !wide.measuring && wide.radios === 2 && wide.cut <= 1, '430: To-dos’ two views fit their own row — the switch, nothing under a fade ' + '(the standard page 2026-11-25, a deliberate change)', JSON.stringify(wide))
      await shot(q, 'views-tasks-switch-430')
      await w.close()
      const d = await ctxOf(DESK); const r = await page(d, 'views-1440')
      await go(r, `/projects/${RYAN}/tasks`, 1500)
      const desk = await views(r)
      ok(!!desk && !desk.pill && desk.radios === 2, '1440: the desk keeps the switch', JSON.stringify(desk))   // (the standard page 2026-11-25, a deliberate change) All to-dos · Compliance
      await shot(r, 'views-tasks-switch-1440')
      await d.close()
    }

    // ── 5 · B-F1 — a phone's photo run ───────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('5 · B-F1 — Take another goes with the run’s “Who sees it”')
    {
      const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
      const tmp = (name) => { const f = path.join(os.tmpdir(), name); fs.writeFileSync(f, PNG); return f }
      const row = (name) => json(`select name, shown_to_client_at as shown, parent_id as parent from lead_files where lead_id = '${BEN_LEAD}' and name = '${name}' and deleted_at is null`)[0] ?? null
      const soon = async (name, ms = 10000) => { const t = Date.now(); let r = row(name); while (!r && Date.now() - t < ms) { await new Promise((ok2) => setTimeout(ok2, 250)); r = row(name) } return r }
      const c = await ctxOf(PHONE); const p = await page(c, 'photos-390')
      await go(p, `/projects/${BEN}/files`, 1700)
      const snack = () => p.locator('[data-om-snackbar]').evaluate((h) => { const c = h.cloneNode(true); c.querySelectorAll('.msr, .mso').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim() }).catch(() => '')
      /* the first photo of a run asks */
      await p.locator('[data-testid="files-camera"]').setInputFiles(tmp('ph-run-1.png')); await settle(p, 900)
      ok(await p.locator('[data-testid="upload-who"]').count() === 1, '390: the run’s first photo asks “Who sees it”')
      await p.locator('[data-testid="upload-who-client"]').tap(); await p.locator('[data-testid="upload-who-go"]').tap()
      const r1 = await soon('ph-run-1.png'); await settle(p, 900)
      const line1 = await snack()
      ok(!!r1 && !!r1.shown && /^Photo saved to .+ — Benjamin sees it/.test(line1) && /Take another/.test(line1), '390: “Also Benjamin” — shown to him, and the run’s line says so with Take another', `${line1} · ${JSON.stringify(r1)}`)
      await shot(p, 'bf1-run-line-390')
      /* Take another: the camera again, no question, the run's answer */
      const chooser = p.waitForEvent('filechooser', { timeout: 6000 })
      await p.locator('[data-om-snackbar] button').filter({ hasText: 'Take another' }).last().tap()
      const fc = await chooser.catch(() => null)
      ok(!!fc, '390: Take another opens the camera again')
      if (fc) await fc.setFiles(tmp('ph-run-2.png'))
      await settle(p, 700)
      ok(await p.locator('[data-testid="upload-who"]').count() === 0 && !(await p.getByRole('dialog').filter({ hasText: 'Who sees it' }).count()), '390: …and the next photo goes without asking')
      const r2 = await soon('ph-run-2.png'); await settle(p, 900)
      const line2 = await snack()
      ok(!!r2 && !!r2.shown && r2.parent === r1?.parent && /— Benjamin sees it/.test(line2), '390: …with the run’s answer — shown to Benjamin, into the same folder, said in the line', `${line2} · ${JSON.stringify(r2)}`)
      /* Take a photo: a new run asks again */
      const chooser2 = p.waitForEvent('filechooser', { timeout: 6000 })
      await p.locator('[data-testid="files-take-photo"]').tap()
      const fc2 = await chooser2.catch(() => null)
      if (fc2) await fc2.setFiles(tmp('ph-run-3.png'))
      await settle(p, 900)
      ok(!!fc2 && await p.locator('[data-testid="upload-who"]').count() === 1, '390: Take a photo starts a new run — it asks again')
      await shot(p, 'bf1-new-run-asks-390')
      await p.locator('[data-testid="upload-who-studio"]').tap(); await p.locator('[data-testid="upload-who-go"]').tap()
      const r3 = await soon('ph-run-3.png'); await settle(p, 900)
      const line3 = await snack()
      ok(!!r3 && !r3.shown && /^Photo saved to .+ — only the studio sees it/.test(line3), '390: “Only the studio” — not shown, and the run’s line says who sees it', `${line3} · ${JSON.stringify(r3)}`)
      /* a cancelled Take another never carries into a later run */
      await p.locator('[data-om-snackbar] button').filter({ hasText: 'Take another' }).last().tap().catch(() => {})
      await settle(p, 500)
      const chooser3 = p.waitForEvent('filechooser', { timeout: 6000 })
      await p.locator('[data-testid="files-take-photo"]').tap()
      const fc3 = await chooser3.catch(() => null)
      if (fc3) await fc3.setFiles(tmp('ph-run-4.png'))
      await settle(p, 900)
      ok(!!fc3 && await p.locator('[data-testid="upload-who"]').count() === 1, '390: a Take another left without a photo doesn’t carry into the next run — it asks')
      await p.getByRole('dialog').getByRole('button', { name: 'Cancel' }).tap(); await settle(p, 500)
      ok(await sideways(p) <= 1, '390: nothing scrolls sideways')
      await c.close()
    }
  } finally {
    const back = putBack()
    info(back.length ? `put back: ${back.join(', ')}` : 'nothing to put back')
    await b.close()
  }
  if (errors.length) { fail++; console.log('  ✗ page errors:', errors.slice(0, 5).join(' | ')) }
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
