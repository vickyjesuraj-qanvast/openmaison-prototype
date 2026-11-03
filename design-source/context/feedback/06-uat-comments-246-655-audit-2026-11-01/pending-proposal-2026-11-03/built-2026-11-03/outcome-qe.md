# QE — Quotes: the Items table and the editor (the pending calls build, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-QE` from `d3cb40e5`, uncommitted. REG-4730…4749 (`reg.md`). Migration (generated, see §6).
Probe `design-source/verify/pending-calls/verify-pc-qe.cjs` — **72 / 72** on a production build (`next start -p 3931`, a copy of `lane.db`).
Shots banked in `design-source/verify/pending-calls/qe/` (36: every card at 1440 and 390, c06 at 768 touch too).

## 1 · Cards

**c02-r175 — built.** Discount and GST (%) stay on; a cell at its default (0% / S$0.00 discount, GST = the studio's rate) reads in the grey of
"None" (`data-muted`, `--om-color-on-surface-secondary`), Painting's 5% / a line's own rate in black ("Own rate" kept). Typing in works as before.
Reaches: the touch grid (same cells), a locked quote's read-only cells (same rule). The phone's cards show no GST; their figure shows a discount only
when there is one (as before).

**c02-r178 — built.** A line's ⋮: 13 rows — Price book › (the "From the Price book · …" note, Update the item…, Save as a new item / Save to Price
book / Propose…, Save as a personal item) · Duplicate · Copy name · Words on this line… · Show full content · Comment · Mark as optional · Print as ›
· Highlight › · No number · Add item › (gains Break into parts with its help, and Add section / Add sub-section — the drawing's order) · Move › (Up ·
Down · "Into a section" + the sections · No section) · Remove. A section's ⋮: 11 rows — Print as › gains Print as one line, Label the sub-total… (+
Remove the sub-total label when set) and Price after the contract under its words; Move › joins Move section and Move to section. Every row kept, keys
as before (the house `DropdownItem submenu`). Reaches: the row's leading + (the same Add item list — it now has the two rows too); the phone's ⋮
(five rows + More…) unchanged, its More… is the new menu. A part / sub-line's Move › holds Up · Down only (they move with their line, as before).

**c02-r182 — built.** The Sum row: one unit → Qty "1,055" + Unit "sqft"; mixed → Qty blank, "Mixed units" in grey with the house tooltip (hover or a
tap) "2,356 sqft · 102 ft run · 46 point · 7 Pieces · 5 Lot" (biggest first; a line with no unit "n without a unit"); "before discounts" under the Unit
price sum. Cost, Markup, Total, the internal columns, the count, Find's narrowing and the second grade's sums kept; the content-fit measures "Mixed
units". The phone / upright tablet have no Sum row (their pinned strip) — unchanged.

**c02-r197 — built.** Tools › Quotes and a lead's Quotes tab (one `quotes-table.tsx`): every empty Follow up cell keeps its calendar-plus at rest; on a
Confirmed / Signed quote it is the house secondary (grey) icon button, tooltip "Set a reminder — a signed quote doesn't close it for you" / "…a
confirmed quote…" (a tap shows it too); same picker, same task. `reminderWarning` in `lib/quotes/policy.ts` (follow-up.ts is server-only). The
phone's quote cards have no Follow up cell — unchanged.

**c02-r200 — built (with a Request to QP).** New quote's tiles: "10/30/30/30 · v1 · used 20 Oct '26", "20/40/40 · v1 · used 4 days ago" — the payment
template's own figures (`splitWord`). The figures come from `PickerData.splits[].word` (QP's `lib/templates/{picker,queries}.ts` — Request R1); until it
lands a preset's rows answer (`findSplit`), a studio-made split shows no figures. "Starts with …", the Default chip, Blank quote and View all unchanged.
The phone's New quote rows show "Starts with …" (unchanged).

