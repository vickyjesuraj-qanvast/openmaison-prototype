# SX — the shell, Settings, Company and the website (the pending calls build, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-SX` (from `d3cb40e5`, uncommitted). Register rows REG-4860…4877 in `reg.md` beside this file.
Probe `design-source/verify/pending-calls/verify-pc-sx.cjs` — **121 / 121** on a fresh copy of the lane DB (1440, 390 touch, 390 × 524 for the
keys). Shots banked in `design-source/verify/pending-calls/sx/` (43: each card at 1440 and 390, the keyboard at 390 × 524).

## 1 · Cards

All twelve are **built**, each as drawn, with its card's `copy` word for word and everything its `keeps` names.

### c08 — a dialog's subtitle reads 14 on a phone · built (REG-4860)
One rule in the house head: `components/om/dialog.module.css` `.subtitle` is `--om-type-body-m` (14/20) at ≤767, 12/16 from 768. Every
`SurfaceHead` (Dialog in every size, ConfirmDialog, Drawer, the house Sheet, the hand-rolled overlays) follows; nothing per dialog. Title, ✕,
rule unchanged. Probe: 390 = 14px/20px, 1440 = 12px/16px, the title 20 at both. The alternative (14 on touch tablets too) not built.

### c03 — "Open to new leads" on Your profile · built (REG-4861, reverses REG-3089, the word only)
`TAKE_LEADS.label` (`components/profile/your-profile-ghost.tsx`) — the page, the switch's accessible name and the ghost read it. ⌘K's row
`open-to-leads` is titled "Open to new leads"; its words carry "take new leads" (`lib/global-search/model.ts`). Record, snackbar, Undo,
refusal untouched. Reaches: Your profile at every width, its ghost, ⌘K.

### c04 — Company › Profile's "Save changes" · built (REG-4862, reverses the calm build's 5-18, the word only)
`components/company/profile-view.tsx` header button; `ProfileGhost`'s slot widened 72 → 126 (as Brand kit's / Your profile's "Save changes").
The About card keeps "Save" ("Save the About page"). Still saves only the company details and rests while only the About card changed.

### c02-r08 — Team workload's key · built (REG-4863)
`TeamKey` (team-card.tsx): a filled segment + "projects", a faint one + "room", in the head's grey where "projects / capacity" stood; the marks
are the bar's own (`--tone-4`, `--track`). Rows unchanged. The ghost draws the key (`TeamKeyGhost`). `TEAM_KEY` in `lib/dashboard/cards.ts`.

### c02-r05 — See all gathers the projects' to-dos · built (REG-4864)
`components/dashboard/inbox/needs-inbox.tsx`: in See all's **All** view the projects' standing to-dos go to the list's end under "Project
to-dos · n · set-up steps, …, compliance", the first three with their verbs, then "Show n more project to-dos" opens the rest in place
("Show less" folds them). A tab other than All lists as before; the card, its 50, the greeting and the tabs are untouched. What counts is what
the heading names — `isProjectToDo` (`lib/dashboard/inbox.ts`): `need:setup-*`, `need:start`, `need:milestone-start`, `need:share`,
`need:week-update`, `need:crew-gap`, `compliance` — which on the demo is exactly the card's eleven (Start the project, Painting's start, a
contractor to book, this week's update, schedule changes to share, the signed contract, Invite the client, four compliance rows). A hold's
Resume, waiting / late work, approvals, clients, money keep their rank. A Since chip that reveals a folded to-do opens the fold first. The
calm build's dormant per-project fold (`FOLD_STANDING`) keeps its own mark (`isStandingToDo`, now named, same rule). Probe at 1440 and 390:
3 of 11 shown, "Show 8 more project to-dos", all 51 in the drawer once opened, the block is the list's last child, a tab has no gathering.

