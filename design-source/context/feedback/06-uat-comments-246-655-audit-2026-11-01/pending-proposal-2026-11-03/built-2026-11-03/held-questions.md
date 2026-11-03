# The pending calls build: questions held to the end (2026-11-03)

Vicky answered all 98 cards "As recommended"; the 58 Build cards were built by seven lanes (`brief.md`). Where a card left a detail open, the
lane built its recommended answer and kept it reversible, and listed the question here (his rule: every question waits for one list at the end).
Each is "keep as built" unless he says otherwise. The lanes' own words, from each `outcome-<lane>.md` §2:

## QE · Quotes: the Items table and the editor

1. **c06 — Create ▾ on a locked quote.** The text says "adders … go"; the drawing keeps Create ▾. Built as drawn, every row waiting with the rule under it
   (refused in the row). *Recommend:* drop Create ▾ on a Confirmed / Signed quote (all its rows add lines) — one line to change.
2. **p1-c13 — taking the rounding off later.** The card names only Undo. Built: a small ✕ on the Rounding line (the named discounts' own remove), with Undo.
   *Recommend:* keep it — without it, a rounding can only go via Undo right away.
3. **c06 — Issued by on a locked quote.** The card lists lines, Terms, Notes and discounts; the totals card's Issued by also carries the GST switch, so it
   rests with the rest. *Recommend:* keep it resting (who issued it is on the agreed paper).
4. **c06 — section folds.** A fold still saves on a locked quote (it is the table's view, stored on the line). *Recommend:* keep.
5. **v1-contractor — duplicate vendor names in the demo** (above). *Recommend:* the demo's "Wood Craft Carpentry" either goes or `nameKey` stops reading
   "Pte Ltd" names as the same as a bare one — PX's call.
6. **p1-c1 — Export Items' Discount (%) column** gives a S$ discount as the share it takes (2 decimals) so a re-imported sheet gives the same total; the
   exact S$ is not in the sheet. *Recommend:* QA's c27 adds a "Discount (S$)" column if the studios want it.
7. **p1-c1 — revision marks.** A revision's "changed" mark (`lib/quotes/diff.ts`, `lib/quotes/editor.ts` `Diffable`) compares a line's discount %; a S$
   discount that changes alone moves the line's total, which the mark already reads. *Recommend:* add `discountMode` · `discountMinor` to `Diffable` in
   the next Quotes round if the studios ask.

## QP · Quotes: the print, templates and the brand kit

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

## QA · Quotes: approval, client links, downloads, Excel and the Price book

1. **p1-c5 — the studio's own browser skips the code.** Built: a browser that has opened a studio page (the rule "Viewed" already reads) opens the
   quote link straight away, so a member checking a link isn't asked. Reading 2: ask everyone, so the studio sees exactly what the client sees
   (a demo in the same browser would then need any six digits). Recommendation: keep the skip; a private window shows the client's view.
2. **p1-c5 — the chat's link card while a code is asked** carries only "Quote OM-10007" (no title, no client name), as the page carries nothing
   before its code. Reading 2: keep the title and client in the preview (the chat is the client's). Recommendation: keep it quiet.
3. **p1-c5 — how long a code lasts:** 30 days per browser per quote (the portal's session length). Recommendation: keep.
4. **c26 — a Draft's words name the person its route would send it to** (a Designer's manager, the one other member on the lead); with the studio's
   approvers or a pick still to make: "Waits for approval — it opens once it’s approved". Recommendation: keep.
5. **c27 — quantities on a quote's sheet show two decimals** (the card's "money and quantities … two decimals": 1 shows 1.00). Reading 2: whole
   quantities without decimals. Recommendation: as the card says (two decimals).
6. **c27 — the two-grade totals** are three rows per grade ("Subtotal · E1 board", "GST 9% · E1 board", "Total · E1 board", then E0).
   Recommendation: keep (a grade's GST and subtotal differ too).
7. **p1-c8 — "More details" is the house fold's text button** (the dialog's own How the Price book works piece, secondary tone); the drawing shows
   it in ink. Recommendation: keep the house piece.
8. **p1-c8 — the sub-section rule** applies when the line goes into its trade's section (the Price book modal, a section's foot); a pick at a
   place (a row's +) lands where asked. Recommendation: keep.

## PX · Projects, money and contracts

1. **c33 · Send together**: the bundle's own dialog (`components/contracts/send-bundle-dialog.tsx`) doesn't say the number changed yet.
   Recommendation: the same line there, reading the first document's recipient vs the lead. Built: not touched (a separate dialog the card
   doesn't name).
2. **c10 · the timeline's name column held upright**: kept at the sideways timeline's 360 (≈ 140 px of chart at 768). Option: open it at the
   resizer's 180 while upright (≈ 320 px of chart, names cut sooner — W3-04 tried 240–300). Recommendation: keep 360 (names whole), as built.
3. **c28 · the client's ghosts**: `/invoice/<token>` and the portal's invoice loaders still draw the standard paper's ghost for a studio on the
   accounting layout (their loaders can't read the choice before the page). Recommendation: leave it (a quarter-second ghost), or read the
   paper's layout in the loader if he wants it exact.
4. **c28 · the capitals switch's words**: drawn nowhere on the card's picture; built as "The company details in capitals · the name,
   address and numbers on the right; the email stays as written". Recommendation: keep.
5. **c01b · Remind on an invoice with a payment to confirm**: unchanged order — Confirm wins over Remind on such a row (as before).

## SX · The shell, Settings, Company and the website

1. **c02-r16** — the card: "slides back whole when the pointer comes near (the 120 px it already watches)". The 120 px zone covers the very ⋮ /
   count under its resting corner, so reaching for them would pull the button back over them. Built: "near" = the pointer on the button's own
   strip (8 round). Recommend keeping it.
2. **c02-r73** — the chip's sentence for the meeting: the card's copy names only the studio's half; the drawn card shows "Listening isn’t
   connected in this prototype — the words come from what you type or paste." Built the drawn sentence. Alternative: the bare "Listening isn’t
   connected in this prototype."
3. **c02-r05** — which rows are "project to-dos": built by the heading's own list (set-up · starts · a schedule to share · a weekly update · a
   contractor to book · compliance), which gives exactly the card's eleven on the demo; a hold's Resume and waiting / late milestones stay among
   the decisions. "Show less" (the house word, Team workload's) folds them back — invented here.
4. **c02-rs6 (d)** — the card says "Ends in 3 days" in yellow "in the last week"; today yellow means the last three days (`endsSoon`, shared with
   the brand card's words). Kept three. Recommend leaving it, or widen both to seven together.
5. **c02-pages** — "an area holding a change opens too": built as a channel off the house defaults (events) and a message off the house draft
   (wording). "Close all" is Open all's other face — invented.
6. **p1-a5** — Reactivate and a role change into a seat-taking role (from Accounting / Marketing) also make a seat-taker but are not refused
   (1.0's spec lists additions and invitation sends only). Recommend refusing both in the same words.
7. **c35** — the consent can't be seen or withdrawn in 2.0 yet (PDPA asks for a way to withdraw). Recommend a line on Your profile › Your
   notifications. Only the Owner is asked (members added later aren't) — as 1.0.
8. **c04** found on the way (not built): the About card's year helper "Shown as ‘Est. 2012’" under 2014 reads like a wrong year — show the typed
   year?
9. **p1-a5** — Qanvast Ops › Hangouts › Invite someone new is refused by the server's seat rule (said in its snackbar) but its dialog doesn't
   show the seat line or rest its Invite beforehand. Recommend the same line and rest there (one shared piece with Add member).
10. **c02-rs6 (c)** — on a phone a Featured brand's card shows no deal ribbon (as before) and a non-Featured one's deal can exceed two lines in
    the narrow ribbon ("S$0.50 off every sqft above 800…"). Built to the card's two lines; recommend leaving it.

## LD · Leads, Activity, the demo's past record and the furniture

1. **c21 — 2 Won instead of the sketch's 4.** The card's proposal says "about 20 … a Won lead with its project"; its drawing's caption says "16
   lost, 4 won". Every won lead needs a whole project trail (REG-343: contract, project, invoices, payments, receipts, commission, completion),
   so I built the fewest that give every figure the card drew: 2 won (both Landed — Terrace, so Rahul's sweet spot shows) + 17 lost.
   *Recommendation: keep 2.* Readings: (a) 2 won, as built — the figures are exactly the drawn 2.3× / 3.1×; (b) 4 won — two more completed
   projects and their money (the figures move).
2. **c24-8 — Lighting and Outdoor as their own groups** (built) or inside Decor (the card offered both). *Recommendation: their own groups* —
   27 lights and 11 outdoor pieces would bury Decor's 90; the chips wrap fine on a phone.
3. **v1-blank-task — the touch tablet's docked row at rest** still reads "Add a task…" (its invitation) and switches to "Follow up" once in use.
   *Recommendation: keep.* The card drew the desk row and the phone sheet only.
4. **c21 — numbers given out of their date order.** The past projects, invoices and receipts take the next numbers (P-2026-006/007,
   INV-2026-011…014, RCT-2026-011…014) though they are dated March–July, before the demo's own P-2026-001 (August). Renumbering the demo's
   records would change what it shows today. *Recommendation: accept* (only seen by sorting by number and date side by side).
5. **c14 — a phone held sideways.** Built as the project does (no strip on a sideways phone either, the ⋮ carries Create); the card names only
   the touch tablet. *Recommendation: keep — one rule for both record pages.*

## RO · A studio's own roles

1. **The studio's rules and its team rest** (Change the studio's settings · members and roles · a member's details and PayNow · the lead set-up ·
   the studio's compliance · the Qanvast listing · the clients' automatic messages · the About page). Read: the drawing shows boxes on the Studio
   rows, but the card names Owner-only rules as resting, and these pages are gated as one page (`canManage`, Company › Profile's `canRun`) — a box
   here would need each page to split its flag, and a Designer given "settings" could switch approvals off for everyone. Built: resting, "The
   studio's rules and its team stay with Owners and Admins." **Recommendation: keep them resting.**
2. **The project-team rows rest** (31 rows that follow who works on the project — change, schedule, choices, VO, hold, client, floor plan, tickets,
   messages, compliance, 3D layout, contractors, posting an update, handover, POs, bills, expenses, invoices, commission asks, portal access, a
   project's money and costs). Their gate is one shared check (`mayChangeProject` / `worksOn`) at ~80 call sites in Projects' and Finance's actions,
   which PX is changing this round. Built: resting, "Follows who works on the project." **Recommendation: route them after this round lands** — the
   check takes its row's key (`allows(viewer, key, worksOn(...))`) at each call site; then they become boxes.
3. **Client payments' three rows rest** (record · confirm · reverse) — PX's c01b reworks those verbs this round. **Recommendation: route after it
   lands.**
4. **Rows whose screen flag is the books' role, not the row**, rest with "The app's own rule decides this one": Pay commission · credit notes ·
   Xero · See commission · Workload / Reports › Projects · project capacity · AI usage. **Recommendation: route when a studio asks.**
5. **A "Submits for approval" box** reads unticked; ticking it lets the role do it without approval. There is no box for "can't even ask".
   **Recommendation: keep** (the ask is the studio's approval rule, set where the approval is).
6. **Exceptions are an Owner's**, as the editor is (Admins see them, greyed with the reason). **Recommendation: keep.**
7. **A studio role's name** shows on Company › Members, in the table and its counts; elsewhere (View as, pickers, a public profile, the Who sees
   costs card's counts) the built-in role it stands on shows. Cost sight follows that built-in role's switch (the card keeps that card as it is).
   **Recommendation: keep for now**; name studio roles in View as later if studios use them.
8. **Role changes leave no Activity line or bell row** (none in 1.0's matrix either; the rows carry who changed them and when).
   **Recommendation: none.**

## The landing (orchestrator)

- **QP's optional R5 — not built:** on the client's phone reading cards a S$0 line still reads "1 Lot × S$0.00 · S$0.00" whatever the template's *A line that costs nothing prints* says (the print follows it since card c34). QP recommends the cards follow it too (its question 4); it needs the zero choice carried on `ReadingLine`. Recommendation: build it in the next Quotes round.
- **LD's optional request 4 — not built:** the milestone panel's "New task" field could take the "Follow up" placeholder and an empty Add, as every other task add now does.
