// Round 16 (the sales demo 2026-11-30) · lane Q — quotes, contracts, signing, Quote X-Ray. One ok() per audit row, asserting the RULE and the handle.
// Usage: NODE_PATH=$PWD/node_modules node design-source/verify/sales-demo-2026-11-30/verify-sd-q.cjs <port> <db> <shots>
// Writes only to the scratch db it is given and puts every row back (status, line, template, ledger, balances, quotes made).
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const fs = require('fs'), path = require('path')
const [,, PORT, DB, SHOTS] = process.argv
const BASE = `http://localhost:${PORT}`
const REPO = path.join(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`) }
const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8')
const code = (f) => src(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1')   // the words a person reads, not the comments
const dismiss = async (pg) => { for (const t of ['Got it', 'Not now']) { const b = pg.getByRole('button', { name: t }).first(); if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}) } }
const go = async (pg, p) => { await pg.goto(BASE + p, { waitUntil: 'networkidle' }); await dismiss(pg) }
const transparent = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e).backgroundColor; return c === 'rgba(0, 0, 0, 0)' || c === 'transparent' })
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 }, permissions: ['clipboard-read', 'clipboard-write'] })
  const p = await desk.newPage()
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  const id = (n) => sql(`select id from quotes where number='${n}'`)
  const draftQ = id('OM-10001'), sentQ = id('OM-10007'), signedQ = id('OM-10009')
  const before = {
    quotes: sql(`select group_concat(id) from quotes`), comps: sql(`select group_concat(id) from quote_comparisons`),
    ledger: sql(`select group_concat(id) from credit_ledger`), bal: sql(`select plan_credits||'|'||topup_credits from studio_credit_balances`),
    q1: sql(`select status from quotes where id='${draftQ}'`), item: sql(`select discount_pct||'|'||optional from quote_items where id='0b45db98-59bf-497f-aba3-a4df4b0a1a9f'`),
    opt: sql(`select optional from quote_items where id='881f0f61-e160-4bf1-a7e3-96ac9b93483e'`),
    sent: sql(`select status||'|'||ifnull(confirmed_at,'')||'|'||ifnull(confirmed_by,'')||'|'||ifnull(confirmed_via,'') from quotes where id='${sentQ}'`),
    add: sql(`select additional_discount_mode||'|'||additional_discount_value from quotes where id='${draftQ}'`),
    contract: sql(`select status from contracts where id='81463786-769d-42aa-b226-192081cfd6e6'`),
  }
  const restore = () => {
    sql(`update quotes set status='${before.q1}' where id='${draftQ}'`)
    sql(`update quote_items set discount_pct=${before.item.split('|')[0]} where id='0b45db98-59bf-497f-aba3-a4df4b0a1a9f'`)
    sql(`update quote_items set optional=${before.opt} where id='881f0f61-e160-4bf1-a7e3-96ac9b93483e'`)
    const [st, at, by, via] = before.sent.split('|')
    sql(`update quotes set status='${st}', confirmed_at=${at || 'null'}, confirmed_by=${by ? `'${by}'` : 'null'}, confirmed_via=${via ? `'${via}'` : 'null'} where id='${sentQ}'`)
    const [mode, val] = before.add.split('|'); sql(`update quotes set additional_discount_mode='${mode}', additional_discount_value=${val} where id='${draftQ}'`)
    const keepQ = before.quotes.split(',').map((x) => `'${x}'`).join(',')
    for (const t of sql(`select id from quotes where id not in (${keepQ})`).split('\n').filter(Boolean)) { sql(`delete from quote_items where quote_id='${t}'`); sql(`delete from quotes where id='${t}'`) }
    sql(`delete from quote_comparisons where id not in (${before.comps.split(',').map((x) => `'${x}'`).join(',')})`)
    sql(`delete from credit_ledger where id not in (${before.ledger.split(',').map((x) => `'${x}'`).join(',')})`)
    const [pc, tc] = before.bal.split('|'); sql(`update studio_credit_balances set plan_credits=${pc}, topup_credits=${tc}`)
  }
  try {
    // ── Q4 · Q23 — the editor's status menu on a Signed quote
    await go(p, `/quotes/${signedQ}`)
    await p.locator('button[aria-haspopup="menu"]').filter({ hasText: /Signed/ }).first().click(); await p.waitForTimeout(400)
    const draftRow = p.getByRole('menuitemradio').filter({ hasText: /^Draft/ }).first()
    ok(await draftRow.getAttribute('aria-disabled') === 'true' && /Signed — revise it to change it/.test(await draftRow.innerText()), 'Q4: a Signed quote’s status menu refuses Draft and says why, pointing to Revise')
    ok(await p.getByRole('menuitemradio').filter({ hasText: /^Waiting for approval/ }).first().getAttribute('aria-disabled') !== 'true', 'Q4: the other rows keep their own rules')
    await p.keyboard.press('Escape')
    ok(sql(`select status from quotes where id='${signedQ}'`) === 'Signed', 'Q4: the quote is still Signed')
    const send = p.getByTestId('quote-send')
    ok(await send.isDisabled() && await transparent(send), 'Q23: no filled Send on a Signed quote (disabled, outlined)')
    await p.screenshot({ path: `${SHOTS}/q4-q23-signed-editor.png` })
    // Q4 on the lead’s Quotes tab: the row’s status menu
    const lead = sql(`select lead_id from quotes where id='${signedQ}'`)
    await go(p, `/leads/${lead}/quotes`)
    const row = p.locator('tr, [role="row"]').filter({ hasText: 'OM-10009' }).first()
    await row.getByRole('button', { name: /Signed|status/i }).first().click().catch(() => {}); await p.waitForTimeout(400)
    const rowDraft = p.getByRole('menuitem', { name: /^Draft/ }).or(p.getByRole('menuitemradio', { name: /^Draft/ })).first()
    ok(await rowDraft.count() > 0 && /revise it to change it/.test(await rowDraft.innerText()) && (await rowDraft.getAttribute('aria-disabled')) === 'true', 'Q4: the Quotes tab row’s status menu refuses Draft the same way')
    await p.screenshot({ path: `${SHOTS}/q4-row-menu.png` }); await p.keyboard.press('Escape')

    // ── Q14 — a quote the lead can move to Quote Sent: the banner offers it, Send is not a second filled button
    sql(`update quotes set status='Sent to Client' where id='${draftQ}'`)
    await go(p, `/quotes/${draftQ}`)
    const banner = /Move to Quote Sent/.test(await p.locator('body').innerText())
    ok(banner && await transparent(p.getByTestId('quote-send')), 'Q14: with “Move to Quote Sent” offered, Send is outlined — one filled button')
    await p.screenshot({ path: `${SHOTS}/q14-banner.png`, clip: { x: 0, y: 0, width: 1440, height: 300 } })
    sql(`update quotes set status='${before.q1}' where id='${draftQ}'`)
    await go(p, `/quotes/${draftQ}`)
    ok(!(await transparent(p.getByTestId('quote-send'))), 'Q14: with nothing else offered, a Draft’s Send stays the one filled button')

    // ── Q10 — the additional discount shows its amount
    sql(`update quotes set additional_discount_mode='pct', additional_discount_value=5 where id='${draftQ}'`)
    await go(p, `/quotes/${draftQ}`)
    await p.getByRole('tab', { name: /Items/ }).first().click().catch(() => {}); await p.waitForTimeout(500)
    const amt = p.getByTestId('additional-discount-amount').first()
    await amt.scrollIntoViewIfNeeded().catch(() => {})
    ok(await amt.count() > 0 && /−\s*S\$\s?[\d,]+/.test(await amt.innerText()), 'Q10: the additional discount shows its amount (−S$…)')
    await p.screenshot({ path: `${SHOTS}/q10-totals.png` })
    sql(`update quotes set additional_discount_mode='${before.add.split('|')[0]}', additional_discount_value=${before.add.split('|')[1]} where id='${draftQ}'`)

    // ── Q25 — "Items · n" and the Subtotal’s "n items" agree
    await go(p, `/quotes/${signedQ}`)
    const tabN = Number(((await p.getByRole('tab', { name: /Items/ }).first().innerText().catch(() => '')).match(/(\d+)/) || [])[1])
    const body = await p.locator('body').innerText()
    const sub = body.match(/Subtotal\s*·\s*(\d+)(?: of (\d+))? items?/i)
    console.log('  Items tab n =', tabN, '| subtotal:', sub ? sub[0].replace(/\n/g, ' ') : 'none')
    ok(tabN > 0 && !!sub && Number(sub[2] ?? sub[1]) === tabN, 'Q25: the Subtotal’s “n items” agrees with the Items tab’s count (or says “x of n”)')

    // ── Q15 — "With client · n" counts and lists the same quotes
    await go(p, '/quotes')
    const chip = p.getByRole('button', { name: /With client · \d+/ }).or(p.getByText(/With client · \d+/)).first()
    const n = Number(((await chip.innerText()).match(/(\d+)/) || [])[1])
    await chip.click(); await p.waitForTimeout(600)
    const rows = await p.locator('tr, [role="row"]').filter({ hasText: /OM-\d+/ }).count()
    ok(n === rows, `Q15: “With client · ${n}” lists ${rows} quote${rows === 1 ? '' : 's'}`)
    await p.screenshot({ path: `${SHOTS}/q15-with-client.png` })

    // ── Q6 — Create contract on a quote that already has a draft
    await go(p, '/quotes')
    const qrow = p.locator('tr, [role="row"]').filter({ hasText: 'OM-10001' }).first()
    await qrow.hover(); await qrow.getByRole('button', { name: /More options|more/i }).last().click().catch(async () => { await qrow.locator('button').last().click() }); await p.waitForTimeout(400)
    await p.getByRole('menuitem', { name: /Create contract from this quote/ }).first().click(); await p.waitForTimeout(900)
    const openDraft = p.getByTestId('contract-open-draft'), another = p.getByTestId('contract-make-another')
    ok(await openDraft.isVisible().catch(() => false) && await another.isVisible().catch(() => false), 'Q6: a quote with a draft contract offers that draft first (Open the draft · Make another)')
    await p.screenshot({ path: `${SHOTS}/q6-draft-first.png` })
    await another.click().catch(() => {}); await p.waitForTimeout(600)
    ok(!(await openDraft.isVisible().catch(() => false)), 'Q6: “Make another” moves on to the template choice')
    await p.keyboard.press('Escape')

    // ── Q5 — the contract header’s link icon only copies
    const cid = '81463786-769d-42aa-b226-192081cfd6e6'
    await go(p, `/contracts/${cid}`)
    const link = p.getByRole('button', { name: 'Copy signing link' }).first()
    ok(await link.count() > 0, 'Q5: the link icon on a Draft reads “Copy signing link” (no “marks it Waiting for signature”)')
    await link.click(); await p.waitForTimeout(900)
    ok(sql(`select status from contracts where id='${cid}'`) === before.contract && before.contract === 'Draft', 'Q5: copying a Draft’s link leaves it a Draft (signing starts from Send for digital signature)')
    ok(/Signing link copied/.test(await p.locator('body').innerText()), 'Q5: “Signing link copied” is said')
    await p.screenshot({ path: `${SHOTS}/q5-contract-link.png` })

    // ── Q7 · Q9 · Q24 — the client’s confirm page on a phone
    const tok = sql(`select confirm_token from quotes where id='${sentQ}'`)
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const m = await phone.newPage()
    sql(`update quote_items set optional=1 where id='881f0f61-e160-4bf1-a7e3-96ac9b93483e'`)
    await go(m, `/confirm/${tok}`); await m.waitForTimeout(700)
    const opt = m.getByTestId('confirm-optional').first()
    await opt.scrollIntoViewIfNeeded().catch(() => {})
    ok(/with GST/.test(await opt.innerText().catch(() => '')), 'Q7: an optional work’s tick-list price says “with GST”')
    const cards = await m.getByTestId('reading-card').allInnerTexts()
    ok(cards.length > 0 && cards.every((t) => !/×/.test(t)), `Q9: the cards print no “× rate” where the template prints one amount per line (${cards.length} cards)`)
    await m.screenshot({ path: `${SHOTS}/q7-q9-confirm-cards.png` })
    sql(`update quote_items set optional=${before.opt} where id='881f0f61-e160-4bf1-a7e3-96ac9b93483e'`)
    sql(`update quotes set status='Confirmed', confirmed_at=${Math.floor(Date.now() / 1000) - 3600}, confirmed_by='Serena Koh', confirmed_via='link' where id='${sentQ}'`)
    await go(m, `/confirm/${tok}`); await m.waitForTimeout(700)
    const next = m.getByTestId('confirm-next-bar')
    ok(await next.count() > 0 && /will send the agreement for your signature next/.test(await next.innerText()), 'Q24: after Confirm the phone bar says what happens next')
    await m.screenshot({ path: `${SHOTS}/q24-confirmed.png` })
    ok(await m.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), 'confirm page: no sideways overflow at 390')

    // ── Q18 · Q27 — X-Ray: a sample, the credit price, the ledger
    await go(p, '/quote-x-ray')
    const sample = p.getByTestId('xray-sample')
    ok(await sample.isVisible(), 'Q18: X-Ray offers “Try with a sample quote”')
    ok(/\d+ credits?/.test(await p.getByRole('button', { name: /^Compare/ }).first().innerText()), 'Q27: the Compare button says its credit price')
    await sample.click(); await p.waitForTimeout(1200)
    ok(/sample-quotation\.pdf/.test(await p.getByTestId('xray-file').first().innerText().catch(() => '')) || /sample/i.test(await p.getByTestId('xray-file').first().innerText().catch(() => '')), 'Q18: the sample is picked as the other studio’s quote in one press')
    await p.getByRole('combobox').first().click().catch(async () => { await p.getByText('Lead*').first().click() }); await p.waitForTimeout(300)
    await p.getByRole('option', { name: /Olivia Martinez/ }).first().click().catch(() => {}); await p.waitForTimeout(500)
    await p.screenshot({ path: `${SHOTS}/q18-sample-picked.png` })
    const cmp = p.getByRole('button', { name: /^Compare/ }).first()
    if (!(await cmp.isDisabled().catch(() => true))) {
      await cmp.click(); await p.waitForURL(/quote-x-ray\/[0-9a-f-]{36}/, { timeout: 45000 }).catch(() => {}); await p.waitForTimeout(1500)
      const spent = sql(`select credits||'|'||ref_id||'|'||action_key from credit_ledger where id not in (${before.ledger.split(',').map((x) => `'${x}'`).join(',')}) and reason='spend'`)
      ok(/^-\d+\|quote:[0-9a-f-]{36}\|/.test(spent), `Q27: a compare writes its ledger row before the work (${spent || 'none'})`)
      const res = await p.locator('body').innerText()
      await p.screenshot({ path: `${SHOTS}/q25-xray-result.png`, fullPage: true })
      ok(/\/quote-x-ray\//.test(p.url()) && /Quote X-Ray\s*\/|Quote X-Ray/.test(res), 'X-Ray: the result opens (crumb names the tool)')
      const money = (res.match(/S\$[\d,]+(?:\.\d\d)?/g) || [])
      const sums = (await p.getByTestId('xray-summary').innerText().catch(() => '')).match(/S\$[\d,]+(?:\.\d\d)?/g) || []
      ok(sums.length > 0 && sums.every((s) => /\.\d\d$/.test(s)), `Q25: the X-Ray summary’s sentences carry money as papers do (${sums.slice(0, 3).join(' · ')})`)
      ok((res.match(/Say it as a question/g) || []).length <= 1, 'Q25: “Say it as a question” appears once at most')
    } else ok(false, 'Q27: the compare could not be pressed (lead or sample missing)')

    // ── Q11 · Q27 — Draft with Maison AI from a lead’s Quotes tab (Create Quote modal)
    const oli = sql(`select id from leads where name='Olivia Martinez'`)
    await go(p, `/leads/${oli}/quotes`)
    await p.getByRole('button', { name: /New quote/ }).first().click(); await p.waitForTimeout(700)
    const dRow = p.getByTestId('draft-quote-row').first()
    ok(await dRow.isVisible().catch(() => false) && /\d+ credits?/.test(await dRow.innerText()), 'Q27: the Draft row in the Create Quote modal says its credit price')
    await p.screenshot({ path: `${SHOTS}/q11-create-modal.png` })
    await dRow.click(); await p.waitForTimeout(500)
    await p.getByTestId('draft-brief').locator('textarea').fill('Whole flat renovation: hack and re-tile the bathrooms, vinyl flooring throughout, built-in wardrobes in the bedrooms, repaint the whole flat, and new plumbing.')
    await p.waitForTimeout(900)
    const dr = await p.getByTestId('draft-row').count()
    const left = await p.getByTestId('draft-left').innerText().catch(() => '')
    const sums2 = await p.getByTestId('draft-summary').innerText().catch(() => '')
    console.log('  draft:', dr, 'rows |', sums2.replace(/\n/g, ' '), '|', left)
    ok(dr > 0, `Q11: the brief drafts ${dr} lines from the Price book`)
    const drText = (await p.getByTestId('draft-row').allInnerTexts()).join('\n')
    ok(!/S\$\s?0(\.00)?\b/.test(drText), 'Q11: no S$0 line in the draft')
    await p.screenshot({ path: `${SHOTS}/q11-draft.png` })
    const create = p.getByTestId('draft-create')
    ok(/\d+ credits?/.test(await create.innerText()), 'Q27: the create button says its credit price')
    await create.click(); await p.waitForTimeout(3500)
    const made = sql(`select id||'|'||title from quotes where id not in (${before.quotes.split(',').map((x) => `'${x}'`).join(',')})`)
    const [madeId, madeTitle] = made.split('|')
    ok(!!madeId && !/Olivia/.test(madeTitle) && madeTitle.length > 3, `Q11: the new quote’s title is the works’ name (${madeTitle})`)
    const qty = madeId ? sql(`select group_concat(qty||' '||unit, ' · ') from quote_items where quote_id='${madeId}' and kind='item' and unit in ('sqft','ft run')`) : ''
    ok(!!qty && !/(^| )1\.0 (sqft|ft run)/.test(qty), `Q11: quantities in sqft / ft run are worked out (${qty})`)
    const ledger = sql(`select credits||'|'||ref_id from credit_ledger where id not in (${before.ledger.split(',').map((x) => `'${x}'`).join(',')}) and action_key='quote_draft'`)
    ok(/^-\d+\|quote:/.test(ledger), `Q27: the draft writes its ledger row (${ledger || 'none'})`)
    await p.screenshot({ path: `${SHOTS}/q11-made.png` })
  } finally { try { restore() } catch (e) { console.error('restore failed', e) } }

  // (the sales demo 2026-12-01, a deliberate change) the runner runs a copy of this probe from its lane folder, so the pure file is read from the repo, not from `__dirname`
  // ── the pure rules (sd-q-pure.mts through tsx): Q4 policy, Q11 plan, Q19 words, Q21 an/a, Q22 preset
  let pure = ''
  try { pure = execSync(`npx tsx "${path.join(REPO, 'design-source', 'verify', 'sales-demo-2026-11-30', 'sd-q-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { pure = String(e.stdout ?? '') + String(e.stderr ?? '') }
  const pm = pure.match(/(\d+) passed, (\d+) failed/)
  console.log(pure.split('\n').filter((l) => /✗/.test(l)).join('\n'))
  ok(!!pm && pm[2] === '0' && Number(pm[1]) >= 17, `the pure rules (sd-q-pure.mts): ${pm ? pm[1] + ' passed, ' + pm[2] + ' failed' : 'did not run'}`)

  // ── words in my files (the sales demo's W rows) and the pure rules' sources
  const fieldsSrc = src('lib/templates/fields.ts'), gi = src('components/quotes/editor/general-info.tsx')
  ok(/key: 'customer_id', label: 'Client ID'/.test(fieldsSrc) && /label="Client ID"/.test(gi), 'W-06: “Client ID” is the display word; the key customer_id stays')
  ok(!/1 week|2 weeks/.test(src('components/quotes/send/follow-up-chip.tsx').replace(/\/\/.*$/gm, '')), 'W-06: the follow-up chips count days')
  ok(!/Homeowner\/Client/.test(src('lib/quotes/text.ts')), 'W-06: “Homeowner/Client” reads “Client”')
  ok(/Customise visibility for your client/.test(src('components/quotes/editor/items/table-menus.tsx')), 'W-11: “Customise visibility for your client”')
  const read = (...fs_) => fs_.map(code).join('\n')
  ok(!/Delete Quotes|Export Items|Edit Template|Save and Add|Add Item"|Show Items with Pricing/.test(read('components/leads/quotes/delete-dialog.tsx', 'components/quotes/editor/items/items-section.tsx', 'components/quotes/editor/text/templates-modal.tsx', 'components/quotes/editor/items/items-table.tsx', 'lib/quotes/items-model.ts')), 'W-07: sentence case on the buttons and dialog titles in my files')
  ok(!/Save as new template|Save template</.test(read('components/quotes/editor/template-bar.tsx', 'components/contracts/editor/dialogs.tsx', 'components/quotes/editor/payments/payments-section.tsx')), 'W-08: one wording for the act, “Save as template”')
  ok(!/[a-z]'s (own note|default|history)|template's|studio's/.test(read('components/templates/editor/publish-dialog.tsx', 'components/templates/editor/inspector.tsx')), 'W-10: curly apostrophes in the template editor’s words')
  ok(!/comingSoon\(\)/.test(src('components/contracts/editor/contract-editor.tsx').split("a === 'template'")[1]?.slice(0, 160) ?? ''), 'Section C: Save as template on an uploaded contract refuses with its reason, not “Coming soon”')
  ok(errs.length === 0, `no page errors (${errs.length})${errs[0] ? ' ' + errs[0].slice(0, 120) : ''}`)
  console.log(`\n${pass} passed, ${fail} failed`)
  await browser.close(); process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); try { process.exit(2) } catch {} })
