// The consistency round (2026-11-25) — lane F2: the project's tab bodies say each thing once, in one vocabulary, with one look. Vicky: "I noticed a
// lot of UI inconsistency and repeats again — can you please fix all of them without any issues". As Dane (Owner) unless said:
//  1  Schedule: Ryan's summary keeps its headline and progress line and never re-lists Painting or the plumber; Benjamin's says "7 days later" in
//     digits and no "4 changes to share" (the toolbar's Share is the door); a phone's folded line never reads "On track" under a moved handover,
//     opened it shows the headline and progress line only; Shalini (completed) says one handover date, the completion's, with no "Every milestone
//     is done" and no "· completed …"; Aisha (on hold) — her running milestone reads "Paused", nobody "on site", and its Mark done is in its ⋮
//  2  Payments: no "Payments" title under the tab; Needs your attention is the tops' card — one verb a row, the rest in its ⋮, money as "S$ 7,630";
//     a record the card lists rests its verb in its own row's ⋮ (Benjamin's Record a payment is said once in the body)
//  3  Updates: the review band's Approve is a text button; Marcus's empty Updates and Choices draw their first action outlined
//  5  Filters: "Show: X ▾" on Compliance, Issues, Client payments and Costs; "Grouped by: X ▾" on Choices
//  6  Row tools wait for the pointer: a Client payments row's ⋮ and a Compliance row's ⋮ are hidden at rest, shown on hover
//  7  Purple only for the action: Choices' bands and Payments' row names in ink
//  9  The display switch reads "Rows · Bars" (a tablet held sideways); the ruler's week labels never touch each other or today's line
// 15  Words: no this-year year on Updates, Choices, Payments, Compliance, the handover bar; "late" not "overdue" on Payments; "—" not "--"
// Fails on the base (round 9): every one of the above as it was. Read-only — the signed-in member is put back at the end.
// (the standard page 2026-11-25, a deliberate change) read on the demo, OpenMaison's standard page again: its Schedule's summary keeps the headline
// and draws no progress line (the Overview's Progress card says it), and Updates keeps its own Invite (the With card is the Overview's).
// Usage: NODE_PATH=<worktree>/node_modules node verify-cf2.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-cf2.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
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
const go = async (page, url, ms = 1600) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const THIS_YEAR = `’${String(new Date().getFullYear()).slice(2)}`

