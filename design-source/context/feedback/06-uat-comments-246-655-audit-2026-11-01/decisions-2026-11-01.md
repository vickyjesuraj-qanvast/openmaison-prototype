# His picks and decisions (2026-11-01)

## Where the picks came from

He marked every row on the **local** review page. The online one sits in another claude.ai account, so he couldn't open it.

The marks were read out of the open Chrome tab and kept in `picks-2026-11-01.json`:

| Rows | Count |
|---|---|
| Build | 96 |
| Skip | 4 (439 · 450 · 635 · 653) |
| Later | 2 (602 · 603) |
| Note only | 1 (572) |

- **Themes:** Build on all of them, except *mockups*, *revisions* and *white-label*, which he marked Skip.
- **Rows left unmarked:** these are only the built (210), 1.0-only (77) and duplicate (20) rows.

## The check of his marks, all taken as recommended ("as recommended")

1. **Revision marks.** The theme reads as **Build**. Rows 526 · 564 · 570 · 617 are Build, so the theme follows them. 563 is a bug and is
   fixed either way.
2. **White-label.** Row 605 (WhatsApp from the studio's own number) moves to **Later**. It needs the developers' WhatsApp setup.
3. **Row 408** (three more columns on Contractors › By site). Built, but **hidden by default** in Column settings. This follows Urban Home's
   C-2 ("too many words").
4. **Mockups first.** Only the big design items get a proposal before building: E0/E1, the areas key, build-ups, sub-lines, revision marks,
   internal versus client columns, verification, and the signing order. The small fixes go straight in.
5. **Rows 287 and 482.** Call C2 stands, so **287 is Skipped** (no per-line font size). Row 482 becomes a background on the Text block in
   **brand-kit colours only**.
6. **Row 618.** Build the peer check (who verifies), and **keep the word "approval"**.
7. **Row 620.** The signing record **folds** to one line ("Signing record ›") on the client's copy and is never removed. Also build bigger
   boxes and the time beside each signature.
8. **Rows 514 · 515.** Once one quote on a lead is signed (or confirmed), **the other quotes' client links close**.
9. **Rows 634 · 635.** **Ask the studio** (Dyel's revised-quote and VO formats).
10. **Rows 420 · 501 · 457.** **Ask the studio** first.
11. **E0/E1 = two grades offered to the client.** This is not Optional, so it is the large build. His note: "think through and ideate".
    **The areas key lives on the lead**, edited from a "Home & areas" section in the quote editor. Both are drawn before building.
12. **Row 367** (the assign snackbar's words) is fixed with the bugs.

## His order

Module by module, **Quotes first**. Ask whenever unsure, never assume. Build it generic, across 2.0.

## Round 1, Quotes (started 2026-11-01)

The brief is `.claude/calm-build/uq/brief.md` (git-ignored). There are five worktree packages from `921dbd8a`:

| Package | Scope | Rows |
|---|---|---|
| **QP1** | The Items table's print | 493 · 518 · 619 · 519 · 546 · 520 · 521 · 524 · 529 · 540 · 563 |
| **QP2** | The other blocks, fields, signatures and the template editor | 406 · 486 · 580 · 481 · 482 · 537 · 556 · 558 · 621 (alignment) · 479 · 491 |
| **QS1** | Payment terms, numbering and a new line's quantity | 554 · 414 · 522 · 494 |
| **QS2** | Lists, client links, the signing page, comments, the Price book and ⌘K | 612 · 514 · 515 · 620 · 463 · 512 · 551 · 367 |
| **QD** | The proposal page for the eight design items | 412 · 614 · 615 · 499 · 590 · 513 · 500 · 588 · 572 · 577 · 644 · 510 · 643 · 419 · 600 · 565 · 511 · 281 · 526 · 564 · 570 · 617 · 498 · 575 · 509 · 568 · 593 · 574 · 502 · 609 · 349 · 613 · 618 · 651 · 621 · 623 |

**Not built in this round:**
- 287: Skip.
- 605: Later.
- 420 · 501 · 457 · 634 · 635: ask the studio.

## His answer to the first wave's 16 questions and to the proposal page (2026-11-01, evening)

"Go with all your recommendations." The page has no picks saved, so every recommendation on it stands, as do its questions a–e and the 16 first-wave answers.

**The first wave's 16:**
1. Print as › A package (row 521).
2. Unprinted and hidden lines count in their section's sum.
3. The view-only link closes too.
4. The signing record prints compactly after the signatures.
5. One new kit colour, "Second accent".
6–16. Kept as built.

**The proposal page:**
- **a.** Two grades are set in Settings › Quotes & pricing. The signed copy prints only the chosen grade.
- **b.** The lead's Floor area is the rooms' total. The lead page shows the rooms read-only.
- **c.** Second accent. "R1" shows only when the number carries a revision suffix.
- **d.** Owners and Admins still approve any quote. The choice reads "Another member on the lead".
- **e.** A "To countersign" chip. Contracts and bundles are included.

**The studios' open questions on the page** stay open. The build takes the page's recommendation as the default and lists each one under *Waiting on the studio*.

**The build waves, all from the combined first wave (`fbbe9c64`, a WIP base on the `uat-quotes-2026-11-01/LAND` branch):**

| Wave | Package | What it builds |
|---|---|---|
| A | F | the 16 answers' changes |
| A | R5 | revision marks |
| A | R8 | countersign |
| A | R7 | peer approval and checks |
| A | R6 | client vs internal, and markup |
| B | — | build-ups with sub-lines, then the areas key |
| C | — | two grades |