**c06 — built.** His call 6; **reverses REG-624 Q-04 ("no hard lock") for Confirmed and Signed only.**
- *Server:* every write that changes a Confirmed / Signed quote's lines, Terms or Notes answers `{ error }` with the rule (`linesLockRule`: "A signed
  quote keeps what the client signed" (REG-3597's words) · "A confirmed quote keeps what the client confirmed" · a VO's "An approved variation order keeps
  what the client approved"): 21 item actions (adds, edits — a fold alone still lands —, removes, moves, groups, paste, Price book inserts, Match, Undo /
  redo, pricing incl. discounts / GST / Issued by / rounding, priced-after, section markups, grades, the trade vendor) and `saveQuoteText` /
  `setQuoteTextVisible`. Areas already follow Drafts only; Version history's Bring back is Drafts only.
- *Banner:* "Signed — version 1 is the agreed quote. Its lines, Terms and Notes stay as Ryan signed them; to change them, revise — this version stays as
  signed." (Confirmed: "…as Serena confirmed them…", marked or by the client; a VO "approved").
- *Items:* the note line is the lock line ("Signed — these lines stay as Ryan signed them. To change a line, revise." + Revise — new version); no
  handles, + adders, fill handles, feet, Add Item box (Export… stays), New section, Undo · Redo, Add trade / print group, Maison AI, Set a markup; cells
  read as text; a line's ⋮ = Copy name · Show full content · Comment; the bulk bar = Copy; the totals card rests (discounts, GST switch, Issued by,
  Round prices). **Create ▾ stays where the drawing keeps it; its rows wait with the rule under them** (Question 1).
- *Terms / Notes:* the lock line in a box over the words, no toolbar / Write with AI / Templates, the switch rests; the phone's sheet reads only.
- *Phone / tablet:* Items foot = one "Revise — new version"; no "+ Add to {section}", Add a part, Add a line under; the line sheet / pane read only (no
  Delete); Maison AI offers no Match / Set a markup on a locked quote; the Create strip's Price book says the rule.
- *A page left open:* the cell's save is refused, the snackbar says "Couldn't save the item — a signed quote keeps what the client signed", the lines
  are read again (value put back).
- With client stays editable; Revise, Version history, the client-view lock, comments, Files, Activity and the status menu unchanged.

**p1-c1 — built (print with a Request to QP).** The Discount cell: the Additional discount's own % ▾ / S$ ▾ before the value; S$ = off the whole line
(`discount_mode` · `discount_minor`), the tooltip "S$200.00 off this line" (drawn); switching keeps the line's total; % the default. Maths
(`lineTotalMinor` etc.), GST, totals, Copy / Export (the share it takes, so a sheet pasted back gives the same total), Price book save / insert, the phone
sheet ("Discount in" % / S$ · "Discount (S$)"), the cards' figure ("−S$200.00"), the client projection (`clientSafe` — the amount only where the price
prints). The print's Discount column shows "S$200.00"-style via QP's renderer line (Request R3).

**p1-c13 — built (data with a Request to QP).** Round prices (titled so) asks "Each line's price" | "The grand total"; the total's sentence as drawn;
Apply stores `total_round_step` · `total_round_mode`, the totals card's "Rounding · to S$10 +S$1.93" under GST, the quote's amount = the rounded total so
the payments split it, Undo on the snackbar; the touch Adjust sheet shows the same row. The print's Totals and Summary blocks print the line above the
Total (my allowed hunk in `slices.tsx`); the paper / client pages compute it once QP's `lib/templates/data.ts` passes the two fields (Request R2 — verified
with it applied). A small ✕ on the Rounding line takes it off ("The total is no longer rounded", Undo) — not drawn (Question 2). Reaches: two grades
(each rounds), Version history's Bring back, payment rules (measured by the rounded total), the second grade's live amount.

**v1x-part-cents — built (Requests to QA).** `quote_items.rate_e4`: a part's unit price to four decimals. A held % works it (S$2.50 × 1.33 = S$3.325) unless
the studio's rounding step moves the price; a price / markup typed past the cent keeps it; an amount in cents lets it go; a hand rate keeps its markup's
fraction when the cost moves. Parts' amounts from the exact rate; a built-up line adds its parts' exact amounts and rounds once (Bathroom floor
S$779.45, per unit S$16.94). Shown on a part's row (Markup "S$0.825 (33%)", Unit price "S$3.325", Margin on the exact rate) and its phone sheet; saved in a
Price book item's parts (`SavedLine.rateE4`) and carried in Copy / Export rows (4 decimals). Never printed. Requests: QA's export writer keeps the 4
decimals; QA's Price book item parts display shows them.