const PROJECT = (n) => one(`select id from projects where number = '${n}'`)
const RYAN = PROJECT('P-2026-001'), BEN = PROJECT('P-2026-002'), AISHA = PROJECT('P-2026-003'), MARCUS = PROJECT('P-2026-004'), SHALINI = PROJECT('P-2025-001')
const you0 = one(`select id from members where is_you = 1`)
const setYou = (id) => sql(`update members set is_you = (id = '${id}')`)
const completedLabel = (() => { const at = Number(one(`select completed_at from projects where id = '${SHALINI}'`)); const ms = at > 1e12 ? at : at * 1000; const d = new Date(ms + (480 + new Date(ms).getTimezoneOffset()) * 60_000);   /* (Vicky's fixes 2026-11-26, a deliberate change — one clock) the day it was handed over, in Singapore */ return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]} ${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]}` })()

/** The main body's words (the project page's tab body, the frame's header and tab row left out). */
const body = (page) => page.evaluate(() => { const m = document.querySelector('main') ?? document.body; return (m.innerText || '').replace(/\s+/g, ' ') })
/** Whether a button paints a fill (a filled button) — its computed background isn't transparent. */
const filled = (loc) => loc.first().evaluate((el) => { const b = getComputedStyle(el).backgroundColor; return !(b === 'transparent' || b === 'rgba(0, 0, 0, 0)') })
const opacityOf = (loc) => loc.first().evaluate((el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o })
const colourOf = (loc) => loc.first().evaluate((el) => getComputedStyle(el).color)

;(async () => {
  const browser = await chromium.launch()
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const page = await desk.newPage()
  try {
    const ink = await (async () => { await go(page, `/projects/${RYAN}/schedule`); return page.evaluate(() => { const s = document.createElement('span'); s.style.color = 'var(--om-color-on-surface-default)'; document.body.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c }) })()
    const primary = await page.evaluate(() => { const s = document.createElement('span'); s.style.color = 'var(--om-color-primary-default)'; document.body.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c })

    await step('1 · Ryan: the summary keeps its headline and progress line; it never re-lists a row', async () => {
      const sum = await words(page.locator('[data-testid="schedule-summary"]'))
      ok(/overdue|Handover|handover/.test(sum), 'the headline stays', sum.slice(0, 120))   // (Overdue again 2026-11-25, a deliberate change)
      ok(!/is blocked|waiting on the plumber|should have started|is under way|starts (Mon|Tue|Wed|Thu|Fri|Sat|Sun)/.test(sum), 'no sentence re-lists a blocked, late, running or coming milestone', sum.slice(0, 260))
      ok(!/In progress for/.test(sum) && (await page.locator('[data-testid="schedule-progress"]').count()) === 0, 'the standard page: no progress line on the Schedule — the Overview’s Progress card says it (the standard page 2026-11-25, a deliberate change)', sum.slice(0, 160))
      ok(!/to end it (Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d+ \w+ · was to start/.test(await body(page)), 'a Needs caption never restates its title’s date')
      const weeks = await page.locator('[data-testid="scale-week"]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width } }).filter((b) => b.w > 0))
      const todayX = await page.locator('[data-scale] [class*="today"]').first().evaluate((el) => el.getBoundingClientRect().left).catch(() => null)
      const sorted = [...weeks].sort((a, b) => a.l - b.l)
      ok(sorted.length > 2 && sorted.every((b, i) => i === 0 || b.l >= sorted[i - 1].r - 1), 'the ruler’s week labels never touch each other', JSON.stringify(sorted.slice(0, 6)))
      ok(todayX !== null && sorted.every((b) => !(todayX > b.l + 2 && todayX < b.r - 2)), 'today’s line crosses no week label', String(todayX))
      const legend = await words(page.locator('[data-testid="schedule-legend"]'))
      ok(/Done/.test(legend) && /In progress/.test(legend) && /Overdue/.test(legend) && (await page.locator('[data-testid="schedule-legend-key"]').count()) >= 4, 'the foot carries Projects › Timeline’s swatch key, then its sentence', legend.slice(0, 120))   // (Overdue again 2026-11-25, a deliberate change)
      await shot(page, 'cf2-01-ryan-schedule', { fullPage: true })
      await go(page, `/projects/${RYAN}`)
      ok((await page.locator('[data-testid="project-overview"] [data-card="progress"]').count()) === 1, '…the Overview carries the Progress card (the standard page 2026-11-25, a deliberate change)')
    })

    await step('1 · Benjamin: digits, and no "changes to share" in the summary', async () => {
      await go(page, `/projects/${BEN}/schedule`)
      const sum = await words(page.locator('[data-testid="schedule-summary"]'))
      ok(!/changes? to share/.test(sum), 'no "n changes to share" in the summary (the toolbar’s Share is the door)', sum.slice(0, 220))
      ok(!/\b(one|two|three|four|five|six|seven|eight|nine|ten) days\b/.test(sum), 'numbers as digits', sum.slice(0, 160))
      ok((await page.locator('[data-testid="schedule-share"]').count()) === 1, 'the toolbar’s Share stays')
      ok(!/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),/.test(await body(page)), 'no weekday comma on the Schedule')
    })

    await step('1 · Shalini (completed): one handover date, no repeats', async () => {
      await go(page, `/projects/${SHALINI}/schedule`)
      const sum = await words(page.locator('[data-testid="schedule-summary"]'))
      ok(sum.includes(`Handed over on ${completedLabel}`), `the headline says the completion’s day (${completedLabel})`, sum.slice(0, 160))
      ok(!/Every milestone is done/.test(sum) && !/· completed /.test(sum), 'no “Every milestone is done”, no “· completed …”', sum.slice(0, 200))
      const bar = await words(page.locator('[data-testid="handover-bar"]'))
      ok(bar && !bar.includes(THIS_YEAR), 'the handover bar’s date without this year’s year', bar.slice(0, 80))
      await shot(page, 'cf2-02-shalini-schedule')
    })

    await step('1 · Aisha (on hold): her running milestone reads Paused, its Mark done in its ⋮', async () => {
      await go(page, `/projects/${AISHA}/schedule`)
      const running = page.locator('[data-kb-row][data-kb-id]').filter({ has: page.locator('[data-s="in_progress"]') })
      const line = await words(running)
      ok(/^.*Paused/.test(line) && !/on site/.test(line), 'the running row reads Paused — nobody on site', line.slice(0, 160))
      ok((await running.locator('[data-testid="mark-done"]').count()) === 0, 'no Mark done on the paused row')
      await running.first().hover(); await page.waitForTimeout(300)
      await running.locator('[data-testid="milestone-kebab"]').first().click(); await page.waitForTimeout(400)
      ok((await page.locator('[data-testid="mark-done-menu"]').count()) === 1, 'its ⋮ holds Mark done')
      await page.keyboard.press('Escape')
    })

    await step('2 · Payments (Ryan): no title, the tops’ Needs card, one verb a row, card money, overdue, —', async () => {   // (Overdue again 2026-11-25, a deliberate change)
      await go(page, `/projects/${RYAN}/money`, 2200)
      /* (the Projects polish 2026-11-26, a deliberate change — REG-6780) OpenMaison's standard page has no contract line, so the head row's left holds the
         tab's title, as before 24 Nov (A1-22's empty row is gone); one title, at the row's start, never a second one below it */
      ok((await page.locator('[data-testid="project-money"] h2', { hasText: /^Payments$/ }).count()) === 1 && (await page.getByTestId('money-title').count()) === 1, 'the standard page: one “Payments” title, the head row\'s left (REG-6780)')
      const card = page.locator('[data-testid="money-needs"] [data-card="needs"]')
      ok((await card.count()) === 1, 'Needs your attention is the tops’ card (NeedsCard)')
      const verbs = await page.locator('[data-testid="money-needs"] [data-row-actions]').evaluateAll((els) => els.map((e) => e.querySelectorAll(':scope > span > button').length))
      ok(verbs.length > 0 && verbs.every((n) => n <= 1), 'one verb a row — the rest in its ⋮', JSON.stringify(verbs))
      const needWords = await words(page.locator('[data-testid="money-needs"]'))
      ok(/S\$ \d/.test(needWords) && !/S\$\d[\d,]*\.\d\d/.test(needWords), 'the rows’ money in the record cards’ shape (“S$ 7,630”)', needWords.slice(0, 200))
      const all = await body(page)
      ok(!/\blate\b/i.test(all), '“overdue”, never “late”', (all.match(/.{40}\blate\b.{20}/i) || [''])[0])   // (Overdue again 2026-11-25, a deliberate change)
      ok(!/(^|\s)--(\s|$)/.test(all), '“—”, never “--”')
      ok(!all.includes(THIS_YEAR), 'no this-year year on Payments', (all.match(new RegExp(`.{30}${THIS_YEAR}`)) || [''])[0])
      const pill = await words(page.locator('[data-testid="money-billing-view"]'))
      ok(/^Show:/.test(pill), 'Client payments’ filter is the “Show: …” pill', pill)
      const kind = await words(page.locator('[data-testid="costs-kind"]'))
      ok(/^Show:/.test(kind), 'Costs’ filter is the same pill', kind)
      const name = page.locator('[data-testid="money-stages"] button[data-testid="invoice-row-open"]').first()
      ok((await colourOf(name)) === ink, 'a row’s name is ink at rest', await colourOf(name))
      const row = page.locator('[data-testid="money-stages"] [role="row"]').nth(1)
      const kebab = row.locator('[data-testid="row-kebab"]')
      ok((await opacityOf(kebab)) < 0.1, 'a row’s ⋮ waits for the pointer (hidden at rest)', String(await opacityOf(kebab)))
      await row.hover(); await page.waitForTimeout(400)
      ok((await opacityOf(kebab)) > 0.9, '…and shows on the row’s hover')
      await shot(page, 'cf2-03-ryan-payments', { fullPage: true })
    })

    await step('2 · Payments (Benjamin): the late invoice’s Record a payment is said once in the body', async () => {
      await go(page, `/projects/${BEN}/money`, 2200)
      if (await page.locator('[data-testid="money-needs-more"]').count()) { await page.locator('[data-testid="money-needs-more"]').first().click(); await page.waitForTimeout(400) }
      const n = await page.locator('[data-testid="project-money"] button:visible', { hasText: /^Record a payment$/ }).count()
      ok(n === 1, 'Record a payment once (the Needs row) — the table row rests it in its ⋮', String(n))
      const all = await body(page)
      ok(!/\blate\b/i.test(all), '“overdue”, never “late”')   // (Overdue again 2026-11-25, a deliberate change)
    })

    await step('3 · Updates: text-button Approve; day heads in house words', async () => {
      await go(page, `/projects/${BEN}/updates`)
      const approve = page.locator('[data-testid="update-approve"]')
      ok((await approve.count()) > 0 && !(await filled(approve)), 'the review band’s Approve is a text button')
      const heads = await page.locator('[role="feed"] section > h3').allInnerTexts()
      ok(heads.length > 0 && heads.every((h) => !h.includes(THIS_YEAR) && !/,/.test(h) && /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d+ \w{3}$/.test(h.trim())), 'day heads read “Wed 28 Oct”', JSON.stringify(heads.slice(0, 3)))
      ok(!(await body(page)).includes(THIS_YEAR), 'no this-year year on Updates')
      const band = page.locator('[data-testid="update-band"][data-tone="await"]').first()
      const bg = await band.evaluate((el) => getComputedStyle(el).backgroundColor).catch(() => '')
      const tint = await page.evaluate(() => { const s = document.createElement('span'); s.style.background = 'var(--om-color-primary-variant)'; document.body.appendChild(s); const c = getComputedStyle(s).backgroundColor; s.remove(); return c })
      ok(bg && bg !== tint, 'the review band is the neutral surface, not the purple tint', bg)
      await shot(page, 'cf2-04-ben-updates')
    })

    await step('3 · Marcus: empty Updates and Choices draw their first action outlined', async () => {
      await go(page, `/projects/${MARCUS}/updates`)
      const first = page.locator('[data-testid="updates-empty"] button').first()
      ok((await first.count()) === 1 && !(await filled(first)), 'Updates’ empty state: its first action outlined')
      ok((await page.locator('[data-testid="updates-invite"]').count()) === 1 && (await page.locator('[data-testid="client-top"]').count()) === 0, 'the standard page: Updates keeps its own Invite — the With card is the Overview’s, no top above (the standard page 2026-11-25, a deliberate change)')
      await go(page, `/projects/${MARCUS}/choices`)
      const c1 = page.locator('[data-testid="choices-empty"] button').first()
      ok((await c1.count()) === 1 && !(await filled(c1)), 'Choices’ empty state: its first action outlined')
    })

    await step('5 · 7 · Choices: “Grouped by”, grey bands, ink words; no year', async () => {
      await go(page, `/projects/${BEN}/choices`)
      const group = await words(page.locator('[data-testid="choices-group"]'))
      ok(/^Grouped by:/.test(group), 'grouping is “Grouped by: X ▾”', group)
      const waiting = page.locator('[data-testid="choice-band"][data-tone="await"]').first()
      ok((await colourOf(waiting)) === ink, 'a waiting band’s words are ink', await colourOf(waiting))
      ok((await page.locator('[data-testid="choice-state"]').count()) === 0, 'a tag steps back while its band says it')
      ok(!(await body(page)).includes(THIS_YEAR), 'no this-year year on Choices')
      const tile = page.locator('[data-testid="choice-option"]').first()
      ok((await opacityOf(tile.locator('[data-testid="option-kebab"]'))) < 0.1, 'an option tile’s ⋮ waits for the pointer')
    })

    await step('5 · 6 · Compliance and Issues: the Show pill; Compliance ⋮ on hover; “to do” once; no ITEM head', async () => {
      await go(page, `/projects/${RYAN}/compliance`)
      ok(/^Show:/.test(await words(page.locator('[data-testid="compliance-phases"]'))), 'Compliance’s phases: “Show: X ▾”')
      const prog = await words(page.locator('[data-testid="compliance-progress"]'))
      ok(!/required left/.test(prog), '“4 to do” said once — no “required left”', prog.slice(0, 120))
      ok((await page.locator('[data-testid="compliance-head"]').count()) === 0, 'no “ITEM” head over the one-column cards')
      const row = page.locator('[data-testid="compliance-item"]').first()
      ok((await opacityOf(row.locator('[data-testid="compliance-menu"]'))) < 0.1, 'a row’s ⋮ hidden at rest')
      await row.hover(); await page.waitForTimeout(400)
      ok((await opacityOf(row.locator('[data-testid="compliance-menu"]'))) > 0.9, '…shown on hover')
      ok(!(await body(page)).includes(THIS_YEAR), 'no this-year year on Compliance')
      await go(page, `/projects/${BEN}/tickets`)
      ok(/^Show:/.test(await words(page.locator('[data-testid="ticket-scope"]'))), 'Issues: “Show: X ▾”')
    })

    await step('9 · a tablet held sideways: the display switch reads Rows · Bars', async () => {
      const tab = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true })
      const p = await tab.newPage()
      await go(p, `/projects/${RYAN}/schedule`)
      const sw = await words(p.locator('[data-testid="schedule-view"]'))
      ok(/Rows/.test(sw) && /Bars/.test(sw) && !/Timeline/.test(sw), 'Rows · Bars', sw)
      await tab.close()
    })

    await step('1 · a phone: the folded line never says On track under a moved handover; opened, headline + progress only', async () => {
      const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const p = await ph.newPage()
      await go(p, `/projects/${BEN}/schedule`)
      const facts = await words(p.locator('[data-testid="schedule-facts"]'))
      ok(facts && !/On track/.test(facts) && /later|overdue/.test(facts), 'the folded line takes the headline’s state', facts)   // (Overdue again 2026-11-25, a deliberate change)
      /* (round 15 2026-11-27, a deliberate change — call 15) Details stands only where it adds to the folded line: on the standard page Ben's headline
         ("Handover moves to …, 7 days later.") is that line again, so there is no Details — and no figures said again */
      ok((await p.locator('[data-testid="schedule-details"]').count()) === 0 && (await p.locator('[data-testid="schedule-summary"] dl').count()) === 0, 'no Details where it would say the folded line again — and no figures said again (round 15 2026-11-27, a deliberate change)')
      await shot(p, 'cf2-05-ben-schedule-390')
      await ph.close()
    })
  } finally {
    setYou(you0)
    await browser.close()
  }
  console.log(`\nverify-cf2: ${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
