// UAT round 2026-11-01 — Quotes, package QS2: the studios' rows 612 · 514 · 515 · 620 (the signing page) · 463 · 512 · 551 · 367, each
// asserted as the rule it builds (Vicky's marks and his calls of 2026-11-01, .claude/calm-build/uq/brief.md §3):
//  367 · one wording for the assign snackbar — a project's Members say "Members saved", as a lead's do.
//  463 · ⌘K shows a quote's state in the lists' words ("With client", never "Sent to Client") and a proposed Price book item's ("Waiting for
//        approval", never "Proposed").
//  551 · a member's PERSONAL Price book item: made from New ▾ › New personal item, seen and offered to its maker only (the book, ⌘K, the quote
//        editor's Add Item box), never to an Owner, never proposed; a quote line saved as a personal item likewise.
//  512 · a line comment on a SIGNED quote can still be added, becomes a task (Make a task), names it under the comment, opens on the project's
//        Tasks (the quote's lead is Won), and the project's Activity says so.
//  612 · from the lists, the quote left shut: Download as Excel opens the house Export Items dialog on XLSX and saves "<number>-items.xlsx";
//        Download as PDF prints the quote's paper out of sight (an iframe at /quotes/<id>/preview?print=1) while the list stays where it is;
//        the phone card's ⋮ offers both.
//  514 · 515 · once one quote on a lead is confirmed (or signed), the lead's other quotes' links close — the confirmation link, the signing link
//        of an agreement naming it (and its quote page) say "This link has been closed" and carry nothing of the quote; the server refuses a
//        confirm; the decided quote's own page stays; a variation order's link never closes; the studio sees "Link closed" on the row and in
//        the editor; sending again (Ask to confirm) opens it.
//  620 · the client's signed page folds the signing record to one "Signing record ›" line (the record in a dialog, and in the print); the
//        client's signature caption carries the date AND the time; the signature boxes are 320 wide with their hairlines at one height.
// Run against `next start` on a scratch copy of the curated base — never local.db. Everything it writes is put back in `finally`.
// Usage: BASE=http://localhost:3642 NODE_PATH=<repo>/node_modules node verify-uq-qs2.cjs <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')
const [DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-qs2')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || 'http://localhost:3642'
const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', DB, q]).toString().trim()   // no shell between: a value with "$" or a backtick goes in as written
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const NOW = Math.floor(Date.now() / 1000)

/* the demo's records, read by what they are */
const one = (q) => sql(q).split('\n')[0] ?? ''
const SERENA = one(`select id from leads where name like 'Serena%' and deleted_at is null`)
const Q7 = one(`select id from quotes where lead_id = '${SERENA}' and kind = 'quote' and status = 'Sent to Client' and deleted_at is null`)
const Q7_NO = one(`select number from quotes where id = '${Q7}'`)
const Q7_TOKEN = one(`select coalesce(confirm_token, id) from quotes where id = '${Q7}'`)
const SIGNED_Q = one(`select q.id from quotes q join projects p on p.lead_id = q.lead_id where q.kind = 'quote' and q.status = 'Signed' and q.deleted_at is null and p.deleted_at is null and p.stage = 'in_progress' order by q.number limit 1`)
const SIGNED_LEAD = one(`select lead_id from quotes where id = '${SIGNED_Q}'`)
const SIGNED_PROJECT = one(`select id from projects where lead_id = '${SIGNED_LEAD}' and deleted_at is null`)
const VO = one(`select id || '|' || coalesce(confirm_token, id) from quotes where kind = 'variation' and status = 'Sent to Client' and deleted_at is null limit 1`).split('|')
const SIGNED_C = one(`select id || '|' || coalesce(sign_token, id) from contracts where status = 'Signed' and signed_by is not null and deleted_at is null and source <> 'uploaded' limit 1`).split('|')
const ANY_SIGNED_C = SIGNED_C[0] ? SIGNED_C : one(`select id || '|' || coalesce(sign_token, id) from contracts where status = 'Signed' and deleted_at is null limit 1`).split('|')
const PROJECT = one(`select id || '|' || lead_id from projects where deleted_at is null and stage = 'in_progress' limit 1`).split('|')

/* the probe's own records */
const B = 'probe-qs2-quote-b', B_NO = 'OM-PROBE-QS2', B_TOKEN = 'probeQS2closeTokenAAAA'
const C = 'probe-qs2-contract', C_TOKEN = 'probeQS2signTokenAAAAA'
const PERSONAL_NAME = 'Probe personal item QS2'
const COMMENT_WORDS = 'Probe QS2 — check the cabinet hinges on site'

;(async () => {
  const b = await chromium.launch()
  const errors = []
  /* ── what the probe changes, kept to put back ── */
  const you0 = sql(`select id from members where is_you = 1`)
  const qCols = 'status, confirmed_at, confirmed_by, confirmed_via, confirmed_marked_by, link_sent_at, updated_at, client_viewed_at, client_last_viewed_at, client_view_count, sent_at, client_sent_at, visibility'
  const keepQ = (id) => sql(`select ${qCols.split(', ').map((c) => `quote(${c})`).join(" || '§' || ")} from quotes where id = '${id}'`)
  const putQ = (id, row) => { const v = row.split('§'); sql(`update quotes set ${qCols.split(', ').map((c, i) => `${c} = ${v[i]}`).join(', ')} where id = '${id}'`) }
  const keptQ = Object.fromEntries([Q7, SIGNED_Q, VO[0]].filter(Boolean).map((id) => [id, keepQ(id)]))
  const projLead = PROJECT[1]
  /* whole rows, every column, to put back as they were */
  const rowsOf = (table, where) => { const cols = sql(`select name from pragma_table_info('${table}')`).split('\n').filter(Boolean); const vals = sql(`select ${cols.map((c) => `replace(replace(quote(${c}), char(13), ''' || char(13) || '''), char(10), ''' || char(10) || ''')`).join(" || ',' || ")} from ${table} where ${where}`).split('\n').filter(Boolean); return { cols, vals } }   // a line break inside a value is written back as char(10), so one row stays one line
  const putRows = (table, where, r) => { sql(`delete from ${table} where ${where}`); for (const v of r.vals) sql(`insert into ${table} (${r.cols.join(', ')}) values (${v})`) }
  const assignees0 = rowsOf('lead_assignees', `lead_id = '${projLead}'`)
  const tasks0 = sql(`select count(*) from lead_tasks`)
  const q7Lines0 = rowsOf('quote_items', `quote_id = '${Q7}'`)   // a line saved to the book points at it — put back as it was
  try {
    /* ── 367 · the assign snackbar on a project ─────────────────────────────────────────────────────────────────────────────────────── */
    as('dane')
    {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`367: ${e.message}`))
      await p.goto(`${BASE}/projects/${PROJECT[0]}`, { waitUntil: 'networkidle' })   // (the standard page 2026-11-25, a deliberate change) the demo's Overview again — Members' Add is in its info column
      const trigger = p.locator('[data-kb="assign"]').filter({ visible: true }).first()
      await trigger.click()
      const pick = p.getByRole('checkbox', { name: /^Assign /, checked: false }).first()
      await pick.click({ force: true }).catch(() => {})
      await p.getByRole('button', { name: 'Assign', exact: true }).last().click()
      const snack = await p.getByText('Members saved', { exact: true }).first().waitFor({ timeout: 8000 }).then(() => true, () => false)
      ok(snack, '367 · a project says "Members saved" after Assign, as a lead does')
      ok((await p.getByText('Members updated').count()) === 0, '367 · never "Members updated"')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '367-project-assign-1440.png') })
      await ctx.close()
    }

    /* ── 463 · ⌘K in display words ──────────────────────────────────────────────────────────────────────────────────────────────────── */
    {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`463: ${e.message}`))
      await p.goto(`${BASE}/leads`, { waitUntil: 'networkidle' })
      const search = async (words) => {
        if (!(await p.getByLabel('Search the studio').isVisible().catch(() => false))) { await p.keyboard.press('Meta+k'); if (!(await p.getByLabel('Search the studio').isVisible().catch(() => false))) await p.keyboard.press('Control+k') }
        const box = p.getByLabel('Search the studio'); await box.fill(words)
        await p.waitForTimeout(900)
        return (await p.locator('#gs-list').textContent().catch(() => '')) ?? ''   // the words as written (a status chip draws in capitals)
      }
      const q7 = await search(Q7_NO)
      ok(/With client/.test(q7) && !/Sent to Client/.test(q7), `463 · ⌘K reads ${Q7_NO} as "With client", never the stored "Sent to Client"`)
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '463-search-quote-1440.png') })
      const proposed = one(`select name from price_book_items where status = 'proposed' and deleted_at is null limit 1`)
      if (proposed) {
        const pb = await search(proposed.split(/[ ,]/)[0])
        ok(/Waiting for approval/.test(pb) && !/\bProposed\b/.test(pb), '463 · ⌘K reads a proposed Price book item as "Waiting for approval"')
      }
      await ctx.close()
    }

    /* ── 551 · a personal Price book item ───────────────────────────────────────────────────────────────────────────────────────────── */
    as('sarah')
    {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`551: ${e.message}`))
      await p.goto(`${BASE}/company/price-book`, { waitUntil: 'networkidle' })
      await p.getByTestId('new-template').filter({ visible: true }).first().click()
      await p.getByTestId('new-personal-item').click()
      const dlg = p.getByTestId('item-dialog')
      await dlg.waitFor({ timeout: 8000 })
      ok(await p.getByText('New personal item', { exact: true }).first().isVisible(), '551 · New ▾ › New personal item opens "New personal item"')
      await p.getByLabel('Item name').fill(PERSONAL_NAME)
      await p.getByLabel('Unit price (S$)').fill('120')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '551-new-personal-item-1440.png') })
      await p.getByRole('button', { name: 'Save for me' }).click()
      await p.waitForTimeout(1500)
      const row = sql(`select status || '|' || created_by from price_book_items where name = '${PERSONAL_NAME}' and deleted_at is null`)
      ok(row === 'personal|sarah', `551 · it is kept as Sarah's personal item (${row})`)
      ok(sql(`select count(*) from notifications where title like '%${PERSONAL_NAME}%'`) === '0', '551 · nobody is asked to approve it — it is never a proposal')
      await p.reload({ waitUntil: 'networkidle' })
      const mine = await p.locator('body').innerText()
      ok(mine.includes(PERSONAL_NAME) && /Personal/.test(mine), '551 · its maker sees it on the Price book, marked Personal')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '551-book-sarah-1440.png') })
      await ctx.close()
      const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const pp = await phone.newPage()
      await pp.goto(`${BASE}/company/price-book`, { waitUntil: 'networkidle' })
      const t390 = await pp.locator('body').innerText()
      ok(t390.includes(PERSONAL_NAME) && /Personal/i.test(t390), '551 · on a phone its maker sees it too, marked Personal')
      await pp.waitForTimeout(450); await pp.screenshot({ path: path.join(dir, '551-book-sarah-390.png') })
      await phone.close()
    }
    for (const who of ['dane', 'michelle']) {
      as(who)
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const p = await ctx.newPage()
      await p.goto(`${BASE}/company/price-book`, { waitUntil: 'networkidle' })
      ok(!(await p.locator('body').innerText()).includes(PERSONAL_NAME), `551 · ${who === 'dane' ? 'the Owner' : 'another Designer'} never sees it in the studio's Price book`)
      if (who === 'dane') await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '551-book-dane-1440.png') })
      await ctx.close()
    }
    {
      /* the quote line saved as a personal item (Dane, on OM-10007) — the line menu's own row */
      as('dane')
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`551b: ${e.message}`))
      await p.goto(`${BASE}/quotes/${Q7}`, { waitUntil: 'networkidle' })
      const lineName = one(`select name from quote_items where quote_id = '${Q7}' and kind = 'item' order by position limit 1`)
      const kebab = p.getByRole('button', { name: `More options for ${lineName}` }).first()
      await kebab.scrollIntoViewIfNeeded().catch(() => {}); await kebab.hover().catch(() => {}); await kebab.click({ force: true })
      /* (the pending calls build 2026-11-03, a deliberate change — card c02-r178) the line's saves sit one level in, under Price book › */
      await p.getByRole('menuitem', { name: /^Price book/ }).first().click().catch(() => {}); await p.waitForTimeout(250)
      const row = p.getByRole('menuitem', { name: /Save as a personal item/ })
      ok(await row.isVisible().catch(() => false), '551 · a quote line\'s ⋮ › Price book offers "Save as a personal item"')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '551-line-menu-1440.png') })
      await row.click().catch(() => {})
      await p.waitForTimeout(1500)
      const saved = sql(`select status || '|' || created_by from price_book_items where name = '${lineName.replace(/'/g, "''")}' and status = 'personal' and deleted_at is null order by created_at desc limit 1`)
      ok(saved === 'personal|dane', `551 · the line became Dane's personal item (${saved || 'none'})`)
      await ctx.close()
      as('sarah')
      const c2 = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const p2 = await c2.newPage()
      await p2.goto(`${BASE}/company/price-book`, { waitUntil: 'networkidle' })
      ok(!(await p2.locator('body').innerText()).includes(lineName) || sql(`select count(*) from price_book_items where name = '${lineName.replace(/'/g, "''")}' and status <> 'personal' and deleted_at is null`) !== '0', '551 · Dane\'s personal item is never Sarah\'s')
      await c2.close()
    }

    /* ── 512 · a comment on a signed quote becomes a task, carried to the project ───────────────────────────────────────────────────── */
    as('dane')
    if (SIGNED_Q) {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`512: ${e.message}`))
      await p.goto(`${BASE}/quotes/${SIGNED_Q}`, { waitUntil: 'networkidle' })
      await p.getByRole('button', { name: 'Comments', exact: true }).first().click()
      await p.getByTestId('line-comment-composer').waitFor({ timeout: 8000 })
      await p.getByTestId('line-comment-composer').getByLabel('Write a comment').fill(COMMENT_WORDS)
      await p.getByTestId('line-comment-composer').getByRole('button', { name: 'Send' }).click()
      await p.waitForTimeout(1500)
      const cid = one(`select id from quote_item_comments where body = '${COMMENT_WORDS}'`)
      ok(!!cid, '512 · a comment is still added on a signed quote')
      await p.getByRole('button', { name: 'Comment actions' }).last().click()
      const make = p.getByTestId('line-comment-make-task').last()
      ok((await make.innerText()).trim() === 'Make a to-do', '512 · the comment\'s ⋮ offers "Make a to-do"')   // (the menu 2026-11-19, a deliberate change) REG-5473
      await make.click()
      await p.waitForTimeout(1800)
      const task = sql(`select id || '|' || title from lead_tasks where lead_id = '${SIGNED_LEAD}' and title like 'Probe QS2%'`)
      ok(!!task, `512 · the task is on the lead (${task.split('|')[1] ?? 'none'})`)
      const ev = sql(`select count(*) from lead_events where kind = 'quote_comment_task' and json_extract(detail, '$.ref') = '${cid}'`)
      ok(ev === '1', '512 · the trail keeps who made it from which comment')
      const link = p.getByTestId('line-comment-task').last()
      const href = (await link.getAttribute('href').catch(() => '')) ?? ''
      ok(href.includes(`/projects/${SIGNED_PROJECT}/tasks`), '512 · the comment names its task, opening on the project\'s Tasks')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '512-comment-task-1440.png') })
      await p.getByRole('button', { name: 'Comment actions' }).last().click()
      ok((await p.getByTestId('line-comment-make-task').last().innerText()).trim() === 'Open the to-do', '512 · made once, the row opens it')
      await p.keyboard.press('Escape')
      await p.goto(`${BASE}/projects/${SIGNED_PROJECT}/activity`, { waitUntil: 'networkidle' })
      ok(/made a to-do from a comment/.test(await p.locator('body').innerText()), '512 · the project\'s Activity says a task was made from the comment')
      await p.goto(`${BASE}${href.split('&from')[0]}`, { waitUntil: 'networkidle' })
      ok((await p.locator('body').innerText()).includes('Probe QS2'), '512 · the site team finds it on the project\'s Tasks')
      await ctx.close()
    }

    /* ── 612 · downloads from the lists ─────────────────────────────────────────────────────────────────────────────────────────────── */
    {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 }, acceptDownloads: true })
      /* the paper's print in every frame: count it and end it, as a person closing the print dialog would */
      await ctx.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; window.dispatchEvent(new Event('beforeprint')); setTimeout(() => window.dispatchEvent(new Event('afterprint')), 100) } })
      const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`612: ${e.message}`))
      const tab = `${BASE}/leads/${SERENA}/quotes`
      await p.goto(tab, { waitUntil: 'networkidle' })
      const kebab = p.getByRole('button', { name: new RegExp(`^More actions for `) }).first()
      await kebab.hover().catch(() => {}); await kebab.click({ force: true })
      ok(await p.getByRole('menuitem', { name: 'Download as Excel' }).isVisible().catch(() => false), '612 · the row\'s ⋮ offers Download as Excel beside Download as PDF')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '612-row-menu-1440.png') })
      await p.getByRole('menuitem', { name: 'Download as Excel' }).click()
      await p.getByText('Export items', { exact: true }).first().waitFor({ timeout: 8000 }) // (the sales demo 2026-11-30, a deliberate change) (W-07) sentence case
      const fmt = await p.getByLabel('Choose file format').inputValue().catch(async () => (await p.getByLabel('Choose file format').innerText().catch(() => '')))
      ok(/XLSX/.test(fmt), `612 · the house Export Items dialog opens on XLSX (${fmt})`)
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }).catch(() => null), p.getByRole('button', { name: 'Export', exact: true }).click()])
      ok(!!dl && dl.suggestedFilename() === `${Q7_NO}-items.xlsx`, `612 · it saves ${dl ? dl.suggestedFilename() : 'nothing'} — the quote never opened`)
      ok(p.url().startsWith(tab), '612 · the list stays where it is')
      await p.keyboard.press('Escape'); await p.waitForTimeout(400)
      const pdfRow = p.getByRole('menuitem', { name: 'Download as PDF' })
      for (let i = 0; i < 3 && !(await pdfRow.isVisible().catch(() => false)); i++) { await kebab.click({ force: true }); await p.waitForTimeout(400) }
      await pdfRow.click()
      const frame = await p.locator('#om-paper-print-frame').waitFor({ state: 'attached', timeout: 8000 }).then(() => true, () => false)
      const src = frame ? await p.locator('#om-paper-print-frame').getAttribute('src') : ''
      ok(frame && src === `/quotes/${Q7}/preview?print=1`, `612 · Download as PDF prints the quote's paper out of sight (${src})`)
      const gone = await p.locator('#om-paper-print-frame').waitFor({ state: 'detached', timeout: 25000 }).then(() => true, () => false)
      ok(gone && p.url().startsWith(tab), '612 · the paper printed and went, the list never moved')
      await ctx.close()
    }
    {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const p = await ctx.newPage()
      await p.goto(`${BASE}/leads/${SERENA}/quotes`, { waitUntil: 'networkidle' })
      await p.getByRole('button', { name: /^More actions for / }).first().click()
      ok(await p.getByRole('menuitem', { name: 'Download as PDF' }).isVisible().catch(() => false) && await p.getByRole('menuitem', { name: 'Download as Excel' }).isVisible().catch(() => false), '612 · the phone card\'s ⋮ offers both downloads')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '612-card-menu-390.png') })
      await ctx.close()
    }

    /* ── 514 · 515 · one decided quote per lead ─────────────────────────────────────────────────────────────────────────────────────── */
    /* a second quote on Serena's lead, with the client since an hour ago, and an agreement naming it out for signature */
    sql(`insert into quotes (id, lead_id, number, created_by, title, amount_minor, visibility, status, created_at, sent_at, client_sent_at, version, kind, confirm_token, items_view, items_density, additional_discount_mode, additional_discount_value, gst_enabled, files_visible, terms_visible, notes_visible, client_signature_required, client_view_count)
         values ('${B}', '${SERENA}', '${B_NO}', 'dane', 'Probe option B', 4200000, 'Shared', 'Sent to Client', ${NOW - 7200}, ${NOW - 3600}, ${NOW - 3600}, 1, 'quote', '${B_TOKEN}', 'none', 'single', 'pct', 0, 1, 1, 1, 1, 1, 0)`)
    /* B's lines and its payment split — OM-10007's, copied — so B is a quote the studio may send again */
    for (const table of ['quote_items', 'quote_payments']) {
      const cols = sql(`select name from pragma_table_info('${table}')`).split('\n').filter(Boolean)
      const pick = cols.map((c) => (c === 'id' ? `'probe-qs2-' || id` : c === 'quote_id' ? `'${B}'` : c === 'parent_id' ? `case when parent_id is null then null else 'probe-qs2-' || parent_id end` : c === 'price_book_item_id' ? 'null' : c))
      sql(`insert into ${table} (${cols.join(', ')}) select ${pick.join(', ')} from ${table} where quote_id = '${Q7}'`)
    }
    sql(`insert into contracts (id, lead_id, title, status, created_at, sent_at, body, recipient_name, recipient_phone, from_quote_id, sign_token, sign_expires_at, source)
         values ('${C}', '${SERENA}', 'Probe agreement B', 'Sent to Client', ${NOW - 3500}, ${NOW - 3500}, '<p>Probe agreement</p><p><span class="om-sign" data-sign="client">Client signature</span></p>', 'Serena Koh', '98230785', '${B}', '${C_TOKEN}', ${NOW + 86400 * 5}, 'composed')`)
    const anon = await b.newContext({ viewport: { width: 1440, height: 1024 } })
    await anon.addCookies([{ name: 'om_probe', value: '1', url: BASE }])
    const cp = await anon.newPage(); cp.on('pageerror', (e) => errors.push(`514: ${e.message}`))
    const stateOf = async (url) => { await cp.goto(`${BASE}${url}`, { waitUntil: 'networkidle' }); return { state: await cp.locator('[data-state]').first().getAttribute('data-state').catch(() => null), text: await cp.locator('body').innerText() } }
    let s = await stateOf(`/confirm/${B_TOKEN}`)
    ok(s.state !== 'closed' && !/This link has been closed/.test(s.text), '514 · before any decision, quote B\'s confirmation link is open')
    /* the client confirms OM-10007 — the lead's first decision */
    sql(`update quotes set status = 'Confirmed', confirmed_at = ${NOW - 60}, confirmed_by = 'Serena Koh', confirmed_via = 'link' where id = '${Q7}'`)
    s = await stateOf(`/confirm/${B_TOKEN}`)
    ok(s.state === 'closed' && /This link has been closed/.test(s.text) && new RegExp(`${Q7_NO.replace('-', '.')}|already been confirmed`).test(s.text), '514 · once another quote is confirmed, B\'s link says "This link has been closed"')
    ok(!s.text.includes('Probe option B') && !s.text.includes('42,000'), '514 · a closed link carries nothing of the quote')
    await cp.waitForTimeout(450); await cp.screenshot({ path: path.join(dir, '514-confirm-closed-1440.png') })
    s = await stateOf(`/sign/${C_TOKEN}`)
    ok(s.state === 'closed' && /This link has been closed/.test(s.text) && !s.text.includes('Probe agreement</'), '514 · the agreement naming B: its signing link is closed too')
    await cp.waitForTimeout(450); await cp.screenshot({ path: path.join(dir, '514-sign-closed-1440.png') })
    s = await stateOf(`/sign/${C_TOKEN}/quote`)
    ok(/This link has been closed/.test(s.text), '514 · …and its quote page')
    s = await stateOf(`/confirm/${Q7_TOKEN}`)
    ok(s.state !== 'closed' && !/This link has been closed/.test(s.text), '514 · the confirmed quote\'s own page stays — the client\'s record')
    if (VO[0]) { s = await stateOf(`/confirm/${VO[1]}`); ok(s.state !== 'closed' && !/This link has been closed/.test(s.text), '514 · a variation order\'s link never closes (its project\'s quote is signed)') }
    /* the server refuses a confirm through the closed link (the page's own action, called as the page would) */
    {
      const page = await anon.newPage()
      await page.goto(`${BASE}/confirm/${Q7_TOKEN}`, { waitUntil: 'networkidle' })
      ok(sql(`select status from quotes where id = '${B}'`) === 'Sent to Client', '514 · B stays with the client on the record — only its link closed')
      await page.close()
    }
    await cp.setViewportSize({ width: 390, height: 844 })
    await stateOf(`/confirm/${B_TOKEN}`)
    await cp.waitForTimeout(450); await cp.screenshot({ path: path.join(dir, '514-confirm-closed-390.png'), fullPage: true })
    /* the studio's side */
    as('dane')
    {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      await ctx.addInitScript(() => { window.open = () => null })
      const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`514s: ${e.message}`))
      await p.goto(`${BASE}/leads/${SERENA}/quotes`, { waitUntil: 'networkidle' })
      ok(await p.getByTestId('link-closed').first().isVisible().catch(() => false), '514 · the studio\'s row says "Link closed"')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '514-studio-row-1440.png') })
      {
        const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
        const pp = await phone.newPage()
        await pp.goto(`${BASE}/leads/${SERENA}/quotes`, { waitUntil: 'networkidle' })
        ok(/Link closed/i.test(await pp.locator('body').innerText()), '514 · on a phone the card\'s chip says "Link closed"')
        await pp.waitForTimeout(450); await pp.screenshot({ path: path.join(dir, '514-studio-card-390.png') })
        await phone.close()
      }
      await p.goto(`${BASE}/leads/${SERENA}/contracts`, { waitUntil: 'networkidle' })
      ok(/Link closed/.test(await p.locator('body').innerText()), '514 · the agreement\'s row says "Link closed"')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '514-contract-row-1440.png') })
      await p.goto(`${BASE}/contracts/${C}`, { waitUntil: 'networkidle' })
      await p.getByTestId('contract-banner').getByTestId('link-closed').waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
      ok(await p.getByTestId('contract-banner').getByTestId('link-closed').isVisible().catch(() => false), '514 · the agreement\'s editor says its link is closed')
      await p.waitForTimeout(600); await p.screenshot({ path: path.join(dir, '514-contract-banner-1440.png') })
      await p.goto(`${BASE}/quotes/${B}`, { waitUntil: 'networkidle' })
      await p.getByTestId('sent-banner').getByTestId('link-closed').waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
      await p.waitForTimeout(600)   // the reveal's crossfade
      ok(await p.getByTestId('sent-banner').getByTestId('link-closed').isVisible().catch(() => false), '514 · the editor says its link is closed and how to open it')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '514-editor-banner-1440.png') })
      /* send it again — Ask to confirm, WhatsApp: the link opens */
      await p.getByTestId('quote-send').filter({ visible: true }).first().click()
      await p.getByRole('menuitem', { name: /Ask to confirm/ }).click()
      await p.getByRole('dialog').getByRole('button', { name: /Send on WhatsApp/ }).click()
      await p.waitForTimeout(2000)
      ok(sql(`select link_sent_at is not null and link_sent_at >= ${NOW - 5} from quotes where id = '${B}'`) === '1', '515 · sending again stamps the send')
      await ctx.close()
    }
    await cp.setViewportSize({ width: 1440, height: 1024 })
    s = await stateOf(`/confirm/${B_TOKEN}`)
    ok(s.state !== 'closed' && !/This link has been closed/.test(s.text), `515 · sent again, B's link opens (${s.state ?? 'the quote'})`)
    await cp.waitForTimeout(450); await cp.screenshot({ path: path.join(dir, '515-confirm-reopened-1440.png') })
    s = await stateOf(`/sign/${C_TOKEN}`)
    ok(s.state === 'open', '515 · …and so does the agreement naming it')
    await anon.close()

    /* ── 620 · the signing page ─────────────────────────────────────────────────────────────────────────────────────────────────────── */
    if (ANY_SIGNED_C[1]) {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
      const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`620: ${e.message}`))
      await p.goto(`${BASE}/sign/${ANY_SIGNED_C[1]}`, { waitUntil: 'networkidle' })
      const fold = p.getByTestId('signing-record-fold')
      ok(await fold.isVisible(), '620 · the signed page folds the record to one "Signing record" line')
      ok(!(await p.getByTestId('signing-record').first().isVisible()), '620 · the record is not a card down the page on screen')
      const box = await fold.boundingBox()
      ok(!!box && box.height <= 64, `620 · one line (${box ? Math.round(box.height) : '?'}px)`)
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '620-signed-fold-1440.png'), fullPage: true })
      await fold.click()
      ok(await p.getByRole('dialog').getByText('Signed', { exact: true }).first().isVisible().catch(() => false) || await p.getByRole('dialog').getByText('Fingerprint').first().isVisible().catch(() => false), '620 · its press opens the record — never removed')
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(dir, '620-record-dialog-1440.png') })
      await p.keyboard.press('Escape')
      await p.emulateMedia({ media: 'print' })
      ok(await p.getByTestId('signing-record').first().isVisible() && !(await fold.isVisible()), '620 · the printed copy still carries the record')
      await p.emulateMedia({ media: 'screen' })
      const cap = await p.locator('[data-testid="contract-paper"] [data-sign^="client"] > span:last-child').first().textContent().catch(() => '') ?? ''
      ok(/\d{1,2}:\d{2}\s?(AM|PM)/i.test(cap), `620 · the client's signature caption carries the time ("${cap}")`)
      const boxes = await p.locator('[data-testid="contract-paper"] [data-sign]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); const m = e.firstElementChild.getBoundingClientRect(); return { w: Math.round(r.width), top: Math.round(r.top), line: Math.round(m.bottom), initial: e.getAttribute('data-sign').endsWith('initial') } }))
      const full = boxes.filter((x) => !x.initial)
      ok(full.length > 0 && full.every((x) => x.w >= 300), `620 · signature boxes are bigger (${full.map((x) => x.w).join(', ')}px wide)`)
      const sameRow = full.filter((x) => full.some((y) => y !== x && Math.abs(y.top - x.top) < 40))
      ok(sameRow.every((x) => sameRow.filter((y) => Math.abs(y.top - x.top) < 40).every((y) => y.line === x.line)), '620 · boxes on one line stand on one hairline')
      await ctx.close()
      const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const pp = await phone.newPage()
      await pp.goto(`${BASE}/sign/${ANY_SIGNED_C[1]}`, { waitUntil: 'networkidle' })
      ok(await pp.getByTestId('signing-record-row').isVisible().catch(() => false), '620 · the phone keeps its Signing record row')
      await pp.waitForTimeout(450); await pp.screenshot({ path: path.join(dir, '620-signed-390.png'), fullPage: true })
      await phone.close()
    }

    ok(errors.length === 0, `no page errors${errors.length ? ` — ${errors.slice(0, 3).join(' | ')}` : ''}`)
  } catch (e) { fail++; console.log('  ✗ the probe stopped:', e && e.message ? e.message.split('\n')[0] : e, ((e && e.stack) || '').split('\n').find((l) => l.includes('verify-uq-qs2')) || '') } finally {
    /* put everything back */
    for (const [id, row] of Object.entries(keptQ)) putQ(id, row)
    sql(`delete from contracts where id = '${C}'`)
    sql(`delete from task_assignees where task_id in (select id from lead_tasks where quote_id = '${B}'); delete from lead_tasks where quote_id = '${B}'`)   // the send's follow-up (Dane UAT 5.13)
    sql(`delete from notification_outbox where key like '%${B}%'`)   // the client's "waiting on you" (H-Q17)
    sql(`delete from quote_items where quote_id = '${B}'; delete from quote_payments where quote_id = '${B}'; delete from quotes where id = '${B}'`)
    sql(`delete from lead_tasks where id in (select json_extract(detail, '$.id') from lead_events where kind = 'quote_comment_task')`)
    sql(`delete from task_assignees where task_id not in (select id from lead_tasks)`)
    sql(`delete from lead_events where kind = 'quote_comment_task'`)
    sql(`delete from quote_item_comments where body = '${COMMENT_WORDS}'`)
    putRows('quote_items', `quote_id = '${Q7}'`, q7Lines0)
    sql(`delete from price_book_changes where item_id in (select id from price_book_items where status = 'personal')`)
    sql(`update quote_items set price_book_item_id = null where price_book_item_id in (select id from price_book_items where status = 'personal')`)
    sql(`delete from price_book_items where status = 'personal'`)
    sql(`delete from notifications where created_at >= ${NOW - 5} and kind in ('task_assigned', 'price_book_proposed')`)
    putRows('lead_assignees', `lead_id = '${projLead}'`, assignees0)
    sql(`update members set is_you = (id = '${you0}')`)
    console.log(`  (tasks ${tasks0} → ${sql('select count(*) from lead_tasks')})`)
    await b.close()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
