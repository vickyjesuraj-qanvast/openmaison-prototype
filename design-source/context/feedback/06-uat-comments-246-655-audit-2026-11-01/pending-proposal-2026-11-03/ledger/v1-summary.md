# V1 — every line 1.0 built since 15 Oct, checked against 2.0 (2026-11-03)

The ledger is `v1-ledger.json` beside this file: **119 rows**, one per 1.0 job. Reader A's 85 come first in their order, then two jobs I
split out of the d08175e87 batch (`A-66a`, `A-66b`). Reader B's rows follow (`B-1`…`B-30`), with the classify-only branches as their own
rows. Each row has a `ref` field that points back to the reader's row.

I read both repos read-only. 1.0 was read through git only (`git log`, `git show` on `origin/*`). 2.0 was read from main's working tree.

## 1 · Completeness

**Method.** I took every non-merge commit on every `origin/*` branch except `round6/*`, and kept the ones whose committer date *or* author
date is on or after 15 Oct (IST). I filtered by date, not with `git log --since`. That flag stops walking early: it shows 49 commits on
`port/urbanhome-ready` where there are 56.

| Branch | Commits since 15 Oct | Accounted for by |
|---|---|---|
| `feat/parametric-integration` | 88 (87 own + `15b028b6f`) | B, as a whole, plus its generic commits |
| `port/urbanhome-ready-2026-10-15` | 56 | A |
| `urbanhomedemo` | 26 (all also on urbanhome-ready) | A. The reader said 24; there are 26. |
| `deployment/qanvast` | 33 (24 own + the 9 Dyel and Spaces commits) | B (24), A (9) |
| `port/styleid-uat-2026-10-26` | 12 (3 own) | A |
| `port/idl-pricebook-2026-10-26` · `fix/login-country-picker` | 10 each, none their own except `3e2b07709` | A / B |
| `billing-app` | 7 | B, as a whole |
| `port/spaces-studio-2026-10-22` · `dyel/quote-approval-gate` | 6 · 3 | A |
| `quotes/port` · `r5/plg` · `deployment/plg` | 1 · 1 · 1 | B |

That is **189 unique commits**. Every one of the 95 outside `feat/parametric-integration` and `billing-app` is named by hash in
`reader-a.md` or `reader-b.md`. The two other branches are classified as a whole. **No commit is unaccounted for**, so I added none.

I also read all 88 parametric subjects. The generic ones are `B-24`…`B-29`. `37e6bc913` is a draft incentive-commission spec for Livspace.

**Outside the window, noted only:**
- `deployment/plg` has two growth-digest commits from 12 Oct (`c03360978`, `e14284ece`). They are Platform admin, and no sweep ever
  recorded them.
- `quotes/port` and `r5/plg` carry commits from 14 Oct, made after the previous sweep's tips. They port 2.0's own REG-7xx…8xx into 1.0.

## 2 · Counts after my check

| Status | All | Reader A (+2) | Reader B rows |
|---|---|---|---|
| Built | 66 | 51 | 15 |
| Built in another form | 12 | 8 | 4 |
| Decided | 7 | 6 | 1 |
| Gap | 12 | 10 | 2 |
| Studio data/setup | 2 | 2 | 0 |
| Excluded | 20 | 10 | 10 |
| **Total** | **119** | **87** | **30** |

I checked each Built and Built-in-another-form row against 2.0's code at the cited place, or found the right one. **113 rows verified
"yes" and 6 "partly"**: A-4, A-11, A-17, A-49, A-66 and B-8. Decided, Excluded and Studio-setup rows were checked against their REG,
pick or decision. All the cited REGs exist in `REGISTER.md`.

## 3 · Rows I changed

- **A-4 `88f92d94a` (Spaces, rows 354 · 355): Built → Built in another form (verified partly).**
  - 2.0 has (a)(b)(c) marks and "Not printed" for the percentage (REG-2314).
  - The mark already sits in a narrow column of its own in the Table look (seen on the Preview while drawing card `v1x-pay-mark`), so
    1.0's *marker column* is built. (The first version of this summary said it was missing; corrected.)
  - It lacks the *auto* percent: skip the % only on stages whose words already say it.
- **A-49 `43c120f0d` (Urban Home): Built → Gap (verified partly).**
  - The quote's Price book dialog and the Add Item list show the vendor.
  - They don't show the item's cost: both show cost + markup as the price, for every viewer.
  - An unpriced item reads "S$0.00", where 1.0 reads "No sell price".
  - The reader's line "cost shows to members who see costs" is not true of these lists.
- **Added A-66a (Gap), split out of `d08175e87`.** 1.0's batch fixed its own tracker row 507, which is 2.0's row 420. See §4.1.
- **Added A-66b (Decided), split out of `d08175e87`.**
  - 1.0's template text editor gained a background colour in hex, a text colour and a font size inside the text.
  - 2.0 decided against these: kit colours only (REG-556, call C2, REG-3645), and no size inside text (row 287 marked Skip).
- **Reader B's rows split where one row held two statuses:**
  - B-7a `a21b845d8` is Built and B-7b `f5cd59e12` is Built in another form.
  - B-14a `b753cb075` is Built and B-14b `e40b8a4ab` is Built in another form.
