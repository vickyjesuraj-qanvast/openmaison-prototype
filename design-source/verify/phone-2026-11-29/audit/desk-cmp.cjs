// The desk stays byte-identical: every route at 1440×1024 and 1280×800 (a mouse), full page, base and landing shot back to back, then compared.
// Usage: NODE_PATH=<repo>/node_modules node desk-cmp.cjs <basePort> <landPort> <outDir> [workers]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path')
const [BP, LP, OUT, WORKERS = '2'] = process.argv.slice(2)
const ROUTES = require('./routes.cjs'); fs.mkdirSync(OUT, { recursive: true })
const slug = (r) => r.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 80) || 'root'
const shoot = async (ctx, port, r, file) => { const p = await ctx.newPage()
  try { await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 45000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1800)
    await p.addStyleTag({ content: '*,*::before,*::after{caret-color:transparent!important;animation-play-state:paused!important}' }); await p.waitForTimeout(200)
    await p.mouse.move(0, 0)
    await p.screenshot({ path: file, fullPage: true }) } catch (e) { console.log('fail', port, r, String(e).slice(0, 100)) } finally { await p.close() } }
;(async () => { const b = await chromium.launch(); let i = 0
  const jobs = []; for (const w of [[1440, 1024], [1280, 800]]) for (const r of ROUTES) jobs.push([w, r])
  const worker = async () => { const ctxs = {}; while (i < jobs.length) { const [[w, h], r] = jobs[i++]
    for (const k of ['b', 'l']) ctxs[w + k] ||= await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
    await shoot(ctxs[w + 'b'], BP, r, path.join(OUT, `${w}-${slug(r)}--base.png`))
    await shoot(ctxs[w + 'l'], LP, r, path.join(OUT, `${w}-${slug(r)}--land.png`)) } }
  await Promise.all(Array.from({ length: +WORKERS }, worker)); await b.close(); console.log('done', jobs.length) })()
