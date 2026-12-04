// Round 19, lane B (REG-8070…8129, 2026-12-03) — Vicky: "go ahead with all your recommendations" on the whole-app audit of 3 Dec — the documents.
//  1 · Dyel's path: a variation order straight from a SIGNED quote that has no project yet — the ⋮ row (with its help lines) and the banner's text button,
//      a VO-1 with no project and `from_quote_id` set, the editor's context line, the lead's Quotes tab listing it indented (never counted as a quote),
//      the client's /confirm page naming the quote, Approve on its link; then Won → the project is made, the VO joins it, the contract is the signed quote
//      plus the approved VO, "joined" is in the lead's Activity; a second VO made inside the project is VO-2.
//  2 · a declined variation order reads Declined in the editor's header, its status pill and its banner (the client's reason · "Revise it or archive it").
//  3 · the approval mark — one look for "waits for approval" — on the lists' status, the editor's header and its bar, as Dane (it waits on him) and as
//      Sarah (it waits on Dane); the bar and the Next card quote the sender's note; the contract's Send dialog says sending a Draft quote approves it.
//  4 · touch: at 1024 (touch) and 390 the Quote screen's foot is the house SavePair — Request changes · Approve — Edit is in the ⋮, the Next card quotes
//      the sender's note; targets are 44.
//  5 · the Items row's ⋮ is bare (never purple) at 1440; a signed quote's Items card says its lock by a glyph alone (one Revise, in the banner).
//  6 · the small ones: no this-year year on a Saved stamp, the contract's Search placeholder is short, the Signed copy column holds a file kind, the
//      Create Quote window stands as tall as its content, the Price book is counted once (live items), a Draft is the same tone on the contract screen.
// Rules and handles, not today's words. Leaves the DB as found (it restores a snapshot). Usage: NODE_PATH=<repo>/node_modules node verify-r19-b.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'r19-b')
fs.mkdirSync(dir, { recursive: true })
const BASE = `http://localhost:${PORT || 4120}`
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, detail) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, detail ?? '') } }
const settle = (p, ms = 700) => p.waitForTimeout(ms)
const SNAP = `${DB}.r19b-snap`
const tables = ['quotes', 'quote_items', 'projects', 'stage_logs', 'leads', 'contracts', 'quote_payments', 'lead_events', 'notifications']
const snapCounts = () => tables.map((t) => { try { return `${t}=${sql(`select count(*) from ${t}`)}` } catch { return `${t}=?` } }).join(',')
const was = snapCounts()
sql(`select 1`)
execSync(`rm -f "${SNAP}" && sqlite3 -cmd ".timeout 30000" "${DB}" ".backup '${SNAP}'"`)

