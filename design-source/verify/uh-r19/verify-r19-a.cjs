// Round 19, lane A (REG-8010…, 2026-12-03) — Vicky: "go ahead with all your recommendations" on the whole-app audit's foundation (F-1 … F-5, F-7): the house
// pieces change once, every screen built on them follows.
//  1 · the tokens — thirteen named layers, the end-room tokens, the one page end, the focus clearance, no grey tap flash
//  2 · scroll edges — a Dialog's foot shadow only while more is below, its head's only once scrolled (the 1px rules stay), at 1440 · 1024 touch · 390 touch,
//      in both studios; the page writes where it stands on <html>; the shell's page column carries the page end only while the page runs past the screen
//  3 · a sheet follows the finger — a Dialog, a Drawer and a Sheet shown as sheets close on a drag past 30% or a fling, return below it; the head and the
//      grabber start it; a Drawer shown as a sheet is modal (page locked, aria-modal) and the page behind does not move under a finger
//  4 · Back closes the top layer — the marker (and, where the browser has it, a CloseWatcher) closes the sheet, not the page; a desk dialog pushes none
//  5 · the snackbar swipes away sideways (and returns when short of it)
//  6 · touch — hover paints only under a mouse; a finger lifts a board card only on a 500 ms hold (a mouse after 4 px); a tap on a tab's count opens the tab
//  7 · the keyboard and the bottom edge — `--om-keyboard` follows visualViewport; `--om-inset-bottom` takes it; a sheet rests on it
//  8 · a phone held sideways is a phone (844 × 390): the save bar, the sheet; a Dialog keeps its centred card, a Drawer its side panel
//  9 · z order — a dialog opened from a sheet sits above it
// Rules, never today's words. Read-only: it writes nothing to the DB (no Save is pressed, no row is ticked). Run against `next start` on a scratch copy of the
// demo DB — never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-r19-a.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'r19-a')
fs.mkdirSync(dir, { recursive: true })
const BASE = `http://localhost:${PORT || 4110}`
let pass = 0, fail = 0
const ok = (cond, name, detail) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, detail === undefined ? '' : JSON.stringify(detail)) } }
const wait = (p, ms = 400) => p.waitForTimeout(ms)
const touchCtx = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
const mouseCtx = (w, h) => ({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
const NO_CLOSE_WATCHER = () => { try { delete window.CloseWatcher } catch { window.CloseWatcher = undefined } }
const COUNT_CLOSE_WATCHER = () => {
  const Orig = window.CloseWatcher
  window.__cw = { made: 0, destroyed: 0 }
  if (Orig) window.CloseWatcher = class extends Orig { constructor() { super(); window.__cw.made++ } destroy() { window.__cw.destroyed++; super.destroy() } }
}

const open = async (b, opts, url, { studio, init, keepWatcher } = {}) => {
  const ctx = await b.newContext(opts)
  if (studio) await ctx.addCookies([{ name: 'om_open_studio', value: studio, url: BASE }])
  await ctx.addInitScript(init ?? (keepWatcher ? COUNT_CLOSE_WATCHER : NO_CLOSE_WATCHER))
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
  await p.goto(BASE + url, { waitUntil: 'networkidle', timeout: 60000 }); await wait(p, 1200)
  return { ctx, p }
}
const errors = []
/* a real finger: CDP touch events (they raise pointer events too) */
const finger = async (ctx, p) => {
  const cdp = await ctx.newCDPSession(p)
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts })
  const swipe = async (from, to, { steps = 12, ms = 360 } = {}) => {
    await send('touchStart', [{ x: from.x, y: from.y }])
    for (let i = 1; i <= steps; i++) { await p.waitForTimeout(ms / steps); await send('touchMove', [{ x: from.x + (to.x - from.x) * i / steps, y: from.y + (to.y - from.y) * i / steps }]) }
    await send('touchEnd', [])
  }
  const hold = async (at, ms, then) => {
    await send('touchStart', [{ x: at.x, y: at.y }])
    await p.waitForTimeout(ms)
    if (then) await then()
    await send('touchEnd', [])
  }
  return { send, swipe, hold }
}
const centre = async (loc) => { const r = await loc.boundingBox(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, top: r.y } : null }
const openMore = async (p, itemName) => {
  await p.getByRole('button', { name: 'More options' }).first().click(); await wait(p, 500)
  await p.getByRole('menuitem', { name: itemName }).first().click(); await wait(p, 700)
}
/* a point on the card that is not a control (a kebab, an Assign, a task box refuse or answer a press of their own) */
const freeSpot = (card) => card.evaluate((el) => {
  const r = el.getBoundingClientRect()
  for (let fy = 0.15; fy < 0.95; fy += 0.1) for (let fx = 0.1; fx < 0.95; fx += 0.1) {
    const x = r.left + r.width * fx, y = r.top + r.height * fy
    const t = document.elementFromPoint(x, y)
    if (t && el.contains(t) && !t.closest('button, input, a, [role="menu"]')) return { x, y }
  }
  return null
})
const dlgOf = (p) => p.locator('[role="dialog"][aria-modal="true"]').last()
const shadowOf = (loc) => loc.evaluate((e) => getComputedStyle(e).boxShadow)
const hasShadow = (s) => !!s && s !== 'none' && /-?12px 24px -12px/.test(s)
const scrollBody = (p, to) => p.evaluate((to) => { const el = document.querySelector('[role="dialog"][aria-modal="true"] [data-scroll-edges]'); el.scrollTop = to === 'end' ? el.scrollHeight : to; }, to)
const tallBody = (p) => p.evaluate(() => { const el = document.querySelector('[role="dialog"][aria-modal="true"] [data-scroll-edges]'); const d = document.createElement('div'); d.style.cssText = 'height:1800px;flex:none'; d.setAttribute('data-probe-tall', ''); el.appendChild(d) })

