# FC — a studio's own roles, the next round · outcome (the Cut 3 follow-ups, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-FC` (from `1174afde`, uncommitted). Register rows REG-4980…4986 in `reg.md` beside this file.
Probe `design-source/verify/pending-calls/verify-pc-fc.cjs` (63 / 63). Shots banked in `design-source/verify/pending-calls/fc/` (and `$U/FC/shots/`).
No migration, no repair, no baseline change.

## 1 · Rows (the questions)

### ro2 — the 31 project-team rows become boxes · **built**

His answer: "Yes, in the next round, now that this round has landed." RO's own words (outcome-ro §2 item 2): "the check takes its row's key
(`allows(viewer, key, worksOn(...))`) at each call site; then they become boxes."

**The count.** RO's "31" was every row resting with "Follows who works on the project.". Read one by one they are 29 rows that follow the
project's team, Client payments' three (ro3, below) and six rows whose page reads the books' role, not the team (Pay commission · credit
notes · Xero · See commission · Workload / Reports › Projects · project capacity — his ro4, kept resting). **All 29 are boxes now**:
`project-change` · `project-schedule` · `project-update` · `project-choices` · `project-vo` · `project-handover` · `project-handover-anyway` ·
`project-handover-withdraw` · `project-hold` · `project-client` · `project-milestone-done` · `project-schedule-share` · `project-milestone-more` ·
`project-floor-plan` · `project-tickets` · `project-messages` · `project-compliance` · `layout-project` · `crew-assign` · `portal-access` ·
`project-money` · `invoice-send` · `cost-see` · `po-prepare` · `po-send` · `bill-record` · `bill-check` · `expense-log` · `commission-ask`.

