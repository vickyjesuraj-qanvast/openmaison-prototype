# Urban Home's tab vs 2.0: everything but Quotes (2026-11-21)

**Slice:** 136 rows, every item whose Product area is not "Quotes". That is 128 rows from UAT comments 365–658 and 8 Tech Requests rows (33–40, UHD-243…250). The 41 rows with an empty area were placed by their words, marked "(placed)" in `area`. Nine of those are about quotes or contracts.

**Method:** each row starts from the 1 Nov verdict (`verdicts.json`) and is checked against today's code on main, using a grep or read of the file the claim rests on. Every row's verdict, evidence and 1 Nov verdict are in `audit-rest.json`. The sheet's status and tester comments are about 1.0.

## Counts

| uh2 | Rows |
|---|---|
| built | 93 |
| n/a (1.0-only bug or ops item) | 36 |
| decided (his Skip / Later / a REG) | 7 |
| partly | 0 |
| missing | 0 |
| unclear | 0 |

**Missed: none.** Every row the 1 Nov audit called partly, a gap or a question was built afterwards, or he decided on it. That is 41 rows, and the code confirms each one. The builds were:

- the Leads round LA · LB · LC;
- Projects on the move PK1–PK4;
- round 4's PJ · FN · SH · CC;
- the pending pass;
- waves A–C on quotes;
- Cut 9.

## Decided, so still not what Urban Home asked (not missed, but worth knowing before their next call)

| id | row | Their ask | Where it stands |
|---|---|---|---|
| UHD-075 | 439 | Red counters should clear on a visit; red is too alarming, use a softer colour? | His Skip on 439. REG-3413 made the counts red dots that clear only when the items are handled, and REG-5475 (19 Nov) made every count a dot. The "softer colour" question is new in the sheet (see below). |
| UHD-086 | 450 | Urban Home's full logo at the top left | His Skip on 450 and on the white-label theme. |
| UHD-195 | 602 | Marketing needs more set-up access (list to come) | Later. Since then the roles editor (REG-4922…4930) lets an Owner widen a role or one member, so their answer may need no code. |
| UHD-196 | 603 | Emma (an Owner) and Marketing need set-up | Emma's half is built (every Owner runs Settings). The Marketing half is Later. |
| UHD-198 | 605 | WhatsApp notices from Urban Home's own number | Later (decisions #2), because it needs the developers' WhatsApp set-up. |
| UHD-237 | 653 | Xero: what do we need from the client | His Skip. The real connection belongs to the developers (`setAccountingProvider`). |
| UHD-241 | 657 | Move a lead's stage backwards (Won → Quote Sent) | REG-132, "No moving back": a passed stage opens read-only with Edit, and the server refuses the move (`moveRefusal`, REG-4997). |

## New items (not in the 1 Nov audit)

Three rows from 656–658:

- **UHD-240 (656)** asks for an upload option for a signed quote at Won. **Built:** the Won step's Signed quote has a *From system · Upload* tab, with the Quote amount (`components/leads/move-stage/panels.tsx:783-798`).
- **UHD-241 (657)** asks to move a stage backwards. **Decided:** REG-132.
- **UHD-242 (658)** says a project or lead takes about 5 s to open. **n/a:** this is 1.0's live speed. 2.0 draws the ghost at once, and production speed belongs to the developers.

Eight Tech Requests rows:

| id | Their ask | Verdict | Where in 2.0 |
|---|---|---|---|
| UHD-243 | Revisions after approval, struck lines | built | Revise and R5 revision marks |
| UHD-244 | One selling line, 3-part cost | built | Parts, B34 |
| UHD-245 | Own number sequence | built | Settings › Quotes & pricing numbering |
| UHD-246 | Xero tutorial video | n/a | A support deliverable. The Xero card says what is pushed. |
| UHD-247 | Excel export | built | Download as Excel |
| UHD-248 | Sales dashboard | built | Reports › Leads › Sales, S45A |
| UHD-249 | Project summary in their format | built | 1.0's req. B3 is three Projects-list columns, built in S45A as Source · Signed on · Value before GST |
| UHD-250 | Contractor dashboard | built | S45B. The exclusivity ask was decided: built for every studio. |

Three rows where the sheet's words now ask something the 1 Nov verdict didn't consider:

- **UHD-060 (424)**, tester: "no task suggestions appeared anymore". 2.0 at a desk always opens Suggested tasks after a Contacted save, so it is fine there.
- **UHD-061 (425)**, tester: "description removed instead of optional; can't assign to one or multiple people". 2.0 has both: Notes in the panel, and Members with several picks.
- **UHD-075 (439)**, Details: "red still looks too alarming — use a softer colour?". 2.0 is red by decision.

## Tester comments that matter for 2.0

- **Hidden columns may not be found.** UHD-044 (408): "Didn't find it — take me through it once." 2.0 has the same risk on purpose. The Qty · Leader checked · Remarks columns on By site start hidden in Column settings (his call #3, after their C-2). UHD-249's three Projects columns also start hidden.
  - If Urban Home tests these, point them to Column settings. Otherwise they will report "not built" again.
- **UHD-060 (424):** on a phone or upright tablet, the log sheet moves a New lead to Contacted with a call-back preset and no Suggested tasks. This is by design (Leads on the move L2). It does show the symptom the tester described, so expect the question again if they test on a phone.
- **UHD-075 (439):** the "softer colour" question has never been put to him as such. The red is REG-3413 / REG-5475's choice. He may want to answer it directly.
- **The rest are 1.0-only** ("nothing has changed", "can't see no workscope", "check QR codes change"). 2.0 doesn't have those problems: UHD-067, UHD-020 and UHD-179 were each checked.

## 1 Nov verdicts that were stale

- UHD-182 (589) and UHD-193 (600) were "n/a" because 2.0 had neither two grades nor build-ups. Both exist now.
  - UHD-182: a zero quantity and zero price prints empty money cells (`printsNoMoney`, Cut 9).
  - UHD-193: Add a part / Break into parts always gives an editable part (REG-3912).
- UHD-150 / 151 (514 / 515) were questions. They are built now: once one quote is Confirmed or Signed, the other quotes' client links close.

## Found on the way (not their ask)

- The schedule templates gallery and editor still say "n weeks"; the Lead ↔ Project parity rule (REG-1381…) says "n days, never weeks". This was already noted on 1 Nov.
  - `components/company/templates/schedules/schedule-templates-gallery.tsx:21`
  - `components/company/templates/schedules/schedule-template-editor.tsx:176`
- UHD-093 (457): the accounting-package invoice layout is built. Urban Home still has to answer whether their "draft invoice" is a pro-forma they send to the client. 2.0's Draft is internal (held list, cut 2).
