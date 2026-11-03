# QP — Quotes: the print, templates and the brand kit (pending calls build, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-QP` (from `d3cb40e5`, uncommitted). Nine cards, all **built**. Register rows REG-4770…4781 in
`reg.md`. No migration, no repair. Probe `design-source/verify/pending-calls/verify-pc-qp.cjs` (id `pc-qp`). Shots banked under
`design-source/verify/pending-calls/qp/` (1440 and 390 for each card).

## 1 · Cards

### c02-r225 — An empty details row leaves the client's paper again · **built** (REG-4770)
- **What:** on the client's paper — the Preview, the paper viewer, the client's links, the signing page's quote, the PDF — a details row whose
  fields all come out empty is left off and what follows closes up. Vivien Lee's OM-10008 (4-Room BTO) no longer prints "Email:" over a blank.
- A row with no field at all (5-Room BTO's "Postal Code" for a hand-written answer) prints as designed (`isEmptyResolved` needs a field);
  "IC No: SXXXX" still prints (REG-3646).
- **Keeps:** every row in the template and on the editor's canvas (R-225): `KvTable keepEmpty` is set wherever the canvas is interactive (the
  template editor, previewing the sample or any quote), so the row is still placed and edited there.
- **Where:** `components/templates/render/canvas.tsx` (`KvTable`, the header's Details element) and `slices.tsx` (`detailsNode`, the Details
  block) — one rule for both. Reaches every page that prints through the renderer: Preview, `/quote/<token>`, `/confirm/<token>`, `/sign`'s
  quote layer, the bundle, the portal's quote, VOs, template thumbs (their sample fills every row).

