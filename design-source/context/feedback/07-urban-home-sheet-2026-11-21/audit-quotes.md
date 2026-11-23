# Urban Home's tab, Quotes (113 items) vs 2.0 today — 2026-11-21

Report only. Each item checked against today's code (main), starting from the 1 Nov verdicts. All 113 came from "Master Tracker > UAT
comments" rows 372…654, so all were in the 1 Nov audit. The sheet's statuses are 1.0's. Item by item: `audit-quotes.json`.

## Where 2.0 stands

| uh2 | Items |
|---|---|
| built | 97 |
| n/a (a 1.0-only bug) | 12 |
| partly | 2 |
| decided | 2 |
| missing | 0 |
| unclear | 0 |

Since 1 Nov: of the 21 "partly", 19 are now built. All 13 "gap: feature" and all 3 "gap: UX" are built. Six 1 Nov "n/a" rows are now built
(415 · 419 · 495 · 565 · 566 · 577). This happened because 2.0 grew parts, lump sums, a line drawer and Measurements. The work came from the UAT 655
Quotes rounds (round 1 and waves A, B, C), the pending calls (`rate_e4`, a vendor per trade), Cut 9 (the Optional figure) and RBI1 / RBI2.

**Decided (2):** UHD-165 / row 572 — the areas go on the lead, in their own quote section, not in a left panel (decisions #11).
UHD-208 / row 615 — Optional and E0 / E1 are not the same thing, so both were kept (his E0/E1 note). There are two more decided parts inside
built rows. Rows 618 · 651 keep the word "approval", not "Verify" (decisions #6). Row 482 keeps brand-kit colours only and pastes plain text (call C2).

## What we missed (2) — both small, both print

**Quote templates › Items table print**

- **UHD-135 · row 499** — Two header-less optional price columns plus a free-text optional quantity. When those cells are empty, the item text
  runs into them.
  - Built: the Optional figure column, a price per grade for optional lines, Client qty, and a blank column heading.
  - Missing: a line's name and description stop at their own cell and never run across empty Optional cells.
  - Recommend: an Items-block option that lets a line's words run across its empty Optional / price cells.
- **UHD-154 · row 518** — Product images on the client's quote, at a size the studio chooses, opening larger on click.
  - Built: photos before or after the name, or in their own column; 6–60 mm; a press opens them larger on every client page.
  - Missing: their sheet's "relatively larger images of the space that span multiple rows and columns". Each line's photo is its own square,
    at most 60 mm.
  - Recommend: let a section or room carry one picture printed beside its lines, spanning their rows.

## New since 1 Nov (3)

New words on three rows. All three are met.

- **UHD-050 · row 414:** "Clients wants to utilise templates and set one default. Test the workflow - creating templates, selecting a template
  and gating."
  - Met by: the payment template's under-S$X rule (before or with GST); the default schedule set through the quote template ("Studio default");
    only Owners / Admins set the rule; the payment lock.
- **UHD-137 · row 501:** "Client's update: Not needed. They use this for training new folks."
  - The ask is withdrawn. 2.0 has a vendor per trade anyway (REG-4749).
- **UHD-184 · row 591:** "The button should always be there because a user might want to add description to the first category before adding
  another."
  - Met: Add section is always on the add row, and any section takes ⋮ › Section note….

## What the testers said that matters for 2.0

1. **They often couldn't find things that existed** (407 signing record · 499 optional columns · 508 product-name formatting · 413 "help to
   understand").
   - 2.0 has the same risk. Several answers are off by default or one level down: the Optional column (Column settings and the template),
     ⋮ › "Words on this line…", the template switches (Paid blanks, column names in the bands, photo placement, Revision numbers).
   - From a quote, the signing record is still one hop away, through "Contract · Signed".
2. **Many "still not fixed" comments are setup, not code** (403 logos · 404 Chinese name · 405 PayNow · 406 Paid lines · 489 notes · 645
   columns).
   - In 2.0 each is a template or brand-kit setting.
   - Their house template (Brand kit badges, Bank details "above", Paid on, heads in bands, Revision numbers, their units and trade markups)
     should be built during onboarding, or the same comments come back.
3. **1.0 kept serving stale PDFs** (406 · 411 "hard-reload and re-download").
   - 2.0 prints the live template, so it has no stored copy.
   - When the developers plug in the PDF renderer (`lib/services/pdf.ts`), it must not cache an old render. It must also keep images at
     print size (579 — 1.0 shrank them to 600 px).
4. **The 1.0 bugs they hit don't carry over.** These were: focus lost per letter in the areas key (500), section drag that worked only
   sometimes (505), a misaligned TOTAL row (411), a clipped logo (410), the lump sum shown with GST (495), a pane that overflowed (488).
   - 2.0's versions were checked: by construction or by the code cited in the JSON.
5. **Their asks about the workspace are all met** (498 · 507 · 510 · 511 · 575 · 576):
   - the client band vs the internal band;
   - an editable cost per unit;
   - Total cost / GST on cost / Profit;
   - sub-lines added from a button that sits at rest, not on hover;
   - no modal for a build-up.
