// (the menu, 2026-11-19 — REG-5469…5474) Call it…, a lead’s and a project’s tabs per role, where they open, the two moved rows, the To-do words. Run as verify-menu.cjs (27 checks).
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const BASE = 'http://localhost:3011';
const DB = process.env.SCRATCH_DB || process.env.DB, OUT = process.env.OUT;
const PROJECT = 'a3f655a3-c603-42b0-af12-2767a0500138', LEAD = '7a805f6e-e0dd-43be-ace5-36e689d08789';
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
const snack = async (page) => { await page.waitForTimeout(900); return (await page.locator('[role=status], [class*="snackbar"]').allInnerTexts().catch(() => [])).join(' | ') };
const railText = (page) => page.$$eval('nav [data-place]', (els) => els.map((e) => (e.textContent || '').replace(/\d+/g, '').trim()));
const path = (page) => new URL(page.url()).pathname;
(async () => {
  /* (the menu default 2026-11-23, a deliberate change) OpenMaison's own menu is the old rail now (REG-6110, its probe menu-default); this probe reads the menu round's B2, which is the demo's
     own saved menu (repair R202) — it starts from that, whatever the base holds, and puts back what it found */
  const menu0 = sql(`select value from settings where key='menu';`)
  execSync(`sqlite3 -cmd ".timeout 30000" ${DB}`, { input: `insert into settings (key, value, updated_at) values ('menu', '{"top":["leads","quotes","projects","todo","line:1","dashboard","contractors","issues","line:2","company","marketplace","qanvast-ops"],"foot":["credits","tools","messages","notifications","settings"],"roles":{},"on":{},"dashboardAuto":true,"homes":{},"noDot":[],"names":{},"tabs":{"lead":{},"project":{}},"opensOn":{"lead":{},"project":{}}}', strftime('%s','now')) on conflict(key) do update set value = excluded.value;` })
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1024 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('om.rail.expanded', '1'); localStorage.setItem('om.kb.tipsSeen', '1'); } catch {} });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));

  console.log('The To-do words (OpenMaison’s)');
  asMember('dane');
  await go(page, '/tasks');
  ok((await page.locator('h1').first().innerText()).trim() === 'To-dos', 'the To-dos page’s header');   // (REG-5478, Vicky 19 Nov) the place is To-dos
  ok(await page.getByRole('button', { name: /New to-do/ }).count() > 0, 'its New to-do button');
  await go(page, `/leads/${LEAD}`);
  const leadTabs = await page.locator('[role=tablist] [role=tab], nav[aria-label] a').allInnerTexts().catch(() => []);
  ok(leadTabs.join(' ').includes('To-do'), `a lead’s To-do tab (${leadTabs.slice(0, 4).join(' · ')})`);

  console.log('Call it… — Quotations, Tasks, Tickets');
  await go(page, '/settings?section=menu');
  for (const [k, word] of [['quotes', 'quotation'], ['todo', 'task'], ['issues', 'ticket']]) {
    await page.getByTestId(`menu-more-${k}`).click(); await page.getByTestId(`menu-callit-${k}`).click();
    await page.getByTestId(`callit-${word}`).click(); await page.getByTestId('callit-save').click();
    const t = await snack(page); console.log('   snack:', t.split('|')[0].trim());
  }
  const stored = sql(`select value from settings where key='menu';`)
  ok(/"names":\{"quotes":"quotation","todo":"task","issues":"ticket"\}/.test(stored), 'stored the three words');
  await page.waitForTimeout(600);
  const rail = await railText(page); console.log('   rail', rail.join(' · '));
  ok(['Quotations', 'Tasks', 'Tickets'].every((w) => rail.some((r) => r.endsWith(w))), 'the rail says Quotations · Tasks · Tickets');
  await page.screenshot({ path: `${OUT}/11-callit.png`, fullPage: true });
  await go(page, '/quotes');
  ok((await page.locator('h1').first().innerText()).trim() === 'Quotations', 'Tools › Quotes reads Quotations');
  ok(await page.getByRole('button', { name: 'New quotation' }).count() > 0, 'its New quotation button');
  await go(page, '/tasks');
  ok((await page.locator('h1').first().innerText()).trim() === 'Tasks', 'the page reads Tasks');
  await go(page, `/leads/${LEAD}`);
  const lt = (await page.locator('body').innerText());
  ok(/\bTasks\b/.test(lt) && /\bQuotations\b/.test(lt), 'a lead’s tabs read Tasks and Quotations');
  await page.screenshot({ path: `${OUT}/12-lead-callit.png` });
  await page.keyboard.press('Meta+k'); await page.waitForTimeout(500); await page.keyboard.type('quotation'); await page.waitForTimeout(1200);
  const k = await page.locator('#gs-list').innerText().catch(() => '');
  ok(/Quotations/.test(k), '⌘K finds the place as Quotations');
  await page.keyboard.press('Escape');
  await go(page, '/leads'); await page.keyboard.press('Meta+k'); await page.waitForTimeout(600); await page.keyboard.type('to-do'); await page.waitForTimeout(1200);
  const k2 = await page.locator('#gs-list').innerText().catch(() => '');
  ok(/Tasks/.test(k2), '⌘K still finds it by the other word (to-do → Tasks)');
  await page.keyboard.press('Escape');

  console.log('Tabs per role: Designers lose a project’s Payments and a lead’s Quotations; their projects open on Schedule');   // (the standard page 2026-11-25, a deliberate change) the demo's page is OpenMaison's standard again — the Overview its default, Schedule a tab to open on
  await go(page, '/settings?section=menu');
  /* (the standard page 2026-11-25, a deliberate change) the demo's two studio settings read OpenMaison's standard — a project's page, where the lists open — and a project's Overview row is always there */
  ok(await page.getByTestId('menu-project-page').getAttribute('data-value') === 'standard' && await page.getByTestId('menu-lists-open-on').getAttribute('data-value') === 'open', 'a project’s page: OpenMaison’s standard · the lists open on the open ones (the standard page 2026-11-25, a deliberate change)');
  ok(/Overview\s*Always there/.test(await page.getByTestId('menu-tab-project-overview').innerText().catch(() => '')) && await page.getByTestId('menu-tab-project-schedule').count() === 1, 'a project’s Overview row, always there, and Schedule a tab of its own (the standard page 2026-11-25, a deliberate change)');
  await page.getByTestId('menu-tab-tick-project-money-Designer').click({ force: true }); let t = await snack(page); console.log('   snack:', t.split('|')[0].trim());
  ok(/Payments tab hidden from 4 Designers/.test(t), 'says who it touches');
  await page.getByTestId('menu-tabs-lead-fold').click();
  await page.getByTestId('menu-tab-tick-lead-quotes-Designer').click({ force: true }); t = await snack(page); console.log('   snack:', t.split('|')[0].trim());
  const sel = page.getByTestId('menu-home-Designer').locator('[data-label="A project opens on"] button, [data-label="A project opens on"] [role=combobox]').first();
  await sel.click(); await page.waitForTimeout(400);
  await page.getByRole('option', { name: 'Schedule', exact: true }).first().click();   // (the standard page 2026-11-25, a deliberate change)
  t = await snack(page); console.log('   snack:', t.split('|')[0].trim());
  ok(/Designers’ projects open on Schedule/.test(t), 'Designers’ projects open on Schedule');   // (the standard page 2026-11-25, a deliberate change)
  await page.getByTestId('menu-tab-tick-project-schedule-Designer').click({ force: true }); t = await snack(page); console.log('   snack:', t.split('|')[0].trim());   // (the standard page 2026-11-25, a deliberate change)
  ok(/open on that tab/.test(t), 'refused: untick the tab a role opens on');
  await page.screenshot({ path: `${OUT}/13-tabs-settings.png`, fullPage: true });
  ok(await page.getByTestId('menu-role-rows').count() === 1 && await page.getByTestId('may-insights').count() === 1, 'the two place rows are on Settings › Menu');
  await go(page, '/settings?section=studio');
  ok(await page.getByTestId('may-insights').count() === 0 && await page.getByTestId('may-project-workload').count() === 0, '…and no longer in Roles & access');
  ok(await page.getByTestId('menu-door-link').count() === 1, 'Roles & access has its door to Settings › Menu');

  console.log('As Germaine (Designer)');
  asMember('germaine');
  await go(page, `/projects/${PROJECT}`);
  ok(path(page) === `/projects/${PROJECT}/schedule`, `the project opens on Schedule (${path(page)})`);   // (the standard page 2026-11-25, a deliberate change)
  const strip = await page.locator('body').innerText();
  ok(!/\bPayments\b/.test(await page.locator('[role=tablist]').first().innerText().catch(() => '')), 'no Payments tab in her strip');
  await go(page, `/projects/${PROJECT}/money`);
  ok(path(page) === `/projects/${PROJECT}/schedule`, `Payments' address lands where her project opens, never a refusal (${path(page)})`);   // (the standard page 2026-11-25, a deliberate change)
  await go(page, `/projects/${PROJECT}?edit=1`);
  ok(path(page) === `/projects/${PROJECT}`, `an Overview asked for something (?edit=1) stays on the Overview (${path(page)})`);   // (the standard page 2026-11-25, a deliberate change)
  await go(page, `/projects/${PROJECT}/schedule`); await page.locator('[role=tablist] a, [role=tablist] [role=tab]').filter({ hasText: 'Overview' }).first().click(); await page.waitForTimeout(2500)
  ok(path(page) === `/projects/${PROJECT}`, `her Overview tab stays the Overview (${path(page)})`);   // (the standard page 2026-11-25, a deliberate change)
  await page.screenshot({ path: `${OUT}/14-designer-project.png` });
  await go(page, `/leads/${LEAD}`);
  const body = await page.locator('body').innerText();
  ok(!/\bQuotations\b/.test(await page.locator('[role=tablist]').first().innerText().catch(() => '')), 'no Quotations tab on her lead');
  ok(await page.locator('[data-card="quotes"]').count() === 0, 'its Quotations card is gone from the Overview');
  await page.screenshot({ path: `${OUT}/15-designer-lead.png` });
  await go(page, `/leads/${LEAD}/quotes`);
  ok(path(page) === `/leads/${LEAD}`, `a lead’s closed tab lands on the lead (${path(page)})`);

  console.log('Back to Dane: put everything back');
  asMember('dane');
  await go(page, '/settings?section=menu');
  await page.getByTestId('menu-reset').click(); await snack(page);
  const after = sql(`select value from settings where key='menu';`);
  ok(/"names":\{\}/.test(after) && /"tabs":\{"lead":\{\},"project":\{\}\}/.test(after), 'Put back OpenMaison’s menu clears words and tabs');
  // the two place rows keep the roles table — nothing there to put back
  ok(errs.length === 0, `no page errors (${errs.join('; ')})`);
  /* (the menu default 2026-11-23, a deliberate change) put back the menu it found */
  if (menu0) execSync(`sqlite3 -cmd ".timeout 30000" ${DB}`, { input: `insert into settings (key, value, updated_at) values ('menu', '${menu0.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value;` }); else sql(`delete from settings where key='menu';`); asMember('dane');
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
