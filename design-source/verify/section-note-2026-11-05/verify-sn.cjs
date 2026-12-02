// SN — Yash's section-note design (INV-115), built in 2.0 on Vicky's word (2026-11-05, REG-5082…). One block per rule, each asserting it:
//  · the dialog's *Use the trade’s note*: beside the trade-note hint while the box is empty; the trade's note goes into the box as written
//    (bold kept), and Cancel throws it away;
//  · Save: the snackbar says where the note stands ("— it prints under “Painting”", or why not), the mark beside the section's name and its
//    house tooltip say the same — Undo puts the note back;
//  · Clear (a section with a note of its own): saves it empty, closes, "Section note cleared — the trade’s note prints" (or "Section note
//    cleared"), Undo;
//  · the words follow the template: prints by trade (a section named after a trade prints its note, one that isn't doesn't), a template whose
//    Items block prints no section notes, a template that prints the quote's own sections — and the Preview agrees with the mark;
//  · a locked quote (Signed): ⋮ › Section note… rests with the lock's words, the server refuses a note written anyway, the tablet pane's row
//    rests and a finger's tap says the rule;
//  · a phone at 390 and a tablet at 768 (touch): the card's mark answers a tap without folding the section, ⋮ › Section note… and the sheet's
//    row open the dialog in the house form, the buttons inside the screen, nothing sideways.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-sn.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3076'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const inside = (loc, w) => loc.evaluate((el, W) => { const r = el.getBoundingClientRect(); return r.left >= -1 && r.right <= W + 1 && r.width > 0 }, w)

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
function parse(v) { try { return JSON.parse(v) } catch { return null } }
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, result: null }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  const rows = new Map()
  for (const l of t.split('\n')) { const m = /^([0-9a-f]+):(.*)$/.exec(l); if (m) rows.set(m[1], m[2]) }
  const resolve = (v, depth = 0) => {
    if (depth > 6) return v
    if (typeof v === 'string') { const m = /^\$@?([0-9a-f]+)$/.exec(v); if (m && rows.has(m[1])) return resolve(parse(rows.get(m[1])), depth + 1); return v }
    if (Array.isArray(v)) return v.map((x) => resolve(x, depth + 1))
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolve(x, depth + 1)]))
    return v
  }
  const head = parse(rows.get('0') ?? 'null')
  return { status: r.status, result: resolve(head?.a ?? parse(rows.get('1') ?? 'null')) }
}

/* the demo's records: OM-10001 (Olivia Martinez, Draft) prints through the Default Quote PDF, which files the lines by trade; OM-10004 (Ryan
   D’Souza) is Signed */
const OM1 = '39e4c832-bf4a-409e-bf41-bfc8d19b4340', OM4 = '1f598389-4008-4079-a956-5dff071fb708', TPL = '7ab7bfe7-3d8b-4e3c-a6ec-0285274c1de6'
const BATH = 'd4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9', BED = 'sn-painting-sec'
const BATH_NOTE = one(`select description from quote_items where id = '${BATH}'`)
const SIGNED_SEC = one(`select id from quote_items where quote_id = '${OM4}' and kind = 'group' and parent_id is null order by position limit 1`)
const SIGNED_NAME = one(`select name from quote_items where id = '${SIGNED_SEC}'`)
const PAINT_NOTE = '<p>Two coats of <b>Nippon</b> paint on every wall</p>'
const SIGNED_RULE = 'A signed quote keeps what the client signed'
const note = (id) => ({ text: one(`select ifnull(description, '') from quote_items where id = '${id}'`), html: one(`select ifnull(description_html, '') from quote_items where id = '${id}'`) })
const URL1 = `/quotes/${OM1}`

