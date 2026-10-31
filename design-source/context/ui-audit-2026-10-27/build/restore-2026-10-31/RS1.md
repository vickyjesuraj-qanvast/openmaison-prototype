# RS1 — shell, house pieces, Dashboard, profile, sign-in, ⌘K + the touch tooltip fix · outcome

The restore (2026-10-31), package RS1. Worktree `/Users/vicky/Documents/GitHub/op-restore-RS1` (branch `restore-2026-10-31/RS1`, from main
`219a3bd2`), uncommitted. Every restored place carries a `(the restore 2026-10-31 — R-nn)` comment.

**The Dashboard's reference.** The brief says the Dashboard's pre-calm-pass state was never committed — it was: commit **`17135077`** ("WIP base:
main's uncommitted state on 27 Oct (the Dashboard's calm pass …) — the lane's starting point") is exactly the tree lane B1 started from. R-01…R-08
were restored against it (`git show 17135077:<path>`), checked against the B1 before shots. R-09…R-27 against `83d7c1f8`.

## 1 · Rows — 27 back · 0 in part · 0 not done

| # | | what came back, where · the stand-in |
|---|---|---|
| R-01 | **back** | A desk's card head: the ✦ Ask (`<card>-ask`, the Maison AI mark, "Ask Maison AI about {card}" its tooltip) on hover / focus, before the ⋮; the ⋮ only on a card that may hide (Hide this card). **Stand-in removed:** the desk ⋮'s "Ask Maison AI about this" row (it sat beside the ✦), and the ⋮ on Needs your attention at a desk. The ⋮'s "More" tooltip (the build's) kept. `components/dashboard/cards/card-frame.tsx` |
| R-02 | **back** | A phone's card ⋮ — "Ask Maison AI about this" (today's words for the touch row) · Hide this card, `menu-<card>` / `ask-<card>` / `hide-<card>`, as on a touch tablet. The page ⋮ › Cards on your page stays (it was there before too). Ghost: the phone's ⋮ bone back (`cards.module.css` rule removed, `deskOnly` off). |
| R-03 | **back** | Whole studio · Just me (`scope-switch`) on a phone, its own row under the greeting with the page ⋮ at its end (`.hello` wraps again). **Stand-in removed:** the page ⋮'s "Show" group (`page-scope-studio` · `page-scope-mine`) and its "Your page" label — the ⋮ is "Cards on your page" again. Ghost: the track's bone at every width. |
| R-04 | **back** | Needs your attention's tabs with their counts whenever they narrow the list (`INBOX_TABS_FROM` removed from `lib/dashboard/inbox.ts`). |
| R-05 | **back** | A project's standing to-dos (set-up steps, Start, a schedule to share, an update to write, a contractor to book, compliance) are rows of their own with their verbs. The fold is kept written behind `FOLD_STANDING = false` (`lib/dashboard/inbox-queries.ts`) — no row folds; `foldStanding` and the row's `data-folded` attrs stay unused. On the base: 49 rows (was 41). "See all n" + its drawer (not on the list) kept. |
| R-06 | **back** | The greeting's line says the count in ink — "Saturday 31 October · 49 need your attention · …" (`greeting-needs`, `helloNeeds`), in the build's words (`needWords`); `greetingLine` (the plain form) says it too. Ghost: the count's words back on the line; the close-out round's phone-wrap memory (dash-d1) now remembers **which** piece started a line — the count or the news — as `om.count.dashboard.hello.breaks.phone` (was the line count), so the ghost wraps where the page did. |
| R-07 | **back** | Since names a new Market Insights article (`SINCE_ARTICLES = true`, `lib/dashboard/since-queries.ts`). |
| R-08 | **back** | Team workload's head key "projects / capacity" in sight (`team-legend`, `headFact`), its ghost too. **Stand-in removed:** the visually-hidden sentence on `team-legend`. |
| R-09 | **back** | The bell's Due group, under its head, leading while any of it is late (`groups.reverse()`). **Stand-in removed:** the fold "Due · n · k late · Show" (`notifications-due-fold`) and its CSS. |
| R-10 | **back** | "· also by email and WhatsApp" / "· in your daily summary" on each row's meta line. **Stand-in removed:** the time's tooltip and the visually-hidden copy (the same words twice). Time words stay the build's (`relativeTime`). |
| R-11 | **back** | The group heads with counts while both groups have rows: "Notifications 12" (the build's word for the notices, 1-41) · "Due 13". |
| R-12 | **back** | Open to new leads in the studio block's menu and the phone's You sheet — the switch row, "Suggested for new leads" / "Not suggested for leads", `you-accepting` (moved back), the same `setMyAccepting`, refusal, snackbar and Undo; Space / ↵ press it. Your profile › New leads (the build's) **kept as a second door**; its switch row is now `profile-accepting`. |
| R-13 | **back** | View as · Studio plan · Studios right after you, under "View as · Demo only" (desk menu and phone sheet), as at the reference. **Stand-in removed:** the Demo fold (`demo-fold`, `om.viewas.demo`, `.demo`). |
| R-14 | **back** | The Maison AI sheet lists "Keyboard shortcuts for this page" where there is a keyboard (`(hover: none)` leaves it out, as before). ⌘K's and the bell's doors stay. |
| R-15 | **back** | The Ask box's helper "Answers from your records". |
| R-16 | **back** | At a desk the button rests in sight: `useStepAside` never sets `data-aside` while `(hover: hover) and (min-width: 1025px)`. A finger's `pass` (a filled button or an open conversation's composer under it, 6-28) stays — it is not on the list. |
| R-17 | **back** | A project's page on a phone: no `quietTop` — the button rests at the first screen. |
| R-18 | **back** | ⌘K's Go to lists Keyboard shortcuts on a touch screen with no keyboard (the `data-hw-keyboard` watch and `noKeys` filter removed; the list's key foot keeps its own rule). |
| R-19 | **back** | The phone's field placeholder "Search leads, projects, quotes, contracts, tasks, files…" (Accounting's / Marketing's own as before). |
| R-20 | **back** | Column settings' help paragraph over the list. **Stand-in removed:** the ⓘ (`howTo`) on the title — same words in the same drawer. "Pinned · up to 3" (rename) kept. |
| R-21 | **back** | Every row's pin at rest (the hover-only rule removed). |
| R-22 | **back** | Your details' help under the title (`detailsHelp`, per role). **Stand-in removed:** the ⓘ InfoTip `profile-details-help`. |
| R-23 | **back** | The role sentence under the fields (`profile-role`, moved back). **Stand-in removed:** the role chip beside the title and its tooltip (the sentence says the role; two in one card). |
| R-24 | **back** | Signature: "It prints on the quotes and contracts you prepare, once you allow it. Draw it, type your name in the signature face, or upload a picture of it." (`SIGNATURE_HELP`, page and ghost). |
| R-25 | **back** | PayNow: "Where the studio pays you — a claim paid back, your commission. Finance shows it, with a copy button, when it pays you." The PayNow dialog keeps its own words. |
| R-26 | **back** | Your public profile's second line: "What clients read about you — your card and your work — on their portal and your studio's Hangout pages." |
| R-27 | **back** | Sign-in's two demo lines (`sign-in-demo` · `sign-in-hint`), the hint the whole sentence again (`demoHint`, `BASE_HINT`), page and ghost. **Stand-in removed:** the grey box, `.demoBox`, `SIGN_IN.demoBox`. The field's label "Mobile number or work email" (rename) kept. |

