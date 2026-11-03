# The pending calls build (2026-11-03): 58 cards, built as drawn

**This brief adds to `$U/brief.md`. Read that in full first.** Its §0 (paths: never `MAIN`, never `local.db`; the limiter; one server at a
time), §1 (the repo's rules), §6 (checking your work) and §7 (what you hand back) bind you. `$U/brief5.md` §0 binds you too: **no questions
mid-build** — where something is open, build the recommended answer, keep it reversible, and list it under *Questions for Vicky (held to the
end)* in your outcome.

## 0 · What this is

Vicky asked for "a detailed report with your recommendations and visual proposals for each item before building it … make sure this time we
are building every line item and the parity from 1.0 to 2.0 that has been newly built in 1.0". The report is 98 cards, each a 1.0 line, an
open call or a PLG left-out row, drawn on today's 2.0 screens. **He answered all 98 "As recommended"** on 2026-11-03 ("i marked everything,
you can go ahead and build"). 58 cards say **Build**; they are this round. (The others are Keep as is, the developers' or Hold. They are not
yours.)

**The cards are the spec.** They live in the record folder (in your worktree):
`design-source/context/feedback/06-uat-comments-246-655-audit-2026-11-01/pending-proposal-2026-11-03/`
- `items/<id>.json` — read your card in full before you build: `v1` (what 1.0 does), `today`, **`proposal` (what you build)**, `why`,
  `keeps` (what must not change or be lost), `copy` (the new words — use them exactly; they are his now), `reverses` (the REG it reverses —
  say it in your register row), `size`, `schema`, `changed`.
- `img/<id>-proposed-*.jpg` — the proposal drawn on today's screen with a dashed outline round what changes. **Match it.** `img/<id>-today-*`
  is the starting point.
