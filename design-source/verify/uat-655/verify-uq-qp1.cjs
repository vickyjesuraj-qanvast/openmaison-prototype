// QP1 · the Items table's print — the studios' UAT rows 246–655, his picks of 2026-11-01 (brief: .claude/calm-build/uq/brief.md §3 QP1).
// One check (or a few) per row, each asserting the rule it builds:
//  - 493 (Urban Home) the column names ride in every section's band, in the band's colours; the row at the top steps back
//  - 518 · 619 (Urban Home) a line's photo before / after its name or in a column of its own after the Item column, at its size; on a client's
//    page a press opens it larger (the paper at a desk, the card on a phone); the studio's Preview keeps it a picture
//  - 519 · 546 (Style ID) printed by room, lines in no room head their trade plainly in place — never "Unassigned"; capitals on a section
//    heading never cap the trade under it; a sub-heading that repeats its section's name prints once ("Aircon Works")
//  - 520 (Style ID) the Summary block: a row per printed section with the sum the table prints, then the grand total
//  - 521 a line shown without its price prints nothing there when the template says so (a dash, as always, otherwise)
//  - 524 (Style ID) a column's heading takes the column's own colour
//  - 529 (Style ID) the grand total on a black band — the Totals' and the Summary's
//  - 540 (Style ID) a section that runs onto a new page reprints its heading there with "(cont’d)"
//  - 563 (Urban Home, a bug) with changes shown, a struck line takes no number and the numbers close up
// Every option unset prints as before (checked first). The paper at A4 and Letter.
// Run against `next start` on a scratch copy of the demo DB — never local.db. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3612 NODE_PATH=<repo>/node_modules node verify-uq-qp1.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-qp1')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3612'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
const sqlJson = (q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim(); return out ? JSON.parse(out) : [] }
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const near = (a, b, tol = 1.5) => Math.abs(a - b) <= tol
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'uq-qp1-'))
const figure = (s) => Number(String(s).replace(/[^\d.-]/g, '') || 'NaN')

/* the demo's records (fixed ids) */
const Q = '39e4c832-bf4a-409e-bf41-bfc8d19b4340'             // OM-10001, Draft — Bathrooms · Bedrooms and loose lines
const Q_SENT = 'f529ab6d-5c59-4cb9-abf3-4e79385d20fb'        // OM-10007, Sent to Client — its confirmation link
const TILES = 'e4b890c5-b34c-4757-ad4d-8f5f1d5d9110', VANITY = 'f7e9ff9d-f715-4dfb-af6a-87da60c2ecf1'
const HAUL = '319b8bcb-75b3-4831-a462-630869a41c43'
/* (the sales demo 2026-12-01, a deliberate change) R209 rebuilt OM-10001: its TV console and Painting lines are gone. The probe takes the quote's whole-unit lines by state — the last one stands for "a line with a trade of its own and no room" (PAINT), the one before it for "a line a room is written onto" (TV) — and names the trade from the record */
const WHOLE = sql(`select id from quote_items where quote_id = '${Q}' and kind = 'item' and room = 'Whole unit' and id <> '${HAUL}' order by rowid`).split('\n').filter(Boolean)
const PAINT = WHOLE[WHOLE.length - 1], TV = WHOLE[WHOLE.length - 2]
const PAINT_TRADE = sql(`select category from quote_items where id = '${PAINT}'`)
const S_CARP = '384dfc17-4128-4d99-a26a-170b2ec20b7e', S_TV = 'b859dc4f-251c-48ed-a1ab-1f9706953508', S_PAINT = '93f69306-9013-4957-aba3-a8632491d51a'
const TPL = 'probe-uq-qp1-template'
const PHOTO_A = '/uat-files/kitchen-moodboard.jpg', PHOTO_B = '/uat-files/fluted-panel.jpg'

