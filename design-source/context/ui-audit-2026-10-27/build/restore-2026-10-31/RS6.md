# RS6 · the tools and the website — outcome (the restore, 2026-10-31)

Worktree `/Users/vicky/Documents/GitHub/op-restore-RS6` (branch `restore-2026-10-31/RS6`, from main `219a3bd2`), uncommitted. The reference for every row
is `83d7c1f8`; for my area it equals the B6 lane's WIP base `ba5918ea`, which also carries REG-3073 (the Floorplan to 3D audit, same commit) — R-378's
reference. Everything after the calm build stays: the close-out round's X-Ray soft delete (Delete with Undo, Deleted comparisons, `RecentsMenu`,
`deleted_at`), C-122's "the Price book" words, every word / format change the calm build made that is not a row (versions, Studio's own, Whole room,
whole-dollar money on the X-Ray tiles, "Their quote", "Trace a floor-plan photo", Beta beside the title, the 120 banners, …).

Shots: `$RL/restore/RS6/shots/` (1440 · 390 touch · 768 touch for the editors) and `shots/facts.txt` (what each page said).

## 1 · Rows — 62 back (one of them by RS4b) · 0 in part · 0 not done

| Row | Status | What came back, where · stand-in |
|---|---|---|
| R-318 | **back** | Marketplace: "Brands · 14" / "Deals · 10" as the house chips in the bar (`market-views` back on the chips). The calm build's Tabs strip under the header **taken out** (the same control twice). |
| R-319 | **back** | The category chips with their counts on a rail under the bar (`market-categories`). The "Category: All ▾" pill **taken out**. |
| R-320 | **back** | A brand card's Featured ribbon over its photo (`brand-featured`). The brand page's header chip stays (it was there at the reference). |
| R-321 | **back** | The first deal's words as the ribbon (opens the deal, `brand-deal`). The "n deals" badge **taken out** (same spot, same handle); the count is back in the foot. |
| R-322 | **back** | The card's foot "128 reviews · 2 deals". |
| R-323 | **back** | A vendor brand's categories under its name again (its "In your vendors" back in the foot). |
| R-324 | **back** | The tagline as the foot's fallback. |
| R-325 | **back** | "Brands and deals come from Qanvast's partners…" under the list (`market-source` on it). The header info glyph **taken out** (the same words twice on the page). |
| R-326 | **back** | The drawn monogram logos on the cards and the brand page's About (`realLogo` / `isStandInLogo` removed). |
| R-327 | **back** | "· 2" after Deals · Products · Questions on the brand page. |
| R-328 | **back** | "Not in your vendors yet" under About (`brand-not-vendor` moved back from the header button's wrapper; `StateSpace` removed). |
| R-329 | **back** | The brand's name on its own page's deal cards (`DealCard`'s `brand` prop removed). |
| R-330 | **back** | The deal dialog's date chip at every point of the run ("UNTIL 15 DEC ’26"); `dealChip` removed. The "Runs …" line stays (it was there at the reference). |
| R-331 | **back** | Add to Price book's subtitle "It joins the Price book with its words, picture and page, with {vendor} as its vendor." + "{brand} joins your vendors too." ("My Items" → the Price book, C-122). The calm subtitle **taken out**. |
| R-332 | **back** | Market Insights' category chips with counts on a rail ("Case studies · 1" — the sentence-case names stay). The pill **taken out**. |
| R-333 | **back** | "Trends · Sample" on each sample's card (and the article's eyebrow — one function, as at the reference). |
| R-334 | **back** | "Articles come from OpenMaison's editors." under the list (`insights-source` on it). The header glyph **taken out**. |
| R-335 | **back** | The article's title in its sticky header (`PageHeaderL2 title`); the headline below is a `<p>` again; the ghost's `GhostHead2` draws the title. |
| R-336 | **back** | The AI Visualizer's intro card with its three steps above the gallery on every visit until Dismiss (`om.viz.introHidden`; its steps rest on a phone once there are designs). Once dismissed, the calm build's one line + How it works **stays** (▲1). |
| R-337 | **back** | A design card's line "Lead · Met · 3 rooms · 5 versions" / "Project · P-2026-001 · …" / "Studio's own · …" at every width; under a Kind its stage / number. `designCardKind` removed. |
| R-338 | **back** | The card's foot "Living room, Master bedroom, Kitchen · edited 16 Sep ’26 by Michelle" (the gallery's own foot; the calm build's `foot` went). ▲4 |
| R-339 | **back** | "Makes 1 version · Fast · n AI credits · n left after — Change" under Generate at a desk (`viz-options` · `viz-options-toggle` back on Change). The desk's tune button beside Generate **taken out**; the compact go line's tune button stays (it was there). |
| R-340 | **back** | The "LEAD · MET" / "PROJECT · P-…" chip beside the design's name (≥768, hidden ≤767 as at the reference — `.whose` restored, which the planner's bar shares). The name's tooltip is the name again (it repeated the chip). |
| R-341 | **back** | The Surfaces panel's foot "Missed one? Draw it on the photo, or add it by name and click / tap where it is." (the studio editor and the trial — one panel). The + and pencil tooltips stay. |
| R-342 | **back** | Whole room's "BY HAND" head. |
| R-343 | **back** | Its sub "… — describe a change in the box above Generate" (after today's first half). |
| R-344 | **back** | The material picker's category chips (Visualizer, Planner Finishes, the trial). The pill **taken out**. |
| R-345 | **back** | The version on screen's ⋮ keeps Share with the client… (first, for a fresh one) and Download. |
| R-346 | **back** | Under a finger, every thumbnail's ⋮ (768 and 390 touch checked). |
| R-347 | **back** | Present: "What changed / From V2" and "Everything in V3", the desk title "Living room · V3 · Relit · Golden Hour" (phone / sideways "Living room · V3"). The one "In V3" list with New marks **taken out**. |
| R-348 | **back** | X-Ray's intro box on every visit until Dismiss (not first run only); its words are today's (title + three points; "Always check the numbers…" stays beside Compare). Once dismissed the one line + How it works **stays** (▲1). The count pref `om.xray.compared` and its ghost rule removed. |
| R-349 | **back** | LEAD · YOUR QUOTE · THE OTHER STUDIO'S QUOTE over each field (setup and upload); the trial's THEIR QUOTE · YOUR QUOTE always. The ghost draws them. |
| R-350 | **back** | Recent's trash at rest ("Delete {label}", refused with the rule in its tooltip). The row's ⋮ (Open the quote · Delete) **stays** (▲2). |
| R-351 | **back** | Recent's meta "5 Oct ’26 · OM-10001 · Whole-home renovation" (date · Sent · quote and job). |
| R-352 | **back** | The eyebrow "Comparing your quote (Demo Studio Pte Ltd · OM-10008 · Whole-home renovation) with the quote from Flo Design" (the quote link `xray-quote-link` back in it) and "Yours (Demo Studio Pte Ltd)". The Yours tile's help is "line totals, before GST" again — its quote link **taken out** (the same link twice in the card). Also the trial. |
| R-353 | **back** | The footnote under the tiles, always (`xray-counted-words` kept on it), in today's whole-dollar words (`countedOf`). How we counted **taken out**. |
| R-354 | **back** | Each point's evidence line in view (`xray-evidence`). Why **taken out**. |
| R-355 | **back** | Each point's own "Say it as a question" / "Say it as a point". The head's one toggle **stays** — it turns every point at once (▲3). |
| R-356 | **back** | "IMPACT: HIGH / MILD" chips on risk brands (the strongest-first order stays). |
| R-357 | **back** | Each brand's "Sources · …" line in view (`xray-sources` on it). The Sources button **taken out**. |
| R-358 | **back** | Item by item's legend beside Column settings at a desk / tablet (hidden ≤767, as at the reference) — "only in yours · only in theirs · no price" (▲5). |
| R-359 | **back** | Each row's 3px status bar (UAT 7.04). |
| R-360 | **back** | "24 items compared" in the header — in today's plain meta line ("3 Oct ’26 · 24 items compared · Sent …"); the chips→meta restyle stays. |
| R-361 | **back** | The Navigator's intro sentence (`navigator-progress` on it). "2 of 5 done · Recorded in Company › Profile" **taken out**. |
| R-362 | **back** | "Record in Company › Profile" on each card (`navigator-record` back on it). The ⋮'s Record as done / Open the record **stays** (▲2). |
| R-363 | **back** | "+ Add a note" on each card (`navigator-note-add` back on it). The ⋮'s Add a note **stays**. |
| R-364 | **back** | The whole about on the card (`aboutParts` removed). |
| R-365 | **back** | The agency tag (HDB, CASETRUST, WSH COUNCIL…) in the head, before the chevron (inside the calm build's head toggle). |
| R-366 | **back** | "Rules for an HDB flat" head with the search beside it (the bar). The kind-row stand-in **taken out**. |
| R-367 | **back** | "…Each project ticks its own on its Compliance tab." (today's count words, the clause back). |
| R-368 | **back** | New ▾ › From an example… (opens the picker on its examples). The picker's Furnished examples tab stays. |
| R-369 | **back** | My templates (head + cards) above the Singapore flats, on the Flats tab; the dialog opens on Flats. The My templates tab **taken out** (the same list twice). |
| R-370 | **back** | A layout card's "P-2026-002 · 5 rooms · 101 m² · Shared" (the list's Project no. column stays). |
| R-371 | **back** | "… · edited 21 Oct ’26 by Germaine" in the card's foot (the gallery's own foot). |
| R-372 | **back** | "46 pieces" / "No furniture yet" in the foot of a layout with no project or lead. |
| R-373 | **back (by RS4b, library-gallery.tsx)** | The count in a folder-less gallery's title ("5 layouts") — RS4b's file, brought back there; nothing of mine changed for it. |
| R-374 | **back** | The whose chip by the title ("P-2026-002 · BENJAMIN HAN", a lead's, "Template", "Studio's own"); the title's tooltip is the title again (▲4). |
| R-375 | **back** | "Shared" on Share ≤1024 (a desk keeps "Share" + the calm build's "Shared 21 Oct ’26" beside it, so "Shared" isn't said twice there). |
| R-376 | **back** | Finishes' room chips with their swatches in 3D and Walk too. The stage strip still picks the room as well (▲2). |
| R-377 | **back** | "Take it away" in the floor plan's card. The card's ⋮ › Remove floor plan **stays**. |
| R-378 | **back** | The prototype's line under the drop box (REG-3073; `fp3d-prototype-hint` on it; the ghost draws it while no image model answers). The header's info glyph **taken out**; Beta stays beside the title. |
| R-379 | **back** | Under a sample's view "Sample · HDB 4-Room — its views were made ahead with the image model the live app uses." The calm line **taken out**. |

## 2 · Ledger — what · was (today, before the restore) · now

| What | Was | Now |
|---|---|---|
| Marketplace views | Tabs under the header (`market-views` on its host) | chips with counts in the bar (`market-views`) |
| Marketplace categories | "Category: All ▾" pill + menu (`market-categories`) | chip rail with counts (`market-categories`) |
| A brand card's deals | "n deals" badge (`brand-deal`; several → brand page) | the first deal's words as a ribbon (`brand-deal`, opens it); the count in the foot |
| A brand card's facts | one meta line (categories, or "In your vendors") | categories under the name; foot = In your vendors · reviews · deals / tagline |
| Featured | brand page only | the card's ribbon and the brand page |
| Feed source | header info glyph (`market-source`) | a line under the list (`market-source`) |
| "Not in your vendors yet" | said by Add to my vendors (`brand-not-vendor` on its wrapper) | the About line (`brand-not-vendor`); the button stays |
| Deal dialog dates | chip in the last week only | chip always (Until … / Ends in …) + the Runs line |
| Insights categories | pill + menu (`insights-categories`) | chip rail with counts (`insights-categories`) |
| Insights source | header glyph (`insights-source`) | a line under the list (`insights-source`) |
| Article title | the h1 under a crumb-only header | the sticky header's title (h1); the body headline a `<p>` |
| Visualizer intro | one line + How it works (Drawer) | the card until Dismiss; then the line + How it works |
| Visualizer card | "Studio's own / Project · 3 rooms · 5 versions" + "Edited … by …" | "Lead · Met · 3 rooms · 5 versions" + "rooms · edited … by …" |
| Versions & quality (desk) | tune button beside Generate (`viz-options-toggle`), its line on open | the line under Generate + Change (`viz-options-toggle`) |
| The design's kind (editor) | the name's tooltip | a chip beside the name (≥768) |
| Material categories | pill + menu | chips |
| On-screen version's Share / Download | the top bar / the canvas bar only | also its ⋮ |
| Present's facts | one "In V3" list with New marks | "What changed" + "Everything in V3" |
| X-Ray intro | first run only, else line + How it works | until Dismiss, then line + How it works |
| Recent Delete | ⋮ › Delete | trash at rest + ⋮ › Delete |
| X-Ray quote link | the Yours tile's help (number, job in tooltip) | the eyebrow (number · job) |
| Footnote / evidence / sources | behind How we counted / Why / Sources | in view |
| Say it as a question | the head's one toggle | each point's own + the head's toggle |
| Navigator record / note | the card's ⋮ (`navigator-record`, `navigator-note-add` on its rows) | on the card (handles back) + the ⋮ rows |
| Rules search | the kind chips' row | the "Rules for …" bar |
| Planner examples / templates | the picker's tabs (My templates its own tab) | New ▾ › From an example… + the Furnished examples tab; My templates above the flats |
| Planner whose | the title's tooltip | a chip by the title |
| Floor plan removal | the card's ⋮ only | "Take it away" + the ⋮ |
| Finishes rooms in 3D/Walk | the stage strip only | the panel's chips (swatches) + the stage strip |
| Floorplan prototype note | header info glyph (`fp3d-prototype-hint`) | the line under the drop box (`fp3d-prototype-hint`) |

New handles (none removed): `viz-intro-card`, `viz-kind-chip`, `viz-surfaces-missed`, `viz-present-everything`, `xray-eyebrow`, `xray-evidence`,
`xray-legend`, `xray-head-count`, `xray-recent-delete`, `navigator-agency`, `navigator-rules-title`, `planner-underlay-take-away`.

**Also applied — RS3's request (R-134's Navigator half):** Rules by home's card tables carry their "Rule" head again (`ItemHead label="Rule" actions={false}`
as the first child of each `compliance.table`, as at `83d7c1f8:navigator.tsx:192-193`), and the Navigator's ghost draws the head row in each table —
the project's matching "Item" head is RS3's. tsc · eslint clean after it.

