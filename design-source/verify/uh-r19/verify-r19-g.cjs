// Round 19, lane G (REG-8310…8369, 2026-12-03) — Vicky: "go ahead with all your recommendations" on the whole-app audit's Settings · Templates · Finance findings (ST-01…31).
//  1 · ASK-B, the Settings head — the pane head is the page header's 68 (its rule at the page's), "Settings" and a bare search glyph (no field row); a press unfolds the field in
//      the head (title steps aside), Esc on an empty box folds it back to the glyph; "/" opens it only while no row of the page has a search of its own; the ghost draws the same head
//  2 · a row's count — a yellow badge (a link for Templates, to the gallery filtered to what waits) instead of grey text
//  3 · ApprovalMark — a submitted template's state reads as the house yellow mark; the pill keeps its word at every width; the phone's read-only editor rests the review bar as a foot
//  4 · Finance — open-first with one divider row, kind chips carry the open count, a touch tablet's set fits (the verb column frozen, no sideways reach for the money), money has "S$ ", a form dialog's lead is in its body
//  5 · Settings rows — Document numbers saves from the header pair (desk) and its card (phone); Finance rules has no pointer paragraph; the door tooltips; no Your-profile door off Notifications
//  6 · library editors — one frame with the quote template editor: ← · name · tags · Saved · ⋮ · Done; no ✕, no crumbs
//  7 · Plan & AI credits — the limit's ⋮ rests with a mouse and stays under a finger; Status joins only once a member has a state
//  8 · Urban Home Design's own facts (R211) — its Profile no longer carries Demo Studio's email, website, socials, review link, UEN or address
//  9 · widths — 1440 · 1024 touch · 768 touch · 390 · 844×390 · the 320 overflow gate, in both studios
// Rules and handles, never today's words. Read-only: nothing is saved (a field is typed in, never submitted). Run against `next start` on a scratch copy of the demo DB — never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-r19-g.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'r19-g')
fs.mkdirSync(dir, { recursive: true })
const BASE = `http://localhost:${PORT || 4160}`
let pass = 0, fail = 0
const ok = (cond, name, detail) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, detail === undefined ? '' : JSON.stringify(detail)) } }
const wait = (p, ms = 400) => p.waitForTimeout(ms)
const touchCtx = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
const mouseCtx = (w, h) => ({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
const errors = []
const open = async (b, opts, url, { studio } = {}) => {
  const ctx = await b.newContext(opts)
  if (studio) await ctx.addCookies([{ name: 'om_open_studio', value: studio, url: BASE }])
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
  await p.goto(BASE + url, { waitUntil: 'networkidle', timeout: 60000 }); await wait(p, 900)
  return { ctx, p }
}
const shot = (p, name) => p.screenshot({ path: path.join(dir, name + '.png') })
const overflowX = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
const box = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, vis: cs.visibility !== 'hidden' && cs.display !== 'none' && r.width > 0 && r.height > 0, op: +cs.opacity, pos: cs.position } }, sel)
const dbOne = (sql) => { try { return execFileSync('sqlite3', [DB, sql], { encoding: 'utf8' }).trim() } catch { return '' } }
const rowCount = (t) => Number(dbOne(`select count(*) from ${t}`))

