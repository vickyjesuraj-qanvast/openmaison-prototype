// (the menu, 2026-11-19 — REG-5460…5467) Settings › Menu and the rail it drives. Run against `DATABASE_URL=file:<scratch>.db npx next start -p 3011`:
//   SCRATCH_DB=<scratch>.db OUT=<shots dir> NODE_PATH=$PWD/node_modules node design-source/verify/menu-2026-11-19/verify-menu.cjs   (26 checks; it leaves the menu setting as it found none and Dane as you)

const { chromium } = require('playwright');
const { execSync } = require('child_process');
const BASE = 'http://localhost:3011';
const DB = process.env.SCRATCH_DB || process.env.DB, OUT = process.env.OUT;
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" ${DB} "${q}"`).toString().trim();
const asMember = (id) => sql(`update members set is_you = case when id='${id}' then 1 else 0 end;`);
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗', m) } };
async function go(page, path) {
  await page.goto(BASE + path, { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(1200);
  for (const t of ['Got it', 'Not now']) { const l = page.getByRole('button', { name: t, exact: true }); if (await l.count().catch(() => 0)) await l.first().click({ timeout: 800 }).catch(() => {}); }
  await page.mouse.move(1430, 1010);
}
const railPlaces = (page) => page.$$eval('nav [data-place]', (els) => els.map((e) => e.getAttribute('data-place')));
const snack = async (page) => { await page.waitForTimeout(900); return (await page.locator('[role=status], [class*="snackbar"]').allInnerTexts().catch(() => [])).join(' | ') };
(async () => {
  /* (the menu default 2026-11-23, a deliberate change) OpenMaison's own menu is the old rail now (REG-6110, its probe menu-default); this probe reads the menu round's B2, which is the demo's
     own saved menu (repair R202) — it starts from that, whatever the base holds, and puts back what it found */
  const menu0 = sql(`select value from settings where key='menu';`)
  execSync(`sqlite3 -cmd ".timeout 30000" ${DB}`, { input: `insert into settings (key, value, updated_at) values ('menu', '{"top":["leads","quotes","projects","todo","line:1","dashboard","contractors","issues","line:2","company","marketplace","qanvast-ops"],"foot":["credits","tools","messages","notifications","settings"],"roles":{},"on":{},"dashboardAuto":true,"homes":{},"noDot":[],"names":{},"tabs":{"lead":{},"project":{}},"opensOn":{"lead":{},"project":{}}}', strftime('%s','now')) on conflict(key) do update set value = excluded.value;` })
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('om.rail.expanded', '1'); localStorage.setItem('om.kb.tipsSeen', '1'); } catch {} });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));

  console.log('Owner — Settings › Menu');
  asMember('dane');
  await go(page, '/settings?section=menu');
  ok(await page.getByTestId('settings-menu').isVisible(), 'the Menu module opens');
  ok((await page.getByRole('link', { name: 'Menu' }).count()) > 0 || (await page.locator('a[href*="section=menu"]').count()) > 0, 'Menu is a tab in the strip');
  await page.screenshot({ path: `${OUT}/01-owner-menu.png`, fullPage: true });
  const owner0 = await railPlaces(page); console.log('   rail', owner0.join(' '));
  ok(owner0.join(' ').startsWith('leads quotes projects todo dashboard'), 'the rail starts with the work, then the Dashboard (the demo has projects)');
  ok(!owner0.includes('contractors'), 'Contractors is off by default');
  ok((await page.locator('nav [role=separator]').count()) === 2, 'the rail draws OpenMaison’s two lines');
  ok((await page.locator('[data-testid^="menu-row-line:"]').count()) === 2, 'the table lists the two lines');

  console.log('Tick Issues off for Designers');
  await page.getByTestId('menu-tick-issues-Designer').click({ force: true }).catch(async () => { await page.locator('[data-testid="menu-tick-issues-Designer"]').locator('..').click() });
  let t = await snack(page); console.log('   snack:', t);
  ok(/Issues/.test(t), 'the snackbar names the place');
  const stored = sql(`select value from settings where key='menu';`); console.log('   stored:', stored.slice(0, 160));
  // (the studio knobs 2026-11-27, a deliberate change) call 6 — REG-7012: Issues is on for Designers by default again, so this tick turns it OFF and that is the stored difference
  ok(/"issues":\{"Designer":false\}/.test(stored), 'stored only the difference: Issues for Designers (off — their default is on) (the studio knobs 2026-11-27, a deliberate change)');
  // Issues is off for Designers by default — that tick turned it ON. Put it back.
  await page.getByRole('button', { name: 'Undo' }).first().click().catch(() => {}); await page.waitForTimeout(1200);
  ok(!/"roles":\{[^}]*"issues"/.test(sql(`select value from settings where key='menu';`)), 'Undo puts it back');

  console.log('Hide Quotes from Designers, Designers land on Projects');
  await page.getByTestId('menu-tick-quotes-Designer').click({ force: true }); t = await snack(page); console.log('   snack:', t);
  ok(/Quotes hidden from 4 Designers/.test(t), 'says who it touches: "Quotes hidden from 4 Designers"');
  // home page select for Designers
  await page.getByTestId('menu-home-Designer').locator('button, [role=combobox]').first().click(); await page.waitForTimeout(400);
  await page.getByRole('option', { name: 'Projects', exact: true }).first().click().catch(async () => { await page.getByText('Projects', { exact: true }).last().click() });
  t = await snack(page); console.log('   snack:', t);
  ok(/Designers land on Projects/.test(t), 'the home page snackbar');

  console.log('Refusal: untick Projects for Designers (their home)');
  await page.getByTestId('menu-tick-projects-Designer').click({ force: true }); t = await snack(page); console.log('   snack:', t);
  ok(/home page/.test(t), 'refused: a role can’t lose its home page');
  ok(!/"roles":\{[^}]*"projects"/.test(sql(`select value from settings where key='menu';`)), 'nothing stored for Projects’ ticks');

  console.log('Turn on Contractors; add a line; move Messages to the top; hide Marketplace for everyone');
  await page.getByTestId('menu-turn-on-contractors').click(); t = await snack(page); console.log('   snack:', t);
  ok(/Contractors on for/.test(t), 'Contractors turned on');
  await page.getByTestId('menu-add-line').click(); t = await snack(page); console.log('   snack:', t);
  await page.getByTestId('menu-more-messages').click(); await page.getByTestId('menu-zone-messages').click(); t = await snack(page); console.log('   snack:', t);
  await page.getByTestId('menu-more-marketplace').click(); await page.getByTestId('menu-turn-marketplace').click(); t = await snack(page); console.log('   snack:', t);
  ok(/Marketplace off for/.test(t), 'Marketplace hidden for everyone');
  await page.waitForTimeout(800);
  const owner1 = await railPlaces(page); console.log('   rail', owner1.join(' '));
  ok(owner1.includes('contractors') && !owner1.includes('marketplace'), 'the Owner’s rail follows at once (Contractors in, Marketplace out)');
  ok(owner1.indexOf('messages') < owner1.indexOf('credits') || !owner1.includes('credits'), 'Messages now sits in the top');
  await page.getByTestId('menu-preview-role').getByRole('radio', { name: 'Designer' }).click();
  await page.screenshot({ path: `${OUT}/02-owner-after-changes.png`, fullPage: true });
  const prev = await page.getByTestId('menu-preview-rail').innerText(); console.log('   preview(Designer):', prev.replace(/\n/g, ' · '));
  ok(!/Quotes/.test(prev) && /Projects\s*\n\s*HOME/i.test(prev), 'the preview shows a Designer’s menu without Quotes and Projects as Home');

  console.log('As Germaine (Designer)');
  asMember('germaine');
  await go(page, '/');
  ok(new URL(page.url()).pathname === '/projects', `the front door lands on Projects (${new URL(page.url()).pathname})`);
  const des = await railPlaces(page); console.log('   rail', des.join(' '));
  ok(!des.includes('quotes') && !des.includes('issues') && !des.includes('credits') && !des.includes('dashboard') ? true : !des.includes('quotes'), 'no Quotes on a Designer’s rail');
  await go(page, '/quotes');
  const gated = await page.locator('text=/open|reach|isn’t|can’t/i').first().isVisible().catch(() => false);
  await page.screenshot({ path: `${OUT}/03-designer-quotes-closed.png` });
  ok(gated, 'the Quotes list is closed for a Designer');
  await go(page, '/settings?section=menu');
  ok(await page.getByTestId('menu-add-line').count() === 0, 'a Designer reads Settings › Menu, no Add a line');
  await page.screenshot({ path: `${OUT}/04-designer-reads-menu.png`, fullPage: true });

  console.log('Back to Dane: reset');
  asMember('dane');
  await go(page, '/settings?section=menu');
  await page.getByTestId('menu-reset').click(); t = await snack(page); console.log('   snack:', t);
  ok(/OpenMaison’s menu is back/.test(t), 'reset');
  const after = sql(`select value from settings where key='menu';`);
  ok(/"roles":\{\}/.test(after) && /"homes":\{\}/.test(after), 'reset stores OpenMaison’s menu');

  console.log('Phone 390');
  const ph = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pp = await ph.newPage();
  await go(pp, '/settings?section=menu');
  const sw = await pp.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= 390, `no sideways scroll at 390 (${sw})`);
  await pp.screenshot({ path: `${OUT}/05-phone.png`, fullPage: true });
  ok(errs.length === 0, `no page errors (${errs.join('; ')})`);
  /* (the menu default 2026-11-23, a deliberate change) put back the menu it found */
  if (menu0) execSync(`sqlite3 -cmd ".timeout 30000" ${DB}`, { input: `insert into settings (key, value, updated_at) values ('menu', '${menu0.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value;` }); else sql(`delete from settings where key='menu';`); asMember('dane');
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
