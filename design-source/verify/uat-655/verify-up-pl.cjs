// The pending pass 2026-11-03 · PL — Leads, Settings and Company. One block per item, each asserting its rule:
//  1  B-L1  the lead's AI brief says only what the records hold: the New briefs' "3.1× more often", "sits in your studio's sweet spot", "Budget
//           fit · strong match", "2.2× more often" come from the studio's decided leads (won or lost) — left out while they are too few to say it
//           (the demo's base: no decided lead was contacted on its first day → no figure, and no Budget fit brief); five decided leads contacted
//           the day they came in make the same-day figure appear, worked out as the probe works it from the records; like-for-like wins make
//           the sweet spot appear; taken away, the figures leave again. Desk and phone.
//     (every stage — the coordinator's extension) no brief at any stage (New · Contacted · Met · Quote Sent · Won · On Hold · Lost) renders an
//           "N×", a share, a rating or a count the records didn't produce on the base; a seeded history of decided leads (met soon or late, quoted
//           soon or late, parked and heard from or not) makes Contacted's, Met's, Quote Sent's and On Hold's figures appear, in their sentences.
//  2  B-S1  Settings › Notifications: "Use the quieter defaults" shows only while the saved rules differ from them (an Owner or an Admin), says in
//           how many places, sets them with the snackbar's Undo, which puts the studio's rules back; a Designer reads no button and the server
//           refuses them. (round 6 2026-11-22, a deliberate change) the press is What reaches email and WhatsApp's "What OpenMaison suggests"
//           card, always on the page (checked on the defaults); "in n places" is Your own choice's caption; a Designer reads the choice read only.
//  3  B-P2  a registration's certificate: Company › Profile's row — Add certificate (a PDF), its name opens it, ⋮ View · Replace (a photo) ·
//           Remove, each with Undo; the Navigator's record shows it; who may change it = who may change the registration (a Designer reads it,
//           the server refuses their add); the file is served behind the studio's pages only (Marketing: not found); never anything but a PDF
//           or a picture. Desk and phone.
//  4        the stand-in words: Company › Integrations' email and Meta lines name the button as it reads — "Try it".
//  · the pure rules run first (up-pl-pure.mts); 390 touch without sideways scroll; no page errors.
// Run against `next start` on a scratch copy of the demo DB migrated to 0122 — never local.db. What it changes it puts back in `finally`.
// Usage: BASE=http://localhost:3923 NODE_PATH=<repo>/node_modules node verify-up-pl.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'pending', 'pl')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3923'
const REPO = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n')[0]) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const snack = async (page) => (await page.locator('[role="status"][aria-live="polite"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 9000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 250)); v = await fn() } return v }
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
const as = (id) => sql(`update members set is_you = (id = '${id}')`)

/* the server's action ids (the build's manifest) — a call made by hand, as a crafted request would be */
const MANIFEST = JSON.parse(fs.readFileSync(path.join(REPO, '.next/server/server-reference-manifest.json'), 'utf8')).node
const actionId = (file, name) => Object.keys(MANIFEST).find((k) => MANIFEST[k].filename === file && MANIFEST[k].exportedName === name)
async function call(file, name, url, args) {
  const id = actionId(file, name)
  if (!id) return { missing: true, value: '' }
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8', Origin: BASE }, body: JSON.stringify(args) })
  const t = await r.text()
  return { status: r.status, value: (t.split('\n').find((l) => /^1:/.test(l))?.slice(2)) ?? '' }
}
const parse = (v) => { try { return JSON.parse(v) } catch { return null } }

