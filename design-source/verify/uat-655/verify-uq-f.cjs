// F · the first wave's five answers — the studios' UAT, Quotes round, wave A (2026-11-01; .claude/calm-build/uq/brief2.md, answers 1–5).
// One check (or a few) per answer, each asserting the rule it builds:
//  1 (row 521, Style ID) a line is a package by its ⋮ › Print as › A package — never by its name (1.0 guessed it from the name). It prints its
//    scope (its whole description, the values blank, its name only when it says more than what it totals), then "Total {trade} Cost:" in bold,
//    right-aligned, its quantity and unit ("1 package") and its amount in a box; it counts as any line; the template's words; a section is
//    never a package; the client's page and the phone's cards too; A4 and Letter
//  2 (QP1's Q-3) a line shown without its price, or hidden from the client, counts in its section's sum — the sub-totals and the Summary add
//    up to the total; the client's page prints the same sums and never the hidden line
//  3 (QS2's Q-1; rows 514 · 515) the view-only link /quote/<token> closes once another quote on the lead is confirmed or signed: the same
//    notice, nothing of the quote, its card closed, Viewed never stamped, an open page turns to the notice; the decided quote's own look
//    stays; sharing it again opens it
//  4 (QS2's Q-3; row 620) the signed copy prints its signing record compact, straight after the signatures — never on a page of its own; the
//    client's desk page still folds it to "Signing record ›"
//  5 (the kit colours) a seventh brand-kit colour, "Second accent": the brand kit, the template editor's colours, the section bands, the
//    grand total's band, a row's highlight, a line's words — never a free hex — and the print follows the kit when it changes
// Run against `next start` on a scratch copy of the demo DB — never local.db. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3662 NODE_PATH=<repo>/node_modules node verify-uq-f.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execFileSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-f')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3662'
const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', DB, q]).toString().trim()   // no shell between: a value with "$" goes in as written
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'uq-f-'))
const figure = (s) => Number(String(s).replace(/[^\d.-]/g, '') || 'NaN')
const NOW = Math.floor(Date.now() / 1000)
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
/* a PDF's words, page by page (pdf.js, the app's own copy) */
const pdfTexts = async (buf) => {
  const lib = await import(require('url').pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.mjs')).href)
  const doc = await lib.getDocument({ data: new Uint8Array(buf), useSystemFonts: true }).promise
  const out = []
  for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str).join(' ').replace(/\s+/g, ' '))
  return out
}

/* the demo's records, read by what they are */
const Q = one(`select id from quotes where number = 'OM-10001' and kind = 'quote' and deleted_at is null`)                    // a Draft with sections and loose lines
const SEC = one(`select id from quote_items where quote_id = '${Q}' and kind = 'group' and name = 'Bathrooms'`)
const PLUMB = one(`select id from quote_items where parent_id = '${SEC}' and kind = 'item' and name like 'Plumbing%'`)
const SHOWER = one(`select id from quote_items where parent_id = '${SEC}' and kind = 'item' and name like 'Glass shower%'`)
const VANITY = one(`select id from quote_items where parent_id = '${SEC}' and kind = 'item' and name like 'Bathroom vanity%'`)
const TILES = one(`select id from quote_items where parent_id = '${SEC}' and kind = 'item' and name like 'Bathroom tiles%'`)
const SERENA = one(`select id from leads where name like 'Serena%' and deleted_at is null`)
const Q7 = one(`select id from quotes where lead_id = '${SERENA}' and kind = 'quote' and status = 'Sent to Client' and deleted_at is null`)
const Q7_TOKEN = one(`select coalesce(confirm_token, id) from quotes where id = '${Q7}'`)
const Q7_LINE = one(`select id from quote_items where quote_id = '${Q7}' and kind = 'item' and status <> 'Declined' and optional = 0 and print_as is null and description is not null and parent_id is not null order by position limit 1`)
const Q7_HIDE = one(`select id from quote_items where quote_id = '${Q7}' and kind = 'item' and status <> 'Declined' and optional = 0 and print_as is null and id <> '${Q7_LINE}' and parent_id is not null order by position limit 1`)
const SIGNED_C = one(`select id || '|' || coalesce(sign_token, id) from contracts where status = 'Signed' and signed_body is not null and source <> 'uploaded' and deleted_at is null order by signed_at limit 1`).split('|')

/* the probe's own records */
const TPL = 'probe-uq-f-template'
const B = 'probe-uq-f-quote-b', B_NO = 'OM-PROBE-F', B_TOKEN = 'probeUqFconfirmTokenAA', B_VIEW = 'probeUqFviewTokenAAAAA', Q7_VIEW = 'probeUqFviewTokenQ7AAA'
const SCOPE = ['Supply & replace the kitchen water inlet copper pipe.', 'Supply & install the PVC drainage pipe for the new sink.', 'Install the kitchen sink and tap mixer.', '> Includes: PUB submission']

