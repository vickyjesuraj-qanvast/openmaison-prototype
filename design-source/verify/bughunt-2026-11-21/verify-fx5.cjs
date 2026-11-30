// The bug-hunt over 19–21 Nov's builds (2026-11-21 → 22), the last two leftovers FX4 named (its questions 1 · 2), asserted by real presses and
// the rendered words (each block fails on the base `7f899586` and passes after):
//  U1 · Kanban card     a To-dos Kanban card's ⋮ and its person-plus beside the faces rest once the pointer goes after a mouse press on them
//                       (the menu / Assign card closed back onto it) — a Tab still lights them; under a finger both rest shown (REG-5892)
//  U2 · usual mark      Choose a template: a row picked with the mouse no longer keeps its "Make it my usual" mark once the pointer goes — a
//                       Tab still shows it; under a finger it rests shown (REG-5892)
//  U3 · Hangout words   the Meetings view's empty help, Add a walk-in's subtitle and the bell rule's help say "…arrives as a lead" with no
//                       "source Hangout" (REG-5893)
// Run against `next start` on a scratch copy of the demo DB — never local.db. It writes who "you" are and sets today's Hangout's chats aside for
// one read (U3); both are put back.
// Usage: NODE_PATH=<repo>/node_modules node verify-fx5.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-fx5.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`).toString().trim()
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (p, ms = 600) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
const go = async (p, url, ms = 1200) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, ms) }
const shot = (p, name) => p.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const youAre = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end`)

/** the computed opacity of the nearest element at or above `loc` whose CSS-module class ends with `__<suffix>` */
const fadeOf = (loc, suffix) => loc.evaluate((el, s) => {
  let n = el
  while (n && !(n.classList && [...n.classList].some((c) => c.endsWith(`__${s}`)))) n = n.parentElement
  return n ? Number(getComputedStyle(n).opacity) : -1
}, suffix)

;(async () => {
  const you0 = sql(`select id from members where is_you = 1`).split('\n')[0] || 'dane'
  const MARINA = 'hge-qh-2026-marina'   // today's Hangout in the demo (the studio's place taken)
  const MEETINGS0 = sql(`select count(*) from hangout_meetings where event_id = '${MARINA}'`)
  const b = await chromium.launch()
  const errors = []
  const page = async (ctx) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); return p }
  try {
    youAre('dane')

    await step('U1 · a Kanban card’s ⋮ and person-plus rest after a mouse press; the keyboard still lights them', async () => {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await page(ctx)
      await go(p, '/tasks?view=kanban&scope=all', 2000)
      /* a card with members on it (its person-plus waits beside the faces — a card nobody owns keeps it as its state) */
      const card = p.locator('[data-testid="task-board-card"]').filter({ has: p.locator('[data-testid="task-board-faces"]') }).first()
      ok(await card.count(), 'the board holds a card with members on it')
      const faces = card.getByTestId('task-board-faces')
      const menuBtn = card.getByTestId('task-board-menu')
      const assignBtn = card.getByTestId('task-board-assign')
      await card.scrollIntoViewIfNeeded().catch(() => {})

      /* the ⋮: open its menu with the mouse, close it with a press on the page's empty top, the focus handed back to it (no keyboard) */
      await card.hover(); await menuBtn.click(); await p.waitForTimeout(450)
      if (await p.locator('[role="menu"]').count()) { await p.mouse.click(720, 2); await p.waitForTimeout(350) }
      if (!(await menuBtn.evaluate((el) => el === document.activeElement))) await menuBtn.evaluate((el) => el.focus({ preventScroll: true }))
      await p.mouse.move(720, 2); await p.waitForTimeout(550)
      const mAway = await fadeOf(menuBtn, 'menu'); const pAway = await fadeOf(assignBtn, 'assign')
      ok(mAway <= 0.01 && pAway <= 0.01, `after a mouse press on the ⋮ both rest once the pointer goes (⋮ ${mAway}, person-plus ${pAway})`)
      await shot(p, 'fx5-u1-after-menu-press')

      /* the faces: open the Assign card with the mouse, close it with a press outside, the focus handed back to the faces */
      await card.hover(); await faces.click(); await p.waitForTimeout(500)
      await p.mouse.click(720, 2); await p.waitForTimeout(400)
      if (!(await faces.evaluate((el) => el === document.activeElement))) await faces.evaluate((el) => el.focus({ preventScroll: true }))
      await p.mouse.move(720, 2); await p.waitForTimeout(550)
      const mAway2 = await fadeOf(menuBtn, 'menu'); const pAway2 = await fadeOf(assignBtn, 'assign')
      ok(mAway2 <= 0.01 && pAway2 <= 0.01, `after a mouse press on the faces both rest once the pointer goes (⋮ ${mAway2}, person-plus ${pAway2})`)

      /* the keyboard: Tab off and Shift+Tab back onto the faces lights both */
      await p.keyboard.press('Tab'); await p.waitForTimeout(120); await p.keyboard.press('Shift+Tab'); await p.waitForTimeout(450)
      const onFaces = await faces.evaluate((el) => el === document.activeElement)
      const mLit = await fadeOf(menuBtn, 'menu'); const pLit = await fadeOf(assignBtn, 'assign')
      ok(onFaces && mLit > 0.99 && pLit > 0.99, `the keyboard's focus in the card lights both (⋮ ${mLit}, person-plus ${pLit})`, { onFaces })
      await ctx.close()

      const t = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }); const q = await page(t)
      await go(q, '/tasks?view=kanban&scope=all', 2000)
      const tc = q.locator('[data-testid="task-board-card"]').filter({ has: q.locator('[data-testid="task-board-faces"]') }).first()
      ok((await fadeOf(tc.getByTestId('task-board-menu'), 'menu')) > 0.99 && (await fadeOf(tc.getByTestId('task-board-assign'), 'assign')) > 0.99,
        'a touch tablet: a card’s ⋮ and person-plus rest shown')
      await t.close()
    })

    await step('U2 · Choose a template: a row picked with the mouse lets its "Make it my usual" rest; the keyboard still shows it', async () => {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await page(ctx)
      await go(p, '/tasks', 2000)
      await p.locator('[data-kb="create"]').first().click(); await p.waitForTimeout(400)
      await p.getByRole('menuitem', { name: 'From a template' }).click(); await p.waitForTimeout(800)
      const dlg = p.getByRole('dialog', { name: 'Choose a template' })
      ok(await dlg.isVisible(), 'Choose a template opens')
      await dlg.getByText('Lead follow-up', { exact: true }).click(); await p.waitForTimeout(500)   // the demo's templates sit in folders
      const mark = dlg.getByTestId('tpl-make-usual').first()
      ok(await mark.count(), 'a row offers "Make it my usual"')
      const row = mark.locator('xpath=ancestor::*[contains(@class,"__tplItem")][1]').locator('[role="radio"]')
      await row.hover(); await row.click(); await p.waitForTimeout(300)
      const picked = await row.evaluate((el) => el === document.activeElement && el.getAttribute('aria-checked') === 'true')
      const head = dlg.locator('h2, [class*="__title"]').first()
      const hb = await head.boundingBox(); await p.mouse.move(hb.x + 4, hb.y + 4); await p.waitForTimeout(550)
      const away = await fadeOf(mark, 'tplUsual')
      ok(picked && away <= 0.01, `the picked row keeps the focus and its mark rests once the pointer goes (opacity ${away})`, { picked })
      await shot(p, 'fx5-u2-after-row-press')
      await p.keyboard.press('Tab'); await p.waitForTimeout(120); await p.keyboard.press('Shift+Tab'); await p.waitForTimeout(450)
      const back = await row.evaluate((el) => el === document.activeElement)
      const lit = await fadeOf(mark, 'tplUsual')
      ok(back && lit > 0.99, `the keyboard's focus on the row shows its mark (opacity ${lit})`, { back })
      await p.keyboard.press('Escape'); await ctx.close()
    })

    await step('U3 · every Hangout sentence says "…arrives as a lead" — never "source Hangout"', async () => {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } }); const p = await page(ctx)
      /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change — REG-7443 · 7446 · 7455) the single-event rows and their help left
         Settings › Notifications: the rule is a line of the Leads row's Edit wording drawer (its name and Who), and its help is printed where a
         member mutes it, Your profile › Your notifications › Choose — the same EVENTS help */
      await go(p, '/settings?section=notifications', 1800)
      await p.getByTestId('wording-leads').click(); await p.getByTestId('notification-wording').waitFor().catch(() => {}); await p.waitForTimeout(500)
      const listed = await p.getByTestId('wording-event-hangout_registered').innerText().catch(() => '')
      const body = await p.locator('body').innerText()
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      await go(p, '/profile#notifications', 1500)
      await p.getByTestId('notices-choose').click(); await p.getByTestId('notices-list').waitFor().catch(() => {}); await p.waitForTimeout(400)
      const ruleHelp = await p.getByTestId('notice-hangout_registered').innerText().catch(() => '')
      await p.getByTestId('notices-done').click().catch(() => {}); await p.waitForTimeout(300)
      ok(/Someone books a chat at a Hangout/.test(listed) && !/source Hangout/.test(body) && ruleHelp.includes('On your Hangout page or at your table — they arrive as a lead.') && !/source Hangout/.test(ruleHelp),
        'Settings › Notifications: the Hangout bell rule’s help (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)', { listed: !!listed, has: /they arrive as a lead/.test(ruleHelp), stale: /source Hangout/.test(body + ruleHelp) })
      youAre('germaine')
      await go(p, '/qanvast-ops/hangouts/hge-qh-2026-marina?view=meetings', 1800)
      await p.locator('body').click({ position: { x: 5, y: 600 } }).catch(() => {}); await p.keyboard.press('c'); await settle(p, 600)
      const wd = p.getByRole('dialog', { name: 'Add a walk-in' })
      const wt = (await wd.count()) ? await wd.innerText() : ''
      ok(wt.includes('They arrive as a lead — their own link goes to them.') && !/source Hangout/.test(wt), 'Add a walk-in’s subtitle', { open: !!wt })
      await shot(p, 'fx5-u3-walk-in')
      await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      /* the empty help: today's Hangout (the studio's place taken, not ended) with its chats set aside for the read — put back at once */
      sql(`drop table if exists fx5_bk; create table fx5_bk as select * from hangout_meetings where event_id = '${MARINA}'; delete from hangout_meetings where event_id = '${MARINA}'`)
      let help = ''
      try {
        await go(p, `/qanvast-ops/hangouts/${MARINA}?view=meetings`, 1800)
        const empty = p.getByTestId('hangout-chats-empty')
        help = (await empty.count()) ? await empty.innerText() : ''
      } finally { sql(`insert into hangout_meetings select * from fx5_bk; drop table fx5_bk`) }
      ok(/everyone who books a chat arrives as a lead\. On the day, add walk-ins here\./.test(help) && !/source Hangout/.test(help),
        'a Hangout with no chats yet: the Meetings view’s empty help', { help })
      ok(sql(`select count(*) from hangout_meetings where event_id = '${MARINA}'`) === MEETINGS0, '…its chats put back')
      await ctx.close()
    })

    console.log('— nothing broke')
    ok(errors.length === 0, 'no page errors', errors.slice(0, 3))
  } finally {
    youAre(you0)
    await b.close()
    console.log(`\n${pass} ok · ${fail} fail`)
    process.exit(fail ? 1 : 0)
  }
})()