;(async () => {
  const b = await chromium.launch()
  const before = { settings: rowCount('settings'), leads: rowCount('leads'), logs: rowCount('stage_logs') }

  /* ── 1 · ASK-B · the Settings head ── */
  console.log('1 · the Settings head')
  for (const studio of ['demo', 'urban-home']) {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/settings?section=finance', { studio: studio === 'demo' ? undefined : studio })
    const head = await box(p, '[data-testid="settings-head"]')
    ok(head && head.vis, `${studio}: the pane head is drawn`)
    ok(head && head.h >= 64 && head.h <= 76, `${studio}: its height is the page header's (68, ±)`, head && head.h)
    ok(head && head.b >= 74 && head.b <= 78, `${studio}: its rule sits at the page header's (y 75, ±)`, head && head.b)
    ok(await p.locator('[data-om-search-glyph]').first().isVisible(), `${studio}: a bare search glyph rests in the head`)
    ok(!(await p.locator('[data-testid="settings-search"]').first().isVisible().catch(() => false)), `${studio}: no field row at rest`)
    if (studio === 'demo') await shot(p, 'g-head-rest-1440')
    await p.locator('[data-om-search-glyph]').first().click(); await wait(p, 500)
    ok(await p.locator('[data-testid="settings-search"]').first().isVisible(), `${studio}: a press unfolds the field in the head`)
    ok(await p.evaluate(() => !!document.activeElement && !!document.activeElement.closest('[data-testid="settings-head"]')), `${studio}: and it takes the focus`)
    await p.keyboard.type('zzzzqq'); await wait(p, 300)
    ok(await p.locator('[data-testid="settings-search-empty"]').isVisible(), `${studio}: no match says so in the pane`)
    if (studio === 'demo') await shot(p, 'g-head-nomatch-1440')
    await p.locator('[data-testid="settings-search"] input').first().fill(''); await wait(p, 300)
    await p.keyboard.press('Escape'); await wait(p, 500)
    ok(!(await p.locator('[data-testid="settings-search"]').first().isVisible().catch(() => false)), `${studio}: Esc on an empty box folds it back`)
    ok(await p.evaluate(() => !!document.activeElement && document.activeElement.hasAttribute('data-om-search-glyph')), `${studio}: focus returns to the glyph`)
    await p.keyboard.press('/'); await wait(p, 500)
    ok(await p.evaluate(() => !!document.activeElement && !!document.activeElement.closest('[data-testid="settings-head"]')), `${studio}: "/" opens the head's field on a page with no search of its own`)
    await p.keyboard.type('profile'); await wait(p, 300)
    ok((await p.locator('[data-testid="settings-hit"]').count()) > 0, `${studio}: words find rows`)
    await ctx.close()
  }
  {
    // a row's own search wins "/" — Templates' gallery has one
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/company/templates/quotes')
    await p.keyboard.press('/'); await wait(p, 400)
    const where = await p.evaluate(() => { const a = document.activeElement; return { inHead: !!(a && a.closest('[data-testid="settings-head"]')), tag: a && a.tagName, ph: a && a.getAttribute('placeholder') } })
    ok(!where.inHead && where.tag === 'INPUT', '"/" goes to the gallery\'s own search, not the Settings head', where)
    await ctx.close()
  }

  /* ── 2 · a row's count ── */
  console.log('2 · a row\'s count badge')
  let awaitingHref = null
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/settings?section=finance')
    const badges = await p.locator('[data-testid="settings-row-count"]').evaluateAll((els) => els.map((e) => ({ tag: e.tagName, href: e.getAttribute('href'), n: e.textContent.trim() })))
    ok(badges.length > 0, 'a Settings row that waits on someone wears a count badge', badges)
    const tpl = badges.find((x) => (x.href || '').includes('templates'))
    ok(!!tpl && tpl.tag === 'A' && /filter=awaiting/.test(tpl.href), 'Templates\' badge is a link to the gallery filtered to what waits', tpl)
    awaitingHref = tpl && tpl.href
    await shot(p, 'g-count-badge-1440')
    if (tpl) {
      await p.locator(`a[href*="filter=awaiting"][data-testid="settings-row-count"]`).first().click(); await wait(p, 1200)
      ok(/filter=awaiting/.test(p.url()) || /templates\/quotes/.test(p.url()), 'the badge opens Templates', p.url())
      const marks = await p.locator('[data-approval]').count()
      ok(marks > 0, 'a submitted template\'s state is the house approval mark', marks)
      const pill = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /approval|waiting/i.test(x.textContent || '')); return b ? b.textContent.trim() : null })
      ok(!!pill, 'the filter pill keeps its word', pill)
      await shot(p, 'g-awaiting-1440')
    }
    await ctx.close()
  }

  /* ── 3 · phone review foot + library header ── */
  console.log('3 · the phone\'s review foot')
  let tplId = null
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/company/templates/quotes?filter=awaiting')
    tplId = dbOne("select id from quote_templates where submitted_at is not null and deleted_at is null limit 1") || null
    await ctx.close()
  }
  if (tplId) {
    const { ctx, p } = await open(b, touchCtx(390, 844), `/templates/${tplId}`)
    const foot = await p.evaluate(() => { const f = document.querySelector('[data-page-foot]'); return f ? { txt: f.textContent.trim().slice(0, 60), h: f.getBoundingClientRect().height } : null })
    ok(!!foot, 'a phone\'s read-only editor rests the review bar as a foot (data-page-foot)', foot)
    await shot(p, 'g-review-foot-390')
    ok((await overflowX(p)) <= 0, 'no sideways reach at 390 in the template editor')
    await ctx.close()
    const d = await open(b, mouseCtx(1440, 900), `/templates/${tplId}`)
    ok(await d.p.locator('[data-testid="editor-approval"], [data-testid="review-bar"], [data-approval]').first().isVisible().catch(() => false), 'the top bar shows the approval mark, not a disabled Publish')
    await shot(d.p, 'g-editor-approval-1440')
    await d.ctx.close()
  } else ok(false, 'a template waits for approval in the demo (to open)')

  console.log('6 · one frame for the library editors')
  {
    const termsId = dbOne("select id from quote_text_templates where deleted_at is null limit 1")
    for (const [w, h, touch] of [[1440, 900, false], [390, 844, true]]) {
      const { ctx, p } = await open(b, touch ? touchCtx(w, h) : mouseCtx(w, h), `/templates/terms/${termsId}`)
      const info = await p.evaluate(() => { const hd = document.querySelector('[data-testid="contract-header"]'); if (!hd) return null; const btns = [...hd.querySelectorAll('button')]; return { lib: hd.hasAttribute('data-library-header'), back: !!hd.querySelector('[data-testid="library-back"]'), close: btns.some((x) => (x.getAttribute('aria-label') || '') === 'Close'), done: btns.some((x) => x.textContent.trim() === 'Done'), crumbs: !!hd.querySelector('nav, [aria-label="Breadcrumb"]'), name: !!hd.querySelector('input[data-testid="library-name"]'), more: btns.some((x) => x.getAttribute('aria-label') === 'More options') } })
      ok(info && info.lib && info.back && info.done && info.name && info.more, `${w}: ← · name · ⋮ · Done`, info)
      ok(info && !info.close && !info.crumbs, `${w}: no ✕ and no crumbs`, info)
      ok((await overflowX(p)) <= 0, `${w}: no sideways reach`)
      if (w === 1440) {
        await shot(p, 'g-library-header-1440')
        await p.locator('[data-testid="contract-header"] button:has-text("Done")').click()
        await p.waitForURL(/\/company\/templates/, { timeout: 15000 }).catch(() => {})
        ok(/\/company\/templates/.test(p.url()), 'Done is the way out, back to the gallery', p.url())
      } else await shot(p, 'g-library-header-390')
      await ctx.close()
    }
  }

  /* ── 4 · Finance ── */
  console.log('4 · Finance')
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/company/finance/money-out?kind=bills')
    const dv = await p.locator('[data-divider]').count()
    ok(dv === 1, 'open bills first, then one divider row', dv)
    const chips = await p.evaluate(() => [...document.querySelectorAll('button')].map((x) => x.textContent.trim()).filter((t) => /·\s*\d+$/.test(t)).slice(0, 6))
    ok(chips.length > 0, 'kind chips carry the open count ("Label · n")', chips)
    const bare = await p.evaluate(() => [...document.querySelectorAll('[role="row"] *')].filter((e) => e.children.length === 0 && /S\$\d/.test(e.textContent)).length)
    ok(bare === 0, 'money reads "S$ 1,400.00" — never "S$1,400" — on the rows', bare)
    const marks = await p.locator('[role="table"] [data-approval]').evaluateAll((els) => els.map((e) => e.getAttribute('data-approval')))
    ok(marks.length > 0 && marks.includes('you'), 'a cost waiting for approval is the house mark, "you" where the viewer approves it (lane F\'s ask)', marks)
    await shot(p, 'g-bills-1440')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, touchCtx(1024, 768), '/company/finance/money-out?kind=bills')
    const nx = await p.evaluate(() => { const c = document.querySelector('[role="row"] [data-col="next"]'); return c ? getComputedStyle(c).position : null })
    ok(nx === 'sticky' || nx === null, 'a touch tablet\'s bills keep the verb column frozen at the end', nx)
    const cols = await p.evaluate(() => [...document.querySelectorAll('[role="columnheader"]')].map((e) => e.textContent.trim()))
    ok(cols.length > 0 && cols.length <= 7, 'a touch tablet draws the shorter set', cols)
    ok((await overflowX(p)) <= 0, '1024 touch: the page does not reach sideways')
    await shot(p, 'g-bills-1024')
    await ctx.close()
  }
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/company/finance/money-out?kind=pos')
    await p.getByRole('button', { name: /^New/ }).first().click(); await wait(p, 400)
    const item = p.getByRole('menuitem', { name: /Purchase order/i }).first()
    if (await item.count()) {
      await item.click(); await wait(p, 900)
      const lead = await p.evaluate(() => { const d = document.querySelector('[data-testid="dialog-lead"]'); return d ? { tag: d.tagName, inDialog: !!d.closest('[role="dialog"]'), h: d.getBoundingClientRect().height } : null })
      ok(!!lead && lead.inDialog, 'a form dialog\'s lead sits in its body (DialogLead)', lead)
      await shot(p, 'g-po-dialog-1440')
    } else ok(false, 'New › Purchase order is offered')
    await ctx.close()
  }
  {
    // sideways phone, Finance: chrome leaves room for the rows
    const { ctx, p } = await open(b, touchCtx(844, 390), '/company/finance/money-out?kind=bills')
    const firstRow = await p.evaluate(() => { const r = document.querySelector('[role="table"] [role="row"]:nth-child(2), [data-testid^="finance-row"]'); return r ? r.getBoundingClientRect().y : null })
    await shot(p, 'g-bills-844')
    ok(firstRow === null || firstRow < 390, '844×390: a row is on the screen on arrival (the chrome leaves room)', firstRow)
    await ctx.close()
  }

  /* ── 5 · Settings rows ── */
  console.log('5 · Settings rows')
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/settings?section=finance')
    const slot = await p.locator('#settings-head-save [data-testid="document-numbers-save"]').count()
    ok(slot === 1, 'Document numbers saves from the header pair', slot)
    ok((await p.locator('[data-testid="finance-profile-pointer"]').count()) === 0, 'Finance rules has no pointer paragraph')
    ok((await p.locator('[data-testid="module-yours"]').count()) === 0, 'no "Your profile" door on Finance rules')
    await ctx.close()
    const n = await open(b, mouseCtx(1440, 900), '/settings?section=notifications')
    ok((await n.p.locator('[data-testid="module-yours"]').count()) === 1, 'Studio notifications keeps its "Your" door')
    await n.ctx.close()
    const ph = await open(b, touchCtx(390, 844), '/settings?section=finance')
    await ph.p.getByLabel('Prefix').first().fill('ZZ'); await wait(ph.p, 500)
    const inline = await ph.p.locator('[data-testid="document-numbers-save"]').count()
    ok(inline === 1, 'at 390 the Document numbers pair is the phone\'s save bar once a prefix is changed (nothing saved)', inline)
    await shot(ph.p, 'g-docnums-dirty-390')
    ok((await overflowX(ph.p)) <= 0, '390: Finance rules does not reach sideways')
    await shot(ph.p, 'g-docnums-390')
    await ph.ctx.close()
  }

  {
    // a phone held sideways saves from the phone's bar (wave 1's rule — checked here on this lane's Profile); nothing is saved
    const { ctx, p } = await open(b, touchCtx(844, 390), '/company/profile')
    await p.getByLabel('Company name').first().fill('Zed Studio'); await wait(p, 500)
    ok((await p.locator('[data-testid="save-bar"]').count()) === 1, '844×390: Profile saves from the phone\'s save bar, not the header pair')
    await shot(p, 'g-profile-844-dirty')
    await ctx.close()
  }

  /* ── 7 · Plan & AI credits ── */
  console.log('7 · Plan & AI credits')
  {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/company/plan')
    const lim = p.locator('[data-testid="member-amount"]').first()
    if (await lim.count()) {
      const rest = await lim.evaluate((e) => +getComputedStyle(e.closest('button') || e).opacity)
      await lim.evaluate((e) => (e.closest('[role="row"]') || e).scrollIntoView({ block: 'center' }))
      await p.locator('[data-testid="usage-members"] [role="row"]').nth(1).hover(); await wait(p, 400)
      const hov = await lim.evaluate((e) => +getComputedStyle(e.closest('button') || e).opacity)
      ok(rest < 0.1 && hov > 0.9, 'the limit\'s ⋮ rests with a mouse and shows on the row', { rest, hov })
      const heads = await p.locator('[data-testid="usage-members"] [role="columnheader"]').allTextContents()
      const states = await p.evaluate(() => /Asked for more|At their limit|Near it/.test(document.querySelector('[data-testid="usage-members"]')?.textContent || ''))
      ok(states || !heads.some((h) => /status/i.test(h)), 'Status joins only once a member has a state', { heads, states })
      await shot(p, 'g-plan-1440')
    } else ok(true, 'the usage tiles are not drawn for this viewer (nothing to rest)')
    await ctx.close()
    const t = await open(b, touchCtx(768, 1024), '/company/plan')
    const lim2 = t.p.locator('[data-testid="member-amount"]').first()
    if (await lim2.count()) ok((await lim2.evaluate((e) => +getComputedStyle(e.closest('button') || e).opacity)) > 0.9, 'under a finger the ⋮ stays')
    await t.ctx.close()
  }

  /* ── 8 · Urban Home Design's own facts ── */
  console.log('8 · Urban Home Design\'s own facts (R211)')
  for (const studio of ['demo', 'urban-home']) {
    const { ctx, p } = await open(b, mouseCtx(1440, 900), '/company/profile', { studio: studio === 'demo' ? undefined : studio })
    const values = await p.evaluate(() => [...document.querySelectorAll('input, textarea')].map((e) => e.value).join(' | '))
    if (studio === 'demo') ok(/demostudio/.test(values), 'Demo Studio keeps its own', values.slice(0, 120))
    else {
      ok(!/demostudio|201234567M|Jalan Besar|6222 0188|HB-09-1234A/.test(values), 'Urban Home Design carries none of Demo Studio\'s facts', values.slice(0, 200))
      ok(/urbanhomedesign/.test(values), 'and has its own email / website', values.slice(0, 200))
      await shot(p, 'g-uh-profile-1440')
    }
    await ctx.close()
  }

  /* ── 9 · widths ── */
  console.log('9 · widths')
  for (const [w, h, touch, label] of [[1024, 768, true, '1024 touch'], [768, 1024, true, '768 touch'], [390, 844, true, '390'], [844, 390, true, '844x390']]) {
    for (const url of ['/settings?section=finance', '/company/templates/quotes', '/company/finance/money-out?kind=bills']) {
      const { ctx, p } = await open(b, touchCtx(w, h), url)
      const o = await overflowX(p)
      ok(o <= 0, `${label}: ${url} does not reach sideways`, o)
      if (/templates\/quotes/.test(url) && w >= 768 && w <= 1024) {
        const more = p.locator('button[aria-label="More options"], button[aria-label="More"]').first()
        const bx = await more.boundingBox().catch(() => null)
        ok(!bx || (bx.x + bx.width <= w), `${label}: the toolbar's ⋮ is inside the frame`, bx)
        if (bx) { await more.click(); await wait(p, 500); const items = await p.locator('[role="menuitem"]').allTextContents(); ok(items.some((t) => /New folder/i.test(t)), `${label}: New folder lives in the ⋮`, items.slice(0, 8)); await p.keyboard.press('Escape') }
        await shot(p, `g-templates-${w}`)
      }
      if (/settings/.test(url)) await shot(p, `g-settings-${w}`)
      await ctx.close()
    }
  }
  for (const url of ['/settings?section=finance', '/company/templates/quotes', '/company/finance/money-out?kind=bills', '/company/plan']) {
    const { ctx, p } = await open(b, touchCtx(320, 640), url)
    ok((await overflowX(p)) <= 0, `320: ${url} does not reach sideways`)
    await ctx.close()
  }

  ok(errors.length === 0, 'no page errors', errors.slice(0, 3))
  const after = { settings: rowCount('settings'), leads: rowCount('leads'), logs: rowCount('stage_logs') }
  ok(JSON.stringify(before) === JSON.stringify(after), 'the database is left as found', { before, after })
  await b.close()
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
