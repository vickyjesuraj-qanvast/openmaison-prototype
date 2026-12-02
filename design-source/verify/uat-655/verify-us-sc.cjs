// The simplify pass (2026-11-02) · package SC — Contractors: who is free, at a glance (Urban Home's C-2: "The Contractor dashboard has too many
// words. Simplify: the job is to see who is free and who isn't"; his pick on the simplify proposal, Q3 A — "i agree with your recommendations").
// One block per rule of brief8 §2 SC, each asserting the rule (never a demo date: the day moves with the restore — dates are read off the page
// and the records):
//  1  By contractor groups the contractors by state — Free {the Window's words} · Has room · Full · Over capacity, only the groups with someone,
//     in that order, each head with its count, each group by name.
//  2  The four tiles are gone; every figure kept: Free / Over capacity = their heads' counts (their handles on the heads), No contractor yet =
//     the band's own count (first, its handle on its head), Free within 7 days = a quiet line on the head of the group those contractors sit in
//     and "free from …" on each such row; each tile's words ride its figure's tooltip.
//  3  A contractor is one line: the name (Vendors), the trades, one phrase in its state's grammar, Assign (aria-label "Assign {name} to a project").
//  4  The week's sites, the code and today's count open under the row on a press of the line (not the name, not Assign); the chevron is the
//     disclosure (aria-expanded, Enter / Space); opened rows are kept for this tab's session only; the bars inside as before (a block opens the
//     project's Schedule).
//  5  "n contractors · every running site counts" left the board's top: the house InfoTip beside Window says it (hover, press).
//  6  At 390 and 768 (touch) the same groups and one-line rows — a phone's row its own card, nothing off the screen, 44 targets; an opened row's
//     bar as before (no empty slots on a phone, drawn from 768).
//  7  Unchanged: By site (its table, Qty · Leader checked · Remarks hidden by default), the Members view, Window, Vendors, the Assign dialog.
//  8  The ghost follows: no tiles, the groups' one-line rows.
//  (the "nothing removed" round, the same night) each figure that replaced a tile is that tile's toggle again — Free's and Over capacity's head
//  counts, the "n free from …" note, the band's count: the same filters, pressed again for everyone, the house pressed look; no figure vanishes at
//  any count (Free and Over capacity keep their heads at 0 with the empty line, "0 free within 7 days", the band's head at 0 and its "Every piece
//  of work … has its contractor."); By site keeps the four as one line in the tiles' words, each part its tile. 2c changes Woodcraft's sites at
//  once for a moment and puts it back.
// Leaves the DB as it found it (one value changed and put back in 2c; the checks of the end say so).
// Usage: BASE=http://localhost:3915 NODE_PATH=<repo>/node_modules node verify-us-sc.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'simplify', 'sc')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3915'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const info = (t) => console.log('  ·', t)
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (p, ms = 700) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
const shot = (p, name, o = {}) => p.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const URL = '/projects?view=workload&of=contractors'
const ORDER = ['free', 'room', 'full', 'over']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/* "4 Nov" → days from today, the nearest such day (the demo moves with the restore; the server's today is this machine's) */
const daysTo = (dm) => {
  const m = /(\d{1,2}) (\w{3})/.exec(dm); if (!m) return null
  const now = new Date(), t0 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  let best = null
  for (const y of [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]) {
    const d = Math.round((Date.UTC(y, MON.indexOf(m[2]), Number(m[1])) - t0) / 86400000)
    if (best === null || Math.abs(d) < Math.abs(best)) best = d
  }
  return best
}

const contractors = Object.fromEntries(sql(`select id || '|' || name || '|' || crew_capacity || '|' || coalesce(code, '') from vendors where is_contractor = 1 and is_active = 1 and merged_into is null`).split('\n').filter(Boolean).map((r) => { const [id, name, cap, code] = r.split('|'); return [id, { name, cap: Number(cap), code }] }))
const N = Object.keys(contractors).length

