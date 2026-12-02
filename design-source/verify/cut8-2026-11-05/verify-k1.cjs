// Cut 8 · lane K1 (2026-11-05, REG-5230…) — Yash's three conditions on the quote editor and the five answers around them, built on Vicky's word
// ("make sure everything is addressed correctly and built perfectly fine as the Yash and 2.0 pov"). One block per piece, each asserting its rule:
//  A · rbh2   a save the server refuses — the quote confirmed, archived, deleted or out of reach since the page opened — is never retried: the
//             header says "Not saved — <the rule>" (the error glyph, the whole line in the house tooltip), what was typed stays on the screen
//             (General info, an Items cell — no reload that drops it — and Terms), the snackbar says it once; the refused edit rides with the
//             next save and lands with it; a network failure still says "Not saved — retrying" and lands; every editor save answers `{ error }`
//             (never a throw) for a quote gone, archived or out of reach;
//  B · rbi1-12 a trade already named 41–60 characters opens whole in Rename (this quote's and Settings'), shows its count, saves unchanged or
//             shorter, and refuses only a longer name — on the server too; a new name stays at 40;
//  C · rbi2-7 a member whose role doesn't see costs presses Update this line: the action's answer is `{ updatedAt, amountMinor, amount2Minor }`,
//             and no response body, page or snackbar carries the line's or the book's cost or markup;
//  D · c6p    a signed or confirmed quote's payment schedule reads only (the lock line, the preset resting with the rule, no add / drag /
//             remove) and the server refuses every schedule write with the rule; With client still edits;
//  E · c8     Quote approved carries Undo — back to Waiting for approval as it was (the approvers' rows open again, the sender's row goes);
//             refused once the quote moved on, or by another member; the Dashboard's Approve too;
//  F · c9     a confirmed or signed quote: Archive takes Delete's place in the editor's ⋮, the Quote screen's, the lists' rows and the bulk bar;
//             the server refuses the delete with the rule; a draft keeps Delete;
//  G · c5     Issued by on a lead with other open quotes under another entity asks This quote only · Switch all n — a signed quote keeps its
//             own; Switch all with Undo; no other quote under another entity: no question;
//  H · rwd-c1 the hold line on a touch tablet drops the weekday ("Till 22 Nov ’26"); the desk keeps it.
// Run against `next start` on a scratch copy of the demo DB (Cut 7's base, migrated to 0125) — never local.db. Every table it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-k1.cjs <scratch.db> [shotDir] [base]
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
const BASE = baseArg || process.env.BASE || 'http://localhost:3081'
const REPO = path.resolve(__dirname, '../../..')
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const json = (q) => { const out = execSync(`sqlite3 -cmd ".timeout 30000" -json "${DB}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `k1-${process.pid}.sql`); fs.writeFileSync(f, text); execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 256 * 1024 * 1024 }); fs.unlinkSync(f) }
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1200) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const snack = async (page) => (await page.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const said = async (loc) => (await words(loc)).replace(/^(check_circle|progress_activity|error) /, '')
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
  return { status: r.status, result, value: JSON.stringify(result ?? null).slice(0, 300) }
}
const errorOf = (r) => (r.result && typeof r.result === 'object' && typeof r.result.error === 'string' ? r.result.error : '')
const QA = 'app/quotes/actions.ts', LQA = 'app/leads/quotes-actions.ts', ITEMS = 'app/quotes/items-actions.ts', TEXT = 'app/quotes/text-actions.ts', PAY = 'app/quotes/payments-actions.ts', PAYC = 'app/quotes/payment-change-actions.ts', SET = 'app/settings/actions.ts'

/* the demo's records, read by what they are */
const quoteBy = (number) => one(`select id from quotes where number = '${number}' and kind = 'quote' and deleted_at is null limit 1`)
const DRAFT = quoteBy('OM-10001')        // Olivia Martinez · Draft
const SIGNED = quoteBy('OM-10004')       // Ryan D’Souza · Signed · the quote P-2026-001 bills from
const APPROVED = quoteBy('OM-10006')     // Harpreet Kaur · Approved
const WITH_CLIENT = quoteBy('OM-10007')  // Serena Koh · With client
const leadOf = (q) => one(`select lead_id from quotes where id = '${q}'`)
const firstOf = (q) => one(`select l.name from leads l join quotes q on q.lead_id = l.id where q.id = '${q}'`).trim().split(/\s+/)[0]
const qcol = (q, c) => one(`select ifnull(${c}, '') from quotes where id = '${q}'`)
const icol = (id, c) => one(`select ifnull(${c}, '') from quote_items where id = '${id}'`)
const SIGNED_RULE = 'A signed quote keeps what the client signed', CONFIRMED_RULE = 'A confirmed quote keeps what the client confirmed'
const DELETED_RULE = 'This quote was deleted since it was opened', ARCHIVED_RULE = 'This quote is archived', REACH_RULE = 'This lead isn’t one you can open', LINE_GONE = 'That line was removed since the quote was opened'
/* (the sales demo 2026-12-01, a deliberate change) The base's draft (OM-10001, Olivia Martinez) is a shorter quote now: ten lines, no Painting, Bedrooms,
   Vinyl, TV console, False ceiling, Wardrobe, Study desk or Bedroom-doors line. This probe reads those lines, so it writes the quote it needs into its
   own copy of the DB — the lines the previous base kept, put back as found when the probe ends. */
const DRAFT_COLS = ["id", "parent_id", "kind", "position", "name", "description", "qty", "unit", "cost_minor", "markup_minor", "room", "category", "section", "price_book_item_id", "icon", "collapsed", "vendor", "description_html", "created_at", "updated_at"]
const DRAFT_LINES = [
  ["e4b890c5-b34c-4757-ad4d-8f5f1d5d9110","d4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9","item",0,"Bathroom tiles, supply and install","Homogeneous 600 × 300 tiles for floor and walls of both bathrooms",374,"sqft",900,300,"Common Bathroom","Masonry","Wet works",null,"purchase",0,null,null,1791351120,1793433323],
  ["434b5f15-2d22-48c3-ac7e-dc19903f7cac","dfbc7290-d9f5-494c-a91c-fac411c3d9ee","item",0,"Wardrobe, master bedroom","Full-height laminated wardrobe with sliding doors, internal drawers, hanging rails and a mirror panel on one door",16,"ft run",26000,8000,"Master Bedroom","Carpentry","Carpentry",null,"purchase",0,null,null,1791351600,1793433323],
  ["d4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9",null,"group",1,"Bathrooms","Wet works and fittings for both bathrooms",1,null,0,0,"Common Bathroom",null,null,null,null,1,null,null,1791351000,1793893746],
  ["718f08ab-5f51-43bb-a34e-1fb5db244dd4","d4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9","item",1,"Plumbing works, kitchen and bathrooms","Relocation of water points and drainage in the kitchen and both bathrooms, sanitary ware and mixers installed",1,"Lot",140000,40000,"Common Bathroom","Plumbing","Wet works","f15bdb7f-d905-4af8-a009-a5ee2ba24c23","labour",0,null,null,1791351180,1793433323],
  ["a235e9c0-b451-4682-a69f-5940a31cd5e9","dfbc7290-d9f5-494c-a91c-fac411c3d9ee","item",1,"Study desk and shelving","Built-in desk with overhead open shelving, laminate finish",8,"ft run",21000,7000,"Bedroom 2","Carpentry","Carpentry",null,"purchase",0,null,null,1791351660,1793433323],
  ["dfbc7290-d9f5-494c-a91c-fac411c3d9ee",null,"group",2,"Bedrooms","Bedroom carpentry and doors",1,null,0,0,"Master Bedroom",null,null,null,null,1,null,null,1791351000,1793893748],
  ["5d64a95b-c698-4631-a75c-e090d1bb5694","d4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9","item",2,"Glass shower screen","Frameless 10 mm tempered glass panel with towel bar",2,"Pieces",65000,18000,"Master Bathroom","Fittings","Wet works",null,"purchase",0,null,null,1791351240,1793433323],
  ["2ebb2cd1-7780-4a4b-a00a-ff2ef477fdb8","dfbc7290-d9f5-494c-a91c-fac411c3d9ee","item",2,"Bedroom doors, laminate","Solid-core laminate door with frame, hinges and lever handle",3,"Pieces",48000,14000,"Bedroom 2","Fittings","Finishing",null,"purchase",0,null,null,1791351720,1793433323],
  ["0cb8c19f-8a0b-40db-a41c-d54786d8a4ef",null,"item",3,"Hacking of existing floor and wall tiles","Removal of existing tiles and screed, debris disposal included",681,"sqft",320,80,"Whole unit","Hacking","Wet works","d962133c-b692-415d-ad0a-ee93b40e2127","labour",0,null,null,1791351000,1793433323],
  ["f7e9ff9d-f715-4dfb-af6a-87da60c2ecf1","d4b8a8e5-0319-40ca-ad7f-2a00a32f1ea9","item",3,"Bathroom vanity with basin","Wall-hung vanity, solid surface top and undermount basin",2,"Pieces",110000,35000,"Master Bathroom","Carpentry","Carpentry",null,"purchase",0,null,null,1791351300,1793433323],
  ["ccbf41c1-d0e0-430c-ac1c-ce237c9e78a2",null,"item",4,"Cement screeding and waterproofing","Levelling screed with waterproofing membrane for wet areas",416,"sqft",280,70,"Whole unit","Masonry","Wet works","10994815-affe-49f1-a363-984f8de7a5f3","labour",0,null,null,1791351060,1793433323],
  ["6adba54e-bcc2-41e8-a700-b861d9166fe9",null,"item",6,"Vinyl flooring, supply and install","5 mm SPC vinyl planks with underlay, laid over screed",885,"sqft",550,150,"Living Room","Flooring","Finishing","99f1bb1b-4d7b-47ae-aafb-732231981717","purchase",0,"Floor Xpert Pte Ltd",null,1791351360,1793433323],
  ["26c74ac4-04be-4e9e-a85e-143e9c90b7fd",null,"item",7,"TV console and feature wall","Suspended TV console with fluted feature wall panelling",1,"Lot",280000,90000,"Living Room","Carpentry","Carpentry",null,"purchase",0,null,null,1791351780,1793433323],
  ["d70fea7b-5d3f-4e7c-ad55-56b013cbd39c",null,"item",8,"False ceiling with cove lighting","Plaster board L-box with LED strip, living and dining",78,"ft run",2200,800,"Living Room","Ceiling","Finishing",null,"labour",0,null,null,1791351840,1793433323],
  ["a1cd833b-2b4c-4ca3-a4ce-81fbef05883c",null,"item",9,"Electrical point, new","Concealed wiring for a new lighting, power or data point",46,"point",5500,1500,"Whole unit","Electrical","Finishing","cfc440c4-5e54-4ee5-a0d1-2495c349a6b4","labour",0,null,null,1791351900,1793433323],
  ["c89dbab0-dbe9-4979-af40-6a7ff349e0d1",null,"item",10,"Painting, whole unit","Two coats of washable emulsion on every wall and ceiling over sealer, doors and frames finished in enamel",1,"Lot",150000,45000,"Whole unit","Painting","Finishing","e950eee2-f7a9-428b-a26e-4a2b11fa7f5a","labour",0,null,null,1791351960,1793433323],
  ["319b8bcb-75b3-4831-a462-630869a41c43",null,"item",11,"Haulage and debris disposal","Lorry haulage of debris and materials, including disposal fees",1,"Lot",60000,15000,"Whole unit","Logistics","Wet works",null,"delivery",0,null,null,1791352020,1793433323],
  ["99c85854-edbd-4f74-a56f-c43183aa4bc6",null,"item",12,"Design consultation and 3D drawings","Space planning, material selection and 3D visuals for the whole unit, with two rounds of revisions before the final set",1,"Lot",180000,120000,"Whole unit","Design","Design","d841c740-0525-40bc-a269-b6cc6dd55c75","design",0,null,"<p>Space planning, <b>material</b> selection and 3D visuals for the whole unit, with two rounds of revisions before the final set</p>",1791352080,1793884663]
]
const DRAFT_AMOUNT = 4983807
const sqlIn = (text) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: text, maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const draftLit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
function seedDraft(q, tag) {
  const ins = DRAFT_LINES.map((r) => `insert into quote_items (quote_id, ${DRAFT_COLS.join(', ')}) values ('${q}', ${r.map(draftLit).join(', ')});`).join('\n')
  sqlIn(`drop table if exists ${tag}_pre_items; create table ${tag}_pre_items as select * from quote_items where quote_id = '${q}'; drop table if exists ${tag}_pre_quote; create table ${tag}_pre_quote as select id, amount_minor from quotes where id = '${q}'; delete from quote_items where quote_id = '${q}';\n${ins}\nupdate quotes set amount_minor = ${DRAFT_AMOUNT} where id = '${q}';`)
}
function unseedDraft(q, tag) {
  sqlIn(`delete from quote_items where quote_id = '${q}'; insert into quote_items select * from ${tag}_pre_items; update quotes set amount_minor = (select amount_minor from ${tag}_pre_quote) where id = '${q}'; drop table ${tag}_pre_items; drop table ${tag}_pre_quote;`)
}
seedDraft(DRAFT, 'k1')
const FIRST_LINE = one(`select id from quote_items where quote_id = '${DRAFT}' and kind = 'item' order by position, created_at limit 1`)
const FIRST_LINE_PARENT = one(`select ifnull(parent_id, '') from quote_items where id = '${FIRST_LINE}'`)
const VINYL = one(`select id from quote_items where quote_id = '${DRAFT}' and name = 'Vinyl flooring, supply and install' limit 1`)
const VINYL_BOOK = one(`select ifnull(price_book_item_id, '') from quote_items where id = '${VINYL}'`)
const RANDOM = '00000000-0000-4000-8000-00000000c8k1'

;(async () => {
  /* every table as it was — what the probe changes is put back in `finally` */
  { const b0 = await chromium.launch(); const p0 = await b0.newPage(); await p0.goto(BASE + '/quotes', { waitUntil: 'networkidle' }).catch(() => {}); await p0.waitForTimeout(1200); await b0.close() }   // a first page's own lazy writes land first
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

  const errors = []
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const desk = await ctx.newPage()
  desk.setDefaultTimeout(12000)
  desk.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
  /* the network's moods for the editor's writes (A4) and a count of each action POSTed */
  let mood = 'pass'
  const posted = []
  await desk.route('**/*', async (route) => {
    const r = route.request()
    if (r.method() === 'POST' && r.headers()['next-action'] && /\/quotes\//.test(r.url())) {
      posted.push({ id: r.headers()['next-action'], at: Date.now() })
      if (mood === 'fail') return route.abort('failed')
    }
    return route.continue().catch(() => {})
  })
  const savedLoc = () => desk.getByTestId('quote-saved')
  const stateOf = async () => (await savedLoc().first().getAttribute('data-state').catch(() => '')) ?? ''
  const menuRows = async (page) => (await page.getByRole('menuitem').allInnerTexts().catch(() => [])).map((t) => t.replace(/\s+/g, ' ').trim())
  const openItems = async (page = desk, url = `/quotes/${DRAFT}`) => {
    await go(page, url, 900)
    await page.evaluate(() => { const el = document.querySelector('#section-items'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130) })
    await page.waitForTimeout(300)
  }
  const row = (id, page = desk) => page.locator(`#section-items [role="row"][data-item-id="${id}"]`).first()
  const qtyBox = async (id, page = desk) => {
    const r = row(id, page); await r.scrollIntoViewIfNeeded()
    await page.locator('#section-items [class*="scroller"]').first().evaluate((el) => { const c = el.querySelector('[data-col="qty"]'); if (c) el.scrollLeft = Math.max(0, c.offsetLeft - 600) })
    return r.locator('[data-col="qty"] input').first()
  }

  try {
    ok(!!DRAFT && !!SIGNED && !!APPROVED && !!WITH_CLIENT && !!FIRST_LINE && !!VINYL && !!VINYL_BOOK, 'the demo has the records this probe reads', [DRAFT, SIGNED, APPROVED, WITH_CLIENT, FIRST_LINE, VINYL, VINYL_BOOK].map((x) => (x ? 'ok' : '—')).join(' '))
    as('dane')
    if (FIRST_LINE_PARENT) sql(`update quote_items set collapsed = 0 where id = '${FIRST_LINE_PARENT}'`)

    /* ─────────────── A · rbh2 ─────────────── */
    await step('A1 · General info: a quote confirmed since the page opened — Not saved — <the rule>, kept, never retried; it rides with the next save', async () => {
      await go(desk, `/quotes/${DRAFT}?section=general`)
      ok(await stateOf() === 'saved', 'at rest: the house "Saved …"', await words(savedLoc()))
      sql(`update quotes set status = 'Confirmed' where id = '${DRAFT}'`)   // confirmed elsewhere — this page still shows a draft
      const site0 = qcol(DRAFT, 'site_address')
      const site = desk.getByLabel('Site address', { exact: true }).first()
      const n0 = posted.length
      await site.fill('12 Refused Road, K1')
      ok(await until(stateOf, (s) => s === 'refused', 5000) === 'refused', 'the state is "refused" (not "failed")', await stateOf())
      ok((await said(savedLoc())) === `Not saved — ${CONFIRMED_RULE.replace(/^./, (c) => c.toLowerCase())}`, '"Not saved — a confirmed quote keeps what the client confirmed"', await words(savedLoc()))
      ok((await savedLoc().first().innerText()).includes('error'), 'with the error glyph')
      ok(await site.inputValue() === '12 Refused Road, K1', 'the field keeps what was typed')
      ok(qcol(DRAFT, 'site_address') === site0, 'nothing reached the record')
      await shot(desk, 'a1-refused-header', { clip: { x: 0, y: 0, width: 1440, height: 80 } })
      await savedLoc().first().hover(); await desk.waitForTimeout(600)
      ok((await words(desk.locator('[role="tooltip"]'))) === `Not saved — ${CONFIRMED_RULE.replace(/^./, (c) => c.toLowerCase())}`, 'the whole line in the house tooltip', await words(desk.locator('[role="tooltip"]')))
      const sent = posted.length - n0
      await desk.waitForTimeout(6500)   // past a retry's 5 s
      ok(posted.length - n0 === sent, 'never retried — no write left after the refusal', `${sent} then ${posted.length - n0}`)
      ok(await stateOf() === 'refused', 'still says it, a retry later')
      const told = (await snack(desk)).split('Couldn’t save the quote — a confirmed quote keeps what the client confirmed').length - 1
      ok(told === 1, 'the snackbar said the rule once', `${told} · ${await snack(desk)}`)
      // the quote is a draft again (someone revised it): the next save takes the refused edit with it
      sql(`update quotes set status = 'Draft' where id = '${DRAFT}'`)
      await desk.getByLabel('Title', { exact: true }).first().fill('Whole-home renovation — K1 lands')
      ok(await until(stateOf, (s) => s === 'saved', 6000) === 'saved', 'the next save lands: "Saved …" — the refusal cleared')
      ok(qcol(DRAFT, 'title') === 'Whole-home renovation — K1 lands' && qcol(DRAFT, 'site_address') === '12 Refused Road, K1', 'the refused edit rode with it — both on the record', `${qcol(DRAFT, 'title')} · ${qcol(DRAFT, 'site_address')}`)
    })
    await step('A2 · an Items cell: a quote archived since the page opened — kept as typed, no reload, never retried', async () => {
      await openItems()
      const box = await qtyBox(FIRST_LINE)
      const was = Number(icol(FIRST_LINE, 'qty'))
      sql(`update quotes set archived_at = strftime('%s','now') where id = '${DRAFT}'`)
      const n0 = posted.length
      await box.click(); await box.fill(String(was + 3)); await box.press('Enter')
      ok(await until(stateOf, (s) => s === 'refused', 5000) === 'refused', 'the state is "refused"', await stateOf())
      ok((await said(savedLoc())) === 'Not saved — this quote is archived', '"Not saved — this quote is archived"', await words(savedLoc()))
      await desk.waitForTimeout(6500)
      const now = await (await qtyBox(FIRST_LINE)).inputValue()
      ok(Number(now) === was + 3, 'the cell keeps what was typed — no reload put the stored value back', `${now} (stored ${was})`)
      ok(Number(icol(FIRST_LINE, 'qty')) === was, 'nothing reached the record')
      ok(posted.length - n0 <= 1, 'never retried', `${posted.length - n0} writes`)
      ok(/Couldn’t save the item — this quote is archived/.test(await snack(desk)), 'the snackbar said the rule', await snack(desk))
      await shot(desk, 'a2-refused-cell')
      // unarchived (someone put it back): the line's next edit lands, the refusal clears
      sql(`update quotes set archived_at = null where id = '${DRAFT}'`)
      const box2 = await qtyBox(FIRST_LINE)
      await box2.click(); await box2.fill(String(was + 4)); await box2.press('Enter')
      ok(await until(stateOf, (s) => s === 'saved', 6000) === 'saved', 'the next edit lands: "Saved …"')
      ok(Number(await until(() => icol(FIRST_LINE, 'qty'), (v) => Number(v) === was + 4)) === was + 4, 'and on the record')
    })
    await step('A3 · Terms: a quote deleted since the page opened — kept on the screen, Not saved — <the rule>', async () => {
      await go(desk, `/quotes/${DRAFT}?section=terms`, 1500)
      const editor = desk.locator('#section-terms [contenteditable="true"]').first()
      await editor.scrollIntoViewIfNeeded()
      const terms0 = qcol(DRAFT, 'terms_html')
      sql(`update quotes set deleted_at = strftime('%s','now') where id = '${DRAFT}'`)
      await editor.click(); await desk.keyboard.press('End'); await desk.keyboard.type(' K1 words.')
      ok(await until(stateOf, (s) => s === 'refused', 6000) === 'refused', 'the state is "refused"', await stateOf())
      ok((await said(savedLoc())) === `Not saved — ${DELETED_RULE.replace(/^./, (c) => c.toLowerCase())}`, '"Not saved — this quote was deleted since it was opened"', await words(savedLoc()))
      ok((await editor.innerText()).includes('K1 words.'), 'the words stay on the screen')
      ok(qcol(DRAFT, 'terms_html') === terms0, 'nothing reached the record')
      sql(`update quotes set deleted_at = null where id = '${DRAFT}'`)
    })
    await step('A4 · a network failure still retries: "Not saved — retrying", then it lands', async () => {
      await go(desk, `/quotes/${DRAFT}?section=general`)
      mood = 'fail'
      await desk.getByLabel('Project ref', { exact: true }).first().fill('K1-RETRY')
      ok(await until(stateOf, (s) => s === 'failed', 5000) === 'failed' && (await said(savedLoc())) === 'Not saved — retrying', '"Not saved — retrying"', await words(savedLoc()))
      mood = 'pass'
      ok(await until(stateOf, (s) => s === 'saved', 8000) === 'saved' && qcol(DRAFT, 'project_ref') === 'K1-RETRY', 'the retry lands')
    })
    await step('A5 · every editor save answers { error: <the rule> } — never a throw — for a quote gone, archived or out of reach', async () => {
      const gone = await call(QA, 'saveQuoteGeneral', `/quotes/${DRAFT}`, [RANDOM, { title: 'x' }])
      ok(gone.status === 200 && errorOf(gone) === DELETED_RULE, 'saveQuoteGeneral · a quote deleted for good: answered, not thrown', `${gone.status} ${gone.value}`)
      const goneLine = await call(ITEMS, 'updateQuoteItem', `/quotes/${DRAFT}`, [RANDOM, { qty: 2 }])
      ok(goneLine.status === 200 && errorOf(goneLine) === LINE_GONE, 'updateQuoteItem · a line gone: answered', `${goneLine.status} ${goneLine.value}`)
      const goneText = await call(TEXT, 'saveQuoteText', `/quotes/${DRAFT}`, [RANDOM, 'terms', { html: '<p>x</p>' }])
      ok(goneText.status === 200 && errorOf(goneText) === DELETED_RULE, 'saveQuoteText · a quote gone: answered', `${goneText.status} ${goneText.value}`)
      sql(`update quotes set deleted_at = strftime('%s','now') where id = '${DRAFT}'`)
      ok(errorOf(await call(QA, 'saveQuoteGeneral', `/quotes/${DRAFT}`, [DRAFT, { title: 'x' }])) === DELETED_RULE, 'saveQuoteGeneral · in Deleted Quotes: the rule')
      ok(errorOf(await call(ITEMS, 'updateQuoteItem', `/quotes/${DRAFT}`, [FIRST_LINE, { collapsed: true }])) === DELETED_RULE, 'updateQuoteItem · even a fold, on a deleted quote: the rule')
      sql(`update quotes set deleted_at = null, archived_at = strftime('%s','now') where id = '${DRAFT}'`)
      const pay = one(`select id from quote_payments where quote_id = '${DRAFT}' limit 1`)
      for (const [f, n, a] of [[QA, 'saveQuoteGeneral', [DRAFT, { title: 'x' }]], [ITEMS, 'updateQuoteItem', [FIRST_LINE, { qty: 9 }]], [ITEMS, 'addQuoteItem', [DRAFT, {}]], [ITEMS, 'updateQuotePricing', [DRAFT, { gstEnabled: false }]], [TEXT, 'saveQuoteText', [DRAFT, 'notes', { html: '<p>x</p>' }]], [PAY, 'updateQuotePayment', [pay, { name: 'x' }]]]) {
        const r = await call(f, n, `/quotes/${DRAFT}`, a)
        ok(r.status === 200 && errorOf(r) === ARCHIVED_RULE, `${n} · archived: "${ARCHIVED_RULE}"`, `${r.status} ${r.value}`)
      }
      sql(`update quotes set archived_at = null where id = '${DRAFT}'`)
      // out of reach: Who sees leads → assigned; Sarah (a Designer, not on Olivia's lead)
      sql(`insert into settings (key, value, updated_at) values ('lead_visibility', '"assigned"', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
      as('sarah')
      for (const [f, n, a] of [[QA, 'saveQuoteGeneral', [DRAFT, { title: 'x' }]], [ITEMS, 'updateQuoteItem', [FIRST_LINE, { qty: 9 }]], [TEXT, 'saveQuoteText', [DRAFT, 'terms', { html: '<p>x</p>' }]]]) {
        const r = await call(f, n, `/quotes/${DRAFT}`, a)
        ok(r.status === 200 && errorOf(r) === REACH_RULE, `${n} · out of reach: "${REACH_RULE}"`, `${r.status} ${r.value}`)
      }
      as('dane')
      sql(`delete from settings where key = 'lead_visibility'`)
      ok(qcol(DRAFT, 'title') === 'Whole-home renovation — K1 lands', 'none of them wrote anything')
    })

    /* ─────────────── B · rbi1-12 ─────────────── */
    const LONG = 'Painting and decorative wall finishes, all rooms'   // 48 characters — a 1.0 name, longer than a new one may be
    await step('B1 · Rename trade on this quote: a 48-character name opens whole, counts, saves shorter, refuses longer', async () => {
      ok(LONG.length > 40 && LONG.length <= 60, `the long name is ${LONG.length} characters`)
      const painted = sql(`select id from quote_items where quote_id = '${DRAFT}' and category = 'Painting'`).split('\n').filter(Boolean)
      ok(painted.length > 0, 'the draft has Painting lines', `${painted.length}`)
      sql(`update quote_items set category = '${LONG}' where quote_id = '${DRAFT}' and category = 'Painting'`)
      sql(`update quotes set items_view = 'category' where id = '${DRAFT}'`)
      await openItems()
      const bucket = desk.locator(`#section-items [data-bucket="${LONG}"]`).first()
      await bucket.scrollIntoViewIfNeeded(); await bucket.hover()
      await bucket.getByRole('button', { name: `More options for ${LONG}` }).click(); await desk.getByTestId('bucket-menu').waitFor(); await desk.waitForTimeout(250)
      await desk.getByTestId('bucket-rename').click(); await desk.getByTestId('rename-trade-dialog').waitFor(); await desk.waitForTimeout(300)
      const dlg = desk.getByTestId('rename-trade-dialog')
      const field = dlg.getByLabel('Trade name').first()
      ok(await field.inputValue() === LONG, 'Rename opens with the whole name — never cut short', await field.inputValue())
      ok(new RegExp(`${LONG.length} of ${LONG.length} characters`).test(await words(dlg)), `its count: "${LONG.length} of ${LONG.length} characters"`, await words(dlg))
      ok(!/takes up to 40/.test(await words(dlg)), 'no refusal on open')
      await shot(desk, 'b1-rename-long')
      await field.fill(`${LONG} extra`)
      await desk.waitForTimeout(200)
      ok(new RegExp(`this one can stay at ${LONG.length}, but no longer`).test(await words(dlg)) && await desk.getByTestId('rename-trade-save').isDisabled(), 'longer than it is: said under the field, Save waits', await words(dlg))
      const shorter = 'Painting and decorative wall finishes'
      await field.fill(shorter)
      ok(await desk.getByTestId('rename-trade-save').isEnabled(), 'shorter: Save is live')
      await desk.getByTestId('rename-trade-save').click()
      ok(/Renamed to “Painting and decorative wall finishes”/.test(await until(() => snack(desk), (t) => /Renamed/.test(t))), 'saved: "Renamed to …"')
      ok(Number(await until(() => one(`select count(*) from quote_items where quote_id = '${DRAFT}' and category = '${shorter}'`), (v) => Number(v) === painted.length)) === painted.length, 'the lines carry the shorter name')
      // the server: within its own length — and a new name still 40
      sql(`update quote_items set category = '${LONG}' where quote_id = '${DRAFT}' and category = '${shorter}'`)
      const longer = await call(ITEMS, 'renameQuoteTrade', `/quotes/${DRAFT}`, [DRAFT, { from: LONG, to: `${LONG} xx` }])
      ok(/can stay at 48, but no longer/.test(errorOf(longer)), 'renameQuoteTrade · longer than the name it has: refused with the rule', longer.value)
      const same = await call(ITEMS, 'renameQuoteTrade', `/quotes/${DRAFT}`, [DRAFT, { from: LONG, to: LONG.toUpperCase() }])
      ok(!errorOf(same), 'renameQuoteTrade · the same length (re-cased): saved', same.value)
      sql(`update quote_items set category = 'Carpentry' where quote_id = '${DRAFT}' and category = 'Carpentry'`)
      const fresh = await call(ITEMS, 'renameQuoteTrade', `/quotes/${DRAFT}`, [DRAFT, { from: 'Carpentry', to: 'Carpentry, built-in wardrobes and cabinets!' }])
      ok(errorOf(fresh) === 'A trade’s name takes up to 40 characters', 'a 40-or-shorter trade renamed past 40: refused — new names stay at 40', fresh.value)
    })
    await step('B2 · Settings › Trades: a 45-character trade opens whole, counts, saves shorter; the server keeps its length', async () => {
      const T45 = 'Electrical works, lighting points and sockets'
      ok(T45.length === 45, `the trade is ${T45.length} characters`)
      const trades0 = one(`select value from settings where key = 'trades'`)
      const list = trades0 ? JSON.parse(trades0) : JSON.parse(one(`select '[]'`))
      const next = [...(Array.isArray(list) && list.length ? list : ['Carpentry', 'Painting']), T45]
      sql(`insert into settings (key, value, updated_at) values ('trades', '${JSON.stringify(next).replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
      await go(desk, '/settings?section=quotes#trades', 1500)   // (the sales demo 2026-12-01, a deliberate change) Settings' cards fold; an address with the card's id opens it
      const tr = desk.locator('[data-testid="trade"]', { hasText: T45 }).first()
      await tr.scrollIntoViewIfNeeded()
      await tr.getByRole('button', { name: T45 }).first().click(); await desk.waitForTimeout(500)
      const dlg = desk.locator('[role="dialog"]').last()
      const name = dlg.getByRole('textbox', { name: /^Name/ }).first()
      ok(await name.inputValue() === T45, 'the dialog holds the whole name', await name.inputValue())
      ok(await name.getAttribute('maxlength') === '45', 'the box takes no more than it has (maxlength 45)', await name.getAttribute('maxlength'))
      ok(/45 of 45 characters\./.test(await words(dlg)), 'its count leads the helper', await words(dlg))
      await shot(desk, 'b2-settings-trade-long')
      const short = 'Electrical works, lighting points'
      await name.fill(short)
      await dlg.getByRole('button', { name: 'Save' }).click()
      ok(new RegExp(`${T45} is now ${short}`).test(await until(() => snack(desk), (t) => /is now/.test(t))), 'saved: "… is now …"', await snack(desk))
      ok(JSON.parse(one(`select value from settings where key = 'trades'`)).includes(short), 'Settings keeps the shorter name')
      const back = await call(SET, 'renameTrade', '/settings', [short, T45])
      ok(back.status !== 200, 'renameTrade · past the name it has now (33 → 45): refused', `${back.status}`)
      const t2 = await call(SET, 'renameTrade', '/settings', [short, 'Electrical works'])
      ok(t2.status === 200 && JSON.parse(one(`select value from settings where key = 'trades'`)).includes('Electrical works'), 'renameTrade · shorter: saved')
    })

    /* ─────────────── C · rbi2-7 ─────────────── */
    await step('C · Update this line for a member who doesn’t see costs: the answer, the pages and the snackbar carry no cost or markup', async () => {
      // the Owner switches Designers off — the house action (Settings › Roles & access › Who sees costs and margins)
      await go(desk, '/settings?section=studio', 1500)
      const sw = desk.getByRole('switch', { name: 'Designers see costs and margins' })
      if (await sw.isChecked()) { await sw.locator('xpath=ancestor::label[1]').click().catch(async () => { await sw.click({ force: true }) }); await desk.waitForTimeout(1500) }
      ok(JSON.parse(one(`select value from settings where key = 'cost_visibility'`) || '{}').designer === false, 'Designers don’t see costs (kept through the house switch)')
      // the known figures — none of them a price anyone sees
      const COST = 777713, MARK = 22287, BOOK_COST = 654311, BOOK_MARK = 12347
      sql(`update quote_items set cost_minor = ${COST}, markup_minor = ${MARK}, markup_pct = null, markup_from = 'own', book_priced_at = strftime('%s','now') - 172800 where id = '${VINYL}'`)
      sql(`update price_book_items set cost_minor = ${BOOK_COST}, markup_minor = ${BOOK_MARK}, markup_follows_trade = 0 where id = '${VINYL_BOOK}'`)
      sql(`insert into price_book_changes (id, item_id, kind, changes, note, by, at) values ('k1-change', '${VINYL_BOOK}', 'edited', '{"costMinor":[550,${BOOK_COST}]}', null, 'dane', strftime('%s','now') - 86400)`)
      as('sarah')
      const C = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
      const s = await C.newPage(); s.setDefaultTimeout(12000)
      s.on('pageerror', (e) => errors.push(`sarah: ${e.message}`))
      const bodies = []
      s.on('response', async (r) => { try { const q = r.request(); if (q.method() === 'POST' && q.headers()['next-action']) bodies.push({ id: q.headers()['next-action'], body: await r.text() }) } catch { /* closed */ } })
      const figures = [COST, MARK, BOOK_COST, BOOK_MARK]
      const leaks = (t) => figures.filter((f) => new RegExp(`(^|[^0-9])${f}([^0-9]|$)`).test(t)).concat(/costMinor\\?":\s*[1-9]/.test(t) ? ['costMinor>0'] : [], /cost2Minor\\?":\s*[1-9]/.test(t) ? ['cost2Minor>0'] : [], /markupPct\\?":\s*[0-9]/.test(t) ? ['markupPct'] : [])
      await openItems(s)
      ok(leaks(await s.content()).length === 0, 'the editor as Sarah carries none of the figures', leaks(await s.content()).join(','))
      const r = row(VINYL, s); await r.scrollIntoViewIfNeeded(); await r.hover()
      await r.getByRole('button', { name: /^More options for/ }).click(); await s.waitForTimeout(350)
      await s.locator('[data-om-menu]').last().getByTestId('row-edit-all').click(); await s.waitForTimeout(700)
      ok(await s.getByTestId('line-book-moved').count() === 1, 'the drawer says the book’s price changed — Update this line')
      const n0 = bodies.length
      await s.getByTestId('line-book-update').click()
      const sk = await until(() => snack(s), (t) => /takes the Price book’s price/.test(t))
      ok(/takes the Price book’s price now/.test(sk), 'the snackbar: “… takes the Price book’s price now”', sk)
      await s.waitForTimeout(1500)
      ok(leaks(sk).length === 0 && !/S\$|\d{3,}/.test(sk.replace(/Undo/g, '')), 'the snackbar carries no figure', sk)
      const take = bodies.slice(n0).find((b) => b.id === actionId(ITEMS, 'takeBookPrice'))
      const answer = take ? readFlight(take.body) : null
      console.log('    takeBookPrice answered:', JSON.stringify(answer))
      ok(!!answer && Object.keys(answer).sort().join(',') === 'amount2Minor,amountMinor,updatedAt' || (!!answer && Object.keys(answer).sort().join(',') === 'amountMinor,updatedAt'), 'takeBookPrice answers { updatedAt, amountMinor, amount2Minor } only', JSON.stringify(answer))
      ok(!!answer && answer.amountMinor === Number(qcol(DRAFT, 'amount_minor')), '…amountMinor is the quote’s own total — the client’s figure', `${answer?.amountMinor} · ${qcol(DRAFT, 'amount_minor')}`)
      const after = bodies.slice(n0)
      ok(after.length > 0 && after.every((b) => leaks(b.body).length === 0), `no response body after the press carries a cost or a markup (${after.length} read, the page’s refreshed data among them)`, after.map((b) => leaks(b.body).join('+')).filter(Boolean).join(' | '))
      ok(Number(icol(VINYL, 'cost_minor')) === BOOK_COST, 'the server wrote the book’s real cost (the record, not the page)')
      await openItems(s)
      ok(leaks(await s.content()).length === 0, 'the reloaded editor carries none of them either', leaks(await s.content()).join(','))
      await shot(s, 'c-no-cost-after-update')
      await C.close()
      as('dane')
    })

    /* ─────────────── D · c6p ─────────────── */
    await step('D1 · a signed quote’s payment schedule reads only — the lock line, the preset resting with the rule', async () => {
      await go(desk, `/quotes/${SIGNED}?section=payment`, 1600)
      const sec = desk.locator('#section-payment')
      await sec.scrollIntoViewIfNeeded()
      const ryan = firstOf(SIGNED)
      ok((await words(sec.getByTestId('lock-line-payments'))) === `lock Signed — the payments stay as ${ryan} signed them. To change them, revise. Revise — new version`, 'the lock line: "Signed — the payments stay as Ryan signed them. To change them, revise."', await words(sec.getByTestId('lock-line-payments')))
      ok(await sec.getByTestId('payment-preset').isDisabled(), 'the preset rests')
      await sec.getByTestId('payment-preset-agreed').hover(); await desk.waitForTimeout(600)
      ok((await words(desk.locator('[role="tooltip"]'))) === SIGNED_RULE, 'its reason in the house tooltip', await words(desk.locator('[role="tooltip"]')))
      ok(await sec.getByRole('button', { name: 'Add a payment' }).count() === 0, 'no Add a payment')
      ok(await sec.locator('[role="row"]').getByRole('button', { name: /^Drag to reorder/ }).count() === 0 && await sec.getByRole('button', { name: /^Remove / }).count() === 0, 'no drag handles on the rows, no remove')
      ok(await sec.locator('[role="row"] button:not([disabled])').count() === 0, 'every cell rests')
      await shot(desk, 'd1-signed-schedule')
      await go(desk, `/quotes/${WITH_CLIENT}?section=payment`, 1600)
      const w = desk.locator('#section-payment')
      ok(await w.getByTestId('lock-line-payments').count() === 0 && await w.getByTestId('payment-preset').isEnabled(), 'With client still edits its schedule')
    })
    await step('D2 · the server refuses every schedule write on a signed or confirmed quote', async () => {
      const hash0 = sql(`select group_concat(id || name || pct || ifnull(fixed_minor,''), '|') from (select * from quote_payments where quote_id = '${SIGNED}' order by position)`)
      const row0 = one(`select id from quote_payments where quote_id = '${SIGNED}' order by position limit 1`)
      const ids = sql(`select id from quote_payments where quote_id = '${SIGNED}' order by position desc`).split('\n')
      for (const [f, n, a] of [[PAY, 'updateQuotePayment', [row0, { name: 'Changed' }]], [PAY, 'replaceQuotePayments', [SIGNED, []]], [PAY, 'createQuotePayment', [SIGNED, { name: 'x', description: null, pct: 1, dueKind: 'estimate', dueAt: null }]], [PAY, 'deleteQuotePayment', [row0]], [PAY, 'reorderQuotePayments', [SIGNED, ids]], [PAYC, 'applyPaymentSplit', [SIGNED, 'default', 'pick']]]) {
        const r = await call(f, n, `/quotes/${SIGNED}`, a)
        ok(errorOf(r) === SIGNED_RULE, `${n}: "${SIGNED_RULE}"`, r.value)
      }
      ok(sql(`select group_concat(id || name || pct || ifnull(fixed_minor,''), '|') from (select * from quote_payments where quote_id = '${SIGNED}' order by position)`) === hash0, 'the signed schedule is as it was')
      sql(`update quotes set status = 'Confirmed' where id = '${WITH_CLIENT}'`)
      const wrow = one(`select id from quote_payments where quote_id = '${WITH_CLIENT}' order by position limit 1`)
      ok(errorOf(await call(PAY, 'updateQuotePayment', `/quotes/${WITH_CLIENT}`, [wrow, { name: 'Changed' }])) === CONFIRMED_RULE, `a confirmed quote: "${CONFIRMED_RULE}"`)
      sql(`update quotes set status = 'Sent to Client' where id = '${WITH_CLIENT}'`)
      ok(!errorOf(await call(PAY, 'updateQuotePayment', `/quotes/${WITH_CLIENT}`, [wrow, { description: 'K1 — still edits' }])), 'With client: the write lands')
    })

    /* ─────────────── E · c8 ─────────────── */
    const waiting = () => {
      sql(`update quotes set status = 'Sent for Approval', approved_at = null, approved_by = null, submitted_by = 'sarah', submitted_at = strftime('%s','now') - 3600, approver_id = null, submit_note = 'Please check the carpentry' where id = '${APPROVED}'`)
      sql(`delete from notifications where quote_id = '${APPROVED}' and kind in ('quote_approval', 'quote_approved')`)
      sql(`insert into notifications (id, member_id, kind, title, href, quote_id, lead_id, channels, created_at) values ('k1-appr-james', 'james', 'quote_approval', 'Quote OM-10006 needs your approval', '/quotes/${APPROVED}', '${APPROVED}', '${leadOf(APPROVED)}', 'in_app', strftime('%s','now') - 3600), ('k1-appr-huimin', 'huimin', 'quote_approval', 'Quote OM-10006 needs your approval', '/quotes/${APPROVED}', '${APPROVED}', '${leadOf(APPROVED)}', 'in_app', strftime('%s','now') - 3600)`)
    }
    await step('E1 · the approval bar: one press, "Quote approved" with Undo — back to Waiting for approval as it was', async () => {
      waiting()
      await go(desk, `/quotes/${APPROVED}`, 1500)
      await desk.getByRole('button', { name: 'Approve', exact: true }).first().click()
      const sk = await until(() => snack(desk), (t) => /Quote approved/.test(t))
      ok(new RegExp(`Quote approved — ${one(`select name from members where id = 'sarah'`)} can send it to the client`).test(sk) && /Undo/.test(sk), 'one press: "Quote approved — Sarah can send it to the client" · Undo', sk)   // (the sales demo 2026-12-01, a deliberate change) the member's name carries a surname now
      ok(await until(() => qcol(APPROVED, 'status'), (v) => v === 'Approved') === 'Approved' && qcol(APPROVED, 'approved_by') === 'dane', 'approved, by Dane')
      ok(qcol(APPROVED, 'approved_at') !== '' && one(`select ifnull(read_at, '') from notifications where id = 'k1-appr-james'`) !== '' && Number(one(`select count(*) from notifications where quote_id = '${APPROVED}' and kind = 'quote_approved'`)) === 1, 'the others’ rows settled; Sarah hears it')
      await shot(desk, 'e1-approved-undo', { clip: { x: 0, y: 724, width: 1440, height: 300 } })
      await desk.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).last().click()
      ok(/It waits for approval again/.test(await until(() => snack(desk), (t) => /waits for approval again/.test(t))), 'Undo: "It waits for approval again"')
      ok(await until(() => qcol(APPROVED, 'status'), (v) => v === 'Sent for Approval') === 'Sent for Approval', 'back to Waiting for approval')
      ok(qcol(APPROVED, 'approved_at') === '' && qcol(APPROVED, 'approved_by') === '', 'the approval’s stamps go')
      ok(qcol(APPROVED, 'submitted_by') === 'sarah' && qcol(APPROVED, 'submit_note') === 'Please check the carpentry', 'who sent it and the note stay as they were')
      ok(one(`select ifnull(read_at, '') from notifications where id = 'k1-appr-james'`) === '' && one(`select ifnull(read_at, '') from notifications where id = 'k1-appr-huimin'`) === '', 'the approvers’ rows are open again')
      ok(Number(one(`select count(*) from notifications where quote_id = '${APPROVED}' and kind = 'quote_approved'`)) === 0, 'Sarah’s “approved” row is gone')
      ok(await desk.getByRole('button', { name: 'Approve', exact: true }).first().isVisible(), 'the approval bar is back')
    })
    await step('E2 · Undo is refused once the quote moved on, or by anyone but who approved it', async () => {
      waiting()
      const a = await call(QA, 'approveQuote', `/quotes/${APPROVED}`, [APPROVED])
      const undo = a.result?.undo
      ok(!!undo && typeof undo.at === 'number' && Array.isArray(undo.settled), 'approveQuote answers its Undo', a.value)
      as('james')
      ok(errorOf(await call(QA, 'undoApproveQuote', `/quotes/${APPROVED}`, [APPROVED, undo])) === 'Only whoever approved it takes the approval back', 'another member: refused with the rule')
      as('dane')
      sql(`update quotes set status = 'Sent to Client' where id = '${APPROVED}'`)
      const r = await call(QA, 'undoApproveQuote', `/quotes/${APPROVED}`, [APPROVED, undo])
      ok(errorOf(r) === 'It has moved on since — it is With client now', 'sent since: "It has moved on since — it is With client now"', r.value)
      ok(qcol(APPROVED, 'status') === 'Sent to Client', 'nothing moved back')
    })
    await step('E3 · the Dashboard’s Approve takes Undo too', async () => {
      waiting()
      await go(desk, '/dashboard', 2000)
      const title = desk.getByText('OM-10006 is waiting for your approval', { exact: true })
      if (!(await title.count())) { await desk.getByTestId('needs-more').first().click().catch(() => {}); await desk.waitForTimeout(800) }
      /* the row: the nearest block holding the title and its Approve */
      const rowL = desk.locator('div').filter({ has: desk.getByText('OM-10006 is waiting for your approval', { exact: true }) }).filter({ has: desk.getByTestId('need-approve') }).last()
      const n = await rowL.count()
      ok(n > 0, 'the waiting quote is a row on Needs your attention', `${n}`)
      if (n) {
        await rowL.getByTestId('need-approve').first().click()
        const sk = await until(() => snack(desk), (t) => /Quote approved/.test(t))
        ok(/Quote approved/.test(sk) && /Undo/.test(sk), 'its Approve: "Quote approved" · Undo', sk)
        await desk.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).last().click()
        ok(await until(() => qcol(APPROVED, 'status'), (v) => v === 'Sent for Approval') === 'Sent for Approval', 'Undo: waiting for approval again')
      }
    })

    /* ─────────────── F · c9 ─────────────── */
    await step('F1 · the editor’s ⋮: a signed quote offers Archive, not Delete; a draft keeps Delete', async () => {
      await go(desk, `/quotes/${SIGNED}`, 1300)
      await desk.getByRole('button', { name: 'More options' }).first().click(); await desk.waitForTimeout(350)
      let rows = await menuRows(desk)
      ok(rows.includes('Archive') && !rows.some((r) => /^Delete/.test(r)), 'signed: Archive, no Delete', rows.join(' | '))
      await desk.keyboard.press('Escape')
      await go(desk, `/quotes/${DRAFT}`, 1300)
      await desk.getByRole('button', { name: 'More options' }).first().click(); await desk.waitForTimeout(350)
      rows = await menuRows(desk)
      ok(rows.includes('Archive') && rows.some((r) => /^Delete/.test(r)), 'draft: Archive and Delete', rows.join(' | '))
      await desk.keyboard.press('Escape')
    })
    await step('F2 · Tools › Quotes: the rows and the bulk bar', async () => {
      await go(desk, '/quotes', 1500)
      const rowOf = (num) => desk.locator('[role="row"]', { hasText: num }).first()
      const kebabOf = async (num) => { const r = rowOf(num); await r.scrollIntoViewIfNeeded(); await r.hover(); await r.getByRole('button', { name: /^More actions for/ }).click(); await desk.waitForTimeout(350) }
      await kebabOf('OM-10004')
      let rows = await menuRows(desk)
      ok(rows.includes('Archive') && !rows.some((r) => /^Delete/.test(r)), 'a signed row: Archive, no Delete', rows.join(' | '))
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(200)
      await kebabOf('OM-10001')
      rows = await menuRows(desk)
      ok(rows.some((r) => /^Delete/.test(r)), 'a draft row keeps Delete', rows.join(' | '))
      await desk.keyboard.press('Escape'); await desk.waitForTimeout(200)
      const box = (q) => rowOf(one(`select number from quotes where id = '${q}'`)).getByRole('checkbox').first()
      const tick = async (q) => { await box(q).check({ force: true }); await desk.waitForTimeout(250) }
      await tick(SIGNED)
      const bar = desk.locator('[class*="bulk"]').filter({ hasText: 'selected' }).last()
      const barWords = async () => (await desk.locator('body').innerText()).includes('Archive')
      const barButtons = async () => (await desk.locator('button').allInnerTexts()).map((t) => t.trim())
      let bb = await barButtons()
      ok(bb.includes('Archive') && !bb.includes('Delete'), 'one signed quote ticked: the bar offers Archive, not Delete', bb.filter((t) => /Archive|Delete/.test(t)).join(' · '))
      await tick(DRAFT)
      bb = await barButtons()
      ok(bb.includes('Archive') && bb.includes('Delete'), 'a signed and a draft: Archive and Delete', bb.filter((t) => /Archive|Delete/.test(t)).join(' · '))
      await shot(desk, 'f2-bulk-bar')
      await box(DRAFT).uncheck({ force: true }); await desk.waitForTimeout(250)
      await desk.getByRole('button', { name: 'Archive', exact: true }).last().click()
      ok(/Quote archived/.test(await until(() => snack(desk), (t) => /archived/.test(t))), 'Archive: "Quote archived" · Undo')
      ok(await until(() => qcol(SIGNED, 'archived_at'), (v) => v !== '') !== '', 'archived on the record')
      await desk.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).last().click()
      ok(await until(() => qcol(SIGNED, 'archived_at'), (v) => v === '') === '', 'Undo puts it back')
      void bar; void barWords
    })
    await step('F3 · the lead’s Quotes tab and the server', async () => {
      await go(desk, `/leads/${leadOf(SIGNED)}/quotes`, 1500)
      const r = desk.locator('[role="row"]', { hasText: 'OM-10004' }).first()
      await r.hover(); await r.getByRole('button', { name: /^More actions for/ }).click(); await desk.waitForTimeout(350)
      const rows = await menuRows(desk)
      ok(rows.includes('Archive') && !rows.some((x) => /^Delete/.test(x)), 'the lead’s tab: Archive, no Delete', rows.join(' | '))
      await desk.keyboard.press('Escape')
      const d = await call(LQA, 'deleteQuotes', `/leads/${leadOf(SIGNED)}/quotes`, [[SIGNED]])
      ok(d.result?.deleted === 0 && errorOf(d) === 'A signed quote holds the client’s signature — archive it instead', 'deleteQuotes · a signed quote: kept, with the rule', d.value)
      ok(qcol(SIGNED, 'deleted_at') === '', 'it isn’t in Deleted Quotes')
    })
    await step('F4 · 390 touch: the Quote screen’s ⋮ on a signed quote — Archive, no Delete', async () => {
      const P = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const p = await P.newPage()
      await go(p, `/quotes/${SIGNED}`, 1500)
      await p.getByRole('button', { name: 'More options' }).first().tap(); await p.waitForTimeout(500)
      const rows = (await p.getByRole('menuitem').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim())
      ok(rows.includes('Archive') && !rows.some((x) => /^Delete/.test(x)), '390: Archive, no Delete', rows.join(' | '))
      await shot(p, 'f4-390-menu')
      // and the payment schedule reads only there too
      await go(p, `/quotes/${SIGNED}?edit=payment`, 1500)
      ok(await p.getByTestId('lock-line-payments').count() === 1 && await p.getByRole('button', { name: 'Add a payment' }).count() === 0, '390: the schedule’s lock line, nothing to add')
      ok(!(await sideways(p)), '390: nothing scrolls sideways')
      await shot(p, 'd-390-schedule')
      await P.close()
    })

    /* ─────────────── G · c5 ─────────────── */
    await step('G · Issued by: This quote only · Switch all — a signed quote keeps its own', async () => {
      const brand = JSON.parse(one(`select value from settings where key = 'brand'`))
      brand.details.entities = [...brand.details.entities, { name: 'Beta Design Pte Ltd', id: 'beta', gstRegistered: true }]
      sql(`update settings set value = '${JSON.stringify(brand).replace(/'/g, "''")}' where key = 'brand'`)
      const c1 = (await call(LQA, 'duplicateQuote', `/quotes/${DRAFT}`, [DRAFT])).result
      const c2 = (await call(LQA, 'duplicateQuote', `/quotes/${DRAFT}`, [DRAFT])).result
      ok(typeof c1 === 'string' && typeof c2 === 'string', 'two more quotes on Olivia’s lead', `${c1} ${c2}`)
      sql(`update quotes set status = 'Signed', signed_at = strftime('%s','now') where id = '${c2}'`)
      await openItems()
      const pick = async (name) => {
        const f = desk.locator('#section-items').getByRole('combobox', { name: /Issued by/ }).first()
        await f.scrollIntoViewIfNeeded(); await f.click(); await desk.waitForTimeout(300)
        await desk.getByRole('option', { name }).first().click(); await desk.waitForTimeout(500)
      }
      await pick('Beta Design Pte Ltd')
      const ask = desk.getByTestId('entity-switch-ask')
      ok(await ask.isVisible(), 'the question opens')
      ok((await words(ask)) === 'Olivia’s lead has 1 other quote issued by Demo Studio Pte Ltd. Beta Design Pte Ltd will issue this one. Confirmed and signed quotes keep theirs.', 'its words name the lead, the entities and what keeps its own', await words(ask))
      ok((await words(desk.getByTestId('entity-switch-all'))) === 'Switch all 2' && (await words(desk.getByTestId('entity-switch-this'))) === 'This quote only', 'This quote only (the default) · Switch all 2')
      await shot(desk, 'g-entity-ask')
      await desk.getByTestId('entity-switch-all').click()
      ok(/2 quotes now issued by Beta Design Pte Ltd — 1 quote keeps its own/.test(await until(() => snack(desk), (t) => /now issued by/.test(t))), '"2 quotes now issued by Beta Design Pte Ltd — 1 quote keeps its own" · Undo', await snack(desk))
      ok(await until(() => qcol(c1, 'issuing_entity'), (v) => v === 'Beta Design Pte Ltd') === 'Beta Design Pte Ltd' && await until(() => qcol(DRAFT, 'issuing_entity'), (v) => v === 'Beta Design Pte Ltd') === 'Beta Design Pte Ltd', 'this quote and the other draft switched')
      ok(qcol(c2, 'issuing_entity') === '', 'the signed one keeps its own')
      await desk.locator('[role="status"][aria-live="polite"]').getByRole('button', { name: 'Undo' }).last().click()
      ok(await until(() => qcol(c1, 'issuing_entity'), (v) => v === '') === '' && await until(() => qcol(DRAFT, 'issuing_entity'), (v) => v === '') === '', 'Undo: both as they were')
      await desk.waitForTimeout(800)
      await pick('Beta Design Pte Ltd')
      await desk.getByTestId('entity-switch-this').click()
      ok(await until(() => qcol(DRAFT, 'issuing_entity'), (v) => v === 'Beta Design Pte Ltd') === 'Beta Design Pte Ltd' && qcol(c1, 'issuing_entity') === '', 'This quote only: just this one')
      await desk.waitForTimeout(800)
      await pick('Demo Studio Pte Ltd')
      ok(await desk.getByTestId('entity-switch-ask').count() === 0 || !(await desk.getByTestId('entity-switch-ask').isVisible()), 'back to the studio — the others already are: no question')
      ok(await until(() => qcol(DRAFT, 'issuing_entity'), (v) => v === '') === '', '…and it applies at once')
      /* 390 touch: Issued by sits in the Totals sheet — the question opens over it, its buttons on top */
      { const P = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await P.newPage()
        await go(p, `/quotes/${DRAFT}?edit=items`, 1800)
        await p.getByTestId('touch-adjust').first().tap().catch(() => {}); await p.waitForTimeout(700)
        const f = p.getByTestId('touch-adjust-body').getByRole('combobox', { name: /Issued by/ }).first()
        await f.tap(); await p.waitForTimeout(400); await p.getByRole('option', { name: 'Beta Design Pte Ltd' }).first().tap(); await p.waitForTimeout(700)
        const btn = p.getByTestId('entity-switch-this')
        ok(await btn.isVisible() && await btn.evaluate((el) => { const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!top && (el === top || el.contains(top)) }), '390: the question opens over the Totals sheet, its buttons on top')
        await shot(p, 'g-390-entity-ask')
        await btn.tap(); await p.waitForTimeout(800)
        ok(await until(() => qcol(DRAFT, 'issuing_entity'), (v) => v === 'Beta Design Pte Ltd') === 'Beta Design Pte Ltd' && qcol(c1, 'issuing_entity') === '', '390: This quote only — just this one')
        await P.close()
        sql(`update quotes set issuing_entity = null where id = '${DRAFT}'`) }
      const srv = await call(ITEMS, 'switchQuotesEntity', `/quotes/${DRAFT}`, [DRAFT, { to: 'Beta Design Pte Ltd', gstEnabled: true, ids: [c1, c2] }])
      ok(srv.result?.switched === 1 && srv.result?.kept === 1 && qcol(c2, 'issuing_entity') === '', 'the server moves the draft and keeps the signed one', srv.value)
    })

    /* ─────────────── H · rwd-c1 ─────────────── */
    await step('H · the hold line: a touch tablet drops the weekday, the desk keeps it', async () => {
      await go(desk, '/leads?view=list&scope=all', 1500)   // (the calm round 5 landing 2026-11-21, a deliberate change) an On Hold lead is under All leads (Open leads is the default)
      const deskLines = (await desk.getByTestId('hold-line').allInnerTexts()).map((t) => t.replace(/^On hold\s*/, '').trim())
      ok(deskLines.length > 0 && deskLines.every((t) => /^Till (Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{1,2} [A-Z][a-z]{2}( ’\d\d)?$/.test(t)), 'the desk: "Till Sun 22 Nov"', deskLines.join(' · '))   // (the consistency round 2026-11-25, a deliberate change) R1
      const T = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
      const t = await T.newPage()
      await go(t, '/leads?view=list&scope=all', 1500)   // (the calm round 5 landing 2026-11-21, a deliberate change) an On Hold lead is under All leads (Open leads is the default)
      const tabLines = (await t.getByTestId('hold-line').allInnerTexts()).map((x) => x.replace(/^On hold\s*/, '').trim())
      ok(tabLines.length > 0 && tabLines.every((x) => /^Till \d{1,2} [A-Z][a-z]{2}( ’\d\d)?$/.test(x)), 'a touch tablet: "Till 22 Nov"', tabLines.join(' · '))   // (the consistency round 2026-11-25, a deliberate change) R1
      const cut = await t.getByTestId('hold-line').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).length)
      ok(cut === 0, '…whole, never cut', `${cut}`)
      await shot(t, 'h-1024-hold-line')
      await T.close()
      const U = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      const u = await U.newPage()
      await go(u, '/leads?view=list&scope=all', 1500)   // (the calm round 5 landing 2026-11-21, a deliberate change) an On Hold lead is under All leads (Open leads is the default)
      const upLines = (await u.getByTestId('hold-line').allInnerTexts()).map((x) => x.replace(/^On hold\s*/, '').trim())
      ok(upLines.length > 0 && upLines.every((x) => /^Till \d{1,2} [A-Z][a-z]{2}( ’\d\d)?$/.test(x)), '768 upright touch: the short date too', upLines.join(' · '))   // (the consistency round 2026-11-25, a deliberate change) R1
      ok(!(await sideways(u)), '768: nothing scrolls sideways')
      await U.close()
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  } finally {
    await browser.close()
    const changed = putBack()
    unseedDraft(DRAFT, 'k1')
    console.log(`  (put back: ${changed.length ? changed.join(', ') : 'nothing changed'})`)
    ok(one(`select count(*) from stage_logs`) === STAGES0.logs && one(`select group_concat(stage) from (select stage from leads order by id)`) === STAGES0.leads, 'leads and stage logs as found')
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
