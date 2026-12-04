# The report's own words — the synthesis over the six lanes. Rendered by build.py.
# Every item with an id gets a Build / Later / Skip mark on the page.

AREAS = {
    'SH':   {'name': 'Shell & Dashboard', 'holds': 'Rail, phone chrome, bell, search, Maison AI, Dashboard, Apps, Reports, sign-in'},
    'LD':   {'name': 'Leads & To-dos', 'holds': 'Listing, a lead’s page, Move stage, To-dos, Meetings, Chat'},
    'DOC':  {'name': 'Quotes & Contracts', 'holds': 'Quotes, the editor, approvals, client pages, contracts, X-Ray, Price book'},
    'PRJ':  {'name': 'Projects & Portal', 'holds': 'Projects, a project’s page, the client portal, Visualizer, Floorplan 3D'},
    'ST':   {'name': 'Settings & Finance', 'holds': 'One Settings, Templates and their editors, Finance'},
    'CODE': {'name': 'Shared pieces', 'holds': 'The house code under every screen: scroll, motion, gestures, keyboard, layers'},
}

# ── The five asks (the team's four + the studio's) ─────────────────────────────────────────────────────────────────────────────────
ASKS = [
  {
    'id': 'ASK-A', 'tag': 'Team ask', 'title': 'Notifications: full height, in chip buckets',
    'today': [
      'A 400 × 640 box hangs from the bell (y 376–1016 at 1440). Below it the Dashboard shows through.',
      '45 rows in one stream, no filter. While anything is overdue the Due group jumps on top: Dane’s first approval he can answer is row 11.',
      'Approval rows wear the same grey glyph as history rows. Some answer in the row (Approve · Send back); a bill, a Price book item and a commission ask are plain links, though the Dashboard answers all of them.',
      'Nearly every row repeats “also by email and WhatsApp”. A phone held sideways gets the desk box: 374 px high, about 1½ rows visible.',
    ],
    'shots': ['SH/d-bell-open.jpg', 'SH/t-phoneSide-bell.jpg'],
    'recommend': [
      '<b>A full-height panel</b> beside the rail, 400 wide, 8 from the rail. Its head is 68 high with the 1px rule at y 75 — the same line as every page header. Mark all as read and a gear (notification settings) sit in the head; the foot goes.',
      '<b>One chip rail</b> under the head — the Search popover’s own chips, “Name · n”: <b>All · Waiting on you · Due · Mentions &amp; messages · Leads · Projects · Money</b>. A chip at 0 hides, except All and Waiting on you.',
      '<b>All</b> is the default, with the <b>Waiting on you</b> rows pinned in a band on top, so the first screen answers “what needs me” with no press. <b>Due</b> turns red while anything is overdue — that replaces today’s group reversal.',
      'Every approval answers in its row (Approve · Send back) and wears the “waits on you” mark (ask C). “Also by email and WhatsApp” becomes one line at the end of the list.',
      'An empty chip says one line and where things come from: “Nothing waits on you — approvals and asks land here.”',
      'Keys: focus lands on the chips, ←→ moves between chips, ↑↓ between rows, Esc returns to the bell.',
      'Phone: the same chips as one row under the sheet’s head; the sheet opens full height and drags down to close. Touch tablets get the full-height panel; a sideways phone gets the sheet.',
    ],
    'note': 'Revisits REG-731 (the 400 × 640 popover) — this changes the mock. Every row kind, Mark all as read, the settings door and every in-row answer stay.',
    'mock': 'bell',
    'closes': ['SH-01', 'SH-02', 'SH-03', 'SH-04', 'SH-05', 'SH-06', 'SH-07', 'SH-08', 'SH-09', 'SH-12', 'SH-13', 'DOC-05'],
  },
  {
    'id': 'ASK-B', 'tag': 'Team ask', 'title': 'Settings: search becomes an icon at the top right, under the header’s divider',
    'today': [
      'At 1440 the list’s head and the main header are already both 68 high, their titles on one line (y 30–54). But only the main header draws the 1 px rule at y 75 — it starts at x 308 and stops where the list begins.',
      'Where the list’s rule would run stands a full search field (216 × 36 at a desk, 176 × 44 on a touch tablet), its top edge at y 76. It pushes the first group down to y 120 (128 under a finger), and at 1025 × 800 the list scrolls inside itself with no sign of more.',
      '“/” never reaches it: on rows with no search of their own (Profile, Roles, Menu …) the key does nothing.',
    ],
    'shots': ['ST/b-before-desk-profile.jpg', 'ST/b-before-tablet-profile.jpg'],
    'recommend': [
      '<b>The head row</b> becomes the main header’s twin: 68 high, “Settings” stays at x 84, and a house <code>IconButton</code> (<code>search</code>, bare, 36, icon 20) sits at the right — x 260–296 at a desk — inside the house Tooltip “Search settings” with its “/” hint (none on touch). Under a finger it keeps the 44 hit area.',
      '<b>The divider:</b> the head draws the header’s own inside stroke, so <b>one 1 px rule runs at y 75 from x 68 to the window’s edge</b>, through both heads. Like the header (REG-331), the head takes elevation-1 only while the list under it is scrolled.',
      '<b>The search row goes.</b> The groups start 8 under the rule: 36 px back at a desk, 44 on a touch tablet, and the whole list nearly fits at 1025 × 800.',
      '<b>On press</b> the field grows from the icon across the head (the toolbars’ own <code>ToolbarSearch</code> fold, one additive prop <code>fold="always"</code>); “Settings” steps aside; the rule never moves. With reduced motion it simply appears.',
      '<b>While typing</b> nothing changes: live results grouped by row, ↑↓ to walk, Enter opens. Esc clears the words first, then folds back and returns focus to the icon; a blur with words keeps them. Nothing found keeps the house words: “Nothing matches ‘q’”.',
      '<b>Keys:</b> “/” opens it on every row without a search of its own; rows with their own search keep “/”. ⌘F stays the browser’s Find, and ⌘K still finds every setting.',
      '<b>Phone:</b> the list is a page of its own with no header beside it to match, so keep the 44 field as its first row — the top bar already holds a search glyph, and a second one 60 px below it would be two look-alike doors.',
      '<b>The ghost</b> draws the same head, so loading and the page stay identical.',
    ],
    'note': 'Settings is not a Figma mock (One Settings, 27 Nov), so no mock changes; a register line (user-directed) and two additive props.',
    'mock': 'settings',
    'closes': ['ST-09', 'ST-10', 'ST-29'],
  },
  {
    'id': 'ASK-C', 'tag': 'Team ask', 'title': '“Needs approval” you can’t miss',
    'today': [
      'The grey one people miss: a tiny grey all-caps “WAITING FOR APPROVAL” tag beside the version in the quote editor’s header, and a grey status pill beside it.',
      'One state, drawn at least six ways: a yellow 10 px tag on lists at 3.1 : 1 contrast; a light-purple bar under the editor’s tabs — the same purple as the Signed lock; purple link text in the Price book; grey “1 approval” text in the Settings list; a grey box in the contract’s Send dialog; a grey glyph in the bell.',
      'Order buries it: in the bell a quote approval sits under ten Due rows; on the Dashboard it is 7th of 9, behind See all, its title cut to “OM-10010 is waiting for …”. On a project, one request for more time is said four times, one of them a grey banner, and Money’s approvals fold under “Show n more”.',
      'On touch (≤ 1024) the approval bar isn’t drawn. The approver reads “request changes from ⁝.” and never sees the sender’s note.',
    ],
    'shots': ['DOC/dane-editor-waiting.jpg', 'DOC/dane-dashboard-approvals.jpg'],
    'recommend': [
      '<b>One house piece, <code>ApprovalMark</code></b>, in the house’s waiting tone (yellow) — never purple (that is the action, the place, what’s on) and never red (that is the studio’s own overdue). Two variants:',
      '<b>Waits on you</b> — a filled yellow tag with the approval glyph, text darkened to ≥ 4.5 : 1, reading “Waiting for you”, and <b>Approve</b> as the row’s verb. A count badge on the bell and on the Dashboard’s rail tile and phone dock; the bell’s Waiting on you chip; an “Approvals · n” group that leads every Needs card and never folds.',
      '<b>Waits on someone else</b> — the same tag, outlined: “Waiting for Dane”. No verb; ⋮ › Remind Dane.',
      'In a record, a yellow-tone bar replaces the purple one: the sender’s note quoted, Request changes (outlined) · Approve (the screen’s one filled button). On touch the same decision sits in the Next card with the house SavePair foot.',
      '<b>One order everywhere</b> — what holds up a client first (quotes, VOs, payment asks, countersigns), then money going out (POs, bills, expenses), then the studio’s house (templates, Price book, time asks); oldest first, its age shown (“waiting 3 days”).',
    ],
    'note': 'Keeps the tone map of R10-1 (yellow = waits on the studio). Revisits S46C: the /tasks line opens the Needs drawer in place instead of sending the Owner to the Dashboard.',
    'mock': 'approval',
    'closes': ['DOC-03', 'DOC-04', 'DOC-05', 'DOC-06', 'DOC-07', 'DOC-08', 'DOC-10', 'DOC-26', 'DOC-28', 'DOC-33', 'SH-03', 'LD-06', 'PRJ-05', 'PRJ-06', 'ST-02', 'ST-03', 'ST-04', 'ST-12'],
  },
  {
    'id': 'ASK-D', 'tag': 'Team ask', 'title': 'Scroll ends that read as ends',
    'today': [
      'A pinned foot keeps its shadow at the end of the scroll on 19 of 21 surfaces. The end-aware mode already exists (<code>useOverflow({ untilEnd })</code>) but is opt-in, and only the two Issues dialogs switch it on (REG-725).',
      'Feet pinned to the page — the confirm bar, the Preview foot, the signing bar, the phone dock — cast their shadow all the time, even resting at the page’s end.',
      'The room after the last item is set page by page in 25 stylesheets and lands anywhere: 16–116 px at a desk, 80–130 px on a phone, 0–24 px inside overlays. The bell and the Price book list end flush at 0 px.',
      'Six different mechanisms decide where a scroller stands, so heads, feet and rails each answer by their own rule.',
    ],
    'shots': ['LD/desk-move-contacted-end.jpg', 'SH/d-bell-end.jpg'],
    'recommend': [
      '<b>Today, one line:</b> <code>untilEnd</code> becomes the default in <code>components/om/use-overflow.ts:17</code>. Every Dialog, Drawer and sheet foot loses its shadow at the end.',
      '<b>Then one hook, <code>useScrollEdges</code></b>: two 1 px sentinels mark the scroller <code>data-at-start</code> / <code>data-at-end</code>. A head shadows only while scrolled; a foot only while more is below. Page feet read the page’s end the same way; tables use the x axis for their frozen column and parked band.',
      '<b>One end-room rule</b>, applied by the house pieces, never page by page: <b>24 px</b> after the last item in every panel, dialog, drawer and sheet body (32 + the safe area on a phone sheet); <b>8 px</b> in menus; <b>48 px</b> at a page’s end at a desk, and the dock + Maison AI button + 16 on a phone — set once by the shell column.',
      'Together they say “this is the end”: the shadow lifts, and a calm band of room follows the last row.',
    ],
    'note': 'The 1px rules stay (REG-725); only the shadow becomes conditional. The 25 page clearances and 23 inline scroll handlers go.',
    'mock': 'scroll',
    'closes': ['CODE-01', 'CODE-02', 'CODE-03', 'CODE-04', 'CODE-05', 'CODE-30', 'LD-02', 'LD-03', 'PRJ-08', 'SH-07', 'DOC-16', 'DOC-29', 'ST-08'],
  },
  {
    'id': 'ASK-E', 'tag': 'Studio ask · Dyel', 'title': 'A variation order straight from the signed quote',
    'today': [
      'Same block as Dyel’s video. A signed quote with no project offers no variation order anywhere — not its ⋮, the editor, the lead’s Quotes tab or the phone. A VO exists only on a project (Payments › New ▾, Choices, the portal’s pick).',
      'The only way to change a signed quote is Revise. It turns the whole quote back into a Draft: the lead’s card then reads “Draft — not sent yet”, the signed amount survives only in Version history, and the client must re-read and re-sign everything.',
      '1.0 answered Dyel today (deployment/qanvast, f26869294, 3 Dec): with no project the signed quote’s ⋮ offers a plain “Create revision” (QT-014 → QT-014-R1); with a project, “Create revision (VO)”. That is 2.0’s Revise — it still re-signs the whole quote.',
    ],
    'shots': ['DOC/dyel-signed-kebab.jpg', 'DOC/dyel-lead-overview-after-revise.jpg'],
    'recommend': [
      '<b>Where:</b> a <b>Variation order</b> row on a signed or confirmed quote’s ⋮ — in the editor, on the lead’s Quotes row and in the phone’s ⋮ sheet — under Revise. The lock banner gains it as a text button: “Signed by Benjamin on 27 Sep — locked. <u>Add a variation order</u> · Revise.”',
      '<b>Telling the two apart</b> in their help lines: Variation order — “A change to what Benjamin signed; he approves just the change on its link.” Revise — “Reopens the whole quote; Benjamin signs it again.”',
      '<b>What it hangs off before a project exists:</b> the lead and the signed quote — <code>kind = \'variation\'</code>, <code>lead_id</code>, <code>project_id</code> null, and one additive column <code>from_quote_id</code>. Its editor says “A change to OM-10010 (signed S$ 5,396): S$ 5,396 today, S$ 6,529 once Benjamin approves it.”',
      '<b>Numbering:</b> VO-1, VO-2… counted per lead. A project has exactly one lead, so when a project is made later its VOs carry on the same count — one scheme, nothing renumbered, the client’s copy stays true. Each VO names its quote (“VO-1 · a change to OM-10010”).',
      '<b>When a project is made later</b> (Won → its step), every VO on the lead joins it. The contract starts at the signed quote plus the approved VOs, the payments rebalance as Money does today, and Activity says “VO-1 joined the project”.',
      '<b>The client</b> approves on the same /confirm page, with the quote named instead of a project. The lead’s Quotes tab lists the VO indented under its quote — never as a second quote — and VOs stay out of every quote count.',
      '<b>For every studio, no knob:</b> it removes a needless step and changes nothing for a studio that uses Projects (the standing rule: a better experience goes to every studio).',
    ],
    'note': 'Pairs with the blocker DOC-01 (a declined VO reads “With client”). New copy to log: the ⋮ row and its help, the banner’s text button, the editor’s context line, “VO-n joined {project}”. One additive migration.',
    'mock': 'vo',
    'closes': ['DOC-02', 'DOC-01'],
  },
]

