// Round 6 · fix10, item 8 (2026-11-12 — Yash's rule, Vicky's go; REG-5442…5448): a deleted project keeps its money and documents on its client's portal.
//  1 · Tan Wei Ling (P-2026-005, the demo's deleted project, a direct one — her client record went into the trash with it) signs in: Home says
//      "Demo Studio closed this project. Your invoices, payments and documents stay here.", no state card, its Payments card; the tabs are Home ·
//      Payments · Files (and About while it has something); What needs you holds its payment only
//  2 · every section it leaves goes home (schedule · updates · choices · designs · floor plan · messages · issues); the questions page too
//  3 · Payments: its invoices, a receipt, I have paid still works (to confirm, the studio hears it)
//  4 · Files: Quotes · Contract · Payment receipts · Selection receipts; (REG-5452, 2026-11-13 — Yash's rule, Vicky's "as per Yash") of the
//      files shown, none stays — the agreement leaves with the site photo; the file route answers not found for both
//  4b · (REG-5452) a confirmed pick's selection receipt opens from Files (Back to Files), a no's doesn't, and Choices itself still goes home
//  5 · the bell rings its money rows only; the no-login invoice and receipt links keep opening
//  5b · (REG-5449) its Signed agreement's link keeps opening (signed); an agreement out for signature on it stays inactive
//  6 · Benjamin Han holding Tan's home too (one number, two homes): every tab stays for his live project, the closed one says its line under its
//      place, the Schedule lists his home alone, Payments both, the bell rings Tan's money rows only
//  6b · (REG-5450 · REG-5451 — the independent review's P-1 · P-2 · P-3 · P-8) a Won lead's project in the trash beside a live one (Benjamin Han +
//      Aisha Rahman's P-2026-003): Messages' first render AND its every-8-seconds refresh never bring back her lead conversation; Files keeps her
//      signed agreement and leaves her VO-1 and an agreement out for signature; their links read inactive and the servers refuse a confirm, a no,
//      a code and a signature (by hand, as a crafted request would); her signed agreement opens; Schedule's seen stamp skips her home
//  7 · Restore brings everything back: no line, the tabs back, Before work starts
//  8 · (REG-5453 · REG-5454) the studio's side of Aisha Rahman's project in Deleted projects (a Won lead, live) and Tan Wei Ling's (direct): the
//      bell's rows whose door lists nothing of a deleted project read "it was deleted" — Finance's doors, every door of a direct one — while the
//      Won lead's own places keep opening and a live project's Finance row stays a link; the lead's Files eye says the client sees only its payments
//      and documents; the Client access panel says so and turns what it leaves off; 1440 and 390 touch
//  + 390 × 844 touch (the line, the dock), no page errors, no sideways scroll, the pure rules (pd-pure.mts, through tsx)
// The demo's P-2026-005 has no portal client, no money and no documents: the probe gives it them on the scratch DB (a Deposit invoice paid with its
// receipt, a Completion invoice due, a signed quote and contract, an agreement and a site photo shown) — no baseline or repair change — and puts
// back everything it wrote in `finally`.
// Run against `next start` on a scratch copy of the demo DB — never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-pd.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3012'
const REPO = path.resolve(__dirname, '../../..')
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : typeof more === 'string' ? more : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
/* the closed line's own words — the card's glyph is a ligature ("info") and its place an eyebrow, each in its own span */
const lineOf = async (p) => words(p.locator('[data-testid="portal-closed"] [class*="holdLine"]').first())
const placeOf = async (p) => words(p.locator('[data-testid="portal-closed"] [class*="eyebrow"]').first())
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

const SLUG = one(`select slug from portal_addresses where retired_at is null order by created_at desc`) || 'demo-studio'
const P = one(`select id from projects where number = 'P-2026-005'`)
const L = one(`select lead_id from projects where id = '${P}'`)
const BEN_LEAD = one(`select id from leads where name = 'Benjamin Han' and deleted_at is null`)
const BEN_HO = one(`select homeowner_id from homeowner_lead_links where lead_id = '${BEN_LEAD}'`)
const BEN_PHONE = one(`select phone from homeowner_profiles where id = '${BEN_HO}'`)
const TAN_PHONE = '82916473'
const LINE = 'Demo Studio closed this project. Your invoices, payments and documents stay here.'
const LEAVES = ['schedule', 'updates', 'choices', 'designs', 'floor-plan', 'messages', 'issues']
const T = { inv1: 'pd-inv-deposit', inv2: 'pd-inv-completion', pay: 'pd-pay-deposit', quote: 'pd-quote-signed', contract: 'pd-contract-signed', sent: 'pd-contract-sent', ho: 'pd-ho-tan', link: 'pd-link-tan', agreement: 'pd-file-agreement', photo: 'pd-file-photo',
  selChosen: 'pd-sel-chosen', selNo: 'pd-sel-no' }   // (REG-5452) a confirmed pick and a no on Tan's project, copied from the demo's own
