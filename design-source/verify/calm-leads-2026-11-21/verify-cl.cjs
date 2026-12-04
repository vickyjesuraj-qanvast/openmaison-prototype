// The calm Leads listing (2026-11-21) — the Calm screens round on the Leads listing's TABLE at a desk (Vicky: "continue with the next set of pending
// modules as per the ideation we did earlier"). With a mouse a row at rest shows what decides the next step; its tools wait for the pointer, the
// row's focus or one of its pickers; under a finger nothing changes. One block per rule, each asserting it:
//  L1 · the tick boxes      invisible at rest (opacity only — their place kept, the name still at 52, still in the page); on the row's hover, focus
//                           within it, a selected row, and every row while anything is selected; the head's on the head's hover / focus / selecting
//  L2 · the stage's chevron hidden at rest; the row's hover / focus / its stage menu open; the word stays and still opens the menu
//  L3 · the sort arrows     only on the sorted column at rest; every sortable head's on the head's hover or its button's keyboard focus
//  L4 · the to-do's box     no border or fill at rest, the box on the row's hover / focus / its popover; "· late" in red words right after the title
//                           (no "Overdue" tag); the grey "+n" kept
//  L5 · "+ Add a to-do"     the listing's blank ("—") at rest in its place, the button on the row's hover / a Tab onto it / its popover; same popover
//  L6 · Add member          beside avatars: hidden at rest, the row's hover / focus / the Assign card open; alone on a lead nobody owns: at rest;
//                           grey (the house IconButton's secondary look) with a mouse, purple under a finger
//  L7 · the dates           Last contact "Mon 16 Nov · 11:30 AM" / "Today · …" / "Yesterday · …" (the year only when it isn't this one) — the pure
//                           rule (cl-pure.mts, through tsx) and the page; Next follow-up in the To-dos list's due words; whole at 1440
//  T  · a finger            768×1024 and 1024×768 touch: every box, chevron, person-plus (purple) and "+ Add a to-do" at rest; 390: the cards
//  G  · the ghost           the desk ghost draws no tick boxes and no stage chevrons; the touch tablet's keeps them
//  N  · nothing moves       a hovered row's cells keep their boxes; no sideways scroll at 1280 and 1440
//  C  · the Calm count      press · purple · words at rest as Germaine (Designer) and Dane (Owner)
// The calm Leads follow-ups (2026-11-21 — Vicky: "go with your recommendations and land them"), lane F1:
//  F1 · Open leads          the List view's and the phone's default for every role, its count against the DB, no dot; All leads the second row
//                           (dot, `?scope=all` lands on it); a search on Open leads finds a Lost lead (its Stage says Lost); a search on a
//                           stage narrows within it; the Kanban keeps All leads; `?scope=unseen` and a bare `/leads` still land
//                           the standard page 2026-11-25, a deliberate change: the demo is OpenMaison's standard again — Open leads its default (round 9's All is a studio's option)
//  F2 · "· late"            the phone card and the Leads Kanban card say "· late" in the table's red words, no "Overdue" tag
//  F3 · another year        a last contact from another year drops its weekday ("30 Dec ’25 · 6:00 PM"), whole at 1440
//  F4 · Created             "Mon 16 Nov" (another year "30 Dec ’25"); the search finds a lead by those words and by the old "16 Nov ’26"
//  F5 · keyboard focus only a mouse press (a tick and its untick, a popover closed by its Close) leaves the row calm; Tab shows its tools —
//                           on the Leads listing and on the To-dos list
// Run against `next start` on a scratch copy of the demo DB — never local.db. Every value it changes is put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-cl.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-cl.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const REPO = path.resolve(__dirname, '../../..')
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 600) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1400) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(page, ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const away = async (page) => { await page.mouse.move(720, 12); await page.evaluate(() => document.activeElement?.blur?.()); await page.waitForTimeout(450) }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
const youAre = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end`)

const TABLE = '[role="table"][aria-label="Leads"]'
const rowOf = (p, id) => p.locator(`${TABLE} [role="row"][data-kb-id="${id}"]`)
/* the demo's records this probe reads (today's baseline) */
const CHERYL = '9b9eb718-4be6-4cf2-9ab6-017bba61f57a'   // Contacted · one member · one to-do, late
const GAVIN = '6f5cb2dd-b737-4d09-a178-90c0ce0609e0'    // Contacted · one member · no to-do
const OLIVIA = '2bc08444-0409-47c3-9675-0750977c5838'   // New · nobody on it · three to-dos ("+2")
const FARAH = 'c9691890-3132-4902-9c2a-d251f6bfda9a'    // Contacted · two members · three to-dos

/* every control of one row, read in the page: its effective opacity (the ancestors' too), its border, its colour */
const READ_ROW = (row) => {
  const eff = (el) => { if (!el) return null; let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return Math.round(o * 100) / 100 }
  const q = (s) => row.querySelector(s)
  const box = q('[class*="__taskBox"]'), lone = q('[data-testid="lead-row-assign"]'), more = q('[data-testid="lead-row-assign-more"]')
  const blank = q('[data-testid="lead-task-blank"]'), add = q('button[aria-label^="New to-do for"]')   // (the consistency round 2026-11-25, a deliberate change) "+ New to-do", R10
  return {
    sel: eff(q('[class*="__selBox"]')), chev: eff(q('[class*="__chev"]')),
    box: box ? { border: getComputedStyle(box).borderTopColor, bg: getComputedStyle(box).backgroundColor } : null,
    add: eff(add), addDisplay: add ? getComputedStyle(add).display : null, addW: add ? Math.round(add.getBoundingClientRect().width) : null,
    blank: blank ? { o: eff(blank), display: getComputedStyle(blank).display, text: blank.textContent } : null,
    lone: lone ? { o: eff(lone), color: getComputedStyle(lone).color, border: getComputedStyle(lone).borderTopColor } : null,
    more: more ? { o: eff(more), color: getComputedStyle(more).color } : null,
    actions: eff(q('[class*="__rowActions"]')),
  }
}
const readRow = (loc) => loc.evaluate(READ_ROW)
const readAll = (p) => p.locator(TABLE).evaluate((t, src) => {
  const read = eval(`(${src})`)
  return [...t.querySelectorAll('[role="row"][data-kb-id]')].map((r) => ({ id: r.getAttribute('data-kb-id'), ...read(r) }))
}, READ_ROW.toString())
const token = (p, name) => p.evaluate((n) => { const e = document.createElement('span'); e.style.color = `var(${n})`; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c }, name)
const clear = (c) => c === 'rgba(0, 0, 0, 0)' || c === 'transparent'
const cellBoxes = (loc) => loc.evaluate((r) => [...r.querySelectorAll('[role="cell"]')].map((c) => { const b = c.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.width), Math.round(b.height)].join(':') }).join(' '))

/* the Calm count — the uh-r3 tools' measure.js (UHM), carried here so the probe stands alone: press · purple accents · words, the menu left out */
const UHM = () => {
  const root = document.body
  const nav = [...document.querySelectorAll('nav[aria-label="Workspace"], [data-rail], aside[class*="rail"]')]
  const inNav = (el) => nav.some((n) => n.contains(el))
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false; const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || el.closest('[aria-hidden="true"],[inert]')) return false; let o = 1; for (let a = el; a && a !== document.documentElement; a = a.parentElement) o *= Number(getComputedStyle(a).opacity); return o > 0.05 }
  const press = [...root.querySelectorAll('a[href], button, [role="button"], [role="checkbox"], [role="switch"], [role="tab"], input:not([type="hidden"]), select, textarea, [tabindex="0"]')]
    .filter((el) => !inNav(el) && vis(el) && !el.parentElement.closest('a[href], button, [role="button"]'))
  const purple = (c) => { const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m) return false; const [r, g, b, a] = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]; if (a < 0.5) return false; return b > 180 && r < 150 && g < 110 && b - g > 90 }
  const accents = [...root.querySelectorAll('*')].filter((el) => !inNav(el) && vis(el) && (() => { const s = getComputedStyle(el); const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); return (own && purple(s.color)) || purple(s.backgroundColor) || (parseFloat(s.borderTopWidth) > 0 && purple(s.borderTopColor)) || (el.tagName === 'svg' && purple(s.fill)) || (el.matches('.msr,.mso,[class*="icon"]') && purple(s.color)) })())
  const acc = accents.filter((el) => !accents.some((o) => o !== el && o.contains(el)))
  let words = 0
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (tw.nextNode()) { const n = tw.currentNode; const p = n.parentElement; if (!p || inNav(p) || !vis(p) || p.closest('script,style,.msr,.mso,[class*="material"]')) continue; words += (n.textContent.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,:/-]*/gu) || []).length }
  return { press: press.length, purple: acc.length, words }
}
/* the count before this round, measured on the same base by the same rule (the build at 3bb47fd4, lane.db, 2026-11-21) */
const BEFORE = { germaine: { press: 86, purple: 21, words: 255 }, dane: { press: 87, purple: 21, words: 256 } }

const DAY_RX = /^(Today|Yesterday|(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)( ’\d\d)?) · \d{1,2}:\d{2} [AP]M$/
const DUE_RX = /^(Today|Tomorrow|(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)( ’\d\d)?)( · \d{1,2}:\d{2} [AP]M)?( · overdue)?$/   // (Overdue again 2026-11-25, a deliberate change)

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const you0 = sql(`select id from members where is_you = 1`).split('\n')[0] || 'dane'
  const seen0 = sql(`select id || '|' || coalesce(seen_at, 'null') from leads`).split('\n').filter(Boolean)
  const counts = () => ({ logs: sql(`select count(*) from stage_logs`), tasks: sql(`select count(*) from lead_tasks`), members: sql(`select count(*) from lead_assignees`), stages: sql(`select group_concat(stage) from (select stage from leads order by id)`) })
  const counts0 = counts()
  const thisYear = String(new Date().getFullYear()).slice(2)
  /* (the sales demo 2026-12-01, a deliberate change) every lead the listing shows has a member in the new base — the two that had none are deleted. The rule
     (a lead nobody owns rests on its grey person-plus) needs one, so the probe takes Olivia's members off in its own copy and puts them back at the end. */
  sql(`drop table if exists cl_bak_assign; create table cl_bak_assign as select * from lead_assignees where lead_id = '${OLIVIA}'; delete from lead_assignees where lead_id = '${OLIVIA}'`)
  try {
    youAre('dane')

    await step('L7 · the pure rule (pastWhen, through tsx)', async () => {
      let out = ''
      try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/calm-leads-2026-11-21/cl-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
      for (const l of out.split('\n')) if (/^\s+[✓✗]/.test(l)) ok(l.includes('✓'), `pure: ${l.replace(/^\s+[✓✗]\s*/, '')}`)
      ok(/pure: \d+ ok · 0 fail/.test(out), 'the pure checks ran and all pass', out.slice(-200))
    })

    const D = await b.newContext({ viewport: { width: 1440, height: 1024 } })
    const d = await D.newPage(); d.on('pageerror', (e) => errors.push(`1440: ${e.message}`))
    await go(d, '/leads?view=table')
    await d.evaluate(() => { localStorage.removeItem('om.columns.leads'); localStorage.removeItem('om.columns.leads.tablet') })
    await go(d, '/leads?view=table')
    await away(d)
    const RED = await token(d, '--om-color-tertiary-red-default'), PURPLE = await token(d, '--om-color-primary-default'), GREY = await token(d, '--om-color-on-surface-secondary')

    await step('rest at 1440 with a mouse: L1 · L2 · L4 · L5 · L6', async () => {
      await rowOf(d, CHERYL).waitFor({ timeout: 8000 })
      const all = await readAll(d)
      ok(all.length >= 10, `the table's rows (${all.length})`)
      const shown = (k) => all.filter((r) => r[k] !== null && r[k] > 0.05).map((r) => r.id)
      ok(shown('sel').length === 0 && all.every((r) => r.sel === 0), 'L1 · no tick box in sight at rest (each still in the page)', shown('sel'))
      ok(shown('chev').length === 0 && all.every((r) => r.chev === 0), 'L2 · no stage chevron in sight at rest', shown('chev'))
      const boxes = all.filter((r) => r.box)
      ok(boxes.length > 0 && boxes.every((r) => clear(r.box.border) && clear(r.box.bg)), `L4 · every to-do box draws no border or fill at rest (${boxes.length})`, boxes.filter((r) => !clear(r.box.border) || !clear(r.box.bg)).slice(0, 2))
      const blanks = all.filter((r) => r.blank)
      ok(blanks.length > 0 && blanks.every((r) => r.blank.o === 1 && r.blank.text === '—' && r.add === 0 && r.addDisplay !== 'none' && r.addW > 0), `L5 · every lead with no to-do rests on "—", its "+ Add a to-do" out of sight but in place (${blanks.length})`, blanks.filter((r) => !(r.blank.o === 1 && r.add === 0)).slice(0, 2))
      const mores = all.filter((r) => r.more)
      ok(mores.length > 0 && mores.every((r) => r.more.o === 0), `L6 · the person-plus beside avatars is out of sight at rest (${mores.length})`, mores.filter((r) => r.more.o !== 0).map((r) => r.id))
      const lones = all.filter((r) => r.lone)
      ok(lones.length > 0 && lones.every((r) => r.lone.o === 1), `L6 · on a lead nobody owns the person-plus rests in sight (${lones.length})`)
      ok(lones.every((r) => r.lone.color === GREY && r.lone.color !== PURPLE), 'L6 · …grey (the house IconButton\'s secondary ink), not purple', lones.map((r) => r.lone.color))
      ok(all.every((r) => r.actions === 0), 'Edit + ⋮ still wait for the pointer (unchanged)')
      // the head
      const head = await d.locator(`${TABLE} [role="columnheader"]`).evaluateAll((hs) => hs.map((h) => { const g = h.querySelector('[class*="__sortGlyph"]'); const s = h.querySelector('[class*="__headSelBox"]'); return { col: h.getAttribute('data-col'), glyph: g ? Number(getComputedStyle(g).opacity) : null, sel: s ? Number(getComputedStyle(s).opacity) : null, sorted: !!h.querySelector('[data-sorted]') } }))
      ok(head.find((h) => h.col === 'name')?.sel === 0, 'L1 · the head\'s select-all box out of sight at rest')
      ok(head.filter((h) => h.glyph !== null).length >= 3 && head.filter((h) => h.glyph !== null).every((h) => h.glyph === 0), 'L3 · no sort arrow in sight at rest (nothing sorted)', head)
      // words
      const tableText = await d.locator(TABLE).innerText()
      ok(!/\bOverdue\b/.test(tableText), 'L4 · no "Overdue" tag in the table')
      /* (the calm round's landing 2026-11-21, a deliberate change) a lead whose to-do is late as the probe runs — on a base restored to now,
         Cheryl's call-back can still be due later today */
      const LATE = sql(`select l.id from leads l join lead_tasks t on t.lead_id = l.id and t.done = 0 and t.due_at is not null and t.due_at < strftime('%s','now') where l.deleted_at is null and coalesce(l.direct,0) = 0 and l.stage not in ('Won','On Hold','Lost') order by l.id limit 1`)
      const cheryl = rowOf(d, LATE || CHERYL)
      const late = cheryl.getByTestId('lead-task-late')
      ok(await late.count() === 1 && (await late.innerText()).trim() === '· overdue', 'L4 · an overdue to-do says "· overdue"', LATE)   // (Overdue again 2026-11-25, a deliberate change)
      const lateLook = await late.evaluate((el) => { const s = getComputedStyle(el); const t = el.parentElement.querySelector('[class*="__taskText"]').getBoundingClientRect(); const b = el.getBoundingClientRect(); return { color: s.color, size: s.fontSize, weight: s.fontWeight, transform: s.textTransform, border: s.borderTopWidth, bg: s.backgroundColor, gap: Math.round(b.left - t.right) } })
      ok(lateLook.color === RED && lateLook.size === '14px' && lateLook.transform === 'none' && lateLook.border === '0px' && clear(lateLook.bg), '…in red words in the body type — no capitals, no tag', lateLook)
      ok(lateLook.gap >= 0 && lateLook.gap <= 12, '…right after the title', lateLook.gap)
      const lefts = await d.locator(TABLE).evaluate((t) => {
        const col = [...t.querySelectorAll('[role="columnheader"]')].findIndex((h) => h.getAttribute('data-col') === 'tasks')
        const head = t.querySelectorAll('[role="columnheader"]')[col].querySelector('[class*="__hLabel"]').getBoundingClientRect().left
        const titles = [...t.querySelectorAll('[class*="__taskText"]')].map((e) => Math.round(e.getBoundingClientRect().left - head))
        const blanks = [...t.querySelectorAll('[data-testid="lead-task-blank"]')].map((e) => Math.round(e.getBoundingClientRect().left - head))
        return { titles: [...new Set(titles)], blanks: [...new Set(blanks)] }
      })
      ok(lefts.titles.every((x) => Math.abs(x) <= 1) && lefts.blanks.every((x) => Math.abs(x) <= 1), 'L4 · resting as a line, every title starts where the column\'s head and its "—" do', lefts)
      const olivia = rowOf(d, OLIVIA)
      ok(/^\+2$/.test((await olivia.locator('[class*="__taskMore"]').innerText().catch(() => '')).trim()), 'L4 · the grey "+n" stays (Olivia: +2)')
      // L7 on the page
      const lc = await d.locator(`${TABLE} [data-testid="lead-last-when"]`).allInnerTexts()
      ok(lc.length > 0 && lc.every((t) => DAY_RX.test(t.trim())), `L7 · every Last contact reads as people say it (${lc.length})`, lc.filter((t) => !DAY_RX.test(t.trim())).slice(0, 4))
      ok(lc.every((t) => !/’(\d\d)/.test(t) || !t.includes(`’${thisYear}`)), 'L7 · the year only when it isn\'t this one', lc.filter((t) => t.includes(`’${thisYear}`)))
      ok(!lc.some((t) => t.includes('・')), 'L7 · the old "16 Nov ’26・11:30 AM" form is gone at a desk')
      const whole = await d.locator(`${TABLE} [data-testid="lead-last-when"]`).evaluateAll((els) => els.every((e) => e.scrollWidth <= e.clientWidth + 1))
      ok(whole, 'L7 · each day and time stands whole at 1440 (never cut)')
      // nothing removed: the phone under the name, the unseen band, Edit + ⋮ handles
      ok(await d.locator(`${TABLE} [role="row"][data-highlight]`).count() >= 1, 'an unseen lead keeps its purple band')
      ok(await d.getByTestId('lead-row-edit').count() === all.length, 'every row keeps its Edit (lead-row-edit)')
      ok(!(await sideways(d)), 'no sideways scroll at 1440')
      await shot(d, '1440-rest')
    })

    await step('hover a row at 1440: its tools come, nothing moves', async () => {
      const row = rowOf(d, CHERYL)
      await row.evaluate((r) => r.scrollIntoView({ block: 'center' })); await away(d)
      const before = await cellBoxes(row)
      await row.locator('[role="cell"]').nth(4).hover(); await d.waitForTimeout(450)
      const r = await readRow(row)
      ok(r.sel === 1, 'L1 · the hovered row shows its tick box', r.sel)
      ok(r.chev === 1, 'L2 · …its stage chevron', r.chev)
      ok(r.box && !clear(r.box.border), 'L4 · …the to-do\'s box (its border)', r.box)
      ok(r.more && r.more.o === 1 && r.more.color === GREY, 'L6 · …the grey person-plus beside the avatars', r.more)
      ok(r.actions === 1, '…and Edit + ⋮ (unchanged)')
      ok(await cellBoxes(row) === before, 'N · no cell moved or grew on hover', { before, after: await cellBoxes(row) })
      const others = (await readAll(d)).filter((x) => x.id !== CHERYL)
      ok(others.every((x) => x.sel === 0 && x.chev === 0), 'the other rows stay at rest')
      await shot(d, '1440-row-hovered')
      // a to-do-less row: the button takes the blank's place
      const gavin = rowOf(d, GAVIN)
      await away(d)
      const gb = await cellBoxes(gavin)
      await gavin.locator('[role="cell"]').nth(4).hover(); await d.waitForTimeout(450)
      const g = await readRow(gavin)
      ok(g.add === 1 && g.blank.o === 0, 'L5 · on the row\'s hover "+ Add a to-do" takes the blank\'s place', g)
      ok(await cellBoxes(gavin) === gb, 'N · …in the same place (no cell moved)')
      // the head: hover shows every arrow and the select-all box
      await d.locator(`${TABLE} [role="columnheader"][data-col="budget"]`).hover(); await d.waitForTimeout(450)
      const hh = await d.locator(`${TABLE} [role="columnheader"]`).evaluateAll((hs) => hs.map((h) => { const g = h.querySelector('[class*="__sortGlyph"]'); const s = h.querySelector('[class*="__headSelBox"]'); return { glyph: g ? Number(getComputedStyle(g).opacity) : null, sel: s ? Number(getComputedStyle(s).opacity) : null } }))
      ok(hh.filter((h) => h.glyph !== null).every((h) => h.glyph === 1), 'L3 · on the head\'s hover every sortable head shows its arrow')
      ok(hh.some((h) => h.sel === 1), 'L1 · …and the select-all box')
      await away(d)
    })

    await step('L3 · a sorted column keeps its arrow; the words still sort', async () => {
      await d.locator(`${TABLE} [role="columnheader"][data-col="lastContact"] button`).first().click(); await settle(d, 500)
      await away(d)
      const hs = await d.locator(`${TABLE} [role="columnheader"]`).evaluateAll((hs) => hs.map((h) => { const g = h.querySelector('[class*="__sortGlyph"]'); return { col: h.getAttribute('data-col'), glyph: g ? Number(getComputedStyle(g).opacity) : null, sorted: !!h.querySelector('[data-sorted]'), icon: g?.textContent } }))
      const lc = hs.find((h) => h.col === 'lastContact')
      ok(lc?.sorted && lc.glyph === 1 && lc.icon === 'arrow_upward', 'the sorted column shows its arrow at rest (Last contact ↑)', lc)
      ok(hs.filter((h) => h.glyph !== null && h.col !== 'lastContact').every((h) => h.glyph === 0), 'the other heads\' arrows still wait')
      ok(/col=lastContact/.test(d.url()), 'the sort lives in the address (unchanged)', d.url())
      // keyboard focus on an unsorted head's button shows its arrow
      await go(d, '/leads?view=table'); await away(d)
      await d.locator(`${TABLE} [role="columnheader"][data-col="name"] button`).first().focus()
      let onStage = false
      for (let i = 0; i < 8 && !onStage; i++) { await d.keyboard.press('Tab'); onStage = await d.evaluate(() => !!document.activeElement?.closest('[role="columnheader"][data-col="stage"]') && document.activeElement.tagName === 'BUTTON') }
      await d.waitForTimeout(450)   // the arrow fades in (--motion-hover)
      const sg = await d.locator(`${TABLE} [role="columnheader"][data-col="stage"] [class*="__sortGlyph"]`).evaluate((g) => Number(getComputedStyle(g).opacity))
      ok(onStage && sg === 1, 'a Tab onto an unsorted head\'s button shows its arrow', { onStage, sg })
      await away(d)
    })

    await step('focus within a row (a keyboard) shows its tools; a Tab onto "+ Add a to-do" shows it', async () => {
      const cheryl = rowOf(d, CHERYL)
      /* (the calm Leads follow-ups 2026-11-21, a deliberate change) keyboard focus only — reached by a key (Shift+Tab, Tab), not a script's focus() */
      await cheryl.locator('[data-kb="move-stage"] button').focus(); await d.keyboard.press('Shift+Tab'); await d.keyboard.press('Tab'); await d.waitForTimeout(400)
      const r = await readRow(cheryl)
      ok(r.sel === 1 && r.chev === 1 && r.more?.o === 1 && !clear(r.box.border), 'focus within the row: the box, the chevron, the person-plus and the to-do\'s box', r)
      await away(d)
      const gavin = rowOf(d, GAVIN)
      const add = gavin.locator('button[aria-label^="New to-do for"]')   // (the consistency round 2026-11-25, a deliberate change)
      await gavin.locator('[data-kb="move-stage"] button').focus()
      let reached = false
      for (let i = 0; i < 6 && !reached; i++) { await d.keyboard.press('Tab'); reached = await add.evaluate((el) => document.activeElement === el) }
      await d.waitForTimeout(400)
      const g = await readRow(gavin)
      ok(reached && g.add === 1 && g.blank.o === 0, 'L5 · Tab reaches "+ Add a to-do" itself, in sight, the blank gone', { reached, g })
      ok(await d.getByRole('button', { name: /^New to-do for Gavin See$/ }).count() === 1, 'L5 · its name ("New to-do for {name}")')   // (the consistency round 2026-11-25, a deliberate change)
      await away(d)
    })

    await step('while a row\'s picker is open its tools stay (the stage menu · the to-do popover · the Assign card)', async () => {
      const cheryl = rowOf(d, CHERYL)
      await cheryl.locator('[role="cell"]').nth(4).hover()
      await cheryl.locator('[data-kb="move-stage"]').click(); await settle(d, 500)
      ok(await d.getByRole('menu').count() >= 1, 'L2 · the stage word still opens the stage menu')
      await d.mouse.move(720, 12); await d.waitForTimeout(450)
      ok((await readRow(cheryl)).chev === 1, 'L2 · the chevron stays while the menu is open')
      await d.keyboard.press('Escape'); await away(d)
      ok((await readRow(cheryl)).chev === 0, '…and rests again once it closes')
      // the to-do popover from the box
      await cheryl.locator('[role="cell"]').nth(4).hover()
      await cheryl.locator('[class*="__taskBox"]').click(); await settle(d, 600)
      const pop = d.getByRole('dialog', { name: /^To-dos for Cheryl Lim/ })
      ok(await pop.count() === 1, 'L4 · the box opens the to-dos popover (as today)')
      await d.mouse.move(720, 12); await d.waitForTimeout(450)
      const rb = await readRow(cheryl)
      ok(rb.box && !clear(rb.box.border), 'L4 · its box stays while the popover is open', rb.box)
      await pop.getByRole('button', { name: 'Close', exact: true }).first().click(); await settle(d, 400); await away(d)
      const rb2 = await readRow(cheryl)
      ok(await pop.count() === 0 && clear(rb2.box.border), '…and rests again once it closes', rb2.box)
      // "+ Add a to-do"'s popover
      const gavin = rowOf(d, GAVIN)
      await gavin.locator('[role="cell"]').nth(4).hover()
      await gavin.locator('button[aria-label^="New to-do for"]').click(); await settle(d, 600)   // (the consistency round 2026-11-25, a deliberate change)
      const gpop = d.getByRole('dialog', { name: /^To-dos for Gavin See/ })
      ok(await gpop.count() === 1, 'L5 · "+ Add a to-do" opens the same popover')
      await d.mouse.move(720, 12); await d.waitForTimeout(450)
      const gr = await readRow(gavin)
      ok(gr.add === 1 && gr.blank.o === 0, 'L5 · …and stays in sight while it is open', gr)
      await gpop.getByRole('button', { name: 'Close', exact: true }).first().click(); await settle(d, 400); await away(d)
      const gr2 = await readRow(gavin)
      ok(await gpop.count() === 0 && gr2.add === 0 && gr2.blank.o === 1, '…closed, the blank is back', gr2)
      // the Assign card
      await cheryl.locator('[role="cell"]').nth(4).hover()
      await cheryl.getByTestId('lead-row-assign-more').click(); await settle(d, 500)
      ok(await d.getByRole('dialog', { name: 'Assign members' }).count() === 1, 'L6 · the person-plus opens the Assign card (as today)')
      await d.mouse.move(720, 12); await d.waitForTimeout(450)
      ok((await readRow(cheryl)).more?.o === 1, 'L6 · it stays in sight while the card is open')
      await d.keyboard.press('Escape'); await settle(d, 400); await away(d)
      ok((await readRow(cheryl)).more?.o === 0, '…and rests again once it closes')
      // a lead nobody owns: its person-plus at rest opens the same card
      await rowOf(d, OLIVIA).getByTestId('lead-row-assign').click(); await settle(d, 500)
      ok(await d.getByRole('dialog', { name: 'Assign members' }).count() === 1, 'L6 · on a lead nobody owns the resting person-plus opens it too')
      await d.keyboard.press('Escape'); await settle(d, 400); await away(d)
    })

    await step('one row selected: every row\'s box shows, the head\'s too; the bulk bar (unchanged)', async () => {
      const gavin = rowOf(d, GAVIN)
      await gavin.locator('[role="cell"]').nth(4).hover()
      await gavin.getByRole('checkbox', { name: /^Select / }).click({ force: true }); await settle(d, 500)
      await d.mouse.move(720, 12); await d.waitForTimeout(450)
      const all = await readAll(d)
      ok(all.every((r) => r.sel === 1), `L1 · while anything is selected every row shows its box (${all.filter((r) => r.sel === 1).length}/${all.length})`)
      const headSel = await d.locator(`${TABLE} [class*="__headSelBox"]`).evaluate((s) => Number(getComputedStyle(s).opacity))
      ok(headSel === 1, 'L1 · …and the head\'s select-all box')
      ok(await d.locator('[role="toolbar"][aria-label="1 selected"]').count() === 1, 'the bulk bar (unchanged)')
      await shot(d, '1440-one-selected')
      await gavin.getByRole('checkbox', { name: /^Select / }).click({ force: true }); await settle(d, 400); await away(d)
      ok((await readAll(d)).every((r) => r.sel === 0), 'unticked, the boxes rest again')
    })

    await step('L7 · Next follow-up in the To-dos list\'s due words (switched on in Column settings)', async () => {
      await d.evaluate(() => localStorage.setItem('om.columns.leads', JSON.stringify(['name', 'stage', 'tasks', 'assignees', 'lastContact', 'nextFollowUp', 'budget'].map((k) => ({ key: k, visible: true, pinned: k === 'name' })))))
      await go(d, '/leads?view=table'); await away(d)
      const nf = await d.locator(`${TABLE} [data-testid="lead-next-when"]`).evaluateAll((els) => els.map((e) => ({ t: e.textContent.trim(), color: getComputedStyle(e).color, sub: e.closest('[role="cell"]').querySelectorAll('[class*="__sub"]').length ? e.closest('[role="cell"]').querySelector('[class*="__sub"]').textContent.trim() : null })))
      ok(nf.length > 0 && nf.every((x) => DUE_RX.test(x.t)), `every Next follow-up reads in the due words (${nf.length})`, nf.filter((x) => !DUE_RX.test(x.t)).slice(0, 3))
      ok(nf.filter((x) => x.t.endsWith('· overdue')).every((x) => x.color === RED), 'an overdue one says "· overdue", in red')   // (Overdue again 2026-11-25, a deliberate change)
      ok(nf.filter((x) => /^(Today|Tomorrow)/.test(x.t)).every((x) => x.sub === null), 'Today / Tomorrow say it once (no "today" under them)')
      ok(nf.filter((x) => !/^(Today|Tomorrow)/.test(x.t)).every((x) => x.sub && /^(in \d+ days|\d+ days? overdue)$/.test(x.sub)), 'the others keep how far off under them', nf.filter((x) => !/^(Today|Tomorrow)/.test(x.t)).map((x) => x.sub).slice(0, 4))   // (Overdue again 2026-11-25, a deliberate change)
      await d.evaluate(() => localStorage.removeItem('om.columns.leads'))
    })

    await step('N · no sideways scroll at 1280', async () => {
      await d.setViewportSize({ width: 1280, height: 900 }); await go(d, '/leads?view=table'); await away(d)
      ok(!(await sideways(d)), 'the page never runs sideways at 1280')
      await d.setViewportSize({ width: 1440, height: 1024 })
    })

    /* ── The calm Leads follow-ups (2026-11-21), lane F1 ──────────────────────────────────────────────────────────────────────────────── */
    const OPEN_SQL = `select count(*) from leads where deleted_at is null and direct = 0 and stage not in ('Won', 'On Hold', 'Lost')`
    const openN = Number(sql(OPEN_SQL)), allN = Number(sql(`select count(*) from leads where deleted_at is null and direct = 0`))
    const LOST = sql(`select id || '|' || name from leads where deleted_at is null and direct = 0 and stage = 'Lost' order by created_at desc limit 1`).split('|')
    const pill = (p) => p.locator('button[aria-haspopup="menu"]').filter({ hasText: / · \d+/ }).first()
    const pillWords = async (p) => (await pill(p).locator('[class*="__label"]').innerText()).trim()
    const dotted = async (p) => await pill(p).locator('.visually-hidden').count() === 1
    const stagesShown = (p) => p.locator(`${TABLE} [data-kb="move-stage"]`).evaluateAll((els) => els.map((e) => e.textContent.replace(/keyboard_arrow_\w+/g, '').trim()))   // the word, not the chevron's ligature
    const pointerAway = async (p) => { await p.mouse.move(720, 12); await p.waitForTimeout(450) }   // the pointer only — the focus stays where the press left it
    const searchBox = (p) => p.locator('input[aria-label="Search leads"]').first()

    /* (the standard page 2026-11-25, a deliberate change) OpenMaison's standard again: the demo's listing opens on Open leads (round 9's All leads is Urban Home Design's option,
       Settings › Menu › the lists open on — its probe is pl); b190504d's F1 lines put back */
    await step('F1 · Open leads is the List view\'s default: its count, its rows, no dot', async () => {
      await go(d, '/leads'); await away(d)
      ok(openN > 0 && openN < allN, `the base has open and closed leads (${openN} of ${allN})`)
      ok(await pillWords(d) === `Open leads · ${openN}`, `the pill reads "Open leads · ${openN}" (the DB's count: not Won, On Hold or Lost)`, await pillWords(d))   // (the standard page 2026-11-25, a deliberate change)
      ok(!(await dotted(d)), '…without the applied dot (it is the default)')
      ok(await d.locator(`${TABLE} [role="row"][data-kb-id]`).count() === openN, `the table holds exactly those ${openN} leads`)   // (the standard page 2026-11-25, a deliberate change)
      const st = await stagesShown(d)
      ok(st.length === openN && st.every((x) => /^(New|Contacted|Met|Quote Sent)$/.test(x)), 'every one New, Contacted, Met or Quote Sent — no Won, On Hold or Lost', [...new Set(st)])   // (the standard page 2026-11-25, a deliberate change)
      ok(!/[?&]scope=/.test(d.url()), 'the default writes no scope into the address', d.url())
      await shot(d, 'f1-1440-open-leads-rest')
      await pill(d).click(); await d.waitForTimeout(350)
      const radios = d.getByRole('menuitemradio')
      const first = (await radios.nth(0).innerText()).trim(), second = (await radios.nth(1).innerText()).trim()
      ok(/^Open leads\s*\n?\s*\d+$/.test(first) && first.endsWith(String(openN)), 'the menu\'s first row: "Open leads" with its count', first)   // (the standard page 2026-11-25, a deliberate change)
      ok(await radios.nth(0).getAttribute('aria-checked') === 'true', '…checked')
      ok(/^All leads/.test(second) && second.endsWith(String(allN)), 'the second row: "All leads" with its count', second)   // (the standard page 2026-11-25, a deliberate change)
      ok(/Mine/.test((await radios.nth(2).innerText()).trim()), 'Mine after them, then the rest as before')
      await radios.nth(1).click(); await settle(d, 500)
      ok(await pillWords(d) === `All leads · ${allN}` && await dotted(d), `All leads: "All leads · ${allN}", with the dot (off the default)`, await pillWords(d))   // (the standard page 2026-11-25, a deliberate change)
      ok(await d.locator(`${TABLE} [role="row"][data-kb-id]`).count() === allN, '…every lead in the table')   // (the standard page 2026-11-25, a deliberate change)
      await d.waitForTimeout(300)
      ok(/[?&]scope=all\b/.test(d.url()), 'All leads lives in the address (?scope=all)', d.url())   // (the standard page 2026-11-25, a deliberate change)
      await pill(d).click(); await d.waitForTimeout(350)
      await d.getByRole('menuitemradio').nth(0).click(); await settle(d, 500); await d.waitForTimeout(300)
      ok(await pillWords(d) === `Open leads · ${openN}` && !(await dotted(d)) && !/[?&]scope=/.test(d.url()), 'Open leads again: no dot, no scope in the address', d.url())   // (the standard page 2026-11-25, a deliberate change)
    })

    await step('F1 · the address: ?scope=all lands on All leads; ?scope=unseen and a bare /leads still land', async () => {
      await go(d, '/leads?scope=all'); await away(d)
      ok(await pillWords(d) === `All leads · ${allN}` && await dotted(d), '?scope=all lands on All leads (the dot says the list isn\'t the default)', await pillWords(d))   // (the standard page 2026-11-25, a deliberate change)
      ok(await d.locator(`${TABLE} [role="row"][data-kb-id]`).count() === allN, '…with every lead')
      await go(d, '/leads?scope=unseen'); await away(d)
      ok(/^Not opened yet · \d+$/.test(await pillWords(d)) && await dotted(d), '?scope=unseen (the rail\'s dot) lands on Not opened yet, as before', await pillWords(d))
      await go(d, '/leads?scope=lost'); await away(d)
      ok(/^Lost · \d+$/.test(await pillWords(d)), '?scope=lost (⌘K\'s Lost leads) lands on Lost, as before', await pillWords(d))
      await go(d, '/leads?scope=open'); await away(d)
      ok(await pillWords(d) === `Open leads · ${openN}` && !(await dotted(d)), '?scope=open lands on Open leads', await pillWords(d))   // (the standard page 2026-11-25, a deliberate change)
    })

    await step('F1 · a search on Open leads looks across every lead; on a stage it narrows within it', async () => {
      await go(d, '/leads'); await away(d)
      const [lostId, lostName] = LOST
      ok(!!lostId && await rowOf(d, lostId).count() === 0, `the Lost lead (${lostName}) is not on Open leads at rest`)   // (the standard page 2026-11-25, a deliberate change)
      await searchBox(d).fill(lostName); await settle(d, 700)
      const row = rowOf(d, lostId)
      ok(await row.count() === 1, `a search for "${lostName}" on Open leads finds the Lost lead`)   // (the standard page 2026-11-25, a deliberate change)
      const lostWord = await row.locator('[data-kb="move-stage"]').evaluate((e) => e.textContent.replace(/keyboard_arrow_\w+/g, '').trim()).catch(() => '')
      ok(lostWord === 'Lost', '…and its Stage says where it is (Lost)', lostWord)
      await shot(d, 'f1-1440-search-finds-lost')
      await searchBox(d).fill(''); await settle(d, 500)
      ok(await rowOf(d, lostId).count() === 0 && await pillWords(d) === `Open leads · ${openN}`, 'cleared, Open leads again')   // (the standard page 2026-11-25, a deliberate change)
      await go(d, '/leads?scope=contacted'); await away(d)
      await searchBox(d).fill(lostName); await settle(d, 700)
      ok(await rowOf(d, lostId).count() === 0, 'a search on a stage (Contacted) narrows within it — the Lost lead isn\'t found there (as before)')
      await searchBox(d).fill(''); await settle(d, 300)
    })

    await step('F1 · the Kanban keeps All leads as its default; Open leads picked there is a scope', async () => {
      await go(d, '/leads?view=kanban'); await away(d)
      ok(await pillWords(d) === `All leads · ${allN}` && !(await dotted(d)), `the Kanban opens on "All leads · ${allN}", no dot`, await pillWords(d))
      await pill(d).click(); await d.waitForTimeout(350)
      ok(await d.getByRole('menuitemradio').nth(1).getAttribute('aria-checked') === 'true', '…its menu checks All leads')   // (the standard page 2026-11-25, a deliberate change)
      await d.getByRole('menuitemradio').nth(0).click(); await settle(d, 500); await d.waitForTimeout(300)
      ok(await pillWords(d) === `Open leads · ${openN}` && await dotted(d) && /[?&]scope=open\b/.test(d.url()), 'Open leads on the Kanban: the dot, ?scope=open', d.url())
      await go(d, '/leads?view=table'); await away(d)
    })

    await step('F2 · the Kanban card says "· overdue" (no Overdue tag)', async () => {   // (Overdue again 2026-11-25, a deliberate change)
      await go(d, '/leads?view=kanban'); await away(d)
      const late = d.getByTestId('lead-task-late')
      ok(await late.count() >= 1, `overdue to-dos on the board say "· overdue" (${await late.count()})`)   // (Overdue again 2026-11-25, a deliberate change)
      const look = await late.first().evaluate((el) => { const s = getComputedStyle(el); const t = el.parentElement.querySelector('[class*="cardTaskText"]').getBoundingClientRect(); const b = el.getBoundingClientRect(); return { text: el.textContent.trim(), color: s.color, size: s.fontSize, transform: s.textTransform, border: s.borderTopWidth, gap: Math.round(b.left - t.right) } })
      ok(look.text === '· overdue' && look.color === RED && look.size === '14px' && look.transform === 'none' && look.border === '0px', '…in the table\'s red words, body type, no tag', look)   // (Overdue again 2026-11-25, a deliberate change)
      ok(look.gap >= 0 && look.gap <= 12, '…right after the title', look.gap)
      /* (r19 2026-12-03, a deliberate change — REG-8142) the needs strip's "Overdue follow-ups" pill sits above the board: the board itself wears no Overdue tag */
      const boardWords = (pg) => pg.locator('main').evaluate((m) => { const st = [...m.querySelectorAll('[data-testid="needs-strip"]')]; st.forEach((x) => { x.dataset.wasDisplay = x.style.display; x.style.display = 'none' }); const t = m.innerText; st.forEach((x) => { x.style.display = x.dataset.wasDisplay ?? '' }); return t })
      ok(!/\bOverdue\b/.test(await boardWords(d)), 'no "Overdue" tag on the board (r19 2026-12-03, a deliberate change: the strip aside)')
      await late.first().evaluate((el) => el.closest('[data-kb-id], [class*="__card"]')?.scrollIntoView({ block: 'center' }))
      await d.waitForTimeout(300); await shot(d, 'f2-kanban-card')
      await go(d, '/leads?view=table'); await away(d)
    })

    await step('F3 · a last contact from another year drops its weekday (and stands whole at 1440)', async () => {
      const lid = sql(`select id from leads l where deleted_at is null and direct = 0 and stage = 'New' and not exists (select 1 from lead_notes n where n.lead_id = l.id and n.kind = 'contact') and not exists (select 1 from stage_logs g where g.lead_id = l.id and g.to_stage = 'Contacted') order by created_at desc limit 1`)
      ok(!!lid, 'a New lead with no contact yet')
      const at = Math.floor(Date.UTC(2025, 11, 30, 10, 0) / 1000)   // 30 Dec 2025, midday or so in every studio's zone
      sql(`insert into lead_notes (id, lead_id, kind, title, body, channel, contacted_at, outcome, author_id, created_at) values ('f1-probe-note', '${lid}', 'contact', '', '', 'WhatsApp', ${at}, 'Callback requested', 'dane', ${at})`)
      try {
        await go(d, '/leads'); await away(d)
        const cell = rowOf(d, lid).getByTestId('lead-last-when')
        const t = (await cell.innerText().catch(() => '')).trim()
        ok(/^30 Dec ’25 · \d{1,2}:\d{2} [AP]M$/.test(t), `another year: "30 Dec ’25 · …" — no weekday (${t})`, t)
        ok(await cell.evaluate((e) => e.scrollWidth <= e.clientWidth + 1).catch(() => false), '…whole in the column at 1440')
      } finally { sql(`delete from lead_notes where id = 'f1-probe-note'`) }
    })

    await step('F4 · Created reads "Mon 16 Nov"; the search finds it by those words and by the old "16 Nov ’26"', async () => {
      await d.evaluate(() => localStorage.setItem('om.columns.leads', JSON.stringify(['name', 'stage', 'tasks', 'assignees', 'lastContact', 'budget', 'created'].map((k) => ({ key: k, visible: true, pinned: k === 'name' })))))
      await go(d, '/leads'); await away(d)
      const cr = await d.locator(`${TABLE} [data-testid="lead-created-when"]`).allInnerTexts()
      const THIS = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/, OTHER = /^\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) ’\d\d$/
      ok(cr.length > 0 && cr.every((x) => THIS.test(x.trim()) || OTHER.test(x.trim())), `every Created reads as the other dates ("Mon 16 Nov") (${cr.length})`, cr.filter((x) => !THIS.test(x.trim()) && !OTHER.test(x.trim())).slice(0, 3))
      ok(!cr.some((x) => x.includes(`’${thisYear}`)), '…the year only when it isn\'t this one')
      ok(await d.locator(`${TABLE} [data-testid="lead-created-when"]`).evaluateAll((els) => els.every((e) => e.scrollWidth <= e.clientWidth + 1)), '…each whole in its column')
      // one lead: its new words and its old form both find it
      const [id, ts] = sql(`select id || '|' || created_at from leads where deleted_at is null and direct = 0 and stage = 'Contacted' order by created_at desc limit 1`).split('|')
      const words = (await rowOf(d, id).getByTestId('lead-created-when').innerText()).trim()
      const c = new Date(Number(ts) * 1000)
      const old = `${c.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][c.getMonth()]} ’${String(c.getFullYear()).slice(2)}`
      for (const q of [words, old]) {
        await searchBox(d).fill(q); await settle(d, 600)
        ok(await rowOf(d, id).count() === 1, `the search "${q}" finds the lead created that day`)
      }
      await searchBox(d).fill(''); await settle(d, 400)
      // another year: no weekday
      const prior = sql(`select created_at from leads where id = '${id}'`)
      sql(`update leads set created_at = ${Math.floor(Date.UTC(2025, 11, 30, 10, 0) / 1000)} where id = '${id}'`)
      try {
        await go(d, '/leads'); await away(d)
        const t = (await rowOf(d, id).getByTestId('lead-created-when').innerText().catch(() => '')).trim()
        ok(t === '30 Dec ’25', `created another year: "30 Dec ’25" (${t})`, t)
        await searchBox(d).fill('30 Dec ’25'); await settle(d, 600)
        ok(await rowOf(d, id).count() === 1, '…and the search finds it by those words')
        await searchBox(d).fill(''); await settle(d, 300)
      } finally { sql(`update leads set created_at = ${prior} where id = '${id}'`) }
      await d.evaluate(() => localStorage.removeItem('om.columns.leads'))
    })

    await step('F5 · the Leads listing: a mouse press leaves the row calm; a Tab shows its tools', async () => {
      await go(d, '/leads'); await away(d)
      const gavin = rowOf(d, GAVIN)
      await gavin.evaluate((r) => r.scrollIntoView({ block: 'center' }))
      await gavin.locator('[role="cell"]').nth(4).hover(); await d.waitForTimeout(300)
      const box = gavin.getByRole('checkbox', { name: /^Select / })
      await box.click({ force: true }); await d.waitForTimeout(250); await box.click({ force: true }); await d.waitForTimeout(250)
      await pointerAway(d)
      const inRow = await gavin.evaluate((r) => r.contains(document.activeElement))
      const g = await readRow(gavin)
      ok(inRow, 'the tick and the untick leave the focus in the row (the case the rule is for)')
      ok(g.sel === 0 && g.chev === 0 && g.add === 0 && g.blank?.o === 1, 'a mouse press leaves the row calm once the pointer goes: no box, no chevron, the blank back', g)
      await d.keyboard.press('Tab'); await d.waitForTimeout(450)
      const lit = await d.evaluate((src) => { const read = eval(`(${src})`); const r = document.activeElement?.closest('[role="row"][data-kb-id]'); return r ? read(r) : null }, READ_ROW.toString())
      ok(!!lit && lit.sel === 1 && lit.chev === 1, 'a Tab onto the row\'s next control shows its tools (keyboard focus)', lit)
      await away(d)
      // a popover closed by a mouse press on its Close hands focus back to its box: the row rests
      const cheryl = rowOf(d, CHERYL)
      await cheryl.locator('[role="cell"]').nth(4).hover()
      await cheryl.locator('[class*="__taskBox"]').click(); await settle(d, 600)
      const pop = d.getByRole('dialog', { name: /^To-dos for Cheryl Lim/ })
      await pop.getByRole('button', { name: 'Close', exact: true }).first().click(); await settle(d, 400)
      await pointerAway(d)
      const c = await readRow(cheryl)
      ok(await pop.count() === 0 && clear(c.box.border) && c.sel === 0 && c.chev === 0, 'the to-dos popover closed by a mouse press: the row rests again, with no blur', c)
      ok(c.actions === 0, '…Edit + ⋮ too (keyboard focus only)', c.actions)
      await shot(d, 'f5-1440-after-mouse-press')
    })

    await step('F5 · the To-dos list: a mouse press leaves the row calm; a Tab shows its tools', async () => {
      await go(d, '/tasks'); await away(d)
      const row = d.locator('[data-testid="task-row"]').first()
      await row.waitFor({ timeout: 8000 })
      const read = (loc) => loc.evaluate((r) => { const eff = (el) => { if (!el) return null; let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return Math.round(o * 100) / 100 }; return { sel: eff(r.querySelector('[data-kb-select] > span')), actions: eff(r.querySelector('[class*="actions"]')), rest: [...r.querySelectorAll('[class*="__rest"]')].map(eff) } })
      await row.hover(); await d.waitForTimeout(250)
      const box = row.getByRole('checkbox').first()
      await box.click({ force: true }); await d.waitForTimeout(250); await box.click({ force: true }); await d.waitForTimeout(250)
      await pointerAway(d)
      const inRow = await row.evaluate((r) => r.contains(document.activeElement))
      const r = await read(row)
      ok(inRow, 'the tick and the untick leave the focus in the row')
      ok(r.sel === 0 && r.actions === 0 && r.rest.every((x) => x === 0), 'a mouse press leaves the To-dos row calm once the pointer goes (box, ⋮, its waiting tools)', r)
      await d.keyboard.press('Tab'); await d.waitForTimeout(450)
      const lit = await d.evaluate(() => { const r = document.activeElement?.closest('[data-testid="task-row"]'); if (!r) return null; const eff = (el) => { if (!el) return null; let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return Math.round(o * 100) / 100 }; return { sel: eff(r.querySelector('[data-kb-select] > span')), actions: eff(r.querySelector('[class*="actions"]')) } })
      ok(!!lit && lit.sel === 1 && lit.actions === 1, 'a Tab onto the row\'s next control shows its tools (keyboard focus)', lit)
      await away(d)
      await row.hover(); await d.waitForTimeout(250)
      const h = await read(row)
      ok(h.sel === 1 && h.actions === 1, 'hover still shows them (unchanged)', h)
      await away(d)
    })

    await step('the Kanban keeps its own card (its box and its words)', async () => {
      await go(d, '/leads?view=kanban')
      ok(await d.locator(TABLE).count() === 0 && (await d.locator('main').innerText()).includes('Cheryl Lim'), 'the board shows (unchanged)')
      await go(d, '/leads?view=table')
    })
    await D.close()

    await step('G · the ghost draws the resting page: no tick boxes, no stage chevrons at a desk; the touch tablet\'s keeps them', async () => {
      const ghost = async (opts) => {
        const c = await b.newContext({ ...opts, reducedMotion: 'reduce' }); const p = await c.newPage()
        const url = `${BASE}/leads?view=table`
        await p.route((u) => u.href === url, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''); await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
        await p.goto(url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(900)
        const g = await p.evaluate(() => {
          const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
          const desk = [...document.querySelectorAll('[class*="__deskTable"]')].find(vis)
          const rows = desk ? [...desk.querySelectorAll('[class*="__row"]')] : []
          return {
            desk: !!desk, sel: [...document.querySelectorAll('[class*="__selSlot"]')].filter(vis).length,
            stageBones: rows.map((r) => r.children[1]?.children.length ?? -1),
          }
        })
        await c.close(); return g
      }
      const dg = await ghost({ viewport: { width: 1440, height: 1024 } })
      ok(dg.desk && dg.sel === 0, 'the desk ghost draws no tick box', dg)
      ok(dg.stageBones.length > 0 && dg.stageBones.every((n) => n === 1), 'the desk ghost\'s Stage is the word alone (no chevron)', dg.stageBones.slice(0, 4))
      const tg = await ghost({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      ok(!tg.desk && tg.sel > 0, 'the touch tablet\'s ghost keeps its boxes (unchanged)', tg)
    })

    await step('T · a finger: 768×1024 and 1024×768 touch keep everything at rest; 390 the cards', async () => {
      for (const [w, h] of [[768, 1024], [1024, 768]]) {
        const T = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
        const t = await T.newPage(); t.on('pageerror', (e) => errors.push(`${w} touch: ${e.message}`))
        await go(t, '/leads?view=table')
        await t.evaluate(() => localStorage.setItem('om.columns.leads.tablet', JSON.stringify(['name', 'stage', 'lastContact', 'nextFollowUp', 'assignees', 'tasks'].map((k) => ({ key: k, visible: true, pinned: k === 'name' })))))
        await go(t, '/leads?view=table')
        const all = await readAll(t)
        ok(all.length > 0 && all.every((r) => r.sel === 1 && r.chev === 1), `${w} touch: every row's tick box and stage chevron at rest (unchanged)`, all.filter((r) => r.sel !== 1 || r.chev !== 1).slice(0, 2))
        ok(all.filter((r) => r.box).every((r) => !clear(r.box.border)), `${w} touch: the to-do box keeps its border at rest`)
        ok(all.filter((r) => r.blank).every((r) => r.add === 1 && r.blank.display === 'none'), `${w} touch: "+ Add a to-do" at rest, no blank`)
        ok(all.filter((r) => r.more).every((r) => r.more.o === 1 && r.more.color === PURPLE) && all.filter((r) => r.lone).every((r) => r.lone.o === 1 && r.lone.color === PURPLE), `${w} touch: the person-plus at rest, purple (unchanged)`)
        const lc = await t.locator(`${TABLE} [data-testid="lead-last-when"]`).allInnerTexts()
        /* (the calm lists 2026-11-21, a deliberate change) a touch tablet says Last contact as the desk does now — "Tue 17 Nov · 11:30 AM" (was "17 Nov ’26・11:30 AM") */
        ok(lc.length > 0 && lc.every((x) => !x.includes('・') && / · \d{1,2}:\d\d [AP]M$/.test(x)), `${w} touch: Last contact in the desk's words`, lc.slice(0, 2))
        ok(!(await sideways(t)), `${w} touch: nothing runs sideways`)
        if (w === 1024) { await t.evaluate(() => localStorage.removeItem('om.columns.leads.tablet')); await go(t, '/leads?view=table'); await shot(t, '1024-touch-rest') }
        await T.close()
      }
      const M = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const m = await M.newPage(); m.on('pageerror', (e) => errors.push(`390: ${e.message}`))
      await go(m, '/leads')
      ok(await m.locator(TABLE).count() === 0 && await m.getByTestId('card-lines').count() > 0, '390 touch: the phone\'s cards, no table (unchanged)')
      /* (the calm Leads follow-ups 2026-11-21) F1 the phone opens on Open leads too · F2 its card says "· late" — (the standard page 2026-11-25, a deliberate change) the demo's default again */
      const openPhone = Number(sql(`select count(*) from leads where deleted_at is null and direct = 0 and stage not in ('Won', 'On Hold', 'Lost')`))
      const pw = (await m.locator('button[aria-haspopup="menu"]').filter({ hasText: / · \d+/ }).first().locator('[class*="__label"]').innerText()).trim()
      ok(pw === `Open leads · ${openPhone}`, `390: the pill reads "Open leads · ${openPhone}" (the standard page 2026-11-25, a deliberate change)`, pw)
      ok(await m.getByTestId('card-lines').count() === openPhone, `390: ${openPhone} cards, the open leads (the standard page 2026-11-25, a deliberate change)`)
      /* (the consistency round 2026-11-25, a deliberate change) A3-35 · R11: a card says "late" ONCE — its Next line in red when that line is late, else the box's "· late" right after the title */
      const lateCards = await m.locator('article[data-lead-card]').evaluateAll((els) => els.map((a) => ({ box: !!a.querySelector('[data-testid="lead-task-late"]'), next: !!a.querySelector('[data-line="next"][data-late]') })))
      ok(lateCards.some((c) => c.box || c.next) && lateCards.every((c) => !(c.box && c.next)), `390: an overdue card says "overdue" once (the Next line, or the box) — ${lateCards.filter((c) => c.next).length} by the Next line, ${lateCards.filter((c) => c.box).length} by the box`)   // (Overdue again 2026-11-25, a deliberate change)
      const pl = m.getByTestId('lead-task-late')
      if (await pl.count()) {
        const pLook = await pl.first().evaluate((el) => { const s = getComputedStyle(el); const t = el.parentElement.querySelector('[class*="__taskText"]').getBoundingClientRect(); const b = el.getBoundingClientRect(); return { text: el.textContent.trim(), color: s.color, size: s.fontSize, border: s.borderTopWidth, gap: Math.round(b.left - t.right) } })
        const RED390 = await token(m, '--om-color-tertiary-red-default')
        ok(pLook.text === '· overdue' && pLook.color === RED390 && pLook.border === '0px' && pLook.gap >= 0 && pLook.gap <= 12, '390: …in red words right after the title, no tag', pLook)   // (Overdue again 2026-11-25, a deliberate change)
      }
      const cardWords = await m.locator('main').evaluate((el) => { const st = [...el.querySelectorAll('[data-testid="needs-strip"]')]; st.forEach((x) => { x.dataset.wasDisplay = x.style.display; x.style.display = 'none' }); const t = el.innerText; st.forEach((x) => { x.style.display = x.dataset.wasDisplay ?? '' }); return t })
      ok(!/\bOverdue\b/.test(cardWords), '390: no "Overdue" tag on the cards (r19 2026-12-03, a deliberate change: the strip aside)')
      if (await pl.count()) await pl.first().evaluate((el) => el.scrollIntoView({ block: 'center' })); await m.waitForTimeout(300)
      await shot(m, 'f2-390-phone-card')
      await m.evaluate(() => window.scrollTo(0, 0))
      ok(!(await sideways(m)), '390 touch: nothing runs sideways')
      await shot(m, '390-phone')
      await M.close()
    })

    await step('C · the Calm count at rest at 1440 (press · purple · words)', async () => {
      const got = {}
      for (const who of ['germaine', 'dane']) {
        youAre(who)
        const c = await b.newContext({ viewport: { width: 1440, height: 1024 } })
        await c.addInitScript(() => { try { localStorage.clear() } catch {} })
        const p = await c.newPage(); await go(p, '/leads', 1600)
        got[who] = await p.evaluate(UHM)
        await c.close()
      }
      youAre('dane')
      console.log(`  · Germaine (Designer): ${JSON.stringify(got.germaine)} · Dane (Owner): ${JSON.stringify(got.dane)}`)
      const g = got.germaine, g0 = BEFORE.germaine
      ok(g.press < g0.press && g.purple < g0.purple && g.words <= g0.words, `Germaine's resting screen is calmer than before (${g0.press} · ${g0.purple} · ${g0.words} → ${g.press} · ${g.purple} · ${g.words})`, g)
      if (BEFORE.dane) { const e = got.dane, e0 = BEFORE.dane; ok(e.press < e0.press && e.purple < e0.purple && e.words <= e0.words, `Dane's too (${e0.press} · ${e0.purple} · ${e0.words} → ${e.press} · ${e.purple} · ${e.words})`, e) }
    })
  } catch (e) { fail++; console.log('  ✗ the run stopped:', String(e).slice(0, 600)) }
  finally {
    youAre(you0)
    sql(`delete from lead_assignees where lead_id = '${OLIVIA}'; insert into lead_assignees select * from cl_bak_assign; drop table cl_bak_assign`)
    for (const line of seen0) { const [id, v] = line.split('|'); sql(`update leads set seen_at = ${v === 'null' ? 'null' : Number(v)} where id = '${id}' and coalesce(seen_at, -1) != coalesce(${v === 'null' ? 'null' : Number(v)}, -1)`) }
  }
  ok(JSON.stringify(counts0) === JSON.stringify(counts()), 'the DB is as it was (stages · stage logs · to-dos · members)')
  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`)
  await b.close()
  console.log(`\n${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
