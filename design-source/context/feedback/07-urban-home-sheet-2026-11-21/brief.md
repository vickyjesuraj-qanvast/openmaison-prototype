# Urban Home's tab of the Studio UAT & Requests Tracker vs 2.0 — what we missed (2026-11-21) — brief

Vicky (he/him, the product designer who owns this repo) asked: "go through the below feedback sheet for their overall feedback and see what all
we missed … this tab is Urban Home's point of view". **Report only — change no code, write nothing in the repo except your output files.**

## The source
- `/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/uh-sheet/urban-home.csv` — the "Urban Home Design" tab of the
  "Studio UAT & Requests Tracker" (sheet `17_hlx8IPsjaG8PTVNJNm-igfjXYd5qjf7ZnckcO6GRc`). 274 rows: UHD-001…UHD-249 are real items, UHD-251…275
  are empty placeholders (skip). Columns: ID · Overall status (1.0's team status: Fixed & verified · New, not picked up · Pending UAT · Failed UAT ·
  Waiting on client · Closed, no action) · Workstream · Observation / request · Details · Type · Product area · Severity · Date added · Filed by ·
  TECH columns · UAT rounds 1–3 (tech fix notes, tester result, tester comment) · Notes · **Moved from** ("Master Tracker > UAT comments, row N",
  N = 365…658, or "Master Tracker > 5. Studio_Tech Requests_Tracker, row N").
- **Every status and tester comment is about 1.0** (Urban Home's live system: 1.0's Urban Home branch / Yash's PLG port), not about this repo
  (2.0, the prototype). A "Fixed & verified" row is fixed in 1.0 — 2.0 must still be checked.

## What we already know (start from it, don't redo it)
- The 1 Nov audit of UAT comments rows 246–655: `design-source/context/feedback/06-uat-comments-246-655-audit-2026-11-01/` — `verdicts.json`
  (one entry per row: verdict built / partly / gap / question / n/a / duplicate, evidence, missing), `README.md`, `picks-2026-11-01.json` (Vicky's
  Build / Skip / Later per row and theme), `decisions-2026-11-01.md`, `held-questions-cut-1…`, `held-questions-cut-2…`, `pending-pass-2026-11-03/`,
  `pending-proposal-2026-11-03/` (98 cards, all "As recommended", with `built-2026-11-03/`), `urban-home-notes.md`.
- What was built since: `design-source/REGISTER.md` (search by the row number — rows are cited as "row 412", "rows 412 · 614", "UAT 412" — and
  by subject), `CLAUDE.md`'s Map (the entries "The studios' UAT rows 246–655 …", "The simplify pass", "The pending pass", "The pending calls build",
  Cut 8, Cut 9, the menu, To-dos round 2, the to-do consistency round, the Calm screens round 3), `FROM-1.0-TO-2.0.md`.
- The code is the truth for "is it in 2.0 today": check it (grep / read) before you say built.

## Your slice
{SLICE}

## For each item, decide
- `uh2` — where 2.0 stands TODAY: `built` (the ask is met; cite file:line and/or REG) · `partly` (say exactly what's missing) · `missing` (not in
  2.0, and nobody decided against it) · `decided` (Vicky decided not to, or differently — cite the REG / decisions file / his pick) · `n/a` (a 1.0-only
  bug or a 1.0 ops item with no 2.0 counterpart; say why) · `unclear` (the ask can't be read; say what's needed).
- `new` — true when this item is NOT covered by the 1 Nov audit: rows 656–658, the Tech Requests rows, or a row whose Details / Notes / tester
  comments now ask for something the 1 Nov verdict didn't consider (quote the new words).
- `tester` — a one-line summary of what Urban Home's testers said in the UAT rounds when they failed it or commented (empty if nothing) — and
  whether 2.0 has the same problem.
- `missed` — true when it is a real ask that 2.0 does not meet (missing / partly) and was not consciously decided against. These are the point.
- `recommend` — for a missed item: one line, what 2.0 should do (generic for every studio — none of Urban Home's asks becomes code only they get).

## Output
`/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/uh-sheet/{OUT}.json` — an array, one object per item:
`{ "id": "UHD-012", "row": 377, "area": "Quotes", "ask": "<their ask in one plain sentence>", "uh1": "<Overall status>", "uh2": "...", "evidence": "...",
"missing": "...", "new": false, "tester": "...", "missed": false, "recommend": "..." }` — then a short `{OUT}.md`: the counts by `uh2`, the missed
items grouped by module (id · ask · what's missing · recommendation), the `new` items, and the tester-comment findings that matter for 2.0.
Plain, short words. Reply with a 10-line summary: the counts and the missed items' ids.
