// The consistency round (2026-11-25) — lane L: the listings, the tables and the places compared (Vicky, going to sleep: "I noticed a lot of UI
// inconsistency and repeats again — can you please fix all of them without any issues … and also check the default studio vs Urban Home studio
// views"). One block per finding, each asserting the rule as built:
//  CORE · the calm rest, once   Projects' rows: no tick box, no sort arrow, no person-plus at rest (opacity, room kept); on the row's / head's hover
//                               and on KEYBOARD focus they show; the person-plus is the Leads listing's grey (never the purple-outlined box);
//                               To-dos' DUE DATE arrow rests; the Leads listing and Quotes still rest by the same core rule
//  FIN  · Finance › To do      the row ⋮ rests (the verb stays); "+ New ▾" filled in the page header (not the toolbar); the chips left, the search
//                               right; "All" without a count; Reports the outlined button with the chart
//  CT   · Apps › Contracts     "+ New contract ▾" in the page header (the toolbar draws none at a desk); a selection column, its boxes resting; the
//                               Signed copy without the browser's own title (the house tooltip says a cut name)
//  QT   · Apps › Quotes        "+ New quote" carries its plus; a hovered row's View · ⋮ cover no value (Created "8 Oct" stays readable)
//  ISS  · Issues                opens on All issues with the house pill "All issues · n" (no chips); `?scope=open` still lands on Open issues
//  MEM  · Members               the scope pill on the left, Column settings at the right
//  PRJ  · the Projects listing  the pill keeps its count at 768 (touch); a phone card names two reasons at most, then "+ n more" that opens the rest,
//                               red only for ours-and-late; "Added …" one rule with the lead card's (words for a week, then "13 Oct"); the
//                               hold line and the dates carry no this-year year; the reasons say "late"
//  TL   · Projects › Timeline  its head the house caption ("PROJECT", uppercase); "today" is the studio's day (Asia/Singapore) on a browser elsewhere
//  WL   · Workload              the row says the role on the name line (no "· n projects"); no body "Reports" link (the header's stays)
//  TD   · To-dos                a record tab's "+ New to-do ▾" at the right end of its toolbar (after the search); the For of a project to-do opens the
//                               project where its To-dos tab is closed for the role (Urban Home Design's Designer); no "Manage templates" door there
//  LD   · the Leads row         the hold line "Till Fri 11 Dec" — no comma, no year this year
// Run against `next start` on a scratch copy of the demo DB — never local.db. Everything it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-cl10.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-cl10.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (db, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const sql = (q) => sqlOn(DB, q)
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 600) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1600) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const away = async (page) => { await page.mouse.move(720, 8); await page.evaluate(() => document.activeElement?.blur?.()); await page.waitForTimeout(450) }
/* an element's effective opacity — its own and every ancestor's */
const EFF = (el) => { if (!el) return null; let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return Math.round(o * 100) / 100 }
const effOf = (loc) => loc.evaluate((el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return Math.round(o * 100) / 100 })
void EFF

const RYAN = 'e920e218-7c5b-4ff9-a27b-e62d73c99367', BEN = 'a3f655a3-c603-42b0-af12-2767a0500138'
const PROJECTS = '[role="table"][aria-label="Projects"]'
const studioDate = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Singapore', day: 'numeric', month: 'short' }).format(new Date()).replace('Sept', 'Sep')

