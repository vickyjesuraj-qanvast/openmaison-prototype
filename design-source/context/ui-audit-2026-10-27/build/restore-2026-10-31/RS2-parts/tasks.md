# RS2 · Tasks hand (fork) — R-89…R-101

Worktree `/Users/vicky/Documents/GitHub/op-restore-RS2`, uncommitted. Looked at on the lane's `next dev` :3521 (dev.db), shots in
`$RL/restore/RS2/shots/tasks-*.png` (1440 · 390 touch · 768 / 1024 touch). tsc clean, eslint clean on my files, `npm run design:lint` nothing new.

## 1 · Rows — 13 back · 0 in part · 0 not done

| Row | Status | What, where; stand-in |
|---|---|---|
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

## 3 · Probes edited (all `node --check` ok)

| File | Where | What |
|---|---|---|
| `responsive-leads/verify-rl-l4.cjs` | §2 (tablet heads) | restated to the reference: `TITLE · MEMBERS · DUE DATE · STATUS` — R-90 |
| `responsive-leads/verify-rl-l4.cjs` | §10 (1440 heads) | restated to the reference: `TITLE · MEMBERS · CREATOR · DUE DATE · STATUS · TAGS` — R-90 |
| `responsive-leads/verify-rl-l4.cjs` | §10, new block | 13 new checks: "+ Add tags" on every untagged row at rest (count = the DB's untagged tasks), the calendar and the person-plus at rest (computed: no hidden / faded ancestor), the hover Edit pill carrying `data-kb-open` and opening the panel, the panel's second due format, the add row's calendar · OPEN · "+ Add tags", Open tasks' date, the empty tab's and the empty Overview card's "Stay organised" (a lead with no task, by query), /tasks' Creator · Status · Tags heads, the segment's three radios, the ⋮'s Delete all. Dry-run of the block against :3521: 13 / 13 |
| `pending-modules/verify-pm2-s46c.cjs` | H4, the open rail at 1440 | restated to the reference: the chips go glyph-and-count (`compact >= 1`) and keep their words in the tooltip — checked on :3521 (3 compact, 0 px over) |
| `pending-modules/verify-pm2-s43e.cjs` | §13 | restated to the reference: count the segment's Projects **radio** (`task-source`), no pill menu; the pill's presence check kept |
| `projects/verify-pj-gap-c.cjs` | (16) the Tasks page | restated to the reference: `pickSource` presses the segment's radio (All · Leads · Projects) |
| `uat-dane-2026-10-01/P5b/verify-p5b.cjs` | b-time / g-weekday | restated to the reference: the panel's due with its day is the helper under the field (`due(D1)` exactly once), and the moved due likewise (`due(D2pm)`); the field-format check (`/ · 10:00 AM$/`, B1's house field) kept |

Add to the run: **pm2-s43e**, **pj-gap-c** (both registered; not in the area list) alongside rl-l4 · pm2-s46c · dane-p5b · ux-p3.
Checked and not stale: ux-p3 (the unassigned row's `task-row-assign`, the add row's person-plus, Attach files), rwd-w2 (the Open tasks
`__meta` selector doesn't match the head's `__headMeta`), kb-r2 (Enter on a row clicks the `data-kb-open` element, now the pill), dash-d5,
pj-r1, pm2-s42a, first-run-* (the empty card's body bone was already drawn), pm2-s05 (sorts by Due only).

## 4 · Requests

None. The /tasks ghost body is `TasksTabGhost studio` in `components/leads/detail/tab-ghosts.tsx` (mine — the switch slot at 208, measured,
with `.sourceGhost`; the desk table's Creator · Status · Tags and the lead tablet's Status); `components/shell/list-ghosts.tsx`'s header
(`[{ fold: 119 }, 'icon']`) needs no change.

Found on the way (not mine, RS3's): a project's Tasks tab logs React's "unique key" warning from `TasksToolbar`'s `views` child passed by
`app/projects/[id]/[tab]/page.tsx` (`<ProjectViews slug="tasks" />`) — it is logged with main's toolbar too, so it predates this restore.

## 5 · ▲ For Vicky

- **Colour stays today's (R-94 · R-95 · R-96).** The person-plus, the undated calendar and the row ⋮ are back at rest / beside Edit in the
  calm build's grey, not the reference's purple (`variant="primary"`): the purple → grey change was a restyle, which the list doesn't carry.
  "+ Add tags" and the Edit pill are back as they were (purple link, primary outlined) because they are the elements themselves. One line each
  to make them purple again.
- **R-92: the tags read as words, not chips.** The Tags column is back on /tasks, but its cells keep the calm build's "Generic, Focus +2"
  (T-06, a restyle not on the list).
- **R-89 on a phone**: the pill still says "All tasks in projects" and dots for the source — kept, since the phone has no segment beside it
  (nothing doubles there); at a desk and a tablet that naming is gone again, the segment says it.

## 6 · Register rows

| REG-RS2.50 | Tasks | **/tasks: All · Leads · Projects beside the scope pill again at a desk and a tablet** (8 after it, a rule after View all — Dane's changes 1 and 11 back with it); a phone keeps it in the pill's sheet; the pill names only the scope beside it; View all resets both (C-135) — the calm build had folded it into the pill's menu (R-89) | user-directed |
| REG-RS2.51 | Tasks | **The Tasks tables open with every column again**: Status on the lead's tab, a project's and /tasks; Creator and Tags on /tasks at a desk (a tablet's sets as before the calm build) (R-90, R-91, R-92) | user-directed |
| REG-RS2.52 | Tasks | **A task row's tools at rest again**: "+ Add tags" on every untagged row, the person-plus beside the faces, an undated task's calendar; the hover hint went; the row ⋮'s Add tags stays (R-93, R-94, R-95) | user-directed |
| REG-RS2.53 | Tasks | **The floating Edit pill back on a task row's hover** (Enter presses it again); the ⋮'s Edit stays (R-96) | user-directed |
| REG-RS2.54 | Tasks | **/tasks' ⋮ keeps Delete all again**; the bulk bar's Delete all stays (R-97) | user-directed |
| REG-RS2.55 | Tasks | **The add row's placeholders back** — the calendar, OPEN, "+ Add tags" (R-98) | user-directed |
| REG-RS2.56 | Tasks | **The task panel's due says its second format under the field again** ("Sat, 12 Sep ’26 · 2:30 PM"); the desk field drops the weekday it had taken instead (R-99) | user-directed |
| REG-RS2.57 | Tasks | **"Stay organised — track, prioritise, and complete everything from one place." back** under "No tasks yet" on the Tasks tab's and the Overview's empty cards, and **today's date back in the Open tasks card's head** (lead and project) (R-100, R-101) | user-directed |
