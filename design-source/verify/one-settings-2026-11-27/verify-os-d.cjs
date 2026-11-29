// One Settings (2026-11-27) — lane D, the doors from where you work (Vicky's mark C12 "as recommended": "Lead settings in the Leads ⋮, Quote settings
// in Quotes' ⋮, Project settings in a project's ⋮, Finance settings in Finance's ⋮, each opening its row with ?from="). The rules it asserts:
//  1  one door, one name: each ⋮ that works on leads, quotes, contracts or projects holds exactly ONE row into its settings (handle `settings-door`)
//     — Lead settings (the Leads listing) · Quote settings (Apps › Quotes, a lead's Quotes tab, Apps › Contracts and a lead's Contracts tab — a
//     contract's rules live in Quote rules) · Project settings (the Projects listing and, new, a project's own page) — and no other row in it
//     ends in "settings"
//  2  where it sits: a place's header ⋮ (Leads, Projects) ends with it after a rule (his page's drawing); the Quotes / Contracts toolbar ⋮ keeps it
//     where the mock draws it (910:36729: after Manage templates, before Archived · Deleted); a project's ⋮ gives it its own block after the
//     project's groups and before the ending (Complete handover, then Delete — the ⋮'s last row)
//  3  no other ⋮ row moved: the listings' own rows, in their order, as the round found them (the base, 2026-11-27); a project's groups and ending
//  4  it lands on its row with `from` = the page it was pressed on (a contract's door on the contracts' card `#contracts`), the row read only for a
//     member who can't change it (C11), and Back returns to that page
//  5  who sees it: every member who has that ⋮ (Owner, Admin, Manager, Designer; Marketing on Leads) — as Lead settings since REG-645 — and only
//     where it opens (REG-6382); Marketing has no Quotes / Contracts / Projects ⋮ and Accounting no ⋮ here at all, so neither sees a door there
//  6  both studios (Demo Studio = OpenMaison's standard, Urban Home Design = its menu and knobs), 1440 with a mouse and 390 by touch (the ⋮ as a
//     sheet); the project ⋮ at 1280, 1024 sideways and 768 upright by touch, 844×390 and the 320 overflow gate
// Run against `next start` on a scratch DB (with its `<db>.studios/urban-home.db`) — never local.db. It switches the signed-in member (`is_you`) in
// each studio and puts back the one it found; it writes nothing else.
// Usage: NODE_PATH=<repo>/node_modules node verify-os-d.cjs <port> <scratch.db> [shotDir]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [PORT, DB, dirArg] = process.argv.slice(2)
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-os-d.cjs <port> <scratch.db> [shotDir] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots')
fs.mkdirSync(dir, { recursive: true })
const UH_DB = `${DB}.studios/urban-home.db`
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sqlOn = (db) => (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${db}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const RUN = { demo: sqlOn(DB), uh: sqlOn(UH_DB) }
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', String(e && e.message || e).split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1100) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms)
  for (const t of ['Got it', 'Not now']) { const b = page.getByRole('button', { name: t, exact: true }); if (await b.count()) await b.first().click().catch(() => {}) } }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const UH = { name: 'om_open_studio', value: 'urban-home', url: BASE }

/* what the probe leaves as found: the signed-in member of each studio, and the records a door must never touch */
const facts = (run) => run(`select (select id from members where is_you = 1) || '|' || (select count(*) from stage_logs) || '|' || (select group_concat(stage, ',') from (select stage from leads order by id)) || '|' || (select count(*) from settings) || '|' || (select coalesce(sum(length(value)), 0) from settings)`)
const FACTS0 = { demo: facts(RUN.demo), uh: facts(RUN.uh) }
const YOU0 = { demo: FACTS0.demo.split('|')[0], uh: FACTS0.uh.split('|')[0] }

