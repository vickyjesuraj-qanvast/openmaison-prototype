// Overdue again (2026-11-25, REG-6511 — Vicky: "it can be overdue itself", "Everywhere") — the shots and the width check.
// Usage: NODE_PATH=<repo>/node_modules node shots-od.cjs <port> <out dir> [ids…]
// Each page at 1440 · 1280 (mouse), 1024×768 and 768×1024 (touch), 390×844 and 320×700 (phone): a shot at 1440 · 1024 · 390, and at every width a
// check that every element saying "overdue" shows its words whole (no ellipsis, no clip, no sideways page scroll) and that no open, past-due
// thing reads "late" (a done thing may: "finished late", "Started … late", a late return). Read-only: it presses nothing that writes.
const { chromium } = require('playwright')
const PORT = process.argv[2] || '4080', OUT = process.argv[3] || __dirname + '/shots', ONLY = process.argv.slice(4)
const BASE = `http://localhost:${PORT}`
const RYAN = 'e920e218-7c5b-4ff9-a27b-e62d73c99367', BEN = 'a3f655a3-c603-42b0-af12-2767a0500138', KEVIN = '1f12cbd1-b09b-47f4-89e4-454a1a5e333b'
const PAGES = [
  { id: 'todos', path: '/tasks?scope=all&group=due' },
  { id: 'lead-todos', path: `/leads/${KEVIN}/tasks` },
  { id: 'leads', path: '/leads?scope=all' },
  { id: 'schedule-demo', path: `/projects/${RYAN}/schedule` },
  { id: 'schedule-uh', path: `/projects/${RYAN}/schedule`, studio: 'urban-home' },
  { id: 'dashboard', path: '/dashboard' },
  { id: 'bell', path: '/leads', bell: true },
  { id: 'payments', path: `/projects/${BEN}/money` },
  { id: 'projects', path: '/projects?scope=all' },
  { id: 'finance', path: '/company/finance/todo' },
  { id: 'todos-board', path: '/tasks?scope=all&group=due&view=board' },
  { id: 'leads-board', path: '/leads?view=kanban' },
  { id: 'lead-overview', path: `/leads/${KEVIN}` },
  { id: 'workload', path: '/projects?view=workload&of=contractors' },
  { id: 'timeline', path: '/projects?view=timeline' },
  { id: 'money-in', path: '/company/finance/money-in' },
  { id: 'reports-ar', path: '/company/reports/finance?report=ar' },
]
const WIDTHS = [
  { w: 1440, h: 1024, tag: '1440', shot: true }, { w: 1280, h: 900, tag: '1280' },
  { w: 1024, h: 768, tag: '1024t', touch: true, shot: true }, { w: 768, h: 1024, tag: '768t', touch: true },
  { w: 390, h: 844, tag: '390', touch: true, shot: true }, { w: 320, h: 700, tag: '320', touch: true },
]
let pass = 0, fail = 0
const ok = (c, name, more) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const settle = (p, ms = 900) => p.waitForTimeout(ms)
;(async () => {
  const b = await chromium.launch()
  for (const pg of PAGES.filter((x) => !ONLY.length || ONLY.includes(x.id))) {
    for (const v of WIDTHS) {
      const ctx = await b.newContext({ viewport: { width: v.w, height: v.h }, ...(v.touch ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: 1 })
      if (pg.studio) await ctx.addCookies([{ name: 'om_open_studio', value: pg.studio, url: BASE }])
      const p = await ctx.newPage()
      await p.goto(BASE + pg.path, { waitUntil: 'networkidle' }).catch(() => {})
      await settle(p, 1600)
      if (pg.bell) {
        const bell = p.locator('[data-notifications-tile]:visible, button[aria-label^="Notifications"]:visible').first()
        if (await bell.count()) { await bell.click().catch(() => {}); await settle(p, 1400) }
      }
      const r = await p.evaluate(() => {
        const out = { side: document.documentElement.scrollWidth > window.innerWidth + 1, cut: [], late: [], overdue: 0 }
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        const seen = new Set()
        while (walker.nextNode()) {
          const t = walker.currentNode.textContent || ''
          const el = walker.currentNode.parentElement
          if (!el || seen.has(el)) continue
          const st = getComputedStyle(el); if (st.visibility === 'hidden' || st.display === 'none' || el.closest('[aria-hidden="true"], .visually-hidden')) continue
          const rect = el.getBoundingClientRect(); if (!rect.width || !rect.height) continue
          if (/\boverdue\b/i.test(t)) {
            seen.add(el); out.overdue++
            // the word itself must show: its own box (a Range over "overdue") inside every ancestor that clips — sideways (an ellipsis, a hidden
            // overflow) or down (a line clamp); the words after it may be cut (an address, a crew's name), never "overdue"
            const node = walker.currentNode, at = t.search(/\boverdue\b/i), rg = document.createRange()
            rg.setStart(node, at); rg.setEnd(node, at + 7)
            const w = rg.getBoundingClientRect()
            let x = el, cut = null
            for (let i = 0; x && i < 8; i++, x = x.parentElement) {
              const s = getComputedStyle(x)
              if (/auto|scroll/.test(s.overflowX + s.overflowY) && (x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1)) break   // a scroller: the words are a scroll away, not cut (a wide table, a Kanban column)
              const clips = s.textOverflow === 'ellipsis' || /hidden|clip/.test(s.overflowX + s.overflowY + s.overflow) || s.webkitLineClamp !== 'none'
              if (!clips) continue
              const b = x.getBoundingClientRect()
              if (w.right > b.right + 1 || w.bottom > b.bottom + 1 || w.left < b.left - 1) { cut = x; break }
              if (s.textOverflow === 'ellipsis' && x.scrollWidth > x.clientWidth + 1 && w.right > b.right - 14) { cut = x; break }   // under the ellipsis glyph
            }
            if (cut) out.cut.push(`${t.trim().slice(0, 70)} (word ${Math.round(w.right)}/${Math.round(w.bottom)} · box ${Math.round(cut.getBoundingClientRect().right)}/${Math.round(cut.getBoundingClientRect().bottom)})`)
          }
          if (/\blate\b/i.test(t) && !/finished late|done late|started .{0,30}late|late return|late one|a day late on any|day late handing|arrive late|confirmed late|late decisions|late for meetings|weeks late|later/i.test(t)) out.late.push(t.trim().slice(0, 80))
        }
        return out
      })
      const name = `${pg.id} · ${v.tag}`
      ok(!r.side, `${name}: no sideways page scroll`)
      ok(!r.cut.length, `${name}: every "overdue" shows whole (${r.overdue} on the page)`, r.cut.slice(0, 4))
      ok(!r.late.length, `${name}: nothing open reads "late"`, r.late.slice(0, 4))
      if (v.shot) await p.screenshot({ path: `${OUT}/${pg.id}-${v.tag}.png`, fullPage: false })
      await ctx.close()
    }
  }
  await b.close()
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
