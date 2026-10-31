# RS5b — Finance and Reports (the restore, 2026-10-31)

Worktree `/Users/vicky/Documents/GitHub/op-restore-RS5b` (branch `restore-2026-10-31/RS5b`, from `219a3bd2`), uncommitted.
Rows R-270…R-284 (Company › Finance) and R-298…R-313 (Company › Reports).

Two rows' files belong to other packages, so their changes are in **Requests** (§6) as patch files:
- Reports › Projects belongs to RS3 (`components/projects/insights/*`).
- The Meetings coaching line belongs to RS2 (`lib/meetings/report-model.ts`).

I tested with both patches applied, then reverted them in the worktree. The probe restatements below assume they land.

**Checks:**
- `npx tsc --noEmit -p .` clean.
- `npx eslint` on every RS5b folder clean.
- `npm run design:lint` shows nothing new.
- The guard (§4) shows only the allowed `library-meta`.
- Looked at 1440 (mouse), 390 (touch) and 768 (touch) on a production build (`next start -p 3553`, a copy of `lane.db`). No page scrolls sideways at any of the three.
- Shots are in `shots/` (`<page>-<width>.png`, full page) and `shots/top/` (first screen).
- The reference was `git show 83d7c1f8:<file>` and the B5 before-shots, compared side by side.

## 1 · Rows — 27 back · 1 back in part · 3 by request (31)

