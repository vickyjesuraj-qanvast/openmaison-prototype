// Settings parity round 1 (REG-645) — Settings in 1.0's shape: the modules Studio · Lead management · Quotes & pricing · Notifications
// on Company's frame (tab strip, ?section=, ?from=), Studio's Who may do what (from the enforced rules — its team and entities cards went
// to Company › Members and Profile, one-home N-06), the studio's
// GST (the rate a new line starts with — its registration is the studio's entity switch on Company › Profile since one-home N-13), one read-only look, the real next quote number, the studio's name from its
// record, the copy slips.
const { chromium } = require('playwright')
/* (the sales demo 2026-12-01, a deliberate change) F10: Settings' long modules fold by card — closed except the first, one press (or an address's #id) opens one. This probe tests the cards' controls, not the
   fold: every page it opens in Settings has its cards opened as it loads (the card's own `data-open` attribute, which a re-render never closes). */
{ const _open = () => { if (!location.pathname.startsWith('/settings')) return; const go = () => document.querySelectorAll('[data-fold-card]:not([data-open])').forEach((c) => c.setAttribute('data-open', '')); new MutationObserver(go).observe(document, { childList: true, subtree: true }); document.addEventListener('DOMContentLoaded', go); go() }
  const _launch = chromium.launch.bind(chromium)
  chromium.launch = async (...a) => { const b = await _launch(...a); const nc = b.newContext.bind(b); b.newContext = async (...x) => { const c = await nc(...x); await c.addInitScript(_open); return c }; return b } }
