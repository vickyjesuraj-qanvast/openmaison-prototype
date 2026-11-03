# PQ — Quotes and the papers (the pending pass, 2026-11-03, overnight)

Worktree `/Users/vicky/Documents/GitHub/op-uq-PQ` (branch `uat-pending-2026-11-03/PQ`, from `dc234b68`), changes uncommitted. Register rows
REG-4620…4627 in `reg.md`. **No migration, no repair, no baseline change.** Probe `design-source/verify/uat-655/verify-up-pq.cjs` (id `up-pq`,
registered in `probes.cjs` with `patch: ROOTED` — item 3 runs eslint from the repo root). Shots banked in `design-source/verify/uat-655/pending/pq/`.

## 1 · Items

### 1 · B-Q1 — one dialog for Mark as confirmed / signed on a graded quote · **built**

The recommendation, in its own words (`uq/C/outcome.md:95-97`, wave C's Q3): *"Mark as confirmed asks twice. The house 'Mark OM-10008 Confirmed?
Nothing reaches the client…' comes first, then 'Which grade did Vivien choose?' (the server's ask). Recommend one dialog later (the grade choice
inside the first); kept as built to leave the house question alone."* The brief: the grade choice inside the first (house) dialog, its primary
pressable only once a grade is picked, the words of today's `GradePickDialog` kept, no second dialog, every place that marks by hand, Undo as today.