/* (REG-5452) the demo's confirmed pick (Benjamin Han's Kitchen countertop) and its no (Ryan D'Souza's Bathroom tiles) — copied onto Tan's project */
const SEL_CHOSEN = one(`select id from project_selections where status = 'chosen' and receipt_hash is not null and deleted_at is null limit 1`)
const SEL_NO = one(`select id from project_selections where status = 'declined' and receipt_hash is not null and deleted_at is null limit 1`)
const TOK = { inv1: 'pdInvoiceDepositTok0001', rct: 'pdReceiptDepositTok0001' }
const PROOF = path.join(dir, 'pd-proof.png')
/* a Won lead (not direct) whose project the probe puts in the trash: Aisha Rahman, P-2026-003 — her lead stays live */
const A_LEAD = one(`select id from leads where name = 'Aisha Rahman' and deleted_at is null`)
const A_P = one(`select id from projects where lead_id = '${A_LEAD}'`)
const A_VO = one(`select id from quotes where project_id = '${A_P}' and kind = 'variation' and status = 'Sent to Client' and deleted_at is null`)
const A_SIGNED = one(`select sign_token from contracts where lead_id = '${A_LEAD}' and status = 'Signed' and deleted_at is null`)
const A = { link: 'pd-link-aisha', sent: 'pd-contract-aisha-sent', sentToken: 'pd-sign-token-aisha-sent', line: 'PD-WON-LEAD-LINE before we start', file: 'pd-file-aisha-shown' }
const A_FOLDER = one(`select id from lead_files where lead_id = '${A_LEAD}' and kind = 'folder' and name = 'Shared with client' and deleted_at is null`)
const A_TASK = one(`select id from lead_tasks where lead_id = '${A_LEAD}' limit 1`)
const A_PO = one(`select id from purchase_orders where project_id = '${A_P}' limit 1`)
const CLOSED_EYE = (first) => ` — the project is deleted, so ${first} sees only its payments and documents`
const A_NAME = one(`select name from leads where id = '${A_LEAD}'`)   // (the sales demo 2026-12-01, a deliberate change) a client is greeted by the full name (`greetName`) — read from the record
const ACCESS_NOTE = `The project is in Deleted projects — ${A_NAME} sees only its payments and documents until it’s restored.`
/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be (verify-ul-lc's helper) */
const MANIFEST = (() => { try { return JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node } catch { return {} } })()
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name) ?? null
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, status: 0, text: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  return { status: r.status, text: await r.text() }
}
/* the same call from a signed-in page (its portal cookie rides along) */
const callIn = (page, file, name, url, args) => page.evaluate(async ([id, u, a]) => { if (!id) return { missing: true, text: '' }; const r = await fetch(u, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(a) }); return { status: r.status, text: await r.text() } }, [actionId(file, name), url, args])