**v1x-book-cost — built.** For a member who sees costs: the Price book dialog's grey "Cost S$8.50" under each price; the Add Item list's "· Cost S$8.50";
a S$0 item keeps "S$0.00 / Lot" with its cost. Nothing for a member who doesn't see costs (verified with Sarah · Designer and `cost_visibility`
designer off). The phone's Price book sheet is the same dialog.

**v1x-name-spaces — built (print with a Request to QP).** The paper prints a run of spaces with its width (`keepSpaces`, QP's renderer line — Request R3;
verified with it applied) on the Preview, the PDF and the client's desk pages; Words on this line keeps the runs (`keepRuns`, it collapsed them). Single-
spaced names print as before; the plain name for search / exports unchanged. The client's phone reading cards (QA's `components/quotes/confirm/*`) —
Request R5.

**v1-contractor-per-category — built.** View by: Trade › the trade's Vendor cell ("Add vendor ▾", the trade's vendors first) fills every line of the
trade with none (one step, Undo), its row reads the vendor's GST on cost ("9% · vendor"); a line of the trade added later (any add, or a line moved into
the trade) takes it (`quotes.trade_vendors_json`). Own vendors / GST choices untouched. Internal; hidden and refused for a member who doesn't see costs.
Found on the way: the demo's directory holds "Wood Craft Carpentry" (no GST) and "Woodcraft Carpentry Pte Ltd" (GST) — `findVendor`'s name key reads them as
one, so Woodcraft's lines read "None · vendor" on lines and on the trade's row alike (REG-3873's lookup, PX's `lib/finance/model.ts`). The probe checks the
rule on Painting.

## 2 · Questions for Vicky (held to the end)

1. **c06 — Create ▾ on a locked quote.** The text says "adders … go"; the drawing keeps Create ▾. Built as drawn, every row waiting with the rule under it
   (refused in the row). *Recommend:* drop Create ▾ on a Confirmed / Signed quote (all its rows add lines) — one line to change.
