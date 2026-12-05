# Chat review — Dane, 2026-12-04

Dane's round on **Chat** (`/chat`). Dane brings the fixes as he comes across them; each lands here as it is built. Every change
below is visible, so each waits for Vicky's approval before it merges. Branch `uat-dane-2026-10-01`, nothing committed. No REG
numbers are taken: they are Vicky's to give if he keeps it.

## Changes made

1. **Search, filters and conversations are one card** (Dane's ask: "the search and the filters look floaty"). Before, the search
   box, the filter chips (All · Unread · Clients · Team) and the card of conversations were three separate pieces on the page, and
   the box was narrower than the card. Now, from 768 up, they are one card, like an email inbox:
   - **desk (≥1025):** the card's head holds the search, full width, with the chips under it; a line, then the rows. The card's top
     sits level with the open conversation's title row (y 100 at 1440).
   - **tablet (768–1024):** the head is one row, the chips and then the search glyph at its end, as the phone has it (REG-7270);
     tapping the glyph opens the box across the whole row. Before, the glyph stood alone on a row of its own above the list.
   - the gap between the chips is 8, down from 12, so the four fit the 360 card with room for two-digit counts.
   - **phone (≤767):** unchanged, except that the opened search box now fills its row.
   The loading ghost draws the same card. Code: `chat-inbox.module.css` (the head's rules, a new `.listBody`), the class added to the
   list in `chat-inbox.tsx` and `chat-ghost.tsx`. Nothing changes in `messages.module.css`, which a project's Messages tab shares.
   Shots in `design-source/verify/chat-review-2026-12-04/`: `01-list-card-1440.png` · `01-list-card-768-touch.png` ·
   `01-list-card-390-unchanged.png` · `01-search-1440.png` · `01-search-768-touch.png`.
   - For Vicky: at the desk the list card now starts at the title row, 48 above the conversation's card, so the two tops no longer
     line up. Dane chose this over keeping the search outside at full width.
2. **The ⌘K search panel's filter chips sit right under the search line** (bug fix, outside Chat: the studio-wide search, on every
   page). The band that holds All · Leads · Projects · … shared the panel's height with the results, so at 1440 it stood about 450
   tall with the chips adrift in its middle and the results pushed down the panel. It was fixed on the phone's sheet before (S46A),
   not on the desk's panel. Now the band keeps its own height (56) at every size and the results start under it. Code: one rule in
   `components/shell/global-search.module.css` (`.scopes.scopes { flex-grow: 0; }`, replacing the sheet-only rule). Shots:
   `02-search-panel-before-1440.png` · `02-search-panel-after-1440.png`.
3. **Settings' list stays whole when the page is scrolled to its end** (bug fix, outside Chat: every Settings page at a desk and a
   tablet). Scrolled to the bottom of a Settings page (Members on a 700-tall window, say), the list beside it rode 40 up and
   "Settings" and its search left the top of the screen, while the page's own header stayed. The cause is round 19's end room
   (F-1): the shell now puts 48 under the page, outside the white sheet, and the list (as tall as the screen, sticky) had 48 less
   room than it needs at the page's end. Now the sheet runs on over that room, so the same 48 sits inside the white under the row's
   content, and the list holds at the top. The page scrolls the same distance as before. Code: `components/company/company-shell.module.css`
   (≥768, only while the page runs past the screen). Shots: `03-settings-pane-before-1440x700.png` ·
   `03-settings-pane-after-1440x700.png`.
4. **A line between "Settings" and the open row's title** (bug fix, outside Chat: every Settings page at a desk and a tablet). The list's
   1px rule against the row runs its whole height, but the list's head painted its white over the rule's top 68, so the two heads ran
   into each other with no line between them. The head now draws the same rule at its right edge, at rest and while the list is
   scrolled (when the head also wears its lift). Code: `.pane > .head` in `components/company/settings-list.module.css`; the loading
   ghost uses the same class. Shots: `04-settings-heads-divider-1440.png` · `04-settings-heads-divider-1440-scrolled.png`.
