const { chromium } = require('playwright')
const S = process.argv[2], B = 'http://localhost:3011', ID = '81463786-769d-42aa-b226-192081cfd6e6', QID = process.argv[3]
;(async () => {
  const br = await chromium.launch(); let fails = 0
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++ }
  const ctx = await br.newContext({ viewport: { width: 1024, height: 768 } })
  for (const [url, want, not, shot] of [[`/contracts/${ID}?edit=1`, 'Back to the contract', 'Back to the quote', 'bc-contract-edit-1024'], [`/quotes/${QID}?edit=1`, 'Back to the quote', 'Back to the contract', 'bc-quote-edit-1024']]) {
    const p = await ctx.newPage()
    await p.goto(B + url, { waitUntil: 'networkidle' })
    await p.getByTestId('section-list').first().waitFor({ timeout: 20000 })
    await p.getByTestId('edit-close').first().hover(); await p.waitForTimeout(900)
    const tip = await p.evaluate(() => [...document.querySelectorAll('[role="tooltip"]')].map((n) => n.textContent).join('|'))
    ok(tip.includes(want) && !tip.includes(not), `${url.split('?')[0].split('/')[1]} Edit list ✕ tooltip: "${tip}"`)
    await p.screenshot({ path: `${S}/${shot}.png` })
  }
  await br.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
