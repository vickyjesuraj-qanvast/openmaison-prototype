# OpenMaison 2.0 prototype — working context

> **Working with someone other than Vicky?** From 2026-09-26 developers clone this repo to bring 1.0's functionality into
> 2.0. The design is Vicky's (he/him, the product designer and the repo's owner) and carefully crafted: **nothing a user can see changes without his approval.** The rules
> for that come first, before anything else in this file: [`AGENTS.md`](AGENTS.md) (below), then
> [`DESIGN-PRINCIPLES.md`](DESIGN-PRINCIPLES.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md). The rest of this file is Vicky's
> own working context. Use its *Map* to find things, and read its "How we work" as his rules, not yours to change.

@AGENTS.md

Hi-fi, pixel-faithful Next.js prototype of **OpenMaison 2.0** (interior-design studios in Singapore), pitched to clients in live demos. Owner: Vicky (product designer). It began with the **Leads** module (listing, imports, stage movement, then Lead Details' tabs — REG-165…193) and now holds 1.0's modules rebuilt on 2.0's pieces: Quotes (editor, templates, Price book, X-Ray), Contracts and signing, Projects (schedule, payments, the client portal), Finance, Company, Settings, the Dashboard, To-dos, Meetings, Messages and the AI tools — plus the phone and tablet passes, the calm-screens rounds and two studios (Demo Studio = OpenMaison's standard, Urban Home Design = a studio's own options). **What each round built and decided is in `design-source/context/map/`** — one file per round, newest last; its README holds the full status paragraph that used to open this file. **The owner's Claude Design mobile canvas (39 screens, 1a…3l) is the source for every surface at ≤767 that has no Figma mobile mock** (REG-353…355: menus / popovers / panels / form modals are bottom sheets, tab toolbars are one row, the lead's name owns its line); `design-source/context/responsive.md` (REG-269) governs what the canvas does not draw. A record with tabs (a lead, a project) stays one page with its tab strip at every width (REG-2734).

Figma: `JCGkMBFLjeOyXYiEkOxFMO` (OpenMaison 2.0). Design system: `@openmaison/react` (tokens as `--om-*` CSS variables) — **vendored** into `vendor/`, committed, refreshed with `npm run ds:vendor` from the sibling checkout (maintainers only). The repo is npm + `package-lock.json`; a clone is **`npm run dev`** and nothing else — `predev` runs `scripts/preflight.mjs`, which checks Node, installs dependencies when `node_modules` is missing or older than the lockfile, then `scripts/ensure-db.ts` writes `.env.local`, applies migrations (every run) and restores `fixtures/baseline.json` (only when there was no `local.db`).

## How we work (non-negotiable)

1. **The mock wins.** Never invent UI, copy or data. If something is not in a mock, propose first; when the user says build it anyway, log it in `design-source/REGISTER.md` (REG-nnn: what, why, source — `mock` / `user-directed` / `invented copy` / `bug fix`). The register is the audit trail the client sees.
2. **Verify every change visually** with Playwright at 1440×1024 against a production build on **:3011** (`npx next build && npx next start -p 3011`), screenshots into the scratchpad, then bank the meaningful ones under `design-source/verify/`. **Stop :3011 when done.** The user runs their own `next dev` on **:3000** — never touch it; when they report something you can't reproduce, check their :3000 too.
3. **DB safety.** `local.db` is the demo data. Tests must leave it as found (diff `leads` stages / `stage_logs` counts before and after); revert any test mutation. Don't seed or reset unless asked.
4. **Generic pieces everywhere.** Every screen ships the shell (rail, page header, ghost loader `loading.tsx` + `PageReveal`, tooltips, snackbar host, Maison AI FAB — the FAB and its sheet come with `AppShell`, REG-507; a page with scripted suggestions registers them with `useMaisonAi`). Reuse `components/om/*`; never hand-roll an input, menu, dialog or picker. Checklist: `design-source/context/page-checklist.md`.
5. **Remember rules.** When the user says "remember this", it goes into the register, the checklist and the memory directory (`~/.claude/projects/-Users-vicky-Documents-GitHub-openmaison-prototype/memory/`).
6. Keep review workflows compact (the user dislikes long waits). Commit only when the user says so.
7. **Handoffs go through `scripts/handoff.sh`, never raw git** (from Samarth, 2026-11-04). Developers build only from the `handoff` branch; `main` stays the working branch and new work never goes on `handoff`. Before any git action that hands work to the developers (a Cut is now a `ship --slug=cut-N`), fixes a bug they found, or syncs `handoff` with `main`, read [`HANDOFF_WORKFLOW.md`](HANDOFF_WORKFLOW.md) — its exit 3 means ask him, then re-run with `--yes`.
8. **Testing, three sizes** (2026-11-30, his "ok go ahead and do it" on the lighter rule; it replaces the 26 and 27 Nov wording). **Always:** each visible change's own probe, run directly against your own server, with `tsc` · ESLint · `design:lint` — no yes needed; landings and fixes stop here. **Before every commit:** the commit set — `bash design-source/verify/regression/commit-set.sh` (the change's own probes, the 20-probe smoke set and the probes nearest the change, ≈20 min on a fresh base, `select.cjs commit`) — no yes needed. **The full regression (302 probes, ≈2.5 h) only before a handoff, or when a shared piece changed** (`select.cjs commit` exits 3 and the script stops: the house pieces, the shell, the data layer, the schema) — and only on Vicky's yes: tell him which, how many and how long, and wait. A guard hook refuses `run.cjs` / `reg.sh probes` / `heavy.sh probes` / `go.sh` run by hand without `OM_REG_OK=1`. (REG-6696 · REG-7462)

## Stack & conventions

- Next 16 App Router (Turbopack), React 19, TS strict + `noUncheckedIndexedAccess`, ESLint react-hooks strict (no `Date.now()`/refs read in render; no setState in effect bodies; use the render-phase adjust pattern or lazy `useState` initialisers), `motion` with `lib/motion` tokens, CSS modules on `--om-*` tokens.
- Data: Drizzle + libSQL `local.db`. Schema `lib/db/schema.ts`; migrations `npm run db:generate` → `npm run db:migrate` (additive only). Server actions in `app/leads/actions.ts` (+ `app/settings/actions.ts`) with `revalidatePath`.
- Radii: 4 fields/buttons · 8 cards · 12 modals. Elevation `--om-elevation-level-1…5`. Type tokens `--om-type-*`.
- Modal scale: **s 400 · m 600 · l 800 · xl 1200** (`--om-modal-*`), height to content (viewport-capped); **xxl = fluid, 48px margin on every side**. Modal header standard (779-26016): 64px, 20/24 padding, 20px bold title, bare 24px close icon, 1px divider. No full-page overlays.
- Switches: always the DS `sm` size (REG-460).
- Snackbar: 344×48, radius 4; action = DS text button in `#CCB2FF`; every inert affordance answers "Coming soon in OpenMaison 2.0".

## Product rules decided so far (all logged in REGISTER.md)

_Later rounds changed a few of these; *Standing rules* below is current. Notably: the screenshot is optional everywhere (Leads on the move, Q-02); an uploaded signed quote's Won split starts at the studio's usual schedule (REG-149 reversed); a refused Convert to Project sits in the page ⋮ with its reason (REG-469 changed); "Tasks" reads "To-dos" through `wordsFor('todo')`; the baseline is retaken from the previous base on a scratch copy, never from local.db._

**Stage movement** (Settings › Leads, `settings` table, REG-111…): Linear (default) = one stage at a time, next stage only; Flexible = instant moves with Undo. Won always opens its step (creates the project). On Hold / Lost keep compact dialogs (On Hold: 1 / 3 / 6 month · Custom chips, Custom alone reveals the "Follow up on" date, REG-453). **Nothing moves backwards** — a completed stage opens read-only in the Move stage window with Edit; kanban drops on earlier columns spring back. Parked leads resume anywhere with a "Resume at X?" confirm. **A lead needs an owner before it leaves New** ("Assign a member first"); past New the Assign popover refuses an empty selection. **Convert to Project** opens the Move stage window at Won where the policy allows, else the lock stays and the press says why (REG-469). **A quote's due date raises a follow-up task** on the lead, kept in step with the date (REG-470); quotes carry a Creator column (REG-471). **Quote templates** (REG-485…493): a template = design + defaults, Draft → Published vN → Default, sent quotes pinned to their version, open drafts get a banner; the client sees only client-facing content exactly as Preview shows; cost and markup never print; an Optional mark keeps a line out of the totals (REG-492). **Template approval** (REG-501, Settings › Leads): Owners / Admins publish, Designers submit with a note; the owner approves in the editor's review bar or requests changes; awaiting = a submission on the record, not a status (a published template keeps printing while its change waits). **Templates delete softly** (REG-502): `deleted_at`, Deleted templates in the gallery's kebab, Restore / Delete forever (never while a quote prints through it); no Archive.

**Move stage window** (`components/leads/move-stage/*`): Contacted and Met are **log lists** (Add Log in the title row; each log card = "Log n" · Auto Fill · delete (when >1) · chevron; dividers between field block / attachments / notes). **Read-only is per log**: completed logs stay locked until their own Edit; Add Log opens only the new log. Quote Sent / Won use a whole-stage Edit. New (assignees) is editable inside the window only while the lead is still in New — Save assigns the ticked members, and New is checked in the rail only once it has one (REG-334); past New it stays read-only. Every field except notes, the optional schedule pair (REG-319) and Met's meeting documents (REG-554) is mandatory; validation in `lib/leads/stage-data.ts` (`validateStage`), messages in `lib/forms.ts`. **Contacted journey:** fill (manually or Auto Fill → upload) → Save → *Suggested tasks* → Save adds the ticked tasks (persisted in `lead_tasks`, surfaced later in Lead Details › Tasks) and completes the move; Cancel completes it without tasks. **Upload flow** (Quote Sent / Won, 780:90940 → 91263 → 91468, 780:92744): any picked file → "Uploading..." → the mock's file row under the dropzone; Quote amount (S$) only in the upload flow; the Won payment split follows the signed quote's source — uploaded file zeroes it, back to a system quote restores 10/30/30/30 (REG-149).

**Fields** (`components/om/text-field.tsx`, `date-field.tsx`): one `TextField` for everything — Material label-inside-when-empty, DS states from mocks 836-23125 / 836-23276 (empty · active 2px · filled · error red + 12px message · disabled). Number fields (amounts, phone, area, %) use `numeric="digits"|"amount"` — junk is filtered as typed, never merely flagged (REG-150). Phone boxes show the digits grouped as typed, "9123 4567" (`phoneTyped`), and hold the bare 8 digits (REG-456); every phone box validates through `isSgPhone` in `lib/format.ts` — eight digits starting 6 / 8 / 9 (REG-547). Dates are never typed: `DateField` / `DateTimeField` open the Material picker (time row + Today are invented, REG-119/125). Errors show after the first submit and clear live. **Filter modals and the Column settings drawer apply live** — each change reaches the list at once, the primary button is Done (REG-464, `components/om/use-live-apply.ts`).

**Listing**: the primary left band = a **new lead nobody has seen or clicked yet** (`seen_at` null; clears on first click). "Return Lead" only for Qanvast-sourced leads. Anchored popovers (stage dropdown, tasks, assign) follow their cell on scroll and close when it leaves the viewport; dropdown menus close on any press outside the menu. **Back returns where you came from** (REG-465, `lib/nav.ts`): a link from a list to a record carries `?from=<list URL>`; the quote editor's close, the lead's L2 Back (crumb "{section} / Leads") and the file viewer's Back honour it. **Frozen columns**: 1px inner border at rest, shadow only while scrolled sideways. **Column settings** (REG-454): every list table shares one drawer (`components/om/column-settings.tsx`, `tune` button after Filters; order · visibility · up to 3 pinned, per browser in `om.columns.<table>`; declare columns once, `useTableColumns` + `useColumnLayout` in `components/om/table-columns.ts`).

**Review imported leads**: xxl modal; source chips count what the toggle shows; queue duplicates show the row they collided with (same file or an earlier import) side by side; merge table = single-line rows, label column frozen left, Merged result frozen right, equal data columns, 12px caption headers.

**Demo data must be internally consistent (REG-343)**: every state a screen shows must be backed by the records that produce it — a lead in Contacted needs its New→Contacted stage log with a contact-log payload, members need `assigned_at`, a Quote Sent lead needs its approved quote. Never seed a state "as is from the mock" without its trail. `npm run db:repair` (`scripts/repair-demo-data.ts`) writes those records idempotently and ends with its verification queries; run it after ANY seeding, then `npm run db:baseline`. When a new record type appears, add its Activity branch (`lib/leads/activity.ts`) and its repair rule together.

**Base state**: `fixtures/baseline.json` is the curated demo state; Maison AI › "Reset prototype to base" restores it (clears `om.*` localStorage, reloads). After curating data, run `npm run db:baseline` — never edit the JSON by hand.

## Standing rules

Lifted from the Map on 2026-11-26, when its round records moved to `design-source/context/map/`. These are current: where an older map
entry — or a section above — says otherwise, this list wins (the superseded statements are listed in the map's README).

### Scope and design process
- Demo Studio and every new studio show OpenMaison's standard. A studio's ask becomes an option behind that studio's setting. A better experience goes to every studio. Say which of these applies in every build. [REG-6453 standard page]
- A studio's own ask is a **knob**: one entry in `lib/studios/knobs.ts` (its first value is the standard), read only through `knobOf(key)`; unset = the standard; `platform` knobs are set per studio on Qanvast Ops › Studios, `owner` knobs in Settings. The keys are PLG's `studios.settings.knobs.<key>`. Bug and leak fixes get no knob. A probe that needs a knob sets it on its scratch studio and removes the row after. [REG-7000…7082]
- Build generically, for every studio, never for one studio. [UAT 246–655 "generic across 2.0"; S45]
- Lose nothing: move things, never remove them. A rename changes display words only: routes, slugs, query keys, stored values, server actions, `data-testid`, `data-kb` and shortcuts all stay. Prove it with `design-source/verify/ui-audit-build/guard.mjs` snap/diff, which exits 1 if anything is gone. [calm UI build §1; restore REG-3444…3597]
- Every redesign follows the Calm screens standard:
  - At rest a row shows the thing, who it's for, when, and its state. Its actions wait for the pointer; under a finger they stay visible.
  - One filled button. Purple only for the action, the place and what's on.
  - A control shows where it can act. Columns earn their place per role. Short words. Nothing hidden without a count.
  - Each round counts presses, purple accents and words, before and after, as a Designer and as an Owner, and closes a ledger of where every moved element went. [REG-5490…5576]
- Quiet by default, everything one press away (a fold, a default, the row under the pointer). Keep a member's own choices and saved layouts. [simplify pass REG-4560…]
- One door, not two: the thing already on screen is the door (the client's name opens Client details). Frequency decides place: rarely used things go in the contextual ⋮. Say a fact once per screen, and give each thing one name. [REG-6502 · 6503; round 10 R10–R11]
- Each thing has one home, and doors elsewhere open it with `?from=`:
  - Settings is one place for every studio: Company's pages are its rows (`SETTINGS_GROUPS`, `lib/company/sections.ts`), and every `/company/*` and `/settings?section=*` address stays. Finance is a place on the menu. Settings, Marketplace and Reports sit in the studio menu (the studio block's, the phone's You sheet), never on the rail — one Settings, for every studio (`STUDIO_MENU_KEYS`). Settings › Finance rules holds every money rule. [REG-7100…7173, map 78; REG-7194, map 82]
  - Lead capture and Xero live in Integrations. Registrations, GST switch and Reg. No. live on Profile. Project capacity lives on Members.
  - Vendors and contractors are Finance › Vendors records, and their trades are Settings' Trades. [REG-1360…1380; S45B]
- Every page answers What needs me → What's next → Where it stands. [REG-1445…]
- The lead's mocked piece is the standard, and a project reuses it. [REG-1381…1444]
- A record with tabs (a lead, a project) stays one page with its tab strip on a phone and a tablet. Never a screen per tab (the Quote and Contract screens are fine — "fine for quotes but not for leads and projects"). [REG-2734]
- Parity with 1.0:
  - Build nothing from an audit until Vicky marks it.
  - Read 1.0's live branches (the sibling `qanvast-id-tool`) before explaining a ported feature, and keep 1.0's logic rather than inventing another.
  - Never break or drop a piece of Yash's PLG port; build its extras in 2.0's words. [Map › design-source; Cut 9; REG-5082…]
- The website says only what 2.0 does. [S42]
- Hold every open question for one list at the end. Build each point to its recommended answer and keep going. [UAT round end 2026-11-02]

### Words and dates
- A past-due open thing is "overdue", never "late". "Late" is only for a thing done after its due ("finished late").
  - This is display words only: keys, tones, `data-*`, query values and stored values keep `late`.
  - ⌘K and Maison AI find both words. [REG-6513…6538]
- Inside the Overdue group, a row says its day alone (`dueWordsIn`). [REG-6560…]
- Say a due in `dueChip`'s words everywhere: no amber, the full date one hover away. Bell Due rows go through `lib/notifications/due-line.ts` (`dueOf`). [K1; REG-5950…]
- Name a place through `wordsFor(place)` / `countOf` (Call it…: Quotes/Quotations · To-do/Tasks · Issues/Tickets). Never hard-code "task" or "to-do". Stored bell text is reworded at read time by `inStudioWords`. [REG-5468…5474]
- The vocabulary, display words only:
  - Needs your attention · Approvals · Payments (slug `money`) · Issues (route `/tickets`; the stored folder "Tickets" shows through `folderDisplayName`).
  - Members · Client · Trade · "New {thing}" · Client details · Studio notifications · Reports · Meeting Copilot · "3D".
  - Chat for `/chat` (Messages inside a project and on the portal). Apps for Tools (the `tools` keys stay).
  - Measurements (key `areas`). The Price book, with Items · Sections inside it.
  - ⌘K still finds every old word. [calm build; REG-5475; REG-6110…; REG-5330…]
- Quote and contract states come only from `lib/quotes/status-words.ts` and `lib/contracts/status-words.ts`, each with its tone map. "On hold" comes from `stageLabel`; the stored value stays "On Hold". [calm build; REG-6540…]
- Dates on screen never carry this year's year or a weekday comma: use the `…Near` helpers and `pastWhen` / `pastDay` / `shortDay`. Papers keep the year. [round 10 R1; REG-5661…]
- Say durations in calendar days ("n days"), never weeks: `dayWords` · `spanWords` · `durationWords`, and the schedule's `spanWord(s)`. A Weeks/Months scale keeps its name. [REG-1381…; REG-5770…]
- Money on rows, tiles and Needs rows goes through `moneyCard` ("S$ 77,900"); documents keep cents. [REG-1381…; R3]
- Show "—" for an empty value. Every group, column and card head reads "Title · n"; tab badges are unchanged. [R4; REG-6560…]
- Messages and refusals:
  - House messages come from `lib/forms.ts` `MSG`.
  - A failure names what failed ("Couldn't <do what>").
  - A refusal says why in the row, or on a tap (house `Tooltip`, `REFUSED_KEY`), never in a native title.
  - A ⋮ has help lines only for refusals, and no "…". [REG-656…; S43E; REG-1381…]
- Offline, every "— please try again" reads "— you're offline", through `lib/offline-words.ts` (the snackbar host and `couldnt`). Inline lines go through `components/om/connection-words.tsx`. [pending pass PH]
- To-dos:
  - Show who as faces, never names, and put the client first (`clientOfTask`).
  - "General" is not shown as a kind.
  - A blank to-do saves as "Follow up" (`lib/leads/task-title.ts`). [K2 K3 K6; REG-4730… LD]

### Time, money and numbers
- One clock: today is the studio's (Singapore) calendar day. Every time is printed, picked and stamped on that clock through `lib/format.ts` (`wallOf`, `studioMoment`, `stampOf`, `wallDate`…). A date with no time is its own date; 12:00 AM means no time. [REG-6560…; REG-6630…]
- Never call `getHours()` or `toLocale*` on a raw `Date` for display.
  - Pass the real `now`, never one already shifted onto the studio's clock; `onStudioClock` is unused.
  - Server stamps of a day take Singapore's date. [REG-6630…]
- One fact, one number. Use the shared helpers (`isOverdue`, `addedInLast7Days`, `isUnassignedLead` · `isUntouchedLead`, `ticketTally`, `overdueWords`, `ReportTile.minor`), and give a tile its listing's own figure. [D5 REG-2930…; S22; SC]
- Project money comes from one set of numbers, `lib/projects/money.ts`.
  - A bill's GST comes from `billGstRate`.
  - Profit = (contract − given back) − costs (`profitOf`). It shows "--" until costs pass a tenth of the contract (`profitShown`). [REG-911…; S43D; round 4 FN; REG-1445…]
- Variation orders are `quotes.kind = 'variation'`; every quote list filters `kind = 'quote'`. [REG-911…]
- A quote's GST is stamped once per rate at its first send (`quotes.gst_rule`). [S44O]
- Credits:
  - The balance always equals the ledger's sum.
  - Call `spendCredits` before the work, idempotent on `render:<job>` / `quote:<id>`, and refund on failure.
  - Only the Owner buys or changes the plan. [REG-699…]
- Every demo moment moves with the restore day (`lib/db/demo-day.ts`, `time-columns.ts`). A date written inside text needs a line in `EMBEDDED`. [S42]

### Data and server
- A server action never takes a long string as a bare argument. Pictures and rich text travel inside one object argument. [REG-685…]
- Refusals and saves:
  - A refusal answers `{ error: <rule> }` (`refuse` · `isRefusal`); callers say it through `couldnt` / `refusalOf`.
  - An optimistic write puts the old value back when the server refuses.
  - A dialog closes only once its save lands. [REG-656…; REG-685…]
- Retry a save only on a network or server error. A refusal stops: what was typed stays on screen, and the header shows *Not saved — {rule}*. [REG-5230…]
- Rich text goes through one allowlist, `lib/rich-html.ts` `cleanRichHtml`, on every save and every render. [S44Q]
- Stamp writes with `await sessionMemberId()`, read before any transaction, or with `fetchViewer()`. Never `SESSION_MEMBER_ID`. [REG-656…; S43A]
- A server component never calls a function from a `'use client'` module. [REG-656…]
- Every Settings setter asserts Owner or Admin (`assertRunsStudio`). [REG-621…]
- Every local DB connection waits 5 s for a lock and never leaks one (`lib/db/local-file.ts`). [S08b]
- One request asks each read once: `lib/db/local-file.ts` holds a request's SELECT answers until anything writes, and a write forgets them all. Anything that changes a database file around the guarded clients inside a request (a child process, a copied or dropped file) calls `forgetReads()`. A reader a page asks many times is React `cache` (`viewerOfMember`, `fetchStudio`, `fetchBrand` …); never mutate what it returns. A list that re-sorts on the server's answer keeps a row the member just changed in its place for the visit (D8). [REG-7174 · 7175 · 7189 · 7190]
- Register every stand-in and model seam in `lib/services/registry.ts`. Each cron job and webhook sits behind its own secret. [S34]
- Every sent 1.0 link lands through `lib/links/old-links.ts` / `old-addresses.ts`. There is one app-wide `app/not-found.tsx`. [S41b-2; S46A]
- Excel files are written only by `lib/leads/export.ts`. PDF quotes are read only by `lib/quotes/read-upload.ts`, never by file name. [REG-4730… QA; S42]
- Derive facts; never write them (a registration answers compliance items in `answersOf`). [round 4 PJ]
- Read `lib/leads/write-reach.ts` before adding a write action on a lead. Who sees leads guards those writes on the server. [Cut 9 A]

### Who sees what
- Apply Who sees leads (`visibleLeadIds` / `canOpenLead`) on every read, search, picker and file action, and on contract and X-Ray pages. Who sees a project = who sees its lead; Activity follows that reach, including the server read. [REG-599…; REG-709; REG-636…; REG-6580…]
- Any new place that shows cost or margin reads `Viewer.costs` (`lib/quotes/cost-sight.ts`, `withoutProfit`).
  - Writes keep the stored cost.
  - Samples go through `docDataFor(sampleFor(…), sightOf(viewer))`. [S41b-1; Cut 9 Q]
- Every role gate reads the one resolver (`lib/settings/role-resolve.ts` · `role-table.ts`); only the differences are stored. [REG-4730… RO]
- Marketing:
  - `refusesPath` guards every page, and `lib/quotes/desk.ts` every quote and contract action.
  - `workspaceRefusal()` is the first line of every workspace action Marketing may not run.
  - `saveMenu` holds Marketing to the pages it opens (`reachesPath`). [S44Z; S45C; FX3]
- Client pages get only the client projection (`clientQuoteOf` / `clientSafe`). They never receive:
  - cost, markup, rebate, vendor or ids;
  - a grade's cost, or parts;
  - per-line prices their view doesn't print (`DocData.sums`). [S04; S44F; wave B · C]
- Client pictures go through signed share links (`clientPicturesOf`, `/f/<id>.<sig>`), never `/files/img`. [FX3]
- Every public client address goes in `PUBLIC_PATHS` (`lib/auth/paths.ts`); studio-only files never do. Call `isStudioVisit()` before any client link stamps Viewed; link-card fetchers never stamp Viewed. [S30; S42; S02; PL]
- Portal:
  - `portalGate` / `portalActor(slug, { write, section })` guard every page and action. Section switches are enforced on the server, and every later read goes through `forSection`.
  - Portal actions revalidate no path.
  - The portal reads the shared schedule snapshot, never live rows.
  - No client page reads the `conversations*` tables. [REG-911…; REG-5451; S26]
- Secrets and privacy:
  - Strip webhook tokens with `withoutSecrets`.
  - Put no phones in the X-Ray setup payload; X-Ray never names the other studio.
  - Picture fills never take the studio's own names or numbers.
  - Studio Health reads the studio's own records only. [REG-656…; REG-636…; LA; S39]
- The menu:
  - `opensPath` asks `menuOpens` first: a hidden place closes its own page, never a record. A place with an Apps tile stays open off the menu.
  - A closed tab's doors close, and its notices go to Owners and Admins (`reachable`). The exception is to-dos, which keep their door wherever the person can reach them (`lib/menu/todo-door.ts`).
  - `useOpens()` hides doors that land on a gate. G keys and ⌘K follow the role. [REG-5460…; REG-6100…; round 10 S]
- An approval bell row never 404s (`closeUnreachable`), and an approver opens what waits on them (`quoteReach`). `loadTaskPanel` asks the role gates. [Cut 9 A; FX1]

### House pieces
- Open every row, status and toolbar menu through `PortalMenu` (`autoFocus={false}` for a combobox list). It and the house Dropdown become sheets on a sideways phone. [REG-656…; REG-685…; REG-2883…]
- Reuse the house pieces:
  - `Chips`; `StatTile` (`size="compact"`, except the Projects listing and the Dashboard); `.eventTable` for a list of switches; `definition-list.tsx`; `InfoTip`; `ScopePill`; `EmptyState` (the page-checklist's six rules).
  - `components/om/timeline.tsx` for every Activity feed; `useLiftDrag` for every board; `TodoLine` / `TaskPanelAnywhere`; `StageChip` (width `stageColumnWidth`).
  - `thumb.module.css` for every thumbnail; `FinanceCards`; the house `PaperViewer`. [REG-614; REG-6540…; REG-6630…]
- Drawer widths are 360 · 400 · 480 · 560 only. A tall xl dialog is `Dialog height="xl"` (928). A nested dialog stacks above a phone sheet (z 120). [S17; REG-615…]
- Ghosts:
  - `loading.tsx` and `PageReveal` draw the same ghost, on the page's own classes and words (`lib/settings/copy.ts`, `lib/company/copy.ts`).
  - Each loader wraps only its own page, so parents live in route groups.
  - A record's ghost seed comes from its own layout. [REG-708; S17; FX2 · FX4]
- Keys:
  - Register each key once in `lib/keys/registry.ts`.
  - Mark controls per the DOM contract: `data-kb`, `data-kb-list` / `-row` / `-open`, `data-kb-tabs`, `data-kb-own`, `data-dialog-foot`. [REG-711…]
- Snackbars and navigation:
  - A snackbar replaces in place through `key`; one shows at a time at ≤1024.
  - A gallery's Back is `useHere(path)`, and every Company page honours `?from=`.
  - Every in-app navigation asks the unsaved-edits guard. Badges cap at 99+; menu items show dots. [REG-685…; REG-2671…; S16; REG-5475]
- The house Tooltip answers a tap when its trigger isn't a control (a DS Button opts in with `tap`), and shows no key hint on touch. A bubble is as wide as its words up to 320, then wraps, under a pointer and a finger alike. Tab in a contenteditable only indents a list. [REG-3444…; REG-2603…; REG-656…; REG-7196]
- An approval shows through `ApprovalMark` (`components/om/approval-mark.tsx`), in the house waiting tone (yellow): filled
  "Waiting for you" (with the Approve verb) when the reader can approve, outlined "Waiting for {name}" otherwise.
  - Never purple, never red. Never copy its colours; `approvalTone.disc · .bar · .ink` dress the pieces around it.
  - "Approvals · n" leads every Needs card and never folds.
  - One order: what holds up a client, then money going out, then the studio's house; oldest first. [REG-8000 · round 19]
- Scroll edges come from `useScrollEdges` (`data-at-start` / `data-at-end`, `-x` sideways).
  - A foot shadows only while more is below, a head only while scrolled; the 1 px rules stay.
  - End room: `--om-end-gap` (24) in overlay bodies, `--om-end-gap-list` (8) in menus, and `--om-page-end` set once by the shell column.
    A page never adds its own end clearance. A page's last piece that ends it keeps no end room under it: a full-height board
    (`<html data-om-fills>`), or on a phone a docked foot marked `data-page-foot-ends` (To-dos' quick add). [REG-8010… · REG-8460 · REG-8469 · round 19]
- Every overlay is the house `Dialog` / `Drawer` / `Sheet` (Dialog has `rail` and `steps`); never a hand-rolled shell.
  - A sheet drags down to close and locks the page behind it.
  - The system Back closes the top layer (`useCloseOnBack`).
  - The snackbar swipes away. [REG-8013… · REG-8370… · round 19]
- Under a finger a board card lifts only on a 500 ms hold (`useLiftDrag`), and a pan scrolls.
  - Every `:hover` paint sits in `@media (hover: hover)`.
  - Layers use the `--om-z-*` tokens.
  - Heights use dvh.
  - Lint: `hover-guard` · `z-literal` · `vh-unit`, ratchet only. [REG-8018… · round 19]
- One bottom inset (`--om-inset-bottom`) carries the dock, a page foot, a sheet foot and the iOS keyboard (`--om-keyboard`). Floating
  pieces rest on it. [round 19]

### CSS and tables
- Make an override order-proof with a doubled class (`.x.x`), never `!important`.
  - A doubled class only ties a class-and-attribute rule.
  - `next dev` and production can load CSS in a different order. Use the scans in `design-source/verify/responsive-all/` before adding CSS. [REG-2810…; REG-3065…]
- Lint:
  - `npm run design:lint` only ratchets down (`--update` after a fix round).
  - Never `button::after { inset … }`, including on classes handed to an IconButton. A DS Button grows by `min-height`.
  - Never use an undefined `--om-*` token (`unknown-token`).
  - Mark card captions `data-card-caption` for `design:anatomy`. [REG-725…; REG-2540…; Cut 9 Q; REG-5080]
- A row's tools rest at a desk. They show on hover, on keyboard focus, or while the row's picker is open (`data-picking`).
  - Keyboard focus means `:has(:focus-visible:not([data-react-aria-pressable]), [data-focus-visible])`, never `:focus-within`.
  - Under a finger the tools stay visible.
  - A ⋮ is never purple. [REG-5750…; R5]
- The calm rest rules and the parked band live once, in `components/om/table-core.module.css` (`.selBox` `.headSelBox` `.sortGlyph` `.restTool` `.band` `.bandHead` `.ghostBand` `.divider`). Never copy them. [REG-6340…; REG-6540…]
- Width queries use `screenOnly()` / `@media screen`, so print keeps the desk layout. Money and contract papers print A4 on white. [UAT wave A; pending pass PQ]
- Tables:
  - Declare columns once (`useTableColumns`). Tablet sets use `tabletHidden` (saved as `om.columns.<table>.tablet`); desk-only rests use `deskHidden`.
  - A band table fits 1440 with its default columns, each track sized to its longest real value in both studios.
  - …and every desk width ≥1025: a low-priority column rests below a window width with a mouse through `deskHiddenBelow` (one field; a saved layout wins, touch sets untouched, the ghost matches). The band draws nothing at rest where columns run under it and never cuts a head word. [REG-6700…6873]
  - A column unknown to a saved layout joins after its neighbour.
  - Status columns hold their longest word at every width. [REG-2540…; REG-6660…; REG-5072; REG-5370…]
- The quote Items table's Total is frozen at the right edge from 768 up (`.colTotal` sticky; on a phone the Items are cards). Wave A's "no longer frozen" is superseded. [REG-5432; checked in the code 2026-11-26]
- A `useColumnDrag` table merges the drag transform into `useColumnLayout`'s `style` and marks its root `data-drag-root`. [REG-614]
- A state on every list is the DS outlined Tag with its tone map: green done · blue new or with the client · yellow waiting · red the studio's own overdue · plain for the rest. [REG-6540…]

### Layout, widths and touch
- ≥1025 is the mock, byte-identical; check 1440. ≤1024 is designed, not squeezed (`useSheetLayout()` ≤767, `TABLET_DOWN`). [REG-2540…]
- At ≤767, menus, popovers, panels and form modals are bottom sheets. Tab toolbars are one row, and the record's name owns its line. [intro, REG-353…355]
- The ≤1024 scale:
  - 16 body, and 14 secondary (never under 14 for a value, a name or a sentence).
  - 44 targets, 48 foot buttons.
  - 16 gutters, 12 inside cards.
  - Inputs, textareas and selects at 16. [REG-2540…; REG-2810…]
- Titles on a phone: a place's header (`PageHeader`) keeps its title on one line with an ellipsis and moves its actions to the next line; a record's header (`PageHeaderL2`, a lead or a project) wraps its title to two lines. [REG-269; REG-2899…; REG-6260…; checked 2026-11-26]
- A phone held sideways takes the phone's sheets and step screens, and pins only the tab strip. Notched phones pad by `env(safe-area-inset-*)`. Dialogs on a sideways phone sit 8 from the edges. [REG-2899…; REG-2810…]
- Buttons, scopes and views:
  - One filled button per screen. A record page's empty state is outlined, and the Dashboard has none.
  - "+ New {thing}" is filled in a place's header and outlined at a record tab's toolbar end. Company › Templates' libraries keep their outlined New ▾ leading the tab toolbar's right cluster (REG-541); round 10 moved Finance's and Apps › Contracts' New into the header.
  - Which records: `ScopePill`, with no "View all" beside it.
  - Grouping is "Grouped by". Segmented controls are only for views. Views that don't fit, or three or more held upright, take the "View: X ▾" pill; on a phone (≤767) the pill says the view alone, "X ▾". [R7–R9; REG-5658; REG-4720; REG-7817]
  - A record tab's toolbar is one row, in this order: [the group's view switch, in the view's own title place — never a row above it — or the title] [Show / Grouped by pill] [search] [filters · columns · view] [+ New … ▾ last] [⋮]; the tools wrap under the switch only when they don't fit. A lead's mocked tabs keep New first until Vicky says. [REG-6700…6873]
- No Create strip on a touch tablet or a sideways phone; its links go in ⋮'s Create group. [REG-4275]
- The Maison AI button:
  - steps aside on `/dashboard`, and tucks away when it would cover a quarter of a control;
  - passes over controls that wait for the pointer;
  - holds its place on keyboard focus;
  - waits for the page's end on a touch tablet. [REG-2930…; REG-4049; REG-5490…; pending pass PH; REG-2657…2670]
- The phone standard (≤767; the phone pass, map 83):
  - One row of chrome per level under a header, plus at most one sideways rail. Never a lone ⋮ or search on a row of its own.
  - A phone card: name · amount or state · a bare ⋮ in the head's top-right corner; at most two meta lines; tag and verbs on one foot line. A ⋮ is never a purple square.
  - A header is one line: an action with a leading icon becomes its square on the title's line (`components/shell/header-phone-fit.ts`); a labelled secondary goes in the header's ⋮ (`data-phone-fold` + `phoneMenu`); a page whose first heading repeats the title passes `phoneTitle`. Its ghost declares those actions `{ fold: w }` (or `{ desk: w }` when they leave the header).
  - A form saves from a foot: `SavePair` / `SaveBar` (`components/om/save-bar.tsx`), never Discard · Save in a phone's header.
  - Words before the content fold to their first sentence and More: `FoldText` (`components/om/phone-fold.tsx`), never a hand-rolled fold.
  - A sideways rail fades the edge that has more and brings the picked item in with the one before it peeking: `useEdgeFade` · `bringIntoRail` (`components/om/edge-fade.ts`). `Tabs` and `ChipRail` do it already.
  - A pinned composer, foot or action bar is marked `data-page-foot` (or `="tuck"`); the Maison AI button and the snackbar rest above it (`components/om/page-foot.ts`).
  - Every desk control has a home on a phone (in place, in a ⋮, in a sheet; a list's sort is "Sort by" in its ⋮). Check a page with `design-source/verify/phone-2026-11-29/audit/page-parity.cjs`. [REG-7200…7440]
- `useSheetLayout()` answers true for a phone held sideways too. A surface that needs the width opts out with `{ sideways: false }`, and
  says why. [REG-8033 · round 19]
- The bell is a full-height panel beside the rail:
  - its head's rule sits on the page header's y 75
  - chips: All (Waiting on you pinned on top) · Waiting on you · Due · Mentions & messages · Leads · Projects · Money
  - every approval answers in its row

  [REG-8190… · round 19]
- The Settings list's head is the main header's twin: 68 high, the search as an icon at its right, one rule at y 75 across both heads. On a
  phone the field stays the page's first row. [REG-8310… · round 19]

### Leads, to-dos and stages
- Order stages by the journey (`journeyOf` / `useJourney`), never by `STAGES`.
  - Studio stages go only after New · Contacted · Met · Quote Sent: never after Won, never parked, at most 10, stored by name.
  - The server checks order (`orderRefusal`).
  - A milestone figure counts a studio stage as the built-in stage before it.
  - "Open" can't be a stage name. [REG-4990…; REG-5661…]
- To-dos:
  - Group them only through `groupTasks` (`lib/leads/task-groups.ts`).
  - A to-do listed as a row opens its panel in place (`TaskPanelAnywhere`); one-link doors stay doors to the tab.
  - The ring ticks; a square checkbox only chooses. A tick toggles back with Undo (`use-task-tick.ts`). [REG-5490…; K4 · K5; LB]
- A held meeting is the Met log, and `lastContactOf` counts it. Use `heldMeetingStep` for every meeting's stage offer. No log or meeting may be dated in the future (`MSG.notFuture`). [S23; S27; S42; LA]
- AI briefs and Maison AI say only what the records hold: a figure needs 10 or more decided leads and at least 3 on each side. Maison AI proposes (Not now + one house action). A brief never repeats a Needs row's action. [LB; PL; S10; REG-5680…]
- A Won lead hands over: once it has a live project, its Tasks · Files · Notes & Logs · Questionnaire · Activity redirect to the project's. [REG-1360…]
- Lists open by `listsOpenOn` (the standard: the open ones). An All list puts open items first with one divider row, and a sort by head drops the divider. [REG-6454; REG-6200…]

### Projects, portal, Dashboard and notifications
- Every project has a lead (`projects.lead_id` is unique; a direct project gets a `leads.direct = 1` lead) and always a member (`TEAM_NEEDED`). Its Tasks, Files and Activity are the lead's components given a `base`. [REG-911…; S42]
- Read a project's tabs through `projectTabGroups()` / `groupOf()`, which follow the studio's `projectPage`; never through the constants. Every slug keeps its address. [REG-6454…; REG-1445…]
- Counts:
  - A view counts exactly the rows its top lists (`viewCountsOf` / `topNeedsCount`), and a count is what waits on you.
  - Red is only for the studio's own overdue work.
  - The header's filled step steps back on the tab that draws its row. [REG-6260…; REG-1445…]
- On hold, say the hold, never "On track"; nothing reads overdue while on hold. [REG-6170…]
- A deleted project stays on its client's portal with Payments and decided documents only (`CLOSED_KEEPS`…). Keep `lib/portal/sections.ts` byte-identical with the port. [REG-5442…]
- The Dashboard:
  - No filled button: a row's verb is the house Row's text button, and one filled button appears only on a decision surface.
  - Every part reads records once through `DashCtx` `ctx.read.*`.
  - A quote's reminder is one record. No bell rows for bills awaiting approval. [REG-2930…]
- Notifications:
  - A new studio starts on Reminders only; `setStudioProvisioner` writes the same row.
  - A reach pick moves email and WhatsApp, never In app.
  - Delivery goes through `lib/notifications/delivery.ts`. [REG-5900…; REG-1168… E]

### Quotes, contracts, Price book
- A Confirmed or Signed quote keeps what was agreed:
  - Its lines, T&Cs, Notes, General info, payment schedule and client view are locked, and the server refuses changes. Changes go through Revise.
  - Archive replaces Delete. A trade rename or merge skips its lines, and it never reprices.
  - Once one quote on a lead is confirmed or signed, the others' client links close. [REG-4730…; REG-5100…; REG-5230…; REG-3444…; REG-3600… QS2]
- Every quote editor save, and every new write, asks `lib/quotes/edit-guard.ts` first. An archived quote takes no edits; refuse, never throw. [REG-5230…]
- A quantity change re-settles tiers on the server (`tiers-server.ts`). A hand-typed price is never overwritten. A tier's cost never reaches a member who can't see costs. [REG-5300…]
- Sorting Items is a view: sections never move, nothing reorders while sorted, and the saved order, print, Export and Copy are untouched. Esc in a grid cell cancels the edit, never the section. [REG-5270…; REG-2599]
- Line maths:
  - Every placement reads through `renumber`.
  - Parts total once (never × qty) and never print or reach a client. Sub-lines never count in their parent.
  - Optional figures never go in a total.
  - The grade pick becomes the quote. [REG-662; wave B · C; Cut 9 G]
- Contracts and signing:
  - Run `quoteHoldsSigning` on every signing path. Status changes go through `applyContractStatus`.
  - A contract's quote is read only by `from_quote_id`. A signed contract keeps its snapshot. [S42; REG-629…]
- Contracts on touch:
  - A signature field is placed by choosing where, never at the caret.
  - A portrait tablet takes the phone model. Never print on a phone; Save a copy instead.
  - A photo is the signed copy. [REG-2603…]
- Kit colours are the brand kit's named ones (`own1…own6`), never a free hex. Sub-category suggestions use only names the trade already has, and never run at import. [REG-4730… QP; REG-5060…]
- A variation order can start from a Signed or Confirmed quote, project or not.
  - Before a project it hangs off the lead (`quotes.from_quote_id`), and joins the project made later.
  - `VO-n` is counted per lead.
  - It lists under its quote, never as a quote.
  - Revise stays for "the whole quote changes". [REG-8070… · round 19]

### Probes, regression and lanes
- Run probes and the regression on a fresh scratch base (migrate, then restore to now), never on `local.db`. `prepare.cjs` copies the live `local.db`, so point it at a curated base copy; an aged copy fails day-based probes. [S44; calm build; Leads on the move landing]
- Read a tally by exit codes, not only fail counts. [S46]
- Writing probes:
  - Honour `BASE`, and assert rules, not another round's counts. Read dates from the records.
  - Wait 30 s for an sqlite3 lock.
  - Register each probe in `probes.cjs` (`ROOTED` for a copied probe). [REG-911…; S45C; REG-1168…; round 4]
- Mark a restated probe line "(<round> <date>, a deliberate change)". A probe that needs a hidden place writes the `menu` setting and deletes it afterwards. [calm build →; REG-5460…]
- The runner copies `<db>.studios/` beside each probe's DB, so a code sign-in meets Choose a studio (follow `pickDemo` in `verify-pm2-s30.cjs`). Check visible changes in both studios. [round 10; REG-6660…]
- Probe env:
  - Set `CRON_SECRET=probe-cron` and `WHATSAPP_WEBHOOK_SECRET=probe-wa`.
  - `pm2-s41` and `s44o` need `OPENMAISON_DEV_PREVIEWS=1` (`s41` also needs `BENCH=on`); `s42d` needs it off. [S42; S44; calm build]
- Testing has three sizes (How we work, rule 8): the change's own probe always; the commit set (`commit-set.sh`, ≈20 min) before every commit, no yes; the full regression only before a handoff or when a shared piece changed, on Vicky's yes — propose the set, the count and the time, then wait. [REG-6696 · REG-7462]
- Run at most 2 builds and 4 probe runs at once (`lanes/heavy.sh`). Keep the Mac awake through a long run — the runner holds `caffeinate`, but a closed lid on battery still sleeps, so plugged in or lid open. [calm build heavy.sh; REG-5750…; REG-6696]
- Lanes:
  - Never `git stash` in a lane; build the WIP base in a throwaway worktree.
  - Land 3-way in a LAND worktree.
  - Read a lane's, package's or step's outcome, and the Projects record `parity/23-…`, before touching its area. [pending pass PH; REG-6452…; REG-911…]

### Git, DB, baseline
- Retake the baseline from the previous base plus the change, on a scratch copy (restore → repair → `db:baseline`), never from `local.db`. `db:baseline` stores Dane as you, and Reset restores both studios. [REG-3600… round end; REG-5900…; REG-667…; REG-6220…]
- Run repairs in their listed order. [REG-911…; REG-1168…]
- A repair rule that writes a timed moment writes it on the studio's clock — `S0` (the studio's midnight, `studioDayBegan`) + hours in `scripts/repair-demo-data.ts`; a date with no time stays on `D0`, this machine's midnight (`hasTime`). R206 (the demo on the studio's clock) runs first of the rules. [REG-6697…6699]
- Only maintainers refresh `vendor/` (the DS), with `npm run ds:vendor`. [intro]
- To change a UAT step, edit its JSON and rebuild. Once testers have typed into the sheet, change their tabs by hand. [REG-667…]

## Map

Where the code lives is below. **What each round built and decided lives in `design-source/context/map/`, one file per round** (moved out of this file unchanged on 2026-11-26 — it had grown to 261 KB). **Before you change a file, find what was decided about it:** `grep -rl '<file, folder, handle or REG-n>' design-source/context/map/` and read those entries, newest last (a later one can reverse an earlier one). A new round = a new file `NN-<slug>.md` + one line in the Rounds list here and in the map's README — never a paragraph here; a new standing rule goes into *Standing rules* above.

### Where the code lives

- `app/leads/[id]/` — Lead Details: `overview.tsx` hosts the page state (stage pill → `lib/leads/stage-policy.ts`, dialogs, popovers), `[tab]/` frames for the other tabs. `components/leads/detail/` — cards, info column (collapses to a glyph strip / the identity block like the quick links, REG-304), quick links, AI brief; `components/shell/page-header-l2.tsx`, `components/om/tabs.tsx`, `components/om/meta-chip.tsx`. Data: `lib/leads/detail.ts` (`fetchLeadDetail`), tables `quotes` / `lead_files` / `lead_questionnaires` / `lead_returns`, seed `scripts/seed-overview.ts`.
- `app/tasks/` + `components/tasks/tasks-workspace.tsx` — **Tasks in the rail** (REG-466): the tab's orchestrator with `leadId` null (`fetchStudioTasks`, `railBadges` in `lib/leads/tasks.ts`); `lead_tasks.lead_id` nullable = a studio task; seed `scripts/seed-studio-tasks.ts`.
- `components/leads/tasks/` — Tasks tab: `lead-tasks.tsx` orchestrator (table, toolbar, bulk bar, task / comments panels, tag picker, manage tags, attach files, filters, templates, delete); data `lib/leads/tasks.ts` + `lib/leads/task-filters.ts`, actions `app/leads/tasks-actions.ts`, seed `scripts/seed-tasks.ts`; `components/om/drawer.tsx` is the generic side panel. `scripts/restore-baseline.ts` puts local.db back to the base state from the terminal.
- `components/leads/quotes/` — Quotes tab: `lead-quotes.tsx` orchestrator (toolbar, table or empty state, bulk bar, due picker, filters, delete); data `lib/leads/quotes.ts` + `lib/leads/quote-filters.ts`, actions `app/leads/quotes-actions.ts`.
- `components/leads/contracts/` — Contracts tab: the Quotes tab's twins (`lead-contracts.tsx` orchestrator, table, toolbar, empty, filters, delete); data `lib/leads/contracts.ts` + `lib/leads/contract-filters.ts`, actions `app/leads/contracts-actions.ts`, seed `scripts/seed-contracts.ts`.
- `components/leads/files/` — Files tab: `lead-files.tsx` orchestrator (grid / list, folders via `?folder=`, selection + bulk bar, upload toast, name / trash / move dialogs, Deleted Files sheet), `file-viewer.tsx` + comments / info panels for `app/leads/[id]/files/[fileId]/`; data `lib/leads/files.ts` + `lib/leads/file-model.ts`, actions `app/leads/files-actions.ts`, seed `scripts/seed-files.ts`.
- `components/leads/notes/` — Notes tab: `lead-notes.tsx` orchestrator (toolbar row = "All Notes & Logs" title + New ▾ + search (REG-293/318), kind chips in the list head (REG-318), list + drafts, note / contact-log editors under a kind header (REG-292), attachments, Auto Fill → Add tasks, delete; editor autofocus follows intent, REG-294); data `lib/leads/notes.ts` + `lib/leads/note-model.ts`, actions `app/leads/notes-actions.ts`, seed `scripts/seed-notes.ts`. Contact-log vocabulary (`OUTCOMES`, `NEXT_STEP_BY_OUTCOME`, `CONTACT_MODES`) lives in `lib/leads/enums.ts`, shared with the Move stage window.
- `components/leads/questionnaire/` — Questionnaire tab: `lead-questionnaire.tsx` orchestrator, question / add / summary cards, Ask the client dialog; data `lib/leads/questions.ts` + `lib/leads/question-model.ts` (also feeds the Overview card's counts), actions `app/leads/questions-actions.ts`, seed `scripts/seed-questions.ts`.
- `components/leads/activity/` — Activity tab: `lead-activity.tsx` (day groups of rows); `lib/leads/activity.ts` derives the feed from every lead table (no event log) — add a branch there when a new record type appears.
- `components/leads/return/` — Return Lead wizard, return details modal, Invite to Portal; `components/qanvast/` + `app/qanvast-ops/` — Qanvast Ops › Leads; data `lib/leads/returns.ts` (+ `returnTags`), `lib/leads/qanvast.ts`, actions `app/leads/return-actions.ts` (returnLead / undoReturn), seed `scripts/seed-returns.ts`.
- `app/company/*` — **Company** (REG-484): no Company page; since One Settings (map 78) Company's pages are Settings' rows: the list `components/company/settings-list.tsx` beside the row on `components/company/company-shell.tsx` (`SETTINGS_GROUPS` in `lib/company/sections.ts`; the menu's door `lib/settings/door.ts`). Live: **Profile** (`components/company/profile-view.tsx`, the company details; the **brand kit** is Templates' first tab since REG-554 — `components/company/templates/brand-kit-view.tsx` at `/company/templates/brand`; both write settings key `brand`, `lib/templates/brand.ts`) and **Templates** (`components/company/templates/*`: the Quotes gallery (Templates lands on it, REG-500) with its toolbar's New ▾ (REG-541: every tab's New ▾ + kebab sit in the tab toolbar, `library-toolbar-actions.tsx`; the L1 header is the title alone) / house styles / Recreate from my current quote, its grid / list toggle (`templates-table.tsx` on the listing's table model, `template-menu.tsx` = the kebab shared by card and row, REG-505); **the libraries** (REG-538): Contracts · Tasks · T&Cs & Notes · Payments on the generic `library-gallery.tsx` (+ `library-header.tsx`, `library-deleted-sheet.tsx`, `pick-one-dialog.tsx`), editors `editors/{task,text,payment}-template-editor.tsx` at `app/(editor)/templates/{tasks,terms,payments}/[templateId]`, data `lib/company/{task,text,payment}-templates.ts`, actions `app/company/{task,payment}-templates-actions.ts` + `app/quotes/text-actions.ts`, tables `payment_templates` (the four presets are rows under their old keys) · `quote_text_templates` (+ created_by · deleted_at) · `task_templates` / `template_tasks` (+ member_ids · tag_ids · due_days), repair R35; every Company page honours `?from=` (`CompanyShell from`)).
- `app/(editor)/templates/[templateId]/` — the **Quote template editor** (REG-485…493, no mock; UI from the Claude Design artifact 5a–5d / 6a–6d corrected, spec in `design-source/context/quote-templates/`): `components/templates/editor/*` (top bar, Structure / Brand / Defaults panes, inspector = five quick controls + More options captioned Table look · Amounts · Sections and pages · Text styles · Placement, publish dialog, history drawer, reference pane, `editor-state.ts` undo history; REG-542: the editor is a `position: fixed` app frame with the document scroll locked, panes are drawers below 1200 (`NARROW`), removes answer with an Undo snackbar, blocks / elements are keyboard stops, the first-visit hint is `om.tpl.hint`; probe `verify-template-editor.cjs`; **REG-569**: canvases lay out their content — text / details / signature elements push down what starts inside them and the header / footer grow (`canvas.tsx` `shifts` + `onMeasure`, the document's `canvasH`), inspector lists are two-line cards, the Insert field menu is a portal with a "Prints as" line (`Txt values`), the left tabs are **Page · Brand · New quotes**, "Add to the page", plain block names; probe `verify-tpl-audit.cjs`). The document model is `lib/templates/model.ts`; house styles `lib/templates/presets.ts`; fields `lib/templates/fields.ts`; the renderer `components/templates/render/*` (`document.tsx` paginates live: canvases in mm for header / footer / cover, flow slices measured then packed; `TemplateThumb` for cards and tiles). Data `lib/templates/queries.ts`, actions `app/company/templates-actions.ts` (create · autosave draft · publish · roll back · default · archive · delete · the quote's template / version / client view), tables `quote_templates` (+ status · version · design / draft JSON) · `quote_template_versions`; repair R31 seeds the brand kit and the three seeded templates' designs. The quote's **Preview** is `app/(editor)/quotes/[quoteId]/preview` (`components/quotes/preview/quote-preview.tsx`, readiness in `lib/templates/readiness.ts`); the quote editor carries the Template card, the update banner and Save as template (`components/quotes/editor/template-bar.tsx`), the live Client view pane (`client-view-pane.tsx`) and the shared picker (`components/templates/template-picker.tsx`, `lib/templates/picker.ts`); the template editor opened from a quote or a lead carries its origin (`lib/templates/origin.ts`, REG-494…497).
- `app/(editor)/quotes/[quoteId]/` — the **Quote editor** (Figma 1271:40301, REG-405…422, specs in `design-source/context/quote-editor/`): a rail-less route group; `components/quotes/editor/` — `quote-editor.tsx` orchestrator (sections order + collapse persisted per quote, General Info autosave, header, anchor tabs, Create strip), `items/*` (the Items table, REG-415/417; the Excel benchmark's keyboard grid `grid-keys.ts` (REG-475), paste / copy `paste-items-dialog.tsx` + `lib/quotes/clipboard.ts` (REG-476), export through the house `ExportDialog` + `lib/leads/export.ts` (REG-478), drag-fill · Cmd+D · `set-value-dialog.tsx` · `lib/quotes/arith.ts` sums · sum row · Find (REG-477; sort by head removed, REG-483); **REG-570…576 (2026-09-23, the Items-table UX audit `design-source/context/quote-editor/03-items-table-ux-audit-2026-09-23.md`)**: the section top (`SectionCard sticky`, `--editor-sticky` on the page) and the column heads (`.headBar`, a sticky bar above the scroller, scroll-synced with an echo guard; `components/om/use-stuck.ts`) hold until the card's end, a sticky sideways scrollbar (`SideScrollbar`), the pointer row drag `row-drag.ts` (`useRowDrag`: lift · slide · settle · into a section · Escape · edge auto-scroll · touch; `commitDrag` in items-section.tsx writes parent + order), the column drag's body follow (`--col-dx` on `[data-drag-root]`), `attention()` after every add (centre · pulse `data-fresh` · caret in the name), "Section label", the faint kebab, hit areas; probe `verify-items-ux.cjs` (47); `items-summary.tsx` = Issuing Entity · totals card · **By category** (REG-532, `categoryShares` in `lib/quotes/math.ts`)), `payments/*` (Payment Schedule, REG-418), `files/*` (REG-419), `text/*` (Terms · Notes, the in-house `rich-editor.tsx`, templates, REG-420), `signature/*` + `activity/*` (REG-421). Data `lib/quotes/*` (`editor.ts` loader, `math.ts` totals, `payments.ts`, `text.ts`, `activity.ts`, `list.ts`), actions `app/quotes/*-actions.ts`, tables `quote_items` · `price_book_items` · `quote_payments` · `quote_files` · `quote_text_templates` · `quote_templates` + members' signatures; repair rules R21…R27. `app/quotes/` (in the shell) = **Tools › Quotes**, the studio-wide list (`components/quotes/list/`); the Create Quote modal is `components/quotes/create-quote-modal.tsx` (REG-412); the rail's Tools popover is `components/shell/tools-popover.tsx` (REG-422).
- `app/quote-x-ray/` — **Quote X-Ray** (REG-529, no mock; the 1.0 tool on 2.0's pieces): `components/xray/xray-workspace.tsx` (setup + progress + recents), `xray-result.tsx` (the record: summary · Say this · Key points · `xray-table.tsx`), `send-dialog.tsx` (WhatsApp draft); engine `lib/xray/compare.ts` (pure), the readable files `lib/xray/reference.ts`, brand notes `lib/xray/brands.ts`, data `lib/xray/queries.ts`, actions `app/quote-x-ray/actions.ts`, table `quote_comparisons`, repair R33, Activity branch. Entry points: the Tools tile, the lead's quick link, the quote editor kebab.
- `app/(editor)/contracts/[id]/` (+ `preview/`), `app/sign/[id]/`, `app/contracts/` (Tools › Contracts, in the shell), `app/(editor)/templates/contracts/[templateId]/`, `app/company/templates/contracts/` — **Contracts** (REG-534): `components/contracts/editor/*` (`contract-editor.tsx` orchestrator, `contract-header.tsx` on the quote header's stylesheet, `doc-editor.tsx` the contenteditable paper + `doc-toolbar.tsx` (Smart Text ▾, eSignatures), `outline-pane.tsx`, `esign-panel.tsx`, `dialogs.tsx` = Send for digital signature · Mark as signed · Edit recipient · Save as template · Automation, `contract-template-editor.tsx`), `render/contract-paper.tsx` (letterhead + resolved chips + signature boxes; preview, signing page, gallery thumbs), `preview/`, `sign/`, `list/contracts-workspace.tsx`, `contract-template-picker.tsx`, `import-contract-dialog.tsx`, `deleted-contracts-sheet.tsx`, `pick-lead-dialog.tsx`; gallery `components/company/templates/contract-templates-gallery.tsx`. Lib `lib/contracts/` (`tokens.ts` chips · sign fields · outline · resolve, `agreement.ts` the seeded copy, `model.ts` signing link + WhatsApp draft, `queries.ts` server-only). Actions `app/contracts/actions.ts` (+ `read-actions.ts`), `app/company/contract-templates-actions.ts`; tables `contracts` (+ document columns) · `contract_templates` (migration 0026); repair R34; the tab `components/leads/contracts/*` keeps the listing, its table takes a Lead column for the studio list (`contractColumnDefs(withLead)`).
- `app/leads/` — listing (`workspace.tsx` owns all listing state, stage-policy helpers `requestStageChange` / `blockedReason` / `journeyIdx`), imports, actions. `app/settings/` — Settings, the studio's rules (modules Studio · Lead management · Quotes & pricing · Notifications on Company's frame, REG-645).
- `components/leads/` — table, kanban, `lead-cards.tsx` (the ≤767 listing, REG-299), toolbar, filters, lead form, import wizard, review sheet, tasks/assign popovers, move-stage wizard + panels + dialogs.
- `components/om/` — DS-faithful primitives (text field, date picker/fields, portal menu, tooltip, snackbar, choice card, confirm dialog, read-only scope, chip rail, scroll pagers, `applied-dot.tsx` for scope pills off their default — REG-295; `thumb.module.css` = the one square thumbnail every table and the quote Items compose, REG-820). `components/shell/` — rail, shell, header, skeletons, `maison-ai.tsx` (the FAB + sheet, once for every page in the shell, REG-507; `lib/maison-ai.ts` is the suggestions store), `mobile-nav.tsx` (`MobileChrome`: the ≤767 top bar + bottom dock + More sheet, REG-298/300).
- `lib/leads/` — enums, queries (`LeadRow` incl. `stageData`, `resumeStage`), stage data + validation, filters, view prefs. `lib/settings/`, `lib/forms.ts` (MSG), `lib/format.ts` (strict date parsers), `lib/db/baseline.ts`.
- `design-source/` — **`DESIGN.md` (the design counterpart of this file: mock index with node ids, DS specs, interaction rules, copy vocabulary)**, `REGISTER.md` (decisions, REG-1…), `context/page-checklist.md`, `verify/` (banked screenshots), mock notes. **Parity audits vs 1.0** (the programme started 2026-09-24, REG-605): `context/parity/` — one audit per module (Leads first: definitions, mismatches, the feature matrix, the data port plan, questions, rounds) plus `leads-1.0-inventory/` (the five readers' full inventories); **quote templates second** (`03-quote-templates-1.0-to-2.0-audit-2026-09-24.md` + `quote-templates-1.0-inventory/`, REG-615; answered REG-616, built REG-617…620), then the quote editor, X-Ray, Contracts and the other template editors; the 1.0 repo is the sibling `qanvast-id-tool`, the owner runs it on :3001; nothing from an audit is built until the owner marks it.
- Ideation artifacts (claude.ai): stage-movement rethink page, stage-flow playground, stamp-card playground — the "stamp card" (one box per stage) is the direction the user liked; not built.

### Rounds (one file each in `design-source/context/map/`)

- 01 · Round 1 of the testers' asks → `01-round-1-of-the-testers-asks.md`
- 02 · The studios' requests → `02-the-studios-requests.md`
- 03 · The Leads round → `03-the-leads-round.md`
- 04 · Parity round 1 (REG-607, 2026-09-24) → `04-parity-round-1.md`
- 05 · Parity round 2 (REG-608, 2026-09-24) → `05-parity-round-2.md`
- 06 · Parity round 3 (REG-609, 2026-09-24) → `06-parity-round-3.md`
- 07 · Parity round 4 (REG-610, 2026-09-24) → `07-parity-round-4.md`
- 08 · Parity round 5 (REG-611, 2026-09-24) → `08-parity-round-5.md`
- 09 · Parity round 6 (REG-612, 2026-09-24) → `09-parity-round-6.md`
- 10 · Parity round 7 (REG-613, 2026-09-24) → `10-parity-round-7.md`
- 11 · Consistency audit (REG-614, 2026-09-24) → `11-consistency-audit.md`
- 12 · Quote templates parity (REG-615…620, 2026-09-24) → `12-quote-templates-parity.md`
- 13 · Quote editor parity (REG-621…628, 2026-09-24 → 25) → `13-quote-editor-parity.md`
- 14 · Contracts parity (REG-629…635, 2026-09-25) → `14-contracts-parity.md`
- 15 · Quote X-Ray parity (REG-636…642, 2026-09-25) → `15-quote-x-ray-parity.md`
- 16 · Accounts Setup → Settings parity (REG-643…648, 2026-09-25) → `16-accounts-setup-settings-parity.md`
- 17 · Price book parity (REG-649…655, 2026-09-25) → `17-price-book-parity.md`
- 18 · The UI consistency sweep (REG-656…660, 2026-09-25) → `18-the-ui-consistency-sweep.md`
- 19 · The price book inside the quote editor (REG-662, 2026-09-25) → `19-the-price-book-inside-the-quote-editor.md`
- 20 · Folders (REG-663…665, 2026-09-25) → `20-folders.md`
- 21 · View as + the UAT (REG-667…669, 2026-09-25) → `21-view-as-the-uat.md`
- 22 · AI Visualizer (REG-671…684, 2026-09-25) → `22-ai-visualizer.md`
- 23 · The AI Visualizer's pixel-level audit (REG-685…698, 2026-09-26) → `23-the-ai-visualizer-s-pixel-level-audit.md`
- 24 · AI credits & plans (REG-699…706, 2026-09-28) → `24-ai-credits-plans.md`
- 25 · Ghosts, one per page (REG-708, 2026-09-28) → `25-ghosts-one-per-page.md`
- 26 · The studio-wide search (REG-709, 2026-09-28) → `26-the-studio-wide-search.md`
- 27 · Keyboard shortcuts (REG-711…717, 2026-09-28) → `27-keyboard-shortcuts.md`
- 28 · Consistency programme + the design checks (REG-725…726, 2026-09-29) → `28-consistency-programme-the-design-checks.md`
- 29 · First-run empty states (REG-735…737, 2026-09-30) → `29-first-run-empty-states.md`
- 30 · The UX audit and its build (REG-738…818, 2026-09-30) → `30-the-ux-audit-and-its-build.md`
- 31 · Projects, money in and the client portal — BUILT (REG-911…1065+, 2026-10-05 → 06) → `31-projects-money-in-and-the-client-portal-built.md`
- 32 · Projects — the gaps build (REG-1168…1358, 2026-10-07 → 08) → `32-projects-the-gaps-build.md`
- 33 · One home per thing (REG-1360…1380, 2026-10-08) → `33-one-home-per-thing.md`
- 34 · Lead ↔ Project parity (REG-1381…1444, 2026-10-08) → `34-lead-project-parity.md`
- 35 · Projects & Finance, simplified (REG-1445…1559, 2026-10-09 → 10) → `35-projects-finance-simplified.md`
- 36 · Projects & Finance — everything in 1.0 (REG-1560…1671, 2026-10-10) → `36-projects-finance-everything-in-1-0.md`
- 37 · The pending 1.0 modules, built one after the other (REG-1672…, 2026-10-11 →) → `37-the-pending-1-0-modules-built-one-after-the-othe.md`
- 38 · S43 + S44 — the pending ledger, UAT rows 246+ and the team's sections prototype (REG-2284…2437,… → `38-s43-s44-the-pending-ledger-uat-rows-246-and-the.md`
- 39 · S45 — "build everything and complete it" (REG-2438…2476, 2026-10-17) → `39-s45-build-everything-and-complete-it.md`
- 40 · S46 — what a 1.0 user can't find, fixed (REG-2478…2522, 2026-10-19) → `40-s46-what-a-1-0-user-can-t-find-fixed.md`
- 41 · Dane's Items-sections round (REG-2525…2539, 2026-10-20, merged 2026-10-23 from `uat-dane-2026-1… → `41-dane-s-items-sections-round.md`
- 42 · Quotes on the move (REG-2540…2598, 2026-10-22) → `42-quotes-on-the-move.md`
- 43 · Contracts on the move (REG-2603…2654, 2026-10-22 → 23) → `43-contracts-on-the-move.md`
- 44 · Leads on the move (REG-2657…2734, 2026-10-23; the audit's blockers REG-2655 · 2656 fixed ahead) → `44-leads-on-the-move.md`
- 45 · The whole-app responsiveness audit (REG-2810…2898, 2026-10-23 → 24, overnight) → `45-the-whole-app-responsiveness-audit.md`
- 46 · Floorplan to 3D Isometric — 1.0's module, its own page again (REG-2800…2804, 2026-10-23) → `46-floorplan-to-3d-isometric-1-0-s-module-its-own-p.md`
- 47 · The Dashboard, redesigned (REG-2930…3069, 2026-10-26 → 27) → `47-the-dashboard-redesigned.md`
- 48 · The calm UI build — the whole app, simpler and one vocabulary (REG-3075…3372, 2026-10-27 → 28) → `48-the-calm-ui-build-the-whole-app-simpler-and-one.md`
- 49 · The restore — everything the calm build removed, back (REG-3444…3597, 2026-10-31) → `49-the-restore-everything-the-calm-build-removed-ba.md`
- 50 · The studios' UAT rows 246–655, Quotes first (REG-3600…, 2026-11-01 →) → `50-the-studios-uat-rows-246-655-quotes-first.md`
- 51 · The studios' UAT rows 246–655, module 2: Leads & tasks + Projects on the move wave 1 (REG-4044…… → `51-the-studios-uat-rows-246-655-module-2-leads-task.md`
- 52 · The studios' UAT rows 246–655, round 4: the remaining modules (REG-4420…4432 · 4450…4467 · 4480… → `52-the-studios-uat-rows-246-655-round-4-the-remaini.md`
- 53 · The simplify pass (REG-4560…4566 · 4580…4586 · 4600…4608, landed 2026-11-03) → `53-the-simplify-pass.md`
- 54 · The pending pass — every held item with a written recommendation, built to it (REG-4620…4627 ·… → `54-the-pending-pass-every-held-item-with-a-written.md`
- 55 · The pending calls build — every open call and every 1.0 line since 15 Oct, drawn then built (RE… → `55-the-pending-calls-build-every-open-call-and-ever.md`
- 56 · The pending items after Cut 4, and a studio's own lead stages (REG-4987…5032, 2026-11-04) → `56-the-pending-items-after-cut-4-and-a-studio-s-own.md`
- 57 · Yash's designs, built in 2.0 (REG-5082…5220, 2026-11-05 overnight) → `57-yash-s-designs-built-in-2-0.md`
- 58 · Cut 8 — Yash's answers on the Cut 7 page, and a studio's ask for volume tiers and sorting (REG-… → `58-cut-8-yash-s-answers-on-the-cut-7-page-and-a-stu.md`
- 59 · Dane's Measurements round (REG-5330…5345, 2026-11-06, merged from `uat-dane-2026-10-01` on Vick… → `59-dane-s-measurements-round.md`
- 60 · Cut 9 — "all as recommended" on Cut 8's questions and Dane's list, plus what 1.0 landed since t… → `60-cut-9-all-as-recommended-on-cut-8-s-questions-an.md`
- 61 · A deleted project on its client's portal (REG-5442…5456, 2026-11-12 → 13 — Yash's rule, Vicky's… → `61-a-deleted-project-on-its-client-s-portal.md`
- 62 · The menu, and Settings › Menu (REG-5460…5488, 2026-11-19 → 20, committed `79dbe347` + the regre… → `62-the-menu-and-settings-menu.md`
- 63 · To-dos round 2 + the Calm screens standard (REG-5490…5576, 2026-11-20, uncommitted) → `63-to-dos-round-2-the-calm-screens-standard.md`
- 64 · The to-do consistency round (REG-5577…5657, 2026-11-20 night, uncommitted) → `64-the-to-do-consistency-round.md`
- 65 · The Calm screens round 3 — the Leads listing, a project for a Designer, a lead's Overview (REG-… → `65-the-calm-screens-round-3-the-leads-listing-a-pro.md`
- 66 · The Calm screens round 4/5 — the Quotes list, the Dashboard's own order, Urban Home's sheet — a… → `66-the-calm-screens-round-4-5-the-quotes-list-the-d.md`
- 67 · Round 6 — every pending question to its recommendation (REG-5900…5980, 2026-11-22, uncommitted) → `67-round-6-every-pending-question-to-its-recommenda.md`
- 68 · The Dashboard as "Today" (option C + A's fixes) — BUILT, THEN REVERTED on his word (REG-6091, 2… → `68-the-dashboard-as-today-built-then-reverted-on-hi.md`
- 69 · A to-do's doors, OpenMaison's menu for new studios, and "Apps" (REG-6100…6122, 2026-11-23, unco… → `69-a-to-do-s-doors-openmaison-s-menu-for-new-studio.md`
- 70 · Round 9 — a project with no Overview, the lists on All, and Urban Home Design as a second studi… → `70-round-9-a-project-with-no-overview-the-lists-on.md`
- 71 · Round 10 — the consistency round: repeats and inconsistencies fixed across the app, and Demo St… → `71-round-10-the-consistency-round-repeats-and-incon.md`
- 72 · A project's page is a studio setting — OpenMaison's standard for Demo Studio, Schedule first fo… → `72-a-project-s-page-is-a-studio-setting-openmaison.md`
- 73 · Round 12 — every pending call built to his answers (REG-6540…6622, 2026-11-25 → 26, uncommitted) → `73-round-12-every-pending-call-built-to-his-answers.md`
- 74 · Round 13 — Vicky's fixes on round 12's list (REG-6630…6695, 2026-11-26, uncommitted) → `74-round-13-vicky-s-fixes-on-round-12-s-list.md`
- 75 · Round 14 — the Projects module polished at every width (REG-6700…6873, 2026-11-26, uncommitted) → `75-round-14-the-projects-module-polished-at-every-width.md`
- 76 · Round 15 — round 14's calls built as recommended, and the client's name underlined (REG-6880…6922, 2026-11-27, uncommitted) → `76-round-15-round-14-s-calls-built-as-recommended.md`
- 77 · The studio knobs — OpenMaison's standard for every studio, a studio's own asks as knobs (REG-7000…7082, 2026-11-27, uncommitted) → `77-the-studio-knobs.md`
- 78 · One Settings — Company and Settings become one place; Finance and Reports places of their own (REG-7083…7173, 2026-11-27 → 28, uncommitted) → `78-one-settings.md`
- 79 · The speed pass — measured; two read savings tried and withdrawn on the regression's findings; four unused files removed (REG-7174 · 7175 · 7181, 2026-11-28, uncommitted) → `79-the-speed-pass.md`
- 80 · The code cleanup — unused declarations removed, nothing visible changed (REG-7183, 2026-11-28, uncommitted) → `80-the-code-cleanup.md`
- 81 · The open items — Members' verb rests Projects, Quote rules in the studio's word, the speed savings back, the rest of the cleanup (REG-7186…7193, 2026-11-28, uncommitted) → `81-the-open-items.md`
- 82 · The studio menu — one Settings, with Marketplace and Reports, in the studio menu for every studio; the open list as recommended (REG-7194…7199, 2026-11-28, uncommitted) → `82-the-studio-menu.md`
- 83 · The phone pass — every module redesigned for a phone, and the desk ↔ phone parity check (REG-7200…7442, 2026-11-29 overnight, uncommitted) → `83-the-phone-pass.md`
- 84 · Studio notifications as 1.0 has it — one row per area (Reminders first), the quiet start as OpenMaison's standard, Your clients compact; nothing beyond 1.0 (REG-7443…7467, 2026-11-30) → `84-studio-notifications-as-1-0-has-it.md`
- 85 · The sales demo — the demo-readiness audit's ten stoppers fixed as recommended: no real names, believable costs, a first screen on top of its work, the client's cards that add up, a sales build flag (REG-7468…7472, 2026-11-30, uncommitted) → `85-the-sales-demo.md`
- 86 · The sales demo, round 2 — the audit's remaining rows in five lanes: a studio that isn't a Qanvast partner (`qanvastPartner`), one to-collect, the Going quiet scope, Esc never leaves a record, R209's demo data and the presenter's files and the pending items after it (REG-7480…7920, 2026-12-01) → `86-the-sales-demo-round-2.md`
- 87 · The sales demo's leftovers — the Leads table held upright, the last real brands, the Visualizer's wall note, the presenter's kit walked and its faults fixed (a non-partner studio reads no "Qanvast", project numbers no longer skip) (REG-7951…7987, 2026-12-03) → `87-the-sales-demo-leftovers.md`
- 88 · Round 19 — the whole-app audit built as recommended: one approval mark, scroll edges and end room, sheets that follow the finger, the full-height bell with chips, the Settings head, Dyel's VO from a signed quote, 20 overlays on Dialog (REG-8000…8470, 2026-12-03 → 04) → `88-the-whole-app-audit-built.md`

## Icons (self-hosted subset)

Icons are the Material Symbols variable font, **self-hosted and subsetted** (REG-207): `public/fonts/material-symbols-{rounded,outlined}.subset.woff2`, declared in `app/globals.css`, preloaded in `app/layout.tsx`. `public/fonts/ICONS.txt` lists every icon name inside.

**Using an icon name that is not in that list renders the literal word.** After adding one, re-subset:

```bash
# 1. download the full fonts from the Google CSS API (see the URL in git history of app/layout.tsx)
# 2. resolve each name through the font's ligature table (names like `people_alt` are aliases → glyph `group`)
# 3. subset:  python3 -m fontTools.subset <full>.woff2 --glyphs=<resolved glyphs + .fill variants> \
#      --text=abcdefghijklmnopqrstuvwxyz_0123456789 --layout-features=liga,calt,rlig,rclt --no-layout-closure \
#      --flavor=woff2 --output-file=<out>.woff2 --no-hinting --desubroutinize --notdef-outline
# 4. verify: every `.msr`/`.mso` span must be as wide as its font-size (a missing glyph renders the whole word)
# Notes (2026-09-16): the ligatures live in `rlig`; the FILL=1 swap to an icon's `.fill` glyph lives in `rclt` FeatureVariations, so keep
# `rclt` and list every `.fill` glyph — and an icon without a `.fill` glyph or FILL deltas (e.g. `task_alt`) can never render filled;
# pick another (the rail's Tasks uses `task`). fontTools: `pip3 install --user fonttools brotli`.
```

## Verification recipe

```bash
npx tsc --noEmit -p . ; npx eslint app components lib
npx next build && (DATABASE_URL=file:$S/test.db npx next start -p 3011 &) ; sleep 4   # the DB on the command itself — a shell `export` does not survive to the next tool call (2026-09-18: a rebuilt :3011 without it wrote test rows into local.db)
NODE_PATH=$PWD/node_modules node <scratchpad>/verify-*.cjs   # Playwright, 1440×1024
pkill -f "next start -p 3011"
```
Before every commit: `bash design-source/verify/regression/commit-set.sh` (≈20 min, no yes; it builds a fresh base and stops when a shared piece changed). The full regression (302 probes, ≈2.5 h on four workers) — **only before a handoff or after a shared piece changed, on Vicky's yes** (How we work, rule 8). Propose the set with `node design-source/verify/regression/select.cjs landing <files> --why` (a smoke set + the probes whose pages import the change, or FULL). Run it on a fresh scratch base — migrate + restore into `RUN_DIR`, never `prepare.cjs` (it copies the live local.db) — with `node …/run.cjs <port> <ids…>` per worker (four at most, `lanes/heavy.sh` caps the machine) and `node …/tally.cjs` (read exit codes); the Mac plugged in or the lid open (a closed lid on battery sleeps mid-run). A probe's inputs live in `probes.cjs`; the lane scripts in `design-source/verify/regression/lanes/`. Kill test servers with `lsof -ti tcp:<port> -sTCP:LISTEN` only.

Responsive checks: 390×844 and 768×1024 with `isMobile: true, hasTouch: true` (that is what makes `(hover: none)` true — touch rules apply on touch tablets too, REG-307), 768, 1025 and 1440 with a mouse (1440 byte-identical to baselines), plus the overflow gate at 320. Breakpoints: mobile ≤767 · tablet 768–1024 · desktop ≥1025 (REG-315). Playwright gotchas: `aria-disabled` elements refuse `.click()` (use `{ force: true }` — not an app bug); locator `has:` needs a page-relative inner locator; card locators like `[class*="card"]` also match `cardHead` (use `[class*="__card"]` + `.first()`); scroll a card into view before measuring; the DS Switch's real input is hidden — click its wrapping label.
