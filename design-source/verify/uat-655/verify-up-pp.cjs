// The pending pass (2026-11-03, his overnight word "fix it as you recommended"), package PP — the client's floor plan and the Visualizer's looks.
// Each item asserted as the rule it builds, never another round's count:
//  B-P1 (UQ/PK3/outcome.md:70-71, PK3's P-14 for the client) — the client's floor plan on the portal reads first on a phone and a phone held
//       sideways: the plan fit to the width (the page scrolls under a finger), a tap opens it larger in the house paper viewer; Mark up opens the
//       studio's full-screen frame (?markup=<plan>, Back closes it) with the client's short set on one row — Select · Pin · Pen · Box · Arrow ·
//       More ▾ (Text · Photo · Erase · Colour and thickness · Undo; no layer, no scale); a pin dropped there is the client's mark; a studio's
//       preview reads, never draws; a touch tablet and the desk keep the tools over the canvas; the ghost draws the shape the page will have;
//       the studio's own floor plan still opens the same frame
//  B-T1 (UQ/SH/outcome.md:117-118, row 650 question 8) — the sample rooms are made ahead in all 25 looks by the engine's restyle
//       (scripts/viz/sample-looks.mts): every look's file on disk at the photo's size, the five made on 2026-10-15 byte for byte; a Maison AI
//       moodboard in any of the 20 new looks shows the three sample rooms in it (the sheet at 1440 and 390, the server's answer for every look);
//       the Visualizer's Style cards on a sample room show that room in every look
// Run against `next start` on a scratch copy of the base — never local.db. Everything it writes is put back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-up-pp.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const crypto = require('crypto')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'pending', 'pp')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3927'
const REPO = path.resolve(__dirname, '../../..')
const PUB = path.join(REPO, 'public')
const esc = (q) => q.replace(/["$`\\]/g, (c) => `\\${c}`)
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${esc(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const json = (q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${esc(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `up-pp-${process.pid}-${Date.now()}.sql`); fs.writeFileSync(f, text); try { execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 1 << 28 }) } finally { fs.unlinkSync(f) } }
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
const sha1 = (b) => crypto.createHash('sha1').update(b).digest('hex')
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : typeof more === 'string' ? more : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e.message || e).split('\n')[0]) } }

/* what a run may write — kept, compared, and put back where it changed */
const TOUCHED = ['floor_plan_marks', 'floor_plan_comments', 'floor_plan_seen', 'floor_plan_confirmations', 'notifications', 'notification_outbox', 'lead_events', 'portal_sessions',
  'portal_previews', 'portal_bell_reads', 'homeowner_lead_links', 'maison_questions', 'members', 'studio_sessions', 'render_jobs', 'project_rooms', 'settings']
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

/* the records the checks read, by name */
const BEN_PHONE = sql(`select phone from leads where name = 'Benjamin Han' and deleted_at is null limit 1`)
const BEN_LEAD = sql(`select id from leads where name = 'Benjamin Han' and deleted_at is null limit 1`)
const BEN = sql(`select id from projects where lead_id = '${BEN_LEAD}' and deleted_at is null limit 1`)
const SLUG = sql(`select slug from portal_addresses limit 1`) || 'demo-studio'
const PLAN = json(`select id, name, width, height from project_floor_plans where project_id = '${BEN}' and put_away_at is null order by is_main desc, created_at limit 1`)[0]
const KEVIN = sql(`select id from leads where name = 'Kevin Ng' and deleted_at is null limit 1`)
const KEVIN_DESIGN = sql(`select id from visualizer_designs where lead_id = '${KEVIN}' and kind = 'lead' and deleted_at is null limit 1`)
const PROBE_PIN = 'Probe PP — a pin from the phone'

