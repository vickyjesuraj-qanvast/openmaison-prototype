# RS3 — the restore (2026-10-31): Projects, the client portal, Issues, Messages (R-102…R-163)

Worktree `/Users/vicky/Documents/GitHub/op-restore-RS3` (branch `restore-2026-10-31/RS3`, from `219a3bd2`), uncommitted. Built by the lane (R-102…R-125)
and two forks of it working on disjoint files: **S** (R-126…R-150, its record `part-S.md`) and **M** (R-151…R-163, `part-M.md`). Looked at on one
`next dev` :3531 (a copy of lane.db), then one production build (`build.db`) for the probes. Shots `shots/main-*.png` (the lane), `S-*` and `M-*`
(the forks): 1440 · 390 touch · 768 touch where a tablet matters (the schedule legend, the portal's row), the loaders with scripts off.
**Also applied RS5b's request** `RS5b/requests/rs3-project-insights.patch` (Reports › Projects, R-298 · R-299 · R-310 · R-311 — RS5b's rows; `git apply --3way`, clean).

`npx tsc --noEmit -p .` clean · `npx eslint` on every folder of mine clean · `npm run design:lint` "nothing new breaks a house rule".

## 1 · Rows — 62: **59 back · 2 back in part · 1 not done (request pending)**

| Row | State | What, where (stand-ins removed in **bold**) |
|---|---|---|
| R-102 | back | Projects header: the outlined reports button after New project at every width (a square on a phone), `bar_chart_4_bars`, `open-insights` back on it, the reports' gate as before — in today's word **"Reports"** (the calm build's vocabulary: "the reports button reads Reports"). **The ⋮'s "Reports" row goes** (the same control and word in the same header). Ghost: New project · Reports · ⋮ again. |
| R-103 | back | The five tiles on every view and scope — Workload, Contractors, Completed too (`TILES_IN` gone); on a phone its line of doors on those views too. Ghost: tiles on Workload; the phone line drawn **under** the toolbar where the page draws it (the calm build's ghost had it above). |
| R-104 | back | Phone card: every attention reason in red (`r.attention.join(' · ')`, as at 83d7c1f8). **"+n more" (`card-attention-more`) goes.** |
| R-105 | back | Scope menu: each To do row's second line says every reason it counts (the old help, "payment" for "stage" — today's word). **The short line and the row's tooltip go** (`SCOPES.full`). |
| R-106 | back | New project › Payment split: "From Company › Templates › Payment schedules — each payment bills its share of the value". |
| R-107 | back | A project's header: number · project type · property type chips beside the title on every tab (the property type still left out when the name says it — fix-A A-34); `MetaChip kind="fact"` (sentence case, T-06 — ▲ 4). ≤1024 the house L2 header keeps chips off, as at the reference (REG-383). Ghost: the chip slots (`typeChip`). |
| R-108 | back | Stage ▾: the green "Active" and orange "Inactive" heads (`DropdownLabel tone dot`) over their rows. The calm build's "Done 21 Aug ’26" / "since …" words stay. |
| R-109 | back | Overview › Needs your attention: six rows at a desk, four on a phone before "Show n more" (`NEEDS_SHOWN` 6 / `NEEDS_SHOWN_PHONE` 4); the card's ghost four rows (as at the reference). The Payments tab's own 3 / 2 never changed. |
| R-110 | back | A Needs row's second step is a text button beside its verb again: an approval's Send back / Decline (`need-send-back`), the hold's Change (`need-secondary`). **The row ⋮ (`need-more` on the project rows) goes.** |
| R-111 | back | Remind on WhatsApp / Call {client} beside Record a payment — on the Overview's row (`need-secondary`) and the Payments row (`invoice-remind` · `invoice-call`). |
| R-112 | back | "See the bank's confirmation" (Overview, Payments) · "Not received" (Payments) beside Confirm (`payment-proof-link` · `payment-not-received`). |
| R-113 | back | Payments › Needs your attention: every other second step as a text button, before the verb (the banner's order): Open, Record a payment, Change the amount, Record the refund (`money-credit-refund`), Message {vendor} (`po-late-message`), Send back. **Each row's ⋮ (`<band>-more`) goes.** |
| R-114 | back | A late milestone's Mark done and a late start's Start are rows of their own again. **`oneRowAMilestone` and `NeedRow.also` (`need-also`) go.** Ryan's count is 12 again. |
| R-115 | back | The VO-days row's caption "{VO title} · approved by {client}". |
| R-116 | back | The brief's first button is the top Needs row's step at every width (`pair(f.top, …)` in every brief, as at 83d7c1f8). **`topHere` / `briefPair` go.** The phone's header still draws no filled button on the Overview (3-09, not on the list). |
| R-117 | back in part | The brief's tag is "This week" again. **Its yellow look is the house AiBrief's** (`components/leads/detail/ai-brief.tsx`, RS2's): today it draws any tag as grey caption words (T-06) — Request below. |
| R-118 | back | On hold, the hold's day and reason in the brief ("On hold since … — “reason”. Resumes …"), Progress's row "On hold since …" and its note ("Resumes …. “reason” — {client} reads this on their schedule."), and the Needs row — as before. |
| R-119 | back | A completed project's brief tag "Completed · took n days" (Won to handover). **"Completed · n days on site" goes** (the same spot). |
| R-120 | back | Payments › New ▾: every way at the first level again — Variation order · Variation order from a contractor's quote · One-off invoice · Record an invoice made elsewhere · Purchase order · Order from the quote · Record a PO made elsewhere · Supplier bill · Expense, each with its own rule. **The kinds-then-ways level (`money-new-level`, the way back row, `.menuBack`) goes.** |
| R-121 | back | …each with its helper line (the menu at `MENU_WIDTH.detail`, as before). |
| R-122 | back | Client payments: "From OM-10004's payment schedule — each payment bills its share of the contract value (a fixed fee first), GST included." under the title; the ghost's line too. **The "How client payments work" tooltip (`money-billing-how`) goes** (the same words). |
| R-123 | back | Variation orders: "{client} approves each on its link; once approved, the contract moves and the unsent invoices follow." under the title — the old line less its "Variation orders —" lead-in (the title above now says those two words). **The "How variation orders work" tooltip (`money-variations-how`) goes.** |
| R-124 | not done — request pending | The project's Costs list lives in `components/finance/project-costs.tsx` (RS5b's) — Request below. |
| R-125 | back | Confirm counts a client's payment in one press, with its Undo, everywhere (`usePayments().confirm` as at 83d7c1f8). **The ask "Confirm {client}'s payment?" goes** — ▲ 1. |
| R-126 | back | Schedule: the ask band above the list again (`schedule-asks`, "Michelle asks for more time on Carpentry fabrication." / "{name} marked {milestone} done — it waits for your approval.", "+ n more asks wait too.", **Open it** = `asks-open`), Owners / Admins only, at every width (the phone's too). The row's own line still says its ask; the row ⋮'s "Open the ask" stays as a second door (no handle now). |
| R-127 | back | The legend paragraph under the chart on a desk and wherever the chart shows (a 1024 touch tablet too), and under the full-screen chart; the "?" IconButton on the chart head is gone. The paragraph carries `schedule-legend` (new on it — the "?" had it). Ghost: the "?" slot dropped, a legend line under the frame. |
| R-128 | back | Phone rows: Mark done on every milestone not done (was running / blocked only). Word stays "Mark done" (W-253). A Done waiting still reads "Done asked". |
| R-129 | back | Milestone panel: Bar colour chips open in the panel (`panel-color`); the "More options" link (`panel-more-options`) is gone. |
| R-130 | back | Start / Rebuild (`SourcePicker`, every non-compact use): A quote · Drafted by Maison AI · A schedule template show again as disabled cards with their why ("No quote on this project yet — make one, or upload a contractor’s quote below." …); the grey line (`source-not-yet`) is gone. |
| R-131 | back | The longer helpers on the cards ("…in the order it runs on site — or its sections, when no line names a trade.", the AI card's permits sentence, the upload card's "A contractor’s quote or your own from before…"), the template select's ready-made helper (`presetByKey` fallback) and `preselectWords`' "Picked for a {type} — the ready-made {name} schedule. Pick another if the job differs." In today's words: "Build the schedule from", "Company › Templates › Project schedules". |
| R-132 | back | Tasks › Compliance: the phase chips ("Execution · 12 to do", `compliance-phases`, house `ChipRail` + `Chips`); the Phase pill + its menu rows (`compliance-phase-<key>`) are gone. Ghost: the chip row again. |
| R-133 | back | The progress line says the phase's help and "· the phase this project is in" again, inside today's words ("5 of 18 items done · 12 required left · 1 not needed · While the works run on site · the phase this project is in · the HDB flat checklist"). |
| R-134 | back in part | The project's card table with its "Item" head (`ItemHead`, `compliance-head`, `data-card-table`) is back, ghost too. **The Navigator's "Rule" head is RS6's file** (`components/compliance/navigator.tsx`) — Request below. |
| R-135 | back | Design › Choices: By room · By milestone chips (`choices-group`); the "Group: … ▾" pill and its menu are gone. Ghost: the chip row. |
| R-136 | back | "Choose with {client}" in the card's band again (`choice-choose`): beside Share again on a shared choice, after Invite {client} on the not-reaching one. The card ⋮ keeps its own row, as before the calm build ("Choose with {client}" / "Change the pick"). |
| R-137 | back | The card says its room and its milestone under its own group too (words line `choice-meta`, as the calm build styled it). |
| R-138 | back | Floor plan: all 13 tools on the chip row (studio; the portal's client toolbar gets its whole row back the same way — one component); "More tools ▾" (`plan-more-tools`) is gone. Ghost: 13 pills. |
| R-139 | back | The marks rail: Whose marks chips (`plan-who`), the Show fixed marks switch (word stays "fixed", W-372), the trade layer chips with counts (`plan-layers`); the "Show: … ▾" pill (`plan-show`, `plan-resolved`) is gone. Ghost: the chips. |
| R-140 | back | "Main plan" tag beside the actions. **One layout fix with it** (▲ 1): `data-main` on the bar lets a phone wrap the tools to a second line only when views + tools don't fit. Ghost: the tag slot + `data-main`. |
| R-141 | back | Complete handover: every fix and the tab's door beside each other on the row (in the old order, fixes then the door); the row ⋮ (`check-<key>-more`) is gone. The "Leave for after handover" tick (W-168) stays. |
| R-142 | back | The margin strip whenever the finance rule raises it — above the plan as well as below ("Margin 79% — the quote planned 24%"). The Margin row's red tone stays below-plan only (3-16, not on the list). |
| R-143 | back | Workload caption: "Counting 4 running projects the list shows · 1 completed one left out · a person can run 4 unless set otherwise"; the short line and its tooltip are gone (`data-counted` / `data-completed` kept). |
| R-144 | back | "· studio default" after "1 of 4" on a person with no number of their own (`data-default` kept). |
| R-145 | back | Contractors: "Assign to a project" (W-594's words) on every free row again; the row ⋮ (`contractor-menu` — the verb and "Open in Finance › Vendors", which the name already opens) is gone. |
| R-146 | back | A contractor's code after its trades ("Carpentry · WC"). |
| R-147 | back | Caption "7 contractors · every running site counts". |
| R-148 | back | Deleted projects: "Delete forever" red link on each row (`deleted-project-forever`, sentence case); the row ⋮ (`deleted-project-more`) is gone. |
| R-149 | back | The Client column (and `data-lead` on the table); the " · {client}" on the number's line is gone. |
| R-150 | back | The dismissible retention banner (`deleted-projects-banner`, "Deleted projects stay here until they are deleted forever.") and the foot note ("Note: Deleted projects are hidden from the list and reports…"); the calm build's subtitle is gone. The banner's rules now live in `deleted-projects-sheet.module.css` (▲ 2). |
| R-151 | back | /chat: every row wears its kind again — Direct · Group · Studio on members' conversations, Team on a project's / lead's team, a lead's blue **Client** (`KindChip` in `components/projects/messages/chat-inbox.tsx`, as at 83d7c1f8). The open conversation's head wears the same tag (Direct · Group · Studio before "Just the two of you" / "You, …" / "Everyone at the studio · n people"; Team; a lead's Client). Stand-in removed: the one "Team" tag on every internal row (`isInternal`). |
| R-152 | back | /chat: a client's row is titled by its project's name again ("HDB 5-Room — Benjamin Han"; a lead's by the client). Stand-in removed: the "{Client} · client" title (`rowTitle`). |
| R-153 | back | /chat: the conversation head's readers line — "Benjamin Han and Mei Ling Han read this on their page" (a client's), "The team on {project} — {client} never sees it" (a team's), "The team on {name}'s lead — they never see it" (a lead's team) — and under the composer as before. `readersLine` (conversation.tsx) is the reference sentence again (full names, "read this on their page") — the head and the composer say one sentence, as at the reference (▲ 1). |
| R-154 | back | /chat: the empty pane's help "Its messages open here. A client reads theirs on their page; Team, Direct, Group and Studio ones stay in the studio." (`PICK_HELP`, page + its ghost `chat-ghost.tsx`). |
| R-155 | back | A project › Client › Messages: each client line says "· Client" again (the `clientChip={false}` and the `Conversation` prop the build added for it are gone; the line's look stays today's secondary words, not a caps tag — that restyle was not on the list). |
| R-156 | back | Issues: the status chip on every card, "Open" on the Open list too (`saysStatus` and the card's `scope` prop gone; both callers updated). The demo has no `open` issue (all three are Being fixed), so it shows on the first new or reopened one. |
| R-157 | back | Issues (/tickets): the project's number before its name on the card's line ("P-2026-002 · HDB 5-Room — Benjamin Han · …"). The issue's number stays at the line's end (the build's move, not a removal) and no longer breaks at a hyphen when the line wraps on a phone (`.subNumber`, nowrap). |
| R-158 | back | Issues: who reported it, with "(studio)" for a member — the card's line is `raisedLine` again: "Damage or breakage · Reported 22 Oct by Mei Ling Han" (today's day format `ticketDay`). Dane's merged changes (Assigned to / Unassigned, the avatar tooltip, the drawer, the chips' order) are untouched. |
| R-159 | back | Client portal (desk): Choices · Designs · Floor plan · Messages · Issues · About · Files are links in the top bar again beside Home · Schedule · Updates · Payments (`tabs.map` in `portal-frame.tsx`, the ghost's bar `portal-ghosts.tsx` too). Stand-in removed: the desk "More ▾" button and its menu (`portal-nav-more`, `-menu`, `-row`, `.navMore`, `.menuRow`; none in guard-before) — ▲ 2. The phone's dock + More sheet are unchanged. |
| R-160 | back | Portal › Schedule: the invoices sent sit among the milestones under All again (and under Payments) — the reference filter in `portal-schedule.tsx`. |
| R-161 | back | Portal › Choices: each choice's state tag (Waiting for you · With your designer · Chosen) under its title on the client's page again (`choice-board.tsx`, every mode). |
| R-162 | back | Portal › Schedule: while two milestones run, "You are here" is on the first running one (`portalStages`, `lib/portal/schedule-model.ts`). The build's other half — never on a paused one while another runs — stays (not on the list). |
| R-163 | back | Client portal panel: "Not invited yet" in the person's line beside the "Not invited" chip — the client's row (`client-access-panel.tsx`) and each household row (`household-rows.tsx`). |

## 2 · Ledger (what · was · now)

**The lane (R-102…R-125)**
- Reports (Company › Reports › Projects) · the header ⋮'s first row "Reports" (`open-insights` on it) · the header's outlined "Reports" button / phone square (`open-insights`); **⋮ row removed**.
- The five tiles on Workload · Contractors · Completed · not drawn · drawn (desk tiles, phone line).
- A phone card's reasons · top one + "+n more" (`card-attention-more`) · all, in red; **"+n more" removed**.
- Scope rows' help · a short line + the full list in a tooltip · the full list on the row; **short line and tooltip removed**.
- New project's split helper · nowhere · under the field.
- Number · project type · property type · the Overview's info column only · also chips beside the title (desk, every tab).
- Stage ▾'s Active / Inactive · a divider · the heads (the divider stays between them).
- Needs card · 3 rows at every width · 6 desk / 4 phone.
- A Needs row's second step (Send back / Decline, Change, Remind, Call, See the bank's confirmation) · the row ⋮ (`need-more`, each testid on its menu row) · a text button beside the verb (the same testids); **the row ⋮ removed**.
- Payments' Needs rows' second steps · each row's ⋮ (`<band>-more`) · text buttons before the verb (the testids as before); **the row ⋮s removed**.
- A late milestone's Mark done · its ask's row ⋮ (`need-also`) · its own row; a late start's Start · the contractor-gap row's ⋮ · its own row.
- The VO-days row's caption · nowhere · "{VO title} · approved by {client}".
- The brief's first button (the header's step) · a phone only · every width.
- The brief's "This week" tag · '' · "This week" (grey words today — the yellow look is RS2's AiBrief).
- The hold's day and reason · its Needs row only (Progress "On hold · n days" + who reads why) · the brief, Progress's row + note, and the Needs row.
- A completed brief's tag · "Completed · n days on site" · "Completed · took n days".
- New ▾ · five kinds, ways one level in, no helpers · every way at the first level with its helper.
- Client payments' / Variation orders' explanations · "How … works" tooltips · lines under the titles; **tooltips removed**.
- Confirm a client's payment · press, then "Confirm payment" · one press (+ Undo); **the ask removed**.
- The listing ghost's phone line · above the toolbar · under it (the page's place).
- Kept, now unused: `RowMore` in `components/projects/overview/row.tsx` (and its `.rowMore` / `.menuRow` rules) — no caller is left in Projects; the Dashboard has its own. Drop it if wanted.

**Fork S (R-126…R-150)**
- Schedule's asks · the asking row's line (`schedule-asks`) + row ⋮ "Open the ask" (`asks-open`) · the band above the list with Open it (both handles back on it); the ⋮ row stays, no handle.
- The legend · a "?" tooltip on the chart head (`schedule-legend`) · a paragraph under the chart (the handle on the paragraph); **"?" removed**.
- Phone Mark done · running / blocked rows · every row not done.
- Bar colour · behind "More options" (`panel-more-options`) · open; **More options removed**.
- Start / Rebuild's ways · usable ones only + a grey line (`source-not-yet`) · every way, a disabled card says why; **grey line removed**.
- Compliance phase · Phase pill + menu (`compliance-phase-<key>`) · chips (`compliance-phases`); **pill removed**. The "Item" head · none (a plain list `.list`) · the card table's head; **`.list` / `.phaseLine` / `.menuRow` CSS removed**.
- Choices grouping · "Group: … ▾" pill · chips; **pill removed**. Choose with {client} · card ⋮ only (with the handle) · the band's button (handle) + the ⋮ row as before.
- Floor plan tools · four + "More tools ▾" · thirteen chips; **More tools removed**. Marks rail filters · "Show: … ▾" pill (`plan-show`) · chips + switch + layer chips; **pill removed**. Main plan tag · none · beside the actions.
- Handover row verbs · first verb + row ⋮ (`check-<key>-more`) · all on the row; **row ⋮ removed**. Margin strip · below plan only · whenever raised.
- Workload caption · "Each person runs up to n projects" + tooltip · the counting sentence; **tooltip and short line removed**. "· studio default" · `data-default` only · on the row.
- Contractor verb · on rows where work waits, else the row ⋮ (`contractor-menu`) · every free row; **row ⋮ removed**. Code · vendor record only · on the row. Caption · "n contractors" · "+ · every running site counts".
- Deleted projects · subtitle line (`deleted-projects-banner`) · banner (handle) + foot note; **subtitle removed**. Client · on the number's line · its column. Delete forever · row ⋮ (`deleted-project-more`) · red link; **row ⋮ removed**.

**Fork M (R-151…R-163)**
- /chat row kind tags · one "Team" tag on internal rows (calm) · Direct / Group / Studio / Team / a lead's Client (reference). Stand-in removed.
- /chat client row title · "{Client} · client" · the project's name. Stand-in removed.
- /chat head · the tag (Team only) or nothing on a client's; readers said under the composer only · the kind's tag + who reads it, in the head and under the composer.
- Readers sentence · "Benjamin and Mei Ling see this" (composer) · "Benjamin Han and Mei Ling Han read this on their page" (head and composer).
- /chat empty pane · "Pick a conversation" alone · + its help line (page and ghost).
- A project's client thread · no "Client" on lines · "· Client" on each client line.
- Issue card · no status on the Open list; "{project name} · {category} · {day} · {number}" · status chip on every card; "{P-number} · {project name} · {category} · Reported {day} by {name}[ (studio)] · {number}".
- Portal desk bar · Home · Schedule · Updates · Payments · More ▾ (menu with per-section counts) · every section as a link. The More ▾ and its menu are removed.
- Portal Schedule › All · milestones and Project started only · + the invoices sent.
- Portal choice card (client's page) · no state tag · its state tag.
- Portal "You are here" with two running · on no row · on the first running one.
- Client portal panel person line · "9100 8254" · "9100 8254 · Not invited yet" (client and household).

## 3 · The touch fix — RS1's.

## 4 · The guard

```
✓ pages: none gone
✓ server actions a screen calls: none gone
✗ control handles (data-testid · data-kb): 1 gone
    testid:library-meta  (the close-out round's own, REG-3438 — the allowed exception)
✓ keyboard shortcuts: none gone
  new handles: 138
```

## 5 · Probes

Two batches on build 1 (`run/summary-1.txt`, logs `run/lanes/<id>/probe.log`); a third batch (re-runs + the rest) was started on build 2 at hand-back — its results land in `run/summary.txt` (lanes C on :3532, D on :3531; `logs/lane-c.log` · `lane-d.log`). Unregistered probes ran through a scratch wrapper (`scratchpad/run-extra.cjs`: the repo root patched for lane copies; RS5b's pj-gap-i hunks applied to the lane copy only).

| Probe | Result (build 1) | Restated / added (each marked `(the restore 2026-10-31, a deliberate change)`) |
|---|---|---|
| pj-r1 | 107/108 → fixed | R-102 button (the one fail: the icon's ligature word precedes "Reports" in innerText — check fixed, re-run in batch 3); added R-103 · R-104 · R-105 · R-107 · R-108 · R-116 · R-117 · R-119 checks |
| pj-r5 | 92/92 ✓ | New ▾ first level + helpers (R-120 · R-121) |
| pj-r6 | 83/83 ✓ | Remind / bank's confirmation / Not received as row buttons; Confirm one press (R-111 · R-112 · R-125) |
| pj-gap-b | 72/72 ✓ | New ▾'s ways at the first level (R-120) |
| pj-gap-c | 107/107 ✓ | Decline beside Approve (R-110); fork S's band / panel / Start lines |
| pj-gap-f2 | 84/84 ✓ | — |
| pm-a | 46/46 ✓ | Remind / Call as row buttons; One-off invoice at the first level |
| pm-e | 59/59 ✓ | added the VO-days caption (R-115); fork S's margin strip |
| pm-f · pm-g | 61/61 ✓ · 61/61 ✓ | fork M's |
| pj-r2 · pj-gap-d | 87/87 ✓ · 66/66 ✓ | fork S's / M's |
| pm2-s45b · pm2-s46b | 75/75 ✓ · 89/89 ✓ | fork S's / M's |
| rwd-w3 | 57/57 ✓ | fork M's |
| rwd-c2 | 128/129 → restated | the 375 floor-plan row: views whole, tools on a second line when both don't fit (R-140, fork S ▲ 1); re-run in batch 3 |
| pj-r4a · pj-r7 · pj-r9 · pj-fix-B · pj-fix-C | 74 · 68 · 66 · 53 · 49 ✓ | forks' |
| sp-r3 | 13/13 ✓ | Record a payment beside Remind (R-113) |
| pj-r3 | stopped (harness: lane copy can't reach `public/`) | Send back as a row button (R-110); re-run in batch 3 |
| pj-gap-a | 55/57 → restated | added the brief's hold words (R-118); two calm-build word lines restated ("On hold · 1", the "Members" field) — never run since the calm build; re-run in batch 3 |
| pj-gap-g | stopped (harness path) | fork S's; re-run in batch 3 |
| pj-gap-i | stopped at Reports' range | RS5b's restatement lives in RS5b's tree (patch applied here); re-run in batch 3 with RS5b's hunks on the lane copy |
| pm-b | 26/29 | "never red" read from the row's own mark (restated); Message {vendor} as a row button; the other two fails are Settings › Finance's PO paper (RS5's area) |
| pj-r8 | 68/69 | the fail ("Sage Whisper adds S$240") is the calm build's 3-21 GST-inclusive option price — not my rows, the probe isn't in the regression list |
| pj-fix-E | 8/9 | stops at Deleted Leads' "Empty Trash" (RS2's sheet, renamed by the calm build) |
| pj-gap-h | 46/48 | Company › Profile's About card moved to a tab (RS5a's area) |
| pm2-s07 | 87/89 | one-press confirm and Record the refund restated (pass); the 2 fails are the 3D planner's top bar (RS6's) |
| pm2-s42c | 76/80 | fork M's empty-pane line passes; fails: Met logs and the meetings ghost (RS2's), the lead's "Client messages" door (RS2's) |
| batch 3 | pending at hand-back | pj-r1 · rwd-c2 · pm2-s26 · pm-h · rwd-c1 · dane-int · pm2-s42b · pm2-s41b1 · dash-d2 · pj-r3 · pj-gap-a · pj-gap-g · pj-gap-i · pm-b · pm2-s06 · pm2-s12 · pj-gap-f1 |

Also restated (node --check ✓, not yet run): pm2-s06 · pm2-s12 · pm2-s41b1 · pj-gap-f1 (Purchase order at the first level), pm2-s42b (VO from a contractor's quote at the first level). No functional check weakened or deleted. Clock-dependent: none seen.

## 6 · Requests

1. **RS5b — `components/finance/project-costs.tsx` (R-124):** the Costs list's `help` back to the reference sentence, both halves visible:
   ``help={`What the project costs the studio — purchase orders, bills and the team’s expenses.${data.viewer.seesFigures ? '' : ' The totals are for Owners and Admins.'}${data.rules.poApproval ? ` Over ${money2(data.rules.poLimitMinor)}, or with an advance, a PO waits for an Owner or an Admin.` : ''}`}``
   (as at 83d7c1f8). The "How this works" tooltip (`costs-how`) adds "— its row says so while it waits": keep it as the second, fuller door, or drop it if RS5b reads it as a repeat. The Payments ghost (`money-ghost.tsx`, mine) already draws "What the project costs the studio — …".
2. **RS2 — `components/leads/detail/ai-brief.tsx` (R-117's yellow):** draw a brief's tag as the house yellow filled Tag again — `<Tag appearance="filled" color="yellow" className={styles.tag}>{brief.tag}</Tag>` in place of `<span className={styles.tagText}>` (as at 83d7c1f8), at least on a record's stack (`single={false}`, the project's), and the ghost's `Slot kind="chip" w={156}`. If RS2's R-51 brings the lead's tag back the same way, one change covers both. A project's tags today: "This week" · "On hold" · "Setting up" · "Completed · took n days".
3. **RS6 (R-134's Navigator half):** `components/compliance/navigator.tsx` (R-134's Navigator half): `import { ItemHead, ItemRow } from '@/components/projects/compliance/item-row'` and, as the first child of `<div className={compliance.table} role="table" … data-card-table="">` in RulesByHome, `<ItemHead label="Rule" actions={false} />` (as at 83d7c1f8:navigator.tsx:192-193); its ghost `components/compliance/navigator-ghost.tsx` the head row `<div className={compliance.head}><Words>Rule</Words></div>` inside each `compliance.table`.

## 7 · ▲ For Vicky

1. **R-125 reverses a confirm you approved (REG-3161).** Confirm counts a client's payment in one press again — on the invoice panel, Needs your attention and the Payments view's row alike (one function, as before), with the same sentence and Undo. The calm build's "Confirm {client}'s payment?" ask is gone. It's one line to put back if you want the ask kept somewhere.
2. **R-102 in today's word.** The button reads "Reports", not "Insights" — the calm build's vocabulary names the reports button "Reports". The ⋮'s "Reports" row that stood in for it is gone. The Leads listing (RS2's R-row on the same door) should match.
3. **R-114 makes the Needs list longer again** (Ryan 10 → 12), and the Dashboard's Needs your attention reads the same project rows (`needsOf`), so it lists them too.
4. **R-107's chips read in sentence case** ("Whole-home renovation"), not the old capitals — T-06 (a type is a fact, not a status) is the calm build's rule, kept.
5. **R-109 · R-110 · R-111 · R-113 bring back the long, wide rows** the build had fixed: six Needs rows at a desk, and two or three text buttons on a row. At 1440 a "{client} says they paid …" row's title wraps to three lines beside its three buttons — exactly as the reference shot (`B3/shots/before-3-07.jpg`). The Payments rows put the verb after the second steps (the old banner's order), the Overview's lead with it (its old order).
6. **R-123** drops only the "Variation orders —" lead-in from the restored line: the title above now reads "Variation orders" (the calm build's rename), so the line would have said it twice.
7. Fork S's ▲ (`part-S.md` §5): the floor plan's phone wrap when the Main plan tag is back (a layout fix with R-140); the Deleted projects banner's rules now in its own stylesheet.
8. Fork M's ▲ (`part-M.md` §5): one readers sentence for the head and the composer (the reference's longer words); the portal's desk More ▾ took its per-section counts with it; the issue card's line is long again on a phone (its number no longer breaks at a hyphen).
