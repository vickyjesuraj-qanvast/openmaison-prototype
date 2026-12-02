// The phone pass, lane B (2026-11-29, REG-7260…7275) — Vicky: "fix all the pages … purely from the mobile experience pov" and "do the menu parity
// check from desktop and mobile". The rules it asserts (leads, to-dos, the Dashboard, meetings, chat, Import history, Qanvast Ops):
//   A · Dashboard, a phone: a Needs row's words take the card's width; its one verb sits on the row's foot line, under the words; its ⋮ at the
//       row's top-right — the Whole studio · Just me switch left-aligned under the greeting, the page's ⋮ on its row; a Designer's ⋮ on the
//       greeting's line, never alone on a row; each card's ⋮ holds Ask Maison AI (the desk's ✦)
//   B · Leads, a phone: every card wears its ⋮ at the top-right (Edit · Copy phone number · the row ⋮'s rows), one head line (name · age · ⋮), the
//       Not opened tag on a line of its own under the name; a hold selects and the bulk bar offers Select all
//   C · A lead: the identity block doesn't repeat the header's name (the pencil on the number's row); the header ⋮ is a menu holding the Create
//       group; To-dos · Meetings · Activity each ONE toolbar row (Grouped by in the ⋮; the Show pill in the title's place); Files' ⋮ › From
//       Google Drive; the to-do and note composers are declared feet (`data-page-foot`)
//   D · To-dos: the scope row and the chip rail — no third row; Group by in the header ⋮; the composer a declared foot
//   E · Meeting Copilot: one toolbar row; the header's + filled.   F · Chat: the search glyph ends the chips' row; times at 14; New message filled
//   G · Import history: the import square and ⋮ on the title's line (Download the template in the ⋮); the search a glyph on the title's row; no
//       "None" lines on a card
//   H · Qanvast Ops: no stray rule inside a lead card; Request leads in the header ⋮ (not a row of chrome); Lead credits · Reviews: the View
//       pill with the Demo chip on its row; Hangouts: chips and search one row; a Hangout's chats: the walk-in square on the chips' row, a chat
//       card's ⋮ at its corner, not purple
//   I · 320 · 844×390: no page scrolls sideways; the cards keep their ⋮ held sideways
//   K · (lanes C and D's finds, B13–B17) Quotes · Contracts cards: the ⋮ bare at the corner, no inner chevron, Sort by in the ⋮, the to-do chips
//       one rail; a project: the identity says the client once, Questionnaire's Ask on the toolbar's row, To-dos' tools one row at 320, Files'
//       Google Drive
//   J · 768 (touch) and 1440 / 1280 (mouse): the desk and the tablet as they were — the verb beside the words, Grouped by in the toolbar, the
//       meetings title, the chat's search box, Import history's buttons, the view tabs, Request leads in the toolbar
// Both studios where the page differs by studio (Leads, To-dos, the Dashboard). Usage: node verify-ph-b.cjs <port> <scratch.db> [shots] — never
// local.db. It switches `members.is_you` to a Designer and back, and puts back each studio's Dashboard visit mark (`dashboard_seen_at`) it
// moves; it opens no lead nobody has opened, and writes nothing else.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-ph-b.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = process.env.BASE || `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const UH_DB = `${DB}.studios/urban-home.db`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sq = (db, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`).toString().trim()
const DBS = { demo: DB, uh: UH_DB }
const has = (db) => fs.existsSync(db)
/* what it may move, read first and put back at the end */
/* every member's Dashboard visit marks (a visit moves `dashboard_seen_at` and, a day on, `dashboard_since_at`) — the Owner's and the Designer's */
const MARKS = "select group_concat(id || '=' || ifnull(dashboard_seen_at, 'NULL') || ',' || ifnull(dashboard_since_at, 'NULL'), ';') from (select * from members order by id)"
const seenDash = {}, you = {}, before = {}
for (const [k, db] of Object.entries(DBS)) {
  if (!has(db)) continue
  seenDash[k] = sq(db, MARKS)
  you[k] = sq(db, 'select id from members where is_you = 1')
  before[k] = sq(db, "select (select count(*) from stage_logs) || '|' || (select count(*) from leads) || '|' || (select group_concat(id) from (select id from leads where seen_at is null order by id))")
}
const putBack = () => {
  for (const [k, db] of Object.entries(DBS)) {
    if (!has(db) || !you[k]) continue
    sq(db, `update members set is_you = (id = '${you[k]}')`)
    for (const m of seenDash[k].split(';').filter(Boolean)) {
      const [id, vals] = m.split('='); const [seen, since] = vals.split(',')
      sq(db, `update members set dashboard_seen_at = ${seen}, dashboard_since_at = ${since} where id = '${id}'`)
    }
  }
}
const as = (studio, id) => sq(DBS[studio], `update members set is_you = (id = '${id}')`)

