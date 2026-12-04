// REG-667 · Demo Studio › View as — probe against :3011 on the scratch test.db
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const S = '/private/tmp/claude-501/-Users-vicky-Documents-GitHub-openmaison-prototype/3d178797-9f6d-4654-9be0-22448502c3dc/scratchpad'
const DB = `${S}/test.db`
const OUT = `${S}/shots`
const BASE = 'http://localhost:3011'
const q = (sql) => execSync(`sqlite3 "${DB}" "${sql.replace(/"/g, '\\"')}"`).toString().trim()
/* (the sales demo 2026-12-01, a deliberate change) members carry surnames and every notice names them in full: the names are read from the records */
const NM = (id) => q(`SELECT name FROM members WHERE id = '${id}'`)
const DANE = NM('dane'), SARAH = NM('sarah'), JAMES = NM('james')
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m) } else { fail++; console.log('  FAIL', m) } }

;(async () => {
  execSync(`mkdir -p ${OUT}`)
  q(`INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('lead_visibility', '"assigned"', strftime('%s','now'))`)
  q(`UPDATE members SET is_you = (id = 'dane')`)
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 1024 } })
  /* (the project page 2026-11-24, a deliberate change) round 9's P17: All leads holds a quiet divider row before the closed leads — a row of the table,
     not a lead — so the leads are the keyboard's rows (`data-kb-row`) */
  const rows = async () => { await page.locator('[role="row"][data-kb-row]').first().waitFor({ timeout: 15000 }); return page.locator('[role="row"][data-kb-row]').count() }

  console.log('Dane (Owner)')
  await page.goto(`${BASE}/leads?scope=all`, { waitUntil: 'networkidle' })   // (the calm round 5 landing 2026-11-21, a deliberate change) Open leads is the default — every live lead is All leads
  const daneRows = await rows()
  // REG-911 (Projects round 1): a direct project's client is no lead in the pipeline — the listing leaves `direct` rows out
  ok(daneRows === Number(q(`SELECT count(*) FROM leads WHERE deleted_at IS NULL AND direct = 0`)), `Dane sees ${daneRows} leads (every live lead)`)
  const block = page.getByRole('button', { name: /^Demo Studio/ })
  ok(await block.isVisible(), 'the Demo Studio block is a button')
  ok((await block.innerText()).match(new RegExp(`${DANE} · Owner`)), `second line reads the member signed in — ${DANE} · Owner`)   // (the calm UI build 2026-10-27, a deliberate change) (the audit's 1-38: was the mock's "Dane Bruce Lee")
  await page.screenshot({ path: `${OUT}/va-01-rail-dane.png`, clip: { x: 0, y: 824, width: 360, height: 200 } })
  await block.click()
  const menu = page.getByRole('menu', { name: 'View as' })
  await menu.waitFor()
  /* (the restore 2026-10-31, a deliberate change — R-13) View as and the plan are in the menu itself again, no Demo fold */
  /* (r19 2026-12-03, a deliberate change — REG-8197) View as is one row, "View as · {who you are now} ›", opening its own panel in the menu (a back
     leads out) — still no Demo fold; the menu's Studio group wears the "Demo" tag */
  ok(await menu.getByTestId('demo-fold').count() === 0 && (await menu.getByTestId('demo-viewas-open').innerText()).includes(`View as · ${DANE}`), 'the menu says "View as · Dane" on one row — no fold to open (r19 2026-12-03, a deliberate change)')
  ok(await menu.getByText('Demo', { exact: true }).first().isVisible(), 'Demo tag')   // (r19 2026-12-03, a deliberate change) the Studio group's title wears it
  await menu.getByTestId('demo-viewas-open').click()
  await menu.getByRole('group', { name: 'Members' }).waitFor()
  const items = menu.getByRole('group', { name: 'Members' }).getByRole('menuitemradio')   // (REG-705) the menu also holds the Studio plan group
  ok((await items.count()) === 9, `menu lists ${await items.count()} members (9 expected, Hui Min, Priya Tan · Accounting and Nurul Huda · Marketing included)`) /* (parity map, FB-114; S44O — call C6, R164's Marketing member: deliberate changes of this rule) */
  ok((await items.filter({ hasText: DANE }).getAttribute('aria-checked')) === 'true', 'Dane is ticked')
  ok(await items.filter({ hasText: 'Hui Min' }).getByText('Admin', { exact: true }).isVisible(), 'Hui Min · Admin')
  ok(await items.filter({ hasText: SARAH }).getByText(`Designer · reports to ${JAMES}`).isVisible(), `${SARAH} · Designer · reports to ${JAMES}`)
  await page.screenshot({ path: `${OUT}/va-02-menu.png` })

  console.log('View as Sarah (Designer)')
  await items.filter({ hasText: SARAH }).click()
  await page.getByText(`Viewing as ${SARAH} · Designer`).waitFor({ timeout: 10000 })
  ok(true, `snackbar: Viewing as ${SARAH} · Designer`)
  ok(await page.getByRole('button', { name: `Back to ${DANE}` }).isVisible(), 'snackbar offers Back to Dane')
  ok(q(`SELECT id FROM members WHERE is_you = 1`) === 'sarah', 'the flag moved to Sarah')
  await page.waitForTimeout(1500)
  ok((await block.innerText()).includes(`Viewing as ${SARAH}`), 'second line reads Viewing as Sarah')
  await page.screenshot({ path: `${OUT}/va-03-sarah-leads.png` })
  await page.goto(`${BASE}/leads?scope=all`, { waitUntil: 'networkidle' })   // (the calm round 5 landing 2026-11-21, a deliberate change) Open leads is the default — every live lead is All leads
  const sarahRows = await rows()
  const expected = Number(q(`SELECT count(DISTINCT l.id) FROM leads l JOIN lead_assignees a ON a.lead_id = l.id WHERE l.deleted_at IS NULL AND l.direct = 0 AND a.member_id = 'sarah'`))   // REG-911
  ok(sarahRows === expected, `Sarah sees ${sarahRows} leads (her own: ${expected})`)
  await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' })
  await page.screenshot({ path: `${OUT}/va-04-sarah-settings.png` })

  console.log('A Designer cannot reassign; a write as Sarah carries her name')
  const farah = q(`SELECT id FROM leads WHERE name = 'Farah Ahmad'`)
  await page.goto(`${BASE}/leads/${farah}`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Add' }).first().click()
  const pop = page.getByRole('dialog', { name: 'Assign Member' })
  await pop.waitFor()
  ok(await pop.getByText('Designers keep the leads assigned to them. Ask your manager to reassign.').isVisible(), 'Assign is read-only for a Designer')
  ok(await pop.getByText('Designer (you)').isVisible(), 'Sarah reads as "(you)" in the list')
  await page.screenshot({ path: `${OUT}/va-05-sarah-assign.png` })
  await pop.getByRole('button', { name: 'Close' }).last().click()
  const harpreet = q(`SELECT id FROM leads WHERE name = 'Harpreet Kaur'`)
  await page.goto(`${BASE}/leads/${harpreet}`, { waitUntil: 'networkidle' })
  await page.locator('[data-testid="next-follow-up"]').click()
  const dlg = page.getByRole('dialog', { name: 'Set a follow-up' })
  await dlg.waitFor()
  await dlg.getByRole('button', { name: /^When/ }).first().click().catch(async () => { await dlg.getByLabel(/When/).first().click() })
  await page.getByRole('button', { name: 'Today' }).click()
  await page.keyboard.press('Escape')
  await dlg.getByLabel(/^To-do/).fill('UAT probe follow-up')   // (the menu 2026-11-19, a deliberate change) REG-5473 · 5478
  await dlg.getByRole('button', { name: 'Save' }).click()
  await dlg.waitFor({ state: 'hidden', timeout: 10000 })
  ok(q(`SELECT creator_id FROM lead_tasks WHERE lead_id = '${harpreet}' AND title = 'UAT probe follow-up'`) === 'sarah', 'the follow-up task is created by Sarah')
  const acts = q(`SELECT group_concat(DISTINCT actor_id) FROM notifications WHERE lead_id = '${harpreet}' AND title LIKE '%UAT probe%'`)
  ok(acts === 'sarah', `its notifications name Sarah as the actor ("${acts}")`)
  await page.goto(`${BASE}/leads/${harpreet}/activity`, { waitUntil: 'networkidle' })
  await page.screenshot({ path: `${OUT}/va-06-sarah-activity.png` })

  console.log('Back to Dane')
  await page.getByRole('button', { name: /^Demo Studio/ }).click()
  await page.getByRole('menu', { name: 'View as' }).waitFor()   // (the restore 2026-10-31, a deliberate change — R-13) no fold
  await page.getByRole('menu', { name: 'View as' }).getByTestId('demo-viewas-open').click()   // (r19 2026-12-03, a deliberate change — REG-8197) View as's own panel
  await page.getByRole('menu', { name: 'View as' }).getByRole('menuitemradio').filter({ hasText: DANE }).click()
  await page.getByText(`Viewing as ${DANE} · Owner`).waitFor({ timeout: 10000 })
  ok(q(`SELECT id FROM members WHERE is_you = 1`) === 'dane', 'the flag is back on Dane')
  await page.goto(`${BASE}/leads?scope=all`, { waitUntil: 'networkidle' })   // (the calm round 5 landing 2026-11-21, a deliberate change) Open leads is the default — every live lead is All leads
  ok((await rows()) === daneRows, 'Dane sees every lead again')

  console.log('Phone 390')
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await phone.goto(`${BASE}/leads`, { waitUntil: 'networkidle' })
  /* (r19 2026-12-03, a deliberate change — REG-8208) More holds places; View as lives in the You sheet (the top bar's avatar) */
  await phone.getByRole('button', { name: /^You — / }).click()
  const row = phone.getByRole('menu', { name: 'You' }).getByTestId('demo-viewas-open')
  ok(await row.isVisible(), 'You › View as row (r19 2026-12-03, a deliberate change)')
  ok((await row.innerText()).includes('Dane'), 'the row names Dane')
  await phone.screenshot({ path: `${OUT}/va-07-phone-more.png` })
  await row.click()
  await phone.getByRole('menuitemradio').first().waitFor()
  ok((await phone.getByRole('group', { name: 'Members' }).getByRole('menuitemradio').count()) === 9, 'the sheet lists the 9 members') /* (parity map, FB-114; S44O — call C6, R164's Marketing member: deliberate changes of this rule) */   // (REG-705) the Studio plan group follows them
  await phone.screenshot({ path: `${OUT}/va-08-phone-sheet.png` })

  console.log('Overflow at 320')
  const small = await browser.newPage({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true })
  await small.goto(`${BASE}/leads`, { waitUntil: 'networkidle' })
  await small.getByRole('button', { name: /^You — / }).click()   // (r19 2026-12-03, a deliberate change — REG-8208) View as is in You
  await small.getByTestId('demo-viewas-open').click()
  await small.getByRole('menuitemradio').first().waitFor()
  ok(await small.evaluate(() => document.documentElement.scrollWidth <= 320), 'no sideways scroll at 320')

  await browser.close()
  q(`DELETE FROM settings WHERE key = 'lead_visibility'`)
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
