// The consistency round (2026-11-25) — lane F1, the project page's frame and the record pages' shared parts. Vicky, going to sleep: "I noticed a lot
// of UI inconsistency and repeats again — can you please fix all of them without any issues … and also check the default studio vs Urban Home
// studio views." Each line below is a finding of the round's audit (A1 · A2 · A3 · A4), built as the brief decided:
//  1   one door a screen — Ryan's Schedule draws no filled header step while its top row carries Approve; Payments still has the header's button
//  2   one count set — the Timeline's count is its top card's "Needs your attention · n" (+1 for changes to share the client can see); the Schedule
//      tab's badge elsewhere is Timeline + To-dos; Marcus's Schedule counts Before work starts
//  3   one number once — the open group's strip badge steps back (its view chips carry the split)
//  4   the tab row's Notes & logs carries no record count; its popup's title says the total; the client popup is titled "Client details"
//  5   844×390 opens the popups as sheets
//  6   the Notes & logs popup lights no row at rest
//  7   the view switch on its own row above To-dos and Compliance (not inside their toolbars)
//  8   no cut title at 1280 · 768 touch · 390
//  9   Client details: Copy / WhatsApp reach 44 under a finger; the owner said once ("· Owner" in the Members list, no Owner row)
//  11  Stage ▾: the passed stage's green tick in ink (not refused), "current · since 18 Sep" — no year this year
//  12  the lead's Create strip writes its short words (… X-Ray · 3D); the lead's ⋮ says "Edit details"
//  14  Maison AI's list drops what the page already shows: Ryan's Draft a schedule (one exists), the top row's step, the line's offer; Marcus's
//      late milestones (set up), Draft a schedule (no quote), Start the project (its row)
//  A2-05 · A2-07 · A2-24 · A2-02 (Urban Home Design, Germaine — Designer): the Schedule counts the to-dos column's late and today; the project's
//      ghost draws the role's three tabs and six Create links; a closed tab says why in one line; a lead's Team chat leaves when Chat is closed
// (the standard page 2026-11-25, a deliberate change) Schedule first (round 9's page) is a studio setting since 25 Nov; the demo is OpenMaison's standard
// page again. The steps that read Schedule first's own pieces — the Schedule's top (1 · 2 · 14), its counts, Notes & logs and Client details (4 · 6)
// — put the demo's copy on it (the `menu` row, put back at the end) and read today's additions there: the Schedule ONE view (its badge stays — no
// switch carries a split; its count holds the Open to-dos card's late and today), Notes & logs a TAB (no popup: its title total and its rest-state
// lighting were the popup's), Client details from the client's name in the title. The pieces both pages have — the view switch's row (7), Stage ▾
// (11), the lead's strip (12), the narrow widths and Client details' sheet (5 · 8 · 9) — are read on the standard page.
// Run against `next start` on a scratch DB — never local.db. It writes only `members.is_you` and the `menu` row (put back at the end).
// Usage: NODE_PATH=<worktree>/node_modules node verify-cf1.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-cf1.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const REPO = path.resolve(__dirname, '../../..')
const UH = `${path.resolve(DB)}.studios/urban-home.db`
/* Urban Home Design beside the demo — made as the studio switch's own probe makes it (scripts/make-personas.ts) when a fresh copy has none */
if (!fs.existsSync(UH)) { try { execSync('npx tsx scripts/make-personas.ts', { cwd: REPO, env: { ...process.env, DATABASE_URL: `file:${path.resolve(DB)}` }, stdio: 'ignore' }) } catch {} }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (db, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const sql = (q) => sqlOn(DB, q)
/* (the studio knobs 2026-11-27, a deliberate change) the To-dos column beside the Schedule (REG-5680) is — a studio's knob now, unset on OpenMaison's standard
   (lib/studios/knobs.ts). This probe tests the studio's behaviour, so it sets the knob on its scratch studio and puts the `knobs` row back as found. */
const KNOBS0 = sql(`select value from settings where key = 'knobs'`)
sql(`insert into settings (key, value, updated_at) values ('knobs', '${JSON.stringify({ ...(KNOBS0 ? JSON.parse(KNOBS0) : {}), 'projects.schedule_todos': 'beside' })}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`)
process.on('exit', () => { try { if (KNOBS0) sql(`update settings set value = '${KNOBS0}' where key = 'knobs'`); else sql(`delete from settings where key = 'knobs'`) } catch { /* the scratch DB is gone */ } })
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1500) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `cf1-${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const numOf = (s) => { const m = /(\d+)\s*$/.exec(s); return m ? Number(m[1]) : 0 }

/* the studio's word for its to-dos, as the views read it (Call it…) — the demo's default */
const wordsTodos = 'To-dos'
const RYAN = 'e920e218-7c5b-4ff9-a27b-e62d73c99367'
const BEN = 'a3f655a3-c603-42b0-af12-2767a0500138'
const MARCUS = '9ede8f84-c88f-497e-a172-8f92679e5059'
const VIVIEN = one(`select id from leads where name like 'Vivien Lee%' limit 1`)
const KELVIN_UH = fs.existsSync(UH) ? sqlOn(UH, `select id from leads where name like 'Kelvin Goh%' limit 1`).split('\n')[0] : ''
const you0 = one(`select id from members where is_you = 1`)
const youUh0 = fs.existsSync(UH) ? sqlOn(UH, `select id from members where is_you = 1`).split('\n')[0] : ''
const as = (m) => sql(`update members set is_you = (id = '${m}')`)
/* (the standard page 2026-11-25, a deliberate change) the demo's copy on Schedule first, or back to the page it had */
const menu0 = one(`select value from settings where key = 'menu'`)
const schedFirst = (on) => {
  if (on) sql(`insert into settings (key, value, updated_at) values ('menu', '{"projectPage":"schedule","listsOpenOn":"all"}', strftime('%s','now')) on conflict(key) do update set value = json_set(value, '$.projectPage', 'schedule', '$.listsOpenOn', 'all')`)
  else if (menu0) sql(`update settings set value = '${menu0.replace(/'/g, "''")}' where key = 'menu'`)
  else sql(`delete from settings where key = 'menu'`)
}
/* the Open to-dos card's late and today (Schedule first's Schedule badge holds them, REG-6470) */
const dueOnCard = async (page) => { let n = 0; for (const g of ['overdue', 'today']) n += numOf(await words(page.locator(`[data-testid="schedule-todos-group"][data-group="${g}"]`))); return n }
const asUh = (m) => sqlOn(UH, `update members set is_you = (id = '${m}')`)

