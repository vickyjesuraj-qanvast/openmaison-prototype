# Lane LD: the sales side (Leads, a lead's page, To-dos, Meetings and Chat), proposed

These moves keep every 1.0 feature and every house rule: nothing is lost, one filled button, calm at rest. A move marked **changes the mock** touches a mocked surface at 1440.

## 1 · One "needs me" strip for the sales day (closes LD-05, LD-06, LD-17, LD-39)
**The problem:** the Owner's blockers are spread out and hard to see. Approvals sit in a lavender sentence on /tasks, imported leads to review sit in a grey line below the 18th row, the To-dos counts are bare icons, and the Leads scope pill's attention rows repeat Filters' quick filters.
**The proposal:** use one row of attention-tone count pills (the house `ScopePill tone="attention"`, always spelled out) under the header of Leads and To-dos:
- **Leads:** "To review · 9", "Overdue follow-ups · 2", "Not opened yet · 1". These are the phone's "6 to call today" pill, at every width.
- **To-dos:** "Approvals · 8" (Owner and Admin), "Overdue · 2", "Today · 6", "Unassigned · 12".
- A pill shows only while its count is above 0. It is filled purple only once picked.
**What it removes or merges:**
- Filters' duplicate quick filters go; Untouched for 90 days moves into the pill menu.
- The approvals sentence and the review line become pills. Each pill opens the same place it opens today, with `?from=`.

## 2 · Scroll ends that read as ends (closes LD-02, LD-03; the team's ask d)
**The problem:**
- Every footed surface (the Move stage window, the Assign popover, the lead form, import, review, the filters, Return Lead and phone sheets) keeps its foot shadow at the end.
- End gaps vary from 8 to 49 px.
**The proposal:**
- `useOverflow` measures "more below" by default (today's `untilEnd`).
- `Sheet`, `Dialog`, `Drawer` and the board column share one end pad: 24 px on desk; 32 px plus `env(safe-area-inset-bottom)` on a phone sheet.
- This is one change in the house pieces and reaches about 15 surfaces.

## 3 · A lead's Overview that follows the stage (closes LD-01, LD-09, LD-10, LD-11, LD-12, LD-13). **Changes the mock.**
**The problem:** a New lead offers about a dozen purple actions, the header repeats the info column, and "Recent activity" is two months stale.
**The proposal:**
- **The cards follow the stage.**
  - New and Contacted: the brief, Open to-dos and Lead stages.
  - Met: the Quotes card joins them.
  - Quote Sent: the Contracts card joins.
  - The other empty cards fold into one quiet line, "No files or questions yet". Their doors stay in the quick links.
- **The header's chips go on Overview**, where the info column says the same things. They stay on the other tabs, where the column is absent.
- **The cards say each fact once and correctly.**
  - "Recent activity" is the Activity tab's first four rows.
  - The to-dos card reads "Open to-dos · 1", with no date in its head.
  - The Files card counts files only.

## 4 · One Move stage window for every width (closes LD-08, LD-14, LD-15, LD-25, LD-26)
**The problem:** the Met step differs between desk and phone (Remarks vs Notes, a required When vs "Now"), a log has two screenshot drops, a read-only log looks like an empty form, and "Save" hides the move.
**The proposal:** one field model and one set of words for both widths.
- When defaults to now and shows a "Change" link.
- Where is a set of chips.
- The field is called "Notes" everywhere, including the Notes & logs tab.
- One drop both fills the log and keeps the screenshot.
- A read-only log prints its values with "—" for empty ones and the …Near dates, and its foot says "Close".
- The primaries name the move: "Save & move", and "Add 1 to-do and move".
- The On hold and Lost subtitles name the lead.

## 5 · Rows and cards: calm at rest, one tool under a finger, 44 targets (closes LD-04, LD-18, LD-19, LD-20, LD-21, LD-29, LD-31)
**The problem:** kanban cards show their tools at rest, a touch tablet shows a purple Edit on every row, and money, empty values and dates are formatted differently in each view.
**The proposal:**
- Kanban cards rest their "+ New to-do" and assign tools as table rows do, and keep them visible under a finger.
- Under a finger a row keeps only its ⋮, with Edit inside it, as the phone card does.
- Every view uses `moneyCard`, skips empty parts in its meta line, and shows "—" in empty cells.
- The Creator column is sized to its longest real name, or becomes faces only.
- A due date's colour is body text for today and red for overdue, at every width.
- The phone contact icons (Copy, WhatsApp, Copy email) get the house 44 hit area, as the Edit pencil already has.

## 6 · Popovers that behave like one system (closes LD-07, LD-27, LD-28, LD-38)
**The problem:**
- Two row popovers can be open at once.
- Escape steps back instead of closing.
- An old snackbar sits over a new modal.
- The Assign popover scrolls with room to spare.
**The proposal:**
- One anchored popover open at a time, through one popover host; opening another closes the first.
- Escape closes a popover whose composer is empty.
- Snackbars clear when the view changes or a modal opens.
- Popover lists grow to the viewport before they scroll.

## 7 · To-dos opens like Leads (closes LD-30)
**The problem:** in the standard studio, To-dos opens on All, with done rows and no divider, while Leads opens on Open.
**The proposal:** To-dos follows `listsOpenOn`: Open in the standard, All for a studio whose knob says so. An All list gets the one divider row before done work.

## 8 · One home for meetings and activity (closes LD-32, LD-33). **Changes the mock.**
**The problem:** a held meeting is listed in two tabs under two names, and a lead keeps Activity as a tab while a project keeps it in the ⋮.
**The proposal:**
- **Meetings:** the Meetings row is the record, and Notes & logs shows it as a linked line.
- **Activity:** it moves into the lead header's ⋮, as the project's did (REG-6503). The Overview card's ↗ stays its door.
- **The tab strip:** it drops from 9 tabs to 8, so it fits a tablet held upright without scrolling.

## 9 · Plain words in the small places (closes LD-16, LD-22, LD-23, LD-24, LD-34, LD-35, LD-36, LD-37)
- "New lead ▾", with a chevron like every other New ▾.
- The review modal's bulk "Approve 6" is outlined, so one filled button remains, and its dates drop this year.
- The Kanban view keeps the scope, or says why it changes.
- A name typed by hand is kept as typed.
- "Assign members" everywhere it appears.
- Chat uses two tags (Client and Team), and its empty pane says "Pick a conversation".
- The scope sheet is titled "Show".
- The column resize hint uses the house Tooltip.
