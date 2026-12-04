# The whole-app UI · UX · usability audit — 3 Dec 2026 (shared brief for every lane)

Vicky (he/him, the product designer and owner) asked, as a world-class lead product designer would: go through every module in depth and
report every issue across UI, UX and usability — consistency, zero cognitive load, phone and tablet (testers found many layout, gesture and
consistency issues there), animations, layouts, transitions and bugs — **and propose a world-class, super-smooth experience. Nothing is
built now: this is a report.** You are one lane of it. You **never edit the repo**. You write only inside this audit folder.

## Where things are
- Audit folder: `AUD=/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/audit-2026-12-03`.
- Server: **http://localhost:3011**, a production build of main @ 717c2536 on a scratch copy of the demo (`$AUD/audit.db`).
  - It is **shared by all lanes**. Never start, stop or rebuild a server. Never touch :3000, :3001 or 4080–4103 (another session's regression).
- Helper: `$AUD/tools/audit-lib.cjs`. Write your scripts in `$AUD/tools/<lane>/` and run them with
  `cd /Users/vicky/Documents/GitHub/openmaison-prototype && NODE_PATH=$PWD/node_modules node $AUD/tools/<lane>/x.cjs`.
  - `open(preset, { studio, as })` gives `{ page, ctx, close }`.
  - Presets:
    - `desk` 1440×1024 (the mock width)
    - `desk1025` (the narrowest desk)
    - `tablet` 1024×768 touch (a tablet held sideways)
    - `tabletUp` 768×1024 touch (a tablet held upright)
    - `tablet768mouse`
    - `phone` 390×844 touch
    - `phoneSide` 844×390 touch (a phone held sideways)
    - `narrow` 320 (the overflow gate)
  - `studio`: `'demo'` (Demo Studio = OpenMaison's standard; default) or `'urban-home'` (Urban Home Design = a studio's own options).
  - `as`: omit = Dane Lim, Owner; `'sarah'` = Sarah Chua, Designer. Also `'huimin'` (Admin), `'james'` (Manager), `'priya'` (Accounting) and
    `'nurul'` (Marketing). These sign this browser in through the demo's code (any six digits).
  - `go(page, '/path')`, `shot(page, '<lane>', '<name>', { full })` → `$AUD/shots/<lane>/<name>.jpg`, `facts(page)` (sideways overflow +
    targets under 44). Call `done()` at the end.
  - Run **one browser at a time** and close contexts as you go: the machine is shared with a regression.
  - Look at your shots with the Read tool. A finding about what a screen shows needs a shot you looked at.
  - Touch gestures: use `page.touchscreen.tap`, or `locator.tap()` with `hasTouch`. For a swipe or drag, dispatch touch events or use
    `page.mouse` on a mouse preset. Say which you used.

## Rules of the road
- **Never use View as** (it changes the shared database for every lane). Use `as:` instead.
- **Never change a studio setting** (Settings, Members, Menu, knobs, templates' defaults, Who approves, brand kit). Read them; don't save them.
- You may exercise a flow (open dialogs, type, press Save) **only on records you create yourself**, named `AUDIT-<LANE> …`. Don't move,
  delete or edit the demo's own leads, quotes and projects. Other lanes read them. Opening, hovering, scrolling and cancelling are fine.
- Judge against the house's own rules, not generic taste:
  - `CLAUDE.md` › *Standing rules* (current, wins over older text), `DESIGN-PRINCIPLES.md`, `design-source/context/page-checklist.md`,
    `design-source/context/responsive.md`, `design-source/DESIGN.md`, `lib/motion` (the motion tokens).
  - The memory notes `calm-screens-standard.md`, `frequency-decides-place.md`, `spot-repeats-proactively.md`.
- When something looks wrong, it may be a decision. Search the register before calling it a bug:
  `grep -n "REG-nnn" design-source/REGISTER.md`, or grep the nearby code comment's REG id, or
  `grep -rl '<file or handle>' design-source/context/map/`.
  - If it is decided, say so in `decided` (with the REG id). Report it only if you still recommend revisiting it, and say why (a tester's
    complaint, a broken rule, a better pattern).
- No speculation. Every finding is something you saw (a shot) or read (`file:line`). When unsure, say so in the finding.
- Quality over quantity. Aim for **30–50 findings** for your lane, the serious ones first, with nothing padded. Merge repeats of one cause
  into one finding listing every place.
- Time: aim to finish in about **60–75 minutes** of work.

## Look for, on every surface in your lane
1. **Bugs**: wrong data, broken flows, dead buttons, errors in the console (`page.on('console')`), stuck states, lost input, wrong Back.
2. **Layout**:
   - misalignment, clipping, ellipsis that hides the key word, overflow at 320, empty gaps, jumps when data loads (ghost ≠ page)
   - header, divider and padding mismatches between sibling surfaces (measure them with `getBoundingClientRect` and say the pixels)
3. **Phone and tablet** (testers' main pain):
   - layout at 390 / 768 upright / 1024 sideways / 844×390 sideways
   - targets under 44, inputs under 16px (iOS zoom), sheets vs. popovers
   - gestures: swipe to dismiss a sheet, drag on boards, long press, horizontal rails, pinch on viewers, a scroll that chains to the page
     behind a sheet, the keyboard covering a field or a pinned foot
   - sticky heads and feet, safe areas, a sideways phone
4. **Consistency**: the same thing done two ways (dialogs, menus, tags, empty states, headers, toolbars, words, dates, money), a hand-rolled
   piece instead of the house piece.
5. **Usability and cognitive load**:
   - Can a first-time studio owner tell what needs them, what's next and where it stands?
   - Extra presses, dead ends, a hidden thing with no count, a press that doesn't say what it will do, jargon.
6. **Motion and transitions**: missing or abrupt open/close, inconsistent durations or easing between siblings, layout shift, ghost → page
   jumps, a snackbar covering a control, `prefers-reduced-motion` (open with `{ reducedMotion: true }` once).
7. **Accessibility**: focus order and visible focus, Esc, labels, contrast of grey text on grey.
8. **The team's four asks**. Collect evidence wherever your lane meets them:
   - (a) **Notifications**: the bell panel should be full height, with chip buckets to filter.
   - (b) **Settings**: its list's search bar should become an icon at the top right of that panel, with a divider under it exactly like
     the main content header.
   - (c) **"Needs approval"** is too subtle (grey); users miss it.
   - (d) **Scroll ends**:
     - a pinned foot's shadow should disappear once the scroll reaches the end
     - every scrollable container needs breathing room after its last item, so the end reads as the end
     - test this on every scroll container you meet: page, table, dialog, drawer, sheet, panel, rail
     - report each container's end gap in px and whether its foot shadow stays at the end

## Output — two files, written as you go (so a stop loses nothing)
1. `$AUD/findings/<lane>.json` — a JSON array. Each finding:
```json
{ "id": "<LANE>-01", "module": "Leads › listing", "surface": "/leads table view (or component)",
  "widths": ["desk","phone"], "studio": "both|demo|urban-home", "role": "Owner|Designer|both",
  "category": "bug|layout|responsive|gesture|consistency|usability|cognitive-load|motion|copy|accessibility|performance",
  "severity": "blocker|major|minor|polish",
  "title": "One-line claim, plain words",
  "what": "What happens — concrete, observed (numbers, words on screen)",
  "why": "What it costs a studio user",
  "fix": "The recommended change, concrete; name the house piece / rule to use",
  "rule": "The standing rule / principle / REG it breaks, if any",
  "decided": "REG-nnn says … (only when a decision explains it), else null",
  "shots": ["$AUD/shots/<lane>/x.jpg"], "code": "path:line or null" }
```
   - Severity:
     - **blocker**: a studio can't finish a job, sees wrong data or money, or loses work.
     - **major**: confusing, or broken at a common width.
     - **minor**: friction.
     - **polish**: finish.
2. `$AUD/findings/<lane>-proposal.md` — your area redesigned as a world-class, super-smooth, zero-cognitive-load experience, in 5–10 moves.
   - Each move: the problem in one line, the proposal, what it removes or merges, which findings it closes. Keep 1.0's features and the
     house's rules (nothing lost; one filled button; calm at rest).
   - Mark any move that would change a mocked surface at ≥1025 as **"changes the mock"**.

Your final message: the counts by severity, your top 5 findings in one line each, and anything you couldn't reach.
