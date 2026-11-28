// The Projects polish (2026-11-26) — lane P: the project frame, the Overview, the Projects listing and the house pieces. Vicky: "I noticed a lot of
// UI components issues across the projects module in desktop and especially mobile … I don't want any such issues now since it is in the hands of
// studios". What this probe holds:
//  1  D1 — a grouped tab's view switch is the view's toolbar title again: one row with the view's tools (Choices · Updates · Files at 1440), no row
//     of its own above (the frame's row only while the body draws none — Files inside a folder); To-dos' "Grouped by" beside the switch at 768
//  2  Schedule first's Notes & logs (one view) draws its own title — no empty left half
//  3  D2 — the listing's default columns fit the frame at every desk width (1440 · 1350 · 1280 · 1100 · 1025, both studios): no sideways scroll, no
//     head word cut; Target end rests below 1350, Contract value below 1220 (Column settings keeps them)
//  4  D2 — the house band draws nothing at rest where columns run under it (a narrow window), and its plate on the row under the pointer
//  5  Workload: Members · Contractors leads the view's own row (no row of its own)
//  6  a phone: the listing's toolbar is one row, the view switch leads the chips' line; To-dos' two views never stand cut
//  7  the Overview: a caption that doesn't fit drops under its name (Payments · Progress at 1280), Recent activity's events keep room, the Needs
//     card's verbs end on one line; Client details opens clear of the rail; the hold's words carry no year this year
//  8  the Maison AI button never rests over the Create strip (1280 × 800 · 1440 × 900 · 1440 × 1024); a phone's Meetings glyphs keep the row's
//     right end under the pill
// Run against `next start` on a scratch DB (with its `<db>.studios/urban-home.db`) — never local.db. It writes nothing.
// Usage: NODE_PATH=<repo>/node_modules node verify-pp14.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-pp14.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `pp14-${name}.png`) }).catch(() => {})
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }
const TOUCH = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })

const BEN = 'a3f655a3-c603-42b0-af12-2767a0500138'   // HDB 5-Room — Benjamin Han (in progress)
const AISHA = one(`select id from projects where id = '33c09261-bf04-4027-ad89-cae12a510f63'`) || '33c09261-bf04-4027-ad89-cae12a510f63'   // on hold
const before = one(`select count(*) || ':' || coalesce(max(updated_at), '') from projects`)

