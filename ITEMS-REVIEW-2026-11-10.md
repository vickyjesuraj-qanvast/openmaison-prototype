# Items review — Dane, 2026-11-10

Dane's round on the quote editor's **Items** section. Dane brings the fixes as he comes across them; each lands here as it is
built. Every change below is visible, so each waits for Vicky's approval before it merges. Branch `uat-dane-2026-10-01`, nothing
committed. No REG numbers are taken: they are Vicky's to give if he keeps it.

A field guide to what Items already does: https://claude.ai/artifact/5UrhctRL8XW7KEJqhW7ka6

## Changes made

1. **The Markup box fills its cell while you edit** (bug fix). On an active row the Markup box shrank to its figure (32px) and
   cut it ("S$0.("), while Cost and Unit price filled their cells. The box is sized to its figure on purpose so "(x%)" can sit
   beside it (REG-417), but the active row hides "(x%)", and the mock (1271:40867) draws the active Markup box 134 wide like the
   others. Now, on the active row only, the box takes the cell (`.row[data-active] .cell .markupBox` in `items-table.module.css`);
   at rest nothing moves. Covers the graded (E1 / E0) markup too, which uses the same box. Shots:
   `design-source/verify/items-review-2026-11-10/01-markup-rest.png` · `01-markup-focus.png`.