/* every row this probe touches, whole — put back column by column (S44T's pattern) */
const BK = []
const backup = (table, where, key = 'id') => { const t = `uqf_bk_${BK.length}`; sql(`drop table if exists ${t}; create table ${t} as select * from ${table} where ${where}`); BK.push({ t, table, where, key }) }
const restoreAll = () => {
  for (const { t, table, where, key } of BK.slice().reverse()) {
    const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('${table}')`)
    sql(`delete from ${table} where (${where}) and ${key} not in (select ${key} from ${t})`)
    sql(`update ${table} set (${cols}) = (select ${cols} from ${t} where ${t}.${key} = ${table}.${key}) where ${key} in (select ${key} from ${t}); insert or ignore into ${table} select * from ${t}; drop table ${t}`)
  }
}
const writeJson = (name, v) => { const f = path.join(TMP, name); fs.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v)); return f }

/* The probe's template: the Items table (the quote's own sections, the first line of each description), the Totals, a Summary, the T&Cs. */
const col = (key, label, on, width, align, extra = {}) => ({ key, label, on, width, align, ...extra })
const baseDesign = () => ({
  page: { paper: 'A4', margins: { top: 18, right: 18, bottom: 18, left: 18 }, watermark: '', dateFormat: 'short' },
  brand: {},
  blocks: [
    { id: 'it', kind: 'items', groupBy: 'none', subGroupBy: 'none', sectionLabel: 'letters', numbering: 'group', bandStyle: 'grey', groupNotes: false, groupNoteStyle: { role: 'small', italic: true, color: 'grey' }, areaStyle: { role: 'table', weight: 700, underline: true },
      columns: [col('no', '#', true, 10, 'center'), col('item', 'Item', true, 0, 'left'), col('qty', 'Qty', true, 14, 'right'), col('unit', 'Unit', true, 16, 'left'), col('qtyUnit', 'Qty · Unit', false, 20, 'right'), col('unitPrice', 'Rate', true, 22, 'right'), col('discount', 'Disc.', false, 14, 'right'), col('optional', 'Optional', false, 24, 'right'), col('total', 'Amount', true, 26, 'right')],
      headerRow: 'ruled', headerStyle: { role: 'small', weight: 700, color: 'grey' }, descriptions: 'first', descriptionStyle: { role: 'small', color: 'grey' }, photos: false,
      subtotals: true, subtotalLabel: 'Sub-total for {section}', lumpSum: false, zeroAmount: 'FOC', currency: 'none', grid: false, fillPage: false, ruled: true, zebra: false, density: 'normal', pageTotals: false, pageTotalLabel: 'Total for page {n}',
      keepGroups: false, groupNewPage: false, hiddenItems: 'omit', optionalSection: true, optionalTitle: 'Optional works', style: { role: 'table' } },
    { id: 'tt', kind: 'totals', layout: 'right', width: 76, rules: 'top', style: { role: 'body' }, totalStyle: { role: 'body', weight: 700 }, lines: [{ key: 'subtotal', label: 'Subtotal', on: true }, { key: 'gst', label: 'GST {gst_rate}', on: true }, { key: 'total', label: 'Grand total', on: true }] },
    { id: 'sm', kind: 'summary', title: 'Summary', titleStyle: { role: 'body', weight: 700 }, style: { role: 'body' }, totalStyle: { role: 'body', weight: 700 }, nameHead: 'Description', amountHead: 'Amount', totalLabel: 'Grand total', lines: 'boxed' },
    { id: 'tm', kind: 'terms', title: 'Terms and Conditions', titleStyle: { role: 'body', weight: 700 }, style: { role: 'small' }, numbered: true, grid: false },
  ],
})
let design = baseDesign()
const block = (id) => design.blocks.find((x) => x.id === id)
const putDesign = () => { const f = writeJson('design.json', design); sql(`update quote_templates set design_json = cast(readfile('${f}') as text), updated_at = strftime('%s','now') where id = '${TPL}'; update quote_template_versions set design_json = cast(readfile('${f}') as text) where template_id = '${TPL}'`) }
const setKit = (key, hex) => sql(`update settings set value = json_set(value, '$.kit.colors.${key}', '${hex}') where key = 'brand'`)

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const you0 = sql(`select id from members where is_you = 1`)
  backup('quotes', `id in ('${Q}', '${Q7}', '${B}')`)
  backup('quote_items', `quote_id in ('${Q}', '${Q7}', '${B}')`)
  backup('quote_payments', `quote_id = '${B}'`)
  backup('quote_templates', `id = '${TPL}'`)
  backup('quote_template_versions', `template_id = '${TPL}'`)
  backup('settings', `key = 'brand'`, 'key')
  backup('lead_events', `lead_id = '${SERENA}'`)
  if (SIGNED_C[0]) backup('contracts', `id = '${SIGNED_C[0]}'`)
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, 600) }
  const shot = (p, n, full = false) => p.screenshot({ path: path.join(dir, `${n}.png`), fullPage: full })
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  const text = async (l) => ((await l.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim()
  const style = (l, prop) => l.evaluate((el, pr) => getComputedStyle(el)[pr], prop)
  const preview = async (p, id = Q) => { await go(p, `/quotes/${id}/preview`); await p.waitForSelector('[data-page]', { timeout: 30000 }); await settle(p, 1500) }
  const docText = (p) => p.locator('[data-page]').evaluateAll((ps) => ps.map((x) => x.textContent ?? '').join(' ').replace(/\s+/g, ' '))
  const grandOf = async (p) => figure(await text(p.locator('[data-strong]').first().locator('span').last()))
  const lineMinor = (id) => Number(one(`select cast(round(qty * (cost_minor + markup_minor) * (1 - discount_pct / 100.0)) as integer) from quote_items where id = '${id}'`))

  try {
    if (!Q || !SEC || !PLUMB || !SHOWER || !VANITY || !SERENA || !Q7 || !Q7_LINE) throw new Error(`the demo's records are missing (${[Q, SEC, PLUMB, SHOWER, VANITY, SERENA, Q7, Q7_LINE].map((x) => x || '?').join(' ')})`)
    as('dane')
    /* the probe's template, published v1, and the two quotes printing through it */
    sql(`insert or replace into quote_templates (id, name, kind, is_default, created_at, status, version, paper, design_json, defaults_json, updated_at, updated_by, published_at) select '${TPL}', 'Probe UAT F', kind, 0, created_at, 'published', 1, 'A4', design_json, defaults_json, strftime('%s','now'), 'dane', strftime('%s','now') from quote_templates where is_default = 1 and deleted_at is null limit 1`)
    sql(`insert or replace into quote_template_versions (id, template_id, version, design_json, defaults_json, note, published_at, published_by) values ('probe-uq-f-v1', '${TPL}', 1, '{}', '{}', 'probe', strftime('%s','now'), 'dane')`)
    putDesign()
    sql(`update quotes set template_id = '${TPL}', template_version = 1, client_view_json = null where id in ('${Q}', '${Q7}')`)
    /* the package-to-be: a line named after its own trade, its scope in its description (Style ID's "Plumbing Works") */
    sql(`update quote_items set name = 'Plumbing Works', category = 'Plumbing Works', unit = 'package', qty = 1, description = '${SCOPE.join("' || char(10) || '")}', description_html = null, name_html = null where id = '${PLUMB}'`)
    const D = await b.newContext({ viewport: { width: 1440, height: 1024 } })
    await D.addInitScript(() => { window.open = () => null })
    const d = await page(D, 'desk')

    // ── 5 · the Second accent ───────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Answer 5 · the brand kit\'s Second accent')
    await go(d, '/company/templates/brand')
    const swatches = d.locator('#colours input[type="color"]')
    ok(await swatches.count() === 7 && await d.getByLabel('Second accent colour').count() === 1, `the brand kit holds seven named colours, the Second accent among them (${await swatches.count()})`)
    ok((await d.getByLabel('Second accent colour').inputValue()).toUpperCase() === '#008000', 'it starts as the green of Style ID\'s sample (#008000)')
    ok(/Seven named colours/.test(await text(d.locator('#colours'))), 'the card says seven')
    await d.locator('#colours').scrollIntoViewIfNeeded(); await shot(d, 'a5-brand-kit-1440')
    /* the template editor: the Brand tab lists it, and every kit swatch offers it */
    await go(d, `/templates/${TPL}`)
    await d.getByRole('tab', { name: 'Brand' }).first().click().catch(() => {})
    await settle(d, 600)
    ok(/Second accent/.test(await text(d.locator('body'))), 'the template editor\'s Brand tab lists the Second accent')
    await shot(d, 'a5-template-brand-tab-1440')
    await d.getByRole('tab', { name: 'Page' }).first().click().catch(() => {}); await settle(d, 500)
    await d.getByRole('button', { name: 'Items table' }).first().click(); await settle(d, 600)
    ok(await d.getByRole('radio', { name: 'Second accent' }).count() >= 1, 'every kit swatch offers it — a printed column\'s colour')
    await d.getByLabel('Section headings').first().click(); await settle(d, 300)
    ok(await d.getByRole('option', { name: 'Second accent band' }).isVisible().catch(() => false), 'the section headings offer a "Second accent band"')
    await shot(d, 'a5-template-section-band-1440')
    await d.keyboard.press('Escape'); await settle(d, 300)
    await d.getByRole('button', { name: 'Summary' }).first().click(); await settle(d, 600)
    await d.getByLabel('Grand total sits').first().click(); await settle(d, 300)
    ok(await d.getByRole('option', { name: 'On a second accent band' }).isVisible().catch(() => false), 'the grand total offers "On a second accent band"')
    await d.keyboard.press('Escape'); await settle(d, 300)
    /* the print: a section band, the grand total's band, a row's highlight and a line's words in the kit's Second accent */
    Object.assign(block('it'), { bandStyle: 'second', descriptions: 'full' })
    block('tt').totalBand = 'second'
    putDesign()
    sql(`update quote_items set highlight = 'second' where id = '${TILES}'; update quote_items set description_html = '<p>Homogeneous <span data-kit="second">green-edged</span> tiles</p>' where id = '${SHOWER}'`)
    await preview(d)
    const GREEN = 'rgb(0, 128, 0)'
    const band = d.locator('tr[data-band] td').first()
    ok((await style(band, 'backgroundColor')) === GREEN && (await style(band, 'color')) === 'rgb(255, 255, 255)', 'a section heading on the Second accent band, white words')
    const strong = d.locator('[data-strong][data-band]').first()
    ok(await strong.count() === 1 && (await style(strong, 'backgroundColor')) === GREEN, 'the grand total on the Second accent band')
    ok((await style(d.locator(`tr[data-line-id="${TILES}"] td`).nth(1), 'color')) === GREEN, 'a row highlighted "Second accent text" prints in it')
    const run = d.locator(`tr[data-line-id="${SHOWER}"] span[data-kit="second"]`).first()
    ok(await run.count() === 1 && (await style(run, 'color')) === GREEN, 'a line\'s words in the Second accent keep their kit mark through the allowlist and print in it')
    await shot(d, 'a5-print-second-accent-1440')
    setKit('second', '#0070C0')   // Style ID's blue — the kit changes, the print follows
    await preview(d)
    ok((await style(d.locator('tr[data-band] td').first(), 'backgroundColor')) === 'rgb(0, 112, 192)' && (await style(d.locator(`tr[data-line-id="${SHOWER}"] span[data-kit="second"]`).first(), 'color')) === 'rgb(0, 112, 192)', 'the kit\'s Second accent changed: the band and the words follow — never a free hex on the quote')
    /* the quote editor: the row's Highlight offers it */
    const editor = async () => { await go(d, `/quotes/${Q}`); const all = d.getByRole('button', { name: 'Expand all' }).first(); if (await all.isVisible().catch(() => false)) { await all.click(); await settle(d, 1200) } }   // the sections open, so their lines are rows
    await editor()
    const rowOf = (name) => d.locator('[data-item-id]').filter({ has: d.getByRole('button', { name: `More options for ${name}`, exact: true }) }).first()
    const openRowMenu = async (name) => { const r = rowOf(name); await r.scrollIntoViewIfNeeded(); await r.hover(); await d.getByRole('button', { name: `More options for ${name}`, exact: true }).click({ force: true }); await settle(d, 400) }
    await openRowMenu('Glass shower screen')
    await d.getByRole('menuitem', { name: /^Highlight/ }).click(); await settle(d, 300)
    ok(await d.getByRole('menuitemradio', { name: 'Second accent text' }).isVisible().catch(() => false), 'the row\'s ⋮ › Highlight offers "Second accent text"')
    await shot(d, 'a5-highlight-menu-1440')
    await d.keyboard.press('Escape'); await settle(d, 300); await d.keyboard.press('Escape'); await settle(d, 300)
    /* …and a line's words: ⋮ › Words on this line… › the colour tool */
    await openRowMenu('Glass shower screen')
    await d.getByRole('menuitem', { name: /^Words on this line/ }).click(); await settle(d, 800)
    const words = d.getByRole('dialog').locator('[contenteditable="true"]').first()
    await words.click(); await d.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A'); await settle(d, 200)
    await d.getByRole('dialog').getByTestId('text-colour').first().click(); await settle(d, 400)
    ok(await d.getByRole('menuitem', { name: 'Second accent' }).isVisible().catch(() => false), 'a line\'s words: the colour tool offers the Second accent, from the kit')
    await shot(d, 'a5-text-colour-menu-1440')
    await d.keyboard.press('Escape'); await settle(d, 300)
    await d.getByRole('dialog').getByRole('button', { name: 'Cancel' }).first().click().catch(() => {}); await settle(d, 400)
    await d.keyboard.press('Escape'); await settle(d, 300)
    setKit('second', '#008000')
    sql(`update quote_items set highlight = null, description_html = null where id in ('${TILES}', '${SHOWER}')`)
    Object.assign(block('it'), { bandStyle: 'grey', descriptions: 'first' })
    delete block('tt').totalBand
    putDesign()

    // ── 1 · a package ──────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Answer 1 · Print as › A package (row 521)')
    await preview(d)
    const g0 = await grandOf(d)
    ok(await d.locator('[data-pkg-total]').count() === 0, 'unset — no line prints as a package')
    ok(!(await docText(d)).includes(SCOPE[2]), 'unset — the table prints the first line of each description, as the template says')
    /* the line's ⋮ › Print as › A package — and a section's Print as offers no package */
    await editor()
    await openRowMenu('Bathrooms')
    await d.getByRole('menuitem', { name: /^Print as(:|$)/ }).click(); await settle(d, 300)
    ok(await d.getByRole('menuitemradio', { name: /^FOC/ }).isVisible().catch(() => false) && await d.getByRole('menuitemradio', { name: /^A package/ }).count() === 0, 'a section\'s Print as offers no package — a package is a line')
    await d.keyboard.press('Escape'); await settle(d, 300); await d.keyboard.press('Escape'); await settle(d, 300)
    await openRowMenu('Plumbing Works')
    await d.getByRole('menuitem', { name: /^Print as(:|$)/ }).click(); await settle(d, 300)
    const pkgItem = d.getByRole('menuitemradio', { name: /^A package/ })
    await pkgItem.scrollIntoViewIfNeeded().catch(() => {})
    ok(await pkgItem.isVisible().catch(() => false) && /scope/.test(await text(pkgItem)), `the line's ⋮ › Print as offers "A package" and says what it prints (${await text(pkgItem)})`)
    await shot(d, 'a1-print-as-menu-1440')
    await pkgItem.click(); await settle(d, 2500)
    ok(one(`select print_as from quote_items where id = '${PLUMB}'`) === 'package', 'picked, the line is a package — an explicit choice, stored')
    await openRowMenu('Plumbing Works')
    ok(/Print as: A package/.test(await text(d.getByRole('menuitem', { name: /^Print as(:|$)/ }))), 'its ⋮ says "Print as: A package"')
    await d.keyboard.press('Escape'); await settle(d, 300)
    await preview(d)
    const pkg = d.locator(`[data-pkg-total="${PLUMB}"]`)
    const label = pkg.locator('[data-pkg-label]')
    ok(await pkg.count() === 1 && (await text(label)) === 'Total Plumbing Works Cost:', `its total row reads "Total Plumbing Works Cost:" — the line's trade (${await text(label)})`)
    ok(Number(await style(label, 'fontWeight')) >= 700 && (await style(label.locator('xpath=ancestor::td[1]'), 'textAlign')) === 'right', 'bold, right-aligned')
    const pkgCells = pkg.locator('tr td')
    const cellTexts = await pkgCells.allInnerTexts()
    ok(cellTexts.map((t) => t.trim()).join('|').includes('1|package'), `then its quantity and unit: "1 package" (${cellTexts.map((t) => t.trim()).join(' | ')})`)
    const box = pkg.locator('[data-pkg-amount]')
    ok(await box.count() === 1 && parseFloat(await style(box, 'borderTopWidth')) > 0 && parseFloat(await style(box, 'borderLeftWidth')) > 0, 'its amount in a box')
    ok(near(figure(await text(box)), lineMinor(PLUMB) / 100), `the box holds the line's amount (${await text(box)})`)
    const scope = d.locator(`tr[data-line-id="${PLUMB}"]`).first()
    const scopeText = await text(scope)
    ok(SCOPE.every((s) => scopeText.includes(s.replace(/\s+/g, ' '))), 'its scope prints in full — every line of its description, though the table prints first lines')
    ok(!/Plumbing Works/.test(scopeText) && !/\d,\d{3}\.\d{2}|\d+\.\d{2}/.test(scopeText.replace(SCOPE.join(' '), '')), 'the scope row: no name (it only repeats the trade it totals), no figure')
    ok(/^\d+$/.test(await text(scope.locator('td').first())) && (await text(pkgCells.first())) === '', 'the scope keeps the line\'s number; the total row has none')
    const seq = await d.$$eval('tr[data-line], [data-pkg-total] tr', (rs) => rs.map((r) => (r.closest('[data-pkg-total]') ? 'T' : r.getAttribute('data-line-id'))))
    ok(seq.indexOf('T') === seq.indexOf(PLUMB) + 1, 'the total row follows its scope straight away')
    ok(near(await grandOf(d), g0), `it counts as any line — the grand total is the same (${g0.toFixed(2)})`)
    await d.locator(`[data-pkg-total="${PLUMB}"]`).scrollIntoViewIfNeeded(); await settle(d, 300)
    await shot(d, 'a1-package-a4-1440')
    /* the name prints when it says more than what it totals; no trade: the section's name */
    sql(`update quote_items set name = 'Plumbing, kitchen and bathrooms' where id = '${PLUMB}'`)
    await preview(d)
    ok(/Plumbing, kitchen and bathrooms/.test(await text(d.locator(`tr[data-line-id="${PLUMB}"]`).first())), 'a name that says more than its trade prints over the scope')
    sql(`update quote_items set category = null where id = '${PLUMB}'`)
    await preview(d)
    ok((await text(d.locator(`[data-pkg-total="${PLUMB}"] [data-pkg-label]`))) === 'Total Bathrooms Cost:', `no trade: its section's name ("${await text(d.locator(`[data-pkg-total="${PLUMB}"] [data-pkg-label]`))}")`)
    sql(`update quote_items set name = 'Plumbing Works', category = 'Plumbing Works' where id = '${PLUMB}'`)
    /* the template's own words */
    block('it').packageLabel = 'Package price — {trade}:'
    putDesign(); await preview(d)
    ok((await text(d.locator(`[data-pkg-total="${PLUMB}"] [data-pkg-label]`))) === 'Package price — Plumbing Works:', 'the template\'s "A package\'s total reads" words print')
    delete block('it').packageLabel
    /* the total only: the label and "1 package", no box (no line's price prints) */
    sql(`update quotes set client_view_json = '{"amounts":"total"}' where id = '${Q}'`)
    await preview(d)
    ok(await d.locator(`[data-pkg-total="${PLUMB}"]`).count() === 1 && await d.locator('[data-pkg-amount]').count() === 0, 'with "The total only", no box — the line\'s price never prints')
    sql(`update quotes set client_view_json = null where id = '${Q}'`)
    /* Letter paper */
    design.page.paper = 'Letter'
    putDesign(); await preview(d)
    ok(await d.locator(`[data-pkg-total="${PLUMB}"] [data-pkg-amount]`).count() === 1, 'on Letter paper too')
    await d.locator(`[data-pkg-total="${PLUMB}"]`).scrollIntoViewIfNeeded(); await settle(d, 300)
    await d.locator(`[data-pkg-total="${PLUMB}"]`).locator('xpath=ancestor::*[@data-page][1]').screenshot({ path: path.join(dir, 'a1-package-letter-1440.png') })
    design.page.paper = 'A4'; putDesign()
    /* the client's page — the paper at a desk, the cards on a phone */
    sql(`update quote_items set print_as = 'package', category = 'Plumbing Works', description = '${SCOPE.join("' || char(10) || '")}', description_html = null where id = '${Q7_LINE}'`)
    const studioPkg = lineMinor(Q7_LINE) / 100
    {
      const anon = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const cp = await page(anon, 'client-desk')
      await go(cp, `/confirm/${Q7_TOKEN}`); await cp.waitForSelector('[data-page]', { timeout: 30000 }); await settle(cp, 1500)
      const cBox = cp.locator(`[data-pkg-total="${Q7_LINE}"] [data-pkg-amount]`)
      ok(await cBox.count() === 1 && near(figure(await text(cBox)), studioPkg), `the client's confirmation page prints the package — its total boxed (${await text(cBox)})`)
      await cp.locator(`[data-pkg-total="${Q7_LINE}"]`).scrollIntoViewIfNeeded(); await settle(cp, 300)
      await shot(cp, 'a1-package-client-1440')
      await anon.close()
      const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const pp = await page(phone, 'client-phone')
      await go(pp, `/confirm/${Q7_TOKEN}`); await settle(pp, 1500)
      const body = await text(pp.locator('body'))
      ok(SCOPE.every((s) => body.includes(s.replace(/\s+/g, ' '))), 'the phone\'s cards read the package\'s whole scope, as the print does')
      const card = pp.getByText(SCOPE[3], { exact: false }).first()
      await card.scrollIntoViewIfNeeded().catch(() => {}); await settle(pp, 300)
      await shot(pp, 'a1-package-client-cards-390')
      await phone.close()
    }
    sql(`update quote_items set print_as = null where id in ('${PLUMB}', '${Q7_LINE}')`)

    // ── 2 · every counted line in its section's sum ────────────────────────────────────────────────────────────────────────────
    console.log('Answer 2 · a line printed without its price, or hidden, counts in its section\'s sum')
    sql(`update quote_items set visibility = 'no-price' where id = '${SHOWER}'; update quote_items set visibility = 'hidden' where id = '${VANITY}'`)
    await preview(d)
    const subOf = async (p, name) => figure(await text(p.locator('tr[data-sum]').filter({ hasText: `Sub-total for ${name}` }).first().locator('td').last()))
    const bathLines = sql(`select id from quote_items where parent_id = '${SEC}' and kind = 'item' and status <> 'Declined' and optional = 0`).split('\n').filter(Boolean)
    const bathSum = bathLines.reduce((n, id) => n + lineMinor(id), 0) / 100
    ok(near(await subOf(d, 'Bathrooms'), bathSum), `Bathrooms' sub-total counts the line shown without its price and the hidden one (${(await subOf(d, 'Bathrooms')).toFixed(2)} = ${bathSum.toFixed(2)})`)
    const all = await docText(d)
    ok(!all.includes('Bathroom vanity'), 'the hidden line still never prints')
    ok((await text(d.locator(`tr[data-line-id="${SHOWER}"] td`).last())) === '—', 'the line shown without its price still prints a dash where its price would be')
    const sumRows = await d.$$eval('[data-summary] tr[data-sum-row] td:last-child', (tds) => tds.map((td) => (td.textContent ?? '').trim()))
    const extras = await d.$$eval('[data-summary] tr[data-sum-extra] td:last-child', (tds) => tds.map((td) => (td.textContent ?? '').trim()))
    const added = sumRows.reduce((n, v) => n + figure(v), 0) + extras.reduce((n, v) => n + figure(v), 0)
    const grand = await grandOf(d)
    ok(sumRows.length > 1 && near(added, grand, 0.02), `the Summary's rows, then the GST, add up to the grand total (${added.toFixed(2)} = ${grand.toFixed(2)})`)
    const summaryBath = await d.$$eval('[data-summary] tr[data-sum-row]', (rs) => rs.map((r) => [...r.querySelectorAll('td')].map((td) => (td.textContent ?? '').trim())).find(([l]) => l === 'Bathrooms')?.[1] ?? '')
    ok(near(figure(summaryBath), bathSum), 'the Summary\'s Bathrooms row is the same sum')
    await d.locator('tr[data-sum]').filter({ hasText: 'Sub-total for Bathrooms' }).first().scrollIntoViewIfNeeded(); await settle(d, 300)
    await shot(d, 'a2-subtotal-counts-1440')
    /* the client's page: the same sums from the server, never the hidden line */
    if (Q7_HIDE) {
      const hiddenName = one(`select name from quote_items where id = '${Q7_HIDE}'`)
      sql(`update quote_items set visibility = 'hidden' where id = '${Q7_HIDE}'`)
      await preview(d, Q7)
      const studioGrand = await grandOf(d)
      const studioRows = await d.$$eval('[data-summary] tr[data-sum-row]', (rs) => rs.map((r) => [...r.querySelectorAll('td')].map((td) => (td.textContent ?? '').trim()).join('=')))
      const anon = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const cp = await page(anon, 'client-sums')
      await go(cp, `/confirm/${Q7_TOKEN}`); await cp.waitForSelector('[data-page]', { timeout: 30000 }); await settle(cp, 1500)
      const clientRows = await cp.$$eval('[data-summary] tr[data-sum-row]', (rs) => rs.map((r) => [...r.querySelectorAll('td')].map((td) => (td.textContent ?? '').trim()).join('=')))
      const cSum = (await cp.$$eval('[data-summary] tr[data-sum-row] td:last-child, [data-summary] tr[data-sum-extra] td:last-child', (tds) => tds.map((td) => (td.textContent ?? '').trim()))).reduce((n, v) => n + figure(v), 0)
      ok(clientRows.length > 0 && clientRows.join('|') === studioRows.join('|'), `the client's page prints the very sums the studio's Preview does (${clientRows.length} rows)`)
      ok(near(cSum, await grandOf(cp), 0.02) && near(await grandOf(cp), studioGrand), 'on the client\'s page too they add up to the grand total')
      ok(!(await text(cp.locator('body'))).includes(hiddenName), 'the hidden line never reaches the client\'s page')
      await cp.locator('[data-summary]').first().scrollIntoViewIfNeeded(); await settle(cp, 300)
      await shot(cp, 'a2-client-summary-1440')
      await anon.close()
    }
    sql(`update quote_items set visibility = 'visible' where id in ('${SHOWER}', '${VANITY}', '${Q7_HIDE}')`)

    // ── 3 · the view-only link closes too ──────────────────────────────────────────────────────────────────────────────────────
    console.log('Answer 3 · the view-only link closes once another quote on the lead is decided')
    sql(`insert into quotes (id, lead_id, number, created_by, title, amount_minor, visibility, status, created_at, sent_at, client_sent_at, version, kind, confirm_token, view_token, view_token_at, view_token_by, items_view, items_density, additional_discount_mode, additional_discount_value, gst_enabled, files_visible, terms_visible, notes_visible, client_signature_required, client_view_count)
         values ('${B}', '${SERENA}', '${B_NO}', 'dane', 'Probe option F', 4200000, 'Shared', 'Sent to Client', ${NOW - 7200}, ${NOW - 3600}, ${NOW - 3600}, 1, 'quote', '${B_TOKEN}', '${B_VIEW}', ${NOW - 3600}, 'dane', 'none', 'single', 'pct', 0, 1, 1, 1, 1, 1, 0)`)
    for (const table of ['quote_items', 'quote_payments']) {
      const cols = sql(`select name from pragma_table_info('${table}')`).split('\n').filter(Boolean)
      const pick = cols.map((c) => (c === 'id' ? `'probe-uqf-' || id` : c === 'quote_id' ? `'${B}'` : c === 'parent_id' ? `case when parent_id is null then null else 'probe-uqf-' || parent_id end` : c === 'price_book_item_id' ? 'null' : c))
      sql(`insert into ${table} (${cols.join(', ')}) select ${pick.join(', ')} from ${table} where quote_id = '${Q7}'`)
    }
    sql(`update quotes set view_token = '${Q7_VIEW}', view_token_at = ${NOW - 3600}, view_token_by = 'dane' where id = '${Q7}'`)
    {
      const anon = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const cp = await page(anon, 'view-link')
      await go(cp, `/quote/${B_VIEW}`); await settle(cp, 1200)
      ok(!/This link has been closed/.test(await text(cp.locator('body'))), 'before any decision, quote B\'s view-only link opens')
      const seen0 = Number(one(`select client_view_count from quotes where id = '${B}'`))
      /* the client confirms OM-10007 while B's look is open: the open page turns to the notice by itself */
      sql(`update quotes set status = 'Confirmed', confirmed_at = ${NOW - 60}, confirmed_by = 'Serena Koh', confirmed_via = 'link' where id = '${Q7}'`)
      const turned = await cp.getByText('This link has been closed').first().waitFor({ state: 'visible', timeout: 25000 }).then(() => true, () => false)
      ok(turned, 'an open view-only page turns to "This link has been closed" once another quote is confirmed')
      await go(cp, `/quote/${B_VIEW}`); await settle(cp, 1500)
      const body = await text(cp.locator('body'))
      ok((await cp.locator('[data-state]').first().getAttribute('data-state').catch(() => null)) === 'closed' && /This link has been closed/.test(body) && /already been confirmed/.test(body), 'reopened, the link says "This link has been closed" — the confirmation link\'s own words')
      ok(!body.includes('Probe option F') && !body.includes('42,000'), 'a closed link carries nothing of the quote')
      ok(Number(one(`select client_view_count from quotes where id = '${B}'`)) === seen0, 'Viewed is never stamped through a closed link')
      const og = await cp.locator('meta[property="og:description"]').first().getAttribute('content').catch(() => '')
      ok(/no longer active/.test(og ?? ''), `its link card says it no longer opens ("${og}")`)
      await shot(cp, 'a3-view-link-closed-1440')
      await go(cp, `/quote/${Q7_VIEW}`); await settle(cp, 1200)
      ok(!/This link has been closed/.test(await text(cp.locator('body'))), 'the confirmed quote\'s own view-only link stays — the client\'s record')
      await anon.close()
      const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const pp = await page(phone, 'view-link-phone')
      await go(pp, `/quote/${B_VIEW}`); await settle(pp, 1200)
      ok(/This link has been closed/.test(await text(pp.locator('body'))), 'on a phone too')
      await shot(pp, 'a3-view-link-closed-390', true)
      await phone.close()
    }
    /* the studio shares the look again (⋮ › Share a view-only link › Send on WhatsApp): the link opens */
    await go(d, `/quotes/${B}`); await settle(d, 1200)
    await d.getByRole('button', { name: 'More options', exact: true }).first().click(); await settle(d, 400)
    await d.getByRole('menuitem', { name: 'Share a view-only link' }).click(); await settle(d, 1200)
    await d.getByRole('dialog').getByRole('button', { name: /Send on WhatsApp/ }).click(); await settle(d, 2500)
    ok(Number(one(`select coalesce(link_sent_at, 0) from quotes where id = '${B}'`)) >= NOW - 5, 'sharing the look again stamps the send')
    {
      const anon = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const cp = await page(anon, 'view-reopened')
      await go(cp, `/quote/${B_VIEW}`); await settle(cp, 1200)
      ok(!/This link has been closed/.test(await text(cp.locator('body'))) && /Probe option F/.test(await text(cp.locator('body'))), 'shared again, the view-only link opens — the same reopen as every send')
      await shot(cp, 'a3-view-link-reopened-1440')
      await anon.close()
    }

    // ── 4 · the signing record, compact after the signatures ───────────────────────────────────────────────────────────────────
    console.log('Answer 4 · the signed copy prints its signing record compact, after the signatures (row 620)')
    if (SIGNED_C[0]) {
      /* an agreement signed online — the full record (its rows as the client's signature leaves them) */
      sql(`update contracts set signed_by = 'Rachel Tan', signed_nric = 'XXXX567D', signature_kind = 'type', signer_phone = '9123 4567', verification_method = 'demo_code', signer_user_agent = 'Safari on iPhone', signer_timezone = 'Asia/Singapore', viewed_at = signed_at - 3600, accepted_at = signed_at - 60 where id = '${SIGNED_C[0]}'`)
      const anon = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const cp = await page(anon, 'signed-copy')
      await go(cp, `/sign/${SIGNED_C[1]}`); await settle(cp, 1500)
      ok(await cp.getByTestId('signing-record-fold').isVisible().catch(() => false) && !(await cp.getByTestId('signing-record').first().isVisible().catch(() => false)), 'at the desk the record still folds to "Signing record ›"')
      await shot(cp, 'a4-signed-page-fold-1440')
      await cp.emulateMedia({ media: 'print' }); await settle(cp, 500)
      const rec = cp.getByTestId('signing-record').first()
      ok(await rec.isVisible().catch(() => false), 'printed, the record is there — the client\'s proof, never left out')
      ok((await style(rec, 'breakBefore')) !== 'page' && (await style(rec, 'pageBreakBefore')) !== 'always', `never on a page of its own (break-before: ${await style(rec, 'breakBefore')})`)
      const paper = cp.getByTestId('contract-paper').first()
      const gap = (await rec.boundingBox()).y - ((await paper.boundingBox()).y + (await paper.boundingBox()).height)
      ok(gap >= 0 && gap < 80, `straight after the signatures (${Math.round(gap)} px under the paper)`)
      const tracks = (await style(rec.locator('dl').first(), 'gridTemplateColumns')).split(' ').filter(Boolean).length
      ok(tracks === 2 && parseFloat(await style(rec.locator('dl > div').first(), 'fontSize')) <= 13, `compact: the rows two to a line in small type (${tracks} columns)`)
      await shot(cp, 'a4-signed-copy-print-1440', true)
      /* the PDF the client keeps — a print lays the page out at the paper's width (≤1024, the page's phone layout): the record is in it, on
         the page of the signatures, after them */
      await cp.emulateMedia({ media: null })
      const pdf = await cp.pdf({ format: 'A4', printBackground: true })
      fs.writeFileSync(path.join(dir, 'a4-signed-copy.pdf'), pdf)
      const texts = await pdfTexts(pdf)
      const recAt = texts.findIndex((t) => /Signing record/.test(t))
      const endAt = texts.findIndex((t) => /Fingerprint/.test(t))
      const sigAt = texts.findIndex((t) => /CLIENT SIGNATURE/i.test(t))
      ok(recAt >= 0 && endAt >= recAt, `the downloaded copy carries the signing record (pages ${recAt + 1}–${endAt + 1} of ${texts.length})`)
      ok(recAt >= 0 && recAt === sigAt && texts[recAt].search(/Signing record/) > texts[recAt].search(/CLIENT SIGNATURE/i) && endAt - recAt <= 1, `…starting on the signatures' page, after them — never a page of its own (signatures on page ${sigAt + 1})`)
      await anon.close()
      /* a phone: the Signed card's row, no fold — and its printed copy carries the record too */
      const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const pp = await page(phone, 'signed-phone')
      await go(pp, `/sign/${SIGNED_C[1]}`); await settle(pp, 1500)
      ok(!(await pp.getByTestId('signing-record-fold').isVisible().catch(() => false)) && await pp.getByTestId('signing-record-row').isVisible().catch(() => false), 'on a phone: the Signed card\'s "Signing record" row, never the desk\'s fold')
      const ptexts = await pdfTexts(await pp.pdf({ format: 'A4', printBackground: true }))
      const pAt = ptexts.findIndex((t) => /Signing record/.test(t)), pEnd = ptexts.findIndex((t) => /Fingerprint/.test(t))
      ok(pAt >= 0 && pEnd >= pAt && pEnd - pAt <= 1, `printed from a phone, the copy carries the record too (pages ${pAt + 1}–${pEnd + 1})`)
      await phone.close()
      /* the studio's Download signed copy prints the same */
      const sp = await page(D, 'contract-preview')
      await go(sp, `/contracts/${SIGNED_C[0]}/preview`); await settle(sp, 1500)
      await sp.emulateMedia({ media: 'print' }); await settle(sp, 400)
      const srec = sp.getByTestId('signing-record').first()
      ok(await srec.isVisible().catch(() => false) && (await style(srec, 'breakBefore')) !== 'page', 'the studio\'s signed copy prints it the same way')
      await sp.close()
    } else ok(false, 'a signed agreement to print (none in the demo)')

    if (errors.length) console.log('  page errors:\n   ' + errors.join('\n   '))
    ok(errors.length === 0, `no page errors (${errors.length})`)
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', e && e.message ? e.message : e)
  } finally {
    restoreAll()
    sql(`delete from quote_templates where id = '${TPL}'; delete from quote_template_versions where template_id = '${TPL}'`)
    if (you0) as(you0)
    await b.close()
    console.log(`\nverify-uq-f: ${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
