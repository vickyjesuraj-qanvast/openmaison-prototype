// The pending calls build 2026-11-03 · LD — Leads, Activity, the demo's data and the planner's furniture. One block per card, each its rule:
// (the menu 2026-11-19, a deliberate change) REG-5473 · 5478: the probe's to-do words are the app's
// (the menu 2026-11-19, a deliberate change) REG-5473: New to-do
// (the menu 2026-11-19, a deliberate change) REG-5473: Blank to-do · To-do title
//  (r19 2026-12-03, a deliberate change: the button reads "From a template", LD-11)
//  c02-r41        a lead's Overview with no quote: the empty Quotes card's From template is the outlined primary (purple outline, purple words);
//                 the header's next step is the page's one filled button; From scratch as it was; From template still opens the Create Quote window
//  c02-r76        a held meeting not saved yet: the On the lead card's button reads "Save to the lead", the header's words; both open the one dialog
//  c11 · c13      Activity at a desk: each day's marker is 40 tall and its date sits at the rule's left end, its words over the times' column, the
//                 rule from the rail running past it — the lead's feed and the quote's trail; a phone and a tablet keep theirs (day cards, the 48)
//  c14            under a finger up to 1024 a lead's page draws no Create strip and ⋮ opens with the Create group (Task … 3D Space Planner), then
//                 the record rows; each link works as the strip's did; a mouse at 1024 and the desk keep the strip
//  v1-blank-task  an explicit Add with no name adds "Follow up" (the field shows it in grey): Enter in the Tasks table's new row, Add in the
//                 phone's sheet, the server for every way a task is made; Esc and a click away add nothing; a rename to blank is refused
//  c21            the demo's past record (repair R198) — 19 decided leads with their whole trails, all over 90 days old, the two won with their
//                 projects completed and paid — and the AI brief now quotes the figures the rule works out from it (Rahul Menon: "leads contacted
//                 same-day reach Met N× more often", Budget fit "… book a meet N× more often"); written here when the DB lacks it, then removed
//  c23            the AI Visualizer's made-ahead looks saved at quality 80 with mozjpeg: the photo's size, about a third lighter than the same
//                 pixels at quality 90, the owner's photos untouched, served and drawn on the Style panel's cards
//  c24-4 · c24-8  the pure rules (pc-ld-pure.mts): a 1.0 member tagged only "accounting" lands as Accounting; 1.0's furniture in the library —
//                 and on screen: the Furniture panel lists every piece with Lighting and Outdoor, finds 1.0's names, places one, the layout keeps it
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3941 NODE_PATH=<repo>/node_modules node verify-pc-ld.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const crypto = require('crypto')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'ld')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3941'
const REPO = path.resolve(__dirname, '../../..')
const PUB = path.join(REPO, 'public')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
const helper = (args) => execSync(`npx tsx --conditions=react-server "${path.join(REPO, 'design-source/verify/pending-calls/pc-ld-r198.mts')}" ${args}`, { cwd: REPO, env: { ...process.env, DATABASE_URL: `file:${DB}` }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim().split('\n').pop()

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}

/* the demo's records, read by name */
const lead = (name) => one(`select id from leads where name = '${name}' and deleted_at is null order by created_at limit 1`)
const GERALD = lead('Gerald Tan'), OLIVIA = lead('Olivia Martinez'), RAHUL = lead('Rahul Menon'), KEVIN = lead('Kevin Ng')
/* (the sales demo 2026-12-01, a deliberate change) Kevin Ng's consultation is saved to his lead now (R209): the held meeting is picked by that state — the latest held one not yet saved, on a lead still open */
const MEETING = one(`select m.id from meetings m join leads l on l.id = m.lead_id where m.status = 'held' and m.brief_saved_at is null and m.deleted_at is null and l.deleted_at is null and l.stage not in ('Won', 'Lost') order by m.starts_at desc limit 1`)
const MEETING_LEAD = one(`select l.name from meetings m join leads l on l.id = m.lead_id where m.id = '${MEETING}'`)
const OLIVIA_QUOTE = one(`select id from quotes where lead_id = '${OLIVIA}' and kind = 'quote' and deleted_at is null order by created_at limit 1`)
const LAYOUT = one(`select id from space_layouts where deleted_at is null and coalesce(is_template, 0) = 0 and project_id is null and lead_id is null order by created_at limit 1`)
const DAY_S = 86400, NOW_S = Math.floor(Date.now() / 1000)

;(async () => {
  const browser = await chromium.launch()
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const errors = []
  for (const c of [desk, phone]) c.on('page', (pg) => pg.on('pageerror', (e) => errors.push(e.message)))
  const p = await desk.newPage(), q = await phone.newPage()
  const side = path.join(dir, 'r198-side.json')
  let wroteR198 = false
  const tasksBefore = one(`select coalesce(max(rowid), 0) from lead_tasks`)
  /* opening a lead marks it seen (the listing's new band) — each lead's own stamp goes back after */
  const seenBefore = [GERALD, OLIVIA, RAHUL, KEVIN].filter(Boolean).map((id) => [id, one(`select coalesce(seen_at, 'null') from leads where id = '${id}'`)])
  /* opening the quote editor keeps its sections' layout (REG-415) — the quote's own goes back after */
  const sectionsBefore = OLIVIA_QUOTE ? one(`select coalesce(quote(sections), 'null') from quotes where id = '${OLIVIA_QUOTE}'`) : ''
  const layoutBefore = LAYOUT ? sql(`select quote(plan) || '|' || rev || '|' || updated_at || '|' || coalesce(updated_by, '') from space_layouts where id = '${LAYOUT}'`) : ''
  try {
    await step('the pure rules (pc-ld-pure.mts) — v1-blank-task · c24-4 · c24-8 · c23', async () => {
      let out = ''
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/pending-calls/pc-ld-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
      const m = /(\d+) passed · (\d+) failed/.exec(out)
      ok(!!m && m[2] === '0' && Number(m[1]) >= 30, `the pure rules hold (${m ? `${m[1]} passed · ${m[2]} failed` : 'no tally'})`, out.split('\n').filter((l) => l.includes('✗')).join(' | '))
    })

    /* ═══ c02-r41 ═══ */
    await step('c02-r41 · the empty Quotes card’s From template is the outlined primary; the header keeps the one filled button', async () => {
      ok(!!GERALD && one(`select count(*) from quotes where lead_id = '${GERALD}' and deleted_at is null`) === '0', 'Gerald Tan (Met) has no quote — the card is empty')
      for (const [pg, w] of [[p, 1440], [q, 390]]) {
        await go(pg, `/leads/${GERALD}`)
        const card = pg.locator('section[data-card="quotes"], [data-card="quotes"]:not(:has([data-card="quotes"]))').last()   // the card itself (its Overview wrapper carries the same mark)
        await card.scrollIntoViewIfNeeded().catch(() => {})
        const look = await card.evaluate((el) => {
          const btn = (t) => [...el.querySelectorAll('button')].find((b) => b.textContent.trim() === t)
          const head = [...document.querySelectorAll('header button, [class*="header"] button')].find((b) => /Move to Quote Sent/.test(b.textContent))
          const cs = (b) => (b ? getComputedStyle(b) : null)
          const t = cs(btn('From a template')), s = cs(btn('From scratch')), h = cs(head)
          return { tBg: t?.backgroundColor, tFg: t?.color, tBorder: t?.borderTopColor, sFg: s?.color, hBg: h?.backgroundColor }
        })
        const clear = (c) => /rgba\(0, 0, 0, 0\)|transparent/.test(c ?? '')
        ok(clear(look.tBg) && look.tFg === look.hBg && look.tBorder === look.hBg, `${w}: From template — no fill, the primary as its outline and its words (${look.tFg})`, look)
        ok(!!look.hBg && !clear(look.hBg), `${w}: the header’s Move to Quote Sent is the filled one`)
        ok(look.sFg !== look.hBg, `${w}: From scratch keeps its outlined secondary look`)
        await shot(pg, `c02-r41-${w}`)
      }
      await p.locator('[data-card="quotes"] button', { hasText: 'From a template' }).click()
      await settle(p, 600)
      ok(await p.locator('[role="dialog"]').count() > 0, 'From template still opens the Create Quote window')
      await p.keyboard.press('Escape'); await settle(p, 300)
    })

    /* ═══ c02-r76 ═══ */
    await step('c02-r76 · a held meeting’s two doors read "Save to the lead" and open the one dialog', async () => {
      ok(!!MEETING, `${MEETING_LEAD}’s consultation is held and not saved to the lead yet`)
      for (const [pg, w] of [[p, 1440], [q, 390]]) {
        await go(pg, `/meetings/${MEETING}`)
        const cardBtn = pg.locator('[data-card="brief-on-lead"] button')
        await cardBtn.first().scrollIntoViewIfNeeded().catch(() => {})
        const words = (await cardBtn.allInnerTexts()).map((t) => t.trim())
        ok(words.includes('Save to the lead') && !words.includes('Save'), `${w}: the On the lead card’s button reads "Save to the lead"`, words)
        ok((await pg.locator('[data-testid="room-save"]').first().innerText()).trim() === 'Save to the lead', `${w}: …the header’s words`)
        await shot(pg, `c02-r76-${w}`)
        await cardBtn.filter({ hasText: 'Save to the lead' }).first().click(); await settle(pg, 500)
        ok(await pg.getByRole('dialog', { name: 'Save to the lead' }).count() === 1, `${w}: the card’s door opens the Save to the lead dialog`)
        await pg.getByRole('dialog', { name: 'Save to the lead' }).getByRole('button', { name: 'Cancel' }).click().catch(() => pg.keyboard.press('Escape')); await settle(pg, 400)
      }
      ok(one(`select brief_saved_at is null from meetings where id = '${MEETING}'`) === '1', 'nothing was saved by opening and cancelling')
    })

    /* ═══ c11 · c13 ═══ */
    const marks = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-testid="timeline-day"]')].slice(0, 6).map((m) => {
      const chip = m.querySelector('h3 > span, h4 > span'), rule = m.querySelector('h3, h4'), rail = m.firstElementChild
      const row = m.parentElement.querySelector(':scope > div:not([data-testid])')
      const time = row ? row.children[1] : null
      const range = document.createRange(); range.selectNodeContents(chip); const words = range.getBoundingClientRect()
      const r = m.getBoundingClientRect(), c = chip.getBoundingClientRect(), rr = rule.getBoundingClientRect(), ra = rail.getBoundingClientRect()
      const tr = time ? (() => { const g = document.createRange(); g.selectNodeContents(time); return g.getBoundingClientRect() })() : null
      return { h: r.height, chipL: c.left, wordsL: words.left, timeL: tr?.left ?? null, ruleC: rr.left + rr.width / 2, chipC: c.left + c.width / 2, railC: ra.left + ra.width / 2 }
    }))
    await step('c11 · c13 · at a desk the day sits at its rule’s left end over the times, the marker 40 tall — the lead’s feed and the quote’s trail', async () => {
      await go(p, `/leads/${OLIVIA}/activity`)
      const m = await marks(p)
      ok(m.length >= 3, `the lead’s feed opens its days on the rail (${m.length} shown)`)
      ok(m.every((x) => Math.round(x.h) === 40), 'every day marker is 40 tall (was 48)', m.map((x) => x.h))
      ok(m.every((x) => x.timeL !== null && Math.abs(x.wordsL - x.timeL) <= 2), 'the date’s words start where the times start', m.map((x) => [Math.round(x.wordsL), Math.round(x.timeL ?? -1)]))
      ok(m.every((x) => x.chipL > x.railC + 4 && x.chipC < x.ruleC - 100), 'the chip sits at the rule’s left end — the rule still starts at the rail and runs on past the date')
      await shot(p, 'c11-c13-1440')
      if (OLIVIA_QUOTE) {
        await go(p, `/quotes/${OLIVIA_QUOTE}?section=activity`)
        await p.locator('[data-testid="timeline-day"]').first().scrollIntoViewIfNeeded().catch(() => {}); await settle(p, 400)
        const qm = await marks(p)
        ok(qm.length > 0 && qm.every((x) => Math.round(x.h) === 40 && x.timeL !== null && Math.abs(x.wordsL - x.timeL) <= 2), 'the quote’s Activity trail reads the same', qm.map((x) => [x.h, Math.round(x.wordsL), Math.round(x.timeL ?? -1)]))
        await shot(p, 'c11-quote-trail-1440')
      }
      /* a phone and a tablet keep theirs: the lead's Activity is day cards there; the house rules for ≤1024 are untouched */
      await go(q, `/leads/${OLIVIA}/activity`)
      ok(await q.locator('[data-testid="timeline-day"]:visible').count() === 0, '390: the lead’s Activity is its day cards, as before')
      await shot(q, 'c11-c13-390')
      const css = fs.readFileSync(path.join(REPO, 'components/om/timeline.module.css'), 'utf8')
      const deskBlock = /@media \(min-width: 1025px\) \{\s*\.mark \{ height: 40px; \}\s*\.markRule \{ justify-content: flex-start; \}/.test(css)
      ok(deskBlock && /\.mark \{[^}]*height: 48px;/.test(css) && /\.markRule \{[^}]*justify-content: center;/.test(css), 'the 40 and the left end are a desk’s alone (≥ 1025); the 48 and the centred chip stay for ≤ 1024')
    })

    /* ═══ c14 ═══ */
    await step('c14 · under a finger up to 1024 the Create links are ⋮’s first group; a mouse keeps the strip', async () => {
      const CREATE = ['To-do' /* (the menu 2026-11-19, a deliberate change) REG-5473 */, 'Quote', 'Contract', 'Note', 'Contact log', 'Meeting', 'AI Visualizer', 'Quote X-Ray', '3D Space Planner']
      for (const [w, h, touch] of [[768, 1024, true], [1024, 768, true], [1024, 768, false], [1440, 1024, false]]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch })
        const pg = await ctx.newPage()
        await go(pg, `/leads/${OLIVIA}`)
        const strip = await pg.locator('aside[aria-label="Create"]').isVisible().catch(() => false)
        const tag = `${w}${touch ? ' touch' : ' mouse'}`
        await shot(pg, `c14-${w}-${touch ? 'touch' : 'mouse'}`)
        await pg.getByRole('button', { name: 'More options' }).first().click(); await settle(pg, 400)
        const items = (await pg.locator('[role="menu"]').first().locator('[role="menuitem"], [role="menuitemradio"], [class*="label"]').allInnerTexts()).map((t) => t.trim()).filter(Boolean)
        const menuText = (await pg.locator('[role="menu"]').first().innerText()).split('\n').map((t) => t.trim()).filter(Boolean)
        if (touch) {
          ok(!strip, `${tag}: no Create strip`)
          ok(menuText[0] === 'Create' && CREATE.every((c, i) => menuText[i + 1] === c) && menuText[CREATE.length + 1] === 'Edit details', `${tag}: ⋮ opens with Create · ${CREATE.join(' · ')} — then Edit details and the record rows`, menuText.join(' · '))   // (the consistency round 2026-11-25, a deliberate change) R10: the lead's ⋮ says "Edit details"
          await shot(pg, `c14-${w}-touch-menu`)
          if (w === 768) {
            await pg.locator('[role="menu"] [role="menuitem"]', { hasText: /^To-do$/ }).first().click(); await settle(pg, 900)
            ok(/\/tasks/.test(pg.url()), `${tag}: its Task row works as the strip’s link did (the Tasks tab, adding)`, pg.url())
          }
        } else {
          ok(strip, `${tag}: the strip stays`)
          ok(!menuText.includes('Create') && menuText[0] === 'Edit details', `${tag}: ⋮ as before — no Create group`, menuText.join(' · '))   // (the consistency round 2026-11-25, a deliberate change) R10: "Edit details"
        }
        void items
        await ctx.close()
      }
    })

    /* ═══ v1-blank-task ═══ */
    await step('v1-blank-task · an explicit Add with no name adds "Follow up"; letting the row go adds nothing', async () => {
      const count = () => Number(one(`select count(*) from lead_tasks where lead_id = '${OLIVIA}'`))
      const blankRow = async () => {
        await p.getByRole('button', { name: 'New to-do' }).first().click(); await settle(p, 300)
        await p.getByRole('menuitem', { name: 'Blank to-do' }).click(); await settle(p, 500)
        return p.locator('input[aria-label="To-do title"]').first()
      }
      await go(p, `/leads/${OLIVIA}/tasks`)
      const n0 = count()
      let field = await blankRow()
      ok(await field.getAttribute('placeholder') === 'Follow up', '1440: the empty name shows "Follow up" in grey', await field.getAttribute('placeholder'))
      const grey = await field.evaluate((el) => getComputedStyle(el, '::placeholder').color)
      await shot(p, 'v1-blank-task-1440', { clip: { x: 0, y: 0, width: 1440, height: 560 } })
      await p.keyboard.press('Escape'); await settle(p, 600)
      ok(count() === n0, '1440: Esc adds nothing')
      field = await blankRow()
      await p.mouse.click(1000, 960); await settle(p, 700)   // (To-dos round 2 2026-11-20, a deliberate change) D2 · D3: the tab's title made way for Grouped by ▾ and the bar gained List · Kanban — the click away lands on the empty page under the list
      ok(count() === n0, '1440: a click away adds nothing')
      field = await blankRow()
      await p.keyboard.press('Enter'); await settle(p, 1200)
      const made = one(`select title || '|' || coalesce(creator_id, '') from lead_tasks where lead_id = '${OLIVIA}' order by rowid desc limit 1`)
      ok(count() === n0 + 1 && made.startsWith('Follow up|') && made.split('|')[1] !== '', '1440: Enter with nothing typed adds a task called "Follow up", stamped with its creator', made)
      await p.keyboard.press('Escape'); await settle(p, 500)
      ok(await p.getByText('Follow up', { exact: true }).count() > 0, '1440: …it reads "Follow up" in the list')
      void grey
      await shot(p, 'v1-blank-task-1440-added', { clip: { x: 0, y: 0, width: 1440, height: 560 } })
      /* the server, for every way a task is made — and a rename to blank refused there too */
      await call('app/leads/tasks-actions.ts', 'createTask', `/leads/${OLIVIA}/tasks`, [OLIVIA, '   '])
      ok(one(`select title from lead_tasks where lead_id = '${OLIVIA}' order by rowid desc limit 1`) === 'Follow up' && count() === n0 + 2, 'the server: a task made with a blank name is "Follow up" (createTask)')
      await call('app/leads/actions.ts', 'addTask', `/leads`, [OLIVIA, ''])
      ok(one(`select title from lead_tasks where lead_id = '${OLIVIA}' order by rowid desc limit 1`) === 'Follow up' && count() === n0 + 3, '…and through the listing’s Tasks popover (addTask)')
      const tid = one(`select id from lead_tasks where lead_id = '${OLIVIA}' order by rowid desc limit 1`)
      await call('app/leads/tasks-actions.ts', 'updateTask', `/leads/${OLIVIA}/tasks`, [tid, { title: '  ' }])
      ok(one(`select title from lead_tasks where id = '${tid}'`) === 'Follow up', 'a rename to blank is refused on the server too — the name stays')
      /* the phone's New task sheet */
      await go(q, `/leads/${OLIVIA}/tasks`)
      await q.locator('[data-testid="task-quick-open"]').click(); await settle(q, 600)
      ok(await q.locator('[data-testid="task-quick-input"]').getAttribute('placeholder') === 'Follow up', '390: the sheet’s empty field shows "Follow up"')
      ok(await q.locator('[data-testid="task-quick-save"]').isEnabled() && (await q.locator('[data-testid="task-quick-save"]').getAttribute('aria-disabled')) !== 'true', '390: Add is on with nothing typed')
      await shot(q, 'v1-blank-task-390')
      await q.locator('[data-testid="task-quick-save"]').click(); await settle(q, 1200)
      ok(count() === n0 + 4 && one(`select title from lead_tasks where lead_id = '${OLIVIA}' order by rowid desc limit 1`) === 'Follow up', '390: Add with nothing typed adds "Follow up"')
      ok(await sideways(q) <= 0, '390: no sideways scroll')
    })

    /* ═══ c21 ═══ */
    await step('c21 · the past record (R198) and the figures the AI brief now quotes from it', async () => {
      if (helper('has') !== '1') { helper(`write "${side}"`); wroteR198 = true; console.log('    (R198 written for this run — removed at the end)') }
      const PAST = sql(`select id from leads where name in ('Lionel Tay','Priscilla Ho','Desmond Quek','Hannah Goh','Wei Jie Tan','Siti Rahmah','Gabriel Ng','Felicia Chua','Ravi Kumar','Joanne Seah','Zhang Wei','Nadia Ismail','Bryan Lau','Stephanie Yeo','Ethan Sim','Melissa Wong','Hafiz Osman','Clara Foo','Terence Low') and deleted_at is null`).split('\n').filter(Boolean)
      /* (the sales demo 2026-12-01, a deliberate change) R209 gave Lionel Tay and Priscilla Ho a recent completed project of their own (the demo's completed work): the 19 names are still decided, but the "older than 90 days" rule reads R198's past record — the leads without such a project of their own */
      const OWN = PAST.filter((id) => one(`select count(*) from projects where lead_id = '${id}'`) !== '0')
      const PAST_R198 = PAST.filter((id) => !OWN.includes(id))
      const IN = PAST_R198.map((x) => `'${x}'`).join(',')
      ok(PAST.length === 19, `19 past leads, decided (${PAST.length})`)
      ok(one(`select count(*) from leads where id in (${PAST.map((x) => `'${x}'`).join(',')}) and stage not in ('Won','Lost')`) === '0', 'each one Won or Lost')
      const ninety = NOW_S - 90 * DAY_S
      ok(one(`select count(*) from stage_logs where lead_id in (${IN}) and created_at > ${ninety}`) === '0' && one(`select count(*) from project_payments y join projects p on p.id = y.project_id where p.lead_id in (${IN}) and (y.created_at > ${ninety} or y.paid_on > ${ninety})`) === '0'
        && one(`select count(*) from projects where lead_id in (${IN}) and (completed_at > ${ninety} or created_at > ${ninety})`) === '0', 'every move, payment and completion more than 90 days before today — the Dashboard’s 90-day tiles read as before')
      ok(one(`select count(*) from leads l where l.id in (${IN}) and not exists (select 1 from lead_assignees a where a.lead_id = l.id and a.assigned_at < (select min(s.created_at) from stage_logs s where s.lead_id = l.id))`) === '0', 'each with its member put on it before its first move')
      ok(one(`select count(*) from leads l where l.id in (${IN}) and not exists (select 1 from stage_logs s where s.lead_id = l.id and s.to_stage = 'Contacted' and json_extract(s.payload, '$.logs[0].when') <> '')`) === '0', 'each with its Contacted log and the contact’s own "when"')
      ok(one(`select count(*) from leads l join stage_logs s on s.lead_id = l.id and s.to_stage = 'Lost' where l.id in (${IN}) and coalesce(json_extract(s.payload, '$.reason'), '') = ''`) === '0', 'each Lost one with its reason')
      const won = sql(`select p.number || '|' || p.stage || '|' || (select count(*) from project_invoices i where i.project_id = p.id and i.amount_minor > (select coalesce(sum(y.amount_minor), 0) from project_payments y where y.invoice_id = i.id and y.status = 'confirmed')) || '|' || (select count(*) from commission_payouts x where x.project_id = p.id) || '|' || (select count(*) from contracts c where c.lead_id = p.lead_id and c.status = 'Signed' and c.document_hash is not null) from projects p where p.lead_id in (${PAST.map((x) => `'${x}'`).join(',')})`).split('\n').filter(Boolean)
      ok(won.length === 2 && won.every((r) => { const [, st, open, comm, signed] = r.split('|'); return st === 'completed' && open === '0' && Number(comm) > 0 && Number(signed) > 0 }), 'the two won: a signed agreement on the lead, the project completed with nothing to collect and the commission paid', won)
      /* the brief: the figures the rule works out from the records, said on the page */
      const f = JSON.parse(helper('figures "Rahul Menon"'))
      ok(!!f && f.sameDayMet && f.sweetSpot && f.likeMet, `the rule now finds figures for Rahul Menon (same-day ${f?.sameDayMet}×, sweet spot ${f?.sweetSpot}, like ${f?.likeMet}×, from ${f?.decided} decided leads)`)
      for (const [pg, w] of [[p, 1440], [q, 390]]) {
        await go(pg, `/leads/${RAHUL}`)
        const more = pg.getByRole('button', { name: /Show more/ }).first(); if (await more.count()) { await more.click(); await settle(pg, 500) }
        const text = (await pg.locator('body').innerText()).replace(/\s+/g, ' ')
        ok(text.includes(`leads contacted same-day reach Met ${f.sameDayMet}× more often`), `${w}: "leads contacted same-day reach Met ${f.sameDayMet}× more often"`)
        ok(/BUDGET FIT · STRONG MATCH|Budget fit · strong match/i.test(text) && text.includes('sits in your studio\'s sweet spot') && text.includes(`book a meet ${f.likeMet}× more often`), `${w}: the Budget fit brief — sweet spot, "book a meet ${f.likeMet}× more often"`)
        await shot(pg, `c21-${w}`, w === 390 ? { fullPage: true } : {})
      }
      await go(p, `/projects/${one(`select id from projects where lead_id in (${PAST.map((x) => `'${x}'`).join(',')}) order by created_at limit 1`)}/money`)
      ok(/^To collect\s*S\$\s?0\s+Nothing to collect/.test((await p.getByTestId('tile-collect').innerText().catch(() => '')).replace(/\s+/g, ' ')), 'a won one’s Payments: nothing to collect')   // (the consistency round 2026-11-25, a deliberate change) R3: record cards in whole dollars — To collect "S$ 0 · Nothing to collect right now" (was "S$0.00")
      await shot(p, 'c21-project-1440')
    })

    /* ═══ c23 ═══ */
    await step('c23 · the made-ahead looks at quality 80 with mozjpeg — the same pictures, a third lighter', async () => {
      const sharp = require('sharp')
      const rooms = ['living-room', 'bedroom', 'kitchen']
      const OWNER = { 'living-room/original.jpg': '02a0ca253760d49329859c63e0e4a42dd74016b1', 'bedroom/original.jpg': '984f66a1da017f3514640d4afa28fe85a8334c98', 'kitchen/original.jpg': '7a642cedd56c3bb44006693a220d0a6b309435a5', 'kitchen/sketch.jpg': '05d9be36fe4644c92733469251127fc0a811622f' }
      const sha1 = (b) => crypto.createHash('sha1').update(b).digest('hex')
      ok(Object.entries(OWNER).every(([f, h]) => sha1(fs.readFileSync(path.join(PUB, 'visualizer/samples', f))) === h), 'the owner’s photos and the sketch are untouched, byte for byte')
      let bytes = 0, q80 = 0, q90 = 0, wrong = []
      const made = rooms.flatMap((r) => fs.readdirSync(path.join(PUB, 'visualizer/samples', r)).filter((f) => f.endsWith('.jpg') && !['original.jpg', 'sketch.jpg', 'defurnished.jpg'].includes(f)).map((f) => `${r}/${f}`))
      for (const f of made) {
        const buf = fs.readFileSync(path.join(PUB, 'visualizer/samples', f))
        const m = await sharp(buf).metadata()
        if (m.width !== 900 || m.height !== 603 || m.format !== 'jpeg') wrong.push(f)
        bytes += buf.length
        q80 += (await sharp(buf).jpeg({ quality: 80, mozjpeg: true }).toBuffer()).length
        q90 += (await sharp(buf).jpeg({ quality: 90 }).toBuffer()).length
      }
      ok(made.length >= 76 && !wrong.length, `every made-ahead picture (${made.length}) is a 900 × 603 JPEG`, wrong)
      /* what the files are: a quality-80 mozjpeg encode weighs what the same pixels re-encoded so weigh; a quality-90 one is a fifth heavier even
         from these pixels (from the engine's render it was half again: 7.03 → 4.74 MiB, the card's measurement) */
      ok(bytes <= q80 * 1.05 && bytes < q90 * 0.85, `…each saved at quality 80 with mozjpeg (${(bytes / 1048576).toFixed(2)} MiB; the same pixels at q80 mozjpeg ${(q80 / 1048576).toFixed(2)}, at q90 ${(q90 / 1048576).toFixed(2)})`)
      const served = await Promise.all(['living-room/coastal.jpg', 'bedroom/art-deco.jpg', 'kitchen/japandi.jpg'].map((f) => fetch(`${BASE}/visualizer/samples/${f}`).then((r) => r.ok && /image\/jpeg/.test(r.headers.get('content-type') ?? ''))))
      ok(served.every(Boolean), 'the server serves them')
      const design = one(`select id from visualizer_designs where deleted_at is null and lead_id is not null order by created_at limit 1`)
      if (design) {
        for (const [pg, w] of [[p, 1440], [q, 390]]) {
          await go(pg, `/visualizer/${design}`)
          await pg.getByText('Style', { exact: true }).first().click().catch(() => {}); await settle(pg, 1500)
          const imgs = await pg.evaluate(() => [...document.images].filter((i) => /\/visualizer\/samples\//.test(i.currentSrc || i.src)).filter((i) => { const r = i.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight }).map((i) => i.complete && i.naturalWidth > 0))
          ok(imgs.length > 0 && imgs.every(Boolean), `${w}: the Style panel draws the looks on screen (${imgs.length} in view, loaded)`)
          await shot(pg, `c23-${w}`)
        }
      }
    })

    /* ═══ c24-8 ═══ */
    await step('c24-8 · 1.0’s furniture in the planner: every piece listed, found by 1.0’s names, placed and kept', async () => {
      ok(!!LAYOUT, 'a studio layout to open')
      const total = Number(execSync(`npx tsx -e "import('${path.join(REPO, 'lib/planner/catalogue.ts')}').then((m) => console.log(m.CATALOGUE.length))"`, { cwd: REPO, encoding: 'utf8' }).trim())
      for (const [pg, w] of [[p, 1440], [q, 390]]) {
        await go(pg, `/planner/${LAYOUT}`)
        await pg.getByText('Furniture', { exact: true }).first().click(); await settle(pg, 700)
        const panel = pg.locator('[data-testid="planner-furniture-panel"]')
        ok((await panel.innerText()).includes(`${total} pieces`), `${w}: the panel counts every piece (${total})`)
        const chips = (await panel.getByRole('radio').allInnerTexts()).map((t) => t.trim())
        ok(['All', 'Living', 'Dining', 'Bedroom', 'Study', 'Kitchen', 'Bathroom', 'Decor', 'Lighting', 'Outdoor'].every((c, i) => chips[i] === c), `${w}: the groups — the seven, then Lighting · Outdoor`, chips)
        await panel.getByRole('radio', { name: 'Outdoor' }).click(); await settle(pg, 300)
        ok(await panel.locator('[data-testid="planner-piece"]').count() >= 8, `${w}: Outdoor lists 1.0’s outdoor pieces`)
        await panel.getByRole('radio', { name: 'All' }).click(); await settle(pg, 300)
        await panel.locator('input[aria-label="Search furniture, or describe a piece"]').fill('4-seater sofa'); await settle(pg, 400)
        const four = panel.locator('[data-testid="planner-piece"][data-key="sofa-4-seater"]')
        ok(await four.count() === 1 && /4-seater sofa\s*260 × 95 cm/.test((await four.innerText()).replace(/\n/g, ' ')), `${w}: search finds 1.0’s 4-seater sofa, 260 × 95 cm`)
        ok(await sideways(pg) <= 0, `${w}: no sideways scroll`)
        await shot(pg, `c24-8-${w}`)
        await panel.locator('input[aria-label="Search furniture, or describe a piece"]').fill(''); await settle(pg, 200)
      }
      await p.locator('[data-testid="planner-furniture-panel"] input[aria-label="Search furniture, or describe a piece"]').fill('recliner'); await settle(p, 400)
      await p.locator('[data-testid="planner-piece"][data-key="recliner"]').click(); await settle(p, 2500)
      ok(await until(() => one(`select instr(plan, '"recliner"') > 0 from space_layouts where id = '${LAYOUT}'`), (v) => v === '1'), 'a 1.0 piece placed is kept by the layout (the server’s check knows its key)')
      await shot(p, 'c24-8-1440-placed')
    })

    ok(!errors.length, 'no page errors', errors.slice(0, 3))
  } finally {
    /* put back what the run changed */
    try { sql(`delete from notifications where exists (select 1 from lead_tasks t where t.rowid > ${tasksBefore} and instr(notifications.href, t.id) > 0); delete from lead_events where exists (select 1 from lead_tasks t where t.rowid > ${tasksBefore} and json_extract(lead_events.detail, '$.id') = t.id); delete from task_assignees where task_id in (select id from lead_tasks where rowid > ${tasksBefore}); delete from lead_tasks where rowid > ${tasksBefore}`) } catch (e) { console.log('  (cleanup tasks)', e.message) }
    if (layoutBefore) { const [planQ, rev, at, by] = layoutBefore.split('|'); try { sql(`update space_layouts set plan = ${planQ}, rev = ${rev}, updated_at = ${at}, updated_by = ${by ? `'${by}'` : 'null'} where id = '${LAYOUT}'`); sql(`delete from space_layout_versions where layout_id = '${LAYOUT}' and created_at > ${NOW_S - 3600}`) } catch (e) { console.log('  (cleanup layout)', e.message) } }
    if (sectionsBefore) { try { sql(`update quotes set sections = ${sectionsBefore} where id = '${OLIVIA_QUOTE}'`) } catch (e) { console.log('  (cleanup sections)', e.message) } }
    for (const [id, at] of seenBefore) { try { sql(`update leads set seen_at = ${at} where id = '${id}'`) } catch (e) { console.log('  (cleanup seen)', e.message) } }
    if (wroteR198) { try { helper(`remove "${side}"`) } catch (e) { console.log('  (cleanup R198)', e.message) } }
    try { fs.unlinkSync(side) } catch { /* none written */ }
    await browser.close()
  }
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
async function until(fn, test, ms = 9000) { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }
