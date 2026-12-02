// The bug-hunt over 19–21 Nov's builds (2026-11-21), fix lane FX3 — reviewer R3's findings and its two notes, one block each, asserted by real
// presses and real requests (every block fails on the base `509fccf2` and passes after):
//  R1 · two failed moves   the Dashboard's ⋮ › Move down twice while every save hangs and then fails: the page ends on the order the record holds
//                          (nothing moved), as a reload does — never on the first move, which was never kept
//  R3 · the words          a failed move says the house "Couldn’t move the card — please try again", never "— null"; offline, "— you’re offline"
//  R2 · Undo is its own    a ⋮ move's "… moved down · Undo" is withdrawn by the next move (a keyboard drop while arranging), so it can never take
//                          that later move back with it
//  R4 · Settings › Menu    the server refuses a crafted save that lands Marketing on a page it can't open (Projects) or opens its leads on a tab it
//                          can't open (Quotes), and keeps none of Accounting's home / opening tab nor a project tab for Marketing (OpenMaison's)
//  R5 · client pictures    a section's picture and a line's photo from the lead's files load on /confirm/<token> and /quote/<token> for a
//                          browser that isn't signed in (desk and phone), at the file's signed share address; the "Files from …" link opens
//                          too; a picture of another lead's file is never signed; the studio's own Preview keeps its addresses
//  R6 · photo targets      a tablet held sideways (touch), the Schedule's Timeline: each milestone photo answers a finger 6 around its drawn 32
//                          (44), two side by side split the 4 between them; drawn 32 × 32, radius 4; a mouse unchanged
//  N1 · 320 Needs rows     at 320 the Dashboard's Needs rows give the words the row's width (the verb on its own line under them); 390 the same since the phone pass (2026-11-29, a deliberate change — REG-7260)
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every row it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-fx3.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-fx3.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (p, ms = 600) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
const go = async (p, url, ms = 1200) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, ms) }
const shot = (p, name, full = false) => p.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full }).catch(() => {})
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fx3-'))
const writeJson = (name, v) => { const f = path.join(TMP, name); fs.writeFileSync(f, JSON.stringify(v)); return f }

/* every row this probe touches, whole — put back column by column (S44T's pattern) */
const BK = []
const backup = (table, where, key = 'id') => { const t = `fx3_bk_${BK.length}`; sql(`drop table if exists ${t}; create table ${t} as select * from ${table} where ${where}`); BK.push({ t, table, where, key }) }
const restoreAll = () => {
  for (const { t, table, where, key } of BK.slice().reverse()) {
    const cols = sql(`select group_concat('"' || name || '"', ',') from pragma_table_info('${table}')`)
    sql(`delete from ${table} where (${where}) and ${key} not in (select ${key} from ${t})`)
    sql(`update ${table} set (${cols}) = (select ${cols} from ${t} where ${t}.${key} = ${table}.${key}) where ${key} in (select ${key} from ${t}); insert or ignore into ${table} select * from ${t}; drop table ${t}`)
  }
}

