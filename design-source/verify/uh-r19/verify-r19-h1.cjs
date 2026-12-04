// Round 19, lane H1 (REG-8370…, 2026-12-03) — Vicky: "go ahead with all your recommendations" on the audit's F-6: one dialog shell for the hand-rolled
// overlays. Every overlay in h1-overlays.cjs is opened at 1440 · 1025 (mouse) and 390 · 1024 · 844×390 (touch), shot open · mid-scroll · end, closed
// with Esc; and — the lane's bar — its desk shots are compared with the same shots taken on the base build (H1_BEFORE=<dir>) and may differ only
// where the intended changes are (the foot's shadow lifting at the end, the head's shadow only while scrolled).
//  1 · every overlay opens, wears the house shell (role=dialog inside the Dialog's panel, a head and, where it had one, a foot), scrolls, ends, closes
//  2 · the scroller is watched: it carries data-scroll-edges, and the foot's shadow is on while more is below and off at the end; the head's only once scrolled
//  3 · at ≥1025 the overlay's pixels equal the base's (H1_BEFORE) — the diff numbers are printed per overlay
//  4 · at 390 touch: a sheet follows the finger down (drag-to-dismiss) on three of them
// Rules and handles, never today's words. Read-only: it writes nothing to the DB.
// Usage: NODE_PATH=<repo>/node_modules [H1_BEFORE=<dir>] [H1_ONLY=id,id] node verify-r19-h1.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path'), fs = require('fs'), cp = require('child_process')
const sharp = require('sharp')
const { OVERLAYS } = require('./h1-overlays.cjs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'r19-h1'); fs.mkdirSync(dir, { recursive: true })
const BEFORE = process.env.H1_BEFORE || ''
const STUDIO = process.env.H1_STUDIO || ''   // H1_STUDIO=urban-home runs every overlay on the second studio (om_open_studio)
const ONLY = (process.env.H1_ONLY || '').split(',').filter(Boolean)
const BASE = `http://localhost:${PORT || 4170}`
let pass = 0, fail = 0
const ok = (cond, name, detail) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, detail === undefined ? '' : JSON.stringify(detail)) } }
const sql = (q) => cp.execFileSync('sqlite3', [DB, q], { encoding: 'utf8' }).trim()
const wait = (p, ms = 500) => p.waitForTimeout(ms)
const errors = []
const WIDTHS = [
  ['1440', { viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' }, true],
  ['1025', { viewport: { width: 1025, height: 768 }, reducedMotion: 'reduce' }, true],
  ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, false],
  ['1024t', { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, false],
  ['844x390', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, false],
]
// the records the overlays open on: a Contacted lead with tasks, a quote, a contract and files
const data = {
  lead: sql("select id from leads where stage='Contacted' order by (select count(*) from lead_tasks t where t.lead_id=leads.id) desc, (select count(*) from lead_files f where f.lead_id=leads.id) desc limit 1"),
  returned: sql("select lead_id from lead_returns where status='processing' limit 1"),   // a lead Qanvast is processing a return for
  qanvast: sql("select id from leads where source like '%Qanvast%' and stage in ('New','Contacted') limit 1"),   // a Qanvast lead that can still be returned
}
const dlgOf = (p) => p.locator('[role=dialog]').last()
/** the dialog's scroller with the most to scroll (the body, a filters pane, a sheet's list) */
const scrollerOf = (p, tabsToo) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role=dialog]')].pop(); if (!d) return null
  let best = null, bestD = 2, watched = null, watchedD = 2
  for (const el of d.querySelectorAll('*')) {
    const oy = getComputedStyle(el).overflowY
    const delta = el.scrollHeight - el.clientHeight
    if (!((oy === 'auto' || oy === 'scroll') && delta > 2)) continue
    if (delta > bestD) { best = el; bestD = delta }
    if (el.hasAttribute('data-scroll-edges') && delta > watchedD) { watched = el; watchedD = delta }
  }
  // a watched scroller first (the Dialog's body); a rail or a table that scrolls on its own is shot but never judged
  const pick = watched || best; if (!pick) return null
  document.querySelectorAll('[data-h1-scroller]').forEach((e) => e.removeAttribute('data-h1-scroller'))
  pick.setAttribute('data-h1-scroller', ''); return { delta: pick === watched ? watchedD : bestD, edges: pick.hasAttribute('data-scroll-edges'), body: pick.parentElement === d || (pick.parentElement?.parentElement === d && /split/.test(pick.parentElement.className)) }   // `body`: the Dialog's own scroller (its head shadow follows it; a table's or a list's own scroller does not)
})
const shadowOf = (p, which) => p.evaluate((w) => {
  const d = [...document.querySelectorAll('[role=dialog]')].pop(); const el = d && d.querySelector(w === 'head' ? '[data-surface-head]' : '[data-surface-foot], [data-dialog-foot]')
  if (!el) return null
  const s = getComputedStyle(el).boxShadow; return s && s !== 'none' ? s : 'none'
}, which)
const layers = (s) => (s && s !== 'none' ? (s.match(/rgba?\(/g) || []).length : 0)
async function compare(a, b, mask, soft) {
  // `soft` (1025: the panel sits on a half pixel, and a scroller's text is anti-aliased on its own layer): the same pictures, softened — a layout shift of a pixel still shows, a grey of the text's edge does not
  const raw = (f) => (soft ? sharp(f).blur(2) : sharp(f)).raw().ensureAlpha().toBuffer({ resolveWithObject: true })
  const A = await raw(a), B = await raw(b)
  if (A.info.width !== B.info.width || A.info.height !== B.info.height) return { size: true, diff: 1 }
  let n = 0; const total = A.info.width * A.info.height, W = A.info.width
  const masked = (i) => { if (!mask) return false; const y = Math.floor(i / 4 / W); return mask.some(([y0, y1]) => y >= y0 && y <= y1) }
  for (let i = 0; i < A.data.length; i += 4) if (!masked(i) && (Math.abs(A.data[i] - B.data[i]) > (soft ? 24 : 6) || Math.abs(A.data[i + 1] - B.data[i + 1]) > (soft ? 24 : 6) || Math.abs(A.data[i + 2] - B.data[i + 2]) > (soft ? 24 : 6))) n++
  return { diff: n / total, px: n }
}
const diffs = []
const TOL = Object.fromEntries(OVERLAYS.filter((o) => o.tol).map((o) => [o.id, o.tol]))   // move-stage: a live clock ("Now · 7:27 PM") is on the open log
async function shootState(p, id, wname, state, desk) {
  const f = path.join(dir, `${id}__${wname}__${state}.png`)
  await p.screenshot({ path: f })
  if (BEFORE && desk) {
    const bf = path.join(BEFORE, `${id}__${wname}__${state}.png`)
    if (fs.existsSync(bf)) {
      // the intended changes — the head's shadow once scrolled, the foot's shadow lifting at the end — live in two bands: the 18px under the head, the 30px over the foot
      const mask = state === 'open' ? null : await p.evaluate(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const h = d && d.querySelector('[data-surface-head]'), f = d && d.querySelector('[data-surface-foot]'); const out = []; if (h) { const r = h.getBoundingClientRect(); out.push([Math.floor(r.bottom) - 1, Math.ceil(r.bottom) + 18]) } if (f) { const r = f.getBoundingClientRect(); out.push([Math.floor(r.top) - 30, Math.ceil(r.top) + 1]) } return out })
      const r = await compare(f, bf, mask, wname === '1025'); diffs.push({ id, wname, state, ...r }); console.log(`    diff ${id} ${wname} ${state}: ${r.size ? 'size differs' : (r.diff * 100).toFixed(3) + '% (' + r.px + ' px)'}`) }
  }
}

