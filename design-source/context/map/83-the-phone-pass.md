# The phone pass — every module redesigned for a phone, and the desk ↔ phone parity check (REG-7200…7277 · 7320…7337 · 7380…7408 · 7440, 2026-11-29 overnight, uncommitted)

Vicky, 29 Nov night: "I am super unhappy about the mobile experience of the mobile responsiveness of all the pages, navbar, components, and
layouts. You being a world-class lead product designer who is keen for every pixel perfect latest trendy and simple mobile responsive designs I
want you to go through all the modules and fix all the pages, components, layouts, and the things purely from the mobile experience pov." Then
"do the menu parity check from desktop and mobile — there are a lot of things missing — fix all of them", and "I am going to sleep now and you take
care of everything". **A better experience → every studio** (Demo Studio and Urban Home Design checked). ≥1025 is the mock and unchanged; ≤767 is
redesigned; 768–1024 keeps what it had except where a touch rule helps (named per row).

**How it was found.** A 390 sweep of all 109 routes (`design-source/verify/phone-2026-11-29/audit/sweep390.cjs` — the October sweep's rules at 390 ·
320 · 844×390, with full-page shots), every shot read by eye, and two parity checks: **the menus** (`audit/nav-parity.cjs`: the rail, the studio
menu and the Apps popover at 1440 against the phone's bar, dock, More, You and Apps sheets, every role in both studios — **nothing missing**; only
View as reads differently) and **the pages** (`audit/page-parity.cjs`: every control and every page-level menu item at 1440 against 390,
`audit/parity-summary.txt`). The page check found the real gaps: a lead card had no row ⋮ on a phone (Edit, Copy number, Return / Appeal, Delete
were desk-only), Files' New file had no "From Google Drive", the Projects listing's third figure (Completing this month) was missing, list sorts
(the desk's heads) had no phone home on Leads, To-dos, Quotes, Contracts, and the Dashboard's "Ask Maison AI about …" doors were desk-only.
The October audit (map 45) had fixed what a rule measures; what was left was design: chrome that ran to three rows, ⋮s on rows of their own, tab
strips cut mid-word, the Maison AI button over Save and Send, walls of grey intro text, two header buttons stacked under a title.

**The phone standard** (the round's contract, `.claude/calm-build/phone-1129/common.md`; now in CLAUDE.md › Standing rules): one row of chrome per
level (+ at most one sideways rail); one card anatomy (name · amount/state · a bare ⋮ in the head's top-right corner; ≤2 meta lines; tag and verbs
on one foot line); headers on one line (icons on the title's line, secondaries in the header's ⋮); forms save from a foot; words before content
fold to their first sentence + More; rails fade on the edge that has more; nothing floats over Save, Send, a composer or a ⋮; 16 · 14 · 44.

**Lane A — the shell and the house pieces (REG-7200…7212).** The phone avatar was a solid red square for every Owner / Admin with something
waiting in Settings (the Settings dot, REG-7084, caught by `.avatarBtn > span { width: 100% }`) — fixed, the house dot at its corner (bug fix).
`components/om/edge-fade.ts` (`useEdgeFade`, `bringIntoRail`): `Tabs` and `ChipRail` fade the edge that has more (≤1024 only) and bring the
picked item in with the one before it peeking, never centred so the first word is cut. `components/om/page-foot.ts`: a page marks a pinned
composer / foot / action bar `data-page-foot` (or `="tuck"`) and on a phone the Maison AI button rides 16 above it, the snackbar too, the page's
end clears it; under a finger the button also tucks off any writing place. `components/om/save-bar.tsx` (`SavePair` · `SaveBar`): Discard ·
Save changes as before at a desk, a sticky foot bar on a phone only while there is something to save. `PageHeader` / `PageHeaderL2` on a phone
(`components/shell/header-phone-fit.ts`, `header-phone-menu.tsx`): icon-bearing actions become their 36 squares on the title's line; opt-ins
`data-phone-fold`, `phoneMenu`, `phoneTitle`; the lead's mocked Stage · Move row keeps its line. The dock's active item is a 52 × 32 pill with 12
names; More is the house bottom sheet. Phone dialog, sheet and drawer feet at 48; `EmptyState`'s stacked buttons one width; the site's footer
clears its bar. The date pickers: the house bottom sheet on a sideways phone, 44 days at 320, the time row a pinned foot at 48; every house field
types at 16 on a phone in every engine (REG-7211 · 7212). Probe `ph-a`.

**Lane B — leads, to-dos, the Dashboard, meetings, chat, Qanvast Ops, Your profile (REG-7260…7277).** Dashboard Needs rows put the verb on a
foot line and the ⋮ top-right (titles ~180 → ~300 wide); Your day the same; the scope switch left-aligned. Lead cards: one head line, Not opened
on a fixed line, **a ⋮ with Edit · Copy phone number · Open project · Return / Appeal · Delete**, a hold selects with Select all, the header ⋮'s
Sort by. One-row toolbars: a lead's and the studio's To-dos (Grouped by into the ⋮), Meetings · Activity · Meeting Copilot (the Show pill takes the
title's place), Chat, Import history (two squares on the title's line), Qanvast Ops' Leads · Hangouts · a Hangout's chats, Lead credits and
Reviews (a View pill). The identity block says the name once on a lead and a project. Quotes / Contracts cards (a lead's, a project's, Apps'):
no inner chevron, a bare ⋮, the to-do chips one rail, Sort by in the ⋮. Questionnaire's Ask on the toolbar's row. Files' ⋮ › From Google Drive.
Feet declared: the to-do composer, the Notes composer, a meeting's foot. Probe `ph-b`.

**Lane C — projects, the paper pages, Finance, Reports, Compliance, the portal (REG-7320…7337).** Project cards' ⋮ in the head's corner; the
listing's four figures as chips (Completing this month was missing); Workload's blocks one per line. Project To-dos 3 → 2 rows; Compliance's
Navigator door a glyph on the switch's line. Paper pages (invoice, receipt, credit note, PO, selection receipt): ← · number + state · icons on one
row, the crumb / "Back to …" / repeated total chip hidden on a phone, an invoice's next step in a 48 foot. Finance: ⋮ in every card's corner, one
toolbar row per list, section help folded. Reports (Projects · Meetings · Studio health): one "Period: … ▾" pill + Export glyph
(`components/company/reports/phone-range-bar.tsx`). Compliance Navigator's card head and intro. One composer row (+ · box · Send) for every
conversation, portal included. Schedule: the ⋮ beside the "who sees it" line; a milestone's Mark done on the row's foot line; the plan print bar one
row (Include Studio only in its ⋮); Compliance rows' Mark done a text verb on a phone. Floor plan markup was already reachable on a phone (P-14).
Probe `ph-c`.

**Lane D — Settings, the Company pages, templates, the Price book, the Apps tools (REG-7380…7408).** Settings module heads fold to the first
sentence + More, Related and Your profile one sideways chip row; long card helps fold (Lead stages, Who sees leads, Who sees costs, Document
numbers, Questions); help sentences read at 14 on a phone. ⋮ in the card's corner: Members (no purple square on a row of its own), Client portal ›
Clients (no "Actions ·" lines), Questionnaire and Custom fields (Required · Active labelled on one line; Move up / down / Edit / Delete in the ⋮
— `components/company/definition-cards.tsx`). One-row bars: Materials, the Price book, Templates' libraries. One-line headers with the rest in the
⋮: X-Ray's record, a Marketplace brand, Client portal, the library editors (Done takes ✕'s place). The Market Insights article's header names the
place. A quote template on a phone opens the house PaperViewer (its Download optional). The rich-text toolbar one sideways row on a phone (REG-437
stays for tablet / desk); X-Ray's intro one line + How it works on a phone. Bugs: the Planner's title ran under Shared; the Visualizer's dock
words wrapped; Find on the quote's item cards now says when nothing matches; Plan's "Used" over its bar. Probe `ph-d`.

**The landing (REG-7440).** The phone fold is a house piece, `components/om/phone-fold.tsx` (Finance's and the Navigator's hand-rolled folds use
it); lane A's `useEdgeFade` is the one edge helper; `SavePair` wired on Settings › Profile, Brand kit and Your profile; Apps › Quotes · Contracts
pass the phone sort; the ghosts follow the phone pages (Profile, Brand kit, Your profile, Members, Questionnaire, Import history, Qanvast Ops).
The combined build showed one regression no lane could see alone: lane A's header measure read a project's Stage pill (its words in spans) as an
icon and pulled it onto the title's line — the name squeezed to "HDB 5-Room…" at 390, a letter a line at 320; fixed in `header-phone-fit.ts`
(every word that isn't an icon's counts) and guarded in `ph-a`. Lane C's probe line for the project To-dos restated (Grouped by is in the ⋮ on a
phone, lane B's REG-7264).

**Checks.** tsc · ESLint · `design:lint` clean, nothing new (its baseline lowered: `overlay-head` mobile-nav 1 → 0). Each lane's probe on the
combined build (`.claude/calm-build/phone-1129/LAND/probes/tally.txt`). The desk: every route at 1440 and 1280, the base build and the landing on
identical fresh data, shot back to back (`audit/desk-cmp.cjs` · `desk-diff.py`) — 75 / 77 identical, Client portal's two differing only by the
printed server port. Every route at 390 under a finger before and after (`audit/sweep390.cjs`): words under 12 from 1,007 to 501, inputs that zoom
iOS 16 → 0, no page scrolls sideways; the controls counted off-screen rise only by the Maison AI button tucked away by design. **The regression**
(Vicky's yes, 29 Nov): 301 probes, 261 green on the first pass; the 40 reds were the studio-menu round's unrestated old-rail lines (REG-7199), this
round's deliberate phone shapes, and six defects the lanes' probes couldn't see — the phone save bar hidden by its own keys mark, a rich-text row
widening the Price book's dialog, a to-do sheet's foot heights, the Questionnaire handle's edge, ghosts with phone-only bones at a desk, `/chat`'s read
rows (REG-7441). Re-run on one rebuilt combined build with the round's probes and the whole-app ghost probes: 51 / 51 (REG-7442) — **301 / 301**.
Runs: `.claude/calm-build/phone-1129/reg/` (the full set) · `reg2/` (the re-run).

Records: `.claude/calm-build/phone-1129/` (`common.md`, each lane's `brief.md` · `outcome.md` · `reg.md` · `files.txt`), shots under
`design-source/verify/phone-2026-11-29/{A,B,C,D}/`.