Looked at: 1440, 390 touch and 768 touch (Dashboard, ⌘K, tap tooltips); shots in `shots/` (dashboard-{desk,phone,tab}*, bell-*, studio-block-phone, maison-sheet-*, search-*, columns-desk, profile-*, sign-in-*, tap-*).

## 2 · Ledger — what moved (what · was · now)

| what | was (today's main) | now |
|---|---|---|
| Ask Maison AI about a card (desk) | the card's ⋮ › "Ask Maison AI about this" | the ✦ in the head (`<card>-ask`); the desk ⋮ holds Hide this card only, and Needs your attention has no desk ⋮ |
| A phone card's Ask / Hide | Hide: the page ⋮ › Cards on your page; Ask: the dock only | the card's ⋮ (Ask Maison AI about this · Hide this card); the page ⋮ › Cards on your page also hides |
| Whole studio · Just me (phone) | the page ⋮ › Show (`page-scope-*`) | the switch on its own row (`scope-switch`) |
| The needs count | the card head + a screen reader's line | the card head + the greeting's line in ink |
| The tabs (All · Approvals · Clients waiting · Overdue) | from 8 rows | whenever they narrow the list |
| A project's standing to-dos | one "n things to do" row, each to-do in its ⋮ | a row each, its own verb |
| A new Market Insights article | not news | a Since chip |
| Team workload key | screen reader only | in the head |
| The bell's Due rows | a fold at the end | a headed group, first while late |
| A row's channels / summary | the time's tooltip | the row's meta line |
| Open to new leads (your own) | Your profile › New leads only | the studio block's menu and the You sheet (`you-accepting`) **and** Your profile (`profile-accepting`) |
| View as · plan · studios | the menu's Demo fold | under "View as · Demo only" after you |
| Keyboard shortcuts door | ?, ⌘K, the bell's note | + the Maison AI sheet (a keyboard's) |
| Maison AI button, desk | faded while content sat under it | always in sight |
| Maison AI button, a project's phone page | tucked at the top | at rest |
| ⌘K Keyboard shortcuts, touch | after a real key press | always |
| Column settings help | the title's ⓘ | a paragraph |
| Column pins | hover / focus | at rest |
| Your details help | an ⓘ (snackbar on press) | the card's line |
| Your role | a chip + tooltip by the title | the sentence under the fields |
| Sign-in's demo words | one grey box | two lines |

