// Yash's R-B designs in 2.0 (2026-11-05, REG-5100…) — the audit's B1 · B2 · B13 · B14 · B15 · B16 and "Found on the way" #1, built on Vicky's
// word ("I don't want to lose anything from what Yash has created"). One block per piece, each asserting its rule — never a count from another
// round:
//  · B1  the quote editor's header: "Saving…" (the turning glyph) while a write is out, "Not saved — retrying" (the error glyph) while one that
//        failed waits to go again — General info and an Items cell keep what was typed and land on the retry, the snackbar says it once, the
//        browser coming back online sends it at once; else the house "Saved …";
//  · B2  ⋮ › Archive (never on a variation order), the editor closing to where it was opened from with "Quote archived" · Undo, Undo bringing the
//        quote (and the person) back; the Quote screen's ⋮ at 390;
//  · B13 "Open P-2026-001" beside the locked issuing entity of the quote a project bills from — none on another quote;
//  · B14 General info on a signed and a confirmed quote: the lock line, every field resting with the rule in the house tooltip, the client's name
//        still the way to the lead, Rename refused with the rule, the banner's words; With client still edits; the server refuses
//        `saveQuoteGeneral` with the rule (a signed quote, a confirmed one, an approved variation order); 390 / 768 touch: the tap says the rule;
//  · B15 ⋮ › Open preview in a new window (the desk with a mouse; never folded, never under a finger): the Preview in its own window with no
//        Back, a Live chip that says "Updates as you edit", redrawn after the editor saves; a blocked window says so;
//  · B16 a version kept the first time the quote goes to the client — Send for confirmation once (a send again keeps nothing), Sent it another
//        way with its Undo taking it back out; Version History's "Version 1 · sent" row and its read-only Preview of what the client got; after
//        Revise one row for that version; Activity tells no Revise for it; the repair's checks hold;
//  · #7  Settings › Trades: a rename and a merge leave a signed or confirmed quote's lines as they were agreed, and say so (the merge's question
//        too); the other quotes follow; the server answers the counts.
// Run against `next start` on a scratch copy of the demo DB (base + migration 0124) — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-rbh.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3077'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, 1200) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const snack = async (page) => (await page.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
/* the header's words without its glyph's name (a Material ligature reads as a word) */
const said = async (loc) => (await words(loc)).replace(/^(check_circle|progress_activity|error) /, '')
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '', result: null }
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
  const result = resolve(head?.a ?? parse(rows.get('1') ?? 'null'))
  return { status: r.status, result, value: JSON.stringify(result ?? null) }
}
function parse(v) { try { return JSON.parse(v) } catch { return null } }
const errorOf = (r) => (r.result && typeof r.result === 'object' && typeof r.result.error === 'string' ? r.result.error : '')
const QA = 'app/quotes/actions.ts', LQA = 'app/leads/quotes-actions.ts', SET = 'app/settings/actions.ts', TRA = 'app/settings/trades-actions.ts'

/* the demo's records, read by what they are — never by a count from another round */
const quoteBy = (number) => one(`select id from quotes where number = '${number}' and kind = 'quote' and deleted_at is null limit 1`)
const DRAFT = quoteBy('OM-10001')        // Olivia Martinez · Draft
const SIGNED = quoteBy('OM-10004')       // Ryan D’Souza · Signed · the quote P-2026-001 bills from
const APPROVED = quoteBy('OM-10006')     // Harpreet Kaur · Approved
const WITH_CLIENT = quoteBy('OM-10007')  // Serena Koh · With client
const APPROVED2 = quoteBy('OM-10008')    // Vivien Lee · Approved
const leadOf = (q) => one(`select lead_id from quotes where id = '${q}'`)
const firstOf = (q) => one(`select l.name from leads l join quotes q on q.lead_id = l.id where q.id = '${q}'`).trim().split(/\s+/)[0]
const PROJECT = one(`select id || '|' || number from projects where quote_id = '${SIGNED}' and deleted_at is null`).split('|')
const VO = one(`select id from quotes where kind = 'variation' and status = 'Confirmed' and deleted_at is null limit 1`)
const titleOf = (q) => one(`select title from quotes where id = '${q}'`)
const SIGNED_RULE = 'A signed quote keeps what the client signed', CONFIRMED_RULE = 'A confirmed quote keeps what the client confirmed', VO_RULE = 'An approved variation order keeps what the client approved'
const B1_LINE = one(`select id from quote_items where quote_id = '${DRAFT}' and kind = 'item' order by position, created_at limit 1`)
const B1_LINE_PARENT = one(`select ifnull(parent_id, '') from quote_items where id = '${B1_LINE}'`)
const sends = (q) => Number(one(`select count(*) from quote_versions where quote_id = '${q}' and kind = 'send'`))