;(async () => {
  if (!P || !L || !BEN_HO || !A_P || !A_VO || !A_SIGNED || !SEL_CHOSEN || !SEL_NO || !A_FOLDER || !A_TASK || !A_PO) { console.error('P-2026-005 (Tan Wei Ling, deleted), Benjamin Han’s portal client and Aisha Rahman’s P-2026-003 (its VO-1 out, a signed agreement) are needed'); process.exit(2) }
  if (!Object.keys(MANIFEST).length) { console.error('Run against a production build: .next/server/server-reference-manifest.json is needed'); process.exit(2) }
  if (one(`select count(*) from homeowner_profiles where phone = '${TAN_PHONE}'`) !== '0') { console.error('Tan Wei Ling’s number already has a portal client on this DB'); process.exit(2) }
  fs.writeFileSync(PROOF, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'))
  const KEEP = {
    project: JSON.parse(execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select deleted_at, deleted_by, payment_template from projects where id = '${P}'"`).toString())[0],
    lead: JSON.parse(execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select deleted_at, delete_reason, stage, stage_before_delete from leads where id = '${L}'"`).toString())[0],
    events: one(`select coalesce(max(rowid), 0) from lead_events`), notes: one(`select coalesce(max(rowid), 0) from notifications`), files: one(`select coalesce(max(rowid), 0) from lead_files`),
    aProject: JSON.parse(execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select deleted_at, deleted_by from projects where id = '${A_P}'"`).toString())[0],
    aVo: JSON.parse(execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select status, confirmed_at, confirmed_by, declined_at, declined_note, declined_by, change_asked_at, change_asked_note from quotes where id = '${A_VO}'"`).toString())[0],
  }
  const NOW = Math.floor(Date.now() / 1000), D = 86400
  /* ── the records P-2026-005 needs for the probe: a portal client, its money, its documents ── */
  sql(`insert into homeowner_profiles (id, phone, name, created_at) values ('${T.ho}', '${TAN_PHONE}', 'Tan Wei Ling', ${NOW - 40 * D});
    insert into homeowner_lead_links (id, homeowner_id, lead_id, portal_token, chat_history_visible, invited_at, created_at, opened_at, last_opened_at) values ('${T.link}', '${T.ho}', '${L}', 'pd-portal-token-tan', 1, ${NOW - 40 * D}, ${NOW - 40 * D}, ${NOW - 39 * D}, ${NOW - 39 * D});
    update projects set payment_template = '{"template":"30-70","rows":[{"name":"Deposit","pct":30},{"name":"Completion","pct":70}]}' where id = '${P}';
    create temp table pi as select * from project_invoices where number = 'INV-2025-001';
    update pi set id = '${T.inv1}', project_id = '${P}', stage_ref = 'split:0', stage_name = 'Deposit', pct = 30, position = 0, number = 'INV-PD-001', status = 'sent', amount_minor = 555000, gst_minor = 45826, contract_minor = 1850000, base_minor = 1850000, share_token = '${TOK.inv1}', sent_at = ${NOW - 30 * D}, due_at = ${NOW - 25 * D}, created_at = ${NOW - 30 * D}, updated_at = ${NOW - 30 * D}, replaces_id = null, variation_id = null, file_id = null, external_ref = null, external_file_id = null;
    insert into project_invoices select * from pi;
    update pi set id = '${T.inv2}', stage_ref = 'split:1', stage_name = 'Completion', pct = 70, position = 1, number = 'INV-PD-002', amount_minor = 1295000, gst_minor = 106927, share_token = 'pdInvoiceCompleteTok001', sent_at = ${NOW - 2 * D}, due_at = ${NOW + 12 * D};
    insert into project_invoices select * from pi;
    create temp table pp as select * from project_payments where receipt_number = 'RCT-2025-001';
    update pp set id = '${T.pay}', project_id = '${P}', invoice_id = '${T.inv1}', amount_minor = 555000, paid_on = ${NOW - 26 * D}, receipt_number = 'RCT-PD-001', share_token = '${TOK.rct}', status = 'confirmed', confirmed_at = ${NOW - 25 * D}, created_at = ${NOW - 26 * D}, updated_at = ${NOW - 25 * D}, proof_file_id = null, receipt_file_id = null, credit_note_id = null;
    insert into project_payments select * from pp;
    create temp table q as select * from quotes where number = 'OM-10004' and kind = 'quote';
    update q set id = '${T.quote}', lead_id = '${L}', project_id = null, number = 'OM-10091', title = 'HDB 3-Room renovation', status = 'Signed', confirm_token = 'pd-confirm-token-tan', view_token = null, deleted_at = null, archived_at = null;
    insert into quotes select * from q;
    create temp table c as select * from contracts where title = 'Signed agreement — Lionel Tay';
    update c set id = '${T.contract}', lead_id = '${L}', title = 'Signed agreement — Tan Wei Ling', sign_token = 'pd-sign-token-tan', bundle_id = null, from_quote_id = null, status = 'Signed', deleted_at = null, archived_at = null;
    insert into contracts select * from c;
    update c set id = '${T.sent}', title = 'Variation agreement — Tan Wei Ling', sign_token = 'pd-sign-token-tan-sent', status = 'Sent to Client', signed_at = null, sent_at = ${NOW - 3 * D}, sign_expires_at = null;
    insert into contracts select * from c;
    insert into lead_files (id, lead_id, kind, name, thumb, created_at, mime, shown_to_client_at) values ('${T.agreement}', '${L}', 'pdf', 'Signed agreement — Tan Wei Ling.pdf', null, ${NOW - 20 * D}, 'application/pdf', ${NOW - 20 * D}), ('${T.photo}', '${L}', 'image', 'Kitchen site photo.jpg', '/figma-assets/file-thumb-1.png', ${NOW - 10 * D}, 'image/jpeg', ${NOW - 10 * D});
    create temp table sc as select * from project_selections where id = '${SEL_CHOSEN}';
    update sc set id = '${T.selChosen}', project_id = '${P}', title = 'PD Vanity top', chosen_option_id = 'pd-opt-' || chosen_option_id, milestone_id = null, receipt_file_id = null;
    insert into project_selections select * from sc;
    create temp table so as select * from project_selection_options where selection_id = '${SEL_CHOSEN}';
    update so set id = 'pd-opt-' || id, selection_id = '${T.selChosen}', file_id = null;
    insert into project_selection_options select * from so;
    create temp table sn as select * from project_selections where id = '${SEL_NO}';
    update sn set id = '${T.selNo}', project_id = '${P}', title = 'PD Bedroom flooring', milestone_id = null, receipt_file_id = null;
    insert into project_selections select * from sn;`)
  const browser = await chromium.launch()
  const errors = []
  const watch = (p, tag) => p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`))
  const ctx = (o) => browser.newContext({ ...o, reducedMotion: 'reduce' })
  const DESK = { viewport: { width: 1440, height: 1024 } }
  const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
  const go = async (p, url, ms = 900) => { const r = await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => null); await settle(p, ms); return r }
  const signIn = async (p, phone) => {
    await go(p, `/my/${SLUG}/login`, 900)
    await p.locator('input[type="tel"]').fill(phone)
    await p.getByRole('button', { name: 'Send me a code' }).click(); await settle(p, 900)
    await p.locator('[data-testid="portal-digit"]').first().fill('482913'); await p.getByRole('button', { name: 'Open my project' }).click()
    await p.waitForURL((u) => !/\/login/.test(String(u)), { timeout: 15000 }).catch(() => {}); await settle(p, 1100)
  }
  const navKeys = (p) => p.locator('[data-testid="portal-nav"] [data-key]').evaluateAll((as) => as.map((a) => a.getAttribute('data-key')))
  const bellRows = async (p) => {
    await p.locator('[data-testid="portal-bell"]').first().click(); await settle(p, 900)
    const rows = await p.locator('[data-testid="portal-bell-row"]').evaluateAll((rs) => rs.map((r) => ({ kind: r.getAttribute('data-kind'), text: r.textContent.replace(/\s+/g, ' ').trim() })))
    await p.keyboard.press('Escape'); await settle(p, 400)
    return rows
  }
  const MONEY_KINDS = /^(invoice_sent|invoice_due|invoice_overdue|payment_confirmed|payment_not_received|credit_issued)$/

  try {
    const c = await ctx(DESK); const t = await c.newPage(); watch(t, 'tan-1440')

    await step('1 · Tan Wei Ling signs in to her closed project', async () => {
      await signIn(t, TAN_PHONE)
      ok(new URL(t.url()).pathname === `/my/${SLUG}`, 'her number still opens the portal (her client record went into the trash with the project)', t.url())
      ok(await t.locator('[data-testid="portal-closed"]').count() === 1 && await lineOf(t) === LINE && await t.locator('[data-testid="portal-closed"] [class*="eyebrow"]').count() === 0, `Home’s one line: “${LINE}” (one home: no place over it)`, await lineOf(t))
      ok(await t.locator('[data-testid="portal-closed"] [data-tone="quiet"]').count() === 1, 'its glyph in the quiet colour (the hold notice’s card)')
      ok(await t.locator('[data-testid="portal-home-card"]').count() === 0 && await t.locator('[data-testid="portal-hold"]').count() === 0 && await t.locator('[data-testid="portal-before"]').count() === 0, 'no state card, no hold, no Before work starts')
      ok(await t.locator('[data-testid="portal-designs"]').count() === 0, 'no designs card')
      ok(/S\$12,950\.00 is due/.test(await words(t.locator('[data-testid="portal-home-money"]'))), 'its Payments card: S$12,950.00 is due', await words(t.locator('[data-testid="portal-home-money"]')))
      const keys = await navKeys(t)
      ok(LEAVES.every((k) => !keys.includes(k)) && keys.includes('home') && keys.includes('money') && keys.includes('files'), 'tabs: Home · Payments · Files (+ About while it has something)', keys)
      const needs = await t.locator('[data-testid="portal-need"]').evaluateAll((ns) => ns.map((n) => n.getAttribute('data-kind')))
      ok(needs.length >= 1 && needs.every((k) => k === 'payment' || k === 'file'), 'What needs you: its payment (and a document newly shown) only', needs)
      ok(!(await sideways(t)), 'no sideways scroll')
      await shot(t, 'pd-home-closed-1440')
    })

    await step('2 · every section it leaves goes home', async () => {
      for (const s of LEAVES) {
        await go(t, `/my/${SLUG}/${s}`, 500)
        ok(new URL(t.url()).pathname === `/my/${SLUG}`, `/${s} → Home`, t.url())
      }
      await go(t, `/my/${SLUG}/questions/${T.link}`, 500)
      ok(new URL(t.url()).pathname === `/my/${SLUG}`, 'its questions page → Home')
    })

    await step('3 · Payments: invoices, a receipt — and she still pays what is owed', async () => {
      await go(t, `/my/${SLUG}/money`)
      ok(new URL(t.url()).pathname === `/my/${SLUG}/money`, 'Payments opens')
      ok(await t.locator('[data-testid="portal-pay-stage"][data-state="paid"]').count() === 1 && await t.locator('[data-testid="portal-receipt-link"]').count() === 1, 'the Deposit paid, with its receipt')
      ok(await t.locator('[data-testid="portal-pay-due"]').count() === 1 && /S\$12,950\.00/.test(await words(t.locator('[data-testid="portal-pay-due"]'))), 'the Completion due: S$12,950.00')
      await shot(t, 'pd-payments-closed-1440', { fullPage: true })
      await t.locator('[data-testid="portal-i-have-paid"]').click(); await settle(t, 700)
      const d = t.getByRole('dialog').last()
      await d.locator('[data-testid="proof-field"] input[type="file"]').setInputFiles(PROOF); await settle(t, 1200)
      await d.getByRole('button', { name: 'Send' }).click(); await settle(t, 2200)
      ok(one(`select count(*) from project_payments where project_id = '${P}' and source = 'client' and status = 'to_confirm'`) === '1', 'I have paid: the payment waits for the studio to confirm')
      ok(/Received, waiting for Demo Studio to confirm/.test(await words(t.locator('[data-testid="portal-pay-due"]'))), 'the portal: “Received, waiting for Demo Studio to confirm”')
      ok(Number(one(`select count(*) from notifications where kind = 'payment_to_confirm' and rowid > ${KEEP.notes}`)) >= 1, 'the studio hears it (payment_to_confirm)')
      const r = await go(t, `/my/${SLUG}/money/receipt/${T.pay}`)
      ok(r && r.status() === 200 && new URL(t.url()).pathname.endsWith(`/money/receipt/${T.pay}`) && /RCT-PD-001/.test(await words(t.locator('body'))), 'its receipt opens in the portal')
      const inv = await go(t, `/my/${SLUG}/money/invoice/${T.inv2}`)
      ok(inv && inv.status() === 200 && /INV-PD-002/.test(await words(t.locator('body'))), 'its invoice opens in the portal')
    })

    await step('4 · Files: its documents', async () => {
      await go(t, `/my/${SLUG}/files`)
      const groups = await t.locator('[data-testid="portal-documents-group"]').evaluateAll((gs) => gs.map((g) => g.getAttribute('data-group')))
      ok(['quotes', 'agreements', 'receipts', 'selections'].every((g) => groups.includes(g)), 'Documents: Quotes · Contract · Payment receipts · Selection receipts (REG-5452)', groups)
      const titles = await t.locator('[data-testid="portal-document"]').allInnerTexts()
      ok(titles.some((x) => /Signed agreement — Tan Wei Ling/.test(x)) && !titles.some((x) => /Variation agreement — Tan Wei Ling/.test(x)), 'its signed agreement stays; the one out for signature leaves (REG-5450)', titles)
      ok(titles.some((x) => /Selection receipt · PD Vanity top/.test(x)) && !titles.some((x) => /PD Bedroom flooring/.test(x)), 'its confirmed pick’s receipt stays; the no’s leaves (REG-5452)', titles)
      const shared = await t.locator('[data-testid="portal-shared-group"]').count()
      ok(shared === 0 && !(await words(t.locator('main, body').first())).includes('Kitchen site photo'), 'of the files shown, none stays — the agreement leaves with the site photo (REG-5452, Yash’s rule)', shared)
      await shot(t, 'pd-files-closed-1440', { fullPage: true })
      const a = await t.request.get(`${BASE}/my/${SLUG}/file/${T.agreement}`, { headers: { accept: 'application/pdf' }, maxRedirects: 0 })
      const ph = await t.request.get(`${BASE}/my/${SLUG}/file/${T.photo}`, { headers: { accept: 'image/*' }, maxRedirects: 0 })
      ok(a.status() === 404 && ph.status() === 404, 'the file route: the agreement and the photo both answer not found (REG-5452)', [a.status(), ph.status()])
      await go(t, `/my/${SLUG}`)
      ok(!(await words(t.locator('body'))).includes('Kitchen site photo') && !(await words(t.locator('body'))).includes('Signed agreement — Tan Wei Ling.pdf'), 'Home shows no file the studio shared')
    })

    await step('4b · a confirmed pick’s selection receipt stays reachable (REG-5452)', async () => {
      await go(t, `/my/${SLUG}/files`)
      await t.locator('[data-testid="portal-document"]', { hasText: 'PD Vanity top' }).first().click(); await settle(t, 1200)
      ok(new URL(t.url()).pathname === `/my/${SLUG}/choices/receipt/${T.selChosen}`, 'Files’ row opens the receipt’s page', t.url())
      ok(/PD Vanity top/.test(await words(t.locator('body'))) && await t.locator('[data-testid="portal-doc-back"]').count() === 1 && /Back to Files/.test(await words(t.locator('[data-testid="portal-doc-back"]'))), 'the receipt reads, with Back to Files')
      await shot(t, 'pd-selection-receipt-closed-1440', { fullPage: true })
      const direct = await go(t, `/my/${SLUG}/choices/receipt/${T.selChosen}`)
      ok(direct && direct.status() === 200 && /Back to Files/.test(await words(t.locator('[data-testid="portal-doc-back"]'))), 'opened by its address too — still Back to Files (Choices is gone for this home)')
      await go(t, `/my/${SLUG}/choices/receipt/${T.selNo}`)
      ok(new URL(t.url()).pathname.endsWith(`/choices/receipt/${T.selNo}`) && await t.locator('[data-testid="portal-doc-back"]').count() === 0 && /Back to Files/.test(await words(t.locator('body'))), 'a no’s receipt: the page’s gone notice, back to Files')
      await go(t, `/my/${SLUG}/choices`, 500)
      ok(new URL(t.url()).pathname === `/my/${SLUG}`, 'Choices itself still goes home')
      const pc = await ctx(PHONE); const m = await pc.newPage(); watch(m, 'tan-receipt-390')
      await signIn(m, TAN_PHONE)
      await go(m, `/my/${SLUG}/choices/receipt/${T.selChosen}?from=files`)
      ok(/PD Vanity top/.test(await words(m.locator('body'))) && !(await sideways(m)), 'on a phone: the receipt, no sideways scroll')
      await shot(m, 'pd-selection-receipt-closed-390', { fullPage: true })
      await pc.close()
    })

    await step('5 · the bell, and the no-login links', async () => {
      await go(t, `/my/${SLUG}`)
      const rows = await bellRows(t)
      ok(rows.length >= 2 && rows.every((r) => MONEY_KINDS.test(r.kind)), 'the bell rings its money rows only', rows.map((r) => r.kind))
      const anon = await ctx(DESK); const a = await anon.newPage(); watch(a, 'links-1440')
      const ri = await go(a, `/invoice/${TOK.inv1}`)
      ok(ri && ri.status() === 200 && /INV-PD-001/.test(await words(a.locator('body'))), '/invoice/<token> keeps opening')
      const rr = await go(a, `/receipt/${TOK.rct}`)
      ok(rr && rr.status() === 200 && /RCT-PD-001/.test(await words(a.locator('body'))), '/receipt/<token> keeps opening')
      await anon.close()
    })

    await step('5b · its signed agreement keeps opening; one out for signature stays inactive (REG-5449)', async () => {
      const anon = await ctx(DESK); const a = await anon.newPage(); watch(a, 'sign-1440')
      await go(a, '/sign/pd-sign-token-tan')
      ok(await a.locator('[data-testid="signing-page"][data-state="signed"]').count() === 1 && await a.locator('[data-testid="link-notice"]').count() === 0, 'the Signed agreement opens as signed (its lead went into the trash with the project)')
      await shot(a, 'pd-signed-contract-closed-1440')
      await go(a, '/sign/pd-sign-token-tan-sent')
      // the inactive notice renders inside the signing page's frame, which then carries data-state="inactive"
      ok(await a.locator('[data-testid="link-notice"][data-state="inactive"]').count() === 1 && await a.locator('[data-testid="signing-page"]:not([data-state="inactive"])').count() === 0, 'one out for signature on the closed project stays inactive')
      await anon.close()
    })

    await step('1b · on a phone (390, touch)', async () => {
      const pc = await ctx(PHONE); const m = await pc.newPage(); watch(m, 'tan-390')
      await signIn(m, TAN_PHONE)
      ok(await m.locator('[data-testid="portal-closed"]').count() === 1 && await lineOf(m) === LINE, 'the line on a phone', [await m.locator('[data-testid="portal-closed"]').count(), await lineOf(m)])
      const dock = await m.locator('[data-testid="portal-dock"] > [data-key]').evaluateAll((as) => as.map((a) => a.getAttribute('data-key')))
      ok(LEAVES.every((k) => !dock.includes(k)) && dock.includes('money'), 'the dock: Home · Payments (Files in More)', dock)
      ok(!(await sideways(m)), 'no sideways scroll at 390')
      await shot(m, 'pd-home-closed-390', { fullPage: true })
      await go(m, `/my/${SLUG}/money`)
      await shot(m, 'pd-payments-closed-390', { fullPage: true })
      await pc.close()
    })

    await step('6 · one number, two homes: Benjamin Han holds Tan’s home too', async () => {
      sql(`update homeowner_lead_links set homeowner_id = '${BEN_HO}' where id = '${T.link}'`)
      const bc = await ctx(DESK); const b = await bc.newPage(); watch(b, 'ben-1440')
      await signIn(b, BEN_PHONE)
      const keys = await navKeys(b)
      ok(['schedule', 'updates', 'messages'].every((k) => keys.includes(k)), 'his live project keeps every tab', keys)
      ok(await b.locator('[data-testid="portal-closed"]').count() === 1 && await placeOf(b) === 'Blk 418 Bedok North Avenue 2' && await lineOf(b) === LINE, 'the closed home says its line under its place', [await placeOf(b), await lineOf(b)])
      await shot(b, 'pd-home-mixed-1440', { fullPage: true })
      await go(b, `/my/${SLUG}/schedule`)
      const sched = await words(b.locator('main, [data-testid="portal"]').first())
      ok(new URL(b.url()).pathname === `/my/${SLUG}/schedule` && !/Bedok North/.test(sched), 'the Schedule lists his home alone')
      await go(b, `/my/${SLUG}/money`)
      ok(await b.locator('[data-testid="portal-money"]').count() === 2, 'Payments holds both homes')
      await go(b, `/my/${SLUG}`)
      const rows = await bellRows(b)
      const tans = rows.filter((r) => /Bedok North/.test(r.text))
      ok(tans.length >= 1 && tans.every((r) => MONEY_KINDS.test(r.kind)), 'the bell rings Tan’s home’s money rows only', tans.map((r) => r.kind))
      ok(rows.some((r) => !MONEY_KINDS.test(r.kind)), 'his own home’s other rows still ring')
      await bc.close()
      sql(`update homeowner_lead_links set homeowner_id = '${T.ho}' where id = '${T.link}'`)
    })

    await step('6b · a Won lead’s project in the trash beside a live one (REG-5450 · REG-5451)', async () => {
      const NOW = Math.floor(Date.now() / 1000), D = 86400
      sql(`insert into homeowner_lead_links (id, homeowner_id, lead_id, portal_token, chat_history_visible, invited_at, created_at, opened_at, last_opened_at) values ('${A.link}', '${BEN_HO}', '${A_LEAD}', 'pd-portal-token-aisha', 1, ${NOW - 30 * D}, ${NOW - 30 * D}, ${NOW - 29 * D}, ${NOW - 29 * D});
        insert into lead_messages (id, lead_id, author_kind, author_id, author_name, body, created_at) values ('pd-lead-msg-aisha', '${A_LEAD}', 'studio', 'dane', 'Dane', '${A.line}', ${NOW - 40 * D});
        insert into lead_files (id, lead_id, kind, name, thumb, created_at, mime, shown_to_client_at) values ('${A.file}', '${A_LEAD}', 'pdf', 'PD shown drawing.pdf', null, ${NOW - 5 * D}, 'application/pdf', ${NOW - 5 * D});
        create temp table ca as select * from contracts where sign_token = '${A_SIGNED}';
        update ca set id = '${A.sent}', title = 'Variation agreement — Aisha Rahman', sign_token = '${A.sentToken}', status = 'Sent to Client', signed_at = null, sent_at = ${NOW - 3 * D}, sign_expires_at = null, bundle_id = null, from_quote_id = null, deleted_at = null, archived_at = null;
        insert into contracts select * from ca;
        update projects set deleted_at = ${NOW}, deleted_by = 'dane' where id = '${A_P}';`)
      const bc = await ctx(DESK); const b = await bc.newPage(); watch(b, 'ben-won-1440')
      await signIn(b, BEN_PHONE)
      ok(await b.locator('[data-testid="portal-closed"]').count() === 1 && await placeOf(b) === 'Compassvale Ancilla' && await lineOf(b) === LINE, 'Home: her closed project says its line under its place', [await placeOf(b), await lineOf(b)])
      /* P-1 — Messages: the first render and its refresh */
      await go(b, `/my/${SLUG}/messages`)
      ok(await b.locator('[data-testid="portal-messages-home"]').count() === 0 && !(await words(b.locator('body'))).includes(A.line), 'Messages’ first render: his conversation only, never her lead’s')
      await b.waitForTimeout(9500)
      ok(await b.locator('[data-testid="portal-messages-home"]').count() === 0 && !(await words(b.locator('body'))).includes(A.line), '…and after its 8-second refresh (the review’s P-1)')
      const polled = await callIn(b, 'app/portal/messages-actions.ts', 'readClientChats', `/my/${SLUG}/messages`, [SLUG])
      ok(!polled.missing && polled.status === 200 && !polled.text.includes(A.line) && !polled.text.includes(A_LEAD), 'readClientChats by hand: no closed home in what it answers')
      /* P-3 — Schedule's seen stamp never touches her home */
      const seen = await callIn(b, 'app/portal/project-actions.ts', 'markScheduleSeen', `/my/${SLUG}/schedule`, [SLUG, { homeIds: [A.link] }])
      ok(!seen.missing && one(`select coalesce(schedule_seen_at, 'none') from homeowner_lead_links where id = '${A.link}'`) === 'none', 'markScheduleSeen skips her closed home (the review’s P-3)')
      /* P-2 — Files: only what she decided */
      await go(b, `/my/${SLUG}/files`)
      const docs = await b.locator('[data-testid="portal-document"]').allInnerTexts()
      ok(docs.some((x) => /Interior Design Service Agreement/.test(x) && /Signed/.test(x)), 'Files keeps her signed agreement', docs)
      ok(!docs.some((x) => /Variation agreement — Aisha Rahman/.test(x)) && !docs.some((x) => /Variation order VO-1/.test(x) && /Sent/.test(x)), 'her agreement out for signature and her VO-1 still waiting leave Files', docs)
      const af = await b.request.get(`${BASE}/my/${SLUG}/file/${A.file}`, { headers: { accept: 'application/pdf' }, maxRedirects: 0 })
      ok(af.status() === 404 && !(await words(b.locator('body'))).includes('PD shown drawing'), 'a file shown on her closed project: not in Files, the file route answers not found (REG-5452)', af.status())
      await shot(b, 'pd-files-won-closed-1440', { fullPage: true })
      await bc.close()
      /* their links, and the servers behind them */
      const anon = await ctx(DESK); const a = await anon.newPage(); watch(a, 'won-links-1440')
      await go(a, `/sign/${A_SIGNED}`)
      ok(await a.locator('[data-testid="signing-page"][data-state="signed"]').count() === 1, 'her signed agreement opens as signed')
      await go(a, `/sign/${A.sentToken}`)
      ok(await a.locator('[data-testid="link-notice"][data-state="inactive"]').count() === 1, 'her agreement out for signature: “This link is no longer active”')
      await go(a, `/confirm/${A_VO}`)
      ok(await a.locator('[data-testid="signing-page"][data-state="inactive"]').count() === 1, 'her VO-1’s confirmation link: inactive, nothing of the order')
      await anon.close()
      const code = await call('app/contracts/actions.ts', 'sendSigningCode', `/sign/${A.sentToken}`, [{ token: A.sentToken }])
      ok(!code.missing && code.text.includes('This link isn’t open for signing'), 'a code for it: refused')
      const signed = await call('app/contracts/actions.ts', 'signContractOnline', `/sign/${A.sentToken}`, [A.sentToken, 'Aisha Rahman'])
      ok(!signed.missing && signed.text.includes('inactive') && one(`select status from contracts where id = '${A.sent}'`) === 'Sent to Client', 'a signature on it: refused (inactive), nothing signed')
      const tanSigned = await call('app/contracts/actions.ts', 'signContractOnline', '/sign/pd-sign-token-tan-sent', ['pd-sign-token-tan-sent', 'Tan Wei Ling'])
      ok(!tanSigned.missing && tanSigned.text.includes('inactive') && one(`select status from contracts where id = '${T.sent}'`) === 'Sent to Client', 'the same on a direct project in the trash (Tan Wei Ling)')
      await call('app/quotes/actions.ts', 'confirmQuoteOnline', `/confirm/${A_VO}`, [A_VO, 'Aisha Rahman'])
      ok(one(`select status || '|' || coalesce(confirmed_at, '') from quotes where id = '${A_VO}'`) === 'Sent to Client|', 'a confirm of her VO-1: refused, nothing confirmed (the review’s P-2)')
      const no = await call('app/quotes/decline-actions.ts', 'declineVariationOnline', `/confirm/${A_VO}`, [A_VO, { name: 'Aisha Rahman', note: 'Not now' }])
      ok(!no.missing && no.text.includes('This variation order is no longer available') && one(`select coalesce(declined_at, 'none') from quotes where id = '${A_VO}'`) === 'none', 'a no on it: “This variation order is no longer available”, nothing written')
      const ask = await call('app/quotes/actions.ts', 'askQuoteChange', `/confirm/${A_VO}`, [A_VO, { name: 'Aisha Rahman', note: 'Change it' }])
      ok(!ask.missing && ask.text.includes('This variation order is no longer available') && one(`select coalesce(change_asked_at, 'none') from quotes where id = '${A_VO}'`) === 'none', 'a change asked on it: refused, nothing written')
      sql(`delete from lead_messages where id = 'pd-lead-msg-aisha'; delete from contracts where id = '${A.sent}'; delete from homeowner_lead_links where id = '${A.link}'; delete from lead_files where id = '${A.file}';
        update projects set deleted_at = null, deleted_by = null where id = '${A_P}';`)
    })

    await step('8 · the studio’s side of a deleted project (REG-5453 · REG-5454)', async () => {
      const NOW = Math.floor(Date.now() / 1000)
      const BEN_P = one(`select id from projects where lead_id = '${BEN_LEAD}'`)
      const bell = [
        ['pd-bell-po', 'po_review', 'PD-BELL Aisha PO to approve', `/company/finance/todo?open=${A_PO}`, A_LEAD],
        ['pd-bell-comm', 'commission_asked', 'PD-BELL Aisha commission ask', '/company/finance/commissions?open=pd-x', A_LEAD],
        ['pd-bell-money', 'invoice_sent', 'PD-BELL Aisha invoice sent', `/projects/${A_P}/money?open=pd-x`, A_LEAD],
        ['pd-bell-task', 'task_assigned', 'PD-BELL Aisha task', `/leads/${A_LEAD}/tasks?open=${A_TASK}`, A_LEAD],
        ['pd-bell-tan-todo', 'expense_review', 'PD-BELL Tan expense', '/company/finance/todo?open=pd-y', L],
        ['pd-bell-tan-task', 'task_assigned', 'PD-BELL Tan task', '/tasks?open=pd-z', L],
        ['pd-bell-ben-todo', 'po_review', 'PD-BELL Benjamin PO', '/company/finance/todo?open=pd-w', BEN_LEAD],
      ]
      sql(`update projects set deleted_at = ${NOW}, deleted_by = 'dane' where id = '${A_P}';
        insert into lead_files (id, lead_id, kind, name, thumb, created_at, mime, shown_to_client_at) values ('${A.file}', '${A_LEAD}', 'pdf', 'PD shown drawing.pdf', null, ${NOW - 5 * 86400}, 'application/pdf', ${NOW - 5 * 86400});
        ${bell.map(([id, kind, title, href, lead], i) => `insert into notifications (id, member_id, kind, title, body, href, channels, lead_id, quote_id, actor_id, created_at) values ('${id}', 'dane', '${kind}', '${title}', null, '${href}', 'in_app', '${lead}', null, null, ${NOW - i});`).join('\n')}`)
      ok(!!BEN_P, 'Benjamin Han’s project is live (the control)')
      const sc = await ctx(DESK); const s = await sc.newPage(); watch(s, 'studio-1440')
      /* the bell */
      await go(s, '/dashboard', 900)
      await s.getByRole('button', { name: /^Notifications/ }).first().click(); await settle(s, 1000)
      /* (the menu 2026-11-19, a deliberate change) REG-5469: the bell reads a stored row in the studio's words — an old “task” shows as “to-do” */
      const rowOf = async (title) => { const r = s.locator('[data-testid="notification-row"]', { hasText: title.replace(/\btask\b/g, 'to-do') }).first(); return (await r.count()) ? { closed: await r.getAttribute('data-closed'), text: await words(r) } : null }
      const got = Object.fromEntries(await Promise.all(bell.map(async ([id, , title]) => [id, await rowOf(title)])))
      ok(got['pd-bell-po']?.closed === 'gone' && /it was deleted/.test(got['pd-bell-po'].text), 'a PO to approve on Aisha’s deleted project (Finance › Needs your attention): “it was deleted”, opens nothing', got['pd-bell-po'])
      ok(got['pd-bell-comm']?.closed === 'gone', '…her commission ask (Finance › Commission) too', got['pd-bell-comm'])
      ok(got['pd-bell-money']?.closed === 'gone', '…a row on the project’s own page, as before', got['pd-bell-money'])
      ok(!!got['pd-bell-task'] && !got['pd-bell-task'].closed, 'her Won lead’s own task row still opens (the lead is live)', got['pd-bell-task'])
      ok(got['pd-bell-tan-todo']?.closed === 'gone' && got['pd-bell-tan-task']?.closed === 'gone', 'Tan Wei Ling’s direct project: its Finance row and its task row both read deleted (the client record went with it)', [got['pd-bell-tan-todo'], got['pd-bell-tan-task']])
      ok(!!got['pd-bell-ben-todo'] && !got['pd-bell-ben-todo'].closed, 'a live project’s Finance row stays a link', got['pd-bell-ben-todo'])
      const r0 = s.locator('[data-testid="notification-row"]', { hasText: 'PD-BELL Aisha PO to approve' }).first()
      await r0.scrollIntoViewIfNeeded(); await shot(s, 'pd-studio-bell-closed-1440')
      const url0 = s.url()
      await r0.locator('button').first().click(); await s.waitForTimeout(700)
      ok(s.url() === url0, '…a press on it goes nowhere')
      await s.keyboard.press('Escape'); await settle(s, 400)
      /* the lead's Files eye */
      await go(s, `/leads/${A_LEAD}/files`, 1500)
      ok(new URL(s.url()).pathname === `/leads/${A_LEAD}/files`, 'Aisha’s Files opens on her lead (no live project to hand over to)', s.url())
      const folderWhy = await s.locator('[data-testid="folder-shown-mark"]').first().getAttribute('aria-label').catch(() => null)
      ok(folderWhy === `Shown to ${A_NAME}, with everything in it${CLOSED_EYE(A_NAME)}`, 'the folder she was shown: its eye says the project is deleted and what she still sees', folderWhy)
      const tile = s.locator('[data-testid="file-tile"]', { has: s.locator('button[aria-label="Actions for PD shown drawing.pdf"]') }).first()
      const fileWhy = await tile.locator('[data-testid="file-shown-mark"]').getAttribute('aria-label').catch(() => null)
      ok(fileWhy === `Shown to ${A_NAME}${CLOSED_EYE(A_NAME)}`, 'a file she was shown: the same words', fileWhy)
      await tile.locator('[data-testid="file-shown-mark"]').hover(); await s.waitForTimeout(900)
      await shot(s, 'pd-studio-files-eye-1440')
      /* the Client access panel */
      await go(s, `/leads/${A_LEAD}`, 1200)
      await s.getByRole('button', { name: 'More options' }).first().click(); await settle(s, 400)
      await s.getByRole('menuitem', { name: /^(Client portal|Invite to Portal)$/ }).click(); await settle(s, 1600)
      const note = await words(s.locator('[data-testid="access-deleted-note"] > span').last())   // the note's words (its glyph is a ligature)
      ok(note === ACCESS_NOTE, 'the panel’s note: the project is in Deleted projects, Aisha sees only its payments and documents', note)
      const rows = await s.locator('[data-testid="access-section"]').evaluateAll((as) => as.map((a) => ({ key: a.getAttribute('data-key'), text: a.textContent.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href') })))
      const off = rows.filter((r) => /Off while the project is deleted/.test(r.text))
      const keep = rows.filter((r) => !/Off while the project is deleted/.test(r.text))
      ok(keep.every((r) => r.key === 'documents' || r.key === 'money') && keep.some((r) => r.key === 'documents'), 'what stays: Quotes and agreements (and Payments)', keep)
      ok(['schedule', 'updates', 'choices', 'designs', 'files'].every((k) => off.some((r) => r.key === k)) && off.every((r) => r.href === `/projects?deleted=${A_P}`), 'what it leaves (Schedule, Updates, Choices, Designs, Files …): “Off while the project is deleted”, its door Projects', off.map((r) => [r.key, r.href]))
      await shot(s, 'pd-studio-access-closed-1440')
      await sc.close()
      const pc = await ctx(PHONE); const m = await pc.newPage(); watch(m, 'studio-390')
      await go(m, `/leads/${A_LEAD}`, 1400)
      await m.getByRole('button', { name: 'More options' }).first().click(); await settle(m, 500)
      await m.getByRole('menuitem', { name: /^(Client portal|Invite to Portal)$/ }).click(); await settle(m, 1600)
      ok(await words(m.locator('[data-testid="access-deleted-note"] > span').last()) === ACCESS_NOTE && !(await sideways(m)), 'on a phone: the same note, no sideways scroll')
      await shot(m, 'pd-studio-access-closed-390')
      await pc.close()
      sql(`delete from notifications where id like 'pd-bell-%'; delete from lead_files where id = '${A.file}'; update projects set deleted_at = null, deleted_by = null where id = '${A_P}';`)
    })

    await step('7 · Restore brings everything back', async () => {
      sql(`update projects set deleted_at = null, deleted_by = null where id = '${P}'; update leads set deleted_at = null, delete_reason = null, stage = coalesce(stage_before_delete, stage), stage_before_delete = null where id = '${L}'`)
      await go(t, `/my/${SLUG}`)
      ok(await t.locator('[data-testid="portal-closed"]').count() === 0, 'no line')
      const keys = await navKeys(t)
      ok(['schedule', 'updates', 'messages', 'issues'].every((k) => keys.includes(k)), 'the tabs are back', keys)
      ok(await t.locator('[data-testid="portal-home-card"]').count() + await t.locator('[data-testid="portal-before"]').count() >= 1, 'its state card / Before work starts are back')
      await go(t, `/my/${SLUG}/schedule`)
      ok(new URL(t.url()).pathname === `/my/${SLUG}/schedule`, 'the Schedule opens again')
      await shot(t, 'pd-home-restored-1440')
    })

    await step('the pure rules (pd-pure.mts)', async () => {
      let out = ''
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/portal-deleted-2026-11-12/pd-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? e.message) }
      const m = /(\d+) passed, (\d+) failed/.exec(out)
      ok(!!m && m[2] === '0', `pd-pure: ${m ? m[0] : 'did not run'}`, m ? undefined : out.slice(-400))
    })

    ok(errors.length === 0, 'no page errors', errors)
    await c.close()
  } finally {
    await browser.close().catch(() => {})
    const k = KEEP
    const v = (x) => (x === null || x === undefined ? 'null' : typeof x === 'number' ? x : `'${String(x).replace(/'/g, "''")}'`)
    sql(`delete from project_payments where project_id = '${P}';
      delete from project_invoices where project_id = '${P}';
      delete from quotes where id = '${T.quote}'; delete from contracts where id in ('${T.contract}', '${T.sent}');
      delete from lead_files where id in ('${T.agreement}', '${T.photo}') or (lead_id = '${L}' and rowid > ${k.files});
      delete from portal_bell_reads where homeowner_id = '${T.ho}'; delete from portal_sessions where homeowner_id = '${T.ho}';
      delete from homeowner_lead_links where id = '${T.link}'; delete from homeowner_profiles where id = '${T.ho}';
      delete from lead_events where rowid > ${k.events}; delete from notifications where rowid > ${k.notes};
      update projects set deleted_at = ${v(k.project.deleted_at)}, deleted_by = ${v(k.project.deleted_by)}, payment_template = ${v(k.project.payment_template)} where id = '${P}';
      update leads set deleted_at = ${v(k.lead.deleted_at)}, delete_reason = ${v(k.lead.delete_reason)}, stage = ${v(k.lead.stage)}, stage_before_delete = ${v(k.lead.stage_before_delete)} where id = '${L}';
      delete from lead_messages where id = 'pd-lead-msg-aisha'; delete from contracts where id = '${A.sent}'; delete from homeowner_lead_links where id = '${A.link}';
      delete from project_selection_options where selection_id in ('${T.selChosen}', '${T.selNo}'); delete from project_selections where id in ('${T.selChosen}', '${T.selNo}');
      delete from notifications where id like 'pd-bell-%'; delete from lead_files where id = '${A.file}';
      update projects set deleted_at = ${v(k.aProject.deleted_at)}, deleted_by = ${v(k.aProject.deleted_by)} where id = '${A_P}';
      update quotes set status = ${v(k.aVo.status)}, confirmed_at = ${v(k.aVo.confirmed_at)}, confirmed_by = ${v(k.aVo.confirmed_by)}, declined_at = ${v(k.aVo.declined_at)}, declined_note = ${v(k.aVo.declined_note)}, declined_by = ${v(k.aVo.declined_by)}, change_asked_at = ${v(k.aVo.change_asked_at)}, change_asked_note = ${v(k.aVo.change_asked_note)} where id = '${A_VO}';`)
    try { fs.unlinkSync(PROOF) } catch { /* gone */ }
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
