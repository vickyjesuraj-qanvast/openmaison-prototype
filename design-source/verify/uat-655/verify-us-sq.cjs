// The simplify pass 2026-11-02 · SQ — "Quotes: open where the work is" (Urban Home's Q-0 and row 609; his pick Q1 on the simplify proposal:
// "i agree with your recommendations"), REG-4560…4564. One block per rule of the brief, each asserting the rule at the widths it names:
//  1  a quote with lines and no saved layout opens with General info and Home & areas folded, Items open below, the rest as today; a saved
//     layout opens as saved; a quote with no lines opens as today (General info open); a variation order the same.
//  2  General info's folded head says what it holds on one line — client (& second client) · site · Prepared by · Valid until · Prints with —
//     empty parts skipped, cut with an ellipsis, said in full by the house Tooltip while cut; shown only while folded; Home & areas keeps its own.
//  3  on arrival the strip marks Items with the two folded lines above it, no scroll; the spy never marks General info for its folded line,
//     and keeps its tab press and the page's-end rule; `?section=` lands as a tab press does (REG-4566, found on the way: payment stopped short).
//  4  a press on a folded line, or on its tab, opens it as today; the choice is saved per quote; Add room / Add a measure on a folded Home &
//     areas open it first (REG-4565).
//  5  ≤1024 unchanged: the Quote screen, the section list and the section screens look the same whatever the folds (pixel compare).
//  6  the ghost follows: the loader and the reveal draw the folded shape for a quote with lines, General info's card for one that opens on it —
//     the loader told by the quote's route layout (what the server knows now, REG-817) and the address's `?section=general`.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes (OM-10008's and OM-10006's saved layout, OM-10008's
// second client and site address, a blank quote it adds) it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-us-sq.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'simplify', 'sq')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3911'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const until = async (q, test, ms = 8000) => { const t = Date.now(); let v = one(q); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/* the demo's records, read by number: OM-10008 (Vivien Lee — lines, two grades, no saved layout), OM-10006 (lines, no layout), OM-10001
   (Olivia Martinez — a layout saved with General info open), a variation order with lines */
const qid = (n, kind = 'quote') => one(`select id from quotes where number = '${n}' and kind = '${kind}' and deleted_at is null order by created_at limit 1`)
const Q8 = qid('OM-10008'), Q6 = qid('OM-10006'), Q1 = qid('OM-10001')
const VO = one(`select q.id from quotes q where q.kind = 'variation' and q.deleted_at is null and q.sections is null and exists (select 1 from quote_items i where i.quote_id = q.id and i.kind = 'item') order by q.created_at limit 1`)
const BLANK = 'us-sq-blank'
const tabSel = '[role="tablist"][aria-label="Quote sections"] [role="tab"][aria-selected="true"]'
const toggleOf = (p, k) => p.locator(`#section-${k} button[aria-controls="section-${k}-body"]`).first()
const expanded = async (p, k) => (await toggleOf(p, k).getAttribute('aria-expanded')) === 'true'
const marked = async (p) => (await p.locator(tabSel).innerText()).trim()
const top = (p, k) => p.locator(`#section-${k}`).evaluate((el) => el.getBoundingClientRect().top)
const layoutOf = (id) => { const j = one(`select coalesce(sections, '') from quotes where id = '${id}'`); try { return j ? JSON.parse(j) : null } catch { return 'bad' } }
const folded = (list, k) => list?.find?.((s) => s.key === k)?.collapsed

