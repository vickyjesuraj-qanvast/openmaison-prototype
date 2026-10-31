# RS2 · Meetings · Qanvast Ops · Hangouts · Return — the restore hand (R-67…R-88)

Worktree `/Users/vicky/Documents/GitHub/op-restore-RS2`, uncommitted. Reference `83d7c1f8`; today's words kept (Reports, New lead, Members,
Meeting Copilot, summary, clients, sentence case; the deal-score tiers "Maybe · 57" are a calm rename, not on the list, kept).

## 1 · Rows — 22 back · 0 in part · 0 not done

| Row | State | What · where · stand-in |
|---|---|---|
| R-67 | back | /meetings header: outlined **Reports** after New meeting ▾ (`bar_chart_4_bars`, a square on a phone, Owners/Admins from the first meeting), `data-testid="open-insights"` moved back onto it. The toolbar ⋮'s Reports row **kept** (a second door, another place) under a new handle `meetings-reports`. Ghost: `MeetingsListGhost` draws the second header bone again (109, the button's width). |
| R-68 | back | `MEETING_COLUMN_DEFS` score: `hidden: true` dropped — Deal score on at a desk and on the phone card (touch tablets keep `tabletHidden`, as at the reference). Lead tab, project Client › Meetings, /meetings. Ghost: the score column (128) is back in `MeetingsTabGhost` (desk). |
| R-69 | back | Open (Rejoin while live) beside the ⋮ on a row's hover; the band is `ACTIONS_TRAIL.pair` at a desk again (kebab on a touch tablet, as before). The ⋮'s first row "Open" stays. Ghost trail → `pair`. |
| R-70 | back | `waitsLine`: "Its planned time has passed" under Needs notes. |
| R-71 | back | Meetings empty: help "Plan the meeting, and in it Meeting Copilot keeps the checklist, the tips and the rough estimate — then makes the summary: what they want, the next steps and the message to send." (title "No meetings yet" kept — a rewording, not a removal). Ghost words in step. |
| R-72 | back | Get ready: "Tell {first} before you start" + the script always open above the tick; the "What to tell {first}" fold (`room-disclosure-toggle`) removed — the stand-in. Ghost in step. |
| R-73 | back | `LISTENING_STAND_IN` = "Listening isn’t connected in this prototype — type what’s said, or paste a transcript. Meeting Copilot reads it as you go." in place (both cards), `room-stand-in` kept on the line; the "?" tooltip and `LISTENING_PROTOTYPE_NOTE` removed; `.standIn`'s calm overrides / `.standInText` removed. Ghost in step. |
| R-74 | back | Held page: What we heard's tags in the open (`HeardRows` without `foldTags`; `heard-tags-toggle` gone). Ghost draws the tags again. |
| R-75 | back | Held page: the Concerns row back in What we heard (`noConcerns` gone); the Concerns they raised card stays. Ghost's `heardOf` has the row again. |
| R-76 | back | ON THE LEAD: "Not saved to the lead yet" · "Save it — the details heard and a follow-up task" with its **Save** (opens the same dialog). The header's Save to the lead stays (another place). |
| R-77 | back | Hangouts: "Sample" as each sample card's meta; the line "Sample Hangouts written for the demo — Qanvast’s own events come through its feed." under the list (`hangouts-sample` moved back onto it); a Hangout page's **Sample** MetaChip beside its status. Both "?" tooltips removed. Ghosts: the toolbar's "?" bone gone; the page head's chip bones `[52, 64]`. |
| R-78 | back | Chat card head "Booked on your page" / "Booked at the table"; the shift back in the facts ("With Germaine · Morning, 11:00 AM – 3:00 PM · Table 7"). Ghost: facts two lines on a phone again. |
| R-79 | back | The status MetaChip on every chat card whatever the scope chip (`scope` prop gone from ChatCard). |
| R-80 | back | "Fits you 72%" in the told line; `matchWords` (Good / Fair / Weak match) removed — the same spot. |
| R-81 | back | Qanvast Ops header: filled **New lead** (`add`, `data-kb="create"`, `data-testid="qanvast-new-lead"`), a filled square on a phone. The ⋮'s "New Qanvast lead" row and the `useShortcut('create')` stand-in removed (same spot; C presses the marked button as at the reference). |
| R-82 | back | Header: outlined **Reports** (Owners and Admins; `qanvast-reports`), a square on a phone. The ⋮'s Reports row removed (same spot). |
| R-83 | back | Toolbar: outlined **Request leads** before the search (`qanvast-request-leads-bar`; a full-width row on a phone, the reference's CSS). The header ⋮'s Request leads row (`qanvast-request-leads`) **kept** — a second door, another place. |
| R-84 | back | Inert sort arrows (`unfold_more`, Coming soon) on Name · Credits · Budget · Created (`SORTABLE` back). |
| R-85 | back | Return window: "Expired (30 days)" with the rules tooltip on every row; `.muted` + the "—" branch removed. |
| R-86 | back | Ranking: "* SuperTrust {yr+1} will be based on these numbers. Find out more" and "^ This year’s reviews are counted by when the project was finished in {yr}, not when the review was written." under the tiles; the tiles' marks (`*^`, `*`) back. The "?" by the title removed (`ranking-how` now on the first footnote); the tips' "About SuperTrust" link removed — the same link in the same section. Ghost in step. |
| R-87 | back | Lead credits · Reviews: the stand-in sentence under the view (`<p class=source data-testid="qanvast-account-sample">`); the bar's DemoNote removed; the bar drawn only when the view has tools (Transactions' Month). Ghosts: Demo chip bones gone, the bar only on Transactions. |
| R-88 | back | Return wizard: the (i) "Qanvast’s return policy" on every step's head again (late and reason steps too). |

