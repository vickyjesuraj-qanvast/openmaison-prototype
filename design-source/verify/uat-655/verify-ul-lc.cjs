// UAT round 2026-11-02 · Leads & tasks · LC — the studio's lists, Reports › Leads, who hears by email. One block per row, each asserting its rule:
//  655  Settings › Lead management › Property types: the house list as the defaults (Others last, the two commercial ones say so); add one with
//       its kind; the lead form, the listing's Filters offer it; a commercial type asks for the company and UEN; rename carries every lead and
//       quote (and keeps the house name it stood for); a type that anything carries is retired, never removed (the server refuses too);
//       a retired type leaves the pickers but stays on its lead; remove with Undo; the commercial quote sequence reads the kind; ⌘K finds it.
//  473  Reports › Leads › By member lists every active member, zeros shown — Response time and Sales.
//  597  a Custom range: From / To (the house DateField), in the address, the figures follow; a reload keeps it; an inverted pair says why.
//  608  Filters (Members · Source · Property type, the listing's own modal) narrow every section and the Export; the badge counts them; the
//       Dashboard's door into Sales still opens 90 days.
//  606  Settings › Notifications reads the quieter defaults: email only for the few (a lead assigned to you, approvals …); +336 a lead assigned
//       to you rides WhatsApp.
//  · the pure rules run first (ul-lc-pure.mts); 390 touch without sideways scroll; no page errors.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3881 NODE_PATH=<repo>/node_modules node verify-ul-lc.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'ul-lc')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3881'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const snack = async (page) => (await page.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const pick = async (page, field, option) => { await field.click(); await page.waitForTimeout(300); await page.getByRole('option', { name: option, exact: true }).last().click(); await page.waitForTimeout(300) }
const optionsOf = async (page, field) => { await field.click(); await page.waitForTimeout(300); const t = await page.getByRole('option').allInnerTexts(); await page.keyboard.press('Escape'); await page.waitForTimeout(200); return t.map((x) => x.trim()) }
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }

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
const parse = (v) => { try { return JSON.parse(v) } catch { return null } }

/* the demo's records, read by name */
const FARAH = one(`select id from leads where name = 'Farah Ahmad' and deleted_at is null`)   // an HDB 4-Room lead every member sees
const TYPES = () => parse(one(`select value from settings where key = 'property_types'`))
const NEW = 'Probe shophouse'
const ACTIVE = Number(one(`select count(*) from members where is_active = 1 and role not in ('Accounting', 'Marketing')`))   // 473: who By member lists

