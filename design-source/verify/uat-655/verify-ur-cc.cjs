// UAT round 2026-11-02 · round 4 · CC — what the client sees in Files; what the email integration reads; one person, several studios. One block
// per row, each asserting its rule:
//  639 (+646)  Files says, on every file and folder, whether the client can see it — the eye and its reasons (marked Shown, with a shown folder, a
//              published update's media, a shared choice's picture, the floor plan, an issue's or a message's photo, their own proof); the Client
//              column's word; the eye's set IS what the portal serves (the one rule, lib/portal/files.ts — checked file by file against the client's
//              own session); a folder's ⋮ › Show this folder to {client} shows what's inside and what is added later (Undo; a project's own
//              folder refused, on the page and on the server); an upload asks who sees it (remembered; a shown folder says so instead); Filters ›
//              Who sees it; the viewer's Information › Who sees it; a move into a shown folder says the client sees it; a new project's
//              "Shared with client" starter folder, shown; Activity's line; 390 touch.
//  640 (+638)  Company › Integrations: "What we read" on the forwarding card and the Gmail card — the access asked, the code's own list of
//              platforms and domains, what is kept, that nothing else is read, the forwarding address as the private way — before and after
//              Connect Gmail, at 1440 and 390.
//  648 (+344)  One person in several studios: Add member takes an email another studio has and says so (by its name only); sign-in asks
//              "Choose a studio" after the code (names and roles), remembers the pick on this browser, and the studio menu's Your studios
//              switches; the server refuses a studio that isn't the person's and a pick with no checked code.
// Run against `next start` on a scratch copy of the demo DB — never local.db. Everything it writes is put back in `finally` (and the studios it
// starts beside the scratch DB go).
// Usage: BASE=http://localhost:3908 NODE_PATH=<repo>/node_modules node verify-ur-cc.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'cc')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3908'
const REPO = path.resolve(__dirname, '../../..')
const HOME = `${path.resolve(DB)}.studios`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (file, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${file}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim()
const jsonOn = (file, q) => { const out = execSync(`sqlite3 -cmd ".timeout 30000" -json "${file}" "${shq(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sql = (q) => sqlOn(DB, q)
const json = (q) => jsonOn(DB, q)
const one = (q) => sql(q).split('\n')[0] ?? ''
const oneSoon = async (q, ms = 10000) => { const t = Date.now(); let v = one(q); while (!v && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = one(q) } return v }   // a row an upload is still writing
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `ur-cc-${process.pid}.sql`); fs.writeFileSync(f, text); execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`, { maxBuffer: 256 * 1024 * 1024 }); fs.unlinkSync(f) }
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const made = () => { try { return fs.readdirSync(HOME).filter((f) => /^[a-z0-9-]+-[a-f0-9]{8}\.db$/.test(f)).sort() } catch { return [] } }
/* (the consistency round 2026-11-25, a deliberate change) the regression now copies Urban Home Design (the demo's persona studio, `<db>.studios/
   urban-home.db`, every demo member a member there too) beside each probe's DB: it was found there, so it counts among a person's studios and stays */
const FOUND = (() => { try { return fs.readdirSync(HOME) } catch { return [] } })()
const UH = FOUND.includes('urban-home.db') ? (() => { try { return execSync(`sqlite3 -cmd ".timeout 30000" "${path.join(HOME, 'urban-home.db')}" "select role from members where lower(email) = 'huimin@demostudio.sg' and is_active = 1"`).toString().trim() } catch { return '' } })() : ''
const foundStudio = (f) => FOUND.some((k) => f === k || (/\.db$/.test(k) && f.startsWith(k)))   // a found studio and its -wal / -shm

/* the server's action ids (the build's manifest) — a crafted call, as a request made by hand would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args, cookie = '') {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}

const BEN = one(`select id from leads where name = 'Benjamin Han' and deleted_at is null`)
const PID = one(`select id from projects where lead_id = '${BEN}' and deleted_at is null`)
const BEN_PHONE = one(`select p.phone from homeowner_lead_links h join homeowner_profiles p on p.id = h.homeowner_id where h.lead_id = '${BEN}' and h.withdrawn_at is null limit 1`)
const SLUG = one(`select slug from portal_addresses where retired_at is null`)
const FILES = `/projects/${PID}/files`
const folderId = (name) => one(`select id from lead_files where lead_id = '${BEN}' and kind = 'folder' and name = '${name.replace(/'/g, "''")}' and parent_id is null and deleted_at is null`)

;(async () => {
  const b = await chromium.launch()
  const errors = []
  if (fs.existsSync(HOME) && made().length) { console.log(`  ✗ ${HOME} already holds studios — start from a clean scratch copy`); process.exit(1) }
  if (!BEN || !PID || !BEN_PHONE || !SLUG) { console.log('  ✗ the demo’s Benjamin Han, his project, his portal link or the portal’s address is missing'); process.exit(1) }
  { const w = await b.newPage(); await w.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await w.waitForTimeout(2500); await w.close() }   // the app's own lazy writes first
  const you0 = sql(`select id from members where is_you = 1`)
  const TABLES = sql(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%' order by name`).split('\n').filter(Boolean)
  const hashOf = (t) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "select * from \\"${t}\\" order by rowid" | shasum`).toString().trim()
  const before = new Map(TABLES.map((t) => [t, hashOf(t)]))
  const kept = new Map(TABLES.map((t) => [t, json(`select * from "${t}"`)]))
  const putBack = () => {
    const changed = TABLES.filter((t) => hashOf(t) !== before.get(t))
    if (!changed.length) return changed
    let text = 'PRAGMA foreign_keys = OFF;\nBEGIN;\n'
    for (const t of changed) {
      text += `DELETE FROM "${t}";\n`
      for (const r of kept.get(t)) text += `INSERT INTO "${t}" (${Object.keys(r).map((k) => `"${k}"`).join(',')}) VALUES (${Object.values(r).map(lit).join(',')});\n`
    }
    text += `UPDATE members SET is_you = (id = '${you0}');\nCOMMIT;\n`
    sqlFile(text)
    return changed
  }
  const desk = (o = {}) => b.newContext({ viewport: { width: 1440, height: 1024 }, ...o })
  const phoneCtx = () => b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const out = (ctx) => ctx.addCookies([{ name: 'om_seen', value: 'out', url: BASE }])
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 900) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, ms) }
  const shot = (p, n, full = false) => p.screenshot({ path: path.join(dir, `${n}.png`), fullPage: full }).catch(() => {})
  const snackText = async (p) => (await p.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ')
  const waitSnack = async (p, re) => { for (let i = 0; i < 40; i++) { const t = await snackText(p); if (re.test(t)) return t; await p.waitForTimeout(200) } return snackText(p) }
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return p }
  const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '')
  const ready = async (p, testId) => { await p.waitForFunction((id) => { const e = document.querySelector(`[data-testid="${id}"]`); return !!e && !e.closest('[inert]') }, testId, { timeout: 15000 }).catch(() => {}); await settle(p, 300) }
  /* the tiles on screen: id, name, the eye's reasons */
  const tiles = (p) => p.locator('[data-testid="file-tile"]').evaluateAll((els) => els.map((e) => { const m = e.querySelector('[data-testid="file-shown-mark"]'); return { id: e.getAttribute('data-kb-id'), name: (e.querySelector('button[aria-label^="Actions for "]')?.getAttribute('aria-label') ?? '').slice('Actions for '.length), why: m?.getAttribute('aria-label') ?? null, kinds: m?.getAttribute('data-reach') ?? '' } }))
  const openFolder = async (p, name) => { await p.getByRole('button', { name: `Open ${name}`, exact: true }).click(); await settle(p, 1200) }
  const folderMenu = async (p, name) => { await p.getByRole('button', { name: `Actions for ${name}`, exact: true }).first().click(); await settle(p, 400); return p.locator('[data-testid="folder-show"]').last() }
  const filterWho = async (p, label) => {
    await p.getByRole('button', { name: /^Filters/ }).first().click(); await settle(p, 400)
    const d = p.locator('[data-testid="files-filters"]')
    await d.getByRole('tab', { name: /Who sees it/ }).click(); await settle(p, 200)
    if (label) await d.getByRole('button', { name: label }).click()
    await settle(p, 400); await d.getByRole('button', { name: 'Done' }).click(); await settle(p, 800)
  }
  const clearFilters = async (p) => { await p.getByRole('button', { name: /^Filters/ }).first().click(); await settle(p, 400); const d = p.locator('[data-testid="files-filters"]'); await d.getByRole('button', { name: 'Clear' }).click(); await settle(p, 300); await d.getByRole('button', { name: 'Done' }).click(); await settle(p, 800) }
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  const tmpFile = (name) => { const f = path.join(os.tmpdir(), name); fs.writeFileSync(f, PNG); return f }
  const portal = async (ctx) => { const p = await page(ctx, 'portal'); await go(p, `/my/${SLUG}/login`); await p.locator('input[type="tel"]').fill(BEN_PHONE); await p.getByRole('button', { name: 'Send me a code' }).click(); await settle(p, 1000); await p.locator('[data-testid="portal-digit"]').first().fill('482913'); await p.getByRole('button', { name: /Open my/ }).click(); await p.waitForURL(/\/my\/[^/]+$/, { timeout: 10000 }).catch(() => {}); await settle(p, 1000); return p }
  const serves = async (pp, id) => [200, 206, 307].includes((await pp.request.get(BASE + `/my/${SLUG}/file/${id}`, { maxRedirects: 0 })).status())
  const liveFiles = () => json(`select id, name from lead_files where lead_id = '${BEN}' and kind <> 'folder' and deleted_at is null`)
  const firstName = 'Benjamin'

  try {
    // ── 639 (+646) · what the client sees, in Files ──────────────────────────────────────────────────────────────────────────────────
    console.log('639 (+646) · Files says what the client sees')
    {
      const C = await desk(); const s = await page(C, 'files')
      const PC = await desk(); const pp = await portal(PC)
      ok(/\/my\/[^/]+$/.test(pp.url()), 'the client signs in to their portal (any six digits)')
      await go(s, FILES, 1500)
      const root = await tiles(s)
      let plan = root.find((t) => /^Floor plan/.test(t.name))
      /* (the sales demo 2026-12-01, a deliberate change) R209 filed the demo's floor plan inside a folder: when the root doesn't list it, the probe opens the folder the record says it is in (and comes back) */
      if (!plan) {
        const fid = one(`select parent_id from lead_files where lead_id = '${BEN}' and name like 'Floor plan%' and shown_to_client_at is not null and deleted_at is null limit 1`)
        if (fid) { await go(s, `${FILES}?folder=${fid}`, 1500); plan = (await tiles(s)).find((t) => /^Floor plan/.test(t.name)); await go(s, FILES, 1500) }
      }
      ok(!!plan && /Shown to Benjamin/.test(plan.why ?? '') && plan.kinds.split(' ').includes('shown'), 'a file marked Shown wears the eye — “Shown to Benjamin”')
      ok(root.some((t) => !t.why), '…and a file only the studio sees wears none')
      await shot(s, '639-files-root-1440')
      /* Site updates: the published update's media carry the eye with its day; a draft's or a review's carry none */
      await openFolder(s, 'Site updates')
      const su = await tiles(s)
      const published = new Set(json(`select uf.file_id as id from project_update_files uf join project_updates u on u.id = uf.update_id join projects p on p.id = u.project_id where p.lead_id = '${BEN}' and u.status = 'published' and u.deleted_at is null`).map((r) => r.id))
      ok(su.length > 0 && su.every((t) => (!!t.why && t.kinds.includes('update')) === published.has(t.id)), `in Site updates exactly the published update’s media wear the eye (${su.filter((t) => t.why).length} of ${su.length})`)
      ok(su.filter((t) => t.why).every((t) => /Seen in the update of \d{1,2} [A-Z][a-z]{2}/.test(t.why)), '…its tooltip says “Seen in the update of {day}”')
      await shot(s, '639-site-updates-1440')
      /* the list's Client column says how: "In an update" */
      await s.getByRole('radio', { name: 'List view' }).or(s.getByRole('button', { name: 'List view' })).first().click(); await settle(s, 800)
      const cells = await s.locator('[data-testid="file-shown-cell"]').allInnerTexts()
      ok(cells.length > 0 && cells.every((c) => /In an update/.test(c)), `the list’s Client column reads “In an update” (${cells.length})`)
      await s.getByRole('radio', { name: 'Grid view' }).or(s.getByRole('button', { name: 'Grid view' })).first().click(); await settle(s, 600)

      /* the one rule: Files' eye ⇔ the portal serves it — every live file of the lead, by id, against the client's own session */
      await go(s, FILES, 1200)
      await filterWho(s, 'Shown to Benjamin')
      const seen = new Set((await tiles(s)).map((t) => t.id))
      ok((await tiles(s)).every((t) => !!t.why), 'Filters › Who sees it › Shown to Benjamin lists only files with the eye')
      await shot(s, '639-filter-shown-1440')
      await clearFilters(s); await filterWho(s, 'Only the studio')
      const studioOnly = await tiles(s)
      ok(studioOnly.length > 0 && studioOnly.every((t) => !t.why), '…and Only the studio, only files without it')
      await clearFilters(s)
      let agree = 0, disagree = []
      for (const f of liveFiles()) { const servedNow = await serves(pp, f.id); if (servedNow === seen.has(f.id)) agree++; else disagree.push(`${f.name} (${servedNow ? 'served' : 'not served'})`) }
      ok(!disagree.length && agree > 5, `the eye is exactly what the portal serves — ${agree} files agree${disagree.length ? `; differ: ${disagree.slice(0, 4).join(', ')}` : ''}`)

      /* a folder's ⋮ › Show this folder to Benjamin — what's inside shows, and what is added later; Undo; Activity */
      const QB = folderId('Quotes & BOQ')
      const inside = json(`select id, name from lead_files where parent_id = '${QB}' and deleted_at is null and kind <> 'folder'`)
      ok(inside.length > 0 && !(await serves(pp, inside[0].id)), `before: “Quotes & BOQ” is the studio’s — ${inside[0]?.name ?? 'its file'} is not served`)
      let row = await folderMenu(s, 'Quotes & BOQ')
      ok(/^Show this folder to Benjamin/.test(await text(row)) && (await row.getAttribute('aria-disabled')) !== 'true', 'the folder’s ⋮ offers “Show this folder to Benjamin”, with what it does')
      await shot(s, '639-folder-menu-1440')
      await row.click()
      const t1 = await waitSnack(s, /is shown to Benjamin/)
      ok(/“Quotes & BOQ” is shown to Benjamin, with the file/.test(t1) && /Undo/.test(t1), `the snackbar says it, with Undo (“${t1.slice(0, 80)}”)`)
      ok(!!one(`select shown_to_client_at from lead_files where id = '${QB}'`), 'the folder is marked shown')
      ok(one(`select count(*) from lead_events where lead_id = '${BEN}' and kind = 'file_shown' and json_extract(detail, '$.kind') = 'folder' and json_extract(detail, '$.id') = '${QB}'`) === '1', 'one Activity record for it')
      await settle(s, 800)
      ok(await s.locator('[data-testid="folder-shown-mark"]').count() >= 1, 'the folder card carries the eye')
      ok(await serves(pp, inside[0].id), '…and the portal now serves the file inside it')
      await shot(s, '639-folder-shown-1440')
      await openFolder(s, 'Quotes & BOQ')
      const qt = await tiles(s)
      ok(qt.length > 0 && qt.every((t) => /with the folder “Quotes & BOQ”/.test(t.why ?? '') && t.kinds.includes('folder')), 'inside, every file says “Shown to Benjamin with the folder “Quotes & BOQ””')
      ok(await s.locator('[data-testid="folder-shown-mark"]').count() >= 1, 'the open folder’s crumb carries the eye too')
      await s.getByRole('button', { name: `Actions for ${qt[0].name}` }).click(); await settle(s, 400)
      const fileRow = s.getByRole('menuitem', { name: /Show to client/ })
      ok((await fileRow.getAttribute('aria-disabled')) === 'true' && /Shown with the folder “Quotes & BOQ”/.test(await text(fileRow)), 'its own Show to client rests and says why — shown with the folder')
      await s.keyboard.press('Escape'); await settle(s, 300)
      /* an upload into a shown folder: nothing to choose, the dialog says so — and the portal serves it with no mark of its own */
      await s.locator('[data-testid="files-picker"]').setInputFiles(tmpFile('cc-into-shown.png')); await settle(s, 600)
      ok(/“Quotes & BOQ” is shown to Benjamin — Benjamin sees what you add here/.test(await text(s.locator('[data-testid="upload-who-folder"]'))) && await s.locator('[data-testid="upload-who"]').count() === 0, 'an upload into it says the client sees it — no choice to make')
      await shot(s, '639-upload-into-shown-1440')
      await s.locator('[data-testid="upload-who-go"]').click()
      const t2 = await waitSnack(s, /File uploaded/)
      ok(/File uploaded — Benjamin sees it/.test(t2), `…“File uploaded — Benjamin sees it”`)
      const added = await oneSoon(`select id from lead_files where parent_id = '${QB}' and name = 'cc-into-shown.png' and deleted_at is null`)
      ok(!!added && !one(`select shown_to_client_at from lead_files where id = '${added}'`) && await serves(pp, added), 'what is added later shows with the folder (no mark of its own) — the portal serves it')
      /* the client's Files lists it */
      await go(pp, `/my/${SLUG}/files`, 1200)
      ok((await pp.locator('[data-testid="portal-file"]').allInnerTexts()).some((t) => /cc-into-shown\.png/.test(t)), 'the client’s Files page lists it')
      /* Stop showing → the folder's files leave the portal; Activity says both */
      await go(s, FILES, 1200)
      row = await folderMenu(s, 'Quotes & BOQ')
      ok(/^Stop showing this folder/.test(await text(row)), 'the ⋮ now offers “Stop showing this folder”')
      await row.click(); await waitSnack(s, /no longer shown/)
      ok(!one(`select shown_to_client_at from lead_files where id = '${QB}'`) && !(await serves(pp, added)) && !(await serves(pp, inside[0].id)), 'stopped: the folder’s files leave the portal')
      await go(s, `/projects/${PID}/activity`, 1200)
      const act = await text(s.locator('[data-testid="activity-popup"]'))   // (the project page 2026-11-24, a deliberate change) the Activity popup over the Schedule
      ok(/showed the folder “Quotes & BOQ” and everything in it to Benjamin Han/.test(act) && /stopped showing the folder “Quotes & BOQ” to Benjamin Han/.test(act), 'Activity names the folder shown and stopped')

      /* a project's own folder is never shown whole — the row says why; the server refuses a crafted call */
      await go(s, FILES, 1200)
      row = await folderMenu(s, 'Payments')
      ok((await row.getAttribute('aria-disabled')) === 'true' && /The project files its receipts here/.test(await text(row)), 'Payments’ ⋮: the row rests and says why')
      await s.keyboard.press('Escape'); await settle(s, 300)
      const r = await call('app/leads/files-actions.ts', 'setFolderShown', FILES, [folderId('Payments'), true])
      ok(/files the project’s own records/.test(r.value) && !one(`select shown_to_client_at from lead_files where id = '${folderId('Payments')}'`), 'the server refuses it too, with the rule')

      /* an upload asks who sees it — Only the studio first, remembered on this browser */
      const before = Number(one(`select count(*) from lead_files where lead_id = '${BEN}'`))
      await s.locator('[data-testid="files-picker"]').setInputFiles(tmpFile('cc-cancelled.png')); await settle(s, 600)
      ok((await s.locator('[data-testid="upload-who-studio"]').getAttribute('aria-checked')) === 'true' && /Also Benjamin/.test(await text(s.locator('[data-testid="upload-who-client"]'))), 'an upload asks “Who sees it” — Only the studio · Also Benjamin, the studio first')
      await shot(s, '639-upload-who-1440')
      await s.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click(); await settle(s, 600)
      ok(Number(one(`select count(*) from lead_files where lead_id = '${BEN}'`)) === before, 'Cancel uploads nothing')
      await s.locator('[data-testid="files-picker"]').setInputFiles(tmpFile('cc-for-client.png')); await settle(s, 600)
      await s.locator('[data-testid="upload-who-client"]').click(); await s.locator('[data-testid="upload-who-go"]').click()
      const forClient = await oneSoon(`select id from lead_files where lead_id = '${BEN}' and name = 'cc-for-client.png' and deleted_at is null`)
      const t3 = await waitSnack(s, /File uploaded — Benjamin sees it/)
      ok(!!forClient && !!one(`select shown_to_client_at from lead_files where id = '${forClient}'`) && /Benjamin sees it/.test(t3) && await serves(pp, forClient), '“Also Benjamin”: it lands marked Shown — the portal serves it')
      ok(one(`select count(*) from lead_events where lead_id = '${BEN}' and kind = 'file_shown' and json_extract(detail, '$.id') = '${forClient}'`) === '1', '…with its Activity record')
      await s.locator('[data-testid="files-picker"]').setInputFiles(tmpFile('cc-studio-only.png')); await settle(s, 600)
      ok((await s.locator('[data-testid="upload-who-client"]').getAttribute('aria-checked')) === 'true', 'the next upload remembers “Also Benjamin” on this browser')
      await s.locator('[data-testid="upload-who-studio"]').click(); await s.locator('[data-testid="upload-who-go"]').click()
      const studioFile = await oneSoon(`select id from lead_files where lead_id = '${BEN}' and name = 'cc-studio-only.png' and deleted_at is null`)
      await settle(s, 800)
      ok(!!studioFile && !one(`select shown_to_client_at from lead_files where id = '${studioFile}'`) && !(await serves(pp, studioFile)), '“Only the studio”: the studio’s own — not served')
      ok(/File uploaded(?! — )/.test(await waitSnack(s, /File uploaded(?! — )/)), '…and its line says nothing of the client (“File uploaded”)')
      /* the viewer's Information says who sees it */
      await go(s, `${FILES}/${forClient}`, 1200)
      await s.getByRole('button', { name: 'Information' }).click(); await settle(s, 600)
      ok(/Shown to Benjamin/.test(await text(s.locator('[data-testid="file-info-who"]'))), 'the viewer’s Information › Who sees it: “Shown to Benjamin”')
      await shot(s, '639-viewer-info-1440')
      await go(s, `${FILES}/${studioFile}`, 1200)
      await s.getByRole('button', { name: 'Information' }).click(); await settle(s, 600)
      ok(await text(s.locator('[data-testid="file-info-who"]')) === 'Only the studio', '…and “Only the studio” on the studio’s own')
      /* a move into a folder shown to the client says so */
      const SC = folderId('Contract & VOs')
      sql(`update lead_files set shown_to_client_at = ${Math.floor(Date.now() / 1000)} where id = '${SC}'`)
      await go(s, FILES, 1200)
      await s.getByRole('button', { name: 'Actions for cc-studio-only.png' }).click(); await settle(s, 400)
      await s.getByRole('menuitem', { name: 'Move' }).click(); await settle(s, 600)
      const mv = s.getByRole('dialog')
      await mv.getByText('Contract & VOs', { exact: true }).first().click(); await settle(s, 300)
      await mv.getByRole('button', { name: /^Move/ }).last().click()
      const t5 = await waitSnack(s, /Moved to/)
      ok(/Moved to Contract & VOs — Benjamin sees it there/.test(t5), `a move into a folder shown to the client says so (“${t5.slice(0, 70)}”)`)
      sql(`update lead_files set shown_to_client_at = NULL where id = '${SC}'`)

      /* 390 touch: the eye on a phone's tile, the folder's ⋮ sheet, the upload as a sheet, nothing sideways */
      const P = await phoneCtx(); const ph = await page(P, 'files-390')
      await go(ph, FILES, 1500)
      ok((await tiles(ph)).some((t) => /Shown to Benjamin/.test(t.why ?? '')), '390: the tile wears the eye')
      await ph.getByRole('button', { name: 'Actions for Renders', exact: true }).first().click(); await settle(ph, 700)
      ok(/^Show this folder to Benjamin/.test(await text(ph.locator('[data-testid="folder-show"]').last())), '390: the folder’s ⋮ sheet offers it')
      await shot(ph, '639-folder-sheet-390')
      await ph.keyboard.press('Escape'); await settle(ph, 500)
      await ph.locator('[data-testid="files-picker"]').setInputFiles(tmpFile('cc-phone.png')); await settle(ph, 900)
      const box = await ph.getByRole('dialog').boundingBox()
      ok(!!box && box.y + box.height >= 844 - 2 && box.width >= 388, '390: Who sees it rises as a bottom sheet')
      await shot(ph, '639-upload-sheet-390')
      await ph.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click(); await settle(ph, 500)
      ok(await sideways(ph) <= 1, '390: nothing scrolls sideways')
      await P.close()

      /* a new project opens with "Shared with client", shown to the client */
      await go(s, '/projects', 1200)
      await s.keyboard.press('c'); await settle(s, 900)
      const dlg = s.locator('[role="dialog"][aria-label="New project"]')
      await dlg.getByLabel('Client name').fill('Probe Starter Folder')
      await dlg.getByLabel('Client’s phone number').fill('96417788')
      await dlg.getByLabel('Property type').click(); await settle(s, 300)
      await s.getByRole('option', { name: 'HDB 4-Room', exact: true }).click(); await settle(s, 200)
      await dlg.getByLabel('Agreed value (S$)').fill('42000')
      await dlg.getByLabel('Members', { exact: true }).or(dlg.getByLabel('Assign member')).first().click()   /* (found 2026-11-02) the field reads Members since the calm build */; await settle(s, 500)
      await s.locator('[role="option"]').filter({ hasText: 'Germaine' }).first().click(); await s.keyboard.press('Escape'); await settle(s, 300)
      await dlg.getByRole('button', { name: 'Create project' }).click(); await settle(s, 2500)
      const plead = one(`select id from leads where name = 'Probe Starter Folder'`)
      const startShown = plead ? one(`select count(*) from lead_files where lead_id = '${plead}' and kind = 'folder' and name = 'Shared with client' and shown_to_client_at is not null and parent_id is null`) : ''
      ok(startShown === '1', 'a new project’s Files opens with “Shared with client”, shown to the client')
      if (plead) {
        const ppid = one(`select id from projects where lead_id = '${plead}'`)
        await go(s, `/projects/${ppid}/activity`, 1200)
        ok(/started the project’s Files with the folders .*Shared with client\. Probe Starter Folder sees what goes in “Shared with client”\./.test(await text(s.locator('[data-testid="activity-popup"]'))), 'Activity names it with the starters, and that the client sees what goes in it')
      }
      await C.close(); await PC.close()
    }

    // ── 640 (+638) · what the email integration reads ────────────────────────────────────────────────────────────────────────────────
    console.log('640 (+638) · Company › Integrations says what it reads')
    {
      const C = await desk(); const s = await page(C, 'integrations')
      await go(s, '/company/integrations', 1500)
      const intake = await text(s.locator('[data-testid="int-email-read"]'))
      ok(/What we read/.test(intake) && /Only what arrives at this address/.test(intake) && /nothing else in your mail is seen/.test(intake), 'the forwarding card: only what arrives at its address is read, nothing else')
      const cap = (() => { try { return JSON.parse(one(`select value from settings where key = 'lead_capture'`) || '{}') } catch { return {} } })()
      const list = [...(cap.email?.platforms ?? ['@homereno.sg', '@homerenoguru.sg', '@houzz.com.sg', '@renopedia.sg', '@qanvast.com']), ...(cap.email?.custom ?? [])]
      const gm = await text(s.locator('[data-testid="int-gmail-read"]'))
      ok(/read-only permission for the one inbox you connect/.test(gm) && /can’t send, change or delete your mail/.test(gm), 'Gmail: the access it asks for, read-only')
      ok(await text(s.locator('[data-testid="int-gmail-read-domains"]')) === `Only mail from ${list.join(' · ')} — new mail since the last sync.`, `Gmail: which emails — the code’s own list (${list.length})`)
      ok(/Each enquiry as a lead/.test(gm) && /Never opened, read or kept/.test(gm) && /Disconnect ends the access at once/.test(gm), 'Gmail: what is kept, that nothing else is read, how it stops')
      ok(/use the forwarding address instead — then we see only what your form sends or you forward/.test(gm), 'Gmail: the forwarding address is the private way')
      await s.locator('[data-testid="int-gmail"]').scrollIntoViewIfNeeded(); await shot(s, '640-gmail-1440')
      await s.getByTestId('int-gmail-read-forward').click(); await settle(s, 1000)
      const top = await s.locator('[data-testid="int-email"]').evaluate((e) => e.getBoundingClientRect().top)
      ok(top >= 0 && top < 600, 'the forwarding address link brings its card into view')
      await s.locator('[data-testid="int-email"]').screenshot({ path: path.join(dir, '640-intake-1440.png') }).catch(() => {})
      await s.locator('[data-testid="int-gmail"]').getByRole('button', { name: 'Connect Gmail' }).click(); await settle(s, 1500)
      const gm2 = await text(s.locator('[data-testid="int-gmail-read"]'))
      ok(/the one inbox you connect \(leads@[a-z0-9]+\.sg\)/.test(gm2) && /Never opened, read or kept/.test(gm2), 'connected, the same lines — and the inbox named')
      await s.locator('[data-testid="int-gmail"]').scrollIntoViewIfNeeded(); await shot(s, '640-gmail-connected-1440')
      const P = await phoneCtx(); const ph = await page(P, 'integrations-390')
      await go(ph, '/company/integrations', 1500)
      const rowsStack = await ph.locator('[data-testid="int-gmail-read"] dt').first().evaluate((dt) => { const dd = dt.nextElementSibling; return !!dd && dd.getBoundingClientRect().top >= dt.getBoundingClientRect().bottom - 1 })
      ok(rowsStack && await sideways(ph) <= 1, '390: each label sits over its words; nothing sideways')
      await ph.locator('[data-testid="int-gmail"]').scrollIntoViewIfNeeded(); await shot(ph, '640-gmail-390')
      await P.close(); await C.close()
    }

    // ── 648 (+344) · one person, several studios ─────────────────────────────────────────────────────────────────────────────────────
    console.log('648 (+344) · one person, several studios')
    {
      const HUI = 'huimin@demostudio.sg'
      const OWNER = { studio: 'Probe Two Studio', name: 'Probe Owner', phone: '91110648' }
      const typeCode = async (p, testId) => { await p.getByTestId(testId).first().click(); await p.keyboard.type('123456'); await settle(p, 200) }
      /* a second studio, signed up on this prototype (it opens for the server) */
      const A = await desk(); await out(A); const a = await page(A, 'sign-up')
      await go(a, '/sign-up', 500); await ready(a, 'sign-up')
      await a.locator('[data-testid="sign-up-kind"][data-kind="studio"] button').click(); await a.getByTestId('sign-up-continue').click(); await settle(a, 500)
      for (const [label, v] of [['Studio name', OWNER.studio], ['Your name', OWNER.name], ['Mobile number', OWNER.phone]]) await a.getByLabel(label, { exact: true }).fill(v)
      await a.getByTestId('sign-up-send').click(); await settle(a, 1200)
      await typeCode(a, 'sign-up-digit'); await a.getByTestId('sign-up-go').click()
      await a.waitForURL((u) => !/\/sign-up/.test(String(u)), { timeout: 20000 }).catch(() => {}); await a.waitForLoadState('networkidle').catch(() => {}); await settle(a, 1500)
      const file = made()[0]
      ok(!!file && /Probe Two Studio/.test(await text(a.getByTestId('studio-name'))), 'a second studio is signed up and open')
      const other = file ? path.join(HOME, file) : ''
      const KEY = file ? file.replace(/\.db$/, '') : ''
      /* Add member with an email Demo Studio has: allowed, and said — by the other studio's name only */
      await go(a, '/company/members', 1500)
      const welcome = a.getByRole('dialog').filter({ hasText: /^Welcome,/ }); if (await welcome.count()) { await welcome.getByRole('button', { name: 'Not now' }).click().catch(() => {}); await settle(a, 500) }
      await a.getByRole('button', { name: 'Add member' }).first().click(); await settle(a, 600)
      const add = a.locator('[data-testid="add-member"]')
      await add.getByLabel(/^Name/).first().fill('Hui Min')
      await add.getByLabel('Email', { exact: true }).fill(HUI); await settle(a, 1600)
      const note = await text(a.locator('[data-testid="add-member-elsewhere"]'))
      const elsewhere = UH ? 'Demo Studio and Urban Home Design' : 'Demo Studio'   // (the consistency round 2026-11-25, a deliberate change) Urban Home Design has her too
      ok(note.replace(/^storefront\s*/, '') === `Hui already uses OpenMaison with ${elsewhere} — they’ll pick your studio when they sign in.`, `Add member says she already uses OpenMaison with ${elsewhere} — by their names only (“${note.slice(0, 90)}”) (the consistency round 2026-11-25, a deliberate change)`)
      await shot(a, '648-add-member-1440')
      await a.getByRole('dialog').getByRole('button', { name: 'Add member' }).click(); await settle(a, 2000)
      ok(!!other && sqlOn(other, `select role from members where lower(email) = '${HUI}' and is_active = 1`) === 'Designer', 'and adds her — the same email, a Designer here')
      ok(sql(`select role from members where lower(email) = '${HUI}'`) === 'Admin', '…while Demo Studio keeps her as its Admin')
      /* the server: nothing for someone who doesn't add members; another studio's names only */
      { const r = await call('app/company/members-actions.ts', 'contactElsewhere', '/company/members', [{ phone: '', email: HUI }]); ok(r.value.includes(`"studios":${JSON.stringify(UH ? ['Demo Studio', 'Urban Home Design'] : ['Demo Studio'])}`), `the server answers names only (“${elsewhere}”) (the consistency round 2026-11-25, a deliberate change)`) }
      await A.close()

      /* sign in as her: the code, then Choose a studio — the names and her role in each */
      const B = await desk(); await out(B); const s = await page(B, 'sign-in')
      await go(s, '/sign-in', 500); await ready(s, 'sign-in')
      await s.getByLabel(/^Mobile number or (work )?email/).fill(HUI); await s.getByTestId('sign-in-send').click(); await settle(s, 1000)
      await typeCode(s, 'sign-in-digit'); await s.getByTestId('sign-in-go').click(); await settle(s, 1500)
      ok((await s.getByTestId('sign-in').getAttribute('data-step')) === 'studio' && /Choose a studio/.test(await text(s.locator('h1'))), 'after the code: “Choose a studio”')
      const cards = await s.locator('[data-testid="sign-in-studios"] [role="radio"]').allInnerTexts()
      /* (the consistency round 2026-11-25, a deliberate change) Urban Home Design, found beside the base, is one of her studios too — her role there its own */
      const nStudios = UH ? 3 : 2
      ok(cards.length === nStudios && cards.some((c) => /Demo Studio\s+Admin/.test(c)) && cards.some((c) => /Probe Two Studio\s+Designer · your invitation is waiting/.test(c)) && (!UH || cards.some((c) => new RegExp(`Urban Home Design\\s+${UH}`).test(c))), `the studios by name and her role in each (${cards.map((c) => c.replace(/\s+/g, ' ')).join(' | ')}) (the consistency round 2026-11-25, a deliberate change)`)
      ok(new RegExp(`You’re in ${nStudios} studios on OpenMaison`).test(await text(s.getByTestId('sign-in-lede'))) && /next time on this browser/.test(await text(s.getByTestId('sign-in-studio-remember'))), `it says so (${nStudios} studios), and that the pick is remembered here (the consistency round 2026-11-25, a deliberate change)`)
      await shot(s, '648-choose-1440')
      await s.getByTestId(`sign-in-studio-${KEY}`).click(); await s.getByTestId('sign-in-open').click()
      await s.waitForURL((u) => !/\/sign-in/.test(String(u)), { timeout: 20000 }).catch(() => {}); await s.waitForLoadState('networkidle').catch(() => {}); await settle(s, 1800)
      const hm2 = other ? sqlOn(other, `select id from members where lower(email) = '${HUI}'`) : ''
      ok(/Probe Two Studio/.test(await text(s.getByTestId('studio-name'))) && !!other && sqlOn(other, `select count(*) from studio_sessions where member_id = '${hm2}' and ended_at is null`) === '1', 'the pick opens Probe Two Studio — signed in as her member there')
      ok(!!other && sqlOn(other, `select status from studio_invitations where member_id = '${hm2}' order by created_at desc limit 1`) === 'accepted', '…her invitation there accepted on the way in')
      ok(!!(await B.cookies()).find((c) => c.name === 'om_studio_choice' && c.value.endsWith(`.${KEY}`)), 'the pick is remembered on this browser')
      /* the studio menu's Your studios: both, the open one ticked; a press switches */
      const wel = s.getByRole('dialog').filter({ hasText: /^Welcome,/ }); if (await wel.count()) { await wel.getByRole('button', { name: 'Not now' }).click().catch(() => {}); await settle(s, 500) }
      await s.getByTestId('studio-block').click(); await settle(s, 700)
      const ys = s.locator('[data-testid="your-studios"]')
      const yrows = await ys.locator('[role="menuitemradio"]').allInnerTexts()
      ok(yrows.length === 2 && yrows.some((r) => /Probe Two Studio[\s\S]*Designer · open now/.test(r)) && yrows.some((r) => /Demo Studio[\s\S]*Admin/.test(r)), 'the studio menu lists Your studios — names and roles, the open one said')
      await shot(s, '648-your-studios-1440')
      await ys.locator('[data-your-studio="demo"]').click()
      await s.waitForURL((u) => !String(u).includes('/company/'), { timeout: 15000 }).catch(() => {})
      await s.waitForLoadState('load').catch(() => {})
      const switchedLine = await waitSnack(s, /Switched/)
      await settle(s, 1200)
      ok(/Demo Studio/.test(await text(s.getByTestId('studio-name'))) && sql(`select count(*) from studio_sessions where member_id = (select id from members where lower(email) = '${HUI}') and via = 'switch' and ended_at is null`) === '1', 'Switch studio opens Demo Studio as her Admin there')
      ok(/Switched to Demo Studio/.test(switchedLine), '…and says “Switched to Demo Studio”')
      ok(!!(await B.cookies()).find((c) => c.name === 'om_studio_choice' && c.value.endsWith('.demo')), '…and remembers it for her next sign-in')
      /* signed out and in again: no question — the studio remembered opens */
      await s.getByTestId('studio-block').click(); await settle(s, 600)
      await s.getByTestId('sign-out').click(); await s.waitForURL(/\/sign-in/, { timeout: 15000 }).catch(() => {}); await ready(s, 'sign-in')
      await s.getByLabel(/^Mobile number or (work )?email/).fill(HUI); await s.getByTestId('sign-in-send').click(); await settle(s, 1000)
      await typeCode(s, 'sign-in-digit'); await s.getByTestId('sign-in-go').click()
      await s.waitForURL((u) => !/\/sign-in/.test(String(u)), { timeout: 20000 }).catch(() => {}); await s.waitForLoadState('networkidle').catch(() => {}); await settle(s, 1500)
      ok(!/\/sign-in/.test(s.url()) && /Demo Studio/.test(await text(s.getByTestId('studio-name'))), 'the next sign-in opens the remembered studio straight away')
      /* the server: a studio that isn't hers, a pick with no checked code */
      const ck = (await B.cookies()).map((c) => `${c.name}=${c.value}`).join('; ')
      { const r = await call('app/sign-in/actions.ts', 'switchMyStudio', '/leads', [{ key: 'nowhere-00000000' }], ck); ok(/You’re not a member of that studio/.test(r.value), 'the server refuses a studio she isn’t in') }
      { const r = await call('app/sign-in/actions.ts', 'chooseSignInStudio', '/sign-in', [{ key: KEY }]); ok(/Your code has timed out — send a new one/.test(r.value), 'and a pick with no checked code behind it') }
      await B.close()
      /* a person in one studio (Dane, the demo's own session): no Your studios in his menu */
      const D = await desk(); const d = await page(D, 'dane')
      await go(d, '/leads', 1200)
      await d.getByTestId('studio-block').click(); await settle(d, 700)
      ok(await d.locator('[data-testid="your-studios"]').count() === 0 && await d.getByTestId('sign-out').count() === 1, 'someone in one studio sees no Your studios')
      await d.keyboard.press('Escape'); await settle(d, 300)
      /* the 390 sign-in chooser */
      const P = await phoneCtx(); await out(P); const ph = await page(P, 'sign-in-390')
      await go(ph, '/sign-in', 500); await ready(ph, 'sign-in')
      await ph.getByLabel(/^Mobile number or (work )?email/).fill(HUI); await ph.getByTestId('sign-in-send').click(); await settle(ph, 1000)
      await typeCode(ph, 'sign-in-digit'); await ph.getByTestId('sign-in-go').click(); await settle(ph, 1500)
      ok((await ph.getByTestId('sign-in').getAttribute('data-step')) === 'studio' && await sideways(ph) <= 1, '390: a browser that never chose asks again — the cards fit')
      await shot(ph, '648-choose-390')
      await P.close(); await D.close()
    }

    ok(errors.length === 0, `no page errors${errors.length ? ` (${errors.slice(0, 3).join(' | ')})` : ''}`)
  } catch (e) {
    fail++; console.log('  ✗ the probe stopped:', e && e.message ? e.message.split('\n')[0] : e)
  } finally {
    /* the server back on the demo before the studios go (a studio left open would answer every later probe) */
    if (made().length) {
      try {
        const C = await desk(); const c = await C.newPage(); await c.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await c.waitForTimeout(800)
        if ((await c.getByTestId('studio-name').innerText().catch(() => '')) !== 'Demo Studio') {
          const dlg = c.getByRole('dialog').filter({ hasText: /^Welcome,/ }); if (await dlg.count()) await dlg.getByRole('button', { name: 'Not now' }).click().catch(() => {})
          await c.getByTestId('studio-block').click(); await c.waitForTimeout(600)
          const m = c.locator('[role="menu"][aria-label="View as"]').first()
          const f = m.getByTestId('demo-fold'); if (await f.count() && (await f.getAttribute('aria-expanded')) !== 'true') { await f.click(); await c.waitForTimeout(300) }
          await m.getByTestId('demo-studios').getByRole('menuitemradio').filter({ hasText: 'Demo Studio' }).click(); await c.waitForTimeout(2500)
        }
        await C.close()
      } catch (e) { console.log('  ! could not switch the server back to the demo — restart it:', String(e).slice(0, 120)) }
    }
    /* (the consistency round 2026-11-25, a deliberate change) the studios it started go; a studio found beside the base (Urban Home Design) stays */
    if (FOUND.length) { for (const f of (() => { try { return fs.readdirSync(HOME) } catch { return [] } })()) if (!foundStudio(f)) fs.rmSync(path.join(HOME, f), { recursive: true, force: true }) }
    else fs.rmSync(HOME, { recursive: true, force: true })
    const changed = putBack()
    console.log(`\nput back: ${changed.length ? changed.join(', ') : 'nothing changed'}`)
    const still = TABLES.filter((t) => hashOf(t) !== before.get(t))
    console.log(still.length ? `  ✗ not as found: ${still.join(', ')}` : '  ✓ the scratch DB is as it was found (and no studio left beside it)')
    if (still.length) fail++
    await b.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
