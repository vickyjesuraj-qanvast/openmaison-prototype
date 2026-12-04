// Round 19, lane H1 — the overlays that moved onto the house Dialog: how to open each one, and how to shoot its states (open · the scrolled
// middle · the end). Shared by the probe (verify-r19-h1.cjs) and the before / after shooting. Ids are stable; urls come from the records.
const LEAD = (db) => db.lead
const kb = (key) => (p) => p.locator(`[data-kb="${key}"]`).first().click()
module.exports.OVERLAYS = [
  // 1 · the filter modals
  { id: 'filters-leads', group: 1, url: () => '/leads', open: kb('filters'), tabs: true },
  { id: 'filters-tasks', group: 1, url: (d) => `/leads/${d.lead}/tasks`, open: kb('filters'), tabs: true },
  { id: 'filters-quotes', group: 1, url: (d) => `/leads/${d.lead}/quotes`, open: kb('filters'), tabs: true },
  { id: 'filters-contracts', group: 1, url: (d) => `/leads/${d.lead}/contracts`, open: kb('filters'), tabs: true },
  { id: 'filters-files', group: 1, url: (d) => `/leads/${d.lead}/files`, tabs: true, open: async (p, w) => {
    // on a phone the Files toolbar keeps its Filters in the tab's ⋮
    if (await p.locator('[data-kb="filters"]').count()) return p.locator('[data-kb="filters"]').first().click()
    await p.locator('button[aria-label^="More"], button[aria-label="Files menu"], button[aria-label*="more" i]').last().click()
    await p.getByRole('menuitem', { name: /Filters/ }).first().click()
  } },
  { id: 'filters-projects', group: 1, url: () => '/projects', open: kb('filters'), tabs: true },
  { id: 'filters-tickets', group: 1, url: () => '/tickets', open: kb('filters'), tabs: true },
  // 2 · the Deleted sheets (the third, deleted-contracts-sheet, was the model)
  { id: 'deleted-leads', group: 2, url: () => '/leads?view=table', open: async (p) => { await p.getByRole('button', { name: 'More options' }).first().click(); await p.getByRole('menuitem', { name: /Deleted leads/i }).click() } },
  { id: 'deleted-files', group: 2, url: (d) => `/leads/${d.lead}/files`, open: async (p) => { await p.getByRole('button', { name: 'More options' }).last().click(); await p.getByRole('menuitem', { name: /Deleted files/i }).click() } },
  { id: 'deleted-library', group: 2, url: () => '/company/templates/tasks', open: async (p) => { await p.getByRole('button', { name: 'More options', exact: true }).last().click(); await p.getByRole('menuitem', { name: /^Deleted/i }).first().click() } },
  // 3 · the small dialogs
  { id: 'move-dialog', group: 3, noHeadShadow: true, url: (d) => `/leads/${d.lead}/files`, open: async (p) => { await p.getByRole('button', { name: /^Actions for Floor plan/ }).first().click(); await p.getByRole('menuitem', { name: /^Move/ }).first().click() } },
  { id: 'template-choose', group: 3, url: (d) => `/leads/${d.lead}/tasks`, open: async (p) => { await p.locator('[data-kb="create"]').first().click(); await p.getByRole('menuitem', { name: /From a template/ }).click() } },
  { id: 'attach-files', group: 3, url: (d) => `/leads/${d.lead}/notes`, open: async (p) => { await p.locator('[data-kb="create"]').first().click(); await p.getByRole('menuitem', { name: /^Note/ }).click(); await p.waitForTimeout(600); await p.getByRole('button', { name: /Attach file/ }).first().click() } },
  { id: 'return-details', group: 3, url: (d) => `/leads/${d.returned}`, open: async (p) => { await p.locator('[data-card="lead-returned"] button:visible', { hasText: /View Details/ }).first().click() } },
  // 4 · the wizards and forms
  { id: 'lead-form', group: 4, url: () => '/leads', open: async (p) => { await p.getByRole('button', { name: /New lead/ }).first().click(); await p.getByRole('menuitem', { name: /Type in a lead/ }).click() } },
  { id: 'import-wizard', group: 4, noHeadShadow: true, url: () => '/leads', open: async (p) => { await p.getByRole('button', { name: /New lead/ }).first().click(); await p.getByRole('menuitem', { name: /Import a file/ }).click() } },
  { id: 'review-sheet', group: 4, url: () => '/leads', open: async (p) => { await p.getByRole('button', { name: /To review/ }).first().click() } },
  { id: 'create-quote', group: 4, url: () => '/quotes', open: kb('create') },
  { id: 'return-wizard', group: 4, url: (d) => `/leads/${d.qanvast}`, open: async (p) => { await p.getByRole('button', { name: 'More options' }).first().click(); await p.getByRole('menuitem', { name: /Return to Qanvast/ }).click() } },
  { id: 'move-stage', group: 4, tol: 0.003, screenAt: ['390', '844x390', '1024t'], url: (d) => `/leads/${d.lead}`, open: async (p) => { await p.getByRole('button', { name: /^Move to/ }).first().click() } },
]
module.exports.LEAD = LEAD
