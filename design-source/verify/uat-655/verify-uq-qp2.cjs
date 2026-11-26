// UAT round 2026-11-01 — Quotes, package QP2: the quote template's other blocks, its fields and the template editor (the studios' UAT sheet,
// rows 406 · 486 · 580 · 481 · 482 · 537 · 556 · 558 · 620 · 621 · 479 · 491; his picks and calls in
// design-source/context/feedback/06-uat-comments-246-655-audit-2026-11-01/decisions-2026-11-01.md). Each row asserted as the rule it makes:
//  - 406 · 580  "Paid: ……" first on every payment stage — "Paid: ……… – stage – amount" — in the list, the table and the cards
//  - 580        Bank details: rows switched off never print; the printed rows as ONE line ("DBS Bank Acc No: …"); the QR below / above / beside
//  - 481        a Line across as a colour band: up to 60 pt, edge to edge across the paper; a Space before of 0 closes the gap above a part
//  - 482        a Tinted box (a Text block, Bank details) filled with a brand-kit colour — the kit's six, never a custom hex
//  - 537        {nric} never prints the number: "SXXXX567D", "SXXXX" with none on file; a client page's payload never holds it
//  - 556        {signed_date} fills on a quote the client confirmed; {signed_day} {signed_month} {signed_year} for "On this ___ day of …"
//  - 558 · 620  the signatures' height (one for the row), the date and time under the client's signature once they said yes
//  - 621        the client's and the studio's signature lines sit on one level, whatever each column holds
//  - 479        a field in a template's box reads as a chip with its plain name ("Client name"), never "{client_name}"; a picked field lands as one
//  - 491        Find a part of the page over the outline: by name or by the words a part prints; Enter opens the first; none says so
// Run against `next start` on a scratch copy of the curated base — never local.db. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3622 NODE_PATH=<repo>/node_modules node verify-uq-qp2.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-qp2')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3622'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const near = (a, b, tol = 1.5) => Math.abs(a - b) <= tol
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'uq-qp2-'))

/* the demo's records (fixed ids in the curated base) */
const Q_SIGNED = '1f598389-4008-4079-a956-5dff071fb708'     // OM-10004, Signed — its signing moment on the record
const Q_SENT = 'f529ab6d-5c59-4cb9-abf3-4e79385d20fb'       // OM-10007, Sent to Client — its confirmation link (/confirm/<token>)
const TPL = 'probe-uq-qp2-template'
const DEFAULT_TPL = sql(`select id from quote_templates where is_default = 1 and deleted_at is null limit 1`)

