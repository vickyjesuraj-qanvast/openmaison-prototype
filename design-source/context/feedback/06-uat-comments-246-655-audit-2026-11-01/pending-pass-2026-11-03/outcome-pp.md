# PP — the client's floor plan and the Visualizer's looks — the pending pass (2026-11-03, overnight)

Worktree `/Users/vicky/Documents/GitHub/op-uq-PP` (branch `uat-pending-2026-11-03/PP`, from `dc234b68`), everything uncommitted. Register rows in
`reg.md` beside this file: **REG-4680…4685** (4686…4699 unused). No schema, migration, repair or baseline change. Probe
`design-source/verify/uat-655/verify-up-pp.cjs`, registered as **`up-pp`** in `design-source/verify/regression/probes.cjs`. Shots banked in
`design-source/verify/uat-655/pending/pp/` (1440 · 768 · 390 · 844×390, the ghost, and three contact sheets of the new looks); the probe's own in
`shots/probe/`, my walk in `/private/tmp/…/scratchpad/pp/look/`.

**What I read.** brief.md (§0 · §1 · §6 · §7), brief5 §0, brief9 (all), the survey's §1 lines for B-P1 and B-T1, `PK3/outcome.md` (P-14 and its
calls, its ledger, REG-4330…4332), `SH/outcome.md` (row 650 and its twelve questions), the repo's CLAUDE.md / AGENTS.md; the code as it stands:
`components/portal/floor-plan/*`, `components/projects/floor-plan/*` (the studio's read-first plan, `PlanGlance` · `PlanDrawing`, `PlanToolbar
compact`, `MarkupFrame`, the ghost), the house `PaperViewer`, `ScreenBar`, the portal frame and its dock, `lib/portal/session.ts` (gates and
previews), `lib/projects/floor-plan.ts` (what a portal plan carries); `lib/visualizer/sample-rooms/*`, `lib/visualizer/samples.ts`,
`scripts/viz/sample-looks.mts`, `lib/visualizer/styles.ts`, `lib/maison-ai/board.ts` + `answers/board.ts`, the Style panel and every reader of a
sample room's `looks` (the studio's editor, the trial's editor, the trial's content, repair R61 · R162), and the probes that read them
(`pm2-s43c`'s hashes, `viz-sheets`, `pm2-s20`, `ur-sh` and its pure half).

## 1 · Items

**1 · B-P1 — the client's floor plan on the portal, read first on a phone — built.** PK3's words: *"the client's floor plan on the portal is
unchanged … worth the same treatment later"* (P-14 (10)); brief9: *"read first, the client's own pin / mark tools one press away; a touch
tablet and the desk unchanged unless broken."* What it was: on a phone the client got the desk's page shrunk — the client's tool row (eight
chips, a swatch, Undo) over a canvas that took every finger (`touch-action: none`), so the page scrolled only from its margins and a thumb on
the plan drew or did nothing (PK3's PM-23, on the client's side).
- **Read first** (REG-4680): on a phone and a phone held sideways (PK3's own rule, `useSheetLayout() || PHONE_SIDEWAYS`) the plan is fit to the
  width with its marks (`PlanGlance`), the page scrolls under a finger, a tap opens it in the house paper viewer (fit · pinch · pan, ← Back to the
  floor plan); the caption says so; the confirmation band, chips, "Open the original plan", the filter and the marks keep their places.
- **One press to the tools** (REG-4681): **Mark up** opens the studio's own full-screen frame with the client's short set on one 44 row —
  **Select · Pin · Pen · Box · Arrow · More ▾** (Text · Photo · Erase · Colour and thickness · Undo your last mark). The Pin is on the row because
  it is the client's page's first ask ("drop a pin where you have a question"); the studio's row is unchanged (Select · Pen · Box · Arrow · Text).
  `?markup=<plan>` — Back, ← and Done close it. What the client draws there is kept and said exactly as on the desk.
- **The portal's rules hold**: every write still goes through the portal's own actions (`clientAddFloorPlanMark` … behind `portalActor`), the
  client's own pins only (Erase on another's mark says whose it is, as before), the Floor plan switch and the household as before; a studio's
  preview (`/my/<slug>~<id>`) reads first with no Mark up and "This is a preview — you can look, not draw.", and its `?markup` opens nothing.
- **Unchanged**: a touch tablet (768 upright, 1024 sideways) and the desk keep the tools over the canvas — measured; `?markup` means nothing there.
- **Ghost** (REG-4682): the portal's ghost draws Mark up and the shorter plan on a phone / a phone sideways, the tool row on a tablet and the desk.
- **One piece, not a copy**: the frame, its address entry and the window's height moved out of `project-floor-plan.tsx` into
  `components/projects/floor-plan/markup-frame.tsx` (`MarkupFrame` · `useMarkupParam(value)` · `useWindowHeight()`); the studio's floor plan uses
  the same piece (`?markup=1`) — checked by `up-pp` and `rp-pk3`.
- Generic: the client's household (same page), the preview, the phone held sideways, the ghost. No key, ⌘K row or Maison AI on the portal; no
  role but the client's. Nothing new in the CSS (the frame, the glance and the ghost's switch are PK3's classes).

**2 · B-T1 — the sample rooms in all 25 looks — built.** SH's words (row 650, question 8): *"room pictures exist for 5 of 25 looks; the other 20
say so. Recommend making the sample rooms' looks for the rest ahead with the engine's restyle (`scripts/viz/sample-looks.mts`, by rule, no
model)."* Urban Home's row 650: *"it returned only text, with no images or visual layout, which isn't what a designer expects from a moodboard."*
- **The pictures** (REG-4683): `LOOK_STYLES` is now the Visualizer's 25 (`STYLE_NAMES`); `sample-looks.mts --missing` made the 60 missing
  pictures (3 rooms × 20 looks) with the very pass Generate runs (Fast, one variant), one room at a time, ~10 s a room on this machine. Each is a
  900 × 603 JPEG at quality 90, as the five. **Total image weight added: 5,883,989 bytes = 5.61 MiB** (living room 2.08 MB · bedroom 1.89 MB ·
  kitchen 1.92 MB; 85–116 KB each). The five made on 2026-10-15 are byte for byte (the probe pins their committed hashes).
  Contact sheets of every look: `design-source/verify/uat-655/pending/pp/t1-looks-{living-room,bedroom,kitchen}.jpg`.
- **The moodboard** (REG-4684): `moodboardAnswer` reads a room's picture for any look it has (`r.looks[look]`), not only 1.0's five; "No sample
  room is drawn in {look}" now only when no room has it. Every one of the 20 new looks answers with its three rooms (the server's answer, checked
  look by look); the sheet at 1440 and 390 draws "a Coastal bedroom moodboard" with the bedroom first. Same answer in the Dashboard's dock.
- **The Style cards** (REG-4685): the Style panel already showed a sample room's own look on a card "when it has one" — with all 25 made, every
  card on a sample room shows that room in its look (the studio's editor; the trial's editor at /site/try is the same panel on the same rooms). A
  studio's own photo still shows the palette and the materials. Brief9 allowed this ("unless they gain the same pictures by the same rule").
- Kept on purpose: "Which look?" still offers 1.0's five as examples; the closest-look rule's tie-break still prefers 1.0's five, so no answer
  given before changes (measured: "marble and brass" stays Dubai Luxury, "cool" stays Industrial; ordering by the list would give Classic /
  Modern). The trial's content (`lib/visualizer/trial/content.ts`) and the repairs name looks that already existed — unchanged.

## 2 · Questions for Vicky (held to the end)

1. **B-P1 · the client's row** — Select · **Pin** · Pen · Box · Arrow (Text in More), where the studio's frame has Text on the row. Built so the
   page's first ask is on the row. Recommend keeping.
2. **B-P1 · Download in the client's viewer** — opens the plan as sent (the original file, else the plan's picture), without the marks; the
   studio's opens the marked plan's print (`/projects/<id>/floor-plan/<plan>?print=1`), which has no client page. Recommend: a portal print of the
   marked plan only if clients ask (it would be a new client page).
3. **B-P1 · the frame's address** — `?markup=<plan id>` on the portal (a client's page can hold several homes' plans), `?markup=1` for the studio.
   Recommend keeping.
4. **B-T1 · how alike some looks are** — the engine's restyle picks each look's finishes by rule, so a few looks read close to the photo
   (Transitional · Parisian · Cottagecore · Balinese — mostly a wall colour and a floor), and two pairs share a wallpaper (Art Deco / Tropical's
   botanical on the living room's TV wall). They are exactly what Generate makes for that look on that photo — honest, never a promise the room
   can't keep. Recommend keeping; a model plugged in at the developers' seam would remake them with the same script.
5. **B-T1 · weight** — 5.61 MiB more in `public/` (the repo's sample pictures were 1.8 MiB). Quality 80 would save about 40 % with no visible loss
   at the card's and the board's sizes. Built at 90 to match the five; recommend keeping unless the repo's size matters.
6. **B-T1 · 1.0's five still lead** — "Which look?" offers them, and the closest-look rule prefers them on a tie (kept so answers don't move).
   With every look drawn, the tie could go to the list's order. Recommend keeping as built.

## 3 · Ledger — what moved or is new

| what | where | was | now |
|---|---|---|---|
| the plan | Client portal › Floor plan, phone + phone sideways | the canvas under the client's tool row; a finger drew (the page scrolled from its margins) | the plan to read, fit to the width (the page scrolls); a tap → the house paper viewer |
| the client's tools (Select · Pin · Pen · Box · Arrow · Text · Photo · Erase) | same | a row of eight chips over the plan | in Mark up's frame: five on the row + More ▾ (Text · Photo · Erase) |
| Colour and thickness | same | a swatch button at the row's end | More ▾ in the frame |
| Undo your last mark | same | an icon at the row's end | More ▾ in the frame |
| Mark up | same | — | an outlined button where the tools were (`portal-plan-markup`) |
| the line under the plan | same | what the tool does | "Tap the plan to see it larger — pinch there to zoom." (the frame keeps what the tool does) |
| the empty marks line | same | "No marks yet. Pick Pin and tap the plan where you have a question." | "No marks yet. Press Mark up, pick Pin and tap the plan where you have a question." |
| Download a copy | the client's paper viewer (new) | — | opens the plan as sent |
| ghost | Client portal › Floor plan, phone + phone sideways | the tool row and a 420 plan | Mark up and a 224 plan |
| the frame, its address, the window's height | code | inside `project-floor-plan.tsx` | `components/projects/floor-plan/markup-frame.tsx`, shared |
| sample-room pictures | `public/visualizer/samples/<room>/` | 5 looks a room | 25 looks a room (+60 files, 5.61 MiB) |
| a moodboard's rooms | Maison AI (sheet, dock) | for 1.0's five looks; "No sample room is drawn in X" for 20 | for every look |
| a Style card's picture | AI Visualizer › Style on a sample room (studio + trial) | 5 of 25 cards | 25 of 25 |

New handles (`data-testid`): `portal-plan-markup` · `portal-plan-caption` · `portal-plan-markup-caption` (the guard: "new handles: 3"). Reused
on the portal: `plan-glance` · `plan-glance-open` · `plan-markup-frame` · `plan-markup-back` · `plan-markup-done` · `plan-tools-more` ·
`plan-viewer-page` · `paper-viewer-download`. No `data-kb` added or moved; no key changed.

## 4 · Checks

- `npx tsc --noEmit -p .` — clean. `npx eslint components/portal/floor-plan components/projects/floor-plan lib/maison-ai lib/visualizer/sample-rooms
  lib/visualizer/samples.ts` — clean. `npm run design:lint` — "nothing new breaks a house rule" (no rule rose). No CSS added, so no load-order risk.
- **The guard** (`guard.mjs diff $U/w9/guard-before.json $U/PP/g.json`): pages none gone · server actions a screen calls none gone · control
  handles none gone · keyboard shortcuts none gone · new handles 3.

**Probes** — through the harness (`RUN_DIR=$U/PP/run … run.cjs 3928 …`, the production build of this tree, each on a fresh copy of the pass's base;
every exit code 0 — `run/summary.txt`):

| id | result | what it covers here |
|---|---|---|
| **up-pp** (new) | 67 / 67 | both items, at 1440 · 768 touch · 390 touch · 844×390 touch, the ghost held, the preview, the studio's frame, the 25 looks, every new look's board, the Style cards |
| rp-pk3 | 131 / 131 | the studio's read-first plan and Mark up frame (now the shared `markup-frame.tsx`), its ghost |
| rp-pk1 | 72 / 72 | the Maison AI button on touch (the sheet the boards draw in) |
| ur-sh | 68 / 68 | row 650's boards (Japandi, words, Kevin's versions, the dock, 390, roles) + its pure half |
| viz-studio · viz-sheets · viz-client | 37 / 37 · 14 / 14 · 30 / 30 | the Visualizer's editor, the Style cards ("Japandi shows this room in Japandi"), the client's render link |
| pm2-s20 | 54 / 54 | the Visualizer's style restyles and HEIC uploads |
| rwd-c2 · rwd-w3 | 129 / 129 · 57 / 57 | every portal page (Floor plan among them) holds the width at 320 and 844×390; the studio's floor plan on a phone |
| pm-h | 51 / 51 | the floor plan's ask-the-client and the client's plan arriving |

Run directly (not in `probes.cjs`; each on a fresh copy of the base with its own `next start` on 3928 — `run/direct/<id>/`):

| id | result | note |
|---|---|---|
| pj-gap-g | 73 / 73 | **restated** — step 11's phone portal: the client's plan reads first, Mark up beside it, then the pin is dropped in the frame (`(the pending pass 2026-11-03, a deliberate change)`); every functional check kept (the pin is still the client's, no sideways scroll on the page and in the frame) |
| pm2-s43c | 42 / 42 | the owner's sample photos and the pictures made from them (none of the old ones left, each at the photo's size), the style card showing the room's own look |
| pj-r4a · pj-r4b | 74 / 74 · 75 / 75 | the client portal's sign-in, pages, previews and the Client access panel |

Also looked at by hand (shots banked): the trial's Style cards at /site/try (390 · 1440) — 25 of 25 cards on the bedroom show the bedroom in
their look. Nothing depended on the hour or the day.

## 5 · Requests

None — every file touched is in this package's area (the portal's and the project's floor plan, the sample rooms, the moodboard). Two shared
files carry one small hunk each: `design-source/verify/regression/probes.cjs` (the `up-pp` line, just above `module.exports`) and
`design-source/verify/projects/verify-pj-gap-g.cjs` (its phone portal step).

## 6 · Migration / repair

None. 60 new files in `public/visualizer/samples/` (untracked — they must be added with the code). To make them again:
`npx tsx scripts/viz/sample-looks.mts --missing` (or a room key; without `--missing` it remakes all 25 looks a room, the five included).
