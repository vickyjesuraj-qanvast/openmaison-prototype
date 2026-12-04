# Delivery — Projects, a project's page, the client portal, the design apps — a calmer, smoother experience

Lane PRJ · 3 Dec 2026 · main @ 717c2536 on the audit's scratch copy. Each move keeps 1.0's features and the house rules: nothing is lost, there is
one filled button, the screen is calm at rest, and each thing has one door. Finding ids refer to `findings/PRJ.json`.

## 1. One story for money (Schedule, Payments, Overview and the portal read one helper)
- **Problem:** the Schedule says "30% due 7 Nov" in red for an invoice Payments calls "Ready to send — due 7 days after it's sent". The same
  funding fact reads S$4,066.74 on one tab and S$ 4,067 on the next, and the portal quotes S$81,355.42 where the studio says S$ 81,355.
- **Proposal:** one `paymentWords(invoice, now)` in `lib/projects/money.ts` gives every surface its state words and tone.
  - Draft or ready: "ready to send" (yellow, the studio's to do).
  - Sent: "due 8 Dec, in 5 days".
  - Past due: "overdue since 7 Nov" (red).
  - Every row, tile, Needs line, Activity line and portal tile prints `moneyCard`. Papers keep cents.
- **Removes:** money2 on rows, the amber due ink, the green "Ready to send", the HEALTHY-and-funding mix in the Profit tile.
- **Closes:** PRJ-01, 04, 16, 17, 18, 22, 32.

## 2. Approvals you can't miss (ask c)
- **Problem:** an approval appears as a yellow tag, a text verb folded under "Show n more", a grey banner, a filled header button and a Gantt
  note. On the Schedule, one request for more time is said four times.
- **Proposal:** every Needs card leads with **Approvals · n**. That group never folds. Each row carries the yellow "Needs your approval" tag,
  the Approve / Say no verbs and who asked. Where the card isn't drawn, the header's filled step is the one door; the grey banner goes. The Gantt row
  says "Asks 7 more days (to 19 Dec)", and "+15 days vs plan" moves to its tooltip. A viewer who can't approve reads "Waiting on Dane (Owner)".
- **Removes:** the schedule banner, the duplicate header button on tabs that don't draw the request, and the "+15 / 7" puzzle.
- **Closes:** PRJ-05, 06.

## 3. Say it once: the record's first screen
- **Problem:** the Overview gives the stage three times and the phone number twice. On hold, the Maison AI brief repeats the Needs row word
  for word.
- **Proposal:**
  - The Stage pill and the Progress card keep the stage; Project info drops its Stage row.
  - The number lives in the identity block: the door, with copy and WhatsApp. The header chip is dropped on the Overview.
  - When a Needs row says it, the brief speaks only to the next step.
  - Trigger words go into the past tense ("Hacking & demolition began 7 Nov").
- **Removes:** about 4 repeated facts per project on the first screen.
- **Closes:** PRJ-03, 13, 14, 32.
- **Changes the mock** (Overview info column at ≥1025).

## 4. The phone card and the sideways phone, by the phone standard
- **Problem:**
  - A project card runs to five meta lines and states its stage twice.
  - A phone held sideways shows the tablet layout, so tiles fill the screen and no project is visible.
  - The portal held sideways cuts the studio's name and its rail.
- **Proposal:**
  - Card: name · stage in the head, then two meta lines (client and address · the next milestone or the first reason), the members and the verb
    on the foot. The number and the dates live inside the project.
  - At 844×390, Projects takes the phone's chip rail and cards, and the portal takes its dock with the studio's name whole.
  - Every input is 16px at every touch width.
  - The listing's view switch becomes "Table ▾" on a phone (REG-7817's pill).
- **Closes:** PRJ-10, 11, 12, 20, 30.

## 5. Sheets that follow the finger, and ends that read as ends (ask d)
- **Problem:** sheets draw a grabber but don't drag. Foot shadows stay at the end, because `useOverflow` defaults to `untilEnd=false`. End
  room varies from 0 to 150px.
- **Proposal:**
  - The house Sheet drags to dismiss from the grabber and head, using the `bottomSheet` tokens and honouring reduced motion.
  - `untilEnd` becomes the default for Dialog, Drawer and Sheet. Page feet (the project action bar, the portal dock) take the same end-aware
    shadow through `page-foot.ts`.
  - One end-room token (24px) for every scroller. The Maison AI button's tuck counts amounts and text, not only controls.
- **Closes:** PRJ-07, 08, 34. Fixed once in the house pieces, it reaches every lane.

## 6. Ghosts that are the page
- **Problem:** the phone Payments page jumps about 150px when it loads, and Urban Home's Open to-dos card collapses from about 780px to 210px.
- **Proposal:**
  - Draw the phone Needs bone in the phone's shape, with the verb on its own line.
  - Seed the Open to-dos bone from the record's layout seed.
  - Add a probe that compares the bone rectangles with the page's at 390 and 1440.
- **Closes:** PRJ-09.

## 7. A calm timeline
- **Problem:**
  - The today line runs over row text.
  - Unshared rows wear a violet wash, and the current row's ✓ rests in a purple square.
  - Workload's red dots and purple blocks have no key.
  - The phone's summary glues four facts together with dots.
- **Proposal:**
  - The today line lives in the bar lane, behind the bars.
  - An unshared milestone gets a small "Not shared" mark on its bar, not a row wash.
  - Row tools wait for hover or focus at a desk.
  - Workload gets the Timeline's one-line key, with neutral attention dots.
  - The phone summary becomes two lines: "Handover 4 Jan '27 · 15 days later" / "32 days to go · 3 of 7 done".
- **Closes:** PRJ-19, 21, 29, 33.
- **Changes the mock** (Schedule rows at ≥1025).

## 8. The client's portal: one conversation, one truth
- **Problem:**
  - The client's Home says "Electrical is under way · 2 of 7" while its own newest update says Carpentry fabrication is under way.
  - Messages sits under More, and its composer is in the flow.
  - Text drops to 12px and links shrink to 15px.
- **Proposal:**
  - The hero names its snapshot ("As shared on 19 Nov"), and the demo's snapshot is repaired to hold the schedule of its day (REG-343).
  - Messages takes Updates' place on the dock. Updates moves to More and keeps its dot.
  - The composer is pinned (`data-page-foot`, lifted over the keyboard by visualViewport).
  - First names in anything said to the client.
  - The ≤1024 type scale and 44 targets on Receipt, the invoice links and the floor-plan toggle.
- **Closes:** PRJ-02, 24, 25, 26, 27.

## 9. Design apps, spoken for a finger
- **Problem:** Floorplan to 3D asks a phone user to "Drop" a file, below the samples. The Visualizer opens on a purple marketing banner.
- **Proposal:**
  - On touch, Floorplan to 3D shows "Take a photo · Choose a file" under the heading, with the samples after.
  - The Visualizer's intro becomes a FoldText line on the surface tone, with a 44 dismiss.
- **Closes:** PRJ-28, 29.

## 10. One rule for closed doors
- **Problem:**
  - In Urban Home a Designer meets two behaviours. Client and Design redirect with a snackbar, while Payments appears in the strip only when
    entered by its address.
  - The project ⋮ explains a refusal in a native title.
- **Proposal:**
  - Every closed view lands on the role's tab with the house snackbar that says why.
  - Every refused ⋮ row says why on the row or on a tap (`REFUSED_KEY`).
  - Help lines are only for refusals.
- **Closes:** PRJ-23, 31.
