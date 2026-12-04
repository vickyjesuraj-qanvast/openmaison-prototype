// The pending calls build (2026-11-03) · package QA — Quotes: approval, the client's links, downloads, exports and the Price book. His "As
// recommended" on every card of the drawn report (pending-proposal-2026-11-03/items/<id>.json). One block per card, each asserting the rule —
// never a count from another round:
//  · c25      Their manager — the third Who approves card; a Designer's quote waits for the Manager they report to (named in Send for approval,
//             the bar, the bell); another Designer is refused; a Designer with no manager, and a Manager's own quote, go to the Owners and Admins.
//  · p1-c2    Backup approvers — several members in the one select; each hears a quote that waits; the first to answer decides, the others' rows
//             clear; a studio's one backup from before reads as a list of one.
//  · c26      Hold Download PDF and print until a quote is approved — off by default; on, its maker is held (the Preview's button and tooltip,
//             the editor's ⋮ rows, ?print=1, the lists' PDF and Excel, the PDF route); whoever approves it never is; approval releases it;
//             variation orders are left out.
//  · p1-c5    A code before a quote opens — off by default; on, the confirmation link and the view-only link show the portal sign-in's code step
//             with nothing of the quote; six digits open it (and the browser's other link of the same quote); a crafted Confirm without the code
//             is refused; the studio's own browser is never asked.
//  · c02-r203 The view-only link: the one client badge ("Private link"), "View only" in the card's first line, the sentence word for word.
//  · c27      Excel exports open as real numbers: the leads file and a quote's Download as Excel — number and date cells, a bold header that stays
//             put with filters, sized columns; the quote's sections bold, # and Item kept in view, its own Subtotal · GST · Total; 2.0's own sheet
//             reader reads it back (dates as d/m/yyyy, figures as digits) and the import wizard takes it.
//  · p1-c8    SKU, sub-category and an internal note under More details; search finds an item by its SKU; History keeps them; a line from the
//             item lands in its sub-category's sub-section inside its trade's section.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3936 NODE_PATH=<repo>/node_modules node verify-pc-qa.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const zlib = require('zlib')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'qa')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3936'
const REPO = process.env.REPO || path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const json = (q) => JSON.parse(execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString() || '[]')
let pass = 0, fail = 0
const ok = (name, cond, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const ready = async (page) => {
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(900)
  /* (the sales demo 2026-12-01, a deliberate change) audit F10: a Settings card past the module's first rests folded under its head and count — the probe opens every closed card (a press on its head) so the controls it reads are drawn */
  if (/\/settings/.test(page.url())) { await page.evaluate(() => document.querySelectorAll('[data-fold-card]:not([data-open]) button[aria-expanded="false"], [data-testid$="-fold"][data-open="false"] button[aria-expanded="false"]').forEach((b) => b.click())).catch(() => {}); await page.waitForTimeout(300) }
}
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const until = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 250)) } return fn() }

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args, cookie) {
  const id = actionId(file, name)
  if (!id) return { status: 0, value: '', missing: true }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '', raw: t }
}