/* the records, read from each studio: a Won lead with a live project, a quote and a contract, worked by a Designer — and a member of each role */
const recordsOf = (run) => {
  const row = run(`select l.id || '|' || p.id || '|' || a.member_id from leads l join projects p on p.lead_id = l.id and p.deleted_at is null
    join lead_assignees a on a.lead_id = l.id join members m on m.id = a.member_id and m.role = 'Designer' and m.deactivated_at is null
    where l.deleted_at is null and p.stage <> 'completed'
      and exists (select 1 from quotes q where q.lead_id = l.id and q.deleted_at is null and q.kind = 'quote')
      and exists (select 1 from contracts c where c.lead_id = l.id and c.deleted_at is null)
    order by p.created_at, a.member_id limit 1`).split('|')
  const one = (role) => run(`select id from members where role = '${role}' and deactivated_at is null order by is_you desc, id limit 1`)
  return { lead: row[0], project: row[1], who: { Owner: one('Owner'), Admin: one('Admin'), Manager: one('Manager'), Designer: row[2], Marketing: one('Marketing'), Accounting: one('Accounting') } }
}
const REC = { demo: recordsOf(RUN.demo), uh: recordsOf(RUN.uh) }
const asRole = (studio, role) => RUN[studio](`update members set is_you = (id = '${REC[studio].who[role]}')`)

/* the ⋮s with a door. `rest` = the listing's own rows in their order, as the round found them on the base (One Settings 2026-11-27) — the door
   moves none of them; `templates` = Manage templates, shown only where Company › Templates opens (REG-6382 — Urban Home keeps Company from its
   Designers). `place`: end (after a rule, last) · mock (inside the list, after Manage templates) · ending (its own block, before handover · Delete) */
const SURFACES = (r) => [
  { key: 'leads', url: '/leads', open: 'header', door: 'Lead settings', section: 'leads', place: 'end', rest: ['Import history', 'Export all…', 'Deleted leads'], roles: ['Owner', 'Admin', 'Manager', 'Designer', 'Marketing'] },
  { key: 'quotes', url: '/quotes', open: 'toolbar', door: 'Quote settings', section: 'quotes', place: 'mock', rest: ['Manage templates?', 'Archived quotes', 'Deleted quotes'] },
  { key: 'lead-quotes', url: `/leads/${r.lead}/quotes`, open: 'toolbar', door: 'Quote settings', section: 'quotes', place: 'mock', rest: ['Manage templates?', 'Archived quotes', 'Deleted quotes'] },
  { key: 'contracts', url: '/contracts', open: 'toolbar', door: 'Contract settings' /* (One Settings landing 2026-11-28, REG-7167, a deliberate change) */, section: 'quotes', hash: 'contracts', card: 'settings-contracts', place: 'mock', rest: ['Send together for signature', 'Manage templates?', 'Archived contracts', 'Deleted contracts'] },
  { key: 'lead-contracts', url: `/leads/${r.lead}/contracts`, open: 'toolbar', door: 'Contract settings' /* (One Settings landing 2026-11-28, REG-7167, a deliberate change) */, section: 'quotes', hash: 'contracts', card: 'settings-contracts', place: 'mock', rest: ['Send together for signature', 'Manage templates?', 'Archived contracts', 'Deleted contracts'] },
  { key: 'projects', url: '/projects', open: 'kebab', door: 'Project settings', section: 'projects', place: 'end', rest: ['Export all as…', 'Deleted projects'] },
  { key: 'project', url: `/projects/${r.project}`, open: 'header', door: 'Project rules' /* (Studio menu 2026-11-28, a deliberate change — a project's own ⋮ says "Project rules", REG-7197) */, section: 'projects', place: 'ending' },
].map((s) => ({ roles: ['Owner', 'Admin', 'Manager', 'Designer'], ...s }))
/* who may change the row it opens (Settings' own `canManage`: Owners and Admins; Marketing for Lead management) — the others land read only */
const changes = (role, section) => role === 'Owner' || role === 'Admin' || (role === 'Marketing' && section === 'leads')

const trigger = (page, kind) => kind === 'kebab' ? page.locator('[data-testid="projects-kebab"]')
  : kind === 'toolbar' ? page.locator('[class*="menuWrap"] button[aria-label="More options"]').first()
  : page.locator('button[aria-label="More options"]').first()
/* the open ⋮ (a card at a desk, a sheet on a phone): its rows in order — a row's name (without its second line, meta or key), its handle and tone;
   a rule as '—', a group caption as '[…]' */
