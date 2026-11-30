# Home & areas review — Dane, 2026-11-05

Dane's round on the quote editor's **Home & areas** section (UAT wave B, REG-3910…3971). It started from his ideation page,
https://claude.ai/artifact/GS5DLHdabQha5RjVtRbf59 (19 findings, the floor-plan logic, four drawn proposals, seven questions). Dane said
"go ahead with your recommendations", so build steps 1–3 are built, each question answered as the page recommended. Every change below
is visible, so each waits for Vicky's approval before it merges. Branch `uat-dane-2026-10-01`, nothing committed. No REG numbers are
taken: they are Vicky's to give if he keeps it.

## Changes made

1. **The empty home offers ways in** (P-1; findings A-01, A-05, C-02, C-04). The single "Add room" is replaced by up to four doors:
   - **Read the floor plan.** If a file in the lead's Files reads as a plan (by name or folder, the planner's `looksLikeFloorPlan`), it
     is shown with *Read it*. Otherwise, or as well, *Choose a file* or drop a PDF or photo.
   - **From the 3D layout.** Shown only when the lead has a 3D Space Planner layout.
   - **Start from an {HDB 4-Room}.** The usual rooms for the lead's property type.
   - **Add rooms myself** (*Measure rooms myself* since item 17). Today's blank row (`areas-first-room`, same handle).
   Once the home has rooms, the same choices sit in the head's new **Add rooms from…** menu (and the touch ⋮).
2. **Every way in ends in a review** (P-2, `review-rooms.tsx`). The rooms appear in a house Dialog (modal, 800). Each row has a tick,
   the name (can be typed over), the size and its source tag, and the floor area. **Nothing is saved until "Add n rooms"**, which adds
   them all with one Undo and one Activity line. A room already in the list comes unticked ("Already in the list"), so a reading never
   writes over a room. The plan's printed total ("Approx. floor area 90 sqm") shows in the footer to compare against.
