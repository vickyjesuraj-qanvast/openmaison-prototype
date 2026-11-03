# 1.0 since 15 Oct — reader A (2026-11-03)

**What this is.** A read-only sweep of four 1.0 branches for commits made since 15 Oct 2026, each judged against 2.0 as it stands on `main`
at `a430421d` (Cut 2). Shape and statuses follow the previous sweep, `../30-pending-modules-build-2026-10-11/s42/sweep-newer-branches-2026-10-15.md`.
1.0 (`/Users/vicky/Documents/GitHub/qanvast-id-tool`) was read through git only (`git log`, `git show`, `git grep`). Nothing was checked out,
and no code changed in either repo. Reader B covers `deployment/qanvast`, `deployment/plg`, `port/idl-pricebook-2026-10-26`, `quotes/port` and the
rest.

**Summary.** The four branches hold **68 commits** (Urban Home 56, Spaces Studio 6, Style ID 3, Dyel 3), read as **85 jobs** (one commit can
hold several). Results:

| Status | Jobs |
|---|---|
| Built | 53 |
| Built in another form | 7 |
| Decided | 5 |
| Gap | 8 |
| Studio data/setup | 2 |
| Excluded | 10 |

There are **9 gaps** in § Gaps: the 8 Gap rows, plus one shortfall inside a "Built in another form" row (Save as template).

Most of this was already in 2.0. The studios' UAT round of 1–3 Nov (rows 246–655, `../../feedback/06-uat-comments-246-655-audit-2026-11-01/`) read
these same branches while building. Its packages cite 23 of these commits by hash: QP1, R5, R6, R7, B34, B2 and C, and the proposal's
`notes.md`. What is left falls into four groups:
- Dyel's approval gate (approval by each designer's manager, and no Download or print until approved);
- three things Urban Home got in 1.0 that 2.0 lacks (styled Excel files, an accounting-style tax invoice, a trade's formatted description);
- performance at 1.0's real volumes;
- a few small edges.

**Status words.** Built (2.0 does the job; its home is named) · Built in another form (the job done another way, said in the row) · Decided (a
recorded call not to; cited) · Gap (2.0 lacks it and a studio would meet it) · Studio data/setup (the studio's own words or settings, which 2.0
can already hold) · Excluded (Platform admin, infrastructure, tests, auth plumbing, or a bug only 1.0 had).

**Row numbers.** A row number means a row of the UAT sheet as 2.0 exported it on 1 Nov (`uat-comments-rows-246-655.csv`), with its verdict in
`verdicts.json`. 1.0's commits number some rows differently, so every row was matched by its content:
- Style ID's rows 519–549 and Urban Home's 372–397 and 454–518 match 2.0's numbers.
- From 21 Oct, **1.0's Urban Home rows 544–569 are 2.0's 562–587**. Style ID's rows were inserted above them. QP1's outcome says the same of
  "tracker 568 / 569".
- The 16 Oct commits drift further: 1.0's 401 is 2.0's 425, 411 is 429, and 446 is 454.
- "Spaces R2 rows 1–5" are 2.0's 346–350.

**Overlap with `deployment/qanvast`.**
- All 6 Spaces commits and all 3 Dyel commits are on `deployment/qanvast` too. Reader B may meet them there.
- Style ID's 3 commits are only on `port/styleid-uat-2026-10-26`.
- Urban Home's 56 commits are only on `port/urbanhome-ready-2026-10-15`. 24 of them (15–16 Oct) are also on `urbanhomedemo` (now at
  `fa8cbd7fd`), which the previous sweep read only up to `f9571cf60`.

---

## 1 · `origin/dyel/quote-approval-gate`: 3 commits, also on `deployment/qanvast`