/* the demo's records, read by name */
/* (the sales demo 2026-12-01, a deliberate change) Olivia Martinez is in Contacted in the rebuilt demo: the brief's rule is read on the newest lead still in New, from the records */
const OLIVIA = one(`select id from leads where stage = 'New' and deleted_at is null and direct = 0 order by created_at desc limit 1`)   // the mock's New lead: HDB 4-Room, S$70.5K
/* (the sales demo 2026-12-01, a deliberate change) …and its type, budget and band are read from its own record, never the mock's "HDB 4-Room · S$70.5K" */
const LEAD = (() => { const [type, budget] = one(`select property_type || '|' || budget_minor from leads where id = '${OLIVIA}'`).split('|'); return { type, budget: Number(budget) } })()
const BAND_EDGES = [3_000_000, 6_000_000, 10_000_000, Number.MAX_SAFE_INTEGER]   // lib/leads/budget-bands.ts
const bandIdx = (m) => BAND_EDGES.findIndex((e) => m < e)
const BAND_SQL = `l.property_type = '${(LEAD.type ?? '').replace(/'/g, "''")}' and l.budget_minor >= ${[0, ...BAND_EDGES][bandIdx(LEAD.budget)]} and l.budget_minor < ${BAND_EDGES[bandIdx(LEAD.budget)]}`
/* the brief's own rule (lib/leads/brief-figures.ts) worked out from the records: a sweet spot when like-for-like leads won more often, with 10+ decided and 3+ a side */
const sweetNow = () => {
  const all = `l.stage in ('Won','Lost') and l.deleted_at is null and l.direct = 0`
  const likeN = Number(one(`select count(*) from leads l where ${all} and ${BAND_SQL}`)), likeW = Number(one(`select count(*) from leads l where ${all} and ${BAND_SQL} and l.stage = 'Won'`))
  const restN = Number(one(`select count(*) from leads l where ${all} and not (${BAND_SQL})`)), restW = Number(one(`select count(*) from leads l where ${all} and not (${BAND_SQL}) and l.stage = 'Won'`))
  return { likeN, likeW, restN, restW, spot: likeN + restN >= 10 && likeN >= 3 && restN >= 3 && likeW > 0 && likeW / likeN > restW / restN }
}
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
const PROBE = 'probe-up-pl-'   // every synthetic lead's id starts so

