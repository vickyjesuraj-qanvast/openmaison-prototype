// REG-7952 (2026-12-03, a bug fix — Vicky: "the content is getting clipped in the profile") · the rail's studio block draws whole.
// The block's row clipped everything past its own box, so on the collapsed rail the Settings dot (REG-7084) and the "Viewing as" face
// (REG-667), which hang past the studio mark's corner, were cut on their right, and so was the mark's keyboard focus ring.
//  1 · every mark on the studio block (the dot, the Viewing as face) and the focus ring lie inside every box that clips them —
//      collapsed at 1440 and 1280 with a mouse, on a touch tablet (768 · 1024), and on the wide rail at 1440
//  2 · the rail never scrolls sideways, and the studio's name and member line stay inside the wide rail
//  3 · both studios; Viewing as Hui Min (Admin: the face and Settings' dot together, the reported case), put back to Dane after
// It writes only View as (put back to Dane at the end). Run against `next start` on a scratch copy of the demo DB — never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-rsb.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = process.env.BASE || `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
let pass = 0, fail = 0
const ok = (c, what, more = '') => { if (c) { pass++; console.log(`  ✓ ${what}`) } else { fail++; console.log(`  ✗ ${what}${more ? ` — ${more}` : ''}`) } }
const settle = (p, ms = 800) => p.waitForTimeout(ms)
const go = async (p, url, ms = 1200) => {
  await p.goto(BASE + url, { waitUntil: 'networkidle', timeout: 60000 }); await settle(p, ms)
  for (const name of ['Got it', 'Not now']) { const b = p.getByRole('button', { name, exact: true }); if (await b.count() && await b.first().isVisible().catch(() => false)) await b.first().click().catch(() => {}) }
}
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }
const DESK = { viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' }
const LAPTOP = { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }
const TABLET = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }
const TABLET_WIDE = { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }

/* For each mark on the block: its box (grown by `grow` — the 2px surface ring, or the focus ring's offset + width) against the padding box of
   every ancestor that clips (overflow other than visible). Returns the cut sides, by how much. */
const cuts = (p) => p.evaluate(() => {
  const block = document.querySelector('[data-testid="studio-block"]')
  if (!block) return null
  block.scrollIntoView({ block: 'nearest' })   // the rail scrolls on a short window (REG-329): measure the block where it shows
  const marks = []
  const dot = block.querySelector('[data-badge="dot"]')
  if (dot) marks.push({ what: 'the Settings dot', el: dot, grow: 2 })
  const face = block.querySelector('[class*="viewerMark"]')
  if (face) marks.push({ what: 'the Viewing as face', el: face, grow: 2 })
  const out = []
  for (const m of marks) {
    const r = m.el.getBoundingClientRect()
    const box = { l: r.left - m.grow, t: r.top - m.grow, r: r.right + m.grow, b: r.bottom + m.grow }
    const cut = []
    for (let a = m.el.parentElement; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a)
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue
      const ar = a.getBoundingClientRect()
      const bl = parseFloat(cs.borderLeftWidth), bt = parseFloat(cs.borderTopWidth), br = parseFloat(cs.borderRightWidth), bb = parseFloat(cs.borderBottomWidth)
      const clip = { l: ar.left + bl, t: ar.top + bt, r: ar.right - br, b: ar.bottom - bb }
      const name = (a.className && String(a.className).split(' ')[0]) || a.tagName
      if (cs.overflowX !== 'visible') { if (box.l < clip.l - 0.5) cut.push(`${name} left ${Math.round(clip.l - box.l)}`); if (box.r > clip.r + 0.5) cut.push(`${name} right ${Math.round(box.r - clip.r)}`) }
      if (cs.overflowY !== 'visible') { if (box.t < clip.t - 0.5) cut.push(`${name} top ${Math.round(clip.t - box.t)}`); if (box.b > clip.b + 0.5) cut.push(`${name} bottom ${Math.round(box.b - clip.b)}`) }
    }
    out.push({ what: m.what, cut })
  }
  return out
})
/* The mark's focus ring (outline 2 at offset 2 → 4 past the mark) against the same clipping boxes */
const ringCut = (p) => p.evaluate(() => {
  const mark = document.querySelector('[data-testid="studio-block"] [data-testid="studio-mark"]') || document.querySelector('[data-testid="studio-block"] [class*="avatar"]')
  if (!mark) return ['no mark']
  const cs0 = getComputedStyle(mark)
  const grow = (parseFloat(cs0.outlineWidth) || 0) + (parseFloat(cs0.outlineOffset) || 0)
  if (cs0.outlineStyle === 'none' || !grow) return ['no ring drawn']
  const r = mark.getBoundingClientRect(), box = { l: r.left - grow, t: r.top - grow, r: r.right + grow, b: r.bottom + grow }
  const cut = []
  for (let a = mark.parentElement; a && a !== document.body; a = a.parentElement) {
    const cs = getComputedStyle(a)
    if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue
    const ar = a.getBoundingClientRect()
    const name = (a.className && String(a.className).split(' ')[0]) || a.tagName
    if (cs.overflowX !== 'visible' && (box.l < ar.left - 0.5 || box.r > ar.right + 0.5)) cut.push(`${name} sideways`)
    if (cs.overflowY !== 'visible' && (box.t < ar.top - 0.5 || box.b > ar.bottom + 0.5)) cut.push(`${name} up/down`)
  }
  return cut
})
const railSideways = (p) => p.evaluate(() => [...document.querySelectorAll('nav [class*="scroller"]')].map((s) => s.scrollWidth - s.clientWidth).reduce((a, b) => Math.max(a, b), 0))
const textInside = (p) => p.evaluate(() => {
  const block = document.querySelector('[data-testid="studio-block"]'); const br = block.getBoundingClientRect()
  return [...block.querySelectorAll('[data-testid="studio-name"], [class*="studioOwner"]')].every((e) => { const r = e.getBoundingClientRect(); return r.right <= br.right + 0.5 && r.left >= br.left - 0.5 })
})
const shotBlock = async (p, name) => {
  const nav = await p.locator('[data-testid="studio-block"]').boundingBox()
  if (nav) await p.screenshot({ path: path.join(dir, name), clip: { x: 0, y: Math.max(0, nav.y - 60), width: Math.min(260, nav.x + nav.width + 40), height: nav.height + 80 } })
}
const viewAs = async (p, who) => {
  await p.getByTestId('studio-block').click(); await settle(p, 500)
  await p.getByRole('menu', { name: 'View as' }).getByTestId('demo-viewas-open').click(); await settle(p, 400)   // (r19 2026-12-03, a deliberate change — REG-8197) View as's own panel
  await p.getByRole('menu', { name: 'View as' }).getByRole('menuitemradio').filter({ hasText: who }).click()
  await p.getByText(new RegExp(`Viewing as ${who}|^${who}`)).first().waitFor({ timeout: 10000 }).catch(() => {})
  await settle(p, 1500)
}

