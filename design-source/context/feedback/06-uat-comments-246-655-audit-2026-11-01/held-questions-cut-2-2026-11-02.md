# Cut 2 — what may still change (2026-11-02)

**For:** Yash's team, porting 1.0 into 2.0, and Vicky with the studios.

**What Cut 2 adds to Cut 1** (`a2e73a51`; its own list is `held-questions-cut-1-2026-11-02.md` beside this file and still stands):
- **Projects on the move, wave 2** — the project page, Schedule, floor plan, money and conversations on a phone and a tablet (PK2 · PK3 · PK4,
  REG-4270…4292 · 4320…4334 · 4360…4377, the landing's REG-4051).
- **The template editor's Items pane** (V1, REG-4400…4408) and the icon font's cache stamp (`scripts/subset-icons.py`).
- **The remaining modules** of the studios' UAT rows 246–655 (round 4): Projects (PJ, REG-4420…4432), money (FN, REG-4450…4467), the shell, the
  floor-plan tool and Maison AI (SH, REG-4480…4495), client files, Company and signing in (CC, REG-4510…4527), the landing's REG-4540…4543.
  Migration `0121_uat_remaining`, repairs R195 · R197.
- **The simplify pass** (Urban Home's G-2 · Q-0 · L-1 · C-2; his "i agree with your recommendations" on the proposal, 2026-11-02): a quote with
  lines opens on Items (SQ, REG-4560…4566), the leads listing's six default columns with "+ Add task" on the row you're on (SL, REG-4580…4586),
  Contractors grouped by who is free (SC, REG-4600…4608). No migration, repair or baseline change.
- **The pending pass** (2026-11-03, his "go through all the pending things and fix it as you recommended"): every held item that had a written
  recommendation, built to it — quotes and papers (PQ, REG-4620…4627), leads, Settings and Company (PL, REG-4640…4654, migration
  `0122_pending_registration_files`), the shell and the house pieces (PH, REG-4660…4667), the client's floor plan and the Visualizer's looks
  (PP, REG-4680…4685), the landing's REG-4700…4704. Record: `pending-pass-2026-11-03/` beside this file.

**What this list is:** every place the build took a recommended answer that Vicky or the studios haven't confirmed yet. Vicky's rule for this round
was to build each open point to its recommendation and hold every question for one list at the end. Each item below works today as described,
but **may change** once Vicky and the studios answer.

**Port these last**, or port them knowing they may move. Everything not on this list is settled.

Each item gives the proposal or the UAT row, what 2.0 does now, and the open question. Search the register (`design-source/REGISTER.md`) for the
row number or the words to find the change and its code. Each package's full reasoning is in its outcome file
(`.claude/calm-build/uq/<package>/outcome.md`, §2).

---

## 1 · Projects on the move, wave 2 — Vicky's open calls

### The page, its views and the Overview (PK2: P-05 … P-11)
- **P-05 — on a phone the header's filled action shows only on its own view;** elsewhere it is one tap away on the Overview.
- **P-05 — a phone held sideways keeps the tablet's one-row header** (the proposal drew the phone's two rows there).
- **P-06 — on a phone a group of three or more views is a "View: X ▾" pill and a sheet;** the switch stays from 768. Tasks' two views stay
  segmented, and at 390 "Compliance" still sits partly under the fade beside the four tools. A pill for two views too would answer it.
- **P-07 — Create lives in ⋮ on touch tablets for projects only.** The lead page keeps its strip (REG-2734). Extend it to the lead?
- **P-08 — at 768 upright the project's Overview no longer matches the lead's** (the lead kept its desk layout under REG-2734). A mouse at 768
  upright gets the compact column too: the rule reads the width.
- **P-08 — View details hugs its words at a tablet's width;** a phone runs it across.
- **P-10 — upright tablets fold the Needs verbs into ⋮ as a phone does.** There is room for both at 716.
- **P-11 — the card's line names which day:** "starts Mon 9 Nov" / "ends Mon 9 Nov" / "26 days late" (the proposal's example had the bare day).
- **P-11 — the phone's summary is chips; a tablet's tiles are one row** (five across at 768 and 1024; they scroll only on a narrower frame).
- **P-11 — at 768 upright the five-column table still scrolls sideways** (Project and ⋮ frozen); it fits at 1024. The phone's cards at 768 upright
  would answer it — not proposed, not built.

