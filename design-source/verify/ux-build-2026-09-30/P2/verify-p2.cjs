// UX audit build 2026-09-30 · package P2 — the Leads listing and import (L3 · L4 · L5 · L8 · L11).
// Run against `next start` on a FRESH copy of the demo DB (the imports write leads):
//   DATABASE_URL=file:<scratch.db> npx next start -p 3022
//   NODE_PATH=$PWD/node_modules node design-source/verify/ux-build-2026-09-30/P2/verify-p2.cjs [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const HERE = __dirname
const dir = process.argv[2] || HERE
const BASE = process.argv[3] || 'http://localhost:3022'
const { execFileSync } = require('child_process')
/* (the sales demo 2026-12-01, a deliberate change) the demo's leads and members were rebuilt: Cheryl Lim has a budget and another number now, and members carry surnames. This probe keeps the rules and reads the
   facts from its own database (the test.db beside the shots folder): her number and the member's full name, and gives her the state a budget of 0 is tested on */
const TESTDB = path.resolve(dir, '..', 'test.db')
const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', TESTDB, q], { encoding: 'utf8' }).trim()
const CHERYL_ID = '9b9eb718-4be6-4cf2-9ab6-017bba61f57a'
sql(`update leads set budget_minor = 0 where id = '${CHERYL_ID}'`)
const CH_PHONE = sql(`select phone from leads where id = '${CHERYL_ID}'`)                      // 92407315
const CH_SPACED = `${CH_PHONE.slice(0, 4)} ${CH_PHONE.slice(4)}`                               // 9240 7315
const SARAH = sql(`select name from members where id = 'sarah'`)
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const num = (s) => Number(String(s).replace(/[^\d]/g, ''))

