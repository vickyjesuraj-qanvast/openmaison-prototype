# PH — the shell and the house pieces (the pending pass, 2026-11-03, overnight) — outcome

Worktree `/Users/vicky/Documents/GitHub/op-uq-PH` (branch `uat-pending-2026-11-03/PH`, from the WIP base `dc234b68`), everything uncommitted.
Register rows **REG-4660…4667** in `reg.md` beside this file (4668…4679 unused). No schema, migration, repair, baseline or dependency change; no
server action, stored value, route, handle or shortcut changed. Probe `design-source/verify/uat-655/verify-up-ph.cjs` (id **`up-ph`**, registered
in `probes.cjs`) + `design-source/verify/uat-655/up-ph-pure.mts` (the string evidence); shots banked in `design-source/verify/uat-655/pending/ph/`.

**What I read.** brief.md (§0 · §1 · §6 · §7), brief5.md §0, brief9.md, the survey's PH lines, CLAUDE.md / AGENTS.md; each record in its own
words — `PK1/outcome.md:85-87`, `SH/outcome.md:105` (+ SH's §1 416 and its other held calls), `PK4/outcome.md:88` (+ P-18), `PK2/outcome.md:82-83`
(+ REG-4274), `CC/outcome.md:116-118` (+ REG-4513); the code as it stands (the FAB and its stylesheet; the snackbar host, `couldnt` / `refusalOf`;
every "try again" string in components/ · app/ · lib/ and where each one lands; CreditsTable and the house's right-frozen tables;
`project-views.tsx` and its ghost; `use-file-upload.tsx` and the Files tab's camera).

## 1 · Items

### 1 · B-H1 — the Maison AI button stays put only on keyboard focus — **built** (REG-4660)

PK1's words: *"the house focus contract returns focus to the button when Maison AI's sheet closes (S42 D-06), and a button holding focus never
leaves (`:focus-within`), so after the sheet was used once the phone's tuck and P-02 wait until the member taps elsewhere. Recommendation: key the
stay on keyboard focus (`:has(:focus-visible)`)."*

Built exactly that: the ten `:not(:focus-within)` selectors in `components/shell/maison-fab.module.css` (the phone's scroll tuck, the touch tablet's
end-of-page tuck, the step-aside `fade` / `pass`, the phone's `tuck`, the lifted / left-side variants) read `:not(:has(:focus-visible))` — the same
weight (one pseudo-class), the same file, so no load-order change. Measured in a production build: tap the button, tap into Ask, tap Close → focus
is back on the button but not `:focus-visible` → the next scroll down tucks it (opacity 0). A Tab to it → `:focus-visible` → it stays in sight
through a scroll, and the desk draws its focus ring (REG-286's reach kept). Closing the sheet with a tap outside it leaves focus on the page, not
the button (measured) — nothing to hold it there either.

**Generic:** one stylesheet for the button in the shell and the editors (REG-4249); the desk's step-aside was already off (R-16), so ≥1025 only the
keyboard ring matters, and it is unchanged.

### 2 · B-H2 — errors say when you're offline — **built** (REG-4661 · 4662 · 4663)

SH's words: *"inline errors written by hand inside dialogs still say 'please try again' while offline (the notice explains). Recommend a later
sweep moving them onto `couldnt`."* — brief9: every hand-written "… please try again" (snackbars and dialogs' inline errors) goes through the house
words; online every message reads exactly as today; prefer one central house helper; inline errors re-read when the connection comes back.

**The census.** 418 strings in components/ · app/ · lib/ say "try again" (TypeScript parser — string literals, templates, JSX text; comments
excluded); in components/ · app/ the lines saying "please try again" number 369. By where they land: 209 lines write it straight into a
snackbar; the other lines I traced one by one (`PH/sweep/trace.txt`) — most reach a snackbar through a helper (`couldnt`, `fail`, a
`.catch(() => ({ error: '…' }))` then a snackbar, `useCopy`, a portal `say`, the thread composer), a few are a server action's own answer (said
only when the server was reached), and the rest **land inline**: a TextField's error, a dialog's message, a Maison AI answer, the log sheet's
error line, or a hand-written `<p role="alert">{error}</p>` (each one in REG-4663). The "try again" strings that aren't failure words are
instructions ("move the corners and try again"), retry buttons ("Couldn’t load the notifications — [try again]") and route-error pages.

**One rule, three ways in — nothing per message:**
- `lib/offline-words.ts` (new, pure): `offlineWords(line)` — the house end "<what> — please try again[.]" → "<what> — you’re offline"; a client
  link's page notice "<…>. Please try again (in a moment)." → "<…>. You’re offline."; **work done on this device alone keeps its words** ("Couldn’t
  copy …" — the clipboard; "Couldn’t draw …" — the 3D Space Planner's canvas): never a false "you’re offline". `connectionWords(line, online)` for a
  line that stays on screen: offline as above; online, a line said offline ("— you’re offline") reads "— please try again" again; anything else as
  it is.
- **Snackbars** — the host (`offlineLine` in components/om/snackbar.tsx) already rewrote "Couldn’t … — please try again" offline (SH, REG-4482);
  it now reads the one rule, so every snackbar follows whatever starts its line ("The floor plan didn’t read …", "photo.jpg didn’t send …"), and the
  copy / draw lines keep their words. `couldnt` hands its offline line to the same rule.
- **Inline** — `components/om/connection-words.tsx` (new): `useOnline()` (the browser's `online` / `offline` events through
  `useSyncExternalStore`; online on the server and while hydrating), `useConnectionWords()`, `<ConnectionWords>{line}</ConnectionWords>` (no
  element of its own — the text lands where `{error}` did). Read centrally by the house pieces that say a failure: **TextField's error line** (so
  DateField's: every dialog that answers a save under a field — outside people, household, Start sheet, Mark done, the portal address, trades'
  markup, the Navigator's note …), **DialogMessage** (every ConfirmDialog / dialog message — the project's Delete), **`AnswerBody`** (Maison AI's
  "Couldn’t look that up" in the sheet, the dock and the lead's AI brief — no hunk in `ai-brief.tsx`), **`LogLine tone="error"`** (the log sheet).
  Then the hand-written lines, one wrap each (REG-4663): the Move stage window's foot (desk + step screen), Create quote's brief note, the dock
  entry's literal, five 3D Space Planner dialogs, Ask the client, Order from the quote, the Visualizer's rail error and Share dialog, Brand fonts,
  a project update's refusal, Your profile's code confirmation, and the Hangout / Meeting links' error pages.

**Evidence — online, letter for letter** (`npx tsx design-source/verify/uat-655/up-ph-pure.mts <base tree> <table.tsv>`, base tree =
`git archive dc234b68 components app lib`): *"✓ no string was changed or removed (416 before) · ✓ nothing new but couldnt’s own line handed to the
rule (1) · ✓ connectionWords(line, online) gives back all 418 letter for letter"* — no literal was edited (the two error pages' JSX text became a
string inside `ConnectionWords`, same words); the snackbar host never rewrites online (`offlineLine` returns at `!isOffline()`). Offline 307 of the
418 read "— you’re offline"; the table of every string with its online and offline reading is `PH/sweep/strings.tsv`. In the browser (`up-ph` §2):
offline the trades markup field says "Couldn’t save the markup — you’re offline" at 1440 and 390, back online it reads "— please try again" with no
press, and a failed save **online** (server actions aborted, the browser online) reads "Couldn’t save the markup — please try again" exactly; the
project's Delete dialog offline says "Couldn’t check the project — you’re offline" and reads "— please try again" once back.

**Generic:** every snackbar host (the shell, the editors, every client link — `/my`, `/sign`, `/confirm`, `/quote`, `/invoice`, `/receipt`, `/po`,
`/renders`, `/meeting`, `/hangout`, sign-in, the website); every TextField / DateField and dialog message anywhere (studio, portal, website, sign-in);
desk and phone alike; no role sees anything new (the words are the same failure's).

### 3 · The money tables' frozen right column takes the house's scroll shadow — **built** (REG-4664)

PK4's words: *"the frozen right column draws its 1px edge at rest but no scroll shadow (the house's left-frozen shadow needs the table's own scroll
state, and CreditsTable is not this package's)."* — brief9: 1 px edge at rest, the shadow only while scrolled sideways, as every frozen column.

Built the right-frozen form of the house rule, the way the Quotes, Contracts, Files and Meetings tables' frozen ⋮ already do it
(`[data-overflow]:not([data-at-end])` → `--om-shadow-frozen-column-mirrored`): **the shadow while there is table under the column**, none once
scrolled to its right end or when the list fits. `CreditsTable` writes `data-overflow` · `data-at-end` on its card (attributes only, no state —
re-read on scroll and when the frame or its head row changes width); finance.module.css's `.endFrozen` rule reads them under the touch-tablet query
only. Measured at 768: Ryan's Client payments (50 px under the column) — edge + shadow at rest, edge alone at the end, shadow again back at the
start; Finance › To do's four lists fit — no shadow. 1440: no frozen column, no shadow (unchanged).

**Generic:** every money list PK4 froze (`.endFrozen`): the project's Payments (Client payments, Invoices, Payments, Credit notes, Variation
orders, Costs), Finance › To do, Money in; the other CreditsTables (Plan & AI credits, the reports' tables) only carry the attributes.

### 4 · The project's Tasks views at 390 — **built** (REG-4665 · 4666)

PK2's words: *"Tasks' two views stay segmented and at 390 'Compliance' still sits partly under the rail's fade beside the four tools — a pill for
two views too would answer it."* — brief9: the views that don't fit the width take PK2's "View: X ▾" pill, whatever their count; views that fit keep
the switch.

Built on a phone (≤767): **two views take the pill too where their switch doesn't fit the row**, and keep the switch where it fits.
`ProjectViews` measures a two-view switch — the track's own width against the room the row gives the views (`.views` is the title's place, flex
1) — drawn unseen while it is measured (`data-measuring`, a frame at most; the server's own render is the switch already); too wide → PK2's
ScopePill + sheet, unchanged; fits → the switch. Kept per set of words (a count that changes measures again) and re-read when the row's width
changes. Measured: Tasks 201 px in 162 at 390 → the pill (320 too); 201 in 202 at 430 → the switch; Compliance's row is 6 px shorter (it carries
the Navigator's button) → the pill to 434. **Three or more views stay one pill on a phone, as P-06 drew them** — I measured the fit rule on every
group first: it would have turned three-view groups back into the switch on rows with room (Activity at 390, Design at 430, the Floor plan's own
line at ≤ 374), a reversal of his P-06 pick that PK2's recommendation ("a pill for two views *too*") never asked for, and one the server ghost
can't follow — so the count rule stays for three or more, and "whatever their count" holds in the direction the item names (two views that don't
fit take the pill). The touch tablet and the desk keep the switch, as PK2 built.

The ghost (REG-708): a server ghost can't measure, so it draws two views as the pill on a phone narrower than 430 and as the switch from 430
(`data-two`); three or more stay the pill as before — the page and its ghost agree at every phone width but Compliance's 430–434.

### 5 · B-F1 — a phone's photo run: *Take another* reuses the run's "Who sees it" — **built** (REG-4667)

CC's words: *"Recommendation: keep the step (it's the moment the studio asked for), but for a phone's photo run let *Take another* reuse the run's
answer (built: each photo asks again)."* — brief9: the first photo asks, the run's next photos go with that answer, said in the run's line; a new
run asks again.

Built in `use-file-upload.tsx`: the run's answer (folder, shown, seen) rides *Take another*; the next photo from the camera goes up with it without
the question — into the run's folder, shown to the client or not as the first. Take a photo (the toolbar's camera, the empty folder's, the C key)
starts a new run (`newRun()`, lead-files.tsx), which asks; a pick or a drop asks as always; a *Take another* left without a photo never carries into
a later run. **The run's line says who sees it**: "Photo saved to All files — Benjamin sees it" as before, and now "— only the studio sees it" too
(the next photo goes with that answer, so the line says it — CC kept the studio's own uploads' words, which still hold for picks and drops).

**Generic:** the lead's Files and a project's Files (one component), the phone's camera (the only place a run exists); a folder shown to the client
carries through a run as its own answer.

## 2 · Questions for Vicky (held to the end)

1. **B-H2 · retry lines** — "Couldn’t load the notifications — *try again*" (a button), the Deleted / Archived sheets', the project dialogs' load
   lines keep their words offline (they offer the retry; they are not "please try again"). Recommend keeping; offline they could read
   "Couldn’t load … — you’re offline · try again" if you want them to say it.
2. **B-H2 · the website's contact form** — "Couldn’t send your message — please try again, or email hello@openmaison.ai directly" keeps its words
   offline (rewording the second way out would change its meaning). Recommend keeping.
3. **B-H2 · a server's own "please try again" on screen** (e.g. "Couldn’t send the code — please try again" under a field) reads "— you’re offline"
   if the browser drops while it is showing, and its own words again once back — true at that moment. Recommend keeping (one rule for every line
   that stays on screen).
4. **Views · three or more on a roomy phone row** — built: three or more views stay the pill on a phone (P-06), two views decide by fit. The
   brief's words also read as "any group that fits keeps the switch" — that would show the switch for Activity's three at 390, Design's at 430
   and the Floor plan's on its own line at ≤ 374, reversing P-06 there (and its ghost could not follow). Recommend keeping P-06; the other
   reading is one condition in `project-views.tsx` (`views.length >= 3 ||`).
5. **Views · the touch tablet** keeps the switch even where a group doesn't fit, as PK2 left it — measured at 768 upright: Client's views run 29 px
   and Files & notes' 61 px past their row, under the rail's fade (1024 sideways: all fit). The measured pill could reach a touch tablet's row
   that doesn't fit too (one condition in `project-views.tsx`); recommend it, held because brief9 names 390 only.
6. **Photo run · the first photo's line** now says "— only the studio sees it" for an Only-the-studio run (it said nothing). Recommend keeping —
   *Take another* goes with that answer, so the line names it.
7. **Found on the way, not changed — an icon reads its name offline.** Only the Material Symbols **Rounded** subset is preloaded
   (`app/layout.tsx:47`); the **Outlined** subset loads on first use, so offline a not-yet-used outlined icon renders its word — the Delete dialog's
   close reads "close" (shot `bh2-dialog-offline-1440.png`). Recommend preloading the outlined subset too (REG-207's area; one `<link>`).
8. **Found on the way, not changed — the project's commission dialog offline** shows "Reading the project’s commission…" for ever: its read's
   failure keeps `refusalOf(e)` (null for a network failure) as `failed`, so the failure line never shows
   (`components/finance/books/project-commission-dialog.tsx:94`). Recommend the house line there ("Couldn’t read the commission — please try again",
   which the new rule says offline). A visible change, so not built tonight.

9. **Found on the way, not changed — the Dashboard dock after Stop.** An answer that comes back after Stop still opens the pane when it is long
   (`components/maison-ai/dock/maison-dock.tsx:161`), so the stopped question shows in an empty pane instead of "Stopped — nothing was looked up."
   in the thread; `dash-d4` fails on it on the base build too. Recommend opening the pane only for an entry still reading (a one-line guard).

## 3 · Ledger — what moved or is new

| what | where | was | now |
|---|---|---|---|
| Maison AI button, "stays put" | the button (phone, touch tablet; every tuck / step-aside rule) | any focus held it (`:focus-within`) — after a tap-close it stayed until a tap elsewhere | keyboard focus only (`:has(:focus-visible)`); a tap's focus no longer holds it |
| A snackbar said offline | every snackbar host | only lines starting "Couldn’t … — please try again" read "— you’re offline" | every line ending "— please try again"; copy / draw lines keep their words |
| An inline failure said offline | TextField / DateField error, DialogMessage, Maison AI answers, the log sheet, 17 hand-written lines | "… — please try again" offline too | "… — you’re offline" offline; reads "— please try again" again when the connection is back, no press |
| A client link's error page offline | `/hangout/<token>`, `/meeting/<token>` | "This page didn’t load. Please try again in a moment." | offline "This page didn’t load. You’re offline." *(invented copy)* |
| Money list's frozen Next step | touch tablet 768–1024, every `.endFrozen` list | the 1px edge only | the edge + the house's mirrored shadow while there is table under it |
| `data-overflow` · `data-at-end` | every CreditsTable card | — | written on scroll and on a width change (no visual change but the shadow above) |
| The project's view switch on a phone | Tasks (All tasks · Compliance) | always segmented (Compliance under the fade at 390) | the pill where the switch doesn't fit the row (below 430); the switch where it fits; 3+ views unchanged (the pill) |
| The views' ghost on a phone | the project's tab ghosts | pill for 3+ | two views: the pill below 430, the switch from 430; 3+ the pill as before |
| A phone's photo run | Files (lead / project) › Take a photo › *Take another* | each photo asked "Who sees it" | the run asks once; *Take another* goes with the answer; Take a photo starts a new run |
| The run's line | the snackbar after a photo | "Photo saved to X" (studio) · "… — Benjamin sees it" (client) | "… — only the studio sees it" *(invented copy)* · "… — Benjamin sees it" |
| `lib/offline-words.ts` | new | — | `offlineWords` · `connectionWords` · `OFFLINE_REASON` (re-exported by the snackbar) |
| `components/om/connection-words.tsx` | new | — | `useOnline` · `useConnectionWords` · `ConnectionWords` |
| `useFileUpload` | returns | `{ upload, toast }` | `{ upload, toast, newRun }` (additive) |

## 4 · Checks

- `npx tsc --noEmit -p .` clean · `npx eslint` on every changed file clean (one old warning in `components/om/side-scrollbar.tsx`, untouched) ·
  `npm run design:lint` "✓ nothing new breaks a house rule" (no count rose).
- **The guard** (`guard.mjs diff $U/w9/guard-before.json $U/PH/g.json`): *173 pages · 1115 server actions called · 4192 control handles · 120 keys —
  ✓ pages: none gone · ✓ server actions a screen calls: none gone · ✓ control handles (data-testid · data-kb): none gone · ✓ keyboard shortcuts:
  none gone · new handles: 0.*
- **Probes** (my production build on `build.db`; each through `run.cjs` on a fresh copy of the lane base, ports 3925 · 3926; `PH/run/summary.txt`):

  | id | result | note |
  |---|---|---|
  | `up-ph` | **42 / 42** (final build; 41 / 41 before §4's P-06 line was added) | this package's; the pure evidence `up-ph-pure.mts` 15 / 15 |
  | `ur-sh` | 68 / 68 | the offline notice, the snackbar's "— you’re offline" |
  | `rp-pk1` | 71 / 72 → **73 / 73** | one line restated — see below |
  | `rp-pk2` | stopped at 21 → **102 / 102** (final build) | one line restated, one added — see below |
  | `rp-pk4` | 132 / 132 | money on the move (the frozen verb column) |
  | `ur-cc` | 74 / 74 | Files' "Who sees it" |
  | `rwd-w1` | 62 / 62 | the shell / house pieces |
  | `rwd-w3` | **57 / 57** (final build) | unchanged — its lines hold as written |
  | `rwd-c2` | **129 / 129** (final build) | the Floor plan's views at 320 / 374 |
  | `rl-l2` | 84 / 84 | the Move stage window's foot, the log sheet |
  | `rl-l4` | 115 / 115 | Tasks / Files on the move (the camera) |
  | `ux-p1` | 81 / 81 | the lead journey (the window's refusal line) |
  | `overlays` | 72 / 72 | every dialog's head and foot (DialogMessage) |
  | `pm2-s01` | 84 / 84 | Your profile's code confirmation |
  | `ke` | 31 / 31 | the project's Delete dialog |
  | `viz-studio` | 37 / 37 | the Visualizer's rail |
  | `st-r1` | 71 / 71 | Settings (the trades' markup field) |
  | `dash-d4` | 47 / 48 (twice) | **pre-existing, not this package's** — fails the same way on the base build (below) |

  **`dash-d4`'s one red, read on the base build `dc234b68`** (stashed tree, its own build, the same lane DB, a copy of the probe that prints
  the dock after Stop): the base shows the same thing — *"DEBUG thread 0 entries 0 pane 1"*. The dock opens its pane for an answer that comes
  back after Stop (`components/maison-ai/dock/maison-dock.tsx:161` — `if (long) setPaneId(e.id)` runs even when the entry was stopped), so
  the stopped line isn't in the thread; on this DB and day "What are my tasks today?" answers long. Run9 (01:58, a different DB copy) passed
  it. Not touched (not this package's area); worth a line for the landing.

  **CSS load order** (`css-order-scan.cjs`, my build vs the base build, 107 routes, 1440 and 390): *"winners moved: 4 — the value moved too
  (a flip to fix): 0 · held by a stronger rule: 4"* at both widths (`template-bar.banner ⟂ xray-result.banner` margins — held); *"new
  pairs to read: 0"*. The doubled `.ghostSwitch.ghostSwitch` and the compound selectors added here create no order-only pair.

  **Restated** (each line carries `(the pending pass 2026-11-03, a deliberate change)`; no functional check weakened):
  - `rp-pk1` §3 — "390: one holding keyboard focus stays" drove focus by script after a tap; it now asserts both halves of B-H1: a script's
    focus after a tap no longer holds the button, and a Tab onto it (`:focus-visible`) does.
  - `rp-pk2` §2 — "390: Tasks' two views stay segmented, 44 tall" → at 390 Tasks' two views are the pill; **added** at 430: where they fit
    they stay segmented, 44 tall.
  - `probes.cjs` — `up-ph` registered.

**A warning for the landing and every lane — `git stash` is shared between worktrees.** To build the base for the CSS scan I stashed my tree
(`git stash push -u`), built `dc234b68`, and ran `git stash pop`: the top of the one shared stash was **PQ's** (they had stashed to build
their base too), so my pop applied PQ's changes into my tree. Found within minutes and put right: PQ's changes went back on the stash top
untouched (re-stashed as they came), mine were applied by their own commit (`49d88c91`) and that entry dropped by SHA; PQ popped theirs
right after — a read-only `git status` in `op-uq-PQ` shows its 28 changes back, mine shows its 41. Nothing was lost on either side, but a lane
that builds its base should use a throwaway `git worktree add` (or `git archive`) — never `git stash`. My worktree's `.next` is now the base
build (harmless; the landing builds its own).

## 5 · Requests (files in another package's area — message lines only)

- **PP (the Visualizer):** `components/visualizer/editor/rail.tsx` (the error line: `{error}` → `<ConnectionWords>{error}</ConnectionWords>` + its
  import) and `components/visualizer/editor/dialogs/share-dialog.tsx` (the same on its inline error, line 174). Nothing else in the Visualizer.
- **PQ (quotes):** `components/quotes/create-quote-modal.tsx` (the brief note's `{shown.error}` wrapped + its import) — not the editor, listed in
  case it is in your merge.
- **Shared:** `design-source/verify/regression/probes.cjs` — one `add('up-ph', …)` line (+ a two-line comment) at the end.
- PL's areas (lead briefs, Settings › Notifications, Company › Profile, compliance, the services registry): **no hunk** — the lead's AI brief and the
  Navigator's note reach the new words through `AnswerBody` and TextField.

## 6 · Migration / repair

None.

## 7 · Files

New: `lib/offline-words.ts` · `components/om/connection-words.tsx` · `design-source/verify/uat-655/verify-up-ph.cjs` ·
`design-source/verify/uat-655/up-ph-pure.mts` · shots `design-source/verify/uat-655/pending/ph/` (16).
Changed (35): the shell — `components/shell/maison-fab.module.css` · `maison-fab.tsx` (a comment) · `maison-answer.tsx`; the house pieces —
`components/om/snackbar.tsx` · `text-field.tsx` · `dialog.tsx`; `components/leads/tasks/use-run.ts`; `components/leads/log/log-fields.tsx`;
`components/leads/move-stage/wizard.tsx`; `components/leads/questionnaire/ask-client-dialog.tsx`; `components/leads/files/use-file-upload.tsx`
· `lead-files.tsx`; `components/maison-ai/dock/dock-entry.tsx`; `components/planner/{new-layout-dialog,project-layouts-dialog}.tsx` ·
`photo/{photo-dialog,size-dialog}.tsx` · `editor/versions-drawer.tsx`; `components/profile/confirm-contact-dialog.tsx`;
`components/projects/{project-views.tsx,project-views.module.css,project-views-ghost.tsx}` · `updates/update-composer.tsx` ·
`money/order-from-quote-dialog.tsx`; `components/company/plan/credits-table.tsx` · `templates/brand-fonts.tsx`;
`components/finance/finance.module.css`; `components/quotes/create-quote-modal.tsx`; `components/visualizer/editor/rail.tsx` ·
`dialogs/share-dialog.tsx`; `app/hangout/[token]/error.tsx` · `app/meeting/[token]/error.tsx`; probes `regression/probes.cjs` ·
`responsive-projects/verify-rp-pk1.cjs` · `verify-rp-pk2.cjs`. Evidence and logs in this folder:
`sweep/` (the census, `strings.tsv`, `trace.txt`), `run/summary.txt`, `scan-*.json`, `d4-base.log`.