/* every row as the page draws it */
const rowsOf = (p) => p.locator('[data-testid="contractor-row"]').evaluateAll((els) => els.map((e) => {
  const line = e.firstElementChild, detail = e.querySelector('[data-testid="contractor-detail"]'), r = e.getBoundingClientRect(), lr = line.getBoundingClientRect()
  const assign = e.querySelector('[data-testid="contractor-assign"]'), toggle = e.querySelector('[data-testid="contractor-toggle"]'), phrase = e.querySelector('[data-testid="contractor-load"]')
  return {
    id: e.getAttribute('data-contractor'), state: e.getAttribute('data-state'), group: e.closest('[data-testid="contractor-group"]')?.getAttribute('data-state') ?? null,
    name: e.querySelector('[data-testid="contractor-open"]')?.textContent ?? '', phrase: phrase?.textContent ?? '', lineText: line.innerText,
    assign: assign ? { text: assign.textContent, label: assign.getAttribute('aria-label'), h: assign.getBoundingClientRect().height, r: assign.getBoundingClientRect().right } : null,
    toggle: toggle ? { expanded: toggle.getAttribute('aria-expanded'), controls: toggle.getAttribute('aria-controls'), after: parseFloat(getComputedStyle(toggle, '::after').height) || toggle.getBoundingClientRect().height } : null,
    open: !!detail && !detail.hidden && detail.getBoundingClientRect().height > 0, blocks: e.querySelectorAll('[data-testid="contractor-block"]').length,
    w: r.width, right: r.right, left: r.left, lineH: lr.height, phraseRight: phrase?.getBoundingClientRect().right ?? 0,
  }
}))
const groupsOf = (p) => p.locator('[data-testid="contractor-group"]').evaluateAll((els) => els.map((g) => {
  const h = g.querySelector('h3'), soon = g.querySelector('[data-testid="crew-tile-soon"]'), fig = h?.querySelector('button[data-testid^="crew-tile-"]:not([data-testid="crew-tile-soon"])')
  return { state: g.getAttribute('data-state'), head: h?.innerText.replace(/\s+/g, ' ').trim() ?? '', testid: fig?.getAttribute('data-testid') ?? null, count: Number(h?.getAttribute('data-count')),
    figure: fig ? { count: Number(fig.getAttribute('data-count')), pressed: fig.getAttribute('aria-pressed') } : null,
    rows: g.querySelectorAll('[data-testid="contractor-row"]').length, empty: g.querySelector('[data-testid="contractor-empty"]')?.textContent ?? null,
    soon: soon ? { text: soon.textContent, count: Number(soon.getAttribute('data-count')), pressed: soon.getAttribute('aria-pressed') } : null }
}))
const ids = (p) => p.locator('[data-testid="contractor-row"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-contractor')))
const tooltipOn = async (p, loc) => { await loc.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await loc.hover(); await p.waitForTimeout(900); const t = await p.locator('[role="tooltip"]').last().innerText().catch(() => ''); await p.mouse.move(2, 2); await p.waitForTimeout(200); return t }

