# FA — Quotes, money, contracts and a project's tasks · outcome (Cut 3 follow-ups, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-FA` from `1174afde`, uncommitted. REG-4950…4955 (`reg.md`). Repair **R199** (qe5). No migration.
Probe `design-source/verify/pending-calls/verify-pc-fa.cjs` (+ its helper `pc-fa-r199.mts`) — **52 / 52** on a production build (`next start -p 3951`,
a copy of `lane.db`), twice in a row, the DB identical afterwards (every touched table's dump compared). Shots banked in
`design-source/verify/pending-calls/fa/` (16: each item at 1440 and 390, qe1 at 768 touch too).

Vicky's answers (questions page, all "As recommended"): qe1 · qe5 · qp4 · px1 · ld6 — option A each.

## 1 · Rows (his five answers)

**qe1 — no Create ▾ on a Confirmed or Signed quote — built (REG-4950).** Every row of Create ▾ (New item · New section · From Price book · a VO's
Omit from the contract) adds lines, and the lock (REG-4736) already refused them, so on a locked quote it is gone: the desk's Items row
(`createMenu` is `null` and the desk `Create` button isn't drawn) and a touch tablet's Items screen (the compact toolbar's `Create` icon button).
A phone never had one (its Items foot is one Revise — new version, REG-4740 — unchanged). A Draft, Waiting for approval, Approved and With client keep
it with live rows (probe: Draft and With client). The lock's server refusal is unchanged; the Create strip (Maison AI · Price book · Templates)
stays and still says the rule on its Price book. The lock-only `disabled` / `help` / wide-width props in the menu went with it (dead once the menu
can't open locked). **Reverses REG-4738's "Create ▾ stays where it is, as drawn, its rows waiting with the rule"** (QE's question 1). Ghosts: the
editor's ghost draws the Items head as one bar (no per-button bones) — unchanged. Keys: Create ▾ had no `data-kb`.

**qe5 — one Woodcraft in the vendors — built (REG-4951, repair R199).** `scripts/repair-r199-one-woodcraft.ts` (its own file, as R198's;
`scripts/repair-demo-data.ts` imports it, runs it after R198, spreads `oneWoodcraftChecks()` into the closing checks). It finds the duplicate
"Wood Craft Carpentry" (any case / spacing) and the live "Woodcraft Carpentry Pte Ltd", then moves every record that names the duplicate to the one
that stays:
- by id — `purchase_orders` · `supplier_bills` · `expenses` · `payments_out` · `project_contractors` (`vendor_id`), `vendors.merged_into`, its Xero
  contact (`xero_links`, re-pointed, or dropped when the kept one has its own);
- by name — `quote_items.vendor`, `price_book_items.vendor`, `project_selection_options.vendor`; inside JSON as a quoted value —
  `quotes.trade_vendors_json`, `price_book_items.lines_json`, `quote_versions.snapshot_json`, `price_book_changes.changes`;
- the trail (REG-343) — `lead_events.detail`, `notifications` title · body · href, `notification_outbox` subject · body · href (name and id);
then deletes the duplicate. Idempotent (a second run: "one Woodcraft already", nothing written — row counts and the expenses' vendor ids compared).
Skipped with a note when either vendor is missing. Its last read names any other free text still mentioning the duplicate (a note only — a member's
own words are never rewritten). **R83 no longer seeds the duplicate** (its VENDORS row is gone and the touch-up expense is Woodcraft's from the start),
so a fresh database never has it and R199 has nothing to do there; R83's and R148's comments say so. In the round's base it moved **one** record (the
touch-up expense, S$45.80 on Ryan D'Souza's project). Ran the whole `db:repair` on copies of `lane.db` twice: exit 0, all checks pass (incl. R199's
four), the second run identical to the first.
What it changes on screen: Finance › Vendors lists one Woodcraft; a Woodcraft line's (and a Carpentry trade's) GST on cost now reads **"9% · vendor"**
(it read "None · vendor": `findVendor`'s name key read the two as one company and found the duplicate, which charges no GST, first). The match
itself is unchanged — his answer keeps it ("a name with or without Pte Ltd is one company"). The Vendors merge is unchanged.
Reaches: Workload › Contractors and the Schedule's crews (Woodcraft was already the only contractor), the PO / bill / payments pages (the expense now
names Woodcraft), ⌘K (one Woodcraft), the UAT step 6.16 ("pick 'Woodcraft Carpentry Pte Ltd'" — `design-source/uat/story/ch6.json`, see Requests).

**qp4 — the client's phone cards follow the template's zero choice — built (REG-4952).** `readingSections` (`components/templates/render/slices.tsx`,
one line) puts the Items block's `zeroAmount` on each reading line (`ReadingLine.zero`); `ReadingCards` reads it through two pure helpers it exports,
`lineFigure` (a S$0 amount → FOC / Inclusive the word, Nothing '', 0.00 S$0.00) and `priceLineShown` (the "qty × unit price" line goes for a S$0 unit
price unless the template prints 0.00 — the paper's Unit price cell, REG-4775). As the print does since c34: a line with a word (Print as) or no price
keeps its own path; a section's caption keeps its figure (the paper's section sums print figures — `money(…, zeroText: false)`); a graded line reads
each grade's S$0 through the same rule; a priced line keeps its figures line. Verified on `/confirm` at 390 with each of the four choices
(Inclusive · FOC · Nothing · 0.00). Reaches every page on the one `ReadingCards`: `/confirm`, `/quote/<token>`, the signing page's quote layer, the
bundle, the portal's quote — and the studio's phone Preview (verified) and the **Quote screen's document** on a phone / tablet
(`components/quotes/screen/document.tsx` draws its own section cards; it now uses the same two helpers — verified). The desk's paper is unchanged.

**px1 — Send together says the lead's number changed — built (REG-4953, + REG-4954).** `SendBundleDialog` takes `leadPhone` (the lead's Contracts tab
passes `data.lead.phone`, Tools › Contracts `bundleDocs[0].leadPhone`) and reads the change from the **first document's recipient** — the number its
phone box opens with — against it (`numberChangeOf`, PX's rule: both Singapore numbers and different). "Before it goes" sits above the client's fields
as in Send for signature: "Olivia's number on the lead is now **9123 4567**. These documents still send the code to 8123 9876." + **Use 9123 4567**
(fills the phone box; the line goes once the box holds it). Nothing changes unless pressed; sending keeps it on every document (`sendBundle` writes
the bundle's number onto each). The two dialogs now share one piece, `SendNotes` (`components/contracts/editor/dialogs.tsx`) — Send for signature's
markup, testids and words unchanged (PX's pc-px 81/81). `numberChangeParts(c, who)` in `lib/contracts/recipient.ts` takes `'contract'` (default,
"This contract still sends") or `'documents'`. **Found on the way (REG-4954):** at 390 the old number broke at its space ("8123 / 9876"); each number now
stays whole (`.sendNotesNumber`, appended to `contract-editor.module.css`) — the text is identical, so every probe reading it is unaffected.

**ld6 — a milestone's New task: an empty Enter saves "Follow up" — built (REG-4955).** `milestone-panel.tsx`: the New task field's placeholder is
`BLANK_TASK_TITLE` ("Follow up", the house grey — computed rgb(102,102,102) against the typed rgb(26,26,26)); Enter sends `taskTitleOf(typed)`, so
nothing typed adds "Follow up" (due on the milestone's last day, the project's team on it — unchanged); the field empties for the next; Esc adds
nothing; one add at a time (a held or a double Enter can't add two — `ev.repeat` and an in-flight ref). Server: `addMilestoneTask` applies
`taskTitleOf` too (a crafted blank call saves "Follow up"; never a task with no name). The panel is the desk's drawer and the phone's sheet — the same
field at every width (verified 1440 and 390). Closes LD's request 4.

## 2 · Questions for Vicky (held to the end)

1. **px1 — the line's words in Send together.** The card's sentence is "This contract still sends the code to {old}"; Send together carries several
   documents, so it says **"These documents still send the code to {old}."** (built; Send for signature keeps "This contract…"). *Readings:* (a) as
   built; (b) the card's words word for word. *Recommend:* (a) — the dialog is about the set.
2. **qp4 — the studio's Quote screen.** Its document is "the quote as the client reads it", so it follows the same rule (a S$0 line reads FOC with no
   "× S$0.00"). *Readings:* (a) as built — one rule wherever the client's reading is shown; (b) the studio's own screen keeps the figures.
   *Recommend:* (a).
3. **qe5 — the merge demo.** With the duplicate gone, Finance › Vendors has nothing to merge out of the box (the feature stays; its probe makes its own
   duplicate). *Recommend:* keep it so — a real studio's duplicates are its own.

## 3 · Ledger

| What | Where | Was | Now |
|---|---|---|---|
| Create ▾ | Quote editor › Items row (desk), a Confirmed / Signed quote | there, its rows greyed with the lock's rule | not drawn |
| Create (icon) | Quote screen › Items on a touch tablet, Confirmed / Signed | there, its rows greyed | not drawn |
| "Wood Craft Carpentry" | Finance › Vendors, every vendor picker | a second, GST-less Woodcraft | gone — its expense is Woodcraft Carpentry Pte Ltd's |
| GST on cost | a Woodcraft line / Carpentry trade, Items' internal columns | "None · vendor" | "9% · vendor" |
| A S$0 line | the client's phone cards (/confirm, /quote, signing, bundle, portal), the phone Preview, the Quote screen | "1 Lot × S$0.00" · "S$0.00" | the template's choice: FOC / Inclusive · blank · or (0.00) "1 Lot × S$0.00" · "S$0.00" |
| "Before it goes" + Use {new} | Send together (lead's Contracts tab, Tools › Contracts) | — | when the first document's number isn't the lead's |
| A number in the line | Before it goes (both send dialogs) | could break at its space | whole on its line |
| New task's placeholder | a milestone's panel (Schedule) | none | "Follow up" in grey |
| Enter on an empty New task | a milestone's panel | nothing | adds "Follow up" |

## 4 · The guard and the probes

**Guard** (`guard.mjs diff $U/w11/guard-before.json $U/FA/g.json`): pages none gone · server actions none gone · handles none gone · keys none gone ·
new handles 0 (173 pages · 1,138 actions · 4,310 handles · 120 keys).

**Static:** `npx tsc --noEmit -p .` clean · `npx eslint` on every file touched: 0 errors (4 old `no-img-element` warnings in `slices.tsx`) ·
`npm run design:lint` — nothing new.

**My probe** `pc-fa` (52): qe1 10 · qe5 8 · qp4 9 · px1 11 · ld6 13 · page errors 1. On the round's base (duplicate present) it runs R199 on a scratch
`.backup` copy (and once more for idempotence), then — for the screen checks — runs R199 on its live DB from a sidecar snapshot and puts every row back
in `finally`; on a base where R199 already ran it checks the duplicate is absent instead (§4c).

### 4b · Area probes (`run.cjs` on the build of my tree, `RUN_DIR=$U/FA/run` — the round's base, the duplicate still in it; two lanes, 3951 · 3952)

| Probe | What it covers for me | Result |
|---|---|---|
| pc-qe | c06's lock (qe1's neighbour), the trade vendor (qe5) | 72 / 72 |
| pc-qp | c34 (qp4's print), the paper | 63 / 63 |
| pc-qa | the client pages' reading cards | 98 / 98 |
| rq-k1 · rq-k2 · rq-k3 · rq-k4 | the Quote screen, Items on the move (Create on a tablet), the Preview, the client's pages | 122 · 99 · 94 · 146 — all green |
| pm2-s44i | the Items table (Create ▾ › From Price book · New item) | 110 / 110 |
| pb-modal | the Price book from the editor | 18 / 18 |
| uq-qp1 | photos on the client's cards | 46 / 46 |
| uq-c | two grades on the client's cards | 48 / 48 |
| ux-p4 | Create ▾ › From Price book on a Draft | 59 / 59 |
| pc-px | c33 (Send for signature's line — now through `SendNotes`) | 81 / 81 |
| ct-r3 · rc-c1 · uq-qs2 | the bundle, the Contract screen's send, the bundle's links | 30 · 176 · 55 — all green |
| pc-ld | v1-blank-task (ld6's rule) | 77 / 77 |
| pj-r2 · rp-pk3 | the Schedule and its panel, the phone Schedule | 88 · 131 — all green |
| pj-gap-f1 | the Vendors merge (restated, §5) | 85 / 85 |
| pm2-s45b · ur-pj · ur-fn | contractors (Woodcraft "WC"), Workload, the bill check on Woodcraft's WC-2391 | 75 · 68 · 57 — all green |

23 probes, all green; nothing restated in them except `pj-gap-f1` (below). None depends on the hour.

### 4c · The base as it will be (R199 applied — `$U/FA/run199/base.db`, the regression's base with R199 run on it)

- `pc-fa` **50 / 50** (its qe5 block checks the duplicate is absent instead of removing it — 2 checks fewer), the DB identical afterwards.
- `pj-gap-f1` **85 / 85** — the merge makes its own "Wood Craft Carpentry" with Woodcraft's touch-up expense, merges it, Undo, and takes it out again
  (the lane's DB afterwards: no duplicate, the expense on Woodcraft).
- `pm2-s45b` 75 / 75 · `ur-fn` 57 / 57 · `pc-qe` 72 / 72.

**Restated:** `design-source/verify/projects/verify-pj-gap-f1.cjs` — its Vendors merge block now makes its own duplicate (as R83 seeded it) when the
base has none, and removes it in `finally`; every check unchanged *(Cut 3 follow-ups 2026-11-03 — question qe5, R199, a deliberate change)*.

## 5 · Requests

- **`design-source/verify/regression/probes.cjs`** (the orchestrator's): `add('pc-fa', 'pending-calls/verify-pc-fa.cjs', { args: ['$DB', '$L/shots', '$BASE'], patch: ROOTED_R })   // FA (Cut 3 follow-ups 2026-11-03): qe1 · qe5 (R199) · qp4 · px1 · ld6`
- **The UAT workbook:** step 6.16's words now pick "Woodcraft Carpentry Pte Ltd" (`design-source/uat/story/ch6.json`, edited in my tree) — rebuild
  `OpenMaison-2.0-UAT.xlsx` (`build_uat.py`) at landing, or change the testers' tab by hand if they have typed into it.
- **Landing order:** R199 has to reach the baseline — `db:repair` then `db:baseline` (the orchestrator's). **But see §7.1 first**: a second
  `db:repair` on the Cut 3 baseline also writes two quotes and two contracts that aren't R199's.

## 6 · Migration / repair

No migration. **Repair R199** — `scripts/repair-r199-one-woodcraft.ts` (`repairOneWoodcraft`, `oneWoodcraftChecks`, `DUPLICATE_VENDOR` ·
`KEPT_VENDOR`), wired in `scripts/repair-demo-data.ts` after R198; **R83 edited** (the duplicate no longer seeded; the touch-up expense on Woodcraft).
Tables written: the ones listed in §1 qe5 (in the base: `expenses` 1 row re-pointed, `vendors` 1 row deleted). Checked: `db:repair` on a copy of
`lane.db` → all checks pass, a second run writes nothing; R199 alone on a copy of the regression's `base.db` → the same (`$U/FA/run199/base.db`, kept
for the orchestrator). `pc-fa`, `pj-gap-f1`, `pm2-s45b`, `ur-fn` and `pc-qe` were also run on that R199 base — see §4c.

## 7 · Found on the way (not mine — for the orchestrator)

1. **A second `db:repair` on the Cut 3 baseline isn't a no-op** (before R199 and apart from it): on a copy of `lane.db` it adds **OM-10012 (Lionel Tay)
   and OM-10013 (Priscilla Ho)** — two Signed system quotes with 22 lines each, their schedules, files, terms — **and two contracts**. Cause: R4/R5
   ("a Quote Sent or Won lead has a quote") runs before R198 in the file, and R198's two past Won leads were won on an *uploaded* signed quote (a file,
   no `quotes` row), so the next run gives each a quote R198's story doesn't have. Landing R199 through `db:repair` will bring these in too.
   *Recommend:* LD's R198 (or R4/R5) skips a lead won on the Won step's uploaded quote (R4/R5 could ignore leads with a `Signed quote — …` file /
   `contracts.source = 'uploaded'`), then retake the baseline. Not touched here.
2. `verify-pc-qe.cjs`'s comment on the duplicate (`v1-contractor-per-category` step) is now out of date (it picks Painting to avoid it); harmless.

## 8 · Files (my tree, against `1174afde`)

Changed: `components/quotes/editor/items/items-section.tsx` (qe1) · `components/templates/render/slices.tsx` (qp4, one field + one line) ·
`components/quotes/confirm/reading-cards.tsx` · `components/quotes/screen/document.tsx` (qp4) · `lib/contracts/recipient.ts` ·
`components/contracts/editor/dialogs.tsx` · `components/contracts/editor/contract-editor.module.css` (appended) ·
`components/contracts/send-bundle-dialog.tsx` · `components/leads/contracts/lead-contracts.tsx` · `components/contracts/list/contracts-workspace.tsx`
(px1) · `components/projects/schedule/milestone-panel.tsx` · `app/projects/schedule-actions.ts` (ld6 — one import line and one line in
`addMilestoneTask`, apart from FC's call sites) · `scripts/repair-demo-data.ts` (R83's list, R148's comment, R199's call and checks) ·
`design-source/uat/story/ch6.json` (step 6.16) · `design-source/verify/projects/verify-pj-gap-f1.cjs` (restated).
New: `scripts/repair-r199-one-woodcraft.ts` · `design-source/verify/pending-calls/verify-pc-fa.cjs` · `design-source/verify/pending-calls/pc-fa-r199.mts`
· `design-source/verify/pending-calls/fa/*.png` (16 shots).
Never touched: Vicky's tree, `local.db`, ports 3000 / 3001 / 3011; my servers (3951 · 3952) are stopped; `db:baseline` not run.