/** a tab's badge on the strip ("Schedule 4" → 4; none → 0) */
const tabCount = async (page, label) => numOf((await words(page.getByRole('tab', { name: new RegExp(`^${label}`) }))).replace(new RegExp(`^${label}`), ''))
/** a view chip's count ("Timeline · 4" → 4) */
const viewCount = async (page, view) => {
  const t = await words(page.locator('[data-testid="project-views"] [role="radio"]').filter({ hasText: new RegExp(`^${view}`) }))
  return /·\s*(\d+)/.test(t) ? Number(/·\s*(\d+)/.exec(t)[1]) : 0
}
const cardHead = async (page) => { const t = await words(page.locator('[data-testid="schedule-top"] [data-card="needs"], [data-testid="schedule-top"] [data-testid="needs"]').first()); return /·\s*(\d+)/.test(t) ? Number(/·\s*(\d+)/.exec(t)[1]) : -1 }
const maisonList = async (page) => {
  await page.getByRole('button', { name: 'Maison AI' }).first().click().catch(() => {}); await settle(page, 600)
  const list = await page.evaluate(() => {
    const form = document.querySelector('[data-testid="maison-ask"]'); if (!form) return null
    let box = form.parentElement
    while (box && box.querySelectorAll('button').length - form.querySelectorAll('button').length < 2) box = box.parentElement
    return box ? Array.from(box.querySelectorAll('button')).filter((b) => !form.contains(b)).map((b) => (b.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean) : null
  })
  await page.keyboard.press('Escape').catch(() => {}); await settle(page, 300)
  return list ?? []
}
const titleCut = (page) => page.evaluate(() => { const h = document.querySelector('header h1'); return h ? h.scrollWidth > h.clientWidth + 1 || h.scrollHeight > h.clientHeight + 1 : true })

;(async () => {
  const browser = await chromium.launch()
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await desk.newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
  try {
    as('dane')
    schedFirst(true)   // (the standard page 2026-11-25, a deliberate change) steps 1 · 2 · 4 read Schedule first's Schedule

    await step('1 · one door a screen (Ryan, Dane) — Schedule first', async () => {
      await go(page, `/projects/${RYAN}/schedule`)
      const approve = await page.locator('[data-testid="schedule-top"]').getByRole('button', { name: 'Approve', exact: true }).count()
      ok(approve > 0, 'the Schedule’s top row carries Approve')
      ok((await page.locator('[data-testid="project-primary"]').count()) === 0, 'no filled header step while its row carries the verb', await words(page.locator('[data-testid="project-primary"]')))
      await shot(page, '01-ryan-schedule')
      await go(page, `/projects/${RYAN}/money`)
      ok((await page.locator('[data-testid="project-primary"]').count()) === 1, 'Payments keeps the header’s button (its row isn’t drawn there)')
    })

    await step('2 · 3 · one count set, said once (Ryan, Marcus) — Schedule first, one view (the standard page 2026-11-25, a deliberate change)', async () => {
      await go(page, `/projects/${RYAN}/schedule`)
      const head = await cardHead(page)
      const share = await page.getByRole('button', { name: /^Share \d+ change/ }).count()
      const portal = one(`select count(*) from homeowner_lead_links where lead_id = (select lead_id from projects where id = '${RYAN}')`) !== '0'
      const due = await dueOnCard(page)
      const sched = await tabCount(page, 'Schedule')
      ok(head > 0 && sched === head + (share && portal ? 1 : 0) + due, `the Schedule tab counts the top card’s rows, a share the client sees and the Open to-dos card’s late and today (Schedule · ${sched} = the card · ${head}${share ? ', a share' : ''} + ${due} due) (the standard page 2026-11-25, a deliberate change)`)
      ok(!(await page.locator('[data-testid="project-views"]').count()) && sched > 0, 'the Schedule is one view: the open tab keeps its badge — no switch carries a split (the standard page 2026-11-25, a deliberate change)')
      await go(page, `/projects/${RYAN}/money`)
      ok((await tabCount(page, 'Schedule')) === sched, `elsewhere the Schedule tab says the same (${sched})`)
      await page.getByRole('tab', { name: /^Schedule/ }).hover(); await page.waitForTimeout(600)
      ok(new RegExp(`${sched} needs? your attention`).test(await page.evaluate(() => document.body.innerText)), 'its tooltip says the same number')
      await go(page, `/projects/${MARCUS}/schedule`)
      const before = await words(page.locator('[data-testid="schedule-top"]'))
      const n = /Before work starts\s*·\s*(\d+)/.exec(before)
      const mDue = await dueOnCard(page), mSched = await tabCount(page, 'Schedule')
      ok(!!n && mSched === Number(n[1]) + mDue, `Marcus: the Schedule counts Before work starts and the card’s due to-dos (${n ? n[1] : '—'} + ${mDue} · ${mSched}) (the standard page 2026-11-25, a deliberate change)`)
      await shot(page, '02-marcus-schedule')
    })

    await step('4 · 6 · Notes & logs a tab, Client details from the name (Ryan) — Schedule first (the standard page 2026-11-25, a deliberate change)', async () => {
      await go(page, `/projects/${RYAN}/schedule`)
      ok(!(await page.locator('[data-testid="panel-notes"], [data-testid="panel-client"], [data-testid="panel-activity"]').count()), 'no popup buttons on the tab row (the standard page 2026-11-25, a deliberate change)')
      const notesTab = page.getByRole('tab', { name: /^Notes & logs/ })
      ok(await notesTab.count() === 1 && !/\d/.test(await words(notesTab)), `the Notes & logs tab carries no record count ("${await words(notesTab)}") (the standard page 2026-11-25, a deliberate change: a tab, not a popup — its title total and rest-state lighting were the popup’s)`)
      await go(page, `/projects/${RYAN}/notes`)
      ok((await page.locator('[data-testid="note-item"]').count()) > 0, 'its list is the tab’s (the standard page 2026-11-25, a deliberate change)')
      await shot(page, '04-notes-tab')
      await page.locator('h1 [data-testid="project-client-door"]').click(); await settle(page, 700)
      const ct = await words(page.locator('[data-testid="client-details-popup"]').getByRole('heading').first())
      ok(ct === 'Client details', `the client’s name opens a popup titled "Client details" ("${ct}") (the standard page 2026-11-25, a deliberate change)`)
      const body = await words(page.locator('[data-testid="client-details-body"]'))
      /* (the sales demo 2026-12-01, a deliberate change — lane L: Members' "· Lead", map 86) the mark on the first member reads "· Lead", said once, never "Owner" */
      ok((body.match(/\bLead\b/g) || []).length === 1 && !/\bOwner\b/.test(body) && (await page.locator('[data-testid="info-owner-mark"]').count()) === 1 && /· Lead/.test(await words(page.locator('[data-testid="info-owner-mark"]'))), 'the lead is said once — "· Lead" in the Members list (no Owner row)', body.slice(0, 200))
      await shot(page, '09-client-details')
      await page.keyboard.press('Escape'); await settle(page, 300)
    })

    await step('7 · the view switch has one home (Ben) — the standard page (To-dos [All to-dos · Compliance], Client) (the standard page 2026-11-25, a deliberate change)', async () => {
      schedFirst(false)   // (the standard page 2026-11-25) 7 · 11 · 12 read the standard page
      for (const v of ['tasks', 'compliance', 'messages']) {
        await go(page, `/projects/${BEN}/${v}`)
        /* (the Projects polish 2026-11-26, a deliberate change — D1) the switch is the view's toolbar title again: once, inside the view's own bar,
           never on the frame's row above (that row now stands only inside a Files folder) */
        const sw = page.locator('[data-testid="project-views"]')
        const inRow = await sw.evaluate((el) => !!el.closest('[class*="viewsRow"]')).catch(() => true)
        ok((await sw.count()) === 1 && !inRow, `${v}: one view switch, in the view's own toolbar row (the Projects polish 2026-11-26, a deliberate change)`)
        ok((await page.locator('[data-testid="project-views-end"]').count()) === 0, `${v}: no row of its own above the view (the Projects polish 2026-11-26, a deliberate change)`)
      }
      await shot(page, '07-ben-messages')
    })

    await step('11 · Stage ▾ (Ryan)', async () => {
      await go(page, `/projects/${RYAN}/money`)
      await page.locator('[data-testid="project-stage"] button').click(); await settle(page, 500)
      const setup = page.locator('[role="menuitem"]', { has: page.getByTestId('project-stage-row-setting_up') })
      ok((await setup.getAttribute('aria-disabled')) !== 'true' && (await setup.locator('[class*="done"]').count()) === 1, 'the passed stage carries the lead’s green tick, in ink')
      const st = await words(setup); const run = await words(page.locator('[role="menuitem"]', { has: page.getByTestId('project-stage-row-in_progress') }))
      ok(/Done \d+ \w{3}$/.test(st) && /Since \d+ \w{3}\s*current$/.test(run), `its days in the house words ("${st}" · "${run}")`)   // (the Projects polish 2026-11-26, a deliberate change) "Since 3 Oct" on the row's second line, as "Done 3 Oct"; "current" at its end
      await shot(page, '11-stage-menu')
      await page.keyboard.press('Escape')
    })

    await step('12 · the lead’s Create strip and ⋮ (Vivien Lee)', async () => {
      await go(page, `/leads/${VIVIEN}`)
      const w = await page.locator('aside[aria-label="Create"] [data-word] span').allInnerTexts()
      ok(w.length >= 8 && w.includes('X-Ray') && w.includes('3D'), `the strip writes its short words (${w.join(' · ')})`)
      await page.getByRole('button', { name: 'More options' }).first().click(); await settle(page, 400)
      ok((await page.getByRole('menuitem', { name: 'Edit details', exact: true }).count()) === 1, 'the ⋮ says "Edit details"')
      await page.keyboard.press('Escape')
      await shot(page, '12-lead-strip')
    })

    await step('14 · Maison AI drops what the page shows (Ryan, Marcus) — Schedule first (the standard page 2026-11-25, a deliberate change)', async () => {
      schedFirst(true)
      await go(page, `/projects/${RYAN}/schedule`)
      const r = await maisonList(page)
      ok(r.length > 0 && !r.includes('Draft a schedule from the quote'), `Ryan: no Draft a schedule — one exists (${r.join(' | ')})`)
      ok(!r.includes('Review the ask for more time'), 'Ryan: not the top row’s step — its row carries it')
      /* (the sales demo 2026-12-01, a deliberate change) the rule: Maison AI's list drops exactly what the page's line already offers. In the rebuilt demo Ryan's line offers the
         week's update (no "Suggest a to-do" is drawn: Schedule layout 2026-11-25 — the button offers the update instead), so the list keeps the to-do and the update; where the page
         draws "Suggest a to-do" on the to-dos card, the list never repeats it. Read from what the page draws. */
      const drawsSuggest = (await page.locator('[data-testid="schedule-todos-suggest"]').count()) > 0
      ok(drawsSuggest ? !r.some((x) => /for the next step$/.test(x)) : r.some((x) => /for the next step$/.test(x)) && r.includes('Draft an update about this week'), `Ryan: ${drawsSuggest ? 'not the line’s offer (Suggest a to-do)' : 'the line offers no to-do, so the list keeps its offer (and the update the button offers)'}`, r.join(' | '))
      await go(page, `/projects/${MARCUS}/schedule`)
      const m = await maisonList(page)
      ok(m.length > 0 && !m.some((x) => /overdue|late/i.test(x)) && !m.includes('Draft a schedule from the quote') && !m.includes('Start the project') && !m.includes('Draft an update about this week'),
        `Marcus (setting up, no quote): nothing late, no schedule draft, no Start, no week’s update (${m.join(' | ')})`)
    })

    await step('5 · 8 · 9 · touch and narrow widths — the standard page (the standard page 2026-11-25, a deliberate change)', async () => {
      schedFirst(false)
      const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })
      const p = await ctx.newPage()
      await go(p, `/projects/${RYAN}/schedule`)
      await p.locator('h1 [data-testid="project-client-door"]').click(); await settle(p, 900)   // (the standard page 2026-11-25, a deliberate change) the client’s name is the door
      const w = await p.evaluate(() => { const el = document.querySelector('[data-testid="client-details-popup"]'); let d = el; while (d && d !== document.body && d.getBoundingClientRect().width < 600) d = d.parentElement; return d ? Math.round(d.getBoundingClientRect().width) : 0 })
      ok(w >= 600, `844×390: Client details opens as a sheet (${w} wide)`)
      await shot(p, '05-844-client-sheet')
      await ctx.close()
      for (const [vw, vh, touch] of [[1280, 900, false], [768, 1024, true], [390, 844, true]]) {
        const c = await browser.newContext({ viewport: { width: vw, height: vh }, isMobile: touch, hasTouch: touch })
        const q = await c.newPage()
        /* Payments keeps the header's filled step — the widest header the page draws */
        await go(q, `/projects/${RYAN}/money`)
        ok(!(await titleCut(q)), `${vw}: the title is never cut (Payments, the header's step beside it)`)
        /* nothing lost with the chips: the project's number stays on screen (a chip, or the crumb line while they're off); a phone's header never had it */
        if (vw >= 768) ok(await q.evaluate(() => Array.from(document.querySelectorAll('[data-testid="project-page"] header *')).some((e) => e.children.length === 0 && /^P-\d{4}-\d{3}$/.test((e.textContent || '').trim()) && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none')), `${vw}: the project's number stays in the header`)
        await shot(q, `08-title-${vw}-money`)
        await go(q, `/projects/${RYAN}/schedule`)
        ok(!(await titleCut(q)), `${vw}: the title is never cut (Schedule)`)
        await shot(q, `08-title-${vw}`)
        if (vw === 390) {
          await q.getByRole('button', { name: 'More options' }).first().click(); await settle(q, 500)
          await q.getByTestId('menu-panel-client').click(); await settle(q, 900)
          const hits = await q.evaluate(() => {
            const sheet = document.querySelector('[data-testid="client-details-popup"]')
            const btns = Array.from(sheet?.querySelectorAll('button[aria-label="Copy phone number"], button[aria-label="Open WhatsApp"]') ?? [])
            return btns.map((b) => { const r = b.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2; return [[0, -20], [0, 20], [-19, 0], [19, 0]].every(([dx, dy]) => { const e = document.elementFromPoint(cx + dx, cy + dy); return !!e && (e === b || b.contains(e)) }) })
          })
          ok(hits.length === 2 && hits.every(Boolean), `390: Copy and WhatsApp reach 44 under a finger (${JSON.stringify(hits)})`)
          await shot(q, '09-390-client-sheet')
        }
        await c.close()
      }
    })

    await step('A2 · Urban Home Design, Germaine (Designer)', async () => {
      if (!fs.existsSync(UH)) { ok(false, 'Urban Home Design’s database is beside the demo’s'); return }
      asUh('germaine')
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
      await ctx.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
      const p = await ctx.newPage()
      await go(p, `/projects/${BEN}/schedule`)
      const due = await dueOnCard(p)
      const tl = await tabCount(p, 'Schedule'), head = Math.max(0, await cardHead(p))
      ok(due > 0 && tl >= head + due && tl <= head + due + 1, `A2-05: the Schedule counts the to-dos card’s late and today (Schedule · ${tl} = the card · ${head} + ${due} due, a share at most) (the standard page 2026-11-25, a deliberate change: one view, its badge)`)
      await shot(p, 'a2-05-uh-germaine-schedule')
      /* A2-24 — a closed tab says why */
      await p.goto(`${BASE}/projects/${BEN}/updates`).catch(() => {})
      await p.waitForURL(/\/schedule/, { timeout: 15000 }).catch(() => {})
      const said = await (async () => { for (let i = 0; i < 30; i++) { const t = await p.evaluate(() => document.body.innerText).catch(() => ''); if (/is closed for/.test(t)) return t; await p.waitForTimeout(300) } return '' })()
      ok(/\/schedule/.test(p.url()) && /Client is closed for Designers at Urban Home Design — opened Schedule/.test(said), 'A2-24: Client’s address lands on Schedule and says why')
      await shot(p, 'a2-24-closed')
      /* A2-02 — a lead's Team chat while Chat is closed for the role */
      if (KELVIN_UH) { await go(p, `/leads/${KELVIN_UH}`); ok((await p.locator('[data-testid="info-team-chat"]').count()) === 0, 'A2-02: no Team chat · Open where Chat is closed') }
      /* A2-07 — the loader's ghost draws the role's tabs and links */
      const full = `${BASE}/projects/${BEN}/files`
      const ca = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
      await ca.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
      const pa = await ca.newPage()
      await pa.route((u) => u.href === full, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
      await pa.goto(full, { waitUntil: 'load' }).catch(() => {}); await pa.waitForTimeout(900)
      /* (the standard page 2026-11-25, a deliberate change) the house strip's ghost — no tab row */
      const g = await pa.evaluate(() => { const gh = document.querySelector('[aria-label="Loading project"]'); if (!gh) return null; const strip = gh.querySelector('[class*="__tabs"]'); const leaves = strip ? Array.from(strip.querySelectorAll('[class*="bone"], [class*="Bone"]')).filter((e) => !e.querySelector('[class*="bone"], [class*="Bone"]')).length : -1; return { tabs: leaves, links: gh.querySelectorAll('[class*="toolWord"]').length } })
      await shot(pa, 'a2-07-ghost'); await ca.close()
      await go(p, `/projects/${BEN}/files`)
      const live = { tabs: await p.locator('[aria-label="Project sections"] [role="tab"]').count(), links: await p.locator('aside[aria-label="Create"] [data-word]').count() }   // (the standard page 2026-11-25, a deliberate change) the house strip
      ok(!!g && g.tabs === live.tabs && g.links === live.links, `A2-07: the ghost draws the role’s tabs and links (${JSON.stringify(g)} = ${JSON.stringify(live)})`)
      await ctx.close()
    })
    ok(errs.length === 0, 'no page errors', errs.slice(0, 3).join(' · '))
  } finally {
    schedFirst(false)   // (the standard page 2026-11-25) the menu row as found
    as(you0)
    if (youUh0) asUh(youUh0)
    await browser.close()
  }
  console.log(`\ncf1: ${pass} ✓ · ${fail} ✗`)
  process.exit(fail ? 1 : 0)
})()