- `alternatives` were **not** chosen. Don't build them.
- Where a card's source names a 1.0 commit, read it in 1.0 (brief.md §0) when its behaviour helps you get a detail right.
- `README.md` lists every card; `ledger/` holds the line-by-line 1.0 check (read the row a card links to when you need 1.0's detail).

The house rules hold as in every round: **nothing removed** (the restore of 31 Oct: "I don't want to lose anything"), a member's own choices
kept, every route / handle (`data-testid` · `data-kb` · `aria-label`) / shortcut / ⌘K entry kept, ≥ 1025 changes only where a card is about
the desk, generic across 2.0 (where the same concept also lives elsewhere, it reaches there too — say where in your outcome), a record page
(a lead, a project) keeps its tab strip on a phone.

## 1 · Where you work

- **Worktree:** `/Users/vicky/Documents/GitHub/op-uq-<P>`, branch `pending-calls-2026-11-03/<P>`, from the WIP base **`d3cb40e5`** (exactly
  Vicky's tree today: Cut 2 `a430421d` + REG-4720 · 4721 + the drawn report). Leave your changes uncommitted; **your diff is taken against
  `d3cb40e5`**.
- **Scratch DBs:** `$U/<P>/` (`lane.db` · `build.db` · `run/*.db`) — the baseline (repairs to R197 inside it), migrated to **0122**. Copy
  before a run that writes.
- **The guard's before:** `$U/w10/guard-before.json` (173 pages · 1,122 server actions · 4,208 handles · 120 keys). Nothing may go missing.
- **Ports, REG range, repair, probe:**

| P | Ports | REG | Repair | Probe (`design-source/verify/pending-calls/verify-pc-<p>.cjs`, id `pc-<p>`, args `['$DB', '$L/shots', '$BASE']`) |
|---|---|---|---|---|
| **QE** | 3931 · 3932 | 4730…4769 | R200 if needed | `verify-pc-qe.cjs` |
| **QP** | 3933 · 3934 | 4770…4799 | — | `verify-pc-qp.cjs` |
| **QA** | 3935 · 3936 | 4800…4829 | — | `verify-pc-qa.cjs` |
| **PX** | 3937 · 3938 | 4830…4859 | — | `verify-pc-px.cjs` |
| **SX** | 3939 · 3940 | 4860…4889 | — | `verify-pc-sx.cjs` |
| **LD** | 3941 · 3942 | 4890…4919 | **R198** (c21) | `verify-pc-ld.cjs` |
| **RO** | 3943 · 3944 | 4920…4949 | R199 if needed | `verify-pc-ro.cjs` |

  Never 3000, 3001, 3011, or another package's port.
- **Register rows** in `$U/<P>/reg.md`, source `his pick 2026-11-03 ("As recommended" on card <id>) — pending-proposal-2026-11-03/items/<id>.json`;
  the card's `copy` as `(invented copy: "…")`; the card's `reverses` named.
- **Shots** banked under `design-source/verify/pending-calls/<p>/` (each card at 1440 and 390, plus 768 touch where the card is about a tablet).
- **Probes:** one check per card (the rule, not a count), honours `BASE`, reads its dates from the records, sqlite3 waits 30 s for a lock,
  leaves its DB as it found it, `node --check`. **Don't edit `design-source/verify/regression/probes.cjs`** — put your probe's `add(…)` line
  under *Requests*. Restated probe lines carry `(the pending calls build 2026-11-03, a deliberate change)`. Never weaken or delete a
  functional check.
- **Migrations** (only the lanes named in §2): add columns / tables in `lib/db/schema.ts`, `npm run db:generate` in your worktree, apply to
  your copies. The orchestrator regenerates **one** combined `0123_pending_calls` at landing — name every column in your outcome; never
  hand-edit the journal. Additive only. Prefer settings JSON where it carries the meaning honestly.
- **Lint:** `npx tsc --noEmit -p .` clean, `npx eslint` clean on your folders (0 errors today), `npm run design:lint` must not rise.

## 2 · The packages (each item = one card; read it first)

### QE — Quotes: the Items table and the editor
Cards: `c02-r175` · `c02-r178` · `c02-r182` · `c02-r197` · `c02-r200` · `c06` · `p1-c1` · `p1-c13` · `v1x-part-cents` · `v1x-book-cost` ·
`v1x-name-spaces` · `v1-contractor-per-category`.
- **Migration:** yes — the columns the cards name (`p1-c1` line discount mode + amount on `quote_items`; `v1x-part-cents` a part's unit cost
  past a cent on `quote_items` (and Price book parts in `price_book_items.lines_json` carry the same); `p1-c13` `quotes.total_round_step`;
  `v1-contractor-per-category` `quotes.trade_vendors_json`).
- **Owns:** `components/quotes/editor/items/*` (table, rows, cards, menus, summary, the quote's Price book dialog, Add Item),
  `components/quotes/editor/quote-bars.tsx`, `components/quotes/editor/text/*`, `components/quotes/screen/*`,
  `components/quotes/create-quote-modal.tsx`, `lib/quotes/math.ts`, `lib/quotes/arith.ts`, `lib/quotes/settle-parts.ts`,
  `lib/quotes/policy.ts`, `lib/quotes/follow-up.ts`, `app/quotes/items-actions.ts`, `app/quotes/text-actions.ts`, `app/quotes/actions.ts`
  (the lock's server refusals). For `p1-c13`'s printed line, a small hunk in the totals region of `components/templates/render/slices.tsx`
  (QP owns the rest of that file).
- `c06` is a lock: refused on the server for every write that changes a Confirmed or Signed quote's lines, T&Cs or Notes (items, parts,
  sub-lines, areas-linked quantities, text, sections, discounts, Price book inserts, paste, fill), with the card's words; Revise is the way.
  Read `lib/quotes/policy.ts` `keepsItsClientView` (REG-3597) — the same rule's shape. The client view lock stays.
- `v1x-part-cents`: the client never sees the extra decimals (`clientQuoteOf` / `DocData.sums`); Excel export keeps them (QA owns the writer
  — put the column's needs under Requests).

### QP — Quotes: the print, templates and the brand kit
Cards: `c02-r225` · `c30` · `c31` · `c32` · `c34` · `v1-hex` · `v1x-date-zero` · `v1x-pay-mark` · `p1-c7`.
- **Migration:** no (template design JSON, the brand kit's settings, the payment template's rows JSON, `settings.trade_notes`).
- **Owns:** `components/templates/**` (renderer except the totals hunk above, editor), `lib/templates/**`, `components/company/templates/**`
  (brand kit, galleries, the payment template editor), `lib/company/payment-templates.ts`, `app/company/templates-actions.ts`,
  `app/company/payment-templates-actions.ts`, `app/settings/trades-table.tsx` + the trade note's save, `lib/settings/trade-markups.ts` and the
  trade notes' readers.
- `v1-hex`: kit colours only (REG-556) — the studio's own named colours join the kit; every kit colour menu lists them (the Items table's
  *Words on this line* menu is QE's file: put the exact change under Requests if it doesn't read the kit list already). Template text boxes'
  colour + background from `d08175e87` are answered by the same kit (the card says how).
- `c30`: notes already stored as plain text print as they did.

### QA — Quotes: approval, client links, downloads, exports and the Price book
Cards: `c25` · `c26` · `p1-c2` · `p1-c5` · `c27` · `c02-r203` · `p1-c8`.
- **Migration:** yes — `p1-c8` `price_book_items.sku · sub_category · internal_note`; `p1-c5` whatever the code step needs to remember a
  verified visitor (a table or columns — the card says which; mirror the signing link's code (`CodeBoxes`, `contracts.sign_token`'s pattern)
  and the portal's sign-in stand-in "any six digits").
- **Owns:** `lib/quotes/approval-route*.ts`, `lib/quotes/send-checks.ts`, `components/quotes/send/*`, the QuoteRules region of
  `lib/settings/types.ts` + `lib/settings/queries.ts`, the Quote approval / Quotes & pricing cards in `app/settings/settings-view.tsx`,
  every Download PDF / print / Excel path (`components/quotes/preview/quote-preview.tsx`'s bar, the editor header's download, the lists'
  `use-quote-downloads.tsx`, `components/om/use-paper-download.tsx`, `?print=1`, `lib/services/pdf.ts`), the client's quote pages
  (`app/quote/[token]`, `app/confirm/[token]`, `components/quotes/view/*`, `components/quotes/confirm/*`, `lib/quotes/view-link*.ts`,
  `lib/quotes/confirm*.ts`), `lib/leads/export.ts` + `lib/xlsx.ts` (the reader must read what the writer writes — a re-imported export still
  imports), `components/company/price-book/*`, `lib/company/price-book*.ts`, `app/company/price-book-actions.ts`. For `p1-c8`'s "lands in
  its sub-category's sub-section", a small hunk in the Price book insert of `app/quotes/items-actions.ts` (QE owns the rest).
- `c26`: off by default; approvers never held; refused on the server too.
- `c27`: every Excel the app writes (leads, tasks, a quote, the lists' Download as Excel, the Price book export).

### PX — Projects, money and contracts
Cards: `c01b` · `c28` · `c02-r114` · `c10` · `p1-d7` · `v1-add-contractor` · `c33`.
- **Migration:** no (the invoice paper settings' JSON).
- **Owns:** `components/projects/**` (money, schedule, contractors, overview), `components/finance/**`, `lib/projects/**`, `lib/finance/**`,
  `app/projects/*-actions.ts`, `app/finance/*`, the invoice paper settings (`app/settings/projects-settings.tsx` / Settings › Finance's
  invoice paper card), `components/contracts/**`, `lib/contracts/**`, `app/contracts/*`.
- `c01b`: each verb shows to whoever may do it under the Payments tab's own rule (`lib/projects/payments*.ts`), refused on the server for
  anyone else; everyone else sees Open. Read the card's `changed`.
- `c28`: Standard stays the default; the layout reaches the invoice page, `/invoice/<token>`, the portal's invoice and the print.

### SX — The shell, Settings, Company and the website
Cards: `c02-r05` · `c02-r08` · `c02-r16` · `c02-r73` · `c02-rs6` · `c08` · `c16` · `c02-pages` (**Studio notifications only** — Roles &
access is RO's) · `c03` · `c04` · `p1-a5` · `c35`.
- **Migration:** yes — `c35` `members.marketing_opt_in · marketing_opt_in_at` (or on the studio record — the card says where).
- **Owns:** `components/shell/**` (the Maison AI button, rail, studio menu, You sheet), `components/dashboard/**`, `components/om/dialog.tsx`
  (+ the house Sheet for `c16`), `app/layout.tsx`, `app/settings/notifications-settings.tsx`, `app/profile/*` + `components/profile/*`,
  `components/company/profile-view.tsx`, `components/company/members-view.tsx` + `app/company/members-actions.ts` +
  `lib/company/member-rules.ts`, `components/auth/*` + `lib/studios/create.ts`, the five RS6 spots (`components/marketplace/*`,
  `components/visualizer/home/*`, the planner's name chip, the deal dialog, the "Rules for…" line) and the demo lines of `c02-r73`.
- `c16`: the card lists what the check must cover (fixed bars on the keys, the Messages pane's floor, iOS ignores it). Check every sheet and
  form on a phone (390 with a 320 px keyboard modelled as a 524 px tall viewport) and fix what rides the keys.
- `p1-a5` reverses REG-1780's "said, never refused" — name it.

### LD — Leads, Activity, the demo's data and the planner's furniture
Cards: `c02-r41` · `c02-r76` · `c11` · `c13` · `c14` · `v1-blank-task` · `c21` · `c23` · `c24-4` · `c24-8`.
- **Migration:** no. **Repair R198** (`c21`: a past record of decided leads so the AI brief's figures show — every trail per REG-343: stage
  logs, contact logs, assigned_at, quotes where a stage needs one, Activity; idempotent; ends with its verification queries; dated relative
  to the demo day (`lib/db/demo-day.ts`) so a restore moves it). **Don't run `db:baseline`** — the orchestrator does.
- **Owns:** `app/leads/[id]/*` + `components/leads/detail/*` (the empty Quotes card, quick links / ⋮ on a touch tablet), `components/meetings/*`
  + `lib/meetings/*`, `components/om/timeline.tsx` + `lib/leads/activity-glyph.ts` + the Activity feeds that draw it (lead, project, the
  quote's trail, Overview cards — `c11` / `c13` reach every one), `components/leads/tasks/*` + `components/tasks/*` (`v1-blank-task` on every
  task add: the lead's tab, `/tasks`, a project's Tasks, quick add on a phone), `scripts/repair-demo-data.ts`, `public/visualizer/**` +
  `scripts/viz/sample-looks.mts` (`c23`: quality 80 + mozjpeg, the same look at card size and 1:1, say the bytes saved), `lib/port/*`
  (`c24-4`: the port rule + `FROM-1.0-TO-2.0.md` is the orchestrator's — put the doc line under Requests), `lib/planner/**` +
  `components/planner/**` catalogue (`c24-8`: 1.0's 393 pieces join the library as 2.0's own drawn shapes, by 1.0's names, categories and
  sizes from `origin/deployment/qanvast`; the 113 MB of model files are **not** added — the card's split; the layout check learns the new
  keys; say how many pieces and the repo weight added).
- `c14` follows the project's rule (REG-4275): no Create strip on a touch tablet or a sideways phone, its links in ⋮'s Create group.

### RO — A studio's own roles
Cards: `p1-b1` · `c02-pages` (**Roles & access only**: folds by area).
- **Migration:** yes — the card's tables (roles · their permissions · a member's exceptions). Repair R199 only if the demo needs rows to
  stay consistent (the built-in roles must keep working with no rows).
- **Owns:** `lib/settings/permissions.ts`, `lib/settings/roles.ts`, new `lib/settings/role-*.ts`, `app/settings/studio-settings.tsx`
  (Roles & access), its actions in `app/settings/actions.ts` (own region).
- **The rule:** today's built-in roles (Owner · Admin · Designer · Accounting · Marketing) behave exactly as now when nothing is customised
  — every existing gate reads through one resolver, so a custom role or a member's exception changes what the server allows, not just what
  the page shows. Change the gates centrally (the helpers they already call: `runsStudio`, `seesBooks`, `runsMoney`, `isMarketing`,
  `approves`, `changesPayments`, `Viewer.costs`, the Who may do what rows …) rather than editing every call site; list every gate you route
  and any you leave (and why). REG-1824 (the roles editor held, his Q-40) is reversed — name it. Members' own row (Company › Members) is
  SX's file: put any change there under Requests.

## 3 · Generic, across 2.0 (check what applies)

Ghosts (REG-708) · keys · ⌘K · the phone (390) and the touch tablet (768 upright, 1024 sideways) · Maison AI's suggestions · Marketing's,
Accounting's and a client's view · `Viewer.costs` wherever cost shows · the CSS load order (`design-source/verify/responsive-all/css-order-scan.cjs`)
if you add an override (doubled class, never `!important`) · `npm run design:lint` must not rise.

## 4 · What you hand back

`$U/<P>/outcome.md` by `brief.md` §7 (rows = your cards, each: built / built in part / question), with the **ledger**, the guard's diff, every
probe you ran with its result and what you restated, *Requests* (exact changes in files you don't own, your probe's `add(…)` line, any
`FROM-1.0-TO-2.0.md` line), *Migration / repair* (every column), *Questions for Vicky (held to the end)*, and `$U/<P>/reg.md`.
