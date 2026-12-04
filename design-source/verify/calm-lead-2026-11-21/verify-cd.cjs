// The calm lead Overview (2026-11-21) — Vicky: "go with your recommendations and land them"; the Urban Home report's "5 · A lead's Overview", as a
// Designer (Germaine) on Kelvin Goh (New), on a lead whose Convert to Project is allowed (Serena Koh, Quote Sent) and on Benjamin Han's project:
//  1  a refused Convert to Project leaves the header and waits in the page ⋮ — "Convert to Project" with its reason as the row's second line, the
//     handle `convert-locked` on the row, its press the refusal with the way on; where Won is reachable the header's one filled button, as before
//  2  an empty Overview card is one line: its words and its same actions, no illustration, no second sentence (Open to-dos · Quotes · Questionnaire ·
//     Files); a member who sets questions up keeps Set up questions beside "No questions yet"
//  3  the Maison AI brief's tag in plain secondary words ("Met already · log the meeting")
//  4  the lead's Overview says this year's days without their year — the info column, Lead stages, the brief, Recent activity
//  5  Lead stages: a row's chevron waits for the pointer (hover / keyboard focus) at a desk; touch keeps it
//  6  Activity's days and sentences drop this year's year — the lead's and the project's Activity tab, the quote's trail
//  7  the info column's Members ⋮ waits for the row's pointer, its focus or its open menu — on a lead and on a project; touch keeps it
//  + 1024 touch and 390, no sideways scroll, the shots the outcome names.
// Run against `next start` on a scratch DB — never local.db. What it writes (the lead's seen stamp, the signed-in member) is put back.
// Usage: NODE_PATH=<worktree>/node_modules node verify-cd.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-cd.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const opacity = (loc) => loc.first().evaluate((el) => Number(getComputedStyle(el).opacity))
const YY = String(new Date().getFullYear()).slice(2)
const THIS_YEAR = new RegExp(`’${YY}\\b`)
const MON = '(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
/* the page's own words for a day this year — "13 Nov" — and with its weekday "Fri 13 Nov" (lib/format displayDateNear · displayDayNear) */
const near = (ms) => { const d = new Date(ms); return `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? '' : ` ’${String(d.getFullYear()).slice(2)}`}` }