const readMenu = (page) => page.evaluate(() => {
  const m = [...document.querySelectorAll('[role="menu"]')].filter((e) => e.getClientRects().length).pop()
  if (!m) return null
  return [...m.querySelectorAll('[role="menuitem"], [role="separator"], [data-menu-label]')].map((e) => {
    if (e.getAttribute('role') === 'separator') return { sep: true }
    if (e.hasAttribute('data-menu-label')) return { label: e.textContent.trim() }
    const c = e.cloneNode(true); c.querySelectorAll('[class*="itemHelp"], [class*="itemMeta"], [class*="itemKeys"]').forEach((x) => x.remove())
    return { name: c.textContent.trim().replace(/\s+/g, ' '), testid: e.getAttribute('data-testid'), tone: e.getAttribute('data-tone'), visible: e.getClientRects().length > 0 }
  })
})
const pathOf = (u) => { const x = new URL(u, BASE); return x.pathname.replace(/\/+$/, '') || '/' }
const said = (rows) => (rows || []).map((r) => r.sep ? '—' : r.label ? `[${r.label}]` : r.name + (r.testid === 'settings-door' ? '{door}' : '')).join(' · ')

/* the door's rules on one open ⋮ — returns the door's index (or -1) */
function checkMenu(rows, s, tag, opensTemplates) {
  const items = rows.filter((r) => r.name !== undefined)
  const doors = items.filter((r) => r.testid === 'settings-door')
  const byWord = items.filter((r) => /\b(settings|rules)$/i.test(r.name))   // "… rules" too: a project's own ⋮ (Studio menu 2026-11-28, a deliberate change)
  ok(doors.length === 1, `${tag}: one row carries the settings door's handle`, said(rows))
  ok(byWord.length === 1 && (doors[0] ?? byWord[0])?.name === s.door, `${tag}: one row into its settings, named "${s.door}" (one name for its row)`, byWord.map((r) => r.name).join(' · '))
  const door = doors[0] ?? byWord[0]
  const i = door ? rows.indexOf(door) : -1
  if (i < 0) return -1
  if (s.place === 'end') {
    ok(items[items.length - 1] === door, `${tag}: the door is the ⋮'s last row`)
    ok(!!rows[i - 1]?.sep, `${tag}: a rule before it (his page's drawing)`, said(rows))
  } else if (s.place === 'mock') {
    ok(!rows[i - 1]?.sep && !rows[i + 1]?.sep, `${tag}: inside the list, where the mock draws it (no rule of its own)`, said(rows))
  } else if (s.place === 'ending') {
    const after = rows.slice(i + 1).filter((r) => r.name !== undefined)
    ok(!!rows[i - 1]?.sep, `${tag}: its own block — a rule before it`, said(rows))
    ok(rows.slice(0, i).some((r) => r.label), `${tag}: after the project's groups`, said(rows))
    ok(after.length >= 1 && after.length <= 2 && after[after.length - 1].tone === 'danger' && (after.length === 1 || /handover/i.test(after[0].name)), `${tag}: only the ending after it — Complete handover, then Delete last`, said(rows.slice(i)))
  }
  if (s.rest) {
    const want = s.rest.filter((n) => n !== 'Manage templates?' || opensTemplates).map((n) => n.replace(/\?$/, ''))
    const got = items.filter((r) => r !== door).map((r) => r.name)
    ok(JSON.stringify(got) === JSON.stringify(want), `${tag}: no other row moved (${want.length} rows in their order)`, `${got.join(' · ')}  ≠  ${want.join(' · ')}`)
    if (s.place === 'mock') {
      const before = items[items.indexOf(door) - 1]?.name ?? null
      ok(opensTemplates ? before === 'Manage templates' : before === null || before === 'Send together for signature', `${tag}: right after ${opensTemplates ? 'Manage templates' : 'the list’s first rows'}, as the mock`, before)
    }
  }
  return i
}