/* every row this probe touches, whole — put back column by column (S44T's pattern) */
const BK = []
const backup = (table, where, key = 'id') => { const t = `uqqp1_bk_${BK.length}`; sql(`drop table if exists ${t}; create table ${t} as select * from ${table} where ${where}`); BK.push({ t, table, where, key }) }
const restoreAll = () => {
  for (const { t, table, where, key } of BK.slice().reverse()) {
    const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('${table}')`)
    sql(`delete from ${table} where (${where}) and ${key} not in (select ${key} from ${t})`)
    sql(`update ${table} set (${cols}) = (select ${cols} from ${t} where ${t}.${key} = ${table}.${key}) where ${key} in (select ${key} from ${t}); insert or ignore into ${table} select * from ${t}; drop table ${t}`)
  }
}
const writeJson = (name, v) => { const f = path.join(TMP, name); fs.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v)); return f }

/* The probe's own template: a header, the Items table, the Totals and the T&Cs — every new option unset (a template saved before this round). */
const col = (key, label, on, width, align, extra = {}) => ({ key, label, on, width, align, ...extra })
const baseDesign = () => ({
  page: { paper: 'A4', margins: { top: 18, right: 18, bottom: 18, left: 18 }, watermark: '', dateFormat: 'short' },
  brand: {},
  blocks: [
    { id: 'hd', kind: 'header', height: 12, repeat: 'every', elements: [{ id: 'ht', kind: 'text', x: 0, y: 0, w: 120, text: '{studio_name}', style: { role: 'small' } }] },
    { id: 'it', kind: 'items', groupBy: 'none', subGroupBy: 'none', sectionLabel: 'letters', numbering: 'group', bandStyle: 'grey', groupNotes: false, groupNoteStyle: { role: 'small', italic: true, color: 'grey' }, areaStyle: { role: 'table', weight: 700, underline: true },
      columns: [col('no', '#', true, 10, 'center'), col('item', 'Item', true, 0, 'left'), col('qty', 'Qty', true, 14, 'right'), col('unit', 'Unit', true, 16, 'left'), col('qtyUnit', 'Qty · Unit', false, 20, 'right'), col('unitPrice', 'Rate', true, 22, 'right'), col('discount', 'Disc.', false, 14, 'right'), col('optional', 'Optional', false, 24, 'right'), col('total', 'Amount', true, 26, 'right')],
      headerRow: 'ruled', headerStyle: { role: 'small', weight: 700, color: 'grey' }, descriptions: 'none', descriptionStyle: { role: 'small', color: 'grey' }, photos: false,
      subtotals: true, subtotalLabel: 'Sub-total for {section}', lumpSum: false, zeroAmount: 'FOC', currency: 'none', grid: false, fillPage: false, ruled: true, zebra: false, density: 'normal', pageTotals: false, pageTotalLabel: 'Total for page {n}',
      keepGroups: false, groupNewPage: false, hiddenItems: 'omit', optionalSection: true, optionalTitle: 'Optional works', style: { role: 'table' } },
    { id: 'tt', kind: 'totals', layout: 'right', width: 76, rules: 'top', style: { role: 'body' }, totalStyle: { role: 'body', weight: 700 }, lines: [{ key: 'subtotal', label: 'Subtotal', on: true }, { key: 'gst', label: 'GST {gst_rate}', on: true }, { key: 'total', label: 'Grand total', on: true }] },
    { id: 'tm', kind: 'terms', title: 'Terms and Conditions', titleStyle: { role: 'body', weight: 700 }, style: { role: 'small' }, numbered: true, grid: false },
  ],
})
let design = baseDesign()
const block = (id) => design.blocks.find((b) => b.id === id)
const putDesign = () => { const f = writeJson('design.json', design); sql(`update quote_templates set design_json = cast(readfile('${f}') as text), updated_at = strftime('%s','now') where id = '${TPL}'; update quote_template_versions set design_json = cast(readfile('${f}') as text) where template_id = '${TPL}'`) }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  backup('quotes', `id in ('${Q}', '${Q_SENT}')`)
  backup('quote_items', `quote_id in ('${Q}', '${Q_SENT}')`)
  backup('quote_versions', `quote_id = '${Q}'`)
  backup('quote_templates', `id = '${TPL}'`)
  backup('quote_template_versions', `template_id = '${TPL}'`)
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, 600) }
  const shot = (p, n, full = false) => p.screenshot({ path: path.join(dir, `${n}.png`), fullPage: full })
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  const text = async (l) => ((await l.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim()
  const preview = async (p, id = Q) => { await go(p, `/quotes/${id}/preview`); await p.waitForSelector('[data-page]', { timeout: 30000 }); await settle(p, 1500) }
  const confirmPage = async (p) => { await go(p, `/confirm/${Q_SENT}`); await settle(p, 1500) }
  const scale = (p) => p.locator('[data-page]').first().evaluate((el) => el.getBoundingClientRect().width / el.offsetWidth)
  const mmPx = (mm) => mm * 96 / 25.4
  const rect = (l) => l.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height } })
  const style = (l, prop) => l.evaluate((el, pr) => getComputedStyle(el)[pr], prop)
  const doc = (p) => p.locator('[data-page]').first().locator('xpath=..')

  try {
    /* the probe's template, published v1, and the two quotes printing through it */
    sql(`insert or replace into quote_templates (id, name, kind, is_default, created_at, status, version, paper, design_json, defaults_json, updated_at, updated_by, published_at) select '${TPL}', 'Probe UAT QP1', kind, 0, created_at, 'published', 1, 'A4', design_json, defaults_json, strftime('%s','now'), 'dane', strftime('%s','now') from quote_templates where is_default = 1 and deleted_at is null limit 1`)
    sql(`insert or replace into quote_template_versions (id, template_id, version, design_json, defaults_json, note, published_at, published_by) values ('probe-uq-qp1-v1', '${TPL}', 1, '{}', '{}', 'probe', strftime('%s','now'), 'dane')`)
    putDesign()
    sql(`update quotes set template_id = '${TPL}', template_version = 1, client_view_json = null where id in ('${Q}', '${Q_SENT}')`)
    const D = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const d = await page(D, 'desk')

    // ── nothing set prints as before ────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Nothing set prints as before')
    await preview(d)
    ok(await d.locator('tr[data-head]').count() >= 1 && await d.locator('tr[data-band-heads]').count() === 0, '493: unset — one row of column headings at the top, none in the bands')
    ok(await d.locator('[data-cont]').count() === 0 && await d.locator('[data-summary]').count() === 0, '540 · 520: unset — no repeated heading, no summary')
    const headCells = d.locator('tr[data-head]').first().locator('td')
    ok((await style(headCells.nth(2), 'color')) === (await style(headCells.nth(5), 'color')), '524: unset — every column heading in the headings\' colour')

    // ── 524 a column's heading in its own colour ────────────────────────────────────────────────────────────────────────────────
    console.log('Row 524 · a column heading in its column\'s colour')
    block('it').columns.find((c) => c.key === 'qty').color = '#008000'
    putDesign(); await preview(d)
    const head2 = d.locator('tr[data-head]').first().locator('td')
    ok((await style(head2.nth(2), 'color')) === 'rgb(0, 128, 0)', '524: the Qty heading prints in the Qty column\'s green (Style ID\'s green “Based On”)')
    ok((await style(head2.nth(5), 'color')) !== 'rgb(0, 128, 0)', '524: a column without a colour keeps the headings\' colour')
    await shot(d, 'r524-head-colour-1440')

    // ── 563 a struck line takes no number ──────────────────────────────────────────────────────────────────────────────────────
    console.log('Row 563 · a struck line takes no number')
    const camel = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]))
    const qRow = camel(sqlJson(`select * from quotes where id = '${Q}'`)[0])
    const itemRows = sqlJson(`select * from quote_items where quote_id = '${Q}'`).map(camel)
    const payRows = sqlJson(`select * from quote_payments where quote_id = '${Q}'`).map(camel)
    const tiles = itemRows.find((i) => i.id === TILES)
    const gone = { ...tiles, id: 'probe-uq-qp1-gone', name: 'Old screed, removed in version 2 (probe)', position: 0.5 }
    const snap = writeJson('snap.json', { quote: qRow, items: [...itemRows, gone], payments: payRows })
    sql(`insert into quote_versions (id, quote_id, version, snapshot_json, note, created_by, created_at) values ('probe-uq-qp1-v', '${Q}', 1, cast(readfile('${snap}') as text), 'probe', null, strftime('%s','now')); update quotes set version = 2 where id = '${Q}'`)
    await preview(d)
    const struck = d.locator('tr[data-removed]')
    ok(await struck.count() === 1 && (await text(struck.locator('td').first())) === '', '563: the struck line prints with no number')
    const seq = await d.$$eval('tr[data-band], tr[data-line]', (rs) => rs.map((r) => (r.hasAttribute('data-band') ? 'band' : r.hasAttribute('data-removed') ? 'gone' : (r.querySelector('td')?.textContent ?? '').trim())))
    /* a section (banded or a loose run) starts at 1; after that every number is the one before plus one — a struck line in between or not */
    let prev = 0, gapless = true
    for (const s of seq) { if (s === 'band') { prev = 0; continue } if (s === 'gone' || s === '') continue; const n = Number(s); if (!(n === 1 || n === prev + 1)) gapless = false; prev = n }
    ok(gapless && seq.includes('gone'), `563: the numbers close up round it (${seq.filter((s) => s !== 'band').join(' ')})`)
    await shot(d, 'r563-struck-numbering-1440')
    sql(`delete from quote_versions where id = 'probe-uq-qp1-v'; update quotes set version = 1 where id = '${Q}'`)

    // ── 519 · 546 area first ─────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Rows 519 · 546 · printed by room, trade under it')
    Object.assign(block('it'), { groupBy: 'room', subGroupBy: 'category', headingStyle: { role: 'table', weight: 700, uppercase: true } })
    sql(`update quote_items set room = null where id in ('${PAINT}', '${HAUL}'); update quote_items set room = 'Aircon Works', category = 'Aircon Works' where id = '${TV}'`)
    putDesign(); await preview(d)
    const all = await text(doc(d))
    ok(!/Unassigned/i.test(all), '519: no "Unassigned" band — the lines in no room print under their own trade')
    const plainPaint = d.locator('tr[data-area]').filter({ hasText: new RegExp(`^\\s*\\S*\\s*${PAINT_TRADE}\\s*$`) })
    ok(await plainPaint.count() === 1 && await d.locator('tr[data-band]').filter({ hasText: PAINT_TRADE }).count() === 0, `519: “${PAINT_TRADE}” (no room) is a plain heading, not a band`)
    const bandSpan = d.locator('tr[data-band] td span').filter({ hasText: /Common Bathroom/i }).first()
    const tradeRow = d.locator('tr[data-area]').filter({ hasText: 'Masonry' }).first()
    ok((await style(bandSpan, 'textTransform')) === 'uppercase' && (await style(tradeRow.locator('td').last(), 'textTransform')) !== 'uppercase', '546: capitals on the section headings never cap the trade under them')
    const aircon = await d.$$eval('tr[data-band], tr[data-area]', (rs) => rs.filter((r) => /aircon works/i.test(r.textContent ?? '')).length)
    ok(aircon === 1, `546: “Aircon Works” prints one heading, not a band and a sub-heading (${aircon})`)
    const order = await d.$$eval('tr[data-band], tr[data-area]', (rs) => rs.map((r) => (r.textContent ?? '').replace(/\s+/g, ' ').trim()))
    ok(order.findIndex((t) => t.includes(PAINT_TRADE)) > order.findIndex((t) => /Master Bathroom/i.test(t)) && order.findIndex((t) => /Master Bathroom/i.test(t)) >= 0, '519: a trade in no room prints in its place among the rooms (the grid\'s order)')
    await shot(d, 'r519-546-area-first-1440', true)

    // ── 540 the heading on the next page ─────────────────────────────────────────────────────────────────────────────────────────
    console.log('Row 540 · a section that runs on reprints its heading')
    /* rooms alone (no trade under them), the lines spaced out so a room's lines run across a page */
    /* (the sales demo 2026-12-01, a deliberate change) the demo's rooms are short now (R209): the probe lengthens one room with copies of its own line — a room that runs across a page — and takes them off after (the quote_items backup restores the rows) */
    { const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('quote_items')`).split(','), idAt = cols.indexOf('"id"')
      for (let n = 1; n <= 14; n++) { const sel = cols.map((c, i) => (i === idAt ? `'uqqp1-x${n}'` : c)).join(','); sql(`insert into quote_items (${cols.join(',')}) select ${sel} from quote_items where id = '${TILES}'`) } }
    Object.assign(block('it'), { subGroupBy: 'none', spacing: { betweenLines: 20 } })
    putDesign(); await preview(d)
    const opensMid = await d.$$eval('[data-page]', (ps) => ps.slice(1).filter((pg) => { const first = pg.querySelector('tr[data-band], tr[data-area], tr[data-line], tr[data-sum]'); return !!first && (first.hasAttribute('data-line') || first.hasAttribute('data-sum')) }).length)
    ok(opensMid > 0, `540: off — a page opens on lines with no heading over them (${opensMid} pages)`)
    block('it').repeatHeading = true
    putDesign(); await preview(d)
    const cont = d.locator('[data-cont]')
    const contTexts = await cont.allInnerTexts()
    ok(contTexts.length > 0 && contTexts.every((t) => /\(CONT’D\)/.test(t.replace(/\s+/g, ' '))), `540: the page reprints its section's heading with “(cont’d)” — capitals as the heading (${contTexts.map((t) => t.replace(/\s+/g, ' ').trim()).join(' | ')})`)
    const stillMid = await d.$$eval('[data-page]', (ps) => ps.slice(1).filter((pg) => { const first = pg.querySelector('[data-cont], tr[data-band], tr[data-area], tr[data-line], tr[data-sum]'); return !!first && !first.hasAttribute('data-cont') && (first.hasAttribute('data-line') || first.hasAttribute('data-sum')) }).length)
    ok(stillMid === 0, '540: no page opens on lines without their heading')
    if (contTexts.length) { const contPage = cont.first().locator('xpath=ancestor::*[@data-page][1]'); await contPage.scrollIntoViewIfNeeded(); await settle(d, 300); await contPage.screenshot({ path: path.join(dir, 'r540-contd-page-1440.png') }) }
    sql(`delete from quote_items where id like 'uqqp1-x%'`)
    Object.assign(block('it'), { subGroupBy: 'category', spacing: undefined })

    // ── 520 · 529 the Summary and the grand total's band ─────────────────────────────────────────────────────────────────────────
    console.log('Rows 520 · 529 · the Summary, the grand total on a band')
    design.blocks.splice(design.blocks.findIndex((x) => x.id === 'tm'), 0, { id: 'sm', kind: 'summary', title: 'Summary', titleStyle: { role: 'body', weight: 700 }, style: { role: 'body' }, totalStyle: { role: 'body', weight: 700 }, nameHead: 'Description', amountHead: 'Amount', totalLabel: 'Grand total', lines: 'boxed', totalBand: 'black', startNewPage: true })
    block('tt').totalBand = 'black'
    putDesign(); await preview(d)
    const sub = new Map((await d.$$eval('tr[data-sum]', (rs) => rs.map((r) => [(r.querySelector('td')?.textContent ?? '').trim(), (r.querySelector('td:last-child')?.textContent ?? '').trim()]))).map(([l, v]) => [l.replace(/^Sub-total for /, '').toLowerCase(), v]))
    const sumRows = await d.$$eval('[data-summary] tr[data-sum-row]', (rs) => rs.map((r) => [...r.querySelectorAll('td')].map((td) => (td.textContent ?? '').trim())))
    const headings = await d.$$eval('tr[data-band], tr[data-area]', (rs) => rs.filter((r) => r.hasAttribute('data-band') || !r.closest('table')?.previousElementSibling).length)
    ok(sumRows.length > 0 && sumRows.every(([l, v]) => sub.has(l.toLowerCase()) && figure(sub.get(l.toLowerCase())) === figure(v)), `520: one Summary row per section, each with the sum the table prints for it (${sumRows.length} rows)`)
    ok(sumRows.length === sub.size, `520: every section with a sum has its row (${sumRows.length} = ${sub.size}; ${headings} headings)`)
    const grand = await text(d.locator('[data-strong]').first().locator('span').last())
    const sumTotal = d.locator('[data-summary] tr[data-sum-total] td')
    ok(figure(await text(sumTotal.last())) === figure(grand), `520: the Summary's grand total is the quote's (${await text(sumTotal.last())})`)
    const extras = await d.$$eval('[data-summary] tr[data-sum-extra] td:last-child', (tds) => tds.map((td) => (td.textContent ?? '').trim()))
    const added = sumRows.reduce((n, [, v]) => n + figure(v), 0) + extras.reduce((n, v) => n + figure(v), 0)
    ok(near(added, figure(grand), 0.02), `520: its rows, then the GST, add up to the grand total (${added.toFixed(2)})`)
    ok((await style(sumTotal.first(), 'backgroundColor')) === 'rgb(0, 0, 0)' && (await style(sumTotal.first(), 'color')) === 'rgb(255, 255, 255)', '529: the Summary\'s grand total on a black band, white words')
    const strong = d.locator('[data-strong][data-band]').first()
    ok(await strong.count() === 1 && (await style(strong, 'backgroundColor')) === 'rgb(0, 0, 0)' && (await style(strong, 'color')) === 'rgb(255, 255, 255)', '529: the Totals\' grand total on a black band, white words')
    const summaryPage = d.locator('[data-summary]').first().locator('xpath=ancestor::*[@data-page][1]')
    await summaryPage.scrollIntoViewIfNeeded(); await settle(d, 300)
    await summaryPage.screenshot({ path: path.join(dir, 'r520-529-summary-a4-1440.png') })
    design.page.paper = 'Letter'
    putDesign(); await preview(d)
    const pw = await d.locator('[data-page]').first().evaluate((el) => el.offsetWidth)
    ok(near(pw, mmPx(215.9), 2) && await d.locator('[data-summary] tr[data-sum-row]').count() === sumRows.length, `520: on Letter paper the Summary prints the same rows (${pw}px wide)`)
    const summaryPageL = d.locator('[data-summary]').first().locator('xpath=ancestor::*[@data-page][1]')
    await summaryPageL.scrollIntoViewIfNeeded(); await settle(d, 300)
    await summaryPageL.screenshot({ path: path.join(dir, 'r520-summary-letter-1440.png') })
    design.page.paper = 'A4'

    // ── 493 column names in the bands ──────────────────────────────────────────────────────────────────────────────────────────
    console.log('Row 493 · the column names in each section\'s band')
    Object.assign(block('it'), { groupBy: 'none', subGroupBy: 'none', headsInBand: true, headingStyle: undefined, repeatHeading: undefined })
    putDesign(); await preview(d)
    const bandHeads = d.locator('tr[data-band-heads]').first()
    const bandCells = bandHeads.locator('td')
    ok(await d.locator('tr[data-head]').count() === 0, '493: the row of column headings at the top steps back')
    ok(await bandHeads.count() === 1 && (await text(bandCells.nth(2))) === 'Qty' && (await text(bandCells.last())) === 'Amount', `493: the band carries the column names over their columns (${(await bandCells.allInnerTexts()).join(' · ')})`)
    ok((await style(bandCells.nth(2), 'backgroundColor')) === (await style(bandCells.nth(1), 'backgroundColor')) && (await style(bandCells.nth(2), 'backgroundColor')) !== 'rgba(0, 0, 0, 0)', '493: in the band\'s colours')
    await shot(d, 'r493-heads-in-band-1440')
    block('it').headsInBand = undefined

    // ── 521 a line shown without its price ─────────────────────────────────────────────────────────────────────────────────────
    console.log('Row 521 · a line shown without its price')
    sql(`update quote_items set visibility = 'no-price' where id in ('${PAINT}', '${S_PAINT}')`)
    putDesign(); await preview(d)
    ok((await text(d.locator(`tr[data-line-id="${PAINT}"] td`).last())) === '—', '521: unset — a line shown without its price prints a dash, as always')
    block('it').noPriceMark = 'blank'
    putDesign(); await preview(d)
    ok((await text(d.locator(`tr[data-line-id="${PAINT}"] td`).last())) === '', '521: “Nothing” — its amount stays blank')

    // ── 518 · 619 the photos ───────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Rows 518 · 619 · the line photos')
    sql(`update quote_items set thumb = '${PHOTO_A}' where id in ('${TILES}', '${S_CARP}'); update quote_items set thumb = '${PHOTO_B}' where id in ('${VANITY}', '${S_TV}')`)
    block('it').photos = true
    putDesign(); await preview(d)
    const s0 = await scale(d)
    const row = (id) => d.locator(`tr[data-line-id="${id}"]`)
    let img = row(TILES).locator('img').first(), words = row(TILES).locator('[data-photo] > div').first()
    ok((await rect(img)).left < (await rect(words)).left && near((await rect(img)).width, 38 * s0, 1.5), '518: unset — the photo before the name at the 38 px it always printed at')
    ok(await d.locator('button[data-line-photo]').count() === 0, '518: the studio\'s Preview keeps the photo a picture')
    Object.assign(block('it'), { photoAt: 'right', photoSize: 22 })
    putDesign(); await preview(d)
    img = row(TILES).locator('img').first(); words = row(TILES).locator('[data-photo] > div').first()
    ok((await rect(img)).left > (await rect(words)).left && near((await rect(img)).width, mmPx(22) * s0, 1.5), '518: “After the name” at 22 mm — the photo at the line\'s right')
    await shot(d, 'r518-photo-right-1440')
    block('it').photoAt = 'column'
    putDesign(); await preview(d)
    const tds = row(TILES).locator('td')
    const itemAt = await row(TILES).evaluate((r) => [...r.children].findIndex((td) => !!td.querySelector('[data-photo], div')))
    ok(await row(TILES).locator('td').nth(2).locator('img').count() === 1 && await row(TILES).locator('td').nth(1).locator('img').count() === 0, `619: “In a column of their own” — the photo in a column right after the Item column (item cell ${itemAt})`)
    ok(near((await rect(tds.nth(2))).width, mmPx(22 + 3) * s0, 2) && (await text(d.locator('tr[data-head] td').nth(2))) === '', '619: the column is the photo\'s width, its heading blank')
    await shot(d, 'r619-photo-column-1440')
    /* a quote with no photo keeps its columns: the photos' column only while a printed line has one */
    const cols0 = await d.locator('tr[data-head]').first().locator('td').count()
    sql(`update quote_items set thumb = null where quote_id = '${Q}'`)
    await preview(d)
    ok(await d.locator('tr[data-head]').first().locator('td').count() === cols0 - 1, '619: no photo on the quote, no photos\' column')
    sql(`update quote_items set thumb = '${PHOTO_A}' where id = '${TILES}'`)
    block('it').photoAt = 'right'
    putDesign()

    /* the client's link at a desk: a press on the photo opens it larger, in the house photo viewer */
    const C = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const c = await page(C, 'client-desk')
    await confirmPage(c)
    /* (row 520 · NB-03) the client's page gets no line's price it doesn't print — the Summary's sums come worked out from the server */
    const cRows = await c.$$eval('[data-summary] tr[data-sum-row]', (rs) => rs.map((r) => [...r.querySelectorAll('td')].map((td) => (td.textContent ?? '').trim())))
    const cSubs = new Map((await c.$$eval('tr[data-sum]', (rs) => rs.map((r) => [(r.querySelector('td')?.textContent ?? '').trim(), (r.querySelector('td:last-child')?.textContent ?? '').trim()]))).map(([l, v]) => [l.replace(/^Sub-total for /, ''), v]))
    const cGrand = await text(c.locator('[data-strong]').first().locator('span').last())
    const cSum = cRows.reduce((n, [, v]) => n + figure(v), 0)
    ok(cRows.length > 0 && [...cSubs].every(([l, v]) => cRows.some(([rl, rv]) => rl === l && figure(rv) === figure(v))), `520: on the client's link each Summary row carries the sum the table prints (${cRows.map(([l]) => l).join(' · ')})`)
    ok(figure(await text(c.locator('[data-summary] tr[data-sum-total] td').last())) === figure(cGrand) && cSum > 0, `520: …and the quote's total (${cGrand})`)
    const tap = c.locator('button[data-line-photo]')
    ok(await tap.count() === 2, `518: on the client's link each photo is a press (${await tap.count()})`)
    await tap.first().click(); await settle(c, 700)
    const viewer = c.locator('[data-testid="photo-viewer"]')
    ok(await viewer.isVisible() && await c.locator('[role="dialog"]').filter({ hasText: /Kitchen carpentry/i }).count() > 0, '518: a press opens the photo larger, named by its line')
    ok(await c.locator('[data-testid="viewer-count"]').innerText().catch(() => '') === '1 of 2', '518: the viewer walks through the quote\'s photos (1 of 2)')
    await shot(c, 'r518-client-photo-viewer-1440')
    await c.keyboard.press('Escape'); await settle(c, 500)
    ok(!(await viewer.isVisible().catch(() => false)), '518: Esc closes it')
    await shot(c, 'r518-client-paper-1440')
    await C.close()

    /* the client's link on a phone: the card shows the photo; a tap opens it larger; a line without its price is blank there too */
    const P = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const ph = await page(P, 'client-phone')
    await confirmPage(ph)
    const cardPhoto = ph.locator('[data-testid="reading-photo"]')
    ok(await cardPhoto.count() === 2, `518: the phone's cards show the lines' photos (${await cardPhoto.count()})`)
    const box = await rect(cardPhoto.first())
    ok(box.width >= 44 && box.height >= 44, '518: each a 44 tap target')
    await cardPhoto.first().scrollIntoViewIfNeeded(); await shot(ph, 'r518-client-cards-390')
    await cardPhoto.first().tap(); await settle(ph, 700)
    ok(await ph.locator('[data-testid="photo-viewer"]').isVisible(), '518: a tap opens the photo larger')
    await shot(ph, 'r518-client-photo-viewer-390')
    await ph.keyboard.press('Escape'); await settle(ph, 400)
    const paintCard = ph.locator('[data-testid="reading-card"]').filter({ hasText: 'Painting, whole unit' }).first()
    ok(await paintCard.count() === 1 && !/—/.test(await text(paintCard)), '521: on the phone\'s card too, a line without its price is blank')
    await P.close()

    // ── the template editor: the new options where a studio looks for them ───────────────────────────────────────────────────────
    console.log('The template editor')
    await go(d, `/templates/${TPL}`)
    await d.getByRole('button', { name: /Items table/ }).first().click(); await settle(d, 400)
    const pane = d.locator('[data-testid="inspector"]')
    await pane.getByRole('button', { name: 'More options' }).first().click(); await settle(d, 400)   // the inspector's group, not the top bar's ⋮
    const paneText = await text(pane)
    ok(['Column names in each section heading', 'Photos sit', 'Photo size', 'A line shown without its price prints', 'Repeat a section’s heading on the next page', 'Section headings', 'Rooms and sub-sections'].every((w) => paneText.includes(w)), '493 · 518 · 521 · 540 · 546: the Items table\'s new options sit under More options')
    await pane.screenshot({ path: path.join(dir, 'editor-items-options-1440.png') })
    await d.getByRole('button', { name: /^Summary/ }).first().click(); await settle(d, 400)
    ok((await text(d.locator('[data-testid="inspector"]'))).includes('Grand total sits'), '520 · 529: the Summary\'s own controls')
    await d.locator('[data-testid="inspector"]').screenshot({ path: path.join(dir, 'editor-summary-1440.png') })
    ok(errors.length === 0, `no page errors${errors.length ? `: ${errors.join(' | ')}` : ''}`)
    await D.close()
  } catch (e) {
    fail++; console.log('  ✗ threw:', e && e.message ? e.message.split('\n')[0] : e)
  } finally {
    try { restoreAll() } catch (e) { console.log('  ✗ restore failed:', e.message) }
    await b.close()
    fs.rmSync(TMP, { recursive: true, force: true })
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
