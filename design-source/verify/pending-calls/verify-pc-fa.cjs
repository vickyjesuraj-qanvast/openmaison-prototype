// Cut 3 follow-ups 2026-11-03 · FA — Quotes, money, contracts and a project's tasks: his "As recommended" on five questions, one block each, each its rule:
// (the menu 2026-11-19, a deliberate change) REG-5473: New to-do
//  qe1  a confirmed or signed quote shows no Create ▾ (every row adds lines) — the desk's Items row, a touch tablet's Items screen; a phone never
//       had one (its foot is one Revise); a Draft and a quote With client keep it, its rows live
//  qe5  repair R199 (scripts/repair-r199-one-woodcraft.ts) on a scratch copy: the duplicate "Wood Craft Carpentry" goes, what named it is
//       Woodcraft Carpentry Pte Ltd's, its checks pass, a second run writes nothing; on screen Finance › Vendors lists one Woodcraft and a
//       Woodcraft line's GST on cost reads "9% · vendor" (it read "None · vendor" while the duplicate stood) — the DB put back as found
//  qp4  the client's phone cards (/confirm, the studio's phone Preview, the Quote screen) read a S$0 line as the print does: the template's
//       "A line that costs nothing prints" — Inclusive / FOC the word, Nothing blank, 0.00 S$0.00 — and its "qty × S$0.00" line only at 0.00
//  px1  Send together says the lead's number changed since the documents were made ("These documents still send the code to …") with
//       "Use {new}", read from the first document's recipient — the lead's Contracts tab and Tools › Contracts; the press fills the phone box
//  ld6  a milestone panel's New task: "Follow up" in grey, Enter with nothing typed adds a "Follow up" on the milestone, Esc adds nothing;
//       the server saves a blank name as "Follow up" too
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3951 NODE_PATH=<repo>/node_modules node verify-pc-fa.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'fa')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3951'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const esc = (s) => String(s).replace(/'/g, "''")
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
const helper = (mode, arg = '', db = DB) => execSync(`npx tsx "${path.join(REPO, 'design-source/verify/pending-calls/pc-fa-r199.mts')}" ${mode} ${arg}`, { cwd: REPO, env: { ...process.env, DATABASE_URL: `file:${db}` }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim().split('\n').pop()
const until = async (q, test, ms = 8000) => { const end = Date.now() + ms; let v = one(q); while (!test(v) && Date.now() < end) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}

/* the demo's records, read by what they are */
const quoteOf = (where) => one(`select id from quotes where ${where} and deleted_at is null order by number, created_at limit 1`)
const SIGNED = quoteOf(`kind = 'quote' and status = 'Signed'`)
const CONFIRMED = quoteOf(`status = 'Confirmed'`)
const DRAFT = quoteOf(`kind = 'quote' and status = 'Draft' and grades_json is null`)
const WITH = quoteOf(`kind = 'quote' and status = 'Sent to Client' and confirm_token is not null and grades_json is null`)
const WOOD = 'Woodcraft Carpentry Pte Ltd'
const ITEMS_DEFAULT = '{"details":{"description":true,"images":true,"autonumber":true},"columns":[]}'

;(async () => {
  const browser = await chromium.launch()
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const tablet = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const errors = []
  for (const c of [desk, tablet, phone]) c.on('page', (pg) => pg.on('pageerror', (e) => errors.push(e.message)))
  const p = await desk.newPage(), t = await tablet.newPage(), q = await phone.newPage()
  const undo = []
  const later = (s) => undo.push(s)
  const side = path.join(dir, 'r199-side.json')
  let r199Live = false
  try {
    /* ─────────────── qe1 ─────────────── */
    await step('qe1 · no Create ▾ on a confirmed or signed quote', async () => {
      const createOn = (page) => page.locator('#section-items').getByRole('button', { name: 'Create', exact: true })
      await go(p, `/quotes/${SIGNED}`)
      await p.locator('#section-items').scrollIntoViewIfNeeded()
      ok(await p.getByTestId('lock-line').count() === 1 && await createOn(p).count() === 0, 'a Signed quote’s Items row has no Create ▾ — the lock line says why (desk)')
      ok(await p.locator('#section-items').getByRole('button', { name: /^View by:/ }).count() === 1, 'its finding and viewing tools stay (View by)')
      await shot(p, 'qe1-signed-1440')
      if (CONFIRMED) {
        await go(p, `/quotes/${CONFIRMED}`)
        ok(await createOn(p).count() === 0, 'a Confirmed one has none either (desk)')
      }
      await go(p, `/quotes/${DRAFT}`)
      ok(await createOn(p).count() === 1, 'a Draft keeps Create ▾ (desk)')
      await createOn(p).click(); await p.waitForTimeout(400)
      const menu = p.locator('[data-om-menu]').last()
      const rows = ['New item', 'New section', 'From Price book']
      let live = 0
      for (const r of rows) { const it = menu.getByRole('menuitem', { name: r, exact: true }); if (await it.count() && (await it.getAttribute('aria-disabled')) !== 'true') live++ }
      ok(live === rows.length, `its rows are live (${live} of ${rows.length})`)
      await shot(p, 'qe1-draft-1440')
      await p.keyboard.press('Escape')
      if (WITH) { await go(p, `/quotes/${WITH}`); ok(await createOn(p).count() === 1, 'a quote With client keeps Create ▾ (desk)') }
      /* a touch tablet's Items screen (the compact toolbar's Create) */
      await go(t, `/quotes/${SIGNED}?edit=items`)
      ok(await t.getByRole('button', { name: 'Create', exact: true }).count() === 0, 'a Signed quote’s Items screen on a touch tablet has no Create')
      await shot(t, 'qe1-signed-768')
      await go(t, `/quotes/${DRAFT}?edit=items`)
      ok(await t.getByRole('button', { name: 'Create', exact: true }).count() === 1, 'a Draft’s Items screen on a touch tablet keeps it')
      /* a phone: never a Create on the Items screen — a locked quote's foot is one Revise */
      await go(q, `/quotes/${SIGNED}?edit=items`)
      ok(await q.getByRole('button', { name: 'Create', exact: true }).count() === 0 && await q.getByTestId('touch-revise').count() === 1, 'a phone’s Items screen: no Create, the foot is Revise — new version')
      ok(await sideways(q) <= 0, 'no sideways scroll at 390')
      await shot(q, 'qe1-signed-390')
    })

    /* ─────────────── qe5 ─────────────── */
    await step('qe5 · R199 — one Woodcraft in the vendors', async () => {
      /* the repair itself, on a scratch copy of this DB */
      const copy = path.join(dir, 'r199-copy.db')
      fs.rmSync(copy, { force: true })
      execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" ".backup '${copy}'"`)
      const csql = (s) => execSync(`sqlite3 -cmd ".timeout 30000" "${copy}" "${s.replace(/"/g, '\\"')}"`).toString().trim()
      const dupId = csql(`select id from vendors where name = 'Wood Craft Carpentry'`)
      const woodId = csql(`select id from vendors where name = '${WOOD}' and merged_into is null`)
      if (!dupId) {
        /* a base already repaired (R199 inside the baseline): the duplicate is gone — and R83 no longer seeds it */
        ok(helper('has', '', copy) === '0', 'the base holds no duplicate (R199 is in the baseline)')
      } else {
        const named = csql(`select 'expenses:' || id from expenses where vendor_id = '${dupId}' union all select 'purchase_orders:' || id from purchase_orders where vendor_id = '${dupId}' union all select 'supplier_bills:' || id from supplier_bills where vendor_id = '${dupId}' union all select 'payments_out:' || id from payments_out where vendor_id = '${dupId}' union all select 'project_contractors:' || id from project_contractors where vendor_id = '${dupId}'`).split('\n').filter(Boolean)
        const run = JSON.parse(helper('run', '', copy))
        ok(/removed/.test(run.notes.join(' ')), `R199 removes it (${run.notes[0]})`)
        ok(csql(`select count(*) from vendors where lower(trim(name)) = 'wood craft carpentry'`) === '0', 'no "Wood Craft Carpentry" in the directory')
        const moved = named.filter((x) => { const [tb, id] = x.split(':'); return csql(`select vendor_id from ${tb} where id = '${id}'`) === woodId })
        ok(named.length > 0 && moved.length === named.length, `every record that named it is Woodcraft’s (${moved.length} of ${named.length}: ${named.map((x) => x.split(':')[0]).join(', ')})`)
      }
      const checks = JSON.parse(helper('checks', '', copy))
      ok(checks.length === 4 && checks.every((c) => c.rows === 0), `R199’s closing checks pass (${checks.map((c) => c.rows).join(' · ')})`)
      const before = csql(`select (select count(*) from vendors) || '|' || (select group_concat(id || vendor_id) from (select id, vendor_id from expenses order by id))`)
      const again = JSON.parse(helper('run', '', copy))
      ok(/one Woodcraft already/.test(again.notes.join(' ')) && csql(`select (select count(*) from vendors) || '|' || (select group_concat(id || vendor_id) from (select id, vendor_id from expenses order by id))`) === before, 'a second run writes nothing')
      fs.rmSync(copy, { force: true })
      /* on screen: the live DB as the repaired base will be (R199 run here when the duplicate is still in it — put back in finally) */
      if (helper('has') === '1') { helper('snapshot', `"${side}"`); r199Live = true; helper('run') }
      await go(p, '/company/finance/vendors')
      const dirText = await p.getByTestId('costs-vendors').innerText()
      ok(/Woodcraft Carpentry Pte Ltd/.test(dirText) && !/Wood Craft Carpentry/.test(dirText), 'Finance › Vendors lists one Woodcraft')
      await shot(p, 'qe5-vendors-1440')
      /* a Woodcraft line's GST on cost reads from the one Woodcraft: "9% · vendor" (the duplicate, no GST, made it "None · vendor") */
      const quote = one(`select q.id from quotes q join quote_items i on i.quote_id = q.id where i.vendor = '${WOOD}' and i.cost_gst is null and q.deleted_at is null and q.kind = 'quote' order by q.number limit 1`)
      const [lineId, line] = one(`select id || '|' || name from quote_items where quote_id = '${quote}' and vendor = '${WOOD}' and cost_gst is null and kind = 'item' order by name limit 1`).split('|')
      const cols0 = one(`select coalesce(items_columns, '') from quotes where id = '${quote}'`)
      const base = JSON.parse(cols0 || one(`select items_columns from quotes where items_columns is not null limit 1`) || ITEMS_DEFAULT)
      for (const k of ['vendor', 'costGst']) { const c = base.columns.find((x) => x.key === k); if (c) c.on = true; else base.columns.push({ key: k, on: true }) }
      sql(`update quotes set items_columns = '${esc(JSON.stringify(base))}' where id = '${quote}'`)
      later(`update quotes set items_columns = ${cols0 ? `'${esc(cols0)}'` : 'null'} where id = '${quote}'`)
      await go(p, `/quotes/${quote}`)
      const row = p.locator(`#section-items [data-item-id="${lineId}"]`).first()
      await row.scrollIntoViewIfNeeded().catch(() => {})
      const rowText = await row.innerText().catch(() => '')
      ok(/Woodcraft Carpentry Pte Ltd/.test(rowText) && /9% · vendor/.test(rowText), `“${line}” on ${one(`select number from quotes where id = '${quote}'`)}: Woodcraft, GST on cost “9% · vendor”`, rowText.replace(/\s+/g, ' ').slice(0, 160))
      await row.getByText('9% · vendor').first().scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(300)
      await shot(p, 'qe5-gst-1440')
      await go(q, '/company/finance/vendors')
      const phoneText = await q.locator('body').innerText()
      ok(/Woodcraft Carpentry Pte Ltd/.test(phoneText) && !/Wood Craft Carpentry/.test(phoneText) && await sideways(q) <= 0, 'and on a phone (no sideways scroll)')
      await shot(q, 'qe5-vendors-390')
    })

    /* ─────────────── qp4 ─────────────── */
    await step('qp4 · a S$0 line on the client’s phone cards follows the template', async () => {
      const token = one(`select confirm_token from quotes where id = '${WITH}'`)
      const [tplId, tplVer] = one(`select template_id || '|' || coalesce(template_version, 0) from quotes where id = '${WITH}'`).split('|')
      /* the design the quote prints through: its pinned version while the template has moved on, else the template's own (lib/templates/queries.ts) */
      const latest = Number(one(`select version from quote_templates where id = '${tplId}'`))
      const pinned = Number(tplVer) > 0 && Number(tplVer) < latest
      const T = pinned ? 'quote_template_versions' : 'quote_templates'
      const verRow = pinned ? one(`select id from quote_template_versions where template_id = '${tplId}' and version = ${Number(tplVer)}`) : tplId
      const blockKey = one(`select key from ${T} v, json_each(json_extract(v.design_json, '$.blocks')) where v.id = '${verRow}' and json_extract(value, '$.kind') = 'items' and coalesce(json_extract(value, '$.hidden'), 0) = 0 limit 1`)
      const zeroWas = one(`select json_extract(design_json, '$.blocks[${blockKey}].zeroAmount') from ${T} where id = '${verRow}'`)
      const line = one(`select id || '|' || name || '|' || cost_minor || '|' || markup_minor || '|' || coalesce(markup_pct, '') from quote_items where quote_id = '${WITH}' and kind = 'item' and qty = 1 and parent_id is null and print_as is null and optional = 0 and visibility = 'visible' order by position desc limit 1`).split('|')
      const [lineId, lineName, cost0, markup0, pct0] = line
      ok(!!token && !!verRow && blockKey !== '' && !!lineId, `the quote With client, its template version and a 1 × line (${lineName})`)
      /* the line costs nothing (cost and markup 0), the client's view state and the template's choice — all put back */
      const viewed = one(`select coalesce(client_viewed_at, 'null') || '|' || coalesce(client_last_viewed_at, 'null') || '|' || coalesce(client_view_count, 'null') from quotes where id = '${WITH}'`).split('|')
      later(`update quotes set client_viewed_at = ${viewed[0]}, client_last_viewed_at = ${viewed[1]}, client_view_count = ${viewed[2]} where id = '${WITH}'`)
      sql(`update quote_items set cost_minor = 0, markup_minor = 0, markup_pct = null where id = '${lineId}'`)
      later(`update quote_items set cost_minor = ${cost0}, markup_minor = ${markup0}, markup_pct = ${pct0 === '' ? 'null' : pct0} where id = '${lineId}'`)
      later(`update ${T} set design_json = json_set(design_json, '$.blocks[${blockKey}].zeroAmount', ${zeroWas ? `'${esc(zeroWas)}'` : 'null'}) where id = '${verRow}'`)
      const setZero = (z) => sql(`update ${T} set design_json = json_set(design_json, '$.blocks[${blockKey}].zeroAmount', '${z}') where id = '${verRow}'`)
      /* (the sales demo 2026-11-30 Q9, a deliberate change) the cards' "qty × price" line follows the template's columns, and the demo's templates print neither Qty nor Rate: the probe puts both columns on for the run and puts them back */
      for (const k of ['qty', 'unitPrice']) {
        const at = one(`select j.key from ${T} v, json_each(v.design_json, '$.blocks[${blockKey}].columns') j where v.id = '${verRow}' and json_extract(j.value, '$.key') = '${k}'`)
        if (at === '') continue
        const was = one(`select coalesce(json_extract(design_json, '$.blocks[${blockKey}].columns[${at}].on'), 0) from ${T} where id = '${verRow}'`)
        sql(`update ${T} set design_json = json_set(design_json, '$.blocks[${blockKey}].columns[${at}].on', json('true')) where id = '${verRow}'`)
        later(`update ${T} set design_json = json_set(design_json, '$.blocks[${blockKey}].columns[${at}].on', json('${Number(was) ? 'true' : 'false'}')) where id = '${verRow}'`)
      }
      const cardOf = async (page) => { const c = page.getByTestId('reading-card').filter({ hasText: lineName }).first(); await c.scrollIntoViewIfNeeded().catch(() => {}); return (await c.innerText().catch(() => '')).replace(/\s+/g, ' ') }
      const EXPECT = { Inclusive: (s) => /Inclusive/.test(s) && !/S\$0\.00/.test(s) && !/×/.test(s), FOC: (s) => /FOC/.test(s) && !/S\$0\.00/.test(s) && !/×/.test(s),
        blank: (s) => !/S\$/.test(s) && !/×/.test(s) && !/FOC|Inclusive/.test(s), '0.00': (s) => /×\s*S\$0\.00/.test(s) && /S\$0\.00$/.test(s.trim()) }
      for (const z of ['Inclusive', 'FOC', 'blank', '0.00']) {
        setZero(z)
        await go(q, `/confirm/${token}`)
        const text = await cardOf(q)
        ok(EXPECT[z](text), `/confirm on a phone, “A line that costs nothing prints” = ${z === 'blank' ? 'Nothing' : z}: “${text.slice(0, 90)}”`)
        if (z === 'FOC') await shot(q, 'qp4-confirm-foc-390', { fullPage: false })
        if (z === '0.00') await shot(q, 'qp4-confirm-000-390', { fullPage: false })
      }
      setZero('FOC')
      /* the studio's phone Preview and the Quote screen read the same cards */
      await go(q, `/quotes/${WITH}/preview`)
      ok(EXPECT.FOC(await cardOf(q)), 'the studio’s phone Preview reads it the same (FOC)')
      await go(q, `/quotes/${WITH}`)
      /* the document's sections fold — open each shut one until the line's card shows */
      const heads = q.getByTestId('document-section')
      for (let i = 0; i < await heads.count() && !(await q.getByTestId('reading-card').filter({ hasText: lineName }).count()); i++) {
        if ((await heads.nth(i).getAttribute('aria-expanded')) !== 'true') { await heads.nth(i).scrollIntoViewIfNeeded(); await heads.nth(i).click(); await q.waitForTimeout(250) }
      }
      const screenCard = (await q.getByTestId('reading-card').filter({ hasText: lineName }).first().innerText().catch(() => '')).replace(/\s+/g, ' ')
      ok(EXPECT.FOC(screenCard), `the studio’s Quote screen reads it the same: “${screenCard.slice(0, 80)}”`)
      await q.getByTestId('reading-card').filter({ hasText: lineName }).first().scrollIntoViewIfNeeded().catch(() => {})
      await shot(q, 'qp4-quote-screen-390', { fullPage: false })
      /* a line with a price keeps its figures line */
      await go(q, `/confirm/${token}`)
      const priced = (await q.getByTestId('reading-card').filter({ hasNotText: lineName }).filter({ hasText: '×' }).count())
      ok(priced > 0, `a priced line keeps its “qty × price” line (${priced} cards)`)
      ok(await sideways(q) <= 0, 'no sideways scroll at 390')
      /* the desk's paper is as c34 built it */
      await go(p, `/quotes/${WITH}/preview`)
      await shot(p, 'qp4-preview-1440', { fullPage: false })
    })

    /* ─────────────── px1 ─────────────── */
    await step('px1 · Send together says the lead’s number changed', async () => {
      const pure = JSON.parse(helper('pure'))
      ok(pure.documents === 'Olivia’s number on the lead is now 9123 4567. These documents still send the code to 8123 9876.' && pure.contract === 'Olivia’s number on the lead is now 9123 4567. This contract still sends the code to 8123 9876.' && pure.use === 'Use 9123 4567' && pure.same === null,
        'the line’s words: “These documents still send…” for a set, the contract’s own unchanged; the same number says nothing')
      const doc = one(`select id from contracts where deleted_at is null and status <> 'Signed' and archived_at is null order by created_at limit 1`)
      const leadId = one(`select lead_id from contracts where id = '${doc}'`)
      const leadPhone = one(`select phone from leads where id = '${leadId}'`).replace(/\D/g, '').slice(-8)
      const first = one(`select name from leads where id = '${leadId}'`).split(/\s+/)[0]
      const old = leadPhone === '81239876' ? '82345678' : '81239876'
      /* a second document for the lead (a copy of the first, its own token), so Send together can go — and every unsigned one on the old number */
      const copyId = 'probe-fa-bundle-doc'
      const cols = sql(`select name from pragma_table_info('contracts')`).split('\n').filter(Boolean)
      const pick = cols.map((c) => (c === 'id' ? `'${copyId}'` : c === 'sign_token' ? `'probe-fa-tok-${Date.now()}'` : c === 'title' ? `'Probe house rules'` : c === 'from_quote_id' ? 'null' : `"${c}"`)).join(', ')
      sql(`insert into contracts (${cols.map((c) => `"${c}"`).join(', ')}) select ${pick} from contracts where id = '${doc}'`)
      later(`delete from contracts where id = '${copyId}'`)
      const phones = sql(`select id || '|' || coalesce(recipient_phone, '') from contracts where lead_id = '${leadId}' and deleted_at is null and status <> 'Signed' and id <> '${copyId}'`).split('\n').filter(Boolean)
      for (const r of phones) { const [id, ph] = r.split('|'); later(`update contracts set recipient_phone = ${ph ? `'${ph}'` : 'null'} where id = '${id}'`) }
      sql(`update contracts set recipient_phone = '${old}' where lead_id = '${leadId}' and deleted_at is null and status <> 'Signed'`)
      const typed = (n) => `${n.slice(0, 4)} ${n.slice(4)}`
      const check = async (page, where, tag) => {
        const dlg = page.locator('[role="dialog"]').filter({ hasText: 'Send together for signature' }).last()
        await dlg.waitFor({ timeout: 8000 })
        const line = dlg.getByTestId('send-number-change')
        const text = (await line.innerText().catch(() => '')).replace(/\s+/g, ' ')
        ok(text.startsWith(`${first}’s number on the lead is now ${typed(leadPhone)}. These documents still send the code to ${typed(old)}.`) && /Use /.test(text), `${where}: “${text}”`)
        const notes = dlg.getByTestId('send-notes'), phoneBox = dlg.getByRole('textbox', { name: /phone/i }).first()
        const above = (await notes.boundingBox())?.y ?? 1e9, below = (await phoneBox.boundingBox())?.y ?? 0
        ok(/Before it goes/.test(await notes.innerText().catch(() => '')) && above < below, `${where}: under “Before it goes”, above the client’s fields`)
        if (tag) await shot(page, tag)
        await dlg.getByTestId('send-number-use').click(); await page.waitForTimeout(300)
        const box = await dlg.getByRole('textbox', { name: /phone/i }).first().inputValue().catch(() => '')
        ok(box.replace(/\D/g, '') === leadPhone && await dlg.getByTestId('send-number-change').count() === 0, `${where}: Use ${typed(leadPhone)} puts it in the phone box and the line goes (${box})`)
        await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      }
      await go(p, `/leads/${leadId}/contracts?bundle=${doc}`)
      await check(p, 'the lead’s Contracts tab (desk)', 'px1-bundle-1440')
      await go(q, `/leads/${leadId}/contracts?bundle=${doc}`)
      await check(q, 'the lead’s Contracts tab (phone)', 'px1-bundle-390')
      ok(await sideways(q) <= 0, 'no sideways scroll at 390')
      /* Tools › Contracts: ⋮ › Send together for signature → which lead → the same dialog */
      await go(p, '/contracts')
      await p.getByRole('button', { name: 'More options', exact: true }).first().click(); await p.waitForTimeout(400)
      await p.getByRole('menuitem', { name: /^Send together for signature/ }).first().click(); await p.waitForTimeout(600)
      const which = p.locator('[role="dialog"]').filter({ hasText: 'which lead' }).last()
      await which.getByRole('combobox', { name: /^Lead/ }).first().click(); await p.waitForTimeout(300)
      await p.getByRole('option', { name: one(`select name from leads where id = '${leadId}'`) }).first().click(); await p.waitForTimeout(250)
      await which.getByTestId('pick-lead-confirm').click(); await p.waitForTimeout(700)
      await check(p, 'Tools › Contracts (desk)', 'px1-tools-1440')
    })

    /* ─────────────── ld6 ─────────────── */
    await step('ld6 · a milestone’s New task: nothing typed adds a “Follow up”', async () => {
      const proj = one(`select id from projects where deleted_at is null and stage = 'in_progress' order by number limit 1`)
      const m = one(`select id from project_milestones where project_id = '${proj}' and deleted_at is null and status <> 'done' order by position limit 1`)
      const start = Math.floor(Date.now() / 1000) - 5
      const made = () => sql(`select id from lead_tasks where milestone_id = '${m}' and title = 'Follow up' and created_at >= ${start}`).split('\n').filter(Boolean)
      /* what an add writes — the task, its members, the bell rows (and their sent copies) and Activity lines that name it — taken out after */
      const clean = () => { const ids = made(); if (!ids.length) return; const list = ids.map((x) => `'${x}'`).join(', ')
        for (const id of ids) { sql(`delete from notification_outbox where notification_id in (select id from notifications where href like '%${id}%')`); sql(`delete from notifications where href like '%${id}%'`); sql(`delete from lead_events where detail like '%${id}%'`) }
        sql(`delete from task_assignees where task_id in (${list})`); sql(`delete from task_tags where task_id in (${list})`); sql(`delete from lead_tasks where id in (${list})`) }
      undo.push({ fn: clean })
      const panelAdd = async (page, tag) => {
        await go(page, `/projects/${proj}/schedule?open=${m}`)
        await page.getByTestId('panel-add-task').click(); await page.waitForTimeout(300)
        const field = page.getByRole('textbox', { name: 'New to-do' })
        ok(await field.count() === 1 && (await field.getAttribute('placeholder')) === 'Follow up', `${tag}: the empty New task field shows “Follow up”`)
        const [ph, ink] = await field.evaluate((el) => [getComputedStyle(el, '::placeholder').color, getComputedStyle(el).color])
        ok(!!ph && ph !== ink, `${tag}: in grey where the name goes (${ph} against the typed ${ink})`)
        if (tag === 'desk') await shot(page, 'ld6-panel-1440'); else await shot(page, 'ld6-panel-390')
        const n0 = made().length
        await field.press('Escape'); await page.waitForTimeout(500)
        ok(made().length === n0 && await page.getByRole('textbox', { name: 'New to-do' }).count() === 0, `${tag}: Esc adds nothing (the field goes)`)
        if (!(await page.getByTestId('panel-add-task').isVisible().catch(() => false))) await go(page, `/projects/${proj}/schedule?open=${m}`)
        await page.getByTestId('panel-add-task').click(); await page.waitForTimeout(300)
        await page.getByRole('textbox', { name: 'New to-do' }).press('Enter')
        const n = await until(`select count(*) from lead_tasks where milestone_id = '${m}' and title = 'Follow up' and created_at >= ${start}`, (v) => Number(v) > n0)
        ok(Number(n) === n0 + 1, `${tag}: Enter with nothing typed adds one “Follow up” on the milestone (${n})`)
        await page.waitForTimeout(600)
        ok((await page.getByRole('textbox', { name: 'New to-do' }).inputValue().catch(() => 'x')) === '', `${tag}: the field empties for the next one`)
      }
      await panelAdd(p, 'desk')
      await panelAdd(q, 'phone')
      ok(await sideways(q) <= 0, 'no sideways scroll at 390')
      /* the server, as a crafted call: a blank name saves "Follow up" */
      const n0 = made().length
      const r = await call('app/projects/schedule-actions.ts', 'addMilestoneTask', `/projects/${proj}/schedule`, [m, '   '])
      const n1 = made().length
      ok(!r.missing && n1 === n0 + 1, `the server saves a blank name as “Follow up” (${r.value.slice(0, 60)})`)
      ok(sql(`select count(*) from lead_tasks where milestone_id = '${m}' and trim(title) = '' `) === '0', 'and never a task with no name')
    })

    ok(errors.length === 0, `no page errors (${errors.slice(0, 3).join(' | ')})`)
  } finally {
    for (const s of undo.reverse()) { try { if (typeof s === 'object' && s.fn) s.fn(); else sql(s) } catch (e) { console.log('  (undo failed)', String(s).slice(0, 80), e.message.split('\n')[0]) } }
    if (r199Live) { try { helper('restore', `"${side}"`) } catch (e) { console.log('  (R199 restore failed)', e.message.split('\n')[0]) } }
    fs.rmSync(side, { force: true })
    await browser.close()
  }
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