2. **p1-c13 — taking the rounding off later.** The card names only Undo. Built: a small ✕ on the Rounding line (the named discounts' own remove), with Undo.
   *Recommend:* keep it — without it, a rounding can only go via Undo right away.
3. **c06 — Issued by on a locked quote.** The card lists lines, Terms, Notes and discounts; the totals card's Issued by also carries the GST switch, so it
   rests with the rest. *Recommend:* keep it resting (who issued it is on the agreed paper).
4. **c06 — section folds.** A fold still saves on a locked quote (it is the table's view, stored on the line). *Recommend:* keep.
5. **v1-contractor — duplicate vendor names in the demo** (above). *Recommend:* the demo's "Wood Craft Carpentry" either goes or `nameKey` stops reading
   "Pte Ltd" names as the same as a bare one — PX's call.
6. **p1-c1 — Export Items' Discount (%) column** gives a S$ discount as the share it takes (2 decimals) so a re-imported sheet gives the same total; the
   exact S$ is not in the sheet. *Recommend:* QA's c27 adds a "Discount (S$)" column if the studios want it.
7. **p1-c1 — revision marks.** A revision's "changed" mark (`lib/quotes/diff.ts`, `lib/quotes/editor.ts` `Diffable`) compares a line's discount %; a S$
   discount that changes alone moves the line's total, which the mark already reads. *Recommend:* add `discountMode` · `discountMinor` to `Diffable` in
   the next Quotes round if the studios ask.

## 3 · Ledger (what moved or is new)

| What | Where | Was | Now |
|---|---|---|---|
| Default discount / GST values | Items grid | black | grey (`data-muted`) |
| Discount cell | Items grid | `x%` box | % ▾ / S$ ▾ + box; tooltip "S$x off this line" |
| Line ⋮ saves | ⋮ top | 3 rows at top + note | Price book › (note + 3) |
| Add section · Break into parts | ⋮ top | top level | Add item › |
| Move item › · Move to section › | ⋮ top | two submenus | Move › (Up · Down · Into a section) |
| Section's Print as one line · Label the sub-total · Remove label · Price after the contract | section ⋮ | top level | Print as › under its words |
| Sum row Qty / Unit | Items grid | one summed Qty | per unit: one unit "n unit"; mixed → "Mixed units" + tooltip |
| "before discounts" | Sum row, Unit price | — | new caption |
| Follow-up add on Confirmed / Signed | quote lists | purple | grey + tooltip |
| Template tile meta | New quote | v1 · used … | split · v1 · used … |
| Lock line | Items card, Terms, Notes | — | new (Revise — new version) |
| Banner sentence | editor | "To change it, revise" | "Its lines, Terms and Notes stay as … ; to change them, revise" |
| Handles, +, feet, Add Item box, New section, Undo · Redo, Maison AI, Set a markup | Items on a Confirmed / Signed quote | shown | gone |
| Create ▾ rows | same | live | wait with the rule |
| Line ⋮ | same | full menu | Copy name · Show full content · Comment |
| Bulk bar | same | 8 actions | Copy |
| Totals controls | same | live | rest |
| Terms / Notes toolbar, Write with AI, Templates, switch | same | live | gone / switch rests |
| Phone Items foot | same | Add section · Add item | Revise — new version |
| Round prices dialog | Items totals | "Round selling prices" | "Round prices" + Round: Each line's price / The grand total |
| Rounding line | totals card, touch Adjust, print Totals / Summary | — | "Rounding · to S$x ±S$y" (✕ in the card) |
| Part's markup / unit price | Items grid (parts), phone sheet | cents | up to 4 decimals |
| Cost under each price | Price book dialog | — | "Cost S$x" (cost-seeing members) |
| Cost in the Add Item list | Add Item popover | — | "· Cost S$x" |
| Name's runs of spaces | print, Words on this line | collapsed | kept |
| Trade's Vendor cell | View by: Trade rows | — | "Add vendor ▾" / the vendor; GST on cost "9% · vendor" |

## 4 · The guard and the probes

Guard (`guard.mjs diff $U/w10/guard-before.json $U/QE/g.json`): pages none gone · server actions none gone · handles none gone · keys none gone · 25 new
handles.

| Probe | Result | Notes |
|---|---|---|
| `pc-qe` (new) | 72 / 72 | every card's rule (needs R1–R3 landed: the 20/40/40 tile's figures, the print's Rounding line and spaced names) |
| `pc-qe-pure.mts` (new) | 26 / 26 | the maths: part rate · exact roll-up · S$ discount (an omission keeps its sign) · total rounding (`npx tsx --tsconfig tsconfig.json design-source/verify/pending-calls/pc-qe-pure.mts`) |
| area probes from `probes.cjs` | see §4b | |

### 4b · The area's regression (`run.cjs` on the build of my tree, `RUN_DIR=$U/QE/run`, a fresh base from migrate + restore)

29 probes. 25 green at once: qe-r2 34 · qe-r3 21 · qe-r4 14 · qe-r5 22 · pb-modal 18 · uq-qp1 46 · uq-qs1 69 · uq-r5 56 · uq-r6 67 · uq-r7 50 ·
uq-r8 59 · uq-f 66 · uq-b34 66 · uq-b2 70 · uq-land3 41 · uq-c 48 · pm2-s45c 120 · pm2-s12 72 · us-sq 78 · rq-k1 122 · rq-k3 94 · rq-k4 146 · rq-k5 79 ·
v1-items-pane 15 · uq-print 26. Four had reds, each one a line reading the old ⋮ or the old words. I restated them, and they ran again on the
landed build (§4c):
- `qe-r1` 45 / 1 — R-182's "Save to Price book at the ⋮'s top level" → under Price book › (card c02-r178).
- `uq-qs2` 53 / 2 — the personal save via the ⋮ → via Price book › (c02-r178).
- `up-pq` 80 / 2 — the empty states' path "the line's ⋮ › Price book › Save to Price book": the editor dialog's words were edited after this
  build started, and Company › Price book's are R9 (QA's file).
- `rq-k2` 97 / 1 — the phone's More… lists Price book ›, and the probe now opens it to find the save (one check added, so nothing is lost).
Restated the same way, and outside the run list: `uq-land3` · `uq-b34` (their kebab helper reaches a row through its group), `pb-r2` · `pb-r3`
(Propose / Save via Price book ›), `pm2-s44i` (Move › holds "Into a section"; a section's Price after the contract sits under Print as ›), `pm2-s44t`
(the same Print as › path). Every restated line carries "(the pending calls build 2026-11-03, a deliberate change — card c02-r178)".

### 4c · The landed state (my tree + `requests.patch` R1–R3 · R9, one build, `final-verify.sh`)

Built once with `requests.patch` applied (BUILD EXIT 0), then the patch taken back out of my tree.
- `pc-qe` 72 / 72 on a fresh lane copy; the shots retaken and banked in `design-source/verify/pending-calls/qe/` (36, 1440 · 390 · 768).
- Re-run on that build: qe-r1 46 / 46 · uq-qs2 55 / 55 · up-pq 82 / 82 · rq-k2 99 / 99 · pm2-s44i 110 / 110 · pm2-s44t 74 / 74 (its second
  Print as › step restated after a first 51 / 1) · pb-r1 20 · pb-r2 41 · pb-r3 30 · pb-r4 34 · pm2-s44f 101 · pm2-s44q 63 — all green.
- The area's tally on the landed state: **41 probe runs, all green** (the 25 of §4b + the 12 re-runs + pm2-s44t's second run + pc-qe +
  `pc-qe-pure`).

Checks on my final tree (patch out): `tsc` clean · `eslint app components lib` 0 errors (18 warnings, none in my hunks — the four in
`slices.tsx` are its `<img>`s) · `design:lint` "nothing new breaks a house rule" (no count rose) · the guard: none gone, 25 new handles.

## 5 · Requests (exact changes in files I don't own) — `$U/QE/requests.patch` applies R1–R3 and R9 (`git apply`, checked against my tree); R4–R6 and R8 are described

- **R1 — QP, `lib/templates/picker.ts` + `lib/templates/queries.ts` (card c02-r200).** `PickerData.splits` items gain `word?: string`; `pickerExtras`
  maps `{ id, name, word: splitWord(s.rows) }` (import `splitWord` from `@/lib/quotes/payments`).
- **R2 — QP, `lib/templates/data.ts` (cards p1-c13 · p1-c1).** `DocData.quote` gains `totalRoundStep?` · `totalRoundMode?`; `docTotals` and
  `docDataFromRecords` (`totals`, `totals2`) pass `totalRoundStep` / `totalRoundMode` into `quoteTotals`, and the doc's quote carries them;
  `DocItem` adds `Partial<Pick<QuoteItem, 'discountMode' | 'discountMinor'>>` (the row is spread in `toDocItem`, so the values already ride).
- **R3 — QP, `components/templates/render/slices.tsx` items region (cards p1-c1 · v1x-name-spaces).** The Discount cell prints a S$ discount as its amount
  (`l.discountMode === 'amount' ? amount(l.discountMinor, false) : …%`); the line's plain name prints through `keepSpaces` (defined beside my rounding
  helpers). My own allowed hunk in that file (the totals region: Totals + Summary rounding line and its three helpers) stays in my tree.