/* the 25 looks, as the AI Visualizer lists them (1.0's design-styles), and their file names */
const STYLE_NAMES = [...fs.readFileSync(path.join(REPO, 'lib/visualizer/data/styles.gen.ts'), 'utf8').matchAll(/"name": "([^"]+)"/g)].map((m) => m[1])
const slug = (s) => s.toLowerCase().replace(/\s+/g, '-')
const FIRST_FIVE = ['Scandinavian', 'Industrial', 'Japandi', 'Bohemian', 'Dubai Luxury']
const NEW_LOOKS = STYLE_NAMES.filter((s) => !FIRST_FIVE.includes(s))
const ROOMS = ['living-room', 'bedroom', 'kitchen']
/* the five made on 2026-10-15 (pending modules S43C, from the owner's photos), byte for byte as committed — `--missing` never rewrites them */
/* (the pending calls build 2026-11-03, a deliberate change — card c23) every made-ahead look, the first five included, was made again by
   scripts/viz/sample-looks.mts at JPEG quality 80 with mozjpeg (was 90) — these are their bytes now; the pictures read the same */
const FIVE_SHA = {
  'living-room/scandinavian.jpg': '43f87bef89d3d3753461ec9bb96a7d1f80c47b31', 'living-room/industrial.jpg': 'e5c1f33a30a47343a35d8a54f3c3be72c7423305', 'living-room/japandi.jpg': 'fe53ad794505d39f2e690fd668b41232ba4dc183',
  'living-room/bohemian.jpg': '1b42ea9e93fe221caaa5505a120fd334e5fafcf8', 'living-room/dubai-luxury.jpg': '660087d66ac2b2470a584c5faf104e1cb129aec8',
  'bedroom/scandinavian.jpg': '026f717836596331dc8665ea397f824eb8a28c63', 'bedroom/industrial.jpg': 'ca144b07e82f8351daeae9292c0dc7c0914fdc3f', 'bedroom/japandi.jpg': 'f80ab3a3a36de4c55d1eb59897985984277a90a1',
  'bedroom/bohemian.jpg': '6084be1725694f9cf99113acbfa293492cb779ba', 'bedroom/dubai-luxury.jpg': 'cd2c995c73a50b9ac3c5b68a9d3bcbe12cb4dde1',
  'kitchen/scandinavian.jpg': '68c5adfee234fa397b336f520a5cb1ffa6009898', 'kitchen/industrial.jpg': '7745942f44a8f1b5fe42f61b049b1c859b6417e3', 'kitchen/japandi.jpg': '650d78207ef2c6b73fec20766cac810372bdc456',
  'kitchen/bohemian.jpg': '61e4acd25b6986bc463a1c24e2e0df29dc9b5796', 'kitchen/dubai-luxury.jpg': '91695d1a536de3804018a5a30959e1b2352861ec',
}