### Schedule, the floor plan and Messages (PK3: P-12 … P-15)
- **P-12 — a row's line wraps as far as its facts go** (three lines on Electrical at 390), never cut. The proposal said "wraps to two, no
  ellipsis"; on the longest lines the two conflict, and "never cut" was kept.
- **P-12 — today's line crosses the rows' words** (behind them; the verb gets a band so the line passes behind "Mark done"). It is drawn once
  through the whole card, as proposed. The alternative: a line through the bars' lane only.
- **P-12 — the rows' span takes in today only when today is within two weeks of the job.** An invented threshold.
- **P-12 — the fold row draws one green bar for the done span;** a schedule that is all done shows every row.
- **P-12 — when the band steps back on a phone, "n more asks wait too" isn't said on that screen** (the other asks stay on their rows and on the
  Overview's Needs card). The band also steps back on a phone held sideways.
- **P-12 — Details opens in place, not as a sheet, and brings the desk's three figures and the VO days to the phone.**
- **P-13 — the tablet-sideways rule doesn't read the pointer:** a mouse window 768–1024 wide, landscape and at least 501 tall, also opens on the
  rows with the switch. This reverses W3-04's landscape half, as proposed.
- **P-14 — More ▾ holds every other floor-plan tool** (Photo, Zone, Callout, Stamp, Measure, Erase, the layer, Set the scale), not only the
  proposal's five; nothing was removed. **Undo moves into More on a phone.**
- **P-14 — the paper viewer's Download opens the marked plan's print** (`/floor-plan/<plan>?print=1`) rather than printing the tab.
- **P-14 — the client's floor plan on the portal is unchanged;** worth the same treatment later.
- **P-15 — the Messages pane is measured from where it starts,** so the header, tab strip and views stay on screen with the composer (floor
  320 px). The proposal's "the height of the space under the tab strip" would leave the composer below the fold at rest.
