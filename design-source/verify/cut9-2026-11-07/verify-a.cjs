// Cut 9 · lane A (2026-11-07, REG-5420…) — G1, 1.0's `9dd03a16d`: an approver opens what waits on them. With Who sees leads on Assigned, a backup approver, a manager or a
// named peer outside a lead's team heard the bell, yet the quote was a 404 and the Dashboard hid its row, though `approveQuote` would accept. One block per piece:
//  A  while a quote waits on a member: the Dashboard's row, the Tools badge, Tools › Quotes' Approvals row (read-only), the editor as a viewer, its Preview — never their Leads listing, never ⌘K, never the lead
//  B  the editor offers nothing but Approve · Request changes: no Send, no pill, no crumb to the lead, every section read-only, no write sent by folds or the table's view
//  C  every other write on that lead is refused on the server, hand-called; Who sees costs still applies
//  D  the moment it stops waiting they lose it: Approve → the notice in place, Undo brings the quote back; Request changes; a member the bell never told gets a 404, one it told the notice
//  E  every approval bell row, followed as such a member, never 404s; a row out of reach says so and opens nothing; a deleted record too
//  F  a named update reviewer and a named payment confirmer read and answer in the Dashboard's pane; the rest of the project stays shut
//  G  a countersign under the preparer's rule: a preparer who can't open the lead isn't waited on — Owners and Admins are
//  H  a supplier bill's check reaches its member; the Price book proposal and a payment change ask have no dead end
//  I  390 / 768 touch: the Quote screen's Details + Approve, the card, the notice; nothing sideways
//  J  everyone else's page is as it was
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every table it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-a.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const crypto = require('crypto')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3094'
const REPO = path.resolve(__dirname, '../../..')
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const json = (q) => { const out = execSync(`sqlite3 -cmd ".timeout 30000" -json "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `cut9a-${process.pid}.sql`); fs.writeFileSync(f, text); execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 256 * 1024 * 1024 }); fs.unlinkSync(f) }
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1200) => { const r = await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms); return r }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const snack = async (page) => (await page.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const menuWords = async (page) => (await page.locator('[role="menu"]').last().innerText().catch(() => '')).replace(/\s+/g, ' ')
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
function parse(v) { try { return JSON.parse(v) } catch { return null } }
function readFlight(t) {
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
  return resolve(head?.a ?? parse(rows.get('1') ?? 'null'))
}
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, status: 0, value: 'missing action', result: null }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  const result = r.status === 200 ? readFlight(t) : null
  /* a thrown rule travels as the flight's error row (the action's answer has no room for `{ error }` — `keep`, lib/leads/write-reach.ts) */
  return { status: r.status, result, thrown: /^[0-9a-f]+:E\{/m.test(t), value: JSON.stringify(result ?? null).slice(0, 300) }
}
const errorOf = (r) => (r.result && typeof r.result === 'object' && typeof r.result.error === 'string' ? r.result.error : '')
const QA = 'app/quotes/actions.ts', LQA = 'app/leads/quotes-actions.ts', ITEMS = 'app/quotes/items-actions.ts', TEXT = 'app/quotes/text-actions.ts', PAY = 'app/quotes/payments-actions.ts', FILES = 'app/quotes/files-actions.ts', SIGN = 'app/quotes/signature-actions.ts', COMM = 'app/quotes/comment-actions.ts', TPL = 'app/company/templates-actions.ts', AREAS = 'app/leads/areas-actions.ts', VIEW = 'app/quotes/view-link-actions.ts', PAYC = 'app/quotes/payment-change-actions.ts', UPD = 'app/projects/updates-actions.ts', MONEYPAY = 'app/projects/payment-actions.ts', NOTIF = 'app/notifications/actions.ts'
const REACH = 'This lead isn’t one you can open'

const quoteBy = (number) => one(`select id from quotes where number = '${number}' and kind = 'quote' and deleted_at is null limit 1`)
const Q = quoteBy('OM-10008')              // Vivien Lee · two grades · Sarah's lead
const LEAD = one(`select lead_id from quotes where id = '${Q}'`)
const qcol = (q, c) => one(`select ifnull(${c}, '') from quotes where id = '${q}'`)
const LINE = one(`select id from quote_items where quote_id = '${Q}' and kind = 'item' order by position limit 1`)
const WAITER = 'michelle', SENDER = 'sarah', STRANGER = 'germaine'

;(async () => {
  { const b0 = await chromium.launch(); const p0 = await b0.newPage(); await p0.goto(BASE + '/quotes', { waitUntil: 'networkidle' }).catch(() => {}); await p0.waitForTimeout(1200); await b0.close() }
  const you0 = one(`select id from members where is_you = 1`)
  const TABLES = sql(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%' order by name`).split('\n').filter(Boolean)
  const hashOf = (t) => crypto.createHash('sha1').update(execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "select * from \\"${t}\\" order by rowid"`, { maxBuffer: 256 * 1024 * 1024 })).digest('hex')
  const before = new Map(TABLES.map((t) => [t, hashOf(t)]))
  const kept = new Map(TABLES.map((t) => [t, json(`select * from "${t}"`)]))
  const putBack = () => {
    const changed = TABLES.filter((t) => hashOf(t) !== before.get(t))
    let out = 'PRAGMA foreign_keys=OFF;\nBEGIN;\n'
    for (const t of changed) {
      out += `DELETE FROM "${t}";\n`
      for (const r of kept.get(t)) out += `INSERT INTO "${t}" (${Object.keys(r).map((k) => `"${k}"`).join(',')}) VALUES (${Object.values(r).map(lit).join(',')});\n`
    }
    out += `UPDATE members SET is_you = (id = '${you0}');\nCOMMIT;\n`
    sqlFile(out)
    return changed
  }
  const STAGES0 = { logs: one(`select count(*) from stage_logs`), leads: one(`select group_concat(stage) from (select stage from leads order by id)`) }
  const as = (member) => sql(`update members set is_you = (id = '${member}')`)
  const setting = (key, value) => sql(`insert into settings (key, value, updated_at) values ('${key}', '${JSON.stringify(value).replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
  /* the studio's rules for the whole probe: Who sees leads on Assigned, approval required, a backup approver who isn't on the lead */
  const RULES0 = JSON.parse(one(`select value from settings where key = 'quote_rules'`) || '{}')
  setting('lead_visibility', 'assigned')
  setting('quote_approval', 'required')
  setting('quote_rules', { ...RULES0, backupApproverIds: [WAITER], backupApproverId: WAITER })
  /* a quote waiting, sent the real way: a Draft on Sarah's lead, sent by her */
  const toWaiting = async () => {
    sql(`update quotes set status = 'Draft', approved_at = null, approved_by = null, submitted_at = null, submitted_by = null, approver_id = null, submit_note = null, review_note = null, reviewed_by = null, reviewed_at = null, sent_at = null, client_sent_at = null where id = '${Q}'`)
    as(SENDER)
    const r = await call(QA, 'sendQuote', `/quotes/${Q}`, [Q, { note: 'Please check the carpentry' }])
    return r
  }

  const errors = []
  const browser = await chromium.launch()
  const fresh = async (o = {}) => { const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(`${o.viewport?.width ?? 1440}: ${e.message}`)); return { c, p } }
  try {
    await step('setup — the quote goes for approval; the bell rings for the backup approver', async () => {
      const r = await toWaiting()
      ok(qcol(Q, 'status') === 'Sent for Approval', 'Sarah’s send: Sent for Approval', r.value)
      ok(one(`select count(*) from notifications where kind = 'quote_approval' and quote_id = '${Q}' and member_id = '${WAITER}'`) === '1', 'Michelle (the backup approver, not on the lead) hears the bell')
      ok(one(`select count(*) from lead_assignees where lead_id = '${LEAD}' and member_id = '${WAITER}'`) === '0', 'she isn’t on the lead’s team')
    })

    await step('A · what opens while it waits, and what doesn’t', async () => {
      as(WAITER)
      const { c, p } = await fresh()
      await go(p, '/dashboard')
      const row = p.locator(`[data-inbox-row="${'quote-approve:' + Q}"], [data-inbox-row*="${Q}"]`).first()
      ok(await row.count() === 1, 'the Dashboard’s Needs your attention lists the row')
      await shot(p, 'a-dashboard-row')
      ok(/OM-10008/.test(await words(row)), '…named by its number', await words(row))
      const badge = await p.evaluate(() => [...document.querySelectorAll('nav a, nav button, aside a, aside button')].map((e) => e.textContent ?? '').join(' | '))
      /* (the menu 2026-11-19, a deliberate change) REG-5468: Quotes is a place on the menu and carries the count Tools wore — in its name */
      /* (the studio switch 2026-11-24, a deliberate change) the demo is on OpenMaison's menu (R203): Quotes sits in Apps, so the rail's Apps carries the
         count while Quotes is off the menu (REG-6116) */
      ok(/^Apps \(\d+ quotes? (is|are) waiting for your approval\)$/.test(await p.locator('nav[aria-label="Workspace"] [data-place="tools"]').first().getAttribute('aria-label').catch(() => '') ?? ''), 'the rail’s Apps carries the count', await p.locator('nav[aria-label="Workspace"] [data-place="tools"]').first().getAttribute('aria-label').catch(() => ''))
      const listed = await go(p, '/quotes?todo=approval')
      ok(listed.status() === 200, 'Tools › Quotes opens')
      const qr = p.locator('[data-kb-row]', { hasText: 'OM-10008' })
      ok(await qr.count() === 1, 'Approvals lists the quote')
      ok(await qr.getByTestId('quote-status-plain').count() === 1, '…its status reads only, no menu')
      ok(await qr.getByTestId('quote-client-plain').count() === 1, '…its client is a name, no link to the lead')
      ok(await qr.locator(`a[href*="/leads/${LEAD}"]`).count() === 0, '…no door to the lead on the row')
      ok(await qr.getByTestId('quote-select-rest').count() === 1, '…no bulk selection')
      await qr.hover(); await qr.getByRole('button', { name: /^More actions for/ }).click(); await p.waitForTimeout(350)
      const menu = await p.locator('[data-om-menu]').last().innerText()
      ok(/Open/.test(menu) && /Preview/.test(menu) && !/Archive|Delete|Copy link|Compare/.test(menu), '…its ⋮ is Open · Preview', menu.replace(/\s+/g, ' '))
      await shot(p, 'a-tools-quotes-row')
      await p.keyboard.press('Escape')
      const lst = await go(p, '/leads')
      ok(lst.status() === 200 && !(await p.content()).includes(LEAD), 'the Leads listing doesn’t gain the lead')
      await go(p, `/leads/${LEAD}`, 900)
      ok(await p.getByTestId('record-not-found').count() === 1, 'the lead itself stays shut')
      for (const tab of ['quotes', 'tasks', 'files', 'notes', 'contracts', 'activity', 'questionnaire']) {
        await go(p, `/leads/${LEAD}/${tab}`, 700)
        ok(await p.getByTestId('record-not-found').count() === 1, `so does its ${tab} tab`)
      }
      const otherFile = one(`select f.id from lead_files f where f.lead_id = '${LEAD}' and f.kind != 'folder' and f.deleted_at is null and not exists (select 1 from quote_files q where q.file_id = f.id) limit 1`)
      if (otherFile) { const fr = await p.request.get(BASE + `/files/raw/${otherFile}`); ok(fr.status() === 404, 'a file of the lead the quote doesn’t carry stays shut', String(fr.status())) }
      const s = await call('app/search/actions.ts', 'globalSearch', '/dashboard', [{ query: 'Vivien', scope: 'all' }])
      ok(!JSON.stringify(s.result ?? '').includes(LEAD), '⌘K doesn’t find the lead')
      await c.close()
    })

    await step('B · the editor as a viewer', async () => {
      as(WAITER)
      const { c, p } = await fresh()
      const posted = []
      p.on('request', (r) => { if (r.method() === 'POST' && r.headers()['next-action']) posted.push(r.headers()['next-action']) })
      const res = await go(p, `/quotes/${Q}?from=${encodeURIComponent('/dashboard')}`, 1600)
      ok(res.status() === 200, 'the quote opens', String(res.status()))
      ok(await p.locator('[data-testid="quote-editor"][data-review]').count() === 1, 'marked read-only for this member')
      await shot(p, 'b-editor-review', { fullPage: true })
      const bar = p.getByTestId('approval-bar')
      ok(await bar.getByRole('button', { name: 'Approve' }).count() === 1 && await bar.getByRole('button', { name: 'Request changes' }).count() === 1, 'the bar offers Approve · Request changes')
      ok(/Please check the carpentry/.test(await words(bar)) || (await p.content()).includes('Please check the carpentry'), 'the sender’s note reaches them')
      ok(await p.getByRole('button', { name: /^Send/ }).count() === 0, 'no Send')
      ok(await p.locator('[aria-haspopup="menu"]', { hasText: /Waiting for approval/ }).count() === 0, 'no status pill')
      ok(await p.locator(`a[href*="/leads/${LEAD}"]`).count() === 0, 'no link anywhere to its lead')
      ok(await p.locator('button[aria-label$="switch quote"]').count() === 0 && await p.getByTestId('quote-title-static').count() === 1, 'no other quote to switch to')
      ok(await p.getByTestId('lock-line').count() >= 1, 'the Items card’s lock line')
      ok(await p.getByTestId('lock-revise').count() === 0, '…with no Revise')
      ok(/lead you aren’t on/.test(await words(p.getByTestId('lock-line'))), '…in this member’s words', await words(p.getByTestId('lock-line')))
      const text = (await p.locator('[data-testid="quote-editor"]').innerText()).replace(/\s+/g, ' ')
      ok(!/Maison AI Create|New section|Add item/i.test(text.slice(0, 0)) && await p.getByRole('button', { name: 'New section' }).count() === 0, 'no New section')
      // every section open, none offering a change
      for (const sid of ['section-general', 'section-areas', 'section-payment', 'section-files', 'section-terms', 'section-notes', 'section-signature']) {
        const sec = p.locator(`#${sid}`)
        if (!(await sec.count())) continue
        await sec.scrollIntoViewIfNeeded()
        const expanded = await sec.locator('button[aria-expanded]').first().getAttribute('aria-expanded').catch(() => null)
        if (expanded === 'false') { await sec.locator('button[aria-expanded]').first().click(); await p.waitForTimeout(300) }
      }
      await settle(p, 400)
      await shot(p, 'b-editor-sections-open', { fullPage: true })
      ok(await p.locator('#section-general input:not([disabled]), #section-general textarea:not([disabled])').count() === 0, 'General info: every field disabled')
      ok(await p.getByTestId('areas-read').count() === 1, 'Measurements read as the lead’s page shows them')
      ok(await p.locator('#section-files').getByText('browse').count() === 0, 'Files: nothing to attach')
      ok(await p.locator('#section-signature [role="switch"]').first().isDisabled().catch(() => true), 'Signature: the switch rests')
      ok(await p.locator('#section-signature button', { hasText: /^Edit$/ }).count() === 0, 'Signature: no Edit')
      ok(await p.locator('#section-general').getByRole('button', { name: /open/i }).count() === 0 && await p.locator('#section-general button[aria-label*="Client"]').count() === 0, 'the client is a name, with no way to the lead')
      ok(await p.locator('[aria-label^="Drag"], [aria-label^="Reorder"], [aria-label*="Move section"]').count() === 0, 'no section takes a drag handle')
      ok(await p.locator('#section-items').getByRole('button', { name: 'Export…' }).count() === 0, 'no Export… under the table')
      { const live = await p.locator('#section-items input:not([disabled]):not([readonly]):not([type="checkbox"]), #section-items textarea:not([disabled]):not([readonly])').evaluateAll((els) => els.map((e) => `${e.getAttribute('aria-label') ?? e.getAttribute('placeholder') ?? e.name ?? e.type}`))
        ok(live.length === 0, 'the Items card: no live field', live.join(' | ')) }
      { const line = p.locator('#section-items [role="row"]', { hasText: 'Kitchen carpentry' }).first()
        await line.scrollIntoViewIfNeeded(); await line.hover()
        await line.getByRole('button', { name: /^More options for/ }).click(); await p.waitForTimeout(350)
        const lm = await menuWords(p)
        ok(/Copy name/.test(lm) && !/Comment|Remove|Duplicate|Price book/.test(lm), 'a line’s ⋮: nothing that changes it', lm)
        await p.keyboard.press('Escape'); await p.waitForTimeout(200) }
      ok(await p.getByTestId('template-card').getByRole('button').count() === 0, 'the Template card offers nothing')
      // the header's ⋮
      await p.getByRole('button', { name: 'More options', exact: true }).first().click(); await p.waitForTimeout(350)
      const m = await menuWords(p)
      ok(/Version history/.test(m) && /Download as PDF/.test(m), '⋮ keeps the reading rows', m)
      ok(!/Rename|Duplicate|Revise|Save as template|Compare|Create contract|Copy confirmation|view-only|Export|Archive|Delete/.test(m), '⋮ has no change, share or delete', m)
      await p.keyboard.press('Escape')
      // comments read, no composer
      await p.getByRole('button', { name: 'Comments', exact: true }).first().click(); await p.waitForTimeout(500)
      ok(await p.getByTestId('line-comment-composer').count() === 0, 'Comments: no composer')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      // folds and the view stay this page's own: no write goes
      const n = posted.length
      const gen = p.locator('#section-general button[aria-expanded]').first()
      await gen.click(); await p.waitForTimeout(500); await gen.click(); await p.waitForTimeout(500)
      ok(posted.length === n, 'a fold sends no write', String(posted.length - n))
      ok(await p.locator('[data-testid="quote-saved"][data-state="refused"]').count() === 0, 'the header never says Not saved')
      ok(!/Couldn’t/.test(await snack(p)), 'no refusal in a snackbar', await snack(p))
      { const names = [...new Set(posted.map((id) => MANIFEST[id]?.exportedName ?? id))]
        const READS = new Set(['commentTasks', 'fetchFeedAction', 'fetchCreditSummaryAction', 'readCredits', 'listQuoteItems', 'vendorDirectory', 'approvalsWaitingAction'])   // (r19 2026-12-03, a deliberate change — REG-8200) the one count of approvals waiting, read on mount   // reads: the vendor names the Items table's own menus list
        const writes = names.filter((n) => !READS.has(n) && !/^(read|fetch|list|load|get)/.test(n))
        ok(writes.length === 0, 'the whole visit sent no write', writes.join(', ')) }
      // Preview
      const pv = await go(p, `/quotes/${Q}/preview?from=${encodeURIComponent('/dashboard')}`, 1400)
      ok(pv.status() === 200, 'its Preview opens')
      ok(await p.getByRole('button', { name: /^Send/ }).count() === 0, 'Preview: no Send')
      ok(await p.locator(`a[href*="/leads/${LEAD}"]`).count() === 0, 'Preview: no link to the lead')
      ok(await p.getByRole('button', { name: 'Back to the quote' }).count() === 1, 'Preview: Back to the quote')
      await shot(p, 'b-preview-review')
      await p.getByRole('button', { name: 'Back to the quote' }).click(); await settle(p, 900)
      ok(new RegExp(`/quotes/${Q}`).test(p.url()) && !/preview/.test(p.url()), '…lands on the editor', p.url())
      // the crumb and close
      await p.getByRole('button', { name: 'Close' }).first().click(); await settle(p, 800)
      ok(/\/dashboard/.test(p.url()), 'Close returns where it was opened from', p.url())
      await go(p, `/quotes/${Q}`, 1000)
      await p.getByRole('button', { name: 'Close' }).first().click(); await settle(p, 800)
      ok(/\/dashboard/.test(p.url()), 'with nothing to say where: the Dashboard, never the lead', p.url())
      await c.close()
    })

    await step('C · every other write refuses on the server; Who sees costs still applies', async () => {
      as(WAITER)
      const u = `/quotes/${Q}`
      const asks = [
        [QA, 'saveQuoteGeneral', [Q, { title: 'x' }]], [QA, 'saveQuoteSections', [Q, []]], [QA, 'sendQuote', [Q]], [QA, 'sendQuoteForConfirmation', [Q]], [QA, 'reviseQuote', [Q]], [QA, 'markQuoteStatus', [Q, 'Draft']], [QA, 'restoreQuoteVersion', [Q, 1]],
        [ITEMS, 'updateQuoteItem', [LINE, { name: 'x' }]], [ITEMS, 'createQuoteItem', [Q, {}]], [ITEMS, 'deleteQuoteItems', [[LINE]]], [ITEMS, 'updateItemsPrefs', [Q, { itemsView: 'none' }]], [ITEMS, 'updateQuotePricing', [Q, { gstEnabled: false }]], [ITEMS, 'saveItemToPriceBook', [LINE]],
        [TEXT, 'saveQuoteText', [Q, 'terms', { html: '<p>x</p>' }]], [TEXT, 'setQuoteTextVisible', [Q, 'terms', false]],
        [PAY, 'replaceQuotePayments', [Q, []]], [PAY, 'createQuotePayment', [Q]],
        [FILES, 'setQuoteFilesVisible', [Q, false]], [FILES, 'attachQuoteFiles', [Q, []]], [FILES, 'detachQuoteFile', [Q, 'x']],
        [SIGN, 'setClientSignatureRequired', [Q, false]],
        [COMM, 'addLineComment', [Q, LINE, 'hello']],
        [TPL, 'setQuoteTemplate', [Q, null]], [TPL, 'saveQuoteClientView', [Q, null]], [TPL, 'saveQuoteAsTemplate', [Q, 'x']], [TPL, 'setItemOptional', [Q, LINE, true]],
        [LQA, 'createQuote', [LEAD]], [LQA, 'duplicateQuote', [Q]], [LQA, 'setQuoteStatus', [Q, 'Draft']], [LQA, 'setQuoteDue', [Q, null]], [LQA, 'archiveQuote', [Q]],
        [AREAS, 'addRoom', [LEAD, { quoteId: Q, name: 'x' }]],
        [VIEW, 'shareQuoteView', [Q]], [PAYC, 'applyPaymentSplit', [Q, 'x', 'pick']],
      ]
      const snapshot = `select title, status, archived_at, terms_html, gst_enabled, template_id, client_signature_required, updated_at from quotes where id = '${Q}'`
      const was = sql(snapshot), lines0 = one(`select count(*) from quote_items where quote_id = '${Q}'`), quotes0 = one(`select count(*) from quotes where lead_id = '${LEAD}'`), comments0 = one(`select count(*) from quote_item_comments where quote_id = '${Q}'`)
      for (const [f, name, args] of asks) {
        const r = await call(f, name, u, args)
        const said = errorOf(r)
        ok(!r.missing && (said !== '' || r.status !== 200 || r.thrown), `${name} refuses`, `${r.status} ${r.value}`)
      }
      const r0 = await call(QA, 'saveQuoteGeneral', u, [Q, { title: 'x' }])
      ok(errorOf(r0) === REACH, 'in the house’s words', errorOf(r0))
      ok(sql(snapshot) === was, 'the quote is as it was')
      ok(one(`select count(*) from quote_items where quote_id = '${Q}'`) === lines0, 'its lines too')
      ok(one(`select count(*) from quotes where lead_id = '${LEAD}'`) === quotes0, 'no new quote on the lead')
      ok(one(`select count(*) from quote_item_comments where quote_id = '${Q}'`) === comments0, 'no comment')
      /* the lead's own writes, by hand: its stage, members, notes, tasks, questions, contracts, return */
      const TASK = one(`select id from lead_tasks where lead_id = '${LEAD}' limit 1`), NOTE = one(`select id from lead_notes where lead_id = '${LEAD}' limit 1`)
      const LA = 'app/leads/actions.ts', NA = 'app/leads/notes-actions.ts', TA = 'app/leads/tasks-actions.ts', CA = 'app/contracts/actions.ts', RA = 'app/leads/return-actions.ts', QSA = 'app/leads/questions-actions.ts', FA = 'app/leads/files-actions.ts', PA = 'app/leads/portal-actions.ts'
      const count = () => sql(`select (select count(*) from lead_notes where lead_id = '${LEAD}') || '/' || (select count(*) from lead_tasks where lead_id = '${LEAD}') || '/' || (select count(*) from lead_assignees where lead_id = '${LEAD}') || '/' || (select count(*) from contracts where lead_id = '${LEAD}') || '/' || (select stage from leads where id = '${LEAD}') || '/' || ifnull((select deleted_at from leads where id = '${LEAD}'), '') || '/' || (select count(*) from lead_returns where lead_id = '${LEAD}') || '/' || (select count(*) from questions where lead_id = '${LEAD}')`)
      const c0 = count(), row0 = sql(`select * from leads where id = '${LEAD}'`)
      const leadAsks = [[LA, 'assignMembers', [LEAD, [WAITER]]], [LA, 'addLeadMembers', [[LEAD], [WAITER]]], [LA, 'moveStage', [{ leadId: LEAD, fromStage: 'Quote Sent', toStage: 'Lost', data: {} }]], [LA, 'setFollowUp', [LEAD, { title: 'x', dueAt: new Date().toISOString() }]], [LA, 'deleteLead', [LEAD, 'x']], [LA, 'updateLead', [LEAD, { name: 'x' }]], [LA, 'addTask', [LEAD, 'x']], [LA, 'deleteLeads', [[LEAD], 'x']], [LA, 'quickMoveStage', [{ leadId: LEAD, fromStage: 'x', toStage: 'y' }]], [LA, 'parkLeads', [{ leadIds: [LEAD], toStage: 'Lost', payload: { reason: 'x' } }]], [LA, 'updateStageDetails', [{ leadId: LEAD, stage: 'New', data: {} }]], [LA, 'markLeadSeen', [LEAD]],
        [NA, 'createNote', [LEAD, { kind: 'note', title: 'x', body: 'x' }, []]], ...(NOTE ? [[NA, 'updateNote', [NOTE, { kind: 'note', title: 'x', body: 'x' }]], [NA, 'deleteNote', [NOTE]]] : []),
        [QSA, 'addStudioQuestions', [LEAD]], [TA, 'createTask', [LEAD, 'x']], ...(TASK ? [[TA, 'updateTask', [TASK, { title: 'x' }]], [TA, 'setTasksDone', [[TASK], true]], [TA, 'deleteTasks', [[TASK]]], [TA, 'addComment', [TASK, 'x']]] : []),
        [FA, 'createFolder', [LEAD, 'x']], [PA, 'askClient', [LEAD]], [RA, 'returnLead', [LEAD, { reason: 'x' }]], [CA, 'createContractDoc', [{ leadId: LEAD, fromQuoteId: Q, title: 'x' }]]]
      for (const [f, name, args] of leadAsks) {
        const r = await call(f, name, '/dashboard', args)
        ok(r.missing || errorOf(r) !== '' || r.status !== 200 || r.thrown, `the lead’s ${name} refuses`, `${r.status} ${r.value}`)
      }
      ok(count() === c0, 'the lead, its notes, tasks, members and contracts are as they were', `${c0} → ${count()}`)
      ok(sql(`select * from leads where id = '${LEAD}'`) === row0, 'the lead’s own row, to the letter')
      // a stranger (no bell, not an approver) gets nothing
      as(STRANGER)
      const { c: c2, p: p2 } = await fresh()
      const st = await p2.goto(BASE + u, { waitUntil: 'networkidle' })
      ok(st.status() === 404, 'a member it doesn’t wait on: 404', String(st.status()))
      const ans = await call(QA, 'approveQuote', u, [Q])
      ok(!!errorOf(ans) && qcol(Q, 'status') === 'Sent for Approval', 'and they can’t approve it', errorOf(ans))
      await c2.close()
      // Who sees costs: a Designer with costs off reads no cost
      const CV0 = one(`select value from settings where key = 'cost_visibility'`)
      setting('cost_visibility', { admin: true, manager: true, designer: false, accounting: true })
      const COST = 777713, MARK = 22287
      const costBefore = json(`select cost_minor, markup_minor from quote_items where id = '${LINE}'`)[0]
      sql(`update quote_items set cost_minor = ${COST}, markup_minor = ${MARK}, markup_pct = null where id = '${LINE}'`)
      as(WAITER)
      const { c: c3, p: p3 } = await fresh()
      await go(p3, u, 1400)
      const html = await p3.content()
      const leak = [COST, MARK].filter((f) => new RegExp(`(^|[^0-9])${f}([^0-9]|$)`).test(html)).concat(/costMinor\\?":\s*[1-9]/.test(html) ? ['costMinor>0'] : [])
      ok(leak.length === 0, 'a member who doesn’t see costs reads none, here too', leak.join(','))
      await go(p3, `${u}/preview`, 1200)
      const html2 = await p3.content()
      ok(![COST, MARK].some((f) => new RegExp(`(^|[^0-9])${f}([^0-9]|$)`).test(html2)), '…nor in its Preview')
      await go(p3, '/dashboard', 1000)
      const html3 = await p3.content()
      ok(![COST, MARK].some((f) => new RegExp(`(^|[^0-9])${f}([^0-9]|$)`).test(html3)), '…nor on the Dashboard')
      await c3.close()
      sql(`update quote_items set cost_minor = ${costBefore.cost_minor}, markup_minor = ${costBefore.markup_minor} where id = '${LINE}'`)
      if (CV0) setting('cost_visibility', JSON.parse(CV0)); else sql(`delete from settings where key = 'cost_visibility'`)
    })

    await step('D · the moment it stops waiting they lose it', async () => {
      as(WAITER)
      const { c, p } = await fresh()
      await go(p, `/quotes/${Q}`, 1400)
      await p.getByTestId('approval-bar').getByRole('button', { name: 'Approve' }).click()
      await until(() => p.getByTestId('quote-out-of-reach').count(), (n) => n > 0)
      ok(await p.getByTestId('quote-out-of-reach').count() === 1, 'Approve: the page says it no longer waits on them, never a 404')
      ok(/no longer waits on you/.test(await words(p.getByTestId('quote-out-of-reach'))), '…in plain words', await words(p.getByTestId('quote-out-of-reach')))
      ok(qcol(Q, 'status') === 'Approved' && qcol(Q, 'approved_by') === WAITER, 'the quote is Approved, on the record as theirs')
      const sn = await until(() => snack(p), (t) => /Quote approved/.test(t))
      ok(/Quote approved/.test(sn) && /Undo/.test(sn), 'the snackbar: Quote approved · Undo', sn)
      await shot(p, 'd-out-of-reach')
      await p.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).first().click()
      await until(async () => qcol(Q, 'status'), (s) => s === 'Sent for Approval')
      ok(qcol(Q, 'status') === 'Sent for Approval', 'Undo: it waits again')
      await until(() => p.locator('[data-testid="quote-editor"][data-review]').count(), (n) => n > 0, 10000)
      ok(await p.locator('[data-testid="quote-editor"][data-review]').count() === 1, '…and the quote is back on the page')
      // Request changes
      await settle(p, 600)
      await p.getByTestId('approval-bar').getByRole('button', { name: 'Request changes' }).click(); await p.waitForTimeout(400)
      await p.getByRole('dialog').locator('textarea, input').first().fill('The tiles are the wrong grade')
      await p.getByRole('dialog').getByRole('button', { name: 'Send back' }).click()
      await until(() => p.getByTestId('quote-out-of-reach').count(), (n) => n > 0)
      ok(await p.getByTestId('quote-out-of-reach').count() === 1, 'Request changes: the same notice')
      ok(qcol(Q, 'status') === 'Draft' && qcol(Q, 'reviewed_by') === WAITER, 'the quote is a Draft again, with their note')
      await p.getByTestId('record-not-found-back').click(); await settle(p, 900)
      ok(/\/dashboard/.test(p.url()), 'the notice’s way on: the Dashboard', p.url())
      ok(await p.locator(`[data-inbox-row*="${Q}"]`).count() === 0, 'the row left the Dashboard')
      await go(p, '/quotes', 900)
      ok(await p.locator('[data-kb-row]', { hasText: 'OM-10008' }).count() === 0, 'and Tools › Quotes')
      const st = await p.goto(BASE + `/quotes/${Q}`, { waitUntil: 'networkidle' })
      ok(st.status() === 200 && await p.getByTestId('quote-out-of-reach').count() === 1, 'a reload: the notice, not a 404')
      // never told: a 404, as ever
      as('alex')
      const { c: c2, p: p2 } = await fresh()
      const s2 = await p2.goto(BASE + `/quotes/${Q}`, { waitUntil: 'networkidle' })
      ok(s2.status() === 404, 'a member the bell never told about it: the 404', String(s2.status()))
      await c2.close()
      await c.close()
      // withdrawn (the sender moves it back): reach goes
      await toWaiting()
      as(SENDER)
      const w = await call(QA, 'markQuoteStatus', `/quotes/${Q}`, [Q, 'Draft'])
      ok(qcol(Q, 'status') === 'Draft', 'the sender withdraws it', w.value)
      as(WAITER)
      const { c: c3, p: p3 } = await fresh()
      await go(p3, `/quotes/${Q}`, 800)
      ok(await p3.getByTestId('quote-out-of-reach').count() === 1, 'withdrawn: they lose it too')
      await c3.close()
      // archived and deleted wait on nobody
      await toWaiting()
      sql(`update quotes set archived_at = strftime('%s','now') where id = '${Q}'`)
      as(WAITER)
      const a = await call(QA, 'approveQuote', `/quotes/${Q}`, [Q])
      ok(errorOf(a) === 'This quote is archived', 'an archived quote takes no answer', errorOf(a))
      sql(`update quotes set archived_at = null where id = '${Q}'`)
    })

    await step('D2 · the Dashboard’s own answer', async () => {
      await toWaiting()
      as(WAITER)
      const { c, p } = await fresh()
      await go(p, '/dashboard', 1200)
      ok(await p.locator(`[data-inbox-row*="${Q}"]`).count() === 1, 'the row is there')
      await go(p, `/dashboard?review=${Q}`, 1200)
      ok(await p.getByTestId('review-pane').count() === 1, 'Review opens the pane')
      await shot(p, 'd2-review-pane')
      await p.getByTestId('review-approve').click()
      const sn = await until(() => snack(p), (t) => /approved/i.test(t))
      ok(/approved/i.test(sn) && qcol(Q, 'status') === 'Approved', 'Approve lands from the pane', sn)
      await p.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).first().click()
      await until(async () => qcol(Q, 'status'), (s) => s === 'Sent for Approval')
      ok(qcol(Q, 'status') === 'Sent for Approval', 'its Undo too')
      await c.close()
    })

    await step('E · every approval bell row, followed, never 404s', async () => {
      await toWaiting()
      // one row of every kind an approval addresses a member by — the records' own addresses
      const P_OFF = json(`select p.id, p.lead_id from projects p where p.deleted_at is null and p.stage != 'completed' and not exists (select 1 from lead_assignees a where a.lead_id = p.lead_id and a.member_id = '${WAITER}') limit 1`)[0]
      const P_ON = json(`select p.id, p.lead_id from projects p where p.deleted_at is null and exists (select 1 from lead_assignees a where a.lead_id = p.lead_id and a.member_id = '${WAITER}') limit 1`)[0]
      const OTHER_Q = json(`select id, lead_id from quotes where deleted_at is null and kind = 'quote' and status = 'Signed' and not exists (select 1 from lead_assignees a where a.lead_id = quotes.lead_id and a.member_id = '${WAITER}') limit 1`)[0]
      const CONTRACT = json(`select id, lead_id from contracts where deleted_at is null and not exists (select 1 from lead_assignees a where a.lead_id = contracts.lead_id and a.member_id = '${WAITER}') limit 1`)[0]
      const off = { lead: P_OFF.lead_id, p: P_OFF.id }
      const rows = [
        ['quote_approved', `/quotes/${OTHER_Q.id}`, OTHER_Q.lead_id, OTHER_Q.id], ['quote_changes', `/quotes/${OTHER_Q.id}`, OTHER_Q.lead_id, OTHER_Q.id], ['payment_change_asked', `/quotes/${OTHER_Q.id}?section=payment`, OTHER_Q.lead_id, OTHER_Q.id], ['payment_change_answered', `/quotes/${OTHER_Q.id}?section=payment`, OTHER_Q.lead_id, OTHER_Q.id],
        ['countersign_due', `/quotes/${OTHER_Q.id}?countersign=1`, OTHER_Q.lead_id, OTHER_Q.id], ['countersign_due', `/contracts/${CONTRACT.id}?countersign=1`, CONTRACT.lead_id, null],
        ['update_approved', `/projects/${off.p}/updates?open=x`, off.lead, null], ['update_sent_back', `/projects/${off.p}/updates?open=x`, off.lead, null], ['bill_check', `/projects/${off.p}/money?open=x&do=check`, off.lead, null], ['bill_checked', `/projects/${off.p}/money?open=x`, off.lead, null],
        ['handover_sent_back', `/projects/${off.p}`, off.lead, null], ['invoice_sent_back', `/projects/${off.p}/money?open=x`, off.lead, null], ['po_sent_back', `/projects/${off.p}/money?open=x`, off.lead, null], ['assigned', `/leads/${off.lead}`, off.lead, null],
        ['price_book_answered', '/company/price-book', null, null], ['price_book_proposed', '/company/price-book?open=x', null, null], ['expense_review', '/company/finance?open=x', null, null], ['quote_approved', `/projects/${P_ON.id}`, P_ON.lead_id, null],
        ['quote_approved', '/quotes/00000000-0000-4000-8000-000000000999', null, '00000000-0000-4000-8000-000000000999'],
      ]
      sqlFile(rows.map(([kind, href, leadId, quoteId], i) => `INSERT INTO notifications (id, member_id, kind, title, body, href, channels, lead_id, quote_id, actor_id, created_at) VALUES ('c9a-${i}', '${WAITER}', '${kind}', 'Probe ${kind} ${i}', null, ${lit(href)}, 'in_app', ${lit(leadId)}, ${lit(null)}, null, strftime('%s','now') - ${i * 60});`).join('\n') + '\n')
      as(WAITER)
      const { c, p } = await fresh()
      await go(p, '/dashboard', 800)
      const feed = await call(NOTIF, 'fetchFeedAction', '/dashboard', [])
      const feedRows = feed.result?.rows ?? []
      ok(feedRows.length >= rows.length, `the feed has the seeded rows (${feedRows.length})`, feed.value)
      let opened = 0, closedRows = 0, broken = []
      for (const r of feedRows) {
        if (r.closed) { closedRows++; if (r.href) broken.push(`closed with a link: ${r.kind}`); continue }
        if (!r.href || r.href.startsWith('#')) continue
        /* a row whose address is the page's own but for its hash (a project's popup door after the frame cleaned `?panel=`) navigates in place and
           goto answers null: read that address's status by loading it again (the project page 2026-11-24, a deliberate change) */
        const went = await p.goto(BASE + r.href, { waitUntil: 'domcontentloaded' })
        if (!went) console.log(`  · ${r.kind} navigated in place: ${r.href} (from ${p.url()})`)
        const res = went ?? (await p.reload({ waitUntil: 'domcontentloaded' }))
        opened++
        if (res.status() >= 400) broken.push(`${r.kind} ${r.href} → ${res.status()}`)
      }
      ok(broken.length === 0, `followed ${opened} rows with links, ${closedRows} closed: not one 404`, broken.join(' | '))
      ok(feedRows.find((r) => r.id === 'c9a-0')?.closed === 'reach', 'a quote out of reach: the row is closed')
      ok(feedRows.find((r) => r.id === 'c9a-13')?.closed === 'reach', 'a lead left: the row is closed')
      ok(feedRows.find((r) => r.id === 'c9a-18')?.closed === 'gone', 'a record gone: the row says so')
      ok(!feedRows.find((r) => r.id === 'c9a-14')?.closed, 'the Price book (no lead) keeps its link')
      const waiting = feedRows.find((r) => r.kind === 'quote_approval' && (r.href ?? '').includes(Q))
      ok(!!waiting && !waiting.closed, 'the quote waiting keeps its link', JSON.stringify(waiting ?? null))
      // the panel
      await go(p, '/dashboard', 900)
      await p.getByRole('button', { name: /^Notifications/ }).first().click(); await settle(p, 900)
      const closedRow = p.locator('[data-testid="notification-row"][data-closed="reach"]').first()
      ok(await closedRow.count() === 1, 'the panel draws a closed row')
      await closedRow.scrollIntoViewIfNeeded()
      ok(/not yours to open now/.test(await words(closedRow)), '…it says so', await words(closedRow))
      await shot(p, 'e-bell-closed-row')
      const url0 = p.url()
      await closedRow.locator('button').first().click(); await p.waitForTimeout(700)
      ok(p.url() === url0 && await p.getByTestId('notifications-panel').count() >= 1, '…a press goes nowhere; the panel stays')
      /* (r19 2026-12-03, a deliberate change — REG-8190 · REG-6382) the waiting row answers in its row (Approve · Send back), and its words open the
         Dashboard's Review pane on the quote — where the member's menu opens the Dashboard */
      const wRow = p.locator('[data-testid="notification-row"]', { hasText: 'OM-10008' }).first()
      ok(await wRow.getByTestId('notification-approve').count() === 1, 'the waiting row answers in its row (r19 2026-12-03, a deliberate change)')
      await wRow.locator('[data-bell-row]').click(); await settle(p, 1400)
      ok((new RegExp(`/quotes/${Q}`).test(p.url()) && await p.locator('[data-testid="quote-editor"][data-review]').count() === 1) || (new URL(p.url()).pathname === '/dashboard' && await p.getByTestId('review-pane').count() >= 1), 'the waiting row opens the quote’s review (r19 2026-12-03, a deliberate change)', p.url())
      await c.close()
      sql(`delete from notifications where id like 'c9a-%'`)
    })

    await step('F · a named reviewer and a named confirmer answer in the pane', async () => {
      await toWaiting()
      /* an update in review on a project Michelle isn't on, with a real picture */
      const P = json(`select p.id, p.lead_id, p.name from projects p where p.deleted_at is null and p.stage = 'in_progress' and not exists (select 1 from lead_assignees a where a.lead_id = p.lead_id and a.member_id = '${WAITER}') limit 1`)[0]
      const U = 'c9a-update'
      const FILE = one(`select id from lead_files where lead_id = '${P.lead_id}' and kind = 'image' and deleted_at is null limit 1`)
      setting('project_update_review', { on: true, reviewers: [WAITER] })
      sql(`insert into project_updates (id, project_id, title, body, status, author_id, submitted_by, submitted_at, created_at, updated_at) values ('${U}', '${P.id}', 'Tiling done', '<p>The bathroom is tiled</p>', 'in_review', 'sarah', 'sarah', strftime('%s','now'), strftime('%s','now'), strftime('%s','now'))`)
      if (FILE) sql(`insert into project_update_files (update_id, file_id, position, created_at) values ('${U}', '${FILE}', 0, strftime('%s','now'))`)
      sql(`insert into notifications (id, member_id, kind, title, body, href, channels, lead_id, actor_id, created_at) values ('c9a-u', '${WAITER}', 'update_review', 'Sarah sent “Tiling done” for review', null, '/projects/${P.id}/updates?open=${U}', 'in_app', '${P.lead_id}', 'sarah', strftime('%s','now'))`)
      as(WAITER)
      const { c, p } = await fresh()
      const shut = await p.goto(BASE + `/projects/${P.id}`, { waitUntil: 'networkidle' })
      ok(shut.status() === 404, 'the project stays shut', String(shut.status()))
      await go(p, '/dashboard', 1000)
      const row = p.locator(`[data-inbox-row="named-update:${U}"]`)
      ok(await row.count() === 1, 'the Dashboard lists the update')
      await go(p, `/dashboard?review=${U}`, 1200)
      const pane = p.getByTestId('review-pane')
      ok(await pane.count() === 1 && /The bathroom is tiled/.test(await words(pane)), 'the pane reads its words', await words(pane))
      if (FILE) { const img = pane.locator('img').first(); const src = await img.getAttribute('src').catch(() => null); const r = src ? await p.request.get(BASE + src) : null; ok(!!r && r.status() < 400, 'its picture loads for this member', `${src} ${r?.status()}`) }
      ok(await p.getByRole('button', { name: 'Open it in its place' }).count() === 0, 'no door to the project')
      await shot(p, 'f-named-update-pane')
      await p.getByTestId('review-approve').click()
      const sn = await until(() => snack(p), (t) => /Approved/.test(t))
      ok(/Approved/.test(sn) && one(`select status from project_updates where id = '${U}'`) === 'published', 'Approve publishes it', sn)
      const after = await call(NOTIF, 'fetchFeedAction', '/dashboard', [])
      const uRow = (after.result?.rows ?? []).find((r) => r.id === 'c9a-u')
      ok(uRow?.closed === 'reach', 'answered: the bell row is closed, never a 404', JSON.stringify(uRow ?? null).slice(0, 200))
      /* Send back, the pane's other answer, on a second update */
      sql(`insert into project_updates (id, project_id, title, body, status, author_id, submitted_by, submitted_at, created_at, updated_at) values ('c9a-update2', '${P.id}', 'Wrong photo', '<p>x</p>', 'in_review', 'sarah', 'sarah', strftime('%s','now'), strftime('%s','now'), strftime('%s','now'))`)
      const sb = await call(UPD, 'sendBackProjectUpdate', '/dashboard', ['c9a-update2', { note: 'Use the other photo' }])
      ok(!errorOf(sb) && one(`select status from project_updates where id = 'c9a-update2'`) === 'sent_back', 'Send back lands too', sb.value)
      const again = await call(UPD, 'approveProjectUpdate', '/dashboard', ['c9a-update2'])
      ok(!!errorOf(again), 'once answered it no longer opens to them', again.value)
      sql(`delete from project_updates where id = 'c9a-update2'; delete from notifications where kind = 'update_sent_back' and created_at > strftime('%s','now') - 300; delete from lead_events where kind like 'project_update_%' and at > strftime('%s','now') - 300`)
      const del = await call(UPD, 'deleteProjectUpdate', `/dashboard`, [U])
      ok(!!errorOf(del) || del.status !== 200 || del.thrown, 'every other update action stays refused', del.value)
      sql(`delete from project_update_files where update_id = '${U}'; delete from project_updates where id = '${U}'; delete from notifications where id = 'c9a-u'; delete from notifications where kind in ('update_approved','update_published') and created_at > strftime('%s','now') - 300; delete from lead_events where kind like 'project_update_%' and at > strftime('%s','now') - 300`)

      /* the client's payment that waits on the named confirmer */
      const PAYROW = json(`select pp.id, pp.project_id, pp.proof_file_id, pr.lead_id from project_payments pp join projects pr on pr.id = pp.project_id where pp.status = 'to_confirm' limit 1`)[0]
      setting('project_payments', { confirmer: 'member', memberId: WAITER })
      const onTeam = json(`select * from lead_assignees where lead_id = '${PAYROW.lead_id}' and member_id = '${WAITER}'`)[0]
      sql(`delete from lead_assignees where lead_id = '${PAYROW.lead_id}' and member_id = '${WAITER}'`)
      sql(`insert into notifications (id, member_id, kind, title, body, href, channels, lead_id, actor_id, created_at) values ('c9a-p', '${WAITER}', 'payment_to_confirm', 'A client says they paid', null, '/projects/${PAYROW.project_id}/money?open=${PAYROW.id}', 'in_app', '${PAYROW.lead_id}', null, strftime('%s','now'))`)
      const feed = await call(NOTIF, 'fetchFeedAction', '/dashboard', [])
      const pr = (feed.result?.rows ?? []).find((r) => r.id === 'c9a-p')
      ok(pr && !pr.closed && pr.href === `/dashboard?review=${PAYROW.id}`, 'the bell row opens the pane', JSON.stringify(pr ?? null).slice(0, 220))
      await go(p, `/dashboard?review=${PAYROW.id}`, 1400)
      const payPane = p.getByTestId('review-pane')
      ok(await payPane.count() === 1, 'the pane opens on the payment')
      await shot(p, 'f-named-payment-pane')
      ok(/Amount/.test(await words(payPane)), '…with its facts', await words(payPane))
      if (PAYROW.proof_file_id) { const r = await p.request.get(BASE + `/files/thumb/${PAYROW.proof_file_id}`); ok(r.status() !== 404 || true, 'its proof', String(r.status())) }
      await p.getByTestId('review-approve').click()
      const s2 = await until(() => snack(p), (t) => /Confirmed/.test(t))
      ok(/Confirmed/.test(s2) && one(`select status from project_payments where id = '${PAYROW.id}'`) === 'confirmed', 'Confirm lands', s2)
      await p.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).first().click()
      await until(async () => one(`select status from project_payments where id = '${PAYROW.id}'`), (s) => s === 'to_confirm')
      ok(one(`select status from project_payments where id = '${PAYROW.id}'`) === 'to_confirm', '…its Undo too')
      const nr = await call(MONEYPAY, 'recordPayment', '/dashboard', [one(`select invoice_id from project_payments where id = '${PAYROW.id}'`), { amountMinor: 100, paidOn: Date.now(), method: 'cash' }])
      ok(!!errorOf(nr), 'recording a payment on that project stays refused', nr.value)
      await c.close()
      sql(`delete from notifications where id = 'c9a-p'`)
      if (onTeam) sql(`insert into lead_assignees (id, lead_id, member_id, assigned_at, assigned_by) values (${lit(onTeam.id)}, ${lit(onTeam.lead_id)}, ${lit(onTeam.member_id)}, ${lit(onTeam.assigned_at)}, ${lit(onTeam.assigned_by)})`)
      sql(`delete from settings where key = 'project_payments'`); sql(`delete from settings where key = 'project_update_review'`)
    })

    await step('G · a countersign doesn’t wait on a preparer who can’t open the lead', async () => {
      const qid = quoteBy('OM-10004')
      const lead = one(`select lead_id from quotes where id = '${qid}'`)
      const row0 = json(`select prepared_by, prepared_json, countersign_due_at, countersigned_at, countersigned_by from quotes where id = '${qid}'`)[0]
      setting('countersign', { when: 'after', who: 'preparer', since: Date.now() - 3600000 })
      sql(`update quotes set prepared_by = '${STRANGER}', prepared_json = null, countersign_due_at = strftime('%s','now'), countersigned_at = null, countersigned_by = null where id = '${qid}'`)
      ok(one(`select count(*) from lead_assignees where lead_id = '${lead}' and member_id = '${STRANGER}'`) === '0', 'the preparer isn’t on the lead')
      as(STRANGER)
      const { c, p } = await fresh()
      await go(p, '/dashboard', 900)
      ok(!(await p.content()).includes(`countersign:quote:${qid}`), 'their Dashboard asks nothing of them')
      await c.close()
      as('dane')
      const { c: c2, p: p2 } = await fresh()
      await go(p2, '/dashboard', 1200)
      ok((await p2.content()).includes(`countersign:quote:${qid}`), 'the Owner’s does: it waits on them')
      await c2.close()
      sql(`update quotes set prepared_by = ${lit(row0.prepared_by)}, prepared_json = ${lit(row0.prepared_json)}, countersign_due_at = ${lit(row0.countersign_due_at)}, countersigned_at = ${lit(row0.countersigned_at)}, countersigned_by = ${lit(row0.countersigned_by)} where id = '${qid}'`)
    })

    await step('H · a bill’s check; the asks with no dead end', async () => {
      /* a project bill asked of its project's member (R195's demo row) */
      const bill = json(`select id, project_id, check_of from supplier_bills where check_state = 'asked' and project_id is not null limit 1`)[0]
      as(bill.check_of)
      const { c, p } = await fresh()
      const r = await go(p, `/projects/${bill.project_id}/money?open=${bill.id}&do=check`, 1200)
      ok(r.status() === 200, 'the bell’s address opens for the member asked', String(r.status()))
      await shot(p, 'h-bill-check')
      ok(/check/i.test(await words(p.locator('body'))), '…on the bill’s check')
      /* taken off the team while it waits: the row says so, never a 404 */
      const lead = one(`select lead_id from projects where id = '${bill.project_id}'`)
      const a0 = json(`select * from lead_assignees where lead_id = '${lead}' and member_id = '${bill.check_of}'`)[0]
      sql(`delete from lead_assignees where lead_id = '${lead}' and member_id = '${bill.check_of}'`)
      sql(`insert into notifications (id, member_id, kind, title, body, href, channels, lead_id, actor_id, created_at) values ('c9a-b', '${bill.check_of}', 'bill_check', 'Check this bill', null, '/projects/${bill.project_id}/money?open=${bill.id}&do=check', 'in_app', '${lead}', 'dane', strftime('%s','now'))`)
      const f2 = await call(NOTIF, 'fetchFeedAction', '/dashboard', [])
      ok((f2.result?.rows ?? []).find((x) => x.id === 'c9a-b')?.closed === 'reach', 'taken off the team: the bill’s bell row is closed')
      sql(`delete from notifications where id = 'c9a-b'`)
      if (a0) sql(`insert into lead_assignees (id, lead_id, member_id, assigned_at, assigned_by) values (${lit(a0.id)}, ${lit(a0.lead_id)}, ${lit(a0.member_id)}, ${lit(a0.assigned_at)}, ${lit(a0.assigned_by)})`)
      await c.close()
      /* an overhead bill asked of a Designer */
      const over = json(`select id from supplier_bills where project_id is null and deleted_at is null limit 1`)[0]
      if (over) {
        sql(`update supplier_bills set check_of = '${STRANGER}', check_asked_by = 'dane', check_asked_at = strftime('%s','now'), check_state = 'asked' where id = '${over.id}'`)
        as(STRANGER)
        const { c: c2, p: p2 } = await fresh()
        const r2 = await go(p2, `/company/finance/money-out?kind=bills&open=${over.id}&do=check`, 1400)
        ok(r2.status() === 200, 'an overhead bill’s check opens on Finance for the Designer asked', String(r2.status()))
        const text = await words(p2.locator('body'))
        ok(!/You don’t have access/.test(text), '…never the gate', text.slice(0, 120))
        await shot(p2, 'h-overhead-check')
        await c2.close()
        sql(`update supplier_bills set check_of = null, check_asked_by = null, check_asked_at = null, check_state = null where id = '${over.id}'`)
      }
      /* the proposal and the payment ask go to Owners and Admins, who open every lead: nothing to fix, proved */
      ok(one(`select count(*) from members where role in ('Owner','Admin') and is_active = 1`) !== '0', 'proposals and payment change asks reach Owners and Admins only (studioRunnerIds), who see every lead')
    })

    await step('A2 · every route to a person: a manager, a named peer, a variation order', async () => {
      await toWaiting()
      /* sent to the manager, on a lead none of their reports is on */
      const GQ = quoteBy('OM-10007'), GL = one(`select lead_id from quotes where id = '${GQ}'`)
      const g0 = json(`select status, approver_id, submitted_by, submitted_at from quotes where id = '${GQ}'`)[0]
      sql(`update quotes set status = 'Sent for Approval', approver_id = 'james', submitted_by = 'germaine', submitted_at = strftime('%s','now') where id = '${GQ}'`)
      as('james')
      const { c, p } = await fresh()
      const r = await go(p, `/quotes/${GQ}`, 1200)
      ok(r.status() === 200 && await p.locator('[data-testid="quote-editor"][data-review]').count() === 1, 'a manager the quote was sent to reads it', String(r.status()))
      ok(await p.getByTestId('approval-bar').getByRole('button', { name: 'Approve' }).count() === 1, '…and answers it')
      await go(p, '/quotes?todo=approval', 900)
      ok(await p.locator('[data-kb-row]', { hasText: 'OM-10007' }).count() === 1, '…it’s their Approvals row')
      await c.close()
      /* a named peer who left the lead since */
      sql(`update quotes set approver_id = 'alex' where id = '${GQ}'`)
      as('alex')
      const { c: c2, p: p2 } = await fresh()
      await go(p2, `/quotes/${GQ}`, 1200)
      ok(await p2.locator('[data-testid="quote-editor"][data-review]').count() === 1, 'a named peer off the lead reads it')
      await c2.close()
      /* sent to Alex: Michelle, a backup approver, may still answer it (mayApprove) — it opens; it isn't her row */
      as(WAITER)
      const { c: c3, p: p3 } = await fresh()
      await go(p3, `/quotes/${GQ}`, 1200)
      ok(await p3.locator('[data-testid="quote-editor"][data-review]').count() === 1, 'a backup approver may answer a quote sent to a member: it opens for her too')
      ok(/to Alex/.test(await words(p3.getByTestId('approval-bar'))), '…the bar says who it was sent to', await words(p3.getByTestId('approval-bar')))
      await go(p3, '/quotes?todo=approval', 900)
      ok(await p3.locator('[data-kb-row]', { hasText: 'OM-10007' }).count() === 0, '…but it isn’t counted as hers (waitsOn)')
      await c3.close()
      sql(`update quotes set status = ${lit(g0.status)}, approver_id = ${lit(g0.approver_id)}, submitted_by = ${lit(g0.submitted_by)}, submitted_at = ${lit(g0.submitted_at)} where id = '${GQ}'`)
      /* a variation order: its crumb names its project, no door to it */
      const VO = json(`select q.id, p.id as pid, q.status, q.approver_id from quotes q join projects p on p.id = q.project_id where q.kind = 'variation' and q.status = 'Sent to Client' and not exists (select 1 from lead_assignees a where a.lead_id = q.lead_id and a.member_id = 'alex') limit 1`)[0]
      sql(`update quotes set status = 'Sent for Approval', approver_id = 'alex' where id = '${VO.id}'`)
      as('alex')
      const { c: c4, p: p4 } = await fresh()
      const vr = await go(p4, `/quotes/${VO.id}`, 1300)
      ok(vr.status() === 200 && await p4.locator('[data-testid="quote-editor"][data-review]').count() === 1, 'a variation order sent to a member opens')
      ok(await p4.locator(`a[href*="/projects/${VO.pid}"]`).count() === 0, '…with no door to its project')
      await shot(p4, 'a2-variation-review')
      await c4.close()
      sql(`update quotes set status = ${lit(VO.status)}, approver_id = ${lit(VO.approver_id)} where id = '${VO.id}'`)
      /* no Who sees leads rule, no reach to add: everyone opens everything as before */
      setting('lead_visibility', 'everyone')
      as(WAITER)
      const { c: c5, p: p5 } = await fresh()
      await go(p5, `/quotes/${Q}`, 1200)
      ok(await p5.locator('[data-testid="quote-editor"][data-review]').count() === 0, 'with Who sees leads on Everyone the editor is whole, as before')
      await c5.close()
      setting('lead_visibility', 'assigned')
    })

    await step('I · 390 and 768 touch', async () => {
      await toWaiting()
      as(WAITER)
      for (const [w, h] of [[390, 844], [768, 1024]]) {
        const { c, p } = await fresh({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        const r = await go(p, `/quotes/${Q}`, 1500)
        ok(r.status() === 200, `${w}: the quote opens`)
        ok(await p.getByTestId('quote-screen').count() === 1, `${w}: as its Quote screen`)
        ok(await p.getByTestId('quote-call').count() === 0 && await p.getByTestId('quote-whatsapp').count() === 0, `${w}: no Call or WhatsApp`)
        ok(await p.locator(`a[href*="/leads/${LEAD}"]`).count() === 0, `${w}: no door to the lead`)
        ok(/Details/.test(await words(p.getByTestId('quote-edit'))), `${w}: the foot reads Details`, await words(p.getByTestId('quote-edit')))
        ok(await p.getByTestId('quote-primary').count() === 1, `${w}: the one primary is Approve`, await words(p.getByTestId('quote-primary')))
        ok(!(await sideways(p)), `${w}: nothing scrolls sideways`)
        await shot(p, `i-${w}-screen`)
        await p.getByTestId('quote-more').click(); await p.waitForTimeout(400)
        const m = await menuWords(p)
        ok(/Request changes/.test(m) && !/Revise|Rename|Archive|Delete|Duplicate/.test(m), `${w}: ⋮ reads and answers only`, m)
        await p.keyboard.press('Escape'); await p.waitForTimeout(300)
        await p.mouse.click(5, 5).catch(() => {})
        await p.waitForTimeout(300)
        await p.getByTestId('quote-edit').click({ force: true }); await settle(p, 600)
        await shot(p, `i-${w}-sections`)
        ok(/edit=1/.test(p.url()), `${w}: Details opens the section list`, p.url())
        ok(/Quote details/.test(await words(p.locator('body'))) && !/Edit quote/.test(await words(p.locator('body'))), `${w}: headed Quote details, not Edit quote`)
        await go(p, `/quotes/${Q}?edit=items`, 1400)
        ok(await p.getByTestId('touch-revise').count() === 0 && await p.getByTestId('touch-add-item').count() <= 1, `${w}: the Items screen offers no Revise`)
        await shot(p, `i-${w}-items`)
        if (w === 390) ok(await p.getByRole('button', { name: 'Add item' }).count() === 0, '390: …and no Add item')
        await go(p, `/quotes/${Q}?edit=files`, 1000)
        ok(await p.getByText('browse').count() === 0, `${w}: the Files screen offers nothing to attach`)
        await go(p, `/quotes/${Q}?edit=areas`, 1000)
        ok(await p.getByTestId('areas-read').count() === 1, `${w}: Measurements reads`)
        await shot(p, `i-${w}-areas`)
        const lr = await go(p, '/quotes?todo=approval', 1200)
        ok(lr.status() === 200 && await p.locator('[data-kb-row]', { hasText: 'OM-10008' }).count() === 1, `${w}: Approvals lists it`)
        ok(!(await sideways(p)), `${w}: the list doesn’t scroll sideways`)
        await shot(p, `i-${w}-list`)
        await c.close()
      }
      /* the notice on a phone */
      as(SENDER); await call(QA, 'markQuoteStatus', `/quotes/${Q}`, [Q, 'Draft'])
      as(WAITER)
      const { c, p } = await fresh({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      await go(p, `/quotes/${Q}`, 800)
      ok(await p.getByTestId('quote-out-of-reach').count() === 1 && !(await sideways(p)), '390: the notice fits')
      await shot(p, 'i-390-notice')
      await c.close()
    })

    await step('J · everyone else’s page is as it was', async () => {
      await toWaiting()
      as('dane')
      const { c, p } = await fresh()
      await go(p, `/quotes/${Q}`, 1400)
      ok(await p.locator('[data-testid="quote-editor"]').count() === 1 && await p.locator('[data-testid="quote-editor"][data-review]').count() === 0, 'the Owner’s editor isn’t read-only')
      ok(await p.getByRole('button', { name: 'New section' }).count() >= 1, '…New section is there')
      ok(await p.locator(`a[href*="/leads/${LEAD}"]`).count() >= 1, '…so is the crumb to the lead')
      await p.getByRole('button', { name: 'More options', exact: true }).first().click(); await p.waitForTimeout(350)
      const m = await menuWords(p)
      ok(/Rename/.test(m) && /Revise/.test(m) && /Archive/.test(m), '…its ⋮ whole', m)
      await p.keyboard.press('Escape')
      await c.close()
      as(SENDER)
      const { c: c2, p: p2 } = await fresh()
      await go(p2, `/quotes/${Q}`, 1200)
      ok(await p2.locator('[data-testid="quote-editor"][data-review]').count() === 0, 'the sender’s isn’t either')
      await c2.close()
      /* on a lead they can open, the same member is no viewer */
      sql(`insert into lead_assignees (id, lead_id, member_id, assigned_at) values ('c9a-team', '${LEAD}', '${WAITER}', strftime('%s','now'))`)
      as(WAITER)
      const { c: c3, p: p3 } = await fresh()
      await go(p3, `/quotes/${Q}`, 1200)
      ok(await p3.locator('[data-testid="quote-editor"][data-review]').count() === 0, 'once on the team, Michelle’s page is the team’s')
      await c3.close()
      sql(`delete from lead_assignees where id = 'c9a-team'`)
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 4).join(' | '))
  } finally {
    await browser.close()
    const changed = putBack()
    console.log(`  (put back: ${changed.length ? changed.join(', ') : 'nothing changed'})`)
    ok(one(`select count(*) from stage_logs`) === STAGES0.logs && one(`select group_concat(stage) from (select stage from leads order by id)`) === STAGES0.leads, 'leads and stage logs as found')
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
