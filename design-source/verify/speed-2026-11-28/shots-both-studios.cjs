// node shots.cjs <port> <outDir> <routes.txt> — 1440×1024, both studios, every route; waits for the page reveal to let go
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path')
const [port, out, routesFile] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
const routes = fs.readFileSync(routesFile, 'utf8').trim().split('\n')
;(async () => {
  const browser = await chromium.launch()
  for (const studio of ['demo', 'urban-home']) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 }, reducedMotion: 'reduce', timezoneId: 'Asia/Singapore' })
    if (studio !== 'demo') await ctx.addCookies([{ name: 'om_open_studio', value: studio, url: `http://localhost:${port}` }])
    const page = await ctx.newPage()
    for (const r of routes) {
      const name = `${studio}${r.replace(/[^a-z0-9]+/gi, '_').replace(/_[0-9a-f]{8}_[0-9a-f_]+/g, '_id')}.png`
      try {
        await page.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 60000 })
        await page.waitForFunction(() => ![...document.querySelectorAll('[data-ready]')].some((e) => e.getAttribute('data-ready') !== 'true'), null, { timeout: 15000 }).catch(() => {})
        await page.waitForTimeout(1600)
        await page.screenshot({ path: path.join(out, name), animations: 'disabled', caret: 'hide' })
        process.stdout.write('.')
      } catch (e) { console.log(`\n${name}: ${e.message.split('\n')[0]}`) }
    }
    await ctx.close()
  }
  await browser.close(); console.log('\ndone')
})()
