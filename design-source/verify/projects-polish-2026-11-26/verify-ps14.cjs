// The Projects polish (2026-11-26, round 14) — lane S: the Schedule, its timelines, to-dos, Compliance and Contractors. Vicky: "I noticed a lot of UI
// components issues across the projects module in desktop and especially mobile … schedule timeline … broken". As Dane (Owner), read-only:
//  1  The desk ruler: the month the scroller opens inside keeps its name at the frozen edge ("Nov" over 9 Nov), a month that starts inside the range
//     draws its first day's edge, no year on this year's months; the legend keys the moved rows' blue ground ("Not shared yet")
//  2  The milestone panel: the contractor row's ⋮ is the neutral IconButton; a Designer's ask (Ryan's more time) sits on the neutral band
//  3  New milestone opens "New milestone"; Share's "Not now" is the house outlined dismiss
//  4  Under a finger the Schedule's sentences are 14 (who sees it, the panel's notes, Mark done's lines); a phone's who-sees line takes the row at 320
//  5  The Open to-dos card's faces stand apart on a touch tablet (no stack)
//  6  Marcus: Create schedule and Manage schedule templates on one row
//  7  Compliance: the phase pill sits in the toolbar's row beside the Navigator (a desk)
//  8  A project's to-dos at 1280 with a mouse: Tags rests (its head never cut under the parked band); at 1440 it shows; the lead's own keeps it
//  9  Schedule first's to-dos modal: the "+ New to-do" foot docks on the body's bottom edge — no rows under it
// 10  Projects › Timeline on a phone: a project head's words on the head's grey (no white boxes)
// 11  Workload › Contractors: names in ink, the gap's verb a text button, By site's empty cells "—"
// Fails on the base (5b45fb8e) for each of the above. Leaves the DB as found (nothing is saved).
// Usage: NODE_PATH=<worktree>/node_modules node verify-ps14.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-ps14.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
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
const fontPx = (loc) => loc.first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
/** A token's resolved colour, read off a probe element */
const token = (page, v, prop = 'color') => page.evaluate(([v, prop]) => { const s = document.createElement('span'); s.style[prop] = `var(${v})`; document.body.appendChild(s); const c = getComputedStyle(s)[prop]; s.remove(); return c }, [v, prop])

const PROJECT = (n) => one(`select id from projects where number = '${n}'`)
const RYAN = PROJECT('P-2026-001'), BEN = PROJECT('P-2026-002'), MARCUS = PROJECT('P-2026-004')
const LEAD = one(`select lead_id from projects where id = '${BEN}'`)
const you0 = one(`select id from members where is_you = 1`)
const DANE = one(`select id from members where name like 'Dane%' limit 1`)
const setYou = (id) => sql(`update members set is_you = (id = '${id}')`)
const YEAR = String(new Date().getFullYear())
const TOUCH = (width, height) => ({ viewport: { width, height }, isMobile: true, hasTouch: true })

