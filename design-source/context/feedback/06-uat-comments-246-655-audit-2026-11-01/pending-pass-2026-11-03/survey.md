# Pending survey — every held, unbuilt item with a written recommendation (2026-11-03)

> **Read first (added at the landing, 2026-11-03):** this survey was written before the pending pass. Its §1 and the four *Borderline* items were built by PQ · PL · PH · PP and the landing (REG-4620…4627 · 4640…4654 · 4660…4667 · 4680…4685 · 4700…4704); §0's simplify pass landed the same night (REG-4560…4608). §2–§4 stand: the studios', the developers' and Vicky's own. The four packages' outcomes are beside this file (`outcome-pq.md` · `outcome-pl.md` · `outcome-ph.md` · `outcome-pp.md`).

Read-only survey of the repo at `main` (`a2e73a51` + Vicky's uncommitted tree). REGISTER ends at **REG-4543**.
Paths: `UQ` = `.claude/calm-build/uq`, `FB` = `design-source/context/feedback/06-uat-comments-246-655-audit-2026-11-01`,
`UI` = `design-source/context/ui-audit-2026-10-27/build`, `RW` = `design-source/context/responsive/whole-app-audit-2026-10-23`.

## 0 · Read first: the simplify pass is built but NOT in main
SQ · SL · SC (REG-4560…4566 · 4580…4585 · 4600…4608) are built in worktrees `op-uq-SQ/SL/SC`, merged and **staged in `op-uq-LAND7`**
(75 paths, uncommitted, branch `uat-simplify-2026-11-02/land`). Main has none of it (no REG-4560+ in REGISTER, CLAUDE.md still says
"proposed, not built"). Landing it is the first pending job. Its own questions are all "keep as built" (`UQ/SQ/outcome.md:75-84`,
`UQ/SL/outcome.md:63-82`, `UQ/SC/outcome.md:108-120`) — nothing to build from them.

---

## 1 · BUILD — a written recommendation, inside the prototype, no studio input (13)

### Quotes
- **B-Q1 · One dialog for Mark as confirmed / signed on a graded quote.** `UQ/C/outcome.md:95-97` ("Recommend one dialog later — the grade
  choice inside the first"); `FB/held-questions-cut-1…:75`. Today the house ConfirmDialog, then `GradePickDialog`. Touches
  `components/leads/quotes/use-quote-status.tsx`, `components/quotes/grades/grade-pick-dialog.tsx` (fold the pick into the confirm body);
  check the contract's Mark as signed (`components/contracts/editor/dialogs.tsx:224` already asks inline). **S**, no schema.
- **B-Q2 · Company › Price book item dialog shows "Built from n parts".** `UQ/B34/outcome.md:95-97` ("Recommend a later round shows 'Built
  from n parts' … it needs a drawing"); cut-1:60-61. Not built (no "Built from" anywhere). Touches `components/company/price-book/item-dialog.tsx`,
  `lib/company/price-book.ts` (read `price_book_items.lines_json` parts). Read-only line; parts still change in a quote. No mock — house pieces. **S–M**, no schema.

### Leads
- **B-L1 · The AI brief's scripted figures read the studio's records, or drop.** `UQ/LB/outcome.md:97-98` (+ `:66` "held (Q9)");
  cut-1:162-163. Still in `lib/leads/briefs.ts:113-122` ("3.1× more often", "sits in your studio's sweet spot", "2.2× more often",
  "Budget fit · strong match" — marked "Mock verbatim (858:24867)", REG-169). Derive the rates from `stage_logs` / won leads' budgets, or
  remove the figure when there are too few records. Visible copy off the mock → register row. **M**, no schema.

### Projects / client portal
- **B-P1 · The client's floor plan on the portal, read-first on a phone (PK3's P-14 treatment).** `UQ/PK3/outcome.md:70-71` ("worth the
  same treatment later"); cut-2:57. Untouched: `components/portal/floor-plan/portal-floor-plan.tsx` (no `useSheetLayout` / PaperViewer).
  Reuse PK3's read-first frame (`components/projects/floor-plan/*`) / the house `paper-viewer.tsx`. **M**, no schema.
- **B-P2 · A registration's certificate (PDF or photo) on Company › Profile, shown on the Navigator's record.** `UQ/PJ/outcome.md:100-101`
  ("Recommendation: an optional certificate … needs his OK for the Profile row"); cut-2:87-88. Touches
  `components/company/profile-view.tsx` (Registrations row), `lib/compliance/studio-actions.ts` (settings key `compliance_studio`, JSON),
  `components/compliance/navigator.tsx`. Storage: the bytes need a home (no studio-level file store for PDFs today; `studio_pictures` is
  pictures) → likely one **additive table or column** + a serving route. **M**.

### Company / Settings
- **B-S1 · "Use the quieter defaults" on Settings › Notifications** (for studios that saved 1.0's "everything on"). `UQ/LC/outcome.md:117-119`
  ("Recommendation: a one-press … later"); cut-1:173-174. Not built (no "quieter" in `app/settings`). Touches
  `app/settings/notifications-settings.tsx`, the notifications setter in `app/settings/actions.ts`, defaults in `lib/notifications/model.ts`.
  Undo snackbar. **S**, no schema. (Per-role email defaults: not recommended.)

### Shell / house pieces
- **B-H1 · The Maison AI button's "stay" keyed on keyboard focus only.** `UQ/PK1/outcome.md:85-87` ("Recommendation: key the stay on keyboard
  focus (`:has(:focus-visible)`) — a later call, it changes REG-286's reach"); cut-1:193-194. Still `:not(:focus-within)` in
  `components/shell/maison-fab.module.css:57, 66, 76-77, 116-120`. **S**, no schema.
- **B-H2 · Offline-aware errors: hand-written "please try again" moved onto `couldnt`.** `UQ/SH/outcome.md:105` ("Recommend a later sweep
  moving them onto `couldnt`"); cut-2:116-117. ~354 occurrences in 137 files under `components/` + `app/` (e.g. `components/portal/bell.tsx:104`);
  the helper is `components/leads/tasks/use-run.ts:43`. The outcome names dialogs' inline errors; snackbars are the same family. **L** (mechanical), no schema.
- **B-H3 · Print sweep of the other papers at A4 + the four JS breakpoint stores on `screenOnly`.** `UQ/F/outcome.md:107-112` (recommendation:
  "the JS breakpoints ignore print … then a sweep of every paper's print at A4"); the house half is built (REG-4030/4031); the rest is
  `UQ/LAND2/outcome.md:109` "Left for later": invoices, receipts, purchase orders, selection receipts not checked; own `matchMedia` stores in
  `components/leads/detail/info-column.tsx`, `components/projects/choices/project-choices.tsx`, `components/visualizer/editor/describe-box.tsx`,
  `components/shell/shortcuts/shortcuts-layer.tsx`. Screen unchanged. **S–M**, no schema.

### Files
- **B-F1 · A phone's photo run: *Take another* reuses the run's "Who sees it" answer.** `UQ/CC/outcome.md:116-118` ("…for a phone's photo
  run let *Take another* reuse the run's answer (built: each photo asks again)"); cut-2:135-136. Touches
  `components/leads/files/use-file-upload.tsx:68` (`photos.again`). **S**, no schema.

### Tools
- **B-T1 · The Visualizer's sample rooms made ahead in all 25 looks (moodboards say "no sample room" for 20).**
  `UQ/SH/outcome.md:117-118` ("Recommend making the sample rooms' looks for the rest ahead with the engine's restyle
  (`scripts/viz/sample-looks.mts`, by rule, no model)"); cut-2:127-128. Extend `LOOK_STYLES` (`lib/visualizer/sample-rooms/shape.ts:10`, today 5),
  run the script (3 rooms × 20 looks ≈ 60 JPEGs into `public/visualizer/samples/<room>/`), `lib/maison-ai/board.ts:12` reads them. Check the
  Visualizer's own Style cards don't change by the extended list. **M** (assets), no schema.

### Docs (Vicky's files)
- **B-D1 · C-122's leftovers: "My Items" / "My Sections" → the Price book's "Items" / "Sections".** `UI/calls-for-vicky.md:29` ("Left for you
  (your files): the UAT story steps (ch3 · ch6 · ch10 · ch11 · ch3-files), FROM-1.0-TO-2.0.md, DESIGN.md"). Still there: `FROM-1.0-TO-2.0.md`
  (12, e.g. :22, :163-164, :251-252, :1210-1238), `design-source/DESIGN.md` (4), `design-source/uat/story/ch3.json` (11) · `ch6` (3) · `ch10` (2) ·
  `ch11` (1); rebuild the workbook (`build_uat.py`); the Google Sheet mirror stays his. Keep 1.0's own names where a row maps 1.0 → 2.0. **S**.

### Borderline — a defect against a house rule, but no written recommendation (decide in one line each)
- **Stand-in words vs buttons:** `SIMULATED_WORDS.email` / `.meta` say "Simulate an enquiry" / "Simulate a form submission" while the
  buttons read "Try it" — `lib/services/registry.ts:288-289` vs `components/company/integrations-view.tsx:212, 245`. Found, not changed:
  `UI/restore-2026-10-31/README.md:145`. Obvious fix: the sentence says "Try it". **S**.
- **Money tables' frozen right column has no scroll shadow** (house rule: 1px edge at rest, shadow while scrolled). `UQ/PK4/outcome.md:88`;
  cut-2:72. The shared table (`components/company/plan/credits-table.tsx`, CreditsTable) needs its own scroll state. **S–M**.
- **Tasks' two views at 390: "Compliance" sits partly under the fade.** `UQ/PK2/outcome.md:82-83`; cut-2:30-31 ("a pill for two views too
  would answer it" — offered, not recommended). `components/projects/project-views.tsx`. **S**.
- **Three `react-hooks` lint errors in `components/quotes/editor/quote-editor.tsx`** (impure calls in render, a ref written in render) —
  cut-1:199-200; present since `921dbd8a`. Code only. **S**.

---

## 2 · STUDIO — needs a studio's answer, files or data
- 634 · 635 Dyel's revised-quote and VO formats; 420 Urban Home's build-up rounding (779.68 vs 779.45, their sheet); 501 UH's contractor list
  per category; 457 UH's draft + tax invoice papers — cut-2:155-159 / `decisions-2026-11-01.md:34-35, 56-59`.
- The 38 setup/data rows (UH · Style ID · Spaces · Dyel · others) — cut-2:164-208.
- Quotes' "waiting on the studios" defaults (Style ID {trade}; UH's green; revision-mark colours/scope; profit before/after GST; daily internal
  columns; markup entry; contractor per section (not built); peer-approval rules; roles per project Q-B5 (not built); who countersigns,
  signer per company (not built); parts / sub-lines; areas — site-visit measuring and area cost/sell formulas (not built); two grades' ten
  defaults) — cut-1:83-129; `UQ/R6:79-85`, `R7:71-78`, `R8:87-93`, `B34:101-107`, `B2:82-88`, `C:98-109`.
- QP1 Q-2 (row 518 big room images → tell UH a section note's picture is the room image) `UQ/QP1/outcome.md:11-15`; QP2 486 static payment table
  (b only if UH insists) and a 7th kit colour (ask UH) `UQ/QP2/outcome.md:103-114`; QS1 414 the rule's GST basis (ask UH)
  `UQ/QS1/outcome.md:118-119`; QS2 620 (a) set UH's templates' gates off (setup) `UQ/QS2/outcome.md:123-125`.
- PJ 408 Qty = headcount? (ask UH; would need a "people" number) `UQ/PJ/outcome.md:112-113`, cut-2:82-83; PJ 468 "We sub-contract this one"
  only "if that matters" `PJ:95-99`.
- FN 560 keep the % only if Style ID prints it `UQ/FN/outcome.md:99-101`; FN 561 a bills selection column only if studios ask `FN:104-106`;
  FN 409 separate Suppliers / Contractors only if UH asks again `FN:113-114`.
- LC 655 a per-type "family" field "later, if studios add many" `UQ/LC/outcome.md:109-112`; LC 597 Custom range on other reports "if a studio
  asks" `LC:115-116`; LC 336 confirm WhatsApp-on-assignment with Spaces `LC:122`.
- SH 632 which palettes Builders Plus sells (all 25 behind "More looks"?) `UQ/SH/outcome.md:111-112`; SH 650 a "Moodboards" folder / boards
  for Marketing only if studios want `SH:119-122`.
- QS2 551 hand a leaver's personal Price book items to the studio "if wanted later" `UQ/QS2/outcome.md:128-129`.
- s42 ledger HIS ACTION: H-04 the checkout GST line (finance sign-off), H-05 a real Homematch lead sheet —
  `design-source/context/parity/30-pending-modules-build-2026-10-11/s42/pending-ledger.md:107-108`.

## 3 · DEV — developers / a real provider / Yash
- 605 WhatsApp from the studio's own number (delivery layer) — cut-2:161-162.
- LA 369 · 607 1.0's vision model in the `picture-reader` slot (`setPictureReader`), any language; a model proposing a Remarks line —
  `UQ/LA/outcome.md:94-105`; cut-1:144-145.
- SH 416 a heartbeat ping (rec: keep `navigator.onLine`) `UQ/SH/outcome.md:107-108`; SH 632 room names + scale need an image model's
  Top-down take of the HDB 4-Room (`SH:113-114`) — also see DROPPED (the sample renders).
- Contracts on the move: a server-side PDF of a photographed contract is the S34 seam (`responsive/contracts-on-the-move-2026-10-22/outcome-c4.md`).
- FROM-1.0-TO-2.0.md §9 #5 Dodo env names, #6 Price book photo storage, #7 Accounting refusal as every action family's first line
  (`FROM-1.0-TO-2.0.md:651-653`).
- s42 HIS ACTION: H-02 mirror the UAT into the Google Sheet, H-03 branch protection — `s42/pending-ledger.md:105-106`.
- Floorplan to 3D: names/scale render path is the image model's contract (`services.md`).

## 4 · NO-REC — a pure question, no recommendation written (you decide)
- **Restore ▲ (2026-10-31)** `UI/restore-2026-10-31/README.md:87-146` — reply with R-numbers: the four reversals of approved calm-build
  choices (one-press confirm R-125/272, Send · Confirm · Remind for every viewer R-275, one-press Mark as sent R-192/193, the docked phone
  composer R-63); ~17 old problems back with their rows (R-182, R-175, R-178…180, R-197, R-200, R-203, R-225, R-16/17, R-05, R-08, RS6 cut-offs,
  R-41/55, R-73/77/87, R-76, page lengths, R-114); "Open to new leads" vs "Take new leads" (R-12, :123); Profile's two Saves (:124); keep or
  drop the ⋮ second doors (:130-136); lock a signed quote's lines and T&Cs too, as 1.0 (:143-144). (R-139 the floor-plan tools wrapping on a
  phone is likely superseded by PK3's More ▾, REG-4320…4334 — check.)
- **Leads on the move:** Undo on Approve All Clean (A-25; would hard-delete the leads just made) —
  `responsive/leads-on-the-move-2026-10-23/outcome-l3.md:42, 76`.
- **Quotes on the move:** a dialog's 12px subtitle on a phone (the house `SurfaceHead`; P-08 says ≥14) —
  `responsive/quotes-on-the-move-2026-10-22/outcome-k5.md:53`; Send ▾ in the bar on a phone too (`outcome-k3.md:23`).
- **Whole-app:** a way to the timeline from ⋮ on an upright tablet's Schedule (`RW/outcome-c2.md:143-144`); Activity — the day marker
  left-aligned (`RW/outcome-a.md:30-33`), one Notes glyph (reverses REG-278, `:34-36`), 40px day markers (`:45-46`).
- **Projects on the move (cut-2):** Create in ⋮ for the lead too (P-07, :32); phone cards at 768 upright for the listing (P-11, :39-40);
  `interactive-widget=resizes-content` in `app/layout.tsx` (P-15, :60-61; `UQ/PK3/outcome.md:76-77`).
- **s41b sweep:** draw the website's module FAQs (`lib/site/platform.ts` `MODULE_FAQS`) —
  `parity/30-…/s41b/sweep-pages.md:415`; a studio-wide "everyone gets a digest" switch (his "daily digest" hold) — `s42/pending-ledger.md:91`.
- **FROM-1.0-TO-2.0.md §9:** #1 1.0's revision rows → `quote_versions` port rule; #2 `preview_token` → `view_token` or `confirm_token`;
  #4 1.0 "accounting"-only members (the map leans "most likely Accounting"); #8 1.0's 394 furniture models (content port) —
  `FROM-1.0-TO-2.0.md:647-655`.

## 5 · DROPPED / SUPERSEDED
- R-190 (signed quote's Template "Change") → REG-3425…3427; R-226 ("Fax:" in Letter) → R181 / REG-3424, the studio's deleted copy left as
  is by his call — `UI/removed-list.md:4, 266, 302`, `UI/calls-for-vicky.md:33-39`.
- Calm build C-01…C-130 — every call closed 2026-10-28; Next build done 2026-10-31 (REG-3422…3443) — `UI/calls-for-vicky.md:15-41`.
- Dashboard redesign ▲ — all decided (REG-3065…3069), the dash-d1 ghost fixed (REG-3440/3441) — `dashboard-redesign-2026-10-26/README.md:129-149`.
- Whole-app audit ▲ / "still his" — all decided and built 2026-10-24 (REG-2899…2929) — `RW/calls-2026-10-24.md`; scope pill at 320
  built (`components/om/scope-pill.module.css` tail); outside-person badge on task cards built.
- S42 calls A·1…E·5 + the pending ledger's F1-01…F3-07 — built by S43A…E / S44 / S45 / S46 (e.g. UHD's three dashboards → S45; "Looking
  for your profile?" → S46C; Send for signature on a file → S46D; Auto Fill reads the picture → S43B + LA).
- Accreditation badge catalogue (Platform admin's, excluded) — `s41b/sweep-pages.md:386-392`; Project Types editor → Leads Q-34 + LC's
  Property types (REG-4160s).
- Floorplan to 3D sample renders (10, Weave) — dropped on his word, `UI/calls-for-vicky.md:23`.
- F's print finding → REG-4030 · 4031 (only the other papers remain, B-H3). LA's nested scrim → built (`wizard.tsx:580 LeaveGuard nested`).
  LB's refresh-on-return for To do / owner approvals → built. PJ 583 ACRA on Profile → REG-4540. Round 1 (QP1 · QP2 · QS1 · QS2) questions →
  his 16 answers (`decisions-2026-11-01.md:61-71`), built by F.

## 6 · Built to the recommendation, awaiting his confirmation only (count per file — not pending work)
| File | Count |
| --- | --- |
| `FB/held-questions-cut-1-2026-11-02.md` | 69 Vicky calls (Quotes 31 · Leads 28 · PK1 10) + 50 studio defaults |
| `FB/held-questions-cut-2-2026-11-02.md` | 69 Vicky calls (PK2–4 31 · PJ/FN/SH/CC 38) + studio rows |
| `UQ/R5` 3 · `R6` 8 · `R7` 3 · `R8` 4 · `B34` 4 · `B2` 6 · `C` 3 | in cut-1 |
| `UQ/LA` 11 · `LB` 12 · `LC` 7 · `PK1` 10 | in cut-1 |
| `UQ/PK2` 10 · `PK3` 12 · `PK4` 9 · `PJ` 8 · `FN` 7 · `SH` 12 · `CC` 10 | in cut-2 |
| `UQ/QP1` 3 · `QP2` 4 · `QS1` 8 · `QS2` 7 · `F` 0 | settled by his 2026-11-01 answers |
| `UQ/SQ` 2 · `SL` 7 · `SC` 5 | the simplify pass (in flight, §0) |
| `s42/pending-ledger.md` APPROVE | 30 rows (P-01…P-30) |
| `RW/outcome-a.md` 7 · `outcome-c1.md` 6 · `outcome-c2.md` 5 | ▲ built |
| `responsive/contracts-on-the-move` c1–c4 ▲ | ~25 built |
| `UI/calls-for-vicky.md`, dashboard README | 0 (all closed) |
