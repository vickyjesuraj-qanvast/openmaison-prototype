// R5 · revision marks — the studios' UAT, Quotes round, wave A, item 5 of the proposal page (brief: .claude/calm-build/uq/brief2.md, R5).
// His pick: "Go with all your recommendations". One check (or a few) per row, each asserting the rule it builds:
//  - 564 · Q-N7 (Urban Home) "Revision numbers": R1 / R2 in the margin at the far left of each changed line, its # cell shaded, no colour and
//    no old figures; the revisions' days and reasons in a key at the top; a removed line struck (ink by default) and unnumbered (563)
//  - 526 (Style ID) "One colour": a new line, a new name, a new spec line, a changed amount in one kit colour — no tag, no struck figures
//  - 617 (Urban Home) colours by kind of line: removed (struck in a kit colour, or left off) · optional · discount — the kit's colours only
//  - 570 (Urban Home) the working table: one Revision column with every revision's tags, All · R1 · R2 chips that show one revision's lines,
//    each section keeping its full sum ("2 of 4 lines shown"), the moved figures in the line's second line
//  - 485 the payment schedule marks its changes in the table's look
//  - R1 vs v2 (his answer c): "R1" only where the quote's number carries the studio's revision mark; else v2 / v3 — the print, Version
//    History, the Revise dialog
//  - the client's pages: /confirm at a desk (the paper) and at 390 (the cards: "What changed", the R tags, the removed card)
//  - Words unset prints exactly as before (the first check)
// Run against `next start` on a scratch copy of the demo DB — never local.db. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3672 NODE_PATH=<repo>/node_modules node verify-uq-r5.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-r5')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3672'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
const sqlJson = (q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim(); return out ? JSON.parse(out) : [] }
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'uq-r5-'))
const writeJson = (name, v) => { const f = path.join(TMP, name); fs.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v)); return f }

/* the demo's records (fixed ids): OM-10007, Sent to Client — its confirmation link opens by its id */
const Q = 'f529ab6d-5c59-4cb9-abf3-4e79385d20fb'
const CARP = '384dfc17-4128-4d99-a26a-170b2ec20b7e'      // Kitchen carpentry — taken out in the second version (R1)
const COUNTER = '067faa87-c145-4d26-afad-0201f1454028'   // Kitchen countertop — 28 → 30 ft run in R1
const TILES = '9e3e1fce-640b-49e8-a0cf-b188df4da1a6'     // Bathroom tiles — (582 →) 586 sqft in R2
let TILES_WAS = 582
const VANITY = 'dfc16555-cd0f-4694-a85e-79732e08d5b8'    // Bathroom vanity — a new spec line in R2 (its description alone)
const HAUL = 'c3bbbb49-7c1a-4a12-a350-07e0ceae5397'      // Haulage — optional on every version (no change)
const PAINT = '93f69306-9013-4957-aba3-a8632491d51a'     // Painting — never touched
const N1 = 'probe-uq-r5-n1'                              // Feature wall panelling — new in R1
const PAY2 = 'cf22f9b2-1936-4d5e-af7a-d76c4b0d3c80', PAY3 = 'f7279e93-5052-4f41-a481-bead0297e9ba'   // the schedule: 30 → 35 and 30 → 25 in R2
const TPL = 'probe-uq-r5-template'
const NOTE1 = 'Kitchen carpentry replaced by a quartz countertop; feature wall added.', NOTE2 = 'Bathroom tiles re-measured on site.'
const SPEC = 'Includes: soft-close hinges (probe)'