;(async () => {
  const b = await chromium.launch()
  console.log('1 · every overlay opens, scrolls, ends and closes — at 1440 · 1025 · 390 · 1024 touch · 844×390')
  for (const ov of OVERLAYS.filter((o) => !ONLY.length || ONLY.includes(o.id))) {
    for (const [wname, opts, desk] of WIDTHS) {
      if (ov.widths && !ov.widths.includes(wname)) continue
      const ctx = await b.newContext(opts)
      if (ov.studio || STUDIO) await ctx.addCookies([{ name: 'om_open_studio', value: ov.studio || STUDIO, url: BASE }])
      const p = await ctx.newPage()
      p.on('pageerror', (e) => errors.push(`${ov.id}@${wname}: ${String(e).slice(0, 140)}`))
      try {
        await p.goto(BASE + ov.url(data), { waitUntil: 'networkidle', timeout: 60000 }); await wait(p, 900)
        if (ov.before) await ov.before(p, wname)
        await ov.open(p, wname); await wait(p, 700)
        const dlg = dlgOf(p)
        ok(await dlg.count() === 1, `${ov.id} @${wname}: opens`)
        if (!(await dlg.count())) { await ctx.close(); continue }
        const house = await p.evaluate(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); return { head: !!d.querySelector('[data-surface-head]'), modal: d.getAttribute('aria-modal') === 'true', panelOverlay: !!d.parentElement && getComputedStyle(d.parentElement).position === 'fixed' } })
        ok((house.head || (ov.screenAt || []).includes(wname)) && house.modal && house.panelOverlay, `${ov.id} @${wname}: the house shell (a head, aria-modal, on its own overlay)`, house)
        await shootState(p, ov.id, wname, 'open', desk)
        // find a pane that scrolls (a filters rail: try each tab)
        let sc = await scrollerOf(p)
        if (!sc && ov.tabs) {
          const tabs = dlg.locator('[role=tab]'); const n = await tabs.count()
          for (let i = 0; i < n && !sc; i++) { await tabs.nth(i).click(); await wait(p, 250); sc = await scrollerOf(p) }
        }
        if (sc) {
          const el = p.locator('[data-h1-scroller]')
          if (!sc.edges) console.log(`    (${ov.id} @${wname}: only a rail / a table scrolls — shot, not judged)`)
          if (sc.edges) ok(true, `${ov.id} @${wname}: its scroller is watched (data-scroll-edges)`)
          await el.evaluate((e) => { e.scrollTop = 0 }); await wait(p, 200)
          const foot0 = await shadowOf(p, 'foot'), head0 = await shadowOf(p, 'head')
          await el.evaluate((e) => { e.scrollTop = Math.max((e.scrollHeight - e.clientHeight) / 2, Math.min(e.scrollHeight - e.clientHeight, 6)) }); await wait(p, 350)
          await shootState(p, ov.id, wname, 'mid', desk)
          const headMid = await shadowOf(p, 'head')
          await el.evaluate((e) => { e.scrollTop = e.scrollHeight }); await wait(p, 350)
          await shootState(p, ov.id, wname, 'end', desk)
          const footEnd = await shadowOf(p, 'foot')
          if (sc.edges && foot0 !== null) {
            ok(foot0 !== 'none', `${ov.id} @${wname}: the foot's shadow is on while more is below`, foot0)
            ok(footEnd === 'none', `${ov.id} @${wname}: …and gone at the end`, footEnd)
          }
          if (sc.edges && sc.body && !ov.noHeadShadow && !(ov.screenAt || []).includes(wname)) ok(head0 !== null && layers(head0) <= 1, `${ov.id} @${wname}: the head keeps its 1px rule and no shadow at the start`, head0)
          if (sc.edges && sc.body && !ov.noHeadShadow && !(ov.screenAt || []).includes(wname)) ok(headMid !== null && layers(headMid) === 2, `${ov.id} @${wname}: …and the shadow shows once scrolled`, headMid)
        } else console.log(`    (${ov.id} @${wname}: nothing to scroll)`)
        await p.keyboard.press('Escape'); await wait(p, 600)
        ok(await p.locator('[role=dialog]').count() === 0, `${ov.id} @${wname}: Esc closes it`)
      } catch (e) { ok(false, `${ov.id} @${wname}: ran`, String(e).slice(0, 200)) }
      await ctx.close()
    }
  }
  console.log('4 · at 390 touch a moved sheet follows the finger down and goes; Back leaves it')
  for (const id of ['lead-form', 'create-quote', 'move-dialog', 'return-wizard']) {
    if (ONLY.length && !ONLY.includes(id)) continue
    const ov = OVERLAYS.find((o) => o.id === id)
    const ctx = await b.newContext(WIDTHS[2][1]); const p = await ctx.newPage()
    if (id === 'lead-form') await ctx.addInitScript(() => { try { delete window.CloseWatcher } catch { /* */ } })   // goBack() is not a CloseWatcher request: test the history-marker path, the one Safari and Firefox take
    try {
      await p.goto(BASE + ov.url(data), { waitUntil: 'networkidle', timeout: 60000 }); await wait(p, 900)
      await ov.open(p, '390'); await wait(p, 900)
      const g = await p.locator('[role=dialog] [data-sheet-grab]').last().boundingBox()
      ok(!!g, `${id} @390: the sheet wears its grabber`)
      if (g) {
        const cdp = await ctx.newCDPSession(p)
        const x = g.x + g.width / 2, y = g.y + g.height / 2
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
        for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + i * 28 }] }); await wait(p, 16) }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await wait(p, 900)
        ok(await p.locator('[role=dialog]').count() === 0, `${id} @390: dragged down from its grabber, it goes`)
      }
      if (id === 'lead-form') {
        await p.goto(BASE + ov.url(data), { waitUntil: 'networkidle' }); await wait(p, 700)
        await ov.open(p, '390'); await wait(p, 700)
        await p.goBack(); await wait(p, 800)
        ok(await p.locator('[role=dialog]').count() === 0 && new URL(p.url()).pathname === ov.url(data).split('?')[0], `${id} @390: Back leaves the sheet and stays on the page`, p.url())
      }
    } catch (e) { ok(false, `${id} @390: drag ran`, String(e).slice(0, 200)) }
    await ctx.close()
  }
  if (BEFORE) {
    console.log('3 · at ≥1025 the pixels equal the base\'s (the foot / head shadows aside)')
    for (const d of diffs) {
      ok(!d.size && d.diff < (TOL[d.id] || 0.0003), `${d.id} @${d.wname} ${d.state}: ${d.size ? 'size differs' : (d.diff * 100).toFixed(3) + '% differ'}`, d)
    }
  }
  await b.close()
  ok(errors.length === 0, 'no page errors', errors.slice(0, 5))
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
