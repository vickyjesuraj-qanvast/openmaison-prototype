# Lane ST — the back office (Settings · Templates · Finance), proposed

Nothing here is built. Each move keeps 1.0's features and the house rules: nothing lost, one filled button, calm at rest. The Settings
pane and the template editors are not Figma mocks (One Settings 2026-11-27 and REG-485… were drawn from Vicky's pages and the Claude Design
artifact), so no move below changes a Figma mock at ≥1025. Moves 2 and 3 change surfaces that REG entries drew, so they need a register line.

---

## Move 1 — The Settings list gets a head that matches the main header (the team's ask b)

**Problem.** The list's search is a full field under "Settings", and the list has no divider. The main header's rule stops where the list begins.

### Today, measured (Demo Studio and Urban Home, Owner; the same in both)

| Width | Pane | "Settings" head | Search field | First group | Main header (beside it) | Header rule |
|---|---|---|---|---|---|---|
| 1440 × 1024 (mouse) | x 68, 240 wide, y 8–1016, sticky | h2, y 8–76 (68), padding 0 16, 20/24 bold, text box y 30–54 | DS SearchBar outlined md, x 80–296, y 76–112 (216 × 36), 14 px | title y 120, first row y 152 | x 308, 1124 wide, y 8–76 (min-height 68), padding 16 24, h1 20/24 bold, text box y 30–54 | 1 px inside stroke at y 75, x 308 → 1432; **none on the pane** |
| 1025 × 800 (mouse) | 240 wide, y 8–792 (the list scrolls inside) | same | same (216 × 36 at y 76) | y 120 | x 308, 709 wide, same 68 | y 75 |
| 1024 × 768 touch | 200 wide | same | 176 × **44** at y 76–120, 16 px | y 128 | x 268, 748 wide, 68 | y 75 |
| 768 × 1024 touch | 200 wide | same | 176 × 44, 16 px | y 128 | x 268, 492 wide, 68 | y 75 |
| 768 (mouse) | 200 wide | same | 176 × 36, 14 px | y 120 | 492 wide | y 75 |
| 390 phone | the list is a page | PageHeader L1 "Settings", y 60–120 (60), padding 12 16 | 358 × 44 at y 136–180, 16 px | y 188 | — | the header's level-1 |
| 844 × 390 phone sideways | the list is a page | PageHeader y 8–76 | 720 × 44 at y 100 | y 152 | — | y 75 |
| 320 | the list is a page | 60 | 288 × 44 at y 136 | y 188 | — | — |

