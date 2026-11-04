# Livspace Parametric 3D in 1.0: the audit (4 Nov 2026)

`origin/feat/parametric-integration` in 1.0 is **Livspace Parametric 3D × OpenMaison**, built for **Casantro**, Livspace's catalogue and
supply arm, for India only (go-live was set for 10 Nov, one pilot studio). A designer opens Livspace's 3D tool from a quote and designs
with Casantro's catalogue. The design comes back as read-only quote lines at Livspace's prices. After the client signs, the studio
orders those items from Livspace and pays first. Casantro's finance team approves the payment inside OpenMaison's `/admin`, then
Livspace delivers, installs and reports back. The branch was cut from `deployment/plg` (`15b028b6f`) on 28 Oct and ends at
`f12b568fd` (3 Nov). Against its merge-base with `deployment/qanvast` (6 Jul) it carries 3,329 commits, but only **113 are its own**:
3,049 are PLG's and 167 are Qanvast's, merged into PLG before the cut. The branch has no merges of its own. The 113 are 87 up to
`06acfa09d` (2 Nov; the 3 Nov ledger said 88) plus 26 on 3 Nov. Every one is accounted for in `inventory.md` §4, and none is
missing. They change 806 files (+88,412 lines), add 23 migrations (`521`…`543`), 69 API routes, 12 pages and 240 test files. I sorted
them into **22 jobs**: 11 Livspace-specific (88 commits), 3 platform / admin (13), 7 generic (9) and 1 India (3).

Read through git only. Nothing in 1.0 or 2.0 was changed. The full inventory, with files, tables, env names and outside services per
job, is in `inventory.md`. What bringing each job into 2.0 would take is in its §5.

## The jobs

| Job | What it does | Class | In 2.0 today | Recommendation | Size |
| --- | --- | --- | --- | --- | --- |
| L1 Connect to Livspace | One service account, signed calls both ways, a global and a per-studio switch, an audit row per call | Livspace | No | Leave it out | M |
| L2 Livspace's 3D tool | Create a design from a quote; open the tool by launch pass, hosted in OpenMaison, or through a proxy host; stream 100–200 MB designs over a WebSocket | Livspace | No. 2.0's own 3D Space Planner is a different tool | Leave it out | L |
| L3 A design becomes quote lines | Livspace calls our context and export endpoints; rooms become sections; prices from Livspace's catalogue; unpriced lines flagged; re-import | Livspace | No | Leave it out | M |
| L4 Livspace lines in the quote | Read-only lines that can't be deleted; studio buys at 50% off MRP; a discount cap; price refresh and re-approval; site pincode; the Quote Digitizer as the editor, one quote per lead | Livspace | No. 2.0 locks a confirmed quote's lines, a different rule | Leave it out | M |
| L5 Order, payment first | Order the signed items from Livspace's `ls-oms`; the studio records its payment, Casantro approves; order pages, a project Orders tab, notifications, a dashboard card | Livspace | No. 2.0 has its own purchase orders in Finance › Money out | Leave it out | L |
| L6 Fulfilment | Delivery date, goods receipt, replacements raised by Casantro ops, installation, tracking events | Livspace | No | Leave it out | L |
| L7 The homeowner's deliveries | The portal shows each Livspace item's status and ETA | Livspace | No | Leave it out | M |
| L8 Casantro Passport | Casantro's own figure per studio, a `/rewards` page and a dashboard card | Livspace | No | Leave it out | S |
| L9 Help and account manager | `/help/livspace`; Casantro's account manager on the order card | Livspace | No | Leave it out | S |
| L10 Studio incentive | A draft spec for Livspace's Varun Chopra. Nothing built | Livspace | — | Leave it out | — |
| L11 Design passes | The Livspace screens on 1.0's design system, an "unslop" pass, a 15-item UI review | Livspace | — | Leave it out | — |
| P1 Partner API v1 | Partner credentials, a studio's grant with scopes, 13 signed routes over leads, projects, quotes, designs and orders | Platform (generic in shape) | No | Bring it later, only if a second partner comes | L |
| P2 Casantro's ops pages | `/admin/livspace`: payments to approve, replacements, account managers, Passport entry, pilot pincodes, per-studio settings | Platform / admin | No. `/admin` is excluded | Leave it out | — |
| P3 Running the pilot | Slack alerts, audit retention, a go-live checker, an end-to-end script, funnel tracking | Platform / admin | No. No tracking (map §8) | Leave it out | — |
| **G1 Suggest sub-categories** | **Price book bulk action: suggest a sub-category for each ticked item, review, apply** | **Generic** | **The field only (`price_book_items.sub_category`, 3 Nov, card `p1-c8`). No suggestion, no list per trade** | **Bring it, as a rule** | **S** |
| G2 The client never sees internal line fields | The signing page and the quote preview stop sending cost, margin and vendor | Generic | Built: `clientQuoteOf` · `clientSafe` (S04), NB-03 | Nothing to bring | — |
| G3 File links stay inside the studio | Signed storage links only under the studio's own folder; notices only to active members | Generic | Notices built (REG-646). Storage is the developers' `storage` slot | One port rule for `setFileStore` | S |
| G4 One Edit project panel | One panel from the header and every card | Generic | Built (one Edit details, REG-1381…) | Nothing to bring | — |
| G5 News titles | "&#039;" decoded in Industry News | Generic | Built (`lib/market-insights/rss.ts`) | Nothing to bring | — |
| G6 Urban Home's fixes on PLG | A per-path port of `port/urbanhome-ready-2026-10-15` | Generic | Judged row by row on 3 Nov (reader A §4) | Nothing new | — |
| G7 1.0's own fixes | An empty placeholder log blocked Save in the Move stage window; role pages; tests; three icons | Generic | 1.0 only. The empty-log bug may echo in 2.0 | Probe 2.0 for the echo | S |
| I1 The India pilot | +91 phones, BHK property types, postcodes by region, INR, Casantro's default price list at sign-up | India | No | Leave it out (on hold) | — |