## 3 · The touch fix — where a tooltip now opens on a tap

**The rule** (`components/om/tooltip.tsx`): on a touch pointer, a tap opens the bubble at once when the tap's target is not inside a control
(`button, a[href], input, select, textarea, label, summary, contenteditable, role=button/link/tab/menuitem*/option/checkbox/radio/switch/slider/combobox`)
and isn't on something the page made pressable (its pointer is the hand). Two exceptions open too: **a plain button whose only job is the tooltip**
(`type="button"`, no `aria-haspopup / -expanded / -controls / -pressed`, and no click / pointer / press handler on it or on any box between it and
the tooltip — read from React's own props on the element), and any trigger whose `Tooltip` says `tap`. A refused control (a disabled /
`aria-disabled` one inside) stays the snackbar's (`REFUSED_KEY`). The bubble wraps inside the screen (`width: max-content`, ≤ min(320, 100vw − 16)),
a left / right one opens below, it turns over once if its lines would leave the screen, and it closes on the next tap anywhere — a second tap on
the trigger closes it — and on a scroll (TooltipLayer). The desk is unchanged (hover / focus; mouse clicks open nothing). Checked at 390 and 768
touch: the Demo chip (opens · second tap closes · third opens · a tap elsewhere closes · a scroll closes), Finance › Client payments' "How this
works" (`money-in-how`, both lists — RS5b's ask), a control (Column settings, the phone bar's Search) silent. Shots `tap-demo-phone.png`,
`tap-howto-phone.png`.

**Every place it now opens on a tap** (a static read of all 725 `<Tooltip>`s — 601 wrap or sit inside a control and stay silent):

- *House:* `DemoNote` (every Demo chip — Company › Integrations, Qanvast listing card, Qanvast Ops account cards); `EmptyState`'s refused-action
  line; an `Avatar`'s name wherever an avatar is not inside a control (the Members / assignee stacks).
- *"How this works" and help glyphs (tip-only buttons):* Finance › Client payments (`money-in-how`), Finance › Costs (`costs-how`),
  Finance › Commission (`commission-how`); Hangouts' help (`hangouts-sample`, `hangout-sample`); the meeting room's "About listening on this
  prototype"; Qanvast Ops › Reviews' "How these are counted" (`ranking-how`).
- *Reports and figures:* Reports' captions and tile figures (`report-pill.tsx` · `reports-view.tsx` tile `how` · `meetings-report.tsx` values ·
  `insights-view.tsx` averages · `project-insights-view.tsx` average · `project-profit.tsx` both figures); the project Payments tab's captions
  (`project-money.tsx` collect / pay, `payments-section.tsx` how / sub, `billing-section.tsx` ×5); Workload's counting line; Market Insights'
  chart points ×4.
- *Settings doors and rules:* `module-head.tsx` "Kept in Company" door words without a link; Settings › Notifications' "Offers stay in the app" ·
  "Goes out with the in-app notification"; Settings › Quotes trade notes; Members' refused-block line; the Deleted sheets' "Deletes … for good"
  rules (templates, contracts, quotes, X-Ray readings); Qanvast Ops' return rules.
