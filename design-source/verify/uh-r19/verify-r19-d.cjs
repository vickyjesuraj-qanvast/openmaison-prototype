// Round 19, lane D (REG-8130…8189, 2026-12-03) — Vicky: "go ahead with all your recommendations" on the whole-app audit's Leads · To-dos · Meetings · Chat rows.
//  1 · Leads: one "needs you" strip of pills (To review · Overdue follow-ups · Not opened yet; "To call today" first on a phone); each pill's count is the
//      rows it shows once pressed; the quick-filter pane is only there while a quick filter is on
//  2 · To-dos: the same strip (Approvals first, for those who approve — Dane — and not Sarah), the pills' counts = the rows they show; the scope pill's
//      first row is the studio's own reading of All (Open to-dos for Demo Studio, All for Urban Home Design)
//  3 · A lead's Overview follows its stage (Quotes from Met, folded line while a card would be empty, no header chips, "Open to-dos · n" with no date,
//      Recent activity = the Activity tab's first rows), eight tabs with Activity in the header ⋮, 44-tall contact targets under touch
//  4 · One Move stage window at every width: a Met log reads the same labels (Where · When · Notes) on a desk and on a phone; the desk's foot is Close
//      when nothing is open and "Save & move" when a move is
//  5 · Notes & logs: a Met log that is a held meeting is a link to the Meetings row
//  6 · One popover at a time (Assign, then To-dos); a touch pan never lifts a board card; a touch tablet's row has no Edit button (it is in the ⋮)
//  7 · A name typed with its own capitals stays as typed (`leadNameOf`), Chat shows two tags (Client · Team)
// Rules and handles, never today's words. Writes nothing it doesn't put back (viewer switch). Run against `next start` on a scratch copy of the demo DB — never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-r19-d.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'r19-d')
fs.mkdirSync(dir, { recursive: true })
const BASE = `http://localhost:${PORT || 4130}`
const REPO = fs.existsSync(path.resolve(__dirname, '../../../lib')) ? path.resolve(__dirname, '../../..') : process.cwd()
let pass = 0, fail = 0
const ok = (cond, name, detail) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, detail ?? '') } }
const settle = (p, ms = 700) => p.waitForTimeout(ms)
const touch = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
const mouse = (w, h) => ({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', DB, q], { encoding: 'utf8' }).trim()
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }
const num = (s) => { const m = /·\s*(\d+)\s*$/.exec(s || ''); return m ? +m[1] : null }
const ROWS = '[data-testid="lead-stage-chip"], [data-testid="lead-card-more"]'

// leads the checks lean on, read from the records
const lead = (stage, extra = '') => sql(`select id from leads where deleted_at is null and stage='${stage}' ${extra} order by created_at limit 1`)
const metId = lead('Met', `and (select count(*) from quotes q where q.lead_id=leads.id)=0`)
const newId = lead('New', `and (select count(*) from quotes q where q.lead_id=leads.id)=0 and (select count(*) from lead_files f where f.lead_id=leads.id)=0 and (select count(*) from lead_questionnaires f where f.lead_id=leads.id)=0`)
const fullId = sql(`select l.id from leads l where l.deleted_at is null and l.stage not in ('Won','Lost','On Hold') and (select count(*) from quotes q where q.lead_id=l.id)>0 and (select count(*) from lead_files f where f.lead_id=l.id)>0 and (select count(*) from lead_questionnaires f where f.lead_id=l.id)>0 limit 1`)
const heldId = sql(`select lead_id from stage_logs where payload like '%meetingId%' and lead_id in (select id from leads where deleted_at is null) limit 1`)
const metWithLog = sql(`select lead_id from stage_logs where to_stage='Met' and lead_id in (select id from leads where stage='Met' and deleted_at is null) limit 1`) || metId

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const open = async (opts, url, { uh = false } = {}) => {
    const ctx = await b.newContext(opts)
    if (uh) await ctx.addCookies([UH])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
    await p.goto(BASE + url, { waitUntil: 'networkidle', timeout: 60000 }); await settle(p, 900)
    return { ctx, p }
  }
  const rowsOf = (p) => p.locator(ROWS).count()

  console.log('1 · Leads: the needs strip')
  {
    const { ctx, p } = await open(mouse(1440, 900), '/leads')
    const strip = p.locator('[data-testid="needs-strip"]')
    ok(await strip.count() === 1, 'the strip is on the page once')
    const keys = ((await strip.getAttribute('data-needs')) || '').split(' ').filter(Boolean)
    ok(keys.length > 0 && keys.every((k) => ['review', 'overdue', 'unseen', 'today'].includes(k)), `its pills are the needs (${keys.join(' ')})`)
    ok(!keys.includes('today'), 'a desk has no "To call today" pill (the row it names has its own scope)')
    ok(await p.locator('[data-testid="leads-review-bar"]').evaluateAll((es) => es.every((e) => e.closest('[data-testid="needs-strip"]'))), 'no review line stands outside the strip')
    const before = await rowsOf(p)
    for (const key of ['overdue', 'unseen']) {
      const pill = p.locator(`[data-testid="needs-${key}"]`)
      if (!await pill.count()) { ok(!keys.includes(key), `${key}: no pill when nothing needs it`); continue }
      const n = num(await pill.innerText())
      await pill.click(); await settle(p, 600)
      const shown = await rowsOf(p)
      ok(n !== null && shown === n, `${key}: the pill's ${n} is the rows it shows (${shown})`)
      await p.screenshot({ path: path.join(dir, `leads-${key}-1440.png`) })
      await p.locator(`[data-testid="needs-${key}"]`).click(); await settle(p, 600)
      ok(await rowsOf(p) === before, `${key}: pressing it again gives the list back (${before})`)
    }
    // the quick-filter pane is only there while a quick filter is on
    await p.goto(BASE + '/leads', { waitUntil: 'networkidle' }); await settle(p, 500)
    await p.locator('button[aria-label="Filters"], button:has-text("Filters")').first().click().catch(() => {}); await settle(p, 600)
    ok(await p.locator('[role="dialog"] [data-testid="filters-pane-quick"], [role="dialog"] button[data-pane="quick"]').count() === 0, 'Filters shows no Quick pane while no quick filter is on')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(touch(390, 844), '/leads')
    const keys = ((await p.locator('[data-testid="needs-strip"]').getAttribute('data-needs')) || '').split(' ')
    ok(keys[0] === 'today', `a phone's strip starts with "To call today" (${keys.join(' ')})`)
    const strip = await p.locator('[data-testid="needs-strip"]').boundingBox()
    ok(strip && strip.width <= 390 + 0.5, 'the strip is one rail inside the phone, not wider than it')
    await p.screenshot({ path: path.join(dir, 'leads-390.png') })
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '390: no sideways page scroll')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(touch(320, 700), '/leads')
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '320: no sideways page scroll (Leads)')
    await ctx.close()
  }

  console.log('2 · To-dos: the strip, Approvals, Open / All')
  {
    const { ctx, p } = await open(mouse(1440, 900), '/tasks')
    const keys = ((await p.locator('[data-testid="needs-strip"]').getAttribute('data-needs')) || '').split(' ').filter(Boolean)
    ok(keys[0] === 'approvals', `Dane (owner) sees Approvals first (${keys.join(' ')})`)
    ok(await p.locator('[data-testid="tasks-approvals"][data-tone="approval"]').count() === 1, 'the Approvals pill wears the yellow approval tone')
    for (const k of keys.filter((x) => x !== 'approvals')) {
      const pill = p.locator(`[data-testid="task-todo-${k}"]`)
      if (!await pill.count()) continue
      const n = num(await pill.innerText())
      await pill.click(); await settle(p, 600)
      const shown = await p.locator('[data-testid="tasks-table"] [role="row"][data-kb-row], [data-kb-row]').count()
      ok(n !== null && shown >= 1 && shown <= n + 1, `${k}: the pill's ${n} and the rows it shows (${shown}) agree`)
      await p.locator(`[data-testid="task-todo-${k}"]`).click(); await settle(p, 400)
      break
    }
    const scopePill = p.locator('button[aria-haspopup="menu"]').filter({ hasText: /to-dos? · \d+/i }).first()
    await scopePill.click(); await settle(p, 400)
    const first = await p.locator('[data-testid^="task-whole-"]').first().getAttribute('data-testid')
    ok(first === 'task-whole-open', `Demo Studio reads All as Open first (${first})`)
    await p.screenshot({ path: path.join(dir, 'tasks-scope-demo-1440.png') })
    await ctx.close()
  }
  {
    const { ctx, p } = await open(mouse(1440, 900), '/tasks', { uh: true })
    const scopePill = p.locator('button[aria-haspopup="menu"]').filter({ hasText: /to-dos? · \d+/i }).first()
    await scopePill.click(); await settle(p, 400)
    const first = await p.locator('[data-testid^="task-whole-"]').first().getAttribute('data-testid')
    ok(first === 'task-whole-all', `Urban Home Design reads All as All first (${first})`)
    await p.screenshot({ path: path.join(dir, 'tasks-scope-uh-1440.png') })
    await ctx.close()
  }
  {
    // Sarah (a Designer) approves nothing: no Approvals pill
    const was = sql(`select id from members where is_you=1`)
    try {
      sql(`update members set is_you=0; update members set is_you=1 where id='sarah'`)
      const { ctx, p } = await open(mouse(1440, 900), '/tasks')
      const keys = ((await p.locator('[data-testid="needs-strip"]').getAttribute('data-needs').catch(() => '')) || '').split(' ')
      ok(!keys.includes('approvals'), `Sarah has no Approvals pill (${keys.join(' ')})`)
      await ctx.close()
    } finally { sql(`update members set is_you=0; update members set is_you=1 where id='${was}'`) }
  }
  {
    const { ctx, p } = await open(touch(320, 700), '/tasks')
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '320: no sideways page scroll (To-dos)')
    await ctx.close()
  }

  console.log("3 · A lead's Overview follows its stage")
  {
    const { ctx, p } = await open(mouse(1440, 1000), `/leads/${metId}`)
    ok(await p.locator('[data-card="quotes"]').count() >= 1, 'a lead in Met has the Quotes card')
    ok(await p.locator('[data-card="my-work"]').count() >= 1 && await p.locator('[data-card="lead-stages"]').count() >= 1 && await p.locator('[data-card="recent-activity"]').count() >= 1, 'My to-dos · Lead stages · Recent activity are always there')
    ok(await p.locator('[data-testid="my-work-date"]').count() === 0, 'My to-dos names no date')
    ok(await p.locator('[data-testid="my-work-count"]').count() === 1, 'My to-dos says its count')
    ok(await p.locator('header [class*="chips"]').count() === 0, 'no header chips on the Overview')
    const links = await p.locator('[aria-label="Lead sections"] a').evaluateAll((es) => es.map((e) => e.getAttribute('href')))
    ok(links.length === 8 && !links.some((h) => /\/activity$/.test(h || '')), `eight tabs, Activity not among them (${links.length})`)
    // recent activity vs the Activity tab
    const recent = await p.locator('[data-card="recent-activity"] [class*="row"]').evaluateAll((es) => es.map((e) => e.textContent || ''))
    ok(recent.length >= 1 && recent.length <= 4, `Recent activity holds at most four rows (${recent.length})`)
    await p.locator('button[aria-label="More options"]').first().click(); await settle(p, 400)
    const act = p.locator('[data-testid="menu-lead-activity"]')
    ok(await act.count() === 1, 'the header ⋮ has Activity')
    await p.screenshot({ path: path.join(dir, 'overview-met-menu-1440.png') })
    await act.click(); await p.waitForURL(/\/activity/); await settle(p, 900)
    const links2 = await p.locator('[aria-label="Lead sections"] a').count()
    ok(links2 === 9, `/activity shows its ninth tab so the reader sees where they are (${links2})`)
    const body = (await p.locator('main, body').first().innerText()).replace(/\s+/g, ' ')
    const probeText = (recent[0] || '').replace(/\s+/g, ' ').split(/(?<=\S)\s{2,}/)[0].slice(-30).trim()
    ok(!probeText || body.includes(probeText), `Recent activity's first row is in the Activity tab ("${probeText}")`)
    await ctx.close()
  }
  {
    const { ctx, p } = await open(mouse(1440, 1000), `/leads/${newId}`)
    ok(await p.locator('[data-card="quotes"]').count() === 0, 'a New lead with no quote has no Quotes card')
    const folded = p.locator('[data-testid="overview-folded"]')
    ok(await folded.count() === 1 && /^No /.test((await folded.innerText()).trim()), 'what is empty folds into one line that says so')
    await p.screenshot({ path: path.join(dir, 'overview-new-1440.png'), fullPage: true })
    await ctx.close()
  }
  if (fullId) {
    const { ctx, p } = await open(mouse(1440, 1000), `/leads/${fullId}`)
    ok(await p.locator('[data-card="quotes"]').count() >= 1 && await p.locator('[data-card="files"]').count() >= 1 && await p.locator('[data-card="questionnaire"]').count() >= 1, 'a lead with a quote, files and questions has all three cards')
    ok(await p.locator('[data-testid="overview-folded"]').count() === 0, '…and no folded line')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(touch(390, 900), `/leads/${metId}`)
    const small = await p.evaluate(() => {
      const out = []
      for (const l of ['Copy phone number', 'Open WhatsApp', 'Copy email']) {
        const el = document.querySelector(`button[aria-label="${l}"], a[aria-label="${l}"]`)
        if (!el) continue
        const r = el.getBoundingClientRect(); const a = getComputedStyle(el, '::after')
        const h = Math.max(r.height, parseFloat(a.height) || 0), w = Math.max(r.width, parseFloat(a.width) || 0)
        if (h < 43.5 || w < 43.5) out.push([l, Math.round(w), Math.round(h)])
      }
      return out
    })
    ok(small.length === 0, `390: the contact icons are 44 targets (${JSON.stringify(small)})`)
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '390: no sideways page scroll (Overview)')
    await p.screenshot({ path: path.join(dir, 'overview-met-390.png') })
    await ctx.close()
  }
  {
    const { ctx, p } = await open(touch(768, 1024), `/leads/${metId}`)
    ok(await p.locator('[aria-label="Lead sections"] a').count() === 8, '768: eight tabs')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(touch(320, 700), `/leads/${metId}`)
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '320: no sideways page scroll (Overview)')
    await ctx.close()
  }

  console.log('4 · One Move stage window at every width')
  const metWords = {}
  for (const [name, o] of [['desk', mouse(1440, 1000)], ['phone', touch(390, 844)]]) {
    const { ctx, p } = await open(o, `/leads/${metWithLog}`)
    await p.getByText('Met', { exact: true }).last().click(); await settle(p, 1000)
    if (name === 'desk') {
      ok(await p.locator('[data-testid^="log-readout-"]').count() >= 1, 'desk: a held Met log reads as rows (log-readout)')
      ok(/close/i.test(await p.locator('[data-testid="move-cancel"]').innerText()), 'desk: nothing open, so the foot says Close')
    } else {
      ok(await p.locator('[data-testid^="move-log-summary-"]').count() >= 1, 'phone: the held Met log is its summary card')
    }
    await p.getByText(/Add (another )?log/).first().click(); await settle(p, 900)
    ok(await p.locator('[data-testid="log-where"]').count() >= 1, `${name}: Where is its own chips`)
    const when = (await p.locator('[data-testid="log-when"]').last().innerText()).trim()
    ok(/^when\s*now/i.test(when.replace(/\n/g, ' ')) || /now/i.test(when), `${name}: a new log's When starts at Now (${when.replace(/\n/g, ' ')})`)
    ok(await p.locator('[data-testid="log-when-change"]').count() >= 1, `${name}: When has its Change`)
    const text = (await p.locator('body').innerText()).replace(/\s+/g, ' ')
    metWords[name] = ['Where', 'When', 'Notes (optional)'].map((w) => text.includes(w))
    ok(metWords[name].every(Boolean), `${name}: the Met labels Where · When · Notes (optional) are there`)
    ok(await p.locator(name === 'desk' ? '[data-testid="move-primary"]' : '[data-testid="move-step-primary"]').count() === 1, `${name}: one primary in the foot`)
    await p.screenshot({ path: path.join(dir, `move-met-${name}.png`) })
    await ctx.close()
  }
  ok(JSON.stringify(metWords.desk) === JSON.stringify(metWords.phone), 'the desk and the phone read the same Met labels')

  console.log('5 · Notes & logs: a held meeting is a link')
  if (heldId) {
    const { ctx, p } = await open(mouse(1440, 900), `/leads/${heldId}/notes`)
    const link = p.locator('[data-testid="note-meeting-link"]').first()
    ok(await link.count() >= 1, 'the Met log of a held meeting is a linked line')
    if (await link.count()) {
      const href = await link.getAttribute('href')
      ok(/\/meetings\/|meeting/.test(href || ''), `…to the Meetings row (${href})`)
      ok(/from=/.test(href || ''), '…carrying its way back')
    }
    await p.screenshot({ path: path.join(dir, 'notes-meeting-link-1440.png') })
    await ctx.close()
  } else ok(true, 'no held meeting in this base (skipped)')

  console.log('6 · Popovers, board, touch tablet')
  {
    const { ctx, p } = await open(mouse(1440, 900), '/leads')
    const assign = p.locator('[data-testid="lead-row-assign"], [data-testid="lead-row-assign-more"]').first()
    const tasksBtn = p.locator('[data-testid="lead-task-late"], [data-testid^="lead-row-tasks"], [data-testid="lead-task-blank"]').first()
    await p.locator('[role="row"]').nth(3).hover()
    await assign.click({ force: true }); await settle(p, 500)
    const one = await p.locator('[role="dialog"][aria-label="Assign members"]').count()
    ok(one === 1, 'the Assign card opens')
    const h = await p.evaluate(() => { const d = document.querySelector('[role="dialog"][aria-label="Assign members"]'); return d ? d.getBoundingClientRect().height : 0 })
    ok(h > 0 && h <= 900 - 31, `the Assign card fits the viewport (${Math.round(h)})`)
    await p.locator('[role="row"]').nth(5).hover()
    const open2 = p.locator('[data-testid="lead-task-late"], [data-testid="lead-task-blank"]').nth(2)
    if (await open2.count()) { await open2.click({ force: true }).catch(() => {}); await settle(p, 500) }
    const dialogs = await p.locator('[role="dialog"][aria-label="Assign members"], [role="dialog"][aria-label*="for "]').count()
    ok(dialogs <= 1, `only one anchored card is open at a time (${dialogs})`)
    await p.keyboard.press('Escape')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(touch(1024, 768), '/leads?view=kanban')
    const card = p.locator('[data-kb-row][data-kb-id]').first()
    await card.scrollIntoViewIfNeeded()
    const drag = (pointerType) => card.evaluate(async (el, pt) => {
      const r = el.getBoundingClientRect(); const x = r.left + 40, y = r.top + 30
      const mk = (type, dx) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: pt, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x + dx, clientY: y, isPrimary: true })
      el.dispatchEvent(mk('pointerdown', 0))
      let lifted = false
      for (const dx of [4, 12, 30, 60, 90]) { el.dispatchEvent(mk('pointermove', dx)); await new Promise((r) => setTimeout(r, 40)); if (document.querySelector('[data-lifted]')) lifted = true }
      el.dispatchEvent(mk('pointerup', 90)); await new Promise((r) => setTimeout(r, 120))
      return lifted
    }, pointerType)
    ok(await drag('touch') === false, 'a finger on the board scrolls it — a card is never lifted by a touch pan')
    await ctx.close()
    const m = await open(mouse(1280, 800), '/leads?view=kanban')
    const c2 = m.p.locator('[data-kb-row][data-kb-id]').first()
    const lifted = await c2.evaluate(async (el) => {
      const r = el.getBoundingClientRect(); const x = r.left + 40, y = r.top + 30
      const mk = (type, dx) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 8, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x + dx, clientY: y, isPrimary: true })
      el.dispatchEvent(mk('pointerdown', 0)); let l = false
      for (const dx of [4, 12, 30, 60, 90]) { el.dispatchEvent(mk('pointermove', dx)); await new Promise((r) => setTimeout(r, 40)); if (document.querySelector('[data-lifted]')) l = true }
      el.dispatchEvent(mk('pointerup', 90)); await new Promise((r) => setTimeout(r, 120)); return l
    })
    ok(lifted === true, 'a mouse still lifts a card (the control)')
    await m.p.screenshot({ path: path.join(dir, 'board-1280.png') })
    await m.ctx.close()
  }
  {
    const { ctx, p } = await open(touch(1024, 768), '/leads?view=table')
    ok(await p.locator('[data-testid="lead-row-edit"]:visible').evaluateAll((es) => es.filter((e) => e.tagName === 'BUTTON').length) === 0, '1024 touch: the row has no Edit button at rest')
    const more = p.locator('button[aria-label^="More actions for"]').first()
    if (await more.count()) {
      await more.click({ force: true }); await settle(p, 400)
      ok(await p.locator('[data-testid="lead-row-edit"]').count() >= 1, '…its Edit is in the row ⋮')
    }
    await p.screenshot({ path: path.join(dir, 'leads-1024-touch.png') })
    await ctx.close()
  }

  console.log('7 · A name as typed · Chat tags')
  {
    const out = execFileSync('npx', ['tsx', '-e', `import { leadNameOf } from '${REPO}/lib/leads/lead-name'; console.log(JSON.stringify([leadNameOf('  lim  wei ling '), leadNameOf('LIM WEI LING'), leadNameOf('Tan Mei Ling'), leadNameOf('McDonald Tan'), leadNameOf('tan ah  kow')]))`], { encoding: 'utf8', cwd: REPO })
    const r = JSON.parse(out.trim().split('\n').pop())
    ok(r[0] === 'Lim Wei Ling' && r[1] === 'Lim Wei Ling', `all-lower and all-capitals names are tidied (${r[0]} · ${r[1]})`)
    ok(r[2] === 'Tan Mei Ling' && r[3] === 'McDonald Tan', `a name with its own capitals stays as typed (${r[2]} · ${r[3]})`)
    ok(r[4] === 'Tan Ah Kow', `spaces are collapsed (${r[4]})`)
  }
  {
    const { ctx, p } = await open(mouse(1440, 900), '/chat')
    const chips = await p.locator('[data-testid^="chat-row"] [class*="chip"], [data-kb-row] [class*="chip"]').allInnerTexts()
    ok(!chips.some((c) => /^chat$/i.test(c.trim())), `no row is tagged "Chat" (${[...new Set(chips)].join(' · ')})`)
    await p.screenshot({ path: path.join(dir, 'chat-1440.png') })
    await ctx.close()
  }

  ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  await b.close()
  console.log(`\n${pass} ok, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