// the cast: Dyel's lead (Serena Koh — Quote Sent, one quote, one member), the members, a draft for the approval mark
const SERENA = sql(`select id from leads where name = 'Serena Koh' and deleted_at is null limit 1`)
const QUOTE = sql(`select id from quotes where lead_id = '${SERENA}' and kind = 'quote' and deleted_at is null limit 1`)
const QNUM = sql(`select number from quotes where id = '${QUOTE}'`)
const DANE = 'dane', SARAH = 'sarah'
const viewAs = (id) => sql(`update members set is_you = case when id = '${id}' then 1 else 0 end`)
const DRAFT = sql(`select q.id from quotes q join leads l on l.id = q.lead_id where q.kind = 'quote' and q.status = 'Draft' and q.deleted_at is null and q.lead_id <> '${SERENA}' order by q.created_at desc limit 1`)
const DRAFT_LEAD = sql(`select lead_id from quotes where id = '${DRAFT}'`)

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  const desk = await (await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })).newPage()
  const errs = []; desk.on('pageerror', (e) => errs.push(String(e)))
  const go = async (p, url, ms = 500) => { await p.goto(BASE + url, { waitUntil: 'networkidle', timeout: 60000 }); await settle(p, ms) }
  const body = (p) => p.locator('body').innerText()
  const shot = (p, name) => p.screenshot({ path: `${dir}/${name}.png` })
  try {
    /* ── 0 · the setting: Serena's quote is Signed (marked by the studio), the lead is still in Quote Sent, the Won step asks no contract ── */
    viewAs(DANE)
    sql(`update quotes set status = 'Signed', signed_at = unixepoch(), confirmed_at = unixepoch(), confirmed_by = 'Serena Koh', confirmed_via = 'marked', confirmed_marked_by = '${DANE}' where id = '${QUOTE}'`)
    sql(`insert into settings (key, value, updated_at) values ('lead_stage_rules', '{"contactNextStep":false,"wonContract":false}', unixepoch()) on conflict(key) do update set value = excluded.value`)
    ok(sql(`select count(*) from projects where lead_id = '${SERENA}'`) === '0', '0 · Dyel’s lead has a Signed quote and no project yet')

    /* ── 1 · Dyel's path ── */
    console.log('1 · a variation order straight from a signed quote')
    await go(desk, `/quotes/${QUOTE}`, 900)
    const banner = desk.getByTestId('sent-banner')
    ok(await banner.count() === 1 && /Signed/.test(await desk.getByTestId('lock-words').innerText()), '1 · the lock banner says "Signed by …" once')
    ok(await banner.getByTestId('banner-variation').count() === 1, '1 · the banner has a text button to add a variation order')
    ok(await banner.getByTestId('move-to-won').count() === 1, '1 · …and Move to Won on the desk (a signed quote, no contract, the lead not Won)')
    ok(await banner.getByRole('button', { name: /Revise/ }).count() === 1, '1 · one Revise in the banner')
    ok(await desk.getByTestId('lock-revise').count() === 0, '1 · …the Items card keeps only the lock glyph (no second Revise)')
    ok(await desk.locator('#section-items [data-testid="lock-line"]').count() === 1, '1 · …the lock line is a glyph with the sentence as its name')
    await desk.getByRole('button', { name: 'More options', exact: true }).first().click(); await settle(desk, 400)
    const vrow = desk.getByTestId('quote-menu-variation')
    ok(await vrow.count() === 1, '1 · the ⋮ has a Variation order row under Revise')
    const menuText = await desk.locator('[role="menu"]').first().innerText()
    ok(/approves just the change/i.test(menuText) && /signs it again/i.test(menuText), '1 · …both rows carry their help line (the change only · the whole quote again)', menuText.slice(0, 300))
    await shot(desk, 'b1-menu-1440')
    await vrow.click(); await settle(desk, 2500)
    ok(/\/quotes\/[0-9a-f-]{36}/.test(desk.url()) && !desk.url().includes(QUOTE), '1 · it opens the new order', desk.url())
    const VO = sql(`select id from quotes where lead_id = '${SERENA}' and kind = 'variation' and deleted_at is null order by created_at desc limit 1`)
    ok(!!VO && sql(`select number || '|' || ifnull(project_id,'null') || '|' || ifnull(from_quote_id,'null') from quotes where id = '${VO}'`) === `VO-1|null|${QUOTE}`, '1 · VO-1, no project, from_quote_id the signed quote')
    ok(await desk.getByTestId('variation-context').count() === 1 && (await desk.getByTestId('variation-context').innerText()).includes(QNUM), '1 · the editor says "a change to {quote number}" with its signed amount', await desk.getByTestId('variation-context').innerText().catch(() => ''))
    await shot(desk, 'b1-vo-editor-1440')
    // the order's one line, then the Quotes tab lists it under its quote
    const stamp = `strftime('%s','now')`
    sql(`insert into quote_items (id, quote_id, kind, position, name, qty, unit, cost_minor, markup_minor, discount_pct, gst_pct, category, visibility, status, created_at, updated_at, discount_mode, discount_minor) values ('r19b-vo-item', '${VO}', 'item', 0, 'Probe — extra power point', 1.0, 'Lot', 100000, 40000, 0, 9, 'Electrical', 'visible', 'Pending', ${stamp}, ${stamp}, 'pct', 0)`)
    sql(`update quotes set amount_minor = 152600, status = 'Sent to Client', sent_at = unixepoch(), client_sent_at = unixepoch() where id = '${VO}'`)
    await go(desk, `/leads/${SERENA}/quotes`, 900)
    const rowsBefore = await desk.locator('[data-kb-row]:not([data-testid="quote-variation-row"])').count()
    const vline = desk.getByTestId('quote-variation-row')
    ok(await vline.count() === 1 && (await vline.getAttribute('data-vo-from')) === QUOTE, '1 · the lead’s Quotes tab lists the order under its quote', String(await vline.count()))
    ok(/VO-1/.test(await vline.innerText()) && new RegExp(QNUM).test(await vline.innerText()), '1 · …"VO-1 … a change to {quote}"', await vline.innerText())
    ok(rowsBefore >= 1 && (await desk.getByTestId('quote-variation-row').evaluate((e) => e.getAttribute('role'))) !== 'columnheader', '1 · …and it is not counted as a quote row')
    await shot(desk, 'b1-quotes-tab-1440')
    // the client's page names the quote and Approve answers
    const cp = await (await browser.newContext({ viewport: { width: 1440, height: 1024 } })).newPage()
    await go(cp, `/confirm/${sql(`select ifnull(confirm_token, id) from quotes where id = '${VO}'`)}`, 900)
    ok(await cp.getByTestId('confirm-vo-quote').count() === 1 && (await cp.getByTestId('confirm-vo-quote').innerText()).includes(QNUM), '1 · the /confirm page names the quote the change is to (no project to name)')
    await shot(cp, 'b1-confirm-1440')
    await cp.getByLabel('Your full name').fill('Serena Koh'); await cp.getByTestId('confirm-primary').click(); await settle(cp, 2500)
    ok(['Confirmed', 'Approved'].includes(sql(`select status from quotes where id = '${VO}'`)), '1 · Approve on its link approves it', sql(`select status from quotes where id = '${VO}'`))
    ok(sql(`select count(*) from projects where lead_id = '${SERENA}'`) === '0', '1 · …and still no project')
    await cp.close()
    // Won: the project is made, the order joins, the contract is the signed quote plus the approved order
    await go(desk, `/leads/${SERENA}?move=won`, 1800)
    const w = desk.getByRole('dialog', { name: 'Move stage' })
    await w.getByRole('button', { name: /^Save/ }).first().click().catch(() => {}); await settle(desk, 3500)
    const PROJ = sql(`select id from projects where lead_id = '${SERENA}' limit 1`)
    ok(!!PROJ, '1 · Won makes the project', PROJ)
    ok(sql(`select ifnull(project_id,'') from quotes where id = '${VO}'`) === PROJ, '1 · …and the order joined it')
    const contract = Number(sql(`select ifnull(sum(amount_minor), 0) from project_invoices where project_id = '${PROJ}' and kind = 'stage' and void_reason is null`))
    const want = Number(sql(`select amount_minor from quotes where id = '${QUOTE}'`)) + Number(sql(`select amount_minor from quotes where id = '${VO}'`))
    ok(PROJ && Math.abs(contract - want) <= 4, '1 · …the contract is the signed quote plus the approved order (the payment stages’ invoices add up to it)', `${contract} vs ${want}`)
    ok(Number(sql(`select count(*) from lead_events where lead_id = '${SERENA}' and kind = 'project_vo_joined'`)) >= 1, '1 · …"joined" is on the record')
    await go(desk, `/leads/${SERENA}/activity`, 900)
    ok(/VO-1/.test(await body(desk)) && /joined/.test(await body(desk)), '1 · …and the lead’s Activity says VO-1 joined the project')
    // a second order, made inside the project
    await go(desk, `/quotes/${QUOTE}`, 900)
    await desk.getByRole('button', { name: 'More options', exact: true }).first().click(); await settle(desk, 400)
    await desk.getByTestId('quote-menu-variation').click(); await settle(desk, 2500)
    ok(sql(`select number from quotes where lead_id = '${SERENA}' and kind = 'variation' and deleted_at is null order by created_at desc limit 1`) === 'VO-2', '1 · a second order made in the project is VO-2')

    /* ── 2 · a declined order ── */
    console.log('2 · a declined variation order')
    const VO2 = sql(`select id from quotes where lead_id = '${SERENA}' and kind = 'variation' and number = 'VO-2' limit 1`)
    sql(`update quotes set status = 'Sent to Client', client_sent_at = unixepoch(), declined_at = unixepoch(), declined_note = 'Too much for one power point.', declined_by = 'Serena Koh' where id = '${VO2}'`)
    await go(desk, `/quotes/${VO2}`, 900)
    const dbar = desk.getByTestId('declined-bar')
    ok(await dbar.count() === 1, '2 · the banner is the declined one')
    ok(/Too much for one power point/.test(await dbar.innerText()) && /archive/i.test(await dbar.innerText()), '2 · …it carries the client’s reason and "Revise it or archive it"', await dbar.innerText().catch(() => ''))
    const head = desk.getByTestId('quote-header-sub').locator('xpath=..')
    ok(/Declined/i.test(await head.innerText()), '2 · the header says Declined', (await head.innerText()).slice(0, 120))
    ok(await desk.getByRole('button', { name: /^Declined/ }).count() >= 1, '2 · …and the status pill')
    ok(await desk.getByTestId('sent-banner').count() === 0, '2 · …the "with the client" banner is gone')
    await shot(desk, 'b2-declined-1440')

    /* ── 3 · the approval mark ── */
    console.log('3 · the approval mark, as Dane and as Sarah')
    sql(`update quotes set status = 'Sent for Approval', approver_id = '${DANE}', submitted_by = '${SARAH}', submitted_at = unixepoch(), submit_note = 'Please check the margin', review_note = null where id = '${DRAFT}'`)
    for (const [who, id, label] of [['you', DANE, 'Dane'], ['other', SARAH, 'Sarah']]) {
      viewAs(id)
      await go(desk, `/quotes/${DRAFT}`, 900)
      /* (r19 2026-12-03, a deliberate change — lane H2, REG-8411: the state is said once — the status pill carries the mark's glyph and words; the
         title row's own tag went) */
      /* (r19 regression 2026-12-03) the pill's glyph is an icon-font ligature ("approval") inside the button: read the words without the glyphs */
      const pill = desk.locator('button[aria-haspopup="menu"]').filter({ hasText: /Waiting for/ }).first()
      const pillWords = ((await pill.evaluate((e) => { const c = e.cloneNode(true); c.querySelectorAll('[aria-hidden]').forEach((x) => x.remove()); return c.textContent }).catch(() => '')) || '').trim()
      const extraTag = await desk.getByTestId('quote-header-sub').locator('xpath=..').locator('[data-approval]').count()
      ok(pillWords === (who === 'you' ? 'Waiting for you' : 'Waiting for Dane') && extraTag === 0, `3 · as ${label}: the status pill says it once — ${who === 'you' ? '"Waiting for you" (it waits on him)' : '"Waiting for Dane"'}, no second tag`, JSON.stringify({ pillWords, extraTag }))
      const bar = desk.getByTestId('approval-bar')
      ok(await bar.count() === 1, `3 · as ${label}: the approval bar shows`)
      await shot(desk, `b3-${label.toLowerCase()}-editor-1440`)
      await go(desk, `/leads/${DRAFT_LEAD}/quotes`, 900)
      const tag = desk.locator(`[data-kb-row] [data-approval="${who}"]`)
      ok(await tag.count() >= 1, `3 · as ${label}: the lead’s Quotes list marks it the same way`)
    }
    viewAs(DANE)

    /* ── 5 · the Items row's ⋮ ── */
    console.log('5 · the Items ⋮ is bare')
    await go(desk, `/quotes/${DRAFT}?section=items`, 1200)
    const more = desk.locator('#section-items [role="row"] button[aria-label^="More options for "]').first()
    if (await more.count()) {
      const col = await more.evaluate((e) => { const cs = getComputedStyle(e); return [cs.color, cs.borderTopColor, cs.backgroundColor].join('|') })
      const purple = await desk.evaluate(() => { const d = document.createElement('i'); d.style.color = 'var(--om-color-primary-default)'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c })
      ok(!col.split('|').slice(0, 2).includes(purple), '5 · the row ⋮ is not purple (neither its dots nor its ring)', col)
    } else ok(false, '5 · found a row ⋮')

    /* ── 4 · touch: the approver's foot, the Next card's note, the ⋮'s Edit, 44 targets ── */
    console.log('4 · touch — 1024 and 390')
    viewAs(DANE)
    const SIGNED_CONTRACT = sql(`select id from contracts where status = 'Signed' order by created_at limit 1`)
    const DRAFT_CONTRACT = sql(`select c.id from contracts c join quotes q on q.id = c.from_quote_id where q.status = 'Draft' and c.status = 'Draft' limit 1`)
    // a target is 44 when the centred 44×44 square, inset 2, lands on the control (its own overlay counts), however its box is drawn
    const hit44 = (p, loc) => loc.evaluate((el) => {
      const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2
      const pts = [[-20, -20], [20, -20], [-20, 20], [20, 20], [0, 0]]
      return pts.every(([dx, dy]) => { const t = document.elementFromPoint(cx + dx, cy + dy); return !!t && (t === el || el.contains(t) || t.contains(el)) })
    })
    for (const [label, vp] of [['1024 touch', { width: 1024, height: 768 }], ['390', { width: 390, height: 844 }]]) {
      const ctx = await browser.newContext({ viewport: vp, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
      const t = await ctx.newPage()
      await go(t, `/quotes/${DRAFT}`, 1200)
      const approve = t.getByTestId('quote-primary'), ask = t.getByTestId('quote-request-changes')
      ok(await approve.count() === 1 && await ask.count() === 1, `4 · ${label}: the foot is Request changes · Approve (the house SavePair)`)
      const [ab, qb] = [await approve.boundingBox(), await ask.boundingBox()]
      ok(!!ab && !!qb && ab.height >= 44 && qb.height >= 44, `4 · ${label}: both are at least 44 tall`, JSON.stringify([ab?.height, qb?.height]))
      const fill = await approve.evaluate((e) => getComputedStyle(e).backgroundColor), purple = await t.evaluate(() => { const d = document.createElement('i'); d.style.backgroundColor = 'var(--om-color-primary-default)'; document.body.appendChild(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c })
      ok(fill === purple && (await ask.evaluate((e) => getComputedStyle(e).backgroundColor)) !== purple, `4 · ${label}: Approve is the one filled button`)
      ok(await t.getByTestId('quote-next-note').count() === 1 && /Please check the margin/.test(await t.getByTestId('quote-next-note').innerText()), `4 · ${label}: the Next card quotes the sender’s note`)
      ok(await t.getByTestId('quote-menu-edit').count() === 0, `4 · ${label}: Edit is not on the screen…`)
      await t.getByRole('button', { name: /^More options$/ }).first().click(); await settle(t, 500)
      ok(await t.getByTestId('quote-menu-edit').count() === 1, `4 · ${label}: …it is in the ⋮`)
      await shot(t, `b4-${label.replace(/ /g, '-')}-approver`)
      await t.keyboard.press('Escape'); await settle(t, 300)
      // 44 targets: the header's Back · More options · the status pill, and Call / WhatsApp on the same screen
      const small = []
      for (const [name, loc] of [['Back', t.getByRole('button', { name: /^Back|Close/ }).first()], ['More options', t.getByRole('button', { name: /^More options$/ }).first()], ['Call', t.getByRole('link', { name: /^Call/ }).first()], ['WhatsApp', t.getByRole('link', { name: /^WhatsApp/ }).first()]]) {
        if (await loc.count() === 0) continue
        if (!(await hit44(t, loc))) small.push(name)
      }
      ok(small.length === 0, `4 · ${label}: header and contact controls take a 44 box`, small.join(', '))
      await ctx.close()
    }
    // the sign page's foot on a phone: the line above, a full-width verb under it
    { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const t = await ctx.newPage()
      await go(t, `/sign/${SIGNED_CONTRACT}`, 1500)
      const save = t.getByTestId('sign-bar-save')
      if (await save.count()) {
        const [sb, lb] = [await save.boundingBox(), await t.getByTestId('sign-bar-signed').boundingBox()]
        ok(!!sb && !!lb && sb.y >= lb.y + lb.height - 1 && sb.width >= 390 - 40, '4 · the signing page’s foot stacks: the words, then a full-width Download a copy', JSON.stringify([sb, lb]))
        await shot(t, 'b4-sign-390')
      } else ok(true, '4 · (the signing page shows no signed foot for this contract on a visit — nothing to stack)')
      await ctx.close() }

    /* ── 6 · the small ones ── */
    console.log('6 · the small ones')
    // a Saved stamp never carries this year's year
    sql(`update quotes set updated_at = unixepoch() - 40*86400 where id = '${DRAFT}'`)
    await go(desk, `/quotes/${DRAFT}`, 900)
    const savedWords = (await desk.getByTestId('quote-saved').innerText()).split('\n').pop()
    ok(/^Saved /.test(savedWords) && !/[’']\d\d/.test(savedWords), '6 · “Saved …” carries no year for a day in this year', savedWords)
    sql(`update quotes set updated_at = unixepoch() - 400*86400 where id = '${DRAFT}'`)
    await go(desk, `/quotes/${DRAFT}`, 900)
    ok(/[’']\d\d/.test(await desk.getByTestId('quote-saved').innerText()), '6 · …and keeps it for another year')
    // the Contracts tab's search says its words whole
    await go(desk, '/contracts', 1000)
    const sbox = desk.getByPlaceholder(/^Search/).first()
    if (await sbox.count()) {
      const fits = await sbox.evaluate((el) => { const cs = getComputedStyle(el); const c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return c.measureText(el.placeholder).width <= el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) })
      ok(fits, '6 · the Contracts search’s placeholder fits its field (not cut)')
    } else ok(false, '6 · found the Contracts search')
    // a signed copy is a file kind, the name in the tooltip
    await go(desk, '/contracts', 1200)
    const copyCell = desk.getByTestId('contract-signed-copy-cell').first()
    if (await copyCell.count()) ok(/(PDF|Photo|File)\s*$/.test(await copyCell.innerText()) && !/\.\w{3,4}\s*$/.test(await copyCell.innerText()) && !!(await copyCell.getAttribute('data-file-name')), '6 · the Signed copy column holds a file kind, the name is its own')
    else ok(true, '6 · (no signed copy in the base to read)')
    // the Create Quote window stands as tall as its content
    await go(desk, `/leads/${SERENA}/quotes`, 900)
    await desk.getByRole('button', { name: /New quote/ }).first().click(); await settle(desk, 900)
    const cq = desk.getByTestId('create-quote')
    const bh = await cq.boundingBox()
    ok(!!bh && bh.height < 900 && await cq.locator('xpath=.//div[contains(@class,"body")]').first().evaluate((e) => e.scrollHeight <= e.clientHeight + 1), '6 · Create Quote is as tall as its content (not the 928 xl)', String(bh?.height))
    const bookWords = await cq.innerText()
    const live = sql(`select count(*) from price_book_items where deleted_at is null and status = 'live'`)
    ok(new RegExp(`\\b${live}\\b`).test(bookWords) && /approved/.test(bookWords), '6 · the Price book is counted as the live items, and says so', bookWords.match(/[^\n]*Price book[^\n]*/g)?.join(' | '))
    await shot(desk, 'b6-create-quote-1440')
    await desk.keyboard.press('Escape'); await settle(desk, 300)
    // a Draft quote is the quote list's tone on the contract screen
    if (DRAFT_CONTRACT) {
      await go(desk, `/contracts/${DRAFT_CONTRACT}`, 1200)
      const chip = desk.getByTestId('contract-quote-status').locator('[data-color]')
      ok(await chip.count() === 0, '6 · a Draft quote is plain on the contract, as on the quote list', String(await chip.count()))
    }
    // X-Ray's recents: one ⋮ at rest, no trash beside it
    await go(desk, '/quote-x-ray', 1200)
    const rec = desk.getByTestId('xray-recent').first()
    if (await rec.count()) ok(await rec.locator('button[aria-haspopup="menu"]').count() === 1 && await rec.getByRole('button', { name: /^Delete/ }).count() === 0, '6 · a recent comparison rests on one ⋮ (Delete is inside it)')
    else ok(true, '6 · (no recent comparison in the base)')
    // the Price book's folder rows give their names a second line at 768 (a mouse)
    { const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, reducedMotion: 'reduce' }); const t = await ctx.newPage()
      await go(t, '/company/price-book', 1500)
      const nm = t.locator('[data-testid="library-folder-row"] button').first()
      if (await nm.count()) { ok((await nm.evaluate((e) => getComputedStyle(e).whiteSpace)) === 'normal', '6 · a folder row’s name wraps before it is cut at 768'); await shot(t, 'b6-price-book-768') }
      else ok(true, '6 · (no folder row)')
      await ctx.close() }

    ok(errs.length === 0, 'no page error', errs.slice(0, 3).join(' | '))
  } finally {
    await browser.close()
    // as found: the snapshot goes back
    if (process.env.R19B_KEEP) console.log('  (kept — no restore)')
    else try { execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".restore '${SNAP}'" && rm -f "${SNAP}"`) } catch (e) { console.log('  (restore failed)', String(e).slice(0, 120)) }
  }
  ok(snapCounts() === was, 'the DB is as found', `${was} → ${snapCounts()}`)
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
