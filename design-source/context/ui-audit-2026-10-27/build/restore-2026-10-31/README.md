# The restore (2026-10-31): everything the calm UI build removed, back

**His word.** On 2026-10-31 Vicky read the list of what the calm UI build removed (`../removed-list.md`, R-01…R-379) and said: "actually bring
back everything it had and solve this issue because i feel there are a lot of things missed while we did this which i don't want to lose
anything." So every row comes back, whatever its class or its "Recommend". "This issue" is the list's touch note: the house tooltip never
opened under a finger. It now answers a tap.

The same day he decided three calls:
- **A signed quote keeps what the client signed.** "What your client sees" is read-only on a signed quote, as its template is (RS4a).
- **The deleted "Copy of Default Quote PDF" stays as it is.**
- **His 29 Oct picks stand:** the ✕ on Deleted leads' band and the import wizard's second Import history link stay off.

The contract the packages worked to is `brief.md`. In short:
- Each thing returns where it was, at the same widths and in the same states, with its old handle, in today's words.
- A calm-build stand-in that would now show the same thing twice in the same spot goes. One that is a second door stays.
- Everything after the build stays: Dane's merges, the red-dot counts (REG-3413), the close-out round and every bug fix.

## The packages

Eight worktree packages built it from `219a3bd2` (the close-out round). Each package's record is `RS*.md`, its staged rows are `RS*-reg.md`, and
`reg-map.txt` maps them to **REG-3444…3597**. Shots are in `design-source/verify/ui-audit-build/shots/restore-2026-10-31/<P>/`.

| P | Rows | Back | In part | Not done |
|---|---|---|---|---|
| RS1 shell, Dashboard, profile, sign-in, ⌘K + the touch tooltip | R-01…R-27 | 27 | 0 | 0 |
| RS2 leads, meetings, Qanvast Ops, hangouts, tasks | R-28…R-101 | 74 | 0 | 0 |
| RS3 projects, portal, issues, messages | R-102…R-163 | 62 | 0 | 0 |
| RS4a quotes + the signed-quote lock | R-164…R-203 | 39 | 0 | 1 |
| RS4b contracts, templates, Price book | R-204…R-239 | 35 | 0 | 1 |
| RS5a Company, Settings, Plan | R-240…R-269 · R-285…R-297 · R-314…R-317 | 47 | 0 | 0 |
| RS5b Finance, Reports | R-270…R-284 · R-298…R-313 | 30 | 1 | 0 |
| RS6 tools and website | R-318…R-379 | 62 | 0 | 0 |
| **All** | **379** | **376** | **1** | **2** |

RS3's three rows that waited on other packages' files are whole after landing: R-117's yellow tag (by RS2), R-134's Navigator head (by RS6)
and R-124's Costs sentence (by the orchestrator). RS5b's three requests landed too: R-307 by RS2, R-310 and R-311 by RS3.

The one row in part is **R-280**. Vendors' Status column is back, but the Inactive / All chips keep REG-3418's rule, his own pick of
2026-10-29: they show only while a vendor is inactive.

**Not done, both because they would undo a later decision of his:**
- **R-190**, Change on a signed quote's Template card. It would undo REG-3425…3427, the close-out round's "a signed quote keeps its template".
  Edit template and Save as new template are back.
- **R-226**, "Fax:" in the Letter style. It would undo C-07 (REG-3424, repair R181).

## The touch tooltip (RS1, `components/om/tooltip.tsx`)

- **What opens on a tap:** a trigger that isn't itself a control (words, a chip, a glyph, a caption, `DemoNote`, Reports captions and figures,
  the Payments captions, Settings' door words, the Deleted sheets' rules, the Items row marks, an avatar's name). A plain button whose only
  job is its tooltip opens too, read from React's own props. A DS `Button` opts in with `tap`.
- **What stays silent:** controls. A refused control keeps its snackbar.
- **How it behaves:** the bubble wraps inside the screen and turns over at an edge. It closes on the next tap anywhere and on scroll.
- **The full list:** every place it opens is in RS1.md §3, from a scan of all 725 tooltips.

## The landing

- **Merged:** the eight patches. The only overlaps were probe files; one conflict (pm2-s41b1) was merged by hand: RS5a's roles on the page,
  with RS5b's report chips.
- **Requests landed:**
  - RS5a's two patches: Settings › Finance (RS5b's files) and the house definitions list's row icons (RS1's);
  - RS2's two ghost requests: the lead header's chips and locked Convert, and Qanvast Ops' header, in RS1's skeletons;
  - R-124's Costs help sentence.
- **Fixed at landing:**
  - **REG-3596**, a bug fix: the quote editor's title shrank to "W." between 1025 and 1279 once the header's icons were back.
  - **REG-3597:** the portal's desk tabs wear a red dot where the calm build's More ▾ counted what waits on the client. That count would
    otherwise have gone with the menu.
  - The lead ghost's first-visit default draws the locked Convert again (`tab-ghost-for.tsx` `COMMON.locked`, as at `83d7c1f8`).