/* press the door, land on its row, Back to where it was pressed */
async function landAndBack(page, s, tag, role, origin) {
  const door = page.locator('[role="menu"] [data-testid="settings-door"]').filter({ visible: true }).first()
  const fallback = page.locator('[role="menu"] [role="menuitem"]').filter({ hasText: /settings$/i }).filter({ visible: true }).first()
  const target = (await door.count()) ? door : fallback
  if (!(await target.count())) { ok(false, `${tag}: a door to press`); return }
  await target.click()
  await page.waitForURL((u) => u.pathname === '/settings', { timeout: 15000 }).catch(() => {})
  await settle(page, 1200)
  const u = new URL(page.url())
  ok(u.pathname === '/settings' && u.searchParams.get('section') === s.section, `${tag}: lands on its row (/settings?section=${s.section})`, page.url().replace(BASE, ''))
  ok(pathOf(u.searchParams.get('from') ?? '') === origin, `${tag}: with from = the page it was pressed on`, u.searchParams.get('from'))
  ok(await page.locator(`[data-testid="settings-${s.section}"]`).first().isVisible().catch(() => false), `${tag}: the row's module is drawn`)
  if (s.hash) {
    ok(u.hash === `#${s.hash}`, `${tag}: on the contracts' card (#${s.hash})`, u.hash)
    const box = await page.locator(`[data-testid="${s.card}"]`).first().boundingBox({ timeout: 3000 }).catch(() => null)
    const vh = page.viewportSize().height
    ok(!!box && box.y < vh && box.y + box.height > 0, `${tag}: the card in view`, box && Math.round(box.y))
  }
  const ro = await page.locator('[data-testid="read-only-line"]').filter({ visible: true }).count()
  ok(changes(role, s.section) ? ro === 0 : ro > 0, `${tag}: ${changes(role, s.section) ? 'theirs to change' : 'read only — the module’s line says who changes it (C11)'}`, `read-only lines ${ro}`)
  const back = page.locator('[data-kb="back"]').filter({ visible: true }).first()
  ok(await back.count() > 0, `${tag}: a Back`)
  if (await back.count()) {
    await back.click()
    await page.waitForURL((x) => pathOf(x.href) === origin, { timeout: 15000 }).catch(() => {})
    await settle(page, 600)
    ok(pathOf(page.url()) === origin, `${tag}: Back returns to where it was pressed`, page.url().replace(BASE, ''))
  }
}

const DESK = { viewport: { width: 1440, height: 1024 } }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const WIDTHS = [
  ['1280', { viewport: { width: 1280, height: 900 } }], ['1024-touch', { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }],
  ['768-touch', { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }], ['844x390', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }],
  ['320', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }],
]

