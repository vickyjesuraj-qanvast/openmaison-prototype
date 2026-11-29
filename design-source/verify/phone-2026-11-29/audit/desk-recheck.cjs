// Re-check the desk pairs that differed: viewport screenshots down the page (no full-page stitching, which catches sticky heads mid-collapse),
// base twice (to see the page's own noise) and the landing once; the Maison AI button and caret hidden in all three.
// Usage: NODE_PATH=<repo>/node_modules node desk-recheck.cjs <basePort> <landPort> <list.txt (width route per line)> <outDir>
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path')
const [BP, LP, LIST, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true })
const jobs = fs.readFileSync(LIST, 'utf8').trim().split('\n').map((l) => { const [w, ...r] = l.split(' '); return [+w, r.join(' ')] })
const slug = (r) => r.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 80) || 'root'
const HIDE = '*,*::before,*::after{caret-color:transparent!important;animation:none!important;transition:none!important} [class*="maison-fab"],[data-testid="maison-fab"]{visibility:hidden!important}'
const shoot = async (b, w, port, r, tag) => { const h = w === 1440 ? 1024 : 800
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const p = await ctx.newPage()
  try { await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 45000 }); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(2200); await p.mouse.move(0, 0)
    const H = await p.evaluate(() => document.documentElement.scrollHeight)
    for (let i = 0, y = 0; i < 4 && y < H; i++, y += h) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, `${w}-${slug(r)}--${i}--${tag}.png`) }) }
  } catch (e) { console.log('fail', tag, w, r, String(e).slice(0, 100)) } finally { await ctx.close() } }
;(async () => { const b = await chromium.launch()
  for (const [w, r] of jobs) { await shoot(b, w, BP, r, 'base1'); await shoot(b, w, LP, r, 'land'); await shoot(b, w, BP, r, 'base2') }
  await b.close(); console.log('done', jobs.length) })()
