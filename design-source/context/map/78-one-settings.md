# One Settings — Company and Settings become one place; Finance and Reports places of their own (REG-7083…7173, 2026-11-27 → 28, uncommitted)

Urban Home Design asked why there were both a Company and a Settings, and Vicky found "a lot of studios" couldn't tell what lived where. Two
drawings: the comparison (Today · A two places re-cut · B one Settings — https://claude.ai/artifact/RGvQGqyPD7Xk5jFCuEWvBd) and Option B in detail
with 15 calls and 7 groups to mark (https://claude.ai/artifact/7bLTCcWrykmiwLHnMRAf8J; his marks in its db collection `marks` — all 22 "as
recommended", no notes). His rule for the build: **for every studio** (a better experience goes to every studio — not Urban Home's alone), "make
sure nothing breaks and everything is perfectly built with the best IA and UX". The same day, before the round: the project header's phone chip holds
Copy and WhatsApp inside it (REG-7083) and Urban Home's knob `menu.studio_menu` put Marketplace and Company in their studio menu (REG-7084 · 7085).

**The IA.** One place, **Settings**: a frame with a list on the left — "Settings", a search, then **Your studio** (Profile · Plan & AI credits ·
Client portal · Integrations) · **Team** (Members · Roles & access · Menu) · **Leads** (Lead management · Questionnaire · Meetings) · **Quotes &
contracts** (Quote rules · Templates — Brand kit stays its first tab · Price book · Materials) · **Projects** (Project rules) · **Money** (Finance
rules) · **Notifications** (Studio notifications) — and the open row on the right, with the row's own tabs (`SETTINGS_GROUPS`,
`settingsGroupsFor(role)` in `lib/company/sections.ts`; `components/company/settings-list.tsx`; `CompanyShell` draws the list on a row). **Every
address stays**: `/company/*`, `/settings?section=*`, `/templates/*`, every 1.0 address — only the frame, the menu and the doors changed. **One name
per thing**: the modules are Quote rules · Project rules · Finance rules everywhere (keys and `?section=` unchanged; the old names stay search words,
`MODULE_OLD_NAMES`). **Finance** (`/company/finance/*`) and **Reports** (`/company/reports/*`) are places of their own on the menu (`PLACES.finance`
· `PLACES.reports`; OpenMaison's menu …Marketplace · Finance · Reports · Settings · Qanvast Ops; a saved menu gets them at read time just before
`company`, with Company's ticks — every role's reach is unchanged, proved over 26 addresses × 6 roles × 2 studios).

**Lane M — the menu (REG-7100…7109):** the `company` key's item reads **Settings** (icon `settings`, key, stored values and badge keys kept) and
opens Settings' door (`lib/settings/door.ts` + `components/shell/settings-door.ts`: a desk opens the row this browser last opened, else Profile; a
phone — upright or sideways — the list; a role that doesn't open the row lands on `/settings`); the Company panel is gone (`company-popover.tsx`
deleted; its css kept for the studio menu and the credits card); Settings stays in the studio menu above Sign out (the same door); Company's dot split
into Settings' (templates · price book · plan) and Finance's (finance approvals); Urban Home's knob words "Marketplace and Settings" — their studio
menu Marketplace · Settings · Sign out, Finance and Reports on their rail in Company's place; the phone's More (Settings opens the list; Finance and
Reports in the menu's order; More's dots follow the studio's dot switches — a bug fix) and You; Settings › Menu's Settings / Finance / Reports rows
(help lines measured: one line at a desk, two at most on a tablet); `g r` Reports, `g s` the door; Your profile's commission door reads Finance.
Probe `os-m`. **Lane F — the frame (REG-7115…7132):** the list (240 from 1025, 200 at 768–1024, sticky; the open row marked; what waits on a row in
the panel's quiet words — Templates and Price book "n approvals", Plan "n asks"); a module's header is its row's name, said once; the module strip
gone; the search (rows and the cards inside, by today's and old words, ↑ ↓ Enter Esc, a card opens at its anchor with the focus); the phone's
`/settings` is the list as a page, a row its own screen with Back to Settings; each row remembers itself for the door; "Kept in Company:" →
"Related:"; crumbs say Settings, a module's Back names its row, a door from a record names the record ("Back to HDB 5-Room — Benjamin Han");
Finance's ⋮ › Finance settings; Reports a place with its origin as its crumb; ⌘K "Settings › …", "Finance · …", "Reports · …" (the duplicate
`set-numbers` id → `set-document-numbers`); the list's ghost is the list itself, so moving between rows never blinks (loader ≡ reveal 0.00% on all
40 routes at 1440 and 390). Probe `os-f`. **Lane D — the doors (REG-7150…7155):** one settings row per ⋮ (Lead settings · Quote settings ·
Project settings — a project's page ⋮ gained its own; Contracts' ⋮ "Quote settings"), each with `?from=` and the handle `settings-door`, shown to
every member who has that ⋮ (read only where they can't change it — what Lead settings did since REG-645). Probe `os-d`.

**The landing (REG-7160…7172):** 74 files, 0 conflicts; the gate says a closed Settings row is "closed", never "off the menu"; a words pass over
about 200 on-screen strings in about 75 files (`LAND/words.py`: "Company › X" → "Settings › X", "Company › Finance/Reports …" → "Finance/Reports …",
the modules' one names; string literals and JSX text only); stored bell text reads today's names (`inStudioWords`), and "Quote rules" takes a
studio's own word for quotes. **The design review's fixes (REG-7165…7172):** Reports opens only for a role that reads one of its tabs
(`readsAnyReport` in `lib/settings/roles.ts` — a Demo Designer's rail had shown a Reports whose every tab answered with its gate); the last old
names (browser tabs "Settings · Profile" and "Settings · Quote rules", the template editors' crumb, `app/company/error.tsx`, "Project rules ›
Approvals", "Finance rules" where a line meant the module); Contracts' ⋮ keeps **Contract settings** (lane D's "Quote settings" reverted — C12 named
four doors, not this one) and a project's ⋮ › Project settings asks the unsaved-edits guard; a Related row of the same list opens with no `from`
(one header, the list the way between rows; a door that leaves Settings keeps its Back); Settings › Menu's Settings row "Ticks: who opens its
pages" with an ⓘ naming them; Templates' "n approvals" counts only for a member who may publish (`isApprover(…, 'publish')`); Settings' search also
finds Finance's and Reports' pages ("Finance · on the menu" / "Reports · on the menu"); small words ("closed to", "Settings › Lead management and
Integrations", Maison AI's Finance tab names, the bell's mapping after the quotation-mark mask). Probes restated: `os-m` step 0 (a Designer meets
Reports' gate), `os-d` (Contract settings), `os-f` step 5 (Related opens with a plain header). At the landing's own runs: `os-m` caught the rail still showing Reports to a
Designer (`railItemOpens` lets the studio's roles through before `opensPath`), now one rule `closesReports` for both (`menu-default`'s Germaine
restated); the ⓘ's words ran off the screen (the house tooltip never wraps under a pointer) and were cut to one line. Probes `os-l` (the
review's fixes) and `os-tip` (REG-7173); lane M renumbered REG-7090…7099 → 7100…7109 (the knobs round had reserved 7000…7099). Landed into
main 3-way 2026-11-28 (191 paths, 0 conflicts). Record `.claude/calm-build/one-settings/` (common.md, the three briefs and outcomes, LAND/). **Changes** REG-484 (Company
is a panel), REG-498 (its L1 header and strip), REG-645 (Settings' modules as a strip), REG-1360 · 1361 (Finance and Reports inside Company) and
adjusts REG-7084; **keeps** REG-5476 (Settings in the studio menu) and REG-554 (Brand kit, Templates' first tab).
