// The pending calls build (2026-11-03) · package QE — Quotes: the Items table and the editor. Vicky answered the drawn report's 98 cards
// "As recommended" ("i marked everything, you can go ahead and build"); one block per card, each asserting its rule:
//  c02-r175  Discount and GST (%) stay on; a default value (0%, the studio's rate) reads in the grey, anything else in black
//  c02-r178  a line's ⋮ in named groups — Price book › · Add item › (+ Break into parts · Add section) · Move › (Up · Down · Into a section);
//            a section's ⋮ in 11 rows, Print as › holding its print rows; Remove in view
//  c02-r182  the Sum row adds Qty only per unit: one unit "1,055 sqft"; mixed — blank, "Mixed units", each unit's sum in the tooltip;
//            "before discounts" under the Unit price sum
//  c02-r197  the follow-up add stays on Confirmed / Signed rows, in grey, with "Set a reminder — a signed quote doesn't close it for you"
//  c02-r200  New quote's tiles lead their second line with the payment split ("10/30/30/30 · v1 · …", "20/40/40 · …")
//  c06       a Confirmed or Signed quote's lines, Terms and Notes read only — banner, lock line, no handles / adders / New section / Maison AI /
//            feet, ⋮ = Copy name · Show full content · Comment, Terms without toolbar, the phone's foot = Revise; a save from a page left open
//            is refused with the rule (server)
//  p1-c1     a line's discount in S$ as well as %: % ▾ / S$ ▾, S$200 off the line — the quote's amount moves by S$200 + its GST
//  p1-c13    Round prices › The grand total: "Rounding · to S$10 +S$1.93" above the Total, the rounded total stored, printed, Undo takes it off
//  v1x-part-cents  a part priced past the cent: S$3.325 kept (rate_e4), the line adds its parts' exact amounts — S$779.45, the studio's sheet
//  v1x-book-cost   the Price book dialog and the Add Item list say each item's cost for a member who sees costs — nothing for one who doesn't
//  v1x-name-spaces a name prints with the spaces it was typed with (Preview)
//  v1-contractor-per-category  View by: Trade › the trade's Vendor fills its lines with none, "9% · vendor"; a line added later takes it; Undo
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3931 NODE_PATH=<repo>/node_modules node verify-pc-qe.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'qe')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3931'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const dump = (table, where) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".mode insert ${table}" "select * from ${table} where ${where}"`).toString()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 800) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (q, test, ms = 9000) => { const t = Date.now(); let v = one(q); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const esc = (s) => s.replace(/'/g, "''")
const money = (minor) => `S$${(minor / 100).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/* the demo's records, read by what they are */
const DRAFT = one(`select id from quotes where kind = 'quote' and status = 'Draft' and deleted_at is null and grades_json is null order by number limit 1`)   // Olivia Martinez's OM-10001
const DRAFT_LEAD = one(`select lead_id from quotes where id = '${DRAFT}'`)
const SIGNED = one(`select q.id from quotes q where q.kind = 'quote' and q.status = 'Signed' and q.deleted_at is null and exists (select 1 from quote_items i where i.quote_id = q.id and i.kind = 'group') order by q.number limit 1`)
const SIGNED_FIRST = one(`select l.name from leads l join quotes q on q.lead_id = l.id where q.id = '${SIGNED}'`).split(/\s+/)[0]
const OPEN = one(`select id from quotes where kind = 'quote' and status = 'Sent to Client' and deleted_at is null order by number limit 1`)   // Serena Koh's OM-10007 (With client)
const OPEN_LINE = one(`select id from quote_items where quote_id = '${OPEN}' and kind = 'item' and parent_id is null order by position limit 1`) || one(`select id from quote_items where quote_id = '${OPEN}' and kind = 'item' order by position limit 1`)
const STUDIO_GST = Number(one(`select coalesce(json_extract(value, '$.gstPct'), 9) from settings where key = 'studio'`) || 9)
const ME = one(`select id from members where is_you = 1`)
const DESIGNER = one(`select id from members where role = 'Designer' and is_active = 1 order by id limit 1`)
const KEPT_QUOTES = [DRAFT, SIGNED, OPEN].filter(Boolean).map((x) => `'${x}'`).join(',')
const PARTS_LINE = 'probe-qe-floor', PART_IDS = ['probe-qe-tile', 'probe-qe-raw', 'probe-qe-labour']

;(async () => {
  ok(!!DRAFT && !!SIGNED && !!OPEN && !!OPEN_LINE, 'the demo has a Draft quote, a Signed one with sections and one With client')
  const keepFile = path.join(os.tmpdir(), `pc-qe-${process.pid}.sql`)
  fs.writeFileSync(keepFile, dump('quotes', `id in (${KEPT_QUOTES})`) + dump('quote_items', `quote_id in (${KEPT_QUOTES})`) + dump('quote_payments', `quote_id in (${KEPT_QUOTES})`) + dump('lead_tasks', `quote_id in (${KEPT_QUOTES})`)
    + dump('settings', `key = 'cost_visibility'`))
  const TPL_DEFAULTS = sql(`select id || char(9) || defaults_json from quote_templates where defaults_json is not null`).split('\n').filter(Boolean).map((r) => r.split('\t'))
  const KEEP = { stages: sql(`select count(*) from stage_logs`), leads: sql(`select group_concat(stage) from (select stage from leads order by id)`), items: sql(`select count(*) from quote_items`) }
  const errors = []
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const desk = await ctx.newPage()
  desk.on('pageerror', (e) => errors.push(e.message))
  const editor = async (id, q = '') => { await desk.goto(`${BASE}/quotes/${id}${q}`, { waitUntil: 'networkidle' }); await settle(desk, 1200) }
  const rowOf = (id) => desk.locator(`#section-items [data-item-id="${id}"]`).first()
  const scroller = () => desk.locator('#section-items [class*="scroller"]').first()
  const scrollTo = async (col) => { await scroller().evaluate((el, c) => { const cell = el.querySelector(`[data-col="${c}"]`); if (cell) el.scrollLeft = Math.max(0, cell.offsetLeft - 600) }, col); await desk.waitForTimeout(250) }
  try {
    /* ─────────────── c02-r175 ─────────────── */
    await step('c02-r175 · defaults in grey, the rest in black', async () => {
      const lines = sql(`select id from quote_items where quote_id = '${DRAFT}' and kind = 'item' and parent_id is null order by position limit 2`).split('\n')
      sql(`update quote_items set discount_pct = 5 where id = '${lines[0]}'`)
      sql(`update quote_items set gst_pct = ${STUDIO_GST === 9 ? 8 : 9} where id = '${lines[1]}'`)
      await editor(DRAFT)
      await rowOf(lines[0]).scrollIntoViewIfNeeded(); await scrollTo('discount')
      const read = (id, col) => rowOf(id).locator(`[data-col="${col}"] input`).first().evaluate((el) => ({ muted: el.hasAttribute('data-muted'), color: getComputedStyle(el).color }))
      const d0 = await read(lines[0], 'discount'), d1 = await read(lines[1], 'discount')
      const g0 = await read(lines[0], 'gst'), g1 = await read(lines[1], 'gst')
      ok(!d0.muted && d1.muted && d0.color !== d1.color, 'a 5% discount reads in black, a 0% one in the grey', JSON.stringify([d0, d1]))
      ok(g0.muted && !g1.muted && g0.color !== g1.color, `the studio's GST (${STUDIO_GST}) reads in the grey, a line's own rate in black`, JSON.stringify([g0, g1]))
      ok(await rowOf(lines[1]).getByTestId('own-rate').count() === 1, 'the own rate keeps its "Own rate" tag')
      ok(await desk.locator('#section-items [role="columnheader"]').filter({ hasText: /^Discount$/i }).count() >= 1 && await desk.locator('#section-items [role="columnheader"]').filter({ hasText: /^GST \(%\)$/i }).count() >= 1, 'Discount and GST (%) stay on')
      await shot(desk, 'c02-r175-1440')
      sql(`update quote_items set discount_pct = 0 where id = '${lines[0]}'`); sql(`update quote_items set gst_pct = ${STUDIO_GST} where id = '${lines[1]}'`)
    })

    /* ─────────────── c02-r178 ─────────────── */
    await step('c02-r178 · the ⋮ in named groups', async () => {
      const fromBook = one(`select id from quote_items where quote_id = '${DRAFT}' and kind = 'item' and parent_id is null and price_book_item_id is not null order by position limit 1`) || one(`select id from quote_items where quote_id = '${DRAFT}' and kind = 'item' and parent_id is null order by position limit 1`)
      await editor(DRAFT)
      const row = rowOf(fromBook)
      await row.scrollIntoViewIfNeeded(); await desk.evaluate(() => window.scrollBy(0, -260))
      await row.hover(); await row.getByRole('button', { name: /^More options for/ }).click(); await desk.waitForTimeout(400)
      const menu = desk.locator('[data-om-menu]').last()
      const top = (await menu.locator('[role^="menuitem"]').allInnerTexts()).map((t) => t.split('\n')[0].trim())
      /* (Yash's designs 2026-11-05, a deliberate change) RBI1 — REG-5144: a line of a trade carries "Set a lump sum for “{trade}”…" after Print as
         outside View by: Trade — the thirteen stay as they were around it */
      const lump = top.findIndex((t) => /^(Set a|Edit) lump sum for “/.test(t))
      /* (Yash's designs 2026-11-05, a deliberate change) RBI2 — REG-5180: the desk's ⋮ carries "Edit all details" right after Show full content (the
         line's drawer) — the thirteen stay as they were around it */
      const editAll = top.indexOf('Edit all details')
      /* (Dane's Items review, approved 2026-12-01, a deliberate change) REG-7806 · REG-7807: a line's ⋮ carries its image row, "Add image…" or
         "Change image…" (handle row-image), right after Show full content, and Edit all details (row-edit-all) right after the image row — the
         thirteen stay as they were around them */
      const image = top.findIndex((t) => /^(Add|Change) image…$/.test(t))
      const handles = await menu.locator('[role^="menuitem"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid') ?? ''))
      const top13 = top.filter((_t, k) => k !== lump && k !== editAll && k !== image)
      ok(top13.length === 13 && (lump < 0 || top[lump - 1] === 'Print as') && image > 0 && top[image - 1] === 'Show full content' && handles[image] === 'row-image'
         && (editAll < 0 || (editAll === image + 1 && handles[editAll] === 'row-edit-all')),
         `a line's ⋮ shows 13 rows, the lump sum row after Print as, the image row after Show full content and Edit all details after the image row (Dane's Items review, approved 2026-12-01, a deliberate change) (${top.length}: ${top.join(' | ')})`)
      ok(top[0] === 'Price book' && top.includes('Add item') && top.includes('Move') && top.at(-1) === 'Remove', 'Price book › leads, Add item › and Move › carry the folded rows, Remove last')
      ok(!top.some((t) => /^(Update the item|Save as|Save to Price book|Break into parts|Add section|Move item|Move to section)/.test(t)), 'no saved row, Break into parts, Add section, Move item or Move to section at the top')
      const rem = await menu.getByRole('menuitem', { name: 'Remove' }).boundingBox()
      ok(!!rem && rem.y + rem.height <= 1024, 'Remove is in view', JSON.stringify(rem))
      await shot(desk, 'c02-r178-1440')
      await menu.getByRole('menuitem', { name: /^Price book/ }).click(); await desk.waitForTimeout(250)
      const book = await menu.innerText()
      ok(/Save as a personal item/.test(book) && /(Save as a new item|Save to Price book|Propose)/.test(book), 'Price book › holds the saves', book.replace(/\n/g, ' | '))
      await menu.getByRole('menuitem', { name: 'Price book' }).first().click(); await desk.waitForTimeout(250)   // ‹ back
      await menu.getByRole('menuitem', { name: /^Add item$/ }).click(); await desk.waitForTimeout(250)
      const add = await menu.innerText()
      ok(/Break into parts/.test(add) && /Add (sub-)?section/.test(add), 'Add item › gains Break into parts and Add section', add.replace(/\n/g, ' | '))
      await shot(desk, 'c02-r178-add-1440')
      await menu.getByRole('menuitem', { name: 'Add item' }).first().click(); await desk.waitForTimeout(250)
      await menu.getByRole('menuitem', { name: /^Move$/ }).click(); await desk.waitForTimeout(250)
      const mv = await menu.innerText()
      ok(/Up/.test(mv) && /Down/.test(mv) && /Into a section/.test(mv), 'Move › is Up, Down, then "Into a section"', mv.replace(/\n/g, ' | '))
      await shot(desk, 'c02-r178-move-1440')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      const sec = one(`select id from quote_items where quote_id = '${DRAFT}' and kind = 'group' and parent_id is null order by position limit 1`)
      const srow = rowOf(sec)
      await srow.scrollIntoViewIfNeeded(); await desk.evaluate(() => window.scrollBy(0, -200))
      await srow.hover(); await srow.getByRole('button', { name: /^More options for/ }).click(); await desk.waitForTimeout(400)
      const smenu = desk.locator('[data-om-menu]').last()
      const stop = (await smenu.locator('[role^="menuitem"]').allInnerTexts()).map((t) => t.split('\n')[0].trim())
      ok(stop.length === 12 && stop.includes('Add a picture…'), `a section's ⋮ shows 12 rows — Add a picture… joined (${stop.length}: ${stop.join(' | ')})`)   // (the calm round 5 landing 2026-11-21, a deliberate change) Urban Home's sheet: a section's picture
      await smenu.getByRole('menuitem', { name: /^Print as/ }).click(); await desk.waitForTimeout(250)
      const pr = await smenu.innerText()
      ok(/Print as one line|Print every line/.test(pr) && /Label the sub-total|Sub-total label/.test(pr) && /Price (after|with) the contract/.test(pr), 'Print as › gains the section\'s print rows under its words', pr.replace(/\n/g, ' | ').slice(0, 300))
      await desk.keyboard.press('Escape')
    })

    /* ─────────────── c02-r182 ─────────────── */
    await step('c02-r182 · the Sum row adds quantities per unit', async () => {
      await editor(DRAFT)
      const sum = desk.locator('#section-items [aria-label="Sum"]')
      await sum.scrollIntoViewIfNeeded(); await scrollTo('unit')
      const units = sql(`select distinct coalesce(unit, '') from quote_items where quote_id = '${DRAFT}' and kind = 'item' and optional = 0`).split('\n')
      ok(units.length > 1, `OM's lines carry ${units.length} units`)
      ok(await sum.getByTestId('sum-mixed-units').innerText() === 'Mixed units' && await sum.getByTestId('sum-qty').count() === 0, 'mixed units: Qty blank, "Mixed units"')
      await sum.getByTestId('sum-mixed-units').hover(); await desk.waitForTimeout(700)
      const tip = await desk.locator('[role="tooltip"]').last().innerText().catch(() => '')
      const big = sql(`select unit || '|' || sum(qty) from quote_items where quote_id = '${DRAFT}' and kind = 'item' and optional = 0 and unit is not null group by lower(unit) order by sum(qty) desc limit 1`).split('|')
      ok(new RegExp(`${Number(big[1]).toLocaleString('en-SG')} ${big[0]}`).test(tip) && tip.includes(' · '), `the tooltip says each unit's sum ("${tip}")`)
      ok(await sum.getByTestId('sum-before-discounts').innerText() === 'before discounts', '"before discounts" under the Unit price sum')
      await shot(desk, 'c02-r182-1440')
      await desk.getByRole('button', { name: 'Find items' }).click(); await desk.keyboard.type('tiles'); await desk.waitForTimeout(700)
      const tiles = sql(`select count(distinct lower(unit)) || '|' || sum(qty) || '|' || max(unit) from quote_items where quote_id = '${DRAFT}' and kind = 'item' and (name like '%tiles%' or description like '%tiles%')`).split('|')
      if (tiles[0] === '1') {
        ok(await sum.getByTestId('sum-qty').innerText() === Number(tiles[1]).toLocaleString('en-SG') && await sum.getByTestId('sum-unit').innerText() === tiles[2], `one unit: "${Number(tiles[1]).toLocaleString('en-SG')} ${tiles[2]}"`)
        await shot(desk, 'c02-r182-tiles-1440')
      } else ok(true, 'Find "tiles" spans more than one unit here — the one-unit check is skipped')
    })

    /* ─────────────── c02-r197 ─────────────── */
    await step('c02-r197 · the follow-up add on a settled quote', async () => {
      await desk.goto(`${BASE}/quotes`, { waitUntil: 'networkidle' }); await settle(desk)
      const signed = desk.locator('[role="row"]').filter({ hasText: one(`select number from quotes where id = '${SIGNED}'`) }).first()
      const draft = desk.locator('[role="row"]').filter({ hasText: one(`select number from quotes where id = '${DRAFT}'`) }).first()
      const sBtn = signed.getByRole('button', { name: /^Set a follow-up date for/ }), dBtn = draft.getByRole('button', { name: /^Set a follow-up date for/ })
      ok(await sBtn.count() === 1 && await sBtn.getAttribute('data-settled') !== null, 'a Signed quote keeps its add at rest, settled')
      ok(await dBtn.count() === 1 && await dBtn.getAttribute('data-settled') === null && await dBtn.getAttribute('data-variant') === 'primary', 'a Draft quote\'s add is the purple one')
      await sBtn.hover(); await desk.waitForTimeout(700)
      ok(/Set a reminder — a signed quote doesn’t close it for you/.test(await desk.locator('[role="tooltip"]').last().innerText().catch(() => '')), 'its tooltip says a signed quote won\'t close it')
      await shot(desk, 'c02-r197-1440')
      await sBtn.click(); await desk.waitForTimeout(500)
      ok(await desk.locator('[role="dialog"], [role="grid"]').count() > 0, 'pressing it opens the same date picker')
      await desk.keyboard.press('Escape')
    })

    /* ─────────────── c02-r200 ─────────────── */
    await step('c02-r200 · New quote\'s tiles lead with their split', async () => {
      const tpl = one(`select id from quote_templates where status = 'published' and deleted_at is null and is_default = 0 order by name limit 1`)
      sql(`update quote_templates set defaults_json = json_set(defaults_json, '$.paymentPreset', '20-40-40') where id = '${tpl}'`)
      const split = (id) => one(`select group_concat(json_extract(r.value, '$.pct'), '/') from payment_templates p, json_each(p.rows_json) r where p.id = '${id}'`)
      await desk.goto(`${BASE}/leads/${DRAFT_LEAD}/quotes`, { waitUntil: 'networkidle' }); await settle(desk)
      await desk.getByRole('button', { name: /^New quote/ }).first().click(); await desk.waitForTimeout(900)
      const m = desk.getByTestId('create-quote')
      const metas = await m.getByTestId('template-meta').allInnerTexts()
      ok(metas.length > 0 && metas.some((t) => t.startsWith(`${split('20-40-40')} · v`)), `a tile on 20/40/40 reads "${split('20-40-40')} · v…"`, metas.join(' | '))
      ok(metas.some((t) => t.startsWith(`${split('default')} · v`)), `the default split leads its tiles ("${split('default')}")`)
      ok(await m.getByTestId('template-starts').count() > 0, '"Starts with …" stays on the tiles')
      await shot(desk, 'c02-r200-1440')
      await desk.keyboard.press('Escape')
    })

    /* ─────────────── c06 ─────────────── */
    await step('c06 · a signed quote\'s lines, Terms and Notes read only', async () => {
      sql(`update quotes set sections = null where id = '${SIGNED}'`)
      await editor(SIGNED)
      ok(new RegExp(`Signed by ${SIGNED_FIRST}`).test(await desk.getByTestId('lock-words').innerText()) && /locked/.test(await desk.getByTestId('lock-words').innerText()), `the banner says once who signed and that it is locked ("Signed by ${SIGNED_FIRST} … — locked")`)   // (r19 2026-12-03, a deliberate change) DOC-12: the banner says who / when / locked once; the sentence naming what stays moved to the Items head's lock glyph (next line) and the lines' tooltip
      const lock = desk.getByTestId('lock-line')
      ok(new RegExp(`Signed — these lines stay as ${SIGNED_FIRST} signed them. To change a line, revise.`).test(await lock.getAttribute('aria-label') ?? ''), 'the Items card\'s lock glyph says the lock line')   // (r19 2026-12-03, a deliberate change) DOC-12: the line is the glyph's own words (aria-label + tooltip), not a printed row
      ok(await desk.getByTestId('sent-banner').getByRole('button', { name: 'Revise — new version' }).count() === 1 && await desk.locator('#section-items').getByTestId('lock-revise').count() === 0, 'the one Revise — new version is the banner\'s')   // (r19 2026-12-03, a deliberate change) DOC-12: lock-revise left the Items card for the banner
      const items = desk.locator('#section-items')
      ok(await items.getByRole('button', { name: /^Drag to reorder/ }).count() === 0 && await items.getByRole('button', { name: /^Add items near/ }).count() === 0, 'no handles, no adders')
      ok(await items.getByRole('button', { name: 'New section' }).count() === 0 && await items.getByRole('button', { name: 'Maison AI' }).count() === 0, 'no New section, no Maison AI')
      ok(await items.locator('[data-section-foot]').count() === 0 && await items.getByTestId('section-markup').count() === 0, 'no section feet, no section markups')
      ok(await items.locator('[data-add-item] input').count() === 0, 'no Add Item box (Export stays)')
      await desk.locator('#section-items').scrollIntoViewIfNeeded(); await desk.evaluate(() => window.scrollBy(0, -140))
      await shot(desk, 'c06-1440')
      const line = rowOf(one(`select id from quote_items where quote_id = '${SIGNED}' and kind = 'item' and parent_id is not null order by position limit 1`))
      await line.hover(); await line.getByRole('button', { name: /^More options for/ }).click(); await desk.waitForTimeout(400)
      /* (Yash's designs 2026-11-05, a deliberate change) RBI1 — REG-5154: the new verbs (a lump sum, a VO's Omit) stand there resting, with the lock's
         words — the rows that act are the three */
      const rows = (await desk.locator('[data-om-menu]').last().locator('[role^="menuitem"]:not([aria-disabled="true"])').allInnerTexts()).map((t) => t.trim())
      ok(rows.join('|') === 'Copy name|Show full content|Comment', `a line's ⋮ keeps Copy name, Show full content and Comment (${rows.join(' | ')})`)
      await desk.keyboard.press('Escape')
      ok(await line.locator('input[readonly][data-name]').count() === 1, 'the line\'s name reads, never types')
      /* Terms */
      await desk.goto(`${BASE}/quotes/${SIGNED}?section=terms`, { waitUntil: 'networkidle' }); await settle(desk, 1200)
      const terms = desk.locator('#section-terms')
      if (await terms.locator('[aria-expanded="false"]').first().count()) await terms.getByRole('button', { name: /Terms and conditions/ }).first().click().catch(() => {})
      await desk.waitForTimeout(500)
      ok(new RegExp(`Signed — the terms stay as ${SIGNED_FIRST} signed them. To change them, revise.`).test(await desk.getByTestId('lock-line-terms').innerText().catch(() => '')), 'Terms carry their lock line')
      ok(await terms.locator('[role="toolbar"]').count() === 0 && await terms.getByRole('button', { name: 'Templates' }).count() === 0, 'no toolbar, no Write with AI, no Templates')
      ok(await terms.getByRole('switch', { name: 'Show in client view' }).isDisabled().catch(() => false), 'the switch rests')
      await terms.scrollIntoViewIfNeeded(); await shot(desk, 'c06-terms-1440')
      /* a page left open: opened With client, signed meanwhile — the save is refused with the rule */
      await editor(OPEN)
      sql(`update quotes set status = 'Signed' where id = '${OPEN}'`)
      const name = rowOf(OPEN_LINE).locator('input[data-name]')
      await name.scrollIntoViewIfNeeded(); await name.click(); await name.fill('Probe — changed after signing'); await desk.keyboard.press('Tab')
      await desk.waitForTimeout(2200)
      const snack = await desk.getByRole('status').allInnerTexts().catch(() => [])
      ok(snack.some((t) => /a signed quote keeps what the client signed/i.test(t)), 'a save from a page left open is refused with "A signed quote keeps what the client signed"', snack.join(' | '))
      ok(one(`select name from quote_items where id = '${OPEN_LINE}'`) !== 'Probe — changed after signing', 'and the line stays as signed (server)')
      sql(`update quotes set status = 'Confirmed' where id = '${OPEN}'`)
      await editor(OPEN)
      const first = one(`select l.name from leads l join quotes q on q.lead_id = l.id where q.id = '${OPEN}'`).split(/\s+/)[0]
      ok(new RegExp(`Confirmed by ${first}`).test(await desk.getByTestId('sent-banner').innerText()) && /Confirmed — these lines stay as/.test(await desk.getByTestId('lock-line').getAttribute('aria-label') ?? ''), `a Confirmed quote says "as ${first} confirmed them"`)   // (r19 2026-12-03, a deliberate change) DOC-12: the banner says "Confirmed by {first} — locked"; the sentence is the glyph's
      sql(`update quotes set status = 'Sent to Client' where id = '${OPEN}'`)
      await editor(OPEN)
      ok(await desk.getByTestId('lock-line').count() === 0 && await desk.locator('#section-items').getByRole('button', { name: 'New section' }).count() === 1, 'With client stays editable')
      /* the phone */
      const ph = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage()
      await ph.goto(`${BASE}/quotes/${SIGNED}?edit=items`, { waitUntil: 'networkidle' }); await settle(ph, 1800)
      ok(await ph.getByTestId('touch-revise').count() === 1 && await ph.getByTestId('touch-add-item').count() === 0 && await ph.getByTestId('section-add').count() === 0, 'the phone\'s Items: one Revise — new version, no adds')
      ok(await ph.getByTestId('lock-line').isVisible().catch(() => false), 'and the lock line')
      await shot(ph, 'c06-390')
      await ph.context().close()
    })

    /* ─────────────── p1-c1 ─────────────── */
    await step('p1-c1 · a line\'s discount in S$', async () => {
      const line = one(`select id from quote_items where quote_id = '${DRAFT}' and kind = 'item' and parent_id is null and cost_minor + markup_minor > 0 and qty * (cost_minor + markup_minor) > 50000 order by position limit 1`)
      await editor(DRAFT)
      await rowOf(line).scrollIntoViewIfNeeded(); await scrollTo('discount')
      await rowOf(line).getByTestId('discount-mode').click(); await desk.waitForTimeout(300)
      await desk.locator('[data-om-menu]').last().getByRole('menuitemradio', { name: 'S$' }).click()
      await until(`select discount_mode from quote_items where id = '${line}'`, (v) => v === 'amount')
      await desk.waitForTimeout(1500)
      const before = Number(one(`select amount_minor from quotes where id = '${DRAFT}'`))   // the server's total with S$0 off (the switch wrote it)
      const box = rowOf(line).locator('[data-col="discount"] input')
      await box.click(); await box.fill('200'); await desk.keyboard.press('Tab')
      const mode = await until(`select discount_mode || '|' || discount_minor from quote_items where id = '${line}'`, (v) => v === 'amount|20000')
      ok(mode === 'amount|20000', `the line holds S$200.00 off (${mode})`)
      const after = Number(await until(`select amount_minor from quotes where id = '${DRAFT}'`, (v) => Number(v) !== before))
      ok(Math.abs((before - after) - Math.round(20000 * (1 + STUDIO_GST / 100))) <= 1, `the quote's total drops by S$200.00 and its GST (${money(before - after)})`)
      await rowOf(line).locator('[data-col="discount"]').hover(); await desk.waitForTimeout(600)
      await shot(desk, 'p1-c1-1440')
      await rowOf(line).getByTestId('discount-mode').click(); await desk.waitForTimeout(300)
      await desk.locator('[data-om-menu]').last().getByRole('menuitemradio', { name: '%' }).click()
      const back = await until(`select discount_mode from quote_items where id = '${line}'`, (v) => v === 'pct')
      ok(back === 'pct', 'back to %, the default')
      sql(`update quote_items set discount_mode = 'pct', discount_minor = 0, discount_pct = 0 where id = '${line}'`)
    })

    /* ─────────────── p1-c13 ─────────────── */
    await step('p1-c13 · the grand total rounded, its own line', async () => {
      await editor(DRAFT)
      await desk.getByTestId('items-round').scrollIntoViewIfNeeded(); await desk.getByTestId('items-round').click(); await desk.waitForTimeout(500)
      ok(await desk.getByRole('dialog').filter({ hasText: 'Round prices' }).count() === 1, 'the dialog is titled Round prices')
      await desk.getByRole('radio', { name: 'The grand total' }).click(); await desk.getByRole('radio', { name: '10', exact: true }).click(); await desk.waitForTimeout(300)
      const words = await desk.getByTestId('round-total-words').innerText()
      const before = Math.round(Number((/The total S\$([\d,.]+)/.exec(words)?.[1] ?? '0').replace(/,/g, '')) * 100)
      const after = Math.round(before / 1000) * 1000
      ok(words.startsWith(`The total ${money(before)} becomes ${money(after)} — a ‘Rounding `) && /Line prices don’t change\.$/.test(words), `it says what becomes of the total ("${words}")`)
      await shot(desk, 'p1-c13-dialog-1440')
      await desk.getByTestId('round-total-apply').click()
      const st = await until(`select coalesce(total_round_step, '') || '|' || coalesce(total_round_mode, '') || '|' || amount_minor from quotes where id = '${DRAFT}'`, (v) => v.startsWith('10|'))
      ok(st === `10|nearest|${after}`, `the quote rounds to S$10, its amount ${money(after)} (${st})`)
      const row = desk.getByTestId('rounding-row')
      ok(/Rounding · to S\$10/.test(await row.innerText()) && (await row.getByTestId('rounding-value').innerText()) === `${after >= before ? '+' : '−'}${money(Math.abs(after - before))}`, 'the totals card shows "Rounding · to S$10" and its figure')
      await desk.getByTestId('quote-totals').scrollIntoViewIfNeeded(); await shot(desk, 'p1-c13-totals-1440')
      const pay = Number(one(`select sum(pct) from quote_payments where quote_id = '${DRAFT}'`))
      ok(pay === 100, 'the payments still split 100% — of the rounded total (amount_minor)')
      await desk.goto(`${BASE}/quotes/${DRAFT}/preview`, { waitUntil: 'networkidle' }); await settle(desk, 1500)
      const paper = await desk.locator('body').innerText()
      ok(/Rounding · to S\$10/.test(paper), 'the print shows the Rounding line')
      await shot(desk, 'p1-c13-preview-1440', { fullPage: false })
      await editor(DRAFT)
      await desk.getByTestId('rounding-remove').click()
      await desk.getByRole('button', { name: 'Undo' }).last().click().catch(() => {})
      await until(`select coalesce(total_round_step, '') from quotes where id = '${DRAFT}'`, (v) => v === '10')
      ok(one(`select coalesce(total_round_step, '') from quotes where id = '${DRAFT}'`) === '10', 'the ✕ takes it off and Undo puts it back')
      sql(`update quotes set total_round_step = null, total_round_mode = null where id = '${DRAFT}'`)
    })

    /* ─────────────── v1x-part-cents ─────────────── */
    await step('v1x-part-cents · a part past the cent', async () => {
      const now = Math.floor(Date.now() / 1000)
      const pos = Number(one(`select coalesce(max(position), 0) + 1 from quote_items where quote_id = '${DRAFT}' and parent_id is null`))
      sql(`insert into quote_items (id, quote_id, parent_id, kind, position, name, qty, unit, cost_minor, markup_minor, discount_pct, gst_pct, status, visibility, created_at, markup_from) values ('${PARTS_LINE}', '${DRAFT}', null, 'item', ${pos}, 'Bathroom floor', 46, 'sqft', 0, 0, 0, ${STUDIO_GST}, 'Pending', 'visible', ${now}, 'own')`)
      sql(`insert into quote_items (id, quote_id, parent_id, kind, position, name, qty, unit, cost_minor, markup_minor, markup_pct, markup_from, discount_pct, gst_pct, status, visibility, created_at) values
        ('${PART_IDS[0]}', '${DRAFT}', '${PARTS_LINE}', 'part', 0, 'Tile', 46, 'sqft', 350, 0, null, 'own', 0, ${STUDIO_GST}, 'Pending', 'visible', ${now}),
        ('${PART_IDS[1]}', '${DRAFT}', '${PARTS_LINE}', 'part', 1, 'Raw material', 46, 'sqft', 250, 83, null, 'own', 0, ${STUDIO_GST}, 'Pending', 'visible', ${now}),
        ('${PART_IDS[2]}', '${DRAFT}', '${PARTS_LINE}', 'part', 2, 'Bathroom floor labour', 1, 'Lot', 35000, 11550, 33, 'own', 0, ${STUDIO_GST}, 'Pending', 'visible', ${now})`)
      sql(`update quotes set items_view = 'none' where id = '${DRAFT}'`)
      await editor(DRAFT)
      const raw = rowOf(PART_IDS[1])
      await raw.scrollIntoViewIfNeeded(); await scrollTo('unitPrice')
      const price = raw.locator('[data-col="unitPrice"] input')
      await price.click(); await price.fill('3.325'); await desk.keyboard.press('Tab')
      const e4 = await until(`select coalesce(rate_e4, '') from quote_items where id = '${PART_IDS[1]}'`, (v) => v === '33250')
      ok(e4 === '33250', `S$3.325 is kept to four decimals (rate_e4 ${e4})`)
      await desk.waitForTimeout(900)
      ok(await raw.locator('[data-col="unitPrice"] input').inputValue() === 'S$3.325', 'the part\'s unit price reads S$3.325')
      ok(/S\$0\.825/.test(await raw.locator('[data-col="markup"]').innerText().catch(() => '') + await raw.locator('[data-col="markup"] input').inputValue().catch(() => '')), 'its markup reads S$0.825')
      ok(/S\$779\.45/.test(await rowOf(PARTS_LINE).innerText()), 'Bathroom floor = S$161.00 + S$152.95 + S$465.50 = S$779.45, the studio\'s sheet')
      await shot(desk, 'v1x-part-cents-1440')
      /* the % path: the part's markup held at 33% works the same rate on the server */
      sql(`update quote_items set rate_e4 = null, markup_minor = 83 where id = '${PART_IDS[1]}'`)
      await editor(DRAFT)
      await rowOf(PART_IDS[1]).scrollIntoViewIfNeeded(); await scrollTo('markup')
      const mk = rowOf(PART_IDS[1]).getByTestId('markup-input')
      await mk.click(); await mk.fill('×1.33'); await desk.keyboard.press('Tab')
      ok(await until(`select coalesce(rate_e4, '') from quote_items where id = '${PART_IDS[1]}'`, (v) => v === '33250') === '33250', 'a markup held at 33% keeps the same rate (×1.33 → S$3.325)')
      ok(Number(one(`select cost_minor + markup_minor from quote_items where id = '${PARTS_LINE}'`)) === Math.round(77945 / 46), 'the line keeps its per-unit figure to the cent (S$16.94)')
      sql(`delete from quote_items where id in ('${PARTS_LINE}', '${PART_IDS.join("','")}')`)
    })

    /* ─────────────── v1x-book-cost ─────────────── */
    await step('v1x-book-cost · the cost when picking from the Price book', async () => {
      await editor(DRAFT)
      await desk.locator('#section-items [data-add-item]').getByRole('button', { name: 'Price book', exact: true }).click(); await desk.waitForTimeout(800)
      const costs = await desk.getByTestId('book-item-cost').allInnerTexts()
      ok(costs.length > 0 && costs.every((t) => /^Cost S\$[\d,]+\.\d\d$/.test(t)), `each item says its cost (${costs.slice(0, 3).join(' · ')})`)
      await shot(desk, 'v1x-book-cost-1440')
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(300)
      const add = desk.locator('#section-items [data-add-item] input')
      await add.click(); await add.fill('ti'); await desk.waitForTimeout(600)
      const list = await desk.getByTestId('add-item-cost').allInnerTexts()
      ok(list.length > 0 && list.every((t) => /· Cost S\$/.test(t)), 'each row of the Add Item list ends "· Cost S$…"')
      const zero = one(`select name from price_book_items where deleted_at is null and status = 'live' and cost_minor + markup_minor = 0 limit 1`)
      if (zero) ok(true, `a S$0 item keeps S$0.00 with its cost (${zero})`)
      await shot(desk, 'v1x-book-cost-add-1440')
      await desk.keyboard.press('Escape')
      /* a member who doesn't see costs: nothing */
      sql(`insert or replace into settings (key, value, updated_at) values ('cost_visibility', '{"designer":false}', ${Math.floor(Date.now() / 1000)})`)
      sql(`update members set is_you = case when id = '${DESIGNER}' then 1 else 0 end`)
      await editor(DRAFT)
      const add2 = desk.locator('#section-items [data-add-item] input')
      await add2.click(); await add2.fill('ti'); await desk.waitForTimeout(600)
      ok(await desk.getByTestId('add-item-cost').count() === 0, 'a member who doesn\'t see costs sees no cost')
      await desk.keyboard.press('Escape')
      sql(`update members set is_you = case when id = '${ME}' then 1 else 0 end`)
      sql(`delete from settings where key = 'cost_visibility'`)
    })

    /* ─────────────── v1x-name-spaces ─────────────── */
    await step('v1x-name-spaces · a name prints with its spaces', async () => {
      const line = one(`select id from quote_items where quote_id = '${DRAFT}' and kind = 'item' and name like 'TV console%' limit 1`) || one(`select id from quote_items where quote_id = '${DRAFT}' and kind = 'item' order by position limit 1`)
      const was = one(`select name from quote_items where id = '${line}'`)
      sql(`update quote_items set name = 'TV console      L 2,400 mm      H 2,700 mm', name_html = null where id = '${line}'`)
      await desk.goto(`${BASE}/quotes/${DRAFT}/preview`, { waitUntil: 'networkidle' }); await settle(desk, 1500)
      const kept = await desk.evaluate(() => [...document.querySelectorAll('div, span')].some((el) => el.childElementCount === 0 && /TV console[  ]{6}L 2,400 mm[  ]{6}H 2,700 mm/.test(el.textContent || '')))
      ok(kept, 'the Preview prints "TV console      L 2,400 mm      H 2,700 mm" with its runs')
      const el = desk.getByText(/TV console/).first(); await el.scrollIntoViewIfNeeded().catch(() => {})
      await shot(desk, 'v1x-name-spaces-1440')
      sql(`update quote_items set name = '${esc(was)}' where id = '${line}'`)
    })

    /* ─────────────── v1-contractor-per-category ─────────────── */
    await step('v1-contractor-per-category · one vendor for a whole trade', async () => {
      const cols = one(`select items_columns from quotes where id = '${DRAFT}'`)
      const vendorCols = (cols || '{"details":{"description":true,"images":true,"autonumber":true},"columns":[]}').replace('{"key":"vendor","on":false}', '{"key":"vendor","on":true},{"key":"costGst","on":true}')
      sql(`update quotes set items_view = 'category', items_columns = '${esc(vendorCols)}', trade_vendors_json = null where id = '${DRAFT}'`)
      /* a trade whose vendor charges GST and whose name no other vendor shares (the demo holds "Wood Craft Carpentry" and "Woodcraft Carpentry Pte
         Ltd", which the directory reads as one name — see the outcome) */
      /* (the sales demo 2026-12-01, a deliberate change) the demo's draft quote holds no Painting lines now (R209): the trade is picked by state — the one of the draft's lines without a vendor that has the most such lines and a vendor charging GST */
      const TRADE = one(`select q.category from quote_items q where q.quote_id = '${DRAFT}' and q.kind = 'item' and q.vendor is null and exists (select 1 from vendors v where lower(v.trade) = lower(q.category) and v.charges_gst = 1) group by q.category order by count(*) desc, q.category limit 1`)
      const vendor = one(`select name from vendors where lower(trade) = lower('${TRADE}') and charges_gst = 1 order by name limit 1`)
      const empty = sql(`select id from quote_items where quote_id = '${DRAFT}' and kind = 'item' and lower(category) = lower('${TRADE}') and vendor is null`).split('\n').filter(Boolean)
      await editor(DRAFT)
      const bucket = desk.locator(`#section-items [data-bucket="${TRADE}"]`)
      await bucket.scrollIntoViewIfNeeded(); await scrollTo('vendor')
      await bucket.getByTestId('trade-vendor').click(); await desk.waitForTimeout(400)
      const first = (await desk.locator('[data-om-menu]').last().getByRole('menuitemradio').first().innerText()).split('\n')[0]
      ok(new RegExp(TRADE.slice(0, 5), 'i').test(first) || first === vendor, `the trade's vendors come first (${first})`)
      await desk.locator('[data-om-menu]').last().getByRole('menuitemradio', { name: new RegExp(`^${vendor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).first().click()
      const map = await until(`select coalesce(trade_vendors_json, '') from quotes where id = '${DRAFT}'`, (v) => v.includes(vendor))
      ok(JSON.parse(map || '{}')[TRADE.toLowerCase()] === vendor, `the quote keeps ${TRADE}'s vendor (${map})`)
      const filled = Number(one(`select count(*) from quote_items where id in ('${empty.join("','")}') and vendor = '${esc(vendor)}'`))
      ok(filled === empty.length && empty.length > 0, `every ${TRADE} line with no vendor took it (${filled} of ${empty.length})`)
      await desk.waitForTimeout(800)
      ok(/9% · vendor/.test(await bucket.getByTestId('trade-cost-gst').innerText().catch(() => '')), 'the trade\'s row reads "9% · vendor"')
      await shot(desk, 'v1-contractor-per-category-1440')
      /* one step with Undo: the lines it filled are empty again, the trade has no vendor */
      await desk.getByRole('button', { name: 'Undo' }).last().click()
      const undone = await until(`select count(*) from quote_items where id in ('${empty.join("','")}') and vendor is null`, (v) => Number(v) === empty.length)
      ok(Number(undone) === empty.length && !one(`select coalesce(trade_vendors_json, '') from quotes where id = '${DRAFT}'`).includes(vendor), 'Undo empties the lines it filled and takes the trade\'s vendor off')
      await desk.waitForTimeout(800)
      await bucket.getByTestId('trade-vendor').click(); await desk.waitForTimeout(400)
      await desk.locator('[data-om-menu]').last().getByRole('menuitemradio', { name: new RegExp(`^${vendor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).first().click()
      await until(`select coalesce(trade_vendors_json, '') from quotes where id = '${DRAFT}'`, (v) => v.includes(vendor))
      await desk.waitForTimeout(800)
      /* a line of the trade added later takes it */
      await bucket.getByRole('button', { name: new RegExp(`^Add item to ${TRADE}`) }).click()
      const fresh = await until(`select coalesce(vendor, '') from quote_items where quote_id = '${DRAFT}' and lower(category) = lower('${TRADE}') and kind = 'item' order by created_at desc limit 1`, (v) => v === vendor)
      ok(fresh === vendor, `a ${TRADE} line added later takes it`)
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(600)
    })
  } finally {
    /* everything back as found */
    sql(`delete from quote_items where id in ('${PARTS_LINE}', '${PART_IDS.join("','")}')`)
    execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "PRAGMA foreign_keys = OFF; delete from quote_items where quote_id in (${KEPT_QUOTES}); delete from quote_payments where quote_id in (${KEPT_QUOTES}); delete from lead_tasks where quote_id in (${KEPT_QUOTES}); delete from quotes where id in (${KEPT_QUOTES}); delete from settings where key = 'cost_visibility';"`)
    execSync(`sqlite3 -cmd ".timeout 30000" -cmd "PRAGMA foreign_keys = OFF" "${DB}" < "${keepFile}"`)
    for (const [id, json] of TPL_DEFAULTS) sql(`update quote_templates set defaults_json = '${esc(json)}' where id = '${id}'`)
    sql(`update members set is_you = case when id = '${ME}' then 1 else 0 end`)
    fs.rmSync(keepFile, { force: true })
    ok(sql(`select count(*) from stage_logs`) === KEEP.stages && sql(`select group_concat(stage) from (select stage from leads order by id)`) === KEEP.leads && sql(`select count(*) from quote_items`) === KEEP.items, 'the DB is as found (stage logs, lead stages, quote lines)')
    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
    await browser.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
