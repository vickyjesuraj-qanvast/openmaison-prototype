/* AI Visualizer probe, the wall-colour note (REG-7970, round 18 lane V): "green walls" in Describe a change paints the painted walls and
   leaves a wall finished in timber or stone as the photo has it — it was a flat fill over the oak feature panels too. A note that names the
   finish ("oak wall panels green") still paints it. Credits stay as they were: the render costs the price the button showed, once.
   Usage: node verify-viz-note-walls.cjs <port> <scratch db> <shots dir>  (the db is changed and put back) */
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const PORT = process.argv[2], DB = process.argv[3], OUT = process.argv[4] || __dirname
const B = `http://localhost:${PORT}`
const DESIGN = 'b46000d1-1638-4c7c-af20-bebbcc3b9744'
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
let pass = 0, fail = 0
const check = (label, ok, extra = '') => { if (ok) { pass++; console.log('  ok  ', label) } else { fail++; console.log('  FAIL', label, extra) } }
const ROOM = `(select id from project_rooms where design_id='${DESIGN}' and name='Living room')`
const lastJob = () => JSON.parse(sql(`select variants_json from render_jobs where room_id=${ROOM} order by created_at desc, rowid desc limit 1`))[0]
const labelsOf = (v) => v.applied.surfaces.map((s) => s.label.toLowerCase())
const FINISHED = /oak|walnut|teak|timber|wood|veneer|stone|marble|travertine|tile|brick|slat|fluted|rattan|glass|mirror/
const was = { jobs: sql('select group_concat(id) from render_jobs'), ledger: sql('select group_concat(id) from credit_ledger'), bal: sql('select plan_credits || \'|\' || topup_credits from studio_credit_balances') }
const idsIn = (csv) => (csv ? csv.split(',') : []).map((i) => `'${i}'`).join(',') || "''"
;(async () => {
  const browser = await chromium.launch()
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1024 } })).newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const waitRun = async () => { await page.getByTestId('viz-running').waitFor({ state: 'visible', timeout: 5000 }).catch(() => {}); await page.getByTestId('viz-running').waitFor({ state: 'detached', timeout: 60000 }).catch(() => {}); await page.waitForTimeout(800) }
  try {
    await page.goto(`${B}/visualizer/${DESIGN}`); await page.waitForTimeout(2500)
    await page.getByRole('button', { name: 'Got it' }).click().catch(() => {})
    const run = async (note) => {
      await page.getByTestId('viz-version').first().click(); await page.waitForTimeout(500)
      await page.getByTestId('viz-describe-input').fill(note); await page.waitForTimeout(300)
      const price = Number(((await page.getByTestId('viz-generate').textContent()) ?? '').replace(/\D/g, '')) || 0
      const before = Number(sql('select plan_credits + topup_credits from studio_credit_balances'))
      await page.getByTestId('viz-generate').click(); await waitRun()
      return { price, spent: before - Number(sql('select plan_credits + topup_credits from studio_credit_balances')) }
    }

    console.log('1 · "green walls" paints the painted walls')
    const a = await run('green walls')
    const v = lastJob(), L = labelsOf(v)
    check('a note version was made', v.applied.kind === 'note')
    check('the room’s painted walls take the colour', L.filter((l) => /\bwall\b/.test(l) && !FINISHED.test(l)).length >= 2, L.join(' · '))
    check('a wall finished in timber or stone is left as it is', !L.some((l) => FINISHED.test(l)), L.join(' · '))
    check('the version names the colour it laid', v.applied.surfaces.every((s) => /green/i.test(s.name)))
    await page.screenshot({ path: `${OUT}/note-walls-green.png` })

    console.log('2 · a note that names the finish paints it')
    const b = await run('oak wall panels green')
    const L2 = labelsOf(lastJob())
    check('the oak panels take the colour when the note says oak', L2.some((l) => FINISHED.test(l)), L2.join(' · '))
    await page.screenshot({ path: `${OUT}/note-walls-oak-named.png` })

    console.log('3 · credits stay as they were (the price before the press, once)')
    check('the first render cost its shown price', a.price > 0 && a.spent === a.price, `${a.price} vs ${a.spent}`)
    check('the second render cost its shown price', b.price > 0 && b.spent === b.price, `${b.price} vs ${b.spent}`)
    const last = sql('select balance_after from credit_ledger order by created_at desc, rowid desc limit 1')
    check('the ledger’s last balance is the studio’s balance', Number(last) === Number(sql('select plan_credits + topup_credits from studio_credit_balances')))
    check('no page error', errors.length === 0, errors.join(' | '))
  } finally {
    await browser.close()
    /* put the scratch db back as found */
    sql(`delete from render_images where job_id not in (${idsIn(was.jobs)}); delete from render_jobs where id not in (${idsIn(was.jobs)}); delete from credit_ledger where id not in (${idsIn(was.ledger)});`)
    const [p, t] = was.bal.split('|'); sql(`update studio_credit_balances set plan_credits=${p}, topup_credits=${t}`)
  }
  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})()