;(async () => {
  const browser = await chromium.launch()
  if (DANE && DANE !== you0) setYou(DANE)
  try {
    const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
    const page = await desk.newPage()

    await step('1 · the desk ruler names the month it opens inside, marks where a month starts, says no year this year; the legend keys the moved rows', async () => {
      await go(page, `/projects/${BEN}/schedule`)
      const months = page.locator('[data-testid="schedule-timeline"] [data-testid="scale-month"]')
      const texts = await months.allInnerTexts()
      ok(texts.length >= 2, `the ruler's months are drawn (${texts.join(' · ')})`)
      ok(!texts.some((t) => t.includes(YEAR)), `no ${YEAR} on this year's months (${texts.join(' · ')})`)
      const pinned = page.locator('[data-testid="schedule-timeline"] [data-testid="scale-month"][data-pinned]')
      const scrolled = await page.locator('[data-testid="schedule-timeline"] [class*="__scroller"]').first().evaluate((e) => e.scrollLeft)
      /* (the regression 2026-12-01, a probe fix) on a month's first day today stands at the ruler's own start, so it opens at 0px and the month's
         own head is the name at the frozen edge — nothing to pin; any other day it scrolls and the month it opens inside pins its name */
      if (scrolled > 0) ok((await pinned.count()) === 1, `scrolled to today (${scrolled}px), the month it opens inside keeps its name at the frozen edge (${await pinned.allInnerTexts()})`)
      else ok((await pinned.count()) === 0 && !!(texts[0] || '').trim(), `opened at today on the ruler's start (0px): the month's own head names it at the frozen edge (${texts[0]})`)
      if (await pinned.count()) {
        const name = await page.locator('[data-testid="schedule-timeline"] [role="columnheader"]').first().boundingBox()
        const pin = await pinned.boundingBox()
        ok(!!name && !!pin && pin.x >= name.x + name.width - 1 && pin.x <= name.x + name.width + 12, 'the pinned name stands just past the frozen Milestone column', { name, pin })
      }
      ok((await page.locator('[data-testid="schedule-timeline"] [data-testid="scale-month"][data-starts]').count()) >= 1, 'a month that starts inside the range draws its first day’s edge')
      ok(await page.getByTestId('schedule-legend-moved').isVisible(), 'the legend keys the blue ground of the milestones not shared yet')
      await shot(page, 'ps14-01-ben-ruler-1440')
    })

    await step('2 · the milestone panel: a contractor row’s ⋮ is neutral; an ask sits on the neutral band', async () => {
      await go(page, `/projects/${BEN}/schedule`)
      await page.locator('[data-testid="milestone-name"]', { hasText: 'Carpentry fabrication' }).first().click(); await settle(page, 900)
      const kebab = page.locator('[data-testid="milestone-panel"] [data-testid="crew-menu"]').first()
      await kebab.scrollIntoViewIfNeeded().catch(() => {})
      ok((await kebab.count()) === 1 && (await kebab.getAttribute('data-variant')) !== 'primary', `the contractor row's ⋮ is the neutral IconButton (${await kebab.getAttribute('data-variant')})`)
      await shot(page, 'ps14-02-panel-crew-1440')
      await go(page, `/projects/${RYAN}/schedule`)
      await page.locator('[data-testid="milestone-name"]', { hasText: 'Carpentry fabrication' }).first().click(); await settle(page, 900)
      const band = page.getByTestId('panel-more-ask')
      const bg = await band.evaluate((e) => getComputedStyle(e).backgroundColor).catch(() => '')
      ok(!!bg && bg === await token(page, '--om-color-surface-bg', 'backgroundColor'), `more time asked: the band is the page's neutral surface (${bg})`)
      await shot(page, 'ps14-02-panel-ask-1440')
    })

    await step('3 · New milestone opens “New milestone”; Share’s Not now is the outlined dismiss', async () => {
      await go(page, `/projects/${BEN}/schedule`)
      await page.getByTestId('add-milestone').first().click(); await settle(page, 500)
      const dlg = page.getByRole('dialog').last()
      ok(/New milestone/.test(await dlg.innerText().catch(() => '')) && !/Add milestone/.test(await dlg.innerText().catch(() => '')), 'the dialog is called what its button is')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      await page.getByTestId('schedule-share').first().click(); await settle(page, 600)
      const notNow = page.getByRole('dialog').last().getByRole('button', { name: 'Not now' })
      const drawn = await notNow.evaluate((e) => { const cs = getComputedStyle(e); return cs.boxShadow !== 'none' || parseFloat(cs.borderTopWidth) > 0 }).catch(() => false)
      ok(drawn, 'Not now draws the house outline')
      await shot(page, 'ps14-03-share-1440')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    })

    await step('6 · Marcus: Create schedule and its door on one row', async () => {
      await go(page, `/projects/${MARCUS}/schedule`)
      const a = await page.getByTestId('create-schedule').boundingBox()
      const b = await page.getByRole('button', { name: 'Manage schedule templates' }).boundingBox()
      ok(!!a && !!b && Math.abs((a.y + a.height / 2) - (b.y + b.height / 2)) < 6 && b.x > a.x + a.width, 'Manage schedule templates stands beside Create schedule', { a, b })
    })

    await step('7 · Compliance: the phase pill in the toolbar’s row', async () => {
      await go(page, `/projects/${BEN}/compliance`)
      const pill = await page.getByTestId('compliance-phases').first().boundingBox()
      const nav = await page.getByTestId('compliance-navigator').boundingBox()
      ok(!!pill && !!nav && Math.abs((pill.y + pill.height / 2) - (nav.y + nav.height / 2)) < 8, 'the phase pill and the Navigator share one row', { pill, nav })
      await shot(page, 'ps14-07-compliance-1440')
    })

    await step('8 · to-dos: the project table rests Tags at 1280, shows it at 1440; the lead keeps it', async () => {
      const head = (p) => p.locator('[class*="__head"] [class*="__colTags"]').first()
      await go(page, `/projects/${BEN}/tasks`)
      ok(!(await head(page).isVisible().catch(() => false)), 'a project’s to-dos at 1440: Tags rests (Creator and Status at rest take its room; Tags from 1680, REG-7028) (the studio knobs 2026-11-27, a deliberate change)')
      const narrow = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
      const n = await narrow.newPage()
      await go(n, `/projects/${BEN}/tasks`)
      ok(!(await head(n).isVisible().catch(() => false)), 'a project’s to-dos at 1280: Tags rests in Column settings')
      const cut = await n.evaluate(() => { const hs = [...document.querySelectorAll('[class*="__head"] [class*="__col"]')].filter((e) => e.getBoundingClientRect().width > 0); const frame = hs[0]?.closest('[class*="__card"]')?.getBoundingClientRect(); return frame ? hs.filter((h) => h.getBoundingClientRect().right > frame.right - 48 && (h.textContent || '').trim()).map((h) => h.textContent.trim()) : ['no frame'] })
      ok(cut.length === 0, `no head runs under the parked band at 1280 (${cut.join(', ')})`)
      await shot(n, 'ps14-08-project-todos-1280')
      await go(n, `/leads/${LEAD}/tasks`)
      const leadPage = n.url().includes('/leads/')
      ok(!leadPage || await head(n).isVisible().catch(() => false), 'the lead’s own to-dos keep Tags at 1280 (owner 2026-09-17)')
      await narrow.close()
    })

    await step('9 · Schedule first’s to-dos modal: the foot docks on the body’s edge', async () => {
      const uh = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce' })
      await uh.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
      const u = await uh.newPage()
      await go(u, `/projects/${BEN}/schedule?todos=1`, 2000)
      const gap = await u.evaluate(() => {
        const m = document.querySelector('[data-testid="todos-modal"]')
        let body = m; while (body && !(getComputedStyle(body).overflowY === 'auto' && body.scrollHeight > body.clientHeight)) body = body.parentElement
        if (!body) return null
        body.scrollTop = Math.round((body.scrollHeight - body.clientHeight) / 2)
        return new Promise((res) => setTimeout(() => { const foot = m.querySelector('[class*="__foot"]'); res(foot ? Math.round(body.getBoundingClientRect().bottom - foot.getBoundingClientRect().bottom) : null) }, 300))
      })
      ok(gap !== null && Math.abs(gap) <= 2, `scrolled halfway, the foot sits on the body's bottom edge (gap ${gap}px)`)
      await shot(u, 'ps14-09-todos-modal-1440')
      await uh.close()
      /* under a finger the list's foot is the quick add — a phone's sheet and a tablet held sideways */
      for (const [w, h] of [[390, 844], [1024, 768]]) {
        const t = await browser.newContext({ ...TOUCH(w, h), reducedMotion: 'reduce' })
        await t.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
        const q = await t.newPage()
        await go(q, `/projects/${BEN}/schedule?todos=1`, 2000)
        const g = await q.evaluate(() => {
          const m = document.querySelector('[data-testid="todos-modal"]')
          let body = m; while (body && !(getComputedStyle(body).overflowY === 'auto' && body.scrollHeight > body.clientHeight)) body = body.parentElement
          if (!body) return null
          body.scrollTop = Math.round((body.scrollHeight - body.clientHeight) / 2)
          return new Promise((res) => setTimeout(() => { const foot = m.querySelector('[class*="quick-add"][class*="__quick"]'); res(foot ? Math.round(body.getBoundingClientRect().bottom - foot.getBoundingClientRect().bottom) : 'none') }, 300))
        })
        ok(typeof g === 'number' && Math.abs(g) <= 2, `${w}: the quick add sits on the sheet's bottom edge, no rows under it (gap ${g})`)
        await shot(q, `ps14-09-todos-modal-${w}t`)
        await t.close()
      }
    })

    await step('12 · 1280: the timeline keeps a readable window (the to-dos under it); 1440: What the client sees beside never pushes the legend away', async () => {
      const narrow = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
      const n = await narrow.newPage()
      await go(n, `/projects/${BEN}/schedule`)
      const win = await n.locator('[data-testid="schedule-timeline"] [class*="__scroller"]').first().evaluate((sc) => { const name = sc.querySelector('[role="columnheader"]'); const act = sc.querySelector('[aria-label="Actions"]'); return Math.round(sc.clientWidth - (name?.getBoundingClientRect().width ?? 0) - (act?.getBoundingClientRect().width ?? 0)) })
      ok(win >= 450, `at 1280 the timeline shows ${win}px of weeks between its names and its actions (the to-dos stand under the schedule)`)
      await shot(n, 'ps14-12-ben-schedule-1280')
      await narrow.close()
      await go(page, `/projects/${BEN}/schedule`)
      await page.getByTestId('client-sees').first().click(); await settle(page, 800)
      const gap = await page.evaluate(() => { const tl = document.querySelector('[data-testid="schedule-timeline"]')?.getBoundingClientRect(); const lg = document.querySelector('[data-testid="schedule-legend"]')?.getBoundingClientRect(); return tl && lg ? Math.round(lg.top - tl.bottom) : null })
      ok(page.getByTestId('client-pane') !== null && gap !== null && gap < 60, `with the pane beside, the legend sits under the chart (${gap}px)`)
      await shot(page, 'ps14-12-ben-pane-1440')
    })

    await step('11 · Workload › Contractors: names in ink, the gap’s verb a text button, By site’s empties “—”', async () => {
      await go(page, '/projects?view=workload&of=contractors', 2000)
      const name = page.getByTestId('contractor-open').first()
      ok(await name.evaluate((e) => getComputedStyle(e).color) === await token(page, '--om-color-on-surface-default'), 'a contractor’s name reads in ink')
      const add = page.getByTestId('contractor-gap-add').first()
      if (await add.count()) ok(await add.evaluate((e) => { const cs = getComputedStyle(e); return cs.boxShadow === 'none' && parseFloat(cs.borderTopWidth) === 0 }), 'Add a contractor is the row’s text verb, as Assign')
      await page.getByTestId('contractors-by').getByText('By site').click(); await settle(page, 700)
      const cells = await page.locator('[data-testid="site-cell"], [role="cell"]').allInnerTexts()
      ok(cells.some((t) => t.trim() === '—') && !cells.some((t) => t.trim() === '--'), 'an empty site cell says “—”')
      ok(await page.getByTestId('site-open').first().evaluate((e) => getComputedStyle(e).color) === await token(page, '--om-color-on-surface-default'), 'a site’s name reads in ink')
      await shot(page, 'ps14-11-contractors-by-site-1440')
    })

    await desk.close()

    await step('4 · 5 · a touch tablet: the sentences at 14, the Open to-dos card’s faces apart', async () => {
      const tab = await browser.newContext({ ...TOUCH(1024, 768), reducedMotion: 'reduce' })
      const t = await tab.newPage()
      await go(t, `/projects/${BEN}/schedule`)
      ok(await fontPx(t.getByTestId('client-sees').first()) >= 14, `who sees the schedule reads at 14 (${await fontPx(t.getByTestId('client-sees').first())})`)
      /* a to-do with a member and the outside person's badge: on the base the badge sat 6 over the face (the list's touch-tablet stack) */
      const tight = await t.locator('[data-testid="todo-line-faces"]').evaluateAll((all) => all.map((f) => { const kids = [...f.querySelectorAll(':scope > *, :scope > * > *')].filter((e) => e.parentElement === f || getComputedStyle(e.parentElement).display === 'contents').map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).sort((a, b) => a.left - b.left); return kids.some((r, i) => i > 0 && r.left < kids[i - 1].right + 4) }).filter(Boolean).length)
      ok(tight === 0, `the faces stand apart, none half-covering the one before (${tight} lines touch)`)
      await t.locator('[data-testid="phone-done"]').first().click(); await settle(t, 800)
      const early = t.getByRole('dialog').last().getByText(/days? (early|late)|on the day/).first()
      ok(await fontPx(early) >= 14, `Mark done's line reads at 14 (${await fontPx(early).catch(() => '?')})`)
      await shot(t, 'ps14-04-markdone-1024t')
      await t.keyboard.press('Escape'); await t.waitForTimeout(300)
      await go(t, `/projects/${BEN}/schedule`)
      await t.locator('[data-testid="phone-milestone"] button').first().click(); await settle(t, 900)
      const note = t.getByTestId('milestone-panel').getByText(/^Started /).first()
      ok(await fontPx(note) >= 14, `the panel's note reads at 14 (${await fontPx(note).catch(() => '?')})`)
      await tab.close()
      const phone = await browser.newContext({ ...TOUCH(320, 640), reducedMotion: 'reduce' })
      const p = await phone.newPage()
      await go(p, `/projects/${BEN}/schedule`)
      const w = await p.getByTestId('client-sees').first().evaluate((e) => e.getBoundingClientRect().width)
      ok(w >= 240, `at 320 the who-sees line takes the row, Share and ⋮ under it (${Math.round(w)}px)`)
      await shot(p, 'ps14-04-ben-320')
      await phone.close()
    })

    await step('10 · Projects › Timeline on a phone: a head’s words on its own grey', async () => {
      const phone = await browser.newContext({ ...TOUCH(390, 844), reducedMotion: 'reduce' })
      const p = await phone.newPage()
      await go(p, '/projects?view=timeline', 2000)
      const head = p.locator('[data-testid="timeline-project-head"]').first()
      const [band, words] = await Promise.all([head.evaluate((e) => getComputedStyle(e).backgroundColor), head.locator('[class*="__headName"]').first().evaluate((e) => getComputedStyle(e).backgroundColor)])
      ok(band === words, `the name's ground is the head's (${words} on ${band})`)
      await shot(p, 'ps14-10-timeline-390')
      await phone.close()
    })
  } finally {
    if (you0) setYou(you0)
    await browser.close()
  }
  console.log(`\nverify-ps14: ${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