| 1.0 commit(s) | The job | UAT row | 2.0 |
|---|---|---|---|
| 5f1517cf9 | **The approver is the designer's manager.** The approvals follow a per-studio map of who approves whom (matched by member id, then by name). Anyone unmapped, or whose manager is inactive, falls back to the Owners. The server refuses anyone but the routed approver (`NOT_ROUTED_APPROVER`). Only Dyel has it switched on. | Dyel row 27 (before 2.0's 246–655 range) | **Gap → G-1.** 2.0's *Who approves* offers *Owners and Admins* or *Another member on the lead* (`lib/quotes/approval-route.ts`, `quote_rules.approver`; R7, REG-3840…). R7 read this commit and built peer routing instead (`.claude/calm-build/uq/R7/outcome.md` §1). A member's manager is already on record (`members.manager_id`, REG-601), but nothing routes an approval to them. |
| 5f1517cf9 | **No Download PDF, print or pop-out preview of a quote until it is approved.** The lead, quote and project download routes answer 403 (`QUOTE_NOT_APPROVED`). The controls are disabled with "Needs approval from J…". Revising an approved quote takes it back to Draft, so it needs approval again. | row 27 | **Gap → G-2.** In 2.0 only sending and the client's link wait for approval (REG-624; the previous sweep read INV-184 as "built in another form" this way). Download PDF is open at every status: the Preview's bar (`components/quotes/preview/quote-preview.tsx:470`), the editor header, and the lists' *Download as PDF / Excel* (REG-3722 · 3723). |
| d7a38154c · 3269eabc1 | Quote saves failed with a 500 on databases without migration 427; a test mock | — | **Excluded.** A 1.0 bug and a test. |

---

## 2 · `origin/port/spaces-studio-2026-10-22`: 6 commits after `52b536355`, all also on `deployment/qanvast`