## 3 · The touch fix

RS1's. In my area the restore takes three `InfoTip` glyphs off (Marketplace, Market Insights, Floorplan to 3D) — their words are lines on the page
again, readable under a finger with no tooltip. The planner's and the Visualizer's whose / kind are chips again (not only tooltips).

## 4 · The guard

```
snapshot: 173 pages · 1068 server actions called · 3922 control handles · 120 keys
✓ pages: none gone
✓ server actions a screen calls: none gone
✗ control handles (data-testid · data-kb): 1 gone
    testid:library-meta  (the close-out round's removal, REG-3438 — the allowed exception)
✓ keyboard shortcuts: none gone
  new handles: 160
```
`npx tsc --noEmit -p .` clean · `npx eslint` on every RS6 folder clean · `npm run design:lint`: "nothing new breaks a house rule".

## 5 · Probes

One production build (`DATABASE_URL=file:$RL/restore/RS6/build.db`, through the limiter), `run.cjs` on :3562 with the CRON / WhatsApp secrets on
the command (`$RL/restore/RS6/run/summary.txt`, each lane's log in `run/lanes/<id>/probe.log`). The Rule head (RS3's request) went in after the build;
no probe reads it.

**The area's registered probes, and the registered ones my restore reached — 24 probes, all green:**

