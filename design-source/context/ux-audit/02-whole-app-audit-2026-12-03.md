# The whole-app UI · UX · usability audit — 3 Dec 2026 (report only; nothing built)

**Vicky's ask (3 Dec 2026):**
- An in-depth audit of every module: UI, UX, usability, consistency, cognitive load, phone and tablet (layout, gesture, consistency),
  animation, layout, transitions and bugs, with a world-class proposal.
- Build Dyel's request: a VO straight from a signed quote, without a project.
- Answer the team's four asks:
  - the bell full height, in chip buckets
  - the Settings search as an icon at the top right, under the header's divider
  - "needs approval" given more emphasis
  - foot shadows that lift at the scroll's end, with breathing room after the last item

"Don't build anything now, first give me a report."

**Review page:** https://claude.ai/artifact/CahifAwavDL1hJUKJ5QPkx

- It was published from the session's swati.ailawadi@ account and is private to it. Share it from its Share menu.
- Each item has a Build / Later / Skip mark and a note. They save in the page's db, at `picks/<id>` as `{ pick, note, at }`.
- Read the marks before building: ArtifactData `list` on the collection `picks`.

## How it was walked
- **Build:** a production build of main @ 717c2536 on :3011, against a scratch copy (`.claude/calm-build/audit-2026-12-03/audit.db`,
  migrate + restore); never local.db.
- **Lanes:** six, run in parallel.

  | Lane | Area |
  |---|---|
  | SH | shell & Dashboard |
  | LD | leads & to-dos |
  | DOC | quotes & contracts |
  | PRJ | projects & portal |
  | ST | settings & finance |
  | CODE | shared code, read rather than walked |

- **Coverage:** both studios; Owner and Designer, plus Admin and Accounting on Settings and Finance.
- **Widths:** 1440 · 1025 · 1024 touch · 768 touch · 390 · 844×390 · 320.
- **Brief:** `whole-app-2026-12-03/00-brief.md`.

## Results
- **198 findings:** 1 blocker · 53 major · 105 minor · 39 polish.
- **Files:** each lane's `<LANE>.json` + `<LANE>-proposal.md`, all merged in `all-findings.json`.
- **Shots:** `design-source/verify/ux-audit-2026-12-03/<LANE>/`, resized.
- **The page:** `content.py` (the synthesis) + `page.html` + `build.py`, rebuilt from `.claude/calm-build/audit-2026-12-03/report/`.

## The answers in one line each
- **A · Bell**
  - A full-height panel beside the rail, with a 68 head whose rule sits at y 75.
  - Chips: All (Waiting on you pinned on top) · Waiting on you · Due (red while anything is overdue) · Mentions & messages · Leads ·
    Projects · Money.
  - Every approval answers in its row. On a phone it is a sheet with the same chips.
  - Revisits REG-731.
- **B · Settings head**
  - It becomes the main header's twin: 68 high, a bare 36 `search` IconButton at the right, and the header's inside stroke, so one rule
    runs at y 75. The search row goes.
  - On press it is ToolbarSearch's fold (`fold="always"`). "/" opens it as a fallback target.
  - On a phone, keep today's 44 field.
- **C · Approval**
  - One `ApprovalMark` in the house waiting tone (yellow), in two variants: "Waiting for you" (filled, with Approve and a count badge) and
    "Waiting for Dane" (outlined, no verb).
  - A yellow record bar replaces the purple one.
  - One order: client-blocking first.
  - The approval bar is drawn on touch.
- **D · Scroll ends**
  - `untilEnd` becomes the default (`components/om/use-overflow.ts:17`).
  - Then one `useScrollEdges` hook (data-at-start / data-at-end).
  - End room: 24 in panels, dialogs, drawers and sheets (32 + the safe area on a phone sheet), 8 in menus, 48 at a desk page's end — set
    by the house pieces, never page by page.
- **E · Dyel's VO**
  - A "Variation order" row on a signed or confirmed quote's ⋮, plus a text button in the lock banner.
  - The VO hangs off the lead + the quote (`from_quote_id`, additive) until a project exists.
  - Numbered VO-n per lead, so a later project carries on the count.
  - It joins the project when one is made.
  - Standard for every studio, no knob.
  - 1.0 answered Dyel the same day with a plain "Create revision" (deployment/qanvast f26869294).
- **Foundation:** seven shared pieces:
  1. scroll edges
  2. sheets that follow the finger
  3. native touch
  4. keyboard and bottom inset
  5. motion + layer scale
  6. one dialog shell
  7. a phone held sideways is a phone

  31 of the 43 layout / gesture / motion findings at touch widths trace to them.

## Records the walk made in the scratch db (not in local.db)
- Lead "Audit-Ld Moves" (Contacted).
- Lead "Audit-Doc Tan", with quote OM-10010 (v2 Draft after a Revise).
