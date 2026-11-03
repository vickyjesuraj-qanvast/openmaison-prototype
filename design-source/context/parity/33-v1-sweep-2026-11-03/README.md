# 1.0's branches since 15 Oct — what 2.0 still lacks (2026-11-03)

Vicky's "yes" (2026-11-03) to list 1 of the pending items: read 1.0's branches that moved after the 15 Oct sweep
(`30-pending-modules-build-2026-10-11/s42/sweep-newer-branches-2026-10-15.md`). Read-only, through git only, by two readers:

- **`reader-a.md`**: the studio ports (`port/urbanhome-ready-2026-10-15`, `port/spaces-studio-2026-10-22`, `port/styleid-uat-2026-10-26`,
  `dyel/quote-approval-gate`). 68 commits read as 85 jobs: Built 53 · in another form 7 · Decided 5 · Gap 8 (+1 inside a "built in another
  form" row) · studio setup 2 · Excluded 10.
- **`reader-b.md`**: `deployment/qanvast` (minus reader A's commits), `deployment/plg`, `port/idl-pricebook-2026-10-26` (nothing of its own),
  the round-5 handoff on `quotes/port` / `r5/plg`. 27 commits: Built 13 · in another form 4 · Decided 1 · Gap 1 · Excluded 6 · handoff 2.
  Classified only: `feat/parametric-integration` (Livspace Parametric 3D × Casantro, India; a separate product, held with countries beyond
  Singapore), `billing-app` (Platform admin), `fix/login-country-picker` (countries, held). `round6/*` is 2.0 going into 1.0, so not read.

Most of what 1.0 did these two weeks answers the same studios' UAT rows 2.0 built on 1–3 Nov; the round's packages cite 23 of the commits by hash.

## The gaps (nothing built yet; each waits for Vicky's word)

| # | What a studio meets | Smallest build | Size · schema | Recommendation |
|---|---|---|---|---|
| A G-1 | Dyel: each designer's quotes approved by *their* manager | Quote approval › Who approves: "Their manager" (`members.manager_id`, falls back to Owners / Admins) | S–M · none | Build |
| A G-2 | Dyel: no Download PDF / print until approved | A studio switch, off by default; refused with its reason on every download path; approvers not held | S–M · none | Build |
| A G-3 | Excel files open as plain text; money can't be summed | The one writer (`lib/leads/export.ts`): number cells, a bold frozen header with a filter, widths, bold totals | S–M · none | Build |
| A G-4 | Urban Home: a tax invoice in their accounting package's layout (row 457) | A layout choice on the invoice paper | M · none | Hold: row 457 is "ask the studio"; show them 1.0's build as the question |
| A G-5 | At a real studio's volume (3,000 leads, 2,440 items) every row is drawn | Draw only what's on screen (listing, kanban, Price book) | M · none | The developers', with the data port |
| A G-6 | A trade's default note can't be formatted | The house rich editor on the Trade note dialog | S · none | Build |
| A G-7 | Save as template drops the quote's own "What your client sees" choices | Carry them into the template | S · none | Build (a bug) |
| A G-8 | Style ID: spec words (models, brands, sizes) bolded by a rule (row 544) | A rule over descriptions | S–M · none | Hold: ask Style ID; row 544 was left unmarked |
| A G-9 | The lead's phone changed after the contract was made; the signing code still goes to the old number, silently | One line in the send dialog + "Use {new}" | S · none | Build |
| B G1 | A S$0 line's Unit price prints "S$ 0.00" whatever "A line that costs nothing prints" says | The `unitPrice` cell in `components/templates/render/slices.tsx` | S · none | Build (a bug) |
| B G2 | 2.0's sign-up has no "send me news" opt-in (1.0's since 6 Oct) | One checkbox + its consent and date on the new studio | S · a column pair | Build, unticked (consent is given, not assumed) |

**Worth raising again:** 1.0 now offers a free hex colour per line (`e3b2433e5`); 2.0 keeps the brand kit's colours only (REG-556, kept by
REG-2383). Recommendation: keep REG-556.

**The round-5 handoff (Yash's, in 1.0) asks nothing of 2.0's code.** What it waits on Vicky for:
- sign-off on `docs/features/quote-editor-v2/copy-for-vicky.md`;
- four product questions: the Unseen scope, the untouched-lead delay, the ownership-passing hint, renaming contracts numbered "…2";
- under its rule P-1, a home for about 70 things 2.0 left out on purpose (`reader-b.md` §5).

Two of its claims are out of date (`/pricing` lands on the website's Pricing page since S46D; revision marks were built in S44F). It also uses
the wrong pronoun for Vicky.