# ── The foundation: six shared pieces (from the CODE lane, adopted by every area) ─────────────────────────────────────────────────────
FOUNDATIONS = [
  {'id': 'F-1', 'title': 'Scroll edges and end room', 'line': 'One <code>useScrollEdges</code> hook writes data-at-start / data-at-end; heads and feet read it; one end-room token per container kind.',
   'detail': 'Retires useOverflow, useWindowScrolled, 23 inline handlers and 25 page clearances. Ask D.', 'closes': ['CODE-01','CODE-02','CODE-03','CODE-04','CODE-05','CODE-28','CODE-30']},
  {'id': 'F-2', 'title': 'Sheets that follow the finger', 'line': 'Drag down to dismiss from the grabber or head (past 30% or a fling), Back closes the top layer, a sheet locks the page behind it and contains its scroll.',
   'detail': 'Today every grabber is decoration, Back leaves the page under an open sheet, and the page scrolls behind a drawer shown as a sheet (21 → 1984 px under a finger).', 'closes': ['CODE-06','CODE-07','CODE-08','CODE-10','CODE-14','PRJ-07']},
  {'id': 'F-3', 'title': 'Touch that feels native', 'line': 'A finger lifts a board card only on a 500 ms hold; hover paints only under a mouse; one pressed state under a finger; one pinch-and-pan for every viewer; 44 targets.',
   'detail': 'Today a finger panning the Leads board flashes a lifted card; 383 hover rules stick after a tap; there are three pinch copies.', 'closes': ['CODE-09','CODE-11','CODE-12','CODE-13','CODE-15','CODE-27','LD-04','DOC-24','DOC-25','SH-16','PRJ-25']},
  {'id': 'F-4', 'title': 'The keyboard and the bottom edge', 'line': 'One bottom inset (dock, page foot, sheet foot, keyboard, safe area) every floating piece rests on; the iPhone keyboard lifts every pinned foot; focus never hides under a sticky header; dvh everywhere.',
   'detail': 'Today five variables each describe a piece of the bottom edge, and only the Maison AI dock reads the keyboard.', 'closes': ['CODE-16','CODE-17','CODE-18','CODE-19','CODE-29']},
  {'id': 'F-5', 'title': 'One motion table, one layer scale', 'line': 'Enter decelerates, exit accelerates at ~70% of the enter; scrim and panel share a duration; menus grow from their anchor’s corner; thirteen named z tokens replace 45 literal numbers.',
   'detail': 'Today each overlay family opens on its own curve, a drawer appears 60% opaque, 34 smooth scrolls ignore reduced motion.', 'closes': ['CODE-20','CODE-21','CODE-22','CODE-23','CODE-24']},
  {'id': 'F-6', 'title': 'One dialog shell', 'line': '21 hand-rolled overlays move onto the house Dialog (with a rail and a steps slot), so F-1 to F-5 land once instead of 21 times — byte-identical at ≥ 1025.',
   'detail': 'Order: the seven filter modals, the three Deleted sheets, four small dialogs, then the wizards.', 'closes': ['CODE-25','CODE-26']},
]

