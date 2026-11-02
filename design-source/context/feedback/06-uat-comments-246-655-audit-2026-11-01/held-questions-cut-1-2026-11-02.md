# Cut 1 — what may still change (2026-11-02)

**For:** Yash's team, porting 1.0 into 2.0 in round 6.

**What Cut 1 is:** main as committed on 2026-11-02. It holds:
- the restore (`921dbd8a`);
- the studios' UAT rows 246–655 for **Quotes**: round 1, then waves A · B · C, REG-3600…4043, migrations `0117`…`0120`;
- **Leads & tasks** and **Projects on the move wave 1** (PK1): REG-4044…4050 · 4120…4135 · 4160…4173 · 4200…4214 · 4240…4253. No migration.

**What this list is:** every place the build took a recommended answer that Vicky or the studios haven't confirmed yet. Vicky's rule for this round
was to build each open point to its recommendation and hold every question for one list at the end. Each item below works today as described,
but **may change** once Vicky and the studios answer.

**Port these last**, or port them knowing they may move. Everything not on this list is settled.

Each item gives the UAT row (or the proposal), what 2.0 does now, and the open question. Search the register (`design-source/REGISTER.md`) for the
row number or the words to find the change and its code.

---

## 1 · Quotes — Vicky's open calls

### The first wave's answers — settled
His 16 answers of 2026-11-01 are built (`decisions-2026-11-01.md`). Nothing from round 1 (QP1 · QP2 · QS1 · QS2) is open.

### Revision marks (wave A, R5)
- **526: a description-only edit counts as a change.** It carries a mark in every look: the grid's tag, Version History's counts, the summary's
  "description changed". The narrow alternative: only the One colour look reads description changes.
- **Removed lines show struck in the cards in every look.** Before, the cards left them out; they now follow the print.
- **The "Changes in" chips row sits on the table's top row**, not in the Items card's head, because there is no room there at 1440.

### What the client sees vs internal, and markup (wave A, R6)
- **The Total column is no longer frozen at the right edge** where the table splits into "Your client sees" and "Internal"; only ⋮ stays frozen.
  This reverses the 2026-09-16 "Total always on the right" for quotes with a template.
- **The eye on client-facing column heads (REG-497) steps back** where the band shows.
- **Profit on an "Included" cost is reckoned on the cost before GST** (the rule and 1.0), not as Total − Total cost (the drawing's 990.00).
- **Lines written before this round never follow a trade's default markup on their own**; a section markup set on purpose pulls them onto it.
- **A Qty · Unit print column prints the Client qty's words alone** (they carry their own unit, "8+8 ft").
- **One kit fill tints every tinted column**, chosen from Light · Band (not drawn).
- **An empty Client qty shows, in grey, the quantity that will print**, not a "—" (a typed dash means "print nothing").
- **No trade default markups are seeded in the demo.**

### Peer approval and checks before sending (wave A, R7)
- **"Another member on the lead"**: a quote sent to Alex counts as Alex's to-do only. The Owner's Dashboard, chip and badge leave it out; the
  Owner still sees *Waiting for approval* and may approve it.
- **The backup approver (REG-590) still approves any quote** in that mode, beside the Owners and Admins.
- **The Dashboard's verb** on a waiting quote that has checks is **Review** (the checks, then Approve); with no checks, Approve as before.

### Countersign (wave A, R8)
- **Templates with hand-signed columns** (the Letter house style's *No mark*, the demo's Default Quote PDF) print no mark for either side, so a
  countersign shows nothing on their paper. The record, the client's line, Files and the message still say it.
- **Hand-marked yeses wait for the countersign too** (Mark as confirmed / signed with no signed paper attached).
- **The countersigner's saved signature is used even when "Put it on the quotes and contracts I prepare" is off**, because the press is an
  explicit yes per paper.
- **Two banners on a waiting quote at the desk:** the countersign bar above the sent banner.

### A line that holds lines: parts and sub-lines (wave B, B34)
- **Add a part on a line that already has a price:** the line's own figures become its first part, then the blank part (1.0's way).
- **A built-up line's own Discount still applies**, on its parts' total.
- **Company › Price book keeps an item's parts but its item dialog doesn't show or edit them**; a quote's grid is where they change. A later round
  could show "Built from n parts" there (needs a drawing).
- **The drawing's tint on the built-up row is not built**; the bold total and "from parts" carry it.

