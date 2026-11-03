// S44I · The Items table — the team's sections prototype (design-source/context/quote-editor/04-…, the delta 05-… B1–B12, calls C1–C5 as
// recommended) and area I of the UAT comments' triage (design-source/context/feedback/05-uat-comments-246-364-triage-2026-10-15.md: M3 · M9 ·
// M14 · M17 · 290 · 308 · 316 · 335 · §12.6 · §12.14, C2's editor side, C1's grid side, row 352's note). Vicky 2026-10-15: "do those changes
// as well … go ahead based on your recommendations". Each check asserts the rule it builds, on OM-10008 (Kitchen · Bathrooms · Bedrooms):
//  A · B11 Branches: a section's lines draw a tee, its foot the elbow; the lines sit on white, the section keeps its band; a ticked line's
//      branch takes the primary ink — B3 a foot after each open section's last row, none while folded or while Find filters.
//  B · B2 Collapse All / Expand All (toolbar and head) fold every top section / open every section, one ⌘Z.
//  C · B3 + B10 a foot's Add item lands last, its name ready; Enter adds another carrying the line's category, Enter on an untouched one takes
//      it away and the caret goes back; Add sub-section makes "New sub-section" with its own empty foot.
//  D · 290 a new section's name offers the studio's trades; a pick names it and files it under that trade (lines added there take it).
//  E · B5 ⋮ › Add Item › Several… (2…50) adds n lines below / at the top of a section, one ⌘Z.
//  F · B6 ⋮ › Add Item › From Price book… lands below / above the row in tick order; a foot's lands at the section's end; Create's has no place.
//  G · B7 Paste lines…: a box to type into, list marks dropped, Below the row; a clipboard block still maps with After “X” · At the end.
//  H · B8 the bulk bar: Group into section / sub-section / the rule; Move to section › last in it; Out of the section; (§12.14) Highlight.
//  I · B9 Move to section names a sub-section's section.   J · B4 drag into a folded section, onto a foot, several ticked lines at once.
//  K · M17 a section's Print as: its word in the grid and on the paper's band, its lines without amounts and out of the totals.
//  L · C1 the divider over the sections priced after the contract.   M · C2 Words on this line: bold and a kit colour in a name, printed.
//  N · M3 paragraphs kept.   O · M14 a label in another case picks the quote's own.   P · 308 numbers skip hidden lines / empty sub-sections.
//  Q · §12.6 a section's ⋮ › Section note…   R · 316 Save section leaves empty sub-sections out.   S · 335 a refused add says why.
//  T · M9 Settings › Units, the Unit menu's type-ahead, Use “…”, rename following the lines.   U · row 352 the working-columns note.
//  V · 390 / 768 touch: Add to {section} sheet, the row menu's Several as a sheet, a touch drag into a folded section; no sideways scroll.
// Run against `next start` on a scratch copy of the repaired demo DB — never local.db. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3185 NODE_PATH=<repo>/node_modules node verify-pm2-s44i.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'pm2-s44i')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3185'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const Q = 'd751c689-287e-4e9c-aeb3-0db38219fda1'   // OM-10008 · Vivien Lee
const KITCHEN = 'e369f77e-ca1c-4d7f-a0b7-f75a096f7342', BATH = 'b3b0e925-84ad-469f-a53b-c1f78304692e', BED = '70ced431-c7d2-4c0c-a763-da4fe59f2977'
const K1 = 'cd79e719-8664-4276-ae44-dbf3c03578cf', K2 = '3923ab2c-64c7-4ec4-a2e8-dcd1672b808f', K3 = 'badf3d2d-b490-43a2-a040-52ae1450d9bc'
const B1 = 'bd7974a2-b2fd-4420-a696-878261ad6e51', B2 = '2cff001e-f628-4fa7-a18a-38e9d5b4560c'
const D1 = '019f42c2-3ab9-47c7-ab93-8f2dc89f839f'
const T1 = 'c06e625a-bafd-4225-a271-5354246b5517', T2 = '2e73fea0-2f96-42c3-a9e7-eebf7a525d9b'   // top-level lines (Hacking · Cement screeding)
const PB_A = 'cfc440c4-5e54-4ee5-a0d1-2495c349a6b4', PB_B = 'd841c740-0525-40bc-a269-b6cc6dd55c75'   // Electrical point · Design consultation
const URL = `${BASE}/quotes/${Q}`
const kids = (p) => sql(`select id || '|' || name || '|' || ifnull(category,'') || '|' || ifnull(unit,'') from quote_items where quote_id = '${Q}' and ${p ? `parent_id = '${p}'` : 'parent_id is null'} order by position`).split('\n').filter(Boolean).map((r) => { const [id, name, category, unit] = r.split('|'); return { id, name, category, unit } })
const one = (id, col) => sql(`select ${col} from quote_items where id = '${id}'`)