- *Dashboard and lists:* On site's caption; the Contracts / Projects / Updates / Notes rows' full date-times and hold summary
  (`contracts-table`, `project-columns` ×6, `update-card`, `attachments-column`); a meeting's place; a task's outside person; a file's "Shown to
  client"; the schedule timeline's status, ends-on and payment-due marks; a choice's option name; a brand's name.
- *Editors:* the quote Items row's marks (own GST rate · no number · priced after · one line · behalf · client choice · margin · change · from a
  section · printed word), "Prints for the client"; the paste preview's state; the variation bar's contract line; the template inspector's
  hints; the brand font names; the Visualizer's version marks and "← → step through"; the Visualizer / trial / planner titles; a quote's private
  lock and its passed Valid until (desk-only marks, a touch tablet).
- *Decided at run time* (the trigger is passed in): Settings doors without a link, the lead's stage-card locked rows, the brand kit's stamp, the
  rail credits figure, a project schedule's VO days, the Visualizer's version mark.

**Two need `tap`** (a design-system `Button` always carries its own press handlers) — see *Requests*.

## 4 · The guard

```
snapshot: 173 pages · 1068 server actions called · 3911 control handles · 120 keys
✓ pages: none gone
✓ server actions a screen calls: none gone
✗ control handles (data-testid · data-kb): 1 gone
    testid:library-meta  (the close-out round's REG-3438 — the allowed exception)
✓ keyboard shortcuts: none gone
  new handles: 149
```
Every handle this package removed was the calm build's own stand-in and is not in `guard-before.json` (`demo-fold`, `notifications-due-fold`,
`page-scope-*`, `profile-details-help`); `profile-accepting` is new.

`npx tsc --noEmit` clean · `npx eslint` on my folders clean (the old `side-scrollbar.tsx` a11y warning only) · `npm run design:lint`: nothing new.

## 5 · Probes

Run with `run.cjs` on this worktree's build (`build.db`), two lanes (3512 · 3513) through the limiter, each probe on a fresh copy of `run/base.db`,
`CRON_SECRET=probe-cron CRON=probe-cron WHATSAPP_WEBHOOK_SECRET=probe-wa`. pm2-s16 and pm2-s42a are not in `probes.cjs`: run directly the same way
(`extra.sh`). Logs: `run/lanes/<id>/probe.log`, `run/summary.txt`. Every restated line is marked `(the restore 2026-10-31, a deliberate change — R-nn)`;
new checks say so. No functional check was weakened or deleted; `node --check` on every edited probe.

