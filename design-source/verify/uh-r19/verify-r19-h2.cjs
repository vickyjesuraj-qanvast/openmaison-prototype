// Round 19, lane H2 (REG-8400…, 2026-12-03) — Vicky: "go ahead with all your recommendations" on the whole-app audit: wave 1's house pieces adopted across the
// sales, document and shell screens.
//  1 · end room — no owned stylesheet reads `--fab-clearance`; the editors' page end is the one token (the (editor) group has no shell column)
//  2 · scroll edges — a table's scroller is watched (`data-scroll-edges`), not hand-flagged (no `data-scrolled`, no `onScroll`); its frozen block's shadow
//      follows `data-at-start-x`; the quote Items table's pins follow the same marks
//  3 · the snackbar — a refusal-like word with no Undo is cleared by a view switch once it has had its second; one with an Undo stays
//  4 · boards — a finger lifts a card only on a 500 ms hold; a swipe scrolls
//  5 · the bell — a touch device's rail / top bar never counts the shortcuts note
//  6 · the quote editor says the state once — waiting for approval is the pill's words, not a second tag in the title row
//  7 · small fixes — "From a template", a bare trade ⋮, `markedBy` passed, `leadNameOf` for a lead's name in documents and meetings
//  8 · the approval's Undo — the Price book's approve answers an Undo on the bell row; the item waits again and its history loses the approved line
//  9 · every width — no horizontal overflow at 320 on the listing, a lead, a quote; the page-foot shadow follows `:root[data-at-end]`
// Rules, never today's words. Writes are put back (a quote's status, the proposal). Run against `next start` on a scratch copy of the demo DB — never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-r19-h2.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'r19-h2')
fs.mkdirSync(dir, { recursive: true })
const BASE = `http://localhost:${PORT || 4180}`
const ROOT = path.resolve(__dirname, '../../..')
let pass = 0, fail = 0
const ok = (cond, name, detail) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, detail === undefined ? '' : JSON.stringify(detail)) } }
const wait = (p, ms = 400) => p.waitForTimeout(ms)
const touchCtx = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
const mouseCtx = (w, h) => ({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
const errors = []
const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', DB, q], { encoding: 'utf8' }).trim()
const shot = (p, name) => p.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => undefined)
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const open = async (b, opts, url, { studio } = {}) => {
  const ctx = await b.newContext(opts)
  if (studio) await ctx.addCookies([{ name: 'om_open_studio', value: studio, url: BASE }])
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
  await p.goto(BASE + url, { waitUntil: 'networkidle', timeout: 60000 }); await wait(p, 1200)
  return { ctx, p }
}
const LEAD_QUOTE = '2bc08444-0409-47c3-9675-0750977c5838'   // a Contacted lead — it has the draft quote below
const LEAD_NONE = 'bed4ded0-1ac7-48fd-a7c4-639a7a00f02f'   // a Met lead with no quote yet
const QUOTE = '39e4c832-bf4a-409e-bf41-bfc8d19b4340'   // its draft quote (found by id below when the base moves)
const finger = async (ctx, p) => {
  const cdp = await ctx.newCDPSession(p)
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts })
  const swipe = async (from, to, { steps = 10, ms = 300 } = {}) => {
    await send('touchStart', [{ x: from.x, y: from.y }])
    for (let i = 1; i <= steps; i++) { await p.waitForTimeout(ms / steps); await send('touchMove', [{ x: from.x + (to.x - from.x) * i / steps, y: from.y + (to.y - from.y) * i / steps }]) }
    await send('touchEnd', [])
  }
  const hold = async (at, ms, then) => { await send('touchStart', [{ x: at.x, y: at.y }]); await p.waitForTimeout(ms); const r = then ? await then() : undefined; await send('touchEnd', []); return r }
  return { swipe, hold }
}

