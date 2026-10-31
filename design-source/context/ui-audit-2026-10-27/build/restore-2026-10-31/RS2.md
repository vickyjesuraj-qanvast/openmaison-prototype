# RS2 · the restore (2026-10-31) — Leads, Meetings, Qanvast Ops, Hangouts, Return, Tasks (R-28…R-101) · outcome

Worktree `/Users/vicky/Documents/GitHub/op-restore-RS2` (branch `restore-2026-10-31/RS2`, from `219a3bd2`), **nothing committed**. Three hands on
disjoint files: Leads (R-28…R-66, this lane), Meetings · Qanvast Ops · Hangouts · Return (R-67…R-88, `parts/meet.md`), Tasks (R-89…R-101,
`parts/tasks.md`). Reference `83d7c1f8`; today's words kept (Reports, New lead, Members, Client, Meeting Copilot, "Not opened", With client …,
sentence case). Also **applied RS3's request** (the `AiBrief` tag, R-117 — the yellow filled Tag for the lead and the project) **applied RS4a's request** (`QuotesTabGhost` draws Tools › Quotes' restored "All quotes" title, R-199) and **applied RS5b's request** (`requests/rs2-meetings-report-model.patch`, `lib/meetings/report-model.ts`, R-307's "best" share).

Checks: `npx tsc --noEmit -p .` clean · `npx eslint` on every RS2 folder clean · `npm run design:lint` nothing new (the restored Notes composer
ghost's inline styles went into `lead-notes.module.css` to keep the ratchet) · one production build (`build-1.log`, exit 0) · the guard (§4).
Shots `shots/` — `leads-*` · `lead-*` · `project-*` (this lane), `meet-*`, `tasks-*` — at 1440, 390 touch and 768 touch where the row is a tablet's.

## 1 · Rows — 74 back · 0 back in part · 0 not done

| Row | State | What · where · stand-in |
|---|---|---|
| R-28 | **back** | Leads listing header: **Reports** (§2's word for Insights) again — outlined with its chart glyph at a desk, a square on a phone, after New lead ▾, Owners · Admins · Marketing as before (`readsReports`). `data-testid="leads-reports"` moved onto it. **Stand-in out:** the header ⋮'s first row "Reports" (the same press a button away, same spot). The listing ghost already drew the bone. |
| R-29 | **back** | New lead ▾: Link to Email · Link to Zapier · Connect to Ads again, each landing on its card (`#email` · `#webhooks` · `#meta`) — now with `?from=` so Back returns (the calm build's addition, kept). **Stand-in out:** "Get leads automatically…" (the same menu, the same page). |
| R-30 | **back** | Listing table: the hover Edit (DS primary outlined) beside the ⋮ again, frozen at rest on a touch tablet; the band 40 → 116 (mouse) / 68 → 134 (touch tablet), as at the reference (the ghost already drew 134). `data-testid="lead-row-edit"` moved onto the button. **Stand-in out:** the ⋮'s Edit row. The ⋮ keeps the calm build's grey (▲). |
| R-31 | **back** | "+ Add task" (purple link) at rest on a task-less lead, table and kanban; "No task" and the hover swap went. |
| R-32 | **back** | The person-plus beside a lead's faces at rest, table and kanban (the hover-only wrapper went). In today's grey (▲). |
| R-33 | **back** | Phone card: the tag beside the name for a lead nobody opened, in today's word **"Not opened"** (§2: "Not opened" instead of "new"). It is longer than the mock's "New", so when name and tag don't fit the tag steps under the name (`.nameRow` wraps) — "Rahul M…" otherwise (▲). |
| R-34 | **back** | Review imported leads: each clean (and each non-mergeable duplicate) card's own red **Reject** · green **Approve** links at its foot, as at the reference; the detail pane's foot keeps them too (another place). |
| R-35 | **back** | The **Pending** tag (DS outlined, default tone) on every clean card; Duplicate stays yellow. A mergeable duplicate keeps the calm build's "Compare to merge" (View & Merge's place — not on the list). |
| R-36 | **back** | Deleted leads: the foot note "Note: Deleted leads are hidden from the board and reports. Use the Restore button to restore a lead to its original status." under the list, at every width. The quiet 30-day line at the top stays (it is the band's, and the band's ✕ stays off — his 29 Oct pick). |
| R-37 | **back** | Import: "Tips on importing" with "Easily import your leads into OpenMaison using this template" (inline link) above the reminders ("Before you import", the calm build's title kept) and the "Download the template" link. The second Import history link stays off (his pick). |
| R-38 | **back** | Lead form: "Client project address." under Property address. |
| R-39 | **back** | Duplicate dialog title names the match again: "A lead with this email / phone already exists". **Stand-in out:** "Already in your leads". |
| R-40 | **back** | Assign members' suggestion: "Prefers HDB 4-Room (must match), Contemporary style (preferred) leads." (`lib/leads/suggest.ts`). **Stand-in out:** "Takes … leads." (the same sentence). The other suggestion sentences keep the calm build's words (renames). |
| R-41 | **back** | A lead's header: the locked, outlined **Convert to Project** between Stage ▾ and the primary at ≥1025 (hidden ≤1024, as before), its press the whole path with the way on; `data-testid="convert-locked"` moved back onto it; the page tells the ghost again (`locked` in the remembered shape). Stage ▾'s Won row keeps its refusal on a press (`onLocked`, a second door, in the menu) without the handle. |
| R-42 | **back** | The header's chips phone · budget · type · source (green Qanvast mark) on **every** tab again, the Overview's too, ≥1025 as before. Facts in sentence case (`MetaChip kind="fact"`, the house's today), the budget as `moneyCard`, an unknown one the house blank "—". **Stand-in out:** the other tabs' grey facts line (`lead-head-facts`) — the chips say it. Ghost: RS1 request. |
| R-43 | **back** | The return-state chips beside the title on the Overview too (Arjun: RETURN REJECTED); the LEAD RETURNED card stays (its body, another place). |
| R-44 | **back** | Info column (lead and project): the **Owner** row (the first assigned member, "You" when it is you, "—" when nobody) above the Members list (`data-testid="info-owner"`, new). **Stand-in out:** the list's "· in charge". "(you)" on the signed-in member stays. |
| R-45 | **back** | Lead info's **Stage** row, first. |
| R-46 | **back** | Every row at rest in every section (lead, project, property, other, custom fields, a project's document rows), an empty one reading the house blank "—"; the second client still shows only when the lead holds one (as before). **Stand-in out:** each section's "Add district, area size…" link (`info-add-*`) — it named the empty rows a second time; the pencil's Edit details fills them, as before. `onEditField` stays accepted, unused. |
| R-47 | **back** | Team chat: "Only the team reads it · Open". |
| R-48 | **back** | A phone's identity block shows the name again (the calm CSS that hid it went). |
| R-49 | **back** | Maison AI card: both outlined actions. |
| R-50 | **back** | The other briefs behind **Show more**, stacked (REG-237). `AiBriefGhost` defaults back to the stack + Show more (the lead Overview's ghost; a project's passes its own). The sheet still lists every brief action (the calm build's, kept — another place). |
| R-51 | **back** | The brief's tag in the card head ("FRESH LEAD · RESPOND FAST", …) as the DS Tag filled yellow, as at the reference — **applied RS3's request** (R-117: the same `AiBrief` draws a project's "This week" tag, both back to the yellow filled Tag); its ghost bone the chip slot again. |
| R-52 | **back** | The "n× more often" figures (the briefs' third sentences) as they were (`lib/leads/briefs.ts`). |
| R-53 | **back** | The New brief's facts ("New inquiry from Instagram — HDB 4-Room, S$70.5K budget, keys collected.") and the met-already brief's. The briefs are the reference copy; kept from the calm build: its action names ("Book the first meeting", "Remind me in 6 months") and its Lost brief when a reason is on record (it no longer asks for it again) — ▲. |
| R-54 | **back** | Quotes card (lead and project): the step names under the track in today's words (Draft · Waiting for approval · Approved · With client · Confirmed · Signed), measured marks and fill, the current one in primary, ≤1024 the current name alone (B-06) — `data-testid="quote-card-steps"` (new). The calm build's state sentence stays above (who / since — another fact). Found on the way: the visibility words ran 15px past a 768 card — they wrap inside themselves now (a bug fix, ▲). |
| R-55 | **back** | Empty Quotes card: **From scratch** (a blank quote at once, double-press guarded, a refusal said) · **From template** (filled, the Create Quote window). **Stand-in out:** "Create a quote" (From template's press). Title / body keep the calm build's words. |
| R-56 | **back** | Lead stages head: "n days in pipeline"; the current row "current · n days" again (the head's days had replaced it). **Stand-ins out:** "In {stage} for n days" / "Took n days to win" and the Won row's date (same spots). |
| R-57 | **back** | "—" (the house blank, was "--") on future and undated stages. |
| R-58 | **back** | Each locked row's own reason under it on a touch screen, LEAD STAGES and the Stage ▾ sheet. **Stand-ins out:** the shared line (`stages-shared-why`, `stage-shared-why`). |
| R-59 | **back** | Response time's running Won leg from the first reply on, whatever the stage ("… · not won yet, 53 days after the first reply"), in the calm build's words. |
| R-60 | **back** | Questionnaire (Overview card and the tab's Summary): "Total questions answered  n / N", the track, "Client answered: n" · "Studio answered: n" (and "Required still open: n" in that legend, as before). **Stand-in out:** the one line "7 of 11 answered · none by Olivia yet" (`questionnaire-line`). |
| R-61 | **back** | Questionnaire tab: "Ask {client}" in the toolbar while there are no questions, disabled, with "No questions yet" on its tooltip. |
| R-62 | **back** | "Q: " before every question, "A: " before every answer (14/Medium, 16 on a finger). |
| R-63 | **back** | Notes & logs on a phone / upright tablet: the note composer docked at the tab's foot on every visit (`composerOpen` gate went); the calm triage's two bug fixes around it kept (New › Note doesn't open the pane over it; the composer's draft never autosaves mid-sentence). Ghost: the composer bone again (`data-composer`, styles in `lead-notes.module.css` — the lint's inline-style ratchet). |
| R-64 | **back** | File info: "Owner —" at rest when the file has none. |
| R-65 | **back** | Move stage window (desk and on the move): "Log 1" on a step's only log. |
| R-66 | **back** | Put on hold / Mark as lost (desk dialogs): "Moving to On Hold" / "Moving to Lost" under the title again; titles and buttons keep the calm build's verbs. |
| R-67 | **back** | /meetings header: outlined **Reports** after New meeting ▾ (`bar_chart_4_bars`, a square on a phone, Owners/Admins from the first meeting), `data-testid="open-insights"` moved back onto it. The toolbar ⋮'s Reports row **kept** (a second door, another place) under a new handle `meetings-reports`. Ghost: `MeetingsListGhost` draws the second header bone again (109, the button's width). |
| R-68 | **back** | `MEETING_COLUMN_DEFS` score: `hidden: true` dropped — Deal score on at a desk and on the phone card (touch tablets keep `tabletHidden`, as at the reference). Lead tab, project Client › Meetings, /meetings. Ghost: the score column (128) is back in `MeetingsTabGhost` (desk). |
| R-69 | **back** | Open (Rejoin while live) beside the ⋮ on a row's hover; the band is `ACTIONS_TRAIL.pair` at a desk again (kebab on a touch tablet, as before). The ⋮'s first row "Open" stays. Ghost trail → `pair`. |
| R-70 | **back** | `waitsLine`: "Its planned time has passed" under Needs notes. |
| R-71 | **back** | Meetings empty: help "Plan the meeting, and in it Meeting Copilot keeps the checklist, the tips and the rough estimate — then makes the summary: what they want, the next steps and the message to send." (title "No meetings yet" kept — a rewording, not a removal). Ghost words in step. |
| R-72 | **back** | Get ready: "Tell {first} before you start" + the script always open above the tick; the "What to tell {first}" fold (`room-disclosure-toggle`) removed — the stand-in. Ghost in step. |
| R-73 | **back** | `LISTENING_STAND_IN` = "Listening isn’t connected in this prototype — type what’s said, or paste a transcript. Meeting Copilot reads it as you go." in place (both cards), `room-stand-in` kept on the line; the "?" tooltip and `LISTENING_PROTOTYPE_NOTE` removed; `.standIn`'s calm overrides / `.standInText` removed. Ghost in step. |
| R-74 | **back** | Held page: What we heard's tags in the open (`HeardRows` without `foldTags`; `heard-tags-toggle` gone). Ghost draws the tags again. |
| R-75 | **back** | Held page: the Concerns row back in What we heard (`noConcerns` gone); the Concerns they raised card stays. Ghost's `heardOf` has the row again. |
| R-76 | **back** | ON THE LEAD: "Not saved to the lead yet" · "Save it — the details heard and a follow-up task" with its **Save** (opens the same dialog). The header's Save to the lead stays (another place). |
| R-77 | **back** | Hangouts: "Sample" as each sample card's meta; the line "Sample Hangouts written for the demo — Qanvast’s own events come through its feed." under the list (`hangouts-sample` moved back onto it); a Hangout page's **Sample** MetaChip beside its status. Both "?" tooltips removed. Ghosts: the toolbar's "?" bone gone; the page head's chip bones `[52, 64]`. |
| R-78 | **back** | Chat card head "Booked on your page" / "Booked at the table"; the shift back in the facts ("With Germaine · Morning, 11:00 AM – 3:00 PM · Table 7"). Ghost: facts two lines on a phone again. |
| R-79 | **back** | The status MetaChip on every chat card whatever the scope chip (`scope` prop gone from ChatCard). |
| R-80 | **back** | "Fits you 72%" in the told line; `matchWords` (Good / Fair / Weak match) removed — the same spot. |
| R-81 | **back** | Qanvast Ops header: filled **New lead** (`add`, `data-kb="create"`, `data-testid="qanvast-new-lead"`), a filled square on a phone. The ⋮'s "New Qanvast lead" row and the `useShortcut('create')` stand-in removed (same spot; C presses the marked button as at the reference). |
| R-82 | **back** | Header: outlined **Reports** (Owners and Admins; `qanvast-reports`), a square on a phone. The ⋮'s Reports row removed (same spot). |
| R-83 | **back** | Toolbar: outlined **Request leads** before the search (`qanvast-request-leads-bar`; a full-width row on a phone, the reference's CSS). The header ⋮'s Request leads row (`qanvast-request-leads`) **kept** — a second door, another place. |
| R-84 | **back** | Inert sort arrows (`unfold_more`, Coming soon) on Name · Credits · Budget · Created (`SORTABLE` back). |
| R-85 | **back** | Return window: "Expired (30 days)" with the rules tooltip on every row; `.muted` + the "—" branch removed. |
| R-86 | **back** | Ranking: "* SuperTrust {yr+1} will be based on these numbers. Find out more" and "^ This year’s reviews are counted by when the project was finished in {yr}, not when the review was written." under the tiles; the tiles' marks (`*^`, `*`) back. The "?" by the title removed (`ranking-how` now on the first footnote); the tips' "About SuperTrust" link removed — the same link in the same section. Ghost in step. |
| R-87 | **back** | Lead credits · Reviews: the stand-in sentence under the view (`<p class=source data-testid="qanvast-account-sample">`); the bar's DemoNote removed; the bar drawn only when the view has tools (Transactions' Month). Ghosts: Demo chip bones gone, the bar only on Transactions. |
| R-88 | **back** | Return wizard: the (i) "Qanvast’s return policy" on every step's head again (late and reason steps too). |
| R-89 | **back** | /tasks: the All · Leads · Projects segment (`data-testid="task-source"`, its radios) beside the scope pill again at a desk and a tablet (`!sheet`, as at 83d7c1f8); on a phone it rides in the pill's sheet, as it did. Dane's change 1 (8 after the pill, `.source` / `.sourceGhost`) and change 11 (the 1×24 rule between View all and the switch, `.viewAllRule`, folds with View all) are back with it (C-134 says they only went because the switch moved); the touch tablet's "8 apart" rule covers View all · rule · switch again. **Stand-ins taken out (duplicates beside the segment):** the pill menu's "Whose tasks" group at desk / tablet, the pill's "in leads / in projects" words and its applied dot for the source at desk / tablet. **Kept:** on a phone the pill still names the source and dots for it (it is not beside a segment there); C-135's View all stands while scope OR source is narrowed and resets both. The phone's sheet group no longer carries `task-source` (it had none at the reference; the testid is back on the segment). |
| R-90 | **back** | Status on by default again (`TASK_COLUMN_DEFS` no `hidden`): the lead's tab, a project's tab, /tasks at a desk; a touch tablet: the lead's / project's table shows it (L4's C-07 set), /tasks keeps it `tabletHidden` — both as at the reference. Column settings still hides it. |
| R-91 | **back** | /tasks Creator on at a desk (`tabletHidden` only, as at the reference). |
| R-92 | **back** | /tasks Tags on at a desk (`tabletHidden` only). The tags still read as plain words "Generic, Focus +2" — the calm build's T-06 restyle is not on the list (▲). |
| R-93 | **back** | "+ Add tags" (`AddTagsLink`, the primary link with its + glyph, sentence case) on every untagged row at rest, every width the table shows. **Stand-in taken out:** the hover-only grey hint (`AddTagsHint`, `.hint`). **Kept:** the row ⋮'s Add tags / Edit tags (`task-row-tags`) — a second door, and the only one while Tags rests in Column settings. |
| R-94 | **back** | The person-plus beside an assigned row's faces at rest at every width (the `.onHover` wrapper and its CSS went). In today's grey (▲). |
| R-95 | **back** | An undated task's "Set due date" calendar at rest at every width (`.onHover` gone). In today's grey (▲). |
| R-96 | **back** | The floating "Edit" pill on row hover at a desk (primary outlined, beside the ⋮), the actions band 48 → 128 again; a touch screen's row hides it as before (`.actionsInner > .float:first-child`). `data-kb-open` (Enter on a row) moved back from the title button to the Edit pill. **Kept:** the ⋮'s Edit row (`task-row-edit`) — a second door. |
| R-97 | **back** | /tasks page ⋮: Save as a template · Templates · Export all… · **Delete all** (lead-tasks no longer passes `deleteAll={false}`). Select all → the bulk bar's Delete all stays. |
| R-98 | **back** | The add row's inert placeholders: the calendar (inert, the row's grey), "OPEN", "+ Add tags" (inert). |
| R-99 | **back** | The desk task panel's Due date helper "Sat, 12 Sep ’26 · 2:30 PM" under the field again. **Stand-in taken out:** `weekday` on the desk field (the field and the helper would both say the weekday). The touch panel keeps `weekday` (it never had a helper — nothing doubles there). |
| R-100 | **back** | "Stay organised — track, prioritise, and complete everything from one place." under "No tasks yet" on the Tasks tab's empty card and on the Overview's empty Open tasks card (`MyWorkCard` — the lead's and `project-overview.tsx`'s). The ghosts already drew the line (`EmptyCardGhost lines=1`; the Overview ghost's card). |
| R-101 | **back** | Today's date in the Open tasks card head, "· Sat, 31 Oct" (`displayDayMonth`, `.headMeta`, new handle `data-testid="my-work-date"`). The Overview ghost already draws its meta bar (`CardHead meta={78}`). |

## 2 · Ledger (what · was · now)

**Leads (this lane)**
- Reports (listing) · the header ⋮'s first row (`leads-reports`) · the header's outlined button (a square on a phone), `leads-reports` on it; the ⋮ row gone
- Get leads automatically… · one New lead ▾ row → Integrations' top · three rows Link to Email · Link to Zapier · Connect to Ads → their cards (with `?from=`)
- Edit (listing row) · the row ⋮'s first row (`lead-row-edit`) · the hover Edit beside the ⋮ (frozen on a touch tablet), `lead-row-edit` on it; the ⋮ row gone
- Add task on a task-less row · "No task" at rest, Add task on hover (table, kanban) · "+ Add task" at rest
- Person-plus beside faces · on hover (table, kanban) · at rest
- Not opened tag (phone card) · nowhere · beside the name ("Not opened"), under it when the two don't fit
- Approve / Reject (review card) · the detail pane's foot only · each card's foot + the pane's foot
- Pending (review card) · nowhere · every clean card
- Deleted leads' foot note · nowhere · under the list
- Import's "Tips on importing … this template" · nowhere · above the reminders
- "Client project address." · nowhere · under Property address
- The duplicate's match · the body only ("Already in your leads") · the title ("A lead with this phone already exists")
- Must match / preferred · "Takes … leads." · "Prefers … (must match), … (preferred) leads."
- Convert to Project (locked) · Stage ▾'s Won row (`convert-locked`) · the header between Stage ▾ and the primary (`convert-locked`); the Won row keeps its refusal
- Header chips (phone · budget · type · source · return state) · the info column / LEAD RETURNED card (Overview), a grey line (`lead-head-facts`) elsewhere · chips on every tab; the grey line gone
- Owner · "· in charge" on the first member · the Owner row above the list (`info-owner`)
- Stage (Lead info) · Stage ▾ and LEAD STAGES only · Lead info's first row
- Empty info rows · one "Add district, area size…" link per section (`info-add-*`) · every row, "—"; the links gone
- "Only the team reads it" · nowhere · beside Team chat's Open
- The lead's name (phone identity block) · the page bar only · the identity block too
- The brief's second action · the Maison AI sheet · the card + the sheet
- Other briefs · their actions in the sheet · stacked behind Show more + the sheet
- The brief's tag · nowhere on a lead; grey words on a project's · the card head, the yellow filled Tag (lead and project — RS3's request)
- The briefs' figures and facts · gone (rewritten from the record) · back as they were
- Quote step names · nowhere (one sentence above the track) · under the track, the sentence kept above
- From scratch / From template · one "Create a quote" → the window · the two buttons; "Create a quote" gone
- "n days in pipeline" · "In {stage} for n days" / "Took n days to win" · the head again; the current row "current · n days"; the Won row's date gone
- "—" on future stages · nothing · "—"
- Locked reasons (touch) · said once under the stages (`stages-shared-why`, `stage-shared-why`) · under each locked row
- Response time's Won leg · from Quote Sent on · from the first reply on
- Questionnaire counts · one line (`questionnaire-line`) · "Total questions answered n / N" + "Client answered · Studio answered"
- Ask {client} while empty · hidden · disabled, "No questions yet" tooltip
- Q: / A: · nowhere · before each question / answer
- Note composer (phone, upright tablet) · New › Note opens it · docked at rest
- Owner (file info) · left out · "Owner —"
- Log 1 (a step's only log) · blank · "Log 1"
- "Moving to On Hold / Lost" · nowhere · under the dialogs' titles

**Meetings · Qanvast Ops · Hangouts · Return** (`parts/meet.md` §2)
- Meeting Copilot's Reports · toolbar ⋮ row (`open-insights`) · header outlined "Reports" (`open-insights`), its square on a phone; ⋮ row kept as `meetings-reports`
- Deal score · Column settings, off (phone: nowhere) · on by default at a desk and on the phone card
- A meeting row's Open · the ⋮'s first row / the name · Open (Rejoin) beside the ⋮ on hover; the ⋮ row and the name still open it
- "Its planned time has passed" · nowhere · under Needs notes
- Meetings empty explanation · "Plan one and Meeting Copilot keeps the notes." · the full sentence
- Consent script · behind "What to tell {first}" (`room-disclosure-toggle`) · open under "Tell {first} before you start"
- Listening stand-in · a short line + "?" tooltip · the full line in place, no "?"
- Held page's tags · behind "Show details" (`heard-tags-toggle`) · in the open
- Held page's Concerns row · the Concerns card only · What we heard row (the card stays)
- ON THE LEAD's Save · the header's Save to the lead only · the row's Save + the header's
- Hangouts' Sample · "?" beside the search (`hangouts-sample`) · each card's "Sample" + the line under the list (`hangouts-sample`)
- A Hangout's Sample · "?" by the title (`hangout-sample`) · the Sample chip (no handle — none at the reference, no probe read it)
- Chat head · its shift / "Walk-in" · "Booked on your page" / "Booked at the table"; the shift in the facts
- Chat status chip · only under All / Mine · every card
- Chat fit · "Good / Fair / Weak match" · "Fits you n%"
- Qanvast Ops New lead · ⋮ "New Qanvast lead" (`qanvast-new-lead`, C via `useShortcut`) · header filled "New lead" (`qanvast-new-lead`, `data-kb="create"`), filled square on a phone
- Qanvast Ops Reports · ⋮ row (`qanvast-reports`) · header outlined "Reports" (`qanvast-reports`), square on a phone
- Qanvast Ops Request leads · ⋮ row (`qanvast-request-leads`) · toolbar button (`qanvast-request-leads-bar`); ⋮ row kept
- Qanvast Ops heads' sort · plain labels · inert arrows (Coming soon)
- Expired window · "—" · "Expired (30 days)"
- SuperTrust footnotes · "?" by the title (`ranking-how`) + "About SuperTrust" among the tips · two footnotes under the tiles (`ranking-how` on the first) with "Find out more"; tile marks back
- Qanvast account stand-in · Demo chip's tooltip in the bar (`qanvast-account-sample`) · a line under the view (`qanvast-account-sample`)
- Return wizard's policy (i) · only on steps without a policy link · every step

**Tasks** (`parts/tasks.md` §2)
- Whose tasks (All · Leads · Projects) · the /tasks scope pill's menu, second group, every width · the segment beside the pill at desk and tablet (8 after it; a rule after View all when narrowed), the pill's sheet on a phone
- The /tasks pill's words · "All tasks in projects · n" + the dot for the source at every width · "All tasks · n" + the dot for the scope only at desk / tablet; a phone keeps the source words and dot
- Status / Creator / Tags columns · Column settings (Status off everywhere, Creator and Tags off on /tasks) · on by default at a desk (Status on a lead's / project's tablet too)
- "+ Add tags" on an untagged row · a hover hint "Add tags" (mouse only) · the purple link at rest, every width
- The person-plus beside faces · on hover / focus at a desk · at rest
- An undated row's calendar · on hover / focus at a desk · at rest
- Edit · the row ⋮'s first row only · the floating Edit pill on hover (desk) + the ⋮'s row; Enter on a row presses the pill (`data-kb-open`)
- Delete all on /tasks · select all → bulk bar only · the page ⋮ + the bulk bar
- The add row's due / status / tags cells · empty · inert calendar, OPEN, "+ Add tags"
- The task panel's due (desk) · the weekday inside the field · the field + the second format under it
- The empty Tasks card and Open tasks card · "No tasks yet" alone · "No tasks yet" + "Stay organised — …"
- Open tasks' head · title + "n tasks overdue" · title "· Sat, 31 Oct" + "n tasks overdue"

## 3 · The touch fix

RS1's (none here).

## 4 · The guard

`node design-source/verify/ui-audit-build/guard.mjs diff $RL/guard-before.json $RL/restore/RS2/g.json` on the final source:

```
✓ pages: none gone
✓ server actions a screen calls: none gone
✗ control handles (data-testid · data-kb): 1 gone
    testid:library-meta  (was in components/company/templates/editors/payment-template-editor.tsx, components/company/templates/editors/task-template-editor.tsx, components/company/templates/editors/text-template-editor.tsx, components/company/templates/schedules/schedule-template-editor.tsx)
✓ keyboard shortcuts: none gone
  new handles: 150
```

The one handle gone is `testid:library-meta`, which the close-out round removed on purpose (REG-3438) — the brief's exception. None of RS2's.

## 5 · Probes

Run on `next start` of this worktree's production build (`build-1.log`; the last four on `build-2.log`, after RS3's tag and RS4a's ghost), each on
a fresh copy of the lane's base, through `heavy.sh probes`, `CRON_SECRET=probe-cron CRON=probe-cron WHATSAPP_WEBHOOK_SECRET=probe-wa`. Results in
`run/summary.txt`, logs in `run/lanes/<id>/probe.log`.

**36 probes: 35 green, 1 waiting on RS1's request.** The first batches ran across the usage-limit pause (runs of 1–3 hours), and seven probes
timed out on a page load (pm2-s05, pm2-s43b, pm2-s46c, ke, dane-p2a, rwd-w2, dane-p1). All seven pass on a rerun, so none of them is a defect.

| id | Result (ok · fail) | What was restated / added |
|---|---|---|
| ux-p1 | 79 · **2** (build 2) | Restated: the locked Convert is the header's again (`convert-locked`, L6 · L1 · Q1 presses it there), the ghost draws its bone (R-41); "Moving to Lost / On Hold" (R-66); the Owner row reads James / "—" (`info-owner`, R-44); an unknown budget reads "—" (R-46). **The 2 fails are the ghost's locked-Convert bone and "page and ghost agree"**: they wait on RS1's `detail-skeleton.tsx` request (§6). |
| ux-p2 | 73 · 0 | none needed |
| ux-p3 | 95 · 0 | none needed (Tasks hand: checked not stale) |
| rl-fixes | 20 · 0 | none needed |
| rl-l2 | 84 · 0 | none needed |
| rl-l3 | 105 · 0 | Restated: the phone card's "Not opened" tag (R-33); the row's own Edit at 768 / 1024, Edit · ⋮ frozen (R-30); a locked row's own reason in the stage sheet (R-58). Added: a clean review card's Pending + Reject · Approve (R-34 · R-35). |
| rl-l4 | 115 · 0 | Restated: the docked composer at 768 / 390 (R-63); Tasks hand: the tablet / 1440 heads (R-90), 13 new checks for R-89…R-101. |
| pm2-s05 | 114 · 0 (rerun) | Meetings hand: the appeal's policy (i) (R-88). |
| pm2-s23 | 158 · 0 | Meetings hand: deal score, Open on hover, "Its planned time has passed", the empty sentence, consent script, listening line, the held page's rows (R-68…R-76). |
| pm2-s27 | 160 · 0 | Meetings hand: chat facts, "Fits you n%", "Booked on your page", the status chip, Sample (R-77…R-80). |
| pm2-s41b5 | 183 · 0 | Meetings hand: the stand-in line, footnotes and marks, New lead · Reports · Request leads · arrows · "Expired (30 days)" (R-81…R-87). |
| pm2-s42e | 65 · 0 (build 2) | Restated: the brief's tag "Met already · log the meeting" (R-51). |
| pm2-s42g | 40 · 0 (build 2) | Restated: the brief's tag (R-51). |
| pm2-s43b | 70 · 0 (rerun) | none needed ("Log 1’s How" holds: "Log 1" is named again) |
| pm2-s46c | 103 · 0 (rerun) | Tasks hand: the open rail's chips go glyph-and-count again (R-89). |
| rwd-w2 | 83 · 0 (rerun) | none needed (Tasks hand checked it) |
| ke | 31 · 0 (rerun) | none needed |
| dane-p1 | 47 · 0 (rerun) | none needed |
| dane-p2a | 54 · 0 (rerun) | none needed |
| dane-p2b | 56 · 0 | none needed |
| dane-p3 | 70 · 0 | none needed |
| dane-p4 | 43 · 0 | none needed |
| dane-p5a | 59 · 0 | Restated: b-resume presses the header's `convert-locked` on Mei again (R-41); b-doublequote presses the card's "From scratch" (R-55). |
| dane-p5b | 56 · 0 | Tasks hand: the panel's due helper (R-99). |
| dane-p6 | 41 · 0 | Restated: the duplicate's title "A lead with this phone already exists" (R-39); Meetings hand: "Request leads" in the toolbar (R-83). |
| first-run-empty | 89 · 0 | none needed |
| first-run-noleads | 5 · 0 | none needed |
| first-run-full | 6 · 0 | none needed |
| first-run-ghosts | 15 · 0 | none needed |
| rwd-c1 | 150 · 0 | Restated section A to the reference: the Quotes card's step names at 390 / 768 (the current one) and at 1024 / 1440 / 1280 (all six), each on one line under its mark (R-54); the Notes composer at rest (R-63). |
| pm2-s43e | 48 · 0 | Tasks hand: the segment's radio (R-89). |
| pj-gap-c | 106 · 0 | Tasks hand: `pickSource` presses the segment (R-89). |
| pm2-s46b | 90 · 0 (build 2) | Meetings hand: M5, the header's Reports (`open-insights`), ⋮'s `meetings-reports`, the loader's bones (R-67). I loosened its text match back to the reference's substring (`/Reports/`), because the button's text carries its glyph's name. |
| pm2-s10 | 107 · 0 | not restated (its `briefOrSheet` finds each action on the card or in the sheet; it holds either way) |
| ghosts-film | — | a capture tool, not a check (no keys from the registry); its `nav-leads-insights` trip presses the header's `leads-reports` again (R-28) |
| verify-reports (not in the registry) | not run | Restated: the listing's Reports door is the header's `leads-reports` (R-28); `node --check` ok |

Every edited probe passes `node --check`. No functional check was weakened or deleted. The probes the calm build had restated now read back to
the reference and are marked `(the restore 2026-10-31, a deliberate change)`. Clock: nothing failed on the hour or the day (the Hangout and meeting
probes ran green).

## 6 · Requests

**RS1 — `components/shell/detail-skeleton.tsx` (the lead page's ghost; R-41 · R-42 · R-43).** The page draws the header chips on every tab and the
locked Convert again, and `ov.headFacts` no longer exists (`app/leads/[id]/overview.module.css`; `ov.convertLocked` is back):
- `<LeadHeadGhost shape={s} overview={!tab || tab === 'overview'} />` → `<LeadHeadGhost shape={s} />`
- `function LeadHeadGhost({ shape, overview = true }: { shape: LeadGhostShape; /** … */ overview?: boolean })` → `function LeadHeadGhost({ shape }: { shape: LeadGhostShape })`
- `{overview ? null : <span className={hdr.chips}><span className={ov.headFacts}><Line w={240} lh={20} h={12} /></span></span>}` →
  `<span className={hdr.chips}>{[80, 71, 94, 80].map((w, i) => <Slot key={i} kind="chip" w={w} />)}</span>`
- the comment "(the calm UI build 2026-10-27, 2-05) the locked Convert left the header …" →
  `{shape.locked && !shape.onProject ? <span className={`${ov.anchor} ${ov.convertLocked}`}><Slot kind="btn" w={178} /></span> : null}`
  (the page tells the ghost `locked` again through `useRememberLeadShape`, as at the reference).
- Everything else in `OverviewGhost` already draws the restored shape (the brief's stack — `AiBriefGhost`'s defaults are mine and went back to
  `more = true, single = false` —, the Quotes card's step labels, the Questionnaire's row and legend, LEAD STAGES' metas).

**RS1 — `components/shell/skeleton.tsx` `QanvastSkeleton`** (R-81 · R-82 · R-83) — exact code in `parts/meet.md` §4: the header's New lead (119) ·
Reports (109) · ⋮ (squares on a phone) and the toolbar's Request leads bone (128). Until it lands `ghosts-same` on /qanvast-ops may flag the header.

No other requests (the /tasks ghost is `tab-ghosts.tsx`, mine).

## 7 · ▲ For Vicky

**Leads (this lane)**
- **R-33 "Not opened" is longer than the mock's "New".** In today's word the tag no longer fits beside a long name at 390 ("Rahul M…" with the
  calm build's "Added 2 days ago" on the right), so the name row wraps: the tag steps under the name when the two don't fit. One line to say "New"
  again instead, if you prefer the mock's word there.
- **R-30 · R-32 colours stay today's**: the restored Edit is the mock's primary outlined, but the ⋮ beside it and the person-plus keep the calm
  build's grey (the purple → grey change was a restyle, not on the list) — the Tasks hand did the same. An unowned lead's assign stays the grey
  person-plus glyph (the reference's purple "+ Assign" words were a restyle too, not on the list).
- **R-41 · R-55: two filled buttons can stand on an Overview again** — the header's primary and the empty Quotes card's From template (REG-735's
  one filled button in an empty state; the calm build had made record-page empty states outlined, T-03).
- **R-46 takes out the calm build's "Add district, area size…" links** (they named the restored "—" rows a second time); the form no longer opens
  ON the empty field from the column — the pencil opens Edit details as before. Say if you want both.
- **R-49…R-53 bring back the briefs' invented figures** ("leads contacted same-day reach Met 3.1× more often") — the calm build had cut them as
  not the studio's numbers (Principle 11). Kept from the calm build: the action names and the Lost brief that doesn't ask for a reason already on
  record.
- **R-56 takes out "In New for 50 days" / "Took 13 days to win" and a Won row's date** (the same spots as the head's "n days in pipeline" and the
  rows' "current · n days").
- **R-59: on a New or Contacted lead, Response time reads "not won yet, n days after the first reply"** again — the calm build had held the leg
  back until Quote Sent because "won …" on a New lead read as won.
- **R-63 reverses the calm build's 2-46** (and restores REG-381 · 402): the phone's composer takes its quarter of the screen on every visit.
- **Found on the way, fixed (a bug fix):** the Quotes card's visibility words ("Only your studio can see it", the calm build's) ran 15px past a
  768 card — they now wrap inside themselves after the number.
- **R-54's project half:** a project's Overview has no QUOTES card of this component (its documents card is RS3's); nothing to restore here.

**Meetings · Qanvast Ops · Hangouts · Return** (`parts/meet.md` §5)
- Prototype / demo talk is back on studio screens (R-73 · R-77 · R-87).
- Two ⋮ rows stay as second doors beside the restored buttons (Meeting Copilot's toolbar ⋮ › Reports; Qanvast Ops' header ⋮ › Request leads);
  Qanvast's ⋮ › New Qanvast lead / Reports went (the buttons sit right beside them).
- A held meeting has two Saves again (the header's and On the lead's, R-76).
- Qanvast Ops' header button reads "New lead" (§2's word for Add Lead).
- Deal score is back on a project's Client › Meetings too (R-68).

**Tasks** (`parts/tasks.md` §5)
- The person-plus, the undated calendar and the row ⋮ are back at rest in today's grey (R-94 · R-95 · R-96); "+ Add tags" and the Edit pill as
  they were.
- R-92: /tasks' Tags column shows plain words ("Generic, Focus +2"), not chips (T-06, a restyle).
- R-89 on a phone: the pill still names the Leads / Projects choice (no segment beside it there). Dane's changes 1 and 11 (C-134) came back
  with the segment.
