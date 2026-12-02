// The phone pass, lane A — the shell and the house pieces (REG-7200…7210, 2026-11-29). Vicky: "fix all the pages, components, layouts … purely from
// the mobile experience pov". The rules it asserts (≤767 unless said; the desk ≥1025 untouched), in both studios:
//   A1 · the phone's avatar is the member, not a red square: the dot is the house 8 dot at the avatar's corner, the avatar fills its frame
//   A2 · a tab strip that runs past its edge fades on the edge that has more (no word cut by the screen without a veil over it); the active tab is
//        in view; a strip whose tabs up to the active one fit starts at its start
//   A3 · a chip rail that runs past its edge masks the edge that has more on a phone; the picked chip is in view
//   A4 · a page's declared foot (`data-page-foot`): the Maison AI button rests 16 above it (`tuck` — out of sight), the page's end clears a pinned
//        one; a composer under the button's corner (a field's box) tucks it, declared or not
//   A6 · a header's labelled actions with their icons sit on the title's line as 36 squares (a record's / sub-page's header); a lead's Stage · Move
//        row (the mock) keeps its own line; `data-phone-fold` leaves the row; no header holds two rows of actions
//   A7 · the dock: names at 12, the active place a 52 × 32 pill; More is the house sheet (the grabber, the house head) with 56 rows
//   A9 · the website's footer ends clear of the phone's bottom bar
//   G  · 320: no page scrolls sideways; 844 × 390 and 768 under a finger keep the fades; 1440 with a mouse: nothing of the above draws (the veils
//        are display:none, no data-phone-* on a header, the button in the mock's corner)
// Usage: NODE_PATH=<repo>/node_modules node verify-ph-a.cjs <port> <scratch.db> [shotDir] — never local.db; it writes nothing (an element it adds
// to a page for the foot rule lives in that tab only).
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-ph-a.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = process.env.BASE || `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1300) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms)
  for (const t of ['Got it', 'Not now']) { const b = page.getByRole('button', { name: t, exact: true }); if (await b.count()) await b.first().click().catch(() => {}) } }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
const NARROW = { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }
const SIDEWAYS = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
const TABLET = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const DESK = { viewport: { width: 1440, height: 1024 } }
const sqlite = (q, db = DB) => require('child_process').execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${q.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim()
const leadIn = (db) => sqlite("select l.id from leads l where l.deleted_at is null and l.stage = 'Met' and l.direct = 0 order by l.created_at limit 1", db) || sqlite('select id from leads where deleted_at is null limit 1', db)
const LEAD = leadIn(DB)
const UH_LEAD = fs.existsSync(`${DB}.studios/urban-home.db`) ? leadIn(`${DB}.studios/urban-home.db`) : null
const STUDIOS = { demo: false, uh: true }

/* the strip's state: its scroll, its veils, and every tab that crosses an edge */
const stripState = (page, sel) => page.$eval(sel, (el) => {
  const r = el.getBoundingClientRect()
  const max = el.scrollWidth - el.clientWidth
  const veil = (cls) => { const v = Array.from(el.children).find((c) => (c.className || '').includes(cls)); if (!v) return null; const cs = getComputedStyle(v); const b = v.getBoundingClientRect(); return { display: cs.display, opacity: Number(cs.opacity), left: b.left - r.left, right: b.right - r.left } }
  const tabs = Array.from(el.querySelectorAll('[role="tab"]')).map((t) => { const b = t.getBoundingClientRect(); return { left: b.left - r.left, right: b.right - r.left, sel: t.getAttribute('aria-selected') === 'true', text: (t.textContent || '').trim().slice(0, 18) } })
  return { w: r.width, max, sl: el.scrollLeft, start: el.hasAttribute('data-more-start'), end: el.hasAttribute('data-more-end'), vs: veil('fadeStart'), ve: veil('fadeEnd'), tabs }
})

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const ctx = async (o = {}, uh = false) => {
    const c = await browser.newContext({ reducedMotion: 'reduce', ...o })
    if (uh) await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return { c, p }
  }
  try {
    for (const [studio, uh] of Object.entries(STUDIOS)) {
      await step(`A1 · ${studio}: the phone's avatar is the member — the dot the house 8 at its corner`, async () => {
        const { c, p } = await ctx(PHONE, uh)
        await go(p, '/leads')
        const a = await p.$eval('[data-testid="phone-avatar"]', (btn) => {
          const b = btn.getBoundingClientRect()
          const spans = Array.from(btn.children).filter((k) => k.tagName === 'SPAN')
          const av = spans.find((s) => s.hasAttribute('data-size'))
          const dots = spans.filter((s) => s.getAttribute('data-badge') === 'dot').map((s) => { const r = s.getBoundingClientRect(); return { w: r.width, h: r.height, top: r.top - b.top, right: b.right - r.right } })
          const ar = av ? av.getBoundingClientRect() : null
          return { box: [b.width, b.height], av: ar ? [ar.width, ar.height] : null, dots }
        })
        ok(a.av && a.av[0] >= 32 && a.av[1] >= 32, `the avatar fills its frame (${JSON.stringify(a.av)})`)
        ok(a.dots.every((d) => d.w <= 10 && d.h <= 10 && d.top <= 2 && d.right <= 2), `every dot is ≤ 10 at the top-right corner (${JSON.stringify(a.dots)})`)
        await shot(p, `a1-${studio}-390`, { clip: { x: 0, y: 0, width: 390, height: 70 } })
        await c.close()
      })

      await step(`A2 · ${studio}: a lead's tab strip fades on the edge that has more; the active tab is in view`, async () => {
        const { c, p } = await ctx(PHONE, uh)
        const lead = uh ? UH_LEAD : LEAD
        await go(p, `/leads/${lead}/contracts`)
        const sel = '[role="tablist"][data-kb-tabs]'
        if (!(await p.locator(sel).count())) { ok(false, 'a tab strip on the lead'); await c.close(); return }
        await p.waitForTimeout(400)
        let s = await stripState(p, sel)
        ok(s.max > 0, `the strip runs past its edge at 390 (${s.max})`)
        const act = s.tabs.find((t) => t.sel)
        ok(act && act.left >= 0 && act.right <= s.w + 0.5, `the active tab is whole in view (${act && `${Math.round(act.left)}–${Math.round(act.right)} of ${Math.round(s.w)}`})`)
        const cutStart = s.tabs.some((t) => t.left < -1 && t.right > 1), cutEnd = s.tabs.some((t) => t.left < s.w - 1 && t.right > s.w + 1)
        ok(!cutStart || (s.start && s.vs && s.vs.display !== 'none' && s.vs.opacity > 0.9 && s.vs.left <= 1), `a tab cut at the start sits under the start veil (${JSON.stringify({ cutStart, start: s.start, vs: s.vs })})`)
        ok(!cutEnd || (s.end && s.ve && s.ve.display !== 'none' && s.ve.opacity > 0.9 && s.ve.right >= s.w - 1), `a tab cut at the end sits under the end veil (${JSON.stringify({ cutEnd, end: s.end, ve: s.ve })})`)
        await shot(p, `a2-${studio}-lead-strip-390`, { clip: { x: 0, y: 0, width: 390, height: 260 } })
        /* scrolled to its end: the start fades, the end doesn't */
        await p.$eval(sel, (el) => { el.scrollLeft = el.scrollWidth }); await p.waitForTimeout(500)
        s = await stripState(p, sel)
        ok(s.start && !s.end && s.vs && s.vs.opacity > 0.9 && s.ve && s.ve.opacity < 0.1, `at its end: the start veil, no end veil (${JSON.stringify({ start: s.start, end: s.end, vs: s.vs && s.vs.opacity, ve: s.ve && s.ve.opacity })})`)
        /* the first tab: the strip starts at its start */
        const first = p.locator(`${sel} [role="tab"]`).first()
        const href = await first.getAttribute('href')
        if (href) { await go(p, href); s = await stripState(p, sel); ok(s.sl === 0 && !s.start, `on the first tab the strip starts at its start (scrollLeft ${s.sl})`) }
        await c.close()
      })
    }

    await step('A2 · Settings › Templates (a Company strip) and Finance at 390: the active tab whole, the veils where a tab is cut', async () => {
      const { c, p } = await ctx(PHONE)
      for (const url of ['/company/templates/terms', '/company/finance/money-out']) {
        await go(p, url)
        const sel = '[role="tablist"][data-kb-tabs]'
        if (!(await p.locator(sel).count())) { ok(false, `${url}: a tab strip`); continue }
        const s = await stripState(p, sel)
        const act = s.tabs.find((t) => t.sel)
        ok(act && act.left >= 0 && act.right <= s.w + 0.5, `${url}: the active tab whole (${act && act.text})`)
        const cutStart = s.tabs.some((t) => t.left < -1 && t.right > 1), cutEnd = s.tabs.some((t) => t.left < s.w - 1 && t.right > s.w + 1)
        ok((!cutStart || (s.vs && s.vs.opacity > 0.9)) && (!cutEnd || (s.ve && s.ve.opacity > 0.9)), `${url}: every cut tab under a veil (${JSON.stringify({ cutStart, cutEnd, vs: s.vs && s.vs.opacity, ve: s.ve && s.ve.opacity })})`)
        await shot(p, `a2-${url.replace(/\W+/g, '-')}-390`, { clip: { x: 0, y: 0, width: 390, height: 300 } })
      }
      await c.close()
    })

    await step('A3 · a chip rail (the Dashboard\'s Needs you, Finance › Costs) masks the edge that has more; the picked chip in view', async () => {
      const { c, p } = await ctx(PHONE)
      for (const url of ['/dashboard', '/company/finance/money-out']) {
        await go(p, url)
        const rails = await p.$$eval('[class*="chip-rail-module"][role="group"]', (els) => els.map((el) => {
          const r = el.getBoundingClientRect(); const cs = getComputedStyle(el)
          const mask = cs.maskImage || cs.webkitMaskImage || 'none'
          const picked = el.querySelector('[aria-checked="true"], [aria-selected="true"], [aria-pressed="true"], [aria-current="page"], [data-selected]')
          const pr = picked ? picked.getBoundingClientRect() : null
          return { over: el.scrollWidth - el.clientWidth, sl: el.scrollLeft, start: el.hasAttribute('data-more-start'), end: el.hasAttribute('data-more-end'), mask, h: r.height, pickedIn: pr ? pr.left >= r.left - 1 && pr.right <= r.right + 1 : null }
        }))
        const over = rails.filter((x) => x.over > 1 && x.h > 0)
        ok(over.length > 0, `${url}: a chip rail runs past its edge (${rails.length} rails)`)
        for (const x of over) ok((x.end || x.start) && x.mask !== 'none' && /gradient/.test(x.mask), `${url}: the rail masks its edge (${JSON.stringify({ start: x.start, end: x.end, mask: x.mask.slice(0, 40) })})`)
        for (const x of over) if (x.pickedIn !== null) ok(x.pickedIn, `${url}: the picked chip is in view`)
        await shot(p, `a3-${url.replace(/\W+/g, '-')}-390`)
      }
      await c.close()
    })

    await step('A4 · a declared foot: the Maison AI button rides 16 above it; `tuck` puts it away; a composer under its corner tucks it', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, '/leads')
      const fab = p.locator('[data-maison-fab]')
      const fabBox = async () => fab.evaluate((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { top: r.top, bottom: r.bottom, opacity: Number(cs.opacity), aside: el.getAttribute('data-aside'), events: cs.pointerEvents } })
      const before = await fabBox()
      await p.evaluate(() => { const f = document.createElement('div'); f.id = 'probe-foot'; f.setAttribute('data-page-foot', ''); f.style.cssText = 'position:fixed;left:0;right:0;bottom:70px;height:120px;background:#eee;z-index:84'; document.body.appendChild(f) })
      await p.waitForTimeout(1400)
      const footTop = await p.$eval('#probe-foot', (f) => f.getBoundingClientRect().top)
      let b = await fabBox()
      ok(b.bottom <= footTop - 12 && b.bottom >= footTop - 24, `the button rests 16 above the foot (button ${Math.round(b.bottom)}, foot ${Math.round(footTop)}, was ${Math.round(before.bottom)})`)
      const vars = await p.evaluate(() => ({ foot: getComputedStyle(document.documentElement).getPropertyValue('--page-foot').trim(), flag: document.body.getAttribute('data-om-page-foot'), pinned: document.body.hasAttribute('data-om-page-foot-pinned'), clear: getComputedStyle(document.body).getPropertyValue('--fab-clearance').trim() }))
      ok(vars.flag === 'ride' && vars.pinned && /px/.test(vars.foot), `the page knows its foot (${JSON.stringify(vars)})`)
      const snack = await p.evaluate(() => { const h = document.querySelector('[data-om-snackbar]'); return h ? Math.round(parseFloat(getComputedStyle(h).bottom)) : null })
      ok(snack !== null && snack >= 190 + 16 - 1, `the snackbar rests 16 above the foot (bottom ${snack})`)
      const clearPx = await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;height:var(--fab-clearance)'; document.body.appendChild(d); const h = d.getBoundingClientRect().height; d.remove(); return h })
      ok(clearPx >= 190 + 80 - 2, `the page's end clears the pinned foot and the button (${clearPx})`)
      await shot(p, 'a4-foot-ride-390')
      await p.evaluate(() => document.getElementById('probe-foot').setAttribute('data-page-foot', 'tuck'))
      await p.waitForTimeout(1200)
      b = await fabBox()
      ok(b.opacity < 0.1 && b.events === 'none', `\`tuck\`: the button out of sight and out of reach (${JSON.stringify(b)})`)
      await p.evaluate(() => document.getElementById('probe-foot').remove())
      await p.waitForTimeout(1200)
      b = await fabBox()
      /* (the sales demo 2026-12-01, a deliberate change) on the rebuilt demo's Leads list a card's ⋮ sits under the button's corner, so the button rests tucked there (the rule "tucks away when it would cover a quarter of a control") — "back on its floor" is back exactly as it was before the foot: the same place, the same state (visible when it was visible, tucked when it was tucked) */
      ok(Math.abs(b.bottom - before.bottom) < 2 && Math.abs(b.opacity - before.opacity) < 0.05 && b.aside === before.aside && (before.opacity < 0.1 ? b.events === 'none' : b.opacity > 0.9), `the foot gone, the button back on its floor (${Math.round(b.bottom)} vs ${Math.round(before.bottom)}, ${before.aside ?? 'free'} → ${b.aside ?? 'free'})`)
      /* an undeclared composer under its resting corner: a field's row */
      const rest = before
      await p.evaluate((top) => { const f = document.createElement('div'); f.id = 'probe-composer'; f.style.cssText = `position:fixed;left:0;right:0;top:${top - 20}px;height:96px;background:#fff;z-index:10`; f.innerHTML = '<textarea style="width:60%;height:40px;font-size:16px"></textarea>'; document.body.appendChild(f) }, rest.top)
      await p.waitForTimeout(1800)
      b = await fabBox()
      ok(b.aside === 'tuck' && b.opacity < 0.1, `a composer under its corner tucks it (${JSON.stringify(b)})`)
      await c.close()
    })

    await step('A6 · headers: icon actions on the title\'s line; a lead\'s Stage · Move keeps its own line; no header with two rows of actions', async () => {
      const { c, p } = await ctx(PHONE)
      const head = () => p.evaluate(() => {
        const h = Array.from(document.querySelectorAll('header')).find((x) => x.querySelector('h1') && x.getBoundingClientRect().height > 0)
        if (!h) return null
        const t = h.querySelector('h1').getBoundingClientRect()
        const acts = Array.from(h.querySelectorAll('button, a[href]')).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[role="dialog"]') })
        const rows = new Set(acts.filter((e) => !(e.getAttribute('aria-label') || '').startsWith('Back')).map((e) => Math.round((e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2) / 12)))
        return { h: h.getBoundingClientRect().height, titleMid: t.top + t.height / 2, titleBottom: t.bottom, rows: rows.size, inline: h.hasAttribute('data-phone-inline'), icons: h.hasAttribute('data-phone-icons'),
          acts: acts.map((e) => { const r = e.getBoundingClientRect(); return { name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24), w: Math.round(r.width), mid: r.top + r.height / 2 } }) }
      })
      for (const url of ['/company/members', '/company/questionnaire']) {
        await go(p, url)
        const H = await head()
        const prim = H && H.acts.filter((a) => !/^Back/.test(a.name))
        ok(H && H.inline && H.icons, `${url}: the action on the title's line as its icon (${JSON.stringify(H && { inline: H.inline, icons: H.icons })})`)
        ok(H && prim.every((a) => a.w <= 44 && Math.abs(a.mid - H.titleMid) <= 14), `${url}: 36 squares beside the title (${JSON.stringify(prim)})`)
        await shot(p, `a6-${url.replace(/\W+/g, '-')}-390`, { clip: { x: 0, y: 0, width: 390, height: 140 } })
      }
      await go(p, `/leads/${LEAD}`)
      const L = await head()
      const move = L && L.acts.find((a) => /^Move|^Convert|^Mark/.test(a.name))
      ok(L && !L.inline && (!move || move.mid > L.titleBottom), `a lead's header keeps the mock's second row (${JSON.stringify(L && { inline: L.inline, move })})`)
      await c.close()
      /* 320: no header holds more than two lines of controls (title line + one row) */
      const n = await ctx(NARROW)
      for (const url of ['/leads', '/tasks', '/projects', '/company/finance/money-out', '/company/members', '/qanvast-ops/reviews', `/leads/${LEAD}`]) {
        await go(n.p, url)
        const pp = n.p
        const H = await pp.evaluate(() => {
          const h = Array.from(document.querySelectorAll('header')).find((x) => x.querySelector('h1') && x.getBoundingClientRect().height > 0)
          if (!h) return null
          const acts = Array.from(h.querySelectorAll('button, a[href]')).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
          return new Set(acts.map((e) => Math.round((e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2) / 16))).size
        })
        ok(H !== null && H <= 2, `320 ${url}: the header's controls on at most two lines (${H})`)
      }
      await n.c.close()
    })

    /* (the phone pass landing 2026-11-29) a header whose only action is a pill with its words inside spans (a project's Stage) keeps it off the
       title's line: read as an icon it pulled the row up and squeezed the name to a letter a line at 320 */
    await step('A6 · a project\'s header on a phone: the name owns its line, the Stage pill under it — 390 and 320, both studios', async () => {
      for (const [studio, uh] of Object.entries(STUDIOS)) for (const [tag, size] of [['390', PHONE], ['320', NARROW]]) {
        const { c, p } = await ctx(size, uh)
        const pid = sqlite("select id from projects where deleted_at is null order by created_at limit 1", uh ? `${DB}.studios/urban-home.db` : DB)
        await go(p, `/projects/${pid}`)
        const r = await p.evaluate(() => {
          const h = Array.from(document.querySelectorAll('header')).find((x) => x.querySelector('h1') && x.getBoundingClientRect().height > 0)
          if (!h) return null
          const t = h.querySelector('h1').getBoundingClientRect()
          const pill = Array.from(h.querySelectorAll('button')).find((b) => /^Stage/.test((b.textContent || '').trim()))
          const pr = pill ? pill.getBoundingClientRect() : null
          return { inline: h.hasAttribute('data-phone-inline'), tw: Math.round(t.width), tBottom: Math.round(t.bottom), pTop: pr ? Math.round(pr.top) : null }
        })
        ok(r && !r.inline && r.pTop !== null && r.pTop >= r.tBottom - 1 && r.tw >= 150, `${studio} ${tag}: the name owns its line (${JSON.stringify(r)})`)
        await c.close()
      }
    })

    await step('A7 · the dock and More: names at 12, the active place a 52 × 32 pill, More the house sheet with 56 rows', async () => {
      for (const [studio, uh] of Object.entries(STUDIOS)) {
        const { c, p } = await ctx(PHONE, uh)
        await go(p, '/leads')
        const d = await p.$$eval('nav[aria-label="Primary"] > a, nav[aria-label="Primary"] > button', (els) => els.map((e) => {
          const label = Array.from(e.querySelectorAll('span')).find((s) => (s.className || '').includes('dockLabel'))
          const icon = Array.from(e.querySelectorAll('span')).find((s) => (s.className || '').includes('dockIcon'))
          const ib = icon ? icon.getBoundingClientRect() : null
          return { name: label ? label.textContent : '', size: label ? parseFloat(getComputedStyle(label).fontSize) : 0, active: e.hasAttribute('data-active'), pill: ib ? [Math.round(ib.width), Math.round(ib.height)] : null, h: e.getBoundingClientRect().height }
        }))
        ok(d.length >= 4 && d.every((x) => x.size >= 12), `${studio}: every dock name at 12 or more (${d.map((x) => `${x.name} ${x.size}`).join(', ')})`)
        const on = d.find((x) => x.active)
        ok(on && on.pill && on.pill[0] === 52 && on.pill[1] === 32, `${studio}: the active place wears a 52 × 32 pill (${JSON.stringify(on)})`)
        ok(d.every((x) => x.h <= 50.5), `${studio}: the dock's items keep the drawn 50 (${d.map((x) => x.h).join(',')})`)
        await shot(p, `a7-${studio}-dock-390`, { clip: { x: 0, y: 764, width: 390, height: 80 } })
        await p.locator('nav[aria-label="Primary"] button[aria-haspopup="dialog"]').click(); await p.waitForTimeout(700)
        const m = await p.evaluate(() => {
          const dlg = document.querySelector('[role="dialog"][aria-label="More"]')
          if (!dlg) return null
          const grab = Array.from(dlg.querySelectorAll('span')).some((s) => (s.className || '').includes('grabber'))
          const rows = Array.from(dlg.querySelectorAll('a, button')).filter((e) => (e.className || '').includes('sheetItem')).map((e) => Math.round(e.getBoundingClientRect().height))
          const title = dlg.querySelector('h2, [class*="title"]')
          return { grab, rows, title: title ? title.textContent : null }
        })
        ok(m && m.grab, `${studio}: More has the grabber (${JSON.stringify(m)})`)
        ok(m && m.rows.length > 0 && m.rows.every((h) => h >= 56), `${studio}: More's rows stand 56 (${m && m.rows.join(',')})`)
        await shot(p, `a7-${studio}-more-390`)
        await p.keyboard.press('Escape'); await p.waitForTimeout(400)
        ok(!(await p.locator('[role="dialog"][aria-label="More"]').count()), `${studio}: Esc closes More`)
        await c.close()
      }
    })

    /* (REG-7211 · 7212) the house date pickers and fields on a phone */
    const pickerState = (page) => page.evaluate(() => {
      const pan = document.getElementById('om-date-picker'); if (!pan) return null
      const dlg = pan.parentElement ? pan.parentElement.closest('[role="dialog"]') : null; const box = (dlg || pan).getBoundingClientRect()   // the desk card is itself a dialog; a sheet holds the panel
      const days = [...pan.querySelectorAll('[data-days] button')].map((d) => d.getBoundingClientRect())
      const last = days[days.length - 1]
      const head = [...pan.querySelectorAll('button')].filter((x) => !x.closest('[data-days]') && x.getBoundingClientRect().width > 0).map((x) => { const r = x.getBoundingClientRect(); return { n: (x.getAttribute('aria-label') || x.textContent || '').trim().slice(0, 16), w: Math.round(r.width), h: Math.round(r.height) } })
      const foot = dlg ? dlg.querySelector('[data-surface-foot]') : null
      const time = (dlg || pan).querySelector('[role="group"][aria-label="Time"]')
      const tb = time ? [...time.querySelectorAll('button')].map((x) => ({ n: (x.getAttribute('aria-label') || x.textContent || '').trim(), h: Math.round(x.getBoundingClientRect().height), filled: x.getAttribute('data-appearance') === 'filled', bottom: Math.round(x.getBoundingClientRect().bottom) })) : []
      const body = dlg ? dlg.querySelector('[class*="sheet-module"][class*="body"]') : null
      return { sheet: !!dlg, w: Math.round(box.width), bottom: Math.round(box.bottom), vh: innerHeight, vw: document.documentElement.clientWidth, minDay: days.length ? Math.min(...days.map((d) => Math.min(d.width, d.height))) : 0,
        daysIn: days.every((d) => d.left >= -0.5 && d.right <= document.documentElement.clientWidth + 0.5), lastBottom: last ? Math.round(last.bottom) : 0, head, timeInFoot: !!(foot && time && foot.contains(time)), tb, scrolls: body ? body.scrollHeight > body.clientHeight + 1 : false }
    })
    const openFrom = async (page) => {
      await go(page, '/tasks')
      await page.locator('[data-kb="filters"]').first().click(); await page.waitForTimeout(700)
      await page.locator('[role="dialog"]').getByText('Date', { exact: true }).first().click(); await page.waitForTimeout(500)
      await page.locator('[role="dialog"] [data-kind="trigger"] button').first().click(); await page.waitForTimeout(800)
    }
    await step('A8 · the house date picker on a phone: a bottom sheet, 44 days (at 320 too), a 44 head; sideways a sheet with its grid whole', async () => {
      for (const [name, o] of [['390', PHONE], ['320', NARROW], ['844x390', SIDEWAYS]]) {
        const { c, p } = await ctx(o)
        await openFrom(p)
        const s = await pickerState(p)
        ok(s && s.sheet, `${name}: the picker is a bottom sheet (${JSON.stringify(s && { sheet: s.sheet, w: s.w })})`)
        ok(s && s.minDay >= 44, `${name}: every day is a 44 target (${s && s.minDay})`)
        ok(s && s.daysIn, `${name}: the whole week fits the screen`)
        ok(s && s.head.every((h) => h.h >= 44 && (h.w >= 44 || h.n === 'Close')), `${name}: the month switch, Today and the pager stand 44 (${JSON.stringify(s && s.head.filter((h) => h.h < 44 || h.w < 44))})`)
        ok(s && s.bottom >= s.vh - 1 && s.lastBottom <= s.vh && !s.scrolls, `${name}: the sheet stands on the screen's foot with its last row in sight, no scroll (${JSON.stringify(s && { bottom: s.bottom, vh: s.vh, last: s.lastBottom, scrolls: s.scrolls })})`)
        await shot(p, `a8-date-picker-${name}`)
        const w = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        ok(w <= 0, `${name}: nothing runs off the side with the picker open (${w})`)
        await c.close()
      }
    })
    await step('A8 · the date-and-time picker: the time row is the sheet\'s foot (48 selects, Done filled and 48); sideways it stands beside the grid', async () => {
      const { c, p } = await ctx(PHONE)
      await go(p, `/leads/${LEAD}/notes`)
      await p.locator('[data-kb="create"]').first().click(); await p.waitForTimeout(700)
      await p.getByRole('menuitem', { name: /contact log/i }).first().click(); await p.waitForTimeout(900)
      await p.getByRole('button', { name: /^Change/ }).first().click(); await p.waitForTimeout(900)
      let s = await pickerState(p)
      ok(s && s.sheet && s.timeInFoot, `390: the time row is the sheet's foot (${JSON.stringify(s && { sheet: s.sheet, foot: s.timeInFoot })})`)
      ok(s && s.tb.length === 4 && s.tb.every((b) => b.h >= 48) && s.tb.some((b) => b.n === 'Done' && b.filled), `390: hh · mm · AM/PM and Done stand 48, Done filled (${JSON.stringify(s && s.tb)})`)
      ok(s && s.minDay >= 44, `390: 44 days above it (${s && s.minDay})`)
      await shot(p, 'a8-date-time-390')
      /* (REG-7802, bug fix — 2026-12-01) a press in the foot's time row is a press inside the picker: each of its three selects opens its options with
         the picker still open, and a pick sets the time (it had closed the sheet before the options opened, so no time could be set). The selects are
         the row's first three buttons; the options are the house option menu's (`[data-om-menu]`). Nothing is saved: the log is an unsaved draft.
         A past day is picked first, so no pick of an hour can run past "now" (the field holds a log's time to now). */
      const timeSel = (i) => p.locator('[role="group"][aria-label="Time"] button').nth(i)
      const selWord = (i) => timeSel(i).evaluate((b) => (b.childNodes[0] && b.childNodes[0].textContent || '').trim())   // its value, before the chevron's glyph
      await p.locator('#om-date-picker [data-days] button:not([disabled]):not([aria-current])').first().tap(); await p.waitForTimeout(400)
      for (const i of [0, 1, 2]) {
        const was = await selWord(i)
        await timeSel(i).tap(); await p.waitForTimeout(600)
        const opts = p.locator('[data-om-menu] [role="option"]')
        const n = await opts.count(), still = await p.locator('#om-date-picker').count()
        ok(still === 1 && n > 0, `390: a press on the time row's select ${i + 1} keeps the picker open and opens its options (${JSON.stringify({ open: still, options: n })})`)
        if (!n) continue
        const texts = (await opts.allTextContents()).map((t) => t.trim())
        const k = Math.max(0, texts.findIndex((t) => t !== was))
        await opts.nth(k).tap(); await p.waitForTimeout(500)
        const now = await selWord(i)
        ok(await p.locator('#om-date-picker').count() === 1 && now === texts[k], `390: …a pick sets it and the picker stays open (${JSON.stringify({ was, picked: texts[k], now })})`)
      }
      await c.close()
      const sw = await ctx(SIDEWAYS)
      await go(sw.p, `/leads/${LEAD}/notes`)
      await sw.p.locator('[data-kb="create"]').first().click(); await sw.p.waitForTimeout(700)
      const item = sw.p.getByRole('menuitem', { name: /contact log/i }).first()
      if (await item.count()) { await item.click(); await sw.p.waitForTimeout(900) }
      const trig = sw.p.locator('[data-kind="trigger"] button').first()
      if (await trig.count()) { await trig.click(); await sw.p.waitForTimeout(900) } else { const ch = sw.p.getByRole('button', { name: /^Change/ }).first(); if (await ch.count()) { await ch.click(); await sw.p.waitForTimeout(900) } }
      s = await pickerState(sw.p)
      ok(s && s.sheet && s.minDay >= 44 && s.tb.length === 4 && s.tb.every((b) => b.h >= 48 && b.bottom <= s.vh) && s.lastBottom <= s.vh && !s.scrolls, `844 × 390: a sheet, 44 days, the time row and Done in sight, no scroll (${JSON.stringify(s && { sheet: s.sheet, day: s.minDay, tb: s.tb, last: s.lastBottom, vh: s.vh, scrolls: s.scrolls })})`)
      await shot(sw.p, 'a8-date-time-844x390')
      await sw.c.close()
    })
    await step('A8 · a phone\'s fields type at 16; an error reads at 14 under a red box; nothing is saved', async () => {
      for (const [name, o] of [['390', PHONE], ['320', NARROW]]) {
        const { c, p } = await ctx(o)
        const before = sqlite('select count(*) from leads')
        await go(p, '/leads')
        await p.getByRole('button', { name: 'New lead' }).first().click(); await p.waitForTimeout(600)
        await p.getByRole('menuitem', { name: /Type in a lead/ }).first().click(); await p.waitForTimeout(900)
        await p.locator('[role="dialog"] [data-surface-foot] button').last().click({ force: true }); await p.waitForTimeout(800)
        const r = await p.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].pop(); const errs = [...d.querySelectorAll('[data-error]')]; const inputs = [...d.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]):not([type="file"]), textarea')].filter((i) => i.getBoundingClientRect().width > 0).map((i) => parseFloat(getComputedStyle(i).fontSize)); const msgs = errs.map((f) => f.querySelector('[class*="support"]')).filter(Boolean).map((m) => parseFloat(getComputedStyle(m).fontSize)); const boxes = errs.map((f) => Math.round(f.querySelector('[class*="box"]').getBoundingClientRect().height)); return { errs: errs.length, inputs, msgs, boxes } })
        ok(r.inputs.length > 0 && r.inputs.every((f) => f >= 16), `${name}: the lead form's fields type at 16 (${r.inputs.join(',')})`)
        ok(r.errs > 0 && r.msgs.every((f) => f >= 14) && r.boxes.every((h) => h === 48), `${name}: a blank submit shows its errors at 14 under 48 boxes (${JSON.stringify(r)})`)
        await shot(p, `a8-field-errors-${name}`)
        /* the house field everywhere else (Settings › Profile typed at 14 under emulation and on Android — REG-306 guarded iOS alone) */
        await go(p, '/company/profile')
        const prof = await p.evaluate(() => [...document.querySelectorAll('[class*="text-field-module"] input, [class*="text-field-module"] textarea')].filter((i) => i.getBoundingClientRect().width > 0).map((i) => parseFloat(getComputedStyle(i).fontSize)))
        ok(prof.length > 0 && prof.every((f) => f >= 16), `${name}: Settings › Profile's house fields type at 16 (${[...new Set(prof)].join(',')})`)
        await c.close()
        ok(sqlite('select count(*) from leads') === before, `${name}: nothing was saved`)
      }
    })

    await step('A9 · the website: its footer ends clear of the phone\'s bottom bar', async () => {
      for (const o of [PHONE, NARROW]) {
        const { c, p } = await ctx(o)
        await go(p, '/site')
        await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(1200)
        const r = await p.evaluate(() => {
          const bar = document.querySelector('[data-testid="site-phone-bar"]')
          const foot = document.querySelector('[data-testid="site-footer"]')
          if (!bar || !foot) return null
          const hidden = bar.hasAttribute('data-hidden')
          const barTop = bar.getBoundingClientRect().top - 20   // the raised Demo stands 20 above the bar
          const last = Array.from(foot.querySelectorAll('a, button, img, svg, p, span')).filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 }).reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), 0)
          return { hidden, barTop: Math.round(barTop), last: Math.round(last) }
        })
        ok(r && (r.hidden || r.last <= r.barTop + 1), `${o.viewport.width}: the footer's last line clears the bar (${JSON.stringify(r)})`)
        await shot(p, `a9-site-end-${o.viewport.width}`)
        await c.close()
      }
    })

    await step('G · 320: no page scrolls sideways; 844 × 390 and 768 under a finger keep the strip\'s veils', async () => {
      const n = await ctx(NARROW)
      for (const url of ['/dashboard', '/leads', `/leads/${LEAD}`, `/leads/${LEAD}/notes`, '/tasks', '/projects', '/company/members', '/company/finance/money-out', '/company/templates/terms', '/settings', '/site', '/site/pricing', '/site/try', '/sign-in']) {
        await go(n.p, url, 900)
        const w = await n.p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        ok(w <= 0, `320 ${url}: no sideways scroll (${w})`)
      }
      await n.c.close()
      for (const [name, o] of [['844x390', SIDEWAYS], ['768t', TABLET]]) {
        const { c, p } = await ctx(o)
        await go(p, `/leads/${LEAD}/contracts`)
        const sel = '[role="tablist"][data-kb-tabs]'
        if (await p.locator(sel).count()) {
          const s = await stripState(p, sel)
          const cutEnd = s.tabs.some((t) => t.left < s.w - 1 && t.right > s.w + 1), cutStart = s.tabs.some((t) => t.left < -1 && t.right > 1)
          ok((!cutEnd || (s.ve && s.ve.opacity > 0.9)) && (!cutStart || (s.vs && s.vs.opacity > 0.9)), `${name}: every cut tab under a veil (${JSON.stringify({ max: s.max, cutStart, cutEnd })})`)
        }
        await shot(p, `g-${name}-lead`)
        await c.close()
      }
    })

    await step('G · 1440 with a mouse: none of it draws — no veil, no phone flags on a header, the dock hidden, the button in the mock\'s corner', async () => {
      const { c, p } = await ctx(DESK)
      await go(p, `/leads/${LEAD}/contracts`)
      const r = await p.evaluate(() => {
        const strip = document.querySelector('[role="tablist"][data-kb-tabs]')
        const veils = strip ? Array.from(strip.children).filter((k) => /fade(Start|End)/.test(k.className || '')).map((v) => getComputedStyle(v).display) : []
        const heads = Array.from(document.querySelectorAll('header')).filter((h) => ['data-phone-icons', 'data-phone-inline', 'data-phone-actions'].some((a) => h.hasAttribute(a))).length
        const fab = document.querySelector('[data-maison-fab]'); const fr = fab ? fab.getBoundingClientRect() : null
        const dock = document.querySelector('nav[aria-label="Primary"]')
        return { veils, heads, fab: fr ? [Math.round(window.innerWidth - fr.right), Math.round(window.innerHeight - fr.bottom)] : null, dock: dock ? getComputedStyle(dock).display : 'none', foot: document.body.getAttribute('data-om-page-foot') }
      })
      ok(r.veils.length === 2 && r.veils.every((d) => d === 'none'), `the strip's veils are display:none (${r.veils})`)
      ok(r.heads === 0, `no header carries a phone flag (${r.heads})`)
      ok(r.fab && r.fab[0] === 24 && r.fab[1] === 24, `the Maison AI button 24 · 24 from the corner (${JSON.stringify(r.fab)})`)
      ok(r.dock === 'none' && !r.foot, `no dock, no page-foot flag (${r.dock} ${r.foot})`)
      await p.evaluate(() => { const f = document.createElement('div'); f.setAttribute('data-page-foot', ''); f.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:120px'; document.body.appendChild(f) })
      await p.waitForTimeout(1300)
      const f2 = await p.evaluate(() => { const fab = document.querySelector('[data-maison-fab]').getBoundingClientRect(); return { b: Math.round(window.innerHeight - fab.bottom), flag: document.body.getAttribute('data-om-page-foot') } })
      ok(f2.b === 24 && !f2.flag, `a declared foot changes nothing at a desk (${JSON.stringify(f2)})`)
      /* the desk's date picker: the anchored 256 card, 32 days, as before */
      await go(p, '/tasks')
      await p.locator('[data-kb="filters"]').first().click(); await p.waitForTimeout(700)
      await p.locator('[role="dialog"]').getByText('Date', { exact: true }).first().click(); await p.waitForTimeout(500)
      await p.locator('[role="dialog"] [data-kind="trigger"] button').first().click(); await p.waitForTimeout(800)
      const d = await pickerState(p)
      ok(d && !d.sheet && d.w === 256 && d.minDay === 32, `the desk's picker is the anchored 256 card with 32 days (${JSON.stringify(d && { sheet: d.sheet, w: d.w, day: d.minDay })})`)
      await c.close()
    })

    ok(errs.length === 0, `no page error (${errs.slice(0, 3).join(' · ')})`)
  } finally {
    await browser.close()
  }
  console.log(`\nverify-ph-a: ${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