- **Reader B's other jobs became rows of their own:**
  - the opt-in found on the way (B-21, `f866ac2de`, before the window);
  - the handoff documents (B-22, Excluded);
  - the parametric branch, its generic commits, and `billing-app` (B-23…B-30).

**Verified partly but kept as Built:**
- **A-17:** 2.0 prints "8 March 2026", not "08 March 2026".
- **A-66:** the batch's two exceptions are now A-66a and A-66b.
- **B-8:** runs of spaces in a name collapse (the print uses `pre-line`), and colours come from the kit only.

**Small notes on rows verified "yes":**
- A-9: there is no "add cost" jump from an uncosted Markup cell.
- A-44: the Quotes tab's row has no direct *Send to sign*.
- A-47: the snackbar reads "Members saved", not 1.0's "Member assigned".

**Cited places that were wrong (the status still holds):**
- **The batch commits use 1.0's own tracker numbers, not 2.0's.** Reader A says Urban Home's 372–397 and 454–518 match 2.0's numbers.
  That is not true of the 16 Oct and 19 Oct batches:
  - In `5652b7047`, 1.0's 385 is 2.0's 378, and 1.0's 397 is 2.0's 422.
  - `beb07bf81` and `0a8bed424` interleave rows across 2.0's 386–458.
  - `d08175e87` runs at an offset of +5, and its 1.0 rows 507 and 508 are 2.0's 420 and 419.
- I re-mapped each batch by its own code comments and tests. Every 2.0 row they touch is built, or was 1.0's bug, apart from A-66a and
  A-66b.
- Because of the numbering, the reader's "built since" lists on A-57 and A-62 name rows those commits never touched. One example: the
  "450 Skip" on A-62 is really `d69b00afc` (A-36).
- **A-16:** "RES / COMM from the property type" is the Project Ref (`lib/quotes/refs.ts`). The quote number's "RES" is typed into its
  prefix, as in 1.0.
- **A-6:** 1.0 did it on its signing page. 2.0 does it on the confirmation link (REG-2300); its signing page never offers a pick.

## 4 · Lines that would otherwise be missed (not Built, no proposal id, not a genuine Excluded)

Cards drawn since: A-66a → `v1x-part-cents` · A-49 → `v1x-book-cost` · A-4 → `v1x-pay-mark` · A-17 → `v1x-date-zero` · B-8 →
`v1x-name-spaces` · A-66b folded into `v1-hex`. Only A-41 (studio setup) is left with no id.

### 4.1 A-66a · A part priced below a cent (`d08175e87`, 2.0 row 420, Urban Home)

**What a studio meets.** Urban Home's bathroom build-up includes 46 × 3.325 of raw material. In 2.0 the line totals S$779.68; their
sheet says S$779.45. 2.0 keeps cost in whole cents (`quote_items.cost_minor`), so 3.325 is stored as 3.33. That is exactly the drift they
reported.

1.0's test "row 507 — component roll-up keeps full component precision" answers 2.0's held question 420 ("a quantity or a rate?"): it is
a rate. Row 420 can therefore leave the held list's "ask the studio".

**Smallest build.** Let a part's unit cost hold up to 4 decimals, and round only the line's total. This needs an additive column, for
example `quote_items.cost_rate`, read by `rollUp`, with the Cost cell taking 4 decimals on parts. Book parts in
`price_book_items.lines_json` need the same. Size M, one additive column.

### 4.2 A-49 · Cost in the quote's Price book lists (`43c120f0d`, Urban Home)

**What a studio meets.** Urban Home prices cost-first (R6). When they browse the Price book from a quote, they see each item's price and
vendor, but never its cost. An unpriced item reads "S$0.00".

**Smallest build.** Add "Cost S$x" to the meta line of `price-book-dialog.tsx` and of Add Item (`items-table.tsx:1057`), only for
`Viewer.costs`. Show "No sell price" for a 0 price, or keep S$0.00: that is Vicky's call, because REG-2346 makes S$0 a deliberate price.
Size S, no schema change.

### 4.3 A-4 · The "auto" percent on the Payment schedule (`88f92d94a`, Spaces)

**What a studio meets.** A schedule where only some stages' words carry their % prints it twice ("Before the words") or not at all. The
(a)(b) mark already has its own narrow column in the Table look.

**Smallest build.** One more choice under *The percentage*: "Before the words, unless they say it" (1.0's `textContainsPercent`). Size S,
no schema change.

### 4.4 A-66b · Free colour and size inside template text (`d08175e87`, rows 482 · 487 · 488 · 287)

These are already Decided: kit colours only (REG-556, call C2) and row 287 marked Skip. **Fold this row into `v1-hex`**, because it is
the same kit-only rule, applied to the template's Text block. There is nothing to build unless the hex call reverses.

### 4.5 A-41 · Urban Home's House Style and T&Cs from their workbook (`4dac80b9c`)

This is studio setup at go-live (held list Cut 2 §3), and 2.0 can already hold it. There is nothing to build; it is listed only because
it has no proposal id.

Every other line that is not Built carries one of the proposal ids, or is a genuine Excluded: Platform admin, countries or the India
market on hold, deployment, tests, 1.0-only bugs, or handoff documents.