;(async () => {
  /* the pure rules first — the same build's lib, no server */
  await step('the pure rules (ul-lc-pure.mts)', async () => {
    let out = ''
    try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/uat-655/ul-lc-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
    const m = /(\d+) passed · (\d+) failed/.exec(out)
    ok(!!m && m[2] === '0' && Number(m[1]) >= 30, `the pure rules hold (${m ? `${m[1]} passed · ${m[2]} failed` : 'no tally'})`, out.split('\n').filter((l) => l.includes('✗')).join(' | '))
  })

  const KEEP = { types: one(`select value from settings where key = 'property_types'`), numbering: one(`select value from settings where key = 'quote_numbering'`), you: one(`select id from members where is_you = 1`),
    farahType: one(`select property_type from leads where id = '${FARAH}'`), hdb4: one(`select count(*) from leads where property_type = 'HDB 4-Room'`), hdb4q: one(`select count(*) from quotes where property_type = 'HDB 4-Room'`) }
  const putSetting = (key, value) => (value ? sql(`insert or replace into settings (key, value, updated_at) values ('${key}', '${value.replace(/'/g, "''")}', strftime('%s','now'))`) : sql(`delete from settings where key = '${key}'`))
  const made = []
  const dropMade = () => {
    if (!made.length) return
    const ids = `('${made.filter(Boolean).join("','")}')`
    for (const t of ['quote_payment_changes', 'quote_payments', 'quote_items', 'quote_versions', 'quote_files', 'quote_item_comments', 'notifications', 'lead_tasks']) sql(`delete from ${t} where quote_id in ${ids}`)   // the CLI keeps no foreign keys: each child by hand
    sql(`delete from quotes where id in ${ids}`)
    made.length = 0
  }
  sql(`update members set is_you = (id = 'dane')`)
  const browser = await chromium.launch()
  const errors = []
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 }, acceptDownloads: true })
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const p = await desk.newPage(); p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
  const card = () => p.getByTestId('property-types')
  const chip = (name) => card().getByTestId('property-type').filter({ has: p.getByRole('button', { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( · Commercial)?$`) }) })
  try {
    // ── 655 · the studio's own property types ─────────────────────────────────────────────────────────────────────────────────────────
    await step('655 · Settings › Lead management › Property types', async () => {
      await go(p, '/settings?section=leads')
      const names = (await card().getByTestId('property-type').allInnerTexts()).map((t) => t.split('\n')[0].replace(/ · Commercial$/, '').trim())
      ok(names.length === 22 && names[names.length - 1] === 'Others' && names[0] === 'HDB 2-Room', 'the card lists the house list as the defaults — 22 types, Others last', names.join(','))
      ok((await card().getByTestId('property-type').filter({ hasText: '· Commercial' }).count()) === 2, 'the two commercial types say so after their names')
      ok(/Not set yet — these are the defaults/.test(await card().innerText()) && /commercial type asks for the company and its UEN/.test(await card().innerText()), 'its help says what it reaches and that these are the defaults')
      ok((await chip('HDB 4-Room').getByRole('button', { name: 'Remove HDB 4-Room' }).count()) === 0 && (await chip('HDB 4-Room').getByRole('button', { name: 'Stop offering HDB 4-Room' }).count()) === 1, 'a type leads carry offers Stop offering, never Remove')
      await card().scrollIntoViewIfNeeded(); await shot(p, '655-01-card-1440')
      /* add one, commercial work */
      const add = p.getByTestId('add-property-type')
      await add.getByLabel('Add a property type').fill(NEW)
      await pick(p, add.getByLabel('Kind'), 'Commercial work')
      await add.getByRole('button', { name: 'Add' }).click(); await settle(p, 1200)
      const t = TYPES()
      const at = (t ?? []).findIndex((x) => x.name === NEW)
      ok(at >= 0 && t[at].kind === 'commercial' && t[t.length - 1].name === 'Others' && at === t.length - 2, 'Add writes the type with its kind, before Others', JSON.stringify(t?.slice(-3)))
      ok(/Probe shophouse added to the property types/.test(await until(() => snack(p), (t) => /added to the property types/.test(t), 4000)), 'the snackbar says it')
      ok((await chip(NEW).innerText()).includes('· Commercial'), '…and its chip says Commercial')
    })

    await step('655 · ⌘K finds the card', async () => {
      await p.keyboard.press('Meta+k'); await p.waitForTimeout(400)
      await p.getByRole('combobox', { name: 'Search the studio' }).fill('property types'); await p.waitForTimeout(900)
      ok(/Property types/.test(await p.getByRole('dialog', { name: 'Search' }).innerText()), '“property types” finds Settings › Property types')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
    })

    await step('655 · the lead form offers the studio’s types; a commercial one asks for the company', async () => {
      await go(p, `/leads/${FARAH}`)
      await p.getByRole('button', { name: 'Edit lead' }).first().click(); await settle(p, 600)
      const f = p.locator('[role="dialog"][aria-label="Edit lead"]').last()
      const opts = await optionsOf(p, f.getByLabel('Property type'))
      ok(opts.includes(NEW) && opts.includes('HDB 4-Room'), 'Edit lead’s Property type offers the new type', opts.slice(-4).join(','))
      ok(await f.getByLabel('Company name').count() === 0, 'a home asks for no company')
      await pick(p, f.getByLabel('Property type'), NEW)
      ok(await f.getByLabel('Company name').count() === 1 && await f.getByLabel('UEN').count() === 1, 'the studio’s commercial type asks for the company and its UEN — whatever its name')
      await shot(p, '655-02-lead-form-commercial')
      await p.keyboard.press('Escape'); await p.waitForTimeout(400)
      const discard = p.getByRole('button', { name: 'Discard' }); if (await discard.count()) { await discard.click(); await p.waitForTimeout(400) }
      ok(one(`select property_type from leads where id = '${FARAH}'`) === KEEP.farahType, 'nothing saved on the way out')
    })

    await step('655 · the listing’s Filters offer it', async () => {
      await go(p, '/leads')
      await p.getByRole('button', { name: /^Filters/ }).first().click(); await p.waitForTimeout(500)
      const modal = p.locator('[role="dialog"][aria-label="Filters"]').last()
      await modal.getByRole('tab', { name: 'Property type' }).click(); await p.waitForTimeout(300)
      ok(await modal.getByRole('checkbox', { name: NEW }).count() === 1, 'Filters › Property type lists the studio’s own type')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
    })

    await step('655 · rename carries every record; a retired type leaves the pickers', async () => {
      await go(p, '/settings?section=leads')
      await chip('HDB 4-Room').getByRole('button', { name: 'HDB 4-Room', exact: true }).click(); await p.waitForTimeout(400)
      let d = p.locator('[data-testid="list-entry"]')
      await d.getByLabel('Name').fill('HDB 4-room flat')
      await p.getByRole('dialog').last().getByRole('button', { name: 'Save' }).click(); await settle(p, 1500)
      ok(one(`select count(*) from leads where property_type = 'HDB 4-room flat'`) === KEEP.hdb4 && one(`select count(*) from leads where property_type = 'HDB 4-Room'`) === '0', `the leads follow the new name (${KEEP.hdb4})`)
      ok(one(`select count(*) from quotes where property_type = 'HDB 4-room flat'`) === KEEP.hdb4q, '…and the quotes')
      ok(TYPES()?.find((x) => x.name === 'HDB 4-room flat')?.seed === 'HDB 4-Room', 'the type keeps the house name it stood for (a sheet’s “4rm HDB” still lands on it)')
      ok(/HDB 4-Room is now HDB 4-room flat — its leads follow/.test(await until(() => snack(p), (t) => /is now/.test(t), 4000)), 'the snackbar says the leads followed')
      await chip('HDB 4-room flat').getByRole('button', { name: 'HDB 4-room flat', exact: true }).click(); await p.waitForTimeout(400)
      d = p.locator('[data-testid="list-entry"]')
      await d.getByLabel('Name').fill('HDB 4-Room')
      await p.getByRole('dialog').last().getByRole('button', { name: 'Save' }).click(); await settle(p, 1500)
      ok(one(`select count(*) from leads where property_type = 'HDB 4-Room'`) === KEEP.hdb4 && !TYPES()?.find((x) => x.name === 'HDB 4-Room')?.seed, 'renamed back: every lead back, no seed left')
      /* retire the type Farah has: the listing's new lead doesn't offer it; her own form keeps it */
      await chip('HDB 4-Room').getByRole('button', { name: 'Stop offering HDB 4-Room' }).click(); await settle(p, 900)
      ok(TYPES()?.find((x) => x.name === 'HDB 4-Room')?.retired === true, 'Stop offering retires it')
      await go(p, '/leads'); await p.keyboard.press('c'); await settle(p, 700)
      const create = p.locator('[role="dialog"][aria-label="New lead"], [role="dialog"][aria-label="Create New Lead"]').last()
      const more = create.getByRole('button', { name: /More details|Add more details/ }); if (await more.count()) { await more.first().click(); await p.waitForTimeout(300) }
      const fresh = await optionsOf(p, create.getByLabel('Property type'))
      ok(fresh.length > 0 && !fresh.includes('HDB 4-Room') && fresh.includes(NEW), 'a new lead isn’t offered the retired type', fresh.join(','))
      await p.keyboard.press('Escape'); await p.waitForTimeout(300); { const x = p.getByRole('button', { name: 'Discard' }); if (await x.count()) await x.click() }
      await go(p, `/leads/${FARAH}`)
      await p.getByRole('button', { name: 'Edit lead' }).first().click(); await settle(p, 600)
      const mine = await optionsOf(p, p.locator('[role="dialog"][aria-label="Edit lead"]').last().getByLabel('Property type'))
      ok(mine[0] === 'HDB 4-Room', 'Farah’s own form keeps her retired type first', mine.slice(0, 2).join(','))
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      await go(p, '/settings?section=leads')
      await chip('HDB 4-Room').getByRole('button', { name: 'Restore HDB 4-Room' }).click(); await settle(p, 900)
      ok(TYPES()?.find((x) => x.name === 'HDB 4-Room')?.retired === false, 'Restore offers it again')
    })

    await step('655 · the server refuses removing a type something carries', async () => {
      const list = (TYPES() ?? []).filter((x) => x.name !== 'HDB 4-Room')
      const r = parse((await call('app/settings/property-types-actions.ts', 'savePropertyTypes', '/settings', [list])).value)
      ok(/HDB 4-Room is still on leads or quotes — stop offering it instead/.test(r?.error ?? ''), 'a crafted remove answers the rule', JSON.stringify(r))
      ok(!!TYPES()?.find((x) => x.name === 'HDB 4-Room'), '…and the list keeps it')
      const t = parse((await call('app/settings/property-types-actions.ts', 'renamePropertyType', '/settings', ['Penthouse', 'hdb 4-room'])).value)
      ok(/Already in the list as “HDB 4-Room”/.test(t?.error ?? ''), 'a rename onto another type’s name (any case) is refused with the name it matches', JSON.stringify(t))
    })

    await step('655 · the kind in the dialog; the commercial quote numbers read it', async () => {
      await go(p, '/settings?section=leads')
      await chip(NEW).getByRole('button', { name: `${NEW} · Commercial`, exact: true }).click(); await p.waitForTimeout(400)
      const kind = p.locator('[data-testid="list-entry"]').getByLabel('Kind')
      ok(/Commercial work/.test(await kind.inputValue().catch(async () => await kind.innerText())), 'the dialog shows the type’s kind')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      /* a commercial lead's quote takes the commercial sequence and a COMM ref */
      putSetting('quote_numbering', JSON.stringify({ prefix: 'OM', initials: false, yearMonth: false, next: 0, digits: 0, commercial: { on: true, prefix: 'COMP', next: 0, nextMonth: null } }))
      sql(`update leads set property_type = '${NEW}' where id = '${FARAH}'`)
      const id = parse((await call('app/leads/quotes-actions.ts', 'createQuote', `/leads/${FARAH}`, [FARAH, null])).value)
      if (typeof id === 'string') made.push(id)
      const row = one(`select number || '|' || coalesce(project_ref, '') from quotes where id = '${id}'`).split('|')
      ok(/^COMP/.test(row[0] ?? '') && /^COMM\//.test(row[1] ?? ''), 'a quote on the studio’s commercial type takes the commercial sequence and a COMM project ref', row.join(' · '))
      sql(`update leads set property_type = '${KEEP.farahType.replace(/'/g, "''")}' where id = '${FARAH}'`)
      dropMade()   // the quote goes now — while it carries the type, the type is in use (Stop offering, never Remove)
      putSetting('quote_numbering', KEEP.numbering)
    })

    await step('655 · remove with Undo', async () => {
      await go(p, '/settings?section=leads')
      await chip(NEW).getByRole('button', { name: `Remove ${NEW}` }).click(); await settle(p, 900)
      ok(!TYPES()?.some((x) => x.name === NEW), 'a type nothing carries is removed')
      await p.locator('button[class*="snackbar"][class*="action"]', { hasText: 'Undo' }).last().click(); await settle(p, 1000)
      ok(!!TYPES()?.some((x) => x.name === NEW), 'Undo puts it back')
    })

    await step('655 · the phone', async () => {
      const m = await phone.newPage(); m.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
      await m.goto(`${BASE}/settings?section=leads`, { waitUntil: 'networkidle' }); await m.waitForTimeout(800)
      await m.getByTestId('property-types').scrollIntoViewIfNeeded()
      ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll at 390')
      await m.getByTestId('property-types').screenshot({ path: path.join(dir, '655-03-card-390.png') }).catch(() => {})
      await m.close()
    })

    // ── 473 · every active member By member ───────────────────────────────────────────────────────────────────────────────────────────
    await step('473 · By member lists every active member, zeros shown', async () => {
      await go(p, '/company/reports/leads?range=30')
      const rows = await p.getByTestId('insights-member-row').count()
      ok(rows === ACTIVE, `Response time: ${rows} rows — every active member (${ACTIVE})`)
      ok((await p.getByTestId('insights-member-row').allInnerTexts()).some((t) => /\n0\n/.test(`\n${t.split('\n').map((x) => x.trim()).join('\n')}\n`)), '…a member with nothing in range shows zero')
      await go(p, '/company/reports/leads?report=sales&range=30')
      ok(await p.getByTestId('sales-members-row').count() === ACTIVE, 'Sales › By member: every active member too')
      await shot(p, '473-01-sales-members')
    })

    // ── 597 · Custom ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('597 · Custom: from one day to another, in the address', async () => {
      await go(p, '/company/reports/leads?report=sales&range=90')
      ok(await p.getByTestId('insights-range-chips').getByRole('radio', { name: 'Last 90 days' }).isChecked().catch(() => false) || /Last 90 days/.test(await p.getByTestId('insights-range-chips').locator('[aria-checked="true"], [aria-pressed="true"]').first().innerText().catch(() => '')), 'the Dashboard’s door (?report=sales&range=90) opens Sales on 90 days')
      await p.getByTestId('insights-range-chips').getByText('Custom', { exact: true }).click(); await settle(p, 600)
      ok(await p.getByTestId('insights-custom').getByLabel('From date').count() === 1 && await p.getByTestId('insights-custom').getByLabel('To date').count() === 1, 'Custom shows From date and To date (the house DateField)')
      const u = new URL(p.url())
      ok(u.searchParams.get('range') === 'custom' && !!u.searchParams.get('start') && !!u.searchParams.get('end') && u.searchParams.get('report') === 'sales', 'the address carries range=custom, start and end', u.search)
      /* the figure follows a narrower span: a fixed span from the records, its count read from them */
      const lastLead = Number(one(`select max(created_at) from leads where deleted_at is null and direct = 0`)) * 1000
      const d0 = new Date(lastLead - 20 * 86_400_000), d1 = new Date(lastLead)
      const dmy = (d) => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
      const lo = Math.floor(new Date(d0.getFullYear(), d0.getMonth(), d0.getDate()).getTime() / 1000), hi = Math.floor(new Date(d1.getFullYear(), d1.getMonth(), d1.getDate(), 23, 59, 59).getTime() / 1000)
      const want = one(`select count(*) from leads where deleted_at is null and direct = 0 and created_at between ${lo} and ${hi}`)
      await go(p, `/company/reports/leads?report=sales&range=custom&start=${encodeURIComponent(dmy(d0))}&end=${encodeURIComponent(dmy(d1))}`)
      const cap = await p.getByTestId('insights-range').innerText()
      ok(new RegExp(`· ${want} leads? in range`).test(cap), `a reload keeps the span and the figures follow it (${want} leads)`, cap)
      ok(await p.getByTestId('insights-custom').count() === 1, '…and Custom stays chosen')
      await shot(p, '597-01-custom')
      /* an inverted pair says why and keeps the last good span */
      await go(p, `/company/reports/leads?range=custom&start=${encodeURIComponent(dmy(d1))}&end=${encodeURIComponent(dmy(d0))}`)
      ok(/From date must be on or before To date/.test(await p.getByTestId('insights-custom').innerText()), 'an inverted pair says why on To date')
    })

    // ── 608 · Filters ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('608 · Filters narrow every section and the Export', async () => {
      await go(p, '/company/reports/leads?report=sales&range=all')
      await p.getByTestId('insights-filters').click(); await p.waitForTimeout(500)
      const modal = p.locator('[role="dialog"][aria-label="Filters"]').last()
      const tabs = (await modal.getByRole('tab').allInnerTexts()).map((t) => t.trim())
      ok(tabs.join('|') === 'Property type|Source|Members', 'the listing’s Filters, with the three groups a report narrows by', tabs.join('|'))
      await modal.getByRole('tab', { name: 'Members' }).click(); await p.waitForTimeout(300)
      await modal.locator('[role="button"]', { hasText: 'Sarah' }).first().click(); await settle(p, 700)
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      ok(new URL(p.url()).searchParams.getAll('member').join() === 'sarah', 'the member rides in the address (member=sarah)')
      ok(/Filters \(1 active\)/.test(await p.getByTestId('insights-filters').getAttribute('aria-label') ?? ''), 'the Filters button counts the group in use')
      const sarahLeads = one(`select count(*) from leads l join lead_assignees a on a.lead_id = l.id where a.member_id = 'sarah' and l.deleted_at is null and l.direct = 0`)
      ok(new RegExp(`· ${sarahLeads} leads? in range`).test(await p.getByTestId('insights-range').innerText()), `every figure is Sarah’s leads (${sarahLeads})`)
      ok(await p.getByTestId('sales-members-row').count() === 1 && /Sarah/.test(await p.getByTestId('sales-members-row').first().innerText()), 'By member lists Sarah alone')
      ok(new RegExp(`^${sarahLeads}$`).test((await p.getByTestId('sales-tile-leads').innerText()).split('\n').map((x) => x.trim()).filter(Boolean)[1] ?? ''), 'the Leads tile is hers')
      await shot(p, '608-01-member-filter')
      /* the Export says what it was narrowed to */
      await p.getByTestId('insights-export').click(); await p.waitForTimeout(400)
      const dl = p.waitForEvent('download', { timeout: 8000 }).catch(() => null)
      const exportDialog = p.getByRole('dialog').last()
      await pick(p, exportDialog.getByLabel(/format/i), 'CSV').catch(() => {})
      await exportDialog.getByRole('button', { name: /^Export|^Download/ }).last().click()
      const file = await dl
      const text = file ? fs.readFileSync(await file.path(), 'utf8') : ''
      ok(/Members: Sarah/.test(text), 'the Export’s head says “Members: Sarah”', text.slice(0, 160))
      /* a source filter narrows Response time too */
      const src = one(`select source from leads where deleted_at is null and direct = 0 group by source order by count(*) desc limit 1`)
      await go(p, `/company/reports/leads?range=all&source=${encodeURIComponent(src)}`)
      const n = one(`select count(*) from leads where deleted_at is null and direct = 0 and source = '${src.replace(/'/g, "''")}'`)
      ok(new RegExp(`· ${n} leads? in range`).test(await p.getByTestId('insights-range').innerText()), `Response time reads the source filter from the address (${src}: ${n})`)
    })

    await step('608 · the phone: the Filters sheet says what it leaves', async () => {
      const m = await phone.newPage(); m.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
      await m.goto(`${BASE}/company/reports/leads?report=sales&range=all&member=sarah`, { waitUntil: 'networkidle' }); await m.waitForTimeout(900)
      ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll at 390')
      await m.getByTestId('insights-filters').click(); await m.waitForTimeout(600)
      ok(/^Show \d+ leads?$/.test((await m.getByTestId('filters-done').innerText()).trim()), 'the sheet’s Done says how many leads are left')
      await m.screenshot({ path: path.join(dir, '608-02-phone-sheet.png') }).catch(() => {})
      await m.close()
    })

    // ── 606 · 336 · quieter email ─────────────────────────────────────────────────────────────────────────────────────────────────────
    await step('606 · Settings › Notifications reads the quieter defaults', async () => {
      await go(p, '/settings?section=notifications')
      /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change) row 606's "only the most important" is OpenMaison's standard now — the quiet start, by area: email and WhatsApp for the reminders
         alone, every notice still in the app. Row 336 (a lead assigned by WhatsApp) is one press: the Leads row's WhatsApp, with its Undo */
      const sw = (area, i) => p.getByTestId(`area-${area}`).getByRole('switch').nth(i).isChecked()
      ok(await sw('reminders', 1) && await sw('reminders', 2), 'the reminders: Email and WhatsApp on')
      ok(!(await sw('leads', 1)) && !(await sw('quotes', 1)) && !(await sw('tasks', 1)) && !(await sw('credits', 1)), 'a lead, a quote or contract, a to-do, the plan: Email off by default')
      ok(await sw('leads', 0) && await sw('quotes', 0) && await sw('credits', 0), '…every notice still reaches the app')
      const wa = await p.getByTestId('whatsapp-locked').count()
      if (!wa) {
        await p.getByTestId('area-leads').getByRole('switch').nth(2).locator('xpath=ancestor::label[1]').click(); await p.waitForTimeout(1300)
        ok(sql(`select json_extract(value, '$.channels.assigned.whatsapp') from settings where key = 'notification_rules'`) === '1', '336: one press — the Leads row’s WhatsApp — and a lead assigned to you rides WhatsApp')
        await p.getByRole('button', { name: 'Undo' }).last().click(); await p.waitForTimeout(1300)
        ok(sql(`select json_extract(value, '$.channels.assigned.whatsapp') from settings where key = 'notification_rules'`) === '0', '…and its Undo puts it back')
      }
      await p.getByTestId('area-leads').scrollIntoViewIfNeeded(); await shot(p, '606-01-notifications')
    })

    ok(errors.length === 0, 'no page errors', errors.join(' | '))
  } finally {
    dropMade()
    sql(`update leads set property_type = 'HDB 4-Room' where property_type = 'HDB 4-room flat'`); sql(`update quotes set property_type = 'HDB 4-Room' where property_type = 'HDB 4-room flat'`)
    sql(`update leads set property_type = '${KEEP.farahType.replace(/'/g, "''")}' where id = '${FARAH}'`)
    putSetting('property_types', KEEP.types); putSetting('quote_numbering', KEEP.numbering)
    sql(`update members set is_you = (id = '${KEEP.you || 'dane'}')`)
    ok(one(`select count(*) from leads where property_type = 'HDB 4-Room'`) === KEEP.hdb4 && one(`select count(*) from quotes where property_type = 'HDB 4-Room'`) === KEEP.hdb4q && (one(`select value from settings where key = 'property_types'`) === KEEP.types), 'the DB is as it was')
    await browser.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
