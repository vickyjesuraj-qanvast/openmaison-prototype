# RS4a — the restore (2026-10-31): Quotes (R-164 … R-203) + "a signed quote keeps what the client signed"

Worktree `/Users/vicky/Documents/GitHub/op-restore-RS4a` (branch `restore-2026-10-31/RS4a`, from main `219a3bd2`), uncommitted.
Reference = `83d7c1f8`; words = today's (the calm build's §2 vocabulary, C-122's "Price book"). Shots: `shots/` beside this file.

## 1 · Rows — 39 back · 0 back in part · 1 not done (of 40)

| R | What | State | Where it is now |
|---|---|---|---|
| R-164 | Items toolbar Undo · Redo | **back** | the desk toolbar's segmented pair (⌘Z / ⇧⌘Z unchanged); the touch ⋮ keeps its rows |
| R-165 | Items toolbar Column settings (tune) | **back** | desk toolbar icon |
| R-166 | Items toolbar Row density | **back** | desk toolbar icon + its menu |
| R-167 | "View by: None ▾" | **back** | desk toolbar button + its menu (Print group still listed only once a line carries one — the build's filter is a list rule, kept) |
| R-168 | Expand all / Collapse all | **back** | desk toolbar outlined button, `data-testid="toolbar-fold"` back on it |
| R-169 | Full screen (Expand / Collapse) icon | **back** | the desk toolbar's last control (REG-458); it now also carries `items-full-screen` |
| R-170 | Items toolbar "Maison AI" button | **back** | desk toolbar, before Create ▾ (the FAB and the Create strip's tile stay — other doors) |
| R-171 | "Price book" link under the table | **back** | the Add Item row, before Match n lines and Export… |
| R-172 | "Round prices" beside Total | **back** | the totals card at every width (`data-testid="items-round"` moved onto it) |
| R-173 | Additional Discount row always | **back** | totals card, "Additional discount" (sentence case) with % \| S$ and 0.00 |
| R-174 | "Discount · S$0.00" always | **back** | totals card |
| R-175 | Discount and GST (%) columns on a new quote | **back** | `DEFAULT_COLUMNS` = Qty · Unit · Cost · Markup · Unit price · Discount · GST (%); the build's auto-columns rule (REG-B4.22) went with it |
| R-176 | A child line's eye at rest | **back** | every child line (the `data-rest` hover rule went) |
| R-177 | "Section" / "Sub-section" tag | **back** | every section row (REG-567) |
| R-178 | Row ⋮'s Highlight › · No number · Words on this line… · Section note… · Add section / sub-section · Add item › · Move item › · Copy name · Show full content | **back** | the ⋮'s top level, the reference's order |
| R-179 | Row ⋮'s Save to the Price book · Update the item · Save as a new item | **back** | the ⋮'s top level (C-122 words: "Save to Price book" / "Propose to Price book") |
| R-180 | Section ⋮'s Print as one line · Label the sub-total… · Remove the label · Price after the contract | **back** | the ⋮'s top level |
| R-181 | By trade "· n · share of the subtotal" | **back** | "By trade · 11 · share of the subtotal" (owner's Margin: "· margin before the quote's discounts") |
| R-182 | Sum row Qty and Unit price sums | **back** | at rest, whatever the units |
| R-183 | Header Comments icon | **back** | desk header (≤1024 the ⋮ row, as before) |
| R-184 | Header Client view eye | **back** | desk header (≤1024 the ⋮ row) |
| R-185 | The status as a tag in the title row | **back** | `MetaChip` after "OM-10001 · v1" (quote: `quoteStatusLabel`; VO: `variationLabel`) |
| R-186 | Template card "Edit template" | **back** | the card (desk; ≤767 the Quote screen's ⋮, B-24) |
| R-187 | Template card "Save as new template" | **back** | the card (desk; ≤767 the Quote screen's ⋮) |
| R-188 | The defaults line and "Starts with …" | **back** | the card, under its head ("By trade › room · Default: 10/30/30/30 · Valid for 30 days · GST · signs online", "Starts with …") |
| R-189 | A variation order's Template card | **back** | General info of a VO |
| R-190 | A signed quote's card "Change" | **not done** | the close-out round's REG-3425…3427 (a signed quote keeps its template; `setQuoteTemplate` refuses it) — ▲1 |
| R-191 | VO bar: contract today, project number, the omission rule | **back** | the bar's own words; the info tooltip (`variation-how`) went — same words twice |
| R-192 | Mark as sent in one press | **back** | Send ▾ › Mark as sent marks at once; the confirm went — ▲2 |
| R-193 | "Move to Quote Sent" in its snackbar | **back** | the snackbar (editor and Preview) offers it where the lead may move, else Undo — ▲2 |
| R-194 | Comments drawer "0 Comments" + "Comment on a line from its ⋯ menu…" | **back** | "0 comments" and "No comments on this quote’s items yet. Comment on an item from its ⋯ menu, or pick one below." (one line: "No comments on this item yet. Ask your team about it below.") |
| R-195 | Quote screen "16 lines" in the document head | **back** | "16 items" (items, §2) |
| R-196 | Quotes rows' hover View | **back** | desk rows of Tools › Quotes and a lead's Quotes (touch tablet: the ⋮ alone, as before) |
| R-197 | Follow-up add on an empty cell at rest | **back** | every empty Follow up cell, every status, desk and tablet |
| R-198 | "· Shared" / "· Private" under the number | **back** | every row; the lock went (`quote-private` now rides the "Private" word) |
| R-199 | "All Quotes" in Tools › Quotes' toolbar | **back** | "All quotes" (sentence case) |
| R-200 | Starter sections' names on each New quote tile | **back** | "Starts with …" on the tile (`template-starts` back on it); the build's "n sections · split" line went |
| R-201 | Blank quote's "The default template’s settings, an empty table" | **back** | tile, phone row and both aria-labels |
| R-202 | "your 9-item price book" | **back** | "Describe the scope — we draft a quote by trade from your 10-item Price book" (phone: "…a first cut from your 10-item Price book"); "a categorized quote" → "a quote by trade" (§2's Trade) |
| R-203 | /quote/<token> "View only" badge + "nothing to confirm or sign on this page" | **back** | the top bar's `MetaChip icon="visibility" kind="fact"` "View only" (the "Private link" badge on that page went — same slot); the card / bar sentence ends "— there’s nothing to confirm or sign on this page." (the build's state-by-state openings kept) |

**His call built: a signed quote keeps what the client signed.** `keepsItsClientView` + `SIGNED_VIEW_RULE` + `SIGNED_VIEW_HOW` beside `keepsItsTemplate` (`lib/quotes/policy.ts`, the same test). The Preview's What your client sees (desk aside · ≤1024 Drawer · phone sheet) is read-only on a signed quote: switches, chips, selects and Reset to template disabled, the house read-only line (`ReadOnlyNote`) on top — "A signed quote keeps what the client signed. To show your client something else, revise it — the signed version stays in Version history." — and the ⋮ row's second line says the rule. The editor's Client view pane says the same line. `saveQuoteClientView` (`app/company/templates-actions.ts`, the one function) refuses with `{ error: 'A signed quote keeps what the client signed' }`; the Preview's autosave now reads the answer, says "Couldn’t change what your client sees — a signed quote keeps what the client signed" through `couldnt` / `refusalOf`, puts the switches back from what the server holds and refreshes.

**Found and fixed on the way (bug fix):** with the mock's Items tools back, the Client view pane narrowed the card and the "Items · 16" title shrank to nothing (the audit's 4-41, at the reference too). `section-card.module.css` `.label { flex: 1 0 auto }` — the title keeps its own width and the tools wrap beside it; ≥1440 with the pane closed is unchanged (the label still grows), ≤1024 and ≤359 keep their own rules.

## 2 · Ledger — what · was (today, before this restore) · now

| What | Was | Now |
|---|---|---|
| Undo · Redo · Column settings · Row density · View by · Expand all · Full screen (desk) | the Items ⋮'s rows | the desk toolbar at rest; **the desk Items ⋮ went** (every row it held is now at rest on the same card — Match n items is the link under the grid, Round prices the link by Total); the touch ⋮ is unchanged |
| Items toolbar Maison AI (desk) | the FAB / the Create strip's tile only | + the toolbar's button again |
| The Price book from the Items table | Create ▾ › From Price book, each section's foot, Add item › | + the "Price book" link under the table |
| Round prices (desk) | Items ⋮ › Round prices… | the link beside Total |
| Discount / Additional discount rows | only while they hold a value | at rest; "+ Add a discount" stays |
| Discount and GST (%) columns (new quote) | off, back on their own while a line uses them | on by default |
| A child line's eye | hover / focus only (always on touch) | at rest |
| Section / Sub-section tag | none | every section row |
| Row ⋮ › More › / Price book › ; section Print as › extra rows | one level in | the ⋮'s top level; the More ›, Price book › rows and Print as ›'s section rows went |
| By trade's meta | "By trade" (margin: "· before the quote’s discounts") | "By trade · n · share of the subtotal" / "· margin before the quote’s discounts" |
| Sum row Qty / Unit price | blank unless one unit | always summed |
| Client view · Comments (desk) | header ⋮'s first rows | header icons; ⋮ rows only ≤1024 (Edit template stays in the desk ⋮) |
| The quote's state in the title row | pill only | + a status tag |
| Template card | head · meta · print note · Change | + defaults line · Starts with · Edit template · Save as new template (signed: no Change) |
| VO's Template card | none | the card |
| VO bar's contract today / P-number / omission rule | info tooltip `variation-how` | the bar's words; the tooltip went |
| Mark as sent | confirm "Mark OM-… as sent?" then the mark with Undo | one press; snackbar "Move to Quote Sent" where the lead may move, else Undo |
| Comments drawer empty | "No comments yet — pick an item below." (no count) | "0 comments" + the ⋯ menu sentence |
| Quote screen document head | empty slot | "n items" |
| Quotes row hover View | the title / ⋮ › Open on touch | + the hover View (desk); ACTIONS_TRAIL back to `pair` on the desk |
| Follow-up add | hover / focus; none on Confirmed / Signed | at rest on every empty cell |
| Shared / Private | a lock on Private (tooltip) | the word under the number; the lock went |
| Tools › Quotes toolbar title | an empty spacer | "All quotes" |
| New quote tile meta | "n sections · split" (names in a native title) | "Starts with …"; the native title went |
| Blank quote words | "Start with an empty list" | "The default template’s settings, an empty table" |
| Draft with Maison AI words | "Describe the work; Maison AI drafts it from your Price book." | the reference sentence with the book's count |
| /quote/<token> badge | "Private link" | "View only" |
| /quote/<token> words | "…It stays up to date on this page." | "…It stays up to date here — there’s nothing to confirm or sign on this page." |
| Signed quote's What your client sees | editable | read-only, says why and how (Revise) |

Ghosts: `components/quotes/editor/editor-skeleton.tsx` — the header ghost's chips `[96, 48]` (the number line + the status tag) and its foldable `[36, 76, 36]` (eye · Preview · Comments). The Quote screen's ReadGhost already drew the document head's count (`Line w={48}`). Tools › Quotes' ghost title is RS2's file — request below.

## 3 · The touch fix — RS1's.

**Shots** (1440 · 390 touch · 768 / 1024 touch): `RS4a/shots/` (`shots-log.txt` = what each page said), compared with `B4/shots/before-4-*` and `after-*`; the meaningful ones banked in `design-source/verify/restore-2026-10-31/rs4a/` (15). 390 `/quotes/<id>`: no sideways scroll.

## 4 · The guard

On the final source (`guard.mjs snap . RS4a/g.json` · `diff guard-before.json RS4a/g.json`):

```
snapshot: 173 pages · 1068 server actions called · 3913 control handles · 120 keys
✓ pages: none gone
✓ server actions a screen calls: none gone
✗ control handles (data-testid · data-kb): 1 gone
    testid:library-meta  (… payment / task / text / schedule template editors — the close-out round's REG-3438, the allowed exception)
✓ keyboard shortcuts: none gone
  new handles: 151
```

None of mine. The handles the calm build added in my area stay alive: `items-more` (the touch ⋮), `items-full-screen` (now on the Expand icon), `items-round` (now on Round prices), `quote-private` (now on the "Private" word); `variation-how` went with its tooltip (not in guard-before). `tsc` clean · `design:lint` "nothing new breaks a house rule" · `eslint` on my folders: the three `react-hooks` errors `quote-editor.tsx` already had (:286 · :321 · :433), nothing else.

## 5 · Probes

Built once (`next build`, `DATABASE_URL=file:RS4a/build.db`, through `heavy.sh build`), run through `heavy.sh probes` on :3542, each on its own copy of `run/base.db`, with the CRON / WhatsApp secrets. Every restated line is marked `(the restore 2026-10-31, a deliberate change)`; every new check names its R-number. `node --check` on every probe edited.

**Run 1 — my area + the probes my rows made stale (26):**

| Probe | Result | Restated (back to the reference) · added |
|---|---|---|
| qe-r1 | 46 ✓ | Column settings / Undo via the toolbar (R-164 · R-165), "margin before the quote’s discounts" (R-181) · **added** a step of 12 checks: header eye + Comments + status tag and the desk ⋮ without them, the Template card's lines and three actions, the toolbar's tools at rest and no desk Items ⋮, Section tags, the Price book link, the totals rows + Round prices, By trade's meta, the sum row's Qty |
| qe-r2 | 33 ✓ | — |
| qe-r3 | 21 ✓ | "OM-10004 · Shared" (R-198) |
| qe-r4 | 14 ✓ | — |
| qe-r5 | 22 ✓ | Undo via the toolbar (R-164), the header's Comments icon ×2 (R-183) · **added** R-194's empty thread ("0 comments" + the sentence) |
| rq-k1 | 121 ✓ | the close-out's signed-card check now asks for no *Change* by name (the card's Edit template / Save as new template are back) · **added** R-195 (the document head's count), R-186 · R-187 · R-188 on the signed card |
| rq-k2 | 98 ✓ | the phone ⋮'s More… holds the whole menu at one level (R-178 · R-179), the touch Adjust sheet's Additional discount at rest (R-173) |
| rq-k3 | 94 ✓ | — |
| rq-k4 | 146 ✓ | "View + ⋮ on hover" (R-196) · **added** R-197 (the follow-up add at rest), R-198 (Shared / Private on every row), R-199 ("All quotes") |
| rq-k5 | 79 ✓ | — |
| pm2-s02 | 107 ✓ | "View only" in the top bar, "nothing to confirm or sign" (R-203) |
| pm2-s04 | 82 ✓ | Column settings via the toolbar (R-165) |
| pm2-s44f | 101 ✓ | — |
| pm2-s44i | 110 ✓ | Expand all / Collapse all on the toolbar (R-168), the Sub-section tag (R-177), the row ⋮'s top level ×8 (R-178 · R-180), Column settings (R-165) |
| pm2-s44q | 63 ✓ | Client view eye ×2 (R-184) · **added step 8b, his call (11 checks):** OM-10004 Signed; the Preview panel's read-only line + "revise it … Version history"; every switch disabled; Reset disabled; a press stores nothing; **a Preview left open while the quote is signed: `saveQuoteClientView` refuses with "Couldn’t change what your client sees — a signed quote keeps what the client signed" and stores nothing**; the editor's Client view pane says it; 390: the ⋮ row's second line, the sheet's line, the Columns chips disabled |
| pm2-s44t | 74 ✓ | a section's Price after the contract at the ⋮'s top level ×2 (R-180) |
| ux-p4 | 59 ✓ | Mark as sent in one press, the snackbar's "Move to Quote Sent" → the Move stage window (R-192 · R-193), the tiles' "Starts with" (R-200) · **added** R-201 |
| sw-r1 | 36 ✓ | the sub-total label at the top level (R-180) · **added** R-176 (every child line's eye at rest, 7 of 7) |
| sw-r2 | 27 ✓ | — |
| pm2-s41b1 | 111 ✓ | Column settings / Undo via the toolbar (R-164 · R-165) |
| pb-r2 | 41 ✓ | Propose to Price book at the ⋮'s top level (R-179) |
| pb-r3 | 30 ✓ | the book's saves at the top level (R-179, `bookMenu` = the row ⋮), "your n-item Price book" (R-202 — the count it proves is back), Add item › at the top (R-178) |
| pb-modal | 18 ✓ | the table's own Price book link (R-171) |
| pj-r5 | 92 ✓ | the VO bar's "S$… today" in the bar (R-191) · **added** the omission rule + the VO's Template card (R-189) |
| sw-r5 | 33 ✓ | Add item › at the top level (R-178) |
| dane-p3 | 63 ✓ · 2 ✗ → restated | View by on the toolbar (R-167), the Expand icon (R-169), Collapse all (R-168); the 2 ✗ were locators my restore made ambiguous: "Collapse all" now also names the table head's fold (→ `toolbar-fold`), and `name: 'New template'` also matched the card's "Save as new template" (→ `exact`). Re-run in run 2. |

**Run 2 — dane-p3 again + the other probes that open the quote editor, the quote lists or New quote (16):**

| Probe | Result | Note |
|---|---|---|
| dane-p3 | 70 ✓ | the two locators restated (above) |
| folders-pickers | 15 ✓ | |
| folder-crumbs | 8 ✓ | |
| tpl-parity | 22 ✓ | |
| dane-p1 · p2a · p2b · p4 · p5a | 47 · 54 · 56 · 43 · 59 ✓ | |
| cr-r3 | 40 ✓ | |
| xr-r2 | 31 ✓ | |
| pm2-s17 | 130 ✓ | the ghosts at 390 touch and 1440 (the New quote dialog's 928 check included) |
| pm2-s43e | 48 ✓ | |
| rwd-w5 | 74 ✓ | |
| dane-p6 | 29 ✓ · 6 ✗ | **not mine — a stalled run:** 4,583 s (it takes ~2 min); the six ✗ are consecutive 12 s timeouts on the shell's View as (the studio block, the You sheet's `demo-fold`, More › View as) during the usage-limit pause, then it went on. No quote file is on that path. |
| ux-p5 | 21 ✓ · 6 ✗ | **not mine — a stalled run:** 9,510 s; six consecutive timeouts from a `page.goto` (C6, C2 · C7 · C8, C5, C10 · C9, C3, C1 — contract pages, RS4b's), then the later steps pass. |

I didn't re-run those two: every probe slot was busy with three runs queued, and the coordinator asked me to hand back. Please re-run **dane-p6** and **ux-p5** in the landed regression.

**Tally:** 42 probe runs, 40 green. The two red ones are stalled runs outside my files (above). One real failure, dane-p3's two ambiguous locators, was restated and is green in run 2.

## 6 · Requests

- **RS2 — `components/leads/detail/tab-ghosts.tsx` (`QuotesTabGhost`, line ~111):** Tools › Quotes' toolbar has its "All quotes" title again (R-199). Replace
  `{studio ? <span className={quotesBar.title} /> : <Words as="h2" className={quotesBar.title}>All quotes</Words>}` with
  `<Words as="h2" className={quotesBar.title}>All quotes</Words>` and drop "the toolbar keeps an empty title slot" from the comment above it.

## 7 · ▲ For Vicky

1. **R-190 not done.** A signed quote's Template card has no Change — the close-out round's REG-3425…3427 (a signed quote keeps its template; the server refuses it) is later than the build. The card's Edit template and Save as new template do come back on a signed quote (they change nothing on it); `rq-k1`'s "no Change" check now names Change rather than counting every button.
2. **R-192 · R-193 bring back the one-press Mark as sent** — the confirm was the calm build's approved exception (4-22), and with a lead before Quote Sent the snackbar offers "Move to Quote Sent" *instead of* Undo, as before: a slip again has only the status menu as its way back (the problem 4-22 fixed).
3. **R-164 … R-170 bring back 4-41.** With the Client view pane open, the mock's toolbar wraps to two rows; the title no longer vanishes (the section-card fix above). The desk Items ⋮ went because each of its rows is at rest on the same card again — if you want it as a second door, it is the touch ⋮'s code with the desk rows switched back on.
4. **R-182 brings back the mixed-unit sum** ("885 sqft + 78 ft run + 46 point" adds up to a number again, and the Unit price column sums unit prices) — 4-44's reason for blanking them.
5. **R-175** opens every new quote on Discount and GST (%) again ("0%" and "9" on every line); the build's REG-B4.22 rule that brought them back on their own is gone with it.
6. **R-178 … R-180** make the row ⋮ 15–17 rows again (it scrolls at a 1024 window — the build's 4-07 reason).
7. **R-197** puts the follow-up add back on Confirmed / Signed quotes; D5's rule closes a quote's follow-up on confirm / sign (`lib/quotes/follow-up.ts`), so a date set there makes a task the next confirm / sign won't close.
8. **R-203** undoes 4-09's "one badge on every client page" on the view page only: /confirm and the signing pages keep "Private link"; /quote/<token> says "View only".
9. **R-200** drops the tile's payment split (the build's "6 sections · Default: 10/30/30/30") — the names and the split didn't both fit; View all's picker still shows the split.
10. **The header at 1025–1100 with a mouse:** the eye and Comments back in the row squeeze the quote's title to its ellipsis ("W.") at 1025, as before the build; ≤1024 they fold into the ⋮.
11. **The signed lock's reach (his call):** it covers What your client sees only. On a signed quote the lines, the Terms / Notes text and the editor's Terms / Notes "show" switches (`setQuoteTextVisible`, my file but a rule change beyond the call) still change what prints — say if Revise should be the only way for those too.
