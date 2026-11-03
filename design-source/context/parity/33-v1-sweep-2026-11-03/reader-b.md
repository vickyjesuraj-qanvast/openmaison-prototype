# 1.0 since 15 Oct — reader B (2026-11-03)

**What this is.** A read-only sweep of what OpenMaison 1.0 changed since 2026-10-15 on reader B's branches, and whether 2.0 (this
prototype) still lacks it. Same method as `30-pending-modules-build-2026-10-11/s42/sweep-newer-branches-2026-10-15.md`: each studio-facing
commit gets a 2.0 home (opened in 2.0's code) or a gap. Nothing was changed in either repo.

**Summary.** 27 commits read in full: `deployment/qanvast` 24 (after the `--not` of reader A's four branches), `deployment/plg` 1, and the
round-5 handoff (the same 8 documents on `quotes/port` and `r5/plg`). `port/idl-pricebook-2026-10-26` adds nothing of its own: its one new
commit is also on `deployment/qanvast`, and its other nine are reader A's. By status, per commit: **Built 13 · Built in another form 4 ·
Decided 1 · Gap 1 (partly built) · Excluded 6 · handoff documents 2**. One more gap was found on the way, from before this window (the
sign-up's marketing opt-in, which the S41b sweep read past). Most of 1.0's quote work this fortnight answers Spaces Studio's and IdesignerLab's
second UAT round, and 2.0 had already built those jobs from rows 323–347 and 492–527. What is left: a zero unit price still prints
"S$ 0.00" on 2.0's paper, and 1.0 has moved to a free hex colour per line, which 2.0 decided against. The classify-only branches:
`feat/parametric-integration` (88) is a separate product for a separate market (Livspace / Casantro, India only — on hold by Vicky's
countries call); `billing-app` (7) is Platform admin; `fix/login-country-picker` (1 of its own) is countries — on hold.

**How it was read.** 1.0 = `/Users/vicky/Documents/GitHub/qanvast-id-tool`, through git only (`git log`, `git show`, `git grep` on
`origin/*`). Tips read: `deployment/qanvast` `f795a63ba` (3 Nov) · `deployment/plg` `15b028b6f` (27 Oct) · `port/idl-pricebook-2026-10-26`
`5d6de9720` · `quotes/port` `910408633` · `r5/plg` `7f0f84da1` (28 Oct) · `feat/parametric-integration` `06acfa09d` (2 Nov) · `billing-app`
`e67853095` (30 Oct) · `fix/login-country-picker` `3e2b07709`. A UAT row named below is the tracker's row; its 2.0 verdict is in
`design-source/context/feedback/06-uat-comments-246-655-audit-2026-11-01/verdicts.json`. Spaces Studio's commits of 2 Nov cite no row —
they answer its second round, newer than row 655; the nearest audited row is given.

Statuses: **Built** (2.0 does the job; its home named) · **Built in another form** · **Decided** (a recorded call not to) · **Gap** ·
**Studio data/setup** · **Excluded** (Platform admin, infrastructure, tests, a 1.0-only bug, deployment, countries on hold).

---

## 1 · `deployment/qanvast` — 24 commits (15 Oct → 3 Nov)

`git log --since=2026-10-15 --no-merges origin/deployment/qanvast --not origin/dyel/quote-approval-gate origin/port/styleid-uat-2026-10-26
origin/port/urbanhome-ready-2026-10-15 origin/port/spaces-studio-2026-10-22`

### 1.1 Quotes — the Items grid and the printed quote (Spaces Studio, 2 Nov)

| 1.0 commit(s) | The job | UAT row | 2.0 |
|---|---|---|---|
| `a57e0f840` | A Complimentary / TBC line can print its Qty; a deliberate 0 qty can be saved (the save no longer turns 0 into 1) and prints "—" | Spaces R2 (≈ 324) | **Built** — every line prints its quantity whatever its Print as word (`components/templates/render/slices.tsx`, the `qty` cell doesn't read `word`); a 0 qty saves (`app/quotes/items-actions.ts` `cleanPatch`: 0 … 1,000,000) and prints Nothing or a dash (Items › *A zero quantity prints*, REG-2319 / S44T). 1.0's "type - for 0" isn't needed: you type 0. 1.0's new "clearing the cell changes nothing" differs on purpose — 2.0 keeps Urban Home's ask (row 494): a cleared qty is 0, and Settings › New lines can start lines with no quantity (QS1) |
| `f28227ddb` | A 0 / blank unit price, optional price or (opt-in) qty prints **empty** | Spaces R2 (≈ 497 · 527) | **Built in part → Gap G1.** Qty 0 prints nothing by default (`zeroQty`); a 0 amount in Total / Optional follows the template's *A line that costs nothing prints* (FOC · Inclusive · 0.00 · Nothing, REG-555). **But the Unit price cell prints "S$ 0.00"** for a line priced at 0: `slices.tsx` calls `amount(unitPriceMinor(l), false)`, so `money()` skips the zero rule. With *Nothing* chosen, the line reads blank in Total and "S$ 0.00" in Unit price |
| `ccd31c51b` | Unit price, qty and unit cost can't go negative (grid, item editor, save route) | Spaces R2 | **Built** — REG-417 (a unit price can't go negative; "−" leaves the money filter), `cleanPatch` clamps qty to ≥ 0 and cost to ≥ 0; only a variation order's qty may be negative (an omission, `QtyCell signed={variation}`) |
| `12cb1d2c4` | Column resize follows the pointer; GST, Unit cost, Optional price resize too | Spaces R2 (= 516) | **Built** — row 516: every column head carries the house ColumnResizer, drag right widens (`components/quotes/editor/items/items-table.tsx`) |
| `1ac933b74` | A marked line's word printed twice (amount + Optional column: "ComplimentaryComplimentary") | Spaces R2 | **Built** — 2.0 never had it: the Optional cell is empty for a non-optional line, and an optional line's word stands in Optional with Total empty (`slices.tsx` `optional` / `total` cells, REG-617) |
| `ac508eeb9` | The Unit dropdown offered counts ("1 Lot", "2 Lot") and the "Quantity" header from an imported workbook | Spaces R2 (≈ 325 · 533) | **Built in another form** — units come from the studio's own list, Settings › Quotes & pricing › Units (S44I M9), never from lines. *Port note for the developers:* when 1.0's units fill that list, skip values that start with a number and the Qty / Quantity header, as 1.0 now does |
| `a21b845d8` · `f5cd59e12` | A section prints a word ("Complimentary") where its amount goes — on the band and the sub-total row, even when the template hides section amounts | 323 | **Built** (`a21b845d8`) / **Built in another form** (`f5cd59e12`) — a section's ⋮ › Print as › FOC · Inclusive · … · Custom word, printed in the band's amount place with sub-totals on or off (REG-2377, `withSectionWords`). The rule differs: in 1.0 the word is a label only (lines keep counting); in 2.0 the section's lines leave every total (REG-555's counting rules). For Spaces' Professional Services, where each line is Complimentary anyway, the two print the same |
| `058aabcc9` | Long formatted item names: line breaks, runs of spaces, partial colour, partial bold / italic | 327 | **Built** — ⋮ › *Words on this line*: the name takes bold, italic, underline, strike, line breaks and kit colours (`quote_items.name_html`, REG-2383 · REG-2326) |
| `e3b2433e5` | Per-line **name colour** and **description colour**, each with swatches, a custom colour and a hex box (migration 521) | 326 | **Decided** — kit colours only, never a free hex (REG-556's rule, kept by REG-2383; the Second accent added by REG-3767 · 3768). Row 326's verdict says "1.0 made the same call" — **no longer true**: 1.0 now offers a hex per line. See *Worth raising again* |

### 1.2 Quotes — sums and template-applied quotes

| 1.0 commit(s) | The job | UAT row | 2.0 |
|---|---|---|---|
| `22741cf9d` | GST charged once on the post-discount net, so subtotal + GST = total (Dyel QT-023) | 282 · 283 | **Built** — GST rounded once per rate on the taxable net, the rule stamped at first send (`lib/quotes/math.ts` `gstOfLines`, `quotes.gst_rule`, REG-2393) |
| `8901b4440` · `f795a63ba` | (1) template-applied lines shared one id, so one cell edit changed every row; a markup past ±999.99 % failed the save. (2) An autosave landing mid-Discard tripped a foreign key | 630 (n/a) | **Excluded** — 1.0-only bugs (its template snapshots and its lead drawer's Discard); 2.0's lines have their own ids, its markup % is a plain number with no ±999.99 cap (`quote_items.markup_pct`), and a new quote has no Discard that deletes it under an autosave |

### 1.3 Price book (IdesignerLab rows 338–342)

| 1.0 commit(s) | The job | UAT row | 2.0 |
|---|---|---|---|
| `5d6de9720` | Rename a category in place (no twin), one name whatever its case, the filter lists every category items sit in, bulk *Move to category*, scrollable vendor tabs (migration 520) | 338–342 | **Built** — 340: renaming onto a listed trade merges it with Undo (`app/settings/trades-actions.ts` `mergeTrade`, REG-2350); another case is the listed one (REG-2349); 341: one filter entry per trade, search reads trade · vendor · kind (REG-2351); 342: tick items › *Set trade* with Undo (REG-655 · REG-2347). 338 · 339 not applicable (2.0's Price book modal has no vendor tabs; 339 was 1.0's import data) |
| `d3a2acb81` | A category deactivated while it still held items showed in the table but couldn't be picked; a select inside the dialog couldn't scroll; the bulk bar moves above the table | 341 · 342 | **Built in another form** — removing a trade says "quotes already using it keep the label" (`app/settings/settings-view.tsx` `removeTrade`); an item keeps offering its own older trade until changed (`components/company/price-book/item-dialog.tsx`, REG-651); a removed trade isn't a bulk target, by design. Menus in a dialog are the house PortalMenu with their own scroll (REG-2375); the bulk bar is the house BulkBar |

### 1.4 Money papers, entities and notices (30 Oct)

| 1.0 commit(s) | The job | UAT row | 2.0 |
|---|---|---|---|
| `b753cb075` · `e40b8a4ab` | An invoice shows the **quote's** issuing entity — UEN, bank, PayNow QR — on every invoice surface; no entity → the studio's payment details, the default entity filling gaps | 456 · 586 · 636 | **Built** / **Built in another form** — a stage, one-off or VO invoice takes the quote's entity (`lib/projects/invoices.ts:54 · 107`, `app/projects/money-actions.ts:223 · 512`); the paper, the portal's pay box and the signing page's deposit print that entity's bank, PayNow and an SGQR code (`lib/projects/payments-portal.ts`, `payments-paynow.ts`); no entity = the studio's own, the first entity (`invoices-paper-sample.ts` `sampleLetterhead`) |
| `e0ac579d8` · `b3a4e0af8` · `b126cd25c` | The invoice / PO / VO previews printed blank, then printed the app shell | — | **Built** — every money and contract paper prints at A4 in the desk's layout (REG-4625, the pending pass); 2.0's papers are their own pages, not overlays |
| `3324b7b47` | The "lead assigned to you" WhatsApp went to the assigner too | 336 · 637 | **Built** — 2.0's `assigned` notice goes to the assignees only (`app/leads/actions.ts:88 · 122 · 469`; *"To the member it was assigned to"*, `lib/notifications/model.ts:59`) |
| `af6f711ab` | Editing a legal entity dropped its default flag and its numbering | — | **Excluded** — 1.0-only bug (its records route wrote omitted fields as defaults) |
| `3081ae99c` | A payment QR must be PNG or JPEG (jsPDF can't embed WebP) | — | **Excluded** — 1.0's PDF library. *Port note for the developers:* 2.0's QR upload is a stand-in picture (`components/company/profile-view.tsx`); if the real paper is drawn server-side with jsPDF, the same PNG / JPEG check applies |

### 1.5 Countries

| 1.0 commit | The job | 2.0 |
|---|---|---|
| `3e2b07709` | Sign-in country-code picker and per-region phone checks (Malaysian studios on QB forks) | **Excluded** — countries beyond Singapore are on hold by Vicky's call; 2.0's sign-in is Singapore mobiles (`isSgPhone`, REG-547) |

---

## 2 · `port/idl-pricebook-2026-10-26` — nothing of its own

10 commits since 15 Oct. Nine (`3269eabc1` … `88f92d94a`: the Dyel approval gate, Spaces R2 rows 1–5, payment-term markers) are reachable from
`dyel/quote-approval-gate` / `port/spaces-studio-2026-10-22` — reader A's. The tenth, `5d6de9720`, is also on `deployment/qanvast` and is
read in §1.3.

---

## 3 · `deployment/plg` — 1 commit

| 1.0 commit | The job | 2.0 |
|---|---|---|
| `15b028b6f` | The admin Leads table and CSV show each sign-up's marketing opt-in | **Excluded** — Platform admin |

**Found on the way (before this window).** The opt-in that commit reads is collected on 1.0's sign-up: a "send me news" box, ticked by
default since `f866ac2de` (6 Oct; the commit itself notes a pre-ticked box is weak consent under PDPA / GDPR), stamped by migration 453. The
S41b sweep read `deployment/plg` up to `64791f115`, which contains it, but recorded nothing. 2.0's `/sign-up`
(`components/auth/studio-sign-up.tsx`) has *Keep me signed in* and the terms line, but no marketing opt-in, and `FROM-1.0-TO-2.0.md` doesn't
map it → **Gap G2**.

---

## 4 · `quotes/port` · `r5/plg` — the round-5 handoff (28 Oct)

Both commits (`910408633`, `7f0f84da1`) add the same eight documents: `docs/handoff/2026-10-28-vicky-port-handoff.md` (Yash → Vicky: what
was ported, how the previews are deployed, the 13 porting rules) and the round-6 plan
`docs/superpowers/specs/2026-10-19-vicky-round-6/` (`design.md` + scope reports A–F). Since then Wave 0 was merged and signed off
(`round6/base`, `docs/handoff/2026-10-30-wave0-ready.md`, his calls of 2 Nov — memory note *yash-port-round6-2026-11-02*).

**What it asks 2.0's code to change:** nothing. Every ask is about the port, or waits on Vicky.

**What waits on Vicky** (none of these is in 2.0's records yet, unless the line says so):

1. **`docs/features/quote-editor-v2/copy-for-vicky.md`** on `quotes/port` (148 lines): words the port had to write (Items toolbar, line
   comments' mentions, the client-view pane, the template card and Save as template), for him to sign off or rewrite.
2. **Four product questions** (handoff §4): the "Unseen" scope (PLG doesn't record who has seen a lead; 2.0 has `seen_at`); the
   untouched-lead delay setting (PLG has no such rule); the "how ownership passes" hint (PLG has no ownership transfer); renaming contracts
   already numbered "…2".
3. **P-1: a home in his UI for each 2.0 "left out on purpose" item that PLG users have today.** The list is the *Left-out conflicts* tables
   of scope A–F (about 70 rows). The heaviest:
   - seats refused at the limit on Add member (Yash, 21 Oct: P-1 over REG-1780's "said, never refused");
   - the Sent / Confirmed hard lock R6-1 against REG-624 (Wave 0 left "quotes V5, the R6-1 lock wording" open for him);
   - per-line GST kept on PLG;
   - the OTP `/quote/<token>` page kept beside the view-only link;
   - PLG's signing evidence (PNG signature, packet, certificate);
   - PLG's invoice numbering, not "numbered when sent";
   - the portal's five layouts / six sign-in layouts and themes;
   - studio-level notification controls (category × channel, digest, recipients, template editor);
   - the 1.0 planner's GLB models, Render Tour and auto-arrange (§9 #8);
   - Studio health's telemetry tiles;
   - the custom roles editor;
   - the Free-plan upgrade modal against S41b-4's bell row;
   - quote reading of photos and scans (P-2: PLG's real AI).
4. **The plan's own calls for him to check** (`design.md` §6, 1–17): for example Hangouts and Qanvast Ops' Studios · Lead credits · Reviews
   left out of PLG; the print path stays PLG's Canva pipeline (his `slices.tsx` renderer not adopted, about 18 days of double work); PLG's
   own X-Ray kept; trial quota left as PLG serves it.

**Stale in those documents** (written against prototype `a49dc18`): "2.0 sends `/pricing` Home" — S46D built `/site/pricing`, and `/pricing`
lands there (`lib/links/old-addresses.ts:59`). NB-01's revision marks, called "now required", were built in S44F. The documents also call
Vicky "she"; he is he/him.

---

## 5 · Classify only

### 5.1 `feat/parametric-integration` — 88 commits, 28 Oct → 2 Nov: **a separate product for a separate market — on hold**

Built on `deployment/plg` @ `15b028b6f`. **Livspace Parametric 3D × OpenMaison**, for **Casantro** (Livspace's catalogue and supply arm),
go-live 10 Nov 2026, **India only** (`docs/features/parametric-integration/spec.md` D6; pilot pincodes, an India price list, INR). A
designer opens Livspace's 3D tool from a quote, designs with Casantro's catalogue at Livspace prices, and exports the design back as
read-only quote lines. The signed quote's Livspace items are then ordered from Livspace through `ls-oms`, payment first: the studio pays
Casantro, Casantro finance approves in the admin pages, and only then is the order raised. After that: delivery dates, receipts,
installation, replacements by Casantro ops, the homeowner's delivery status, the Casantro Passport rewards card, and a Partner API v1 with
per-studio grants. The software is free to studios; Livspace earns on fulfilment. It runs in the Quote Digitizer, not Quote Editor v2
(D2b). This is a supply-and-fulfilment product on another market's catalogue, not a job a Singapore studio has in 2.0, and countries
beyond Singapore are on hold by Vicky's call → **Excluded (market on hold)**.

The few generic commits inside it, checked: `09212b817` (the signing page never sends internal line fields to the homeowner) — 2.0
**Built** (`lib/quotes/client-quote.ts` `clientQuoteOf` · `clientSafe`, S04); `f72508325` (security review: storage signing, a quote-preview
leak) — 1.0's own; `b14c5c5f8` (Industry News titles showed "&#039;") — 2.0 **Built** (`lib/market-insights/rss.ts` `decode`); `d3c537ab6`
(one *Edit project* panel) — 2.0 **Built** (one Edit details, REG-1381…); `3ba4590d0` (Urban Home fixes ported to PLG) — reader A's
`port/urbanhome-ready` lineage; `7bdcee38c` · `14710aff1` (India pilot: country default, regional property types) — on hold. The Partner
API's Settings card (a studio grants a partner read / write on its leads, projects and quotes) is generic in shape. If OpenMaison ever
opens to partners outside Livspace, it would be a Company › Integrations card. It isn't a gap now.

### 5.2 `billing-app` — 7 commits, 27 → 30 Oct: **Excluded (Platform admin)**

All seven are the fork **Deployments** portal: provisioning a fork end to end, JWT-secret proof, the go-live checklist, instance-size
fallback, the progress page. `cf87ce69b` touches the default content seeded into a new fork (it claims the default quote template only when
it's free). That is provisioning, not what a studio meets afterwards. None changes a studio-facing screen.

### 5.3 `fix/login-country-picker` — **Excluded (countries, on hold)**

10 commits since 15 Oct. Nine are reader A's (the `dyel/quote-approval-gate` lineage); its own, `3e2b07709`, is also on `deployment/qanvast`
(§1.5).

---

## § Gaps

- **G1 · A zero unit price prints "S$ 0.00".** A studio that sets *A line that costs nothing prints: Nothing* (or FOC) still sees
  "S$ 0.00" in the Unit price column of a S$0 line, while its Total is blank. Spaces Studio asked for 1.0 to print these empty (their second
  round, beside rows 497 · 527). **Smallest build:** in `components/templates/render/slices.tsx` (`unitPrice` case), a 0 unit price prints
  nothing unless the template's zero choice is *0.00*. Optional: the Items grid shows a 0 price as an empty cell (display only), as 1.0
  does. **Size S · no schema change.** A visible change, so Vicky approves it; it reverses no REG (REG-555 only says the unit price is
  blank on a *word* line).
- **G2 · Marketing opt-in on sign-up** (found on the way; 1.0 has had it since 6 Oct, before this window). A studio owner signing up for
  1.0 meets "send me news" (pre-ticked); 2.0's `/sign-up` asks nothing, so OpenMaison would have no record of consent to market to new
  studios. **Smallest build:** one DS Checkbox on `/sign-up` (`components/auth/studio-sign-up.tsx`), stored when the studio is made
  (`lib/studios/create.ts`) as an opt-in and its date. **Size S · schema change (one additive column pair, e.g.
  `members.marketing_opt_in · marketing_opt_in_at`).** Vicky's call on two points: whether it belongs to 2.0 or to the Platform, and ticked
  or unticked by default (1.0's own commit doubts the pre-tick under PDPA). It reverses no REG.

### Worth raising again (Decided, but 1.0 has moved)

- **A free hex colour on a line's name and description** (`e3b2433e5`; row 326). 2.0 decided on kit colours only: Ink · Accent · Second
  accent · Red · Grey (REG-556, kept by REG-2383; REG-3767). Row 326's verdict leaned on "1.0 made the same call", but 1.0 now offers
  swatches, a custom colour and a hex per line. If Spaces still asks for their exact brand hex beyond Accent and Second accent, giving it
  would **reverse REG-556's kit-only rule** — only Vicky can make that call. Size S–M, no schema change (it would live in `name_html` and
  the description HTML).

### Port notes for the developers (not 2.0 gaps)

- When 1.0's line units fill Settings › Units, skip values that begin with a number ("2 Lot") and the Qty / Quantity header (`ac508eeb9`).
- A server-drawn PDF with jsPDF embeds only PNG / JPEG: check the PayNow QR's type at upload (`3081ae99c`).