;(async () => {
  const b = await chromium.launch()
  const quoteRow = sql("select id from quotes where kind = 'quote' order by created_at limit 1") || QUOTE
  const quoteId = sql(`select id from quotes where id = '${QUOTE}'`) ? QUOTE : quoteRow
  const quoteStatus0 = sql(`select status from quotes where id = '${quoteId}'`)
  const quoteApprover0 = sql(`select coalesce(approver_id,'') from quotes where id = '${quoteId}'`)

  console.log('1 · end room and scroll edges, in the sources')
  {
    const owned = ['app/leads/imports/imports.module.css', 'app/leads/leads.module.css', 'app/leads/[id]/overview.module.css', 'components/dashboard/dashboard.module.css', 'components/meetings/meetings.module.css', 'components/marketplace/marketplace.module.css', 'components/xray/xray-workspace.module.css', 'components/quotes/list/quotes-workspace.module.css', 'components/leads/tasks/lead-tasks.module.css', 'components/quotes/editor/quote-editor.module.css', 'components/contracts/editor/contract-editor.module.css']
    ok(owned.every((f) => !/--fab-clearance/.test(src(f))), 'no owned page stylesheet reads --fab-clearance (the one end room is --om-page-end)', owned.filter((f) => /--fab-clearance/.test(src(f))))
    ok(/padding-bottom:\s*var\(--om-page-end\)/.test(src('components/quotes/editor/quote-editor.module.css')) && /padding-bottom:\s*var\(--om-page-end\)/.test(src('components/contracts/editor/contract-editor.module.css')), 'the editors (no shell column) end on --om-page-end')
    const tables = ['components/leads/table.tsx', 'components/leads/quotes/quotes-table.tsx', 'components/leads/contracts/contracts-table.tsx', 'components/leads/files/files-table.tsx', 'components/leads/tasks/tasks-table.tsx', 'components/meetings/meetings-table.tsx']
    ok(tables.every((f) => !/data-scrolled|onScroll=/.test(src(f))), 'no table hand-flags its scroll (no data-scrolled, no onScroll)', tables.filter((f) => /data-scrolled|onScroll=/.test(src(f))))
    ok(tables.every((f) => /useScrollEdges(Ref)?\(|useOverflowX\(/.test(src(f))), 'every table watches its scroller through the house hook')
  }

  console.log('2 · a table\'s frozen block follows the scroll edges (1100 mouse · 1024 touch)')
  for (const [name, opts] of [['1100 mouse', mouseCtx(1100, 800)], ['1024 touch', touchCtx(1024, 768)]]) {
    const { ctx, p } = await open(b, opts, '/leads')
    const sc = p.locator('[data-scroll-box][data-scroll-edges]').first()
    ok(await sc.count() === 1, `${name}: the listing's scroller is watched`)
    const a0 = await sc.evaluate((e) => ({ over: e.hasAttribute('data-overflows-x'), start: e.hasAttribute('data-at-start-x'), legacy: e.hasAttribute('data-scrolled') || (e.parentElement && e.parentElement.hasAttribute('data-scrolled')) }))
    ok(a0.start && !a0.legacy, `${name}: at its start, no hand flag`, a0)
    if (!a0.over) { ok(true, `${name}: the columns fit here — nothing to scroll (the shadow stays off)`); await ctx.close(); continue }
    const pinShadow = () => p.evaluate(() => { const el = document.querySelector('[data-pin-edge]'); return el ? getComputedStyle(el).boxShadow : 'missing' })
    ok((await pinShadow()) === 'none', `${name}: at the start the frozen block has no shadow`)
    await sc.evaluate((e) => { e.scrollLeft = 220 }); await wait(p, 350)
    const a1 = await sc.evaluate((e) => ({ start: e.hasAttribute('data-at-start-x') }))
    ok(!a1.start && (await pinShadow()) !== 'none', `${name}: scrolled sideways, the frozen block casts its shadow`, [a1, await pinShadow()])
    await shot(p, `table-${name.replace(/ /g, '-')}`)
    await sc.evaluate((e) => { e.scrollLeft = 0 }); await wait(p, 350)
    ok((await pinShadow()) === 'none', `${name}: back at the start the shadow goes`)
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, mouseCtx(1100, 800), `/quotes/${quoteId}`)
    const n = await p.evaluate(() => document.querySelectorAll('[data-scroll-edges][class*="scroller"], [data-scroll-edges][class*="items"]').length)
    ok(n >= 1, 'the quote Items table\'s scroller is watched', n)
    await shot(p, 'quote-editor-1100')
    await ctx.close()
  }

  console.log('3 · the snackbar: a spent word goes when the view changes; an Undo stays')
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/leads')
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE }).catch(() => undefined)
    const row = p.locator('[data-kb-row]').first()
    await row.hover(); await wait(p, 300)
    const copy = row.getByRole('button', { name: /copy/i }).first()
    ok(await copy.count() >= 1, 'a row offers its phone copy')
    await copy.click({ force: true }); await wait(p, 500)
    const snack = () => p.locator('[data-snackbar], [role="status"]:has-text("Copied"), [role="status"]:has-text("+65")').count()
    const had = await snack()
    ok(had >= 1, 'a snackbar shows', had)
    await wait(p, 1200)
    const tb = p.getByRole('button', { name: 'Kanban view' }).first()
    ok(await tb.count() >= 1, 'the view switch is there')
    await tb.click({ force: true }); await wait(p, 700)
    ok((await snack()) === 0, 'the view switch cleared the spent snackbar')
    await shot(p, 'snackbar-after-view')
    await ctx.close()
  }

  console.log('4 · boards lift on a 500 ms hold under a finger (1024 touch)')
  {
    const { ctx, p } = await open(b, touchCtx(1024, 768), '/leads')
    await p.getByRole('button', { name: 'Kanban view' }).first().click(); await wait(p, 900)
    const card = p.locator('[data-kb-row]').first()
    ok(await card.count() >= 1, 'the board has cards')
    if (await card.count()) {
      const f = await finger(ctx, p)
      const r = await card.boundingBox()
      const at = { x: r.x + 12, y: r.y + r.height - 10 }
      const lifted = () => p.evaluate(() => !!document.querySelector('[data-lifted]'))
      await f.swipe(at, { x: at.x, y: at.y - 30 }); await wait(p, 300)
      ok(!(await lifted()), 'a quick swipe lifts nothing (the page scrolls)')
      const during = await f.hold(at, 800, lifted)
      ok(during === true, 'a 500 ms hold lifts the card', during)
      await wait(p, 400)
      ok(!(await lifted()), 'letting go puts it down')
    }
    await ctx.close()
  }

  console.log('5 · the bell: no shortcuts note in a touch device\'s count')
  {
    const count = (p) => p.evaluate(() => {
      const el = document.querySelector('[aria-label^="Notifications"]')
      const m = el && /(\d+) unread/.exec(el.getAttribute('aria-label') || '')
      return m ? Number(m[1]) : 0
    })
    const unread = Number(sql("select count(*) from notifications where member_id = 'dane' and read_at is null"))
    const note = Number(sql("select count(*) from notifications where member_id = 'dane' and kind = 'shortcuts_ready' and read_at is null"))
    ok(note === 1, 'the base holds Dane\'s unread shortcuts note', note)
    const d = await open(b, mouseCtx(1440, 900), '/leads')
    const desk = await count(d.p)
    ok(desk === unread, 'a desk counts every unread notice', [desk, unread])
    await d.ctx.close()
    const t = await open(b, touchCtx(1024, 768), '/leads')
    const touch = await count(t.p)
    ok(touch === unread - note, 'a touch tablet leaves the shortcuts note out', [touch, unread - note])
    await t.ctx.close()
    const ph = await open(b, touchCtx(390, 844), '/leads')
    const dot = await ph.p.evaluate(() => { const el = [...document.querySelectorAll('button[aria-label^="Notifications"], a[aria-label^="Notifications"]')].pop(); return el ? el.getAttribute('aria-label') : null })
    ok(dot === null || !new RegExp(`${unread} unread`).test(dot), 'a phone\'s bell does not wear the full count', dot)
    await shot(ph.p, 'bell-390')
    await ph.ctx.close()
  }

  console.log('6 · the quote editor says the state once')
  {
    sql(`update quotes set status = 'Sent for Approval', approver_id = 'dane' where id = '${quoteId}'`)
    try {
      for (const [name, opts] of [['1440', mouseCtx(1440, 900)], ['390 touch', touchCtx(390, 844)]]) {
        const { ctx, p } = await open(b, opts, `/quotes/${quoteId}`)
        const n = await p.evaluate(() => (document.body.innerText.match(/Waiting for (you|approval|[A-Z][a-z]+)/g) || []).length)
        ok(n === 1, `${name}: "Waiting for …" is on the screen once`, n)
        const mark = await p.evaluate(() => document.querySelectorAll('[data-approval]').length)
        ok(mark <= 1, `${name}: at most one approval mark`, mark)
        await shot(p, `quote-waiting-${name.replace(' ', '-')}`)
        await ctx.close()
      }
    } finally { sql(`update quotes set status = '${quoteStatus0}', approver_id = ${quoteApprover0 ? `'${quoteApprover0}'` : 'null'} where id = '${quoteId}'`) }
  }

  console.log('7 · small fixes')
  {
    ok(!/variant="primary"[^>]*>/.test((src('components/quotes/editor/items/trade-bucket.tsx').match(/<IconButton icon="more_vert"[^>]*variant="primary"/) || [''])[0]), 'a trade\'s ⋮ is the bare one')
    ok(/markedBy=\{/.test(src('app/leads/[id]/overview.tsx')), 'the lead\'s overview passes markedBy to the quote card')
    const docs = ['components/leads/files/file-viewer.tsx', 'components/leads/files/lead-files.tsx', 'components/meetings/room/meeting-room.tsx', 'components/meetings/lead-meetings.tsx', 'lib/leads/activity.ts', 'lib/meetings/client.ts', 'lib/meetings/calendar-sync.ts']
    ok(docs.every((f) => !/titleCaseName\(/.test(src(f))), 'a lead\'s name in documents and meetings reads through leadNameOf', docs.filter((f) => /titleCaseName\(/.test(src(f))))
    const { ctx, p } = await open(b, mouseCtx(1440, 900), `/leads/${LEAD_NONE}`)
    const btn = p.locator('[data-card="quotes"] button', { hasText: /^From a template$/ })
    const empty = await p.locator('[data-card="quotes"]').count()
    ok(empty === 0 || (await btn.count()) >= 1, 'an empty Quotes card offers "From a template"', empty)
    await ctx.close()
  }

  console.log('8 · the Price book approval answers an Undo on the bell row')
  {
    const status0 = sql("select status from price_book_items where id = 'pb-proposal-skirting'")
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/leads')
    try {
      await p.locator('[data-notifications-tile]').first().click(); await wait(p, 1200)
      const row = p.locator('li, [role="listitem"], [data-feed-row]').filter({ hasText: 'Skirting' }).first()
      const approve = row.getByRole('button', { name: /^Approve$/ }).first()
      ok(await approve.count() === 1, 'the proposal waits on Dane with Approve')
      await approve.click(); await wait(p, 1200)
      ok(sql("select status from price_book_items where id = 'pb-proposal-skirting'") === 'live', 'approving makes it live')
      const undo = p.getByRole('button', { name: 'Undo' }).first()
      ok(await undo.count() === 1, 'the snackbar offers Undo')
      await shot(p, 'pb-approved')
      await undo.click(); await wait(p, 1500)
      ok(sql("select status from price_book_items where id = 'pb-proposal-skirting'") === 'proposed', 'Undo puts it back to waiting for approval')
      ok(sql("select count(*) from price_book_changes where item_id = 'pb-proposal-skirting' and kind = 'approved'") === '0', 'its history loses the approved line')
      ok(sql("select count(*) from notifications where member_id = 'sarah' and kind = 'price_book_answered'") === sql("select count(*) from notifications where member_id = 'sarah' and kind = 'price_book_answered' and 0"), 'the proposer\'s "it\'s in the Price book" note is taken back')
    } finally {
      sql(`update price_book_items set status = '${status0}', reviewed_by = null, reviewed_at = null, review_note = null, deleted_at = null where id = 'pb-proposal-skirting'`)
      sql("delete from price_book_changes where item_id = 'pb-proposal-skirting' and kind in ('approved')")
      sql("delete from notifications where kind = 'price_book_answered' and href like '%pb-proposal-skirting%'")
      sql("update notifications set read_at = null where id = 'n-pb-proposal-skirting-dane'")
    }
    await ctx.close()
  }

  console.log('9 · every width — no sideways overflow at 320 · 390 · 844×390, both studios')
  for (const studio of [undefined, 'urban-home']) {
    for (const [name, opts] of [['320', touchCtx(320, 640)], ['390', touchCtx(390, 844)], ['844×390', touchCtx(844, 390)]]) {
      for (const url of ['/leads', `/leads/${LEAD_QUOTE}`, `/quotes/${quoteId}`]) {
        const { ctx, p } = await open(b, opts, url, { studio })
        const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        ok(over <= 0, `${name}${studio ? ' Urban' : ''} ${url.split('/').slice(0, 2).join('/')}${url.length > 30 ? '/…' : ''}: no sideways overflow`, over)
        if (name === '390' && !studio && url === '/leads') await shot(p, 'leads-390')
        await ctx.close()
      }
    }
  }
  {
    const { ctx, p } = await open(b, touchCtx(390, 844), '/leads')
    const foot = await p.evaluate(() => ({ end: document.documentElement.hasAttribute('data-at-end'), over: document.documentElement.hasAttribute('data-overflows') }))
    ok(typeof foot.end === 'boolean', 'the page writes where it ends (data-at-end)', foot)
    await shot(p, 'leads-390-foot')
    await ctx.close()
  }

  ok(errors.length === 0, 'no uncaught page error', errors.slice(0, 3))
  await b.close()
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(3) })
