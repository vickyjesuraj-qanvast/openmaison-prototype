// Cut 9 · Lane Q, item 4 — the colours that drew nothing: the screens each one sits on, at 1440 and 390, each state forced on a scratch DB, one shot a
// screen and each element's computed colour (<tag>.json). Run once on the build before the fix and once after: `before` / `after` under shots/tokens/.
// Usage: NODE_PATH=<repo>/node_modules node shots-tokens.cjs <scratch.db> <outDir> <base> <before|after>
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execSync } = require('child_process')
const [DB, OUT, BASE, TAG] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB) || !TAG) { console.error('Give the scratch DB, the folder, the base and before|after — never local.db'); process.exit(2) }
fs.mkdirSync(OUT, { recursive: true })
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`, { maxBuffer: 16 * 1024 * 1024 }).toString().trim()
const as = (m) => sql(`update members set is_you = (id = '${m}')`)
const BEN = 'a3f655a3-c603-42b0-af12-2767a0500138', TICKET = 'db9ab0b1-0cc2-4de5-a1c5-c1f729c1d671'
const TEMPLATE = 'd618eaaa-6ea1-4bc3-afd0-65988e079ce9', SHOWROOM = 'c60804ad-b4da-459d-ac36-a4001d05ea4a', DESIGN = 'f62bd5fa-fa62-4a87-a6dc-4ef770f57d3a'

const now = Date.now()
sql(`update project_tickets set priority='urgent', escalated_at=${now}, escalated_by='dane', escalate_note='Water may be reaching the unit below' where id='${TICKET}'`)
sql(`insert into settings (key, value, updated_at) values ('platform', '{"portalOff":false,"portalOffAt":null,"portalOffBy":null,"messagesPaused":true,"messagesPausedAt":${now},"messagesPausedBy":"Ops"}', ${now}) on conflict(key) do update set value=excluded.value`)
sql(`update contract_templates set body='<h2>Variation</h2><p>The works change as set out below.</p>' where id='${TEMPLATE}'`)
sql(`insert into expenses (id, project_id, category, description, amount_minor, gst_minor, spent_on, paid_by, status, created_by, created_at) values ('q-tokens-exp', '${BEN}', 'Materials', 'Forced for the margin strip', 90000000, 0, ${now}, 'studio', 'approved', 'dane', ${now})`)

const out = {}
const read = (loc, prop = 'backgroundColor') => loc.evaluate((e, p) => getComputedStyle(e)[p], prop).catch(() => null)
async function screen(name, sizes, run) {
  for (const [label, o] of sizes) {
    const ctx = await browser.newContext(o); const p = await ctx.newPage(); p.setDefaultTimeout(10000)
    try {
      const el = await run(p, label)
      if (el) { await el.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(250) }
      out[`${name}-${label}`] = el ? { background: await read(el), font: await read(el, 'font') } : null
      await p.screenshot({ path: path.join(OUT, `${name}-${label}-${TAG}.png`) })
      console.log(name, label, JSON.stringify(out[`${name}-${label}`]))
    } catch (e) { console.log('  ✗', name, label, e.message.split('\n')[0]); out[`${name}-${label}`] = 'failed' }
    await ctx.close()
  }
}
const DESK = ['1440', { viewport: { width: 1440, height: 1024 } }]
const PHONE = ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]
const TABLET = ['768', { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }]
const go = async (p, u, ms = 1400) => { await p.goto(BASE + u, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(ms) }
let browser
;(async () => {
  browser = await chromium.launch()
  try {
    /* a ticket flagged to the Owner */
    await screen('ticket-flagged', [DESK, PHONE], async (p) => { await go(p, `/projects/${BEN}/tickets?open=${TICKET}`); return p.getByTestId('ticket-escalated').first() })
    /* Settings › Notifications › Sent messages, while OpenMaison pauses the studio's messages */
    await screen('sent-paused', [DESK, PHONE], async (p) => { await go(p, '/settings?section=notifications'); return p.getByTestId('sent-paused').first() })
    /* a contract template with nowhere to sign — its reading screen, on the move only (the desk draws the editor's own banner) */
    await screen('template-warn', [TABLET, PHONE], async (p) => { await go(p, `/templates/contracts/${TEMPLATE}`); return p.getByTestId('template-status-row').first() })
    /* someone else's 3D layout, read only */
    as('alex')
    await screen('planner-readonly', [DESK, PHONE], async (p) => { await go(p, `/planner/${SHOWROOM}`, 2200); return p.getByTestId('planner-readonly').first() })
    as('dane')
    /* the Hand over sheet with the margin far off the plan */
    await screen('handover-margin', [DESK, PHONE], async (p) => {
      await go(p, `/projects/${BEN}`)
      await p.locator('[data-testid="project-stage"] button').first().click(); await p.waitForTimeout(500)
      await p.getByRole('menuitem', { name: /^Completed/ }).first().click(); await p.waitForTimeout(1500)
      return p.getByTestId('handover-margin-warning').first()
    })
    /* a word found in a conversation */
    await screen('thread-found', [DESK, PHONE], async (p) => {
      await go(p, `/projects/${BEN}/messages`)
      await p.getByTestId('conversation-search').first().click(); await p.waitForTimeout(300)
      await p.getByTestId('conversation-find').locator('input').fill('lift'); await p.waitForTimeout(700)
      return p.locator('[data-testid="conversation-lines"] mark').first()
    })
    /* the Visualizer's "changed in another tab" note: the room moved on underneath, a pick answers conflict */
    await screen('visualizer-conflict', [DESK, PHONE], async (p, label) => {
      await go(p, `/visualizer/${DESIGN}`, 2500)
      sql(`update project_rooms set state_rev = state_rev + 1 where design_id='${DESIGN}'`)
      const marker = p.getByTestId('viz-marker').first()
      await marker.click({ force: true }); await p.waitForTimeout(700)
      await p.getByTestId('viz-swatch').first().click({ force: true }); await p.waitForTimeout(3500)
      return p.getByTestId('viz-conflict').first()
    })
    /* a new Price book item: the empty photo well's word */
    await screen('price-book-photo', [DESK, PHONE], async (p) => {
      await go(p, '/company/price-book')
      const row = p.getByRole('button', { name: /^(Open|Edit) Painting,\ whole\ unit$/ }).first()
      if (await row.count()) await row.click(); else await p.locator('[data-testid="library-card"]').first().click()
      const dlg = p.getByTestId('item-dialog'); await dlg.waitFor(); await p.waitForTimeout(500)
      return dlg.getByTestId('item-photo').locator('span').first()
    })
  } finally {
    await browser.close()
    fs.writeFileSync(path.join(OUT, `${TAG}.json`), JSON.stringify(out, null, 1))
  }
})().catch((e) => { console.error(e); process.exit(1) })
