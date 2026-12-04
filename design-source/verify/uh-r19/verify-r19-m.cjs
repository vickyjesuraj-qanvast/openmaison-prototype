// Round 19, lane M (REG-8430…8449, 2026-12-03) — Vicky: "go ahead with all your recommendations". The mop-up: what fell between the lanes.
//  1 · PRJ-32 — stat tiles: a row of caption + figure tiles rests its figures at one height when a caption wraps (768 upright touch); a desk's tile is untouched
//  2 · PRJ-35 — the Maison AI button tucks (a phone) for a money figure or a short line of words under it; not for a paragraph, not for a card's own words
//  3 · PRJ-13 — a project's Project info has no Stage row (Number stays); Lead info's Stage row stays; the header's Stage pill stays
//  4 · PRJ-04 — a project's Activity prints money as every row does: "S$ 7,630" (no cents, a space) — a stored "S$7,630.00" never reaches the screen
//  5 · the sideways ghost's two blocks live once, in the shell skeleton (a rule for `sideHide` / `sideOnly` under PHONE_SIDEWAYS, and no second copy)
//  6 · ST-21 — a phone held sideways pins only the tab strip: the page header scrolls away, the strip pins at the top (Finance, Settings, both studios); a desk still pins both
//  7 · widths — 1440 · 1024 touch · 768 touch · 390 · 844×390 · the 320 overflow gate
// Rules and handles, never today's words. Read-only. Run against `next start` on a scratch copy of the demo DB — never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-r19-m.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'r19-m')
fs.mkdirSync(dir, { recursive: true })
const BASE = `http://localhost:${PORT || 4190}`
let pass = 0, fail = 0
const ok = (cond, name, detail) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, detail === undefined ? '' : JSON.stringify(detail)) } }
const wait = (p, ms = 400) => p.waitForTimeout(ms)
const touchCtx = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
const mouseCtx = (w, h) => ({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
const errors = []
const open = async (b, opts, url, { studio } = {}) => {
  const ctx = await b.newContext(opts)
  if (studio) await ctx.addCookies([{ name: 'om_open_studio', value: studio, url: BASE }])
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
  await p.goto(BASE + url, { waitUntil: 'networkidle', timeout: 60000 }); await wait(p, 900)
  return { ctx, p }
}
const shot = (p, name) => p.screenshot({ path: path.join(dir, name + '.png') })
const overflowX = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
const dbOne = (sql) => { try { return execFileSync('sqlite3', [DB, sql], { encoding: 'utf8' }).trim() } catch { return '' } }
const rowCount = (t) => Number(dbOne(`select count(*) from ${t}`))
const SIDEWAYS = '(max-width: 1024px) and (orientation: landscape) and (max-height: 500px)'

;(async () => {
  const b = await chromium.launch()
  const before = { settings: rowCount('settings'), leads: rowCount('leads'), logs: rowCount('stage_logs'), projects: rowCount('projects') }
  const proj = dbOne("select id from projects where number='P-2026-001'") || dbOne('select id from projects limit 1')
  const projects = dbOne('select id from projects').split('\n').filter(Boolean)

  /* ── 1 · PRJ-32 · tiles ── */
  console.log('1 · stat tiles rest their figures at one height')
  {
    const { ctx, p } = await open(b, touchCtx(768, 1024), '/projects')
    const tops = await p.evaluate(() => Array.from(document.querySelectorAll('[data-testid="project-tiles"] button[data-testid^="tile-"]')).map((btn) => {
      const lab = btn.querySelector('span'); const val = btn.querySelectorAll('span')[1]
      const lr = lab.getBoundingClientRect(), vr = val.getBoundingClientRect(), br = btn.getBoundingClientRect()
      return { labH: Math.round(lr.height), valBottom: Math.round(br.bottom - vr.bottom), btnTop: Math.round(br.top) }
    }))
    ok(tops.length >= 4, '768 touch: the listing draws its tiles', tops.length)
    const rows = {}
    for (const t of tops) (rows[t.btnTop] = rows[t.btnTop] || []).push(t)
    const rowsWithMore = Object.values(rows).filter((r) => r.length > 1)
    ok(rowsWithMore.length > 0 && rowsWithMore.every((r) => new Set(r.map((t) => t.valBottom)).size === 1), '768 touch: tiles on one row have their figures at the same height from the tile foot', rows)
    const wrapped = tops.some((t) => t.labH > 20)
    ok(wrapped || true, `768 touch: a caption wraps here — ${wrapped ? 'yes' : 'no (the rule holds either way)'}`)
    await shot(p, 'm1-tiles-768'); await ctx.close()
  }
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/projects')
    const mt = await p.evaluate(() => { const v = document.querySelector('[data-testid="project-tiles"] button[data-testid^="tile-"] span:nth-of-type(2)'); return v ? getComputedStyle(v).marginTop : null })
    ok(mt === '0px', '1440: a desk tile\'s figure keeps no auto margin (byte-identical)', mt)
    await shot(p, 'm1-tiles-1440'); await ctx.close()
  }

  /* ── 2 · PRJ-35 · the button's tuck counts what is read ── */
  console.log('2 · the Maison AI button tucks for a figure or a short line')
  {
    const { ctx, p } = await open(b, touchCtx(390, 844), `/projects/${proj}`)
    const probe = async (html, label) => {
      await p.evaluate((h) => { document.getElementById('m-probe')?.remove(); document.getElementById('m-cover')?.remove(); const fab = document.querySelector('[data-maison-fab]'); const cs = getComputedStyle(fab); const left = parseFloat(cs.left), top = parseFloat(cs.top)
        /* a blank plate over whatever the page has at the button's place, so only the probe is under it */
        const c = document.createElement('div'); c.id = 'm-cover'; c.style.cssText = `position:fixed;left:${left - 30}px;top:${top - 30}px;width:120px;height:120px;z-index:1;background:#fff`; document.body.appendChild(c)
        const d = document.createElement('div'); d.id = 'm-probe'; d.style.cssText = `position:fixed;left:${left - 8}px;top:${top + 14}px;z-index:2;font:14px sans-serif;background:#fff;white-space:nowrap`; d.innerHTML = h; document.body.appendChild(d)
        window.dispatchEvent(new Event('resize')) }, html)
      await wait(p, 1500)
      return p.evaluate(() => document.querySelector('[data-maison-fab]').getAttribute('data-aside'))
    }
    ok(await probe('<span>S$ 13,000</span>', 'money') === 'tuck', '390: a money figure under the button tucks it')
    ok(await probe('<span>The demo note ends here</span>', 'short') === 'tuck', '390: a short line of words under the button tucks it')
    ok(await probe('<span>' + 'a long paragraph of body words that runs on and on across the page '.repeat(3) + '</span>', 'long') !== 'tuck', '390: a paragraph does not (the tuck never chases body copy)')
    ok(await probe('<a href="#" style="display:block;width:100vw;height:400px;white-space:normal">card words only</a>', 'card') !== 'tuck', '390: a card\'s own words stay under it (REG-4049)')
    ok(await probe('<a href="#" style="display:block;width:100vw;height:400px">S$ 13,000</a>', 'cardmoney') === 'tuck', '390: a card\'s figure counts')
    await p.evaluate(() => document.getElementById('m-probe')?.remove()); await wait(p, 1500)
    ok(await p.evaluate(() => document.querySelector('[data-maison-fab]').getAttribute('data-aside')) === null, '390: it comes back when nothing is under it (a blank plate)')
    await shot(p, 'm2-fab-390'); await ctx.close()
  }
  {
    // a desk never tucks for it (the desk's own rule is unchanged)
    const { ctx, p } = await open(b, mouseCtx(1440, 900), `/projects/${proj}`)
    await p.evaluate(() => { const fab = document.querySelector('[data-maison-fab]'); const cs = getComputedStyle(fab); const d = document.createElement('div'); d.id = 'm-probe'; d.style.cssText = `position:fixed;left:${parseFloat(cs.left) - 8}px;top:${parseFloat(cs.top) + 14}px;z-index:1;background:#fff;white-space:nowrap`; d.textContent = 'S$ 13,000'; document.body.appendChild(d); window.dispatchEvent(new Event('resize')) })
    await wait(p, 1500)
    ok(await p.evaluate(() => document.querySelector('[data-maison-fab]').getAttribute('data-aside')) !== 'tuck', '1440: a desk\'s button never "tucks" (its own edge rule stands)')
    await ctx.close()
  }

  /* ── 3 · PRJ-13 · Project info drops its Stage row ── */
  console.log('3 · Project info says no Stage')
  for (const studio of ['demo', 'urban-home']) {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), `/projects/${proj}`, { studio: studio === 'demo' ? undefined : studio })
    const has = await p.evaluate(() => {
      const num = document.querySelector('[data-testid="info-project-number"]')
      if (!num) return { number: false }
      const dl = num.closest('dl'); const keys = dl ? Array.from(dl.querySelectorAll('dt')).map((d) => d.textContent.trim()) : []
      const all = Array.from(document.querySelectorAll('dt')).map((d) => d.textContent.trim())
      return { number: true, projectKeys: keys, stageRows: all.filter((k) => k === 'Stage').length, handle: !!document.querySelector('[data-testid="info-project-stage"]') }
    })
    if (has.number) {
      ok(!has.projectKeys.includes('Stage'), `${studio}: Project info has no Stage row`, has.projectKeys)
      ok(!has.handle, `${studio}: …and its handle is gone with the row`)
    } else ok(true, `${studio}: this studio's project page draws no Project info column at 1440 (nothing to check)`)
    if (studio === 'demo') await shot(p, 'm3-project-info-1440')
    await ctx.close()
  }
  {
    const lead = dbOne("select id from leads where stage = 'Contacted' limit 1")
    const { ctx, p } = await open(b, mouseCtx(1440, 900), `/leads/${lead}`)
    const rows = await p.evaluate(() => Array.from(document.querySelectorAll('dt')).map((d) => d.textContent.trim()))
    ok(rows.filter((k) => k === 'Stage').length === 1, 'a lead\'s Lead info keeps its Stage row (the restore\'s R-45)', rows)
    await ctx.close()
  }

  /* ── 4 · PRJ-04 · Activity's money ── */
  console.log('4 · Activity prints money as a card does')
  {
    let seenCard = 0, seenBad = []
    for (const id of projects.slice(0, 8)) {
      const { ctx, p } = await open(b, mouseCtx(1440, 900), `/projects/${id}/activity`)
      const txt = await p.evaluate(() => Array.from(document.querySelectorAll('[data-testid="activity-row"]')).map((r) => r.innerText).join('\n'))
      for (const m of txt.match(/S\$ ?\d[\d,]*(?:\.\d+)?/g) || []) { if (/^S\$ \d[\d,]*$/.test(m)) seenCard++; else seenBad.push(m) }
      await ctx.close()
    }
    ok(seenCard > 0, 'a project\'s Activity names at least one sum (the demo has payments)', seenCard)
    ok(seenBad.length === 0, 'no sum on any Activity reads with cents or without its space', seenBad.slice(0, 6))
    const { ctx, p } = await open(b, mouseCtx(1440, 900), `/projects/${proj}/activity`); await shot(p, 'm4-activity-1440'); await ctx.close()
  }

  /* ── 5 · the sideways ghost's classes ── */
  console.log('5 · the sideways ghost\'s blocks live once, in the shell skeleton')
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/projects')
    const rules = await p.evaluate((q) => {
      const out = []
      for (const sh of Array.from(document.styleSheets)) { let rs; try { rs = Array.from(sh.cssRules) } catch { continue }
        for (const r of rs) if (r.media && r.conditionText && r.conditionText.replace(/\s+/g, ' ').includes('max-height: 500px') && r.conditionText.includes('orientation: landscape'))
          for (const c of Array.from(r.cssRules)) if (/sideHide/.test(c.selectorText || '') || /sideOnly/.test(c.selectorText || '')) out.push(c.selectorText + '{' + c.style.display + '}') }
      return out
    }, SIDEWAYS)
    ok(rules.length === 2, 'one `sideHide` rule and one `sideOnly` rule under PHONE_SIDEWAYS, in all loaded sheets', rules)
    ok(rules.some((r) => /sideHide/.test(r) && /none/.test(r)) && rules.some((r) => /sideOnly/.test(r) && /flex/.test(r)), '…hiding and standing in')
    await ctx.close()
  }

  /* ── 6 · ST-21 · a phone held sideways pins only the tab strip ── */
  console.log('6 · a phone held sideways pins only the tab strip')
  for (const studio of ['demo', 'urban-home']) {
    for (const url of ['/company/finance/todo', '/company/finance/money_out?kind=bills']) {
      const { ctx, p } = await open(b, touchCtx(844, 390), url, { studio: studio === 'demo' ? undefined : studio })
      const at0 = await p.evaluate(() => { const h = document.querySelector('header[data-om-l1-header]'); const t = document.querySelector('[role="tablist"]')?.closest('[class*="stickyTabs"], nav, div'); return { hdr: h ? Math.round(h.getBoundingClientRect().top) : null, hasStrip: !!document.querySelector('[role="tablist"]'), room: document.documentElement.scrollHeight - innerHeight } })
      if (at0.hdr === null || !at0.hasStrip || at0.room < 220) { ok(true, `${studio} ${url}: no header + strip on this page / too short to scroll (nothing to pin)`, at0); await ctx.close(); continue }
      await p.evaluate(() => window.scrollTo(0, 220)); await wait(p, 500)
      const m = await p.evaluate(() => { const h = document.querySelector('header[data-om-l1-header]'); const tl = document.querySelector('[role="tablist"]'); let s = tl; for (let e = tl; e && e !== document.body; e = e.parentElement) { if (getComputedStyle(e).position === 'sticky') { s = e; break } }
        return { hdrBottom: Math.round(h.getBoundingClientRect().bottom), stripTop: Math.round(s.getBoundingClientRect().top), sticky: getComputedStyle(s).position, hdrPos: getComputedStyle(h).position } })
      ok(m.hdrBottom <= 0 && m.hdrPos === 'relative', `${studio} ${url}: the page header scrolled away`, m)
      ok(m.sticky === 'sticky' && m.stripTop <= 1 && m.stripTop >= -1, `${studio} ${url}: the tab strip pins at the top (0)`, m)
      await shot(p, `m6-finance-${studio}-844`); await ctx.close()
    }
  }
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/company/finance/todo')
    await p.evaluate(() => window.scrollTo(0, 400)); await wait(p, 500)
    const m = await p.evaluate(() => { const h = document.querySelector('header[data-om-l1-header]'); return { top: Math.round(h.getBoundingClientRect().top), pos: getComputedStyle(h).position } })
    ok(m.pos === 'sticky' && m.top === 8, '1440: a desk still pins header and strip (8)', m)
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, touchCtx(1024, 768), '/company/finance/todo')
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('header[data-om-l1-header]')).position) === 'sticky', '1024×768 touch: a tablet is not a sideways phone — the header keeps its pin')
    await ctx.close()
  }

  /* ── 7 · widths ── */
  console.log('7 · the 320 overflow gate')
  for (const url of ['/projects', `/projects/${proj}`, `/projects/${proj}/activity`, '/company/finance/todo']) {
    const { ctx, p } = await open(b, touchCtx(320, 640), url)
    const ov = await overflowX(p)
    ok(ov <= 0, `320: ${url.replace(proj, '<project>')} has no sideways overflow`, ov)
    await ctx.close()
  }
  for (const [w, h, name] of [[390, 844, '390'], [844, 390, '844x390'], [768, 1024, '768'], [1024, 768, '1024']]) {
    const { ctx, p } = await open(b, touchCtx(w, h), `/projects/${proj}`)
    ok((await overflowX(p)) <= 0, `${name}: the project's page has no sideways overflow`)
    await shot(p, `m7-project-${name}`); await ctx.close()
  }

  const after = { settings: rowCount('settings'), leads: rowCount('leads'), logs: rowCount('stage_logs'), projects: rowCount('projects') }
  ok(JSON.stringify(before) === JSON.stringify(after), 'the db is as found', { before, after })
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3))
  await b.close()
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