/* a row kept as it was, to put back in `finally` (a quote the probe sends or revises) */
const dumpRow = (table, id) => JSON.parse(execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select * from ${table} where id = '${id}'"`).toString() || '[]')[0] ?? null
const putRow = (table, row) => { if (!row) return; const set = Object.entries(row).filter(([k]) => k !== 'id').map(([k, v]) => `${k} = ${v === null ? 'NULL' : typeof v === 'number' ? v : `'${String(v).replace(/'/g, "''")}'`}`).join(', '); sql(`update ${table} set ${set} where id = '${row.id}'`) }

;(async () => {
  const KEEP = { stages: sql(`select count(*) from stage_logs`), leads: sql(`select group_concat(stage) from (select stage from leads order by id)`) }
  const rows = Object.fromEntries([DRAFT, SIGNED, APPROVED, WITH_CLIENT, APPROVED2].map((q) => [q, dumpRow('quotes', q)]))
  /* (the sales demo 2026-12-01, a deliberate change) the base's two quotes that wait on the client are With client already — B16 needs a quote that
     has been approved and not yet sent, so the probe writes that state into its own copy (the rows above are put back in `finally`) */
  for (const q of [APPROVED, APPROVED2]) sql(`update quotes set status = 'Approved' where id = '${q}'; delete from quote_versions where quote_id = '${q}' and kind = 'send'`)
  const lineCats = sql(`select id || '|' || ifnull(category, '') from quote_items`)
  const lineQty = sql(`select id || '|' || qty || '|' || collapsed from quote_items where quote_id = '${DRAFT}'`)
  const settingsKeep = sql(`select key || '|' || value from settings where key in ('trades', 'trade_notes', 'trade_markups', 'trade_subcategories')`)
  const hadTrades = !!one(`select 1 from settings where key = 'trades'`)
  const errors = []
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const desk = await ctx.newPage()
  desk.on('pageerror', (e) => errors.push(e.message))
  /* the network's moods for the editor's writes: through, slow, refused by the network (a dead connection) */
  let mood = 'pass'
  await desk.route('**/*', async (route) => {
    const r = route.request()
    if (r.method() === 'POST' && r.headers()['next-action'] && /\/quotes\//.test(r.url())) {
      if (mood === 'fail') return route.abort('failed')
      if (mood === 'slow') { await new Promise((res) => setTimeout(res, 1800)); return route.continue().catch(() => {}) }
    }
    return route.continue().catch(() => {})
  })
  const saved = () => desk.getByTestId('quote-saved')
  const stateOf = async () => (await saved().getAttribute('data-state').catch(() => '')) ?? ''
  const menu = async (page = desk) => { await page.getByRole('button', { name: 'More options' }).first().click(); await page.waitForTimeout(350) }
  try {
    /* ─────────────── B1 ─────────────── */
    await step('B1 · the header says Saving… while a write is out, Not saved — retrying while one waits, else Saved …', async () => {
      sql(`update quote_items set collapsed = 0 where id = '${B1_LINE_PARENT}'`)   // the Items cell below sits in a folded section — open it (put back in finally)
      await go(desk, `/quotes/${DRAFT}?section=general`)
      ok(await stateOf() === 'saved' && /^Saved /.test(await said(saved())), 'at rest: the house "Saved …"', await words(saved()))
      ok((await saved().innerText()).includes('check_circle'), 'with its check glyph')
      const title = desk.getByLabel('Title', { exact: true }).first()
      mood = 'slow'
      await title.fill('Whole-home renovation — B1 slow')
      const during = await until(stateOf, (s) => s === 'saving', 3000)
      ok(during === 'saving' && (await said(saved())) === 'Saving…', 'a write out: "Saving…"', await words(saved()))
      ok((await saved().innerText()).includes('progress_activity'), 'with the turning progress glyph')
      await shot(desk, 'b1-saving', { clip: { x: 0, y: 0, width: 1440, height: 80 } })
      mood = 'pass'
      ok(await until(stateOf, (s) => s === 'saved', 6000) === 'saved', 'landed: "Saved …" again')
      ok(titleOf(DRAFT) === 'Whole-home renovation — B1 slow', 'the title is on the record')
      // a dead connection: the field keeps what was typed, the header says it waits, the snackbar says it once, the retry lands
      mood = 'fail'
      await title.fill('Whole-home renovation — B1 retried')
      ok(await until(stateOf, (s) => s === 'failed', 5000) === 'failed', 'a failed write: the state is "failed"')
      ok((await said(saved())) === 'Not saved — retrying', '"Not saved — retrying"', await words(saved()))
      ok((await saved().innerText()).includes('error'), 'with the error glyph')
      ok(await title.inputValue() === 'Whole-home renovation — B1 retried', 'the field keeps what was typed')
      await shot(desk, 'b1-failed', { clip: { x: 0, y: 0, width: 1440, height: 80 } })
      await desk.waitForTimeout(5600)   // one retry comes and fails too
      const told = (await snack(desk)).split('Couldn’t save the quote').length - 1
      ok(told === 1, 'the snackbar said it once, not at every retry', `${told}`)
      ok(await stateOf() === 'failed', 'still waiting while the connection is down')
      mood = 'pass'
      ok(await until(stateOf, (s) => s === 'saved', 8000) === 'saved', 'the retry lands: "Saved …"')
      ok(titleOf(DRAFT) === 'Whole-home renovation — B1 retried', 'what was typed reached the record')
      // offline, then back online: the retry goes at once
      await ctx.setOffline(true)
      await title.fill('Whole-home renovation — B1 offline')
      ok(await until(stateOf, (s) => s === 'failed', 5000) === 'failed', 'offline: "Not saved — retrying"')
      await ctx.setOffline(false)
      ok(await until(stateOf, (s) => s === 'saved', 2500) === 'saved', 'back online: sent at once (before the next retry)')
      ok(titleOf(DRAFT) === 'Whole-home renovation — B1 offline', 'and on the record')
      // an Items cell: kept as typed, retried, landed
      const line = B1_LINE
      const was = Number(one(`select qty from quote_items where id = '${line}'`))
      const row = desk.locator(`#section-items [data-item-id="${line}"]`).first()
      await row.scrollIntoViewIfNeeded()
      await desk.locator('#section-items [class*="scroller"]').first().evaluate((el) => { const c = el.querySelector('[data-col="qty"]'); if (c) el.scrollLeft = Math.max(0, c.offsetLeft - 600) })
      const qty = row.locator('[data-col="qty"] input').first()
      mood = 'fail'
      await qty.click(); await qty.fill(String(was + 1)); await qty.press('Enter')
      ok(await until(stateOf, (s) => s === 'failed', 5000) === 'failed', 'an Items cell that failed: "Not saved — retrying"')
      mood = 'pass'
      ok(await until(stateOf, (s) => s === 'saved', 8000) === 'saved', 'its retry lands')
      ok(Number(one(`select qty from quote_items where id = '${line}'`)) === was + 1, 'the cell’s value is on the record', `${was} → ${one(`select qty from quote_items where id = '${line}'`)}`)
    })

    /* ─────────────── B13 ─────────────── */
    await step('B13 · Open P-… beside the locked issuing entity', async () => {
      await go(desk, `/quotes/${SIGNED}`)
      const link = desk.getByTestId('entity-project').first()
      await link.scrollIntoViewIfNeeded()
      ok(await words(link) === `Open ${PROJECT[1]}`, `the helper's link reads "Open ${PROJECT[1]}"`, await words(link))
      const href = (await link.getAttribute('href')) ?? ''
      ok(href.startsWith(`/projects/${PROJECT[0]}`) && href.includes('from='), 'it opens the project, with the way back', href)
      ok(/It bills .*’s invoices — they are issued from/.test(await words(desk.getByTestId('entity-helper').first())), 'beside the rule it sits under')
      await desk.getByTestId('entity-helper').first().locator('..').screenshot({ path: path.join(dir, 'b13-entity-link.png') }).catch(() => {})
      await link.click(); await desk.waitForURL((u) => u.pathname === `/projects/${PROJECT[0]}`, { timeout: 15000 }).catch(() => {})
      ok(new URL(desk.url()).pathname === `/projects/${PROJECT[0]}`, 'the press lands on the project')
      await go(desk, `/quotes/${APPROVED}`)
      ok(await desk.getByTestId('entity-project').count() === 0, 'a quote no project bills from has no link')
    })

    /* ─────────────── B14 ─────────────── */
    await step('B14 · General info joins the Confirmed / Signed lock — the screen', async () => {
      await go(desk, `/quotes/${SIGNED}?section=general`)
      const ryan = firstOf(SIGNED)
      const line = desk.getByTestId('lock-line-details')
      ok(await words(line) === `lock Signed — the details stay as ${ryan} signed them. To change them, revise. Revise — new version`, 'the lock line names the details and offers Revise', await words(line))
      const title = desk.getByLabel('Title', { exact: true }).first()
      ok(await title.isDisabled(), 'Title rests')
      for (const l of ['Site address', 'Project ref', 'NRIC', 'Client ID', 'Remarks']) ok(await desk.getByLabel(l, { exact: true }).first().isDisabled(), `${l} rests`) // (the sales demo 2026-11-30, a deliberate change) (W-06) the quote’s Client ID label (the key customer_id stays)
      ok(await desk.locator('#section-general button[role="combobox"]').evaluateAll((els) => els.length > 0 && els.every((e) => e.disabled)), 'Property type and Prepared by rest')
      ok(await desk.locator('#section-general').getByRole('button', { name: /Valid until/ }).first().isDisabled().catch(() => false), 'Valid until rests')
      ok(await desk.getByRole('button', { name: 'Add a second client' }).count() === 0, 'no "Add a second client"')
      const client = desk.locator('#section-general').getByRole('button', { name: /Client/ }).first()
      ok(await client.isEnabled(), 'the client’s name stays the way to the lead')
      await title.hover({ force: true }); await desk.waitForTimeout(500)
      const tip = await words(desk.locator('[role="tooltip"]').first())
      ok(tip === SIGNED_RULE, 'the house tooltip says the rule', tip)
      await shot(desk, 'b14-signed-general')
      ok(new RegExp(`^Signed by ${ryan}\\b.* — locked\\.$`).test(await words(desk.getByTestId('lock-words'))), 'the banner says it once — who, when, locked; the details say their own lock (r19 2026-12-03, a deliberate change — REG-8084)', await words(desk.getByTestId('lock-words')))
      await menu()
      const rename = desk.getByTestId('quote-menu-rename')
      ok((await rename.getAttribute('aria-disabled')) === 'true' && (await words(rename)).includes(SIGNED_RULE), 'Rename rests with the rule in its row', await words(rename))
      await desk.keyboard.press('Escape')
      // a confirmed quote: the same lock, its own words
      sql(`update quotes set status = 'Confirmed', confirmed_at = ${Date.now()}, confirmed_by = 'Serena Koh' where id = '${WITH_CLIENT}'`)
      await go(desk, `/quotes/${WITH_CLIENT}?section=general`)
      ok((await words(desk.getByTestId('lock-line-details'))).startsWith(`lock Confirmed — the details stay as ${firstOf(WITH_CLIENT)} confirmed them.`), 'a confirmed quote: "Confirmed — the details stay as Serena confirmed them."')
      ok(await desk.getByLabel('Title', { exact: true }).first().isDisabled(), 'its Title rests too')
      putRow('quotes', rows[WITH_CLIENT])
      // with the client: still edits
      await go(desk, `/quotes/${WITH_CLIENT}?section=general`)
      ok(await desk.getByTestId('lock-line-details').count() === 0 && await desk.getByLabel('Title', { exact: true }).first().isEnabled(), 'With client still edits (no lock line, fields live)')
    })
    await step('B14 · the server refuses the write with the rule', async () => {
      const before = titleOf(SIGNED)
      const r = await call(QA, 'saveQuoteGeneral', `/quotes/${SIGNED}`, [SIGNED, { title: 'Changed after signing' }])
      ok(errorOf(r) === SIGNED_RULE, 'a signed quote: refused with "A signed quote keeps what the client signed"', r.value)
      ok(titleOf(SIGNED) === before, 'its title is as signed')
      sql(`update quotes set status = 'Confirmed' where id = '${WITH_CLIENT}'`)
      const c = await call(QA, 'saveQuoteGeneral', `/quotes/${WITH_CLIENT}`, [WITH_CLIENT, { siteAddress: 'Somewhere else' }])
      ok(errorOf(c) === CONFIRMED_RULE, 'a confirmed quote: refused with its rule', c.value)
      putRow('quotes', rows[WITH_CLIENT])
      if (VO) { const v = await call(QA, 'saveQuoteGeneral', `/quotes/${VO}`, [VO, { remarks: 'x' }]); ok(errorOf(v) === VO_RULE, 'an approved variation order: refused with its rule', v.value) }
      const w = await call(QA, 'saveQuoteGeneral', `/quotes/${WITH_CLIENT}`, [WITH_CLIENT, { remarks: 'Still with the client' }])
      ok(!errorOf(w) && one(`select remarks from quotes where id = '${WITH_CLIENT}'`) === 'Still with the client', 'a quote with the client saves')
      putRow('quotes', rows[WITH_CLIENT])
    })

    /* ─────────────── B2 ─────────────── */
    await step('B2 · ⋮ › Archive, closing to where the editor was opened from, with Undo', async () => {
      const lead = leadOf(APPROVED2)
      const from = `/leads/${lead}/quotes`
      await go(desk, `/quotes/${APPROVED2}?from=${encodeURIComponent(from)}`)
      await menu()
      const row = desk.getByTestId('quote-menu-archive')
      ok(await row.count() === 1, 'Archive is in the ⋮')
      const items = await desk.locator('[role="menu"] [role="menuitem"]').allInnerTexts()
      const at = items.findIndex((t) => t.trim() === 'Archive')
      ok(at >= 0 && /^Delete/.test((items[at + 1] ?? '').trim()), 'right before Delete', items.slice(-3).join(' · '))
      await shot(desk, 'b2-menu')
      await row.click()
      await desk.waitForURL((u) => u.pathname === from, { timeout: 15000 }).catch(() => {})
      ok(new URL(desk.url()).pathname === from, 'the editor closes to where it was opened from')
      const said = await until(() => snack(desk), (t) => /Quote archived/.test(t), 6000)
      ok(/Quote archived/.test(said) && await desk.getByRole('button', { name: 'Undo' }).count() > 0, 'the page says "Quote archived" with Undo', said)
      ok(!!one(`select archived_at from quotes where id = '${APPROVED2}'`), 'the quote is archived on the record')
      await shot(desk, 'b2-archived')
      await desk.getByRole('button', { name: 'Undo' }).first().click()
      await desk.waitForURL((u) => u.pathname === `/quotes/${APPROVED2}`, { timeout: 15000 }).catch(() => {})
      const back = await until(() => snack(desk), (t) => /Quote restored/.test(t), 8000)
      ok(new URL(desk.url()).pathname === `/quotes/${APPROVED2}` && /Quote restored/.test(back), 'Undo brings the quote back, and the person into it', `${desk.url()} · ${back}`)
      ok(await until(() => one(`select ifnull(archived_at, 'null') from quotes where id = '${APPROVED2}'`), (v) => v === 'null', 4000) === 'null', 'not archived on the record')
      await desk.waitForTimeout(600)
      ok(!new URL(desk.url()).searchParams.has('unarchive'), 'the one-shot flag leaves the address')
      if (VO) { await go(desk, `/quotes/${VO}`); await menu(); ok(await desk.getByTestId('quote-menu-archive').count() === 0, 'a variation order has no Archive'); await desk.keyboard.press('Escape') }
    })

    /* ─────────────── B15 ─────────────── */
    await step('B15 · the Preview in its own window, kept live', async () => {
      await go(desk, `/quotes/${DRAFT}?section=general`)
      await menu()
      const row = desk.getByTestId('quote-menu-popout')
      const items = await desk.locator('[role="menu"] [role="menuitem"]').allInnerTexts()
      ok(await row.count() === 1 && items[0]?.trim() === 'Open preview in a new window', 'the desk’s ⋮ opens with "Open preview in a new window"', items[0])
      const [pop] = await Promise.all([ctx.waitForEvent('page', { timeout: 15000 }), row.click()])
      await pop.waitForLoadState('networkidle').catch(() => {}); await pop.waitForTimeout(1500)
      const u = new URL(pop.url())
      ok(u.pathname === `/quotes/${DRAFT}/preview` && u.searchParams.get('popout') === '1', 'it opens the Preview with ?popout=1', pop.url())
      ok(await pop.getByRole('button', { name: /^Back/ }).count() === 0, 'no Back in the window')
      const live = pop.getByTestId('preview-live')
      ok((await live.textContent())?.trim() === 'Live', 'a Live chip in its title row', await live.textContent())
      await live.hover(); await pop.waitForTimeout(500)
      ok(await words(pop.locator('[role="tooltip"]').first()) === 'Updates as you edit', 'its tooltip: "Updates as you edit"')
      /* the window opens 900 wide — the Preview's own tablet layout (the one-line bar), What your client sees in its ⋮ */
      ok(await pop.getByTestId('preview-bar').count() === 1, 'it opens 900 wide: the Preview’s one-line bar')
      await pop.getByTestId('preview-more').click(); await pop.waitForTimeout(400)
      ok(await pop.getByRole('menuitem', { name: /What your client sees/ }).count() > 0, 'What your client sees stays there (its ⋮)')
      await pop.keyboard.press('Escape')
      ok(await pop.locator('a[href^="/leads/"]').count() === 0, 'its crumbs are words — the window stays the Preview')
      await shot(pop, 'b15-popout')
      // the editor saves → the window reads the quote again
      const marker = `B15 live ${Date.now() % 100000}`
      let refreshed = 0
      pop.on('request', (r) => { if (r.headers()['rsc'] === '1' || r.headers()['next-router-state-tree']) refreshed++ })
      await desk.bringToFront()
      await desk.getByLabel('Site address', { exact: true }).first().fill(marker)
      ok(await until(stateOf, (s) => s === 'saved', 6000) === 'saved', 'the editor saved')
      await until(async () => refreshed, (n) => n > 0, 6000)
      ok(refreshed > 0, 'the window read the quote again after the save')
      const shows = await until(() => words(pop.getByTestId('quote-preview')), (t) => t.includes(marker), 6000)
      ok(shows.includes(marker), 'and draws what was typed')
      // a window made desk-wide: the desk's bar, still no Back, the chip after the status
      await pop.setViewportSize({ width: 1440, height: 1000 }); await pop.waitForTimeout(900)
      ok(await pop.getByTestId('preview-bar').count() === 0 && await pop.getByRole('button', { name: /^Back/ }).count() === 0 && await pop.getByTestId('preview-live').isVisible() && await pop.getByRole('button', { name: /What your client sees/ }).count() > 0, 'made 1440 wide: the desk’s bar, no Back, the Live chip, What your client sees')
      await shot(pop, 'b15-popout-1440')
      await pop.close()
      // a blocked window says so
      await desk.evaluate(() => { window.open = () => null })
      await menu(); await desk.getByTestId('quote-menu-popout').click()
      ok(/Couldn’t open the preview window — allow pop-ups for this site/.test(await until(() => snack(desk), (t) => /preview window/.test(t), 3000)), 'a blocked pop-up: "Couldn’t open the preview window — allow pop-ups for this site"')
      // ≤1024 (folded) with a mouse: not offered
      await desk.setViewportSize({ width: 1024, height: 900 }); await go(desk, `/quotes/${DRAFT}`)
      await desk.getByTestId('quote-more').click().catch(() => {}); await desk.waitForTimeout(400)
      ok(await desk.getByText('Open preview in a new window').count() === 0, 'at 1024: not offered')
      await desk.keyboard.press('Escape'); await desk.setViewportSize({ width: 1440, height: 1024 })
    })

    /* ─────────────── B16 ─────────────── */
    await step('B16 · a version kept the first time the quote goes to the client', async () => {
      const lead = leadOf(APPROVED)
      ok(sends(APPROVED) === 0, 'nothing kept before it goes')
      const r = await call(QA, 'sendQuoteForConfirmation', `/quotes/${APPROVED}`, [APPROVED])
      ok(r.result?.status === 'Sent to Client', 'Send for confirmation: With client', r.value)
      ok(sends(APPROVED) === 1, 'one version kept as it went')
      const snap = parse(one(`select snapshot_json from quote_versions where quote_id = '${APPROVED}' and kind = 'send'`))
      ok(snap?.quote?.status === 'Sent to Client' && Array.isArray(snap?.items) && snap.items.length > 0 && Array.isArray(snap?.payments), 'the snapshot is the quote, its lines and its schedule, as sent')
      ok(one(`select version || '|' || created_by from quote_versions where quote_id = '${APPROVED}' and kind = 'send'`) === '1|dane', 'version 1, kept by the member who sent it')
      await call(QA, 'sendQuoteForConfirmation', `/quotes/${APPROVED}`, [APPROVED])
      ok(sends(APPROVED) === 1, 'a send again keeps nothing')
      // Version History
      const oldTitle = titleOf(APPROVED)
      await go(desk, `/quotes/${APPROVED}?section=general`)
      await desk.getByLabel('Title', { exact: true }).first().fill(`${oldTitle} — changed after sending`)
      await until(stateOf, (s) => s === 'saved', 6000)
      await menu(); await desk.getByRole('menuitem', { name: 'Version history' }).click(); await desk.waitForTimeout(700)
      const sent = desk.getByTestId('version-sent')
      ok(await sent.count() === 1, 'Version History lists the version as sent')
      ok(/^Version 1 sent$/.test(((await sent.getByTestId('version-title').textContent()) ?? '').replace(/\s+/g, ' ').trim()), '"Version 1 · sent"', await sent.getByTestId('version-title').textContent())
      ok(new RegExp(`^Kept on .+ by ${one(`select name from members where id = 'dane'`)} when it went to the client$`).test(await words(sent.getByTestId('version-sent-help'))), '"Kept on … by Dane when it went to the client"', await words(sent.getByTestId('version-sent-help')))   // (the sales demo 2026-12-01, a deliberate change) the member's name carries a surname now
      ok(/With client/.test(await words(sent)), 'it was With client')
      await shot(desk, 'b16-history-sent')
      await sent.getByTestId('version-sent-open').click()
      await desk.waitForURL((u) => u.pathname === `/quotes/${APPROVED}/preview`, { timeout: 15000 }).catch(() => {}); await settle(desk, 1500)
      ok(new URL(desk.url()).searchParams.get('version') === '1', 'Open reads ?version=1')
      ok(/when it went to the client/.test(await words(desk.getByTestId('kept-sent'))), 'the read-only Preview says when it went to the client', await words(desk.getByTestId('kept-version')))
      ok(/Version 1 as sent/.test(await words(desk.locator('h1').first())), 'its title: "Version 1 as sent"')
      const paper = await words(desk.getByTestId('quote-preview'))
      ok(!paper.includes('changed after sending'), 'it draws what the client got, not the edit after')
      await shot(desk, 'b16-preview-sent')
      // Activity tells no Revise for it
      await go(desk, `/leads/${lead}/activity`)
      ok(!new RegExp(`revised the quote ${one(`select number from quotes where id = '${APPROVED}'`)}`).test(await words(desk.locator('body'))), 'Activity tells no Revise for a version kept as it went')
      // Revise: one row for that version
      const rv = await call(QA, 'reviseQuote', `/quotes/${APPROVED}`, [APPROVED, 'Client asked for a change'])
      ok(rv.result?.version === 2, 'Revise starts version 2', rv.value)
      ok(Number(one(`select count(*) from quote_versions where quote_id = '${APPROVED}' and version = 1`)) === 2, 'version 1 has its sent copy and its Revise copy on the record')
      await go(desk, `/quotes/${APPROVED}`)
      await menu(); await desk.getByRole('menuitem', { name: 'Version history' }).click(); await desk.waitForTimeout(700)
      const titles = await desk.getByTestId('version-history').getByTestId('version-title').allInnerTexts()
      ok(await desk.getByTestId('version-sent').count() === 0 && titles.filter((t) => /^Version 1\b/.test(t.trim())).length === 1, 'after Revise: one row for version 1', titles.join(' · '))
      await desk.keyboard.press('Escape')
      await go(desk, `/quotes/${APPROVED}/preview?version=1`)
      ok(await desk.getByTestId('kept-version').count() === 1 && await desk.getByTestId('kept-sent').count() === 0, '?version=1 reads the version as Revise kept it')
      const bad = sql(`SELECT q.number FROM quote_versions v JOIN quotes q ON q.id = v.quote_id WHERE v.kind <> 'send' AND v.version >= q.version`) + sql(`SELECT q.number FROM quote_versions v JOIN quotes q ON q.id = v.quote_id WHERE v.kind = 'send' AND (v.version > q.version OR (SELECT count(*) FROM quote_versions w WHERE w.quote_id = v.quote_id AND w.version = v.version AND w.kind = 'send') > 1)`)
      ok(bad === '', 'the repair’s two version checks hold', bad)
      // Sent it another way keeps one too; its Undo takes it back out
      const m = await call(QA, 'markQuoteStatus', `/quotes/${APPROVED2}`, [APPROVED2, 'Sent to Client'])
      ok(m.result?.status === 'Sent to Client' && typeof m.result?.undo?.sentVersionId === 'string' && sends(APPROVED2) === 1, 'a mark to With client keeps the version, and its Undo knows it', m.value)
      const u = await call(QA, 'undoQuoteStatus', `/quotes/${APPROVED2}`, [APPROVED2, m.result.undo])
      ok(u.result?.status === 'Approved' && sends(APPROVED2) === 0, 'the mark’s Undo takes it back out', u.value)
    })

    /* ─────────────── #7 ─────────────── */
    await step('#7 · a trade rename and a merge leave a signed or confirmed quote’s lines as agreed', async () => {
      const agreed = (cat) => Number(one(`select count(*) from quote_items i join quotes q on q.id = i.quote_id where i.category = '${cat}' and q.status in ('Signed', 'Confirmed')`))
      const open = (cat) => Number(one(`select count(*) from quote_items i join quotes q on q.id = i.quote_id where i.category = '${cat}' and q.status not in ('Signed', 'Confirmed')`))
      const keptPainting = agreed('Painting'), openPainting = open('Painting')
      ok(keptPainting > 0 && openPainting > 0, 'Painting is on signed quotes and on others', `${keptPainting} · ${openPainting}`)
      await go(desk, '/settings?section=quotes#trades')   // (the sales demo 2026-12-01, a deliberate change) Settings' cards fold; an address with the card's id opens it
      await desk.getByTestId('trades').scrollIntoViewIfNeeded().catch(() => {})
      await desk.getByTestId('trade').getByRole('button', { name: 'Painting', exact: true }).first().click()
      const dlg = desk.getByRole('dialog', { name: 'Trade' })
      ok(/a signed or confirmed quote keeps its own/.test(await words(dlg)), 'the Name’s helper says a signed or confirmed quote keeps its own')
      await dlg.getByLabel('Name').first().fill('Painting works')
      await dlg.getByRole('button', { name: 'Save' }).click()
      const said = await until(() => snack(desk), (t) => /Painting is now Painting works/.test(t), 6000)
      ok(said.includes(`Painting is now Painting works — its quote lines and price book items follow; ${keptPainting} ${keptPainting === 1 ? 'line on a signed or confirmed quote keeps' : 'lines on signed or confirmed quotes keep'} “Painting”`), 'the snackbar says the signed lines keep “Painting”', said)
      await shot(desk, 'n7-rename')
      ok(agreed('Painting') === keptPainting && agreed('Painting works') === 0, 'the signed quotes’ lines keep “Painting”')
      ok(open('Painting works') === openPainting && open('Painting') === 0, 'the other quotes follow')
      const back = await call(SET, 'renameTrade', '/settings', ['Painting works', 'Painting'])
      ok(back.result?.kept === 0 && open('Painting') === openPainting, 'renamed back: nothing on a signed quote carried the new name', back.value)
      // the merge: its question, its answer
      const keptCeiling = agreed('Ceiling'), openCeiling = open('Ceiling'), carpentry = open('Carpentry')
      const usage = await call(TRA, 'tradeUsage', '/settings', ['Ceiling', 'Carpentry'])
      ok(usage.result?.kept === keptCeiling && usage.result?.lines === openCeiling, 'the merge’s usage counts the lines that move and the ones that stay', usage.value)
      await go(desk, '/settings?section=quotes#trades')   // (the sales demo 2026-12-01, a deliberate change) Settings' cards fold; an address with the card's id opens it
      await desk.getByTestId('trade').getByRole('button', { name: 'Ceiling', exact: true }).first().click()
      const d2 = desk.getByRole('dialog', { name: 'Trade' })
      await d2.getByLabel('Name').first().fill('Carpentry'); await d2.getByRole('button', { name: 'Save' }).click()
      const ask = desk.getByRole('dialog', { name: 'Merge Ceiling into Carpentry?' })
      await ask.waitFor({ timeout: 6000 })
      ok((await words(ask)).includes(`${keptCeiling} ${keptCeiling === 1 ? 'line on a signed or confirmed quote keeps' : 'lines on signed or confirmed quotes keep'} “Ceiling”.`), 'the question says what stays', await words(ask))
      await desk.waitForTimeout(450)   // the dialog's 200 ms entrance, settled
      await shot(desk, 'n7-merge-question')
      await ask.getByRole('button', { name: 'Merge' }).click()
      const merged = await until(() => snack(desk), (t) => /Ceiling merged into Carpentry/.test(t), 6000)
      ok(/Ceiling merged into Carpentry — .* moved; .* keep “Ceiling”/.test(merged), 'the answer says it too', merged)
      ok(agreed('Ceiling') === keptCeiling && open('Ceiling') === 0 && open('Carpentry') === carpentry + openCeiling, 'the signed lines keep “Ceiling”; the others moved')
      await desk.getByRole('button', { name: 'Undo' }).first().click()
      ok(await until(() => open('Ceiling'), (n) => n === openCeiling, 6000) === openCeiling && open('Carpentry') === carpentry, 'Undo puts the moved lines back')
      const m = await call(TRA, 'mergeTrade', '/settings', [{ from: 'Ceiling', into: 'Carpentry' }])
      ok(m.result?.moved?.kept === keptCeiling, 'the server’s answer counts the lines that stay', JSON.stringify(m.result?.moved))
      if (m.result?.undo) await call(TRA, 'undoMergeTrade', '/settings', [m.result.undo])
    })

    /* ─────────────── touch ─────────────── */
    for (const [w, h] of [[390, 844], [768, 1024]]) {
      await step(`touch ${w} · B14 resting fields say the rule on a tap; B2 in the Quote screen’s ⋮; no pop-out`, async () => {
        const tc = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        const t = await tc.newPage()
        t.on('pageerror', (e) => errors.push(e.message))
        try {
          await go(t, `/quotes/${SIGNED}?edit=general`)
          ok(await t.getByTestId('lock-line-details').isVisible(), 'the lock line on the General info screen')
          const title = t.getByLabel('Title', { exact: true }).first()
          ok(await title.isDisabled(), 'Title rests')
          await title.evaluate((el) => el.closest('[class*="field"]').scrollIntoView({ block: 'center' }))
          const box = await title.boundingBox()
          if (box) await t.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
          const said = await until(() => snack(t), (x) => x.includes(SIGNED_RULE), 3000)
          ok(said.includes(SIGNED_RULE), 'a tap says the rule', said)
          await t.waitForTimeout(450)   // the snackbar's entrance, settled
          ok(!(await sideways(t)), 'nothing sideways')
          await shot(t, `touch-${w}-general`)
          await go(t, `/quotes/${APPROVED2}`)
          await t.getByTestId('quote-more').click(); await t.waitForTimeout(500)
          ok(await t.getByTestId('quote-menu-archive').count() === 1, 'Archive is in the Quote screen’s ⋮')
          ok(await t.getByText('Open preview in a new window').count() === 0, 'no pop-out under a finger')
          await shot(t, `touch-${w}-menu`)
        } finally { await tc.close() }
      })
    }

    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  } finally {
    await ctx.close().catch(() => {}); await browser.close().catch(() => {})
    for (const q of Object.keys(rows)) putRow('quotes', rows[q])
    sql(`delete from quote_versions where quote_id in ('${APPROVED}', '${APPROVED2}', '${WITH_CLIENT}', '${DRAFT}')`)
    for (const l of lineCats.split('\n').filter(Boolean)) { const [id, c] = l.split('|'); sql(`update quote_items set category = ${c ? `'${c.replace(/'/g, "''")}'` : 'NULL'} where id = '${id}' and ifnull(category, '') <> '${c.replace(/'/g, "''")}'`) }
    for (const l of lineQty.split('\n').filter(Boolean)) { const [id, q, c] = l.split('|'); sql(`update quote_items set qty = ${Number(q)}, collapsed = ${Number(c)} where id = '${id}'`) }
    for (const l of settingsKeep.split('\n').filter(Boolean)) { const at = l.indexOf('|'); sql(`update settings set value = '${l.slice(at + 1).replace(/'/g, "''")}' where key = '${l.slice(0, at)}'`) }
    if (!hadTrades) sql(`delete from settings where key = 'trades'`)
    ok(sql(`select count(*) from stage_logs`) === KEEP.stages && sql(`select group_concat(stage) from (select stage from leads order by id)`) === KEEP.leads, 'leads and stage logs as found')
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