let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 600) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1200) => {
  await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms)
  for (const t of ['Got it', 'Not now']) { const b = page.getByRole('button', { name: t }); if (await b.count().catch(() => 0)) await b.first().click().catch(() => {}) }
}
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const box = async (loc) => (await loc.count()) ? loc.first().boundingBox() : null
const cy = (b) => b.y + b.height / 2
/** two controls on one row: their centres within 8px */
const sameRow = (a, b) => !!a && !!b && Math.abs(cy(a) - cy(b)) <= 8
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const closeSheet = async (page) => { await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(350) }
const visibleCount = (loc) => loc.evaluateAll((els) => els.filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }).length)

const VP = {
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  p320: { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true },
  side: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
  tab: { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true },
  desk: { viewport: { width: 1440, height: 1024 } },
  desk1280: { viewport: { width: 1280, height: 800 } },
}
const KEVIN = '1f12cbd1-b09b-47f4-89e4-454a1a5e333b'
const HANGOUT = '/qanvast-ops/hangouts/hge-qh-2026-marina'
const OLIVIA = '2bc08444-0409-47c3-9675-0750977c5838'   // a lead with a quote and a contract (opened before — her visit marks nothing new)
const PROJECT = '/projects/a3f655a3-c603-42b0-af12-2767a0500138'

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const open = async (vp, uh = false) => {
    const c = await browser.newContext({ ...VP[vp], reducedMotion: 'reduce' })
    if (uh) await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return { c, p }
  }
  try {
    /* ── A · the Dashboard ── */
    for (const studio of ['demo', 'uh']) {
      if (studio === 'uh' && !has(UH_DB)) continue
      await step(`A · ${studio}, Owner, 390: Needs rows' words take the width; the verb on the foot line; the ⋮ top-right; the switch row`, async () => {
        const { c, p } = await open('phone', studio === 'uh')
        await go(p, '/dashboard', 1600)
        const rows = p.locator('[data-inbox-row]')
        const n = Math.min(await rows.count(), 4)
        ok(n > 0, 'Needs rows on the card', String(n))
        let checked = 0
        for (let i = 0; i < n; i++) {
          const row = rows.nth(i)
          const verb = await box(row.locator('[data-row-actions] button'))
          if (!verb) continue
          const title = await box(row.locator('[class*="__title"]'))
          const r = await box(row)
          const more = await box(row.locator('[data-testid="need-more"]'))
          checked++
          ok(!!title && verb.y >= title.y + title.height - 2, `row ${i + 1}: the verb sits under the words`, JSON.stringify({ verb, title }))
          ok(!!title && !!r && title.width >= r.width * 0.6, `row ${i + 1}: the words take the row's width (${Math.round(title?.width ?? 0)} of ${Math.round(r?.width ?? 0)})`)
          ok(!!more && !!r && more.y < verb.y && more.x + more.width >= r.x + r.width - 28, `row ${i + 1}: its ⋮ at the top-right`, JSON.stringify({ more, r }))
        }
        ok(checked > 0, 'rows with a verb were checked', String(checked))
        const sw = await box(p.locator('[data-testid="scope-switch"]'))
        const menu = await box(p.locator('[data-testid="page-menu"]'))
        const hello = await box(p.locator('[data-testid="greeting-title"]'))
        if (sw) {
          ok(!!hello && Math.abs(sw.x - hello.x) <= 6, 'Whole studio · Just me left-aligned under the greeting', JSON.stringify({ sw, hello }))
          ok(sameRow(sw, menu), "the page's ⋮ on the switch's row", JSON.stringify({ sw, menu }))
          ok(!!menu && menu.x > sw.x + sw.width, "…at the row's end")
        }
        /* Your day's rows: the same anatomy — the verb (Directions · Call) under the words, the ⋮ at the top-right */
        const dayRows = p.locator('[data-testid="day-row"]').filter({ has: p.locator('[data-testid="day-directions"], [data-testid="day-call"]') })
        const dn = Math.min(await dayRows.count(), 3)
        for (let i = 0; i < dn; i++) {
          const row = dayRows.nth(i)
          const v = await box(row.locator('[data-testid="day-directions"], [data-testid="day-call"]')), t = await box(row.locator('[data-testid="day-open"]'))
          ok(!!v && !!t && v.y >= t.y + t.height - 2, `Your day row ${i + 1}: its verb on the foot line, under the words`, JSON.stringify({ v, t }))
        }
        const cardMenu = p.locator('[data-testid="menu-pipeline"], [data-testid="menu-projects"], [data-testid="menu-team"], [data-testid="menu-day"]').first()
        if (await cardMenu.count()) {
          const key = (await cardMenu.getAttribute('data-testid')).replace('menu-', '')
          await cardMenu.click(); await p.waitForTimeout(400)
          ok(await p.locator(`[data-testid="ask-${key}"]`).isVisible().catch(() => false), `the ${key} card's ⋮ holds Ask Maison AI (the desk's ✦)`)
          await closeSheet(p)
        }
        ok(await overflow(p) <= 1, 'no sideways scroll at 390')
        await shot(p, `phb-a-${studio}-dashboard-390`)
        await c.close()
      })
    }
    await step("A · demo, a Designer, 390: the page's ⋮ on the greeting's line (no switch), never a row of its own", async () => {
      as('demo', 'sarah')
      try {
        const { c, p } = await open('phone')
        await go(p, '/dashboard', 1600)
        const menu = await box(p.locator('[data-testid="page-menu"]'))
        const hello = await box(p.locator('[data-testid="greeting-title"]'))
        const sw = await p.locator('[data-testid="scope-switch"]').count()
        if (menu) ok(!sw && !!hello && menu.y < hello.y + hello.height && menu.y + menu.height > hello.y, "the ⋮ beside the greeting's title", JSON.stringify({ menu, hello, sw }))
        else ok(true, 'no page ⋮ for this role')
        await shot(p, 'phb-a-demo-designer-dashboard-390')
        await c.close()
      } finally { as('demo', you.demo) }
    })

    /* ── B · the Leads listing's cards ── */
    for (const studio of ['demo', 'uh']) {
      if (studio === 'uh' && !has(UH_DB)) continue
      await step(`B · ${studio}, 390: every card's ⋮ at its top-right; one head line; Not opened on its own line`, async () => {
        const { c, p } = await open('phone', studio === 'uh')
        await go(p, '/leads', 1600)
        const cards = p.locator('[data-lead-card]')
        const n = Math.min(await cards.count(), 8)
        ok(n > 0, 'cards on a phone', String(n))
        let corner = 0, head = 0, unseenOk = 0, unseen = 0
        for (let i = 0; i < n; i++) {
          const card = cards.nth(i)
          const cb = await box(card), more = await box(card.locator('[data-testid="lead-card-more"]'))
          const pop = (await card.locator('[data-testid="lead-card-more"]').getAttribute('aria-haspopup').catch(() => null)) === 'menu'
          if (more && cb && pop && more.x + more.width >= cb.x + cb.width - 28 && more.y <= cb.y + 28) corner++
          const name = await box(card.locator('[class*="__name"]'))
          if (sameRow(name, more)) head++
          if (await card.getAttribute('data-unseen') !== null) {
            unseen++
            const tag = await box(card.locator('[data-testid="lead-card-unseen"]'))
            if (tag && name && tag.y >= name.y + name.height - 1) unseenOk++
          }
        }
        ok(corner === n, `the ⋮ (a menu) at the top-right of every card (${corner}/${n})`)
        ok(head === n, `name and ⋮ on one head line (${head}/${n})`)
        ok(unseenOk === unseen, `Not opened on its own line under the name (${unseenOk}/${unseen})`)
        ok(await overflow(p) <= 1, 'no sideways scroll at 390')
        await shot(p, `phb-b-${studio}-leads-390`)
        if (studio === 'demo') {
          const kevin = p.locator(`[data-lead-card="${KEVIN}"]`)
          if (await kevin.count()) {
            await kevin.scrollIntoViewIfNeeded()
            await kevin.locator('[data-testid="lead-card-more"]').click(); await p.waitForTimeout(450)
            for (const id of ['lead-card-edit', 'lead-card-copy', 'lead-card-delete']) ok(await p.locator(`[data-testid="${id}"]`).isVisible().catch(() => false), `the card's ⋮ holds ${id.replace('lead-card-', '')} (the desk row's)`)
            await shot(p, 'phb-b-demo-card-menu-390')
            await closeSheet(p)
            /* a hold selects; the bulk bar offers Select all (the desk head's box) */
            const lines = await box(kevin.locator('[data-testid="card-lines"]'))
            if (lines) {
              await p.mouse.move(lines.x + 20, lines.y + 6); await p.mouse.down(); await p.waitForTimeout(750); await p.mouse.up(); await p.waitForTimeout(400)
              const bar = p.locator('[role="toolbar"]')
              ok(await bar.getByRole('button', { name: 'Select all' }).isVisible().catch(() => false), "a hold selects and the bulk bar offers Select all")
              await shot(p, 'phb-b-demo-bulk-390')
              await p.getByRole('button', { name: 'Clear selection' }).first().click().catch(() => {})
            } else ok(false, "Kevin's card has its Last line to hold")
          } else ok(false, "Kevin Ng's card on the open list")
          /* the desk's sort heads, a phone's way: the header ⋮'s Sort by */
          await p.getByRole('button', { name: 'More options' }).first().click(); await p.waitForTimeout(400)
          const sorts = await p.locator('[data-testid="leads-sort-menu"] [role="menuitemradio"]').count()
          ok(sorts >= 5, `the header ⋮ sorts the cards as the desk's heads do (${sorts} rows)`)
          await closeSheet(p)
        }
        await c.close()
      })
    }

    /* ── C · a lead (Kevin Ng, already opened) ── */
    await step('C · a lead, 390: the identity block says no name twice; the header ⋮ holds the Create group', async () => {
      const { c, p } = await open('phone')
      await go(p, `/leads/${KEVIN}`, 1600)
      const repeated = await p.locator('aside[aria-label="Lead info"] p').filter({ hasText: /^Kevin Ng$/ }).first()
      ok(!(await repeated.isVisible().catch(() => false)), "the identity block doesn't repeat the header's name")
      ok(sameRow(await box(p.getByRole('button', { name: 'Edit lead' })), await box(p.locator('aside[aria-label="Lead info"] a[href^="tel:"], aside[aria-label="Lead info"] [class*="__contactRow"]').first())), "the pencil on the number's row")
      const kebab = p.getByRole('button', { name: 'More options' }).first()
      ok((await kebab.getAttribute('aria-haspopup')) === 'menu', "the header ⋮ says it opens a menu")
      await kebab.click(); await p.waitForTimeout(450)
      const want = ['To-do', 'Quote', 'Contract', 'Note', 'Contact log', 'Meeting', 'AI Visualizer', 'Quote X-Ray', '3D Space Planner']
      const got = []
      for (const w of want) if (await p.getByRole('menuitem', { name: w, exact: true }).first().isVisible().catch(() => false)) got.push(w)
      ok(got.length === want.length, `the Create group in the header ⋮ (${got.length}/${want.length})`, want.filter((w) => !got.includes(w)).join(', '))
      await shot(p, 'phb-c-lead-header-menu-390')
      await closeSheet(p)
      await shot(p, 'phb-c-lead-overview-390')
      await c.close()
    })
    await step("C · a lead's To-dos, Meetings and Activity, 390: ONE toolbar row each; Grouped by in the ⋮; the composers are declared feet", async () => {
      const { c, p } = await open('phone')
      await go(p, `/leads/${KEVIN}/tasks`, 1400)
      const title = await box(p.getByRole('heading', { name: /^All to-dos$|^All tasks$/ }))
      const more = await box(p.locator('[data-testid="todo-more"]'))
      const filters = await box(p.getByRole('button', { name: /^Filters/ }))
      ok(sameRow(title, more) && sameRow(title, filters), "To-dos: the title, Filters and the ⋮ on one row", JSON.stringify({ title, more, filters }))
      ok(await visibleCount(p.locator('[data-testid="todo-group"]')) === 0, 'To-dos: no Grouped by pill on a row of its own')
      await p.locator('[data-testid="todo-more"]').click(); await p.waitForTimeout(400)
      const radios = await p.locator('[data-testid="todo-group-menu"] [role="menuitemradio"]').count()
      ok(radios >= 2, `To-dos: the ⋮ holds Group by (${radios} choices)`)
      await shot(p, 'phb-c-lead-todos-menu-390')
      await closeSheet(p)
      ok(await p.locator('[data-testid="task-quick-add"][data-page-foot]').count() > 0, "To-dos: the pinned composer is a declared foot")
      await shot(p, 'phb-c-lead-todos-390')

      await go(p, `/leads/${KEVIN}/meetings`, 1400)
      const pill = await box(p.locator('[data-testid="meetings-show-pill"]'))
      const mMore = await box(p.locator('[data-more]'))
      const mSearch = await box(p.getByRole('button', { name: 'Search meetings' }))
      if (pill) ok(sameRow(pill, mMore) && sameRow(pill, mSearch), 'Meetings: Show · search · ⋮ on ONE row (no lone ⋮)', JSON.stringify({ pill, mMore, mSearch }))
      else ok(sameRow(await box(p.getByRole('heading', { name: 'All meetings' })), mMore), 'Meetings: the title and the ⋮ on one row')
      await shot(p, 'phb-c-lead-meetings-390')

      await go(p, `/leads/${KEVIN}/activity`, 1400)
      ok(sameRow(await box(p.locator('[data-testid="activity-chips"]')), await box(p.getByRole('button', { name: 'Search activities' }))), 'Activity: the Show pill and the search on one row')
      await shot(p, 'phb-c-lead-activity-390')

      await go(p, `/leads/${KEVIN}/files`, 1400)
      await p.locator('[data-testid="files-phone-more"]').click(); await p.waitForTimeout(400)
      ok(await p.locator('[data-testid="files-phone-drive"]').isVisible().catch(() => false), "Files: the phone's ⋮ › From Google Drive (the desk's New file ▾)")
      await shot(p, 'phb-c-lead-files-menu-390')
      await closeSheet(p)

      await go(p, `/leads/${KEVIN}/notes`, 1400)
      ok(await p.locator('[data-page-foot]').count() > 0, "Notes: the pinned composer is a declared foot")
      ok(await overflow(p) <= 1, 'no sideways scroll at 390')
      await c.close()
    })

    /* ── D · To-dos ── */
    for (const studio of ['demo', 'uh']) {
      if (studio === 'uh' && !has(UH_DB)) continue
      await step(`D · ${studio}, To-dos, 390: the scope row and the chip rail, no third row; Group by in the header ⋮`, async () => {
        const { c, p } = await open('phone', studio === 'uh')
        await go(p, '/tasks', 1600)
        ok(await visibleCount(p.locator('[data-testid="todo-group"]')) === 0, 'no Grouped by pill row')
        /* the distinct rows the toolbar's pieces stand on: the scope pill, the chips, a Grouped by pill if any */
        const tops = await p.evaluate(() => {
          const scope = [...document.querySelectorAll('button[aria-haspopup="menu"]')].filter((b) => /·/.test(b.textContent ?? '') && /to-do|task/i.test(b.textContent ?? '')).slice(0, 1)
          const chips = [...document.querySelectorAll('[data-testid="task-todos"] button')].slice(0, 1)
          const group = [...document.querySelectorAll('[data-testid="todo-group"]')].filter((e) => e.getBoundingClientRect().height > 0)
          return [...new Set([...scope, ...chips, ...group].map((e) => Math.round(e.getBoundingClientRect().top / 8)))]
        })
        ok(tops.length <= 2, `rows of chrome under the header: ${tops.length} (the scope row and the chips)`)
        const headMore = p.locator('header').getByRole('button', { name: 'More options' }).first()
        const more = (await headMore.count()) ? headMore : p.getByRole('button', { name: 'More options' }).first()
        await more.click(); await p.waitForTimeout(400)
        ok(await p.locator('[data-testid="todo-group-menu"]').isVisible().catch(() => false), "Group by in the header's ⋮")
        await closeSheet(p)
        ok(await p.locator('[data-testid="task-quick-add"][data-page-foot]').count() > 0, 'the pinned composer is a declared foot')
        ok(await overflow(p) <= 1, 'no sideways scroll at 390')
        await shot(p, `phb-d-${studio}-tasks-390`)
        await c.close()
      })
    }

    /* ── E · Meeting Copilot · F · Chat · G · Import history ── */
    await step('E · Meeting Copilot, 390: one toolbar row; the header square filled', async () => {
      const { c, p } = await open('phone')
      await go(p, '/meetings', 1400)
      const pill = await box(p.locator('[data-testid="meetings-show-pill"]'))
      const mMore = await box(p.locator('[data-more]'))
      const mSearch = await box(p.getByRole('button', { name: 'Search meetings' }))
      ok(pill ? sameRow(pill, mMore) && sameRow(pill, mSearch) : sameRow(await box(p.getByRole('heading', { name: 'All meetings' })), mMore), 'the toolbar is ONE row (no lone ⋮)', JSON.stringify({ pill, mMore, mSearch }))
      ok((await p.getByRole('button', { name: 'New meeting' }).first().getAttribute('data-variant')) === 'filled', "the header's New meeting square is the page's filled button")
      await shot(p, 'phb-e-meetings-390')
      await c.close()
    })
    await step("F · Chat, 390: the search glyph ends the chips' row; the time and the line at 14; New message filled", async () => {
      const { c, p } = await open('phone')
      await go(p, '/chat', 1400)
      const glyph = await box(p.getByRole('button', { name: 'Search conversations' }))
      const chip = await box(p.locator('[data-testid="chat-filters"] [role="radio"]').first())
      ok(sameRow(glyph, chip), "the search glyph on the chips' row", JSON.stringify({ glyph, chip }))
      const sizes = await p.evaluate(() => [...document.querySelectorAll('[data-testid="chat-row"] [class*="__rowTime"], [data-testid="chat-row"] [class*="__rowLine"]')].slice(0, 6).map((e) => parseFloat(getComputedStyle(e).fontSize)))
      ok(sizes.length > 0 && sizes.every((s) => s >= 14), `a row's time and line at 14 or more (${sizes.join(' · ')})`)
      ok((await p.locator('[data-testid="chat-new"]').getAttribute('data-variant')) === 'filled', 'New message is the filled square')
      ok(await overflow(p) <= 1, 'no sideways scroll at 390')
      await shot(p, 'phb-f-chat-390')
      await c.close()
    })
    await step("G · Import history, 390: the import square and ⋮ on the title's line; the search a glyph on the title's row; no 'None' lines", async () => {
      const { c, p } = await open('phone')
      await go(p, '/leads/imports', 1400)
      const title = await box(p.getByText('Import history', { exact: true }).first())
      const imp = await box(p.locator('[data-testid="imports-import"]'))
      const more = await box(p.locator('[data-testid="imports-more"]'))
      ok(sameRow(title, imp) && sameRow(title, more), "Import leads (filled) and ⋮ on the title's line", JSON.stringify({ title, imp, more }))
      await p.locator('[data-testid="imports-more"]').click(); await p.waitForTimeout(400)
      ok(await p.locator('[data-testid="imports-template"]').isVisible().catch(() => false), "the ⋮ holds Download the template")
      await closeSheet(p)
      ok(sameRow(await box(p.getByText('All import history', { exact: true })), await box(p.getByRole('button', { name: 'Search imports' }))), "the search glyph on the title's row") /* (the sales demo 2026-11-30, a deliberate change) sentence case / one wording */
      ok(await visibleCount(p.locator('[role="cell"]').filter({ hasText: /^None$/ })) === 0, "no 'None' line on a card")
      await shot(p, 'phb-g-imports-390')
      await c.close()
    })

    /* ── H · Qanvast Ops ── */
    await step('H · Qanvast Ops, 390: lead cards with no stray rule; Request leads in the header ⋮; the account views a View pill; Hangouts one row', async () => {
      const { c, p } = await open('phone')
      await go(p, '/qanvast-ops', 1400)
      const rule = await p.evaluate(() => {
        const rows = [...document.querySelectorAll('[class*="qanvast-leads-module"][class*="__row"]')].filter((e) => e.getBoundingClientRect().height > 100)
        return rows.slice(0, 3).map((r) => getComputedStyle(r, '::after').content)
      })
      ok(rule.length > 0 && rule.every((x) => x === 'none'), `no rule drawn inside a card's top (${rule.join(' · ')})`)
      ok(await visibleCount(p.getByRole('button', { name: 'Request leads' })) === 0, 'Request leads is not a row of chrome')
      await p.getByRole('button', { name: 'More options' }).first().click(); await p.waitForTimeout(400)
      ok(await p.locator('[data-testid="qanvast-request-leads"]').isVisible().catch(() => false), "…it is the header ⋮'s row")
      await closeSheet(p)
      await shot(p, 'phb-h-qo-leads-390')
      for (const [path_, other] of [['/qanvast-ops/reviews', 'ranking'], ['/qanvast-ops/credits', 'transactions']]) {
        await go(p, path_, 1400)
        const pill = await box(p.locator('[data-testid="qanvast-account-view-pill"]'))
        const demo = await box(p.locator('[data-testid="qanvast-account-sample"]'))
        ok(!!pill, `${path_}: the views are the View pill on a phone`)
        if (demo) ok(sameRow(pill, demo), `${path_}: the Demo chip on the pill's row`, JSON.stringify({ pill, demo }))
        if (pill) {
          await p.locator('[data-testid="qanvast-account-view-pill"] button').first().click(); await p.waitForTimeout(400)
          ok(await p.locator(`[data-testid="qanvast-account-view-${other}"]`).isVisible().catch(() => false), `${path_}: the pill's menu goes to every view (${other})`)
          await closeSheet(p)
        }
        await shot(p, `phb-h-qo-${path_.split('/').pop()}-390`)
      }
      await go(p, '/qanvast-ops/hangouts', 1400)
      ok(sameRow(await box(p.locator('[data-testid="hangouts-scope"] [role="radio"]').first()), await box(p.getByRole('button', { name: 'Search Hangouts' }))), 'Hangouts: the chips and the search on one row')
      await shot(p, 'phb-h-qo-hangouts-390')
      await go(p, HANGOUT, 1400)
      const walk = await box(p.locator('[data-testid="hangout-walkin"]'))
      if (walk) ok(sameRow(walk, await box(p.locator('[data-testid="hangout-chat-scope"] [role="radio"]').first())), "a Hangout's chats: Add a walk-in on the chips' row")
      const card = p.locator('[data-card="hangout-chat"]').first()
      if (await card.count()) {
        const kb = card.getByRole('button', { name: /^More actions for / })
        const k = await box(kb), cb = await box(card)
        ok(!!k && !!cb && k.x + k.width >= cb.x + cb.width - 32, "a chat card's ⋮ at its right edge")
        const name = await box(card.locator('[data-testid="chat-name"]'))
        ok(!!k && !!name && k.y <= name.y + 8, "…on its name's line (the corner), not on the foot")
        /* (the sales demo 2026-12-01, a deliberate change) a bare glyph draws no border and no fill: the border's colour alone reads currentColor when its width is 0, so the rule is read as drawn — no border width, or a transparent one, and a transparent background */
        const border = await kb.evaluate((e) => { const c = getComputedStyle(e); return { color: c.borderTopColor, width: c.borderTopWidth, bg: c.backgroundColor } })
        ok((border.width === '0px' || /rgba\(0, 0, 0, 0\)|transparent/.test(border.color)) && /rgba\(0, 0, 0, 0\)|transparent/.test(border.bg), `…a bare glyph, not a purple square (${JSON.stringify(border)})`)
      } else ok(false, "a Hangout's chat cards")
      await shot(p, 'phb-h-qo-hangout-390')
      ok(await overflow(p) <= 1, 'no sideways scroll at 390')
      await c.close()
    })

    /* ── K · what lanes C and D found in these files (B13–B17) ── */
    await step("K · Quotes and Contracts, 390: a card's ⋮ bare at its corner, no inner chevron; a phone's Sort by in the ⋮; the to-do chips one rail", async () => {
      const { c, p } = await open('phone')
      for (const [tab, noun] of [['quotes', 'quotes'], ['contracts', 'contracts']]) {
        await go(p, `/leads/${OLIVIA}/${tab}`, 1400)
        const row = p.locator('[role="row"][data-kb-row]').first()
        if (await row.count()) {
          const kb = row.getByRole('button', { name: /^More actions for / })
          const color = await kb.evaluate((e) => getComputedStyle(e).color).catch(() => '')
          ok(!!color && color !== 'rgb(85, 0, 255)', `${tab}: the card's ⋮ in the ink, not purple (${color})`)
          const k = await box(kb), cb = await box(row)
          ok(!!k && !!cb && k.x + k.width >= cb.x + cb.width - 24 && k.y <= cb.y + 24, `${tab}: …at the card's top-right`)
          ok(await visibleCount(row.locator('[class*="cardChev"]')) === 0, `${tab}: no inner chevron (the card is the door)`)
        } else ok(false, `${tab}: Olivia's ${tab} on the tab`)
        await p.getByRole('button', { name: 'More options' }).nth(1).click(); await p.waitForTimeout(400)
        const radios = await p.locator(`[data-testid="${noun}-sort-menu"] [role="menuitemradio"]`).count()
        ok(radios >= 7, `${tab}: the ⋮ holds Sort by — the desk's heads, each way (${radios} rows)`)
        await shot(p, `phb-k-${tab}-sort-390`)
        await closeSheet(p)
      }
      await go(p, '/quotes', 1400)
      const todos = p.locator('[data-testid="quote-todos"]')
      if (await todos.count()) ok((await todos.evaluate((e) => getComputedStyle(e).flexWrap)) === 'nowrap', "Apps › Quotes: the to-do chips are one rail (they don't wrap)")
      await shot(p, 'phb-k-quotes-list-390')
      await c.close()
    })
    await step("K · a project, 390 (and 320): the identity says the client once; Ask on the toolbar's row; To-dos' tools one row at 320; Files › Google Drive", async () => {
      const { c, p } = await open('phone')
      await go(p, PROJECT, 1600)
      const client = (await p.locator('aside[aria-label="Project info"] p').first().textContent().catch(() => '')) ?? ''
      ok(!(await p.locator('aside[aria-label="Project info"] p').first().isVisible().catch(() => false)), `the project's identity block doesn't repeat the client's name (${client.trim()})`)
      await shot(p, 'phb-k-project-overview-390')
      await go(p, `${PROJECT}/questionnaire`, 1400)
      const ask = await box(p.locator('[data-testid="ask-client"]'))
      const lead = await box(p.locator('[data-testid="lead-questionnaire"] > :first-child > :first-child'))
      ok(sameRow(ask, lead), "Questionnaire: Ask on the view switch's row", JSON.stringify({ ask, lead }))
      await shot(p, 'phb-k-project-questionnaire-390')
      await go(p, `${PROJECT}/files`, 1400)
      await p.locator('[data-testid="files-phone-more"]').click(); await p.waitForTimeout(400)
      ok(await p.locator('[data-testid="files-phone-drive"]').isVisible().catch(() => false), "a project's Files: the ⋮ › From Google Drive")
      await closeSheet(p)
      await c.close()
      const n = await open('p320')
      await go(n.p, `${PROJECT}/tasks`, 1400)
      const s = await box(n.p.getByRole('button', { name: /^Search / }).first()), m = await box(n.p.locator('[data-testid="todo-more"]'))
      const f = await box(n.p.getByRole('button', { name: /^Filters/ }).first())
      ok(sameRow(s, m) && sameRow(s, f), "a project's To-dos at 320: search · Filters · ⋮ on one row", JSON.stringify({ s, f, m }))
      ok(await visibleCount(n.p.locator('[data-testid="todo-group"]')) === 0, '…and no Grouped by pill row')
      const v = await box(n.p.locator('[data-project-views] button').first())
      ok(!!v && !!s && (v.x + v.width <= s.x || v.y + v.height <= s.y), "…and none of them drawn over the view switch", JSON.stringify({ v, s }))
      await shot(n.p, 'phb-k-project-todos-320')
      await n.c.close()
    })

    /* ── I · 320 and a phone held sideways ── */
    await step('I · 320: no page scrolls sideways', async () => {
      const { c, p } = await open('p320')
      const routes = ['/dashboard', '/leads', `/leads/${KEVIN}`, `/leads/${KEVIN}/tasks`, `/leads/${KEVIN}/meetings`, `/leads/${KEVIN}/activity`, '/tasks', '/meetings', '/chat', '/tickets', '/leads/imports', '/qanvast-ops', '/qanvast-ops/reviews', '/qanvast-ops/credits', '/qanvast-ops/hangouts', HANGOUT, '/profile']
      for (const r of routes) { await go(p, r, 900); const o = await overflow(p); ok(o <= 1, `${r} at 320 (${o})`) }
      await go(p, '/leads', 1000); await shot(p, 'phb-i-leads-320')
      await go(p, '/dashboard', 1000)
      const needsHead = await box(p.locator('[data-card="needs"] h2').first()), needsMenu = await box(p.locator('[data-testid="menu-needs"]'))
      if (needsMenu) ok(!!needsHead && needsMenu.y < needsHead.y + needsHead.height, "a card's ⋮ keeps its title's line at 320", JSON.stringify({ needsHead, needsMenu }))
      await shot(p, 'phb-i-dashboard-320')
      await c.close()
    })
    await step('I · 844×390 (a phone held sideways): the cards keep their ⋮; nothing scrolls sideways', async () => {
      const { c, p } = await open('side')
      await go(p, '/leads', 1400)
      const cards = await p.locator('[data-lead-card]').count()
      if (cards) ok(await p.locator('[data-lead-card] [data-testid="lead-card-more"]').count() === cards, `every card's ⋮ held sideways (${cards})`)
      for (const r of ['/leads', '/dashboard', '/tasks', '/chat', '/meetings', '/leads/imports']) { await go(p, r, 900); const o = await overflow(p); ok(o <= 1, `${r} at 844×390 (${o})`) }
      await go(p, '/dashboard', 1000); await shot(p, 'phb-i-dashboard-844')
      await c.close()
    })

    /* ── J · the tablet and the desk as they were ── */
    await step('J · 768 (touch): the Dashboard verb beside the words; To-dos keep Grouped by in the toolbar', async () => {
      const { c, p } = await open('tab')
      await go(p, '/dashboard', 1400)
      const row = p.locator('[data-inbox-row]').filter({ has: p.locator('[data-row-actions] button') }).first()
      const verb = await box(row.locator('[data-row-actions] button')), title = await box(row.locator('[class*="__title"]'))
      ok(!!verb && !!title && verb.y < title.y + title.height, 'the verb on the words\' line at 768')
      await go(p, `/leads/${KEVIN}/tasks`, 1400)
      ok(await visibleCount(p.locator('[data-testid="todo-group"]')) === 1, 'Grouped by stays in the toolbar at 768')
      await c.close()
    })
    for (const vp of ['desk', 'desk1280']) {
      await step(`J · ${vp === 'desk' ? 1440 : 1280} (mouse): the desk as it was`, async () => {
        const { c, p } = await open(vp)
        await go(p, '/dashboard', 1400)
        const row = p.locator('[data-inbox-row]').filter({ has: p.locator('[data-row-actions] button') }).first()
        const verb = await box(row.locator('[data-row-actions] button')), title = await box(row.locator('[class*="__title"]'))
        ok(!!verb && !!title && verb.y < title.y + title.height && verb.x > title.x + title.width, 'the Dashboard verb at the row\'s end, beside the words')
        await go(p, '/leads', 1400)
        ok(await visibleCount(p.locator('[data-testid="lead-card-more"]')) === 0, 'no phone card on the desk')
        ok(await p.locator('[data-testid="lead-row-edit"]').count() > 0, "the table's rows keep Edit")
        await go(p, `/leads/${KEVIN}/tasks`, 1400)
        ok(await visibleCount(p.locator('[data-testid="todo-group"]')) === 1, 'To-dos keep "Grouped by" in the toolbar')
        await go(p, `/leads/${KEVIN}/meetings`, 1400)
        ok(await p.getByRole('heading', { name: 'All meetings' }).isVisible().catch(() => false), 'Meetings keep their title')
        await go(p, '/chat', 1400)
        const field = await box(p.getByRole('searchbox', { name: 'Search conversations' }).or(p.getByPlaceholder('Search messages')))
        const chip = await box(p.locator('[data-testid="chat-filters"] [role="radio"]').first())
        ok(!!field && !!chip && chip.y > field.y + field.height - 2, "Chat: the search box over the chips, as it was")
        await go(p, '/leads/imports', 1400)
        ok(await p.getByRole('button', { name: 'Download the template' }).isVisible().catch(() => false), 'Import history keeps Download the template in its header')
        await go(p, '/qanvast-ops/reviews', 1400)
        ok(await p.locator('[data-testid="qanvast-account-views"]').isVisible().catch(() => false) && !(await p.locator('[data-testid="qanvast-account-view-pill"]').count()), 'Reviews keep their view tabs')
        await go(p, '/qanvast-ops', 1400)
        ok(await visibleCount(p.getByRole('button', { name: 'Request leads' })) >= 1, 'Qanvast Ops keeps Request leads in its toolbar')
        if (vp === 'desk') { await go(p, '/dashboard', 1400); await shot(p, 'phb-j-dashboard-1440') }
        await c.close()
      })
    }
  } finally {
    await browser.close()
    putBack()
  }
  /* the DB as found */
  for (const [k, db] of Object.entries(DBS)) {
    if (!has(db)) continue
    const now = sq(db, "select (select count(*) from stage_logs) || '|' || (select count(*) from leads) || '|' || (select group_concat(id) from (select id from leads where seen_at is null order by id))")
    ok(now === before[k], `${k}: stage logs, leads and the unopened leads as found`, `${before[k]} → ${now}`)
    ok(sq(db, MARKS) === seenDash[k] && sq(db, 'select id from members where is_you = 1') === you[k], `${k}: the member and every Dashboard visit mark put back`)
  }
  if (errs.length) console.log('page errors:', [...new Set(errs)].slice(0, 6).join(' | '))
  ok(errs.length === 0, 'no page errors', String(errs.length))
  console.log(`\nph-b: ${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
