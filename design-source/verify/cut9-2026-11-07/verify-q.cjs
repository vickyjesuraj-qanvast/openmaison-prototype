// Cut 9 · Lane Q — Cut 8's three found items + the colours that drew nothing, built on Vicky's "all as recommended" (2026-11-07, REG-5370…). One block per item:
//  A · f1 the Status columns hold their longest word: Tools › Quotes and the lead's Quotes tab ("Waiting for approval"), Tools › Contracts and the lead's
//      Contracts tab ("Waiting for signature") — forced on the DB, at 1440 · 1280 · 1024 sideways (touch) · 768 upright (touch): the word and its chevron inside
//      the cell, nothing over the next column, head and rows on one track, a sideways page never; the ghost's column matches; the Total still on a 768's first
//      screen; Finance › Client payments (Invoices, Variation orders) · Costs › Supplier bills · a project's Payments (Invoices, Variation orders, Costs) ·
//      the Price book's Status · the Archived and Deleted sheets, each by its own longest word;
//  B · f2 a drag-fill over a part writes: part → part, line → part, part → line, across a section; the line's roll-up at once and on the record; a line built from
//      parts takes no price or cost, and that is said; a part never follows tiers, a line does; a run mixing lines and parts is one Undo step; Cmd+D and a
//      Shift-run's series alike; a word-printing line and a locked quote unchanged; Set a value's same gap; the paste's skip on a built-up line; Client qty /
//      GST on cost in a run; a run of S$ discounts; Cmd+D straight under a section; a member who doesn't see costs;
//  C · f3 the house sample without cost or markup for a member who doesn't see costs, in the page (HTML) and the response (RSC), on every reader; a member who sees
//      costs unchanged; the print the same for both;
//  D · the colours: what each rule draws now, and `npm run design:lint`'s new rule failing on a made-up token in a scratch tree.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: NODE_PATH=<repo>/node_modules node verify-q.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const crypto = require('crypto')
const { execSync, spawnSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3092'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `q-${process.pid}.sql`); fs.writeFileSync(f, text); execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 256 * 1024 * 1024 }); fs.unlinkSync(f) }
const json = (q) => { const o = execSync(`sqlite3 -cmd ".timeout 30000" -json "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return o ? JSON.parse(o) : [] }
const lit = (v) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const snackWords = (t) => t.replace(/\s*(Undo\s*)?close$/, '').trim()   // the house snackbar's action and its close glyph's word
const until = async (fn, test, ms = 9000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

/* the demo's records */
const OM1 = '39e4c832-bf4a-409e-bf41-bfc8d19b4340', OM4 = '1f598389-4008-4079-a956-5dff071fb708', OLIVIA = '2bc08444-0409-47c3-9675-0750977c5838', RYAN_P = 'e920e218-7c5b-4ff9-a27b-e62d73c99367', BEN = 'a3f655a3-c603-42b0-af12-2767a0500138'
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
seedDraft(OM1, 'q')
const lineOf = (q, name) => one(`select id from quote_items where quote_id = '${q}' and name = '${name}' limit 1`)
const TILES = lineOf(OM1, 'Bathroom tiles, supply and install'), PLUMB = lineOf(OM1, 'Plumbing works, kitchen and bathrooms'), GLASS = lineOf(OM1, 'Glass shower screen'), VANITY = lineOf(OM1, 'Bathroom vanity with basin')
const BEDROOMS = lineOf(OM1, 'Bedrooms'), WARDROBE = lineOf(OM1, 'Wardrobe, master bedroom'), P1 = 'q-part-1', P2 = 'q-part-2'
const col = (id, c) => one(`select ifnull(${c}, '') from quote_items where id = '${id}'`)
const num = (id, c) => Number(col(id, c))
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const DESK = { viewport: { width: 1440, height: 1024 } }, DESK1280 = { viewport: { width: 1280, height: 800 } }
const T1024 = { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }, T768 = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }, PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const SIZES = [['1440', DESK], ['1280', DESK1280], ['1024 touch', T1024], ['768 touch', T768]]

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

  const errors = []
  const browser = await chromium.launch()
  const open = async (o, grant) => { const ctx = await browser.newContext(o); if (grant) await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE }); const p = await ctx.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(e.message)); return p }
  const go = async (p, u, ms = 900) => { await p.goto(BASE + u, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(ms) }
  try {
    /* ── A · f1 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    const nowS = Math.floor(Date.now() / 1000)
    sql(`update quotes set status = 'Sent for Approval' where id = '${OM1}'`)
    sql(`update contracts set status = 'Sent to Client', sent_at = ${nowS} where status = 'Draft'`)
    /* the button and what it holds inside its cell, against the next column's content */
    const fits = (page, table, word) => page.evaluate(({ table, word }) => {
      const root = document.querySelector(table)
      const row = [...(root?.querySelectorAll('[role="row"]') ?? [])].find((r) => r.querySelector(`[role="cell"][data-col="status"] button[aria-haspopup="menu"]`)?.textContent.includes(word))
      if (!row) return { missing: true }
      const cell = row.querySelector('[role="cell"][data-col="status"]'), btn = cell.querySelector('button[aria-haspopup="menu"]')
      const chev = btn.querySelector('[class*="chev"]')
      const cb = cell.getBoundingClientRect(), br = btn.getBoundingClientRect(), ch = chev.getBoundingClientRect()
      const head = root.querySelector('[role="columnheader"][data-col="status"]').getBoundingClientRect()
      const cs = getComputedStyle(cell)
      const next = [...row.querySelectorAll('[role="cell"][data-col]')].filter((x) => x !== cell && x.getBoundingClientRect().left >= cb.right - 1 && x.getBoundingClientRect().width > 0).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0]
      const firstOf = (el) => { let left = Infinity; for (const e of el.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) left = Math.min(left, r.left) } return left }
      return { cell: cb.width, chevRight: ch.right, cellRight: cb.right, padRight: parseFloat(cs.paddingRight), clipped: btn.scrollWidth > btn.clientWidth + 1, headSame: Math.abs(head.left - cb.left) < 1 && Math.abs(head.width - cb.width) < 1, nextLeft: next ? firstOf(next) : null, nextKey: next?.dataset.col }
    }, { table, word })
    await step('A · f1 — the Status column holds its longest word (forced on the DB)', async () => {
      for (const [tag, o] of SIZES) {
        const p = await open(o)
        for (const [name, url, table, word] of [
          ['Tools › Quotes', '/quotes', '[data-cols="lead-quotes"]', 'Waiting for'],   // (r19 2026-12-03, a deliberate change) ASK-C: the mark reads "Waiting for you" / "Waiting for {first}" / "Waiting for approval" — the longest of them is the same stored word
          ['the lead’s Quotes tab', `/leads/${OLIVIA}/quotes`, '[data-cols="lead-quotes"]', 'Waiting for'],   // (r19 2026-12-03, a deliberate change) ASK-C
          ['Tools › Contracts', '/contracts', '[data-cols="lead-contracts"]', 'Waiting for signature'],
          ['the lead’s Contracts tab', `/leads/${OLIVIA}/contracts`, '[data-cols="lead-contracts"]', 'Waiting for signature'],
        ]) {
          await go(p, url)
          const f = await fits(p, table, word)
          if (f.missing) { ok(false, `${tag}: ${name} shows "${word}"`, JSON.stringify(f)); continue }
          ok(f.chevRight <= f.cellRight - Math.min(f.padRight, 8) && !f.clipped, `${tag}: ${name} — "${word}" and its chevron stay inside the cell (${Math.round(f.cell)})`, JSON.stringify(f))
          ok(f.nextLeft === null || f.chevRight < f.nextLeft, `${tag}: ${name} — nothing over the next column (${f.nextKey})`, JSON.stringify(f))
          ok(f.headSame, `${tag}: ${name} — head and row on one track`)
          ok(!(await sideways(p)), `${tag}: ${name} — the page never scrolls sideways`)
          if (tag === '1440' || tag === '768 touch') await shot(p, `f1-${name.includes('Tools') ? 'tools' : 'lead'}-${word.includes('approval') ? 'quotes' : 'contracts'}-${tag.split(' ')[0]}`)
        }
        await p.context().close()
      }
    })
    await step('A · f1 — a 768’s first screen keeps the amount; the ghost’s Status matches the table’s', async () => {
      const p = await open(T768)
      await go(p, '/quotes')
      const r = await p.evaluate(() => {
        const row = [...document.querySelectorAll('[data-cols="lead-quotes"] [role="row"]')].find((x) => x.querySelector('[role="cell"][data-col="total"]'))
        const total = row.querySelector('[role="cell"][data-col="total"]').getBoundingClientRect(), act = row.querySelector('[class*="actions"]')?.getBoundingClientRect()
        const text = document.createRange(); text.selectNodeContents(row.querySelector('[role="cell"][data-col="total"]'))
        return { totalTextRight: text.getBoundingClientRect().right, actionsLeft: act?.left ?? null }
      })
      ok(r.actionsLeft !== null && r.totalTextRight <= r.actionsLeft + 1, 'Tools › Quotes at 768: the Total stands on the first screen, clear of the frozen ⋮', JSON.stringify(r))
      await p.context().close()
      const src = fs.readFileSync(path.join(REPO, 'components/leads/detail/tab-ghosts.tsx'), 'utf8')
      const qt = fs.readFileSync(path.join(REPO, 'components/leads/quotes/quotes-table.tsx'), 'utf8'), ct = fs.readFileSync(path.join(REPO, 'components/leads/contracts/contracts-table.tsx'), 'utf8')
      ok(/key: 'status', label: 'Status', track: '204px'/.test(qt) && /\{ basis: 204, head: 46, cell: (56|\(r: number\) => \(\{ node:) /.test(src), 'the Quotes ghost draws Status at the table’s 204')   // (the calm Quotes list 2026-11-21, a deliberate change) its cell is the word and a chevron that rests at a desk — (Vicky's pending calls 2026-11-25, a deliberate change) 200 → 204: the chip "WAITING FOR APPROVAL" and its chevron
      ok(/key: 'status', label: 'Status', track: '208px'/.test(ct) && /\{ basis: 208, head: 46, cell: (56|\{ node: chipBone\(\d+\) \}) \}/.test(src), 'the Contracts ghost draws Status at the table’s 208')   // (Vicky's pending calls 2026-11-25, a deliberate change) 204 → 208: the chip "WAITING FOR SIGNATURE" and its chevron, drawn as a chip
    })
    await step('A · f1 — every other table with those pills, by its own longest word', async () => {
      /* a pill inside its cell, and the words inside the pill */
      const pillFits = (page, root, word) => page.evaluate(({ root, word }) => {
        const scope = document.querySelector(root)
        if (!scope) return { missing: 'table' }
        const cells = [...scope.querySelectorAll('[data-col]:not([role="columnheader"])')].filter((c) => c.getBoundingClientRect().width > 0)
        const cell = cells.find((c) => [...c.querySelectorAll('[class*="_tag_"]')].some((t) => t.textContent.toLowerCase().includes(word.toLowerCase())))
        if (!cell) return { missing: 'word', saw: cells.slice(0, 6).map((c) => c.textContent).join(' | ') }
        const tag = [...cell.querySelectorAll('[class*="_tag_"]')].find((e) => e.textContent.toLowerCase().includes(word.toLowerCase()))
        /* (r19 2026-12-03, a deliberate change — REG-8000 · 8335) an approval is the house ApprovalMark: a glyph, then its words — the words are measured
           alone, and they sit inside the pill's own box */
        const mark = tag.matches('[data-approval]')
        const label = mark ? ([...tag.querySelectorAll('*')].find((e) => e.children.length === 0 && /\S/.test(e.textContent) && !e.closest('[aria-hidden]')) ?? tag) : tag
        const r = document.createRange(); r.selectNodeContents(mark && label === tag ? [...tag.childNodes].filter((n) => n.nodeType === 3).pop() ?? tag : label)
        const cb = cell.getBoundingClientRect(), tb = tag.getBoundingClientRect(), tx = r.getBoundingClientRect()
        return { cell: Math.round(cb.width), pill: Math.round(tb.width), text: Math.round(tx.width), insideCell: tb.right <= cb.right + 0.5, textInPill: mark ? tx.left >= tb.left && tx.right <= tb.right - 4 : tx.width <= tb.width - 12 }
      }, { root, word })
      /* the longest of each: an invoice waiting, a bill waiting, a PO waiting, a VO approved */
      const INV = json(`select id, project_id from project_invoices where lower(status) = 'draft' limit 1`)[0]
      sql(`update project_invoices set submitted_at = ${nowS}, submitted_by = 'sarah' where id = '${INV.id}'`)
      const BILL = json(`select b.id, b.project_id from supplier_bills b where b.deleted_at is null and not exists (select 1 from payments_out v where v.bill_id = b.id) limit 1`)[0]
        ?? json(`select id, project_id from supplier_bills where deleted_at is null limit 1`)[0]
      if (BILL) sql(`update supplier_bills set approval_why = 'Over the order', approved_at = null where id = '${BILL.id}'`)
      const PO = json(`select id, project_id from purchase_orders where deleted_at is null limit 1`)[0]
      if (PO) sql(`update purchase_orders set status = 'draft', submitted_at = ${nowS}, submitted_by = 'sarah' where id = '${PO.id}'`)
      sql(`update quotes set status = 'Sent for Approval', declined_at = null where id = '06e186f7-cb3b-4518-ac6b-078c551a829d'`)   // Aisha's VO-1 waits
      for (const [tag, o] of SIZES) {
        const p = await open(o)
        await go(p, '/company/finance/money-in?kind=invoices')
        const a = await pillFits(p, '[data-testid="money-in-table-invoices"]', 'Waiting for approval')
        ok(a.insideCell && a.textInPill, `${tag}: Finance › Client payments › Invoices — the pill in its cell, its words in the pill`, JSON.stringify(a))
        if (tag === '768 touch') {
          await shot(p, 'f1-money-in-invoices-768')
          const fr = await p.evaluate(() => {
            const rows = [...document.querySelectorAll('[data-testid="money-in-table-invoices"] [role="row"]')].filter((r) => r.querySelector('[data-col="total"]') && r.querySelector('[data-col="next"]'))
            const out = rows.slice(1, 6).map((r) => { const g = document.createRange(); g.selectNodeContents(r.querySelector('[data-col="total"]')); return Math.round(r.querySelector('[data-col="next"]').getBoundingClientRect().left - g.getBoundingClientRect().right) })
            return out
          })
          ok(fr.length > 0 && fr.every((x) => x >= -1), '768 touch: Finance › Client payments — every Total stays clear of the frozen verb (P-18)', JSON.stringify(fr))
        }
        await go(p, '/company/finance/money-in?kind=variations')
        const b = await pillFits(p, '[data-testid="money-in-table-variations"]', 'Approved by the client')
        ok(b.insideCell && b.textInPill, `${tag}: Finance › Variation orders — "Approved by the client"`, JSON.stringify(b))
        const b2 = await pillFits(p, '[data-testid="money-in-table-variations"]', 'Waiting for approval')
        ok(b2.insideCell && b2.textInPill, `${tag}: Finance › Variation orders — "Waiting for approval"`, JSON.stringify(b2))
        if (BILL) {
          await go(p, '/company/finance/money-out?kind=bills')
          const c = await pillFits(p, 'body', 'Waiting for')   // (r19 2026-12-03, a deliberate change — REG-8000: the Owner reads "Waiting for you" where he approves)
          ok(c.insideCell && c.textInPill, `${tag}: Finance › Costs › Supplier bills`, JSON.stringify(c))
          if (tag === '768 touch' || tag === '1280') await shot(p, `f1-bills-${tag.split(' ')[0]}`)
        }
        if (PO) {
          await go(p, '/company/finance/money-out?kind=pos')
          const c2 = await pillFits(p, 'body', 'Waiting for approval')
          ok(c2.insideCell && c2.textInPill, `${tag}: Finance › Costs › Purchase orders`, JSON.stringify(c2))
        }
        await p.context().close()
      }
      /* a project's Payments: the Invoices view, Variation orders, Costs */
      for (const [tag, o] of SIZES) {
        const p = await open(o)
        await go(p, `/projects/${INV.project_id}/money`, 1300)
        const inv = await pillFits(p, 'body', 'Waiting for approval')
        ok(inv.insideCell && inv.textInPill, `${tag}: a project’s Client payments — a draft's "Waiting for approval"`, JSON.stringify(inv))
        if (tag === '768 touch') await shot(p, 'f1-project-payments-768')
        const seg = p.getByRole('radio', { name: 'Invoices', exact: true }).first()
        if (await seg.count()) {
          await seg.click({ force: true }).catch(() => {}); await p.waitForTimeout(500)
          const sent = await pillFits(p, 'body', 'Payment to confirm')
          if (!sent.missing) ok(sent.insideCell && sent.textInPill, `${tag}: a project’s Invoices view — "Payment to confirm"`, JSON.stringify(sent))
        }
        await go(p, `/projects/33c09261-bf04-4027-ad89-cae12a510f63/money`, 1300)
        const vo = await pillFits(p, '[data-testid="money-variations"]', 'Waiting for approval')
        if (!vo.missing) ok(vo.insideCell && vo.textInPill, `${tag}: a project’s Variation orders`, JSON.stringify(vo))
        if (PO) {
          await go(p, `/projects/${PO.project_id}/money`, 1300)
          const co = await pillFits(p, '[data-testid="project-costs"], body', 'Waiting for approval')
          ok(co.insideCell && co.textInPill, `${tag}: a project’s Costs`, JSON.stringify(co))
        }
        await p.context().close()
      }
      /* the Price book's Status words */
      sql(`update price_book_items set status = 'proposed', created_by = 'sarah' where id = '10994815-affe-49f1-a363-984f8de7a5f3'`)
      {
        const p = await open(DESK)
        await go(p, '/company/price-book', 1100)
        await p.evaluate(() => { try { localStorage.setItem('om.library.view', 'list') } catch {} })
        const list = p.getByRole('radio', { name: /list/i }).first()
        if (await list.count()) { await list.click({ force: true }); await p.waitForTimeout(500) }
        const w = await p.evaluate(() => {
          const c = [...document.querySelectorAll('[data-col="status"]:not([role="columnheader"])')].find((x) => x.textContent.includes('Waiting for approval'))
          if (!c) return null
          const s = [...c.querySelectorAll('span')].find((e) => e.children.length === 0 && e.textContent.includes('Waiting for approval'))
          return { sw: s.scrollWidth, cw: s.clientWidth, cell: c.getBoundingClientRect().width }
        })
        if (w) ok(w.sw <= w.cw + 1, `the Price book’s Status — "Waiting for approval" whole, not cut (${w.cell})`, JSON.stringify(w))
        else console.log('  · the Price book opened on its cards — the word is a chip there')
        await p.context().close()
      }
      /* the Archived and Deleted sheets */
      sql(`update quotes set status = 'Sent for Approval', archived_at = ${Date.now()} where number = 'OM-10006'`)
      sql(`update quotes set status = 'Sent for Approval', deleted_at = ${Date.now()} where number = 'OM-10007'`)
      for (const [tag, o] of [['1440', DESK], ['768 touch', T768]]) {
        const p = await open(o)
        await go(p, '/quotes')
        const more = p.getByRole('button', { name: /More options|More actions/ }).first()
        if (await more.count()) {
          await more.click(); await p.waitForTimeout(350)
          const row = p.getByRole('menuitem', { name: /Archived quotes/i }).first()
          if (await row.count()) {
            await row.click(); await p.waitForTimeout(900)
            const w = await p.evaluate(() => { const c = [...document.querySelectorAll('[role="cell"]')].find((x) => x.textContent.trim() === 'Waiting for approval'); if (!c) return null; const r = document.createRange(); r.selectNodeContents(c); return { over: r.getBoundingClientRect().right - c.getBoundingClientRect().right, sw: c.scrollWidth, cw: c.clientWidth } })
            ok(w && w.over <= 0.5, `${tag}: Archived quotes — the word inside its cell`, JSON.stringify(w))
            if (tag === '768 touch') await shot(p, 'f1-archived-quotes-768')
          }
        }
        await go(p, '/quotes')
        if (await more.count()) {
          await more.click(); await p.waitForTimeout(350)
          const row = p.getByRole('menuitem', { name: /Deleted quotes/i }).first()
          if (await row.count()) {
            await row.click(); await p.waitForTimeout(900)
            const w = await p.evaluate(() => { const c = [...document.querySelectorAll('[data-testid="deleted-quote"] [role="cell"]')].find((x) => x.textContent.trim() === 'Waiting for approval'); if (!c) return null; const r = document.createRange(); r.selectNodeContents(c); return { over: r.getBoundingClientRect().right - c.getBoundingClientRect().right } })
            ok(w && w.over <= 0.5, `${tag}: Deleted quotes — the word inside its cell`, JSON.stringify(w))
          }
        }
        await p.context().close()
      }
    })
    putBack()

    /* ── B · f2 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    const seedParts = () => {
      const t = Date.now()
      sql(`delete from quote_items where id in ('${P1}', '${P2}')`)
      sql(`insert into quote_items (id, quote_id, parent_id, kind, name, position, qty, unit, cost_minor, markup_minor, discount_pct, gst_pct, created_at, updated_at) select '${P1}', quote_id, '${PLUMB}', 'part', 'Copper pipe', 0, 2, 'pc', 1000, 500, 0, 9, ${t}, ${t} from quote_items where id = '${PLUMB}'`)
      sql(`insert into quote_items (id, quote_id, parent_id, kind, name, position, qty, unit, cost_minor, markup_minor, discount_pct, gst_pct, created_at, updated_at) select '${P2}', quote_id, '${PLUMB}', 'part', 'Mixer valve', 1, 3, 'lot', 2000, 1000, 0, 9, ${t}, ${t} from quote_items where id = '${PLUMB}'`)
      sql(`update quote_items set qty = 10, cost_minor = 5000, markup_minor = 2000, markup_pct = null, markup_from = 'own', discount_pct = 0, print_as = null, qty_ref = null, price_book_item_id = null where id = '${TILES}'`)
      sql(`update quote_items set qty = 1, cost_minor = 2500, markup_minor = 500, markup_pct = null, markup_from = 'own', qty_ref = null, price_book_item_id = null where id = '${PLUMB}'`)
      sql(`update quote_items set qty = 1, cost_minor = 700, markup_minor = 300, markup_pct = null, markup_from = 'own', qty_ref = null, print_as = null, price_book_item_id = null where id in ('${GLASS}', '${VANITY}', '${WARDROBE}')`)
      sql(`update quote_items set qty = 77 where id = '${BEDROOMS}'`)
      sql(`update quote_items set collapsed = 0 where quote_id = '${OM1}'`)   // every section and line open, as the fill needs its cells on screen
    }
    seedParts()
    const page = await open(DESK, true)
    const cell = (id, c) => page.locator(`[role="row"][data-item-id="${id}"] [data-col="${c}"]`).first()
    const box = (id, c) => cell(id, c).locator('[data-edit]').first()
    const reload = async () => { await go(page, `/quotes/${OM1}`, 500); await page.locator('[role="table"][aria-label="Quote items"]').first().waitFor({ timeout: 15000 }); await page.waitForTimeout(500) }
    const snack = async () => snackWords(await words(page.locator('[role="status"][aria-live="polite"]').last()))
    const focusBox = async (id, c) => { const b = box(id, c); await b.scrollIntoViewIfNeeded(); await b.click({ force: true }); await page.waitForTimeout(250) }
    const drag = async (from, to, c, { outline } = {}) => {
      await focusBox(from, c)
      const h = cell(from, c).locator('[data-fill-handle]')
      const hb = await h.boundingBox(), tb = await cell(to, c).boundingBox()
      await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down()
      await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 8 }); await page.waitForTimeout(200)
      const marks = outline ? await page.locator(`[role="row"][data-item-id] [data-col="${c}"][data-fill]`).evaluateAll((cs) => cs.map((x) => x.closest('[role="row"]').dataset.itemId)) : null
      await page.mouse.up(); await page.waitForTimeout(120)
      return marks
    }
    const settled = async (id, c, want) => until(() => num(id, c), (v) => v === want)

    await step('B · f2 — part → part: the line’s roll-up at once and on the record', async () => {
      await reload()
      ok(await page.locator(`[role="row"][data-item-id="${P1}"][data-part]`).count() === 1, 'the seeded parts are parts on the table')
      ok(/120\.00/.test(await words(cell(PLUMB, 'total'))), 'the built-up line starts at its parts’ total, S$120.00', await words(cell(PLUMB, 'total')))
      await drag(P1, P2, 'qty')
      ok(/90\.00/.test(await words(cell(PLUMB, 'total'))), 'the line’s Total moves at once to S$90.00 (2 × 15 + 2 × 30)', await words(cell(PLUMB, 'total')))
      ok(/^1 cell filled/.test(await snack()), '"1 cell filled"', await snack())
      ok(await settled(P2, 'qty', 2) === 2, 'the part takes the part’s quantity')
      await until(() => num(PLUMB, 'cost_minor'), (v) => v === 6000)
      ok(num(PLUMB, 'cost_minor') + num(PLUMB, 'markup_minor') === 9000, 'the built-up line settled on the record in the same write', `${num(PLUMB, 'cost_minor')} + ${num(PLUMB, 'markup_minor')}`)
      await shot(page, 'f2-part-to-part')
      await reload()
      ok(await box(P2, 'qty').inputValue() === '2', 'a reload keeps it')
    })
    await step('B · f2 — line → part, and a line built from parts takes no price or cost', async () => {
      seedParts(); await reload()
      const marks = await drag(TILES, P2, 'cost', { outline: true })
      ok(marks && marks.includes(P1) && marks.includes(P2) && !marks.includes(PLUMB), 'the drag outlines the parts, not the built-up line’s "from parts" cell', JSON.stringify(marks))
      ok(/^2 of 3 cells filled — skipped: 1 on a line built from parts$/.test(await snack()), '"2 of 3 cells filled — skipped: 1 on a line built from parts" (the paste’s words)', await snack())
      ok(await settled(P1, 'cost_minor', 5000) === 5000 && await settled(P2, 'cost_minor', 5000) === 5000, 'both parts take the line’s cost')
      /* the built-up line's figure is its parts' sum per unit, never the filled one */
      await until(() => num(PLUMB, 'cost_minor'), (v) => v === 25000)
      ok(num(PLUMB, 'cost_minor') === (2 * 5000 + 3 * 5000), 'the built-up line’s cost is its parts’ sum, never the fill’s', col(PLUMB, 'cost_minor'))
      ok(await page.keyboard.press('Meta+z').then(() => until(() => num(P1, 'cost_minor'), (v) => v === 1000)) === 1000 && await until(() => num(P2, 'cost_minor'), (v) => v === 2000) === 2000, '⌘Z takes both back, one step')
      seedParts(); await reload()
      await drag(TILES, P2, 'qty')
      ok(await settled(P1, 'qty', 10) === 10 && await settled(P2, 'qty', 10) === 10 && await settled(PLUMB, 'qty', 10) === 10, 'Qty is the built-up line’s own: all three take it')
      ok(/^3 cells filled$/.test(await snack()), '"3 cells filled"', await snack())
    })
    await step('B · f2 — part → line, and across a section', async () => {
      seedParts(); await reload()
      await drag(P2, GLASS, 'unitPrice')
      ok(await until(() => num(GLASS, 'cost_minor') + num(GLASS, 'markup_minor'), (v) => v === 3000) === 3000 && num(GLASS, 'cost_minor') === 700, 'a line takes a part’s Unit price; its own cost stays')
      seedParts(); await reload()
      await drag(P2, WARDROBE, 'qty')
      ok(await settled(GLASS, 'qty', 3) === 3 && await settled(VANITY, 'qty', 3) === 3 && await settled(WARDROBE, 'qty', 3) === 3, 'across a section: the lines below it take the part’s quantity')
      ok(num(BEDROOMS, 'qty') === 77, 'the section itself is skipped')
      ok(/^3 cells filled$/.test(await snack()), 'the section isn’t counted', await snack())
      await page.keyboard.press('Meta+z')
      ok(await until(() => num(WARDROBE, 'qty'), (v) => v === 1) === 1 && num(GLASS, 'qty') === 1, '⌘Z takes the whole run back')
    })
    await step('B · f2 — a Shift-run’s series mixing lines and parts; Cmd+D alike', async () => {
      seedParts(); sql(`update quote_items set qty = 2 where id = '${P2}'; update quote_items set qty = 4 where id = '${GLASS}'; update quote_items set qty = 1 where id = '${P1}'`); await reload()
      await focusBox(P2, 'qty')
      await cell(GLASS, 'qty').click({ modifiers: ['Shift'], position: { x: 4, y: 4 } }); await page.waitForTimeout(300)
      const h = cell(GLASS, 'qty').locator('[data-fill-handle]')
      const hb = await h.boundingBox(), tb = await cell(VANITY, 'qty').boundingBox()
      await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down(); await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 6 }); await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(150)
      ok(/^1 cell filled — counting up by 2$/.test(await snack()), 'part 2, line 4 → the next line 6: "counting up by 2"', await snack())
      ok(await settled(VANITY, 'qty', 6) === 6, '…on the record')
      await page.keyboard.press('Meta+z'); ok(await until(() => num(VANITY, 'qty'), (v) => v === 1) === 1, 'one ⌘Z')

      /* a run that starts on a part and fills parts */
      seedParts(); sql(`update quote_items set qty = 1 where id = '${TILES}'; update quote_items set qty = 2 where id = '${PLUMB}'`); await reload()
      await focusBox(TILES, 'qty')
      await cell(PLUMB, 'qty').click({ modifiers: ['Shift'], position: { x: 4, y: 4 } }); await page.waitForTimeout(300)
      { const h2 = cell(PLUMB, 'qty').locator('[data-fill-handle]'); const b1 = await h2.boundingBox(), b2 = await cell(P2, 'qty').boundingBox()
        await page.mouse.move(b1.x + b1.width / 2, b1.y + b1.height / 2); await page.mouse.down(); await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2, { steps: 6 }); await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(150) }
      ok(await settled(P1, 'qty', 3) === 3 && await settled(P2, 'qty', 4) === 4, 'line 1, line 2 → the parts 3, 4: a series runs into parts')

      /* Cmd+D: a run's first cell into the rest */
      seedParts(); await reload()
      await focusBox(P1, 'qty')
      await cell(VANITY, 'qty').click({ modifiers: ['Shift'], position: { x: 4, y: 4 } }); await page.waitForTimeout(300)
      await page.keyboard.press('Meta+d'); await page.waitForTimeout(250)
      ok(await settled(P2, 'qty', 2) === 2 && await settled(GLASS, 'qty', 2) === 2 && await settled(VANITY, 'qty', 2) === 2, '⌘D over a run: a part’s value into parts and lines')
      await page.keyboard.press('Meta+z'); ok(await until(() => num(P2, 'qty'), (v) => v === 3) === 3 && num(VANITY, 'qty') === 1, 'one ⌘Z')
      /* Cmd+D on one box */
      seedParts(); await reload()
      await focusBox(P2, 'qty'); await page.keyboard.press('Meta+d'); await page.waitForTimeout(250)
      ok(await settled(P2, 'qty', 2) === 2, '⌘D in a part’s box takes the part above')
      /* straight under a section: the nearest line above, never the section's stored figures */
      seedParts(); sql(`update quote_items set qty = 5 where id = '${VANITY}'`); await reload()
      await focusBox(WARDROBE, 'qty'); await page.keyboard.press('Meta+d'); await page.waitForTimeout(250)
      const w = await until(() => num(WARDROBE, 'qty'), (v) => v !== 1)
      ok(w === 5, '⌘D straight under a section takes the nearest line above, never the section’s stored 77', String(w))
    })
    await step('B · f2 — a range across columns; word-printing; tiers', async () => {
      /* a range's corner fill: Qty and Unit into a part */
      seedParts(); await reload()
      await focusBox(P1, 'qty')
      await cell(P2, 'unit').click({ modifiers: ['Shift'], position: { x: 4, y: 4 } }); await page.waitForTimeout(300)
      await page.keyboard.press('Meta+d'); await page.waitForTimeout(300)
      ok(await settled(P2, 'qty', 2) === 2 && await until(() => col(P2, 'unit'), (v) => v === 'pc') === 'pc', '⌘D over a range: each column’s first cell into the part below')
      ok(/^2 cells filled$/.test(await snack()), '"2 cells filled"', await snack())
      /* a word-printing line: its figures take the fill, its word stays */
      seedParts(); sql(`update quote_items set print_as = 'Included' where id = '${GLASS}'`); await reload()
      await drag(P2, GLASS, 'qty')
      ok(await settled(GLASS, 'qty', 3) === 3 && col(GLASS, 'print_as') === 'Included', 'a line printing a word takes the quantity and keeps its word')
      /* a line follows tiers, a part never does (Cut 8 k3-9) */
      seedParts()
      const SBH = 'pb-tiles-sbh', tiers = '[{"from":500,"priceMinor":1050,"costMinor":null},{"from":1000,"priceMinor":1000,"costMinor":750}]'
      const book = json(`select cost_minor, markup_minor, unit from price_book_items where id = '${SBH}'`)[0]
      sql(`update price_book_items set tiers_json = '${tiers}' where id = '${SBH}'`)
      sql(`update quote_items set price_book_item_id = '${SBH}', cost_minor = ${book.cost_minor}, markup_minor = ${book.markup_minor}, unit = '${book.unit ?? ''}', qty = 600, price_typed_at = null where id = '${VANITY}'`)
      sql(`update quote_items set price_book_item_id = '${SBH}', cost_minor = ${book.cost_minor}, markup_minor = ${book.markup_minor}, unit = '${book.unit ?? ''}', qty = 1, price_typed_at = null where id = '${P1}'`)
      sql(`update quote_items set qty = 600 where id = '${P2}'; update quote_items set qty = 1 where id = '${GLASS}'`)
      await reload()
      /* the part above takes 600 from nowhere near a tier rule: fill P2 (600) up into P1 — the part keeps its price */
      await focusBox(P2, 'qty')
      { const h = cell(P2, 'qty').locator('[data-fill-handle]'); const hb = await h.boundingBox(), tb = await cell(P1, 'qty').boundingBox()
        await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down(); await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 6 }); await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(200) }
      ok(await settled(P1, 'qty', 600) === 600, 'a fill reaches the part linked to a book item with tiers…')
      await page.waitForTimeout(1500)
      ok(num(P1, 'cost_minor') + num(P1, 'markup_minor') === book.cost_minor + book.markup_minor, '…and its price stays: a part never follows tiers', `${num(P1, 'cost_minor') + num(P1, 'markup_minor')}`)
      /* a line on the same book item at 600 is in the 500 tier: a fill of 1 takes it out of the tier */
      const glassQty = 1
      await focusBox(GLASS, 'qty')
      { const h = cell(GLASS, 'qty').locator('[data-fill-handle]'); const hb = await h.boundingBox(), tb = await cell(VANITY, 'qty').boundingBox()
        await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down(); await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 6 }); await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(200) }
      ok(await settled(VANITY, 'qty', glassQty) === glassQty, 'the fill reaches the line on the same item')
      ok(await until(() => num(VANITY, 'cost_minor') + num(VANITY, 'markup_minor'), (v) => v === book.cost_minor + book.markup_minor) === book.cost_minor + book.markup_minor, '…and a line follows its tiers (back under the first tier, the book’s price)')
      sql(`update price_book_items set tiers_json = null where id = '${SBH}'`)
    })
    await step('B · f2 — Set a value: a ticked part takes it; a built-up line takes no price', async () => {
      seedParts(); await reload()
      const tick = async (name) => { await page.getByLabel(`Select ${name}`).first().click({ force: true }); await page.waitForTimeout(200) }
      await tick('Plumbing works, kitchen and bathrooms'); await page.waitForTimeout(200)
      const ticked = await page.locator(`[role="row"][data-item-id="${P1}"] input[type="checkbox"]`).isChecked().catch(() => false)
      if (!ticked) await tick('Copper pipe')
      if (!(await page.locator(`[role="row"][data-item-id="${P2}"] input[type="checkbox"]`).isChecked().catch(() => false))) await tick('Mixer valve')
      await page.getByRole('button', { name: 'Set value' }).first().click(); await page.waitForTimeout(500)
      const dlg = page.getByRole('dialog', { name: /Set a value/ })
      ok(/Set a value for 3 items/.test(await words(dlg)), 'the dialog counts the line and its two parts', await words(dlg))
      await dlg.getByLabel('Field').first().click(); await page.waitForTimeout(300)
      await page.getByRole('option', { name: 'Unit Price', exact: false }).first().click(); await page.waitForTimeout(250)
      await dlg.getByLabel('Unit Price').first().fill('99'); await dlg.getByRole('button', { name: 'Apply' }).click(); await page.waitForTimeout(250)
      ok(/^2 of 3 items updated — skipped: 1 on a line built from parts$/.test(await snack()), '"2 of 3 items updated — skipped: 1 on a line built from parts"', await snack())
      ok(await until(() => num(P1, 'cost_minor') + num(P1, 'markup_minor'), (v) => v === 9900) === 9900 && await until(() => num(P2, 'cost_minor') + num(P2, 'markup_minor'), (v) => v === 9900) === 9900, 'both parts take the price')
      ok(await until(() => num(PLUMB, 'cost_minor') + num(PLUMB, 'markup_minor'), (v) => v === 2 * 9900 + 3 * 9900) === 5 * 9900, 'the built-up line settles to its parts')
      await page.keyboard.press('Meta+z')
      ok(await until(() => num(P1, 'cost_minor') + num(P1, 'markup_minor'), (v) => v === 1500) === 1500, 'one ⌘Z')
      /* Qty counts them all */
      seedParts(); await reload()
      await tick('Copper pipe'); await tick('Mixer valve')
      await page.getByRole('button', { name: 'Set value' }).first().click(); await page.waitForTimeout(500)
      const d2 = page.getByRole('dialog', { name: /Set a value/ })
      await d2.getByLabel('Field').first().click(); await page.waitForTimeout(300)
      await page.getByRole('option', { name: 'Quantity' }).first().click().catch(async () => { await page.getByRole('option', { name: /Qty/ }).first().click() }); await page.waitForTimeout(250)
      await d2.locator('input[type="text"], input:not([type])').last().fill('4'); await d2.getByRole('button', { name: 'Apply' }).click(); await page.waitForTimeout(250)
      ok(/^2 items updated$/.test(await snack()), '"2 items updated"', await snack())
      ok(await settled(P1, 'qty', 4) === 4 && await settled(P2, 'qty', 4) === 4, 'a ticked part takes a quantity (it took nothing before)')
    })
    await step('B · f2 — the paste’s skip on a built-up line', async () => {
      seedParts(); await reload()
      await focusBox(TILES, 'cost')
      await cell(P1, 'cost').click({ modifiers: ['Shift'], position: { x: 4, y: 4 } }); await page.waitForTimeout(300)
      await page.evaluate((t) => navigator.clipboard.writeText(t), '11\n22\n33'); await page.keyboard.press('Meta+v'); await page.waitForTimeout(500)
      ok(/^2 of 3 cells pasted — skipped: 1 on a line built from parts$/.test(await snack()), 'a range over a built-up line’s Cost says so (it counted as pasted)', await snack())
      ok(await settled(TILES, 'cost_minor', 1100) === 1100 && await settled(P1, 'cost_minor', 3300) === 3300, 'the line and the part take theirs')
    })
    await step('B · a run over Client qty, GST on cost and a S$ discount', async () => {
      seedParts()
      const raw = one(`select items_columns from quotes where id = '${OM1}'`)
      const parsed = JSON.parse(raw || '{"columns":[]}')
      for (const k of ['clientQty', 'costGst', 'discount']) { const c = parsed.columns.find((x) => x.key === k); if (c) c.on = true; else parsed.columns.push({ key: k, on: true }) }
      sql(`update quotes set items_columns = '${JSON.stringify(parsed).replace(/'/g, "''")}' where id = '${OM1}'`)
      sql(`update quote_items set qty_text = '1 set' where id = '${GLASS}'; update quote_items set qty_text = '2 sets' where id = '${VANITY}'; update quote_items set qty_text = null where id = '${P1}'`)
      await reload()
      if (await cell(GLASS, 'clientQty').count()) {
        const edit = cell(GLASS, 'clientQty').locator('input, [data-edit]').first()
        await edit.scrollIntoViewIfNeeded(); await edit.click({ force: true }); await page.waitForTimeout(250)
        await cell(VANITY, 'clientQty').click({ modifiers: ['Shift'], position: { x: 4, y: 4 } }); await page.waitForTimeout(300)
        const h = cell(VANITY, 'clientQty').locator('[data-fill-handle]')
        if (await h.count()) {
          const hb = await h.boundingBox(), row = await cell(WARDROBE, 'clientQty').boundingBox()
          await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down(); await page.mouse.move(row.x + row.width / 2, row.y + row.height / 2, { steps: 6 }); await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(200)
          ok(await until(() => col(WARDROBE, 'qty_text'), (v) => v === '1 set') === '1 set', 'a run over Client qty goes on in turn (it wrote nothing before)', col(WARDROBE, 'qty_text'))
        }
      }
      /* a run of S$ discounts */
      seedParts()
      sql(`update quote_items set discount_mode = 'amount', discount_minor = 100, discount_pct = 0 where id = '${GLASS}'; update quote_items set discount_mode = 'amount', discount_minor = 200, discount_pct = 0 where id = '${VANITY}'; update quote_items set discount_mode = 'pct', discount_minor = 0, discount_pct = 0 where id = '${WARDROBE}'`)
      await reload()
      const dBox = cell(GLASS, 'discount').locator('[data-edit]').first()
      if (await dBox.count()) {
        await dBox.scrollIntoViewIfNeeded(); await dBox.click({ force: true }); await page.waitForTimeout(250)
        await cell(VANITY, 'discount').click({ modifiers: ['Shift'], position: { x: 4, y: 4 } }); await page.waitForTimeout(300)
        const h = cell(VANITY, 'discount').locator('[data-fill-handle]')
        const hb = await h.boundingBox(), row = await cell(WARDROBE, 'discount').boundingBox()
        await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down(); await page.mouse.move(row.x + row.width / 2, row.y + row.height / 2, { steps: 6 }); await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(200)
        ok(await until(() => num(WARDROBE, 'discount_minor'), (v) => v === 100) === 100 && col(WARDROBE, 'discount_mode') === 'amount', 'a run with a S$ discount repeats in turn, in S$ (it wrote a 0% over it)')
      }
      putBack(); seedParts()
    })
    await step('B · f2 — a locked quote and a touch screen', async () => {
      await go(page, `/quotes/${OM4}`, 1000)
      ok(await page.locator('#section-items [data-fill-handle]').count() === 0, 'a signed quote: no corner square, nothing to fill')
      const before4 = sql(`select id, qty from quote_items where quote_id = '${OM4}' order by id`)
      await page.keyboard.press('Meta+d'); await page.waitForTimeout(300)
      ok(sql(`select id, qty from quote_items where quote_id = '${OM4}' order by id`) === before4, '…and ⌘D writes nothing')
      const m = await open(PHONE)
      await go(m, `/quotes/${OM1}?edit=items`, 1400)
      ok(await m.locator('[data-fill-handle]').count() === 0, '390: no corner square on the cards')
      ok(!(await sideways(m)), '390: no sideways')
      await m.context().close()
      const t = await open(T768)
      await go(t, `/quotes/${OM1}?edit=items`, 1400)
      ok(!(await sideways(t)), '768 touch: no sideways')
      await t.context().close()
    })
    await step('B · f2 — a member who doesn’t see costs', async () => {
      putBack(); seedParts()
      sql(`insert into settings (key, value, updated_at) values ('cost_visibility', '{"admin":true,"manager":true,"designer":false,"accounting":true}', ${Date.now()}) on conflict(key) do update set value = excluded.value`)
      as('sarah')
      const s = await open(DESK)
      const bodies = []
      s.on('response', async (r) => { if (r.request().method() === 'POST' && r.url().startsWith(BASE)) { try { bodies.push(await r.text()) } catch {} } })
      await go(s, `/quotes/${OM1}`, 1200)
      const scell = (id, c) => s.locator(`[role="row"][data-item-id="${id}"] [data-col="${c}"]`).first()
      ok(await s.locator('[role="row"][data-item-id] [data-col="cost"]').count() === 0 && await s.locator('[role="row"][data-item-id] [data-col="markup"]').count() === 0, 'no Cost or Markup column for them')
      const b = scell(P1, 'unitPrice').locator('[data-edit]').first()
      await b.scrollIntoViewIfNeeded(); await b.click({ force: true }); await s.waitForTimeout(250)
      const h = scell(P1, 'unitPrice').locator('[data-fill-handle]'); const hb = await h.boundingBox(), tb = await scell(P2, 'unitPrice').boundingBox()
      await s.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await s.mouse.down(); await s.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 6 }); await s.waitForTimeout(200); await s.mouse.up(); await s.waitForTimeout(300)
      const sk = snackWords(await words(s.locator('[role="status"][aria-live="polite"]').last()))
      ok(/^1 cell filled$/.test(sk), 'the fill says "1 cell filled"', sk)
      ok(await until(() => num(P2, 'cost_minor') + num(P2, 'markup_minor'), (v) => v === 1500) === 1500, 'the part’s price moves to the part’s above')
      ok(num(P2, 'cost_minor') === 2000, 'the stored cost stays')
      await settle(s, 800)
      const leak = bodies.filter((t) => /"costMinor":\s*[1-9]|"cost2Minor":\s*[1-9]|"markupPct":\s*-?\d/.test(t))
      ok(leak.length === 0, 'no response to the fill carries a cost or a markup %', leak.slice(0, 1).join('').slice(0, 200))
      await s.context().close()
      as(you0)
      sql(`delete from settings where key = 'cost_visibility'`)
    })
    await page.context().close()
    putBack()

    /* ── C · f3 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    const NONZERO = /costMinor\\?"\s*:\s*[1-9]|cost2Minor\\?"\s*:\s*[1-9]/
    const TEMPLATE = one(`select id from quote_templates where status = 'published' and deleted_at is null limit 1`)
    const READERS = [
      ['Tools › Quotes', '/quotes'],
      ['the lead’s Quotes tab', `/leads/${OLIVIA}/quotes`],
      ['Company › Templates', '/company/templates'],
      ['the brand kit', '/company/templates/brand'],
      ['the template editor', `/templates/${TEMPLATE}`],
      ['the Preview', `/quotes/${OM1}/preview`],
      ['the quote editor', `/quotes/${OM1}`],
    ]
    const SAMPLE_LINE = 'Haulage and disposal of debris'
    await step('C · f3 — the house sample, for a member who doesn’t see costs', async () => {
      sql(`insert into settings (key, value, updated_at) values ('cost_visibility', '{"admin":true,"manager":true,"designer":false,"accounting":true}', ${Date.now()}) on conflict(key) do update set value = excluded.value`)
      for (const [who, label] of [['sarah', 'Sarah, a Designer switched off'], ['nurul', 'Nurul, Marketing']]) {
        as(who)
        const p = await open(DESK)
        for (const [name, url] of READERS) {
          const html = await (await p.request.get(BASE + url)).text()
          const rsc = await (await p.request.get(BASE + url, { headers: { RSC: '1', 'Next-Router-Prefetch': '0' } })).text()
          const has = html.includes(SAMPLE_LINE) || rsc.includes(SAMPLE_LINE)
          if (who === 'nurul' && !has) { console.log(`  · ${label}: ${name} isn’t theirs to open (no sample sent)`); ok(!NONZERO.test(html) && !NONZERO.test(rsc), `${label}: ${name} — no cost in what comes back`); continue }
          ok(has, `${label}: ${name} carries the sample`)
          ok(!NONZERO.test(html), `${label}: ${name} — the page carries no cost`, (html.match(NONZERO) ?? [''])[0])
          ok(!NONZERO.test(rsc), `${label}: ${name} — the response carries no cost`, (rsc.match(NONZERO) ?? [''])[0])
          ok(!/markupPct\\?"\s*:\s*-?\d/.test(html) && !/markup2Pct\\?"\s*:\s*-?\d/.test(html), `${label}: ${name} — no held markup %`)
        }
        await p.context().close()
      }
      as('dane')
      const d = await open(DESK)
      for (const [name, url] of READERS.slice(0, 6)) {
        const html = await (await d.request.get(BASE + url)).text()
        ok(html.includes(SAMPLE_LINE) && /costMinor\\?"\s*:\s*260000/.test(html), `Dane, an Owner: ${name} — the sample as it was (its cost in the payload, unchanged)`)
      }
      await d.context().close()
    })
    await step('C · f3 — the print is the same for both', async () => {
      const textOf = async (member) => {
        as(member)
        const p = await open(DESK)
        await go(p, `/templates/${TEMPLATE}`, 2200)
        const page1 = p.locator('[data-page], [class*="page"]').first()
        const t = await words(page1)
        const whole = await p.evaluate(() => (document.body.innerText.match(/S\$[\d,]+\.\d\d/g) ?? []).join(' '))
        if (member === 'sarah') await shot(p, 'f3-template-as-sarah')
        await p.context().close()
        return { t, whole }
      }
      const a = await textOf('dane'), b = await textOf('sarah')
      ok(a.whole.length > 0 && a.whole === b.whole, 'every figure on the template’s sample reads the same for an Owner and a member who doesn’t see costs', `${a.whole.slice(0, 120)} / ${b.whole.slice(0, 120)}`)
      as(you0)
      sql(`delete from settings where key = 'cost_visibility'`)
    })
    putBack()

    /* ── D · the colours ────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    await step('D · the colours that drew nothing draw', async () => {
      const yellow2 = 'rgb(254, 245, 234)', yellow1 = 'rgb(252, 236, 213)', red2 = 'rgb(251, 235, 234)'
      const bg = (loc) => loc.evaluate((e) => getComputedStyle(e).backgroundColor)
      const t0 = Date.now()
      sql(`update project_tickets set priority='urgent', escalated_at=${t0}, escalated_by='dane', escalate_note='Water may be reaching the unit below' where id='db9ab0b1-0cc2-4de5-a1c5-c1f729c1d671'`)
      sql(`insert into settings (key, value, updated_at) values ('platform', '{"portalOff":false,"portalOffAt":null,"portalOffBy":null,"messagesPaused":true,"messagesPausedAt":${t0},"messagesPausedBy":"Ops"}', ${t0}) on conflict(key) do update set value=excluded.value`)
      const VO_T = 'd618eaaa-6ea1-4bc3-afd0-65988e079ce9'
      sql(`update contract_templates set body='<h2>Variation</h2><p>The works change as set out below.</p>' where id='${VO_T}'`)
      const p = await open(DESK)
      await go(p, `/projects/${BEN}/tickets?open=db9ab0b1-0cc2-4de5-a1c5-c1f729c1d671`, 1200)
      ok(await bg(p.getByTestId('ticket-escalated').first()) === red2, 'a ticket flagged to the Owner: the red tag’s fill')
      await go(p, '/settings?section=notifications', 1200)
      ok(await bg(p.getByTestId('sent-paused').first()) === yellow2, 'Sent messages, paused: the yellow tag’s fill')
      as('alex')
      await go(p, '/planner/c60804ad-b4da-459d-ac36-a4001d05ea4a', 2000)
      ok(await bg(p.getByTestId('planner-readonly').first()) === yellow2, 'a 3D layout read only: the yellow tag’s fill')
      as('dane')
      await go(p, `/projects/${BEN}/messages`, 1100)
      await p.getByTestId('conversation-search').first().click(); await p.waitForTimeout(300)
      await p.getByTestId('conversation-find').locator('input').fill('lift'); await p.waitForTimeout(700)
      ok(await bg(p.locator('[data-testid="conversation-lines"] mark').first()) === yellow1, 'a word found in a conversation is marked (nothing marked it)')
      await go(p, '/company/price-book', 1100)
      const row = p.getByRole('button', { name: /^(Open|Edit) Painting,\ whole\ unit$/ }).first()
      if (await row.count()) {
        await row.click(); const dlg = p.getByTestId('item-dialog'); await dlg.waitFor(); await p.waitForTimeout(400)
        const f = await dlg.getByTestId('item-photo').locator('span').first().evaluate((e) => getComputedStyle(e).fontFamily).catch(() => '')
        ok(/Inter/.test(f), 'the Price book’s photo well: the house caption (the browser’s Arial before)', f)
      }
      await p.context().close()
      const m = await open(PHONE)
      await go(m, `/templates/contracts/${VO_T}`, 1600)
      ok(await bg(m.getByTestId('template-status-row').first()) === yellow2, '390: a contract template with nowhere to sign: the yellow tag’s fill')
      await m.context().close()
    })
    await step('D · the lint rule: an unknown token can’t come back', async () => {
      const lint = spawnSync('node', ['scripts/design-lint.mjs'], { cwd: REPO, encoding: 'utf8' })
      ok(lint.status === 0 && /unknown-token\s+0\s+\(allowed 0\)/.test(lint.stdout), 'npm run design:lint: unknown-token 0, allowed 0', lint.stdout.slice(0, 200))
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'q-lint-'))
      fs.mkdirSync(path.join(tmp, 'components'), { recursive: true }); fs.mkdirSync(path.join(tmp, 'app')); fs.mkdirSync(path.join(tmp, 'lib')); fs.mkdirSync(path.join(tmp, 'vendor/openmaison-tokens/dist/css'), { recursive: true })
      fs.writeFileSync(path.join(tmp, 'vendor/openmaison-tokens/dist/css/theme-light.css'), ':root { --om-color-real: #fff; }')
      fs.writeFileSync(path.join(tmp, 'app/globals.css'), ':root { --om-modal-s: 400px; }')
      fs.writeFileSync(path.join(tmp, 'design-lint.baseline.json'), JSON.stringify({ counts: { 'unknown-token': {} } }))
      const sheet = path.join(tmp, 'components/x.module.css')
      const runIn = () => spawnSync('node', [path.join(REPO, 'scripts/design-lint.mjs')], { cwd: tmp, encoding: 'utf8' })
      fs.writeFileSync(sheet, '.a { background: var(--om-color-real); width: var(--om-modal-s); }')
      ok(runIn().status === 0, 'a real token passes')
      fs.writeFileSync(sheet, '.a { background: var(--om-color-made-up); }')
      const r1 = runIn(); ok(r1.status === 1 && /components\/x\.module\.css:1/.test(r1.stdout), 'a token that doesn’t exist fails, named with its file and line')
      fs.writeFileSync(sheet, '.a { transition: width 1s var(--om-ease-standard, ease); }')
      ok(runIn().status === 1, 'a fallback doesn’t hide it')
      fs.writeFileSync(sheet, '/* var(--om-color-made-up) in a comment */ .a { color: var(--om-color-real); }')
      ok(runIn().status === 0, 'a comment doesn’t count')
      fs.writeFileSync(path.join(tmp, 'lib/x.ts'), "export const c = 'var(--om-color-made-up)'\n"); fs.rmSync(sheet)
      ok(runIn().status === 1, 'lib/ is read too')
      fs.rmSync(tmp, { recursive: true, force: true })
    })
    ok(errors.length === 0, 'no page threw', errors.slice(0, 2).join(' | '))
  } finally {
    await browser.close()
    const changed = putBack()
    const after = TABLES.filter((t) => hashOf(t) !== before.get(t))
    ok(after.length === 0, 'every table as it was', `${changed.join(',')} → ${after.join(',')}`)
    unseedDraft(OM1, 'q')   // (the sales demo 2026-12-01) the seeded draft goes out after the check: "as it was" is the probe's own state, the seed is taken out last
    ok(one(`select count(*) from stage_logs`) === STAGES0.logs && one(`select group_concat(stage) from (select stage from leads order by id)`) === STAGES0.leads, 'leads and stage logs as found')
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})().catch((e) => { console.error(e); process.exit(1) })