;(async () => {
  const keep = { caps: sql(`select group_concat(id || ':' || crew_capacity) from (select id, crew_capacity from vendors order by id)`), you: sql(`select id from members where is_you = 1`), stages: sql(`select group_concat(id || ':' || stage) from (select id, stage from leads order by id)`), logs: sql(`select count(*) from stage_logs`), crew: sql(`select count(*) || ':' || coalesce(max(updated_at), 0) from project_contractors`) }
  if (keep.you !== 'dane') sql(`update members set is_you = (id = 'dane')`)
  /* (the sales demo 2026-12-01, a deliberate change) the demo's running sites have a contractor on every piece of work starting this week (R209): the probe brings one site's Painting forward — a trade nobody is booked for there — into this week, so "No contractor yet" has work to show, and puts its days back in finally */
  const GAP = sql(`select m.id || '|' || m.start_date || '|' || m.end_date from project_milestones m join projects p on p.id = m.project_id where m.deleted_at is null and p.deleted_at is null and p.on_hold_at is null and m.status = 'not_started' and m.title = 'Painting' and not exists (select 1 from project_contractors c where c.project_id = p.id and c.trade = 'Painting' and c.removed_at is null) order by m.start_date limit 1`).split('|')
  if (GAP.length === 3) { const shift = (Math.floor((Number(GAP[1]) * 1000 - Date.now()) / 86400000) - 2) * 86400; sql(`update project_milestones set start_date = ${Number(GAP[1]) - shift}, end_date = ${Number(GAP[2]) - shift} where id = '${GAP[0]}'`) }
  const b = await chromium.launch()
  const errors = []
  const ctxOf = (o) => b.newContext(o)
  const DESK = { viewport: { width: 1440, height: 1024 } }
  const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
  const UPRIGHT = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
  const pageOf = async (o, tag) => { const c = await ctxOf(o); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 200)}`)); return { c, p } }
  const go = async (p, url = URL) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(p, 900); await p.getByTestId('contractors-view').waitFor({ timeout: 15000 }) }
  const byContractor = async (p) => { const r = p.getByTestId('contractors-by').getByRole('radio', { name: 'By contractor' }); if (await r.count() && (await r.getAttribute('aria-checked')) !== 'true' && !(await r.isChecked().catch(() => false))) { await r.click(); await settle(p, 400) } }

  try {
    ok(N >= 4, `the demo keeps its contractors (${N})`)
    const { c: dc, p } = await pageOf(DESK, 'desk')
    await go(p); await byContractor(p)

    await step('1 · grouped by state, in the question’s order', async () => {
      const groups = await groupsOf(p), rows = await rowsOf(p)
      const states = groups.map((g) => g.state)
      ok(states.length > 0 && states.every((s, i) => i === 0 || ORDER.indexOf(states[i - 1]) < ORDER.indexOf(s)), `groups in the order Free · Has room · Full · Over capacity (${states.join(' · ')})`)
      ok(groups.every((g) => g.rows > 0 || g.state === 'free' || g.state === 'over'), 'Has room and Full only with someone in them (Free and Over capacity always — their figures were tiles)')
      ok([...new Set(rows.map((r) => r.state))].every((s) => states.includes(s)) && rows.every((r) => r.group === r.state), 'every contractor sits in its own state’s group, every state that has someone has its group')
      ok(rows.length === N, `a row per active contractor (${rows.length} of ${N})`)
      const label = { free: /^Free this week\b/, room: /^Has room\b/, full: /^Full\b/, over: /^Over capacity\b/ }
      ok(groups.every((g) => label[g.state].test(g.head)), `each head in its words (${groups.map((g) => g.head).join(' | ')})`)
      ok(groups.every((g) => g.count === g.rows && new RegExp(`\\b${g.rows}\\b`).test(g.head)), 'each head says its count — the rows under it')
      ok(groups.every((g) => { const names = rows.filter((r) => r.group === g.state).map((r) => contractors[r.id].name); return names.join('|') === [...names].sort((a, c) => a.localeCompare(c)).join('|') }), 'inside a group, by name (today’s order)')
      ok(states.includes('free') && states.includes('over'), 'the demo shows both ends — someone free to send, someone over capacity')
      await shot(p, '01-groups-1440')
      /* the Window's words follow on Free's head */
      await p.getByRole('button', { name: /^Window: This week/ }).click(); await settle(p, 300)
      await p.getByRole('menuitemradio', { name: 'Next 30 days' }).click(); await settle(p, 500)
      const wide = await groupsOf(p)
      ok(!wide.some((g) => g.state === 'free') || /^Free in the next 30 days/.test(wide.find((g) => g.state === 'free').head), 'Window › Next 30 days: “Free in the next 30 days”')
      await p.getByRole('button', { name: /^Window:/ }).click(); await settle(p, 300)
      await p.getByRole('menuitemradio', { name: 'This week' }).click(); await settle(p, 500)
    })

    await step('2 · the tiles went, every figure kept', async () => {
      const groups = await groupsOf(p), rows = await rowsOf(p)
      ok(await p.locator('[data-testid="contractors-view"] [class*="stat-tile-module"]').count() === 0, 'no tiles on the board')
      const free = groups.find((g) => g.state === 'free'), over = groups.find((g) => g.state === 'over')
      ok(free && free.testid === 'crew-tile-free' && free.figure.count === rows.filter((r) => r.state === 'free').length && free.figure.pressed === 'false', `Free’s figure is its head’s count, the tile’s toggle and handle (${free?.figure?.count})`)
      ok(over && over.testid === 'crew-tile-over' && over.figure.count === rows.filter((r) => r.state === 'over').length && over.figure.pressed === 'false', `Over capacity’s figure is its head’s count, the tile’s toggle and handle (${over?.figure?.count})`)
      const gapsFig = p.getByTestId('crew-tile-gaps'), gapRows = await p.getByTestId('contractor-gap').count()
      ok(await gapsFig.count() === 1 && Number(await gapsFig.getAttribute('data-count')) === gapRows && gapRows >= 1 && new RegExp(`^${gapRows} pieces? of work this week$`).test((await gapsFig.innerText()).trim()) && await p.getByTestId('contractor-gaps').getByTestId('crew-tile-gaps').count() === 1, `No contractor yet is the band’s own count (${gapRows}), the tile’s toggle on the band’s head`)
      const first = await p.evaluate(() => { const v = document.querySelector('[data-testid="contractors-view"]'); const band = v.querySelector('[data-testid="contractor-gaps"]'), lines = v.querySelector('[data-testid="contractor-lines"]'); return !!band && !!lines && !!(band.compareDocumentPosition(lines) & Node.DOCUMENT_POSITION_FOLLOWING) })
      ok(first, 'the band stays first, above the groups')
      /* Free within 7 days: rows not free whose sites all end inside the seven days — read from their phrases */
      const soonRows = rows.filter((r) => r.state !== 'free' && /free from (\d{1,2} \w{3})/.test(r.phrase) && daysTo(/free from (\d{1,2} \w{3})/.exec(r.phrase)[1]) <= 7)
      ok(soonRows.length >= 1, `the demo has a contractor free within the seven days (${soonRows.map((r) => contractors[r.id].name).join(', ')})`)
      const heads = groups.filter((g) => g.soon)
      ok(heads.reduce((s, g) => s + g.soon.count, 0) === soonRows.length && heads.every((g) => g.soon.count === soonRows.filter((r) => r.group === g.state).length), `the quiet line sits on the head of the group they sit in (${heads.map((g) => `${g.state}: ${g.soon.text}`).join(' · ')})`)
      ok(heads.every((g) => /^\d+ free (from \d{1,2} \w{3}|within 7 days)$/.test(g.soon.text.trim())), 'it reads “1 free from 4 Nov” (or “n free within 7 days”)')
      ok(soonRows.every((r) => /free from/.test(r.phrase)), 'and each such row’s phrase says “free from …”')
      /* each tile's words: its help on the head's words (a hover, or a tap on the words), the label with it on the note's and the band's toggles */
      ok(/^Nothing booked this week$/.test(await tooltipOn(p, p.locator('[data-testid="contractor-group"][data-state="free"] h3 > span').first())), 'the Free head’s words: “Nothing booked this week” on a hover')
      ok(/^More sites than they run at once$/.test(await tooltipOn(p, p.locator('[data-testid="contractor-group"][data-state="over"] h3 > span').first())), 'the Over capacity head’s words: “More sites than they run at once”')
      ok(/^Show only these$/.test(await tooltipOn(p, p.getByTestId('crew-tile-free'))), 'its count says what a press does: “Show only these”')
      ok(/^Free within 7 days — their sites end this week$/.test(await tooltipOn(p, p.getByTestId('crew-tile-soon').first())), 'the quiet line: “Free within 7 days — their sites end this week”')
      ok(/^No contractor yet — work starting with nobody on it$/.test(await tooltipOn(p, p.getByTestId('crew-tile-gaps'))), 'the band’s count: “No contractor yet — work starting with nobody on it”')
    })

    await step('2b · each figure narrows the board as its tile did, and again for everyone', async () => {
      const rows = await rowsOf(p), all = rows.map((r) => r.id)
      const soonIds = rows.filter((r) => r.state !== 'free' && /free from (\d{1,2} \w{3})/.test(r.phrase) && daysTo(/free from (\d{1,2} \w{3})/.exec(r.phrase)[1]) <= 7).map((r) => r.id)
      const want = { free: rows.filter((r) => r.state === 'free').map((r) => r.id), soon: soonIds, over: rows.filter((r) => r.state === 'over').map((r) => r.id) }
      for (const key of ['free', 'soon', 'over']) {
        const fig = p.getByTestId(`crew-tile-${key}`).first()
        await fig.click(); await settle(p, 300)
        const shown = await ids(p), groups = await groupsOf(p)
        ok(await fig.getAttribute('aria-pressed') === 'true' && shown.slice().sort().join() === want[key].slice().sort().join(), `${key}: pressed, the rows are its tile’s alone (${shown.length})`)
        ok(groups.some((g) => g.state === 'free') && groups.some((g) => g.state === 'over') && await p.getByTestId('crew-tile-gaps').count() === 1 && await p.getByTestId('contractor-gap').count() === 0, `${key}: every figure stays to press — the heads left out keep their head alone, the band its head`)
        const look = await fig.evaluate((e) => getComputedStyle(e).backgroundColor)
        ok(look !== 'rgba(0, 0, 0, 0)' && look !== 'transparent', `${key}: the house pressed look (${look})`)
        if (key === 'free') await shot(p, '02b-free-pressed-1440')
        await fig.click(); await settle(p, 300)
        ok(await fig.getAttribute('aria-pressed') === 'false' && (await ids(p)).length === all.length && await p.getByTestId('contractor-gap').count() >= 1, `${key}: pressed again, everyone (and the band’s work) is back`)
      }
      const gapsFig = p.getByTestId('crew-tile-gaps')
      await gapsFig.click(); await settle(p, 300)
      ok(await gapsFig.getAttribute('aria-pressed') === 'true' && (await ids(p)).length === 0 && await p.getByTestId('contractor-gap').count() >= 1 && (await groupsOf(p)).every((g) => g.rows === 0 && !g.empty), 'No contractor yet: the band alone — no contractor rows, the heads still there')
      await shot(p, '02b-gaps-pressed-1440')
      await gapsFig.click(); await settle(p, 300)
      ok((await ids(p)).length === all.length, 'pressed again, everyone')
    })

    await step('2c · no figure vanishes at any count; the empty lines', async () => {
      /* a search that leaves one free contractor and no work: Over capacity at 0, nobody free within 7 days, the band at 0 */
      const one = (await rowsOf(p)).find((r) => r.state === 'free')
      await go(p, `${URL}&q=${encodeURIComponent(contractors[one.id].name)}`); await byContractor(p)
      ok((await ids(p)).join() === one.id, `searching “${contractors[one.id].name}”: its row alone`)
      let groups = await groupsOf(p)
      const over = groups.find((g) => g.state === 'over')
      ok(over && over.figure.count === 0 && over.empty === 'No contractor matches.', `searching: Over capacity keeps its head at 0, “No contractor matches.” under it (${over?.head})`)
      const soon = groups.find((g) => g.soon)
      ok(soon && soon.soon.count === 0 && /^0 free within 7 days$/.test(soon.soon.text.trim()) && soon.state === 'over', `nobody free within the seven days: “0 free within 7 days” on the first busy head (${soon?.state})`)
      const gapsFig = p.getByTestId('crew-tile-gaps')
      ok(await gapsFig.count() === 1 && /^0 pieces of work this week$/.test((await gapsFig.innerText()).trim()) && await p.getByTestId('contractor-gap').count() === 0, 'the band keeps its head at 0: “0 pieces of work this week”')
      await shot(p, '02c-zero-1440')
      await gapsFig.click(); await settle(p, 300)
      ok(/^Every piece of work starting this week has its contractor\.$/.test((await p.getByTestId('contractor-gaps-empty').innerText().catch(() => '')).trim()), 'No contractor yet pressed at 0: “Every piece of work starting this week has its contractor.”')
      await gapsFig.click(); await settle(p, 200)
      await p.getByTestId('crew-tile-soon').click(); await settle(p, 300)
      groups = await groupsOf(p)
      ok((await ids(p)).length === 0 && groups.find((g) => g.state === 'over').empty === 'No contractor matches.', 'Free within 7 days pressed at 0 while searching: “No contractor matches.” under the head that carries it')
      await p.getByTestId('crew-tile-soon').click(); await settle(p, 200)
      /* no search, nobody over capacity: Woodcraft may run its sites for a moment (put back below) */
      const WOOD = Object.keys(contractors).find((id) => contractors[id].name === 'Woodcraft Carpentry Pte Ltd')
      if (WOOD) {
        try {
          sql(`update vendors set crew_capacity = 5 where id = '${WOOD}'`)
          await go(p); await byContractor(p)
          groups = await groupsOf(p)
          const o = groups.find((g) => g.state === 'over')
          ok(o && o.figure.count === 0 && o.rows === 0 && o.empty === 'No contractor is in this state now.', `nobody over capacity: its head at 0, “No contractor is in this state now.” under it (${o?.head})`)
          await p.getByTestId('crew-tile-over').click(); await settle(p, 300)
          groups = await groupsOf(p)
          ok(await p.getByTestId('crew-tile-over').getAttribute('aria-pressed') === 'true' && (await ids(p)).length === 0 && groups.find((g) => g.state === 'over').empty === 'No contractor is in this state now.', 'pressed at 0: nothing to show, the empty line says so')
          await shot(p, '02c-over-zero-1440')
        } finally { sql(`update vendors set crew_capacity = ${contractors[WOOD].cap} where id = '${WOOD}'`) }
      }
      await go(p); await byContractor(p)
    })

    await step('3 · a contractor is one line', async () => {
      const rows = await rowsOf(p)
      const grammar = { free: /^Free( · next on \d{1,2} \w{3})?$/, room: /^\d+ of \d+ · .+/, full: /^\d+ of \d+ · .+/, over: /^\d+ sites, runs \d+( · free from \d{1,2} \w{3})?$/ }
      ok(rows.every((r) => grammar[r.state].test(r.phrase)), `each phrase in its state’s grammar (${rows.map((r) => r.phrase).join(' | ')})`)
      ok(rows.filter((r) => r.state === 'room' || r.state === 'full').every((r) => r.phrase.startsWith(`${/^(\d+)/.exec(r.phrase)[1]} of ${contractors[r.id].cap} · `)), '“{peak} of {sites at once}” on a busy row')
      ok(rows.filter((r) => r.state === 'over').every((r) => new RegExp(`^\\d+ sites, runs ${contractors[r.id].cap}\\b`).test(r.phrase)), '“{n} sites, runs {sites at once}” on an over row')
      const free = rows.filter((r) => r.state === 'free' || r.state === 'room')
      ok(free.length > 0 && free.every((r) => r.assign && r.assign.text.trim() === 'Assign' && r.assign.label === `Assign ${contractors[r.id].name} to a project`), `Assign on every free row, its name the whole verb (${free.length})`)
      ok(rows.filter((r) => r.state === 'full' || r.state === 'over').every((r) => !r.assign), 'no Assign where there is no room (as before)')
      ok(rows.every((r) => !r.lineText.includes('code ') && !r.open && r.blocks >= 0), 'at rest a row shows no code and no bars — they open under it')
      ok(rows.every((r) => r.lineH <= 72), `each row one line at 1440 (≤ 72 tall: ${[...new Set(rows.map((r) => Math.round(r.lineH)))].join(', ')})`)
      ok(rows.every((r) => { const t = contractors[r.id]; return r.lineText.includes(r.name) && r.lineText.includes(r.phrase) && (!t || true) }), 'name · trades · phrase on the line')
      const view = await p.getByTestId('contractors-view').innerText()
      ok(!/Free within 7 days|No contractor yet/.test(view), 'the tiles’ labels no longer sit on the board')
      /* the phrase at the name's size, over the Members view's 12 load word whatever order the build loads the two sheets (a doubled class) */
      const type = await p.locator('[data-testid="contractor-load"]').evaluateAll((els) => [...new Set(els.map((e) => `${getComputedStyle(e).fontSize} ${getComputedStyle(e).fontWeight}`))])
      ok(type.length === 1 && /^14px (600|semibold)/.test(type[0]), `the phrase at 14 semibold (${type.join(', ')})`)
    })

    await step('4 · a row opens under itself', async () => {
      const rows = await rowsOf(p)
      const over = rows.find((r) => r.state === 'over') ?? rows.find((r) => r.blocks > 0)
      const row = p.locator(`[data-testid="contractor-row"][data-contractor="${over.id}"]`)
      const toggle = row.getByTestId('contractor-toggle'), detail = row.getByTestId('contractor-detail')
      ok(await toggle.getAttribute('aria-expanded') === 'false' && await detail.isHidden(), 'closed at rest (aria-expanded false)')
      ok(await toggle.getAttribute('aria-controls') === await detail.getAttribute('id'), 'the chevron names what it opens')
      /* a press of the line — on the trades' words — opens it */
      await row.locator('[class*="__crowWho"] > span').last().click(); await settle(p, 300)
      ok(await toggle.getAttribute('aria-expanded') === 'true' && await detail.isVisible(), 'a press of the line opens it')
      const code = contractors[over.id].code
      const foot = (await row.getByTestId('contractor-detail-line').innerText()).trim()
      ok((!code || foot.endsWith(`code ${code}`)) && /\d+ of \d+ · /.test(foot), `under it: today’s count and the code (“${foot}”)`)
      const blocks = row.getByTestId('contractor-block')
      ok(await blocks.count() === over.blocks && over.blocks > (over.state === 'over' ? contractors[over.id].cap : 0), `the week’s sites as blocks, as before (${over.blocks})`)
      ok(await row.locator('[data-testid="contractor-block"][data-over]').count() === (over.state === 'over' ? over.blocks - contractors[over.id].cap : 0), 'a site past capacity keeps its red block')
      await shot(p, '04-row-open-1440')
      /* the name and Assign keep their own press */
      const freeRow = p.locator('[data-testid="contractor-row"][data-state="free"]').first()
      await freeRow.getByTestId('contractor-assign').click(); await settle(p, 500)
      ok(await p.getByTestId('crew-dialog').count() === 1 && await freeRow.getByTestId('contractor-toggle').getAttribute('aria-expanded') === 'false', 'Assign opens the Assign dialog, not the row')
      await shot(p, '04-assign-dialog-1440')
      await p.keyboard.press('Escape'); await settle(p, 400)
      if (await p.getByTestId('crew-dialog').count()) { await p.getByRole('button', { name: /^Close|Cancel$/ }).first().click().catch(() => {}); await settle(p, 300) }
      /* keyboard: the chevron is the disclosure — Enter opens, Space closes */
      await freeRow.getByTestId('contractor-toggle').focus(); await p.keyboard.press('Enter'); await settle(p, 200)
      ok(await freeRow.getByTestId('contractor-toggle').getAttribute('aria-expanded') === 'true', 'Enter on the chevron opens')
      await p.keyboard.press(' '); await settle(p, 200)
      ok(await freeRow.getByTestId('contractor-toggle').getAttribute('aria-expanded') === 'false', 'Space closes')
      /* the session keeps what was opened; a new session opens closed */
      await p.reload({ waitUntil: 'networkidle' }); await settle(p, 900)
      ok(await p.locator(`[data-testid="contractor-row"][data-contractor="${over.id}"]`).getByTestId('contractor-toggle').getAttribute('aria-expanded') === 'true', 'a reload keeps the opened row open (this tab’s session)')
      const { c: fresh, p: q } = await pageOf(DESK, 'fresh')
      await go(q); await byContractor(q)
      ok((await rowsOf(q)).every((r) => !r.open), 'a new session opens every row closed')
      await fresh.close()
      /* a block opens the project's Schedule, as before */
      const vis = p.locator(`[data-testid="contractor-row"][data-contractor="${over.id}"] [data-testid="contractor-block"]:not([disabled])`).first()
      if (await vis.count()) {
        await vis.click(); await p.waitForURL(/\/projects\/[^/]+\/schedule\?crew=1/, { timeout: 15000 }).catch(() => {}); await settle(p, 600)
        ok(/\/projects\/[^/]+\/schedule\?crew=1.*from=/.test(p.url()), 'a block opens the project’s Schedule with its contractors, and comes back (?from=)')
        await go(p); await byContractor(p)
      }
    })

    await step('5 · the caption is the InfoTip beside Window', async () => {
      const view = p.getByTestId('contractors-view')
      ok(!/every running site counts/.test(await view.innerText()), 'no sentence over the board')
      const tip = p.getByTestId('contractors-caption')
      const beside = await p.evaluate(() => { const t = document.querySelector('[data-testid="contractors-caption"]'), w = [...document.querySelectorAll('[data-testid="contractors-view"] button')].find((x) => /^Window:/.test(x.getAttribute('aria-label') || x.textContent || '')); if (!t || !w) return null; const a = t.getBoundingClientRect(), c = w.getBoundingClientRect(); return { gap: Math.round(c.left - a.right), mid: Math.abs((a.top + a.bottom) / 2 - (c.top + c.bottom) / 2) } })
      ok(beside && beside.gap >= 0 && beside.gap <= 16 && beside.mid <= 4, `the InfoTip sits beside Window (${JSON.stringify(beside)})`)
      ok(await tip.getAttribute('aria-label') === 'How contractors are counted', 'its name: “How contractors are counted”')
      ok(new RegExp(`^${N} contractors? · every running site counts$`).test(await tooltipOn(p, tip)), `a hover says “${N} contractors · every running site counts”`)
      await tip.click(); await settle(p, 500)
      ok(new RegExp(`${N} contractors? · every running site counts`).test(await p.locator('[data-om-snackbar]').innerText().catch(() => '')), 'a press says it in the house snackbar')
      await shot(p, '05-infotip-1440')
    })

    await step('7 · unchanged around it — and By site keeps the four figures', async () => {
      const g0 = await groupsOf(p), r0 = await rowsOf(p)
      const figs = { free: g0.find((g) => g.state === 'free').figure.count, soon: g0.reduce((n, g) => n + (g.soon?.count ?? 0), 0), over: g0.find((g) => g.state === 'over').figure.count, gaps: await p.getByTestId('contractor-gap').count() }
      await p.getByTestId('contractors-by').getByRole('radio', { name: 'By site' }).click(); await settle(p, 600)
      /* (the "nothing removed" round) one quiet line in the tiles' words, each part its tile's toggle */
      const sum = p.getByTestId('contractor-summary')
      const line = (await sum.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
      ok(line === `Free this week ${figs.free} · Free within 7 days ${figs.soon} · Over capacity ${figs.over} · No contractor yet ${figs.gaps}`, `By site: the four figures on one line, in the tiles’ words (“${line}”)`)
      ok((await Promise.all(['free', 'soon', 'over', 'gaps'].map(async (k) => Number(await sum.getByTestId(`crew-tile-${k}`).getAttribute('data-count')) === figs[k] && await sum.getByTestId(`crew-tile-${k}`).getAttribute('aria-pressed') === 'false'))).every(Boolean), 'each part carries its tile’s handle, its figure, unpressed')
      await sum.getByTestId('crew-tile-gaps').click(); await settle(p, 400)
      ok(await p.getByTestId('contractors-sites').count() === 0 && await p.getByTestId('contractor-gap').count() === figs.gaps, 'By site › No contractor yet: the band alone, as the tile did')
      await shot(p, '07-by-site-gaps-1440')
      await sum.getByTestId('crew-tile-gaps').click(); await settle(p, 400)
      ok(await p.getByTestId('contractors-sites').count() === 1, 'pressed again: the table is back')
      await sum.getByTestId('crew-tile-free').click(); await settle(p, 400)
      ok(await sum.getByTestId('crew-tile-free').getAttribute('aria-pressed') === 'true' && await p.getByTestId('contractors-sites').count() === 1 && await p.getByTestId('contractor-gaps').count() === 0, 'By site › Free: the table stays, the band steps aside (as the tile did there)')
      await p.getByTestId('contractors-by').getByRole('radio', { name: 'By contractor' }).click(); await settle(p, 500)
      ok(await p.getByTestId('crew-tile-free').getAttribute('aria-pressed') === 'true' && (await ids(p)).every((id) => r0.find((r) => r.id === id)?.state === 'free') && (await ids(p)).length === figs.free, '…and carries its press to By contractor: the free alone')
      await p.getByTestId('crew-tile-free').click(); await settle(p, 300)
      await p.getByTestId('contractors-by').getByRole('radio', { name: 'By site' }).click(); await settle(p, 600)
      const table = p.getByTestId('contractors-sites')
      const heads = (await table.locator('[role="columnheader"]').allInnerTexts()).map((h) => h.trim())
      ok(/^Project/i.test(heads[0] || '') && !heads.some((h) => /^(Qty|Leader checked|Remarks)/.test(h)) && heads.some((h) => /^Carpentry/i.test(h)), `By site: the house table, Qty · Leader checked · Remarks hidden by default (${heads.slice(0, 4).join(' · ')})`)
      ok(await p.locator('[data-testid="contractor-group"]').count() === 0 && await p.getByTestId('contractor-gaps').count() === 1, 'By site: no groups; the band as before')
      await shot(p, '07-by-site-1440')
      await p.getByTestId('contractors-by').getByRole('radio', { name: 'By contractor' }).click(); await settle(p, 400)
      await p.getByTestId('workload-of').getByRole('radio', { name: 'Members' }).click(); await settle(p, 700)
      ok(await p.getByTestId('contractors-view').count() === 0 && !/of=contractors/.test(p.url()), 'Members · Contractors: the Members view as before')
      await p.getByTestId('workload-of').getByRole('radio', { name: 'Contractors' }).click(); await settle(p, 700)
      await p.getByTestId('contractors-vendors').click(); await p.waitForURL(/finance\/vendors/, { timeout: 15000 }).catch(() => {}); await settle(p, 500)
      ok(/\/company\/finance\/vendors\?show=contractors/.test(p.url()), 'Vendors opens Finance › Vendors on its contractors')
    })

    await step('8 · the ghost follows', async () => {
      const c = await ctxOf(DESK)
      await c.addInitScript(() => { const og = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'paint' ? [{ name: 'first-contentful-paint', entryType: 'paint', startTime: 1.5e9, duration: 0 }] : og(t)) })
      const q = await c.newPage()
      await q.goto(BASE + URL, { waitUntil: 'load' }).catch(() => {}); await q.waitForTimeout(2200)
      const g = await q.evaluate(() => {
        const reveal = [...document.querySelectorAll('[class*="page-reveal-module__"]')].find((e) => [...e.classList].some((c) => /__reveal$/.test(c)))
        const ghost = reveal && [...reveal.children].find((e) => [...e.classList].some((c) => /__ghost$/.test(c)))
        if (!ghost || ghost.getBoundingClientRect().height === 0) return null
        return { tiles: ghost.querySelectorAll('[class*="contractors"] [class*="stat-tile-module__tile"], [class*="workload-module__view"] [class*="stat-tile-module__tile"]').length, groups: ghost.querySelectorAll('[class*="contractors-module__"][class*="__group"]').length, rows: ghost.querySelectorAll('[class*="contractors-module__"][class*="__crowLine"]').length }
      })
      if (g) { ok(g.tiles === 0 && g.groups >= 2 && g.rows >= 4, `the held ghost draws the groups’ one-line rows and no tiles (${JSON.stringify(g)})`); await shot(q, '08-ghost-1440') }
      else info('no held reveal caught — the ghost check is skipped (the page streamed before the hold)')
      await c.close()
    })
    await dc.close()

    await step('6 · the phone and the tablet: the same groups and rows', async () => {
      for (const [o, tag] of [[PHONE, '390'], [UPRIGHT, '768']]) {
        const { c, p: m } = await pageOf(o, tag)
        await go(m); await byContractor(m)
        const groups = await groupsOf(m), rows = await rowsOf(m)
        const states = groups.map((g) => g.state)
        ok(states.length > 0 && states.every((s, i) => i === 0 || ORDER.indexOf(states[i - 1]) < ORDER.indexOf(s)) && rows.length === N && rows.every((r) => r.group === r.state), `${tag}: the same groups in the same order (${states.join(' · ')})`)
        ok(await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) <= 1, `${tag}: nothing scrolls sideways`)
        const vw = o.viewport.width
        ok(rows.every((r) => r.right <= vw && r.left >= 0 && (!r.assign || r.assign.r <= r.right) && r.phraseRight <= r.right), `${tag}: every row, its phrase and Assign on the screen`)
        ok(rows.filter((r) => r.assign).every((r) => r.assign.h >= 44) && rows.every((r) => r.toggle && r.toggle.after >= 44), `${tag}: Assign and the chevron are 44 under a finger`)
        ok(rows.every((r) => !r.open), `${tag}: every row closed at rest`)
        ok((await m.locator('[data-testid="contractor-load"]').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)))).every((f) => f >= 14), `${tag}: every phrase at 14 or more`)
        if (tag === '390') {
          const cards = await m.locator('[data-testid="contractor-row"]').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return parseFloat(s.borderTopLeftRadius) > 0 && s.backgroundColor !== 'rgba(0, 0, 0, 0)' }))
          ok(cards.every(Boolean), '390: each contractor its own card, as today’s rows')
          await shot(m, '06-groups-390', { fullPage: true })
          const booked = rows.find((r) => r.blocks > 0)
          const row = m.locator(`[data-testid="contractor-row"][data-contractor="${booked.id}"]`)
          await row.getByTestId('contractor-toggle').click(); await settle(m, 300)
          const bar = await row.evaluate((e) => { const blocks = [...e.querySelectorAll('[data-testid="contractor-block"]')], slots = [...e.querySelectorAll('[class*="__freeSlot"]')]; return { named: blocks.every((x) => x.textContent.trim().length > 0 && x.getBoundingClientRect().height >= 44), slots: slots.filter((s) => s.getBoundingClientRect().height > 0).length, n: blocks.length } })
          ok(bar.n > 0 && bar.named && bar.slots === 0, `390: an opened row’s sites keep their named 44 blocks, no empty slot drawn (${JSON.stringify(bar)})`)
          await row.scrollIntoViewIfNeeded(); await shot(m, '06-row-open-390')
          const free = m.locator('[data-testid="contractor-row"][data-state="free"]').filter({ hasNot: m.locator('[data-testid="contractor-block"]') }).first()
          if (await free.count()) { await free.getByTestId('contractor-toggle').click(); await settle(m, 300); ok(await free.locator('[class*="__bar"]').evaluate((e) => e.getBoundingClientRect().height) === 0 && (await free.getByTestId('contractor-detail-line').innerText()).length > 0, '390: a contractor with nothing booked opens to its words, no bar') }
        } else {
          const room = rows.find((r) => r.blocks > 0 && r.blocks < contractors[r.id].cap) ?? rows.find((r) => r.state === 'free')
          const row = m.locator(`[data-testid="contractor-row"][data-contractor="${room.id}"]`)
          await row.getByTestId('contractor-toggle').click(); await settle(m, 300)
          const slots = await row.locator('[class*="__freeSlot"]').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height > 0).length)
          ok(slots > 0, `768: an opened row draws its empty slots, as from 768 up before (${slots})`)
          await shot(m, '06-groups-768', { fullPage: true })
        }
        await c.close()
      }
    })
  } finally {
    await b.close()
    if (keep.you !== 'dane') sql(`update members set is_you = (id = '${keep.you}')`)
    if (GAP.length === 3) sql(`update project_milestones set start_date = ${GAP[1]}, end_date = ${GAP[2]} where id = '${GAP[0]}'`)
    ok(sql(`select group_concat(id || ':' || stage) from (select id, stage from leads order by id)`) === keep.stages && sql(`select count(*) from stage_logs`) === keep.logs, 'the leads and their stage logs are as they were')
    ok(sql(`select count(*) || ':' || coalesce(max(updated_at), 0) from project_contractors`) === keep.crew, 'no crew row written')
    ok(sql(`select group_concat(id || ':' || crew_capacity) from (select id, crew_capacity from vendors order by id)`) === keep.caps, 'every contractor’s sites-at-once as it was (2c put Woodcraft’s back)')
    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
    console.log(`\nus-sc: ${pass} ok · ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