/* every row this probe touches, whole — put back column by column (S44T's pattern) */
const BK = []
const backup = (table, where, key = 'id') => { const t = `uqr5_bk_${BK.length}`; sql(`drop table if exists ${t}; create table ${t} as select * from ${table} where ${where}`); BK.push({ t, table, where, key }) }
const restoreAll = () => {
  for (const { t, table, where, key } of BK.slice().reverse()) {
    const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('${table}')`)
    sql(`delete from ${table} where (${where}) and ${key} not in (select ${key} from ${t})`)
    sql(`update ${table} set (${cols}) = (select ${cols} from ${t} where ${t}.${key} = ${table}.${key}) where ${key} in (select ${key} from ${t}); insert or ignore into ${table} select * from ${t}; drop table ${t}`)
  }
}
const camel = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]))

let design = null
const items = () => design.blocks.find((x) => x.kind === 'items')
const putDesign = () => { const f = writeJson('design.json', design); sql(`update quote_templates set design_json = cast(readfile('${f}') as text), updated_at = strftime('%s','now') where id = '${TPL}'; update quote_template_versions set design_json = cast(readfile('${f}') as text) where template_id = '${TPL}'`) }
const look = (patch) => { const it = items(); for (const k of ['changeMark', 'changeInk', 'removedLines', 'removedInk', 'optionalInk', 'discountInk']) delete it[k]; Object.assign(it, patch); putDesign() }
const view = (v) => sql(`update quotes set client_view_json = ${v ? `'${JSON.stringify(v)}'` : 'null'} where id = '${Q}'`)

;(async () => {
  const b = await chromium.launch()
  const errors = []
  backup('quotes', `id = '${Q}'`)
  backup('quote_items', `quote_id = '${Q}'`)
  backup('quote_payments', `quote_id = '${Q}'`)
  backup('quote_versions', `quote_id = '${Q}'`)
  backup('quote_templates', `id = '${TPL}'`)
  backup('quote_template_versions', `template_id = '${TPL}'`)
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, 600) }
  const shot = (p, n, full = false) => p.screenshot({ path: path.join(dir, `${n}.png`), fullPage: full })
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  const text = async (l) => ((await l.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim()
  const preview = async (p) => { await go(p, `/quotes/${Q}/preview`); await p.waitForSelector('[data-page]', { timeout: 30000 }); await settle(p, 1500) }
  const style = (l, prop) => l.evaluate((el, pr) => getComputedStyle(el)[pr], prop)
  const row = (p, id) => p.locator(`tr[data-line-id="${id}"]`).first()
  const kit = sqlJson(`select value from settings where key = 'brand'`)[0]
  const colors = { ink: '#1A1A1A', accent: '#5500FF', red: '#C00000', ...(kit ? (JSON.parse(kit.value).kit?.colors ?? {}) : {}) }
  const rgb = (hex) => { const h = hex.replace('#', ''); return `rgb(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)})` }

  try {
    /* the probe's template: the default one's design (header, Items, Totals, Payments, T&Cs), published v1, the quote printing through it */
    sql(`insert or replace into quote_templates (id, name, kind, is_default, created_at, status, version, paper, design_json, defaults_json, updated_at, updated_by, published_at) select '${TPL}', 'Probe UAT R5', kind, 0, created_at, 'published', 1, paper, design_json, defaults_json, strftime('%s','now'), 'dane', strftime('%s','now') from quote_templates where is_default = 1 and deleted_at is null limit 1`)
    sql(`insert or replace into quote_template_versions (id, template_id, version, design_json, defaults_json, note, published_at, published_by) values ('probe-uq-r5-v1', '${TPL}', 1, '{}', '{}', 'probe', strftime('%s','now'), 'dane')`)
    design = JSON.parse(sql(`select design_json from quote_templates where id = '${TPL}'`))
    Object.assign(colors, design.brand?.colors ?? {})   // the template's own kit overrides, as the renderer merges them
    Object.assign(items(), { groupBy: 'none', numbering: 'group', descriptions: 'full', optionalSection: true })
    const tot = design.blocks.find((x) => x.kind === 'totals'); for (const l of tot.lines) if (l.key === 'additional') l.on = true
    putDesign()
    sql(`update quotes set template_id = '${TPL}', template_version = 1, client_view_json = null, discounts_json = '[{"id":"probe-d1","label":"Goodwill discount","mode":"amount","value":500}]' where id = '${Q}'`)

    /* the quote's three versions: R1 took out the carpentry, added the feature wall, made the countertop 30 ft run; R2 re-measured the tiles,
       gave the vanity a new spec line and moved the schedule. Haulage is optional throughout (never a change). */
    sql(`update quote_items set optional = 1 where id = '${HAUL}'`)
    const qRow = camel(sqlJson(`select * from quotes where id = '${Q}'`)[0])
    const v1Items = sqlJson(`select * from quote_items where quote_id = '${Q}'`).map(camel)
    const v1Pays = sqlJson(`select * from quote_payments where quote_id = '${Q}'`).map(camel)
    const counter = v1Items.find((i) => i.id === COUNTER)
    /* (the sales demo 2026-12-01, a deliberate change) the demo's bathroom tiles line is not 582 sqft now (R209): R2's move reads from the line's own first quantity */
    TILES_WAS = Number(v1Items.find((i) => i.id === TILES)?.qty)
    const n1 = { ...counter, id: N1, name: 'Feature wall panelling', description: 'Fluted panel feature wall, living room (probe)', qty: 1, unit: 'Lot', costMinor: 300000, markupMinor: 100000, position: 3, thumb: null, thumbCount: 0 }
    const v2Items = v1Items.filter((i) => i.id !== CARP).map((i) => (i.id === COUNTER ? { ...i, qty: 30 } : i)).concat([n1])
    const day = 86400
    const now = Math.floor(Date.now() / 1000)
    const snap1 = writeJson('s1.json', { quote: { ...qRow, version: 1 }, items: v1Items, payments: v1Pays })
    const snap2 = writeJson('s2.json', { quote: { ...qRow, version: 2 }, items: v2Items, payments: v1Pays })
    sql(`insert into quote_versions (id, quote_id, version, snapshot_json, note, created_by, created_at) values ('probe-uq-r5-s1', '${Q}', 1, cast(readfile('${snap1}') as text), '${NOTE1.replace(/'/g, "''")}', null, ${now - 9 * day}), ('probe-uq-r5-s2', '${Q}', 2, cast(readfile('${snap2}') as text), '${NOTE2}', null, ${now - 2 * day})`)
    const cols = sqlJson(`select name from pragma_table_info('quote_items')`).map((c) => c.name)
    const over = { id: `'${N1}'`, name: `'Feature wall panelling'`, description: `'Fluted panel feature wall, living room (probe)'`, qty: 1, unit: `'Lot'`, cost_minor: 300000, markup_minor: 100000, position: 3, thumb: 'null', thumb_count: 0 }
    sql(`insert into quote_items (${cols.join(',')}) select ${cols.map((c) => (c in over ? over[c] : c)).join(',')} from quote_items where id = '${COUNTER}'`)
    sql(`delete from quote_items where id = '${CARP}'; update quote_items set qty = 30 where id = '${COUNTER}'; update quote_items set qty = 586 where id = '${TILES}'`)
    sql(`update quote_items set description = coalesce(description, '') || char(10) || '${SPEC}' where id = '${VANITY}'`)
    sql(`update quote_payments set pct = 35 where id = '${PAY2}'; update quote_payments set pct = 25 where id = '${PAY3}'`)
    sql(`update quotes set version = 3, number = 'OM-10007R2' where id = '${Q}'`)

    const D = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const d = await page(D, 'desk')

    // ── Words, unset: as always ─────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Unset — Words, as always')
    await preview(d)
    ok(await d.locator('[data-rev-mark]').count() === 0 && await d.locator('[data-rev-key]').count() === 0, 'unset: no margin marks and no revisions key')
    ok(await row(d, TILES).locator('[class*="was"]').count() >= 1, 'unset: a changed figure prints with the old one struck beside it (since the last version)')
    ok(await row(d, CARP).count() === 0, 'unset: a line an earlier version took out is not on the print (since the last version)')
    view({ changesSince: 'all' }); await preview(d)
    const words = await text(d.locator('[data-page]').first().locator('xpath=..'))
    ok(/New in R1/i.test(words) && /Changed in R1/i.test(words) && /Changed in R2/i.test(words) && /Removed in R1/i.test(words), 'R1 vs v2: Words, every version, name them R1 / R2 — the number carries the studio\'s R mark')
    ok(/Changes by revision/.test(words), 'R1 vs v2: the key reads "Changes by revision"')
    await shot(d, 'r5-words-every-1440')
    sql(`update quotes set number = 'OM-10007' where id = '${Q}'`); await preview(d)
    const wordsV = await text(d.locator('[data-page]').first().locator('xpath=..'))
    ok(/New in v2/i.test(wordsV) && /Changed in v3/i.test(wordsV) && !/\bR1\b/i.test(wordsV), 'R1 vs v2: a number without the mark keeps v2 / v3')
    sql(`update quotes set number = 'OM-10007R2' where id = '${Q}'`); view(null)

    // ── 564 · Q-N7 Revision numbers ───────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Rows 564 · Q-N7 — Revision numbers')
    look({ changeMark: 'numbers' }); await preview(d)
    const markOf = async (id) => (await row(d, id).locator('[data-rev-mark]').first().getAttribute('data-rev-mark').catch(() => null))
    ok(await markOf(N1) === 'R1' && await markOf(COUNTER) === 'R1' && await markOf(TILES) === 'R2' && await markOf(VANITY) === 'R2', '564: each changed line carries its revision — R1 / R2 — every revision by default (the look\'s own default)')
    ok(await markOf(CARP) === 'R1' && await markOf(PAINT) === null, '564: the removed line carries R1; an untouched line carries nothing')
    const mk = row(d, TILES).locator('[data-rev-mark]').first(), firstTd = row(d, TILES).locator('td').first()
    const mb = await mk.boundingBox(), tb = await firstTd.boundingBox()
    ok(mb && tb && mb.x + mb.width <= tb.x + 1, '564: the mark sits in the margin at the far left of the line')
    ok(await d.locator('[data-page] .newMark, [data-page] [class*="newMark"]').count() === 0 && await d.locator('[data-page] [class*="was"]').count() === 0, '564: no tags and no old figures')
    ok((await style(firstTd, 'backgroundColor')) !== 'rgba(0, 0, 0, 0)' && (await style(row(d, PAINT).locator('td').first(), 'backgroundColor')) === 'rgba(0, 0, 0, 0)', 'Q-N7c: a marked line\'s # cell is shaded; an unmarked one is not')
    ok((await style(row(d, TILES).locator('td').last(), 'color')) === (await style(row(d, PAINT).locator('td').last(), 'color')), 'Q-N7b: no colour — a changed line prints in the rows\' own ink')
    const carp = row(d, CARP)
    ok((await style(carp.locator('td').nth(1), 'textDecorationLine')).includes('line-through') && (await style(carp.locator('td').nth(1), 'color')) === rgb(colors.ink), '617: a removed line is struck, in ink by default under Revision numbers')
    ok((await carp.locator('td').first().evaluate((td) => [...td.childNodes].filter((n) => !(n.nodeType === 1 && n.hasAttribute('data-rev-mark'))).map((n) => n.textContent).join('').trim())) === '', '563: the struck line takes no number')
    const keyRows = d.locator('[data-rev-key-row]')
    ok(await keyRows.count() === 2 && /R1/.test(await text(keyRows.nth(0))) && (await text(keyRows.nth(0))).includes(NOTE1) && (await text(keyRows.nth(1))).includes(NOTE2), 'Q-N7a: the key at the top lists R1 and R2 with their reasons')
    const keyBox = await d.locator('[data-rev-key]').first().boundingBox(), headBox = await d.locator('tr[data-head], tr[data-band]').first().boundingBox()
    ok(keyBox && headBox && keyBox.y < headBox.y, 'Q-N7a: the key sits above the table')
    ok(/\d/.test(await text(keyRows.nth(0).locator('span').nth(1))), 'Q-N7a: each revision with its day')
    /* 485: the schedule marks its changes the same way */
    const payMarks = await d.locator('[data-pay-change] [data-rev-mark]').evaluateAll((els) => els.map((e) => e.getAttribute('data-rev-mark')))
    ok(payMarks.length === 2 && payMarks.every((m) => m === 'R2'), `485: the schedule's two moved milestones carry R2 (${payMarks.join(', ')})`)
    ok(await d.locator('[data-pay-change] [class*="was"]').count() === 0, '485: and no old shares struck beside them')
    await shot(d, 'r564-numbers-print-1440')
    await d.locator('[data-rev-key]').first().screenshot({ path: path.join(dir, 'r564-key-1440.png') }).catch(() => {})
    /* since the last version only: R2's marks and its line in the key */
    view({ changesSince: 'last' }); await preview(d)
    ok(await markOf(TILES) === 'R2' && await markOf(N1) === null && await d.locator('[data-rev-key-row]').count() === 1, '564: "Since the last version" marks R2 only, and the key lists R2 only')
    view(null)
    /* R1 vs v2 */
    sql(`update quotes set number = 'OM-10007' where id = '${Q}'`); await preview(d)
    ok(await markOf(N1) === 'v2' && await markOf(TILES) === 'v3', 'R1 vs v2: a number without the studio\'s mark prints v2 / v3 in the margin')
    sql(`update quotes set number = 'OM-10007R2' where id = '${Q}'`)
    /* A4 and Letter */
    design.page.paper = 'Letter'; putDesign(); await preview(d)
    ok(await markOf(TILES) === 'R2' && await d.locator('[data-rev-key]').count() === 1, 'Letter paper prints the same marks and key')
    design.page.paper = 'A4'; putDesign()

    // ── 617 · removed lines, optional lines, discount lines ─────────────────────────────────────────────────────────────────────
    console.log('Row 617 — colours by kind of line')
    look({ changeMark: 'numbers', removedInk: 'red', optionalInk: 'accent', discountInk: 'red' }); await preview(d)
    ok((await style(row(d, CARP).locator('td').nth(1), 'color')) === rgb(colors.red), '617: removed lines struck in the kit\'s red when the template says so')
    const opt = d.locator('tr[data-optional-ink]').first()
    ok(await opt.count() === 1 && (await style(opt.locator('td').nth(1), 'color')) === rgb(colors.accent), '617: an optional line prints in the kit colour the template picks')
    const disc = d.locator('[data-disc]').first()
    ok(await disc.count() >= 1 && (await style(disc, 'color')) === rgb(colors.red) && /Goodwill/.test(await text(d.locator('[data-disc]').last())), '617: the discount lines (the goodwill discount) print in the kit colour the template picks')
    await shot(d, 'r617-kinds-1440')
    look({ changeMark: 'numbers', removedLines: 'off' }); await preview(d)
    ok(await d.locator('tr[data-removed]').count() === 0 && await markOf(TILES) === 'R2', '617: removed lines left off the print when the template says so — the rest keep their marks')

    // ── 526 One colour ────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Row 526 — One colour')
    look({ changeMark: 'ink' }); await preview(d)
    const tilesTotal = row(d, TILES).locator('td').last(), paintTotal = row(d, PAINT).locator('td').last()
    ok((await style(tilesTotal, 'color')) === rgb(colors.accent) && (await style(paintTotal, 'color')) !== rgb(colors.accent), '526: a changed amount prints in the one colour (Accent by default); an untouched one does not')
    const spec = row(d, VANITY).locator('[data-ink]')
    ok(await spec.count() === 1 && (await text(spec)).includes('soft-close hinges') && (await style(spec, 'color')) === rgb(colors.accent), '526: a new spec line prints in the colour — the line\'s other words don\'t')
    ok(await d.locator('[data-page] [class*="newMark"]').count() === 0 && await d.locator('[data-page] [class*="was"]').count() === 0 && await d.locator('[data-rev-mark]').count() === 0, '526: no tags, no struck figures, no marks')
    view({ changesSince: 'all' }); await preview(d)
    ok((await style(row(d, N1).locator('[data-ink]').first(), 'color')) === rgb(colors.accent), '526: every version — the line new in R1 prints its name in the colour')
    view(null)
    look({ changeMark: 'ink', changeInk: 'red' }); await preview(d)
    ok((await style(row(d, TILES).locator('td').last(), 'color')) === rgb(colors.red), '526: the colour is the kit\'s the template picks (Red here)')
    await shot(d, 'r526-one-colour-1440')

    // ── the client's pages ─────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('The client\'s pages')
    look({ changeMark: 'numbers' })
    await go(d, `/confirm/${Q}`); await settle(d, 1800)
    ok(await d.locator('[data-rev-mark]').count() >= 4 && await d.locator('[data-rev-key]').count() === 1, '/confirm at a desk: the paper carries the marks and the key')
    await shot(d, 'r5-confirm-1440')
    const P = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const ph = await page(P, 'phone')
    await go(ph, `/confirm/${Q}`); await settle(ph, 1800)
    const what = ph.locator('[data-testid="reading-revisions"]')
    ok(await what.count() === 1 && (await text(what)).includes(NOTE1) && /R2/.test(await text(what)), '/confirm at 390: the cards open with "What changed" — R1 and R2, their days and reasons')
    ok(await ph.locator('[data-testid="reading-card"][data-mark="R2"]').count() >= 2, '/confirm at 390: a changed line\'s card carries its R tag')
    const gone = ph.locator('[data-testid="reading-card"][data-removed]')
    ok(await gone.count() === 1 && /Removed/.test(await text(gone)), '/confirm at 390: the removed line stands struck, "Removed"')
    await shot(ph, 'r5-confirm-390', true)
    await go(ph, `/quotes/${Q}/preview`); await settle(ph, 1800)
    ok(await ph.locator('[data-testid="reading-revisions"]').count() === 1, 'the studio\'s Preview at 390 reads the same cards')

    // ── 570 the working table ─────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('Row 570 — the working table')
    await go(d, `/quotes/${Q}`); await settle(d, 1500)
    await d.locator('[data-testid="revision-filter"]').first().scrollIntoViewIfNeeded().catch(() => {})
    ok(await d.locator('[role="columnheader"][data-rev-col]').count() === 1, '570: one Revision column on a revision')
    const chipsOf = async (id) => d.locator(`[role="row"][data-item-id="${id}"] [data-rev-col] [data-rev-chip]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-rev-chip')))
    ok((await chipsOf(TILES)).join() === 'R2' && (await chipsOf(COUNTER)).join() === 'R1' && (await chipsOf(N1)).join() === 'R1' && (await chipsOf(PAINT)).length === 0, '570: each line\'s tags in the column — every revision, not only the last')
    ok(await d.locator(`[role="row"][data-item-id="${TILES}"] [class*="colItem"] [data-rev-chip]`).count() === 0, '570: the tags left the name cell')
    const chips = d.locator('[data-testid="revision-chips"] [role="radio"]')
    const labels = await chips.evaluateAll((els) => els.map((e) => e.textContent.trim()))
    ok(labels.join(' | ') === 'All | R1 · 2 | R2 · 2', `570: the chips read All · R1 · R2 with their lines (${labels.join(' | ')})`)
    const toItems = (p) => p.evaluate(() => { document.querySelector('[data-testid="revision-filter"]')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -150) })
    await toItems(d); await settle(d, 400); await shot(d, 'r570-column-1440')
    await chips.nth(2).click(); await settle(d, 600)
    const shownIds = await d.locator('[role="row"][data-item-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-item-id')))
    ok(shownIds.includes(TILES) && shownIds.includes(VANITY) && !shownIds.includes(PAINT) && !shownIds.includes(COUNTER), '570: R2 shows only R2\'s lines, under their section')
    ok(/2 of 4 lines shown/.test(await text(d.locator('[data-testid="rev-shown-of"]').first())), '570: the section says "2 of 4 lines shown" and keeps its full sum')
    ok(new RegExp(`Qty ${TILES_WAS} → 586 sqft`).test(await text(d.locator(`[role="row"][data-item-id="${TILES}"] [data-testid="rev-moves"]`))), '570: the line\'s second line says what moved in R2')
    ok(/Showing the 2 lines R2 changed/.test(await text(d.locator('[data-testid="revision-showing"]'))), '570: "Showing the 2 lines R2 changed · Show all"')
    await toItems(d); await settle(d, 400); await shot(d, 'r570-filter-r2-1440')
    await chips.nth(1).click(); await settle(d, 500)
    ok(/took out “Kitchen carpentry/.test(await text(d.locator('[data-testid="revision-showing"]'))), '570: R1 names the line it took out')
    await d.locator('[data-testid="revision-show-all"]').click(); await settle(d, 500)
    ok((await d.locator('[role="row"][data-item-id]').count()) > shownIds.length, '570: Show all brings every line back')
    /* Version History and Revise, in the quote's names */
    await d.keyboard.press('Escape'); await d.locator('header button[aria-label="More options"], button[aria-label="More options"]').first().click().catch(() => {})
    await settle(d, 300)
    const hist = d.getByRole('menuitem', { name: /Version history/i }).first()
    if (await hist.count()) { await hist.click(); await settle(d, 700) }
    const titles = await d.locator('[data-testid="version-title"]').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()))
    ok(titles.length === 3 && /^R2/.test(titles[0]) && titles[1] === 'R1' && titles[2] === 'Original', `R1 vs v2: Version History names R2 · R1 · Original (${titles.join(' | ')})`)
    ok(/Prints beside R2/.test(await text(d.locator('[data-testid="version-request"]').first())), 'Q-N7: under Revision numbers a kept version\'s words say where they print')
    await shot(d, 'r5-version-history-1440')
    await d.keyboard.press('Escape'); await settle(d, 400)

    /* the phone's cards */
    await go(ph, `/quotes/${Q}?edit=items`); await settle(ph, 1800)
    ok(await ph.locator('[data-testid="revision-filter"]').count() === 1 && await ph.locator('[data-rev-chip]').count() >= 4, '570 at 390: the chips over the cards and each card\'s tags')
    await shot(ph, 'r570-cards-390')

    // ── the template's choice and its thumb ───────────────────────────────────────────────────────────────────────────────────────
    console.log('The template: Items › More options › Changes, and the thumb')
    await go(d, '/company/templates'); await settle(d, 1500)
    ok(await d.locator('[data-rev-mark]').count() >= 1, 'thumbs follow: a template that marks with revision numbers shows its margin marks on its thumb')
    look({})
    await go(d, '/company/templates'); await settle(d, 1500)
    ok(await d.locator('[data-rev-mark]').count() === 0, 'thumbs follow: Words leaves every thumb as it was')

    /* the template editor: Items table › More options › Changes, and the sample showing the look */
    console.log('The template editor')
    await go(d, `/templates/${TPL}`); await settle(d, 2200)
    await d.locator('[aria-label="On the page"]').getByText('Items table', { exact: true }).first().click(); await settle(d, 600)
    await d.locator('button[aria-expanded]').filter({ hasText: 'More options' }).first().click(); await settle(d, 500)   // the inspector's group, not the bar's ⋮
    const lookBox = d.getByRole('combobox', { name: /Mark changes as/ }).first()
    await lookBox.scrollIntoViewIfNeeded().catch(() => {})
    ok(/Words/.test(await text(lookBox)) && await d.getByText(/A new line says “New”/).count() === 1, 'More options › Changes: "Mark changes as" reads Words by default, and the line under it says what it prints')
    ok(await d.locator('[data-page] [data-rev-mark]').count() === 0, 'Words: the sample prints as it always did')
    await lookBox.click(); await settle(d, 400)
    await d.getByRole('option', { name: 'Revision numbers' }).first().click(); await settle(d, 1500)
    ok(await d.locator('[data-page] [data-rev-mark]').count() >= 2 && await d.locator('[data-page] [data-rev-key]').count() === 1, 'Revision numbers: the sample shows the margin marks and the key at the top')
    ok(await d.getByText(/marked with its revision in the margin/).count() === 1, 'the line under the choice says what the look prints')
    await lookBox.scrollIntoViewIfNeeded().catch(() => {}); await shot(d, 'r5-template-editor-1440')

    ok(errors.length === 0, `no page errors${errors.length ? ` (${errors.slice(0, 3).join(' · ')})` : ''}`)
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', e && e.message ? e.message.split('\n')[0] : e)
  } finally {
    await b.close().catch(() => {})
    restoreAll()
    fs.rmSync(TMP, { recursive: true, force: true })
    console.log(`\n${pass} ok · ${fail} fail`)
    process.exit(fail ? 1 : 0)
  }
})()