;(async () => {
  const b = await chromium.launch()

  console.log('1 · the tokens (1440 · 390)')
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/leads')
    const t = await p.evaluate(() => {
      const cs = getComputedStyle(document.documentElement)
      const g = (n) => cs.getPropertyValue(n).trim()
      const z = Object.fromEntries(['sticky', 'rail', 'foot', 'fab', 'popover', 'panel', 'modal', 'sheet', 'modal-nested', 'menu', 'toast', 'tooltip', 'skip'].map((k) => [k, Number(g(`--om-z-${k}`))]))
      return { z, endGap: g('--om-end-gap'), endList: g('--om-end-gap-list'), pageEnd: g('--om-page-end'), tap: cs.getPropertyValue('-webkit-tap-highlight-color'), spt: cs.scrollPaddingTop, edges: document.documentElement.hasAttribute('data-scroll-edges'), sticky: g('--om-sticky-top') }
    })
    const order = Object.values(t.z)
    ok(order.length === 13 && order.every((n) => n > 0), 'thirteen named layers exist', t.z)
    ok(order.every((n, i) => i === 0 || n > order[i - 1]), 'the layers are in order (sticky < rail < foot < fab < popover < panel < modal < sheet < nested < menu < toast < tooltip < skip)', t.z)
    ok(t.endGap === '24px' && t.endList === '8px', 'end room: 24 in an overlay body, 8 in a menu', [t.endGap, t.endList])
    ok(t.pageEnd === '48px', 'a desk page ends on 48', t.pageEnd)
    ok(/rgba\(0, 0, 0, 0\)|transparent/.test(t.tap), 'no grey tap flash', t.tap)
    ok(t.edges, 'the page writes where it stands on <html> (data-scroll-edges)')
    ok(parseFloat(t.sticky) >= 60 && parseFloat(t.spt) >= parseFloat(t.sticky) + 16 - 0.5, 'PageHeader writes its stuck height; html scroll-padding clears it by 16', [t.sticky, t.spt])
    ok(await p.evaluate(() => !!document.querySelector('[data-om-sticky-head]')), 'the page header carries data-om-sticky-head')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, touchCtx(390, 844), '/tasks')
    const t = await p.evaluate(() => {
      const probe = (v) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;visibility:hidden;height:var(${v})`; document.body.appendChild(d); const h = d.getBoundingClientRect().height; d.remove(); return h }
      const main = document.getElementById('om-main')
      return { pageEnd: probe('--om-page-end'), fab: probe('--fab-clearance'), pad: parseFloat(getComputedStyle(main).paddingBottom), over: document.documentElement.hasAttribute('data-overflows'), ends: !!document.querySelector('[data-page-foot-ends]'), inset: probe('--om-inset-bottom'), dock: probe('--app-mobile-dock-height') }
    })
    ok(t.pageEnd >= 150 && t.pageEnd === t.fab, 'a phone page ends on dock + Maison AI button + 16s (150 + home indicator); --fab-clearance is its alias', t)
    /* (r19 regression 2026-12-04, a deliberate change — REG-8469) a page whose docked foot ends it (To-dos' quick add, `data-page-foot-ends`) keeps no end room under it on a phone */
    ok(t.ends ? t.pad === 0 : t.over === (t.pad === t.pageEnd) && (t.over || t.pad === 0), t.ends ? 'the shell column keeps no end room under a docked foot that ends the page (r19 2026-12-04, a deliberate change)' : 'the shell column carries the page end exactly while the page runs past the screen', t)
    ok(t.inset >= t.dock, '--om-inset-bottom is at least the dock', t)
    await shot(p, 'tokens-390')
    await ctx.close()
  }

  console.log('2 · scroll edges: a Dialog\'s foot and head (1440 · 1024 touch · 390 touch · both studios)')
  for (const [name, opts, studio] of [['1440 Demo', mouseCtx(1440, 900)], ['1440 Urban Home', mouseCtx(1440, 900), 'urban-home'], ['1024 touch', touchCtx(1024, 768)], ['390 touch', touchCtx(390, 844)], ['390 touch Urban Home', touchCtx(390, 844), 'urban-home']]) {
    const { ctx, p } = await open(b, opts, '/leads', { studio })
    await openMore(p, /Export all/)
    const dlg = dlgOf(p)
    ok(await dlg.count() === 1, `${name}: the Export dialog opened`)
    const head = dlg.locator('[data-surface-head]'), foot = dlg.locator('[data-surface-foot]')
    const body = dlg.locator('[data-scroll-edges]').first()
    ok(await body.count() === 1, `${name}: the body is watched (data-scroll-edges)`)
    let a = await body.evaluate((e) => ({ over: e.hasAttribute('data-overflows'), start: e.hasAttribute('data-at-start'), end: e.hasAttribute('data-at-end') }))
    ok(!a.over && a.start && a.end, `${name}: a body that fits is at its start and its end`, a)
    ok(!hasShadow(await shadowOf(foot)) && !hasShadow(await shadowOf(head)), `${name}: nothing under the head or foot — no shadow on either`)
    ok(/inset/.test(await shadowOf(head)), `${name}: the head's 1px rule stays (REG-725)`)
    await tallBody(p); await wait(p, 350)
    a = await body.evaluate((e) => ({ over: e.hasAttribute('data-overflows'), start: e.hasAttribute('data-at-start'), end: e.hasAttribute('data-at-end') }))
    ok(a.over && a.start && !a.end, `${name}: a tall body is at its start, more below`, a)
    ok(hasShadow(await shadowOf(foot)), `${name}: more below → the foot has its shadow`)
    ok(!hasShadow(await shadowOf(head)), `${name}: at the start → the head keeps only its rule`)
    await scrollBody(p, 400); await wait(p, 350)
    ok(hasShadow(await shadowOf(foot)) && hasShadow(await shadowOf(head)), `${name}: mid-scroll → both have their shadow`)
    await scrollBody(p, 'end'); await wait(p, 350)
    ok(!hasShadow(await shadowOf(foot)), `${name}: at the end → the foot's shadow is gone`)
    ok(hasShadow(await shadowOf(head)) && /inset/.test(await shadowOf(head)), `${name}: scrolled → the head has its shadow and its rule`)
    const pad = await body.evaluate((e) => getComputedStyle(e).paddingBottom)
    ok(pad === '24px', `${name}: the body ends on the end gap (24)`, pad)
    const oc = await body.evaluate((e) => getComputedStyle(e).overscrollBehaviorY)
    ok(oc === 'contain', `${name}: the body contains its scroll`, oc)
    if (name === '390 touch') await shot(p, 'dialog-sheet-390-mid')
    await ctx.close()
  }

  console.log('3 · sheets follow the finger (390 touch)')
  const sheets = {
    dialog: { url: '/leads', open: (p) => openMore(p, /Export all/), panel: (p) => dlgOf(p) },
    sheet: { url: '/leads', open: async (p) => { await p.getByRole('button', { name: 'More options' }).first().tap(); await wait(p, 700) }, panel: (p) => p.locator('[aria-modal="true"][role="menu"], [aria-modal="true"][role="dialog"]').last() },
    drawer: { url: '/tasks', open: async (p) => { await p.locator('[data-testid="task-card-name"]').first().tap(); await wait(p, 900) }, panel: (p) => p.locator('aside[role="dialog"]') },
  }
  for (const [kind, s] of Object.entries(sheets)) {
    for (const how of ['past 30%', 'a fling', 'under 30%', 'from the head']) {
      const { ctx, p } = await open(b, touchCtx(390, 844), s.url)
      const f = await finger(ctx, p)
      await s.open(p)
      const panel = s.panel(p)
      const box = await panel.boundingBox()
      ok(!!box, `${kind}: opened as a sheet (${how})`)
      if (!box) { await ctx.close(); continue }
      const grab = kind === 'sheet' && how !== 'from the head' ? await centre(panel.locator('[data-sheet-grab]').first()) : how === 'from the head' ? await centre(panel.locator('[data-surface-head] h2, [data-surface-head]').first()) : await centre(panel.locator('[data-sheet-grab]').first())
      ok(!!grab, `${kind}: has its grabber / head to drag from (${how})`)
      if (!grab) { await ctx.close(); continue }
      const gone = async () => { await wait(p, 900); return (await s.panel(p).count()) === 0 || !(await s.panel(p).isVisible().catch(() => false)) }
      if (how === 'past 30%' || how === 'from the head') {
        await f.swipe({ x: grab.x, y: grab.y }, { x: grab.x, y: grab.y + box.height * 0.45 }, { steps: 14, ms: 700 })
        ok(await gone(), `${kind}: dragged down past 30% ${how === 'from the head' ? 'from the head ' : ''}→ it closes`)
      } else if (how === 'a fling') {
        await f.swipe({ x: grab.x, y: grab.y }, { x: grab.x, y: grab.y + 110 }, { steps: 4, ms: 40 })
        ok(await gone(), `${kind}: a fling over 600 px/s → it closes`)
      } else {
        await f.swipe({ x: grab.x, y: grab.y }, { x: grab.x, y: grab.y + box.height * 0.12 }, { steps: 10, ms: 900 })
        await wait(p, 1100)
        const tr = await panel.evaluate((e) => e.style.translate || '')
        ok(await panel.isVisible() && (tr === '' || tr === 'none'), `${kind}: short of 30%, slowly → it returns on its spring`, tr)
      }
      await ctx.close()
    }
  }
  {   // from the body at its start
    const { ctx, p } = await open(b, touchCtx(390, 844), '/leads')
    const f = await finger(ctx, p)
    await openMore(p, /Export all/); await tallBody(p); await wait(p, 300)
    const panel = dlgOf(p); const box = await panel.boundingBox()
    const body = await centre(panel.locator('[data-scroll-edges]').first())
    // scrolled into the body first: a pull down scrolls it back, the sheet stays
    await scrollBody(p, 300); await wait(p, 200)
    await f.swipe({ x: body.x, y: body.top + 40 }, { x: body.x, y: body.top + 120 }, { steps: 8, ms: 300 })
    await wait(p, 500)
    ok(await panel.isVisible(), 'dialog: a pull down in a body that is NOT at its start scrolls it — the sheet stays')
    await scrollBody(p, 0); await wait(p, 300)
    await f.swipe({ x: body.x, y: body.top + 40 }, { x: body.x, y: body.top + 40 + box.height * 0.5 }, { steps: 14, ms: 700 })
    await wait(p, 900)
    ok((await dlgOf(p).count()) === 0, 'dialog: a pull down from the body AT its start closes the sheet')
    await ctx.close()
  }

  console.log('3b · a Drawer shown as a sheet is modal; the page behind does not move')
  {
    const { ctx, p } = await open(b, touchCtx(390, 844), '/tasks')
    const f = await finger(ctx, p)
    await p.locator('[data-testid="task-card-name"]').first().tap(); await wait(p, 900)
    const d = await p.evaluate(() => { const a = document.querySelector('aside[role="dialog"]'); return { modal: a?.getAttribute('aria-modal'), lock: document.body.style.overflow, oc: a ? getComputedStyle(a.querySelector('[class*="body"]')).overscrollBehaviorY : null, y: window.scrollY } })
    ok(d.modal === 'true' && d.lock === 'hidden', 'the drawer sheet sets aria-modal and locks the page', d)
    ok(d.oc === 'contain', 'its body contains its scroll', d.oc)
    const sc = await centre(p.locator('aside[role="dialog"]'))
    await f.swipe({ x: 195, y: 90 }, { x: 195, y: 20 }, { steps: 6, ms: 200 })   // on the scrim above the sheet
    await f.swipe({ x: sc.x, y: sc.top + sc.h - 60 }, { x: sc.x, y: sc.top + 40 }, { steps: 8, ms: 250 })   // dragging up inside it
    await wait(p, 300)
    ok(await p.evaluate((y) => window.scrollY === y, d.y), 'the page behind does not scroll under a finger')
    const focusIn = await p.evaluate(() => document.querySelector('aside[role="dialog"]').contains(document.activeElement))
    ok(focusIn, 'focus is inside the drawer sheet')
    await ctx.close()
  }

  console.log('4 · Back closes the top layer')
  {
    const { ctx, p } = await open(b, touchCtx(390, 844), '/leads')   // CloseWatcher removed: the marker path
    const url0 = p.url()
    const len0 = await p.evaluate(() => history.length)
    await openMore(p, /Export all/)
    ok(await p.evaluate((n) => history.length === n + 1, len0), 'an open sheet pushes its marker (one history entry)')
    await p.goBack(); await wait(p, 700)
    ok((await dlgOf(p).count()) === 0 && p.url() === url0, 'Back closes the sheet and stays on the page', p.url())
    await openMore(p, /Export all/)
    await dlgOf(p).getByRole('button', { name: 'Close' }).first().click(); await wait(p, 900)
    await p.goBack(); await wait(p, 800)
    ok(p.url() !== url0, 'closing by the ✕ took its marker off again: one more Back leaves the page (it was not left behind)', p.url())
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, touchCtx(390, 844), '/leads', { keepWatcher: true })
    const has = await p.evaluate(() => typeof window.CloseWatcher === 'function')
    if (has) {
      await openMore(p, /Export all/)
      ok(await p.evaluate(() => window.__cw.made >= 1), 'where the browser has CloseWatcher, the sheet is one')
      await dlgOf(p).getByRole('button', { name: 'Close' }).first().click(); await wait(p, 700)
      ok(await p.evaluate(() => window.__cw.destroyed >= 1), 'closing destroys the watcher')
    } else console.log('  · no CloseWatcher in this browser — the marker path above is the one tested')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/leads')
    const len1 = await p.evaluate(() => history.length)
    await openMore(p, /Export all/)
    ok(await p.evaluate((n) => history.length === n, len1), 'a desk dialog pushes no marker')
    await ctx.close()
  }

  console.log('5 · the snackbar swipes away (1024 touch)')
  {
    const { ctx, p } = await open(b, touchCtx(1024, 768), '/leads')
    const f = await finger(ctx, p)
    const raise = async () => { await p.locator('button[aria-label^="Copy"]').first().tap({ force: true }); await wait(p, 500) }
    await raise()
    const bar = () => p.locator('[data-om-snackbar] > div').first()
    let r = await centre(bar())
    ok(!!r, 'a snackbar is on screen')
    if (r) {
      await f.swipe({ x: r.x, y: r.y }, { x: r.x + r.w * 0.2, y: r.y }, { steps: 6, ms: 300 }); await wait(p, 500)
      ok((await bar().count()) === 1, 'a short sideways swipe leaves it (it returns)')
      r = await centre(bar())
      await f.swipe({ x: r.x - r.w * 0.2, y: r.y }, { x: r.x + r.w * 0.6, y: r.y }, { steps: 8, ms: 250 }); await wait(p, 800)
      ok((await bar().count()) === 0, 'a swipe past 40% of its width dismisses it')
    }
    await ctx.close()
  }

  console.log('6 · touch feels native')
  {   // hover paints only under a mouse
    const mk = async (opts) => { const { ctx, p } = await open(b, opts, '/leads'); return { ctx, p } }
    const sel = 'button[class*="icon-button-module"]:not([data-variant="filled"]):not([data-variant="primary"])'
    let { ctx, p } = await mk(mouseCtx(1440, 900))
    const bg = async () => p.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor)
    const rest = await bg(); await p.locator(sel).first().hover(); await wait(p, 200)
    ok((await bg()) !== rest, 'a mouse: an icon button takes its hover tint', [rest, await bg()])
    await ctx.close()
    ;({ ctx, p } = await mk(touchCtx(1024, 768)))
    const n = await p.locator(sel).count()
    if (n) { const rest2 = await bg(); await p.locator(sel).first().hover({ force: true }); await wait(p, 200); ok((await bg()) === rest2, 'a finger: the same icon button takes no hover tint (no sticky hover)', [rest2, await bg()]) } else ok(true, 'no bare icon button on this page under touch — skipped')
    await ctx.close()
  }
  {   // a tab's count: a tap opens the tab; a long press says what the count counts and does not open it
    const { ctx, p } = await open(b, touchCtx(390, 844), '/projects')
    const ids = require('child_process').execFileSync('sqlite3', [DB, 'select id from projects limit 8'], { encoding: 'utf8' }).split('\n').filter(Boolean)
    let count = null
    for (const id of ids) {
      await p.goto(`${BASE}/projects/${id}`, { waitUntil: 'networkidle', timeout: 60000 }); await wait(p, 1200)
      if (await p.locator('[data-testid="tab-count"]').count()) { count = p.locator('[data-testid="tab-count"]').first(); break }
    }
    ok(!!count, 'a project with a counted tab is in the data (so the tap below is exercised)')
    if (count) {
      const href = await count.evaluate((e) => e.closest('a')?.getAttribute('href'))
      const here = p.url()
      const f = await finger(ctx, p)
      const c = await centre(count)
      await f.hold({ x: c.x, y: c.y }, 800, async () => ok(await p.locator('[role="tooltip"]').isVisible().catch(() => false), 'a long press on a tab\'s count says what it counts'))
      await wait(p, 600)
      ok(p.url() === here, 'the long press did not open the tab', [p.url(), here])
      await count.tap(); await wait(p, 1500)
      ok(href !== null && p.url().includes(href.split('?')[0]) && p.url() !== here, 'a tap on a tab\'s count opens the tab', [href, p.url(), here])
    }
    await ctx.close()
  }
  {   // the lift: a finger on the hold, a mouse on 4 px
    const { ctx, p } = await open(b, touchCtx(1024, 768), '/leads')
    await p.getByRole('button', { name: 'Kanban view' }).first().tap(); await wait(p, 1500)
    const card = p.locator('[data-kb-row][data-kb-id]').first()
    if (await card.count()) {
      const f = await finger(ctx, p)
      const c = (await freeSpot(card)) ?? (await centre(card))
      const lifted = () => p.evaluate(() => document.documentElement.classList.contains('om-row-dragging'))
      await f.swipe({ x: c.x, y: c.y }, { x: c.x + 5, y: c.y + 70 }, { steps: 6, ms: 150 }); await wait(p, 300)
      ok(!(await lifted()), 'a finger panning a card does not lift it (the board scrolls)')
      await p.evaluate(() => window.scrollTo(0, 0)); await wait(p, 300)   // the swipe may have scrolled the board: take the spot again
      const c2 = (await freeSpot(card)) ?? c
      // one hold, read twice: not yet lifted at 250 ms, lifted by 650 ms (a finger that lets go sooner is a tap, which opens the card)
      await f.send('touchStart', [{ x: c2.x, y: c2.y }])
      await wait(p, 250); const early = await lifted()
      await wait(p, 400); const late = await lifted()
      ok(!early, 'a finger held 250 ms has not lifted it yet')
      ok(late, 'a finger held still 500 ms lifts it')
      await f.send('touchEnd', [])
      await wait(p, 500)
      ok(!(await lifted()), 'letting go puts the page mark away')
    } else ok(true, 'no card on the board — skipped')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/leads')
    await p.getByRole('button', { name: 'Kanban view' }).first().click(); await wait(p, 1500)
    const card = p.locator('[data-kb-row][data-kb-id]').first()
    if (await card.count()) {
      const c = (await freeSpot(card)) ?? (await centre(card))
      await p.mouse.move(c.x, c.y); await p.mouse.down()
      await p.mouse.move(c.x + 2, c.y); const early = await p.evaluate(() => document.documentElement.classList.contains('om-row-dragging'))
      await p.mouse.move(c.x + 12, c.y + 6, { steps: 3 }); await wait(p, 100)
      const lifted = await p.evaluate(() => document.documentElement.classList.contains('om-row-dragging'))
      ok(!early && lifted, 'a mouse lifts a card after 4 px, as before', { early, lifted })
      await p.keyboard.press('Escape'); await p.mouse.up(); await wait(p, 600)
      ok(!(await p.evaluate(() => document.documentElement.classList.contains('om-row-dragging'))), 'Escape puts it back')
    } else ok(true, 'no card — skipped')
    await ctx.close()
  }

  console.log('7 · the keyboard and the bottom edge (390 touch)')
  {
    const { ctx, p } = await open(b, touchCtx(390, 844), '/leads')
    const kb = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--om-keyboard').trim())
    ok((await kb()) === '0px', '--om-keyboard rests at 0')
    await p.evaluate(() => {
      const vv = window.visualViewport
      Object.defineProperty(vv, 'height', { configurable: true, get: () => window.innerHeight - 300 })
      vv.dispatchEvent(new Event('resize'))
    })
    await wait(p, 300)
    ok((await kb()) === '300px', '--om-keyboard follows visualViewport (300 under the keys)', await kb())
    const inset = await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;height:var(--om-inset-bottom)'; document.body.appendChild(d); const h = d.getBoundingClientRect().height; d.remove(); return h })
    ok(inset >= 300, '--om-inset-bottom takes the keyboard in its max', inset)
    await openMore(p, /Export all/); await wait(p, 300)
    const lift = await p.evaluate(() => { const o = document.querySelector('[role="dialog"][aria-modal="true"]').parentElement; const r = document.querySelector('[role="dialog"][aria-modal="true"]').getBoundingClientRect(); return { pad: getComputedStyle(o).paddingBottom, bottom: r.bottom, vh: innerHeight } })
    ok(lift.pad === '300px' && lift.bottom <= lift.vh - 299, 'a dialog shown as a sheet rests on the keys', lift)
    await p.evaluate(() => { delete window.visualViewport.height; window.visualViewport.dispatchEvent(new Event('resize')) }); await wait(p, 300)
    ok((await kb()) === '0px', 'the keys go down → 0 again')
    await ctx.close()
  }

  console.log('8 · a phone held sideways is a phone (844 × 390)')
  {
    const { ctx, p } = await open(b, touchCtx(844, 390), '/company/profile')
    const field = p.locator('input[type="text"]').first()
    await field.click(); await p.keyboard.type('x'); await wait(p, 600)
    const r = await p.evaluate(() => ({ bar: !!document.querySelector('[data-testid="save-bar"]'), pair: [...document.querySelectorAll('[class*="deskPair"]')].map((e) => getComputedStyle(e).display) }))
    ok(r.bar && r.pair.every((d) => d === 'none'), 'sideways: the save bar takes Discard · Save (the header pair steps out)', r)
    await shot(p, 'sideways-save-bar-844')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, touchCtx(844, 390), '/leads')
    await openMore(p, /Export all/)
    const d = await p.evaluate(() => { const e = document.querySelector('[role="dialog"][aria-modal="true"]'); return { sheet: e?.hasAttribute('data-sheet'), w: e?.getBoundingClientRect().width } })
    ok(d.sheet !== true && d.w < 844, 'sideways: a Dialog keeps its centred card (not a sheet)', d)
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, touchCtx(844, 390), '/leads')
    await p.getByRole('button', { name: 'More options' }).first().tap(); await wait(p, 700)
    ok(await p.evaluate(() => !!document.querySelector('[role="menu"][aria-modal="true"], [aria-modal="true"][role="menu"]')), 'sideways: a menu opens as the sheet (useSheetLayout answers true)')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, touchCtx(1024, 768), '/company/profile')
    await p.locator('input[type="text"]').first().click(); await p.keyboard.type('x'); await wait(p, 500)
    ok(!(await p.evaluate(() => !!document.querySelector('[data-testid="save-bar"]'))), '1024 × 768 touch is not a phone: no save bar, the header pair stays')
    await ctx.close()
  }

  console.log('9 · z order: a dialog opened from a sheet sits above it (390 touch)')
  {
    const { ctx, p } = await open(b, touchCtx(390, 844), '/tasks')
    await p.locator('[data-testid="task-card-name"]').first().tap(); await wait(p, 900)
    const panel = p.locator('aside[role="dialog"]')
    await panel.getByRole('button', { name: 'More' }).first().tap(); await wait(p, 700)
    const del = p.getByRole('menuitem', { name: /Delete/ }).first()
    if (await del.count()) {
      await del.tap(); await wait(p, 900)
      const z = await p.evaluate(() => {
        const dlgs = [...document.querySelectorAll('[role="dialog"][aria-modal="true"], [role="alertdialog"]')]
        const last = dlgs[dlgs.length - 1]
        const ov = last?.parentElement
        const zi = (e) => Number(getComputedStyle(e).zIndex)
        const drawer = document.querySelector('aside[role="dialog"]')
        const top = document.elementFromPoint(195, innerHeight / 2)
        return { overlay: ov ? zi(ov) : null, drawer: drawer ? zi(drawer) : null, auto: ov?.hasAttribute('data-nested-auto'), topIn: !!(top && last?.contains(top)) }
      })
      ok(z.overlay >= 120 && z.overlay > z.drawer && z.topIn, 'the confirm opened from the drawer sheet takes the nested layer by itself', z)
      await shot(p, 'nested-confirm-390')
    } else console.log('  · no Delete in the panel menu — the layer order is asserted by the tokens in 1')
    await ctx.close()
  }

  console.log(errors.length ? `  page errors: ${errors.slice(0, 3).join(' | ')}` : '  no page errors')
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3))
  await b.close()
  console.log(`\nr19-a: ${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()

async function shot(p, name) { await p.screenshot({ path: path.join(dir, `r19-a-${name}.png`) }).catch(() => {}) }
