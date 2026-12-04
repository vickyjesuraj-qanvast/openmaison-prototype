// The calm Dashboard (2026-11-21 — Vicky: "Go for dashboard and quotes"; Urban Home's U-47 "they can customise, move here, move there"; the
// drawings ds-arr-calm.png · ds-g-calm.png in the report's tab "7 · Dashboard"). One block per rule, each asserting it by real presses:
//  A · Arrange cards      the page's ⋮ › Arrange cards: the bar (its glyph, "Arrange your Dashboard · drag a card to move it, between the two
//                         columns too", Reset greyed while the page is in the studio's order, Done the page's ONE filled button) and a grip on every
//                         card of the columns — none on the greeting or the Pulse figures; at a desk each grip in the 24 gutter left of its card
//  D · a drag             within a column (Projects above Pipeline) and across (Pipeline to the left column's top): the clone follows the pointer,
//                         the card's own place dims and moves, the other cards make room; Escape mid-drag puts it back
//  K · Done keeps it      Done leaves the mode (no bar, no grip); a reload keeps the order; the record holds it (`dashboard_prefs.columns`); the
//                         loader's ghost draws it (the streamed page, read before its script runs); Escape leaves the mode too
//  M · per member         Germaine (Designer) has the studio's order while Dane has his; she arranges hers, his stays his
//  R · Reset + Undo       the studio's order back (the record's order gone), Undo puts his back
//  U · the ⋮ moves        Move up · Move down · Move to the other column, each only where it acts (Pipeline first: no Move up); one press moves it
//                         with Undo; Needs your attention's ⋮ at a desk holds its moves
//  B · the keyboard grip  Space lifts (said in the live region, aria-pressed), ↓ moves, → takes it to the other column, Escape puts it back,
//                         Space puts it down (kept), Escape with nothing held leaves the mode
//  P · a phone            390 touch: one column; a card's ⋮ has Move up / Move down and no Move to the other column; Move down with Undo; the
//                         one column's order is the record's `line`; the bar without "between the two columns too"; no sideways scroll
//  F · a finger           a real touch drag (the browser's touch events) moves a card in a phone's one column, kept as its `line`
//  T · 1024               a tablet held sideways (a mouse): two columns, the grips before the titles
//  G · grey tiles         every Needs row's glyph tile is the surface's variant grey with the secondary ink (a late one stays red); the verb purple
//  N · nothing else moved at rest in the studio's order, after arranging and Reset, every card stands where it stood
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every value it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-cdash.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-cdash.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 600) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url = '/dashboard', ms = 1500) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await page.locator('[data-testid="dashboard"]').first().waitFor({ timeout: 20000 }).catch(() => {}); await settle(page, ms) }
const shot = (page, name, full = false) => page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full }).catch(() => {})
const youAre = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end`)
const prefsOf = (id) => { const v = sql(`select coalesce(dashboard_prefs, '') from members where id='${id}'`); return v ? JSON.parse(v) : {} }

const PAGE = '[data-testid="dashboard"]'
/* the cards in each column, top to bottom, as drawn (an empty slot is not a card) */
const columns = (p) => p.evaluate((root) => {
  const page = document.querySelector(root)
  const col = (i) => [...(page?.querySelector('[class*="grid"]')?.children[i]?.children ?? [])].filter((el) => el.matches('[data-slot]') && el.getBoundingClientRect().height > 0).map((el) => el.getAttribute('data-slot'))
  return { act: col(0), glance: col(1) }
}, PAGE)
/* the one column's order as the eye reads it (CSS order), top to bottom */
const lineOf = (p) => p.evaluate((root) => [...document.querySelectorAll(`${root} [data-card-slot]`)].filter((el) => el.getBoundingClientRect().height > 0)
  .map((el) => ({ k: el.getAttribute('data-slot'), y: el.getBoundingClientRect().top })).sort((a, b) => a.y - b.y).map((x) => x.k), PAGE)
const boxes = (p) => p.evaluate((root) => Object.fromEntries([...document.querySelectorAll(`${root} [data-slot]`)].filter((el) => el.getBoundingClientRect().height > 0)
  .map((el) => { const r = el.getBoundingClientRect(); return [el.getAttribute('data-slot'), [Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)]] })), PAGE)
const filledPrimaries = (p) => p.evaluate((root) => {
  const probe = document.createElement('span'); probe.style.color = 'var(--om-color-primary-default)'; document.body.appendChild(probe)
  const purple = getComputedStyle(probe).color; probe.remove()
  return [...document.querySelectorAll(`${root} button, ${root} a`)].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).backgroundColor === purple }).map((el) => (el.textContent || el.getAttribute('aria-label') || '').trim())
}, PAGE)
const snack = async (p) => (await p.locator('[data-om-snackbar]').allInnerTexts()).join(' | ')
const undo = async (p) => { await p.locator('[data-om-snackbar] button', { hasText: 'Undo' }).first().click(); await settle(p, 900) }
const pageMenu = async (p) => { await p.getByTestId('page-menu').click(); await p.waitForTimeout(350) }
const arrange = async (p) => { await pageMenu(p); await p.getByTestId('page-arrange').locator('[role="menuitem"]').first().click(); await p.waitForTimeout(500) }
const center = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }
/** drag a card by its grip to (x, y) in the window, in steps; `before` runs with the mouse still down */
const drag = async (p, card, to, before) => {
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200)
  const g = await center(p.getByTestId(`grip-${card}`))
  await p.mouse.move(g.x, g.y); await p.mouse.down()
  await p.mouse.move(g.x + 6, g.y + 6, { steps: 3 })
  const target = typeof to === 'function' ? await to() : to
  await p.mouse.move(target.x, target.y, { steps: 14 }); await p.waitForTimeout(450)
  if (before) await before()
  await p.mouse.up(); await p.waitForTimeout(900)
}
const slotBox = async (p, k) => p.locator(`${PAGE} [data-slot="${k}"]`).boundingBox()

;(async () => {
  const people = JSON.parse(sql(`select json_group_array(json_object('id', id, 'you', is_you, 'prefs', dashboard_prefs)) from members`))
  const browser = await chromium.launch()
  const errors = []
  const ctxOf = (w, h, touch = false) => browser.newContext({ viewport: { width: w, height: h }, ...(touch ? { isMobile: true, hasTouch: true } : {}) })
  try {
    /* a clean start: Dane, his page in the studio's order */
    sql(`update members set dashboard_prefs = null where id in ('dane', 'germaine')`)
    youAre('dane')
    const ctx = await ctxOf(1440, 1300)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
    await go(p)
    const restCols = await columns(p), restBoxes = await boxes(p)

    await step('G · the Needs rows’ tiles are grey, the verb purple', async () => {
      const tiles = await p.evaluate((root) => {
        const tok = (v, prop) => { const s = document.createElement('span'); s.style[prop] = `var(${v})`; document.body.appendChild(s); const c = getComputedStyle(s)[prop]; s.remove(); return c }
        const grey = tok('--om-color-surface-variant', 'backgroundColor'), ink = tok('--om-color-on-surface-secondary', 'color'), purple = tok('--om-color-primary-default', 'color')
        const rows = [...document.querySelectorAll(`${root} [data-inbox-row]`)]
        return { grey, ink, purple, rows: rows.map((r) => { const g = r.querySelector('[data-tone-row] [aria-hidden] , [aria-hidden][data-tone]') ?? r.querySelector('[data-tone]'); const v = r.querySelector('[data-row-actions] button'); return { tone: g?.getAttribute('data-tone'), bg: g ? getComputedStyle(g).backgroundColor : null, fg: g ? getComputedStyle(g).color : null, verb: v ? getComputedStyle(v).color : null } }) }
      }, PAGE)
      ok(tiles.rows.length > 0, `Needs your attention draws rows (${tiles.rows.length})`)
      /* (r19 2026-12-03, a deliberate change — REG-8191) an approval's tile wears the approval tone's disc (the yellow), never the grey */
      const calm = tiles.rows.filter((r) => r.tone !== 'late' && r.tone !== 'ok'), oks = tiles.rows.filter((r) => r.tone === 'ok')
      ok(calm.length + oks.length > 0 && calm.every((r) => r.bg === tiles.grey && r.fg === tiles.ink) && oks.every((r) => r.bg !== tiles.grey),   /* the band may fill the card's first rows: the approvals alone then */ 'every row’s glyph tile: the surface-variant grey with the secondary ink — an approval’s the approval disc (r19 2026-12-03, a deliberate change)', [...calm.slice(0, 2), ...oks.slice(0, 1)])
      ok(tiles.rows.filter((r) => r.tone === 'late').every((r) => r.bg !== tiles.grey), 'a late row’s tile stays red (S-05)')
      ok(tiles.rows.filter((r) => r.verb).every((r) => r.verb === tiles.purple), 'each row’s one verb stays purple')
      ok((await filledPrimaries(p)).length === 0, 'at rest no filled primary on the page', await filledPrimaries(p))
      await shot(p, 'cdash-1440-dane-rest')
    })

    await step('A · Arrange cards: the bar, Reset, Done, the grips', async () => {
      await pageMenu(p)
      ok(await p.getByTestId('page-arrange').count() === 1 && /Arrange cards/.test(await p.getByTestId('page-arrange').innerText()), 'the page ⋮ has “Arrange cards”')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      await arrange(p)
      const bar = p.getByTestId('arrange-bar')
      ok(await bar.count() === 1, 'the bar shows')
      const words = (await bar.innerText()).replace(/\s+/g, ' ')
      ok(/Arrange your Dashboard · drag a card to move it, between the two columns too/.test(words), 'its sentence', words)
      ok(await p.evaluate(() => document.activeElement?.getAttribute('data-testid')) === 'arrange-bar', 'the bar takes the focus')
      const reset = p.getByTestId('arrange-reset')
      ok(await reset.isDisabled(), 'Reset is greyed while the page is in the studio’s order')
      const filled = await filledPrimaries(p)
      ok(filled.length === 1 && filled[0] === 'Done', 'Done is the page’s one filled button', filled)
      const grips = await p.locator(`${PAGE} [data-testid^="grip-"]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-grip')))
      const cards = [...restCols.act, ...restCols.glance]
      ok(cards.every((k) => grips.includes(k)) && grips.length === cards.length, 'a grip on every card of the columns', { grips, cards })
      ok(await p.locator(`${PAGE} [data-slot="pulse"] [data-grip], ${PAGE} [data-slot="greeting"] [data-grip]`).count() === 0, 'none on the greeting or the Pulse figures')
      const gutter = await p.evaluate((root) => [...document.querySelectorAll(`${root} [data-grip]`)].map((g) => { const card = g.closest('section'); return Math.round(card.getBoundingClientRect().left - g.getBoundingClientRect().right) }), PAGE)
      ok(gutter.every((d) => d >= 0 && d <= 4), 'at a desk each grip sits in the gutter just left of its card', gutter)
      await shot(p, 'cdash-1440-dane-arrange')
    })

    await step('D · a drag within the right column, then across', async () => {
      /* Projects above Pipeline */
      let mid = null
      await drag(p, 'projects', async () => { const b = await slotBox(p, 'pipeline'); return { x: b.x - 12, y: b.y + 12 } }, async () => {
        mid = { cols: await columns(p), lifted: await p.locator(`${PAGE} [data-slot][data-lifted]`).getAttribute('data-slot').catch(() => null), clone: await p.locator('[class*="lift"]').count() }
        await shot(p, 'cdash-1440-dane-dragging')
      })
      ok(mid?.clone === 1, 'a clone follows the pointer while the card is out')
      ok(mid?.lifted === 'projects' && mid.cols.glance[0] === 'projects', 'its own place dims and moves ahead of Pipeline as the pointer passes (the others make room)', mid)
      let c = await columns(p)
      ok(c.glance.join() === 'projects,pipeline,team' && c.act.join() === restCols.act.join(), 'dropped: Projects first in the right column', c)
      ok(await p.locator('[class*="lift"]').count() === 0, 'the clone settled and went')
      ok(JSON.stringify(prefsOf('dane').columns) === JSON.stringify({ act: restCols.act.concat(['site'].filter((k) => !restCols.act.includes(k))), glance: ['projects', 'pipeline', 'team'] }) || (prefsOf('dane').columns?.glance ?? []).join() === 'projects,pipeline,team', 'kept on his record at once', prefsOf('dane'))
      /* Pipeline across, to the left column's top */
      await drag(p, 'pipeline', async () => { const n = await slotBox(p, 'needs'); return { x: n.x - 12, y: n.y + 12 } })
      c = await columns(p)
      ok(c.act[0] === 'pipeline' && !c.glance.includes('pipeline'), 'across: Pipeline heads the left column', c)
      ok((prefsOf('dane').columns?.act ?? [])[0] === 'pipeline', 'the record holds it', prefsOf('dane').columns)
      /* Escape mid-drag puts it back */
      const before = await columns(p)
      const g = await center(p.getByTestId('grip-team'))
      await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(g.x - 300, g.y - 200, { steps: 10 }); await p.waitForTimeout(300)
      await p.keyboard.press('Escape'); await p.waitForTimeout(900); await p.mouse.up(); await p.waitForTimeout(300)
      ok(JSON.stringify(await columns(p)) === JSON.stringify(before), 'Escape mid-drag puts the card back', await columns(p))
      ok(await p.getByTestId('arrange-bar').count() === 1, '…and the page stays in Arrange cards')
    })

    const danes = await columns(p)
    await step('K · Done keeps it — a reload, the record, the ghost; Escape leaves too', async () => {
      await p.getByTestId('arrange-done').click(); await p.waitForTimeout(500)
      ok(await p.getByTestId('arrange-bar').count() === 0 && await p.locator(`${PAGE} [data-grip]`).count() === 0, 'Done: no bar, no grips')
      ok(await p.evaluate(() => document.activeElement?.getAttribute('data-testid')) === 'page-menu', 'the focus goes back to the page ⋮')
      await go(p)
      ok(JSON.stringify(await columns(p)) === JSON.stringify(danes), 'a reload keeps his order', await columns(p))
      /* the loader's ghost (the streamed page before its script swaps it in) draws his order */
      const nojs = await browser.newContext({ viewport: { width: 1440, height: 1300 }, javaScriptEnabled: false })
      const q = await nojs.newPage()
      await q.goto(BASE + '/dashboard', { waitUntil: 'load' }).catch(() => {})
      await q.waitForTimeout(800)
      const ghost = await q.evaluate(() => {
        const g = [...document.querySelectorAll('[aria-hidden="true"] [class*="grid"]')].find((el) => el.getBoundingClientRect().height > 0)
        const col = (i) => [...(g?.children[i]?.children ?? [])].map((el) => el.getAttribute('data-slot'))
        return { act: col(0), glance: col(1) }
      })
      ok(ghost.act.join() === danes.act.join() && ghost.glance.join() === danes.glance.join(), 'the loader’s ghost draws his order', { ghost, danes })
      await shot(q, 'cdash-1440-dane-ghost')
      await nojs.close()
      await arrange(p)
      await p.mouse.move(700, 8); await p.keyboard.press('Escape'); await p.waitForTimeout(500)
      ok(await p.getByTestId('arrange-bar').count() === 0, 'Escape leaves the mode')
    })

    await step('M · per member: Germaine has the studio’s order, then her own; his stays his', async () => {
      youAre('germaine')
      await go(p)
      const hers = await columns(p)
      ok(hers.act[0] === 'needs' && hers.glance.join() === 'projects', 'Germaine (Designer): the studio’s order for her cards', hers)
      ok(await p.locator(`${PAGE} [data-slot="pipeline"], ${PAGE} [data-slot="team"]`).count() === 0, 'no card her role doesn’t hold is placed')
      await shot(p, 'cdash-1440-germaine-rest')
      await arrange(p)
      await drag(p, 'projects', async () => { const n = await slotBox(p, 'needs'); return { x: n.x - 12, y: n.y + 12 } })
      const after = await columns(p)
      ok(after.act[0] === 'projects', 'she moves Projects to the left column’s top', after)
      await shot(p, 'cdash-1440-germaine-arrange')
      await p.getByTestId('arrange-done').click(); await p.waitForTimeout(400)
      ok((prefsOf('germaine').columns?.act ?? [])[0] === 'projects', 'kept on her record', prefsOf('germaine'))
      ok(JSON.stringify(prefsOf('dane').columns?.act ?? []).includes('pipeline'), 'Dane’s record untouched')
      youAre('dane')
      await go(p)
      ok(JSON.stringify(await columns(p)) === JSON.stringify(danes), 'back as Dane: his order', await columns(p))
    })

    await step('R · Reset puts the studio’s order back, with Undo', async () => {
      await arrange(p)
      ok(!(await p.getByTestId('arrange-reset').isDisabled()), 'Reset is live once the order is his own')
      await p.getByTestId('arrange-reset').click(); await p.waitForTimeout(1000)
      ok(JSON.stringify(await columns(p)) === JSON.stringify(restCols), 'the studio’s order is back', await columns(p))
      ok(!('columns' in prefsOf('dane')), 'the record’s own order is gone', prefsOf('dane'))
      ok(/back in the studio’s order/.test(await snack(p)), 'the snackbar says so', await snack(p))
      await undo(p)
      ok(JSON.stringify(await columns(p)) === JSON.stringify(danes), 'Undo puts his order back', await columns(p))
      ok((prefsOf('dane').columns?.act ?? [])[0] === 'pipeline', '…on the record too', prefsOf('dane'))
      await p.getByTestId('arrange-reset').click(); await p.waitForTimeout(900)
      await p.getByTestId('arrange-done').click(); await p.waitForTimeout(400)
    })

    await step('N · nothing else moved: in the studio’s order every card stands where it stood', async () => {
      await go(p)
      const now = await boxes(p)
      const moved = Object.keys(restBoxes).filter((k) => JSON.stringify(restBoxes[k]) !== JSON.stringify(now[k]))
      ok(moved.length === 0, 'greeting, Pulse and every card at their places', moved.map((k) => [k, restBoxes[k], now[k]]))
    })

    await step('U · the ⋮ moves, with Undo', async () => {
      await p.getByTestId('menu-pipeline').click(); await p.waitForTimeout(350)
      ok(await p.getByTestId('move-up-pipeline').count() === 0, 'Pipeline heads its column: no Move up')
      ok(await p.getByTestId('move-down-pipeline').count() === 1 && await p.getByTestId('move-other-pipeline').count() === 1, 'Move down and Move to the other column')
      await shot(p, 'cdash-1440-dane-card-menu')
      await p.getByTestId('move-down-pipeline').locator('[role="menuitem"]').click(); await p.waitForTimeout(900)
      let c = await columns(p)
      ok(c.glance.join() === 'projects,pipeline,team', 'Move down: Pipeline after Projects', c)
      ok(/Pipeline moved down/.test(await snack(p)), 'the snackbar says it, with Undo', await snack(p))
      ok(await p.evaluate(() => document.activeElement?.getAttribute('data-testid')) === 'menu-pipeline', 'the focus stays on the card’s ⋮')
      await undo(p)
      ok(JSON.stringify(await columns(p)) === JSON.stringify(restCols), 'Undo puts it back', await columns(p))
      await p.getByTestId('menu-day').click(); await p.waitForTimeout(350)
      await p.getByTestId('move-other-day').locator('[role="menuitem"]').click(); await p.waitForTimeout(900)
      c = await columns(p)
      ok(c.glance[1] === 'day' && !c.act.includes('day'), 'Move to the other column: Your day takes the same place on the right', c)
      ok((prefsOf('dane').columns?.glance ?? []).includes('day'), 'kept on the record')
      await undo(p)
      ok(JSON.stringify(await columns(p)) === JSON.stringify(restCols) && !('columns' in prefsOf('dane')), 'Undo: the studio’s order, the record’s order gone again', prefsOf('dane'))
      await p.locator(`${PAGE} [data-card="needs"] section`).first().hover()
      ok(await p.getByTestId('menu-needs').count() === 1, 'Needs your attention has a ⋮ at a desk now (its moves)')
      await p.getByTestId('menu-needs').click(); await p.waitForTimeout(350)
      ok(await p.getByTestId('move-up-needs').count() === 0 && await p.getByTestId('move-down-needs').count() === 1 && await p.getByTestId('hide-needs').count() === 0, 'its ⋮: Move down · Move to the other column, never Hide')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
    })

    await step('B · the keyboard grip', async () => {
      await arrange(p)
      const grip = p.getByTestId('grip-day')
      await grip.focus(); await p.keyboard.press('Space'); await p.waitForTimeout(300)
      ok(await grip.getAttribute('aria-pressed') === 'true', 'Space lifts it (aria-pressed)')
      ok(/Your day picked up, left column, 2 of 3/.test(await p.getByTestId('arrange-said').innerText()), 'the live region says it', await p.getByTestId('arrange-said').innerText())
      await p.keyboard.press('ArrowDown'); await p.waitForTimeout(500)
      ok((await columns(p)).act.join() === 'needs,site,day', '↓ moves it down', await columns(p))
      ok(/left column, 3 of 3/.test(await p.getByTestId('arrange-said').innerText()), '…and says where', await p.getByTestId('arrange-said').innerText())
      await shot(p, 'cdash-1440-dane-keyboard-held')
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(600)
      ok((await columns(p)).glance.includes('day'), '→ takes it to the other column', await columns(p))
      ok(await p.evaluate(() => document.activeElement?.getAttribute('data-grip')) === 'day', 'its grip keeps the focus across columns')
      await p.keyboard.press('Escape'); await p.waitForTimeout(600)
      ok(JSON.stringify(await columns(p)) === JSON.stringify(restCols), 'Escape puts it back where it was lifted', await columns(p))
      ok(/put back/.test(await p.getByTestId('arrange-said').innerText()) && await p.getByTestId('arrange-bar').count() === 1, '…says so, and the page stays in Arrange cards')
      await p.getByTestId('grip-day').focus(); await p.keyboard.press('Space'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Space'); await p.waitForTimeout(700)
      ok((await columns(p)).act.join() === 'needs,site,day' && (prefsOf('dane').columns?.act ?? []).join() === 'needs,site,day', 'Space puts it down — kept on the record', prefsOf('dane'))
      await p.keyboard.press('Escape'); await p.waitForTimeout(500)
      ok(await p.getByTestId('arrange-bar').count() === 0, 'Escape with nothing held leaves the mode')
      await arrange(p); await p.getByTestId('arrange-reset').click(); await p.waitForTimeout(700); await p.getByTestId('arrange-done').click(); await p.waitForTimeout(300)
    })
    await ctx.close()

    await step('T · 1024 held sideways (a mouse): two columns, the grips before the titles', async () => {
      const t = await (await ctxOf(1024, 768)).newPage()
      t.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
      await go(t)
      const c = await columns(t)
      ok(c.act.length > 0 && c.glance.length > 0, 'two columns', c)
      await arrange(t)
      const inside = await t.evaluate((root) => [...document.querySelectorAll(`${root} [data-grip]`)].map((g) => { const card = g.closest('section').getBoundingClientRect(), r = g.getBoundingClientRect(); return r.left >= card.left && r.right <= card.right }), PAGE)
      ok(inside.length > 0 && inside.every(Boolean), 'each grip inside its card’s head, before the title', inside)
      ok(/between the two columns too/.test(await t.getByTestId('arrange-bar').innerText()), 'the bar’s sentence names the two columns')
      await shot(t, 'cdash-1024-dane-arrange')
      await t.getByTestId('arrange-done').click()
      await t.context().close()
    })

    await step('P · 390 a phone: one column, Move up / Move down only, the one column’s own order', async () => {
      const m = await (await ctxOf(390, 844, true)).newPage()
      m.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
      await go(m)
      const line0 = await lineOf(m)
      ok(line0[0] === 'needs' && line0[1] === 'day', 'the studio’s one-column order', line0)
      await m.getByTestId('menu-day').click(); await m.waitForTimeout(500)
      ok(await m.getByTestId('move-up-day').count() === 1 && await m.getByTestId('move-down-day').count() === 1, 'Your day’s ⋮: Move up and Move down')
      ok(await m.getByTestId('move-other-day').count() === 0, 'no Move to the other column on one column')
      await shot(m, 'cdash-390-dane-card-menu')
      await m.getByTestId('move-down-day').locator('[role="menuitem"]').click(); await m.waitForTimeout(1000)
      const line1 = await lineOf(m)
      ok(line1.indexOf('day') === 2 && line1[1] === line0[2], 'Move down: Your day after the card below it', line1)
      ok(Array.isArray(prefsOf('dane').line) && !('columns' in prefsOf('dane')), 'kept as the one column’s order (`line`), the desk’s columns untouched', prefsOf('dane'))
      ok(/Your day moved down/.test(await snack(m)), 'with Undo', await snack(m))
      await undo(m)
      ok(JSON.stringify(await lineOf(m)) === JSON.stringify(line0) && !('line' in prefsOf('dane')), 'Undo puts it back', prefsOf('dane'))
      await arrange(m)
      ok(JSON.stringify(await lineOf(m)) === JSON.stringify(line0), 'arranging keeps the one column’s order', await lineOf(m))
      const tops = await m.evaluate((root) => Object.fromEntries(['greeting', 'arrange'].map((k) => [k, document.querySelector(`${root} [data-slot="${k}"]`)?.getBoundingClientRect().top ?? null])), PAGE)
      const first = (await m.locator(`${PAGE} [data-slot="${line0[0]}"]`).boundingBox())?.y ?? -1, pulse = (await m.locator(`${PAGE} [data-slot="pulse"]`).boundingBox())?.y ?? -1
      ok(tops.arrange !== null && tops.greeting < tops.arrange && tops.arrange < first && first < pulse, 'the bar stands between the greeting and the first card (Pulse after it, as at rest)', { ...tops, first, pulse })
      const words = (await m.getByTestId('arrange-bar').innerText()).replace(/\s+/g, ' ')
      ok(/drag a card to move it/.test(words) && !/two columns/.test(words), 'the bar on one column: no “between the two columns too”', words)
      ok(await m.locator(`${PAGE} [data-grip]`).count() === line0.length, 'a grip on every card')
      ok(!(await m.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)), 'no sideways scroll')
      const btns = await m.locator('[data-testid="arrange-reset"], [data-testid="arrange-done"]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
      ok(btns.every((h) => h >= 44), 'Reset and Done at a finger’s 44', btns)
      await shot(m, 'cdash-390-dane-arrange')
      await m.getByTestId('arrange-done').click()
      await m.context().close()
    })

    await step('F · a finger drags a card in the one column (a real touch, through the browser’s own touch events)', async () => {
      const c = await ctxOf(390, 1100, true)
      const m = await c.newPage()
      m.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
      await go(m)
      const line0 = await lineOf(m)
      await arrange(m)
      const dTop = await m.evaluate((root) => document.querySelector(`${root} [data-slot="day"]`).getBoundingClientRect().top + scrollY, PAGE)
      await m.evaluate((y) => window.scrollTo(0, y - 120), dTop); await m.waitForTimeout(500)
      const g = await m.getByTestId('grip-projects').boundingBox(), d = await m.locator(`${PAGE} [data-slot="day"]`).boundingBox()
      const cdp = await c.newCDPSession(m)
      const at = (x, y) => [{ x, y, id: 1 }]
      const x0 = g.x + g.width / 2, y0 = g.y + g.height / 2, ty = d.y + 20
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(x0, y0) })
      for (let i = 1; i <= 15; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(x0, y0 + ((ty - y0) * i) / 15) }); await m.waitForTimeout(30) }
      await m.waitForTimeout(500)
      ok(await m.locator(`${PAGE} [data-slot][data-lifted]`).getAttribute('data-slot').catch(() => null) === 'projects', 'the finger lifts Projects (the page doesn’t scroll under it)')
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await m.waitForTimeout(1200)
      const line1 = await lineOf(m)
      ok(line1.indexOf('projects') === line0.indexOf('day') && line1.indexOf('day') === line0.indexOf('day') + 1, 'dropped above Your day', line1)
      ok((prefsOf('dane').line ?? []).join() === line1.join(), 'kept as his one column’s order', prefsOf('dane'))
      await m.getByTestId('arrange-reset').click(); await m.waitForTimeout(900)
      ok(JSON.stringify(await lineOf(m)) === JSON.stringify(line0) && !('line' in prefsOf('dane')), 'Reset: the studio’s one column again')
      await c.close()
    })

    await step('the pure rules (cdash-pure.mts)', async () => {
      const REPO = path.resolve(__dirname, '../../..')
      let out = ''
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/calm-dashboard-2026-11-21/cdash-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? e.message) }
      ok(/all ok/.test(out), 'cdash-pure: all ok', out.slice(-400))
    })
    ok(errors.length === 0, 'no page errors', errors)
  } finally {
    for (const m of people) sql(`update members set is_you = ${m.you}, dashboard_prefs = ${m.prefs === null ? 'null' : `'${String(m.prefs).replace(/'/g, "''")}'`} where id = '${m.id}'`)
    await browser.close()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
