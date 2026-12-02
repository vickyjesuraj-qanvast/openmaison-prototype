// The phone pass's five calls (Vicky 2026-12-01 on the phone pass's review page: "mark all as recommended", then "yes go ahead" — REG-7815…7819).
// The rules it asserts (rules and handles, not today's counts):
//   A · q13 (REG-7815) the Leads listing's Stage head sorts by the studio's journey (its own stages in place), then On hold, then Lost — never A–Z
//       by the stored name — at a desk in both studios, and on a phone's cards from the header ⋮'s Sort by ("Stage · New first" · "Stage · Lost
//       first", `leads-sort-stage-asc|desc`); a phone's cards follow every Sort by row (Lead name · A to Z)
//   B · q14 (REG-7816) Qanvast Ops › Reviews says "Ask for reviews" once: the header's button (`reviews-request`); the Overview card keeps its
//       See-all link and has no Ask link of its own (`reviews-ask-link` is gone)
//   C · q19 (REG-7817) at ≤767 a view pill says the view alone ("Questionnaire · 1 more ▾", Qanvast Ops' "Reviews · 2 more ▾"); a touch tablet
//       keeps "View: …" (REG-4720)
//   D · q31 (REG-7818) a touch tablet: To-dos' quick add held on the screen's bottom lifts the Maison AI button; resting at its place at the
//       page's end it lifts nothing (the button at its own floor, 24) — and (REG-7820) the page ends on the house clearance, so there the button
//       is shown, over neither the quick add nor a row's ⋮; a phone: the button rides 16 above the pinned quick add
//   E · q33 (REG-7819) under a finger a to-do card's name, an Apps › Quotes and Apps › Contracts card's name, Quote X-Ray's quote link and a help
//       sentence's link each take a 44 press that is their own at its top and its foot — and no line moved (the card or the sentence measures
//       the same with the press taken away); the desk keeps the help link's own line
// Usage: NODE_PATH=<repo>/node_modules node verify-ph-e.cjs <port> <scratch.db> [shotDir] — never local.db. Read-only: it presses heads, menus and
// the ⋮'s Sort by (the sort lives in the address); it opens no lead, so nothing is marked seen.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-ph-e.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = process.env.BASE || `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const UH_DB = `${DB}.studios/urban-home.db`
const DBS = { demo: DB, uh: UH_DB }
const has = (db) => fs.existsSync(db)
const sq = (db, q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${q.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim()
const P = sq(DB, "select id from projects where name like 'HDB 5-Room — Benjamin%' and deleted_at is null limit 1") || 'a3f655a3-c603-42b0-af12-2767a0500138'
const XRAY = sq(DB, 'select id from quote_comparisons where quote_id is not null order by created_at limit 1')
const SEEN = "select (select count(*) from stage_logs) || '|' || (select group_concat(id) from (select id from leads where seen_at is null order by id))"
const before = {}
for (const [k, db] of Object.entries(DBS)) if (has(db)) before[k] = sq(db, SEEN)

/* the studio's journey as the app builds it (lib/leads/journey.ts): the five with each live studio stage after its anchor, then On Hold, Lost */
const STAGES = ['New', 'Contacted', 'Met', 'Quote Sent', 'Won']
const journeyOf = (db) => {
  let custom = []
  try { custom = (JSON.parse(sq(db, "select value from settings where key = 'lead_stages'") || '{}').custom || []).filter((c) => !c.removedAt) } catch { custom = [] }
  const out = []
  for (const s of STAGES) { out.push(s); for (const c of custom) if (c.after === s) out.push(c.name) }
  return [...out, 'On Hold', 'Lost']
}
const stagesOf = (db) => Object.fromEntries(sq(db, 'select id, stage from leads where deleted_at is null').split('\n').filter(Boolean).map((l) => l.split('|')))
const namesOf = (db) => Object.fromEntries(sq(db, 'select id, name from leads where deleted_at is null').split('\n').filter(Boolean).map((l) => { const i = l.indexOf('|'); return [l.slice(0, i), l.slice(i + 1)] }))
const rising = (xs) => xs.every((x, i) => i === 0 || xs[i - 1] <= x)
const falling = (xs) => xs.every((x, i) => i === 0 || xs[i - 1] >= x)

let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (p, ms = 800) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
const go = async (p, url, ms = 1300) => {
  await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {}); await settle(p, ms)
  for (const t of ['Got it', 'Not now']) { const b = p.getByRole('button', { name: t }); if (await b.count().catch(() => 0)) await b.first().click().catch(() => {}) }
}
const shot = (p, name) => p.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {})
/** a pill's words without its ▾ glyph */
const words = (loc) => loc.evaluate((b) => { const c = b.cloneNode(true); c.querySelectorAll('.msr, .mso, [class*="material"]').forEach((x) => x.remove()); return (c.textContent || '').replace(/\s+/g, ' ').trim() })
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const TAB = { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }
const DESK = { viewport: { width: 1440, height: 1024 } }

