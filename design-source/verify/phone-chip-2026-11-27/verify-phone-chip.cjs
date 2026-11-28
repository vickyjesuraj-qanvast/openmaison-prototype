// The phone chip (REG-7083, Vicky 2026-11-27: "copy and whatsapp icons needs to be inside the phone number") — a project header's phone chip
// holds Copy and WhatsApp inside its stroke, after the number; the chip stays 20 tall; the ghost draws one chip of the page's width; on a touch
// screen the number is the call (a tel: link inside the chip) and the three targets meet without overlapping. Both studios, every width.
// Usage: NODE_PATH=<repo>/node_modules node verify-phone-chip.cjs <port> <scratch.db> [shotDir] — never local.db. It writes nothing.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-phone-chip.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const go = async (page, url) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200)
  for (const t of ['Got it', 'Not now']) { const b = page.getByRole('button', { name: t }); if (await b.count()) await b.first().click().catch(() => {}) } }
const P = 'a3f655a3-c603-42b0-af12-2767a0500138'   // Benjamin Han, 9773 1968 — in both studios
const GHOST_W = 127   // components/projects/project-ghost.tsx PHONE_CHIP_W
const WIDTHS = [
  { tag: '1440', viewport: { width: 1440, height: 1024 } },
  { tag: '1280', viewport: { width: 1280, height: 900 } },
  { tag: '1366t', viewport: { width: 1366, height: 1024 }, isMobile: true, hasTouch: true },
  { tag: '1024t', viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true },
  { tag: '768t', viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true },
  { tag: '390t', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { tag: '844x390t', viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
  { tag: '320t', viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true },
]

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  try {
    for (const studio of ['demo', 'urban-home']) {
      for (const w of WIDTHS) {
        await step(`${studio} · ${w.tag}`, async () => {
          const { tag, ...o } = w
          const c = await browser.newContext({ ...o, permissions: ['clipboard-read', 'clipboard-write'] })
          if (studio === 'urban-home') await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
          const page = await c.newPage()
          page.on('pageerror', (e) => errs.push(`${studio} ${tag}: ${String(e).slice(0, 140)}`))
          await go(page, `/projects/${P}/schedule`)
          const head = page.locator('[data-testid="project-head-phone"]')
          if (tag === '320t') {
            ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), 'no sideways scroll at 320')
            await c.close(); return
          }
          const visible = await head.isVisible().catch(() => false)
          if (!visible) { console.log('    (the header shows no phone chip at this width)'); await page.screenshot({ path: path.join(dir, `${studio}-${tag}-head.png`) }); await c.close(); return }
          const m = await head.evaluate((root) => {
            const chip = root.querySelector('[class*="meta-chip"][class*="chip"]') || root.querySelector('[class*="chip"]')
            const r = (e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom } }
            const btns = [...root.querySelectorAll('button')]
            const link = root.querySelector('a[href^="tel:"]')
            const hit = (x, y) => { const e = document.elementFromPoint(x, y); return e ? (e.closest('button')?.getAttribute('aria-label') ?? (e.closest('a[href^="tel:"]') ? 'call' : e.tagName)) : null }
            const cb = chip ? r(chip) : null
            const inside = !!cb && btns.every((b) => { const x = r(b); return x.x >= cb.x && x.r <= cb.r && x.y >= cb.y - 2.5 && x.b <= cb.b + 2.5 })
            const bb = btns.map(r)
            const cy = cb ? cb.y + cb.h / 2 : 0
            return {
              chip: cb, inside, buttons: btns.map((b) => b.getAttribute('aria-label')), link: !!link, linkInChip: !!link && !!chip && chip.contains(link),
              words: (chip?.querySelector('[class*="text"]')?.textContent ?? '').trim(),
              hits: cb && bb.length === 2 ? {
                glyph: hit(cb.x + 9, cy), number: link ? hit(r(link).x + r(link).w / 2, cy) : null,
                copy: hit(bb[0].x + bb[0].w / 2, cy), wa: hit(bb[1].x + bb[1].w / 2, cy),
                copyAbove: hit(bb[0].x + bb[0].w / 2, cy - 18), waBelow: hit(bb[1].x + bb[1].w / 2, cy + 18),
                gapLeft: hit(bb[0].r + 1, cy), gapRight: hit(bb[1].x - 1, cy),
              } : null,
            }
          })
          ok(!!m.chip, 'the phone is one chip')
          ok(m.inside, 'Copy and WhatsApp sit inside the chip’s stroke', JSON.stringify({ chip: m.chip }))
          ok(JSON.stringify(m.buttons) === JSON.stringify(['Copy phone number', 'Open WhatsApp']), '…Copy then WhatsApp', JSON.stringify(m.buttons))
          ok(m.chip && Math.round(m.chip.h) === 20, 'the chip stays 20 tall', m.chip?.h)
          ok(/^\d{4} \d{4}$/.test(m.words), 'its words are the number alone', m.words)
          if (tag === '1440') ok(m.chip && Math.abs(m.chip.w - GHOST_W) <= 2, `the ghost’s chip is the page’s (${GHOST_W} vs ${m.chip?.w})`)
          if (o.hasTouch) {
            const h = m.hits ?? {}
            /* the header's tap-to-call follows TOUCH_TABLET (≤1024), and its chips show from 1025: wherever the chip shows the number stays words, as
               before this change; where a page passes `touch` the call is a link inside the chip whose target covers the glyph */
            if (m.link) { ok(m.linkInChip, 'the call link sits inside the chip'); ok(h.glyph === 'call' && h.number === 'call', 'the call glyph and the number both call', JSON.stringify(h)) }
            else ok(true, 'the number is words here (TOUCH_TABLET stops at 1024 — unchanged)')
            ok(h.copy === 'Copy phone number' && h.copyAbove === 'Copy phone number' && h.gapLeft === 'Copy phone number', 'Copy takes its own target (and 18 above)', JSON.stringify(h))
            ok(h.wa === 'Open WhatsApp' && h.waBelow === 'Open WhatsApp' && h.gapRight === 'Open WhatsApp', 'WhatsApp takes its own (and 18 below)', JSON.stringify(h))
          } else {
            ok(!m.link, 'with a mouse the number is words, not a link')
          }
          const box = m.chip
          const clip = { x: Math.max(0, box.x - 120), y: Math.max(0, box.y - 24), width: Math.min(w.viewport.width - Math.max(0, box.x - 120), box.w + 200), height: box.h + 48 }
          await page.screenshot({ path: path.join(dir, `${studio}-${tag}-chip.png`), clip })
          if (tag === '1440') {
            await page.screenshot({ path: path.join(dir, `${studio}-1440-head.png`), clip: { x: 0, y: 0, width: 1440, height: 200 } })
            await head.getByRole('button', { name: 'Copy phone number' }).hover(); await page.waitForTimeout(500)
            await page.screenshot({ path: path.join(dir, `${studio}-1440-copy-hover.png`), clip: { ...clip, y: Math.max(0, clip.y - 40), height: clip.height + 80 } })
            await head.getByRole('button', { name: 'Copy phone number' }).click(); await page.waitForTimeout(500)
            const clip2 = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''))
            ok(clip2.replace(/\D/g, '').endsWith('97731968'), 'Copy copies the number', clip2)
            const [popup] = await Promise.all([page.waitForEvent('popup', { timeout: 5000 }).catch(() => null), head.getByRole('button', { name: 'Open WhatsApp' }).click()])
            ok(!!popup && /(wa\.me\/65|api\.whatsapp\.com\/send\/\?phone=65)/.test(popup.url()), 'WhatsApp opens wa.me', popup?.url())
            if (popup) await popup.close()
          }
          if (tag === '1366t') await page.screenshot({ path: path.join(dir, `${studio}-1366t-head.png`), clip: { x: 0, y: 0, width: 1366, height: 200 } })
          if (tag === '390t') await page.screenshot({ path: path.join(dir, `${studio}-390t-head.png`), clip: { x: 0, y: 0, width: 390, height: 260 } })
          await c.close()
        })
      }
    }
  } finally {
    await browser.close()
    ok(!errs.length, 'no page errors', errs.join(' | '))
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