**The one rule** (`lib/projects/policy.ts`): `onProject(viewer, key, teamIds, builtin = worksOn(viewer, teamIds))` — the studio's tick decides first
through RO's resolver (the member's exception → their role's tick, a studio role's included); untick = never, on any project; a tick where the
row's own rule says no or waits = they do it themselves **on the projects they work on** (a tick never reaches a project the member isn't on;
Accounting, on no project's team, gets every project as their other money rows do); nothing ticked = `builtin`, the row's own expression,
exactly as before. `mayChangeProject(viewer, teamIds, key)` now **requires** its row's key, so the compiler named every call site and none was
left on the old answer. `atOnceFor` / the waits read the same tick (a tick on a row that waits lifts the wait). `projectRule` / `projectRefusal`
say the tick's words when the tick refused (REG-4983), else the rule's own. `TEAM_ROWS`, `PAGE_ROWS` + `teamMay` (the page's answers),
`seesCosts`, `mayAccessPortal`, `asksCommissionRate` sit beside them.

Why "on the projects they work on" and not RO's sketch `allows(viewer, key, worksOn(...))`: with `allows`, ticking a Designer's "Submits for
approval — their own" box would make them post, send invoices or POs, hand over … **on every project in the studio, including ones they
can't see**. The editor's own meaning of a tick on such a box is "does it itself, as an Admin does" (REG-4920) — read on a project's team, that is
"does it itself, on their projects". Held as question 1 below.

**The table** (`lib/settings/permissions.ts`): every project-team row computes its cells with `teamReach(key, role, rule)` over the same rule its
gates read, so `columnReach` (the editor) and the server agree after a tick; the waits (`publishesAtOnce`, `completesAtOnce`, `completesAnyway`,
`doneAtOnce`, `sharesAtOnce`, `mayAskForTime`, `sendsAtOnce`, `poWaits`, `expenseWaits`) read the member, not their role string. **With nothing
customised the table is identical**: `permissionRows` dumped from `1174afde` and from this tree across 3,072 combinations of the studio's rules
(quote approval, payment lock, invoice / update / handover / completion / share / PO / expense approvals, the three confirmers) — 158,976 cells,
no difference.

**Where it reaches** (generic across 2.0): every Projects server action (`app/projects/{actions, schedule, money, payment, ending, updates,
choices, tickets, floor-plan, compliance, contractor, maison}-actions.ts`), Finance's costs and books (`lib/finance/{rules, server, bill-check,
queries, money-in, todo-server}.ts`, `app/finance/{po, books, commission}-actions.ts`), the client portal's access (`app/portal/{studio,
household, remind}-actions.ts`, `app/my/[slug]/preview/route.ts`, `lib/portal/{access, ask, queries}.ts`, the Designs tab's invite), the 3D
planner (`lib/planner/policy.ts` — a project's layout; a lead's layout before it is won keeps the lead's rule), every tab loader's flag
(`lib/projects/{schedule, choices, updates, messages, conversation-access, floor-plan, handover, contractors, tickets}.ts`,
`lib/compliance/queries.ts`), the project page's frame and Overview (REG-4984), the listing's handover row, ⌘K / keys / ghosts untouched (no
new control; the boxes are RO's editor). Marketing and Accounting keep their closed areas (the editor rests those cells as before). Cost sight is
untouched (`Viewer.costs` is Who sees costs and margins').

Verified on the production build (crafted calls with each member's own code-signed session — the probe): with nothing customised Michelle (a
Designer on P-2026-001) reads its contracts, opens its handover and a milestone's Mark done; Germaine (a Designer, not on it) is refused in
the rule's own words; James (their Manager) opens its handover. **A role's tick**: unticking "Put a project on hold" (pressed in the editor:
"Saved for every Designer", kept in `role_permissions`) refuses Michelle and Germaine with the tick's words while James still holds and
resumes; Michelle's Stage menu rests On hold with the same words; Undo restores it. "Complete a project's handover", "Start a variation order"
and "Start a project, rename it …" each unticked refuse Michelle and not James; put back, allowed (a VO is made). Ticking "Reverse a confirmed
payment" for Designers lets Michelle reverse one on her own project (and Undo it) and never Germaine on a project she isn't on. **A member's
exception**: "Mark a milestone done", "Put a project on hold" and "Complete a project's handover" each taken from Michelle alone refuse her
("An Owner turned this off for you on Company › Members") while Germaine / James carry on; her exception "posts an update" publishes her
post at once (uncustomised it waits In review) and still wins when every Designer is unticked (Germaine is then refused).

### ro3 — Client payments' record · confirm · reverse become boxes · **built**

His answer: "Yes, in the next round." Card c01b's verbs had landed (PX: `fetchMoneyIn`'s `sends` / `confirms`).

Built: `recordsPayments(viewer, teamIds)` · `confirmsPayments(viewer, confirmerIds, teamIds)` · `reversesPayments(viewer, teamIds)` read their
rows through `onProject` (builtin: the team / Owners / Admins / Accounting · the confirmer Settings › Finance › Client payments names /
Owners / Admins / Accounting · Owners / Admins / Accounting); every payment action passes the project's team and says the tick's words when the
tick refused (`app/projects/payment-actions.ts`: record, its Undo, apply a credit and its Undo, remind · confirm, its Undo, not received and
its Undo · reverse and its Undo). **The page's verbs follow the same answer**: the Payments tab (`fetchPaymentsData` → `viewer.records ·
confirms · reverses`, read by the payments list, the invoice panel and the Needs your attention rows through `fetchMoneyNeeds`), the receipt
page's Reverse (`fetchReceiptDoc` now reads the project's team), Company › Finance › Client payments (`fetchMoneyIn` → Confirm by
`confirms` with the team; **Remind now reads the reminder's own server rule** `recordsPayments` — it read `sends` (`preparesInvoices`), the
same people with nothing customised).

Verified: uncustomised, Michelle's Payments tab and Finance › Client payments offer Confirm (she confirms by default), James (Manager) is refused
a Confirm and Michelle a Reverse, both in the rules' own words; unticking "Confirm a payment" for Designers refuses her Confirm on the server
with the tick's words **and** takes Confirm off her Payments tab (its count drops 4 → 3) and Finance › Client payments (the row reads Open); put
back, it returns; James's exception "confirms payments" lets him confirm the payment on his team's project (and Undo it), Germaine's never
reaches a project she isn't on; taken off, James is refused again.

## 2 · Questions for Vicky (held to the end)

1. **What a tick means on a project-team row.** Read: RO's sketch was `allows(viewer, key, worksOn(…))` — a tick = the row on every project;
   the editor's meaning is "a tick on such a box = does it itself, as an Admin does". Built: **unticked = never; ticked = does it itself, on the
   projects they work on** (Accounting, on no team, every project). So ticking a Designer's "Submits for approval — their own" makes it "Their
   own", never "Yes" on projects they don't see. **Recommendation: keep.** A studio that wants a member on every project gives them Who sees
   leads + the project's members, or the Admin role.
2. **The six books-role rows stay resting** (ro4 as answered) — they now say "The app’s own rule decides this one." as RO's outcome named them
   (they read "Follows who works on the project."). Their gates already read the resolver (`paysCommission` · `issuesCredit` · `runsXero`), so
   they become boxes by adding them to `ROUTED_KEYS` once their pages read the member, not the role. **Recommendation: when a studio asks.**
3. **The Admin's "Ask for more time on a milestone" box is tickable** (the app's rule is "No" — Owners and Admins move the dates). Ticked, an
   Admin may also ask; they still move dates themselves. **Recommendation: keep** (harmless, and the Owner's choice); rest it with "Owners and
   Admins move the dates themselves." if it confuses.
4. **"Ask for another commission rate" reads Yes for Admins and Their team's for Managers, but the server has always asked that the member is on
   the project's team** (`askCommissionRate`: `c.team.includes(viewer.id)`) — a drift from before this round, kept as it was (the uncustomised
   table must not move). **Recommendation: let the table say "Their own" for every role** — a one-word change in Vicky's lane.
5. **Who is told stays who confirms.** A Manager ticked to confirm payments confirms them but isn't rung for each one, and their
   project's "n to confirm" count stays the confirmer's (`confirmersOf`, Settings › Finance › Client payments). **Recommendation: keep** —
   ringing follows the setting that names the confirmer.
6. **The phone's site bar** (Photos · Done · Note · Message) shows while the member may change the project; each press lands where its own
   row's answer holds (the composer, the Mark done sheet, Messages). **Recommendation: keep** — hiding single items changes the bar's layout.
7. **The PO dialog's "Save and send"** reads its wait by role and lets a member whose "Send a purchase order over the limit" is unticked press it
   — the server refuses with the tick's words, and Finance › Costs' own row verb (Send / Submit) already rests. **Recommendation: rest the
   dialog's button too** with the same words (a house Tooltip on a disabled DS Button — his lane, so left).

## 3 · Ledger

| What | Where | Was | Now |
|---|---|---|---|
| 29 project-team rows | Settings › Roles & access (Owners) | resting marks, "Follows who works on the project." | a box per role (Their own · Their team's · Submits … beside it), Undo |
| Record · Confirm · Reverse a client's payment | the same, Client payments | resting marks | boxes |
| Pay commission · credit notes · Xero · See commission · Workload · capacity | the same | rest, "Follows who works on the project." | rest, "The app’s own rule decides this one." |
| A refusal a tick caused | every project-team and payment gate (snackbars, the stage menu's resting rows) | the rule's words ("Only the project’s team …") | "An Owner turned this off for your role in Settings › Roles & access" / "… for you on Company › Members" |
| On hold · Resume · In progress | a project's Stage menu, the Progress card | the change rule | each its own row (hold · change), the tick's words when refused |
| Post an update | Overview › With {client} | the change rule | "Post an update to the client" |
| Needs your attention rows · the header's fallback | a project's Overview / frame | the change rule | each row's own (`NeedFacts.may`, `NextFacts.may`) |
| New ▾ › Variation order (two rows) | Payments tab | "Send a project’s invoice" and not Accounting | "Start a variation order" (`viewer.startsVo`) |
| Complete with items open | the handover sheet | Owners / Admins (`runs`) | its own row (`viewer.anyway`); `runs` = who reviews |
| Remind | Company › Finance › Client payments | "Send a project’s invoice" | "Record a client’s payment" (the server's rule for it) |
| Ask for another rate | Finance › Commission, the project's commission dialog | on the team | on the team, unless the tick takes it away |
| Send / Submit on a PO over the limit | Finance › Costs, a project's Costs | who prepares POs | and "Send a purchase order over the limit …" |
| A project's costs | Finance › Costs, money-out actions | "See a project’s payments" (`seesMoney`) | "See a project’s costs" (`seesCosts`) |

**Every gate routed** (row · rule · its call sites):
- *project-change* — `forChange` (rename, start, start sheet + Undo, dates, value + Undo, contracts, contract folder, link a contract), the
  project's split (`setProjectSplit` + Undo), Maison AI's next-step task (read + add), Edit details' type and scope, the page's `mayChange`
  (Start, dates, value, Getting started, the fallback primary's Start, target end).
- *project-hold* — `putProjectOnHold` · `resumeProject` · `undoHoldChange`; the Stage menu, Progress card, Needs you's hold row, the attention list's Resume.
- *project-client* — `editProjectDetails` with a direct project's client; Edit details' door.
- *project-schedule* — schedule-actions' `forProject` / `forMilestone` default (every schedule action, tasks on milestones, VO work, Save as
  template), `fetchScheduleData` `mayChange` · `mayTemplate`, Needs you's late-work / concern / VO-days rows.
- *project-milestone-done* — `setMilestoneStatus(done)`, its Undo, `withdrawMilestoneDone`, `readMarkDone`, `markMilestoneDone`, `undoMarkDone`,
  `saveMilestone`'s Done; `doneAtOnce`; Needs you's Mark done row.
- *project-schedule-share* — `shareSchedule`, `withdrawShareAsk`, `reopenShareAsk`; `sharesAtOnce`; the Schedule's Share count, Needs you's Share.
- *project-milestone-more* — `askForMoreTime`, `withdrawMoreTime` (`mayAskForTime`).
- *project-update* — updates-actions' `forProject` (every write), `publishesAtOnce`, `fetchProjectUpdates` `mayPost`, With {client}, the week's update row.
- *project-choices* — choices-actions' `forProject`, `fetchChoices` `mayChange`, the declined-choice row.
- *project-vo* — `createVariationOrder`, `forVariation` (every VO action), `createVariationFromUpload`, `draftVariationFromPick`,
  `readVariationDays` · `setVariationDays`, the Payments tab's VO rows.
- *project-handover* — `readHandover`, `completeHandover`, `completesAtOnce`, the listing's and the page's `mayHandover`.
- *project-handover-anyway* — `completesAnyway` (`completeHandover`), the sheet's `anyway`.
- *project-handover-withdraw* — `withdrawHandover`.
- *project-floor-plan* — floor-plan-actions' `forProject`, `fetchFloorPlan` `mayChange`, the marks row.
- *project-tickets* — tickets-actions' `forProject`, `mayTakeTicket` (who may be given one), `fetchProjectTickets` / the studio list / a ticket's
  `mayChange`, New issue's project picker (`blocked`, the tick's words), the "to answer" count, Needs you's issues.
- *project-messages* — `forConversation` `mayWrite` (every message action), `fetchProjectChat` `mayWrite`, the unread row.
- *project-compliance* — compliance-actions' `forProject`, `fetchProjectCompliance` `mayChange`.
- *layout-project* — `layoutChangeBlock` / `layoutShareBlock` for a project's layout.
- *crew-assign* — contractor-actions' `forProject` (assign, update, check, remove, Undo), `crewBoard` `mayAssign`, the crew-gap row; Leader checked's reach.
- *portal-access* — `mayAccessPortal`: invite / resend / withdraw (`app/portal/studio-actions.ts`), the household (`household-actions.ts`), a
  reminder (`remind-actions.ts`), See it as {client} (`/my/<slug>/preview`), the Client access panel and the portal list (`mayAct`), Ask the
  client's state (`lib/portal/ask.ts`), the Designs tab's invite.
- *project-money* — `seesMoney` (56 readers: the Payments tab, `moneyContext`, the schedule's payments, the floor plan's, the start sheet's
  deposit, Duplicate, the closing summary, Finance › Client payments, the books, money visibility of files and events), `forCosts(…, { sees:
  'project-money' })` for commission and credit notes.
- *invoice-send* — `preparesInvoices` (every invoice action, 16 gates), `sendsAtOnce` (send, the start sheet's deposit, Mark done's invoice,
  the handover's fixes, Finance › To do), `approvesInvoices` (approve, send another's, remind the approvers, To do's flags).
- *cost-see* — `seesCosts`: `forCosts` (every PO / bill / expense / bill-check / order-from-quote action, the cost document route), the Costs lists.
- *po-prepare* — `preparesPo` / `recordsPo` (every PO action, Order from the quote, the lists' verbs).
- *po-send* — `sendsBigPo` + `isBigPo` (`submitPo`, `sendPo`), `poWaits`, the lists' Send / Submit (`CostProject.bigPo`).
- *bill-record* — `recordsBill` (bill actions; never the overhead by a tick). *bill-check* — `asksCheck` (Ask for checks).
- *expense-log* — `logsExpense` (unticked, no expense at all — overhead claims too), `expenseWaits`.
- *commission-ask* — `asksCommissionRate` (`askCommissionRate`), the commission dialog's and Finance › Commission's Ask.
- *payment-record · payment-confirm · payment-reverse* — ro3 above.

**Left on purpose:** the six books-role rows (question 2); the client's quote reminders on the Dashboard dock and Maison AI
(`lib/dashboard/dock-queries.ts`, `lib/maison-ai/{remind-actions, answers/dock}.ts`) — a lead's quote, no project row; `worksOn` itself
(the team fact), the payment confirmers' bell and counts (question 5), the site bar (question 6), the PO dialog's button (question 7), the
VO days dialog's `asksPastEnd(role)` (a bare role on the client — RO's "Approve more time …" row; the server reads the member).

## 4 · The guard and the probes

The guard (`guard.mjs diff $U/w11/guard-before.json $U/FC/g.json`): ✓ pages none gone · ✓ server actions none gone · ✓ handles none gone · ✓ keys
none gone · 0 new handles.

`npx tsc --noEmit -p .` clean · `npx eslint app components lib` 0 errors (18 warnings, as before) · `npm run design:lint` ✓ nothing new.

Production build on `$U/FC/build.db` (through the limiter), each probe on a fresh copy of the round's base (`$U/FC/run/base.db`, 0123), through the limiter:

| id | result | note |
|---|---|---|
| **pc-fc** (new) | 63 / 63 | — |
| st-r1 · st-r2 (Settings) | 71/71 · 41/41 | — |
| pm-g | 61/61 | — |
| st-r3 | 32 · 1 fail | not this round: "the Lost log carries the new name" counts Lost logs with "Over budget" and expects exactly 1 — the round's base holds 5 "Budget mismatch" Lost logs (R198's decided-lead history, LD); the rename itself carried them. The probe's count is stale, not the rule — restate it to read "every one" when R198 lands |
| pj-gap-d · pm-f · pj-r1 · pj-r5 · pj-r6 · pj-gap-f2 · pj-gap-c · pj-r2 · pj-gap-b · pm-a (lane 1, :3956) · pm-e · pm-h · uq-r7 · pj-gap-e · pj-gap-i · pj-gap-f1 · pm-b · pm-c · pm-d · ks · pc-px · pc-ro (lane 2, :3955) | still running at hand-back | the two lanes run on through the limiter and write each result to `$U/FC/run/summary.txt` (logs in `$U/FC/run/lanes/<id>/probe.log`); each stops its own server by its port when done |

Nothing restated.

## 5 · Requests

- **Probe line** (`design-source/verify/regression/probes.cjs`): `add('pc-fc', 'pending-calls/verify-pc-fc.cjs', { args: ['$DB', '$L/shots', '$BASE'] })`
- **Shared files** (small hunks, in my region): `components/projects/schedule/project-schedule.tsx` (one line: `asksPastEnd(data.viewer, …)`) —
  FA's ld6 works in the Schedule's milestone panel, a different file; `components/projects/project-frame.tsx` · `stage-menu.tsx` ·
  `overview/{progress,with-client}-card.tsx` · `ending/handover-dialog.tsx` · `money/project-money.tsx` (each a flag read by its row).
- **`FROM-1.0-TO-2.0.md`** (the orchestrator's), under RO's Roles & Permissions line: "1.0's per-project grants (a member assigned to a project
  acts on it) → `onProject` in `lib/projects/policy.ts`: the project's team, through the studio's tick for each Settings › Roles & access row;
  a port maps 1.0's project action slugs to `TEAM_ROWS`."
- **CLAUDE.md Map** (Vicky's): beside RO's line — "the project-team rows read `onProject(viewer, key, teamIds)` (`TEAM_ROWS`, `teamMay`,
  `projectRule`); `mayChangeProject` takes its row's key."

## 6 · Migration / repair

None. The ticks live in RO's tables (`role_permissions` · `member_permission_exceptions`); the base has none, so every rule answers as before.
