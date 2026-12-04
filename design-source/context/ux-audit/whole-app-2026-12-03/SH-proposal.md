# Lane SH: the shell, navigation and everyday pages, redesigned

The audit's 3 Dec server (:3011, main @ 717c2536), both studios, Owner (Dane) and Designer (Sarah), at 1440 · 1025 · 1024 touch · 768
touch · 390 · 844×390 · 320. Findings are in `SH.json` (SH-01…29). Nothing below is built.

## Measurements for lane ST: the main content header (ask b)

Measured with `getBoundingClientRect` at 1440×1024, Demo Studio, Dane.

| Surface | x | y | height | padding | title | divider |
|---|---|---|---|---|---|---|
| PageHeader on Leads, To-dos, Projects, Finance (/company/finance/todo), Reports, Marketplace, Market Insights, Your profile, Chat, Meetings, the 404 | 68 | 8 | **68** | **16px 24px** | 20/24 bold, top at y 30, 24 high | **1px inside rule at y 75** (`box-shadow: inset 0 -1px 0 #E5E5E5` on `::after`), plus elevation-1 only while scrolled (REG-331) |
| Settings, the row's header (e.g. "Roles & access", "Plan & AI credits") | 308 | 8 | 68 | 16px 24px | same | same rule at y 75, starting at x 308 |
| Settings, the list's own title block ("Settings") | 68 | 8 | 68 | – | 20/24 bold | **no rule**: the main header's rule stops at x 308, and the list column has none. The "Search settings" field sits right under it at y 76, 216×36 (x 80) |
| Bell / dialog head (`SurfaceHead`) | – | – | **76** | 20/24 | 20 bold | 1px rule (20 + 36 icon + 20). In the bell popover its rule falls at y 452, not 75 |
| Dashboard greeting (no PageHeader) | 124 | 40 | 64 | 0 | 28/36 bold | none (the redesign's, REG-2930) |
| Phone PageHeader (≤767) | 0 | 60 (under the 60 top bar) | 60 | 12px 16px | 20/24, one line, ellipsis | stroke; level-1 shadow when it owns it |

For ask (b), the panel's head should be **68 high with 16/24 padding and the 1px inside rule at y 75**. Then the list's rule continues the
main header's rule across the whole window. A 36 IconButton (the search glyph) fits: 16 + 36 + 16 = 68.

## Scroll ends (ask d) on the surfaces in this lane

| Container | End gap after the last item | Foot shadow at the end |
|---|---|---|
| Bell popover (desk / tablet) | **0 px**: the last row's rule touches the foot's rule | no shadow ever; the foot's rule always shows |
| Bell sheet (phone) | 24 px (the Drawer body's padding) | **stays** (`0 -12px 24px -12px rgba(0,0,0,.25)`) |
| Search popover (desk) | 8 px | no shadow; the foot's rule (key hints) always shows |
| Studio menu (desk) | scrolls (1409 in 1006); ends on the last member row | no foot |
| Dashboard page (desk) | 108 px under the last card (it clears the Ask bar) | – |

The root cause is in one house piece: `useOverflow({ untilEnd })` defaults to `false` (components/om/use-overflow.ts:17), and only the
Issues dialogs opt in. Flipping the default fixes every Dialog, Drawer and sheet foot at once.

---

## The redesign: eight moves

### 1. The bell becomes a full-height panel with chip buckets (ask a). **Changes the mock** (REG-731's 400×640 popover)
*Problem:* a 640-high box hangs from the bell. It mixes 45 rows in one stream, Due jumps on top and buries the approvals, and nothing filters.

*Proposal.* The rail panel frame (move 2): full height beside the rail, 400 wide, head 68 with the 1px rule at y 75. Under the head sits one
chip rail, the Search popover's own chips (`global-search.tsx`, which already scroll sideways with an edge fade). The chips, from the real
event kinds (`lib/notifications/model.ts` + `areas.ts`):

| Chip | What it holds (event keys) | Count |
|---|---|---|
| **All** (default) | everything, newest first. The *Waiting on you* rows are pinned in a band on top, so the default answers "What needs me" without a press | unread notices |
| **Waiting on you** | every row with an act: `quote_approval` `update_review` `po_review` `expense_review` `bill_review` `invoice_review` `schedule_ask` `handover_review` `payment_change_asked` `price_book_proposed` `commission_asked` `credit_request` `countersign_due` `send_held` `bill_check` `payment_to_confirm` `invite_requested` | open asks (not unread) |
| **Due** | the derived reminders: `task_due_soon` `task_due` `hold_due` `project_hold_due` `untouched` `milestone_due` `milestone_late` `bill_due` `payment_overdue` `po_delivery_late` | open; **red** while any is overdue (this replaces the group reversal) |
| **Mentions & messages** | `task_comment` `file_comment` `team_message` `member_message` `chat_message` `ticket_client` | unread |
| **Leads** | Leads area + Quotes and contracts area, less the asks above | unread |
| **Projects** | Projects area + Issues, less the asks | unread |
| **Money** | Client payments + Costs + Commission + AI credits and plan, less the asks | unread |

* Chips read "Name · n". A chip with 0 hides, except All and Waiting on you. Order: All · Waiting on you · Due · Mentions & messages ·
  Leads · Projects · Money (Studio rows like `member_joined` live under All only).
* **An empty bucket says** one line and gives the way out, e.g. "Nothing waits on you — approvals and asks land here" · "Nothing due —
  reminders for your to-dos and holds land here". Use the house `EmptyState` (compact, no button), and keep All's "Nothing to catch up on".
* **Rows**: the approval rows get the yellow "waits on you" glyph tone (move 3) and always have Approve · Send back (SH-04). Money goes through
  `moneyCard`. "also by email and WhatsApp" leaves the row and becomes one line in the panel foot (SH-06). Notification settings becomes a
  gear in the head, beside Mark all as read (SH-12). The foot shadow only shows until the end, and the list has 24 px of room after its last row (move 6).
* **Keyboard**: focus goes to the chip rail on open, ←→ moves between chips and ↑↓ between rows (as Search), and Esc returns focus to the bell (SH-09).
* **390 (phone)**: the same chips as a one-row rail under the sheet's head (the phone standard: one row of chrome per level). The sheet opens at
  full height (y 101 → 844 today) and its grabber drags it down to close. Rows keep the 44 target, and Approve · Send back stay visible.
* **768 touch / 1024 touch**: the full-height panel beside the rail, 400 wide. Under a finger the row's verbs stay visible. A sideways phone
  (844×390) takes the **sheet**, not the popover (SH-13).
* *Removes:* the two group heads and the Due reorder. *Keeps:* every row kind, the folded "places the studio keeps from you" line (it
  becomes the last line of All), Mark all as read, the settings link and every in-row answer. Closes SH-01, 02, 03, 04, 05, 06, 08, 09, 10, 11, 12, 13.

### 2. One frame for everything the rail opens. **Changes the mock** (sizes)
*Problem:* Search is 560×928 from y 80, the bell 400×640 from the bottom, the studio menu 304×1008, Apps a tile grid with a caption head,
and AI credits a popover. That's five frames.

*Proposal:* two frames. (1) **The rail panel**: full height, 8 from the rail, the 68 head with the rule at y 75, the foot only when it holds
an action. It's used by Search (560), the bell (400), the studio menu (320) and AI credits (400). (2) **The anchored menu** for short lists
(Apps' 3×3 tiles), with the house `SurfaceHead` instead of the caption. The shortcuts drawer stays on the right edge, since it's a reference you
keep open. *Merges* `rail-popover.ts` placements into one. Closes SH-24, SH-28.

### 3. "Waits on you" gets its own colour everywhere (ask c)
*Problem:* approval rows draw the same grey glyph as history, so the only cue is a purple text verb.

*Proposal:* one token pair for a row that waits on the reader: the yellow the status tags already use for "waits on the studio"
(`--om-color-tertiary-yellow-variant2` circle, `-default` glyph). Use it on the bell's approval rows, the Dashboard's Needs approval tiles and
the Waiting-on-you chip's count. It's not purple (purple stays for the action) and not red (red is the studio's own overdue). On the Dashboard the row
adds its age in the meta ("waiting 3 days") so a stale approval stands out. *Removes nothing.* Closes SH-03 (with SH-04 for the missing verbs).

### 4. Home means home, for every role in every studio
*Problem:* the logo, "/" and the dock follow `homeOfRole`, but the 404's one way is hard-coded to the Dashboard, so a Urban Home Designer
lands on a lock.

*Proposal:* every "go home" door reads one helper, `homeOfRole(role, menu)` + `homeName()`: the 404, the record-not-found page when it has no
`from`, the lock page's button (already does), and the Choose-a-studio landing. The two "not here" pages share one notice width and pick
their glyph by cause (`link_off` gone, `lock` out of reach). What each role reaches today:

| | Owner | Admin | Manager | Designer | Accounting | Marketing |
|---|---|---|---|---|---|---|
| Demo Studio (logo, "/") | Dashboard | Dashboard | Dashboard | Dashboard | Dashboard | Dashboard |
| Urban Home (logo, "/") | Dashboard | Dashboard | **Leads** | **Leads** | Dashboard | **Leads** |
| 404's way today | Dashboard for everyone. Urban Home Designer → **lock**; Manager and Marketing → a Dashboard that isn't their home |

Closes SH-14, SH-25.

### 5. The phone's chrome holds each thing once
*Problem:* View as has two doors (More and You). A Urban Home Designer's More is an empty group plus View as. The avatar target is 36. On
the Dashboard the Ask bar covers a row's Approve.

*Proposal:* the **You** sheet holds the person and the studio (profile, Open to new leads, Settings, Reports, Marketplace, Studio, View as,
Sign out last), and **More** holds only places. When More would be empty, the dock gives its slot to the next place. The avatar, the
Dashboard's ⋮s and the touch rail's logo and collapse get 44 hit areas. On ≤767 the Dashboard's Ask bar rests at the page's end (the
touch-tablet rule, REG-2657), and Maison AI keeps its More row. Closes SH-15, 16, 17.

### 6. Scroll ends read as ends (ask d), everywhere at once
*Problem:* pinned feet keep their shadow over nothing, and lists end flush on a rule.

*Proposal:* make `untilEnd` the default in `useOverflow` (one house change, every Dialog / Drawer / sheet foot), and give every scroll body
24 px of room after its last item (the Drawer body's own `spacing-6`). Also apply it to the bell's `.scroll` and the Search list. Closes SH-07.

### 7. The studio menu by frequency
*Problem:* one 1409-high list: you, places, Sign out in the middle, then two demo groups with ten members.

*Proposal:* you · Open to new leads · Settings (with its approvals) · Reports · Marketplace, then a rule. Then Studio (the switch) and **View
as · Dane Lim ›** as one row that opens its own panel. Sign out goes last. *Reset prototype to base* moves here from the Maison AI sheet, into the Demo
group. The menu fits a 768-high window without scrolling. Closes SH-18, SH-27 (partly).

### 8. The Dashboard keeps its promise: one number per fact
*Problem:* "16 new this week" over "2 added this week". "Your day · 2" heads four rows. Profit equals billed with no caveat. A photo card
without a photo. The Overdue chip is cut off at 1024.

*Proposal:* the greeting's link names what's new ("16 updates"). "Your day · 2 ahead". The profit tile shows its early state whenever the
month has revenue and no costs. Site photos lists only updates with photos. On ≤1024 the Needs chips take their own row (`ChipRail`, with
the edge fade), Overdue right after All. Choose a studio's line says where the studio menu is per width. Market Insights' dates drop this year (`…Near`). Closes SH-19, 20, 21, 22, 23, 26, 29.

---

## What I checked and found right
* **Ghost → page**: the Dashboard (desk and phone), Reports, Marketplace, Projects and To-dos ghosts sit on the page's own boxes. The header (y 8 /
  68), the first card (Reports y 509) and the Dashboard cards (y 318) don't jump. I induced a 2.5 s delay on RSC requests to see them.
* **Snackbar**: 344×48 at x 84 bottom-left at 1440, 1024 touch (y 696) and 768 touch (y 952). It cleared the Maison AI button (698/970 at
  768) and the Ask bar. One at a time: only one shown in each test.
* **Search ⌘K**: opens on ⌘K and the rail tile. The empty state lists "Go to" places. Results are grouped with chips. ↑↓ moves, ↵ opens and ⌘↵
  opens a new tab (the foot says so). The phone sheet's input is 16 px and the chips are 44 tall.
* **Phone top bar / dock**: 60 + 70, no sideways overflow at 390 or 320. The dock follows the role's home (Urban Home Sarah: Leads · Quotes ·
  Projects · To-dos · More).
* **Shortcuts (?)**: a 360 drawer, "On this page / All pages", the rail's key tips overlay, and Esc closes it.
* **Sign-in**: 16 px input on a phone, a numeric one-time-code field (56 high), the error under an empty submit, and Choose a studio with a
  radio card and one filled button.
* **Reduced motion** is honoured app-wide through `MotionConfig reducedMotion="user"` (components/shell/motion-root.tsx:11).

## What I couldn't reach
* The bell's **empty** state live: Dane's and Sarah's bells both have rows, and Mark all as read would write to the shared db. Its words were read from the code
  (notifications-panel.tsx:345-349).
* Swipe-to-dismiss on the phone sheets (not exercised), and the Maison AI sheet on a phone (the button rests off-screen at x 422 on /leads
  until the page's end, as REG-2657 decides).
* Pressing Approve / Send back in the bell, which would answer the demo's own records.