- **R4 — QA, `lib/quotes/items-export.ts` (card v1x-part-cents).** Money columns keep up to four decimals when the figure has them:
  `typeof c === 'number' ? (EXPORT_MONEY_COLS.includes(i) ? (Number.isInteger(c * 100) ? c.toFixed(2) : String(Number(c.toFixed(4)))) : String(c)) : c`.
  QA's Price book item dialog lists a part's unit price with `money4(rateE4)` when `rateE4 % 100 !== 0` (`SavedLine.rateE4`).
- **R5 — QA, `components/quotes/confirm/*` reading cards (card v1x-name-spaces).** A line's name: `name.replace(/ {2,}/g, (r) => ' '.repeat(r.length - 1) + ' ')`
  (or `white-space: pre-wrap` on the name's span).
- **R6 — QP, `app/company/templates-actions.ts` `setItemOptional` (card c06).** Refuse on a Confirmed / Signed quote: read the quote's status and return
  `refuse(linesLockRule(status, kind === 'variation'))` when `keepsItsLines(status)` (`lib/quotes/policy.ts`).
- **R7 — PX, `lib/finance/model.ts` (found on the way, Question 5)** — no change asked until Vicky decides.
- **R8 — PX, `app/projects/money-actions.ts` `omitFromContract` (card p1-c1).** An omission copies the signed line's S$ discount with it: add
  `discountMode: i.discountMode, discountMinor: i.discountMinor` to the `made` rows (else an omitted S$-discounted line credits its gross).
- **R9 — QA, `components/company/price-book/price-book-items.tsx` line 235 (card c02-r178).** The empty state's path follows the line's ⋮:
  `(the line’s ⋮ › Save to Price book)` → `(the line’s ⋮ › Price book › Save to Price book)`. (A section's ⋮ keeps *Save to Price book* at its
  top level, so `price-book-sections.tsx`'s words stand.) `verify-up-pq.cjs` reads the editor dialog's words only; no probe reads this one.
- **The probe's line for `design-source/verify/regression/probes.cjs`:**
  `add('pc-qe', 'pending-calls/verify-pc-qe.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the pending calls build 2026-11-03 (QE): needs R1–R3 landed`
- **`FROM-1.0-TO-2.0.md` (orchestrator):** Quotes › Items — "A built-up part priced past the cent (1.0's full component precision, d08175e87) keeps its
  rate to four decimals (`quote_items.rate_e4`); the line rounds once." · "1.0's per-category contractor (f32987f83) is the trade's Vendor in View by:
  Trade (`quotes.trade_vendors_json`)." · "1.0's price book browse cost (43c120f0d) shows for members who see costs; S$0 stays a price, never 'No sell
  price'." · "1.0's runs of spaces in a name (058aabcc9) print as typed." · "PLG's flat line discount and the grand total's round-off: `quote_items.discount_mode`
  · `discount_minor`, `quotes.total_round_step` · `total_round_mode`."

## 6 · Migration / repair

Generated `drizzle/0123_next_professor_monster.sql` (+ snapshot, journal) — the orchestrator folds it into `0123_pending_calls`. All additive:
- `quote_items.discount_mode` text NOT NULL DEFAULT 'pct' · `quote_items.discount_minor` integer NOT NULL DEFAULT 0 (p1-c1)
- `quote_items.rate_e4` integer (v1x-part-cents)
- `quotes.total_round_step` integer · `quotes.total_round_mode` text (p1-c13 — the mode beside the card's step, so Nearest / Up / Down holds)
- `quotes.trade_vendors_json` text (v1-contractor-per-category)

No repair (no record type the demo must show). No Activity branch (no new record type; the edits are line edits).

## 7 · Files

Mine (brief10 QE): `components/quotes/editor/items/*` (+ new `lock-context.tsx`), `quote-bars.tsx`, `text/*`, `create-quote-modal.tsx`,
`lib/quotes/{math,policy}.ts`, `app/quotes/{items-actions,text-actions,actions}.ts`, the totals hunk of `components/templates/render/slices.tsx`.
Unowned this round, small hunks: `components/quotes/editor/quote-editor.tsx` (the lock's provider, pressRevise, seeds), `components/quotes/editor/use-quote-maison.tsx`
(`locked`), `components/leads/quotes/quotes-table.tsx` (the follow-up cell), `lib/quotes/{markup,items-model,clipboard,client-quote,grades-server,payment-rule-server}.ts`,
new `lib/quotes/trade-vendors.ts`, `lib/db/schema.ts` + the generated migration. The probe: `design-source/verify/pending-calls/verify-pc-qe.cjs` (+ `pc-qe-pure.mts`, shots `qe/`). Restated probes (lines tagged): `quote-editor-parity/verify-qe-r1.cjs` ·
`uat-655/verify-{uq-qs2,up-pq,uq-land3,uq-b34}.cjs` · `price-book-parity/verify-pb-r{2,3}.cjs` · `pending-modules/verify-pm2-s44{i,t}.cjs` ·
`responsive-quotes/verify-rq-k2.cjs`.
