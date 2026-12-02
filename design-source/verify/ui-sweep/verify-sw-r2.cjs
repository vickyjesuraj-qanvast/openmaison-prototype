// UI sweep round S2 (REG-660) — Contracts: the row and Status menus through the portal; the status menu keeps Send's checks and Signed
// asks through Mark as signed; Copy Link shares before it copies; Archived Contracts (U-07); Deleted Contracts' selection (U-08); the
// Lead column on a touch tablet and on a phone's card; the formatting bar's menus show; Tab leaves the page; the signing page's bar at
// the paper's foot and its caption; the bundle dialog leaves out what can't go; the template editor's rename/delete rule and its Outline
// drawer; Automation from the folded kebab; a deleted link's notice; the ghosts; an uploaded PDF's eSignatures; the FAB toggles.
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const S = process.env.S, DB = process.env.TESTDB, BASE = 'http://localhost:3011'
const results = []
const ok = (name, pass, note = '') => { results.push({ name, pass, note }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? ' — ' + note : ''}`) }
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 5000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
const as = (id) => sql(`update members set is_you = case id when '${id}' then 1 else 0 end`)
async function step(name, fn) { try { await fn() } catch (e) { ok(name, false, e.message.split('\n').filter((l) => /waiting for|intercepts|Timeout|Error|expected/.test(l)).slice(0, 4).join(' | ')) } finally { as('dane') } }
async function ready(page) { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(900) }
const snack = (page) => page.locator('[role="status"][aria-live="polite"]').innerText().catch(() => '')
/* (pending modules S14, a deliberate change of this rule) the demo studio has CaseTrust on record (repair R116, as its brand kit and About page
   show): its signing pages carry the deposit-protection disclosure, ticked once the agreement is read — before the code. */
const caseTrust = async (pg) => {
  const box = pg.getByRole('checkbox', { name: 'I have read the CaseTrust deposit-protection disclosure' })
  if (!(await box.count()) || await box.first().isChecked().catch(() => false)) return
  await pg.getByTestId('gate-casetrust-tick').first().scrollIntoViewIfNeeded().catch(() => {})
  await pg.getByTestId('gate-casetrust-tick').first().click(); await pg.waitForTimeout(300)
}
const OLIVIA = sql(`select id from leads where name='Olivia Martinez'`)
const DRAFT = sql(`select id from contracts where lead_id='${OLIVIA}' and status='Draft' limit 1`)
const SIGNED = sql(`select id from contracts where status='Signed' limit 1`)
const TPL = sql(`select id from contract_templates where deleted_at is null limit 1`)
// an empty Draft and an uploaded PDF on Olivia's lead, for the checks
const EMPTY = 'sw2-empty-draft', PDF = 'sw2-uploaded', PDF2 = 'sw2-uploaded-2'
sql(`insert or replace into contracts (id, lead_id, title, status, created_at, updated_at, body, source, reminders, thank_you, requires_scroll, requires_accept, created_by) values ('${EMPTY}', '${OLIVIA}', 'Empty draft', 'Draft', strftime('%s','now'), strftime('%s','now'), '', 'composed', 0, 0, 0, 0, 'dane')`)
sql(`insert or replace into contracts (id, lead_id, title, status, created_at, updated_at, body, source, file_name, reminders, thank_you, requires_scroll, requires_accept, created_by) values ('${PDF}', '${OLIVIA}', 'Signed PDF', 'Draft', strftime('%s','now'), strftime('%s','now'), null, 'uploaded', 'agreement.pdf', 0, 0, 0, 0, 'dane')`)
// REG-780 (UX audit C2): the agreement names OM-10001, a Draft under required approval, so it can't go out — a second PDF keeps two
// documents ready for Send together
sql(`insert or replace into contracts (id, lead_id, title, status, created_at, updated_at, body, source, file_name, reminders, thank_you, requires_scroll, requires_accept, created_by) values ('${PDF2}', '${OLIVIA}', 'Second PDF', 'Draft', strftime('%s','now'), strftime('%s','now'), null, 'uploaded', 'agreement.pdf', 0, 0, 0, 0, 'dane')`)

;(async () => {
  const browser = await chromium.launch()
  const shot = (p, n) => p.screenshot({ path: `${S}/shots-sw2/${n}.png` })
  const desk = async () => { const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 }, permissions: ['clipboard-read', 'clipboard-write'] }); const page = await ctx.newPage(); page.setDefaultTimeout(12000); return { ctx, page } }
  const row = (page, title) => page.getByRole('row').filter({ hasText: title }).first()

  await step('the tab: menus, status, copy, archive', async () => {
    const { ctx, page } = await desk()
    await page.goto(`${BASE}/leads/${OLIVIA}/contracts`); await ready(page)
    const r = row(page, 'Empty draft'); await r.hover()
    await r.getByRole('button', { name: /^More actions for/ }).click({ force: true }); await page.waitForTimeout(300)
    ok('the row menu opens through the portal', await page.getByRole('menu').first().evaluate((m) => !m.closest('[role="table"]')))
    await page.getByRole('menuitem', { name: 'Copy Link' }).click(); await page.waitForTimeout(700)
    /* (the sales demo 2026-11-30, Q5 — reverses REG-631's Q-07, a deliberate change) copying only copies: the empty draft's Copy link says the link opens once the contract is sent (Send's checks — "Add some content before it goes out" — are Send's, not the copy's) and shares nothing, it stays a Draft */
    ok('Copy link on an empty draft only copies and shares nothing', /Signing link copied — it opens once the contract is sent/.test(await snack(page)) && sql(`select status from contracts where id='${EMPTY}'`) === 'Draft')   // (the sales demo 2026-12-01, a deliberate change)
    await r.getByRole('button', { name: /^Status .* — change status$/ }).click(); await page.waitForTimeout(300)
    ok('the Status menu opens through the portal', await page.getByRole('menu').first().evaluate((m) => !m.closest('[role="table"]')))
    await page.getByRole('menuitem', { name: /^(Sent to Client|With client|Waiting for signature)/ }).click(); await page.waitForTimeout(700)   // (the calm UI build 2026-10-27, a deliberate change) T-01: the status set on screen
    ok('the status menu keeps Send’s checks', /Add some content before it goes out/.test(await snack(page)) && sql(`select status from contracts where id='${EMPTY}'`) === 'Draft')
    await r.getByRole('button', { name: /^Status .* — change status$/ }).click(); await page.waitForTimeout(300)
    await page.getByRole('menuitem', { name: /^Signed/ }).click(); await page.waitForTimeout(500)
    ok('Signed asks through Mark as signed', await page.getByRole('dialog', { name: 'Mark as signed' }).isVisible())
    await shot(page, '01-mark-signed')
    await page.getByRole('dialog', { name: 'Mark as signed' }).getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(300)
    ok('and nothing moved', sql(`select status from contracts where id='${EMPTY}'`) === 'Draft')
    // U-07
    await r.hover(); await r.getByRole('button', { name: /^More actions for/ }).click({ force: true }); await page.getByRole('menuitem', { name: 'Archive' }).click(); await page.waitForTimeout(1200)
    await page.getByRole('button', { name: 'More options', exact: true }).last().click(); await page.getByRole('menuitem', { name: 'Archived Contracts' }).click(); await page.waitForTimeout(900)
    const sheet = page.getByTestId('archived-contracts')
    ok('Archived Contracts lists it', await sheet.getByTestId('archived-contract').filter({ hasText: 'Empty draft' }).count() === 1)
    await shot(page, '02-archived-contracts')
    await sheet.getByTestId('archived-contract').filter({ hasText: 'Empty draft' }).getByRole('button', { name: 'Unarchive' }).click(); await page.waitForTimeout(1500)
    ok('Unarchive puts it back', sql(`select archived_at is null from contracts where id='${EMPTY}'`) === '1')
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    // U-08
    await page.getByRole('button', { name: 'More options', exact: true }).last().click(); await page.getByRole('menuitem', { name: 'Deleted Contracts' }).click(); await page.waitForTimeout(700)
    ok('Deleted Contracts has its selection column', await page.getByTestId('deleted-contracts').getByRole('checkbox', { name: 'Select all deleted contracts' }).count() === 1)
    await page.keyboard.press('Escape')
    // #7 the bundle dialog
    as('germaine'); await page.reload(); await ready(page)   // (S44Q — row 334, a deliberate change of this rule) an approver's send approves the Draft quote it names now; the hold is a non-approver's — Germaine, a Designer
    await page.getByRole('button', { name: 'More options', exact: true }).last().click(); await page.waitForTimeout(300)
    await page.getByRole('menuitem', { name: /Send together for signature/ }).click(); await page.waitForTimeout(500)
    const bd = page.getByRole('dialog', { name: 'Send together for signature' })
    const emptyRow = bd.locator('label').filter({ hasText: 'Empty draft' })
    ok('the bundle leaves out what can’t go, saying why', await emptyRow.getByRole('checkbox').isDisabled() && /Add some content before it goes out/.test(await emptyRow.innerText()) && /2 of 2 documents/i.test(await bd.innerText()))
    const quoteRow = bd.locator('label').filter({ hasText: 'Interior Design Service Agreement' })
    ok('…and the agreement whose quote is a Draft stays out, naming it (REG-780)', await quoteRow.getByRole('checkbox').isDisabled() && /OM-10001 is still a Draft/.test(await quoteRow.innerText()), (await quoteRow.innerText()).replace(/\n/g, ' · '))
    await shot(page, '07-bundle')
    await bd.getByRole('button', { name: 'Close' }).click().catch(() => page.keyboard.press('Escape'))
    as('dane')
    await ctx.close()
  })

  await step('the editor: bar menus, Tab, AI, uploaded, recipient', async () => {
    const { ctx, page } = await desk()
    await page.goto(`${BASE}/contracts/${DRAFT}`); await ready(page)
    await page.getByRole('button', { name: /^(Paragraph|Heading|Title|Normal)/ }).first().click(); await page.waitForTimeout(300)
    const menuH = await page.getByRole('menu').first().evaluate((m) => m.getBoundingClientRect().height).catch(() => 0)
    ok('Text style’s menu shows', menuH > 80, `${Math.round(menuH)}px`)
    await page.keyboard.press('Escape'); await page.waitForTimeout(200)
    await page.getByTestId('contract-doc').click({ position: { x: 40, y: 60 } }); await page.keyboard.press('Tab'); await page.waitForTimeout(200)
    ok('Tab leaves the page (outside a list)', await page.evaluate(() => document.activeElement?.getAttribute('data-testid') !== 'contract-doc'))
    await page.getByRole('button', { name: 'Maison AI' }).click(); await page.waitForTimeout(400)
    const opened = await page.locator('[role="dialog"], [class*="sheet"]').filter({ hasText: /Maison AI|Reset prototype/ }).count()
    await page.getByRole('button', { name: 'Maison AI' }).click(); await page.waitForTimeout(500)
    const closed = await page.locator('[role="dialog"], [class*="sheet"]').filter({ hasText: /Reset prototype/ }).count()
    ok('the FAB opens and closes its sheet', opened > 0 && closed === 0, `${opened} → ${closed}`)
    await page.goto(`${BASE}/contracts/${PDF}`); await ready(page)
    await page.getByRole('button', { name: 'Before the client signs' }).click(); await page.waitForTimeout(500)
    ok('an uploaded PDF reaches its eSignatures', /Before the client signs|Read and accept|read to the end/i.test(await page.locator('body').innerText()) && await page.getByRole('switch').count() + await page.getByRole('checkbox').count() > 0)
    await shot(page, '03-uploaded-esign')
    await ctx.close()
  })

  await step('tablet: tools table, automation, template outline', async () => {
    const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); page.setDefaultTimeout(12000)
    await page.goto(`${BASE}/contracts`); await ready(page)
    /* (the studio knobs 2026-11-27, a deliberate change) call 13: the Client column shows at rest again beside the title — `contract-row-client` is its cell */
    const lead = await page.getByRole('row').nth(1).getByTestId('contract-row-client').innerText().catch(() => '')
    ok('768 touch: Tools shows each row’s lead', lead.trim().length > 2, lead.trim())
    await shot(page, '04-tools-768')
    await page.goto(`${BASE}/contracts/${DRAFT}`); await ready(page)
    await page.getByRole('button', { name: 'More options', exact: true }).first().click(); await page.waitForTimeout(300)
    await page.getByRole('menuitem', { name: /^Reminders/ }).click(); await page.waitForTimeout(500)   // (the calm UI build 2026-10-27, a deliberate change) 4-18 · W-120: "Automation" reads "Reminders" everywhere
    // (contracts on the move, a deliberate change of this rule — C1's P-02: on ≤1024 the contract opens as its Contract screen, whose ⋮ › Automation
    // opens the Automation section screen — the dialog is the desk's and a Signed contract's)
    ok('768: Automation from the kebab opens', await page.getByTestId('automation-dialog').isVisible().catch(() => false) || await page.getByTestId('automation-screen').isVisible().catch(() => false))
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    // (contracts on the move, a deliberate change of this rule — C4's P-10: on ≤1024 a template opens as its reading screen; its paper and the
    // Outline live on a clause's Document screen, whose ≡ is the button named "Outline")
    await page.goto(`${BASE}/templates/contracts/${TPL}?edit=document`); await ready(page)
    await page.getByRole('button', { name: 'Outline' }).click(); await page.waitForTimeout(500)
    ok('768: the template editor’s Outline opens as a drawer', await page.getByRole('dialog', { name: 'Outline' }).isVisible().catch(() => false) || await page.getByLabel('Outline').filter({ has: page.locator('li, button') }).count() > 1)
    await shot(page, '05-template-outline-768')
    await ctx.close()
  })

  await step('phone: tools card, signing page', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); page.setDefaultTimeout(12000)
    await page.goto(`${BASE}/contracts`); await ready(page)
    const txt = await page.getByRole('row').first().innerText().catch(() => '')
    ok('390: a Tools card names its lead', /Aisha|Benjamin|Olivia|Ryan/.test(txt), txt.replace(/\n/g, ' · ').slice(0, 80))
    /* (S42 B-01, a deliberate change of this rule) a contract out for signature names a quote the client has — its Draft quote would hold the link: approved for this step, put back after */
    const qWas = sql(`select status from quotes where id = (select from_quote_id from contracts where id='${DRAFT}')`)
    sql(`update quotes set status='Approved' where id = (select from_quote_id from contracts where id='${DRAFT}') and status in ('Draft','Sent for Approval')`)
    sql(`update contracts set status='Sent to Client', sent_at=strftime('%s','now'), requires_scroll=1 where id='${DRAFT}'`)
    await page.goto(`${BASE}/sign/${DRAFT}`); await ready(page)
    /* (contracts on the move, a deliberate change of this rule) the paper comes first on a phone; the bar says how far they are, then carries
       Accept and sign — the ticks (and the CaseTrust box) moved into the sheet it opens */
    ok('390: the bar at the foot says what is next', /Read to the end to sign/.test(await page.getByTestId('sign-next').innerText()))
    await page.getByTestId('paper-end').scrollIntoViewIfNeeded(); await page.waitForTimeout(700)
    ok('read to the end, the bar carries Accept and sign', await page.getByTestId('sign-next').getByRole('button', { name: 'Accept and sign' }).isVisible())
    await shot(page, '06-sign-390')
    sql(`update contracts set status='Draft', sent_at=null, requires_scroll=0, viewed_at=null where id='${DRAFT}'`)
    if (qWas) sql(`update quotes set status='${qWas}' where id = (select from_quote_id from contracts where id='${DRAFT}')`)
    await page.goto(`${BASE}/sign/0f0e0d0c-0000-4000-8000-000000000000`); await ready(page)
    ok('a link to a contract deleted for good says so', /This link is no longer active/.test(await page.locator('body').innerText()))
    await page.goto(`${BASE}/sign/${SIGNED}`); await ready(page)
    const ws = await page.locator('[class*="caption"]').last().evaluate((e) => getComputedStyle(e).whiteSpace).catch(() => 'none')
    ok('the signature caption wraps', ws === 'normal', ws)
    await ctx.close()
  })

  await step('designer on a template; the ghosts', async () => {
    as('sarah')
    const { ctx, page } = await desk()
    await page.goto(`${BASE}/templates/contracts/${TPL}`); await ready(page)
    /* (the restore 2026-10-31, a deliberate change) R-207 · C-123: the name is typed in place again — in the header — and a member who may not
       change it reads the title alone (no press, no field); ⋮ › Rename… stays a second door, refused there too */
    const noRename = await page.getByTestId('title-field').count() === 0 && await page.getByRole('textbox', { name: 'Template name' }).count() === 0
    await page.getByRole('button', { name: 'More options', exact: true }).first().click(); await page.waitForTimeout(300)
    ok('a Designer cannot rename someone else’s template', noRename && await page.getByRole('menuitem', { name: /^Rename/ }).getAttribute('aria-disabled') === 'true')
    ok('and Delete waits with its reason', await page.getByRole('menuitem', { name: /^Delete/ }).getAttribute('aria-disabled') === 'true' && /author, (an )?Owner or (an )?Admin/.test(await page.getByRole('menuitem', { name: /^Delete/ }).innerText()))
    await page.keyboard.press('Escape')
    as('dane')
    await page.goto(`${BASE}/contracts/${DRAFT}`, { waitUntil: 'commit' })
    ok('the editor streams the contract’s ghost', await page.locator('[aria-label="Loading contract"]').first().waitFor({ state: 'attached', timeout: 5000 }).then(() => true, () => false))
    await ready(page)
    await page.getByTestId('contract-recipient').click(); await page.waitForTimeout(400)
    const rd = page.getByRole('dialog', { name: 'Edit recipient' })
    if (await rd.count()) {
      await rd.getByLabel('Full name').fill(''); await rd.getByRole('button', { name: 'Save' }).click(); await page.waitForTimeout(200)
      ok('Edit recipient says what is missing', await rd.getByText('This field is required').isVisible())
    } else ok('Edit recipient says what is missing', false, 'no recipient button')
    await ctx.close()
  })

  sql(`delete from contracts where id in ('${EMPTY}', '${PDF}')`)
  await browser.close()
  const passed = results.filter((r) => r.pass).length
  console.log(`${passed}/${results.length} passed`)
})()