/** The view switch and the view's New (a button whose words start with `words`) share a row: their vertical centres within 6 px. */
const oneRow = (page, words) => page.evaluate((w) => {
  const sw = document.querySelector('[data-testid="project-views"]')
  const tool = [...document.querySelectorAll('button')].find((b) => (b.textContent ?? "").includes(w) && b.getClientRects().length)
  if (!sw || !tool) return { why: `missing ${sw ? w : 'switch'}` }
  const a = sw.getBoundingClientRect(), b = tool.getBoundingClientRect()
  return { d: Math.abs((a.top + a.height / 2) - (b.top + b.height / 2)), rowAbove: !!document.querySelector('[data-testid="project-views-end"]') }
}, words)

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const ctx = async (o = {}) => {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce', ...o })
    if (o.uh) await c.addCookies([UH])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return { c, p }
  }
  try {
    await step('1 · D1 — the view switch is the toolbar’s title (one row), the frame’s row only inside a Files folder', async () => {
      const { c, p } = await ctx()
      for (const [slug, tool] of [['choices', 'New choice'], ['updates', 'New update'], ['files', 'New file'], ['tasks', 'New to-do']]) {
        await go(p, `/projects/${BEN}/${slug}`)
        const r = await oneRow(p, tool)
        ok(r.d !== undefined && r.d < 6 && !r.rowAbove, `${slug}: the switch and the view’s tools on one row, no row above`, JSON.stringify(r))
        if (slug === 'choices') await shot(p, '1-1440-choices')
      }
      const folder = one(`select f.id from lead_files f join projects p on p.lead_id = f.lead_id where p.id = '${BEN}' and f.kind = 'folder' and f.deleted_at is null limit 1`)
      if (folder) {
        await go(p, `/projects/${BEN}/files?folder=${folder}`)
        ok(await p.locator('[data-testid="project-views"]').count() === 1 && await p.locator('[data-testid="project-views-end"]').count() === 1, 'inside a folder the crumb takes the title’s place — the switch stands on the frame’s row, once')
      }
      await c.close()
      const t = await ctx(TOUCH(768, 1024))
      await go(t.p, `/projects/${BEN}/tasks`)
      const g = await t.p.evaluate(() => {
        const sw = document.querySelector('[data-testid="project-views"]')?.getBoundingClientRect()
        const grp = [...document.querySelectorAll('button')].find((b) => /^Grouped by/.test(b.textContent?.trim() ?? ''))?.getBoundingClientRect()
        return sw && grp ? { gap: grp.left - sw.right, dy: Math.abs(grp.top - sw.top) } : null
      })
      ok(g && g.dy < 8 && g.gap < 24, '768: "Grouped by …" stands right after the switch, on its line', JSON.stringify(g))
      await shot(t.p, '1-768-tasks')
      await t.c.close()
    })

    await step('2 · Schedule first’s Notes & logs draws its own title', async () => {
      const { c, p } = await ctx({ uh: true })
      await go(p, `/projects/${BEN}/notes`)
      const title = await p.locator('h2', { hasText: /^All notes & logs$/ }).count()
      const r = await p.evaluate(() => {
        const h = [...document.querySelectorAll('h2')].find((e) => e.textContent?.trim() === 'All notes & logs')
        const btn = [...document.querySelectorAll('button')].find((b) => /New note/.test(b.textContent ?? ''))   // (the Projects polish's landing 2026-11-26, a deliberate change) lane C's "+ New note ▾" leads with its glyph
        const bar = h?.parentElement
        return h && btn && bar ? { left: Math.round(h.getBoundingClientRect().left - bar.getBoundingClientRect().left), dy: Math.abs(h.getBoundingClientRect().top + h.offsetHeight / 2 - (btn.getBoundingClientRect().top + btn.offsetHeight / 2)) } : null
      })
      ok(title === 1 && r !== null && r.left < 4 && r.dy < 8, 'the toolbar starts with its title at its left edge, New note on its line', JSON.stringify({ title, r }))
      await shot(p, '2-uh-notes')
      await c.close()
    })

    await step('3 · D2 — the listing fits its frame at every desk width, no head cut', async () => {
      for (const [w, uhc] of [[1440, false], [1350, false], [1280, false], [1280, true], [1100, true], [1025, false]]) {
        const { c, p } = await ctx({ viewport: { width: w, height: 900 }, uh: uhc })
        await p.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('om.columns.projects')) localStorage.removeItem(k) } catch {} })
        await go(p, '/projects')
        const m = await p.evaluate(() => {
          const card = document.querySelector('[data-cols="projects"]')
          if (!card) return null
          const heads = [...card.querySelectorAll('[role="columnheader"] [class*="hLabel"]')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent)
          const cols = [...card.querySelectorAll('[role="columnheader"]')].map((e) => e.getAttribute('data-col'))
          return { fits: card.scrollWidth <= card.clientWidth + 1, over: !!card.getAttribute('data-overflow'), heads, cols }
        })
        ok(m && m.fits && !m.over && !m.heads.length, `${w}${uhc ? ' uh' : ''}: the default set fits, no head cut`, JSON.stringify(m))
        if (m) {
          ok(m.cols.includes('targetEnd') === (w >= 1350), `${w}: Target end ${w >= 1350 ? 'shows' : 'rests in Column settings'}`, m.cols.join())
          if (!uhc) ok(m.cols.includes('value') === (w >= 1220), `${w}: Contract value ${w >= 1220 ? 'shows' : 'rests in Column settings'}`, m.cols.join())
        }
        if (w === 1280 && !uhc) await shot(p, '3-1280-listing')
        await c.close()
      }
    })

    await step('4 · D2 — the house band draws nothing at rest where columns run under it; its plate under the pointer', async () => {
      const { c, p } = await ctx({ viewport: { width: 900, height: 900 } })
      await go(p, '/projects')
      const rest = await p.evaluate(() => {
        const row = document.querySelector('[data-cols="projects"] [role="row"][data-kb-row]')
        const head = document.querySelector('[data-cols="projects"] [role="row"]')
        return { over: !!document.querySelector('[data-cols="projects"]')?.getAttribute('data-overflow'), row: getComputedStyle(row, '::after').backgroundColor, rowShadow: getComputedStyle(row, '::after').boxShadow, head: getComputedStyle(head, '::after').backgroundColor }
      })
      ok(rest.over && /rgba\(0, 0, 0, 0\)|transparent/.test(rest.row) && rest.rowShadow === 'none' && /rgba\(0, 0, 0, 0\)|transparent/.test(rest.head), 'at rest: no plate, no shadow on a row or the head', JSON.stringify(rest))
      await shot(p, '4-900-rest')
      await p.locator('[data-cols="projects"] [role="row"][data-kb-row]').first().hover(); await p.waitForTimeout(300)
      const hov = await p.evaluate(() => { const row = document.querySelector('[data-cols="projects"] [role="row"][data-kb-row]'); return { bg: getComputedStyle(row, '::after').backgroundColor, sh: getComputedStyle(row, '::after').boxShadow } })
      ok(!/rgba\(0, 0, 0, 0\)|transparent/.test(hov.bg) && hov.sh !== 'none', 'under the pointer: the band’s plate and its shadow', JSON.stringify(hov))
      await shot(p, '4-900-hover')
      await c.close()
    })

    await step('5 · Workload — Members · Contractors leads the view’s own row', async () => {
      const { c, p } = await ctx()
      await go(p, '/projects?view=workload&of=members')
      ok(await p.locator('[data-testid="workload-caption"] [data-testid="workload-of"]').count() === 1, 'Members: the switch is the caption row’s first')
      await go(p, '/projects?view=workload&of=contractors')
      ok(await p.locator('[data-testid="contractors-tools"] [data-testid="workload-of"]').count() === 1, 'Contractors: the switch is the tools row’s first')
      await shot(p, '5-1440-contractors')
      await c.close()
    })

    await step('6 · a phone: the listing’s toolbar on one row, the switch with the chips; To-dos’ two views never cut', async () => {
      for (const w of [390, 320]) {
        const { c, p } = await ctx(TOUCH(w, 844))
        await go(p, '/projects')
        const r = await p.evaluate(() => {
          const pill = [...document.querySelectorAll('[data-testid="projects-workspace"] button')].find((b) => /projects ·/.test(b.textContent ?? ''))?.getBoundingClientRect()
          const filters = document.querySelector('[data-testid="projects-workspace"] button[aria-label^="Filters"]')?.getBoundingClientRect()
          return { inChips: !!document.querySelector('[data-testid="project-tiles"] [data-testid="projects-view"]'), dy: pill && filters ? Math.abs(pill.top - filters.top) : null, sideways: document.documentElement.scrollWidth > innerWidth + 1 }
        })
        ok(r.inChips && r.dy !== null && r.dy < 8 && !r.sideways, `${w}: one toolbar row; the view switch leads the chips’ line`, JSON.stringify(r))
        if (w === 390) await shot(p, '6-390-listing')
        await go(p, `/projects/${BEN}/tasks`)
        const cut = await p.evaluate(() => { const g = document.querySelector('[data-testid="project-views"] [role="radiogroup"]'); return g ? g.scrollWidth > g.parentElement.clientWidth + 1 : false })
        ok(!cut, `${w}: To-dos’ switch stands whole — or the pill takes its place`)
        if (w === 390) await shot(p, '6-390-tasks')
        await c.close()
      }
    })

    await step('7 · the Overview: wrapping captions, room for Activity, verbs in line, Client details clear of the rail, the hold’s words', async () => {
      const { c, p } = await ctx({ viewport: { width: 1280, height: 900 } })
      await go(p, `/projects/${BEN}`)
      const cut = await p.evaluate(() => [...document.querySelectorAll(':is([data-card="money"], [data-card="progress"]) [class*="till"]')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))
      ok(!cut.length, '1280: no caption cut in Progress or Payments', cut.join(' | '))
      const act = await p.evaluate(() => Math.min(...[...document.querySelectorAll('[data-card="recent-activity"] [class*="text"]')].map((e) => e.getBoundingClientRect().width)))
      ok(act >= 150, '1280: Recent activity’s events keep 150 or more', String(act))
      await shot(p, '7-1280-overview')
      await c.close()
      const d = await ctx()
      await go(d.p, `/projects/${BEN}`)
      const ends = await d.p.evaluate(() => [...document.querySelectorAll('[data-card="needs"] [data-row-actions] button:not([aria-haspopup])')].filter((b) => b.getClientRects().length).map((b) => Math.round(b.closest('[data-row-actions]').getBoundingClientRect().right)))
      ok(ends.length >= 3 && Math.max(...ends) - Math.min(...ends) <= 2, '1440: the Needs card’s verbs end on one line', ends.join())
      /* Client details from the title's name opens under the name — never over the rail (at 1440 it stood at the screen's left edge, x 16) —
         (round 15 2026-11-27, a deliberate change — call 11) the name is a door on every tab but the standard Overview's: read on Payments */
      await go(d.p, `/projects/${BEN}/money`)
      await d.p.locator('h1 [data-testid="project-client-door"]').click(); await d.p.waitForTimeout(700)
      const pop = await d.p.evaluate(() => { const e = document.querySelector('[data-testid="client-details-popup"]'); const page = document.querySelector('[data-testid="project-page"]'); return e && page ? { left: e.getBoundingClientRect().left, page: page.getBoundingClientRect().left } : null })
      ok(pop && pop.left >= pop.page, 'Client details opens clear of the rail', JSON.stringify(pop))
      await shot(d.p, '7-1440-client-details')
      await d.p.keyboard.press('Escape')
      await go(d.p, `/projects/${AISHA}`)
      const hold = await d.p.locator('[data-testid="need-hold"]').first().innerText().catch(() => '')
      const year = String(new Date().getFullYear()).slice(2)
      ok(/On hold since \d+ [A-Z][a-z]{2}/.test(hold) && !hold.includes(`’${year}`), 'the hold’s row says its days without this year’s year', hold.slice(0, 80))
      await d.c.close()
    })

    await step('8 · the Maison AI button never rests over the Create strip; a phone’s Meetings glyphs keep the right end under the pill', async () => {
      /* at a desk the strip ends the button's clearance above the screen's foot: at 1280 × 800 its ninth link (3D) reached under the button, which
         slid half out of the window for good (REG-4865's edge) — and at 1440 × 900 */
      for (const [w, h] of [[1280, 800], [1440, 900], [1440, 1024]]) {
        const d = await ctx({ viewport: { width: w, height: h } })
        await go(d.p, `/projects/${BEN}`)
        const r = await d.p.evaluate(() => {
          const fab = document.querySelector('[class*="maison-fab-module"][class*="wrap"]'); const f = fab?.getBoundingClientRect()
          const links = [...document.querySelectorAll('aside[aria-label="Create"] [class*="glyphs"] button, aside[aria-label="Create"] [class*="glyphs"] a')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect())
          const under = links.filter((q) => f && q.bottom > f.top && q.top < f.bottom && q.right > f.left && q.left < f.right).length
          return { aside: fab?.getAttribute('data-aside') ?? null, inView: f ? f.right <= innerWidth : false, under, last: links.length ? Math.round(links[links.length - 1].bottom) : 0, top: f ? Math.round(f.top) : 0, links: links.length }
        })
        ok(r.links >= 8 && r.under === 0 && r.aside === null && r.inView, `${w} × ${h}: every Create link ends above the button (the last at ${r.last}, the button at ${r.top}), the button whole in the window`, JSON.stringify(r))
        if (w === 1280) await shot(d.p, '8-1280x800-strip')
        await d.c.close()
      }
      const m = await ctx(TOUCH(390, 844))
      await go(m.p, `/projects/${BEN}/meetings`)
      const g = await m.p.evaluate(() => {
        const pill = document.querySelector('[data-project-views][data-pill]'); const bar = pill?.parentElement
        const glyphs = bar ? [...bar.querySelectorAll('[class*="icon-button-module"][class*="btn"]')].filter((e) => e.getClientRects().length && !pill.contains(e)) : []
        const ys = glyphs.map((e) => Math.round(e.getBoundingClientRect().top)); const right = glyphs.length ? Math.max(...glyphs.map((e) => e.getBoundingClientRect().right)) : 0
        return { alone: pill?.hasAttribute('data-alone') ?? false, n: glyphs.length, oneLine: new Set(ys).size === 1, right: Math.round(right), barRight: bar ? Math.round(bar.getBoundingClientRect().right) : 0 }
      })
      /* (the Projects polish's landing 2026-11-26, a deliberate change) lane C's Meetings toolbar on a phone: search and + ride the view pill's line,
         the Show pill and the list's ⋮ share line 2 — every glyph inside the row, none past its right end */
      const g2 = await m.p.evaluate(() => {
        const pill = document.querySelector('[data-project-views][data-pill]'); const bar = pill?.parentElement
        const pr = pill?.getBoundingClientRect(); const br = bar?.getBoundingClientRect()
        const glyphs = bar ? [...bar.querySelectorAll('[class*="icon-button-module"][class*="btn"]')].filter((e) => e.getClientRects().length && !pill.contains(e)).map((e) => e.getBoundingClientRect()) : []
        const onPillLine = glyphs.filter((q) => pr && Math.abs((q.top + q.bottom) / 2 - (pr.top + pr.bottom) / 2) < 8).length
        return { n: glyphs.length, onPillLine, inside: br ? glyphs.every((q) => q.right <= br.right + 1 && q.left >= br.left - 1) : false }
      })
      /* …two states: while a Show pill stands (something waits — a meeting needing notes) lane C's line 2 holds it with ⋮ and search and + ride the view
         pill's line; with no Show pill the three glyphs don't fit beside the view pill at 390, so they sit together at the row's right end under it
         (lane P's `data-alone` measure) */
      const show = await m.p.locator('[data-testid="meetings-show"], button:has-text("Show:")').count()
      ok(g2.n >= 2 && g2.inside && (show ? g2.onPillLine >= 2 : (g.oneLine && Math.abs(g.right - g.barRight) <= 2)), `390: Meetings’ glyphs ${show ? 'search and + ride the view pill’s line' : 'together at the row’s right end under the pill'}, every glyph inside the row`, JSON.stringify({ show, ...g, ...g2 }))
      await shot(m.p, '8-390-meetings')
      await m.c.close()
    })

    ok(!errs.length, 'no page errors', errs.slice(0, 4).join(' · '))
  } finally {
    ok(one(`select count(*) || ':' || coalesce(max(updated_at), '') from projects`) === before, 'the projects are as they were')
    await browser.close()
    console.log(`\npp14: ${pass} ✓ · ${fail} ✗`)
    process.exit(fail ? 1 : 0)
  }
})()