3. **Reading a floor plan, by rule, no AI** (`lib/areas/plan-read.ts`, `components/quotes/editor/areas/read-plan-file.ts`). It reads
   the PDF's own text, or the picture reader's text for a photo or a scanned PDF (tesseract, already in the app). Then it pairs each
   room word (MBR · BEDROOM 2 · M.BATH · WC · KITCHEN · YARD · HS…) with the nearest printed size ("3300 x 4000", "3.3m x 4.0m",
   "10'10" x 13'1"", "13.2 m²", "142 sq ft"). It also reads the plan's total and, if printed, its ceiling height. Rooms whose size
   isn't printed take the usual size for their kind and are tagged "Usual size · check". Usual rooms the plan didn't name are offered
   unticked ("Not found on the plan"). Everything runs in the browser and costs no credits.
   - Not built: **measuring rooms off the drawing** when no size is printed (step 4). That needs the developers' model slot
     (`lib/floorplan-3d/service.ts` `readRooms`), which would also need to return room outlines.
4. **The usual sizes are the 3D Planner's own flats** (`lib/areas/sizes.ts` `usualRooms` · `usualFor`), so no number is made up:
   1.0's Quick Start Templates, each room's rectangle, height, doors and windows. The same rule picks the flat as Make a 3D picture
   does (`roomsForType`).
5. **A room is measured as length × width in mm** (Q-01; A-02). New Length mm × Width mm columns sit after the name. While both are
   set, **Floor = length × width** and **Wall = perimeter × the home's ceiling height, less doors and windows** (one door, 0.9 × 2.1 m,
   when they aren't known; the real openings when the room came from a layout or a flat). Both figures show in grey with no box until
   typed over. A typed figure then stays, and the room's ⋮ offers "Work out Floor / Wall from the size" to go back. Typing an area
   directly still works, so rows without lengths behave exactly as before.
6. **The home's ceiling height** (Q-03; A-03). One figure per home (`leads.ceiling_mm`), the planner's 2,600 mm by default, used by
   every worked-out wall. Set from the foot's *Change ceiling height* (a small house Dialog). Changing it moves every worked wall with
   one Undo, and draft quotes' linked lines follow as with any other change.
7. **One unit column with a switch** (Q-02; B-02, B-07). Floor mm² · m² · ft² and Wall m² · ft² (five typeable columns) become one
   column per measure, in the unit picked on the head's **m² · ft² · mm²** chips. The choice is remembered per browser
   (`om.areas.unit`), not per studio as the page suggested. That's simpler; a studio setting would be Vicky's call. Row 500's mm² is
   still one press away. The formula note under the table is gone.
8. **Boxes that look like boxes** (P-4; B-01). Every cell (name, level, lengths, areas) is drawn as a 32px box with a border and a
   placeholder ("Length", "Width", "—") at rest. Hovering darkens the border; typing gives the 2px accent border. Worked-out figures:
   grey, no box. A usual size still to check: dashed amber border. The Items table's resting-invisible `.input` is no longer used
   here (`.box` in `areas.module.css`).
9. **The table reads as a list** (B-03, B-04, B-05, B-06). The name column is capped at 260 (was over half the width), with the free
   width after the figures. **Total row** at the foot of every measure. **Source** column only while some room's figures came from
   the plan, a layout or the usual flat (the house tag `MetaChip`, a fact: green "On the plan" / "From the 3D layout", yellow "Usual size · check", with a tooltip).
   **Used by** only once a line follows some room (no more column of dashes). Each measure's ⋮ now sits on its one column.
10. **The foot says how it works** (C-01). "Floor = length × width. Wall = the room's perimeter × a ceiling of 2.6 m, less its doors
    and windows. Change ceiling height · Type a figure over either to keep your own. · Type = in a line's Qty to make it follow a
    room." The "=" link is no longer said only in the empty state.
11. **A shorter head line** (C-03). "1 room · kept with Olivia Martinez's home, so every quote of it uses these" becomes "7 rooms ·
    floor 67.66 m²" (in the unit picked). The explanation lives in the empty state.
12. **Phone and touch tablet** (≤1024). Cards keep their shape and their m² · ft² lines (the unit switch is the desk's), with the
    size line first ("4,000 × 3,300 mm") and the source tag under them. The room's sheet opens with **Length (mm) · Width (mm)** before the areas. The touch ⋮ carries the ways
    in and the ceiling height.
13. **"Mark the size as checked"** in a room's ⋮ clears the amber "Usual size · check" tag. Typing the room's length, width or floor
    clears it too.
14. ~~A ceiling height per level~~. Built, then **replaced the same day by item 16** on Dane's word: a room's own height is simpler, and
    Level goes back to being a label only.
15. **"Set level" and level pills** (Dane's picks). A room's ⋮ › *Set its level* is now **Set level**, matching the column's name.
    *Set floor level* was not used because it reads close to the Floor area columns. The Level box has no "e.g. Level 2" hint any more.
    Instead, while it's typed in, pills open under it: the levels this home already uses first, then **Ground Floor · Level 1 ·
    Level 2**, plus the next level up once Level 2 is used. They narrow as you type; one press sets the level, or you type your own.
    The pills open through the house `PortalMenu` (so the table's sideways scroller doesn't clip them) with the house `Chips`, and the
    caret stays in the box. On a phone the room's sheet shows the same pills under its Level field.
    - For Vicky: "Ground Floor" is in Dane's title case; the house writes sentence case ("Ground floor").
16. **A Height mm column after Width** (Dane: "the Level column will just be for identification"). Each room can have its own height
    (a false ceiling, a double-height living room, an attic). An empty Height shows the home's **usual height** in grey (2,600 by
    default), and the room's worked-out Wall uses its own height, else the usual. Type a height to set it; clear it to go back.
    *Change ceiling height* is now **Change usual height**: one figure for the whole home, the single box from item 6 renamed. The
    foot line: "Wall = the room's perimeter × its height, less its doors and windows. An empty height is the usual 2.8 m." Rooms
    from the 3D layout or the Planner's flats bring a height only when it differs from the usual. The phone's room sheet has a
    Height (mm) field ("Empty = the usual 2,600"); cards show "4,000 × 3,300 × 3,200 mm" when a room has its own height. Heights take
    1,500 to 10,000 mm.

17. **The empty state's words say "measurements"** (Dane, 2026-11-06: "not clear enough … what the purpose is"; his pick A of two drafts).
    Heading "No room measurements yet for {first}'s home"; the line "Add each room's size once. We work out its floor and wall areas,
    and every quote for this home can use them. In a line's Qty, type = and pick a room — the quantity then follows that room's
    measurements and updates when they change."; the doors **Upload a floor plan** ("We read each room and its measurements from the plan." — Dane's follow-up the same day: the title says
    "Upload", the "You check them" sentence dropped; the review dialog still opens before anything is saved),
    **Start from typical {HDB 4-Room} sizes** (item 21) ("Rooms with typical measurements, marked so you know to check them against the real home.", its button
    "Use these rooms" — Dane dropped the room count from both), **Measure rooms myself**. Buttons, handles and the section's name ("Home & areas", used on the lead's page, Activity and
    the lead form too) unchanged.

