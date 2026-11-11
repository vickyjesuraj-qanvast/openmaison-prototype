# UAT comments, rows 246–655, against 2.0 (2026-11-01)

**His ask.** Go through the "UAT comments" tab of `1nRylNpelEd8eo5gYXgE7YMI7kzL03qQm7OERjhw8I_k` (gid 434902554), rows 246 to 655,
together with Urban Home's own notes (three screenshots). Report module by module what is already built in 2.0, what is new, what is
duplicated and what crosses modules. It is **a report only**: he reviews it, then the team plans what to build.

**The review page:** https://claude.ai/artifact/R9nLJKQK92oHaXJS6AQSS4. It has every row, its verdict and evidence, 15 themes, Urban Home's notes,
and the duplicates and cross-module index. His Build / Later / Skip / Ask studio picks and his notes are kept in its database, in the
collection `picks`, as docs `r<row>` and `t<theme>`.

## How it was done
- The 410 rows were split across five read-only reviewers (`brief.md` is their contract):
  - U1: quotes and templates, rows 246–364, the 15 Oct S44 rows re-checked;
  - U2 and U3: the Urban Home, Style ID, Builders Plus and Dyel quote rows;
  - U4: Leads, Dashboard, notifications, access, Company, Settings and Maison AI;
  - U5: Projects, the client portal, Contractors, Finance and Compliance.
- Each row got one verdict, with the file or REG it rests on. Rows were judged on main at `921dbd8a`, after the calm build and the restore.
- The verdicts were merged and spot-checked in the code:
  - ⌘K's stored status words;
  - the AI brief's "keys not collected yet";
  - the Won split's green total.
- The sheet's status column is 1.0's team's. "Fixed" there says nothing about 2.0.

## The numbers

| Verdict | Rows |
|---|---|
| Built in 2.0 | 210 |
| 1.0 only (a 1.0 bug or screen 2.0 doesn't have) | 77 |
| Partly there | 62 |
| Gap: feature | 21 |
| Gap: UX | 7 |
| Gap: bug | 2 |
| Question | 11 |
| Duplicate | 20 |

By studio: Urban Home 236, Dyel 50, Style ID 43, Spaces 37, IdesignerLab 28, others 16.

## The themes (the page's "What you may have missed")
1. **"Simplify" is the loudest message** (Urban Home G-2, Q-0, L-1, C-2), and the restore of 31 Oct just brought everything back. Decide the
   two together.
2. **Mockups before building** (G-1).
3. **E0 / E1 pricing:** whether it is the same as Optional (row 615) decides whether this is a large build.
4. **Revision marks:** Urban Home (R-numbers, no colour), Style ID (blue ink) and 2.0 (coloured words) conflict. Bug: a struck line keeps
   its number (563).
5. **Quote rules:** peer verification (Q-B5), payment-terms change requests (Q-B2), markup defaults by trade (Q-B3), checks at send.
6. **The internal workspace vs the client output:** derived cost columns, a client quantity in words, the halves looking different.
7. **Areas key, build-ups, sub-lines** (Q-N6, Q-N3, Q-N4): large, and they found 1.0's versions complex. Design study first.
8. **What the homeowner sees** (O-1, O-2): files, the portal, the signing record.
9. **Projects on a phone** (P-1): the remaining module "on the move".
10. **White-label:** their logo, their WhatsApp number.
11. **Small 2.0 defects found** (390, 436, 463, 447, 388, 468, 583, 563, 537, 556, 473, 631, 416, 367).
12. **Style ID's print:** summary page, black grand total, "(cont'd)", the numbering format, masked NRIC.
13. **Money:** a bill checked by the project's designer, a discount as a %, VOs on the plan, Vendors' columns explained.
14. **Reports filters, quieter email, screenshots that are read.**
15. **38 setup and data rows for onboarding.** Urban Home's C-3 (row 413) is optional items, and 2.0 already has them.

## Files
- `uat-comments-rows-246-655.csv`: the sheet's rows as exported, with their row numbers.
- `verdicts.json`: every row's verdict (module, ask, verdict, evidence, missing, duplicates, cross-module, owner note, effort, confidence).
- `brief.md`: the reviewers' contract. `urban-home-notes.md`: the owner's notes, transcribed with ids.
- `review-page.html`: the page as published (removed from the folder 2026-11-11; in git history before `203e92b4`).
