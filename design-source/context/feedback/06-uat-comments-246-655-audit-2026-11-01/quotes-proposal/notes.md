# QD: the evidence behind the proposal page (2026-11-01)

**The page:** `quotes-proposal.html`, beside this file. It is self-contained (the screenshots are embedded) and opens from disk.

**Screenshots of today** are in `shots/`:
- Taken from the QD worktree (main @ 921dbd8a), built through `heavy.sh` with `DATABASE_URL=…/QD/build.db`.
- Served by `next start -p 3651` on `shoot.db`, a copy of `lane.db`. The server is stopped.
- `shoot.db` was changed for the shots only (`lane.db` was not touched):
  - OM-10006 was set to Sent for Approval by Sarah;
  - a build-up stand-in sub-section, "Master wardrobe, 8 ft (build-up)", was added on OM-10001, and OM-10001's columns were reset;
  - Sarah got a typed signature;
  - OM-10007 was revised to v2 through the app, with three line changes made in SQL.

**1.0's code was read only with `git show` / `git log` / `git grep`.**
- The studios' deployment branches are `origin/deployment/qanvast` and `origin/deployment/plg`.
- **Urban Home's own 1.0 lives on `origin/port/urbanhome-ready-2026-10-15`** (head e69432346, 2026-10-22). It is the only branch that holds E1/E0, the areas key, sub-lines and the Excel-parity columns. None of these are on the deployment branches.
- Three read-only researchers each read one slice. Their reports are summarised per item below, with the commits they cite.

---

## 1 · E0 / E1 grades

**Rows read in full (sheet + verdict):**
- 412 (UH, Blocker; 2nd UAT: "Fixed now but UX issues")
- 614 (UH)
- 615 (UH)
- 499 (UH; 2nd UAT: "Couldn't find a way to switch these on")
- 590 (internal note)
- 513 (UH; Resolution: "Add E0 cost column")
- 580 (UH, the E0/E1 part)
- Related: 589 (the dash at 0), 413 (optional items), 550 (Style ID optional)
- Owner note Q-N5

**His note:** "it's not the same [as Optional] … two different grades added to the clients."

**2.0 today:**
- `lib/db/schema.ts:728-756`: one `qty`, one `cost_minor` / `markup_minor` per line; `optional` (REG-492); `client_choice` (REG-626).
- `lib/quotes/math.ts`: `quoteTotals`, one total.
- `app/quotes/actions.ts:334-353`: `confirmQuoteOnline` stores the client's optional ticks, but they never change the total.
- `lib/quotes/confirm-data.ts:62-63`.
- `lib/quotes/contract-value.ts`: `contractBaseOf`, the signed total.
- Shots: `01-optional-preview-1440.png`, `01-confirm-optional-390.png`.

**1.0 (UH branch):**

| Commit | Date | What it did |
|---|---|---|
| c49cd85df | 2026-10-16 | Migration 501: `quotes.price_options` JSONB (on/off + labels), `quote_line_items.alt_unit_price` (E0 sell only, no own cost), `quote_signature_requests.chosen_option_key`. |
| f32987f83 | 2026-10-19 | Migration 502: `qty_text`, `opt_price_1`; "price 2" aliased onto `alt_unit_price`. |
| e88a0af55 | 2026-10-19 | Migration 504: `opt_price_2` decoupled; "Add E0 cost column". |
| 395f25f92 | 2026-10-21 | Payments `optionColumns` / `paidFirst`. |
| ccb128cbb | 2026-10-21 | The one "Optional columns" switch. |

- Files: `src/lib/quote-options.ts`, `src/lib/quote-calc.ts` (`computeQuoteTotalsByOption`), `src/components/leads/quote-price-options-panel.tsx`, `alt-price-cell.tsx`, `src/components/leads/quote-canva/blocks/pricing-table.tsx`, `payment-milestones.tsx`, `src/lib/signing/price-option-signing.ts`, `/api/sign/[token]/option-totals`, `src/lib/quotes/resolve-signed-total.ts`.
- E0 sits on every line and every section header (`columnLabelsInBand`). It has no cost or margin of its own, and the internal columns are pinned to E1.
- The client must pick an option on /sign. The signed copy and the project follow the pick.
- Gaps: bundles, variation orders and hand-confirmed quotes fall back to E1.
- Row 614 (Carpentry only), 589 and 615 were never built.

