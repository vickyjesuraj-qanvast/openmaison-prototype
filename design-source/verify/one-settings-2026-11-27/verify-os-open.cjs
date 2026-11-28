// (One Settings follow-ups 2026-11-28 — Vicky: "go ahead with the still open ones", relayed by the regression session) Two things REG-7182 left:
//  I · Members with a row's verb (an invitation's Send again, a deactivated member's Reactivate) widens the trail from the ⋮'s 48 to the pair's
//      128, and the six columns ran 80 past Settings' 1074 frame at 1440. While such a row shows, Projects rests below the window the six and
//      the pair need (memberColumnDefs `verbs`, REG-7186), frame-aware like REG-7182. Asserts, both studios, a scratch pending invitation:
//      A · the quiet list (no verb) keeps Projects at 1440 and fits — nothing changes without such a row
//      B · 1440 with a mouse: the invited row's Send again is on the row, Projects rests, the rest stay, the table fits, no band at rest
//      C · 1680: Projects is back and the table fits · 1280 and 1025: Projects rests, no band at rest
//      D · a touch tablet's set is untouched (1024 × 768 touch: the same head as the quiet list's) · 390: no page runs sideways
//      E · nothing lost: Projects waits unticked in Column settings; ticked, it shows and stays after a reload (a saved set wins)
//  II · "Settings › Quote rules" in every help line, refusal and pointer is the row's own name in the studio's word (REG-7187): with Urban
//      Home on "Quotations" the header, the list, Roles & access' "Set under …" links, Property types' help and Your profile's countersign
//      notice say "Quotation rules"; the demo (OpenMaison's words) still says "Quote rules"
// Writes: one `studio_invitations` row per studio (deleted after) and Urban Home's `menu` row (put back byte for byte). Never local.db.
// Usage: NODE_PATH=<repo>/node_modules node verify-os-open.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const path = require('path')
const fs = require('fs')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-os-open.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const UH_DB = `${DB}.studios/urban-home.db`
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more).slice(0, 1400)) } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const shq = (s) => s.replace(/"/g, '\\"')
const sqlOn = (db) => (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const SQL = { demo: sqlOn(DB), 'urban-home': sqlOn(UH_DB) }
const STUDIOS = ['demo', 'urban-home']
const go = async (page, url, ms = 1200) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(ms) }
const shot = (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
const away = async (page) => { await page.mouse.move(720, 4).catch(() => {}); await page.evaluate(() => document.activeElement?.blur?.()); await page.waitForTimeout(300) }
const ctxFor = (browser, studio, width, height, touch) => browser.newContext({ viewport: { width, height }, ...(touch ? { isMobile: true, hasTouch: true } : {}) })
  .then(async (c) => { if (studio === 'urban-home') await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }]); return c })
/* the Members table: the scroller's client and scroll widths, the head's column keys, the band's shadow at rest, the rows' verbs */
const members = (page) => page.evaluate(() => {
  const t = document.querySelector('[data-testid="members-table"]') ?? document.querySelector('[role="table"]')
  if (!t) return { keys: [], client: 0, scroll: 0, shadows: 0, verbs: 0 }
  let s = t; while (s && s !== document.body) { const ox = getComputedStyle(s).overflowX; if (ox === 'auto' || ox === 'scroll') break; s = s.parentElement }
  if (!s || s === document.body) s = t
  const head = t.querySelector('[role="row"]')
  const keys = head ? [...head.children].filter((c) => c.getBoundingClientRect().width > 0).map((c) => c.getAttribute('data-col')).filter(Boolean) : []
  const isBand = (el) => [...el.classList].some((c) => /table-core-module__\w+__band$/.test(c))
  const shadows = [...t.querySelectorAll('[role="row"]')].filter((r) => isBand(r) && getComputedStyle(r, '::after').boxShadow !== 'none').length
  return { keys, client: s.clientWidth, scroll: s.scrollWidth, shadows, verbs: t.querySelectorAll('[data-testid="member-invite-send"]').length }
})
const STAYS = ['member', 'role', 'reportsTo', 'leads', 'newLeads']
const fits = (t) => t.scroll <= t.client + 1

