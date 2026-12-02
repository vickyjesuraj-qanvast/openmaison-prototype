// UAT round 2026-11-01 — Quotes, wave A, package R8: the proposal's item 8, "The client signs first, the studio countersigns" (rows 621 · 623,
// Urban Home; his "Go with all your recommendations", answer e — a "To countersign" chip, never a status; contracts and sets in the same build).
// Each check asserts the rule it builds:
//  · Settings › Quotes & pricing › When the studio signs: Before it goes out (the default) / After the client signs, and Who countersigns; the
//    choice is the studio's record (settings `countersign`), Roles & access lists a Countersign row while it says After, ⌘K finds the card.
//  · 621 — while the studio signs after, its line prints empty with "{Studio} signs after you" (the paper the client reads), its mark unprinted.
//  · 623 — the client confirms first (on their link): the quote keeps its status (Confirmed) and waits — `countersign_due_at` is the moment of
//    their yes; whoever countersigns hears it in the bell; the editor says it (the bar, the "To countersign" chip), the lists mark it (the row,
//    the to-do chip), the Dashboard's Needs your attention offers it, ⌘K's chip says it, the phone's Quote screen makes it the Next step.
//  · Who may: a member the rule doesn't name reads the rule in the dialog; one with no saved signature reads where to save it.
//  · The press: the countersigner's saved signature, the date and time and the company's stamp go on (the paper's "Countersigned …" line, the
//    stamp beside the mark), the copy is kept in Files › Contract & VOs (and can't be trashed), the signed copy goes out through the house
//    delivery layer (the outbox), the client's page says "Countersigned by …", Activity says who.
//  · A contract and the quote it signs are one press; a countersign never touches the text the client signed (`document_hash` stays); the
//    paper decided under After keeps waiting after the studio goes back to Before (the wait is on the record).
//  · Company › Profile: each company card has its Company stamp; the one saved prints when that company countersigns.
// Run against `next start` on a scratch copy of the curated base (migrated to the round's schema) — never local.db. Every table it writes is
// copied first and put back in `finally`.
// Usage: BASE=http://localhost:3682 NODE_PATH=<repo>/node_modules node verify-uq-r8.cjs <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')
const [DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-r8')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || 'http://localhost:3682'
const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', DB, q]).toString().trim()   // no shell between
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const one = (q) => sql(q).split('\n')[0] ?? ''
/* (the sales demo 2026-12-01, a deliberate change) members carry their surnames now (R210): the paper and the signed copy's mark say the member's name as the record holds it */
const DANE_NAME = one(`select name from members where id = 'dane'`)

/* the demo's records, read by what they are */
/* a quote the studio approved for its client, on a template whose Signature columns print the marks (the studio's mark · the client's) — a
   template whose columns are hand-signed lines (the Letter style's 'none') prints no mark, the client's nor the studio's, as it always has */
const SERENA = one(`select l.id from leads l join quotes q on q.lead_id = l.id join quote_templates t on t.id = q.template_id where q.kind = 'quote' and q.status in ('Approved', 'Sent to Client') and q.deleted_at is null and l.deleted_at is null and t.design_json like '%"image":"member"%' order by (q.status = 'Approved') desc, q.number limit 1`)   /* (the sales demo 2026-12-01, a deliberate change) the demo holds no Approved quote now (R209): a quote on such a template that the studio has sent stands in, and the probe puts it to Approved on its own copy below (the quotes table is put back whole) */
const Q7 = one(`select id from quotes where lead_id = '${SERENA}' and kind = 'quote' and status in ('Approved', 'Sent to Client') and deleted_at is null order by (status = 'Approved') desc limit 1`)
const Q7_NO = one(`select number from quotes where id = '${Q7}'`)
const Q7_TOKEN = one(`select coalesce(confirm_token, id) from quotes where id = '${Q7}'`)
/* a signed contract 2.0 draws, with the quote it signs */
const SC = one(`select c.id || '|' || coalesce(c.sign_token, c.id) || '|' || c.from_quote_id || '|' || c.lead_id || '|' || c.signed_at || '|' || coalesce(c.document_hash, '') from contracts c where c.status = 'Signed' and c.from_quote_id is not null and c.source <> 'uploaded' and c.signed_file_id is null and c.deleted_at is null and c.bundle_id is null order by c.signed_at desc limit 1`).split('|')
const [C, C_TOKEN, CQ, C_LEAD, C_SIGNED_AT, C_HASH] = SC
const CQ_NO = one(`select number from quotes where id = '${CQ}'`)
const runners = sql(`select id from members where role in ('Owner','Admin') and is_active = 1 order by id`).split('\n').filter(Boolean)

/* every table the run may write — copied whole, put back whole (the sqlite3 shell keeps foreign keys off: no cascade on the way back) */
const TABLES = ['quotes', 'contracts', 'settings', 'lead_tasks', 'quote_items', 'notifications', 'notification_outbox', 'lead_files', 'lead_events', 'members', 'stage_logs', 'leads']
const countOf = (t) => sql(`select count(*) from ${t}`)
const before = Object.fromEntries(TABLES.map((t) => [t, countOf(t)]))
const sumQ = () => sql(`select count(*) || ':' || coalesce(sum(length(coalesce(prepared_json,''))), 0) || ':' || coalesce(sum(coalesce(countersigned_at, 0)), 0) || ':' || group_concat(status, ',') from quotes`)
const sumQ0 = sumQ()
for (const t of TABLES) sql(`drop table if exists r8_bak_${t}; create table r8_bak_${t} as select * from ${t}`)
if (Q7) sql(`update quotes set status = 'Approved' where id = '${Q7}'`)
const you0 = sql(`select id from members where is_you = 1`)
const rule = () => { try { return JSON.parse(one(`select value from settings where key = 'countersign'`) || '{}') } catch { return {} } }
/* a 2×2 red PNG — the company's stamp the probe uploads */
const STAMP_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64')

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const desk = async () => { const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); return { ctx, p } }
  const phone = async () => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); return { ctx, p } }
  /* a shot after the page's ghost has crossfaded, scrolled to what it is of */
  const shot = async (p, name, sel) => { await p.waitForTimeout(1500); if (sel) await p.locator(sel).first().evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {}); await p.waitForTimeout(300); await p.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {}) }
  try {
    ok(!!SERENA && !!Q7 && !!C && !!CQ, `the demo has a quote with the client (${Q7_NO}) and a contract signed online with its quote (${CQ_NO})`)
    ok(!rule().when || rule().when === 'before', 'the demo studio signs before it sends (the default)')
    as('dane')

    /* ── the setting ─────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    {
      const { ctx, p } = await desk()
      await p.goto(`${BASE}/settings?section=quotes#countersign`, { waitUntil: 'networkidle' })
      const card = p.locator('[data-testid="settings-countersign"]')
      await card.scrollIntoViewIfNeeded()
      ok(await card.isVisible(), 'Settings › Quotes & pricing has When the studio signs')
      ok((await card.locator('[data-testid="countersign-before"]').getAttribute('aria-checked')) === 'true', 'Before it goes out is chosen (the default)')
      await card.locator('[data-testid="countersign-after"]').click()
      await p.getByText('The client signs first now').first().waitFor({ timeout: 8000 })
      const r = rule()
      ok(r.when === 'after' && Math.abs(r.since - Date.now()) < 120_000, 'After the client signs is kept with the moment it started')
      await card.locator('[data-testid="countersign-who"]').scrollIntoViewIfNeeded()
      ok(await card.locator('[data-testid="countersign-who"]').isVisible(), 'Who countersigns is offered under After')
      await shot(p, 'r8-settings-1440', '[data-testid="settings-countersign"]')
      /* the house select: pick "An Owner or an Admin" */
      await card.locator('[data-testid="countersign-who"]').getByRole('combobox').or(card.locator('[data-testid="countersign-who"] [role="button"]')).first().click()
      await p.getByRole('option', { name: 'An Owner or an Admin' }).or(p.getByRole('menuitem', { name: 'An Owner or an Admin' })).first().click()
      await p.getByText('An Owner or an Admin countersigns now').first().waitFor({ timeout: 8000 })
      ok(rule().who === 'runs-studio', 'Who countersigns: An Owner or an Admin is kept')
      await p.goto(`${BASE}/settings?section=studio`, { waitUntil: 'networkidle' })
      ok(await p.getByText('Countersign a quote or contract the client signed').count() > 0, 'Roles & access › Who may do what lists the Countersign row while the studio signs after')
      /* ⌘K finds the card */
      await p.keyboard.press('Meta+k')
      await p.keyboard.type('countersign')
      ok(await p.getByRole('dialog', { name: 'Search' }).getByText('When the studio signs').first().waitFor({ timeout: 8000 }).then(() => true, () => false), '⌘K finds When the studio signs')   // (the pending calls build 2026-11-03, a deliberate change) read in ⌘K's own panel — the roles table's folded Countersign row carries the same words, out of view
      await ctx.close()
    }

    /* ── 621 · before the client signs, the studio's line waits ─────────────────────────────────────────────────────────────────────── */
    {
      const { ctx, p } = await desk()
      await p.goto(`${BASE}/quotes/${Q7}/preview`, { waitUntil: 'networkidle' })
      const after = p.locator('[data-sig-countersign="after"]').first()
      ok(await after.count() > 0 && /signs after you/.test(await after.innerText()), `${Q7_NO}'s paper prints "… signs after you" under the studio's line`)
      ok(await p.locator('[data-sig-waits]').count() > 0, 'the studio\'s mark waits — nothing printed in its box yet')
      await shot(p, 'r8-preview-waiting-1440', '[data-sig-countersign="after"]')
      await ctx.close()
    }

    /* ── 623 · the client confirms first ───────────────────────────────────────────────────────────────────────────────────────────── */
    {
      const { ctx, p } = await desk()
      await p.goto(`${BASE}/confirm/${Q7_TOKEN}`, { waitUntil: 'networkidle' })
      ok(await p.locator('[data-sig-countersign="after"]').count() > 0, 'the client\'s confirmation page draws the same waiting line')
      /* (the Leads round's landing 2026-11-02, a deliberate change) the base now carries wave C's demo (R193): OM-10008 offers two grades, and the
         client picks one before confirming — the button then names the grade */
      const pick = p.locator('aside [data-testid="confirm-grade-1"]').first()
      if (await pick.count()) { await pick.click(); await p.waitForTimeout(300) }
      await p.locator('aside [data-testid="confirm-primary"]').first().click()
      await p.locator('[data-testid="countersign-line"]').first().waitFor({ timeout: 10000 })
      ok((await p.locator('[data-testid="countersign-line"]').first().getAttribute('data-state')) === 'after' && /countersigns next/.test(await p.locator('[data-testid="countersign-line"]').first().innerText()), 'confirmed: the client reads that the studio countersigns next and sends the signed copy')
      await shot(p, 'r8-confirm-waiting-1440', '[data-testid="countersign-line"]')
      await ctx.close()
      const ph = await phone()
      await ph.p.goto(`${BASE}/confirm/${Q7_TOKEN}`, { waitUntil: 'networkidle' })
      ok(await ph.p.locator('[data-testid="countersign-line"]').count() > 0 || await ph.p.locator('[data-sig-countersign="after"]').count() > 0, 'on a phone the confirmed page says the studio countersigns next')
      await shot(ph.p, 'r8-confirm-waiting-390', '[data-testid="countersign-line"]')
      await ph.ctx.close()
    }
    const q7 = () => one(`select status || '|' || coalesce(countersign_due_at, '') || '|' || coalesce(confirmed_at, '') || '|' || coalesce(countersigned_by, '') || '|' || coalesce(countersigned_at, '') from quotes where id = '${Q7}'`).split('|')
    {
      const [status, due, confirmed] = q7()
      ok(status === 'Confirmed', 'its status stays Confirmed — the wait is a chip, never a status (answer e)')
      ok(!!due && due === confirmed, 'it waits from the moment of the client\'s yes (countersign_due_at = confirmed_at)')
      const bell = sql(`select member_id from notifications where kind = 'countersign_due' and quote_id = '${Q7}' order by member_id`).split('\n').filter(Boolean)
      ok(bell.length === runners.length && runners.every((r) => bell.includes(r)), `the bell tells who countersigns — every Owner and Admin (${bell.join(', ')})`)
      ok(sql(`select count(*) from notifications where kind = 'countersign_due' and quote_id = '${Q7}' and href = '/quotes/${Q7}?countersign=1'`) !== '0', 'the bell\'s row opens the quote on its Countersign')
    }
    {
      const { ctx, p } = await desk()
      await p.goto(`${BASE}/quotes/${Q7}`, { waitUntil: 'networkidle' })
      const bar = p.locator('[data-testid="countersign-bar"]')
      ok((await bar.getAttribute('data-state')) === 'waiting' && /confirmed this quote/.test(await bar.innerText()) && /Countersign it to send/.test(await bar.innerText()), 'the editor says it: "… confirmed this quote … Countersign it to send … the signed copy"')
      ok(await p.locator('[data-testid="to-countersign"]').count() > 0, 'the "To countersign" chip sits beside the status')
      await shot(p, 'r8-editor-waiting-1440')
      await p.goto(`${BASE}/leads/${SERENA}/quotes`, { waitUntil: 'networkidle' })
      ok(await p.locator('[data-testid="to-countersign"]').count() > 0, 'the lead\'s Quotes row marks it "To countersign"')
      ok(await p.getByText(/To countersign · 1/).count() > 0, 'the to-do chip "To countersign · 1"')
      await p.goto(`${BASE}/quotes`, { waitUntil: 'networkidle' })
      ok(await p.getByText(/To countersign · \d+/).count() > 0, 'Tools › Quotes has the same to-do chip')
      await p.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' })
      const all = p.locator('[data-testid="needs-more"]')
      if (await all.count()) await all.first().click()
      const dashRow = p.locator(`[data-inbox-row="countersign:quote:${Q7}"]`).first()
      ok(await dashRow.waitFor({ timeout: 8000 }).then(() => true, () => false) && new RegExp(`Countersign ${Q7_NO}`).test(await dashRow.innerText()), 'Needs your attention offers "Countersign …" to whom it waits on')
      await shot(p, 'r8-dashboard-1440')
      await p.keyboard.press('Meta+k')
      await p.keyboard.type(Q7_NO)
      ok(await p.getByText('Confirmed · To countersign').first().waitFor({ timeout: 8000 }).then(() => true, () => false), '⌘K\'s chip says "Confirmed · To countersign"')
      await ctx.close()
    }
    {
      const { ctx, p } = await phone()
      await p.goto(`${BASE}/quotes/${Q7}`, { waitUntil: 'networkidle' })
      const next = p.locator('[data-testid="quote-next"]')
      ok((await next.getAttribute('data-primary')) === 'countersign', 'on a phone the Quote screen\'s Next is Countersign')
      await shot(p, 'r8-quote-screen-390')
      await p.locator('[data-testid="quote-primary"]').first().click()
      ok(await p.locator('[data-testid="countersign-dialog"]').waitFor({ timeout: 8000 }).then(() => true, () => false), '…and opens the Countersign sheet')
      await shot(p, 'r8-countersign-sheet-390')
      await ctx.close()
    }

    /* ── who may: the rule, and a saved signature ──────────────────────────────────────────────────────────────────────────────────── */
    {
      as('germaine')   // the Designer who prepared it — the rule names Owners and Admins
      const { ctx, p } = await desk()
      await p.goto(`${BASE}/quotes/${Q7}?countersign=1`, { waitUntil: 'networkidle' })
      const why = p.locator('[data-testid="countersign-why"]')
      ok(/Only an Owner or an Admin countersigns/.test(await why.innerText().catch(() => '')), 'a member the rule doesn\'t name reads the rule in the dialog')
      ok(await p.locator('[data-testid="countersign-confirm"]').count() === 0, '…and has no Countersign to press')
      await ctx.close()
      as('huimin')   // an Admin with no saved signature
      const s2 = await desk()
      await s2.p.goto(`${BASE}/quotes/${Q7}?countersign=1`, { waitUntil: 'networkidle' })
      ok(/Save your signature first/.test(await s2.p.locator('[data-testid="countersign-why"]').innerText().catch(() => '')), 'one with no saved signature reads where to save it (Your profile › Your signature)')
      await s2.ctx.close()
      as('dane')
    }

    /* ── the company's stamp (Company › Profile) ───────────────────────────────────────────────────────────────────────────────────── */
    let stampData = ''
    {
      const { ctx, p } = await desk()
      await p.goto(`${BASE}/company/profile#entities`, { waitUntil: 'networkidle' })
      const rows = p.locator('[data-testid="entity-stamp"]')
      const entities = await p.locator('[data-testid="entity"]').count()
      ok(entities > 0 && (await rows.count()) === entities, 'every company card on Company › Profile has its Company stamp')
      await rows.first().scrollIntoViewIfNeeded()
      const chooser = p.waitForEvent('filechooser')
      await rows.first().locator('button').first().click()
      await (await chooser).setFiles({ name: 'stamp.png', mimeType: 'image/png', buffer: STAMP_PNG })
      await p.getByText('Company stamp added').first().waitFor({ timeout: 8000 })
      await p.getByRole('button', { name: 'Save changes', exact: true }).click()   // (the pending calls build 2026-11-03, a deliberate change) c04: Company › Profile's header reads “Save changes”
      await p.getByText('Company details saved').first().waitFor({ timeout: 10000 })
      stampData = (() => { try { return JSON.parse(one(`select value from settings where key = 'brand'`)).details.entities[0].stamp ?? '' } catch { return '' } })()
      ok(/^data:image\/png;base64,/.test(stampData), 'the studio\'s own stamp is kept on its company card')
      await rows.first().scrollIntoViewIfNeeded()
      await shot(p, 'r8-profile-stamp-1440', '[data-testid="entity-stamp"]')
      await ctx.close()
    }

    /* ── the press ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
    {
      const { ctx, p } = await desk()
      await p.goto(`${BASE}/quotes/${Q7}?countersign=1`, { waitUntil: 'networkidle' })
      const dlg = p.locator('[data-testid="countersign-dialog"]')
      await dlg.waitFor({ timeout: 8000 })
      const boxes = await Promise.all(['countersign-client', 'countersign-studio'].map((t) => p.locator(`[data-testid="${t}"] > span`).first().boundingBox()))
      ok(!!boxes[0] && !!boxes[1] && Math.abs(boxes[0].y + boxes[0].height - (boxes[1].y + boxes[1].height)) <= 1, 'the dialog shows both signatures on one line (row 621)')
      ok((await p.locator('[data-testid="countersign-stamp"]').getAttribute('src')) === stampData, 'it shows the company\'s own stamp it will add')
      await shot(p, 'r8-dialog-1440')
      await p.locator('[data-testid="countersign-confirm"]').click()
      await p.getByText(/Countersigned —/).first().waitFor({ timeout: 10000 })
      const [, , , by, at] = q7()
      ok(by === 'dane' && !!at, 'the record keeps who countersigned and when')
      const prepared = (() => { try { return JSON.parse(one(`select prepared_json from quotes where id = '${Q7}'`)) } catch { return {} } })()
      ok(prepared.signature?.name === 'Dane Lim', 'the countersigner\'s saved signature is kept as the paper\'s studio mark')   // (the sales demo 2026-12-01, a deliberate change) members carry first and last names now
      ok(one(`select f.name from lead_files f join lead_files d on d.id = f.parent_id where f.id = 'cs-q-${Q7}'`) !== '' && one(`select d.name from lead_files f join lead_files d on d.id = f.parent_id where f.id = 'cs-q-${Q7}'`) === 'Contract & VOs', 'the countersigned copy is kept in Files › Contract & VOs')
      ok(Number(sql(`select count(*) from notification_outbox where key like 'cs:quote:${Q7}:%' and event = 'client_signed'`)) > 0, 'the signed copy goes to the client through the house delivery layer (the outbox)')
      await p.goto(`${BASE}/quotes/${Q7}`, { waitUntil: 'networkidle' })
      ok((await p.locator('[data-testid="countersign-bar"]').getAttribute('data-state')) === 'done' && await p.locator('[data-testid="to-countersign"]').count() === 0, 'the editor says who countersigned, and the chip is gone')
      await p.goto(`${BASE}/quotes/${Q7}/preview`, { waitUntil: 'networkidle' })
      const done = p.locator('[data-sig-countersign="done"]').first()
      ok(await done.count() > 0 && new RegExp(`^Countersigned by ${DANE_NAME} · `).test((await done.innerText()).trim()), 'the paper prints "Countersigned by {who} · {date} · {time}" under the studio\'s line')
      ok(await p.locator(`img[src="${stampData}"]`).count() > 0, 'the paper prints the company\'s stamp')
      await shot(p, 'r8-preview-countersigned-1440', '[data-sig-countersign="done"]')
      await p.goto(`${BASE}/leads/${SERENA}/activity`, { waitUntil: 'networkidle' })
      ok(await p.getByText(/countersigned the quote/).count() > 0, 'Activity says who countersigned the quote')
      await p.goto(`${BASE}/leads/${SERENA}/files`, { waitUntil: 'networkidle' })
      ok(await p.getByText(`${Q7_NO} — signed and countersigned.pdf`).count() > 0 || await p.getByText('Contract & VOs').count() > 0, 'Files lists the countersigned copy')
      await ctx.close()
      const c2 = await desk()
      await c2.p.goto(`${BASE}/confirm/${Q7_TOKEN}`, { waitUntil: 'networkidle' })
      const line = c2.p.locator('[data-testid="countersign-line"]').first()
      ok((await line.getAttribute('data-state')) === 'done' && /Countersigned by Dane/.test(await line.innerText()), 'the client\'s page says "Countersigned by Dane · …"')
      await c2.ctx.close()
    }

    /* ── a contract and the quote it signs: one press; the wait is on the record ───────────────────────────────────────────────────── */
    {
      /* bring a demo paper the client signed online into the window (as a contract they sign today would be): After's clock just before it */
      const r = rule()
      sql(`update settings set value = '${JSON.stringify({ ...r, since: (Number(C_SIGNED_AT) - 1) * 1000 })}' where key = 'countersign'`)
      const { ctx, p } = await desk()
      await p.goto(`${BASE}/contracts/${C}`, { waitUntil: 'networkidle' })
      ok((await p.locator('[data-testid="countersign-bar"]').getAttribute('data-state').catch(() => null)) === 'waiting', 'a contract the client signed while the studio signs after waits for its countersign')
      ok(one(`select countersign_due_at from contracts where id = '${C}'`) !== '' && one(`select countersign_due_at from quotes where id = '${CQ}'`) !== '', '…and so does the quote it signed')
      {
        const ph = await phone()
        await ph.p.goto(`${BASE}/contracts/${C}`, { waitUntil: 'networkidle' })
        ok((await ph.p.locator('[data-testid="contract-next"]').getAttribute('data-primary').catch(() => null)) === 'countersign', 'on a phone the Contract screen\'s Next is Countersign')
        await shot(ph.p, 'r8-contract-screen-390')
        await ph.ctx.close()
      }
      const cp = await desk()
      await cp.p.goto(`${BASE}/sign/${C_TOKEN}`, { waitUntil: 'networkidle' })
      ok(await cp.p.locator('[data-countersign="after"]').count() > 0, 'the client\'s signed copy shows the studio\'s box waiting ("… signs after you")')
      /* the studio goes back to Before: what the client decided under After still waits */
      await p.goto(`${BASE}/settings?section=quotes#countersign`, { waitUntil: 'networkidle' })
      await p.locator('[data-testid="countersign-before"]').click()
      await p.getByText('Your signature is on the paper before it goes out now').first().waitFor({ timeout: 8000 })
      ok(rule().when === 'before', 'back to Before it goes out')
      await p.goto(`${BASE}/contracts/${C}?countersign=1`, { waitUntil: 'networkidle' })
      ok((await p.locator('[data-testid="countersign-bar"]').getAttribute('data-state').catch(() => null)) === 'waiting', 'a paper decided under After keeps waiting after the rule changes (the wait is on the record)')
      const dlg = p.locator('[data-testid="countersign-dialog"]')
      await dlg.waitFor({ timeout: 8000 })
      ok(new RegExp(CQ_NO).test(await dlg.innerText()), `the press covers the contract and ${CQ_NO}, the quote it signs`)
      await p.locator('[data-testid="countersign-confirm"]').click()
      await p.getByText(/Countersigned —/).first().waitFor({ timeout: 10000 })
      const c = one(`select countersigned_by || '|' || coalesce(document_hash, '') || '|' || coalesce(signed_studio_signature, '') from contracts where id = '${C}'`).split('|')
      ok(c[0] === 'dane' && one(`select countersigned_by from quotes where id = '${CQ}'`) === 'dane', 'one press countersigns the contract and its quote')
      ok(c[1] === C_HASH, 'the signed copy\'s fingerprint is untouched — the countersign is recorded beside it, never in the text')
      ok(c.slice(2).join('|').includes(`"name":"${DANE_NAME}"`), 'the countersigner\'s mark is kept as the signed copy\'s studio signature')
      await cp.p.goto(`${BASE}/sign/${C_TOKEN}`, { waitUntil: 'networkidle' })
      const box = cp.p.locator('[data-countersign="done"]').first()
      ok(await box.count() > 0 && /countersigned by Dane/i.test(await box.innerText()), 'the client\'s copy shows the countersigned box: the mark, "countersigned by Dane", the time')
      const stampBox = await cp.p.locator(`[data-countersign="done"] img[data-countersign-stamp]`).first().boundingBox().catch(() => null)
      ok(!!stampBox && stampBox.height >= 40, '…with the company\'s stamp beside it, at the mark\'s height')
      await shot(cp.p, 'r8-sign-countersigned-1440', '[data-countersign="done"]')
      await cp.ctx.close()
      await ctx.close()
      const ph = await phone()
      await ph.p.goto(`${BASE}/sign/${C_TOKEN}`, { waitUntil: 'networkidle' })
      const line = ph.p.locator('[data-testid="signed-card"] [data-testid="countersign-line"]')
      ok((await line.getAttribute('data-state').catch(() => null)) === 'done', 'on a phone the Signed card says it was countersigned')
      await line.scrollIntoViewIfNeeded().catch(() => {})
      await shot(ph.p, 'r8-sign-countersigned-390')
      await ph.ctx.close()
    }
    ok(errors.length === 0, `no page errors${errors.length ? ` — ${errors.slice(0, 3).join(' · ')}` : ''}`)
  } catch (e) {
    fail++; console.log('  ✗ the run stopped:', e.message)
  } finally {
    /* put every table back as it was */
    for (const t of TABLES) sql(`delete from ${t}; insert into ${t} select * from r8_bak_${t}; drop table r8_bak_${t}`)
    sql(`update members set is_you = (id = '${you0}')`)
    const after = Object.fromEntries(TABLES.map((t) => [t, countOf(t)]))
    ok(TABLES.every((t) => after[t] === before[t]) && sumQ() === sumQ0, 'the DB is as it was found')
    await b.close()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