5. **"AI credits" are "AI tokens"** (Dane's ask, a rename across the app: "rename all AI credits to AI tokens"). Every word on screen for
   the AI unit now says token: "AI tokens", "20 tokens", "Buy AI tokens", "Plan & AI tokens", "Out of AI tokens", "What is an AI token?",
   in the rail's count and card, Settings › Plan & AI tokens (Usage, Plan & billing), the buy / plans / out-of-tokens dialogs, the Meeting
   Copilot, the Visualizer, quote reading (Create quote, X-Ray, the VO upload, the schedule's source), the Dashboard's asks, Maison AI's
   answers, the bell's events and their emails / WhatsApp texts, Roles & access, Studio notifications, the website's pricing page and
   the Studio Health page. About 300 strings in 57 files; display words only.
   - **Kept, as the house rule on renames says:** addresses (`/credits`, `/company/plan`), stored values and table names, `data-testid`s
     (`credits-chip`, `credits-card`…), function and file names, the `{credits}` field in message templates, and the repair script's
     terminal lines. ⌘K finds the page by "credits" and by "tokens".
   - **Not renamed, because they are other things called credit:** money credits (credit notes, a client's credit from an overpayment,
     a VO's omitted lines "each a credit on this order") and Qanvast's **Lead credits** (Qanvast Ops).
   - **Already-written words read the new way:** a bell row raised before today (`inStudioWords`, `lib/menu/words.ts`) and a top-up
     invoice's "1,000 AI credits" (`lib/credits/queries.ts`, at read time; the stored row is untouched).
   - For Vicky: (1) the issued tax invoice for that top-up now prints "AI tokens" too; say if an issued paper should keep its words.
     (2) Accessible names changed with the words ("AI tokens", "Waiting for AI tokens", "How many AI tokens", "What your AI tokens
     buy"), so probes that find these by name or read "AI credits" on screen need restating. (3) Code comments still say credits.
   Shots: `05-ai-tokens-usage-1440.png` · `05-ai-tokens-billing-1440.png` · `05-ai-tokens-card-1440.png`.
6. **The ⌘K panel's chip arrows sit inside the panel's margin** (bug fix, outside Chat: the studio-wide search and the bell panel). The
   chip row's › / ‹ arrow stood on the panel's very edge, and the soft veil meant to hide the chip under it was narrower than it should
   be, so "Notes & log" showed through beside the arrow. The panels put their 16 margin on the chip rail itself, and the rail's arrow
   and veil sit at its own edge. Now the margin sits around the rail (a wrapping band), so the arrow rests 16 in from the panel's edge
   and the veil covers the chip under it, as on every other page. The bell panel was built the same way and is fixed with it (at 1440
   its chips fit today, so no arrow shows; the overdue Due chip keeps its red). The shared chip rail and arrow are untouched (Dane chose
   the two panels over a change to the shared piece). Code: `components/shell/global-search.tsx` + `.module.css`,
   `components/shell/notifications-panel.tsx` + `.module.css`. Shots: `06-search-arrow-right.png` · `06-search-arrow-left.png` ·
   `06-bell-chips.png`.
7. **A chip rail's arrow stays solid under the pointer** (bug fix, the shared piece: every sideways chip row and board, about 30 places).
   On hover the arrow's white was replaced by the 4% hover tint, which is see-through, so the chip under the arrow showed through it
   ("Notes & logs" in ⌘K). Now the tint lies over the arrow's white. At rest nothing changes. Code: `.arrow:hover` in
   `components/om/scroll-pagers.module.css`. Shot: `07-arrow-hover-solid.png`.
   - For Vicky: this is a shared piece, so it needs the full regression (on your yes) before a commit; Dane chose it over fixing only
     the two panels, so every arrow behaves the same.
8. **Chat's chips stay on one row and scroll sideways** (Dane's ask, after the commit `c16cae50`). With bigger counts ("All · 12 ·
   Unread · 3 · Clients · 3" and "Team · 9") the chips wrapped onto a second row inside the card's head. They are the house chip rail
   now (`ChipRail`, as ⌘K's): one row at every width, the › / ‹ arrows at a desk when they don't fit, swiped under a finger, the edge
   fading on a phone and a touch tablet. With the demo's counts they fit at every width and nothing shows. The 8 gap between the chips
   holds; the loading ghost draws one row too. Code: `chat-inbox.tsx` (the rail), `chat-inbox.module.css`, `chat-ghost.tsx`. Shots
   (counts lengthened in the browser to force the overflow): `08-chat-chips-rail-1440.png` · `08-chat-chips-rail-1440-scrolled.png`.
9. **The toast grows with its words at a tablet and a desk** (Dane's ask: "the toasts on desktops are kinda cramped"; the shared
   snackbar, every toast in the app). The bar was fixed at 344 wide, so a message with a long action ("Viewing as James Wong ·
   Manager · Back to Hui Min Seah") wrapped onto three lines in about 150 of room. From 768 up it is now 344 at least, as the mock
   draws it, and grows with the message and its action up to 600 (never past the screen's right gutter); a short toast looks as it
   did. When the words would still take more than two lines beside an action, the action moves to a row of its own under them, at the
   right, and the dismiss stays at the top right; this is measured once each time a toast shows. The phone keeps its full-width bar.
   Code: `components/om/snackbar.module.css` (≥768) and the measuring in `components/om/snackbar.tsx`. Shots:
   `09-toast-grows-1440.png` (one line, 387 wide) · `09-toast-stacked-1440.png` (a long message, words set in the browser).
   - For Vicky: this reverses the fixed width you set on 2026-08-29 ("344 fixed; long messages wrap") at 768 and up; the 344 × 48 of
     the mock (784:110041) is now the smallest bar. A shared piece, so the full regression on your yes before a commit.
10. **Suggested to-dos: one button, named by what is ticked** (Dane's ask, outside Chat: the Move stage window's step after a contact
    log, and the phone's log sheet). The foot showed "Move without to-dos" and "Add to-dos and move" together, the second greyed out
    until something was ticked. Now it shows one filled button: nothing ticked, **Move without to-dos**; a to-do ticked, **Add 1 to-do
    and move**. When the log set a call back, its reminder is a locked, ticked row that can't be unticked, so that case keeps both
    buttons as before: "Move without to-dos" is the only way to move without the reminder. The phone's log sheet uses the same step and
    now names its button the same way ("Add 1 to-do and move" where it said "Save"), so the two never drift (UHD-060). Notes › Add
    to-dos is unchanged. Code: `SuggestedTasksDialog` in `components/leads/move-stage/dialogs.tsx`, `moves` on it in
    `components/leads/log/log-sheet.tsx`. Shots: `10-suggested-unticked.png` · `10-suggested-ticked.png` ·
    `10-suggested-with-reminder.png` (the scratch studio calls them tasks).
    - With both buttons (the reminder case) the 400 window wrapped them onto two rows; that window is now 600 wide (the modal scale's
      next size, and Notes' width for the same step), so they stand on one row in the house order: Move without to-dos · Add n to-dos
      and move. The one-button window stays 400.
    - For Vicky: REG-8139 (round 19) gave the step its "Add n to-dos and move"; this keeps those words. The urban-home-sheet probe may
      read "Save" on the phone's sheet and need restating.
11. **The bell in two tabs: Needs attention · Updates** (Dane's ask, outside Chat: "it's all about reorganising and nothing else"). The
    bell's seven chips (All · Waiting on you · Due · Mentions & messages · Leads · Projects · Money) are two tabs, the house tab strip:
    - **Needs attention**, under three heads: **Approvals** (what was "Waiting on you": the same rows, the same order, the same
      Approve / Send back in the row, the "n more wait on the Dashboard" line), **Due** (the reminders, red while any is overdue, as
      the chip was) and **Your move** (a notice that asks something of the reader, while unread: a lead, to-do, issue or Hangout chat
      given to them; a client's issue, answer or message, a teammate's direct message; a client's no or ask for a change; work sent
      back; an invoice ready to send, a payment not received or still unpaid after three reminders; a failed send, a Xero failure, a
      failed plan payment, AI tokens run out). An approval leaves when answered, a reminder when done, a your-move notice once opened.
      The tab's count is everything in it, red while anything due is overdue.
    - **Updates**, everything else, newest first, headed by the old chips' areas: **Messages · Leads · Projects · Money · Other**. The
      tab counts what is unread. The "notices about places the studio keeps from you" line stays at its foot.
    - No All, as Dane asked: the two tabs together are the whole list, and every row sits in exactly one of them (checked: no row
      lost or shown twice at 1440, 768 and 390). The panel opens on Needs attention, or on Updates when nothing needs the reader, and
      holds its tab while it is open (answering the last approval does not swap it). The demo data has no unread "your move" notice
      today, so that head doesn't show.
    - Unchanged: every row, its words, its verbs and where it opens; Mark all as read, the gear, "Also by email…"; the bell's badge;
      the keys (focus lands on the tab, ←→ switch tabs, ↓ walks the rows, ↑ from the first returns). The phone sheet holds the tabs
      as one row under its head.
    - Code: `MOVE_KINDS` · `attentionOf` · `updateGroupOf` · the tab and head words in `lib/notifications/buckets.ts` (the chips'
      sets stay, unused by the panel); the panel in `components/shell/notifications-panel.tsx` + `.module.css`; the house `Tabs`
      (`components/om/tabs.tsx`) gains an additive in-place mode, `onSelect` (buttons, no page keys, no tooltip; every routed strip is
      unchanged). Shots: `11-bell-needs-attention-1440.png` · `11-bell-updates-1440.png` · `11-bell-needs-attention-768.png` ·
      `11-bell-needs-attention-390.png`.
    - For Vicky: this replaces round 19's chips (REG-8190, ASK-A). Invented copy: "Needs attention", "Updates", "Approvals", "Your
      move", "Messages", "Other" and the two empty lines. The shell and a house piece changed, so the full regression on your yes;
      the probes that press the chips (`verify-r19-e`, `verify-pm2-s26`, `verify-pj-r2` and the bell probes) need restating. Not
      in this change: "Send back" still drops under the yellow mark in a narrow row (a spacing matter, held for a separate ask).
12. **The bell is 480 wide, and a row's two verbs keep together** (Dane's ask). In the 400 panel an approval row put the yellow mark
    and Approve on one line and Send back alone on the line under it. The panel is now 480 (the drawer scale's next step; ⌘K's
    panel stays 560), so at a desk and a tablet the mark, Approve (or "Approve and send") and Send back stand on one line in every
    row. Where a row is still too narrow (the phone's sheet), the two verbs go under the mark together, never split. Code: the
    panel's `--rail-panel-w` and the `.verbs` pair in `components/shell/notifications-panel.tsx` + `.module.css`. Shots:
    `12-bell-480-verbs-1440.png` · `12-bell-verbs-pair-390.png`.
    - For Vicky: the bell's 400 was round 19's (REG-8195); 480 takes 80 more of the page beside it at 768–1024.
13. **Filter chips under each tab** (Dane's ask). Under the tabs, one row of chips filters the open tab: Needs attention · **All ·
    Approvals · Due · Your move**; Updates · **All · Messages · Leads · Projects · Money · Other**. A chip reads "Name · n" (the
    Approvals count is the Dashboard's own, as before); a chip with nothing in it hides, as round 19's did, so the demo shows no Your
    move and no Messages today. All shows every head; a chip shows its rows alone (its head said by the chip). Due's chip is red while
    anything in it is overdue. The chips go back to All on another tab and at each open, and fall back to All when their last row is
    answered. Keys: ↓ from the tab reaches the chips, ↓ again the rows, ↑ climbs back. The phone sheet holds tabs and chips together
    under its head, both starting under the title. The chips are the house rail (sideways scroll with its arrows) and keep round 19's
    test id `notifications-chips`. Code: `components/shell/notifications-panel.tsx` + `.module.css`. Shots:
    `13-bell-chips-attention-1440.png` · `13-bell-chips-due-1440.png` · `13-bell-chips-updates-390.png`.
    - Two of Dane's words changed, for Vicky to confirm: "Dues" reads **Due** (the head's and round 19's word), and Updates has an
      **All** chip too (without it the tab would open on Messages alone and hide the rest; one line to take out).
14. **The tabs and chips start where the title does** (Dane's ask). They began 8 left of the head's "Notifications" (16 in against the
    title's 24). Both now take the head's own inset: 24 with a mouse, 16 under a finger (the rail panel's touch head), and under the
    title on the phone's sheet; the heads and rows already sat on that line. Measured at 1440, 1025, 768 (mouse and touch) and 390:
    title, first tab and first chip share their left edge. Code: `components/shell/notifications-panel.module.css`. Shots:
    `14-bell-aligned-1440.png` · `14-bell-aligned-768-touch.png`.
15. **A purple dot on a filter chip that holds something unread** (Dane's ask). A chip whose rows include a notice nobody has opened
    wears the row's own 8px purple dot after its words; All wears it when any chip in its tab does. A due reminder is never "unread"
    (it stays until done), so Due has none; the dot leaves a chip when its last unread row is opened or Mark all as read is pressed.
    Screen readers hear ", unread" after the chip's name. Checked against the rows at 1440 and 390: Approvals and Money carry a dot,
    Due and Projects (all read) don't. Code: an additive `mark` on the house chip (`components/om/chips.tsx` + `.module.css`; every
    other chip unchanged) and the panel's chips in `components/shell/notifications-panel.tsx`. Shots:
    `15-bell-chip-dots-attention-1440.png` · `15-bell-chip-dots-updates-1440.png`.
    - For Vicky: the house chip gains an option (a shared piece, additive), so the full regression on your yes like the rest.
16. **A row's hover lights the whole row** (Dane's report, a bug fix). On an approval row only the words lit on hover; the mark and
    Approve · Send back sat below the grey, outside it. The paint moved from the words' button to the row itself, so the words and the
    verbs' line light as one, with the same grey and corner as before; a row without verbs looks exactly as it did. The hover now waits
    for a mouse (`@media (hover: hover)`), so a tap no longer leaves a row grey. Checked at 1440: hovering the words or the verbs' line
    lights the whole row, at rest nothing. Code: `components/shell/notifications-panel.module.css`. Shots:
    `16-bell-hover-approval-1440.png` · `16-bell-hover-update-1440.png`.
17. **The Dashboard's "Needs your attention" drawer (See all), tidied like the bell** (Dane's ask: "space out rows properly, the filter
    chips, follow consistent design"). Before: a decision's title takes two lines in the drawer, and with no room above or below the rows
    ran into each other; the chips were the card's text tabs, with the rail's arrow over "Clients waitin…"; chips and rows started 16 and 24
    in from the title. Now: (a) each row holds 12 above and below its words, and a hairline parts one row from the next, as the bell's rows;
    (b) the chips are the house filter chips (outlined, the picked one purple), as the bell's and every list's, and at 480 all four fit;
    (c) the title, the chips and each row's icon start on one line (24 at a desk, 16 on a phone); (d) the drawer leads with the card's own
    "Approvals · n" head and closes the band with a hairline, as the card does. The card on the Dashboard is unchanged (its text tabs and
    rule-free rows are the calm option's). Rows, verbs, ⋮ and what each does are unchanged. Checked at 1440, 1024, 768 (touch) and 390.
    Code: `components/dashboard/inbox/needs-inbox.tsx` + `inbox.module.css`. Shots: `17-needs-drawer-before-1440.png` ·
    `17-needs-drawer-1440.png` · `17-needs-drawer-768-touch.png` · `17-needs-drawer-390.png`.
    - For Vicky: the drawer now differs from the card on purpose (house chips and hairlines where the card has text tabs and none). Say if
      the card should follow too.
18. **To-dos: "Approvals · n" moves into the header and opens Needs your attention in place; the due and Unassigned pills go** (Dane's
    ask, plan confirmed with him first). Before: a row of pills under the header, Approvals · Overdue · Today (Upcoming on My to-dos) ·
    Unassigned, and Approvals left for the Dashboard. Now:
    - **Approvals · n** is an outlined button left of "+ New to-do" (one filled button stays), with the approval glyph in its ink. It opens
      the Dashboard's own **Needs your attention** drawer on the To-dos page, holding the approvals: Approve and Send back in place with
      Undo, a row's Review pane, the record's own dialogs, as on the Dashboard. The count drops as they're answered and the button goes
      at 0. A door from a row (e.g. a purchase order's Approve and send to Money) comes back to To-dos, not the Dashboard. Shown only while
      something waits on the member; on a phone it is the header's icon square (the phone standard). The pill strip under the header is gone.
    - **Overdue, Today, Upcoming and Unassigned pills removed.** Nothing lost: Grouped by due date heads Overdue and Today (and later days);
      **Unassigned** is a row of the "Open to-dos ▾" pill again, between My to-dos and General to-dos (`?scope=unassigned` lands as before).
      A link that opens the page on a day (the menu's To-dos dot, Maison AI's "Open My to-dos", `?due=overdue|today|upcoming`) now opens it
      grouped by due date for that visit (REG-5659's reading), never a narrowing with no pill to undo it.
    - The page's ghost follows: no strip, the button's bone in the header.
    Checked on a scratch copy at 1440, 768 (touch) and 390: button, drawer (5 approvals), an expense approved in place (5 → 4, the drawer
    stays), a PO's Approve and send landing on Money with `from=/tasks`, the scope pill's rows, the overdue landing. Code:
    `components/tasks/tasks-workspace.tsx`, `app/tasks/page.tsx`, `lib/leads/tasks.ts` (`fetchApprovalsWaiting`; `countApprovalsWaiting` is
    its length, one read), `components/dashboard/inbox/needs-inbox.tsx` (additive `drawerOnly`), `components/leads/tasks/lead-tasks.tsx`,
    `lib/leads/task-filters.ts`, the ghost (`components/shell/list-ghosts.tsx`, `components/leads/detail/tab-ghosts.tsx`). Shots:
    `18-todos-header-1440.png` · `18-todos-approvals-drawer-1440.png` · `18-todos-header-390.png` · `18-todos-scope-unassigned-1440.png` ·
    `18-todos-overdue-landing-1440.png`.
    - For Vicky: this reverses round 19's LD-M1 strip and the calm build's 1-06 (Unassigned left the pill for its chip, REG-297), and the
      handoff's "due chips in the bar" for OpenMaison's standard (the knob `todos.group_by: none` still lists flat; only a `?due=` landing
      groups). Probes asserting the pills or the old Approvals door need restating: verify-cl, verify-dash-d2, verify-fx1, verify-kn-kb,
      verify-p3, verify-pm2-s46c, verify-r18-w, verify-r19-d, verify-rl-l3, verify-rwd-w2. Shared pieces (the Dashboard's inbox, the data
      read, the scope list): the full regression on your yes.
19. **To-dos' "Approvals · n" button wears the approval tone** (Dane's ask: "the orange colour, or a suitable one in the design system").
    Not a new colour: the house approval tone, the one the "Waiting for you" mark, the bell's approval rows and round 19's Approvals pill
    use: the DS yellow's light ground, a 1px rule in the DS yellow, words and glyph in the tone's ink (the DS yellow darkened toward the
    page's ink, ≥ 4.5 : 1). A pointer deepens the ground a step, as the old pill did; a press a step more. On a phone the header's square
    takes the same ground. Added as `approvalTone.button` beside the tone's `disc` / `bar` / `ink` (`components/om/approval-mark.tsx` +
    `.module.css`, additive), so the colours are never copied. Shots: `19-todos-approvals-tone-1440.png` ·
    `19-todos-approvals-tone-hover-1440.png` · `19-todos-approvals-tone-390.png`.
    - For Vicky: an outlined button in the approval tone beside the one filled "+ New to-do". The approval rule says never purple, never red;
      this keeps it yellow.
20. **Leads: "To review · n" moves into the header in the approval tone; the Overdue follow-ups pill goes** (Dane's ask: "same colour,
    same position" as To-dos' Approvals). "To review · 9" (the imported leads waiting) is an outlined button left of "+ New lead ▾", in
    `approvalTone.button` (change 19), with the upload-file glyph. It opens the review sheet it opened as a pill, and keeps its handle
    `leads-review-bar`; it shows only while any wait. On a phone it is the header's square, first of four. The strip's **Overdue follow-ups**
    pill is gone: the scope pill's "Needs your attention › Overdue follow-ups · n" row narrows to them as before (a page opened on that scope
    still shows the pill, so it can be let go). Left as they were: the strip's "Not opened yet · n" (when any) and the phone's "To call today
    · n". The desk strip is empty on the demo, so the desk ghost drops its strip and gains the button's bone; the phone ghost gains a square.
    Checked at 1440, 768 (touch) and 390: the button in the header, the sheet opening, the scope pill's rows, no overflow. Code:
    `app/leads/workspace.tsx`, `components/shell/skeleton.tsx`. Shots: `20-leads-review-1440.png` · `20-leads-review-768.png` ·
    `20-leads-review-390.png` · `20-leads-review-sheet-1440.png` · `20-leads-scope-overdue-1440.png`.
    - Then (Dane): **Not opened yet · n** leaves the strip too (the scope pill's row, the listing's band and the menu's Leads dot still say
      it; a page opened on that scope shows its pill to let go). The phone's **To call today** stays. Checked: no strip at a desk at rest;
      a picked Overdue follow-ups shows its pill with its close, at 1440 and 390.
    - For Vicky: the approval tone on something that isn't an approval (imported leads waiting for a review), Dane's call for one look
      with To-dos. Reverses round 19's LD-M1 for these three pills. Probes to restate: verify-p2, verify-r18-w, verify-r19-d, verify-rl-l3,
      verify-rwd-c1, verify-rwd-w6, verify-sd-l.
21. **Leads: the button reads "Review imported · n", with a tick** (Dane's ask). The header button from change 20 says "Review imported · 9"
    (was "To review · 9") with the check-circle glyph (was the upload-file glyph); same tone, same place, same door. The "Open leads ▾" menu's
    row under Needs your attention says "Review imported" too (was "To review"), one name for one thing. The ghost's bone follows (190).
    Checked at 1440, 768 (touch) and 390. Code: `app/leads/workspace.tsx`, `components/leads/stage-filter-dropdown.tsx`,
    `components/shell/skeleton.tsx`. Shots: `21-leads-review-1440.png` · `21-leads-review-768.png` · `21-leads-review-390.png` ·
    `21-leads-scope-overdue-1440.png`.
    - For Vicky: the words are new (invented copy); probes reading "To review" need the new words.
22. **Leads: "To call today" in the desk's "Open leads ▾" menu** (Dane's ask). It was a phone-only row (Leads on the move, P-05), yet
    `?scope=today` narrowed the desk list and named the pill with no row to see it ticked or pick it again. Now the desk menu's Needs your
    attention group leads with "To call today · n", as the phone's does; picking it narrows the list (6 on the demo), the pill reads
    "To call today · 6" with its dot, and the row shows ticked. A menu row only: no pill above the desk list (that stays the phone's). Code:
    `components/leads/stage-filter-dropdown.tsx` (`TO_DO`). Shot: `22-leads-call-today-desk-1440.png`.
    - For Vicky: widens P-05's phone-only row to the desk.
23. **Every side panel slides out when it closes, as it slid in** (Dane's ask: "ALL side panels"). The house Drawer already had its slide-out;
    it never played where the page removed the panel the moment it closed (`{task ? <TaskPanel …/> : null}`), so those panels vanished.
    Measured each panel's left edge just after close at 1440 (before → after): the To-dos to-do panel, its Comments panel, Finance's
    purchase order / bill / expense panels and the Vendors panel vanished; now each slides off to the right (e.g. 1040 → 1098 → 1228 →
    gone), as See all, Column settings, the ? keys panel and Issues already did. The Dashboard's Review pane slid but emptied its words on
    the way out; it keeps them now. The to-do panel opened from other pages (a project's Overview, Your day, a milestone) follows the same
    host. On a phone the sheets slide down the same way (y 101 → 196 → 375 → 605). Behaviour kept: a to-do opened afresh opens on its own
    panel (never the last one's comments); A → B switches in place. One house helper, `useHeld` (`components/om/use-held.ts`, new): it holds
    the last record while the panel slides out; Issues did this by hand first. Code: `components/leads/tasks/lead-tasks.tsx`,
    `comments-panel.tsx` (additive `open`), `task-panel-anywhere.tsx`, `components/leads/detail/task-panel-host.tsx`,
    `components/finance/use-costs.tsx`, `vendor-panel.tsx`, `components/dashboard/inbox/review-pane.tsx`. Shot (a frame mid-slide):
    `23-todo-panel-closing-1440.png`.
    - Not touched: the bell panel, which opens and closes with a fade and scale from the menu (not a slide), the same both ways.
    - For Vicky: motion only, using the Drawer's own exit (`drawerSlide` / `bottomSheet`); no new timings.
24. **Reports › Leads: Response time · Sales is a segmented button, first in the date range's row** (Dane's ask: "like the segmented button
    in To-dos … first from left, same row as the duration chips"). Was a row of chips of its own above the range. Now the DS segmented
    button (To-dos' All · Leads · Projects control) leads the row: [Response time | Sales] · Last 30 days … Custom · the caption · Filters ·
    Export. It picks the report as before (`?report=sales` kept) and keeps its handle `leads-report-chips`; only Owners and Admins see it
    (Marketing reads Response time alone, as before). On a phone the switch keeps its own line and the range chips take the width under it
    (beside it the rail showed one chip and a half). The ghost draws the switch in the row. Checked at 1440, 1025, 768 (touch) and 390, Sales
    picked at 1440, no overflow. Code: `components/leads/insights/insights-view.tsx` + `.module.css`, `insights-ghost.tsx`. Shots:
    `24-reports-leads-switch-1440.png` · `-768.png` · `-390.png` · `24-reports-leads-sales-1440.png`.
    - For Vicky: reverses S45A's "picked as Reports › Finance picks its reports: chips" for the Leads tab (Finance's own report chips are
      unchanged). The house rule says segmented controls are only for views; switching between two reports of one tab reads as a view. Probes
      that press its chips (`[role=radio]`) need restating: verify-pm2-s45a.cjs .
25. **Dashboard: the top four tiles lift on hover instead of greying** (Dane's report: "the hover state is too close to the background colour").
    Under the pointer a tile took a 4% grey over its white, which landed on the page's own grey round it, so the tile seemed to sink into the
    page. Now it stays white and lifts with the house elevation level 2, the hover the house pressable cards use (the template galleries',
    the featured cards'). Only the Dashboard's tiles use this look (`StatTile look="card"` with a press); every other tile is unchanged. Touch
    unchanged (no hover). Code: `components/om/stat-tile.module.css`. Shot: `25-dash-tile-hover-1440.png` (the first tile hovered).
26. **Dashboard: a card head's ✦ Maison AI and ⋮ slide in on hover; at rest its fact sits at the right edge** (Dane's ask, Pipeline: "by
    default, push the "20 open" to the right … when hovered, push it to the left … slide transition"). At rest the ✦ and ⋮ were invisible
    but held 64 px of room, so "20 open" (and Needs your attention's tabs) stopped short of the card's edge. Now at rest they take no room and
    the fact ends at the card's right padding (24 from the edge, measured on all six cards). On hover, keyboard focus in the head, or while
    the ⋮'s menu is open, the ✦ and ⋮ slide in over 150 ms (the house toggle motion) and push the fact 64 px left. Reduced motion: no slide.
    Touch (768, 390) unchanged: the ⋮ stays visible and holds its room. The ghost already shares the same class, so it rests the same.
    Code: `components/dashboard/cards/cards.module.css`. Shots: `26-dash-card-tools-rest-1440.png` · `26-dash-card-tools-hover-1440.png` ·
    `26-dash-needs-hover-1440.png`.
    - For Vicky: reverses the calm pass's "invisible but holding their room at rest, so nothing in the head moves" (comment in
      `components/dashboard/cards/card-frame.tsx`); the head now moves on hover, on purpose.
27. **Reports › Leads: picking a filter no longer crashes the page** (bug fix, found by the full regression on 2026-12-05, probe ul-lc).
    Choosing a member, source or property type in Filters turned the page into "Something went wrong". The cause was older than this round:
    the Filters window hands each change to the page as it happens (REG-464), and the report page rebuilt what it gave back as a fresh copy,
    so the same filters were applied again, render after render. React only warned about it until change 24's segmented button (its toolbar
    checks its surroundings on every render) made it a crash. Now the page applies nothing when the filters are the same, so neither the
    warning nor the crash happens. Nothing visible changes. Code: `components/leads/insights/insights-view.tsx` (`applyFilters`). Checked:
    ul-lc 57/57, ul-la, ul-lb, insights-head, pm2-s45a green.

## Full regression, 2026-12-05 (Vicky's yes, relayed by Dane)

All 324 probes on a fresh base (migrate + restore), this branch at 021926ac, four workers, 10:06 → 13:07: **270 green, 54 red.** Each red
was read and, where unclear, run again on the build before this round (c16cae50). After fix 27 there is no red left that this round
broke by accident; the rest are probes written for what this round deliberately changed, or reds that were already red before it.

- **Already red before this round** (same result on c16cae50): bh-fx5, cf2, cr-r4, pm-e, pm2-s20, pm2-s27, r206, ur-pj; dane-p6's
  other step.
- **"AI credits" renamed to "AI tokens"** (c16cae50, the last commit): fixes720, cr-r1, cr-r3, cr-r5, os-f, pm2-s04, pm2-s23, pm2-s31,
  pm2-s42b, pm2-s46a, pm2-s46d, sd-q, ux-p6.
- **The bell (8–16):** it opens on its first tab, the closed and deleted rows sit under the second, it is 480 wide: c9a, cs, dane-p5b,
  kb-r2, pd, pm2-s18, r19-e, td-door, ux-p7. Checked in the code: the closed rows still show, with "it was deleted".
- **The snackbar grows to its words (9):** a message that used to wrap in 344 now fits one line, so it shows for 4 s, not 8 (the house
  rule for one line): dane-p6, k1, rbh. For Vicky: say whether a failure message should keep 8 s.
- **Suggested to-dos' one button (10):** uhs.
- **The Needs-attention drawer's chips (17):** dash-d2.
- **To-dos (18–19):** bh-fx1, kn-kb, pm2-s46c, rwd-w2, ux-p3.
- **Leads (20–22):** r18-w, r19-d, r19-h1, rl-l3, rwd-c1, sd-l, ux-p2.
- **The card heads' ✦ and ⋮ hidden at rest (26):** dash-d1, dash-d3, cdash, bh-fx3, bh-fx4 (they press the ⋮ without hovering first).
- **Needs the preview flag** (run without it, as the house notes say): pm2-s44o.

Each needs its probe restated "(Dane's review 2026-12-04, a deliberate change)" once Vicky approves the change it checks.