;(async () => {
  const browser = await chromium.launch()
  const errs = []
  const ctx = async (studio, o = DESK) => {
    const c = await browser.newContext(o); if (studio === 'uh') await c.addCookies([UH])
    const p = await c.newPage()
    p.on('pageerror', (e) => errs.push(`${new URL(p.url()).pathname}: ${String(e).slice(0, 140)}`))
    return { c, p }
  }
  try {
    for (const studio of ['demo', 'uh']) ok(!!REC[studio].lead && !!REC[studio].project && !!REC[studio].who.Designer, `${studio}: the records (a Won lead with its project, a quote, a contract and a Designer on it)`, JSON.stringify(REC[studio]))

    /* 1–5 · every role in both studios at 1440 */
    for (const studio of ['demo', 'uh']) {
      const name = studio === 'demo' ? 'Demo Studio' : 'Urban Home Design'
      for (const role of ['Owner', 'Admin', 'Manager', 'Designer', 'Marketing', 'Accounting']) {
        await step(`${name} · ${role} · 1440`, async () => {
          asRole(studio, role)
          const { c, p } = await ctx(studio)
          try {
            for (const s of SURFACES(REC[studio])) {
              const tag = `${studio} ${role} ${s.key}`
              await go(p, s.url)
              const t = trigger(p, s.open)
              const has = (await t.count()) > 0 && await t.isVisible().catch(() => false)
              if (!s.roles.includes(role)) {
                let rows = null
                if (has) { await t.click(); await p.waitForTimeout(450); rows = await readMenu(p); await p.keyboard.press('Escape').catch(() => {}) }
                ok(!(rows || []).some((r) => r.testid === 'settings-door' || /\bsettings$/i.test(r.name ?? '')) && await p.locator('[data-testid="settings-door"]').count() === 0, `${tag}: no ⋮ of this place here, so no door`, rows ? said(rows) : p.url().replace(BASE, ''))
                continue
              }
              ok(has, `${tag}: the ⋮`)
              if (!has) continue
              await t.click(); await p.waitForTimeout(500)
              const rows = await readMenu(p)
              if (!rows) { ok(false, `${tag}: the ⋮ opens`); continue }
              const opensTemplates = rows.some((r) => r.name === 'Manage templates')
              checkMenu(rows, s, tag, opensTemplates)
              if (s.rest && /templates\?/.test(s.rest.join())) ok(opensTemplates === !(studio === 'uh' && role === 'Designer'), `${tag}: Manage templates only where Company › Templates opens (Urban Home keeps Company from Designers)`)
              if (role === 'Owner' || role === 'Designer') await shot(p, `osd-${studio}-${role.toLowerCase()}-${s.key}-1440`)
              if (['Owner', 'Designer', 'Marketing'].includes(role)) await landAndBack(p, s, tag, role, pathOf(p.url()))
              else await p.keyboard.press('Escape').catch(() => {})
            }
          } finally { await c.close() }
        })
      }
    }

    /* 6 · a phone (390, touch): the ⋮ is a sheet — the door in it, its rule, its landing and Back */
    for (const studio of ['demo', 'uh']) for (const role of ['Owner', 'Designer']) {
      await step(`${studio === 'demo' ? 'Demo Studio' : 'Urban Home Design'} · ${role} · 390 (the ⋮ as a sheet)`, async () => {
        asRole(studio, role)
        const { c, p } = await ctx(studio, PHONE)
        try {
          for (const s of SURFACES(REC[studio]).filter((x) => ['leads', 'contracts', 'projects', 'project'].includes(x.key))) {
            const tag = `${studio} ${role} ${s.key} 390`
            await go(p, s.url)
            const t = trigger(p, s.open)
            if (!(await t.count())) { ok(false, `${tag}: the ⋮`); continue }
            await t.click(); await p.waitForTimeout(700)
            const sheet = await p.evaluate(() => { const m = [...document.querySelectorAll('[role="menu"]')].filter((e) => e.getClientRects().length).pop(); if (!m) return null; const r = m.getBoundingClientRect(); return { bottom: Math.round(r.bottom), w: Math.round(r.width) } })
            ok(!!sheet && sheet.w >= 380 && sheet.bottom >= 840, `${tag}: a bottom sheet`, JSON.stringify(sheet))
            const rows = await readMenu(p)
            if (!rows) { ok(false, `${tag}: the sheet's rows`); continue }
            const i = checkMenu(rows, { ...s, rest: s.key === 'project' ? undefined : s.rest }, tag, rows.some((r) => r.name === 'Manage templates'))
            if (i >= 0) await p.locator('[role="menu"] [data-testid="settings-door"]').first().scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {})
            await shot(p, `osd-${studio}-${role.toLowerCase()}-${s.key}-390`)
            await landAndBack(p, s, tag, role, pathOf(p.url()))
          }
        } finally { await c.close() }
      })
    }

    /* 6 · the project's ⋮ at the other widths: the door there, no sideways page scroll */
    for (const studio of ['demo', 'uh']) {
      await step(`${studio === 'demo' ? 'Demo Studio' : 'Urban Home Design'} · Owner · the project's ⋮ at 1280 · 1024 sideways · 768 upright · 844×390 · 320`, async () => {
        asRole(studio, 'Owner')
        for (const [w, o] of WIDTHS) {
          const { c, p } = await ctx(studio, o)
          try {
            const tag = `${studio} project ${w}`
            await go(p, `/projects/${REC[studio].project}`)
            await trigger(p, 'header').click(); await p.waitForTimeout(700)
            const rows = await readMenu(p)
            ok(!!rows && rows.filter((r) => r.testid === 'settings-door').length === 1, `${tag}: Project settings in the ⋮`, rows ? said(rows) : 'no menu')
            await p.locator('[role="menu"] [data-testid="settings-door"]').first().scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {})
            const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
            ok(over <= 0, `${tag}: no sideways page scroll`, over)
            const box = await p.locator('[role="menu"] [data-testid="settings-door"]').first().boundingBox({ timeout: 3000 }).catch(() => null)
            ok(!!box && box.x >= 0 && box.x + box.width <= o.viewport.width + 1, `${tag}: the door inside the screen`, box && JSON.stringify({ x: Math.round(box.x), w: Math.round(box.width) }))
            await shot(p, `osd-${studio}-owner-project-${w}`)
          } finally { await c.close() }
        }
      })
    }

    ok(errs.length === 0, 'no page errors', errs.slice(0, 5).join(' || '))
  } finally {
    RUN.demo(`update members set is_you = (id = '${YOU0.demo}')`); RUN.uh(`update members set is_you = (id = '${YOU0.uh}')`)
    ok(facts(RUN.demo) === FACTS0.demo && facts(RUN.uh) === FACTS0.uh, 'both studios left as found (the signed-in member, stage logs, stages, settings)')
    await browser.close()
    console.log(`\nverify-os-d: ${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