### c30 — A trade's note takes bold, lists and kit colours · **built** (REG-4771)
- **What:** the trade dialog's Note is the house `RichEditor` a quote's Section note uses (bold, italic, underline, strike, lists, alignment,
  the kit's text colours; `pictures` off), under a "Note" caption; the help line adds the card's sentence.
- **Stored:** plain words when the note has no shape (so every note written before reads and prints exactly as it did), else the allowlist's
  HTML opening with its block (`lib/settings/trade-notes.ts`: `tradeNoteFromEditor` in the dialog, `cleanTradeNote` on the server — `setTradeNote`
  and `mergeTrade`'s typed note). Stored lengths: 600 plain (as before), 6,000 for HTML (`parseTradeNotes`).
- **Prints** formatted under the trade's section where the template shows section notes and the quote writes none (`sections()` → `noteHtml`,
  cleaned again at print with the kit's colours via `kitHtml`).
- **Plain words** wherever a note is a line: the Trades table's "On the print" tooltip, the quote editor's "Left empty…" hint (the quote editor
  hands the items section `tradeNotesPlain(...)`), the writing help ("the trade’s note": a formatted note goes in as its HTML).
- **Keeps:** trades, their order, rename and merge (the note follows), default markups; a quote's own section note wins.
- 1.0: `port/urbanhome-ready` 299933f01 — "+ Add a formatted description" per quote category.

### c31 — Save as template keeps what your client sees · **built** (REG-4772, REG-4773)
- **What:** `designForClientView` (lib/templates/client-view.ts) lays the quote's What your client sees into the new template's design: a hidden
  column is off; Descriptions (off → none; on from none → full), Photos, Amounts, Hidden items, Optional works, Subtotal and discounts (off →
  the grand total alone), the Payment schedule / Terms / Notes / Signature blocks (hidden or shown — Terms and Notes from the quote's own
  "Show in client view" switches) and "Powered by OpenMaison" take the quote's setting. Applied in `carryQuoteExtras`, so both of Save as
  template's paths (a quote with a template, one without) are covered. The source template and the quote are untouched.
- **The dialog** (`SaveAsTemplateDialog clientChanges`) says, only when the quote changed something: "…as its defaults — and what your client
  sees on it: Qty · Unit hidden, no item descriptions." (`clientViewWords`).
- **Needed for it (REG-4773):** two of the quote's choices had no home in a design — "The total only" (`ItemsBlock.totalOnly`, a switch after
  "One lump sum per section") and the "Powered by OpenMaison" line (`TemplateDesign.branding`, a Page setup switch). Unset everywhere, so every
  template prints as before; the switches let a studio turn a saved template's choice back. *(Invented UI — flagged in Questions.)*
- 1.0: `port/spaces-studio` e99792f69 (the quote's whole layout into the template).

### c32 — Bold the spec words in descriptions · **built** (REG-4774)
- **What:** Items table › More options › Text styles › "Bold the spec words in descriptions" (the card's words and hint), off by default.
  On, the print bolds 1.0's patterns in **plain** descriptions: a whole line naming a CU / FCU model, compressor unit, fan coil unit, JOTUN,
  NIPPON or Anti-Mould Paint; the value after "> Size:"; "Up to $X psf" — and "Up to S$X psf". A formatted description prints as set.
- `lib/templates/spec-words.ts` (pure `specRuns`, 1.0's `boldSpecRuns` verbatim plus S$), `slices.tsx` `specNode` on the line's description
  lines (every / first / bullets) and their run-on rows. Stored words and the grid untouched.
- 1.0: `port/styleid-uat` a5ef2dea8 (`style.boldSpecs`).

### c34 — A S$0 line's unit price follows "A line that costs nothing prints" · **built** (REG-4775)
- **What:** `unitCell` in `slices.tsx`: a 0 unit price prints blank for Nothing, FOC and Inclusive (the word once, in the amount column), 0.00
  for "0.00"; both grades' Rate cells. A line shown without its price keeps its dash / blank; the zero quantity keeps its own setting; the
  Optional price already followed the choice (`amount(total, true)`); totals and the grid unchanged.
- 1.0: `deployment/plg` f28227ddb.
- **Not reached (QA's file):** the phone's reading cards on the client's pages print "1 Lot × S$0.00" and "S$0.00" for a S$0 line — they don't
  read the template's zero choice at all (today, for the total too). See Requests (R5).

### v1-hex — Your own colours in the brand kit · **built** (REG-4777, REG-4778; needs Requests R1–R4 to reach the quote's menus)
- **The kit:** Company › Templates › Brand kit › Colours — the card's line, the studio's own colours after the seven (swatch + hex field as theirs,
  Rename, Remove with Undo), "+ Add a colour" (a dialog: Name · Colour), at most six (the seventh says why). Saved with the kit (`BrandKit.own`,
  `settings.brand` JSON — no column). Owners and Admins (the kit's own read-only scope). `?add=colour` arrives with the dialog open.
- **Keys, never a hex:** each colour is a slot key `own1…own6`; `resolveColor`, `kitHtml`, `kitTextColors`, `isHighlight` / `HIGHLIGHT_KIND`
  read it; changing the hex in the kit is followed by every line and template (probed). A removed colour prints the text's own colour (`kitHtml`)
  / ink (`resolveColor`), never its old hex.
- **The menus:** the quote editor's colour map is `kitColorMap(brand)` (the seven + own hexes + `own1:name` names), so Words on this line, a
  section note and the grid's names read the studio's own (no QE change needed for those). The line's Highlight › and the bulk bar's Highlight
  list them via `highlightOptions` (R2 · R3). Each kit colour menu ends with "Add a colour to the kit…" (`KitColorDoorItem`, provided by the
  quote editor, the template editor and the trade dialog through `KitColorDoorContext`): the Colours card with `?from=` for an Owner or an
  Admin, the kit's rule in the row for anyone else. The template editor's kit-only pickers (the Text block's Tinted fill, the Changes and kind
  inks) list the own colours and end with the door (a "+" swatch; refused for a Designer with the rule in its tooltip — probed); every
  ColorPick lists them; the Text block's colour menu lists them (its door needs R4).
- **The port:** 1.0's per-line hex values (e3b2433e5, migration 521) port as named kit colours — `adoptHexAsKitColor(kit, hex, name)` in
  `lib/templates/brand.ts` (reuses a matching kit colour, else takes the next own slot, else null). The port itself is LD's (`lib/port/*`) —
  see Requests (R6).
- **Keeps:** REG-556's kit-only rule, the seven with Second accent, any-hex column colours, a template's own Brand tab.

### v1x-date-zero — Dates with a two-digit day · **built** (REG-4776)
- Page setup › Dates print as › "07 September 2026" (`DateFormat` `longPad`). One rule `docDate` (lib/templates/fields.ts) now prints every
  template date (the quote's date, Valid until, signed / countersigned dates, the revisions' key). Serena Koh's 1 September → "01 September 2026".

### v1x-pay-mark — Print a stage's % only where its words don't say it · **built** (REG-4779)
- The percentage › "Before the words, unless they say it" (`pctAt: 'auto'`). `wordsCarryPct` = 1.0's `textContainsPercent` (digit-boundary
  aware). Table, list, cards, the Paid list and the phone's reading cards (`readingSchedule`). The words compared are the ones that print (the
  table / list print description-or-name; the cards print both). A fixed fee prints its own word as before.
- 1.0: `port/spaces-studio-2026-10-22` 88f92d94a (`percentMode: "auto"`). 1.0's table also drops the whole % column when every row carries its
  own — not needed in 2.0 (the share prints inline before the words, there is no column for this choice).

### p1-c7 — A fixed fee first in a payment schedule template · **built** (REG-4780, REG-4781)
- **The editor:** the first payment takes the quote's "Bill Deposit as  % · S$" (house `Chips`), offered while Settings › Finance › Invoices
  lets a schedule open with a fee (or the template holds one). S$ → "Fixed fee (S$)" (money field); the others rescale to share what it leaves
  (20/40/40 → 50/50); % restores the shares as they were. The card's head line, "Fee + 100%", "The fee, then the rest of the quote"; the
  Share column a step wider while it holds the fee; on a phone "Bill Deposit as" wraps over its chips. A fee not typed yet is never saved.
- **Stored:** `fixedMinor` (+ the fee's word `fixedLabel`) on the first row of `payment_templates.rows_json` (no column). The server refuses a
  new fee while the rule is off (`FEE_FIRST_RULE`), keeps one already held.
- **On the quote:** `splitRows` carries the fee, so every path that applies a split starts with it — a new quote (`createQuote`), a pick from the
  menu (`replaceQuotePayments` accepts a fee one of the studio's schedules holds — the record wins), a payment rule's move, a pick under the
  lock (`applyPaymentSplit` → `writeSchedule`), Apply defaults (the quote's own fee keeps its place). `presetOf` / `followsSplit` compare the fee
  too (`sameSplit`). "Save this split as a template" no longer rests on a fee and carries it (and its word). The template's sample in the editor
  prints the fee row as the quote does (`scheduleFor`).
- Reverses REG-1563's "a template holds shares only". Per-entity T&Cs stay out (they port as named T&C templates — the card's words).

## 2 · Questions for Vicky (held to the end)

1. **c31 — two new template switches (REG-4773).** The card says Amounts and "Powered by OpenMaison" take the quote's setting, but a template
   had nowhere to hold "the total only" or the line off. I added "The total only" (Items › More options › Amounts, after "One lump sum per
   section") and "“Powered by OpenMaison” on the last page" (Page setup), both unset everywhere. Readings: (a) as built — a saved template can be
   turned back in the editor; (b) keep the design field but no switch (a quote's panel can still flip it per quote). Recommendation: (a).
2. **v1-hex — a slot freed by Remove is reused.** A removed own colour leaves its slot; the next "+ Add a colour" takes the first free slot, so a
   line still holding the removed colour's key (printing plain since the remove) would take the new colour. Readings: (a) as built — simple, the
   remove's Undo covers a slip; (b) never reuse a slot (six adds ever) or refuse a remove while lines use it. Recommendation: (a), with a
   "used on n lines" line in the remove's snackbar later if studios hit it.
3. **v1-hex — where the door goes from the quote editor.** "Add a colour to the kit…" leaves the quote for the brand kit (with Back). Readings:
   (a) as built — the kit's one home; (b) the Add a colour dialog in place over the quote. Recommendation: (a) (one home per thing, REG-1360).
4. **c34 — the phone's reading cards** (the client's `/confirm` and `/quote` pages on a phone, QA's) don't follow the template's zero choice at all
   ("1 Lot × S$0.00 · S$0.00"). Recommendation: make them follow it (Request R5) — the same bug on another surface.
5. **c30 — the colour menu in the trade dialog** carries the door too (Settings is an Owner's or an Admin's anyway). The card's list of menus
   doesn't name the trade note; I treated it as one of "every kit colour menu". Recommendation: keep.

## 3 · Ledger

| What | Where | Was | Now |
|---|---|---|---|
| Details row with empty fields | the client's paper | printed its label over a blank (R-225) | left off; the editor's canvas keeps it |
| Trade note | Settings › Quotes & pricing › Trades › a trade's dialog | one-line plain field (300) | the house rich editor (no picture) + one help sentence |
| Trade note on the print | under the trade's section | one plain paragraph | formatted (a plain note as before) |
| "On the print" tooltip | Trades table | the note as stored | its plain words |
| Save as template help line | quote editor ⋮ › Save as template | "…as its defaults." | "…as its defaults — and what your client sees on it: {changes}." (only with changes) |
| Saved template's design | the new draft | the source template's design | + the quote's What your client sees |
| "The total only" | template editor › Items table › More options › Amounts | — | new switch (excludes the lump sum) |
| "“Powered by OpenMaison” on the last page" | template editor › Page setup | — | new switch (on) |
| "Bold the spec words in descriptions" | template editor › Items table › More options › Text styles | — | new switch, off |
| A S$0 line's Rate | the print | "$ 0.00" whatever the choice | follows "A line that costs nothing prints" |
| Dates print as | template editor › Page setup | three choices | + "07 September 2026" (third) |
| The percentage | template editor › Payment schedule | three / two choices | + "Before the words, unless they say it" (second) |
| Colours card line | Brand kit › Colours | "Seven named colours … that uses it follows." | the card's line (", and your own … line and text box …") |
| Own colours | Brand kit › Colours | — | after the seven: swatch · hex · Rename · Remove; "+ Add a colour" under them; Add a colour dialog |
| Highlight › | a line's ⋮ (desk, touch, phone) and the bulk bar | six kit rows | + the studio's own ("Gold text") after Grey text; ends with "Add a colour to the kit…" (R2 · R3) |
| Text colour menu | Words on this line, a section note, a template's Text block, a trade's note | the kit's five | + the studio's own by name; ends with the door (R4) |
| Kit-only colour lists | template editor (Tinted fill, Changes / kind inks) | the seven | + own swatches + the door ("+" swatch) |
| Any ColorPick | template editor (column colours, text styles…) | the seven + custom | + own swatches |
| Payment template's first row | Company › Templates › Payment schedules › a schedule | a share | "Bill {payment} as  % · S$" (while a fee may be set); S$ → "Fixed fee (S$)" |
| Card head line | the payment template editor | "Shares of the quote’s total. The first is due…" | "Shares of the quote’s total — or a fixed fee first, then shares of what it leaves." (while a fee may be set) |
| Total | the payment template editor | "100%" · "Adds up to the quote" | "Fee + 100%" · "The fee, then the rest of the quote" (with a fee) |
| Save this split as a template | quote › Payment schedule ▾ (and the phone's ⋮) | rested with a fee ("A template holds shares only…") | pressable, carries the fee |
| A schedule's card / row | Company › Templates › Payment schedules gallery | "Deposit 0%" for a fee row | "Deposit S$2,000", a short step on its bar |

## 4 · The guard and probes

- **The guard** (`guard.mjs diff $U/w10/guard-before.json $U/QP/g.json`, on the final tree with R1–R4 reverted): pages none gone · server actions
  none gone · handles none gone · keys none gone; 8 new handles (`add-kit-colour`, `add-own-colour`, `own-colour`, `own-colour-name`,
  `own-colour-hex`, `own-colour-save`, `template-fee-switch`, `template-fee`, `template-total-pct`, `trade-note` — some share a count).
- `npx tsc --noEmit -p .` clean · `npx eslint` on every changed file: 0 errors (7 old `no-img-element` warnings) · `npm run design:lint`: no rule
  above its baseline (the brand kit's new swatches take their colour as `--sw`, never an inline background).
- **`pc-qp`** (new, `design-source/verify/pending-calls/verify-pc-qp.cjs`): **63 / 63** on the final build with R1–R4 applied (`$U/QP/probe.log`).
  On my tree alone (R1–R4 not landed) its two Highlight › checks and the Gold print check fail by design — they need R2 and R1.
- **Existing probes of the area** (`run.cjs`, a fresh `base.db` each): uq-qp1 46/46 · uq-qp2 66/66 · uq-qs1 69/69 · uq-f 66/66 · uq-print 26/26 ·
  v1-items-pane 15/15 · up-pq 82/82 · sw-r4 35/35 · **tpl-parity 24/24** and **st-r3 33/33** after restating one line each (below) · pm2-s10 107/107
  (the payment template editor's Maison AI, "Adds up to the quote") · pm2-s44t 74/74 (The percentage, the print). All green.
- **Restated** (each carries `(the pending calls build 2026-11-03, a deliberate change)`): `quote-templates-parity/verify-tpl-parity.cjs` and
  `settings-parity/verify-st-r3.cjs` typed the trade's Note with `getByLabel('Note')`, which now also matches the rich editor's toolbar ("Note
  formatting") — both now fill `getByRole('textbox', { name: 'Note', exact: true })`, the same box; every check after it unchanged
  (tpl-parity's five later fails were that one's cascade). `pm2-s44p` (not registered) already reads the box by its role.

## 5 · Requests

**Patch files** (exact, applied in my tree only while I built and shot, then reverted): `$U/QP/requests/R1-sanitize-own-colours.patch`,
`$U/QP/requests/R2-R4-qe-kit-colour-menus.patch` — `git apply` them at landing.

- **R1 → PX (`lib/contracts/sanitize.ts`):** the allowlist keeps the studio's own colour keys:
  `case 'data-kit': return /^(ink|grey|accent|second|light|band|red|own[1-6])$/.test(v) ? v : null`. Without it a word coloured in "Gold" loses
  its colour on save (the allowlist turns `data-kit="own1"` away).
- **R2 → QE (`components/quotes/editor/items/table-menus.tsx`):** Highlight › lists `highlightOptions(brandColors)` (key · label · swatch) in place
  of `HIGHLIGHTS.map(… HIGHLIGHT_LABEL[k])`, then `<DropdownDivider /><KitColorDoorItem onPick={close} />`; the row's "Highlight: X" reads
  `highlightLabel(highlight, brandColors)`. Imports `highlightLabel, highlightOptions` (items-model) and `KitColorDoorItem`
  (`@/components/templates/kit-color-door`), `DropdownDivider` from the dropdown.
- **R3 → QE (`components/quotes/editor/items/items-section.tsx`):** the bulk bar's Highlight lists `highlightOptions(seed.brandColors)` and ends with
  `<KitColorDoorItem onPick={() => setBulkMenu(null)} />`; its snackbar names `highlightLabel(v, seed.brandColors)`.
- **R4 → QE (`components/quotes/editor/text/rich-editor.tsx`):** after "The text’s own colour" in the colour menu,
  `<KitColorDoorItem onPick={() => setColorOpen(false)} />` (it draws nothing without a provider, so every other RichEditor is unchanged).
- **R5 → QA (`components/quotes/confirm/reading-cards.tsx`), optional — Question 4:** a line whose total is 0 reads the template's zero choice as the
  print does (Nothing → no amount, FOC / Inclusive → the word, 0.00 → S$0.00) and leaves its "qty × S$0.00" sub-line off unless 0.00. The
  zero choice would ride on `ReadingLine` from `readingSections` (mine — I can add it at landing if wanted).
- **R6 → LD (`lib/port/*`) + the `FROM-1.0-TO-2.0.md` line:** 1.0's per-line colours (`quote_items` name / description colour, migration 521) port
  as named kit colours: once per distinct hex, `adoptHexAsKitColor(kit, hex, name?)` (`lib/templates/brand.ts`) → the line's `highlight` takes
  the returned key (a description colour → a `data-kit` span); with six own colours taken, the line ports plain. Doc line: "1.0's line colours
  → the studio's own named kit colours (Brand kit › Colours, up to six), never a free hex (v1-hex)."
- **R7 → PX (a project's own split from a schedule template, `components/projects/money/invoice-dialogs.tsx` + `lib/projects/money-queries.ts`):**
  a template opening with a fee should open the project's split with it. In `money-queries.ts` (≈ line 367) carry the fee:
  `rows: parseSplitRows(t.rowsJson).map((r) => ({ name: r.name, pct: r.pct, fixedMinor: r.fixedMinor ?? null }))` (and the type at ≈ 291:
  `rows: { name: string; pct: number; fixedMinor?: number | null }[]`); in `SplitDialog`'s `useTemplate`:
  `setF((x) => ({ ...x, template: t.id, feeFirst: !!t.rows[0]?.fixedMinor && !!split?.feeFirst, rows: t.rows.map((r, i) => ({ id: \`s${++seq}\`, name: r.name, pct: i === 0 && r.fixedMinor ? '' : String(r.pct), fixed: i === 0 && r.fixedMinor ? fromMinor(r.fixedMinor) : '', milestone: NO_MILESTONE })) }))`.
  Today the fee row lands as a 0% stage (refused by the dialog's own check, so nothing wrong is saved — the studio retypes it).
- **The probe's line for `design-source/verify/regression/probes.cjs`:**
  `add('pc-qp', 'pending-calls/verify-pc-qp.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // QP (pending calls 2026-11-03): the print, templates and the brand kit — needs R1–R4`
- **Files outside the round's ownership I edited (small hunks, my cards only):** `components/quotes/editor/quote-editor.tsx` (the colour map,
  the door's provider, the plain trade notes, the Save as template words), `components/quotes/editor/template-bar.tsx` (the dialog's clause),
  `components/quotes/editor/payments/payments-section.tsx` (the save row's rest), `app/leads/quotes-actions.ts` · `lib/quotes/payment-rule-server.ts`
  · `app/quotes/payments-actions.ts` · `lib/quotes/payments.ts` (a split's fee), `lib/quotes/items-model.ts` (own colour keys, highlight helpers,
  `narrowNameHtml`'s key), `lib/settings/types.ts` (`parseTradeNotes` + `isNoteHtml`, outside the QuoteRules region), `app/settings/page.tsx` ·
  `settings-view.tsx` (the trade dialog's Note only) · `settings.module.css` (appended), `components/company/profile-view.module.css`
  (appended — the brand kit composes it), `lib/writing/sources.ts` (the trade note's words).

## 6 · Migration / repair

None. Everything new rides in JSON already stored: `settings.brand` (`kit.own`), `settings.trade_notes` (a note's HTML), the template design
(`ItemsBlock.boldSpecs` · `totalOnly`, `PaymentsBlock.pctAt: 'auto'`, `page.dateFormat: 'longPad'`, `TemplateDesign.branding`),
`payment_templates.rows_json` (`fixedMinor` · `fixedLabel` on the first row).