### c02-r16 — the Maison AI button at a desk · built (REG-4865)
`useStepAside` (components/shell/maison-fab.tsx): at a desk (`(hover: hover) and (min-width: 1025px)`), while words, a picture or a control
sit under its resting corner, `data-aside="edge"` → `translateX(28px)`, opacity 1 (doubled class, order-proof over the fade rule). Whole
again when the pointer is on the button's own strip, on keyboard focus (`:has(:focus-visible)`), and wherever nothing sits under it. Phone tuck,
drag, ⌘J, the sheet untouched. Probe: Company › Members' "7 leads" reads whole and the pointer reaches it; pointer on the button → whole;
leaves → slides; Tab → whole in its corner. An app frame that places its own button (the AI Visualizer's spot beside its rail, `className`) never
slides — its spot is chosen clear; the planner, the quote and template editors use the corner and slide like every page. **Held question 1**
(the "120 px" wording).

### c02-r73 — the prototype's notes in the Demo chip · built (REG-4866 · 4867 · 4868; reverses R-73 · R-77 · R-87, placement only)
- A meeting (`components/meetings/room/meeting-room.tsx` `StandIn`, both cards that draw it, and the room's ghost): "Type what’s said, or
  paste a transcript — Meeting Copilot reads it as you go." + the house `DemoNote` ("Listening isn’t connected in this prototype — the words
  come from what you type or paste.", the card's drawn sentence — **held question 2**). `lib/meetings/model.ts`.
- Qanvast Ops › Hangouts: one `DemoNote` beside the search (`hangouts-sample`, the sentence word for word); no "Sample" on a card; the line
  under the list gone into the chip; a sample Hangout's page wears `DemoNote` (`hangout-sample`) in place of its Sample MetaChip. The list's
  ghost draws the chip while the events are samples (new seed `hangouts.sample`, lib/ghost-shapes.server.ts).
- Lead credits · Reviews: the foot sentence is `DemoNote` in the view's bar (`qanvast-account-sample`), as the calm build had it; both ghosts
  draw it while the stand-in answers.
A tap opens each chip's sentence on a phone (RS1's house tooltip) — probed at 390. The ghosts draw the chip at its own width: the ghost kit's
`GhostChip` gained an additive `icon` (the MetaChip's 4 / 12 / 4 lead) — `pm2-s27`'s ghost check caught the 12 px the plain box missed; the
Hangout page's ghost chip is 58 (was the Sample chip's 64).

### c02-rs6 — five spots · built (REG-4869…4873)
- (a) `components/visualizer/editor/topbar.module.css` `.titles[data-whose]` stacks the chip above the name (column); both bars put the chip
  first in the DOM (`planner-topbar.tsx`, the Visualizer's `topbar.tsx`), both ghosts stack it. Phone: chip hidden as before; a phone held
  sideways (44 bar): beside the name again (row-reverse).
- (b) the Visualizer card's foot through the gallery's `foot` prop, in the gallery's own words, wrapping on a phone (`.footLine`). The gallery's
  ghost still draws one foot line on a phone — **Request R2**.
- (c) `.ribbons.ribbons { flex-direction: column }` + a two-line clamp on `.dealRibbon` (marketplace.module.css).
- (d) `dealEndChip` · `dealStartLine` (lib/marketplace/model.ts) — the chip the end, the line "Started 14 Oct" / "Starts …". **Held 4.**
- (e) Rules by home: "Rules for" (aria-label = the whole sentence) + the kind chips in its bar, search at the right; ghost follows.

### c02-pages — Studio notifications folds by area · built (Studio notifications only — Roles & access is RO's) (REG-4874)
`lib/notifications/areas.ts` (new): the eleven areas over all 105 events (an unnamed event falls into Studio). `notifications-settings.tsx`:
area heads as rows of the event table (11 + 11 + 5 + 2 + 9 + 23 + 15 + 14 + 3 + 9 + 3 = 105), Leads open, an area holding a change opens too,
closed rows stay in the DOM with `hidden` (every `event-*` handle kept); Message wording folds by the same areas (208 messages); Messages to
clients (`client-messages-settings.tsx`) keeps its table and folds the words into "The words of these messages · 36 messages, WhatsApp and
email"; Open all / Close all on the two cards' heads (the quieter defaults' press sits beside it). Message wording and Messages to clients
moved out of the read-only `fieldset` so a reader opens folds (their switches / Edit already refuse a reader themselves). Settings ghost redrawn
by area (`settings-ghost.tsx` `NotificationsCards`). 1440 page: 7,487 px (was 27,792). Members unchanged.

### p1-a5 — Add member refused once the seats are used · built (REG-4875, **reverses REG-1780**)
Rule in `lib/company/member-rules.ts` (`seatLimitOf` — the members page's existing limit rule, now shared; `seatBlock`; `seatsFullLine`;
`SEAT_FIRST`). Dialog (`members-view.tsx`): the seats line becomes the reason, "All 7 seats on your plan are used — add a seat for Nadia first."
+ the Owner's "A seat more is S$35 a month." and Change seats / an Admin's "Dane changes the plan’s seats." / another plan's "Seats are changed
in Plans."; Add member rests inside the house refused-control pattern with "Add a seat first"; Accounting and Marketing take no seat → never
refused. Server (`app/company/members-actions.ts` `seatRefusal`): `addMember` and `inviteMemberAgain` (1.0's invitation-send path) refuse in the
same words. People and roles keeps its over-limit line and Change seats (grandfathered: nobody removed) — probed. **Reaches:** Qanvast Ops ›
Hangouts › Invite someone new goes through `addMember`, so it is refused there too, said through the house `couldnt` ("Couldn’t invite them —
All 7 seats …"); its own dialog doesn't show the line beforehand (**held 9**). **Held 6** (reactivate, role change). 1.0 read: PLG's seat-enforcement spec (`1de6d2259`, `23bbbf76d`): blocks additions when used ≥ limit, pending invitations hold seats.

### c16 — the page fits above the keyboard · built (REG-4877)
`app/layout.tsx` viewport `interactiveWidget: 'resizes-content'`. `components/shell/keyboard-room.tsx` (mounted once by the root layout,
touch only): while a typing field has focus AND the window is a keyboard shorter than at rest (only a resized page — never an iPhone),
`html[data-om-typing]`; `app/globals.css` sets the dock token to 0; `.dockFrame` (studio dock, portal bar, project site bar) and the Maison AI
button step away (their own sheets); any other foot fixed/stuck to the screen's foot that doesn't hold the field and isn't an overlay or a
panel is marked `data-om-keys-away` (visibility hidden) until the keys go down. The check the card asked for, at 390 × 524: /leads search
(dock, button away; field in sight), a project's Notes (site bar away, the note in sight), a project's Messages (name at the top, Send 3 px
above the keys), sheets — Add member, a lead's form, the message editor, Maison AI — pinned foots above the keys, bodies scroll. The Maison AI
dock's own lift reads 0 on a resized page (its sum). **Request R1** (the Messages floor on a shorter room).

### c35 — sign-up asks "send me news", unticked · built (REG-4876)
`components/auth/studio-sign-up.tsx` code step: the DS Checkbox, unticked, under Keep me signed in (`SIGN_UP.news`). `startStudio({ …, news })`
→ `createStudio(r.studio, { via, marketingOptIn })` → the provisioner writes `marketing_opt_in = 1` and `marketing_opt_in_at` on the new Owner
only when ticked. Probe: unticked at 390 and 1440; a ticked start keeps 1 + its moment in the new studio's DB; an unticked start keeps 0 / null;
the demo's members never written. **Held 7.** 1.0 read: `f866ac2de` (deployment/plg) — both boxes pre-ticked there; ours unticked per the card.

## 2 · Questions for Vicky (held to the end)

1. **c02-r16** — the card: "slides back whole when the pointer comes near (the 120 px it already watches)". The 120 px zone covers the very ⋮ /
   count under its resting corner, so reaching for them would pull the button back over them. Built: "near" = the pointer on the button's own
   strip (8 round). Recommend keeping it.
2. **c02-r73** — the chip's sentence for the meeting: the card's copy names only the studio's half; the drawn card shows "Listening isn’t
   connected in this prototype — the words come from what you type or paste." Built the drawn sentence. Alternative: the bare "Listening isn’t
   connected in this prototype."
3. **c02-r05** — which rows are "project to-dos": built by the heading's own list (set-up · starts · a schedule to share · a weekly update · a
   contractor to book · compliance), which gives exactly the card's eleven on the demo; a hold's Resume and waiting / late milestones stay among
   the decisions. "Show less" (the house word, Team workload's) folds them back — invented here.
4. **c02-rs6 (d)** — the card says "Ends in 3 days" in yellow "in the last week"; today yellow means the last three days (`endsSoon`, shared with
   the brand card's words). Kept three. Recommend leaving it, or widen both to seven together.
5. **c02-pages** — "an area holding a change opens too": built as a channel off the house defaults (events) and a message off the house draft
   (wording). "Close all" is Open all's other face — invented.
6. **p1-a5** — Reactivate and a role change into a seat-taking role (from Accounting / Marketing) also make a seat-taker but are not refused
   (1.0's spec lists additions and invitation sends only). Recommend refusing both in the same words.
7. **c35** — the consent can't be seen or withdrawn in 2.0 yet (PDPA asks for a way to withdraw). Recommend a line on Your profile › Your
   notifications. Only the Owner is asked (members added later aren't) — as 1.0.
8. **c04** found on the way (not built): the About card's year helper "Shown as ‘Est. 2012’" under 2014 reads like a wrong year — show the typed
   year?
9. **p1-a5** — Qanvast Ops › Hangouts › Invite someone new is refused by the server's seat rule (said in its snackbar) but its dialog doesn't
   show the seat line or rest its Invite beforehand. Recommend the same line and rest there (one shared piece with Add member).
10. **c02-rs6 (c)** — on a phone a Featured brand's card shows no deal ribbon (as before) and a non-Featured one's deal can exceed two lines in
    the narrow ribbon ("S$0.50 off every sqft above 800…"). Built to the card's two lines; recommend leaving it.

## 3 · Ledger (what moved or is new)

| What | Where | Was | Now |
|---|---|---|---|
| Dialog subtitle size | every SurfaceHead, ≤767 | 12/16 | 14/20 |
| Your profile switch label (+ aria name, ghost) | /profile › New leads | Take new leads | Open to new leads |
| ⌘K row title | global search | Take new leads | Open to new leads (still found by "take new leads") |
| Header save button | Company › Profile | Save | Save changes |
| Team workload key | Dashboard › Team workload head | "projects / capacity" | ▬ projects · ▬ room |
| Project to-dos | Dashboard › See all (All view) | spread among the rows by rank | gathered at the end: heading, first 3, "Show n more project to-dos" / "Show less" |
| Maison AI button over content | every desk page | rests whole over it | slides 28 px into the margin; whole on hover / focus |
| Listening line (prototype half) | meeting Get ready + What's being said | in the line | Demo chip at the line's end |
| Hangouts sample line + cards' "Sample" | Qanvast Ops › Hangouts | line under list + a word on every card | one Demo chip beside the search |
| A Hangout's Sample chip | Hangout page header | MetaChip "Sample" | Demo chip |
| Lead credits / Reviews stand-in line | view foot | a line | Demo chip in the view's bar |
| Whose chip | Planner + Visualizer editor bars | beside the name | above the name |
| Visualizer card foot | /visualizer, phone | one line, cut | wraps |
| Deal ribbon | Marketplace cards | one line beside Featured, cut | under Featured, up to two lines |
| Deal dialog dates | deal dialog | chip end + "Runs 14 Oct – 18 Dec ’26" | chip end + "Started 14 Oct" |
| Rules head | Compliance › Rules by home | "Rules for an HDB flat" over the chips | "Rules for [chips]" on one line |
| Events | Settings › Studio notifications | 105 rows | 11 area folds (first open), Open all / Close all |
| Message wording | same | every message open | folded by area, Open all / Close all |
| Client messages' words | same, Messages to clients | every message open | one fold "The words of these messages · n messages…" |
| Message wording / Messages to clients | same | inside the read-only fieldset | outside it (folds open for readers) |
| Add member with no free seat | Company › Members dialog + server | said, never refused | refused (line = reason, button rests "Add a seat first"); Invite again refused the same way |
| News consent | /sign-up code step | — | unticked checkbox; consent + date stored when ticked |
| Viewport | every page | — | interactive-widget=resizes-content |
| Fixed feet while typing (Android) | dock, site bar, portal bar, Maison AI, sticky feet | ride on the keys | step away (resized pages only) |
| `GhostChip icon` (house ghost kit, additive) | components/shell/ghost-kit.tsx | a label box only | optional MetaChip icon room |
| `lib/notifications/areas.ts` (new) · `components/shell/keyboard-room.tsx` (new) | — | — | the areas model · the keyboard's room |

## 4 · The guard and the probes

Guard (`guard.mjs diff $U/w10/guard-before.json $U/SX/g.json`): pages none gone · server actions none gone · handles none gone · keys none gone
· 10 new handles.

**My probe** `pc-sx` (`design-source/verify/pending-calls/verify-pc-sx.cjs`): **121 / 121** on the final build, a fresh copy of the lane DB,
put back as found (the studios a sign-up makes are removed and the server opened on the demo again).

**Regression** (`run.cjs` on my ports, fresh base copies migrated to my 0123), final build — **43 probes, all green**:
dash-d1 185 · dash-d2 151 · dash-d3 128 · dash-d4 111 · pm2-s17 131 · pm2-s18 64 · pm2-s22 110 · pm2-s23 158 · pm2-s26 109 · pm2-s27 160 ·
pm2-s31 105 · pm2-s35 137 · pm2-s37 84 · pm2-s41b5 183 · pm2-s44o 56 (with `OPENMAISON_DEV_PREVIEWS=1`, as the brief notes — without it its three
email-logo checks fail, not mine) · pm2-s46a 118 · pm2-s46b 91 · pm2-s09 77 · pm2-s01 60 · tpl-parity 24 · st-r1 71 · st-r2 41 · st-r3 29 ·
sw-r4 · dane-p2b · dane-p6 · uq-r8 (all 0 ✗) · pm-h 51 · ke 31 · ul-lc 57 · up-pl 75 · up-ph 42 · rp-pk1 73 · rwd-w1 62 · rwd-w4 38 · rwd-w6
69 · overlays 72 · ur-cc 74 · view-as 24 · pj-gap-i 82 · viz-studio 37 · search (0 ✗). pm2-s42a (runs directly): 92 / 93 — its one red,
"restored earlier in the day … settings.updated_at", is **not mine**: the baseline's `two_grades` setting carries `updated_at` in milliseconds
(year 58806 — wave C's R193 writes `Date.now()` into a seconds column), so a restore always finds it "after now". Flag for the orchestrator.

**Restated, each line marked `(the pending calls build 2026-11-03, a deliberate change)`** — never a functional check weakened:
- c02-r05: `dash-d2` `expand()` and `pm2-s22` `openAll()` also open the projects' to-dos past the first three, so "every row is in the drawer"
  holds as before.
- c02-r08: `dash-d3` the key reads "projects room" (was "projects / capacity").
- c02-r16: `dash-d4` R-16 at a desk: in sight in full colour, `data-aside` null **or `edge`** (slid into the margin).
- c03: `pm2-s46a`, `pm2-s42a` ⌘K's row "Open to new leads".
- c04: Company › Profile's header press `{ name: 'Save changes', exact: true }` in `tpl-parity` (2), `st-r1` (1), `st-r3` (4), `pm-d` (1),
  `pm2-s37` (1), `uq-r8` (1).
- c02-r73: `pm2-s23` the listening line's two halves (line + chip aria-label); `pm2-s27` the Demo chip beside the search (aria-label, role
  note), no "Sample" on a card, the Hangout page's Demo chip; `pm2-s41b5` the chip in the view's bar.
- c02-pages: `pm2-s18` opens Tasks and files before switching task comments' Email; `ul-lc` and `pm2-s42a` press Open all before reading
  switches / the page's words.
- p1-a5: `pm2-s09` asserts the refusal (line + resting button; Accounting brings it back) where it asserted "never a refusal", then raises the
  plan's seats (as Change seats would) for its later adds; `st-r2`, `sw-r4`, `dane-p2b`, `dane-p6`, `pm2-s08`, `pm2-s44o` (put back in its
  finally) and `pm2-s27` (the Hangout's Invite someone new goes through `addMember`) give the plan seats before adding.
Unregistered probes I read and left: `pm-j`, `pm2-s07`, `pm2-s28` (planner chip text unchanged), `pj-fix-E`, `pj-r7`, `pm2-s26`, `pm2-s41b4`,
`ke` (they count or read the folded rows, which stay in the DOM — `innerText` of a hidden row is its text).

## 5 · Requests (files I don't own)

- **R1 · PX — `components/projects/messages/messages.module.css`** (c16): let the conversation pane's 320 px floor give while the keys are up, so
  on a shorter room (420) Send stays above them and the name at the top (measured: at 524 it fits by 3 px; at 420 the page scrolls 57 px and
  Send sits under the keys). Inside the existing `@media (max-width: 767px)` block, after the height rule:
  ```css
  :global(html[data-om-typing]) .card[data-pane], :global(html[data-om-typing]) .tab > .card, :global(html[data-om-typing]) .pane > .card { height: max(200px, calc(100dvh - var(--pane-top, 236px) - var(--app-mobile-dock-height, 0px) - var(--om-spacing-2))); }
  ```
- **R2 · QP — `components/company/templates/library-gallery.skeleton.tsx`** (c02-rs6 b): a phone-only foot line count so the Visualizer's ghost
  draws its wrapped foot: add `footLinesPhone?: number` to `LibraryGalleryGhost` and, in the card's `gallery.usage` span, draw
  `footLinesPhone - 1` extra `<Bone … className={`${styles.gLine} ${styles.gFoot2} ${phoneOnly}`} />` (phoneOnly from ghost-kit); then I
  (or the orchestrator) pass `footLinesPhone={4}` from `VisualizerHomeGhost` (components/visualizer/home/home-skeleton.tsx).
- **R3 · probes.cjs** — `add('pc-sx', 'pending-calls/verify-pc-sx.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the pending calls build — SX: the shell, Settings, Company, the website`
- **R4 · FROM-1.0-TO-2.0.md / the developers' services map** — (a) seats are enforced (REG-1780 reversed): `addMember` / `inviteMemberAgain`
  refuse past the plan's seats, `seatLimitOf` is the one limit rule; (b) the studio provisioner's `create(s, { via, at, marketingOptIn? })` —
  a production provisioner writes `members.marketing_opt_in` / `marketing_opt_in_at` on the Owner only when `marketingOptIn` is true (1.0's
  migration 453 columns).

Files outside my listed set, each a small hunk in my card's own region: `lib/global-search/model.ts` (the ⌘K row), `components/company/
company-ghosts.tsx` (ProfileGhost's slot), `lib/ghost-shapes.server.ts` (the `hangouts.sample` seed), `components/compliance/*` (the Rules
line), `components/planner/editor/planner-topbar.tsx` + `components/planner/planner-ghosts.tsx` and `components/visualizer/editor/topbar.*` +
`components/visualizer/skeletons.*` (the name chip), `lib/marketplace/model.ts` (the deal's dates), `lib/meetings/model.ts` + `components/
meetings/room/*` (the demo line), `components/hangouts/*`, `components/qanvast/account/*`, `app/settings/client-messages-settings.tsx`,
`app/settings/settings-ghost.tsx` (the notifications region only) and `app/settings/settings.module.css` (an appended block), `app/globals.css`
(an appended block), `lib/studios/model.ts` + `app/sign-up/actions.ts`, `lib/dashboard/inbox.ts` · `inbox-queries.ts` · `cards.ts`.
**Merge note:** RO folds Roles & access in the same `settings-ghost.tsx` / `settings.module.css` — my hunks are the notifications region and
an appended `.area*` block; RO's fold may reuse `.areaRow` / `.areaToggle` if it wants one look.

## 6 · Migration / repair

Migration (additive): `members.marketing_opt_in` integer boolean NOT NULL DEFAULT false · `members.marketing_opt_in_at` integer (timestamp,
nullable). Generated locally as `drizzle/0123_pending_calls_sx.sql` + `meta/0123_snapshot.json` + the journal entry — for the orchestrator's
combined `0123_pending_calls`. Applied to `$U/SX/lane.db`, `build.db`, `run/{base,empty,noleads}.db`. No repair, no baseline change.