- **P-15 — `interactive-widget=resizes-content` is not set** (it would be a global change in `app/layout.tsx`'s viewport). The composer relies on
  the browser bringing a focused box above the keyboard. Set it?

### Money on a phone and a tablet (PK4: P-16 … P-20)
- **P-16 — Finance › Needs your attention on a phone is cards;** the tables stay from 768.
- **P-16 — a Client payments card shows Confirm on a payment the client says they sent,** where the desk's row has no verb. Built as the
  proposal drew it.
- **P-16 — "every money list" was taken to include the admin's Invoices · Collected · Credit notes views.**
- **P-18 — on a touch tablet Finance › Client payments moves Open / View receipt into the row's ⋮.** It stays beside the verb on a desk and a
  phone. One line in `nextCell` reverses it.
- **P-18 — Needs your attention's tablet columns are What · Project · Amount for every group.** A late date is then on the row only through
  Column settings, or on the card at ≤767.
- **P-18 — the frozen right column draws its 1 px edge at rest but no scroll shadow.**
- **P-18 — a phone held sideways (844×390) takes the tablet's tables, not the phone's cards.**
- **P-20 — a PO's, a bill's and an expense's sheets get the phone's full-width totals and 48 px foot too;** their steps are unchanged.
- **P-20 — "due" for Remind on WhatsApp in the foot = due today or late;** an invoice sent and not yet due gets Record a payment.

---

## 2 · The remaining modules — Vicky's open calls

### Projects: contractors, compliance, VOs on the plan (PJ, rows 408 · 468 + 583 · 559 + 624)
- **408 — By site's Qty counts the site's crew rows in every state.** 1.0 never modelled it ("likely crew headcount … confirm"). Ask Urban Home
  whether QTY is headcount; if so, a crew row needs a "people" number.
- **468 — HDB's DRC listing on record answers the project item "Engage HDB DRC-listed renovation contractor".** A studio listed in HDB's DRC is
  that contractor when it does the work itself. A studio that sub-contracts the renovation still has to check the contractor; it can't say "not
  by us" on a project today. If that matters, add a per-project "We sub-contract this one" later.
- **583 — a registration has no document.** The record keeps who, when and a note. Recommendation: an optional certificate (a PDF or a photo) on
  Profile's registration row, shown on the Navigator's record.
- **583 — ACRA reads "UEN on record" on Profile with a resting switch** (built at the landing, REG-4540); the Navigator shows no date for it.
- **559 — Add its work: what follows waits.** The order's milestone sits after its stage's, and what followed waits for it (the plan gets
  longer); the preview names how many move, with Undo. The other reading: the work runs alongside.
- **559 — an order with its own days opens on "Make a milestone n days longer"** (today's behaviour); Add is one press away. Or open on Add
  whenever the order adds lines?
- **559 — a deduction's days.** An order's days can't be negative, so a deduction offers its omitted lines' estimate (changeable). A "days saved"
  field on a VO would be a General info change.
- **559 — Rebuild folds an order's lines into their stages,** so it takes the order's own milestone off (the dialog names it). Or keep "VO-…"
  milestones through a rebuild?

### Money: a goodwill discount, a bill checked, Vendors explained (FN, rows 560 · 561 + 361 · 409 + 383 · 455)
- **560 — the percentage is of the invoice's total, GST included;** the amount it comes to is kept. The other reading: a percentage of what is
  left to credit. Should the percentage be kept so the invoice prints "goodwill discount 5%"? Only if Style ID prints it.
- **560 — a goodwill discount lowers the profit, so commission paid on profit lowers with it;** commission on payments or on the contract value
  does not.
- **561 — "one or a selection" is the bill's ⋮ plus a checklist dialog** on the central page (each bill to its own project's person in charge).
  The bills table has no selection column; add one only if studios want to send a hand-picked set to one person.
- **561 — the "person in charge" is the project's first Designer or Manager to join it,** else its first member, until projects name one.
- **561 — Pay while a check waits** isn't the next step but stays in the ⋮ ("Waiting on Michelle’s check"), not refused: a check is not an
  approval. The stricter reading refuses it.
- **561 — only the member asked answers a check;** the asker, Owners, Admins and Accounting can take it back.
- **561 — a check asked of you emails by default** (as a bill's OK does); its answer stays in the app.
- **409 — one Vendors list, explained** (InfoTips on Committed · To pay and the chips). 1.0's team offered separate Suppliers / Contractors lists;
  keep one unless Urban Home asks again after reading it.

### The shell, Floorplan to 3D and Maison AI (SH, rows 416 · 632 · 650)
- **416 — the offline notice is the house's held snackbar** (bottom left, can be dismissed), not 1.0's thin banner at the top.
- **416 — hand-written errors inside dialogs still say "please try again" while offline** (the notice explains). A later sweep would move them
  onto `couldnt`.
- **416 — "offline" is the browser's own `navigator.onLine`:** Wi-Fi with no internet reads online, and failures then say "please try again". A
  heartbeat check is possible later.
- **632 — on a sample, Colours shows its choices, not pressable, with one line why,** rather than hiding the section.
- **632 — the palettes:** Scandinavian · Japandi · Modern · Industrial, the model's own and Our materials. Ask Builders Plus which looks they
  sell; all 25 could sit behind "More looks".
- **632 — room names and a scale draw only over a Top-down view an image model placed rooms on;** nothing on the prototype shows it today. When
  the sample renders are made again, give the HDB 4-Room a Top-down take with its room positions.
- **632 — Open in 3D Space Planner opens Trace a floor-plan photo in place** (it makes a layout, and keeps a lead's photo in their Files) rather
  than only going to the planner.
- **650 — a moodboard has room pictures for 5 of the 25 looks;** the other 20 say so. They can be made ahead with the engine's restyle
  (`scripts/viz/sample-looks.mts`, no model).
- **650 — a saved board goes to the client's Renders folder** (else the top of Files). Or a "Moodboards" folder?
- **650 — Marketing gets no board** (no tool is theirs).
- **650 — with no look named, the lead's style on record decides** (Kevin: Contemporary → Modern), even when their versions are another look.
- **650 — a board isn't sent to the client directly;** Files' Show to client is the way.

### Client files, Company and signing in (CC, rows 639 + 646 · 640 + 638 · 648 + 344)
- **639 — Who sees it is asked before every upload,** a pick, a drop or a photo. The other reading: upload as before and offer Show to {client}
  after. On a phone's photo run each photo asks again; *Take another* could reuse the run's answer.
- **639 — "Also {client}" is remembered per browser.** A member who chose it once may share an internal drawing by habit; the dialog shows the
  choice every time. Or always start on Only the studio (one line: `readWho`).
- **639 — the sixth starter folder is "Shared with client",** shown from creation. Alternatives: "Shared with homeowner", or the client's first
  name.
- **639 — the filter is a Who sees it pane in Files › Filters,** not a chip beside the search.
- **639 — a render shown through a folder reaches the client's Files, not their Designs** (only Show to client on the render does that).
- **646 — the eye's reason reads "Seen in the update of 28 Oct — Carpentry"** (the day and the milestone).
- **640 — What we read is open on both email cards** in Company › Integrations, not folded.
- **648 — a studio once chosen opens straight away at the next sign-in;** Your studios switches. The other reading: always ask, the last one
  preselected.
- **648 — Add member's note names the other studio** to an Owner or Admin who types that person's number or email (limited to 30 a minute). The
  alternative: say it only after Add.
- **648 — an invitation link joins the studio that sent it,** unchanged; Your studios appears once someone belongs to two.

---

## 2b · The simplify pass — Vicky's open calls (SQ · SL · SC)

Built as the proposal drew it, with these readings:
- **Quotes (SQ) — the drawing's "Open" word** at the end of a folded line is not built: the whole line is the press and the chevron says it is
  folded, as on every other folded section. Adding it is one line in `SectionCard`.
- **Quotes (SQ) — a link to General info** (`?section=general`, the Preview's readiness checks) opens it for that visit only, without saving it
  as the member's layout.
- **Leads (SL) — Last contact is 192 at a desk** (was 200) so the six fit 1440 with the rail folded; the widest day and time still reads whole.
  On a touch tablet held sideways it is 168 (was 162, REG-4586, a bug fix the regression found).
- **Leads (SL) — the list still scrolls ~14 px sideways at 1440** with the rail pinned open or with classic scrollbars (Windows, or a Mac set to
  always show them). Fitting those means narrowing a mock column (Tasks or Members). Kept the mock's widths.
- **Leads (SL) — "+ Add task" shows on a row that holds focus** (`:focus-within`), so focus left by a mouse press inside the row (Copy phone, a
  checkbox) shows it too, as the Edit pair does. Keyboard-only would be `:has(:focus-visible)`.
- **Leads (SL) — the J / K list cursor** draws an outline, not focus, so its row doesn't show "+ Add task" (nor the Edit pair, as before).
- **Leads (SL) — search marks:** a lead found by its Source, Property type or Created arrives with nothing marked while those columns are off.
- **Leads (SL) — a touch laptop at ≥1025** keeps "+ Add task" on every row (no hover, always there).
- **Leads (SL) — a browser that saved its columns before 24 Sep** would gain Last contact, shown. Negligible.
- **Contractors (SC) — grouped at every width**, a phone and a tablet too (the proposal said phones don't change; today's phone rows were three
  lines plus bars).
- **Contractors (SC) — "1 free from 4 Nov"** on the head uses the view's own day format, not the brief's "Wed 4 Nov".
- **Contractors (SC) — an opened row keeps the old load word** ("1 over · 2 of 1 · … · code WC"), so no word of the old row is lost.
- **Contractors (SC) — the phrase's colour** follows the house's tones (Has room green), not the drawing's amber.
- **Contractors (SC) — on a phone the "Free within 7 days" help** rides the note's toggle: a tap presses the toggle (the house rule), the note's
  own words say it.

---

## 2c · The pending pass (2026-11-03) — Vicky's open calls (PQ · PL · PH · PP)

Each built item had a written recommendation; these are the readings taken while building it. Each package's full reasoning is in its
outcome (`pending-pass-2026-11-03/outcome-<package>.md` beside this file, §2).

### Quotes and papers (PQ)
- **A graded mark keeps the house "Mark it anyway?"** above "Which grade did Vivien choose?" (nothing removed); the primary reads "Mark as
  confirmed · E0" there and the house "Mark “Confirmed”" on a one-price quote; the dialog is the house confirm's 400 (a centred card on a phone,
  where the grade dialog was a bottom sheet).
- **"Built from n parts" shows parts only;** a saved item's sub-lines aren't listed. Cost is per unit, as the grid's Cost column.
- **On a phone or a touch tablet "Save to Price book" is under ⋮ › More…;** the empty state's sentence names the desk's path.
- **The money papers keep the browser's print margins** (the quote's `@page { margin: 0 }` would put their text on the paper's edge).

### Leads, Settings and Company (PL)
- **The demo's briefs show no figure** — the base's record is too thin (10 decided leads, none contacted on its first day). A repair could
  write a believable decided history if he wants the figures in live demos. The comparisons ask ≥ 10 decided leads, ≥ 3 a side and a ratio
  above 1.0×.
- **Reworded where the record can't say the mock's words** (invented copy, flagged): "leads like this one book a meet n× more often" (the
  mock's portfolio-piece figure); Contacted's figure says *won* (the mock's "convert to Met" of leads already met said nothing); Quote Sent's
  "half of your won or lost quotes had their answer within n days"; "may be comparing studios at this stage"; "may renovate again one day".
- **"On-site first meetings move faster" is gone** — a Met log records In person / Video call, never site vs showroom. Bringing it back needs
  a place field on the Met step.
- **The figures read every decided lead of the studio**, whatever Who sees leads lets the viewer open (a rate names no lead).
- **"Use the quieter defaults" shows whenever the rules differ** — also for a studio quieter than the defaults (the press would turn those
  back on; the line counts the places; Undo is there). It resets the channels only, never follow-up rules or wording.
- **A certificate** isn't yet linked from a project's compliance item or the Qanvast listing application (recommended next: the project's
  item); it keeps no "valid until"; View opens the browser's own viewer in a new tab.

### The shell and the house pieces (PH)
- **Retry lines keep their words offline** ("Couldn’t load the notifications — try again", a button), and the website's contact form keeps
  "— please try again, or email …".
- **A server's own "please try again" on screen** reads "— you're offline" while the browser is offline and its own words again once back.
- **Three or more views stay the pill on a phone** (P-06); two decide by fit; a touch tablet decides by fit (the landing's REG-4704 — its
  ghost still draws the switch).
- **A photo run's first line says "— only the studio sees it"** for an Only-the-studio run (invented copy).

### The client's floor plan and the looks (PP)
- **The client's row is Select · Pin · Pen · Box · Arrow** (Text in More), where the studio's has Text on the row — the page's first ask is
  "drop a pin".
- **The client viewer's Download opens the plan as sent**, without the marks (a marked print would be a new client page).
- **A few new looks read close to the photo** (Transitional · Parisian · Cottagecore · Balinese) — exactly what Generate makes for that look;
  5.61 MiB more pictures (quality 80 would save ~40 %); 1.0's five still lead "Which look?" and win a tie.

---

## 2d · Still Vicky's to decide — no recommendation was written (not built)

The pending pass built only what had a written recommendation. These stay as they are until Vicky answers; nothing here is in the code. The
full survey, with each item's source, is `pending-pass-2026-11-03/survey.md` beside this file (§4 these, §3 the developers' items, §2 the
studios').
- **The restore's ▲ list** (`ui-audit-2026-10-27/build/restore-2026-10-31/README.md`): the four reversals of approved calm-build choices
  (one-press confirm R-125 / R-272, Send · Confirm · Remind for every viewer R-275, one-press Mark as sent R-192 / R-193, the docked phone
  composer R-63); the old problems that came back with their rows; "Open to new leads" or "Take new leads" (R-12); Profile's two Saves; keep or
  drop the ⋮ second doors; lock a signed quote's lines and T&Cs as 1.0 does. (R-139, the floor-plan tools wrapping on a phone, is likely
  answered by PK3's More ▾.)
- **Undo on Approve All Clean** in Review imported leads (it would delete the leads just made) — Leads on the move, L3.
- **A dialog's 12px subtitle on a phone** (the house head; ≥14 elsewhere on a phone) and **Send ▾ in the Preview's bar on a phone** — Quotes on
  the move, K5 · K3.
- **A way to the timeline from ⋮ on an upright tablet's Schedule**; Activity's day marker left-aligned, one Notes glyph (would reverse REG-278),
  40px day markers — the whole-app audit's C2 and A.
- **Create in ⋮ for the lead too** (P-07), **phone cards at 768 upright for the projects listing** (P-11), **`interactive-widget`** in
  `app/layout.tsx` (P-15) — §1 above.
- **The website's module FAQs** (`MODULE_FAQS`, written, not drawn) and **a studio-wide "everyone gets a digest" switch** (his daily-digest hold).
- **`FROM-1.0-TO-2.0.md` §9** #1 (1.0's revision rows → `quote_versions`), #2 (`preview_token` → `view_token` or `confirm_token`), #4 (1.0's
  "accounting"-only members), #8 (1.0's 394 furniture models).

**For the developers** (not Vicky's): WhatsApp from the studio's own number (605), 1.0's vision model in the `picture-reader` slot, a server-side
PDF of a photographed contract, `FROM-1.0-TO-2.0.md` §9 #5 · #6 · #7, the image model's Top-down take for room names and a scale. **For the
studios:** §3 below.

---

## 3 · Waiting on the studios

### Rows Vicky marked "ask the studio" (not built)
- **634 · 635 — Dyel's revised-quote and VO formats.** Ask Dyel for both before building.
- **420 (Urban Home) — a build-up's maths is cents off their sheet** (779.68 against 779.45). Ask for the sheet to see their rounding.
- **501 (Urban Home) — their contractor list against each category** in the quote's internal workspace. Ask how they use it.
- **457 (Urban Home) — previewing an invoice in their format, with a draft invoice and a tax invoice.** Ask for both papers.

### Later
- **605 — WhatsApp from the studio's own number.** It needs the developers' WhatsApp setup (the delivery layer's real provider).

### Setup and data, per studio (38 rows)
These rows ask for a studio's own words, files or settings, not for a change to 2.0. 2.0 can already hold each one; somebody has to enter it
when the studio goes live. Rows marked *nothing to set* were answered by the build or need no change.

**Urban Home**
- 374 · 375 — repeat the signature block and the company header on every page (the template's print settings).
- 403 — a row of accreditation logos at the quote's end (the template).
- 404 — the Chinese name "二本設計家" as text above the company name (the template's header).
- 405 · 456 — the PayNow QR and DBS account by the totals, a PayNow QR for each entity (Company › Profile › Issuing entities).
- 477 — logo left, "Quotation" right, no details block in the header (the template).
- 483 — Arial for the whole quote (the template's fonts; licensing is the studio's).
- 489 — the notes section word for word, with the account number, UEN and account in bold (T&Cs & Notes).
- 506 — their units: ft, sqft, no, nos, Lumpsum, pcs, LP, np (Settings › Quotes & pricing › Units).
- 645 — hide the columns they don't use (the template's New quotes start with).
- 475 — "Acc 1" with the Accounting role; 476 — set up managers (Company › Members).
- 397 — a business owner who takes no design leads is not suggested (Members › not accepting leads).
- 624 — their Gantt as a Schedule template, once they send it.
- 454 · 569 — realistic sample quotes and the demo contractors in their account (data).
- 383 — the contractor codes ("7:1:2:3") — answered by "code WC" (REG-4463 · 4542); nothing to set.
- 459 · 464 — "Remove demo data", and no Qanvast credits, foreign articles or "From Qanvast" folder in a white-labelled account — for the
  developers' account setup.

**Style ID**
- 536 — the aircon coordination-fee clause in Items Not Included (T&Cs & Notes).
- 539 — section names in their words (Settings › Quotes & pricing › Trades).
- 541 · 542 · 543 — their template data: duplicate lines, a "Bedroom 4" with no area, typos — fix in their template.
- 553 — 0% GST everywhere (the entity on Company › Profile not GST-registered).

**Spaces Studio**
- 328 — re-import their template now that item names take formatting.
- 330 — numbers on sections only (the template's Items numbering).
- 345 — delete the sample packages they never gave (Price book).
- 358 — their letter of appointment's exact wording in their contract template (NRIC compulsory if they want it).
- 359 — their completion and warranty letter's wording in the "Use at handover" template.
- 362 — no rules above and below the grand total (the template's totals look).

**Dyel Design**
- 254 — the footer like theirs: the designer's name bold, a long rule under the company name, Courier-like company lines (the template).
- 286 — Arial for the body, SimSun (or close) for the footer and page number (the template's fonts).
- 279 — Shannon's quote items aren't in the Price book: add them (data).

**Others**
- 339 (IdesignerLab) — "Hacking & Demolition Works" shows 0 items: their Price book data.
- 343 (Dwellings / RO Well) — the portal address as RO-Well (Company › Client portal › address).
- 289 (General) — remove the "theme skins: India" setting — not in 2.0; nothing to set.

---

## 4 · Not in Cut 2
- Rows Vicky marked Skip: 439 · 450 · 653. (635 was marked Skip too, then moved to "ask the studio" in `decisions-2026-11-01.md`; it is in §3.)