### G1 in short

In 1.0, a studio ticks items in the Price book and presses **Suggest subcategories**. A model (OpenRouter `gemini-2.5-flash`) reads only
the item names, descriptions and category names, 50 at a time, and prefers a sub-category the category already has. A review
dialog lets the studio tick, edit or skip each one, and nothing is saved until **Apply to n items**. It is not metered.

In 2.0, it would be one more row in the Price book's bulk bar (Owners and Admins, REG-653), a review on the house `Dialog` like
the Match N lines review, and one bulk write with Undo and History. It needs no schema. It would be a new `rule` entry in
`lib/services/registry.ts` (swap `suggestSubCategories(items, book)`, env `OPENROUTER_API_KEY`). **The rule:** compare each item
with the studio's items in the same trade that already have a sub-category, using the words in `lib/quotes/line-words.ts`. Propose
the closest one's sub-category above the book match's 0.5 threshold, else no suggestion. The rule never invents a name. The
row's words and the dialog are visible, so they need your approval.

## Questions only Vicky can answer

1. **G1.** Should we build "Suggest sub-categories" as a rule that only proposes names the studio already uses in that trade,
   as a row in the Price book's bulk bar with a review dialog? You would approve the words and the dialog. *Recommended: yes.*
2. **G1.** Should we also suggest at import (Import items)? 1.0's route accepts import rows, but no 1.0 screen sends them.
   *Recommended: not now.*
3. **G1.** 1.0 keeps a list of sub-categories per category. Should 2.0 add one per trade in Settings › Trades, or keep reading them
   from the book's own items as today? *Recommended: keep reading them from the items, with no new setting.*
4. **Livspace.** Does all of Livspace stay out of 2.0? It is India only, its tool, catalogue, prices and deliveries are
   Livspace's, and Casantro's team works in `/admin`. Or is Livspace planned for Singapore studios? *Recommended: keep it out.
   If it comes, `inventory.md` §5 gives the shape: Livspace orders become purchase orders, and its designs sit in the project's
   Designs view.*
5. **Partner API.** Is any partner besides Livspace planned? *Recommended: if not, leave it out.*
6. **The empty-log echo.** 2.0 starts a stage's logs with one empty log and checks every log on Save. A lead moved to Contacted by
   a Flexible drag may show an empty Log 1 that blocks Save when a new log is added. Should we probe 2.0 for this and fix it as a
   bug if it reproduces? *Recommended: yes.*

## Found on the way

- **Two 1.0 migrations are numbered 521.** In `deployment/qanvast`, 521 is the per-line colours. In this branch, 521 is
  `livspace_designs`.
- **The Livspace editor is 1.0's Quote Digitizer, not Quote Editor v2** (decision D2b, 2 Nov). The branch calls Quote Editor v2,
  the one that descends from 2.0's editor, "unfinished PLG work".
