# Yash's R-B designs, checked against 2.0 (2026-11-05)

Yash is porting 2.0's quote editor into 1.0 / PLG ("Quote Editor v2"). For what the prototype never drew but 1.0's Digitizer has, he
designed his own pieces in Vicky's language and asked for sign-off: `docs/features/quote-editor-v2/r-b-designs.md` on 1.0's
`round6/base` (`c7fef8f42`, 211 lines). Vicky's rule of 2026-11-05: *"I don't want to lose anything from what Yash has created — build
them in 2.0 without losing them."* This page reads each design against 2.0's code at Cut 6 (`38379a03`) and sorts it: **A** 2.0 has it,
**B** Yash adds pieces 2.0 lacks with no clash, **C** it clashes with a 2.0 decision, **D** it only fits 1.0's model. INV-115 (section
notes) is skipped — another lane is building it. Read only; nothing was built.

Two things to know before reading. First, Vicky already answered several of these for Yash on **3 Nov**
(`design-source/context/parity/33-v1-sweep-2026-11-03/answers-for-yash.md` §2 and §4): price tiers, sorting the Items by a head, the
lock at Sent / Approved and "Re-sync PDF" were dropped. Today's rule reopens them, so they are listed under C with both dates. Second, the
Digitizer dialog Yash cites (`DLG`, `src/components/leads/quote-digitizer-dialog.tsx`) is gone from `round6/base`; only its git history and
the port's own v2 code (`src/components/quotes/editor/`, `src/lib/quotes/v2/`) remain.

## The designs