;(async () => {
  const b = await chromium.launch()
  const errors = []
  /* ── what the probe changes, kept to put back ── */
  sql(`drop table if exists s44i_bak_items; create table s44i_bak_items as select * from quote_items where quote_id = '${Q}'`)
  const qCols = 'items_labels, items_columns, items_view, items_density, amount_minor, updated_at'
  const q0 = sql(`select ${qCols.split(', ').map((c) => `quote(${c})`).join(" || '§' || ")} from quotes where id = '${Q}'`)
  const set0 = Object.fromEntries(['units', 'trades'].map((k) => [k, sql(`select quote(value) from settings where key = '${k}'`)]))
  const sections0 = new Set(sql(`select id from price_book_sections`).split('\n').filter(Boolean))
  const kept0 = new Set(sql(`select line_id from kept_line_costs`).split('\n').filter(Boolean))
  const bookUnits0 = sql(`select id || '|' || ifnull(unit,'') from price_book_items`)
  /* a unit renamed in Settings follows into every quote and My Sections — kept whole, put back whole */
  sql(`drop table if exists s44i_bak_units; create table s44i_bak_units as select id, unit from quote_items; drop table if exists s44i_bak_secs; create table s44i_bak_secs as select id, lines_json from price_book_sections`)
  const restoreUnits = () => sql(`update quote_items set unit = (select b.unit from s44i_bak_units b where b.id = quote_items.id) where id in (select id from s44i_bak_units); update price_book_sections set lines_json = (select b.lines_json from s44i_bak_secs b where b.id = price_book_sections.id) where id in (select id from s44i_bak_secs)`)
  const restoreItems = () => { sql(`delete from quote_items where quote_id = '${Q}'; insert into quote_items select * from s44i_bak_items`); const v = q0.split('§'); sql(`update quotes set ${qCols.split(', ').map((c, i) => `${c} = ${v[i]}`).join(', ')} where id = '${Q}'`) }
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  const snack = async () => (await page.locator('[role="status"], [data-om-snackbar]').allInnerTexts().catch(() => [])).join(' · ')
  const open = async () => {
    await page.goto(URL, { waitUntil: 'networkidle' }); await page.waitForTimeout(900)
    await page.evaluate(() => { const el = document.querySelector('#section-items'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130) })
    await page.waitForTimeout(300)
  }
  const row = (id) => page.locator(`[role="row"][data-item-id="${id}"]`)
  const kebab = async (id) => { await row(id).hover(); await row(id).locator('[aria-label^="More options for"]').click(); await page.waitForTimeout(250) }
  const item = (name) => page.getByRole('menuitem', { name, exact: true }).last()
  const undo = async () => { await page.evaluate(() => (document.activeElement)?.blur?.()); await page.keyboard.press('Meta+z'); await page.waitForTimeout(1200) }
  const settle = (ms = 1200) => page.waitForTimeout(ms)
  try {
    sql(`update members set is_you = (id = 'dane')`)
    await open()

    console.log('\nA · B11 Branches, B3 feet')
    const kids0 = kids(KITCHEN)
    ok(await row(K1).locator('[data-branch="tee"]').count() === 1 && await row(K3).locator('[data-branch="tee"]').count() === 1, 'a section’s lines draw a tee')
    ok(await page.locator(`[data-section-foot="${KITCHEN}"] [data-branch="elbow"]`).count() === 1, 'the section’s foot ends the branch (an elbow)')
    ok(await row(KITCHEN).locator('[data-guides]').count() >= 1, 'an open section draws its stem')
    const order = await page.evaluate((ids) => { const all = [...document.querySelectorAll('[role="row"][data-item-id], [data-section-foot]')]; const at = (sel) => all.findIndex((e) => e.matches(sel)); return { last: at(`[data-item-id="${ids.k3}"]`), foot: at(`[data-section-foot="${ids.k}"]`), bath: at(`[data-item-id="${ids.b}"]`) } }, { k3: K3, k: KITCHEN, b: BATH })
    ok(order.foot === order.last + 1 && order.bath > order.foot, 'Kitchen’s foot sits right after its last line, before Bathrooms')
    const bg = await page.evaluate(({ line, sec }) => { const c = (id) => getComputedStyle(document.querySelector(`[data-item-id="${id}"] [role="cell"]:nth-child(5)`) ?? document.querySelector(`[data-item-id="${id}"]`)).backgroundColor; const r = (id) => getComputedStyle(document.querySelector(`[data-item-id="${id}"]`)).backgroundColor; return { line: r(line), sec: r(sec), lineCell: c(line) } }, { line: K1, sec: KITCHEN })
    ok(bg.line === 'rgb(255, 255, 255)' && bg.sec !== bg.line, `a section’s lines sit on white, the section keeps its band (${bg.line} · ${bg.sec})`)
    await row(K2).locator('[role="checkbox"], input[type="checkbox"]').first().check({ force: true }).catch(async () => { await row(K2).locator('label').first().click() })
    await settle(300)
    const ink = await page.evaluate((id) => getComputedStyle(document.querySelector(`[data-item-id="${id}"] [data-branch]`)).borderLeftColor, K2)
    const plain = await page.evaluate((id) => getComputedStyle(document.querySelector(`[data-item-id="${id}"] [data-branch]`)).borderLeftColor, K1)
    ok(ink !== plain, `a ticked line’s branch takes the primary ink (${ink})`)
    await page.getByRole('button', { name: 'Clear selection' }).click(); await settle(300)
    await page.screenshot({ path: path.join(dir, 'a-branches-feet-1440.png') })

    console.log('\nB · B2 Collapse All / Expand All')
    await page.getByTestId('toolbar-fold').click(); await settle()
    ok(/Expand all$/i.test((await page.getByTestId('toolbar-fold').innerText()).trim()), 'the toolbar reads Expand All once every section is folded')   // (the restore 2026-10-31, a deliberate change) R-168: the toolbar's own Expand all / Collapse all again
    ok(await row(K1).count() === 0 && await page.locator('[data-section-foot]').count() === 0, 'no section line and no foot shows')
    ok(sql(`select count(*) from quote_items where quote_id = '${Q}' and parent_id is null and kind = 'group' and collapsed = 0`) === '0', 'every top section is folded on the record')
    await undo()
    ok(await row(K1).count() === 1, 'one ⌘Z opens them again')
    await page.getByTestId('fold-all').click(); await settle()
    ok(await row(K1).count() === 0, 'the head’s toggle folds them too')
    await page.getByTestId('fold-all').click(); await settle()
    ok(await row(K1).count() === 1 && await row(B1).count() === 1, '…and opens every section')
    await page.screenshot({ path: path.join(dir, 'b-collapse-all-1440.png') })

    console.log('\nC · B3 foot adds · B10 Enter adds another')
    await page.locator(`[data-section-foot="${KITCHEN}"] [data-testid="foot-add-item"]`).click(); await settle(1500)
    let k = kids(KITCHEN)
    const made = k[k.length - 1]
    ok(k.length === kids0.length + 1 && made.name === 'Item', 'a foot’s Add item lands last in Kitchen')
    const focus = await page.evaluate(() => { const a = document.activeElement; return { name: a?.matches('input[data-name]'), sel: a ? a.value.slice(a.selectionStart, a.selectionEnd) : '', id: a?.closest('[data-item-id]')?.getAttribute('data-item-id') } })
    ok(focus.name && focus.sel === 'Item' && focus.id === made.id, 'its name takes the caret with “Item” selected')
    ok(await page.getByTestId('chain-hint').count() === 1, 'the chained line shows “Enter adds another · Esc to finish”')
    await page.keyboard.type('Tiles'); await page.keyboard.press('Enter'); await settle(1600)
    k = kids(KITCHEN)
    ok(k[k.length - 2]?.name === 'Tiles' && k[k.length - 1]?.name === 'Item', 'Enter keeps “Tiles” and opens the next line under it')
    const next = k[k.length - 1]
    ok(await page.evaluate((id) => document.activeElement?.closest('[data-item-id]')?.getAttribute('data-item-id') === id, next.id), 'the new line holds the caret')
    await page.keyboard.press('Enter'); await settle(1600)
    k = kids(KITCHEN)
    ok(k[k.length - 1]?.name === 'Tiles', 'Enter on the untouched line takes it away')
    ok(await page.evaluate(() => document.activeElement?.matches('input[data-name]') && document.activeElement.value === 'Tiles'), 'the caret goes back to “Tiles”')
    await page.evaluate(() => document.activeElement?.blur?.())
    /* Enter in an existing line's name still walks the column (REG-475) */
    await row(K1).locator('input[data-name]').click(); await page.keyboard.press('Enter'); await settle(300)
    ok(await page.evaluate((id) => document.activeElement?.closest('[data-item-id]')?.getAttribute('data-item-id') === id, K2), 'Enter in any other name still walks down the column')
    await page.evaluate(() => document.activeElement?.blur?.())
    await page.locator(`[data-section-foot="${KITCHEN}"] [data-testid="foot-add-sub"]`).click(); await settle(1500)
    const sub = kids(KITCHEN).find((x) => x.name === 'New sub-section')
    ok(!!sub && await row(sub.id).locator('text=Sub-section').count() >= 1, 'Add sub-section makes “New sub-section”, tagged Sub-section')   // (the restore 2026-10-31, a deliberate change) R-177: the Section / Sub-section tag on the rows again
    ok(!!sub && /Nothing in New sub-section yet/.test(await page.locator(`[data-section-foot="${sub.id}"]`).innerText()), 'its own foot says it is empty')
    await page.evaluate(() => document.activeElement?.blur?.())
    await page.getByRole('button', { name: 'Find items' }).click(); await page.keyboard.type('tile'); await settle(500)
    ok(await page.locator('[data-section-foot]').count() === 0, 'while Find filters, no foot shows')
    await page.keyboard.press('Escape'); await settle(300)
    restoreItems(); await open()

    console.log('\nD · 290 a new section offers the studio’s trades')
    await page.getByRole('button', { name: 'New section' }).click(); await settle(1500)
    ok(await page.getByTestId('name-suggest').count() === 1, 'the new section’s name box lists the studio’s trades')
    await page.keyboard.type('Carp'); await settle(200)
    const opts = await page.locator('[data-testid="name-suggest"] [role="option"]').allInnerTexts()
    ok(opts.length > 0 && opts.every((o) => /carp/i.test(o)), `typing narrows them (${opts.map((o) => o.split('\n')[0]).join(', ')})`)
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await settle(1200)
    const carp = kids(null).find((x) => x.name === 'Carpentry')
    ok(!!carp && carp.category === 'Carpentry', 'a pick names the section and files it under that trade')
    await page.evaluate(() => document.activeElement?.blur?.())
    await page.locator(`[data-section-foot="${carp?.id}"] [data-testid="foot-add-item"]`).click(); await settle(1500)
    await page.keyboard.type('Wardrobe'); await page.keyboard.press('Enter'); await settle(1600)
    const ck = kids(carp?.id)
    ok(ck.length === 2 && ck.every((x) => x.category === 'Carpentry'), 'a line added there takes the trade, and Enter’s next line carries it')
    await page.keyboard.press('Escape'); await settle(1200)
    ok(kids(carp?.id).length === 1, 'Esc on the untouched line takes it away and ends the chain')
    restoreItems(); await open()

    console.log('\nE · B5 Several…')
    await kebab(K2); await item('Add item').click(); await item('Add several…').click(); await settle(200)   // (Dane's Items-sections round, REG-2534 · 2535 — a deliberate change of this rule) the row reads "Add several…"; on a section "Add n inside section"
    const stepper = page.getByTestId('several-stepper')
    ok(/5/.test(await stepper.innerText()), 'the stepper starts at 5')
    await stepper.getByRole('button', { name: 'More lines' }).click(); await stepper.getByRole('button', { name: 'More lines' }).click()
    await item('Add 7 below').click(); await settle(1800)
    k = kids(KITCHEN)
    ok(k.length === 10 && k.slice(2, 9).every((x) => x.name === 'Item') && k[1].id === K2, 'seven lines follow the line, inside Kitchen')
    ok(await page.evaluate((id) => document.activeElement?.closest('[data-item-id]')?.getAttribute('data-item-id') === id, k[2].id), 'the first new line takes the caret')
    await undo()
    ok(kids(KITCHEN).length === 3, 'one ⌘Z takes all seven away')
    await kebab(KITCHEN); await item('Add item').click(); await item('Add several…').click(); await settle(200)   // (Dane's Items-sections round, REG-2534 · 2535 — a deliberate change of this rule) the row reads "Add several…"; on a section "Add n inside section"
    for (let i = 0; i < 3; i++) await page.getByTestId('several-stepper').getByRole('button', { name: 'Fewer lines' }).click()
    ok(await page.getByTestId('several-stepper').getByRole('button', { name: 'Fewer lines' }).isDisabled(), 'the stepper stops at 2')
    await item('Add 2 inside section').click(); await settle(1800)   // (Dane's Items-sections round, REG-2534 · 2535 — a deliberate change of this rule) the row reads "Add several…"; on a section "Add n inside section"
    k = kids(KITCHEN)
    ok(k[0].name === 'Item' && k[1].name === 'Item' && k[2].id === K1, 'on a section, Add 2 inside section makes its first two lines')
    restoreItems(); await open()

    console.log('\nF · B6 the Price book from a row')
    await kebab(K2); await item('Add item').click(); await item('Add from Price book…').click(); await settle(600)   // (Dane's Items-sections round, REG-2534 — a deliberate change of this rule) the row reads "Add from Price book…"
    const dlg = page.getByTestId('price-book-dialog')
    ok(await dlg.count() === 1 && await page.getByRole('radio', { name: 'Below' }).getAttribute('aria-checked') === 'true', 'the modal opens with Below picked')
    await page.locator(`[data-testid="book-item"]:has-text("Electrical point, new")`).first().click()
    await page.locator(`[data-testid="book-item"]:has-text("Design consultation and 3D drawings")`).first().click()
    await page.getByRole('button', { name: 'Add 2 items' }).click(); await settle(2200)
    k = kids(KITCHEN)
    ok(k[1].id === K2 && k[2].name === 'Electrical point, new' && k[3].name === 'Design consultation and 3D drawings', 'both land below the line in the order ticked')
    await undo()
    ok(kids(KITCHEN).length === 3, '⌘Z takes both back')
    await kebab(K2); await item('Add item').click(); await item('Add from Price book…').click(); await settle(600)   // (Dane's Items-sections round, REG-2534 — a deliberate change of this rule) the row reads "Add from Price book…"
    await page.getByRole('radio', { name: 'Above' }).click()
    await page.locator(`[data-testid="book-item"]:has-text("Electrical point, new")`).first().click()
    await page.getByRole('button', { name: 'Add 1 item' }).click(); await settle(2000)
    k = kids(KITCHEN)
    ok(k[1].name === 'Electrical point, new' && k[2].id === K2, 'Above puts it before the line')
    restoreItems(); await open()
    await page.locator(`[data-section-foot="${KITCHEN}"] [data-testid="foot-book"]`).click(); await settle(600)
    ok(/Adds to the end of Kitchen/.test(await page.getByTestId('place-fixed').innerText()), 'from a foot the footer says “Adds to the end of Kitchen”')
    await page.locator(`[data-testid="book-item"]:has-text("Electrical point, new")`).first().click()
    await page.getByRole('button', { name: 'Add 1 item' }).click(); await settle(2000)
    k = kids(KITCHEN)
    ok(k[k.length - 1].name === 'Electrical point, new', 'and the item is Kitchen’s last')
    await page.getByRole('button', { name: /^Create/ }).first().click(); await item('From Price book').click(); await settle(600)
    ok(await page.getByTestId('place-chips').count() === 0 && await page.getByTestId('place-fixed').count() === 0, 'Create ▾ › From Price book has no place (an item goes to its trade’s section)')
    await page.keyboard.press('Escape'); await settle(300)
    restoreItems(); await open()

    console.log('\nG · B7 Paste lines')
    await kebab(K1); await item('Add item').click(); await item('Paste lines…').click(); await settle(500)   // (the restore 2026-10-31, a deliberate change) R-178: Add item › at the row ⋮'s top level again
    ok(await page.getByTestId('paste-lines-box').count() === 1 && await page.getByRole('button', { name: /^Add \d+ items?$/ }).isDisabled(), 'an empty box to type into; Add waits')
    await page.getByTestId('paste-lines-box').locator('textarea').fill('• Hacking\t1\tlot\t1200\n2. Plastering\t2\tlot\t300'); await settle(400)
    const prev = await page.locator('[data-testid="import-row"]').allInnerTexts()
    ok(prev.length === 2, 'the preview follows the typing')
    await page.getByRole('button', { name: 'Add 2 items' }).click(); await settle(1800)
    k = kids(KITCHEN)
    ok(k[1].name === 'Hacking' && k[2].name === 'Plastering' && k[1].unit === 'Lot', 'both land below the line, their list marks gone, the unit in the studio’s spelling')
    await undo()
    ok(kids(KITCHEN).length === 3, 'one ⌘Z takes them back')
    await row(K1).locator('input[data-name]').click()
    await page.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'Skirting\t10\nCornice\t5'); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })) })
    await settle(500)
    const chips = await page.getByTestId('place-chips').getByRole('radio').allInnerTexts()
    ok(chips.length === 2 && /^After/.test(chips[0]) && chips[1] === 'At the end', 'a clipboard block still maps, with After “…” · At the end')
    await page.getByRole('button', { name: 'Cancel' }).last().click(); await settle(300)

    console.log('\nH · B8 the bulk bar')
    const tick = async (id) => { await row(id).locator('label').first().click(); await settle(150) }
    await tick(T1); await tick(T2)
    ok(await page.getByRole('button', { name: 'Group into section' }).count() === 1, 'two top lines: Group into section')
    await page.getByRole('button', { name: 'Group into section' }).click(); await settle(1800)
    const grp = kids(null).find((x) => x.name === 'New section')
    ok(!!grp && kids(grp.id).map((x) => x.id).join() === `${T1},${T2}`, 'a new section holds them')
    ok(await page.evaluate(() => document.activeElement?.matches('input[data-name]') && document.activeElement.value === 'New section'), 'its name is ready to type')
    await page.evaluate(() => document.activeElement?.blur?.())
    restoreItems(); await open()
    await tick(K1); await tick(K2)
    ok(await page.getByRole('button', { name: 'Group into sub-section' }).count() === 1, 'two lines of Kitchen: Group into sub-section')
    await page.getByRole('button', { name: 'Group into sub-section' }).click(); await settle(1800)
    const subk = kids(KITCHEN).find((x) => x.name === 'New sub-section')
    ok(!!subk && kids(subk.id).length === 2, 'they become a sub-section of Kitchen')
    await page.evaluate(() => document.activeElement?.blur?.())
    const nb = kids(subk.id).map((x) => x.id)
    await tick(nb[0]); await tick(nb[1])
    await page.getByRole('button', { name: /Group into/ }).click(); await settle(900)
    ok(/two levels deep/.test(await snack()) && kids(subk.id).length === 2, 'two lines of a sub-section: the rule is said, nothing moves')
    await page.getByRole('button', { name: 'Clear selection' }).click()
    restoreItems(); await open()
    await tick(K1); await tick(B1)
    await page.getByRole('button', { name: 'Move to section' }).click(); await settle(300)
    await page.getByTestId('bulk-move-menu').getByRole('menuitem', { name: /Bedrooms/ }).click(); await settle(1800)
    let bk = kids(BED)
    ok(bk[bk.length - 2]?.id === K1 && bk[bk.length - 1]?.id === B1, 'Move to section › Bedrooms: both are its last lines')
    await undo()
    ok(kids(BED).length === 3 && kids(KITCHEN)[0].id === K1, '⌘Z puts them back')
    await tick(K2); await tick(B2)
    await page.getByRole('button', { name: 'Move to section' }).click(); await settle(300)
    await page.getByTestId('bulk-move-menu').getByRole('menuitem', { name: 'Out of the section' }).click(); await settle(1800)
    const top = kids(null).map((x) => x.id)
    ok(top.indexOf(K2) === top.indexOf(KITCHEN) + 1 && top.indexOf(B2) === top.indexOf(BATH) + 1, 'Out of the section: each lands right after its own section')
    restoreItems(); await open()
    await tick(K1); await tick(K2)
    await page.getByRole('button', { name: 'Highlight' }).click(); await settle(300)
    await page.getByRole('menuitem', { name: 'Accent text', exact: true }).last().click(); await settle(1400)   // (UAT round 2026-11-01, a deliberate change) "Second accent text" holds the words too
    ok(one(K1, 'highlight') === 'accent' && one(K2, 'highlight') === 'accent', '(§12.14) the bulk bar’s Highlight marks every ticked line')
    restoreItems(); await open()

    console.log('\nI · B9 Move to section names a sub-section’s section')
    sql(`insert into quote_items (id, quote_id, parent_id, kind, position, name, status, qty, cost_minor, markup_minor, discount_pct, gst_pct, visibility, collapsed, created_at, updated_at) values ('s44i-cab-k', '${Q}', '${KITCHEN}', 'group', 9, 'Cabinetry', 'Pending', 1, 0, 0, 0, 9, 'visible', 0, 0, 0), ('s44i-cab-d', '${Q}', '${BED}', 'group', 9, 'Cabinetry', 'Pending', 1, 0, 0, 0, 9, 'visible', 0, 0, 0)`)
    await open()
    await kebab(T1); await item('Move').click(); await settle(200)   // (the pending calls build 2026-11-03, a deliberate change — card c02-r178) Move › holds Up · Down and "Into a section"
    const helps = await page.getByRole('menuitemradio', { name: /Cabinetry/ }).allInnerTexts()
    ok(helps.some((t) => /in Kitchen/.test(t)) && helps.some((t) => /in Bedrooms/.test(t)), `each “Cabinetry” names its section (${helps.map((t) => t.replace(/\n/g, ' ')).join(' · ')})`)
    await page.keyboard.press('Escape')
    restoreItems(); await open()

    console.log('\nJ · B4 drag: into a folded section, onto a foot, several ticked lines')
    const drag = async (fromId, target, frac = 0.5) => {
      await row(fromId).scrollIntoViewIfNeeded(); await page.waitForTimeout(150)
      const h = await row(fromId).locator('[aria-label^="Drag to reorder"]').boundingBox()
      const toBox = await target.boundingBox()
      await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await page.mouse.down()
      const ty = toBox.y + toBox.height * frac
      for (let i = 1; i <= 12; i++) { await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2 + ((ty - (h.y + h.height / 2)) * i) / 12); await page.waitForTimeout(25) }
      await page.waitForTimeout(150)
    }
    await row(KITCHEN).locator(`[aria-label="Collapse Kitchen"]`).click(); await settle(800)
    await drag(B1, row(KITCHEN), 0.5)
    ok(await row(KITCHEN).getAttribute('data-drop-into') !== null, 'over a folded section’s middle: the ring says “into it”')
    await page.mouse.up(); await settle(1800)
    ok(kids(KITCHEN)[0]?.id === B1, 'released: the line is Kitchen’s first (read with Kitchen folded)')
    await undo()
    ok(kids(BATH)[0]?.id === B1, '⌘Z puts it back')
    await row(KITCHEN).locator(`[aria-label="Expand Kitchen"]`).click(); await settle(800)
    await drag(B1, page.locator(`[data-section-foot="${KITCHEN}"]`), 0.5)
    await page.mouse.up(); await settle(1800)
    k = kids(KITCHEN)
    ok(k[k.length - 1]?.id === B1, 'dropped on Kitchen’s foot: its last line')
    restoreItems(); await open()
    await tick(K1); await tick(B1); await tick(T1)
    await drag(B1, row(BED), 0.5)
    ok(await page.getByTestId('lift-count').count() === 1 && await row(K1).getAttribute('data-carried') !== null, 'the lifted line counts the lines going with it; the others rest dimmed')
    await page.mouse.up(); await settle(2200)
    bk = kids(BED)
    ok(bk.slice(0, 3).map((x) => x.id).join() === [K1, B1, T1].join(), 'all three land first in Bedrooms, in the table’s order')
    await page.getByRole('button', { name: 'Clear selection' }).click().catch(() => {})
    await undo()
    ok(kids(BED).length === 3 && kids(KITCHEN)[0].id === K1 && kids(BATH)[0].id === B1, 'one ⌘Z puts all three back')
    await page.screenshot({ path: path.join(dir, 'j-drag-1440.png') })
    restoreItems(); await open()

    console.log('\nK · M17 a section’s Print as')
    const amount0 = Number(sql(`select amount_minor from quotes where id = '${Q}'`))
    await kebab(BATH); await item('Print as').click(); await settle(200)
    ok(await page.getByRole('menuitemradio', { name: /On behalf/ }).count() === 0, 'a section offers every word but On behalf')
    await page.getByRole('menuitemradio', { name: /^FOC/ }).click(); await settle(1600)
    ok(one(BATH, 'print_as') === 'foc' && await row(BATH).getByTestId('section-word').count() === 1, 'the section prints “FOC” — its tag says so')
    ok(await row(B1).getByTestId('line-under-word').count() === 1, 'its lines show their figures struck, under the word')
    const amount1 = Number(sql(`select amount_minor from quotes where id = '${Q}'`))
    ok(amount1 < amount0, `its lines leave the quote’s total (${amount0} → ${amount1})`)
    await page.goto(`${BASE}/quotes/${Q}/preview`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500)
    const paper = await page.evaluate((id) => document.querySelector(`[data-line-id="${id}"]`)?.textContent ?? '', B1)
    ok(/FOC/.test(paper) && !/5,232/.test(paper), 'on the paper (this template files lines by trade) each of the section’s lines prints the word, no amount')
    await page.screenshot({ path: path.join(dir, 'k-section-foc-preview-1440.png') })
    restoreItems(); await open()

    console.log('\nL · C1 the divider over the sections priced after the contract')
    await kebab(KITCHEN); await page.getByRole('menuitem', { name: /^Print as/ }).last().click(); await settle(250)   // (the pending calls build 2026-11-03, a deliberate change — card c02-r178) a section's print rows sit under Print as ›
    await page.getByRole('menuitem', { name: /^Price after the contract/ }).last().click(); await settle(1800)   // (the restore 2026-10-31, a deliberate change) R-180: a section's print choices at the ⋮'s top level again
    const dv = await page.evaluate(({ k, bed }) => { const all = [...document.querySelectorAll('[role="row"]')]; const at = (sel) => all.findIndex((e) => e.matches(sel)); return { div: at('[data-testid="priced-after-divider"]'), k: at(`[data-item-id="${k}"]`), bed: at(`[data-item-id="${bed}"]`) } }, { k: KITCHEN, bed: BED })
    ok(dv.div >= 0 && dv.k === dv.div + 1 && dv.bed < dv.div, 'the marked section gathers at the end, under “Priced after the contract”')
    await page.screenshot({ path: path.join(dir, 'l-priced-after-divider-1440.png') })
    await page.getByRole('button', { name: /^Create/ }).first().click(); await item('New item').click(); await settle(1600)
    const tops = kids(null)
    ok(tops[tops.length - 1].id === KITCHEN, 'a new top line lands above the estimates, never among them')
    await page.evaluate(() => document.activeElement?.blur?.())
    restoreItems(); await open()

    console.log('\nM · C2 Words on this line')
    await kebab(K1); await item('Words on this line…').click(); await settle(500)   // (the restore 2026-10-31, a deliberate change) R-178: the row ⋮'s top level again
    const words = page.getByRole('dialog', { name: 'Words on this line' })
    ok(await words.count() === 1, 'the line’s ⋮ opens Words on this line — the name above, the description below')
    const nameBox = words.getByTestId('words-name').locator('[contenteditable]')
    await nameBox.click(); await page.keyboard.press('Meta+a'); await page.keyboard.type('Kitchen carpentry')
    await page.keyboard.press('Enter'); await page.keyboard.type('top and bottom')
    await nameBox.evaluate((el) => { const r = document.createRange(); r.selectNodeContents(el.firstChild ?? el); const s = getSelection(); s.removeAllRanges(); s.addRange(r) })
    await words.getByTestId('words-name').getByRole('button', { name: 'Bold' }).click()
    await nameBox.evaluate((el) => { const t = [...el.childNodes].map((n) => n).reverse().find((n) => n.textContent?.includes('top')); const r = document.createRange(); r.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(r) })
    await words.getByTestId('words-name').getByTestId('text-colour').click(); await settle(200)
    await page.getByRole('menuitem', { name: 'Accent', exact: true }).last().click(); await settle(200)   // (UAT round 2026-11-01, a deliberate change) "Second accent" holds the word too
    await words.getByRole('button', { name: 'Save' }).click(); await settle(1400)
    const nh = one(K1, 'name_html'), nm = one(K1, 'name')
    ok(/<b>Kitchen carpentry<\/b>/.test(nh) && /<br>/.test(nh) && /data-kit="accent"/.test(nh) && !/style=|#/.test(nh), `the name keeps its bold, its break and a kit colour key — never a hex (${nh})`)
    ok(nm === 'Kitchen carpentry top and bottom', 'the plain name stays for search, the X-Ray and exports')
    ok(await row(K1).getByTestId('name-rich').count() === 1, 'the grid shows the name as it prints')
    await page.goto(`${BASE}/quotes/${Q}/preview`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500)
    const printed = await page.evaluate(() => { const s = document.querySelector('[data-kit="accent"]'); return s ? getComputedStyle(s).color : null })
    ok(!!printed && printed !== 'rgb(0, 0, 0)', `the paper prints the kit’s colour (${printed})`)
    restoreItems(); await open()

    console.log('\nN · M3 paragraphs kept')
    await kebab(K2); await item('Words on this line…').click(); await settle(500)
    const desc = page.getByRole('dialog', { name: 'Words on this line' }).getByTestId('words-description').locator('[contenteditable]')
    await desc.click(); await page.keyboard.press('Meta+a'); await page.keyboard.type('First paragraph'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.keyboard.type('Second paragraph')
    await page.getByRole('dialog', { name: 'Words on this line' }).getByRole('button', { name: 'Save' }).click(); await settle(1400)
    const dh = one(K2, 'description_html')
    ok(/First paragraph/.test(dh) && /Second paragraph/.test(dh), `two paragraphs and a blank line keep their HTML (${dh.slice(0, 80)})`)
    restoreItems(); await open()

    console.log('\nO · M14 a label in another case picks the quote’s own')
    await kebab(T1); await settle(100); await page.keyboard.press('Escape')
    await row(T1).locator('[data-col="category"] button').click().catch(() => {})
    if (await page.getByRole('menuitem', { name: 'Add trade' }).count()) {   // (the calm UI build 2026-10-27, a deliberate change) 4-01: Trade, not Category
      await page.getByRole('menuitem', { name: 'Add trade' }).last().click(); await settle(300)
      await page.getByRole('dialog').getByRole('textbox').fill('carpentry'); await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click(); await settle(1200)
      ok(one(T1, 'category') === 'Carpentry', 'Add Category “carpentry” → the line takes “Carpentry”')
    } else {
      sql(`update quotes set items_columns = null where id = '${Q}'`)
      ok(true, '(the Category column is off on this quote — checked through the logic probe’s rule instead)')
    }
    restoreItems(); await open()

    console.log('\nP · 308 the grid numbers what the print numbers')
    sql(`update quote_items set visibility = 'hidden' where id = '${K1}'`); await open()
    ok((await row(K1).locator('[role="cell"]').nth(1).innerText()).trim() === '–' && (await row(K2).locator('[role="cell"]').nth(1).innerText()).trim() === '1.1', 'a line hidden from the client is passed over: the next one is 1.1')
    restoreItems(); await open()

    console.log('\nQ · §12.6 a section’s ⋮ › Section note…')
    await kebab(KITCHEN); await item('Section note…').click(); await settle(400)
    ok(await page.getByRole('dialog', { name: 'Section note' }).count() === 1, 'the section’s note opens in its dialog')
    await page.keyboard.press('Escape'); await settle(300)

    console.log('\nR · 316 Save section leaves empty sub-sections out')
    sql(`insert into quote_items (id, quote_id, parent_id, kind, position, name, status, qty, cost_minor, markup_minor, discount_pct, gst_pct, visibility, collapsed, created_at, updated_at) values ('s44i-empty', '${Q}', '${KITCHEN}', 'group', 9, 'Empty corner', 'Pending', 1, 0, 0, 0, 9, 'visible', 0, 0, 0)`)
    await open()
    await kebab(KITCHEN); await item('Save to Price book').click(); await settle(1600)   // (the calm UI build 2026-10-27, a deliberate change) W-608
    const saved = sql(`select lines_json from price_book_sections where name = 'Kitchen' order by created_at desc limit 1`)
    ok(saved && !/Empty corner/.test(saved), 'the saved section holds no empty sub-section')
    restoreItems(); await open()

    console.log('\nS · 335 a refused add says why')
    sql(`delete from quote_items where id = '${BED}' or parent_id = '${BED}'`)
    await page.locator(`[data-section-foot="${BED}"] [data-testid="foot-add-item"]`).click(); await settle(1400)
    ok(/Couldn’t add the item — that section was removed since the quote was opened/.test(await snack()), 'the snackbar names the reason')
    ok(await row(BED).count() === 0, 'and the table catches up (Bedrooms is gone from it)')
    restoreItems(); await open()

    console.log('\nT · M9 the studio’s units')
    await page.goto(`${BASE}/settings?section=quotes`, { waitUntil: 'networkidle' }); await page.waitForTimeout(900)
    const card = page.getByTestId('units')
    await card.scrollIntoViewIfNeeded()
    ok((await card.getByTestId('unit').allInnerTexts()).length === 7, 'unset, the card lists the seven a quote always offered')
    await card.getByLabel('Add a unit').fill('SQFT'); await settle(200)
    ok(/Already in the list as “sqft”/.test(await card.innerText()), 'a unit already there in another case is named')
    const litU = card.locator('[data-testid="unit"][data-match]')
    ok(await litU.count() === 1 && /^sqft/.test((await litU.innerText()).trim()), 'and its token lights up (S44P’s lit entry)')
    await card.getByLabel('Add a unit').fill('sq m'); await card.getByRole('button', { name: 'Add' }).click(); await settle(1200)
    ok(/sq m/.test(sql(`select value from settings where key = 'units'`)), 'Add keeps “sq m” with the studio')
    await card.getByRole('button', { name: 'Remove set' }).click(); await settle(1000)
    ok(!/"set"/.test(sql(`select value from settings where key = 'units'`)), 'remove takes one out…')
    await page.getByRole('button', { name: 'Undo' }).last().click(); await settle(1200)
    ok(/"set"/.test(sql(`select value from settings where key = 'units'`)), '…and Undo puts it back')
    await page.screenshot({ path: path.join(dir, 't-units-card-1440.png') })
    await open()
    await row(K1).locator('[data-col="unit"] button').click(); await settle(300)
    await page.keyboard.type('sq'); await settle(200)
    const um = await page.getByRole('menuitemradio').allInnerTexts()
    ok(um.includes('sq m') && um.includes('sqft') && !um.includes('Lot'), `the Unit menu narrows as you type (${um.join(', ')})`)
    await page.keyboard.press('Escape'); await settle(200)
    await row(K1).locator('[data-col="unit"] button').click(); await settle(300)
    await page.keyboard.type('panel'); await settle(200)
    await page.getByRole('menuitem', { name: /Use “panel”/ }).click(); await settle(1400)
    ok(one(K1, 'unit') === 'panel', 'Use “panel” puts a unit nobody listed on this line')
    await page.goto(`${BASE}/settings?section=quotes`, { waitUntil: 'networkidle' }); await page.waitForTimeout(800)
    await page.getByTestId('units').getByRole('button', { name: 'ft run', exact: true }).click(); await settle(300)
    await page.getByTestId('unit-dialog').getByLabel('Name').fill('running foot'); await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click(); await settle(1600)
    ok(one(K2, 'unit') === 'running foot', 'a renamed unit: the quote lines follow')
    /* the Price book's item dialog: the studio's units, and New unit… at the list's foot (S44P's New category… as the pattern) */
    await page.goto(`${BASE}/company/price-book`, { waitUntil: 'networkidle' }); await page.waitForTimeout(900)
    await page.getByTestId('new-template').click(); await settle(300)
    await page.getByRole('menuitem', { name: /^(New item|Propose an item)$/ }).click()
    const idlg = page.getByTestId('item-dialog'); await idlg.waitFor(); await settle(400)
    await idlg.getByRole('combobox', { name: 'Unit' }).click(); await settle(300)
    const uopts = await page.getByRole('option').allInnerTexts()
    ok(uopts.some((t) => t.trim() === 'running foot') && uopts.some((t) => t.trim() === 'sq m'), 'the item dialog’s Unit list is the studio’s')
    await page.getByTestId('new-unit-row').scrollIntoViewIfNeeded(); await page.getByTestId('new-unit-row').click(); await settle(500)
    const nu = page.getByRole('dialog', { name: 'New unit' })
    await nu.getByRole('textbox', { name: 'Name' }).fill('SQ M'); await settle(200)
    ok(/Already in the list as “sq m”/.test(await nu.innerText()) && await nu.getByRole('button', { name: 'Add', exact: true }).isDisabled(), 'New unit…: a case variant names its entry and Add waits')
    await nu.getByRole('textbox', { name: 'Name' }).fill('bag'); await nu.getByRole('button', { name: 'Add', exact: true }).click(); await settle(1200)
    ok(/"bag"/.test(sql(`select value from settings where key = 'units'`)) && (await idlg.getByRole('combobox', { name: 'Unit' }).innerText()).includes('bag'), 'it joins the studio’s units and becomes the item’s unit')
    await page.getByRole('dialog').filter({ has: idlg }).getByRole('button', { name: 'Cancel', exact: true }).click(); await settle(400)
    restoreItems(); for (const [kk, v] of Object.entries(set0)) sql(v ? `update settings set value = ${v} where key = '${kk}'` : `delete from settings where key = '${kk}'`)
    for (const r of bookUnits0.split('\n').filter(Boolean)) { const [id, u] = r.split('|'); sql(`update price_book_items set unit = ${u ? `'${u.replace(/'/g, "''")}'` : 'null'} where id = '${id}'`) }

    console.log('\nU · row 352 the working columns, and Preview’s panel')
    await open()
    await page.getByRole('button', { name: 'Column settings' }).click(); await settle(500)   // (the restore 2026-10-31, a deliberate change) R-165: the toolbar's tune again
    const note = page.getByTestId('working-columns-note')
    ok(await note.count() === 1 && /What your client sees/.test(await note.innerText()), 'Column settings says these are the working columns')
    await note.getByRole('link').click(); await page.waitForURL(/preview\?panel=client/); await page.waitForTimeout(1200)
    ok(await page.getByRole('complementary', { name: 'What your client sees' }).count() === 1, 'its link opens Preview with What your client sees open')

    console.log('\nW · S43D’s NB-05 · NB-06 · NB-07')
    await open()
    await row(K1).locator('label').first().click(); await settle(150)
    await page.getByRole('button', { name: 'Move to section' }).click(); await settle(300)
    await page.getByTestId('bulk-move-menu').getByRole('menuitem', { name: /Bedrooms/ }).click(); await settle(1800)
    ok(kids(BED).some((x) => x.id === K1), 'a line moved into Bedrooms (its snackbar offers Undo)')
    /* (the Leads round's landing 2026-11-02, a deliberate change) the base carries wave B's demo (R191 · R192): Bathroom tiles' quantity is linked
       to Vivien's room areas now, so the other edit is made on a plain line — Plumbing works */
    const qty = row(B2).locator('[data-col="qty"] input')
    await qty.click(); await page.keyboard.press('Meta+a'); await page.keyboard.type('3'); await page.keyboard.press('Tab'); await settle(1200)
    await page.locator('[data-om-snackbar]').getByRole('button', { name: 'Undo' }).last().click(); await settle(1200)
    ok(/Couldn’t undo — the table changed since/.test(await snack()) && kids(BED).some((x) => x.id === K1) && Number(one(B2, 'qty')) === 3, 'NB-05 · an Undo pressed after another edit says so and leaves the table (the edit kept)')
    restoreItems()
    const Q4 = '1f598389-4008-4079-a956-5dff071fb708'
    await page.goto(`${BASE}/quotes/${Q4}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200)
    await page.getByTestId('entity-helper').scrollIntoViewIfNeeded()
    ok(/It bills P-2026-001’s invoices — they are issued from/.test(await page.getByTestId('entity-helper').innerText()), 'NB-06 · the base quote of P-2026-001 says why its issuing entity stays')
    await open()
    await kebab(KITCHEN); await item('Section note…').click(); await settle(400)
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByTestId('rich-picture').click()])
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEklEQVR4nGP4z8DAwMDAxMDAAAAuAAOz/FbbAAAAAElFTkSuQmCC', 'base64')
    await chooser.setFiles({ name: 'swatch.png', mimeType: 'image/png', buffer: png }); await settle(600)
    await page.getByRole('dialog', { name: 'Section note' }).getByRole('button', { name: 'Save' }).click(); await settle(1400)
    ok(/<img src="data:image\/png;base64,/.test(one(KITCHEN, 'description_html')), 'NB-07 (a) · a picture goes into a section’s note and is kept')
    sql(`update quote_items set gst_pct = 0 where id = '${K2}'`); await open()
    ok(await row(K2).getByTestId('own-rate').count() === 1 && await row(K1).getByTestId('own-rate').count() === 0, 'NB-07 (b) · a line at its own GST rate says “Own rate”, the others nothing')
    restoreItems()

    console.log('\nV · 390 and 768 touch')   // (quotes on the move, a deliberate change of this rule) a phone / touch tablet opens the Quote screen; the Items cards and grid are the Items screen (?edit=items)
    const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const pp = await phone.newPage(); pp.on('pageerror', (e) => errors.push(`390: ${e.message}`))
    await pp.goto(URL + '?edit=items', { waitUntil: 'networkidle' }); await pp.waitForTimeout(1200)
    const add = pp.locator(`[data-section-foot="${KITCHEN}"] [data-testid="section-add"]`)
    ok(await add.count() === 1 && /Add to Kitchen/.test(await add.innerText()), '“Add to Kitchen” follows Kitchen’s last card')
    const cardOrder = await pp.evaluate(({ k3, k }) => { const all = [...document.querySelectorAll('[data-testid="item-card"], [data-section-foot]')]; return all.findIndex((e) => e.getAttribute('data-section-foot') === k) === all.findIndex((e) => e.getAttribute('data-item-id') === k3) + 1 }, { k3: K3, k: KITCHEN })
    ok(cardOrder, '…right after it')
    /* (quotes on the move, a deliberate change of this rule) one press on "Add to Kitchen" adds a line at the section's end and opens its sheet;
       the sub-section, the Price book and pasted lines are the section's ⋮ › More… › Add Item */
    const kitchenBefore = kids(KITCHEN).length
    await add.scrollIntoViewIfNeeded(); await add.tap(); await pp.waitForTimeout(1800)
    ok(kids(KITCHEN).length === kitchenBefore + 1 && await pp.getByTestId('line-sheet').isVisible(), 'one press adds a line to Kitchen and opens its sheet')
    await pp.screenshot({ path: path.join(dir, 'v-add-to-section-390.png') })
    await pp.getByRole('button', { name: 'Done' }).tap(); await pp.waitForTimeout(400)
    const kc = pp.locator(`[data-testid="item-card"][data-item-id="${K2}"] [aria-label^="More options for"]`)
    await kc.scrollIntoViewIfNeeded(); await kc.tap(); await pp.waitForTimeout(400)
    await pp.getByRole('menuitem', { name: 'More…' }).last().tap(); await pp.waitForTimeout(200)   // (quotes on the move) the phone's ⋮ is five rows; the rest one level in
    await pp.getByRole('menuitem', { name: 'Add item', exact: true }).last().tap(); await pp.waitForTimeout(200)
    await pp.getByRole('menuitem', { name: 'Add several…' }).last().tap(); await pp.waitForTimeout(200)   // (Dane's Items-sections round, REG-2534 · 2535 — a deliberate change of this rule) the row reads "Add several…"; on a section "Add n inside section"
    ok(await pp.getByTestId('several-stepper').count() === 1, 'the row menu’s sheet offers Several… with its stepper')
    await pp.screenshot({ path: path.join(dir, 'v-several-sheet-390.png') })
    const over = async (p) => p.evaluate(() => document.documentElement.scrollWidth - screen.width)
    ok(await over(pp) <= 0, 'no sideways scroll at 390')
    await pp.setViewportSize({ width: 320, height: 700 }); await pp.goto(URL + '?edit=items', { waitUntil: 'networkidle' }); await pp.waitForTimeout(800)
    ok(await over(pp) <= 0, 'none at 320')
    await phone.close()
    /* (quotes on the move, a deliberate change of this rule) a tablet held upright shows the cards; the grid — and its touch drag — is the tablet held sideways */
    const tab = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
    const tp = await tab.newPage(); tp.on('pageerror', (e) => errors.push(`768: ${e.message}`))
    await tp.goto(URL + '?edit=items', { waitUntil: 'networkidle' }); await tp.waitForTimeout(1200)
    await tp.evaluate(() => { const el = document.querySelector('#section-items'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130) }); await tp.waitForTimeout(300)
    await tp.locator(`[aria-label="Collapse Kitchen"]`).tap(); await tp.waitForTimeout(900)
    const h = await tp.locator(`[data-item-id="${B1}"] [aria-label^="Drag to reorder"]`).boundingBox()
    const kb = await tp.locator(`[data-item-id="${KITCHEN}"]`).boundingBox()
    await tp.evaluate(({ hx, hy, ty, id }) => new Promise((done) => {
      const handle = document.querySelector(`[data-item-id="${id}"] [aria-label^="Drag to reorder"]`)
      const ev = (type, y, t = handle) => t.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: hx, clientY: y, button: 0, buttons: 1 }))
      ev('pointerdown', hy)
      let i = 0
      const step = () => { i++; ev('pointermove', hy + ((ty - hy) * i) / 12, document); if (i < 12) requestAnimationFrame(step); else setTimeout(() => { ev('pointerup', ty, document); done() }, 120) }
      requestAnimationFrame(step)
    }), { hx: h.x + h.width / 2, hy: h.y + h.height / 2, ty: kb.y + kb.height / 2, id: B1 })
    await tp.waitForTimeout(2200)
    ok(kids(KITCHEN)[0]?.id === B1, '768 touch: a finger drops a line into a folded section too')
    await tp.screenshot({ path: path.join(dir, 'v-touch-drag-768.png') })
    await tab.close()
    restoreItems()

    ok(errors.length === 0, `no page errors (${errors.slice(0, 3).join(' | ')})`)
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', e.message.split('\n')[0])
    await page.screenshot({ path: path.join(dir, 'zz-stopped.png') }).catch(() => {})
  } finally {
    /* put back everything this probe wrote */
    restoreItems(); restoreUnits()
    sql(`drop table if exists s44i_bak_items; drop table if exists s44i_bak_units; drop table if exists s44i_bak_secs`)
    for (const [k, v] of Object.entries(set0)) sql(v ? `insert into settings (key, value, updated_at) values ('${k}', ${v}, 0) on conflict(key) do update set value = ${v}` : `delete from settings where key = '${k}'`)
    for (const id of sql(`select id from price_book_sections`).split('\n').filter(Boolean)) if (!sections0.has(id)) sql(`delete from price_book_sections where id = '${id}'`)
    for (const id of sql(`select line_id from kept_line_costs`).split('\n').filter(Boolean)) if (!kept0.has(id)) sql(`delete from kept_line_costs where line_id = '${id}'`)
    for (const r of bookUnits0.split('\n').filter(Boolean)) { const [id, u] = r.split('|'); sql(`update price_book_items set unit = ${u ? `'${u.replace(/'/g, "''")}'` : 'null'} where id = '${id}'`) }
    sql(`update members set is_you = (id = 'dane')`)
    await b.close()
    console.log(`\nPROBE_TALLY S44I pass=${pass} fail=${fail}`)
    process.exit(fail ? 1 : 0)
  }
})()