### The home's areas (wave B, B2)
- **A home with no rooms opens its Home & areas section folded**; with rooms it opens.
- **The "=" box grows to the right** (over Unit and Total), not to the left as drawn.
- **Only Draft quotes follow an area change**; a quote waiting for approval or approved keeps its figures.
- **Home & areas stays editable on a quote past Draft** (the rooms are the home's); that quote keeps its own figures.
- **The Level column shows once any room has a level**; the page said once a second level is used.
- **Vivien Lee's figures are the demo's** (her rooms equal her approved quote's quantities), not the drawing's.

### Two grades on one quote (wave C)
- **The switch, "Graded: Carpentry" and *Change grades* sit on the Items card's first row**, not its head.
- **Link preview cards name the two grades without a figure**, since a link's card has never carried an amount.
- **Mark as confirmed asks twice:** the house question first, then "Which grade did {client} choose?". One dialog later is possible.

---

## 2 · Quotes — waiting on the studios

Built to each proposal's recommendation as the default; the studio's answer may change it.

- **Style ID (521):** a package's `{trade}` is the line's trade, else its section's name; the Rate column repeats the amount on a 1-package row (as
  1.0).
- **Urban Home (617):** which green, and for what (goodwill discounts or E1 prices). The Second accent starts at #008000 and is theirs to set.
- **Revision marks (Urban Home, Style ID):**
  - removed lines: red or black? Built as ink by default, with "Struck in" offering Red;
  - every revision's marks or the latest only? Built as every revision, with "Since the last version" as an option;
  - Style ID's blue: built as this revision only, with "Every version" as an option.
- **Profit:** built on the cost before GST. A studio not registered for GST would want "after".
- **Which internal columns a studio uses daily:** the template's "Items table opens with", all off.
- **Markup entry:** "33%" or "×1.33" are both accepted, and so is "S$95".
- **Contractor per category (Q-B4):** the line's Vendor carries GST on cost. One contractor per section is not built.
- **Peer approval:**
  - "on the lead" means any member assigned (Accounting and Marketing are never on one);
  - self-approval is allowed with a warning;
  - a line with no price warns only;
  - the margin floor starts at 15 %, the studio's own in Settings;
  - roles per project (Q-B5) are not built.
- **Countersign:**
  - who countersigns at Urban Home: default *the member who prepared it*;
  - an empty studio line reads "… signs after you";
  - the project starts at the client's signature;
  - a stamp per company is built, a signer per company is not;
  - WhatsApp and email are both offered.
- **Parts and sub-lines:**
  - the client reads the product's quantity ("8 ft run");
  - GST on a part comes from its supplier;
  - the client never sees parts;
  - one level only;
  - a sub-line takes no number.
- **Areas:**
  - the client never sees them;
  - units are mm², m² and ft² only;
  - walls are one figure per room;
  - a sent quote keeps its figures until revised;
  - measuring at the site visit is not built;
  - cost or sell formulas from areas are not built.
- **Two grades:**
  - only the trades the studio ticks are graded;
  - each grade has its own cost and margin;
  - one pick per quote, no mixing by section;
  - the signed copy shows only the chosen grade (his answer a);
  - two grades, not three;
  - no warning when one grade is always dearer;
  - optional items carry both prices and stay out of both totals;
  - QS1's "under S$ X" rule uses the first grade until the pick;
  - a contract's `{quote.deposit}` uses the first grade's first stage until the pick;
  - a new studio starts from "Standard" / "Premium" with no trade ticked.
- **Rows not built, waiting on the studio:**
  - 420 · 501 · 457 · 634 · 635: ask the studio;
  - 605: later;
  - 287: skipped.

---

## 3 · Leads & tasks — Vicky's open calls

### Reading a screenshot or a photo (LA, rows 369 · 607)
- **A read fills How, When, How it went and the call back; Remarks stays the designer's own words.** 1.0 also pulled a summary into the notes
  and proposed tasks.
- **On a phone the photo row stays under Notes** (Take a photo · Choose a file), read as it goes up; Auto fill sits at the sheet's top.
- **A site visit's or a meeting's photos are kept, not read.**
- **English only:** the stand-in is tesseract.js in the browser. **1.0's vision model belongs in the services slot `picture-reader`
  (`setPictureReader`)** — a developer job for production.
- **An enquiry read from a picture comes in as one row through the import's own steps**, and the person still picks where it lands.
- **The Met log now carries the "Saved to Notes & logs" line and link** as the Contacted log does (393).
- **The leave guard's Save on a Contacted move skips the Suggested tasks dialog.**
- **A reload with something typed in the Move stage window brings the browser's "Leave site?"**, as on every guarded form.
- **No log can be dated in the future**, with a five-minute server grace for a phone whose clock runs ahead (390).
- **The Won split reads red for both under and over 100** ("90 of 100%", "110 of 100%"); the alternative is amber while under (447).

### The backlog, ticks, the AI brief, refresh (LB, rows 458 · 388 · 436 · 631)
- **No default 30-day window on the listing** (1.0 had one). The "Untouched for 90 days" filter and the bulk park clear the backlog instead.
- **A bulk move's bell:** the mover hears nothing; every other member gets one row ("n leads moved to Lost").
- **"Untouched" is a fixed 90 days**, not the studio's own "Untouched leads" delay.
- **The bar's words are "Put on hold" · "Mark as lost"** (the dialogs' verbs), not "Move to On Hold" · "Move to Lost".
- **The kanban keeps drag-to-column and takes no selection.**
- **A phone's bulk bar carries all five actions** (the bar scrolls inside itself on a narrow phone).
- **Up to 5,000 leads a press** (1.0's cap was 2,000); the rest are counted as "left as they were".
- **A ticked task stays in the popover until it closes**, so it can be unticked.
- **The AI brief's scripted figures** ("3.1× more often", "sits in your studio's sweet spot") are the mock's voice, not the records'. They're kept
  for now; a later pass makes them read the studio's records or drops them.
- **Key collection "Later" reads "keys due later".**
- **The Dashboard keeps its 5-minute refresh**; the Tasks pages, Finance › To do and the owner-approvals list refresh on any return.

### Property types, Reports, quieter email (LC, rows 655 · 597 · 608 · 606 · 336)
- **A type has two kinds, *A home* · *Commercial work*.** "Resale condo" stays a Condition, not a type.
- **The checklist, ready-made schedules, schedule AI, planner and Hangouts still read a type by its words** (HDB · condo · landed · commercial).
  A later "family" field per type could fix that.
- **Qanvast's Hangout pages keep the house list.**
- **Custom range is on Reports › Leads only**; Projects, Meetings and Studio health keep their four chips.
- **Studios that already saved notification rules keep them**; a "Use the quieter defaults" press could come later. Per-role email defaults are
  not built.
- **Sent-backs still email their author.**
- **WhatsApp on assignment is on by default**, as Spaces asked — to confirm once their number is live.

---

## 4 · Projects on the move, wave 1 — Vicky's open calls (PK1, rows 604 · 627 · 628, P-1)

- **The Maison AI button can rest on the left edge after a drag** (the mock draws the right only). Hiding lasts the session (sessionStorage).
- **On a tablet the left place is 24 in from the rail.**
- **Lifted off its floor, the button's scroll tuck slides it sideways past its own edge; at its floor it slides down.** The tuck for a control under
  it always slides sideways (REG-4049).
- **A drop within 24 px of the floor rests on the floor.**
- **Where the member just dropped it, it stays in sight until the page next scrolls.**
- **The AI Visualizer's button hides but never moves.**
- **⌘K always lists "Maison AI"**, with the stock `auto_awesome` glyph.
- **The sheet closes on Hide** (the snackbar carries Undo) **and on Show.**
- **Under a finger the button tucks while a control it would hide — a quarter or more of it — sits under its resting place** (REG-4049; it was
  filled buttons only before this round). At a page's top on a phone it is out of sight more often; it returns on an upward scroll.
- **Found on the way, not changed:** focus returns to the button when Maison AI's sheet closes, and a button holding focus never tucks, so after one
  use the tuck waits for a tap elsewhere. A later call is to key it on keyboard focus only.

---

## 5 · Known, not from this round
- `components/quotes/editor/quote-editor.tsx` has three `react-hooks` lint errors (impure calls during render, a ref written in render). They were
  already in `921dbd8a`; `npm run lint` reports them.

## 6 · Not in Cut 1
**Cut 2** follows when the remaining modules finish:
- Projects on the move wave 2 (the project page, Schedule, floor plan, money and conversations on phone and tablet);
- the remaining Projects · Finance · shell · client · Company rows;
- the simplify pass;
- their own open calls.