Both titles already sit on the same line (text box 30–54). What differs is the rule (the header draws it, the pane doesn't) and the field
standing where the rule would run (its top stroke at y 76). Shots: `shots/ST/b-before-{desk,desk1025,tablet,tabletUp,tab768m}-{profile,quotes}.jpg`,
`b-before-{phone,phoneSide,narrow,tabletUp}-list.jpg`.

### The change, exactly (desk and tablet: the pane)

1. **The head row.** `.head` becomes a flex row, `min-height: 68px` (the header's own), `padding: 0 var(--om-spacing-3) 0 var(--om-spacing-4)`
   (16 left, so the title stays at x 84; 12 right), `align-items: center`, `gap: var(--om-spacing-2)`. The h2 "Settings" takes `flex: 1`.
2. **The icon.** The house `IconButton` — `icon="search"` (in `public/fonts/ICONS.txt`, line 211; `close` is line 52), `variant="bare"`,
   `size={36}`, `iconSize={20}`, `label="Search settings"` — inside the house `Tooltip` "Search settings" with its key hint "/" (no hint on touch).
   At 1440 / 1025 it stands at x 260–296, y 24–60; at 768–1024 at x 220–256. Under a finger it keeps the house 44 overlay (REG-312), as the
   gallery's 36 squares already do (measured 42–44 hit areas).
3. **The divider.** The head draws the header's own inside stroke, the same declaration as `page-header.module.css` `.header::after`:
   `box-shadow: inset 0 calc(-1 * var(--om-border-1)) 0 var(--om-color-surface-variant)`. Its bottom is y 76, so the rule lands on **y 75** —
   one line from x 68 to x 1432, through the pane's own right rule. The top-left corner keeps the pane's radius 8.
   Like the header (REG-331), the head takes `--om-elevation-level-1` only while the list under it is scrolled (`useOverflow` on `.groups`, or
   `useStuck`); at rest the hairline alone.
4. **The search row goes.** `.search` is removed from the pane; the groups start 8 under the rule (y 84 instead of 120 — **36 px back** at a
   desk, **44 px** on a touch tablet), which nearly fits the whole list at 1025 × 800 (ST-29).
5. **On press.** Reuse `ToolbarSearch`'s fold (components/om/toolbar-search.tsx — the glyph is the box, folded; REG-354 · 375) with one additive
   prop, `fold="always"`, so it folds at every width. The glyph leaves; the DS SearchBar takes the head row from x 80 to x 296 (176 wide at
   768–1024), vertically centred (y 24–60 at a desk; 44 tall at y 20–64 under a finger, typing at 16); "Settings" steps aside
   (`data-om-search-open`, the toolbars' own hook) and is still the nav's name (`aria-label="Settings"`). Motion: the title fades and the field
   grows from the glyph's place on `--motion-toggle`; with reduced motion it simply appears. The divider never moves.
6. **While typing — unchanged.** Results replace the groups live, grouped by row (`settingsHits`); ↑ ↓ walk them, Enter opens one, a card
   result opens its row at the card with the focus (today's code, settings-list.tsx:87–145).
7. **Leaving.** Esc with words clears them (the groups come back, the field stays open); Esc on an empty field folds it and puts the focus
   back on the glyph. The field's own × clears. A blur with an empty field folds it (ToolbarSearch's `onBlurCapture`); a blur with words keeps
   them — nothing typed is lost. Opening a result clears and folds.
8. **Nothing found.** Keep today's words, the studio-wide search's own: `Nothing matches “{q}”` (role="status",
   `data-testid="settings-search-empty"`). The ask's "No setting matches" would be a second wording for the same state — if Vicky prefers it,
   log it as invented copy and change the studio-wide search's too, so there is one.
9. **Keys.** "/" is the registry's `find` ("Find on this page"). The list registers its field with `useSearchTarget(ref, reveal)` as a
   **fallback** target — an additive option that answers "/" only when no other target is registered — so on rows with a search of their own
   (Templates' galleries, Price book Items · Sections, Plan › Usage, Client portal › Clients) "/" keeps going to the row's search, and on every
   other row (Profile, Roles, Menu, Lead management, Questionnaire, Meetings, Quote rules, Project rules, Finance rules, Studio notifications,
   Integrations, Members) it opens the list's. Don't take ⌘F: it is the browser's Find, and a studio owner expects it there. ⌘K already finds
   every setting (the list's hits are ⌘K's own entries). `g s` stays "Go to Settings".
10. **The ghost.** `SettingsListGhost` (settings-list.tsx:223–249) draws the head the same way: the title and an inert 36 bare square in the
    glyph's place, the same `.head` class with its rule, and no search row — the ghost already draws the list itself (REG-708), so changing the
    one head keeps the loader (`CompanyGhostFrame`, `app/settings/loading.tsx` through `SettingsGhost`) and the page identical. Captured today:
    the ghost's field stands exactly where the page's does (`shots/ST/ghost-desk-members-loading.jpg`).

### The phone (≤767) and a phone held sideways

There the list is a page of its own, under the PageHeader "Settings"; there is no main header beside it to match. **Keep the 44 field as the
page's first row** (it is the page's content, not chrome, and it already types at 16 with a 44 clear). Don't add a glyph to the header: the
phone's top bar already holds a search glyph (the studio-wide search), and a second glyph 60 px under it would be two doors that look alike for
two different searches. The ghost (`SettingsListPageGhost`) stays as it is.

**Removes / merges:** the pane's search row (36–44 px), the missing divider. **Closes:** ST-09, ST-10, ST-29 (in part).
**Register:** a new REG line (user-directed, the team's ask) and `fold="always"` + the fallback target as additive props.

---

## Move 2 — "Waits on you" in one unmistakable look (the team's ask c)

**Problem.** An approval is grey 12 px in the Settings list, purple text in the Price book, a yellow chip in its grid, a ribbon on a template card,
a disabled filled button in the editor and a yellow Tag in Finance; on a phone the Owner can't approve a template at all.

- **One state look:** the DS outlined Tag, yellow, "Waiting for approval", on every list, card and editor top bar (Price book list and grid,
  template cards and rows, the template editor, Finance) — the tone map REG-6540 already names.
- **One count look:** what waits on you is the house count badge (the tab badge's pill, 14 px), not grey text: Settings' rows ("Templates ①"),
  folder cards ("Show flats · 1 template · 1 waiting"), the gallery pill keeping its word at every width ("1 approval", never "1").
- **One door:** the Settings count opens the gallery already filtered to Waiting for approval (`?filter=awaiting`), and Back returns.
- **Approve anywhere:** the phone's read-only template view carries the review bar — the note, Request changes, Approve and publish (the one
  filled button, in a foot).
- **Calm in review:** for an approver the editor drops the hint band and the disabled filled button; the review bar is the one purple surface.

**Removes:** four of the five state looks, the disabled-button-as-status, a press into a folder. **Closes:** ST-02, ST-03, ST-04, ST-12.

---

## Move 3 — Finance lists open on what needs doing

**Problem.** Costs and Client payments open on "Status: All" in stored order: paid first, the ones to approve or chase at the bottom; on a sideways
tablet the status and the verb are off the edge.

- Open items first with the house divider row before the done ones (`listsOpenOn`, REG-6454); a sort by head drops the divider.
- Kind chips count what is open: "Supplier bills · 3", "Invoices · 4".
- Every cost table gets the touch-tablet set Client payments has (REG-5376): low columns `tabletHidden`, status + next step frozen at the end.
- One money voice: "S$ 4,888.00" (the house space; REG-1388's cents kept), so a figure reads the same on every tab.

**Removes:** scrolling past history to find work. **Closes:** ST-05, ST-06, ST-19, ST-28.

---

## Move 4 — Every scroll ends visibly (the team's ask d)

**Problem.** A dialog's or drawer's foot keeps its shadow at the end (only the New ticket form opts out); the Settings pane is cut at 1025 × 800
with no sign of more.

- `useOverflow({ untilEnd: true })` becomes SurfaceFoot's default (dialog.tsx, drawer.tsx); the 1 px top rule stays always (REG-322).
- The 32 px after the last field (measured on the PO sheet) becomes the house end padding for every scroller: dialog, drawer, sheet, pane.
- Panes that scroll inside themselves (the Settings list, the template editor's left pane) fade their bottom edge while more is below
  (`useEdgeFade`).

What I measured as right already: page ends at 1440 leave 111–138 px under the last item (FAB clearance); the phone's Settings list page clears
the dock by 80 px; Profile's phone save bar has no shadow and clears the last field by 97 px; the template editor's paper ends 32 px above the
window.

**Closes:** ST-08, ST-29.

---

## Move 5 — Toolbars that fit beside the pane at every width

**Problem.** At 768 the Templates and Price book toolbars are cut by the Settings frame — their ⋮ is unreachable.

- At 768–1024 a library toolbar keeps: the approvals pill, New ▾, the search glyph and the ⋮; New folder and the List/Grid switch fold into the
  ⋮ ("View: Grid", "New folder"), the record-tab rule's order (REG-6700…6873). Wrap under the title only if that still doesn't fit.
- Names before counts: a folder's name wraps to two lines before it is cut.
- The template editor's Page / Edit drawer toggles get the top bar's lane below 1200.

**Closes:** ST-01, ST-25, ST-26.

---

## Move 6 — A Settings row starts with the setting

**Problem.** Each module opens with 2–4 lines of preamble (one of them the same "Your profile" door everywhere), three save models live side by
side, and the copy uses stored words.

- One sentence (FoldText on a phone) and Related; "Your profile" lives once, in the studio menu, where it already is.
- One save model per card kind: live cards say "Saved" (inline or the house snackbar); a form card uses the header's SavePair — no second
  pair inside a card (Document numbers).
- Display words only: Quote rules' sentence through `quoteStatusLabel`; the "gst" search names the GST switch on Profile.
- Rest the row tools: Edit wording and the credit ⋮ wait for the pointer (`.restTool`); a column that only says "—" rests.

**Closes:** ST-13, ST-16, ST-17, ST-18, ST-24.

---

## Move 7 — The ≤1024 scale, applied to the back office

**Problem.** On a touch tablet the lane's sentences are 12 px and its fields type at 14; a sideways phone keeps desk chrome.

- Under a finger at ≤1024: card descriptions and list heads at body-m (14), TextField and every search at body-l (16) — the Settings list's own
  rule (settings-list.module.css:81–88) applied house-wide.
- A sideways phone is a phone: SavePair shows the phone's save bar; Finance folds its search into the chip row and lets the header scroll away.
- Dialog heads stay 64; the form's one-line help moves into the body as FoldText.
- A date in a card's meta never breaks.

**Closes:** ST-11, ST-21, ST-22, ST-23, ST-30.

---

## Move 8 — One template editor, in house words

**Problem.** Two editor frames (← vs crumbs + Done + ✕), one tab named like a Settings door and wrapping at 1440, and this year's year in every
"Saved …".

- Every template editor takes the quote template editor's frame: ←, the name, its state Tag, Saved, the tools, one primary. Done is the only
  exit on a desk too (as on a phone, REG-7403).
- The third tab says what it sets on one line ("New quotes", REG-569).
- `savedLabel` and Integrations' stamps through the `…Near` helpers.
- A pointer to a place the reader can't open (Accounting's "Settings › Integrations") is not shown.
- The Plan tile's comparison is its minor line, sentence case.

**Closes:** ST-14, ST-15, ST-20, ST-27, ST-31.

---

## Move 9 — The second studio's own facts

Urban Home Design's Profile carries Demo Studio's email, website, socials, review link, UEN and address. Give it its own (a repair rule, then
`db:baseline`), so a prospect shown the second studio sees one studio. **Closes:** ST-07.
