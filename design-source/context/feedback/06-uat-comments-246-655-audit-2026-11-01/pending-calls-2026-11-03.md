# Vicky's open calls, numbered (2026-11-03)

Put to him on 2026-11-03 after Cut 2 (`a430421d`), with a recommendation each. He answers "as recommended" or by exception. Nothing here is
built until he does. Sources: Cut 2's held list §2d, the restore's ▲ (`ui-audit-2026-10-27/build/restore-2026-10-31/README.md`), the
on-the-move outcomes, `FROM-1.0-TO-2.0.md` §9, and the 1.0 sweep (`design-source/context/parity/33-v1-sweep-2026-11-03/README.md`).

**Superseded the same day by the drawn report** (his "detailed report with your recommendations and visual proposals for each item before
building … every line item 1.0 newly built"): `pending-proposal-2026-11-03/` (README, one card per item in `items/`, the page
https://claude.ai/artifact/Ckp9xPeWAJbmxxQkYRNorP with his answers in its db `picks`). 98 cards: these 35 calls (some recommendations changed
after looking — each card's `changed`), every 1.0 line since 15 Oct checked one by one (119 rows), the five lines that check found, and
Yash's P-1 left-out list (77 rows, 21 cards). Build from the cards and his answers, not from this list.

## From the restore (31 Oct)
1. The four approved calm-build choices it reversed:
   - a. one-press Confirm a payment + Undo (R-125 / R-272) → **keep**;
   - b. Send · Confirm · Remind for every viewer (R-275) → **back to C-93**: only whoever runs the books; others get Open;
   - c. one-press Mark as sent, the snackbar offering the stage move (R-192 / R-193) → **keep**;
   - d. the phone's docked note composer (R-63) → **keep**.
2. ~17 old problems back with their rows (R-182 mixed units summed, R-175 "0%"/"9" on new lines, R-178…180 the long line ⋮, R-197 follow-ups on
   Confirmed / Signed, R-200, R-203, R-225, R-16/17, R-05, R-08, RS6's cut-offs, R-41/55, R-73/77/87, R-76, page lengths, R-114) → **fix each
   without taking away what came back; the fix list shown first**.
3. "Open to new leads" vs "Take new leads" (R-12) → **"Open to new leads" in both**.
4. Profile's two Saves → **the header's back to "Save changes"**.
5. The second doors in ⋮ beside the restored originals → **keep**.
6. A signed quote's lines and T&Cs / Notes still editable → **lock them once Confirmed or Signed; changes through Revise; refused on the server**.

## Leads and quotes on the move
7. Undo on Approve All Clean → **no** (it would hard-delete the leads just made; they can be deleted from the listing).
8. A dialog's 12px subtitle on a phone → **14 on ≤767, in the house head**.
9. Send ▾ in the Preview's bar on a phone → **no, it stays in the foot**.

## Projects and the whole-app audit
10. A way to the timeline on an upright tablet's Schedule → **"Show as timeline" in ⋮**.
11. Activity's day marker → **left, at the rail over the times**.
12. One Notes glyph for logs (reverses REG-278) → **no**.
13. Day markers 40 instead of 48 → **yes**.
14. Create in ⋮ for the lead on a touch tablet too (P-07) → **yes**.
15. Phone cards at 768 upright on the Projects listing (P-11) → **no, keep the five columns**.
16. `interactive-widget=resizes-content` (P-15) → **yes, after a check of every sheet and form on a phone**.

## Smaller ones
17. Draw the website's module FAQs → **yes**.
18. A studio-wide "everyone gets a daily digest" switch → **no**.
19. An upgrade nudge after five active minutes (T1) → **no**.
20. A not-found layout per kind of record (P-22) → **no**.
21. A demo history so the AI briefs show figures → **yes, a repair with every trail, then the baseline**.
22. A place field on the Met step → **no**.
23. The sample look pictures at quality 80 (~−40%) → **yes, if they look the same at card size**.
24. `FROM-1.0-TO-2.0.md` §9 → **#1 revisions into `quote_versions` · #2 `preview_token` → `view_token` · #4 accounting-only → Accounting ·
    #8 all 394 furniture models into the planner's library**.

## 1.0 since 15 Oct (the sweep's gaps)
25. Dyel: approval by the designer's manager → **build** ("Their manager" under Who approves).
26. Dyel: no Download PDF / print until approved → **build, a studio switch off by default**.
27. Excel exports as plain text → **build** (number cells, bold frozen header, totals).
28. Urban Home's tax-invoice layout (row 457) → **hold: ask the studio**.
29. Every row drawn at real volumes → **the developers'**, with the data port.
30. A trade's default note with formatting → **build**.
31. Save as template drops "What your client sees" → **build (a bug)**.
32. Style ID's spec words bolded by rule (row 544) → **hold: ask Style ID**.
33. A contract's recipient number no longer the lead's → **build** (one line + "Use {new}").
34. A S$0 line's Unit price prints "S$ 0.00" → **build (a bug)**.
35. Sign-up's "send me news" opt-in → **build, unticked**.

Also raised: 1.0's free hex colour per line → **keep REG-556**. Yash's round-5 handoff waits on him for `copy-for-vicky.md`, four product
questions and the ~70 left-out items (`33-v1-sweep-2026-11-03/reader-b.md` §5).
