// Settings parity round 2 (REG-646) — who may change the studio: Company › Members adds, deactivates (with Undo) and reactivates members
// under the Owner rules; a deactivated member leaves the pickers and the notices but keeps their records; Owners and Admins alone change
// Notifications, Integrations, Profile, the brand kit and a template's default / rename / delete (the menus say why); More › Company on a phone.
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const S = process.env.S, DB = process.env.TESTDB, BASE = 'http://localhost:3011'
const results = []
const ok = (name, pass, note = '') => { results.push({ name, pass, note }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? ' — ' + note : ''}`) }
const sql = (q) => execSync(`sqlite3 "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
async function step(name, fn) { try { await fn() } catch (e) { ok(name, false, e.message.split('\n').filter((l) => /waiting for|intercepts|Timeout|Error|expected/.test(l)).slice(0, 4).join(' | ')) } finally { sql(`update members set is_you = case id when 'dane' then 1 else 0 end`) } }
async function ready(page) { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(900) }
async function snack(page, text) { await page.getByText(text, { exact: false }).first().waitFor({ timeout: 6000 }) }
const as = (id) => sql(`update members set is_you = case id when '${id}' then 1 else 0 end`)
const MICHELLE0 = sql(`select coalesce(manager_id, 'none') || '|' || accepting_leads from members where id='michelle'`)
/* (the sales demo 2026-12-01, a deliberate change) members carry surnames and every panel, dialog and snackbar names them in full: the names are read from the records */
const NAMEOF = (id) => sql(`select name from members where id='${id}'`)
const SARAH = NAMEOF('sarah'), DANE = NAMEOF('dane'), MICH = NAMEOF('michelle')
const row = (page, name) => page.getByTestId('member-row').filter({ has: page.locator('span[class*="__name"]').filter({ hasText: new RegExp(`^${name}`) }) })
/* (Members calm 2026-11-22, a deliberate change) Company › Members is the house list and edit panel: a row is one quiet line and a press on it opens the member's panel, where every
   control the row carried now sits (its rule, save and Undo unchanged); the deactivated are the scope pill's Deactivated list (`?scope=deactivated`) */
const panelOf = async (page, name) => { await row(page, name).locator('[role="cell"][data-col="role"]').click(); const d = page.getByRole('dialog', { name: `${name} — member` }); await d.waitFor(); await page.waitForTimeout(400); return d }
const closePanel = async (page) => { await page.getByRole('dialog').filter({ has: page.getByTestId('member-panel') }).getByRole('button', { name: 'Close' }).first().click().catch(() => {}); await page.waitForTimeout(400) }
// (the restore 2026-10-31, a deliberate change) R-241…R-253 · R-290: a member row's presses are on the row again (no ⋮), and Who may do what is on Roles & access again (no drawer)

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  const shot = (n, p = page) => p.screenshot({ path: `${S}/shots-st2/${n}.png` })

  // (the restore 2026-10-31, a deliberate change) R-241…R-255: the Members row as it was before the calm build — read on the page as it lands
  await step('the Members rows carry their facts and presses again', async () => {
    await page.goto(`${BASE}/company/members`); await page.getByTestId('members').waitFor(); await ready(page)
    const card = page.locator('section[aria-labelledby="members-title"]')
    /* (Members calm 2026-11-22, a deliberate change) the list keeps its title; the roles paragraph is the ⓘ beside the page's title (its words, on a hover or a tap), its last sentence and
       link the list's foot; a row's ⋮ and the member's panel are back (REG-3259's, now the house list's) */
    await page.getByTestId('members-rules').hover(); await page.waitForTimeout(700)
    ok('the card is titled People and roles, with the roles paragraph', /People and roles/.test(await card.innerText()) && /A Manager assigns within their team/.test(await page.locator('[role="tooltip"]').first().innerText().catch(() => '')) && await page.getByTestId('members-visibility-link').count() === 1)
    await page.mouse.move(700, 980)
    ok('a ⋮ on every row; the name opens the member', await page.getByTestId('member-more').count() === await page.getByTestId('member-row').count() && await page.getByTestId('member-open').count() === await page.getByTestId('member-row').count())
    const james = row(page, 'James')
    ok('a Manager’s row names their team', /Team: |No designers report to them yet/.test(await james.innerText()))
    let sarah = await panelOf(page, SARAH)
    ok('a Designer’s panel: Reports to, Open to new leads, Max projects, Preferences, Public profile, Deactivate', await sarah.locator('[data-reports-to] [role="combobox"]').count() === 1 && await sarah.getByRole('switch', { name: `${SARAH} open to new leads` }).count() === 1
      && await sarah.getByTestId('member-capacity').count() === 1 && await sarah.getByRole('button', { name: 'Preferences' }).count() === 1 && await sarah.getByTestId('member-about').count() === 1 && await sarah.getByRole('button', { name: 'Deactivate' }).count() === 1)
    ok('the pencils: another’s', await sarah.getByTestId('member-edit').count() === 1)
    ok('PayNow in the panel, with Add or Change', await sarah.getByTestId('member-paynow-edit').count() === 1)
    await closePanel(page)
    const dane = await panelOf(page, DANE)
    ok('the pencils: your own', await dane.getByTestId('member-your-profile').count() === 1)
    ok('an Owner’s panel: Runs the studio', /Runs the studio/.test(await dane.innerText()))
    await closePanel(page)
    sarah = await panelOf(page, SARAH)
    // R-256…R-258: the Lead preferences dialog says what Must match and Nice to have do, each row on Any says it won't count, and the count shows
    await sarah.getByRole('button', { name: 'Preferences' }).click(); await page.waitForTimeout(500)
    const pd = page.getByRole('dialog').filter({ has: page.getByTestId('pref-count') })
    const pt = await pd.innerText()
    ok('the preferences dialog says what Must match and Nice to have do', /Must match means you strongly prefer those leads/.test(pt) && /Nice to have gives a soft boost/.test(pt))
    ok('a category on Any says it won’t affect matching', /This category won’t affect lead matching/.test(pt))
    ok('the count shows: n of 4 categories configured', /\d of 4 categories configured/.test(await pd.getByTestId('pref-count').innerText()) && await pd.getByTestId('pref-count').isVisible())
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  })

  await step('an Owner adds a member', async () => {
    /* (the pending calls build 2026-11-03, a deliberate change) p1-a5: Add member is refused once every seat on the plan is used — the studio adds a seat first, as Change seats does, so this step can add */
    sql(`update subscriptions set seats = seats + 20 where cancelled_at is null`)
    await page.goto(`${BASE}/company/members`); await page.getByTestId('members').waitFor(); await ready(page)
    await page.getByRole('button', { name: 'Add member' }).click()
    const dlg = page.getByRole('dialog', { name: 'Add member' })
    await dlg.getByRole('button', { name: 'Add member' }).click()
    ok('a name is asked for', /This field is required/.test(await dlg.innerText()))   // (sweep S4 #23) the house message
    await dlg.getByLabel('Name').fill('Priya'); await dlg.getByLabel('Phone').fill('1234')
    await dlg.getByRole('button', { name: 'Add member' }).click()
    ok('a wrong phone is refused as typed', /Enter a valid 8-digit Singapore number/.test(await dlg.innerText()))
    await dlg.getByLabel('Phone').fill('91234567'); await dlg.getByLabel('Email').fill('priya@demostudio.sg')
    await shot('01-add-member')
    // REG-795 (UX audit S6): a Designer who reports to nobody yet is added with the next step on the snackbar
    await dlg.getByRole('button', { name: 'Add member' }).click(); await snack(page, 'Priya added')
    ok('the snackbar offers Set who they report to', await page.locator('[role="status"]').getByRole('button', { name: 'Set who they report to' }).count() >= 1)
    ok('the member is on the record, active, with the phone', sql(`select role || '|' || is_active || '|' || phone from members where name='Priya'`) === 'Designer|1|91234567')
    await page.getByRole('button', { name: 'Add member' }).click()
    await page.getByRole('dialog', { name: 'Add member' }).getByLabel('Name').fill(SARAH)
    await page.getByRole('dialog', { name: 'Add member' }).getByRole('button', { name: 'Add member' }).click(); await snack(page, `${SARAH} is already a member`)
    ok('a second Sarah is refused', sql(`select count(*) from members where name='${SARAH}'`) === '1')
    await page.keyboard.press('Escape')
  })

  await step('deactivate names the open work, and Undo brings the member back', async () => {
    await page.goto(`${BASE}/company/members`); await ready(page)
    await (await panelOf(page, MICH)).getByRole('button', { name: 'Deactivate' }).click()   // (Members calm 2026-11-22, a deliberate change) the panel's foot
    const dlg = page.getByRole('dialog', { name: `Deactivate ${MICH}?` })
    ok('the confirm names her open leads', /open lead/.test(await dlg.innerText()), (await dlg.innerText()).slice(0, 160))
    await shot('02-deactivate-confirm')
    await dlg.getByRole('button', { name: 'Deactivate' }).click(); await snack(page, `${MICH} deactivated`)
    ok('deactivated on the record', sql(`select is_active from members where id='michelle'`) === '0')
    await page.getByRole('button', { name: 'Undo' }).click(); await snack(page, `${MICH} is back`)
    ok('Undo brings her back exactly — her manager, open to leads as before', sql(`select is_active || '|' || coalesce(manager_id, 'none') || '|' || accepting_leads from members where id='michelle'`) === `1|${MICHELLE0}`)
  })

  await step('a deactivated member keeps her records and leaves the pickers', async () => {
    const lead = sql(`select l.id from leads l where l.deleted_at is null and l.stage not in ('Won','Lost') and exists (select 1 from lead_assignees a where a.lead_id=l.id and a.member_id='sarah') limit 1`)
    /* (the sales demo 2026-12-01, a deliberate change) every live lead of the rebuilt demo has an owner (none is left with nobody): the picker is opened on a live lead Sarah is not on, found by its state — it must not offer her either */
    const other = sql(`select l.id from leads l where l.deleted_at is null and l.stage in ('New','Contacted','Met') and not exists (select 1 from lead_assignees a where a.lead_id=l.id and a.member_id='sarah') order by l.name limit 1`)
    await page.goto(`${BASE}/company/members`); await ready(page)
    await (await panelOf(page, SARAH)).getByRole('button', { name: 'Deactivate' }).click()   // (Members calm 2026-11-22, a deliberate change) the panel's foot
    await page.getByRole('dialog', { name: `Deactivate ${SARAH}?` }).getByRole('button', { name: 'Deactivate' }).click(); await snack(page, `${SARAH} deactivated`)
    await page.goto(`${BASE}/company/members?scope=deactivated`); await ready(page)   // (Members calm 2026-11-22, a deliberate change) the scope pill's Deactivated list
    ok('Sarah listed under Deactivated with Reactivate', /Sarah/.test(await page.getByTestId('members-inactive').innerText()) && (await page.getByTestId('members-inactive').getByRole('button', { name: 'Reactivate' }).count()) === 1)
    ok('her own settings stay for Reactivate', sql(`select coalesce(manager_id, 'none') || '|' || accepting_leads from members where id='sarah'`) === 'james|1')
    await shot('03-deactivated')
    await page.goto(`${BASE}/leads/${lead}`); await ready(page)
    ok('her lead still carries her name', /Sarah/.test(await page.locator('main, body').first().innerText()))
    await page.goto(`${BASE}/leads/${other}`); await ready(page)
    await page.locator('aside[aria-label="Lead info"] [data-kb="assign"]').first().click(); await page.waitForTimeout(500)   // (the sales demo 2026-12-01, a deliberate change) the lead's Members card opens the picker through its own handle (data-kb="assign")
    const listed = await page.getByRole('checkbox', { name: /^Assign / }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
    ok('the Assign picker no longer offers her', listed.length > 0 && !listed.some((l) => l.includes(SARAH)), listed.join(', '))
    await page.keyboard.press('Escape')
    await page.goto(`${BASE}/settings?section=studio`); await ready(page)
    // (one-home N-06, a deliberate change of this rule) Settings › Studio keeps no team list — Company › Members (above) names her; the role
    // columns count only the active team.
    const designers = sql(`select count(*) from members where role='Designer' and is_active=1`)
    ok('Settings › Studio counts her nowhere', new RegExp(`Designer · ${designers}`, 'i').test(await page.getByRole('table', { name: 'Who may do what' }).getByRole('row').first().innerText()) && (await page.getByTestId('studio-team').count()) === 0, `${designers} active Designers`)
    await page.goto(`${BASE}/company/members?scope=deactivated`); await ready(page)   // (Members calm 2026-11-22, a deliberate change)
    await page.getByTestId('members-inactive').getByTestId('member-inactive').first().hover(); await page.getByTestId('members-inactive').getByRole('button', { name: 'Reactivate' }).click(); await snack(page, `${SARAH} reactivated`)
    ok('reactivated', sql(`select is_active from members where id='sarah'`) === '1')
  })

  await step('the Owner rules, as an Admin', async () => {
    sql(`update members set role='Admin' where id='germaine'`); as('germaine')
    await page.goto(`${BASE}/company/members`); await ready(page)
    const ownerP = await panelOf(page, DANE)   // (Members calm 2026-11-22, a deliberate change) each control in the member's panel
    ok('an Admin cannot change the Owner’s role', await ownerP.getByTestId('member-role').locator('button, input').first().isDisabled())
    ok('nor deactivate the Owner', await ownerP.getByRole('button', { name: 'Deactivate' }).isDisabled())
    await closePanel(page)
    ok('nor their own', await (await panelOf(page, NAMEOF('germaine'))).getByTestId('member-role').locator('button, input').first().isDisabled())
    await closePanel(page)
    await page.getByRole('button', { name: 'Add member' }).click()
    const dlg = page.getByRole('dialog', { name: 'Add member' })
    await dlg.getByRole('combobox', { name: 'Role' }).click(); await page.waitForTimeout(300)
    const opts = await page.getByRole('option').allInnerTexts(); await page.keyboard.press('Escape')
    ok('Add member never offers Owner to an Admin', opts.length > 0 && !opts.some((o) => /^Owner$/i.test(o.trim())), opts.join(','))
    await page.keyboard.press('Escape')
    await shot('04-admin-owner-rules')
    as('dane')
    await page.goto(`${BASE}/company/members`); await ready(page)
    const own = await panelOf(page, DANE)   // (Members calm 2026-11-22, a deliberate change)
    ok('the Owner cannot change their own role', await own.getByTestId('member-role').locator('button, input').first().isDisabled())
    ok('and is never offered Deactivate on themself', (await own.getByRole('button', { name: 'Deactivate' }).count()) === 0)
    await closePanel(page)
    await page.goto(`${BASE}/settings?section=studio`); await ready(page)
    ok('Who may do what: only an Owner makes an Owner', JSON.stringify(await page.getByTestId('may-owner').locator('[data-reach]').evaluateAll((els) => els.map((e) => e.getAttribute('data-reach')))) === '["yes","no","no","no","no","no"]') /* (S44O — call C6, a deliberate change of this rule: a sixth column, Marketing) */ /* (parity map, FB-114 — a deliberate change of this rule: a fifth column, Accounting) */
    sql(`update members set role='Designer' where id='germaine'`)
  })

  await step('a Designer reads what Owners and Admins change', async () => {
    as('alex')
    await page.goto(`${BASE}/settings?section=notifications`); await page.getByTestId('settings-notifications').waitFor(); await ready(page)
    ok('Notifications: the read-only line', (await page.getByTestId('read-only-line').count()) === 1)
    ok('Notifications: switches disabled, no Edit (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)', await page.getByTestId('area-leads').locator('input[type="checkbox"]').first().isDisabled() && (await page.getByRole('button', { name: 'Edit', exact: true }).count()) === 0)   // exact: the rail's AI credits button (REG-699) holds "edit"
    await shot('05-designer-notifications')
    await page.goto(`${BASE}/company/profile`); await page.getByTestId('profile').waitFor(); await ready(page)
    ok('Profile: read-only, no Save', (await page.getByTestId('read-only-line').count()) === 1 && (await page.getByRole('button', { name: /^(Save|Save changes)$/ }).count()) === 0 && await page.getByLabel('Company name').isDisabled())   // (the calm UI build 2026-10-27, a deliberate change) the header's one Save (5-18)
    await shot('06-designer-profile')
    await page.goto(`${BASE}/company/templates/brand`); await ready(page)
    ok('Brand kit: read-only, no Save changes', (await page.getByTestId('read-only-line').count()) === 1 && (await page.getByRole('button', { name: 'Save changes' }).count()) === 0)
    await page.goto(`${BASE}/company/templates/quotes`); await ready(page)
    await page.getByRole('button', { name: /^More options for / }).first().click({ force: true }); await page.waitForTimeout(400)
    const items = await page.getByRole('menuitem').evaluateAll((els) => els.map((e) => `${e.textContent?.trim()}:${e.getAttribute('aria-disabled') ?? e.hasAttribute('disabled')}`))
    // a disabled row prints its reason in the row (REG-728), so a row's text is its label then its reason
    ok('a quote template’s default, rename and delete are refused in the menu', ['Set as default', 'Rename', 'Delete'].every((l) => items.some((i) => i.startsWith(l) && /:true$/.test(i))), items.join(' · '))
    await shot('07-designer-template-menu')
    await page.keyboard.press('Escape')
    await page.goto(`${BASE}/company/integrations`); await ready(page)
    ok('Integrations: no connect or try', (await page.getByRole('button', { name: /Connect a Facebook page|Simulate|^Try it$/ }).count()) === 0)   // (the calm UI build 2026-10-27, a deliberate change) Simulate … (demo) reads Try it (W-377)
  })

  /* (One Settings 2026-11-27, a deliberate change) More's Company row is Settings, opening Settings' list (/settings on a phone, lane F's list page) — Company's sheet went; the
     sections' help lines (R-240) live in the list's search */
  await step('You › Settings on a phone', async () => {   // (Studio menu 2026-11-28, a deliberate change) was More › Settings
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const p = await c.newPage(); p.setDefaultTimeout(12000)
    await p.goto(`${BASE}/leads`); await ready(p)
    /* (Studio menu 2026-11-28, a deliberate change — REG-7194) Settings left More for the studio menu: on a phone, the You sheet (the dock's avatar) */
    await p.locator('[data-testid="phone-avatar"]').click(); await p.waitForTimeout(600)
    await p.locator('[data-testid="open-settings"]').filter({ visible: true }).first().click()
    await p.waitForURL((u) => u.pathname === '/settings'); await ready(p)
    ok('You › Settings opens Settings’ list (One Settings 2026-11-27; Studio menu 2026-11-28, a deliberate change)', new URL(p.url()).pathname === '/settings' && !new URL(p.url()).searchParams.get('section'))
    await shot('08-phone-company-sheet', p)
    await p.getByRole('link', { name: /^Members/ }).first().click()
    await p.waitForURL(/\/company\/members/); await ready(p)
    ok('Members is reachable on a phone', true)
    await shot('09-phone-members', p)
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    ok('Members fits the phone', over <= 0, `${over}px over`)
    await c.close()
  })

  await browser.close()
  const passed = results.filter((r) => r.pass).length
  console.log(`\n${passed}/${results.length} passed`)
})()
