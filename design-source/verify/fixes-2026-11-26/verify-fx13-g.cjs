// (Vicky's fixes 2026-11-26 — round 13, lane G; his "fix these" on round 12's list) Args: <port> <scratch.db> <shots>. Each fix asserted as its rule:
//   G5 · the Dashboard's greeting: "Things need your attention" (more than one), so a 390 phone's line takes two lines again; the page's ghost
//        says the same sentence
//   G6 · Since you were last here: an issue a client raised reads in the studio's word ("1 issue raised", "Open Issues"), a studio that calls them
//        Tickets reads "Open Tickets"; the client conversations' door reads "Open Chat" (the place is called Chat)
//   G7 · the studio's logo fills the rail block's and the phone corner's square, cropped (`cover`) as before round 12; the one piece keeps
//        fitting it elsewhere
// It puts back what it changes (Dane's Dashboard marks, the ticket it moves, the menu setting).
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const path = require('path'), fs = require('fs')
const [PORT = '4104', DB = process.env.DB, OUT = process.env.OUT || '/tmp'] = process.argv.slice(2)
const BASE = `http://localhost:${PORT}`
fs.mkdirSync(OUT, { recursive: true })
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: q }).toString().trim()
let pass = 0, fail = 0
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗', m, d === undefined ? '' : `— ${typeof d === 'string' ? d : JSON.stringify(d)}`) } }
const settle = (p, ms = 900) => p.waitForTimeout(ms)
async function go(p, url, ms = 1600) {
  await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {})
  await settle(p, ms)
  for (const t of ['Got it', 'Not now']) { const l = p.getByRole('button', { name: t, exact: true }); if (await l.count().catch(() => 0)) await l.first().click({ timeout: 800 }).catch(() => {}) }
  await p.mouse.move(1430, 1010).catch(() => {})
}
const shot = (p, n) => p.screenshot({ path: path.join(OUT, `fx13-g-${n}.png`) }).catch(() => {})
const text = (l) => l.innerText({ timeout: 3000 }).catch(() => '')