/**
 * (E) The first shown `sel` in the screen's middle band: its press (the first line's box for an inline link), whether its top and its foot answer
 * as itself, and whether the lines around it moved — `card` (closest) measured with the press taken away (padding and margin zeroed).
 */
const pressOf = (p, sel, card) => p.evaluate(async ({ sel, card }) => {
  const shown = [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
  const el = shown[0]
  if (!el) return null
  el.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 350))
  const host = el.closest(card) || el.parentElement
  const layout = () => { const h = host.getBoundingClientRect(); return [Math.round(h.height * 2) / 2, ...[...host.querySelectorAll('*')].filter((n) => n !== el && !el.contains(n)).map((n) => Math.round((n.getBoundingClientRect().top - h.top) * 2) / 2)].join(',') }
  const r = el.getClientRects()[0]
  const x = r.left + Math.min(16, r.width / 2)
  const self = (y) => { const h = document.elementFromPoint(x, y); return !!h && (h === el || el.contains(h)) }
  const out = { h: Math.round(r.height * 10) / 10, top: self(r.top + 2), foot: self(r.bottom - 2), mid: self(r.top + r.height / 2), was: layout() }
  el.setAttribute('data-probe-zero', '')
  const st = document.createElement('style'); st.textContent = '[data-probe-zero] { padding-top: 0 !important; padding-bottom: 0 !important; margin-top: 0 !important; margin-bottom: 0 !important; }'
  document.head.appendChild(st)
  await new Promise((r) => setTimeout(r, 150))   // reduced motion still runs a 0.01 ms transition: the computed box settles a frame later
  const bare = el.getClientRects()[0]
  out.bare = Math.round(bare.height * 10) / 10
  out.same = layout() === out.was
  st.remove(); el.removeAttribute('data-probe-zero')
  return out
}, { sel, card })

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const open = async (o, uh = false) => {
    const c = await browser.newContext({ ...o, reducedMotion: 'reduce' })
    if (uh) await c.addCookies([{ name: 'om_open_studio', value: 'urban-home', url: BASE }])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return { c, p }
  }
  try {
    /* ── A · q13, the Stage head in the journey's order ── */
    for (const studio of ['demo', 'uh']) {
      if (!has(DBS[studio])) continue
      await step(`A · ${studio} · 1440: the Stage head sorts by the journey, then On hold, Lost — each way`, async () => {
        const journey = journeyOf(DBS[studio]), stage = stagesOf(DBS[studio])
        const rank = (id) => { const i = journey.indexOf(stage[id]); return i < 0 ? journey.length : i }
        const { c, p } = await open(DESK, studio === 'uh')
        await go(p, '/leads?scope=all', 1600)
        const head = p.locator('[data-col="stage"] button').first()
        const ids = () => p.locator('[data-kb-row][data-kb-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-kb-id')))
        await head.click(); await settle(p, 700)
        const up = await ids()
        const kinds = new Set(up.map((id) => stage[id]))
        ok(up.length >= 5 && kinds.size >= 3, `the list holds several stages (${up.length} leads, ${kinds.size} stages)`)
        ok(/[?&]col=stage(&|$)/.test(p.url()) && /[?&]dir=asc/.test(p.url()), 'the head sort is in the address (col=stage, asc)', p.url())
        ok(rising(up.map(rank)), `ascending: ${[...new Set(up.map((id) => stage[id]))].join(' → ')}`)
        const first = (st) => up.findIndex((id) => stage[id] === st)
        ok(!kinds.has('New') || !kinds.has('Contacted') || first('New') < first('Contacted'), 'not A–Z by the stored name: New before Contacted')
        await head.click(); await settle(p, 700)
        const down = await ids()
        ok(falling(down.map(rank)) && /[?&]dir=desc/.test(p.url()), `descending: ${[...new Set(down.map((id) => stage[id]))].join(' → ')}`)
        if (studio === 'demo') await shot(p, 'phe-a-stage-desc-1440')
        await c.close()
      })
    }
    await step('A · demo · 390: the ⋮\'s Sort by holds Stage each way, and the cards follow every row', async () => {
      const journey = journeyOf(DB), stage = stagesOf(DB), name = namesOf(DB)
      const rank = (id) => { const i = journey.indexOf(stage[id]); return i < 0 ? journey.length : i }
      const { c, p } = await open(PHONE)
      await go(p, '/leads?scope=all', 1600)
      const cards = () => p.locator('[data-lead-card]').evaluateAll((els) => els.map((e) => e.getAttribute('data-lead-card')))
      const pick = async (id) => {
        await p.getByRole('button', { name: 'More options' }).first().click(); await p.waitForTimeout(450)
        const row = p.locator(`[data-testid="${id}"]`).first()
        const said = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
        await row.click(); await settle(p, 800)
        return said
      }
      ok(await (async () => { await p.getByRole('button', { name: 'More options' }).first().click(); await p.waitForTimeout(450); const n = await p.locator('[data-testid="leads-sort-stage-asc"], [data-testid="leads-sort-stage-desc"]').count(); await p.keyboard.press('Escape'); await p.waitForTimeout(350); return n === 2 })(), 'Sort by holds Stage each way (`leads-sort-stage-asc` · `-desc`)')
      const w1 = await pick('leads-sort-stage-asc')
      const up = await cards()
      ok(/^Stage · New first/.test(w1), `its words: "${w1}"`)
      ok(up.length >= 5 && rising(up.map(rank)), `Stage · New first: ${[...new Set(up.map((id) => stage[id]))].join(' → ')}`)
      await shot(p, 'phe-a-cards-stage-390')
      const w2 = await pick('leads-sort-stage-desc')
      const down = await cards()
      ok(/^Stage · Lost first/.test(w2) && falling(down.map(rank)), `Stage · Lost first: ${[...new Set(down.map((id) => stage[id]))].join(' → ')}`)
      await pick('leads-sort-name-asc')
      const az = (await cards()).map((id) => name[id].toLowerCase())
      ok(az.length >= 5 && rising(az), 'the cards follow Lead name · A to Z too (they took the address\'s sort and kept the list\'s own order before)', az.slice(0, 4).join(' · '))
      await c.close()
    })

    /* ── B · q14, Reviews' one door ── */
    for (const [tag, o] of [['1440', DESK], ['390', PHONE]]) {
      await step(`B · ${tag}: Qanvast Ops › Reviews says "Ask for reviews" once — the header's button; the Overview card keeps See all`, async () => {
        const { c, p } = await open(o)
        await go(p, '/qanvast-ops/reviews', 1600)
        const card = p.locator('[data-testid="reviews-overview"]')
        ok(await card.count() === 1, 'the Overview card is there')
        ok(await p.locator('[data-testid="reviews-ask-link"]').count() === 0 && !/Ask for reviews/.test(await card.innerText().catch(() => '')), "the card has no Ask link of its own")
        ok(await p.locator('[data-testid="reviews-all-link"]').count() === 1, 'it keeps its link to every review on Qanvast')
        ok(await p.locator('[data-testid="reviews-request"]').count() >= 1, 'the header keeps its Ask for reviews (`reviews-request`)')
        if (tag === '1440') { ok((await p.locator('[data-testid="reviews-request"]').first().innerText()).includes('Ask for reviews'), "the header's button says it"); await shot(p, 'phe-b-reviews-1440') }
        await c.close()
      })
    }

    /* ── C · q19, a phone's view pill ── */
    await step('C · 390: a view pill says the view alone; a touch tablet keeps "View:"', async () => {
      const { c, p } = await open(PHONE)
      await go(p, `/projects/${P}/questionnaire`, 1600)
      const pill = p.locator('[data-project-views][data-pill] button').first()
      ok(await pill.count() === 1, 'the project\'s views are the pill on a phone')
      const said = await words(pill)
      ok(/^Questionnaire( · \d+ more)?$/.test(said), `the project's pill: "${said}"`)
      await shot(p, 'phe-c-questionnaire-390')
      for (const [route, view] of [['/qanvast-ops/reviews', 'Reviews'], ['/qanvast-ops/credits', 'Overview']]) {
        await go(p, route, 1400)
        const q = p.locator('[data-testid="qanvast-account-view-pill"] button').first()
        const w = await q.count() ? await words(q) : ''
        ok(new RegExp(`^${view}( · \\d+ more)?$`).test(w), `Qanvast Ops' pill: "${w}"`)
      }
      await c.close()
      const t = await open(TAB)
      await go(t.p, `/projects/${P}/questionnaire`, 1600)
      const tp = t.p.locator('[data-project-views][data-pill] button').first()
      const tw = await tp.count() ? await words(tp) : ''
      ok(/^View: Questionnaire( · \d+ more)?$/.test(tw), `768 under a finger keeps "View:": "${tw}"`)
      await t.c.close()
    })

    /* ── D · q31, a foot that just ends the page ── */
    await step('D · 768 touch: To-dos\' quick add lifts the button only while it is held on the screen\'s bottom', async () => {
      const { c, p } = await open(TAB)
      await go(p, '/tasks', 1800)
      const state = () => p.evaluate(() => {
        const q = document.querySelector('[data-testid="task-quick-add"]'), f = document.querySelector('[data-maison-fab]')
        const r = q?.getBoundingClientRect()
        return { flag: document.body.getAttribute('data-om-page-foot'), quick: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom) } : null, vh: innerHeight, fab: f ? parseFloat(getComputedStyle(f).bottom) : null, end: Math.ceil(scrollY + innerHeight) >= document.scrollingElement.scrollHeight - 1 }
      })
      const top = await state()
      ok(!!top.quick && top.quick.bottom >= top.vh - 1 && top.flag === 'ride', `held on the screen's bottom, the quick add lifts the button (${JSON.stringify(top)})`)
      await p.evaluate(() => { const s = document.scrollingElement; s.scrollTop = s.scrollHeight }); await p.waitForTimeout(1800)
      const end = await state()
      ok(end.end && !!end.quick && end.quick.bottom < end.vh - 1, `at the page's end the quick add rests at its own place (${JSON.stringify(end.quick)})`)
      ok(end.flag === null && end.fab === 24, `…and lifts nothing: the button at its own floor, 24 (${end.flag} · ${end.fab})`)
      /* (REG-7820, q31's follow-up) the page ends on the house clearance, so at its end the button is shown — on neither the quick add nor a row's ⋮ */
      const seen = await p.evaluate(() => {
        const f = document.querySelector('[data-maison-fab]'), cs = getComputedStyle(f), r = f.getBoundingClientRect()
        const hit = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > r.left && b.left < r.right && b.bottom > r.top && b.top < r.bottom }
        const quick = document.querySelector('[data-testid="task-quick-add"]')
        const kebabs = [...document.querySelectorAll('button[aria-label^="More actions for"]')].filter((e) => e.getBoundingClientRect().height > 0)
        return { shown: Number(cs.opacity) > 0.9 && !f.hasAttribute('data-aside') && !f.hasAttribute('data-tucked'), onQuick: !!quick && hit(quick), onKebab: kebabs.some(hit), kebabs: kebabs.length }
      })
      ok(seen.shown && !seen.onQuick && !seen.onKebab && seen.kebabs > 0, `…the button is shown at the page's end, over neither the quick add nor a row's ⋮ (REG-7820) (${JSON.stringify(seen)})`)
      await shot(p, 'phe-d-tasks-end-768')
      await c.close()
    })
    await step('D · 390: the button rides 16 above the pinned quick add', async () => {
      const { c, p } = await open(PHONE)
      await go(p, '/tasks', 1800)
      const s = await p.evaluate(() => {
        const q = document.querySelector('[data-testid="task-quick-add"]'), f = document.querySelector('[data-maison-fab]')
        return { flag: document.body.getAttribute('data-om-page-foot'), lift: Math.round(innerHeight - q.getBoundingClientRect().top), fab: parseFloat(getComputedStyle(f).bottom) }
      })
      ok(s.flag === 'ride' && s.fab >= s.lift + 16 - 1, `a phone keeps it riding above the quick add (${JSON.stringify(s)})`)
      await c.close()
    })

    /* ── E · q33, a 44 press without moving a line ── */
    await step('E · 390: a to-do card\'s name, a Quotes and a Contracts card\'s name, X-Ray\'s quote link and a help link — 44, their own, no line moved', async () => {
      const { c, p } = await open(PHONE)
      const cases = [
        [`/projects/${P}/tasks`, '[data-testid="task-card-name"]', '[data-testid="task-card"]', "a project to-do card's name"],
        ['/tasks', '[data-testid="task-card-name"]', '[data-testid="task-card"]', "a studio to-do card's name"],
        ['/quotes', '[data-testid="quote-card-name"]', '[role="row"], [class*="__row"]', "an Apps › Quotes card's name"],
        ['/contracts', '[data-testid="contract-card-name"]', '[role="row"], [class*="__row"]', "an Apps › Contracts card's name"],
        ...(XRAY ? [[`/quote-x-ray/${XRAY}`, '[data-testid="xray-quote-link"]', '[data-testid="xray-eyebrow"]', "Quote X-Ray's quote link"]] : []),
        ['/settings?section=studio', 'a[class*="help-link"]', 'p, div', "a help sentence's link"],
      ]
      for (const [route, sel, card, what] of cases) {
        await go(p, route, 1500)
        const r = await pressOf(p, sel, card)
        ok(!!r && r.h >= 44 && r.top && r.foot && r.mid, `${what}: a 44 press, its own at its top and its foot (${r && `${r.h} · was ${r.bare}`})`, JSON.stringify(r))
        ok(!!r && r.same, `${what}: no line moved`)
      }
      ok(!!XRAY, 'a comparison with its quote to open')
      await c.close()
    })
    await step('E · 768 touch and 1440: the help link takes the press under a finger; the desk keeps its own line', async () => {
      for (const [o, finger] of [[TAB, true], [DESK, false]]) {
        const { c, p } = await open(o)
        await go(p, '/settings?section=studio', 1500)
        const r = await pressOf(p, 'a[class*="help-link"]', 'p, div')
        if (finger) ok(!!r && r.h >= 44 && r.same, `768 under a finger: 44, no line moved (${r && r.h})`)
        else ok(!!r && r.h === r.bare && r.h < 30, `1440 with a mouse: the link's own line, as before (${r && r.h})`)
        await c.close()
      }
    })
  } finally {
    await browser.close()
  }
  for (const [k, db] of Object.entries(DBS)) {
    if (!has(db)) continue
    const now = sq(db, SEEN)
    ok(now === before[k], `${k}: stage logs and the unopened leads as found`, `${before[k]} → ${now}`)
  }
  if (errs.length) console.log('page errors:', [...new Set(errs)].slice(0, 6).join(' | '))
  ok(errs.length === 0, 'no page errors', String(errs.length))
  console.log(`\nph-e: ${pass} ok · ${fail} fail`)
  process.exit(fail ? 1 : 0)
})()
