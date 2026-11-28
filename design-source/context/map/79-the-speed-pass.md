# The speed pass — measured; two read savings tried and withdrawn on the regression's findings; four unused files removed (REG-7174 · 7175 · 7181, 2026-11-28, uncommitted)

Vicky, 28 Nov ~01:00: "entire prototype feels very slow … cleanup all the unnecessary code that we built so far and also please make sure we
don't [lose] anything while just cleaning up the production ready code" — then "on everything green then only commit, push to both the branches
at the end." Built overnight in the worktree `op-perf-base` (main 50add267 + every round's uncommitted work as of 03:40), landed into main
uncommitted. Its code was withdrawn (below), so what it leaves is the measurements, the findings and the list for Vicky.

**How it was measured.** A fresh base (migrate + restore) on test ports, never local.db or :3000; 24 pages (Dashboard, Leads, a lead and three of
its tabs, Projects, a project and its Schedule, Quotes, a quote, Contracts, a contract, To-dos, Finance, Settings, Templates, Chat, Meetings,
Issues, a 404, Visualizer, X-Ray, Qanvast Ops › Studios) on `next dev` (what Vicky runs) and `next start`; warm loads best of 3 (dev) and of 5
(production); statements per page from drizzle's own log; CPU profiles of the Dashboard and To-dos on both servers. Numbers in
`design-source/verify/speed-2026-11-28/`.

**What it found.**
- **Dev is 4–5× production.** Warm, production answers most pages in ~0.1 s (Dashboard 0.61 s, To-dos 0.56 s); dev in ~0.3–0.6 s (Dashboard
  1.80 s, To-dos 2.17 s), and the first visit of a page compiles it (Dashboard 7.8 s, Finance 5 s, most 1–3 s; Turbopack keeps it after).
- **Nearly half of dev's server time is React's own dev instrumentation**: it takes a stack trace for every promise a Server Component awaits
  (`async_hooks` `init` + `collectStackTracePrivate` in Next's `app-page-turbo.runtime.dev.js` — 8.4 s of 21 s profiled). It is unconditional in
  React's dev build; `next dev --disable-source-maps` changed nothing (measured). Its cost grows with every query, so fewer queries is the lever.
- **The pages asked the same questions hundreds of times.** A 404 — the shell alone — ran 391 statements; Leads 426; a project 752; To-dos 3,030;
  the Dashboard 3,119, only 1,392 of them distinct: the `studio` setting 124 times, the viewer's three reads (members · lead visibility · cost
  visibility) 73 times, the brand kit 39. In production the database layer was ~¾ of the busy time (drizzle building the SQL, libSQL running it).

**Two read savings — both tried, both withdrawn the same night on the regression's findings. No code of the speed pass ships.**
- **REG-7174 — a request-wide read memory** in `lib/db/local-file.ts` (inside one request a SELECT already asked of a local file answered
  with its first answer, any write forgetting them all). With REG-7175 every production page was 12–32% sooner (Dashboard 0.42 s, To-dos
  0.38 s) and the Dashboard asked 1,400 statements instead of 3,119. It broke bh-fx1 (R1-2): a to-do ticked on Your day left the card instead
  of staying ticked — red with it alone, green on the same build without it; a timestamped trace showed every read after the tick was fresh, so
  the cause was not pinned.
- **REG-7175 — React `cache` on the hot readers** (`viewerOfMember`, `fetchStudio`, `fetchTrades`, `fetchQuoteRules`,
  `fetchLeadVisibility`, `fetchCostVisibility`, `fetchBrand`): 3–8% on every production page, the guard green, the shots identical. rbi2 (a
  price typed in the quote editor no longer updating "n without a price") went red with it in the One Settings session's A/B on its 27 Nov base —
  99 / 0 without, 96 / 3 with — but red too on a fresh restore with no speed pass at all — the trace showed a race in the probe itself (REG-7179), which REG-7175 only
  shifted. It stayed out of the night's final tree; re-measured the next morning on Vicky's "as recommended", rbi2 was green with it but bh-fx1's R1-2 (the Your
  day tick) went red with it once in two — the same step REG-7174 tripped — so it stays out until that step's cause is found.
- `lib/db/`, `lib/leads/visibility.ts`, `lib/settings/queries.ts` and `lib/templates/queries.ts` are as committed. **Lesson for the next
  try:** both savings are sound in principle (the pages really do ask the same thing hundreds of times), but a shared answer within a request
  meets code that reads after its own write, or mutates what it read; find the two causes first, with bh-fx1 R1-2 and rbi2 as the tests.

**Unused code — four files removed (REG-7181, on Vicky's "as recommended").** An import walk from every route, layout, loader, route
handler, the proxy, the Next config and every script (`reach.mjs`) leaves 15 of 2,852 source files unreached; they cost nothing at run time
(Turbopack never compiles a file nothing imports). Checked one by one: **removed** `app/settings/how-it-works.tsx`,
`components/dashboard/cards/day-ring.tsx`, `components/leads/menu-side.ts`, `lib/quotes/markup-check.ts` (no import of any kind, no probe or
script names them). **Kept:** the two `om` stylesheets (used through CSS `composes`, which the walk doesn't follow), `lib/templates/origin.ts`
and `components/leads/tasks/board-contract.ts` (type-only imports), `project-gone.tsx` and `schedule-card.tsx` (the only holders of five
handles the nothing-lost guard counts — their removal is Vicky's call), `lib/port/*`, `lib/qanvast-account/api.ts`, `lib/site/blog/types.ts`
(the port's and the developers' seams). Also found and left: two CSS `composes` name a class their source no longer has
(`invoice-paper.module.css` `.foot` — round 14's file — and `reading-cards.module.css` `.desc`); each composes nothing, so removing them changes
nothing on screen — after the commit, with the owning round.

**What would make it faster still (each needs his word, or sits in another round's files):**
1. **The two read savings, fixed**: find why Your day's tick lost its row (bh-fx1 R1-2, REG-7174) (REG-7174 — maybe the same kind of probe race
   as rbi2's, unproven); REG-7175 trips the same step — so R1-2 is the one thing to find (a probe race like rbi2's, or a real race in Your day's tick);
   then both come back — 12–32% together on every page.
2. **Demo on a production server** (`npm run build && npm start`): 4–5× faster pages and no first-visit compile — no code change.
3. **The shell's rail badges** read every project's money on every page (the 249 distinct statements on a bare page) — one batched read in
   `lib/leads/tasks.ts` `railBadges` (One Settings' file).
4. **The Dashboard's and To-dos' per-project and per-lead loaders** (~15 statements per project) — batched reads (`IN (…)`).
5. **The page reveal's 650 ms minimum** (REG-217 · 238): on a first visit the ghost holds 650 ms plus its crossfade even when production has the
   page in ~0.1 s. A design decision — his call.
6. **To-dos' 792 KB of HTML in dev** (Leads 533 KB, a quote 515 KB): what each row carries to the browser.