/* the server's action ids (the build's manifest) — a call made by hand */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const SIDEWAYS = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
const UPRIGHT = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const DESK = { viewport: { width: 1440, height: 1024 } }
/* the page's own ghost held (its first paint never "lands") — the loader's and the reveal's ghost stays on screen to be read (rp-pk3's way) */
const HOLD_GHOST = () => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const ctxOf = (o, init) => b.newContext({ ...o, reducedMotion: 'reduce' }).then(async (c) => { if (init) await c.addInitScript(init); return c })
  const watch = (p, tag) => p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`))
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 1200) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, ms) }
  const shot = (p, name, o = {}) => p.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
  const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const signIn = async (p) => {
    await go(p, `/my/${SLUG}/login`, 1200)
    await p.locator('input[type="tel"]').fill(BEN_PHONE)
    await p.getByRole('button', { name: 'Send me a code' }).click(); await settle(p, 1000)
    await p.locator('[data-testid="portal-digit"]').first().fill('482913'); await p.getByRole('button', { name: 'Open my project' }).click()
    await p.waitForURL((u) => !/\/login/.test(String(u)), { timeout: 15000 }).catch(() => {}); await settle(p, 1200)
  }
  /* signed in first; a held ghost's script only after (the sign-in page has its own ghost) */
  const client = async (o, tag, init) => { const c = await ctxOf(o); const p = await c.newPage(); watch(p, tag); await signIn(p); if (init) await c.addInitScript(init); return { c, p } }
  const FP = `/my/${SLUG}/floor-plan`
  const you = sql(`select id from members where is_you = 1`)
  sql(`update members set is_you = (id = 'dane')`)
  try {
    console.log(`Benjamin's plan: ${PLAN?.name} (${PLAN?.width}×${PLAN?.height}) · the looks: ${STYLE_NAMES.length}`)

    /* ═══ B-P1 · the client's floor plan, read first on a phone ═══ */
    await step('B-P1 · 390 touch: the plan reads first — fit to the width, the page scrolls under a finger, Mark up where the tools were', async () => {
      const { c, p } = await client(PHONE, 'phone')
      await go(p, FP, 1500)
      ok(await p.locator('[data-testid="portal-floor-plan"]').count() === 1, 'the client’s plan opens on his portal')
      ok(await p.locator('[data-testid="plan-glance-open"]').count() === 1 && await p.locator('[data-testid="portal-plan-markup"]').count() === 1, 'the plan to read, Mark up beside it')
      ok(await p.locator('[data-testid="plan-tools"]').count() === 0 && await p.locator('[data-testid="portal-plan-canvas"]').count() === 0, '…no tools and no drawing canvas on the page')
      const g = await p.locator('[data-testid="plan-glance-open"]').evaluate((e) => ({ touch: getComputedStyle(e).touchAction, w: e.getBoundingClientRect().width, vw: innerWidth }))
      ok(/pan-y/.test(g.touch), 'a finger on the plan scrolls the page (touch-action pan-y)', g.touch)
      ok(g.w >= g.vw - 2 * 16 - 2 - 32 && g.w <= g.vw, 'the plan is fit to the width', g)
      ok(/Tap the plan to see it larger/.test(await p.locator('[data-testid="portal-plan-caption"]').innerText()), 'the line under it says a tap opens it larger')
      /* the house's touch target (globals.css): a DS md button draws 36 and takes a centred 44 under a finger */
      const mk = await p.locator('[data-testid="portal-plan-markup"]').evaluate((e) => { const a = getComputedStyle(e, '::after'); return { drawn: e.getBoundingClientRect().height, target: Math.max(e.getBoundingClientRect().height, parseFloat(a.height) || 0) } })
      ok(mk.target >= 43.5, 'Mark up is a 44 press under a thumb', mk)
      ok(await p.locator('[data-testid="portal-plan-marks"]').count() === 1 && await p.locator('[data-testid="portal-plan-who"]').count() === 1, 'the marks and the filter stay below the plan')
      ok(await sideways(p) <= 0, 'nothing scrolls sideways')
      await shot(p, 'p1-read-first-390')
      await shot(p, 'p1-read-first-390-full', { fullPage: true })
      // a tap → the house paper viewer
      await p.locator('[data-testid="plan-glance-open"]').tap(); await settle(p, 1200)
      const page = await p.locator('[data-testid="plan-viewer-page"]').boundingBox()
      ok(!!page && page.width > 300, 'a tap opens it larger in the house paper viewer', page)
      ok(await p.locator('[data-testid="paper-viewer-download"]').count() === 1 && await p.getByRole('button', { name: 'Back to the floor plan' }).count() >= 1, '…with Download a copy, and ← Back to the floor plan')
      await shot(p, 'p1-viewer-390')
      await p.getByRole('button', { name: 'Back to the floor plan' }).first().tap(); await settle(p, 700)
      ok(await p.locator('[data-testid="plan-viewer-page"]').count() === 0, '← closes the viewer')
      await c.close()
    })

    await step('B-P1 · 390 touch: Mark up — the studio’s frame, the client’s short set on one row, a pin dropped there', async () => {
      const { c, p } = await client(PHONE, 'phone-markup')
      await go(p, FP, 1500)
      await p.locator('[data-testid="portal-plan-markup"]').tap(); await settle(p, 1400)
      ok(new URL(p.url()).searchParams.get('markup') === PLAN.id, 'the frame has its own address entry, named by the plan (?markup=<plan>)', p.url())
      const frame = p.locator('[data-testid="plan-markup-frame"]')
      ok(await frame.count() === 1 && await frame.locator('[data-testid="portal-plan-canvas"]').count() === 1, 'Mark up opens the full-screen frame with the plan to draw on')
      const chips = await frame.locator('[data-testid="plan-tool-chips"] [role="radio"]').allInnerTexts()
      ok(chips.join('|') === 'Select|Pin|Pen|Box|Arrow', 'one row: Select · Pin · Pen · Box · Arrow (the Pin — the client’s question — on the row)', chips)
      const fb = await frame.boundingBox(), dock = await p.locator('[data-testid="portal-dock"]').boundingBox().catch(() => null)
      const top = await p.evaluate(() => { const r = document.querySelector('[data-testid="plan-markup-frame"]').getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.bottom - 10); return !!el?.closest('[data-testid="plan-markup-frame"]') })
      ok(fb && fb.width >= 389 && top, 'the frame is the whole screen, over the portal’s dock', { fb, dock })
      const canvasTouch = await frame.locator('[data-testid="portal-plan-canvas"] [role="img"]').first().evaluate((e) => { let n = e; while (n && getComputedStyle(n).touchAction === 'auto') n = n.parentElement; return n ? getComputedStyle(n).touchAction : 'auto' })
      ok(canvasTouch === 'none', 'a finger draws there (touch-action none in the frame alone)', canvasTouch)
      ok(/^Tap a mark to open it/.test(await p.locator('[data-testid="portal-plan-markup-caption"]').innerText()), 'its line says what the tool does, in a touch’s words')
      await shot(p, 'p1-markup-390')
      await frame.locator('[data-testid="plan-tools-more"]').tap(); await settle(p, 700)
      const more = (await p.locator('[role="menu"], [role="dialog"]').last().innerText()).replace(/\s+/g, ' ')
      ok(/Text/.test(more) && /Photo/.test(more) && /Erase/.test(more) && /Colour and thickness/.test(more) && /Undo your last mark/.test(more), 'More ▾ holds the rest: Text · Photo · Erase · Colour and thickness · Undo', more)
      ok(!/New marks go on|Set the scale/.test(more), '…and nothing of the studio’s (no layer, no scale)', more)
      await shot(p, 'p1-more-390')
      await p.keyboard.press('Escape'); await settle(p, 500)
      // a pin
      await frame.locator('[data-testid="plan-tool-chips"]').getByRole('radio', { name: 'Pin', exact: true }).tap(); await settle(p, 300)
      const st = await frame.locator('[data-testid="portal-plan-canvas"] [role="img"]').first().boundingBox()
      await p.touchscreen.tap(st.x + st.width * 0.7, st.y + st.height * 0.35); await settle(p, 500)
      const card = p.locator('[data-testid="plan-typing"]')
      await card.locator('input, textarea').first().fill(PROBE_PIN)
      await card.getByRole('button', { name: 'Add pin' }).tap(); await settle(p, 1800)
      const row = json(`select layer, author_kind, author_name, tool from floor_plan_marks where plan_id='${PLAN.id}' and json_extract(shape,'$.text')='${PROBE_PIN}' and deleted_at is null`)[0]
      ok(!!row && row.tool === 'pin' && row.author_kind === 'client' && row.layer === 'client', 'a pin dropped in the frame is the client’s own mark, on Client requests', row)
      await shot(p, 'p1-pin-390')
      await p.goBack(); await settle(p, 1200)
      ok(await p.locator('[data-testid="plan-markup-frame"]').count() === 0 && !new URL(p.url()).searchParams.has('markup'), 'the phone’s Back closes the frame', p.url())
      ok(/Probe PP/.test(await p.locator('[data-testid="portal-plan-marks"]').innerText()), '…and the new pin is in the marks below the plan')
      // ← and Done close it too
      await p.locator('[data-testid="portal-plan-markup"]').tap(); await settle(p, 1000)
      await p.locator('[data-testid="plan-markup-done"]').tap(); await settle(p, 1000)
      ok(await p.locator('[data-testid="plan-markup-frame"]').count() === 0, 'Done closes it')
      await go(p, `${FP}?markup=${PLAN.id}`, 1500)
      ok(await p.locator('[data-testid="plan-markup-frame"]').count() === 1, 'landing on the address opens the frame')
      await p.locator('[data-testid="plan-markup-back"]').tap(); await settle(p, 1000)
      ok(await p.locator('[data-testid="plan-markup-frame"]').count() === 0 && !new URL(p.url()).searchParams.has('markup'), '…and ← drops the flag', p.url())
      ok(await sideways(p) <= 0, 'nothing scrolls sideways')
      await c.close()
    })

    await step('B-P1 · a phone held sideways (844 × 390) follows the phone', async () => {
      const { c, p } = await client(SIDEWAYS, 'sideways')
      await go(p, FP, 1500)
      ok(await p.locator('[data-testid="plan-glance-open"]').count() === 1 && await p.locator('[data-testid="portal-plan-markup"]').count() === 1 && await p.locator('[data-testid="plan-tools"]').count() === 0, 'read first, Mark up beside it')
      await p.locator('[data-testid="portal-plan-markup"]').tap(); await settle(p, 1200)
      ok(await p.locator('[data-testid="plan-markup-frame"] [data-testid="plan-tool-chips"]').count() === 1, 'Mark up opens the frame')
      await shot(p, 'p1-markup-844x390')
      ok(await sideways(p) <= 0, 'nothing scrolls sideways')
      await c.close()
    })

    await step('B-P1 · a touch tablet (768) and the desk (1440) keep the tools over the canvas', async () => {
      for (const [tag, o] of [['768', UPRIGHT], ['1440', DESK]]) {
        const { c, p } = await client(o, tag)
        await go(p, FP, 1500)
        ok(await p.locator('[data-testid="plan-tools"]').count() === 1 && await p.locator('[data-testid="portal-plan-canvas"]').count() === 1, `${tag}: the tools and the canvas on the page`)
        ok(await p.locator('[data-testid="plan-glance-open"]').count() === 0 && await p.locator('[data-testid="portal-plan-markup"]').count() === 0, `${tag}: no read-first plan, no Mark up`)
        const chips = await p.locator('[data-testid="plan-tool-chips"] [role="radio"]').allInnerTexts()
        ok(chips.join('|') === 'Select|Pin|Pen|Box|Arrow|Text|Photo|Erase', `${tag}: every client tool on the row, as before`, chips)
        await go(p, `${FP}?markup=${PLAN.id}`, 1200)
        ok(await p.locator('[data-testid="plan-markup-frame"]').count() === 0, `${tag}: ?markup means nothing here`)
        await shot(p, `p1-${tag}`)
        await c.close()
      }
    })

    await step('B-P1 · a studio’s preview reads, never draws — on a phone too', async () => {
      /* "See it as Benjamin" — the studio's own door (app/my/[slug]/preview), as Dane */
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'preview')
      await go(p, `/my/${SLUG}/preview?client=${BEN_LEAD}`, 1200)
      const at = new URL(p.url()).pathname
      ok(/~/.test(at), 'the preview opens on its own address', at)
      await go(p, `${at.replace(/\/$/, '')}/floor-plan`, 1500)
      ok(await p.locator('[data-testid="plan-glance-open"]').count() === 1, 'the plan reads first in a preview')
      ok(await p.locator('[data-testid="portal-plan-markup"]').count() === 0 && /This is a preview — you can look, not draw\./.test(await p.locator('[data-testid="portal-plan-caption"]').innerText().catch(() => '')), 'no Mark up — "This is a preview — you can look, not draw."')
      await go(p, `${at.replace(/\/$/, '')}/floor-plan?markup=${PLAN.id}`, 1200)
      ok(await p.locator('[data-testid="plan-markup-frame"]').count() === 0, '…and its address opens no frame')
      await shot(p, 'p1-preview-390')
      await c.close()
    })

    await step('B-P1 · the ghost draws the shape the page will have', async () => {
      const ghostOf = (p) => p.evaluate(() => {
        const reveal = [...document.querySelectorAll('[class*="page-reveal-module__"]')].find((e) => [...e.classList].some((c) => /__reveal$/.test(c)))
        const ghost = reveal && [...reveal.children].find((e) => [...e.classList].some((c) => /__ghost$/.test(c)))
        if (!ghost) return null
        const vis = (sel) => [...ghost.querySelectorAll(sel)].some((e) => e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none')
        return { markup: vis('[class*="floor-plan-module__"][class*="__markupRow"]'), tools: vis('[class*="floor-plan-module__"][class*="__ghostDesk"]') }
      })
      for (const [tag, o, want] of [['390', PHONE, (g) => g.markup && !g.tools], ['844×390', SIDEWAYS, (g) => g.markup && !g.tools], ['768', UPRIGHT, (g) => !g.markup && g.tools], ['1440', DESK, (g) => !g.markup && g.tools]]) {
        const { c, p } = await client(o, `ghost-${tag}`, HOLD_GHOST)
        await go(p, FP, 1800)
        const g = await ghostOf(p)
        ok(g && want(g), `${tag}: the held ghost draws ${tag === '390' || tag === '844×390' ? 'Mark up and the plan read first' : 'the tools over the plan'}`, g)
        if (tag === '390') await shot(p, 'p1-ghost-390')
        await c.close()
      }
    })

    await step('B-P1 · the studio’s own floor plan opens the same frame (markup-frame.tsx, shared)', async () => {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'studio-phone')
      await go(p, `/projects/${BEN}/floor-plan`, 1500)
      ok(await p.locator('[data-testid="plan-glance-open"]').count() === 1 && await p.locator('[data-testid="plan-markup"]').count() === 1, 'the studio’s plan reads first on a phone')
      await p.locator('[data-testid="plan-markup"]').tap(); await settle(p, 1200)
      ok(new URL(p.url()).searchParams.get('markup') === '1' && await p.locator('[data-testid="plan-markup-frame"] [data-testid="plan-tool-chips"]').count() === 1, '…Mark up opens the frame (?markup=1)')
      const chips = await p.locator('[data-testid="plan-markup-frame"] [data-testid="plan-tool-chips"] [role="radio"]').allInnerTexts()
      ok(chips.join('|') === 'Select|Pen|Box|Arrow|Text', 'the studio’s row is as it was (Select · Pen · Box · Arrow · Text)', chips)
      await p.goBack(); await settle(p, 1000)
      ok(await p.locator('[data-testid="plan-markup-frame"]').count() === 0, '…and Back closes it')
      await c.close()
    })

    /* ═══ B-T1 · the sample rooms in all 25 looks ═══ */
    await step('B-T1 · every sample room is made ahead in every look, at the photo’s size; the first five byte for byte', async () => {
      const sharp = require('sharp')
      ok(STYLE_NAMES.length === 25, 'the AI Visualizer lists 25 looks', STYLE_NAMES.length)
      const missing = [], wrong = []
      let bytes = 0
      for (const r of ROOMS) for (const s of STYLE_NAMES) {
        const f = path.join(PUB, 'visualizer/samples', r, `${slug(s)}.jpg`)
        if (!fs.existsSync(f)) { missing.push(`${r}/${slug(s)}`); continue }
        const m = await sharp(f).metadata()
        if (m.width !== 900 || m.height !== 603 || m.format !== 'jpeg') wrong.push(`${r}/${slug(s)} ${m.width}×${m.height} ${m.format}`)
        if (!FIRST_FIVE.includes(s)) bytes += fs.statSync(f).size
      }
      ok(!missing.length, `3 rooms × 25 looks on disk (${missing.join(', ') || 'none missing'})`)
      ok(!wrong.length, 'each a 900 × 603 JPEG, as the photo and the first five', wrong)
      console.log(`  · the 20 new looks × 3 rooms weigh ${(bytes / 1048576).toFixed(2)} MiB`)
      const changed = Object.entries(FIVE_SHA).filter(([f, h]) => sha1(fs.readFileSync(path.join(PUB, 'visualizer/samples', f))) !== h).map(([f]) => f)
      ok(!changed.length, `the five made on 2026-10-15 are as the pending calls build made them again at quality 80 (${changed.join(', ') || 'byte for byte'}) (the pending calls build 2026-11-03, a deliberate change)`)
      const served = await Promise.all(['living-room/coastal.jpg', 'bedroom/art-deco.jpg', 'kitchen/mid-century-modern.jpg'].map((f) => fetch(`${BASE}/visualizer/samples/${f}`).then((r) => r.ok && /image\/jpeg/.test(r.headers.get('content-type') ?? ''))))
      ok(served.every(Boolean), 'the server serves them')
    })

    await step('B-T1 · a moodboard in any of the 20 new looks shows the three sample rooms in it (the server’s answer, each look)', async () => {
      const bad = []
      for (const s of NEW_LOOKS) {
        const r = await call('lib/maison-ai/answer.ts', 'answerQuestion', '/dashboard', [{ question: `a ${s} moodboard`, record: false }])
        let a = null; try { a = JSON.parse(r.value) } catch { /* not JSON */ }
        const pics = a?.board?.pictures?.filter((x) => x.kind === 'sample') ?? []
        const okLook = pics.length === 3 && pics.every((x) => x.src === `/visualizer/samples/${x.key.split(':')[1]}/${slug(s)}.jpg`) && /made ahead in/.test(a?.board?.note ?? '') && !/No sample room is drawn/.test(a?.board?.note ?? '')
        if (!okLook) bad.push(`${s}: ${pics.length} · ${(a?.board?.note ?? r.value).slice(0, 80)}`)
      }
      ok(!bad.length, `every new look’s board has its three sample rooms, said to be samples (${NEW_LOOKS.length} looks)`, bad)
      const r = await call('lib/maison-ai/answer.ts', 'answerQuestion', '/dashboard', [{ question: 'a Japandi kitchen moodboard', record: false }])
      const a = JSON.parse(r.value || '{}')
      ok(a?.board?.pictures?.[0]?.src === '/visualizer/samples/kitchen/japandi.jpg', 'one of the first five as before — the room asked for first', a?.board?.pictures?.map((x) => x.src))
      const which = JSON.parse((await call('lib/maison-ai/answer.ts', 'answerQuestion', '/dashboard', [{ question: 'make a moodboard', record: false }])).value || '{}')
      ok(/Which look/.test(which.title ?? '') && (which.chips ?? []).filter((x) => /moodboard/.test(x)).length === 5, '“Which look?” still offers its five examples', which.chips)
    })

    await step('B-T1 · the sheet draws a Coastal bedroom board with its rooms — 1440 and 390', async () => {
      const ask = async (p, q) => {
        await p.evaluate(() => window.scrollTo(0, 500)); await p.waitForTimeout(500); await p.evaluate(() => window.scrollTo(0, 380)); await p.waitForTimeout(900)   /* (the sales demo 2026-12-01, a deliberate change) on a phone the button tucks while any control sits under its resting place (the demo's lists have one there at the top): the probe reaches for it — a scroll up mid-way brings it back, the house rule — before it presses it */
        await p.locator('button[aria-label="Maison AI"]').click(); await settle(p, 700)
        const f = p.locator('[data-testid="maison-ask"] input')
        await f.fill(q); await f.press('Enter')
        await p.waitForSelector('[data-testid="maison-answer"]', { timeout: 20000 }); await settle(p, 1500)
      }
      for (const [tag, o] of [['1440', DESK], ['390', PHONE]]) {
        const c = await ctxOf(o); const p = await c.newPage(); watch(p, `board-${tag}`)
        await go(p, '/leads', 1200)
        await ask(p, 'a Coastal bedroom moodboard')
        const board = p.locator('[data-testid="maison-board"]')
        const pics = await board.locator('[data-testid="maison-board-picture"] img').evaluateAll((els) => els.map((e) => ({ ok: e.complete && e.naturalWidth > 0, alt: e.alt, src: e.getAttribute('src') })))
        ok(pics.length === 3 && pics.every((x) => x.ok), `${tag}: three room pictures, loaded`, pics)
        ok(/\/bedroom\/coastal\.jpg$/.test(pics[0]?.src ?? '') && /bedroom · Coastal$/.test(pics[0]?.alt ?? '') && pics.every((x) => /coastal\.jpg$/.test(x.src ?? '')), `${tag}: the bedroom asked for first, every picture in Coastal`, pics.map((x) => x.alt))
        ok(/made ahead in Coastal/.test(await board.innerText()) && !/No sample room is drawn/.test(await board.innerText()), `${tag}: said once where they come from — no "No sample room is drawn"`)
        if (tag === '390') ok(await sideways(p) <= 0, '390: nothing scrolls sideways')
        await board.scrollIntoViewIfNeeded().catch(() => {})
        await shot(p, `t1-board-coastal-${tag}`)
        await c.close()
      }
    })

    await step('B-T1 · the AI Visualizer’s Style cards on a sample room show that room in every look', async () => {
      const c = await ctxOf(DESK); const p = await c.newPage(); watch(p, 'viz')
      await go(p, `/visualizer/${KEVIN_DESIGN}`, 2200)
      await p.getByRole('button', { name: 'Got it' }).click().catch(() => {})
      await p.getByTestId('viz-mode-style').click(); await settle(p, 600)
      const cards = await p.getByTestId('viz-style-card').evaluateAll((els) => els.map((e) => ({ name: e.querySelector('[class*="cardName"]')?.textContent ?? '', src: e.querySelector('img')?.getAttribute('src') ?? null })))
      const room = /\/visualizer\/samples\/([^/]+)\//.exec(cards.find((x) => x.src)?.src ?? '')?.[1]
      const off = cards.filter((x) => !x.src || !x.src.endsWith(`/${room}/${slug(x.name)}.jpg`))
      ok(cards.length === 25 && !!room && !off.length, `all 25 cards show this room (${room}) in their own look`, off.map((x) => `${x.name} → ${x.src}`))
      await p.getByTestId('viz-style-card').filter({ hasText: 'Coastal' }).first().scrollIntoViewIfNeeded()
      await settle(p, 900)
      await shot(p, 't1-style-cards-1440')
      await c.close()
    })

    ok(errors.length === 0, `no page errors${errors.length ? ` — ${errors.slice(0, 3).join(' · ')}` : ''}`)
  } catch (e) {
    fail++; console.log('  ✗ the run stopped:', String(e).slice(0, 400))
  } finally {
    sql(`update members set is_you = (id = '${you || 'dane'}')`)
    const n = putBack()
    await b.close()
    const left = sql(`select count(*) from floor_plan_marks where json_extract(shape,'$.text') like 'Probe PP%'`)
    console.log(left === '0' ? `  (the database is as it was — ${n} table${n === 1 ? '' : 's'} put back)` : `  ! ${left} probe marks left`)
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