/* every row this probe touches, whole — put back column by column */
const BK = []
const backup = (table, where, key = 'id') => { const t = `uqqp2_bk_${BK.length}`; sql(`drop table if exists ${t}; create table ${t} as select * from ${table} where ${where}`); BK.push({ t, table, where, key }) }
const restoreAll = () => {
  for (const { t, table, where, key } of BK.slice().reverse()) {
    const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('${table}')`)
    sql(`delete from ${table} where (${where}) and ${key} not in (select ${key} from ${t})`)
    sql(`update ${table} set (${cols}) = (select ${cols} from ${t} where ${t}.${key} = ${table}.${key}) where ${key} in (select ${key} from ${t}); insert or ignore into ${table} select * from ${t}; drop table ${t}`)
  }
}
const writeJson = (name, v) => { const f = path.join(TMP, name); fs.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v)); return f }

const col = (key, label, on, width, align) => ({ key, label, on, width, align })
const baseDesign = () => ({
  page: { paper: 'A4', margins: { top: 18, right: 18, bottom: 18, left: 18 }, watermark: '', dateFormat: 'short' },
  brand: {},
  blocks: [
    { id: 'dt', kind: 'details', layout: 'columns', labelWidth: 22, style: { role: 'body' }, labelStyle: { role: 'small', color: 'grey' },
      left: [{ id: 'dl1', label: 'Owner', value: '{client_name}' }, { id: 'dl2', label: 'NRIC', value: '{nric}' }], right: [{ id: 'dr1', label: 'Quote no.', value: '{quote_number}' }] },
    { id: 'it', kind: 'items', groupBy: 'none', subGroupBy: 'none', sectionLabel: 'letters', numbering: 'group', bandStyle: 'grey', groupNotes: true, groupNoteStyle: { role: 'small', italic: true, color: 'grey' }, areaStyle: { role: 'table', weight: 700 },
      columns: [col('no', '#', true, 10, 'center'), col('item', 'Item', true, 0, 'left'), col('qty', 'Qty', true, 14, 'right'), col('unit', 'Unit', false, 16, 'left'), col('qtyUnit', 'Qty · Unit', false, 20, 'right'), col('unitPrice', 'Rate', false, 22, 'right'), col('discount', 'Disc.', false, 14, 'right'), col('optional', 'Optional', false, 24, 'right'), col('total', 'Amount', true, 26, 'right')],
      headerRow: 'ruled', headerStyle: { role: 'small', weight: 700 }, descriptions: 'none', descriptionStyle: { role: 'small', color: 'grey' }, photos: false,
      subtotals: false, subtotalLabel: 'Sub-total for {section}', lumpSum: false, zeroAmount: 'FOC', currency: 'none', grid: false, fillPage: false, ruled: true, zebra: false, density: 'compact', pageTotals: false, pageTotalLabel: 'Total for page {n}',
      keepGroups: false, groupNewPage: false, hiddenItems: 'omit', optionalSection: true, optionalTitle: 'Optional works', style: { role: 'table' } },
    { id: 'tt', kind: 'totals', layout: 'right', width: 76, rules: 'top', style: { role: 'body' }, totalStyle: { role: 'body', weight: 700 }, lines: [{ key: 'subtotal', label: 'Subtotal', on: true }, { key: 'gst', label: 'GST {gst_rate}', on: true }, { key: 'total', label: 'Grand total', on: true }] },
    { id: 'bk', kind: 'bank', title: 'Bank Transfer / PayNow', titleStyle: { role: 'body', weight: 700 }, style: { role: 'body' }, layout: 'row', qr: true, qrWidth: 22, box: 'none' },
    { id: 'py', kind: 'payments', title: 'Payment schedule', layout: 'list', showAmounts: true, showDue: false, letters: false, style: { role: 'body' }, titleStyle: { role: 'body', weight: 700 }, band: false, showTotal: true },
    { id: 'dv', kind: 'divider', weight: 0.5, color: 'grey' },
    { id: 'nb', kind: 'text', html: '<p><em>** NB: Demolition / removable works are quoted on standard working hours.</em></p>', style: { role: 'body' }, box: 'none' },
    { id: 'ag', kind: 'text', html: '<p>On this {signed_day} day of {signed_month} year {signed_year} — signed {signed_date}.</p>', style: { role: 'body' }, box: 'none' },
    { id: 'sg', kind: 'signature', lineWeight: 0.5, lineColor: 'ink', style: { role: 'body' }, headingStyle: { role: 'small', weight: 700 }, columns: [
      { id: 'sc1', heading: 'Prepared by', lines: ['{prepared_by}'], image: 'member' },
      { id: 'sc2', heading: 'Owner', lines: ['{client_name}', 'NRIC: {nric}'], image: 'client' },
    ] },
  ],
})
let design = baseDesign()
const block = (id) => design.blocks.find((b) => b.id === id)
const putDesign = () => { const f = writeJson('design.json', design); sql(`update quote_templates set design_json = cast(readfile('${f}') as text), updated_at = strftime('%s','now') where id = '${TPL}'; update quote_template_versions set design_json = cast(readfile('${f}') as text) where template_id = '${TPL}'`) }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  backup('quotes', `id in ('${Q_SIGNED}', '${Q_SENT}')`)
  backup('settings', `key = 'brand'`, 'key')
  backup('members', `is_you = 1 or id = 'dane'`)
  const desk = (o = {}) => b.newContext({ viewport: { width: 1440, height: 1024 }, ...o })
  const phone = () => b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, 600) }
  const shot = (p, n, full = false) => p.screenshot({ path: path.join(dir, `${n}.png`), fullPage: full })
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  const text = async (l) => ((await l.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim()
  const preview = async (p, id = Q_SIGNED, q = '') => { await go(p, `/quotes/${id}/preview${q}`); await p.waitForSelector('[data-page]', { timeout: 30000 }); await settle(p, 1200) }
  const scale = (p) => p.locator('[data-page]').first().evaluate((el) => el.getBoundingClientRect().width / (210 * 96 / 25.4))
  const mmPx = (mm) => mm * 96 / 25.4
  const rect = (l) => l.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height } })
  const style = (l, prop) => l.evaluate((el, pr) => getComputedStyle(el)[pr], prop)
  const blk = (p, id) => p.locator(`[data-block-id="${id}"]`).first()
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})` }

  try {
    sql(`update members set is_you = (id = 'dane')`)
    /* the probe's template, published v1; OM-10004 (Signed) and OM-10007 (Sent) print through it */
    sql(`insert or replace into quote_templates (id, name, kind, is_default, created_at, status, version, paper, design_json, defaults_json, updated_at, updated_by, published_at) select '${TPL}', 'Probe UQ QP2', kind, 0, created_at, 'published', 1, 'A4', design_json, defaults_json, strftime('%s','now'), 'dane', strftime('%s','now') from quote_templates where id = '${DEFAULT_TPL}'`)
    sql(`insert or replace into quote_template_versions (id, template_id, version, design_json, defaults_json, note, published_at, published_by) values ('probe-uq-qp2-v1', '${TPL}', 1, '{}', '{}', 'probe', strftime('%s','now'), 'dane')`)
    putDesign()
    sql(`update quotes set template_id = '${TPL}', template_version = 1, client_view_json = null, nric = 'S1234567D' where id = '${Q_SIGNED}'`)
    sql(`update quotes set template_id = '${TPL}', template_version = 1, client_view_json = null, nric = 'T7654321J' where id = '${Q_SENT}'`)
    /* a PayNow QR for the studio's entity, so the QR's place can be read */
    const QR = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    const brand = JSON.parse(sql(`select value from settings where key = 'brand'`)); brand.details.entities[0].payNowQr = QR
    sql(`update settings set value = cast(readfile('${writeJson('brand.json', brand)}') as text) where key = 'brand'`)
    const kit = brand.kit.colors
    const entity = brand.details.entities[0]
    const pays = Number(sql(`select count(*) from quote_payments where quote_id = '${Q_SIGNED}'`))
    const signedAt = new Date(Number(sql(`select signed_at from quotes where id = '${Q_SIGNED}'`)) * 1000)
    const D = await desk(); const d = await page(D, 'desk')

    // ── 406 · 580 the Paid blank ──────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Rows 406 · 486 · 580 — “Paid: ……” first on each payment stage')
    await preview(d)
    ok(await d.locator('[data-paid]').count() === 0, 'unset, the schedule prints as before — no Paid blank')
    block('py').paid = true
    putDesign(); await preview(d)
    const paidRows = blk(d, 'py').locator('li')
    ok(await paidRows.count() === pays && await blk(d, 'py').locator('[data-paid]').count() === pays, `list: a Paid blank on every stage (${pays})`)
    const r0 = paidRows.first()
    const t0 = await text(r0)
    ok(/^Paid:/.test(t0) && /–/.test(t0), `list: the row reads “Paid: ……… – stage – amount” (“${t0.slice(0, 60)}”)`)
    const pr = await rect(r0.locator('[data-paid]')), sr = await rect(r0.locator('[class*="paidStage"]')), ar = await rect(r0.locator('[class*="paidAmt"]'))
    ok(pr.right <= sr.left + 1 && sr.right <= ar.left + 1, 'list: the blank, then the stage, then its amount — left to right')
    ok(/\d%/.test(await text(r0.locator('[class*="paidStage"]'))), 'list: the stage carries its share from the quote’s own schedule')
    const blank = r0.locator('[class*="paidBlank"]')
    ok((await style(blank, 'borderBottomStyle')) === 'dotted' && (await rect(blank)).width > 40, 'list: the blank is a dotted line to write on')
    await blk(d, 'py').evaluate((el) => el.scrollIntoView({ block: 'center' })); await settle(d, 300); await shot(d, '406-paid-list-1440')
    block('py').layout = 'table'; putDesign(); await preview(d)
    const tRows = blk(d, 'py').locator('tr[data-pay-change], tr:not([data-sum])')
    ok(await blk(d, 'py').locator('td [data-paid]').count() === pays && /^Paid:/.test(await text(blk(d, 'py').locator('tr').first().locator('td').first())), 'table: the Paid blank is each row’s first cell')
    const sumCells = await blk(d, 'py').locator('tr[data-sum] td').count(), rowCells = await blk(d, 'py').locator('tr').first().locator('td').count()
    ok(sumCells === rowCells, `table: the Total row keeps a cell under every column (${sumCells} = ${rowCells})`)
    void tRows
    block('py').layout = 'cards'; putDesign(); await preview(d)
    ok(await blk(d, 'py').locator('[class*="payCard"] [data-paid]').count() === pays, 'cards: each card ends with its Paid blank')
    block('py').layout = 'list'; block('py').paidLabel = 'Received:'; putDesign(); await preview(d)
    ok(/^Received:/.test(await text(blk(d, 'py').locator('li').first())), 'the blank reads the studio’s own word')
    block('py').paidLabel = undefined; putDesign()

    // ── 580 Bank details ────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Row 580 — Bank details: the rows that print, one line, the QR’s place')
    await preview(d)
    ok(/Account name/.test(await text(blk(d, 'bk'))) && /SWIFT/.test(await text(blk(d, 'bk'))), 'unset, every filled row prints, as before')
    Object.assign(block('bk'), { rows: { accountName: false, swift: false, payNow: false }, labels: { bank: '', accountNo: 'Acc No:' }, oneLine: true, layout: 'stacked', title: '' })
    putDesign(); await preview(d)
    const line = blk(d, 'bk').locator('[data-bank-line]')
    const want = `${entity.bankName} Acc No: ${entity.accountNo}`
    ok(await line.count() === 1 && (await text(line)) === want, `one line: “${want}”`)
    ok(Number(await style(line, 'fontWeight')) >= 700, 'one line: in bold, the Rows style setting no weight')
    ok(!/Account name|SWIFT|PayNow/.test(await text(blk(d, 'bk'))), 'rows switched off never print')
    const qr = blk(d, 'bk').locator('img[alt="PayNow QR"]')
    ok((await rect(qr)).top >= (await rect(line)).bottom - 1, 'the QR sits below the line (Below them)')
    await blk(d, 'bk').evaluate((el) => el.scrollIntoView({ block: 'center' })); await settle(d, 300); await shot(d, '580-bank-line-1440')
    block('bk').layout = 'above'; putDesign(); await preview(d)
    ok((await rect(blk(d, 'bk').locator('img[alt="PayNow QR"]'))).bottom <= (await rect(blk(d, 'bk').locator('[data-bank-line]'))).top + 1, 'the QR sits above the line (Above them)')
    block('bk').oneLine = undefined; putDesign(); await preview(d)
    const kvRows = blk(d, 'bk').locator('table tr')
    ok(await kvRows.count() === 2 && (await text(kvRows.nth(0).locator('td').first())) === '' && (await text(kvRows.nth(1).locator('td').first())) === 'Acc No:', 'as rows: only the two switched on, an emptied word prints none')
    block('bk').oneLine = true; block('bk').layout = 'stacked'

    // ── 481 the colour band and the gap · 482 the box's fill ───────────────────────────────────────────────────────────────────
    console.log('Rows 481 · 482 — a colour band, no gap, a Tinted box in a kit colour')
    putDesign(); await preview(d)
    const s = await scale(d)
    const nbTop0 = (await rect(blk(d, 'nb').locator('[class*="textBlock"]').first())).top, dvBottom0 = (await rect(blk(d, 'dv').locator('[class*="rule"]').first())).bottom
    ok(near(nbTop0 - dvBottom0, mmPx(3.5) * s, 2), 'unset, a part keeps the print’s 3.5 mm above it, as before')
    Object.assign(block('dv'), { weight: 24, width: 'page' })
    Object.assign(block('nb'), { box: 'tint', fill: 'light', spaceBefore: 0 })
    putDesign(); await preview(d)
    const rule = blk(d, 'dv').locator('[data-edge]')
    ok(await rule.count() === 1 && near(parseFloat(await style(rule, 'borderTopWidth')), 32, 0.5), 'a Line across 24 pt thick — a band (32 px), past the old 6 pt limit')
    const pg = await rect(d.locator('[data-page]').first()), rr = await rect(rule)
    ok(near(rr.left, pg.left, 2) && near(rr.right, pg.right, 2), 'edge to edge: the band runs the paper’s full width, over the margins')
    ok(near((await rect(blk(d, 'nb').locator('[class*="textBlock"]').first())).top, (await rect(rule)).bottom, 1.5), 'a Space before of 0: the note sits right under the band, no gap')
    const nbBox = blk(d, 'nb').locator('[class*="textBlock"]').first()
    ok((await style(nbBox, 'backgroundColor')) === rgb(kit.light), `the Tinted box takes its own kit colour (Brand light ${kit.light})`)
    block('bk').box = 'tint'; block('bk').fill = 'accent'; putDesign(); await preview(d)
    ok((await style(blk(d, 'bk').locator('[class*="textBlock"]').first(), 'backgroundColor')) === rgb(kit.accent), 'Bank details’ Tinted box takes a kit colour too')
    block('bk').box = 'none'; block('bk').fill = undefined
    await blk(d, 'dv').evaluate((el) => el.scrollIntoView({ block: 'center' })); await settle(d, 300); await shot(d, '481-482-band-1440')

    // ── 537 the NRIC ────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Row 537 — {nric} masked')
    putDesign(); await preview(d)
    const docText = await text(d.locator('[data-page]').first().locator('xpath=..'))
    ok(/NRIC\s*SXXXX567D/.test(docText) && /NRIC: SXXXX567D/.test(docText), 'the Details row and the signature print “SXXXX567D”')
    ok(!(await d.content()).includes('S1234567D'), 'the studio’s Preview never holds the whole number either')
    sql(`update quotes set nric = 'E1234567' where id = '${Q_SIGNED}'`); await preview(d)
    ok(/NRIC: XXXX4567(?!\w)/.test(await text(blk(d, 'sg'))), 'a number that is no NRIC keeps only its last four (1.0’s rule): “XXXX4567”')
    sql(`update quotes set nric = null where id = '${Q_SIGNED}'`); await preview(d)
    ok(/NRIC: SXXXX(?!\w)/.test(await text(blk(d, 'sg'))), 'none on file: “SXXXX”, as Style ID’s quote prints it')
    sql(`update quotes set nric = 'S1234567D' where id = '${Q_SENT}'`)
    const confirmHtml = await (await fetch(`${BASE}/confirm/${Q_SENT}`)).text()
    ok(!confirmHtml.includes('S1234567D') && confirmHtml.includes('SXXXX567D'), 'the client’s confirmation page: the masked form only, the number never in its payload')

    // ── the client's own page prints the same: the confirmation link at a desk and on a phone ─────────────────────────────────────
    Object.assign(block('sg'), { markHeight: 16, signedAtLine: true }); putDesign()
    const paysSent = Number(sql(`select count(*) from quote_payments where quote_id = '${Q_SENT}'`))
    const C = await desk(); const cp = await page(C, 'client')
    await go(cp, `/confirm/${Q_SENT}`); await cp.waitForSelector('[data-page]', { timeout: 30000 }); await settle(cp, 1200)
    ok(await cp.locator('[data-page] [data-paid]').count() === paysSent && await cp.locator('[data-page] [data-bank-line]').count() === 1 && await cp.locator('[data-page] [data-edge]').count() === 1, 'the client’s confirmation page prints the Paid blanks, the one bank line and the band')
    await cp.locator('[data-block-id="py"]').first().evaluate((el) => el.scrollIntoView({ block: 'center' })); await settle(cp, 300); await shot(cp, 'client-confirm-1440')
    await C.close()
    const CP = await phone(); const cpp = await page(CP, 'client-phone')
    await go(cpp, `/confirm/${Q_SENT}`); await settle(cpp, 1500)
    ok(!(await cpp.content()).includes('S1234567D'), '390: the client’s phone page never holds the number')
    await shot(cpp, 'client-confirm-390')
    await CP.close()
    Object.assign(block('sg'), { markHeight: undefined, signedAtLine: undefined }); putDesign()

    // ── 556 · 558 · 620 · 621 the signing moment and the signatures ────────────────────────────────────────────────────────────
    console.log('Rows 556 · 558 · 620 · 621 — the signed date, its parts, the signatures')
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    const ord = (n) => { const t = n % 100; return `${n}${t >= 11 && t <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'}` }
    await preview(d)
    ok((await text(blk(d, 'ag'))).startsWith(`On this ${ord(signedAt.getDate())} day of ${MONTHS[signedAt.getMonth()]} year ${signedAt.getFullYear()}`), `a signed quote: “On this ${ord(signedAt.getDate())} day of ${MONTHS[signedAt.getMonth()]} year ${signedAt.getFullYear()}”`)
    ok(await d.locator('[data-sig-when]').count() === 0, 'unset, no date and time under the signature, as before')
    const lines0 = await blk(d, 'sg').locator('[data-sig-line]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top))
    ok(lines0.length === 2 && near(lines0[0], lines0[1], 0.5), 'row 621: the studio’s and the client’s signature lines sit on one level')
    const mark0 = (await rect(blk(d, 'sg').locator('[data-sig-mark]').first())).height
    Object.assign(block('sg'), { markHeight: 20, signedAtLine: true })
    putDesign(); await preview(d)
    const mark1 = (await rect(blk(d, 'sg').locator('[data-sig-mark]').first())).height
    ok(near(mark1, (mmPx(20) + 2.4) * s, 2) && mark1 > mark0 * 1.6, `a signature 20 mm tall (${mark1.toFixed(0)} px, was ${mark0.toFixed(0)})`)
    const lines1 = await blk(d, 'sg').locator('[data-sig-line]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top))
    ok(near(lines1[0], lines1[1], 0.5), 'row 621: at any size the two lines stay on one level')
    const when = d.locator('[data-sig-when]')
    const sgAt = new Date(signedAt.getTime() + 8 * 3_600_000)   // (Vicky's fixes 2026-11-26, a deliberate change — one clock) the time it was signed, in Singapore
    const hh = sgAt.getUTCHours() % 12 || 12, mi = String(sgAt.getUTCMinutes()).padStart(2, '0')
    ok(await when.count() === 1 && new RegExp(`^Signed .+ · ${hh}:${mi} (AM|PM)$`).test(await text(when)), `under the client’s signature: “${await text(when)}”`)
    ok((await rect(when)).left >= (await rect(blk(d, 'sg').locator('[class*="sigCol"]').nth(1))).left - 1, '…in the client’s column, not the studio’s')
    await blk(d, 'sg').evaluate((el) => el.scrollIntoView({ block: 'center' })); await settle(d, 300); await shot(d, '558-620-signatures-1440')
    /* 556: a quote the client CONFIRMED fills the same fields */
    const confAt = Math.floor(Date.UTC(2026, 9, 21, 15 - 8, 42) / 1000)   // (Vicky's fixes 2026-11-26, a deliberate change) 3:42 PM in Singapore
    sql(`update quotes set status = 'Confirmed', confirmed_at = ${confAt}, confirmed_by = 'Ryan Tan', confirmed_via = 'link' where id = '${Q_SENT}'`)
    await preview(d, Q_SENT)
    ok((await text(blk(d, 'ag'))).startsWith('On this 21st day of October year 2026'), 'row 556: a confirmed quote fills “On this 21st day of October year 2026”')
    ok(/^Confirmed .+ · 3:42 PM$/.test(await text(d.locator('[data-sig-when]'))), `…and the line under the client’s signature says when: “${await text(d.locator('[data-sig-when]'))}”`)
    await blk(d, 'ag').evaluate((el) => el.scrollIntoView({ block: 'center' })); await settle(d, 300); await shot(d, '556-confirmed-1440')
    sql(`update quotes set status = 'Sent to Client', confirmed_at = null, confirmed_by = null, confirmed_via = null where id = '${Q_SENT}'`)
    await preview(d, Q_SENT)
    ok(!/On this \w+ day/.test(await text(blk(d, 'ag'))) && await d.locator('[data-sig-when]').count() === 0, 'before the client says yes: the fields print nothing')

    // ── A4 and Letter ─────────────────────────────────────────────────────────────────────────────────────────────────────────
    design.page.paper = 'Letter'; putDesign(); await preview(d)
    const lr = await rect(blk(d, 'dv').locator('[data-edge]')), lp = await rect(d.locator('[data-page]').first())
    ok(near(lr.left, lp.left, 2) && near(lr.right, lp.right, 2) && await d.locator('[data-paid]').count() === pays && await d.locator('[data-bank-line]').count() === 1, 'on Letter paper too: the band edge to edge, the Paid blanks, the one bank line')
    await blk(d, 'dv').evaluate((el) => el.scrollIntoView({ block: 'center' })); await settle(d, 300); await shot(d, 'letter-1440')
    design.page.paper = 'A4'; putDesign()

    // ── 390 touch: the Preview on a phone ────────────────────────────────────────────────────────────────────────────────────────
    const P = await phone(); const ph = await page(P, 'phone')
    await go(ph, `/quotes/${Q_SIGNED}/preview?paper=1`); await settle(ph, 1500)
    await shot(ph, 'preview-paper-390')
    const phText = await text(ph.locator('body'))
    ok(!phText.includes('S1234567D'), '390: the phone’s Preview never shows the number')
    await P.close()

    // ── 479 · 491 the template editor ─────────────────────────────────────────────────────────────────────────────────────────
    console.log('Rows 479 · 491 — the template editor: field chips, Find a part of the page')
    await go(d, `/templates/${TPL}`); await settle(d, 1800)
    const find = d.getByTestId('find-block').locator('input')
    ok(await find.count() === 1, 'row 491: a Find box sits over the outline')
    await find.fill('bank'); await settle(d, 300)
    const res = d.getByTestId('find-results')
    ok(/Bank details/.test(await text(res)) && await res.getByRole('listitem').count() === 1, 'by name: “bank” finds Bank details alone')
    await find.fill('demolition'); await settle(d, 300)
    ok(/Text/.test(await text(res)) && /Demolition/i.test(await text(res)), 'by its words: “demolition” finds the Text block, with the words it matched')
    await find.fill('nric'); await settle(d, 300)
    ok((await res.getByRole('listitem').count()) === 2 && /Quote details/.test(await text(res)) && /Signature/.test(await text(res)), 'a field by its plain name: “nric” finds the Details and the Signature')
    await find.fill('zzzz'); await settle(d, 300)
    ok(/Nothing on the page matches “zzzz”/.test(await text(res)), 'no match says so')
    await find.fill('owner'); await find.press('Enter'); await settle(d, 600)
    const insp = d.getByTestId('inspector')
    ok(/Quote details/.test(await text(insp.locator('[class*="headTitle"]').first())), 'Enter opens the first part found in the pane')
    await shot(d, '491-find-1440')
    await find.fill(''); await settle(d, 300)
    ok(await d.getByTestId('find-results').count() === 0 && await d.getByRole('list', { name: 'On the page' }).count() === 1, 'an empty box brings the whole outline back')
    // 479: the Details rows' values as chips
    const boxes = insp.getByTestId('field-box')
    ok(await boxes.count() >= 3, 'the Details values are field boxes')
    const firstVal = boxes.first()
    ok(await firstVal.locator('[data-field="client_name"]').count() === 1 && (await text(firstVal)) === 'Client name', 'a field reads “Client name” as a chip')
    ok(!(await text(insp)).includes('{client_name}') && !(await text(insp)).includes('{nric}'), 'no {braces} anywhere in the pane')
    ok(/Prints as: /.test(await text(insp)), '“Prints as” still says what each field prints on this quote')
    await shot(d, '479-chips-1440')
    // type words, then insert a field at the caret
    const nricBox = boxes.nth(1)
    await nricBox.click(); await d.keyboard.press('End'); await d.keyboard.type(' (ID)'); await settle(d, 200)
    const insertBtn = insp.getByTestId('kv-row').nth(1).getByRole('button', { name: 'Insert a field' })
    await insertBtn.click(); await settle(d, 300)
    await d.getByRole('menuitem', { name: 'Signed date', exact: true }).click(); await settle(d, 2200)
    const stored = JSON.parse(sql(`select coalesce(draft_json, design_json) from quote_templates where id = '${TPL}'`))
    const dt = (stored.design ?? stored).blocks.find((x) => x.id === 'dt')
    ok(dt && /^\{nric\} \(ID\)\s*\{signed_date\}/.test(dt.left[1].value), `the words and the picked field are stored as typed (“${dt?.left?.[1]?.value}”)`)
    ok(await nricBox.locator('[data-field]').count() === 2, '…and the box shows both fields as chips')
    // 406 · 481 · 482 · 558: the new options in the pane
    const openPart = async (id) => { await d.getByRole('list', { name: 'On the page' }).getByRole('button').filter({ hasText: { py: 'Payment schedule', bk: 'Bank details', dv: 'Line across', nb: 'Text', sg: 'Signature' }[id] }).first().click(); await settle(d, 500) }
    const more = async () => { const g = insp.getByRole('button', { name: 'More options' }); if ((await g.getAttribute('aria-expanded')) !== 'true') await g.click(); await settle(d, 300) }
    await openPart('py'); await more()
    ok(await insp.getByText('“Paid: ……” before each stage').count() === 1, 'Payment schedule › More options: the Paid switch')
    await openPart('dv')
    const thick = insp.getByLabel('Thickness (pt)')
    await thick.fill('40'); await thick.press('Enter'); await settle(d, 600)
    ok((await thick.inputValue()) === '40', 'a Line across takes 40 pt (the old limit was 6)')
    await more()
    ok(await insp.getByLabel('It runs').count() === 1, 'Line across › More options: how far it runs')
    await openPart('nb')
    const fill = insp.getByRole('radiogroup', { name: 'Fill — from your brand kit' })
    ok(await fill.count() === 1 && await fill.getByRole('radio').count() === 7 && await fill.locator('input[type=color]').count() === 0, 'a Tinted box: the kit’s seven colours to fill it, no custom colour (call C2) (UAT round 2026-11-01, a deliberate change: wave A answer 5 — the kit\'s Second accent)')
    await more()
    ok((await insp.getByLabel('Space before (mm)').inputValue()) === '0', 'the note’s Space before reads 0, as it prints')
    await openPart('dv'); await more()
    ok((await insp.getByLabel('Space before (mm)').inputValue()) === '3.5', 'unset, Space before reads the 3.5 mm the print keeps')
    await openPart('sg'); await more()
    ok(await insp.getByLabel('Signature height (mm)').count() === 1 && await insp.getByText('Date and time under the client’s signature').count() === 1, 'Signature › More options: its height and the date and time')
    await shot(d, '558-inspector-1440')

    // ── a touch tablet: the panes are drawers — the Find box and the chips come with them ─────────────────────────────────────────
    const T = await b.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const tp = await page(T, 'tablet')
    await go(tp, `/templates/${TPL}`); await settle(tp, 1800)
    await tp.getByRole('button', { name: 'Page', exact: true }).first().click(); await settle(tp, 600)
    const tFind = tp.getByTestId('find-block').locator('input')
    ok(await tFind.count() === 1 && await tFind.isVisible(), '768 touch: the Find box heads the Page drawer')
    await tFind.fill('signature'); await settle(tp, 300)
    await shot(tp, '491-find-768')
    await T.close()

    // ── 479 on the page: the Title & intro typed in place ─────────────────────────────────────────────────────────────────────
    design.blocks.splice(1, 0, { id: 'ti', kind: 'title', title: 'QUOTATION', titleStyle: { role: 'heading' }, subject: '', subjectStyle: { role: 'body' }, intro: 'Dear {client_name}, thank you.', introStyle: { role: 'body' } })
    putDesign(); sql(`update quote_templates set draft_json = null where id = '${TPL}'`)
    await go(d, `/templates/${TPL}`); await settle(d, 1800)
    const intro = d.locator('[data-block-id="ti"] [data-editable]').nth(1)
    await intro.click(); await settle(d, 300)
    ok(await intro.locator('[data-field="client_name"]').count() === 1 && !(await text(intro)).includes('{'), 'typed on the page, the introduction’s field is a chip too')
    await d.keyboard.press('Escape'); await settle(d, 2200)
    const st2 = JSON.parse(sql(`select coalesce(draft_json, design_json) from quote_templates where id = '${TPL}'`))
    ok(((st2.design ?? st2).blocks.find((x) => x.id === 'ti')?.intro) === 'Dear {client_name}, thank you.', '…and left, it is stored as it was')

    ok(errors.length === 0, `no page errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`)
    await D.close()
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', String(e).slice(0, 400))
  } finally {
    try {
      sql(`delete from quote_template_versions where template_id = '${TPL}'; delete from quote_templates where id = '${TPL}'`)
      restoreAll()
    } catch (e) { console.log('  ✗ restore failed:', String(e).slice(0, 300)); fail++ }
    await b.close()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