| Probe | Result | Restated (marked `(the restore 2026-10-31, a deliberate change)`) |
|---|---|---|
| viz-studio | 37 / 37 | R-339: "Makes 1 version · Fast" read at rest under Generate, its toggle reads Change (the calm build's tune-button clicks went) |
| viz-client | 30 / 30 | — |
| viz-sheets | 14 / 14 | — |
| rooms-menu | 10 / 10 | — |
| xr-r1 | **34 / 34** (33 / 34 first: my new Impact check compared "Impact: high" against the chip's capitals — made case-blind, rerun) | R-353: the footnote read in view (no How we counted press; whole dollars kept); R-354: the evidence in view, the sentence locator the reference's; R-355: a point's own "Say it as a question" switches that point alone (and it goes out as the question); R-357: Sources read in view. **New checks:** the eyebrow and its quote link (R-352), "Yours (…)" (R-352), the header's "n items compared" (R-360), every risk brand's Impact (R-356), the legend (R-358) |
| xr-r2 | 31 / 31 | — |
| xr-r3 | 28 / 28 | — |
| xr-r4 | 33 / 33 | R-350: a Recent row's Delete is its trash again (refused for Sarah, allowed for an Owner) — the ⋮'s Delete row kept as a second check; the close-out round's soft-delete steps untouched |
| fp3d | 98 / 98 | R-378: the line under the drop box (was the header glyph's tooltip); R-379: "Sample · HDB 4-Room — its views were made ahead" |
| pm2-s35 | 137 / 137 | — |
| rwd-w5 | 74 / 74 | — |
| rwd-a | 106 / 106 | — |
| ux-p5 | 59 / 59 | — |
| ux-p7 | 89 / 89 | R-345: the fresh version's ⋯ leads with Share with the client… and has Download (the reference's rule) |
| thumbs-rest | 17 / 17 | — |
| pm2-s46b | 88 / 88 | R-340: "Project · P-2026-001" in the editor's chip (`viz-kind-chip`); R-337: under Kind: Projects the card carries the number, under All "Project · P-2026-001" (the reference's lines) |
| pm-h | 50 / 50 | R-363: "+ Add a note" pressed on the card again; a Designer has neither it nor a ⋮ |
| dane-p4 | 43 / 43 | R-359: "the left status bar stays" (3px), the reference's rule |
| sw-r3 | 13 / 13 | — |
| cr-r3 | 40 / 40 | R-339: the price line read at rest, then Change opens the switches |
| ghosts-same | 76 / 76 | — (every restored page's ghost drawn on its own classes) |
| ghosts-same-390 | 76 / 76 | — |
| first-run-full | 6 / 6 | — |
| first-run-empty | 89 / 89 | — (the Visualizer's welcome on a first run; the card back after) |

**My area's unregistered probes** (restated, run by hand through a copy of `run.cjs` with them configured — `$RL/restore/RS6/run-extra-rs6.cjs`,
results in `run2/summary.txt` · `run2/lanes/`):

| Probe | Result | Restated |
|---|---|---|
| pm2-s24 | **132 / 132** | R-318 · R-319 the views' chips and the categories' rail with counts; R-320 Featured on the card; R-321 the first deal's words over the photo; the Kitchen · All · Deals presses on the chips; R-331 "as its vendor" / "joins your vendors too"; the 390 bar holds the views. W-094 / W-204 / C-122 lines kept |
| pm2-s25 | **98 / 98** | the reference's file with today's sentence-case labels (W-111): the category chips with counts (R-332), "· Sample" eyebrows (R-333), the source line (R-334), the article's title in its header (R-335) |
| pm2-s21 | **41 / 41** | R-354 · R-355: no Why presses; the point's own "Say it as a question" |
| pm2-s28 | 74 passed · 1 stopped — **not mine**: the harness stats `…/restore/RS6/public/planner/demo/floor-plan-photo-waterway-sunrise.jpg` (the lane copy's `__dirname` climb, the same harness gap B6 met in pm-h); every check before it passed, my R-374 line included | R-374: "Farah Ahmad · Lead" read in the top bar (the chip), not a tooltip |
| pm-j | **52 / 52** on the rerun (its first run stopped at 3 / 4 — **not mine**: View ▾'s "Isometric" is "3D at an angle" since the calm build, W-532, and this unregistered probe was never restated; restated, both words accepted, so it reaches my lines) | R-368: New ▾ › From an example…; R-369: My templates above the flats (no tab press) |
| pj-gap-i | 45 passed · 1 stopped — **not mine**: the New project dialog's "Assign member" field (Projects, B3 / RS3's area) timed out before the Navigator section | R-362: "Record in Company › Profile" on the card (`navigator-record`) — not reached in this run |

Clock / date: none of these failed on a day or an hour.

## 6 · Requests

None. (R-373 was RS4b's own row in `library-gallery.tsx`; RS3's request to me is applied above.)

## 7 · ▲ For Vicky

1. **The two intros once dismissed.** The AI Visualizer's card (R-336) and Quote X-Ray's box (R-348) show on every visit until Dismiss again; once
   dismissed, the calm build's one line + How it works stays in their place (at the reference nothing stood there). Kept so the steps are still one
   press away and nothing today is lost; say if dismissed should mean nothing again.
2. **Second doors kept beside the restored originals:** Recent's trash and its ⋮ › Delete (R-350); the Navigator card's Record in Company › Profile and
   + Add a note and the card's ⋮ rows (R-362 · R-363); the floor plan's "Take it away" and its ⋮ › Remove floor plan (R-377); Finishes' room chips and
   the stage's room strip that also picks the room (R-376).
3. **X-Ray's points (R-355)**: each point has its own "Say it as a question" again, and the card head's one toggle stays (it turns them all).
4. **Problems the calm build had fixed come back with their rows:** a long layout or design name is cut by its chip again at a desk (R-340 · R-374);
   a design card's rooms · edited line is cut on a phone's narrow card (R-338); a featured brand's deal steps aside on a phone and a long deal's words
   are cut in the ribbon (R-321); the brand cards show the demo's drawn monograms (R-326, stand-ins for real logos); the deal dialog says its dates as a
   chip and a line (R-330); the "Rules for an HDB flat" head repeats the picked chip (R-366).
5. **Words inside restored sentences that follow today's renames:** the X-Ray legend says "no price" (the Status chip's and the cells' one name since
   W-256, not "no price given"); the Visualizer's "Missed one?" and the intro card's step 2 say click on a desk and tap under a finger (6-35); the
   Add to Price book subtitle says "the Price book" (C-122); the X-Ray footnote is in whole dollars (T-11); the Insights categories are sentence case.
6. **The X-Ray intro box's words are today's** (R-348): its title "Compare a quote with another studio's, item by item." and no note inside it —
   "Always check the numbers…" stays beside Compare, where the calm build moved it.
