# PX — Projects, money and contracts · outcome (the pending calls build, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-PX` (from `d3cb40e5`, uncommitted). Register rows REG-4830…4837 in `reg.md` beside this file.
No migration, no repair, no baseline change. Probe `design-source/verify/pending-calls/verify-pc-px.cjs` (81 / 81); shots banked in
`design-source/verify/pending-calls/px/` (23).

## 1 · Cards

### c01b — Client payments' Send · Confirm · Remind only for who may do them — **built**
- **What**: Company › Finance › Client payments (`components/finance/money-in/money-in-workspace.tsx`) shows each row's verb only to whoever
  may do it, by the project's Payments tab's own rule. `fetchMoneyIn` (`lib/finance/money-in.ts`) reads, once per page, per project:
  `sends` = `preparesInvoices` (= `recordsPayments`: the team, Owners, Admins, Accounting) for **Send** and **Remind**; `confirms` =
  `confirmsPayments` over `confirmersOf` (Settings › Projects › Payments: the designer by default, the Owner, or the named member; plus
  Owners, Admins, Accounting) for **Confirm** — on Invoices and on Client payments, on the desk table, a touch tablet's frozen verb column and
  the phone's cards (one verb function feeds all three). Anyone else sees **Open** (already on every row).
- **Server**: already refused the same people (`SEND_RULE` · `RECORD_RULE` · `CONFIRM_RULE` in `app/projects/money-actions.ts` /
  `payment-actions.ts`) — unchanged.
- **Card's `changed` honoured**: Michelle (Designer) keeps Confirm on Ryan's payment under the default rule; with "Studio owner confirms" her
  row reads Open only; Send/Remind stay hers (she is on the team); Dane keeps Confirm. Reverses R-275 only for who may not do the step;
  C-93 not restored as written.
- **Elsewhere**: the project's own Payments tab already gated its verbs (`viewer.confirms` / `viewer.prepares`) — the rule this follows.
  Finance › To do lists only what waits on the viewer (unchanged).

### c28 — A tax invoice laid out like the studio's accounting package — **built**
- **Settings › Finance › Invoice paper** (`components/projects/money/invoice-paper-settings.tsx`): at the card's top, **Layout: Standard ·
  Like an accounting package** (house Chips), the drawn helper line, **GST line reads** (`{rate}`; blank = "GST 9%") and a switch **The
  company details in capitals** (the card names the switch; its words are mine, flagged). Per entity like the rest of the paper; Owners and
  Admins (the card's existing `canManage` + `setInvoicePaper`'s `runsStudio`). Standard is the default and a paper saved before reads as
  Standard. The live preview and Open larger follow.
- **The paper** (`components/projects/money/invoice-paper.tsx` → `AccountingInvoice`, styles `.acct*` in `invoice-paper.module.css`): 1.0's
  TaxInvoiceLayout (4dac80b9c, read on `origin/deployment/qanvast`) with 2.0's figures — title + logo; Bill to (name, property, phone) and the
  company block (address split by comma, `UEN:`, `GST Reg No:`, email, phone; capitals optional, email as written); the strip Amount due ·
  Due date · Issue date · Invoice number; the accent rule over Description · Quantity · Price · Amount; QR left of Subtotal · GST line ·
  Total · credit notes (row 560) · Less amount paid · Amount due; the bank as one line; header / client note / terms / acceptance / footer and
  the entity footer kept; an accent band at the foot. A Draft prints "Draft tax invoice"; Paid / Credited / Void / Recorded stamps kept.
- **Reaches**: the invoice page, its print / Download PDF (`?print=1`), the client's `/invoice/<token>`, the portal's invoice (every loader
  already hands `layout` to `InvoicePaper`), the settings preview. The invoice page's ghost draws the accounting paper once this browser saw it
  (`invoiceGhostKeys(...).accounting`, REG-708). Phone: the blocks and totals stack (shot `c28-390-invoice`).