- **Checks on the combined tree:**
  - tsc: clean.
  - eslint: only the three `quote-editor.tsx` errors that were already there.
  - `design:lint`: nothing new.
  - The guard: nothing gone but `testid:library-meta` (REG-3438, allowed).
- **Data:** no schema, migration, repair or baseline change.

**The regression (156 probes, a fresh scratch base, one build), 31 Oct 11:39 PM → 1 Nov 12:54 AM: 144 green, 12 red.**
- **Clock and calendar effects (8).** The run crossed midnight and the month, while its base held 31 October. On a base restored on 1 November,
  pm2-s10, pm2-s44i, pm2-s42e, pj-gap-b, pm2-s27, dash-d1 and dash-d4 are green. pm2-s43b keeps two red checks that read "this month", R147's
  upgrade invoice and the Dashboard's "Profit in November · Nothing billed this month". On the 1st of a month, the demo's month is still the
  last one. The restore touched no data or money rule.
- **Stale lines (4), restated to the restored rule:**
  - pj-r1: the restored yellow Tag draws "THIS WEEK" in capitals, so the check is case-insensitive.
  - ke: the Deleted projects foot note is back (R-150, RS3).
  - pm2-s31: the sign-in's two demo lines are back (R-27).
  - st-r3: "Required still open: n" is back (R-60).
- **After those: 155 / 156 green.** pm2-s43b's two checks read the calendar, as above.

## ▲ For Vicky: what "everything back" brought with it

He asked for everything, so all of these are built. Each is one word away from changing back. Reply with the R-numbers.

**Things he had approved in the calm build, now reversed by the restore:**
- Confirming a client's payment is one press with Undo again, everywhere (R-125 / R-272). This undoes the confirm step of REG-3161.
- Send · Confirm · Remind on Client payments show to every viewer again, not only whoever runs the books (R-275, reverses C-93).
- Mark as sent is one press again. With a lead before Quote Sent, its snackbar offers the stage move instead of Undo (R-192 / R-193).
- On a phone, the note composer is docked on every visit again (R-63, reverses 2-46).

**Problems the build had fixed that come back with their rows:**
- **Quotes:**
  - mixed units added together on a section's sum row (R-182);
  - "0%" and "9" on every line of a new quote (R-175);
  - a line ⋮ with 15–17 rows (R-178…R-180);
  - follow-up adds on Confirmed and Signed quotes (R-197);
  - no payment split on the New quote tiles (R-200);
  - "View only" on /quote/<token> (R-203).
- **Contracts and templates:**
  - an empty details row prints its label over a blank on the client's paper (R-225).
- **The shell and the pages:**
  - the Maison AI button sits over the corner of dense pages (R-16 / R-17);
  - the 49-row inbox (R-05);
  - a key that repeats its rows (R-08);
  - long name chips cut off at a desk, the Visualizer card's rooms line cut off on a phone, a deal's words cut off in its ribbon, the deal
    dialog's dates given twice, and "Rules for…" repeating the picked chip (RS6);
  - the Overview can show two filled buttons again (R-41 / R-55);
  - demo talk is back on studio screens (R-73 / R-77 / R-87);
  - a held meeting has two Saves (R-76).
- **Page lengths:**
  - Members is the old 1,406 px at a desk;
  - Studio notifications is about 26,000 px;
  - Roles & access is the ~8,000 px table;
  - Ryan's Needs list is 12 rows, not 10 (R-114).

**Calls the packages had to make:**
- **One switch, two names:** "Open to new leads" in the studio menu, "Take new leads" on Your profile (R-12). Pick one.
- **Profile has two Saves:** the header's "Save" (renamed from "Save changes" by the build) and the About card's (R-259…). Should the
  header's go back to "Save changes"?
- **Restored tags and chips are in sentence case,** today's house look ("Uploaded PDF", "Signed on paper", "Not opened"…).
- **Restored averages are in today's words** ("52 min on average").
- **Restored sentences keep today's renames** ("the Price book", whole dollars, "Reports" not "Insights").
- **Second doors kept beside the restored originals:**
  - the X-Ray Recent trash, and ⋮ › Delete;
  - the Navigator's Record and Add a note, on the card and in its ⋮;
  - the planner's Take it away, and ⋮ › Remove floor plan;
  - Meeting Copilot's Reports and Qanvast Ops' Request leads, also in their ⋮;
  - the contract's title, typed on the meta row and through ⋮ › Rename….

  Should the ⋮ doors go?
- **Once dismissed,** the Visualizer card and the X-Ray box leave the calm build's one line and How it works in their place.
- **On the floor plan on a phone,** the tools wrap to two lines between 375 and about 570 px (R-139).
- **On a browser that saved its own column settings since the build,** the Signed copy column stays hidden until Column settings turns it on
  (R-219).

**Found, not changed:**
- **The signed lock covers the client view only.** On a signed quote, the lines and the T&Cs / Notes text can still be changed. 1.0 locks
  the whole quote from Submitted. Should 2.0 lock a signed quote's lines too?
- `lib/services/registry.ts`'s stand-in sentences still say "Simulate an enquiry", while the buttons read "Try it".
- The touch fix reads one React internal (`__reactProps$`). If React renames it, those buttons fall back to silent; nothing breaks.
