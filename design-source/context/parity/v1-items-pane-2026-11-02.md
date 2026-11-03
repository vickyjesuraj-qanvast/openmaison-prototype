# V1 — the Items table's inspector, the port's structure in Vicky's words (2026-11-02)

**His call (Wave 0, question V1):** 1.0's port (Yash, `round6/base`, `src/components/quotes/template-editor/inspector.tsx`) rebuilt the
quote template editor's Items block inspector with a simpler structure — a *Subtotals* select and *Optional items* picture tiles at the top.
Take that **structure** into the prototype, in his own words. Only the inspector's controls change; the printed quote does not change for
any stored template. Not taken: the port's "Show the reason" (the prototype has no per-line reason — it stays 1.0-only), its optional
*tint* / *badge* controls and its column chips.

Built on branch `worktree-agent-aca592c15154a5f5e` from Cut 1 (`a2e73a51`). REG numbers are given at landing.

## Rows for the register

| Row | What | Why | Source |
|---|---|---|---|
| REG-4400 | **Sub-totals** is one select at the top of the Items table's inspector, right after *Item numbers*: None · After each section · In the section heading · Both. None writes `subtotals: false` (where the sub-total sat is kept, so a pick back puts it there); the others write `subtotals: true` + `subtotalAt: 'row' \| 'band' \| 'both'` (REG-617, parity Q-21). *Sub-total reads* (its Reset kept) sits under it while a sub-total row prints (After each section · Both). The switch *Sub-total under each section*, *Sub-total sits* and *Sub-total reads* leave More options › Amounts. | V1: the port's structure — where the sub-total goes is one decision, at the top, not a switch plus a segmented control under More options. | user-directed |
| REG-4401 | **Optional items** is three picture choices at the top, after Sub-totals — the house `ChoiceCard` with its picture, one radio group: *In the table* · *A section at the end* · *Hidden from the client*, over the existing model (no model change): In the table = the Optional price column on (REG-617, parity Q-11); A section at the end = the column off + `optionalSection: true` — *That section is called* (its Reset kept) sits under the choices; Hidden from the client = the column off + `optionalSection: false`. Read the same way (the column on reads In the table). The *Optional works section* switch, its name box and the Optional price column's note leave More options › Sections and pages. One pick = one undo step; Reset this block puts *A section at the end* back. | V1: the port's structure in his words. | user-directed |
| REG-4402 | **In the table also turns the Optional works section on** (`optionalSection: true` with the column), where the brief said "left as is". | Found while confirming the print (below): the template's client view takes its *Optional works* from `optionalSection` (`clientViewFromDesign`), and `sections()` prints optional lines in place only while it is on — so with it off, the column on prints the optional lines **nowhere**. The brief's mapping left exactly that after the plain path Hidden from the client → In the table. Writing it on makes every pick print what its name says; no stored template changes (none has the column on). Kept on his review (2026-11-02). | user-directed (V1) — Claude's resolution of a finding |
| REG-4403 | The house **`ChoiceCard` takes `pictureAt="start"`** (opt-in; `'top'` stays the default, so Floorplan to 3D Isometric's looks are unchanged): the picture as an 80 × 56 drawing at the row's start, the title and the radio beside it. Optional items stacks its three cards that way. | Three REG-2802 cards side by side in the 320 pane (360 as a drawer) are 88 px wide: the title row left the words 24 px. Stacked with the picture on top, each card would be ~330 px tall. A drawing at the start keeps each card 74 px, the words on one or two lines, every target 44+. Kept on his review (2026-11-02). | user-directed (V1) — layout adapted |
| REG-4404 | Three drawings, `public/templates/optional-in-table.svg` · `optional-section-end.svg` · `optional-hidden.svg`: a paper with a small table; the optional line tinted in its place with its price in a column of its own · a separate tinted block after the items · the same table with no optional line. Neutral greys + the primary `#5500ff` as the one accent; each carries its own white paper, so it reads on the light and the dark tokens. | V1 asked for the pictures. | invented (drawn for V1) |
| REG-4405 | Probe `verify-tpl-parity.cjs` (`tpl-parity`) restated for the new controls — Q-21 picks *Sub-totals › In the section heading*; Q-11 checks the column on reads *In the table* and the old switch is gone — marked `(Vicky's V1 call 2026-11-02, a deliberate change)`. New: `design-source/verify/template-items-pane-2026-11-02/` (shots + `verify-v1-items-pane.cjs` · `states-v1-items-pane.cjs` · `compare-states.cjs`). | The probes read the old labels. | bug fix (probe) |

## What changed

- `components/templates/editor/inspector.tsx` — `ItemsFields`: Sub-totals and Optional items at the top level (constants `SUBTOTALS` ·
  `OPTIONAL_LOOKS`); the old switch / segmented / switch / note removed from More options. Every write is one `upd(...)` call, so undo / redo
  and Reset this block work as before.
- `components/templates/editor/inspector.module.css` — `.choices` (the stacked cards).
- `components/om/choice-card.tsx` + `.module.css` — the opt-in `pictureAt="start"`.
- `public/templates/optional-*.svg` — the three drawings.
- `design-source/verify/quote-templates-parity/verify-tpl-parity.cjs` — two steps restated.

## What didn't

- **The model and the print.** No field added, renamed or re-read; `slices.tsx`, `item-sections.ts`, `client-view.ts` untouched. Every
  stored template reads and prints as before (the baseline's templates: Optional price column off + Optional works on → *A section at the
  end*; Sub-totals None or After each section).
- **Everything else in the inspector**: Group the items by, Then split each by, Sections are marked, Item numbers, Section headings, Columns
  (the *Optional price* column card included) and every other row of More options, in their order.
- The quote's own *What your client sees › Optional works* switch (per quote) — unchanged.

## How the print was checked

- **The three Optional items states print what their names say today** (`sections()` in `lib/templates/item-sections.ts` with the template's
  own client view, run through the real functions):
  column on + section on → in its section, priced in the Optional price column · column off + section on → the Optional works section after
  the items (before the work priced after the contract) · column off + section off → nowhere (and the client's confirmation link offers no
  optional picks — `view.optionalWorks` is off) · **column on + section off → nowhere** (REG-4402).
- **Old controls vs new, the same canvas:** the Default Quote PDF with the sample quote (two optional lines), each state set with the old
  controls on the code before V1 (dev) and with the new ones on the production build, the canvas's whole text and its counts (pages, sub-total
  rows, band amounts, the Optional head, Optional Works, the optional lines) compared: **7 / 7 the same** — Sub-totals None · After each
  section · In the section heading · Both; Optional items A section at the end · Hidden · In the table.