FOUNDATIONS.append(
  {'id': 'F-7', 'title': 'A phone held sideways is a phone', 'line': 'The house phone-layout hook answers for a sideways phone too (the existing <code>PHONE_SIDEWAYS</code> query), so sheets, step screens, cards and the save bar follow by default; under a finger at ≤ 1024 sentences read at 14 and fields type at 16.',
   'detail': 'Today <code>useSheetLayout()</code> reads only max-width 767, and the sideways rule is opted into surface by surface (42 files against 99). So a sideways phone gets the desk bell (1½ rows), the tablet Projects tiles (no project on screen), the portal with its name cut, and Discard · Save in the header.', 'closes': ['PRJ-10','PRJ-11','SH-13','ST-21','ST-22','ST-11','PRJ-24']})

QUICK_WINS = [
  ('One line', '<code>untilEnd</code> the default — the foot shadow lifts at the end on every Dialog, Drawer and sheet (ask D).'),
  ('One line', 'The Leads board refuses a touch pointer, as the To-dos board does — no more card flash on an iPad pan.'),
  ('One line', 'The Drawer locks the page and contains its scroll when it shows as a sheet.'),
  ('Small', 'A declined VO reads “Declined” in its editor (the blocker DOC-01): pass <code>declinedAt</code> to <code>variationLabel</code>.'),
  ('Small', 'The 404 and every “go home” door read <code>homeOfRole</code> — no Urban Home Designer lands on a lock.'),
  ('Small', 'The Schedule’s “Next payment” reads the invoice’s real state; the lead’s “Recent activity” reads the Activity feed.'),
  ('Data', 'Urban Home Design’s Profile gets its own email, website, UEN and address — today it carries Demo Studio’s, and they print on its quotes.'),
]