| Design | What Yash designed (one line) | Class | What 2.0 would gain, or what clashes | Size |
|---|---|---|---|---|
| Already built 1 — "Saved" | "Saved · 2 min ago", every 30 s, an error state, "Saving..." | A + B | 2.0 has the label (`lib/format.ts` `savedLabel`, `useSavedClock`). **Gain:** "Saving…" and a not-saved state in the quote editor's header, as the template editor has. Keep 2.0's words ("Saved 2 mins ago"), not his "·" and "min". | S |
| Already built 2 — header gates | Approver-only status rows, Archive in place of Delete from Approved on, ≤1024 fold | A + B + C | "approvers only" (REG-590), the ≤1024 fold and the role rule on Delete exist. **Gain:** Archive in the editor's ⋮ (the lists have it). **Clash:** Archive replacing Delete from Approved on vs REG-625 Q-28. | S |
| Shared — the trade bucket's ⋮ | A ⋮ on a bucket row in View by: Trade | B | The bucket row has only drag, "+" and fold (`items-table.tsx`). Home for INV-110 · 114 · 115 · 116's rows. Coordinate with the INV-115 lane. | S |
| INV-105 | Find costs that look like line totals; divide them by the quantity | C | Not in 2.0. The 15 Oct sweep marked it "Decided — not built" because the paste dialog maps columns. Typed lines and Upload a quote skip that dialog. | M |
| INV-110 | Price a whole trade as one lump sum, its items unpriced | B | 2.0 can do it by hand (Print as › *A package* on one line, *Packaged* on the rest, REG-555 + wave A). **Gain:** one dialog that does it in one step, with Undo. | M |
| INV-111 | Volume tiers reprice a Price book line when its quantity changes | C | Declined: REG-650 Q-06, REG-1807, and 3 Nov (§4, ledger C·8). | L |
| INV-112 | A side drawer with every field of a line | B + C | 2.0 has the drawer on touch tablets only (`items-table.tsx` `paneDrawer`). **Gain:** it at the desk, plus a Price book block (link, Unlink, the book's price changed). **Clash:** per-line waste (REG-1804), tax inclusive (held, `h5`), tags (no home, ledger C·8). | M |
| INV-113 | Update the item from this line / Save as a new item / Propose | A | Built: `table-menus.tsx` (REG-653), `BOOK_RULE`, personal items. | — |
| INV-114 | Add category with suggestions and "Also add to your price book" | A + B | Every studio trade is offered already (REG-561), and duplicates are answered. **Gain:** "Also add to the studio's trades" for Owners and Admins, suggestions, the bucket's "Add to the studio's trades". | S |
| INV-116 | Rename a category lead-wide, merge on collision | B + D | **Gain:** rename a trade on this quote, with a merge confirm. The lead-wide cascade is 1.0's lead metadata (D). **Found:** Settings' trade rename rewrites signed quotes' lines. | M |
| INV-118 | Sort the Items by a column head, view only | C | REG-483 (removed on his word), REG-1712, 3 Nov §4. | M |
| INV-119 | Where each line came from: the menu's head + an optional column | B | 2.0 says "From the Price book · {name}" only. **Gain:** a line's source (upload, Maison AI, template) — needs `quote_items.source`. | M |
| INV-120 | "3 need pricing" with previous / next, a hint by Subtotal | B | 2.0 has the rule (`lib/quotes/send-checks.ts` no-price), shown at send and in Maison AI. **Gain:** the jump chip while working, the Subtotal hint, the phone card's caption. | S–M |
| INV-121 | Bulk Move to a bucket; VO Omit / Restore | A + B | Move to section (REG-2369) and VO Omit / Restore (REG-1191) exist. **Gain:** Move to a trade or room in those views; Omit / Restore in a VO line's ⋮. | S |
| INV-122 | Cell ranges, copy and paste a range, series fill, Esc order | A + B + C | Expand (REG-434), one-column runs and series fill (REG-2450), row copy (REG-476) exist. **Gain:** a range across columns and ⌘C on it. **Clash:** pasting a block in place vs REG-476. | M |
| INV-123 | Remove all items, with a confirm and Undo | B | Today: Select all, then Delete. **Gain:** one row that says what stays. | S |
| INV-050 | On an entity change: "This quote only · Switch all 3 quotes" | C | REG-2297 settled it by design: each quote is issued from its own entity (D-101). | M |
| INV-051 | Entity locked once the lead has a project | A + B | Built for the quote a project bills from (REG-2387, `lib/quotes/bills-project.ts`). **Gain:** an *Open P-…* link in the helper. | XS |
| INV-054 | General Info read-only from Sent for approval on | C + B | 2.0 locks lines, Terms and Notes at Confirmed / Signed only (REG-4736…4738) and nothing before (REG-624 Q-04; 3 Nov §2 "one rule on both products"). **Gain:** General Info joins the Confirmed / Signed lock — today it still edits on a signed quote. | S |
| INV-133 | Any payment row can be a fixed amount ($ / %) | C | 2.0: only the first payment, behind the studio's switch (REG-1563, "the fixed fee stays first"). | L |
| Share group | Copy preview link · Send to portal · Re-sync in the ⋮ | A | The ⋮ already has *Copy confirmation link* and *Share a view-only link* (REG-1684). | — |
| INV-152 | Apply the studio's default template on first open | A | 2.0 pins it when the quote is made (REG-2301, `app/leads/quotes-actions.ts` `createQuote`). | — |
| INV-169 | The preview in its own window, kept live | B | Not in 2.0. The Client view pane sits beside the editor (REG-497); a second window is for a second screen. | M |
| INV-172 | "Approve this quote?" before every Approve | C | 2.0 approves in one press (REG-624 Q-22) and asks only before the client's statuses (REG-769). Approved doesn't lock in 2.0, so his message would be untrue. | S |
| INV-184 | Hold Download / Print / Share until approved | A | Built: Settings › Quotes & pricing › Downloads (REG-4805 · 4806, `heldFromDownloads`); the view-only link waits (`viewLinkBlock`). | — |
| INV-189 | Keep a version when the quote first goes to the client | B | 2.0 keeps a version on Revise only (REG-565). An edit after sending changes the live link (REG-624 Q-04), so "what the client got" is lost. | M |
| INV-194 | Copy a live preview link | A | *Share a view-only link* (`/quote/<token>`, REG-1684 · 1685) and the optional code (card `p1-c5`). | — |
| INV-195 | Send the quote to the client's portal | A | The portal lists every quote With client / Confirmed / Signed (`lib/portal/home.ts` `CLIENT_QUOTES`) and rings the client's bell (`quote_shared`). There is no separate share step. | — |
| INV-196 | Re-sync the stored PDF | D | 2.0 draws the paper live from the records; a stored PDF is the developers' (REG-1712). Dropped on 3 Nov (§4). | — |
| INV-198 | Three analytics events | D | 2.0 has no product analytics (3 Nov §2, `p1-x-telemetry`); its Activity and `lead_events` hold the same moments. Developers' lane, no screen. | — |

**Count (by the row's main class):** A 12 · B 9 · C 7 · D 2 — 30 rows. Six of the A rows also carry a small B piece, and INV-054 (C) carries B14.

## To build (class B)

Every piece below is visible, so each needs Vicky's yes before a build. Words are in 2.0's vocabulary (`lib/quotes/status-words.ts`;
the calm build's §2 in `design-source/context/ui-audit-2026-10-27/build/brief.md`): **Trade** not category, **the Price book** not My
Items (C-122, REG-3433…3435), **With client** not Sent to Client, **client portal** not homeowner portal, **items** in counts, " — " for a
dash, sentence case. Where his word differs, the line says so.

### B1 · "Saving…" and a not-saved state in the quote editor's header (Already built 1)
- Where: `components/quotes/editor/editor-header.tsx` (the `.saved` status span) and `quote-editor.tsx` (`useSavedClock`, the writes in
  flight from General Info, Items' `pending` queue and the other sections).
- States: while a write is out, a turning `progress_activity` glyph and **Saving…**; when a write fails, the `error` glyph and **Not saved —
  retrying** (the template editor's words: `components/templates/editor/editor-topbar.tsx`, `template-editor.tsx:328`); otherwise today's
  "Saved 2 mins ago". The snackbar's "Couldn't …" and the roll-back stay.
- His words "Saved · 2 min ago" / "n hr ago": not taken — 2.0's `savedLabel` is the house one for every editor.
- No schema. S.

### B2 · Archive in the editor's ⋮ (Already built 2)
- Where: `editor-header.tsx` kebab, before Delete, after a divider. Not on a variation order.
- Press: `archiveQuote(quote.id)` (`app/leads/quotes-actions.ts`), snackbar **Quote archived** + Undo (the lists' words,
  `components/leads/quotes/lead-quotes.tsx:161`), then close to where the editor was opened from (`?from=`).
- No schema. S.

### B3 · The trade bucket's ⋮ (the shared surface)
- Where: the bucket row in View by: Trade — `components/quotes/editor/items/items-table.tsx` (`kind: 'bucket'`) at a desk, the bucket card
  in `item-cards.tsx` on touch. On a desk it shows on hover and focus; on touch it is always there (REG-273's rule).
- House pieces: `IconButton more_vert` + `PortalMenu` + `DropdownItem` (a sheet on a phone, `sheetTitle` = the trade's name).
- Rows: **Rename trade…** (B7) · **Section note…** (the INV-115 lane) · **Set a lump sum…** / **Edit lump sum…** (B4) · **Add to the
  studio's trades** (B6, only on a trade the studio doesn't list, Owners and Admins only).
- Hidden on a Confirmed or Signed quote (the c06 lock, `keepsItsLines`). Not on the "Uncategorized" bucket.
- Whichever lane lands first builds the ⋮; the other adds its rows. S.

### B4 · Set a lump sum for a trade (INV-110)
- Built from 2.0's own rules, no new price type: the lump sum is one line with Print as **A package** (counted; it prints its amount in a
  box, "Total {trade} Cost:" — `lib/quotes/items-model.ts` `PRINT_AS`), no number (`noNumber`, REG-558), qty 1, unit Lot, placed after the
  trade's last item. The trade's other items take Print as **Packaged** (they print "Packaged" and stay out of the total). So nothing is
  counted twice — this answers his open question (a).
- Dialog: the form `Dialog` (400) as Set value (`set-value-dialog.tsx`). Title **Lump sum for “Painting”**. A money field **Amount (S$)**
  that takes a sum ("=12000/4", `lib/quotes/arith.ts`). Helper **Prints as one line at the end of Painting. Its items stay listed and print
  “Packaged”.** A text field **Label**, "Lump sum" to start. When some items already carry a price, a second helper: **3 items have their own
  price — they print “Packaged” and leave the total.** Footer Cancel · Save; when editing, a left text button **Remove lump sum**.
- Price: the amount is the line's unit price, by the paste rule for a lone price (REG-476: cost = the price, no markup); a member who sees
  costs corrects the cost in the row as on any line.
- Snackbars: **Painting is priced as a lump sum — S$12,000.00** + Undo; **Lump sum removed** + Undo (puts each item's Print as back). One
  history step each.
- Also from a line's ⋮ in View by: Room / None: **Set a lump sum for “Painting”…**.
- Where: `items-section.tsx` (the dialog's state and the writes through `patchItem` / `create`), `table-menus.tsx` (the row), B3.
- Not taken: his "Lum Sum" fix (2.0 never had the typo). No schema. M.

### B5 · The line's details drawer at the desk (INV-112)
- Today the house `Drawer` (400) holds a line's `LineFields` on a touch tablet only (`items-table.tsx` `paneDrawer`, P-07). Open the same
  drawer at ≥1025 from a line's ⋮ › **Edit all details** (after *Show full content*). Title = the item's name; footer Delete · Done as on a
  tablet. Not opened by Enter — Enter walks the column (REG-475).
- Add a **Price book** block for a linked line: **From the Price book · Premium vinyl** with **Open in the Price book**
  (`/company/price-book?open=<id>` with `?from=`) and **Unlink** (`priceBookItemId: null`; snackbar **Unlinked from the Price book** +
  Undo). Under it, read only from the book item: **SKU** and **Internal note** (card `p1-c8`'s fields), **Waste (%)** on a Purchase item
  (REG-1804 — it applies on orders).
- The book's price moved: **The Price book's price changed on 12 Sep — Update this line** (text button; writes the book's cost and markup;
  Undo). Needs to know when the line took the book's price: an additive `quote_items.book_priced_at` (timestamp), written by every add from
  the book and by *Update this line*. Compare with the book item's `updatedAt` and its figures; reuse Match lines' gap words
  (`lib/company/price-book-match.ts` `priceGapSaid`) where they fit.
- For an unlinked line, the drawer's foot offers what the row ⋮ offers (REG-653): **Save to Price book** for Owners and Admins, **Propose
  to Price book** for others. His "Also add to My Items" switch becomes these two words.
- His words: "Item ID / SKU" → **SKU** (the item dialog's label); "Notes" → **Internal note**; "Package tier" → none (Section, 3 Nov §4).
- Migration: `book_priced_at`. M.

### B6 · Add trade, also for the studio (INV-114)
- Where: the Add trade `NameDialog` in `items-section.tsx` (`naming.kind === 'category'`) and B3.
- For Owners and Admins only, a DS `sm` switch **Also add to the studio's trades**, helper **Every quote can pick it**, on to start. It
  calls `addTrades` (`app/settings/actions.ts`, already `assertRunsStudio`). Others add to this quote only, as today — this answers his
  open question (role gate) the way 2.0 already guards trades.
- Under the field, live: **“Painting” is already on this quote.** (Save waits). Today that is only a snackbar after the press.
- Optional: a `Chips` row **Suggestions** — the studio's trades this quote doesn't use, at most six, a tap fills the field.
- Snackbars: **Trade “Waterproofing” added** · **Added to this quote only** · **Added to this quote — couldn’t add it to the studio’s
  trades**. The bucket ⋮'s **Add to the studio's trades** answers **“Waterproofing” is now one of the studio's trades**.
- His words: "category" → **trade**; "price book" → **the studio's trades** (in 2.0 the Price book's categories are the trades, REG-651 Q-07).
  No schema. S.

### B7 · Rename a trade on this quote (INV-116)
- Where: B3's **Rename trade…**; a new server action `renameQuoteTrade(quoteId, from, to)` in `app/quotes/items-actions.ts` (first lines
  `deskRefusal` and `lockedRefusal`), writing this quote's lines' `category` and its `itemsLabels` (`categories`, `categoryOrder`).
- Dialog: `NameDialog` (400), title **Rename trade**, field **Trade name**, prefilled. For a trade the studio lists, a helper: **This
  renames it on this quote. To rename it for every quote, use Settings › Quotes & pricing › Trades** — a text link for Owners and Admins.
- Collision: a `ConfirmDialog` (primary): **Merge into “Painting”?** · **“Wall painting” and “Painting” become one trade. Their 6 items
  stay together.** · **Merge**.
- Snackbar **Renamed to “Wall painting”** + Undo.
- His lead-wide cascade is not taken (D1). No schema. M.

### B8 · Where a line came from (INV-119)
- Migration: `quote_items.source` (text, null = typed). Writers: `createQuoteFromUpload` → `upload`; Draft with Maison AI's apply
  (`lib/quotes/draft.ts`) → `maison`; a template's starter sections (`createQuote`) → `template` (+ the template's id); adds from the
  Price book and My Sections → `book`; a pasted block → `paste`. Duplicate keeps it; a hand edit doesn't clear it.
- The row ⋮'s head (`table-menus.tsx`, `data-testid="line-source"`) generalises: **From the Price book · Premium vinyl** (today's) ·
  **Read from your uploaded quote** · **Drafted by Maison AI** · **From the “Full renovation” template** · **Pasted from a sheet**. Nothing
  for a typed line.
- An optional **Source** column in Column settings, off to start (`items-layout.ts`, the Items column list): the short word as plain
  secondary text — **Price book** · **Uploaded** · **Maison AI** · **Template** · **Pasted**. Not a chip: the calm build's T-06 keeps
  chips for states. A Maison AI line with no price yet reads in the warning tone.
- On a phone card, the word shows only when the column is on.
- His "AI-estimated" / "web-estimated" / "market rate" sources have no 2.0 writer (2.0 reads by rule, never estimates — REG-1807 Q-16).
  M.

### B9 · Items without a price, while working (INV-120)
- One rule: `lib/quotes/send-checks.ts`'s `no-price` check (it already exempts FOC, one-line sections, priced-after, declined, struck, parts)
  — this answers his open question "one rule, two surfaces".
- Desk: after Find in the Items toolbar, only while n > 0, a quiet text chip **3 without a price** (the check's own `short`) with two
  `IconButton`s, tooltips **Previous item without a price** · **Next item without a price**. Wraps round; opens a folded section or bucket
  first; centres and pulses the line through `attention()` (`items-section.tsx`, REG-570…576).
- ≤1024: the Items ⋮ gets **Next without a price (3)** (each press steps on).
- Totals: a house `InfoTip` beside Subtotal in `TotalsCard` (`items-summary.tsx`): **4 of 24 items have no amount. They print a word (FOC,
  Inclusive) and stay out of the subtotal.**
- When the last one gets its price: snackbar **Every item has a price**.
- Phone cards (`item-cards.tsx`): a S$0 line counted in the total shows the caption **Add a price**, in the warning tone.
- Note: the desk toolbar is the mock's row again (the restore 2026-10-31); the chip is an addition to it. S–M.

### B10 · Move to a trade or a room; Omit / Restore on one VO line (INV-121)
- In View by: Trade or Room, the bulk bar's **Move to section** menu (`items-section.tsx`, `data-testid="bulk-move-menu"`) lists the view's
  buckets first under a head **Move to trade** / **Move to room**, then the sections. Snackbar **4 items moved to “Painting”** + Undo. Set
  value's Trade does the same today in more presses.
- A variation order's line ⋮ (`table-menus.tsx`) gets **Omit** or **Restore** (one line through `signLines([id], …)`), with the bulk
  bar's snackbars ("1 line is omitted — credits on the order").
- No schema. S.

### B11 · A range across columns, copied (INV-122)
- Today a run is one column (REG-2450: Shift+click, Shift+↓ ↑). Let Shift+click in another column, and Shift+← → from a box, grow the run
  into a rectangle (the run's tint and its 1px primary hairline). The fill handle stays on the run's last cell.
- **⌘C** on a range copies it as tab-separated text (`lib/quotes/clipboard.ts` `toTsv`), snackbar **6 cells copied — paste them into a
  sheet** (the row copy's words, `items-section.tsx:723`).
- **Esc** clears the range first; a second Esc does what it does today (REG-2599).
- His drag-fill series (3) is built (REG-2450). Paste in place is C4. Mouse and keyboard only; touch keeps hold-to-select. M.

### B12 · Remove all items (INV-123)
- Place: the desk Items row has no ⋮ since the restore (the mock's row). So: (a) on touch, the Items ⋮'s last row after a divider, danger
  tone; (b) at the desk, the bulk bar's Delete once every item is ticked reads **Remove all**. Hidden with no items and under the c06 lock.
- `ConfirmDialog` (danger): **Remove all items?** · **All 24 items leave the quote and its totals. The quote's details, payments and files
  stay. You can undo this straight after.** · **Remove all**. Snackbar **All 24 items removed** + Undo (the existing `structural('remove')`).
- Not taken: "disabled while Maison AI works" — 2.0's Maison AI never edits lines by itself. The uploaded file stays in Files (his open
  question). No schema. S.

### B13 · Open the project from the locked entity (INV-051)
- `components/quotes/editor/items/items-summary.tsx` `EntityField`: the helper "It bills P-2026-001's invoices — they are issued from …"
  gets a text link **Open P-2026-001** (`withFrom`). `billsProjectOf` returns the project's id beside its number. XS.

### B14 · General Info joins the Confirmed / Signed lock (INV-054)
- Today a signed quote's Client, NRIC, Site address, Valid until, Remarks and Prepared by still edit and save: `saveQuoteGeneral`
  (`app/quotes/actions.ts:129`) has no `lockedRefusal`, and `GeneralInfo` (`general-info.tsx`) takes no lock.
- Build: `saveQuoteGeneral` answers `lockedRefusal` (`linesLockRule`); `GeneralInfo` rests inside `ReadOnlyScope`
  (`components/om/read-only.tsx`) when `keepsItsLines(status)`; the client's name stays a link to the lead. The banner (REG-4737) reads
  **Its details, lines, Terms and Notes stay as Ryan signed them; to change them, revise — this version stays as signed.**
- With client stays editable (card c06, 3 Nov §2). No schema. S. It widens c06's scope, so it is his call too.

### B15 · The preview in its own window (INV-169)
- Desk only, with a mouse (hidden ≤1024 and on touch): the editor's ⋮ row **Open preview in a new window**, beside Preview.
- `window.open('/quotes/<id>/preview?popout=1', 'quote-preview-<id>', …)`. With `popout=1` the Preview has no Back and its title row
  carries a `MetaChip` **Live** with the tooltip **Updates as you edit**. *What your client sees* stays there.
- The editor posts `{ type: 'saved' }` on a `BroadcastChannel('quote-preview-<id>')` after each settled save; the window refreshes 600 ms
  later (`router.refresh()`). Nothing private crosses the channel.
- A blocked window: snackbar **Couldn’t open the preview window — allow pop-ups for this site**.
- Where: `editor-header.tsx`, `quote-editor.tsx`, `app/(editor)/quotes/[quoteId]/preview/page.tsx`,
  `components/quotes/preview/quote-preview.tsx`. No schema. M.

### B16 · A version kept when the quote first goes to the client (INV-189)
- Migration: `quote_versions.kind` (text, `'revise'` default; `'send'`).
- The first move to With client (`sendQuoteForConfirmation`, and `markQuoteStatus` to Sent to Client) keeps a `send` snapshot of the
  current version — the same `{ quote, items, payments }` as Revise (`app/quotes/actions.ts:297`). Once per version; a resend keeps nothing.
  Best effort: a failed write never stops the send.
- Revise of that version keeps its own snapshot; Version History (`version-history.tsx`) then shows one row for that version. Until then it
  shows **Version 1 · sent** with the help line **Kept on 12 Sep by Dane when it went to the client**. `?version=n` reads the newest
  snapshot of n.
- Words: "Sent to Client" → **With client** / "went to the client". No snapshot on Mark as confirmed (his question a). M.

## For Vicky (class C)

| # | Design | 2.0's decision | What each side does | Recommendation |
|---|---|---|---|---|
| C1 | INV-105 line-total costs | The 15 Oct sweep, "Decided — not built" (`30-…/s42/sweep-newer-branches-2026-10-15.md`, row INV-105) | 2.0 trusts the paste dialog's mapping. Yash scans every line, however it came in. | **Build.** Typed lines, Upload a quote and older quotes never pass the paste dialog. A fourth rule in `lib/quotes/hints.ts` (shown in the Maison AI sheet); for a viewer with `Viewer.costs`, a banner above *Margin · owners only* (`items-summary.tsx`): **3 costs look like line totals, not unit costs.** + **Review** → a dialog on the Round prices frame (`round-prices-dialog.tsx`): **Fix line-total costs**, rows "S$1,200.00 → S$300.00 · ÷ 4", **Divide by quantity**, snackbar **3 costs divided by their quantity** + Undo. Lines that cost more than they sell are named with *Show lines*. M. |
| C2 | INV-111 volume tiers | REG-650 Q-06 · REG-1807 · 3 Nov §4 and ledger C·8 ("Tiers stay out") | 2.0 prices a quantity break on the line or as its own item. Yash keeps 1.0's tiers but visible: a snackbar with Undo, a hand-typed price never overwritten, a *Use the tier price* row. | **Build, if today's rule stands** — his version answers Q-06's reasons (silent, unchecked). Tiers on the Price book item dialog (`price_book_items.tiers_json`), carried in the editor's book payload, applied on a qty edit of a linked line, and a hand-typed flag (`quote_items.price_typed_at`). Words: "from My Items" → **from the Price book**. L. Else keep it out. |
| C3 | INV-118 sort by head | REG-483 (his word: "rows rearranging confuse"), REG-1712, 3 Nov §4 | 2.0's heads are plain labels. Yash sorts on a head press, a view only, with a chip and drag paused. | **Build it as a chosen view, not a head press:** View by's menu gets **Sort by ›** (Item · Qty · Unit price · Total · …); a chip **Sorted by Total ✕**; the saved order never changes; a drag handle says **Clear the sort to reorder**. The heads stay labels, so REG-483's reason holds. M. |
| C4 | INV-122 paste in place | REG-476 (a pasted block always goes through the mapping dialog) | 2.0 adds pasted rows as new lines. Yash writes a block over a same-shaped range. | **Build:** a block pasted onto a selected range of its exact shape writes in place (**12 cells pasted** + Undo); any other block opens the dialog as today. S on top of B11. |
| C5 | INV-050 switch the lead's other quotes | REG-2297 (D-42 settled by design: each quote is issued from its own entity, D-101) | 2.0 never asks. Yash asks *This quote only* · *Switch all 3 quotes*. | **Build as an offer, not a rule:** ask only when the lead has other open quotes under another entity. A `Dialog` with actions (ConfirmDialog has two buttons): **Switch the issuing entity?** · **Ryan's lead has 2 other quotes issued by Acme Interiors. Beta Design will issue this one.** · **This quote only** (default) · **Switch all 3**. "All" moves Drafts and quotes still with the client; Confirmed and Signed keep theirs; the quote a project bills from stays (REG-2387). M. |
| C6 | INV-054 lock from Sent for approval on | REG-624 Q-04 · c06 (REG-4736…4738) · 3 Nov §2 ("one rule on both products") | 2.0 locks at Confirmed / Signed only. Yash locks General Info from Sent for approval. | **Keep 2.0's**, decided two days ago for both products. Build B14 so General Info joins the lock where it exists. The Payment schedule still edits on a signed quote — c06 listed that as an alternative "not in the call"; worth a look at the same time. |
| C7 | INV-133 fixed amount on any row | REG-1563 (the first payment only; "the fixed fee stays first") | 2.0: the first row's % · S$ chips, behind *May open with a fixed fee*. Yash: any row flips, several fixed rows, a guard when they pass the total. | **Build as an extension** — the same % · S$ chips on every row while the switch is on; the guard **Fixed amounts are more than the quote's total**. His "Fix the amount" / "Use a percent" become the chips. L: the money layer reads one fee first (`lib/quotes/payments.ts` `fixedFeeOf` · `asFixedFirst`, the project's stages and invoices, payment templates). Else keep the first-row rule. |
| C8 | INV-172 "Approve this quote?" | REG-624 Q-22 (one-press approve) · REG-769 (asks only before the client's statuses) | Yash asks before every Approve; his message says Approved is read-only, which isn't so in 2.0. | **Keep the one press; add Undo** to **Quote approved** (back to Waiting for approval). If he wants the ask, true words: **Approve this quote?** · **Dane can send it to the client once it's approved.** S. |
| C9 | Archive in place of Delete from Approved | REG-625 Q-28 (soft delete with Restore, any state, by its creator, an Owner or an Admin) | 2.0 lets a signed quote — even a project's base — go to Deleted Quotes. PLG archives instead. | **Build B2, and give way to Archive only on Confirmed / Signed quotes**, for the reason MI-104 keeps an approved VO: they hold a client's agreement. Partly reverses Q-28. S. |
| C10 | INV-112's rare fields | REG-1804 (waste on the item, applied on orders) · hold `h5` GST-inclusive printing (`34-pending-2026-11-04/pending.html`) · ledger C·8 (no home for tags) · REG-475 (Enter walks the column) | Yash's drawer has per-line Waste, Tax inclusive, Tags, Cost type, and Enter to open. | **Keep 2.0's:** show the item's Waste read-only (B5); Tax inclusive stays held; tags and cost type stay out until a studio asks (his own question a); open from the ⋮, not Enter. |

## 1.0-only (class D)

- **D1 · INV-116's lead-wide cascade.** 1.0 keeps a lead's category order and descriptions in `leads.quote_metadata` /
  `quote_hierarchy_metadata`, so a rename runs across the lead's quotes. 2.0 has no lead-level quote metadata: trades are the studio's
  (Settings › Quotes & pricing › Trades, `renameTrade` / `mergeTrade`), and each quote keeps its own labels (`itemsLabels`). B7 is the
  2.0 job.
- **D2 · INV-196 Re-sync PDF.** 1.0 serves a stored "canonical" PDF to the portal and signing page. 2.0 draws the paper live from the
  records each time; a stored PDF with its render hash is the developers' (REG-1712). Dropped on 3 Nov (§4).
- **D3 · INV-198 analytics.** 1.0's `track()` feeds a product matrix. 2.0 has no product analytics (3 Nov §2, `p1-x-telemetry`); the same
  moments are in Activity and `lead_events`. No screen, so it is the developers' lane, not Vicky's.
- **Smaller 1.0-only bits inside other designs:** INV-112's "package tier" (2.0's word is Section, 3 Nov §4); INV-195's separate share
  step and its phone check (2.0's portal shows a quote once it is with the client); INV-152's copy on first open (2.0 pins at creation);
  INV-110's "Lum Sum" typo; INV-119's estimated / market-rate sources.

## Yash's open questions, and what 2.0 does

| Design | His question | 2.0 today |
|---|---|---|
| Built 1 | The "·" and "min / hr"? | "Saved just now" · "Saved 2 mins ago" · "Saved 3 hours ago" · after a day "Saved {date}" (`savedLabel`). |
| Built 2 | "approvers only"; Archive for Delete? | "approvers only" is 2.0's (REG-590). Delete stays, soft, on every state (REG-625); Archive is in the lists' row menu. |
| INV-105 | (a) A banner on the margin strip? (b) Non-owners? | No data warnings on the strip; the hints live in Maison AI and at send. Costs are seen per `Viewer.costs` (S41b-1); the strip is the owner's. |
| INV-110 | (a) Priced items under a lump sum? (b) Keep Label? | Packaged items are out of the total, so nothing counts twice. A line prints its own name, so the label is the line's name. |
| INV-111 | (a) Hand-edit guard? (b) Tiers in the drawer? | No tiers (REG-1807). |
| INV-112 | (a) Waste, cost type, tags, package tier used? (b) "Edit all details"? | Waste is on the Price book item (REG-1804); no cost type or item tags; package = Section. The tablet's drawer is titled with the item's name. |
| INV-113 | Confirm before *Update the item from this line*? | No confirm; the snackbar's Undo (REG-653). |
| INV-114 | A role gate on adding to the book? | The studio's trades are the Owners' and Admins' (`addTrades` → `assertRunsStudio`). |
| INV-116 | Never touch a signed quote? | Settings' rename and merge **do** rewrite signed quotes' lines today — see *Found on the way*. |
| INV-118 | Remember the sort? | No sort (REG-483). |
| INV-119 | Always visible? | Calm rows; the menu's head only. |
| INV-120 | One rule for send and work? | Yes — `send-checks.ts`'s no-price rule. |
| INV-121 | Omit / Restore later (Phase 7)? | Built (REG-1191). |
| INV-122 | Ranges worth it? | One-column runs and series fill are built (REG-2450). |
| INV-123 | Clear the uploaded document too? | The upload stays in Files; removing lines never deletes files. |
| INV-050/051 | (a) Lock all the lead's quotes or only after the project's? (b) Split, or all must match? | Only the quote the project bills from (REG-2387). Each quote has its own entity; nothing must match (REG-2297). |
| INV-054 | (a) Which statuses lock? (b) Client fields edited from the lead? | Confirmed and Signed lock lines, Terms and Notes; General Info doesn't lock yet (B14). The client's name links to the lead. |
| INV-133 | (a) Two paths? (b) Where is fee-first switched on? | One path, the first row's % · S$ chips. Settings › Finance › Invoices › *May open with a fixed fee* (a real switch). |
| INV-152 | (a) Pin? (b) A snackbar? | Pinned at creation (REG-2301); no snackbar — the Template card shows it. |
| INV-169 | (a) Server render? (b) Client view too? | The Preview draws from the records; it has *What your client sees*. |
| INV-172 | Ask on a self-approval? | No ask anywhere. |
| INV-184 | Keep "shared"? | 2.0 says **Waits for {name}'s approval — it opens once it's approved** (`holdWords`). |
| INV-189 | (a) On Mark as confirmed? (b) The migration? | Versions on Revise only. 2.0's migrations are additive drizzle. |
| INV-194 | Two link buttons named apart? | One view-only link (optional code, `p1-c5`) and the confirmation link, named apart in the ⋮. |
| INV-195 | Separate from Send for confirmation? | No separate share: the portal lists a quote once it is with the client. |
| INV-196 | On the Preview page too? | No stored PDF. |
| INV-198 | One event name with `via`? | No analytics. |

## Found on the way

- **A trade rename reaches signed quotes.** `renameTrade` (`app/settings/actions.ts:309`) and `mergeTrade`
  (`app/settings/trades-actions.ts:102`) rewrite `quote_items.category` on every quote, Confirmed and Signed included. Every other write to
  those lines is refused on the server (REG-4736), and the trade prints as a section band, so a signed quote's paper can change after
  signing. Yash's INV-116 safety rule (skip locked quotes) is the fix: filter out quotes where `keepsItsLines(status)`. A server change
  with a visible effect — his call.
- **General Info edits on a signed quote** (B14), and so does the Payment schedule (C6).
- **2.0 lets a signed quote be deleted** (soft, with Restore), even one a project bills from (C9).