- `verify-v1-items-pane.cjs` 13 / 13: three radios, one checked; the old controls gone; drawings 80 × 56 and loaded; ⌘Z after a pick / a
  Sub-totals pick undoes it in one step; Reset this block → A section at the end · After each section, Undo → back; Hidden prints no optional
  line; 1100 (the drawer, 360) fits; 768 touch: cards 74 tall, a tap picks; 390: the editor is a view on a phone (no inspector).
- The regression's template-editor probes (run.cjs on a fresh migrate + restore-baseline scratch base, production build): `tpl-parity`
  24 / 24 (restated, REG-4405) · `pm2-s11` 62 · `pm2-s44t` 74 · `uq-qp1` 46 · `uq-qp2` 66 · `uq-f` 66 · `dane-p1` 48 · `fp3d` 98 (the
  ChoiceCard's default picture layout) — 0 failures, every exit 0. `tsc`, `eslint` on the touched files and `design:lint` clean.

## Vicky's calls on the review (2026-11-02, "as recommended")

1. **In the table also turns Optional works on** (REG-4402) — kept.
2. **The Optional price column card shows only while Optional items is *In the table*, with no switch of its own** (REG-4406): the choice
   is the one way to turn the column on, so the column on + Optional works off state (it printed the optional lines nowhere) can't be reached
   from the pane any more. The card keeps its heading, width, alignment, colour and place; the neighbours' arrows step over it while it's away.
3. **One line under the choices: "Optional lines are always out of the totals."** (REG-4407) — the old hint's and note's point.
4. **The third choice reads "Not printed"** (REG-4408), not a second "hidden from the client" beside More options › *Items hidden from the client*.
5. **The stacked cards, drawing at the start** (REG-4403) — kept.

Known and unchanged: an optional sub-line under a line that is not optional stays under its line in *A section at the end* (item 4,
REG-3920), and prints there with "(optional, not in the total)"; in *Not printed* it is left out with the rest.

| REG | What | Why | Source |
|---|---|---|---|
| REG-4406 | The Optional price column's card in Columns shows only while Optional items is In the table, with no switch | One way in; the old second switch reached a state that printed optional lines nowhere | user-directed |
| REG-4407 | "Optional lines are always out of the totals." under the Optional items choices | The old hint said it; the new pane didn't | user-directed |
| REG-4408 | The third Optional items choice reads "Not printed" | It sat beside More options' "Items hidden from the client", a different thing | user-directed |