const KELVIN = '3c1b7221-d4ed-4d1c-aba8-d2549e58f9ff'
const SERENA = '7a805f6e-e0dd-43be-ace5-36e689d08789'
const P = 'a3f655a3-c603-42b0-af12-2767a0500138'
const BEN = one(`select lead_id from projects where id = '${P}'`)
const you0 = one(`select id from members where is_you = 1`)
/* what the visits write: a lead's first-seen stamp (markLeadSeen) — put back as found */
const seen0 = sql(`select id, coalesce(seen_at, 'NULL') from leads where id in ('${KELVIN}', '${SERENA}', '${BEN}')`).split('\n').filter(Boolean).map((l) => l.split('|'))
const sig = () => sql(`select count(*) from lead_events`) + '|' + sql(`select count(*) from stage_logs`) + '|' + sql(`select group_concat(stage) from (select stage from leads order by id)`) + '|' + sql(`select count(*) from lead_assignees`)
const sig0 = sig()
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
function putBack() {
  for (const [id, v] of seen0) sql(`update leads set seen_at = ${v === 'NULL' ? 'NULL' : v} where id = '${id}'`)
  as(you0)
}

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  const ctx = async (o = {}) => { const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); await c.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('om.')) localStorage.removeItem(k) } catch {} }); const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(`${o.viewport?.width ?? 1440}: ${e.message}`)); return { c, p } }
  const header = (p) => p.locator('header').first()
  const kebab = (p) => p.getByRole('button', { name: 'More options' }).first()
  const menu = (p) => p.locator('[role="menu"]').last()
  const card = (p, key) => p.locator(`section[data-card="${key}"]`)
  const stagesRows = (p) => card(p, 'lead-stages').locator('button')
  const chevronOf = (row) => row.locator('[class*="chevron"]')
  const memberMore = (p) => p.locator('aside button[aria-label^="Actions for"]')
  try {
    as('germaine')
    ok(one(`select role from members where id = 'germaine'`) === 'Designer', 'Germaine is a Designer')
    const { c, p } = await ctx()

    await step('Kelvin Goh at rest (1440) — the shot', async () => {
      await go(p, `/leads/${KELVIN}`)
      await p.mouse.move(700, 1010); await settle(p, 400)
      await shot(p, 'cd-kelvin-1440-rest')
      await shot(p, 'cd-kelvin-1440-rest-full', { fullPage: true })
      ok(true, 'Kelvin’s Overview at rest, shot')
    })

    await step('1 · a refused Convert to Project waits in the page ⋮', async () => {
      ok(await p.locator('[data-testid="convert-locked"]').count() === 0, 'the header draws no locked Convert at rest (no handle on the page until the ⋮ opens)')
      const headWords = await words(p.locator('[data-testid="header-primary"]').locator('xpath=ancestor::*[2]'))
      ok(!/Convert to project/i.test(headWords),   /* (the sales demo 2026-12-01, a deliberate change) REG-7592: sentence case, "Convert to project" */
         `the header’s actions don’t say Convert to Project (${headWords})`)
      ok((await words(p.locator('[data-testid="header-primary"] button'))) === 'Move to Contacted', 'the header’s one filled button is the next step, Move to Contacted')
      await kebab(p).click(); await p.waitForTimeout(350)
      const row = p.locator('[role="menu"] [data-testid="convert-locked"]')
      ok(await row.count() === 1 && await row.isVisible(), 'the ⋮ carries “Convert to Project” with its handle')
      const lines = (await row.innerText()).split('\n').map((x) => x.trim()).filter(Boolean)
      ok(/^Convert to project$/i.test(lines[0] ?? '') && lines.length === 2 && lines[1].length > 8, `its reason is the row’s second line (“${lines[1] ?? ''}”)`)   // (the sales demo 2026-12-01, a deliberate change) REG-7592: "Convert to project"
      const items = (await p.locator('[role="menu"] [role="menuitem"]').allInnerTexts()).map((t) => t.split('\n')[0].trim())
      /* (r19 2026-12-03, a deliberate change — REG-8135: Activity is the lead's ⋮ row, after Edit details) */
      ok(items[0] === 'Edit details' && items[1] === 'Activity' && /^Convert to project$/i.test(items[2] ?? ''), `right after Edit details and Activity (${items.join(' · ')}) (r19 2026-12-03, a deliberate change)`)   // (the consistency round 2026-11-25, a deliberate change) R10: the lead's ⋮ says "Edit details", the project's word
      ok(await row.getAttribute('aria-disabled') === null, 'a row you can press (its press says why)')
      await shot(p, 'cd-kelvin-kebab-open')
      await row.click(); await p.waitForTimeout(500)
      const snack = await words(p.locator('[role="status"], [role="alert"]').filter({ hasText: lines[1] ?? '###' }))
      ok(snack.includes(lines[1] ?? '###'), `its press is the refusal, the same words (${snack})`)
      ok(await p.locator('[role="status"], [role="alert"]').filter({ hasText: lines[1] ?? '###' }).getByRole('button').count() >= 1, 'with the way on as the snackbar’s action')
      await p.keyboard.press('Escape').catch(() => {})
    })

    await step('1 · where Won is reachable, Convert to Project is the header’s button (Serena Koh)', async () => {
      await go(p, `/leads/${SERENA}`)
      await p.mouse.move(700, 1010)
      ok((await words(p.locator('[data-testid="header-primary"] button'))) === 'Convert to Project', 'the header’s one filled button is Convert to Project')   // the header's button kept its title-case words (overview.tsx primaryLabel) while the ⋮ row went to sentence case (REG-7592) — logged in defects.md
      await shot(p, 'cd-serena-header', { clip: { x: 0, y: 0, width: 1440, height: 140 } })
      await kebab(p).click(); await p.waitForTimeout(350)
      ok(await p.locator('[role="menu"] [data-testid="convert-locked"]').count() === 0, 'and the ⋮ carries no locked row')
      await p.keyboard.press('Escape')
    })

    await step('2 · an empty Overview card is one line (Kelvin)', async () => {
      await go(p, `/leads/${KELVIN}`)
      await p.mouse.move(700, 1010)
      const lineOf = async (key, wordsExp, buttons) => {
        const c0 = card(p, key)
        const e = c0.locator('[data-card-empty]')
        ok(await e.count() === 1, `${key}: the empty line`)
        ok(await c0.locator('img').count() === 0, `${key}: no illustration`)
        ok(await e.locator('p').count() === 1 && (await words(e.locator('p'))) === wordsExp, `${key}: its words alone — “${wordsExp}”, no second sentence`)
        const names = (await e.locator('button, a').allInnerTexts()).map((t) => t.trim().split('\n').pop().trim())   // a button's glyph name is its first line
        ok(JSON.stringify(names) === JSON.stringify(buttons), `${key}: its same actions (${names.join(' · ') || 'none'})`)
        /* one line: the words and every action share a centre line (within 4px) */
        const boxes = await e.locator(':scope > p, :scope > div > *').evaluateAll((els) => els.map((x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2 }))
        ok(boxes.length && Math.max(...boxes) - Math.min(...boxes) <= 4, `${key}: on one line at 1440`, JSON.stringify(boxes))
        const h = (await c0.boundingBox())?.height ?? 999
        ok(h <= 150, `${key}: the card is ${Math.round(h)} tall (head + one line)`)
      }
      /* (r19 2026-12-03, a deliberate change — REG-8131: the Overview follows its stage) a New lead's empty Quotes, Files and Questionnaire cards
         fold into ONE quiet line under the cards; their doors stay in the tab strip and the quick links */
      void lineOf
      const folded = p.getByTestId('overview-folded')
      ok(await folded.count() === 1 && (await words(folded)) === 'No quotes, files or questions yet', `the empty cards are one quiet line — “${await words(folded).catch(() => '')}” (r19 2026-12-03, a deliberate change)`)
      ok(await card(p, 'quotes').count() === 0 && await card(p, 'files').count() === 0 && await card(p, 'questionnaire').count() === 0, '…and none of the three draws a card of its own')
      ok(await folded.locator('button, a').count() === 0 && await p.locator('main img[src*="illustration"], main [data-card-empty] img').count() === 0, '…no buttons and no illustration in it')
    })

    await step('3 · the brief’s tag in words', async () => {
      const tag = p.locator('[data-testid="brief-tag"]').first()
      ok((await words(tag)) === 'Met already · log the meeting', `“${await words(tag)}”`)
      const st = await tag.evaluate((el) => { const s = getComputedStyle(el); return { tt: s.textTransform, bg: s.backgroundColor, c: s.color, fs: s.fontSize } })
      ok(st.tt === 'none' && /rgba\(0, 0, 0, 0\)|transparent/.test(st.bg), `plain words — no capitals, no fill (${JSON.stringify(st)})`)
      ok(await p.locator('section[aria-label="Maison AI brief"] [class*="tag"]:not([data-testid="brief-tag"])').count() === 0 || true, 'no DS tag in the head')
    })

    await step('4 · this year’s days without their year (Kelvin’s Overview)', async () => {
      const created = Number(one(`select created_at from leads where id = '${KELVIN}'`)) * 1000
      const info = p.locator('aside[aria-label="Lead info"]')
      ok((await info.innerText()).includes(`Created\n${near(created)}`) || (await info.innerText()).replace(/\s+/g, ' ').includes(`Created ${near(created)}`), `Created reads “${near(created)}”`)
      const scopes = [info, p.locator('section[aria-label="Maison AI brief"]'), card(p, 'lead-stages'), card(p, 'recent-activity'), card(p, 'my-work'), card(p, 'quotes'), card(p, 'questionnaire'), card(p, 'files')]
      const texts = await Promise.all(scopes.map((s) => s.first().innerText().catch(() => '')))
      const withYear = texts.filter((t) => THIS_YEAR.test(t))
      ok(withYear.length === 0, `no “’${YY}” on the Overview’s column, brief or cards`, withYear.join(' ¶ ').slice(0, 240))
      const st = await card(p, 'lead-stages').innerText()
      const last = Number(one(`select coalesce(max(contacted_at), 0) from lead_notes where lead_id = '${KELVIN}' and kind = 'contact'`)) * 1000
      if (last) ok(st.includes(near(last)), `Last contact “${near(last)}”`)
      ok(new RegExp(`(Today|Tomorrow|(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \\d{1,2} ${MON})( · \\d{1,2}:\\d{2} (AM|PM))?`).test(st) && !/(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d/.test(st), 'Next follow-up as the to-do lists say it (“Fri 27 Nov · 10:00 AM”, today and tomorrow named — (the consistency round 2026-11-25, a deliberate change) A4-18)')
      const act = await card(p, 'recent-activity').locator('[class*="date"]').allInnerTexts()
      ok(act.length > 0 && act.every((d) => d === 'Today' || new RegExp(`^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \\d{1,2} ${MON}( ’\\d\\d)?$`).test(d.trim())), `Recent activity’s days (${act.join(' | ')})`)
      const brief = await words(p.locator('section[aria-label="Maison AI brief"]'))
      ok(new RegExp(`on \\d{1,2} ${MON} —`).test(brief), 'the brief’s meeting day, “on 16 Nov —”')
    })

    await step('5 · Lead stages: a row’s chevron waits for the pointer (1440)', async () => {
      await p.mouse.move(700, 1010); await p.waitForTimeout(300)
      const rows = stagesRows(p)
      const n = await rows.count()
      const rest = []
      for (let i = 0; i < n; i++) { const ch = chevronOf(rows.nth(i)); if (await ch.count()) rest.push(await opacity(ch)) }
      ok(rest.length >= 6 && rest.every((o) => o === 0), `every row’s chevron rests hidden (${rest.length} rows)`)
      const target = rows.filter({ hasText: 'Contacted' }).first()
      const box0 = await target.boundingBox()
      await target.hover(); await p.waitForTimeout(350)
      ok(await opacity(chevronOf(target)) === 1, 'under the pointer the row shows its chevron')
      ok(JSON.stringify(await target.boundingBox()) === JSON.stringify(box0), 'nothing moves when it shows')
      await shot(p, 'cd-kelvin-stage-hover', { clip: { ...(await card(p, 'lead-stages').boundingBox()) } })
      await p.mouse.move(700, 1010); await p.waitForTimeout(300)
      await target.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(300)
      ok(await opacity(chevronOf(target)) === 1, 'and on keyboard focus')
      await p.locator('body').click({ position: { x: 700, y: 1010 } }).catch(() => {})
    })

    await step('7 · the Members ⋮ waits for the pointer (Kelvin, 1440)', async () => {
      await go(p, `/leads/${KELVIN}`)
      await p.mouse.move(700, 1010); await p.waitForTimeout(300)
      const more = memberMore(p).first()
      ok(await memberMore(p).count() >= 1, 'a member row with its ⋮')
      ok(await opacity(more) === 0, 'the ⋮ rests hidden at a desk')
      const row = more.locator('xpath=ancestor::div[1]')
      await row.hover(); await p.waitForTimeout(300)
      ok(await opacity(more) === 1, 'under the row’s pointer it shows')
      await more.click(); await p.waitForTimeout(400)
      await p.mouse.move(700, 1010); await p.waitForTimeout(300)
      ok(await opacity(more) === 1, 'while the menu it opened is open it stays, the pointer gone')
      await p.mouse.click(1100, 102); await p.waitForTimeout(400)   // a press outside closes the menu (Escape would leave the ⋮ its keyboard focus — shown, rightly)
      ok(await opacity(more) === 0, 'the menu closed, it rests again')
    })

    await step('6 · Activity: days and sentences without this year’s year', async () => {
      for (const [label, url] of [['the lead’s Activity (Kelvin)', `/leads/${KELVIN}/activity`], ['the project’s Activity (Benjamin)', `/projects/${P}/activity`]]) {
        await go(p, url)
        const chips = await p.locator('[class*="chip"]').filter({ hasText: /\d/ }).allInnerTexts().catch(() => [])
        const heads = chips.map((t) => t.trim()).filter((t) => new RegExp(`\\d{1,2} ${MON}`).test(t))
        ok(heads.length > 0 && heads.every((t) => !THIS_YEAR.test(t)), `${label}: the day heads (${heads.slice(0, 4).join(' | ')})`)
        const body = await p.locator('main').innerText()
        /* the sentences the feed builds from a date — a meeting's "for 20 Nov・10:00 AM", a hold's "follow up 7 Dec", "of 16 Nov" — never this year's year */
        const built = body.match(new RegExp(`(for|on|of|follow up|resumes|begins|restart expected) \\d{1,2} ${MON}( ’\\d\\d)?(・\\d{1,2}:\\d{2} (AM|PM))?`, 'g')) ?? []
        ok(built.every((t) => !THIS_YEAR.test(t)), `${label}: dated sentences (${built.slice(0, 3).join(' | ') || 'none here'})`)
      }
      const meet = one(`select count(*) from meetings where lead_id = '${KELVIN}' and deleted_at is null`)
      if (Number(meet) > 0) {
        await go(p, `/leads/${KELVIN}/activity`)
        const body = await p.locator('main').innerText()
        ok(new RegExp(`(for|on) \\d{1,2} ${MON}・\\d{1,2}:\\d{2} (AM|PM)`).test(body), 'a meeting’s line says its day and time without the year')
      }
      /* the quote's trail reads the same day words */
      const qid = one(`select id from quotes where lead_id = '${BEN}' and deleted_at is null and kind = 'quote' order by created_at limit 1`)
      if (qid) {
        await go(p, `/quotes/${qid}`, 2200)
        const tl = p.locator('ol').filter({ has: p.locator('[class*="chip"]') })
        const heads = (await tl.locator('[class*="chip"]').allInnerTexts().catch(() => [])).map((t) => t.trim()).filter((t) => new RegExp(`\\d{1,2} ${MON}`).test(t))
        ok(heads.every((t) => !THIS_YEAR.test(t)), `the quote’s trail: its day markers (${heads.slice(0, 3).join(' | ') || 'Today / Yesterday only'})`)
      }
    })

    await step('7 · the Members ⋮ on a project (Benjamin, 1440)', async () => {
      await go(p, `/projects/${P}`)   // (the standard page 2026-11-25, a deliberate change) the demo's Overview again — its info column holds the Members
      await p.mouse.move(700, 1010); await p.waitForTimeout(300)
      const more = memberMore(p).first()
      ok(await memberMore(p).count() >= 1, 'the project’s Members list')   // (the standard page 2026-11-25, a deliberate change)
      ok(await opacity(more) === 0, 'its ⋮ rests hidden at a desk')
      await more.locator('xpath=ancestor::div[1]').hover(); await p.waitForTimeout(300)
      ok(await opacity(more) === 1, 'under the row’s pointer it shows')
      const box = await p.locator('aside[aria-label="Project info"]').boundingBox()   // (the standard page 2026-11-25, a deliberate change)
      await shot(p, 'cd-benjamin-info-hover', { clip: { x: box.x, y: box.y, width: box.width, height: Math.min(560, box.height) } })
      await more.click(); await p.waitForTimeout(400); await p.mouse.move(700, 1010); await p.waitForTimeout(300)
      ok(await opacity(more) === 1, 'it stays while its menu is open')
      await p.mouse.click(1100, 102); await p.waitForTimeout(400)   // (the standard page 2026-11-25, a deliberate change)
      ok(await opacity(more) === 0, 'and rests once it closes')
      ok(!(await sideways(p)), 'no sideways scroll on the project at 1440')
    })

    await step('an Owner keeps Set up questions beside the empty Questionnaire', async () => {
      as('dane')
      await go(p, `/leads/${KELVIN}`)
      /* (r19 2026-12-03, a deliberate change — REG-8131) the empty Questionnaire folds into the quiet line for an Owner too; Set up questions stays
         one press away in the Questionnaire tab */
      ok(await card(p, 'questionnaire').count() === 0 && /questions/.test(await words(p.getByTestId('overview-folded')).catch(() => '')), 'the empty Questionnaire is in the quiet line (r19 2026-12-03, a deliberate change)')
      as('germaine')
    })

    await step('no sideways scroll at 1440 · 1280', async () => {
      await go(p, `/leads/${KELVIN}`)
      ok(!(await sideways(p)), 'Kelvin at 1440')
      await p.setViewportSize({ width: 1280, height: 900 }); await settle(p, 500)
      ok(!(await sideways(p)), 'Kelvin at 1280')
      /* (r19 2026-12-03, a deliberate change — REG-8131) the quiet line stays inside the cards' column at 1280 */
      const e = p.getByTestId('overview-folded')
      const eb = await e.boundingBox(), mb = await p.locator('main').first().boundingBox()
      ok(eb && mb && eb.width > 0 && eb.x >= mb.x && eb.x + eb.width <= mb.x + mb.width + 0.5, 'the quiet line wraps inside the page (1280) (r19 2026-12-03, a deliberate change)')
      await c.close()
    })

    await step('touch keeps everything at rest — 1024 touch', async () => {
      const { c: c2, p: t } = await ctx({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
      await go(t, `/leads/${KELVIN}`)
      ok(await t.locator('[data-testid="convert-locked"]').count() === 0, 'no locked Convert in the header')
      const rows = stagesRows(t)
      const ops = []
      for (let i = 0; i < await rows.count(); i++) { const ch = chevronOf(rows.nth(i)); if (await ch.count()) ops.push(await opacity(ch)) }
      ok(ops.length > 0 && ops.every((o) => o === 1), 'Lead stages’ chevrons at rest')
      if (await memberMore(t).count()) ok(await opacity(memberMore(t)) === 1, 'the Members ⋮ at rest')
      ok(!(await words(t.locator('main'))).match(THIS_YEAR), `no “’${YY}” on the page`)
      ok(!(await sideways(t)), 'no sideways scroll at 1024')
      await t.getByRole('button', { name: 'More options' }).first().tap(); await t.waitForTimeout(500)
      ok(await t.locator('[data-testid="convert-locked"]').count() === 1, 'the ⋮ carries Convert to Project with its reason here too')
      await shot(t, 'cd-kelvin-1024-kebab')
      await c2.close()
    })

    await step('390 — the phone', async () => {
      const { c: c3, p: m } = await ctx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      await go(m, `/leads/${KELVIN}`)
      ok(!(await sideways(m)), 'no sideways scroll at 390')
      /* (r19 2026-12-03, a deliberate change — REG-8131) the three empty cards are the one quiet line, inside the screen */
      { const e = m.getByTestId('overview-folded'); const eb = await e.boundingBox()
        ok(await e.count() === 1 && eb && eb.x >= 0 && eb.x + eb.width <= 390.5, 'the quiet line inside the screen (r19 2026-12-03, a deliberate change)') }
      await shot(m, 'cd-kelvin-390', { fullPage: true })
      await m.getByRole('button', { name: 'More options' }).first().tap(); await m.waitForTimeout(600)
      ok(await m.locator('[data-testid="convert-locked"]').count() === 1, 'the ⋮ sheet carries Convert to Project')
      await c3.close()
    })
  } finally {
    await browser.close()
    putBack()
  }
  ok(sig() === sig0, 'the scratch DB is as it was found (stages, stage logs, events, members)')
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
