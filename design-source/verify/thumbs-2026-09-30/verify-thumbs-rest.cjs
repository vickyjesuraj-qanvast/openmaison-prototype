// (REG-820) The report's open items, built: one icon size and weight in every thumbnail, the Price book's Status column (no chip in the
// name cell), a cut name's full text on hover (tables and cards — nothing when it fits), T&Cs' kind said once, and every table's
// thumbnail at the same place in its row. Demo data; next start -p 3011 on a scratch DB. Usage: node verify-rest.cjs <out dir>
const { chromium } = require('playwright')
const BASE = 'http://localhost:3011', OUT = process.argv[2], L = '2bc08444-0409-47c3-9675-0750977c5838', Q = '1f598389-4008-4079-a956-5dff071fb708'
let pass = 0, fail = 0; const ok = (c, n) => { if (c) { pass++; console.log('  ✓', n) } else { fail++; console.log('  ✗', n) } }
;(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 1024 } })).newPage()
  const list = async () => { const t = p.getByRole('radio', { name: 'List view' }).or(p.getByRole('button', { name: 'List view' })).first(); if (await t.count()) { await t.click().catch(() => {}); await p.waitForTimeout(600) } }
  const rows = () => p.evaluate(() => [...document.querySelectorAll('[data-kb-row], [role="row"]')].filter((r) => r.querySelector('[class*="thumb"]')).map((r) => {
    const th = r.querySelector('[class*="thumb"]'); const ic = th.querySelector('.msr, .mso'); const rr = r.getBoundingClientRect(), tr = th.getBoundingClientRect()
    return { name: (th.nextElementSibling?.textContent || '').trim(), x: Math.round(tr.left - rr.left), w: Math.round(tr.width), h: Math.round(tr.height), icon: ic ? `${getComputedStyle(ic).fontSize}/${getComputedStyle(ic).fontVariationSettings.match(/wght" (\d+)/)?.[1]}` : null, chips: r.querySelector('[class*="colName"] [class*="meta-chip"], [data-col="name"] [class*="chip"]')?.textContent ?? null }
  }))
  const pages = [['/company/price-book', 'Price book › My Items'], ['/company/price-book/sections', 'My Sections'], [`/leads/${L}/files`, 'Files'], ['/company/templates/terms', 'T&Cs & Notes'], ['/company/templates/quotes', 'Templates › Quotes'], ['/company/materials', 'Materials'], ['/visualizer', 'AI Visualizer']]
  const xs = new Set()
  for (const [url, name] of pages) {
    await p.goto(BASE + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(700); await list()
    const r = await rows(); r.forEach((x) => xs.add(x.x))
    const icons = [...new Set(r.map((x) => x.icon).filter(Boolean))]
    ok(r.length > 0 && r.every((x) => x.w === 36 && x.h === 36) && icons.every((i) => i === '20px/300'), `${name}: ${r.length} square 36 thumbs, icons ${icons.join(' ') || '(pictures)'}`)
    if (name === 'T&Cs & Notes') ok(r.every((x) => !x.chips), 'T&Cs & Notes: the kind is said once — in its column, not as a tag beside the name')
  }
  ok(xs.size === 1, `every table's thumbnail starts at the same place in its row (${[...xs].join(', ')}px)`)
  /* the Price book's Status column, and the name keeps its width */
  await p.goto(BASE + '/company/price-book', { waitUntil: 'networkidle' }); await p.waitForTimeout(700); await list()
  /* (the restore 2026-10-31, a deliberate change) R-236: the Status column is a default again — second, its words Approved / Waiting for approval
     (the calm build's state words) with the proposer's name — and no chip cuts the name (REG-820) */
  const st = await p.evaluate(() => ({ head: [...document.querySelectorAll('[role="columnheader"]')].map((h) => h.textContent.trim()), cells: [...document.querySelectorAll('[data-kb-row] [data-col="status"]')].map((c) => c.textContent.trim()), nameChip: !!document.querySelector('[data-kb-row] [data-col="name"] [class*="chip"]') }))
  ok(st.head[1]?.startsWith('Status') && st.cells.includes('Approved') && st.cells.some((c) => /^(approval)?Waiting for (you|approval|\S+)/.test(c)) && !st.nameChip, `Price book: Status column second (a proposal wears the approval mark — r19 2026-12-03, a deliberate change, REG-8079) (${[...new Set(st.cells)].join(' · ')}), no chip in the name cell`)
  /* a cut name's tooltip — and none for a name that fits */
  const bubble = () => p.evaluate(() => [...document.querySelectorAll('[role="tooltip"]')].map((t) => t.textContent).join('|'))
  await p.locator('[data-kb-row] [data-col="name"] button', { hasText: 'Design consultation' }).hover(); await p.waitForTimeout(900)
  const cut = await bubble(); ok(/Design consultation and 3D/.test(cut) && cut.length > 30, `a cut name shows itself whole on hover ("${cut}")`)
  await p.screenshot({ path: `${OUT}/price-book-status-tooltip.png`, clip: { x: 68, y: 130, width: 1372, height: 560 } })
  await p.mouse.move(700, 900); await p.waitForTimeout(400)
  await p.locator('[data-kb-row] [data-col="name"] button', { hasText: 'Electrical point, new' }).hover(); await p.waitForTimeout(900)
  ok((await bubble()) === '', 'a name that fits shows no tooltip')
  /* cards: the same, through the house bubble (no native title) */
  await p.goto(BASE + '/company/templates/terms', { waitUntil: 'networkidle' }); await p.waitForTimeout(700)
  const g = p.getByRole('radio', { name: 'Grid view' }).or(p.getByRole('button', { name: 'Grid view' })).first(); if (await g.count()) { await g.click(); await p.waitForTimeout(600) }
  const titled = await p.evaluate(() => document.querySelectorAll('[data-testid="library-card"] [title]:not(input)').length)
  ok(titled === 0, 'cards: no native title on the name')
  /* the quote's Items: 48 squares, 24 icons; the phone's cards 40, 20 icons */
  await p.goto(`${BASE}/quotes/${Q}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1000)
  const it = await p.evaluate(() => [...document.querySelectorAll('[class*="items-table-module"][class*="thumbBtn"] > span')].map((e) => { const r = e.getBoundingClientRect(), ic = e.querySelector('.msr, .mso'); return `${Math.round(r.width)}×${Math.round(r.height)} r${getComputedStyle(e).borderRadius} ${ic && !e.hasAttribute('data-empty') ? getComputedStyle(ic).fontSize : ''}` }))
  ok(it.length && it.every((x) => x.startsWith('48×48 r4px')), `quote Items: ${it.length} square 48 thumbs (${[...new Set(it)].join(' · ')})`)
  const ph = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage()
  await ph.goto(`${BASE}/quotes/${Q}?edit=items`, { waitUntil: 'networkidle' }); await ph.waitForTimeout(1200)   // (quotes on the move, a deliberate change of this rule) a phone / touch tablet opens the Quote screen; the Items cards are the Items screen
  // (quotes on the move, a deliberate change of this rule — item-cards.module.css `.thumb`: only a line with a picture draws the house square at 40;
  // the kind is a word on the line, so a quote whose lines carry no picture draws none — the check reads the cards, then every square they draw)
  const pc = await ph.evaluate(() => ({
    cards: [...document.querySelectorAll('[class*="item-cards-module"]')].filter((e) => /(^|\s)[^\s]*item-cards-module__[\w-]+__card(\s|$)/.test(e.className)).length,
    squares: [...document.querySelectorAll('[class*="item-cards-module"][class*="thumb"]')].map((e) => { const r = e.getBoundingClientRect(), ic = e.querySelector('.msr, .mso'); return `${Math.round(r.width)} ${ic ? getComputedStyle(ic).fontSize : (e.querySelector('img') ? 'pic' : 'empty')}` }),
  }))
  ok(pc.cards > 0 && pc.squares.every((x) => x === '40 pic'), `phone item cards: ${pc.cards} cards, ${pc.squares.length} squares — 40, a picture's only (${[...new Set(pc.squares)].join(' · ') || 'no line with a picture'})`)
  /* the Quotes tables' first column after the box starts where the listing's does */
  for (const u of ['/quotes', `/leads/${L}/quotes`]) {
    await p.goto(BASE + u, { waitUntil: 'networkidle' }); await p.waitForTimeout(700)
    const x = await p.evaluate(() => {
      const r = [...document.querySelectorAll('[data-kb-row]')].find((x) => x.querySelector('input[type="checkbox"]')); const rl = r.getBoundingClientRect().left
      const cell = r.querySelector('[data-col="sel"] + [role="cell"]'); const h = document.querySelector('[role="columnheader"][data-col="sel"] + [role="columnheader"]')
      const pad = (el) => el.getBoundingClientRect().left - rl + parseFloat(getComputedStyle(el).paddingLeft)
      return [Math.round(pad(cell)), h ? Math.round(pad(h)) : null]
    })
    ok(x[0] === 52 && (x[1] === null || x[1] === 52), `${u}: the first column after the box starts at ${x[0]}, its head at ${x[1]}`)
  }
  /* (the restore 2026-10-31, a deliberate change) R-227 … R-233: the galleries' cards say again what the calm build took off them — the usage
     ("Not used yet" too) · edited … by … in every card's foot, "· A4" on a quote template, the text's first words and its kind tag on T&Cs, a
     contract template's clauses and first words — and every grid's folders sit under the "☐ Folders" head with its select-all box */
  const grid = async () => { const g = p.getByRole('radio', { name: 'Grid view' }).or(p.getByRole('button', { name: 'Grid view' })).first(); if (await g.count()) { await g.click().catch(() => {}); await p.waitForTimeout(600) } }
  const read = () => p.evaluate(() => [...document.querySelectorAll('[data-testid="library-card"]')].map((c) => c.innerText.replace(/\s+/g, ' ').trim()))
  /* a library whose every entry is filed (the demo's Tasks) shows its folders alone: the cards are read inside the first one */
  const cardsOf = async (url) => { await p.goto(BASE + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(700); await grid(); let cs = await read(); if (!cs.length) { const head = await folderHead(); await p.locator('[data-testid="folder-card"]').first().getByRole('button', { name: /^Open / }).click(); await p.waitForTimeout(700); cs = await read(); cs.head = head } return cs }
  const folderHead = () => p.evaluate(() => { const g = document.querySelector('[role="group"][aria-label="Folders"]'); return g ? { head: !!g.querySelector('[class*="groupHead"]'), box: !!g.querySelector('[aria-label="Select all folders"]') } : null })
  for (const [url, name] of [['/company/templates/contracts', 'Contracts'], ['/company/templates/payments', 'Payment schedules'], ['/company/templates/tasks', 'Tasks'], ['/company/templates/terms', 'T&Cs & Notes'], ['/company/templates/schedules', 'Project schedules']]) {
    const cs = await cardsOf(url)
    ok(cs.length > 0 && cs.every((t) => / · edited .+/.test(t)), `${name}: every card's foot says its usage · edited … (${cs.length} cards)`)
    if (name === 'Contracts') ok(cs.some((t) => /\d+ clauses? · \S/.test(t)), 'Contracts: a card reads its clauses and its first words')
    if (name === 'T&Cs & Notes') { const k = await p.evaluate(() => [...document.querySelectorAll('[data-testid="library-card"]')].map((c) => ({ chip: [...c.querySelectorAll('[class*="meta-chip"]')].map((e) => e.textContent.trim()).join('|'), kindLine: /^(Terms and conditions|Additional notes)( · empty)?$/m.test(c.innerText) })))
      ok(k.length > 0 && k.every((x) => /^(Terms|Notes)(\||$)/.test(x.chip) && !x.kindLine), 'T&Cs & Notes: each card carries its kind tag again, its meta line the text’s first words') }
    if (name === 'Payment schedules' || name === 'T&Cs & Notes') ok(cs.some((t) => /Not a default anywhere|Default on \d+/.test(t)), `${name}: the usage line reads at rest (unused too)`)
    const head = cs.head ?? await folderHead()
    if (head) ok(head.head && head.box, `${name}: the folders sit under the "☐ Folders" head with its select-all box`)
  }
  { const cs = await cardsOf('/company/templates/quotes'); ok(cs.length > 0 && cs.every((t) => /· A4\b|· Letter\b|· A3\b/.test(t)), `Quote templates: each card's foot names its paper ("· A4") (${cs.length} cards)`) }
  /* R-231 · R-232: the library editors' headers carry their tags again */
  for (const [url, re, name] of [['/templates/payments/default', /\d+ payments?[\s\S]*\d+(\/\d+)+/, 'the payment schedule: the count and the split'], ['/templates/tasks/53a859ef-9545-4228-8cc3-11f2183ddff9', /\d+ to-dos?[\s\S]*(Not used yet|Added to \d+ leads?)/i, 'the task template: its to-dos ((the to-do consistency round 2026-11-20, a deliberate change)) and its usage'],
    ['/templates/terms/e7340d91-f043-4b96-aafd-6444a4a37183', /(Not a default yet|Default on \d+ quote templates?)/i, 'the T&Cs template: its usage after its kind'], ['/templates/schedules/14597654-9d59-4134-adc7-126e814b5794', /\d+ milestones?/i, 'the project schedule: its milestones'],
    ['/templates/contracts/9d229e29-f161-4066-adae-57c6b90c25f5', /Template[\s\S]*(Not used yet|Used by \d+ contracts?)/i, 'the contract template: "Template" and its usage']]) {
    await p.goto(BASE + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500)
    const h = await p.locator('header').first().innerText().catch(() => '')
    ok(re.test(h), `editor header — ${name}`)
  }
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