- **Not reached (by the card's scope)**: receipts, credit notes and variation orders keep the standard paper; the public `/invoice/<token>`
  and the portal's own loaders draw the standard ghost (they can't know the studio's choice before the page — held question 3).
- **Model**: `InvoicePaperLayout.layout · gstLine · capitals` + `gstLineOf` in `lib/projects/invoices-paper.ts` (settings JSON, no migration).

### c02-r114 — Needs your attention says each late milestone once — **built**
- `lib/projects/needs-you.ts`: `oneRowAMilestone` (the calm build's merge, restored with the restore's buttons) + `NeedRow.also`. An ask for
  more time on a late (or should-have-started) milestone carries the late row's step; a contractor gap on a milestone that should have
  started becomes "Painting should have started Sat 31 Oct" / "No contractor booked yet · was to start Sat 31 Oct" with Add a contractor ·
  Start. A late row is never taken twice.
- `components/projects/overview/needs-card.tsx`: `also` steps are text buttons after the row's verbs (`need-also`) — "Approve · Decline ·
  Mark done" as drawn; on a phone and an upright tablet they fold into the row's ⋮ (the existing Row fold). Ryan's card reads **· 10**, six
  rows then "Show 4 more" (shot `c02-r114-1440`).
- **Dashboard follows**: `lib/dashboard/inbox-queries.ts` (unowned file, a 3-line hunk) puts each `also` step as a door beside the row's verbs
  while there is room (≤ 2), else in its ⋮ — so the merged step is never lost there.

### c10 — A way to the timeline on an upright tablet's Schedule — **built**
- `components/projects/schedule/project-schedule.tsx`: on a touch tablet held upright (`SCHEDULE_UPRIGHT`, `schedule-phone.tsx`) ⋮'s first
  row is **Show as timeline**; on the timeline it reads **Show as rows** (`schedule-show-as`). The timeline is the one held sideways shows
  (Weeks · Months, Today, full screen, legend). The pick is the sideways switch's own key (`om.schedule.view`) — one tablet choice turned
  either way. The Schedule ghost follows (`schedule-ghost.tsx`). Phones, a phone held sideways and the desk unchanged (asserted).
- Note: at 768 the timeline keeps its 360 name column (the sideways timeline's; the resizer narrows it to 180), so the chart window is ≈ 140 px
  until scrolled — the "cramped chart" the card accepted (shot `c10-768-timeline`).

### p1-d7 — Show the critical path on the schedule's timeline — **built**
- `lib/projects/schedule-model.ts` `criticalPath(list)`: slack read by the schedule's own move rule (a milestone starts once every one it waits
  on allows; a Done follower carries nothing); `spare` per milestone, `critical` set, critical `links`. Pure, nothing stored.
- `components/projects/schedule/schedule-timeline.tsx` (`critical` prop) + `project-schedule.tsx`: a **Critical path** chip after Today (house
  Chips toggle, `schedule-critical`), remembered per browser (`om.schedule.critical`, `CRITICAL_KEY`), in full screen too. On: outlined bars
  (`data-critical`), primary critical links, faded others with "{n} days to spare" (`milestone-spare`; none on a Done one), and the legend's
  second line (`schedule-critical-legend`) naming the handover's day. The ghost draws the chip's slot and (when on) the second legend line.
  The rows (phone / upright tablet), Share changes, the client's copy and the portal never show it.
- Verified on Aisha's schedule made as the card drew it (Carpentry beside Electrical, Painting waiting on both): Electrical "7 days to spare"
  (the copy's dates differ from the drawing's lane), Hacking → Masonry → Carpentry → Painting → Cleaning → Handover outlined.

### v1-add-contractor — Add a contractor from Workload › Contractors — **built**
- `components/projects/contractors/contractors-view.tsx`: **+ New contractor** text button before Vendors; with no contractors the empty
  state's filled button is **New contractor**, Open Vendors outlined beside it. Both open the house `VendorDialog` in place with Works on site
  on (`asContractor`, new prop in `components/finance/vendor-dialog.tsx`); Add → `createVendor` → the list refreshes; snackbar "{name} is in
  Finance › Vendors as a contractor". Hidden for Marketing (whom `createVendor` refuses); bank fields only with `seesBank`. Ghost draws the
  new button (`contractors-ghost.tsx`). Phone: the toolbar wraps the button to its own line beside By contractor (shot `v1-add-contractor-390`).

### c33 — Say when the client's number changed after the contract was made — **built**
- `lib/contracts/recipient.ts` (new, pure): `numberChangeOf` · `numberChangeLine` · `numberChangeParts` · `numberUseLabel`.
- `SendContractDialog` (`components/contracts/editor/dialogs.tsx`) takes `numberChange`: "Before it goes" adds the line (new number bold) and
  **Use {new}** (DS Link, inline) which fills the phone box; the line goes once the box holds it. Hosts: the editor's Send and Remind, the
  Preview's Send, the lead's Contracts tab Remind and Tools › Contracts Remind.
- Server: `takeLeadNumber(contractId)` (`app/contracts/actions.ts`) — reads the lead's number itself, refuses a signed contract, the editors'
  role rule, Who sees leads; moves a live bundle's number too. Remind with the new number calls it before `renewSigningLink`, so the live
  link's code moves and the token stays (asserted).
- The details row (desk meta row): the house InfoTip with the line + **Use {new}**; the Contract screen (≤1024): the line under the client
  with the same press. Never on a signed contract or a letter to read.
- `StudioContractRow.leadPhone` added (`lib/contracts/queries.ts`) for Tools › Contracts' reminder.

## 2 · Questions for Vicky (held to the end)
1. **c33 · Send together**: the bundle's own dialog (`components/contracts/send-bundle-dialog.tsx`) doesn't say the number changed yet.
   Recommendation: the same line there, reading the first document's recipient vs the lead. Built: not touched (a separate dialog the card
   doesn't name).
2. **c10 · the timeline's name column held upright**: kept at the sideways timeline's 360 (≈ 140 px of chart at 768). Option: open it at the
   resizer's 180 while upright (≈ 320 px of chart, names cut sooner — W3-04 tried 240–300). Recommendation: keep 360 (names whole), as built.
3. **c28 · the client's ghosts**: `/invoice/<token>` and the portal's invoice loaders still draw the standard paper's ghost for a studio on the
   accounting layout (their loaders can't read the choice before the page). Recommendation: leave it (a quarter-second ghost), or read the
   paper's layout in the loader if he wants it exact.
4. **c28 · the capitals switch's words**: drawn nowhere on the card's picture; built as "The company details in capitals · the name,
   address and numbers on the right; the email stays as written". Recommendation: keep.
5. **c01b · Remind on an invoice with a payment to confirm**: unchanged order — Confirm wins over Remind on such a row (as before).

## 3 · Ledger
| What | Where | Was | Now |
|---|---|---|---|
| Send / Remind / Confirm on a row | Company › Finance › Client payments (Invoices, Client payments; desk, tablet, phone) | every viewer of the list | whoever may do the step; others Open |
| Layout chips + helper | Settings › Finance › Invoice paper, top | — | Standard · Like an accounting package |
| GST line reads + capitals switch | same, under Layout (accounting only) | — | new |
| The accounting-package invoice | invoice page, print, `/invoice/<token>`, portal, settings preview | one paper | the studio's choice (Standard default) |
| Accounting paper ghost | the invoice page's loader / reveal | standard only | follows the remembered layout |
| Late milestone's Mark done / Start | Projects › Overview › Needs your attention; the Dashboard | its own row | a text button in the ask's / gap's row (⋮ on phone / upright, Dashboard ⋮ when 2 verbs are taken) |
| Show as timeline / Show as rows | Projects › Schedule ⋮, touch tablet upright | — | first row |
| Critical path chip + legend line | Projects › Schedule › Timeline toolbar (after Today), full screen | — | new, off by default |
| + New contractor | Projects › Workload › Contractors toolbar, before Vendors | — | new |
| Empty state's buttons | same, no contractors | Open Vendors (filled) | New contractor (filled) · Open Vendors (outlined) |
| Number-changed line + Use {new} | Send for signature / Send a reminder / Send the link again (editor, Preview, lead tab, Tools › Contracts, Contract screen) | — | new |
| Number note + Use {new} | contract editor's meta row (desk); Contract screen under the client (≤1024) | — | new |

## 4 · The guard and the probes
- **Guard** (`guard.mjs diff $U/w10/guard-before.json $U/PX/g.json`): pages none gone · server actions none gone · handles none gone · keys
  none gone · 19 new handles.
- **Static**: `tsc` clean; `eslint` on my folders 0 errors (8 old `no-location-assign` warnings); `design:lint` nothing new.
- **New probe** `pc-px` — 81 / 81, leaves its DB as found (diffed: lead_events · quotes · contracts · vendors · milestones · settings · members
  · leads identical).
- **Area probes** (run.cjs on 3938 through the limiter, each on a fresh copy of the base): **22 of 23 green on the first run** —
  pm-d 33/33 · pm-a 48/48 · pj-r1 108/108 · pj-r5 93/93 · pj-gap-b 72/72 · pj-gap-c 107/107 · pm2-s45b 75/75 · us-sc 104/104 · ks 29/29 ·
  dash-d2 151/151 · dash-d3 179/179 · pm2-s22 110/110 · rp-pk3 131/131 · rp-pk4 132/132 · ct-r1 38/38 · ct-r2 24/24 · ct-r3 30/30 · ct-r4 30/30
  · rc-c1 176/176 · rc-c3 110/110 · ur-fn 57/57 · uq-r8 59/59 — and **pj-r2 87/88** on the first run ("Add milestone: after the last, the
  next weekday after it ends": its fixed 1.5 s wait after Save, with other lanes' probes on the machine); re-run under `run.cjs` on the final
  build **88/88** (and 88/88 alone). Not a change of mine; nothing restated. **23 / 23 green.**
- The final build (after the Amount due rule fix) re-ran `pc-px` 81/81 and pj-r2 88/88.

## 5 · Requests
- `design-source/verify/regression/probes.cjs`:
  `add('pc-px', 'pending-calls/verify-pc-px.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // (the pending calls build 2026-11-03) PX: Client payments' verbs, the accounting-package invoice, one row a milestone, the upright timeline, the critical path, New contractor, the changed number`
- **Unowned files I touched with small hunks** (no package owns them in brief10; for the landing's merge):
  - `lib/dashboard/inbox-queries.ts` (c02-r114 — the merged step as a Dashboard door, 3 lines before `out.push(row({`);
  - `components/leads/contracts/lead-contracts.tsx` (c33 — the lead's Contracts tab Remind: `remindNumber`, `numberChange`, the move).
- `FROM-1.0-TO-2.0.md` (the orchestrator's): Finance › invoice template "Tax invoice layout" (1.0 4dac80b9c) → Settings › Finance › Invoice
  paper › Layout: Like an accounting package; 1.0's Contractor Dashboard "Add contractor" (0fdf14e28) → Projects › Workload › Contractors ›
  New contractor; 1.0's "This link is tied to {old}" (3ba78f542) → the send / reminder's "Before it goes" line and Use {new}.

## 6 · Migration / repair
None. Columns: none. The paper settings' JSON (`settings.invoice_paper`) gains `layout` · `gstLine` · `capitals` per paper (studio + entities).