/* ── the Dashboard ── */
const PAGE = '[data-testid="dashboard"]'
const columns = (p) => p.evaluate((root) => {
  const page = document.querySelector(root)
  const col = (i) => [...(page?.querySelector('[class*="grid"]')?.children[i]?.children ?? [])].filter((el) => el.matches('[data-slot]') && el.getBoundingClientRect().height > 0).map((el) => el.getAttribute('data-slot'))
  return { act: col(0), glance: col(1) }
}, PAGE)
const goDash = async (p) => { await go(p, '/dashboard', 1500); await p.locator(PAGE).first().waitFor({ timeout: 20000 }).catch(() => {}) }
const snackText = async (p) => (await p.locator('[data-om-snackbar] > *').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ')
const waitSnack = async (p, re, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await snackText(p))) return true; await p.waitForTimeout(150) } return false }
const menuMove = async (p, card, label) => {
  await p.getByTestId(`menu-${card}`).click(); await p.waitForTimeout(350)
  const item = p.locator('[role="menuitem"]', { hasText: label }).first()
  if (!(await item.count())) { await p.keyboard.press('Escape'); return false }
  await item.click(); await p.waitForTimeout(250); return true
}
const prefsOf = (id) => { const v = sql(`select coalesce(dashboard_prefs, '') from members where id='${id}'`); return v ? JSON.parse(v) : {} }
const youAre = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end`)

/* ── the client pages (OM-10007, Sent to Client — its confirmation link) ── */
const Q = 'f529ab6d-5c59-4cb9-abf3-4e79385d20fb'
const LEAD = '7a805f6e-e0dd-43be-ace5-36e689d08789'
const KITCHEN = '4463d803-fd72-402a-a509-651902e92c94', KITCHEN_LINE = '384dfc17-4128-4d99-a26a-170b2ec20b7e', BATH_LINE = '9e3e1fce-640b-49e8-a0cf-b188df4da1a6'
const FOREIGN = 'be0954d5-47f9-41b5-a289-bbd544d82c74'   // a picture of another lead's (with its bytes)
const PIC = 'fx3-probe-picture-0001', PDF = 'fx3-probe-drawing-0001', PDF_FROM = '045b7466-26e0-4a4f-a849-2cc1847dc388'
const VIEW = 'probefx3viewtoken01'
const TPL = 'probe-fx3-template'
const col = (key, label, on, width, align) => ({ key, label, on, width, align })
const DESIGN = {
  page: { paper: 'A4', margins: { top: 18, right: 18, bottom: 18, left: 18 }, watermark: '', dateFormat: 'short' },
  brand: {},
  blocks: [
    { id: 'hd', kind: 'header', height: 12, repeat: 'every', elements: [{ id: 'ht', kind: 'text', x: 0, y: 0, w: 120, text: '{studio_name}', style: { role: 'small' } }] },
    { id: 'it', kind: 'items', groupBy: 'none', subGroupBy: 'none', sectionLabel: 'letters', numbering: 'group', bandStyle: 'grey', groupNotes: false, groupNoteStyle: { role: 'small', italic: true, color: 'grey' }, areaStyle: { role: 'table', weight: 700, underline: true },
      columns: [col('no', '#', true, 10, 'center'), col('item', 'Item', true, 0, 'left'), col('qty', 'Qty', true, 14, 'right'), col('unit', 'Unit', true, 16, 'left'), col('unitPrice', 'Rate', true, 22, 'right'), col('total', 'Amount', true, 26, 'right')],
      headerRow: 'ruled', headerStyle: { role: 'small', weight: 700, color: 'grey' }, descriptions: 'full', descriptionStyle: { role: 'small', color: 'grey' }, photos: true,
      subtotals: true, subtotalLabel: 'Sub-total for {section}', lumpSum: false, zeroAmount: 'FOC', currency: 'none', grid: false, fillPage: false, ruled: true, zebra: false, density: 'normal', pageTotals: false, pageTotalLabel: 'Total for page {n}',
      keepGroups: false, groupNewPage: false, hiddenItems: 'omit', optionalSection: true, optionalTitle: 'Optional works', style: { role: 'table' } },
    { id: 'tt', kind: 'totals', layout: 'right', width: 76, rules: 'top', style: { role: 'body' }, totalStyle: { role: 'body', weight: 700 }, lines: [{ key: 'subtotal', label: 'Subtotal', on: true }, { key: 'gst', label: 'GST {gst_rate}', on: true }, { key: 'total', label: 'Grand total', on: true }] },
  ],
}
/** every picture a client page draws: its address, whether it loaded, how wide it came */
const pictures = (p, sel) => p.locator(sel).evaluateAll((els) => els.map((el) => ({ src: el.getAttribute('src'), loaded: el.complete && el.naturalWidth > 0, w: el.naturalWidth })))
const waitLoaded = async (p, sel, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const all = await pictures(p, sel); if (all.length && all.every((x) => x.loaded)) return all; await p.waitForTimeout(250) } return pictures(p, sel) }

/* ── the Schedule ── */
let r6Link = null   // the photo link R6 adds to its copy
const P = 'a3f655a3-c603-42b0-af12-2767a0500138'   // P-2026-002, Benjamin Han

;(async () => {
  const people = JSON.parse(sql(`select json_group_array(json_object('id', id, 'you', is_you, 'prefs', dashboard_prefs)) from members`))
  const menuBefore = sql(`select ifnull((select value from settings where key = 'menu'), '<none>')`)
  const b = await chromium.launch()
  const errors = []
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  try {
    sql(`update members set dashboard_prefs = null where id in ('dane', 'germaine')`)
    youAre('dane')

    await step('R1 · two moves whose saves both fail: the page ends on the order the record holds', async () => {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1100 } }); const p = await page(ctx, 'r1')
      await goDash(p)
      const rest = await columns(p)
      const [x, y, z] = rest.glance   // the right column's three cards: x moves down twice — y x z, then y z x
      ok(rest.glance.length === 3, `the studio's right column (${rest.glance.join()})`)
      /* every server action from here hangs 2.5 s and then fails — a slow, then dropped connection */
      let held = 0
      await p.route('**/*', async (route) => {
        const r = route.request()
        if (r.method() === 'POST' && r.headers()['next-action']) { held++; await new Promise((res) => setTimeout(res, 2500)); return route.abort('connectionreset').catch(() => {}) }
        return route.continue().catch(() => {})
      })
      ok(await menuMove(p, x, 'Move down'), `${x} › Move down`)
      const one = await columns(p)
      ok(one.glance.join() === [y, x, z].join(), `…moves it at once (${one.glance.join()})`)
      ok(await menuMove(p, x, 'Move down'), '…and Move down again, before the first save answers')
      ok((await columns(p)).glance.join() === [y, z, x].join(), `…moves it again (${(await columns(p)).glance.join()})`)
      await waitSnack(p, /Couldn’t move the card/, 9000); await p.waitForTimeout(3500)
      const after = await columns(p)
      ok(after.glance.join() === rest.glance.join(), `both failed: the page is back on the studio's order (${after.glance.join()})`)
      ok(prefsOf('dane').columns == null, 'nothing was kept on the record')
      const words = await snackText(p)
      ok(/Couldn’t move the card — please try again/.test(words) && !/null/.test(words), `R3 · the house words, never “— null” (“${words}”)`)
      ok(held >= 1, `the saves were held and failed (${held})`)
      await shot(p, 'fx3-r1-after-two-failures-1440')
      await p.unroute('**/*')
      await goDash(p)
      ok((await columns(p)).glance.join() === after.glance.join(), 'a reload shows the same order')
      /* R3 · offline */
      await ctx.setOffline(true); await p.waitForTimeout(400)
      await menuMove(p, x, 'Move down')
      const off = await waitSnack(p, /Couldn’t move the card — you’re offline/, 6000)
      ok(off, `R3 · offline: “Couldn’t move the card — you’re offline” (“${await snackText(p)}”)`)
      await p.waitForTimeout(800)
      ok((await columns(p)).glance.join() === rest.glance.join(), 'offline: the card is back where the record has it')
      await shot(p, 'fx3-r3-offline-1440')
      await ctx.setOffline(false); await p.waitForTimeout(600)
      await ctx.close()
    })

    await step('R2 · a ⋮ move’s Undo takes back that move only — the next move withdraws it', async () => {
      sql(`update members set dashboard_prefs = null where id = 'dane'`)
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1100 } }); const p = await page(ctx, 'r2')
      await goDash(p)
      ok(await menuMove(p, 'projects', 'Move down'), 'Projects › Move down')
      ok(await waitSnack(p, /Projects moved down/), `“Projects moved down · Undo” (“${await snackText(p)}”)`)
      /* Arrange cards, and the keyboard lifts Team to the top of the right column */
      await p.getByTestId('page-menu').click(); await p.waitForTimeout(350)
      await p.getByTestId('page-arrange').locator('[role="menuitem"]').first().click(); await p.waitForTimeout(600)
      const grip = p.getByTestId('grip-team')
      await grip.focus(); await p.keyboard.press('Space'); await p.waitForTimeout(200)
      await p.keyboard.press('ArrowUp'); await p.waitForTimeout(150); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(150)
      await p.keyboard.press('Space'); await p.waitForTimeout(1500)
      const moved = await columns(p)
      ok(moved.glance.join() === 'team,pipeline,projects', `Team lifted to the top (${moved.glance.join()})`)
      ok((prefsOf('dane').columns?.glance ?? []).join() === 'team,pipeline,projects', 'kept on the record')
      const left = await snackText(p)
      ok(!/Projects moved down/.test(left), `the earlier move's Undo is withdrawn by the drop (“${left}”)`)
      await shot(p, 'fx3-r2-after-drop-1440')
      /* if any Undo is still offered, it must not take Team's move back */
      const undo = p.locator('[data-om-snackbar] button', { hasText: 'Undo' })
      if (await undo.count()) { await undo.first().click(); await p.waitForTimeout(1200) }
      ok((await columns(p)).glance[0] === 'team' && (prefsOf('dane').columns?.glance ?? [])[0] === 'team', 'Team stays on top — the page and the record')
      /* a ⋮ move still has its own Undo, and Undo puts back just that one */
      await p.getByTestId('arrange-done').click().catch(() => p.keyboard.press('Escape')); await p.waitForTimeout(500)
      ok(await menuMove(p, 'pipeline', 'Move up'), 'Pipeline › Move up')
      ok(await waitSnack(p, /Pipeline moved up/), '“Pipeline moved up · Undo”')
      await p.locator('[data-om-snackbar] button', { hasText: 'Undo' }).first().click(); await p.waitForTimeout(1400)
      ok((await columns(p)).glance.join() === 'team,pipeline,projects' && (prefsOf('dane').columns?.glance ?? []).join() === 'team,pipeline,projects', 'its Undo puts back that move only')
      await ctx.close()
      sql(`update members set dashboard_prefs = null where id = 'dane'`)
    })

    await step('R4 · Settings › Menu: the server holds Marketing to the pages it opens', async () => {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1100 } }); const p = await page(ctx, 'r4')
      await go(p, '/settings?section=menu', 1500)
      const sw = p.getByTestId('menu-dashboard-auto')
      ok(await sw.count() === 1, 'Settings › Menu draws its switch')
      /* a crafted save: the page sends its own menu, the request carries what the page never offers */
      let craft = null, sent = 0
      await p.route('**/*', async (route) => {
        const r = route.request()
        const body = r.postData()
        if (craft && r.method() === 'POST' && r.headers()['next-action'] && body && body.includes('"config"')) {
          try { const arr = JSON.parse(body); craft(arr[0].config); sent++; return route.continue({ postData: JSON.stringify(arr) }) } catch { /* not this one */ }
        }
        return route.continue().catch(() => {})
      })
      const stored = () => { const v = sql(`select ifnull((select value from settings where key = 'menu'), '{}')`); return JSON.parse(v) }
      const press = async () => { await sw.click(); await p.waitForTimeout(1500) }   // the DS Switch's input is hidden: its wrapping label
      craft = (c) => { c.homes = { ...(c.homes || {}), Marketing: 'projects' } }
      await press()
      ok(sent >= 1, 'the save went out with Marketing’s home set to Projects')
      ok(stored().homes?.Marketing !== 'projects', `refused — Marketing’s home isn’t stored (${JSON.stringify(stored().homes ?? {})})`)
      ok(/Marketing can’t open Projects/.test(await snackText(p)), `the rule, said (“${await snackText(p)}”)`)
      craft = (c) => { c.opensOn = { lead: { ...((c.opensOn || {}).lead || {}), Marketing: 'quotes' }, project: (c.opensOn || {}).project || {} } }
      await press()
      ok(((stored().opensOn ?? {}).lead ?? {}).Marketing !== 'quotes', `refused — Marketing’s leads don't open on Quotes (${JSON.stringify(stored().opensOn ?? {})})`)
      ok(/Marketing can’t open a lead on that tab/.test(await snackText(p)), `the rule, said (“${await snackText(p)}”)`)
      craft = (c) => { c.homes = { ...(c.homes || {}), Accounting: 'projects' }; c.opensOn = { lead: { ...((c.opensOn || {}).lead || {}), Accounting: 'quotes' }, project: { ...((c.opensOn || {}).project || {}), Marketing: 'design', Accounting: 'files' } } }
      await press()
      const s = stored()
      ok(!s.homes?.Accounting && !(s.opensOn?.lead ?? {}).Accounting && !(s.opensOn?.project ?? {}).Accounting && !(s.opensOn?.project ?? {}).Marketing, `OpenMaison's rows are never the studio's: none of them stored (${JSON.stringify({ homes: s.homes, opensOn: s.opensOn })})`)
      await shot(p, 'fx3-r4-menu-refused-1440')
      await ctx.close()
      /* the menu as it was (the switch the saves rode on turned the Dashboard off) */
      if (menuBefore === '<none>') sql(`delete from settings where key = 'menu'`); else sql(`update settings set value = '${menuBefore.replace(/'/g, "''")}' where key = 'menu'`)
    })

    await step('R5 · a client who isn’t signed in sees the quote’s pictures', async () => {
      backup('quotes', `id = '${Q}'`)
      backup('quote_items', `quote_id = '${Q}'`)
      backup('quote_templates', `id = '${TPL}'`)
      backup('quote_template_versions', `template_id = '${TPL}'`)
      backup('quote_files', `quote_id = '${Q}'`, 'file_id')
      backup('lead_files', `id in ('${PIC}', '${PDF}')`)
      backup('lead_file_images', `file_id in ('${PIC}', '${PDF}')`, 'file_id')
      backup('lead_file_thumbs', `file_id in ('${PIC}', '${PDF}')`, 'file_id')
      /* a picture and a drawing uploaded to the quote's own lead (their bytes kept, as uploadFile keeps them) */
      const copyFile = (from, id, thumb) => {
        sql(`drop table if exists fx3_f; create table fx3_f as select * from lead_files where id = '${from}'; update fx3_f set id = '${id}', lead_id = '${LEAD}', parent_id = null, thumb = '${thumb}', deleted_at = null; insert or replace into lead_files select * from fx3_f; drop table fx3_f`)
        sql(`insert or replace into lead_file_images (file_id, data) select '${id}', data from lead_file_images where file_id = '${from}'`)
        sql(`insert or replace into lead_file_thumbs (file_id, data) select '${id}', data from lead_file_thumbs where file_id = '${from}'`)
      }
      copyFile(FOREIGN, PIC, `/files/img/${PIC}`)
      copyFile(PDF_FROM, PDF, `/files/thumb/${PDF}`)
      ok(sql(`select count(*) from lead_file_images where file_id = '${PIC}'`) === '1' && sql(`select count(*) from lead_file_thumbs where file_id = '${PDF}'`) === '1', 'the probe’s files keep their bytes')
      /* the quote prints through a template that shows photos (section pictures are on unless turned off) */
      const f = writeJson('design.json', DESIGN)
      sql(`insert or replace into quote_templates (id, name, kind, is_default, created_at, status, version, paper, design_json, defaults_json, updated_at, updated_by, published_at) select '${TPL}', 'Probe FX3', kind, 0, created_at, 'published', 1, 'A4', cast(readfile('${f}') as text), defaults_json, strftime('%s','now'), 'dane', strftime('%s','now') from quote_templates where is_default = 1 and deleted_at is null limit 1`)
      sql(`insert or replace into quote_template_versions (id, template_id, version, design_json, defaults_json, note, published_at, published_by) values ('probe-fx3-v1', '${TPL}', 1, cast(readfile('${f}') as text), '{}', 'probe', strftime('%s','now'), 'dane')`)
      sql(`update quotes set template_id = '${TPL}', template_version = 1, client_view_json = null, view_token = '${VIEW}', files_visible = 1 where id = '${Q}'`)
      sql(`update quote_items set thumb = '/files/img/${PIC}', thumb_count = 1 where id in ('${KITCHEN}', '${KITCHEN_LINE}'); update quote_items set thumb = '/files/img/${FOREIGN}', thumb_count = 1 where id = '${BATH_LINE}'`)
      sql(`delete from quote_files where quote_id = '${Q}'; insert into quote_files (quote_id, file_id, created_at) values ('${Q}', '${PDF}', strftime('%s','now'))`)

      const out = await b.newContext({ viewport: { width: 1440, height: 1100 } })
      await out.addCookies([{ name: 'om_seen', value: 'out', domain: 'localhost', path: '/' }])
      const c = await page(out, 'confirm-out')
      ok((await c.request.get(`${BASE}/files/img/${PIC}`)).status() === 401, 'this browser is signed out: the studio’s own picture route answers 401')
      await go(c, `/confirm/${Q}`, 2000)
      await c.locator('[data-page]').first().waitFor({ timeout: 20000 }).catch(() => {})
      const sec = await waitLoaded(c, `[data-section-picture="${KITCHEN}"] img`)
      ok(sec.length >= 1 && sec.every((x) => x.loaded), `/confirm: the Kitchen section's picture loads (${JSON.stringify(sec)})`)
      ok(sec.every((x) => x.src && x.src.startsWith('/f/')), '…at the file’s share address')
      const line = await waitLoaded(c, `tr[data-line-id="${KITCHEN_LINE}"] img`)
      ok(line.length >= 1 && line.every((x) => x.loaded), `/confirm: the Kitchen line's photo loads (${JSON.stringify(line)})`)
      const foreign = await pictures(c, `tr[data-line-id="${BATH_LINE}"] img`)
      ok(foreign.length >= 1 && foreign.every((x) => x.src === `/files/img/${FOREIGN}`), `another lead's file is never signed for this quote (${JSON.stringify(foreign.map((x) => x.src))})`)
      const html = await c.content()
      ok(!html.includes(`/f/${FOREIGN}.`), '…its share address appears nowhere on the page')
      ok(!html.includes(`/files/img/${PIC}`), 'the page carries no studio address of the quote’s own picture')
      const fileLink = c.locator('[data-testid="confirm-files"] a').first()
      const href = await fileLink.getAttribute('href').catch(() => null)
      /* (the bug-hunt 2026-11-21, a deliberate change — FX4, FX3's question 3) the link is the file itself, no longer its first-page picture */
      ok(href && href.startsWith(`/f/${PDF}.`) && !href.includes('thumb'), `“Files from …” links the drawing at its share address (${href})`)
      if (href) { const r = await c.request.get(BASE + href); ok(r.status() === 200, `…and it opens signed out (${r.status()} ${r.headers()['content-type']})`) }
      await c.locator(`[data-section-picture="${KITCHEN}"]`).first().scrollIntoViewIfNeeded().catch(() => {})
      await shot(c, 'fx3-r5-confirm-signed-out-1440')
      /* the view-only link */
      await go(c, `/quote/${VIEW}`, 2000)
      const v = await waitLoaded(c, `[data-section-picture="${KITCHEN}"] img, tr[data-line-id="${KITCHEN_LINE}"] img`)
      ok(v.length >= 2 && v.every((x) => x.loaded), `/quote/<token>: the section picture and the line photo load (${JSON.stringify(v)})`)
      await c.close(); await out.close()
      /* a phone, signed out: the reading cards' section picture */
      const ph = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
      await ph.addCookies([{ name: 'om_seen', value: 'out', domain: 'localhost', path: '/' }])
      const m = await page(ph, 'confirm-390')
      await go(m, `/confirm/${Q}`, 2000)
      const card = await waitLoaded(m, '[data-testid="reading-section-picture"] img')
      ok(card.length >= 1 && card.every((x) => x.loaded), `390: the Kitchen card's picture loads (${JSON.stringify(card)})`)
      await m.locator('[data-testid="reading-section-picture"]').first().scrollIntoViewIfNeeded().catch(() => {})
      await shot(m, 'fx3-r5-confirm-signed-out-390')
      await ph.close()
      /* the studio's own Preview is unchanged — its addresses are the studio's */
      const st = await b.newContext({ viewport: { width: 1440, height: 1100 } }); const s = await page(st, 'preview')
      await go(s, `/quotes/${Q}/preview`, 2000)
      await s.locator('[data-page]').first().waitFor({ timeout: 20000 }).catch(() => {})
      const own = await waitLoaded(s, `[data-section-picture="${KITCHEN}"] img`)
      ok(own.length >= 1 && own.every((x) => x.loaded && x.src === `/files/img/${PIC}`), `the studio's Preview keeps the studio's address (${JSON.stringify(own)})`)
      await st.close()
      restoreAll(); BK.length = 0
      ok(sql(`select count(*) from lead_files where id in ('${PIC}', '${PDF}')`) === '0' && sql(`select ifnull(view_token, '') from quotes where id = '${Q}'`) === '', 'put back: the probe’s files and the quote')
    })

    await step('R6 · a milestone’s photos under a finger: a 44 box each, two side by side never take each other’s taps', async () => {
      /* (the sales demo 2026-12-01, a deliberate change) the demo's one update with two files on a milestone carries a photo and a PDF now, so no row shows two
         photos. The rule needs one: the probe adds a second photo to that published update in its own copy (a Files picture no update carries) and takes it off in `finally` */
      const upd = sql(`select u.id from project_updates u where u.project_id = '${P}' and u.status = 'published' and u.deleted_at is null and u.milestone_id is not null and exists (select 1 from project_update_files f join lead_files l on l.id = f.file_id where f.update_id = u.id and l.kind = 'image') limit 1`)
      const pic2 = sql(`select l.id from lead_files l join projects pr on pr.lead_id = l.lead_id where pr.id = '${P}' and l.kind = 'image' and l.deleted_at is null and l.thumb is not null and not exists (select 1 from project_update_files f where f.file_id = l.id) order by l.created_at limit 1`)
      if (upd && pic2) { sql(`insert into project_update_files (update_id, file_id, position, created_at) values ('${upd}', '${pic2}', 9, strftime('%s','now'))`); r6Link = { upd, pic2 } }
      const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); const p = await page(ctx, 'r6')
      await go(p, `/projects/${P}/schedule`, 1500)
      const tl = p.locator('[data-testid="schedule-view"] button, [data-testid="schedule-view"] [role="radio"]', { hasText: 'Bars' }).first()   // (the consistency round 2026-11-25, a deliberate change — F2, Q8) the switch reads "Rows · Bars"; the bars are the timeline
      if (await tl.count()) { await tl.click(); await settle(p, 1200) }
      /* (the standard page 2026-11-25, a deliberate change) back to the pre-24-Nov reading: the demo's Schedule has no top above its summary again */
      const groups = await p.locator('[data-testid="milestone-photos"]').evaluateAll((gs) => gs.map((g) => {
        const links = [...g.querySelectorAll('a[data-testid="milestone-photo"]')]
        const at = (x, y) => { const el = document.elementFromPoint(x, y); const a = el && el.closest('a[data-testid="milestone-photo"]'); return a ? links.indexOf(a) : -1 }
        const boxes = links.map((a) => a.getBoundingClientRect())
        const out = { n: links.length, drawn: boxes.map((r) => [Math.round(r.width), Math.round(r.height)]), radius: links.map((a) => getComputedStyle(a).borderRadius), hits: [] }
        boxes.forEach((r, i) => {
          const cy = r.top + r.height / 2, cx = r.left + r.width / 2
          out.hits.push({ i, above: at(cx, r.top - 5), below: at(cx, r.bottom + 5), ...(i === 0 ? { left: at(r.left - 5, cy) } : {}), ...(i === links.length - 1 ? { right: at(r.right + 5, cy) } : {}), edgeIn: i === 0 && links.length > 1 ? at(r.right - 1, cy) : undefined })
        })
        if (links.length > 1) { const a = boxes[0], c = boxes[1], cy = a.top + a.height / 2, mid = (a.right + c.left) / 2; out.gap = { nearFirst: at(Math.round(mid) - 1, cy), nearSecond: at(Math.round(mid) + 1, cy), firstEdge: at(a.right - 1, cy), secondEdge: at(c.left + 1, cy) } }
        return out
      }))
      ok(groups.length >= 1, `the Timeline draws milestone photos (${groups.length} rows)`)
      ok(groups.every((g) => g.drawn.every(([w, h]) => w === 32 && h === 32) && g.radius.every((r) => r === '4px')), 'drawn as before: 32 × 32, radius 4', groups.map((g) => g.drawn))
      ok(groups.every((g) => g.hits.every((h) => h.above === h.i && h.below === h.i)), 'a finger 5 above or below a photo opens that photo (44 tall)', groups.map((g) => g.hits))
      ok(groups.every((g) => g.hits[0].left === 0 && g.hits[g.n - 1].right === g.n - 1), 'and 5 beyond its outer side', groups.map((g) => g.hits))
      const pairs = groups.filter((g) => g.n > 1)
      ok(pairs.length >= 1, `a row with two photos side by side (${pairs.length})`)
      ok(pairs.every((g) => g.gap.firstEdge === 0 && g.gap.secondEdge === 1 && g.gap.nearFirst === 0 && g.gap.nearSecond === 1), 'two side by side split the 4 between them — the edge of either square opens that square', pairs.map((g) => g.gap))
      await p.locator('[data-testid="milestone-photos"]').last().scrollIntoViewIfNeeded().catch(() => {})
      await shot(p, 'fx3-r6-schedule-1024-touch')
      await ctx.close()
      /* a mouse: nothing changed — no box beyond the square */
      const desk = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const d = await page(desk, 'r6-desk')
      await go(d, `/projects/${P}/schedule`, 1500)
      const dt = d.locator('[data-testid="schedule-view"] button, [data-testid="schedule-view"] [role="radio"]', { hasText: 'Timeline' }).first()
      if (await dt.count()) { await dt.click(); await settle(d, 1000) }
      const mouse = await d.locator('a[data-testid="milestone-photo"]').first().evaluate((a) => { const r = a.getBoundingClientRect(); const el = document.elementFromPoint(r.left - 4, r.top + r.height / 2); return { w: Math.round(r.width), h: Math.round(r.height), outside: !!(el && el.closest('a[data-testid="milestone-photo"]') === a) } }).catch(() => null)
      ok(mouse && mouse.w === 32 && mouse.h === 32 && !mouse.outside, `with a mouse the photo is its drawn 32 (${JSON.stringify(mouse)})`)
      await desk.close()
    })

    await step('N1 · 320: the Needs rows give the words the row’s width', async () => {
      for (const [w, narrow] of [[320, true], [390, false]]) {
        const ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: true, hasTouch: true }); const p = await page(ctx, `n1-${w}`)
        await goDash(p)
        const rows = await p.locator(`${PAGE} [data-slot="needs"] [data-inbox-row]`).evaluateAll((rs) => rs.filter((r) => r.getBoundingClientRect().height > 0).map((r) => {
          const main = r.firstElementChild, act = r.querySelector('[data-row-actions]'), row = r.getBoundingClientRect()
          const m = main.getBoundingClientRect(), a = act ? act.getBoundingClientRect() : null
          const more = r.querySelector(':scope > :last-child [aria-haspopup="menu"]'), k = more ? more.getBoundingClientRect() : null
          return { row: Math.round(row.width), main: Math.round(m.width), actTop: a ? Math.round(a.top) : null, actMid: a ? Math.round(a.top + a.height / 2) : null, mainBottom: Math.round(m.bottom), actRight: a ? Math.round(row.right - a.right) : null,
                   moreTop: k ? Math.round(k.top - row.top) : null, moreRight: k ? Math.round(row.right - k.right) : null }
        }))
        ok(rows.length >= 1, `${w}: Needs your attention draws rows (${rows.length})`)
        const sideways = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
        /* (the phone pass 2026-11-29, a deliberate change — REG-7260) every phone width now: the words take the row's width less the ⋮'s
           top-right corner, and the one verb sits on the row's foot line under them (its text button reaches 4 up into the words' line) */
        void narrow
        ok(rows.every((r) => r.main >= r.row - 60), `${w}: the words take the row's width beside the ⋮'s corner (${rows.map((r) => `${r.main}/${r.row}`).join(' ')}) (the phone pass 2026-11-29, a deliberate change)`)
        ok(rows.filter((r) => r.actMid !== null).every((r) => r.actMid > r.mainBottom), `${w}: the verb on its own line under them (the phone pass 2026-11-29, a deliberate change)`)
        ok(rows.every((r) => r.moreTop !== null && r.moreTop <= 8 && r.moreRight <= 8), `${w}: the row's ⋮ at its top-right corner (${rows.map((r) => `${r.moreTop},${r.moreRight}`).join(' ')}) (the phone pass 2026-11-29, a deliberate change)`)
        ok(!sideways, `${w}: no sideways scroll`)
        await p.locator(`${PAGE} [data-slot="needs"]`).first().scrollIntoViewIfNeeded().catch(() => {})
        await p.locator(`${PAGE} [data-slot="needs"]`).first().screenshot({ path: path.join(dir, `fx3-n1-needs-${w}.png`) }).catch(() => {})
        await ctx.close()
      }
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 5))
  } finally {
    if (r6Link) sql(`delete from project_update_files where update_id = '${r6Link.upd}' and file_id = '${r6Link.pic2}'`)
    try { restoreAll() } catch (e) { console.log('  ✗ restore:', e.message) }
    for (const m of people) sql(`update members set is_you = ${m.you ? 1 : 0}, dashboard_prefs = ${m.prefs == null ? 'null' : `'${String(m.prefs).replace(/'/g, "''")}'`} where id = '${m.id}'`)
    if (menuBefore === '<none>') sql(`delete from settings where key = 'menu'`); else sql(`update settings set value = '${menuBefore.replace(/'/g, "''")}' where key = 'menu'`)
    await b.close()
  }
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
