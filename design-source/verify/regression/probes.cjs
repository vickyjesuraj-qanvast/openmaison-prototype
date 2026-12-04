// id → { file (under design-source/verify), env, args, db (a prepared base in R), prep (sql file run on the copy) }
const P = {}
const add = (id, file, o = {}) => { P[id] = { file, ...o } }
// (UAT round 4 2026-11-02) a probe copied into its lane can't climb to the repo (`path.join(__dirname, '..', '..', '..')`) or reach a fixtures folder beside it
const REPO = require('path').resolve(__dirname, '../../..'), VERIFY = `${REPO}/design-source/verify`
const ROOTED = (c) => c.replace("path.join(__dirname, '..', '..', '..')", JSON.stringify(REPO))
add('fixes720', 'ai-credits/owner-fixes-2026-09-28/verify-fixes-720.cjs')
for (const r of [1, 3, 4, 5]) add(`cr-r${r}`, `ai-credits/verify-cr-r${r}.cjs`)
add('rooms-menu', 'ai-visualizer/rooms-menu/verify-rooms-menu.cjs', { env: { DESIGN: 'b46000d1-1638-4c7c-af20-bebbcc3b9744' } })
for (const n of ['client', 'sheets', 'studio']) add(`viz-${n}`, `ai-visualizer/verify-viz-${n}.cjs`)
add('overlays', 'consistency/verify-overlays.cjs')
for (const r of [1, 2, 3, 4]) add(`ct-r${r}`, `contracts-parity/verify-ct-r${r}.cjs`)
for (const n of ['files', 'galleries', 'pickers']) add(`folders-${n}`, `folders/verify-folders-${n}.cjs`)
add('ghosts-same', 'ghosts/verify-ghosts-same.cjs')
add('ghosts-same-390', 'ghosts/verify-ghosts-same.cjs', { args: ['390', '844', 'touch'] })
add('ghosts-strips', 'ghosts/verify-ghosts-strips.cjs')
add('ghosts-film', 'ghosts/verify-ghosts-film.cjs')
add('ghosts-measure', 'ghosts/verify-ghosts-measure.cjs', { args: ['/company/members', '1440', '[aria-label="Loading members"] [class*="__tRow"]', '[data-testid="member-row"]', '7'] })   // (Members calm 2026-11-22, a deliberate change) the ghost's rows are the house table's
add('search', 'global-search/verify-search.cjs')
add('insights-head', 'insights-head-2026-09-28/verify-insights-head.cjs')
add('kb-r1', 'keyboard/verify-kb-r1.cjs'); add('kb-r2', 'keyboard/verify-kb-r2.cjs')
add('pb-modal', 'price-book-modal/verify-pb-modal.cjs')
for (const r of [1, 2, 3, 4]) add(`pb-r${r}`, `price-book-parity/verify-pb-r${r}.cjs`)
for (const r of [1, 2, 3, 4, 5]) add(`qe-r${r}`, `quote-editor-parity/verify-qe-r${r}.cjs`)
add('tpl-parity', 'quote-templates-parity/verify-tpl-parity.cjs')
for (const r of [1, 2, 3]) add(`st-r${r}`, `settings-parity/verify-st-r${r}.cjs`)
add('folder-crumbs', 'thumbs-2026-09-30/verify-folder-crumbs.cjs', { args: ['$L/shots'] })
add('thumbs-rest', 'thumbs-2026-09-30/verify-thumbs-rest.cjs', { args: ['$L/shots'] })
add('dane-int', 'uat-dane-2026-10-01/INT/verify-int.cjs')
for (const p of ['P1', 'P2a', 'P2b', 'P3', 'P4', 'P5a', 'P5b', 'P6']) add(`dane-${p.toLowerCase()}`, `uat-dane-2026-10-01/${p}/verify-${p.toLowerCase()}.cjs`)
for (const r of [1, 2, 3, 4, 5]) add(`sw-r${r}`, `ui-sweep/verify-sw-r${r}.cjs`)
add('ux-p1', 'ux-build-2026-09-30/P1/verify-p1.cjs', { args: ['$DB', '$L/shots'], prep: 'seed-ux-p1.sql' })
add('ux-p2', 'ux-build-2026-09-30/P2/verify-p2.cjs', { args: ['$L/shots', '$BASE'] })
add('ux-p3', 'ux-build-2026-09-30/P3/verify-p3.cjs', { args: ['$L/shots'] })
for (const n of [4, 5, 6, 7]) add(`ux-p${n}`, `ux-build-2026-09-30/P${n}/verify-p${n}.cjs`)
add('first-run-ghosts', 'ux-build-2026-09-30/ghosts/verify-first-run-ghosts.cjs', { db: 'empty.db', env: { LEAD: '6418e858-13e3-416f-b7c1-2481d1e0ca6f' } })
add('first-run-empty', 'first-run-2026-09-30/verify-first-run.cjs', { db: 'empty.db', args: ['$L/shots', 'empty', '6418e858-13e3-416f-b7c1-2481d1e0ca6f'] })   // the lead whose files empty.sql clears
add('first-run-noleads', 'first-run-2026-09-30/verify-first-run.cjs', { db: 'noleads.db', args: ['$L/shots', 'noleads'] })
add('first-run-full', 'first-run-2026-09-30/verify-first-run.cjs', { args: ['$L/shots', 'full', 'bb054aa5-7284-492e-b232-607bd4cfb0f6'] })   // full mode wants a lead with quotes (Vivien Lee)
add('panel-order', 'view-as/verify-panel-order.cjs')
add('view-as', 'view-as/verify-view-as.cjs')
for (const r of [1, 2, 3, 4]) add(`xr-r${r}`, `x-ray-parity/verify-xr-r${r}.cjs`)
// Quotes on the move (2026-10-22): the five package probes and the pending-modules / projects probes the build touched — the pm2 shape
// (args <scratch.db> [shotDir] [base], env BASE), run on a copy of base.db like every other.
for (const k of [1, 2, 3, 4, 5]) add(`rq-k${k}`, `responsive-quotes/verify-rq-k${k}.cjs`, { args: ['$DB', '$L/shots', '$BASE'] })
for (const s of ['s02', 's04', 's10', 's43e', 's44f', 's44i', 's44o', 's44q', 's44t', 's46a', 's46b', 's46c']) add(`pm2-${s}`, `pending-modules/verify-pm2-${s}.cjs`, { args: ['$DB', '$L/shots', '$BASE'] })
add('pj-gap-d', 'projects/verify-pj-gap-d.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// Contracts on the move (2026-10-22, late): the four package probes (the rc-k5 shape) + the probes the build touched.
for (const c of [1, 2, 3, 4]) add(`rc-c${c}`, `responsive-contracts/verify-rc-c${c}.cjs`, { args: ['$DB', '$L/shots', '$BASE'] })
for (const s of ['s03', 's11', 's29', 's42b', 's44g', 's44r', 's46d']) add(`pm2-${s}`, `pending-modules/verify-pm2-${s}.cjs`, { args: ['$DB', '$L/shots', '$BASE'] })
add('pm-f', 'parity-map-build/verify-pm-f.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('pm2-s05', 'pending-modules/verify-pm2-s05.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // Leads (S05) — the stage rule REG-2655 touches
add('rl-fixes', 'responsive-leads/verify-rl-fixes.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // Leads on the move: the two blockers fixed ahead of the proposal
add('rl-l3', 'responsive-leads/verify-rl-l3.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // Leads on the move, L3: the listing and the ways a lead arrives
for (const r of [1, 5, 6]) add(`pj-r${r}`, `projects/verify-pj-r${r}.cjs`, { args: ['$DB', '$L/shots'] })   // the project Overview / Money that C4's Documents card and To collect line touch
add('pj-gap-f2', 'projects/verify-pj-gap-f2.cjs', { args: ['$DB', '$L/shots'] })
// Leads on the move, L4 (2026-10-23): the lead's tabs on a phone and a tablet — Tasks module-wide, Files camera-first, the viewer, Notes upright,
// Meetings · Questionnaire · Activity read first, the C-02 lint rule.
add('rl-l4', 'responsive-leads/verify-rl-l4.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// Leads on the move, L2 (2026-10-23, wave 2): the log sheet, the Move stage window one step per screen, Q-02 · Q-03, one snackbar at a time.
add('rl-l2', 'responsive-leads/verify-rl-l2.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('ke', 'lead-project-parity/KE/verify-ke.cjs', { args: ['$DB', '$L/shots'] })   // the lead ↔ project parity (the lead page's pieces the project reuses; the project's Tasks are the lead's)
add('pm2-s23', 'pending-modules/verify-pm2-s23.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // Meetings (the lead tab, the project, Meeting Copilot) — Leads on the move reaches its tab screens
add('pm2-s42e', 'pending-modules/verify-pm2-s42e.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the S42 fixes: a held meeting's stage offer, a project's member
add('pm2-s42g', 'pending-modules/verify-pm2-s42g.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the S42 fixes: the lead's stage moves and windows
add('pm2-s43b', 'pending-modules/verify-pm2-s43b.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // honest reads: Auto Fill from the file, the stage refusal
add('pm2-s17', 'pending-modules/verify-pm2-s17.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the ghosts stand where the page lands at 390 touch and 1440 (Settings, Company, the libraries — the folder card's touch type, Leads on the move L4)
// Tools › Floorplan to 3D Isometric (REG-2800…2804, 2026-10-23): its own page again — the tool, its sample, its doors; writes nothing
add('fp3d', 'floorplan-3d/verify-fp3d.cjs', { args: ['$L/shots'] })
// The whole-app responsiveness audit (2026-10-23 → 24, overnight): each lane's probe.
add('rwd-w5', 'responsive-all/verify-rwd-w5.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The whole-app responsiveness audit, lane W1 (2026-10-23 → 24): the house pieces, the shell and the public / account pages — its probe, and the
// account and website probes its files reach (Your profile, Join, sign-in, sign-up, the website).
add('rwd-w1', 'responsive-all/verify-rwd-w1.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
for (const s of ['s01', 's09', 's30', 's31', 's35']) add(`pm2-${s}`, `pending-modules/verify-pm2-${s}.cjs`, { args: ['$DB', '$L/shots', '$BASE'] })
// The whole-app responsiveness audit (2026-10-23), lane W4 — Company · Settings · Finance · Reports · the template editors; read-only
add('rwd-w4', 'responsive-all/verify-rwd-w4.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The whole-app responsiveness audit, lane W2 (2026-10-23, his "overall responsiveness audit … based on your recommendations"): Leads and the
// day's work on a phone held sideways, a meeting's phone foot, /tasks' chips, the presses under a finger, a Hangout's By designer table
add('rwd-w2', 'responsive-all/verify-rwd-w2.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('pm2-s27', 'pending-modules/verify-pm2-s27.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // Hangouts + the public profiles (S27) — W2 reaches its pages (components/hangouts); it was not listed
// The whole-app responsiveness audit (2026-10-23), lane W3 — Projects · the client portal · the client's money links
add('rwd-w3', 'responsive-all/verify-rwd-w3.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The whole-app responsiveness audit (2026-10-23), lane W6 — the closing lane: the hand-offs, the load order, the desk
add('rwd-w6', 'responsive-all/verify-rwd-w6.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The held calls (2026-10-24, his "fix all of it"), lane C1 — Leads, the house pieces, the website, Qanvast Ops: B-06 · Won's split · K-9…K-12 ·
// W2-06 · W2-13 · W1-20, each as the rule it keeps (puts back the default template's schedule and any composer draft it writes)
add('rwd-c1', 'responsive-all/verify-rwd-c1.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The held calls (2026-10-24, his "fix all of it"), lane C2 — Projects, the client portal, Company, Settings: the Schedule upright, a report's
// photo, the Floor plan's toolbar at 374, the portal's row fades, the floor-plan papers in the paper viewer, StatTiles at 320, Used by, the two pairs, K-10 on a project's page
add('rwd-c2', 'responsive-all/verify-rwd-c2.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// Activity by date (2026-10-24, lane A — his "group the activities by date and add type icons for the ones we have (Tasks · Files · Notes · Stage)"):
// the house timeline by day with a type glyph on every row — a lead's and a project's Activity, the quote's trail, the Overview card; reads only
add('rwd-a', 'responsive-all/verify-rwd-a.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('pj-gap-c', 'projects/verify-pj-gap-c.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the schedule's asks, outside people (their badge on a phone's task card — REG-2926)
// The Dashboard redesigned (2026-10-26), lane D3 — the grid's five cards (Your day · Pipeline · Projects · Team · On site) and P-14's Coming up; the
// pm2 probes whose Dashboard assertions it moved to the new cards (S22's MY TASKS / Coming up / Workload / Site updates, S45B's Contractors
// tile; S42A's two moved checks run from its own folder — its REPO is three levels up, so the harness's copy can't run it)
add('dash-d3', 'dashboard-2026-10-26/verify-dash-d3.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
for (const s of ['s22', 's45b']) add(`pm2-${s}`, `pending-modules/verify-pm2-${s}.cjs`, { args: ['$DB', '$L/shots', '$BASE'] })
// The Dashboard redesigned (2026-10-26), lane D5 — P-13 "one fact, one number" and P-14's bugs across the modules the Dashboard reads: its probe, and
// the probes its files reach that had no line yet (the bell and Your notifications, Messages' reads, Studio health, Maison AI's D-11, Sales ·
// Response time, the schedule's bell, Money in's and money out's Needs you rows, the outbox).
add('dash-d5', 'dashboard-2026-10-26/verify-dash-d5.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
for (const s of ['s18', 's26', 's39', 's45a']) add(`pm2-${s}`, `pending-modules/verify-pm2-${s}.cjs`, { args: ['$DB', '$L/shots', '$BASE'] })
for (const id of ['pj-r2', 'pj-gap-b']) add(id, `projects/verify-${id}.cjs`, { args: ['$DB', '$L/shots'] })
for (const id of ['pm-a', 'pm-g']) add(id, `parity-map-build/verify-${id}.cjs`, { args: ['$DB', '$L/shots'] })
// The Dashboard redesigned (2026-10-26), lane D2 — Needs you as one ranked inbox: every project's rows, the new signals, the verbs in place with
// Undo, the Review pane, Not today, the chips, the ring from the records, You're all caught up, the keys, by role and at every width (puts back
// every table it touches by primary key)
add('dash-d2', 'dashboard-2026-10-26/verify-dash-d2.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The Dashboard redesigned (2026-10-26), lane D4 — Maison AI docked: the field at the page's foot, its suggestions by rule, short answers above it
// and long ones in the pane, the answer cards (the sheet everywhere else too), Remind with its receipt and Undo, Stop · Retry, ⌘J, the phone's
// accessory and its ✦, the sheet and the keyboard, each role's suggestions (puts back the reminders, the Recent questions and the meeting it seeds)
add('dash-d4', 'dashboard-2026-10-26/verify-dash-d4.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The Dashboard redesigned (2026-10-26), lane D1 — the frame, Since you were last here, Pulse, Studio / Mine, hiding a card, every role's page,
// every width, the ghost, the first answer
add('dash-d1', 'dashboard-2026-10-26/verify-dash-d1.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The Dashboard redesigned (2026-10-26), the closing pass — probes the round reached that had no line yet (a probe not registered hides a
// regression — the 2026-10-24 lesson): Listed on Qanvast, Who sees costs, Qanvast Ops › Lead credits and Reviews, one signed-in member per
// browser (its greeting read from the page's title now), the money desk's and the client-loop parity rounds. S42A and S42D run directly only —
// their REPO resolves three levels up from the harness's copy (node design-source/verify/pending-modules/verify-pm2-s42a.cjs <db> <shots> <base>).
for (const s of ['s37', 's41b1', 's41b5', 's43a']) add(`pm2-${s}`, `pending-modules/verify-pm2-${s}.cjs`, { args: ['$DB', '$L/shots', '$BASE'] })
for (const id of ['pm-e', 'pm-h']) add(id, `parity-map-build/verify-${id}.cjs`, { args: ['$DB', '$L/shots'] })
// The studios' UAT, rows 246–655, round 1 — Quotes (2026-11-01): QP1 the Items table's print (photos, rooms first, the Summary, the grand total's
// band, (cont'd), a struck line's number) · QP2 the other blocks (Paid lines, the bank's one line, the colour band and gaps, kit fills, masked NRIC,
// the signed date, signature heights, fields as chips, Find a part) · QS2 the lists' downloads, closed client links, the signing record folded,
// comments → tasks, personal Price book items, ⌘K's words
add('uq-qp1', 'uat-655/verify-uq-qp1.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('uq-qp2', 'uat-655/verify-uq-qp2.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('uq-qs2', 'uat-655/verify-uq-qs2.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('uq-r8', 'uat-655/verify-uq-r8.cjs', { args: ['$DB', '$L/shots'] })   // (UAT round 2026-11-01, wave A — R8: the client signs first, the studio countersigns)
add('uq-qs1', 'uat-655/verify-uq-qs1.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // QS1: payment asks and picks while locked, the schedule by amount, the numbering pattern, a new line's quantity
add('uq-r7', 'uat-655/verify-uq-r7.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // R7 (wave A, item 7): who approves a quote — the other member on the lead, a pick, alone with its warning — and the checks at Send
add('uq-f', 'uat-655/verify-uq-f.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // F (wave A, the first wave's five answers): A package, every counted line in its section's sum, the view-only link closes, the signing record after the signatures, the Second accent
add('uq-r5', 'uat-655/verify-uq-r5.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // R5 (wave A, item 5): revision marks — Words · Revision numbers · One colour, the Revision column and its filter, R1 for v2
add('uq-r6', 'uat-655/verify-uq-r6.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // R6 (wave A, item 6): what the client sees vs internal, Client qty, tints, markup that behaves
add('uq-print', 'uat-655/verify-uq-print.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the wave A landing's bug fix (REG-4030): a print keeps the desk's layout — the client's quote pages and the Preview print no blank pages
add('uq-b34', 'uat-655/verify-uq-b34.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // B34 (wave B, items 3 · 4): a line that holds lines — build-ups (parts in the table, "from parts", row 419) and sub-lines (priced, unnumbered under the line); needs migration 0119
add('uq-b2', 'uat-655/verify-uq-b2.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // B2 (wave B, item 2): the home's areas, kept on the lead — Home & areas after General info, "=" in a Qty cell, drafts follow with Undo, the lead's read-only rooms; seeds Vivien Lee's rooms itself when the base has none (R192); needs migration 0119
add('uq-land3', 'uat-655/verify-uq-land3.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the wave B landing: where B34 meets B2 — a part or a built-up line whose quantity follows the areas, a linked sub-line, Used by, the phone's part sheet, the client pages, the Price book, a revision; seeds R192's rooms itself when the base has none
add('uq-c', 'uat-655/verify-uq-c.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // C (wave C, item 1): two grades on one quote — the studio's rule, Offer two grades, the grid's and the print's two columns, two totals, the client's pick on /confirm, Mark as confirmed asks which grade; seeds R193's records itself when the base has none; needs migration 0120
// Two probes no lane had registered (the wave B landing, 2026-11-02 — a probe not registered hides a regression): S45C (drag-fill continues a
// series, Marketing refused inside every remaining action — it reads the build's server-reference manifest) and S12 (the Price book's leftovers)
add('pm2-s45c', 'pending-modules/verify-pm2-s45c.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('pm2-s12', 'pending-modules/verify-pm2-s12.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The studios' UAT, round 2 — Leads & tasks (2026-11-02) · LA, the contact log and reading pictures: a screenshot read into the log (the window's
// box, Notes, the phone's log sheet, ⌘V), an enquiry's picture or PDF into Add lead and Import, no log in the future (pickers and the server),
// "Notes & logs" as a link with the house LeaveGuard, the Won split's total red off 100%
add('ul-la', 'uat-655/verify-ul-la.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The studios' UAT round 2, Leads & tasks (2026-11-02), package LB: the listing's backlog filter and bulk park with one Undo (row 458), the Tasks
// popover's tick that toggles with Undo (388 · 389), the lead's brief that says only what is on record (436), Tasks that read again when you
// come back (631 · 365). Its own probe leads and tasks, put back in `finally`.
add('ul-lb', 'uat-655/verify-ul-lb.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// Projects (and Finance) on the move (2026-11-02), PK1 — the house pieces (rows 604 · 627 · 628, P-1): the Maison AI button that moves to either edge
// and hides for the session, never at rest on a control under a finger, a worded tick's place under a finger, the house Row's opt-in phoneFold
// (env REF=<the base build on the same data> adds the desk's 1440 · 1025 pixel comparison; without it the desk checks still run)
add('rp-pk1', 'responsive-projects/verify-rp-pk1.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// Projects (and Finance) on the move (2026-11-02), PK2 — the project page's frame, the Overview and the listing (rows 604 · 627, P-1): the header's
// action only on its own view on a phone, one "View: X ▾" pill for 3+ views, Create in ⋮ under a finger to 1024, the upright Overview's phone
// column, no site bar on Messages, one verb a Needs row, the phone card's where-it-stands line + WhatsApp, the tablet table's five columns with
// ⋮ frozen, the summary as chips, contractors as words (env REF=<the base build on the same data> adds the 1440 · 1025 pixel comparison)
add('rp-pk2', 'responsive-projects/verify-rp-pk2.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The studios' UAT round 2026-11-02, Leads & tasks — LC: the studio's property types (655), every active member By member (473), Reports › Leads'
// Custom range and Filters (597 · 608), the quieter email defaults (606 + 336); it reads the build's server-reference manifest and runs its pure
// rules (ul-lc-pure.mts) through tsx
add('ul-lc', 'uat-655/verify-ul-lc.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// Projects (and Finance) on the move (2026-11-02), PK3 — the Schedule (the Gantt), the floor plan and conversations (rows 604 · 627, P-1): the rows on
// one scale with a pinned ruler and today's line once, Mark done as the row's verb, the done ones folded, a phone's one-line summary; a phone held
// sideways on the rows, a tablet held sideways opening on them with Rows · Timeline; the floor plan read first with Mark up's frame; a conversation
// the screen's height (env REF=<the base build on the same data> adds the desk's 1440 · 1025 pixel comparison)
add('rp-pk3', 'responsive-projects/verify-rp-pk3.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// Projects (and Finance) on the move (2026-11-02), PK4 — money on the move (rows 604 · 627, P-1): a Payments Needs row keeps one verb on a phone
// (PM-25, the blocker), Finance's phone card on every money list (Payments, Costs, VOs, Needs your attention), a touch tablet's own sets with the
// verb frozen at the right, the proof as Take a photo · Choose a file, the invoice sheet's foot as its next step, the paper's meta in one column
// (env REF=<the base build on the same data> adds the desk's 1440 · 1025 pixel comparison; it confirms a payment from its row and undoes it)
add('rp-pk4', 'responsive-projects/verify-rp-pk4.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The quote template editor's Items pane in Vicky's words (Wave 0 question V1, REG-4400…4408): Sub-totals as one choice, Optional items as three
// picture choices, the Optional price card only with In the table; one pick = one undo step, Reset + Undo, the drawer, a touch tablet (BASE / OUT from run.cjs)
add('v1-items-pane', 'template-items-pane-2026-11-02/verify-v1-items-pane.cjs')
// The studios' UAT rows 246–655, round 4 — the remaining modules (2026-11-02): each package's own probe, then the area probes its rows touch
// that were never registered (the stale labels they carried fixed, marked in place)
add('ur-pj', 'uat-655/verify-ur-pj.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // PJ: By site's columns, a registration on record, VOs on the plan (0121's project_milestones.variation_id)
add('ur-fn', 'uat-655/verify-ur-fn.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // FN: a goodwill discount, a bill checked by the project's person in charge, Vendors explained (0121's supplier_bills.check_*)
add('ur-sh', 'uat-655/verify-ur-sh.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // SH: offline, Floorplan to 3D's colours / labels / door, Maison AI's moodboard
add('ur-cc', 'uat-655/verify-ur-cc.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // CC: what the client sees in Files, What we read, one person in several studios
add('pj-gap-e', 'projects/verify-pj-gap-e.cjs', { args: ['$DB', '$L/shots'], patch: ROOTED })   // Files (uploads now ask who sees it; six starter folders)
add('pj-gap-i', 'projects/verify-pj-gap-i.cjs', { args: ['$DB', '$L/shots'] })   // compliance, the Navigator, workload, the AI draft
add('pj-gap-f1', 'projects/verify-pj-gap-f1.cjs', { args: ['$DB', '$L/shots'], patch: ROOTED })   // money out
for (const m of ['b', 'c', 'd']) add(`pm-${m}`, `parity-map-build/verify-pm-${m}.cjs`, { args: ['$DB', '$L/shots'] })   // Finance's parity map rows
for (const s of ['s06', 's07']) add(`pm2-${s}`, `pending-modules/verify-pm2-${s}.cjs`, { args: ['$DB', '$L/shots', '$BASE'] })
add('pm2-s20', 'pending-modules/verify-pm2-s20.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: (c) => c.replace("path.join(__dirname, 'pm2-s20', 'fixtures')", JSON.stringify(`${VERIFY}/pending-modules/pm2-s20/fixtures`)) })   // repeating expenses · overpayments · HEIC uploads
add('ks', 'simplify-projects-finance/verify-ks.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // Projects & Finance, simplified
add('us-sl', 'uat-655/verify-us-sl.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the simplify pass 2026-11-02, SL: the leads listing's six columns, "+ Add task" on the row you're on, a saved set kept, the ghost
add('us-sq', 'uat-655/verify-us-sq.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the simplify pass (2026-11-02) SQ: a quote with lines opens on Items, General info and Home & areas folded to a line each (REG-4560…4564)
// The simplify pass (2026-11-02) — SC: Projects › Workload › Contractors grouped by state, a contractor one line that opens (Urban Home's C-2)
add('us-sc', 'uat-655/verify-us-sc.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The pending pass (2026-11-03), PP — the client's floor plan read first on a phone (B-P1) and the sample rooms in all 25 looks (B-T1)
add('up-pp', 'uat-655/verify-up-pp.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The pending pass (2026-11-03) — PL: the New brief's figures from the studio's decided leads, Use the quieter defaults, a registration's certificate (0122), the stand-in words
add('up-pl', 'uat-655/verify-up-pl.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The pending pass (2026-11-03) — PQ: one dialog for a graded mark, Built from n parts, the editor's lint, the papers at A4, the Price book's path words
add('up-pq', 'uat-655/verify-up-pq.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED })
// The pending pass (2026-11-03) — PH: the Maison AI button's stay on keyboard focus, offline-aware inline errors, the money tables' frozen shadow,
// the project's views that don't fit, a photo run's "Who sees it" (+ up-ph-pure.mts: every "try again" string, online letter for letter)
add('up-ph', 'uat-655/verify-up-ph.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// The pending calls build (2026-11-03) — his 98 picks "As recommended", the 58 Build cards (pending-proposal-2026-11-03/items/*.json):
// QE the Items table and the editor · QP the print, templates, the brand kit · QA approval, client links, downloads, Excel, the Price book ·
// PX projects, money, contracts · SX the shell, Settings, Company, the website · LD leads, Activity, the demo's past record (R198), furniture ·
// RO a studio's own roles. A probe that climbs to the repo from its own folder (`path.resolve(__dirname, '../../..')`) is pointed at the checkout.
const ROOTED_R = (c) => c.replace("path.resolve(__dirname, '../../..')", JSON.stringify(REPO))
add('pc-qe', 'pending-calls/verify-pc-qe.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
add('pc-qp', 'pending-calls/verify-pc-qp.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
add('pc-qa', 'pending-calls/verify-pc-qa.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
add('pc-px', 'pending-calls/verify-pc-px.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
add('pc-sx', 'pending-calls/verify-pc-sx.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
add('pc-ld', 'pending-calls/verify-pc-ld.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R, timeout: 1500 })
add('pc-ro', 'pending-calls/verify-pc-ro.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// The Cut 3 follow-ups (2026-11-03) — his 49 answers "As recommended"; the 11 that build: FA quotes · money · contracts · a milestone's task (+ R199),
// FB Company · Settings · the website, FC the project-team and Client payments rows of a studio's own roles through the one resolver
add('pc-fa', 'pending-calls/verify-pc-fa.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
add('pc-fb', 'pending-calls/verify-pc-fb.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
add('pc-fc', 'pending-calls/verify-pc-fc.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (lead stages 2026-11-04 — REG-4990…5032) a studio's own lead stages between the seven: Settings, the window, the listing, the lead page, the readers
add('stg', 'lead-stages-2026-11-04/verify-stg.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (sub-categories 2026-11-04 — REG-5060…) a trade's sub-categories (Settings › Trades), the item's Sub-category reading them, Suggest sub-categories
// from the Price book's bulk bar with its review, the refusals, R200's records, 390 / 768 touch
add('sub', 'price-book-subcategories-2026-11-04/verify-sub.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (SN — Yash's section-note design INV-115, built in 2.0 on Vicky's word, 2026-11-05 — REG-5082…) the Section note's Use the trade’s note and Clear,
// the mark beside a section's name with its tooltip, the save / clear snackbars with Undo, the words by template, a signed quote's rest, 390 / 768 / 1024 touch
add('sn', 'section-note-2026-11-05/verify-sn.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (Yash's designs 2026-11-05 — REG-5100…) the audit's B1 · B2 · B13 · B14 · B15 · B16 and found on the way #1: the header's Saving… / Not saved — retrying,
// Archive in the ⋮, Open P-… beside the locked entity, General info in the Confirmed / Signed lock (and the server's refusal), the Preview in its own
// window, a version kept at the first send (0124), a trade rename / merge leaving a signed quote's lines; 390 / 768 touch
add('rbh', 'yash-rb-2026-11-05/verify-rbh.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (RBI1 — Yash's trade-bucket designs INV-110 · 114 · 116 · 121, built in 2.0 on Vicky's word, 2026-11-05 — REG-5140…) the trade bucket's ⋮, a lump sum
// for a trade, Rename trade with its merge, Add trade also for the studio, Move to a trade or a room, Omit / Restore on a VO line, a locked quote's rests
// and the server's refusals, a Designer, 390 / 768 / 1024 touch
add('rbi1', 'yash-rb-2026-11-05/verify-rbi1.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (RBI2 — Yash's Items-table designs INV-112 · 119 · 120 · 122 · 123, built in 2.0 on Vicky's word, 2026-11-05 — REG-5180…) where a line came from (0125)
// and the Source column, the line's drawer at the desk with its Price book block (Unlink · Update this line · Save), items without a price with Previous /
// Next and the Subtotal's note, a range across columns (⌘C · ⌘D · its corner · Esc), Remove all items with Undo, a signed quote's rests and the server's
// refusals, 390 / 768 / 1024 touch — needs migration 0125
add('rbi2', 'yash-rb-2026-11-05/verify-rbi2.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (Cut 8 · K3 — Yash's INV-111 volume tiers, the c2 answer A, built on Vicky's word, 2026-11-05 — REG-5300…) the Price book item's Volume tiers (the
// dialog, its checks, History, the server's rules, Duplicate, Bring back), a linked line's quantity onto a tier (Tier price, the snackbar's Undo, Own
// price, Use the tier price, Update this line), the home's areas, a signed quote's rest, a member who doesn't see costs, 390 / 768 touch, R201 — needs 0126
add('k3', 'cut8-2026-11-05/verify-k3.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (Cut 8 · K1 — Yash's three conditions and the answers around them, built on Vicky's word, 2026-11-05 — REG-5230…) a refused save says "Not saved —
// <the rule>", keeps what was typed and is never retried (General info, an Items cell, Terms; every editor save answers { error } for a quote gone,
// archived or out of reach), a long trade name renames within its own length (the quote and Settings), Update this line for a member who doesn't see
// costs carries no cost or markup anywhere, a signed quote's payment schedule locked, Quote approved with Undo, Archive in Delete's place on signed /
// confirmed quotes, Issued by's This quote only · Switch all, the hold line on a touch tablet; 390 / 1024 touch
add('k1', 'cut8-2026-11-05/verify-k1.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (Cut 8 · K2 — Yash's INV-118 · INV-122 · INV-105 on the Cut 7 page, built on Vicky's word, 2026-11-05 — REG-5270…) the Items sorted as a view (View by ›
// Sort by ›, the chip, nothing reorders while sorted, the held order while typing, the paper never sorts), a block pasted onto a range of its shape
// written in place (+ Undo, the skips said), costs that look like line totals (the note, Maison AI, Fix line-total costs, Divide by quantity, Undo, a
// member who doesn't see costs), 390 / 768 touch; + k2-pure.mts through tsx
add('k2', 'cut8-2026-11-05/verify-k2.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (Cut 9 · Lane M — Dane's Measurements questions, Vicky's "all as recommended", 2026-11-07, REG-5350…) a warning at Send for lines that follow a room on typical
// measurements (the approval dialog and bar, the phone's sheet, the Preview, Before it goes, Send together, a contract's Send, the Dashboard), the dismissed note back for a
// new typical room alone (+ the old stored format), "Ground floor", a room's first wall exclusion said in its one snackbar (REG-5340's rule kept), names to pick for a new room,
// the hint under the table, the kept figures said at the desk, a measure that isn't an exclusion (restores REG-3954), the lead's rooms line; 390 / 768 touch; + m-pure.mts through tsx
add('m', 'cut9-2026-11-07/verify-m.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (Cut 9 · lane A — G1, 1.0's `9dd03a16d`, 2026-11-07 — REG-5420…) an approver opens what waits on them: with Who sees leads on Assigned, a backup approver, a manager or a named peer reads the quote
// (the editor as a viewer, its Preview, its Approvals row, the Dashboard, the badge) while it waits, and answers it; every other write refuses by hand; they lose it the moment it stops (the notice, Undo);
// every approval bell row followed never 404s; a named reviewer and a named confirmer answer in the pane; a countersign skips a preparer off the lead; 390 / 768 touch
add('c9a', 'cut9-2026-11-07/verify-a.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (Cut 9 · lane G — what 1.0 landed since the last sweep, 2026-11-07 — REG-5390…) a line with no quantity prints no price (1.0's 04e01dea9 · 5e1f11ead), type the Total and the Profit (26ac2fb6d ·
// 386f3fa28), the Optional column as its own figure (65331c41c · 84c2e2ca6, column optional_minor, migration 0128), a no-charge line's Profit is −cost (2678f344e), Sort by Trade under View by: Trade, a
// continuation page's plain column names (445fd91d4 · 048cf7c61); 390 / 768 / 1024 touch; A4 from /quote/<token> and Preview; + g-pure.mts through tsx
add('g', 'cut9-2026-11-07/verify-g.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (Cut 9 · Lane Q — Cut 8's three found items + the colours that drew nothing, on Vicky's "all as recommended", 2026-11-07 — REG-5370…) the Status columns hold their longest word
// (quotes, contracts, Finance, a project's Payments, the Price book, the sheets; 1440 · 1280 · 1024 and 768 touch), a drag-fill writes into parts (part → part, line → part, part → line,
// across a section; the line's roll-up; a built-up line skipped and said; tiers; one Undo; Cmd+D and a series; Set a value; a no-cost member), the house sample without costs on
// every reader (HTML + RSC), the colours draw, the lint's unknown-token rule
add('q', 'cut9-2026-11-07/verify-q.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (Cut 9 · Lane Q) three older probes the colours touch that were never registered: a ticket flagged to the Owner, a 3D layout read only (twice)
add('pj-gap-h', 'projects/verify-pj-gap-h.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('pj-gap-j', 'projects/verify-pj-gap-j.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('pm2-s15', 'pending-modules/verify-pm2-s15.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
// (round 6 · fix10, item 8 — Yash's rule, Vicky's go, 2026-11-12 — REG-5442…5448) a deleted project keeps its money and documents on its client's portal:
// the line, the tabs, every section it leaves going home, Payments and I have paid, Files and the file route, the bell, the no-login invoice / receipt links,
// one number holding a live and a closed home, Restore; 1440 and 390 touch; + pd-pure.mts through tsx (puts back what it seeds on P-2026-005)
// (2026-11-13, Vicky's "do everything as per Yash" — REG-5452…5456) no shared file stays, a confirmed pick's receipt does; the studio's bell, Files eye and
// Client access panel on a deleted project (Aisha Rahman's P-2026-003 put in the trash, Tan Wei Ling's direct one)
add('pd', 'portal-deleted-2026-11-12/verify-pd.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })
// (the menu, 2026-11-19 — REG-5460…5481) Settings › Menu and the rail it drives (26); Call it…, tabs per role, the moved rows, the To-do words (27);
// the logo opens the role's home page (4)
add('menu', 'menu-2026-11-19/verify-menu.cjs')
add('menu2', 'menu-2026-11-19/verify-menu-2.cjs')
add('logo', 'menu-2026-11-19/verify-logo.cjs')
// (To-dos round 2, 2026-11-20) the list · the Kanban · the read-first panel · your usual to-dos
add('td-a', 'todos-2026-11-20/verify-td-a.cjs', { args: ['$BASE', '$DB', '$L/shots'] })
add('td-b', 'todos-2026-11-20/verify-td-b.cjs', { args: ['$BASE', '$DB', '$L/shots'] })
add('td-c', 'todos-2026-11-20/verify-td-c.cjs', { args: ['$DB', '$L/shots', '$BASE'] })
add('td-d', 'todos-2026-11-20/verify-td-d.cjs', { args: ['$BASE', '$DB', '$L/shots'] })
// The to-do consistency round (2026-11-20 night — his "make sure all the task related are absolutely consistent across the prototype"): P1 the to-do
// template editor as to-do rows + its panel, the gallery, Choose / Save as a template, one Undo after applying (D1), whose usual set (D4) · P2 the
// Open to-dos card's line and groups, the milestone panel's to-dos opening the to-do's own panel, the project Overview in place, the Mark done
// sheet's count · P3 one look for proposed to-dos, the listing popover's words, A13 · P4 Your day / ⌘K / the bell's due words, Your day in place.
for (const n of [1, 2, 3, 4]) add(`tc-p${n}`, `todos-consistency-2026-11-20/verify-tc-p${n}.cjs`, { args: ['$PORT', '$DB', '$L/shots'] })
// The calm Leads listing (2026-11-21 — the Calm screens round, the Leads listing first): with a mouse the tick boxes, the stage chevron, the sort arrows,
// the to-do box, "+ Add a to-do" and the person-plus beside avatars wait for the pointer (rest · hover · focus · a picker open · one selected); "· late"
// in red words; Last contact "Mon 16 Nov · 11:30 AM" / Today / Yesterday (+ cl-pure.mts through tsx); Next follow-up in the due words; the ghost; 768 /
// 1024 touch and 390 unchanged; no sideways scroll at 1280 / 1440; the Calm count as Germaine and Dane
add('cl', 'calm-leads-2026-11-21/verify-cl.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The calm project (2026-11-21 — the Calm screens round for a project, Urban Home's screen 6): the Schedule's To-dos column, a milestone's photos,
// the payment marks off the Schedule, a quieter toolbar and rows; the Overview's brief without a Needs row's step, one verb a Needs row, this
// year's dates without their year — as Germaine (Designer) on Benjamin Han's project, 1440 · 1280 · 1024 · 390
add('cp', 'calm-project-2026-11-21/verify-cp.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The calm lead Overview (2026-11-21 — Vicky: "go with your recommendations and land them"; the Urban Home report's "5 · A lead's Overview"): a
// refused Convert to Project waits in the page ⋮ with its reason, an empty Overview card is one line, the brief's tag in words, this year's dates
// without their year (the Overview, Activity's days and sentences, the quote's trail), Lead stages' chevrons and the Members ⋮ wait for the
// pointer (a lead and a project) — as Germaine (Designer) on Kelvin Goh, Serena Koh and Benjamin Han's project, 1440 · 1280 · 1024 touch · 390
add('cd', 'calm-lead-2026-11-21/verify-cd.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The calm Quotes list (2026-11-21 — Vicky: "Go for dashboard and quotes"): on Tools › Quotes and a lead's Quotes tab at a desk with a mouse the tick
// boxes, the status's chevron, the follow-up add and the sort arrows wait for the pointer (its hover, keyboard focus, a picker open, a selection),
// the client in ink, this year's dates without their year; touch unchanged; the ghost in step; the Calm count — as Germaine (Designer) and Dane (Owner)
add('cq', 'calm-quotes-2026-11-21/verify-cq.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The calm Dashboard (2026-11-21 — Vicky: "Go for dashboard and quotes"; Urban Home's U-47 "move here, move there"): Arrange cards from the page's ⋮
// (the bar, Reset + Undo, Done, a grip on every card), a drag within a column and across, kept per member on the record and in the loader's ghost, the
// card ⋮'s Move up · Move down · Move to the other column with Undo, the keyboard grip, a phone's one column, the Needs rows' grey tiles — as Dane
// and Germaine, 1440 · 1024 · 390 (puts back every member's page)
add('cdash', 'calm-dashboard-2026-11-21/verify-cdash.cjs', { args: ['$PORT', '$DB', '$L/shots'], patch: ROOTED_R })
// Urban Home's sheet (2026-11-21 — Vicky: "go with your recommendations and build them and make sure nothing breaks"): UHD-135 a line's words run
// across its empty price cells (the Items block's option, off by default — unset / off the very page as before); UHD-154 a top section's one picture
// from its ⋮ (Add · Change · Remove, Undo), printed beside its lines (the template's Beside · Off and width), on /confirm at a desk and a phone, the
// editor's phone cards; UHD-060 the phone's log sheet offers the Move stage window's Suggested to-dos when its log moves the lead; schedule
// templates in days — 1440 and 390
add('uhs', 'urban-home-sheet-2026-11-21/verify-uhs.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The calm lists (2026-11-21 — Vicky: "go with your recommendations and build them and make sure nothing breaks"): Tools › Quotes and Tools › Contracts
// name each row by its client (the Client column off by default, still in Column settings), the Contracts lists' chevron, sort arrows and client
// link wait for the pointer, every core table's ⋮ on keyboard focus only, a touch tablet's Leads and Quotes dates in the desk's words and whole, and
// the lead Overview's ghost drawing its brief's Show more and its to-do rows per lead (the cold loader, the reveal, the page) — 1440 · 1024 / 768 touch · 390
add('clist', 'calm-lists-2026-11-21/verify-clist.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The bug-hunt over 19–21 Nov's builds (2026-11-21), fix lane FX2 — R2's findings: no lead's ghost seed on a shell page and only its own on a lead's
// (and a client-side visit's loader still in shape), a Hangout's "See them in Leads" on that Hangout's leads, Since under Just me and First response's
// members on the leads they count, Tools › Quotes' title at 768 / 820 touch, no open lead → All leads, the Quotes / Contracts rows' spoken names, a
// project's Open to-dos ghost, a two-grade Total's names whole — 1440 · 1024 / 820 / 768 touch · 390 (puts back what it writes)
add('bh-fx2', 'bughunt-2026-11-21/verify-fx2.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The bug-hunt over 19–21 Nov's builds (2026-11-21), fix lane FX3 (reviewer R3): the Dashboard's moves when saves fail (the kept order, the house
// words, offline) and a move's Undo withdrawn by the next one; Settings › Menu's server holds Marketing to the pages it opens; a client who isn't
// signed in sees a quote's pictures from the lead's files (/confirm, /quote, the phone); the Schedule's milestone photos under a finger; the 320 Needs rows
add('bh-fx3', 'bughunt-2026-11-21/verify-fx3.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The bug-hunt over 19–21 Nov's builds (2026-11-21 — Vicky: "go through all the builds that we did and fix bugs and production ready") · lane FX1,
// the to-dos work: the in-place panel's role reach and its Open in To-dos, Your day after a reopen, the Kanban's Undo, a fold's ticks, the chips'
// counts, Who sees leads on the templates page and the attach list, the template rules on Save as a template, the tag / to-do / template actions'
// refusals in words, the usual set's Undo and marks, the editor's Due focus and 60-to-do cap, the picker's named-apart records (+ fx1-pure.mts)
add('bh-fx1', 'bughunt-2026-11-21/verify-fx1.cjs', { args: ['$PORT', '$DB', '$L/shots'], patch: ROOTED_R })
// The bug-hunt over 19–21 Nov's builds (2026-11-21), fix lane FX4 — the earlier lanes' recommended leftovers: row tools outside the table core on
// keyboard focus only (Items · Measurements · Schedule · Dashboard · Visualizer · the to-do template editor), a project's ghost seed from its own
// layout (and its loader's Open to-dos), a two-grade Total's names whole, the Hangout line's words, the Undo snackbar while arranging, /confirm's
// files as the files, a read-only milestone's to-do ring, Save as a template's Existing list by the template rule (puts back what it writes)
add('bh-fx4', 'bughunt-2026-11-21/verify-fx4.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
/* the bug-hunt's last two leftovers (FX4's questions 1 · 2): the Kanban card's and Choose a template's row tools on keyboard focus only, the Hangout sentences (REG-5892 · REG-5893) */
add('bh-fx5', 'bughunt-2026-11-21/verify-fx5.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// Round 6 (2026-11-22) · lane A — Settings › Studio notifications' "What reaches email and WhatsApp" (Reminders only · What OpenMaison suggests ·
// Your own choice): the switches follow with Undo, a hand switch is Your own choice, a Designer reads it and the server refuses her, the cards stack
// at 390 / 768, the ghost, ⌘K, and a new studio (through the sign-up) starts on Reminders only (+ r6a-pure.mts; puts back what it writes)
add('r6a', 'round6-2026-11-22/verify-r6a.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// Round 6 (2026-11-22 — Vicky: "go with your recommendations"), lane T: Projects › Timeline — every project on one time scale (Urban Home's U-35 ·
// U-37): the view switch, the rows in the list's order, the bars with their contractors, today's line, the clash line from the records (one rule with
// Workload › Contractors), a bar's press and Back, the ghost, Germaine and a Designer without the contractors' workload, 1024 · 768 · 390 · 320,
// ⌘K; + r6t-pure.mts (puts back what it writes)
add('r6t', 'round6-2026-11-22/verify-r6t.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
/* round 6 (2026-11-22), lane H — one drag for the boards: the Leads and To-dos Kanbans and the Dashboard's Arrange cards on the house hook
   (components/om/use-lift-drag.ts), and its follow-ups — the Leads board's release settles back, the snap rests under a lift, reduced motion
   settles at once, one page mark, one edge speed, a late release after Escape presses nothing; puts back what it writes (REG-5970…5979) */
add('r6h', 'round6-2026-11-22/verify-r6h.cjs', { args: ['$PORT', '$DB', '$L/shots'], patch: ROOTED_R })
// Round 6 (2026-11-22), lane F — the held small ones (Vicky: "go with your recommendations"): the Quotes table's mark under its status held upright (768 ·
// 820 · a phone sideways), the bell's Due rows in the to-dos' words, faces in the Leads listing's to-do popover, the Section picture width's line, the
// Hangout ghosts in their pages' words (How it went's line; a homeowner's own page, its 720 column order-proof), repair R80 in days on a scratch copy
// of the run's database (puts back what it writes)
add('r6f', 'round6-2026-11-22/verify-r6f.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// Members calm (2026-11-22 — Vicky: "this members page looks soo overwhelming … Fix this as well"): Company › Members as the house list and edit
// panel — the page at rest per role, the row's tools, the member's panel and its every control (put back), Deactivate · Undo, invited and
// deactivated, Column settings, the doors (`?open=` · `?new=1`), the widths and the ghost
add('mb', 'members-calm-2026-11-22/verify-mb.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The to-do doors (2026-11-23 — REG-6100…6109; Vicky: "yes go ahead and build it"): for to-dos only, a door stays open when the person can reach the
// to-do some other way — on Urban Home's set-up (a project's To-dos · Client · Design hidden from Designers, the To-dos place kept, projects opening
// on Schedule) Germaine's Schedule keeps its to-dos column, the bell / ⌘K / the Overview card / a closed To-dos address open the to-do on the To-dos
// place, a new to-do notifies her; Client and Design keep the 19 Nov rule; Dane and OpenMaison's menu unchanged (+ td-door-pure.mts; puts back
// what it writes)
add('td-door', 'todo-doors-2026-11-23/verify-td-door.cjs', { args: ['$PORT', '$DB', '$L/shots'], patch: ROOTED })
// The menu default (2026-11-23 — Vicky: "let our old menu be for the new studio by default" · "let the quotes be inside the tool … change the Tools
// to Apps"): a studio with no saved menu on the old rail (Dane and Germaine, the order, no lines, the Dashboard from the first day and as home,
// Quotes in Apps, Contractors off), Urban Home Design on the Leads-first menu (R202's — the demo's until the studio switch 2026-11-24), "Apps" on the rail, the panel and a crumb, ⌘K still
// finding "tools", the phone's dock for both menus, Settings › Menu and its ghost (puts back what it writes; REG-6110…)
add('menu-default', 'menu-default-2026-11-23/verify-menu-default.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the studio switch 2026-11-24 — lane PU, REG-6220…) Urban Home Design, the prototype's second studio: made beside the demo (scripts/make-personas.ts),
// switched from the studio block's menu per browser (two browsers at once), its own sign-in address, Germaine's menu and tabs there, Reminders only,
// the demo on OpenMaison's menu, Reset putting both back (puts back what it writes)
add('pu', 'studio-switch-2026-11-24/verify-pu.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// Leads and Projects open on All (2026-11-24 — round 9, lane PL, P16 · P17; Vicky: "go with your recommendations and build it"): both listings land
// on All with the open ones first, a quiet divider row ("Completed · n" · "Won, on hold and lost · n"), then the closed ones; a head's sort sorts
// everything together and the divider goes; `?scope=open` still lists only open ones; the menus' first row is All; the Kanban unchanged; the
// phone's cards and the touch tablets' tables show the divider; the ghosts' pills and the Projects ghost's divider row (changes nothing in the DB)
add('pl', 'lists-all-2026-11-24/verify-pl.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The project page — what the Overview said, in its own tab (2026-11-24, lane PC — Vicky: "go with your recommendations and build it", P1 · P10 ·
// P11 · P12's moved items · P13 · P14 · P15): Maison AI's one line on the Schedule (an offer, never a row's fact), the summary's progress line,
// Needs your attention on the Schedule (each ask once, Approve in place with Undo), Before work starts while set up, the hold said in the summary
// (never "On track"), the closing words, With {client} on Updates, the "Show: All ▾" pill, Payments' contract line, Design's top (puts back
// every table)
add('pc9', 'project-tabs-2026-11-24/verify-pc9.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the project page 2026-11-24, lane PG — Vicky: "go with your recommendations and build it") no Overview (a project opens on Schedule, Accounting
// on Payments), five tabs, Schedule's three views, the header's phone, the tab row's three popups (Client details · Notes & logs · Activity) and
// /notes · /activity opening them, the strip's words, a count's words, the grouped ⋮, Settings › Menu's project rows, Urban Home's ticks, 390 · 768
// · 1024 · 1280, the loader and the reveal (puts back what it writes; REG-6130…)
add('pg', 'project-page-2026-11-24/verify-pg.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The consistency round (2026-11-25, lane F1 — Vicky: "fix all of them without any issues"): the project page's frame and the record pages' shared
// parts — one door a screen (the header's step steps back where its row carries the verb), one count set (a view counts the rows its top lists),
// the open group's badge steps back, the tab row's Notes & logs counts nothing (its popup's title the total), "Client details", sheets held
// sideways, no lit note at rest, the view switch's one home, the title owns its line, Client details' 44s and the owner once, Stage ▾'s ticks, the
// lead's strip words and Edit details, Maison AI's list, and Urban Home's Designer (A2-05 · A2-07 · A2-24 · A2-02) (writes only is_you, put back)
add('cf1', 'consistency-2026-11-25/verify-cf1.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The consistency round (2026-11-25, lane L — Vicky: "fix all of them without any issues"): the calm rest once in the table core (Projects' tools
// wait, To-dos' DUE DATE arrow), Finance › To do's ⋮ / New in the header / chips left / All without its count / Reports outlined, Apps › Contracts'
// header New and selection column, Quotes' "+" and the parked pair over its own band, Issues on All issues with the pill, Members' pill left, the
// Projects listing's pill count, capped reasons and dates, one "Added" rule, the Timeline's caption head and studio day, Workload once, a tab's New
// to-do at the right end, Urban Home Design's Designer's For door and no Templates door (REG-6340…6377)
add('cl10', 'consistency-2026-11-25/verify-cl10.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// The consistency round (2026-11-25 — lane W, words, dates and the lead's own pages; Vicky: "fix all of them without any issues"): no this-year year
// and no weekday comma on Notes, Meetings, Activity, Files, the lead's cards, the Kanban's hold line and the Dashboard; the To-dos' Late group; the
// Dashboard's "See all" and Late tab; "Time to first contact"; the "Issues" folder; a project's Files toolbar as the lead's; the lead's empty
// Quotes / Contracts outlined + copy; Next follow-up in the to-dos' words; a won lead's brief; Deal score resting on a project (puts back every table)
add('cw', 'consistency-2026-11-25/verify-cw.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the consistency round 2026-11-25, lane S — Vicky: "fix all of them without any issues … and also check the default studio vs Urban Home studio
// views") the shell, the menu and the two studios: the menu's gate words, a door only where it opens, G then … and ⌘K by the role, Your commission,
// the bell's fold, the phone's dock / More / studio mark, Apps' Quotes tile, "Viewing as" only for View as, the paper's name, /my/demo-studio, Urban
// Home's sign-in, the Studio plan group, the menu opening the place (puts back the sessions, sends and notices it makes; REG-6380…)
add('cs', 'consistency-2026-11-25/verify-cs.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the consistency round 2026-11-25 — lane F2) the project's tab bodies: the Schedule's summary says its headline once, Payments' Needs card is the
// tops' with one verb a row, band verbs as text, empty states outlined, one filter grammar, row tools on the pointer, ink bands and names, Rows ·
// Bars, the ruler's labels apart, the studio day, dates without this year's year, "late", "—" (read-only; puts the signed-in member back)
add('cf2', 'consistency-2026-11-25/verify-cf2.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the standard page 2026-11-25 — Vicky's pick "Demo back to earlier", and his five additions the same day) a project's page and where the lists open
// are studio settings: the demo's standard (the Overview, seven tabs, Open ones) and Urban Home Design's Schedule first (six tabs, the To-dos modal,
// All); the client's name opens Client details, Activity in the ⋮, the phone chip — both studios (puts back the menu and the signed-in member)
add('std', 'standard-page-2026-11-25/verify-std.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (Overdue again 2026-11-25, REG-6511 — Vicky: "it can be overdue itself", "Everywhere") every page that says a thing is past its due — To-dos,
// a lead's To-dos and Overview, Leads (list and Kanban), the Schedule on both studios, Projects (list, Timeline, Workload), the Dashboard, the bell,
// Payments, Finance, Reports › To collect — at 1440 · 1280 · 1024 and 768 touch · 390 · 320: "overdue" shows whole, no sideways scroll, and nothing
// open reads "late" (read-only)
add('od', 'overdue-2026-11-25/shots-od.cjs', { args: ['$PORT', '$L/shots'], timeout: 1500 })
// (Vicky's pending calls 2026-11-25 — lane A: R10-1 "Chips on every list", R10-6 · R10-3 · R10-26 "as recommended") a state is the outlined DS Tag on
// the Leads listing (and its phone card), Apps › Quotes and Contracts, Meeting Copilot — in each kind's tone, whole in its column; "On hold" wherever
// the stored "On Hold" is shown; one number tile (the Projects listing's white bordered tile, Reports' too); every table with parked row actions ends
// its rows on the sticky band (puts back the quote's and the contract's status it moves for the widest words)
add('pc12-a', 'pending-calls-2026-11-25/verify-pc12-a.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (Vicky's pending calls 2026-11-25 — lane B, round 12) R10-7 one clock for "today": at 22:30 in India (the probe restarts `next start` on its own
// port with the clock moved, TZ=Asia/Kolkata, and the browser's clock moved too) the To-dos groups, a due chip, the add row's Today, a lead's Open
// to-dos and the bell name the studio's day; OD-8 a row inside Overdue says its day alone (red, "overdue" still heard); R10-2 "Title · n" on the
// group / column / card heads and the Needs chips (puts back every to-do it makes)
add('pc12-b', 'pending-calls-2026-11-25/verify-pc12-b.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (Vicky's pending calls 2026-11-25 — round 12, lane C: "answered everything check do it accordingly") the Schedule row back to two lines with a 380
// milestone column; "Days overdue" in Reports › Finance and the Dashboard; a milestone not started wears an outlined clock (desk, 390, Timeline,
// portal); Activity follows the project's reach on both pages; a money row held upright carries its amount on the title's line; the Notes & logs
// popup's code gone; Ask for a review recorded and said; Create schedule the one filled button on a project being set up (puts back the menu, the
// signed-in member, the review asks, the portal sign-in)
add('pc12-c', 'pending-calls-2026-11-25/verify-pc12-c.cjs', { args: ['$PORT', '$DB', '$L/shots'], patch: ROOTED })   // ROOTED: its STD-8 step reads the repo's files
// (Vicky's pending calls 2026-11-25 — round 12, lane D, REG-6600…6603) Settings › Menu's Apps row and its tools still open; one studio mark (the
// brand kit's) in the rail, on the phone and the portal, both studios; the Dashboard's greeting without the figure; the Since door's exact moment
add('pc12-d', 'pending-calls-2026-11-25/verify-pc12-d.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (Vicky's fixes 2026-11-26 — round 13, lane E: "fix these", round 12 lane B's Needs Vicky 1–4) one clock: every time printed, picked and stamped on
// the studio's (Singapore) clock, as every day already is — at 22:30 and again at 10:00 in India (its own `next start`, TZ=Asia/Kolkata, both clocks
// moved) a call logged at 22:00 in India reads Singapore's 12:30 AM with Singapore's day in Notes & logs, Activity, the listing's Last contact; a
// to-do due then in the To-dos list, the bell and Your day; a date-only due keeps its date; the picker's "Today · 11:00 PM" is 23:00 in Singapore;
// the add row's Today is the studio's next hour; + fx13-e-pure.mts under four machine zones (puts back every row it adds)
add('fx13-e', 'fixes-2026-11-26/verify-fx13-e.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (Vicky's fixes 2026-11-26 — round 13, lane F, REG-6660…6689) every band table fits its frame at 1440 with its default columns (the rest in Column
// settings), the ghosts' band shadow only below that width; the report tiles at their old height (StatTile size="compact"); a studio's long stage
// whole in its chip; the stage chip on the Kanban's heads, its touch card and the lead's and project's header Stage button
add('fx13-f', 'fixes-2026-11-26/verify-fx13-f.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
add('fx13-g', 'fixes-2026-11-26/verify-fx13-g.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (Vicky's fixes 2026-11-26, round 13 lane G) the greeting's two lines, Since in the studio's words, the logo cropped
add('r206', 'fixes-2026-11-26/verify-r206.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (round 13's follow-up 2026-11-26, R206) the demo's moments on the studio's clock — the day as seeded, Response time, the phone ghost of Your day
// (the Projects polish 2026-11-26 — round 14, lane P) the view switch in each view's toolbar row, the listing fitting every desk width, the house
// band drawing nothing at rest, Workload's switch in its row, the phone listing's one toolbar row, the Overview's wrapping captions and one client door
add('pp14', 'projects-polish-2026-11-26/verify-pp14.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the Projects polish 2026-11-26, round 14 lane S) the Schedule's ruler (the month it opens inside, month starts, no this-year year) and legend, the
// panel's neutral ⋮ and asks, New milestone, Share's Not now, Create schedule's row, Compliance's pill row, a project's to-dos at 1280 (Tags rests,
// `deskHiddenBelow`), the to-dos modal's foot, 14 under a finger, the Timeline's head words, Workload › Contractors in ink
add('ps14', 'projects-polish-2026-11-26/verify-ps14.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the Projects polish 2026-11-26 — round 14, lane M, REG-6780…6801) a project's Payments: the standard page's title, every money list's Next step column
// fitted to its value (quiet head where no verb rests), facts that wrap, record numbers whole, the tile's contract line once, the 40 group head, no
// this-year year in a panel, the invoice panel's two-step foot, a ⋮'s verb once, the split's milestone, one-line total rules, Collected's title, the
// papers' bar on a phone, the views fitting 1280, the contract line's Change and capitals, the money dialogs on a phone (read-only)
add('pm14', 'projects-polish-2026-11-26/verify-pm14.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the Projects polish 2026-11-26 — round 14, lane C, REG-6820…) one toolbar grammar on a project's Client · Design · Files & notes views (the Show /
// Grouped by pill in the toolbar, the row ending with its "+ New … ▾"; a lead keeps its mocked order), Meetings' to-dos as rows of its Show pill, a
// chip for every kind in Notes & logs and a meeting log's pane that adds to its row, the project's meetings table fitting with nothing cut, touch and
// phone sizes, the house field in the issue and write-up dialogs (writes nothing)
add('pc14', 'projects-polish-2026-11-26/verify-pc14.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (round 15 2026-11-27 — lane A, Vicky: "go ahead with as you recommend" on round 14's calls) a phone's Mark done where the desk ticks (call 8), the
// hold's reason once a card (10), the client's name as words on the standard Overview with Client details in the ⋮ (11), the project Overview's one
// card column at 1025–1365 (12), a range across a year with its year once (14), a phone's Details only when it adds (15); read-only
add('c15a', 'calls-2026-11-27/verify-c15a.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (round 15 2026-11-27 — lane B, round 14's calls 9 · 13 · 17 · 18 · 21 "as you recommend") a lead's tabs end with "+ New … ▾" as a project's views;
// a money Needs row's title without its own sum; Meeting Copilot fitting a desk (Deal score rests, Members below 1366); the mark-up frame's zoom bar
// under the plan on a phone (the studio's and the portal's); Finance's own lists with near days and whole record numbers (puts back what visits stamp)
add('c15b', 'calls-2026-11-27/verify-c15b.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the studio knobs 2026-11-27 — lane KP, the plan's calls 1 · 3 · 5 · 6 · 7 "All as recommended") the knob console on Qanvast Ops › Studios (every knob
// with its standard, a pick writes the studio's row with Undo, the server's refusals), Settings › Menu (a project's page read only, the lists' knob),
// Urban Home Design's values after a restore and repair R207 on an older file (scratch copies), a new studio like Demo (through the sign-up), a
// Designer's menu in both studios, Issues opening where the lists open, every width (puts back what it writes; kn-kp-r207.mts runs the rule)
add('kn-kp', 'knobs-2026-11-27/verify-kn-kp.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the studio knobs 2026-11-27 — lane KB, Vicky's calls 8 · 9 · 10 · 11 "All as recommended") To-dos' four knobs, unset = OpenMaison's standard and
// set = the studio's own, on the To-dos place, a lead's tab and a project's: the opening group and the due chips, a Designer's opening scope,
// where All · Leads · Projects lives, Creator and Status at rest, a member's own choice over the knob, the tables fitting 1440 and 1280, the ghost
// as the page (writes the studio's `knobs` row and puts it back)
add('kn-kb', 'knobs-2026-11-27/verify-kn-kb.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the studio knobs 2026-11-27 — lane KC, calls 13 · 16 "All as recommended") Apps › Quotes and Contracts lead with the title again for every studio,
// the Client column at rest, the ⋮ still opening the lead, fitting 1440 with no band at rest in both studios, the ghosts matching at 1440 and 390;
// `leads.suggest_todos_after_log`: unset, a phone's / upright tablet's log and the desk's Met save move at once — set, Suggested to-dos first; the
// desk's Contacted save offers them in both (writes the `knobs` row for its run and puts back what it found, and every lead table it moved)
add('kn-kc', 'knobs-2026-11-27/verify-kn-kc.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the studio knobs 2026-11-27 — lane KD, calls 14 · 15) the Schedule's two knobs: unset = the standard (payment words, diamonds, Next payment and the
// legend's sentence; no To-dos column), `hidden` / `beside` = Urban Home's; the rows on a phone and an upright tablet; Schedule first's door to the
// To-dos window with the column off; the ghost against the page in the four combinations (writes each studio's `knobs` row and puts it back)
add('kn-kd', 'knobs-2026-11-27/verify-kn-kd.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (REG-7083 · 7085, Vicky 2026-11-27) a project header's phone chip holds Copy and WhatsApp inside its stroke, 20 tall, the ghost's width; touch
// targets meet without overlapping; both studios, every width (writes nothing)
add('phone-chip', 'phone-chip-2026-11-27/verify-phone-chip.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (REG-7084 · 7085, Vicky 2026-11-27; the knob retired 2026-11-28, REG-7194 — every studio now) the knob `menu.studio_menu`: Demo keeps Company and Marketplace on the rail; Urban Home has them in the studio
// menu above Settings (Company's panel from the block, the phone's You sheet, Settings › Menu's group, the console's row); their pages open (puts
// back the member it switches)
add('studio-menu', 'studio-menu-2026-11-27/verify-studio-menu.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
add('os-m', 'one-settings-2026-11-27/verify-os-m.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (One Settings 2026-11-27, lane M — REG-7109) the menu: Finance · Reports · Settings, the door, Urban Home's knob, the phone, keys, reach
// (One Settings 2026-11-27 — lane F, REG-7115…) the frame: Settings' list beside every row (Company's pages and Settings' modules), its search, the
// phone's list page, Related, crumbs, ⌘K's lines, Finance's ⋮, the ghosts — both studios, Owner · Designer · Marketing · Accounting (puts back the
// member it switches and the Client portal's preview sessions its visits open)
add('os-f', 'one-settings-2026-11-27/verify-os-f.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (One Settings 2026-11-27 — lane D, REG-7150…7155, Vicky's mark C12) the doors from where you work: one settings row a ⋮, one name (Lead · Quote ·
// Project settings), where it sits, nothing else moved, its landing with from and Back, every role in both studios, 1440 · 390 and the project's
// ⋮ at every width (puts back the member it switches)
add('os-d', 'one-settings-2026-11-27/verify-os-d.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
add('os-l', 'one-settings-2026-11-27/verify-os-l.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (One Settings landing 2026-11-28 — REG-7173) the review's fixes: tab titles, Templates' count per role, Reports off a Designer's rail and gated, Settings' search finds Reports, the ⓘ, the phone's list
add('os-tip', 'one-settings-2026-11-27/verify-os-tip.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (One Settings landing 2026-11-28 — REG-7173) Settings › Menu's ⓘ: one line inside the window at 1440 and 1280, both studios
add('os-fx', 'one-settings-2026-11-27/verify-os-fx.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (One Settings 2026-11-28 — REG-7182…7184) fx13-f option 1: Settings' tables rest their lowest columns beside the list; the bank's tools line (sw-r4)
add('os-open', 'one-settings-2026-11-27/verify-os-open.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (One Settings follow-ups 2026-11-28 — REG-7186 · 7187) Members rests Projects while a row's verb shows; Quote rules in the studio's word
add('sm2', 'studio-menu-2026-11-28/verify-sm2.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (the studio menu 2026-11-28 — REG-7194…7198) Marketplace · Reports · Settings in every studio's studio menu, off the rail; Settings › Menu's group and line; the long tooltip wraps; a project's ⋮ › Project rules; View as never crosses studios (puts back each studio's member)
add('ph-a', 'phone-2026-11-29/verify-ph-a.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (the phone pass 2026-11-29, lane A — REG-7200…7210) the shell and the house pieces on a phone: the avatar, the strips' veils and calm scroll, the rails' masks, a page's declared foot (the button rides above, tucks; the snackbar; the clearance), the headers' one line, the dock and More, the site footer, 320 · 844 × 390 · 768 touch, 1440 untouched — both studios (writes nothing)
// (the phone pass 2026-11-29 — lane B, REG-7260…7275) leads, to-dos, the Dashboard, meetings, chat, Import history, Qanvast Ops on a phone: one row of
// chrome, the card's ⋮ at its corner, the desk's controls reachable (the card's ⋮, Group by, Google Drive, Select all), the declared feet; 320 ·
// 844×390 · 768 · 1440 · 1280; both studios (puts back the member it switches and every Dashboard visit mark)
add('ph-b', 'phone-2026-11-29/verify-ph-b.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
add('ph-c', 'phone-2026-11-29/verify-ph-c.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (the phone pass 2026-11-29, lane C — REG-7320…7334) projects, Finance, Reports, Compliance, the paper pages and the composer on a phone: one row of chrome, a card's ⋮ in its head, the ← on a paper page, the range pill, 320/844 gates, the desk unchanged
add('ph-d', 'phone-2026-11-29/verify-ph-d.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (the phone pass 2026-11-29 — lane D, REG-7380…7404) Settings, Company pages, templates and the Apps tools on a phone: the module heads' fold and chip row, card ⋮ in the corner, the definitions' cards, one-row bars, one-line headers (⋮ holds the rest), the paper viewer, the 320 gate; 1440 unchanged (writes nothing)
add('ph-e', 'phone-2026-11-29/verify-ph-e.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (the phone pass's five calls, Vicky 2026-12-01 — REG-7815…7819) the Leads Stage head in the journey's order (desk + a phone's Sort by), Reviews' one Ask door, a phone's view pill without "View:", a touch tablet's foot that ends the page lifts nothing, 44 presses on four links; both studios where the page differs
add('nt1', 'notifications-1to1-2026-11-30/verify-nt1.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (Studio notifications as 1.0 has it, 2026-11-30 — REG-7443…7452) one row per area, Reminders first; the quiet start; a row's switch sets its area; Edit wording; Your clients compact; a Designer reads it; Urban Home, phone, 320 (puts the rules back)
add('sd-q', 'sales-demo-2026-11-30/verify-sd-q.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (the sales demo 2026-11-30, lane Q — REG-7480…) quotes, contracts, signing and X-Ray: a Signed quote never back to Draft, the link icon only copies, a draft contract first, with GST, qty × rate by the template, the discount's amount, Draft with Maison AI by the home's size, one filled button, With client, the sample quote, credit prices and ledger, demo words
add('sd-p', 'sales-demo-2026-11-30/verify-sd-p.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (the sales demo 2026-11-30, lane P — REG-7530…) projects, portal, Finance, Reports, Meetings, the Dashboard: one to-collect, Esc, on hold, the sample conversation, the portal's folded marks
add('sd-l', 'sales-demo-2026-11-30/verify-sd-l.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
add('sd-s', 'sales-demo-2026-11-30/verify-sd-s.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (the sales demo 2026-11-30 — lane S, REG-7630…7689) a studio that isn't a Qanvast partner, the demo's quiet words and Reset, Settings' folds, the record that isn't there, no repeated picture, the favicon routes
// (the sales demo, round 16, lane D — 2026-11-30) the demo data reads as a studio's: the first screen's figures, Benjamin's record, no real brand or placeholder, the thin lists, the studio's face, the presenter's files (reads only)
add('sd-d', 'sales-demo-2026-11-30/verify-sd-d.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (the sales demo, round 17, lane A — 2026-12-01) leads: a touch tablet's table without Members, a ⋮ never purple, returnLead refuses, a Won upload signs the sent quote, Studios is the operator's, Hangouts reads
add('sd2-a', 'sales-demo-2026-11-30/verify-sd2-a.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
add('sd2-b', 'sales-demo-2026-11-30/verify-sd2-b.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (the sales demo, round 17, lane B — 2026-12-01) money words, the receipt's credit note, Maison AI's sum, a waiting bill's reason, a variation order's door, a possessive, sentence case
add('sd2-d', 'sales-demo-2026-11-30/verify-sd2-d.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (the sales demo 2026-12-01, round 17 lane D — REG-7890…) the demo data, wave 2: the quotes the studio waits on sent last week, stale waiting records settled, Serena Koh's signed files, members' full names, no real brand in the demo's words
add('rsb', 'rail-studio-block-2026-12-03/verify-rsb.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (REG-7952, 2026-12-03) the rail's studio block draws its dot, the Viewing as face and its focus ring whole
// (round 18, lane W — 2026-12-03) the Leads page's end on a touch tablet holds one clearance under the review line; no real brand in the sample quote, the Visualizer's catalogue, the blog and the presenter's files
add('r18-w', 'uh-r18/verify-r18-w.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
add('viz-note-walls', 'ai-visualizer/verify-viz-note-walls.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (round 18 lane V — REG-7970) a wall-colour note paints the painted walls, a timber or stone wall keeps its finish unless named; credits as before
// (round 18, lane F — 2026-12-03, REG-7980…7986) a studio that isn't a Qanvast partner reads no "Qanvast"; a suggested to-do's day in words; the next project number; the Visualizer's example note; no Gush, no Houzz
add('r18-f', 'uh-r18/verify-r18-f.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
add('r19-a', 'uh-r19/verify-r19-a.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (round 19 lane A — REG-8010…) the house pieces: scroll edges, end room, sheets that follow the finger, Back, snackbar swipe, finger hold, keyboard inset, sideways phone, z order

// (round 19, lane B — 2026-12-03, REG-8070…8105) a variation order straight from a signed quote (Dyel's path, end to end), a declined order, the approval mark as Dane and as Sarah, the approver's touch foot, 44 targets, the bare Items ⋮, and the small ones
add('r19-b', 'uh-r19/verify-r19-b.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (round 19, lane D — 2026-12-03, REG-8130…8189) Leads · To-dos · Meetings · Chat: the needs strip, the Overview that follows its stage, one Move stage window at every width, linked meeting lines, one popover at a time, a name as typed
add('r19-d', 'uh-r19/verify-r19-d.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (round 19, lane E — 2026-12-03, REG-8190…8206) the shell, the bell and the Dashboard: the bell as a full-height rail panel, one approvals count, the studio menu by frequency, home doors, the Dashboard's one number per fact
add('r19-e', 'uh-r19/verify-r19-e.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
// (round 19, lane F — 2026-12-03, REG-8250…8309) Projects, the client portal and the design apps: money said as the card says it, approvals with the one mark, the phone card and the sideways phone, ghosts that are the page, a calm timeline, the portal's snapshot named · Messages on its dock, 44 targets, the touch pick on Floorplan to 3D, a Designer's closed Payments
add('r19-f', 'uh-r19/verify-r19-f.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
add('r19-g', 'uh-r19/verify-r19-g.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (round 19 lane G — REG-8310…8369) Settings · Templates · Finance: the Settings head, count badges, ApprovalMark, open-first Finance, the library editors' frame, Urban Home's own facts
// (round 19, lane H2 — 2026-12-03, REG-8400…8429) wave 1's house pieces adopted across the sales, document and shell screens: one end room, tables on the scroll edges, a spent snackbar cleared, a board lifted on a 500 ms hold, the bell without the shortcuts note on touch, the quote editor's state said once, the Price book approval's Undo.
add('r19-h1', 'uh-r19/verify-r19-h1.cjs', { args: ['$PORT', '$DB', '$L/shots'], patch: (c) => c.replace("require('./h1-overlays.cjs')", JSON.stringify(`${VERIFY}/uh-r19/h1-overlays.cjs`).replace(/^/, 'require(').concat(')')) })
add('r19-h2', 'uh-r19/verify-r19-h2.cjs', { args: ['$PORT', '$DB', '$L/shots'] })
add('r19-m', 'uh-r19/verify-r19-m.cjs', { args: ['$PORT', '$DB', '$L/shots'] })   // (round 19 lane M — REG-8430…8449) the mop-up: stat tile figures at one height, the Maison AI button's tuck counts a figure, Project info without Stage, Activity money as a card's, the sideways ghost's classes once, a sideways phone pins only the tab strip
module.exports = P