**What made it complex:**
- three overlapping "option" ideas (optional items, Optional qty/price 1/price 2, E1/E0), with price 2 sharing E0's storage until 504;
- two studio flags set in the database;
- many per-quote switches;
- E0 on every header.

---

## 2 · The home's areas key

**Rows:**
- 500 (UH, Blocker; 2nd UAT bugs and questions)
- 588
- 572 (his note: "we need to think and ideate on this, what's your recommendation?")
- 577 (Resolution: hide Wall / Floor, delete custom)
- 644
- Owner note Q-N6

**His decision:** on the lead, edited from "Home & areas" beside General info. A line's qty points at an area and follows it.

**2.0 today:**
- No areas store.
- `lib/db/schema.ts:236` `leads.area_sqft` is one figure for the home.
- `quote_items.room` (`:734`) plus View by › Room (`lib/quotes/items-model.ts` `ITEM_VIEWS`).
- `lib/quotes/arith.ts`: "=" arithmetic keeps only the result.
- `components/quotes/editor/general-info.tsx`; the sections in `lib/quotes/sections.ts`.
- Shot: `02-general-info-1440.png`.

**1.0 (UH branch):**

| Commit | What it did |
|---|---|
| f32987f83 | Migration 502: `quotes.area_key`, `quote_line_items.area_refs`. |
| e88a0af55 | Areas by kind, with both units; cost / sell formulas. |
| ccb128cbb | Fields lose focus on every key; alignment; mm²; the Qty-cell ruler ("nobody found it"). |
| 0393cec56 | Moved back to the left panel; hide vs delete. |

- Files: `src/components/leads/quote-areas-panel.tsx`, `qty-areas-trigger.tsx`, `qty-from-areas-field.tsx`, `area-expr-field.tsx`, `src/components/accounts/price-book-item-editor.tsx`, `src/lib/quote-formulas.ts` (`SQM_TO_SQFT` 10.764), `src/lib/quote-internal-columns.ts` (`areaQtyUpdates`).
- The ruler opens the whole add / edit item drawer. Inside it: tick rooms, pick a measure and a unit. The formula fields take slugs (`=area.living_room.wall.sqft * 12`).
- The qty stays live; the formulas go stale.
- "Floor" means both a measure and a level.

---

## 3 · Build-ups