;(async () => {
  const browser = await chromium.launch()
  const INV0 = Object.fromEntries(STUDIOS.map((s) => [s, SQL[s](`select count(*) from studio_invitations`)]))
  const MENU0 = SQL['urban-home'](`select value from settings where key = 'menu'`)
  const written = {}
  const quietTouch = {}
  try {
    await step('I-A · the quiet list (no row with a verb) keeps Projects at 1440 and fits — both studios', async () => {
      for (const studio of STUDIOS) {
        const ctx = await ctxFor(browser, studio, 1440, 1000); const p = await ctx.newPage()
        await go(p, '/company/members'); await away(p)
        const t = await members(p)
        ok(t.verbs === 0 && t.keys.includes('projects') && STAYS.every((k) => t.keys.includes(k)) && fits(t), `${studio}: no verb, Projects shows, fits (${t.scroll} in ${t.client})`, t)
        await ctx.close()
        const tc = await ctxFor(browser, studio, 1024, 768, true); const tp = await tc.newPage()
        await go(tp, '/company/members')
        quietTouch[studio] = (await members(tp)).keys
        await tc.close()
      }
    })

    /* a pending invitation for a Designer who is not you — the row says Invited and carries Send again */
    for (const studio of STUDIOS) {
      const q = SQL[studio]
      const m = q(`select id || '|' || name || '|' || role from members where role = 'Designer' and is_active = 1 and coalesce(is_you, 0) = 0 order by name limit 1`).split('|')
      const now = Date.now(), id = `osopen-inv-${studio}`
      q(`insert into studio_invitations (id, member_id, invited_by, full_name, phone, email, role, token, status, expires_at, sent_at, send_count, channels, created_at)
         values ('${id}', '${m[0]}', null, '${m[1].replace(/'/g, "''")}', '91234567', null, '${m[2]}', 'osopen-token-${studio}', 'pending', ${now + 7 * 864e5}, ${now}, 1, 'whatsapp', ${now})`)
      written[studio] = { id, name: m[1] }
    }

    await step('I-B · 1440 with a mouse: the invited row carries Send again, Projects rests, the rest stay, the table fits — both studios', async () => {
      for (const studio of STUDIOS) {
        const ctx = await ctxFor(browser, studio, 1440, 1000); const p = await ctx.newPage()
        for (const url of ['/company/members', '/company/members?scope=invited']) {
          await go(p, url); await away(p)
          const t = await members(p)
          ok(t.verbs >= 1, `${studio} ${url}: ${written[studio].name}'s row carries Send again`, t.verbs)
          ok(!t.keys.includes('projects') && STAYS.every((k) => t.keys.includes(k)), `${studio} ${url}: Projects rests, ${STAYS.join(' · ')} stay`, t.keys)
          ok(fits(t) && t.shadows === 0, `${studio} ${url}: fits its frame (${t.scroll} in ${t.client}), no band at rest`, t)
        }
        if (studio === 'demo') { await go(p, '/company/members'); await away(p); await shot(p, 'osopen-1440-members-invited') }
        await ctx.close()
      }
    })

    await step('I-C · the rest follows the frame: 1680 brings Projects back and fits; 1280 and 1025 rest it, no band at rest', async () => {
      for (const studio of STUDIOS) for (const w of [1680, 1280, 1025]) {
        const ctx = await ctxFor(browser, studio, w, 900); const p = await ctx.newPage()
        await go(p, '/company/members'); await away(p)
        const t = await members(p)
        if (w === 1680) ok(t.keys.includes('projects') && fits(t) && t.verbs >= 1, `${studio} 1680: Projects is back and the table fits (${t.scroll} in ${t.client})`, t)
        else ok(!t.keys.includes('projects') && t.shadows === 0 && STAYS.every((k) => t.keys.includes(k)), `${studio} ${w}: Projects rests, no band at rest (${t.scroll} in ${t.client})`, t)
        if (studio === 'demo' && w === 1680) await shot(p, 'osopen-1680-members-invited')
        await ctx.close()
      }
    })

    await step('I-D · a touch tablet’s set is untouched (the quiet list’s head) · 390: no page runs sideways', async () => {
      for (const studio of STUDIOS) {
        const ctx = await ctxFor(browser, studio, 1024, 768, true); const p = await ctx.newPage()
        await go(p, '/company/members')
        const t = await members(p)
        ok(JSON.stringify(t.keys) === JSON.stringify(quietTouch[studio]) && t.keys.length > 0, `${studio} 1024 touch: the same head as without the invitation`, { now: t.keys, quiet: quietTouch[studio] })
        await ctx.close()
        const pc = await ctxFor(browser, studio, 390, 844, true); const pp = await pc.newPage()
        await go(pp, '/company/members')
        const over = await pp.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth)
        ok(over <= 0, `${studio} 390: no page runs sideways`, over)
        await pc.close()
      }
    })

    await step('I-E · nothing lost: Projects waits unticked in Column settings; ticked, it shows and stays (a saved set wins)', async () => {
      const ctx = await ctxFor(browser, 'demo', 1440, 1000); const p = await ctx.newPage()
      await go(p, '/company/members')
      await p.getByRole('button', { name: 'Column settings' }).first().click(); await p.waitForTimeout(600)
      const drawer = p.getByRole('dialog').last()
      const box = drawer.getByRole('switch', { name: 'Show Projects column', exact: true }).first()
      ok((await box.count()) === 1 && !(await box.isChecked()), 'Column settings lists Projects, unticked', await box.count())
      await box.locator('xpath=ancestor::label[1]').click().catch(() => box.click({ force: true })); await p.waitForTimeout(500)
      await p.getByRole('button', { name: 'Done' }).last().click().catch(() => {}); await p.waitForTimeout(600)
      ok((await members(p)).keys.includes('projects'), 'ticked, Projects shows at 1440')
      await go(p, '/company/members')
      ok((await members(p)).keys.includes('projects'), 'and stays after a reload')
      await ctx.close()
    })
  } finally {
    for (const studio of STUDIOS) if (written[studio]) SQL[studio](`delete from studio_invitations where id = '${written[studio].id}'`)
    ok(STUDIOS.every((s) => SQL[s](`select count(*) from studio_invitations`) === INV0[s]), 'both studios’ invitations left as found', INV0)
  }

  const putMenu = (v) => { const q = SQL['urban-home']; if (v) q(`insert into settings (key, value, updated_at) values ('menu', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); else q(`delete from settings where key = 'menu'`) }
  const text = (p, sel) => p.locator(sel).first().innerText().catch(() => '')
  const pageWords = (p) => p.evaluate(() => document.body.innerText)
  try {
    await step('II-a · OpenMaison’s words: the demo still says “Quote rules”', async () => {
      const ctx = await ctxFor(browser, 'demo', 1440, 1000); const p = await ctx.newPage()
      await go(p, '/settings?section=quotes')
      ok((await text(p, '#settings-quotes-title')).trim() === 'Quote rules', 'the header: Quote rules', await text(p, '#settings-quotes-title'))
      await go(p, '/settings?section=studio')
      ok(/^Quote rules › Quote approval$/.test((await text(p, '[data-testid="may-link-approve"]')).trim()), 'Roles & access: Set under Quote rules › Quote approval', await text(p, '[data-testid="may-link-approve"]'))
      await ctx.close()
    })

    await step('II-b · Urban Home on “Quotations”: every pointer says the row’s own name, Quotation rules', async () => {
      const m = MENU0 ? JSON.parse(MENU0) : {}
      putMenu(JSON.stringify({ ...m, names: { ...(m.names ?? {}), quotes: 'quotation' } }))
      const ctx = await ctxFor(browser, 'urban-home', 1440, 1000); const p = await ctx.newPage()
      await go(p, '/settings?section=quotes')
      ok((await text(p, '#settings-quotes-title')).trim() === 'Quotation rules', 'the header: Quotation rules', await text(p, '#settings-quotes-title'))
      const list = await text(p, '[data-testid="settings-list"]')
      ok(/Quotation rules/.test(list) && !/Quote rules/.test(list), 'the list’s row: Quotation rules', list.slice(0, 300))
      await go(p, '/settings?section=studio')
      /* every "Set under …" link the table draws into the quote rules (Countersign's row shows only while the studio signs after the client) */
      const links = await p.$$eval('[data-testid^="may-link-"]', (els) => els.filter((e) => /section=quotes/.test(e.getAttribute('href') ?? e.closest('a')?.getAttribute('href') ?? '')).map((e) => `${e.getAttribute('data-testid')}: ${e.textContent.trim()}`))
      ok(links.length >= 3 && links.every((l) => /: Quotation rules › /.test(l)), `Roles & access: each of the ${links.length} links into the quote rules says “Quotation rules › …”`, links)
      ok(!/Quote rules/.test(await pageWords(p)), 'Roles & access says “Quote rules” nowhere')
      await shot(p, 'osopen-uh-quotations-roles')
      await go(p, '/settings?section=leads')
      ok(/when Quotation rules keeps them/.test(await pageWords(p)), 'Property types’ help: “…when Quotation rules keeps them”')
      await go(p, '/profile')
      await p.getByTestId('notices-choose').click().catch(() => {}); await p.waitForTimeout(700)
      const n = await text(p, '[data-testid="notice-countersign_due"]')
      ok(/\(Quotation rules › When the studio signs\)/.test(n), 'Your profile › the countersign notice: “(Quotation rules › When the studio signs)”', n)
      await ctx.close()
    })
  } finally {
    putMenu(MENU0)
    ok(SQL['urban-home'](`select value from settings where key = 'menu'`) === MENU0, 'Urban Home’s menu put back byte for byte')
  }

  await browser.close()
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
