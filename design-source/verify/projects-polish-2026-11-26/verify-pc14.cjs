// The Projects polish (2026-11-26) — round 14, lane C: Client · Design · Files & notes. Vicky: "I don't want any such issues now since it is in the
// hands of studios". One block per rule, each asserting it as built (both studios where the page differs):
//  T1 · one toolbar grammar on a project's views (R8 · R9): which records is the house "Show: X ▾" pill IN the toolbar, before the search / Filters —
//       Updates, Issues, Meetings, Choices' "Grouped by" — never a row of its own under it; on a phone the pill takes a line of its own
//  T2 · the row ends with its create: + New meeting ▾ · + New file ▾ · + New note ▾ after the search (and the columns / view), + New plan after the
//       download, the ⋮ last; (round 15 2026-11-27, a deliberate change) a lead's tab ends with its create too
//  T3 · Meetings: no purple to-do toggle — "Needs notes · n" is a row of the Show pill's menu, and picking it narrows the list
//  T4 · Notes & logs: a chip for every kind the list holds (Meeting log beside Contact log), each chip naming only its kind; a meeting log's row says
//       its remarks or "No notes yet", and where it happened is the pane's Where — the pane no longer repeats the row word for word
//  T5 · the project's meetings table fits its frame at 1440 and 1280 with nothing cut (Where, Status); the row's ⋮ doesn't say Open again beside
//       the row's Open
//  T6 · touch and phone sizes: an issue card's words at 14 under a finger (whose turn it is was 10), a conversation's "read this on their page" at
//       14, the composer's box at 16 on a phone; on a phone a project's Issues create and All conversations are glyphs
//  T7 · the house field in the New issue and Write up dialogs (no DS TextArea grip)
// Run against `next start` on a scratch copy of the demo DB (+ <db>.studios/ for Urban Home) — never local.db. It writes nothing.
// Usage: NODE_PATH=<repo>/node_modules node verify-pc14.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-pc14.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more).slice(0, 900)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 600) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const one = (q) => sql(q).split('\n')[0] ?? ''

const BEN = one(`select id from projects where number = 'P-2026-002' and deleted_at is null limit 1`)
const KEVIN = one(`select id from leads where name = 'Kevin Ng' and deleted_at is null limit 1`)
const P = (t) => `/projects/${BEN}/${t}`
const DESK = { viewport: { width: 1440, height: 1024 } }
const DESK1280 = { viewport: { width: 1280, height: 800 } }
const TABLET = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }

/** a box's left / top / bottom, or null */
const box = async (loc) => { const n = await loc.count(); if (!n) return null; const b = await loc.first().boundingBox(); return b }
/** two boxes on one line: their vertical centres within 6px */
const sameLine = (a, b) => !!a && !!b && Math.abs((a.y + a.height / 2) - (b.y + b.height / 2)) <= 6
/** the toolbar row's search box (the folded glyph on a touch width) */
/** each listed note's title (its own `__title` class, not the block that holds its second line) */
const noteTitles = (page) => page.getByTestId('note-item').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('*')].find((x) => [...x.classList].some((c) => /__title$/.test(c)))?.textContent?.trim() ?? ''))
const searchOf = (page) => page.locator('[class*="toolbar-search-module"]:visible').first()   // the box at a desk, its folded glyph under a finger