# ── Area by area: the moves, condensed from each lane's proposal ───────────────────────────────────────────────────────────────────────
MOVES = {
 'SH': [
  ('SH-M1', 'The bell, full height with chip buckets', 'Ask A, above.', True),
  ('SH-M2', 'One frame for everything the rail opens', 'Search (560), the bell (400), the studio menu (320) and AI credits (400) share one full-height rail panel with the 68 head; short lists such as Apps’ tiles use the anchored menu with the house head. Today there are five frames and three head heights (68 · 76 · 64).', True),
  ('SH-M3', 'Home means home, for every role in every studio', 'The 404, record-not-found, the lock page and Choose a studio read one <code>homeOfRole</code>. Today the 404 always says “Go to the Dashboard” — a lock for a Urban Home Designer, and not the home of its Manager or Marketing.', False),
  ('SH-M4', 'The phone’s chrome holds each thing once', 'The You sheet holds the person and the studio (profile, Settings, Reports, Marketplace, View as, Sign out last); More holds only places, and gives its slot away when empty. Today View as has two doors and a Urban Home Designer’s More is empty apart from it.', False),
  ('SH-M5', 'The studio menu, by how often each row is used', 'You · Open to new leads · Settings · Reports · Marketplace, a rule, then Studio and “View as · Dane Lim ›” as one row with its own panel; Sign out last. It fits a 768-high window. Today it is a 1409-high scrolling list with Sign out in the middle.', False),
  ('SH-M6', 'The Dashboard keeps one number per fact', '“16 new this week” over a tile saying “2 added”; “Your day · 2” over four rows; profit equal to billed with no caveat; a photo tile with no photo; the Overdue chip cut at 1024. Each gets one number and its own row of chips on touch.', False),
 ],
 'LD': [
  ('LD-M1', 'One “needs me” strip for the sales day', 'Attention-tone count pills under the header — Leads: “To review · 9 · Overdue follow-ups · 2 · Not opened yet · 1”; To-dos: “Approvals · 8 · Overdue · 2 · Today · 6 · Unassigned · 12”. They replace the lavender approvals sentence, the review line under the 18th row, icon-only chips and Filters’ duplicate quick filters.', False),
  ('LD-M2', 'A lead’s Overview that follows its stage', 'New and Contacted show the brief, open to-dos and stages; Met adds Quotes; Quote Sent adds Contracts; empty cards fold into one quiet line. “Recent activity” is the Activity tab’s first four rows (today it shows only stage moves — two months stale). The header chips leave Overview, where the info column says the same.', True),
  ('LD-M3', 'One Move stage window at every width', 'The Met step is one form on desk and phone (today: Remarks vs Notes, a required When vs “Now”, Save vs Save &amp; move). One screenshot drop, read-only logs that print values with “—”, and primaries that name the move (“Save &amp; move”).', False),
  ('LD-M4', 'Rows and cards calm at rest, 44 under a finger', 'Kanban cards rest their tools like table rows; under a finger a row keeps only its ⋮; the phone’s Copy / WhatsApp / Copy email get 44 hit areas (today 16 × 16); one money and due style across views.', False),
  ('LD-M5', 'Popovers that behave like one system', 'One anchored popover open at a time; Escape closes a popover with an empty composer; snackbars clear when a modal opens; popover lists grow before they scroll.', False),
  ('LD-M6', 'To-dos opens like Leads; one home for meetings and Activity', 'To-dos follows <code>listsOpenOn</code> (Open in the standard). A held meeting is one record, shown in Notes &amp; logs as a linked line. Activity moves into the lead’s ⋮ as the project’s did (REG-6503) — the strip drops to 8 tabs and fits an upright tablet.', True),
 ],
 'DOC': [
  ('DOC-M1', 'One approval mark', 'Ask C, above.', False),
  ('DOC-M2', 'The approver’s phone gets the desk’s decision', 'The Next card quotes the sender’s note; the foot is Request changes · Approve; touch targets reach 44 (today 36, and 13 × 13 Price book boxes).', False),
  ('DOC-M3', 'One honest sentence per state', 'The desk banner reads the same <code>next-step.ts</code> words as touch. Signed says so once with one Revise (today four times, Revise twice); a declined VO says Declined (the blocker); the sender is never told to do what they did; Move to Won on the desk too.', False),
  ('DOC-M4', 'VO from a signed quote', 'Ask E, above.', False),
  ('DOC-M5', 'Documents end where they end', 'The Price book list ends with room, the confirm page’s foot drops its shadow over nothing, the Create Quote modal sizes to its content (today 928 tall, a third empty), the signing foot stacks cleanly.', False),
  ('DOC-M6', 'The Items table at rest', 'Every Items row’s ⋮ is purple at rest today (<code>variant="primary"</code>); it becomes the bare calm-rest ⋮. Export lives once; the snackbar rests above the sideways bar.', True),
  ('DOC-M7', 'One fact, one word, one date style', 'No year on screen dates; the Price book counts one set (106 vs 107); “—” for empty Follow up; two-grade totals name their grades; one tone for Draft.', False),
 ],
 'PRJ': [
  ('PRJ-M1', 'One story for money', 'One <code>paymentWords(invoice, now)</code> gives Schedule, Payments, Overview, Needs and the portal their words and tone: ready to send · due 8 Dec, in 5 days · overdue since 7 Nov. Today the Schedule calls an unsent invoice “30% due 7 Nov” in red. Every row prints <code>moneyCard</code>; papers keep cents.', False),
  ('PRJ-M2', 'Approvals you can’t miss on a project', 'Every Needs card leads with “Approvals · n”, never folded; the grey schedule banner goes; the Gantt row says “Asks 7 more days (to 19 Dec)”. Part of ask C.', False),
  ('PRJ-M3', 'Say it once on the record’s first screen', 'The Overview gives the stage three times and the phone twice; on hold the AI brief repeats the Needs row word for word; a Needs row says “under way” for a milestone that is done.', True),
  ('PRJ-M4', 'The phone card and the sideways phone', 'A project card: name · stage, two meta lines, members and the verb (today five lines, the stage twice). At 844 × 390 the listing takes the phone’s cards (today no project on the first screen); the portal keeps the studio’s name whole; every input is 16.', False),
  ('PRJ-M5', 'Ghosts that are the page', 'The phone Payments page jumps ≈ 150–300 px on load; Urban Home’s Open to-dos card shrinks from ≈ 780 to 210 px. Draw the bones in the phone’s shape, seed from the record, add a probe comparing rectangles.', False),
  ('PRJ-M6', 'A calm timeline', 'The today line runs behind the bars, not over row text; an unshared milestone gets a small mark, not a violet row wash; Workload gets a key; the phone summary becomes two lines.', True),
  ('PRJ-M7', 'The client’s portal: one conversation, one truth', 'The Home names its snapshot (“As shared on 19 Nov”) — today it says Electrical is under way while its own newest update names Carpentry; Messages takes a dock slot and its composer is pinned above the keyboard; ≤ 1024 type scale and 44 targets.', False),
  ('PRJ-M8', 'Design apps, spoken for a finger; one rule for closed doors', 'Floorplan to 3D offers “Take a photo · Choose a file” on touch instead of “Drop”; the Visualizer’s purple banner becomes a quiet fold line. Every closed view lands on the role’s tab with the house snackbar; refusals say why on a tap, never in a native title.', False),
 ],
 'ST': [
  ('ST-M1', 'The Settings head matches the main header', 'Ask B, above.', False),
  ('ST-M2', '“Waits on you” in one look in the back office', 'Template, Price book and Finance approvals take the one approval mark (ask C); Settings rows count with the house badge instead of grey 12 px text, and the count opens the gallery filtered to what waits. The phone’s read-only template view carries the review bar — today an Owner can’t approve or send back a template from a phone at all.', False),
  ('ST-M3', 'Finance lists open on what needs doing', 'Open items first with the house divider before the paid ones (<code>listsOpenOn</code>); kind chips count what is open; every cost table gets the touch-tablet column set. Today Supplier bills puts the rows to approve at the end of a 3,387 px page, the overdue invoice is row 11, and on a sideways tablet Status, Next step and the ⋮ fall off the edge.', False),
  ('ST-M4', 'Toolbars that fit beside the pane at every width', 'At 768 the Templates and Price book toolbars run past the Settings frame and their ⋮ can’t be reached. At 768–1024 a library toolbar keeps the approvals pill, New ▾, search and ⋮; New folder and List / Grid fold into the ⋮. Folder names wrap before they are cut.', False),
  ('ST-M5', 'A Settings row starts with the setting', 'One sentence of preamble (a fold on a phone) instead of two to four lines; “Your profile” lives once, in the studio menu; one save model per card kind (today three on one page); display words only; row tools rest until the pointer.', False),
  ('ST-M6', 'The ≤ 1024 scale in the back office', 'Under a finger, sentences at 14 and fields typing at 16 (today 12 and 14 on a touch tablet); a sideways phone is a phone — the phone’s save bar, Finance’s chrome folded so the first row isn’t at y 376 of 390.', False),
  ('ST-M7', 'One template editor frame, in house words', 'Every template editor takes the quote template editor’s frame (←, name, state, Saved, tools, one primary; Done the only exit); the third tab says “New quotes” on one line; no year in “Saved …”.', False),
  ('ST-M8', 'The second studio shows its own facts', 'A repair rule gives Urban Home Design its own email, website, socials, UEN and address, then the baseline is retaken — so a prospect shown the second studio sees one studio.', False),
 ],
 'CODE': [],
}
