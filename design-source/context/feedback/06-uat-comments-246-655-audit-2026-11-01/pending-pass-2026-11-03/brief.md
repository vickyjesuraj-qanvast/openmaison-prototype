# The pending pass (2026-11-03, overnight): every held item with a written recommendation, built to it

**This brief adds to `$U/brief.md`. Read that in full first.** Its §0 (paths: never `MAIN`, never `local.db`; the limiter; one server at a
time), §1 (the repo's rules), §6 (checking your work) and §7 (what you hand back) bind you. `$U/brief5.md` §0 binds you too: **no questions
mid-build** — where something is open, build the recommended answer, keep it reversible, and list it under *Questions for Vicky (held to the
end)* in your outcome.

## 0 · What this is

Vicky, 2026-11-03 ~01:30, going to sleep: **"you take care of everything and also please go through all the pending things and fix it as you
recommended."** A survey of every build record found the items still **held unbuilt where a recommendation was written down**:
`/private/tmp/claude-501/-Users-vicky-Documents-GitHub-openmaison-prototype/5925ce42-6d4b-4f83-b6c8-f3e919c3f6fb/scratchpad/pending/survey.md`
§1 (read your items there — each names the record and line that holds the recommendation; **open that record and read the recommendation in
its own words before you build**). You build those recommendations, nothing more. Items the survey files under STUDIO, DEV or NO-REC are
**not** yours.

The house rules of this programme still hold: **nothing removed** (the restore of 31 Oct: "I don't want to lose anything"), a member's own
choices kept, every route / handle (`data-testid` · `data-kb` · `aria-label`) / shortcut / ⌘K entry kept, ≥1025 changes only where an item
names the desk, generic across 2.0 (where a concept also lives elsewhere, it reaches there too — say where in your outcome).

**Everything before you is in Vicky's tree:** Cut 1, Projects on the move waves 1–2, V1, round 4 and **the simplify pass** (landed tonight —
read the CLAUDE.md *Map*'s last four entries).

## 1 · Where you work

- **Worktree:** `/Users/vicky/Documents/GitHub/op-uq-<P>`, branch `uat-pending-2026-11-03/<P>`, from the WIP base **`dc234b68`** (exactly
  Vicky's tree after the simplify landing). Leave your changes uncommitted; **your diff is taken against `dc234b68`**.
- **Scratch DBs:** `$U/<P>/` (`lane.db` · `build.db` · `run/*.db`) — the baseline (2250 rows), migrated to **0121**, no repairs run. Copy
  before a run that writes. If you add a migration (only PL may — `0122`), run it on your copies.
- **The guard's before:** `$U/w9/guard-before.json`. Nothing may go missing.
- **Ports:** PQ 3921 · 3922 — PL 3923 · 3924 — PH 3925 · 3926 — PP 3927 · 3928. Never 3000, 3001, 3011, or another package's.
- **Register:** PQ REG-4620…4639 · PL REG-4640…4659 · PH REG-4660…4679 · PP REG-4680…4699, in `$U/<P>/reg.md`, source
  `his overnight word 2026-11-03 ("fix it as you recommended") — <the record and line of the recommendation>`; invented words as
  `(invented copy: "…")`.
- **Your probe:** `design-source/verify/uat-655/verify-up-<p>.cjs` (id `up-<p>`, args `['$DB', '$L/shots', '$BASE']`), one check per item
  below, at every width the item names. Shots banked under `design-source/verify/uat-655/pending/<p>/` (1440 and 390 at least).
- **Restated probe lines** carry `(the pending pass 2026-11-03, a deliberate change)`. Never weaken or delete a functional check.
- **Lint:** `quote-editor.tsx`'s three known `react-hooks` errors are PQ's to fix; the others accept them until the landing.

## 2 · The packages (each item = one survey line; read its record first)

### PQ — Quotes and the papers
1. **B-Q1 — one dialog for Mark as confirmed / signed on a graded quote** (`$U/C/outcome.md:95-97`). The grade choice inside the first
   (house) dialog; its primary is pressable only once a grade is picked, the words of today's `GradePickDialog` kept; no second dialog. The
   same in every place that marks a graded quote by hand (the quote header, the lists' row menus, the Quote screen ≤1024, the contract's Mark
   as signed — check it already asks inline and matches). Undo as today.
2. **B-Q2 — Company › Price book: an item with parts says "Built from n parts"** in its item dialog (`$U/B34/outcome.md:95-97`), read-only:
   the parts' names · qty · unit (and cost where the viewer sees costs — `Viewer.costs`), folded under the line; a short line that parts change
   in a quote's Items. House pieces only (the definition list / the card's rows); the read-only dialog too. Invented copy flagged.
3. **The three `react-hooks` lint errors in `components/quotes/editor/quote-editor.tsx`** — fix with no change in behaviour (the house
   patterns: lazy `useState`, the render-phase adjust, refs written in effects / handlers). `npx eslint components/quotes` clean.
4. **B-H3 — the other papers print at A4** (`$U/F/outcome.md:107-112`, `$U/LAND2/outcome.md:109`): invoices, receipts, purchase orders,
   selection receipts — Download PDF / print at A4 keeps the desk's layout (as REG-4030/4031 did for quotes); and the four components with
   their own `matchMedia` stores (`components/leads/detail/info-column.tsx`, `components/projects/choices/project-choices.tsx`,
   `components/visualizer/editor/describe-box.tsx`, `components/shell/shortcuts/shortcuts-layer.tsx`) read through `screenOnly()` from
   `lib/breakpoint.ts`. Screen unchanged at every width. Shoot each paper's print (Playwright `page.pdf` at A4, or `emulateMedia('print')`).
5. **A bug fix found tonight:** Company › Price book › Items' empty state tells you to use "(⋯ › Price book › Save to Price book)"
   (`components/company/price-book/price-book-items.tsx:228`), but a quote line's ⋮ has "Save to Price book" at its top level now, with no
   Price book submenu (`components/quotes/editor/items/table-menus.tsx:299`). Make the sentence name the path a person will actually find
   (check the section's ⋮ too). Words only.

### PL — Leads, Settings and Company
1. **B-L1 — the lead's AI brief says only what the records hold** (`$U/LB/outcome.md:97-98`, `lib/leads/briefs.ts:113-122`): "3.1× more
   often", "2.2× more often", "sits in your studio's sweet spot", "Budget fit · strong match" are computed from the studio's own records
   (decided leads by source / property type / budget band — `stage_logs`, won and lost leads), worded the same way; when the records are too
   few to say it (fewer than 10 decided leads in the comparison), the sentence or chip is left out — never a made-up figure. The project's
   brief (`lib/projects/briefs.ts`) checked for the same.
2. **B-S1 — Settings › Notifications: "Use the quieter defaults"** (`$U/LC/outcome.md:117-119`): one press that sets the studio's rules to
   LC's quieter defaults, with Undo (the snackbar's), Owners / Admins only (the page's rule), shown only while the saved rules differ from them.
3. **B-P2 — a registration's certificate** (`$U/PJ/outcome.md:100-101`): on Company › Profile's registration row, add a PDF or a photo
   (Add certificate · View · Replace · Remove with Undo), kept with the record; the Compliance Navigator's record shows it (View). Who may
   change it = who may change the registration. Storage: an additive table (migration `0122`, e.g. `studio_registration_files`: id ·
   registration key · name · mime · size · bytes · added_by · added_at · removed_at) and a serving route behind the studio session (never in
   `PUBLIC_PATHS`); files keep their bytes as Files does (`lead_file_images`'s pattern). The demo: no certificate seeded (no repair).
4. **The stand-in words** (`lib/services/registry.ts:288-289` vs `components/company/integrations-view.tsx:212, 245`): the sentences say
   "Try it", as the buttons do (`UI/restore-2026-10-31/README.md:145`).

### PH — The shell and the house pieces
1. **B-H1 — the Maison AI button stays put only on keyboard focus** (`$U/PK1/outcome.md:85-87`): `:has(:focus-visible)` (or the JS
   equivalent) in place of `:focus-within` in `components/shell/maison-fab.module.css`; a tap / click that leaves focus on the button no longer
   holds it in place; keyboard focus still does (REG-286's reach for keyboard users kept).
2. **B-H2 — errors say when you're offline** (`$U/SH/outcome.md:105`): every hand-written "… please try again" (snackbars and dialogs' inline
   errors, ~354 sites in `components/` + `app/`) goes through the house words, so offline it says "— you're offline" (the `couldnt` rule in
   `components/leads/tasks/use-run.ts`). Online, every message reads **exactly** as today (diff the strings). Prefer one central house helper
   over 354 hand edits where it reads the same; a codemod is fine; never change a message's meaning. Inline errors re-read when the
   connection comes back.
3. **The money tables' frozen right column takes the house's scroll shadow** (`$U/PK4/outcome.md:88`): 1 px edge at rest, the shadow only
   while scrolled sideways — as every frozen column (CLAUDE.md › Listing › Frozen columns).
4. **The project's Tasks views at 390** (`$U/PK2/outcome.md:82-83`): "Compliance" no longer sits under the fade — the views that don't fit the
   width take PK2's "View: X ▾" pill, whatever their count; views that fit keep the switch.
5. **B-F1 — a phone's photo run: *Take another* reuses the run's "Who sees it"** (`$U/CC/outcome.md:116-118`): the first photo asks, the run's
   next photos go with that answer, said in the run's line; a new run asks again.

### PP — The client's floor plan and the Visualizer's looks
1. **B-P1 — the client's floor plan on the portal, read first on a phone** (`$U/PK3/outcome.md:70-71`): the PK3 treatment of the studio's
   floor plan (`components/projects/floor-plan/*`, the house `components/quotes/confirm/paper-viewer.tsx`) for
   `components/portal/floor-plan/portal-floor-plan.tsx` at ≤767: read first, the client's own pin / mark tools one press away; a touch tablet
   and the desk unchanged unless broken. The portal's rules hold (`portalActor`, sections, the client's own pins only).
2. **B-T1 — the sample rooms in all 25 looks** (`$U/SH/outcome.md:117-118`): extend the sample looks (`lib/visualizer/sample-rooms/shape.ts`,
   `scripts/viz/sample-looks.mts`, by rule, no model) so a Maison AI moodboard (`lib/maison-ai/board.ts`) has room pictures for every look;
   the Visualizer's own Style cards and sample-room flows unchanged unless they gain the same pictures by the same rule; images sized as the
   existing five (check the repo's weight — say the total added).

## 3 · Generic, across 2.0 (check what applies)

Ghosts (REG-708) · keys · ⌘K · the phone (390) and the touch tablet (768 upright, 1024 sideways) · Maison AI's suggestions · Marketing's,
Accounting's and a client's view · the CSS load order (`design-source/verify/responsive-all/css-order-scan.cjs`) if you add an override (doubled
class, never `!important`) · `npm run design:lint` must not rise.

## 4 · What you hand back

`$U/<P>/outcome.md` by `brief.md` §7 (rows = the numbered items above), with the **ledger**, the guard's diff, every probe you ran with its
result and what you restated, *Questions for Vicky (held to the end)*, and `$U/<P>/reg.md`.