;(async () => {
  const browser = await chromium.launch()
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const d = await desk.newPage()
  const youWas = sql(`select id from members where is_you = 1`)

  await step('CORE · Projects rests by the table core: no tick box, sort arrow or person-plus at rest; hover and keyboard focus show them', async () => {
    await go(d, '/projects'); await away(d)
    const row = d.locator(`${PROJECTS} [role="row"][data-kb-id="${BEN}"]`)
    const box = row.locator('[data-col="sel"] [role="checkbox"], [data-col="sel"] input').first()
    const plus = row.locator('[data-testid="members-assign-more"]').first()
    const headBox = d.locator(`${PROJECTS} [role="columnheader"][data-col="sel"] input, ${PROJECTS} [role="columnheader"][data-col="sel"] [role="checkbox"]`).first()
    const arrow = d.locator(`${PROJECTS} [role="columnheader"][data-col="stage"] button span[class*="sortGlyph"]`).first()
    const rest = { box: await effOf(box), plus: await effOf(plus), head: await effOf(headBox), arrow: await effOf(arrow) }
    ok(rest.box === 0 && rest.plus === 0 && rest.head === 0 && rest.arrow === 0, 'at rest: the tick box, the person-plus, the head box and a sort arrow are unseen', rest)
    ok(await row.locator('[data-col="sel"]').evaluate((c) => c.getBoundingClientRect().width) >= 36, 'the tick box keeps its room (the name at 52)')
    await shot(d, 'cl10-projects-rest-1440')
    await row.hover(); await d.waitForTimeout(400)
    ok(await effOf(box) === 1 && await effOf(plus) === 1, 'on the row\'s hover the tick box and the person-plus show')
    const ink = await plus.evaluate((b) => getComputedStyle(b).color)
    const primary = await d.evaluate(() => { const p = document.createElement('span'); p.style.color = 'var(--om-color-primary-default)'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c })
    ok(ink !== primary, 'the person-plus is the grey (secondary) one with a mouse, never the purple box', { ink, primary })
    await shot(d, 'cl10-projects-hover-1440')
    await d.locator(`${PROJECTS} [role="columnheader"][data-col="stage"]`).hover(); await d.waitForTimeout(400)
    ok(await effOf(arrow) === 1, 'on the head\'s hover its sort arrows show')
    await away(d)
    await row.locator('button[data-kb-open]').focus(); await d.keyboard.press('Shift+Tab'); await d.keyboard.press('Tab'); await d.waitForTimeout(400)
    ok(await effOf(box) === 1, 'keyboard focus in the row shows its tools')
    await away(d)
  })

  await step('CORE · To-dos: the DUE DATE arrow rests (the core rule); the Leads listing and Quotes still rest', async () => {
    await go(d, '/tasks?scope=all'); await away(d)
    const arrow = d.locator('[role="table"] [role="columnheader"][data-col="due"] button span[class*="sortGlyph"]').first()
    ok(await arrow.count() === 1 && await effOf(arrow) === 0, 'the DUE DATE arrow is unseen at rest')
    await go(d, '/leads'); await away(d)
    const lbox = d.locator('[role="table"][aria-label="Leads"] [role="row"][data-kb-row] [class*="selBox"]').first()
    ok(await effOf(lbox) === 0, 'the Leads listing\'s tick box still rests')
    await go(d, '/quotes'); await away(d)
    const qbox = d.locator('[role="table"][aria-label="Quotes"] [role="row"][data-kb-row] [data-col="sel"] [class*="selBox"]').first()
    ok(await qbox.count() === 1 && await effOf(qbox) === 0, 'Quotes\' tick box rests, in the core\'s wrapper')
  })

  await step('QT · Apps › Quotes: "+ New quote" carries its plus; a hovered row\'s View · ⋮ cover no value', async () => {
    const head = d.locator('header, [class*="pageHeader"], [class*="PageHeader"]').first()
    const btn = d.locator('[data-kb="create"]').first()
    ok(await btn.locator('.msr, .mso, [class*="icon"]').count() >= 1 && /New quote|New quotation/.test(await btn.innerText()), 'the header\'s New quote has its plus', await btn.innerText())
    void head
    const row = d.locator('[role="table"][aria-label="Quotes"] [role="row"][data-kb-row]').first()
    await row.hover(); await d.waitForTimeout(400)
    const hit = await row.evaluate((r) => {
      const act = r.querySelector('[class*="actionsInner"]')?.getBoundingClientRect()
      const frame = r.closest('[data-overflow], [class*="frame"]')?.getBoundingClientRect()
      if (!act || !frame) return 'no actions'
      /* what is in sight: the frame less its frozen trail band (the parked pair's own room, the table's last track) */
      const tracks = getComputedStyle(r.closest('[role="table"]')).gridTemplateColumns.split(' ')
      const band = parseFloat(tracks[tracks.length - 1] ?? '0') || 0
      const right = frame.right - band
      const out = []
      for (const c of r.querySelectorAll('[role="cell"]')) {
        const range = document.createRange(); range.selectNodeContents(c)
        for (const t of range.getClientRects()) {
          const l = Math.max(t.left, frame.left), rr = Math.min(t.right, right)
          if (rr - l < 2) continue
          if (t.right > act.left + 1 && t.left < act.right - 1 && t.bottom > act.top && t.top < act.bottom) out.push(`${c.dataset.col}:${c.innerText.slice(0, 12)}`)
        }
      }
      return out
    })
    ok(Array.isArray(hit) && hit.length === 0, 'no value in sight sits under the parked View · ⋮', hit)
    ok(await row.evaluate((r) => getComputedStyle(r, '::after').position === 'sticky' && getComputedStyle(r, '::after').backgroundColor !== 'rgba(0, 0, 0, 0)'), 'the pair floats over the row\'s own band, held at the visible edge (the Leads spacer)')
    await shot(d, 'cl10-quotes-hover-1440')
    await go(d, '/contracts'); await away(d)
    const crow = d.locator('[role="table"][aria-label="Contracts"] [role="row"][data-kb-row]').first()
    ok(await crow.evaluate((r) => getComputedStyle(r, '::after').position === 'sticky'), 'Contracts\' pair the same')
  })

  await step('CT · Apps › Contracts: "+ New contract ▾" in the page header; a selection column at a desk; the Signed copy without a native title', async () => {
    await go(d, '/contracts'); await away(d)
    const hdr = d.locator('[data-testid="contracts-new"]')
    ok(await hdr.count() === 1 && /New contract/.test(await hdr.innerText()), 'the header carries "+ New contract ▾"')
    ok(await hdr.evaluate((b) => getComputedStyle(b).backgroundColor !== 'rgba(0, 0, 0, 0)'), 'filled')
    ok(await d.locator('[data-kb="create"]').count() === 1, 'one create on the page (the toolbar draws none at a desk)')
    await hdr.click(); await d.waitForTimeout(300)
    ok(await d.getByRole('menuitem', { name: 'From a template' }).count() >= 1, 'its menu holds the three ways in')
    await d.keyboard.press('Escape'); await away(d)
    const sel = d.locator('[role="table"][aria-label="Contracts"] [role="row"][data-kb-row] [data-col="sel"]').first()
    ok(await sel.count() === 1, 'a selection column on every row')
    ok(await effOf(sel.locator('[class*="selBox"]')) === 0, 'its box rests')
    const row = d.locator('[role="table"][aria-label="Contracts"] [role="row"][data-kb-row]').first()
    await row.hover(); await d.waitForTimeout(300)
    await sel.locator('[role="checkbox"], input').first().click({ force: true }); await d.waitForTimeout(400)
    ok(await d.getByRole('button', { name: 'Delete' }).count() >= 1, 'a tick brings the bulk bar (Delete)')
    await d.keyboard.press('Escape'); await sel.locator('[role="checkbox"], input').first().click({ force: true }).catch(() => {}); await away(d)
    const copy = d.locator('[data-testid="contract-signed-copy-cell"]').first()
    if (await copy.count()) ok(await copy.getAttribute('title') === null, 'the Signed copy has no browser title (the house tooltip says a cut name)')
    await shot(d, 'cl10-contracts-1440')
  })

  await step('FIN · Finance › To do: the ⋮ rests, the verb stays; New in the header; chips left, search right; All without a count; Reports outlined', async () => {
    await go(d, '/company/finance/todo', 2200); await away(d)
    const row = d.locator('[data-todo]').first()
    const kebab = row.locator('button[aria-label^="More for"]').first()
    ok(await kebab.count() === 1 && await effOf(kebab) === 0, 'the row\'s ⋮ is unseen at rest')
    const verb = row.locator('button').filter({ hasText: /^(Approve|Pay|Pay the advance|Confirm|Check|Remind|Review|Send|Answer|Retry|Submit for approval)$/ }).first()
    if (await verb.count()) ok(await effOf(verb) === 1, 'its verb stays at rest')
    await row.hover(); await d.waitForTimeout(400)
    ok(await effOf(kebab) === 1, 'on the row\'s hover the ⋮ shows')
    await away(d)
    const nw = d.locator('[data-testid="todo-new"]')
    ok(await nw.count() === 1 && await nw.evaluate((b) => !!b.closest('header')), '"+ New ▾" sits in the page header', await nw.evaluate((b) => b.closest('header') ? 'header' : b.parentElement?.className))
    const chips = d.locator('[data-testid="todo-chips"]').first()
    const search = d.getByRole('searchbox', { name: /Search Needs your attention/ }).or(d.locator('input[aria-label="Search Needs your attention"]')).first()
    const cx = await chips.evaluate((e) => e.getBoundingClientRect().left), sx = await search.evaluate((e) => e.getBoundingClientRect().left)
    ok(cx < sx, 'the chips on the left, the search on the right', { cx, sx })
    ok(/^All$/.test((await chips.locator('button, [role="radio"]').first().innerText()).trim()), '"All" says no count (the tab does)', await chips.locator('button, [role="radio"]').first().innerText())
    const door = d.locator('[data-testid="finance-reports-door"]')
    ok(await door.count() === 1 && /Reports/.test(await door.innerText()) && await door.locator('text=bar_chart_4_bars').count() === 1, 'Reports is the outlined button with the chart')
    await shot(d, 'cl10-finance-todo-1440')
  })

  await step('ISS · Issues opens on All issues with the house pill; ?scope=open lands on Open issues', async () => {
    await go(d, '/tickets'); await away(d)
    const pill = d.locator('[data-testid="ticket-scope"] button').first()
    const words = (await pill.innerText()).replace(/\s+/g, ' ').trim()
    const total = Number(sql(`select count(*) from project_tickets t join projects p on p.id = t.project_id where p.deleted_at is null`))
    // (the studio knobs 2026-11-27, a deliberate change) call 7 — REG-7013: Issues opens where the studio's lists open — Open issues by OpenMaison's standard; `?scope=all` lands on All issues
    ok(/^Open issues · \d+/.test(words), 'the pill reads "Open issues · n" (the studio knobs 2026-11-27, a deliberate change)', words)
    ok(await d.locator('[data-testid="ticket-list"] > *').count() === Number((words.match(/·\s*(\d+)/) ?? [])[1] ?? -1) || total === 0, 'the pill’s count is the list’s (the studio knobs 2026-11-27, a deliberate change)', { total })
    ok(await d.locator('[data-testid="ticket-scope"] [role="radiogroup"], [data-testid="ticket-scope"] [role="radio"]').count() === 0, 'no chips')
    await pill.click(); await d.waitForTimeout(300)
    ok(await d.getByRole('menuitemradio', { name: /Open issues/ }).count() === 1 && await d.getByRole('menuitemradio', { name: /Closed issues/ }).count() === 1, 'its menu: All · Open · Closed')
    await d.keyboard.press('Escape')
    await go(d, '/tickets?scope=open')
    ok(/^Open issues/.test((await d.locator('[data-testid="ticket-scope"] button').first().innerText()).trim()), '?scope=open still lands on Open issues')
    await go(d, '/tickets?scope=all')
    ok(/^All issues/.test((await d.locator('[data-testid="ticket-scope"] button').first().innerText()).trim()) && (await d.locator('[data-testid="ticket-list"] > *').count() === total || total === 0), '?scope=all lands on All issues, every issue listed (the studio knobs 2026-11-27, a deliberate change)')
    await shot(d, 'cl10-issues-1440')
  })

  await step('MEM · Members: the scope pill on the left, Column settings at the right', async () => {
    await go(d, '/company/members'); await away(d)
    const pill = d.locator('[data-testid="members-scope"]')
    const tune = d.getByRole('button', { name: 'Column settings' }).first()
    const px = await pill.evaluate((e) => e.getBoundingClientRect().left), tx = await tune.evaluate((e) => e.getBoundingClientRect().left)
    const bar = await pill.evaluate((e) => { const b = e.closest('[class*="bar"]')?.getBoundingClientRect(); return b ? { l: b.left, w: b.width } : null })
    ok(bar && px - bar.l < bar.w / 2 && tx > px, 'the pill in the bar\'s left half, Column settings after it', { px, tx, bar })
  })

  await step('PRJ · the dates without this year\'s year; the reasons say "overdue"; red only for ours-and-overdue', async () => {   // (Overdue again 2026-11-25, a deliberate change)
    await go(d, '/projects'); await away(d)
    const text = await d.locator(PROJECTS).innerText()
    const yy = `’${String(new Date().getFullYear()).slice(2)}`
    ok(!text.includes(yy), `no "${yy}" on this year's days`)
    ok(!/\blate\b/i.test(text) && /overdue/.test(text), 'the reasons say "overdue", never "late"')   // (Overdue again 2026-11-25, a deliberate change)
    ok(!/On hold till: [A-Z][a-z]{2},/.test(text), 'the hold line has no comma after its weekday')
    const reds = await d.locator(`${PROJECTS} [data-testid="row-attention"]`).evaluateAll((els) => els.map((e) => ({ t: e.textContent, red: getComputedStyle(e).color })))
    const red = await d.evaluate(() => { const p = document.createElement('span'); p.style.color = 'var(--om-color-tertiary-red-default)'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c })
    ok(reds.every((r) => (r.red === red) === /milestones? overdue$|to-dos? overdue$|tasks? overdue$|past the target end$/.test(r.t)), 'a row\'s reason is red only when it is ours and late', reds)   // (Overdue again 2026-11-25, a deliberate change)
    const tile = d.locator('[data-testid="tile-attention"]')
    ok(await tile.count() === 1, 'the Needs your attention tile is there')
  })

  await step('TL · Projects › Timeline: the caption head; today is the studio\'s day on a browser elsewhere', async () => {
    const far = await browser.newContext({ viewport: { width: 1440, height: 1024 }, timezoneId: 'America/Los_Angeles' })
    const p = await far.newPage()
    await go(p, '/projects?view=timeline', 2200)
    const head = p.locator('[data-proj-head]')
    ok(await head.evaluate((h) => { const l = h.querySelector('[class*="hLabel"]'); return !!l && getComputedStyle(l).textTransform === 'uppercase' }), 'the head is the house caption ("PROJECT")')
    const legend = (await p.locator('[data-testid="timeline-legend"]').innerText()).replace(/\s+/g, ' ')
    ok(legend.includes(studioDate()), `"today" is the studio's day (${studioDate()} in Singapore)`, legend.slice(-60))
    await shot(p, 'cl10-timeline-la-1440')
    await far.close()
  })

  await step('WL · Workload: the role alone on the name line; no body "Reports" (the header\'s stays)', async () => {
    await go(d, '/projects?view=workload&of=members', 2000)
    const roles = await d.locator('[data-testid="workload-row"][data-person]:not([data-person="nobody"]) [class*="role"]').allInnerTexts()
    ok(roles.length > 0 && roles.every((r) => !/project/.test(r)), 'the name line says the role only', roles.slice(0, 3))
    ok(await d.locator('[data-testid="workload-insights"]').count() === 0, 'no "Reports" in the body')
    ok(await d.locator('[data-testid="open-insights"]').count() === 1, 'the header\'s Reports stays')
    await go(d, '/projects?view=list')
  })

  await step('TD · a record tab\'s "+ New to-do ▾" at the right end, with its plus', async () => {
    await go(d, `/projects/${BEN}/tasks`, 2000)
    const nw = d.locator('main [data-kb="create"]').filter({ hasText: /New to-do|New task/ }).first()
    const search = d.locator('main button[aria-label^="Search"], main input[aria-label^="Search"]').first()
    const nx = await nw.evaluate((e) => e.getBoundingClientRect().left), sx = await search.evaluate((e) => e.getBoundingClientRect().left)
    ok(nx > sx, 'after the search, at the toolbar\'s right end', { nx, sx })
    ok(await nw.locator('text=add').count() >= 1, 'with its plus')
    await shot(d, 'cl10-project-todos-1440')
  })

  await step('LD · the Leads row\'s hold line: "Till Fri 11 Dec" — no comma, no year this year', async () => {
    await go(d, '/leads?scope=on-hold'); await away(d)
    const lines = await d.locator('[data-testid="hold-line"]').allInnerTexts()
    const yy = `’${String(new Date().getFullYear()).slice(2)}`
    ok(lines.length > 0 && lines.every((l) => /Till [A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}/.test(l) && !l.includes(',') && !l.includes(yy)), 'every hold line in the house words', lines.slice(0, 3))
  })

  await step('PRJ · touch: the pill keeps its count at 768; the phone card names two reasons then "+ n more"; one "Added" rule', async () => {
    const tab = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
    const t = await tab.newPage()
    await go(t, '/projects', 2000)
    const pill = (await t.locator('main button[aria-haspopup="menu"]').filter({ hasText: /projects/ }).first().innerText()).replace(/\s+/g, ' ')
    ok(/projects · \d+/.test(pill), 'at 768 the pill says its count', pill)
    await shot(t, 'cl10-projects-768')
    await tab.close()
    const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const p = await ph.newPage()
    await go(p, '/projects', 2000)
    const cards = await p.locator('[data-testid="card-attention"]').evaluateAll((els) => els.map((e) => ({ shown: e.querySelectorAll('[class*="reason"]').length, more: e.querySelector('[data-testid="card-attention-more"]')?.textContent ?? null, reds: [...e.querySelectorAll('[data-late]')].length })))
    ok(cards.length > 0 && cards.every((c) => c.shown <= 2 && c.reds <= 1), 'two reasons at most a card, one red at most', cards)
    const many = p.locator('[data-testid="card-attention-more"]').first()
    if (await many.count()) {
      const n = Number(((await many.innerText()).match(/\d+/) ?? ['0'])[0])
      const box = many.locator('xpath=..')
      /* (r19 2026-12-03, a deliberate change — REG-8258: the phone card is quieter) the card shows its first reason before "+ n more": count what it showed */
      const before = await box.locator('[class*="reason"]').count()
      await many.click(); await p.waitForTimeout(300)
      ok(await box.locator('[class*="reason"]').count() === before + n, '"+ n more" opens the rest in place (nothing lost) (r19 2026-12-03, a deliberate change)')
    }
    const ages = await p.locator('[data-testid="card-age"]').allInnerTexts()
    ok(ages.length > 0 && ages.every((a) => /^Added (today|yesterday|[2-6] days ago|\d{1,2} [A-Z][a-z]{2}( ’\d\d)?)$/.test(a.trim())), 'every project card: words for a week, then the day', ages)
    await shot(p, 'cl10-projects-390')
    await go(p, '/leads', 2000)
    const lages = await p.locator('article').evaluateAll((els) => els.map((e) => (e.textContent.match(/Added [^·›]*?(ago|today|yesterday|\d{1,2} [A-Z][a-z]{2}( ’\d\d)?)/) ?? [''])[0]).filter(Boolean).slice(0, 12))
    ok(lages.length > 0 && lages.every((a) => /^Added (today|yesterday|[2-6] days ago|\d{1,2} [A-Z][a-z]{2}( ’\d\d)?)$/.test(a.trim())), 'every lead card the same rule', lages)
    await ph.close()
  })

  await step('TD · Urban Home Design\'s Designer: a project to-do\'s For opens the project; no door to Company › Templates', async () => {
    const uhDb = `${DB}.studios/urban-home.db`
    if (!fs.existsSync(uhDb)) { console.log('  · skipped — no Urban Home Design copy beside the DB'); return }
    const was = sqlOn(uhDb, `select id from members where is_you = 1`)
    try {
      sqlOn(uhDb, `update members set is_you = case when id = 'germaine' then 1 else 0 end`)
      const uh = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
      await uh.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
      const p = await uh.newPage()
      await go(p, '/tasks?scope=all', 2200)
      const hrefs = await p.locator('a[data-testid="task-for-project"], a:has([data-testid="task-for-project"])').evaluateAll((els) => els.map((e) => (e.closest('a') ?? e).getAttribute('href')))
      ok(hrefs.length > 0 && hrefs.every((h) => /^\/projects\/[^/?]+(\?|$)/.test(h ?? '')), 'a project to-do\'s For opens the project itself (its role\'s tab), never its closed To-dos tab', hrefs.slice(0, 3))
      await p.getByRole('button', { name: 'More options' }).first().click().catch(() => {}); await p.waitForTimeout(300)
      ok(await p.getByRole('menuitem', { name: 'Templates' }).count() === 0, '⋮ offers no Templates (Company is closed for this role)')
      await p.keyboard.press('Escape')
      await shot(p, 'cl10-uh-designer-todos-1440')
      await uh.close()
    } finally { sqlOn(uhDb, `update members set is_you = case when id = '${was || 'dane'}' then 1 else 0 end`) }
  })

  ok(sql(`select id from members where is_you = 1`) === youWas, 'the signed-in member is as found')
  await browser.close()
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