;(async () => {
  await step('the pure rules (up-pl-pure.mts)', async () => {
    let out = ''
    try { out = execSync(`npx tsx "${path.join(REPO, 'design-source/verify/uat-655/up-pl-pure.mts')}"`, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? '') }
    const m = /(\d+) passed · (\d+) failed/.exec(out)
    ok(!!m && m[2] === '0' && Number(m[1]) >= 30, `the pure rules hold (${m ? `${m[1]} passed · ${m[2]} failed` : 'no tally'})`, out.split('\n').filter((l) => l.includes('✗')).join(' | '))
  })
  if (!OLIVIA) { console.error('a lead in New is needed'); process.exit(2) }

  const START = Date.now() - 5000
  const KEEP = { you: one(`select id from members where is_you = 1`), rules: one(`select value from settings where key = 'notification_rules'`), certs: one(`select count(*) from studio_registration_files`),
    leads: one(`select count(*) from leads`), logs: one(`select count(*) from stage_logs`), stages: one(`select group_concat(stage) from (select stage from leads order by id)`) }
  const putRules = (v) => (v ? sql(`insert into settings (key, value, updated_at) values ('notification_rules', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`) : sql(`delete from settings where key = 'notification_rules'`))
  const dropProbeLeads = () => { sql(`delete from lead_notes where lead_id like '${PROBE}%'`); sql(`delete from stage_logs where lead_id like '${PROBE}%'`); sql(`delete from leads where id like '${PROBE}%'`) }
  as('dane')
  const browser = await chromium.launch()
  const errors = []
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const d = await desk.newPage(); d.on('pageerror', (e) => errors.push(`desk: ${e.message}`))
  const p = await phone.newPage(); p.on('pageerror', (e) => errors.push(`phone: ${e.message}`))
  /* the brief card's words — every brief, Show more opened first (the stack is drawn only once it opens) */
  const brief = async (page) => {
    const sec = page.locator('section[aria-label="Maison AI brief"]').first()
    const more = sec.locator('button[aria-expanded="false"]')
    if (await more.count()) { await more.first().click().catch(() => {}); await page.waitForTimeout(500) }
    return (await sec.textContent().catch(() => '') ?? '').replace(/\s+/g, ' ')
  }
  try {
    /* ── 1 · the brief's figures ── */
    await step('1 · B-L1 — the New brief quotes only what the decided leads hold', async () => {
      /* the base: how many decided leads were contacted on their first day (a Contacted move or a contact log on the day the lead came in, in
         Singapore) — none in the demo, so no same-day figure can be said */
      const decided = Number(one(`select count(*) from leads where stage in ('Won','Lost') and deleted_at is null and direct = 0`))
      const sameDayBase = Number(one(`select count(*) from leads l where l.stage in ('Won','Lost') and l.deleted_at is null and l.direct = 0 and (exists (select 1 from stage_logs g where g.lead_id = l.id and g.to_stage = 'Contacted' and date(g.created_at, 'unixepoch', '+8 hours') = date(l.created_at, 'unixepoch', '+8 hours')) or exists (select 1 from lead_notes n where n.lead_id = l.id and n.kind = 'contact' and date(coalesce(n.contacted_at, n.created_at), 'unixepoch', '+8 hours') = date(l.created_at, 'unixepoch', '+8 hours')))`))
      await go(d, `/leads/${OLIVIA}`)
      const t0 = await brief(d)
      /* (the pending calls build 2026-11-03, a deliberate change — card c21, R198) a base with its own past record leads the nudge into its figure (a colon) */
      ok(/Fresh lead · respond fast/.test(t0) && (sameDayBase > 0 ? /Call or WhatsApp within 24h: leads contacted same-day reach Met \d+\.\d× more often\./ : /Call or WhatsApp within 24h\./).test(t0), 'Olivia’s first brief keeps its tag and its nudge', t0.slice(0, 160))
      if (sameDayBase === 0) ok(!/×/.test(t0) && !/more often/.test(t0), `with ${decided} decided leads and none contacted on its first day, no figure is quoted (the mock’s “3.1×” is gone)`, t0.slice(0, 300))
      /* (the sales demo 2026-12-01, a deliberate change) the rebuilt demo's own record may hold like-for-like wins for this lead: the brief says the sweet spot exactly when the records do */
      const spot0 = sweetNow()
      ok(/Budget fit · strong match|sweet spot/.test(t0) === spot0.spot, `${spot0.likeW} of ${spot0.likeN} like-for-like won against ${spot0.restW} of ${spot0.restN} → ${spot0.spot ? 'the Budget fit brief is said' : 'no Budget fit brief, no sweet spot'}`, t0.slice(0, 300))
      await shot(d, '1-brief-base-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
      await go(p, `/leads/${OLIVIA}`)
      const tp = await brief(p)
      /* (the pending calls build 2026-11-03, a deliberate change — card c21, R198) the base may now hold its own past record, so it may quote a figure:
         the phone says exactly what the desk says */
      ok(/×/.test(tp) === /×/.test(t0) && /sweet spot/.test(tp) === /sweet spot/.test(t0), '…the same at 390', tp.slice(0, 160))
      ok(await sideways(p) <= 1, '…no sideways scroll at 390')
      await shot(p, '1-brief-base-390')

      /* five decided leads that came in today and were contacted today — four reached Met; HDB 4-Room at S$70K, three of them won */
      const now = Math.floor(Date.now() / 1000)
      const mk = (i, stage, met) => {
        const id = `${PROBE}${i}`
        /* (the sales demo 2026-12-01, a deliberate change) like-for-like with the lead under test: its own type and budget */
        sql(`insert into leads (id, name, phone, source, property_type, budget_minor, stage, created_at, updated_at) values ('${id}', 'Probe Decided ${i}', '9000000${i}', 'Website', '${(LEAD.type ?? '').replace(/'/g, "''")}', ${LEAD.budget}, '${stage}', ${now - 600}, ${now})`)
        sql(`insert into stage_logs (id, lead_id, from_stage, to_stage, payload, created_at) values ('${id}-c', '${id}', 'New', 'Contacted', '{}', ${now - 300})`)
        if (met) sql(`insert into stage_logs (id, lead_id, from_stage, to_stage, payload, created_at) values ('${id}-m', '${id}', 'Contacted', 'Met', '{}', ${now - 200})`)
        sql(`insert into stage_logs (id, lead_id, from_stage, to_stage, payload, created_at) values ('${id}-e', '${id}', '${met ? 'Met' : 'Contacted'}', '${stage}', '{}', ${now - 100})`)
      }
      mk(1, 'Won', true); mk(2, 'Won', true); mk(3, 'Won', true); mk(4, 'Lost', true); mk(5, 'Lost', false)
      /* the probe's own count of the rest: decided leads contacted later (any Contacted move, contact log or meeting held), and how many reached Met */
      const contactedLater = `l.stage in ('Won','Lost') and l.deleted_at is null and l.direct = 0 and l.id not like '${PROBE}%' and (exists (select 1 from stage_logs g where g.lead_id = l.id and g.to_stage = 'Contacted') or exists (select 1 from lead_notes n where n.lead_id = l.id and n.kind = 'contact') or exists (select 1 from meetings m where m.lead_id = l.id and m.status = 'held' and m.deleted_at is null))`
      const reachedMet = `(l.stage = 'Won' or exists (select 1 from stage_logs g where g.lead_id = l.id and g.to_stage in ('Met','Quote Sent','Won')) or exists (select 1 from quotes q where q.lead_id = l.id and q.kind = 'quote' and q.deleted_at is null and q.archived_at is null and (q.client_sent_at is not null or q.status in ('Sent to Client','Confirmed','Signed'))))`
      const Ln = Number(one(`select count(*) from leads l where ${contactedLater}`)), Lm = Number(one(`select count(*) from leads l where ${contactedLater} and ${reachedMet}`))
      const expected = sameDayBase === 0 && Ln >= 3 && Lm > 0 ? Math.round(((4 / 5) / (Lm / Ln)) * 10) / 10 : null
      await go(d, `/leads/${OLIVIA}`)
      const t1 = await brief(d)
      const m1 = /leads contacted same-day reach Met (\d+\.\d)× more often\./.exec(t1)
      if (expected !== null && expected > 1) ok(!!m1 && Number(m1[1]) === expected, `five decided leads contacted on their first day (4 reached Met) against ${Ln} contacted later (${Lm} reached Met) → “reach Met ${expected.toFixed(1)}× more often”`, t1.slice(0, 300))
      ok(/Call or WhatsApp within 24h:/.test(t1), '…the nudge leads into the figure again (its colon back)')
      /* like-for-like: HDB 4-Room in S$60,000 – S$100,000 — won more often than the studio's other decided leads? */
      /* (the sales demo 2026-12-01, a deliberate change) the lead's own band, worked out from the records (`sweetNow`) */
      const { likeN, likeW, restN, restW, spot } = sweetNow()
      ok(/sweet spot/.test(t1) === spot, `like-for-like: ${likeW} of ${likeN} won against ${restW} of ${restN} → ${spot ? 'the sweet spot and its tag are said' : 'no sweet spot'}`, t1.slice(0, 400))
      if (spot) ok(/Budget fit · strong match/.test(t1) && new RegExp(`S\\$[\\d.,]+[KM]? on a ${(LEAD.type ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} sits in your studio.s sweet spot\\.`).test(t1), '…“<budget> on a <type> sits in your studio’s sweet spot.” under “Budget fit · strong match”')
      if (spot) ok(/Open with a matching portfolio piece(: leads like this one book a meet \d+\.\d× more often\.|\.)/.test(t1) && !/shown a like-for-like project/.test(t1), '…its figure says what the record holds (“leads like this one book a meet n×”), never “shown a like-for-like project”')
      await shot(d, '1-brief-figures-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
      await go(p, `/leads/${OLIVIA}`)
      ok(/reach Met \d+\.\d× more often/.test(await brief(p)), '…and at 390')
      await shot(p, '1-brief-figures-390')
      /* taken away, the figures leave again */
      dropProbeLeads()
      await go(d, `/leads/${OLIVIA}`)
      const t2 = await brief(d)
      /* (the pending calls build 2026-11-03, a deliberate change — card c21, R198) …back to what the base's own record says (no figure on a base without one) */
      ok(/×/.test(t2) === /×/.test(t0) && /sweet spot/.test(t2) === /sweet spot/.test(t0) && (sameDayBase > 0 || (!/×/.test(t2) && !/sweet spot/.test(t2))), 'the five taken away → the figures leave again', t2.slice(0, 200))
    })

    /* ── 1 · every stage ── */
    await step('1 · every stage — no brief quotes a number the records didn’t produce', async () => {
      const NUMBERS = /\d(\.\d)?×|\d+%(?! of the stated figure)|★|minutes|1 time in|twice as often|within a week|within 5 years|two to three|most common reason|renegotiated|sign rate/
      const byStage = (st) => sql(`select id from leads where stage = '${st}' and deleted_at is null and direct = 0 order by name`).split('\n').filter(Boolean)
      const STAGES = ['New', 'Contacted', 'Met', 'Quote Sent', 'Won', 'On Hold', 'Lost']
      for (const st of STAGES) {
        const ids = byStage(st).slice(0, 2)
        for (const id of ids) {
          await go(d, `/leads/${id}`)
          const t = await brief(d)
          /* (the pending calls build 2026-11-03, a deliberate change — card c21, R198) the base may hold a past record now: its own figures, in the
             rule's own sentences, are what the records produce — every other number still fails */
          const RECORD = /(same-day reach Met|book a meet|are won|win|resume) \d+\.\d× more often|had their answer within \d+ days? of sending/g
          const rest = t.replace(RECORD, '')
          ok(t.length > 40 && !NUMBERS.test(rest), `${st} (${one(`select name from leads where id = '${id}'`)}): no figure, share, rating or count on the base but the record’s own`, (NUMBERS.exec(rest) ?? [''])[0] + ' · ' + t.slice(0, 200))
        }
      }
      /* a seeded history: six met late and quoted late (one won), five met and quoted within days (four won), ten parked — five heard from
         while on hold (four came back), five left alone (one came back) */
      const now = Math.floor(Date.now() / 1000), DAY = 86400, T0 = now - 60 * DAY
      const lead = (id, stage) => sql(`insert into leads (id, name, phone, source, property_type, budget_minor, stage, created_at, updated_at) values ('${id}', 'Probe History ${id.slice(-3)}', '9100000${id.length}', 'Website', 'Condo 3-bedder', 9000000, '${stage}', ${T0}, ${now})`)
      const log = (id, n, from, to, at) => sql(`insert into stage_logs (id, lead_id, from_stage, to_stage, payload, created_at) values ('${id}-${n}', '${id}', '${from}', '${to}', '{}', ${at})`)
      for (let i = 1; i <= 6; i++) { const id = `${PROBE}l${i}`, won = i === 1; lead(id, won ? 'Won' : 'Lost'); log(id, 1, 'New', 'Contacted', T0 + 3600); log(id, 2, 'Contacted', 'Met', T0 + 20 * DAY); log(id, 3, 'Met', 'Quote Sent', T0 + 40 * DAY); log(id, 4, 'Quote Sent', won ? 'Won' : 'Lost', T0 + (44 + i) * DAY) }
      for (let i = 1; i <= 5; i++) { const id = `${PROBE}q${i}`, won = i <= 4; lead(id, won ? 'Won' : 'Lost'); log(id, 1, 'New', 'Contacted', T0 + 3600); log(id, 2, 'Contacted', 'Met', T0 + 2 * DAY); log(id, 3, 'Met', 'Quote Sent', T0 + 4 * DAY); log(id, 4, 'Quote Sent', won ? 'Won' : 'Lost', T0 + (8 + i) * DAY) }
      for (let i = 1; i <= 10; i++) {
        const id = `${PROBE}h${i}`, heard = i <= 5, back = heard ? i <= 4 : i === 6
        lead(id, 'Lost'); log(id, 1, 'New', 'Contacted', T0 + 3600); log(id, 2, 'Contacted', 'On Hold', T0 + 5 * DAY)
        if (heard) sql(`insert into lead_notes (id, lead_id, kind, title, body, channel, contacted_at, outcome, created_at) values ('${id}-note', '${id}', 'contact', '', 'Checked in', 'Call', ${T0 + 8 * DAY}, 'Spoke to client', ${T0 + 8 * DAY})`)
        if (back) { log(id, 3, 'On Hold', 'Met', T0 + 20 * DAY); log(id, 4, 'Met', 'Lost', T0 + 30 * DAY) } else log(id, 3, 'On Hold', 'Lost', T0 + 20 * DAY)
      }
      const seen = {}
      for (const st of ['Contacted', 'Met', 'Quote Sent', 'On Hold']) {
        for (const id of byStage(st)) {
          await go(d, `/leads/${id}`)
          const t = await brief(d)
          if (st === 'Contacted' && !/Keep momentum/.test(t)) continue   // a lead already met reads "Met already" instead
          seen[st] = t; break
        }
      }
      ok(/Propose two slots and lock one in today: leads met within 7 days of first contact are won \d+\.\d× more often\./.test(seen.Contacted ?? ''), 'Contacted: “…leads met within 7 days of first contact are won n× more often.”', (seen.Contacted ?? '').slice(0, 260))
      ok(/Send the quote within 5 days: quotes sent inside the window win \d+\.\d× more often — start from/.test(seen.Met ?? ''), 'Met: “…quotes sent inside the window win n× more often — start from …”', (seen.Met ?? '').slice(0, 260))
      ok(/half of your won or lost quotes had their answer within \d+ days? of sending\./.test(seen['Quote Sent'] ?? ''), 'Quote Sent: “…half of your won or lost quotes had their answer within n days of sending.”', (seen['Quote Sent'] ?? '').slice(0, 260))
      ok(/parked leads that hear from you resume \d+\.\d× more often than ones left alone\./.test(seen['On Hold'] ?? ''), 'On Hold: “…parked leads that hear from you resume n× more often than ones left alone.”', (seen['On Hold'] ?? '').slice(0, 260))
      ok(Object.values(seen).every((t) => !/2\.4×|1\.6× faster|25 minutes|twice as often|1\.4×|1\.5×|20%|4\.8★|two to three/.test(t)), '…and never one of the mock’s fixed figures')
      await go(d, `/leads/${byStage('On Hold')[0]}`); await brief(d)
      await shot(d, '1-brief-onhold-history-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
      await go(p, `/leads/${byStage('Met')[0]}`); await brief(p)
      await shot(p, '1-brief-met-history-390')
      dropProbeLeads()
      await go(d, `/leads/${byStage('On Hold')[0]}`)
      ok(!/×/.test(await brief(d)), 'the history taken away → the figures leave again')
      await shot(d, '1-brief-onhold-base-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
    })

    /* ── 2 · Use the quieter defaults ── */
    await step('2 · B-S1 — Settings › Notifications: Use the quieter defaults', async () => {
      putRules(null)
      await go(d, '/settings?section=notifications')
      /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change — REG-7443 · 7444 · 7459) the preset cards left the page: a studio
         that never chose reads the quiet start, a row's switch is the studio's own rule, and its snackbar's Undo is the way back (the server's
         applyQuieterDefaults stays, for a crafted call) */
      const sw = (area, ch) => d.locator(`[data-testid="area-${area}"]`).getByRole('switch', { name: new RegExp(`— ${ch}$`) })
      ok(await d.locator('[data-testid="notifications-quieter"]').count() === 0 && await sw('leads', 'Email').isChecked() === false, 'a studio that never chose reads the quiet start — no preset cards, the Leads row’s Email off')
      /* the studio saves a louder rule: the Leads row by email */
      await sw('leads', 'Email').locator('xpath=ancestor::label[1]').click()
      await until(() => Promise.resolve(one(`select value from settings where key = 'notification_rules'`)), (v) => !!v && parse(v)?.channels?.new_lead?.email === true)
      const s1 = await until(() => snack(d), (t) => /Leads: Email on/.test(t))
      ok(/Leads: Email on/.test(s1) && /Undo/.test(s1), 'the row’s snackbar: “Leads: Email on”, with Undo', s1)
      ok(parse(one(`select value from settings where key = 'notification_rules'`))?.channels?.assigned?.email === true, '…every Leads event by email (a lead given to you too)')
      await shot(d, '2-quieter-shown-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
      await d.getByRole('button', { name: 'Undo' }).last().click()
      const s2 = await until(() => snack(d), (t) => /back as it was/.test(t))
      ok(/Leads: Email is back as it was/.test(s2), 'Undo: “Leads: Email is back as it was”', s2)
      ok(parse(one(`select value from settings where key = 'notification_rules'`))?.channels?.new_lead?.email === false && await sw('leads', 'Email').isChecked() === false, '…the quiet start again (new leads: no email)')
      await sw('leads', 'Email').locator('xpath=ancestor::label[1]').click()   // the studio's own louder rule, for the Designer's read below
      await until(() => Promise.resolve(one(`select value from settings where key = 'notification_rules'`)), (v) => !!v && parse(v)?.channels?.new_lead?.email === true)
      await go(p, '/settings?section=notifications')
      ok(await p.locator('[data-testid="area-leads"]').count() === 1 && await sideways(p) <= 1, 'at 390: the rows, no sideways scroll')
      await p.locator('[data-testid="area-leads"]').scrollIntoViewIfNeeded().catch(() => {})
      await shot(p, '2-quieter-390')
      /* a Designer reads the rules — no button, and the server refuses */
      as('sarah')
      await go(d, '/settings?section=notifications')
      ok(await d.locator('[data-testid="area-leads"]').getByRole('switch').first().isDisabled().catch(() => false), 'a Designer reads the rows — read only (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)')
      /* (Studio notifications as 1.0 has it 2026-11-30, a deliberate change) the preset's action is no longer served (nothing calls it); the rows' save is — as a Designer it changes nothing */
      const r = await call('app/notifications/actions.ts', 'setNotificationRules', '/settings', [{ channels: { new_lead: { in_app: true, email: false, whatsapp: false } } }])
      ok(!r.missing && (await call('app/notifications/actions.ts', 'applyQuieterDefaults', '/settings', [])).missing === true, 'a Designer’s crafted save reaches the server, and the old press is no longer served')
      ok(parse(one(`select value from settings where key = 'notification_rules'`))?.channels?.new_lead?.email === true, '…and the rules stay as the studio saved them')
      as('dane')
    })

    /* ── 3 · a registration's certificate ── */
    await step('3 · B-P2 — a registration’s certificate on Company › Profile and the Navigator', async () => {
      await go(d, '/company/profile#registrations')
      const row = d.locator('[data-testid="registration"][data-id="BIZSAFE_ENTERPRISE"]')
      ok(await d.locator('[role="columnheader"]', { hasText: 'Certificate' }).count() === 1, 'the registrations table has a Certificate column')
      ok(await d.locator('[data-testid="registration-certificate-add"]').count() === 5, 'every registration offers Add certificate to an Owner (none on record in the base)')
      await row.locator('[data-testid="registration-certificate-input"]').setInputFiles({ name: 'bizSAFE-level-3.pdf', mimeType: 'application/pdf', buffer: PDF })
      const s1 = await until(() => snack(d), (t) => /Certificate added/.test(t))
      ok(/Certificate added to “bizSAFE certificate”/.test(s1) && /Undo/.test(s1), 'a PDF added: “Certificate added to “bizSAFE certificate””, with Undo', s1)
      const live = () => sql(`select id || '|' || mime || '|' || name from studio_registration_files where registration = 'BIZSAFE_ENTERPRISE' and removed_at is null`).split('\n').filter(Boolean)
      ok(live().length === 1 && /\|application\/pdf\|bizSAFE-level-3\.pdf$/.test(live()[0]), '…kept with the record: one live file, a PDF, its own name', live().join(', '))
      await settle(d, 400)
      const link = row.locator('[data-testid="registration-certificate"]')
      ok(await link.count() === 1 && /bizSAFE-level-3\.pdf/.test(await link.innerText()), '…the row shows its name (View)')
      const href = await link.getAttribute('href')
      const got = await d.request.get(BASE + href)
      ok(got.status() === 200 && /application\/pdf/.test(got.headers()['content-type'] ?? ''), `…which opens the PDF (${href})`, `${got.status()} ${got.headers()['content-type']}`)
      await shot(d, '3-profile-certificate-1440', { clip: { x: 0, y: 0, width: 1440, height: 1024 } })
      await row.scrollIntoViewIfNeeded()
      await shot(d, '3-profile-row-1440')
      /* the Navigator's record */
      await go(d, '/compliance')
      const nav = d.locator('#BIZSAFE_ENTERPRISE [data-testid="navigator-certificate"]')
      ok(await nav.count() === 1 && (await nav.getAttribute('href')) === href, 'the Compliance Navigator’s record shows it, the same file')
      ok(await d.locator('#CASETRUST_RENOVATION [data-testid="navigator-certificate"]').count() === 0, '…and only on its own registration')
      await d.locator('#BIZSAFE_ENTERPRISE').scrollIntoViewIfNeeded()
      await shot(d, '3-navigator-1440')
      /* ⋮ View · Replace · Remove */
      await go(d, '/company/profile#registrations')
      await row.locator('[data-testid="registration-certificate-menu"]').click()
      await d.waitForTimeout(300)
      ok(await d.locator('[data-testid="registration-certificate-view"]').count() === 1 && await d.locator('[data-testid="registration-certificate-replace"]').count() === 1 && await d.locator('[data-testid="registration-certificate-remove"]').count() === 1, '⋮ holds View · Replace · Remove')
      await shot(d, '3-profile-menu-1440')
      await d.keyboard.press('Escape')
      const first = live()[0].split('|')[0]
      await row.locator('[data-testid="registration-certificate-input"]').setInputFiles({ name: 'bizsafe-photo.png', mimeType: 'image/png', buffer: PNG })
      const s2 = await until(() => snack(d), (t) => /Certificate replaced/.test(t))
      ok(/Certificate replaced on “bizSAFE certificate”/.test(s2), 'Replace with a photo: “Certificate replaced on “bizSAFE certificate””', s2)
      ok(live().length === 1 && /\|image\/png\|/.test(live()[0]) && one(`select removed_at is not null from studio_registration_files where id = '${first}'`) === '1', '…one live file still — the photo; the PDF taken off softly')
      await d.getByRole('button', { name: 'Undo' }).last().click()
      await until(() => Promise.resolve(live().join(',')), (v) => v.startsWith(first))
      ok(live().length === 1 && live()[0].startsWith(first), 'Undo: the PDF is back, the photo off')
      await settle(d, 400)
      await row.locator('[data-testid="registration-certificate-menu"]').click()
      await d.locator('[data-testid="registration-certificate-remove"]').click()
      const s3 = await until(() => snack(d), (t) => /Certificate removed/.test(t))
      ok(/Certificate removed from “bizSAFE certificate”/.test(s3) && live().length === 0, 'Remove: “Certificate removed from “bizSAFE certificate””, none live', s3)
      await d.getByRole('button', { name: 'Undo' }).last().click()
      await until(() => Promise.resolve(live().length), (n) => n === 1)
      ok(live().length === 1 && live()[0].startsWith(first), 'Undo: it is back')
      /* only a PDF or a picture */
      const bad = await call('app/company/registration-files-actions.ts', 'addRegistrationFile', '/company/profile', [{ registration: 'BIZSAFE_ENTERPRISE', name: 'page.html', dataUrl: `data:text/html;base64,${Buffer.from('<script>alert(1)</script>').toString('base64')}` }])
      ok(!bad.missing && /isn’t a PDF or a photo/.test(bad.value), 'an HTML page is refused, said', bad.value.slice(0, 120))
      const odd = await call('app/company/registration-files-actions.ts', 'addRegistrationFile', '/company/profile', [{ registration: 'NOT_A_REGISTRATION', name: 'x.pdf', dataUrl: `data:application/pdf;base64,${PDF.toString('base64')}` }])
      ok(!odd.missing && /not on the list/.test(odd.value), 'a registration that isn’t the Navigator’s is refused', odd.value.slice(0, 120))
      /* the phone */
      await go(p, '/company/profile#registrations')
      const prow = p.locator('[data-testid="registration"][data-id="BIZSAFE_ENTERPRISE"]')
      await prow.scrollIntoViewIfNeeded()
      ok(await prow.locator('[data-testid="registration-certificate"]').count() === 1 && await sideways(p) <= 1, 'at 390: the row shows its certificate, no sideways scroll')
      const box = await prow.locator('[data-testid="registration-certificate"]').boundingBox()
      ok(!!box && box.height >= 44, `…a 44 target under a finger (${box ? Math.round(box.height) : '?'})`)
      await shot(p, '3-profile-certificate-390')
      /* who may change it */
      as('sarah')
      await go(d, '/company/profile#registrations'); await d.reload({ waitUntil: 'networkidle' }); await settle(d)   // the same address with a hash moves in place — read the page again as the Designer
      ok(await row.locator('[data-testid="registration-certificate"]').count() === 1 && await d.locator('[data-testid="registration-certificate-add"], [data-testid="registration-certificate-menu"]').count() === 0, 'a Designer reads the certificate — no Add, no ⋮')
      const r = await call('app/company/registration-files-actions.ts', 'addRegistrationFile', '/company/profile', [{ registration: 'ACRA_BIZFILE', name: 'acra.pdf', dataUrl: `data:application/pdf;base64,${PDF.toString('base64')}` }])
      ok(!r.missing && /Only Owners and Admins change the studio’s registrations/.test(r.value), 'the server refuses a Designer’s add with the registration’s rule', r.value.slice(0, 120))
      const rd = await d.request.get(BASE + href)
      ok(rd.status() === 200, '…and they may open it')
      as('nurul')
      const rm = await d.request.get(BASE + href)
      ok(rm.status() === 404, 'Marketing (who opens neither page) reads not found')
      as('dane')
    })

    /* ── 4 · the stand-in words ── */
    await step('4 · Company › Integrations: the stand-in lines name “Try it”', async () => {
      await go(d, '/company/integrations')
      /* (the sales demo 2026-12-01, a deliberate change — the calm UI build's Demo chip) the sentence is the chip's tooltip, carried as its aria-label: read it there, not from the chip's own text */
      const words = async (id) => (await d.locator(`[data-testid="${id}"]`).getAttribute('aria-label').catch(() => '')) ?? ''
      const email = await words('int-simulated-email')
      const meta = await words('int-simulated-meta')
      ok(/Try it plays one/.test(email) && !/Simulate an enquiry/.test(email), 'the email intake’s line: “…Try it plays one.”', email)
      ok(/once connected, Try it plays one/.test(meta) && !/Simulate a form submission/.test(meta), 'Meta Lead Ads’ line: “…once connected, Try it plays one.”', meta)
      ok(await d.getByRole('button', { name: /^Try it$/ }).count() >= 1, '…as the button reads')
      await d.locator('[data-testid="int-simulated-email"]').scrollIntoViewIfNeeded().catch(() => {})
      await shot(d, '4-integrations-1440')
    })

    ok(!errors.length, 'no page errors', errors.slice(0, 3).join(' | '))
  } finally {
    dropProbeLeads()
    putRules(KEEP.rules || null)
    sql(`delete from settings where key = 'notification_rules_undo'`)
    sql(`delete from studio_registration_files where added_at >= ${START}`)
    if (KEEP.you) sql(`update members set is_you = (id = '${KEEP.you}')`)
    await browser.close()
  }
  ok(one(`select count(*) from leads`) === KEEP.leads && one(`select count(*) from stage_logs`) === KEEP.logs && one(`select group_concat(stage) from (select stage from leads order by id)`) === KEEP.stages, 'the leads, their stages and their logs are as they were')
  ok(one(`select count(*) from studio_registration_files`) === KEEP.certs && (one(`select value from settings where key = 'notification_rules'`) || '') === (KEEP.rules || ''), '…the certificates and the notification rules too')
  console.log(`\n${pass} passed · ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
