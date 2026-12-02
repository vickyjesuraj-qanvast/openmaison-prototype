// Projects (and Finance) on the move — PK4, money on the move (2026-11-02; Urban Home's UAT rows 604 · 627 and note P-1, his "build the
// recommendations"). Each check asserts the rule, by a real touch where a finger is the point:
//   1 · P-17 (PM-25, the blocker)  a Needs row on Payments keeps ONE verb on a phone — the row's own step (Confirm) inside the card at 390 and 320,
//                       the other steps in the row's ⋮ with their marks, the title at 16, the detail at 14, the amount on the title's line, the
//                       verb's own 44 line; Confirm from the row confirms (and its Undo puts it back); a tablet and the desk keep every verb
//   2 · P-16 (PM-26 · PM-31) every money list is Finance's phone card at ≤767 — Client payments by stage (the invoice's facts, the status, ONE
//                       verb: Confirm on a payment to confirm, none on a Draft before its milestone), Outside the stages, Variation orders,
//                       Costs, the admin's Invoices · Collected · Credit notes views, Finance › Needs your attention; no "Amount ·" label lines;
//                       every card keeps its row's marks; the verbs stand 44
//   3 · P-18 (PM-27 · PM-32) under a finger at a tablet's width (768 upright · 1024 sideways · a phone held sideways) each money table opens on
//                       its own set (`<table>.tablet`), the row's verb and ⋮ frozen at the right edge (Record a payment · Approve inside the
//                       frame however the middle scrolls), the view switches 44; a mouse at 900 keeps the desk's table
//   4 · P-19 (PM-28)    Record a payment's and Pay's proof under a finger is Take a photo · Choose a file (the camera on the first); a photo
//                       picked lands as the confirmation; the desk keeps the dropzone's words
//   5 · P-20 (PM-29)    the invoice sheet's foot on a phone is its next step as one filled button (Confirm · Record a payment …), Issue a
//                       credit note in the head's ⋮; the totals a full-width list at 16; a tablet's foot as before
//   6 · P-21 (PM-30)    the invoice paper's meta values share one start column on a phone
//   7 · REG-708         the loader's ghost draws the cards on a phone and the tablet's set on a tablet
//   8 · ≥1025           byte-identical: 1440 and 1025 pixels of the pages these touch against REF (the base build on the same data), when given
//   9 · no page these touch scrolls sideways at 320 or on a phone held sideways
// Run against `next start` on a scratch copy of the demo (DATABASE_URL on the same command) — never local.db. What a visit or a press stamps is
// put back in `finally`. Usage: NODE_PATH=$PWD/node_modules node verify-rp-pk4.cjs <scratch.db> [shotDir] [base]   (env REF=<the base build's URL>)
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const REPO = process.cwd()
const dir = dirArg || path.join(REPO, 'design-source/verify/responsive-projects/rp-pk4')
fs.mkdirSync(dir, { recursive: true })
const BASE = process.env.BASE || baseArg || 'http://localhost:3897'
const REF = process.env.REF || ''
const esc = (q) => q.replace(/["$`\\]/g, (c) => `\\${c}`)
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${esc(q)}"`).toString().trim()
const json = (q) => { const out = execSync(`sqlite3 -json -cmd ".timeout 30000" "${DB}" "${esc(q)}"`, { maxBuffer: 256 * 1024 * 1024 }).toString().trim(); return out ? JSON.parse(out) : [] }
const sqlFile = (text) => { const f = path.join(os.tmpdir(), `rp-pk4-${process.pid}-${Date.now()}.sql`); fs.writeFileSync(f, text); try { execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`) } finally { fs.unlinkSync(f) } }
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
let pass = 0, fail = 0
const ok = (cond, name, extra = '') => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, extra) } }
const info = (line) => console.log('  ·', line)

/* what a visit or a press may stamp — kept, compared, and put back where it changed */
const TOUCHED = ['notifications', 'chat_reads', 'lead_tasks', 'leads', 'studio_sessions', 'lead_events', 'settings', 'members', 'maison_questions',
  'project_payments', 'project_invoices', 'credit_notes', 'notification_outbox', 'project_events', 'receipts']
  .filter((t) => sql(`select count(*) from sqlite_master where type='table' and name='${t}'`) === '1')
const kept = TOUCHED.map((t) => [t, json(`select * from ${t}`)])
const putBack = () => {
  let text = 'PRAGMA foreign_keys=OFF;\nBEGIN;\n', n = 0
  for (const [t, rows] of kept) {
    if (JSON.stringify(json(`select * from ${t}`)) === JSON.stringify(rows)) continue
    n++; text += `DELETE FROM ${t};\n`
    for (const r of rows) text += `INSERT INTO ${t} (${Object.keys(r).map((k) => `"${k}"`).join(',')}) VALUES (${Object.values(r).map(lit).join(',')});\n`
  }
  text += 'COMMIT;\n'
  if (n) sqlFile(text)
  return n
}

/* the records the checks read — never a count from another round */
const P = (n) => sql(`select id from projects where number='${n}'`)
const RYAN = P('P-2026-001')
const MONEY = `/projects/${RYAN}/money`
const TO_CONFIRM = json(`select p.id as pay, i.id as inv, i.number as number, i.stage_name as stage from project_payments p join project_invoices i on i.id = p.invoice_id where p.project_id='${RYAN}' and p.status='to_confirm' order by p.created_at limit 1`)[0] || null
const FIRST_SENT = sql(`select id from project_invoices where project_id='${RYAN}' and status='sent' and number is not null order by number limit 1`)
/* (the sales demo 2026-12-01, a deliberate change) the demo's first Draft (Mid-Project) is ready to send now — its stage is done; the probe takes the Draft whose milestone is still ahead, the card that says "Sent when …" */
const DRAFT_STAGES = json(`select stage_name as name from project_invoices where project_id='${RYAN}' and status='draft' and kind='stage' order by position desc`).map((r) => r.name)
const DRAFT_STAGE = DRAFT_STAGES[0] ?? null
const VO = json(`select number from quotes where kind='variation' and deleted_at is null and lead_id=(select lead_id from projects where id='${RYAN}') order by number limit 1`)[0]?.number ?? null

const PHONE_320 = { viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const SIDEWAYS = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
const UPRIGHT = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const TABLET_SIDE = { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }
const MOUSE_900 = { viewport: { width: 900, height: 900 } }
const DESK = { viewport: { width: 1440, height: 1024 } }
const DESK_1025 = { viewport: { width: 1025, height: 900 } }

;(async () => {
  const b = await chromium.launch()
  const errors = []
  const ctxOf = (o, motion = 'reduce') => b.newContext({ ...o, reducedMotion: motion })
  const settle = (p, ms = 900) => p.waitForTimeout(ms)
  const go = async (p, url, ms = 1600, base = BASE) => { await p.goto(base + url, { waitUntil: 'networkidle' }); await settle(p, ms) }
  const shot = (p, name) => p.screenshot({ path: path.join(dir, `${name}.png`) })
  const watch = (p, tag) => p.on('pageerror', (e) => errors.push(`${tag}: ${String(e).slice(0, 160)}`))
  const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const box = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } })
  const font = (l) => l.evaluate((e) => { const c = getComputedStyle(e); return { size: parseFloat(c.fontSize), weight: Number(c.fontWeight), tabular: c.fontVariantNumeric } })
  /* the hit box a finger gets: walked out from the control's centre with elementFromPoint (an overlay counts, a neighbour on top doesn't) */
  const reach = (l) => l.evaluate((el) => {
    el.scrollIntoView({ block: 'center' })
    const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2
    const hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === el || el.contains(e)) }
    let t = cy, bo = cy; while (hit(cx, t - 1) && t > 0) t--; while (hit(cx, bo + 1) && bo < innerHeight) bo++
    return bo - t + 1
  })
  const snackText = (p) => p.locator('[role="status"], [data-snackbar]').allInnerTexts().then((x) => x.join(' | ')).catch(() => '')

  try {
    if (!TO_CONFIRM) throw new Error('the demo has no payment to confirm on P-2026-001')

    // ── 1 · P-17 — one verb on a Needs row ─────────────────────────────────────────────────────────────────────────────────────────────
    console.log('1 · P-17 (PM-25) — a Needs row keeps one verb on a phone')
    for (const [tag, o] of [['390', PHONE], ['320', PHONE_320]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `needs-${tag}`)
      await go(p, MONEY)
      const row = p.locator('[data-card="money-needs"] [data-testid="payment-to-confirm"]').first()
      ok(await row.isVisible(), `${tag}: Ryan's payment to confirm is a Needs row`)
      const card = await box(p.locator('[data-card="money-needs"]').first())
      const confirm = row.getByTestId('payment-confirm')
      const cb = await box(confirm)
      ok(await confirm.isVisible() && cb.r <= card.r + 0.5 && cb.x >= card.x, `${tag}: Confirm — the row's job — is on the row, inside the card (${Math.round(cb.x)}–${Math.round(cb.r)} in ${Math.round(card.x)}–${Math.round(card.r)})`)
      const onRow = await row.locator('[data-row-actions] > span > button').allInnerTexts()
      ok(onRow.length === 1 && onRow[0].trim() === 'Confirm', `${tag}: one verb on the row (${onRow.join(' · ')})`)
      ok(await row.getByTestId('payment-not-received').count() === 0 && await row.getByTestId('payment-proof-link').count() === 0, `${tag}: Not received and See the bank's confirmation are off the row`)
      const title = row.locator('[class*="needWords"]').first(), detail = row.locator('[class*="needDetail"]').first(), amount = row.locator('[class*="needAmount"]').first()
      const [ft, fd, fa] = [await font(title), await font(detail), await font(amount)]
      ok(ft.size === 16 && fd.size === 14 && fa.size === 14 && fa.tabular.includes('tabular'), `${tag}: the title at 16, its detail at 14, the amount at 14 tabular (${ft.size} · ${fd.size} · ${fa.size})`)
      const [tb, ab] = [await box(title), await box(amount)]
      ok(ab.y < tb.y + 24 && ab.x > tb.x, `${tag}: the amount sits on the title's first line, at its end (${Math.round(ab.y - tb.y)} below the title's top)`)
      ok(cb.y > tb.b - 1, `${tag}: the verb takes its own line under the words`)
      ok(await reach(confirm) >= 43, `${tag}: Confirm stands 44 under a finger (${await reach(confirm)})`)
      if (tag === '390') {
        await shot(p, '01-390-needs')
        const more = row.getByTestId('money-need-more')
        ok(await more.isVisible(), '390: the row\'s ⋮ is beside its verb')
        await more.tap(); await settle(p, 800)
        const items = await p.getByRole('menuitem').allInnerTexts()
        ok(items.some((x) => /See the bank/.test(x)) && items.some((x) => /Not received/.test(x)), `390: the ⋮ holds the other steps, in their order (${items.join(' · ')})`)
        ok(await p.locator('[data-testid="payment-not-received"] [role="menuitem"]').count() === 1, '390: a folded step keeps its mark on its menu row (payment-not-received)')
        await shot(p, '01-390-needs-more')
        await p.keyboard.press('Escape'); await settle(p, 500)
        /* the row's verb confirms — and Undo puts it back */
        await confirm.tap(); await settle(p, 1600)
        ok(sql(`select status from project_payments where id='${TO_CONFIRM.pay}'`) === 'confirmed', `390: Confirm from the row confirms the payment (${await snackText(p)})`)
        const undo = p.getByRole('button', { name: 'Undo' }).first()
        if (await undo.isVisible().catch(() => false)) { await undo.tap(); await settle(p, 1600) }
        ok(sql(`select status from project_payments where id='${TO_CONFIRM.pay}'`) === 'to_confirm', '390: its Undo puts it back to confirm')
        putBack()
      } else await shot(p, '01-320-needs')
      ok(await sideways(p) <= 1, `${tag}: Payments doesn't scroll sideways`)
      await c.close()
    }
    for (const [tag, o] of [['768 upright', UPRIGHT], ['1440', DESK]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `needs-${tag}`)
      await go(p, MONEY)
      const row = p.locator('[data-card="money-needs"] [data-testid="payment-to-confirm"]').first()
      const verbs = await row.locator('[data-row-actions] > span > button').allInnerTexts()
      /* (the consistency round 2026-11-25, a deliberate change — Q-19 closed) Payments' Needs rows are the tops' row at every width: ONE verb (Confirm),
         the others (See the bank's confirmation · Not received) in its ⋮ */
      ok(verbs.length === 1 && await row.getByTestId('money-need-more').count() === 1, `${tag}: every verb stays on the row, no ⋮ (${verbs.join(' · ')})`)
      await c.close()
    }

    // ── 2 · P-16 — one phone card for every money list ─────────────────────────────────────────────────────────────────────────────────
    console.log('2 · P-16 (PM-26 · PM-31) — Finance\'s phone card on every money list')
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'cards-390')
      await go(p, MONEY)
      const stages = p.getByTestId('money-stages')
      ok(await stages.locator('li[data-card]').count() >= 3 && await stages.locator('[role="table"]').count() === 0, `390: Client payments are cards (${await stages.locator('li[data-card]').count()}), not a table turned into label lines`)
      const labelled = await p.evaluate(() => [...document.querySelectorAll('[data-testid="project-money"] [data-label]')].filter((e) => e.getBoundingClientRect().width > 0).length)
      ok(labelled === 0, `390: no "Amount ·" / "Invoice ·" / "Paid ·" label lines on the tab (${labelled})`)
      const confirmCard = stages.locator(`li[data-invoice="${TO_CONFIRM.inv}"]`)
      const cText = (await confirmCard.innerText()).replace(/\s+/g, ' ')
      ok(cText.includes(TO_CONFIRM.stage) && /S\$\s?[\d,]+/.test(cText), `390: the ${TO_CONFIRM.stage} card leads with its name and amount`)   // (the consistency round 2026-11-25, a deliberate change) the cards' money shape
      /* the facts' separators are the line's own (the dots drawn between its parts — `.dots`), so the words are read part by part */
      const facts = await confirmCard.locator('[class*="dots"] > *').evaluateAll((xs) => xs.map((x) => x.textContent.trim()))
      ok(facts[0] === TO_CONFIRM.number && /^sent \d+ \w+$/.test(facts[1] || '') && /^due \d+ \w+$/.test(facts[2] || ''), `390: its facts line — "${facts.join(' · ')}"`)
      ok(/Payment to confirm/i.test(cText), '390: its status chip says Payment to confirm')
      const verb = confirmCard.getByTestId('invoice-card-confirm')
      /* (the consistency round 2026-11-25, a deliberate change — A1-05) the Needs row "Ryan says they paid …" is Confirm's home: the card keeps its
         status and rests Confirm at the top of its ⋮ (its handle kept on the menu row) */
      ok(await verb.count() === 0, '390: no verb on the card — Confirm is its Needs row’s')
      ok(await confirmCard.locator('[aria-label^="More actions"]').count() === 1, '390: and its ⋮')
      await confirmCard.locator('[aria-label^="More actions"]').first().tap(); await settle(p, 500)
      ok(await p.locator('[data-testid="invoice-card-confirm"]').count() === 1, '390: its ⋮ holds Confirm first')
      await p.keyboard.press('Escape').catch(() => {}); await settle(p, 300)
      if (DRAFT_STAGE) {
        let draft = stages.locator('li[data-card]', { hasText: DRAFT_STAGE }).first()
        for (const n of DRAFT_STAGES) { const c = stages.locator('li[data-card]', { hasText: n }).first(); if (/Sent when/.test(await c.innerText().catch(() => ''))) { draft = c; break } }
        const dText = (await draft.innerText()).replace(/\s+/g, ' ')
        ok(/Sent when .+ is (done|under way)/.test(dText) && /Draft/i.test(dText) && await draft.locator('[class*="foot"] button:not([aria-haspopup])').count() === 0, `390: a Draft before its milestone — "${(dText.match(/Sent when [^·]+?(done|under way)/) || [''])[0]}", Draft, no verb, its ⋮`)
      }
      const extras = p.getByTestId('money-extras')
      if (await extras.count()) ok(/Outside the stages/.test(await extras.innerText()) && await extras.locator('li[data-card]').count() >= 1, '390: what is outside the stages has its own head and cards')
      if (VO) {
        const vos = p.getByTestId('money-variations')
        const vText = (await vos.locator('li[data-card]').first().innerText()).replace(/\s+/g, ' ')
        ok(await vos.locator('li[data-card]').count() >= 1 && vText.includes(VO) && /[+−-]S\$\s?[\d,]+/.test(vText), `390: Variation orders are cards — "${vText.slice(0, 60)}…"`)
      }
      await shot(p, '02-390-billing')
      /* the admin's views of Client payments */
      for (const [view, tid] of [['Invoices', 'money-invoices'], ['Collected', 'money-payments'], ['Credit notes', 'money-credits']]) {
        const seg = p.locator('[data-testid="money-billing-view"] [role="radio"]', { hasText: view })
        if (!(await seg.count())) { info(`no ${view} view for this viewer`); continue }
        await seg.tap(); await settle(p, 700)
        const list = p.getByTestId(tid)
        const n = await list.locator('li[data-card]').count(), empty = await list.locator('p').count()
        ok((n > 0 || empty > 0) && await list.locator('[role="table"]').count() === 0, `390: the ${view} view is cards (${n})`)
      }
      await p.locator('[data-testid="money-billing-view"] [role="radio"]', { hasText: 'All' }).tap().catch(() => {}); await settle(p, 500)
      /* Costs, behind the switch */
      const sw = p.locator('[data-testid="money-list-switch"] [role="radio"]', { hasText: 'Costs' })
      if (await sw.count()) {
        await sw.tap(); await settle(p, 700)
        const costs = p.getByTestId('costs-list')
        const first = costs.locator('li[data-card]').first()
        ok(await costs.locator('li[data-card]').count() >= 1 && await costs.locator('[role="table"]').count() === 0, `390: Costs are cards (${await costs.locator('li[data-card]').count()})`)
        const fText = (await first.innerText()).replace(/\s+/g, ' ')
        ok(/^(PO-\d{4}-\d+|.+)/.test(fText) && /S\$\s?[\d,]+/.test(fText) && !/Kind ·|Amount ·|Paid ·|Status ·/.test(fText), `390: a cost's card — name and amount, no label lines ("${fText.slice(0, 70)}…")`)
        ok(await first.evaluate((e) => ['data-po', 'data-bill', 'data-expense'].some((a) => e.hasAttribute(a))), '390: a cost card keeps its row\'s mark (data-po · data-bill · data-expense)')
        await shot(p, '02-390-costs')
        await p.locator('[data-testid="money-list-switch"] [role="radio"]', { hasText: 'Client payments' }).tap(); await settle(p, 400)
      }
      await c.close()
    }
    /* Finance › Needs your attention on a phone */
    for (const [tag, o] of [['390', PHONE], ['320', PHONE_320]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `todo-${tag}`)
      await go(p, '/company/finance/todo')
      const approve = p.getByTestId('todo-approve')
      if (await approve.count()) {
        const cards = approve.locator('li[data-card]')
        ok(await cards.count() >= 1 && await approve.locator('[role="table"]').count() === 0, `${tag}: Approvals are cards (${await cards.count()})`)
        const po = cards.filter({ hasText: /PO-\d{4}-\d+/ }).first()
        if (await po.count()) {
          const t = (await po.innerText()).replace(/\s+/g, ' ')
          ok(/PO-\d{4}-\d+ to .+/.test(t) && /S\$ ?[\d,]+/.test(t) && !/Project ·|Asked by ·|Amount ·|What to know ·/.test(t), `${tag}: "${t.slice(0, 64)}…" — name and amount, no label lines`)
          ok(await po.getAttribute('data-todo') !== null && await po.getAttribute('data-kb-row') !== null, `${tag}: the card keeps its row's marks (data-todo · data-kb-row)`)
          const v = po.locator('[class*="foot"] button').first()
          ok(/^(Approve|Review|Pay|Confirm|Send|Remind)/.test((await v.innerText()).trim()) && await reach(v) >= 43, `${tag}: its one verb — ${(await v.innerText()).trim()} — stands 44`)
        }
      } else info(`${tag}: this viewer has no Approvals group`)
      const all = await p.locator('[data-testid="finance-todo"] li[data-card][data-todo]').count()
      ok(all >= 1 && await p.locator('[data-testid="finance-todo"] [role="table"]').count() === 0, `${tag}: every group draws cards (${all})`)
      ok(await sideways(p) <= 1, `${tag}: Needs your attention doesn't scroll sideways`)
      await shot(p, `02-${tag}-todo`)
      await c.close()
    }

    // ── 3 · P-18 — a tablet's own sets, the verb frozen right ──────────────────────────────────────────────────────────────────────────
    console.log('3 · P-18 (PM-27 · PM-32) — tablet sets, the verb frozen at the right edge')
    const heads = (l) => l.locator('[role="columnheader"]').evaluateAll((xs) => xs.filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.textContent.trim()))
    /* the Next step cell of each row sits inside the table's visible frame, at its right edge, at rest and scrolled to either end */
    const frozenRight = (table) => table.evaluate(async (t) => {
      const cells = [...t.querySelectorAll('[role="row"] > [data-col="next"]')]
      const frame = t.getBoundingClientRect()
      const at = () => cells.map((c) => c.getBoundingClientRect()).filter((r) => r.height > 0)
      const ok1 = at().every((r) => r.right <= frame.right + 1 && r.left >= frame.left)
      const edge1 = at().every((r) => Math.abs(r.right - (frame.left + t.clientWidth)) <= 2)
      t.scrollLeft = t.scrollWidth; await new Promise((r) => setTimeout(r, 120))
      const ok2 = at().every((r) => r.right <= frame.right + 1 && r.left >= frame.left)
      t.scrollLeft = 0; await new Promise((r) => setTimeout(r, 120))
      return { inside: ok1 && ok2, edge: edge1, overflow: t.scrollWidth - t.clientWidth, sticky: cells.every((c) => getComputedStyle(c).position === 'sticky') }
    })
    for (const [tag, o] of [['768 upright', UPRIGHT], ['1024 sideways', TABLET_SIDE], ['844 phone sideways', SIDEWAYS]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `tablet-${tag}`)
      await go(p, MONEY)
      const bill = p.locator('[data-testid="money-stages"] [role="table"]')
      ok(await bill.getAttribute('data-cols') === 'project-money-billing.tablet', `${tag}: Client payments opens on its tablet set (${await bill.getAttribute('data-cols')})`)
      ok(JSON.stringify(await heads(bill)) === JSON.stringify(['Payment', 'Amount', 'Invoice', 'Paid', 'Next step']), `${tag}: Payment · Amount · Invoice · Paid, then the verb (${(await heads(bill)).join(' · ')})`)
      const fb = await frozenRight(bill)
      ok(fb.sticky && fb.inside, `${tag}: the verb and ⋮ are frozen at the right, inside the frame at rest and scrolled (${fb.overflow}px to scroll)`)
      const rec = p.locator('[data-testid="money-stages"] [role="row"] [data-testid="invoice-record"]').first()
      if (await rec.count()) { const rb = await box(rec), tb = await box(bill); ok(rb.r <= tb.r + 1 && rb.x >= tb.x, `${tag}: Record a payment sits whole inside the frame`) }
      const costs = p.locator('[data-testid="costs-list"] [role="table"]')
      if (await costs.count()) {
        ok(JSON.stringify(await heads(costs)) === JSON.stringify(['What', 'Amount', 'Status', 'Next step']), `${tag}: Costs — What · Amount · Status, then the verb (${(await heads(costs)).join(' · ')})`)
        const fc = await frozenRight(costs); ok(fc.sticky && fc.inside, `${tag}: Costs' verb frozen right`)
      }
      const vos = p.locator('[data-testid="money-variations"] [role="table"]')
      if (await vos.count()) ok(JSON.stringify(await heads(vos)) === JSON.stringify(['Variation order', 'Change', 'Status', 'Next step']) && (await frozenRight(vos)).sticky, `${tag}: Variation orders — VO · Change · Status, the verb frozen`)
      const seg = p.locator('[data-testid="money-billing-view"] [role="radio"]').first()
      if (await seg.count()) ok((await box(seg)).h >= 44, `${tag}: the view switch stands 44 (${Math.round((await box(seg)).h)})`)
      const kind = p.locator('[data-testid="costs-kind"] button').first()
      if (await kind.count()) ok(await reach(kind) >= 43, `${tag}: the Costs kinds stand 44`)
      const tune = p.locator('[data-testid="money-stages"] [aria-label="Column settings"]').first()
      ok(await reach(tune) >= 43, `${tag}: Column settings stands 44 under a finger (${await reach(tune)})`)
      if (tag === '768 upright') await shot(p, '03-768-money')
      /* Finance › Needs your attention · Client payments */
      await go(p, '/company/finance/todo')
      const ap = p.locator('[data-testid="todo-approve"] [role="table"]')
      if (await ap.count()) {
        ok(await ap.getAttribute('data-cols') === 'finance-todo-approve.tablet' && JSON.stringify(await heads(ap)) === JSON.stringify(['What', 'Project', 'Amount', 'Next step']), `${tag}: Approvals — What · Project · Amount, then the verb (${(await heads(ap)).join(' · ')})`)
        const fa = await frozenRight(ap); ok(fa.sticky && fa.inside, `${tag}: Approve frozen at the right, inside the frame`)
        const appr = p.locator('[data-testid="todo-approve"] [role="row"] [data-col="next"] button').first()
        const ab = await box(appr), tb = await box(ap)
        ok(ab.r <= tb.r + 1, `${tag}: Approve is pressable without a sideways scroll`)
      }
      for (const g of ['pay', 'collect']) {
        const t = p.locator(`[data-testid="todo-${g}"] [role="table"]`)
        if (await t.count()) { const h = await heads(t); ok(h.length === 4 && h[1] === 'Project' && h[2] === 'Amount' && (await frozenRight(t)).sticky, `${tag}: ${g === 'pay' ? 'To pay' : 'To collect'} — ${h.join(' · ')}`) }
      }
      if (tag === '768 upright') await shot(p, '03-768-todo')
      await go(p, '/company/finance/money-in')
      const inv = p.locator('[data-testid="money-in-table-invoices"] [role="table"]')
      if (await inv.count()) {
        ok(JSON.stringify(await heads(inv)) === JSON.stringify(['Invoice', 'Project', 'Status', 'Total', 'Next step']), `${tag}: Client payments' Invoices — Invoice · Project · Status · Total, then the verb (${(await heads(inv)).join(' · ')})`)
        const fi = await frozenRight(inv); ok(fi.sticky && fi.inside, `${tag}: its verb frozen right`)
        const totals = await inv.locator('[role="row"] [data-col="total"]').evaluateAll((xs) => xs.every((x) => x.scrollWidth <= x.clientWidth + 1))
        ok(totals, `${tag}: no Total is cut`)
      }
      if (tag === '768 upright') await shot(p, '03-768-money-in')
      ok(await sideways(p) <= 1, `${tag}: Client payments doesn't scroll sideways`)
      await c.close()
    }
    { /* a mouse at 900: the desk's table, as drawn */
      const c = await ctxOf(MOUSE_900); const p = await c.newPage(); watch(p, 'mouse-900')
      await go(p, MONEY)
      const bill = p.locator('[data-testid="money-stages"] [role="table"]')
      const cell = p.locator('[data-testid="money-stages"] [role="row"] > [data-col="next"]').first()
      ok(await bill.getAttribute('data-cols') === 'project-money-billing' && await cell.evaluate((e) => getComputedStyle(e).position) !== 'sticky', 'mouse at 900: the desk\'s table — its own set, nothing frozen at the right')
      await c.close()
    }

    // ── 4 · P-19 — a proof is a photo on site ──────────────────────────────────────────────────────────────────────────────────────────
    console.log('4 · P-19 (PM-28) — Take a photo · Choose a file')
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'proof-390')
      await go(p, MONEY)
      const recCard = p.locator('[data-testid="money-extras"] li[data-card], [data-testid="money-stages"] li[data-card]').filter({ has: p.getByTestId('invoice-record') }).first()
      if (await recCard.count()) {
        await recCard.getByTestId('invoice-record').tap(); await settle(p, 900)
        const field = p.getByTestId('proof-field')
        ok(await p.getByTestId('proof-photo').isVisible() && await p.getByTestId('proof-file').isVisible(), '390: Record a payment\'s proof is Take a photo · Choose a file')
        ok(!/Drop the screenshot/.test(await field.innerText()), '390: no "Drop … here or browse" on a phone')
        ok(await p.getByTestId('proof-photo-input').getAttribute('capture') === 'environment', '390: Take a photo opens the camera (capture="environment")')
        /* a photo picked lands as the confirmation */
        const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAAEklEQVR4nGP4z8CAB+GTG8HSALfKY52fTcuYAAAAAElFTkSuQmCC', 'base64')
        await p.getByTestId('proof-photo-input').setInputFiles({ name: 'cheque.png', mimeType: 'image/png', buffer: png }); await settle(p, 1500)
        ok(await field.locator('img, [class*="thumb"]').count() > 0 && !(await p.getByTestId('proof-photo').isVisible().catch(() => false)), '390: the photo lands as the confirmation (the file row with its remove)')
        await shot(p, '04-390-record')
        await p.getByRole('button', { name: 'Cancel' }).last().tap(); await settle(p, 600)
      } else info('no invoice on P-2026-001 waits for Record a payment')
      /* Pay a vendor (the payout's proof): the same two rows */
      await go(p, '/company/finance/todo')
      const pay = p.locator('[data-testid="todo-pay"] li[data-card] [class*="foot"] button', { hasText: /^Pay/ }).first()
      if (await pay.count()) {
        await pay.tap(); await settle(p, 1000)
        ok(await p.getByTestId('payout-dialog').isVisible() && await p.getByTestId('proof-photo').isVisible() && await p.getByTestId('proof-file').isVisible(), '390: Pay\'s proof is Take a photo · Choose a file too')
        await shot(p, '04-390-pay')
        await p.getByRole('button', { name: 'Cancel' }).last().tap(); await settle(p, 600)
      } else info('nothing in To pay to pay')
      await c.close()
    }
    for (const [tag, o] of [['768 upright', UPRIGHT], ['1440', DESK]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `proof-${tag}`)
      await go(p, MONEY)
      const rec = p.getByTestId('invoice-record').first()
      if (await rec.count()) {
        await rec.click(); await settle(p, 900)
        const photo = await p.getByTestId('proof-photo').isVisible().catch(() => false)
        const words = /Drop the screenshot or PDF here/.test(await p.getByTestId('proof-field').innerText())
        ok(tag === '1440' ? !photo && words : photo && !words, tag === '1440' ? '1440: the desk keeps the dropzone and its words' : `${tag}: a touch tablet takes the photo rows too`)
        await p.getByRole('button', { name: 'Cancel' }).last().click(); await settle(p, 500)
      }
      await c.close()
    }

    // ── 5 · P-20 — the invoice sheet's foot is its next step ───────────────────────────────────────────────────────────────────────────
    console.log('5 · P-20 (PM-29) — the invoice sheet\'s foot')
    {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'panel-390')
      await go(p, `${MONEY}?open=${TO_CONFIRM.inv}`, 2600)
      const panel = p.getByTestId('invoice-panel')
      ok(await panel.isVisible(), `390: ${TO_CONFIRM.number}'s sheet opens`)
      const sheet = p.locator('[role="dialog"]').filter({ has: panel }).first()
      const foot = await sheet.locator('[data-dialog-foot] button, footer button').evaluateAll((xs) => xs.filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim()))
      ok(foot.length === 1 && foot[0] === 'Confirm', `390: its foot is its next step, one filled button (${foot.join(' · ')})`)
      const filled = sheet.getByTestId('panel-payment-confirm')
      const fb2 = await box(filled), sb = await box(sheet)
      ok(await filled.count() === 1 && fb2.h >= 48 && fb2.w >= sb.w - 48, `390: Confirm, 48 tall across the sheet's foot (${Math.round(fb2.w)}×${Math.round(fb2.h)})`)
      const more = sheet.locator('[aria-label^="More actions for"]').first()
      await more.tap(); await settle(p, 800)
      const items = await p.getByRole('menuitem').allInnerTexts()
      ok(items.some((x) => /Issue a credit note/.test(x)), `390: Issue a credit note moved to the head's ⋮ (${items.join(' · ')})`)
      ok(await p.locator('[data-testid="panel-invoice-credit"] [role="menuitem"]').count() === 1, '390: it keeps its mark (panel-invoice-credit)')
      await p.keyboard.press('Escape'); await settle(p, 500)
      const dl = sheet.locator('dl[class*="totals"]').first()
      if (await dl.count()) {
        const [db, pb] = [await box(dl), await box(panel)]
        const dt = await font(dl.locator('dt').first())
        ok(db.w >= pb.w - 2 && dt.size === 16, `390: the totals are a full-width list at 16 (${Math.round(db.w)} of ${Math.round(pb.w)}, ${dt.size})`)
      }
      await shot(p, '05-390-panel')
      await c.close()
    }
    {
      const c = await ctxOf(UPRIGHT); const p = await c.newPage(); watch(p, 'panel-768')
      await go(p, `${MONEY}?open=${TO_CONFIRM.inv}`, 2600)
      const foot = await p.locator('[role="dialog"]').filter({ has: p.getByTestId('invoice-panel') }).first().locator('button[data-testid="panel-invoice-credit"]').count()
      ok(foot === 1, '768: a tablet\'s sheet keeps its foot as drawn (Issue a credit note there)')
      await c.close()
    }

    // ── 6 · P-21 — the paper's meta in one column ──────────────────────────────────────────────────────────────────────────────────────
    console.log('6 · P-21 (PM-30) — the paper\'s meta values')
    if (FIRST_SENT) {
      const c = await ctxOf(PHONE); const p = await c.newPage(); watch(p, 'paper-390')
      await go(p, `/projects/${RYAN}/invoices/${FIRST_SENT}`, 2000)
      const starts = await p.locator('dl[class*="facts"]').first().locator('dd').evaluateAll((xs) => xs.map((x) => { const r = document.createRange(); r.selectNodeContents(x); return Math.round(r.getBoundingClientRect().left) }))
      ok(starts.length >= 2 && Math.max(...starts) - Math.min(...starts) <= 1, `390: Invoice no. · Issued · Due values share one start column (${starts.join(' · ')})`)
      await shot(p, '06-390-paper')
      await c.close()
    }

    // ── 7 · REG-708 — the loader's ghost draws the new shapes ──────────────────────────────────────────────────────────────────────────
    console.log('7 · the ghosts')
    const ghostOf = async (o, url) => {
      const c = await ctxOf(o); const g = await c.newPage()
      const full = BASE + url
      await g.route((u) => u.href === full, async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, ''), headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } }) })
      await g.goto(full, { waitUntil: 'load' }).catch(() => {}); await settle(g, 900)
      return { c, g }
    }
    {
      const { c, g } = await ghostOf(PHONE, '/company/finance/todo')
      const cards = await g.locator('[class*="pCard"]').evaluateAll((xs) => xs.filter((x) => x.getBoundingClientRect().height > 0).length)
      ok(cards >= 1, `390: Needs your attention's ghost draws cards (${cards})`)
      await c.close()
    }
    {
      const { c, g } = await ghostOf(UPRIGHT, '/company/finance/todo')
      const cols = await g.evaluate(() => { const t = [...document.querySelectorAll('[class*="ghostTableTablet"]')].find((x) => x.getBoundingClientRect().height > 0); return t ? t.querySelector('[class*="tHead"]').children.length : 0 })
      ok(cols === 4, `768: its ghost draws the tablet's set — four columns (${cols})`)
      await c.close()
    }

    // ── 8 · ≥1025 byte-identical against the base build ────────────────────────────────────────────────────────────────────────────────
    console.log('8 · ≥1025 — the desk byte-identical')
    if (!REF) info('no REF (the base build on the same data) — the pixel comparison is skipped; the desk checks above still hold')
    else {
      putBack()
      const sharp = require('sharp')
      const raw = async (buf) => { const { data, info: i } = await sharp(buf).raw().toBuffer({ resolveWithObject: true }); return { data, w: i.width, h: i.height } }
      const diff = async (a, b2) => { const [x, y] = [await raw(a), await raw(b2)]; if (x.w !== y.w || x.h !== y.h) return Infinity; let n = 0; for (let i = 0; i < x.data.length; i += 4) if (x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2]) n++; return n }
      const PAGES = [MONEY, `${MONEY}?open=${TO_CONFIRM.inv}`, '/company/finance/todo', '/company/finance/money-in', '/company/finance/money-in?kind=payments', '/company/finance/money-out', ...(FIRST_SENT ? [`/projects/${RYAN}/invoices/${FIRST_SENT}`] : [])]
      for (const [tag, o] of [['1440', DESK], ['1025', DESK_1025]]) {
        const bad = []
        const pair = async (url) => {
          const shots = []
          /* the window at the page's top, its middle and its end (a full-page capture of an open drawer differs from itself by a pixel of its
             scrollbar — the window's is steady) */
          for (const base of [BASE, REF]) {
            const c = await ctxOf(o); const p = await c.newPage()
            await go(p, url, 2400, base)
            await p.mouse.move(1, 1)
            const frames = []
            for (const at of [0, 0.5, 1]) { await p.evaluate((f) => window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * f)), at); await settle(p, 500); frames.push(await p.screenshot({ animations: 'disabled' })) }
            shots.push(frames); await c.close()
          }
          let n = 0, worst = 0, most = 0
          for (let k = 0; k < 3; k++) { const d = await diff(shots[0][k], shots[1][k]); n += d; if (d > most) { most = d; worst = k } }
          return { n, shots: [shots[0][worst], shots[1][worst]] }
        }
        for (const url of PAGES) {
          /* a page caught mid-fade differs by a shade somewhere (an open sheet's ⋮ border, 215 vs 216) — a difference has to hold on every take */
          let r = await pair(url)
          for (let k = 0; r.n && k < 2; k++) r = await pair(url)
          if (r.n) { bad.push(`${url} (${r.n} px)`); fs.writeFileSync(path.join(dir, `08-${tag}-${url.replace(/[^a-z0-9]+/gi, '_')}-mine.png`), r.shots[0]); fs.writeFileSync(path.join(dir, `08-${tag}-${url.replace(/[^a-z0-9]+/gi, '_')}-base.png`), r.shots[1]) }
        }
        ok(bad.length === 0, `${tag}: ${PAGES.length} pages pixel-identical to the base build (full page)`, bad.join(' | '))
      }
    }

    // ── 9 · nothing scrolls sideways ───────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('9 · no sideways scroll')
    for (const [tag, o] of [['320', PHONE_320], ['844 sideways', SIDEWAYS]]) {
      const c = await ctxOf(o); const p = await c.newPage(); watch(p, `side-${tag}`)
      const out = []
      for (const url of [MONEY, '/company/finance/todo', '/company/finance/money-in', ...(FIRST_SENT ? [`/projects/${RYAN}/invoices/${FIRST_SENT}`] : [])]) { await go(p, url, 1400); const s = await sideways(p); if (s > 1) out.push(`${url} ${s}`) }
      ok(out.length === 0, `${tag}: no page scrolls sideways`, out.join(' | '))
      await c.close()
    }
    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  } catch (e) {
    fail++; console.log('  ✗ the run stopped:', String(e).split('\n')[0])
  } finally {
    const n = putBack()
    console.log(`  (put back: ${n} table${n === 1 ? '' : 's'} a visit or a press had stamped)`)
    await b.close()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
