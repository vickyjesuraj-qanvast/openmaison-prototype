# UAT rows 246–655: a row-by-row audit against OpenMaison 2.0 (2026-11-01)

**Who asked, and why.** Vicky (he/him) is the product designer and owns the repo `/Users/vicky/Documents/GitHub/openmaison-prototype`
(OpenMaison 2.0, a Next.js prototype). The studios tested **OpenMaison 1.0** (the live PLG product). His team logs their comments in the
"UAT comments" tab of a Google Sheet. His words: "go through … from row number 246 to 655 and report me what is already been built in 2.0,
new, duplicates, and if there are any across the modules … I don't really want to miss anything … it's from 1.0 but I want you to audit in
depth in 2.0 and report module by module." This is a **report only**. He reviews it, then decides what to build.

**Read-only.**
- Don't edit any file in the repo.
- Don't run `next build`, and never touch ports 3000 or 3001.
- If you must see a screen, read the code. You may also look at banked screenshots under `design-source/verify/**`.

## Your input
- **Your slice:** `slice-<U>.json` in this folder. One object per sheet row, with these fields:
  - `row` (the sheet's row number), `studio`, `type`, `observation`, `detail`, `omFeature`, `severity`;
  - `status1_0` (1.0's team status: "Fixed", "Done - Deployed"… This is 1.0's status, NOT 2.0's), `resolution`, `afterSecondUAT`;
  - the media links.
- **The Urban Home owner's notes** in `urban-home-notes.md` (this folder). Many of them are also sheet rows from 639 onward. Cross-reference
  them.

## How to judge each row against 2.0
Read `CLAUDE.md`, especially its **Map**, to find where each 2.0 module lives. Then read the actual code. Don't trust a summary.

Useful history:
- `design-source/context/feedback/05-uat-comments-246-364-triage-2026-10-15.md` covers rows 246–364, which were triaged and built on
  2026-10-15 as S44*. Its outcomes are in `design-source/context/parity/30-pending-modules-build-2026-10-11/steps/outcome-S44*.md` and
  `outcome-S45*.md`; S45 is Urban Home's dashboards, Contractors and the Sales report.
- The other feedback records in `design-source/context/feedback/`, and `design-source/REGISTER.md` (grep a feature's words).
- The calm UI build (`design-source/context/ui-audit-2026-10-27/`) and the restore that brought its removals back
  (`…/build/restore-2026-10-31/README.md`).

  **Judge 2.0 as it is today, on main at `921dbd8a`.**

**Give every row exactly one verdict:**
- `built`: 2.0 already does what the row asks. Name where (`file:line` or the REG).
- `partly`: some of it is there. Say exactly what is missing.
- `gap-feature`: 2.0 lacks the feature.
- `gap-bug`: the 1.0 bug's equivalent would also happen in 2.0, by reading the code.
- `gap-ux`: 2.0 has it, but the row's UX complaint also applies to 2.0's version.
- `not-applicable`: a 1.0-only defect or shape that 2.0 doesn't have. Say why: different design, no such control, etc.
- `question`: an open question for the studio or Vicky, with nothing to build until it is answered. Phrase the question.
- `duplicate`: the same ask as another row. Give `duplicateOf`. Still say whether 2.0 has it.

**Also:**
- **Duplicates.** Look for duplicates within your slice, and note likely duplicates outside it as `seeAlso`, with a row number if you can tell.
- **Cross-module impact.** Record it in `crossModules`, e.g. a quote change that shows on the client portal, in Finance or in Projects.
- **Urban Home's notes.** If a row matches one, put its id in `ownerNote`, e.g. "Q-N5b".
- **Data and demo.** Rows that are about the demo data, onboarding or configuration rather than product behaviour get the verdict that fits
  plus `"kind": "data-or-setup"`.

## Output: `out-<U>.json` in this folder
An array of objects, one per row, in row order:
```
{ "row": 412, "studio": "Urban Home", "module": "Quotes › Items table",   // 2.0's module · area (Leads, Quotes, Quote templates, Contracts,
                                                                         // Projects, Client portal, Finance, Price book, Company, Settings, Dashboard, Shell, Tools…)
  "ask": "one plain sentence: what the studio wants",
  "verdict": "partly", "evidence": "components/quotes/editor/items/item-row.tsx:120 — sums per section; no E0/E1 price set",
  "missing": "what 2.0 would need (empty when built / not-applicable)",
  "kind": "feature | bug | ux | question | data-or-setup",
  "duplicateOf": [], "seeAlso": [], "crossModules": ["Client portal"], "ownerNote": null,
  "effort": "S | M | L | null",            // your estimate of the 2.0 work, null when nothing to build
  "confidence": "high | medium | low" }
```
- Write it with a script as you go, so a usage limit doesn't lose your work. Append and save after every ~10 rows.
- **Every row in your slice must appear.**
- Plain English, short. Product words as 2.0 says them: Members, Client, Price book, Payments, Issues, Approvals.

**Your final message, short:**
- the counts per verdict;
- the 5–10 most important gaps;
- the duplicates;
- anything that looked important that you couldn't decide.
