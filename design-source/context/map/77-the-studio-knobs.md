# The studio knobs — OpenMaison's standard for every studio, a studio's own asks as knobs (REG-7000…7082, 2026-11-27, uncommitted)

Vicky, on finding that one studio's asks (Urban Home Design's, 19–24 Nov) had gone into the default for every studio: "control per studio is needed".
The model, agreed with Yash the same day: **one knob list with the same keys in the prototype and in PLG; a knob's value is the studio's stored value
when it is one of the knob's values, else its default — and the default is OpenMaison's standard.** Unset, malformed or unread means the standard.
Every change since the 17 Nov handoff was classified (790 register rows, four readers) on the plan page
https://claude.ai/artifact/SRu2qL5riadVyJcxoGLaTo (source `.claude/calm-build/knobs/studio-knobs-plan.html`); Vicky answered its 16 calls
**"All as recommended"**; Yash agreed call 1 (a project's page is a platform knob). Built by four worktree lanes from a contract base; record
`.claude/calm-build/knobs/` (git-ignored: `common.md`, `<KP|KB|KC|KD>/brief.md · outcome.md · reg.md · files.txt`, `land.sh`, `LAND/`), the spec for
Yash `.claude/calm-build/knobs/spec-for-yash.md`. Read a lane's outcome before touching its area.

**The contract (REG-7000):** `lib/studios/knobs.ts` — `KNOBS` (key · values, the first = the standard · `setBy` `platform` | `owner` · label · says),
`parseKnobs` · `knobValue` · `withKnob`; a studio's `settings` row `knobs` (JSON), read with its menu (`lib/menu/queries.ts` → `MenuState.knobs`) and
installed with it in the browser; **read a knob only through `knobOf(key)`** (`lib/menu/model.ts`). `projectPageOf` / `listsOpenOnOf` read their knob
first, the old menu field as a fallback. The nine knobs: `projects.page` · `lists.open_on` · `todos.group_by` · `todos.designer_scope` ·
`todos.source_control` · `todos.columns_at_rest` · `projects.schedule_payment_marks` · `projects.schedule_todos` · `leads.suggest_todos_after_log`.

**KP, the platform's side (REG-7001…7013):** Qanvast Ops › Studios lists every knob on each studio's card (chips, the standard marked, "Back to the
standard", snackbar + Undo; the Owner sets, others read; `lib/platform-studios.ts`); a studio's own Settings never writes a platform knob (refused on
the server); Settings › Menu shows a project's page read-only ("Set by OpenMaison for your studio") and its lists chips write `lists.open_on`, now
"Leads, Projects and Issues open on"; Urban Home Design gets its nine values at every restore (`applyUrbanHome`) and **repair R207** brings an older
Urban Home file up to date (its menu's `projectPage` / `listsOpenOn` → knobs, `dashboardAuto` dropped, its Designers' closed places stored); **call 5**
a new studio stores no notification rules (What OpenMaison suggests, as Demo); **call 6** a Demo Designer sees Issues, Marketplace, Qanvast Ops and AI
credits again (the rail before 19 Nov), Urban Home's stay closed through its saved menu; **call 7** Issues opens on Open issues unless `lists.open_on`
is `all`. "Put back OpenMaison's menu" no longer resets where lists open (a knob now).

**KB, To-dos (REG-7025…7031):** with the knobs unset the To-dos place, a lead's tab and a project's open **not grouped** with the due chips in the
bar (`todos.group_by`), **every role on All** (`todos.designer_scope`), **All · Leads · Projects in the bar** after the scope pill, folding into the
pill's menu on a phone, an upright tablet and below 1344 with a mouse (`todos.source_control`), **Creator and Status at rest**
(`todos.columns_at_rest`; to fit 1440 Creator 140 · Tags 160 in `shown`, and below a width a lead's tab rests Tags <1440, the place Creator <1440 · Tags
<1600, a project's Status <1440 · Creator <1600 · Tags <1680). A member's own choice still wins. 37 older to-do probes set the four knobs to Urban
Home's values for their run (they test the knob-on path; `kn-kb` tests the standard).

**KC, the lists and the log (REG-7050…7055, 7060 · 7061):** **call 13** Apps › Quotes and Apps › Contracts lead with the title again for every
studio (first head "Title", the Client column at rest; the ⋮'s "Open {first}’s lead", the calm rules, ink links and Tags kept); Quotes fits 1440
(Client 164, Follow up · Valid until 148, Title floor 317), Contracts rests Updated at a desk (`deskHidden`); touch tablets back to the handoff's sets;
the Contracts ghost head fixed (48 → 56). **Call 16** `leads.suggest_todos_after_log`: unset, the phone's log sheet and the desk's Met save move at
once; the desk's Contacted save offers Suggested to-dos in both.

**KD, the Schedule (REG-7075…7082):** **call 14** the payment marks are back as the standard — "30% · 4 Oct" after the row's name, the diamond on the
stage's due day, Next payment in the summary, the legend's line, the phone row's "· 30% due 14 Dec" — with the milestone photos after the words, the
row's height and the 104 actions column unchanged (`projects.schedule_payment_marks` hides them). **Call 15** `projects.schedule_todos`: unset, no
To-dos column (the Schedule full width, the Create strip keeps its To-do); on a Schedule-first page with the column off, "To-dos · n" in the toolbar
opens the To-dos window (invented copy).

**The landing:** no conflicts (eight files from two lanes merged 3-way); tsc · ESLint · `design:lint` clean; the four probes on the combined build
`kn-kp` 123 · `kn-kb` 117 · `kn-kc` 92 · `kn-kd` 81, all exit 0. No migration, no baseline change (Demo stores no knobs); repair R207. The regression
(FULL) waits for Vicky's yes. His questions: `.claude/calm-build/knobs/LAND/questions.md`.

**The regression (28 Nov, run once by session 93 over main as it stood: rounds 14 + 15 + this round):** 278 of 288 green; this round's reds were seven stale probe lines (restated) and one defect — the restored payment words narrowed a two-line status line (fixed, REG-7098: the words sit on the name's line). Re-run on a fresh build: all green but `pu`'s two checks that belong to REG-7084 (another session's studio-menu knob).