;(async () => {
  const you0 = sql(`select id from members where is_you = 1;`) || 'dane'
  const mark0 = sql(`select coalesce(dashboard_seen_at, 'null') || '|' || coalesce(dashboard_since_at, 'null') from members where id = 'dane';`)
  const menu0 = sql(`select value from settings where key = 'menu';`)
  /* two client tickets moved into the window: with one, the Since link opens that ticket itself; with two, its menu lists them and the door */
  const tix = sql(`select id || '|' || created_at from project_tickets where raised_kind = 'client' order by created_at desc limit 2;`).split('\n').filter(Boolean)
  /* …and the two newest client messages, so the client conversations' piece lists them with its door */
  const msgs = sql(`select id || '|' || created_at from project_messages where author_kind = 'client' and channel = 'client' and deleted_at is null order by created_at desc limit 2;`).split('\n').filter(Boolean)
  const putMenu = (v) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}"`, { input: v === '' ? `delete from settings where key = 'menu';` : `insert into settings (key, value, updated_at) values ('menu', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value;` })
  const b = await chromium.launch()
  const errs = []
  const ctx = async (o = {}) => {
    const c = await b.newContext({ viewport: { width: 1440, height: 1024 }, ...o })
    await c.addInitScript(() => { try { localStorage.setItem('om.rail.expanded', '1'); localStorage.setItem('om.kb.tipsSeen', '1') } catch {} })
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)))
    return { c, p }
  }
  const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
  try {
    sql(`update members set is_you = case when id = 'dane' then 1 else 0 end;`)

    // ── G5 · the greeting ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('G5 · the greeting: “Things need your attention”, two lines on a 390 phone')
    {
      const { c, p } = await ctx()
      await go(p, '/dashboard', 2200)
      const said = (await text(p.getByTestId('greeting-needs'))).replace(/\s+/g, ' ').trim()
      const head = Number((await text(p.locator('section[data-card="needs"]').first().getByTestId('needs-count').first())).replace(/[^0-9]/g, '') || 0)
      ok(head > 1 && said === 'Things need your attention', `the desk: “${said}”, the card’s head keeps ${head}`, { said, head })
      await c.close()
      const P = await ctx(phone)
      await go(P.p, '/dashboard', 2200)
      const m = await P.p.evaluate(() => { const l = document.querySelector('[data-testid="greeting-line"]'); if (!l) return null; const cs = getComputedStyle(l); return { h: l.getBoundingClientRect().height, lh: parseFloat(cs.lineHeight), text: l.textContent.replace(/\s+/g, ' ').trim() } })
      ok(!!m && Math.round(m.h / m.lh) <= 2, `390: the greeting’s line takes ${m ? Math.round(m.h / m.lh) : '?'} lines (two at most) — “${m?.text}”`, m)
      await shot(P.p, 'g5-phone-390')
      await P.c.close()
      const html = await fetch(`${BASE}/dashboard`).then((r) => r.text()).catch(() => '')
      ok(/Things(\s| |&nbsp;)need(\s| |&nbsp;)your(\s| |&nbsp;)attention/.test(html) && !/Some(\s| |&nbsp;)things/.test(html), 'the ghost draws the same sentence')
    }

    // ── G6 · Since: the studio's words ────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('G6 · Since: an issue a client raised, in the studio’s word')
    if (tix.length < 2) console.log('  · the base holds fewer than two client tickets — skipped')
    else {
      const now = Date.now()
      tix.forEach((l, i) => sql(`update project_tickets set created_at = ${now - (2 + i) * 3600_000 + 0} where id = '${l.split('|')[0]}';`))
      msgs.forEach((l, i) => sql(`update project_messages set created_at = ${now - (2 + i) * 3600_000 - 60_000} where id = '${l.split('|')[0]}';`))
      const mark = Math.floor((now - 4 * 3600_000) / 1000)
      sql(`update members set dashboard_seen_at = ${mark}, dashboard_since_at = ${mark} where id = 'dane';`)
      try {
        const readChip = async (label) => {
          const { c, p } = await ctx()
          await go(p, '/dashboard', 2200)
          await p.getByTestId('since-link').click().catch(() => {}); await settle(p, 800)
          const chip = p.getByTestId('since-ticket').first()
          const words = (await text(chip)).replace(/\s+/g, ' ').trim()
          const all = (await text(chip.getByTestId('since-all'))).trim()
          const chat = (await text(p.getByTestId('since-client-message').first().getByTestId('since-all'))).trim()
          await shot(p, `g6-since-${label}`)
          await c.close()
          return { words, all, chat }
        }
        const a = await readChip('issues')
        ok(/\b\d+ issues? raised\b/.test(a.words) && !/ticket/i.test(a.words), `OpenMaison’s words: “${a.words.split(' · ')[0]}”`, a.words)
        ok(a.all === 'Open Issues', `its door: “${a.all}”`)
        if (a.chat) ok(a.chat === 'Open Chat', `the client conversations’ door: “${a.chat}”`)
        else console.log('  · no client message since the mark — the Chat door not drawn here')
        putMenu(JSON.stringify({ names: { issues: 'ticket' } }))
        const t = await readChip('tickets')
        ok(/\b\d+ tickets? raised\b/.test(t.words), `a studio that calls them Tickets: “${t.words.split(' · ')[0]}”`, t.words)
        ok(t.all === 'Open Tickets', `its door: “${t.all}”`)
      } finally {
        putMenu(menu0)
        for (const l of tix) { const [tid, tat] = l.split('|'); sql(`update project_tickets set created_at = ${tat} where id = '${tid}';`) }
        for (const l of msgs) { const [mid, mat] = l.split('|'); sql(`update project_messages set created_at = ${mat} where id = '${mid}';`) }
      }
    }

    // ── G7 · the logo cropped in the rail and the phone corner ───────────────────────────────────────────────────────────────────────────
    console.log('G7 · the studio’s logo fills its square, cropped')
    {
      const { c, p } = await ctx()
      await go(p, '/leads', 1800)
      const fit = await p.evaluate(() => { const i = document.querySelector('[data-testid="studio-block"] [data-testid="studio-mark"] img'); return i ? getComputedStyle(i).objectFit : null })
      ok(fit === 'cover', `the rail block: object-fit ${fit}`)
      await c.close()
      const P = await ctx(phone)
      await go(P.p, '/leads', 1800)
      const corner = await P.p.evaluate(() => { const i = document.querySelector('[data-testid="phone-studio-mark"] img'); return i ? getComputedStyle(i).objectFit : null })
      ok(corner === 'cover', `the phone’s corner: object-fit ${corner}`)
      await P.c.close()
    }
    ok(errs.length === 0, 'no page errors', errs)
  } finally {
    await b.close()   // first: a page leaving stamps the member's Dashboard mark — the marks go back after every page has gone
    const [seen, since] = mark0.split('|')
    sql(`update members set dashboard_seen_at = ${seen}, dashboard_since_at = ${since} where id = 'dane';`)
    sql(`update members set is_you = case when id = '${you0}' then 1 else 0 end;`)
  }
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
