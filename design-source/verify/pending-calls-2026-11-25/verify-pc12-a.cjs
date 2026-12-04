// Vicky's pending calls (2026-11-25) — lane A: how a list shows a record's state, the number tile, and the parked pair's band. His picks on the
// page "Pending calls, 25 Nov": R10-1 "Chips on every list", R10-6 / R10-3 / R10-26 "as recommended". One block per call, each asserting the rule
// as built:
//  R10-1 · a state is the outlined DS Tag on every list — the Leads listing's Stage cell (and a phone's card), Apps › Quotes and Contracts' Status,
//          Meeting Copilot's state — each in its kind's tone map (the same meaning, the same colour); the chip sits where the words were, the press
//          and the menu as before, its chevron resting with a mouse; the longest state ("WAITING FOR APPROVAL", "WAITING FOR SIGNATURE", "QUOTE
//          SENT") whole in its column at 1440, 1280 and on a touch tablet
//  R10-6 · "On hold" wherever the stored "On Hold" is shown — the chip, the stage menu, the scope pill, the lead's header, In stage, Settings'
//          reasons card — the stored name and the address unchanged (`?scope=on-hold`)
//  R10-3 · one number tile: the report tiles (Company › Reports) are the Projects listing's white bordered tile — same fill, hairline, padding and
//          figure size — their trend chip inside; no figure runs out of its tile at 1440 · 1280 · 1024 · 768 · 390 · 320
//  R10-26 · every table with parked row actions ends its rows on the band that holds the visible right edge (sticky, the row's fill) — the Leads
//          listing, Quotes, Contracts, Meetings, Members, Projects, To-dos — and a hovered row's pair covers no value on Apps › Quotes at 1440
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes (a quote's and a contract's status, for the widest
// words) is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-pc12-a.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-pc12-a.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 600) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1600) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const away = async (page) => { await page.mouse.move(720, 8); await page.evaluate(() => document.activeElement?.blur?.()); await page.waitForTimeout(450) }
const effOf = (loc) => loc.evaluate((el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return Math.round(o * 100) / 100 })

/* the DS Tag (vendor/openmaison-react: `_tag_…`, data-appearance · data-color) inside an element */
const TAG = '[class*="_tag_"][data-appearance]'
const tagsIn = (page, sel) => page.locator(sel).evaluateAll((els, TAG) => els.map((el) => {
  const t = el.querySelector(TAG)
  if (!t) return null
  const cell = el.closest('[role="cell"], [data-col]') ?? el
  const cs = getComputedStyle(cell)
  const cr = cell.getBoundingClientRect(), tr = t.getBoundingClientRect()
  const btn = t.closest('button')
  const chev = btn?.querySelector('[class*="chev"]')
  const right = chev ? chev.getBoundingClientRect().right : tr.right
  return { text: t.textContent.trim(), appearance: t.dataset.appearance, color: t.dataset.color, upper: getComputedStyle(t).textTransform, whole: t.scrollWidth <= t.clientWidth + 1 && (t.querySelector('span')?.scrollWidth ?? 0) <= (t.querySelector('span')?.clientWidth ?? 0) + 1, inCell: right <= cr.right - Math.min(parseFloat(cs.paddingRight), 8) + 0.5   /* whole inside the cell, at least 8 clear of the next column */, h: Math.round(tr.height) }
}), TAG)

const STAGE_TONE = { New: 'blue', 'Quote Sent': 'blue', Won: 'green', 'On hold': 'yellow' }
const QUOTE_TONE = { Draft: 'default', 'Waiting for approval': 'yellow', Approved: 'default', 'With client': 'blue', Confirmed: 'green', Signed: 'green' }
const CONTRACT_TONE = { Draft: 'default', 'Waiting for signature': 'blue', Signed: 'green' }
const MEETING_TONE = { Upcoming: 'default', 'Needs notes': 'red', Live: 'green', Held: 'green', Cancelled: 'default' }

;(async () => {
  const browser = await chromium.launch()
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const d = await desk.newPage()
  const errors = []
  d.on('pageerror', (e) => errors.push(e.message))
  const MEI = sql(`select id from leads where stage = 'On Hold' and deleted_at is null and direct = 0 order by name desc limit 1`)
  /* the widest words: a draft quote waiting for approval, a draft contract out for signature — put back at the end */
  const QDRAFT = sql(`select id from quotes where status = 'Draft' and deleted_at is null and kind = 'quote' limit 1`)
  const CDRAFT = sql(`select id from contracts where status = 'Draft' and deleted_at is null limit 1`)
  if (QDRAFT) sql(`update quotes set status = 'Sent for Approval' where id = '${QDRAFT}'`)
  if (CDRAFT) sql(`update contracts set status = 'Sent to Client' where id = '${CDRAFT}'`)

  try {
    await step('R10-1 · R10-6 · the Leads listing: every Stage cell is the outlined DS Tag in the stage\'s tone; On Hold reads "On hold"; the press opens the menu', async () => {
      await go(d, '/leads?view=table&scope=all'); await away(d)
      const tags = await tagsIn(d, '[role="table"][aria-label="Leads"] [data-kb="move-stage"]')
      ok(tags.length > 10 && tags.every((t) => t && t.appearance === 'outlined'), `each of the ${tags.length} Stage cells draws one outlined Tag`, tags.filter((t) => !t).length)
      ok(tags.every((t) => t && (STAGE_TONE[t.text] ?? 'default') === t.color), 'each in its tone (stageTone): New · Quote Sent blue, Won green, On hold yellow, the rest plain', tags.filter((t) => t && (STAGE_TONE[t.text] ?? 'default') !== t.color))
      ok(tags.some((t) => t?.text === 'On hold') && !tags.some((t) => t?.text === 'On Hold'), 'the parked stage reads "On hold" (the DS Tag sets it in capitals)')
      ok(tags.every((t) => t && t.whole && t.inCell), 'every stage and its chevron stand whole inside the column at 1440', tags.filter((t) => t && !(t.whole && t.inCell)))
      const chev = d.locator('[role="table"][aria-label="Leads"] [data-kb="move-stage"] [class*="chev"]').first()
      ok(await effOf(chev) === 0, 'with a mouse the chevron still rests (REG-5661)')
      await shot(d, 'pc12a-leads-chips-1440')
      const cell = d.locator(`[role="row"][data-kb-id="${MEI}"] [data-kb="move-stage"]`).first()
      await cell.click(); await d.waitForTimeout(500)
      const menu = d.getByRole('menu').last()
      ok(await menu.isVisible(), 'a press on the chip opens the stage menu, as the words did')
      const rows = (await menu.innerText()).split('\n').map((s) => s.trim())
      ok(rows.includes('On hold') && !rows.includes('On Hold'), 'the stage menu says "On hold"', rows)
      await shot(d, 'pc12a-leads-stage-menu-1440')
      await d.keyboard.press('Escape'); await d.waitForTimeout(300)
      for (const w of [1280]) {
        await d.setViewportSize({ width: w, height: 900 }); await go(d, '/leads?view=table&scope=all'); await away(d)
        const t2 = await tagsIn(d, '[role="table"][aria-label="Leads"] [data-kb="move-stage"]')
        ok(t2.every((t) => t && t.whole && t.inCell), `…and at ${w}`, t2.filter((t) => t && !(t.whole && t.inCell)))
      }
      await d.setViewportSize({ width: 1440, height: 1024 })
    })

    await step('R10-6 · "On hold" on the scope pill, the lead\'s header, In stage and Settings — the address keeps the stored stage', async () => {
      await go(d, '/leads?view=table&scope=all'); await away(d)
      const scopePill = () => d.locator('button[aria-haspopup="menu"]').filter({ hasText: /^(All leads|Open leads|On hold|On Hold) · \d+/ }).first()
      await scopePill().click(); await d.waitForTimeout(400)
      const item = d.getByRole('menuitemradio', { name: /^On hold/ })
      ok(await item.count() === 1 && await d.getByRole('menuitemradio', { name: /^On Hold/ }).count() === 0, 'the scope menu offers "On hold"')
      await item.click(); await settle(d, 600)
      const pill = (await scopePill().evaluate((b) => b.querySelector('[class*="label"]')?.textContent ?? b.textContent)).trim()
      ok(/^On hold · \d+$/.test(pill), `the pill names it "${pill}"`)
      ok(/scope=on-hold/.test(d.url()), 'the address keeps the stored stage\'s slug (?scope=on-hold)', d.url())
      await go(d, `/leads/${MEI}`)
      const stageBtn = d.locator('[data-kb="move-stage"] button').first()
      /* (Vicky's fixes 2026-11-26, a deliberate change) "Stage:" + the stage chip (its capitals): the button's name says it — REG-6677 */
      ok((await stageBtn.getAttribute('aria-label')) === 'Stage: On hold', 'the lead\'s header reads "Stage: On hold"', await stageBtn.getAttribute('aria-label'))
      await shot(d, 'pc12a-lead-header-on-hold-1440')
      await go(d, '/settings?section=leads')
      const card = d.getByText(/^Lost and On hold reasons$/)
      ok(await card.count() >= 1, 'Settings › Lead management: "Lost and On hold reasons"')
      ok(await d.getByLabel('Add an On hold reason').count() === 1, '…its field "Add an On hold reason"')
    })

    await step('R10-1 · Apps › Quotes: the status is the Tag in the quote\'s tone map; "Waiting for approval" whole at 1440 · 1280; the button opens the menu', async () => {
      for (const w of [1440, 1280]) {
        await d.setViewportSize({ width: w, height: 1000 }); await go(d, '/quotes'); await away(d)
        const tags = await tagsIn(d, '[role="row"] [data-col="status"]')
        const shown = tags.filter(Boolean)
        const wordOf = (t) => t.text.replace(/^approval(?=Waiting)/, '')   // the mark's glyph is a ligature word in the text
        const toneOf = (t) => QUOTE_TONE[wordOf(t)] ?? (/^Waiting for /.test(wordOf(t)) ? 'yellow' : undefined)   // (r19 2026-12-03, a deliberate change) ASK-C: a quote waiting for approval is the house's mark — "Waiting for you" / "Waiting for Dane" / "Waiting for approval" — in the same amber; "for you" is filled
        ok(shown.length >= 5 && shown.every((t) => (t.appearance === 'outlined' || wordOf(t) === 'Waiting for you') && toneOf(t) === t.color), `${w}: every status a Tag in its tone`, shown.filter((t) => toneOf(t) !== t.color))
        ok(shown.some((t) => /^Waiting for /.test(wordOf(t)) && t.color === 'yellow'), `${w}: a waiting quote's mark in amber, as an invoice's and a VO's`)   // (r19 2026-12-03, a deliberate change) ASK-C
        ok(shown.every((t) => t.whole && t.inCell), `${w}: every status and its chevron whole in the 200 column`, shown.filter((t) => !(t.whole && t.inCell)))
      }
      await d.setViewportSize({ width: 1440, height: 1024 }); await go(d, '/quotes'); await away(d)
      await shot(d, 'pc12a-quotes-chips-1440')
      await d.getByRole('button', { name: /^Status .* — change status$/ }).first().click(); await d.waitForTimeout(400)
      ok(await d.getByRole('menu').last().isVisible(), 'the chip\'s button opens the status menu, as before')
      await d.keyboard.press('Escape')
    })

    await step('R10-1 · Apps › Contracts: the status is the Tag — "Waiting for signature" blue and whole', async () => {
      for (const w of [1440, 1280]) {
        await d.setViewportSize({ width: w, height: 1000 }); await go(d, '/contracts'); await away(d)
        const shown = (await tagsIn(d, '[role="row"] [data-col="status"]')).filter(Boolean)
        ok(shown.length >= 3 && shown.every((t) => t.appearance === 'outlined' && CONTRACT_TONE[t.text] === t.color), `${w}: every status an outlined Tag in its tone`, shown)
        ok(shown.some((t) => t.text === 'Waiting for signature' && t.color === 'blue') && shown.every((t) => t.whole && t.inCell), `${w}: "Waiting for signature" blue, every status whole in its column`, shown.filter((t) => !(t.whole && t.inCell)))
      }
      await d.setViewportSize({ width: 1440, height: 1024 }); await go(d, '/contracts'); await away(d)
      await shot(d, 'pc12a-contracts-chips-1440')
    })

    await step('R10-1 · Meeting Copilot: a meeting\'s state is the Tag, what waits stays under it', async () => {
      await go(d, '/meetings'); await away(d)
      const shown = (await tagsIn(d, '[data-testid="meeting-status"]')).filter(Boolean)
      ok(shown.length >= 3 && shown.every((t) => t.appearance === 'outlined' && MEETING_TONE[t.text] === t.color), 'every state an outlined Tag in its tone', shown)
      await shot(d, 'pc12a-meetings-chips-1440')
    })

    await step('R10-1 · touch: a tablet\'s Status columns hold their chips whole; a phone\'s lead card leads its foot with the chip and its chevron', async () => {
      const t = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const tp = await t.newPage()
      for (const [url, sel] of [['/quotes', '[role="row"] [data-col="status"]'], ['/contracts', '[role="row"] [data-col="status"]'], ['/leads?view=table&scope=all', '[role="table"][aria-label="Leads"] [data-kb="move-stage"]']]) {
        await go(tp, url)
        const shown = (await tagsIn(tp, sel)).filter(Boolean)
        ok(shown.length > 0 && shown.every((x) => x.whole && x.inCell), `768 touch ${url}: every chip and its chevron whole`, shown.filter((x) => !(x.whole && x.inCell)))
      }
      await shot(tp, 'pc12a-leads-768-touch')
      await t.close()
      const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const mp = await m.newPage()
      await go(mp, '/leads?scope=all')
      const card = mp.getByTestId('lead-card-stage').first()
      ok(await card.locator(TAG).count() === 1 && /pill/i.test(await card.getAttribute('class')), 'the card\'s stage is the Tag on its button (the foot still leads with it)')
      const b = await card.boundingBox()
      ok(b && b.height >= 36, 'the foot keeps its 36', b)
      await card.scrollIntoViewIfNeeded(); await mp.waitForTimeout(300)
      const sheet = mp.locator('[role="menu"][aria-label="Move stage"]')
      /* a cold server's first phone load may still be hydrating: a tap that lands before the press is wired is tried once more */
      for (let i = 0; i < 2 && !(await sheet.count()); i++) { await card.tap(); await sheet.first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {}) }
      ok(await sheet.count() > 0, 'a tap opens the stage sheet')
      await shot(mp, 'pc12a-lead-card-390')
      const w320 = await browser.newContext({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true })
      const sp = await w320.newPage(); await go(sp, '/leads?scope=all')
      ok(await sp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), '320: no sideways scroll on the cards')
      await w320.close(); await m.close()
    })

    await step('R10-3 · one number tile: Reports\' tiles are the Projects listing\'s white bordered tile (fill, hairline, padding, figure)', async () => {
      /* a tile — the house class ending "__tile" (not the row's "__tiles") */
      const look = (page, scope) => page.evaluate((scope) => {
        const t = [...document.querySelectorAll(`${scope} [class*="stat-tile-module"]`)].find((e) => [...e.classList].some((c) => /__tile$/.test(c)))
        if (!t) return null
        const cs = getComputedStyle(t), v = [...t.querySelectorAll('[class*="stat-tile-module"]')].find((e) => [...e.classList].some((c) => /__value$/.test(c)))
        return { bg: cs.backgroundColor, shadow: cs.boxShadow, pad: cs.paddingTop, radius: cs.borderTopLeftRadius, value: v ? getComputedStyle(v).fontSize : null }
      }, scope)
      await go(d, '/projects'); await away(d)
      const proj = await look(d, '[data-testid="project-tiles"]')
      await go(d, '/company/reports/leads'); await away(d)
      const rep = await look(d, 'main')
      /* (Vicky's fixes 2026-11-26, a deliberate change — REG-6670 · 6671) the one look at a report's height: white, the hairline, radius 8 — its compact
         size 12 in and its figure 20, as before round 12; the Projects listing keeps 16 and 28 */
      ok(rep && rep.bg === 'rgb(255, 255, 255)' && /inset/.test(rep.shadow) && rep.pad === '12px' && rep.value === '20px', 'a report tile is white with its hairline, 12 in, its figure 20 (no grey fill)', rep)
      ok(proj && rep && rep.bg === proj.bg && rep.shadow === proj.shadow && rep.radius === proj.radius && proj.pad === '16px' && proj.value === '28px', 'and is the Projects listing\'s tile in its look, at the compact size', { proj, rep })
      ok(await d.evaluate(() => [...document.querySelectorAll('main [class*="meta-chip"], main [class*="_tag_"]')].some((c) => c.closest('[class*="stat-tile-module"]'))), 'the trend chip stays inside it')
      await shot(d, 'pc12a-reports-tiles-1440')
      /* no figure runs out of its tile */
      const pages = ['/projects', '/company/reports/leads', '/company/reports/leads?report=sales', '/company/reports/projects', '/company/reports/finance', '/company/reports/health', '/company/plan', `/projects/${sql(`select id from projects where deleted_at is null and number = 'P-2026-002'`)}/money`]
      const sizes = [[1440, 1000, false], [1280, 900, false], [1024, 768, true], [768, 1024, true], [390, 844, true], [320, 700, true]]
      for (const [w, h, touch] of sizes) {
        const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch && w < 1024 ? true : touch, hasTouch: touch })
        const p = await c.newPage()
        const bad = []
        for (const url of pages) {
          await go(p, url, 1200)
          const over = await p.evaluate(() => [...document.querySelectorAll('[class*="stat-tile-module"][class*="__value"]')].filter((v) => v.offsetParent && (v.scrollWidth > v.clientWidth + 1 || v.getBoundingClientRect().right > (v.closest('[class*="__tile"]')?.getBoundingClientRect().right ?? 1e9) + 0.5)).map((v) => v.textContent.trim()))
          if (over.length) bad.push({ url, over })
        }
        ok(bad.length === 0, `${w}: every tile's figure inside its tile`, bad)
        if (w === 390) await shot(p, 'pc12a-reports-tiles-390')
        await c.close()
      }
    })

    await step('R10-26 · every table with parked row actions ends its rows on the band that holds the visible right edge', async () => {
      const LEAD_WITH_FILES = sql(`select lead_id from lead_files where deleted_at is null group by lead_id order by count(*) desc limit 1`)
      const tables = [
        ['/leads?view=table&scope=all', 'the Leads listing'], ['/quotes', 'Apps › Quotes'], ['/contracts', 'Apps › Contracts'], ['/meetings', 'Meeting Copilot'],
        ['/company/members', 'Members'], ['/projects', 'Projects'], ['/tasks', 'To-dos'],
      ]
      for (const [url, name] of tables) {
        await go(d, url); await away(d)
        const band = await d.evaluate(() => {
          const row = [...document.querySelectorAll('[role="row"]')].find((r) => r.querySelector('[class*="actions"], [class*="rowActions"]'))
          if (!row) return null
          const cs = getComputedStyle(row, '::after')
          return { position: cs.position, right: cs.right, bg: cs.backgroundColor }
        })
        ok(band && band.position === 'sticky' && band.right === '0px' && band.bg !== 'rgba(0, 0, 0, 0)', `${name}: the rows end on the sticky band`, band)
      }
      void LEAD_WITH_FILES
      /* Apps › Quotes at 1440 runs past its frame: a hovered row's View · ⋮ sit over the band, never over the last value in sight —
         (Vicky's fixes 2026-11-26, a deliberate change — REG-6661) it fits 1440 now, so at 1280, where it still runs past */
      await d.setViewportSize({ width: 1280, height: 900 })
      await go(d, '/quotes'); await away(d)
      const row = d.locator('[role="table"] [role="row"][data-kb-row]').first()
      await row.hover(); await d.waitForTimeout(450)
      /* the words in sight — a cell's text up to the band's left edge (the trail's 128 at the frame's visible right) — never under the pair */
      const hit = await row.evaluate((r) => {
        const pair = r.querySelector('[class*="actionsInner"]')?.getBoundingClientRect()
        const fr = r.closest('[data-overflow]')
        if (!pair || !fr) return { none: true, overflow: !!fr }
        /* (Vicky's fixes 2026-11-26, a deliberate change — REG-6680) while columns run under it the band reaches 24 further left (its ::after margin):
           the words in sight end at the band's own left edge */
        const frame = fr.getBoundingClientRect(), bandLeft = frame.right - 128 + (parseFloat(getComputedStyle(r, '::after').marginLeft) || 0)
        const covered = []
        for (const c of r.querySelectorAll('[role="cell"]')) {
          const range = document.createRange(); range.selectNodeContents(c)
          for (const t of range.getClientRects()) { const right = Math.min(t.right, bandLeft); if (t.width > 0 && t.left < bandLeft && right > pair.left + 1 && t.left < pair.right) covered.push(c.dataset.col) }
        }
        return { covered: [...new Set(covered)] }
      })
      ok(hit && !hit.none && hit.covered.length === 0, 'a hovered row\'s View · ⋮ cover no value at 1280', hit)
      await shot(d, 'pc12a-quotes-band-hover-1280')
      await d.setViewportSize({ width: 1440, height: 1024 })
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 3))
  } finally {
    if (QDRAFT) sql(`update quotes set status = 'Draft' where id = '${QDRAFT}'`)
    if (CDRAFT) sql(`update contracts set status = 'Draft' where id = '${CDRAFT}'`)
    await browser.close()
  }
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