2. **A saved name starts with a capital** (Dane's ask, behaviour change). "bathroom cabinet" → "Bathroom cabinet" when the name is
   saved: Enter, Tab or clicking away. Applies to a line's, part's, sub-line's and section's name, typed in the row or on the phone
   card, and to a new line typed into the Add Item box. Only the first letter changes; a name whose second letter is already a capital
   ("iPad", "eSIM") stays as typed. An existing lowercase name is capitalised the next time someone clicks into it and leaves, without
   typing; a locked quote's names are never touched. Code: `capitalFirst` in `lib/quotes/items-model.ts`, applied in `patchItem` and
   `create` (`items-section.tsx`) and through a new optional `tidy` prop on the shared `TextCell` (`cell-input.tsx`, used only by the
   name cell in `item-row.tsx`). Shot: `02-name-capital.png`.
   - For Vicky: names already saved in lowercase, and names that arrive by Paste lines, the Price book or an uploaded quote, are not
     changed; say if they should be.
3. **A saved description starts with a capital too** (Dane's ask, follows 2). The same rule as the name: "test writing a description"
   → "Test writing a description", on the row's description field, the phone card and the description dialog. A formatted
   description capitalises the first letter of its text, inside any opening tags (`<p><strong>wall</strong>` →
   `<p><strong>Wall</strong>`). "iPad…" stays as typed; an existing lowercase description is capitalised the next time someone clicks
   into it and leaves; a locked quote shows no description field, so nothing changes there. Code: `capitalFirstHtml` beside
   `capitalFirst` in `lib/quotes/items-model.ts`, applied in `patchItem` (`items-section.tsx`) and as `tidy` on the description cell
   (`item-row.tsx`). Shot: `03-description-capital.png`.
   - Left alone on purpose: a formatted description that opens with a non-breaking space (`&nbsp;tiles`) keeps its lowercase.
4. **A line shows its picture box only when it has a photo** (Dane's ask, layout change at the desk). Before, every line had the 64px
   box: a photo, else an icon (set automatically from the Price book item's type: cart = Purchase, tools = Labour), else a dashed
   "add image" box. Now a line with no photo shows no box and its name starts where the box was, so long names fit (e.g. "Plumbing
   works, kitchen and bathrooms" no longer cut). A photo is added from the line's ⋮ › **Add image…** (**Change image…** once it has
   one, *invented copy*), which opens the same menu the box gave: Upload Image · Use Icon. The photo's box then shows on that line,
   and still opens that menu. Column settings › *Show images* still turns every box off. The phone cards already showed photos only;
   their ⋮ › Add image… opens the photo picker. A locked quote's ⋮ doesn't offer it. Nothing stored changed; the print is untouched.
   Code: `item-row.tsx` (the box only with `item.thumb`; the menu anchors to the ⋮ when there is no box), `table-menus.tsx` (the row),
   `RowMenuAction 'image'` in `lib/quotes/items-model.ts`, `item-cards.tsx`. Shots: `04-no-empty-boxes.png` ·
   `04-add-image-menu.png` · `04-photo-shows.png`.
   - Dane's calls: the ⋮ only, no hover button; photos only, no new saved setting.
   - Why: see *For Vicky: the line's picture box (change 4)* below.
5. **More room between the tree's elbow and a line's words** (Dane's ask, follows 4). The elbow stops 2px short of where a line's
   content starts (40 · 68 · 96 by depth, REG-2526), which was the picture box's edge; with no box the name and description met it.
   Line rows now start 8px further in (48 · 76 · 104), so there are 10px between the elbow and the words, and a photo row keeps the
   same gap. Sections and a line that holds parts keep their place, so each fold stays over its guide; the touch grid (tablet held
   sideways) keeps its own indents. A child line's words now line up with its section's name. CSS only, `items-table.module.css`.
   Shot: `05-branch-gap.png`.
6. **Remove image** (Dane's ask, new action, *invented copy*). There was no way to take a photo off a line: the image menu had only
   Upload Image · Use Icon, and the only removal was a side effect (picking an icon, or changing Kind on the phone, clears the photo).
   Now:
   - **Desk:** the photo's menu (click the photo, or ⋮ › *Change image…*) ends with **Remove image**, in the house danger tone after a
     divider, shown only when the line has a photo.
   - **Phone and tablet:** the line's sheet shows **Remove image** beside *Change image* (under its *More* fold).
   - Both take the photo off and say **"Image removed"** with **Undo** (the table's own Undo, like *Unlinked from the Price book*).
     A locked quote refuses it as it refuses every edit. Only the line's photo goes; the file stays in the lead's Files.
   Code: `removeImage` in `items-section.tsx` (handler `onRemoveImage`, typed in `item-row.tsx`), `ThumbMenu onRemove` in
   `table-menus.tsx`, `LineFields onRemoveImage` in `item-cards.tsx` (+ `.imageActions` in `item-cards.module.css`), the tablet
   pane in `items-table.tsx`. Shots: `06-remove-image-menu.png` · `06-remove-image-undo.png` · `06-remove-image-phone.png`.
   - For Vicky: Use Icon and the phone's Kind still clear a photo silently; that goes with the *Use Icon* call in the note below.
7. **Expand fills the screen edge to edge** (Dane's ask, reverses part of REG-434). The expanded Items card sat on the page's grey
   ground with 24px all round and rounded corners (REG-434: "the canvas' ground, the section's 24 all round"). Now the card is the
   whole screen: no padding, no frame, square corners, the toolbar at the very top. It gives the table 48px more width and height.
   Nothing else in the layer changes (Collapse, Preview, Escape, the scrolling body). Expand stays desk-only (≥1025, P-07), so the
   phone's 16px rule left in the stylesheet doesn't come into play. CSS only, `.fullPage.fullPage` in `items-section.module.css`.
   Shot: `07-expand-edge-to-edge.png`.
   - For Vicky: REG-434 is your call ("a full page modal similar to the current quote editor modal window"); this takes the margin
     away. The house xxl modal keeps 48 on every side, so Expand now differs from it on purpose: it is a working view, not a dialog.
8. **Room under the summary in the expanded view** (Dane's ask, follows 7). Scrolled to the end, the summary (Issued by · By trade ·
   the totals card) had 22px under it, so it met the screen's foot and the Maison AI button sat over the totals card's Margin line. In
   the expanded view only, it now has 96px under it, so the totals card ends ~125px above the foot, clear of the button. The normal
   page keeps its 22, since the next section follows there. CSS only, `.fullPage .below` in `items-section.module.css`. Shot:
   `08-expand-bottom-room.png`.
9. **A line under the two bands** (Dane's ask). "Your client sees" and "Internal · never printed" floated over the column heads with no
   rule between them. Every band cell now draws the table's own 1px line (`--om-color-surface-variant`) along its bottom, so the names
   read as titles over their columns. The band keeps its height. CSS only, `.band .cell` in `items-table.module.css`. Shot:
   `09-band-rule.png`.
10. **The frozen ⋮ column has its edge again** (bug fix). The right-hand column that holds each row's ⋮ is frozen, and the other
    columns scroll under it, but it had no rule (`border-left-width: 0`) and leaned on its scroll shadow alone. On the internal block's
    grey that shadow is all but invisible, so figures ran under the ⋮ with no edge ("S$10,84"). It now keeps the house frozen column's
    1px rule at rest (CLAUDE.md › Listing: "1px inner border at rest, shadow only while scrolled sideways"), on the head, the band and
    every row; the shadow still adds while there's more to the right. The section's foot keeps none (REG-2529, one straight row).
    The column stays 72 wide. CSS only, `items-table.module.css`. Shot: `10-frozen-actions-rule.png`.
    - **…and its shadow runs the column's full height** (bug fix, Dane's follow-up). The scroll shadow showed only on the band at the
      top. The shadow is drawn just outside the cell (REG-2530's strip), and every table cell clips its overflow; the band's cells are
      the only ones that don't. The ⋮ cell holds its button alone, so it now lets its shadow show (`overflow: visible`). Shot:
      `10-frozen-actions-shadow.png`.
    - **…on one edge, not two** (bug fix, Dane's follow-up). Once the shadow showed, it read as a second line 3px left of the rule: the
      strip starts 4px left of the cell, made for the wide Total's 4px rule. On the ⋮ column it now starts at its own 1px rule, so
      mid-scroll there is one line with the shadow on it, and scrolled to the end one plain line. Shots:
      `10-frozen-actions-one-edge-mid.png` · `10-frozen-actions-one-edge-end.png` (2x).
    - For Vicky: the wide frozen **Total** (where Total is the frozen column: a touch tablet's grid, a phone held sideways) uses the
      same strip inside the same clipping cells, so its shadow likely never shows on rows either. Not touched here; worth a look.

## Found while walking "Adding lines" (not fixed — kept for Dane or Vicky)

Walked at 1440 on a scratch copy of `local.db`, quote OM-10001 (Olivia Martinez). Desk only; the phone's adds not walked yet.

1. **Two Price book pickers that don't match.** The Add Item box's type-ahead (`AddItemRow` in `items-table.tsx`) shows thumbnails,
   price · vendor · cost and saved sections, no folders or filters. The *Price book* link opens `price-book-dialog.tsx` with Items ·
   Sections tabs, folders, kind chips and ticks. Same book, two looks.
2. **"New item" doesn't say what it adds.** With "tile" typed the button still reads *New item*; Enter with nothing highlighted
   quietly adds a line named "tile".
3. **One act, several names; one button twice.** *New item* (Create ▾), *Add Item* (the box), *+ Add item* (section foot),
   *Add item below* (row +). *New section* is a toolbar button and also in Create ▾.
4. **Create ▾ offers less than the row +.** Create: New item · New section · From Price book. Add several… and Paste lines… only
   live in the row + menu and the section foot.
5. **The row + menu mixes adds with a change.** Nine rows; *Break into parts* changes the current line rather than adding one.
6. **After adding by typing, focus stays in the Add Item box** (by design, for listing). Pricing the new line needs the mouse.
7. **Paste lines reads oddly when empty.** The grey example text looks like pasted content; the button says *Add 0 items*.
8. **Add several makes blank lines all named "Item"**, each to be renamed.
9. **The type-ahead's "Price book items (3)" head** is large and bold, unlike the house menu group titles.

## Notes for Vicky

### For Vicky: the line's picture box (change 4)

**The ask.** Show a line's picture only when the line has one. Drop the type icons (cart, tools) from the Items table, and add a
picture to a line only when it needs one.

**Why.**

1. **The icons say nothing new.** Today 130 of the demo's 149 lines show an icon. It is set automatically from the Price book item's
   type (cart = Purchase, tools = Labour, and Design, Fee, Delivery). That type is already in the Type column, so the icon repeats a
   column. A designer reading the table doesn't need it to tell lines apart; the name and description do that.
2. **The client never sees them.** The icons appear only in the quote editor and the Price book list. No printed quote, Preview,
   client link (`/quote`, `/confirm`), signing page or portal draws them (checked in the code: `ITEM_KIND_ICON` is used only by
   `components/quotes/editor/items/*` and `components/company/price-book/price-book-items.tsx`). They decorate the studio's own
   screen, not the quote the client gets.
3. **They cost room on every row.** The 64px box sits in front of every name, so long names get cut ("Bathroom tiles, supply and
   in…"). Without it, names read in full and the table looks calmer: the eye goes to names and figures.
4. **A real photo still matters, and keeps its place.** A photo is something the client may see on the print (QP1: before, after or in
   its own column). A line with a photo still shows it in the table, and clicking it still opens Upload Image · Use Icon.
5. **Adding one stays one step away.** ⋮ › *Add image…* opens the same menu the box gave. *Show images* in Column settings still
   switches every box off. Nothing stored changed, so this can be undone by reverting the screen code.

**What it costs.**

- **It moves away from the mock.** 1260:31357 draws the box on every row. This change is a design call against it, so it needs your yes.
- **A row with a photo no longer lines up with one without.** The names start at two different places in the same section.
  Dane prefers that to an empty box on every row; the alternative is to keep the box's space (empty) so names stay aligned.
- **_Use Icon_ is now a dead end.** A line's icon and its Type are one stored field (`quote_items.icon`), so picking an icon only
  changes the Type; no icon appears on the row. Dane's view is that the icons are unnecessary, so the cleanest follow-up is to
  **drop Use Icon from this menu** (the Type stays editable in the Type column and *Edit all details*). The other options are to rename
  it "Set type", or to add a saved "show the icon" setting per line (an additive column).
- **The Price book's item list still shows the icons.** Not touched; this round is the quote's Items only.

- **Qty sat under "Internal · never printed"** on OM-10001 (its saved column order puts Qty after Type and Print group). Qty
  prints, so the band looks like it follows column position rather than what prints. Not in this round's area; not touched.