## 2 · Ledger (what · was · now)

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

## 3 · Probes edited (each `node --check` ok)

- `pending-modules/verify-pm2-s23.cjs` — the row's deal score restated to the reference (`/^(Very likely|Likely|Maybe|Unlikely) · \d+$/` on `meeting-score`, R-68); added: /meetings has the DEAL SCORE head (R-68), each Needs notes row says "Its planned time has passed" (R-70), a row's hover shows Open (R-69), the empty card's sentence (R-71), the consent script open under "Tell Jonathan before you start" and the listening line in words (R-72 · R-73), the held page's Concerns row / tags / On the lead's Save (R-74…R-76).
- `pending-modules/verify-pm2-s27.cjs` — chat facts restated to the reference ("With Germaine · Morning, 11:00 AM – 3:00 PM · Table 7"), the fit to "Fits you n%" (R-78 · R-80); added: the head "Booked on your page", the status chip (R-79), the sample line's words, "Sample" on each card, the page's Sample chip (R-77).
- `pending-modules/verify-pm2-s41b5.cjs` — the stand-in restated to the reference (text of `qanvast-account-sample`, no hover; R-87); added: the footnotes and the tile marks (R-86); the header's New lead (`data-kb="create"`) + Reports, the toolbar's Request leads, the heads' arrows, every window in words, New lead opens the form (R-81…R-85).
- `pending-modules/verify-pm2-s46b.cjs` — M5 restated: the header's Reports (`open-insights`) after New meeting, the ⋮'s second door `meetings-reports`, the loader's two header bones, Germaine without either; 390: the header's "Reports" square (R-67).
- `uat-dane-2026-10-01/P6/verify-p6.cjs` — g-snackbar's Coming soon press restated to the toolbar's "Request leads" button at 1440 and 390 (R-83).
- `pending-modules/verify-pm2-s05.cjs` — the appeal's policy press restated to the head's (i) (`.first()`, R-88).

Not run here (the orchestrator builds and runs). Clock note: pm2-s23 / pm2-s27 / pm2-s42e / rwd-w2 depend on today's meetings and the Hangout day.

## 4 · Requests

**RS1 — `components/shell/skeleton.tsx` `QanvastSkeleton`** (the /qanvast-ops ghost; R-81 · R-82 · R-83). Replace the header actions and add the toolbar's Request leads bone:

```tsx
        {/* (the restore 2026-10-31, R-81 · R-82) New lead · Reports · ⋮, as the page draws them again (squares on a phone) */}
        <div className={styles.headerActions}>
          <span className={kit.desk}><Bone w={119} h={36} r="var(--om-radius-1)" /></span>
          <span className={kit.desk}><Bone w={109} h={36} r="var(--om-radius-1)" /></span>
          <span className={kit.phoneOnly}><Bone w={36} h={36} r="var(--om-radius-1)" /></span>
          <span className={kit.phoneOnly}><Bone w={36} h={36} r="var(--om-radius-1)" /></span>
          <Bone w={36} h={36} r="var(--om-radius-1)" />
        </div>
```
and in `.toolbarRight`, first: `<Bone w={128} h={36} r="var(--om-radius-1)" />   {/* (the restore 2026-10-31, R-83) Request leads */}`
(drop the calm comment "Request Leads went into the header's ⋮"). Widths measured at 1440: New lead 119 · Reports 109 · Request leads 128. The page's
Request leads wraps to its own full-width row on a phone (`.right > button:first-child`, the reference's CSS) — the reference skeleton drew it
inline; RS1's call whether the bone follows. Until this lands `ghosts-same` (qanvast) may flag the header.

## 5 · ▲ For Vicky

- **Prototype / demo talk is back on studio screens** (R-73 · R-77 · R-87): the calm build's T-05 had put them behind "?"; the touch note was the reason to restore.
- **Two doors kept beside the restored ones** (the brief's "a ⋮ row that also opens it"): Meeting Copilot's toolbar ⋮ › Reports, and Qanvast Ops' header ⋮ › Request leads. Qanvast's ⋮ › New Qanvast lead / Reports went (same spot as the buttons). Say if the two kept ones should go too.
- **Two Saves on a held meeting** (R-76): the header's filled "Save to the lead" and On the lead's "Save" (the calm build's T-04 point).
- Qanvast Ops' header reads **"New lead"** (§2 vocabulary for Add Lead); its ⋮ had said "New Qanvast lead". The form opens with Qanvast set either way.
- Deal score is on again on a **project's** Client › Meetings too (the calm build had called it meaningless after signing); the tier words stay the calm build's.

## 6 · Register rows (staged)

| REG-RS2.30 | Meeting Copilot | **Reports is back in the header** after New meeting ▾ (outlined, a square on a phone), the toolbar ⋮'s Reports row kept as a second door; the ghost in step — the calm build had moved it into the ⋮ (R-67) | user-directed |
| REG-RS2.31 | Meetings lists (a lead's, a project's, /meetings) | **Deal score on by default** at a desk and on a phone's card; **Open beside the ⋮** on a row's hover; **"Its planned time has passed"** under Needs notes (R-68 · R-69 · R-70) | user-directed |
| REG-RS2.32 | Meetings, empty | what Meeting Copilot does is said again under "No meetings yet" (R-71) | user-directed |
| REG-RS2.33 | A meeting's page (before) | the consent script stands open under "Tell {first} before you start"; the listening stand-in is a line again, no "?" (R-72 · R-73) | user-directed |
| REG-RS2.34 | A held meeting | What we heard's **tags** in the open and its **Concerns** row; On the lead's **Save** on "Not saved to the lead yet" (R-74 · R-75 · R-76) | user-directed |
| REG-RS2.35 | Qanvast Ops › Hangouts · a Hangout | **Sample** on each sample card, the sample line under the list, the page's Sample chip; the "?" tooltips went (R-77) | user-directed |
| REG-RS2.36 | A Hangout › Chats | "Booked on your page / at the table" heads a waiting chat again, its shift back in the facts; the status chip under every scope; **"Fits you n%"** (R-78 · R-79 · R-80) | user-directed |
| REG-RS2.37 | Qanvast Ops › Leads | the mock's header again: **New lead** (filled, C) · **Reports** (outlined), squares on a phone; **Request leads** in the toolbar (the ⋮ keeps it); the heads' inert sort arrows; **"Expired (30 days)"** on every expired window (R-81…R-85) | user-directed |
| REG-RS2.38 | Qanvast Ops › Reviews › Ranking | SuperTrust's two footnotes under the tiles with their marks and "Find out more"; the "?" and "About SuperTrust" went (R-86) | user-directed |
| REG-RS2.39 | Qanvast Ops › Lead credits · Reviews | the stand-in's sentence under the view again; the Demo chip went (R-87) | user-directed |
| REG-RS2.40 | Return to Qanvast | the (i) policy control on every step's head again (R-88) | user-directed |

## 7 · Checks

- `npx tsc --noEmit -p .`: no error in these files. `npx eslint` on my folders + `components/leads/detail/tab-ghosts.tsx`: clean. `npm run design:lint`: nothing new.
- Guard (`parts/g-meet.json`, whole worktree at the time): pages / actions / keys none gone; handles: only `testid:library-meta` (REG-3438's, allowed).
- Shots `$RL/restore/RS2/shots/meet-*.png` (1440 and 390 touch): /meetings (+ hover, phone top), a planned and a held meeting, Qanvast Ops › Leads (+ phone top), Hangouts, today's Hangout chats, Ranking, Lead credits (+ Transactions), the Return wizard's late step — each matches the before shots (`$RL/B2/shots/before/2-20 · 2-27`) bar today's words.

Files touched: `components/meetings/{meetings-workspace,meetings-workspace-ghost,meetings-toolbar,meetings-table,lead-meetings}.tsx`,
`components/meetings/room/{meeting-room,meeting-room-ghost,room-parts}.tsx`, `components/meetings/room/room.module.css`, `lib/meetings/model.ts`,
`components/qanvast/{qanvast-leads,qanvast-table}.tsx`, `components/qanvast/qanvast-leads.module.css`,
`components/qanvast/account/{account-frame,account-ghost,qanvast-reviews}.tsx`, `components/hangouts/{chat-words.ts,meetings-view,hangouts-home,hangout-page,hangouts-ghost,hangout-ghost}.tsx`,
`components/leads/return/return-lead-wizard.tsx`, `components/leads/detail/tab-ghosts.tsx` (MeetingsTabGhost + MeetingsFirstGhost only).