What I read: `components/leads/quotes/use-quote-status.tsx` (the hook every status menu shares), `GradePickDialog`, `markQuoteStatus` (the
server's ask: `{ error, pick }`), the contract's `MarkSignedDialog` and its three hosts, and the probes that press these (uq-c, ux-p5, qe-r4,
dash-d5, ct-r1/r4, pm2-s03/s42b/s44r — only Vivien Lee's graded OM-10008 reaches the question; ux-p5 is the one that marks a contract on it).

Built:
- **The house ConfirmDialog carries the question** (`components/om/confirm-dialog.tsx`, additive: `children` under the message, `confirmDisabled`,
  `confirmTestId`; without them every ConfirmDialog is byte-for-byte as before). The title and message are unchanged ("Mark OM-10008
  “Confirmed”?" · "Nothing reaches the client — no link or WhatsApp goes out from here. Mark it anyway?"); under them, the grade dialog's own
  words — "Which grade did Vivien choose?" and "This quote offers two grades. The one they chose becomes the quote — its total, its payments and
  the project’s billing." — and the same two house radio cards (`GradeChoice`). The primary reads "Mark as confirmed" (or "Mark as signed"),
  is not pressable until a grade is picked, then names it as the grade dialog did ("Mark as confirmed · E0"), "Marking…" while it lands; the
  dialog stays until the mark lands (the grade dialog's rule). `GradePickDialog` became `GradePickAsk` (the question's body) + `gradePickLabel`.
- **The grades are read before the dialog opens** — `quoteGradeAsk(quoteId)` in `app/quotes/actions.ts` (the role rule first, reads only; the
  same `pickAskOf` the server's ask uses), called only when the row or the editor says the quote offers two grades (`gradesJson`, `kind`), so a
  one-price quote asks at once as before. Should the server still answer with an ask on the press (the offer changed under a stale row), the
  same dialog shows the choice — never a second one.
- **Every place that marks a quote by hand**: the editor's status pill (it now passes its live offer), the Quote screen ≤1024 (the same pill),
  the lead's Quotes tab and Tools › Quotes (the row's status menu, the full row), the phone cards' Change status (the same `onStatus`).
- **The contract's Mark as signed now matches**: it was one dialog already, but asked only after a first press, as a red field error ("Which
  grade did Vivien choose? Choose one of the two grades first"); now `MarkSignedDialog contractId` reads `contractGradeAsk` as it opens (the
  dialog shows once read) and carries the same `GradePickAsk` (handle `mark-signed-grade`), Mark as signed waiting for a pick and naming it.
  The lead's Contracts tab, Tools › Contracts and the contract editor pass their contract. The server's ask on the press stays the safety net.
  On the way: a contract with no recipient named its client "The" ("Which grade did The choose?" — the server's `'The client'` split on its
  first word, before and after); the ask now names the lead when there's no recipient, and the question says "the client" when nobody is named.
- Undo as today (unchanged `commit` / `undoQuoteStatus`).
- Reaches: VOs never ask (no grades on a variation); Marketing is refused first on both reads (`deskRefusal`); ⌘K / Activity / bell unchanged (the
  pick's own record and bell row are wave C's); ghosts — a dialog, no page shape; keys — no new key (the house Dialog's own).

### 2 · B-Q2 — Company › Price book: "Built from n parts" · **built**

The recommendation (`uq/B34/outcome.md:95-97`, Q3): *"Company › Price book keeps an item's parts but its item dialog doesn't show or edit them (a
quote's grid is where they change; saving from the quote updates them)… Recommend a later round shows 'Built from n parts' in the item dialog."*

Built (`components/company/price-book/built-from-parts.tsx`, wired in `item-dialog.tsx`): under the item's prices, a text link with the
dialog's own fold chevron — "Built from 3 parts" — opens the parts as the house card table (REG-727, composed): **Part · Qty · Unit · Cost**,
Cost only for a member who sees costs (the item comes through cost sight — `bookItemFor` — so without them no part's cost is even sent), then
"Parts change on a quote’s Items — save the line to the Price book from there to keep a change here." Read-only (nothing to type into), folded
until pressed, and pressable in the read-only dialog (it sits outside the dialog's read-only scope). An item with no parts says nothing. A
phone keeps the four columns with their gaps closed up. Reaches: the quote editor's Price book dialog and Add Item box already say "3 parts"
(`savedUnderWords`); nothing else shows a book item's body.

### 3 · The three `react-hooks` lint errors in `quote-editor.tsx` · **built, no change in behaviour**

`npx eslint components/quotes` is clean. (1) `flushRef` was read in `openEdit` / `doneEditing` before its declaration, so the compiler took
it for a plain value handed to a hook and its write in the effect for a mutation → declared above its first reader, holding the latest `flush`
from the first commit on (nothing calls it before then: presses, timers, a page leaving; the pending patch is empty on mount). (2)(3) `stamp`'s
`Date.now()` and the status hook's callback's `Date.now()` (read inside `setRecord` updaters, which React runs while rendering) → the "Saved …"
label's two times live in a small hook (`useSavedClock`: `updatedAt`, the 30 s clock, `stamp`, the interval moved with them), and the status
hook hands the moment with the change (`StatusChanged.at`, read where the mark landed). Checked live: after a mark the header reads "Saved just
now", as before.

### 4 · B-H3 — the other papers print at A4 · **built**

The recommendation (`uq/F/outcome.md:107-112`): *"one house fix — the JS breakpoints ignore print (`screen and (max-width: …)` in
lib/breakpoint.ts), then a sweep of every paper's print at A4"*; the house half was REG-4030/4031; `uq/LAND2/outcome.md:109` left the sweep and
the four own `matchMedia` stores for later.

The sweep, at 1440 with a mouse, `page.pdf` at A4 at the browser's own margins (10 mm — Chrome's Default; Playwright's default is 0, which
hides it). **Found:** every money paper printed with the **phone's** layout — the letterhead stacked left, Bill to / Project one under the other,
the totals full width, a PO's acceptance lines stacked (before: `uq/PQ/before/invoice-a4-before.png`, `po-a4-before.png`): A4 less the default margins is ≈ 718 px, under the phone's 767, and
the papers' width rules were plain `@media (max-width: 767px)`. Printed with no margin it was the desk's layout, but text ran to the paper's edge.
The JS side was already safe (REG-4030); the CSS was the gap.

Built:
- The papers' width rules are the screen's: `@media screen and (max-width: 767px)` in `components/contracts/render/contract-paper.module.css`
  (the paper, the letterhead, the signature boxes — every money paper composes it, and the contract preview and signing pages use it),
  `components/projects/money/invoice-paper.module.css` (parties · totals · facts · the acceptance lines) and `components/finance/po-paper.module.css`
  (the PO's acceptance block). The bar's `headWrap` / `chipFit` rule is left (the bar never prints).
- The app's grey canvas prints white, print only: the editors' surface (`app/(editor)/layout.module.css` — its grey rimmed the printed content
  with a hairline where the paper's white stopped a pixel short) and the body (`app/globals.css` — under a short paper, the portal's invoice,
  the rest of the page printed grey whenever backgrounds print, as a PDF renderer prints them).
- The four own stores read through `screenOnly()`: `components/leads/detail/info-column.tsx` (the column's default — under print at a paper's
  width it took "folded"), `components/visualizer/editor/describe-box.tsx` (one line or two), `components/projects/choices/project-choices.tsx`
  (reduced motion) and `components/shell/shortcuts/shortcuts-layer.tsx` (hover) — the last two are no-ops by `screenOnly`'s own rule (no width
  in the query), kept for one way of asking.
- Checked after: the studio's invoice, receipt, PO, selection receipt and credit note; the client's `/invoice/<token>` and `/receipt/<token>`;
  the vendor's `/po/<token>`; the portal's invoice; a contract's preview — each A4, every page carries words, the letterhead right as at the
  desk, the parties side by side; a phone's screen still stacks (390 touch); 1440's screen unchanged. Screen unchanged at every width (the
  rules only stop applying to print).

### 5 · The Price book's empty states · **built (words only)**

Company › Price book › Items' and the quote's Price book dialog's empty help said "(⋯ › Price book › Save to Price book)" — a submenu the restore
removed (R-178…180: Save to Price book is at the ⋮'s top level). Now "(the line’s ⋮ › Save to Price book)". Sections' and the dialog's said "a
section’s ⋯ › Save to Price book" — the row's menu is ⋮ (`more_vert`); now "a section’s ⋮ › Save to Price book". Checked: at 1440 an Owner's
line ⋮ and section ⋮ both carry "Save to Price book" at the top.

## 2 · Questions for Vicky (held to the end)

1. **B-Q1 — two questions in one dialog.** The house "… Mark it anyway?" stays above "Which grade did Vivien choose?" (nothing removed). Could drop
   "Mark it anyway?" on a graded quote. *Built: both. Recommend keep.*
2. **B-Q1 — the primary's words differ by quote.** A graded quote's reads "Mark as confirmed · E0" (the grade dialog's words, as the brief asked);
   a one-price quote's keeps the house "Mark “Confirmed”". Could unify as "Mark “Confirmed” · E0". *Recommend keep for now.*
3. **B-Q1 — the dialog is the house confirm's 400 and a centred card on a phone** (the grade dialog was 480 and a bottom sheet on a phone).
   *Recommend keep — one dialog, the house one.*
4. **B-Q2 — sub-lines.** `lines_json` can also keep sub-lines ("2 lines under"); the recommendation named parts only, so they aren't shown. *Recommend
   the same fold says "With n lines under" if studios save sub-lines to the book.*
5. **B-Q2 — Cost is per unit** (the grid's Cost column), not qty × cost. *Recommend keep.*
6. **Item 5 — on a phone or a touch tablet** Save to Price book is one level in (⋮ › More… › Save to Price book); the sentence names the desk's
   path. *Recommend keep (the book is set up at a desk), or add "(under More… on a phone)".*
7. **B-H3 — margins.** The money papers keep the browser's margins (their print padding is 0); I did not add the quote's `@page { margin: 0 }`
   (REG-4031) — that would put their text on the paper's edge. A developer's PDF renderer (`lib/services/pdf.ts`) sets its own. *Recommend keep.*
8. **B-H3 — the vendor's `/po/<token>` prints its status note** ("You accepted PO-2026-003 on 30 Aug ’26. … To change your answer, call …") above
   the paper, as its screen shows it (found, not changed — it isn't a layout break). *Recommend hiding it in print, as the bars are.*

## 3 · Ledger

| What | Where | Was | Now |
|---|---|---|---|
| The grade question on a hand mark | every quote status menu (editor pill · Quote screen · lead's Quotes tab · Tools › Quotes · phone cards) | a second dialog after the house confirm | inside the house confirm; its primary waits for a pick |
| The mark's primary on a graded quote | the confirm's foot | "Mark “Confirmed”" then, in the second dialog, "Mark as confirmed · E0" | "Mark as confirmed" (disabled) → "Mark as confirmed · E0" → "Marking…" |
| The grade question on Mark as signed | the contract's Mark as signed (lead's Contracts · Tools › Contracts · the editor) | after a first press, as a red field error | from the first view, the question + line + cards; Mark as signed waits |
| "Which grade did The choose?" | contract with no recipient | the server's "The client" split | names the lead; "the client" when nobody is named |
| Built from n parts | Company › Price book › an item's dialog (edit and read-only) | not shown | a fold under the prices: Part · Qty · Unit · Cost (costs only) + one line |
| Paper print layout | invoices, receipts, POs, selection receipts, credit notes, contract papers (studio · client links · portal · vendor link) | the phone's layout at A4 with default margins | the desk's |
| Print canvas | the (editor) route group's surface · the body | grey (a hairline rim; a grey band under a short paper) | white in print only |
| Empty-state path | Price book › Items · Sections, the quote's Price book dialog | "⋯ › Price book › Save to Price book" · "a section’s ⋯" | "the line’s ⋮ › Save to Price book" · "a section’s ⋮" |
| `ConfirmDialog` | house | message + two buttons | + optional `children` · `confirmDisabled` · `confirmTestId` (defaults = as before) |

## 4 · The guard and the probes

**The guard** (`guard.mjs diff uq/w9/guard-before.json uq/PQ/g.json`, on the final source):

```
snapshot: 173 pages · 1117 server actions called · 4195 control handles · 120 keys
✓ pages: none gone
✓ server actions a screen calls: none gone
✓ control handles (data-testid · data-kb): none gone
✓ keyboard shortcuts: none gone
  new handles: 3   (testid:item-parts · item-parts-toggle · item-part)
```
`grade-pick` and `grade-pick-mark` are kept (the cards' and the primary's own handles, now in the one dialog); `mark-signed-grade` · `mark-signed-save`
kept. Two new server actions are called: `quoteGradeAsk`, `contractGradeAsk` (reads).

**Static:** `npx tsc --noEmit -p .` clean · `npx eslint` on every touched folder: 0 errors (`components/quotes` fully clean — the three known
errors gone; 3 old `no-location-assign` warnings in `contract-editor.tsx` remain, not mine) · `npm run design:lint`: nothing new · CSS load order: no
new override that depends on order (the parts table composes the layered card-table core; the papers' rules keep their selectors, only their media
gains `screen and`), so the order scan wasn't needed.

**Probes** — `RUN_DIR=uq/PQ/run … run.cjs 3922 …` on fresh copies of the 0121 base (no repairs). The first 21 ran on build 4 (the final source less
the one `globals.css` print rule); `up-pq` and `uq-print` ran again on the final build:

| id | result | notes |
|---|---|---|
| **up-pq** (new) | **82 / 0** (final build) · 82 / 0 (build 4) | every item, 1440 + 390 touch, A4 prints at 10 mm margins, the DB as found |
| uq-c | 48 / 0 | two grades; its "Mark as confirmed asks which grade" step passes unchanged (the `grade-pick*` handles kept) |
| uq-print | 26 / 0 (final build) | the quote papers' print, A4 and Letter |
| uq-b34 · pm2-s12 · pb-r2 · pb-r3 · pb-modal | 66 · 72 · 41 · 30 · 18, all green | build-ups, the Price book and its dialogs |
| qe-r1 · qe-r2 · qe-r4 | 46 · 34 · 14, all green | the quote editor (status, approval, signing through a contract) |
| rq-k1 · rq-k4 | 122 · 146, all green | the Quote screen ≤1024, the lists / cards |
| ux-p5 | 59 / 0 | **restated one step** (below) |
| ct-r1 · ct-r4 · rc-c4 · pm2-s03 · sw-r2 | 38 · 30 · 147 · 80 · 27, all green | contracts: Mark as signed, lists, cards |
| rp-pk4 | 132 / 0 | money on the move (the papers' screen at 390 / 768) |
| pj-gap-b | 71 / 1 | **not mine:** "8 the listing raises it as a Needs attention reason" fails on the **base `dc234b68` too** — I stashed my work, built the base and ran it: the same 71 / 1. For the orchestrator. |

**Restated:** `design-source/verify/ux-build-2026-09-30/P5/verify-p5.cjs` (C9 · the row's Mark as signed) — Vivien's contract asks which grade as the
dialog opens now, and Mark as signed waits for a pick, so the probe picks first, then presses (its line carries `(the pending pass 2026-11-03, a
deliberate change — B-Q1)`). No functional check weakened or deleted.

**Shots** (banked, `design-source/verify/uat-655/pending/pq/`, 33): `bq1-*` (the editor's one dialog before / after a pick 1440, the Quote screen 390,
the lead's tab and Tools › Quotes 1440, the contract's Mark as signed 1440), `bq2-*` (the parts fold 1440 · read-only 1440 · 390), `bh3-*` (each paper
at 1440 and its A4 print rendered to PNG — the studio's invoice / receipt / PO / selection receipt / credit note, the client's invoice and receipt
links, the vendor's PO link, the portal's invoice, a contract's preview; the invoice at 390), `p5-*` (the line's ⋮, the empty Items, the quote's
empty Price book dialog). The before of B-H3 (the phone layout on A4) is in `uq/PQ/before/`.

**A note for the orchestrator:** `git stash` is shared between worktrees. While I tested the base (stashing my work), PH popped my stash by mistake;
PH put it back untouched ("PQ's own changes — taken by PH's 'git stash pop' by mistake…"), I popped it, and the diff is exactly mine (25 files,
+234 / −97, the same as before the stash, plus the three new files).

## 5 · Requests (files I don't own)

None — every file touched is in this package's lane (`design-source/verify/regression/probes.cjs` gains one line for `up-pq`; `ux-p5`'s one
step is restated, see above).

## 6 · Migration / repair

None.

## Files touched

`components/leads/quotes/use-quote-status.tsx` · `components/quotes/grades/grade-pick-dialog.tsx` · `components/om/confirm-dialog.tsx` ·
`app/quotes/actions.ts` (`quoteGradeAsk`) · `app/contracts/actions.ts` (`contractGradeAsk`) · `components/contracts/editor/dialogs.tsx` ·
`components/contracts/editor/contract-editor.tsx` · `components/contracts/list/contracts-workspace.tsx` · `components/leads/contracts/lead-contracts.tsx` ·
`components/quotes/editor/quote-editor.tsx` · `components/company/price-book/built-from-parts.tsx` (new) · `components/company/price-book/item-dialog.tsx` ·
`components/company/price-book/price-book.module.css` · `components/company/price-book/price-book-items.tsx` · `components/company/price-book/price-book-sections.tsx` ·
`components/quotes/editor/items/price-book-dialog.tsx` · `components/contracts/render/contract-paper.module.css` · `components/projects/money/invoice-paper.module.css` ·
`components/finance/po-paper.module.css` · `app/(editor)/layout.module.css` · `app/globals.css` (one print rule) · `components/leads/detail/info-column.tsx` · `components/projects/choices/project-choices.tsx` ·
`components/visualizer/editor/describe-box.tsx` · `components/shell/shortcuts/shortcuts-layer.tsx` · `design-source/verify/uat-655/verify-up-pq.cjs` (new) ·
`design-source/verify/regression/probes.cjs` · `design-source/verify/ux-build-2026-09-30/P5/verify-p5.cjs` · shots `design-source/verify/uat-655/pending/pq/`.
