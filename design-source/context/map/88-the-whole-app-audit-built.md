# 88 · Round 19 — the whole-app audit, built (REG-8000…8470, 2026-12-03 → 04)

**Vicky, 3 Dec 2026**, on the whole-app UI · UX · usability audit (`design-source/context/ux-audit/02-whole-app-audit-2026-12-03.md`,
198 findings; review page https://claude.ai/artifact/CahifAwavDL1hJUKJ5QPkx): **"go ahead with all your recommendations."**

The audit answered:
- the team's four asks: the bell full height in chip buckets; the Settings search as an icon under the header's divider; "needs approval"
  that can't be missed; foot shadows that lift at the scroll's end, with room after the last item
- Dyel's ask: a VO straight from a signed quote, without a project

Everything below is **OpenMaison's standard for every studio** (a better experience), with no new knob. Urban Home Design keeps its
existing knobs.

## How it was built
**The base:** `e77dbe70` = main 717c2536 + round 18's LAND snapshot (map 87, still landing from another session) + the approval mark
(REG-8000, written by the coordinator). Round 18 touched a dozen leads files lane D needed, so round 19 builds on it and lands into main
3-way per file.

| Wave | Lane | Area | REG range |
|---|---|---|---|
| 1 | A | the house pieces | 8010–8034 |
| 1 | B | documents + Dyel's VO | 8070–8105 |
| 1 | D | leads, to-dos, meetings, chat | 8130–8156 |
| 1 | E | shell, bell, Dashboard | 8190–8212 |
| 2 | F | projects, portal, design apps | 8250–8272 |
| 2 | G | Settings, Templates, Finance | 8310–8369 |
| 2 | H1 | 20 hand-rolled overlays onto Dialog | 8370–8382 |
| 2 | H2 | adoption sweep + wave 1's follow-ups | 8400–8415 |
| 2 | M | mop-up | 8430–8435 |

- Wave 2 built on wave 1's landing (`bd3c0774`).
- Records: `.claude/calm-build/uh-r19/`. Each lane holds `brief.md`, `outcome.md`, `reg.md`, `ledger.md` and `files.txt`; there are also
  `coordinator-notes.md` and `LAND/coordinator-edits.txt`.

## What changed, by area

### The house pieces (A, H1, H2)
- **Scroll edges.** One `useScrollEdges` (`components/om/scroll-edges.ts`) writes `data-at-start` / `data-at-end` (and `-x`).
  - Dialog, Drawer, Sheet and the page feet read it: a foot shadows only while more is below, a head only while scrolled; the 1 px rules
    stay. `untilEnd` is the default.
  - **End room:** `--om-end-gap` 24 in overlay bodies, `--om-end-gap-list` 8 in menus, `--om-page-end` once on the shell column. Pages
    dropped their own `--fab-clearance` padding.
- **Sheets follow the finger** (`components/om/gestures.ts`):
  - drag down to dismiss (past 30% or a fling)
  - `useCloseOnBack`: the system Back closes the top layer
  - a Drawer shown as a sheet locks the page and contains its scroll
  - the snackbar swipes away
- **Touch:**
  - `useLiftDrag` lifts a finger only on a 500 ms hold; a pan scrolls. Both boards.
  - Every `:hover` paint sits in `@media (hover: hover)`; one pressed state under a finger.
  - A tap on a tab's count opens the tab; a long press says what it counts.
- **Keyboard and bottom edge:**
  - one `--om-inset-bottom`
  - `--om-keyboard` from `visualViewport` lifts pinned feet on iOS
  - `scroll-padding` keeps focus out from under a sticky head
  - dvh, never vh
- **Motion and layers:**
  - one motion table (enter decelerate, exit accelerate at ~70%, a scrim with its panel, menus from their anchor's corner)
  - thirteen `--om-z-*` tokens; a dialog opened from a surface stacks above it by itself
- **A phone held sideways is a phone:** `useSheetLayout()` answers for `PHONE_SIDEWAYS`, with an opt-out (`{ sideways: false }`). A
  sideways phone pins only the tab strip.
- **The ≤ 1024 touch scale:** sentences 14, fields typing 16.
- **Dialog** gains `rail` / `steps` (+ small additive props).
  - 20 overlays moved onto it: the filters, the Deleted sheets, template dialogs, attach files, return details, move to folder, Add lead,
    Return Lead, Create Quote, import, review, the Move stage window.
  - Each was proven pixel-equal at 1440 / 1025.
  - The Move stage *step screens* keep their own shell.
- **Lint rules:** `hover-guard`, `vh-unit` and `z-literal`. After the round: hover-guard 381 → 219, vh-unit 20 → 11, z-literal 52 → 29.

### Approvals you can't miss (ask C)
- **`ApprovalMark`:** "Waiting for you" filled, with Approve beside it; "Waiting for {name}" outlined, no verb. It is in the house waiting
  tone (yellow), never purple or red.
- **Where it shows:**
  - quotes, VOs, contracts, the Price book, templates
  - project Money and Schedule; Finance costs
  - the bell; the Dashboard; the To-dos pill
- **A record's approval bar:** the yellow tone. The editor's head says the state once. On touch the approver gets the same decision
  (the Next card quotes the note; Request changes · Approve).
- **Order and count:**
  - "Approvals · n" leads every Needs card and never folds.
  - One order: what holds up a client first, then money going out, then the studio's house. Oldest first, "waiting n days".
  - A count badge on the bell and the Dashboard's door.

### The bell (ask A) and the shell (E)
- **The bell:**
  - A full-height panel beside the rail, with its 68 head's rule at y 75. Revisits REG-731; changes the mock.
  - Chips: All (Waiting on you pinned on top) · Waiting on you · Due (red while overdue) · Mentions & messages · Leads · Projects · Money.
  - Every approval kind answers in its row; the Price book approval has an Undo.
  - A sheet on a phone and a sideways phone.
- **One rail-panel frame** for Search, the bell, the studio menu and AI credits.
- **Home doors:** every "go home" door reads `homeOfRole` (the 404, record-not-found, the lock, Choose a studio).
- **Phone chrome:** the You sheet holds the person and the studio; More holds places.
- **The studio menu:** ordered by use, fits 768 high. *Reset prototype to base* moved into it.
- **The Dashboard:** one number per fact.

### Settings (ask B, G)
- **The list's head is the main header's twin:** 68 high, a bare 36 search icon at the right, the header's own stroke, so one rule runs
  at y 75. The search row is gone.
  - On press, the field grows from the icon (`ToolbarSearch fold="always"`).
  - "/" opens it where a row has no search of its own.
  - On a phone the field stays the page's first row.
- **Finance lists** open on what needs doing.
- **Toolbars** fit beside the pane at 768.
- **Rows** start with the setting; one save model per card kind.
- **The template editors** share one frame.
- **Urban Home Design** has its own facts. R211 (`lib/studios/urban-home-facts.ts`) also runs when the persona is made, so a reset keeps
  them.

### Leads, To-dos, Meetings, Chat (D)
- **Attention pills:**
  - Leads: To review · Overdue follow-ups · Not opened yet.
  - To-dos: Approvals · Overdue · Today · Unassigned.
  - They replace the approvals sentence, the review line and the icon-only chips.
- **A lead's Overview:**
  - Recent activity = the Activity tab's first rows.
  - Cards follow the stage; empty ones fold into one quiet line.
  - The header chips leave Overview.
- **One Move stage window** at every width.
- **Popovers:** one open at a time (`components/om/popover-host.ts`).
- **To-dos** opens on Open (`listsOpenOn`).
- **Meetings:** a held meeting is one record.
- **Activity** moved into the lead's ⋮ (REG-6503's rule). The strip is 8 tabs.
- **A typed name** is kept as typed (`leadNameOf`).

### Documents and Dyel's VO (B)
- **A Variation order from a Signed or Confirmed quote:**
  - In the ⋮ (the editor, the lead's Quotes row, the phone sheet) and as the lock banner's text button.
  - Before a project, it hangs off the lead with `quotes.from_quote_id` (migration **0129**, additive).
  - **VO-n is counted per lead**, so a project made later continues the count.
  - It joins the project at Won: contract = signed + approved VOs, payments rebalance, Activity "VO-n joined {project}".
  - The client approves on /confirm, which names the quote.
  - On the lead's Quotes tab the VO is listed under its quote.
- **Bug fixes:**
  - A declined VO reads Declined (the audit's blocker DOC-01).
  - The Items rows' ⋮ is bare at rest (reverses round 17's "leave").
  - One Revise, Signed said once, honest refusals.

### Projects, portal, design apps (F, M)
- One `paymentWords` story for money (an unsent invoice is never "due" in red); `moneyCard` on rows.
- Approvals lead Needs.
- The first screen says each fact once (Project info's Stage row gone).
- The phone card is two meta lines; a sideways phone takes phone cards.
- Ghosts are the page.
- A calm timeline.
- **The portal:**
  - The Home names its snapshot; R211f repairs Ryan's 19 Nov share.
  - Messages takes a dock slot (revisits REG-1050), with a pinned composer over the keyboard.
- **Design apps:** Floorplan to 3D offers "Take a photo · Choose a file" on touch.

## Baseline
Retaken on a scratch copy (previous base → migrate → restore → repairs → snapshot). What moved:
- `project_schedule_shares`: 1 row (R211f).
- `quotes.from_quote_id`: null on all 11 quotes (0129).
- Counts unchanged. Urban Home's facts come from the persona maker.

## Probes
Each lane's own probe (`design-source/verify/uh-r19/verify-r19-<lane>.cjs`, `r19-a … r19-m` in probes.cjs), run directly on the
combined build. The final tally is in `uh-r19/LAND/run/summary.txt`.

Before the full regression, the lanes restated these probes' lines, marked
"(r19 2026-12-03, a deliberate change)":
- pc-qe, pc12-a, verify-q, pm2-s04, pm2-s17, pb-r3, pm2-s03
- r18-w, rl-l4, cw, pc12-b, pm2-s46c, dash-d2, pm2-s42g, rl-fixes, rl-l3, rwd-c1, rwd-w6
- pc-ld, calm-lead cd

## The full regression (3–4 Dec) and what it fixed
Vicky's yes, 3 Dec ("don't wait for the midnight, do everything from now"), then "once everything is green then commit and push across".
It ran on `op-r19-LAND` over four workers. Each pass started from freshly restored demo data, never local.db. The runs are in
`uh-r19/reg*/summary.txt`.

| Run | When | Result |
|---|---|---|
| 1 | 3 Dec 19:56–23:00 | 144 of 323 red |
| 2 | after the fixes, on data restored 4 Dec | 312 of 324 green |
| 3 | after fork 1's second pass | 12 reds re-run |
| 4 | the final full run | 322 of 324 green |
| 5 | the last two fixes | 29 of 30 green: the two reds and the Dashboard, dock and quick-add probes |
| 6 | on data restored 4 Dec 08:15 | pc14 green once its own time window was fixed (the demo's 10:00 site visit is under way for an hour, Singapore time) |

**What made run 1 red:**
- **The day flip:** 53 probes ran after 21:30 IST, when Singapore's day becomes the next one while the base still read 3 Dec. All were
  green on fresh data.
- **One house bug:** about 40 phone reds came from the keyboard's room sticking at 1353 px (REG-8450), which pushed every sheet off the
  screen.
- **About 25 small defects** that round 19 caused, fixed as REG-8450…8470:
  - column resize, a dockless phone's floating pieces, approval rows' doors, ghosts, the lock line's name, Finance's widths at 768
  - sideways sheets, the to-do board and the bulk Assign card, the date picker's end, the phone's pencil, a kept log's link
  - the focus clearance, a docked quick add as the page's end
  - the Dashboard dock's room from the first paint
- **Deliberate changes**, restated in about 120 probes, each line marked "(r19 2026-12-03, a deliberate change)".
- **Flakes:** rbi2's three desk lines fail under four workers and pass alone.

**Calls built as recommended (REG-8465…8467, 8460):**
- A library's approvals pill is yellow, with its count alone on a phone.
- A library editor's ⋮ on a phone is the lead's.
- Tags on a sideways phone live in the card's panel.
- A full-height board is the page's end.

**Result:** every probe green on the final build: 322 of 324 in the full run, then its 2 reds and pc14 after their fixes. rbi2 passes alone.

**The runner:** a bare `wait` also waited on `caffeinate -w $$`, which waits on the runner itself, so it hung. `reg.sh` now waits on its
workers only, and takes `RUN=` for a run folder.

## Not built, and why
- **PRJ-26 (first names to the client):** kept the full name (the sales demo's F6). A "called" name is proposed.
- **CODE-13 (one pinch for three viewers):** `usePinchPan` lacks the zoom bar's `zoomTo`, so the three viewers keep `use-pinch-swipe.ts`.
- **"Quote Sent adds Contracts":** the Overview has no Contracts card, and none was invented.
- **The Move stage step screens (≤767 / upright tablet):** they keep their own shell, plus Back.
- **The sideways scroll-edge handlers** that write table-core's frozen-column contract (`data-at-end` x): left as they are.

## Needs Vicky
The list is in `.claude/calm-build/uh-r19/needs-vicky.md`. Every item is built to its recommendation.