| 1.0 commit(s) | The job | UAT row | 2.0 |
|---|---|---|---|
| 88f92d94a | The payment terms marked (a) (b); the mark in its own narrow column; the share printed once when the stage's name already carries it ("auto"), or not at all | 354 · 355 | **Built.** *Milestones are marked* has (a) · (b) · (c), and *The percentage* is *Before the words · In its own column · Not printed* (REG-2314; `lib/templates/model.ts` PaymentsBlock `parens` · `pctAt`). 2.0 has no separate mark column and no "auto" choice. *Not printed* covers Spaces, whose stage names carry the %. |
| 88f92d94a | The letterhead (logo and contact details) listed under Header in the layout panel | 356 | **Built.** The header canvas holds the logo and studio lines (`components/templates/editor/structure-pane.tsx`). |
| 88f92d94a | Optional items shown read-only on the signing page ("Not included in your total. Let your designer know…") | 357 | **Built.** Settings › Quotes & pricing › *Clients may pick optional items on the confirmation link*. When it is off, the lines read "Ask {designer} to add it" (REG-2300). |
| 3dc37f33a | With section-only numbering, keep the # column as a blank gutter | 353 | **Excluded.** A 1.0 bug; 2.0 prints names in their own cells. |
| 3dc37f33a | Qty and Unit in one cell, with each column's alignment; a rule above the totals as a choice | 364 · 362 · 363 | **Built.** The *Qty · Unit* column (`components/templates/render/slices.tsx` `qtyUnit`) takes its column's alignment; the totals' rules are the Totals look. |
| 05b75d37d | S$0 kept as a sell price and as a cost; the cost edited in the row; an uncosted line's markup cell offers "add cost"; the Unit menu lists every unit | Spaces R2 1–5 = 346–350 | **Built.** S$0 is a price and a cost (REG-2346). The Cost cell edits in place (REG-417). The Markup cell takes 33%, ×1.33 or an S$ amount (REG-3878…3882; R6 cites this commit). The Unit menu lists every unit (REG-2375). |
| ef6e9955f | The combined cell prints a unit that already carries its count ("1 Lot") as it is, never "1 1 Lot" | 364 (Spaces' data) | **Studio data/setup.** A port note: 2.0 prints "{qty} {unit}" (`slices.tsx:504`). Spaces' 59 Price book rows and 216 quote lines with units like "1 Lot" should port as qty 1 and unit "Lot". |
| e99792f69 | Save as template keeps the quote's layout (header band, columns, settings) | — | **Built in another form.** A 2.0 quote prints through its template. Save as template copies that design at the quote's pinned version, with the defaults, text and sections (`app/company/templates-actions.ts:357`; REG-538, REG-582). **Lacks:** the quote's own *What your client sees* choices (for example, Unit price hidden) are not folded into the new template → **G-7**. |
| 1daa6c17e | Ask before a template replaces the layout the lead's other quotes share | — | **Built in another form.** 1.0's layout covers the whole lead. In 2.0 a template change touches only that one quote (`setQuoteTemplate` updates its own row). |

---

## 3 · `origin/port/styleid-uat-2026-10-26`: its 3 own commits

The branch also carries the 9 commits of §1 and §2 (it forks from `deployment/qanvast` at `d1796448d`). They are counted once, above. QP1 read
both of these commits (`.claude/calm-build/uq/QP1/outcome.md`).

| 1.0 commit(s) | The job | UAT row | 2.0 |
|---|---|---|---|
| 08f177ccb | The quote printed by area, with work types under each area; a section with no area gets a plain heading in its place | 519 | **Built.** REG-3604 (lines in no room head their own trade plainly, in place). |
| 08f177ccb | A Summary page: one row per section, then the Grand Total | 520 | **Built.** The Summary block (REG-3607). |
| 08f177ccb | Package lines: the scope first, then "Total X Works Cost:" with a boxed amount | 521 | **Built.** Print as › *A package* (REG-3760…3762). |
| 08f177ccb | The studio's own quote reference, SQ/RES/{YY}{MM}{SEQ:3} with an R{n} revision suffix | 522 | **Built.** The numbering pattern (REG-3680 · 3681), R1 names (REG-3788), RES / COMM from the property type (LC). |
| 08f177ccb | The long date, "08 March 2026", in `{quote_date}` | 523 | **Built.** |
| 08f177ccb | Column headings underlined, a heading in its own column's colour, a note under the headings | 524 | **Built.** REG-3610. |
| 08f177ccb | Qty and unit printed in a colour | 525 | **Built.** |
| 08f177ccb | A revision's "coloured text" mode: only what changed, in one ink | 526 | **Built.** *Mark changes as: One colour* (REG-3780 · 3783). |
| 08f177ccb | The Grand Total as a black bar | 529 | **Built.** *Grand total sits* (REG-3608). |
| 08f177ccb | The "Optional Works S$X" line as a switch | 530 | **Built.** |
| 08f177ccb | Option headings ("OPTION 1 (…)"): a centred, underlined heading with no qty or price | 532 | **Built.** A sub-section heading (REG-558); centred and underlined are text-style choices. |
| 08f177ccb | The studio's own list of units | 533 | **Built.** Settings › Quotes & pricing › Units (REG-2375). |
| 08f177ccb | `{client_ic_masked}`, `{prepared_by_title}`, the designer taken from the lead's member, an italic heading on the signature footer | 537 · 538 | **Built.** `{nric}` prints masked (REG-3646); `{prepared_by_role}`; *Prepared by* reads the preparer or the lead's members (REG-618); text styles. |
| 08f177ccb | "(cont'd)" headings repeated on continuation pages | 540 | **Built.** REG-3611. |
| fcad77e01 | A description that starts with the item's name no longer prints the name twice | 547 | **Built in another form.** 2.0 keeps the name and the description apart, and Upload a quote stores them apart too (verdict 547). A port note: 1.0 lines whose description repeats the name. |
| a5ef2dea8 | A blank page before the T&Cs | 548 | **Excluded.** 1.0's PDF engine (verdict 548). |
| a5ef2dea8 | **Spec words bolded automatically** in plain descriptions: CU/FCU models, JOTUN / NIPPON, tile sizes, "Up to $X psf" (`style.boldSpecs`) | 544 (marked a duplicate of 531) | **Gap → G-8.** 2.0 bolds only by hand, and Price book items keep their own bold. The verdict noted a call to make: a rule, or the Price book carrying the bold. |
| a5ef2dea8 | An "OPTION n (…)" line lifted out of the description into a heading | 545 | **Built in another form.** In 2.0 an option heading is a sub-section of its own, never text in a description. A port note: 1.0 lines that hold such text. |
| a5ef2dea8 | Area headings in capitals; a sub-section named like its section prints once | 546 | **Built.** REG-3605 · 3606 (REG-3605 cites this commit). |
| a5ef2dea8 | The area-first print keeps the quote's section order | 549 | **Built.** Grouped prints follow the grid's order (`lib/templates/item-sections.ts`). |

---

## 4 · `origin/port/urbanhome-ready-2026-10-15`: 56 commits after `f9571cf60`

Urban Home's demo-and-UAT branch: 2.0's screens layered on 1.0, white-label mechanics, and Urban Home's tracker rows. Most of its batch commits
are rows 2.0 judged in `verdicts.json` and then built in Cut 1 and Cut 2. Those rows are marked "since built" below with the package or REG.

| 1.0 commit(s) | The job | UAT row | 2.0 |
|---|---|---|---|
| 671577aa7 | The revise route crashed on old rows without a revision number | — | **Excluded.** A 1.0 bug. |
| 9c90d7e7f | Urban Home's logos and favicon, the branded public Hangouts page, `/uae-get-started` redirects | — | **Excluded.** White-label and deployment. |
| d69b00afc · fb643bd93 · 4b431b901 | Qanvast sign-in (QB one-time code, first sign-in sets up the account), Qanvast lead sync, the Marketplace proxy, a list of local test phones, sign-in hardening | — | **Excluded.** Integration and auth plumbing. 2.0 keeps the seams: the sign-in provider, `qanvast` and `feeds` in `lib/services/registry.ts`. |
| d69b00afc | Plan and credits hidden for a white-labelled studio | 450 | **Decided.** Vicky marked the white-label theme and row 450 *Skip* (`decisions-2026-11-01.md`). 2.0 can turn the Pro locks off with `PLAN_GATING_DISABLED=1` (S19). |
| 74ce86282 · 9782c4106 · 36ea02b22 (tokens) · f4669af38 · f1764eb0c · 6f17e4523 · fa8cbd7fd · 6264536cb · 2808bcb58 · 9202d9c33 · 79e88eaa9 · 97345552e | Bugs only 1.0 had: dead links and controls, undefined CSS tokens, the icon guard, sign-out throwing, the floor plan stretching, popovers in stacked modals, the comments drawer under the grid, a wrong column in the preview's lead lookup, the revision-approval 500, re-rendering stored PDFs | 444 · 449 · 562 · 573 | **Excluded.** |
| fb643bd93 | The logo card on every public share page (sign, renders, pay) | — | **Built.** The studio's card on every client link (`app/card/[kind]/[key]`, REG-1682). |
| 36ea02b22 · a525c9bd4 | The Xero setup panel with numbered steps | 471 | **Built.** Company › Integrations › Xero (simulated, F2; row 471 built). |
| 36e513dbc | **Styled Excel exports** (leads, tasks, the quote): a title band, a bold header row, frozen and filtered heads, column widths, print setup; the quote's sheet with number formats, bold section sub-totals and a highlighted grand total | — | **Gap → G-3.** 2.0 writes a bare XLSX in which every cell is text, money included (`lib/leads/export.ts:141`). One writer serves the leads, tasks and quote exports and the lists' *Download as Excel* (REG-478, REG-3723). |
| 4dac80b9c | Urban Home's House Style and T&Cs taken from their workbook | 374 · 375 · 403 · 404 · 477 · 489 | **Studio data/setup.** These are in the held list's §3 (Urban Home's setup rows). |
| 4dac80b9c | **A "Tax Invoice" layout like Xero's**, opt-in: title top left and logo top right, a strip of Amount due · Due date · Issue date · Invoice number, "Draft Tax Invoice" on a draft, the GST line in the studio's words ("Total Local supply of goods and services 9%"), "Less amount paid", the entity's PayNow QR, an accent bar at the foot | 457 | **Gap → G-4.** 2.0's invoice paper is one layout with switches: header and footer text, terms, bank, balance, accent, acceptance (`lib/projects/invoices-paper.ts`, `components/projects/money/invoice-paper.tsx`). Row 457 was marked *ask the studio* (decisions item 10). 1.0's build is now a concrete answer to show them. |
| 4dac80b9c · d1b44d2ee · 39c0ff431 · 79e88eaa9 | A payment stage prints its own words, never a trigger code like `contract_signed` | 444 | **Built.** 2.0's milestones carry only names (verdict 444: 1.0 only). |
| 43c120f0d | Send for signature from the quote editor, the Quotes tab and the Contracts tab (the link, a WhatsApp draft, Send again, the signed copy) | 378 | **Built.** The quote's one *Send ▾* (`components/quotes/send/*`) and the contract's *Send* / *Remind* / *Download signed copy* (REG-534; Contracts on the move Q-07). |
| 43c120f0d | Contacted and Met save only on Save, and a failed save keeps the form | — | **Built.** A refused move never closes the window (Leads on the move, L2, REG-2671…2686). |
| 43c120f0d | A contact log's screenshots attached to the lead's Files | — | **Built.** A step's uploads are the lead's files (S05, `use-file-upload.tsx`; `components/leads/move-stage/panels.tsx:206`); LA reads them. |
| 43c120f0d | The Assign popover's layout and its "Member assigned" toast; every "Coming soon" control wired or removed | 367 | **Built.** |
| 43c120f0d | The lead's Meetings tab lists the Copilot sessions | — | **Built.** S23 (REG-1855…). |
| 43c120f0d | Browse price book shows the vendor and the cost, and "No sell price" instead of S$0 | — | **Built.** The Price book dialog's row reads "by {vendor}" (`components/quotes/editor/items/price-book-dialog.tsx:138`); cost shows only to members allowed to see costs (`Viewer.costs`). |
| 518365226 · d1b44d2ee · c49cd85df | Converting a signed lead carries the signed quote, its split, its status and its contract into the new project | 426 · 427 · 428 · 434 | **Built.** |
| fab7cc868 · fe0cd1351 | **Long lists at 1.0's real volumes.** 3,000 leads drew 3,000 rows (about 7 s of long tasks); the table now draws only the rows near the screen; each kanban column draws 50 cards with *Show more*; Browse price book (2,440 rows) drawn the same way, with its search deferred | 458 (2,000+ leads) | **Gap → G-5.** 2.0 draws every row of the listing, the kanban, the Price book dialog and Add Item. Nothing in 2.0 virtualises a list. |
| fab7cc868 | Admins can open the Homeowner Portal | — | **Built.** *See it as {client}* and Company › Client portal › *Open as a test client*. |
| 5652b7047 | Client rows 372–397: the quote opening without a flash, the quotes table, the e-sign next step, the signature audit trail, the template (repeated header and sign-off, units, section totals, optional items, bank + QR, Paid lines), contractor assignment and the trade filter, floor-plan text, kanban drops | 372–397 | **Built.** Rows 373–378, 384, 386, 391, 392, 394, 395, 397 and 407 were built at the audit. Rows 388, 390 and 393 have been built since (REG-4167, LA REG-4120…, REG-4130). Rows 372, 379–383, 385, 387, 389 and 396 were 1.0's own bugs. |
| ffa09e77a | A quote started blank uses the studio's default design | — | **Built.** Blank Quote takes the default template's settings (REG-578…583). |
| 6b70aa550 | The accreditation strip renders on the server; the consultant falls back to the quote's creator | 403 | **Built.** The badges block (REG-487); *Prepared by* (REG-618). |
| d74a63f20 | Qty and unit centred; clearer vendor codes; ID Buddy and Promotions cards hidden; a portal milestone-approval id bug | 383 · 421 | **Built.** Column alignment; "code WC" (REG-4463 · 4542). ID Buddy is 1.0 only; the bug was 1.0's. |
| beb07bf81 | Client rows 398–421: kanban drag and tasks, later logs, the lead form, the Won → project flow, finance and dashboard, floor-plan text | 398–421 | **Built.** Rows 406, 408, 409, 412, 414 and 416 have been built since (QP2, PJ, FN, C, QS1, SH). Row 420 waits on the studio (held list §3). The rest were built at the audit, or were 1.0's bugs. |
| c6b6baece | Find a lead's existing project (*Open project*) | 429 | **Built.** |
| c49cd85df | A blank task title saves as "Follow up" | 425 | **Built in another form.** 2.0 read Urban Home's row as the task's *description*, and the description is optional (verdict 425). A 2.0 task still takes a name. |
| c49cd85df | The first Met log can be edited | 391 | **Built.** |
| c49cd85df · e88a0af55 · 395f25f92 | E1 / E0: two prices on a line, two optional prices, two totals, Paid rows with a column per grade | 412 · 499 · 513 · 580 · 614 · 615 | **Built.** Two grades (wave C, REG-3990…4028 · 4100…4111). |
| 0a8bed424 | Client rows 422–453: the logo inset, an honest AI brief, dashboard and sidebar counts, lead-flow errors, dates and phones, notes, the quote PDF's page numbers, totals and T&Cs, the signing flow, project and finance KPIs | 422–453 | **Built.** Rows 436, 447 and 458 have been built since (LB, LA, PL). Rows 439 and 450 were *Skip*. The rest were built at the audit, or were 1.0's bugs. |
| 0a8bed424 | Sidebar counters clear once the tab is visited (`nav-last-seen`) | 439 | **Decided.** Row 439 was marked *Skip*. |
| 0a8bed424 | A recent-90-days default view for 2,000+ old leads | 458 | **Built in another form.** The *Untouched for 90 days* quick filter, plus *Put on hold* / *Mark as lost* on a selection (REG-4160…4166). |
| b2212e144 | The sample project budgets were in cents (a S$46M pipeline) | 454 | **Excluded.** 1.0's seed. |
| d08175e87 | Client rows 454–512: categories, units, keyboard and components in the quote editor; the letterhead, bands, Arial and payment sections; the layout editor's search; the contract preview; dashboard workload; escalations ("Raised by"); search; insights; settings; theme skins; the offline banner | 454–512 | **Built.** Since the audit: 479, 481, 482, 486, 491, 493 (QP1 / QP2), 494 (QS1), 463 (QS2), 468 (PJ), 473 (LC), 416 (SH), 498, 502, 509, 510 (R6), 500 (B2), 511 (B34), 512 (QS2). Rows 457 and 501 wait on the studio; 459 and 464 are the developers' account setup. |
| f32987f83 · 0f705eb65 · ccb128cbb · e88a0af55 | "Excel parity": a free-text client qty; the internal columns in their sheet's order with a Cost column; grey and mauve internal cells; GST on cost, including "GST included"; sub-lines and build-ups; the areas key by kind, in sqm and sqft; name formatting; studio defaults for the column layout; # and Description pinned; Chinese text on the letterhead; the entity's letterhead | 498 · 502 · 509 · 510 · 511 · 500 · 508 · 571 · 594 · 645 · 404 | **Built.** R6 (REG-3870…3887, which cites f32987f83), B34 (REG-3910…3925), B2 (REG-3950…3958), REG-618 (the entity's letterhead). |
| f32987f83 | A contractor on each category, its GST setting driving the cost side | 501 | **Decided.** Row 501 was marked *ask the studio* (decisions item 10; held list §3). GST on cost per line is built (R6). |
| 299933f01 | A preview of the demo data, then removing it for the whole account | 459 | **Excluded.** The developers' account setup (held list §3). |
| 299933f01 | Quotes & pricing pages in Company | 472 | **Built.** Settings › Quotes & pricing (row 472 built). |
| 299933f01 | **A formatted studio-level description for each category** ("My Sections studio descriptions", migration 503: `studio_quote_categories.description_html`, printed under the section unless the quote has its own) | — | **Gap → G-6.** 2.0's *Trade note* is the same job, but in plain text only (`parseTradeNotes`, 600 characters, `lib/settings/types.ts:226`; REG-617). A section's own note on a quote takes formatting; the studio-wide one doesn't. |
| 299933f01 | The content-width control; Arial in the document pickers | 484 · 483 | **Built.** |
| e432c7b21 | A sub-line's footer total is a reference figure, not its parent's amount | 511 | **Built.** A sub-line counts in its section and the quote, never in its parent's amount (B34, REG-3910…). |
| 3ad3aede9 | Unsent drafts follow the studio's current template on their own; sent and signed quotes stay frozen | — | **Decided.** REG-489: a quote pins its template version, and a Draft shows the update banner (Keep vN · Update to vN+1). It never moves by itself. |
| 3ba78f542 | **A signing link keeps the phone it was made with.** When the lead's number is edited later, say so and offer to regenerate the link with the new number | — | **Gap → G-9.** A 2.0 contract keeps its own recipient (`contracts.recipient_phone`, set from the lead at creation; Edit recipient, REG-629). The Send dialog shows the contract's number (`components/contracts/editor/contract-editor.tsx:107 · 813`) and never says when the lead's number has changed since. |
| 0fdf14e28 | Add a contractor from the Contractor Dashboard (its header and its empty state) | — | **Built in another form.** Contractors are Finance › Vendors records (one home, REG-1360; S45B). Workload › Contractors' empty state and its *Vendors* button open them there (`components/projects/contractors/contractors-view.tsx:79 · 122`). |
| 0393cec56 | Urban Home rows 512–518 and 1.0's 544–560 (= 2.0's 562–578): revisions (marks, numbering, approved quotes only), resizing and folding the grid, the qty, a lean item drawer, product photos, areas in the left panel, sections kept, italics for the whole document, the server PDF matching | 512–518 · 562–578 | **Built.** 512 (REG-3731) · 513 (C) · 514 / 515 (QS2) · 516 · 518 (QP1) · 563 (REG-3612) · 564 / 570 (R5) · 565 (B34) · 567 · 568 (R6) · 571 · 572 / 577 (B2, the areas on the lead) · 574 / 575 / 576 (R6) · 578. 517, 562, 566 and 573 have no 2.0 counterpart, or were 1.0's bugs. |
| 2ec5e8572 · 5a37bd327 | Grey internal cells, the photo column independent of the old thumbnail switch, the wording for omitted lines, the preview's section order, price-type labels | 574 · 518 · 549 | **Built.** REG-3870 · 3871; QP1 photos; the grid's order. |
| bc7eba0e5 | The sent PDF frozen at send time, and the signature stamped on exactly what the client was shown | — | **Decided.** A stored PDF with its render hash is the developers' (REG-1712). Contracts already keep their signed copy and its hash (REG-629). |
| d2444de73 | A section's lump sum prints as a footer row; the grid's section sub-total shows the price entered before GST | 495 · 496 | **Built.** Row 496 built; Print as (REG-585, REG-3760). Row 495 was a 1.0 bug. |
| 2d3d0149a | Add member follows the team invite; Insights scrolls in its own box; a CaseTrust step already proven skips the guide | 581 · 582 · 583 | **Built.** Rows 581 and 582 built. Row 583: a registration on record answers the project's items (PJ, REG-4421…4426 · 4540). |
| 395f25f92 | The footer banner prints sharp; the bank line sits above the QR | 579 · 580 | **Built.** Row 580 (QP2, REG-3640…3642). Row 579 was 1.0's renderer. |
| 4168e4c9f | Cost per unit is the editable internal cell; the client's side shows no Unit price or Total, only one Cost column | 575 · 576 | **Built.** R6 (REG-3872); row 576 built. |
| a545a4932 | Switching the entity re-rolls the totals and the QR; a struck revision row lines up with the item names | 586 · 587 | **Built.** |
| e69432346 · f8e06c0e5 | Tests | — | **Excluded.** |

---

## § Gaps

Each gap gives: what a studio would meet · the smallest build · where in 2.0 · size · schema change · whether only Vicky can decide.

- **G-1 Approval by each designer's manager** (Dyel, `5f1517cf9`).
  - *What a studio meets:* a studio where each designer's quotes go to their own manager can't set it up. 2.0 sends approvals to Owners and
    Admins, or to another member on the lead.
  - *Smallest build:* a third choice under Settings › Quotes & pricing › Quote approval › *Who approves*: "Their manager". It reads
    `members.manager_id` from Company › Members, and falls back to Owners and Admins when someone has no manager or their manager is inactive. Add
    a `manager` kind to `approvalRoute` in `lib/quotes/approval-route.ts`; the server's `routeOf` in `sendQuote` reads it, as it does today.
  - *Size:* S–M. *Schema:* none (the setting's JSON and the existing column).
  - *Vicky's call:* yes. It adds a route beside his answer d (REG-3840…). Owners and Admins still approve any quote.
- **G-2 No Download or print until the quote is approved** (Dyel, `5f1517cf9`).
  - *What a studio meets:* a designer can download and hand over a PDF of an unapproved quote.
  - *Smallest build:* a studio switch under Quote approval, "Hold Download PDF and print until approved", off by default. While it is on, an
    unapproved quote's Download PDF is refused with its reason in all of these places:
    - the Preview's bar (`quote-preview.tsx`);
    - the editor's header;
    - the lists' *Download as PDF / Excel* (`use-quote-downloads.tsx`);
    - `?print=1`;
    - the PDF seam (`lib/services/pdf.ts`).

    Approvers are not held. A revision goes back to waiting, as today.
  - *Size:* S–M. *Schema:* none.
  - *Vicky's call:* yes. The previous sweep recorded INV-184 as "built in another form: only the view link waits for approval". Dyel now asks
    for it directly.
- **G-3 Styled Excel files** (Urban Home, `36e513dbc`).
  - *What a studio meets:* Excel files that open as plain text. Money arrives as text, so the sheet can't sum it.
  - *Smallest build:* in the one writer (`lib/leads/export.ts` `xlsx`):
    - numbers and money as number cells, with a format;
    - a bold header row, frozen, with a filter;
    - column widths;
    - the quote sheet's section sub-totals and grand total in bold.

    No new dependency is needed: write `styles.xml` by hand, or take ExcelJS as 1.0 did. The leads, tasks and quote exports and the lists'
    *Download as Excel* all gain it.
  - *Size:* S–M. *Schema:* none.
  - *Vicky's call:* his to approve (it is how the file looks), but it reverses nothing.
- **G-4 A tax invoice laid out like the studio's accounting package** (Urban Home, `4dac80b9c`; row 457).
  - *What a studio meets:* Urban Home can't issue invoices in the Xero-style layout they use today.
  - *Smallest build:* on the invoice paper settings (Settings › Projects or Finance › invoice paper, per entity), a *Layout* choice: Standard ·
    Tax invoice. The tax-invoice layout has the title top left and the logo top right, the Amount due · Due date · Issue date · Invoice number
    strip, "Draft tax invoice" on a draft, the GST line's words (with `{rate}`), "Less amount paid", the entity's PayNow QR and the accent foot.
    It is built in `components/projects/money/invoice-paper.tsx` + `lib/projects/invoices-paper.ts` and reaches `/invoice/<token>` and the
    portal.
  - *Size:* M. *Schema:* none (the paper settings' JSON).
  - *Vicky's call:* yes. He marked row 457 *ask the studio* (decisions item 10). 1.0's build can be shown to Urban Home as the question.
- **G-5 Long lists at a real studio's volume** (Urban Home, `fab7cc868` · `fe0cd1351`).
  - *What a studio meets:* with 2,000–3,000 leads or a 2,440-item Price book, the leads listing, the kanban, the Price book dialog and Add Item
    draw every row, and get slow.
  - *Smallest build:* draw only the rows near the screen, in the listing's table model (frozen columns and selection kept) and in the two Price
    book lists; defer the Price book search.
  - *Size:* M. *Schema:* none. Mostly invisible, so mainly the developers' work as they port 1.0's data.
  - *Vicky's call:* only for anything a user would see, for example the kanban's per-column *Show more* (50 cards).
- **G-6 A trade's default note, with formatting** (Urban Home, `299933f01`, migration 503).
  - *What a studio meets:* the studio-wide note that prints under a trade's section is plain text, while a quote's own section note can be
    formatted.
  - *Smallest build:* Settings › Quotes & pricing › Trades › *Trade note* written with the house `RichEditor` (`tools="block"`) and kept through
    `cleanRichHtml`; printed as rich text by `slices.tsx`. Notes already stored as plain text keep printing as they are.
  - *Size:* S. *Schema:* none (`settings.trade_notes` holds the HTML).
  - *Vicky's call:* his to approve; it reverses nothing.
- **G-7 Save as template keeps the quote's own client view** (Spaces, `e99792f69`).
  - *What a studio meets:* a template saved from a quote loses that quote's *What your client sees* choices (hidden columns, amounts per
    section, and so on).
  - *Smallest build:* in `saveQuoteAsTemplate` (`app/company/templates-actions.ts:357`), apply the quote's stored choices (`clientViewJson`) to
    the copied design before the draft is saved.
  - *Size:* S. *Schema:* none.
  - *Vicky's call:* his to approve (it changes what Save as template produces); it reverses nothing.
- **G-8 Spec words bolded by a rule** (Style ID, `a5ef2dea8`; row 544).
  - *What a studio meets:* uploaded and typed lines print their tile sizes, aircon models, paint brands and "Up to $X psf" in plain text. Style
    ID wants them in bold on every line.
  - *Smallest build:* an Items-table text option, "Bold the specs in descriptions", with 1.0's patterns, applied when printing plain
    descriptions only.
  - *Size:* S–M. *Schema:* none.
  - *Vicky's call:* yes. The verdict for 544 left it as a call (a rule, or the Price book carrying the bold). He left row 544 unmarked.
- **G-9 Say when a contract's recipient number is no longer the lead's** (Urban Home, `3ba78f542`).
  - *What a studio meets:* the studio edits the lead's phone after making a contract. The send and the code still go to the old number, and
    nothing says so.
  - *Smallest build:* in the contract's Send / Remind dialog and its Details row, when `recipient_phone` differs from the lead's number, one
    line naming both numbers and a *Use {new}* press. The press updates the recipient; a live link moves its code to the new number.
  - *Size:* S. *Schema:* none.
  - *Vicky's call:* his to approve (the line is invented copy); it reverses nothing.

### Port notes (not gaps: 1.0's data, for the developers)
- **Units with a count in them.** Spaces' units like "1 Lot" / "2 Lot" / "1 Set" (`ef6e9955f`: 59 Price book rows, 216 quote lines) should
  port as qty + unit, or 2.0's *Qty · Unit* prints "1 1 Lot".
- **Text that belongs elsewhere in 1.0's descriptions.** Some 1.0 descriptions repeat the item's name (`fcad77e01`), and some carry an
  "OPTION n (…)" line (`a5ef2dea8`). Strip the name, and lift an option line into a sub-section heading, when porting.
- **E1 / E0 storage.** Urban Home's E1 / E0 prices (`quote_line_items.alt_unit_price`, `opt_price_1` · `opt_price_2`, migrations 501 · 502 ·
  504) map to 2.0's second grade (`quote_items.cost2_minor · markup2_minor · markup2_pct`, wave C).
- **Cost entered with GST included.** "GST included" on cost (`gst_mode = 'gst_included'`, migration 505) maps to R6's GST on cost.
- **A trade's formatted description.** The studio-level category description (`studio_quote_categories.description_html`, migration 503) maps
  to the trade note (plain text until G-6 is built).
