// Lead ↔ Project parity — package K-E (2026-10-08): Activity names who moved a stage and who added a member, says "lead" before the Won stamp
// and "project" after (P-12 · P-13), one sentence shape with the reason in quotes and the date (P-14), its chips on the house ChipRail (P-15);
// the project's delete dialog with the lead's subtitle, Deleted Projects in the Deleted Leads look and the Deleted Leads' "Deleted" head (P-36 ·
// Q-11); a project's hold rings "A lead's or project's stage changes" and its Undo takes the notice back (P-37); Settings › Projects' head and
// Who may do what grouped by area in one grammar (P-38 · Q-23). Each check asserts a rule, not a count from another round.
// Usage: NODE_PATH=$PWD/node_modules node verify-ke.cjs <scratch.db> [shotDir]   (BASE in the environment, default :3011). Never local.db —
// everything it writes is taken back in `finally`. Needs the K-E migration (stage_logs.moved_by · lead_assignees.assigned_by).
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const openRoles = async (p) => { await p.getByTestId('roles-open-all').click().catch(() => {}); await p.waitForTimeout(300) }   // (the restore 2026-10-31, a deliberate change) R-290: Who may do what is on Roles & access again, every role side by side — nothing to open (was the calm build's drawer, 5-04)   · (the pending calls build 2026-11-03, a deliberate change) c02-pages: the roles table's areas fold — Open all opens them
const [DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || 'http://localhost:3011'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()   // (pending modules S10, a probe fix) the JSON's double quotes escaped for the shell — it replaced " with " and broke before any page
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const P = (n) => sql(`select id from projects where number='${n}'`)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const day = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? '' : ` ’${String(d.getFullYear()).slice(2)}`}`   // lib/format displayDate — (the calm lead Overview 2026-11-21, a deliberate change) an Activity sentence's day without this year's year (displayDateNear)

;(async () => {
  const b = await chromium.launch()
  const T0 = Math.floor(Date.now() / 1000) - 60
  const gerald = sql(`select id from leads where name='Gerald Tan' and deleted_at is null`)
  const ryan = P('P-2026-001'), tan = P('P-2026-005')
  const ryanLead = sql(`select lead_id from projects where id='${ryan}'`)
  const notOn = (lead) => sql(`select id from members where is_active=1 and is_you=0 and id not in (select member_id from lead_assignees where lead_id='${lead}') order by id limit 1`)
  const nameOf = (id) => sql(`select name from members where id='${id}'`)
  const addG = notOn(gerald), addR = notOn(ryanLead)
  const follow = new Date(Date.now() + 30 * 86400000); follow.setUTCHours(4, 0, 0, 0)
  /* a throwaway direct project on Germaine's team, for the hold's notice */
  const t = { lead: 'probe-ke-lead', pid: 'probe-ke-p', name: 'Study nook — Probe Ke', number: 'P-2026-961' }
  const clean = () => {
    sql(`delete from stage_logs where id in ('probe-ke-log0','probe-ke-log1')`)
    sql(`delete from lead_assignees where id in ('probe-ke-as1','probe-ke-as2')`)
    sql(`delete from notifications where lead_id='${t.lead}'`); sql(`delete from lead_events where lead_id='${t.lead}'`)
    sql(`delete from projects where id='${t.pid}'`); sql(`delete from lead_assignees where lead_id='${t.lead}'`); sql(`delete from leads where id='${t.lead}'`)
    sql(`update members set is_you = (id = 'dane')`)
  }
  clean()
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 1024 } })
    const go = async (url) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(900) }
    const snack = () => p.locator('[role="status"][aria-live="polite"]').last()
    const feed = async () => p.locator('[data-testid="activity-feed"]').innerText()

    console.log('P-13 · P-14 · the lead’s Activity names who did it')
    sql(`insert into stage_logs (id, lead_id, from_stage, to_stage, payload, created_at, moved_by) values ('probe-ke-log0', '${gerald}', 'Contacted', 'Met', '{"quick":true}', ${T0 + 1}, NULL)`)
    sql(`insert into stage_logs (id, lead_id, from_stage, to_stage, payload, created_at, moved_by) values ('probe-ke-log1', '${gerald}', 'Met', 'On Hold', '{"reason":"Others: Budget review","duration":"1 month","followUpAt":"${follow.toISOString()}"}', ${T0 + 2}, 'sarah')`)
    if (addG) sql(`insert into lead_assignees (id, lead_id, member_id, assigned_at, assigned_by) values ('probe-ke-as1', '${gerald}', '${addG}', ${T0 + 3}, 'dane')`)
    await go(`/leads/${gerald}/activity`)
    const g = await feed()
    ok(g.includes(`${sql(`select name from members where id = 'sarah'`)} put the lead on hold — “Budget review”; follow up ${day(follow)}.`), 'a hold: who · what · the reason in quotes (the stored “Others: ” dropped) · the follow-up day (P-14)')   // (the sales demo 2026-12-01, a deliberate change) members carry first and last names: the member is named as their record says
    ok(g.includes('The lead moved from Contacted to Met.'), 'a move with no stamp names nobody — “The lead moved from … to …” (P-13)')
    ok(!addG || g.includes(`You added ${nameOf(addG)} to the lead.`), 'a member added names who added them, and the lead before Won (P-12 · P-13)')
    ok(!/You assigned .* to this (lead|project)/.test(g), 'no “You assigned … to this lead” whoever did it')
    const unnamed = Number(sql(`select count(*) from lead_assignees where lead_id='${gerald}' and assigned_by is null`))
    ok(unnamed === 0 || / (was|were) added to the lead\./.test(g), 'a member added before the stamp reads “{name} was added to the lead”')   // (pending modules S10, a probe fix) the one unstamped is the viewer here: “You were added to the lead.” — activity.ts's own words
    await p.screenshot({ path: path.join(dir, 'ke-lead-activity-1440.png') })

    console.log('P-12 · the project’s Activity says “project” after the Won stamp')
    if (addR) sql(`insert into lead_assignees (id, lead_id, member_id, assigned_at, assigned_by) values ('probe-ke-as2', '${ryanLead}', '${addR}', ${T0 + 3}, 'dane')`)
    await go(`/projects/${ryan}/activity`)
    const r = await feed()
    ok(!addR || r.includes(`You added ${nameOf(addR)} to the project.`), 'a member added after Won joins “the project”')
    ok(!/to this lead|from this lead/.test(r), 'no “this lead” on the project’s page')
    /* (the close-out round 2026-10-31, a deliberate change) C-43 · 3-08: the kinds are one "Show: All ▾" pill (the house ScopePill) over a menu — never a wall of chips (was P-15's ChipRail) */
    const pill = await p.locator('[data-testid="activity-chips"] button[aria-haspopup="menu"]').evaluate((el) => el.innerText.split('\n')[0].trim()).catch(() => null)
    ok(pill === 'Show: All', `the kinds are one Show pill (${pill})`)   // (the close-out round 2026-10-31, a deliberate change)

    console.log('P-15 · one chip row on a phone — (the close-out round 2026-10-31, C-43) one Show pill, its kinds in a sheet')
    const ph = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
    const q = await ph.newPage()
    await q.goto(`${BASE}/projects/${ryan}/activity`, { waitUntil: 'networkidle' }); await q.waitForTimeout(1200)
    const pillBox = await q.locator('[data-testid="activity-chips"] button').evaluate((e) => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height), right: Math.round(r.right) } })
    await q.locator('[data-testid="activity-chips"] button').tap(); await q.waitForTimeout(500)
    const ys = await q.getByRole('menuitemradio').count()
    ok(ys > 5 && pillBox.h <= 44 && pillBox.right <= 390, `the project’s ${ys} kinds in the Show pill’s sheet, the pill one line at 390 (${pillBox.h} tall)`)   // (the close-out round 2026-10-31, a deliberate change)
    await q.keyboard.press('Escape'); await q.waitForTimeout(300)
    ok(await q.evaluate(() => document.scrollingElement.scrollWidth <= 390), 'no sideways page scroll at 390')
    await q.screenshot({ path: path.join(dir, 'ke-project-activity-390.png') })
    await ph.close()

    console.log('P-37 · a project’s hold is a stage change; its Undo takes the notice back')
    sql(`insert into leads (id, name, phone, source, property_type, stage, direct, created_at, updated_at, seen_at, budget_minor) values ('${t.lead}', 'Probe Ke', '93330961', 'Others', 'HDB 4-Room', 'Won', 1, ${T0 - 86400}, ${T0 - 86400}, ${T0 - 86400}, 900000)`)
    sql(`insert into lead_assignees (id, lead_id, member_id, assigned_at, assigned_by) values ('${t.lead}-as', '${t.lead}', 'germaine', ${T0 - 86400}, 'dane')`)
    sql(`insert into projects (id, lead_id, number, name, stage, project_type, agreed_value_minor, start_date, started_at, created_by, created_at, updated_at) values ('${t.pid}', '${t.lead}', '${t.number}', '${t.name}', 'in_progress', 'Partial renovation', 900000, ${T0 - 3600}, ${T0 - 3600}, 'dane', ${T0 - 86400}, ${T0 - 3600})`)
    sql(`insert into lead_events (id, lead_id, kind, actor_id, at, detail, project_id) values ('${t.pid}-ev', '${t.lead}', 'project_created', 'dane', ${T0 - 86400}, '{"name":"${t.name}","number":"${t.number}","direct":true}', '${t.pid}')`)
    await go(`/projects/${t.pid}`)
    const stagePill = p.locator('[data-testid="project-page"] [data-kb="move-stage"]')
    if (await stagePill.count()) { await stagePill.first().click(); await p.waitForTimeout(400); await p.getByRole('menuitem', { name: /On hold/i }).first().click() }
    else { await p.locator('[data-testid="project-page"] button[aria-label="More options"]').first().click(); await p.waitForTimeout(350); await p.getByRole('menuitem', { name: /Put on hold/ }).first().click() }
    await p.waitForTimeout(600)
    await p.locator('[role="dialog"]').last().getByLabel('Why is it on hold?').fill('The client is away until next month')
    await p.locator('[data-testid="hold-save"]').click(); await p.waitForTimeout(1500)
    const heard = sql(`select group_concat(member_id) from (select member_id from notifications where kind='stage_changed' and href='/projects/${t.pid}' order by member_id)`).split(',').filter(Boolean)
    ok(heard.includes('germaine') && heard.includes('huimin') && !heard.includes('dane'), `the project’s members, Owners and Admins hear it — never the one who moved it (${heard.join(' · ')})`)
    ok(sql(`select title from notifications where kind='stage_changed' and href='/projects/${t.pid}' limit 1`) === `${t.name}: In progress → On hold`, 'its title is the lead’s shape: “{project}: In progress → On hold”')
    const undo = snack().getByRole('button', { name: 'Undo' })
    if (await undo.count()) {
      await undo.click(); await p.waitForTimeout(1500)
      ok(sql(`select count(*) from notifications where kind='stage_changed' and href='/projects/${t.pid}'`) === '0', 'Undo takes the stage notice back, as an undone lead move does (REG-608)')
    } else ok(false, 'the hold’s snackbar offers Undo')

    console.log('P-36 · the project’s delete reads as the lead’s')
    await p.locator('[data-testid="project-page"] button[aria-label="More options"]').first().click(); await p.waitForTimeout(350)
    await p.getByRole('menuitem', { name: /^Delete/ }).first().click(); await p.waitForTimeout(1200)
    const dlg = p.locator('[role="dialog"]').last()
    ok((await dlg.getAttribute('aria-label')) === 'Delete this project?', 'the title: “Delete this project?”')
    const sub = await p.locator('[data-testid="delete-project-subtitle"]').innerText().catch(() => '')
    ok(sub.startsWith(t.name), `the lead’s subtitle under it — “${sub.replace(/\s+/g, ' ')}”`)
    await p.screenshot({ path: path.join(dir, 'ke-delete-project-1440.png') })
    await dlg.getByRole('button', { name: 'Cancel' }).click(); await p.waitForTimeout(400)

    console.log('P-36 · Q-11 · Deleted Projects in the Deleted Leads look')
    await go(`/projects/${tan}`)
    await snack().getByRole('button', { name: 'Open' }).click(); await p.waitForTimeout(1500)
    ok(/stay here until they are deleted forever|Restore brings back/.test(await p.locator('[data-testid="deleted-projects-banner"]').innerText()) /* (the calm UI build 2026-10-27, a deliberate change) B3 3-47: the banner is one line under the title */, 'the retention banner on top, with the project’s own rule')
    const restore = p.locator('[data-testid="deleted-project"]').first().locator('[data-testid="deleted-project-restore"]')
    ok(/link/.test((await restore.getAttribute('class')) ?? ''), 'Restore is the Deleted Leads sheet’s text link')
    /* (the restore 2026-10-31, a deliberate change) the note under the table is back (the calm build's 3-47 had taken it off) — the reference rule, in the sheet's today's title */
    ok(/^Note: Deleted projects are hidden/.test(await p.locator('[role="dialog"][aria-label="Deleted projects"]').getByText(/^Note:/).first().innerText().catch(() => '')), 'the note under the table')
    await p.screenshot({ path: path.join(dir, 'ke-deleted-projects-1440.png') })
    await p.keyboard.press('Escape'); await p.waitForTimeout(400)
    await go('/leads')
    await p.locator('button[aria-label="More options"]:visible').first().click(); await p.waitForTimeout(300)
    await p.getByRole('menuitem', { name: 'Deleted Leads' }).click(); await p.waitForTimeout(900)
    const heads = await p.locator('[role="dialog"][aria-label="Deleted leads"] [role="columnheader"]').allInnerTexts()   // (the calm UI build 2026-10-27, a deliberate change) sentence case
    ok(heads.some((h) => /^Deleted\b/i.test(h.trim())) && !heads.some((h) => /Archived/i.test(h)), 'Deleted Leads: the date’s head reads “Deleted”, never “Archived” (Q-11)')   /* a sort head's innerText carries its glyph's name */
    await p.keyboard.press('Escape'); await p.waitForTimeout(400)

    console.log('P-37 · Notifications’ words')
    await go('/settings?section=notifications')
    /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change — REG-7443 · 7455) the single-event rows and their Who column left the
       page: each event is a line of its area's Edit wording drawer, its name over "Who · …" — read from every area's drawer */
    const areas = await p.locator('[data-testid^="area-"][role="row"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid').slice(5)))
    const drawers = {}
    for (const a of areas) {
      await p.getByTestId(`wording-${a}`).click(); await p.getByTestId('notification-wording').waitFor().catch(() => {}); await p.waitForTimeout(350)
      drawers[a] = await p.getByTestId('notification-wording').innerText().catch(() => '')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
    }
    const leadsOpen = async (k) => { await p.getByTestId('wording-leads').click(); await p.waitForTimeout(350); const t = await p.getByTestId(`wording-event-${k}`).innerText().catch(() => ''); await p.keyboard.press('Escape'); await p.waitForTimeout(300); return t }
    const staged = await leadsOpen('stage_changed')
    ok(/A lead’s or project’s stage changes/.test(staged) && /lead’s or project’s members/.test(staged), '“A lead’s or project’s stage changes” — to the lead’s or project’s members (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)')
    ok(/A lead or project is assigned to you/.test(await leadsOpen('assigned')), '“A lead or project is assigned to you”')
    ok(areas.length >= 10 && Object.values(drawers).every((t) => t.length > 0) && !Object.values(drawers).some((t) => /project’s team(?! chat)/.test(t)), 'the Who column says “members”, never “team” (Q-05) — every area’s Who lines (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)')   // (pending modules S10, a deliberate change of this rule — P-G's “A teammate writes in a project’s team chat” is a conversation's name, not the Who column)

    console.log('P-38 · Q-23 · Settings › Projects and Who may do what')
    await go('/settings?section=projects')
    const kept = await p.locator('[data-testid="settings-projects"] [data-testid="module-links"]').innerText()
    ok(/Templates/.test(kept) && /Client portal/.test(kept) && /Members/.test(kept), 'Kept in Company: Templates · Client portal · Members')
    // (pending modules S14, a deliberate change of this rule) Who sees leads' one home is Settings › Roles & access (?section=studio)
    ok(/section=studio.*#lead-visibility/.test((await p.locator('[data-testid="projects-visibility-link"]').getAttribute('href')) ?? ''), 'a link to Roles & access › Who sees leads (Q-23)')
    await p.screenshot({ path: path.join(dir, 'ke-settings-projects-1440.png') })
    await go('/settings?section=studio')
    await openRoles(p)   // (the calm UI build 2026-10-27, a deliberate change) — its rowgroups are the drawer's list
    const groups = await p.locator('[data-testid="studio-roles"] [role="rowgroup"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))   // (the restore 2026-10-31, a deliberate change) R-290: the table is the card's on the page again
    ok(groups[0] === 'Studio' && groups[1] === 'Leads' && groups[2] === 'Projects', `grouped by area in Settings’ order (${groups.join(' · ')})`)
    const inGroup = async (g, k) => (await p.locator(`[data-testid="may-group-${g}"] [data-testid="may-${k}"]`).count()) === 1
    ok(await inGroup('leads', 'see') && await inGroup('projects', 'project-see'), '“See a lead” under Leads, “See a project” under Projects')
    ok(/^See a lead/.test(await p.getByTestId('may-see').innerText()) && /^Change a lead’s members/.test(await p.getByTestId('may-assign').innerText()), 'one grammar: “See a lead” · “Change a lead’s members”')
    const reach = async (k) => JSON.stringify(await p.getByTestId(`may-${k}`).locator('[data-reach]').evaluateAll((els) => els.map((e) => e.getAttribute('data-reach'))))
    /* (S44O — call C6, a deliberate change of this rule: Marketing changes a lead’s members, never a project’s — its cell is left out of the comparison) */
    const noDesk = (j) => JSON.stringify(JSON.parse(j).filter((_, i) => i !== 4))
    ok(await inGroup('projects', 'project-members') && noDesk(await reach('project-members')) === noDesk(await reach('assign')), '“Change a project’s members” — the lead’s reach, one rule')
    ok(/a lead’s or project’s files/.test(await p.getByTestId('may-files-change').innerText()), 'the files row names both records')
    /* (the menu 2026-11-19, a deliberate change) REG-5471: the two report rows live on Settings › Menu now — none here, both there, still naming Company › Reports */
    ok(await p.getByTestId('may-insights').count() === 0 && await p.getByTestId('may-project-workload').count() === 0, 'the report rows are not on Roles & access any more')
    const back = p.url()
    await p.goto(`${BASE}/settings?section=menu`, { waitUntil: 'networkidle' }); await p.waitForTimeout(800)
    ok(/Reports › Leads/.test(await p.getByTestId('may-insights').innerText()) && /Reports › Projects/.test(await p.getByTestId('may-project-workload').innerText()), 'the report rows name Company › Reports — on Settings › Menu')   // (One Settings 2026-11-28, a deliberate change) the place's new name
    await p.goto(back, { waitUntil: 'networkidle' }); await p.waitForTimeout(800)
    ok(/Owner · \d/i.test(await p.getByRole('table', { name: 'Who may do what' }).getByRole('row').first().innerText()), 'the column head is still the table’s first row')
    await p.getByTestId('may-group-projects').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(dir, 'ke-who-may-1440.png') })
  } catch (e) {
    fail++; console.log('  ✗', String(e).split('\n')[0])
  } finally {
    clean()
    await b.close()
    console.log(`\n${pass} passed · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
