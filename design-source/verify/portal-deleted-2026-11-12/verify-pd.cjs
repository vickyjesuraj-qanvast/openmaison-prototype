// Round 6 · fix10, item 8 (2026-11-12 — Yash's rule, Vicky's go; REG-5442…5448): a deleted project keeps its money and documents on its client's portal.
//  1 · Tan Wei Ling (P-2026-005, the demo's deleted project, a direct one — her client record went into the trash with it) signs in: Home says
//      "Demo Studio closed this project. Your invoices, payments and documents stay here.", no state card, its Payments card; the tabs are Home ·
//      Payments · Files (and About while it has something); What needs you holds its payment only
//  2 · every section it leaves goes home (schedule · updates · choices · designs · floor plan · messages · issues); the questions page too
//  3 · Payments: its invoices, a receipt, I have paid still works (to confirm, the studio hears it)
//  4 · Files: Quotes · Contract · Payment receipts; of the files shown, the agreement stays and the site photo leaves — the file route the same
//  5 · the bell rings its money rows only; the no-login invoice and receipt links keep opening
//  5b · (REG-5449) its Signed agreement's link keeps opening (signed); an agreement out for signature on it stays inactive
//  6 · Benjamin Han holding Tan's home too (one number, two homes): every tab stays for his live project, the closed one says its line under its
//      place, the Schedule lists his home alone, Payments both, the bell rings Tan's money rows only
//  7 · Restore brings everything back: no line, the tabs back, Before work starts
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
const T = { inv1: 'pd-inv-deposit', inv2: 'pd-inv-completion', pay: 'pd-pay-deposit', quote: 'pd-quote-signed', contract: 'pd-contract-signed', sent: 'pd-contract-sent', ho: 'pd-ho-tan', link: 'pd-link-tan', agreement: 'pd-file-agreement', photo: 'pd-file-photo' }
const TOK = { inv1: 'pdInvoiceDepositTok0001', rct: 'pdReceiptDepositTok0001' }
const PROOF = path.join(dir, 'pd-proof.png')

;(async () => {
  if (!P || !L || !BEN_HO) { console.error('P-2026-005 (Tan Wei Ling, deleted) and Benjamin Han’s portal client are needed'); process.exit(2) }
  if (one(`select count(*) from homeowner_profiles where phone = '${TAN_PHONE}'`) !== '0') { console.error('Tan Wei Ling’s number already has a portal client on this DB'); process.exit(2) }
  fs.writeFileSync(PROOF, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'))
  const KEEP = {
    project: JSON.parse(execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select deleted_at, deleted_by, payment_template from projects where id = '${P}'"`).toString())[0],
    lead: JSON.parse(execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "select deleted_at, delete_reason, stage, stage_before_delete from leads where id = '${L}'"`).toString())[0],
    events: one(`select coalesce(max(rowid), 0) from lead_events`), notes: one(`select coalesce(max(rowid), 0) from notifications`), files: one(`select coalesce(max(rowid), 0) from lead_files`),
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
    insert into lead_files (id, lead_id, kind, name, thumb, created_at, mime, shown_to_client_at) values ('${T.agreement}', '${L}', 'pdf', 'Signed agreement — Tan Wei Ling.pdf', null, ${NOW - 20 * D}, 'application/pdf', ${NOW - 20 * D}), ('${T.photo}', '${L}', 'image', 'Kitchen site photo.jpg', '/figma-assets/file-thumb-1.png', ${NOW - 10 * D}, 'image/jpeg', ${NOW - 10 * D});`)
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
      ok(['quotes', 'agreements', 'receipts'].every((g) => groups.includes(g)) && !groups.includes('selections'), 'Documents: Quotes · Contract · Payment receipts', groups)
      const shared = await t.locator('[data-testid="portal-shared-group"]').evaluateAll((gs) => gs.map((g) => g.getAttribute('data-group')))
      ok(shared.includes('contracts') && !shared.includes('site-photos'), 'of the files shown, the agreement stays and the site photo leaves', shared)
      await shot(t, 'pd-files-closed-1440', { fullPage: true })
      const a = await t.request.get(`${BASE}/my/${SLUG}/file/${T.agreement}`, { headers: { accept: 'application/pdf' }, maxRedirects: 0 })
      const ph = await t.request.get(`${BASE}/my/${SLUG}/file/${T.photo}`, { headers: { accept: 'image/*' }, maxRedirects: 0 })
      ok(a.status() !== 404 && ph.status() === 404, 'the file route: the agreement opens, the photo answers not found', [a.status(), ph.status()])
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
      ok(await a.locator('[data-testid="link-notice"][data-state="inactive"]').count() === 1 && await a.locator('[data-testid="signing-page"]').count() === 0, 'one out for signature on the closed project stays inactive')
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
      update leads set deleted_at = ${v(k.lead.deleted_at)}, delete_reason = ${v(k.lead.delete_reason)}, stage = ${v(k.lead.stage)}, stage_before_delete = ${v(k.lead.stage_before_delete)} where id = '${L}';`)
    try { fs.unlinkSync(PROOF) } catch { /* gone */ }
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