;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } })
  await ctx.addInitScript(() => { try { localStorage.setItem('om.leads.view', 'table') } catch {} })
  const p = await ctx.newPage()
  const go = async (url) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(700) }
  const shot = (n) => p.screenshot({ path: path.join(dir, `${n}.png`) })
  const snack = async (re, t = 6000) => { try { await p.getByText(re).first().waitFor({ timeout: t }); return true } catch { return false } }
  /* (r19 2026-12-03, a deliberate change — REG-8142: one "needs you" strip) the strip's pills (house ScopePills, no menu) sit above the scope row: the scope pill is the one with a menu */
  const pill = () => p.locator('button[class*="scope-pill"][aria-haspopup="menu"]').first()
  const pillText = async () => (await pill().locator('span[class*="label"]').first().innerText()).trim()
  const menu = () => p.locator('[role="menu"]').last()
  const rowsShown = () => p.locator('[role="table"][aria-label="Leads"] [role="row"][data-kb-row]')
  const metaOf = async (label) => num(await menu().getByRole('menuitemradio').filter({ hasText: label }).first().locator('[class*="itemMeta"]').innerText())

  /* ───────────── L3 · morning triage in the scope pill ───────────── */
  console.log('L3 · the To do group in the scope pill')   // (parity P-20, Q-07 — a deliberate change of this rule) the group was "Needs attention"
  await go('/leads')
  const openCount = num(await pillText())   // (the calm Leads follow-ups 2026-11-21, a deliberate change) the listing opens on "Open leads · n" — (the standard page 2026-11-25, a deliberate change) again: the demo is OpenMaison's standard (round 9's All is Urban Home Design's option)
  await pill().click(); await p.waitForTimeout(300)
  const allCount = await metaOf(/^All leads/)   // (the standard page 2026-11-25, a deliberate change) All leads is the menu's second row again
  const items = await menu().getByRole('menuitemradio').allInnerTexts()
  ok(items.some((t) => /^Mine/.test(t)), 'the menu has Mine')
  ok(await menu().getByText('Needs your attention', { exact: true }).count() === 1 && await menu().getByText('Needs attention', { exact: false }).count() === 0, 'the menu has a Needs your attention group')   // (the calm UI build 2026-10-27, a deliberate change)   // (parity P-20, Q-07 — a deliberate change of this rule) "To do" on both listings
  for (const l of ['Overdue follow-ups' /* (Overdue again 2026-11-25, a deliberate change) */, 'Unassigned', 'Not opened yet']) ok(items.some((t) => t.startsWith(l)), `the group lists ${l} with its count`)
  const counts = { overdue: await metaOf('Overdue follow-ups'), unassigned: await metaOf('Unassigned'), unseen: await metaOf('Not opened yet'), mine: await metaOf('Mine') }   // (Overdue again 2026-11-25, a deliberate change)
  console.log('    counts', counts, 'all', allCount)
  await shot('l3-pill-menu')
  await menu().getByRole('menuitemradio').filter({ hasText: 'Overdue follow-ups' }).click(); await p.waitForTimeout(500)   // (Overdue again 2026-11-25, a deliberate change)
  ok((await pillText()) === `Overdue follow-ups · ${counts.overdue}`, `the pill names the scope: "Overdue follow-ups · ${counts.overdue}" (the consistency round 2026-11-25, a deliberate change)`)   // (the calm UI build 2026-10-27, a deliberate change)   // (Overdue again 2026-11-25, a deliberate change)
  ok(await pill().locator('.visually-hidden').count() === 1, 'the pill wears the applied dot')
  ok(await rowsShown().count() === counts.overdue, 'the list shows exactly the counted leads')
  const stages = await p.locator('[role="table"][aria-label="Leads"] [data-kb="move-stage"]').allInnerTexts()
  ok(stages.every((s) => !/On Hold|Lost/.test(s)), 'no On Hold or Lost lead among the overdue')
  /* (the calm Leads listing 2026-11-21, a deliberate change) REG-5665: the red Overdue tag became the To-dos list's "· late" in red words */
  const overdueTags = await p.locator('[role="table"][aria-label="Leads"] [role="row"][data-kb-row]').filter({ has: p.getByTestId('lead-task-late') }).count()
  ok(overdueTags === counts.overdue, 'every listed lead carries the red "· overdue"')   // (Overdue again 2026-11-25, a deliberate change)
  await shot('l3-overdue-scope')
  for (const [label, key] of [['Unassigned', 'unassigned'], ['Not opened yet', 'unseen'], ['Mine', 'mine']]) {
    await pill().click(); await p.waitForTimeout(250)
    await menu().getByRole('menuitemradio').filter({ hasText: new RegExp(`^${label}`) }).first().click(); await p.waitForTimeout(400)
    ok((await pillText()) === `${label} · ${counts[key]}` && (counts[key] === 0 || await rowsShown().count() === counts[key]), `${label}: the pill reads "${label} · ${counts[key]}" and the list agrees`)   // (the calm UI build 2026-10-27, a deliberate change)
  }
  await pill().click(); await p.waitForTimeout(250)
  await menu().getByRole('menuitemradio').filter({ hasText: /^All leads/ }).click(); await p.waitForTimeout(400)
  /* (the calm Leads follow-ups 2026-11-21, a deliberate change) All leads is off the default (Open leads), so it wears the dot; Open leads puts the pill back
     — (the standard page 2026-11-25, a deliberate change) the demo's default again (round 9's All leads is Urban Home Design's option) */
  ok((await pillText()) === `All leads · ${allCount}` && await pill().locator('.visually-hidden').count() === 1, 'All leads: every lead, the pill wears the dot (off Open leads)')
  await pill().click(); await p.waitForTimeout(250)
  await menu().getByRole('menuitemradio').filter({ hasText: /^Open leads/ }).click(); await p.waitForTimeout(400)
  ok((await pillText()) === `Open leads · ${openCount}` && await pill().locator('.visually-hidden').count() === 0, 'Open leads puts the pill back, no dot')   // (the standard page 2026-11-25, a deliberate change)
  /* the Filters modal's quick filter is the same rule (REG-608's pane, now on isOverdueLead)
     (r19 2026-12-03, a deliberate change — REG-8142: one "needs you" strip) the quick filters are the strip's pills and the scope pill's rows:
     Filters keeps its Quick pane only while a quick filter is on — at rest it has none; the strip's Overdue follow-ups is the pill's rule */
  await p.locator('[data-kb="filters"]').click(); await p.waitForTimeout(400)
  ok(await p.locator('[role="dialog"][aria-label="Filters"] [role="tab"]').filter({ hasText: 'Quick filters' }).count() === 0, 'Filters at rest has no Quick filters pane — the strip and the pill hold them (r19 2026-12-03, a deliberate change)')
  await p.locator('[role="dialog"][aria-label="Filters"]').getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(300)
  await p.getByTestId('needs-overdue').click(); await p.waitForTimeout(500)
  ok(await rowsShown().count() === counts.overdue, `the strip's Overdue follow-ups lists the same ${counts.overdue} leads as the pill (r19 2026-12-03, a deliberate change)`)   // (Overdue again 2026-11-25, a deliberate change)
  await p.getByTestId('needs-overdue').click(); await p.waitForTimeout(400)

  /* In stage — the column (off by default) and its sort */
  ok(await p.locator('[role="columnheader"][data-col="inStage"]').count() === 0, 'In stage is off by default')
  await p.evaluate(() => {
    const cols = ['name', 'stage', 'inStage', 'tasks', 'assignees', 'source', 'budget', 'propertyType', 'created', 'address', 'lastContact', 'district', 'nextFollowUp']
    localStorage.setItem('om.columns.leads', JSON.stringify(cols.map((k) => ({ key: k, visible: !['address', 'lastContact', 'district', 'nextFollowUp'].includes(k), pinned: k === 'name' }))))
  })
  await go('/leads')
  ok(await p.locator('[role="columnheader"][data-col="inStage"]').count() === 1, 'switched on in Column settings, In stage shows')
  const inStage = await p.locator('[role="table"][aria-label="Leads"] [role="row"][data-kb-row] [data-days]').allInnerTexts()
  /* (parity P-28, a deliberate change of this rule) the house duration words — "5 days in Met", never "5d" */
  ok(inStage.length > 0 && inStage.every((t) => /^\d+ days? in (New|Contacted|Met|Quote Sent|Won|On hold|Lost)\s*since \d+ \w{3}( ’\d\d)?$/.test(t.replace(/\n/g, ''))), 'each cell reads "5 days in Met" over "since 25 Sep" (this year’s year left out — (the consistency round 2026-11-25, a deliberate change) R1)')   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: "On hold"
  await p.locator('[role="columnheader"][data-col="inStage"] button').click(); await p.waitForTimeout(300)
  const days = (await p.locator('[role="table"][aria-label="Leads"] [role="row"][data-kb-row] [data-days]').evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-days')))))
  ok(days.every((d, i) => i === 0 || d >= days[i - 1]), 'the In stage column sorts, fewest days first')
  await p.locator('[role="columnheader"][data-col="inStage"]').scrollIntoViewIfNeeded()
  await shot('l3-in-stage-column')
  await p.evaluate(() => localStorage.removeItem('om.columns.leads'))

  /* Kanban: the labelled date and the days-in-stage figure */
  await go('/leads?view=kanban')
  const firstCard = p.locator('[data-kb-list="lead"] [data-kb-row]').first()
  ok(/^Updated (just now|\d+[mhd] ago|\d+ (mo|yr)s? ago|.+ago)$/.test((await firstCard.locator('[class*="cardAgo"]').innerText()).trim()), 'kanban: the card\'s date says what it is — "Updated … ago"')
  const ages = await p.locator('[data-kb-list="lead"] [data-testid="card-stage-age"]').allInnerTexts()
  /* (parity P-28, a deliberate change of this rule) "5 days in Met" */
  ok(ages.length > 0 && ages.every((t) => /^\d+ days? in (New|Contacted|Met|Quote Sent|Won|On hold|Lost)$/.test(t)), 'kanban: every card carries "5 days in Met"')   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: "On hold"
  await shot('l3-kanban-cards')

  /* ───────────── L8 · an unknown budget ───────────── */
  console.log('L8 · a budget of 0 reads "--"')
  /* (round 12's landing 2026-11-26, a deliberate change of this probe) the search also reads her Created date ("10 Oct ’26" on some restore days) and
     Created rests in Column settings since the simplify pass — so the row shows it here, and a "0" it prints counts as what found her */
  await p.evaluate(() => localStorage.setItem('om.columns.leads', JSON.stringify(['name', 'stage', 'tasks', 'assignees', 'lastContact', 'budget', 'created'].map((k) => ({ key: k, visible: true, pinned: k === 'name' })))))
  await go('/leads')
  const cheryl = p.locator('[role="row"][data-kb-row]').filter({ hasText: 'Cheryl Lim' })
  ok(await cheryl.count() === 1, 'Cheryl Lim (no budget) is listed')
  const budgetCol = await p.locator('[role="columnheader"]').allInnerTexts()
  const bIdx = budgetCol.findIndex((t) => /Budget/i.test(t))
  const chCells = await cheryl.locator('[role="cell"]').allInnerTexts()
  ok(bIdx >= 0 && chCells[bIdx]?.trim() === '—', `her budget cell reads "—" (got "${chCells[bIdx]?.trim()}")`)   // (the calm UI build 2026-10-27, a deliberate change) — T-08's one stand-in for nothing
  await p.fill('input[aria-label="Search leads"]', '0'); await p.waitForTimeout(300)
  /* (2026-10-27) the search also reads the row's date ("10 Sep ’26" on some demo days): she may be found through what her row prints,
     never through the budget of 0 her "--" stands for — so a hit needs a "0" outside the budget cell */
  const hitCells = (await cheryl.count()) ? (await cheryl.locator('[role="cell"]').allInnerTexts()).filter((_, i) => i !== bIdx).join(' ') : ''
  ok(await cheryl.count() === 0 || /0/.test(hitCells), 'a "0" search no longer finds her through a budget of 0')
  await p.fill('input[aria-label="Search leads"]', '')
  await p.evaluate(() => localStorage.removeItem('om.columns.leads'))

  /* ───────────── L11 · caller-ID search ───────────── */
  console.log('L11 · +65 numbers, the add-with-number card')
  await p.fill('input[aria-label="Search leads"]', `+65 ${CH_SPACED}`); await p.waitForTimeout(400)
  ok(await rowsShown().count() === 1 && (await rowsShown().first().innerText()).includes('Cheryl Lim'), `"+65 ${CH_SPACED}" finds Cheryl Lim`)
  ok(await rowsShown().first().locator('mark').count() >= 1, 'the matched number is marked')
  await p.fill('input[aria-label="Search leads"]', `65 ${CH_SPACED}`); await p.waitForTimeout(300)
  ok(await rowsShown().count() === 1, `"65 ${CH_SPACED}" finds her too`)
  await p.fill('input[aria-label="Search leads"]', '+65 9123 4000'); await p.waitForTimeout(400)
  const empty = p.locator('[data-testid="search-empty"]')
  ok(await empty.isVisible(), 'an unknown number shows the no-results card')
  ok((await empty.innerText()).includes('No lead has this number yet.'), 'it says no lead has the number (not "check your spelling")')
  const add = p.locator('[data-testid="search-add-phone"]')
  ok((await add.innerText()).trim().endsWith('Add lead with 9123 4000'), 'it offers "Add lead with 9123 4000"')
  await shot('l11-search-empty-add')
  await add.click(); await p.waitForTimeout(700)
  const phoneBox = p.locator('[role="dialog"] [data-field="phone"] input')
  ok(await phoneBox.count() === 1 && num(await phoneBox.inputValue()) === 91234000, 'the lead form opens with the number filled')
  await shot('l11-form-prefilled')
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)
  await p.fill('input[aria-label="Search leads"]', 'Priya'); await p.waitForTimeout(300)
  ok(await p.locator('[data-testid="search-add-phone"]').count() === 0, 'a name search offers no add-by-number')
  await p.fill('input[aria-label="Search leads"]', '')

  /* ───────────── L4 + L5 · the expo sheet ───────────── */
  console.log('L4 · the import reads what it can, marks what changes, says so · L5 · next steps')
  await go('/leads')
  const openImport = async (file) => {
    await p.getByRole('button', { name: 'New lead' }).click(); await p.waitForTimeout(200)
    await p.getByRole('menuitem', { name: 'Import a file' }).click(); await p.waitForTimeout(400)
    await p.locator('[role="dialog"][aria-label="Import leads"] input[type="file"]').setInputFiles(path.join(HERE, file))
    await p.getByText('Success!').waitFor({ timeout: 5000 })
    await p.locator('[role="dialog"][aria-label="Import leads"]').getByRole('button', { name: 'Next' }).click(); await p.waitForTimeout(500)
  }
  const wiz = () => p.locator('[role="dialog"][aria-label="Import leads"]')
  const route = async () => {
    await wiz().getByRole('button', { name: 'Import' }).click(); await p.waitForTimeout(400)
    await p.locator('[role="dialog"]').filter({ hasText: 'Lead routing' }).getByText('Add to my lead listing').click()
    await p.locator('[role="dialog"]').filter({ hasText: 'Lead routing' }).getByRole('button', { name: 'Import' }).click()
    await wiz().locator('[data-testid="import-done-title"]').waitFor({ timeout: 10000 })
  }
  await openImport('expo-sheet.csv')
  const bs = wiz().locator('[data-testid="import-batch-source"]')
  ok(await bs.isVisible(), 'step 2 offers one lead source for the whole file')
  ok((await bs.innerText()).includes('Without one, these leads import as Others'), 'with no source column it says what happens without one')
  await shot('l4-step2-batch-source')
  await bs.locator('[role="combobox"], button').first().click(); await p.waitForTimeout(300)
  await p.getByRole('option', { name: 'Hangout' }).click(); await p.waitForTimeout(200)
  ok((await bs.innerText()).includes('Hangout'), 'Hangout picked for every lead')
  await wiz().getByRole('button', { name: 'Next' }).click(); await p.waitForTimeout(500)
  const note = wiz().locator('[data-testid="import-adjust-note"]')
  ok((await note.innerText()).trim().endsWith('6 values won’t import as typed — each is marked with what it becomes.'), `step 3 counts the cells that change (${(await note.innerText()).trim()})`)
  const marks = await wiz().locator('[data-adjusted]').allInnerTexts()
  const has = (typed, landed) => marks.some((m) => m.includes(typed) && m.includes(landed))
  ok(has('S$80k', 'Imports as 80,000'), '"S$80k" is marked: imports as 80,000')
  ok(has('75k', 'Imports as 75,000'), '"75k" is marked: imports as 75,000')
  ok(has('4rm HDB', 'Imports as HDB 4-Room'), '"4rm HDB" → HDB 4-Room')
  ok(has('Condo 3br', 'Imports as Condo 3-bedder'), '"Condo 3br" → Condo 3-bedder')
  ok(has('Resale HDB 3rm', 'Imports as HDB 3-Room'), '"Resale HDB 3rm" → HDB 3-Room')
  ok(has('Landed', 'Imports as Others'), '"Landed" (which landed?) is marked: imports as Others')
  ok(!marks.some((m) => m.includes('BTO 5-room') || m.includes('120,000')), 'values that land as typed are not marked')
  const red = await wiz().locator('[data-adjusted] [class*="adjusted"]').first().evaluate((e) => getComputedStyle(e).color)
  ok(/rgb\((1[5-9]\d|2\d\d), \d{1,2}, \d{1,2}\)/.test(red), `the marks are in the house error red (${red})`)
  const srcCells = await wiz().locator('[role="row"]').filter({ hasText: 'Alicia Goh' }).innerText()
  ok(srcCells.includes('Hangout'), 'the whole-file source shows in Review')
  await shot('l4-step3-marked')
  await route()
  const title = (await wiz().locator('[data-testid="import-done-title"]').innerText()).trim()
  ok(title === '6 of 6 records imported — 2 budgets and 4 property types were adjusted', `the end never claims clean success: "${title}"`)
  const changes = await wiz().locator('[data-testid="import-changes"] li').allInnerTexts()
  ok(changes.length === 6 && changes.some((c) => c.includes('Alicia Goh') && c.includes('“S$80k” → 80,000')), 'it lists what changed, lead by lead')
  ok((await wiz().getByRole('button', { name: 'Assign these 5' }).count()) === 1, 'L5: "Assign these 5" is offered')
  ok((await wiz().getByRole('button', { name: 'Review 1 duplicate' }).count()) === 1, 'L5: "Review 1 duplicate" is offered')
  await shot('l4-l5-step4-done')
  await wiz().getByRole('button', { name: 'Assign these 5' }).click(); await p.waitForTimeout(700)
  const pop = p.locator('[role="dialog"][aria-label="Assign members"]')
  ok(await pop.isVisible(), 'L5: the bulk Assign opens on the five')
  ok(await p.locator('[role="toolbar"][aria-label="5 selected"]').isVisible(), 'L5: the five are selected (the bulk bar holds them)')
  await shot('l5-assign-popover')
  await pop.getByRole('button', { name: /Sarah/ }).first().click()
  await pop.getByRole('button', { name: 'Assign', exact: true }).click()
  ok(await snack(new RegExp(`^5 leads assigned to ${SARAH}$`)), `L5: the snackbar names it — "5 leads assigned to ${SARAH}"`)
  await p.waitForTimeout(800)
  const alicia = p.locator('[role="row"][data-kb-row]').filter({ hasText: 'Alicia Goh' })
  /* (the simplify pass 2026-11-02, a deliberate change) Source and Property type are off the desk's default columns now (REG-4580): switched on
     in Column settings to read them on her row, then Reset to default */
  const showCols = async (labels) => {
    await p.getByRole('button', { name: 'Column settings' }).first().click(); await p.waitForTimeout(500)
    const cs = p.getByRole('dialog', { name: 'Column settings' })
    if (labels) { for (const l of labels) await p.locator('label').filter({ has: p.locator(`[aria-label="Show ${l} column"]`) }).first().click() }
    else await cs.getByRole('button', { name: 'Reset to default' }).click()
    await p.waitForTimeout(400); await cs.getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(500)
  }
  await showCols(['Source', 'Property type'])
  const aliciaTxt = await alicia.innerText()
  await showCols(null)
  ok(aliciaTxt.includes('80,000') && aliciaTxt.includes('HDB 4-Room') && aliciaTxt.includes('Hangout'), 'Alicia Goh landed as 80,000 · HDB 4-Room · Hangout')
  ok(await alicia.locator('[aria-label*="Assign members"]').count() === 1, 'and she now has a member')
  await shot('l5-after-assign')

  /* second file: a header row in another vocabulary, a duplicate → "Review 1 duplicate" opens the queue */
  await openImport('walk-ins.csv')
  await wiz().getByRole('button', { name: 'Next' }).click(); await p.waitForTimeout(500)
  const marks2 = await wiz().locator('[data-adjusted]').allInnerTexts()
  ok(marks2.some((m) => m.includes('1.2m') && m.includes('1,200,000')) && marks2.some((m) => m.includes('IG') && m.includes('Instagram')) && marks2.some((m) => m.includes('Semi-D') && m.includes('Landed — Semi-D')), 'k / m amounts and source / type synonyms read (1.2m · IG · Semi-D)')
  await route()
  ok((await wiz().getByRole('button', { name: 'Assign this lead' }).count()) === 1 && (await wiz().getByRole('button', { name: 'Review 1 duplicate' }).count()) === 1, 'one new + one duplicate: "Assign this lead" · "Review 1 duplicate"')
  await wiz().getByRole('button', { name: 'Review 1 duplicate' }).click(); await p.waitForTimeout(800)
  ok(await p.locator('[role="dialog"][aria-label="Review imported leads"]').isVisible(), 'L5: "Review 1 duplicate" opens Review imported leads')
  await shot('l5-review-opened')
  await p.keyboard.press('Escape'); await p.waitForTimeout(500)

  /* third file: Done → the snackbar carries Assign */
  await openImport('one-lead.csv')
  await wiz().getByRole('button', { name: 'Next' }).click(); await p.waitForTimeout(400)
  await route()
  ok(title !== (await wiz().locator('[data-testid="import-done-title"]').innerText()).trim() && (await wiz().locator('[data-testid="import-done-title"]').innerText()).trim() === '1 of 1 records imported successfully', 'a clean file still reads "imported successfully"')
  await wiz().getByRole('button', { name: 'Done' }).click()
  ok(await snack(/^1 lead added to your listing$/), 'Done: "1 lead added to your listing"')
  const act = p.locator('button', { hasText: /^Assign$/ }).last()
  ok(await act.isVisible(), 'the snackbar carries Assign')
  await p.waitForTimeout(500)
  await shot('l5-snackbar-assign')
  await act.click(); await p.waitForTimeout(600)
  ok(await p.locator('[role="dialog"][aria-label="Assign members"]').isVisible(), 'the snackbar\'s Assign opens the Assign popover on the new lead')
  await p.keyboard.press('Escape'); await p.waitForTimeout(300)

  /* the history keeps the fact */
  await go('/leads/imports')
  const hist = await p.locator('[role="table"][aria-label="Import history"] [role="row"]').filter({ hasText: 'expo-sheet.csv' }).innerText()
  ok(hist.includes('2 budgets and 4 property types adjusted'), 'Lead Import History notes "2 budgets and 4 property types adjusted"')
  await shot('l4-history')

  /* ───────────── phone: cards (L3 · L8 · L11) ───────────── */
  console.log('Phone · 390 cards')
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const mp = await m.newPage()
  await mp.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await mp.waitForTimeout(800)
  const card = mp.locator('article').filter({ hasText: 'Cheryl Lim' })
  await card.scrollIntoViewIfNeeded()
  const info = await card.locator('p').innerText()
  /* (r19 2026-12-03, a deliberate change — REG-8141: a phone card with no budget prints no "· — ·") the info line skips the empty budget */
  ok(new RegExp(`${CH_SPACED}\\s*·\\s*\\S`).test(info) && !/·\s*—\s*·/.test(info), `the card skips the empty budget — no "· — ·" (${info.replace(/\n/g, ' ')}) (r19 2026-12-03, a deliberate change)`)
  ok(/·\s*Others$/.test(info.trim()) && !/days? in /.test(info), 'the card\'s info line is the canvas\'s three items — phone · budget · source; the days in the stage left the card (A-04)')   // (parity P-28, a deliberate change of this rule) · (leads on the move, a deliberate change of this rule)
  const tel = card.locator('a[href^="tel:"]')
  ok(await tel.count() === 1 && (await tel.getAttribute('href')) === `tel:+65${CH_PHONE}`, `the number is tap-to-call (tel:+65${CH_PHONE})`)
  const box = await tel.boundingBox()
  ok(!!box && box.height >= 44, `its tap box stands 44 (${box && Math.round(box.height)})`)
  await mp.screenshot({ path: path.join(dir, 'phone-cards-390.png') })
  await mp.locator('button[class*="scope-pill"][aria-haspopup="menu"]').first().click() /* (r19 2026-12-03, a deliberate change — REG-8142) the scope pill, not the strip's */; await mp.waitForTimeout(500)
  ok(await mp.getByText('Needs your attention', { exact: true }).count() >= 1 && await mp.getByText('Show', { exact: true }).count() >= 1, 'the phone sheet "Show" carries the Needs your attention group (r19 2026-12-03, a deliberate change — REG-8156: the scope pill\'s sheet title is "Show")')   // (the calm UI build 2026-10-27, a deliberate change)   // (parity P-20, Q-07 — a deliberate change of this rule) was "Needs attention" under "Lead Status"
  await mp.screenshot({ path: path.join(dir, 'phone-pill-sheet-390.png') })
  await mp.keyboard.press('Escape'); await mp.waitForTimeout(400)
  /* the import as a phone sheet: the marks, then the three ways on at the foot, wrapped inside the screen */
  await mp.getByRole('button', { name: 'New lead' }).click(); await mp.waitForTimeout(500)
  await mp.getByRole('menuitem', { name: 'Import a file' }).click(); await mp.waitForTimeout(500)
  await mp.locator('[role="dialog"][aria-label="Import leads"] input[type="file"]').setInputFiles(path.join(HERE, 'phone-sheet.csv'))
  await mp.getByText('Success!').waitFor({ timeout: 5000 })
  const mw = () => mp.locator('[role="dialog"][aria-label="Import leads"]')
  await mw().getByRole('button', { name: 'Next' }).click(); await mp.waitForTimeout(500)
  await mw().getByRole('button', { name: 'Next' }).click(); await mp.waitForTimeout(600)
  ok((await mw().locator('[data-adjusted]').allInnerTexts()).some((t) => t.includes('5rm HDB') && t.includes('HDB 5-Room')), 'phone: Review marks "5rm HDB" → HDB 5-Room')
  await mp.screenshot({ path: path.join(dir, 'phone-import-step3-390.png') })
  await mw().getByRole('button', { name: 'Import' }).click(); await mp.waitForTimeout(500)
  await mp.locator('[role="dialog"]').filter({ hasText: 'Lead routing' }).getByText('Add to my lead listing').click()
  await mp.locator('[role="dialog"]').filter({ hasText: 'Lead routing' }).getByRole('button', { name: 'Import' }).click()
  await mw().locator('[data-testid="import-done-title"]').waitFor({ timeout: 10000 }); await mp.waitForTimeout(500)
  const within = await mw().getByRole('button', { name: /^(Done|Review 1 duplicate|Assign these 2)$/ }).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth }))
  ok(within.length === 3 && within.every(Boolean), `phone: Done · Review 1 duplicate · Assign these 2 all sit inside the screen (${within.length})`)
  await mp.screenshot({ path: path.join(dir, 'phone-import-step4-390.png') })
  await mw().getByRole('button', { name: 'Assign these 2' }).click(); await mp.waitForTimeout(800)
  ok(await mp.getByText('Assign members').first().isVisible(), 'phone: Assign opens as the Assign members sheet')   // (the calm UI build 2026-10-27, a deliberate change)
  await mp.screenshot({ path: path.join(dir, 'phone-assign-sheet-390.png') })
  await m.close()

  /* ───────────── ghosts: the streamed loader draws what the page now draws ───────────── */
  console.log('Ghosts · the loader (no script: the streamed fallback stays)')
  const g = await b.newContext({ viewport: { width: 1440, height: 1024 }, javaScriptEnabled: false })
  const gp = await g.newPage()
  await gp.goto(BASE + '/leads?view=kanban', { waitUntil: 'load' })
  const ghostHead = gp.locator('[aria-label="Loading leads"] [class*="cardHead"]').first()
  const headBones = ghostHead.locator('> *')
  const bw = await headBones.nth(1).evaluate((e) => e.getBoundingClientRect().width).catch(() => 0)
  ok(bw >= 90, `kanban ghost: the card head's date bone is "Updated 2d ago" wide (${Math.round(bw)})`)
  await gp.screenshot({ path: path.join(dir, 'ghost-kanban.png') })
  await g.close()
  const gm = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, javaScriptEnabled: false })
  const gmp = await gm.newPage()
  await gmp.goto(BASE + '/leads', { waitUntil: 'load' })
  const infoBone = await gmp.locator('[aria-label="Loading leads"] [class*="cardInfo"] > *').first().evaluate((e) => e.getBoundingClientRect().width).catch(() => 0)
  ok(infoBone >= 200, `phone ghost: the info line's bone runs the three items' width (${Math.round(infoBone)})`)   // (leads on the move, a deliberate change of this rule — the days in the stage left the card's line)
  await gmp.screenshot({ path: path.join(dir, 'ghost-phone-cards.png') })
  await gm.close()

  await b.close()
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
