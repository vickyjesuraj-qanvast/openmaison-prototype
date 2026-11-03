# LD — Leads, Activity, the demo's data and the planner's furniture · outcome (the pending calls build, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-LD` (branch `pending-calls-2026-11-03/LD`, from `d3cb40e5`), changes uncommitted. Register rows
REG-4890…4900 in `reg.md`. Repair **R198**. No migration. Shots in `shots/` (and `shots/probe/` from the probe run; `shots/base/` = the base
demo for comparison); bank under `design-source/verify/pending-calls/ld/` from those (the probe writes there by default).

## 1 · Cards

**c02-r41 — built.** The empty Quotes card's From template is `variant="primary" appearance="outlined"` (`components/leads/detail/quote-card.tsx`) —
the purple outline and words of Maison AI's buttons on the same page; From scratch unchanged; both keep their presses (a blank quote · the Create
Quote window). Gerald Tan (Met) now has one filled button: the header's "Move to Quote Sent". The card's empty state only ever renders on a lead's
Overview (a project's Overview has no QuoteCard), so the change reaches exactly the record page; first-run pages keep REG-735. Ghost unaffected
(it draws no buttons for this card). Checked 1440 + 390.

**c02-r76 — built.** The On the lead card's text button reads "Save to the lead" (`components/meetings/room/meeting-room.tsx`), the header's
words; both doors open the same Save to the lead dialog; once saved both read "Saved to the lead {date}" as before. The phone (Row's phoneFold)
puts the longer label under the caption, right-aligned — checked 390. Ghost draws no action → unchanged.

**c11 — built.** At a desk (≥ 1025) the day chip sits at the left end of its rule: `.markRule { justify-content: flex-start }`, the chip's
padding 12 at a desk with a −12 margin so its words start exactly where the times start, the rule still from the rail (a 16 px stub) running on
past it (`components/om/timeline.module.css`). Measured: words and times within 0 px on Olivia's feed. Generic: the lead's and the project's
Activity, the quote's Activity trail, Maison AI's timeline answers and the Activity tab ghost all draw through these classes. ≤ 1024 untouched
(phones and tablets use day cards; where the timeline draws there, the chip stays centred). Matches `img/c11-proposed-1440.jpg`.

**c13 — built.** The day marker is 40 tall at a desk (was 48), the rule in its middle; ≤ 1024 keeps 48. Same file, same media block. Olivia's
feed −72.

**c14 — built.** `app/leads/[id]/overview.tsx` reads `TOUCH_TABLET` and `PHONE_SIDEWAYS` (the project frame's own rule, REG-4275): under a
finger up to 1024 it renders no `QuickLinks` and the ⋮ opens with `QuickLinkItems` (Create · Task · Quote · Contract · Note · Contact log ·
Meeting · AI Visualizer · Quote X-Ray · 3D Space Planner — Marketing's three) before Edit · Client portal · Copy link · Delete, the strip's own
handlers. First paint: `quick-links.module.css` hides `.aside` under the same queries, and the lead page's ghost hides its strip bones
(`components/shell/detail-skeleton.module.css` `.tools` — a file in SX's glob, see §5). Checked 768 touch, 1024 touch (the menu scrolls to its
last rows, as drawn), 1024 mouse (strip kept), 1440 (strip kept), every tab (the strip lives on the page frame). The tab strip stays (REG-2734).

**v1-blank-task — built.** One rule `lib/leads/task-title.ts` (`BLANK_TASK_TITLE = 'Follow up'` · `taskTitleOf`), 1.0's c49cd85df:
- the Tasks table's new row (the lead's tab, `/tasks`, a project's Tasks — one `TasksTable`): placeholder "Follow up" in the house grey; Enter or
  ✓ with nothing typed saves "Follow up"; a click away or Esc adds nothing (blur still cancels an empty row); the inline rename keeps refusing a
  blank (`TitleField blankAs`, only the add row passes it);
- the phone's New task sheet: the field shows "Follow up", Add is on with nothing typed;
- the touch tablet's docked quick-add row: while it is in use its placeholder reads "Follow up" and its Add shows (it showed only once typed);
  at rest it still reads "Add a task…" — **see Question 3**;
- the listing's / Overview's Tasks popover (`components/leads/tasks-popover.tsx`): its field no longer marked required, "Follow up" as its
  placeholder (the house TextField shows it once the label floats), Save on with nothing typed — the same concept, generic across 2.0;
- the server: `createTask` and the listing's `addTask` save "Follow up" for a blank name (every composer and Maison AI's / the schedule's
  `createTask` callers); `updateTask` now ignores a blank title (a rename to blank refused there too, as on screen).
1.0: the asterisk gone, hint "Defaults to 'Follow up' if left blank", Add works empty, a blank rename refused — 2.0 uses the placeholder as the
hint (the card's drawing), no helper line. Not reached: a project milestone panel's "New task" field (PX's file) still needs a name typed — the
server would save "Follow up" if it sent a blank, but its Add stays off while empty (see §5).

**c21 — built.** Repair **R198** (`scripts/repair-r198-past-record.ts`, called from `scripts/repair-demo-data.ts` after R197, its five checks
appended to the closing list) writes **19 decided leads** dated 118–230 days before the run day — **17 Lost, 2 Won** (the card said "about 20";
see Question 1 on 4 → 2) — each with its trail per REG-343 (seen, member + `assigned_at`/`assigned_by`, a Contacted log with the contact's own
"when", Met for 8, Quote Sent naming the uploaded quote for 7, Lost with its reason/competitor, every move `moved_by` its member). The two Won
(Lionel Tay · Priscilla Ho, Landed — Terrace over S$100K) go through the Won step's **upload path** (the signed quote kept in Files with real
bytes, the paper agreement a Signed uploaded contract keeping its copy), their projects **P-2026-006 · -007** (completed; starter folders;
30/70 invoices INV-2026-011…014 sent, filed in Files › Payments and paid, receipts RCT-2026-011…014 with link tokens; the designer's 3%
commission paid; completed once the last payment was in). Every record is more than 90 days old, so the Dashboard's 90-day tiles and 30/90-day
reports read as before (checked: the four Pulse tiles identical to the base). **The figures, by the existing rule:** Rahul Menon "…Call or
WhatsApp within 24h: leads contacted same-day reach Met **2.3×** more often" and "Budget fit · strong match … book a meet **3.1×** more often" —
exactly the drawn proposal; Contacted leads "won **2.0×**", Met "win **1.7×**", Quote Sent "within **10** days". On Hold's figure stays out (no
past holds). The full repair runs green (all checks pass), a second run writes nothing. One repair check restated: "Quote Sent / Won lead with
no quote" now accepts a Won lead whose Won step uploaded the signed quote kept in Files with its bytes (the app's own upload path; marked
"a deliberate change"). **What else moves** (all-time figures, not the 90-day ones): the Dashboard's Pipeline "Won" bar 3 → 5; the leads listing
gets 19 rows (sorted to the bottom by created date; Lost 7 → 24, Won 3 → 5); Projects › Completed 1 → 3; Reports' 12-months / All ranges,
Sales' Over time and By source, Finance's 12-month figures and Commission's paid history; Response time / Insights all-time. Don't run
`db:baseline` — the orchestrator does.

**c23 — built.** `scripts/viz/sample-looks.mts` saves at `jpeg({ quality: 80, mozjpeg: true })`; re-run once — all 76 made-ahead pictures
(75 looks + the bedroom's golden hour) made again from the engine's render. **Bytes saved: 7,366,891 → 4,973,001 (−2.39 MB, −32.5 %)**; the
60 pending-pass looks −32.7 %; the samples folder 7.33 → 5.05 MiB. Pixels: mean absolute difference 1.3–2.1 / 255, ≤ 0.11 % of pixels off by
more than 24 (compression only — the first five, made on 10-15, re-render to the same picture). Card size at 2× and a 1:1 crop side by side:
`shots/c23-compare.jpg` (no difference seen). Untouched: the owner's photos, the sketch, the empty plate.

**c24-4 — built.** `lib/port/member-roles.ts` `portMemberRole` (pure, no imports): accounting-only → Accounting, active as 1.0 had them; any
other role tag beside it keeps map 12's mapping (owner > admin > manager > id); untagged → Designer (1.0's `?? "id"`); an inactive member no
record names lands nobody. Nothing on screen. The FROM-1.0-TO-2.0.md line is under Requests.

**c24-8 — built.** 1.0's catalogue (`src/data/floor-plan-furniture.ts`, identical on qanvast and plg; 393 pieces) → **350 added, 43 already
2.0's** (`V1_SAME_AS`), **392 pieces in all**; **two groups added after Decor: Lighting · Outdoor** (the card left "two more groups or Decor"
open — Question 2); human figures (and 1.0's pets) in Decor. Names: 1.0's words in sentence case with 2.0's comma for a trailing qualifier
("Coffee table, oval", "Sectional sofa, 5-seater"). Sizes in cm, 1.0's colours. Shapes: 2.0's 30 plus two drawings 2.0 lacked — `figure`
(a person for scale) and `stairs` (REG-4899, invented UI). Wall-hung pieces (54) rise to 1.0's mount height (`lift`, read as 1.0's 3D builders
read it — a centre height) in 3D and on a wall's elevation; non-pendant ceiling pieces sit against the ceiling; a flush light / downlight hangs
with no cord (`cordOf`). The layout check learns every key (`isPieceKey` reads the merged list); placing 1.0's Recliner saves and survives a
reload. **Repo weight added: `lib/planner/catalogue-v1.ts` 59.6 KB + the generator `scripts/planner/v1-furniture.mts`**; the 113 MB of models
not added. Generic: the Furniture panel (count, chips, search, describe-a-piece's fallback finds 1.0's names), 3D, the top view and thumbs,
elevations. Checked 1440 + 390 (chips wrap to three rows on a phone, no sideways scroll).

## 2 · Questions for Vicky (held to the end)

1. **c21 — 2 Won instead of the sketch's 4.** The card's proposal says "about 20 … a Won lead with its project"; its drawing's caption says "16
   lost, 4 won". Every won lead needs a whole project trail (REG-343: contract, project, invoices, payments, receipts, commission, completion),
   so I built the fewest that give every figure the card drew: 2 won (both Landed — Terrace, so Rahul's sweet spot shows) + 17 lost.
   *Recommendation: keep 2.* Readings: (a) 2 won, as built — the figures are exactly the drawn 2.3× / 3.1×; (b) 4 won — two more completed
   projects and their money (the figures move).
2. **c24-8 — Lighting and Outdoor as their own groups** (built) or inside Decor (the card offered both). *Recommendation: their own groups* —
   27 lights and 11 outdoor pieces would bury Decor's 90; the chips wrap fine on a phone.
3. **v1-blank-task — the touch tablet's docked row at rest** still reads "Add a task…" (its invitation) and switches to "Follow up" once in use.
   *Recommendation: keep.* The card drew the desk row and the phone sheet only.
4. **c21 — numbers given out of their date order.** The past projects, invoices and receipts take the next numbers (P-2026-006/007,
   INV-2026-011…014, RCT-2026-011…014) though they are dated March–July, before the demo's own P-2026-001 (August). Renumbering the demo's
   records would change what it shows today. *Recommendation: accept* (only seen by sorting by number and date side by side).
5. **c14 — a phone held sideways.** Built as the project does (no strip on a sideways phone either, the ⋮ carries Create); the card names only
   the touch tablet. *Recommendation: keep — one rule for both record pages.*

## 3 · Ledger

| What | Where | Was | Now |
|---|---|---|---|
| From template | Lead Overview · empty Quotes card | filled primary | outlined primary (purple outline + words) |
| On the lead's button | Meeting room · On the lead card | "Save" | "Save to the lead" |
| Day chip | Activity timelines at a desk | centred on the rule | left end, words over the times |
| Day marker | Activity timelines at a desk | 48 tall | 40 tall |
| Create strip | Lead page, touch ≤ 1024 / sideways phone | the 72-wide glyph rail | not drawn; ⋮'s first group "Create" (9 rows) |
| Lead ghost's strip | Lead page ghost, touch ≤ 1024 | bones drawn | none |
| New task row, empty | Tasks tables (lead, /tasks, project) | no placeholder; Enter closed it | "Follow up" placeholder; Enter / ✓ adds "Follow up" |
| New task sheet | Phone | Add off until typed | Add on; "Follow up" placeholder |
| Quick-add row | Touch tablet | Add only once typed | Add while in use; "Follow up" placeholder in use |
| Tasks popover composer | Listing · Overview | field required; Save off until typed | not required; "Follow up" placeholder; Save on |
| Blank rename | server `updateTask` | accepted a blank title | keeps the name |
| Past record | Leads listing, Projects, Finance, Reports | 10 decided leads | 29 (19 past: 17 Lost, 2 Won + 2 completed projects) |
| AI brief figures | Lead Overview (New · Contacted · Met · Quote Sent) | advice, no figure | the rule's figures (2.3× · 3.1× · 2.0× · 1.7× · 10 days) |
| Sample looks | `public/visualizer/samples/**` | JPEG q90, 7.03 MiB | q80 mozjpeg, 4.74 MiB |
| Furniture | 3D Space Planner › Furniture | 42 pieces, 7 groups | 392 pieces, 9 groups (+ Lighting · Outdoor) |
| Two drawings | Planner top view / 3D | — | a person, a flight of stairs |
| Port rule | `lib/port/member-roles.ts` | — (map 12: accounting-only lands inactive) | accounting-only → Accounting, active |

## 4 · The guard and the probes

Guard (`$U/w10/guard-before.json` → `LD/g.json`): ✓ pages none gone · ✓ server actions none gone · ✓ handles none gone · ✓ keys none gone ·
new handles 0.

Static: `npx tsc --noEmit -p .` clean; `npx eslint` on every folder touched clean; `npm run design:lint` ✓ nothing new.

My probe `design-source/verify/pending-calls/verify-pc-ld.cjs` (+ `pc-ld-pure.mts` 31 pure checks, `pc-ld-r198.mts` its R198 helper; writes R198
when the DB lacks it and removes it after — round trip checked byte for byte with `.dump`): 77 / 77 (§4a).

Restated (each line carries "(the pending calls build 2026-11-03, a deliberate change)"):
- `uat-655/verify-up-pl.cjs` — the base may now quote its own record (R198): Olivia's nudge leads into its figure (a colon) when the base has
  same-day contacts; the phone says what the desk says; "taken away" returns to the base's own brief; the every-stage base check strips the
  rule's own sentences before testing for numbers. Holds on a base with or without R198 (73 / 73 · 75 / 75).
- `uat-655/verify-up-pp.cjs` — the first five looks' hashes are the q80 files (c23).
- `responsive-all/verify-rwd-a.cjs` — the desk chip at its rule's left end over the times (c11), was "centred (REG-190)".
- `responsive-quotes/verify-rq-k4.cjs` — a touch tablet's lead page draws no strip (Quotes tab sideways, Overview upright) (c14).
- `responsive-projects/verify-rp-pk2.cjs` — the LEAD page at 768 touch: no strip, ⋮ opens with Create (c14; was "keeps its strip").
- `pending-modules/verify-pm2-s23.cjs` — the On the lead button is "Save to the lead" (c02-r76).

**§4a — runs** (my build, through the limiter, one server at a time on 3941 / 3942):

| Probe | Base | Result | Restated |
|---|---|---|---|
| `pc-ld` (new) | lane base, R198 written by the probe and removed after | **77 / 77** · the DB as found (`.dump` diff 0) | — |
| `up-pl` | base + R198 | 73 / 73 | the base may quote its own record (4 lines, each conditional, so they hold on either base) |
| `up-pl` | lane base (no R198) | 75 / 75 | — |
| `up-pp` | base + R198 | 67 / 67 | the first five looks' hashes (c23) |
| `rwd-a` | base + R198 · lane base | 106 / 106 · 106 / 106 | the desk chip at its rule's left end (c11) |
| `rq-k4` | base + R198 | 146 / 146 | no lead strip under a finger (c14) |
| `rp-pk2` | base + R198 | 104 / 104 | the LEAD page at 768 touch (c14) |
| `pm2-s23` | base + R198 · lane base | 158 / 158 · 158 / 158 | "Save to the lead" (c02-r76) |
| `rl-l4` · `rl-l3` · `dash-d1` · `us-sl` · `ul-lb` · `insights-head` · `ux-p3` · `kb-r1` | base + R198 | 115 · 105 · 185 · 46 · 46 · 16 · 95 · 36 — all green | — |
| `ghosts-strips` | base + R198 | ran clean (a capture probe, no assertions) | — |

"base + R198" = the lane base with the whole repair run (all checks pass) — what the base will be once the baseline is retaken.

## 5 · Requests

1. **`design-source/verify/regression/probes.cjs`** — add:
   `add('pc-ld', 'pending-calls/verify-pc-ld.cjs', { args: ['$DB', '$L/shots', '$BASE'], timeout: 1500 })`
2. **`components/shell/detail-skeleton.module.css`** (SX's glob) — **already made in my tree, please land it from my diff**: the lead page's ghost
   hides its Create strip under a finger (3 lines, before the `@media (max-width: 767px)` block):
   `@media (hover: none) and (max-width: 1024px), (max-width: 1024px) and (orientation: landscape) and (max-height: 500px) { .tools { display: none; } }`
   (the project ghost wraps its strip in `.createGhost` and hides it already, so nothing else changes).
3. **`FROM-1.0-TO-2.0.md` §9 #4** — mark it answered: "A 1.0 member tagged only "accounting" lands as 2.0's Accounting role, active — a member
   with accounting plus another role tag keeps that role's mapping (map 12); `lib/port/member-roles.ts` `portMemberRole` (pending calls build,
   card c24-4, REG-4896)." And §9 #8: "1.0's 393 catalogue pieces are in the planner's library (350 added, 43 already 2.0's — `V1_SAME_AS`),
   generated by `scripts/planner/v1-furniture.mts` into `lib/planner/catalogue-v1.ts` (REG-4898); the 330 model files (113 MB) remain the
   content port's, loaded on demand from storage." Map 12 (`design-source/context/parity/12-…` §2) carries the old rule — Vicky's file; a
   one-line note there if he wants it.
4. **PX (optional, generic reach of v1-blank-task)** — `components/projects/schedule/milestone-panel.tsx`'s "New task" field could take the same
   "Follow up" placeholder and an Add that works empty (`taskTitleOf` from `lib/leads/task-title.ts`); the server already saves "Follow up".

## 6 · Migration / repair

No migration. **Repair R198** (`scripts/repair-r198-past-record.ts`; `scripts/repair-demo-data.ts` imports it, calls it after R197 and spreads
`pastRecordChecks(sid)` into the closing checks). Tables written (all OR IGNORE by fixed `sid` ids): `leads`, `lead_assignees`, `stage_logs`,
`contracts`, `projects`, `lead_files` (+ `lead_file_images` for the two signed quotes), `project_invoices`, `project_payments`,
`commission_payouts`, `lead_events`, `notifications` (two read commission bells), `settings.project_numbers_given` (P → 7). Run on a copy of
the lane base: all checks pass; a second run writes nothing. Then `db:baseline` (the orchestrator's).