/* a downloaded .xlsx, read here: the zip's entries (stored or deflated) as text */
function unzip(buf) {
  const out = {}
  let p = 0
  while (p + 30 <= buf.length && buf.readUInt32LE(p) === 0x04034b50) {
    const method = buf.readUInt16LE(p + 8), size = buf.readUInt32LE(p + 18), nl = buf.readUInt16LE(p + 26), xl = buf.readUInt16LE(p + 28)
    const name = buf.slice(p + 30, p + 30 + nl).toString(), start = p + 30 + nl + xl, data = buf.slice(start, start + size)
    out[name] = (method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8')
    p = start + size
  }
  return out
}
/* each row's cells by column (an empty cell is no cell — the column letter places it) */
const colNo = (ref) => [...ref].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1
const rowsOf = (sheet) => (sheet.match(/<row [^>]*>[\s\S]*?<\/row>/g) ?? []).map((r) => { const out = []; for (const c of r.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) ?? []) { const ref = c.match(/r="([A-Z]+)\d+"/)?.[1] ?? 'A'; out[colNo(ref)] = { ref, s: Number(c.match(/\bs="(\d+)"/)?.[1] ?? 0), t: c.match(/\bt="(\w+)"/)?.[1] ?? null, v: c.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? null, text: (c.match(/<t[^>]*>([\s\S]*?)<\/t>/)?.[1]) ?? null } } return out })
const xfsOf = (styles) => (styles.match(/<cellXfs\b[\s\S]*?<\/cellXfs>/)?.[0].match(/<xf\b[^>]*>/g) ?? []).map((x) => ({ numFmt: Number(x.match(/numFmtId="(\d+)"/)?.[1] ?? 0), font: Number(x.match(/fontId="(\d+)"/)?.[1] ?? 0), fill: Number(x.match(/fillId="(\d+)"/)?.[1] ?? 0) }))
const fmtsOf = (styles) => Object.fromEntries((styles.match(/<numFmt\b[^>]*>/g) ?? []).map((f) => [Number(f.match(/numFmtId="(\d+)"/)?.[1]), f.match(/formatCode="([^"]*)"/)?.[1]?.replace(/&quot;/g, '"')]))
/* 2.0's own sheet reader (lib/xlsx.ts) and the import's date reader, on a file — through tsx, from the checkout */
function readBack(file) {
  const src = `import { readFileSync } from 'node:fs'; import { parseXlsx } from '@/lib/xlsx'; import { readDate } from '@/lib/leads/import-values'; const b = readFileSync(${JSON.stringify(file)}); parseXlsx(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).then((g) => { console.log(JSON.stringify({ grid: g, dates: g.slice(1).map((r) => readDate(r[g[0].indexOf('Created')] ?? '').value) })) })`
  const f = path.join(dir, 'read-back.mts'); fs.writeFileSync(f, src)
  try { return JSON.parse(execSync(`npx tsx --tsconfig tsconfig.json ${JSON.stringify(f)}`, { cwd: REPO, maxBuffer: 64 * 1024 * 1024 }).toString().trim().split('\n').pop()) } finally { fs.rmSync(f, { force: true }) }
}

/* the demo's records — read, never assumed */
const Q1 = one(`select id from quotes where number = 'OM-10001' and kind = 'quote' and deleted_at is null`)   // Olivia Martinez — a Draft
const Q6 = one(`select id from quotes where number = 'OM-10006' and kind = 'quote' and deleted_at is null`)   // Harpreet Kaur — Alex and Sarah on the lead
const Q7 = one(`select id from quotes where number = 'OM-10007' and kind = 'quote' and deleted_at is null`)   // Serena Koh — with the client
const VO = one(`select q.id from quotes q join leads l on l.id = q.lead_id where q.kind = 'variation' and l.name = 'Shalini Menon' and q.deleted_at is null`)   // Sarah's project
const LEAD1 = one(`select lead_id from quotes where id = '${Q1}'`), LEAD7 = one(`select lead_id from quotes where id = '${Q7}'`)
const PHONE7 = one(`select phone from leads where id = '${LEAD7}'`)
const KEY7 = one(`select coalesce(confirm_token, id) from quotes where id = '${Q7}'`)
const QCOLS = ['status', 'approved_at', 'approved_by', 'approver_id', 'submit_note', 'submitted_at', 'submitted_by', 'review_note', 'reviewed_by', 'reviewed_at', 'sent_at', 'client_sent_at', 'visibility', 'updated_at', 'link_sent_at', 'view_token', 'view_token_at', 'view_token_by', 'confirmed_at', 'confirmed_by', 'client_viewed_at', 'client_last_viewed_at', 'client_view_count']
const draft = (id) => sql(`update quotes set status = 'Draft', approved_at = null, approved_by = null, approver_id = null, submit_note = null, submitted_at = null, submitted_by = null where id = '${id}'`)
const rulesNow = () => JSON.parse(one(`select value from settings where key = 'quote_rules'`) || '{}')
const putRules = (patch) => { const v = JSON.stringify({ ...rulesNow(), ...patch }).replace(/'/g, "''"); sql(`insert or replace into settings (key, value, updated_at) values ('quote_rules', '${v}', strftime('%s','now'))`) }
const ELEC = one(`select id from price_book_items where name = 'Electrical point, new' and deleted_at is null`) || one(`select id from price_book_items where name like 'Electrical point%' and deleted_at is null`)

;(async () => {
  const cols = (t) => json(`pragma table_info(${t})`).map((c) => c.name)
  const qcols = QCOLS.filter((c) => cols('quotes').includes(c))
  const KEEP = {
    rules: one(`select value from settings where key = 'quote_rules'`), approval: one(`select value from settings where key = 'quote_approval'`),
    you: one(`select id from members where is_you = 1`), maxNotif: Number(one(`select coalesce(max(rowid), 0) from notifications`)), readNotif: json(`select rowid, read_at from notifications where read_at is null`).map((r) => r.rowid),
    quotes: Object.fromEntries([Q1, Q6, Q7, VO].filter(Boolean).map((id) => [id, json(`select ${qcols.join(', ')} from quotes where id = '${id}'`)[0]])),
    items: new Set(json(`select id from quote_items`).map((r) => r.id)),
    elec: json(`select sku, sub_category, internal_note, updated_at, updated_by from price_book_items where id = '${ELEC}'`)[0],
    maxChange: Number(one(`select coalesce(max(rowid), 0) from price_book_changes`)),
    sessions: Number(one(`select count(*) from quote_link_sessions`)),
    maxEvents: Number(one(`select coalesce(max(rowid), 0) from lead_events`)),
    t0: Date.now(),
  }
  const putSetting = (key, value) => (value ? sql(`insert or replace into settings (key, value, updated_at) values ('${key}', '${value.replace(/'/g, "''")}', strftime('%s','now'))`) : sql(`delete from settings where key = '${key}'`))
  const browser = await chromium.launch()
  const errors = []
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 }, acceptDownloads: true })
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  for (const c of [desk, phone]) c.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
  const page = await desk.newPage()
  const mob = await phone.newPage()
  try {
    ok('the demo records are there (OM-10001 · OM-10006 · OM-10007, Shalini Menon’s variation order, the Electrical point item, Sarah reports to James)',
      !!Q1 && !!Q6 && !!Q7 && !!VO && !!ELEC && one(`select manager_id from members where id = 'sarah'`) === 'james' && one(`select role from members where id = 'james'`) === 'Manager')
    putSetting('quote_approval', '"required"')
    putRules({ approver: 'studio', backupApproverIds: [], backupApproverId: null, holdDownloads: false, askCode: false })

    /* ── c25 ── */
    await step('c25 · Settings › Quote approval › Who approves — Their manager', async () => {
      as('dane')
      await page.goto(`${BASE}/settings?section=quotes#quote-approval`); await ready(page)
      const card = page.locator('[data-testid="quote-approver-manager"]')
      ok('a third card, “Their manager”, with the card’s help line', (await words(card)).includes('Their manager') && (await words(card)).includes('A Designer’s quotes wait for the Manager they report to on Settings › Members. With no Manager set, or one who is inactive, a quote waits for an Owner or an Admin. Owners and Admins can approve any quote.'))   // (One Settings 2026-11-28, a deliberate change) the place's new name
      await card.click(); await page.waitForTimeout(900)
      ok('choosing it saves the rule (approver = manager)', await until(() => rulesNow().approver === 'manager'))
      ok('the snackbar says so, with Undo', /A Designer’s manager approves their quotes now/.test(await words(page.locator('body'))))
      await page.locator('#quote-approval').scrollIntoViewIfNeeded(); await shot(page, 'c25-settings-1440', { clip: await page.locator('#quote-approval').boundingBox().then((b) => ({ x: 0, y: Math.max(0, b.y - 8), width: 1440, height: Math.min(1024, b.height + 16) })) })
      as('dane'); await mob.goto(`${BASE}/settings?section=quotes#quote-approver`); await ready(mob)
      await mob.locator('[data-testid="quote-approver-manager"]').scrollIntoViewIfNeeded(); await shot(mob, 'c25-settings-390')
    })
    await step('c25 · Sarah’s Send for approval names James, her manager — and the quote waits for him', async () => {
      draft(Q6); as('sarah')
      await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
      await page.locator('[data-testid="quote-send"]').first().click()
      const dlg = page.locator('[data-testid="approval-dialog"]')
      await dlg.waitFor({ timeout: 8000 })
      ok('the dialog’s route is the manager’s', (await dlg.getAttribute('data-route')) === 'manager')
      const who = await words(page.locator('[data-testid="approval-who-manager"]'))
      ok('“James — Your manager — you report to James on Settings › Members”', who.includes('James') && who.includes('Your manager — you report to James on Settings › Members'), who)   // (One Settings 2026-11-28, a deliberate change) the place's new name
      ok('“An Owner or Admin can approve it too. Send to an Owner or Admin instead”', /An Owner or Admin can approve it too\. Send to an Owner or Admin instead/.test(await words(dlg)))
      ok('the note reads “Note for James”', (await dlg.locator('label, [class*="label"]').allInnerTexts()).some((t) => t.includes('Note for James')) || (await words(dlg)).includes('Note for James'))
      await shot(page, 'c25-send-1440')
      await dlg.locator('textarea').first().fill('Check the carpentry rates').catch(() => {})
      await page.locator('[data-testid="approval-send"]').click()
      ok('it waits for James (status Waiting for approval, approver = james)', await until(() => one(`select status || '|' || coalesce(approver_id, '') from quotes where id = '${Q6}'`) === 'Sent for Approval|james'))
      const told = sql(`select group_concat(member_id) from notifications where quote_id = '${Q6}' and kind = 'quote_approval' and rowid > ${KEEP.maxNotif}`)
      ok('James alone hears it (the bell)', told === 'james', told)
      await page.reload(); await ready(page)
      ok('the bar reads “Waiting for James”', /Waiting for James/.test(await words(page.locator('[data-testid="approval-bar"]'))))
      as('sarah'); await mob.goto(`${BASE}/quotes/${Q6}`); await ready(mob); await shot(mob, 'c25-waiting-390')
    })
    await step('c25 · another Designer is refused; James approves', async () => {
      as('michelle')
      const r = await call('app/quotes/actions.ts', 'approveQuote', `/quotes/${Q6}`, [Q6])
      ok('Michelle’s approval is refused in the rule’s words', r.value.includes(`It was sent to ${one("select name from members where id = 'james'")}, so only James, an Owner or an Admin approves it`) /* (the sales demo 2026-12-01, a deliberate change) the rule names the member whole (R210) and then by the given name */, r.value.slice(0, 160))
      as('james')
      await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
      ok('James sees Approve in the bar', (await page.locator('[data-testid="approval-bar"] button', { hasText: 'Approve' }).count()) > 0)
      await shot(page, 'c25-james-bar-1440', { clip: { x: 0, y: 0, width: 1440, height: 260 } })
      const a = await call('app/quotes/actions.ts', 'approveQuote', `/quotes/${Q6}`, [Q6])
      ok('James approves it', one(`select status || '|' || approved_by from quotes where id = '${Q6}'`) === 'Approved|james', a.value.slice(0, 120))
    })
    await step('c25 · a Designer with no manager, and a Manager’s own quote, go to the Owners and Admins', async () => {
      for (const who of ['alex', 'james']) {
        draft(Q6); as(who)
        await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
        await page.locator('[data-testid="quote-send"]').first().click()
        const dlg = page.locator('[data-testid="approval-dialog"]'); await dlg.waitFor({ timeout: 8000 })
        ok(`${who === 'alex' ? 'Alex (no manager)' : 'James (a Manager)'} sends to the studio’s approvers`, (await dlg.getAttribute('data-route')) === 'studio')
        await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      }
    })

    /* ── p1-c2 ── */
    await step('p1-c2 · Settings › Backup approvers takes several members', async () => {
      putRules({ approver: 'studio' }); as('dane')
      await page.goto(`${BASE}/settings?section=quotes#backup-approver`); await ready(page)
      const card = page.locator('#backup-approver')
      ok('the card’s title and help line', (await words(card)).includes('Backup approvers') && (await words(card)).includes('Members who may approve quotes and publish templates beside the Owners and Admins — pick one or more. Each one hears a quote that waits for approval; the first to answer decides.'))
      for (const id of ['james', 'germaine']) {
        await card.locator('[role="button"]:not([data-testid="fold-title"]), button:not([data-testid="fold-title"])').first().click().catch(() => card.locator('input, [class*="box"]').first().click())   /* (the sales demo 2026-12-01, a deliberate change) the card's first button is its fold head now; the field is the next; and a name ending in s takes only ’ (the house possessive: “Waits for James’ approval”) */
        await page.locator(`[data-testid="backup-pick-${id}"]`).click(); await page.waitForTimeout(800)
        await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      }
      ok('both are kept, in the order picked', await until(() => JSON.stringify(rulesNow().backupApproverIds) === '["james","germaine"]'), JSON.stringify(rulesNow()))
      ok('the field reads “James, Germaine”', (await words(card)).includes(`${one("select name from members where id = 'james'")}, ${one("select name from members where id = 'germaine'")}`) /* (the sales demo 2026-12-01, a deliberate change) members carry their surnames (R210) */)
      await card.scrollIntoViewIfNeeded(); await shot(page, 'p1-c2-settings-1440', { clip: await card.boundingBox().then((b) => ({ x: 0, y: Math.max(0, b.y - 8), width: 1440, height: b.height + 16 })) })
      await mob.goto(`${BASE}/settings?section=quotes#backup-approver`); await ready(mob); await mob.locator('#backup-approver').scrollIntoViewIfNeeded(); await shot(mob, 'p1-c2-settings-390')
    })
    await step('p1-c2 · each backup approver hears a waiting quote; the first to answer decides, the others’ rows clear', async () => {
      draft(Q6); as('alex')
      const before = Number(one(`select coalesce(max(rowid), 0) from notifications`))
      const s = await call('app/quotes/actions.ts', 'sendQuote', `/quotes/${Q6}`, [Q6, { choice: { to: 'studio' }, note: null }])
      const told = sql(`select member_id from notifications where quote_id = '${Q6}' and kind = 'quote_approval' and rowid > ${before} order by member_id`).split('\n')
      ok('Owners, Admins and both backup approvers hear it', ['dane', 'germaine', 'huimin', 'james'].every((m) => told.includes(m)), told.join(',') + ' ' + s.value.slice(0, 80))
      as('germaine')
      await call('app/quotes/actions.ts', 'approveQuote', `/quotes/${Q6}`, [Q6])
      ok('Germaine approves it', one(`select status || '|' || approved_by from quotes where id = '${Q6}'`) === 'Approved|germaine')
      const open = sql(`select member_id from notifications where quote_id = '${Q6}' and kind = 'quote_approval' and rowid > ${before} and read_at is null order by member_id`)
      ok('the others’ rows clear (read); hers stays as it was', open === 'germaine', open)
      putRules({ backupApproverIds: undefined, backupApproverId: 'alex' })
      as('dane'); await page.goto(`${BASE}/settings?section=quotes&r=1#backup-approver`); await ready(page)
      ok('a studio’s one backup from before reads as a list of one', (await words(page.locator('#backup-approver'))).includes('Alex'))
      putRules({ backupApproverIds: [], backupApproverId: null })
    })

    /* ── c26 ── */
    await step('c26 · Settings › Quote approval › Downloads — off by default, Owners and Admins switch it on', async () => {
      putRules({ approver: 'manager', holdDownloads: false }); as('dane')
      await page.goto(`${BASE}/settings?section=quotes#hold-downloads`); await ready(page)
      const row = page.locator('[data-testid="hold-downloads"]')
      ok('the switch, its words and its help', (await words(row)).includes('Downloads') && (await words(row)).includes('Hold Download PDF and print until a quote is approved') && (await words(row)).includes('its maker sees why; whoever approves it is never held'))
      draft(Q6); as('sarah')
      const off = await call('app/quotes/export-actions.ts', 'quoteDownloadHold', '/quotes', [Q6])
      ok('off (the default), nobody is held', /"held":null/.test(off.value), off.value)
      as('dane'); await page.goto(`${BASE}/settings?section=quotes#hold-downloads`); await ready(page)
      await row.locator('label').first().click(); await page.waitForTimeout(900)
      ok('switched on', await until(() => rulesNow().holdDownloads === true))
      await row.scrollIntoViewIfNeeded(); await shot(page, 'c26-settings-1440', { clip: await page.locator('#quote-approval').boundingBox().then((b) => ({ x: 0, y: Math.max(0, b.y - 8), width: 1440, height: Math.min(1024, b.height + 16) })) })
    })
    await step('c26 · its maker is held everywhere a quote downloads or prints', async () => {
      draft(Q6); as('sarah')
      await page.goto(`${BASE}/quotes/${Q6}/preview`); await ready(page)
      const btn = page.locator('[data-testid="preview-download-pdf"]')
      ok('the Preview’s Download PDF is disabled', await btn.isDisabled())
      await btn.hover({ force: true }); await page.waitForTimeout(900)
      ok('its tooltip: “Waits for James’s approval — it opens once it’s approved”', /Waits for James’s? approval — it opens once it’s approved/.test(await words(page.locator('body'))))
      await shot(page, 'c26-preview-1440', { clip: { x: 0, y: 0, width: 1440, height: 200 } })
      await page.goto(`${BASE}/quotes/${Q6}`); await ready(page)
      await page.locator('header button[aria-label="More options"]').last().click(); await page.waitForTimeout(600)
      for (const id of ['quote-menu-pdf', 'quote-menu-export', 'quote-menu-print']) {
        const r = page.locator(`[data-testid="${id}"]`)
        ok(`the editor’s ⋮ › ${id.replace('quote-menu-', '')} is held with the words under it`, (await r.getAttribute('aria-disabled')) === 'true' && /Waits for James’s? approval/.test(await words(r)))
      }
      await shot(page, 'c26-kebab-1440')
      await page.keyboard.press('Escape')
      const p2 = await desk.newPage()
      await p2.addInitScript(() => { window.__printed = 0; window.print = () => { window.__printed++ } })
      await p2.goto(`${BASE}/quotes/${Q6}/preview?print=1`); await ready(p2); await p2.waitForTimeout(1500)
      ok('?print=1 doesn’t print', (await p2.evaluate(() => window.__printed)) === 0)
      await p2.close()
      const x = await call('app/quotes/export-actions.ts', 'quoteItemsSheet', '/quotes', [Q6])
      ok('the lists’ Download as Excel is refused in the hold’s words', /Waits for James’s? approval — it opens once it’s approved/.test(x.value) && /"held":true/.test(x.value), x.value.slice(0, 160))
      const h = await call('app/quotes/export-actions.ts', 'quoteDownloadHold', '/quotes', [Q6])
      ok('the lists’ Download as PDF asks first — and is held', /Waits for James’s? approval/.test(h.value), h.value)
      const pdf = await fetch(`${BASE}/papers/pdf?path=${encodeURIComponent(`/quotes/${Q6}/preview`)}`)
      ok('the PDF route refuses the file', pdf.status === 403 && /Waits for James’s? approval/.test(await pdf.text()), pdf.status)
      /* the phone: the Quote screen's ⋮ › Download as PDF says the words */
      await mob.goto(`${BASE}/quotes/${Q6}`); await ready(mob)
      await mob.locator('[data-testid="quote-more"]').click().catch(() => {}); await mob.waitForTimeout(700)
      await mob.locator('[role="menuitem"]', { hasText: 'Download as PDF' }).first().click().catch(() => {}); await mob.waitForTimeout(900)
      ok('the phone’s Download as PDF says the words, and stays', /Waits for James’s? approval/.test(await words(mob.locator('body'))) && !/print=1/.test(mob.url()))
      await shot(mob, 'c26-phone-390')
    })
    await step('c26 · whoever approves it is never held; approval releases it; variation orders are left out', async () => {
      as('dane')
      const d = await call('app/quotes/export-actions.ts', 'quoteDownloadHold', '/quotes', [Q6])
      ok('an Owner is never held', /"held":null/.test(d.value), d.value)
      as('sarah')
      await call('app/quotes/actions.ts', 'sendQuote', `/quotes/${Q6}`, [Q6, { choice: { to: 'member', memberId: 'james' }, note: null }])
      ok('sent to James', one(`select approver_id from quotes where id = '${Q6}'`) === 'james')
      as('james')
      const j = await call('app/quotes/export-actions.ts', 'quoteDownloadHold', '/quotes', [Q6])
      ok('the member it was sent to is never held', /"held":null/.test(j.value), j.value)
      await page.goto(`${BASE}/quotes/${Q6}/preview`); await ready(page)
      ok('…their Preview’s Download PDF opens', !(await page.locator('[data-testid="preview-download-pdf"]').isDisabled()))
      as('sarah')
      ok('its maker is still held while it waits', /Waits for James’s? approval/.test((await call('app/quotes/export-actions.ts', 'quoteDownloadHold', '/quotes', [Q6])).value))
      as('james'); await call('app/quotes/actions.ts', 'approveQuote', `/quotes/${Q6}`, [Q6])
      as('sarah')
      ok('approval releases it', /"held":null/.test((await call('app/quotes/export-actions.ts', 'quoteDownloadHold', '/quotes', [Q6])).value))
      draft(VO)
      ok('a variation order in Draft is left out', /"held":null/.test((await call('app/quotes/export-actions.ts', 'quoteDownloadHold', '/quotes', [VO])).value))
    })

    /* ── p1-c5 ── */
    await step('p1-c5 · Settings › A code before a quote opens — after Signing links, off by default', async () => {
      putRules({ holdDownloads: false, askCode: false }); as('dane')
      await page.goto(`${BASE}/settings?section=quotes#quote-code`); await ready(page)
      const card = page.locator('#quote-code')
      ok('the card’s words', (await words(card)).includes('A code before a quote opens') && (await words(card)).includes('Before a quote’s link opens — the view-only link and the confirmation link — your client types a 6-digit code we text to their mobile. The signing link already asks for one.') && (await words(card)).includes('Ask the client for a code'))
      ok('it sits after Signing links (the Contracts card)', await page.evaluate(() => { const a = document.querySelector('#contracts'), b = document.querySelector('#quote-code'); return !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) && a.nextElementSibling === b }))
      const fresh = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
      const fp = await fresh.newPage(); await fp.goto(`${BASE}/confirm/${KEY7}`); await ready(fp)
      ok('off (the default), the confirmation link opens straight away', (await fp.locator('[data-testid="quote-code-step"]').count()) === 0)
      await fresh.close()
      await card.locator('label').first().click(); await page.waitForTimeout(900)
      ok('switched on', await until(() => rulesNow().askCode === true))
      await card.scrollIntoViewIfNeeded(); await shot(page, 'p1-c5-settings-1440', { clip: await card.boundingBox().then((b) => ({ x: 0, y: Math.max(0, b.y - 200), width: 1440, height: b.height + 216 })) })
    })
    await step('p1-c5 · the client’s links ask for the code first — nothing of the quote before it', async () => {
      sql(`update quotes set view_token = 'pcqaViewToken000OM7', view_token_at = strftime('%s','now') where id = '${Q7}'`)
      for (const [name, opts] of [['1440', { viewport: { width: 1440, height: 1024 } }], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
        const client = await browser.newContext(opts)
        client.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
        const cp = await client.newPage()
        await cp.goto(`${BASE}/confirm/${KEY7}`); await ready(cp)
        const stepEl = cp.locator('[data-testid="quote-code-step"]')
        ok(`${name} · the code step: “Your quote from Demo Studio”`, (await stepEl.count()) === 1 && /Your quote from /.test(await words(cp.locator('[data-testid="quote-code-title"]'))))
        const phoneTyped = PHONE7.replace(/\D/g, '').slice(-8).replace(/^(\d{4})(\d{4})$/, '$1 $2')
        ok(`${name} · “Enter the 6-digit code we sent to ${phoneTyped} to open quote OM-10007.”`, (await words(cp.locator('[data-testid="quote-code-lede"]'))) === `Enter the 6-digit code we sent to ${phoneTyped} to open quote OM-10007.`)
        ok(`${name} · six boxes and Open my quote; the stand-in says so`, (await cp.locator('[data-testid^="quote-code-digit"]').count()) === 6 && (await cp.locator('[data-testid="quote-code-open"]').innerText()) === 'Open my quote' && (await cp.locator('[data-testid="quote-code-demo"]').count()) === 1)
        const html = await cp.content()
        ok(`${name} · nothing of the quote reaches the page (no total, no line)`, !/88,704|Kitchen carpentry|Whole-home renovation/.test(html))
        await shot(cp, `p1-c5-code-${name}`, { fullPage: name === '390' })
        const crafted = await call('app/quotes/actions.ts', 'confirmQuoteOnline', `/confirm/${KEY7}`, [KEY7, 'A stranger', []])
        ok(`${name} · a Confirm sent without the code is refused (the quote stays with the client)`, one(`select status from quotes where id = '${Q7}'`) === 'Sent to Client', crafted.value.slice(0, 120))
        await cp.locator('[data-testid^="quote-code-digit"]').first().click(); await cp.keyboard.type('123456')
        await cp.locator('[data-testid="quote-code-open"]').click()
        await cp.waitForTimeout(3000); await ready(cp)
        ok(`${name} · six digits open the quote`, (await cp.locator('[data-testid="quote-code-step"]').count()) === 0 && (await cp.locator('[data-testid="confirm-page"]').count()) === 1)
        ok(`${name} · …remembered for this browser (a code session)`, Number(one(`select count(*) from quote_link_sessions where quote_id = '${Q7}'`)) > KEEP.sessions)
        await shot(cp, `p1-c5-open-${name}`)
        await cp.goto(`${BASE}/quote/pcqaViewToken000OM7`); await ready(cp)
        ok(`${name} · the quote’s view-only link opens too`, (await cp.locator('[data-testid="quote-view-page"]').count()) === 1)
        await client.close()
      }
      await page.goto(`${BASE}/confirm/${KEY7}`); await ready(page)
      ok('the studio’s own browser is never asked', (await page.locator('[data-testid="quote-code-step"]').count()) === 0)
      putRules({ askCode: false })
    })

    /* ── c02-r203 ── */
    await step('c02-r203 · the view-only link: one badge, “View only” in the card', async () => {
      for (const [name, opts] of [['1440', { viewport: { width: 1440, height: 1024 } }], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
        const client = await browser.newContext(opts)
        const cp = await client.newPage(); await cp.goto(`${BASE}/quote/pcqaViewToken000OM7`); await ready(cp); await cp.waitForTimeout(1200)
        ok(`${name} · the top bar shows the lock and “Private link”`, /Private link$/.test(await words(cp.locator('header [data-testid="private-link-badge"]'))))
        ok(`${name} · no “View only” chip in the bar`, !/View only/i.test(await words(cp.locator('header').first())))
        const eyebrow = await words(cp.locator(name === '390' ? '[data-testid="quote-view-total-eyebrow"]' : '[data-testid="quote-view-eyebrow"]'))
        ok(`${name} · “View only” in the card’s first line (${eyebrow})`, /OM-10007 · VERSION 1 ·.*VIEW ONLY$/i.test(eyebrow))
        ok(`${name} · the sentence stays word for word`, /there’s nothing to confirm or sign on this page\./.test(await words(cp.locator('body'))))
        await shot(cp, `c02-r203-${name}`)
        await client.close()
      }
    })

    /* ── c27 ── */
    await step('c27 · the leads file: numbers, dates, a header that stays put, filters, sized columns — and it reads back', async () => {
      as('dane')
      await page.goto(`${BASE}/leads`); await ready(page)
      await page.locator('button[aria-label="More options"]').first().click(); await page.waitForTimeout(500)
      await page.locator('[role="menuitem"]', { hasText: 'Export all…' }).click(); await page.waitForTimeout(700)
      const dlg = page.locator('[role="dialog"]').last()
      await dlg.locator('text=Choose file format').locator('..').click().catch(() => {})
      await page.locator('[role="option"], [role="menuitemradio"], [role="menuitem"]', { hasText: /^XLSX$/ }).first().click().catch(() => {})
      await page.waitForTimeout(300)
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), dlg.locator('button', { hasText: /^Export$/ }).click()])
      const file = path.join(dir, 'c27-leads.xlsx'); await dl.saveAs(file)
      const z = unzip(fs.readFileSync(file)), sheet = z['xl/worksheets/sheet1.xml'] ?? '', styles = z['xl/styles.xml'] ?? ''
      const rows = rowsOf(sheet), xfs = xfsOf(styles), fmts = fmtsOf(styles), headRow = rows[0] ?? []
      const head = [...headRow].map((c) => c?.text ?? '')
      const col = (label) => head.indexOf(label)
      ok('row 1 is the header — bold, on light grey', headRow.length > 0 && headRow.every((c) => xfs[c.s]?.font === 1 && xfs[c.s]?.fill === 2))
      ok('it stays put (a frozen first row) and carries the filter buttons', /<pane [^>]*ySplit="1"[^>]*state="frozen"/.test(sheet) && /<autoFilter ref="A1:/.test(sheet))
      ok('columns are sized to their content', /<col min="1" max="1" width="\d+/.test(sheet))
      const budget = rows.slice(1).map((r) => r[col('Budget (S$)')]).filter((c) => c && (c.v || c.text))
      ok('Budget is number cells with a thousands comma', budget.length > 0 && budget.every((c) => c.t === null && /^-?\d+(\.\d+)?$/.test(c.v ?? '') && /#,##0/.test(fmts[xfs[c.s].numFmt] ?? '')))
      const created = rows.slice(1).map((r) => r[col('Created')]).filter(Boolean)
      ok('Created is date cells shown as “01 Nov 2026”', created.length > 0 && created.every((c) => c.t === null && fmts[xfs[c.s].numFmt] === 'dd mmm yyyy'))
      const phoneCells = rows.slice(1).map((r) => r[col('Phone')]).filter(Boolean)
      ok('Phone stays text', phoneCells.every((c) => c.t === 'inlineStr'))
      ok('values, never formulas', !/<f>/.test(sheet))
      const back = readBack(file)
      const g = back.grid
      ok('2.0’s own reader reads it back: the header in row 1, budgets as digits, dates as d/m/yyyy the import reads', g[0]?.[0] === 'Lead name' && g.slice(1).every((r) => /^\d*$/.test(r[g[0].indexOf('Budget (S$)')] ?? '')) && back.dates.every((d) => !!d && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(d)), JSON.stringify(back.dates.slice(0, 3)))
      /* the import wizard takes it */
      await page.keyboard.press('Escape').catch(() => {})
      await page.goto(`${BASE}/leads`); await ready(page)
      await page.locator('button[aria-haspopup="menu"]', { hasText: 'New lead' }).first().click().catch(() => {}); await page.waitForTimeout(400)
      await page.locator('[role="menuitem"]', { hasText: 'Import a file' }).first().click().catch(() => {}); await page.waitForTimeout(900)
      const input = page.locator('input[type="file"]').first()
      await input.setInputFiles(file).catch(() => {}); await page.waitForTimeout(2500)
      ok(`the import wizard takes the exported file back (“Found ${rows.length - 1} rows”)`, /c27-leads\.xlsx/.test(await words(page.locator('body'))) && (await words(page.locator('body'))).includes(`Found ${rows.length - 1} rows`))
      await shot(page, 'c27-reimport-1440')
      await page.keyboard.press('Escape').catch(() => {})
    })
    await step('c27 · a quote’s Download as Excel: money as numbers, bold sections, # and Item kept, its own Subtotal · GST · Total', async () => {
      as('dane')
      await page.goto(`${BASE}/leads/${LEAD1}/quotes`); await ready(page)
      const title = one(`select title from quotes where id = '${Q1}'`)
      const kebab = page.locator(`button[aria-label="More actions for ${title}"]`).first()
      await kebab.locator('xpath=ancestor::*[@role="row" or contains(@class, "row")][1]').hover().catch(() => {})
      await kebab.click({ force: true }); await page.waitForTimeout(500)
      await page.locator('[role="menuitem"]', { hasText: 'Download as Excel' }).first().click()
      const dlg = page.locator('[role="dialog"]').last(); await dlg.waitFor({ timeout: 8000 })
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), dlg.locator('button', { hasText: /^Export$/ }).click()])
      const file = path.join(dir, 'c27-items.xlsx'); await dl.saveAs(file)
      const z = unzip(fs.readFileSync(file)), sheet = z['xl/worksheets/sheet1.xml'] ?? '', styles = z['xl/styles.xml'] ?? ''
      const rows = rowsOf(sheet), xfs = xfsOf(styles), fmts = fmtsOf(styles)
      const head = [...rows[0]].map((c) => c?.text ?? '')
      const ti = head.indexOf('Total'), ii = head.indexOf('Item')
      ok('# and Item stay put when you scroll sideways (two frozen columns)', /<pane xSplit="2" ySplit="1"/.test(sheet))
      const groups = json(`select name from quote_items where quote_id = '${Q1}' and kind = 'group'`).map((r) => r.name)
      const sectionRows = rows.slice(1).filter((r) => groups.includes(r[ii]?.text))
      ok('the section rows are bold', sectionRows.length > 0 && sectionRows.every((r) => r.filter((c) => c.text || c.v).every((c) => xfs[c.s]?.font === 1)))
      const money = rows.slice(1).map((r) => r[ti]).filter((c) => c && c.v)
      ok('money is number cells with two decimals', money.length > 0 && money.every((c) => c.t === null && /#,##0\.00/.test(fmts[xfs[c.s].numFmt] ?? '')))
      const label = (r) => r[ii]?.text
      const tail = rows.filter((r) => /^(Subtotal|GST|Total)/.test(label(r) ?? ''))
      const total = tail.find((r) => label(r) === 'Total')
      const amount = Number(one(`select amount_minor from quotes where id = '${Q1}'`)) / 100
      ok('the sheet ends with Subtotal · GST n% · Total', tail.length >= 3 && label(tail[0]) === 'Subtotal' && /^GST \d+(\.\d+)?%$/.test(label(tail[1]) ?? '') && label(tail[tail.length - 1]) === 'Total', tail.map(label).join(' · '))
      ok(`the Total is the quote’s own (S$${amount.toFixed(2)})`, !!total && Math.abs(Number(total[ti]?.v) - amount) < 0.005, total?.[ti]?.v)
      ok('Subtotal and Total are bold', [tail[0], total].every((r) => r && r.filter((c) => c.text || c.v).every((c) => xfs[c.s]?.font === 1)))
      ok('the filter covers the lines, not the totals', (sheet.match(/<autoFilter ref="A1:[A-Z]+(\d+)"/)?.[1] ?? '') === String(rows.length - tail.length))
    })

    /* ── p1-c8 ── */
    await step('p1-c8 · More details: SKU, Sub-category, Internal note — kept, searched, in History', async () => {
      as('dane')
      await page.goto(`${BASE}/company/price-book?open=${ELEC}`); await ready(page)
      const dlg = page.locator('[data-testid="item-dialog"]'); await dlg.waitFor({ timeout: 8000 })
      ok('More details sits under Website link, folded on an item with none', (await page.locator('[data-testid="item-more-toggle"]').count()) === 1 && (await page.locator('[data-testid="item-more-fields"]').count()) === 0)
      await page.locator('[data-testid="item-more-toggle"]').click(); await page.waitForTimeout(300)
      const f = page.locator('[data-testid="item-more-fields"]')
      ok('its three fields and their helpers', /Your own code — searchable, never printed/.test(await words(f)) && /A line from this item lands under it in its trade’s section/.test(await words(f)) && /For the studio only — never on a quote or the client’s page/.test(await words(f)))
      await f.locator('input').nth(0).fill('EL-0042'); await f.locator('input').nth(1).fill('Lighting points'); await f.locator('input').nth(2).fill('Price from Lim Electrical, Oct 2026 — check before a commercial job')
      await shot(page, 'p1-c8-dialog-1440')
      await page.locator('[role="dialog"] button', { hasText: /^Save$/ }).click()
      ok('saved on the item', await until(() => one(`select sku || '|' || sub_category || '|' || internal_note from price_book_items where id = '${ELEC}'`) === 'EL-0042|Lighting points|Price from Lim Electrical, Oct 2026 — check before a commercial job'))
      ok('History keeps the change', /"sku"/.test(one(`select changes from price_book_changes where item_id = '${ELEC}' and rowid > ${KEEP.maxChange} order by rowid desc`)))
      await page.goto(`${BASE}/company/price-book`); await ready(page)
      /* (r19 2026-12-03, a deliberate change — REG-8310: Settings' own search is a glyph in its list's head, its box folded until pressed — the
         Price book's search is the first one in sight) */
      await page.locator('input[type="search"]:visible, input[placeholder*="Search"]:visible').first().fill('EL-0042'); await page.waitForTimeout(900)
      ok('search finds it by its SKU', /Electrical point/.test(await words(page.locator('main'))))
      await mob.goto(`${BASE}/company/price-book?open=${ELEC}`); await ready(mob); await mob.locator('[data-testid="item-more-fields"]').scrollIntoViewIfNeeded().catch(() => {}); await shot(mob, 'p1-c8-dialog-390')
    })
    await step('p1-c8 · a line from the item lands in its sub-category’s sub-section, inside its trade’s section', async () => {
      as('dane')
      /* the item's trade's section — the Price book modal adds into it (items-section.tsx `sectionForTrade`); OM-10001 has none yet, so one is made */
      await call('app/quotes/items-actions.ts', 'addQuoteItem', `/quotes/${Q1}`, [Q1, { kind: 'group', name: 'Electrical' }])
      const sec = one(`select id from quote_items where quote_id = '${Q1}' and kind = 'group' and parent_id is null and name = 'Electrical' order by created_at desc limit 1`)
      const r = await call('app/quotes/items-actions.ts', 'addQuoteItem', `/quotes/${Q1}`, [Q1, { priceBookItemId: ELEC, parentId: sec }])
      const line = one(`select id from quote_items where quote_id = '${Q1}' and price_book_item_id = '${ELEC}' order by created_at desc limit 1`)
      const sub = one(`select parent_id from quote_items where id = '${line}'`)
      ok('a sub-section “Lighting points” inside the section', one(`select name || '|' || parent_id || '|' || kind from quote_items where id = '${sub}'`) === `Lighting points|${sec}|group`, r.value.slice(0, 100))
      await call('app/quotes/items-actions.ts', 'addQuoteItem', `/quotes/${Q1}`, [Q1, { priceBookItemId: ELEC, parentId: sec }])
      ok('a second pick joins the same sub-section', Number(one(`select count(*) from quote_items where quote_id = '${Q1}' and kind = 'group' and parent_id = '${sec}' and name = 'Lighting points'`)) === 1 && Number(one(`select count(*) from quote_items where parent_id = '${sub}'`)) === 2)
      ok('the internal note never reaches the quote line', !one(`select coalesce(description, '') || coalesce(description_html, '') from quote_items where id = '${line}'`).includes('Lim Electrical'))
      await page.goto(`${BASE}/quotes/${Q1}?section=items`); await ready(page)
      await page.locator(`[data-item-id="${sub}"]`).first().scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(600)
      ok('the editor shows the sub-section in its section', (await page.locator(`[data-item-id="${sub}"]`).count()) > 0)
      await shot(page, 'p1-c8-quote-1440')
    })

    ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '))
  } finally {
    /* put back what it changed */
    for (const [id, row] of Object.entries(KEEP.quotes)) { if (!row) continue; sql(`update quotes set ${Object.entries(row).map(([k, v]) => `${k} = ${v === null ? 'null' : typeof v === 'number' ? v : `'${String(v).replace(/'/g, "''")}'`}`).join(', ')} where id = '${id}'`) }
    const added = json(`select id from quote_items`).map((r) => r.id).filter((id) => !KEEP.items.has(id))
    if (added.length) sql(`delete from quote_items where id in (${added.map((id) => `'${id}'`).join(',')})`)
    if (KEEP.elec) sql(`update price_book_items set sku = ${KEEP.elec.sku === null ? 'null' : `'${KEEP.elec.sku}'`}, sub_category = ${KEEP.elec.sub_category === null ? 'null' : `'${KEEP.elec.sub_category}'`}, internal_note = ${KEEP.elec.internal_note === null ? 'null' : `'${String(KEEP.elec.internal_note).replace(/'/g, "''")}'`}, updated_at = ${KEEP.elec.updated_at ?? 'null'}, updated_by = ${KEEP.elec.updated_by === null ? 'null' : `'${KEEP.elec.updated_by}'`} where id = '${ELEC}'`)
    sql(`delete from price_book_changes where rowid > ${KEEP.maxChange}`)
    sql(`delete from notifications where rowid > ${KEEP.maxNotif}`)
    if (KEEP.readNotif.length) sql(`update notifications set read_at = null where rowid in (${KEEP.readNotif.join(',')})`)
    sql(`delete from lead_events where rowid > ${KEEP.maxEvents}`)
    sql(`delete from quote_link_sessions where created_at >= ${KEEP.t0 - 1000}`)
    putSetting('quote_rules', KEEP.rules); putSetting('quote_approval', KEEP.approval)
    if (KEEP.you) as(KEEP.you)
    await browser.close()
  }
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
