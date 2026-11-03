# The pending items, drawn before building (2026-11-03)


**Built 2026-11-03.** He answered all 98 cards "As recommended"; the 58 Build cards are built (REG-4730…4930, migration `0123_pending_calls`, repair R198). The build's brief, each lane's outcome and register rows, and the one list of questions held to the end are in `built-2026-11-03/` (`held-questions.md`).
Vicky's ask (2026-11-03): "give me a detailed report with your recommendations and visual proposals for each item before building it … make sure this time we are building every line item and the parity from 1.0 to 2.0 that has been newly built in 1.0." Nothing here is built until he answers.

- **The review page:** https://claude.ai/artifact/Ckp9xPeWAJbmxxQkYRNorP — his answers save in its db collection `picks` (one document per card id: `choice` = `rec` · `diff` · `later`, `note`, `at`). The local copy `pending-calls.html` opens from this folder (pictures in `img/`); answers there stay in that browser and *Copy my answers* gives them as text.
- **The cards:** `items/<id>.json` (what 1.0 does · today · the proposal · recommendation · why · other ways · never lost · size · data · reverses · new words · pictures). Read a card before building its item.
- **The ledgers:** `ledger/v1-ledger.json` + `v1-summary.md` (every 1.0 job since 15 Oct, 119 rows, each checked against today's code: Built 66 · Excluded 20 · Gap 12 · Built in another form 12 · Decided 7 · Studio data/setup 2) and `ledger/p1-ledger.json` + `p1-summary.md` (Yash's round-6 P-1 left-out list, 77 rows: Already in 2.0 25 · Stays out 21 · Developers' 14 · Give it a home 11 · Platform 6).
- **How it was made:** `brief.md` (the lanes' contract); seven lanes (Q1 · Q2 · P · S · L drew cards on a production build of main = Cut 2 + REG-4720/4721, each on its own scratch DB; V1 checked every 1.0 commit since 15 Oct — 189, none unaccounted for; V2 re-judged the P-1 list); `assemble.mjs` + `page.tpl.html` + `sections.json` rebuild the page from the cards.

**98 cards:** Build 58 · Keep as is 26 · Developers' 13 · Hold 1.

## From the restore of 31 October · calls 1–6

- `c01a` (call 1a) **Confirming a client's payment is one press, with Undo** — Keep as is
- `c01b` (call 1b) **Client payments' Send · Confirm · Remind only for who may do them** — Build · changed after looking
- `c01c` (call 1c) **Mark as sent: one press, the snackbar offers Move to Quote Sent** — Keep as is
- `c01d` (call 1d) **On a phone, the note composer waits at the foot of Notes & logs** — Keep as is
- `c02-r182` (call 2) **The Items sum row adds quantities only when they share a unit** — Build
- `c02-r175` (call 2) **Discount and GST stay on; their default values read in grey** — Build
- `c02-r178` (call 2) **A line's ⋮ in named groups, with every row still there** — Build
- `c02-r197` (call 2) **The follow-up add stays on signed quotes, in grey, and says why** — Build
- `c02-r200` (call 2) **New quote's template tiles show each payment split again** — Build
- `c02-r203` (call 2) **The view-only link: one badge, and "View only" in the card** — Build
- `c02-r225` (call 2) **An empty details row leaves the client's paper again** — Build
- `c02-r41` (call 2) **One filled button on a lead's Overview with no quote yet** — Build · changed after looking
- `c02-r114` (call 2) **Needs your attention says each late milestone once** — Build
- `c02-r16` (call 2) **The Maison AI button no longer sits on a row's ⋮ or a count at a desk** — Build
- `c02-r05` (call 2) **See all on the Dashboard gathers the projects' standing to-dos at its end** — Build · changed after looking
- `c02-r08` (call 2) **Team workload's key explains the bar instead of repeating its rows** — Build
- `c02-rs6` (call 2) **Five small cut-offs and repeats in the tools, each fixed in place** — Build
- `c02-r73` (call 2) **The prototype's notes sit in a Demo chip, not in the studio's lines** — Build
- `c02-r76` (call 2) **A held meeting's two Saves read as the same press** — Build
- `c02-pages` (call 2) **Studio notifications and Roles & access fold by area** — Build · changed after looking
- `c03` (call 3) **One switch, one name: "Open to new leads" on Your profile too** — Build
- `c04` (call 4) **Company › Profile's header button reads "Save changes" again** — Build · changed after looking
- `c05` (call 5) **A second door in ⋮ stays beside each restored button** — Keep as is
- `c06` (call 6) **A signed or confirmed quote's lines and terms stay as agreed** — Build

## Leads and quotes on the move · calls 7–9

- `c07` (call 7) **Undo after Approve all clean in Review imported leads** — Keep as is
- `c08` (call 8) **A dialog's subtitle reads at 14 on a phone** — Build
- `c09` (call 9) **The phone Preview's Send ▾ stays in the foot, not the top bar** — Keep as is

## Projects and the whole-app audit · calls 10–16

- `c10` (call 10) **A way to the timeline on an upright tablet's Schedule** — Build
- `c11` (call 11) **Activity: the day's date on the left, over the times** — Build
- `c12` (call 12) **One Notes icon for contact logs in Activity** — Keep as is
- `c13` (call 13) **Activity: day markers 40 tall instead of 48** — Build
- `c14` (call 14) **A lead's Create links in ⋮ on a touch tablet** — Build
- `c15` (call 15) **The Projects listing on an upright tablet stays a table** — Keep as is
- `c16` (call 16) **On an Android phone the page fits above the keyboard** — Build · changed after looking

## Smaller ones · calls 17–24

- `c17` (call 17) **Questions on the website's module pages** — Keep as is · changed after looking
- `c18` (call 18) **A studio-wide switch: everyone gets a daily summary** — Keep as is
- `c19` (call 19) **An upgrade offer after five minutes of active use (1.0's T1)** — Keep as is
- `c20` (call 20) **One not-found page for the app, in each record's own words** — Keep as is
- `c21` (call 21) **A past record in the demo, so the AI brief can quote real figures** — Build
- `c22` (call 22) **A place on the Met step (on site or showroom)** — Keep as is · changed after looking
- `c23` (call 23) **The Visualizer's sample look pictures at quality 80** — Build · changed after looking
- `c24-1` (call 24 #1) **1.0's revision rows become one quote with its earlier versions kept** — Developers'
- `c24-2` (call 24 #2) **1.0's quote preview links open 2.0's view-only quote** — Developers'
- `c24-4` (call 24) **A 1.0 member tagged only "accounting" becomes Accounting** — Build
- `c24-8` (call 24) **1.0's furniture library in the 3D Space Planner** — Build · changed after looking

## 1.0 since 15 October: what 2.0 lacks · calls 25–35

- `c25` (call 25) **Their manager approves each designer's quotes** — Build
- `c26` (call 26) **Hold Download PDF and print until a quote is approved** — Build
- `c27` (call 27) **Excel exports that open as real numbers, with a proper header** — Build
- `c28` (call 28) **A tax invoice laid out like the studio's accounting package** — Build · changed after looking
- `c29` (call 29) **A kanban column shows 50 leads, then Show more** — Developers'
- `c30` (call 30) **A trade's note takes bold, lists and kit colours** — Build
- `c31` (call 31) **Save as template keeps what your client sees on the quote** — Build
- `c32` (call 32) **Bold the spec words in descriptions: a template option, off** — Build · changed after looking
- `c33` (call 33) **Say when the client's number changed after the contract was made** — Build
- `c34` (call 34) **A S$0 line's unit price follows "A line that costs nothing prints"** — Build
- `c35` (call 35) **Sign-up asks "send me news", unticked** — Build

## 1.0 since 15 October: done another way, decided, or left to the developers

- `v1-hex` **Your own colours in the brand kit, not a free hex on each line** — Build · changed after looking
- `v1-section-word` **A section's printed word: 2.0 takes its lines out, 1.0 keeps them** — Keep as is
- `v1-zero-qty` **Clearing a Qty cell: keep Urban Home's zero, not 1.0's no-change** — Keep as is
- `v1-units-count` **1.0's units with a count in them, cleaned in the data port** — Developers'
- `v1-desc-text` **1.0 descriptions that repeat the name or hold an OPTION line** — Developers'
- `v1-template-ask` **Ask before a template change reaches the lead's other quotes** — Keep as is
- `v1-drafts-follow` **Unsent drafts take the studio's newest template** — Keep as is · changed after looking
- `v1-frozen-pdf` **The client signs exactly the PDF they were sent** — Developers'
- `v1-deactivated-trade` **A removed trade that still holds items stays findable** — Keep as is
- `v1-add-contractor` **Add a contractor from Workload › Contractors** — Build
- `v1-contractor-per-category` **One contractor for a whole trade on the quote** — Build · changed after looking
- `v1-invoice-entity` **An invoice shows the quote's issuing entity** — Keep as is
- `v1-blank-task` **A task added with no name is saved as "Follow up"** — Build
- `v1-recent-90` **Old untouched leads out of the way (1.0's last-90-days view)** — Keep as is
- `v1-counters-clear` **Rail counts clear when the work is done, not when the tab is opened** — Keep as is · changed after looking
- `v1-whitelabel-plan` **A deployment switch hides plans and AI credits for a studio billed outside** — Developers' · changed after looking

## Lines the line-by-line check found

- `v1x-part-cents` **A part priced below a cent: the line matches the studio's sheet** — Build
- `v1x-book-cost` **See an item's cost when picking from the Price book** — Build
- `v1x-pay-mark` **Print a stage's % only where its words don't already say it** — Build · changed after looking
- `v1x-date-zero` **Dates with a two-digit day: "08 March 2026"** — Build
- `v1x-name-spaces` **Keep the spaces typed into an item's name on the print** — Build

## What PLG users have that 2.0 left out on purpose

- `p1-a5` **Add member is refused once every seat on the plan is used** — Build
- `p1-b1` **A studio’s own roles, and one member’s exceptions** — Build
- `p1-c1` **A discount on one line in S$, as well as %** — Build
- `p1-c2` **More than one backup approver** — Build
- `p1-c5` **A code before the client’s quote link opens** — Build
- `p1-c7` **A fixed fee first in a payment schedule template** — Build
- `p1-c8` **SKU, sub-category and a private note on a Price book item** — Build
- `p1-c13` **Round the grand total, printed as its own line** — Build
- `p1-d7` **Show the critical path on the schedule’s timeline** — Build
- `p1-x-sentlock` **A quote with the client: Yash’s lock at Sent, or card c06** — Keep as is
- `p1-x-upgrade-modal` **The Free plan’s upgrade offer: a bell row, not a pop-up** — Keep as is
- `p1-x-telemetry` **Studio health stays counted from the studio’s own records** — Keep as is · changed after looking
- `p1-x-client-todos` **To-dos the studio gives the client** — Keep as is
- `p1-x-stages` **PLG studios’ own lead stages, mapped onto the seven** — Developers' · changed after looking
- `p1-x-cookies` **The Cookie Policy must say what PLG’s site really sets** — Developers'
- `p1-x-countries` **Studios outside Singapore: other countries, currencies, languages** — Hold · changed after looking
- `p1-q1` **“Not opened yet” (Unseen) on PLG** — Developers'
- `p1-q2` **The untouched-lead delay on PLG** — Developers'
- `p1-q3` **How ownership passes, on PLG** — Developers'
- `p1-q4` **Contracts already numbered “…2” on PLG** — Developers'
- `p1-copy` **The port’s own words (copy-for-vicky.md) against 2.0’s** — Keep as is