;(async () => {
  const b = await chromium.launch()
  const errors = []
  /* ── what the probe changes, kept to put back ── */
  sql(`drop table if exists sn_bak_items; create table sn_bak_items as select * from quote_items where quote_id in ('${OM1}', '${OM4}')`)
  sql(`drop table if exists sn_bak_tpl; create table sn_bak_tpl as select id, design_json from quote_templates where id = '${TPL}'`)
  sql(`drop table if exists sn_bak_ver; create table sn_bak_ver as select id, design_json from quote_template_versions where template_id = '${TPL}'`)
  const notes0 = one(`select quote(value) from settings where key = 'trade_notes'`)
  const q0 = one(`select quote(items_labels) || '§' || quote(amount_minor) || '§' || quote(updated_at) from quotes where id = '${OM1}'`)
  const putBack = () => {
    sql(`delete from quote_items where quote_id in ('${OM1}', '${OM4}'); insert into quote_items select * from sn_bak_items`)
    sql(`update quote_templates set design_json = (select b.design_json from sn_bak_tpl b where b.id = quote_templates.id) where id = '${TPL}'`)
    sql(`update quote_template_versions set design_json = (select b.design_json from sn_bak_ver b where b.id = quote_template_versions.id) where template_id = '${TPL}'`)
    const v = q0.split('§'); sql(`update quotes set items_labels = ${v[0]}, amount_minor = ${v[1]}, updated_at = ${v[2]} where id = '${OM1}'`)
  }
  const design = (from, to) => { for (const t of ['quote_templates', 'quote_template_versions']) sql(`update ${t} set design_json = replace(design_json, '${from}', '${to}') where ${t === 'quote_templates' ? 'id' : 'template_id'} = '${TPL}'`) }
  /* the trades' notes: Painting's formatted, Carpentry's plain — and Bedrooms renamed Painting with no note of its own, so it is a section named
     after a trade (its band takes its note when the template prints by trade) */
  const PAINT = BED
  const setUp = () => {
    sql(`delete from settings where key = 'trade_notes'; insert into settings (key, value, updated_at) values ('trade_notes', '${JSON.stringify({ painting: PAINT_NOTE, carpentry: 'All carpentry in E1 board' }).replace(/'/g, "''")}', ${Date.now()})`)
    /* (the sales demo 2026-12-01, a deliberate change) the demo's OM-10001 has one section now (R209), so the probe adds the second — a copy of Bathrooms named Painting, no note — and the quote_items backup takes it off after */
    { const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('quote_items')`).split(','), idAt = cols.indexOf('"id"')
      const sel = cols.map((c, i) => (i === idAt ? `'${BED}'` : c)).join(',')
      sql(`delete from quote_items where id = '${BED}'; insert into quote_items (${cols.join(',')}) select ${sel} from quote_items where id = '${BATH}'`) }
    sql(`update quote_items set name = 'Painting', description = '', description_html = null, position = 13 where id = '${BED}'`)
    /* …and a Painting line under it, so the quote has the trade's band the section is named after (a copy of the electrical line) */
    { const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('quote_items')`).split(','), idAt = cols.indexOf('"id"')
      const sel = cols.map((c, i) => (i === idAt ? `'sn-painting-line'` : c)).join(',')
      sql(`delete from quote_items where id = 'sn-painting-line'; insert into quote_items (${cols.join(',')}) select ${sel} from quote_items where quote_id = '${OM1}' and kind = 'item' and category = 'Electrical' limit 1`)
      sql(`update quote_items set category = 'Painting', parent_id = '${BED}', position = 14, name = 'Painting, whole unit' where id = 'sn-painting-line'`) }
  }

  const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  const snack = async (p = page) => (await p.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
  const undo = (p = page) => p.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).last().click()
  const row = (id) => page.locator(`#section-items [role="row"][data-item-id="${id}"]`).first()
  const open = async (url = URL1) => {
    await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, 900)
    await page.evaluate(() => { const el = document.querySelector('#section-items'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130) })
    await page.waitForTimeout(300)
  }
  const kebab = async (id) => { await row(id).hover(); await row(id).getByRole('button', { name: /^More options for/ }).click(); await page.waitForTimeout(350) }
  const dlg = () => page.getByRole('dialog', { name: 'Section note' })
  const box = () => dlg().getByTestId('words-description').locator('[contenteditable]')
  const openNote = async (id) => { await kebab(id); await page.getByTestId('row-section-note').first().click(); await dlg().waitFor(); await page.waitForTimeout(300) }
  const tipOf = async (loc, p = page) => { await loc.hover(); await p.waitForTimeout(450); const t = await words(p.locator('[role="tooltip"]').last()); await p.mouse.move(5, 5); await p.waitForTimeout(150); return t }
  const mark = (id) => row(id).getByTestId('section-note-mark')

  try {
    setUp()
    await step('A · Use the trade’s note — the box takes it as written, Cancel throws it away', async () => {
      await open()
      ok(await mark(BATH).count() === 1 && await mark(PAINT).count() === 0, 'the mark stands beside a section with a note of its own (Bathrooms) — none beside one without (Painting)')
      await openNote(PAINT)
      const hint = dlg().getByTestId('trade-note-hint')
      ok(/Two coats of Nippon paint on every wall/.test(await words(hint)), 'the hint quotes the trade’s note in its plain words')
      const use = dlg().getByTestId('trade-note-use')
      ok(await use.count() === 1 && (await words(use)) === 'Use the trade’s note', 'beside it: “Use the trade’s note”')
      ok(await dlg().getByTestId('section-note-clear').count() === 0, 'no Clear on a section with no note of its own')
      const [hb, ub] = [await hint.boundingBox(), await use.boundingBox()]
      ok(hb && ub && Math.abs((hb.y + hb.height / 2) - (ub.y + ub.height / 2)) < 14 && ub.x > hb.x, 'the button sits beside the hint, on its line', JSON.stringify({ hb, ub }))
      await shot(page, '01-dialog-trade-note-1440')
      await use.click(); await page.waitForTimeout(300)
      ok(/<(b|strong)>Nippon<\/(b|strong)>/.test(await box().innerHTML()), 'the box holds the trade’s note with its bold')
      ok(await dlg().getByTestId('trade-note-hint').count() === 0, 'the hint steps away once the box holds words')
      await shot(page, '02-dialog-used-1440')
      await dlg().getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(500)
      const n = note(PAINT)
      ok(n.text === '' && n.html === '', 'Cancel throws it away — nothing written', JSON.stringify(n))
      await openNote(PAINT)
      ok((await words(box())) === '' && await dlg().getByTestId('trade-note-hint').count() === 1, 'reopened, the box is empty and the hint is back')
      await dlg().getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(300)
    })

    await step('B · Save — the snackbar, the mark and its tooltip say it prints; Undo', async () => {
      await openNote(PAINT)
      await dlg().getByTestId('trade-note-use').click(); await page.waitForTimeout(200)
      await dlg().getByRole('button', { name: 'Save' }).click(); await page.waitForTimeout(500)
      ok((await snack()).includes('Section note saved — it prints under “Painting”'), 'Save says “Section note saved — it prints under “Painting””', await snack())
      const saved = await until(() => note(PAINT), (n) => /Nippon/.test(n.html))
      ok(/<b>Nippon<\/b>/.test(saved.html) && /Two coats of Nippon paint/.test(saved.text), 'the note is kept with its formatting', JSON.stringify(saved))
      ok(await mark(PAINT).count() === 1, 'the mark comes beside “Painting”')
      ok((await tipOf(mark(PAINT))) === 'Prints a note', 'its tooltip: “Prints a note”')
      await shot(page, '03-saved-mark-1440')
      await undo(); await page.waitForTimeout(400)
      const back = await until(() => note(PAINT), (n) => n.text === '' && n.html === '')
      ok(back.text === '' && back.html === '', 'Undo puts the empty note back', JSON.stringify(back))
      ok(await mark(PAINT).count() === 0, '…and the mark goes')
    })

    await step('C · Clear — saves it empty, closes, says the trade’s note prints; Undo', async () => {
      await openNote(PAINT)
      await box().click(); await page.keyboard.type('Our own painting note'); await page.waitForTimeout(150)
      await dlg().getByRole('button', { name: 'Save' }).click(); await page.waitForTimeout(400)
      await until(() => note(PAINT).text, (t) => t === 'Our own painting note')
      await openNote(PAINT)
      const clear = dlg().getByTestId('section-note-clear')
      ok(await clear.count() === 1, 'a section with a note of its own: Clear at the foot')
      const [cb, cancel] = [await clear.boundingBox(), await dlg().getByRole('button', { name: 'Cancel' }).boundingBox()]
      ok(cb && cancel && cb.x < cancel.x - 40, 'Clear sits at the foot’s start, away from Cancel · Save')
      await shot(page, '04-dialog-clear-1440')
      await clear.click(); await page.waitForTimeout(500)
      ok(await dlg().count() === 0, 'Clear closes the dialog')
      ok((await snack()).includes('Section note cleared — the trade’s note prints'), '“Section note cleared — the trade’s note prints”', await snack())
      const cleared = await until(() => note(PAINT), (n) => n.text === '')
      ok(cleared.text === '' && cleared.html === '', 'the note is empty on record', JSON.stringify(cleared))
      ok(await mark(PAINT).count() === 0, 'the mark goes')
      await undo(); await page.waitForTimeout(400)
      ok((await until(() => note(PAINT).text, (t) => t === 'Our own painting note')) === 'Our own painting note', 'Undo puts the note back')
      ok(await mark(PAINT).count() === 1, '…and its mark')
      /* Bathrooms: its trade (none of that name) has no note */
      await openNote(BATH)
      await dlg().getByTestId('section-note-clear').click(); await page.waitForTimeout(500)
      const s = await snack()
      ok(/Section note cleared(?! —)/.test(s) && !s.includes('the trade’s note prints'), 'a section whose trade has no note: “Section note cleared”', s)
      await undo(); await page.waitForTimeout(400)
      ok((await until(() => note(BATH).text, (t) => t === BATH_NOTE)) === BATH_NOTE, 'Undo puts Bathrooms’ note back')
    })

    await step('D · The words follow the template — prints by trade', async () => {
      await open()
      ok((await tipOf(mark(BATH))) === 'Has a note — this template prints by trade, so it doesn’t print', 'Bathrooms (no trade band of its name): “Has a note — this template prints by trade, so it doesn’t print”')
      await openNote(BATH)
      await box().click(); await page.keyboard.press('End'); await page.keyboard.type(' — tiles to the ceiling'); await page.waitForTimeout(150)
      await dlg().getByRole('button', { name: 'Save' }).click(); await page.waitForTimeout(500)
      ok((await snack()).includes('Section note saved — this template prints by trade, so it doesn’t print'), 'its Save says why it doesn’t print', await snack())
      await until(() => note(BATH).text, (t) => t.endsWith('tiles to the ceiling'))
      /* the Preview agrees: Painting's note prints under the Painting band, Bathrooms' nowhere */
      await page.goto(`${BASE}/quotes/${OM1}/preview`, { waitUntil: 'networkidle' }); await page.locator('[data-page]').first().waitFor(); await settle(page, 900)
      const paper = await words(page.locator('[data-page]').first().locator('xpath=..'))
      ok(paper.includes('Our own painting note'), 'the Preview prints Painting’s own note')
      ok(!paper.includes('tiles to the ceiling'), 'the Preview leaves Bathrooms’ note out — as its mark says')
    })

    await step('E · A template whose Items block prints no section notes', async () => {
      design('"groupNotes":true', '"groupNotes":false')
      await open()
      ok((await tipOf(mark(BATH))) === 'Has a note — this template doesn’t print section notes', '“Has a note — this template doesn’t print section notes”')
      ok((await tipOf(mark(PAINT))) === 'Has a note — this template doesn’t print section notes', 'Painting too — the template prints none')
      await shot(page, '05-mark-template-off-1440')
      await openNote(PAINT)
      await box().click(); await page.keyboard.press('End'); await page.keyboard.type('!'); await page.waitForTimeout(150)
      await dlg().getByRole('button', { name: 'Save' }).click(); await page.waitForTimeout(500)
      ok((await snack()).includes('Section note saved — this template doesn’t print section notes'), 'Save says it', await snack())
      await openNote(PAINT)
      await dlg().getByTestId('section-note-clear').click(); await page.waitForTimeout(500)
      ok(/Section note cleared(?! —)/.test(await snack()), 'Clear doesn’t promise the trade’s note either — nothing prints', await snack())
      await undo(); await page.waitForTimeout(600)
      design('"groupNotes":false', '"groupNotes":true')
    })

    await step('F · A template that prints the quote’s own sections', async () => {
      design('"groupBy":"category"', '"groupBy":"none"')
      await open()
      ok((await tipOf(mark(BATH))) === 'Prints a note', 'Bathrooms prints its note: “Prints a note”')
      await openNote(BATH)
      await box().click(); await page.keyboard.press('End'); await page.keyboard.type('.'); await page.waitForTimeout(150)
      await dlg().getByRole('button', { name: 'Save' }).click(); await page.waitForTimeout(500)
      ok((await snack()).includes('Section note saved — it prints under “Bathrooms”'), '“Section note saved — it prints under “Bathrooms””', await snack())
      await until(() => note(BATH).text, (t) => t.endsWith('.'))
      await page.goto(`${BASE}/quotes/${OM1}/preview`, { waitUntil: 'networkidle' }); await page.locator('[data-page]').first().waitFor(); await settle(page, 900)
      ok((await words(page.locator('[data-page]').first().locator('xpath=..'))).includes('tiles to the ceiling.'), 'the Preview prints it')
      design('"groupBy":"none"', '"groupBy":"category"')
    })

    await step('G · A signed quote — ⋮ › Section note… rests, the server refuses', async () => {
      await open(`/quotes/${OM4}`)
      await kebab(SIGNED_SEC)
      const item = page.getByTestId('row-section-note').first()
      ok(await item.count() === 1 && (await item.getAttribute('aria-disabled')) === 'true', 'Section note… is there, resting')
      ok((await words(item)).includes(SIGNED_RULE), `its row says the lock’s words: “${SIGNED_RULE}”`, await words(item))
      await shot(page, '06-locked-menu-1440')
      await item.click({ force: true }); await page.waitForTimeout(300)
      ok(await dlg().count() === 0, 'a press opens nothing')
      await page.keyboard.press('Escape')
      const before = note(SIGNED_SEC)
      const r = await call('app/quotes/items-actions.ts', 'updateQuoteItem', `/quotes/${OM4}`, [SIGNED_SEC, { description: 'Written anyway', descriptionHtml: null }])
      ok(!r.missing && r.result && r.result.error === SIGNED_RULE, 'the server refuses a section note written anyway, with the rule', JSON.stringify(r.result))
      ok(JSON.stringify(note(SIGNED_SEC)) === JSON.stringify(before), '…and nothing changed')
    })

    await step('H · A phone at 390 (touch)', async () => {
      const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const p = await phone.newPage(); p.setDefaultTimeout(12000)
      p.on('pageerror', (e) => errors.push(`390: ${e.message}`))
      await p.goto(`${BASE}/quotes/${OM1}?edit=items`, { waitUntil: 'networkidle' }); await settle(p, 1000)
      const card = (id) => p.locator(`[data-testid="item-card"][data-item-id="${id}"]`).first()
      const m = card(BATH).getByTestId('section-note-mark')
      ok(await m.count() === 1 && await card(PAINT).getByTestId('section-note-mark').count() === 1, 'the cards carry the mark beside a section with a note of its own')
      const nameLines = await card(PAINT).locator('[class*="__name"]').first().evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)))
      ok(nameLines === 1, 'the mark takes its own room — “Painting” stays on one line', `${nameLines} lines`)
      await m.scrollIntoViewIfNeeded()
      const press = card(BATH).locator('button[aria-expanded]').first()
      const was = await press.getAttribute('aria-expanded')
      ok(!!(await press.getAttribute('aria-describedby')), 'the card’s press is described by the mark’s words')
      await m.tap(); await p.waitForTimeout(400)
      const tip = await words(p.locator('[role="tooltip"]').last())
      ok(tip === 'Has a note — this template prints by trade, so it doesn’t print', 'a tap on the mark opens its words', tip)
      ok((await press.getAttribute('aria-expanded')) === was, '…and doesn’t fold the section')
      await shot(p, '07-phone-mark-tap')
      await p.touchscreen.tap(200, 10); await p.waitForTimeout(300)   // a tap on the bar's empty middle closes the bubble
      /* ⋮ › More… › Section note… */
      await card(PAINT).getByRole('button', { name: /^More options for/ }).tap(); await p.waitForTimeout(400)
      await p.getByRole('menuitem', { name: /^More/ }).last().tap(); await p.waitForTimeout(400)
      await p.getByTestId('row-section-note').last().tap(); await p.getByRole('dialog', { name: 'Section note' }).waitFor(); await p.waitForTimeout(500)
      const d = p.getByRole('dialog', { name: 'Section note' })
      const db = await d.boundingBox()
      ok(db && db.width >= 388, 'the dialog takes the phone’s width (the house form)', JSON.stringify(db))
      ok(await inside(d.getByTestId('section-note-clear'), 390) && await inside(d.getByRole('button', { name: 'Save' }), 390), 'Clear and Save inside the screen')
      ok(!(await sideways(p)), 'nothing sideways')
      await shot(p, '08-phone-dialog')
      await d.getByRole('button', { name: 'Cancel' }).tap(); await p.waitForTimeout(400)
      /* the section sheet's row: Edit section… › Section note — a section with no note offers the trade's */
      sql(`update quote_items set description = '', description_html = null where id = '${PAINT}'`)
      await p.reload({ waitUntil: 'networkidle' }); await settle(p, 1000)
      await card(PAINT).getByRole('button', { name: /^More options for/ }).tap(); await p.waitForTimeout(400)
      await p.getByRole('menuitem', { name: /Edit section/ }).first().tap(); await p.getByTestId('line-sheet').waitFor(); await p.waitForTimeout(400)
      await p.getByTestId('sheet-section-note').tap(); await p.getByRole('dialog', { name: 'Section note' }).waitFor(); await p.waitForTimeout(500)
      const use = d.getByTestId('trade-note-use')
      ok(await use.count() === 1 && await inside(use, 390), 'the sheet’s row opens it: Use the trade’s note, inside the screen')
      const [hb, ub] = [await d.getByTestId('trade-note-hint').boundingBox(), await use.boundingBox()]
      ok(hb && ub && ub.y >= hb.y + hb.height - 2, 'on a phone the button goes under the hint')
      await shot(p, '09-phone-sheet-dialog')
      await use.tap(); await p.waitForTimeout(200); await d.getByRole('button', { name: 'Save' }).tap(); await p.waitForTimeout(600)
      ok((await snack(p)).includes('Section note saved — it prints under “Painting”'), 'its Save says it', await snack(p))
      await until(() => note(PAINT).html, (h) => /Nippon/.test(h))
      ok(!(await sideways(p)), 'still nothing sideways')
      /* a signed quote's card: ⋮ › Section note… rests with the rule */
      await p.goto(`${BASE}/quotes/${OM4}?edit=items`, { waitUntil: 'networkidle' }); await settle(p, 1000)
      await card(SIGNED_SEC).getByRole('button', { name: /^More options for/ }).tap(); await p.waitForTimeout(400)
      const rest = p.getByTestId('row-section-note').last()
      ok((await rest.getAttribute('aria-disabled')) === 'true' && (await words(rest)).includes(SIGNED_RULE), 'a signed quote: the sheet’s Section note… rests with the lock’s words')
      await shot(p, '10-phone-locked-menu')
      await phone.close()
    })

    await step('I · A tablet at 768 (touch) and held sideways at 1024', async () => {
      const tab = await b.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const t = await tab.newPage(); t.setDefaultTimeout(12000)
      t.on('pageerror', (e) => errors.push(`768: ${e.message}`))
      await t.goto(`${BASE}/quotes/${OM1}?edit=items`, { waitUntil: 'networkidle' }); await settle(t, 1000)
      const card = (id) => t.locator(`[data-testid="item-card"][data-item-id="${id}"]`).first()
      ok(await card(BATH).getByTestId('section-note-mark').count() === 1, 'the cards carry the mark')
      await card(BATH).getByTestId('section-note-mark').tap(); await t.waitForTimeout(400)
      ok((await words(t.locator('[role="tooltip"]').last())).startsWith('Has a note —'), 'a tap opens its words')
      await t.touchscreen.tap(400, 10); await t.waitForTimeout(300)
      await card(BATH).getByRole('button', { name: /^More options for/ }).tap(); await t.waitForTimeout(400)
      await t.getByRole('menuitem', { name: /^More/ }).last().tap(); await t.waitForTimeout(400)
      await t.getByTestId('row-section-note').last().tap(); await t.getByRole('dialog', { name: 'Section note' }).waitFor(); await t.waitForTimeout(500)
      const d = t.getByRole('dialog', { name: 'Section note' })
      ok(await d.getByTestId('section-note-clear').count() === 1 && await inside(d.getByRole('button', { name: 'Save' }), 768), 'the dialog: Clear and Save, inside the screen')
      ok(!(await sideways(t)), 'nothing sideways')
      await shot(t, '11-tablet-dialog')
      await d.getByRole('button', { name: 'Cancel' }).tap(); await tab.close()
      /* held sideways: the touch grid; a signed quote's section opens the pane from its Total — its Section note row rests and a tap says why */
      const side = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
      const s = await side.newPage(); s.setDefaultTimeout(12000)
      s.on('pageerror', (e) => errors.push(`1024: ${e.message}`))
      await s.goto(`${BASE}/quotes/${OM4}?edit=items`, { waitUntil: 'networkidle' }); await settle(s, 1000)
      const total = s.locator(`[role="row"][data-item-id="${SIGNED_SEC}"] [data-testid="total-open"]`).first()
      if (await total.count()) {
        await total.tap(); await s.waitForTimeout(600)
        const restRow = s.getByTestId('sheet-section-note-rest').first()
        ok(await restRow.count() === 1 && await restRow.locator('button:disabled').count() === 1, 'the pane’s Section note row rests')
        await restRow.tap(); await s.waitForTimeout(500)
        ok((await snack(s)).includes(SIGNED_RULE), 'a tap on it says the lock’s words', await snack(s))
        ok(await s.getByRole('dialog', { name: 'Section note' }).count() === 0, '…and opens nothing')
        await shot(s, '12-tablet-sideways-locked-row')
      } else ok(false, `the touch grid shows ${SIGNED_NAME}'s Total press`)
      await side.close()
    })
  } finally {
    putBack()
    sql(`delete from settings where key = 'trade_notes'`); if (notes0) sql(`insert into settings (key, value, updated_at) values ('trade_notes', ${notes0}, ${Date.now()})`)
    sql(`drop table if exists sn_bak_items; drop table if exists sn_bak_tpl; drop table if exists sn_bak_ver`)
    await b.close()
  }
  const real = errors.filter((e) => !/ResizeObserver|hydrat/i.test(e))
  ok(real.length === 0, 'no page errors', real.slice(0, 3).join(' | '))
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