**Rows:**
- 510 (UH; the component columns + GST rule)
- 643
- 419 (the qty bug)
- 600
- 565 (revision marks)
- Related: 599 (profit wrong when CP = SP), 507 / 576 (the client's Cost column)
- Owner note Q-N3

**2.0 today:**
- No build-up.
- The stand-in is a sub-section "Print as one line" (REG-585, `quote_items.print_one_line` `schema.ts:748`; `lib/templates/item-sections.ts:64-80`). It shows as a section band with no qty or unit.
- Shot: `03-buildup-today-1440.png` (made on the copy).

**1.0:**
- `quote_line_items.components` JSONB (migration 282 → 491, 479480a5e on 2026-08-19).
- The Layers icon opens `src/components/leads/build-up-drawer.tsx`: 12 columns, GST at three levels (part → item → section).
- `src/lib/quote-calc.ts` `deriveBuildUpRollup`: a build-up is the LINE TOTAL and the parent's qty is display only (d08175e87, after row 419).

| Commit | What it fixed |
|---|---|
| f32987f83 | Columns. |
| e88a0af55 | GST included. |
| 0f705eb65 | Cents. |
| ccb128cbb | "Follow item" words. |
| 0393cec56 | Revision marks (row 565). |

- Row 600 and "the same workspace" (643) were never done.

---

## 4 · Sub-lines

**Rows:**
- 511 (UH; 2nd UAT: a button at the far right not on hover, left-aligned, totals rule)
- 281 (Dyel, a 1.0 bug)
- 571 (bold per line, italic per document)
- Owner note Q-N4

**2.0 today:**
- Sections nest (REG-558).
- A line can be "No number" (`no_number`).
- A line can't hold lines (`quote_items.kind` is item | group, `schema.ts:720`).
- The row's leading + is visible at rest and opens Add Item (REG-2525).

**1.0:**
- Migration 502: `parent_item_id`, `is_subline`, `name_format`. Files: `src/lib/quote-subline.ts`, `quote-subline-ops.ts`, `src/components/leads/subline-ui.tsx`.
- "Sub-line" meant three things:
  - Flo's red warning line;
  - Dyel's unnumbered rows (0007c7a48, 2026-07-17, deployment/qanvast);
  - UH's parent / child rows.
- The totals rule flipped: first counted in the parent, then not (ccb128cbb "client decision 2026-10-18").
- e432c7b21: the "(reference)" footer.
- 0393cec56: italic became a document-level switch.
- The editor indents sub-lines and the PDF doesn't.

---

## 5 · Revision marks

**Rows:**
- 526 (Style ID; Resolution blue #0070C0)
- 564 (UH; Resolution "Option 2")
- 570 (UH; filter not built)
- 617 (UH)
- 563 (bug, QP1's)
- 616 (built)
- Owner notes Q-N7, Q-B1

**His decision:**
- one setting per template: words / R-numbers in the # column with dates at the top / one ink;
- the workspace's revision column with an All / R1 / R2 filter;
- the type colours.

**2.0 today:**
- `components/templates/render/slices.tsx:207-223` (marks), `:395-410` (the "Changes by version" key), `:341` (numbering);
- `lib/templates/client-view.ts:23-42` (`changes`, `changesSince`);
- `lib/quotes/diff.ts`;
- `components/quotes/editor/items/line-change.ts` (the grid's tag, since the last version only);
- `lib/templates/model.ts:29-31` (the kit's six colours: ink · grey · accent · light · band · red; **no green**).
- Shots: `05-preview-revision-1440.png` (the struck line, the NEW tag, the struck old figure beside the new; it also shows every line numbered "1" in that template), `05-workspace-revision-1440.png` ("CHANGED SINCE V1" / "NEW SINCE V1" in the name cell).

**1.0:**
- deployment/qanvast has Samarth's system: `docs/features/quote-revisions/spec.md`, migration 427, `src/lib/quotes/revision.ts`. Fixes: 0bf5ccf99, dde65370e, 4d60a8e77, e8dafc28f, d7a38154c.
- Style ID's blue knob: 08f177ccb.
- The UH branch has its own system: migration 495; `src/lib/quote-revision-marks.ts`, `quote-revision-colors.ts`, `src/components/leads/revision-badges.tsx`.
  - Op 2 (0393cec56): colours per revision, boxed badges, a key box, a left bar.
  - Fixes: 671577aa7, 79e88eaa9, 2ec5e8572, a545a4932.
- The All / R1 / R2 filter was never built.

---

## 6 · The internal workspace versus the client's columns

**Rows:**
- 498, 575, 509, 568, 593, 574, 502, 609 (UH)
- 349 (Spaces; Resolution: "add cost")
- 613 (UH)
- Context: 507, 576, 645
- Owner notes Q-N1, Q-N2, Q-B3, Q-B4, Q-G1, Q-0

**2.0 today:**
- `lib/quotes/items-model.ts:49-61` (`COLUMN_KEYS`, `COST_COLUMNS`, `DEFAULT_COLUMNS`);
- `components/quotes/editor/items/items-table.tsx:632, 644`: the eye on client heads and "Internal — never printed" as a title and a note only;
- `components/quotes/editor/items/item-row.tsx:207-214`: Markup is an amount, with its % beside it read-only; a cost edit keeps the S$, so the % drifts;
- `set-value-dialog.tsx:15`: Markup (%) only through the bulk bar;
- `lib/quotes/cost-sight.ts` (`Viewer.costs`);
- vendors `charges_gst` (Finance › Vendors);
- `lib/settings/types.ts:149` `parseTrades`: trades are names only, with no default markup.
- Shots: `06-workspace-items-1440.png`, `06-items-cards-390.png`.

**1.0 (UH):**
- `excel_parity`: `quotes.column_layout` client / internal slots, `category_meta`, `qtyText`, `src/lib/quote-internal-columns.ts` `internalFigures` (PROFIT = total sell − cost before GST), `quote-highlight.ts` (mauve #E6D3F0).
- The grey went invisible twice (2ec5e8572, 5a37bd327); 4168e4c9f made cost per unit editable; ccb128cbb put the columns in the sheet's order.
- Markup per vendor only (`vendor-markup-dialog.tsx`); per category on no branch.
- Spaces' "add cost" is 05b75d37d; Dyel's markup model is de4d797e4.

---

## 7 · Peer approval and the checks at send

**Rows:**
- 618 (UH)
- 651 (UH, duplicate)
- Owner note Q-B5

**His decision:**
- keep "approval";
- build who checks it (the other member, picked with three or more, a self-check with a warning when alone, logged) and what is checked.

**2.0 today:**
- `lib/settings/types.ts:43-60, 173-177` (`QUOTE_APPROVALS`, `approves`, `backupApproverId`);
- `lib/notifications/approvers.ts` (Owners + Admins + backup);
- `app/quotes/actions.ts:166-175` (an approver's Send approves; the bell);
- `components/quotes/editor/quote-bars.tsx` `ApprovalBar`;
- `lib/templates/readiness.ts:23-41`: no check for an empty price, cost = sell or margin.
- Shots: `07-approval-bar-1440.png` (OM-10006, Harpreet Kaur's lead, members Alex + Sarah), `07-settings-approval-1440.png`.

**1.0:**
- `src/app/api/quotes/[id]/transition/route.ts`, `src/lib/access-control.ts` `resolveQuoteSubmitDecision`;
- Dyel's gate: 5f1517cf9, `src/lib/quotes/approval-routing.ts`;
- the "n need pricing" chip: `quote-digitizer-dialog.tsx` `zeroPriceItemIds`. Lump sums count as unpriced on UH; deployment/qanvast fixed it in 9fd4d5024 and 2727a12ec;
- `quote-margin-panel.tsx` (<15%).
- No "Verify" wording and no peer routing anywhere.

---

## 8 · The signing order and the entity's stamp

**Rows:**
- 621 (UH)
- 623 (UH)
- Related: 622 (size, QP2), 636 (Dyel entities, built), 620 (QS2 / QP2)

**2.0 today:**
- `components/templates/render/canvas.tsx:21-36` `SignatureMark`: the member's mark prints whenever the paper is drawn; the stamp is `brand.stamp`, else a drawn stamp from `docLetterhead`;
- `lib/templates/model.ts:72-87` `IssuingEntity` (no stamp), `:143` the brand kit's one stamp;
- `lib/quotes/signature.ts` `appliedSignatureOf` (consent);
- `lib/contracts/snapshot.ts` / `queries.ts` (`studioSignature` snapshotted at signing).
- Shots: `08-signature-before-client-1440.png` (OM-10008: Sarah Lim's mark printed, the owner's line empty), `08-sign-page-signed-390.png`, `08-company-entities-1440.png`.

**1.0:**
- `src/lib/quote-signatures/apply-on-approval.ts` `bakePreparedBySignature` (07c47fc41) bakes the preparer's signature at the first finalize. Fixes: 06aa1224d, 22d2f56db, f1eab5874, ad2670371, e78a58107, 8463f4ff3.
- Cove's static stamp: 7cb9da65d.
- `brandKit.stampPath` is unused.
- UH's frozen sent PDF: bc7eba0e5, `signed-quote-pdf.ts`.
- `docs/prd/11-quote-signing.md`.
- No countersign step and no per-entity stamp on any branch.

---

## The drawings' figures (checked 2026-11-01, after the coordinator's note)

Every drawing follows 2.0's own rules:
- **Lines** show Cost and Markup **per unit**. Unit price = cost + markup. Total = qty × unit price. Markup % = markup ÷ cost. (`item-row.tsx:208-218`, `lib/quotes/math.ts` `markupPct`)
- **Section rows** show sums of qty × cost, qty × markup and qty × unit price, and their Unit price cell shows the sum (`groupTotals`, `math.ts:185-198`).
- **Margin / Profit %** = profit ÷ price (`quoteTotals` `marginPct`).
- **GST** is 9% of the subtotal.
- **Payment stages** are each that total × its share, with the last stage taking the cents left over (`lib/quotes/payments.ts` `paymentAmounts`). So each grade's column adds up to its grand total.
- **Revision figures** use OM-10007's real lines from `lane.db`:
  - countertop 28 ft run × 200;
  - removed carpentry 48 ft run × 250;
  - wardrobe 25 ft run × 340;
  - tiles 582 → 586 sqft × 12;
  - screeding 647 sqft × 3.50.
- **Item 8** uses OM-10004 as recorded: Ryan D'Souza, signed 12 Aug 2026, 2:30 pm, S$77,900.12, prepared by Michelle.