| id | result | restated / added |
|---|---|---|
| dash-d1 | **173 ✓ · 1 ✗** (run 1: the one ✗ was the greeting's word budget, restated → ✓ in run 2) · run 2 at 22:00+: 1 ✗ **clock**: "390t: every region stands where the page's does — day +0/−24" | the count in ink (R-06); a new Market Insights article is news again and opens with ?from (R-07); at a desk every card but Needs has ⋮, the ✦ Ask before it (R-01); **new**: 390t / 320t Whole studio · Just me on its own row (R-03); the greeting's words ≤ 24 (the calm pass's 20 + the build's two-word switch + a one-piece Since link). **The ✗ is not mine:** Your day's rows lose a line late in the evening as the day's meetings pass (their Directions / ⋮ go), so the ghost's Your day runs a line short of what the page drew; run 1 (earlier in the evening) passed it, nothing of Your day is touched here, and B1 recorded the same ✗ on the WIP base. |
| dash-d2 | 151 ✓ · 0 ✗ | R-05: each project's rows = its Overview's count, row for row; **new**: no row is folded, no "n things to do" row |
| dash-d3 | 128 ✓ · 0 ✗ (179 incl. sub-checks) | R-01 · R-02: a desk's ✦ Ask in each head (`-ask` ≥ 4), the pointer shows ✦ and ⋮, the keyboard focuses the ✦, a desk's ⋮ holds Hide only, ✦ puts the card in the dock; under a finger (390 and a 1024 touch tablet) one ⋮ per head holding Ask + Hide; **new**: "projects / capacity" in the Team head (R-08) |
| dash-d4 | 111 ✓ · 0 ✗ | **new**: at a desk the floating button rests in sight, never faded (R-16). (Its late-evening branch is clock-dependent; it passed.) |
| dash-d5 | 53 ✓ · 0 ✗ | the bell's rows read with no fold to open (R-09) |
| pm2-s22 | 110 ✓ · 0 ✗ | the greeting says the count in ink (R-06) |
| overlays | 72 ✓ · 0 ✗ | **new**: Column settings — its head; the help paragraph; every pin at rest (R-20 · R-21) |
| kb-r1 | 36 ✓ · 0 ✗ | — |
| kb-r2 | 31 ✓ · 0 ✗ | Maison AI offers "Keyboard shortcuts for this page" and it opens the panel (R-14); ⌘K's door kept as a check |
| search | 27 ✓ · 0 ✗ | — |
| pm2-s10 | 107 ✓ · 0 ✗ | the sheet's Ask box says "Answers from your records" (R-15) |
| pm2-s01 | 84 ✓ · 0 ✗ | the menu shows View as itself, no Demo fold (R-13); the role line `profile-role` (R-23); **new**: each card's whole help in sight, the ⓘ gone (R-22 · R-24 · R-25 · R-26) |
| pm2-s30 | 109 ✓ · 0 ✗ | the You group is Your profile · Open to new leads · Sign out (R-12); the sign-in's two demo lines (R-27) |
| pm2-s46a | 118 ✓ · 0 ✗ | — |
| pm2-s18 | 64 ✓ · 0 ✗ | openBell with no fold (R-09); the heads Notifications · Due, no fold (R-11); **new**: "· in your daily summary" / "· also by email" on the row's meta line, in sight (R-10) |
| pm2-s43e | 48 ✓ · 0 ✗ | Your details' help per role, page and ghost (R-22) |
| pm2-s43a | 43 ✓ · 0 ✗ | the code step's demo line (R-27) |
| rwd-w1 | 62 ✓ · 0 ✗ | a 768 touch screen lists Keyboard shortcuts with no keyboard (R-18); **new**: 390's search field names what it searches and lists Keyboard shortcuts (R-18 · R-19) |
| rwd-w6 | 69 ✓ · 0 ✗ | — |
| view-as | 24 ✓ · 0 ✗ | View as is in the menu itself (R-13) |
| panel-order | 0 ✓ · 0 ✗ (as on the base — a control run) | — |
| ghosts-same | 76 ✓ · 0 ✗ | — (Dashboard, Your profile, sign-in ghosts match their reveals) |
| ghosts-same-390 | 76 ✓ · 0 ✗ | — |
| ghosts-strips | exit 0 | — |
| ghosts-measure | exit 0 (Δ 0) | — |
| ux-p7 | 89 ✓ · 0 ✗ | the two headed groups, Due first while late (R-09 · R-11) |
| dane-p5b | 56 ✓ · 0 ✗ | g-bell: Due first while late, desk and phone; no fold (R-09) |
| sw-r4 | 35 ✓ · 0 ✗ | the due rows read with no fold (R-09) |
| pm-h | 51 ✓ · 0 ✗ | a project's phone page: the button rests in sight (R-17) |
| pm2-s16 | 57 ✓ · 0 ✗ (run 1: 56 · 1 — Members' row words, restated) | §5–9 are S16's own again (the switch in the studio block's menu and the You sheet: order, words, record, Undo, Space / ↵, Members, roles, 1024 / 768 / 390 / 320) (R-12); **new**: Your profile's `profile-accepting` reads the same record; Members' row read in either of its words (RS5a's area) |
| pm2-s42a | 93 ✓ · 0 ✗ (run 1: 92 · 1 — the code step's demo line, restated) | Your details' help on the page for Accounting (R-22); the code step's demo line (R-27) |


**Probe files edited (22):** `consistency/verify-overlays.cjs` · `dashboard-2026-10-26/verify-dash-d1.cjs` · `dashboard-2026-10-26/verify-dash-d2.cjs` · `dashboard-2026-10-26/verify-dash-d3.cjs` · `dashboard-2026-10-26/verify-dash-d4.cjs` · `dashboard-2026-10-26/verify-dash-d5.cjs` · `keyboard/verify-kb-r2.cjs` · `parity-map-build/verify-pm-h.cjs` · `pending-modules/verify-pm2-s01.cjs` · `pending-modules/verify-pm2-s10.cjs` · `pending-modules/verify-pm2-s16.cjs` · `pending-modules/verify-pm2-s18.cjs` · `pending-modules/verify-pm2-s22.cjs` · `pending-modules/verify-pm2-s30.cjs` · `pending-modules/verify-pm2-s42a.cjs` · `pending-modules/verify-pm2-s43a.cjs` · `pending-modules/verify-pm2-s43e.cjs` · `responsive-all/verify-rwd-w1.cjs` · `uat-dane-2026-10-01/P5b/verify-p5b.cjs` · `ui-sweep/verify-sw-r4.cjs` · `ux-build-2026-09-30/P7/verify-p7.cjs` · `view-as/verify-view-as.cjs`.

## 6 · Requests

1. **RS4b — two "How signing works" buttons answer a tap** (a DS `Button` always has its own press handlers, so the house can't tell its press
   is the tooltip): add `tap` to the `Tooltip` at
   - `components/contracts/editor/dialogs.tsx:110` — `<Tooltip label={fullSubtitle}>` → `<Tooltip label={fullSubtitle} tap>`
   - `components/contracts/send-bundle-dialog.tsx:91` — `<Tooltip label={signCodeLine(codeDemo)}>` → `<Tooltip label={signCodeLine(codeDemo)} tap>`
2. **RS5b — nothing to do for `money-in-how` / `costs-how` / `commission-how`**: plain buttons with no press of their own open on a tap by the house
   rule (checked on the build at 390 and 768).
3. **For the orchestrator — probes of other packages with dead (tolerant) lines.** They keep passing — each opener does nothing when the fold
   is gone — but their comments now describe the build: the `openDemo` helpers (cr-r1, cr-r5, kb-r2, pm2-s19, s21, s30, s31, s36, s41b2, s41b3,
   s41b4, s42a, s42d, s43a, s46d, pm-i, dane-p6, ux-p6) and the Due-fold openers (pj-gap-b, pj-gap-c, pj-r2, pj-r6). pm2-s16 and pm2-s42a are
   not in `probes.cjs`; I ran them directly (below).

## 7 · ▲ For Vicky

1. **R-16 · R-17 bring back what 5-50 · 3-09 fixed.** At a desk the Maison AI button again sits over the bottom-right corner of dense pages
   (Members' "7 leads", a row's Open, the Leads listing's last row); on a phone a project's first screen again has it over its corner. The
   finger's step-aside from a filled button (6-28) is kept.
2. **R-05 brings back the long inbox** (49 rows on the base, was 41 folded) — 1-01's "51-row inbox". The card still shows five rows and "See
   all n" (its drawer — not on the list) holds the rest.
3. **R-12: one switch, two names.** The menu row reads "Open to new leads" (as it was); Your profile's card, which stays as a second door, reads
   the build's "Take new leads". Rule 2 swaps only §2's words, and neither is one. Pick one and both rows follow.
4. **R-08's key repeats the rows.** "projects / capacity" sits over rows the build reworded to "2 of 3 projects" / "Full (2 of 2)" (a rename,
   kept). Restored as asked; with the words in the rows it says the same thing twice.
5. **Stand-ins I removed as the same thing twice in the same spot:** the desk ⋮'s Ask row (R-01), the page ⋮'s Show group (R-03), the Due fold
   (R-09), the time's tooltip (R-10), the Demo fold (R-13), the Column settings ⓘ (R-20), the Your details ⓘ and the role chip (R-22 · R-23), the
   sign-in box (R-27). Your profile's New leads card stays (a second door).
6. **The touch fix reads one React internal.** A plain button counts as "tooltip-only" when React's own props on it (`__reactProps$…`) show no
   press handler. If a future React renames that key, those buttons fall back to silent (nothing breaks); a DS `Button` says it with `tap`.
7. **The bell's heads are in sentence case** ("Due", not "DUE"): they compose the house menu label, whose capitals the build took off (B2's
   request in `components/leads/menus.module.css`, RS2's file). If RS2 brings the capitals back, the heads follow.
8. **R-19's long placeholder is cut at 390** ("…contracts, ta"), as it was before the build.
9. **dash-d1's ghost memory key changed** (`…hello.lines.phone` → `…hello.breaks.phone`): the close-out round's mechanism kept, taught the count.
10. **Clock-dependent checks** (not mine): dash-d4's late-evening branches (a meeting "later today", the 9:30 PM check) and dash-d3's Your day after
    23:00 depend on the hour the run starts.