;(async () => {
  if (!BEN || !KEVIN) { console.log('  ✗ the demo records are missing', { BEN, KEVIN }); process.exit(1) }
  /* (round 15's closing run 2026-11-28, a deliberate change) Meetings' "Show: All ▾" pill stands only while a meeting waits on the studio (a planned
     meeting already past = Needs notes); the demo's site visit is past or not by the hour, so the probe seeds one past meeting on Benjamin's lead
     on its own scratch copy and removes it before it ends — the toolbar checks read the same state at any hour */
  const BEN_LEAD = one(`select lead_id from projects where id = '${BEN}'`)
  const SEEDED = 'pc14-probe-meeting'
  /* …in both studios' databases: Urban Home Design is its own file beside the demo's (<db>.studios/urban-home.db, a copy of the demo's records) */
  const UH_DB = `${DB}.studios/urban-home.db`
  const dbs = [DB, ...(require('fs').existsSync(UH_DB) ? [UH_DB] : [])]
  const sqlIn = (db, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`).toString().trim()
  for (const db of dbs) if (sqlIn(db, `select count(*) from meetings m where m.lead_id = '${BEN_LEAD}' and m.status = 'planned' and m.deleted_at is null and m.starts_at < ${Date.now()}`) === '0')
    sqlIn(db, `insert into meetings (id, lead_id, aim, where_kind, starts_at, status, member_ids, created_by, created_at) values ('${SEEDED}', '${BEN_LEAD}', 'follow_up', 'In person', ${Date.now() - 3 * 3600e3}, 'planned', '["dane"]', 'dane', ${Date.now()})`)
  const browser = await chromium.launch()
  const ctx = async (opts, studio = 'demo') => {
    const c = await browser.newContext({ ...opts, reducedMotion: 'reduce' })
    if (studio === 'uh') await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    return c
  }

  for (const studio of ['demo', 'uh']) {
    const c = await ctx(DESK, studio)
    const page = await c.newPage()

    await step(`T1 · ${studio} · Updates: the Show pill is the toolbar's, before the search`, async () => {
      await go(page, P('updates'))
      const pill = await box(page.getByTestId('update-chips'))
      const search = await box(searchOf(page))
      const post = await box(page.getByTestId('updates-post'))
      ok(sameLine(pill, search) && sameLine(search, post), 'the pill, the search and + New update stand on one line', { pill, search, post })
      ok(!!pill && !!search && pill.x < search.x && search.x < post.x, 'in R8\'s order: Show ▾ · search · + New update')
      await shot(page, `t1-${studio}-updates-1440`)
    })

    await step(`T1 · ${studio} · Issues: Show: Open ▾ before Filters, + New issue last`, async () => {
      await go(page, P('tickets'))
      const pill = await box(page.getByTestId('ticket-scope'))
      const filters = await box(page.getByTestId('tickets-filter-open'))
      const add = await box(page.getByTestId('new-ticket'))
      ok(sameLine(pill, filters) && sameLine(filters, add) && pill.x < filters.x && filters.x < add.x, 'Show ▾ · Filters · + New issue on the toolbar\'s line', { pill, filters, add })
    })

    await step(`T1 · ${studio} · Choices: "Grouped by: Room ▾" before the search`, async () => {
      await go(page, P('choices'))
      const pill = await box(page.getByTestId('choices-group'))
      const search = await box(searchOf(page))
      const add = await box(page.getByTestId('choices-add'))
      ok(sameLine(pill, search) && pill.x < search.x && search.x < add.x, 'Grouped by ▾ · search · + New choice on one line', { pill, search, add })
      await shot(page, `t1-${studio}-choices-1440`)
    })

    await step(`T2 · T3 · ${studio} · Meetings: Show: All ▾ · search · columns · + New meeting ▾ · ⋮`, async () => {
      await go(page, P('meetings'))
      ok(await page.locator('[data-tone="attention"]').count() === 0, 'no purple to-do toggle in the toolbar')
      const pill = await box(page.getByTestId('meetings-show-pill'))
      const search = await box(searchOf(page))
      const add = await box(page.getByTestId('meetings-new'))
      const more = await box(page.getByRole('button', { name: 'More options' }).last())
      ok(!!pill && sameLine(pill, add) && pill.x < search.x && search.x < add.x && add.x < more.x, 'the toolbar reads Show ▾ · search · … · + New meeting ▾ · ⋮', { pill, search, add, more })
      ok(await page.getByTestId('meetings-new').locator('.msr, .mso, [class*="icon"]').count() >= 2, '+ New meeting ▾ wears the + and the chevron')
      await page.getByTestId('meetings-show-pill').locator('button').click(); await page.waitForTimeout(400)
      const needs = page.getByRole('menuitemradio', { name: /^Needs notes · \d+$/ })
      ok(await needs.isVisible(), 'the to-do is a row of the Show menu, counted: Needs notes · n')
      await needs.click(); await settle(page, 500)
      const rows = page.getByTestId('meeting-row')
      const statuses = await page.getByTestId('meeting-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-status')))
      ok(await rows.count() >= 1 && await page.getByTestId('meetings-show-pill').locator('button').innerText().then((t) => /Needs notes/.test(t)), 'picking it narrows the list and the pill says so', statuses)
      await shot(page, `t3-${studio}-meetings-needs-notes`)
    })

    await step(`T2 · ${studio} · Files and Notes & logs end with their create; the floor plan's + New plan after the download`, async () => {
      await go(page, P('files'))
      const search = await box(searchOf(page))
      const add = await box(page.locator('[data-kb="create"]'))
      ok(!!search && !!add && search.x < add.x && sameLine(search, add), 'Files: + New file ▾ after the search', { search, add })
      ok(/New file/.test(await page.locator('[data-kb="create"]').first().innerText()) && await page.locator('[data-kb="create"]').first().locator('.msr, .mso, [class*="icon"]').count() >= 2, 'it wears the + and the chevron')
      await go(page, P('notes'))
      const s2 = await box(searchOf(page)), a2 = await box(page.locator('[data-kb="create"]'))
      ok(!!s2 && !!a2 && s2.x < a2.x && sameLine(s2, a2), 'Notes & logs: + New note ▾ after the search', { s2, a2 })
      await go(page, P('floor-plan'))
      const dl = await box(page.getByTestId('plan-export')), np = await box(page.getByTestId('plan-add'))
      ok(!!dl && !!np && dl.x < np.x, 'Floor plan: Download · + New plan · ⋮', { dl, np })
    })

    await step(`T4 · ${studio} · Notes & logs: a chip for each kind; a meeting log's pane says what the row doesn't`, async () => {
      await go(page, P('notes'))
      const chips = (await page.locator('[role="radiogroup"][aria-label="Filter notes"] [role="radio"]').allInnerTexts()).map((t) => t.split('\n').pop().trim())   // the words after the icon's ligature
      ok(chips.join('|') === 'All|Notes|Contact log|Meeting log', 'All · Notes · Contact log · Meeting log', chips)
      await page.getByRole('radio', { name: 'Meeting log' }).click(); await page.waitForTimeout(400)
      const titles = await noteTitles(page)
      ok(titles.length >= 1 && titles.every((t) => t === 'Meeting log'), 'Meeting log holds the meeting logs alone', titles)
      await page.getByRole('radio', { name: 'Contact log' }).click(); await page.waitForTimeout(400)
      const contact = await noteTitles(page)
      ok(contact.length >= 1 && contact.every((t) => t !== 'Meeting log'), 'Contact log no longer holds a meeting log', contact)
      await page.getByRole('radio', { name: 'All' }).click(); await page.waitForTimeout(400)
      const meeting = page.getByTestId('note-item').filter({ hasText: 'Meeting log' }).first()
      await meeting.locator('button').first().click(); await page.waitForTimeout(600)
      const rowWords = (await meeting.innerText()).split('\n').map((x) => x.trim()).filter(Boolean)
      const pane = page.getByTestId('contact-editor')
      const where = (await pane.innerText()).includes('Where')
      const placeInRow = rowWords.includes('In person')
      /* (the sales demo 2026-12-01, a deliberate change) the demo's meetings carry their remarks now — the row says them; a meeting with none says "No notes yet". The rule is the same: one or the other, read from the meeting's record, and where it happened is the pane's Where alone */
      const remarks = sql(`select notes from meetings where lead_id = (select lead_id from projects where id = '${BEN}') and notes <> ''`).split('\n').map((n) => n.replace(/\s+/g, ' ').trim()).filter(Boolean)
      const says = rowWords.includes('No notes yet') || rowWords.some((w) => w.length > 8 && remarks.some((n) => n.startsWith(w.replace(/…$/, '').trim())))
      ok(where && !placeInRow && says, 'the row says its remarks, or "No notes yet"; where it happened is the pane\'s Where alone', rowWords)
      await shot(page, `t4-${studio}-notes-meeting-log`)
    })

    await step(`T5 · ${studio} · the project's meetings table fits 1440 with nothing cut; the ⋮ doesn't repeat Open`, async () => {
      await go(page, P('meetings'))
      const m = await page.getByTestId('meetings-table').evaluate((t) => {
        const cut = []
        for (const el of t.querySelectorAll('[role="cell"] *')) { if (el.children.length) continue; if (el.closest('[data-col="title"]')) continue; if (el.scrollWidth > el.clientWidth + 1) cut.push(`${el.closest('[data-col]')?.dataset.col}: ${el.textContent}`) }
        return { client: t.clientWidth, scroll: t.scrollWidth, cut }
      })
      ok(m.scroll <= m.client + 1 && m.cut.length === 0, 'fits, and Where / Status read whole', m)
      const row = page.getByTestId('meeting-row').first()
      await row.hover(); await row.locator('button[aria-haspopup="menu"]').click({ force: true }); await page.waitForTimeout(400)
      const items = await page.getByRole('menuitem').allInnerTexts()
      ok(!items.some((t) => /^(Open|Open the summary|Rejoin the meeting)$/.test(t.trim())), 'the row\'s Open stands beside the ⋮ — the menu doesn\'t say it again', items)
      await page.keyboard.press('Escape')
    })

    await step(`T7 · ${studio} · the house field in New issue and Write up a meeting`, async () => {
      await go(page, P('tickets'))
      await page.getByTestId('new-ticket').click(); await page.waitForTimeout(600)
      const ta = page.getByRole('dialog').getByRole('textbox', { name: 'What happened' })
      ok(await ta.count() === 1 && await ta.evaluate((e) => getComputedStyle(e).resize) === 'none', 'What happened: the house field, no resize grip')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      await go(page, P('meetings'))
      await page.getByTestId('meetings-new').click(); await page.waitForTimeout(300)
      await page.getByText('Write up a meeting').click(); await page.waitForTimeout(700)
      const notes = page.getByTestId('writeup-notes').locator('textarea')
      ok(await notes.count() === 1 && await notes.evaluate((e) => getComputedStyle(e).resize) === 'none', 'What was said: the house field, no resize grip')
      await page.keyboard.press('Escape')
    })
    await c.close()
  }

  await step('T5 · 1280: the project\'s meetings table still fits', async () => {
    const c = await ctx(DESK1280); const page = await c.newPage()
    await go(page, P('meetings'))
    const m = await page.getByTestId('meetings-table').evaluate((t) => ({ client: t.clientWidth, scroll: t.scrollWidth }))
    ok(m.scroll <= m.client + 1, 'no sideways scroll, no band at rest', m)
    await c.close()
  })

  await step('T2 · (round 15 2026-11-27, a deliberate change — call 9) the lead ends with its create too: + New … ▾ after the search on Files, Notes & logs and Meetings', async () => {
    const c = await ctx(DESK); const page = await c.newPage()
    for (const t of ['files', 'notes', 'meetings']) {
      await go(page, `/leads/${KEVIN}/${t}`)
      const search = await box(searchOf(page)), add = await box(page.locator('[data-kb="create"]'))
      ok(!!search && !!add && add.x > search.x, `${t}: + New ▾ after the search on a lead (round 15 2026-11-27, a deliberate change)`, { search, add })
    }
    await c.close()
  })

  await step('T6 · touch: an issue card at 14, the conversation\'s line at 14 (768 upright)', async () => {
    const c = await ctx(TABLET); const page = await c.newPage()
    await go(page, P('tickets'))
    const sizes = await page.getByTestId('ticket-card').first().evaluate((card) => [...card.querySelectorAll('p, span')].filter((e) => e.children.length === 0 && e.textContent.trim() && !e.closest('[class*="meta-chip"]') && !e.closest('[class*="avatar"]')).map((e) => [e.textContent.trim().slice(0, 30), parseFloat(getComputedStyle(e).fontSize)]))
    ok(sizes.length > 0 && sizes.every(([, s]) => s >= 14), 'every word on the card at 14 or more', sizes)
    await go(page, P('messages'))
    const hint = await page.locator('[class*="thread-module"][class*="hint"]').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize)).catch(() => 0)
    ok(hint >= 14, '"… read this on their page" at 14', hint)
    await c.close()
  })

  await step('T1 · T6 · a phone: the pills a line of their own, the creates and All conversations glyphs, the box at 16', async () => {
    const c = await ctx(PHONE); const page = await c.newPage()
    await go(page, P('updates'))
    const pill = await box(page.getByTestId('update-chips')), add = await box(page.getByTestId('updates-post'))
    ok(!!pill && !!add && pill.y > add.y + 20, 'Updates: Show ▾ under the title and the glyphs', { pill, add })
    await shot(page, 't1-phone-updates')
    await go(page, P('tickets'))
    const t = await box(page.getByTestId('new-ticket'))
    ok(!!t && t.width <= 48, 'Issues: + New issue is the glyph on a phone', t)
    await go(page, P('meetings'))
    const mp = await box(page.getByTestId('meetings-show-pill')), mm = await box(page.getByRole('button', { name: 'More options' }).last())
    ok(sameLine(mp, mm) && mp.x < mm.x, 'Meetings: Show ▾ and the list\'s ⋮ share the second line', { mp, mm })
    await shot(page, 't1-phone-meetings')
    await go(page, P('messages'))
    const all = await box(page.getByTestId('messages-all'))
    ok(!!all && all.width <= 48, 'Messages: All conversations is its glyph on a phone', all)
    const fs16 = await page.getByTestId('project-conversation').locator('textarea').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize)).catch(() => 0)
    ok(fs16 >= 16, 'the composer\'s box at 16 — no zoom on focus', fs16)
    await go(page, P('notes'))
    const rail = await page.locator('[role="radiogroup"][aria-label="Filter notes"]').evaluate((g) => { const r = g.closest('[role="group"]'); return r ? { scroll: r.scrollWidth, client: r.clientWidth, overflowX: getComputedStyle(r).overflowX } : null })
    ok(!!rail && rail.overflowX === 'auto', 'Notes & logs: the four chips ride the house rail on a phone (they scroll, never run out of the card)', rail)
    await shot(page, 't4-phone-notes')
    await c.close()
  })

  for (const db of dbs) sqlIn(db, `delete from meetings where id = '${SEEDED}'`)   // leaves both scratch copies as found
  await browser.close()
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
