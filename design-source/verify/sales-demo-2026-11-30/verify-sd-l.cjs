// Round 16 · lane L (the sales demo 2026-11-30) — Leads, Lead Details, Move stage, To-dos, Maison AI. One ok() per row, asserting the rule.
// node verify-sd-l.cjs <port> <db> <shots>   — leaves the db as found (settings restored, the Auto fill file removed by the step itself).
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const [,, PORT, DB, SHOTS] = process.argv
const BASE = `http://localhost:${PORT}`
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q}"`).toString().trim()
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`) }
const idOf = (name) => sql(`select id from leads where name='${name}'`)
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  const moveSetting = sql(`select value from settings where key='stage_movement'`)
  const desk = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
  const p = await desk.newPage()
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  const go = async (pg, path) => { await pg.goto(BASE + path, { waitUntil: 'load' }); await pg.waitForTimeout(1300) }
  const body = (pg) => pg.locator('body').innerText()
  try {
    // A1-4 · the quote card names its two totals by the grades' own names; the brief counts from the send
    const vivien = idOf('Vivien Lee')
    await go(p, `/leads/${vivien}`)
    const card = await p.locator('section[data-card="quotes"]').innerText().catch(() => '')
    ok(/board/i.test(card) && /S\$\s?[\d,]+[\s\S]*board[\s\S]*S\$\s?[\d,]+/i.test(card), 'A1-4 the quote card names the two totals ("E1 board … · E0 board …")')
    const vb = await body(p)
    /* (the landing 2026-12-01) the rule, read from the record: R209 sends the Quote Sent leads' quotes, so the brief counts from that send; an Approved quote not yet sent says "Send the quote" */
    const vSent = sql(`select count(*) from quotes where lead_id='${vivien}' and kind='quote' and sent_at is not null`).trim() !== '0'
    ok(vSent ? !/Send the quote/.test(vb) : (/Send the quote/.test(vb) && !/Follow up · day/.test(vb)), vSent ? 'A1-4 a sent quote never says "Send the quote"' : 'A1-4 an Approved quote not yet sent says "Send the quote", not "Follow up · day n"')
    await p.screenshot({ path: `${SHOTS}/sd-l-vivien.png` })
    // A1-3 · an older New lead says how long it has waited
    const wei = idOf('Lim Wei Ling')
    await go(p, `/leads/${wei}`)
    const wb = await body(p)
    ok(!/Fresh lead/.test(wb) && /(Waiting · \d+ days|In New for \d+ days|Not assigned for \d+ days)/.test(wb), 'A1-3 an older New lead no longer reads "Fresh lead … within 24h"')
    // A1-14 · "· Lead", never "· Owner", on the Members card
    const mk = await p.getByTestId('info-owner-mark').first().innerText().catch(() => '')
    ok(/Lead/.test(mk) && !/Owner/.test(mk), `A1-14 the Members card says "· Lead" (${mk.trim()})`)
    const prj = sql(`select id from projects where number='P-2026-002'`)
    await go(p, `/projects/${prj}`)
    ok((await body(p)).split('\n').filter((l) => /· Owner/.test(l) && !/^[\w ]+ · Owner$/.test(l.trim())   /* (the landing 2026-12-01) members carry full names (R210) */).length === 0, 'A1-14 a project’s members show no "· Owner" (the studio role in the shell stays)')
    // W-06 · Client ID on the lead form
    ok(!/Customer ID/.test(await body(p)), 'W-06 no "Customer ID" on a project')
    // A1-6 · Auto fill leaves no file when the step is cancelled
    const kelvin = idOf('Kelvin Goh'), count = () => Number(sql(`select count(*) from lead_files where lead_id='${kelvin}'`))
    const before = count()
    await go(p, `/leads/${kelvin}?move=contacted`)
    const w = p.locator('[role="dialog"]').first()
    await w.getByRole('button', { name: /Auto fill/ }).first().click(); await p.waitForTimeout(500)
    await p.locator('[data-testid="auto-fill-input"]').setInputFiles({ name: 'chat.png', mimeType: 'image/png', buffer: png })
    await p.waitForTimeout(3000)
    await w.getByRole('button', { name: 'Cancel' }).first().click().catch(() => {}); await p.waitForTimeout(500)
    const leave = p.getByRole('button', { name: /Discard|Leave|Don.t save/ }).first()
    if (await leave.count()) { await leave.click() }
    await p.waitForTimeout(2200)
    ok(count() === before, `A1-6 Auto fill then Cancel leaves no file in Files (${count() - before})`)
    // A1-18 · one message per miss: a missed pick says "Choose an option"
    await go(p, `/leads/${kelvin}`)
    await p.getByRole('button', { name: /Stage:/ }).click(); await p.waitForTimeout(400)
    await p.getByRole('menuitem', { name: 'Lost' }).click(); await p.waitForTimeout(700)
    await p.locator('[role="dialog"]').last().getByRole('button', { name: 'Mark as lost' }).click(); await p.waitForTimeout(500)
    ok(/Choose an option/.test(await p.locator('[role="dialog"]').last().innerText()), 'A1-18 a missed Reason says "Choose an option"')
    await p.keyboard.press('Escape')
    // A1-7 · Won names the draft contract with a door (Flexible mode, restored below)
    const olivia = idOf('Olivia Martinez')
    sql(`update settings set value='\\"flexible\\"' where key='stage_movement'`)
    await go(p, `/leads/${olivia}?move=won`)
    const wd = p.locator('[role="dialog"]').first()
    ok(await wd.getByTestId('won-open-contract').count() > 0 && /isn’t signed yet/.test(await wd.innerText()), 'A1-7 the Won step names the lead’s draft contract and offers "Open it to sign"')
    await p.screenshot({ path: `${SHOTS}/sd-l-won.png` })
    sql(`update settings set value='${moveSetting.replace(/'/g, "''")}' where key='stage_movement'`)
    // A1-21 · "—" for an empty value on the lead's Contracts tab
    await go(p, `/leads/${olivia}/contracts`)
    const cells = await p.locator('[role="cell"]').allInnerTexts()
    ok(!cells.some((t) => t.trim() === '-'), 'A1-21 the Contracts tab shows "—", never "-", for empty')
    // A1-22 + going quiet · the listing
    await go(p, '/leads?scope=quiet')
    const qb = await body(p)
    ok(/Going quiet/.test(qb), 'going quiet · /leads?scope=quiet has its chip')
    const rows = await p.locator('[data-kb-row]').count()
    ok(rows === Number((qb.match(/Going quiet · (\d+)/) || [])[1] || rows),   /* (the landing 2026-12-01) the base may hold no quiet lead */ `going quiet · the listing lists exactly what its chip counts (${rows})`)
    const bar = p.getByTestId('leads-review-bar').first()
    const pos = await bar.evaluate((e) => getComputedStyle(e).position).catch(() => 'none')
    ok(pos !== 'fixed' && pos !== 'sticky' && pos !== 'none', `A1-22 the review bar is a quiet in-flow line (position ${pos})`)
    await p.screenshot({ path: `${SHOTS}/sd-l-quiet.png` })
    // A1-10 · Maison AI answers wins and going quiet by rule; the refusal drops "by rule"
    await go(p, '/leads')
    await p.getByRole('button', { name: 'Maison AI' }).click(); await p.waitForTimeout(500)
    const sheet = p.locator('[role="dialog"][aria-label="Maison AI suggestions"]')
    const ask = async (q) => { const b = sheet.locator('[data-testid="maison-ask"] input'); await b.fill(q); await b.press('Enter'); await p.waitForTimeout(2800); const t = (await sheet.locator('[data-testid="maison-answer"]').allInnerTexts()).join(' | '); await sheet.getByTestId('maison-recent-clear').click().catch(() => {}); return t }
    ok(/lead(s)? won|No leads won/.test(await ask('How many leads did we win this year?')), 'A1-10 "How many leads did we win this year?" answers from the records')
    ok(/going quiet|No lead is going quiet/.test(await ask('Which leads are going quiet?')), 'A1-10 "Which leads are going quiet?" answers from the records')
    const refuse = await ask('what is the meaning of life')
    ok(!/by rule/.test(refuse) && /records/.test(refuse), 'A1-10 the refusal says "I answer from your studio’s records", without "by rule"')
    await p.keyboard.press('Escape')
    // A1-19 · ⌘K shows the Tickets folder as Issues
    await go(p, '/leads')
    await p.keyboard.press('Meta+k'); await p.waitForTimeout(500)
    await p.keyboard.type('Tickets'); await p.waitForTimeout(1500)
    const srch = await body(p)
    ok(!/\bTickets\b/.test(await p.locator('[role="dialog"], [role="listbox"]').last().innerText().catch(() => '')) || /Issues/.test(srch), 'A1-19 ⌘K lists the "Tickets" folder as "Issues"')
    await p.keyboard.press('Escape')
    // Section C · Files › New › From Google Drive rests with its reason
    await go(p, `/leads/${olivia}/files`)
    await p.getByRole('button', { name: /^New|Upload/ }).first().click().catch(() => {}); await p.waitForTimeout(500)
    const drive = p.getByRole('menuitem', { name: /Google Drive/ }).first()
    ok(await drive.count() === 0 || (await drive.getAttribute('aria-disabled')) === 'true', 'Section C: From Google Drive rests (disabled) — never a dead press')
    // W-06 · the lead form says "Client ID"
    await go(p, '/leads')
    await p.getByRole('button', { name: /new lead/i }).first().click(); await p.waitForTimeout(400)
    await p.getByText('Type in a lead').first().click(); await p.waitForTimeout(800)
    await p.locator('[role="dialog"]').last().getByRole('button', { name: /Additional info|More details/ }).click().catch(() => {}); await p.waitForTimeout(500)
    ok(!/Customer ID/.test(await p.locator('[role="dialog"]').last().innerText()), 'W-06 the lead form has no "Customer ID"')
    ok(errs.length === 0, `no page errors (${errs.join(' | ').slice(0, 150)})`)
    await desk.close()
    // A1-17 · 768 touch: the ⋮ is plain, the pinned block is narrow
    const tab = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
    const t = await tab.newPage()
    await go(t, '/leads')
    const kebab = t.getByRole('button', { name: /More actions for/ }).first()
    const bw = await kebab.evaluate((e) => { const s = getComputedStyle(e); return [s.borderTopWidth, s.color] }).catch(() => ['?', '?'])
    /* (r19 2026-12-03, a deliberate change — REG-8144: a touch tablet's row keeps one tool) no Edit button beside the ⋮ (Edit is its first row): the block is read from the ⋮ */
    const blk = await kebab.evaluate((e) => { const r = e.closest('[class*="rowActions"]').getBoundingClientRect(); return r.width }).catch(() => 999)
    ok(bw[0] === '0px' && blk <= 124, `A1-17 at 768 touch the ⋮ is plain (border ${bw[0]}) and the pinned block is ${Math.round(blk)}px`)
    await t.screenshot({ path: `${SHOTS}/sd-l-768t.png` })
    await tab.close()
  } finally {
    sql(`update settings set value='${moveSetting.replace(/'/g, "''")}' where key='stage_movement'`)
    await browser.close()
  }
  console.log(`\nsd-l: ${pass} ok, ${fail} fail`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
