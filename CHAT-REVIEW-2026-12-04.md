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
