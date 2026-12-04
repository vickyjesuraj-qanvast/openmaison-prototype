// UAT round 2026-11-02 · SH — the shell and the tools. One block per row, each asserting its rule:
//  416  the connection drops (Urban Home: "no warning message … 'Internet disconnected, your changes may not be saved'"): every snackbar host —
//       the shell, the editors, the client's links — holds "You’re offline. Changes you make now may not be saved." while the browser is offline
//       (no clock), says "Back online" for a moment on reconnect; a save that fails meanwhile says "Couldn’t <what> — you’re offline" (the house
//       `couldnt`, and a line written as "— please try again"); on a phone (one snackbar at a time) the notice steps aside for the failure and
//       comes back.
//  632  Floorplan to 3D Isometric (Builders Plus: "choose colour, add scale to the Floor plan with naming"): Confirm's Colours (the model's own,
//       four Visualizer palettes, the studio's materials) — a sample's views keep the model's own, said once; the render request carries the
//       colours and the prototype still says it doesn't draw; names and a scale over a Top-down view the model placed rooms on (the pure rules);
//       on a Dollhouse view and a studio's own plan the door "Open in 3D Space Planner" opens Trace a floor-plan photo with the plan already in.
//  650  Maison AI answers a moodboard with pictures (Urban Home: "it returned only text"): the sheet and the dock draw a picture board — the
//       look in the sample rooms, said to be samples; a lead's own versions when asked about them; its finishes, the studio's own among them;
//       five colours — with Open in AI Visualizer › Moodboard (the version's Moodboard, open) and Save to {client}'s Files (a file in their Files);
//       Accounting is refused; nothing is charged.
//  · the pure rules first (ur-sh-pure.mts); 390 touch without sideways scroll; no page errors.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it writes it removes in `finally`.
// Usage: BASE=http://localhost:3906 NODE_PATH=<repo>/node_modules node verify-ur-sh.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'ur-sh')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3906'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : typeof more === 'string' ? more : JSON.stringify(more)) } }
/** after every step both browsers are online again, whatever it did */
let online = async () => {}
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } finally { await online().catch(() => {}) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const snack = async (page) => (await page.locator('[data-om-snackbar]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ').replace(/\bclose\b/g, '').trim()
const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }
const OFFLINE = 'You’re offline. Changes you make now may not be saved.'

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}

/* the demo's records, read by name */
const KEVIN = one(`select id from leads where name = 'Kevin Ng' and deleted_at is null`)
const KEVIN_DESIGN = one(`select id from visualizer_designs where lead_id = '${KEVIN}' and kind = 'lead' and deleted_at is null`)
const QUOTE = one(`select id from quotes where deleted_at is null and kind = 'quote' order by created_at limit 1`)
const CONFIRM = one(`select confirm_token from quotes where confirm_token is not null and deleted_at is null limit 1`)
const PORTAL = one(`select slug from portal_addresses limit 1`)
const ACCOUNTING = one(`select id from members where role = 'Accounting' and is_active = 1 limit 1`)
const MATERIALS = Number(one(`select count(*) from studio_materials where deleted_at is null and is_active = 1`))
const SAMPLE_PLAN = path.join(REPO, 'public/planner/demo/floor-plan-photo-waterway-sunrise.jpg')

