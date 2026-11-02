// The wave A landing's bug fix (REG-4030, 2026-11-02; package F found it): Download PDF on the client's quote prints blank pages from a desk.
// Printing re-lays a page at the paper's width (A4 ≈ 794px, upright) and every media query is asked again; the house breakpoint hooks
// (lib/breakpoint.ts `useMediaQuery`, components/om/sheet.tsx `useSheetLayout`) matched the paper, the page took its phone layout mid-print
// and unmounted the paper it was printing. Now a width the render reads is the screen's (`screenOnly`), so a print keeps the desk's layout.
// The rule checked, at 1440 with a mouse, A4 and Letter, from the PDF's own words (pdf.js, the app's copy):
//   · the client's /confirm/<token> · /quote/<token> · /sign/<token> and the studio's Preview each print pages that all carry words —
//     the quote's (or the agreement's) own words among them, never an empty page;
//   · (REG-4031) the client's pages print the quote page for page — as many pages as the Preview, none split by the browser's margin;
//   · the hooks themselves: under print media a width query answers as the screen did (the desk's false), on the screen as before.
// Run against `next start` on a scratch copy of the demo DB — never local.db. What it writes (a view link's token) is put back in `finally`;
// the studio's page is opened first, so no client link stamps Viewed.
// Usage: BASE=http://localhost:3781 NODE_PATH=<repo>/node_modules node verify-uq-print.cjs <scratch.db> [shotDir] [base]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { execFileSync } = require('child_process')
const [DB, dirArg, baseArg] = process.argv.slice(2)
if (!DB || /local\.db$/.test(DB)) { console.error('Give the scratch DB path — never local.db'); process.exit(2) }
const dir = dirArg || path.join(__dirname, 'uq-land')
fs.mkdirSync(dir, { recursive: true })
const BASE = baseArg || process.env.BASE || 'http://localhost:3781'
const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 30000', DB, q]).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const NOW = Math.floor(Date.now() / 1000)
const pdfTexts = async (buf) => {
  const lib = await import(require('url').pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.mjs')).href)
  const doc = await lib.getDocument({ data: new Uint8Array(buf), useSystemFonts: true }).promise
  const out = []
  for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str).join(' ').replace(/\s+/g, ' ').trim())
  return out
}

/* the demo's records, read by what they are: a quote out with its client (its link open — nothing else on its lead decided), a signed agreement */
const SENT = one(`select q.id from quotes q where q.kind = 'quote' and q.status = 'Sent to Client' and q.deleted_at is null and q.archived_at is null
  and not exists (select 1 from quotes o where o.lead_id = q.lead_id and o.id <> q.id and o.status in ('Confirmed', 'Signed') and o.deleted_at is null) order by q.number limit 1`)
const NUMBER = one(`select number from quotes where id = '${SENT}'`)
const CLIENT = one(`select l.name from leads l join quotes q on q.lead_id = l.id where q.id = '${SENT}'`)   // the paper's Attn — a template may print its own Ref, not the number
const TOKEN = one(`select coalesce(confirm_token, id) from quotes where id = '${SENT}'`)
const LINE = one(`select name from quote_items where quote_id = '${SENT}' and kind = 'item' and visibility = 'visible' and status <> 'Declined' and length(name) > 3 order by position limit 1`)
const C = one(`select id || '|' || coalesce(sign_token, id) || '|' || title from contracts where status = 'Signed' and signed_body is not null and coalesce(source, '') <> 'uploaded' and deleted_at is null order by signed_at limit 1`).split('|')
const VIEW = 'land-print-view-link'
const viewBefore = one(`select coalesce(view_token, '∅') || '|' || coalesce(view_token_at, '∅') || '|' || coalesce(view_token_by, '∅') from quotes where id = '${SENT}'`)
const rowSum = () => one(`select count(*) || ':' || coalesce(sum(length(coalesce(client_view_count, '')) + length(coalesce(client_viewed_at, ''))), 0) from quotes`) + '/' + one(`select coalesce(sum(length(coalesce(viewed_at, ''))), 0) from contracts`)