const { execSync } = require('child_process')
const S = process.env.S, DB = process.env.TESTDB, BASE = 'http://localhost:3011'
const results = []
const ok = (name, pass, note = '') => { results.push({ name, pass, note }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? ' — ' + note : ''}`) }
const sql = (q) => execSync(`sqlite3 "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
async function step(name, fn) { try { await fn() } catch (e) { ok(name, false, e.message.split('\n').filter((l) => /waiting for|intercepts|Timeout|Error|expected/.test(l)).slice(0, 4).join(' | ')) } finally { sql(`update members set is_you = case id when 'dane' then 1 else 0 end`); sql(`delete from settings where key='lead_visibility'`) } }
async function ready(page) { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(900) }
async function snack(page, text) { await page.getByText(text, { exact: false }).first().waitFor({ timeout: 6000 }) }
const as = (id) => sql(`update members set is_you = case id when '${id}' then 1 else 0 end`)
const reach = async (page, key) => page.getByTestId(`may-${key}`).locator('[data-reach]').evaluateAll((els) => els.map((e) => e.getAttribute('data-reach')))   // (the restore 2026-10-31, a deliberate change) R-290: Who may do what is on the page again, every role side by side
const STUDIO0 = sql(`select value from settings where key='studio'`)

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  const shot = (n, p = page) => p.screenshot({ path: `${S}/shots-st1/${n}.png` })

  await step('Settings opens on Studio, the modules as a tab strip', async () => {
    await page.goto(`${BASE}/settings`); await page.getByTestId('settings-studio').waitFor(); await ready(page)
    // (One Settings 2026-11-27, a deliberate change) the module strip went: the modules are rows of Settings' list (with Company's pages), in their
    // groups, named as the list names them — the order the work runs is kept among them
    const tabs = (await page.getByTestId('settings-list').locator('[data-testid="settings-row"][href^="/settings"]').evaluateAll((els) => els.map((e) => { const c = e.cloneNode(true); c.querySelectorAll('[aria-hidden="true"], .msr, .mso').forEach((n) => n.remove()); return c.textContent }))).map((t) => t.trim())   // the rows' words, without their glyphs' ligatures
    // REG-848 (Dane UAT 2.14) put the modules in the order the work runs
    // (pending modules S14, a deliberate change of this rule) the first module is named for what it holds — Roles & access (?section=studio)
    // (pending modules S23, a deliberate change of this rule) Meetings is a module of its own, after Lead management
    // (the calm UI build 2026-10-27, a deliberate change) 1-41: the last module reads "Studio notifications" (Your profile keeps Your notifications); its key and ?section=notifications stay
    ok('eight modules in the order the work runs', tabs.join(' · ') === 'Roles & access · Menu · Lead management · Meetings · Quote rules · Project rules · Finance rules · Studio notifications', tabs.join(' · '))   // (the menu 2026-11-19, a deliberate change) REG-5464: Settings › Menu after Roles & access   // (One Settings 2026-11-27, a deliberate change) the list's groups put Quote rules before Project rules; "Quote rules" · "Project rules" · "Finance rules" are the list's words for Quotes & pricing · Projects · Finance
    ok('Roles & access is the open tab', (await page.getByTestId('settings-list').locator('[data-row="roles"]').getAttribute('aria-current')) === 'page')   // (One Settings 2026-11-27, a deliberate change) the open row, marked in the list
    // (one-home N-06, a deliberate change of this rule) Studio no longer copies Company: no Team or Issuing entities card — the module head's
    // Kept in Company: Members · Profile links open the records.
    ok('no Team or Issuing entities copy in Settings › Studio', (await page.getByTestId('studio-team').count()) === 0 && (await page.getByTestId('studio-entities').count()) === 0)
    const kept = await page.getByTestId('settings-studio').getByTestId('module-links').innerText()
    ok('Kept in Company: Members · Profile', /Members/.test(kept) && /Profile/.test(kept), kept)
    ok('the role columns still count the active team', /Owner · 1/i.test(await page.getByRole('table', { name: 'Who may do what' }).getByRole('row').first().innerText())   /* the head is set in capitals — innerText reads them */)
    ok('settings are the Owners’ and Admins’', JSON.stringify(await reach(page, 'settings')) === '["yes","yes","no","no","no","no"]') /* (S44O — call C6, a deliberate change of this rule: a sixth column, Marketing) */ /* (parity map, FB-114 — a deliberate change of this rule: a fifth column, Accounting) */
    ok('a quote is deleted by an Owner, an Admin or its creator', JSON.stringify(await reach(page, 'delete-quote')) === '["yes","yes","own","own","no","no"]') /* (S44O — call C6, a deliberate change of this rule: a sixth column, Marketing) */ /* (parity map, FB-114 — a deliberate change of this rule: a fifth column, Accounting) */
    ok('a Manager assigns within the team; a Designer does not', JSON.stringify(await reach(page, 'assign')) === '["yes","yes","team","no","yes","no"]') /* (S44O — call C6, a deliberate change of this rule: a sixth column, Marketing) */ /* (parity map, FB-114 — a deliberate change of this rule: a fifth column, Accounting) */
    ok('approval: Managers and Designers only as the backup', JSON.stringify(await reach(page, 'approve')) === '["yes","yes","backup","backup","no","no"]') /* (S44O — call C6, a deliberate change of this rule: a sixth column, Marketing) */ /* (parity map, FB-114 — a deliberate change of this rule: a fifth column, Accounting) */
    ok('everyone sees every lead (the studio’s setting)', JSON.stringify(await reach(page, 'see')) === '["yes","yes","yes","yes","yes","no"]') /* (S44O — call C6, a deliberate change of this rule: a sixth column, Marketing) */ /* (parity map, FB-114 — a deliberate change of this rule: a fifth column, Accounting) */
    await shot('01-studio')
    // (the restore 2026-10-31, a deliberate change) R-290 · R-291 · R-293 · R-295: the module's title shows, Who sees leads says its whole reach, the
    // table is on the page with every role side by side
    ok('the module’s title shows over its help', await page.getByRole('heading', { level: 2, name: 'Roles & access' }).isVisible())
    ok('Who sees leads says what it covers — contracts, X-Ray readings, its row in Qanvast Ops', /X.Ray readings, and its row in Qanvast Ops/.test(await page.getByTestId('lead-visibility').innerText()))
    ok('the roles’ table is on the page, no See the list', await page.getByRole('table', { name: 'Who may do what' }).isVisible() && await page.getByTestId('studio-roles-open').count() === 0)
    ok('no Related line at the module’s end', await page.getByTestId('module-related').count() === 0)
  })

  await step('Who may do what follows the studio’s settings', async () => {
    sql(`insert or replace into settings (key, value, updated_at) values ('lead_visibility', '"assigned"', strftime('%s','now'))`)
    sql(`insert or replace into settings (key, value, updated_at) values ('quote_rules', '{"roundStep":0,"paymentLock":true,"backupApproverId":"sarah","preparedBy":"member"}', strftime('%s','now'))`)
    await page.goto(`${BASE}/settings?section=studio`); await page.getByTestId('studio-roles').waitFor(); await ready(page)
    ok('assigned only: a Manager sees the team’s, a Designer her own', JSON.stringify(await reach(page, 'see')) === '["yes","yes","team","own","yes","no"]') /* (S44O — call C6, a deliberate change of this rule: a sixth column, Marketing) */ /* (parity map, FB-114 — a deliberate change of this rule: a fifth column, Accounting) */
    ok('the payment lock: only Owners and Admins change it; a Manager and a Designer ask', JSON.stringify(await reach(page, 'payments')) === '["yes","yes","submit","submit","no","no"]') /* (UAT round 2026-11-01, a deliberate change) rows 554 · 642: locked, the others ask for a change an Owner or an Admin approves */ /* (S44O — call C6, a deliberate change of this rule: a sixth column, Marketing) */ /* (parity map, FB-114 — a deliberate change of this rule: a fifth column, Accounting) */
    ok('the backup approver is named', /Sarah/.test(await page.getByTestId('backup-line').innerText()))
    await page.getByTestId('studio-roles').scrollIntoViewIfNeeded(); await shot('02-roles-following-settings')
    sql(`delete from settings where key='quote_rules'`)
  })

  await step('modules in the address; Finance live with money out; the studio’s own name', async () => {
    await page.goto(`${BASE}/settings`); await ready(page)
    await page.getByTestId('settings-list').locator('[data-row="leads"]').click(); await page.waitForURL(/section=leads/);   /* (One Settings 2026-11-27, a deliberate change) the list's row, the strip gone */ await page.getByTestId('settings-leads').waitFor(); await ready(page)
    const help = await page.getByTestId('settings-leads').locator('p').first().innerText()
    ok('Lead management applies to Demo Studio (from the record, no Pte Ltd)', /every lead in Demo Studio —/.test(help), help)
    ok('Kept in Company: Integrations · Questionnaire · Members', /Integrations/.test(await page.getByTestId('module-links').innerText()) && /Questionnaire/.test(await page.getByTestId('module-links').innerText()))
    /* (pending modules, a deliberate change of this rule) S05: the Stage movement card became Lead stages — the stages are its rows, How leads move inside it */
    ok('the stage movement card names the fixed stages', await (async () => { const t = await page.getByTestId('lead-stages').innerText(); return ['New', 'Contacted', 'Met', 'Quote Sent', 'Won', 'On hold', 'Lost'].every((s) => t.includes(s)) && /How leads move/i.test(t) })())   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: the stage reads "On hold"
    ok('the On Hold field reads well', (await page.getByLabel('Add an On Hold reason').count()) === 1)
    ok('the reasons, saved equal to the defaults, say so', /These are the defaults\./.test(await page.getByTestId('lead-reasons').innerText()))   // (the restore 2026-10-31, a deliberate change) R-289: the defaults' line is back
    await shot('03-lead-management')
    // REG-921 (Projects round 1) made Settings › Projects live; the gaps build's money out (F1, REG-1261…) made Settings › Finance live
    await page.getByTestId('settings-list').locator('[data-row="finance"]').click(); await page.waitForURL(/section=finance/)   // (One Settings 2026-11-27, a deliberate change) the list's Finance rules, the strip gone
    ok('Finance opens its own module now (money out)', /section=finance/.test(page.url()))
    // (the restore 2026-10-31, a deliberate change) R-286 · R-288: where how a client pays is kept, said under the head again; Document numbers' rules in its help
    await page.getByTestId('settings-finance').waitFor(); await ready(page)
    /* (r19 2026-12-03, a deliberate change — REG-8360) the fourth line of preamble went: what Profile holds is its door's hover words */
    await page.getByTestId('settings-finance').getByTestId('module-links').getByRole('button', { name: 'Profile' }).hover(); await page.waitForTimeout(800)
    ok('Finance says where how a client pays is kept — the Profile door’s words (r19 2026-12-03, a deliberate change)', /How a client pays — the bank and PayNow —/.test(await page.locator('[role="tooltip"]').last().innerText().catch(() => '')))
    await page.mouse.move(2, 2)
    ok('Document numbers says its rules in its help, no fold', /The prefix is letters and digits, up to 8/.test(await page.getByTestId('settings-finance').innerText()) && await page.getByTestId('document-numbers-how').count() === 0)
    await page.goto(`${BASE}/settings?section=leads`); await page.getByTestId('settings-leads').waitFor(); await ready(page)
    sql(`update settings set value = json_set(value, '$.name', 'Acme Interiors Pte Ltd') where key='studio'`)
    await page.reload(); await page.getByTestId('settings-leads').waitFor(); await ready(page)
    ok('a renamed studio reads its new name', /every lead in Acme Interiors —/.test(await page.getByTestId('settings-leads').locator('p').first().innerText()))
    sql(`update settings set value = '${STUDIO0}' where key='studio'`)
    await page.getByTestId('settings-list').locator('[data-row="projects"]').click(); await page.waitForURL(/section=projects/).catch(() => {})   // (One Settings 2026-11-27, a deliberate change) the list's Project rules, the strip gone
    ok('Projects opens its own module (REG-921)', /section=projects/.test(page.url()), page.url())
  })

  // (the restore 2026-10-31, a deliberate change) R-296 · R-297: Notifications says its channel rule and keeps every message's words on the page;
  // R-259…R-261: Company › Profile is one page, its helpers say the template fields, the Brand kit's door card at its foot
  await step('Notifications’ words and Profile’s one page are back', async () => {
    await page.goto(`${BASE}/settings?section=notifications`); await page.getByTestId('settings-notifications').waitFor(); await ready(page)
    /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change) the head says it in one sentence; every message's words sit behind its area's Edit wording */
    ok('the head says the channels in one sentence', /How your team and your clients hear about what happens: in the bell, by email or on WhatsApp\./.test(await page.getByTestId('settings-notifications').innerText()))
    await page.getByTestId('wording-leads').click(); await page.waitForTimeout(500)
    await page.getByTestId('wording-open-new_lead').click(); await page.waitForTimeout(300)
    ok('each area keeps its Edit wording door, every message behind it', await page.getByTestId('wording-message-new_lead-whatsapp').count() === 1 && await page.getByTestId('wording-message-new_lead-email').count() === 1)
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    await page.goto(`${BASE}/company/profile`); await page.getByTestId('profile').waitFor(); await ready(page)
    ok('Profile is one page — no tabs, every card', await page.getByRole('tab', { name: 'Bank & entities' }).count() === 0 && await page.getByTestId('entities').count() === 1 && await page.getByTestId('registrations').count() === 1 && await page.getByTestId('profile-about').count() === 1)
    /* (the sales demo 2026-12-01, a deliberate change) the details card no longer prints "{studio_name}" in a helper: the card says in words what quotes and contracts print (the studio’s name…) and the Tagline helper still names its template field */
    ok('the helpers name the template fields', /the studio’s name/.test(await page.locator('#details').innerText()) && /\{studio_tagline\}/.test(await page.locator('#details').innerText()))
    ok('the Brand kit’s door card at the page’s foot', /Logo, stamp, badges, colours and type/.test(await page.getByTestId('brand-kit-link').innerText()))
    ok('the About page keeps its own Save', await page.getByTestId('profile-about').getByTestId('about-save').count() === 1)
  })

  await step('Quotes & pricing: the real next number, GST', async () => {
    await page.goto(`${BASE}/settings?section=quotes`); await page.getByTestId('settings-quotes').waitFor(); await ready(page)
    const next = `OM-${Number(sql(`select max(cast(substr(number, 4) as integer)) from quotes`)) + 1}`
    ok('the example is the next quote’s number', (await page.getByTestId('number-example').innerText()) === next, `${await page.getByTestId('number-example').innerText()} vs ${next}`)
    ok('Kept in Company: Templates · Price book', /Templates/.test(await page.getByTestId('module-links').innerText()) && /Price book/.test(await page.getByTestId('module-links').innerText()))
    /* (one-home N-13, a deliberate change of this rule) Settings › Quotes & pricing keeps only the rate; whether the studio is registered is its
       own issuing entity's switch on Company › Profile, saved with the company details into the same record (settings `studio`). */
    let gst = page.getByTestId('gst'); await gst.scrollIntoViewIfNeeded()
    ok('Settings keeps only the rate — no registration switch here', (await gst.locator('input[type="checkbox"]').count()) === 0)
    const registered = async (on) => {
      await page.goto(`${BASE}/company/profile`); await page.getByTestId('entities').waitFor(); await ready(page)   // (the restore 2026-10-31, a deliberate change) R-259: Profile is one page again
      const sw = page.getByTestId('studio-gst'); await sw.scrollIntoViewIfNeeded()
      if ((await sw.locator('input[type="checkbox"]').isChecked()) !== on) await sw.click()
      await page.getByRole('button', { name: 'Save changes', exact: true }).click(); await snack(page, 'Company details saved')   // one Save (5-18)   // (the pending calls build 2026-11-03, a deliberate change) c04: Company › Profile's header reads “Save changes”
      await page.goto(`${BASE}/settings?section=quotes`); await page.getByTestId('settings-quotes').waitFor(); await ready(page)
      gst = page.getByTestId('gst'); await gst.scrollIntoViewIfNeeded()
    }
    await registered(false)
    ok('registration off (on Company › Profile) is saved', sql(`select json_extract(value, '$.gstRegistered') from settings where key='studio'`) === '0')
    ok('the rate rests while off', await gst.getByLabel('GST rate (%)').isDisabled())
    await shot('04-gst-off')
    await registered(true)
    ok('registration on again', sql(`select json_extract(value, '$.gstRegistered') from settings where key='studio'`) === '1')
    await gst.getByLabel('GST rate (%)').fill('8.5')   // a rate takes one decimal (the amount filter kept whole numbers — reader E, price book audit)
    await gst.getByRole('button', { name: 'Save', exact: true }).click(); await snack(page, 'New lines start at 8.5% GST')   // (the calm UI build 2026-10-27, a deliberate change) one Save label (5-18)
    ok('the rate is saved', sql(`select json_extract(value, '$.gstPct') from settings where key='studio'`) === '8.5')
    await gst.getByLabel('GST rate (%)').fill('45')
    ok('a rate past 30 is refused', /Between 0 and 30/.test(await gst.innerText()) && await gst.getByRole('button', { name: 'Save', exact: true }).isDisabled())
    await shot('05-gst-rate')
  })

  await step('a new line starts at the studio’s rate', async () => {
    const q = sql(`select q.id from quotes q where q.status='Draft' and q.deleted_at is null and exists (select 1 from quote_items i where i.quote_id=q.id and i.kind='item') limit 1`)
    const before = Number(sql(`select count(*) from quote_items where quote_id='${q}'`))
    await page.goto(`${BASE}/quotes/${q}`); await ready(page)
    // (Dane's Items-sections round REG-2525…2539, a deliberate change of this rule) the row's edge + is `edgeAdd` now, and a section row carries
    // one too — a LINE's own "Add item below", pressed in place (the next row sits over a row's edge until it is hovered)
    const add = page.locator('[role="row"][data-item-id]:not([data-group])').getByRole('button', { name: /^Add item below/ }).first()
    await add.scrollIntoViewIfNeeded(); await add.dispatchEvent('click'); await page.waitForTimeout(1500)
    const after = Number(sql(`select count(*) from quote_items where quote_id='${q}'`))
    ok('a line was added', after === before + 1, `${before} → ${after}`)
    ok('it carries 8.5 % GST', Number(sql(`select gst_pct from quote_items where quote_id='${q}' order by created_at desc limit 1`)) === 8.5)
  })

  await step('one read-only look for a Designer', async () => {
    as('sarah')
    await page.goto(`${BASE}/settings?section=leads`); await page.getByTestId('settings-leads').waitFor(); await ready(page)
    ok('the line under the title', /Only Owners and Admins change these\./.test(await page.getByTestId('read-only-line').first().innerText()))
    /* (S42 B-12) the Lead stages card says it again in its own head — Manage Stages lands there (#lead-stages), past the module's line */
    ok('the Lead stages card says it too', (await page.getByTestId('lead-stages').getByTestId('read-only-line').count()) === 1)
    ok('the stage movement choices are shown, disabled', await page.getByRole('radio', { name: /^One stage at a time/ }).isDisabled())   // (the calm UI build 2026-10-27, a deliberate change) W-240: Linear → One stage at a time
    ok('nothing to add or remove', (await page.getByLabel('Add a source').count()) === 0 && (await page.getByRole('button', { name: /^(Remove|Retire|Stop offering)\b/ }).count()) === 0)
    ok('the demo’s simulate button is not offered', (await page.getByRole('button', { name: /Simulate an enquiry|^Try it$/ }).count()) === 0)   // (the calm UI build 2026-10-27, a deliberate change) W-377
    await shot('06-read-only-leads')
    await page.goto(`${BASE}/settings?section=quotes`); await page.getByTestId('settings-quotes').waitFor(); await ready(page)
    ok('the GST rate is shown, disabled', await page.getByTestId('gst').getByLabel('GST rate (%)').isDisabled())   // (one-home N-13) the registration switch is Profile's now
    ok('no Save on the rate or the numbering', (await page.getByTestId('gst').getByRole('button', { name: 'Save', exact: true }).count()) === 0 && (await page.getByTestId('numbering').getByRole('button', { name: 'Save', exact: true }).count()) === 0)   // (the calm UI build 2026-10-27, a deliberate change) one Save label (5-18)
    ok('the number pattern shows, disabled', await page.getByLabel('Prefix').isDisabled())
    ok('the trades show, nothing to press on them', (await page.getByTestId('trade').count()) > 0 && (await page.getByTestId('trade').getByRole('button').count()) === 0)
    await shot('07-read-only-quotes')
  })

  await step('Back from a Company page returns to the module, and on to where Settings was opened', async () => {
    await page.goto(`${BASE}/settings?section=leads&from=%2Fleads`); await page.getByTestId('settings-leads').waitFor(); await ready(page)
    ok('Settings opened from Leads says so', (await page.getByRole('link', { name: 'Leads' }).count()) >= 1)
    await page.getByTestId('module-links').getByRole('button', { name: 'Integrations' }).click()   // (the restore 2026-10-31, a deliberate change) R-293: the Kept in Company doors are back under the module's title, the house text buttons
    await page.waitForURL(/\/company\/integrations/); await ready(page)
    /* (One Settings 2026-11-28, a deliberate change) REG-7168: a Related door to a row of the same list opens it as the list opens it — its own
       plain header, no Back, the list beside it marking it — and the list is the way between rows (one header per page) */
    ok('Related › Integrations opens the row as the list does: no Back, the list marking it (One Settings 2026-11-28, a deliberate change)',
      !/from=/.test(page.url()) && (await page.locator('header').getByRole('link', { name: 'Lead management', exact: true }).count()) === 0
      && (await page.locator('[data-testid="settings-row"][data-row="integrations"][aria-current="page"]').count()) === 1)
    await shot('08-company-from-settings')
    await page.locator('[data-testid="settings-row"][data-row="leads"]').click()
    await page.waitForURL(/\/settings\?section=leads/); await ready(page)
    ok('the list takes it back to Lead management (One Settings 2026-11-28, a deliberate change)', /\/settings\?section=leads/.test(page.url()), page.url())
  })

  await step('phone and tablet', async () => {
    for (const [w, h, name] of [[390, 844, '09-phone-studio'], [768, 1024, '10-tablet-roles'], [320, 700, null]]) {
      const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
      const p = await c.newPage(); p.setDefaultTimeout(12000)
      for (const sec of ['studio', 'leads', 'quotes', 'notifications']) {
        await p.goto(`${BASE}/settings?section=${sec}`); await ready(p)
        const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        ok(`${w}: ${sec} fits the width`, over <= 0, `${over}px over`)
      }
      await p.goto(`${BASE}/settings?section=studio`); await ready(p)
      for (const t of ['Who may do what']) {   // (one-home N-06) the Issuing entities table left Settings › Studio
        const clip = await p.getByRole('table', { name: t }).evaluate((e) => e.scrollWidth - e.clientWidth)
        ok(`${w}: ${t} shows every column`, clip <= 0, `${clip}px clipped`)
      }
      if (name) {
        if (w === 768) await p.getByTestId('studio-roles').scrollIntoViewIfNeeded()
        await shot(name, p)
      }
      await c.close()
    }
  })

  await browser.close()
  const passed = results.filter((r) => r.pass).length
  console.log(`\n${passed}/${results.length} passed`)
})()