;(async () => {
  await step('the pure rules (ur-sh-pure.mts)', async () => {
    let out = ''
    try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/uat-655/ur-sh-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
    const m = /(\d+) passed · (\d+) failed/.exec(out)
    ok(!!m && m[2] === '0' && Number(m[1]) >= 30, `the pure rules hold (${m ? `${m[1]} passed · ${m[2]} failed` : 'no tally'})`, out.split('\n').filter((l) => l.includes('✗')).join(' | '))
  })

  const KEEP = { you: one(`select id from members where is_you = 1`), files: one(`select group_concat(id) from lead_files where lead_id = '${KEVIN}'`), asked: sql(`select id from maison_questions`).split('\n').filter(Boolean) }
  sql(`update members set is_you = (id = 'dane')`)
  const browser = await chromium.launch()
  const errors = []
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 }, acceptDownloads: true })
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const d = await desk.newPage(), m = await phone.newPage()
  online = async () => { await desk.setOffline(false); await phone.setOffline(false) }
  for (const p of [d, m]) p.on('pageerror', (e) => errors.push(e.message.split('\n')[0]))
  const savedIds = () => sql(`select id from lead_files where lead_id = '${KEVIN}' and name like 'Moodboard — %'`).split('\n').filter(Boolean)
  try {
    /* ── 416 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    await step('416 · the shell: a held notice while offline, "Back online" after', async () => {
      await go(d, '/dashboard')
      ok(!(await d.locator('[data-testid="om-connection"]').count()), 'online: no notice')
      await desk.setOffline(true)
      const n = d.locator('[data-testid="om-connection"]')
      await n.waitFor({ timeout: 4000 })
      ok((await n.innerText()).includes(OFFLINE), 'offline: the house snackbar says so in plain words', await n.innerText())
      ok((await n.getAttribute('data-hold')) === 'true', '…held: it has no clock')
      await shot(d, '416-offline-1440')
      /* a save meanwhile: the Dashboard's Whole studio · Just me — its server action can't reach the studio */
      await d.locator('[data-testid="scope-switch"]').getByText('Just me').click()
      const failed = await until(() => snack(d), (t) => /Couldn’t show your own work/.test(t))
      ok(/Couldn’t show your own work — you’re offline/.test(failed), 'a save that fails while offline says why — never "please try again"', failed)
      ok(failed.includes(OFFLINE), '…and the notice stays above it (the desk’s stack)')
      await shot(d, '416-failed-1440')
      ok(await d.locator('[data-testid="scope-switch"] [aria-checked="true"], [data-testid="scope-switch"] [aria-selected="true"], [data-testid="scope-switch"] [data-selected="true"]').innerText().then((t) => /studio/i.test(t)).catch(() => true), '…and the switch is back where it was (the optimistic write undone)')
      await d.waitForTimeout(9000)
      const later = await snack(d)
      ok(later.includes(OFFLINE) && !/Couldn’t/.test(later), 'nine seconds on: the failure has gone, the notice is still there', later)
      await desk.setOffline(false)
      const back = await until(() => snack(d), (t) => /Back online/.test(t))
      ok(/Back online/.test(back) && !back.includes(OFFLINE), 'reconnected: "Back online" replaces it in place', back)
      const gone = await until(() => snack(d), (t) => !t, 8000)
      ok(!gone, '…for a moment only', gone)
    })
    await step('416 · a line written as "— please try again" says "you’re offline" too (the host)', async () => {
      await go(d, '/visualizer')
      const designs = Number(one(`select count(*) from visualizer_designs`))
      try {
        await desk.setOffline(true)
        await d.locator('[data-testid="om-connection"]').waitFor({ timeout: 4000 })
        /* New ▾ › Blank design — its catch says "Couldn’t start a design — please try again" */
        await d.locator('[data-testid="new-template"]').first().click({ timeout: 8000 }); await d.waitForTimeout(400)
        await d.getByRole('menuitem', { name: /Blank design/ }).first().click({ timeout: 8000 })
        const t = await until(() => snack(d), (x) => /Couldn’t start a design/.test(x))
        ok(/Couldn’t start a design — you’re offline/.test(t), 'the Visualizer’s own "please try again" line is said as "you’re offline"', t)
        ok(Number(one(`select count(*) from visualizer_designs`)) === designs, '…and nothing was made')
      } finally { await desk.setOffline(false); await d.waitForTimeout(1200) }
    })
    await step('416 · on a phone: one at a time — the notice steps aside for the failure and comes back', async () => {
      await go(m, '/dashboard')
      try {
      await phone.setOffline(true)
      await m.locator('[data-testid="om-connection"]').waitFor({ timeout: 4000 })
      ok((await snack(m)) === OFFLINE, 'the notice alone', await snack(m))
      await m.locator('[data-testid="scope-switch"]').getByText('Just me').click()
      const failed = await until(() => snack(m), (t) => /Couldn’t/.test(t) && !t.includes(OFFLINE))   // (the final regression 2026-11-28, a probe fix) read once the notice has stepped aside — its exit and the failure's entry overlap for a moment; both staying still fails
      ok(/Couldn’t show your own work — you’re offline/.test(failed) && !failed.includes(OFFLINE), 'the failure takes the place (one snackbar at a time)', failed)
      await shot(m, '416-failed-390')
      const again = await until(() => snack(m), (t) => t === OFFLINE, 12000)
      ok(again === OFFLINE, 'when it goes, the notice is back', again)
      ok((await sideways(m)) <= 0, '390: nothing sideways')
      await phone.setOffline(false)
      ok(/Back online/.test(await until(() => snack(m), (t) => /Back online/.test(t))), 'reconnected: Back online')
      } finally { await phone.setOffline(false) }
    })
    await step('416 · every host says it — an editor, the client’s links', async () => {
      for (const [url, what] of [[`/quotes/${QUOTE}`, 'the quote editor (the editors’ layout)'], [`/confirm/${CONFIRM}`, 'the client’s confirmation link'], [`/my/${PORTAL}/login`, 'the client portal']]) {
        if (url.includes('//') || url.endsWith('/')) { ok(false, `${what}: no record to open`, url); continue }
        await go(d, url)
        try {
          await desk.setOffline(true)
          const n = await d.locator('[data-testid="om-connection"]').waitFor({ timeout: 4000 }).then(() => true).catch(() => false)
          ok(n && (await d.locator('[data-testid="om-connection"]').count()) === 1, `${what}: the notice, once`)
          if (url.startsWith('/confirm')) await shot(d, '416-offline-confirm-1440')
        } finally { await desk.setOffline(false); await d.waitForTimeout(800) }
      }
    })

    /* ── 632 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    await step('632 · Confirm: Colours — a sample keeps the model’s own, said once', async () => {
      await go(d, '/floorplan-3d')
      await d.locator('[data-testid="fp3d-sample"]').first().click()
      await d.waitForSelector('[data-testid="fp3d-confirm"]', { timeout: 30000 }); await d.waitForTimeout(500)
      const cards = d.locator('[data-testid^="fp3d-colour-"]')
      const n = await cards.count()
      ok(n === 5 + (MATERIALS ? 1 : 0), `the model’s own, four palettes${MATERIALS ? ' and the studio’s materials' : ''}`, n)
      ok((await d.locator('[data-testid="fp3d-colour-model"]').getAttribute('aria-checked')) === 'true' && !(await d.locator('[data-testid="fp3d-colour-model"]').isDisabled()), 'the model’s own is chosen — what the sample was drawn in')
      ok((await d.locator('[data-testid^="fp3d-colour-"]:disabled').count()) === n - 1, '…the others stay in place, not pressable, on a sample')
      ok(/model’s own colours/.test(await d.locator('[data-testid="fp3d-colours-note"]').innerText()), '…said once, above them', await d.locator('[data-testid="fp3d-colours-note"]').innerText().catch(() => ''))
      if (MATERIALS) ok(/Settings › Materials/.test(await d.locator('[data-testid="fp3d-colour-ours"]').innerText()), 'the studio’s materials by name, from Settings › Materials')   // (One Settings 2026-11-28, a deliberate change) the place's new name
      const pics = await d.locator('[data-testid="fp3d-colours"] img').evaluateAll((els) => els.map((e) => e.complete && e.naturalWidth > 0))
      ok(pics.length === n && pics.every(Boolean), 'each choice draws its palette', pics)
      await shot(d, '632-confirm-1440', { fullPage: true })
    })
    await step('632 · the render request carries the colours; the prototype still says it doesn’t draw', async () => {
      const r = await call('app/floorplan-3d/actions.ts', 'renderFloorPlan', '/floorplan-3d', [{ scan: 'data:image/png;base64,iVBORw0KGgo=', rooms: null, look: 'top', colours: { key: 'japandi', label: 'Japandi', palette: ['#E8DFD3', '#C4A984', '#4A4A4A', '#9CAF88', '#1C1C1C'] } }])
      ok(!r.missing && /prototype|In this demo/i.test(r.value) /* (the sales demo 2026-12-01, a deliberate change) the words say "In this demo, your own plan isn’t read or drawn in 3D" (PROTOTYPE_WORDS) */, 'renderFloorPlan takes the colours and answers with the prototype’s words', r.value.slice(0, 160))
    })
    await step('632 · the view: Dollhouse has no names to place — the door to the 3D Space Planner, with the plan in', async () => {
      await d.locator('[data-testid="fp3d-generate"]').click()
      await d.waitForSelector('[data-testid="fp3d-render"]', { timeout: 20000 }); await d.waitForTimeout(500)
      ok(!(await d.locator('[data-testid="fp3d-labels"]').count()) && !(await d.locator('[data-testid="fp3d-marks"]').count()), 'no Labels switch and nothing drawn over a Dollhouse view')
      const door = d.locator('[data-testid="fp3d-planner"]')
      ok(/names and a scale/i.test(await door.innerText()) && /ruler/.test(await door.innerText()), 'Room names and a scale: what the Space Planner gives, in words', await door.innerText())
      await shot(d, '632-done-1440', { fullPage: true })
      const before = Number(one(`select count(*) from space_layouts`))
      await d.locator('[data-testid="fp3d-planner-open"]').click()
      await d.locator('[data-testid="photo-dialog"]').waitFor({ timeout: 8000 })
      const line = await until(() => d.locator('[data-testid="photo-dialog"]').innerText(), (t) => /Straightened by|Already straight/.test(t), 15000)
      ok(/Straightened by [\d.]+° and cleaned|Already straight/.test(line), 'Trace a floor-plan photo opens with the sample’s plan in, straightened', line.slice(0, 200))
      ok(await d.locator('[data-testid="photo-dialog"]').getByText('For', { exact: true }).count().then((c) => c > 0).catch(() => false) || /For/.test(line), '…with its "For" to pick (a lead, a project, the studio’s own)')
      ok(!(await d.locator('[data-testid="photo-next"]').isDisabled()), '…Next ready')
      await shot(d, '632-planner-1440')
      await d.getByRole('button', { name: 'Cancel' }).click(); await d.waitForTimeout(500)
      ok(Number(one(`select count(*) from space_layouts`)) === before, 'Cancel makes nothing')
    })
    await step('632 · a studio’s own plan: straightened, said plainly — and the same door', async () => {
      await go(d, '/floorplan-3d')
      await d.locator('[data-testid="fp3d-idle"] input[type="file"]').first().setInputFiles(SAMPLE_PLAN)   // (r19 2026-12-03, a deliberate change — PRJ-28: under a finger "Take a photo · Choose a file" bring two inputs of their own; the desk's drop box is the first)
      await d.waitForSelector('[data-testid="fp3d-held"]', { timeout: 30000 }); await d.waitForTimeout(400)
      ok(!(await d.locator('[data-testid="fp3d-colours"]').count()), 'no colours to pick for a plan the prototype doesn’t draw')
      await d.locator('[data-testid="fp3d-planner-open"]').click()
      const line = await until(() => d.locator('[data-testid="photo-dialog"]').innerText().catch(() => ''), (t) => /Straightened by|Already straight/.test(t), 15000)
      ok(/Straightened by|Already straight/.test(line), 'Open in 3D Space Planner: the dropped plan, in the dialog', line.slice(0, 120))
      await shot(d, '632-held-planner-1440')
      await d.getByRole('button', { name: 'Cancel' }).click(); await d.waitForTimeout(400)
    })
    await step('632 · 390 touch: one column, nothing sideways, 48 foot buttons', async () => {
      await go(m, '/floorplan-3d')
      await m.locator('[data-testid="fp3d-sample"]').first().click()
      await m.waitForSelector('[data-testid="fp3d-confirm"]', { timeout: 30000 }); await m.waitForTimeout(400)
      ok((await sideways(m)) <= 0, 'Confirm with its colours: nothing sideways')
      await m.locator('[data-testid="fp3d-colours"]').scrollIntoViewIfNeeded(); await shot(m, '632-confirm-390')
      await m.locator('[data-testid="fp3d-generate"]').click()
      await m.waitForSelector('[data-testid="fp3d-render"]', { timeout: 20000 }); await m.waitForTimeout(400)
      const b = await m.locator('[data-testid="fp3d-planner-open"]').boundingBox()
      ok(b && b.height >= 47.5, 'the door is a 48 foot button under a thumb', b)
      ok((await sideways(m)) <= 0, 'the view: nothing sideways')
      await m.locator('[data-testid="fp3d-planner"]').scrollIntoViewIfNeeded(); await shot(m, '632-done-390')
    })

    /* ── 650 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    const ask = async (p, q) => {
      await p.evaluate(() => window.scrollTo(0, 500)); await p.waitForTimeout(500); await p.evaluate(() => window.scrollTo(0, 380)); await p.waitForTimeout(900)   /* (the sales demo 2026-12-01, a deliberate change) on a phone the button tucks while any control sits under its resting place (the demo's lists have one there at the top): the probe reaches for it — a scroll up mid-way brings it back, the house rule — before it presses it */
      await p.locator('button[aria-label="Maison AI"]').click(); await p.waitForTimeout(700)
      const f = p.locator('[data-testid="maison-ask"] input')
      await f.fill(q); await f.press('Enter')
      await p.waitForSelector('[data-testid="maison-answer"]', { timeout: 20000 })
      await p.waitForTimeout(1200)
    }
    const credits = () => one(`select count(*) || ':' || coalesce(sum(credits), 0) from credit_ledger`)
    await step('650 · the sheet: a moodboard is a picture board', async () => {
      const spent = credits()
      await go(d, '/leads')
      await ask(d, 'moodboard for a Japandi living room')
      const board = d.locator('[data-testid="maison-board"]')
      ok(await board.count() === 1, 'pictures, not text alone')
      const pics = await board.locator('[data-testid="maison-board-picture"] img').evaluateAll((els) => els.map((e) => ({ ok: e.complete && e.naturalWidth > 0, alt: e.alt })))
      ok(pics.length >= 3 && pics.every((x) => x.ok), 'the look in rooms — every picture loads', pics)
      ok(pics.every((x) => /^Sample /.test(x.alt)) && /^Sample living room/.test(pics[0]?.alt ?? ''), '…each a sample room said so, the room asked for first', pics.map((x) => x.alt))
      ok((await board.locator('[data-testid="maison-board-swatch"]').count()) >= 4, 'its finishes as swatches')
      ok((await board.locator('[data-testid="maison-board-palette"] span').count()) === 5, 'its five colours')
      ok(/sample rooms, made ahead in Japandi/.test(await board.innerText()), 'where the pictures come from, said once', await board.locator('p').last().innerText())
      ok(!(await board.locator('[data-testid="maison-board-save"]').count()), 'no client named: nothing to save to')
      ok(await d.locator('[data-testid="maison-board-visualizer"]').count() === 1, 'its door: the AI Visualizer')
      ok(credits() === spent, 'nothing is charged')
      await shot(d, '650-sheet-1440')
    })
    await step('650 · words, not a look: "show me warm wood finishes"', async () => {
      await go(d, '/leads')
      await ask(d, 'show me warm wood finishes')
      const board = d.locator('[data-testid="maison-board"]')
      const names = await board.locator('[data-testid="maison-board-swatch"]').allInnerTexts()
      ok(await board.count() === 1 && /closest look/i.test(await board.innerText()), 'a board, its look named as the closest to the words')
      ok(names.length >= 4 && names.filter((n) => /oak|ash|walnut|teak|wood|plank|veneer|timber/i.test(n)).length >= Math.min(4, names.length - 2), 'its finishes are wood', names)
    })
    await step('650 · about a lead: their own versions, the Visualizer’s Moodboard, Save to their Files', async () => {
      if (!KEVIN || !KEVIN_DESIGN) { ok(false, 'Kevin Ng and his design are in the demo'); return }
      await go(d, `/leads/${KEVIN}`)
      await ask(d, 'make a moodboard for this client')
      const board = d.locator('[data-testid="maison-board"]')
      const alts = await board.locator('[data-testid="maison-board-picture"] img').evaluateAll((els) => els.map((e) => ({ ok: e.complete && e.naturalWidth > 0, alt: e.alt })))
      ok(alts.length >= 1 && alts.every((x) => x.ok) && alts.some((x) => /^Kevin’s /.test(x.alt)), 'Kevin’s own versions on the board, loaded', alts)
      ok(/style on record/i.test(await board.innerText()), 'nothing in the words: his style on record decides the look')
      const door = d.locator('[data-testid="maison-board-visualizer"]')
      ok((await door.innerText()).includes('Open in AI Visualizer › Moodboard'), 'the door: his design’s own Moodboard')
      await shot(d, '650-lead-1440')
      /* Save to Files */
      const before = savedIds()
      await board.locator('[data-testid="maison-board-save"]').scrollIntoViewIfNeeded()
      await board.locator('[data-testid="maison-board-save"]').click()
      const said = await until(() => snack(d), (t) => /Saved to Kevin’s Files|Couldn’t/.test(t), 15000)
      ok(/Saved to Kevin’s Files/.test(said), 'Save to Kevin’s Files — said, with Open', said)
      const made = savedIds().filter((id) => !before.includes(id))
      ok(made.length === 1, 'one file in his Files', made)
      if (made[0]) {
        const row = sql(`select name || '|' || kind || '|' || coalesce(mime, '') || '|' || coalesce(size_bytes, 0) from lead_files where id = '${made[0]}'`)
        ok(/^Moodboard — .+\.jpg\|image\|image\/jpeg\|\d+/.test(row) && Number(row.split('|')[3]) > 20000, '…a picture named for the board, its bytes kept', row)
        const folder = one(`select coalesce(p.name, '') from lead_files f left join lead_files p on p.id = f.parent_id where f.id = '${made[0]}'`)
        const hasRenders = Number(one(`select count(*) from lead_files where lead_id = '${KEVIN}' and kind = 'folder' and name = 'Renders' and parent_id is null and deleted_at is null`))
        ok(hasRenders ? folder === 'Renders' : folder === '', hasRenders ? '…in his Renders folder' : '…at the top of his Files', folder)
        await d.locator('[data-om-snackbar]').getByRole('button', { name: 'Open' }).click()
        await d.waitForURL(/\/files\//, { timeout: 15000 }).catch(() => {})
        ok(d.url().includes(made[0]), 'Open goes to the file', d.url())
        await settle(d, 1600); await shot(d, '650-saved-file-1440')
      }
      /* the door opens the version's Moodboard */
      const href = await (async () => { await go(d, `/leads/${KEVIN}`); await ask(d, 'make a moodboard for this client'); return d.locator('[data-testid="maison-board-visualizer"]') })()
      await href.click()
      await d.waitForURL(/\/visualizer\//, { timeout: 20000 }).catch(() => {})
      const opened = await d.locator('[data-testid="viz-moodboard"]').waitFor({ timeout: 20000 }).then(() => true).catch(() => false)
      ok(opened, 'Open in AI Visualizer › Moodboard: the version’s Moodboard, open', d.url())
      ok(!/board=1/.test(d.url()), '…and the address loses the mark once spent', d.url())
      await d.waitForTimeout(900); await shot(d, '650-visualizer-moodboard-1440')
    })
    await step('650 · the dock on the Dashboard draws the same board', async () => {
      await go(d, '/dashboard')
      const f = d.locator('[data-testid="dock-field-input"]')
      await f.click(); await f.fill('A Japandi living room moodboard'); await f.press('Enter')
      const got = await d.locator('[data-testid="maison-dock"] [data-testid="maison-board"]').waitFor({ timeout: 20000 }).then(() => true).catch(() => false)
      ok(got, 'the dock answers with the board')
      if (got) {
        const pics = await d.locator('[data-testid="maison-dock"] [data-testid="maison-board-picture"] img').evaluateAll((els) => els.map((e) => e.complete && e.naturalWidth > 0))
        ok(pics.length >= 3 && pics.every(Boolean), '…its pictures load', pics)
        await shot(d, '650-dock-1440')
      }
    })
    await step('650 · 390 touch: the sheet’s board fits', async () => {
      await go(m, '/leads')
      await m.evaluate(() => window.scrollTo(0, 0))
      await ask(m, 'moodboard for a Japandi living room')
      ok(await m.locator('[data-testid="maison-board"]').count() === 1, 'the board on a phone')
      ok((await sideways(m)) <= 0, 'nothing sideways')
      const w = await m.locator('[data-testid="maison-board"]').evaluate((el) => el.getBoundingClientRect().width)
      ok(w <= 390, 'within the screen', w)
      await shot(m, '650-sheet-390')
    })
    await step('650 · Accounting is refused (the AI Visualizer is not theirs); Save’s action refuses too', async () => {
      if (!ACCOUNTING) { ok(false, 'an Accounting member in the demo'); return }
      sql(`update members set is_you = (id = '${ACCOUNTING}')`)
      const r = await call('lib/maison-ai/answer.ts', 'answerQuestion', '/dashboard', [{ question: 'moodboard for a Japandi living room', record: false }])
      ok(/Not for Accounting/.test(r.value) && !/maison-board|"board"/.test(r.value), 'Accounting: "Not for Accounting", no board', r.value.slice(0, 160))
      const s = await call('lib/maison-ai/board-actions.ts', 'saveMoodboard', '/dashboard', [{ leadId: KEVIN, title: 'probe', image: 'data:image/jpeg;base64,/9j/4AAQ' }])
      ok(/"error"/.test(s.value), 'saveMoodboard refuses Accounting', s.value.slice(0, 160))
      sql(`update members set is_you = (id = 'dane')`)
    })
    await step('650 · What can you do? lists the board', async () => {
      const r = await call('lib/maison-ai/answer.ts', 'answerQuestion', '/dashboard', [{ question: 'What can you do?', record: false }])
      ok(/Japandi living room moodboard/.test(r.value), 'the help names a moodboard among its examples', r.value.slice(0, 120))
    })
    ok(!errors.length, 'no page errors', errors)
  } finally {
    /* what the probe made goes: the saved boards (and their bytes); who "you" are */
    const mine = savedIds().filter((id) => !(KEEP.files || '').split(',').includes(id))
    if (mine.length) { const ids = `('${mine.join("','")}')`; for (const t of ['lead_file_images', 'lead_file_thumbs']) sql(`delete from ${t} where file_id in ${ids}`); sql(`delete from lead_files where id in ${ids}`) }
    const asked = sql(`select id from maison_questions`).split('\n').filter((id) => id && !KEEP.asked.includes(id))   // the probe's own questions leave Recent
    if (asked.length) sql(`delete from maison_questions where id in ('${asked.join("','")}')`)
    sql(`update members set is_you = (id = '${KEEP.you || 'dane'}')`)
    await browser.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