;(async () => {
  if (!Q8 || !Q6 || !Q1) { console.error('OM-10008, OM-10006 and OM-10001 are needed'); process.exit(2) }
  const KEEP = {
    s8: one(`select coalesce(sections, '~') from quotes where id = '${Q8}'`), s6: one(`select coalesce(sections, '~') from quotes where id = '${Q6}'`), s1: one(`select coalesce(sections, '~') from quotes where id = '${Q1}'`),
    sVo: VO ? one(`select coalesce(sections, '~') from quotes where id = '${VO}'`) : '~',
    c2: one(`select coalesce(client2_name, '~') from quotes where id = '${Q8}'`), site: one(`select coalesce(site_address, '~') from quotes where id = '${Q8}'`),
    stages: sql(`select count(*) from stage_logs`), leads: sql(`select group_concat(stage) from (select stage from leads order by id)`),
  }
  const restoreLayout = (id, v) => sql(`update quotes set sections = ${v === '~' ? 'null' : `'${v.replace(/'/g, "''")}'`} where id = '${id}'`)
  /* a quote with no lines: a copy of OM-10001's row with its own id and number, no items, no saved layout, no client tokens */
  const cols = sql(`select name from pragma_table_info('quotes')`).split('\n').filter(Boolean)
  const pick = cols.map((c) => (c === 'id' ? `'${BLANK}'` : c === 'number' ? `'OM-SQ-BLANK'` : c === 'title' ? `'Probe — a quote with no lines'` : ['sections', 'confirm_token', 'view_token', 'deleted_at', 'archived_at'].includes(c) ? 'null' : c))
  sql(`delete from quotes where id = '${BLANK}'`)
  sql(`insert into quotes (${cols.join(', ')}) select ${pick.join(', ')} from quotes where id = '${Q1}'`)
  const browser = await chromium.launch()
  const errors = []
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
  const desk = await ctx.newPage(); desk.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  const open = async (p, id, q = '') => { await p.goto(`${BASE}/quotes/${id}${q}`, { waitUntil: 'networkidle' }); await settle(p, 1200) }
  try {
    /* ── rule 1 ── */
    await step('1 · a quote with lines and no saved layout opens on Items, General info and Home & areas folded', async () => {
      ok(layoutOf(Q8) === null, 'OM-10008 has no saved layout (the demo base)', JSON.stringify(layoutOf(Q8)))
      await open(desk, Q8)
      ok(!(await expanded(desk, 'general')) && !(await expanded(desk, 'areas')) && await expanded(desk, 'items'), 'General info and Home & areas folded, Items open')
      const rest = await Promise.all(['payment', 'files', 'terms', 'notes', 'signature', 'activity'].map((k) => expanded(desk, k)))
      ok(rest.every((x) => x === false), 'every other section as today (folded)', rest.join(' '))
      ok(await desk.getByRole('textbox', { name: 'Title' }).count() === 0, 'General info’s form is not on the page while folded')
      ok(layoutOf(Q8) === null, 'opening it writes nothing — the layout stays the member’s to save')
      await shot(desk, 'sq-1440-arrival')
    })
    await step('1 · a saved layout opens as saved (OM-10001: General info open)', async () => {
      ok(Array.isArray(layoutOf(Q1)) && folded(layoutOf(Q1), 'general') === false, 'OM-10001 carries a saved layout with General info open')
      await open(desk, Q1)
      ok(await expanded(desk, 'general') && await expanded(desk, 'items'), 'General info and Items open, as saved')
      ok(/^General info$/.test(await marked(desk)), 'the strip marks General info', await marked(desk))
      ok(await desk.locator('[data-testid="section-general-note"]').count() === 0, 'no folded line on an open General info')
      await shot(desk, 'sq-1440-saved-layout')
    })
    await step('1 · a quote with no lines opens exactly as today: General info open', async () => {
      await open(desk, BLANK)
      ok(/Items · 0/.test(await desk.locator('[role="tab"]').nth(2).innerText()), 'the Items tab counts 0')
      ok(await expanded(desk, 'general') && await expanded(desk, 'items'), 'General info and Items open')
      const rooms = Number(one(`select count(*) from lead_rooms where lead_id = (select lead_id from quotes where id = '${BLANK}')`))
      ok((await expanded(desk, 'areas')) === rooms > 0, `Home & areas by today’s rule — ${rooms ? 'open: the home has rooms' : 'folded: no rooms'}`)
      ok(/^General info$/.test(await marked(desk)) && await desk.getByRole('textbox', { name: 'Title' }).isVisible(), 'the strip marks General info and its form shows')
      await shot(desk, 'sq-1440-no-lines')
    })
    await step('1 · a variation order: the same rule', async () => {
      if (!VO) { ok(false, 'a variation order with lines and no layout is needed'); return }
      await open(desk, VO)
      ok(!(await expanded(desk, 'general')) && !(await expanded(desk, 'areas')) && await expanded(desk, 'items'), 'General info and Home & areas folded, Items open')
      ok(/^Items · \d+$/.test(await marked(desk)), 'the strip marks Items', await marked(desk))
      await shot(desk, 'sq-1440-variation-order')
    })

    /* ── rule 2 ── */
    await step('2 · General info’s folded line says what it holds', async () => {
      const r = sql(`select l.name, coalesce(q.client2_name, ''), coalesce(q.site_address, ''), coalesce(m.name, ''), q.valid_until, coalesce(t.name, '') from quotes q join leads l on l.id = q.lead_id left join members m on m.id = q.prepared_by left join quote_templates t on t.id = q.template_id where q.id = '${Q8}'`).split('|')
      const d = new Date(Number(r[4]) * 1000)
      const want = [[r[0], r[1]].filter(Boolean).join(' & '), r[2], r[3] && `Prepared by ${r[3]}`, r[4] && `Valid until ${d.getDate()} ${MON[d.getMonth()]}${d.getFullYear() === Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Singapore', year: 'numeric' }).format(new Date())) ? '' : ' ' + d.getFullYear()}`   /* (r19 2026-12-03, a deliberate change — REG-8093: this year's date drops its year) */, `Prints with ${r[5] || 'the studio default'}`].filter(Boolean).join(' · ')
      await open(desk, Q8)
      const note = desk.locator('[data-testid="section-general-note"]')
      ok((await note.innerText()).trim() === want, 'the line, from the records', `${await note.innerText()} ≠ ${want}`)
      const st = await note.evaluate((el) => { const s = getComputedStyle(el); return { ws: s.whiteSpace, to: s.textOverflow, of: s.overflow, h: el.getBoundingClientRect().height } })
      ok(st.ws === 'nowrap' && st.to === 'ellipsis' && st.of === 'hidden' && st.h <= 24, 'one line, cut with an ellipsis when long', JSON.stringify(st))
      ok(await desk.locator('#section-general').locator('[data-testid="section-general-note"]').count() === 1 && (await top(desk, 'general')) < 260 /* (the sales demo 2026-12-01, a deliberate change) the page's top carries a line more now (the head, the strip, the page's gutter reach 200 on the demo's quotes) */, 'it sits in General info’s head')
      const areasNote = desk.locator('[data-testid="section-areas-note"]')
      const rooms = Number(one(`select count(*) from lead_rooms where lead_id = (select lead_id from quotes where id = '${Q8}')`))
      ok(rooms ? /rooms? ·/.test(await areasNote.innerText()) : (await areasNote.count()) === 0, 'Home & areas keeps its own note')
      /* not cut at 1440: hovering says nothing */
      await note.hover(); await desk.waitForTimeout(1100)
      ok(await desk.getByRole('tooltip').count() === 0, 'not cut: no tooltip')
      /* empty parts skipped, the second client joined as the print joins it */
      sql(`update quotes set client2_name = 'Marcus Lee', site_address = '' where id = '${Q8}'`)
      await open(desk, Q8)
      const t2 = (await note.innerText()).trim()
      ok(t2.startsWith(`${r[0]} & Marcus Lee · Prepared by `) && !t2.includes(r[2]), 'a second client joins with “&”, an empty site is skipped', t2)
      /* cut — a long site address at a narrower desk: the house Tooltip says it in full */
      const LONG = 'Blk 132A Tengah Garden Walk, #08-214, Singapore 681132, the corner unit by the lift lobby'
      sql(`update quotes set client2_name = ${KEEP.c2 === '~' ? 'null' : `'${KEEP.c2}'`}, site_address = '${LONG}' where id = '${Q8}'`)
      const wantLong = want.replace(r[2], LONG)
      const narrow = await browser.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' })
      const np = await narrow.newPage(); np.on('pageerror', (e) => errors.push(`1100: ${e.message}`))
      await open(np, Q8)
      const nn = np.locator('[data-testid="section-general-note"]')
      const cut = await nn.evaluate((el) => el.scrollWidth > el.clientWidth + 1)
      ok(cut, 'at 1100 the line is cut')
      await np.mouse.move(5, 5); await nn.hover(); await np.waitForTimeout(1200)
      const tip = np.getByRole('tooltip')
      ok(await tip.count() === 1 && (await tip.innerText()).trim() === wantLong, 'cut: the house Tooltip says the whole line', await tip.count() ? await tip.innerText() : 'none')
      await shot(np, 'sq-1100-line-cut-tooltip')
      await narrow.close()
      sql(`update quotes set site_address = ${KEEP.site === '~' ? 'null' : `'${KEEP.site.replace(/'/g, "''")}'`} where id = '${Q8}'`)
    })

    /* ── rule 3 ── */
    await step('3 · on arrival the strip marks Items, the two folded lines above it, no scroll', async () => {
      await open(desk, Q8)
      ok(/^Items · \d+$/.test(await marked(desk)), 'the strip marks Items', await marked(desk))
      ok(await desk.evaluate(() => window.scrollY) === 0, 'the page did not scroll')
      const [g, a, i] = [await top(desk, 'general'), await top(desk, 'areas'), await top(desk, 'items')]
      ok(g < a && a < i && i < 400, 'General info’s line, Home & areas’ line, then Items — in the first screen', `${g} ${a} ${i}`)
      ok(await desk.locator('#section-items [role="columnheader"], #section-items [data-col]').first().isVisible().catch(() => false) || await desk.getByText('ITEM', { exact: true }).first().isVisible(), 'the Items table is in view')
    })
    await step('3 · the spy passes over the folded lines, and keeps everything else', async () => {
      await open(desk, Q8)
      const a0 = await top(desk, 'areas')
      await desk.evaluate((y) => window.scrollTo(0, y), Math.round(a0 - 130)); await desk.waitForTimeout(400)   // Home & areas' line under the strip, Items' top below the line
      ok(/^Items · \d+$/.test(await marked(desk)), 'a folded line under the strip is never the marked tab', await marked(desk))
      await desk.evaluate(() => window.scrollTo(0, 1600)); await desk.waitForTimeout(400)
      ok(/^Items · \d+$/.test(await marked(desk)), 'inside Items: Items', await marked(desk))
      await desk.evaluate(() => window.scrollTo(0, 0)); await desk.waitForTimeout(400)
      ok(/^Items · \d+$/.test(await marked(desk)), 'back at the top: Items again', await marked(desk))
      await desk.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await desk.waitForTimeout(500)
      ok(!/^General info$/.test(await marked(desk)), 'the page’s end: the section showing most, never General info', await marked(desk))
      /* a tab press: Payment schedule opens, is marked, and stays marked through its smooth scroll */
      await desk.evaluate(() => window.scrollTo(0, 0)); await desk.waitForTimeout(300)
      await desk.getByRole('tab', { name: 'Payment schedule' }).click(); await desk.waitForTimeout(250)
      ok(/^Payment schedule$/.test(await marked(desk)), 'a tab press marks its section at once (pinned while it scrolls)', await marked(desk))
      await desk.waitForTimeout(1600)
      ok(await expanded(desk, 'payment') && /^Payment schedule$/.test(await marked(desk)), 'the pressed section opened and stays marked', await marked(desk))
      restoreLayout(Q8, '~')
    })
    await step('3 · ?section= lands as a tab press does: opened, its head under the strip, marked (REG-4566, found on the way)', async () => {
      const under = async (k) => Math.abs((await top(desk, k)) - (76 + 48 + 24)) <= 6   // the header 76 + the strip 48 + the page's 24
      await open(desk, Q8, '?section=general')
      ok(await expanded(desk, 'general') && await under('general') && /^General info$/.test(await marked(desk)), '?section=general: General info open, at the top, marked')
      ok(layoutOf(Q8) === null, 'the link’s open is not saved as the member’s layout')
      /* ?section=payment (the bell's, the payment ask bar's): before this fix a bare scrollIntoView put the schedule's head under the sticky header,
         and a scroll cut short left the strip on Items — now the tab press's scroll, pinned, asked again once the page has settled */
      for (const run of [1, 2]) {
        await open(desk, Q8, '?section=payment'); await desk.waitForTimeout(1800)   // past the pin: the spy's own word
        const pt = await top(desk, 'payment')
        ok(await expanded(desk, 'payment') && await under('payment') && /^Payment schedule$/.test(await marked(desk)), `?section=payment (run ${run}): the schedule opens with its head under the strip, and the strip marks it`, `${pt} · ${await marked(desk)}`)
        restoreLayout(Q8, '~')
      }
      await shot(desk, 'sq-1440-section-payment')
      /* a folded section named by the link opens, as its tab would (and is saved, as a tab press is) */
      await open(desk, Q8, '?section=terms'); await desk.waitForTimeout(1800)
      ok(await expanded(desk, 'terms') && /^Terms and conditions$/.test(await marked(desk)), '?section=terms: a folded section opens and is marked', await marked(desk))
      ok(folded(layoutOf(Q8), 'terms') === false, 'opened as a tab press does — saved for this quote')
      restoreLayout(Q8, '~')
    })
    await step('4 · Add room and Add a measure on a folded Home & areas open it first (REG-4565)', async () => {
      const LEAD8 = one(`select lead_id from quotes where id = '${Q8}'`)
      if (one(`select count(*) from lead_rooms where lead_id = '${LEAD8}'`) === '0') { ok(true, 'the home has no rooms: the head carries no buttons (nothing to check)'); return }
      /* what Add room writes, kept to put back: the rooms, the lead's area columns, its Activity line */
      sql(`drop table if exists us_sq_rooms; create table us_sq_rooms as select * from lead_rooms where lead_id = '${LEAD8}'`)
      const leadKeep = sql(`select quote(area_rooms) || ',' || quote(area_sqft) || ',' || quote(area_measures) || ',' || quote(updated_at) from leads where id = '${LEAD8}'`).split(',')
      const evMax = one(`select coalesce(max(rowid), 0) from lead_events`)
      try {
        await open(desk, Q8)
        ok(!(await expanded(desk, 'areas')), 'Home & areas arrives folded')
        const rooms0 = Number(one(`select count(*) from lead_rooms where lead_id = '${LEAD8}'`))
        /* (Dane's Measurements round 2026-11-06, a deliberate change — items 28 · 30: the head's Add room and Add a measure are rows of one Add ▾,
           `areas-create`; its press on a folded section opens the section first, then New room adds the room) */
        await desk.getByTestId('areas-create').click(); await desk.waitForTimeout(500)
        ok(await expanded(desk, 'areas'), 'Add ▾ opened the section first (Dane\'s Measurements round 2026-11-06, a deliberate change)')
        await desk.getByTestId('areas-add-room').click()
        await until(`select count(*) from lead_rooms where lead_id = '${LEAD8}'`, (v) => Number(v) === rooms0 + 1); await desk.waitForTimeout(900)
        ok(Number(one(`select count(*) from lead_rooms where lead_id = '${LEAD8}'`)) === rooms0 + 1, '…then its New room added the room (Dane\'s Measurements round 2026-11-06, a deliberate change)')
        const caret = await desk.evaluate(() => { const a = document.activeElement; if (!(a instanceof HTMLInputElement) || a.dataset.col !== 'name' || !a.closest('[data-areas]')) return null; const r = a.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: innerHeight } })
        ok(!!caret && caret.top >= 0 && caret.bottom <= caret.h, 'the new room’s name holds the caret, in sight', JSON.stringify(caret))
        ok(folded(JSON.parse(await until(`select coalesce(sections, '') from quotes where id = '${Q8}'`, (v) => v.includes('"areas","collapsed":false')) || '[]'), 'areas') === false, 'the open is saved for this quote, as a press on its line')
        await shot(desk, 'sq-1440-add-room-opens')
        /* put the room back, then the measure on a folded section again */
        sql(`delete from lead_rooms where lead_id = '${LEAD8}' and id not in (select id from us_sq_rooms); update lead_rooms set position = (select position from us_sq_rooms b where b.id = lead_rooms.id) where lead_id = '${LEAD8}'`)
        restoreLayout(Q8, '~')
        await open(desk, Q8)
        /* (Dane's Measurements round 2026-11-06, a deliberate change — items 30 · 56: the measure is Add ▾'s "Add exclusion", its dialog "Add exclusion") */
        await desk.getByTestId('areas-create').click(); await desk.waitForTimeout(500)
        await desk.getByTestId('areas-add-measure').click(); await desk.waitForTimeout(700)
        ok(await expanded(desk, 'areas') && await desk.getByRole('dialog', { name: 'Add exclusion' }).isVisible(), 'Add ▾ › Add exclusion opened the section, then its dialog (before, it opened nothing on a folded section) (Dane\'s Measurements round 2026-11-06, a deliberate change)')
        await desk.keyboard.press('Escape'); await desk.waitForTimeout(400)
      } finally {
        sql(`delete from lead_rooms where lead_id = '${LEAD8}' and id not in (select id from us_sq_rooms); update lead_rooms set position = (select position from us_sq_rooms b where b.id = lead_rooms.id) where lead_id = '${LEAD8}'; drop table us_sq_rooms`)
        sql(`update leads set area_rooms = ${leadKeep[0]}, area_sqft = ${leadKeep[1]}, area_measures = ${leadKeep[2]}, updated_at = ${leadKeep[3]} where id = '${LEAD8}'`)
        sql(`delete from lead_events where rowid > ${evMax} and lead_id = '${LEAD8}'`)
        restoreLayout(Q8, '~')
      }
    })

    /* ── rule 4 ── */
    await step('4 · a press on the folded line opens General info as today, saved per quote', async () => {
      await open(desk, Q8)
      const note = desk.locator('[data-testid="section-general-note"]')
      ok(await note.evaluate((el) => getComputedStyle(el).cursor) === 'pointer', 'the line wears the hand')
      await note.click({ position: { x: 400, y: 8 } }); await desk.waitForTimeout(700)
      ok(await expanded(desk, 'general') && await desk.getByRole('textbox', { name: 'Title' }).isVisible(), 'the line’s press opens General info, its form as today')
      ok(await note.count() === 0, 'open, the form says it: the line is gone')
      ok(/^General info$/.test(await marked(desk)), 'the strip follows to General info (no scroll needed)', await marked(desk))
      const saved = await until(`select coalesce(sections, '') from quotes where id = '${Q8}'`, (v) => v.includes('"general","collapsed":false'))
      ok(folded(JSON.parse(saved || '[]'), 'general') === false && folded(JSON.parse(saved || '[]'), 'areas') === true && folded(JSON.parse(saved || '[]'), 'items') === false, 'saved for this quote: General info open, Home & areas folded, Items open', saved)
      await open(desk, Q8)
      ok(await expanded(desk, 'general') && /^General info$/.test(await marked(desk)), 'a reload opens it as saved')
      await shot(desk, 'sq-1440-general-opened')
      await toggleOf(desk, 'general').click(); await desk.waitForTimeout(600)
      ok(!(await expanded(desk, 'general')) && await desk.locator('[data-testid="section-general-note"]').count() === 1, 'folded again by its title: the line is back')
      ok(folded(JSON.parse(await until(`select coalesce(sections, '') from quotes where id = '${Q8}'`, (v) => v.includes('"general","collapsed":true')) || '[]'), 'general') === true, 'and saved folded')
      restoreLayout(Q8, '~')
    })
    await step('4 · its tab opens it too; the keyboard as before; Home & areas’ line opens it', async () => {
      await open(desk, Q6)
      ok(!(await expanded(desk, 'general')), 'OM-10006 opens with General info folded')
      await desk.getByRole('tab', { name: 'General info' }).click(); await desk.waitForTimeout(1700)
      ok(await expanded(desk, 'general') && /^General info$/.test(await marked(desk)), 'its tab opens and marks it')
      ok(folded(JSON.parse(await until(`select coalesce(sections, '') from quotes where id = '${Q6}'`, (v) => v.includes('"general","collapsed":false')) || '[]'), 'general') === false, 'saved for OM-10006')
      restoreLayout(Q6, KEEP.s6)
      await open(desk, Q8)
      await toggleOf(desk, 'general').focus(); await desk.keyboard.press('Enter'); await desk.waitForTimeout(600)
      ok(await expanded(desk, 'general'), 'Enter on the title opens it, as before')
      restoreLayout(Q8, '~')
      await open(desk, Q8)
      const an = desk.locator('[data-testid="section-areas-note"]')
      if (await an.count()) {
        await an.click({ position: { x: 20, y: 8 } }); await desk.waitForTimeout(600)
        ok(await expanded(desk, 'areas'), 'a press on Home & areas’ folded line opens it')
      } else {
        await toggleOf(desk, 'areas').click(); await desk.waitForTimeout(600)
        ok(await expanded(desk, 'areas'), 'Home & areas (no rooms, no line) opens by its title')
      }
      restoreLayout(Q8, '~')
    })

    /* ── rule 5 ── */
    await step('5 · ≤1024 unchanged: the folds never change the Quote screen, the section list or a section screen', async () => {
      const OPEN = JSON.stringify([['general', false], ['areas', false], ['items', false], ['payment', true], ['files', true], ['terms', true], ['notes', true], ['signature', true], ['activity', true]].map(([key, collapsed]) => ({ key, collapsed })))
      const diff = async (a, b) => desk.evaluate(async ({ a, b }) => {
        const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = `data:image/png;base64,${src}` })
        const [ia, ib] = await Promise.all([load(a), load(b)])
        if (ia.width !== ib.width || ia.height !== ib.height) return 1
        const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height; const x = c.getContext('2d')
        x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data
        x.clearRect(0, 0, c.width, c.height); x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data
        let n = 0; for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 24) n++
        return n / (da.length / 4)
      }, { a, b })
      for (const [w, h, tag] of [[390, 844, '390'], [1024, 768, '1024t']]) {
        const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
        const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${e.message}`))
        const snap = async (q) => { await open(p, Q8, q); await p.mouse.move(0, 0).catch(() => {}); return (await p.screenshot()).toString('base64') }
        for (const q of tag === '390' ? ['', '?edit=1', '?edit=general', '?edit=areas', '?edit=items'] : ['', '?edit=1', '?edit=general']) {
          restoreLayout(Q8, '~'); const folds = await snap(q)
          if (q === '?edit=general') await shot(p, `sq-${tag}-general-screen`)
          if (q === '?edit=1') await shot(p, `sq-${tag}-section-list`)
          if (q === '') await shot(p, `sq-${tag}-quote-screen`)
          restoreLayout(Q8, OPEN); const opened = await snap(q)
          const d = await diff(folds, opened)
          ok(d <= 0.002, `${tag} ${q || '(the Quote screen)'}: the same with General info folded or open`, `${(d * 100).toFixed(2)}% differs`)
        }
        restoreLayout(Q8, '~')
        await open(p, Q8, '?edit=general')
        ok(await p.getByTestId('section-screen').locator('h1').innerText() === 'General info' && await p.getByRole('textbox', { name: 'Title' }).isVisible(), `${tag}: General info’s screen shows its form while the flags say folded`)
        ok(await p.locator('[data-testid="section-general-note"]').count() === 0, `${tag}: no folded line on the move`)
        ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${tag}: no sideways scroll`)
        await c.close()
      }
      restoreLayout(Q8, '~')
    })

    /* ── rule 6 ── */
    await step('6 · the ghost follows: the loader and the reveal draw the shape the quote opens in', async () => {
      const loader = async (id, q = '') => {
        const c = await browser.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await c.newPage(); const url = `${BASE}/quotes/${id}${q}`
        await p.route((u) => u.href === url, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
        await p.goto(url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(600)
        const r = { folded: await p.locator('[aria-label="Loading quote"] [data-testid="ghost-general-folded"]').count(), sheet: await p.locator('[aria-label="Loading quote"]').count() }
        if (id === Q8 && !q) await p.screenshot({ path: path.join(dir, 'sq-1440-loader-om10008.png') }).catch(() => {})
        await c.close(); return r
      }
      const reveal = async (id) => {
        const c = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
        await c.addInitScript(() => { const o = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : o(t)) })
        const p = await c.newPage(); await p.goto(`${BASE}/quotes/${id}`, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(1200)
        const r = { folded: await p.locator('[data-testid="ghost-general-folded"]').count(), sheet: await p.locator('[aria-label="Loading quote"]').count() }
        if (id === Q8) await p.screenshot({ path: path.join(dir, 'sq-1440-reveal-om10008.png') }).catch(() => {})
        await c.close(); return r
      }
      const [l8, l1, lb, lg] = [await loader(Q8), await loader(Q1), await loader(BLANK), await loader(Q8, '?section=general')]
      const [r8, r1, rb] = [await reveal(Q8), await reveal(Q1), await reveal(BLANK)]
      ok(l8.sheet >= 1 && l8.folded >= 1 && r8.sheet >= 1 && r8.folded >= 1, 'OM-10008 (lines, no layout): the loader and the reveal draw General info folded, Items in view', `${JSON.stringify(l8)} ${JSON.stringify(r8)}`)
      ok(l1.sheet >= 1 && l1.folded === 0 && r1.sheet >= 1 && r1.folded === 0, 'OM-10001 (saved open): the loader and the reveal draw General info’s card, as before', `${JSON.stringify(l1)} ${JSON.stringify(r1)}`)
      ok(lb.sheet >= 1 && lb.folded === 0 && rb.sheet >= 1 && rb.folded === 0, 'a quote with no lines: General info’s card in both', `${JSON.stringify(lb)} ${JSON.stringify(rb)}`)
      ok(lg.sheet >= 1 && lg.folded === 0, '?section=general: the loader draws General info’s card, as the page opens it', JSON.stringify(lg))
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  } finally {
    sql(`delete from quotes where id = '${BLANK}'`)
    restoreLayout(Q8, KEEP.s8); restoreLayout(Q6, KEEP.s6); restoreLayout(Q1, KEEP.s1); if (VO) restoreLayout(VO, KEEP.sVo)
    sql(`update quotes set client2_name = ${KEEP.c2 === '~' ? 'null' : `'${KEEP.c2.replace(/'/g, "''")}'`}, site_address = ${KEEP.site === '~' ? 'null' : `'${KEEP.site.replace(/'/g, "''")}'`} where id = '${Q8}'`)
    ok(sql(`select count(*) from stage_logs`) === KEEP.stages && sql(`select group_concat(stage) from (select stage from leads order by id)`) === KEEP.leads, 'the DB left as found (stages, stage logs)')
    await browser.close()
  }
  console.log(`\n${pass} ok · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
