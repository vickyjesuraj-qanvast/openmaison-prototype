// Round 18, lane W (REG-7960…7969, 2026-12-03) — Vicky: "Go ahead and do everything" on the sales demo's leftovers.
//  1 · the Leads page's end on a touch tablet (768 upright · 1024 sideways) and a sideways phone (844): one end clearance, not two — the list gives its
//      own end padding up while the in-flow "Review imported leads" line stands the page's clearance (`--fab-clearance`) under it, the way the phone
//      does; the Maison AI button still shows at the page's end and stands clear of the line.
//  2 · the phone (390) keeps the same two numbers; a mouse at 1440 and at 900 keeps the desk as it was (the list's own clearance, a quiet 8 under the line).
//  3 · no real brand in the demo's words: the sample quote (Template editor's "Sample quote") and the presenter's three files name none (the invented
//      names stand in), and the Visualizer's catalogue has no "Dekton".
// Rules, never today's words. Read-only: it writes nothing to the DB. Run against `next start` on a scratch copy of the demo DB — never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-r18-w.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'r18-w')
fs.mkdirSync(dir, { recursive: true })
const BASE = `http://localhost:${PORT || 4100}`
const REPO = fs.existsSync(path.resolve(__dirname, '../../../lib')) ? path.resolve(__dirname, '../../..') : process.cwd()
let pass = 0, fail = 0
const ok = (cond, name, detail) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, detail ?? '') } }
const settle = (p, ms = 700) => p.waitForTimeout(ms)
const touch = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
const mouse = (w, h) => ({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })

/* what the page reads at its end: the resolved clearance, the list's end padding, the line's margin and the gaps between them */
const readEnd = (p) => p.evaluate(() => {
  /* (r19 2026-12-03, a deliberate change — REG-8010…, F-1) the page's end room is written once, by the shell's page column (`--om-page-end`), never by
     a page: `clearance` is that end, `shellPad` what the shell's column holds, `contentPad` the list's own (a gutter, never a second clearance) */
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--om-page-end)'; document.body.appendChild(probe)
  const clearance = probe.getBoundingClientRect().height; probe.remove()
  const shell = document.querySelector('[class*="app-shell-module__"][class*="__content"]')
  const shellPad = shell ? parseFloat(getComputedStyle(shell).paddingBottom) : null
  /* (r19 2026-12-03, a deliberate change) the review door is a pill in the needs strip, not a line under the list: the list's content holds the page's whole end clearance */
  const bar = document.querySelector('[data-testid="leads-review-bar"]')
  if (!bar) return { clearance, bar: null }
  let content = bar; while (content && !/content/.test(content.className || '')) content = content.parentElement
  const cs = content ? getComputedStyle(content) : null
  const inStrip = !!bar.closest('[data-testid="needs-strip"]')
  const fab = document.querySelector('[data-maison-fab] button')
  const f = fab ? fab.getBoundingClientRect() : null
  return {
    clearance, shellPad, bar: { inStrip }, contentPad: cs ? parseFloat(cs.paddingBottom) : null,
    fab: f && f.width > 0 ? { top: f.top, bottom: f.bottom, left: f.left, right: f.right } : null, vh: innerHeight,
  }
})
const toEnd = async (p) => { await p.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); for (const e of document.querySelectorAll('*')) if (e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = e.scrollHeight }); await settle(p, 500) }
const apart = (a, f) => !f || a.bottom <= f.top + 0.5 || a.top >= f.bottom - 0.5 || a.right <= f.left + 0.5 || a.left >= f.right - 0.5

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const open = async (opts, shot) => {
    const ctx = await b.newContext(opts); const p = await ctx.newPage()
    p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
    await p.goto(BASE + '/leads', { waitUntil: 'networkidle', timeout: 60000 }); await settle(p, 1200)
    return { ctx, p }
  }

  console.log('1 · a touch tablet and a sideways phone: one end clearance under the review line')
  for (const [name, o] of [['768 upright', touch(768, 1024)], ['1024 sideways', touch(1024, 768)], ['844 sideways phone', touch(844, 390)]]) {
    const { ctx, p } = await open(o)
    const r = await readEnd(p)
    ok(!!r.bar && r.bar.inStrip, `${name}: the review door is a pill in the needs strip (r19 2026-12-03, a deliberate change)`)
    if (r.bar) {
      ok(r.contentPad !== null && Math.abs(r.shellPad - r.clearance) <= 1 && r.contentPad < r.clearance, `${name}: the page's one end clearance is the shell's (${r.shellPad} · ${r.clearance}), the list keeps only its gutter (${r.contentPad}) (r19 2026-12-03, a deliberate change)`)
      await toEnd(p)
      const e = await readEnd(p)
      ok(!!e.fab, `${name}: the Maison AI button shows at the page's end`)
      await p.screenshot({ path: path.join(dir, `leads-end-${name.replace(/\W+/g, '-')}.png`) })
    }
    await ctx.close()
  }

  console.log('2 · the phone keeps its two numbers; a mouse keeps the desk')
  {
    const { ctx, p } = await open(touch(390, 844)); const r = await readEnd(p)
    ok(!!r.bar && r.bar.inStrip && Math.abs(r.shellPad - r.clearance) <= 1 && r.contentPad < r.clearance, `390: the shell holds the clearance (${r.shellPad} · ${r.clearance}), the list its gutter (${r.contentPad}) (r19 2026-12-03, a deliberate change)`)
    await toEnd(p); await p.screenshot({ path: path.join(dir, 'leads-end-390.png') }); await ctx.close()
  }
  for (const w of [1440, 900]) {
    const { ctx, p } = await open(mouse(w, 1024)); const r = await readEnd(p)
    ok(!!r.bar && r.bar.inStrip && Math.abs(r.shellPad - r.clearance) <= 1 && r.contentPad < r.clearance, `${w} with a mouse: the shell's one end clearance (${r.shellPad} · ${r.clearance}), the list its gutter (${r.contentPad}) (r19 2026-12-03, a deliberate change)`)
    if (w === 1440) await p.screenshot({ path: path.join(dir, 'leads-end-1440.png') })
    await ctx.close()
  }

  console.log('3 · no real brand in the demo’s words')
  const BRAND = /\b(Nippon|Vinilex|Matex|Dulux|Hafele|Häfele|Hafary|Blum|KDK|Floor ?Xpert|Soon Bee Huat|Hansgrohe|Dekton)\b/i
  const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8')
  const sample = read('lib/templates/data.ts'); const sampleHit = sample.match(BRAND)
  ok(!sampleHit, 'the sample quote (lib/templates/data.ts) names no real brand', sampleHit && sampleHit[0])
  ok(!BRAND.test(read('lib/visualizer/data/catalogue.gen.ts')), 'the Visualizer’s catalogue names no real stone brand')
  ok(!/Hansgrohe/.test(read('lib/site/blog/articles-batch-2.ts')), 'the blog’s bathroom article names no fixture brand')
  const csv = read('public/uat-files/supplier-price-list.csv'); ok(!BRAND.test(csv), 'the presenter’s supplier price list names no real vendor', (csv.match(BRAND) || [])[0])
  for (const f of ['rival-quote-urban-nest.xlsx', 'sophia-items-to-paste.xlsx']) {
    const raw = require('child_process').execSync(`unzip -p "${path.join(REPO, 'public/uat-files', f)}" "*.xml"`, { maxBuffer: 64 * 1024 * 1024 }).toString()
    ok(!BRAND.test(raw), `the presenter's ${f} names no real brand`, (raw.match(BRAND) || [])[0])
  }
  /* the quote editor's sample, as the page draws it */
  {
    const { ctx, p } = await open(mouse(1440, 1024))
    await p.goto(BASE + '/company/templates', { waitUntil: 'networkidle', timeout: 60000 }); await settle(p, 800)
    const t = await p.evaluate(() => document.body.innerText)
    ok(!BRAND.test(t), 'Settings › Templates names no real brand on screen', (t.match(BRAND) || [])[0])
    await ctx.close()
  }

  ok(errors.length === 0, 'no page errors', errors.slice(0, 2).join(' | '))
  await b.close()
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