| Row | Result |
|---|---|
| R-270 | **Back.** Needs your attention's chips count again: "All · 18 · Approvals · 4 · To pay · 8 · To collect · 4 · Waiting on others · 2". Written in REG-3418's form for Vendors (none on an empty chip). |
| R-271 | **Back.** The five group tables are back, each a house `CreditsTable` with its Column settings (`finance-todo-approve/pay/collect/quiet`) and the Issued by column after Project when there are 2+ entities. The calm build's list of house Rows is gone, because it was the same content twice. Kept from the build: today's words, names in ink, facts wrapping (names too), "—", whole-dollar amounts, the WhatsApp glyph on Remind, and Recently in words. `data-todo`, `data-kind` and `data-focus` stay on the rows, and `data-kb-row`/`data-kb-id` ride along. |
| R-272 | **Back.** Confirm and Check confirm in one press again, with the snackbar's Undo. The ConfirmDialog is gone. ▲ |
| R-273 | **Back.** "Open" is the visible text button in Next step on every invoice, variation order, credit note and receipt-less payment, and on the phone cards. The testid `money-in-open` moved back to it. A ⋮ that would only hold Open was removed. |
| R-274 | **Back.** "View receipt" is visible on a confirmed payment's row and card (`money-in-view-receipt`). That row's ⋮ keeps "Open on the project's Money" as a second door. |
| R-275 | **Back.** Send · Confirm · Remind show to every viewer of the list, not only whoever runs the books. ▲ C-93 |
| R-276 | **Back.** Each kind's rule is in its list's help again, in the reference sentences. "How this works" stays only on Client payments, where it says more than the help. On the other three kinds it is gone, because it repeated the help. |
| R-277 | **Back.** A phone's invoice card shows its status words under the chip again: sent-back reason · For an Owner or an Admin · S$x to confirm · credited · or how late. It also shows "S$x paid", "sent {day}", and Open after the verb. |
| R-278 | **Back.** A supplier bill's phone card says "issued {day}". |
| R-279 | **Back.** A contractor's row and card read "{trades} · works on site · {code}". The vendor's panel keeps it too. |
| R-280 | **Back in part.** The Status column is back on every Vendors list. The Inactive / All chips still show only while a vendor is inactive, because REG-3418 (Vicky, 2026-10-29) says "its rule offering Inactive / All only while one is inactive stays". ▲ |
| R-281 | **Back.** A project line carries its own "Pay" (`commission-pay`). The ⋮ keeps "Pay this project" as a second door where it also holds the rate rows. |
| R-282 | **Back.** A rate request's row reads **Decline · Approve** (`commission-decline` · `commission-approve`). The ⋮ that held only Decline is gone, and "Answer" reads "Approve" again. |
| R-283 | **Back.** By member's help says the rate rule again, with the link to Settings › Finance. Its "How this works" tooltip is gone (same words). |
| R-284 | **Back.** Commission paid and Paid to you: "A reversed payment stays on the record and counts for nothing." |
| R-298 | **Back.** The range chips are back on Leads, Meetings and Studio health, replacing the Period pill. Projects' part is in request RS3-1. |
| R-299 | **Back.** The foot notes are paragraphs again on Leads, Sales, Meetings and Studio health. "How these are counted" is gone (same words). Projects' part is in request RS3-1. |
| R-300 | **Back.** Leads' Response time · Sales chips are above the range. |
| R-301 | **Back.** "Filtering on lead created date · n leads in range" sits beside Export (`insights-range`). |
| R-302 | **Back.** Each tile's average is in its line: "Usually · 52 min on average · 29 leads". The figure's tooltip is gone. ▲ (in today's words) |
| R-303 | **Back.** By source lists every source; the "Show n more sources" fold is gone. |
| R-304 | **Back.** Over time's table stands under the chart; "Show the table" is gone. |
| R-305 | **Back.** "Going quiet, by member" is its own section again. The By days quiet · By member switch is gone. |
| R-306 | **Back.** "Filtering on meeting date · n meetings held in range" sits beside Export (`meeting-report-caption`). |
| R-307 | **By request RS2-1.** The coaching line reads "Dane 0% · studio 25% · best 0%", using 1.0's rule (best among members with 2+ meetings). |
| R-308 | **Back.** Studio health shows every group with all its tiles; "Show all figures" is gone. Page height is 2,178 px, as at the reference. |
| R-309 | **Back.** "Filtering on the day each thing was done" sits beside Export (`health-caption`). |
| R-310 | **By request RS3-1.** "Your team's projects · Filtering on start and completion dates · n projects in range" sits beside Export. |
| R-311 | **By request RS3-1.** Project length's line reads "Usually · average 50 days · 1 project"; the tooltip is gone. |
| R-312 | **Back.** The ten report chips are back at a desk and on a tablet, with the labelled Report select on a phone (`report-chips` on both). The Period stays the calm build's pill (not on the list), in the toolbar before Export. |
| R-313 | **Back.** Profitability's tiles say the method on their lines again. ▲ The value tooltips are gone (same words). |

## 2 · Ledger (what · was today · now)

| What | Was (calm build, today's main) | Now |
|---|---|---|
| Needs your attention's groups | One list of house Rows each, no Column settings | The house tables, with Column settings per group (`finance-todo-*`) |
| Needs your attention's chips | "All", "Approvals"… | "All · 18", "Approvals · 4"… (none on an empty chip) |
| Confirm / Check a client's payment | Press, then ConfirmDialog, then confirm | One press, with the snackbar's Undo |
| Client payments: Open | ⋮ › Open on the project's Money (`money-in-open`) | A visible "Open" (`money-in-open`). The ⋮ is gone unless it holds something else |
| Client payments: View receipt | ⋮ › View receipt | Visible "View receipt". Its ⋮ keeps Open (second door) |
| Client payments: Send · Confirm · Remind | Only for Owners, Admins and Accounting | For every viewer of the list. The Money tab does what they may |
| Client payments' help | One sentence + "How this works" on 4 kinds | The kind's rule in the help. "How this works" stays on Client payments only |
| Phone invoice card | Tag; to collect · due · age | Tag + status words; paid · to collect · due · sent; verb + Open |
| Phone bill card | Project · due · to pay | + "issued {day}" |
| Vendor caption | "Plumbing · Contractor" | "Plumbing · works on site · AF" |
| Vendors' Status column | Only on Inactive / All | Always |
| Commission line Pay | ⋮ › Pay this project (`commission-pay`) | Visible "Pay" (`commission-pay`). The ⋮ keeps "Pay this project" when it has rate rows |
| Rate request | "Answer" + ⋮ › Decline (`commission-decline`) | "Decline" (`commission-decline`) · "Approve" (`commission-approve`) |
| By member's help | One sentence + "How this works" (`commission-how`) | The rate rule in the help. The tooltip is gone |
| Commission paid's help | None | "A reversed payment stays on the record and counts for nothing." |
| Leads: report picker | "Report: … ▾" pill (`leads-report-chips` on the wrapper) | Chips (`leads-report-chips`) |
| Leads / Meetings / Health: range | "Period: … ▾" pill (`*-range` on the wrapper), the caption as its tooltip and `data-tip` | Range chips, and the caption as visible text beside Export (same testids) |
| Leads tiles' average | The figure's tooltip | The tile's line |
| Reports foot notes | "How these are counted" fold (`*-foot` on the fold) | A paragraph (`*-foot` on the `<p>`; Meetings' gained the testid) |
| Sales folds | `sales-sources-more` · `sales-flow-more` · `sales-quiet-view` | Gone: every source, the flow table, and the by-member section all stand |
| Studio health | 4 headline tiles + `health-all` fold (`health-headline`) | All four groups with their tiles |
| Finance report picker | "Report: … ▾" pill at every width | Ten chips (desk, tablet), a select (phone) |
| Profitability's method | Value tooltips (`ReportTile.how`) | The tiles' help lines |
| Ghosts (REG-708) | Pills, folds, rows | Each restored shape is drawn in its ghost: `reports-ghost.tsx` (Finance chips/select, Meetings and Health chips + caption + groups + foot), `insights-ghost.tsx` (chips, caption, full Sales, foot), `finance-ghost.tsx` (To do tables + counted chips), `books-ghost.tsx` (Commission helps), `money-in-ghost.tsx` (helps). Health ghost legend fixed: "AI runs" → "AI uses", as the page says |

Handles gone compared with today's main (all were calm-build additions, none in the guard's before):
- `sales-quiet-view`
- `sales-sources-more`
- `sales-flow-more`
- `health-headline`
- `health-all`
- `commission-how`

`report-pill.tsx` keeps `HowCounted`, `FoldButton` and `GhostHowCounted`, now unused. `PickPill` and `GhostPill` still serve Finance's Period.

## 3 · The touch fix

RS1's. Not mine.

## 4 · The guard

```
snapshot: 173 pages · 1068 server actions called · 3908 control handles · 120 keys
✓ pages: none gone
✓ server actions a screen calls: none gone
✗ control handles (data-testid · data-kb): 1 gone
    testid:library-meta   ← the close-out round's REG-3438, the allowed exception
✓ keyboard shortcuts: none gone
  new handles: 146
```

## 5 · Probes

Run through `heavy.sh probes` on :3554, each on a fresh copy of `run/base.db`, with the CRON / WhatsApp secrets on the command and the RS2/RS3 patches applied. Five probes are not in `probes.cjs` (pm-b, pm-c, reports, pj-gap-i, pm2-s42c); I ran them through a copy of `run.cjs` that registers them. Logs are in `run/lanes/<id>/probe.log`.

| id | Result | What I restated (all marked "the restore 2026-10-31, a deliberate change") |
|---|---|---|
| insights-head | 16 / 0 | — |
| pj-gap-f2 | 86 / 0 | A line's Pay is on the row again. New checks: Decline · Approve, By member's rate rule, Commission paid's help |
| pm2-s22 | 110 / 0 | — |
| pm2-s39 | 176 / 0 | Range chips; the caption's text; no "Show all figures" (removed `showAll`); Leads' caption and its checked chip. New check: every group's tiles stand |
| pm2-s45a | 160 / 0 | Report and range chips; the seven section heads with "Going quiet, by member"; the caption; no folds. New checks: nothing folded, the foot paragraph |
| pm-b | 26 / 3 | Not mine: the project Money tab's late-delivery row tone (`components/projects/money/needs-list.tsx`, RS3), and Settings › Finance's PO paper card (the run stops there). My diff touches neither file |
| pm-c | 36 / 0 | Report chips radio 'GST'. Also the tiles "To collect · To pay · Net" (a calm-build word line that had been left on "Owed to you · You owe") |
| rwd-c1 | 158 / 0 | — |
| rwd-c2 | 127 / 0 | — |
| pm-a | 48 / 0 | Open and View receipt on the rows. New checks: the invoices' rule in the help, Open on every row with no lone ⋮ |
| pm2-s44r | 82 / 0 | To do rows are table rows again (`getByRole('row')`) |
| pm2-s17 | 130 / 0 | Leads' and Projects' ghost block `insights-view.bar` |
| pm2-s41b1 | 111 / 0 | Finance's report pick read from its chips |
| pm2-s45b | 72 / 0 | A contractor's row says "works on site" |
| reports | 42 / 1 | Range chips; Projects' caption; the Manager's caption. New checks: Leads' and Projects' averages on the tiles' lines. Also "To collect" from the report head (calm word line). Not mine: "the Company panel's Reports row is live" reads the panel's help line (the Company panel, RS5a/RS1) |
| pj-gap-i | 45 / 1 | Range chips and the caption. Not mine: the run stops at the New project dialog's "Assign member" (RS3); the Reports part passed |
| pm2-s42c | 75 / 5 | Meetings' range chip 'All' (the tile check after it passes). Not mine, all Meetings / Messages (RS2/RS3): "Logged at Met" rows (0), C-25 the empty pane's words, C-23 the Portal row's door, C-19 the meetings ghost's Meeting column (×2) |
| dash-d5 | 53 / 0 | Studio health: nothing to open first (the `health-all` press is gone) |
| rwd-w4 | 38 / 0 | — |
| pm2-s23 | 148 / 0 | — |

No failure is a clock / date one. The 10 failing lines (pm-b 3, reports 1, pj-gap-i 1, pm2-s42c 5) are in other packages' screens, which my diff doesn't touch. None of those four probes is in `probes.cjs`, so the calm build's closing regression never ran them.

## 6 · Requests

Patch files are in `requests/`. Both pass `git apply --check` against `219a3bd2`.

**RS3-1 · `requests/rs3-project-insights.patch`** (RS3's `components/projects/insights/project-insights-view.tsx` + `project-insights-ghost.tsx`). It covers R-298, R-299, R-310 and R-311 on Reports › Projects:
- The range Chips (`project-insights-range`) in `styles.bar` / ChipRail.
- The caption `project-insights-scope` as a visible span beside Export.
- Project length's help "Usually · average {n} days · {n} project(s)", with no value tooltip and no `figure`.
- The foot as `<p className={styles.foot} data-testid="project-insights-foot">`.
- The ghost drawing the chips, the caption line and the foot words.

`verify-reports`, `pj-gap-i` and `pm2-s17` are restated for it.

**RS2-1 · `requests/rs2-meetings-report-model.patch`** (RS2's `lib/meetings/report-model.ts`). It covers R-307:
- `const best = eligible.length ? Math.max(...eligible.map((m) => m.aheadShare ?? 0)) : null`.
- evidence `` `${first} ${pctText(m.aheadShare)} · studio ${pctText(studioShare)} · best ${pctText(best)}` ``.
- The header comment.

The export sheet carries it too, since it prints `c.evidence`.

**RS1 (touch tooltip)** — Client payments › Client payments keeps "How this works": a text `<button>` (`data-testid="money-in-how"`, `fin.how`) whose only job is its Tooltip. The brief names "How this works" among the triggers that answer a tap. Please make sure this one does: it is a button, so the "a control stays silent" rule would otherwise skip it.

## 7 · ▲ For Vicky

1. **R-271 brings the tables back wholesale.** Column settings needs tables, so Needs your attention is its five tables again. The calm build's single list of rows is gone. Its words, ink names, wrapping, "—", whole-dollar amounts (C-91) and Recently's words stay.
2. **R-272 undoes the confirm you approved in the B3 audit.** Confirm / Check is one press again; the snackbar's Undo puts it back.
3. **R-275 reverses C-93.** Send · Confirm · Remind show to every viewer of Client payments. A Designer's press opens the project's Money tab on that invoice. The tab opens Send for a team member who may send, and otherwise just the invoice's panel.
4. **R-280 is back in part.** REG-3418 (2026-10-29) explicitly kept "Inactive / All only while a vendor is inactive", so only the Status column returns on every list.
5. **R-270's counts use REG-3418's form** ("none on an empty chip"), not the reference's "Stuck · 0".
6. **R-302 / R-311 averages are in today's words** ("52 min on average", "average 50 days"), not "avg 52m": the calm build removed "median" / "avg" wording (T-09), and the restored fact is the average itself.
7. **R-313's lines merge the method with the calm build's GST basis.** Profit reads "Contract value less committed costs, both with GST, on n projects with costs past a tenth of the contract"; margin reads "{Healthy} · weighted by contract value · early estimates left out". "On signed contracts" is dropped, because "contract value" says it. C-01's maths is untouched.
8. **R-312: the Period stays the calm build's pill** beside the restored chips (the period select wasn't on the list). On a phone, Report is the select again, with Period and Export on one row under it.
9. **R-307 shows "best 0%" on the demo**, because only Dane has 2+ meetings. That is 1.0's own rule, as at the reference.