;(async () => {
  const browser = await chromium.launch()
  const HUI = sql(`select name from members where id = 'huimin'`) || 'Hui Min Seah'
  const DANE = sql(`select name from members where id = 'dane'`) || 'Dane Lim'
  for (const studio of ['demo', 'uh']) {
    console.log(`\n${studio === 'uh' ? 'Urban Home Design' : 'Demo Studio'}`)
    for (const [label, opts] of [['1440 collapsed', DESK], ['1280 collapsed', LAPTOP], ['768 touch tablet', TABLET], ['1024 touch tablet', TABLET_WIDE], ['1440 wide rail', DESK]]) {
      const c = await browser.newContext(opts)
      if (studio === 'uh') await c.addCookies([UH])
      const wide = label.includes('wide')
      await c.addInitScript((w) => { try { localStorage.setItem('om.rail.expanded', w ? '1' : '0') } catch {} }, wide)
      const p = await c.newPage()
      await go(p, '/leads')
      const tag = `${studio}-${label.replace(/ /g, '-')}`
      /* as Dane, then as Hui Min (the reported case: the face and the dot together) */
      for (const who of label === '1440 collapsed' ? ['self', 'huimin'] : ['self']) {
        if (who === 'huimin') { await viewAs(p, HUI.split(' ')[0]); await go(p, '/leads') }
        const res = await cuts(p)
        ok(res !== null, `${label} · ${who === 'self' ? 'own' : 'Viewing as'} · the studio block is drawn`)
        for (const m of res || []) ok(m.cut.length === 0, `${label} · ${who === 'self' ? 'own' : 'Viewing as'} · ${m.what} draws whole`, m.cut.join(', '))
        if (who === 'huimin') ok((res || []).some((m) => m.what.includes('face')) && (res || []).some((m) => m.what.includes('dot')), `${label} · Viewing as ${HUI}: the face and Settings' dot both show (the reported case)`)
        ok(await railSideways(p) <= 0, `${label} · the rail never scrolls sideways`)
        if (wide) ok(await textInside(p), `${label} · the name and the member line stay inside the block`)
        if (!opts.hasTouch) {
          await p.locator('main, body').first().click({ position: { x: 600, y: 10 } }).catch(() => {})
          await p.getByTestId('studio-block').focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await settle(p, 300)
          const focused = await p.evaluate(() => document.activeElement?.getAttribute('data-testid'))
          if (focused === 'studio-block') { const rc = await ringCut(p); ok(rc.length === 0, `${label} · the mark's focus ring draws whole`, rc.join(', ')) }
          else ok(false, `${label} · the studio block takes keyboard focus`, `focus on ${focused}`)
        }
        await shotBlock(p, `rsb-${tag}-${who}.png`)
        await p.keyboard.press('Escape').catch(() => {})
        if (who === 'huimin') { await viewAs(p, DANE.split(' ')[0]); await go(p, '/leads') }
      }
      await c.close()
    }
  }
  await browser.close()
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