18. **An "Optional" chip in the section's head** (Dane, 2026-11-06). The house `MetaChip` as a fact (sentence case), on the head's
    right side (a phone's screen bar too) while the home has **no rooms**. It says the section is a help, never a step. Once rooms
    exist it goes, at every width (Dane: on a phone it cut the bar's "6 rooms · floor …" subtitle).

19. **The unit switch is the house segmented button** (Dane, 2026-11-06), as Tasks' "All · Leads · Projects" (`SegmentedButton` from
    the DS), in place of three separate chips. Same choices m² · ft² · mm², same handle `areas-unit`, same saved unit. Desk only, as
    before (a touch screen still has no switch in the head).

20. **Add a measure moves into a ⋮ at the end of the head** (Dane, 2026-11-06, his pick A of three: "ceiling area is most likely
    similar to floor area … skirtings they can find other ways"). Not removed — 1.0 keeps custom columns (row 577, REG-3954) and it is
    the only way back for a hidden Floor or Wall. The desk's head is now the unit switch · Add rooms from… · Add room · ⋮; the ⋮ holds
    *Add a measure* (same handle `areas-add-measure`, opens the section first when folded) and *Show {Floor / Wall} again* for each hidden
    one (`areas-bar-show-*`, one press, no dialog). Touch unchanged (its ⋮ already held Add a measure). Probes that press
    `areas-add-measure` as a head button now open the ⋮ first.

21. **"Usual size · check" reads "Typical size · check"** (Dane, 2026-11-06, his pick of four), to match the empty state's "typical
    measurements". With it: the tag's hover ("A typical size for this kind of home…"), the door "Start from typical {HDB 4-Room} sizes",
    the floor-plan review's note "No size printed · a typical size". Unchanged: "Mark the size as checked", "Usual rooms for …" in Add rooms
    from…, "Usual height".

22. **The Source column goes; a reminder to measure takes its place** (Dane, 2026-11-06: "part of their job scope to measure everything
    as accurately as possible"). A yellow notice above the rooms (desk and touch; the yellow tag's tokens) while any room is on a typical
    size: "{n} rooms still use typical sizes. Measure each room on site and type its length and width." (one room: "…Measure it on site…"),
    `areas-check-reminder`; it counts down and goes once every room has a size typed or is marked as checked. Each such room keeps its
    dashed boxes and gets a ⚠ after its name (table and phone card; tooltip "Typical size — measure it on site", `areas-typical`). The
    green "On the plan" / "From the 3D layout" tags leave the table and cards (the review dialog keeps all three). Handle `areas-source`
    is gone from the table — probes reading it need restating. **Left for Vicky:** a send-check warning when a quote line follows a room
    still on a typical size (Q-05 below).

23. **"size" reads "measurements" in the reminder** (Dane, 2026-11-06): the notice "{n} rooms still use typical measurements. Measure
    each room on site…" (one room: "…uses typical measurements. Measure it on site…"), the ⚠'s tooltip "Typical measurements — measure on
    site", and the room's ⋮ "Mark the size as checked" → **"Mark measurements checked"** (same handle `areas-room-checked`).

24. **No "checked" any more — a room stops being typical only when it is measured** (Dane, 2026-11-06: "remove checking of measurements to
    keep it simpler"). The room's ⋮ loses "Mark measurements checked" (handle `areas-room-checked` gone; the ⋮ is Work out… · Set level ·
    Remove room). Typing a room's length or width clears its ⚠ and dashed boxes — **including typing the same figure again** (a typical
    size that turns out right; the box commits a retype, and `updateRoom` clears `source = 'usual'` on an unchanged size). Tabbing through
    without typing changes nothing. Words that offered checking now say measure: the usual-rooms review's subtitle ("measure each room on
    site and type its length and width"), the tag's hover ("…measure it on site"); the Activity / snackbar line for a retyped typical size
    reads "{room} measured". The server's `checked` patch stays (unused), so nothing a client sends breaks. Supersedes the "marked as
    checked" parts of items 21–23.

25. **The reminder becomes a dismissable note** (Dane, 2026-11-06: "just as a note to user and is dismissable; when dismissed, hide the
    icons beside the room label"). Same words, now a quiet note: the page's grey (`surface-bg`), secondary text, the rooms' ⚠ (same glyph and
    colour) and an **Okay** text button at its end (`areas-check-dismiss`). Dismissing hides the note and every ⚠ by a room's name (table and phone cards) and the
    dashed orange edges on typical measurements (Dane's follow-up) for that home, remembered per browser (`om.areas.noteHidden`, the leads' ids; kept in memory when storage is refused). A retype still counts as measured with the marks off.
    Nothing brings the note back once dismissed — a question for Vicky whether new typical rooms should.

26. **The room's ⋮ column is frozen at the right edge** (Dane, 2026-11-06). Head, rows and the Total row's last cell are sticky (`.pinEnd`),
    with a 1px rule at rest and the mirrored frozen shadow only while columns run past the frame and it isn't scrolled to its end (the
    Tasks table's touch-tablet rule; the frame carries `data-overflow` / `data-at-end`). At 1440 with Floor and Wall the table fits, so
    only the rule shows. The ⋮ is centred in the 56 column (no side padding), so its 36 hover plate stays clear of the rule.

27. **The review dialog loses its source tags** (Dane, 2026-11-06). The "Typical size · check" / "On the plan" / "From the 3D layout" column
    is gone from "Check what we read"; at a desk each row is tick · name (its size under it) · **what we found** in a column of its
    own ("No size printed · a typical size" / "Not found on the plan" / "Already in the list", `.reviewWhy`) · floor. On a phone the
    finding stays on the size's line (no room for a fourth column). `source-tag.tsx` is deleted (nothing uses it now); `SOURCE_LABEL` /
    `SOURCE_HELP` stay in `lib/areas/sizes.ts`, unused.

28. **One Create ▾ in the head** (Dane, 2026-11-06: "combine this together, something like the Items section's Create"). "Add rooms from…"
    and "+ Add room" become one outlined **Add ▾** (`areas-create`, the Items card's Create ▾ with its chevron; labelled Add on Dane's word): *New room* (`areas-add-room`, opens the
    section first when folded) · divider · *Read a floor plan…* / *Read {file}* / *Rooms from {layout}* / *Usual rooms for {flat}*. The
    desk's head is now the unit switch · Add ▾ · ⋮. Touch unchanged. Handle `areas-add-from` is gone and `areas-add-room` is now a
    menu row — probes pressing either as a head button need restating.
29. **"+ Add room" under the last room** (Dane, 2026-11-06: "something like the Tasks list"). A line between the rooms and the Total —
    the DS Link, primary, leading `add`, as Tasks' "New task" foot (902:26450) — adds a room at the end and puts the caret in its name
    (`areas-add-line`). It stays at the left while the table scrolls sideways. Desk only (a phone's cards keep their own Add room).
30. **Add a measure moves into Add ▾ as "Other measurements"** (Dane, 2026-11-06). Add ▾ is now *New room* · *Other measurements*
    (`areas-add-measure`, opens the section first when folded, then the same "Add a measure" dialog) · divider · the read / usual rows.
    The head's ⋮ shows only while Floor or Wall is hidden, and holds just *Show {Floor / Wall} again*. The touch ⋮'s row reads
    "Other measurements" too. Supersedes item 20's ⋮.
31. **The dialog says what it is for** (Dane, 2026-11-06: "the field label is not clear enough"). Title **Other measurements**; field
    label **What else to measure**; helper "For example Ceiling or Skirting. Every room gets a table column for it, which you fill in." (the
    old one said m² and ft² only, while the unit switch also has mm²); button **Add measurement**. Same handles. Invented copy.
32. **A press on the folded head opens the section** (Dane, 2026-11-06). On a folded Home & areas, the unit switch (even the unit
    already chosen), Add ▾ and the ⋮ open the section first, as the Add ▾ rows already did (REG-4565's rule). Desk only.
33. **A folded section hides the unit switch** (Dane, 2026-11-06). Folded, the head shows only Add ▾ (and the ⋮ while Floor or Wall is
    hidden); the switch comes back when the section opens. Supersedes item 32's press on the switch. Desk only.
34. **The Room column reads "Room / Area"** (Dane, 2026-11-06). The table's first column head only; the phone's room sheet keeps "Room".
35. **The review's size in its own column** (Dane, 2026-11-06). In "Check what we read" — the same dialog for a floor plan, the 3D
    layout and the usual rooms — a desk row is tick · name (200, was 280) · size ("6,000 × 4,400 mm", 168) · note · floor area. A phone keeps the size
    and note on one line under the name (no room for a fourth column).
36. **A read plan's review says the sizes can change later** (Dane, 2026-11-06). Subtitle: "Read from the words on the plan — check
    each room before adding it. You can still change its measurements after." Invented copy.
37. **The typical rooms' review title** (Dane, 2026-11-06): "Usual rooms for an HDB 4-Room" → **"Typical room measurements for an
    HDB 4-Room"** ("a landed house" for a landed home). The Add ▾ row (and the touch ⋮) reads **"Typical measurements for {flat}"** —
    the full wording broke "4-Room" across two lines even at 320 — and the Add ▾ menu is now the house detail width (320, was 240).
38. **The typical-measurements note in the house's soft yellow** (Dane, 2026-11-06). Background `tertiary-yellow-variant2`, words
    `on-tertiary-yellow-variant` — the AI credits card's warn note and the listing's review banner (was the page's grey). Icon unchanged;
    **Okay** in the same yellow-brown words (was the primary purple), at rest and on hover.
39. **The note's words** (Dane's copy, 2026-11-06): "{n} areas use typical measurements, check them on site and adjust where needed."
    (one: "1 area uses typical measurements, check it on site and adjust where needed.")
40. **The section is "Measurements"** (Dane, 2026-11-06; was "Home & areas"). Inside the quote editor only: the card's title, the
    section tabs, the phone's section list, the head's menus and ⋮ label, the table's name for screen readers, and the save snackbars
    ("Added 11 rooms to Measurements"); then, on Dane's yes, the lead page's info row ("Measurements"), the lead form's area-size helper
    ("… changed in a quote's Measurements section") and the Activity lines ("changed Measurements — …", "added 6 rooms to Measurements",
    the link "See Measurements"). Route key `areas`, `?section=areas` and every handle unchanged. Probes that read "Home & areas" and
    need restating: `responsive-quotes/verify-rq-k1.cjs`, `uat-655/verify-us-sq.cjs` · `us-sq-pure.mts` · `verify-uq-land3.cjs` · `verify-uq-b2.cjs`.
41. **"floor area" in the summaries** (Dane, 2026-11-06). The section head's line "11 rooms · floor area 93.28 m²" (was "floor"), and the
    review's foot "11 of 11 rooms · floor area 93.28 m²" to match.
42. **The Measurements table follows the Items table** (Dane, 2026-11-06, his picks from a reviewed proposal; desk only, the phone's cards
    unchanged). Built:
    - **Column settings**: the Items table's tune button (`areas-columns`) and the shared drawer — show / hide and order, per member
      (`om.columns.quote-areas`); no pins, no dragging a column head. Room / Area stays. **Floor and Wall now hide here, per member** (his
      pick): the head ⋮'s "Hide Floor" is gone, the desk's ⋮ beside Add (Show Floor / Wall again) is gone, the dialog's Show again buttons
      are phone-only; a measure the studio added keeps Delete in its head ⋮. A home hidden before shows Floor / Wall again on the desk.
    - **Ticks and the bulk bar**: a leading cell with the drag handle and a tick (select all in the head), the Items table's bulk bar:
      **Set level** (a small dialog with the level pills) · **Copy** (the ticked rooms' visible columns as rows for a sheet) · **Delete**
      (one Undo). Server `deleteRooms`.
    - **Paste from a sheet**: ⌘V of a block in any cell fills from that cell across the visible columns and down the rooms; rows past the
      last room become new rooms; a header row is skipped; a length under 100 reads as metres. And Add ▾ › **Paste rooms…** (`areas-paste`):
      a window to paste rows into, read by their header (or name then length, width, height), then the usual review. `lib/areas/paste.ts`.
      Note: pasting goes by the visible columns, so with the Level column showing, a row of name · length · width lands its length in Level.
    - **Fill down**: the Items table's corner square on a focused Level / Length / Width / Height / measure cell — drag it over the rooms;
      ⌘D takes the room above's value. One write, one Undo ("Changed n rooms"). Server `changeRooms` (also paste and Set level).
    - **Sums in a cell**: "3000+600" (or "=3000+600", ×, ÷, brackets) in a length or a figure, as the Items cells.
    - **Room / Area frozen at the left** with the tick column, its edge shadow while scrolled sideways.
    - **Drag a row by its handle** (the Items table's row drag; ticked rooms go with it); the order is saved (`orderRooms`) and the "="
      room picker follows it. Quiet, no snackbar.
    The server's cell write is shared (`planPatch` in `app/leads/areas-actions.ts`). No migration. Probes `verify-uq-b2.cjs` and
    `verify-us-sq.cjs` press handles that moved and need restating.
43. **A + column after the last column** (Dane, 2026-11-06: "like the Items table"). The Items table's Add column (`add_box` in a 52
    column, tooltip and label "Add other measurements" on Dane's word, `areas-add-column`); here it opens Other measurements, since a new column is a new measurement
    (Items' opens Column settings).
44. **Units in brackets, in their own case** (Dane, 2026-11-06). Heads read "LENGTH (mm)" · "WIDTH (mm)" · "HEIGHT (mm)" · "FLOOR (m²)" ·
    "WALL (m²)" (ft² / mm² as switched; added measurements alike), as the Items table's "GST (%)"; the copied rows' header row matches.
45. **The table wears the Items table's look** (Dane, 2026-11-06, his picks "like Items" and "edge to edge"). Edge to edge in the card (the note
    and the help line keep their padding), head 52, 1px column rules (none round the ×), cells p16 at the side, Room / Area with the
    Items ITEM column's 4px divider, the hovered row's 10 % primary wash (frozen cells too; not while dragging), the totals as the Items
    sum row (2px rule, the page's grey). **Values are plain text at rest**: a box shows on the pointed-at cell and on every box of the row
    being typed in (reverses the round's B-01 "a box at rest"); worked-out figures stay grey without a box. **A typical size now reads in
    the note's yellow-brown** instead of a dashed amber box. Rows are 56 (Items' are 72 because of the picture).
    Fixed the same day: the head cells fit the 52 head (they were 56, and the frozen heads' white hid the first row's line under
    Room / Area and the ⋮).
46. **The unit switch moves into Column settings** (Dane, 2026-11-06). Its first section, **Area units** (the drawer's eyebrow, the same
    m² · ft² · mm² switch, `areas-unit`), then a rule, then Manage columns. The head is now Column settings · Add ▾. Supersedes item 33's
    folded-head rule for the switch.
47. **"Floor area" and "Wall area"** (Dane, 2026-11-06). The table's heads ("FLOOR AREA (m²)", "WALL AREA (m²)"), Column settings and the
    copied rows' header; a measurement the studio added keeps its own name. The measures' names elsewhere (the "=" picker, Activity,
    the phone's cards) are unchanged.
48. **Narrower measure columns** (Dane, 2026-11-06): as wide as the head's words (Floor area 149, Wall area 141 at m²; were 199 / 190), never under 120; a measurement the studio added keeps room for its ⋮.
    A measurement the studio added takes a wider allowance so its name and its ⋮ both fit ("WINDOW (m²)" was cut at 143, now 158).
49. **The help line and the usual height move into Column settings** (Dane, 2026-11-06). After Area units: **Usual height** — a Height (mm)
    box saved on leaving it or on Enter (the home's usual height, shared by every quote for this home, as before; 1,500 to 10,000), then
    the two help lines ("Floor area = length × width. Wall area = …" · "Type a figure over a worked-out one … type = to make it follow a
    room."). The line under the table and its "Change usual height" link are gone on the desk (the phone keeps ⋮ › Usual height). The
    table now ends the card, as Items does (no padding or rule under the Total row).
50. **The Total row on white** (Dane, 2026-11-06): the sum row's grey read as the page below the card; it keeps its 2px rule above.
    And the table's bottom corners follow the card's rounded ones (the Total row's square cells sat over the curve).
51. **Column settings without drag and drop** (Dane, 2026-11-06). Show / hide only: no handles, the help reads "Toggle columns you want to
    see.", the table keeps its own order (an order saved earlier is ignored), Room / Area's switch rests on and can't be turned off.
    **Touches the shared drawer** (`components/om/column-settings.tsx`): an additive `reorder` prop (default true, every other table
    unchanged) and a locked column's switch disabled when there are no pins (no table had that case before).
52. **"Table settings"** (Dane, 2026-11-06). The drawer and the head's tune button read "Table settings"; no help line at the top; the
    sections spaced apart (20 above and below each rule). The shared drawer took two more additive props, `title` and `help` (defaults
    "Column settings" and on, every other table unchanged).
53. **The how-to line moves to the card's top** (Dane, 2026-11-06). "Floor area = length × width. Wall area = …" is gone; "Type a figure
    over a worked-out one to keep your own. In a line’s Qty, type = to make it follow a room." is a full-width band under the card's top
    bar (the Items card's note line, `printNote`, with an ⓘ; `areas-tip`), above the yellow note. Desk only.
    Then on his word it reads only "In an Item line’s Qty, type = to link that item to the measurements below." Later (his words): "In the Items section, type = in an item line’s Qty to link it to the measurements below."
54. **Table settings' order** (Dane, 2026-11-06): Manage columns · **Default internal height of property** (was Usual height, then Default height of unit) · **Area unit preference**
    (was Area units). The shared drawer took one more additive prop, `after` (sections after Manage columns; other tables unchanged).
55. **The head's summary only while folded** (Dane, 2026-11-06): "11 rooms · floor area 93.28 m²" shows beside the title when the section is folded, not while it is open (as General info's line).
56. **Added columns are exclusions** (Dane, 2026-11-06, his answers Q1–Q4 as recommended). A band over the heads names the groups —
    **Dimensions** (Length · Width · Height) · **Area** (Floor area · Wall area) · **Exclude** (every added column, then the ⊞) — the Items
    table's band. Each exclusion is taken off one area (`NamedMeasure.from`, Wall when unsaid; the shape JSON, no migration): **Add exclusion**
    (the ⊞, Add ▾ and the touch ⋮; the dialog "What to exclude" + "Take off: Floor area · Wall area"), its head ⋮ › "Take off the floor / wall
    area instead" (`setExclusionArea`) · Delete. Its figures read with a minus ("− 1.20"). **Floor area / Wall area read after the room's
    exclusions** with what was taken off in grey under them; typed into, the area before them. **A line's Qty follows the area after
    exclusions** (`valueOf(room, m, shape)` in `resolveRef` and the "=" picker); the lead's Area size stays the floor before them.
    **Q2:** a room with a wall exclusion of its own takes no door-and-window allowance — neither the standard door nor the openings a typical
    flat's or a 3D layout's room came with (its own exclusions say what comes off). The phone's card gains "Excluded: Windows − 1.20 m²", the
    room's sheet shows "− Windows". The lead page's rooms line: Floor / Wall after exclusions, exclusions with a minus. Copy writes
    exclusions as negatives. Activity: "Windows taken off the floor area". No home had an added measure in the demo data or the baseline.
    Note for Vicky: a typical room's planner openings can be large (Living / Dining 20.58 m²), so its first wall exclusion can raise its
    Wall area (33.50 → 52.88 with Windows 1.20).
    Fixed the same day: the band's group rules sit on the heads' own column rules (they were a pixel off), and Exclude takes the free width
    after the ⊞ so its name never crops when the home has no exclusion yet.
57. **Units on the band, columns fit their heads** (Dane, 2026-11-06). The band reads "DIMENSIONS (mm)" · "AREA (m²)" · "EXCLUDE (m²)"
    (ft² / mm² as switched); the heads below are the words alone (Length · Width · Height · Floor area · Wall area · an exclusion's name).
    Length / Width / Height are 104 (were 132); the area and exclusion columns as wide as their words, never under 104. Supersedes item 44's
    units on each head (the copied rows' header keeps its units).
58. **The working behind Floor area / Wall area, and his option 2** (Dane, 2026-11-06: "all these should be communicated in the UI").
    **Option 2:** the door-and-window estimate stays when a wall exclusion is added; the exclusion is taken off as well (reverses item 56's
    Q2 rule — the working now shows both, so the studio sees any double count). **The working:** an ⓘ at the start of each Floor area /
    Wall area cell (on the row under the pointer, the row being typed in, always on touch) opens a small panel (the house PortalMenu, on
    hover or a press): "Wall area · Living / Dining — 20.8 m around × 2.6 m high 54.08 m² · Doors and windows (estimate · typical
    measurements) − 20.58 m² · Windows − 1.20 m² · Shown in the table = 32.30 m²" (the estimate names its source: one door · typical
    measurements · the 3D layout · the floor plan; a typed figure reads "Typed by you"). The phone's room sheet shows the same lines under
    the Floor and Wall fields. `lib/areas/working.ts` (`areaWorking`, `workFigure`).
59. **Table settings › Exclusions** (Dane, 2026-11-06; his words: section "Exclusions", switch "Door and window estimates", "Typical
    measurements or what the 3D layout came with. Turn it off to enter only your own exclusions." — the first wording below was ours). After Default height of unit: a switch
    **"Take off an estimate"** — "One door per room, or what typical measurements or the 3D layout came with. Turn it off to take off only
    your own exclusions." On by default (as before). Off: no estimate comes off any room's wall area, the working drops its estimate line,
    every wall is worked out again with one Undo (`setOpeningsEstimate`; the home's `AreaShape.noOpenings` in the shape JSON — the home's
    setting for every quote, like the default height; no migration). Activity: "stopped taking a doors and windows estimate off the walls".
60. **Duplicate in the bulk bar** (Dane, 2026-11-06). The ticked rooms' bar reads Set level · Duplicate · Copy · Delete. Each ticked room is
    copied right under itself with everything it holds (size, own height, openings, typed figures, exclusions, level, where it came from),
    named "Kitchen (copy)", then "Kitchen (copy 2)"; a copy of a copy counts on from the original's name. Snackbar "2 rooms duplicated" with
    Undo, one Activity line ("added 2 rooms to Measurements"); quote lines stay linked to the room they read. Refused past 60 rooms
    (`duplicateRooms` in `app/leads/areas-actions.ts`). Words: the Tasks bar's "Duplicate" / "n tasks duplicated"; "(copy)" is invented copy.
61. **A room's ⋮: Duplicate, and "Remove"** (Dane, 2026-11-06). The row's ⋮ (and a phone card's) reads Set level · Duplicate · Remove,
    the Items row's words ("Remove room" was ours; the phone's room sheet's foot button says "Remove" too). Duplicate copies that one room
    under itself, as item 60 (`duplicateRooms`). **For Vicky:** `design-source/verify/uat-655/verify-uq-b2.cjs` names "Remove room" in a
62. **A room's sheet in three groups** (Dane, 2026-11-06). Under Room (and Level), the phone's room sheet reads in the table band's groups,
    each with its caption and a rule between: **DIMENSIONS (mm)** Length · Width · Height (the "(mm)" moves from each label to the caption) ·
    **AREA** Floor area · Wall area with their working (labels now the table's column names; the unit stays on each label because a field can
63. **The typical rooms' review subtitle** (Dane, 2026-11-06): "From the 3D Planner’s flats — measure each room on site and type its length and
    width" → "Data on dimensions taken from the 3D Planner tool." (his words).

64. **"Minus off", and an info button on Exclude** (Dane, 2026-11-06). His word "Minus off" replaces "Take off" in an exclusion's head ⋮
    ("Minus off the floor area instead" / "…the wall area instead") and in the Add exclusion dialog's caption. The snackbar after a move and the
    Activity line still say "taken off" (not asked). An ⓘ (the house `InfoTip`, 24) left of the band's "EXCLUDE (m²)": hover shows, a tap
    says it in the snackbar: "Parts to minus off a room’s floor or wall area" (invented copy, one line —
    the house tooltip is single-line). The band is no longer `aria-hidden`, since it now holds a button.

65. **An exclusion and its area, tinted** (Dane, 2026-11-06). In a room that has an exclusion, that exclusion's cell and the cell of the area
    it is minused off (Wall area, or Floor area when switched) take the soft yellow of the typical-size note
    (`--om-color-tertiary-yellow-variant2`). Only those two cells, only in that room: heads, the Total row and rooms without the exclusion stay
    white (his correction of a first try that tinted the whole columns). Hover keeps its purple over it; a ticked row keeps its own colour.
    Exclusions on both areas tint the same yellow (his ask).
66. **Rename an exclusion; "Remove" for Delete** (Dane, 2026-11-06). An exclusion's head ⋮ reads Rename · Minus off the … area instead ·
    Remove (was "Delete test"). Rename opens "Rename exclusion" (one box, "What to exclude", the name as it is); Save waits for the server and
    keeps the dialog open with the rule when refused (an empty name, Floor / Wall, a name the home already has: "Wall is already a measure of
    this home"); then "Renamed test to Kitchen island" with Undo, and Activity "renamed the exclusion test to “Kitchen island”". The
    figures and the item lines linked to it stay (they read its id). On a phone (no column heads) the Measurements ⋮ lists "Rename {name}"
    and "Remove {name}" per exclusion, named there because it holds every one. (`renameMeasure` in `app/leads/areas-actions.ts`, change kind
    `measure_renamed`; all copy invented.)

67. **Merged with Cut 9 (2026-11-09)**. Vicky's Cut 9 (REG-5359…5361) lets an added column be a measure of its own that takes nothing
    off (the band's "Other"). Items 60–66 were laid on top of it: Vicky's ⋮ rows take Dane's word ("Minus off the floor area", "Minus off
    the wall area", "Take nothing off" as **"Minus off nothing"**, the dialog's Take off caption and its Nothing chip as "Minus off");
    Rename works on both kinds (the dialog reads "Rename measurement · What to measure" for one of its own); the tint and the ⓘ are for
    exclusions only; the phone's room sheet gains an **OTHER** group between Area and Exclude; Vicky's room-name pills and the Level
    pills' press guard stay in the sheet; Vicky's locked-quote rule on the how-to band stays, with Dane's new words. **For Vicky:**
    "Minus off nothing" is our wording of his row, check it.
68. **"Optional" as plain words** (Dane, 2026-11-11). The head's right side on a home with no rooms read "Optional" in the house fact chip
    (`MetaChip`); it now reads "Optional" as plain 14/400 words in the ink colour, the type of Terms' "Show in client view", no chip
    (`.optionalWord`, handle `areas-optional`).

### Data (additive)

Migrations `drizzle/0126_dane_home_areas.sql` (`lead_rooms.length_mm · width_mm · openings_m2 · floor_own · wall_own · source`,
`leads.ceiling_mm`) `drizzle/0127_dane_level_ceilings.sql` (`leads.ceiling_levels`, **unused** since item 16 replaced it; kept because migrations only
add) and `drizzle/0128_dane_room_height.sql` (`lead_rooms.height_mm`). `floor_m2` / `wall_m2` still hold the figure in force, so every reader, the lead's Area size and every linked
quote line are unchanged. New server actions in `app/leads/areas-actions.ts`: `addRooms` (several rooms, one Undo), `setCeiling` (the home's usual height),
`layoutRooms`. `updateRoom` takes `size` · `worked` · `checked`. Undo carries the new fields and the ceiling. No repair rule and no
baseline change: existing rooms have no lengths, so they read and behave as before.

## Vicky's answers (7 Nov 2026, all as recommended)

Every note below is settled, built in Cut 9 (REG-5350…5365):

- **Invented copy:** approved as written.
- **Q-05:** built. Send warns about lines following a room on typical measurements (REG-5350 · 5351). A warning, never a block.
- **Q-06:** free while it reads by rule; the note for a model is in the services registry (REG-5358).
- **A-04, C-05, C-06:** built (REG-5355 · 5356 · 5357). **A-06:** skipped on his word; the review dialog already shows every size.
- **Older probes:** restated at the merge and at Cut 9.
- **The tokens:** your three portal stylesheets use real tokens (`--om-color-on-tertiary-*-variant`, which exists). The lint's new `unknown-token` rule proves it; the tokens that really drew nothing were elsewhere and are fixed (REG-5381 · 5383 · 5384).
- **Side-by-side PDF plans:** no action; every reading goes through the review.
- **Beyond your list:** a measure can be its own figure again, not only an exclusion (REG-5359). "Take off: Floor area · Wall area · Nothing". Your exclusions stay as you built them.

## Notes for Vicky

- **Invented copy** throughout: the doors, the review's words, the source tags, the foot line, the ceiling dialog. All are marked
  `(invented copy)` in the code.
- **Q-05 (a guessed figure can't go to a client) is not built.** The send checks still don't look at "Usual size · check" rooms.
  Adding it touches `lib/quotes/send-checks.ts`, outside this section.
- **Q-06 (credits for a model read)**: nothing is charged; the prototype has no model read.
- **Not built from the findings**: A-04 (room names to pick from while typing a new room; the usual-rooms door covers most of it),
  A-06 (a "bigger than most rooms, check the unit" note), C-05 (Level and Enter-to-add are still hidden), C-06 (sent quotes' frozen
  figures still said only in the phone sheet).
- **Older probes will need restating** for the deliberate changes: `design-source/verify/uat-655/verify-uq-b2.cjs` reads the five
  unit columns ("Floor mm²", one column per unit) and the old empty state. Not edited, since `design-source/**` is Vicky's.
- **Found on the way, not touched:** `--om-color-tertiary-yellow-variant` / `-green-variant` aren't real tokens (the real ones end in
  `-variant1` / `-variant2`), yet `components/portal/client-access-panel.module.css`, `components/portal/bell.module.css` and
  `components/portal/project/project.module.css` use them, so those fills draw nothing.
- **A plan with rooms side by side in a PDF** is paired left to right by line order (the PDF's text has no positions here). A photo's
  words have positions and pair by distance. Odd layouts may pair wrongly, which is why everything goes through the review.

## Checked

Production build on :3011 against a scratch copy of the demo data (`local.db` untouched), Playwright at 1440 and 390 (touch): a
sample text PDF read into 9 rooms, the review, Floor 13.20 / Wall 36.07 for 4,000 × 3,300, a typed width moving Floor, a 2.8 m
ceiling moving every worked wall, the level pills, a room's own 3,200 height moving only its wall (and back when cleared), the ft² switch, Vivien Lee's six typed rooms unchanged, the phone's cards. Type check, eslint and
`npm run design:lint` clean. Screenshots in the session's scratchpad.
