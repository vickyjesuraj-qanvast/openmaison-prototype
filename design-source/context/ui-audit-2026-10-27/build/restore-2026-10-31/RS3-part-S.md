# RS3 · fork S — R-126…R-150 (Schedule · milestone panel · Start/Rebuild · Compliance · Choices · Floor plan · Handover · Workload · Contractors · Deleted projects)

Worktree `/Users/vicky/Documents/GitHub/op-restore-RS3`, uncommitted. Looked at on the lane's `next dev` :3531 (a copy of lane.db, nothing written):
shots `S-*-d.png` (1440), `S-*-m.png` (390 touch), `S-schedule-t.png` (768 touch upright — rows, no legend, as at the reference), `S-schedule-ts.png`
(1024 touch sideways — the chart and its legend), `S-choice-card-m.png`. `npx tsc --noEmit -p .` clean (whole tree), eslint on my folders clean,
`npm run design:lint` "nothing new", guard (scratch snap) none gone bar `testid:library-meta` (the close-out's own).

## 1 · Rows — 25 of 25 back

| Row | | What and where |
|---|---|---|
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

## 2 · Ledger (what · was · now)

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

## 3 · Probes (restated to the reference, marked `(the restore 2026-10-31, a deliberate change)`; all pass `node --check`; not run — the lane runs them)

- `projects/verify-pj-gap-c.cjs` :106 (Start card: "Picked for a Condo 3-bedder…" + A quote a disabled card with its why) · :144 (Bar colour open, no More options) · :205 (the band: "Michelle asks for more time…", Open it) · :530 (390: the band above the rows).
- `projects/verify-pj-fix-B.cjs` :131 (the legend paragraph drops weekends on Months) · :227 (B-45 A quote shows, disabled, with why).
- `projects/verify-pj-gap-i.cjs` :80 · :86 · :92 (Counting … caption, "· studio default") · :148 · :156 (new: "the phase this project is in" + the Item head) · :171 · :180 (phase chips).
- `projects/verify-pj-gap-g.cjs` :75 (tool helper back to the chips) · :109 (new: Main plan tag, 13 tools, whose marks + Show fixed marks, no pill).
- `projects/verify-pj-r2.cjs` :353 (Mark done on every row not done; n + asked = not done).
- `projects/verify-pj-r7.cjs` :109 (each unmet item's door on the row, no row ⋮) · :239 (new: banner, Client column, note) · :252 (Delete forever the row's link); comments at :223/:236/:251 corrected.
- `projects/verify-pj-r8.cjs` :74 (chooseWith = the band's button) · :105 (new: room words under own group, two chips) · :120 (grouping chips).
- `projects/verify-pj-fix-C.cjs` :44 (chooseWith = the band's button).
- `pending-modules/verify-pm2-s45b.cjs` :136 (new: every free row's verb, Woodcraft's code, the caption).
- `parity-map-build/verify-pm-e.cjs` :163 (the strip shows whenever the margin is >25 points off the plan, above or below; ≥ the red row).
- Left alone (still true): pj-fix-E :155 (`deleted-project-number` is the number again), KE (banner regex accepts both), rwd-w3 :234, rwd-c2's W3-13 check (≤374 rule unchanged), pj-r7 :150.

## 4 · Requests

- **RS6** — `components/compliance/navigator.tsx` (R-134's Navigator half): `import { ItemHead, ItemRow } from '@/components/projects/compliance/item-row'` and, as the first child of `<div className={compliance.table} role="table" … data-card-table="">` in RulesByHome, `<ItemHead label="Rule" actions={false} />` (as at 83d7c1f8:navigator.tsx:192-193); its ghost `components/compliance/navigator-ghost.tsx` the head row `<div className={compliance.head}><Words>Rule</Words></div>` inside each `compliance.table`.
- **RS2 (only if it brings the Deleted leads band back)** — nothing needed from me: the Deleted projects banner no longer composes from `components/leads/deleted-sheet.module.css` (that sheet lost `.banner` / `.bannerClose` in the calm build).

## 5 · ▲ For Vicky

1. **Floor plan on a phone (R-140 + the calm build's view switch).** The Main plan tag back beside the tools left the segmented Choices · Floor plan · Designs about 100 px from 375 to ~430, and the view you are on was cut ("…oor plan") — the W3-13 defect again (W3-13 measured the old chips, which were narrower). Fixed in the floor plan's own stylesheet: when the tag shows, a phone keeps the views whole and wraps the tools to a second line at its end only when both don't fit (375–~570 now read like the 320 reference; 600+ keep one row). Ghost follows.
2. **The Deleted projects banner's look** is written in its own stylesheet (it used to compose the Deleted Leads sheet's banner, which the calm build removed with that sheet's band). Same rules, same tokens.
3. R-117-style conflicts: none in my rows. R-128 brings Mark done back on rows not started (the calm build's reason: rarely done); R-129 / R-138 / R-139 / R-141 bring back the controls the calm build folded for an elderly owner's eye (G-Q4 kept words, not glyphs, either way).

## 6 · Staged register rows

| REG-RS3.S1 | Projects › Schedule | **The ask band above the list is back with Open it and the count of the other asks; the legend is a paragraph under the chart again (the "?" is gone); a phone's Mark done shows on every milestone not done** — everything the calm build removed comes back (R-126 · R-127 · R-128) | user-directed |
| REG-RS3.S2 | Projects › Schedule › milestone panel · Start / Rebuild | **Bar colour chips open in the panel (no More options); every way to build the schedule shows, a way that can't be used yet as a disabled card that says why, with the full helpers and the ready-made pick's sentence** — (R-129 · R-130 · R-131) | user-directed |
| REG-RS3.S3 | Projects › Tasks › Compliance | **The phases are chips with their to-do counts again (the Phase pill is gone); the progress line says the phase's help and "the phase this project is in"; each list wears its Item head** — the Navigator's Rule head is RS6's request (R-132 · R-133 · R-134) | user-directed |
| REG-RS3.S4 | Projects › Design › Choices | **By room · By milestone are chips again; Choose with {client} is in the card's band (its ⋮ keeps its row); the card says its room and milestone under its own group too** — (R-135 · R-136 · R-137) | user-directed |
| REG-RS3.S5 | Projects › Design › Floor plan (+ the portal's toolbar) | **All thirteen tools on the row (no More tools); whose marks, Show fixed marks and the trades with counts on the marks rail (no Show pill); the Main plan tag back — on a phone the tools wrap to a second line when the views would be cut** — (R-138 · R-139 · R-140; the wrap a bug fix with it) | user-directed |
| REG-RS3.S6 | Projects › Complete handover | **Every fix and the tab's door on the row again (no row ⋮); the margin strip whenever the margin is more than 25 points off the quote's plan, above it too** — (R-141 · R-142) | user-directed |
| REG-RS3.S7 | Projects › Workload · Contractors | **The caption says what the loads count and the studio's number again; "· studio default" on a row; Assign to a project on every free contractor (no row ⋮); a contractor's code after its trades; "· every running site counts"** — (R-143…R-147) | user-directed |
| REG-RS3.S8 | Projects › Deleted projects | **The retention banner, the Client column, the foot note and the red Delete forever link are back (the subtitle and the row ⋮ are gone)** — (R-148 · R-149 · R-150) | user-directed |
