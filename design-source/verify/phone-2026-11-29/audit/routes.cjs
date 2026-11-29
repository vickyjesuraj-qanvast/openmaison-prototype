const FILTER = "";
const LEAD = '1f12cbd1-b09b-47f4-89e4-454a1a5e333b', PROJECT = 'a3f655a3-c603-42b0-af12-2767a0500138', INVOICE = '471d130d-f65c-4b7f-aa53-70ee0f16eafa', PAYMENT = '901c42fb-3cb5-4664-adf1-79a32baf495d'
const QUOTE = '39e4c832-bf4a-409e-bf41-bfc8d19b4340', CONTRACT = '81463786-769d-42aa-b226-192081cfd6e6', TPL = '1e658ceb-1764-4f8f-ab5e-43523bab9dc3', VIZ = 'b46000d1-1638-4c7c-af20-bebbcc3b9744', LAYOUT = '4a0a2cd8-1a5b-4a8e-ab2d-27fcfac3556d', XRAY = '53f4f1a2-a5fa-42ba-aa6f-dde1a73af143', SIGN = '301fe7ef-3cd9-47bb-a159-daacd92d7408', CONFIRM = '06e186f7-cb3b-4518-ac6b-078c551a829d', MEETING = '19e14d1a-fae1-49b9-afe1-b0b42c4a0508'
const ROUTES = [
  // Leads · work
  '/dashboard', '/leads', '/leads?view=kanban', '/leads/imports', `/leads/${LEAD}`, ...['tasks', 'quotes', 'contracts', 'files', 'notes', 'meetings', 'questionnaire', 'activity'].map((t) => `/leads/${LEAD}/${t}`),
  '/tasks', '/tickets', '/chat', '/profile',
  // Projects
  '/projects', '/projects?view=workload', `/projects/${PROJECT}`, ...['tasks', 'compliance', 'schedule', 'updates', 'messages', 'tickets', 'questionnaire', 'choices', 'floor-plan', 'designs', 'money', 'files', 'notes', 'activity'].map((t) => `/projects/${PROJECT}/${t}`),
  `/projects/${PROJECT}/invoices/${INVOICE}`, `/projects/${PROJECT}/receipts/${PAYMENT}`, '/compliance',
  // Tools
  '/quotes', `/quotes/${QUOTE}`, `/quotes/${QUOTE}?edit=1`, `/quotes/${QUOTE}/preview`, '/contracts', `/contracts/${CONTRACT}`, `/contracts/${CONTRACT}/preview`,
  '/quote-x-ray', `/quote-x-ray/${XRAY}`, '/visualizer', `/visualizer/${VIZ}`, '/planner', `/planner/${LAYOUT}`, '/meetings', `/meetings/${MEETING}`,
  '/marketplace', '/marketplace?view=deals', '/marketplace/mkb-4101', '/market-insights', '/market-insights/mi-demo-budget-benchmark',
  // Company · Settings
  '/company/profile', '/company/members', '/company/questionnaire', '/company/integrations', '/company/materials', '/company/portal', '/company/portal/clients',
  '/company/templates/brand', '/company/templates/quotes', '/company/templates/contracts', '/company/templates/tasks', '/company/templates/terms', '/company/templates/payments', '/company/templates/schedules',
  `/templates/${TPL}`, '/company/price-book', '/company/price-book/sections', '/company/plan', '/company/plan/billing',
  ...['todo', 'money-in', 'money-out', 'vendors', 'commissions', 'accounting'].map((t) => `/company/finance/${t}`),
  ...['leads', 'projects', 'finance', 'meetings', 'health'].map((t) => `/company/reports/${t}`), '/company/reports/leads?report=sales',
  '/settings', ...['leads', 'quotes', 'projects', 'finance', 'meetings', 'notifications', 'studio'].map((s) => `/settings?section=${s}`),
  // Qanvast Ops
  '/qanvast-ops/leads', '/qanvast-ops/studios', '/qanvast-ops/hangouts', '/qanvast-ops/credits', '/qanvast-ops/reviews',
  // the client's and the public pages
  `/sign/${SIGN}`, `/confirm/${CONFIRM}`, '/my/demo-studio', '/site', '/site/pricing', '/site/try', '/sign-in', '/sign-up',
].filter((r) => !FILTER || r.includes(FILTER))

module.exports = ROUTES