;(async () => {
  ok(!!SENT && !!NUMBER && !!LINE && !!CLIENT, `the demo has a quote out with its client, its link open (${NUMBER} for ${CLIENT}: “${LINE}”)`)
  ok(C.length === 3 && !!C[1], `the demo has a signed agreement (${C[2] ?? '—'})`)
  const before = rowSum()
  sql(`update quotes set view_token = '${VIEW}', view_token_at = ${NOW - 600}, view_token_by = 'dane' where id = '${SENT}'`)
  const browser = await chromium.launch()
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
    const page = await ctx.newPage()
    /* the studio's own page first: this browser is the studio's (om_studio), so the client links below never stamp Viewed */
    const pages = [
      { name: 'the studio’s Preview', paper: true, url: `/quotes/${SENT}/preview`, words: [CLIENT, LINE], shot: 'preview' },
      { name: 'the client’s /confirm/<token>', paper: true, url: `/confirm/${TOKEN}`, words: [CLIENT, LINE], shot: 'confirm' },
      { name: 'the client’s /quote/<token>', paper: true, url: `/quote/${VIEW}`, words: [CLIENT, LINE], shot: 'quote' },
      { name: 'the client’s /sign/<token>', url: `/sign/${C[1]}`, words: [C[2]], shot: 'sign' },
    ]
    const pageCount = {}
    for (const p of pages) {
      await page.goto(`${BASE}${p.url}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(1500)
      await page.screenshot({ path: `${dir}/print-${p.shot}-1440.png` })
      for (const format of ['A4', 'Letter']) {
        /* what is on the page while it prints: the paper must stay mounted (a MutationObserver counts removals of the paper's pages) */
        const buf = await page.pdf({ format, printBackground: true })
        if (format === 'A4') fs.writeFileSync(`${dir}/print-${p.shot}-a4.pdf`, buf)
        const texts = await pdfTexts(buf)
        const all = texts.join(' ')
        const empty = texts.map((t, i) => (t.replace(/[\s·—-]/g, '').length < 12 ? i + 1 : 0)).filter(Boolean)
        ok(texts.length > 0 && empty.length === 0, `${p.name} · ${format}: ${texts.length} page${texts.length === 1 ? '' : 's'}, none blank${empty.length ? ` (blank: ${empty.join(', ')})` : ''}`)
        if (p.paper && format === 'A4') pageCount[p.shot] = texts.length
        ok(p.words.every((w) => all.includes(w)), `${p.name} · ${format}: the paper’s own words print (${p.words.map((w) => `“${w}”`).join(' · ')})`)
      }
      /* after printing, the screen is the desk's again — the page still holds its paper */
      ok(await page.locator('body').evaluate((b) => (b.innerText || '').length > 200), `${p.name}: the page reads as before once the print is done`)
    }
    /* (REG-4031) the client's pages print the quote page for page, as the studio's Preview does — no page split in two by the browser's margin */
    ok(pageCount.preview > 0 && pageCount.confirm === pageCount.preview && pageCount.quote === pageCount.preview, `the client’s pages print as many A4 pages as the Preview (${pageCount.preview} · /confirm ${pageCount.confirm} · /quote ${pageCount.quote})`)
    /* the hooks' rule: under print media a width query no longer answers for the paper */
    await page.goto(`${BASE}/confirm/${TOKEN}`, { waitUntil: 'networkidle' })
    const screenNow = await page.evaluate(() => [matchMedia('screen and (max-width: 1024px)').matches, matchMedia('(max-width: 1024px)').matches])
    await page.emulateMedia({ media: 'print' })
    const printNow = await page.evaluate(() => [matchMedia('screen and (max-width: 1024px)').matches])
    await page.emulateMedia({ media: 'screen' })
    ok(screenNow[0] === false && screenNow[1] === false && printNow[0] === false, 'a desk’s screen width query is false on the screen and stays false under print media (the hooks ask `screen and …`)')
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const pp = await phone.newPage()
    await pp.goto(`${BASE}/quotes/${SENT}/preview`, { waitUntil: 'networkidle' })   // studio first, as above
    await pp.goto(`${BASE}/confirm/${TOKEN}`, { waitUntil: 'networkidle' })
    await pp.waitForTimeout(1200)
    ok(await pp.locator('[data-testid="reading-card"]').count() > 0, 'a phone still reads the client’s quote as cards on its screen (the width rule unchanged on screen)')
    await pp.screenshot({ path: `${dir}/print-confirm-390.png` })
    await phone.close()
  } finally {
    await browser.close()
    const [vt, va, vb] = viewBefore.split('|')
    sql(`update quotes set view_token = ${vt === '∅' ? 'null' : `'${vt}'`}, view_token_at = ${va === '∅' ? 'null' : va}, view_token_by = ${vb === '∅' ? 'null' : `'${vb}'`} where id = '${SENT}'`)
  }
  ok(rowSum() === before, 'no client link stamped Viewed — the DB is as found')
  console.log(`\nuq-print: ${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
